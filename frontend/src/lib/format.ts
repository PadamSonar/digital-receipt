import { CURRENCIES } from "./theme";

export const getCurrencySymbol = (code: string | undefined): string => {
  const c = CURRENCIES.find((x) => x.code === (code || "INR"));
  return c ? c.symbol : "₹";
};

export const formatAmount = (amount: number, currencyCode: string = "INR"): string => {
  const sym = getCurrencySymbol(currencyCode);
  const n = Number(amount || 0);
  if (currencyCode === "INR") {
    // Indian number system grouping
    const fixed = n.toFixed(2);
    const [intPart, dec] = fixed.split(".");
    const lastThree = intPart.slice(-3);
    const rest = intPart.slice(0, -3);
    const formatted = rest
      ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree
      : lastThree;
    return `${sym}${formatted}.${dec}`;
  }
  return `${sym}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatDateShort = (iso: string): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
};

export const formatDateLong = (iso: string): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
};

export const monthLabel = (yyyymm: string): string => {
  if (!yyyymm) return "";
  const [y, m] = yyyymm.split("-").map((n) => parseInt(n, 10));
  if (!y || !m) return yyyymm;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString(undefined, { month: "short", year: "2-digit" });
};
