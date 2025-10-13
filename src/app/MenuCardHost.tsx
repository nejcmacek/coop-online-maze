"use client";

import { Button } from "@/components/Button";
import { FileUpload } from "@/components/FileUpload";
import { MenuCard } from "@/app/MenuCard";
import { useState } from "react";
import type { CardComponent } from "./types";

export const MenuCardHost: CardComponent = ({ onGoBack }) => {
  const [file, setFile] = useState<File | null>(null);

  return (
    <MenuCard title="Host game" showBackButton onGoBack={onGoBack}>
      <div className="flex flex-col gap-4">
        <FileUpload
          label="Upload level map"
          accept=".json,.txt,.csv"
          onFileSelected={setFile}
        />
        <div className="pt-2 flex justify-end">
          <Button
            size="md"
            disabled={!file}
            title={!file ? "Select a file first" : undefined}
          >
            Start
          </Button>
        </div>
      </div>
    </MenuCard>
  );
};
