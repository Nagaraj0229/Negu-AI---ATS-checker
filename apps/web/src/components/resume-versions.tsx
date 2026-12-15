"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CandidateShell } from "./candidate-workspace";
import { candidateRequest as request, versionPath, type Fact, type History, type Version, type Diff } from "../lib/candidate";

export function ResumeVersions({ id }: { id: string }) {
  const base = versionPath(id);
  const [history, setHistory] = useState<History | null>(null);
  const [facts, setFacts] = useState<Fact[]>([]);

  const [detail, setDetail] = useState<Version | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [diff, setDiff] = useState<Diff | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [restore, setRestore] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    const [h, f] = await Promise.all([request<History>(base), request<Fact[]>("/candidate-profile/facts")]);
    setHistory(h); setFacts(f.filter(x => x.status === "USER_CONFIRMED" || x.status === "USER_CORRECTED"));
    return h;
  }
  useEffect(() => { void load().catch(e => setError(e instanceof Error ? e.message : "Request failed.")); }, [base]);
  async function action(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); } finally { setBusy(false); }
  }
  async function view(v: string) {
    const result = await request<Version>(base + "/" + v);
    setDetail(result);
  }
  return <CandidateShell title="Version history">
    <div className="resume-heading"><div><Link href={"/resumes/" + id}>← Resume details</Link><h1>Version history</h1>
      <p>Keep immutable snapshots and restore earlier content as a new version.</p></div></div>
    {error && <p className="notice error" role="alert">{error}</p>}{notice && <p className="notice" role="status">{notice}</p>}
    {!history && !error && <p role="status">Loading history…</p>}
    {history && <section className="resume-tile"><h2>Versions</h2>
      {!history.versions.length && <><p>Initialize the original extracted snapshot.</p>
        <button disabled={busy} onClick={() => void action(async () => { await request(base + "/initialize", "POST"); await load(); })}>Initialize history</button></>}
      {history.versions.map(v => <article className="fact-row" key={v.id}><strong>v{v.number} · {v.title}</strong>
        <p>{v.description || "No change description"}</p><p>{new Date(v.createdAt).toLocaleString()} · {v.kind.toLowerCase().replaceAll("_", " ")}{history.activeVersionId === v.id ? " · Active" : ""}</p>
        <div className="resume-actions"><button disabled={busy} onClick={() => void action(() => view(v.id))}>View snapshot</button>
          <button disabled={busy || history.activeVersionId === v.id} onClick={() => void action(async () => {
            await request(base + "/active", "PATCH", { versionId: v.id }); await load(); setNotice("Active version updated.");
          })}>Set active</button>
          <button disabled={busy} onClick={() => setRestore(v.id)}>Restore</button></div>
        {restore === v.id && <div role="alert"><p>Restore v{v.number} as a new version?</p><div className="resume-actions">
          <button disabled={busy} onClick={() => void action(async () => {
            await request(base + "/" + v.id + "/restore", "POST", { title: "Restore v" + v.number });
            setRestore(""); await load(); setNotice("Restored as a new version.");
          })}>Confirm restore</button><button onClick={() => setRestore("")}>Cancel</button></div></div>}
      </article>)}
    </section>}
    {detail && <section className="resume-tile"><h2>Snapshot v{detail.number}</h2>
      <pre className="resume-text">{detail.content?.text}</pre>
      {detail.content?.facts.map(f => <p key={f.id}>{f.category} · {f.value}</p>)}
      <button onClick={() => { setText(detail.content?.text ?? ""); setChosen(detail.content?.facts.map(f => f.id).filter(id => facts.some(f => f.id === id)) ?? []); setNotice("Snapshot copied into the new version form."); }}>Copy into editor</button>
      <button onClick={() => { setDetail(null); }}>Close snapshot</button>
    </section>}
    {history && history.versions.length > 1 && <section className="resume-tile"><h2>Compare versions</h2>
      <form className="candidate-form" onSubmit={e => { e.preventDefault(); void action(async () => {
        setDiff(await request<Diff>(base + "/compare?from=" + from + "&to=" + to));
      }); }}>
        {[{ name: "From", value: from, set: setFrom }, { name: "To", value: to, set: setTo }].map(item =>
          <label key={item.name}>{item.name}<select required value={item.value} onChange={e => { item.set(e.target.value); setDiff(null); }}>
            <option value="">Select version</option>{history.versions.map(v => <option key={v.id} value={v.id}>v{v.number} · {v.title}</option>)}
          </select></label>)}
        <button disabled={busy || !from || !to}>Compare</button>
      </form>
      {diff && <><p>{diff.coarse ? "Large documents are compared as whole blocks." : "Line changes"}</p>
        <div className="diff-columns">{(["REMOVED", "ADDED"] as const).map(side => <div key={side}>
          <h3>{side === "REMOVED" ? "From version" : "To version"}</h3>
          <div className="diff-lines">{diff.lines.filter(l => l.kind === side || l.kind === "UNCHANGED").map((l,i) =>
            <div className={"diff-" + l.kind.toLowerCase()} key={i}>{l.text || " "}</div>)}</div></div>)}</div>
        <h3>Fact changes</h3>{diff.facts.filter(f => f.kind !== "UNCHANGED").map((f,i) =>
          <p key={i}>{f.kind} · {f.before?.value}{f.kind === "MODIFIED" && " → "}{f.after?.value}</p>)}</>}
    </section>}
    {history && <section className="resume-tile"><h2>Create a version</h2>
      <p>Enter your own text and optionally attach reviewed facts. Existing snapshots remain unchanged.</p>
      <form className="candidate-form" onSubmit={e => { e.preventDefault(); void action(async () => {
        const v = await request<Version>(base, "POST", { title, description, text, factIds: chosen });
        setTitle(""); setDescription(""); setText(""); setChosen([]); await load(); await view(v.id); setNotice("Version created.");
      }); }}>
        <label>Title<input required maxLength={160} value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label>Description<input maxLength={1000} value={description} onChange={e => setDescription(e.target.value)} /></label>
        <label>Resume text<textarea maxLength={2000000} rows={12} value={text} onChange={e => setText(e.target.value)} /></label>
        {!!facts.length && <fieldset><legend>Reviewed facts</legend>{facts.map(f => <label className="fact-check" key={f.id}>
          <input type="checkbox" checked={chosen.includes(f.id)} onChange={e => setChosen(c => e.target.checked ? [...c, f.id] : c.filter(x => x !== f.id))} />
          {f.category} · {f.value}</label>)}</fieldset>}
        <button className="button primary" disabled={busy || !title.trim()}>Create version</button>
      </form>
    </section>}
  </CandidateShell>;
}
