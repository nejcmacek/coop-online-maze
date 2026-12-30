import { sortBy } from "lodash";
import type { PlayerView } from "./protocol";

export interface RankedPlayer {
  player: PlayerView;
  /** `null` while still in the maze. Players who finish on the same tick share a rank. */
  rank: number | null;
}

export function rankPlayers(players: PlayerView[]): RankedPlayer[] {
  const finishedTicks = players.flatMap(({ finishTick }) => finishTick ?? []);

  return sortBy(players, ({ finishTick }) => finishTick ?? Infinity).map(
    (player) => {
      const { finishTick } = player;
      if (finishTick === null) return { player, rank: null };
      const fasterCount = finishedTicks.filter((t) => t < finishTick).length;
      return { player, rank: fasterCount + 1 };
    },
  );
}

export function formatRank(rank: number) {
  const lastTwo = rank % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${rank}th`;
  return `${rank}${{ 1: "st", 2: "nd", 3: "rd" }[rank % 10] ?? "th"}`;
}

export function formatTicks(ticks: number, tickMs: number) {
  const totalSeconds = (ticks * tickMs) / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = (Math.floor((totalSeconds % 60) * 10) / 10).toFixed(1);
  return `${minutes}:${seconds.padStart(4, "0")}`;
}
