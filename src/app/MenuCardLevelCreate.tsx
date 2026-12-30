"use client";

import { Button } from "@/components/Button";
import { FileUpload } from "@/components/FileUpload";
import { LoadingBar } from "@/components/LoadingBar";
import { TextField } from "@/components/TextField";
import { MenuCard } from "./MenuCard";
import type { CardComponent } from "./types";
import { useLoadImage } from "./useLoadImage";
import { useLevelData } from "@/modules/level-loader/LevelData";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ProgressBar } from "@/components/ProgressBar";

const title = "Create a level";

export const MenuCardLevelCreate: CardComponent = ({ onGoBack }) => {
  const {
    inputImageUrl,
    loadedImageUrl,
    loadImageFile,
    setInputImageUrl,
    state,
    image,
  } = useLoadImage();
  const { setLevelData } = useLevelData();
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isNavigating) return;
    if (!image) return;
    if (!loadedImageUrl) return;
    if (state !== "loaded") return;
    setLevelData({ image, imageUrl: loadedImageUrl });
    setIsNavigating(true);
    router.push("/edit-level");
  };

  return (
    <MenuCard title={title} showBackButton onGoBack={onGoBack}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          id="imageUrl"
          label="Level background image:"
          placeholder="Enter image URL"
          value={inputImageUrl}
          onChange={(e) => setInputImageUrl(e.target.value)}
          disabled={isNavigating}
        />
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-foreground/60 select-none">
            Or use an image from this computer:
          </p>
          <FileUpload accept="image/*" onFileSelected={loadImageFile}>
            Choose image
          </FileUpload>
        </div>
        <div className="flex flex-col gap-2">
          <div className="aspect-video w-full relative rounded-md overflow-hidden">
            {loadedImageUrl && (
              // biome-ignore lint/performance/noImgElement: intended due to dynamic use
              <img
                src={loadedImageUrl}
                alt="Level preview"
                className="object-contain w-full h-full"
              />
            )}
            {state === "loading" && (
              <div className="absolute inset-0 flex items-center justify-center">
                <LoadingBar />
              </div>
            )}
            {state === "error" && (
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="text-foreground/80 select-none text-center text-balance">
                  An error has occurred
                </p>
              </div>
            )}
            {state === "idle" && (
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="text-foreground/80 select-none text-center text-balance">
                  Image preview will appear here
                </p>
              </div>
            )}
          </div>
        </div>

        {isNavigating ? (
          <div className="h-13 flex items-center justify-center">
            <ProgressBar />
          </div>
        ) : (
          <Button
            type="submit"
            fullWidth
            variant="primary"
            size="lg"
            disabled={state !== "loaded"}
          >
            Create level
          </Button>
        )}
      </form>
    </MenuCard>
  );
};
