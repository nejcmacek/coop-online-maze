import classNames from "classnames";
import type { FC } from "react";
import { PlayerBadge } from "@/components/PlayerBadge";
import type { PlayerView } from "@/modules/game/protocol";
import { formatRank, formatTicks, rankPlayers } from "@/modules/game/ranking";

export interface ScoreListProps {
  players: PlayerView[];
  selfId: string;
  tickMs: number;
  isGameOver: boolean;
}

const rankColors: Record<number, string> = {
  1: "text-yellow-500",
  2: "text-slate-400",
  3: "text-amber-700",
};

export const ScoreList: FC<ScoreListProps> = ({
  players,
  selfId,
  tickMs,
  isGameOver,
}) => {
  return (
    <ol className="flex flex-col gap-1.5">
      {rankPlayers(players).map(({ player, rank }) => (
        <li key={player.id} className="flex items-center gap-3">
          <span
            className={classNames([
              "w-9 shrink-0 text-sm font-bold select-none",
              rank === null ? "text-foreground/30" : rankColors[rank],
            ])}
          >
            {rank === null ? "–" : formatRank(rank)}
          </span>
          <div className="min-w-0 flex-1">
            <PlayerBadge {...player} isSelf={player.id === selfId} />
          </div>
          <span className="shrink-0 font-mono text-sm tabular-nums text-foreground/60 select-none">
            {player.finishTick !== null
              ? formatTicks(player.finishTick, tickMs)
              : isGameOver
                ? "lost"
                : "in maze"}
          </span>
        </li>
      ))}
    </ol>
  );
};
