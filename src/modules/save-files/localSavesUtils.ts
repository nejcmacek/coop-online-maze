import { any, record, string } from "zod";

const localSavesKey = "local-saves";

const localSavesSchema = record(string(), any());

export const getLocalSaves = (): Map<string, unknown> => {
  if (typeof window === "undefined") return new Map();

  const saves = localStorage.getItem(localSavesKey);
  if (!saves) return new Map();

  let parsed: unknown;
  try {
    parsed = JSON.parse(saves);
  } catch {
    console.error("Failed to parse local saves. Returning empty list.");
    return new Map();
  }

  const result = localSavesSchema.safeParse(parsed);
  if (!result.success) {
    console.error(
      "Local saves schema mismatch, Returning empty list.",
      result.error
    );
    return new Map();
  }

  return new Map(Object.entries(result.data));
};

export const updateLocalSaves = (saves: Map<string, unknown>) => {
  if (typeof window === "undefined") {
    throw new Error("Cannot update local saves on server");
  }

  try {
    const obj = Object.fromEntries(saves.entries());
    localStorage.setItem(localSavesKey, JSON.stringify(obj));
  } catch (e) {
    throw new Error(`Failed to update local saves: ${(e as Error).message}`);
  }
};

export const saveLocalSave = (name: string, data: unknown) => {
  if (typeof window === "undefined") {
    throw new Error("Cannot save local save on server");
  }

  const saves = getLocalSaves();
  saves.set(name, data);
  updateLocalSaves(saves);
};

export const deleteLocalSave = (name: string) => {
  if (typeof window === "undefined") {
    throw new Error("Cannot delete local save on server");
  }

  const saves = getLocalSaves();
  saves.delete(name);
  updateLocalSaves(saves);
};
