"use client";

import classNames from "classnames";
import { useRouter } from "next/navigation";
import { type FC, useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Dialog } from "@/components/Dialog";
import { DialogButtonHolder } from "@/components/DialogButtonHolder";
import { DialogContent } from "@/components/DialogContent";
import { HotkeyBadge } from "@/components/HotkeyBadge";
import type {
  GameLevel,
  GameSession,
  GameState,
} from "@/modules/game/protocol";
import { formatRank, rankPlayers } from "@/modules/game/ranking";
import {
  useGame,
  useGameClient,
} from "@/modules/game-client/GameClientContext";
import { useQuickDialog } from "@/utils/useQuickDialog";
import { Countdown } from "./Countdown";
import { GameCanvas } from "./GameCanvas";
import { GameClock } from "./GameClock";
import { Joystick } from "./Joystick";
import { ScoreList } from "./ScoreList";
import { useGamepad } from "./useGamepad";
import { useMovementKeys } from "./useMovementKeys";

export interface GameScreenProps {
  session: GameSession;
  level: GameLevel;
  state: GameState;
}

export const GameScreen: FC<GameScreenProps> = ({ session, level, state }) => {
  const client = useGameClient();
  const router = useRouter();
  const { image, isReconnecting, stateReceivedAt } = useGame();
  const { quickDialog, showQuickDialog } = useQuickDialog();
  const [areResultsOpen, setAreResultsOpen] = useState(false);
  const [isScoreboardOpen, setIsScoreboardOpen] = useState(
    () => window.matchMedia("(min-width: 40rem)").matches,
  );
  const { selfId, isHost, code } = session;
  const { phase, isPaused, players, settings } = state;

  const self = rankPlayers(players).find(({ player }) => player.id === selfId);
  const hasFinished = !!self && self.rank !== null;
  const isGameOver = phase === "finished";
  const isInMaze = !!self && !hasFinished && !isGameOver;
  // whoever only watches always sees everything
  const hasFog = !!self && (isInMaze || !settings.shouldRevealOnFinish);
  const canPlayAgain = players.some(({ isConnected }) => isConnected);

  useMovementKeys(isInMaze);
  useGamepad(isInMaze);

  useEffect(() => setAreResultsOpen(isGameOver), [isGameOver]);

  const handleLeave = async () => {
    const result = await showQuickDialog({
      title: isHost ? "Close the game?" : "Leave the game?",
      message: isHost
        ? "Everyone will be removed from the game."
        : "You'll lose your place in the maze.",
      buttons: ["cancel", "confirm"],
    });
    if (result !== "confirm") return;
    client.leave();
    router.push("/");
  };

  const scoreList = (
    <ScoreList players={players} selfId={selfId} isGameOver={isGameOver} />
  );

  const nextRoundButtons = isHost && (
    <>
      <Button
        variant="secondary"
        onClick={() => client.send({ type: "return-to-lobby" })}
      >
        Back to lobby
      </Button>
      <Button
        disabled={!canPlayAgain}
        title={canPlayAgain ? undefined : "There's nobody left to play"}
        onClick={() => client.send({ type: "start" })}
      >
        Play again
      </Button>
    </>
  );

  return (
    <div className="relative h-full overflow-hidden bg-[#0a0a0e] transition-opacity duration-700 starting:opacity-0">
      <GameCanvas
        level={level}
        image={image}
        state={state}
        selfId={selfId}
        hasFog={hasFog}
      >
        {isInMaze && <Joystick />}
      </GameCanvas>

      <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-between gap-2 p-2 sm:gap-4 sm:p-4">
        <Card
          size="sm"
          className="pointer-events-auto flex min-w-0 items-center gap-3 max-sm:gap-1 max-sm:!p-2"
        >
          <Button
            variant="ghost"
            size="sm"
            layout="icon"
            title={isHost ? "Close the game" : "Leave the game"}
            onClick={handleLeave}
          >
            ←
          </Button>
          <div className="flex min-w-0 flex-col">
            <h1 className="max-w-56 truncate select-none">{level.name}</h1>
            <p className="text-xs text-foreground/60 select-none">
              Game ID: <span className="font-mono font-bold">{code}</span>
            </p>
          </div>
        </Card>

        <Card
          size="sm"
          className="pointer-events-auto flex max-h-full w-72 shrink-0 flex-col gap-3 max-sm:w-52 max-sm:!p-3"
        >
          <button
            type="button"
            className="flex items-center justify-between gap-2 rounded-sm ring-foreground/20 ring-offset-4 ring-offset-background focus:outline-none focus-visible:ring-2"
            aria-expanded={isScoreboardOpen}
            onClick={() => setIsScoreboardOpen((prev) => !prev)}
          >
            <span className="font-semibold select-none">Scoreboard</span>
            <GameClock
              elapsedMs={state.elapsedMs}
              receivedAt={stateReceivedAt}
              isRunning={phase === "running" && !isPaused}
            />
          </button>
          {isScoreboardOpen && (
            <div className="min-h-0 overflow-y-auto">{scoreList}</div>
          )}
        </Card>
      </div>

      {phase === "countdown" && <Countdown remainingMs={state.countdownMs} />}

      <div
        className={classNames([
          "pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-4 text-center",
          // out of the way of the joystick
          { "pointer-coarse:top-16 pointer-coarse:bottom-auto": isInMaze },
        ])}
      >
        {isReconnecting && <Banner>Connection lost, reconnecting…</Banner>}
        {isPaused && <Banner>The game is paused</Banner>}
        {hasFinished && !isGameOver && (
          <Banner>
            You made it out, {formatRank(self.rank ?? 0)} place! Waiting for the
            others…
          </Banner>
        )}
        {isInMaze && phase === "countdown" && (
          <Banner>
            <span className="pointer-coarse:hidden">
              Move with <HotkeyBadge>W</HotkeyBadge>{" "}
              <HotkeyBadge>A</HotkeyBadge> <HotkeyBadge>S</HotkeyBadge>{" "}
              <HotkeyBadge>D</HotkeyBadge>, find the checkered tile
            </span>
            <span className="hidden pointer-coarse:inline">
              Drag anywhere to move, find the checkered tile
            </span>
          </Banner>
        )}
        {isHost && phase !== "countdown" && (
          <Card
            size="sm"
            className="pointer-events-auto flex flex-wrap justify-center gap-2 max-sm:!p-2"
          >
            {isGameOver ? (
              <>
                <Button variant="ghost" onClick={() => setAreResultsOpen(true)}>
                  Results
                </Button>
                {nextRoundButtons}
              </>
            ) : (
              <>
                <Button
                  variant="secondary"
                  onClick={() =>
                    client.send({ type: "set-paused", isPaused: !isPaused })
                  }
                >
                  {isPaused ? "Resume" : "Pause"}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => client.send({ type: "end" })}
                >
                  End game
                </Button>
              </>
            )}
          </Card>
        )}
      </div>

      <Dialog isOpen={areResultsOpen} onClose={() => setAreResultsOpen(false)}>
        <DialogContent
          title={getResultsTitle(state)}
          size="sm"
          onClose={() => setAreResultsOpen(false)}
          className="min-h-0 overflow-y-auto"
          footer={
            isHost ? (
              <DialogButtonHolder>{nextRoundButtons}</DialogButtonHolder>
            ) : (
              <p className="text-sm text-foreground/60 select-none">
                Waiting for the host to continue…
              </p>
            )
          }
        >
          {players.length > 0 ? (
            scoreList
          ) : (
            <p className="text-foreground/60 select-none">
              Go back to the lobby, so that others can join.
            </p>
          )}
        </DialogContent>
      </Dialog>
      {quickDialog}
    </div>
  );
};

const Banner: FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="rounded-full bg-black/70 px-5 py-2 text-white transition-all duration-300 select-none starting:translate-y-4 starting:opacity-0">
    {children}
  </div>
);

function getResultsTitle({ players }: GameState) {
  const winners = rankPlayers(players)
    .filter(({ rank }) => rank === 1)
    .map(({ player }) => player.name);
  if (players.length === 0) return "Everyone has left";
  if (winners.length === 0) return "Nobody made it out";
  if (winners.length === 1) return `${winners[0]} wins!`;
  return `It's a tie: ${winners.join(", ")}`;
}
