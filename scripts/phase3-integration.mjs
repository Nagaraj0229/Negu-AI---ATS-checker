// Runs against an isolated API process and synthetic documents only.
// Requires a migrated development database, built workspace, and local Python environment.
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, mkdir, readFile, readdir, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { resolve, dirname, basename } from "node:path";

const root = process.cwd(), dataRoot = resolve(root, ".data");
await mkdir(dataRoot, { recursive: true });
const temp = await mkdtemp(resolve(dataRoot, "phase3-check-"));
const python = process.env.RESUME_PYTHON || (process.platform === "win32"
  ? resolve(root, ".venv/Scripts/python.exe") : "python3");
const server = createServer();
await new Promise(r => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
await new Promise(r => server.close(r));
const base = "http://127.0.0.1:" + port + "/api";
let child, db;
const users = [];
const emails = [];
const apiRequire = createRequire(resolve(root, "apps/api/package.json"));
class Client {
  cookies = new Map();
  csrf = "";
  async request(path, method = "GET", body, csrf = true) {
    const headers = { Cookie: [...this.cookies].map(([k,v]) => k + "=" + v).join("; ") };
    if (method !== "GET" && csrf) headers["X-CSRF-Token"] = this.csrf;
    if (body !== undefined && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
    const res = await fetch(base + path, { method, headers,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body) });
    for (const cookie of res.headers.getSetCookie()) {
      const pair = cookie.split(";")[0], index = pair.indexOf("=");
      this.cookies.set(pair.slice(0,index), pair.slice(index+1));
    }
    return res;
  }
  async init() {
    const res = await this.request("/auth/csrf");
    this.csrf = (await res.json()).csrfToken;
  }
  async account() {
    await this.init();
    const email = "phase3-check-" + randomBytes(10).toString("hex") + "@example.test";
    const password = randomBytes(24).toString("hex");
    const registered = await this.request("/auth/register", "POST", { name: "Synthetic Test", email, password });
    assert.equal(registered.status, 202);
    const login = await this.request("/auth/login", "POST", { email, password });
    assert.equal(login.status, 200);
    const user = (await login.json()).user;
    users.push(user.id); emails.push(email);
  }
  async upload(name, mime, data) {
    const form = new FormData(); form.append("file", new Blob([data], { type: mime }), name);
    return this.request("/resumes", "POST", form);
  }
}
const pdf = "application/pdf";
const docx = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
function check(res, status, description) {
  assert.equal(res.status, status, description + " returned HTTP " + res.status);
  console.log("PASS", description);
}
try {
  execFileSync(python, [resolve(root, "apps/api/processing/test_worker.py"), "--fixtures", temp]);
  child = spawn(process.execPath, ["dist/src/main.js"], { cwd: resolve(root, "apps/api"),
    windowsHide: true, stdio: "ignore", env: { ...process.env, PORT: String(port),
      API_ORIGIN: "http://localhost:" + port, RESUME_STORAGE_DIR: resolve(temp, "storage"),
      RESUME_PYTHON: python, RESUME_TESSERACT: "nonexistent-negu-ocr", RESUME_MAX_MB: "10", RESUME_UPLOADS_PER_MINUTE: "50", RESUME_MAX_PAGES: "1", RESUME_USER_COUNT: "3" } });
  let ready = false;
  for (let i=0; i<100; i++) {
    try { if ((await fetch(base + "/health/ready")).ok) { ready=true; break; } } catch {}
    if (child.exitCode !== null) break;
    await new Promise(r => setTimeout(r, 300));
  }
  assert.ok(ready, "API did not become ready");
  const a = new Client(), b = new Client(), anon = new Client();
  await a.account(); await b.account();
  const bytes = name => readFile(resolve(temp, name));
  const textPdf = await bytes("text.pdf");
  check(await anon.upload("test.pdf", pdf, textPdf), 401, "unauthenticated upload");
  const noCsrf = new FormData(); noCsrf.append("file", new Blob([textPdf], {type:pdf}), "test.pdf");
  check(await a.request("/resumes","POST",noCsrf,false), 403, "CSRF required");
  check(await a.upload("test.pdf", pdf, Buffer.from("not a PDF")), 400, "signature mismatch");
  check(await a.upload("test.txt", "text/plain", Buffer.from("text")), 400, "unsupported type");
  check(await a.upload("test.pdf", pdf, await bytes("bad.pdf")), 422, "corrupted PDF");
  check(await a.upload("test.pdf", pdf, await bytes("encrypted.pdf")), 422, "encrypted PDF");
  check(await a.upload("test.docx", docx, await bytes("bomb.docx")), 422, "ZIP bomb");
  check(await a.upload("test.docx", docx, await bytes("macro.docx")), 422, "macro document");
  check(await a.upload("large.pdf", pdf, Buffer.alloc(11 * 1024 * 1024)), 413, "oversized upload");
  async function uploadAndWait(name, mime, expected) {
    const response = await a.upload(name, mime, await bytes(name));
    check(response, 201, name + " upload");
    const item = await response.json();
    assert.ok(!JSON.stringify(item).includes("storageKey"), "storage key exposed");
    for (let i=0; i<150; i++) {
      const r = await a.request("/resumes/" + item.id + "/status");
      if (!r.ok) throw Error("Status request returned HTTP " + r.status);
      const s = await r.json();
      if (s.status === expected) { console.log("PASS", name, expected); return item.id; }
      if (s.status === "FAILED") throw Error(name + " processing failed: " + s.errorCode);
      await new Promise(r => setTimeout(r, 1000));
    }
    throw Error("Processing timed out");
  }
  const id = await uploadAndWait("text.pdf", pdf, "COMPLETED");
  check(await a.upload("text.pdf", pdf, textPdf), 409, "duplicate scoped to owner");
  check(await a.upload("multi.pdf", pdf, await bytes("multi.pdf")), 422, "page limit");
  const docId = await uploadAndWait("sample.docx", docx, "COMPLETED");
  const text = await a.request("/resumes/" + id + "/text");
  check(text, 200, "extracted text"); assert.match(text.headers.get("cache-control") || "", /no-store/); assert.match((await text.json()).text, /Synthetic Resume/);
  for (const suffix of ["", "/status", "/text", "/file"]) {
    check(await b.request("/resumes/" + id + suffix), 404, "cross-user GET " + (suffix || "detail"));
  }
  check(await b.request("/resumes/" + id, "PATCH", { name: "No" }), 404, "cross-user rename");
  check(await b.request("/resumes/" + id, "DELETE"), 404, "cross-user delete");
  const download = await a.request("/resumes/" + id + "/file");
  check(download, 200, "authenticated original download");
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), textPdf);
  check(await a.request("/resumes/" + id, "PATCH", { name: "Renamed synthetic" }), 200, "rename");
  const list = await a.request("/resumes?page=1&limit=1");
  const listing = await list.json(); assert.equal(listing.total, 2); assert.equal(listing.items.length, 1);
  console.log("PASS pagination and counts");
  const failedId = await uploadAndWait("scan.pdf", pdf, "FAILED");
  check(await a.request("/resumes/" + failedId + "/retry", "POST"), 201, "retry failed job");
  check(await a.upload("other.pdf", pdf, await bytes("other.pdf")), 409, "per-user count quota");
  check(await a.request("/resumes/" + failedId, "DELETE"), 204, "delete failed resume");
  for (const rid of [id, docId]) check(await a.request("/resumes/" + rid, "DELETE"), 204, "delete resume");
  assert.equal((await (await a.request("/resumes")).json()).total, 0);
  assert.deepEqual(await readdir(resolve(temp, "storage")), []);
  console.log("PASS storage cleanup and database consistency");
  let limited = false;
  for (let i=0; i<51; i++) { const r = await a.upload("invalid.txt", "text/plain", Buffer.from("x")); if (r.status === 429) { limited = true; break; } }
  assert.ok(limited, "Upload rate limit was not enforced"); console.log("PASS upload rate limit");
  check(await a.request("/health/live"), 200, "live health");
  check(await a.request("/health/ready"), 200, "ready health");
} finally {
  if (child && child.exitCode === null) {
    child.kill(); await new Promise(r => child.once("exit", r));
  }
  if (users.length && process.env.DATABASE_URL) {
    const { PrismaPg } = apiRequire("@prisma/adapter-pg");
    const { PrismaClient } = await import("../apps/api/dist/src/generated/prisma/client.js");
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
    try { await db.user.deleteMany({ where: { id: { in: users }, email: { in: emails } } }); }
    finally { await db.$disconnect(); }
  }
  if (dirname(temp) === dataRoot && basename(temp).startsWith("phase3-check-")) {
    await rm(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}
