"use client";

import { useId } from "react";

export interface TextFieldProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
}

export function TextField({
  label,
  hint,
  className,
  ...props
}: TextFieldProps) {
  const id = useId();

  return (
    <div className={"flex w-full flex-col gap-1.5"}>
      {label ? (
        <label htmlFor={id} className="text-sm text-foreground/80">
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
      {hint ? <p className="text-xs text-foreground/60">{hint}</p> : null}
    </div>
  );
}
