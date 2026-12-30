import { type FC, useEffect, useState } from "react";
import { formatTicks } from "@/modules/game/ranking";
import { useGameClient } from "@/modules/game-client/GameClientContext";

export interface GameClockProps {
  /** Tick from the last full state, until the next one arrives. */
  tick: number;
  tickMs: number;
}

export const GameClock: FC<GameClockProps> = ({ tick, tickMs }) => {
  const client = useGameClient();
  const [currentTick, setCurrentTick] = useState(tick);

  useEffect(() => setCurrentTick(tick), [tick]);
  useEffect(() => client.subscribeToTicks(setCurrentTick), [client]);

  return (
    <span className="font-mono tabular-nums select-none">
      {formatTicks(currentTick, tickMs)}
    </span>
  );
};
