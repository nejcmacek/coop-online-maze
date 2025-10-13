"use client";

import { useTheme } from "@/modules/theme/ThemeContext";
import type { Theme } from "@/modules/theme/themeUtils";

export function ThemeSwitcher() {
  const { theme, applyTheme } = useTheme();

  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <span className="opacity-80 select-none">Theme</span>
      <select
        value={theme}
        onChange={(e) => applyTheme(e.target.value as Theme)}
        className="bg-background text-foreground border border-foreground/20 rounded-md px-2 py-1 focus:outline-none focus-visible:ring-2 ring-foreground/20 select-none"
        aria-label="Theme selector"
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
