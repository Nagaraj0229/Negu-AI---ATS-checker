import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, FileText, Fingerprint, ScanSearch, Sparkles, Target, WandSparkles } from "lucide-react";
import { AnimatedCard, ScrollReveal } from "../components/animation";
import { LandingNav } from "../components/landing-nav";
import { SceneContainer } from "../components/scene/scene-container";
import { Button } from "../components/ui/button";

const plannedTools = [
  { title: "Resume intelligence", description: "Clear, source-backed guidance for telling your experience well.", icon: WandSparkles, tone: "violet" },
  { title: "Transparent ATS review", description: "A readable breakdown that explains each score category.", icon: ScanSearch, tone: "blue" },
  { title: "Role-specific focus", description: "See where your experience aligns with a role description.", icon: Target, tone: "pink" },
];

const roadmap = [
  { label: "Bring your story", title: "Start with your resume", copy: "Add an existing PDF or DOCX when upload becomes available. Your original remains the source of truth.", icon: FileText },
  { label: "Review what matters", title: "Understand the suggestions", copy: "Explore evidence-backed suggestions and decide what fits. Negu AI won’t silently rewrite your story.", icon: Fingerprint },
  { label: "Make it yours", title: "Create a focused version", copy: "Shape a professional, ATS-friendly version for the opportunities you choose.", icon: Sparkles },
];

export default function HomePage() {
  return <main className="landing-shell">
    <div className="landing-grain" aria-hidden="true" />
    <LandingNav />
    <section className="hero-section">
      <div className="hero-copy">
        <p className="eyebrow"><span className="eyebrow-star">✦</span> A QUIETER WAY TO MOVE FORWARD</p>
        <h1>Your experience,<br /><span>in a clearer light.</span></h1>
        <p className="hero-lead">A private workspace for your next resume chapter. Local AI guidance and transparent ATS review are planned for a future release.</p>
        <div className="hero-buttons"><Button asChild size="lg"><Link href="/register">Start for free <ArrowUpRight size={17} /></Link></Button><Link className="hero-secondary" href="#how-it-works">Explore the approach <ArrowDown size={15} /></Link></div>
        <div className="hero-proof"><span><Check size={14} /> Human-reviewed changes</span><span><Check size={14} /> Local-first by design</span></div>
      </div>
      <SceneContainer className="hero-scene" variant="hero" />
      <p className="hero-scene-label"><span className="pulse-dot" /> Product preview · Concept interface</p>
      <div className="hero-scroll-hint">SCROLL TO EXPLORE <ArrowDown size={12} /></div>
    </section>

    <section aria-label="Product principles" className="principle-strip">
      <div><span className="principle-icon"><Fingerprint size={16} /></span><span><strong>Your facts lead.</strong><small>Suggestions trace back to your story.</small></span></div>
      <div><span className="principle-icon"><ScanSearch size={16} /></span><span><strong>Clarity over mystery.</strong><small>Understand what a score means.</small></span></div>
      <div><span className="principle-icon"><Sparkles size={16} /></span><span><strong>Private by default.</strong><small>Local AI is the planned default.</small></span></div>
    </section>

    <section className="feature-section" id="features">
      <ScrollReveal><div className="section-heading landing-heading"><div><p className="eyebrow">A CAREFUL APPROACH</p><h2>Good work deserves<br /><span>a clear story.</span></h2></div><p>Negu AI is being built to help you present the experience you already have—with thoughtful tools you can understand and control.</p></div></ScrollReveal>
      <div className="feature-grid">{plannedTools.map(({ title, description, icon: Icon, tone }, index) => <ScrollReveal delay={index * 0.08} key={title}><AnimatedCard className={`feature-card feature-${tone}`}><div className="feature-card-top"><span className="feature-icon"><Icon aria-hidden="true" size={20} /></span><span className="soon"><span /> Planned</span></div><span className="feature-index">0{index + 1} / 03</span><h3>{title}</h3><p>{description}</p><span className="feature-arrow"><ArrowUpRight size={16} /></span></AnimatedCard></ScrollReveal>)}</div>
    </section>

    <section className="how-section" id="how-it-works">
      <ScrollReveal><div className="how-heading"><p className="eyebrow">BUILT AROUND YOUR DECISIONS</p><h2>A thoughtful process,<br /><span>from first draft onward.</span></h2><p>These are planned steps, not features available in this release.</p></div></ScrollReveal>
      <div className="how-grid">{roadmap.map(({ label, title, copy, icon: Icon }, index) => <ScrollReveal delay={index * 0.09} key={title}><article className="how-card"><div className="how-line"><span className="how-step">0{index + 1}</span><span className="how-connector" /></div><span className="how-icon"><Icon size={19} /></span><span className="how-label">{label}</span><h3>{title}</h3><p>{copy}</p></article></ScrollReveal>)}</div>
    </section>

    <section className="coming-section" id="coming-soon">
      <div className="coming-orb" aria-hidden="true"><span /></div><div className="coming-copy"><p className="eyebrow">ON THE ROADMAP</p><h2>Thoughtful tools.<br /><span>When they’re ready.</span></h2><p>Resume upload, guided editing, ATS analysis, job matching and export are planned for upcoming phases. We’ll keep each step reviewable and grounded in your real experience.</p><Link className="inline-link" href="/register">Create your private workspace <ArrowRight size={15} /></Link></div>
      <div className="coming-list"><span><Check size={14} /> Resume upload and parsing</span><span><Check size={14} /> Evidence-backed AI suggestions</span><span><Check size={14} /> Category-wise ATS review</span><span><Check size={14} /> DOCX and PDF downloads</span></div>
    </section>

    <footer className="landing-footer"><Link className="brand" href="/"><span className="brand-mark">N</span><span>negu<span className="brand-accent">.ai</span></span></Link><span>Resume intelligence, with your story at the center.</span><div><Link href="/login">Sign in</Link><Link href="/register">Get started <ArrowUpRight size={13} /></Link></div></footer>
  </main>;
}
