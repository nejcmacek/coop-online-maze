import classNames from "classnames";
import type { HTMLAttributes, PropsWithChildren } from "react";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  size?: "sm" | "md" | "lg";
}

export function Card({
  children,
  size = "md",
  className,
  ...rest
}: PropsWithChildren<CardProps>) {
  return (
    <div
      className={classNames(
        className,
        "border border-foreground/10 bg-background/70 p-3 shadow-lg backdrop-blur",
        {
          "rounded-md p-5": size === "sm",
          "rounded-xl p-6": size === "md",
          "rounded-2xl p-8": size === "lg",
        },
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
