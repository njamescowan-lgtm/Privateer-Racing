"use strict";
/* ============ Life: personal habits, kept apart from racing ============
   Life habits, their names and the evening Grateful For line live in their own store ("life").
   Nothing here is in COLLS or settings, so the crew, the race backup and safety copies never see it.
   Water, Vitamins, Meditation, Lights Out and Mood Tonight stay in the race data (the crew reads them)
   and are only shown and logged here. */
const Life = { habits:[], days:{}, notes:{}, lastBackup:null, savedAt:0,
  async load(){
    let d = null; try { d = await IDB.get("kv", "life"); } catch(e){ d = null; }
    const ls = lsGet("dh-life-v1", null);
    if (ls && (!d || (ls.savedAt||0) > (d.savedAt||0))) d = ls;
    d = d || {};
    this.habits = d.habits || []; this.days = d.days || {}; this.notes = d.notes || {}; this.lastBackup = d.lastBackup || null; this.savedAt = d.savedAt || 0;
  },
  data(){ return {app:"privateer-life", version:1, exportedAt:new Date().toISOString(), habits:this.habits, days:this.days, notes:this.notes, lastBackup:this.lastBackup, savedAt:this.savedAt}; },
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
function eveningRow(ds){
  const d = dailyFor(ds)||{}, done = !!(d.moodPM || lifeNote(ds).grateful);
  const chev = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
  return `<button class="todayrow cirow${done?" done":""}" data-act="evening"><span class="ciarc" aria-hidden="true"><span class="cihalf l on"><i></i></span><span class="cihalf r${done?" on":""}"><i></i></span><span class="cihz"></span></span><span class="grow"><b>Evening</b></span>${chev}</button>`;
}
function lifeTargets(){
  return targetsList(true) + `<span class="label">Life Habits</span><div class="tglist">${Life.habits.map(h => `<div class="tgrow"><span>${esc(h.t)} <button type="button" class="linkbtn small" data-act="lifedel" data-k="${esc(h.k)}">Remove</button></span><div class="tgstep"><button type="button" data-act="lifetg" data-k="${esc(h.k)}" data-d="-1" aria-label="Lower ${esc(h.t)}">−</button><output class="num">${esc(h.tg)}</output><button type="button" data-act="lifetg" data-k="${esc(h.k)}" data-d="1" aria-label="Raise ${esc(h.t)}">+</button></div></div>`).join("")}</div>
    <form class="row g8 lifeadd"><div class="field f1" style="margin:0"><input id="life-new" maxlength="30" aria-label="New Habit"></div><button class="btn sm primary">Add Habit</button></form>`;
}
const lifeOpen = {}; // Targets and Backup stay open across re-renders
document.addEventListener("toggle", e => { const k = e.target.dataset && e.target.dataset.life; if (k) lifeOpen[k] = e.target.open; }, true);
function renderLife(c){
  const ds = todayKey(), days = monWeek(0);
  let h = `<h2 style="font-size:40px;font-weight:800;text-transform:uppercase;line-height:1">Life</h2>`;
  h += `<section class="stack g8">${habitsRow(c)}${medRow(c)}${eveningRow(ds)}</section>`;
  if (Life.habits.length) h += `<div class="row wrap g8">${Life.habits.map(x => lifeTile(x, ds, days)).join("")}</div>`;
  h += `<section class="card stack"><span class="label">This Week</span>${habitGrid(days, "life")}</section>`;
  h += `<details class="ref card" data-life="tg" ${lifeOpen.tg?"open":""}><summary>Targets</summary><div class="stack mt10">${lifeTargets()}</div></details>`;
  h += `<details class="ref card" data-life="bk" ${lifeOpen.bk?"open":""}><summary>Life Backup</summary><div class="stack mt10"><div class="small muted">${Life.lastBackup?`Last backup: ${esc(fmtDow(new Date(Life.lastBackup)))}`:"No backup yet"}</div>
    <div class="row wrap"><button class="btn sm primary" data-act="lifebackup">Save Life Backup</button><label class="btn sm ghost" for="life-file">Restore Life</label><input id="life-file" type="file" accept=".txt,.json,text/plain,application/json" hidden></div></div></details>`;
  view.innerHTML = h;
}

/* ----- Evening: Mood Tonight (shared with the crew) and Grateful For (Life only) ----- */
function openEvening(ds){
  ds = ds || todayKey(); const d = dailyFor(ds) || {}; const st = {moodPM: d.moodPM ?? null};
  openSheet(`<div class="sheethead"><div><span class="label">${esc(fmtDow(parseYmd(ds)))}</span><h2 class="t30">Evening</h2></div>${closeBtn}</div>
    <div class="field"><label>Mood Tonight</label><div class="scale" id="ev-pm">${[1,2,3,4,5].map(n=>`<button type="button" data-v="${n}" aria-pressed="${st.moodPM===n}">${n}</button>`).join("")}</div><div class="scalelbl"><span>Low</span><span>Great</span></div></div>
    <div class="field"><label for="ev-g">Grateful For</label><input id="ev-g" maxlength="120" value="${esc(lifeNote(ds).grateful||"")}"></div>
    <button class="btn primary block" data-act="evesave" data-d="${esc(ds)}">Save</button>`);
  overlay._eve = st;
  const g = $("#ev-pm"); tintScale(g, "mood");
  g.addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; const v = Number(b.dataset.v); st.moodPM = st.moodPM===v ? null : v; g.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed", String(Number(x.dataset.v)===st.moodPM))); });
}
async function saveEvening(ds){
  const st = overlay._eve || {}, gr = ($("#ev-g")||{value:""}).value.trim(), ex = dailyFor(ds);
  try {
    if ((ex && ex.moodPM) !== st.moodPM && (ex || st.moodPM)) await Store.put("daily", Object.assign({}, ex||{}, {id: ex ? ex.id : "d"+ds.replace(/-/g,""), date:ds, moodPM: st.moodPM, savedAt: ex ? ex.savedAt : Date.now()}));
    const n = Object.assign({}, Life.notes[ds]); if (gr) n.grateful = gr; else delete n.grateful;
    if (Object.keys(n).length) Life.notes[ds] = n; else delete Life.notes[ds];
    await Life.save(); closeOverlay(); toast("Saved");
  } catch(e){ toast("Couldn't save. Try again."); }
}

/* ----- Life backup and restore (merge only: nothing on the phone is lost) ----- */
async function doLifeBackup(){
  const text = JSON.stringify(Life.data(), null, 1), name = `privateer-life-backup-${ymd(new Date())}.txt`;
  let how = null;
  try { const file = new File([text], name, {type:"text/plain"}); if (navigator.canShare && navigator.canShare({files:[file]})) { await navigator.share({files:[file], title:"Life backup"}); how = "shared"; } }
  catch(e){ if (e && e.name === "AbortError") return; }
  if (!how){ try { downloadFile(new Blob([text], {type:"text/plain"}), name); how = "download"; } catch(e){ toast("Couldn't save the backup. Try again."); return; } }
  Life.lastBackup = Date.now(); await Life.save();
  toast(how === "download" ? "Life backup saved to your Downloads folder" : "Life backup saved");
}
async function mergeLife(b){
  let added = 0;
  (b.habits||[]).forEach(x => { if (!x || !x.k || !x.t) return; const m = Life.habits.find(h => h.k===x.k || h.t.toLowerCase()===String(x.t).toLowerCase()); if (m) return; Life.habits.push({k:String(x.k), t:String(x.t).slice(0,30), tg: Math.min(7, Math.max(1, Number(x.tg)||1))}); added++; });
  Object.entries(b.days||{}).forEach(([ds, o]) => { Life.days[ds] = Object.assign({}, o, Life.days[ds]); });
  Object.entries(b.notes||{}).forEach(([ds, o]) => { Life.notes[ds] = Object.assign({}, o, Life.notes[ds]); });
  await Life.save();
  return added;
}
document.addEventListener("change", e => {
  if (e.target.id !== "life-file" || !e.target.files[0]) return;
  const r = new FileReader();
  r.onload = async () => { try { const d = JSON.parse(r.result); if (d.app !== "privateer-life") throw new Error("bad"); const n = await mergeLife(d); toast(n ? `Merged: ${n} habit${n>1?"s":""} added` : "Merged"); } catch(err){ toast("That file isn't a Life backup."); } };
  r.readAsText(e.target.files[0]); e.target.value = "";
});
document.addEventListener("submit", async e => {
  const f = e.target.closest && e.target.closest(".lifeadd"); if (!f) return; e.preventDefault();
  const t = f.querySelector("input").value.trim(); if (!t) return;
  if (Life.habits.some(h => h.t.toLowerCase()===t.toLowerCase())){ toast("Already on the list"); return; }
  Life.habits.push({k: "h" + Date.now().toString(36), t: t.slice(0,30), tg: 3}); await Life.save();
});

TEAM.clicks.push(async (a, t) => {
  if (a==="lifetab"){ tab = "life"; lsSet("dh-tab", tab); closeOverlay(); render(); window.scrollTo(0,0); return true; }
  if (a==="evening"){ openEvening(t.dataset.d); return true; }
  if (a==="evesave"){ await saveEvening(t.dataset.d || todayKey()); return true; }
  if (a==="lifetap" || a==="lifeday"){ const ds = a==="lifeday" ? t.dataset.d : todayKey(), k = t.dataset.k; if (!ds || ds > todayKey() || !lifeHabit(k)) return true;
    const o = Object.assign({}, Life.days[ds]); if (o[k]) delete o[k]; else o[k] = 1;
    if (Object.keys(o).length) Life.days[ds] = o; else delete Life.days[ds];
    await Life.save(); return true; }
  if (a==="lifetg"){ const h = lifeHabit(t.dataset.k); if (!h) return true; h.tg = Math.min(7, Math.max(1, h.tg + Number(t.dataset.d))); await Life.save(); return true; }
  if (a==="lifedel"){ const i = Life.habits.findIndex(h => h.k===t.dataset.k); if (i<0) return true; const h = Life.habits[i]; Life.habits.splice(i, 1); await Life.save();
    toast(`${h.t} removed`, {undo: async () => { Life.habits.splice(Math.min(i, Life.habits.length), 0, h); await Life.save(); }}); return true; }
  if (a==="lifebackup"){ await doLifeBackup(); return true; }
  return false;
});
