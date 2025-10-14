import { useState } from "react";
import type { SaveFileType } from "../save-files/schemas/latest";

export type LevelLoaderState = "idle" | "loading" | "error" | "loaded";

export function useLevelLoader() {
  const [state, setState] = useState<LevelLoaderState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [cancel, setCancel] = useState<(() => void) | null>(null);

  const loadLevel = (level: SaveFileType) => {
    if (state === "loading") throw new Error("Level is already loading");

    setState("loading");
    setError(null);
    setImage(null);
    setCancel(null);

    let hasBeenCancelled = false;

    const abort = loadImage(
      level.image,
      (error) => {
        if (hasBeenCancelled) return;
        setError(error);
        setState("error");
        setCancel(null);
      },
      (image) => {
        if (hasBeenCancelled) return;
        setImage(image);
        setCancel(null);
        setState("loaded");
      }
    );

    const cancel = () => {
      hasBeenCancelled = true;
      abort();
    };

    setCancel(() => cancel);
  };

  const resetOrCancel = () => {
    cancel?.();
    setState("idle");
    setError(null);
    setImage(null);
    setCancel(null);
  };

  return { state, error, image, loadLevel, resetOrCancel };
}

function loadImage(
  url: string,
  onError: (status: string) => void,
  onSuccess: (image: HTMLImageElement) => void
) {
  const img = new Image();

  img.onload = () => {
    onSuccess(img);
  };

  img.onerror = () => {
    onError("Failed to load image.");
  };

  img.src = url;

  return () => img.remove();
}
