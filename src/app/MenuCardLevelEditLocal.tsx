"use client";

import { Button } from "@/components/Button";
import { MenuCard } from "./MenuCard";
import { LocalSavesList } from "../components/LocalSavesList";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocalSaves } from "@/modules/save-files/LocalSavesContext";
import type { CardComponent } from "./types";
import { useLevelLoader } from "@/modules/level-loader/useLevelLoader";
import {
  type SaveFileParsingError,
  tryParseSaveFile,
} from "@/modules/save-files/tryParseSaveFile";
import { useTimeoutIndicator } from "@/utils/useTimeout";
import { LoadingBar } from "@/components/LoadingBar";
import { useLevelData } from "@/modules/level-loader/LevelData";
import type { SaveFileType } from "@/modules/save-files/schemas/latest";

export const MenuCardLevelEditLocal: CardComponent = ({ onGoBack }) => {
  const { saves } = useLocalSaves();
  const router = useRouter();
  const { error, state, image, loadLevel, resetOrCancel } = useLevelLoader();
  const internalLevelDataRef = useRef<SaveFileType | null>(null);
  const { setLevelData } = useLevelData();
  const { hasElapsed: showCancelButtonAfterDelay, start: startLoadingTimeout } =
    useTimeoutIndicator();
  const [parsingError, setParsingError] = useState<SaveFileParsingError | null>(
    null,
  );

  const handleLoadSave = (name: string) => {
    const data = saves.get(name);
    if (!data) return;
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
    setLevelData({ image, saveFile: internalLevelDataRef.current });
    router.push("/edit-level");
  }, [state, router, image, setLevelData]);

  if (state === "loading" || state === "loaded") {
    return (
      <MenuCard
        title="Load locally stored level"
        showBackButton
        isBackButtonDisabled
        onGoBack={onGoBack}
      >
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
      </MenuCard>
    );
  }

  if (state === "error") {
    return (
      <MenuCard
        title="Load locally stored level"
        showBackButton
        onGoBack={onGoBack}
      >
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
      </MenuCard>
    );
  }

  if (parsingError) {
    return (
      <MenuCard
        title="Load locally stored level"
        showBackButton
        onGoBack={onGoBack}
      >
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
      </MenuCard>
    );
  }

  if (saves.size === 0) {
    return (
      <MenuCard
        title="Load locally stored level"
        showBackButton
        onGoBack={onGoBack}
      >
        <div className="flex flex-col gap-4 items-center">
          <p className="text-foreground/80 select-none">
            No saved maps found in local storage.
          </p>
          <Button variant="secondary" size="md" onClick={onGoBack}>
            Go Back
          </Button>
        </div>
      </MenuCard>
    );
  }

  return (
    <MenuCard
      title="Load locally stored level"
      showBackButton
      onGoBack={onGoBack}
    >
      <LocalSavesList
        onItemClick={handleLoadSave}
        onOverwriteItem={() => {}} // Not used in this context
      />
    </MenuCard>
  );
};
