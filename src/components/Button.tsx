"use client";

import classNames from "classnames";
import type * as React from "react";

type Variant = "primary" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";
type Layout = "text" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  layout?: Layout;
}

const base =
  "inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus-visible:ring-2 ring-foreground/20 ring-offset-2 ring-offset-background active:scale-[.98] disabled:opacity-50 disabled:cursor-not-allowed select-none";

const textSizes: Record<Size, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2 text-base",
  lg: "px-5 py-3 text-lg",
};

const iconSizes: Record<Size, string> = {
  sm: "w-8 h-8 leading-8 text-sm",
  md: "w-10 h-10 leading-10 text-base",
  lg: "w-13 h-13 leading-13 text-lg",
};

const layouts: Record<Layout, string> = {
  text: "rounded-lg",
  icon: "aspect-square !rounded-full",
};

const layoutSizes: Record<Layout, Record<Size, string>> = {
  text: textSizes,
  icon: iconSizes,
};

const variants: Record<Variant, string> = {
  primary: "bg-foreground text-background hover:bg-foreground/90 shadow-sm",
  secondary:
    "bg-transparent text-foreground border border-foreground/20 hover:bg-foreground/5",
  ghost: "bg-transparent text-foreground hover:bg-foreground/10",
};

export function Button({
  className,
  children,
  variant = "primary",
  size = "md",
  layout = "text",
  fullWidth,
  ...props
}: ButtonProps) {
  return (
    <button
      className={classNames(
        base,
        variants[variant],
        layouts[layout],
        layoutSizes[layout][size],
        className,
        {
          "w-full": fullWidth,
        },
      )}
      {...props}
    >
      {children}
    </button>
  );
}
