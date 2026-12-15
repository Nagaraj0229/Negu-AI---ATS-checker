export type Resume = {
  id: string; name: string; status: "UPLOADED" | "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED";
  errorCode: string | null; createdAt: string; updatedAt: string;
  file: { originalName: string; type: "PDF" | "DOCX"; size: number; pageCount: number | null };
  extraction?: { method: string; warnings: string[] } | null;
};
export type ResumeList = { items: Resume[]; total: number; page: number; limit: number };
export type ResumeText = { text: string; method: string; warnings: string[] };
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

async function token() {
  const res = await fetch(API + "/auth/csrf", { credentials: "include", cache: "no-store" });
  if (!res.ok) throw new Error("Could not establish a secure connection.");
  return (await res.json() as { csrfToken: string }).csrfToken;
}
async function errorMessage(res: Response) {
  const body = await res.json().catch(() => ({})) as { message?: string | string[] };
  return Array.isArray(body.message) ? body.message.join(" ") : body.message || "Request failed.";
}
export async function resumeRequest<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== "GET") headers["X-CSRF-Token"] = await token();
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(API + "/resumes" + path, { method, headers, credentials: "include", cache: "no-store",
    body: body === undefined ? undefined : JSON.stringify(body) });
  if (!res.ok) throw new Error(await errorMessage(res));
  return (res.status === 204 ? undefined : await res.json()) as T;
}
export async function uploadResume(file: File, progress: (percent: number | null) => void): Promise<Resume> {
  const csrf = await token();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", API + "/resumes");
    xhr.withCredentials = true;
    xhr.setRequestHeader("X-CSRF-Token", csrf);
    xhr.upload.onprogress = e => progress(e.lengthComputable ? Math.round(e.loaded / e.total * 100) : null);
    xhr.upload.onload = () => progress(null);
    xhr.onerror = () => reject(new Error("Upload connection failed."));
    xhr.onload = () => {
      let data;
      try { data = JSON.parse(xhr.responseText); } catch { reject(new Error("Upload failed.")); return; }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data as Resume);
      else reject(new Error(typeof data.message === "string" ? data.message : "Upload failed."));
    };
    const form = new FormData(); form.append("file", file); xhr.send(form);
  });
}
export async function originalFile(id: string) {
  const res = await fetch(API + "/resumes/" + encodeURIComponent(id) + "/file", { credentials: "include", cache: "no-store" });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.blob();
}
