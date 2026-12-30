import { useEffect } from "react";
import type { Direction } from "@/modules/game/grid";
import { useGameClient } from "@/modules/game-client/GameClientContext";

/** By position on the keyboard, so it works with any layout. */
const directionsByKey: Record<string, Direction> = {
  KeyW: "up",
  KeyA: "left",
  KeyS: "down",
  KeyD: "right",
  ArrowUp: "up",
  ArrowLeft: "left",
  ArrowDown: "down",
  ArrowRight: "right",
};

/** Tells the server which directions are held, the server does the moving. */
export function useMovementKeys(isEnabled: boolean) {
  const client = useGameClient();

  useEffect(() => {
    if (!isEnabled) return;
    let heldKeys: string[] = []; // the most recent first

    const send = (pressed?: Direction) => {
      const held = new Set(heldKeys.map((key) => directionsByKey[key]));
      client.sendInput([...held], pressed);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const direction = directionsByKey[e.code];
      if (!direction || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      if (e.repeat) return;
      heldKeys = [e.code, ...heldKeys.filter((key) => key !== e.code)];
      send(direction);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      // macOS doesn't report other keys being released while ⌘ is held
      const isReleasingAll = e.key === "Meta";
      if (!isReleasingAll && !heldKeys.includes(e.code)) return;
      heldKeys = isReleasingAll ? [] : heldKeys.filter((k) => k !== e.code);
      send();
    };

    const releaseAll = () => {
      heldKeys = [];
      send();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", releaseAll);
      releaseAll();
    };
  }, [client, isEnabled]);
}
