import { type RefObject, useEffect } from "react";
import type { EditModeCanvasControl } from "./EditModeCanvasControl";
import type { EditMode } from "./useEditMode";

export function useEditStartFinishMode(
  canvasControl: EditModeCanvasControl | null,
  containerRef: RefObject<HTMLDivElement | null>,
  editMode: EditMode
) {
  useEffect(() => {
    if (editMode !== "set-start") return;
    if (!canvasControl) return;
    if (!containerRef.current) return;

    const element = containerRef.current;

    const onClick = (e: MouseEvent) => {
      const { row, col } = canvasControl.screenToCell(e.clientX, e.clientY);
      canvasControl.setStartCell(row, col);
    };

    element.addEventListener("click", onClick);
    return () => {
      element.removeEventListener("click", onClick);
    };
  }, [canvasControl, editMode, containerRef]);

  useEffect(() => {
    if (editMode !== "set-finish") return;
    if (!canvasControl) return;
    if (!containerRef.current) return;

    const element = containerRef.current;

    const onClick = (e: MouseEvent) => {
      const { row, col } = canvasControl.screenToCell(e.clientX, e.clientY);
      canvasControl.setFinishCell(row, col);
    };

    element.addEventListener("click", onClick);
    return () => {
      element.removeEventListener("click", onClick);
    };
  }, [canvasControl, editMode, containerRef]);
}
