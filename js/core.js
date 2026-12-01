"use strict";
const APP_VERSION = "dh-v57"; // keep in step with VERSION in sw.js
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
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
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
  const phase = Math.floor(wk/6)+1, week = wk%6+1;
  return {wk, phase, week, deload: week===6};
}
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
  let mv = st.p[pi];
  if ((ctx.deload || ctx.noJump) && mv.jump) mv = Object.assign({}, st.p[0].jump ? st.p[0] : m("Snap-down","Deload week: no jumps. Stand tall on your toes, arms overhead. Snap arms down and drop fast, landing hip-width on the balls of your feet, heels following. Hips back, chest forward, knees over toes, arms forward as if on the bars. Freeze 2s. Quiet, no knees caving, no rocking","6–8",{demo:"https://theprehabguys.com/vimeo-video/snap-down/"}), {deloadSwap:1});
  return mv;
}
function workoutDef(L, ctx){
  if (ctx.phase!=="M") return W[L];
  const d = MAINT[L]; if (!d) return W[L] || MAINT.B;
  return Object.assign({}, d, {blurb: `${ctx.heavy ? "Phase 3 moves" : "Phase 2 moves"}, ${ctx.msets||2} sets${ctx.noJump ? ", no jumps" : ""}.`});
}
function finFor(L, ctx){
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

/* ============ Store: account db with local fallback ============ */
const IS_APP = !!window.DH_APP;
const COLLS = ["sessions","benchmarks","bikes","crashes","checkins","assessments","races"];
const isStrength = s => ["A","B","C","AC"].includes(s.w);
const Store = {
  mode:"pending", sessions:[], benchmarks:[], bikes:[], crashes:[], checkins:[], assessments:[], races:[], settings:{offset:0}, db:null, ready:false,
  async init(){
    let use = null;
    for (let i=0; i<30 && !use && !IS_APP; i++){ if (window.claude && typeof window.claude.use==="function") use = window.claude.use.bind(window.claude); else await new Promise(r=>setTimeout(r,100)); }
    let db = null;
    if (use){ try { db = await Promise.race([use("db"), new Promise(r=>setTimeout(()=>r(null), 10000))]); } catch(e){ db = null; } }
    if (db){ this.db = db; this.mode = "db"; this.subscribe(); }
    else { this.mode = "local"; await this.loadLocal(); this.ready = true; render(); }
    renderSync();
  },
  subscribe(){
    let got = 0; const done = () => { if (++got >= COLLS.length+1 && !this.ready){ this.ready = true; clearTimeout(this.t); } render(); };
    this.t = setTimeout(()=>{ if(!this.ready){ this.ready = true; render(); toast("Your log is slow to load. Showing what's here so far."); } }, 10000);
    const fail = async e => { console.warn("db error", e); if (!this.ready){ this.mode="local"; await this.loadLocal(); this.ready=true; renderSync(); render(); } };
    COLLS.forEach(cn => this.db.collection(cn).onSnapshot(s => { this[cn] = s.docs.map(d => Object.assign({id:d.id}, d.data())); done(); }, fail));
    this.db.doc("settings/main").onSnapshot(s => { this.settings = Object.assign({offset:0}, s.exists ? s.data() : {}); done(); }, fail);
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
  },
  async saveLocal(){
    const d = {settings:this.settings, savedAt:Date.now()}; COLLS.forEach(cn => d[cn] = this[cn]);
    lsSet("dh-data-v1", d);
    try { await IDB.set("kv", "data", d); } catch(e){ console.warn("IndexedDB save failed", e); }
  },
  async put(coll, obj){
    const id = obj.id || (Date.now().toString(36) + Math.random().toString(36).slice(2,6));
    const data = JSON.parse(JSON.stringify(Object.assign({}, obj, {id, updatedAt:Date.now()})));
    if (this.mode==="db"){ await this.db.collection(coll).doc(id).set(data); }
    else { const arr = this[coll]; const i = arr.findIndex(x=>x.id===id); if (i>=0) arr[i]=data; else arr.push(data); await this.saveLocal(); render(); }
    return id;
  },
  async del(coll, id, o){
    const doc = (this[coll]||[]).find(x => x.id===id);
    if (doc && !(o && o.quiet)) toast(o && o.msg || "Deleted", {undo: () => this.put(coll, doc)});
    if (this.mode==="db"){ await this.db.collection(coll).doc(id).delete(); }
    else { this[coll] = this[coll].filter(x=>x.id!==id); await this.saveLocal(); render(); }
  },
  async setSettings(patch){
    this.settings = Object.assign({}, this.settings, patch);
    if (this.mode==="db"){ await this.db.doc("settings/main").set(this.settings); } else { await this.saveLocal(); render(); }
  }
};
function renderSync(){
  const el = $("#sync");
  if (Store.mode==="db"){ el.className="sync db"; el.innerHTML="<b></b>Saved to your account"; }
  else if (Store.mode==="local"){ el.className="sync"; el.innerHTML="<b></b>Saved on this phone"; }
}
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
function summarize(entries){
  if (!entries || !entries.length) return "";
  const unit = entries[0].hold ? "s" : "";
  return entries.map(e => `${e.reps}${unit}${e.load ? ` × ${e.load}kg` : ""}`).join(", ");
}

/* after an update, say so once */
{ const seen = lsGet("dh-ver", null); if (seen && seen !== APP_VERSION) setTimeout(() => toast(`Updated to version ${APP_VERSION.replace(/^dh-v/, "")}`), 1200); lsSet("dh-ver", APP_VERSION); }
