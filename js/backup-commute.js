"use strict";
/* ============ Backup (installed app only) ============ */
let pendingRestore = null;
// Chrome on Android refuses to share .json files, so share as .txt and fall back to a download.
function downloadFile(blob, name){
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
/* Safety copies: a full copy of the log kept on the phone before anything rewrites it. The last 3 are kept. */
const SNAP_KEEP = 3;
async function safetyCopy(reason){
  try {
    const snap = {app:"dh-offseason-tracker", version:3, exportedAt:new Date().toISOString(), reason, settings:JSON.parse(JSON.stringify(Store.settings))};
    COLLS.forEach(cn => snap[cn] = JSON.parse(JSON.stringify(Store[cn]||[])));
    if (typeof Life !== "undefined") snap.life = JSON.parse(JSON.stringify(Life.data()));
    const list = (await IDB.get("kv", "snaps")) || [];
    list.unshift(snap); await IDB.set("kv", "snaps", list.slice(0, SNAP_KEEP));
    return true;
  } catch(e){ console.warn("safety copy failed", e); return false; }
}
async function safetyCopies(){
  let list = []; try { list = ((await IDB.get("kv", "snaps")) || []).slice(); } catch(e){}
  try { const old = await IDB.get("kv", "snap-pre-team"); if (old) list.push(Object.assign({reason:"Before Team Update"}, old)); } catch(e){}
  return list;
}
async function fillSnapList(){
  const box = $("#snaplist"); if (!box) return;
  const list = await safetyCopies();
  box.innerHTML = list.length ? list.map((s, i) => { const d = new Date(s.exportedAt);
    return `<div class="row between small g8"><span><b>${esc(s.reason||"Copy")}</b> · ${esc(fmtDow(d))}, ${esc(fmtClock(pad(d.getHours())+":"+pad(d.getMinutes())))} · ${(s.sessions||[]).length} sessions</span><button class="btn sm ghost" data-act="snaprestore" data-i="${i}">Restore</button></div>`; }).join("") : `<div class="small muted">None yet.</div>`;
}
function restoreChoice(line){
  return `<div class="banner warn"><div class="stack g8">${line}
    <span><b>Merge</b> keeps everything on the phone and adds what's missing. <b>Replace</b> makes the phone match this copy. A safety copy is saved first either way.</span>
    <div class="row wrap"><button class="btn sm primary" data-act="dorestore" data-how="merge">Merge</button><button class="btn sm danger" data-act="dorestore" data-how="replace">Replace</button><button class="btn sm ghost" data-act="cancelrestore">Cancel</button></div></div></div>`;
}
async function backupData(){
  const data = {app:"dh-offseason-tracker", version:3, exportedAt:new Date().toISOString(), settings:Store.settings};
  COLLS.forEach(cn => data[cn] = Store[cn]);
  if (typeof Life !== "undefined") data.life = Life.data();
  try { data.photos = await photosForBackup(); } catch(e){ data.photos = {}; }
  return data;
}
async function doBackup(){
  const data = await backupData();
  const text = JSON.stringify(data, null, 1);
  const name = `dh-tracker-backup-${ymd(new Date())}.txt`;
  let how = null;
  try {
    const file = new File([text], name, {type:"text/plain"});
    if (navigator.canShare && navigator.canShare({files:[file]})) { await navigator.share({files:[file], title:"Privateer backup"}); how = "shared"; }
  } catch(e){
    if (e && e.name === "AbortError") return; // closed the share menu
  }
  if (!how){
    try { downloadFile(new Blob([text], {type:"text/plain"}), name); how = "download"; }
    catch(e){ toast("Couldn't save the backup. Try again."); return; }
  }
  try { await Store.setSettings({lastBackup: Date.now()}); } catch(e){}
  toast(how === "download" ? "Backup saved to your Downloads folder" : "Backup saved");
}
document.addEventListener("change", e => {
  if (e.target.id !== "restore-file" || !e.target.files[0]) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (d.app === "privateer-life" && typeof mergeLife === "function"){ mergeLife(d).then(n => { closeOverlay(); toast(n ? `Merged: ${n} habit${n>1?"s":""} added` : "Merged"); }); return; }
      if (d.app !== "dh-offseason-tracker" || !Array.isArray(d.sessions)) throw new Error("bad");
      pendingRestore = d;
      const box = $("#restorebox") || (openSheet(`<div class="sheethead"><div><span class="label">Backup</span><h2 class="t30">Restore</h2></div>${closeBtn}</div><div id="restorebox"></div>`), $("#restorebox"));
      box.innerHTML = restoreChoice(`Backup from ${esc(fmtDow(new Date(d.exportedAt)))}: ${d.sessions.length} sessions, ${(d.benchmarks||[]).length} benchmark tests, ${(d.bikes||[]).length} bikes${d.races?`, ${d.races.length} races`:""}.`);
    } catch(err){ toast("That file isn't a tracker backup."); }
  };
  r.readAsText(e.target.files[0]);
  e.target.value = "";
});
async function doRestore(how){
  if (!pendingRestore) return;
  const b = pendingRestore; let added = 0, updated = 0;
  if (!(await safetyCopy(how==="replace" ? "Before Restore" : "Before Merge"))){ toast("Couldn't save a safety copy first, so nothing changed."); return; }
  if (b.life && typeof Life !== "undefined"){ if (how==="replace"){ Life.habits = []; Life.groups = []; Life.days = {}; Life.notes = {}; Life.rates = {}; Life.hnotes = {}; } await mergeLife(b.life); }
  if (how==="replace"){
    COLLS.forEach(cn => Store[cn] = b[cn]||[]); Store.settings = Object.assign({offset:0}, b.settings||{});
  } else {
    (b.setups||[]).forEach(x => { if (!x.bike && x.bikeMatch){ let re; try { re = new RegExp(x.bikeMatch, "i"); } catch(e){ return; } const bk = (Store.bikes||[]).concat(b.bikes||[]).find(k => !k.retired && re.test([k.name,k.make,k.model,k.nickname].filter(Boolean).join(" "))); if (bk) x.bike = bk.id; } });
    b.setups = (b.setups||[]).filter(x => x.bike || !x.bikeMatch);
    COLLS.forEach(cn => {
      const mine = new Map((Store[cn]||[]).map(x=>[x.id, x]));
      const nat = {races: r => `${(r.name||"").toLowerCase()}|${r.date}`, rgoals: g => (g.name||"").toLowerCase()}[cn]; // same race or goal under a different id is not added twice
      const have = nat ? new Set([...mine.values()].map(nat)) : null;
      (b[cn]||[]).forEach(x => { const m0 = mine.get(x.id); if (!m0 && have && have.has(nat(x))) return; if (!m0){ mine.set(x.id, x); added++; } else if ((x.updatedAt||x.savedAt||0) > (m0.updatedAt||m0.savedAt||0)){ mine.set(x.id, x); updated++; } });
      Store[cn] = [...mine.values()];
    });
    Store.settings = Object.assign({offset:0}, b.settings||{}, Store.settings); // the phone's settings win
  }
  try { const have = new Set(await IDB.keys("photos")); for (const [id, url] of Object.entries(b.photos||{})){ if (how==="replace" || !have.has(id)) await IDB.set("photos", id, await (await fetch(url)).blob()); } } catch(e){ console.warn("photo restore", e); }
  await Store.saveLocal(); applyProgStart(); await fixPreStart(); await loadsToLb();
  // data updates an older backup missed run now (each is safe to run twice), so merged records match today's format
  const done = {};
  for (const [k, fn] of MIGRATIONS){ if ((b.settings||{})[k]) continue; try { await fn(); done[k] = 1; } catch(e){ console.warn("data update after restore failed", k, e); } }
  if (Object.keys(done).length) await Store.setSettings(done);
  pendingRestore = null; const box = $("#restorebox"); if (box) box.innerHTML = ""; closeOverlay(); render();
  toast(how==="replace" ? "Backup restored" : `Merged: ${added} added, ${updated} updated`);
}
async function photosForBackup(){
  const out = {}; const keys = await IDB.keys("photos");
  for (const k of keys){ const blob = await IDB.get("photos", k); if (!blob) continue; out[k] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }); }
  return out;
}
function backupAge(){ const lb = Store.settings.lastBackup; return lb ? Math.floor((Date.now()-lb)/86400000) : null; }
function hasAnyData(){ return COLLS.some(cn => (Store[cn]||[]).length); }
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch(e){}
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(()=>{}));

/* ============ Commutes: aerobic base, interval commute, power test, one-tap logging, weekly load ============ */
ACT_TYPES.splice(ACT_TYPES.findIndex(a=>a.k==="run"), 0, {k:"commute", name:"Commute", tag:"Com"}, {k:"ptest", name:"Power Test", tag:"Watts"});
const ASSIST = ["Off","Eco","Tour+","Auto","Cargo"]; // e-bike assist modes
const ASSIST_OLD = {Low:"Eco", Med:"Tour+", High:"Cargo", Max:"Cargo"};
const assistName = a => a ? (ASSIST_OLD[a] || a) : a;
const commutes = () => Store.sessions.filter(s => s.w==="X" && s.act==="commute");
const lastCommute = () => commutes().slice().sort((a,b)=>(b.date.localeCompare(a.date))||((b.savedAt||0)-(a.savedAt||0)))[0] || null;
const wkOfDate = ds => dayIdx(parseYmd(ds)) < 0 ? -1 : Math.max(0, Math.floor(dayIdx(parseYmd(ds))/7) + (Store.settings.offset||0));
function weekLoad(wk){
  const ss = Store.sessions.filter(s => s.wk===wk);
  const com = ss.filter(s => s.w==="X" && s.act==="commute");
  const rest = ss.filter(s => !(s.w==="X" && s.act==="commute"));
  const mins = a => Math.round(a.reduce((t,s)=>t+(s.dur||0),0)/60);
  const load = ss.reduce((t,s)=>t+sessLoad(s),0);
  const prev = []; for (let w=wk-4; w<wk; w++) if (w>=0){ const l = Store.sessions.filter(s=>s.wk===w).reduce((t,s)=>t+sessLoad(s),0); if (l>0) prev.push(l); }
  const avg = prev.length>=2 ? prev.reduce((a,b)=>a+b,0)/prev.length : 0;
  return {rides:com.length, comMin:mins(com), sessN:rest.length, sessMin:mins(rest), load, avg, heavy: !!(avg && load > avg*1.2), pct: avg ? Math.round((load/avg-1)*100) : 0};
}
const HEAVY_TIP = "Turn the assist up to Tour+ or Cargo on your commutes rather than skipping strength.";
const PTEST_WKS = [6, 13]; // program weeks 6 and 13
function ptestDue(today){
  const wk = Math.floor(dayIdx(today)/7); const w0 = PTEST_WKS.find(w => wk >= w && wk < w+4); if (w0==null) return false;
  const from = ymd(addDays(START, w0*7));
  return !Store.sessions.some(s => s.w==="X" && s.act==="ptest" && s.date >= from);
}
function commuteCard(c){
  const wl = weekLoad(c.wk); const lc = lastCommute(); const dow = c.today.getDay();
  const todayK = ymd(c.today); const doneToday = commutes().filter(s=>s.date===todayK).length;
  let h = `<div class="todayrow"><span class="grow"><b>Commute</b> <span class="muted">· ${wl.comMin} min this week</span>${doneToday?`<small>✓ ${doneToday} logged today</small>`:""}</span>${lc?`<button class="btn sm ghost" data-act="comsame" aria-label="Log same as last: ${Math.round((lc.dur||0)/60)} min">Same</button>`:""}<button class="btn sm" data-act="comlog">+ Log</button></div>`;
  if (wl.heavy) h += `<div class="banner warn m0"><div><strong>Heavy week, ${wl.pct}% above your average.</strong> ${HEAVY_TIP}</div></div>`;
  return h;
}
function commuteLoadCard(c){
  const wl = weekLoad(c.wk);
  return `<section class="card stack g6"><span class="label">Training load · this week</span><div class="small"><b>${wl.comMin} min</b> commuting + <b>${wl.sessMin} min</b> training = load <b class="num">${wl.load}</b>${wl.avg?` <span class="muted">(4-week avg ${Math.round(wl.avg)})</span>`:""}</div></section>`;
}
/* commute sheet, then bike chips */
function openCommute(o){ openCommuteBase(o); commuteBikeChips(o); }
function openCommuteBase(o){
  const ex = o.editId ? Store.sessions.find(x=>x.id===o.editId) : null;
  const lc = lastCommute();
  const kind = ex ? ex.act : (o.w==="ptest" ? "ptest" : "commute");
  const src = ex || (kind==="commute" ? lc : null);
  const st = {kind, rpe: src ? src.rpe||null : null, assist: src ? assistName(src.assist)||null : (kind==="ptest"?"Eco":null)};
  openSheet(`<div class="sheethead"><div><span class="label">${ex?"Edit":"One-tap log"}</span><h2 class="t30" id="cm-title">${kind==="ptest"?"Power test":"Commute"}</h2></div>${closeBtn}</div>
    <form id="comform" class="stack">
      <div class="daychips" id="cm-kind"><button type="button" data-k="commute" aria-pressed="${kind==="commute"}">Commute</button><button type="button" data-k="ptest" aria-pressed="${kind==="ptest"}">Power test (20 min)</button></div>
      <div class="small muted" id="cm-ptnote" ${kind==="ptest"?"":"hidden"}>20 min steady on ${esc(ivClimb())}, Eco or Off. Never with a passenger on board.</div>
      <div class="grid2"><div class="field"><label for="cm-date">Date</label><input id="cm-date" type="date" value="${esc(ex?ex.date:(o.date||ymd(new Date())))}"></div>
        <div class="field"><label for="cm-dur">Minutes</label><input id="cm-dur" type="number" inputmode="numeric" min="0" step="5" value="${src&&src.dur?Math.round(src.dur/60):(kind==="ptest"?20:"")}" placeholder="e.g. 45"></div></div>
      <div class="field"><label for="cm-w">Average watts</label><input id="cm-w" type="number" inputmode="numeric" min="0" max="2000" value="${esc(src&&src.watts?src.watts:"")}" placeholder="From the bike's power meter"></div>
      <div class="field"><label>Assist mode</label><div class="daychips" id="cm-assist">${ASSIST.map(a=>`<button type="button" data-assist="${a}" aria-pressed="${st.assist===a}">${a}</button>`).join("")}</div></div>
      <div class="field"><label>Effort, 1 (easy) to 10 (all out)</label><div class="rpe" id="cm-rpe">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button type="button" data-crpe="${n}" aria-pressed="${st.rpe===n}">${n}</button>`).join("")}</div></div>
      <button class="btn primary block" type="submit">${ex?"Save changes":"Save"}</button>
      ${ex?`<button type="button" class="btn ghost block" data-act="editact-full" data-id="${esc(ex.id)}">Change activity type</button>`:""}
    </form>`);
  const press = (sel, attr, val) => overlay.querySelectorAll(sel).forEach(x => x.setAttribute("aria-pressed", String(x.dataset[attr]===String(val))));
  overlay.querySelectorAll("#cm-kind [data-k]").forEach(b => b.addEventListener("click", () => { st.kind = b.dataset.k; press("#cm-kind [data-k]", "k", st.kind); $("#cm-ptnote").hidden = st.kind!=="ptest"; $("#cm-title").textContent = st.kind==="ptest" ? "Power test" : "Commute"; if (st.kind==="ptest" && !$("#cm-dur").value) $("#cm-dur").value = 20; }));
  overlay.querySelectorAll("[data-assist]").forEach(b => b.addEventListener("click", () => { st.assist = st.assist===b.dataset.assist ? null : b.dataset.assist; press("[data-assist]", "assist", st.assist); }));
  overlay.querySelectorAll("[data-crpe]").forEach(b => b.addEventListener("click", () => { st.rpe = Number(b.dataset.crpe); press("[data-crpe]", "crpe", st.rpe); }));
  $("#comform").addEventListener("submit", async e => {
    e.preventDefault();
    const date = $("#cm-date").value || ymd(new Date());
    const watts = Number($("#cm-w").value) || null;
    if (st.kind==="ptest" && !watts){ toast("Add your average watts for the test."); return; }
    const doc = Object.assign({}, ex||{}, {w:"X", act:st.kind, date, wk:wkOfDate(date), quick:true, entries: ex ? ex.entries||[] : [], dur:(Number($("#cm-dur").value)||0)*60, rpe:st.rpe, watts, assist:st.assist, bike: overlay._cbike!==undefined ? overlay._cbike : (ex ? ex.bike||null : null), place:null, laps:null, savedAt: ex ? ex.savedAt : Date.now(), updatedAt: Date.now()});
    try { await Store.put("sessions", doc); closeOverlay(); toast(st.kind==="ptest" ? `Power test saved: ${watts} W` : "Commute logged"); }
    catch(err){ toast("Couldn't save. Try again."); }
  });
}
async function commuteSame(){
  const lc = lastCommute(); if (!lc) return openCommute({});
  const date = ymd(new Date());
  const doc = {w:"X", act:"commute", date, wk:wkOfDate(date), quick:true, entries:[], dur:lc.dur||0, rpe:lc.rpe||null, watts:lc.watts||null, assist:assistName(lc.assist)||null, bike:lc.bike||null, place:null, laps:null, savedAt:Date.now()};
  try { await Store.put("sessions", doc); toast(`Commute logged · ${Math.round(doc.dur/60)} min`); } catch(err){ toast("Couldn't save. Try again."); }
}
/* route commute and power-test logging to the short sheet */
// commutes and power tests open the one-tap commute sheet instead (unless the full form was asked for)
function acIsCommute(o){ const ex = o && o.editId ? Store.sessions.find(x=>x.id===o.editId) : null;
  return !(o && o.full) && ((ex && ex.w==="X" && ["commute","ptest"].includes(ex.act)) || (!ex && o && ["commute","ptest"].includes(o.w))); }
function acCommuteSwitch(o){ const ex = o && o.editId ? Store.sessions.find(x=>x.id===o.editId) : null;
  const ts = $("#ac-type"); if (ts && !ex) ts.addEventListener("change", () => { if (["commute","ptest"].includes(ts.value)) openCommute({w:ts.value, date:$("#ac-date").value}); }); }
function commuteDetails(s){
    if (s.w==="X" && ["commute","ptest"].includes(s.act)){ const rows = []; if (s.watts) rows.push(["Average watts", `${s.watts} W`]); if (s.assist) rows.push(["Assist", assistName(s.assist)]); if (s.rpe) rows.push(["Effort", `${s.rpe} / 10`]);
      return rows.length ? `<div class="kv">${rows.map(r=>`<span>${esc(r[0])}</span><span>${esc(r[1])}</span>`).join("")}</div>` : ""; }
    return null; }
function ptestCard(){
  const ts = Store.sessions.filter(s => s.w==="X" && s.act==="ptest" && s.watts).sort((a,b)=>a.date.localeCompare(b.date));
  let h = `<section class="card stack"><div class="row between"><h3 class="t22">Power test</h3><button class="btn sm ghost" data-act="quicklog" data-w="ptest">+ Test</button></div>`;
  { const nx = PTEST_WKS.map(w => addDays(START, w*7)).find(d => ymd(d) >= todayKey()); if (nx) h += `<div class="small muted">Next: ${esc(fmtD(nx))}</div>`; }
  if (!ts.length) return h + `<div class="empty">No tests yet.</div></section>`;
  const first = ts[0].watts;
  h += ts.map(s => `<div class="row between small rule6"><span>${esc(fmtDow(parseYmd(s.date)))}${s.assist?` · ${esc(assistName(s.assist))}`:""}</span><b class="num">${s.watts} W${s!==ts[0]?` <span class="small" style="color:${s.watts>=first?"var(--good)":"var(--warn)"}">${s.watts>=first?"+":""}${s.watts-first}</span>`:""}</b></div>`).join("");
  return h + `</section>`;
}
TEAM.home.trainer.push({o:41, fn:c => ptestCard()});
TEAM.clicks.push(async (a, t) => {
  if (a==="comlog"){ openCommute({}); return true; }
  if (a==="comsame"){ await commuteSame(); return true; }
  if (a==="editact-full"){ openActivity({editId:t.dataset.id, full:1}); return true; }
  return false;
});
TEAM.brief.push(c => {
  if (c.before || activeRtr() || raceSoon(c.today)) return [];
  const out = [];
  const wl = weekLoad(c.wk);
  if (wl.heavy) out.push({p:2.6, role:"trainer", t:`Heavy week: load is ${wl.pct}% above your 4-week average. ${HEAVY_TIP}`});
  if (ptestDue(c.today)) out.push({p:3.6, role:"trainer", t:`Power test this week: 20 min steady on ${ivClimb()} in Eco or Off. Use it as this week's interval commute.`, act:"quicklog", w:"ptest", btn:"Log"});
  return out;
});


/* ============ Rider tools: drop-in reset, quick ride debrief, crash cause routing ============ */
/* ----- drop-in reset: about 60 s before a feature or the start gate ----- */
MIND_TYPES.push({k:"reset", t:"Drop-in reset", min:1});
let resetRun = null;
function resetSteps(cue){
  const S = [];
  for (let i=1;i<=3;i++){ S.push({t:"Breathe in", d:`Slow breath ${i} of 3, through the nose`, secs:4, buzz:60}); S.push({t:"Long breath out", d:"Let the shoulders drop", secs:5, buzz:[30,40,30]}); }
  S.push({t:"See it", d:"Picture your line from the start to the first turn. Eyes up, where you're going.", secs:14, buzz:120});
  S.push({t:cue, d:"Say it out loud, or in your head, twice.", secs:7, buzz:[80,60,80], big:1});
  S.push({t:"Shake out", d:"Shake your arms, bounce your legs, loosen your grip.", secs:7, buzz:120});
  S.push({t:"Spot It", d:"Eyes on the exit or the landing. Hold them there.", secs:5, buzz:[60,40,60]});
  return S;
}
/* drop-in reset, then the Line Plan picker or the chosen plan */
function openReset(o){ o = o || {}; openResetBase(o); resetPlanSetup(o); }
function openResetBase(o){
  o = o || {};
  const r = o.race ? Store.races.find(x=>x.id===o.race) : null;
  const sec = r ? (r.sections||[]).find(s=>s.cue) : null;
  const cue = sec ? sec.cue : cueOfDay();
  const steps = resetSteps(cue); const total = steps.reduce((a,s)=>a+s.secs,0);
  openSheet(`<div class="sheethead" data-plate="mind"><div><span class="label">Before you drop in</span><h2 class="t30">Drop-in reset</h2></div>${closeBtn}</div>
    <div class="card stack" id="rs-box" style="text-align:center;align-items:center;gap:10px;padding:28px 16px">
      <div id="rs-t" style="font-family:var(--display);font-weight:800;font-size:34px;line-height:1.1">${total} seconds</div>
      <div id="rs-d" class="muted"></div>
      <div id="rs-n" class="num" style="font-size:44px;font-weight:800"></div>
    </div>
    <button class="btn primary block" data-act="resetgo" id="rs-go">Start</button>
    `);
  resetRun = {steps, total, i:-1, t:null, cue};
}
function resetStop(){ if (resetRun && resetRun.t){ clearInterval(resetRun.t); resetRun.t = null; } }
/* drop-in reset; a Line Plan run ends on Commit */
function resetGo(){ resetGoBase(); resetGoPlan(); }
function resetGoBase(){
  if (!resetRun) return; resetStop(); ensureAudio(); lockScreen();
  const R = resetRun; const t0 = Date.now(); R.i = -1; const go = $("#rs-go"); if (go) go.style.display = "none";
  const ends = []; let acc = 0; R.steps.forEach(s => { acc += s.secs; ends.push(acc); });
  R.t = setInterval(() => {
    if (!$("#rs-box")){ resetStop(); return; }
    const el = (Date.now()-t0)/1000;
    if (el >= R.total){ resetStop(); buzz([100,50,100,50,200]); beep(988,.15); $("#rs-t").textContent = "Go"; $("#rs-d").textContent = `${R.cue}. You're ready.`; $("#rs-n").textContent = ""; mindLog("reset", 1, "", true); if (go){ go.style.display = ""; go.textContent = "Again"; } return; }
    const i = ends.findIndex(e => el < e);
    if (i !== R.i){ R.i = i; const s = R.steps[i]; buzz(s.buzz); beep(s.big ? 988 : 660, .08, .12); $("#rs-t").textContent = s.t; $("#rs-t").style.fontSize = s.big ? "44px" : "34px"; $("#rs-d").textContent = s.d; }
    $("#rs-n").textContent = Math.ceil(ends[i]-el);
  }, 100);
}
const resetBtn = (race, label) => `<button class="btn ghost block" data-act="reset"${race?` data-id="${esc(race)}"`:""}>${label||"Drop-in reset · 60 s"}</button>`;
TEAM.home.psych.push({o:15, fn:c => `<section class="card stack"><span class="label">Drop-in reset</span>${resetBtn()}</section>`});
function previewResetBtn(L){ if (L==="S"){ const g = overlay.querySelector('[data-act="start"][data-w="S"]'); if (g) g.insertAdjacentHTML("afterend", resetBtn(null, "Drop-in reset before a scary drill · 60 s")); } }

/* ----- quick debrief for any ride ----- */
COLLS.push("rdebriefs");
COLLS.forEach(cn => { if (!Store[cn]) Store[cn] = []; });
const RD_HOW = [["good","Went well"],["ok","OK"],["rough","Rough"]];
const RD_WORK = ASSESS.map(a => [a.k, a.name]).concat([["vision","Vision"],["commit","Commitment"],["fitness","Fitness"]]);
const RD_FOCUS = {vision:"Vision: eyes on the exit, not the wheel. Vision drill first next skills session", commit:"Commit: drop-in reset, then ride it at 70% first", fitness:"Fitness: hold the arm and leg work in strength sessions"};
const rdFocusText = k => { const a = ASSESS.find(x=>x.k===k); return a ? `${a.name}: ${a.drills[0]}` : RD_FOCUS[k] || k; };
const DEBRIEF_RIDES = ["park","shuttle","trail","test"];
const rideNeedsDebrief = s => (s.w==="S" || (s.w==="X" && DEBRIEF_RIDES.includes(s.act)));
const debriefOf = sid => (Store.rdebriefs||[]).find(d => d.sid===sid) || null;
function openRideDebrief(sid){
  const s = sid ? Store.sessions.find(x=>x.id===sid) : null; const ex = sid ? debriefOf(sid) : null;
  const st = {how: ex ? ex.how : null, work: new Set(ex ? ex.work||[] : []), again: ex ? ex.again : null};
  const ttl = s ? `${sessionTitle(s)} · ${fmtDow(parseYmd(s.date))}` : "Any ride";
  openSheet(`<div class="sheethead"><div><span class="label">${esc(ttl)}</span><h2 class="t30">Quick debrief</h2></div>${closeBtn}</div>
    <form id="rdform" class="stack">
      <div class="field"><label for="rd-f">Feature or section (optional)</label><input id="rd-f" maxlength="60" value="${esc(ex?ex.feature||"":"")}" placeholder="e.g. the rock roll on Ladies Only"></div>
      <div class="field"><label>1. How did it go?</label><div class="daychips" id="rd-how">${RD_HOW.map(([k,t])=>`<button type="button" data-rdhow="${k}" aria-pressed="${st.how===k}">${t}</button>`).join("")}</div></div>
      <div class="field"><label>2. Work on next (pick 1 or 2)</label><div class="daychips" id="rd-work">${RD_WORK.map(([k,t])=>`<button type="button" data-rdwork="${k}" aria-pressed="${st.work.has(k)}">${esc(t)}</button>`).join("")}</div></div>
      <div class="field"><label>3. Ride it again?</label><div class="daychips" id="rd-again">${[["yes","Yes"],["notyet","Not yet"]].map(([k,t])=>`<button type="button" data-rdagain="${k}" aria-pressed="${st.again===k}">${t}</button>`).join("")}</div></div>
      <button class="btn primary block" type="submit">Save</button>
    </form>`);
  const press = (attr, fn) => overlay.querySelectorAll(`[data-${attr}]`).forEach(x => x.setAttribute("aria-pressed", String(fn(x.getAttribute(`data-${attr}`)))));
  overlay.querySelectorAll("[data-rdhow]").forEach(b => b.addEventListener("click", () => { st.how = b.dataset.rdhow; press("rdhow", v => v===st.how); }));
  overlay.querySelectorAll("[data-rdagain]").forEach(b => b.addEventListener("click", () => { st.again = st.again===b.dataset.rdagain ? null : b.dataset.rdagain; press("rdagain", v => v===st.again); }));
  overlay.querySelectorAll("[data-rdwork]").forEach(b => b.addEventListener("click", () => { const k = b.dataset.rdwork; if (st.work.has(k)) st.work.delete(k); else { if (st.work.size >= 2) st.work.delete([...st.work][0]); st.work.add(k); } press("rdwork", v => st.work.has(v)); }));
  $("#rdform").addEventListener("submit", async e => {
    e.preventDefault();
    if (!st.how){ toast("Tap how it went first."); return; }
    const feature = $("#rd-f").value.trim();
    const doc = Object.assign({}, ex||{}, {sid: sid||null, date: s ? s.date : todayKey(), place: s ? s.place||null : null, feature, how:st.how, work:[...st.work], again:st.again, at: Date.now(), savedAt: ex ? ex.savedAt : Date.now()});
    try {
      await Store.put("rdebriefs", doc);
      if (st.how==="good" && feature && st.again==="yes"){ const ev = Store.settings.evidence||[]; const line = `Rode ${feature}${doc.place?` at ${doc.place}`:""}`; if (!ev.includes(line)) await Store.setSettings({evidence: ev.concat([line])}); }
      closeOverlay(); toast(st.work.size ? "Saved. It's your skill focus now." : "Debrief saved");
    } catch(err){ toast("Couldn't save. Try again."); }
  });
}
// a Wheel Gazing note sets vision as the skill focus when it's the newest signal
function visionFocus(rf){
    const at = Store.settings.visionAt || 0;
    if (at && (!rf || at > ((rf.race.debrief||{}).at || 0)) && (Date.now()-at) < 42*86400000) return {race:{name:"latest ride", venue:"ride", debrief:{at}}, focus:[RD_FOCUS.vision], ride:1};
    return rf;
}
// the newest debrief (race or ride) sets the skill focus
function rideDebriefFocus(rf){
    const rd = (Store.rdebriefs||[]).filter(d => (d.work||[]).length).sort((a,b)=>(a.at||0)-(b.at||0)).pop();
    if (rd && (!rf || (rd.at||0) > ((rf.race.debrief||{}).at || 0)) && (Date.now()-(rd.at||0)) < 42*86400000){
      const nm = rd.feature || rd.place || "ride";
      return {race:{name:`${nm} ride`, venue:nm, debrief:{at:rd.at}}, focus: rd.work.map(rdFocusText), ride:1};
    }
    return rf;
}
TEAM.brief.push(c => {
  if (raceSoon(c.today)) return [];
  const from = ymd(addDays(c.today, -2));
  const s = Store.sessions.filter(x => x.date >= from && x.date <= ymd(c.today) && rideNeedsDebrief(x) && !debriefOf(x.id)).sort((a,b)=>b.date.localeCompare(a.date))[0];
  if (!s) return [];
  return [{p:3.2, role:"coach", t:`Quick debrief on your ${s.w==="S" ? "skills session" : actType(s.act).name.toLowerCase()}${s.place?` at ${s.place}`:""}: 3 taps, and it sets your skill focus.`, act:"rdebrief", id:s.id, btn:"Debrief"}];
});
function withRideDebrief(s, h){ if (!rideNeedsDebrief(s)) return h; const d = debriefOf(s.id);
    const sum = d ? `<div class="small mt6"><b>Debrief:</b> ${esc((RD_HOW.find(x=>x[0]===d.how)||[])[1]||"")}${d.feature?` · ${esc(d.feature)}`:""}${(d.work||[]).length?` · work on ${esc(d.work.map(k=>(RD_WORK.find(x=>x[0]===k)||[k,k])[1]).join(", "))}`:""}</div>` : "";
    return h + sum + `<button class="linkbtn small" data-act="rdebrief" data-id="${esc(s.id)}">${d?"Edit debrief":"Quick debrief"}</button>`; }

/* ----- crash cause becomes a drill or a mechanic job ----- */
const CRASH_CAUSE = [
  {k:"line", t:"Line choice", role:"trainer", fix:p => `Line work${p?` at ${p}`:""}: walk it, pick a line, ride it at 70% before full speed`},
  {k:"fast", t:"Too fast", role:"trainer", fix:() => "Braking drill next skills session: brake before the feature, not in it"},
  {k:"hesitated", t:"Hesitated", role:"psych", fix:() => "Drop-in reset before features, then commit to the line you picked"},
  {k:"setup", t:"Setup or bike", role:"mech", fix:p => `Check suspension and tire setup after the crash${p?` at ${p}`:""}`},
  {k:"tired", t:"Tired", role:"trainer", fix:() => "Last-run rule: stop one run before you're cooked"},
  {k:"kit", t:"Kit", role:"mech", fix:() => "Check kit: pads, gloves, and replace the helmet after any head impact"},
  {k:"conditions", t:"Conditions", role:"trainer", fix:() => "Session the same feature in the wet or loose, slower, before race speed"}];
function crashCauses(id){
    const ex = id ? Store.crashes.find(x=>x.id===id) : null; const sel = new Set(ex ? ex.cause||[] : []);
    const what = $("#cr-what"); if (!what) return;
    what.closest(".field").insertAdjacentHTML("afterend", `<div class="field"><label>What caused it? The team picks it up</label><div class="daychips" id="cr-cause">${CRASH_CAUSE.map(x=>`<button type="button" data-cause="${x.k}" aria-pressed="${sel.has(x.k)}">${esc(x.t)}</button>`).join("")}</div></div>`);
    overlay.querySelectorAll("[data-cause]").forEach(b => b.addEventListener("click", () => { const k = b.dataset.cause; sel.has(k) ? sel.delete(k) : sel.add(k); b.setAttribute("aria-pressed", String(sel.has(k))); }));
    $("#crashform").addEventListener("submit", () => { overlay._crashCause = {sel:[...sel], place:$("#cr-place").value.trim(), dmg:($("#cr-dmg")||{}).value||"", date:$("#cr-date").value, ex:ex&&ex.id}; }, true);
  }
// a crash saved from the crash sheet carries its causes, and each cause becomes a to-do for the crew
function crashCauseBefore(coll, obj){ return coll==="crashes" && overlay._crashCause ? Object.assign({}, obj, {cause: overlay._crashCause.sel}) : obj; }
async function crashCauseAfter(coll, id){ if (coll==="crashes" && overlay._crashCause){ const cc = overlay._crashCause; overlay._crashCause = null; await routeCrash(id, cc); } }
async function routeCrash(cid, cc){
  const sent = new Set();
  for (const k of cc.sel){ const x = CRASH_CAUSE.find(y=>y.k===k); if (!x) continue; const src = `crash|${cid}|${k}`; if ((Store.todos||[]).some(t=>t.src===src)) continue;
    if (x.role==="psych"){ const cs = myCues(); if (!cs.includes("Commit")) await Store.setSettings({cues: cs.concat(["Commit"])}); }
    await Store.put("todos", {role: x.role==="psych" ? "trainer" : x.role, text: x.fix(cc.place), src, done:false, savedAt:Date.now()}); sent.add(x.role==="mech" ? "mechanic" : x.role==="psych" ? "sports psych" : "trainer"); }
  if (cc.dmg && !(Store.todos||[]).some(t=>t.src===`crash|${cid}|dmg`)){ await Store.put("todos", {role:"mech", text:`After the crash: ${cc.dmg}`, src:`crash|${cid}|dmg`, done:false, savedAt:Date.now()}); sent.add("mechanic"); }
  if (sent.size) setTimeout(() => toast(`Crash logged. Sent to the ${[...sent].join(" and ")}.`), 50);
}
TEAM.clicks.push(async (a, t) => {
  if (a==="reset"){ openReset({race: t.dataset.id}); return true; }
  if (a==="resetgo"){ resetGo(); return true; }
  if (a==="rdebrief"){ openRideDebrief(t.dataset.id); return true; }
  return false;
});



/* ============ Export (CSV) ============ */
const csvCell = v => { const t = v==null ? "" : String(v); return /[",\n]/.test(t) ? `"${t.replace(/"/g,'""')}"` : t; };
const toCsv = rows => rows.map(r=>r.map(csvCell).join(",")).join("\n");
function exportData(kind){
  const ss = Store.sessions.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  let rows, name;
  if (kind==="sessions"){
    rows = [["Date","Program week","Type","Activity","Minutes","Effort (1-10)","Feel","Trail or park","Laps","Conditions","Bike","Notes"]];
    ss.forEach(s => { const p = planAt(s.wk||0); const b = s.bike ? (Store.bikes.find(x=>x.id===s.bike)||{}).name : "";
      rows.push([s.date, p.phase==="M"?(p.title||"Season"):`P${p.phase} W${p.n}`, sessionTag(s), sessionTitle(s), s.dur?Math.round(s.dur/60):"", s.rpe||"", s.feel?(FEEL.find(f=>f.k===s.feel)||{}).t:"", s.place||"", s.laps||"", s.cond||"", b||"", s.notes||""]); });
    name = "sessions";
  } else if (kind==="sets"){
    rows = [["Date","Workout","Station","Move","Set or round","Number","Reps or seconds","Weight lb"]];
    ss.forEach(s => (s.entries||[]).forEach(e => rows.push([s.date, sessionTag(s), e.st, canon(e.move), e.kind, e.n, e.reps, e.load||""])));
    name = "sets-and-reps";
  } else if (kind==="benchmarks"){
    rows = [["Date"].concat(BENCH.map(b=>`${b.name} (${b.unit})`)).concat(["Notes"])];
    Store.benchmarks.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")).forEach(x => rows.push([x.date].concat(BENCH.map(b=>x[b.k]??"")).concat([x.notes||""])));
    name = "benchmarks";
  } else {
    rows = [["Date","Trail or park","What happened","What hurt","How bad","Days off","Damage","Notes"]];
    Store.crashes.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")).forEach(x => rows.push([x.date, x.place||"", x.what||"", (x.parts||[]).join("; "), x.sev||"", x.daysOff??"", x.damage||"", x.notes||""]));
    name = "crashes";
  }
  return {name:`dh-${name}-${ymd(new Date())}.csv`, text:toCsv(rows), count:rows.length-1};
}
async function saveFile(name, text, mime){
  try { const file = new File([text], name, {type:mime}); if (navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], title:name}); return "shared"; } }
  catch(e){ if (e && e.name==="AbortError") return null; }
  downloadFile(new Blob([text], {type:mime}), name); return "download";
}
function exportCard(){
  return `<section class="card stack"><h3 class="t22">Export</h3>
    <div class="row wrap">${[["sessions","All activities"],["sets","Sets and reps"],["benchmarks","Benchmarks"],["crashes","Crash log"]].map(([k,l])=>`<button class="btn sm ghost" data-act="export" data-k="${k}">${l}</button>`).join("")}</div></section>`;
}
