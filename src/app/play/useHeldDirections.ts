import { useCallback, useEffect, useRef } from "react";
import type { Direction } from "@/modules/game/grid";
import { useGameClient } from "@/modules/game-client/GameClientContext";

/**
 * For inputs that report all of their held directions at once, the main one
 * first. Tells the server only when they change, and lets go when unmounted.
 */
export function useHeldDirections() {
  const client = useGameClient();
  const heldRef = useRef<Direction[]>([]);

  const hold = useCallback(
    (held: Direction[]) => {
      const previous = heldRef.current;
      if (held.join() === previous.join()) return;
      heldRef.current = held;
      // a quick flick should move by a cell, even if it ends before it can
      const isNew = held.length > 0 && !previous.includes(held[0]);
      client.sendInput(held, isNew ? held[0] : undefined);
    },
    [client],
  );

  useEffect(() => () => hold([]), [hold]);

  return hold;
}
