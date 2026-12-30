import { sortBy } from "lodash";
import type { MazeGrid } from "./grid";

/** In cells, with 0,0 being the top left corner of the grid. */
export interface Point {
  x: number;
  y: number;
}

/** Rays are also cast slightly past each corner, to find what's behind it. */
const cornerAngleOffset = 1e-5;
const epsilon = 1e-9;

/**
 * Distance from `from` to the first wall in the given direction. Two walls that
 * only touch by their corners let nothing through.
 */
export function castRay(grid: MazeGrid, from: Point, angle: number) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const stepCol = dx < 0 ? -1 : 1;
  const stepRow = dy < 0 ? -1 : 1;
  const deltaX = Math.abs(1 / dx);
  const deltaY = Math.abs(1 / dy);

  let col = Math.floor(from.x);
  let row = Math.floor(from.y);
  let nextX = (dx < 0 ? from.x - col : col + 1 - from.x) * deltaX;
  let nextY = (dy < 0 ? from.y - row : row + 1 - from.y) * deltaY;

  // everything outside the grid is a wall, so this always ends
  while (true) {
    const distance = Math.min(nextX, nextY);
    if (Math.abs(nextX - nextY) < epsilon) {
      const isSealed =
        grid.isWall(row, col + stepCol) && grid.isWall(row + stepRow, col);
      if (isSealed) return distance;
      col += stepCol;
      row += stepRow;
      nextX += deltaX;
      nextY += deltaY;
    } else if (nextX < nextY) {
      col += stepCol;
      nextX += deltaX;
    } else {
      row += stepRow;
      nextY += deltaY;
    }
    if (grid.isWall(row, col)) return distance;
  }
}

export function canSee(grid: MazeGrid, from: Point, to: Point) {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  if (distance < epsilon) return true;
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  return castRay(grid, from, angle) >= distance - epsilon;
}

/** Points where walls turn. The view can only change its shape at these. */
export function findWallCorners(grid: MazeGrid) {
  const corners: Point[] = [];

  for (let y = 0; y <= grid.rows; y++) {
    for (let x = 0; x <= grid.cols; x++) {
      const topLeft = grid.isWall(y - 1, x - 1);
      const topRight = grid.isWall(y - 1, x);
      const bottomLeft = grid.isWall(y, x - 1);
      const bottomRight = grid.isWall(y, x);
      const isFlat =
        (topLeft === topRight && bottomLeft === bottomRight) ||
        (topLeft === bottomLeft && topRight === bottomRight);
      if (!isFlat) corners.push({ x, y });
    }
  }

  return corners;
}

/** Outline of everything that's visible from a point, up to the faces of walls. */
export function computeVisibleArea(
  grid: MazeGrid,
  corners: Point[],
  from: Point,
): Point[] {
  const hits: { angle: number; point: Point }[] = [];

  const addHit = (angle: number) => {
    const distance = castRay(grid, from, angle);
    const x = from.x + Math.cos(angle) * distance;
    const y = from.y + Math.sin(angle) * distance;
    hits.push({ angle, point: { x, y } });
  };

  for (const corner of corners) {
    const angle = Math.atan2(corner.y - from.y, corner.x - from.x);
    const distance = Math.hypot(corner.x - from.x, corner.y - from.y);
    // approximate, since the ray may slip past either side of the corner
    if (castRay(grid, from, angle) < distance - 1e-4) continue;
    addHit(angle - cornerAngleOffset);
    hits.push({ angle, point: corner });
    addHit(angle + cornerAngleOffset);
  }

  return sortBy(hits, ({ angle }) => angle).map(({ point }) => point);
}
