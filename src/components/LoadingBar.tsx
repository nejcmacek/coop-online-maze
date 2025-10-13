import classNames from "classnames";
import { ProgressBar, type ProgressBarProps } from "@/components/ProgressBar";

export interface LoadingBarProps extends ProgressBarProps {}

export function LoadingBar({ className, ...rest }: LoadingBarProps) {
  return (
    <div className={classNames("flex flex-col gap-2 items-center", className)}>
      <p className="select-none text-sm text-foreground/60">Loading...</p>
      <ProgressBar {...rest} />
    </div>
  );
}
