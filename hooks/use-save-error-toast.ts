"use client";

import { useEffect, useRef } from "react";
import { toastManager } from "@/components/ui/toast";
import { t } from "@/lib/i18n";

export function useSaveErrorToast(saveError: boolean, retry: () => void): void {
  const latest = useRef(retry);

  useEffect(() => {
    latest.current = retry;
  }, [retry]);

  useEffect(() => {
    if (!saveError) {
      return;
    }
    const id = toastManager.add({
      actionProps: {
        children: t("Try again"),
        onClick: () => latest.current(),
      },
      description: t("The overview may come back next time."),
      timeout: 0,
      title: t("Your place in the overview couldn’t be saved"),
      type: "error",
    });
    return () => {
      toastManager.close(id);
    };
  }, [saveError]);
}
