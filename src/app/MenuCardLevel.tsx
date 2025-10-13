"use client";

import { Button } from "@/components/Button";
import { MenuCard } from "./MenuCard";
import type { CardComponent } from "./types";
import { MenuCardLevelEdit } from "./MenuCardLevelEdit";

export const MenuCardLevel: CardComponent = ({ onAddComponent, onGoBack }) => {
  return (
    <MenuCard title="Level editor" showBackButton onGoBack={onGoBack}>
      <div className="flex flex-col gap-3">
        <Button size="lg" variant="secondary">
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
