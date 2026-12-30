import assert from "node:assert/strict";
import { test } from "node:test";
import type { PlayerView } from "./protocol";
import { formatRank, formatTime, rankPlayers } from "./ranking";

const player = (id: string, finishMs: number | null) =>
  ({ id, finishMs }) as PlayerView;

test("players who finish at the same moment share a rank", () => {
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
  assert.equal(formatTime(0), "0:00.0");
  assert.equal(formatTime(68_000), "1:08.0");
});
