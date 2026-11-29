import { Effect } from "effect";
import {
  cancelSidecarRequest,
  newRequestId,
  requestSidecar,
  type SidecarError,
} from "@/lib/studio/sidecar";
import type { CodexModels } from "@/shared/codex-models";

export const codexModels: Effect.Effect<CodexModels, SidecarError> = Effect.gen(
  function* () {
    const id = yield* newRequestId;
    return yield* requestSidecar({
      id,
      method: "codex.models",
      params: null,
    }).pipe(Effect.onInterrupt(() => Effect.ignore(cancelSidecarRequest(id))));
  }
);
