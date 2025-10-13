"use client";

import classNames from "classnames";
import { useId } from "react";

export interface TextFieldProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  supportText?: string;
  supportTextType?: "info" | "error";
}

export function TextField({
  label,
  supportText,
  supportTextType = "info",
  className,
  ...props
}: TextFieldProps) {
  const id = useId();

  return (
    <div className={"flex w-full flex-col gap-1.5"}>
      {label ? (
        <label htmlFor={id} className="text-sm text-foreground/80 select-none">
          {label}
        </label>
      ) : null}
      <input
        id={id}
        className={[
          "w-full rounded-lg border border-foreground/20 bg-background/70 px-3 py-2 text-foreground shadow-sm",
          "placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-foreground/20",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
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
