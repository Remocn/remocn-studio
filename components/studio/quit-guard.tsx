"use client";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useQuitGuard } from "@/hooks/use-quit-guard";
import { t } from "@/lib/i18n";
import { useStudio } from "./studio-provider";

export function QuitGuard() {
  const { hasRunningTurns } = useStudio();
  const guard = useQuitGuard(hasRunningTurns);

  return (
    <AlertDialog onOpenChange={guard.setAsking} open={guard.isAsking}>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("Quit while a turn is running?")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t(
              "Turns still running are stopped where they are. Whatever has already been written to disk stays; the block being streamed is lost."
            )}{" "}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>
            {t("Keep working")}{" "}
          </AlertDialogClose>
          <AlertDialogClose
            onClick={guard.quitAnyway}
            render={<Button variant="destructive" />}
          >
            {t("Quit")}{" "}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
