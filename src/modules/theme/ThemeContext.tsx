"use client";

import {
  type FC,
  type PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  applyTheme as applyThemeUtil,
  getStoredTheme,
  type Theme,
} from "./themeUtils";
import { createSafeContext, useSafeContext } from "../../utils/safeContext";

export interface ThemeContextType {
  theme: Theme;
  applyTheme: (theme: Theme) => void;
}

export const ThemeContext = createSafeContext<ThemeContextType>();

export const useTheme = () => useSafeContext(ThemeContext);

export const ThemeProvider: FC<PropsWithChildren> = ({ children }) => {
  const [theme, setTheme] = useState<Theme>("system");

  const applyTheme = useCallback((newTheme: Theme) => {
    setTheme(newTheme);
    applyThemeUtil(newTheme);
  }, []);

  useEffect(() => {
    const stored = getStoredTheme();
    applyTheme(stored);
  }, [applyTheme]);

  const value = useMemo(() => ({ theme, applyTheme }), [theme, applyTheme]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};
