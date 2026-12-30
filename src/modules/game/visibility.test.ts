import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMaze } from "./testUtils";
import {
  canSee,
  computeVisibleArea,
  findWallCorners,
  type Point,
} from "./visibility";

function look(drawing: string, offset: Point = { x: 0, y: 0 }) {
  const { grid, start } = parseMaze(drawing);
  if (!start) throw new Error("No start");
  const from = { x: start.col + 0.5 + offset.x, y: start.row + 0.5 + offset.y };
  const area = computeVisibleArea(grid, findWallCorners(grid), from);
  return {
    area,
    size: getArea(area),
    sees: (x: number, y: number) => canSee(grid, from, { x, y }),
  };
}

function getArea(points: Point[]) {
  const sum = points.reduce((total, a, i) => {
    const b = points[(i + 1) % points.length];
    return total + a.x * b.y - b.x * a.y;
  }, 0);
  return sum / 2;
}

const assertClose = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 0.01, `${actual} ≈ ${expected}`);

test("an empty room is visible whole, from any point in it", () => {
  const room = `
    #####
    #...#
    #.S.#
    #...#
    #####`;
  assertClose(look(room).size, 9);
  assertClose(look(room, { x: 0.37, y: -0.81 }).size, 9);
});

test("a pillar casts a shadow that ends exactly at its corners", () => {
  const { size, sees } = look(`
    #####
    #...#
    #.#.#
    #.S.#
    #####`);
  // the shadow's edges go at 45°: half a cell is hidden on each side of the
  // pillar, and then the whole row behind it
  assertClose(size, 8 - 2 * 0.5 - 3);
  assert.ok(sees(1.5, 2.6));
  assert.ok(!sees(1.5, 2.4));
  assert.ok(!sees(2.5, 1.5));
});

test("a side corridor reveals gradually", () => {
  const drawing = `
    #######
    #S....#
    ####.##
    ####.##
    ####.##
    #######`;
  const far = look(drawing).size;
  const nearer = look(drawing, { x: 2, y: 0 }).size;
  const inFront = look(drawing, { x: 3, y: 0 }).size;
  assert.ok(far > 5 && far < 5.2, String(far));
  assert.ok(nearer > far && nearer < inFront);
  assertClose(inFront, 8);
});

test("walls touching by corners let nothing through", () => {
  const drawing = `
    S#.
    #..
    ...`;
  assertClose(look(drawing).size, 1);
  assertClose(look(drawing, { x: 0.2, y: 0.1 }).size, 1);
  assert.ok(!look(drawing).sees(1.5, 1.5));
});
