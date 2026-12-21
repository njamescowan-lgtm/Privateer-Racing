"use strict";
const APP_VERSION = "dh-v152"; // keep in step with VERSION in sw.js
/* ============ Helpers ============ */
const $ = (s, r=document) => r.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad = n => String(n).padStart(2,"0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y,mo,d] = s.split("-").map(Number); return new Date(y, mo-1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate()+n);
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const fmtD = d => `${MON[d.getMonth()]} ${d.getDate()}`;
const fmtDow = d => `${DOW[d.getDay()]} ${MON[d.getMonth()]} ${d.getDate()}`;
const dayIdx = d => Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate()) - START)/86400000);
const mmss = s => { s = Math.max(0, Math.ceil(s)); return s >= 60 ? `${Math.floor(s/60)}:${pad(s%60)}` : String(s); };
const lsGet = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch(e){ return f; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e){ return false; } };
const lsDel = k => { try { localStorage.removeItem(k); } catch(e){} };
const firstNum = t => { const x = String(t).match(/\d+/); return x ? Number(x[0]) : 8; };
function toast(msg, o){
  document.querySelectorAll(".toast").forEach(x => x.remove());
  const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
  let undone = false;
  if (o && o.undo){ const b = document.createElement("button"); b.type = "button"; b.className = "toastbtn"; b.textContent = "Undo";
    b.addEventListener("click", async () => { undone = true; t.remove(); try { await o.undo(); toast("Restored"); } catch(e){ toast("Couldn't undo. Try again."); } }); t.appendChild(b); }
  document.body.appendChild(t);
  setTimeout(() => { t.remove(); if (!undone && o && o.after) o.after(); }, o && o.undo ? 6000 : 2400);
}

/* ============ Plan position ============ */
function calWeek(today){ return Math.max(0, Math.floor(dayIdx(today)/7)); }
function planAt(wk){ // wk = 0-based program week index
  if (wk >= 18) return Object.assign({wk, phase:"M", week:null, deload:false}, seasonWeek(wk));
  if (wk < 6){ const i = P1_MAP[Math.max(0, wk)]; return {wk, phase:1, week:i+1, n:Math.max(1, wk - RESTART_WK + 1), deload: i===5}; }
  const phase = Math.floor(wk/6)+1, week = wk%6+1;
  return {wk, phase, week, n:week, deload: week===6};
}
/* The program restarted at Week 1 in its second calendar week. Phase 1 runs 5 weeks so Phase 2 keeps its dates:
   P1_MAP turns the calendar week into the Phase 1 week to train (week 5 of 6 is dropped, the deload stays). */
let P1_MAP = [0,0,1,2,3,5], RESTART_WK = 1, PROG_WKS = 18 - RESTART_WK;
/* A program start set in Settings runs all 18 weeks straight from that Monday; the first season keeps its restart */
function applyProgStart(){
  const ps = Store.settings.progStart;
  if (ps){ START = parseYmd(ps); P1_MAP = [0,1,2,3,4,5]; RESTART_WK = 0; }
  else { START = START_DEFAULT; P1_MAP = [0,0,1,2,3,5]; RESTART_WK = 1; }
  PROG_WKS = 18 - RESTART_WK;
}
const monOfYmd = ds => { const d = parseYmd(ds); return ymd(addDays(d, -((d.getDay()+6)%7))); };
/* New program start: a safety copy, logs before it leave the program weeks, the plan shift resets */
async function setProgStart(ds){
  const prev = Store.settings.progStart || null, next = ds ? monOfYmd(ds) : null;
  if (next === (prev || null) || (!prev && next === ymd(START_DEFAULT))) return;
  await safetyCopy("Before Program Start Change");
  await Store.setSettings({progStart: next && next !== ymd(START_DEFAULT) ? next : null, offset: 0});
  applyProgStart();
  // logs before the start leave the program weeks (their week is kept in wk0, so moving the start back restores it)
  const k = ymd(START);
  Store.sessions = Store.sessions.map(s => {
    if (s.date && s.date < k && s.wk !== -1) return Object.assign({}, s, {wk0: s.wk, wk: -1});
    if (s.date && s.date >= k && s.wk === -1 && s.wk0 != null){ const o = Object.assign({}, s, {wk: s.wk0}); delete o.wk0; return o; }
    return s; });
  await Store.saveLocal(); render();
  toast(`Program starts ${fmtDow(START)}`);
}
const wkLabel = p => p.phase==="M" ? null : `Phase ${p.phase}, Week ${p.n||p.week}`;
function current(){
  const today = new Date();
  const cal = calWeek(today);
  const wk = Math.max(0, cal + (Store.settings.offset||0));
  const p = planAt(wk);
  p.cal = cal; p.before = dayIdx(today) < 0; p.today = today;
  p.weekStart = p.before ? START : addDays(START, cal*7);
  return p;
}
/* Shifting the plan moves this calendar week to another program week. Sessions already logged this week
   move with it, so they still count for the week on screen. Earlier weeks keep the week they were done in. */
async function shiftPlan(offset){
  await safetyCopy("Before Plan Shift");
  const cal = calWeek(new Date()), from = ymd(addDays(START, cal*7)), wk = Math.max(0, cal + offset);
  for (const s of Store.sessions.filter(x => x.date >= from && x.wk !== wk)) await Store.put("sessions", Object.assign({}, s, {wk}));
  await Store.setSettings({offset});
}
function moveFor(st, ctx){
  const pi = ctx.phase==="M" ? (ctx.heavy ? 2 : 1) : ctx.phase-1;
  const g = ctx.gym && GYM[st.k], P = i => (g && g[i]) || st.p[i];
  let mv = P(pi);
  if ((ctx.deload || ctx.noJump) && mv.jump) mv = Object.assign({}, P(0).jump ? P(0) : m("Snap-down","Deload week: no jumps. Stand tall on your toes, arms overhead. Snap arms down and drop fast, landing hip-width on the balls of your feet, heels following. Hips back, chest forward, knees over toes, arms forward as if on the bars. Freeze 2s. Quiet, no knees caving, no rocking","6–8",{demo:"https://theprehabguys.com/vimeo-video/snap-down/"}), {deloadSwap:1});
  return mv;
}
function workoutDef(L, ctx){
  if (ctx.phase!=="M") return W[L];
  const d = MAINT[L]; if (!d) return W[L] || MAINT.B;
  return Object.assign({}, d, {blurb: `${ctx.heavy ? "Phase 3 moves" : "Phase 2 moves"}, ${ctx.msets||2} sets${ctx.noJump ? ", no jumps" : ""}.`});
}
function finFor(L, ctx){ const f = finBase(L, ctx); return ctx.gym ? gymFin(f) : f; }
function finBase(L, ctx){
  if (ctx.gym && L==="B") return GYM_FIN_B;
  if (ctx.gym && ctx.phase==="M" && L==="AC") return GYM_FIN_AC();
  if (ctx.phase==="M") return MAINT[L].fin;
  const pi = ctx.phase-1;
  if (L==="B" && pi===0 && !hasBar(ctx)) return {title:"Doorframe hold + fingertip plank, 3 rounds", steps:[["rounds",3,[["w",20,DOOR_HOLD[0],DOOR_HOLD[1]],["w",20,"Fingertip plank","On spread fingertips, knees down if needed"],["r",20]]]]};
  if (ctx.deload && ctx.phase===3) return W[L].fin[1];
  return W[L].fin[pi];
}
function setsFor(ctx){ return ctx.phase==="M" ? (ctx.msets||2) : PAIRS.sets[ctx.week-1]; }
function formatLine(ctx){
  if (ctx.phase===1){ const i=ctx.week-1; return `${P1.rounds[i]} rounds · ${P1.work[i]}s work / ${P1.rest[i]}s rest`; }
  return `2 strength pairs · ${ctx.sets || setsFor(ctx)} sets each · rest ~60s`;
}

/* ============ Phone storage: IndexedDB, with a localStorage mirror ============ */
const IDB = { db:null,
  open(){ if (this.db) return Promise.resolve(this.db); return new Promise((res, rej) => { const r = indexedDB.open("dh-tracker", 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains("kv")) d.createObjectStore("kv"); if (!d.objectStoreNames.contains("photos")) d.createObjectStore("photos"); }; r.onsuccess = () => { this.db = r.result; res(this.db); }; r.onerror = () => rej(r.error); }); },
  async tx(store, mode, fn){ const d = await this.open(); return new Promise((res, rej) => { const t = d.transaction(store, mode); const q = fn(t.objectStore(store)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); },
  get(store, key){ return this.tx(store, "readonly", o => o.get(key)); },
  set(store, key, val){ return this.tx(store, "readwrite", o => o.put(val, key)); },
  del(store, key){ return this.tx(store, "readwrite", o => o.delete(key)); },
  keys(store){ return this.tx(store, "readonly", o => o.getAllKeys()); }
};

/* ============ Store: the log lives on this phone (IndexedDB, mirrored to localStorage) ============ */
const COLLS = ["sessions","benchmarks","bikes","crashes","checkins","assessments","races"];
const isStrength = s => ["A","B","C","AC"].includes(s.w);
// Strength target counts planned workouts: a day counts when it holds the first of a workout letter in its Mon-Sun week (a repeat of B never stands in for C)
function strDay(ds){
  const mon = monOfYmd(ds), seen = new Set();
  return Store.sessions.filter(s => isStrength(s) && s.date >= mon && s.date <= ds).sort((a, b) => a.date.localeCompare(b.date) || (a.savedAt||0) - (b.savedAt||0))
    .some(s => { const first = !seen.has(s.w); seen.add(s.w); return first && s.date === ds; });
}
const Store = {
  mode:"pending", sessions:[], benchmarks:[], bikes:[], crashes:[], checkins:[], assessments:[], races:[], settings:{offset:0}, ready:false,
  async init(){
    this.mode = "local"; await this.loadLocal();
    try { await migrate(); } catch(e){ console.warn("migration failed", e); }
    this.ready = true; render(); renderSync();
  },
  async loadLocal(){
    let d = null;
    try { d = await IDB.get("kv", "data"); } catch(e){ d = null; }
    const ls = lsGet("dh-data-v1", null);
    // first run on IndexedDB (or IndexedDB was cleared): bring the old localStorage copy across
    if (!d && ls){ d = ls; try { await IDB.set("kv", "data", ls); } catch(e){} }
    // keep whichever copy is newer, in case one write failed
    if (d && ls && (ls.savedAt||0) > (d.savedAt||0)) d = ls;
    d = d || {};
    COLLS.forEach(cn => this[cn] = d[cn]||[]); this.settings = Object.assign({offset:0}, d.settings||{});
    applyProgStart();
    await Life.load(); // personal habits live in their own store
  },
  async saveLocal(){
    const d = {settings:this.settings, savedAt:Date.now()}; COLLS.forEach(cn => d[cn] = this[cn]);
    const ls = lsSet("dh-data-v1", d);
    let idb = true; try { await IDB.set("kv", "data", d); } catch(e){ idb = false; console.warn("IndexedDB save failed", e); }
    saveResult(idb || ls);
  },
  // form hooks run around every save, in this order: ride confidence, crash causes, save, crash routing
  async put(coll, obj){
    obj = crashCauseBefore(coll, rideConfBefore(coll, obj));
    const id = await this.putRaw(coll, obj);
    await crashCauseAfter(coll, id);
    return id;
  },
  async putRaw(coll, obj){
    const id = obj.id || (Date.now().toString(36) + Math.random().toString(36).slice(2,6));
    const data = JSON.parse(JSON.stringify(Object.assign({}, obj, {id, updatedAt:Date.now()})));
    const arr = this[coll]; const i = arr.findIndex(x=>x.id===id); if (i>=0) arr[i]=data; else arr.push(data); await this.saveLocal(); render();
    return id;
  },
  async del(coll, id, o){
    const doc = (this[coll]||[]).find(x => x.id===id);
    if (doc && !(o && o.quiet)) toast(o && o.msg || "Deleted", {undo: () => this.put(coll, doc)});
    this[coll] = this[coll].filter(x=>x.id!==id); await this.saveLocal(); render();
  },
  async setSettings(patch){
    this.settings = Object.assign({}, this.settings, patch);
    await this.saveLocal(); render();
  }
};
/* save status: a dot in the header; it turns red with "Not Saved" when neither copy could be written */
let saveFailed = false;
function saveResult(ok){
  if (ok === !saveFailed) return;
  saveFailed = !ok; renderSync();
  if (!ok) toast("Couldn't save on this phone. Make a backup in Settings now.");
}
function renderSync(){
  const el = $("#sync"); if (!el) return;
  el.className = saveFailed ? "sync fail" : "sync"; el.title = saveFailed ? "Not saved" : "Saved on this phone";
  el.innerHTML = saveFailed ? "<b></b>Not Saved" : "<b></b>Saved on this phone";
}
/* anything unexpected: say so once a minute, keep the last error for a bug report */
{ let last = 0; const oops = err => { try { lsSet("dh-lasterr", {at: new Date().toISOString(), v: APP_VERSION, msg: String(err && (err.stack || err.message) || err).slice(0, 800)}); } catch(e){}
    if (Date.now() - last > 60000){ last = Date.now(); try { toast("Something went wrong. Close and reopen the app if a screen looks off."); } catch(e){} } };
  window.addEventListener("error", e => { if (e.error || e.message) oops(e.error || e.message); });
  window.addEventListener("unhandledrejection", e => oops(e.reason)); }
const byDate = (a,b) => (b.date||"").localeCompare(a.date||"") || (b.savedAt||0)-(a.savedAt||0);

/* last logged result for a station + move */
const MOVE_ALIAS = {"Squat-to-stick":"Snap-down", "Side plank with hip dips":"Side plank with top-leg raise"}; // renamed moves: old log entries still count
const canon = n => MOVE_ALIAS[n] || n;
function lastFor(stKey, move){
  move = canon(move);
  const list = Store.sessions.filter(s => (s.entries||[]).some(e => e.st===stKey && canon(e.move)===move)).sort(byDate);
  if (!list.length) return null;
  const s = list[0];
  return {date:s.date, entries:s.entries.filter(e=>e.st===stKey && canon(e.move)===move)};
}
const isDist = t => /\d+\s*m\b/.test(t||""); // carries are logged in metres
function summarize(entries){
  if (!entries || !entries.length) return "";
  const unit = entries[0].hold ? "s" : entries[0].dist ? " m" : "";
  return entries.map(e => `${e.reps}${unit}${e.load ? ` × ${e.load} lb` : ""}`).join(", ");
}

/* after an update, say so once */
{ const seen = lsGet("dh-ver", null); if (seen && seen !== APP_VERSION) setTimeout(() => toast(`Updated to version ${APP_VERSION.replace(/^dh-v/, "")}`), 1200); lsSet("dh-ver", APP_VERSION); }

/* ============ Data updates: each runs once, in order, after a safety copy. Its flag is stored in settings. ============ */
// logs dated before the program started belong to no program week (they used to count for week 1)
async function fixPreStart(){ const k = ymd(START); for (const s of Store.sessions.filter(x => x.date && x.date < k && x.wk !== -1)) await Store.put("sessions", Object.assign({}, s, {wk:-1})); }
// workout weights used to be kg; anything without the lb tag is converted once (also after a restore)
const kgToLb = kg => Math.round(Number(kg) * 2.20462);
async function loadsToLb(){ for (const s of Store.sessions.filter(x => !x.lb && (x.entries||[]).some(e => e.load))) await Store.put("sessions", Object.assign({}, s, {lb:1, entries: s.entries.map(e => e.load ? Object.assign({}, e, {load: kgToLb(e.load)}) : e)})); }
const MIGRATIONS = [
  ["preStartWk", fixPreStart],
  ["loadLb", loadsToLb],
  // the single saved weight becomes the first weigh-in
  ["wtSeed", async () => { const w = Number(Store.settings.weight); if (w && !(Store.weights||[]).length){ const d = ymd(addDays(new Date(), -1)); await Store.put("weights", {id:`wt-${d}`, date:d, time:null, kg:w, savedAt:Date.now()}); } }],
  // old arm pump ticks become the Arm Pump note; "Snow or ice" becomes "Snow"
  ["rideNotesSplit", async () => { for (const s of Store.sessions.filter(x => (x.armpump && !x.rnotes) || x.cond==="Snow or ice")) await Store.put("sessions", Object.assign({}, s, s.armpump && !s.rnotes ? {rnotes:["pump"]} : {}, s.cond==="Snow or ice" ? {cond:"Snow"} : {})); }],
  // old combined park/shuttle entries stay park unless the notes or place say shuttle
  ["shuttleSplit", async () => { for (const s of Store.sessions.filter(x => x.w==="X" && x.act==="park" && /shuttl/i.test(`${x.notes||""} ${x.place||""}`))) await Store.put("sessions", Object.assign({}, s, {act:"shuttle"})); }],
  // the single fork rebound value becomes LSR (the main rebound dial)
  ["rebSplit", async () => {
    const mv = v => { if (!v || v.forkReb==null) return null; const o = Object.assign({}, v); if (o.forkLSR==null) o.forkLSR = o.forkReb; delete o.forkReb; return o; };
    for (const b of Store.bikes) { const n = mv(b.setup); if (n) await Store.put("bikes", Object.assign({}, b, {setup:n})); }
    for (const x of (Store.setups||[])) { const n = mv(x.vals); if (n) await Store.put("setups", Object.assign({}, x, {vals:n})); }
    for (const x of Store.races) { const n = x.setup && mv(x.setup.vals); if (n) await Store.put("races", Object.assign({}, x, {setup:Object.assign({}, x.setup, {vals:n})})); } }],
  // pre-ride check is bike-only (gear items dropped, custom items kept); Tyre becomes Tire in stored names
  ["bikeCheck", async () => {
    const GEAR = ["Helmet, goggles and pads","Neck brace and back protector","Water, tools, phone and first aid"], tire = x => String(x).replace(/Tyre/g,"Tire").replace(/tyre/g,"tire");
    if (Store.settings.checklist) await Store.setSettings({checklist: Store.settings.checklist.filter(x => !GEAR.includes(x)).map(tire)});
    for (const b of Store.bikes.filter(x => (x.services||[]).some(sv => /tyre/i.test(sv.name||"")))) await Store.put("bikes", Object.assign({}, b, {services: b.services.map(sv => Object.assign({}, sv, {name: tire(sv.name||"")}))})); }],
  // each bike's single name splits into make + model (known brands) or stays as the nickname
  ["bikeNames", async () => { for (const b of Store.bikes.filter(x => x.make==null && x.model==null && x.nickname==null)) { const p = splitBikeName(b.name); await Store.put("bikes", Object.assign({}, b, p, {name: bikeLabel(Object.assign({}, b, p))})); } }],
];
async function migrate(){
  const todo = MIGRATIONS.filter(([k]) => !Store.settings[k]);
  if (!todo.length) return;
  if (COLLS.some(cn => (Store[cn]||[]).length)) await safetyCopy("Before Update");
  for (const [k, fn] of todo){ try { await fn(); await Store.setSettings({[k]:1}); } catch(e){ console.warn("data update failed", k, e); } }
}
// small slash-stripe title used by the plate headers (Weekly, Monthly, Plan, Race, crew pages)
const slashTtl = t => `<div class="dqttl"><span class="dqslash" aria-hidden="true"><i></i><i></i><i></i><i></i></span><h2>${esc(t)}</h2></div>`;
// one date-range style: "Dec 7 – 13", or "Dec 28 – Jan 3" across months
const fmtRange = (a, b) => a.getMonth()===b.getMonth() ? `${fmtD(a)} – ${b.getDate()}` : `${fmtD(a)} – ${fmtD(b)}`;
