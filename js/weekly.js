"use strict";
/* ============ Weekly Alignment: log habits for any day this week, watch the flags rise ============
   Daily Alignment keeps the scales; habits live here. Life habits stay in the private Life store. */
const WK_STYLE = window.WK_STYLE || "rows";
let wkOff = 0, wkDay = null;
function wkItems(){
  return [
    {k:"water", t:"Water", ico:"water", tg: habTarget("water"), on: ds => habDone(dailyFor(ds), "water"), frac: ds => Math.min(1, ((dailyFor(ds)||{}).water||0) / waterGoal(ds))},
    {k:"vit", t:"Vitamins", ico:"vit", tg: habTarget("vit"), on: ds => habDone(dailyFor(ds), "vit")},
    {k:"lights", t:"Lights Out", ico:"moon", tg: habTarget("lights"), on: lightsOut, auto:1},
    {k:"med", t:"Meditation", ico:"med", tg: mindGoal(), on: ds => (Store.mind||[]).some(m => m.date===ds && isMed(m)), mini: medMini},
    ...Life.habits.map(h => ({k:h.k, t:h.t, ico:habIco(h), tg:h.tg, rate:!!h.rate, life:1, on: ds => lifeDone(ds, h.k), mini: ds => lifeMini(ds, h.k)}))
  ];
}
LICO.moon = '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>';
function wkHtml(){
  const days = monWeek(wkOff), today = todayKey(), its = wkItems(); its.forEach(it => { it.n = days.filter(ds => ds<=today && it.on(ds)).length; it.full = it.n >= it.tg; });
  const raised = its.filter(x => x.full).length, sel = wkDay && days.includes(wkDay) ? wkDay : (days.includes(today) ? today : days[6]);
  const arrow = (d, dis, lbl, path) => `<button type="button" class="iconbtn" data-wkx="wk" data-v="${d}" aria-label="${lbl}" ${dis?"disabled":""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></button>`;
  const d0 = parseYmd(days[0]), d6 = parseYmd(days[6]);
  let h = `<div class="dqhead wkhead"><div class="dqtop"><div class="dqttl"><span class="dqslash" aria-hidden="true"><i></i><i></i><i></i><i></i></span><h2>Weekly Alignment</h2></div>${closeBtn}</div>
    <div class="dqplate"><div class="dqpl"><span class="dqdd num">${String(d0.getDate()).padStart(2,"0")}</span><span class="dqmm"><span>${MON[d0.getMonth()]}</span><span>${d0.getMonth()===d6.getMonth()?`To ${d6.getDate()}`:`To ${MON[d6.getMonth()]} ${d6.getDate()}`}</span></span></div><div class="dqnav">${arrow(-1, wkOff<=-52, "Previous week", "M15 6l-6 6 6 6")}${arrow(1, wkOff>=0, "Next week", "M9 6l6 6-6 6")}</div></div>
    <div class="wkfleet" aria-label="${raised} of ${its.length} flags raised">${its.map(it => flagPole(it.n/it.tg, true)).join("")}<span class="wkcount num">${raised}<small>/${its.length}</small></span></div></div>`;
  if (WK_STYLE==="rows"){
    h += `<div class="wkrows"><div class="wkdays">${days.map(ds => `<span class="${ds===today?"now":""}">${"MTWTFSS"[(parseYmd(ds).getDay()+6)%7]}</span>`).join("")}<span></span></div>`;
    h += its.map(it => `<div class="wkrow${it.full?" full":""}"><span class="wkname"><span class="ico">${lico(it.ico, 18)}</span><b>${esc(it.t)}</b></span><span class="wkn num"><b>${it.n}</b>/${it.tg}</span>
      <span class="wkpills">${days.map(ds => { const on = it.on(ds), mini = it.mini && it.mini(ds), fut = ds > today, f = it.frac ? it.frac(ds) : 0;
        return `<button type="button" class="wkp${on?" on":""}${mini?" mini":""}${ds===today?" now":""}${fut?" fut":""}" ${fut||it.auto?"disabled":""} data-wkx="tap" data-d="${ds}" data-k="${esc(it.k)}" aria-pressed="${on}" aria-label="${esc(it.t)} ${esc(fmtDow(parseYmd(ds)))}"${!on && f>0 ? ` style="--wf:${Math.round(f*100)}%"` : ""}></button>`; }).join("")}</span></div>`).join("") + `</div>`;
  } else {
    h += `<div class="wkstrip">${days.map(ds => { const n = its.filter(it => it.on(ds)).length, fut = ds > today, d = parseYmd(ds);
      return `<button type="button" class="wks${ds===sel?" sel":""}${ds===today?" now":""}" data-wkx="day" data-d="${ds}" ${fut?"disabled":""}><small>${"MTWTFSS"[(d.getDay()+6)%7]}</small><b class="num">${d.getDate()}</b><i style="--f:${fut?0:n/its.length}"></i></button>`; }).join("")}</div>`;
    h += `<div class="dqgrid">${its.map(it => { const on = it.on(sel), mini = it.mini && it.mini(sel), water = it.k==="water", ml = ((dailyFor(sel)||{}).water||0);
      return `<button type="button" class="dqtile wkt${on?" on":""}${it.full?" full":""}" data-wkx="tap" data-d="${sel}" data-k="${esc(it.k)}" aria-pressed="${on}" ${it.auto?"disabled":""}>${flagPole(it.n/it.tg, true)}<span class="ti">${lico(it.ico, 28)}</span><b>${esc(it.t)}</b><small>${water ? `${String(Math.round(ml/10)/100)} L · ` : ""}${it.n}/${it.tg}${mini?" · Mini":""}</small></button>`; }).join("")}</div>`;
  }
  return h;
}
function openWeekly(off){ if (off!=null) wkOff = off; openSheet(`<div id="wkbox">${wkHtml()}</div>`); overlay.querySelector(".sheet").classList.add("dqsheet", "wksheet"); }
const wkDraw = () => { const b = $("#wkbox"); if (b) b.innerHTML = wkHtml(); };
document.addEventListener("click", async e => {
  const b = e.target.closest && e.target.closest("[data-wkx]"); if (!b || b.disabled) return; const w = b.dataset.wkx, ds = b.dataset.d, k = b.dataset.k;
  if (w==="wk"){ wkOff = Math.max(-52, Math.min(0, wkOff + Number(b.dataset.v))); wkDay = null; wkDraw(); return; }
  if (w==="day"){ wkDay = ds; wkDraw(); return; }
  if (!ds || ds > todayKey()) return;
  const cur = dailyFor(ds) || {}, put = patch => Store.put("daily", Object.assign({}, cur, patch, {id: cur.id || "d"+ds.replace(/-/g,""), date:ds, savedAt: cur.savedAt || Date.now()}));
  if (k==="water"){ if (ds===todayKey() && !habDone(cur, "water")){ const before = cur.water||0; await put({water: before+250}); wkDraw(); toast(`${+((before+250)/1000).toFixed(2)} L`, {undo: async () => { await Store.put("daily", Object.assign({}, dailyFor(ds), {water: before})); wkDraw(); }}); return; }
    if (habDone(cur, "water")){ const o = {water: cur.waterPrev || 0}; await put(o); } else await put({waterPrev: cur.water||0, water: waterGoal(ds)}); wkDraw(); return; }
  if (k==="vit"){ await put({vit: !cur.vit}); wkDraw(); return; }
  if (k==="med"){ const meds = (Store.mind||[]).filter(m => m.date===ds && isMed(m));
    if (meds.length) await Store.del("mind", meds[meds.length-1].id, {msg:"Meditation removed"}); else await Store.put("mind", {date:ds, type:"med", min:10, note:"", savedAt:Date.now()}); wkDraw(); return; }
  const h = lifeHabit(k); if (!h) return;
  if (lifeDone(ds, k)){ openLifeEntry(ds, k); return; }
  Life.days[ds] = Object.assign({}, Life.days[ds], {[k]: 1}); await Life.save(); if (h.rate) openLifeRate(ds, k); else wkDraw();
});
