"use client";

import { Button } from "@/components/Button";
import { Card } from "./Card";
import type { CardComponent } from "./types";
import { EditorEditForm } from "./EditorEditForm";

export const EditorMenu: CardComponent = ({ onAddComponent, onGoBack }) => {
  return (
    <Card title="Level Editor" showBackButton onGoBack={onGoBack}>
      <div className="flex flex-col gap-3">
        <Button size="lg">Create a level</Button>
        <Button
          onClick={() => onAddComponent?.(EditorEditForm)}
          variant="secondary"
          size="lg"
        >
          Edit level
        </Button>
      </div>
    </Card>
  );
};
