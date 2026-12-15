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
const temp = await mkdtemp(resolve(data, "phase4-browser-"));
const email = "phase4-browser-" + randomBytes(10).toString("hex") + "@example.test";
const password = randomBytes(24).toString("hex");
const python = process.env.RESUME_PYTHON || resolve(root, ".venv/Scripts/python.exe");
const firefox = process.env.FIREFOX_EXE || "C:/Program Files/Mozilla Firefox/firefox.exe";
const apiRequire = createRequire(resolve(root, "apps/api/package.json"));
const children = [];
let ws, timer, cleanupBrowser, resumePath;
function launch(exe, args, options) {
  const p = spawn(exe, args, { ...options, windowsHide: true });
  children.push(p); return p;
}
async function stop(p) {
  if (p.exitCode !== null) return;
  p.kill(); await new Promise(r => p.once("exit", r));
}
try {
  if (!process.env.USE_EXISTING_SERVERS) for (const port of [3000, 4000]) {
    const probe = createServer();
    await new Promise((r,j) => { probe.once("error", () => j(Error("Port " + port + " is already in use"))); probe.listen(port, "127.0.0.1", r); });
    await new Promise(r => probe.close(r));
  }
  execFileSync(python, [resolve(root, "apps/api/processing/test_worker.py"), "--fixtures", resolve(temp, "fixtures")]);
  const profile = resolve(temp, "profile"); await mkdir(profile);
  await writeFile(resolve(profile, "user.js"), 'user_pref("browser.shell.checkDefaultBrowser", false);\nuser_pref("toolkit.telemetry.enabled", false);\n');
  if (!process.env.USE_EXISTING_SERVERS) { 
  launch(process.execPath, ["dist/src/main.js"], { cwd: resolve(root, "apps/api"), stdio: "ignore",
    env: { ...process.env, PORT: "4000", API_ORIGIN: "http://localhost:4000", WEB_ORIGIN: "http://localhost:3000",
      RESUME_PYTHON: python, RESUME_STORAGE_DIR: resolve(temp, "storage") } });
  launch(process.execPath, [resolve(root, "apps/web/node_modules/next/dist/bin/next"), "start", "-p", "3000"],
    { cwd: resolve(root, "apps/web"), stdio: "ignore", env: process.env });
  }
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
  async function setField(selector, text) {
    await value('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');if(!e)return false;const p=e.tagName==="TEXTAREA"?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,"value").set.call(e,'+JSON.stringify(text)+');e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return true;})()');
  }
  async function click(text) {
    const ok = await value('(()=>{const b=[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==='+JSON.stringify(text)+');if(!b)return false;b.click();return true;})()');
    assert.equal(ok,true,"Missing button "+text);
  }
  cleanupBrowser = async () => {
    if (!resumePath) return;
    const deleted = await value('(async()=>{const api="http://localhost:4000/api";const c=await fetch(api+"/auth/csrf",{credentials:"include"});const t=await c.json();const r=await fetch(api+' + JSON.stringify(resumePath) + ',{method:"DELETE",credentials:"include",headers:{"X-CSRF-Token":t.csrfToken}});return r.ok;})()');
    assert.equal(deleted,true,"Synthetic resume cleanup failed"); resumePath = undefined;
  };
  await nav("/register"); await new Promise(r=>setTimeout(r,1200));
  await fill({name:"Synthetic Browser",email,password});
  await wait('!!document.querySelector("[role=status]")');
  await nav("/login"); await new Promise(r=>setTimeout(r,1000)); await fill({email,password});
  await wait('location.pathname==="/dashboard"');
  await nav("/resumes/new"); await wait('!!document.querySelector("input[type=file]")');
  const file = await evalJs('document.querySelector("input[type=file]")');
  await call("input.setFiles",{context,element:{sharedId:file.sharedId},files:[resolve(temp,"fixtures/sample.docx")]});
  await click("Upload securely");
  await wait('location.pathname.startsWith("/resumes/") && location.pathname!=="/resumes/new"');
  resumePath = await value('location.pathname');
  await wait('document.body.innerText.includes("Version history")');
  await nav("/candidate-profile"); await wait('document.body.innerText.includes("Facts and evidence")');
  await setField("#fact-editor textarea","Synthetic browser skill");
  await click("Add fact");
  await wait('document.body.innerText.includes("Synthetic browser skill") && document.body.innerText.includes("Unverified")');
  await click("Confirm"); await wait('document.body.innerText.includes("User confirmed")');
  await value('(()=>{document.querySelector(".theme-toggle").click();return true;})()');
  await wait('["light","dark"].includes(document.documentElement.dataset.theme)');
  for (const width of [320,375,768,1024,1440]) {
    await call("browsingContext.setViewport",{context,viewport:{width,height:850}});
    const d=JSON.parse(await value('JSON.stringify({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})'));
    assert.equal(d.scroll,d.width,"Profile horizontal overflow at "+width);
    console.log("PASS profile viewport",width);
  }
  await nav(resumePath+"/versions");
  await wait('document.body.innerText.includes("Original")');
  await setField('.candidate-form input[maxlength="160"]',"Browser edit");
  await setField('.candidate-form textarea',"Synthetic browser version");
  await click("Create version");
  await wait('document.body.innerText.includes("Browser edit") && document.body.innerText.includes("Snapshot v2")');
  await value('(()=>{document.querySelector(".theme-toggle").click();return true;})()');
  await wait('["light","dark"].includes(document.documentElement.dataset.theme)');
  for (const width of [320,375,768,1024,1440]) {
    await call("browsingContext.setViewport",{context,viewport:{width,height:850}});
    const d=JSON.parse(await value('JSON.stringify({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})'));
    assert.equal(d.scroll,d.width,"Versions horizontal overflow at "+width);
    console.log("PASS versions viewport",width);
  }
  await value('(()=>{const s=[...document.querySelectorAll(".candidate-form select")];if(s.length!==2)return false;for(let i=0;i<2;i++){const e=s[i];Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(e,e.options[i+1].value);e.dispatchEvent(new Event("change",{bubbles:true}));}return true;})()');
  await click("Compare"); await wait('document.body.innerText.includes("From version") && document.body.innerText.includes("To version")');
  await click("Restore"); await click("Confirm restore");
  await wait('document.body.innerText.includes("Restore v1") || document.body.innerText.includes("Restore v2")');
  console.log("PASS browser registration, login, upload, fact review, version creation and restore");
  await cleanupBrowser();
  await call("session.end",{});
} finally {
  try { if (cleanupBrowser) await cleanupBrowser(); } catch {}
  clearTimeout(timer); try { ws?.close(); } catch {}
  for (const p of children.reverse()) await stop(p);
  if (process.env.DATABASE_URL) {
    const {PrismaPg}=apiRequire("@prisma/adapter-pg");
    const {PrismaClient}=await import("../apps/api/dist/src/generated/prisma/client.js");
    const db=new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL})});
    try { await db.user.deleteMany({where:{email}}); } finally { await db.$disconnect(); }
  }
  if(dirname(temp)===data && basename(temp).startsWith("phase4-browser-"))
    await rm(temp,{recursive:true,force:true,maxRetries:10,retryDelay:500});
}
