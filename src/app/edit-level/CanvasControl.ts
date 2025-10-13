import { clamp } from "lodash";
import type { MapGrid, MapTransform } from "./types";

const minZoomLevel = 0.25;
const maxZoomLevel = 5;

export class CanvasControl {
  protected readonly canvas: HTMLCanvasElement;
  protected readonly ctx: CanvasRenderingContext2D;
  private readonly resizeObserver: ResizeObserver;
  private scheduledRerenderId: number | null = null;
  private _gridOffsetX = 0;
  private _gridOffsetY = 0;
  private _gridSize = 48;
  private _zoomLevel = 1;
  private _panX = 0;
  private _panY = 0;
  private lastCanvasWidth = 0;
  private lastCanvasHeight = 0;

  public get gridOffsetX() {
    return this._gridOffsetX;
  }
  public set gridOffsetX(value: number) {
    this._gridOffsetX = value;
    this.onGridUpdated();
    this.scheduleRerender();
  }

  public get gridOffsetY() {
    return this._gridOffsetY;
  }
  public set gridOffsetY(value: number) {
    this._gridOffsetY = value;
    this.onGridUpdated();
    this.scheduleRerender();
  }

  public get gridSize() {
    return this._gridSize;
  }
  public set gridSize(value: number) {
    this._gridSize = value;
    this.onGridUpdated();
    this.scheduleRerender();
  }

  public get zoomLevel() {
    return this._zoomLevel;
  }
  public set zoomLevel(value: number) {
    this._zoomLevel = CanvasControl.clampZoom(value);
    this._panX = this.clampPanX(this._panX);
    this._panY = this.clampPanY(this._panY);
    this.onTransformUpdated();
    this.scheduleRerender();
  }

  public get panX() {
    return this._panX;
  }
  public set panX(value: number) {
    this._panX = this.clampPanX(value);
    this.onTransformUpdated();
    this.scheduleRerender();
  }

  public get panY() {
    return this._panY;
  }
  public set panY(value: number) {
    this._panY = this.clampPanY(value);
    this.onTransformUpdated();
    this.scheduleRerender();
  }

  constructor(
    public readonly image: HTMLImageElement,
    public readonly container: HTMLElement,
  ) {
    this.canvas = document.createElement("canvas");

    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("Failed to get 2D context");
    this.ctx = ctx;

    this.canvas.className = "absolute top-0 left-0 w-full h-full";
    this.canvas.width = this.container.clientWidth;
    this.canvas.height = this.container.clientHeight;
    this.lastCanvasWidth = this.canvas.width;
    this.lastCanvasHeight = this.canvas.height;
    this.container.appendChild(this.canvas);

    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
    this.resizeObserver.observe(this.container);
  }

  static clampZoom(value: number) {
    return clamp(value, minZoomLevel, maxZoomLevel);
  }

  private getCenterOffset(zoomLevel = this._zoomLevel) {
    const { width: cw, height: ch } = this.canvas;
    const { width: iw, height: ih } = this.image;
    return {
      x: (cw - iw * zoomLevel) / 2,
      y: (ch - ih * zoomLevel) / 2,
    };
  }

  private getPanBounds(zoomLevel = this._zoomLevel) {
    const { width: cw, height: ch } = this.canvas;
    const { width: iw, height: ih } = this.image;
    const { x: centerOffsetX, y: centerOffsetY } = this.getCenterOffset();

    const scaledImageWidth = iw * zoomLevel;
    const scaledImageHeight = ih * zoomLevel;

    const minPanX = -centerOffsetX - scaledImageWidth / 2;
    const maxPanX = cw - centerOffsetX - scaledImageWidth / 2;
    const minPanY = -centerOffsetY - scaledImageHeight / 2;
    const maxPanY = ch - centerOffsetY - scaledImageHeight / 2;

    return { minPanX, maxPanX, minPanY, maxPanY };
  }

  private clampPanX(value: number, zoomLevel = this._zoomLevel): number {
    const { minPanX, maxPanX } = this.getPanBounds(zoomLevel);
    return clamp(value, minPanX, maxPanX);
  }

  private clampPanY(value: number, zoomLevel = this._zoomLevel): number {
    const { minPanY, maxPanY } = this.getPanBounds(zoomLevel);
    return clamp(value, minPanY, maxPanY);
  }

  zoomAroundPoint(
    screenPoint: { x: number; y: number },
    newZoomFactor: number
  ): MapTransform {
    const newZoomLevel = CanvasControl.clampZoom(newZoomFactor);

    const world = this.screenToCanvas(screenPoint.x, screenPoint.y);
    const { x: newCOX, y: newCOY } = this.getCenterOffset(newZoomLevel);

    const unclampedPanX = screenPoint.x - newCOX - world.x * newZoomLevel;
    const unclampedPanY = screenPoint.y - newCOY - world.y * newZoomLevel;

    const newPanX = this.clampPanX(unclampedPanX, newZoomLevel);
    const newPanY = this.clampPanY(unclampedPanY, newZoomLevel);

    return { panX: newPanX, panY: newPanY, zoomLevel: newZoomLevel };
  }

  private resizeCanvas() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w === this.lastCanvasWidth && h === this.lastCanvasHeight) return;

    if (this.scheduledRerenderId !== null) {
      cancelAnimationFrame(this.scheduledRerenderId);
      this.scheduledRerenderId = null;
    }

    this.canvas.width = w;
    this.canvas.height = h;
    this.lastCanvasWidth = w;
    this.lastCanvasHeight = h;

    // immediate draw so the canvas is never presented cleared.
    this.render();
  }

  protected onGridUpdated() {}

  protected onTransformUpdated() {}

  scheduleRerender() {
    if (this.scheduledRerenderId !== null) return;
    this.scheduledRerenderId = requestAnimationFrame(() => this.render());
  }

  private render() {
    this.scheduledRerenderId = null;

    // clear full canvas
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // apply pan, centering, and zoom
    const { panX, panY, zoomLevel } = this;
    const { x: centerOffsetX, y: centerOffsetY } = this.getCenterOffset();
    this.ctx.save();
    this.ctx.translate(panX + centerOffsetX, panY + centerOffsetY);
    this.ctx.scale(zoomLevel, zoomLevel);

    // set clipping region to image bounds
    this.ctx.beginPath();
    this.ctx.rect(0, 0, this.image.width, this.image.height);
    this.ctx.clip();

    // draw image in world (image) coordinates
    this.ctx.drawImage(this.image, 0, 0);

    // draw grid in world coordinates (scales with zoom)
    const { gridOffsetX, gridOffsetY, gridSize } = this;
    const width = this.image.width;
    const height = this.image.height;

    // keep grid lines 1 device pixel wide regardless of zoom
    this.ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
    this.ctx.lineWidth = 1 / zoomLevel;

    this.ctx.beginPath();
    // verticals
    for (
      let x = ((gridOffsetX % gridSize) + gridSize) % gridSize;
      x <= width;
      x += gridSize
    ) {
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
    }
    // horizontals
    for (
      let y = ((gridOffsetY % gridSize) + gridSize) % gridSize;
      y <= height;
      y += gridSize
    ) {
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
    }
    this.ctx.stroke();

    this.renderAdditionalContent();

    this.ctx.restore();
  }

  protected renderAdditionalContent() {}

  isCellFullyVisible(row: number, col: number) {
    const { height, width } = this.image;
    const left = col * this.gridSize + this.gridOffsetX;
    const top = row * this.gridSize + this.gridOffsetY;
    const right = left + this.gridSize;
    const bottom = top + this.gridSize;

    return !(left < 0 || top < 0 || right > width || bottom > height);
  }

  public screenToCanvas(x: number, y: number) {
    const { panX, panY, zoomLevel } = this;
    const { x: centerOffsetX, y: centerOffsetY } = this.getCenterOffset();
    return {
      x: (x - panX - centerOffsetX) / zoomLevel,
      y: (y - panY - centerOffsetY) / zoomLevel,
    };
  }

  public canvasToScreen(x: number, y: number) {
    const { panX, panY, zoomLevel } = this;
    const { x: centerOffsetX, y: centerOffsetY } = this.getCenterOffset();
    return {
      x: panX + centerOffsetX + x * zoomLevel,
      y: panY + centerOffsetY + y * zoomLevel,
    };
  }

  public screenToCell(x: number, y: number) {
    const canvasPos = this.screenToCanvas(x, y);
    const col = Math.floor((canvasPos.x - this.gridOffsetX) / this.gridSize);
    const row = Math.floor((canvasPos.y - this.gridOffsetY) / this.gridSize);
    return { row, col };
  }

  protected getRenderCellBoundingBox(row: number, col: number) {
    const { gridOffsetX, gridOffsetY, gridSize } = this;
    return {
      x: col * gridSize + gridOffsetX,
      y: row * gridSize + gridOffsetY,
      size: gridSize,
    };
  }

  dispose() {
    this.resizeObserver.disconnect();
    if (this.scheduledRerenderId !== null) {
      cancelAnimationFrame(this.scheduledRerenderId);
      this.scheduledRerenderId = null;
    }
  }
}
