import classNames from "classnames";
import React, {
  FC,
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
  PropsWithChildren,
  ReactNode,
} from "react";
import { Button } from "./Button";
import { Card } from "./Card";

export interface DialogContentProps {
  title: string;
  showCloseButton?: boolean;
  onClose: () => void;
  size?: "sm" | "md" | "lg" | "unrestrained";
  footer?: ReactNode;
  className?: string;
}

export function DialogContent({
  title,
  showCloseButton = true,
  onClose,
  size = "md",
  footer,
  className,
  children,
}: PropsWithChildren<DialogContentProps>) {
  return (
    <Card
      size={size === "unrestrained" ? "lg" : size}
      className={classNames("max-h-full flex flex-col gap-4", {
        "w-md": size === "sm",
        "w-xl": size === "md",
        "w-2xl": size === "lg",
      })}
    >
      <div className="flex gap-1.5 justify-between">
        <h1 className="text-wrap text-foreground text-xl select-none">
          {title}
        </h1>
        {showCloseButton && (
          <Button
            className="shrink-0"
            onClick={onClose}
            variant="ghost"
            size="sm"
            title="Close"
            type="button"
          >
            ×
          </Button>
        )}
      </div>
      <div className={className}>{children}</div>
      {footer}
    </Card>
  );
}
