"use client";

import { MenuCard } from "@/app/MenuCard";
import type { CardComponent } from "./types";

export const MenuCardHost: CardComponent = ({ onGoBack }) => {
  return (
    <MenuCard title="Host game" showBackButton onGoBack={onGoBack}>
      To be implemented
    </MenuCard>
  );
};
