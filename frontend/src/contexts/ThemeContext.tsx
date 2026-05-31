import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { storage } from "@/src/utils/storage";
import { palette, shadows, ColorScheme, ThemeColors } from "@/src/theme";

type ThemePref = "light" | "dark" | "system";

type ThemeContextValue = {
  scheme: ColorScheme;
  colors: ThemeColors;
  shadowSoft: any;
  shadowMedium: any;
  pref: ThemePref;
  setPref: (p: ThemePref) => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY = "moneycare.theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = (useColorScheme() as ColorScheme) || "light";
  const [pref, setPrefState] = useState<ThemePref>("system");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const saved = await storage.getItem<string>(STORAGE_KEY, "system");
      if (saved === "light" || saved === "dark" || saved === "system") {
        setPrefState(saved);
      }
      setLoaded(true);
    })();
  }, []);

  const scheme: ColorScheme = pref === "system" ? system : pref;
  const colors = palette[scheme];

  const setPref = (p: ThemePref) => {
    setPrefState(p);
    storage.setItem(STORAGE_KEY, p);
  };

  const value = useMemo<ThemeContextValue>(
    () => ({
      scheme,
      colors,
      shadowSoft: shadows[scheme].soft,
      shadowMedium: shadows[scheme].medium,
      pref,
      setPref,
    }),
    [scheme, pref],
  );

  if (!loaded) return null;
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be inside ThemeProvider");
  return ctx;
}
