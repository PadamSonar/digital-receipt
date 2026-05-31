export type CategoryIconName = string;

export const EXPENSE_CATEGORIES: { name: string; icon: string; color: string }[] = [
  { name: "Food", icon: "fast-food-outline", color: "#E76F51" },
  { name: "Travel", icon: "airplane-outline", color: "#2A9D8F" },
  { name: "Shopping", icon: "bag-outline", color: "#F4A261" },
  { name: "Bills", icon: "receipt-outline", color: "#264653" },
  { name: "Rent", icon: "home-outline", color: "#6D597A" },
  { name: "Health", icon: "medkit-outline", color: "#E63946" },
  { name: "Education", icon: "book-outline", color: "#457B9D" },
  { name: "Entertainment", icon: "film-outline", color: "#9D4EDD" },
  { name: "Family", icon: "people-outline", color: "#FF9F1C" },
  { name: "Fuel", icon: "car-outline", color: "#7B2CBF" },
  { name: "Subscription", icon: "repeat-outline", color: "#0096C7" },
  { name: "Other", icon: "ellipsis-horizontal-outline", color: "#6B7280" },
];

export const INCOME_CATEGORIES: { name: string; icon: string; color: string }[] = [
  { name: "Salary", icon: "cash-outline", color: "#2A9D8F" },
  { name: "Business", icon: "briefcase-outline", color: "#114232" },
  { name: "Freelance", icon: "laptop-outline", color: "#457B9D" },
  { name: "Gift", icon: "gift-outline", color: "#E76F51" },
  { name: "Interest", icon: "trending-up-outline", color: "#F4A261" },
  { name: "Other", icon: "ellipsis-horizontal-outline", color: "#6B7280" },
];

export const PAYMENT_MODES = ["Cash", "UPI", "Card", "Bank Transfer", "Wallet"] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export function categoryMeta(type: "income" | "expense", name: string) {
  const list = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return list.find((c) => c.name === name) || list[list.length - 1];
}

export const CURRENCIES = [
  { code: "INR", symbol: "₹", label: "Indian Rupee" },
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
  { code: "JPY", symbol: "¥", label: "Japanese Yen" },
  { code: "AED", symbol: "AED ", label: "UAE Dirham" },
];
