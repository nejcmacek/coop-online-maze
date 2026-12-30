import { type Cell, MazeGrid } from "./grid";

/** Builds a maze from a drawing: `#` wall, `S` start, `F` finish, rest is open. */
export function parseMaze(drawing: string) {
  const lines = drawing
    .trim()
    .split("\n")
    .map((line) => line.trim());
  const walls: Cell[] = [];
  let start: Cell | undefined;
  let finish: Cell | undefined;

  lines.forEach((line, row) => {
    [...line].forEach((char, col) => {
      if (char === "#") walls.push({ row, col });
      if (char === "S") start = { row, col };
      if (char === "F") finish = { row, col };
    });
  });

  const rows = lines.length;
  const cols = lines[0].length;
  return {
    rows,
    cols,
    walls,
    start,
    finish,
    grid: new MazeGrid(rows, cols, walls),
  };
}
