import {
  type FC,
  type PointerEvent,
  type PropsWithChildren,
  useEffect,
  useRef,
  useState,
} from "react";
import type { GameLevel, GameState } from "@/modules/game/protocol";
import { useGameClient } from "@/modules/game-client/GameClientContext";
import { GameRenderer } from "./GameRenderer";

export interface GameCanvasProps {
  level: GameLevel;
  image: HTMLImageElement | null;
  state: GameState;
  selfId: string;
  hasFog: boolean;
}

export const GameCanvas: FC<PropsWithChildren<GameCanvasProps>> = ({
  level,
  image,
  state,
  selfId,
  hasFog,
  children,
}) => {
  const client = useGameClient();
  const containerRef = useRef<HTMLDivElement>(null);
  const [renderer, setRenderer] = useState<GameRenderer | null>(null);
  const { players, settings, phase } = state;
  const { shouldRememberExplored, viewRange, tickMs } = settings;

  useEffect(() => {
    if (!containerRef.current) return;
    const newRenderer = new GameRenderer(containerRef.current, level);
    setRenderer(newRenderer);
    return () => newRenderer.dispose();
  }, [level]);

  useEffect(() => renderer?.setImage(image), [renderer, image]);

  useEffect(
    () =>
      renderer?.setView({
        selfId,
        hasFog,
        shouldRememberExplored,
        viewRange,
        tickMs,
      }),
    [renderer, selfId, hasFog, shouldRememberExplored, viewRange, tickMs],
  );

  useEffect(() => renderer?.setPlayers(players), [renderer, players]);

  // a new round starts with a new fog
  useEffect(() => {
    if (phase === "countdown") renderer?.forgetExplored();
  }, [renderer, phase]);

  useEffect(
    () =>
      client.subscribeToTicks((_, positions) => renderer?.movePawns(positions)),
    [client, renderer],
  );

  // React's own wheel listeners are passive, and can't prevent page zoom
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      renderer?.zoomBy(Math.exp(-e.deltaY * 0.0015));
    };
    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [renderer]);

  const handlePointerDown = (e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    renderer?.panBy(e.movementX, e.movementY);
  };

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
    >
      {children}
    </div>
  );
};
