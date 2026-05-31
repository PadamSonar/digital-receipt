export type ColorScheme = "light" | "dark";

export const palette = {
  light: {
    primary: "#114232",
    primarySoft: "#E6F0ED",
    onPrimary: "#FFFFFF",
    background: "#F9FAFB",
    surface: "#FFFFFF",
    surfaceAlt: "#F3F4F6",
    textMain: "#111827",
    textMuted: "#6B7280",
    border: "#E5E7EB",
    success: "#2A9D8F",
    successBg: "#E8F5F3",
    danger: "#E76F51",
    dangerBg: "#FCECE8",
    warning: "#F4A261",
    warningBg: "#FEF4EC",
  },
  dark: {
    primary: "#4A7A64",
    primarySoft: "#1A2C25",
    onPrimary: "#FFFFFF",
    background: "#121212",
    surface: "#1E1E1E",
    surfaceAlt: "#2A2A2A",
    textMain: "#F9FAFB",
    textMuted: "#9CA3AF",
    border: "#333333",
    success: "#34B3A4",
    successBg: "#0D2B27",
    danger: "#ED8971",
    dangerBg: "#3D1A12",
    warning: "#F6B782",
    warningBg: "#3D2715",
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  screen: 20,
};

export const radii = { card: 24, button: 16, chip: 100, input: 16, sm: 8 };

export const typography = {
  h1: { fontSize: 30, fontWeight: "700" as const, lineHeight: 38 },
  h2: { fontSize: 24, fontWeight: "700" as const, lineHeight: 32 },
  h3: { fontSize: 20, fontWeight: "600" as const, lineHeight: 28 },
  bodyLg: { fontSize: 17, fontWeight: "400" as const, lineHeight: 24 },
  body: { fontSize: 15, fontWeight: "500" as const, lineHeight: 22 },
  bodySm: { fontSize: 13, fontWeight: "500" as const, lineHeight: 18 },
  caption: { fontSize: 11, fontWeight: "600" as const, lineHeight: 14, letterSpacing: 0.6 },
};

export const shadows = {
  light: {
    soft: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 12,
      elevation: 2,
    },
    medium: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.08,
      shadowRadius: 20,
      elevation: 4,
    },
  },
  dark: {
    soft: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 12,
      elevation: 2,
    },
    medium: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.35,
      shadowRadius: 20,
      elevation: 4,
    },
  },
};

export type ThemeColors = typeof palette.light;
