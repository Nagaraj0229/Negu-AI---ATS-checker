"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useAuth } from "../lib/auth";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { login, register } = useAuth();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      if (isRegister) {
        const result = await register(String(data.get("name")), String(data.get("email")), String(data.get("password")));
        setMessage(result);
      } else {
        await login(String(data.get("email")), String(data.get("password")));
        router.replace("/dashboard");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to complete the request.");
    } finally { setBusy(false); }
  }

  return <section className="auth-card">
    <Link className="brand" href="/">NEGU <span>AI</span></Link>
    <p className="eyebrow">PRIVATE BY DESIGN · LOCAL AI</p>
    <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
    <p className="muted">{isRegister ? "Start organizing your resume workspace." : "Sign in to continue to your workspace."}</p>
    <form className="form" onSubmit={submit}>
      {isRegister && <label>Full name<input name="name" autoComplete="name" minLength={2} maxLength={100} required /></label>}
      <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      <label>Password<input name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 12 : 1} maxLength={128} required />{isRegister && <small>Use at least 12 characters.</small>}</label>
      {error && <p className="notice error" role="alert">{error}</p>}
      {message && <p className="notice" role="status">{message} <Link href="/login">Sign in</Link></p>}
      <button className="button primary full" disabled={busy}>{busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}</button>
    </form>
    <p className="switch-auth">{isRegister ? "Already have an account?" : "New to Negu AI?"} <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create account"}</Link></p>
  </section>;
}
