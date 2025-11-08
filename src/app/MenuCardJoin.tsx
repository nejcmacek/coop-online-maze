"use client";

import { MenuCard } from "@/app/MenuCard";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { useLevelLoader } from "@/modules/level-loader/useLevelLoader";
import { useLocalSaves } from "@/modules/save-files/LocalSavesContext";
import type { SaveFileType } from "@/modules/save-files/schemas/latest";
import { tryParseSaveFile } from "@/modules/save-files/tryParseSaveFile";
import { useEffect, useRef, useState } from "react";
import type { CardComponent } from "./types";
import { useRouter } from "next/navigation";
import { useLevelData } from "@/modules/level-loader/LevelData";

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
        {useTmpPlayButtons()}
      </div>
    </MenuCard>
  );
};

function useTmpPlayButtons() {
  const router = useRouter();
  const { image, state, loadLevel } = useLevelLoader();
  const { setLevelData } = useLevelData();
  const saveFileRef = useRef<SaveFileType | null>(null);
  const { saves } = useLocalSaves();
  const loadSave = (data: unknown) => {
    var result = tryParseSaveFile(data);
    if (!result.isSuccess) {
      alert(result.message);
      return;
    }
    saveFileRef.current = result.data;
    loadLevel(result.data);
  };

  useEffect(() => {
    if (state !== "loaded") return;
    if (!image) return;
    if (!saveFileRef.current) return;
    setLevelData({
      image,
      imageUrl: saveFileRef.current.image,
      saveFile: saveFileRef.current,
    });
    router.push("/play");
  }, [state, image, setLevelData, router]);

  return (
    <div className="flex flex-wrap">
      {saves
        .entries()
        .map(([name, data]) => (
          <Button key={name} onClick={() => loadSave(data)}>
            {name}
          </Button>
        ))
        .toArray()}
    </div>
  );
}
