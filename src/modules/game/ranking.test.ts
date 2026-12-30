import assert from "node:assert/strict";
import { test } from "node:test";
import type { PlayerView } from "./protocol";
import { formatRank, formatTicks, rankPlayers } from "./ranking";

const player = (id: string, finishTick: number | null) =>
  ({ id, finishTick }) as PlayerView;

test("players who finish on the same tick share a rank", () => {
  const ranked = rankPlayers([
    player("a", null),
    player("b", 20),
    player("c", 10),
    player("d", 10),
  ]);
  assert.deepEqual(
    ranked.map((r) => [r.player.id, r.rank]),
    [
      ["c", 1],
      ["d", 1],
      ["b", 3],
      ["a", null],
    ],
  );
});

test("formats ranks and times", () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 21, 113].map(formatRank), [
    "1st",
    "2nd",
    "3rd",
    "4th",
    "11th",
    "12th",
    "21st",
    "113th",
  ]);
  assert.equal(formatTicks(0, 170), "0:00.0");
  assert.equal(formatTicks(400, 170), "1:08.0");
});
