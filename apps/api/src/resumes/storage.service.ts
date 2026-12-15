import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readdir, stat, unlink, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { Readable } from "node:stream";

export abstract class ResumeStorage {
  abstract put(data: Buffer): Promise<string>;
  abstract materialize(key: string): Promise<{ path: string; release(): Promise<void> }>;
  abstract open(key: string): Readable;
  abstract remove(key: string): Promise<void>;
  abstract oldKeys(ageMs: number): Promise<string[]>;

}

@Injectable()
export class LocalResumeStorage extends ResumeStorage {
  private readonly root = resolve(process.cwd(), "../..", process.env.RESUME_STORAGE_DIR || ".data/resumes");
  private path(key: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(key)) {
      throw new Error("Invalid storage identifier");
    }
    return join(this.root, key);
  }
  open(key: string) { return createReadStream(this.path(key)); }
  async materialize(key: string) { return { path: this.path(key), release: async () => {} }; }
  async put(data: Buffer) {
    await mkdir(this.root, { recursive: true, mode: 0o700 });
    const key = randomUUID();
    await writeFile(this.path(key), data, { flag: "wx", mode: 0o600 });
    return key;
  }
  async remove(key: string) {
    try { await unlink(this.path(key)); } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  async oldKeys(ageMs: number) {
    const names = await readdir(this.root).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return [];
      throw error;
    });
    const result: string[] = [];
    for (const name of names) {
      try {
        const info = await stat(this.path(name));
        if (info.isFile() && Date.now() - info.mtimeMs > ageMs) result.push(name);
      } catch { /* Ignore unrelated entries. */ }
    }
    return result;
  }
}
