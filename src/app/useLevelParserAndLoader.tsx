import { useState, useRef, useEffect, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { useLevelLoader } from "@/modules/level-loader/useLevelLoader";
import {
  type SaveFileParsingError,
  tryParseSaveFile,
} from "@/modules/save-files/tryParseSaveFile";
import { useTimeoutIndicator } from "@/utils/useTimeout";
import { LoadingBar } from "@/components/LoadingBar";
import type { SaveFileType } from "@/modules/save-files/schemas/latest";

export interface LoadedLevel {
  saveFile: SaveFileType;
  image: HTMLImageElement;
}

export const useLevelParserAndLoader = (
  onLoaded: (level: LoadedLevel) => void
) => {
  const { error, state, image, loadLevel, resetOrCancel } = useLevelLoader();
  const internalLevelDataRef = useRef<SaveFileType | null>(null); // stores level data from loading start till redirect
  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;
  const { hasElapsed: showCancelButtonAfterDelay, start: startLoadingTimeout } =
    useTimeoutIndicator();
  const [parsingError, setParsingError] = useState<SaveFileParsingError | null>(
    null
  );
  const isBackButtonDisabled = state === "loading" || state === "loaded";

  const loadSave = (data: unknown) => {
    const result = tryParseSaveFile(data);
    if (!result.isSuccess) {
      setParsingError(result);
      return;
    }
    startLoadingTimeout();
    internalLevelDataRef.current = result.data;
    loadLevel(result.data);
  };

  const handleRetryAfterParsingError = () => {
    setParsingError(null);
    resetOrCancel();
  };

  const handleRetryAfterLoadingError = () => {
    resetOrCancel();
  };

  const handleCancel = () => {
    resetOrCancel?.();
  };

  useEffect(() => {
    if (state !== "loaded") return;
    if (!image) return;
    if (!internalLevelDataRef.current) return;
    const saveFile = internalLevelDataRef.current;
    internalLevelDataRef.current = null;
    onLoadedRef.current({ saveFile, image });
  }, [state, image]);

  let view: ReactNode = null;

  if (state === "loading" || state === "loaded") {
    view = (
      <div className="flex flex-col gap-4 items-center">
        <LoadingBar />
        {showCancelButtonAfterDelay && (
          <Button
            variant="secondary"
            size="md"
            onClick={handleCancel}
            disabled={state === "loaded"}
          >
            Cancel
          </Button>
        )}
      </div>
    );
  }

  if (state === "error") {
    view = (
      <div className="flex flex-col gap-4 items-center">
        <p className="text-foreground/80 select-none text-center">{error}</p>
        <Button
          variant="secondary"
          size="md"
          onClick={handleRetryAfterLoadingError}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (parsingError) {
    view = (
      <div className="flex flex-col gap-4 items-center">
        <div className="flex flex-col gap-2 items-center text-center">
          <p className="text-foreground/80 select-none">
            {parsingError.message}
          </p>
          <p className="text-foreground/40 select-none">
            {parsingError.details}
          </p>
        </div>
        <Button
          variant="secondary"
          size="md"
          onClick={handleRetryAfterParsingError}
        >
          Retry
        </Button>
      </div>
    );
  }

  return {
    isBackButtonDisabled: isBackButtonDisabled && !parsingError,
    loadSave,
    reset: resetOrCancel,
    setError: setParsingError,
    view,
  };
};
