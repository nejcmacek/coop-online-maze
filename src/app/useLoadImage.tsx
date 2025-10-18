import { debounce, has } from "lodash";
import { useState, useMemo, useCallback, useRef } from "react";

export type ImageLoadingState = "idle" | "loading" | "loaded" | "error";

export const useLoadImage = () => {
  const [inputImageUrl, setInputImageUrl] = useState("");
  const [loadedImageUrl, setLoadedImageUrl] = useState<string | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [state, setState] = useState<ImageLoadingState>("idle");
  const hashRef = useRef(0);

  const startLoadingImage = useCallback((imageUrl: string) => {
    hashRef.current++;
    const hash = hashRef.current;
    setImage(null);
    setLoadedImageUrl(null);
    setState("loading");
    const img = new Image();
    img.onload = () => {
      if (hashRef.current !== hash) return;
      setImage(img);
      setLoadedImageUrl(imageUrl);
      setState("loaded");
    };
    img.onerror = () => {
      if (hashRef.current !== hash) return;
      setImage(null);
      setLoadedImageUrl(null);
      setState("error");
    };
    img.src = imageUrl;
  }, []);

  const stopLoadingImage = useCallback(() => {
    hashRef.current++;
    setImage(null);
    setLoadedImageUrl(null);
    setState("idle");
  }, []);

  const startLoadingImageDebounced = useMemo(
    () => debounce((imageUrl: string) => startLoadingImage(imageUrl), 300),
    [startLoadingImage]
  );

  const processNewUrl = useCallback(
    (newImageUrl: string) => {
      const sanitizedInputUrl = newImageUrl.trim();
      setInputImageUrl(newImageUrl);

      if (sanitizedInputUrl) {
        startLoadingImageDebounced(sanitizedInputUrl);
      } else {
        stopLoadingImage();
        startLoadingImageDebounced.cancel();
      }
    },
    [startLoadingImageDebounced, stopLoadingImage]
  );

  return {
    inputImageUrl,
    setInputImageUrl: processNewUrl,
    state,
    loadedImageUrl,
    image,
  };
};
