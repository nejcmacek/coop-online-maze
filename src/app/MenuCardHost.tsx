"use client";

import { useState } from "react";
import { MenuCard } from "@/app/MenuCard";
import { FileUpload } from "@/components/FileUpload";
import { LoadingBar } from "@/components/LoadingBar";
import { LocalSavesList } from "@/components/LocalSavesList";
import { TextField } from "@/components/TextField";
import { findLevelProblem, getGridDimensions } from "@/modules/game/grid";
import { maxNameLength } from "@/modules/game/protocol";
import {
  useGame,
  useGameClient,
} from "@/modules/game-client/GameClientContext";
import { usePlayerName } from "@/modules/game-client/usePlayerName";
import { useLocalSaves } from "@/modules/save-files/LocalSavesContext";
import type { CardComponent } from "./types";
import {
  type LoadedLevel,
  useLevelParserAndLoader,
} from "./useLevelParserAndLoader";

/** Picks a maze for a new game, or a different one for the game that's in the lobby. */
export const MenuCardHost: CardComponent = ({ onGoBack }) => {
  const client = useGameClient();
  const { session, isPending, error } = useGame();
  const { saves } = useLocalSaves();
  const { name, setName, rememberName } = usePlayerName();
  const [isChangingLevel] = useState(() => session !== null);
  const [levelName, setLevelName] = useState("");
  const title = isChangingLevel ? "Change maze" : "Host game";

  const handleLoaded = ({ saveFile, image }: LoadedLevel) => {
    const dimensions = getGridDimensions(saveFile.grid, image);
    const problem = findLevelProblem(saveFile, dimensions);
    if (problem) {
      setError({
        isSuccess: false,
        message: problem,
        details: "Open it in the level editor to fix it.",
      });
      return;
    }

    reset();
    const level = { name: levelName, ...dimensions, saveFile };
    if (isChangingLevel) {
      client.send({ type: "set-level", level });
      onGoBack?.();
    } else {
      rememberName();
      client.create(name.trim() || "Host", level);
    }
  };

  const { isBackButtonDisabled, loadSave, reset, setError, view } =
    useLevelParserAndLoader(handleLoaded);

  const handleSaveClick = (saveName: string) => {
    client.clearError();
    setLevelName(saveName);
    loadSave(saves.get(saveName));
  };

  const handleFileSelected = async (file: File) => {
    client.clearError();
    setLevelName(file.name.replace(/\.[^.]+$/, "").slice(0, 100));
    loadSave(await file.text());
  };

  const handleGoBack = () => {
    client.clearError();
    onGoBack?.();
  };

  return (
    <MenuCard
      title={title}
      showBackButton
      onGoBack={handleGoBack}
      isBackButtonDisabled={isBackButtonDisabled || isPending}
    >
      {view ??
        (isPending ? (
          <div className="flex justify-center">
            <LoadingBar />
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {!isChangingLevel && (
              <TextField
                label="Your name"
                placeholder="Host"
                maxLength={maxNameLength}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            )}
            {saves.size > 0 ? (
              <div className="max-h-72 overflow-y-auto">
                <LocalSavesList
                  label="Pick a maze:"
                  onItemClick={handleSaveClick}
                />
              </div>
            ) : (
              <p className="text-sm text-foreground/60 select-none text-balance">
                You have no locally stored mazes. Create one in the level
                editor, or upload a level file.
              </p>
            )}
            {error && (
              <p className="text-sm text-red-500 select-none">{error}</p>
            )}
            <div className="flex justify-end">
              <FileUpload
                accept=".savefile,application/json"
                onFileSelected={handleFileSelected}
              >
                Upload level file
              </FileUpload>
            </div>
          </div>
        ))}
    </MenuCard>
  );
};
