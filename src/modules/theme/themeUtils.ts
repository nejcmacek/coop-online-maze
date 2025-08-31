"use client";

const localStorageItemKey = "theme";
const rootAttributeKey = "data-theme";

export type Theme = "light" | "dark" | "system";

export function applyTheme(theme: Theme) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return "system"; // SSR safety
  }
  const root = document.documentElement;
  if (theme === "system") {
    root.removeAttribute(rootAttributeKey);
    localStorage.removeItem(localStorageItemKey);
  } else {
    root.setAttribute(rootAttributeKey, theme);
    localStorage.setItem(localStorageItemKey, theme);
  }
}

export function clearTheme() {
  const root = document.documentElement;
  root.removeAttribute(rootAttributeKey);
  localStorage.removeItem(localStorageItemKey);
}

export function getStoredTheme(): Theme {
  const stored = localStorage.getItem(localStorageItemKey);
  if (stored === "light" || stored === "dark") return stored;
  return "system";
}
