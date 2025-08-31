import type { Dispatch, SetStateAction } from "react";
import type { EditMode } from "./useEditMode";
import { Card } from "@/components/Card";
import classNames from "classnames";
import { Button } from "@/components/Button";
import type { EditModeCanvasControl } from "./EditModeCanvasControl";

export interface EditModeSelectorCardProps {
  editMode: EditMode;
  setEditMode: Dispatch<SetStateAction<EditMode>>;
  canvasControl: EditModeCanvasControl | null;
  className?: string;
}

export function EditModeSelectorCard({
  editMode,
  setEditMode,
  canvasControl,
  className,
}: EditModeSelectorCardProps) {
  return (
    <Card className={classNames(className, "flex flex-col gap-4 items-end")}>
      <div className="flex flex-col gap-1.5">
        <p className="text-sm text-foreground/80 select-none">Edit mode:</p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={editMode === "pan" ? "primary" : "secondary"}
            onClick={() => setEditMode("pan")}
          >
            Pan
          </Button>
          <Button
            variant={editMode === "draw-walls" ? "primary" : "secondary"}
            onClick={() => setEditMode("draw-walls")}
          >
            Draw walls
          </Button>
          <Button
            variant={editMode === "set-start" ? "primary" : "secondary"}
            onClick={() => setEditMode("set-start")}
          >
            Set start
          </Button>
          <Button
            variant={editMode === "set-finish" ? "primary" : "secondary"}
            onClick={() => setEditMode("set-finish")}
          >
            Set finish
          </Button>
        </div>
      </div>
      <Button variant="ghost" onClick={() => canvasControl?.clearAllWalls()}>
        Clear all walls
      </Button>
    </Card>
  );
}
