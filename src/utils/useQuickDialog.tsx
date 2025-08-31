import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { DialogButtonHolder } from "@/components/DialogButtonHolder";
import { DialogContent } from "@/components/DialogContent";
import { useCallback, useEffect, useRef, useState } from "react";

export type QuickDialogButtons = "ok" | "cancel" | "yes" | "no" | "confirm";
export type QuickDialogResult = QuickDialogButtons | "dismissed";

export interface QuickDialog {
  title: string;
  message: string;
  buttons: QuickDialogButtons[];
}

const quickDialogButtons: Record<
  QuickDialogButtons,
  { label: string; variant: "primary" | "secondary" }
> = {
  ok: { label: "OK", variant: "primary" },
  cancel: { label: "Cancel", variant: "secondary" },
  yes: { label: "Yes", variant: "primary" },
  no: { label: "No", variant: "secondary" },
  confirm: { label: "Confirm", variant: "primary" },
};

export function useQuickDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [dialogData, setDialogData] = useState<QuickDialog | null>(null);
  const promiseResolveRef = useRef<
    ((result: QuickDialogResult) => void) | null
  >(null);

  const showQuickDialog = useCallback(
    (data: QuickDialog): Promise<QuickDialogResult> => {
      if (promiseResolveRef.current) {
        throw new Error("A QuickDialog is already open.");
      }

      setDialogData(data);
      setIsOpen(true);

      return new Promise<QuickDialogResult>((resolve) => {
        promiseResolveRef.current = resolve;
      });
    },
    [],
  );

  const handleClose = (result: QuickDialogResult) => {
    promiseResolveRef.current?.(result);
    promiseResolveRef.current = null;
    setIsOpen(false);
  };

  useEffect(() => {
    return () => promiseResolveRef.current?.("dismissed");
  }, []);

  const quickDialog = (
    <Dialog isOpen={isOpen} onClose={() => handleClose("dismissed")}>
      <DialogContent
        title={dialogData?.title ?? ""}
        onClose={() => handleClose("dismissed")}
        footer={
          <DialogButtonHolder>
            {dialogData?.buttons.map((button) => (
              <Button
                key={button}
                variant={quickDialogButtons[button].variant}
                onClick={() => handleClose(button)}
                type="button"
              >
                {quickDialogButtons[button].label}
              </Button>
            ))}
          </DialogButtonHolder>
        }
      >
        <p className="text-sm text-foreground select-none">
          {dialogData?.message}
        </p>
      </DialogContent>
    </Dialog>
  );

  return { quickDialog, showQuickDialog };
}
