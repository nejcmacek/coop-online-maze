import { randomUUID } from "node:crypto";
import { type Direction, directionDeltas, MazeGrid } from "@/modules/game/grid";
import type {
  GameLevel,
  GamePhase,
  GameSettings,
  GameState,
  PlayerView,
  ServerMessage,
} from "@/modules/game/protocol";

export const countdownMs = 3000;
/** How long a place is kept between rounds for someone who lost connection. */
export const absenceGraceMs = 20_000;

const playerColors = [
  "#ef4444",
  "#3b82f6",
  "#22c55e",
  "#eab308",
  "#a855f7",
  "#f97316",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
  "#f5f5f4",
  "#14b8a6",
  "#8b5cf6",
];

/** Someone in the game: a player, or a host who may only be watching. */
interface Member {
  id: string;
  token: string;
  name: string;
  color: string;
  isHost: boolean;
  isPlaying: boolean;
  send: ((message: ServerMessage) => void) | null;
  disconnectedAt: number | null;
  row: number;
  col: number;
  finishTick: number | null;
  held: Direction[];
  /** A key press that no tick has handled yet. */
  pressed: Direction | null;
}

/** One hosted game. It owns all the rules, clients only send which keys they hold. */
export class Game {
  private readonly members = new Map<string, Member>();
  private phase: GamePhase = "lobby";
  private isPaused = false;
  private tick = 0;
  private countdownEndsAt = 0;
  private grid: MazeGrid;
  private timer: NodeJS.Timeout | null = null;
  private settings: GameSettings = {
    tickMs: 170,
    viewRange: null,
    shouldRememberExplored: false,
    shouldRevealOnFinish: true,
  };

  constructor(
    public readonly code: string,
    private level: GameLevel,
  ) {
    this.grid = createGrid(level);
  }

  get hasConnections() {
    return [...this.members.values()].some(({ send }) => send !== null);
  }

  // --- people ---

  addMember(name: string, isHost: boolean) {
    const { row, col } = this.getStart();
    const member: Member = {
      id: randomUUID().slice(0, 8),
      token: randomUUID(),
      name: this.getFreeName(name),
      color: this.getFreeColor(),
      isHost,
      isPlaying: !isHost,
      send: null,
      disconnectedAt: null,
      row,
      col,
      finishTick: null,
      held: [],
      pressed: null,
    };
    this.members.set(member.id, member);
    return member;
  }

  findByToken(token: string) {
    return [...this.members.values()].find((m) => m.token === token);
  }

  connect(memberId: string, send: (message: ServerMessage) => void) {
    const member = this.members.get(memberId);
    if (!member) return;
    member.send = send;
    member.disconnectedAt = null;
    send({ type: "level", level: this.level });
    this.broadcastState();
  }

  disconnect(memberId: string) {
    const member = this.members.get(memberId);
    if (!member) return;
    member.send = null;
    member.disconnectedAt = Date.now();
    member.held = [];
    member.pressed = null;
    this.finishIfEveryoneIsDone();
    this.broadcastState();
  }

  /** Drops players who lost connection a while ago. Never during a round. */
  removeAbsent() {
    if (this.phase === "countdown" || this.phase === "running") return;
    for (const { id, isHost, disconnectedAt } of this.members.values()) {
      if (isHost || disconnectedAt === null) continue;
      if (Date.now() - disconnectedAt >= absenceGraceMs)
        this.members.delete(id);
    }
    this.broadcastState();
  }

  remove(memberId: string) {
    this.members.delete(memberId);
    this.finishIfEveryoneIsDone();
    this.broadcastState();
  }

  setHostPlays(isPlaying: boolean) {
    if (this.phase !== "lobby") return;
    for (const member of this.members.values()) {
      if (member.isHost) member.isPlaying = isPlaying;
    }
    this.broadcastState();
  }

  // --- flow ---

  setLevel(level: GameLevel) {
    if (this.phase !== "lobby") return;
    this.level = level;
    this.grid = createGrid(level);
    this.resetPlayers();
    this.broadcast({ type: "level", level });
    this.broadcastState();
  }

  setSettings(settings: Partial<GameSettings>) {
    if (this.phase !== "lobby") return;
    this.settings = { ...this.settings, ...settings };
    this.broadcastState();
  }

  start() {
    if (this.phase === "countdown" || this.phase === "running") return;
    this.removeAbsent();
    if (!this.getPlayers().some(({ send }) => send !== null)) return;
    this.resetPlayers();
    this.phase = "countdown";
    this.countdownEndsAt = Date.now() + countdownMs;
    this.setTimer(setTimeout(() => this.run(), countdownMs));
    this.broadcastState();
  }

  private run() {
    this.phase = "running";
    this.setTimer(setInterval(() => this.advance(), this.settings.tickMs));
    this.finishIfEveryoneIsDone();
    this.broadcastState();
  }

  setPaused(isPaused: boolean) {
    if (this.phase !== "running") return;
    this.isPaused = isPaused;
    this.broadcastState();
  }

  end() {
    if (this.phase !== "running" && this.phase !== "countdown") return;
    this.setTimer(null);
    this.phase = "finished";
    this.isPaused = false;
    this.broadcastState();
  }

  returnToLobby() {
    this.setTimer(null);
    this.phase = "lobby";
    this.resetPlayers();
    this.removeAbsent();
  }

  close(message: string) {
    this.setTimer(null);
    this.broadcast({ type: "closed", message });
    this.members.clear();
  }

  // --- movement ---

  setInput(memberId: string, held: Direction[], pressed?: Direction) {
    const member = this.members.get(memberId);
    if (!member) return;
    member.held = held;
    if (pressed) member.pressed = pressed;
  }

  /** Moves every pawn by at most one cell, all at the same time. */
  advance() {
    if (this.phase !== "running" || this.isPaused) return;
    this.tick++;
    let hasSomeoneFinished = false;

    for (const player of this.getPlayers()) {
      if (player.finishTick !== null) continue;
      this.movePlayer(player);
      if (this.isAtFinish(player)) {
        player.finishTick = this.tick;
        hasSomeoneFinished = true;
      }
    }

    this.broadcast({
      type: "tick",
      tick: this.tick,
      positions: this.getPlayers().map(({ id, row, col }) => [id, row, col]),
    });

    if (hasSomeoneFinished) {
      this.finishIfEveryoneIsDone();
      this.broadcastState();
    }
  }

  /**
   * Takes the first direction that isn't blocked. That way holding a second key
   * ahead of a junction turns there, without having to hit the exact tick.
   */
  private movePlayer(player: Member) {
    const candidates = player.pressed
      ? [player.pressed, ...player.held]
      : player.held;
    player.pressed = null;

    for (const direction of candidates) {
      const delta = directionDeltas[direction];
      const row = player.row + delta.row;
      const col = player.col + delta.col;
      if (this.grid.isWall(row, col)) continue;
      player.row = row;
      player.col = col;
      return;
    }
  }

  private isAtFinish({ row, col }: Member) {
    const { finish } = this.level.saveFile.map;
    return finish?.row === row && finish.col === col;
  }

  private finishIfEveryoneIsDone() {
    if (this.phase !== "running") return;
    const players = this.getPlayers();
    const hasWinner = players.some(({ finishTick }) => finishTick !== null);
    const isAnyoneLeft = players.some(
      ({ finishTick, send }) => finishTick === null && send !== null,
    );
    // without a winner, those who lost connection may still come back
    const isOver = players.length === 0 || (hasWinner && !isAnyoneLeft);
    if (!isOver) return;
    this.setTimer(null);
    this.phase = "finished";
    this.isPaused = false;
  }

  // --- helpers ---

  getState(): GameState {
    return {
      phase: this.phase,
      isPaused: this.isPaused,
      tick: this.tick,
      countdownMs:
        this.phase === "countdown"
          ? Math.max(0, this.countdownEndsAt - Date.now())
          : 0,
      settings: this.settings,
      players: this.getPlayers().map(toPlayerView),
      isHostConnected: [...this.members.values()].some(
        ({ isHost, send }) => isHost && send !== null,
      ),
    };
  }

  private getPlayers() {
    return [...this.members.values()].filter(({ isPlaying }) => isPlaying);
  }

  private getStart() {
    return this.level.saveFile.map.start ?? { row: 0, col: 0 };
  }

  private resetPlayers() {
    const { row, col } = this.getStart();
    this.tick = 0;
    this.isPaused = false;
    for (const member of this.members.values()) {
      Object.assign(member, { row, col, finishTick: null, pressed: null });
    }
  }

  private setTimer(timer: NodeJS.Timeout | null) {
    // also clears intervals
    if (this.timer) clearTimeout(this.timer);
    this.timer = timer;
  }

  private broadcast(message: ServerMessage) {
    for (const { send } of this.members.values()) send?.(message);
  }

  private broadcastState() {
    this.broadcast({ type: "state", state: this.getState() });
  }

  private getFreeName(name: string) {
    const taken = new Set([...this.members.values()].map((m) => m.name));
    if (!taken.has(name)) return name;
    let i = 2;
    while (taken.has(`${name} ${i}`)) i++;
    return `${name} ${i}`;
  }

  private getFreeColor() {
    const used = [...this.members.values()].map(({ color }) => color);
    const counts = playerColors.map(
      (color) => used.filter((c) => c === color).length,
    );
    const lowest = Math.min(...counts);
    const free = playerColors.filter((_, i) => counts[i] === lowest);
    return free[Math.floor(Math.random() * free.length)];
  }
}

function createGrid({ rows, cols, saveFile }: GameLevel) {
  return new MazeGrid(rows, cols, saveFile.map.walls);
}

function toPlayerView(member: Member): PlayerView {
  const { id, name, color, row, col, finishTick, isHost, send } = member;
  return {
    id,
    name,
    color,
    row,
    col,
    finishTick,
    isHost,
    isConnected: send !== null,
  };
}
