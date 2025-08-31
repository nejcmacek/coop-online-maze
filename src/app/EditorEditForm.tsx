"use client";

import { Button } from "@/components/Button";
import { FileUpload } from "@/components/FileUpload";
import { MenuCard } from "./MenuCard";
import { useState } from "react";
import type { CardComponent } from "./types";

export const EditorEditForm: CardComponent = ({ onGoBack }) => {
  const [file, setFile] = useState<File | null>(null);

  return (
    <MenuCard title="Edit level" showBackButton onGoBack={onGoBack}>
      <div className="flex flex-col gap-4">
        <FileUpload
          label="Upload level map"
          accept=".json,.txt,.csv"
          onFileSelected={setFile}
        />
        <div className="pt-2 flex justify-end">
          <Button
            size="md"
            variant="secondary"
            disabled={!file}
            title={!file ? "Select a file first" : "No-op for now"}
          >
            Edit
          </Button>
        </div>
      </div>
    </MenuCard>
  );
};
