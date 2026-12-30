import type { Direction } from "@/modules/game/grid";
import { getJoystickDirections } from "./getJoystickDirections";

/** Far enough that a worn stick at rest, or one springing back, doesn't count. */
const stickDeadZone = 0.5;

/** Where the "standard" layout, common to most controllers, has the D-pad. */
const directionsByButton: [number, Direction][] = [
  [12, "up"],
  [13, "down"],
  [14, "left"],
  [15, "right"],
];

/**
 * Directions held on the D-pad, or else on either stick, the main one first.
 * On the D-pad that's the last one pressed, same as on the keyboard.
 */
export function getGamepadDirections(
  { buttons, axes, mapping }: Pick<Gamepad, "buttons" | "axes" | "mapping">,
  previous: Direction[],
): Direction[] {
  const isStandard = mapping === "standard";

  if (isStandard) {
    const held = directionsByButton
      .filter(([button]) => buttons[button]?.pressed)
      .map(([, direction]) => direction);
    if (held.length > 0) {
      return [
        ...held.filter((direction) => !previous.includes(direction)),
        ...previous.filter((direction) => held.includes(direction)),
      ];
    }
  }

  const [leftX = 0, leftY = 0, rightX = 0, rightY = 0] = axes;
  const left = getJoystickDirections(leftX, leftY, stickDeadZone);
  // elsewhere, these axes may be something else, such as triggers
  if (left.length > 0 || !isStandard) return left;
  return getJoystickDirections(rightX, rightY, stickDeadZone);
}
