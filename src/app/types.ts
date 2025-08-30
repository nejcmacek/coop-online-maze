import type { FC } from "react";

export type CardComponent = FC<CardComponentProps>;

export interface CardComponentProps {
  onAddComponent?: (comp: CardComponent) => void;
  onGoBack?: () => void;
}
