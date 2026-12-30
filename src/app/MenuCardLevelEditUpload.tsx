"use client";

import { FileUpload } from "@/components/FileUpload";
import { MenuCard } from "./MenuCard";
import type { CardComponent } from "./types";
import { useLevelParserAndLoader } from "./useLevelParserAndLoader";
import { useOpenLevelInEditor } from "./useOpenLevelInEditor";

const title = "Upload level";

export const MenuCardLevelEditUpload: CardComponent = ({ onGoBack }) => {
  const { isBackButtonDisabled, loadSave, view, setError } =
    useLevelParserAndLoader(useOpenLevelInEditor());

  const handleFileSelected = async (file: File) => {
    try {
      const text = await file.text();
      loadSave(text);
    } catch (e) {
      setError({
        isSuccess: false,
        message: "Failed to read file",
        details: e instanceof Error ? e.message : "Unknown error",
      });
    }
  };

  if (view) {
    return (
      <MenuCard
        title={title}
        showBackButton
        onGoBack={isBackButtonDisabled ? undefined : onGoBack}
        isBackButtonDisabled={isBackButtonDisabled}
      >
        {view}
      </MenuCard>
    );
  }

  return (
    <MenuCard title={title} showBackButton onGoBack={onGoBack}>
      <div className="flex justify-center">
        <FileUpload
          accept=".savefile,application/json"
          onFileSelected={handleFileSelected}
        >
          Choose File
        </FileUpload>
      </div>
    </MenuCard>
  );
};
