"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BarChart3, FileText, Sparkles } from "lucide-react";
import { resumeRequest, type ResumeList } from "../lib/resumes";

export function ResumeSummary() {
  const [data, setData] = useState<ResumeList | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { let live = true;
    resumeRequest<ResumeList>("?limit=1").then(r => { if (live) setData(r); }).catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, []);
  return <section aria-label="Workspace summary" className="summary-grid">
    <article><span className="summary-icon"><FileText size={16} /></span><span className="summary-label">RESUMES</span>
      <strong>{error ? "Unavailable" : data ? data.total : "Loading…"}</strong><p><Link href="/resumes">Open your resume library</Link></p></article>
    <article><span className="summary-icon summary-blue"><BarChart3 size={16} /></span><span className="summary-label">ATS SCORE</span>
      <strong>Not calculated</strong><p>Scores appear after a future analysis.</p></article>
    <article><span className="summary-icon summary-pink"><Sparkles size={16} /></span><span className="summary-label">RECENT UPLOAD</span>
      <strong>{data?.items[0]?.name || (error ? "Unavailable" : "Nothing yet")}</strong><p>{data?.items[0] ? "Your latest uploaded resume." : "Your workspace has no recent uploads."}</p></article>
  </section>;
}
