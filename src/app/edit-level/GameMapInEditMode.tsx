"use client";

import classNames from "classnames";
import { memo, useRef, useState } from "react";
import type { MapGrid, MapTransform } from "./types";
import { useCanvasControl } from "./useCanvasControl";
import { useNavigation } from "./useNavigation";
import { useEditMode, type EditMode } from "./useEditMode";
import { useWallPointMode } from "./useWallPointMode";
import { useEditStartFinishMode } from "./useEditStartFinishMode";
import { MapGridEditCard } from "./MapGridEditCard";
import { EditModeSelectorCard } from "./EditModeSelectorCard";
import { ExportMapCard } from "./ExportMapCard";
import { TitleCard } from "./TitleCard";

const image = new Image();
image.src =
  "https://i.pinimg.com/736x/84/08/b0/8408b0f2c5bf196d08cd18ee817c35a2.jpg"; // Replace with actual image

export const GameMapInEditMode = memo(() => {
  const [editMode, setEditMode] = useEditMode();
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapTransform, setMapTransform] = useState<MapTransform>({
    zoomLevel: 1,
    panX: 0,
    panY: 0,
  });
  const [mapGrid, setMapGrid] = useState<MapGrid>({
    offsetX: 0,
    offsetY: 0,
    size: 48,
  });

  const canvasControl = useCanvasControl({
    containerRef,
    image,
    mapGrid: mapGrid,
    mapTransform: mapTransform,
  });

  useNavigation(canvasControl, containerRef, editMode, setMapTransform);
  useWallPointMode(canvasControl, containerRef, editMode);
  useEditStartFinishMode(canvasControl, containerRef, editMode);

  return (
    <div className="relative h-full z-0">
      <div
        ref={containerRef}
        className={classNames("h-full -z-10", {
          "cursor-grab": editMode === "pan",
        })}
      />
      <div className="z-0 pointer-events-none inset-0 absolute p-4 flex flex-wrap justify-between items-start gap-4">
        <TitleCard className="pointer-events-auto" />
        <div className="z-0 flex flex-wrap flex-col gap-4 items-end self-stretch">
          <MapGridEditCard
            mapGrid={mapGrid}
            setMapGrid={setMapGrid}
            className="pointer-events-auto w-3xs"
          />
          <EditModeSelectorCard
            editMode={editMode}
            setEditMode={setEditMode}
            canvasControl={canvasControl}
            className="pointer-events-auto w-3xs"
          />
          <ExportMapCard
            mapGrid={mapGrid}
            canvasControl={canvasControl}
            className="pointer-events-auto mt-auto"
          />
        </div>
      </div>
    </div>
  );
});
