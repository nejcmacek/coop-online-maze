import { type RefObject, useEffect, useState } from "react";
import type { MapGrid, MapTransform } from "./types";
import { EditModeCanvasControl } from "./EditModeCanvasControl";

export interface UseCanvasControlProps {
  mapGrid: MapGrid;
  mapTransform: MapTransform;
  image: HTMLImageElement;
  containerRef: RefObject<HTMLDivElement | null>;
}

export function useCanvasControl({
  containerRef,
  image,
  mapGrid,
  mapTransform,
}: UseCanvasControlProps) {
  const [canvasControl, setCanvasControl] =
    useState<EditModeCanvasControl | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: intended this way
  useEffect(() => {
    if (!containerRef.current) throw new Error("Container ref is not set");
    const control = new EditModeCanvasControl(image, containerRef.current);
    setCanvasControl(control);
  }, []);

  useEffect(() => {
    if (!canvasControl) return;
    canvasControl.gridOffsetX = mapGrid.offsetX;
    canvasControl.gridOffsetY = mapGrid.offsetY;
    canvasControl.gridSize = mapGrid.size;
  }, [canvasControl, mapGrid.size, mapGrid.offsetX, mapGrid.offsetY]);

  useEffect(() => {
    if (!canvasControl) return;
    canvasControl.zoomLevel = mapTransform.zoomLevel;
    canvasControl.panX = mapTransform.panX;
    canvasControl.panY = mapTransform.panY;
  }, [
    canvasControl,
    mapTransform.zoomLevel,
    mapTransform.panX,
    mapTransform.panY,
  ]);

  return canvasControl;
}
