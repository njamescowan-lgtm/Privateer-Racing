"use strict";
/* ============ From Second Brain: daily habits, bed and wake times, evening one-liner, weekly charts ============ */
const HABITS = [
  {k:"vit", t:"Vitamins", s:"Vitamins", def:5},
  {k:"water", t:"Water", s:"Water", def:6}];
document.head.insertAdjacentHTML("beforeend", `<style>.habtile{flex:1 1 30%;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 12px;border:1.5px solid var(--line);border-radius:14px;background:var(--surface);color:var(--ink);text-align:left;font:inherit;font-size:15px;line-height:1.2}.habtile span{font-size:13px;color:var(--muted)}.habtile[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,var(--surface))}</style>`);
const habTarget = k => { const h = HABITS.find(x=>x.k===k); const v = (Store.settings.habitTargets||{})[k]; return v!=null ? v : (h ? h.def : 0); };
const sleepTargets = () => Object.assign({up:"06:30", bed:"23:00"}, Store.settings.sleepTargets||{});
const hm2m = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t||""); return m ? Number(m[1])*60+Number(m[2]) : null; };
const m2hm = m => `${String(Math.floor(m/60)%24).padStart(2,"0")}:${String(m%60).padStart(2,"0")}`;
const clock12 = t => { const m = hm2m(t); if (m==null) return ""; const h = Math.floor(m/60), mm = m%60; return `${((h+11)%12)+1}:${String(mm).padStart(2,"0")} ${h<12?"am":"pm"}`; };
function sleepHours(d){ if (!d) return null; const b = hm2m(d.bed), w = hm2m(d.wake); if (b==null || w==null) return null; let x = w - b; if (x <= 0) x += 1440; return x > 16*60 ? null : Math.round(x/6)/10; }
const monWeek = (off) => { const t = new Date(); const d0 = new Date(t.getFullYear(), t.getMonth(), t.getDate()); const mon = addDays(d0, -((d0.getDay()+6)%7) + 7*(off||0)); return Array.from({length:7}, (_,i)=>ymd(addDays(mon,i))); };
const habDone = (d, k) => k==="water" ? !!(d && d.water >= waterGoal(d.date)) : !!(d && d[k]);
/* water: 3 L base, plus about 500 ml per hour of training that day (commutes excluded) */
function waterGoal(ds){ const base = Number(Store.settings.waterGoal) || 3000; const hrs = Store.sessions.filter(s => s.date===ds && !(s.w==="X" && s.act==="commute")).reduce((a,s)=>a+(s.dur||0),0)/3600; return base + Math.round(hrs*2)*250; }
function habCount(k, days){ return days.filter(ds => habDone(dailyFor(ds), k)).length; }

/* ----- custom time popup (no native picker) ----- */
function timePop(title, val, onDone){
  const cur = hm2m(val); let h = cur!=null ? Math.floor(cur/60) : 22, m = cur!=null ? cur%60 : 30; m = Math.round(m/5)*5 % 60;
  const old = document.getElementById("tpop"); if (old) old.remove();
  const el = document.createElement("div"); el.id = "tpop";
  el.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center";
  const draw = () => {
    const pm = h >= 12, h12 = ((h+11)%12)+1;
    el.innerHTML = `<div role="dialog" aria-label="${esc(title)}" style="background:var(--surface);color:var(--ink);width:100%;max-width:480px;border-radius:20px 20px 0 0;padding:16px;display:flex;flex-direction:column;gap:12px">
      <div class="row between"><b style="font-family:var(--display);font-size:24px">${esc(title)}</b><b class="num" style="font-size:24px">${h12}:${String(m).padStart(2,"0")} ${pm?"pm":"am"}</b></div>
      <div class="daychips"><button type="button" data-tp="ap" data-v="am" aria-pressed="${!pm}">am</button><button type="button" data-tp="ap" data-v="pm" aria-pressed="${pm}">pm</button></div>
      <div class="daychips">${[12,1,2,3,4,5,6,7,8,9,10,11].map(x=>`<button type="button" data-tp="h" data-v="${x}" aria-pressed="${x===h12}">${x}</button>`).join("")}</div>
      <div class="daychips">${Array.from({length:12},(_,i)=>i*5).map(x=>`<button type="button" data-tp="m" data-v="${x}" aria-pressed="${x===m}">:${String(x).padStart(2,"0")}</button>`).join("")}</div>
      <div class="row" style="gap:8px"><button type="button" class="btn primary" data-tp="done" style="flex:1">Done</button><button type="button" class="btn ghost" data-tp="cancel">Cancel</button><button type="button" class="btn ghost" data-tp="clear">Clear</button></div></div>`;
  };
  draw(); document.body.appendChild(el);
  el.addEventListener("click", e => {
    if (e.target === el){ el.remove(); return; }
    const b = e.target.closest("[data-tp]"); if (!b) return; const k = b.dataset.tp, v = b.dataset.v;
    if (k==="ap"){ if (v==="pm" && h<12) h += 12; if (v==="am" && h>=12) h -= 12; }
    else if (k==="h"){ const pm = h>=12; h = (Number(v)%12) + (pm?12:0); }
    else if (k==="m") m = Number(v);
    else if (k==="done"){ el.remove(); onDone(m2hm(h*60+m)); return; }
    else if (k==="clear"){ el.remove(); onDone(null); return; }
    else if (k==="cancel"){ el.remove(); return; }
    draw();
  });
}

/* ----- morning check-in: bed and wake times, habit tiles ----- */
function habTile(k, t, on, days){
  const n = habCount(k, days) , tg = habTarget(k);
  return `<button type="button" class="habtile" data-hab="${k}" aria-pressed="${on}"><b>${on?"✓ ":""}${esc(t)}</b><span>${n}/${tg} this week${n>=tg?" · on track":""}</span></button>`;
}
{ const _od = openDaily; openDaily = (ds, preset) => {
    _od(ds, preset);
    ds = ds || todayKey(); const st = overlay._daily || {}; const days = monWeek(0);
    const sl = $("#dq-sleep"); if (!sl) return;
    const last = (Store.daily||[]).filter(x=>x.bed||x.wake).sort((a,b)=>b.date.localeCompare(a.date))[0] || {};
    const tg = sleepTargets();
    const timesHtml = () => { const hrs = sleepHours(st); return `<div class="row" style="gap:8px"><button type="button" class="btn ghost" data-sbt="bed" style="flex:1">${st.bed?`Bed ${esc(clock12(st.bed))}`:"Bedtime"}</button><button type="button" class="btn ghost" data-sbt="wake" style="flex:1">${st.wake?`Up ${esc(clock12(st.wake))}`:"Wake-up"}</button></div><div class="small muted">${hrs!=null?`<b>${hrs} h</b> asleep. `:""}</div>`; };
    sl.closest(".field").insertAdjacentHTML("beforebegin", `<div class="field"><label>Sleep: bedtime and wake-up</label><div id="sb-times" class="stack" style="gap:6px">${timesHtml()}</div></div>`);
    { const nt = $("#dq-note"); if (nt) nt.closest(".field").style.display = "none"; const ng = overlay.querySelector('[data-act="dniggle"]'); if (ng) ng.closest(".row").style.display = "none"; }
    sl.closest(".field").style.display = "none"; // hours come from the times, not a second input
    const syncSleep = () => { const hrs = sleepHours(st); st.sleepH = hrs; $("#sb-times").innerHTML = timesHtml(); };
    $("#sb-times").addEventListener("click", e => { const b = e.target.closest("[data-sbt]"); if (!b) return; const k = b.dataset.sbt;
      timePop(k==="bed" ? "Bedtime last night" : "Woke up at", st[k] || last[k] || (k==="bed" ? tg.bed : tg.up), v => { st[k] = v; syncSleep(); }); });
  }; }

/* ----- evening one-liner ----- */
function eveningRow(c){
  const d = dailyFor(ymd(c.today)); const hr = new Date().getHours();
  if (!(d && (d.grateful || d.moodPM)) && hr < 17) return "";
  const chev = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
  return d && d.grateful ? `<button class="todayrow" data-act="evening"><span class="grow"><b>Grateful for</b> <span class="muted">· ${esc(d.grateful)}</span></span>${chev}</button>`
    : `<button class="todayrow" data-act="evening"><span class="grow"><b>Evening</b></span>${chev}</button>`;
}
function openEvening(ds){
  ds = ds || todayKey(); const ex = dailyFor(ds) || {}; const st = {moodPM: ex.moodPM||null};
  openSheet(`<div class="sheethead"><div><span class="label">${esc(fmtDow(parseYmd(ds)))}</span><h2 style="font-size:30px">Evening</h2></div>${closeBtn}</div>
    <form id="eveform" class="stack">
      <div class="field"><label for="ev-g">Grateful for</label><input id="ev-g" maxlength="120" value="${esc(ex.grateful||"")}" placeholder="One line. Big or small."></div>
      <div class="field"><label>Mood tonight (optional)</label><div class="scale" id="ev-mood">${[1,2,3,4,5].map(n=>`<button type="button" data-v="${n}" aria-pressed="${st.moodPM===n}">${n}</button>`).join("")}</div><div class="scalelbl"><span>Low</span><span>Great</span></div></div>
      <button class="btn primary block" type="submit">Save</button>
    </form>`);
  $("#ev-mood").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; const v = Number(b.dataset.v); st.moodPM = st.moodPM===v ? null : v; $("#ev-mood").querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed", String(Number(x.dataset.v)===st.moodPM))); });
  $("#eveform").addEventListener("submit", async e => {
    e.preventDefault(); const cur = dailyFor(ds);
    const doc = Object.assign({}, cur||{}, {id: cur ? cur.id : "d"+ds.replace(/-/g,""), date:ds, grateful:$("#ev-g").value.trim(), moodPM:st.moodPM, savedAt: cur ? cur.savedAt : Date.now()});
    try { await Store.put("daily", doc); closeOverlay(); toast(doc.grateful ? "Saved to your evidence bank" : "Saved"); } catch(err){ toast("Couldn't save. Try again."); }
  });
}
{ const _ev = evidence; evidence = () => _ev().concat((Store.daily||[]).filter(d => d.grateful && d.date >= ymd(addDays(new Date(), -30))).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(d => ({t:`Grateful (${fmtD(parseYmd(d.date))}): ${d.grateful}`}))); }

/* ----- weekly picture: habit grid, sleep chart, mood strips (Log → Progress) ----- */
let habWk = 0;
const moodCol = v => scaleCol("mood", v);
function habitGrid(days){
  const rows = HABITS.map(h => ({t:h.s, k:h.k, done: days.map(ds => habDone(dailyFor(ds), h.k)), tg: habTarget(h.k), adj:1}))
    .concat([{t:"Mind", done: days.map(ds => (Store.mind||[]).some(m=>m.date===ds)), tg: mindGoal()},
             {t:"Strength", done: days.map(ds => Store.sessions.some(s=>s.date===ds && isStrength(s))), tg: lettersOf(current()).length},
             {t:"Ride", done: days.map(ds => Store.sessions.some(s=>s.date===ds && (s.w==="S" || (s.w==="X" && RIDE_TYPES.includes(s.act))))), tg: 1}]);
  const onTrack = rows.filter(r => r.done.filter(Boolean).length >= r.tg).length;
  const logged = days.filter(ds => dailyFor(ds)).length;
  return `<div class="stack" style="gap:6px"><div class="row between small"><b>Habits</b><span class="muted">${onTrack} of ${rows.length} on track · ${logged} day${logged===1?"":"s"} logged</span></div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr) repeat(7,22px) 44px;gap:4px;align-items:center;font-size:13px">
      <span></span>${days.map(ds=>`<span class="muted" style="text-align:center">${"MTWTFSS"[(parseYmd(ds).getDay()+6)%7]}</span>`).join("")}<span></span>
      ${rows.map(r => { const n = r.done.filter(Boolean).length; return `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.t)}</span>${r.done.map(x=>`<i style="display:block;width:22px;height:22px;border-radius:5px;background:${x?"var(--accent)":"var(--surface2)"}"></i>`).join("")}<span class="num" style="text-align:right;${n>=r.tg?"color:var(--good);font-weight:700":""}">${n}/${r.tg}${n>=r.tg?" ✓":""}</span>`; }).join("")}
    </div>
    
    <div class="row wrap small" style="gap:6px">${HABITS.map(h=>`<span class="chip" style="gap:4px">${esc(h.s)} ${habTarget(h.k)}/wk <button class="linkbtn" style="padding:2px 8px" data-act="habtg" data-k="${h.k}" data-d="-1" aria-label="Lower ${esc(h.t)} target">−</button><button class="linkbtn" style="padding:2px 8px" data-act="habtg" data-k="${h.k}" data-d="1" aria-label="Raise ${esc(h.t)} target">+</button></span>`).join("")}</div></div>`;
}
function sleepChart(days){
  const tg = sleepTargets(); const nights = days.map(ds => { const d = dailyFor(ds); const hrs = sleepHours(d); return hrs==null ? null : {ds, b:hm2m(d.bed), w:hm2m(d.wake), hrs}; });
  const rel = m => m < 12*60 ? m + 1440 : m; // minutes after noon of the night before
  const got = nights.filter(Boolean);
  const avg = got.length ? (got.reduce((a,n)=>a+n.hrs,0)/got.length).toFixed(1) : null;
  const top = Math.floor(Math.min(rel(hm2m(tg.bed)), ...got.map(n=>rel(n.b)))/60)*60;
  const bot = Math.ceil(Math.max(rel(7*60), ...got.map(n=>rel(n.w)))/60)*60;
  const W = 320, H = 190, padL = 38, padT = 18, padB = 18, iw = W-padL-6, ih = H-padT-padB, y = m => padT + (rel(m)-top)/(bot-top)*ih;
  const cw = iw/7;
  let svg = "";
  for (let t=top; t<=bot; t+=60){ const yy = padT + (t-top)/(bot-top)*ih; if ((t/60)%2===0) svg += `<text x="${padL-6}" y="${yy+4}" text-anchor="end" font-size="10" fill="var(--muted)">${esc(clock12(m2hm(t%1440)).replace(":00",""))}</text>`; svg += `<line x1="${padL}" x2="${W-6}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-width=".5"/>`; }
  [tg.bed, tg.up].forEach(t => { const yy = y(hm2m(t)); svg += `<line x1="${padL}" x2="${W-6}" y1="${yy}" y2="${yy}" stroke="var(--accent)" stroke-dasharray="4 3" stroke-width="1.2"/>`; });
  nights.forEach((n,i) => { const x = padL + i*cw + cw*0.2, bw = cw*0.6;
    svg += `<text x="${padL+i*cw+cw/2}" y="${H-4}" text-anchor="middle" font-size="10" fill="var(--muted)">${"MTWTFSS"[(parseYmd(days[i]).getDay()+6)%7]}</text>`;
    if (!n) return; const y1 = y(n.b), y2 = y(n.w);
    svg += `<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2,y2-y1).toFixed(1)}" rx="4" fill="var(--rest)"><title>${esc(fmtDow(parseYmd(n.ds)))}: ${n.hrs} h</title></rect><text x="${(x+bw/2).toFixed(1)}" y="${(y1-4).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--ink)">${n.hrs}</text>`; });
  return `<div class="stack" style="gap:6px"><div class="row between small"><b>Sleep</b><span class="muted">${avg?`${avg} h average · `:""}${got.length} night${got.length===1?"":"s"} logged</span></div>
    ${got.length ? `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bedtime to wake-up each night this week" style="width:100%;height:auto">${svg}</svg>` : `<div class="small muted">No nights logged.</div>`}</div>`;
}
function moodStrips(days){
  const strip = (k, lbl) => `<div class="row" style="gap:6px;align-items:center"><span class="small" style="width:28px">${lbl}</span>${days.map(ds => { const v = (dailyFor(ds)||{})[k]; return `<i title="${esc(fmtDow(parseYmd(ds)))}: ${v||"not logged"}" style="display:block;flex:1;height:22px;border-radius:5px;background:${moodCol(v)}"></i>`; }).join("")}</div>`;
  return `<div class="stack" style="gap:6px"><div class="row between small"><b>Mood</b></div>${strip("mood","AM")}${strip("moodPM","PM")}</div>`;
}
function weekPictureCard(){
  const days = monWeek(habWk);
  const lbl = habWk===0 ? "This week" : habWk===-1 ? "Last week" : `Week of ${fmtD(parseYmd(days[0]))}`;
  return `<section class="card stack" style="gap:14px"><div class="row between"><button class="btn sm ghost" data-act="habwk" data-d="-1" aria-label="Previous week">‹</button><span class="label">${esc(lbl)} · habits, sleep, mood</span><button class="btn sm ghost" data-act="habwk" data-d="1" aria-label="Next week" ${habWk>=0?"disabled":""}>›</button></div>
    ${habitGrid(days)}${sleepChart(days)}${moodStrips(days)}</section>`;
}
TEAM.status.psych.push(c => { const days = monWeek(0); const g = days.map(ds => (dailyFor(ds)||{}).grateful).filter(Boolean).length; return g ? {t:`${g} grateful line${g>1?"s":""} this week`} : null; });
TEAM.clicks.push(async (a, t) => {
  if (a==="evening"){ openEvening(); return true; }
  if (a==="habwk"){ habWk = Math.min(0, habWk + Number(t.dataset.d)); render(); return true; }
  if (a==="habtg"){ const k = t.dataset.k; const tg = Object.assign({}, Store.settings.habitTargets||{}); tg[k] = Math.max(1, Math.min(7, habTarget(k) + Number(t.dataset.d))); await Store.setSettings({habitTargets:tg}); return true; }
  return false;
});


/* ============ Garage: a bike on every ride, per-bike setups and tyres, bike photos ============ */
const BIKE_TYPES = ["DH","Freeride","Enduro","Trail","MonsterCross","Dirt jump","E-cargo","Other"];
const MONSTERCROSS_SERVICES = [
  {k:"brakePads", name:"Brake pads check", hours:25}, {k:"brakeBleed", name:"Brake bleed", hours:100},
  {k:"chain", name:"Chain check or replace", hours:25}, {k:"tyres", name:"Tires and sealant check", hours:25},
  {k:"bearings", name:"Hubs, headset and BB check", hours:100}];
document.head.insertAdjacentHTML("beforeend", `<style>[hidden]{display:none!important}</style>`);
const ECARGO_SERVICES = [
  {k:"brakePads", name:"Brake pads check", hours:30}, {k:"brakeBleed", name:"Brake bleed", hours:150},
  {k:"chain", name:"Chain check or replace", hours:40}, {k:"tyres", name:"Tires check", hours:50},
  {k:"ebike", name:"Motor, battery and lights check", hours:100}];
const liveBikes = () => Store.bikes.filter(b=>!b.retired);
function defaultBike(kind){
  const bs = liveBikes(); if (!bs.length) return null;
  const isCom = kind==="commute" || kind==="ptest";
  const last = Store.sessions.filter(s => s.bike && bs.some(b=>b.id===s.bike) && (isCom ? ["commute","ptest"].includes(s.act) : !["commute","ptest"].includes(s.act))).sort((a,b)=>(b.date.localeCompare(a.date))||((b.savedAt||0)-(a.savedAt||0)))[0];
  if (last) return last.bike;
  return (isCom ? bs.find(b=>b.type==="E-cargo") : (bs.find(b=>b.type==="DH") || bs.find(b=>b.type==="Freeride"))) ?.id || (isCom ? null : bs[0].id);
}
function bikeChips(id, sel){
  const bs = liveBikes();
  if (!bs.length) return `<div class="row between small" id="${id}"><span class="muted">No bikes yet.</span><button type="button" class="btn sm ghost" data-act="bike">+ Add bike</button></div>`;
  return `<div class="daychips" id="${id}">${bs.map(b=>`<button type="button" data-bk="${esc(b.id)}" aria-pressed="${sel===b.id}">${esc(b.name)}</button>`).join("")}<button type="button" data-bk="" aria-pressed="${!sel}">None</button></div>`;
}
function bindBikeChips(id, onPick){
  const box = $("#"+id); if (!box) return;
  box.addEventListener("click", e => { const b = e.target.closest("[data-bk]"); if (!b) return; const v = b.dataset.bk || null; box.querySelectorAll("[data-bk]").forEach(x=>x.setAttribute("aria-pressed", String((x.dataset.bk||null)===v))); onPick(v); });
}
/* activity form: one-tap bike chips, default to the last bike used for that kind of ride */
{ const _oa2 = openActivity; openActivity = o => {
    _oa2(o); const sel = $("#ac-bike"); const box = $("#ac-ride"); if (!box || $("#ac-bikechips")) return;
    const ex = o && o.editId ? Store.sessions.find(x=>x.id===o.editId) : null;
    const cur = ex ? (ex.bike||null) : defaultBike("ride");
    if (sel){ sel.value = cur || ""; sel.closest(".field").style.display = "none"; }
    const old = box.firstElementChild && !box.firstElementChild.classList.contains("field") && /Garage/.test(box.firstElementChild.textContent) ? box.firstElementChild : null; if (old) old.remove();
    box.insertAdjacentHTML("afterbegin", `<div class="field"><label>Bike</label>${bikeChips("ac-bikechips", cur)}</div>`);
    bindBikeChips("ac-bikechips", v => { if (sel) sel.value = v || ""; });
  }; }
/* commute and power-test sheet: same chips, default to the last commute bike */
{ const _ocm = openCommute; openCommute = o => {
    _ocm(o); const f = $("#comform"); if (!f) return;
    const ex = o && o.editId ? Store.sessions.find(x=>x.id===o.editId) : null;
    overlay._cbike = ex ? (ex.bike||null) : defaultBike("commute");
    const anchor = $("#cm-assist").closest(".field");
    anchor.insertAdjacentHTML("beforebegin", `<div class="field"><label>Bike</label>${bikeChips("cm-bike", overlay._cbike)}</div>`);
    bindBikeChips("cm-bike", v => { overlay._cbike = v; });
  }; }

/* mechanic cards work on one bike at a time */
let mechBikeId = null;
function mechBike(){ const bs = liveBikes(); return bs.find(b=>b.id===mechBikeId) || mainBike(); }
function mechBikeRow(){ const bs = liveBikes(); if (bs.length < 2) return ""; const cur = mechBike(); return `<div class="daychips">${bs.map(b=>`<button type="button" data-act="mechbike" data-id="${esc(b.id)}" aria-pressed="${cur && cur.id===b.id}">${esc(b.name)}</button>`).join("")}</div>`; }

/* bike sheet: photo, type list, per-bike tyres and setups */
{ const _ob = openBike; openBike = id => {
    _ob(id);
    const b = overlay._bike; const form = $("#bikeform"); if (!form || !b) return;
    const ts = $("#bk-type"); if (ts){ ts.innerHTML = BIKE_TYPES.map(t=>`<option ${b.type===t?"selected":""}>${t}</option>`).join(""); }
    form.insertAdjacentHTML("afterbegin", `<div class="stack" style="gap:8px"><img id="bk-img" alt="${esc(b.name||"Bike")}" style="width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:16px;background:var(--surface2)" ${b.photo?"":"hidden"}><label class="btn sm ghost" for="bk-ph" style="align-self:flex-start">${b.photo?"Change photo":"+ Add photo"}</label><input id="bk-ph" type="file" accept="image/*" hidden></div>`);
    if (b.photo) photoUrl(b.photo).then(u => { const im = $("#bk-img"); if (u && im) im.src = u; });
    $("#bk-ph").addEventListener("change", async e => { const f = e.target.files[0]; if (!f) return;
      try { const key = await savePhoto(f, 900, 0.72); b.photo = key; const u = await photoUrl(key); const im = $("#bk-img"); if (im){ im.src = u; im.hidden = false; }
        form.querySelector('label[for="bk-ph"]').textContent = "Change photo";
        if (b.id){ const cur = Store.bikes.find(x=>x.id===b.id); if (cur) await Store.put("bikes", Object.assign({}, cur, {photo:key})); toast("Photo saved"); } }
      catch(err){ toast("Couldn't add that photo."); } e.target.value = ""; });
    if (b.id){
      const tyres = (Store.tires||[]).filter(t=>t.bike===b.id).sort((x,y)=>(y.fitted||"").localeCompare(x.fitted||""));
      const sets = (Store.setups||[]).filter(s=>s.bike===b.id).sort(byDate);
      const svc = [...form.querySelectorAll(".card .label")].find(l=>/^Service/.test(l.textContent));
      const html = `<div class="card stack" style="padding:12px"><span class="label">Tires on this bike</span>${tyres.length?tyres.map(t=>`<div class="row between small" style="border-top:1px solid var(--line);padding-top:6px"><span><b>${esc(t.pos==="F"?"Front":"Rear")}</b> ${esc(t.model||"")}${t.psi?` · ${esc(t.psi)} psi`:""}</span><span class="muted">${t.removed?`off ${esc(fmtD(parseYmd(t.removed)))}`:`${rideHours(b, t.fitted)} h`}</span></div>`).join(""):`<div class="small muted">None logged.</div>`}</div>
        <div class="card stack" style="padding:12px"><div class="row between"><span class="label">Saved setups</span><button type="button" class="btn sm ghost" data-act="sutest" data-id="${esc(b.id)}">Setup testing</button></div>${sets.length?sets.map(s=>`<div class="small" style="border-top:1px solid var(--line);padding-top:6px"><b>${esc(s.venue)} · ${esc(s.cond||"Any")}</b> <span class="muted">${esc(fmtD(parseYmd(s.date)))}</span><br>${esc(setupSummary(s.vals||{}))}</div>`).join(""):`<div class="small muted">None yet.</div>`}</div>`;
      if (svc) svc.closest(".card").insertAdjacentHTML("beforebegin", html); else form.querySelector('[type="submit"]').insertAdjacentHTML("beforebegin", html);
      if (!form.querySelector('[data-act="bikeretire"]')) form.querySelector('[type="submit"]').insertAdjacentHTML("afterend", `<button type="button" class="btn sm ghost" data-act="bikeretire" data-id="${esc(b.id)}">Retire this bike (keeps its history)</button>`);
    }
  }; }
{ const _cb = collectBike; collectBike = () => { const isNew = overlay._bike && !overlay._bike.id; const b = _cb(); if (b && isNew && (b.type==="E-cargo" || b.type==="MonsterCross")) b.services = (b.type==="E-cargo" ? ECARGO_SERVICES : MONSTERCROSS_SERVICES).map(s=>Object.assign({}, s, {last:null})); return b; }; }
/* garage cards show the photo */
{ const _gh = garageHtml; garageHtml = () => { let h = _gh(); liveBikes().forEach(b => { if (!b.photo) return; const k = `data-act="bike" data-id="${esc(b.id)}" style="text-align:left;width:100%">`; h = h.replace(k, k + `<img data-bikeph="${esc(b.photo)}" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;background:var(--surface2)">`); }); return h; }; }
async function hydrateBikePhotos(){ for (const im of document.querySelectorAll("img[data-bikeph]")){ if (im.src) continue; const u = await photoUrl(im.dataset.bikeph); if (u) im.src = u; } }
{ const _rd = render; render = (...a) => { const r = _rd(...a); hydrateBikePhotos(); return r; }; }
TEAM.clicks.push(async (a, t) => {
  if (a==="mechbike"){ mechBikeId = t.dataset.id; render(); return true; }
  if (a==="bikeretire"){ const b = Store.bikes.find(x=>x.id===t.dataset.id); if (b){ await Store.put("bikes", Object.assign({}, b, {retired:todayKey()})); closeOverlay(); toast(`${b.name} retired. Its rides and history stay in your log.`); } return true; }
  return false;
});



/* ============ 1-5 colour scales, 4-week tracker, ride confidence ============ */
const SCALE5 = ["var(--s1)","var(--s3)","var(--s4)","#93B544","#3E9A4B"]; // Desert Run red, orange, gold, then sage and green
const SCALE_BAD_HIGH = new Set(["sore","stress"]); // 5 is bad: flip so green always means good
const scaleCol = (k, v) => v ? SCALE5[SCALE_BAD_HIGH.has(k) ? 5-v : v-1] : "var(--surface2)";
document.head.insertAdjacentHTML("beforeend", `<style>
.scale.grad{gap:4px}
.scale.grad button{position:relative;font-size:0;min-height:40px;border:0;border-radius:6px;background:color-mix(in srgb,var(--sc) 42%,var(--surface));transition:background .12s,transform .12s}
.scale.grad button:first-child{border-radius:12px 6px 6px 12px}.scale.grad button:last-child{border-radius:6px 12px 12px 6px}
.scale.grad button[aria-pressed="true"]{background:var(--sc);transform:scaleY(1.12);box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--ink)}
.scale.grad button[aria-pressed="true"]::after{content:"";position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#15130F}
.drband{display:grid;gap:2px;width:72px;margin-top:-4px}.drband i{display:block;height:2px;border-radius:2px}
.drband i:nth-child(1){background:var(--s4)}.drband i:nth-child(2){background:var(--s3)}.drband i:nth-child(3){background:var(--s2)}.drband i:nth-child(4){background:var(--s1)}
</style>`);
const SCALE_WORDS = {energy:["flat","low","okay","good","great"], sore:["none","light","moderate","heavy","very sore"], stress:["calm","low","some","high","very stressed"]};
/* colour-only scales: red always on the left, green on the right. Soreness and stress are stored as before (5 = very sore), just shown flipped. */
function tintScale(group, k){
  if (!group || group.classList.contains("grad")) return;
  group.classList.add("grad");
  const bad = SCALE_BAD_HIGH.has(k), field = group.closest(".field"), name = field && field.querySelector("label") ? field.querySelector("label").textContent : k;
  const btns = [...group.querySelectorAll("[data-v]")];
  btns.forEach(b => { const v = Number(b.dataset.v); b.textContent = ""; b.style.setProperty("--sc", scaleCol(k, v)); b.setAttribute("aria-label", `${name}: ${SCALE_WORDS[k] ? SCALE_WORDS[k][v-1] : v+" of 5"}`); });
  if (bad){ btns.reverse().forEach(b => group.appendChild(b)); const lbl = group.nextElementSibling; if (lbl && lbl.classList.contains("scalelbl")) lbl.append(...[...lbl.children].reverse()); }
}
const drBand = () => `<div class="drband" aria-hidden="true"><i></i><i></i><i></i><i></i></div>`;
/* Every sheet head is a title card with the same corner stripes as the Today action card (replaces the small band). */
function bandSheet(){ overlay.querySelectorAll(".sheethead").forEach(h => { if (!h.querySelector(":scope > .stripes")) h.insertAdjacentHTML("afterbegin", `<span class="stripes" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`); }); }
new MutationObserver(() => bandSheet()).observe(overlay, {childList:true, subtree:true});
/* confidence belongs to a ride, not the day */
{ const i = TEAM.daily.findIndex(q => q.k==="conf"); if (i>=0) TEAM.daily.splice(i, 1); }
{ const _od2 = openDaily; openDaily = (ds, preset) => { _od2(ds, preset); overlay.querySelectorAll("[data-dq]").forEach(g => tintScale(g, g.dataset.dq)); bandSheet(); }; }
{ const _ock = openCheckin; openCheckin = wk => { _ock(wk); overlay.querySelectorAll("[data-q]").forEach(g => tintScale(g, g.dataset.q)); bandSheet(); }; }
{ const _oe = openEvening; openEvening = ds => { _oe(ds); tintScale($("#ev-mood"), "mood"); bandSheet(); }; }
{ const _oa3 = openActivity; openActivity = o => {
    _oa3(o); const box = $("#ac-ride"); if (!box || $("#ac-conf")) return;
    const ex = o && o.editId ? Store.sessions.find(x=>x.id===o.editId) : null; let conf = ex ? ex.conf||null : null;
    box.insertAdjacentHTML("beforeend", `<div class="field"><label>Confidence on the bike</label><div class="scale" id="ac-conf">${[1,2,3,4,5].map(n=>`<button type="button" data-v="${n}" aria-pressed="${conf===n}">${n}</button>`).join("")}</div><div class="scalelbl"><span>Low</span><span>High</span></div></div>`);
    tintScale($("#ac-conf"), "conf");
    $("#ac-conf").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; const v = Number(b.dataset.v); conf = conf===v ? null : v; $("#ac-conf").querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed", String(Number(x.dataset.v)===conf))); });
    $("#actform").addEventListener("submit", () => { overlay._rideConf = conf; }, true);
  }; }
{ const _put2 = Store.put.bind(Store); Store.put = async (coll, obj) => {
    if (coll==="sessions" && overlay._rideConf !== undefined && obj && obj.w && obj.quick){ const c = overlay._rideConf; overlay._rideConf = undefined; const ride = RIDE_TYPES.includes(obj.act) || obj.w==="S"; obj = Object.assign({}, obj, {conf: ride ? c : null}); }
    return _put2(coll, obj);
  }; }
{ const _ad3 = actDetails; actDetails = s => { let h = _ad3(s); if (s.conf){ const row = `<span>Confidence</span><span>${esc(s.conf)} / 5</span>`; h = h.includes('<div class="kv">') ? h.replace('<div class="kv">', `<div class="kv">${row}`) : `<div class="kv">${row}</div>` + h; } return h; }; }

/* ----- generic day-range pictures (7 or 28 days) ----- */
const lastNDays = n => Array.from({length:n}, (_,i)=>ymd(addDays(new Date(), i-(n-1))));
const CHECKIN_ROWS = [["energy","Energy"],["sore","Soreness"],["stress","Stress"],["mood","Mood AM"],["moodPM","Mood PM"]];
function dayHeader(days){
  if (days.length <= 7) return days.map(ds=>`<span class="muted" style="text-align:center">${"MTWTFSS"[(parseYmd(ds).getDay()+6)%7]}</span>`).join("");
  return days.map((ds,i)=>`<span class="muted" style="font-size:10px;white-space:nowrap;overflow:visible">${i%7===0?esc(fmtD(parseYmd(ds)).replace(/^\w+ /,"")):""}</span>`).join("");
}
function checkinStrips(days){
  const n = days.length, cell = n<=7 ? 22 : 12;
  const grid = `display:grid;grid-template-columns:72px repeat(${n},minmax(0,1fr));gap:${n<=7?4:2}px;align-items:center;font-size:13px`;
  const rows = CHECKIN_ROWS.map(([k,t]) => { const vals = days.map(ds => (dailyFor(ds)||{})[k]||null); const got = vals.filter(Boolean); const avg = got.length ? Math.round(got.reduce((a,b)=>a+b,0)/got.length) : null;
    return `<span style="white-space:nowrap;display:flex;align-items:center;gap:5px"><i title="Average" style="display:block;flex:none;width:8px;height:8px;border-radius:50%;background:${scaleCol(k, avg)}"></i>${esc(t)}</span>${vals.map((v,i)=>`<i title="${esc(fmtDow(parseYmd(days[i])))}: ${v||"not logged"}" style="display:block;height:${cell}px;border-radius:${n<=7?5:3}px;background:${scaleCol(k, v)}"></i>`).join("")}`; }).join("");
  return `<div class="stack" style="gap:6px"><div class="row between small"><b>Check-in</b></div><div style="${grid}"><span></span>${dayHeader(days)}${rows}</div></div>`;
}
function habitGridN(days){
  const n = days.length, f = n/7, cell = n<=7 ? 22 : 12;
  const rows = HABITS.map(h => ({t:h.s, done: days.map(ds => habDone(dailyFor(ds), h.k)), tg: habTarget(h.k)}))
    .concat([{t:"Mind", done: days.map(ds => (Store.mind||[]).some(m=>m.date===ds)), tg: mindGoal()},
             {t:"Strength", done: days.map(ds => Store.sessions.some(s=>s.date===ds && isStrength(s))), tg: lettersOf(current()).length},
             {t:"Ride", done: days.map(ds => Store.sessions.some(s=>s.date===ds && (s.w==="S" || (s.w==="X" && RIDE_TYPES.includes(s.act))))), tg: 1}]);
  const T = r => Math.round(r.tg*f);
  const onTrack = rows.filter(r => r.done.filter(Boolean).length >= T(r)).length;
  return `<div class="stack" style="gap:6px"><div class="row between small"><b>Habits</b><span class="muted">${onTrack} of ${rows.length} on target</span></div>
    <div style="display:grid;grid-template-columns:72px repeat(${n},minmax(0,1fr)) 44px;gap:${n<=7?4:2}px;align-items:center;font-size:13px"><span></span>${dayHeader(days)}<span></span>
    ${rows.map(r => { const c = r.done.filter(Boolean).length, tg = T(r); return `<span>${esc(r.t)}</span>${r.done.map(x=>`<i style="display:block;height:${cell}px;border-radius:${n<=7?5:3}px;background:${x?"var(--accent)":"var(--surface2)"}"></i>`).join("")}<span class="num" style="text-align:right;${c>=tg?"color:var(--good);font-weight:700":""}">${c}/${tg}</span>`; }).join("")}</div></div>`;
}
function sleepChartN(days){
  if (days.length <= 7) return sleepChart(days);
  const tg = sleepTargets(); const nights = days.map(ds => { const d = dailyFor(ds); const hrs = sleepHours(d); return hrs==null ? null : {ds, b:hm2m(d.bed), w:hm2m(d.wake), hrs}; });
  const rel = m => m < 12*60 ? m + 1440 : m; const got = nights.filter(Boolean);
  const avg = got.length ? (got.reduce((a,n)=>a+n.hrs,0)/got.length).toFixed(1) : null;
  if (!got.length) return `<div class="stack" style="gap:6px"><div class="row between small"><b>Sleep</b><span class="muted">0 nights logged</span></div></div>`;
  const top = Math.floor(Math.min(rel(hm2m(tg.bed)), ...got.map(n=>rel(n.b)))/60)*60, bot = Math.ceil(Math.max(rel(7*60), ...got.map(n=>rel(n.w)))/60)*60;
  const W = 320, H = 150, padL = 38, padT = 8, padB = 6, iw = W-padL-4, ih = H-padT-padB, y = m => padT + (rel(m)-top)/(bot-top)*ih, cw = iw/days.length;
  let svg = "";
  for (let t=top; t<=bot; t+=120){ const yy = padT + (t-top)/(bot-top)*ih; svg += `<text x="${padL-6}" y="${yy+4}" text-anchor="end" font-size="10" fill="var(--muted)">${esc(clock12(m2hm(t%1440)).replace(":00",""))}</text><line x1="${padL}" x2="${W-4}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-width=".5"/>`; }
  [tg.bed, tg.up].forEach(t => { const yy = y(hm2m(t)); svg += `<line x1="${padL}" x2="${W-4}" y1="${yy}" y2="${yy}" stroke="var(--accent)" stroke-dasharray="4 3" stroke-width="1.2"/>`; });
  nights.forEach((n,i) => { if (!n) return; const x = padL + i*cw + cw*0.15; svg += `<rect x="${x.toFixed(1)}" y="${y(n.b).toFixed(1)}" width="${(cw*0.7).toFixed(1)}" height="${Math.max(2,y(n.w)-y(n.b)).toFixed(1)}" rx="2" fill="var(--rest)"><title>${esc(fmtDow(parseYmd(n.ds)))}: ${n.hrs} h</title></rect>`; });
  return `<div class="stack" style="gap:6px"><div class="row between small"><b>Sleep</b><span class="muted">${avg} h average · ${got.length} of ${days.length} nights</span></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bedtime to wake-up, last 4 weeks" style="width:100%;height:auto">${svg}</svg></div>`;
}
function monthPictureCard(){
  const days = lastNDays(28);
  return `<section class="card stack" style="gap:14px"><span class="label">Last 4 weeks · ${esc(fmtD(parseYmd(days[0])))} to today</span>${habitGridN(days)}${sleepChartN(days)}${checkinStrips(days)}${weightRowN(days)}${visionRowN(days)}</section>`;
}
function visionRowN(days){
  const from = days[0], rides = Store.sessions.filter(s => s.date >= from);
  const up = rides.filter(s => rideNotesOf(s).includes("eyesup")).length, wg = rides.filter(s => rideNotesOf(s).includes("wheel")).length, n = up + wg;
  const bar = n ? `<div style="display:flex;height:12px;border-radius:6px;overflow:hidden;background:var(--line)"><div style="width:${up/n*100}%;background:var(--good)"></div><div style="width:${wg/n*100}%;background:var(--s3)"></div></div>` : "";
  return `<div class="stack" style="gap:6px"><div class="row between small"><b>Vision</b><span class="muted">${up} Eyes Up · ${wg} Wheel Gazing</span></div>${bar}</div>`;
}
/* the weekly card gets the same check-in rows; the 4-week card sits under it */
{ const _wp = weekPictureCard; weekPictureCard = () => { const days = monWeek(habWk); return _wp().replace(/<div class="stack" style="gap:6px"><div class="row between small"><b>Mood<\/b>[\s\S]*?<\/div><\/div>(?=<\/section>)/, checkinStrips(days)) + monthPictureCard(); }; }



/* ============ Ride notes routing ============ */
const RN_ROUTE = {
  pump:    [["trainer", w => `Arm Pump${w}: forearm stretch after rides, grip work in your sessions, and ask the mechanic to check lever reach`]],
  cramp:   [["fuel", w => `Cramps${w}: on long days, drink 500 to 750 ml an hour with salt, and add a salty snack`], ["trainer", w => `Cramps${w}: check whether the legs were already tired from training load`]],
  legs:    [["trainer", w => `Tired Legs${w}: check sleep and training load before adding intensity this week`], ["fuel", w => `Tired Legs${w}: carbs and protein within an hour after long ride days`]],
  sketchy: [["psych", w => `Sketchy Moment${w}: replay it once calmly, then picture the clean version three times`]],
  hesitate:[["psych", w => `Hesitated${w}: pick a cue word for that feature and session it next ride`]],
  wheel:   [["trainer", w => `Wheel Gazing${w}: vision drill first at your next skills session. Eyes on the exit, not the wheel`]],
  mech:    [["mech", (w, s, b) => `Mechanical on ${b}${w}${s.notes ? `: "${s.notes.slice(0,60)}"` : ""}`]],
  flat:    [["mech", (w, s, b) => `Flat Tire on ${b}${w}: check the tire, insert and rim, then reset pressures`]]};
async function routeRideNotes(s, before){
  const add = rideNotesOf(s).filter(k => !(before||[]).includes(k)); if (!add.length) return;
  const w = s.place ? ` at ${s.place}` : ` on ${fmtD(parseYmd(s.date))}`;
  const bk = (Store.bikes.find(x=>x.id===s.bike)||{}).name || "the bike";
  const sent = new Set();
  try {
    for (const k of add){
      for (const [role, fn] of (RN_ROUTE[k]||[])){ const src = `rn|${s.id}|${k}|${role}`; if ((Store.todos||[]).some(t=>t.src===src)) continue;
        await Store.put("todos", {role, text: fn(w, s, bk), src, done:false, savedAt:Date.now()}); sent.add({mech:"mechanic", fuel:"nutritionist", psych:"sports psych", trainer:"trainer"}[role]); }
      if (k==="wheel"){ await Store.setSettings({visionAt: Date.now()}); sent.add("skill focus"); }
      if (k==="cleaned"){ const t = `Cleaned a feature${w}`; const ev = Store.settings.evidence||[]; if (!ev.includes(t)) await Store.setSettings({evidence: ev.concat([t])}); sent.add("evidence bank"); }
    }
    if (sent.size) toast(`Sent to your ${[...sent].join(", ")}`);
    if (add.includes("crash")){ openCrash(); const d = $("#cr-date"), p = $("#cr-place"), wh = $("#cr-what"); if (d) d.value = s.date; if (p && s.place) p.value = s.place; if (wh && s.notes && !wh.value) wh.value = s.notes; }
  } catch(e){ console.warn("ride notes", e); }
}
TEAM.home.psych.push({o:12, fn:c => todosFor("psych").length ? todoCard("psych", "From Your Rides") : ""});
/* flow days: a good-day marker in the evidence bank and the psych status */
const flowDays = n => Store.sessions.filter(s => rideNotesOf(s).includes("flow") && s.date >= ymd(addDays(new Date(), -n))).length;
{ const _ev = evidence; evidence = () => { const out = _ev(); const f = flowDays(28); if (f) out.unshift({t:`${f} flow day${f>1?"s":""} in the last 4 weeks`}); return out; }; }
/* one-time, after the log has loaded: old arm pump ticks become the Arm Pump note; "Snow or ice" becomes "Snow" */
{ let busy = false; const _rs = render; render = (...a) => { const r = _rs(...a);
    if (Store.ready && !busy && !Store.settings.rideNotesSplit){ busy = true; (async () => { try { for (const s of Store.sessions.filter(x => (x.armpump && !x.rnotes) || x.cond==="Snow or ice")) await Store.put("sessions", Object.assign({}, s, s.armpump && !s.rnotes ? {rnotes:["pump"]} : {}, s.cond==="Snow or ice" ? {cond:"Snow"} : {})); await Store.setSettings({rideNotesSplit:1}); } catch(e){ busy = false; } })(); }
    return r; }; }


/* ============ Riding goals (secondary: they never change the plan) + headline race ============ */
COLLS.push("rgoals");
const headlineRace = () => { const rs = racesSorted().filter(r => raceDay(r) >= ymd(new Date()));
  return rs.find(r => r.id===Store.settings.headline) || rs.filter(r=>r.pri!=="B").slice(-1)[0] || null; };
const wksTo = ds => { const d = daysTo(ds); return d<=0 ? "Race day" : d<14 ? `${d} days` : `${Math.round(d/7)} weeks`; };
const fmtMonth = m => m ? new Date(Number(m.slice(0,4)), Number(m.slice(5,7))-1, 1).toLocaleDateString("en-CA", {month:"short", year:"numeric"}) : "";
const rgProg = g => g.done ? 1 : (g.steps||[]).length ? g.steps.filter(x=>x.done).length / g.steps.length : 0;
function headlineCard(){
  const r = headlineRace(); if (!r) return "";
  return `<section class="card stack brief"><span class="stripes" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="label">Headline Target · ${esc(wksTo(r.date))}</span><h2 class="herot" style="font-size:clamp(26px,8vw,34px)">${esc(r.name)}</h2><div class="small muted">${esc(fmtDow(parseYmd(r.date)))}${r.venue?` · ${esc(r.venue)}`:""}</div></section>`;
}
function rgoalsCard(){
  const gs = (Store.rgoals||[]).slice().sort((a,b)=>(a.done?1:0)-(b.done?1:0) || (a.savedAt||0)-(b.savedAt||0));
  return `<section class="card stack"><div class="row between"><span class="label">Riding Goals</span><button class="linkbtn small" data-act="rgedit">Add</button></div>
    ${gs.length ? gs.map(g => { const p = rgProg(g); return `<div class="stack" style="gap:6px;border-top:1px solid var(--line);padding-top:10px">
      <div class="row between" style="gap:8px"><button class="linkbtn" data-act="rgedit" data-id="${esc(g.id)}" style="font-weight:700;color:var(--ink);text-align:left">${g.done?"✓ ":""}${esc(g.name)}</button><span class="small muted">${esc(fmtMonth(g.month))}</span></div>
      ${g.what?`<div class="small muted">${esc(g.what)}</div>`:""}
      <div style="height:8px;border-radius:8px;background:var(--surface2);overflow:hidden"><i style="display:block;height:100%;width:${Math.round(p*100)}%;background:var(--accent)"></i></div>
      ${(g.steps||[]).length?`<div class="daychips">${g.steps.map((x,i)=>`<button type="button" data-act="rgstep" data-id="${esc(g.id)}" data-i="${i}" aria-pressed="${!!x.done}">${esc(x.t)}</button>`).join("")}</div>`:""}
      ${g.attempt && g.attempt >= ymd(new Date()) ? `<div class="small"><b>Attempt</b> · ${esc(fmtDow(parseYmd(g.attempt)))}</div>` : g.done ? "" : `<button class="btn sm ghost" data-act="rgattempt" data-id="${esc(g.id)}" style="align-self:flex-start">Plan an Attempt</button>`}
    </div>`; }).join("") : `<div class="small muted">None yet.</div>`}</section>`;
}
function openRGoal(id){
  const g = id ? (Store.rgoals||[]).find(x=>x.id===id) : null;
  openSheet(`<div class="sheethead"><div><span class="label">Riding Goals</span><h2 style="font-size:30px">${g?esc(g.name):"New Riding Goal"}</h2></div>${closeBtn}</div>
    <form id="rgform" class="stack">
      <div class="field"><label for="rg-name">Goal</label><input id="rg-name" maxlength="60" value="${esc(g?g.name:"")}" placeholder="e.g. A big day out"></div>
      <div class="field"><label for="rg-what">Details</label><input id="rg-what" maxlength="100" value="${esc(g?g.what||"":"")}" placeholder="e.g. Three mountains in one day"></div>
      <div class="field"><label for="rg-month">Target Month</label><input id="rg-month" type="month" value="${esc(g?g.month||"":"")}"></div>
      <div class="field"><label for="rg-steps">Stepping Stones</label><textarea id="rg-steps" placeholder="One per line">${esc(g?(g.steps||[]).map(x=>x.t).join("\n"):"")}</textarea></div>
      ${g?`<button type="button" class="check" id="rg-done" aria-pressed="${!!g.done}"><span class="box">✓</span><span style="text-decoration:none;color:var(--ink)">Done</span></button>`:""}
      <button class="btn primary block" type="submit">Save</button>
    </form>
    ${g?`<div class="confirm" data-coll="rgoals" data-id="${esc(g.id)}"><button type="button" class="btn sm ghost" data-act="askdel">Delete goal</button></div>`:""}`);
  const dn = $("#rg-done"); if (dn) dn.addEventListener("click", () => dn.setAttribute("aria-pressed", String(dn.getAttribute("aria-pressed")!=="true")));
  $("#rgform").addEventListener("submit", async e => { e.preventDefault(); const name = $("#rg-name").value.trim(); if (!name){ toast("Name the goal first."); return; }
    const old = g ? g.steps||[] : []; const steps = $("#rg-steps").value.split("\n").map(t=>t.trim()).filter(Boolean).map(t => ({t, done: !!(old.find(x=>x.t===t)||{}).done}));
    const done = dn ? dn.getAttribute("aria-pressed")==="true" : false;
    try { await Store.put("rgoals", Object.assign({}, g||{}, {name, what:$("#rg-what").value.trim()||null, month:$("#rg-month").value||null, steps, done, doneAt: done ? (g&&g.doneAt)||Date.now() : null, savedAt: g?g.savedAt:Date.now()})); closeOverlay(); toast(done && !(g&&g.done) ? "Goal done. Nice work." : "Saved"); } catch(err){ toast("Couldn't save. Try again."); } });
}
function openRGAttempt(id){
  const g = (Store.rgoals||[]).find(x=>x.id===id); if (!g) return;
  openSheet(`<div class="sheethead"><div><span class="label">${esc(g.name)}</span><h2 style="font-size:30px">Plan an Attempt</h2></div>${closeBtn}</div>
    <form id="rgaform" class="stack"><div class="field"><label for="rga-date">Date</label><input id="rga-date" type="date" value="${esc(ymd(addDays(new Date(),7)))}"></div><button class="btn primary block" type="submit">Save</button></form>`);
  $("#rgaform").addEventListener("submit", async e => { e.preventDefault(); const date = $("#rga-date").value; if (!date) return;
    try { await Store.put("rgoals", Object.assign({}, g, {attempt:date}));
      const when = fmtDow(parseYmd(date)), src = `rg|${g.id}|${date}`;
      if (!(Store.todos||[]).some(t=>t.src===src+"|fuel")) await Store.put("todos", {role:"fuel", text:`Big day (${g.name}, ${when}): 60 to 90 g carbs an hour, 500 to 750 ml fluid an hour with salt, real food early`, src:src+"|fuel", done:false, savedAt:Date.now()});
      if (!(Store.todos||[]).some(t=>t.src===src+"|mech")) await Store.put("todos", {role:"mech", text:`Pre-ride check before ${g.name} (${when}): brakes, tire pressures, bolts, spare tube, tools and lights`, src:src+"|mech", done:false, savedAt:Date.now()});
      closeOverlay(); toast("Sent to your nutritionist, mechanic"); } catch(err){ toast("Couldn't save. Try again."); } });
}
TEAM.home.coach.push({o:5, fn:c => headlineCard()});
TEAM.home.coach.push({o:12, fn:c => rgoalsCard()});
TEAM.clicks.push(async (a, t) => {
  if (a==="rgedit"){ openRGoal(t.dataset.id); return true; }
  if (a==="rgattempt"){ openRGAttempt(t.dataset.id); return true; }
  if (a==="rgstep"){ const g = (Store.rgoals||[]).find(x=>x.id===t.dataset.id); if (g){ const steps = g.steps.map((x,i)=> i===Number(t.dataset.i) ? Object.assign({}, x, {done:!x.done}) : x); await Store.put("rgoals", Object.assign({}, g, {steps})); } return true; }
  return false;
});
/* header countdown: the headline race, unless another race is inside a week */
{ const _r = render; render = (...a) => { const out = _r(...a); try { const hr = $("#hdrRace"), hl = Store.ready && headlineRace(), nr = Store.ready && nextRace(); const r = nr && hl && nr.id!==hl.id && daysTo(nr.date) <= 7 ? nr : (hl || nr); if (hr && r){ const d = daysTo(r.date); hr.innerHTML = `<span>${esc(raceShort(r))}</span><b>${d<=0?"Race day":d+" d"}</b>`; hr.hidden = false; } } catch(e){} return out; }; }


TEAM.clicks.push(async (a, t) => {
  const ds = todayKey(), ex = dailyFor(ds), put = o => Store.put("daily", Object.assign({}, ex||{}, {id: ex ? ex.id : "d"+ds.replace(/-/g,""), date:ds, savedAt: ex ? ex.savedAt : Date.now()}, o));
  if (a==="vittap"){ await put({vit: !(ex||{}).vit}); return true; }
  if (a==="todaynote"){ const ng = nigActive(); openSheet(`<div class="sheethead"><div><span class="label">${esc(fmtDow(parseYmd(ds)))}</span><h2 style="font-size:30px">Note</h2></div>${closeBtn}</div>
      <div class="field"><label for="tn-note">Note</label><input id="tn-note" maxlength="120" value="${esc((ex||{}).note||"")}"></div>
      <div class="row between small"><span class="muted">${ng.length?esc(ng.map(n=>`${n.area} ${nigPain(n)}/10`).join(", ")):""}</span><button type="button" class="linkbtn" data-act="todayniggle">${ng.length?"Update niggle":"Log a niggle"}</button></div>
      <button class="btn primary block" data-act="todaynotesave">Save</button>`); return true; }
  if (a==="todaynotesave"){ await put({note: $("#tn-note").value.trim()}); closeOverlay(); toast("Saved"); return true; }
  if (a==="todayniggle"){ nigReturn = null; openNiggle(nigActive()[0] ? nigActive()[0].id : null); return true; }
  return false; });
TEAM.clicks.push(async (a, t) => { if (a!=="water") return false; const ds = todayKey(), ex = dailyFor(ds);
  const ml = Math.max(0, ((ex||{}).water||0) + Number(t.dataset.d));
  await Store.put("daily", Object.assign({}, ex||{}, {id: ex ? ex.id : "d"+ds.replace(/-/g,""), date:ds, water:ml, savedAt: ex ? ex.savedAt : Date.now()})); return true; });
/* ----- Daily Check-In: evening section (mood tonight, grateful for), editable any time that day ----- */
{ const _ode = openDaily; openDaily = (ds, preset) => { _ode(ds, preset); ds = ds || todayKey(); const st = overlay._daily || {}; const ex = dailyFor(ds) || {};
    const btn = overlay.querySelector('[data-act="savedaily"]'); if (!btn) return;
    if (st.moodPM == null && ex.moodPM != null) st.moodPM = ex.moodPM;
    btn.insertAdjacentHTML("beforebegin", `<div id="dq-eve" class="stack" style="gap:12px;border-top:1px solid var(--line);padding-top:14px"><span class="label">Evening</span>
      <div class="field"><label>Mood Tonight</label><div class="scale" id="dq-pm">${[1,2,3,4,5].map(n=>`<button type="button" data-v="${n}" aria-pressed="${st.moodPM===n}">${n}</button>`).join("")}</div><div class="scalelbl"><span>Low</span><span>Great</span></div></div>
      <div class="field"><label for="dq-g">Grateful For</label><input id="dq-g" maxlength="120" value="${esc(st.grateful ?? ex.grateful ?? "")}"></div></div>`);
    const g = $("#dq-pm"); tintScale(g, "mood");
    g.addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; const v = Number(b.dataset.v); st.moodPM = st.moodPM===v ? null : v; g.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed", String(Number(x.dataset.v)===st.moodPM))); });
  }; }
{ const _sde = saveDaily; saveDaily = async ds => { const st = overlay._daily; const gi = $("#dq-g"); if (st && gi) st.grateful = gi.value.trim(); return _sde(ds); }; }
openEvening = ds => { openDaily(ds); const e = $("#dq-eve"); if (e) e.scrollIntoView({block:"start"}); };
/* ----- Settings sheet (gear) and the season grid on the Plan tab ----- */
TEAM.clicks.push(async (a) => { if (a==="settings"){ openSettings(); return true; } return false; });
{ const _rcal = renderCal; renderCal = c => { _rcal(c); view.insertAdjacentHTML("beforeend", seasonGridCard(c)); }; }
/* ============ Title Case: every title and subtitle (house style) ============ */
const TC_SMALL = new Set("a an the and but or nor for so yet as at by in of on per to via vs with from into onto".split(" "));
const TC_KEEP = new Set("min h s km kg lb psi x e.g. i.e. am pm".split(" "));
function titleCase(str){
  const words = str.split(/(\s+)/); const real = words.map((w,i)=>i).filter(i => /\S/.test(words[i]));
  const first = real[0], last = real[real.length-1];
  return words.map((w, i) => {
    if (!/\S/.test(w)) return w;
    const core = w.replace(/^[^A-Za-z]+/, "").replace(/[^A-Za-z.]+$/, "").toLowerCase();
    if (/[A-Z]/.test(w.slice(1)) || /^\d/.test(w) || /[@/]|\.\w/.test(w.replace(/^e\.g\.|^i\.e\./i,""))) return w; // DH, eBike, 3x, URLs stay as written
    if (TC_KEEP.has(core) && i!==first) return w; if (/^[A-Z][:,.]?$/.test(w)) return w; // Workout A
    const prev = words.slice(0, i).join("").trim(); const afterBreak = i===first || /[:·—–(?!]$/.test(prev) || /^[("“]/.test(w);
    if (TC_SMALL.has(core) && !afterBreak && i!==last) return w.toLowerCase();
    return w.replace(/[A-Za-z]+(?:'[a-z]+)?/g, (m, off) => off===0 || w[off-1]==="-" || w[off-1]==="(" || w[off-1]==="\"" || w[off-1]==="“" ? m[0].toUpperCase()+m.slice(1) : m);
  }).join("");
}
const TC_SEL = "h1,h2,h3,h4,.label,.wlabel,.phasehead,.calhead,summary,.hitem b,.dayitem b,.rolecard b,.bmrow .nm,.row.between > b,#ac-type option,.sheethead span,.field > label";
function tcApply(root){
  const els = root.matches && root.matches(TC_SEL) ? [root] : [];
  if (root.querySelectorAll) els.push(...root.querySelectorAll(TC_SEL));
  els.forEach(el => {
    if (el.closest("[data-no-tc],input,textarea,.note")) return;
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())){ if (n.parentElement.closest("small,.small,.muted,.num,input,textarea") && n.parentElement!==el && !n.parentElement.matches("b")) continue; const t = titleCase(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
    if (el.tagName==="OPTGROUP") el.label = titleCase(el.label);
  });
  if (root.querySelectorAll) root.querySelectorAll("#ac-type optgroup").forEach(g => { const t = titleCase(g.label); if (t!==g.label) g.label = t; });
}
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType===1) tcApply(n); else if (n.nodeType===3 && n.parentElement) tcApply(n.parentElement); }))).observe(document.body, {childList:true, subtree:true});
tcApply(document.body);

