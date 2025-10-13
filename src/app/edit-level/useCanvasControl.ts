import { type RefObject, useEffect, useState } from "react";
import type { MapGrid, MapTransform } from "./types";
import { EditModeCanvasControl } from "./EditModeCanvasControl";
import type { SaveFileType } from "@/modules/save-files/schemas/latest";

export interface UseCanvasControlProps {
  mapGrid: MapGrid;
  mapTransform: MapTransform;
  image: HTMLImageElement;
  containerRef: RefObject<HTMLDivElement | null>;
  saveFile?: SaveFileType;
}

export function useCanvasControl({
  containerRef,
  image,
  mapGrid,
  mapTransform,
  saveFile,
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

  useEffect(() => {
    if (!canvasControl) return;
    if (!saveFile) return;

    for (const wall of saveFile.map.walls) {
      canvasControl.setWall(wall.row, wall.col, true);
    }

    if (saveFile.map.start) {
      canvasControl.setStartCell(
        saveFile.map.start.row,
        saveFile.map.start.col
      );

      if (saveFile.map.finish) {
        canvasControl.setFinishCell(
          saveFile.map.finish.row,
          saveFile.map.finish.col
        );
      }
    }
  }, [canvasControl, saveFile]);

  return canvasControl;
}
