import type { IncomingMessage } from "node:http";
import { networkInterfaces } from "node:os";
import type { Duplex } from "node:stream";
import { type WebSocket, WebSocketServer } from "ws";
import { findLevelProblem } from "@/modules/game/grid";
import {
  type ClientMessage,
  ClientMessageSchema,
  closeCodeReplaced,
  type GameLevel,
  type ServerMessage,
} from "@/modules/game/protocol";
import { absenceGraceMs, Game } from "./Game";

const codeLength = 4;
/** No characters that are easy to mix up when read out loud. */
const codeAlphabet = "ABCDEFGHJKMNPQRSTUVWXYZ";
/** Levels may carry their image, so messages can get big. */
const maxMessageBytes = 32 * 1024 * 1024;
const emptyGameLifetimeMs = 15 * 60_000;
const heartbeatMs = 10_000;

interface Connection {
  socket: WebSocket;
  game: Game | null;
  memberId: string | null;
  isHost: boolean;
  isAlive: boolean;
}

/** Keeps track of hosted games, and connects sockets with them. */
export class GameServer {
  private readonly games = new Map<string, Game>();
  private readonly connections = new Set<Connection>();
  private readonly socketServer = new WebSocketServer({
    noServer: true,
    maxPayload: maxMessageBytes,
  });

  constructor(private readonly port: number) {
    this.socketServer.on("connection", (socket) => this.handleSocket(socket));
    setInterval(() => this.dropDeadConnections(), heartbeatMs).unref();
  }

  handleUpgrade(request: IncomingMessage, socket: Duplex, head: Buffer) {
    this.socketServer.handleUpgrade(request, socket, head, (ws) =>
      this.socketServer.emit("connection", ws, request),
    );
  }

  /** Notices people whose Wi-Fi dropped, which doesn't close the socket by itself. */
  private dropDeadConnections() {
    for (const connection of this.connections) {
      if (!connection.isAlive) {
        connection.socket.terminate();
        continue;
      }
      connection.isAlive = false;
      connection.socket.ping();
    }
  }

  private handleSocket(socket: WebSocket) {
    const connection: Connection = {
      socket,
      game: null,
      memberId: null,
      isHost: false,
      isAlive: true,
    };
    this.connections.add(connection);

    socket.on("pong", () => {
      connection.isAlive = true;
    });
    // a "close" event always follows
    socket.on("error", (error) => console.error("Socket error:", error));
    socket.on("close", () => {
      this.connections.delete(connection);
      this.detach(connection);
    });
    socket.on("message", (data) => {
      connection.isAlive = true;
      const message = parseMessage(data.toString());
      if (!message) {
        send(socket, {
          type: "error",
          message: "The server didn't understand that.",
        });
        return;
      }
      this.handleMessage(connection, message);
    });
  }

  private handleMessage(connection: Connection, message: ClientMessage) {
    const { game, memberId, socket } = connection;

    switch (message.type) {
      case "create": {
        if (game) return;
        if (!this.checkLevel(socket, message.level)) return;
        const newGame = new Game(this.createCode(), message.level);
        this.games.set(newGame.code, newGame);
        const host = newGame.addMember(message.name, true);
        this.attach(connection, newGame, host);
        return;
      }
      case "join": {
        if (game) return;
        const joined = this.games.get(message.code.trim().toUpperCase());
        if (!joined) {
          send(socket, {
            type: "error",
            message: "There's no game with this ID.",
          });
          return;
        }
        this.attach(connection, joined, joined.addMember(message.name, false));
        return;
      }
      case "resume": {
        if (game) return;
        const resumed = this.games.get(message.code);
        const member = resumed?.findByToken(message.token);
        if (!resumed || !member) {
          send(socket, {
            type: "closed",
            message: "This game is no longer running.",
          });
          return;
        }
        this.replaceConnection(member.id);
        this.attach(connection, resumed, member);
        return;
      }
    }

    if (!game || !memberId) return;

    switch (message.type) {
      case "leave":
        connection.game = null;
        connection.memberId = null;
        if (connection.isHost) {
          this.closeGame(game, "The host has closed the game.");
        } else {
          game.remove(memberId);
        }
        return;
      case "input":
        game.setInput(memberId, message.held, message.pressed);
        return;
    }

    if (!connection.isHost) return;

    switch (message.type) {
      case "set-level":
        if (this.checkLevel(socket, message.level))
          game.setLevel(message.level);
        return;
      case "set-settings":
        game.setSettings(message.settings);
        return;
      case "set-host-plays":
        game.setHostPlays(message.isPlaying);
        return;
      case "start":
        game.start();
        return;
      case "set-paused":
        game.setPaused(message.isPaused);
        return;
      case "end":
        game.end();
        return;
      case "return-to-lobby":
        game.returnToLobby();
        return;
      case "kick":
        this.kick(game, message.playerId, memberId);
        return;
    }
  }

  private checkLevel(socket: WebSocket, level: GameLevel) {
    const problem = findLevelProblem(level.saveFile, level);
    if (problem) send(socket, { type: "error", message: problem });
    return !problem;
  }

  private attach(
    connection: Connection,
    game: Game,
    member: { id: string; token: string; isHost: boolean },
  ) {
    connection.game = game;
    connection.memberId = member.id;
    connection.isHost = member.isHost;
    send(connection.socket, {
      type: "welcome",
      session: {
        code: game.code,
        token: member.token,
        selfId: member.id,
        isHost: member.isHost,
        networkUrls: getNetworkUrls(this.port),
      },
    });
    game.connect(member.id, (message) => send(connection.socket, message));
  }

  private detach(connection: Connection) {
    const { game, memberId } = connection;
    if (!game || !memberId) return;
    connection.game = null;
    connection.memberId = null;

    game.disconnect(memberId);
    setTimeout(() => game.removeAbsent(), absenceGraceMs);
    if (!game.hasConnections) {
      setTimeout(() => {
        if (!game.hasConnections) this.closeGame(game, "The game has expired.");
      }, emptyGameLifetimeMs);
    }
  }

  /** The same person can only be connected once, the newest tab wins. */
  private replaceConnection(memberId: string) {
    for (const connection of this.connections) {
      if (connection.memberId !== memberId) continue;
      connection.game = null;
      connection.memberId = null;
      connection.socket.close(closeCodeReplaced);
    }
  }

  private kick(game: Game, playerId: string, hostId: string) {
    if (playerId === hostId) return;
    for (const connection of this.connections) {
      if (connection.game !== game || connection.memberId !== playerId)
        continue;
      connection.game = null;
      connection.memberId = null;
      send(connection.socket, {
        type: "closed",
        message: "The host has removed you from the game.",
      });
    }
    game.remove(playerId);
  }

  private closeGame(game: Game, message: string) {
    if (this.games.get(game.code) !== game) return;
    this.games.delete(game.code);
    game.close(message);
    for (const connection of this.connections) {
      if (connection.game !== game) continue;
      connection.game = null;
      connection.memberId = null;
    }
  }

  private createCode() {
    let code: string;
    do {
      code = Array.from(
        { length: codeLength },
        () => codeAlphabet[Math.floor(Math.random() * codeAlphabet.length)],
      ).join("");
    } while (this.games.has(code));
    return code;
  }
}

function parseMessage(text: string): ClientMessage | null {
  try {
    return ClientMessageSchema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

function send(socket: WebSocket, message: ServerMessage) {
  if (socket.readyState !== socket.OPEN) return;
  socket.send(JSON.stringify(message));
}

export function getNetworkUrls(port: number) {
  return Object.values(networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter(({ family, internal }) => family === "IPv4" && !internal)
    .map(({ address }) => `http://${address}:${port}`);
}
