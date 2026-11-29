"use client";

import { Effect, Fiber } from "effect";
import { useCallback, useEffect, useRef, useState } from "react";
import { codexModels } from "@/lib/studio/codex";
import type { CodexModels } from "@/shared/codex-models";

export function useCodexModels() {
  const [catalog, setCatalog] = useState<CodexModels | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const running = useRef<Fiber.Fiber<void> | null>(null);
  const generation = useRef(0);

  const refresh = useCallback(() => {
    if (running.current !== null) {
      return;
    }
    generation.current += 1;
    const { current } = generation;
    setLoading(true);
    running.current = Effect.runFork(
      codexModels.pipe(
        Effect.tap((value) =>
          Effect.sync(() => {
            if (current === generation.current) {
              setCatalog(value);
              setError(null);
            }
          })
        ),
        Effect.catch((cause) =>
          Effect.sync(() => {
            if (current === generation.current) {
              setError(cause.message);
            }
          })
        ),
        Effect.asVoid,
        Effect.ensuring(
          Effect.sync(() => {
            if (current === generation.current) {
              running.current = null;
              setLoading(false);
            }
          })
        )
      )
    );
  }, []);

  useEffect(() => {
    refresh();
    return () => {
      generation.current += 1;
      if (running.current !== null) {
        Effect.runFork(Fiber.interrupt(running.current));
        running.current = null;
      }
    };
  }, [refresh]);

  const onOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        refresh();
      }
    },
    [refresh]
  );

  return { catalog, error, loading, onOpenChange };
}
