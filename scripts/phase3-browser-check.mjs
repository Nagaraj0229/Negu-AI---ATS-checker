// Optional real Firefox WebDriver BiDi smoke test. Ports 3000 and 4000 must be free.
import { spawn, execFileSync } from "node:child_process";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { resolve, dirname, basename } from "node:path";
import assert from "node:assert/strict";
import { createServer } from "node:net";
const root = process.cwd(), data = resolve(root, ".data");
await mkdir(data, { recursive: true });
const temp = await mkdtemp(resolve(data, "phase3-browser-"));
const email = "phase3-browser-" + randomBytes(10).toString("hex") + "@example.test";
const password = randomBytes(24).toString("hex");
const python = process.env.RESUME_PYTHON || resolve(root, ".venv/Scripts/python.exe");
const firefox = process.env.FIREFOX_EXE || "C:/Program Files/Mozilla Firefox/firefox.exe";
const apiRequire = createRequire(resolve(root, "apps/api/package.json"));
const children = [];
let ws, timer;
function launch(exe, args, options) {
  const p = spawn(exe, args, { ...options, windowsHide: true });
  children.push(p); return p;
}
async function stop(p) {
  if (p.exitCode !== null) return;
  p.kill(); await new Promise(r => p.once("exit", r));
}
try {
  for (const port of [3000, 4000]) {
    const probe = createServer();
    await new Promise((r,j) => { probe.once("error", () => j(Error("Port " + port + " is already in use"))); probe.listen(port, "127.0.0.1", r); });
    await new Promise(r => probe.close(r));
  }
  execFileSync(python, [resolve(root, "apps/api/processing/test_worker.py"), "--fixtures", resolve(temp, "fixtures")]);
  const profile = resolve(temp, "profile"); await mkdir(profile);
  await writeFile(resolve(profile, "user.js"), 'user_pref("browser.shell.checkDefaultBrowser", false);\nuser_pref("toolkit.telemetry.enabled", false);\n');
  launch(process.execPath, ["dist/src/main.js"], { cwd: resolve(root, "apps/api"), stdio: "ignore",
    env: { ...process.env, PORT: "4000", API_ORIGIN: "http://localhost:4000", WEB_ORIGIN: "http://localhost:3000",
      RESUME_PYTHON: python, RESUME_STORAGE_DIR: resolve(temp, "storage") } });
  launch(process.execPath, [resolve(root, "apps/web/node_modules/next/dist/bin/next"), "start", "-p", "3000"],
    { cwd: resolve(root, "apps/web"), stdio: "ignore", env: process.env });
  let ready = false;
  for (let i=0; i<100; i++) {
    try { if ((await fetch("http://localhost:4000/api/health/ready")).ok && (await fetch("http://localhost:3000/api/health")).ok) { ready=true; break; } } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
  assert.ok(ready, "Local servers did not start");
  const browser = launch(firefox, ["-headless", "-no-remote", "-profile", profile, "--remote-debugging-port", "0", "about:blank"],
    { stdio: ["ignore", "ignore", "pipe"] });
  const endpoint = await new Promise((r,j) => {
    let log = ""; timer = setTimeout(() => j(Error("Firefox startup timeout")), 25000);
    browser.stderr.on("data", b => { log += b; const m = log.match(/WebDriver BiDi listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); r(m[1]); } });
    browser.on("error", j); browser.on("exit", c => j(Error("Firefox exited " + c)));
  });
  ws = new WebSocket(endpoint.replace(/\/$/, "") + "/session");
  await new Promise((r,j) => { ws.onopen=r; ws.onerror=j; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m=JSON.parse(e.data); if (pending.has(m.id)) {
    const [r,j]=pending.get(m.id); pending.delete(m.id); m.type==="error" ? j(Error(m.message)) : r(m.result);
  } };
  const call = (method, params) => new Promise((r,j) => { const n=++id; pending.set(n,[r,j]); ws.send(JSON.stringify({id:n,method,params})); });
  await call("session.new", {capabilities:{alwaysMatch:{}}});
  const {context} = await call("browsingContext.create", {type:"tab"});
  const nav = path => call("browsingContext.navigate", {context,url:"http://localhost:3000"+path,wait:"complete"});
  const evalJs = async expression => {
    const r=await call("script.evaluate",{expression,target:{context},awaitPromise:true});
    if (r.type==="exception") throw Error(r.exceptionDetails.text);
    return r.result;
  };
  const value = async expression => (await evalJs(expression)).value;
  const wait = async expression => {
    for(let i=0;i<120;i++){if(await value(expression)===true)return; await new Promise(r=>setTimeout(r,250));}
    throw Error("Browser condition timed out: " + expression);
  };
  async function fill(fields) {
    await value('(()=>{const f=document.querySelector("form");for(const [n,v] of Object.entries('+JSON.stringify(fields)+'))f.elements[n].value=v;f.requestSubmit();return true;})()');
  }
  await nav("/register"); await new Promise(r=>setTimeout(r,1200));
  await fill({name:"Synthetic Browser",email,password});
  await wait('!!document.querySelector("[role=status]")'); console.log("PASS registration");
  await nav("/login"); await new Promise(r=>setTimeout(r,1000)); await fill({email,password});
  await wait('location.pathname==="/dashboard" && document.body.innerText.includes("Welcome back, Synthetic")');
  console.log("PASS login and dashboard");
  await nav("/resumes/new"); await wait('!!document.querySelector("input[type=file]")');
  const node = await evalJs('document.querySelector("input[type=file]")');
  await call("input.setFiles", {context,element:{sharedId:node.sharedId},files:[resolve(temp,"fixtures/text.pdf")]});
  await value('[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Upload securely")).click() || true');
  await wait('location.pathname.startsWith("/resumes/") && location.pathname!=="/resumes/new"');
  await wait('document.body.innerText.includes("Extracted text") && document.body.innerText.includes("Synthetic Resume")');
  console.log("PASS browser upload and extracted preview");
  await value('[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Preview PDF")).click() || true');
  await wait('!!document.querySelector("iframe[title=\\\"Original PDF preview\\\"]")');
  console.log("PASS original PDF preview");
  for(const width of [320,375,768,1024,1440]) {
    await call("browsingContext.setViewport",{context,viewport:{width,height:850}});
    const dimensions=JSON.parse(await value('JSON.stringify({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})'));
    assert.equal(dimensions.scroll,dimensions.width); console.log("PASS viewport",width);
  }
  await value('[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Delete resume")).click() || true');
  await value('[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Confirm delete")).click() || true');
  await wait('location.pathname==="/resumes"'); console.log("PASS delete");
  await call("session.end",{});
} finally {
  clearTimeout(timer); try { ws?.close(); } catch {}
  for (const p of children.reverse()) await stop(p);
  if (process.env.DATABASE_URL) {
    const {PrismaPg}=apiRequire("@prisma/adapter-pg");
    const {PrismaClient}=await import("../apps/api/dist/src/generated/prisma/client.js");
    const db=new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL})});
    try { await db.user.deleteMany({where:{email}}); } finally { await db.$disconnect(); }
  }
  if(dirname(temp)===data && basename(temp).startsWith("phase3-browser-"))
    await rm(temp,{recursive:true,force:true,maxRetries:10,retryDelay:500});
}
