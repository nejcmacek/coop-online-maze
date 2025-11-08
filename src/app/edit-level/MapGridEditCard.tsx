"use client";

import classNames from "classnames";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import type { MapGrid } from "./types";
import { type Dispatch, memo, type SetStateAction } from "react";
import { Card } from "@/components/Card";

export interface MapGridEditCardProps {
  mapGrid: MapGrid;
  setMapGrid: Dispatch<SetStateAction<MapGrid>>;
  className?: string;
}

export const MapGridEditCard = memo<MapGridEditCardProps>(
  ({ mapGrid, setMapGrid, className }) => {
    const setOffsetX = (offsetX: number) => {
      setMapGrid((prev) => ({
        ...prev,
        offsetX,
      }));
    };

    const setOffsetY = (offsetY: number) => {
      setMapGrid((prev) => ({
        ...prev,
        offsetY,
      }));
    };

    const setSize = (size: number) => {
      setMapGrid((prev) => ({
        size,
        offsetX: Math.min(prev.offsetX, size - 1),
        offsetY: Math.min(prev.offsetY, size - 1),
      }));
    };

    return (
      <Card
        className={classNames(
          "flex flex-wrap flex-col items-start gap-3",
          className,
        )}
      >
        <div className="w-full">
          <TextField
            label="Cell size (px)"
            type="number"
            className="w-full"
            min={2}
            max={1000}
            step={1}
            value={mapGrid.size}
            onChange={(e) => {
              const v = e.currentTarget.valueAsNumber;
              setSize(Number.isFinite(v) && v >= 2 ? Math.floor(v) : 2);
            }}
          />
        </div>
        <div className="w-full">
          <TextField
            label="Offset X (px)"
            type="number"
            className="w-full"
            min={0}
            step={1}
            max={mapGrid.size - 1}
            value={mapGrid.offsetX}
            onChange={(e) => {
              const v = e.currentTarget.valueAsNumber;
              setOffsetX(Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
            }}
          />
        </div>
        <div className="w-full">
          <TextField
            label="Offset Y (px)"
            type="number"
            className="w-full"
            min={0}
            step={1}
            max={mapGrid.size - 1}
            value={mapGrid.offsetY}
            onChange={(e) => {
              const v = e.currentTarget.valueAsNumber;
              setOffsetY(Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
            }}
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          className="self-end"
          onClick={() => {
            setOffsetX(0);
            setOffsetY(0);
          }}
        >
          Reset offset
        </Button>
      </Card>
    );
  },
);
