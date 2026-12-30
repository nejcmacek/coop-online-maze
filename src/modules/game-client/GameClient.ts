import type { Direction } from "@/modules/game/grid";
import {
  type ClientMessage,
  closeCodeReplaced,
  type GameLevel,
  type GameSession,
  type GameState,
  type PawnPosition,
  type ServerMessage,
  socketPath,
} from "@/modules/game/protocol";

const storageKey = "game-session";
const reconnectDelayMs = 1000;

export interface GameClientSnapshot {
  /** False until we know whether there's a game to come back to after a reload. */
  isReady: boolean;
  /** Waiting for an answer to creating or joining a game. */
  isPending: boolean;
  isReconnecting: boolean;
  session: GameSession | null;
  level: GameLevel | null;
  /** The level's background. Stays `null` if it can't be loaded. */
  image: HTMLImageElement | null;
  state: GameState | null;
  /** By `performance.now()`, as the state's times count from then. */
  stateReceivedAt: number;
  /** A problem with what the person just tried to do. */
  error: string | null;
  /** Why the person is no longer in the game. */
  closedMessage: string | null;
}

export type MoveListener = (position: PawnPosition) => void;

const emptyGame = {
  session: null,
  level: null,
  image: null,
  state: null,
  stateReceivedAt: 0,
};

export const initialSnapshot: GameClientSnapshot = {
  ...emptyGame,
  isReady: false,
  isPending: false,
  isReconnecting: false,
  error: null,
  closedMessage: null,
};

/** Holds the connection with the server, and everything it told us so far. */
export class GameClient {
  private snapshot = initialSnapshot;
  private socket: WebSocket | null = null;
  private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
  private readonly listeners = new Set<() => void>();
  private readonly moveListeners = new Set<MoveListener>();

  getSnapshot = () => this.snapshot;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** Moves are too frequent for React state, so they have their own subscription. */
  subscribeToMoves = (listener: MoveListener) => {
    this.moveListeners.add(listener);
    return () => {
      this.moveListeners.delete(listener);
    };
  };

  /** Comes back to the game after a page reload. */
  restore() {
    if (this.snapshot.isReady || this.socket) return;
    const stored = readStoredSession();
    if (!stored) {
      this.update({ isReady: true });
      return;
    }
    this.connect({ type: "resume", ...stored });
  }

  create(name: string, level: GameLevel) {
    this.update({ isPending: true, error: null });
    this.connect({ type: "create", name, level });
  }

  join(name: string, code: string) {
    this.update({ isPending: true, error: null });
    this.connect({ type: "join", name, code });
  }

  leave() {
    this.send({ type: "leave" });
    this.disconnect();
  }

  sendInput(held: Direction[], pressed?: Direction) {
    this.send({ type: "input", held, pressed });
  }

  send(message: ClientMessage) {
    if (this.socket?.readyState !== WebSocket.OPEN) return;
    this.socket.send(JSON.stringify(message));
  }

  clearError() {
    this.update({ error: null });
  }

  clearClosedMessage() {
    this.update({ closedMessage: null });
  }

  private connect(firstMessage: ClientMessage) {
    this.dropSocket();
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const socket = new WebSocket(
      `${protocol}://${window.location.host}${socketPath}`,
    );
    this.socket = socket;

    socket.onopen = () => this.send(firstMessage);
    socket.onmessage = (event) => this.handleMessage(JSON.parse(event.data));
    socket.onclose = (event) => this.handleClose(event.code);
  }

  private handleMessage(message: ServerMessage) {
    switch (message.type) {
      case "welcome":
        storeSession(message.session);
        this.update({
          session: message.session,
          isReady: true,
          isPending: false,
          isReconnecting: false,
          error: null,
        });
        return;
      case "level":
        this.loadImage(message.level.saveFile.image);
        this.update({ level: message.level });
        return;
      case "state":
        this.update({
          state: message.state,
          stateReceivedAt: performance.now(),
        });
        return;
      case "move":
        this.handleMove(message.position);
        return;
      case "error":
        this.update({ error: message.message, isPending: false });
        return;
      case "closed":
        this.disconnect();
        this.update({ closedMessage: message.message });
        return;
    }
  }

  private handleMove(position: PawnPosition) {
    const [id, row, col] = position;
    const player = this.snapshot.state?.players.find((p) => p.id === id);
    // changed in place, so that it's up to date without rendering the page again
    if (player) Object.assign(player, { row, col });
    for (const listener of this.moveListeners) listener(position);
  }

  private handleClose(code: number) {
    this.socket = null;

    if (code === closeCodeReplaced) {
      this.disconnect();
      this.update({ closedMessage: "The game was opened in another tab." });
      return;
    }

    const stored = this.snapshot.session ?? readStoredSession();
    if (!stored) {
      this.update({
        isReady: true,
        isPending: false,
        error: this.snapshot.error ?? "The server can't be reached.",
      });
      return;
    }

    this.update({ isReconnecting: true });
    this.reconnectTimeout = setTimeout(() => {
      this.connect({ type: "resume", code: stored.code, token: stored.token });
    }, reconnectDelayMs);
  }

  private disconnect() {
    this.dropSocket();
    storeSession(null);
    this.update({
      ...emptyGame,
      isReady: true,
      isPending: false,
      isReconnecting: false,
      error: null,
    });
  }

  private dropSocket() {
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    this.reconnectTimeout = null;
    if (!this.socket) return;
    this.socket.onopen = null;
    this.socket.onmessage = null;
    this.socket.onclose = null;
    this.socket.close();
    this.socket = null;
  }

  private loadImage(url: string) {
    if (this.snapshot.image?.src === url) return;
    this.update({ image: null });
    const image = new Image();
    image.onload = () => {
      if (this.snapshot.level?.saveFile.image !== url) return;
      this.update({ image });
    };
    image.src = url;
  }

  private update(changes: Partial<GameClientSnapshot>) {
    this.snapshot = { ...this.snapshot, ...changes };
    for (const listener of this.listeners) listener();
  }
}

/** Per tab, so that several players can be tried out in one browser. */
function readStoredSession(): { code: string; token: string } | null {
  const [code, token] = sessionStorage.getItem(storageKey)?.split(" ") ?? [];
  return code && token ? { code, token } : null;
}

function storeSession(session: GameSession | null) {
  if (session) {
    sessionStorage.setItem(storageKey, `${session.code} ${session.token}`);
  } else {
    sessionStorage.removeItem(storageKey);
  }
}
