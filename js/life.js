"use strict";
/* ============ Life: personal habits, kept apart from racing ============
   Life habits, their names and the Grateful For line (entered in the Daily Check-In) live in their own store ("life").
   Nothing here is in COLLS or settings, so crew pages and briefs never read it. It is saved in the one backup file under "life".
   Water, Vitamins, Meditation, Lights Out and Mood Tonight stay in the race data (the crew reads them)
   and are only shown and logged here. */
const Life = { habits:[], days:{}, notes:{}, rates:{}, hnotes:{}, lastBackup:null, savedAt:0,
  async load(){
    let d = null; try { d = await IDB.get("kv", "life"); } catch(e){ d = null; }
    const ls = lsGet("dh-life-v1", null);
    if (ls && (!d || (ls.savedAt||0) > (d.savedAt||0))) d = ls;
    d = d || {};
    this.habits = d.habits || []; this.days = d.days || {}; this.notes = d.notes || {}; this.rates = d.rates || {}; this.hnotes = d.hnotes || {}; this.lastBackup = d.lastBackup || null; this.savedAt = d.savedAt || 0;
  },
  data(){ return {app:"privateer-life", version:1, exportedAt:new Date().toISOString(), habits:this.habits, days:this.days, notes:this.notes, rates:this.rates, hnotes:this.hnotes, lastBackup:this.lastBackup, savedAt:this.savedAt}; },
  async save(){
    this.savedAt = Date.now(); const d = this.data(); lsSet("dh-life-v1", d);
    try { await IDB.set("kv", "life", d); } catch(e){ console.warn("Life save failed", e); }
    render();
  }
};
{ const _ll = Store.loadLocal; Store.loadLocal = async function(){ await _ll.call(this); await Life.load(); }; }
const lifeDone = (ds, k) => !!((Life.days[ds]||{})[k]);
const lifeMini = (ds, k) => (Life.days[ds]||{})[k]==="m"; // smallest version: counts toward the target, shown half filled
const lifeNote = ds => Life.notes[ds] || {};
const lifeCount = (k, days) => days.filter(ds => lifeDone(ds, k)).length;
const lifeHabit = k => Life.habits.find(h => h.k===k);

// Grateful For lines used to sit in the race data: move them into Life once
MIGRATIONS.push(["lifeGrateful", async () => {
  const list = (Store.daily||[]).filter(d => d.grateful); if (!list.length) return;
  list.forEach(d => { Life.notes[d.date] = Object.assign({}, Life.notes[d.date], {grateful: d.grateful}); });
  await Life.save();
  for (const d of list){ const o = Object.assign({}, d); delete o.grateful; await Store.put("daily", o); }
}]);

/* ----- Life tab ----- */
function lifeTile(h, ds, days){
  const on = lifeDone(ds, h.k), mini = lifeMini(ds, h.k), n = lifeCount(h.k, days);
  return `<button type="button" class="habtile${mini?" mini":""}" data-act="lifetap" data-lp="lifemini" data-k="${esc(h.k)}" aria-pressed="${on}"><b>${on?"✓ ":""}${esc(h.t)}</b><span>${n}/${h.tg}${n>=h.tg?" · on track":""}${mini?" · Mini":""}</span>${lifeHNote(ds, h.k)?`<small class="habnote">${esc(lifeHNote(ds, h.k))}</small>`:""}${h.when?`<small class="habwhen">${esc(h.when)}</small>`:""}</button>`;
}
function medRow(c){
  const n = medWeek(c).length, g = mindGoal();
  return `<div class="todayrow habrow" style="cursor:default"><span class="grow mw0"><b>Meditation</b> <span class="muted">· ${n} of ${g}</span>${stripeGauge(n/g)}</span>
    <button class="btn sm primary" data-act="mindlog" data-lp="medmini" data-k="med">Meditation</button></div>`;
}
function lifeTargets(){
  return targetsList(true) + `<span class="label">Life Habits</span><div class="tglist">${Life.habits.map(h => `<div class="tgrow"><span><input class="lifename" data-k="${esc(h.k)}" maxlength="30" value="${esc(h.t)}" aria-label="Name: ${esc(h.t)}"> <button type="button" class="linkbtn small" data-act="lifedel" data-k="${esc(h.k)}">Remove</button> <button type="button" class="linkbtn small" data-act="liferateon" data-k="${esc(h.k)}" aria-pressed="${!!h.rate}" aria-label="Rating" style="vertical-align:middle;color:${h.rate?"var(--s1)":"var(--muted)"}">${CHILI.replace(/34/g,"18")}</button><input class="lifewhen" data-k="${esc(h.k)}" maxlength="24" value="${esc(h.when||"")}" placeholder="When" aria-label="When: ${esc(h.t)}"></span><div class="tgstep"><button type="button" data-act="lifetg" data-k="${esc(h.k)}" data-d="-1" aria-label="Lower ${esc(h.t)}">−</button><output class="num">${esc(h.tg)}</output><button type="button" data-act="lifetg" data-k="${esc(h.k)}" data-d="1" aria-label="Raise ${esc(h.t)}">+</button></div></div>`).join("")}</div>
    <form class="row g8 lifeadd"><div class="field f1" style="margin:0"><input id="life-new" maxlength="30" aria-label="New Habit"></div><button class="btn sm primary">Add Habit</button></form>`;
}
let lifeRange = lsGet("dh-lrange", "wk"), lifeWkOff = 0; // Week view: 0 = this week, -1 = last week
const lifeOpen = {}; // Targets and Backup stay open across re-renders
document.addEventListener("toggle", e => { const k = e.target.dataset && e.target.dataset.life; if (k) lifeOpen[k] = e.target.open; }, true);
function renderLife(c){
  const ds = todayKey(), days = monWeek(0);
  let h = `<h2 style="font-size:40px;font-weight:800;text-transform:uppercase;line-height:1">Life</h2>`;
  h += `<section class="stack g8">${habitsRow(c)}${medRow(c)}</section>`;
  if (Life.habits.length) h += `<div class="row wrap g8">${Life.habits.map(x => lifeTile(x, ds, days)).join("")}</div>`;
  h += `<div class="seg" role="tablist" style="display:flex">${[["wk","Week"],["4wk","4 Weeks"]].map(([v,t]) => `<button data-act="liferange" data-v="${v}" aria-pressed="${lifeRange===v}" class="f1">${t}</button>`).join("")}</div>`;
  if (lifeRange==="4wk"){ const d28 = lastNDays(28); h += `<section class="card stack g14"><span class="label">Last 4 Weeks · ${esc(fmtD(parseYmd(d28[0])))} to today</span>${habitGridN(d28, "life")}${sleepChartN(d28)}${checkinStrips(d28)}${weightRowN(d28)}</section>`; }
  else { const wd = monWeek(lifeWkOff), arrow = (d, dis, lbl, path) => `<button type="button" class="iconbtn" data-act="lifewk" data-d="${d}" aria-label="${lbl}" ${dis?"disabled":""}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></button>`;
    const title = lifeWkOff===0 ? "This Week" : `Week of ${fmtD(parseYmd(wd[0]))}`;
    h += `<section class="card stack g14"><div class="row between g8">${arrow(-1, lifeWkOff<=-52, "Previous week", "M15 6l-6 6 6 6")}<div class="stack tc" style="gap:2px"><span class="label">${esc(title)}</span>${lifeWkOff<0?`<button type="button" class="linkbtn small" data-act="lifewk" data-d="0">Back To This Week</button>`:""}</div>${arrow(1, lifeWkOff>=0, "Next week", "M9 6l6 6-6 6")}</div>${habitGrid(wd, "life")}${sleepChart(wd)}${checkinStrips(wd)}${weightRowN(wd)}</section>`; }
  h += weightCard();
  h += `<details class="ref card" data-life="tg" ${lifeOpen.tg?"open":""}><summary>Targets</summary><div class="stack mt10">${lifeTargets()}</div></details>`;
  view.innerHTML = h;
}

/* ----- Life data rides in the one backup file (key "life"); merge keeps everything already on the phone ----- */
async function mergeLife(b){
  let added = 0;
  (b.habits||[]).forEach(x => { if (!x || !x.k || !x.t) return; const m = Life.habits.find(h => h.k===x.k || h.t.toLowerCase()===String(x.t).toLowerCase()); if (m) return; Life.habits.push(Object.assign({k:String(x.k), t:String(x.t).slice(0,30), tg: Math.min(7, Math.max(1, Number(x.tg)||1))}, x.rate ? {rate:1} : {})); added++; });
  (b.habits||[]).forEach(x => { const m = x && x.when && Life.habits.find(h => h.k===x.k || h.t.toLowerCase()===String(x.t||"").toLowerCase()); if (m && !m.when) m.when = String(x.when).slice(0,24); });
  (b.habits||[]).forEach(x => { const m = x && x.rate && Life.habits.find(h => h.k===x.k || h.t.toLowerCase()===String(x.t||"").toLowerCase()); if (m) m.rate = 1; });
  Object.entries(b.days||{}).forEach(([ds, o]) => { Life.days[ds] = Object.assign({}, o, Life.days[ds]); });
  Object.entries(b.notes||{}).forEach(([ds, o]) => { Life.notes[ds] = Object.assign({}, o, Life.notes[ds]); });
  Object.entries(b.rates||{}).forEach(([ds, o]) => { Life.rates[ds] = Object.assign({}, o, Life.rates[ds]); });
  Object.entries(b.hnotes||{}).forEach(([ds, o]) => { Life.hnotes[ds] = Object.assign({}, o, Life.hnotes[ds]); });
  // a private merge file can rename a habit it names by key ("rename": true)
  (b.habits||[]).forEach(x => { if (!x || !x.rename || !x.t) return; const m = Life.habits.find(h => h.k===x.k); if (m) m.t = String(x.t).slice(0,30); });
  await Life.save();
  return added;
}
/* optional 1-5 rating on a Life habit (per habit, off by default) */
const CHILI = `<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M14.5 5.5c-.3-1.6.6-3 2-3.5" fill="none" stroke="#3E9A4B" stroke-width="2" stroke-linecap="round"/><path d="M12.6 6.8c2.2-1.5 5.3-.6 6 2 .8 3-1.6 6.6-5.6 9.4-3.4 2.4-7.7 3.6-9.6 2.6-.9-.5-.5-1.4.4-1.9 3-1.6 5.3-3.6 6.5-6.4.8-1.9 1-4.3 2.3-5.7z" fill="currentColor"/></svg>`;
const lifeRate = (ds, k) => (Life.rates[ds]||{})[k] || null;
const lifeHNote = (ds, k) => (Life.hnotes[ds]||{})[k] || "";
async function setLifeHNote(ds, k, v){ v = String(v||"").trim().slice(0,80); const o = Object.assign({}, Life.hnotes[ds]); if (v) o[k] = v; else delete o[k];
  if (Object.keys(o).length) Life.hnotes[ds] = o; else delete Life.hnotes[ds]; await Life.save(); }
/* one entry: optional note, rating if the habit has it, Remove */
function openLifeRate(ds, k){
  const h = lifeHabit(k); if (!h) return; const cur = lifeRate(ds, k), done = lifeDone(ds, k);
  openSheet(`<div class="sheethead"><div><span class="label">${esc(fmtDow(parseYmd(ds)))}${lifeMini(ds, k)?" · Mini":""}</span><h2 class="t30">${esc(h.t)}</h2></div>${closeBtn}</div>
    <div class="field"><label for="lh-note">Note</label><input id="lh-note" data-d="${esc(ds)}" data-k="${esc(k)}" maxlength="80" value="${esc(lifeHNote(ds, k))}"></div>
    ${h.rate ? `<div class="row between" style="color:var(--s1)">${[1,2,3,4,5].map(n => `<button type="button" data-act="liferate" data-d="${esc(ds)}" data-k="${esc(k)}" data-v="${n}" aria-label="${n}" aria-pressed="${cur===n}" style="width:60px;height:60px;border:0;border-radius:50%;padding:0;display:grid;place-items:center;background:var(--surface2);color:${cur && n<=cur ? "var(--s1)" : "color-mix(in srgb, var(--muted) 45%, transparent)"}">${CHILI}</button>`).join("")}</div>` : ""}
    <div class="row g8"><button class="btn primary f1" data-act="close">Done</button>${done?`<button class="btn ghost f1" data-act="liferemove" data-d="${esc(ds)}" data-k="${esc(k)}">Remove</button>`:""}</div>`);
}
const openLifeEntry = openLifeRate;
document.addEventListener("submit", async e => {
  const f = e.target.closest && e.target.closest(".lifeadd"); if (!f) return; e.preventDefault();
  const t = f.querySelector("input").value.trim(); if (!t) return;
  if (Life.habits.some(h => h.t.toLowerCase()===t.toLowerCase())){ toast("Already on the list"); return; }
  Life.habits.push({k: "h" + Date.now().toString(36), t: t.slice(0,30), tg: 3}); await Life.save();
});

TEAM.clicks.push(async (a, t) => {
  if (a==="lifetab"){ tab = "life"; lsSet("dh-tab", tab); closeOverlay(); render(); window.scrollTo(0,0); return true; }
  if (a==="lifetap" || a==="lifeday"){ const ds = a==="lifeday" ? t.dataset.d : todayKey(), k = t.dataset.k; if (!ds || ds > todayKey() || !lifeHabit(k)) return true;
    if (lifeDone(ds, k)){ openLifeEntry(ds, k); return true; }
    Life.days[ds] = Object.assign({}, Life.days[ds], {[k]: 1});
    await Life.save(); if (lifeHabit(k).rate) openLifeRate(ds, k); return true; }
  if (a==="liferemove"){ const ds = t.dataset.d, k = t.dataset.k; const o = Object.assign({}, Life.days[ds]); delete o[k];
    if (Object.keys(o).length) Life.days[ds] = o; else delete Life.days[ds];
    [Life.rates, Life.hnotes].forEach(m => { if (m[ds]){ delete m[ds][k]; if (!Object.keys(m[ds]).length) delete m[ds]; } });
    closeOverlay(); await Life.save(); toast("Removed"); return true; }
  if (a==="liferate"){ const ds = t.dataset.d, k = t.dataset.k, v = Number(t.dataset.v); if (!lifeHabit(k) || !(v>=1 && v<=5)) return true;
    const ni = $("#lh-note"); if (ni) await setLifeHNote(ds, k, ni.value);
    Life.rates[ds] = Object.assign({}, Life.rates[ds], {[k]: v}); await Life.save(); closeOverlay(); return true; }
  if (a==="liferateon"){ const h = lifeHabit(t.dataset.k); if (!h) return true; if (h.rate) delete h.rate; else h.rate = 1; await Life.save(); return true; }
  if (a==="lifewk"){ const d = Number(t.dataset.d); lifeWkOff = d===0 ? 0 : Math.max(-52, Math.min(0, lifeWkOff + d)); render(); return true; }
  if (a==="liferange"){ lifeRange = t.dataset.v==="4wk" ? "4wk" : "wk"; lsSet("dh-lrange", lifeRange); render(); return true; }
  if (a==="lifetg"){ const h = lifeHabit(t.dataset.k); if (!h) return true; h.tg = Math.min(7, Math.max(1, h.tg + Number(t.dataset.d))); await Life.save(); return true; }
  if (a==="lifedel"){ const i = Life.habits.findIndex(h => h.k===t.dataset.k); if (i<0) return true; const h = Life.habits[i]; Life.habits.splice(i, 1); await Life.save();
    toast(`${h.t} removed`, {undo: async () => { Life.habits.splice(Math.min(i, Life.habits.length), 0, h); await Life.save(); }}); return true; }
  return false;
});

/* ----- Mini: long-press a Life habit tile or the Meditation buttons to log the smallest version. It counts toward the target and shows half filled. ----- */
async function lifeMiniLog(k){ const ds = todayKey(); if (!lifeHabit(k)) return;
  const o = Object.assign({}, Life.days[ds]), before = o[k]; o[k] = "m"; Life.days[ds] = o; await Life.save();
  toast(`${lifeHabit(k).t} · Mini`, {undo: async () => { const p = Object.assign({}, Life.days[ds]); if (before) p[k] = before; else delete p[k]; if (Object.keys(p).length) Life.days[ds] = p; else delete Life.days[ds]; await Life.save(); }}); }
async function medMiniLog(k){ try { await Store.put("mind", {date:todayKey(), type:k, min:1, mini:1, note:"Mini", savedAt:Date.now()}); } catch(e){ toast("Couldn't save. Try again."); return; }
  const n = medWeek(current()).length, g = mindGoal(); toast(`${mindType(k).t} · Mini · ${n} of ${g} this week`); }
const medMini = ds => { const ms = (Store.mind||[]).filter(m => m.date===ds && isMed(m)); return ms.length > 0 && ms.every(m => m.mini); };
{ let lp = null;
  const end = () => { if (lp){ clearTimeout(lp.t); lp = null; } };
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest("[data-lp]"); if (!b) return; end();
    lp = {b, x:e.clientX, y:e.clientY, t:setTimeout(async () => { const k = b.dataset.k, w = b.dataset.lp; b.dataset.lpFired = "1"; lp = null; try { navigator.vibrate && navigator.vibrate(30); } catch(_){}
      if (w==="lifemini") await lifeMiniLog(k); else if (w==="medmini") await medMiniLog(k); }, 550)}; });
  document.addEventListener("pointermove", e => { if (lp && Math.hypot(e.clientX-lp.x, e.clientY-lp.y) > 12) end(); });
  ["pointerup", "pointercancel"].forEach(ev => document.addEventListener(ev, end));
  document.addEventListener("contextmenu", e => { if (e.target.closest && e.target.closest("[data-lp]")) e.preventDefault(); });
  // the click that follows a long-press must not also toggle the habit
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-lp]"); if (b && b.dataset.lpFired){ delete b.dataset.lpFired; e.stopPropagation(); e.preventDefault(); } }, true);
}
/* ----- Rename a Life habit in Targets (its key stays, so its days keep counting) ----- */
document.addEventListener("change", async e => { const el = e.target.closest && e.target.closest(".lifename"); if (!el) return;
  const h = lifeHabit(el.dataset.k); if (!h) return; const v = el.value.trim().slice(0,30);
  if (!v || Life.habits.some(x => x!==h && x.t.toLowerCase()===v.toLowerCase())){ el.value = h.t; if (v) toast("Already on the list"); return; }
  if (v !== h.t){ h.t = v; await Life.save(); } });
/* ----- Habit anchor: optional short "When" per Life habit, typed in Targets ----- */
document.addEventListener("change", async e => { const el = e.target.closest && e.target.closest(".lifewhen"); if (!el) return;
  const h = lifeHabit(el.dataset.k); if (!h) return; const v = el.value.trim().slice(0,24); if (v) h.when = v; else delete h.when; await Life.save(); });
document.addEventListener("change", e => { const el = e.target; if (el && el.id==="lh-note") setLifeHNote(el.dataset.d, el.dataset.k, el.value); });
/* ----- Life habits inside the Daily Alignment (Evening): same private Life store as the tiles ----- */
function dqBaseHtml(ds){
  const d = dailyFor(ds) || {}, st = overlay._daily || {}, ml = (st.water ?? d.water) || 0, goal = waterGoal(ds), L = v => String(Math.round(v/10)/100), vit = !!(st.vit ?? d.vit);
  const meds = (Store.mind||[]).filter(m => m.date===ds && isMed(m)), med = meds.length > 0;
  const row = (t, sub, btn) => `<div class="row between g8"><b class="grow mw0">${t}${sub?` <span class="small muted">· ${sub}</span>`:""}</b>${btn}</div>`;
  return row("Water", `${L(ml)} of ${L(goal)} L`, `<button type="button" class="btn sm primary" data-dql="water" data-d="${esc(ds)}">+250 ml</button>`)
    + row("Vitamins", "", `<button type="button" class="btn sm ${vit?"primary":"ghost"}" data-dql="vit" data-d="${esc(ds)}" aria-pressed="${vit}">${vit?"✓ Done":"Done"}</button>`)
    + row("Meditation", med ? `${meds.reduce((a,m)=>a+(Number(m.min)||0),0)} min` : "", `<button type="button" class="btn sm ${med?"primary":"ghost"}" data-dql="med" data-d="${esc(ds)}" aria-pressed="${med}">${med?"✓ Done":"Done"}</button>`);
}
function dqLifeHtml(ds){
  return `<span class="label">Life</span>${dqBaseHtml(ds)}${Life.habits.map(h => { const on = lifeDone(ds, h.k), mini = lifeMini(ds, h.k), r = lifeRate(ds, h.k);
    return `<div class="dqlh stack g6"><div class="row between g8"><b class="grow mw0">${esc(h.t)}${mini?` <span class="small muted">· Mini</span>`:""}</b><button type="button" class="btn sm ${on?"primary":"ghost"}" data-dql="tog" data-d="${esc(ds)}" data-k="${esc(h.k)}" aria-pressed="${on}">${on?"✓ Done":"Done"}</button></div>
      ${on ? `${h.rate ? `<div class="row g6" style="color:var(--s1)">${[1,2,3,4,5].map(n => `<button type="button" data-dql="rate" data-d="${esc(ds)}" data-k="${esc(h.k)}" data-r="${n}" aria-label="${n}" aria-pressed="${r===n}" style="width:40px;height:40px;border:0;border-radius:50%;padding:0;display:grid;place-items:center;background:var(--surface2);color:${r && n<=r ? "var(--s1)" : "color-mix(in srgb, var(--muted) 45%, transparent)"}">${CHILI.replace(/34/g,"24")}</button>`).join("")}</div>` : ""}
      <div class="field" style="margin:0"><input class="dqlnote" data-d="${esc(ds)}" data-k="${esc(h.k)}" maxlength="80" value="${esc(lifeHNote(ds, h.k))}" placeholder="Note" aria-label="Note: ${esc(h.t)}"></div>` : ""}</div>`; }).join("")}`;
}
{ const _odl = openDaily; openDaily = (ds, preset) => { _odl(ds, preset); ds = ds || todayKey(); const eve = $("#dq-eve"); if (!eve) return;
    eve.insertAdjacentHTML("beforeend", `<div id="dq-life" class="stack g8" style="border-top:1px solid var(--line);padding-top:12px">${dqLifeHtml(ds)}</div>`); }; }
const dqLifeDraw = ds => { const box = $("#dq-life"); if (box) box.innerHTML = dqLifeHtml(ds); };
document.addEventListener("click", async e => { const b = e.target.closest && e.target.closest("[data-dql]"); if (!b) return; const ds = b.dataset.d, k = b.dataset.k; if (!ds || ds > todayKey()) return;
  const w = b.dataset.dql;
  if (w==="water" || w==="vit"){ // the open sheet keeps its own copy of the day, so change both
    const st = overlay._daily || {}, cur = dailyFor(ds) || {}, patch = w==="water" ? {water: ((st.water ?? cur.water) || 0) + 250} : {vit: !(st.vit ?? cur.vit)};
    Object.assign(st, patch); await Store.put("daily", Object.assign({}, cur, patch, {id: cur.id || "d"+ds.replace(/-/g,""), date:ds, savedAt: cur.savedAt || Date.now()})); dqLifeDraw(ds); return; }
  if (w==="med"){ const meds = (Store.mind||[]).filter(m => m.date===ds && isMed(m));
    if (meds.length) await Store.del("mind", meds[meds.length-1].id, {msg:"Meditation removed"}); else await Store.put("mind", {date:ds, type:"med", min:10, note:"", savedAt:Date.now()});
    dqLifeDraw(ds); return; }
  if (!lifeHabit(k)) return;
  if (b.dataset.dql==="tog"){ const o = Object.assign({}, Life.days[ds]);
    if (o[k]){ delete o[k]; [Life.rates, Life.hnotes].forEach(m => { if (m[ds]){ delete m[ds][k]; if (!Object.keys(m[ds]).length) delete m[ds]; } }); } else o[k] = 1;
    if (Object.keys(o).length) Life.days[ds] = o; else delete Life.days[ds]; }
  else if (b.dataset.dql==="rate"){ const v = Number(b.dataset.r); if (!(v>=1 && v<=5)) return; const cur = lifeRate(ds, k); const o = Object.assign({}, Life.rates[ds]); if (cur===v) delete o[k]; else o[k] = v; if (Object.keys(o).length) Life.rates[ds] = o; else delete Life.rates[ds]; }
  await Life.save(); dqLifeDraw(ds); });
document.addEventListener("change", e => { const el = e.target; if (el && el.classList && el.classList.contains("dqlnote")) setLifeHNote(el.dataset.d, el.dataset.k, el.value); });
