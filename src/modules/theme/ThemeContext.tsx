"use client";

import {
  type FC,
  type PropsWithChildren,
  useCallback,
  useMemo,
  useState,
} from "react";
import {
  applyTheme as applyThemeUtil,
  getStoredTheme,
  type Theme,
} from "./themeUtils";
import { createSafeContext, useSafeContext } from "../safeContext";

export interface ThemeContextType {
  theme: Theme;
  applyTheme: (theme: Theme) => void;
}

export const ThemeContext = createSafeContext<ThemeContextType>();

export const useTheme = () => useSafeContext(ThemeContext);

export const ThemeProvider: FC<PropsWithChildren> = ({ children }) => {
  const [theme, setTheme] = useState<Theme>(getStoredTheme);

  const applyTheme = useCallback((newTheme: Theme) => {
    setTheme(newTheme);
    applyThemeUtil(newTheme);
  }, []);

  const value = useMemo(() => ({ theme, applyTheme }), [theme, applyTheme]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};
