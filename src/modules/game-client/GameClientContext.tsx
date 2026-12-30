"use client";

import {
  type FC,
  type PropsWithChildren,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { createSafeContext, useSafeContext } from "@/utils/safeContext";
import { GameClient, initialSnapshot } from "./GameClient";

const GameClientContext = createSafeContext<GameClient>();

export const useGameClient = () => useSafeContext(GameClientContext);

export const useGame = () => {
  const client = useGameClient();
  return useSyncExternalStore(
    client.subscribe,
    client.getSnapshot,
    () => initialSnapshot,
  );
};

/** Lives in the root layout, so the connection survives moving between pages. */
export const GameClientProvider: FC<PropsWithChildren> = ({ children }) => {
  const [client] = useState(() => new GameClient());

  useEffect(() => client.restore(), [client]);

  return (
    <GameClientContext.Provider value={client}>
      {children}
    </GameClientContext.Provider>
  );
};
