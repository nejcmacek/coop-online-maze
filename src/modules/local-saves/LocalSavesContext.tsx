"use client";

import {
  type FC,
  type PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getLocalSaves,
  saveLocalSave as saveLocalSaveUtil,
  deleteLocalSave as deleteLocalSaveUtil,
} from "./utils";
import { createSafeContext, useSafeContext } from "../../utils/safeContext";

export interface LocalSavesContextType {
  saves: Map<string, unknown>;
  saveLocalSave: (name: string, data: unknown) => void;
  deleteLocalSave: (name: string) => void;
  refresh: () => void;
}

export const LocalSavesContext = createSafeContext<LocalSavesContextType>();

export const useLocalSaves = () => useSafeContext(LocalSavesContext);

export const LocalSavesProvider: FC<PropsWithChildren> = ({ children }) => {
  const [saves, setSaves] = useState<Map<string, unknown>>(() => new Map());

  useEffect(() => {
    setSaves(getLocalSaves());
  }, []);

  const refresh = useCallback(() => {
    setSaves(getLocalSaves());
  }, []);

  const saveLocalSave = useCallback(
    (name: string, data: unknown) => {
      saveLocalSaveUtil(name, data);
      refresh();
    },
    [refresh],
  );

  const deleteLocalSave = useCallback(
    (name: string) => {
      deleteLocalSaveUtil(name);
      refresh();
    },
    [refresh],
  );

  useEffect(() => {
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [refresh]);

  const value = useMemo(
    () => {
      return ({
        saves,
        saveLocalSave,
        deleteLocalSave,
        refresh,
      });
    },
    [saves, saveLocalSave, deleteLocalSave, refresh],
  );

  return (
    <LocalSavesContext.Provider value={value}>
      {children}
    </LocalSavesContext.Provider>
  );
};
