"use client";

import { Button } from "@/components/Button";
import { MenuCard } from "./MenuCard";
import type { CardComponent } from "./types";
import { ImageUrlCard } from "./ImageUrlCard";
import { MenuCardLevelEditLocal } from "./MenuCardLevelEditLocal";
import { MenuCardLevelEditUpload } from "./MenuCardLevelEditUpload";

export const MenuCardLevelEdit: CardComponent = ({ onAddComponent, onGoBack }) => {
  return (
    <MenuCard title="Edit level" showBackButton onGoBack={onGoBack}>
      <div className="flex flex-col gap-3">
        <Button
          size="lg"
          variant="secondary"
          onClick={() => onAddComponent?.(MenuCardLevelEditUpload)}
        >
          Upload level
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={() => onAddComponent?.(MenuCardLevelEditLocal)}
        >
          Load locally stored level
        </Button>
      </div>
    </MenuCard>
  );
};
