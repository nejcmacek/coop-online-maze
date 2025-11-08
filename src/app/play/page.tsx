"use client";

import { Button } from "@/components/Button";
import { FullScreenMessage } from "@/components/FullScreenMessage";
import { useLevelData } from "@/modules/level-loader/LevelData";
import Link from "next/link";

export default function Play() {
  const { levelData } = useLevelData();

  if (!levelData?.saveFile) {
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

  return <FullScreenMessage message="Not yet implemented" />;
}
