import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { spawn } from "node:child_process";
import { resolve } from "node:path";

export type DocumentType = "PDF" | "DOCX";
export type Extraction = {
  pageCount: number | null; text: string; method: string;
  pages: { page: number; text: string; method: string; confidence: number | null }[];
  warnings: string[];
};
export function positiveSetting(name: string, fallback: number, max: number) {
  const value = Number(process.env[name] || fallback);
  if (!Number.isInteger(value) || value < 1 || value > max) throw new Error("Invalid setting: " + name);
  return value;
}
export const maxUploadBytes = () => positiveSetting("RESUME_MAX_MB", 10, 50) * 1024 * 1024;
export const maxPages = () => positiveSetting("RESUME_MAX_PAGES", 20, 100);

@Injectable()
export class DocumentProcessor {
  private validations = 0;
  async validate(path: string, type: DocumentType): Promise<number | null> {
    if (this.validations >= positiveSetting("RESUME_CONCURRENCY", 2, 8)) {
      throw new ServiceUnavailableException("Document validation is busy. Try again shortly.");
    }
    this.validations++;
    try {
      const result = await this.run(path, type, true) as { pageCount: number | null };
      return result.pageCount;
    } finally { this.validations--; }
  }
  async extract(path: string, type: DocumentType): Promise<Extraction> {
    return await this.run(path, type, false) as Extraction;
  }
  private run(path: string, type: DocumentType, validate: boolean): Promise<unknown> {
    const timeout = positiveSetting("RESUME_TIMEOUT_SECONDS", 120, 180) * 1000;
    const executable = process.env.RESUME_PYTHON || (process.platform === "win32"
      ? resolve(process.cwd(), "../../.venv/Scripts/python.exe") : "python3");
    const env: NodeJS.ProcessEnv = {};
    for (const key of ["PATH", "Path", "SystemRoot", "SYSTEMROOT", "TEMP", "TMP", "LANG", "TESSDATA_PREFIX"]) {
      if (process.env[key]) env[key] = process.env[key];
    }
    env.PYTHONIOENCODING = "utf-8";
    return new Promise((resolvePromise, reject) => {
      const child = spawn(executable, [resolve(process.cwd(), "processing/worker.py")], {
        shell: false, windowsHide: true, env, stdio: ["pipe", "pipe", "ignore"],
      });
      let size = 0, failure = "";
      const chunks: Buffer[] = [];
      const timer = setTimeout(() => { failure = "TIMEOUT"; child.kill(); }, timeout);
      child.stdout.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > 32 * 1024 * 1024) { failure = "TEXT_LIMIT"; child.kill(); }
        else chunks.push(chunk);
      });
      child.on("error", () => { clearTimeout(timer); reject(new Error("PROCESSOR_UNAVAILABLE")); });
      child.stdin.on("error", () => {});
      child.on("close", (code) => {
        clearTimeout(timer);
        if (failure || code !== 0) return reject(new Error(failure || "PROCESSOR_UNAVAILABLE"));
        try {
          const response = JSON.parse(Buffer.concat(chunks).toString("utf8")) as { ok: boolean; result?: unknown; code?: string };
          if (!response.ok) return reject(new Error(response.code || "INVALID_DOCUMENT"));
          resolvePromise(response.result);
        } catch { reject(new Error("INVALID_DOCUMENT")); }
      });
      child.stdin.end(JSON.stringify({ path, type, validate, maxPages: maxPages(),
        tesseract: process.env.RESUME_TESSERACT || "tesseract", language: process.env.RESUME_OCR_LANGUAGE || "eng" }));
    });
  }
}
