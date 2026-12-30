import { useEffect } from "react";
import type { Direction } from "@/modules/game/grid";
import { getGamepadDirections } from "./getGamepadDirections";
import { useHeldDirections } from "./useHeldDirections";

/** Moves the pawn with any connected controller. */
export function useGamepad(isEnabled: boolean) {
  const hold = useHeldDirections();

  useEffect(() => {
    if (!isEnabled) return;
    let held: Direction[] = [];
    let frame = 0;

    // controllers have no events for being used, they can only be asked
    const poll = () => {
      frame = requestAnimationFrame(poll);
      held = document.hasFocus() ? readGamepads(held) : [];
      hold(held);
    };

    // frames stop in a hidden tab, so letting go can't wait for the next one
    const release = () => {
      held = [];
      hold(held);
    };

    poll();
    window.addEventListener("blur", release);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", release);
      release();
    };
  }, [hold, isEnabled]);
}

function readGamepads(previous: Direction[]) {
  // some browsers only have it on https and localhost
  const gamepads = navigator.getGamepads?.() ?? [];
  for (const gamepad of gamepads) {
    if (!gamepad?.connected) continue;
    const held = getGamepadDirections(gamepad, previous);
    if (held.length > 0) return held;
  }
  return [];
}
