import { z } from "zod";

// Schema for validating local save data - you can extend this based on what data you expect to save
export const localSaveDataSchema = z.object({
  imageUrl: z.string().url("Invalid image URL"),
  mapGrid: z
    .object({
      offsetX: z.number(),
      offsetY: z.number(),
      size: z.number().positive("Grid size must be positive"),
    })
    .optional(),
  mapTransform: z
    .object({
      zoomLevel: z.number().positive("Zoom level must be positive"),
      panX: z.number(),
      panY: z.number(),
    })
    .optional(),
  // Add other properties as needed for your save data
});

export type LocalSaveData = z.infer<typeof localSaveDataSchema>;

export const validateLocalSaveData = (data: unknown): LocalSaveData | null => {
  const result = localSaveDataSchema.safeParse(data);
  if (!result.success) {
    console.error("Invalid local save data:", result.error);
    return null;
  }
  return result.data;
};
