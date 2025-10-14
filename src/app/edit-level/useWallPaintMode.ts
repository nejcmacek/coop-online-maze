import { type RefObject, useEffect } from "react";
import type { EditModeCanvasControl } from "./EditModeCanvasControl";
import type { EditMode } from "./useEditMode";

export function useWallPaintMode(
  canvasControl: EditModeCanvasControl | null,
  containerRef: RefObject<HTMLDivElement | null>,
  editMode: EditMode
) {
  useEffect(() => {
    if (!canvasControl) return;
    if (!containerRef.current) return;
    if (editMode !== "draw-walls") return;

    const element = containerRef.current;
    let mode: "add" | "remove" | "none" = "none";
    let pointedId = -1;

    const onPointerDown = (e: PointerEvent) => {
      if (editMode !== "draw-walls") return;
      if (e.button !== 0) return;

      pointedId = e.pointerId;
      element.setPointerCapture(e.pointerId);

      const { row, col } = canvasControl.screenToCell(e.clientX, e.clientY);
      mode = canvasControl.hasWall(row, col) ? "remove" : "add";
      canvasControl.setWall(row, col, mode === "add");
    };

    const onPointerMove = (e: PointerEvent) => {
      if (editMode !== "draw-walls") return;
      if (mode === "none") return;
      const { row, col } = canvasControl.screenToCell(e.clientX, e.clientY);
      canvasControl.setWall(row, col, mode === "add");
    };

    const onEnd = (e: PointerEvent) => {
      mode = "none";
      element.releasePointerCapture(e.pointerId);
    };

    element.addEventListener("pointerdown", onPointerDown);
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerup", onEnd);
    element.addEventListener("pointercancel", onEnd);

    return () => {
      element.removeEventListener("pointerdown", onPointerDown);
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerup", onEnd);
      element.removeEventListener("pointercancel", onEnd);
      try {
        element.releasePointerCapture(pointedId);
      } catch {}
    };
  }, [canvasControl, editMode, containerRef]);
}
