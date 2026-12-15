import type { FactCategory, FactStatus, VersionContent } from "@negu/contracts";

export type Source = { id: string; type: string; resumeId: string | null; page: number | null;
  startOffset: number | null; endOffset: number | null; quote: string | null; ocrPageConfidence: number | null };
export type Fact = { id: string; category: FactCategory; value: string; details: Record<string,string>;
  status: FactStatus; sources: Source[] };
export type Version = { id: string; number: number; title: string; description: string; kind: string;
  restoredFromId: string | null; createdAt: string; content?: VersionContent };
export type History = { activeVersionId: string | null; versions: Version[] };
export type Diff = { coarse: boolean; facts: { kind: string; before: VersionContent["facts"][number] | null;
  after: VersionContent["facts"][number] | null }[]; lines: { kind: string; text: string }[] };
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
export async function candidateRequest<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const headers: Record<string,string> = {};
  if (method !== "GET") {
    const csrf = await fetch(API + "/auth/csrf", { credentials: "include", cache: "no-store" });
    if (!csrf.ok) throw new Error("Could not establish a secure connection.");
    headers["X-CSRF-Token"] = (await csrf.json() as { csrfToken: string }).csrfToken;
  }
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(API + path, { method, headers, credentials: "include", cache: "no-store",
    body: body === undefined ? undefined : JSON.stringify(body) });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { message?: string | string[] };
    throw new Error(Array.isArray(data.message) ? data.message.join(" ") : data.message || "Request failed.");
  }
  return await res.json() as T;
}
export const versionPath = (id: string) => "/resumes/" + encodeURIComponent(id) + "/versions";
