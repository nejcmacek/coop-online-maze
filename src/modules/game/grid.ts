import type { SaveFileType } from "../save-files/schemas/latest";
import type { CellV1 } from "../save-files/schemas/v1.0";

export type Cell = CellV1;

export type Direction = "up" | "down" | "left" | "right";

export const directionDeltas: Record<Direction, Cell> = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

/** Largest number of rows or columns a playable maze can have. */
export const maxGridDimension = 300;

/** The walkable layout of a level. Everything outside the grid counts as a wall. */
export class MazeGrid {
  private readonly walls: Uint8Array;

  constructor(
    public readonly rows: number,
    public readonly cols: number,
    walls: Iterable<Cell>,
  ) {
    this.walls = new Uint8Array(rows * cols);
    for (const { row, col } of walls) {
      if (this.isInside(row, col)) this.walls[row * cols + col] = 1;
    }
  }

  isInside(row: number, col: number) {
    return row >= 0 && col >= 0 && row < this.rows && col < this.cols;
  }

  isWall(row: number, col: number) {
    return !this.isInside(row, col) || this.walls[row * this.cols + col] === 1;
  }

  isOpen(row: number, col: number) {
    return !this.isWall(row, col);
  }
}

/** Counts the cells that fit fully inside the image, same as the level editor does. */
export function getGridDimensions(
  grid: SaveFileType["grid"],
  image: { width: number; height: number },
) {
  return {
    rows: Math.max(0, Math.floor((image.height - grid.offsetY) / grid.size)),
    cols: Math.max(0, Math.floor((image.width - grid.offsetX) / grid.size)),
  };
}

/** Number of steps on the shortest path, or `null` if there is none. */
export function getShortestPathLength(grid: MazeGrid, from: Cell, to: Cell) {
  if (grid.isWall(from.row, from.col) || grid.isWall(to.row, to.col)) {
    return null;
  }

  const distances = new Int32Array(grid.rows * grid.cols).fill(-1);
  const queue: Cell[] = [from];
  distances[from.row * grid.cols + from.col] = 0;

  for (let i = 0; i < queue.length; i++) {
    const { row, col } = queue[i];
    const distance = distances[row * grid.cols + col];
    if (row === to.row && col === to.col) return distance;

    for (const delta of Object.values(directionDeltas)) {
      const next = { row: row + delta.row, col: col + delta.col };
      if (grid.isWall(next.row, next.col)) continue;
      const index = next.row * grid.cols + next.col;
      if (distances[index] !== -1) continue;
      distances[index] = distance + 1;
      queue.push(next);
    }
  }

  return null;
}

export type LevelProblem = string;

/** Explains why a level can't be played, or returns `null` if it can. */
export function findLevelProblem(
  saveFile: SaveFileType,
  dimensions: { rows: number; cols: number },
): LevelProblem | null {
  const { rows, cols } = dimensions;
  const { start, finish, walls } = saveFile.map;
  if (!start) return "This level has no start cell.";
  if (!finish) return "This level has no finish cell.";
  if (rows > maxGridDimension || cols > maxGridDimension) {
    return `This level is too big, the limit is ${maxGridDimension} × ${maxGridDimension} cells.`;
  }

  const grid = new MazeGrid(rows, cols, walls);
  if (getShortestPathLength(grid, start, finish) === null) {
    return "The finish can't be reached from the start.";
  }

  return null;
}
