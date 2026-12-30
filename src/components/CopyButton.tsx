"use client";

import { type FC, useEffect, useState } from "react";
import { Button } from "./Button";

export interface CopyButtonProps {
  text: string;
  label: string;
}

export const CopyButton: FC<CopyButtonProps> = ({ text, label }) => {
  const [hasCopied, setHasCopied] = useState(false);

  useEffect(() => {
    if (!hasCopied) return;
    const timeout = setTimeout(() => setHasCopied(false), 1500);
    return () => clearTimeout(timeout);
  }, [hasCopied]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setHasCopied(true);
  };

  // browsers only allow copying on localhost and https
  if (typeof window === "undefined" || !window.isSecureContext) return null;

  return (
    <Button variant="ghost" size="sm" onClick={handleCopy}>
      {/* both take up the space, so the button keeps its size */}
      <span className="grid *:[grid-area:1/1]">
        <span className={hasCopied ? "invisible" : undefined}>{label}</span>
        <span className={hasCopied ? undefined : "invisible"}>Copied</span>
      </span>
    </Button>
  );
};
