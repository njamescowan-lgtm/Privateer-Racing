"use strict";
/* ============ Daily Alignment: Morning / Evening / Life ============
   One tap logs a Life item. Tap a done item again for its note, rating and Remove.
   Life habits and their notes stay in the private Life store; Water, Vitamins and Meditation stay in the race data. */
const DQ_STYLE = window.DQ_STYLE || "tabs";
const LICO = {
  water:'<path d="M12 3c3.5 4.4 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 2.5-6.6 6-11z"/>',
  vit:'<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-40 12 12)"/><path d="M9.3 9.3l5.4 5.4" transform="rotate(5 12 12)"/>',
  med:'<path d="M12 19c-4.5 0-7.5-2.3-8.5-5.5 3.5 0 6.5 1.5 8.5 5.5zM12 19c4.5 0 7.5-2.3 8.5-5.5-3.5 0-6.5 1.5-8.5 5.5zM12 19c-2.2-2.2-3.2-4.5-3.2-7.2 0-2.3 1.2-4.6 3.2-6.8 2 2.2 3.2 4.5 3.2 6.8 0 2.7-1 5-3.2 7.2z"/>',
  heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  coin:'<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.6-.8-1.5-1.2-2.6-1.2-1.6 0-2.6.8-2.6 2s1 1.6 2.7 2c1.7.4 2.8.9 2.8 2.1s-1.1 2-2.8 2c-1.2 0-2.2-.5-2.8-1.3M12 6.5V8M12 16v1.5"/>',
  chili:'<path d="M14.5 5.5c-.3-1.6.6-3 2-3.5"/><path d="M12.6 6.8c2.2-1.5 5.3-.6 6 2 .8 3-1.6 6.6-5.6 9.4-3.4 2.4-7.7 3.6-9.6 2.6-.9-.5-.5-1.4.4-1.9 3-1.6 5.3-3.6 6.5-6.4.8-1.9 1-4.3 2.3-5.7z"/>',
  book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  walk:'<circle cx="13" cy="4" r="2"/><path d="M10 21l2-6 3 3v3M9 12l2-4 4 2 2 3M11 8l-3 2-1 3"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  flag:'<path d="M5 21V3.5M5 4h12l-2.5 4.5L17 13H5"/>'
};
const lico = (k, px) => `<svg viewBox="0 0 24 24" width="${px||26}" height="${px||26}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LICO[k]||LICO.flag}</svg>`;
const habIco = h => h.ico || (h.rate ? "chili" : "flag");
const SUNI = { am:'<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 6V3.5M5.2 10.2 3.6 8.6M18.8 10.2l1.6-1.6"/>', pm:'<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 3.5V10M9.5 7.5 12 10l2.5-2.5"/>', life:LICO.flag };
let dqOpenK = null, dqPane = null;

/* items in the Life section: Water, Vitamins, Meditation, then the private habits */
function dqItems(ds){
  const d = dailyFor(ds) || {}, st = overlay._daily || {}, ml = (st.water ?? d.water) || 0, goal = waterGoal(ds);
  const meds = (Store.mind||[]).filter(m => m.date===ds && isMed(m));
  const L = v => String(Math.round(v/10)/100);
  return [
    {k:"water", t:"Water", ico:"water", done: ml >= goal, frac: ml/goal, sub:`${L(ml)} / ${L(goal)} L`},
    {k:"vit", t:"Vitamins", ico:"vit", done: !!(st.vit ?? d.vit)},
    {k:"med", t:"Meditation", ico:"med", done: meds.length > 0, sub: meds.length ? `${meds.reduce((a,m)=>a+(Number(m.min)||0),0)} min` : ""},
    ...Life.habits.map(h => ({k:h.k, t:h.t, ico:habIco(h), done: lifeDone(ds, h.k), mini: lifeMini(ds, h.k), rate: !!h.rate, r: lifeRate(ds, h.k), note: lifeHNote(ds, h.k), life:1}))
  ];
}
const chilis = (n, px) => `<span class="dqchis" aria-label="${n} of 5">${[1,2,3,4,5].map(i => `<i class="${i<=n?"on":""}">${lico("chili", px||14)}</i>`).join("")}</span>`;
function dqDrawer(ds, it){
  return `<div class="dqdrawer" data-k="${esc(it.k)}"><div class="row between g8"><b>${esc(it.t)}</b><button type="button" class="linkbtn small" data-dqx="remove" data-d="${esc(ds)}" data-k="${esc(it.k)}">Remove</button></div>
    ${it.rate ? `<div class="dqrate">${[1,2,3,4,5].map(n => `<button type="button" data-dqx="rate" data-d="${esc(ds)}" data-k="${esc(it.k)}" data-r="${n}" aria-label="${n}" aria-pressed="${it.r===n}" class="${it.r && n<=it.r ? "on" : ""}">${lico("chili", 24)}</button>`).join("")}</div>` : ""}
    <div class="field" style="margin:0"><input class="dqlnote" data-d="${esc(ds)}" data-k="${esc(it.k)}" maxlength="80" value="${esc(it.note||"")}" placeholder="Note" aria-label="Note: ${esc(it.t)}"></div></div>`;
}
function dqTile(ds, it){
  const open = dqOpenK===it.k && it.done && it.life, water = it.k==="water";
  const seal = it.done ? `<span class="wax" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${SKULL_P}"/></svg></span>` : "";
  const extra = water ? stripeGauge(it.frac) : it.rate && it.r ? chilis(it.r, 12) : it.mini ? `<small>Mini</small>` : it.sub ? `<small>${esc(it.sub)}</small>` : it.note ? `<small class="dqn">${esc(it.note)}</small>` : "";
  if (DQ_STYLE==="rows") return `<button type="button" class="dqrow${it.done?" on":""}${open?" open":""}" data-dqx="tap" data-d="${esc(ds)}" data-k="${esc(it.k)}" aria-pressed="${it.done}"><span class="ico">${lico(it.ico, 22)}</span><span class="grow mw0"><b>${esc(it.t)}</b>${water ? `<small>${esc(it.sub)}</small>${stripeGauge(it.frac)}` : it.rate && it.r ? chilis(it.r, 13) : it.note ? `<small class="dqn">${esc(it.note)}</small>` : it.mini ? "<small>Mini</small>" : it.sub ? `<small>${esc(it.sub)}</small>` : ""}</span>${water ? `<span class="btn sm primary">+250 ml</span>` : `<span class="dqseal${it.done?" on":""}">${it.done ? `<svg viewBox="0 0 24 24"><path d="${SKULL_P}"/></svg>` : ""}</span>`}</button>`;
  if (DQ_STYLE==="board") return `<button type="button" class="dqtile flagt${it.done?" on":""}${open?" open":""}" data-dqx="tap" data-d="${esc(ds)}" data-k="${esc(it.k)}" aria-pressed="${it.done}">${water ? "" : flagPole(it.done ? 1 : 0, true)}<span class="ti">${lico(it.ico, 28)}</span><b>${esc(it.t)}</b>${water ? `<small>${esc(it.sub)}</small>${stripeGauge(it.frac)}` : extra}</button>`;
  return `<button type="button" class="dqtile${it.done?" on":""}${open?" open":""}" data-dqx="tap" data-d="${esc(ds)}" data-k="${esc(it.k)}" aria-pressed="${it.done}">${water ? "" : seal}<span class="ti">${lico(it.ico, 28)}</span><b>${esc(it.t)}</b>${water ? `<small>${esc(it.sub)}</small>${stripeGauge(it.frac)}` : extra}</button>`;
}
dqLifeHtml = function(ds){
  const its = dqItems(ds), n = its.filter(x => x.done).length, open = its.find(x => x.k===dqOpenK && x.done && x.life);
  const head = `<div class="dqsec"><span class="dqsi">${lico("flag", 18)}</span><span class="label">Life</span><span class="dqcount num">${n}/${its.length}</span></div>`;
  const body = DQ_STYLE==="rows" ? `<div class="dqrows">${its.map(it => dqTile(ds, it) + (open && open.k===it.k ? dqDrawer(ds, it) : "")).join("")}</div>`
    : `<div class="dqgrid">${its.map(it => dqTile(ds, it)).join("")}</div>${open ? dqDrawer(ds, open) : ""}`;
  return (DQ_STYLE==="tabs" ? "" : head) + body;
};
const dqRedraw = ds => { const box = $("#dq-life"); if (box) box.innerHTML = dqLifeHtml(ds); dqPaintTabs(); };

/* pane switch: Morning / Evening / Life, each with its own done mark */
function dqDone(ds){
  const st = overlay._daily || {}, its = dqItems(ds);
  return { am: !!(st.energy || st.sore || st.stress || st.mood || st.bed || st.wake), pm: !!st.moodPM || !!(($("#dq-g")||{}).value || lifeNote(ds).grateful), life: [its.filter(x=>x.done).length, its.length] };
}
function dqPaintTabs(){ const bar = overlay.querySelector(".dqtabs"); if (!bar) return; const ds = bar.dataset.d, d = dqDone(ds);
  bar.querySelector('[data-pane="am"]').classList.toggle("on", d.am); bar.querySelector('[data-pane="pm"]').classList.toggle("on", d.pm);
  bar.querySelector('[data-pane="life"] .num').textContent = `${d.life[0]}/${d.life[1]}`; bar.querySelector('[data-pane="life"]').classList.toggle("on", d.life[0]===d.life[1]); }
function dqShow(p){ dqPane = p; overlay.querySelectorAll("[data-dqp]").forEach(el => el.hidden = el.dataset.dqp!==p);
  overlay.querySelectorAll(".dqtabs [data-pane]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.pane===p))); const sh = overlay.querySelector(".sheet"); if (sh) sh.scrollTop = 0; }

{ const _oda = openDaily; openDaily = (ds, preset) => { const keep = overlay.querySelector(".dqsheet") && dqPane; _oda(ds, preset); ds = ds || todayKey(); dqOpenK = null;
    const sh = overlay.querySelector(".dqsheet"), eve = $("#dq-eve"), life = $("#dq-life"); if (!sh || !eve || !life) return;
    if (DQ_STYLE==="split") life.remove();
    sh.classList.add("dq2", "dq-"+DQ_STYLE);
    const inner = sh.querySelector(".in"), head = inner.querySelector(".dqhead");
    if (DQ_STYLE!=="split"){ life.classList.remove("stack", "g8"); life.removeAttribute("style"); eve.after(life); }
    const lbl = eve.querySelector(":scope > .label"); if (lbl) lbl.remove();
    const sec = (k, t) => `<div class="dqsec"><span class="dqsi">${`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SUNI[k]}</svg>`}</span><span class="label">${t}</span></div>`;
    // morning: everything between the plate and the evening block
    const am = document.createElement("div"); am.className = "dqpane"; am.dataset.dqp = "am";
    let n = head.nextElementSibling; const mov = []; while (n && n!==eve){ mov.push(n); n = n.nextElementSibling; } mov.forEach(x => am.append(x));
    eve.before(am); eve.classList.add("dqpane"); eve.dataset.dqp = "pm"; life.classList.add("dqpane"); life.dataset.dqp = "life";
    if (DQ_STYLE==="tabs"){
      const bar = document.createElement("div"); bar.className = "dqtabs"; bar.dataset.d = ds; bar.setAttribute("role", "tablist");
      bar.innerHTML = [["am","Morning"],["pm","Evening"],["life","Life"]].map(([k,t]) => `<button type="button" role="tab" data-pane="${k}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SUNI[k]}</svg><span>${t}</span>${k==="life"?`<em class="num"></em>`:`<i class="dot"></i>`}</button>`).join("");
      head.after(bar); dqPaintTabs();
      dqShow(keep || (ds===todayKey() && new Date().getHours() >= 17 ? "pm" : "am"));
    } else { am.insertAdjacentHTML("afterbegin", sec("am", "Morning")); eve.insertAdjacentHTML("afterbegin", sec("pm", "Evening")); dqPane = null; }
  }; }
openEvening = ds => { openDaily(ds); if (DQ_STYLE==="tabs") dqShow("pm"); else { const e = $("#dq-eve"); if (e) e.scrollIntoView({block:"start"}); } };

document.addEventListener("click", async e => {
  const tb = e.target.closest && e.target.closest(".dqtabs [data-pane]"); if (tb){ dqShow(tb.dataset.pane); return; }
  const b = e.target.closest && e.target.closest("[data-dqx]"); if (!b) return; const ds = b.dataset.d, k = b.dataset.k, w = b.dataset.dqx; if (!ds || ds > todayKey()) return;
  const st = overlay._daily || {}, putDaily = patch => { const cur = dailyFor(ds) || {}; Object.assign(st, patch); return Store.put("daily", Object.assign({}, cur, patch, {id: cur.id || "d"+ds.replace(/-/g,""), date:ds, savedAt: cur.savedAt || Date.now()})); };
  if (w==="tap" && k==="water"){ const before = (st.water ?? (dailyFor(ds)||{}).water) || 0; await putDaily({water: before + 250}); dqRedraw(ds);
    toast(`${+((before+250)/1000).toFixed(2)} L`, {undo: async () => { await putDaily({water: before}); dqRedraw(ds); }}); return; }
  if (w==="tap" && k==="vit"){ await putDaily({vit: !(st.vit ?? (dailyFor(ds)||{}).vit)}); dqRedraw(ds); return; }
  if (w==="tap" && k==="med"){ const meds = (Store.mind||[]).filter(m => m.date===ds && isMed(m));
    if (meds.length) await Store.del("mind", meds[meds.length-1].id, {msg:"Meditation removed"}); else await Store.put("mind", {date:ds, type:"med", min:10, note:"", savedAt:Date.now()}); dqRedraw(ds); return; }
  const h = lifeHabit(k); if (!h) return;
  if (w==="tap"){ if (lifeDone(ds, k)){ dqOpenK = dqOpenK===k ? null : k; dqRedraw(ds); return; }
    Life.days[ds] = Object.assign({}, Life.days[ds], {[k]: 1}); dqOpenK = h.rate ? k : null; await Life.save(); dqRedraw(ds); return; }
  if (w==="rate"){ const v = Number(b.dataset.r); if (!(v>=1 && v<=5)) return; const o = Object.assign({}, Life.rates[ds]); if (o[k]===v) delete o[k]; else o[k] = v;
    if (Object.keys(o).length) Life.rates[ds] = o; else delete Life.rates[ds]; await Life.save(); dqRedraw(ds); return; }
  if (w==="remove"){ const o = Object.assign({}, Life.days[ds]); delete o[k]; if (Object.keys(o).length) Life.days[ds] = o; else delete Life.days[ds];
    [Life.rates, Life.hnotes].forEach(m => { if (m[ds]){ delete m[ds][k]; if (!Object.keys(m[ds]).length) delete m[ds]; } }); dqOpenK = null; await Life.save(); dqRedraw(ds); }
});
document.addEventListener("click", e => { if (e.target.closest && e.target.closest(".dqsheet [data-v],.dqsheet [data-dqt]")) setTimeout(dqPaintTabs, 50); });
document.addEventListener("input", e => { if (e.target && e.target.id==="dq-g") dqPaintTabs(); });
