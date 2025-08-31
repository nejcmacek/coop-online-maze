"use client";

import { useRef, useState } from "react";
import { Button } from "./Button";

export interface FileUploadProps {
  label?: string;
  accept?: string;
  onFileSelected?: (file: File | null) => void;
}

export function FileUpload({ label, accept, onFileSelected }: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>("");

  function openPicker() {
    inputRef.current?.click();
  }

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setFileName(file?.name ?? "");
    onFileSelected?.(file);
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex items-center gap-3">
        <Button type="button" onClick={openPicker} variant="secondary">
          {label}
        </Button>
        <span className="text-sm text-foreground/60 select-none">
          {fileName || "No file selected"}
        </span>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={onChange}
        className="hidden"
      />
    </div>
  );
}
