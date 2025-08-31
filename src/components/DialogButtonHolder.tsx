import type { PropsWithChildren } from "react";

export function DialogButtonHolder({ children }: PropsWithChildren) {
  return <div className="flex flex-wrap gap-2 justify-end">{children}</div>;
}
