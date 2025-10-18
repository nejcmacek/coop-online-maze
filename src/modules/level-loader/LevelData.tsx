"use client";

import { createSafeContext, useSafeContext } from "@/utils/safeContext";
import {
  useCallback,
  useMemo,
  useState,
  type FC,
  type PropsWithChildren,
} from "react";
import type { SaveFileType } from "../save-files/schemas/latest";

export interface LevelDataContent {
  saveFile?: SaveFileType;
  image: HTMLImageElement;
  /** Original image URL. (In case the one for loading the image object is `data:` or `blob:`.) */
  imageUrl: string;
}

export interface LevelDataContextType {
  levelData: LevelDataContent | null;
  setLevelData: (data: LevelDataContent) => void;
  clearData: () => void;
}

export const LevelDataContext = createSafeContext<LevelDataContextType>();

export const useLevelData = () => useSafeContext(LevelDataContext);

export const LevelDataProvider: FC<PropsWithChildren> = ({ children }) => {
  const [levelData, setLevelData] = useState<LevelDataContent | null>(null);

  const clearData = useCallback(() => setLevelData(null), []);

  const value = useMemo<LevelDataContextType>(
    () => ({ levelData, setLevelData, clearData }),
    [levelData, clearData]
  );

  return (
    <LevelDataContext.Provider value={value}>
      {children}
    </LevelDataContext.Provider>
  );
};
