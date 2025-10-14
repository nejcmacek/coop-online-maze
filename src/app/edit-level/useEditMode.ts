import { hasActiveElement } from "@/utils/hasActiveElement";
import { useEffect, useState } from "react";
export type EditMode = "pan" | "draw-walls" | "set-start" | "set-finish";

export function useEditMode() {
  const [mode, setMode] = useState<EditMode>("pan");
  const [modeOverride, setModeOverride] = useState<EditMode | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (hasActiveElement()) return;

      if (e.key === " ") {
        setModeOverride("pan");
      } else if (e.key === "p" || e.key === "Escape") {
        setMode("pan");
      } else if (e.key === "w" || e.key === "d") {
        setMode("draw-walls");
      } else if (e.key === "s") {
        setMode("set-start");
      } else if (e.key === "f") {
        setMode("set-finish");
      } else {
        setModeOverride(null);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (hasActiveElement()) return;

      if (e.key === " ") {
        setModeOverride(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const currentMode = modeOverride ?? mode;

  return [currentMode, setMode] as const;
}
