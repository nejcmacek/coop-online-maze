import { sortBy } from "lodash";
import type { PlayerView } from "./protocol";

export interface RankedPlayer {
  player: PlayerView;
  /** `null` while still in the maze. Players who finish at the same moment share a rank. */
  rank: number | null;
}

export function rankPlayers(players: PlayerView[]): RankedPlayer[] {
  const finishTimes = players.flatMap(({ finishMs }) => finishMs ?? []);

  return sortBy(players, ({ finishMs }) => finishMs ?? Infinity).map(
    (player) => {
      const { finishMs } = player;
      if (finishMs === null) return { player, rank: null };
      const fasterCount = finishTimes.filter((t) => t < finishMs).length;
      return { player, rank: fasterCount + 1 };
    },
  );
}

export function formatRank(rank: number) {
  const lastTwo = rank % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${rank}th`;
  return `${rank}${{ 1: "st", 2: "nd", 3: "rd" }[rank % 10] ?? "th"}`;
}

export function formatTime(ms: number) {
  const totalSeconds = ms / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = (Math.floor((totalSeconds % 60) * 10) / 10).toFixed(1);
  return `${minutes}:${seconds.padStart(4, "0")}`;
}
