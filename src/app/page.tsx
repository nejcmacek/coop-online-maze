"use client";

import { useRouter } from "next/navigation";
import {
  createRef,
  type RefObject,
  useCallback,
  useEffect,
  useState,
} from "react";
import { TransitionGroup, CSSTransition } from "react-transition-group";
import type { CardComponent } from "./types";
import { getGameIdFromLink, MenuCardJoin } from "./MenuCardJoin";
import { MenuCardLobby } from "./MenuCardLobby";
import { MenuCardMain } from "./MenuCardMain";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import {
  useGame,
  useGameClient,
} from "@/modules/game-client/GameClientContext";
import { useQuickDialog } from "@/utils/useQuickDialog";

interface ComponentCardWithNodeRef {
  componentCard: CardComponent;
  nodeRef: RefObject<HTMLDivElement | null>; // to avoid CSSTransition findDOMNode warning
}

function createCard(componentCard: CardComponent): ComponentCardWithNodeRef {
  return { componentCard, nodeRef: createRef<HTMLDivElement>() };
}

export default function Home() {
  const [cards, setCards] = useState<ComponentCardWithNodeRef[]>(() => [
    createCard(MenuCardMain),
  ]);

  const goBack = useCallback(() => setCards((prev) => prev.slice(0, -1)), []);
  const addComponent = useCallback(
    (component: CardComponent) =>
      setCards((prev) => [...prev, createCard(component)]),
    [],
  );

  const router = useRouter();
  const client = useGameClient();
  const { isReady, session, state, closedMessage } = useGame();
  const { quickDialog, showQuickDialog } = useQuickDialog();
  const isInLobby = !!session && state?.phase === "lobby";
  const isInGame = !!session && !!state && !isInLobby;

  // The lobby is entered by the server's answer, and left by it too.
  useEffect(() => {
    setCards((prev) => {
      const index = prev.findIndex((c) => c.componentCard === MenuCardLobby);
      if (isInLobby && index === -1) {
        return [...prev, createCard(MenuCardLobby)];
      }
      if (!session && index !== -1) return prev.slice(0, index);
      return prev;
    });
  }, [isInLobby, session]);

  useEffect(() => {
    if (isInGame) router.push("/play");
  }, [isInGame, router]);

  // opened through the host's link
  useEffect(() => {
    if (!isReady || client.getSnapshot().session) return;
    if (!getGameIdFromLink()) return;
    setCards((prev) =>
      prev.length === 1 ? [...prev, createCard(MenuCardJoin)] : prev,
    );
  }, [isReady, client]);

  useEffect(() => {
    if (!closedMessage) return;
    client.clearClosedMessage();
    showQuickDialog({
      title: "You've left the game",
      message: closedMessage,
      buttons: ["ok"],
    });
  }, [closedMessage, client, showQuickDialog]);

  return (
    <div className="h-dvh w-full overflow-hidden py-10 flex flex-col gap-10">
      <header className="flex items-start justify-center max-sm:justify-start w-full px-4 relative">
        <h1 className="text-2xl font-semibold tracking-tight select-none">
          Coop Online Maze
        </h1>
        <div className="absolute right-10 max-sm:right-4">
          <ThemeSwitcher />
        </div>
      </header>
      <div className="flex-1 relative items-center">
        <TransitionGroup component={null}>
          {cards.map(({ componentCard: Card, nodeRef }, index) => {
            const rightToLeftIndex = cards.length - 1 - index;
            const scaleFactor = 0.8 ** rightToLeftIndex;
            const opacity = 0.5 ** rightToLeftIndex;
            const translateX = 500 * scaleFactor * rightToLeftIndex;
            const isActive = index === cards.length - 1;

            return (
              <CSSTransition
                // biome-ignore lint/suspicious/noArrayIndexKey: it's fine in this case
                key={index}
                nodeRef={nodeRef}
                classNames="card"
                timeout={300}
                appear={false}
              >
                <div ref={nodeRef}>
                  <div
                    className="transition-all duration-300 absolute left-1/2 -translate-x-1/2"
                    style={{
                      transform: `translateX(-${translateX}px) scale(${scaleFactor})`,
                      pointerEvents: isActive ? "auto" : "none",
                      opacity,
                    }}
                  >
                    <Card onAddComponent={addComponent} onGoBack={goBack} />
                  </div>
                </div>
              </CSSTransition>
            );
          })}
        </TransitionGroup>
      </div>
      {quickDialog}
    </div>
  );
}
