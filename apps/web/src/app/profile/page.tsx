"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CalendarDays, Mail, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { AppSidebar } from "../../components/app-sidebar";
import { PageTransition } from "../../components/animation";
import { Protected } from "../../components/protected";
import { ThemeToggle } from "../../components/theme-toggle";

function ProfileContent() {
  const { user } = useAuth();
  const date = user ? new Date(user.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : "—";
  return <div className="app-shell"><AppSidebar /><main className="workspace"><header className="workspace-top"><div><Link className="back-link" href="/dashboard"><ArrowLeft size={15} /> Overview</Link><span className="breadcrumb-divider">/</span><span>Settings</span></div><div className="workspace-actions"><ThemeToggle /><span className="account-chip">ACCOUNT</span></div></header><PageTransition><section className="profile-header"><p className="eyebrow">YOUR ACCOUNT</p><h1>Profile & preferences</h1><p>Your account information and privacy settings.</p></section><section className="profile-card"><div className="profile-avatar">{user?.name.slice(0, 1).toUpperCase()}</div><div className="profile-detail"><span className="field-label"><UserRound size={13} /> FULL NAME</span><p>{user?.name}</p></div><div className="profile-detail"><span className="field-label"><Mail size={13} /> EMAIL ADDRESS</span><p>{user?.email}</p></div><div className="profile-detail"><span className="field-label"><CalendarDays size={13} /> MEMBER SINCE</span><p>{date}</p></div></section><section className="privacy-card"><span className="privacy-card-icon"><ShieldCheck size={20} /></span><div><h2>Private by design</h2><p>Your passwords are never displayed here. Your resume information stays in your workspace.</p></div><span className="privacy-card-tag">SECURE ACCOUNT</span></section><section className="settings-next"><div><p className="eyebrow">PREFERENCES</p><h2>More control, coming soon.</h2><p>Workspace preferences and session controls will be available in a future update.</p></div><span className="soon"><span /> Coming soon</span></section><footer className="app-footer"><span>NEGU AI</span><span>Private workspace</span><Link href="/dashboard">Return to overview <ArrowUpRight size={13} /></Link></footer></PageTransition></main></div>;
}
export default function ProfilePage() { return <Protected><ProfileContent /></Protected>; }
