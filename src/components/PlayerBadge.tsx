import classNames from "classnames";
import type { FC } from "react";

export interface PlayerBadgeProps {
  name: string;
  color: string;
  isSelf?: boolean;
  isConnected?: boolean;
}

/** A player's name next to their pawn. */
export const PlayerBadge: FC<PlayerBadgeProps> = ({
  name,
  color,
  isSelf = false,
  isConnected = true,
}) => {
  return (
    <span
      className={classNames([
        "flex min-w-0 items-center gap-2",
        { "opacity-40": !isConnected },
      ])}
      title={isConnected ? name : `${name} (disconnected)`}
    >
      <span
        className="size-4 shrink-0 rounded-full border border-black/60"
        style={{ backgroundColor: color }}
      />
      <span
        className={classNames([
          "truncate select-none",
          { "font-bold": isSelf },
        ])}
      >
        {name}
      </span>
      {isSelf && (
        <span className="text-xs text-foreground/60 select-none">you</span>
      )}
    </span>
  );
};
