import assert from "node:assert/strict";
import { test } from "node:test";
import { getGamepadDirections } from "./getGamepadDirections";

function createGamepad(
  pressed: number[],
  axes: number[] = [0, 0, 0, 0],
  mapping: GamepadMappingType = "standard",
) {
  const buttons = Array.from({ length: 17 }, (_, i) => {
    const isPressed = pressed.includes(i);
    return { pressed: isPressed, touched: isPressed, value: Number(isPressed) };
  });
  return { buttons, axes, mapping };
}

test("the last pressed D-pad button comes first", () => {
  assert.deepEqual(getGamepadDirections(createGamepad([12]), []), ["up"]);
  const both = createGamepad([12, 15]);
  assert.deepEqual(getGamepadDirections(both, ["up"]), ["right", "up"]);
  assert.deepEqual(getGamepadDirections(both, ["right", "up"]), [
    "right",
    "up",
  ]);
  assert.deepEqual(getGamepadDirections(createGamepad([12]), ["right", "up"]), [
    "up",
  ]);
});

test("either stick moves, unless it's close to the middle", () => {
  const move = (...axes: number[]) =>
    getGamepadDirections(createGamepad([], axes), []);
  assert.deepEqual(move(0.2, -0.3, 0, 0), []);
  assert.deepEqual(move(0, -1, 0, 0), ["up"]);
  assert.deepEqual(move(0.8, 0.6, 0, 0), ["right", "down"]);
  assert.deepEqual(move(0, 0, -1, 0), ["left"]);
});

test("only the left stick is used on controllers with an unknown layout", () => {
  const move = (...axes: number[]) =>
    getGamepadDirections(createGamepad([12], axes, ""), []);
  assert.deepEqual(move(0, 0, -1, -1), []);
  assert.deepEqual(move(1, 0, -1, -1), ["right"]);
});
