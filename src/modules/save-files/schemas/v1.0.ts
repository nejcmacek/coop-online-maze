import { z } from "zod";

export interface SaveFileV1Type {
  version: "1.0";
  image: string;
  grid: {
    offsetX: number;
    offsetY: number;
    size: number;
  };
  map: {
    walls: CellV1[];
    start?: CellV1;
    finish?: CellV1;
  };
}

export interface CellV1 {
  row: number;
  col: number;
}

export const CellV1Schema = z.object({
  row: z.number(),
  col: z.number(),
});

export const SaveFileV1Schema = z.object({
  version: z.literal("1.0"),
  image: z.url({ protocol: /^(https?|data)$/ }),
  grid: z.object({
    offsetX: z.number(),
    offsetY: z.number(),
    size: z.number(),
  }),
  map: z.object({
    walls: z.array(CellV1Schema),
    start: CellV1Schema.optional(),
    finish: CellV1Schema.optional(),
  }),
});
