import { useState } from "react";
import type { SaveFileType } from "../save-files/schemas/latest";

export type LevelLoaderState = "idle" | "loading" | "error" | "loaded";

export function useLevelLoader() {
  const [state, setState] = useState<LevelLoaderState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [loadingPercentage, setLoadingPercentage] = useState(0);
  const [cancel, setCancel] = useState<(() => void) | null>(null);

  const loadLevel = (level: SaveFileType) => {
    if (state === "loading") throw new Error("Level is already loading");

    setState("loading");
    setError(null);
    setImage(null);
    setCancel(null);
    setLoadingPercentage(0);

    let hasBeenCancelled = false;

    const abort = loadImageWithProgressCancellable(
      level.image,
      setLoadingPercentage,
      (error) => {
        if (hasBeenCancelled) return;
        setError(error);
        setState("error");
        setCancel(null);
      },
      (image) => {
        if (hasBeenCancelled) return;
        setImage(image);
        setLoadingPercentage(1);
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
    setLoadingPercentage(0);
  };

  return { state, error, image, loadingPercentage, loadLevel, resetOrCancel };
}

function loadImageWithProgressCancellable(
  url: string,
  onProgress: (progress: number) => void,
  onError: (status: string) => void,
  onSuccess: (image: HTMLImageElement) => void
) {
  const controller = new AbortController();
  const signal = controller.signal;
  loadImageWithProgress(url, signal, onProgress, onError, onSuccess);
  return () => controller.abort();
}

async function loadImageWithProgress(
  url: string,
  signal: AbortSignal,
  onProgress: (progress: number) => void,
  onError: (status: string) => void,
  onSuccess: (image: HTMLImageElement) => void
) {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (e) {
    onError("Failed to fetch image from server.");
    return;
  }

  if (!response.ok) {
    onError(
      `Failed to loading image from server: ${response.status} ${response.statusText}`
    );
    return;
  }

  const contentLength = response.headers.get("content-length");
  const total = contentLength ? parseInt(contentLength, 10) : 0;

  if (!response.body) {
    onError("ReadableStream not yet supported in this browser.");
    return;
  }

  const reader = response.body.getReader();

  const chunks = new Uint8Array(total);
  let loaded = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;

    chunks.set(value, loaded);
    loaded += value.length;

    if (total > 0) {
      onProgress(loaded / total);
    }
  }

  const blob = new Blob([chunks], { type: "image/png" });
  const imageUrl = URL.createObjectURL(blob);

  const img = new Image();
  img.src = imageUrl;
  console.log(`DEBUG TEST: ${img.height} ${img.width}`);

  onSuccess(img);
}
