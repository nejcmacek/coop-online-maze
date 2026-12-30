"use client";

import classNames from "classnames";
import { type ReactNode, useId } from "react";

export interface TextFieldProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  supportText?: string;
  supportTextType?: "info" | "error";
  badge?: ReactNode;
  /** Focuses the field when the dialog it's in opens. */
  "data-autofocus"?: boolean;
}

export function TextField({
  label,
  supportText,
  supportTextType = "info",
  className,
  badge,
  ...props
}: TextFieldProps) {
  const id = useId();
  const hasLabelOrBadge = !!label || !!badge;

  return (
    <div className="flex w-full flex-col gap-1.5">
      {hasLabelOrBadge && (
        <div className="flex gap-0.5 items-center justify-between">
          {label && (
            <label
              htmlFor={id}
              className="max-w-full text-sm text-foreground/80 select-none truncate"
              title={label}
            >
              {label}
            </label>
          )}
          {badge && <div className="ml-auto flex">{badge}</div>}
        </div>
      )}
      <input
        id={id}
        className={classNames(
          "w-full rounded-lg border border-foreground/20 bg-background/70 px-3 py-2 text-foreground shadow-sm",
          "placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-foreground/20",
          className
        )}
        {...props}
      />
      {supportText ? (
        <p
          className={classNames("text-xs select-none", {
            "text-foreground/60": supportTextType === "info",
            "text-red-500": supportTextType === "error",
          })}
        >
          {supportText}
        </p>
      ) : null}
    </div>
  );
}
