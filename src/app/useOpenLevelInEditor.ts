import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { useLevelData } from "@/modules/level-loader/LevelData";
import type { LoadedLevel } from "./useLevelParserAndLoader";

export const useOpenLevelInEditor = () => {
  const router = useRouter();
  const { setLevelData } = useLevelData();

  return useCallback(
    ({ saveFile, image }: LoadedLevel) => {
      setLevelData({ image, imageUrl: saveFile.image, saveFile });
      router.push("/edit-level");
    },
    [router, setLevelData],
  );
};
