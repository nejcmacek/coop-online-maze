import type { Direction } from "@/modules/game/grid";

/** How diagonal a drag has to be for its smaller side to count as well. */
const diagonalRatio = 0.4;

/**
 * Turns a drag into held directions, the main one first. A diagonal drag holds
 * two, so the pawn follows bends without the finger having to be exact.
 */
export function getJoystickDirections(
  x: number,
  y: number,
  deadZone: number,
): Direction[] {
  if (Math.hypot(x, y) < deadZone) return [];
  const horizontal = x < 0 ? "left" : "right";
  const vertical = y < 0 ? "up" : "down";
  const [width, height] = [Math.abs(x), Math.abs(y)];
  const isDiagonal =
    Math.min(width, height) / Math.max(width, height) >= diagonalRatio;
  const [main, other]: Direction[] =
    width > height ? [horizontal, vertical] : [vertical, horizontal];
  return isDiagonal ? [main, other] : [main];
}
