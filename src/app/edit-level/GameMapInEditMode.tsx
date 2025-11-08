"use client";

import classNames from "classnames";
import { memo, useRef, useState } from "react";
import type { MapGrid, MapTransform } from "./types";
import { useCanvasControl } from "./useCanvasControl";
import { useNavigation } from "./useNavigation";
import { useEditMode } from "./useEditMode";
import { useWallPaintMode } from "./useWallPaintMode";
import { useEditStartFinishMode } from "./useEditStartFinishMode";
import { MapGridEditCard } from "./MapGridEditCard";
import { EditModeSelectorCard } from "./EditModeSelectorCard";
import { ExportMapCard } from "./ExportMapCard";
import { TitleCard } from "./TitleCard";
import type { SaveFileType } from "@/modules/save-files/schemas/latest";

export interface GameMapInEditModeProps {
  image: HTMLImageElement;
  originalImageSrc: string; // may be different than `image.src` since that may be a blob URL
  saveFile?: SaveFileType;
}

export const GameMapInEditMode = memo(
  ({ image, originalImageSrc, saveFile }: GameMapInEditModeProps) => {
    const [editMode, setEditMode] = useEditMode();
    const containerRef = useRef<HTMLDivElement>(null);
    const [mapTransform, setMapTransform] = useState<MapTransform>({
      zoomLevel: 1,
      panX: 0,
      panY: 0,
    });
    const [mapGrid, setMapGrid] = useState<MapGrid>(
      saveFile?.grid ?? {
        offsetX: 0,
        offsetY: 0,
        size: 48,
      }
    );

    const canvasControl = useCanvasControl({
      containerRef,
      image,
      mapGrid,
      mapTransform,
      saveFile,
    });

    const { isDragging } = useNavigation(
      canvasControl,
      containerRef,
      editMode,
      setMapTransform
    );
    useWallPaintMode(canvasControl, containerRef, editMode);
    useEditStartFinishMode(canvasControl, containerRef, editMode);

    return (
      <div className="relative h-full z-0">
        <div
          ref={containerRef}
          className={classNames("h-full -z-10", {
            "cursor-grab": editMode === "pan" && !isDragging,
            "cursor-grabbing": editMode === "pan" && isDragging,
          })}
        />
        <div className="z-0 pointer-events-none inset-0 absolute p-4 flex flex-wrap justify-between items-start gap-4">
          <TitleCard className="pointer-events-auto" />
          <div className="z-0 flex flex-wrap flex-col gap-4 items-end self-stretch">
            <MapGridEditCard
              mapGrid={mapGrid}
              setMapGrid={setMapGrid}
              className="pointer-events-auto w-48"
            />
            <EditModeSelectorCard
              editMode={editMode}
              setEditMode={setEditMode}
              canvasControl={canvasControl}
              className="pointer-events-auto w-48"
            />
            <ExportMapCard
              mapGrid={mapGrid}
              imageSrc={originalImageSrc}
              canvasControl={canvasControl}
              className="pointer-events-auto mt-auto"
            />
          </div>
        </div>
      </div>
    );
  }
);
