import { z } from "zod";
import {
  SaveFileSchema,
  type SaveFileType,
} from "../save-files/schemas/latest";
import { type Direction, maxGridDimension } from "./grid";

export const socketPath = "/ws";

/** Sent when another tab took over the same player, so this one must not reconnect. */
export const closeCodeReplaced = 4001;

export const maxNameLength = 20;

/** A tick is the shortest time between two moves of the same pawn. */
export const gameSpeeds = [
  { label: "Slow", tickMs: 240 },
  { label: "Normal", tickMs: 170 },
  { label: "Fast", tickMs: 120 },
] as const;

/** How far players see, in cells. */
export const viewRanges = [
  { label: "No limit", range: null },
  { label: "Far", range: 8 },
  { label: "Medium", range: 5 },
  { label: "Near", range: 3 },
] as const;

export interface GameLevel {
  name: string;
  rows: number;
  cols: number;
  saveFile: SaveFileType;
}

const LevelSchema = z.object({
  name: z.string().max(200),
  rows: z.int().min(1).max(maxGridDimension),
  cols: z.int().min(1).max(maxGridDimension),
  saveFile: SaveFileSchema,
});

const PlayerNameSchema = z.string().trim().min(1).max(maxNameLength);

const SettingsSchema = z.object({
  tickMs: z.literal(gameSpeeds.map(({ tickMs }) => tickMs)),
  viewRange: z.literal(viewRanges.map(({ range }) => range)),
  /** Keep cells that were seen before dimly visible. */
  shouldRememberExplored: z.boolean(),
  /** Lift the fog for players once they finish, or the round ends. */
  shouldRevealOnFinish: z.boolean(),
});

export type GameSettings = z.infer<typeof SettingsSchema>;

const directions = [
  "up",
  "down",
  "left",
  "right",
] as const satisfies Direction[];

export const ClientMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create"),
    name: PlayerNameSchema,
    level: LevelSchema,
  }),
  z.object({
    type: z.literal("join"),
    name: PlayerNameSchema,
    code: z.string().max(20),
  }),
  z.object({
    type: z.literal("resume"),
    code: z.string().max(20),
    token: z.string().max(100),
  }),
  z.object({ type: z.literal("leave") }),
  /** Held directions, the most recently pressed first. */
  z.object({
    type: z.literal("input"),
    held: z.array(z.enum(directions)).max(4),
    /** Set when a key was just pressed, so that quick taps between two moves count. */
    pressed: z.enum(directions).optional(),
  }),

  // host only
  z.object({ type: z.literal("set-level"), level: LevelSchema }),
  z.object({
    type: z.literal("set-settings"),
    settings: SettingsSchema.partial(),
  }),
  z.object({ type: z.literal("set-host-plays"), isPlaying: z.boolean() }),
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("set-paused"), isPaused: z.boolean() }),
  z.object({ type: z.literal("end") }),
  z.object({ type: z.literal("return-to-lobby") }),
  z.object({ type: z.literal("kick"), playerId: z.string() }),
]);

export type ClientMessage = z.infer<typeof ClientMessageSchema>;

/**
 * - `lobby`: waiting for the host to start
 * - `countdown`: everyone sees the maze, nobody can move yet
 * - `running`: the maze is on
 * - `finished`: results are in
 */
export type GamePhase = "lobby" | "countdown" | "running" | "finished";

export interface PlayerView {
  id: string;
  name: string;
  color: string;
  row: number;
  col: number;
  /** Time from the start to the finish. `null` while still in the maze. */
  finishMs: number | null;
  isConnected: boolean;
  isHost: boolean;
}

export interface GameState {
  phase: GamePhase;
  isPaused: boolean;
  /** How long the round has been going on, without the pauses. */
  elapsedMs: number;
  /** Time left till the start, only during the countdown. */
  countdownMs: number;
  settings: GameSettings;
  /** Everyone with a pawn. A host who only watches isn't here. */
  players: PlayerView[];
  isHostConnected: boolean;
}

export interface GameSession {
  code: string;
  token: string;
  /** The person's id. It's among `players` only if they have a pawn. */
  selfId: string;
  isHost: boolean;
  /** Addresses under which others in the same network can reach the server. */
  networkUrls: string[];
}

/** `[player id, row, col]` */
export type PawnPosition = [string, number, number];

export type ServerMessage =
  | { type: "welcome"; session: GameSession }
  | { type: "level"; level: GameLevel }
  | { type: "state"; state: GameState }
  | { type: "move"; position: PawnPosition }
  | { type: "error"; message: string }
  /** The game or the person's place in it is gone. */
  | { type: "closed"; message: string };
