import { Card } from "@/components/Card";
import classNames from "classnames";
import type { MapGrid } from "./types";
import type { EditModeCanvasControl } from "./EditModeCanvasControl";
import { useCallback } from "react";
import { DownloadMapButton } from "./DownloadMapButton";
import { SaveMapButton } from "./SaveMapButton";

export interface ExportMapCardProps {
  className?: string;
  mapGrid: MapGrid;
  imageSrc: string;
  canvasControl: EditModeCanvasControl | null;
}

export function ExportMapCard({
  className,
  mapGrid,
  imageSrc,
  canvasControl,
}: ExportMapCardProps) {
  const getMapData = useCallback(() => {
    if (!canvasControl) return null;
    return {
      version: "1.0",
      image: imageSrc,
      grid: mapGrid,
      map: {
        walls: [...canvasControl.getAllWalls()],
        start: canvasControl.getStartCell() ?? undefined,
        finish: canvasControl.getFinishCell() ?? undefined,
      },
    };
  }, [canvasControl, mapGrid, imageSrc]);

  return (
    <Card
      className={classNames(
        className,
        "flex flex-wrap items-center gap-4 items-end",
      )}
    >
      <DownloadMapButton getMapData={getMapData} />
      <SaveMapButton getMapData={getMapData} />
    </Card>
  );
}
