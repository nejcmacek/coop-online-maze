"use client";

import classNames from "classnames";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import type { MapGrid } from "./types";
import { type Dispatch, memo, type SetStateAction } from "react";
import { Card } from "@/components/Card";
import { mapGridConstants } from "./constants";
import {
  type ShadowNumberCoercionParams,
  useShadowNumberValidationInput,
} from "@/app/edit-level/useShadowNumberValidationInput";
import { clamp } from "lodash";

export interface MapGridEditCardProps {
  mapGrid: MapGrid;
  setMapGrid: Dispatch<SetStateAction<MapGrid>>;
  className?: string;
}

export const MapGridEditCard = memo<MapGridEditCardProps>(
  ({ mapGrid, setMapGrid, className }) => {
    const maxOffsetValue = mapGrid.size - 1;

    const isOffsetValid = (value: number) =>
      Number.isFinite(value) && value >= 0 && value <= maxOffsetValue;

    const coerceOffsetValue = ({
      valueAsNumber,
    }: ShadowNumberCoercionParams) => {
      if (!Number.isFinite(valueAsNumber)) return 0;
      return clamp(valueAsNumber, 0, maxOffsetValue);
    };

    const isGridSizeValid = (value: number) =>
      Number.isFinite(value) &&
      value >= mapGridConstants.minCellSize &&
      value <= mapGridConstants.maxCellSize;

    const coerceGridSizeValue = ({
      previousExternalValue,
      valueAsNumber,
    }: ShadowNumberCoercionParams) => {
      if (!Number.isFinite(valueAsNumber)) return previousExternalValue;
      return clamp(
        valueAsNumber,
        mapGridConstants.minCellSize,
        mapGridConstants.maxCellSize
      );
    };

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

    const setGridSize = (size: number) => {
      setMapGrid((prev) => ({
        size,
        offsetX: Math.min(prev.offsetX, size - 1),
        offsetY: Math.min(prev.offsetY, size - 1),
      }));
    };

    const [internalGridSize, setInternalGridSize, resetInternalGridSize] =
      useShadowNumberValidationInput(
        mapGrid.size,
        setGridSize,
        isGridSizeValid,
        coerceGridSizeValue
      );

    const [internalOffsetX, setInternalOffsetX, resetInternalOffsetX] =
      useShadowNumberValidationInput(
        mapGrid.offsetX,
        setOffsetX,
        isOffsetValid,
        coerceOffsetValue
      );

    const [internalOffsetY, setInternalOffsetY, resetInternalOffsetY] =
      useShadowNumberValidationInput(
        mapGrid.offsetY,
        setOffsetY,
        isOffsetValid,
        coerceOffsetValue
      );

    return (
      <Card
        className={classNames(
          "flex flex-wrap flex-col items-start gap-3",
          className
        )}
      >
        <div className="w-full">
          <TextField
            label="Cell size (px)"
            type="number"
            className="w-full"
            min={mapGridConstants.minCellSize}
            max={mapGridConstants.maxCellSize}
            step={0.1}
            value={internalGridSize}
            onChange={setInternalGridSize}
            onBlur={() => resetInternalGridSize()}
          />
        </div>
        <div className="w-full">
          <TextField
            label="Offset X (px)"
            type="number"
            className="w-full"
            min={0}
            step={0.1}
            max={mapGrid.size - 1}
            value={internalOffsetX}
            onChange={setInternalOffsetX}
            onBlur={() => resetInternalOffsetX()}
          />
        </div>
        <div className="w-full">
          <TextField
            label="Offset Y (px)"
            type="number"
            className="w-full"
            min={0}
            step={0.1}
            max={mapGrid.size - 1}
            value={internalOffsetY}
            onChange={setInternalOffsetY}
            onBlur={() => resetInternalOffsetY()}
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
  }
);
