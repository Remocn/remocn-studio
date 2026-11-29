"use client";

import { Effect } from "effect";
import { useCallback, useEffect, useRef, useState } from "react";
import { t, translateMessage } from "@/lib/i18n";
import { pickSourceAsset } from "@/lib/studio/shell";
import type { PendingSourceAsset } from "@/lib/studio/turns";
import type { SourceAssetAction } from "@/shared/ipc";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

export function AssetSourceCard({
  onAnswer,
  source,
}: {
  onAnswer: (
    id: string,
    action: SourceAssetAction,
    file: string | null
  ) => Promise<boolean>;
  source: PendingSourceAsset;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => first.current?.focus(), []);

  const answer = useCallback(
    async (action: SourceAssetAction, file: string | null) => {
      setBusy(true);
      setError(null);
      try {
        const matched = await onAnswer(source.id, action, file);
        if (!matched) {
          setError(t("This request is no longer waiting for an answer."));
          setBusy(false);
        }
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : String(failure));
        setBusy(false);
      }
    },
    [onAnswer, source.id]
  );

  const upload = useCallback(async () => {
    try {
      const file = await Effect.runPromise(pickSourceAsset());
      if (file !== null) {
        await answer("uploaded", file);
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    }
  }, [answer]);

  const screenshot = useCallback(() => answer("screenshot", null), [answer]);
  const cancel = useCallback(() => answer("cancel", null), [answer]);
  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape" && !busy) {
        event.preventDefault();
        cancel();
      }
    },
    [busy, cancel]
  );

  return (
    <Card
      aria-label={t("Choose the source for this brand asset")}
      data-slot="asset-source-card"
      onKeyDown={onKeyDown}
    >
      <CardHeader className="gap-1 p-4">
        <CardTitle className="text-sm">{t("Original asset needed")}</CardTitle>
        <p className="text-muted-foreground text-xs">
          {t("The agent could not recover")} <strong>{source.name}</strong>{" "}
          {t("from the supplied source.")}{" "}
        </p>
        <p className="wrap-break-word rounded-md bg-muted/50 px-2.5 py-1.5 font-mono text-foreground text-xs">
          {source.source}
        </p>
        <p className="text-muted-foreground text-xs">{source.attempt}</p>
        {error === null ? null : (
          <p className="text-destructive text-xs">{translateMessage(error)}</p>
        )}
      </CardHeader>
      <CardContent className="p-4">
        <div className="flex flex-col">
          <button
            className="-mx-1 flex min-h-9 pointer-coarse:min-h-11 flex-col items-start gap-0.5 rounded-md px-2 py-2 text-left outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-45"
            disabled={busy}
            onClick={upload}
            ref={first}
            type="button"
          >
            <span className="font-medium text-sm">{t("Upload original")}</span>
            <span className="text-muted-foreground text-xs">
              {t("Choose the authoritative image file")}{" "}
            </span>
          </button>
          <button
            className="-mx-1 flex min-h-9 pointer-coarse:min-h-11 flex-col items-start gap-0.5 rounded-md px-2 py-2 text-left outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-45"
            disabled={busy}
            onClick={screenshot}
            type="button"
          >
            <span className="text-sm">{t("Use site screenshot")}</span>
            <span className="text-muted-foreground text-xs">
              {t("Capture the supplied page without redrawing it")}{" "}
            </span>
          </button>
          <button
            className="-mx-1 flex min-h-9 pointer-coarse:min-h-11 flex-col items-start gap-0.5 rounded-md px-2 py-2 text-left text-destructive-foreground text-sm outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-45"
            disabled={busy}
            onClick={cancel}
            type="button"
          >
            {t("Cancel request")}{" "}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
