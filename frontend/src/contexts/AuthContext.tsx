import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { storage } from "@/src/utils/storage";
import { simpleHash, uid } from "@/src/utils/format";

export type AuthUser = {
  userId: string;
  name: string;
  email: string;
  picture?: string | null;
  provider: "email" | "google";
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  signupEmail: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginAsGoogleUser: (u: AuthUser, token?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<AuthUser>) => Promise<void>;
  hasOnboarded: boolean;
  markOnboarded: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const USERS_KEY = "moneycare.users";
const CURRENT_USER_KEY = "moneycare.current_user_id";
const ONBOARD_KEY = "moneycare.onboarded";
const GOOGLE_TOKEN_KEY = "moneycare.google_token";

type StoredUser = AuthUser & { passwordHash?: string };

async function loadUsers(): Promise<StoredUser[]> {
  const raw = await storage.getItem<string>(USERS_KEY, "");
  if (!raw) return [];
  try {
    return JSON.parse(raw) as StoredUser[];
  } catch {
    return [];
  }
}

async function saveUsers(users: StoredUser[]) {
  await storage.setItem(USERS_KEY, JSON.stringify(users));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasOnboarded, setHasOnboarded] = useState(false);

  useEffect(() => {
    (async () => {
      const onb = await storage.getItem<boolean>(ONBOARD_KEY, false);
      setHasOnboarded(!!onb);
      const currentId = await storage.getItem<string>(CURRENT_USER_KEY, "");
      if (currentId) {
        const users = await loadUsers();
        const found = users.find((u) => u.userId === currentId);
        if (found) {
          const { passwordHash, ...pub } = found;
          setUser(pub);
        }
      }
      setLoading(false);
    })();
  }, []);

  const signupEmail: AuthContextValue["signupEmail"] = async (name, email, password) => {
    const normalized = email.trim().toLowerCase();
    if (!name.trim()) return { ok: false, error: "Name is required" };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return { ok: false, error: "Invalid email" };
    if (password.length < 6) return { ok: false, error: "Password must be at least 6 characters" };
    const users = await loadUsers();
    if (users.find((u) => u.email === normalized)) {
      return { ok: false, error: "An account with this email already exists" };
    }
    const newUser: StoredUser = {
      userId: uid("u"),
      name: name.trim(),
      email: normalized,
      provider: "email",
      passwordHash: simpleHash(password),
    };
    users.push(newUser);
    await saveUsers(users);
    await storage.setItem(CURRENT_USER_KEY, newUser.userId);
    const { passwordHash, ...pub } = newUser;
    setUser(pub);
    return { ok: true };
  };

  const loginEmail: AuthContextValue["loginEmail"] = async (email, password) => {
    const normalized = email.trim().toLowerCase();
    const users = await loadUsers();
    const found = users.find((u) => u.email === normalized && u.provider === "email");
    if (!found) return { ok: false, error: "No account found with this email" };
    if (found.passwordHash !== simpleHash(password)) return { ok: false, error: "Incorrect password" };
    await storage.setItem(CURRENT_USER_KEY, found.userId);
    const { passwordHash, ...pub } = found;
    setUser(pub);
    return { ok: true };
  };

  const loginAsGoogleUser: AuthContextValue["loginAsGoogleUser"] = async (u, token) => {
    const users = await loadUsers();
    const idx = users.findIndex((x) => x.email === u.email);
    if (idx === -1) {
      users.push({ ...u });
    } else {
      users[idx] = { ...users[idx], ...u, provider: "google" };
    }
    await saveUsers(users);
    await storage.setItem(CURRENT_USER_KEY, u.userId);
    if (token) await storage.secureSet(GOOGLE_TOKEN_KEY, token);
    setUser(u);
  };

  const logout = async () => {
    await storage.removeItem(CURRENT_USER_KEY);
    await storage.secureRemove(GOOGLE_TOKEN_KEY);
    setUser(null);
  };

  const updateProfile = async (patch: Partial<AuthUser>) => {
    if (!user) return;
    const users = await loadUsers();
    const idx = users.findIndex((u) => u.userId === user.userId);
    if (idx === -1) return;
    users[idx] = { ...users[idx], ...patch };
    await saveUsers(users);
    const { passwordHash, ...pub } = users[idx];
    setUser(pub);
  };

  const markOnboarded = async () => {
    await storage.setItem(ONBOARD_KEY, true);
    setHasOnboarded(true);
  };

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, signupEmail, loginEmail, loginAsGoogleUser, logout, updateProfile, hasOnboarded, markOnboarded }),
    [user, loading, hasOnboarded],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
