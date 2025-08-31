import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import classNames from "classnames";
import { MapGrid } from "./types";
import { EditModeCanvasControl } from "./EditModeCanvasControl";
import { useCallback } from "react";
import { DownloadMapButton } from "./DownloadMapButton";
import { SaveMapButton } from "./SaveMapButton";

export interface ExportMapCardProps {
  className?: string;
  mapGrid: MapGrid;
  canvasControl: EditModeCanvasControl | null;
}

export function ExportMapCard({
  className,
  mapGrid,
  canvasControl,
}: ExportMapCardProps) {
  const getMapData = useCallback(() => {
    if (!canvasControl) return null;
    return {
      version: "1.0",
      image: canvasControl.image.src,
      grid: mapGrid,
      map: {
        walls: [...canvasControl.getAllWalls()],
        start: canvasControl.getStartCell(),
        finish: canvasControl.getFinishCell(),
      },
    };
  }, [canvasControl, mapGrid]);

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
