"use strict";
/* ============ Weekly Alignment: log habits on any day this week, watch the flags rise ============
   Water, Vitamins and Meditation stay in the race data; Life habits, their notes and ratings stay in the private Life store.
   Wake Up fills itself from the check-in wake time; Strength and Ride fill themselves from logged sessions. */
let wkOff = 0, wkOpen = null; // wkOpen = {d, k}: the done day whose note and rating are showing
/* Weekly rows with the Habit page edits applied */
function wkItems(){ return hpWkItems(wkItemsBase()); }
function wkItemsBase(){
  return [
    {g:"Daily", k:"wake", t:"Wake Up", ico:"sun", tg: habTarget("wake"), on: wakeUp, auto:1},
    {g:"Daily", k:"vit", t:"Vitamins", ico:"vit", tg: habTarget("vit"), on: ds => habDone(dailyFor(ds), "vit")},
    {g:"Daily", k:"water", t:"Water", ico:"water", tg: habTarget("water"), on: ds => habDone(dailyFor(ds), "water"), frac: ds => Math.min(1, ((dailyFor(ds)||{}).water||0) / waterGoal(ds))},
    {g:"Daily", k:"med", t:"Meditation", ico:"med", tg: mindGoal(), on: ds => (Store.mind||[]).some(m => m.date===ds && isMed(m)), mini: medMini},
    ...Life.habits.filter(h => !h.avoid).concat(Life.habits.filter(h => h.avoid)).map(h => ({g:"Life", k:h.k, t:h.t, when:h.when, ico:habIco(h), tg:h.tg, rate:!!h.rate, avoid:!!h.avoid, gap:!!h.gap, life:1, on: ds => lifeDone(ds, h.k), mini: ds => lifeMini(ds, h.k)})),
    {g:"Training", k:"str", t:"Strength", ico:"str", tg: habTarget("str"), on: ds => Store.sessions.some(s => s.date===ds && isStrength(s)), auto:1},
    {g:"Training", k:"ride", t:"Ride", ico:"ride", tg: habTarget("ride"), on: ds => Store.sessions.some(s => s.date===ds && (s.w==="S" || (s.w==="X" && RIDE_TYPES.includes(s.act)))), auto:1}
  ];
}
/* "Days Since" habits: while nothing is logged yet this week, the row shows the days since the last entry instead of the count */
const gapCol = n => n <= 7 ? "var(--g2)" : n <= 14 ? "var(--s4)" : "var(--s1)";
function lifeSince(k){ const today = todayKey(), last = Object.keys(Life.days).filter(ds => ds <= today && lifeDone(ds, k)).sort().pop();
  return last ? Math.round((parseYmd(today) - parseYmd(last)) / 86400000) : null; }
function wkGap(it){ if (!it.gap || wkOff !== 0 || it.n > 0) return null; return lifeSince(it.k); }
function wkStats(days){ const today = todayKey(), its = wkItems(), prev = days.map(ds => ymd(addDays(parseYmd(ds), -7))); its.forEach(it => { it.n = days.filter(ds => ds<=today && it.on(ds)).length; it.full = it.tg > 0 && it.n >= it.tg;
  it.last = it.avoid || it.gap ? 0 : prev.filter(ds => ds>=firstLogDate() && it.on(ds)).length;
  // Pace: the days left this week (today if it's still open) only just cover what the target still needs
  const left = days.filter(ds => ds > today).length + (days.includes(today) && !it.on(today) ? 1 : 0);
  it.pace = !it.avoid && !it.gap && !it.full && it.tg > 0 && it.tg < 7 && days.includes(today) && !it.on(today) && it.tg - it.n === left;
  if (it.avoid){ const h = lifeHabit(it.k), live = days.filter(ds => ds<=today && h.since && ds>=h.since); it.full = live.length > 0 && !live.some(ds => lifeSlip(ds, it.k)); } }); return its; }
function wkDrawer(ds, it){
  if (it.avoid){ const slip = lifeSlip(ds, it.k), st = avoidStreak(lifeHabit(it.k));
    return `<div class="dqdrawer"><div class="row between g8"><span class="label">${esc(fmtDow(parseYmd(ds)))}${slip?" · Slip":""}</span><span class="small muted num">Best ${st.best}</span></div>
      ${slip ? `<button type="button" class="linkbtn small" data-wkx="unslip" data-d="${esc(ds)}" data-k="${esc(it.k)}">Remove Slip</button><div class="field" style="margin:0"><input class="wknote" data-d="${esc(ds)}" data-k="${esc(it.k)}" maxlength="80" value="${esc(lifeHNote(ds, it.k))}" placeholder="Note" aria-label="Note: ${esc(it.t)}"></div>` : `<button type="button" class="slipbtn" data-wkx="slip" data-d="${esc(ds)}" data-k="${esc(it.k)}">Log A Slip</button>`}</div>`; }
  const r = lifeRate(ds, it.k);
  return `<div class="dqdrawer"><div class="row between g8"><span class="label">${esc(fmtDow(parseYmd(ds)))}${lifeMini(ds, it.k)?" · Mini":""}</span><button type="button" class="linkbtn small" data-wkx="remove" data-d="${esc(ds)}" data-k="${esc(it.k)}">Remove</button></div>
    ${it.rate ? `<div class="dqrate">${[1,2,3,4,5].map(n => `<button type="button" data-wkx="rate" data-d="${esc(ds)}" data-k="${esc(it.k)}" data-r="${n}" aria-label="${n}" aria-pressed="${r===n}" class="${r && n<=r ? "on" : ""}">${lico("chili", 24)}</button>`).join("")}</div>` : ""}
    <div class="field" style="margin:0"><input class="wknote" data-d="${esc(ds)}" data-k="${esc(it.k)}" maxlength="80" value="${esc(lifeHNote(ds, it.k))}" placeholder="Note" aria-label="Note: ${esc(it.t)}"></div></div>`;
}
/* A group with every habit at target folds to its header; tap the header to open it again */
/* a group finished while the page is open stays open until the next visit, so its flag moment shows */
const wkUnfold = new Set(), wkSeenOpen = new Set();
const wkFresh = () => { wkUnfold.clear(); wkSeenOpen.clear(); };
const wkFolded = (g, gs) => gs[g].n===gs[g].t && !wkUnfold.has(g) && !wkSeenOpen.has(g);
/* Today Bar: one button per habit still open today; a tap logs it */
function wkTodayBar(its, today){
  const open = its.filter(it => !it.auto && !it.avoid && !it.gap && it.tg > 0 && !it.full && !it.on(today)).sort((a, b) => (b.pace?1:0) - (a.pace?1:0));
  if (!open.length) return `<div class="wktoday clear"><span class="label">Today</span><span class="wktclear">${lico("flag", 18)}All Logged</span></div>`;
  return `<div class="wktoday"><span class="label">Today</span><div class="wktb">${open.map(it => { const L = it.k==="water" ? ((dailyFor(today)||{}).water||0)/1000 : null;
    return `<button type="button" class="wktbb${it.pace?" pace":""}" data-wkx="tap" data-d="${today}" data-k="${esc(it.k)}"${it.life || it.k==="med" ? ` data-lp="${it.life?"lifemini":"medmini"}"` : ""} aria-label="${esc(it.t)} Today"><span class="ico">${lico(it.ico, 20)}</span><span class="t">${esc(it.t)}</span>${L!=null ? `<small class="num">${+L.toFixed(2)} L</small>` : `<small class="num">${it.n}/${it.tg}</small>`}</button>`; }).join("")}</div></div>`;
}
// ISO 8601 week number (Mon-Sun weeks; week 1 holds the year's first Thursday)
function isoWeek(d){ const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - ((d.getDay()+6)%7)); const w1 = new Date(t.getFullYear(), 0, 4);
  return 1 + Math.round(((t - w1) / 86400000 - 3 + ((w1.getDay()+6)%7)) / 7); }
function wkHtml(page){
  const days = monWeek(wkOff), today = todayKey(), its = wkStats(days), raised = its.filter(x => x.full).length;
  const arrow = (d, dis, lbl, path) => `<button type="button" class="iconbtn" data-wkx="wk" data-v="${d}" aria-label="${lbl}" ${dis?"disabled":""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></button>`;
  const d0 = parseYmd(days[0]), d6 = parseYmd(days[6]);
  let h = `<div class="dqhead wkhead"><div class="dqtop"><div class="dqttl"><span class="dqslash" aria-hidden="true"><i></i><i></i><i></i><i></i></span><h2>Weekly Alignment</h2></div>${page ? "" : closeBtn}</div>
    <div class="dqplate"><div class="dqpl"><span class="dqdd num">W${isoWeek(d0)}</span><span class="dqmm"><span>${MON[d0.getMonth()]} ${d0.getDate()}</span><span>To ${d0.getMonth()===d6.getMonth() ? "" : MON[d6.getMonth()]+" "}${d6.getDate()}</span></span></div><div class="dqnav">${arrow(-1, wkOff<=wkMinOff(), "Previous week", "M15 6l-6 6 6 6")}${arrow(1, wkOff>=0, "Next week", "M9 6l6 6-6 6")}</div></div>
    ${wkOff<0 ? `<button type="button" class="linkbtn small dqtoday" data-wkx="wk" data-v="0">Back To This Week</button>` : ""}
    ${mottoHtml()}</div>`;
  // each group: habits at target / habits, and a flag that rises with days done toward the targets
  const gs = {}; its.forEach(it => { const g = gs[it.g] = gs[it.g] || {n:0, t:0, got:0, need:0}; g.t++; if (it.full) g.n++; const tg = it.avoid ? 1 : Math.max(1, it.tg); g.need += tg; g.got += it.avoid ? (it.full ? 1 : 0) : Math.min(it.n, tg); });
  Object.keys(gs).forEach(g => { if (gs[g].n < gs[g].t) wkSeenOpen.add(g); });
  if (wkOff===0) h += wkTodayBar(its, today);
  h += `<div class="wkrows"><div class="wkdays">${days.map(ds => `<span class="${ds===today?"now":""}">${"MTWTFSS"[(parseYmd(ds).getDay()+6)%7]}</span>`).join("")}</div>`;
  h += its.map((it, ix) => { if (wkFolded(it.g, gs)) return !ix || its[ix-1].g !== it.g ? `<div class="wkgrp done fold${it.g==="Training"?" train":""}"><div class="wkghead" role="button" tabindex="0" data-wkx="fold" data-g="${esc(it.g)}" aria-expanded="false"><span class="label">${esc(groupName(it.g))}</span><span class="wkgn num">${gs[it.g].n}<small>/${gs[it.g].t}</small></span>${flagPole(1, true)}</div></div>` : "";
    const g0 = !ix || its[ix-1].g !== it.g, g1 = ix===its.length-1 || its[ix+1].g !== it.g; const open = wkOpen && wkOpen.k===it.k && days.includes(wkOpen.d) && (it.on(wkOpen.d) || (it.avoid && lifeSlip(wkOpen.d, it.k))) ? wkOpen.d : null;
    const some = it.n > 0 || (it.frac && days.some(ds => ds <= today && it.frac(ds) > 0));
    return `${g0 ? `<div class="wkgrp${it.g==="Training"?" train":""}${gs[it.g].n===gs[it.g].t?" done":""}${wkGrpJust.has(it.g)?" glow":""}"><div class="wkghead"${gs[it.g].n===gs[it.g].t ? ` role="button" tabindex="0" data-wkx="fold" data-g="${esc(it.g)}" aria-expanded="${!wkFolded(it.g, gs)}"` : ""}><span class="label">${esc(groupName(it.g))}</span><span class="wkgn num">${gs[it.g].n}<small>/${gs[it.g].t}</small></span>${flagPole(gs[it.g].got/gs[it.g].need, true)}</div>` : ""}<div class="wkrow${it.full?" full":some?" some":""}${it.pace?" pace":""}${wkJust.has(it.k)?" just":""}" data-k="${esc(it.k)}"><button type="button" class="wkname" data-hp="open" data-k="${esc(it.k)}"><span class="ico">${lico(it.ico, 18)}</span><b>${esc(it.t)}</b>${it.when?`<small class="muted">${esc(it.when)}</small>`:""}${it.last ? `<small class="wklast${it.n > it.last ? " up" : ""}">${it.n > it.last ? "Beat" : "Last"} ${it.last}</small>` : ""}</button>${it.avoid ? `<span class="wkn num avn"><b>${avoidStreak(lifeHabit(it.k)).n}</b><small>Days</small></span>` : wkGap(it) != null ? `<span class="wkn num avn"><b style="color:${gapCol(wkGap(it))}">${wkGap(it)}</b><small>Days</small></span>` : `<span class="wkn num">${it.pace ? `<span class="pacechip">Today</span>` : streakChip(it)}<b>${it.n}</b>/${it.tg}</span>`}
      ${it.full ? `<span class="wkband" aria-hidden="true"></span>` : ""}${days.map((ds, di) => { const on = it.on(ds), mini = it.mini && it.mini(ds), fut = ds > today, f = it.frac ? it.frac(ds) : 0, slip = it.avoid && lifeSlip(ds, it.k), pre = it.avoid && !fut && !on && !slip;
        return `<button type="button" class="wkp${on?" on":""}${slip?" slip":""}${mini?" mini":""}${ds===today?" now":""}${fut?" fut":""}${open===ds?" sel":""}" ${fut||it.auto||pre?"disabled":""} data-wkx="tap" data-d="${ds}" data-k="${esc(it.k)}" aria-pressed="${on}" aria-label="${esc(it.t)} ${esc(fmtDow(parseYmd(ds)))}"${ds===today && !on && !it.avoid && (it.life || it.k==="med") ? ` data-lp="${it.life?"lifemini":"medmini"}"` : ""} style="grid-row:2;grid-column:${di+1}${!on && f>0 ? `;--wf:${Math.round(f*100)}%` : ""}"></button>`; }).join("")}
      ${open ? wkDrawer(open, it) : ""}</div>${g1 ? "</div>" : ""}`; }).join("") + `<button type="button" class="btn ghost wkadd" data-hp="add">+ Add Habit</button></div>`;
  return h;
}
function openWeekly(off){ wkOff = off!=null ? off : 0; wkOpen = null; wkFresh(); openSheet(`<div id="wkbox">${wkHtml()}</div>`); overlay.querySelector(".sheet").classList.add("dqsheet", "wksheet"); }
const wkDraw = () => { const b = $("#wkbox"); if (b) b.innerHTML = wkHtml(b.classList.contains("wkpage")); };
async function wkSetLife(ds, k, on){ const o = Object.assign({}, Life.days[ds]);
  if (on) o[k] = 1; else { delete o[k]; [Life.rates, Life.hnotes].forEach(m => { if (m[ds]){ delete m[ds][k]; if (!Object.keys(m[ds]).length) delete m[ds]; } }); }
  if (Object.keys(o).length) Life.days[ds] = o; else delete Life.days[ds]; await Life.save(); }
document.addEventListener("click", async e => {
  const b = e.target.closest && e.target.closest("[data-wkx]"); if (!b || b.disabled) return; const w = b.dataset.wkx, ds = b.dataset.d, k = b.dataset.k;
  if (w==="wk"){ const v = Number(b.dataset.v); wkOff = v===0 ? 0 : Math.max(wkMinOff(), Math.min(0, wkOff + v)); wkOpen = null; wkFresh(); if (b.closest(".wkpage")){ render(); window.scrollTo(0,0); } else wkDraw(); return; }
  if (w==="fold"){ const g = b.dataset.g; if (wkUnfold.has(g)) wkUnfold.delete(g); else wkUnfold.add(g); wkDraw(); return; }
  if (!ds || ds > todayKey()) return;
  const cur = dailyFor(ds) || {}, put = patch => Store.put("daily", Object.assign({}, cur, patch, {id: cur.id || "d"+ds.replace(/-/g,""), date:ds, savedAt: cur.savedAt || Date.now()}));
  if (w==="tap" && k==="water"){
    if (ds===todayKey()){ const before = cur.water || 0; await put({water: before + 250}); wkDraw();
      toast(`${+((before+250)/1000).toFixed(2)} L`, {undo: async () => { await Store.put("daily", Object.assign({}, dailyFor(ds), {water: before})); wkDraw(); }}); return; }
    if (habDone(cur, "water")){ const o = Object.assign({}, cur, {water: cur.waterPrev || 0}); delete o.waterPrev; await Store.put("daily", o); } else await put({waterPrev: cur.water || 0, water: waterGoal(ds)});
    wkDraw(); return; }
  if (w==="tap" && k==="vit"){ await put({vit: !cur.vit}); wkDraw(); return; }
  if (w==="tap" && k==="med"){ const meds = (Store.mind||[]).filter(m => m.date===ds && isMed(m));
    if (meds.length) await Store.del("mind", meds[meds.length-1].id, {msg:"Meditation removed"}); else await Store.put("mind", {date:ds, type:"med", min:10, note:"", savedAt:Date.now()}); wkDraw(); return; }
  const h = lifeHabit(k); if (!h) return;
  if (h.avoid){ if (w==="tap"){ wkOpen = wkOpen && wkOpen.d===ds && wkOpen.k===k ? null : {d:ds, k}; wkDraw(); return; }
    if (w==="slip" || w==="unslip"){ const o = Object.assign({}, Life.days[ds]); if (w==="slip") o[k] = "x"; else { delete o[k]; if (Life.hnotes[ds]){ delete Life.hnotes[ds][k]; if (!Object.keys(Life.hnotes[ds]).length) delete Life.hnotes[ds]; } }
      if (Object.keys(o).length) Life.days[ds] = o; else delete Life.days[ds]; if (w==="unslip") wkOpen = null; await Life.save(); wkDraw(); return; }
    return; }
  if (w==="tap"){ if (lifeDone(ds, k)){ wkOpen = wkOpen && wkOpen.d===ds && wkOpen.k===k ? null : {d:ds, k}; wkDraw(); return; }
    wkOpen = h.rate ? {d:ds, k} : null; await wkSetLife(ds, k, true); wkDraw(); return; }
  if (w==="rate"){ const v = Number(b.dataset.r); if (!(v>=1 && v<=5)) return; const o = Object.assign({}, Life.rates[ds]); if (o[k]===v) delete o[k]; else o[k] = v;
    if (Object.keys(o).length) Life.rates[ds] = o; else delete Life.rates[ds]; await Life.save(); wkDraw(); return; }
  if (w==="remove"){ wkOpen = null; await wkSetLife(ds, k, false); wkDraw(); }
});
document.addEventListener("change", e => { const el = e.target; if (el && el.classList && el.classList.contains("wknote")) setLifeHNote(el.dataset.d, el.dataset.k, el.value); });

/* Flag Raised: when a habit reaches its weekly target, toast it and pop its flag; every flag up = Full Fleet */
let wkFullPrev = null, wkJust = new Set(), wkGrpJust = new Set();
const wkFullNow = () => new Set(wkStats(monWeek(0)).filter(x => x.full).map(x => x.k));
function wkRaiseCheck(){
  const now = wkFullNow(); if (!wkFullPrev){ wkFullPrev = now; return; }
  const its = wkItems(), up = [...now].filter(k => !wkFullPrev.has(k)); wkFullPrev = now; if (!up.length) return;
  const grpDone = set => new Set([...new Set(its.map(x => x.g))].filter(g => its.filter(x => x.g===g).every(x => set.has(x.k))));
  const gPrev = grpDone(new Set([...now].filter(k => !up.includes(k)))), gNow = grpDone(now);
  wkJust = new Set(up); wkGrpJust = new Set([...gNow].filter(g => !gPrev.has(g))); setTimeout(() => { wkJust = new Set(); wkGrpJust = new Set(); }, 1500);
  try { navigator.vibrate && navigator.vibrate(wkGrpJust.size || now.size===its.length ? [60, 50, 60, 50, 160] : [30, 40, 60]); } catch(e){}
  const name = k => (its.find(x => x.k===k) || {}).t || "";
  toast(now.size===its.length ? "Full Fleet · every flag raised" : `Flag Raised · ${up.map(name).join(", ")}`);
  wkDraw();
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-wkx="tap"],[data-act="water"]'); if (b) setTimeout(wkRaiseCheck, 120); });
TEAM.clicks.push(async a => { if (a==="weekly"){ openWeekly(0); return true; } return false; });

/* ----- Life › Targets: pick an icon per habit ----- */
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".habico"); if (!b) return; const h = lifeHabit(b.dataset.k); if (!h) return;
  const open = b.nextElementSibling && b.nextElementSibling.classList.contains("habpick"); document.querySelectorAll(".habpick").forEach(x => x.remove()); if (open) return;
  b.insertAdjacentHTML("afterend", `<span class="habpick">${HAB_ICOS.map(k => `<button type="button" data-hk="${esc(h.k)}" data-ico="${k}" aria-pressed="${habIco(h)===k}" aria-label="${k}">${lico(k, 20)}</button>`).join("")}</span>`); });
document.addEventListener("click", async e => { const b = e.target.closest && e.target.closest("[data-ico]"); if (!b) return; const h = lifeHabit(b.dataset.hk); if (!h) return; h.ico = b.dataset.ico; await Life.save(); });
/* long-press today's pill logs a Mini (smallest version) */

