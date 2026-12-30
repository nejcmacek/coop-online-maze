"use client";

import { type FormEvent, useState } from "react";
import { MenuCard } from "@/app/MenuCard";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { maxNameLength } from "@/modules/game/protocol";
import {
  useGame,
  useGameClient,
} from "@/modules/game-client/GameClientContext";
import { usePlayerName } from "@/modules/game-client/usePlayerName";
import type { CardComponent } from "./types";

export const MenuCardJoin: CardComponent = ({ onGoBack }) => {
  const client = useGameClient();
  const { isPending, error } = useGame();
  const { name, setName, rememberName } = usePlayerName();
  const [gameId, setGameId] = useState(getGameIdFromLink);
  const canJoin = !!name.trim() && !!gameId.trim() && !isPending;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canJoin) return;
    rememberName();
    client.join(name.trim(), gameId);
  };

  const handleGoBack = () => {
    client.clearError();
    onGoBack?.();
  };

  return (
    <MenuCard title="Join game" showBackButton onGoBack={handleGoBack}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          label="Your name"
          placeholder="Enter name"
          maxLength={maxNameLength}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField
          label="Game ID"
          placeholder="ABCD"
          autoComplete="off"
          className="uppercase"
          value={gameId}
          onChange={(e) => setGameId(e.target.value)}
          supportText={error ?? undefined}
          supportTextType="error"
        />
        <p className="text-xs text-foreground/60 select-none">
          A random player color will be assigned.
        </p>
        <div className="flex justify-end">
          <Button type="submit" size="md" disabled={!canJoin}>
            {isPending ? "Joining…" : "Join"}
          </Button>
        </div>
      </form>
    </MenuCard>
  );
};

/** Links shared by the host look like `/?join=ABCD`. */
export function getGameIdFromLink() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("join") ?? "";
}
