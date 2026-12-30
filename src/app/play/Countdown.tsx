import { type FC, useEffect, useState } from "react";

export interface CountdownProps {
  /** Time left at the moment this was received. */
  remainingMs: number;
}

export const Countdown: FC<CountdownProps> = ({ remainingMs }) => {
  const [seconds, setSeconds] = useState(() => Math.ceil(remainingMs / 1000));

  useEffect(() => {
    const endsAt = performance.now() + remainingMs;
    const update = () =>
      setSeconds(Math.max(1, Math.ceil((endsAt - performance.now()) / 1000)));
    update();
    const interval = setInterval(update, 50);
    return () => clearInterval(interval);
  }, [remainingMs]);

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <span
        key={seconds}
        className="animate-[countdown_1s_ease-out_both] text-[12rem] font-bold text-white select-none [text-shadow:0_4px_40px_black]"
      >
        {seconds}
      </span>
    </div>
  );
};
