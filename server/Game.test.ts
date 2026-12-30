import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { findLevelProblem } from "@/modules/game/grid";
import type { GameLevel, ServerMessage } from "@/modules/game/protocol";
import { parseMaze } from "@/modules/game/testUtils";
import { absenceGraceMs, countdownMs, Game } from "./Game";

function createLevel(drawing: string): GameLevel {
  const { rows, cols, walls, start, finish } = parseMaze(drawing);
  return {
    name: "Test",
    rows,
    cols,
    saveFile: {
      version: "1.0",
      image: "https://example.com/map.png",
      grid: { offsetX: 0, offsetY: 0, size: 10 },
      map: { walls, start, finish },
    },
  };
}

const corridor = `
  ######
  #S..F#
  #.####
  ######`;

function startGame(
  t: { after: (fn: () => void) => void },
  playerCount: number,
) {
  mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"] });
  t.after(() => mock.timers.reset());

  const game = new Game("TEST", createLevel(corridor));
  const messages: ServerMessage[] = [];
  const host = game.addMember("Host", true);
  game.connect(host.id, (m) => messages.push(m));
  const players = Array.from({ length: playerCount }, () =>
    game.addMember("Ana", false),
  );
  for (const { id } of players) game.connect(id, () => {});
  game.start();

  // in small steps, as timers set along the way would otherwise start at the end
  const tick = (count = 1) => {
    for (let ms = 0; ms < count * 170; ms++) mock.timers.tick(1);
  };
  const position = (index: number) => {
    const { row, col } = game.getState().players[index];
    return [row, col];
  };
  return { game, players, host, messages, tick, position };
}

test("nobody moves before the countdown ends", (t) => {
  const { game, players, position } = startGame(t, 1);
  game.setInput(players[0].id, ["right"]);
  mock.timers.tick(countdownMs - 1);
  assert.equal(game.getState().phase, "countdown");
  assert.deepEqual(position(0), [1, 1]);
  mock.timers.tick(1);
  assert.deepEqual(position(0), [1, 2]);
});

test("after standing still, a move doesn't wait", (t) => {
  const { game, players, position } = startGame(t, 1);
  const { id } = players[0];
  mock.timers.tick(countdownMs + 1234);
  game.setInput(id, ["right"], "right");
  assert.deepEqual(position(0), [1, 2]);

  // the next one is a full tick after it, whatever the player does
  mock.timers.tick(169);
  game.setInput(id, []);
  game.setInput(id, ["right"], "right");
  assert.deepEqual(position(0), [1, 2]);
  mock.timers.tick(1);
  assert.deepEqual(position(0), [1, 3]);
});

test("bumping into a wall doesn't cost any time", (t) => {
  const { game, players, position } = startGame(t, 1);
  mock.timers.tick(countdownMs + 10);
  game.setInput(players[0].id, ["up"], "up");
  game.setInput(players[0].id, ["right"], "right");
  assert.deepEqual(position(0), [1, 2]);
});

test("spamming keys isn't faster than holding one", (t) => {
  const { game, players, tick, position } = startGame(t, 2);
  mock.timers.tick(countdownMs);
  game.setInput(players[0].id, ["right"], "right");
  for (let i = 0; i < 50; i++) {
    game.setInput(players[1].id, [], undefined);
    game.setInput(players[1].id, ["right"], "right");
  }
  assert.deepEqual(position(0), [1, 2]);
  assert.deepEqual(position(1), [1, 2]);
  tick();
  assert.deepEqual(position(0), [1, 3]);
  assert.deepEqual(position(1), [1, 3]);
});

test("a quick tap moves by exactly one cell", (t) => {
  const { game, players, tick, position } = startGame(t, 1);
  mock.timers.tick(countdownMs);
  game.setInput(players[0].id, ["right"], "right");
  game.setInput(players[0].id, []);
  tick(3);
  assert.deepEqual(position(0), [1, 2]);
});

test("walls block, and the next held direction is used instead", (t) => {
  const { game, players, tick, position } = startGame(t, 1);
  mock.timers.tick(countdownMs);
  game.setInput(players[0].id, ["up"], "up");
  tick(2);
  assert.deepEqual(position(0), [1, 1]);
  game.setInput(players[0].id, ["up", "right"], "up");
  assert.deepEqual(position(0), [1, 2]);
});

test("the game ends once everyone who's connected has finished", (t) => {
  const { game, players, tick } = startGame(t, 3);
  mock.timers.tick(countdownMs);
  game.setInput(players[0].id, ["right"]);
  mock.timers.tick(100);
  game.setInput(players[1].id, ["right"]);
  tick(3);
  const state = game.getState();
  assert.equal(state.phase, "running");
  assert.deepEqual(
    state.players.map((p) => p.finishMs),
    [340, 440, null],
  );
  game.disconnect(players[2].id);
  assert.equal(game.getState().phase, "finished");
});

test("a round ends when everyone leaves, and can't restart without players", (t) => {
  const { game, players } = startGame(t, 2);
  mock.timers.tick(countdownMs);
  for (const { id } of players) game.remove(id);
  assert.equal(game.getState().phase, "finished");
  game.start();
  assert.equal(game.getState().phase, "finished");

  const { id } = game.addMember("Late", false);
  game.connect(id, () => {});
  game.start();
  assert.equal(game.getState().phase, "countdown");
});

test("those who lost connection are dropped between rounds, after a while", (t) => {
  const { game, players } = startGame(t, 2);
  mock.timers.tick(countdownMs);
  game.disconnect(players[0].id);
  mock.timers.tick(absenceGraceMs);
  game.removeAbsent();
  assert.equal(game.getState().players.length, 2);
  game.returnToLobby();
  assert.equal(game.getState().players.length, 1);
});

test("pausing stops both movement and the clock", (t) => {
  const { game, players, tick, position } = startGame(t, 1);
  mock.timers.tick(countdownMs);
  game.setPaused(true);
  game.setInput(players[0].id, ["right"]);
  tick(5);
  assert.deepEqual(position(0), [1, 1]);
  assert.equal(game.getState().elapsedMs, 0);
  game.setPaused(false);
  assert.deepEqual(position(0), [1, 2]);
});

test("pausing doesn't shorten the wait for the next move", (t) => {
  const { game, players, position } = startGame(t, 1);
  mock.timers.tick(countdownMs);
  game.setInput(players[0].id, ["right"]);
  mock.timers.tick(100);
  game.setPaused(true);
  mock.timers.tick(5000);
  game.setPaused(false);
  mock.timers.tick(69);
  assert.deepEqual(position(0), [1, 2]);
  mock.timers.tick(1);
  assert.deepEqual(position(0), [1, 3]);
});

test("holding a key moves once per tick, even when timers are late", (t) => {
  const { game, players, tick } = startGame(t, 1);
  mock.timers.tick(countdownMs);
  game.setInput(players[0].id, ["right"]);
  mock.timers.tick(180); // 10 ms late
  tick(1);
  assert.equal(game.getState().players[0].finishMs, 340);
});

test("a watching host has no pawn, and names and colors are unique", (t) => {
  const { game } = startGame(t, 3);
  const { players } = game.getState();
  assert.deepEqual(
    players.map((p) => p.name),
    ["Ana", "Ana 2", "Ana 3"],
  );
  assert.equal(new Set(players.map((p) => p.color)).size, 3);
  game.returnToLobby();
  game.setHostPlays(true);
  assert.equal(game.getState().players.length, 4);
});

test("levels that can't be finished are rejected", () => {
  const check = (drawing: string) => {
    const level = createLevel(drawing);
    return findLevelProblem(level.saveFile, level);
  };
  assert.equal(check(corridor), null);
  assert.match(check("S#F") ?? "", /can't be reached/);
  assert.match(check("S..") ?? "", /no finish/);
  assert.match(check("..F") ?? "", /no start/);
});
