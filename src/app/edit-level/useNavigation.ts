import {
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useEffect,
  useState,
} from "react";
import type { CanvasControl } from "./CanvasControl";
import type { MapTransform } from "./types";
import type { EditMode } from "./useEditMode";

export function useNavigation(
  canvasControl: CanvasControl | null,
  containerRef: RefObject<HTMLDivElement | null>,
  editMode: EditMode,
  setMapTransform: Dispatch<SetStateAction<MapTransform>>
) {
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    let isDragging = false;
    let lastPointerPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      const isRegularPanMode = editMode === "pan" && e.button === 0;
      const isMiddleButtonPan = e.button === 1;
      if (!isRegularPanMode && !isMiddleButtonPan) return;
      e.preventDefault();
      isDragging = true;
      setIsDragging(true);
      lastPointerPos = { x: e.clientX, y: e.clientY };
      element.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const { x: lx, y: ly } = lastPointerPos;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lastPointerPos = { x: e.clientX, y: e.clientY };

      if (dx === 0 && dy === 0) return;

      setMapTransform((prev) => ({
        ...prev,
        panX: prev.panX + dx,
        panY: prev.panY + dy,
      }));
    };

    const endDrag = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      setIsDragging(false);
      element.releasePointerCapture(e.pointerId);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();

      const unit =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? element.clientHeight : 1;
      const deltaY = e.deltaY * unit;
      const zoomFactor = Math.exp(-deltaY * 0.0015);

      const rect = element.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      setMapTransform(
        (prev) =>
          canvasControl?.zoomAroundPoint(
            { x: cx, y: cy },
            prev.zoomLevel * zoomFactor
          ) ?? prev
      );
    };

    element.addEventListener("pointerdown", onPointerDown);
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerup", endDrag);
    element.addEventListener("pointercancel", endDrag);
    element.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      element.removeEventListener("pointerdown", onPointerDown);
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerup", endDrag);
      element.removeEventListener("pointercancel", endDrag);
      element.removeEventListener("wheel", onWheel);
      if (isDragging) {
        setIsDragging(false);
      }
    };
  }, [canvasControl, setMapTransform, containerRef, editMode]);

  return { isDragging };
}
