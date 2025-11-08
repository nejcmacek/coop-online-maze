"use client";

import classNames from "classnames";
import type { ReactNode } from "react";

export interface HotkeyBadgeProps {
  children: ReactNode;
  className?: string;
}

export function HotkeyBadge({ children, className }: HotkeyBadgeProps) {
  return (
    <kbd
      className={classNames(
        "inline-flex shrink-0 items-center justify-center min-w-[1ch] h-5 px-1 text-xs font-semibold rounded select-none border border-foreground/20 bg-foreground/5 [.bright_&]:border-background/20 [.bright_&]:bg-background/5",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
