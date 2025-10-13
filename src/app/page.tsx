"use client";

import { useCallback, createRef, useState, type RefObject } from "react";
import { TransitionGroup, CSSTransition } from "react-transition-group";
import type { CardComponent } from "./types";
import { MenuCardMain } from "./MenuCardMain";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

interface ComponentCardWithNodeRef {
  componentCard: CardComponent;
  nodeRef: RefObject<HTMLDivElement | null>; // to avoid CSSTransition findDOMNode warning
}

export default function Home() {
  const [cards, setCards] = useState<ComponentCardWithNodeRef[]>(() => [
    { componentCard: MenuCardMain, nodeRef: createRef<HTMLDivElement>() },
  ]);

  const goBack = useCallback(() => setCards((prev) => prev.slice(0, -1)), []);
  const addComponent = useCallback(
    (component: CardComponent) =>
      setCards((prev) => [
        ...prev,
        { componentCard: component, nodeRef: createRef<HTMLDivElement>() },
      ]),
    [],
  );

  return (
    <div className="h-dvh w-full overflow-hidden py-10 flex flex-col gap-10">
      <header className="flex items-start justify-center w-full px-4 relative">
        <h1 className="text-2xl font-semibold tracking-tight select-none">
          Coop Online Maze
        </h1>
        <div className="absolute right-10">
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
                exit={false}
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
    </div>
  );
}
