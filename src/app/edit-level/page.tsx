"use client";

import { Button } from "@/components/Button";
import { useLevelData } from "@/modules/level-loader/LevelData";
import Link from "next/link";
import { GameMapInEditMode } from "./GameMapInEditMode";
import { FullScreenMessage } from "@/components/FullScreenMessage";

export default function EditLevelPage() {
  const { levelData } = useLevelData();

  if (!levelData) {
    return (
      <FullScreenMessage
        message="No level loaded"
        button={
          <Link href="/">
            <Button variant="secondary" size="md">
              Go back
            </Button>
          </Link>
        }
      />
    );
  }

  return (
    <GameMapInEditMode
      image={levelData.image}
      originalImageSrc={levelData.imageUrl}
      saveFile={levelData.saveFile}
    />
  );
}
