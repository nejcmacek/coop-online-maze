"use client";

import classNames from "classnames";
import { useEffect, useRef } from "react";
import type {
  DialogHTMLAttributes,
  PropsWithChildren,
  KeyboardEvent,
} from "react";

export interface DialogProps extends DialogHTMLAttributes<HTMLDialogElement> {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Dialog({
  children,
  isOpen,
  onClose,
  className,
  ...rest
}: PropsWithChildren<DialogProps>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const contentHolderRef = useRef<HTMLDivElement>(null);
  const lastClickedElementRef = useRef<EventTarget | null>(null);

  const handleClose = () => {
    onClose?.();
  };

  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.showModal();
      // React's own autoFocus only works on mount, and not when opening a dialog
      dialogRef.current
        ?.querySelector<HTMLElement>("[data-autofocus]")
        ?.focus();
    } else {
      dialogRef.current?.close();
    }
  }, [isOpen]);

  const handlePointerDown = (e: React.PointerEvent) => {
    lastClickedElementRef.current = e.target;
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (
      e.target === dialogRef.current ||
      e.target === contentHolderRef.current
    ) {
      handleClose();
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented) return;

    if (e.key === "Escape") {
      handleClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={classNames(
        "max-w-screen max-h-screen h-screen w-screen text-foreground",
        "bg-transparent backdrop:bg-background/50 backdrop-blur-sm transition-discrete duration-200",
        "starting:open:backdrop:bg-background/0 starting:open:backdrop-blur-none starting:open:[&>div]:scale-75 starting:open:[&>div]:opacity-0",
        "not-open:backdrop:bg-background/0 not-open:backdrop-blur-none not-open:[&>div]:scale-75 not-open:[&>div]:opacity-0",
      )}
      onPointerDown={handlePointerDown}
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      {...rest}
    >
      <div
        ref={contentHolderRef}
        className="flex h-full w-full items-center justify-center p-10 duration-200 transition-discrete"
      >
        {children}
      </div>
    </dialog>
  );
}
