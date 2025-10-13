import classNames from "classnames";
import { clamp } from "lodash";

export interface ProgressBarProps {
  value: number;
  className?: string;
}

export function ProgressBar({ value, className, ...props }: ProgressBarProps) {
  const percentage = clamp(value * 100, 0, 100);

  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className={classNames([
        "relative h-3 w-[200px] overflow-hidden rounded-full border border-foreground/10",
        className,
      ])}
      {...props}
    >
      <div
        className="h-full rounded-full bg-foreground"
        style={{ width: `${percentage.toFixed(2)}%` }}
      />
    </div>
  );
}
