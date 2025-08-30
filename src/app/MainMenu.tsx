"use client";

import { Button } from "@/components/Button";
import { Card } from "./Card";
import type { CardComponent } from "./types";
import { JoinForm } from "./JoinForm";
import { HostForm } from "./HostForm";
import { EditorMenu } from "./EditorMenu";

export const MainMenu: CardComponent = ({ onAddComponent }) => {
  return (
    <Card title="Welcome">
      <div className="flex flex-col gap-3">
        <Button onClick={() => onAddComponent?.(JoinForm)} size="lg">
          Join game
        </Button>
        <Button
          onClick={() => onAddComponent?.(HostForm)}
          variant="secondary"
          size="lg"
        >
          Host game
        </Button>
        <Button
          onClick={() => onAddComponent?.(EditorMenu)}
          variant="secondary"
          size="lg"
        >
          Level Editor
        </Button>
      </div>
    </Card>
  );
};
