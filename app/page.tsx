"use client";

import dynamic from "next/dynamic";
import { ContextMenuGuard } from "@/components/studio/context-menu-guard";

// The desktop locale is stored on this device. Render after it is available
// rather than hydrating an English static export with translated client text.
const AppShell = dynamic(
  () =>
    import("@/components/studio/app-shell").then((module) => module.AppShell),
  { ssr: false }
);
const WindowControls = dynamic(
  () =>
    import("@/components/studio/window-controls").then(
      (module) => module.WindowControls
    ),
  { ssr: false }
);

export default function Page() {
  return (
    <>
      <ContextMenuGuard />
      <AppShell />
      <WindowControls />
    </>
  );
}
