import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { AuthForm } from "./auth-form";
import { PageTransition } from "./animation";


export function AuthExperience({ mode }: { mode: "login" | "register" }) {
  return <main className="auth-experience">
    <div className="auth-background" aria-hidden="true" />
    <Link className="auth-home-link" href="/"><ArrowLeft size={16} /> Back to Negu</Link>
    <PageTransition className="auth-content"><AuthForm mode={mode} /><div className="auth-assurance"><ShieldCheck aria-hidden="true" size={15} /> Your sign-in is protected with encrypted, local-first sessions.</div></PageTransition>
    <div aria-hidden="true" className="auth-brand-lockup"><span className="brand-mark">N</span><span>negu<span className="brand-accent">.ai</span></span></div>
  </main>;
}
