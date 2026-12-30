"use client";

import { Button } from "@/components/Button";
import { MenuCard } from "./MenuCard";
import { LocalSavesList } from "../components/LocalSavesList";
import { useLocalSaves } from "@/modules/save-files/LocalSavesContext";
import type { CardComponent } from "./types";
import { useLevelParserAndLoader } from "./useLevelParserAndLoader";
import { useOpenLevelInEditor } from "./useOpenLevelInEditor";

const title = "Load locally stored level";

export const MenuCardLevelEditLocal: CardComponent = ({ onGoBack }) => {
  const { saves } = useLocalSaves();
  const { isBackButtonDisabled, loadSave, view } = useLevelParserAndLoader(useOpenLevelInEditor());

  const handleLoadSave = (name: string) => {
    const data = saves.get(name);
    if (!data) return;
    loadSave(data);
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

  if (saves.size === 0) {
    return (
      <MenuCard title={title} showBackButton onGoBack={onGoBack}>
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
    <MenuCard title={title} showBackButton onGoBack={onGoBack}>
      <LocalSavesList onItemClick={handleLoadSave} showDeleteButton />
    </MenuCard>
  );
};
