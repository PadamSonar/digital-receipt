import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { storage } from "@/src/utils/storage";
import { lightTheme, darkTheme, Theme } from "@/src/lib/theme";

type Mode = "light" | "dark";

type ThemeContextValue = {
  mode: Mode;
  theme: Theme;
  toggle: () => void;
  setMode: (m: Mode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const KEY = "dr_theme_mode";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<Mode>("light");

  useEffect(() => {
    (async () => {
      const saved = await storage.getItem(KEY, "");
      if (saved === "dark" || saved === "light") setModeState(saved);
    })();
  }, []);

  const setMode = useCallback((m: Mode) => {
    setModeState(m);
    storage.setItem(KEY, m);
  }, []);

  const toggle = useCallback(() => {
    setModeState((prev) => {
      const next = prev === "light" ? "dark" : "light";
      storage.setItem(KEY, next);
      return next;
    });
  }, []);

  const theme = mode === "light" ? lightTheme : darkTheme;

  return <ThemeContext.Provider value={{ mode, theme, toggle, setMode }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
