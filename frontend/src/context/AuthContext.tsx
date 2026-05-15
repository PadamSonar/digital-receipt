import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { storage } from "@/src/utils/storage";
import { api, TOKEN_KEY, User } from "@/src/lib/api";

type AuthContextValue = {
  user: User | null;
  token: string | null;
  loading: boolean;
  signup: (fullName: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setUserLocal: (u: User) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const persistToken = async (t: string | null) => {
    if (t) {
      await storage.secureSet(TOKEN_KEY, t);
    } else {
      await storage.secureRemove(TOKEN_KEY);
    }
  };

  const refresh = useCallback(async () => {
    try {
      const u = await api.me();
      setUser(u);
    } catch {
      setUser(null);
      setToken(null);
      await persistToken(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const t = await storage.secureGet(TOKEN_KEY, "");
      if (t && typeof t === "string") {
        setToken(t);
        try {
          const u = await api.me();
          setUser(u);
        } catch {
          setToken(null);
          await persistToken(null);
        }
      }
      setLoading(false);
    })();
  }, []);

  const signup = async (fullName: string, email: string, password: string) => {
    const res = await api.signup(fullName, email, password);
    await persistToken(res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const login = async (email: string, password: string) => {
    const res = await api.login(email, password);
    await persistToken(res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const logout = async () => {
    await persistToken(null);
    setToken(null);
    setUser(null);
  };

  const setUserLocal = (u: User) => setUser(u);

  return (
    <AuthContext.Provider value={{ user, token, loading, signup, login, logout, refresh, setUserLocal }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
