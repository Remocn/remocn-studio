"use client";

import { Component, type ErrorInfo } from "react";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { reportRenderCrash } from "@/lib/studio/crash";

// Outside `StudioProvider`, deliberately: a render error thrown while the
// workspace is being built is exactly the kind of crash nobody would ever
// write in about, and a boundary inside the provider could not catch it.
//
// It earns its place with or without a Sentry client. React 19 unmounts the
// whole tree when a render throws and nothing catches it, so what this
// replaces is not an error screen but a black window — and a report with no
// reporter started is dropped, so the fallback is the same with consent
// withheld.
export class CrashBoundary extends Component<
  { children: React.ReactNode },
  { hasCrashed: boolean }
> {
  state = { hasCrashed: false };

  static getDerivedStateFromError() {
    return { hasCrashed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    reportRenderCrash(error, info.componentStack ?? "");
  }

  render() {
    return this.state.hasCrashed ? <CrashScreen /> : this.props.children;
  }
}

function reload() {
  window.location.reload();
}

function CrashScreen() {
  return (
    <div
      className="flex h-full flex-col items-center justify-center gap-4 bg-background px-8 text-center"
      data-tauri-drag-region
    >
      <div className="flex flex-col gap-1.5">
        <h1 className="font-heading text-sm">
          {t("The studio stopped drawing")}
        </h1>
        <p className="max-w-sm text-muted-foreground text-xs leading-snug">
          {t(
            "Your projects and every conversation are on disk and are untouched by this. Reloading rebuilds the window from them."
          )}{" "}
        </p>
      </div>

      <Button onClick={reload} size="sm" variant="outline">
        {t("Reload the window")}{" "}
      </Button>
    </div>
  );
}
