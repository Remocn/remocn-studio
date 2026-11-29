import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { Data, Effect, Schema } from "effect";
import { errorMessage } from "@/lib/error-message";
import type { CodexModels } from "@/shared/codex-models";
import { findCodex } from "./cli";

class CodexModelsError extends Data.TaggedError("CodexModelsError")<{
  message: string;
}> {}

const decodeFrame = Schema.decodeUnknownPromise(
  Schema.fromJsonString(
    Schema.Struct({
      error: Schema.optional(Schema.Struct({ message: Schema.String })),
      id: Schema.optional(
        Schema.NullOr(Schema.Union([Schema.Int, Schema.String]))
      ),
      result: Schema.optional(Schema.Unknown),
    })
  )
);

const decodeConfig = Schema.decodeUnknownPromise(
  Schema.Struct({
    config: Schema.Struct({ model: Schema.NullOr(Schema.String) }),
  })
);

const decodeModels = Schema.decodeUnknownPromise(
  Schema.Struct({
    data: Schema.Array(
      Schema.Struct({
        displayName: Schema.NonEmptyString,
        hidden: Schema.optional(Schema.Boolean),
        model: Schema.NonEmptyString,
      })
    ),
    nextCursor: Schema.NullOr(Schema.String),
  })
);

// Ask the installed CLI so account access, model_catalog_json, CODEX_HOME,
// and future model releases use the same configuration as `codex exec`.
// A short-lived stdio server performs read-only requests; no turn is started.
export const codexModels: Effect.Effect<CodexModels, CodexModelsError> =
  Effect.tryPromise({
    catch: (cause) => new CodexModelsError({ message: errorMessage(cause) }),
    try: (signal) => discover(signal),
  });

async function discover(signal: AbortSignal): Promise<CodexModels> {
  const executable = findCodex();
  if (executable === null) {
    throw new Error("Codex is not installed.");
  }

  const child = spawn(executable, ["app-server"], {
    stdio: ["pipe", "pipe", "pipe"],
  });
  const lines = createInterface({ input: child.stdout });
  const iterator = lines[Symbol.asyncIterator]();
  // Drain diagnostics without exposing configuration or credentials to the UI.
  child.stderr.resume();
  let rejectFailure: (cause: Error) => void = () => undefined;
  const failure = new Promise<never>((_resolve, reject) => {
    rejectFailure = reject;
  });
  // Keep late exit/error events handled even after the final response.
  failure.catch(() => undefined);
  const stop = () => {
    rejectFailure(new Error("The Codex model request was cancelled."));
    child.kill("SIGTERM");
  };
  child.on("error", rejectFailure);
  child.stdin.on("error", rejectFailure);
  child.once("exit", () => {
    rejectFailure(new Error("Codex stopped before returning its model list."));
  });
  signal.addEventListener("abort", stop, { once: true });
  const timer = setTimeout(() => {
    rejectFailure(new Error("Codex took too long to return its model list."));
    child.kill("SIGTERM");
  }, 15_000);

  async function request(id: number, method: string, params: unknown) {
    child.stdin.write(`${JSON.stringify({ id, method, params })}\n`);
    for (;;) {
      // biome-ignore lint/performance/noAwaitInLoops: stdio frames must be consumed in order until this response arrives.
      const next = await Promise.race([iterator.next(), failure]);
      if (next.done) {
        throw new Error("Codex stopped before returning its model list.");
      }
      const frame = await decodeFrame(next.value);
      if (frame.id !== id) {
        continue;
      }
      if (frame.error !== undefined) {
        throw new Error(frame.error.message);
      }
      return frame.result;
    }
  }

  try {
    if (signal.aborted) {
      stop();
      throw new Error("The Codex model request was cancelled.");
    }
    await request(1, "initialize", {
      clientInfo: { name: "remocn_studio", version: "1.1.1" },
    });
    child.stdin.write(`${JSON.stringify({ method: "initialized" })}\n`);
    const config = await decodeConfig(
      await request(2, "config/read", { includeLayers: false })
    );
    const models = new Map<string, { label: string; value: string }>();
    const seen = new Set<string>();
    let cursor: string | null = null;
    do {
      // biome-ignore lint/performance/noAwaitInLoops: the next cursor is only available after the previous page.
      const page = await decodeModels(
        await request(3, "model/list", { cursor, limit: 100 })
      );
      for (const model of page.data) {
        if (!model.hidden) {
          models.set(model.model, {
            label: model.displayName,
            value: model.model,
          });
        }
      }
      cursor = page.nextCursor;
      if (cursor !== null) {
        if (seen.has(cursor)) {
          throw new Error("Codex returned a repeated model-list page.");
        }
        seen.add(cursor);
      }
    } while (cursor !== null);

    const defaultModel = config.config.model;
    if (defaultModel && !models.has(defaultModel)) {
      models.set(defaultModel, { label: defaultModel, value: defaultModel });
    }
    return { defaultModel, models: [...models.values()] };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
    lines.close();
    child.stdin.end();
    child.kill("SIGTERM");
  }
}
