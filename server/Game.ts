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
/** Longer delays, when the server is struggling, aren't caught up with. */
const maxTimerDelayMs = 50;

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
  finishMs: number | null;
  held: Direction[];
  /** A key press while the pawn was resting, so it hasn't been handled yet. */
  pressed: Direction | null;
  /** When the pawn may move again, in the round's time. */
  restsUntilMs: number;
  /** Set while the pawn is resting after a move. */
  restTimer: NodeJS.Timeout | null;
}

/** One hosted game. It owns all the rules, clients only send which keys they hold. */
export class Game {
  private readonly members = new Map<string, Member>();
  private phase: GamePhase = "lobby";
  private isPaused = false;
  private elapsedBeforeMs = 0;
  /** `null` while the round's clock is stopped. */
  private clockStartedAt: number | null = null;
  private countdownEndsAt = 0;
  private grid: MazeGrid;
  private countdownTimer: NodeJS.Timeout | null = null;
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
      finishMs: null,
      held: [],
      pressed: null,
      restsUntilMs: 0,
      restTimer: null,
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
    const member = this.members.get(memberId);
    if (!member) return;
    clearRest(member);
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
    this.countdownTimer = setTimeout(() => this.run(), countdownMs);
    this.broadcastState();
  }

  private run() {
    this.phase = "running";
    this.finishIfEveryoneIsDone();
    if (this.phase === "running") this.resumeMovement();
    this.broadcastState();
  }

  setPaused(isPaused: boolean) {
    if (this.phase !== "running" || this.isPaused === isPaused) return;
    this.isPaused = isPaused;
    if (isPaused) this.stopMovement();
    else this.resumeMovement();
    this.broadcastState();
  }

  end() {
    if (this.phase !== "running" && this.phase !== "countdown") return;
    this.finish();
    this.broadcastState();
  }

  returnToLobby() {
    this.cancelCountdown();
    this.phase = "lobby";
    this.resetPlayers();
    this.removeAbsent();
  }

  close(message: string) {
    this.cancelCountdown();
    this.stopMovement();
    this.broadcast({ type: "closed", message });
    this.members.clear();
  }

  // --- movement ---

  setInput(memberId: string, held: Direction[], pressed?: Direction) {
    const member = this.members.get(memberId);
    if (!member) return;
    member.held = held;
    if (!this.canMove) return;
    if (pressed) member.pressed = pressed;
    // while a pawn is resting, its timer handles the input instead
    if (!member.restTimer) this.movePlayer(member, this.getElapsedMs());
  }

  private get canMove() {
    return this.phase === "running" && !this.isPaused;
  }

  /**
   * Moves a pawn by one cell, after which it rests for a tick. A pawn that
   * stands still isn't resting, so its next move happens right away.
   */
  private movePlayer(player: Member, atMs: number) {
    if (!this.canMove || !player.isPlaying || player.finishMs !== null) return;
    if (!this.step(player)) return;

    this.broadcast({
      type: "move",
      position: [player.id, player.row, player.col],
    });

    if (this.isAtFinish(player)) {
      player.finishMs = atMs;
      this.finishIfEveryoneIsDone();
      this.broadcastState();
      return;
    }
    player.restsUntilMs = atMs + this.settings.tickMs;
    this.rest(player);
  }

  private rest(player: Member) {
    const { restsUntilMs } = player;
    player.restTimer = setTimeout(
      () => {
        player.restTimer = null;
        // Timers fire slightly late. Counting from when the move was due keeps
        // that from adding up, so holding a key is equally fast for everyone.
        const earliestMs = this.getElapsedMs() - maxTimerDelayMs;
        this.movePlayer(player, Math.max(restsUntilMs, earliestMs));
      },
      Math.max(0, restsUntilMs - this.getElapsedMs()),
    );
  }

  /**
   * Takes the first direction that isn't blocked. That way holding a second key
   * ahead of a junction turns there, without having to hit the exact moment.
   */
  private step(player: Member) {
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
      return true;
    }
    return false;
  }

  /** Starts the clock, and lets everyone go who already holds a direction. */
  private resumeMovement() {
    this.clockStartedAt = Date.now();
    const elapsedMs = this.getElapsedMs();
    for (const player of this.getPlayers()) {
      if (player.restsUntilMs > elapsedMs) this.rest(player);
      else this.movePlayer(player, elapsedMs);
    }
  }

  private stopMovement() {
    this.elapsedBeforeMs = this.getElapsedMs();
    this.clockStartedAt = null;
    for (const member of this.members.values()) clearRest(member);
  }

  /** How long the round has been going on, without the pauses. */
  private getElapsedMs() {
    if (this.clockStartedAt === null) return this.elapsedBeforeMs;
    return this.elapsedBeforeMs + Date.now() - this.clockStartedAt;
  }

  private isAtFinish({ row, col }: Member) {
    const { finish } = this.level.saveFile.map;
    return finish?.row === row && finish.col === col;
  }

  private finishIfEveryoneIsDone() {
    if (this.phase !== "running") return;
    const players = this.getPlayers();
    const hasWinner = players.some(({ finishMs }) => finishMs !== null);
    const isAnyoneLeft = players.some(
      ({ finishMs, send }) => finishMs === null && send !== null,
    );
    // without a winner, those who lost connection may still come back
    const isOver = players.length === 0 || (hasWinner && !isAnyoneLeft);
    if (isOver) this.finish();
  }

  private finish() {
    this.cancelCountdown();
    this.stopMovement();
    this.phase = "finished";
    this.isPaused = false;
  }

  // --- helpers ---

  getState(): GameState {
    return {
      phase: this.phase,
      isPaused: this.isPaused,
      elapsedMs: this.getElapsedMs(),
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
    this.stopMovement();
    this.elapsedBeforeMs = 0;
    this.isPaused = false;
    for (const member of this.members.values()) {
      Object.assign(member, {
        row,
        col,
        finishMs: null,
        pressed: null,
        restsUntilMs: 0,
      });
    }
  }

  private cancelCountdown() {
    if (this.countdownTimer) clearTimeout(this.countdownTimer);
    this.countdownTimer = null;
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

function clearRest(member: Member) {
  if (member.restTimer) clearTimeout(member.restTimer);
  member.restTimer = null;
}

function toPlayerView(member: Member): PlayerView {
  const { id, name, color, row, col, finishMs, isHost, send } = member;
  return {
    id,
    name,
    color,
    row,
    col,
    finishMs,
    isHost,
    isConnected: send !== null,
  };
}
