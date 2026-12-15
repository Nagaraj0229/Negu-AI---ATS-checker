"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "../lib/auth";

export function Protected({ children }: { children: React.ReactNode }) {
  const { user, ready, error } = useAuth();
  const router = useRouter();
  useEffect(() => { if (ready && !user) router.replace("/login"); }, [ready, user, router]);
  if (!ready || !user) return <main className="loading-shell"><p>{error || "Checking your secure session…"}</p></main>;
  return children;
}
