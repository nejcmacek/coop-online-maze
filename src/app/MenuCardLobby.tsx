"use client";

import { Button } from "@/components/Button";
import { ButtonGroup } from "@/components/ButtonGroup";
import { Checkbox } from "@/components/Checkbox";
import { CopyButton } from "@/components/CopyButton";
import { PlayerBadge } from "@/components/PlayerBadge";
import { gameSpeeds, viewRanges } from "@/modules/game/protocol";
import {
  useGame,
  useGameClient,
} from "@/modules/game-client/GameClientContext";
import { useQuickDialog } from "@/utils/useQuickDialog";
import { MenuCard } from "./MenuCard";
import { MenuCardHost } from "./MenuCardHost";
import type { CardComponent } from "./types";

const speedOptions = gameSpeeds.map(({ label, tickMs }) => ({
  label,
  value: tickMs,
}));

const viewRangeOptions = viewRanges.map(({ label, range }) => ({
  label,
  value: range,
}));

export const MenuCardLobby: CardComponent = ({ onAddComponent }) => {
  const client = useGameClient();
  const { session, state, level } = useGame();
  const { quickDialog, showQuickDialog } = useQuickDialog();

  if (!session || !state) return null;

  const { isHost, selfId, code } = session;
  const { players, settings } = state;
  const isHostPlaying = players.some((player) => player.isHost);

  // leaving also removes this card, see `page.tsx`
  const handleLeave = async () => {
    if (isHost && players.some((player) => !player.isHost)) {
      const result = await showQuickDialog({
        title: "Close the game?",
        message: "Everyone will be removed from the game.",
        buttons: ["cancel", "confirm"],
      });
      if (result !== "confirm") return;
    }
    client.leave();
  };

  return (
    <MenuCard title="Lobby" showBackButton onGoBack={handleLeave}>
      <div className="flex flex-col gap-5">
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col">
            <p className="text-sm text-foreground/60 select-none">Game ID</p>
            <div className="flex items-center gap-2">
              <p className="font-mono text-4xl font-bold tracking-widest">
                {code}
              </p>
              <CopyButton text={code} label="Copy ID" />
            </div>
          </div>
          <div className="flex min-w-0 flex-col items-end">
            <p className="text-sm text-foreground/60 select-none">Maze</p>
            <p className="max-w-full truncate select-none" title={level?.name}>
              {level?.name}
            </p>
          </div>
        </div>

        {isHost && <InviteLink code={code} networkUrls={session.networkUrls} />}

        <div className="flex flex-col gap-1.5">
          <p className="text-sm text-foreground/60 select-none">
            Players ({players.length})
          </p>
          {players.length === 0 && (
            <p className="py-1 text-foreground/40 select-none">
              Waiting for players to join…
            </p>
          )}
          <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto">
            {players.map((player) => (
              <li
                key={player.id}
                className="flex h-8 items-center justify-between gap-2 transition-all duration-300 starting:translate-x-4 starting:opacity-0"
              >
                <PlayerBadge {...player} isSelf={player.id === selfId} />
                {isHost && player.id !== selfId && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      client.send({ type: "kick", playerId: player.id })
                    }
                  >
                    Remove
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>

        {isHost ? (
          <>
            <div className="flex flex-col gap-3 border-t border-foreground/10 pt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-foreground/80 select-none">Speed</p>
                <ButtonGroup
                  label="Speed"
                  options={speedOptions}
                  value={settings.tickMs}
                  onChange={(tickMs) =>
                    client.send({ type: "set-settings", settings: { tickMs } })
                  }
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-foreground/80 select-none">
                  View range
                </p>
                <ButtonGroup
                  label="View range"
                  options={viewRangeOptions}
                  value={settings.viewRange}
                  onChange={(viewRange) =>
                    client.send({
                      type: "set-settings",
                      settings: { viewRange },
                    })
                  }
                />
              </div>
              <Checkbox
                label="I'm playing too (otherwise you watch the whole maze)"
                checked={isHostPlaying}
                onChange={(e) =>
                  client.send({
                    type: "set-host-plays",
                    isPlaying: e.target.checked,
                  })
                }
              />
              <Checkbox
                label="Keep explored parts dimly visible"
                checked={settings.shouldRememberExplored}
                onChange={(e) =>
                  client.send({
                    type: "set-settings",
                    settings: { shouldRememberExplored: e.target.checked },
                  })
                }
              />
              <Checkbox
                label="Show players the whole maze when they're done"
                checked={settings.shouldRevealOnFinish}
                onChange={(e) =>
                  client.send({
                    type: "set-settings",
                    settings: { shouldRevealOnFinish: e.target.checked },
                  })
                }
              />
            </div>
            <div className="flex justify-between gap-2">
              <Button
                variant="secondary"
                onClick={() => onAddComponent?.(MenuCardHost)}
              >
                Change maze
              </Button>
              <Button
                disabled={players.length === 0}
                onClick={() => client.send({ type: "start" })}
              >
                Start game
              </Button>
            </div>
          </>
        ) : (
          <p className="text-center text-sm text-foreground/60 select-none">
            {state.isHostConnected
              ? "Waiting for the host to start the game…"
              : "The host has lost connection, waiting for them to return…"}
          </p>
        )}
      </div>
      {quickDialog}
    </MenuCard>
  );
};

interface InviteLinkProps {
  code: string;
  networkUrls: string[];
}

function InviteLink({ code, networkUrls }: InviteLinkProps) {
  // others can't open "localhost", so they need this computer's network address
  const isLocalhost = ["localhost", "127.0.0.1"].includes(
    window.location.hostname,
  );
  const origin =
    (isLocalhost ? networkUrls[0] : undefined) ?? window.location.origin;
  const link = `${origin}/?join=${code}`;

  return (
    <div className="flex items-center gap-2 rounded-lg bg-foreground/5 py-1.5 pr-1.5 pl-3">
      <p className="flex-1 truncate font-mono text-sm select-all">{link}</p>
      <CopyButton text={link} label="Copy link" />
    </div>
  );
}
