import classNames from "classnames";
import { clamp } from "lodash";

export interface ProgressBarProps {
  value?: number;
  className?: string;
}

export function ProgressBar({ value, className, ...props }: ProgressBarProps) {
  const percentage = clamp((value ?? 0) * 100, 0, 100);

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
      {value === undefined ? (
        <div
          className="h-full w-full animate-[progress-stripes_1s_linear_infinite] rounded-full"
          style={{
            backgroundImage: `repeating-linear-gradient(
              45deg,
              transparent,
              transparent 10px,
              rgba(from var(--foreground) r g b / 0.4) 10px,
              rgba(from var(--foreground) r g b / 0.4) 20px
            )`,
            backgroundSize: "28px 28px",
          }}
        />
      ) : (
        <div
          className="h-full rounded-full bg-foreground"
          style={{ width: `${percentage.toFixed(2)}%` }}
        />
      )}
    </div>
  );
}
