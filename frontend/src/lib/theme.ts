import { StyleSheet } from "react-native";

export type Theme = {
  background: string;
  surface: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  muted: string;
  mutedForeground: string;
  border: string;
  input: string;
  text: string;
  textSubtle: string;
};

export const lightTheme: Theme = {
  background: "#F9F9F7",
  surface: "#FFFFFF",
  primary: "#4A6C58",
  primaryForeground: "#FFFFFF",
  secondary: "#EAEAE2",
  secondaryForeground: "#2C332D",
  accent: "#E88D67",
  accentForeground: "#FFFFFF",
  destructive: "#D35A5A",
  destructiveForeground: "#FFFFFF",
  muted: "#F0F0EB",
  mutedForeground: "#8B958D",
  border: "#E2E2D9",
  input: "#FFFFFF",
  text: "#1A1D1A",
  textSubtle: "#5B6660",
};

export const darkTheme: Theme = {
  background: "#121413",
  surface: "#1A1D1A",
  primary: "#84A98C",
  primaryForeground: "#121413",
  secondary: "#2C332D",
  secondaryForeground: "#EAEAE2",
  accent: "#E88D67",
  accentForeground: "#121413",
  destructive: "#D35A5A",
  destructiveForeground: "#FFFFFF",
  muted: "#242825",
  mutedForeground: "#8B958D",
  border: "#2C332D",
  input: "#1A1D1A",
  text: "#F9F9F7",
  textSubtle: "#9AA39C",
};

export const CATEGORIES = [
  "Food",
  "Grocery",
  "Travel",
  "Fuel",
  "Shopping",
  "Medical",
  "Bills",
  "Office",
  "Personal",
  "Other",
] as const;

export const PAYMENT_MODES = [
  "Cash",
  "UPI",
  "Card",
  "Net Banking",
  "Other",
] as const;

export const CURRENCIES: { code: string; symbol: string; label: string }[] = [
  { code: "INR", symbol: "₹", label: "Indian Rupee (₹)" },
  { code: "USD", symbol: "$", label: "US Dollar ($)" },
  { code: "EUR", symbol: "€", label: "Euro (€)" },
  { code: "GBP", symbol: "£", label: "British Pound (£)" },
  { code: "AED", symbol: "د.إ", label: "UAE Dirham (د.إ)" },
];

export const CATEGORY_COLORS: Record<string, string> = {
  Food: "#E88D67",
  Grocery: "#4A6C58",
  Travel: "#5C8CB5",
  Fuel: "#C97B3F",
  Shopping: "#A78BBF",
  Medical: "#D35A5A",
  Bills: "#6B8E9A",
  Office: "#8B958D",
  Personal: "#B07D62",
  Other: "#9AA39C",
};

export const CATEGORY_ICONS: Record<string, string> = {
  Food: "restaurant-outline",
  Grocery: "basket-outline",
  Travel: "airplane-outline",
  Fuel: "car-outline",
  Shopping: "bag-handle-outline",
  Medical: "medical-outline",
  Bills: "flash-outline",
  Office: "briefcase-outline",
  Personal: "person-outline",
  Other: "pricetag-outline",
};

export const sharedShadow = StyleSheet.create({
  soft: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  medium: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
});
