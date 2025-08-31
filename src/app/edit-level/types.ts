export interface MapGrid {
  offsetX: number;
  offsetY: number;
  size: number;
}

export interface MapTransform {
  zoomLevel: number;
  panX: number;
  panY: number;
}

export interface Cell {
  row: number;
  col: number;
}