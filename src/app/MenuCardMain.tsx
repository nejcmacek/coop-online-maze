"use client";

import { Button } from "@/components/Button";
import { MenuCard } from "./MenuCard";
import type { CardComponent } from "./types";
import { MenuCardJoin } from "./MenuCardJoin";
import { MenuCardLevel } from "./MenuCardLevel";
import { MenuCardHost } from "./MenuCardHost";

export const MenuCardMain: CardComponent = ({ onAddComponent }) => {
  return (
    <MenuCard title="Welcome">
      <div className="flex flex-col gap-3">
        <Button onClick={() => onAddComponent?.(MenuCardJoin)} size="lg">
          Join game
        </Button>
        <Button
          onClick={() => onAddComponent?.(MenuCardHost)}
          variant="secondary"
          size="lg"
        >
          Host game
        </Button>
        <Button
          onClick={() => onAddComponent?.(MenuCardLevel)}
          variant="secondary"
          size="lg"
        >
          Level editor
        </Button>
      </div>
    </MenuCard>
  );
};
