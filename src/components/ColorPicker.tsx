"use client";

import { useEffect, useState } from "react";

const VIVID_COLORS = [
  "#ef4444", // red-500
  "#f97316", // orange-500
  "#f59e0b", // amber-500
  "#eab308", // yellow-500
  "#22c55e", // green-500
  "#06b6d4", // cyan-500
  "#3b82f6", // blue-500
  "#8b5cf6", // violet-500
  "#ec4899", // pink-500
];

export interface ColorPickerProps {
  label?: string;
  value?: string;
  onChange?: (color: string) => void;
}

function randomColor() {
  return VIVID_COLORS[Math.floor(Math.random() * VIVID_COLORS.length)];
}

export function ColorPicker({ label, value, onChange }: ColorPickerProps) {
  const [color, setColor] = useState<string>(value ?? randomColor());

  useEffect(() => {
    onChange?.(color);
  }, [color, onChange]);

  return (
    <div className="flex w-full flex-col gap-2">
      {label ? (
        <span className="text-sm text-foreground/80">{label}</span>
      ) : null}
      <div className="flex items-center gap-2">
        <div
          className="h-10 w-10 rounded-md border border-foreground/20 shadow-inner"
          style={{ backgroundColor: color }}
        />
        <input
          type="color"
          aria-label="Pick color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="h-10 w-12 cursor-pointer overflow-hidden rounded-md border border-foreground/20 bg-background p-0"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {VIVID_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Choose ${c}`}
            onClick={() => setColor(c)}
            className={[
              "h-7 w-7 rounded-md border border-foreground/20",
              color === c ? "ring-2 ring-foreground/40" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
    </div>
  );
}
