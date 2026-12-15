"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BarChart3, FileText, LayoutGrid, Sparkles, Target, WandSparkles } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { AppSidebar } from "../../components/app-sidebar";
import { AnimatedCard, PageTransition, ScrollReveal } from "../../components/animation";
import { Protected } from "../../components/protected";
import { ThemeToggle } from "../../components/theme-toggle";
import { Button } from "../../components/ui/button";

const tools = [
  { id: "resumes", title: "My resumes", description: "Your resume library and versions will live here.", icon: FileText, color: "violet" },
  { id: "builder", title: "Resume builder", description: "Improve your story with clear, source-backed guidance.", icon: WandSparkles, color: "blue" },
  { id: "ats", title: "ATS checker", description: "Understand a transparent, category-by-category score.", icon: BarChart3, color: "pink" },
  { id: "job-match", title: "Job match", description: "Compare a resume with a specific role.", icon: Target, color: "cyan" },
  { id: "templates", title: "Templates", description: "Choose an ATS-friendly layout that fits your goals.", icon: LayoutGrid, color: "amber" },
];

function DashboardContent() {
  const { user } = useAuth();
  const firstName = user?.name.trim().split(/\s+/)[0] || "there";
  return <div className="app-shell">
    <AppSidebar />
    <main className="workspace">
      <header className="workspace-top">
        <div><span className="breadcrumb-muted">Workspace</span><span className="breadcrumb-divider">/</span><span>Overview</span></div>
        <div className="workspace-actions"><ThemeToggle /><Link href="/profile" className="avatar" aria-label="Open your account settings">{user?.name.slice(0, 1).toUpperCase()}</Link></div>
      </header>
      <PageTransition>
        <section className="dashboard-welcome">
          <div className="welcome-copy"><p className="eyebrow"><span className="eyebrow-star">✦</span> YOUR PRIVATE RESUME WORKSPACE</p><h1>Make room for your <em>next chapter.</em></h1><p className="welcome-lead">Welcome back, {firstName}. Your workspace is ready whenever you are.</p><div className="welcome-actions"><Button disabled className="coming-action">Create a resume <span className="soon-pill">Coming soon</span></Button><span className="privacy-note"><span className="privacy-dot" /> Your information stays yours</span></div></div>
          <div aria-hidden="true" className="welcome-art"><span className="art-orbit orbit-one" /><span className="art-orbit orbit-two" /><span className="art-core"><Sparkles size={32} /></span><span className="art-spark spark-one">✦</span><span className="art-spark spark-two">✧</span></div>
        </section>
        <section aria-label="Workspace summary" className="summary-grid">
          <article><span className="summary-icon"><FileText size={16} /></span><span className="summary-label">RESUME VERSIONS</span><strong>None yet</strong><p>Your library is ready for your first resume.</p></article>
          <article><span className="summary-icon summary-blue"><BarChart3 size={16} /></span><span className="summary-label">ATS SCORE</span><strong>Not calculated</strong><p>Scores appear after a resume analysis.</p></article>
          <article><span className="summary-icon summary-pink"><Sparkles size={16} /></span><span className="summary-label">RECENT ACTIVITY</span><strong>Nothing yet</strong><p>Your workspace has no activity to show.</p></article>
        </section>
        <section className="tools-section" id="coming-soon">
          <div className="section-heading"><div><p className="eyebrow">YOUR TOOLKIT</p><h2>A little more clarity, step by step.</h2></div><span className="count-label">IN THE WORKS <span className="count-spark">✦</span></span></div>
          <div className="tool-grid">{tools.map(({ id, title, description, icon: Icon, color }, index) => <ScrollReveal delay={index * 0.055} key={id}><AnimatedCard className={`tool-card tool-${color}`} id={id}><div className="card-top"><span className="tool-icon"><Icon aria-hidden="true" size={18} /></span><span className="soon"><span /> Coming soon</span></div><p className="card-number">0{index + 1} <span>/ 05</span></p><h3>{title}</h3><p className="tool-copy">{description}</p><span className="card-action">Planned for a future update <ArrowUpRight size={14} /></span></AnimatedCard></ScrollReveal>)}</div>
        </section>
        <section className="note-panel"><span className="note-spark">✦</span><div><strong>Your experience stays the source of truth.</strong><p>When resume guidance arrives, you’ll review suggestions before anything changes.</p></div><span className="note-lock">PRIVATE BY DESIGN</span></section>
        <footer className="app-footer"><span>NEGU AI</span><span>Thoughtful tools for your next step.</span><Link href="/profile">Account settings <ArrowUpRight size={13} /></Link></footer>
      </PageTransition>
    </main>
  </div>;
}

export default function DashboardPage() { return <Protected><DashboardContent /></Protected>; }
