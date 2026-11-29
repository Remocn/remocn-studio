"use client";

import { RotateCwIcon, ScrollTextIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { useRevealInFinder } from "@/hooks/use-reveal-in-finder";
import { type Sidecar, useSidecar } from "@/hooks/use-sidecar";
import { t, translateMessage } from "@/lib/i18n";
import { SidecarStreamTest } from "./sidecar-stream-test";

type Phase = Sidecar["phase"];

const LABELS: Record<Phase, string> = {
  down: t("Helper stopped"),
  ready: t("Helper"),
  restarting: t("Helper restarting"),
  starting: t("Helper starting"),
  unknown: t("Helper"),
};

const DOTS: Record<Phase, string> = {
  down: "text-destructive border-destructive hover:text-destructive",
  ready:
    "text-success-foreground border-success-foreground hover:text-success-foreground",
  restarting:
    "text-warning-foreground border-warning-foreground hover:text-warning-foreground",
  starting:
    "text-warning-foreground border-warning-foreground hover:text-warning-foreground",
  unknown:
    "text-muted-foreground border-muted-foreground hover:text-muted-foreground",
};

export function SidecarStatus() {
  const sidecar = useSidecar();
  const logPath = sidecar.status?.logPath ?? null;
  const { canReveal, reveal } = useRevealInFinder(logPath);

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            aria-invalid={sidecar.phase === "down"}
            className={DOTS[sidecar.phase]}
            size="sm"
            variant="outline"
          />
        }
      >
        {LABELS[sidecar.phase]}
      </PopoverTrigger>

      <PopoverContent align="end" className="w-88 gap-3" side="bottom">
        <div className="flex flex-col gap-1">
          <PopoverTitle className="text-sm">
            {LABELS[sidecar.phase]}
          </PopoverTitle>
          <p className="text-muted-foreground text-xs">{describe(sidecar)}</p>
        </div>

        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
          <dt className="text-muted-foreground">{t("Process")}</dt>
          <dd className="font-mono">{sidecar.status?.pid ?? "—"}</dd>
          <dt className="text-muted-foreground">{t("Log")}</dt>
          <dd className="truncate font-mono" title={logPath ?? undefined}>
            {logPath ?? "—"}
          </dd>
        </dl>

        <div className="flex items-center gap-1">
          <Button onClick={sidecar.restart} size="xs" variant="outline">
            <RotateCwIcon data-icon="inline-start" />
            {t("Restart")}{" "}
          </Button>
          <Button
            disabled={!canReveal}
            onClick={reveal}
            size="xs"
            variant="ghost"
          >
            <ScrollTextIcon data-icon="inline-start" />
            {t("Reveal log")}{" "}
          </Button>
        </div>

        {sidecar.restartError ? (
          <p className="text-destructive text-xs">
            {translateMessage(sidecar.restartError)}
          </p>
        ) : null}

        <Separator />

        <SidecarStreamTest disabled={!sidecar.isReady} />
      </PopoverContent>
    </Popover>
  );
}

function describe(sidecar: Sidecar): string {
  const { status } = sidecar;

  if (status === null) {
    return t("Waiting for the Tauri core");
  }

  if (status.detail !== null) {
    return status.attempt > 1
      ? t(
          "{0} Attempt {1} of 4",
          translateMessage(status.detail),
          status.attempt
        )
      : translateMessage(status.detail);
  }

  switch (status.phase) {
    case "ready":
      return t("Running, and answering requests");
    case "starting":
      return status.attempt > 1
        ? t("Starting, attempt {0} of 4", status.attempt)
        : t("Starting");
    default:
      return "";
  }
}
