"use strict";
/* ============ Life: personal habits, kept apart from racing ============
   Life habits, their names and the Grateful For line (entered in the Daily Check-In) live in their own store ("life").
   Nothing here is in COLLS or settings, so crew pages and briefs never read it. It is saved in the one backup file under "life".
   Water, Vitamins, Meditation, Lights Out and Mood Tonight stay in the race data (the crew reads them)
   and are only shown and logged here. */
const Life = { habits:[], days:{}, notes:{}, rates:{}, lastBackup:null, savedAt:0,
  async load(){
    let d = null; try { d = await IDB.get("kv", "life"); } catch(e){ d = null; }
    const ls = lsGet("dh-life-v1", null);
    if (ls && (!d || (ls.savedAt||0) > (d.savedAt||0))) d = ls;
    d = d || {};
    this.habits = d.habits || []; this.days = d.days || {}; this.notes = d.notes || {}; this.rates = d.rates || {}; this.lastBackup = d.lastBackup || null; this.savedAt = d.savedAt || 0;
  },
  data(){ return {app:"privateer-life", version:1, exportedAt:new Date().toISOString(), habits:this.habits, days:this.days, notes:this.notes, rates:this.rates, lastBackup:this.lastBackup, savedAt:this.savedAt}; },
  async save(){
    this.savedAt = Date.now(); const d = this.data(); lsSet("dh-life-v1", d);
    try { await IDB.set("kv", "life", d); } catch(e){ console.warn("Life save failed", e); }
    render();
  }
};
{ const _ll = Store.loadLocal; Store.loadLocal = async function(){ await _ll.call(this); await Life.load(); }; }
const lifeDone = (ds, k) => !!((Life.days[ds]||{})[k]);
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
  const on = lifeDone(ds, h.k), n = lifeCount(h.k, days);
  return `<button type="button" class="habtile" data-act="lifetap" data-k="${esc(h.k)}" aria-pressed="${on}"><b>${on?"✓ ":""}${esc(h.t)}</b><span>${n}/${h.tg}${n>=h.tg?" · on track":""}</span></button>`;
}
function medRow(c){
  const n = medWeek(c).length, g = mindGoal();
  return `<div class="todayrow habrow" style="cursor:default"><span class="grow mw0"><b>Meditation</b> <span class="muted">· ${n} of ${g}</span>${stripeGauge(n/g)}</span>
    <button class="btn sm ghost" data-act="mindlog" data-k="happier">Happier</button><button class="btn sm primary" data-act="mindlog" data-k="med">Meditation</button></div>`;
}
function lifeTargets(){
  return targetsList(true) + `<span class="label">Life Habits</span><div class="tglist">${Life.habits.map(h => `<div class="tgrow"><span>${esc(h.t)} <button type="button" class="linkbtn small" data-act="lifedel" data-k="${esc(h.k)}">Remove</button> <button type="button" class="linkbtn small" data-act="liferateon" data-k="${esc(h.k)}" aria-pressed="${!!h.rate}" aria-label="Rating" style="vertical-align:middle;color:${h.rate?"var(--s1)":"var(--muted)"}">${CHILI.replace(/34/g,"18")}</button></span><div class="tgstep"><button type="button" data-act="lifetg" data-k="${esc(h.k)}" data-d="-1" aria-label="Lower ${esc(h.t)}">−</button><output class="num">${esc(h.tg)}</output><button type="button" data-act="lifetg" data-k="${esc(h.k)}" data-d="1" aria-label="Raise ${esc(h.t)}">+</button></div></div>`).join("")}</div>
    <form class="row g8 lifeadd"><div class="field f1" style="margin:0"><input id="life-new" maxlength="30" aria-label="New Habit"></div><button class="btn sm primary">Add Habit</button></form>`;
}
let lifeRange = lsGet("dh-lrange", "wk");
const lifeOpen = {}; // Targets and Backup stay open across re-renders
document.addEventListener("toggle", e => { const k = e.target.dataset && e.target.dataset.life; if (k) lifeOpen[k] = e.target.open; }, true);
function renderLife(c){
  const ds = todayKey(), days = monWeek(0);
  let h = `<h2 style="font-size:40px;font-weight:800;text-transform:uppercase;line-height:1">Life</h2>`;
  h += `<section class="stack g8">${habitsRow(c)}${medRow(c)}</section>`;
  if (Life.habits.length) h += `<div class="row wrap g8">${Life.habits.map(x => lifeTile(x, ds, days)).join("")}</div>`;
  h += `<div class="seg" role="tablist" style="display:flex">${[["wk","Week"],["4wk","4 Weeks"]].map(([v,t]) => `<button data-act="liferange" data-v="${v}" aria-pressed="${lifeRange===v}" class="f1">${t}</button>`).join("")}</div>`;
  if (lifeRange==="4wk"){ const d28 = lastNDays(28); h += `<section class="card stack g14"><span class="label">Last 4 Weeks · ${esc(fmtD(parseYmd(d28[0])))} to today</span>${habitGridN(d28, "life")}${sleepChartN(d28)}${checkinStrips(d28)}${weightRowN(d28)}</section>`; }
  else h += `<section class="card stack g14"><span class="label">This Week</span>${habitGrid(days, "life")}${sleepChart(days)}${checkinStrips(days)}${weightRowN(days)}</section>`;
  h += weightCard();
  h += `<details class="ref card" data-life="tg" ${lifeOpen.tg?"open":""}><summary>Targets</summary><div class="stack mt10">${lifeTargets()}</div></details>`;
  view.innerHTML = h;
}

/* ----- Life data rides in the one backup file (key "life"); merge keeps everything already on the phone ----- */
async function mergeLife(b){
  let added = 0;
  (b.habits||[]).forEach(x => { if (!x || !x.k || !x.t) return; const m = Life.habits.find(h => h.k===x.k || h.t.toLowerCase()===String(x.t).toLowerCase()); if (m) return; Life.habits.push(Object.assign({k:String(x.k), t:String(x.t).slice(0,30), tg: Math.min(7, Math.max(1, Number(x.tg)||1))}, x.rate ? {rate:1} : {})); added++; });
  (b.habits||[]).forEach(x => { const m = x && x.rate && Life.habits.find(h => h.k===x.k || h.t.toLowerCase()===String(x.t||"").toLowerCase()); if (m) m.rate = 1; });
  Object.entries(b.days||{}).forEach(([ds, o]) => { Life.days[ds] = Object.assign({}, o, Life.days[ds]); });
  Object.entries(b.notes||{}).forEach(([ds, o]) => { Life.notes[ds] = Object.assign({}, o, Life.notes[ds]); });
  Object.entries(b.rates||{}).forEach(([ds, o]) => { Life.rates[ds] = Object.assign({}, o, Life.rates[ds]); });
  await Life.save();
  return added;
}
/* optional 1-5 rating on a Life habit (per habit, off by default) */
const CHILI = `<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M14.5 5.5c-.3-1.6.6-3 2-3.5" fill="none" stroke="#3E9A4B" stroke-width="2" stroke-linecap="round"/><path d="M12.6 6.8c2.2-1.5 5.3-.6 6 2 .8 3-1.6 6.6-5.6 9.4-3.4 2.4-7.7 3.6-9.6 2.6-.9-.5-.5-1.4.4-1.9 3-1.6 5.3-3.6 6.5-6.4.8-1.9 1-4.3 2.3-5.7z" fill="currentColor"/></svg>`;
const lifeRate = (ds, k) => (Life.rates[ds]||{})[k] || null;
function openLifeRate(ds, k){
  const h = lifeHabit(k); if (!h) return; const cur = lifeRate(ds, k);
  openSheet(`<div class="sheethead"><div><span class="label">${esc(fmtDow(parseYmd(ds)))}</span><h2 class="t30">${esc(h.t)}</h2></div>${closeBtn}</div>
    <div class="row between" style="color:var(--s1)">${[1,2,3,4,5].map(n => `<button type="button" data-act="liferate" data-d="${esc(ds)}" data-k="${esc(k)}" data-v="${n}" aria-label="${n}" aria-pressed="${cur===n}" style="width:60px;height:60px;border:0;border-radius:50%;padding:0;display:grid;place-items:center;background:var(--surface2);color:${cur && n<=cur ? "var(--s1)" : "color-mix(in srgb, var(--muted) 45%, transparent)"}">${CHILI}</button>`).join("")}</div>
    <button class="btn ghost block" data-act="close">Skip</button>`);
}
document.addEventListener("submit", async e => {
  const f = e.target.closest && e.target.closest(".lifeadd"); if (!f) return; e.preventDefault();
  const t = f.querySelector("input").value.trim(); if (!t) return;
  if (Life.habits.some(h => h.t.toLowerCase()===t.toLowerCase())){ toast("Already on the list"); return; }
  Life.habits.push({k: "h" + Date.now().toString(36), t: t.slice(0,30), tg: 3}); await Life.save();
});

TEAM.clicks.push(async (a, t) => {
  if (a==="lifetab"){ tab = "life"; lsSet("dh-tab", tab); closeOverlay(); render(); window.scrollTo(0,0); return true; }
  if (a==="lifetap" || a==="lifeday"){ const ds = a==="lifeday" ? t.dataset.d : todayKey(), k = t.dataset.k; if (!ds || ds > todayKey() || !lifeHabit(k)) return true;
    const o = Object.assign({}, Life.days[ds]), on = !o[k]; if (on) o[k] = 1; else delete o[k];
    if (Object.keys(o).length) Life.days[ds] = o; else delete Life.days[ds];
    if (!on && Life.rates[ds]){ delete Life.rates[ds][k]; if (!Object.keys(Life.rates[ds]).length) delete Life.rates[ds]; }
    await Life.save(); if (on && lifeHabit(k).rate) openLifeRate(ds, k); return true; }
  if (a==="liferate"){ const ds = t.dataset.d, k = t.dataset.k, v = Number(t.dataset.v); if (!lifeHabit(k) || !(v>=1 && v<=5)) return true;
    Life.rates[ds] = Object.assign({}, Life.rates[ds], {[k]: v}); await Life.save(); closeOverlay(); return true; }
  if (a==="liferateon"){ const h = lifeHabit(t.dataset.k); if (!h) return true; if (h.rate) delete h.rate; else h.rate = 1; await Life.save(); return true; }
  if (a==="liferange"){ lifeRange = t.dataset.v==="4wk" ? "4wk" : "wk"; lsSet("dh-lrange", lifeRange); render(); return true; }
  if (a==="lifetg"){ const h = lifeHabit(t.dataset.k); if (!h) return true; h.tg = Math.min(7, Math.max(1, h.tg + Number(t.dataset.d))); await Life.save(); return true; }
  if (a==="lifedel"){ const i = Life.habits.findIndex(h => h.k===t.dataset.k); if (i<0) return true; const h = Life.habits[i]; Life.habits.splice(i, 1); await Life.save();
    toast(`${h.t} removed`, {undo: async () => { Life.habits.splice(Math.min(i, Life.habits.length), 0, h); await Life.save(); }}); return true; }
  return false;
});
