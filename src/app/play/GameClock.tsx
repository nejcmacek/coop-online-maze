import { type FC, useEffect, useState } from "react";
import { formatTime } from "@/modules/game/ranking";

export interface GameClockProps {
  /** The round's time when the last state was received. */
  elapsedMs: number;
  /** When that was, by `performance.now()`. */
  receivedAt: number;
  isRunning: boolean;
}

export const GameClock: FC<GameClockProps> = ({
  elapsedMs,
  receivedAt,
  isRunning,
}) => {
  const [currentMs, setCurrentMs] = useState(elapsedMs);

  useEffect(() => {
    const update = () =>
      setCurrentMs(
        isRunning ? elapsedMs + performance.now() - receivedAt : elapsedMs,
      );
    update();
    if (!isRunning) return;
    const interval = setInterval(update, 100);
    return () => clearInterval(interval);
  }, [elapsedMs, receivedAt, isRunning]);

  return (
    <span className="font-mono tabular-nums select-none">
      {formatTime(currentMs)}
    </span>
  );
};
