"use client";

import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { MenuCard } from "@/app/MenuCard";
import { useState } from "react";
import type { CardComponent } from "./types";

export const MenuCardJoin: CardComponent = ({ onGoBack }) => {
  const [playerName, setPlayerName] = useState("");
  const [gameId, setGameId] = useState("");

  return (
    <MenuCard title="Join game" showBackButton onGoBack={onGoBack}>
      <div className="flex flex-col gap-4">
        <TextField
          label="Your name"
          placeholder="Enter name"
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
        />
        <TextField
          label="Game ID"
          placeholder="ABC123"
          value={gameId}
          onChange={(e) => setGameId(e.target.value)}
        />
        <p className="text-xs text-foreground/60 select-none">
          A random player color will be assigned.
        </p>
        <div className="pt-2 flex justify-end">
          <Button size="md" disabled>
            Join (coming soon)
          </Button>
        </div>
      </div>
    </MenuCard>
  );
};
