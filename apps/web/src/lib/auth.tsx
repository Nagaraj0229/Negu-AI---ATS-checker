"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type User = { id: string; name: string; email: string; createdAt: string };
type AuthContextValue = {
  user: User | null;
  ready: boolean;
  error: string;
  login(email: string, password: string): Promise<void>;
  register(name: string, email: string, password: string): Promise<string>;
  logout(all?: boolean): Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [csrf, setCsrf] = useState("");
  const [error, setError] = useState("");

  const initializeCsrf = useCallback(async () => {
    const response = await fetch(`${API}/auth/csrf`, { credentials: "include", cache: "no-store" });
    if (!response.ok) throw new Error("Could not establish a secure connection to the local API.");
    const data = (await response.json()) as { csrfToken: string };
    setCsrf(data.csrfToken);
    return data.csrfToken;
  }, []);

  const send = useCallback(async (path: string, body?: unknown, token = "") => {
    const request = (csrfToken: string) => fetch(`${API}${path}`, {
      method: body === undefined ? "GET" : "POST",
      credentials: "include",
      cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let response = await request(token);
    if (body !== undefined && response.status === 403) {
      const failure = await response.clone().json().catch(() => ({})) as { message?: string };
      if (failure.message === "Invalid request security token.") {
        response = await request(await initializeCsrf());
      }
    }
    if (!response.ok) {
      const payload = await response.json().catch(() => ({})) as { message?: string };
      throw new Error(payload.message ?? "The request could not be completed.");
    }
    if (response.status === 204) return {};
    return response.json() as Promise<{ user?: User; message?: string }>;
  }, [initializeCsrf]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = await initializeCsrf();
        try {
          const me = await send("/auth/me");
          if (active) setUser(me.user ?? null);
        } catch {
          try {
            const refreshed = await send("/auth/refresh", {}, token);
            if (active) setUser(refreshed.user ?? null);
          } catch {
            if (active) setUser(null);
          }
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "The local API is unavailable.");
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => { active = false; };
  }, [initializeCsrf, send]);

  const login = useCallback(async (email: string, password: string) => {
    setError("");
    const token = csrf || await initializeCsrf();
    const result = await send("/auth/login", { email, password }, token);
    setUser(result.user ?? null);
  }, [csrf, initializeCsrf, send]);

  const register = useCallback(async (name: string, email: string, password: string) => {
    setError("");
    const token = csrf || await initializeCsrf();
    const result = await send("/auth/register", { name, email, password }, token);
    return result.message ?? "Please sign in to continue.";
  }, [csrf, initializeCsrf, send]);

  const logout = useCallback(async (all = false) => {
    setError("");
    const token = csrf || await initializeCsrf();
    await send(all ? "/auth/logout-all" : "/auth/logout", {}, token);
    setUser(null);
  }, [csrf, initializeCsrf, send]);

  const value = useMemo(() => ({ user, ready, error, login, register, logout }), [user, ready, error, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
