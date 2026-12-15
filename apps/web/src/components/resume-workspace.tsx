"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppSidebar } from "./app-sidebar";
import { Protected } from "./protected";
import { ThemeToggle } from "./theme-toggle";
import { originalFile, resumeRequest, uploadResume, type Resume, type ResumeList, type ResumeText } from "../lib/resumes";

export function ResumeShell({ children }: { children: React.ReactNode }) {
  return <Protected><div className="app-shell"><AppSidebar /><main className="workspace">
    <header className="workspace-top"><div><Link href="/dashboard">Workspace</Link> / My resumes</div><ThemeToggle /></header>
    <div className="resume-workspace">{children}</div>
  </main></div></Protected>;
}
const pending = (r: Resume) => ["UPLOADED", "QUEUED", "PROCESSING"].includes(r.status);
const label = (status: string) => status.charAt(0) + status.slice(1).toLowerCase();
const message = (e: unknown) => e instanceof Error ? e.message : "Request failed.";
export function ResumeLibrary() {
  const [data, setData] = useState<ResumeList | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    let live = true;
    const load = () => resumeRequest<ResumeList>("?page=" + page + "&limit=20")
      .then(r => { if (live) { setData(r); setError(""); } })
      .catch(e => { if (live) setError(message(e)); });
    void load();
    const timer = setInterval(() => { void load(); }, 4000);
    return () => { live = false; clearInterval(timer); };
  }, [page]);
  return <><div className="resume-heading"><div><p className="eyebrow">PRIVATE WORKSPACE</p><h1>My resumes</h1>
    <p>Manage your original documents and extracted text.</p></div>
    <Link className="button primary" href="/resumes/new">Upload resume</Link></div>
    {error && <p className="notice error" role="alert">{error}</p>}
    {!data && !error && <p role="status">Loading resumes…</p>}
    {data?.items.length === 0 && <div className="resume-empty"><h2>Your library is empty</h2>
      <p>Upload a PDF or DOCX to get started.</p><Link href="/resumes/new">Upload your first resume</Link></div>}
    <div className="resume-grid">{data?.items.map(r => <Link className="resume-tile" href={"/resumes/" + r.id} key={r.id}>
      <span className="resume-type">{r.file.type}</span><h2>{r.name}</h2>
      <p>{label(r.status)} · {Math.ceil(r.file.size / 1024)} KB</p><span>View details →</span></Link>)}</div>
    {data && data.total > data.limit && <nav aria-label="Resume pages" className="resume-actions">
      <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
      <span>Page {page}</span><button disabled={page * data.limit >= data.total} onClick={() => setPage(p => p + 1)}>Next</button></nav>}
  </>;
}

export function ResumeUpload() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [limits, setLimits] = useState<{ maxBytes: number; maxPages: number } | null>(null);
  useEffect(() => { let live = true; resumeRequest<{ maxBytes: number; maxPages: number }>("/limits").then(r => { if (live) setLimits(r); }).catch(() => {}); return () => { live = false; }; }, []);
  function select(f?: File) {
    if (!f || busy) return;
    setError("");
    if (!/\.(pdf|docx)$/i.test(f.name) || f.size === 0) { setError("Choose a non-empty PDF or DOCX."); setFile(null); return; }
    if (limits && f.size > limits.maxBytes) { setError("File exceeds the upload limit."); setFile(null); return; }
    setFile(f);
  }
  async function submit() {
    if (!file) return;
    setBusy(true); setError(""); setProgress(0);
    try { const r = await uploadResume(file, setProgress); router.push("/resumes/" + r.id); }
    catch (e) { setError(message(e)); setBusy(false); }
  }
  return <><div className="resume-heading"><div><Link href="/resumes">← My resumes</Link><h1>Upload resume</h1>
    <p>Upload an original PDF or DOCX for private, local processing.</p></div></div>
    <div className={"resume-drop " + (dragging ? "dragging " : "") + (busy ? "scanning" : "")}
      onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files.length !== 1) setError("Choose one file at a time."); else select(e.dataTransfer.files[0]); }}>
      <div className="resume-paper" aria-hidden="true"><span /><span /><span /><i /></div><h2>Drop your document here</h2>
      <p>PDF or DOCX.{limits ? " Up to " + Math.round(limits.maxBytes / 1024 / 1024) + " MB and " + limits.maxPages + " PDF pages." : " Server limits apply."}</p>
      <input ref={input} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="resume-file-input" aria-label="Select a resume file" onChange={e => select(e.target.files?.[0])} disabled={busy} />
      <button type="button" className="button secondary" onClick={() => input.current?.click()} disabled={busy}>Choose file</button>
    </div>
    {file && <div className="resume-tile"><strong>{file.name}</strong><p>{Math.ceil(file.size / 1024)} KB</p></div>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {busy && <p role="status">{progress === null ? "Validating document…" : "Uploading " + progress + "%"}</p>}
    <button className="button primary" disabled={!file || busy} onClick={() => void submit()}>Upload securely</button>
  </>;
}

export function ResumeDetail({ id }: { id: string }) {
  const router = useRouter();
  const [resume, setResume] = useState<Resume | null>(null);
  const [text, setText] = useState<ResumeText | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [preview, setPreview] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const base = "/" + encodeURIComponent(id);
  useEffect(() => {
    let live = true, finished = false;
    async function load() {
      try {
        const r = await resumeRequest<Resume>(base);
        if (!live) return;
        setResume(r); setName(n => n || r.name);
        if (r.status === "COMPLETED" && !finished) {
          const t = await resumeRequest<ResumeText>(base + "/text");
          if (live) { setText(t); finished = true; }
        }
        if (live) setError("");
      } catch (e) { if (live) setError(message(e)); }
    }
    void load(); const timer = setInterval(() => { void load(); }, 3000);
    return () => { live = false; clearInterval(timer); };
  }, [base]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  async function action(fn: () => Promise<void>) {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError(message(e)); } finally { setBusy(false); }
  }
  function refresh(r: Resume) { setResume(r); if (r.status === "QUEUED") setText(null); }
  async function download(show: boolean) {
    const blob = await originalFile(id);
    const url = URL.createObjectURL(blob);
    if (show) setPreview(url);
    else { const a = document.createElement("a"); a.href = url; a.download = resume?.file.originalName || "resume"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  return <><div className="resume-heading"><div><Link href="/resumes">← My resumes</Link>
    <h1>{resume?.name || "Resume details"}</h1></div></div>
    {error && <p role="alert" className="notice error">{error}</p>}
    {!resume && !error && <p role="status">Loading document…</p>}
    {resume && <>
      <div className="resume-tile"><p role="status">{label(resume.status)} {pending(resume) && "· Processing locally…"}</p>
        {resume.status === "FAILED" && <p>Processing failed ({resume.errorCode || "PROCESSING_FAILED"}).</p>}
        <div className="resume-actions">
          {resume.status === "COMPLETED" && <Link href={"/resumes/" + id + "/versions"}>Version history →</Link>}
          <button disabled={busy} onClick={() => void action(() => download(false))}>Download original</button>
          {resume.file.type === "PDF" && <button disabled={busy} onClick={() => void action(() => download(true))}>Preview PDF</button>}
          {resume.status === "FAILED" && <button disabled={busy} onClick={() => void action(async () => refresh(await resumeRequest<Resume>(base + "/retry", "POST")))}>Retry</button>}
        </div>
        <form className="resume-actions" onSubmit={e => { e.preventDefault(); void action(async () => refresh(await resumeRequest<Resume>(base, "PATCH", { name }))); }}>
          <label>Resume name <input value={name} maxLength={160} required onChange={e => setName(e.target.value)} /></label>
          <button disabled={busy || !name.trim()}>Rename</button>
        </form>
        {!confirm ? <button disabled={busy} onClick={() => setConfirm(true)}>Delete resume</button> :
          <div role="alert"><p>Permanently delete this document?</p><div className="resume-actions">
            <button disabled={busy} onClick={() => void action(async () => { await resumeRequest(base, "DELETE"); router.push("/resumes"); })}>Confirm delete</button>
            <button onClick={() => setConfirm(false)}>Cancel</button></div></div>}
      </div>
      {preview && <div className="resume-tile"><h2>Original PDF</h2><button onClick={() => setPreview("")}>Close preview</button>
        <iframe title="Original PDF preview" src={preview} className="resume-pdf" /></div>}
      {text && <section className="resume-tile"><h2>Extracted text</h2><p>Method · {text.method}</p>
        {!!text.warnings.length && <div><h3>Extraction notes</h3><ul>{text.warnings.map(w => <li key={w}>{w.replaceAll("_", " ").toLowerCase()}</li>)}</ul></div>}
        <pre className="resume-text">{text.text}</pre></section>}
    </>}
  </>;
}
