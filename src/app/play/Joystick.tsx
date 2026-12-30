import { type FC, type PointerEvent, useState } from "react";
import { getJoystickDirections } from "./getJoystickDirections";
import { useHeldDirections } from "./useHeldDirections";

const reachPx = 44;
const deadZonePx = 14;

interface Drag {
  pointerId: number;
  origin: { x: number; y: number };
  offset: { x: number; y: number };
}

/**
 * Moves the pawn by touch. Dragging can start anywhere, the joystick then
 * appears under the finger. It ignores the mouse, which has a keyboard next to it.
 */
export const Joystick: FC = () => {
  const [drag, setDrag] = useState<Drag | null>(null);
  const hold = useHeldDirections();

  const handlePointerDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" || drag) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    setDrag({
      pointerId: e.pointerId,
      origin: { x: e.clientX - rect.left, y: e.clientY - rect.top },
      offset: { x: 0, y: 0 },
    });
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (e.pointerId !== drag?.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - drag.origin.x;
    const y = e.clientY - rect.top - drag.origin.y;
    const shrink = Math.min(1, reachPx / Math.max(1, Math.hypot(x, y)));
    setDrag({ ...drag, offset: { x: x * shrink, y: y * shrink } });
    hold(getJoystickDirections(x, y, deadZonePx));
  };

  const handlePointerEnd = (e: PointerEvent) => {
    if (e.pointerId !== drag?.pointerId) return;
    setDrag(null);
    hold([]);
  };

  return (
    <div
      className="absolute inset-0 touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      <div
        className="pointer-events-none absolute hidden size-28 -translate-1/2 rounded-full border-2 border-white/40 bg-white/10 backdrop-blur-xs pointer-coarse:block"
        style={
          drag
            ? { left: drag.origin.x, top: drag.origin.y, display: "block" }
            : { left: "50%", bottom: "-1.5rem", opacity: 0.6 }
        }
      >
        <div
          className="absolute top-1/2 left-1/2 size-12 -translate-1/2 rounded-full bg-white/70 shadow-lg"
          style={
            drag
              ? {
                  transform: `translate(${drag.offset.x}px, ${drag.offset.y}px)`,
                }
              : undefined
          }
        />
      </div>
    </div>
  );
};
