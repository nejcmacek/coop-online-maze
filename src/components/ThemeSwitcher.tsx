"use client";

import { useTheme } from "@/modules/theme/ThemeContext";
import type { Theme } from "@/modules/theme/themeUtils";

export function ThemeSwitcher() {
  const { theme, applyTheme } = useTheme();

  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <span className="opacity-80 select-none max-sm:hidden">Theme</span>
      <span className="relative inline-flex items-center">
        <select
          value={theme}
          onChange={(e) => applyTheme(e.target.value as Theme)}
          className="bg-background text-foreground appearance-none border border-foreground/20 rounded-md pl-3 pr-8 py-1.5 focus:outline-none focus-visible:ring-2 ring-foreground/20 select-none"
          aria-label="Theme selector"
        >
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
        {/* the browser's own arrow ignores padding */}
        <svg
          aria-hidden="true"
          viewBox="0 0 12 12"
          className="pointer-events-none absolute right-3 size-3 fill-none stroke-current stroke-[1.5]"
        >
          <path d="M2 4l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </label>
  );
}
