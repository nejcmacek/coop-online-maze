import { useState } from "react";

const storageKey = "player-name";

/** The person's name, remembered for the next time. */
export function usePlayerName() {
  const [name, setName] = useState(() =>
    typeof window === "undefined"
      ? ""
      : (localStorage.getItem(storageKey) ?? ""),
  );

  const rememberName = () => localStorage.setItem(storageKey, name.trim());

  return { name, setName, rememberName };
}
