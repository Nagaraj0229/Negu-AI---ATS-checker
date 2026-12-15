"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FactCategorySchema, type FactCategory } from "@negu/contracts";
import { PageTransition } from "./animation";
import { AppSidebar } from "./app-sidebar";
import { Protected } from "./protected";
import { ThemeToggle } from "./theme-toggle";
import { candidateRequest as request, versionPath, type Fact, type History, type Version, type Diff } from "../lib/candidate";
import { resumeRequest, type ResumeList } from "../lib/resumes";

const categories = FactCategorySchema.options;
const details: Record<FactCategory,string[]> = {
  PERSONAL: ["name"], CONTACT: ["kind"], SUMMARY: [], EXPERIENCE: ["employer","title","start","end","location","description"],
  SKILL: ["level"], EDUCATION: ["institution","qualification","field","start","end"], PROJECT: ["role","url","description"],
  CERTIFICATION: ["issuer","date","url"], ACHIEVEMENT: ["date","description"], LANGUAGE: ["proficiency"], LINK: ["label"], SECTION: []
};
const label = (s: string) => s.toLowerCase().replaceAll("_", " ").replace(/^./, c => c.toUpperCase());
const errorText = (e: unknown) => e instanceof Error ? e.message : "Request failed.";
export function CandidateShell({ title, children }: { title: string; children: React.ReactNode }) {
  return <Protected><div className="app-shell"><AppSidebar /><main className="workspace">
    <header className="workspace-top"><div><Link href="/dashboard">Workspace</Link> / {title}</div><ThemeToggle /></header>
    <PageTransition className="resume-workspace">{children}</PageTransition>
  </main></div></Protected>;
}
export function CandidateProfile() {
  const [facts, setFacts] = useState<Fact[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [resumes, setResumes] = useState<{id:string; name:string}[]>([]);
  const [resumeId, setResumeId] = useState("");
  const [category, setCategory] = useState<FactCategory>("SKILL");
  const [value, setValue] = useState("");
  const [fields, setFields] = useState<Record<string,string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  async function load() {
    const [p, f, r] = await Promise.all([request<{displayName:string|null}>("/candidate-profile"),
      request<Fact[]>("/candidate-profile/facts"), resumeRequest<ResumeList>("?limit=100")]);
    setDisplayName(p.displayName ?? ""); setFacts(f); setResumes(r.items.filter(x => x.status === "COMPLETED")); setLoaded(true);
  }
  useEffect(() => { void load().catch(e => setError(errorText(e))); }, []);
  async function action(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try { await fn(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  }
  async function reloadFacts() { setFacts(await request<Fact[]>("/candidate-profile/facts")); }
  function reset() { setEditing(null); setValue(""); setFields({}); setCategory("SKILL"); }
  function edit(f: Fact) {
    setEditing(f.id); setCategory(f.category); setValue(f.value); setFields(f.details);
    document.getElementById("fact-editor")?.scrollIntoView({ block: "start" });
  }
  function save() {
    void action(async () => {
      const body = { category, value, details: Object.fromEntries(Object.entries(fields).filter(([,v]) => v.trim())) };
      await request("/candidate-profile/facts" + (editing ? "/" + editing : ""), editing ? "PATCH" : "POST", body);
      reset(); await reloadFacts(); setNotice("Fact saved.");
    });
  }
  return <CandidateShell title="Candidate profile">
    <div className="resume-heading"><div><p className="eyebrow">PRIVATE WORKSPACE</p><h1>Candidate profile</h1>
      <p>Review your facts and the evidence behind them.</p></div></div>
    {error && <p className="notice error" role="alert">{error}</p>}{notice && <p className="notice" role="status">{notice}</p>}
    {!loaded && !error && <p role="status">Loading profile…</p>}
    <section className="resume-tile"><h2>Profile details</h2>
      <form className="candidate-form" onSubmit={e => { e.preventDefault(); void action(async () => {
        await request("/candidate-profile", "PATCH", { displayName: displayName.trim() || null }); setNotice("Profile saved.");
      }); }}>
        <label>Display name <input maxLength={160} value={displayName} onChange={e => setDisplayName(e.target.value)} /></label>
        <button className="button secondary" disabled={busy}>Save profile</button>
      </form></section>
    <section className="resume-tile"><h2>Import source suggestions</h2>
      <p>Import supported contact details, links and section headings from a processed resume. Review each suggestion before using it.</p>
      <form className="candidate-form" onSubmit={e => { e.preventDefault(); void action(async () => {
        const result = await request<{added:number}>("/candidate-profile/imports/" + encodeURIComponent(resumeId), "POST");
        await reloadFacts(); setNotice(result.added + " suggestions imported.");
      }); }}>
        <label>Processed resume <select required value={resumeId} onChange={e => setResumeId(e.target.value)}>
          <option value="">Select a resume</option>{resumes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select></label><button className="button secondary" disabled={busy || !resumeId}>Import suggestions</button>
      </form></section>
    <section className="resume-tile" id="fact-editor"><h2>{editing ? "Correct fact" : "Add a fact"}</h2>
      <form className="candidate-form" onSubmit={e => { e.preventDefault(); save(); }}>
        <label>Category <select value={category} onChange={e => { setCategory(e.target.value as FactCategory); setFields({}); }}>
          {categories.map(c => <option key={c} value={c}>{label(c)}</option>)}</select></label>
        <label>Fact <textarea required maxLength={4000} value={value} onChange={e => setValue(e.target.value)} /></label>
        {details[category].map(k => <label key={k}>{label(k)} <input maxLength={4000} value={fields[k] ?? ""}
          onChange={e => setFields(f => ({...f, [k]: e.target.value}))} /></label>)}
        <div className="resume-actions"><button className="button primary" disabled={busy || !value.trim()}>{editing ? "Save correction" : "Add fact"}</button>
          {editing && <button type="button" onClick={reset}>Cancel</button>}</div>
      </form></section>
    <section className="resume-tile"><h2>Facts and evidence</h2>
      {!facts.length && <p>No facts yet. Add a fact or import suggestions above.</p>}
      {categories.filter(c => facts.some(f => f.category === c)).map(c => <div className="fact-group" key={c}>
        <h3>{label(c)}</h3>{facts.filter(f => f.category === c).map(f => <article className="fact-row" key={f.id}>
          <strong>{f.value}</strong><p>{label(f.status)}</p>
          {Object.entries(f.details).map(([k,v]) => <p key={k}>{label(k)} · {v}</p>)}
          <div className="resume-actions">
            <button disabled={busy || f.status === "REJECTED"} onClick={() => void action(async () => {
              await request("/candidate-profile/facts/" + f.id + "/confirm", "POST"); await reloadFacts();
            })}>Confirm</button>
            <button disabled={busy} onClick={() => edit(f)}>Correct</button>
            <button disabled={busy || f.status === "REJECTED"} onClick={() => void action(async () => {
              await request("/candidate-profile/facts/" + f.id + "/reject", "POST"); await reloadFacts();
            })}>Reject</button>
            <button aria-expanded={sourceId === f.id} onClick={() => setSourceId(sourceId === f.id ? null : f.id)}>Evidence</button>
          </div>
          {sourceId === f.id && <div>{f.sources.map(s => <div key={s.id}><p>{label(s.type)}
            {s.page !== null && " · Page " + s.page}{s.ocrPageConfidence !== null && " · OCR page confidence " + s.ocrPageConfidence}</p>
            {s.quote && <blockquote>{s.quote}</blockquote>}
            {s.resumeId && <Link href={"/resumes/" + s.resumeId}>View source resume</Link>}</div>)}</div>}
        </article>)}</div>)}
    </section>
  </CandidateShell>;
}
