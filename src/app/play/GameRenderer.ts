import { clamp, groupBy, isEqual, sortBy } from "lodash";
import { type Cell, MazeGrid } from "@/modules/game/grid";
import type {
  GameLevel,
  PawnPosition,
  PlayerView,
} from "@/modules/game/protocol";
import {
  canSee,
  computeVisibleArea,
  findWallCorners,
  type Point,
} from "@/modules/game/visibility";

const fogFill = "rgb(10 10 14)";
/** How far into walls one can see, in cells. */
const wallDepth = 1 / 3;
/** Deeper than one can see, so that the fog softens its outer side. */
const mapEdgeDepth = 0.5;
/** Softness of the fog's edge, in cells. */
const fogBlur = 0.09;
/** The fog is blurry anyway, so it's drawn smaller to save work. */
const fogResolution = 0.5;
/** With a limited view range, how much of it is spent on getting darker, in cells. */
const rangeFalloff = 1.5;
const exploredBrightness = 0.3;
const exploredPxPerCell = 8;
/** Room around the grid for the marks at the map's edge, in cells. */
const exploredMargin = 1;
const pawnFadeMs = 160;

const maxFollowedCellPx = 64;
/** Small screens zoom out, to still show about this many cells. */
const minFollowedCells = 9;
const minZoom = 0.4;
const maxZoom = 4;

export interface GameView {
  selfId: string;
  /** With fog, the camera follows the person's own pawn. Without it, the whole maze is shown. */
  hasFog: boolean;
  shouldRememberExplored: boolean;
  /** How far one can see, in cells. */
  viewRange: number | null;
  tickMs: number;
}

interface Placement {
  x: number;
  y: number;
  radius: number;
}

interface Pawn {
  player: PlayerView;
  cell: Cell;
  /** Pawns are animated between these two, all positions are in cells. */
  from: Placement;
  to: Placement;
  current: Placement;
  movedAt: number;
  opacity: number;
  isAlone: boolean;
}

/**
 * Draws a running game. World units are cells, with 0,0 being the top left
 * corner of the grid.
 */
export class GameRenderer {
  private readonly canvas = document.createElement("canvas");
  private readonly ctx: CanvasRenderingContext2D;
  /** What's in view right now, as opaque pixels with sharp edges. */
  private readonly lightCtx = createLayer();
  /** Everything that was in view so far, in cells rather than on screen. */
  private readonly exploredCtx = createLayer();
  private readonly fogCtx = createLayer();
  private readonly grid: MazeGrid;
  private readonly corners: Point[];
  private readonly floor: Path2D;
  private readonly mapEdge: MapEdge;
  private readonly resizeObserver: ResizeObserver;

  private image: HTMLImageElement | null = null;
  private pawns = new Map<string, Pawn>();
  private view: GameView = {
    selfId: "",
    hasFog: true,
    shouldRememberExplored: false,
    viewRange: null,
    tickMs: 170,
  };
  /** Where the person sees from: moves with their pawn, but only between cell centers. */
  private eye: {
    from: Point;
    to: Point;
    current: Point;
    movedAt: number;
  } | null = null;
  private visibleArea: Point[] = [];
  private visibleFrom: Point | null = null;
  private fogOpacity: number | null = null;
  private camera: { x: number; y: number; scale: number } | null = null;
  private zoom = 1;
  private pan = { x: 0, y: 0 };
  private width = 0;
  private height = 0;
  private lastFrameAt = 0;
  private frameId = 0;

  constructor(
    private readonly container: HTMLElement,
    private readonly level: GameLevel,
  ) {
    this.ctx = getContext(this.canvas);
    this.grid = new MazeGrid(level.rows, level.cols, level.saveFile.map.walls);

    this.corners = findWallCorners(this.grid);
    this.floor = createFloorPath(this.grid);
    this.mapEdge = createMapEdge(this.grid);
    this.exploredCtx.canvas.width =
      (level.cols + exploredMargin * 2) * exploredPxPerCell;
    this.exploredCtx.canvas.height =
      (level.rows + exploredMargin * 2) * exploredPxPerCell;

    this.canvas.className = "absolute inset-0 w-full h-full";
    container.prepend(this.canvas);
    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
      this.draw(performance.now());
    });
    this.resizeObserver.observe(container);
    this.resize();
    this.frameId = requestAnimationFrame(this.handleFrame);
  }

  dispose() {
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    this.canvas.remove();
  }

  // --- input ---

  setImage(image: HTMLImageElement | null) {
    this.image = image;
  }

  setView(view: GameView) {
    if (view.hasFog !== this.view.hasFog) {
      this.zoom = 1;
      this.pan = { x: 0, y: 0 };
    }
    this.view = view;
  }

  setPlayers(players: PlayerView[]) {
    const previous = this.pawns;
    this.pawns = new Map(
      players.map((player) => {
        const { row, col } = player;
        const pawn = previous.get(player.id) ?? createPawn(player);
        return [player.id, { ...pawn, player, cell: { row, col } }];
      }),
    );
    this.arrangePawns();
  }

  movePawns(positions: PawnPosition[]) {
    for (const [id, row, col] of positions) {
      const pawn = this.pawns.get(id);
      if (pawn) pawn.cell = { row, col };
    }
    this.arrangePawns();
  }

  forgetExplored() {
    const { canvas } = this.exploredCtx;
    this.exploredCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.exploredCtx.clearRect(0, 0, canvas.width, canvas.height);
  }

  zoomBy(factor: number) {
    this.zoom = clamp(this.zoom * factor, minZoom, maxZoom);
  }

  /** Moves the view by screen pixels. Does nothing while following the pawn. */
  panBy(dx: number, dy: number) {
    if (this.view.hasFog || !this.camera) return;
    const { rows, cols } = this.level;
    this.pan.x = clamp(
      this.pan.x - dx / this.camera.scale,
      -cols / 2,
      cols / 2,
    );
    this.pan.y = clamp(
      this.pan.y - dy / this.camera.scale,
      -rows / 2,
      rows / 2,
    );
    // stay under the pointer rather than easing towards it
    this.camera.x -= dx / this.camera.scale;
    this.camera.y -= dy / this.camera.scale;
  }

  // --- pawns ---

  /** Splits each cell among the pawns on it, and starts animating those that moved. */
  private arrangePawns() {
    const now = performance.now();
    const cells = groupBy(
      [...this.pawns.values()],
      ({ cell }) => `${cell.row},${cell.col}`,
    );

    for (const pawnsInCell of Object.values(cells)) {
      const placements = getPlacements(pawnsInCell.length);
      sortBy(pawnsInCell, ({ player }) => player.id).forEach((pawn, i) => {
        const { x, y, radius } = placements[i];
        const to = { x: pawn.cell.col + x, y: pawn.cell.row + y, radius };
        pawn.isAlone = pawnsInCell.length === 1;
        const isSame =
          to.x === pawn.to.x && to.y === pawn.to.y && radius === pawn.to.radius;
        if (isSame) return;

        const distance = Math.hypot(to.x - pawn.to.x, to.y - pawn.to.y);
        const hasTeleported = distance > 2;
        pawn.from = hasTeleported ? to : pawn.current;
        pawn.current = pawn.from;
        pawn.to = to;
        pawn.movedAt = now;
      });
    }

    this.moveEye(now);
  }

  private updatePawns(now: number, elapsedMs: number) {
    for (const pawn of this.pawns.values()) {
      // constant speed over exactly one tick, so steps join into smooth motion
      const progress = clamp((now - pawn.movedAt) / this.view.tickMs, 0, 1);
      pawn.current = {
        x: lerp(pawn.from.x, pawn.to.x, progress),
        y: lerp(pawn.from.y, pawn.to.y, progress),
        radius: lerp(pawn.from.radius, pawn.to.radius, progress),
      };
      const step = elapsedMs / pawnFadeMs;
      pawn.opacity = this.isPawnVisible(pawn)
        ? Math.min(1, pawn.opacity + step)
        : Math.max(0, pawn.opacity - step);
    }
  }

  private isPawnVisible({ player, current }: Pawn) {
    if (!this.view.hasFog || player.id === this.view.selfId) return true;
    if (!this.eye) return false;
    const eye = this.eye.current;
    const { x, y, radius } = current;
    const { viewRange } = this.view;
    const distance = Math.hypot(x - eye.x, y - eye.y);
    if (viewRange !== null && distance > viewRange) return false;
    // any side of the pawn sticking out is enough, the fog covers the rest
    return [
      { x, y },
      { x: x - radius, y },
      { x: x + radius, y },
      { x, y: y - radius },
      { x, y: y + radius },
    ].some((point) => canSee(this.grid, eye, point));
  }

  // --- line of sight ---

  private moveEye(now: number) {
    const self = this.pawns.get(this.view.selfId);
    if (!self) {
      this.eye = null;
      return;
    }

    const to = { x: self.cell.col + 0.5, y: self.cell.row + 0.5 };
    if (!this.eye) {
      this.eye = { from: to, to, current: to, movedAt: now };
      return;
    }
    const previous = this.eye;
    if (previous.to.x === to.x && previous.to.y === to.y) return;
    const hasTeleported =
      Math.hypot(to.x - previous.to.x, to.y - previous.to.y) > 2;
    const from = hasTeleported ? to : previous.current;
    this.eye = { from, to, current: from, movedAt: now };
  }

  private updateEye(now: number) {
    if (!this.eye) return;
    const { from, to, movedAt } = this.eye;
    const progress = clamp((now - movedAt) / this.view.tickMs, 0, 1);
    const current = {
      x: lerp(from.x, to.x, progress),
      y: lerp(from.y, to.y, progress),
    };
    // a turn after a late tick may cut a corner, where nothing would be visible
    const isInWall = this.grid.isWall(
      Math.floor(current.y),
      Math.floor(current.x),
    );
    this.eye.current = isInWall ? to : current;

    if (!this.view.hasFog || isEqual(this.visibleFrom, this.eye.current))
      return;
    this.visibleFrom = this.eye.current;
    this.visibleArea = computeVisibleArea(
      this.grid,
      this.corners,
      this.eye.current,
    );
  }

  private updateFogOpacity(elapsedMs: number) {
    const target = this.view.hasFog ? 1 : 0;
    this.fogOpacity ??= target;
    this.fogOpacity = moveTowards(this.fogOpacity, target, elapsedMs / 800);
  }

  // --- camera ---

  private resize() {
    const { clientWidth, clientHeight } = this.container;
    const ratio = window.devicePixelRatio;
    this.width = clientWidth;
    this.height = clientHeight;
    this.canvas.width = Math.round(clientWidth * ratio);
    this.canvas.height = Math.round(clientHeight * ratio);
    for (const { canvas } of [this.lightCtx, this.fogCtx]) {
      canvas.width = Math.max(1, Math.round(clientWidth * fogResolution));
      canvas.height = Math.max(1, Math.round(clientHeight * fogResolution));
    }
  }

  private getTargetCamera() {
    const { rows, cols } = this.level;
    if (this.view.hasFog && this.eye) {
      const cellPx = Math.min(
        maxFollowedCellPx,
        Math.min(this.width, this.height) / minFollowedCells,
      );
      return { ...this.eye.current, scale: cellPx * this.zoom };
    }
    const fit = Math.min(this.width / cols, this.height / rows) * 0.94;
    return {
      x: cols / 2 + this.pan.x,
      y: rows / 2 + this.pan.y,
      scale: fit * this.zoom,
    };
  }

  private updateCamera(elapsedMs: number) {
    const target = this.getTargetCamera();
    if (!this.camera) {
      this.camera = target;
      return;
    }
    const isSwitching = this.fogOpacity !== 0 && this.fogOpacity !== 1;
    const amount = 1 - Math.exp(-elapsedMs / (isSwitching ? 220 : 90));
    this.camera = {
      x: lerp(this.camera.x, target.x, amount),
      y: lerp(this.camera.y, target.y, amount),
      scale: lerp(this.camera.scale, target.scale, amount),
    };
  }

  // --- drawing ---

  private readonly handleFrame = (now: number) => {
    this.frameId = requestAnimationFrame(this.handleFrame);
    this.draw(now);
  };

  private draw(now: number) {
    const elapsedMs = clamp(now - this.lastFrameAt, 0, 100);
    this.lastFrameAt = now;
    this.updateEye(now);
    this.updatePawns(now, elapsedMs);
    this.updateFogOpacity(elapsedMs);
    this.updateCamera(elapsedMs);
    if (!this.camera) return;

    const { ctx } = this;
    const { scale } = this.camera;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = fogFill;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.applyCamera(ctx, window.devicePixelRatio);

    this.drawMaze();
    this.drawMapEdge();
    this.drawGoals(now);

    // finished and own pawns go on top
    const pawns = sortBy(
      [...this.pawns.values()],
      ({ player }) => player.id === this.view.selfId,
    );
    for (const pawn of pawns) this.drawPawn(pawn, now);
    this.drawFog();
    for (const pawn of pawns) this.drawName(pawn, scale);
  }

  /** Makes a layer's units cells, as seen by the camera. */
  private applyCamera(ctx: CanvasRenderingContext2D, pxRatio: number) {
    if (!this.camera) return;
    const { x, y, scale } = this.camera;
    const factor = scale * pxRatio;
    ctx.setTransform(
      factor,
      0,
      0,
      factor,
      (this.width / 2) * pxRatio - x * factor,
      (this.height / 2) * pxRatio - y * factor,
    );
  }

  private drawMaze() {
    const { ctx } = this;
    const { grid, map } = this.level.saveFile;

    if (this.image) {
      ctx.drawImage(
        this.image,
        -grid.offsetX / grid.size,
        -grid.offsetY / grid.size,
        this.image.width / grid.size,
        this.image.height / grid.size,
      );
      return;
    }

    // the image is missing or still loading, the maze is playable without it
    ctx.fillStyle = "#57534e";
    ctx.fillRect(0, 0, this.level.cols, this.level.rows);
    ctx.fillStyle = "#1c1917";
    for (const { row, col } of map.walls) {
      ctx.fillRect(col, row, 1.01, 1.01);
    }
  }

  /** Shows that the map ends there, wherever one can walk up to its edge. */
  private drawMapEdge() {
    const { ctx } = this;
    const { rows, cols } = this.level;
    const { area, stripes, line } = this.mapEdge;

    // the image may stick out of the grid by a part of a cell
    ctx.save();
    ctx.globalAlpha = this.fogOpacity ?? 0;
    ctx.fillStyle = fogFill;
    ctx.beginPath();
    ctx.rect(-2, -2, cols + 4, rows + 4);
    ctx.rect(0, 0, cols, rows);
    ctx.fill("evenodd");
    ctx.restore();

    ctx.save();
    ctx.clip(area);
    ctx.fillStyle = "#1c1917";
    ctx.fill(area);
    ctx.strokeStyle = "#57534e";
    ctx.lineWidth = 0.1;
    ctx.stroke(stripes);
    ctx.strokeStyle = "#a8a29e";
    ctx.lineWidth = 0.12; // half of it is clipped
    ctx.lineCap = "square";
    ctx.stroke(line);
    ctx.restore();
  }

  private drawGoals(now: number) {
    const { ctx } = this;
    const { start, finish } = this.level.saveFile.map;

    if (start) {
      ctx.strokeStyle = "rgba(255, 140, 0, 0.8)";
      ctx.lineWidth = 0.06;
      ctx.setLineDash([0.16, 0.1]);
      ctx.beginPath();
      ctx.roundRect(start.col + 0.08, start.row + 0.08, 0.84, 0.84, 0.15);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (finish) {
      const { row, col } = finish;
      const pulse = (now % 1600) / 1600;
      const size = 0.84 / 4;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(col + 0.08, row + 0.08, 0.84, 0.84, 0.15);
      ctx.clip();
      for (let i = 0; i < 16; i++) {
        const isLight = (Math.floor(i / 4) + i) % 2 === 0;
        ctx.fillStyle = isLight
          ? "rgb(255 255 255 / 0.85)"
          : "rgb(0 0 0 / 0.7)";
        ctx.fillRect(
          col + 0.08 + (i % 4) * size,
          row + 0.08 + Math.floor(i / 4) * size,
          size,
          size,
        );
      }
      ctx.restore();

      ctx.strokeStyle = `rgba(0, 200, 255, ${1 - pulse})`;
      ctx.lineWidth = 0.08;
      ctx.beginPath();
      ctx.arc(col + 0.5, row + 0.5, 0.5 + pulse * 0.6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawPawn({ player, current, opacity }: Pawn, now: number) {
    if (opacity === 0) return;
    const { ctx } = this;
    const { x, y, radius } = current;
    const isSelf = player.id === this.view.selfId;

    ctx.save();
    ctx.globalAlpha = opacity * (player.isConnected ? 1 : 0.4);

    if (isSelf) {
      const glow = 0.5 + 0.5 * Math.sin(now / 350);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.15 + 0.2 * glow})`;
      fillCircle(ctx, x, y, radius * 1.35);
    }

    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    fillCircle(ctx, x, y + radius * 0.18, radius * 1.06);
    ctx.fillStyle = isSelf ? "#ffffff" : "rgba(0, 0, 0, 0.85)";
    fillCircle(ctx, x, y, radius);
    ctx.fillStyle = player.color;
    fillCircle(ctx, x, y, radius * 0.86);

    drawText(ctx, getInitial(player.name), x, y, radius * 1.1, "#0c0a09");
    ctx.restore();
  }

  private drawName({ player, current, opacity, isAlone }: Pawn, scale: number) {
    // there's no room for names when a cell is shared, or when zoomed out
    if (!isAlone || opacity === 0 || scale < 30) return;
    if (player.id === this.view.selfId) return;
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
    const y = current.y - current.radius - 0.16;
    drawText(ctx, player.name, current.x, y, 13 / scale, "#ffffff", 3 / scale);
    ctx.restore();
  }

  /** Draws the area in line of sight, together with the strips of walls around it. */
  private drawLight() {
    const ctx = this.lightCtx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    this.applyCamera(ctx, fogResolution);

    ctx.beginPath();
    for (const { x, y } of this.visibleArea) ctx.lineTo(x, y);
    ctx.closePath();

    // The outline reaches into the walls, square at their corners, but not further
    // at the tips of narrow gaps. On the floor it would widen the view, so there
    // it's erased again.
    ctx.lineWidth = wallDepth * 2;
    ctx.lineJoin = "miter";
    ctx.miterLimit = 1.5;
    ctx.stroke();
    ctx.globalCompositeOperation = "destination-out";
    ctx.fill(this.floor);
    ctx.globalCompositeOperation = "source-over";
    ctx.fill();

    const { viewRange } = this.view;
    if (viewRange === null || !this.eye) return;
    const { x, y } = this.eye.current;
    ctx.globalCompositeOperation = "destination-in";
    ctx.beginPath();
    ctx.arc(x, y, viewRange, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  /** Makes the light fade out towards the end of the view range. */
  private dimLight() {
    const { viewRange } = this.view;
    if (viewRange === null || !this.eye) return;
    const ctx = this.lightCtx;
    const { x, y } = this.eye.current;
    const gradient = ctx.createRadialGradient(
      x,
      y,
      viewRange - rangeFalloff,
      x,
      y,
      viewRange,
    );
    gradient.addColorStop(0, "black");
    gradient.addColorStop(1, "transparent");
    ctx.save();
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = gradient;
    ctx.fillRect(
      x - this.width,
      y - this.height,
      this.width * 2,
      this.height * 2,
    );
    ctx.restore();
  }

  private rememberExplored() {
    if (!this.camera) return;
    const { x, y, scale } = this.camera;
    const ctx = this.exploredCtx;
    const margin = exploredMargin * exploredPxPerCell;
    ctx.setTransform(
      exploredPxPerCell,
      0,
      0,
      exploredPxPerCell,
      margin,
      margin,
    );
    ctx.drawImage(
      this.lightCtx.canvas,
      x - this.width / 2 / scale,
      y - this.height / 2 / scale,
      this.width / scale,
      this.height / scale,
    );
  }

  private drawFog() {
    if (!this.fogOpacity || !this.camera) return;
    const { ctx, fogCtx, lightCtx } = this;
    const { rows, cols } = this.level;
    const { width, height } = fogCtx.canvas;

    this.drawLight();
    fogCtx.setTransform(1, 0, 0, 1, 0, 0);
    fogCtx.globalCompositeOperation = "source-over";
    fogCtx.fillStyle = fogFill;
    fogCtx.fillRect(0, 0, width, height);
    fogCtx.globalCompositeOperation = "destination-out";

    if (this.view.shouldRememberExplored) {
      this.rememberExplored();
      this.applyCamera(fogCtx, fogResolution);
      fogCtx.globalAlpha = exploredBrightness;
      fogCtx.drawImage(
        this.exploredCtx.canvas,
        -exploredMargin,
        -exploredMargin,
        cols + exploredMargin * 2,
        rows + exploredMargin * 2,
      );
      fogCtx.globalAlpha = 1;
      fogCtx.setTransform(1, 0, 0, 1, 0, 0);
    }

    // only now, since what's explored is remembered evenly
    this.dimLight();
    // Safari has no canvas filters, but a shadow is blurred everywhere. The light
    // itself is drawn off screen, only its shadow falls on the fog.
    fogCtx.shadowColor = "black";
    fogCtx.shadowBlur = 2 * fogBlur * this.camera.scale * fogResolution;
    fogCtx.shadowOffsetX = width * 2;
    fogCtx.drawImage(lightCtx.canvas, -width * 2, 0);
    fogCtx.shadowColor = "transparent";

    ctx.save();
    ctx.globalAlpha = this.fogOpacity;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(fogCtx.canvas, 0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();
  }
}

/** All open cells, with those in a row joined together. */
function createFloorPath(grid: MazeGrid) {
  const path = new Path2D();
  for (let row = 0; row < grid.rows; row++) {
    let start = 0;
    for (let col = 0; col <= grid.cols; col++) {
      if (grid.isOpen(row, col)) continue;
      if (col > start) path.rect(start, row, col - start, 1);
      start = col + 1;
    }
  }
  return path;
}

interface MapEdge {
  area: Path2D;
  stripes: Path2D;
  line: Path2D;
}

/** A striped band just outside the grid, along the open cells at its edge. */
function createMapEdge(grid: MazeGrid): MapEdge {
  const { rows, cols } = grid;
  const depth = mapEdgeDepth;
  const area = new Path2D();
  const stripes = new Path2D();
  const line = new Path2D();

  const addBand = (x: number, y: number, width: number, height: number) => {
    area.rect(x, y, width, height);
    // Diagonals of the whole plane are numbered, so that they continue from one
    // band to the next. Those that cross this band are between its two corners.
    const spacing = 0.25;
    const first = Math.ceil((x - y - height) / spacing);
    const last = Math.floor((x + width - y) / spacing);
    for (let i = first; i <= last; i++) {
      const shift = i * spacing;
      stripes.moveTo(y + shift, y);
      stripes.lineTo(y + height + shift, y + height);
    }
  };

  for (const [row, y, top] of [
    [0, 0, -depth],
    [rows - 1, rows, rows],
  ]) {
    for (let col = 0; col < cols; col++) {
      if (grid.isWall(row, col)) continue;
      addBand(col, top, 1, depth);
      line.moveTo(col, y);
      line.lineTo(col + 1, y);
    }
    if (grid.isOpen(row, 0)) addBand(-depth, top, depth, depth);
    if (grid.isOpen(row, cols - 1)) addBand(cols, top, depth, depth);
  }
  for (const [col, x, left] of [
    [0, 0, -depth],
    [cols - 1, cols, cols],
  ]) {
    for (let row = 0; row < rows; row++) {
      if (grid.isWall(row, col)) continue;
      addBand(left, row, depth, 1);
      line.moveTo(x, row);
      line.lineTo(x, row + 1);
    }
  }

  return { area, stripes, line };
}

function createLayer() {
  return getContext(document.createElement("canvas"));
}

function createPawn(player: PlayerView): Pawn {
  const { row, col } = player;
  const placement = { x: col + 0.5, y: row + 0.5, radius: 0 };
  return {
    player,
    cell: { row, col },
    from: placement,
    to: placement,
    current: placement,
    movedAt: 0,
    opacity: 0,
    isAlone: true,
  };
}

/** Spreads pawns in centered rows, so that each of them stays visible. */
function getPlacements(count: number): Placement[] {
  if (count === 1) return [{ x: 0.5, y: 0.5, radius: 0.34 }];

  const perRow = Math.ceil(Math.sqrt(count));
  const rowCount = Math.ceil(count / perRow);
  const spacing = 0.94 / perRow;

  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow);
    const inThisRow = Math.min(perRow, count - row * perRow);
    return {
      x: 0.5 + ((i % perRow) - (inThisRow - 1) / 2) * spacing,
      y: 0.5 + (row - (rowCount - 1) / 2) * spacing,
      radius: spacing * 0.45,
    };
  });
}

function getInitial(name: string) {
  return ([...name][0] ?? "?").toUpperCase();
}

function fillCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** Font sizes below 1px don't work well, so text is drawn big and scaled down. */
function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  outline = 0,
) {
  const fontSize = 50;
  const factor = size / fontSize;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(factor, factor);
  ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (outline) {
    ctx.lineWidth = outline / factor;
    ctx.lineJoin = "round";
    ctx.strokeText(text, 0, 0);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function getContext(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Failed to get 2D context");
  return ctx;
}

function lerp(from: number, to: number, amount: number) {
  return from + (to - from) * amount;
}

function moveTowards(value: number, target: number, step: number) {
  return value < target
    ? Math.min(target, value + step)
    : Math.max(target, value - step);
}
