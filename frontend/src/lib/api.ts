import { storage } from "@/src/utils/storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || "";
const API = `${BASE}/api`;

export const TOKEN_KEY = "dr_auth_token";

async function authHeader(): Promise<Record<string, string>> {
  const tok = await storage.secureGet(TOKEN_KEY, "");
  if (tok && typeof tok === "string") return { Authorization: `Bearer ${tok}` };
  return {};
}

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(await authHeader()),
    ...((init.headers as Record<string, string>) || {}),
  };
  const res = await fetch(`${API}${path}`, { ...init, headers });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg = (data && data.detail) || (typeof data === "string" ? data : "Request failed");
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return data as T;
}

// ---------- types ----------
export type User = {
  id: string;
  fullName: string;
  email: string;
  currency: string;
  defaultCategory: string;
  createdAt: string;
};

export type Receipt = {
  id: string;
  userId: string;
  receiptImage?: string | null;
  shopName: string;
  receiptDate: string;
  amount: number;
  category: string;
  paymentMode: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

export type Summary = {
  monthTotal: number;
  todayTotal: number;
  count: number;
  topCategory: string;
  byCategory: { category: string; amount: number }[];
};

export type MonthlyPoint = { month: string; amount: number };
export type DailyPoint = { date: string; amount: number };

// ---------- auth ----------
export const api = {
  signup: (fullName: string, email: string, password: string) =>
    req<{ token: string; user: User }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ fullName, email, password }),
    }),
  login: (email: string, password: string) =>
    req<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => req<User>("/auth/me"),
  updateMe: (patch: Partial<Pick<User, "fullName" | "currency" | "defaultCategory">>) =>
    req<User>("/auth/me", { method: "PATCH", body: JSON.stringify(patch) }),

  // receipts
  listReceipts: () => req<Receipt[]>("/receipts"),
  getReceipt: (id: string) => req<Receipt>(`/receipts/${id}`),
  createReceipt: (body: Omit<Receipt, "id" | "userId" | "createdAt" | "updatedAt">) =>
    req<Receipt>("/receipts", { method: "POST", body: JSON.stringify(body) }),
  updateReceipt: (id: string, body: Omit<Receipt, "id" | "userId" | "createdAt" | "updatedAt">) =>
    req<Receipt>(`/receipts/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteReceipt: (id: string) => req<{ ok: boolean }>(`/receipts/${id}`, { method: "DELETE" }),

  // ocr
  ocrReceipt: (imageBase64: string) =>
    req<{
      shopName: string;
      receiptDate: string;
      amount: number;
      category: string;
      paymentMode: string;
      notes: string;
      rawText: string;
    }>("/ocr/receipt", { method: "POST", body: JSON.stringify({ imageBase64 }) }),

  // analytics
  summary: () => req<Summary>("/analytics/summary"),
  monthly: (months = 6) => req<MonthlyPoint[]>(`/analytics/monthly?months=${months}`),
  daily: (days = 7) => req<DailyPoint[]>(`/analytics/daily?days=${days}`),
};
