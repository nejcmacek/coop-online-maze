"use client";

import { Button } from "@/components/Button";
import { useLevelData } from "@/modules/level-loader/LevelData";
import Link from "next/link";
import { GameMapInEditMode } from "./GameMapInEditMode";

export default function EditLevelPage() {
  const { levelData } = useLevelData();

  if (!levelData) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 p-12">
        <p>No image loaded.</p>
        <Link href="/">
          <Button variant="secondary" size="md">
            Go back
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <GameMapInEditMode
      image={levelData.image}
      originalImageSrc={levelData.saveFile.image}
      saveFile={levelData.saveFile}
    />
  );
}
