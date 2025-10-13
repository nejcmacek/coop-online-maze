"use client";

import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { MenuCard } from "./MenuCard";
import { LoadingBar } from "./edit-level/LoadingBar";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CardComponent } from "./types";

export const ImageUrlCard: CardComponent = ({ onGoBack }) => {
  const [imageUrl, setImageUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const router = useRouter();

  const simulateLoading = async (): Promise<void> => {
    return new Promise((resolve) => {
      const interval = setInterval(() => {
        setLoadingProgress((prev) => {
          const next = prev + Math.random() * 15 + 5; // Random increment between 5-20
          if (next >= 100) {
            clearInterval(interval);
            setTimeout(resolve, 200); // Small delay to show 100%
            return 100;
          }
          return next;
        });
      }, 50);
    });
  };

  const handleLoadImage = async () => {
    if (!imageUrl.trim()) return;

    setIsLoading(true);
    setLoadingProgress(0);

    try {
      await simulateLoading();
      
      // Store the image URL in sessionStorage for the edit page
      sessionStorage.setItem('editorImageUrl', imageUrl.trim());
      sessionStorage.removeItem('editorLocalSave'); // Clear any local save data
      
      // Navigate to edit page
      router.push('/edit-level');
    } catch (error) {
      console.error('Failed to load image:', error);
      setIsLoading(false);
      setLoadingProgress(0);
    }
  };

  if (isLoading) {
    return (
      <MenuCard title="Loading Image" showBackButton={false}>
        <div className="w-full max-w-md">
          <LoadingBar
            progress={loadingProgress}
            message="Loading image from URL..."
          />
        </div>
      </MenuCard>
    );
  }

  return (
    <MenuCard title="Load from URL" showBackButton onGoBack={onGoBack}>
      <div className="flex flex-col gap-4">
        <TextField
          label="Image URL"
          type="url"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="https://example.com/image.jpg"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && imageUrl.trim()) {
              handleLoadImage();
            }
          }}
        />
        <div className="pt-2 flex justify-end gap-2">
          <Button
            variant="ghost"
            size="md"
            onClick={onGoBack}
          >
            Cancel
          </Button>
          <Button
            size="md"
            onClick={handleLoadImage}
            disabled={!imageUrl.trim()}
          >
            Load Image
          </Button>
        </div>
      </div>
    </MenuCard>
  );
};
