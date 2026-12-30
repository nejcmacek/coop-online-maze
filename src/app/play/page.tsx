"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/Button";
import { FullScreenMessage } from "@/components/FullScreenMessage";
import { LoadingBar } from "@/components/LoadingBar";
import {
  useGame,
  useGameClient,
} from "@/modules/game-client/GameClientContext";
import { GameScreen } from "./GameScreen";

export default function Play() {
  const router = useRouter();
  const client = useGameClient();
  const { isReady, session, level, state, closedMessage } = useGame();
  const isInLobby = state?.phase === "lobby";

  useEffect(() => {
    if (isInLobby) router.push("/");
  }, [isInLobby, router]);

  if (isReady && !session) {
    return (
      <FullScreenMessage
        message={closedMessage ?? "You're not in a game."}
        button={
          <Link href="/" onClick={() => client.clearClosedMessage()}>
            <Button variant="secondary" size="md">
              Go back
            </Button>
          </Link>
        }
      />
    );
  }

  if (!session || !level || !state || isInLobby) {
    return <FullScreenMessage message={<LoadingBar />} />;
  }

  return <GameScreen session={session} level={level} state={state} />;
}
