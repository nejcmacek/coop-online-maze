"use client";

import { type FC, type PropsWithChildren, useRef } from "react";
import { Button } from "./Button";

export interface FileUploadProps {
  accept?: string;
  onFileSelected?: (file: File) => void;
  className?: string;
}

export const FileUpload: FC<PropsWithChildren<FileUploadProps>> = ({
  accept,
  onFileSelected,
  className,
  children,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const openPicker = () => {
    inputRef.current?.click();
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.item(0);
    if (!file) return;
    onFileSelected?.(file);
  };

  return (
    <>
      <Button
        type="button"
        onClick={openPicker}
        variant="primary"
        className={className}
      >
        {children}
      </Button>
      <input
        ref={inputRef}
        type="file"
        multiple={false}
        accept={accept}
        onChange={onChange}
        className="hidden"
      />
    </>
  );
};
