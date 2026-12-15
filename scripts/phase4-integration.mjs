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
const temp = await mkdtemp(resolve(dataRoot, "phase4-check-"));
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
    const email = "phase4-check-" + randomBytes(10).toString("hex") + "@example.test";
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
  assert.ok(process.env.DATABASE_URL, "Load the local .env before running");
  execFileSync(python, [resolve(root, "apps/api/processing/test_worker.py"), "--fixtures", temp]);
  execFileSync(python, ["-c", "from docx import Document; import sys; p=sys.argv[1]; d=Document(p); d.add_paragraph('synthetic@example.test'); d.save(p)", resolve(temp, "sample.docx")]);
  child = spawn(process.execPath, ["dist/src/main.js"], { cwd: resolve(root, "apps/api"), windowsHide: true,
    stdio: "ignore", env: { ...process.env, PORT: String(port), API_ORIGIN: "http://localhost:" + port,
      RESUME_STORAGE_DIR: resolve(temp, "storage"), RESUME_PYTHON: python } });
  let ready = false;
  for (let i=0; i<100; i++) {
    try { if ((await fetch(base + "/health/ready")).ok) { ready=true; break; } } catch {}
    if (child.exitCode !== null) break;
    await new Promise(r => setTimeout(r, 300));
  }
  assert.ok(ready, "API did not become ready");
  const a = new Client(), b = new Client(), anon = new Client();
  await a.account(); await b.account();
  async function call(client, path, method, body, status = 200) {
    const res = await client.request(path, method, body);
    assert.equal(res.status, status, method + " " + path + " HTTP " + res.status);
    return res.json();
  }
  async function upload(name, mime) {
    const res = await a.upload(name, mime, await readFile(resolve(temp, name)));
    assert.equal(res.status, 201);
    const item = await res.json();
    for (let i=0; i<150; i++) {
      const s = await call(a, "/resumes/" + item.id + "/status", "GET");
      if (s.status === "COMPLETED") return item.id;
      if (s.status === "FAILED") throw Error("Processing failed: " + s.errorCode);
      await new Promise(r => setTimeout(r, 1000));
    }
    throw Error("Processing timed out");
  }
  const id = await upload("sample.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  const doc = await upload("text.pdf", "application/pdf");
  const baseV = "/resumes/" + id + "/versions", baseP = "/candidate-profile";
  await call(anon, baseP, "GET", undefined, 401);
  const profile = await call(a, baseP, "GET");
  assert.ok(profile.id);
  assert.equal((await call(a, baseP, "PATCH", {displayName:"Synthetic"}, 200)).displayName, "Synthetic");
  const noCsrf = await a.request(baseP, "PATCH", {displayName:"No"}, false);
  assert.equal(noCsrf.status, 403);
  const manual = await call(a, baseP + "/facts", "POST", {category:"SKILL", value:"Synthetic skill"}, 201);
  assert.equal(manual.status, "UNVERIFIED");
  const corrected = await call(a, baseP + "/facts/" + manual.id, "PATCH", {value:"Corrected skill"});
  assert.equal(corrected.status, "USER_CORRECTED");
  const imported = await call(a, baseP + "/imports/" + id, "POST", undefined, 201);
  const again = await call(a, baseP + "/imports/" + id, "POST", undefined, 201);
  assert.equal(again.added, 0);
  const facts = await call(a, baseP + "/facts", "GET");
  const sourceFact = facts.find(f => f.sources.some(s => s.resumeId === id));
  assert.ok(sourceFact, "Fixture must contain a supported source span");
  assert.equal(sourceFact.status, "UNVERIFIED");
  assert.ok(sourceFact.sources.some(s => s.type === "ORIGINAL_RESUME" && s.resumeId === id));
  const extracted = await call(a, "/resumes/" + id + "/text", "GET");
  for (const f of facts) for (const s of f.sources.filter(s => s.resumeId === id && s.startOffset !== null))
    assert.equal(extracted.text.slice(s.startOffset, s.endOffset), s.quote);
  await call(a, baseP + "/facts/" + sourceFact.id + "/confirm", "POST", undefined, 201);
  await call(a, baseP + "/facts/" + sourceFact.id + "/reject", "POST", undefined, 201);
  await call(a, baseP + "/facts/" + sourceFact.id + "/confirm", "POST", undefined, 409);
  await call(b, baseP + "/facts/" + manual.id, "PATCH", {value:"No"}, 404);
  await call(b, baseP + "/facts/" + manual.id + "/sources", "GET", undefined, 404);
  await call(b, baseP + "/imports/" + id, "POST", undefined, 404);
  await call(b, baseV, "GET", undefined, 404);
  const initial = await call(a, baseV, "GET");
  assert.equal(initial.versions[0].number, 1);
  const v1 = initial.versions[0].id;
  const original = await call(a, baseV + "/" + v1, "GET");
  assert.equal(original.content.text, extracted.text);
  const data = {title:"Synthetic edit", description:"Test change", text:"Synthetic revised text", factIds:[manual.id]};
  await call(a, baseV, "POST", {...data, factIds:[sourceFact.id]}, 400);
  const versions = await Promise.all(Array.from({length:5}, () => call(a, baseV, "POST", data, 201)));
  assert.deepEqual(versions.map(v => v.number).sort((a,b) => a-b), [2,3,4,5,6]);
  const v2 = versions.find(v => v.number === 2).id;
  const diff = await call(a, baseV + "/compare?from=" + v1 + "&to=" + v2, "GET");
  assert.ok(diff.lines.some(l => l.kind === "ADDED"));
  assert.ok(diff.facts.some(f => f.kind === "ADDED"));
  await call(b, baseV + "/" + v1, "GET", undefined, 404);
  await call(b, baseV + "/" + v1 + "/restore", "POST", {title:"No"}, 404);
  const restored = await call(a, baseV + "/" + v1 + "/restore", "POST", {title:"Restore"}, 201);
  assert.equal(restored.number, 7); assert.equal(restored.content.text, extracted.text);
  assert.equal(restored.restoredFromId, v1);
  await call(a, baseV + "/active", "PATCH", {versionId:v2});
  assert.equal((await call(a, baseV, "GET")).activeVersionId, v2);
  const { PrismaPg } = apiRequire("@prisma/adapter-pg");
  const { PrismaClient } = await import("../apps/api/dist/src/generated/prisma/client.js");
  db = new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL})});
  await assert.rejects(() => db.resumeVersion.update({where:{id:v1},data:{title:"Forbidden"}}));
  const deleted = await a.request("/resumes/" + id, "DELETE"); assert.equal(deleted.status, 204);
  assert.equal(await db.resumeVersion.count({where:{resumeId:id}}), 0);
  assert.ok(await db.candidateFact.findUnique({where:{id:manual.id}}));
  const remaining = await call(a, baseP + "/facts", "GET");
  assert.ok(remaining.every(f => f.sources.every(s => s.resumeId !== id)));
  assert.equal((await a.request("/resumes/" + doc, "DELETE")).status, 204);
  assert.equal((await fetch(base + "/health/live")).status, 200);
  console.log("PASS profile, review, provenance, ownership, concurrency, immutability, restore, deletion and health");
} finally {
  if (child && child.exitCode === null) { child.kill(); await new Promise(r => child.once("exit", r)); }
  if (db) await db.$disconnect();
  if (users.length && process.env.DATABASE_URL) {
    const { PrismaPg } = apiRequire("@prisma/adapter-pg");
    const { PrismaClient } = await import("../apps/api/dist/src/generated/prisma/client.js");
    const cleanup = new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL})});
    try { await cleanup.user.deleteMany({where:{id:{in:users},email:{in:emails}}}); } finally { await cleanup.$disconnect(); }
  }
  if (dirname(temp) === dataRoot && basename(temp).startsWith("phase4-check-"))
    await rm(temp, {recursive:true, force:true, maxRetries:5, retryDelay:300});
}
