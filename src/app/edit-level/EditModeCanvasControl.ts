import { CanvasControl } from "./CanvasControl";
import type { Cell } from "./types";

export class EditModeCanvasControl extends CanvasControl {
  private readonly walls = new Set<string>();
  private startCell: Cell | null = null;
  private finishCell: Cell | null = null;

  constructor(
    public readonly image: HTMLImageElement,
    public readonly container: HTMLElement
  ) {
    super(image, container);
  }

  setWall(row: number, col: number, hasWall: boolean) {
    const key = serializeWallKey(row, col);
    if (!this.isCellFullyVisible(row, col)) return;
    if (hasWall) {
      if (this.isStartCell(row, col) || this.isFinishCell(row, col)) return;
      this.walls.add(key);
    } else {
      this.walls.delete(key);
    }
    this.scheduleRerender();
  }

  hasWall(row: number, col: number) {
    const key = serializeWallKey(row, col);
    return this.walls.has(key);
  }

  *getAllWalls() {
    for (const key of this.walls) {
      yield parseWallKey(key);
    }
  }

  clearAllWalls() {
    this.walls.clear();
    this.scheduleRerender();
  }

  setStartCell(row: number, col: number) {
    if (!this.isCellFullyVisible(row, col)) return;
    if (this.isFinishCell(row, col)) {
      this.finishCell = null;
    }
    this.startCell = { row, col };
    this.setWall(row, col, false);
    this.scheduleRerender();
  }

  getStartCell() {
    return this.startCell;
  }

  hasStartCell() {
    return this.startCell !== null;
  }

  setFinishCell(row: number, col: number) {
    if (!this.isCellFullyVisible(row, col)) return;
    if (this.isStartCell(row, col)) {
      this.startCell = null;
    }
    this.finishCell = { row, col };
    this.setWall(row, col, false);
    this.scheduleRerender();
  }

  getFinishCell() {
    return this.finishCell;
  }

  hasFinishCell() {
    return this.finishCell !== null;
  }

  private isStartCell(row: number, col: number) {
    return this.startCell?.row === row && this.startCell?.col === col;
  }

  private isFinishCell(row: number, col: number) {
    return this.finishCell?.row === row && this.finishCell?.col === col;
  }

  getCellContent(row: number, col: number) {
    if (this.isStartCell(row, col)) return "start";
    if (this.isFinishCell(row, col)) return "finish";
    if (this.hasWall(row, col)) return "wall";
    return "empty";
  }

  renderAdditionalContent() {
    super.renderAdditionalContent();

    // sizes in world units; scale naturally with zoom
    const stripeWidth = Math.max(4, this.gridSize * 0.18);

    // 1) walls: 45° stripes alternating transparent white/black
    const wallColors = ["rgba(255,255,255,0.25)", "rgba(0,0,0,0.25)"];
    for (const { row, col } of this.getAllWalls()) {
      const { x, y, size } = this.getRenderCellBoundingBox(row, col);
      this.drawStripedCell(x, y, size, 45, wallColors, stripeWidth);
    }

    // 2) overflowing cells: same as walls
    for (const cell of this.getOverflowCells()) {
      const { x, y, size } = this.getRenderCellBoundingBox(cell.row, cell.col);
      this.drawStripedCell(x, y, size, 45, wallColors, stripeWidth);
    }

    // 3) start: -45° stripes, orange hue, with transparent gaps + label
    if (this.startCell) {
      const { row, col } = this.startCell;
      const { x, y, size } = this.getRenderCellBoundingBox(row, col);
      this.drawStripedCell(
        x,
        y,
        size,
        -45,
        ["rgba(255,140,0,0.35)"],
        stripeWidth
      );
      this.drawLabelInCell("START", x, y, size, "rgba(255,140,0,0.95)");
    }

    // 4) finish: -45° stripes, cyan/blue hue, with transparent gaps + label
    if (this.finishCell) {
      const { row, col } = this.finishCell;
      const { x, y, size } = this.getRenderCellBoundingBox(row, col);
      this.drawStripedCell(
        x,
        y,
        size,
        -45,
        ["rgba(0,180,255,0.35)"],
        stripeWidth
      );
      this.drawLabelInCell("FINISH", x, y, size, "rgba(0,180,255,0.95)");
    }
  }

  // Draw diagonal stripes inside a cell.
  // If colors.length === 1, draw colored stripes with transparent gaps.
  // If colors.length >= 2, draw adjacent stripes cycling through colors (e.g., white/black).
  private drawStripedCell(
    x: number,
    y: number,
    size: number,
    angleDeg: number,
    colors: readonly string[],
    stripeWidth: number
  ) {
    const ctx = this.ctx;
    const angle = (angleDeg * Math.PI) / 180;
    const halfDiag = (Math.SQRT2 * size) / 2;

    ctx.save();
    // clip to the cell bounds
    ctx.beginPath();
    ctx.rect(x, y, size, size);
    ctx.clip();

    // rotate stripes around cell center
    ctx.translate(x + size / 2, y + size / 2);
    ctx.rotate(angle);

    // draw vertical bands in rotated space
    const step = stripeWidth * (colors.length === 1 ? 2 : colors.length);
    for (let offset = -halfDiag; offset <= halfDiag + step; offset += step) {
      if (colors.length === 1) {
        ctx.fillStyle = colors[0]!;
        ctx.fillRect(offset, -halfDiag, stripeWidth, 2 * halfDiag);
      } else {
        for (let i = 0; i < colors.length; i++) {
          ctx.fillStyle = colors[i]!;
          ctx.fillRect(
            offset + i * stripeWidth,
            -halfDiag,
            stripeWidth,
            2 * halfDiag
          );
        }
      }
    }

    ctx.restore();
  }

  // Centered label inside a cell with an outline for readability.
  private drawLabelInCell(
    text: string,
    x: number,
    y: number,
    size: number,
    color: string
  ) {
    const ctx = this.ctx;
    ctx.save();

    ctx.translate(x + size / 2, y + size / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `bold ${Math.floor(
      size * 0.35
    )}px system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;

    // outline scales to keep roughly 1–2 device pixels
    ctx.lineWidth = Math.max(1, 2 / this.zoomLevel);
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    ctx.fillStyle = color;

    ctx.strokeText(text, 0, 0);
    ctx.fillText(text, 0, 0);

    ctx.restore();
  }

  protected onGridUpdated(): void {
    this.removeInvalidCells();
    super.onGridUpdated();
  }

  /**
   * Some cells may be outside of bounds. Those are removed.
   */
  removeInvalidCells() {
    const walls = [...this.walls];
    for (const key of walls) {
      const { row, col } = parseWallKey(key);
      if (!this.isCellFullyVisible(row, col)) {
        this.walls.delete(key);
      }
    }
    if (this.startCell) {
      const { row, col } = this.startCell;
      if (!this.isCellFullyVisible(row, col)) {
        this.startCell = null;
      }
    }
    if (this.finishCell) {
      const { row, col } = this.finishCell;
      if (!this.isCellFullyVisible(row, col)) {
        this.finishCell = null;
      }
    }
    this.scheduleRerender();
  }

  *getOverflowCells() {
    for (
      let row = -1;
      row < Math.ceil(this.image.height / this.gridSize);
      row++
    ) {
      for (
        let col = -1;
        col < Math.ceil(this.image.width / this.gridSize);
        col++
      ) {
        if (!this.isCellFullyVisible(row, col)) {
          yield { row, col };
        }
      }
    }
  }
}

function serializeWallKey(row: number, col: number) {
  return `${row.toFixed(0)},${col.toFixed(0)}`;
}

function parseWallKey(key: string): Cell {
  const [rowStr, colStr] = key.split(",");
  return { row: parseInt(rowStr, 10), col: parseInt(colStr, 10) };
}
