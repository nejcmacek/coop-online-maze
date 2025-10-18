"use client";

import { Button } from "@/components/Button";
import { MenuCard } from "./MenuCard";
import type { CardComponent } from "./types";
import { MenuCardLevelEdit } from "./MenuCardLevelEdit";
import { MenuCardLevelCreate } from "./MenuCardLevelCreate";

export const MenuCardLevel: CardComponent = ({ onAddComponent, onGoBack }) => {
  return (
    <MenuCard title="Level editor" showBackButton onGoBack={onGoBack}>
      <div className="flex flex-col gap-3">
        <Button
          size="lg"
          variant="secondary"
          onClick={() => onAddComponent?.(MenuCardLevelCreate)}
        >
          Create a level
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={() => onAddComponent?.(MenuCardLevelEdit)}
        >
          Edit level
        </Button>
      </div>
    </MenuCard>
  );
};
