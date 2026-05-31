import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { storage } from "@/src/utils/storage";
import { uid } from "@/src/utils/format";
import { buildDemoData } from "@/src/utils/seed";
import { useAuth } from "./AuthContext";

export type Transaction = {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  paymentMode: string;
  date: string;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Budget = {
  id: string;
  year: number;
  month: number;
  totalBudget: number;
  categoryBudgets: Record<string, number>;
};

export type Bill = {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
  repeatType: "weekly" | "monthly" | "yearly";
  isPaid: boolean;
  createdAt: string;
  notify?: boolean;
};

export type SavingGoal = {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  createdAt: string;
};

export type Settings = {
  currency: string;
  currencySymbol: string;
  pinEnabled: boolean;
  pin?: string;
};

type DataContextValue = {
  transactions: Transaction[];
  budgets: Budget[];
  bills: Bill[];
  goals: SavingGoal[];
  settings: Settings;
  loading: boolean;

  addTransaction: (t: Omit<Transaction, "id">) => Promise<void>;
  updateTransaction: (id: string, patch: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  upsertBudget: (b: Omit<Budget, "id"> & { id?: string }) => Promise<void>;

  addBill: (b: Omit<Bill, "id" | "createdAt">) => Promise<void>;
  updateBill: (id: string, patch: Partial<Bill>) => Promise<void>;
  deleteBill: (id: string) => Promise<void>;

  addGoal: (g: Omit<SavingGoal, "id" | "createdAt">) => Promise<void>;
  updateGoal: (id: string, patch: Partial<SavingGoal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  addToGoal: (id: string, amount: number) => Promise<void>;

  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  resetAll: () => Promise<void>;
  seedDemo: () => Promise<void>;
};

const DataContext = createContext<DataContextValue | undefined>(undefined);

const DEFAULT_SETTINGS: Settings = {
  currency: "INR",
  currencySymbol: "₹",
  pinEnabled: false,
};

function keyOf(userId: string) {
  return {
    tx: `moneycare.${userId}.transactions`,
    bud: `moneycare.${userId}.budgets`,
    bills: `moneycare.${userId}.bills`,
    goals: `moneycare.${userId}.goals`,
    settings: `moneycare.${userId}.settings`,
    seeded: `moneycare.${userId}.seeded`,
  };
}

async function loadList<T>(key: string): Promise<T[]> {
  const raw = await storage.getItem<string>(key, "");
  if (!raw) return [];
  try {
    return JSON.parse(raw) as T[];
  } catch {
    return [];
  }
}

async function saveList<T>(key: string, list: T[]) {
  await storage.setItem(key, JSON.stringify(list));
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [goals, setGoals] = useState<SavingGoal[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const keys = user ? keyOf(user.userId) : null;

  useEffect(() => {
    (async () => {
      if (!user || !keys) {
        setTransactions([]);
        setBudgets([]);
        setBills([]);
        setGoals([]);
        setSettings(DEFAULT_SETTINGS);
        setLoading(false);
        return;
      }
      setLoading(true);
      const seeded = await storage.getItem<boolean>(keys.seeded, false);
      if (!seeded) {
        const demo = buildDemoData();
        await saveList(keys.tx, demo.transactions);
        await saveList(keys.bud, demo.budgets);
        await saveList(keys.bills, demo.bills);
        await saveList(keys.goals, demo.goals);
        await storage.setItem(keys.seeded, true);
      }
      const [tx, bud, bl, gl] = await Promise.all([
        loadList<Transaction>(keys.tx),
        loadList<Budget>(keys.bud),
        loadList<Bill>(keys.bills),
        loadList<SavingGoal>(keys.goals),
      ]);
      const rawS = await storage.getItem<string>(keys.settings, "");
      let st = DEFAULT_SETTINGS;
      if (rawS) {
        try {
          st = { ...DEFAULT_SETTINGS, ...JSON.parse(rawS) };
        } catch {}
      }
      setTransactions(tx);
      setBudgets(bud);
      setBills(bl);
      setGoals(gl);
      setSettings(st);
      setLoading(false);
    })();
  }, [user?.userId]);

  const persistTx = async (next: Transaction[]) => {
    setTransactions(next);
    if (keys) await saveList(keys.tx, next);
  };
  const persistBud = async (next: Budget[]) => {
    setBudgets(next);
    if (keys) await saveList(keys.bud, next);
  };
  const persistBills = async (next: Bill[]) => {
    setBills(next);
    if (keys) await saveList(keys.bills, next);
  };
  const persistGoals = async (next: SavingGoal[]) => {
    setGoals(next);
    if (keys) await saveList(keys.goals, next);
  };
  const persistSettings = async (next: Settings) => {
    setSettings(next);
    if (keys) await storage.setItem(keys.settings, JSON.stringify(next));
  };

  const value: DataContextValue = {
    transactions,
    budgets,
    bills,
    goals,
    settings,
    loading,
    addTransaction: async (t) => {
      const now = new Date().toISOString();
      const newT: Transaction = { id: uid("tx"), ...t, createdAt: now, updatedAt: now };
      await persistTx([newT, ...transactions]);
    },
    updateTransaction: async (id, patch) => {
      const next = transactions.map((t) =>
        t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t,
      );
      await persistTx(next);
    },
    deleteTransaction: async (id) => {
      await persistTx(transactions.filter((t) => t.id !== id));
    },
    upsertBudget: async (b) => {
      const existing = budgets.find(
        (x) => x.year === b.year && x.month === b.month && (!b.id || x.id === b.id),
      );
      if (existing) {
        const next = budgets.map((x) => (x.id === existing.id ? { ...existing, ...b, id: existing.id } : x));
        await persistBud(next);
      } else {
        const newB: Budget = { id: uid("bud"), ...(b as Omit<Budget, "id">) };
        await persistBud([newB, ...budgets]);
      }
    },
    addBill: async (b) => {
      const newB: Bill = { id: uid("bill"), createdAt: new Date().toISOString(), ...b };
      await persistBills([newB, ...bills]);
    },
    updateBill: async (id, patch) => {
      await persistBills(bills.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    },
    deleteBill: async (id) => {
      await persistBills(bills.filter((b) => b.id !== id));
    },
    addGoal: async (g) => {
      const newG: SavingGoal = { id: uid("goal"), createdAt: new Date().toISOString(), ...g };
      await persistGoals([newG, ...goals]);
    },
    updateGoal: async (id, patch) => {
      await persistGoals(goals.map((g) => (g.id === id ? { ...g, ...patch } : g)));
    },
    deleteGoal: async (id) => {
      await persistGoals(goals.filter((g) => g.id !== id));
    },
    addToGoal: async (id, amount) => {
      await persistGoals(
        goals.map((g) => (g.id === id ? { ...g, currentAmount: Math.max(0, g.currentAmount + amount) } : g)),
      );
    },
    updateSettings: async (patch) => {
      await persistSettings({ ...settings, ...patch });
    },
    resetAll: async () => {
      if (!keys) return;
      await Promise.all([
        saveList(keys.tx, []),
        saveList(keys.bud, []),
        saveList(keys.bills, []),
        saveList(keys.goals, []),
      ]);
      setTransactions([]);
      setBudgets([]);
      setBills([]);
      setGoals([]);
    },
    seedDemo: async () => {
      if (!keys) return;
      const demo = buildDemoData();
      await Promise.all([
        saveList(keys.tx, demo.transactions),
        saveList(keys.bud, demo.budgets),
        saveList(keys.bills, demo.bills),
        saveList(keys.goals, demo.goals),
      ]);
      setTransactions(demo.transactions as Transaction[]);
      setBudgets(demo.budgets as Budget[]);
      setBills(demo.bills as Bill[]);
      setGoals(demo.goals as SavingGoal[]);
    },
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be inside DataProvider");
  return ctx;
}
