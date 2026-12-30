import assert from "node:assert/strict";
import { test } from "node:test";
import { getJoystickDirections } from "./getJoystickDirections";

test("a drag holds one direction, or two when diagonal", () => {
  assert.deepEqual(getJoystickDirections(5, -5), []);
  assert.deepEqual(getJoystickDirections(0, -40), ["up"]);
  assert.deepEqual(getJoystickDirections(-40, 5), ["left"]);
  assert.deepEqual(getJoystickDirections(40, 25), ["right", "down"]);
  assert.deepEqual(getJoystickDirections(-25, 40), ["down", "left"]);
});
