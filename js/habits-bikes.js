"use strict";
/* ============ From Second Brain: daily habits, bed and wake times, evening one-liner, weekly charts ============ */
const HABITS = [
  {k:"vit", t:"Vitamins", s:"Vitamins", def:5},
  {k:"water", t:"Water", s:"Water", def:6}];
const RIDE_DEF = 1;
document.head.insertAdjacentHTML("beforeend", `<style>.habtile{flex:1 1 30%;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 12px;border:1.5px solid var(--line);border-radius:14px;background:var(--surface);color:var(--ink);text-align:left;font:inherit;font-size:15px;line-height:1.2}.habtile span{font-size:13px;color:var(--muted)}.habtile[aria-pressed="true"]{border-color:var(--s4);background:color-mix(in srgb,var(--s4) 16%,var(--surface))}.habtile.mini{background:linear-gradient(to top,color-mix(in srgb,var(--s4) 16%,var(--surface)) 50%,var(--surface) 50%)}.habtile .habnote{font-size:12px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.habtile .habwhen{font-size:11px;color:var(--muted);font-family:var(--display);text-transform:uppercase;letter-spacing:.04em}.lifename{font:inherit;font-weight:700;font-size:15px;color:var(--ink);background:transparent;border:0;border-bottom:1px dashed var(--line);padding:2px 0;width:6.5em;max-width:50%}.lifewhen{display:block;margin-top:4px;width:100%;max-width:180px;font:inherit;font-size:13px;padding:4px 8px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink)}</style>`);
const habTarget = k => { const h = HABITS.find(x=>x.k===k); const v = (Store.settings.habitTargets||{})[k]; return v!=null ? v : (h ? h.def : k==="ride" ? RIDE_DEF : k==="str" ? lettersOf(current()).length : k==="wake" ? 5 : 0); };
const sleepTargets = () => Object.assign({up:"06:30", bed:"23:30"}, Store.settings.sleepTargets||{});
const hm2m = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t||""); return m ? Number(m[1])*60+Number(m[2]) : null; };
const m2hm = m => `${String(Math.floor(m/60)%24).padStart(2,"0")}:${String(m%60).padStart(2,"0")}`;
const clock12 = t => { const m = hm2m(t); if (m==null) return ""; const h = Math.floor(m/60), mm = m%60; return `${((h+11)%12)+1}:${String(mm).padStart(2,"0")} ${h<12?"am":"pm"}`; };
function sleepHours(d){ if (!d) return null; const b = hm2m(d.bed), w = hm2m(d.wake); if (b==null || w==null) return null; let x = w - b; if (x <= 0) x += 1440; return x > 16*60 ? null : Math.round(x/6)/10; }
const monWeek = (off) => { const t = new Date(); const d0 = new Date(t.getFullYear(), t.getMonth(), t.getDate()); const mon = addDays(d0, -((d0.getDay()+6)%7) + 7*(off||0)); return Array.from({length:7}, (_,i)=>ymd(addDays(mon,i))); };
const habDone = (d, k) => k==="water" ? !!(d && d.water >= waterGoal(d.date)) : !!(d && d[k]);
/* water: base on training days plus about 500 ml per hour of training (commutes excluded); rest-day target when nothing is planned or logged */
const isTrainSess = s => !(s.w==="X" && s.act==="commute");
function isRestDay(ds){
  if (Store.sessions.some(s => s.date===ds && isTrainSess(s))) return false;
  const d = parseYmd(ds);
  if (plannedFor(d).some(it => !it.opt && !doneElsewhere(it, ds))) return false;
  return !extraPlans(ds).some(x => x.act!=="commute");
}
function waterGoal(ds){
  if (isRestDay(ds)) return Number(Store.settings.waterRest) || 2500;
  const base = Number(Store.settings.waterGoal) || 3000; const hrs = Store.sessions.filter(s => s.date===ds && isTrainSess(s)).reduce((a,s)=>a+(s.dur||0),0)/3600; return base + Math.round(hrs*2)*250; }
// Wake Up: counts when the check-in wake time is at or before the Wake Time target
function wakeUp(ds){ const d = dailyFor(ds), w = hm2m(d && d.wake); return w!=null && w <= hm2m(sleepTargets().up); }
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
      <div class="row g8"><button type="button" class="btn primary f1" data-tp="done">Done</button><button type="button" class="btn ghost" data-tp="cancel">Cancel</button><button type="button" class="btn ghost" data-tp="clear">Clear</button></div></div>`;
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
function dqSleepTimes(ds, preset){
    ds = ds || todayKey(); const st = overlay._daily || {}; const days = monWeek(0);
    const sl = $("#dq-sleep"); if (!sl) return;
    const last = (Store.daily||[]).filter(x=>x.bed||x.wake).sort((a,b)=>b.date.localeCompare(a.date))[0] || {};
    const tg = sleepTargets();
    const timesHtml = () => { const hrs = sleepHours(st); return `<div class="row g8"><button type="button" class="btn ghost f1" data-sbt="bed">${st.bed?`Bed ${esc(clock12(st.bed))}`:"Bedtime"}</button><button type="button" class="btn ghost f1" data-sbt="wake">${st.wake?`Up ${esc(clock12(st.wake))}`:"Wake-up"}</button></div><div class="small muted">${hrs!=null?`<b>${hrs} h</b> asleep. `:""}</div>`; };
    sl.closest(".field").insertAdjacentHTML("beforebegin", `<div class="field"><label>Sleep: bedtime and wake-up</label><div id="sb-times" class="stack g6">${timesHtml()}</div></div>`);
    sl.closest(".field").style.display = "none"; // hours come from the times, not a second input
    const syncSleep = () => { const hrs = sleepHours(st); st.sleepH = hrs; $("#sb-times").innerHTML = timesHtml(); };
    $("#sb-times").addEventListener("click", e => { const b = e.target.closest("[data-sbt]"); if (!b) return; const k = b.dataset.sbt;
      timePop(k==="bed" ? "Bedtime last night" : "Woke up at", st[k] || last[k] || (k==="bed" ? tg.bed : tg.up), v => { st[k] = v; syncSleep(); }); });
  }


/* ----- weekly picture: habit grid, sleep chart, mood strips (Log → Progress) ----- */
/* habit rows with built-in names and hidden habits applied */
function habitRows(kind){ return hpHabitRows(habitRowsBase(kind)); }
function habitRowsBase(kind){
  if (kind==="life") return [{t:"Wake Up", on: wakeUp, tg: habTarget("wake")}].concat(HABITS.map(h => ({t:h.s, k:h.k, on: ds => habDone(dailyFor(ds), h.k), tg: habTarget(h.k)})))
    .concat([{t:"Meditation", on: ds => (Store.mind||[]).some(m=>m.date===ds && isMed(m)), mini: ds => medMini(ds), tg: mindGoal()}],
            Life.habits.map(h => ({t:h.t, k:h.k, act:"lifeday", avoid:!!h.avoid, on: ds => lifeDone(ds, h.k), mini: ds => lifeMini(ds, h.k), tg: h.tg})));
  return [{t:"Strength", on: ds => strDay(ds), tg: habTarget("str")},
          {t:"Ride", on: ds => Store.sessions.some(s=>s.date===ds && (s.w==="S" || (s.w==="X" && RIDE_TYPES.includes(s.act)))), tg: habTarget("ride")}];
}
// a done day is a solid square; a Mini day is the same colour, half filled with an outline
function cellBg(on, mini, col){ if (!on) return "background:var(--surface2)"; if (!mini) return `background:${col}`; return `background:linear-gradient(to top, ${col} 50%, var(--surface2) 50%);box-shadow:inset 0 0 0 1.5px ${col}`; }
function habitGrid(days, kind){
  const rows = habitRows(kind); rows.forEach(r => r.done = days.map(r.on));
  const onTrack = rows.filter(r => r.done.filter(Boolean).length >= r.tg).length;
  const logged = days.filter(ds => dailyFor(ds)).length;
  return `<div class="stack g6"><div class="row between small"><span class="label">${kind==="life"?"Habits":"Training"}</span><span class="muted">${onTrack} of ${rows.length} on track${kind==="life"?"":` · ${logged} day${logged===1?"":"s"} logged`}</span></div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr) repeat(7,22px) 56px;gap:4px;align-items:center;font-size:13px">
      <span></span>${days.map(ds=>`<span class="muted tc">${"MTWTFSS"[(parseYmd(ds).getDay()+6)%7]}</span>`).join("")}<span></span>
      ${rows.map(r => { const n = r.done.filter(Boolean).length; return `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.t)}</span>${r.done.map((x,i)=>{ const st = `display:block;width:22px;height:22px;border-radius:5px;${cellBg(x, x && r.mini && r.mini(days[i]), goalCell(n>=r.tg))}`; return r.k && days[i] <= todayKey() ? `<button type="button" class="habcell" data-act="${r.act||"habday"}" data-k="${r.k}" data-d="${days[i]}" aria-pressed="${x}" aria-label="${esc(r.t)} ${esc(fmtDow(parseYmd(days[i])))}" style="${st};border:0;padding:0"></button>` : `<i style="${st}"></i>`; }).join("")}${goalTag(n, r.tg)}`; }).join("")}
    </div>
</div>`;
}
function sleepCol(n){ // both on time = green, one of the two = gold, neither = plain
  const tg = sleepTargets(), rel = m => m < 12*60 ? m + 1440 : m;
  const bed = rel(n.b) <= rel(hm2m(tg.bed)), up = n.w <= hm2m(tg.up);
  return bed && up ? "var(--g2)" : bed || up ? "var(--s4)" : "var(--rest)";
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
  [tg.bed, tg.up].forEach(t => { const yy = y(hm2m(t)); svg += `<line x1="${padL}" x2="${W-6}" y1="${yy}" y2="${yy}" stroke="var(--muted)" stroke-dasharray="4 3" stroke-width="1.2"/>`; });
  nights.forEach((n,i) => { const x = padL + i*cw + cw*0.2, bw = cw*0.6;
    svg += `<text x="${padL+i*cw+cw/2}" y="${H-4}" text-anchor="middle" font-size="10" fill="var(--muted)">${"MTWTFSS"[(parseYmd(days[i]).getDay()+6)%7]}</text>`;
    if (!n) return; const y1 = y(n.b), y2 = y(n.w);
    svg += `<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2,y2-y1).toFixed(1)}" rx="4" fill="${sleepCol(n)}"><title>${esc(fmtDow(parseYmd(n.ds)))}: ${n.hrs} h</title></rect><text x="${(x+bw/2).toFixed(1)}" y="${(y1-4).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--ink)">${n.hrs}</text>`; });
  days.forEach((ds,i) => { if (ds <= todayKey()) svg += `<rect class="daytap" data-act="daily" data-d="${ds}" x="${(padL+i*cw).toFixed(1)}" y="0" width="${cw.toFixed(1)}" height="${H}" fill="transparent"><title>${esc(fmtDow(parseYmd(ds)))}${nights[i]?`: ${nights[i].hrs} h`:""}</title></rect>`; });
  return `<div class="stack g6"><div class="row between small"><span class="label">Sleep</span><span class="muted">${avg?`${avg} h average · `:""}${got.length} night${got.length===1?"":"s"} logged</span></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bedtime to wake-up each night this week" style="width:100%;height:auto">${svg}</svg></div>`;
}
TEAM.clicks.push(async (a, t) => {
  if (a==="evening"){ openEvening(); return true; }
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
function acBikeChips(o){ const sel = $("#ac-bike"); const box = $("#ac-ride"); if (!box || $("#ac-bikechips")) return;
    const ex = o && o.editId ? Store.sessions.find(x=>x.id===o.editId) : null;
    const cur = ex ? (ex.bike||null) : defaultBike("ride");
    if (sel){ sel.value = cur || ""; sel.closest(".field").style.display = "none"; }
    const old = box.firstElementChild && !box.firstElementChild.classList.contains("field") && /Garage/.test(box.firstElementChild.textContent) ? box.firstElementChild : null; if (old) old.remove();
    box.insertAdjacentHTML("afterbegin", `<div class="field"><label>Bike</label>${bikeChips("ac-bikechips", cur)}</div>`);
    bindBikeChips("ac-bikechips", v => { if (sel) sel.value = v || ""; });
  }
/* commute and power-test sheet: same chips, default to the last commute bike */
function commuteBikeChips(o){ const f = $("#comform"); if (!f) return;
    const ex = o && o.editId ? Store.sessions.find(x=>x.id===o.editId) : null;
    overlay._cbike = ex ? (ex.bike||null) : defaultBike("commute");
    const anchor = $("#cm-assist").closest(".field");
    anchor.insertAdjacentHTML("beforebegin", `<div class="field"><label>Bike</label>${bikeChips("cm-bike", overlay._cbike)}</div>`);
    bindBikeChips("cm-bike", v => { overlay._cbike = v; });
  }

/* mechanic cards work on one bike at a time */
let mechBikeId = null;
function mechBike(){ const bs = liveBikes(); return bs.find(b=>b.id===mechBikeId) || mainBike(); }
function mechBikeRow(){ const bs = liveBikes(); if (bs.length < 2) return ""; const cur = mechBike(); return `<div class="daychips">${bs.map(b=>`<button type="button" data-act="mechbike" data-id="${esc(b.id)}" aria-pressed="${cur && cur.id===b.id}">${esc(b.name)}</button>`).join("")}</div>`; }

/* bike sheet: photo, type list, per-bike tyres and setups */
function bikeSheetExtras(id){
    const b = overlay._bike; const form = $("#bikeform"); if (!form || !b) return;
    const ts = $("#bk-type"); if (ts){ ts.innerHTML = BIKE_TYPES.map(t=>`<option ${b.type===t?"selected":""}>${t}</option>`).join(""); }
    form.insertAdjacentHTML("afterbegin", `<div class="stack g8"><img id="bk-img" alt="${esc(b.name||"Bike")}" style="width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:16px;background:var(--surface2)" ${b.photo?"":"hidden"}><label class="btn sm ghost self-start" for="bk-ph">${b.photo?"Change photo":"+ Add photo"}</label><input id="bk-ph" type="file" accept="image/*" hidden></div>`);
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
      const html = `<div class="card stack p12"><span class="label">Tires on this bike</span>${tyres.length?tyres.map(t=>`<div class="row between small rule6"><span><b>${esc(t.pos==="F"?"Front":"Rear")}</b> ${esc(t.model||"")}${t.psi?` · ${esc(t.psi)} psi`:""}</span><span class="muted">${t.removed?`off ${esc(fmtD(parseYmd(t.removed)))}`:`${rideHours(b, t.fitted)} h`}</span></div>`).join(""):`<div class="small muted">None logged.</div>`}</div>
        <div class="card stack p12"><div class="row between"><span class="label">Saved setups</span><button type="button" class="btn sm ghost" data-act="sutest" data-id="${esc(b.id)}">Setup testing</button></div>${sets.length?sets.map(s=>`<div class="small rule6"><b>${esc(s.venue)} · ${esc(s.cond||"Any")}</b> <span class="muted">${esc(fmtD(parseYmd(s.date)))}</span><br>${esc(setupSummary(s.vals||{}))}</div>`).join(""):`<div class="small muted">None yet.</div>`}</div>`;
      if (svc) svc.closest(".card").insertAdjacentHTML("beforebegin", html); else form.querySelector('[type="submit"]').insertAdjacentHTML("beforebegin", html);
      if (!form.querySelector('[data-act="bikeretire"]')) form.querySelector('[type="submit"]').insertAdjacentHTML("afterend", `<button type="button" class="btn sm ghost" data-act="bikeretire" data-id="${esc(b.id)}">Retire this bike (keeps its history)</button>`);
    }
  }
// a new e-cargo or monstercross bike starts with its own service list
function withTypeServices(b, isNew){ if (b && isNew && (b.type==="E-cargo" || b.type==="MonsterCross")) b.services = (b.type==="E-cargo" ? ECARGO_SERVICES : MONSTERCROSS_SERVICES).map(s=>Object.assign({}, s, {last:null})); return b; }
/* garage cards show the photo */
async function hydrateBikePhotos(){ for (const im of document.querySelectorAll("img[data-bikeph]")){ if (im.src) continue; const u = await photoUrl(im.dataset.bikeph); if (u) im.src = u; } }
TEAM.clicks.push(async (a, t) => {
  if (a==="mechbike"){ mechBikeId = t.dataset.id; render(); return true; }
  if (a==="bikeretire"){ const b = Store.bikes.find(x=>x.id===t.dataset.id); if (b){ await Store.put("bikes", Object.assign({}, b, {retired:todayKey()})); closeOverlay(); toast(`${b.name} retired. Its rides and history stay in your log.`); } return true; }
  return false;
});



/* ============ 1-5 colour scales, 4-week tracker, ride confidence ============ */
const SCALE5 = ["var(--s1)","var(--s3)","var(--s4)","var(--g1)","var(--g2)"]; // Desert Run red, orange, gold, then sage and green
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
/* Every sheet head is a title card with the same corner stripes as the Today action card (replaces the small band). */
/* sheet heads: Clean Line by default (CSS), Race Plate (icon tile + big italic name) where data-plate names an icon */
function bandSheet(){ overlay.querySelectorAll(".sheethead[data-plate]:not([data-sh])").forEach(h => { h.dataset.sh = "1";
  const k = h.dataset.plate, tx = h.querySelector(":scope > div"), lab = tx && tx.querySelector(":scope > .label"), h2 = h.querySelector("h2"); if (!tx || !h2) return;
  const close = [...h.children].filter(e => e !== tx);
  const top = document.createElement("div"); top.className = "dqtop";
  const ttl = document.createElement("div"); ttl.className = "dqttl"; ttl.innerHTML = `<span class="dqslash" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`; if (lab){ lab.classList.add("shkick"); ttl.append(lab); }
  top.append(ttl, ...close);
  const plate = document.createElement("div"); plate.className = "shplate";
  plate.innerHTML = `<span class="shico">${typeof LICO !== "undefined" && LICO[k] ? lico(k, 38) : ico(k, 38)}</span>`;
  h2.removeAttribute("style"); h2.className = "shname" + (h2.textContent.trim().length > 14 ? " long" : ""); tx.classList.add("shtx"); plate.append(tx);
  h.prepend(top, plate); }); }
/* confidence belongs to a ride, not the day */
{ const i = TEAM.daily.findIndex(q => q.k==="conf"); if (i>=0) TEAM.daily.splice(i, 1); }
function dqTint(ds, preset){ overlay.querySelectorAll("[data-dq]").forEach(g => tintScale(g, g.dataset.dq)); bandSheet(); }
function checkinTint(wk){ overlay.querySelectorAll("[data-q]").forEach(g => tintScale(g, g.dataset.q)); bandSheet(); }
function acConfidence(o){ const box = $("#ac-ride"); if (!box || $("#ac-conf")) return;
    const ex = o && o.editId ? Store.sessions.find(x=>x.id===o.editId) : null; let conf = ex ? ex.conf||null : null;
    box.insertAdjacentHTML("beforeend", `<div class="field"><label>Confidence on the bike</label><div class="scale" id="ac-conf">${[1,2,3,4,5].map(n=>`<button type="button" data-v="${n}" aria-pressed="${conf===n}">${n}</button>`).join("")}</div><div class="scalelbl"><span>Low</span><span>High</span></div></div>`);
    tintScale($("#ac-conf"), "conf");
    $("#ac-conf").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; const v = Number(b.dataset.v); conf = conf===v ? null : v; $("#ac-conf").querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed", String(Number(x.dataset.v)===conf))); });
    $("#actform").addEventListener("submit", () => { overlay._rideConf = conf; }, true);
  }
// a quick-logged ride carries the confidence picked on the Log Activity sheet
function rideConfBefore(coll, obj){
    if (coll==="sessions" && overlay._rideConf !== undefined && obj && obj.w && obj.quick){ const c = overlay._rideConf; overlay._rideConf = undefined; const ride = RIDE_TYPES.includes(obj.act) || obj.w==="S"; obj = Object.assign({}, obj, {conf: ride ? c : null}); }
    return obj;
}
function withConfidence(s, h){ if (s.conf){ const row = `<span>Confidence</span><span>${esc(s.conf)} / 5</span>`; h = h.includes('<div class="kv">') ? h.replace('<div class="kv">', `<div class="kv">${row}`) : `<div class="kv">${row}</div>` + h; } return h; }

/* ----- generic day-range pictures (7 or 28 days) ----- */
const lastNDays = n => Array.from({length:n}, (_,i)=>ymd(addDays(new Date(), i-(n-1))));
const isSick = ds => !!(dailyFor(ds)||{}).sick; // a plain marker: changes no streak or target
const CHECKIN_ROWS = [["energy","Energy"],["sore","Soreness"],["stress","Stress"],["mood","Mood"]];
function dayHeader(days){
  if (days.length <= 7) return days.map(ds=>`<span class="muted tc">${"MTWTFSS"[(parseYmd(ds).getDay()+6)%7]}</span>`).join("");
  return days.map((ds,i)=>`<span class="muted" style="font-size:10px;white-space:nowrap;overflow:visible">${i%7===0?esc(fmtD(parseYmd(ds)).replace(/^\w+ /,"")):""}</span>`).join("");
}
function checkinStrips(days){
  const n = days.length, cell = n<=7 ? 22 : 12;
  const grid = `display:grid;grid-template-columns:72px repeat(${n},minmax(0,1fr));gap:${n<=7?4:2}px;align-items:center;font-size:13px`;
  const rows = CHECKIN_ROWS.map(([k,t]) => { const vals = days.map(ds => (dailyFor(ds)||{})[k]||null); const got = vals.filter(Boolean); const avg = got.length ? Math.round(got.reduce((a,b)=>a+b,0)/got.length) : null;
    return `<span style="white-space:nowrap;display:flex;align-items:center;gap:5px"><i title="Average" style="display:block;flex:none;width:8px;height:8px;border-radius:50%;background:${scaleCol(k, avg)}"></i>${esc(t)}</span>${vals.map((v,i)=>{ const st = `display:block;height:${cell}px;border-radius:${n<=7?5:3}px;background:${scaleCol(k, v)}`, ttl = `${esc(fmtDow(parseYmd(days[i])))}: ${v||"not logged"}`; return n<=7 && days[i] <= todayKey() ? `<button type="button" class="daytap" data-act="daily" data-d="${days[i]}" aria-label="${ttl}" style="${st};border:0;padding:0;width:100%"></button>` : `<i title="${ttl}" style="${st}"></i>`; }).join("")}`; }).join("");
  const sick = days.some(isSick) ? `<span style="white-space:nowrap;padding-left:13px">Sick</span>${days.map(ds => `<i title="${esc(fmtDow(parseYmd(ds)))}${isSick(ds) ? ": sick" : ""}" style="display:block;height:${cell}px;border-radius:${n<=7?5:3}px;background:${isSick(ds) ? "var(--s1)" : "var(--surface2)"}"></i>`).join("")}` : "";
  return `<div class="stack g6"><div class="row between small"><span class="label">Alignment</span></div><div style="${grid}"><span></span>${dayHeader(days)}${rows}${sick}</div></div>`;
}
// Goal reached: the row's squares turn green and the black flag goes up on the count
const FLAG_SVG = `<svg viewBox="0 0 12 14" width="10" height="12" aria-hidden="true"><path d="M1.5 1v12" stroke="currentColor" stroke-width="1.6"/><path d="M2.5 1.5h8l-2 3 2 3h-8z" fill="currentColor"/></svg>`;
const goalTag = (n, tg) => n >= tg ? `<span class="goalflag" title="Goal reached">${FLAG_SVG}${n}/${tg}</span>` : `<span class="num" style="text-align:right">${n}/${tg}</span>`;
const goalCell = met => met ? "var(--g2)" : "var(--s4)"; // done days gold; on a goal-met week they turn green inside the green band (.wkmet)
// avoid habits: clean days are green, a slip is red, the first days after it gold (slipGold)
function slipBg(){ return "background:var(--danger)"; }
const gridCell = (r, x, ds, col) => r.avoid && lifeSlip(ds, r.k) ? slipBg() : cellBg(x, x && r.mini && r.mini(ds), r.avoid ? goalCell(!slipGold(ds, r.k)) : col);
// avoid habits match Weekly: a week is met when every day so far since the start date is clean
const avoidClean = (r, ds7) => { const h = lifeHabit(r.k), live = h && h.since ? ds7.filter(ds => ds >= h.since && ds <= todayKey()) : []; return live.length > 0 && !live.some(ds => lifeSlip(ds, r.k)); };
function habitGridN(days, kind){
  const n = days.length, f = n/7, cell = n<=7 ? 22 : 12, wide = n > 7;
  const rows = habitRows(kind);
  rows.forEach(r => r.done = days.map(r.on));
  const T = r => Math.round(r.tg*f);
  const onTrack = rows.filter(r => r.done.filter(Boolean).length >= T(r)).length;
  // Mon-Sun weeks across the range: a week whose count reaches the weekly target gets a green band
  const mon = ds => { const d = parseYmd(ds); return ymd(addDays(d, -((d.getDay()+6)%7))); };
  const weeks = []; days.forEach((ds,i) => { const m = mon(ds); if (!weeks.length || weeks[weeks.length-1].m !== m) weeks.push({m, a:i, b:i}); else weeks[weeks.length-1].b = i; });
  const head = wide ? days.map((ds,i)=>`<span class="muted" style="grid-row:1;grid-column:${i+2};font-size:10px;white-space:nowrap;overflow:visible">${(parseYmd(ds).getDay()===1)?esc(fmtD(parseYmd(ds)).replace(/^\w+ /,"")):""}</span>`).join("") : dayHeader(days);
  return `<div class="stack g6"><div class="row between small"><span class="label">${kind==="life"?"Habits":"Training"}</span><span class="muted">${onTrack} of ${rows.length} on target</span></div>
    <div style="display:grid;grid-template-columns:72px repeat(${n},minmax(0,1fr)) 56px;gap:${n<=7?"4px":"6px 2px"};align-items:center;font-size:13px"><span${wide?' style="grid-row:1;grid-column:1"':""}></span>${head}<span${wide?` style="grid-row:1;grid-column:${n+2}"`:""}></span>
    ${rows.map((r,ri) => { const c = r.done.filter(Boolean).length, tg = T(r), R = ri+2;
      if (!wide) return `<span>${esc(r.t)}</span>${r.done.map((x,i)=>`<i style="display:block;height:${cell}px;border-radius:5px;${gridCell(r, x, days[i], goalCell(c>=tg || (r.avoid && avoidClean(r, days))))}"></i>`).join("")}${goalTag(c, tg)}`;
      const wk7 = w => Array.from({length:7}, (_,k) => ymd(addDays(parseYmd(w.m), k)));
      const met = weeks.map(w => r.avoid ? avoidClean(r, wk7(w)) : wk7(w).filter(r.on).length >= r.tg);
      const wkOf = i => weeks.findIndex(w => i >= w.a && i <= w.b);
      return `<span style="grid-row:${R};grid-column:1">${esc(r.t)}</span>${weeks.map((w,wi) => met[wi] ? `<span class="wkmet" style="grid-row:${R};grid-column:${w.a+2} / ${w.b+3}"></span>` : "").join("")}${r.done.map((x,i)=>`<i style="grid-row:${R};grid-column:${i+2};position:relative;display:block;height:${cell}px;border-radius:3px;${gridCell(r, x, days[i], goalCell(c>=tg || met[wkOf(i)]))}"></i>`).join("")}<span style="grid-row:${R};grid-column:${n+2};justify-self:end">${goalTag(c, tg)}</span>`; }).join("")}</div></div>`;
}
function sleepChartN(days){
  if (days.length <= 7) return sleepChart(days);
  const tg = sleepTargets(); const nights = days.map(ds => { const d = dailyFor(ds); const hrs = sleepHours(d); return hrs==null ? null : {ds, b:hm2m(d.bed), w:hm2m(d.wake), hrs}; });
  const rel = m => m < 12*60 ? m + 1440 : m; const got = nights.filter(Boolean);
  const avg = got.length ? (got.reduce((a,n)=>a+n.hrs,0)/got.length).toFixed(1) : null;
  if (!got.length) return `<div class="stack g6"><div class="row between small"><span class="label">Sleep</span><span class="muted">0 nights logged</span></div></div>`;
  const top = Math.floor(Math.min(rel(hm2m(tg.bed)), ...got.map(n=>rel(n.b)))/60)*60, bot = Math.ceil(Math.max(rel(7*60), ...got.map(n=>rel(n.w)))/60)*60;
  const W = 320, H = 150, padL = 38, padT = 8, padB = 6, iw = W-padL-4, ih = H-padT-padB, y = m => padT + (rel(m)-top)/(bot-top)*ih, cw = iw/days.length;
  let svg = "";
  for (let t=top; t<=bot; t+=120){ const yy = padT + (t-top)/(bot-top)*ih; svg += `<text x="${padL-6}" y="${yy+4}" text-anchor="end" font-size="10" fill="var(--muted)">${esc(clock12(m2hm(t%1440)).replace(":00",""))}</text><line x1="${padL}" x2="${W-4}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-width=".5"/>`; }
  [tg.bed, tg.up].forEach(t => { const yy = y(hm2m(t)); svg += `<line x1="${padL}" x2="${W-4}" y1="${yy}" y2="${yy}" stroke="var(--muted)" stroke-dasharray="4 3" stroke-width="1.2"/>`; });
  nights.forEach((n,i) => { if (!n) return; const x = padL + i*cw + cw*0.15; svg += `<rect x="${x.toFixed(1)}" y="${y(n.b).toFixed(1)}" width="${(cw*0.7).toFixed(1)}" height="${Math.max(2,y(n.w)-y(n.b)).toFixed(1)}" rx="2" fill="${sleepCol(n)}"><title>${esc(fmtDow(parseYmd(n.ds)))}: ${n.hrs} h</title></rect>`; });
  return `<div class="stack g6"><div class="row between small"><span class="label">Sleep</span><span class="muted">${avg} h average · ${got.length} of ${days.length} nights</span></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bedtime to wake-up, last 4 weeks" style="width:100%;height:auto">${svg}</svg></div>`;
}
function timeRowsN(days){
  const ss = Store.sessions.filter(s => s.date >= days[0] && s.date <= days[days.length-1]);
  const isCom = s => s.w==="X" && s.act==="commute", coms = ss.filter(isCom);
  const m = a => Math.round(a.reduce((t,s)=>t+(s.dur||0),0)/60);
  return `<div class="row between small"><b>Training Time</b><span class="muted">${hmText(m(ss.filter(s=>!isCom(s))))}</span></div>${commuteRow({com:coms.length, comMins:m(coms)})}`;
}
function visionRowN(days){
  const from = days[0], to = days[days.length-1], rides = Store.sessions.filter(s => s.date >= from && s.date <= to);
  const up = rides.filter(s => rideNotesOf(s).includes("eyesup")).length, wg = rides.filter(s => rideNotesOf(s).includes("wheel")).length, n = up + wg;
  const bar = n ? `<div style="display:flex;height:12px;border-radius:6px;overflow:hidden;background:var(--line)"><div style="width:${up/n*100}%;background:var(--good)"></div><div style="width:${wg/n*100}%;background:var(--s3)"></div></div>` : "";
  return `<div class="stack g6"><div class="row between small"><b>Vision</b><span class="muted">${up} Eyes Up · ${wg} Wheel Gazing</span></div>${bar}</div>`;
}



/* ============ Ride notes routing ============ */
const RN_ROUTE = {
  pump:    [["trainer", w => `Arm Pump${w}: forearm stretch after rides, grip work in your sessions, and ask the mechanic to check lever reach`]],
  cramp:   [["fuel", w => `Cramps${w}: on long days, drink 500 to 750 ml an hour with salt, and add a salty snack`], ["trainer", w => `Cramps${w}: check whether the legs were already tired from training load`]],
  legs:    [["trainer", w => `Tired Legs${w}: check sleep and training load before adding intensity this week`], ["fuel", w => `Tired Legs${w}: carbs and protein within an hour after long ride days`]],
  sketchy: [["psych", w => `Sketchy Moment${w}: replay it once calmly, then picture the clean version three times`]],
  hesitate:[["psych", w => `Hesitated${w}: pick a cue word for that feature and session it next ride`]],
  wheel:   [["scout", w => `Wheel Gazing${w}: vision drill first at your next skills session. Eyes on the exit, not the wheel`]],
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
        await Store.put("todos", {role, text: fn(w, s, bk), src, done:false, savedAt:Date.now()}); sent.add({mech:"mechanic", fuel:"nutritionist", psych:"sports psych", trainer:"trainer", scout:roleName("scout").toLowerCase()}[role]); }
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
function withFlowDays(out){ const f = flowDays(28); if (f) out.unshift({t:`${f} flow day${f>1?"s":""} in the last 4 weeks`}); return out; }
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
      <div class="row between g8"><button class="linkbtn" data-act="rgedit" data-id="${esc(g.id)}" style="font-weight:700;color:var(--ink);text-align:left">${g.done?"✓ ":""}${esc(g.name)}</button><span class="small muted">${esc(fmtMonth(g.month))}</span></div>
      ${g.what?`<div class="small muted">${esc(g.what)}</div>`:""}
      <div style="height:8px;border-radius:8px;background:var(--surface2);overflow:hidden"><i style="display:block;height:100%;width:${Math.round(p*100)}%;background:var(--s4)"></i></div>
      ${(g.steps||[]).length?`<div class="daychips">${g.steps.map((x,i)=>`<button type="button" data-act="rgstep" data-id="${esc(g.id)}" data-i="${i}" aria-pressed="${!!x.done}">${esc(x.t)}</button>`).join("")}</div>`:""}
      ${g.attempt && g.attempt >= ymd(new Date()) ? `<div class="small"><b>Attempt</b> · ${esc(fmtDow(parseYmd(g.attempt)))}</div>` : g.done ? "" : `<button class="btn sm ghost self-start" data-act="rgattempt" data-id="${esc(g.id)}">Plan an Attempt</button>`}
    </div>`; }).join("") : `<div class="small muted">None yet.</div>`}</section>`;
}
function openRGoal(id){
  const g = id ? (Store.rgoals||[]).find(x=>x.id===id) : null;
  openSheet(`<div class="sheethead"><div><span class="label">Riding Goals</span><h2 class="t30">${g?esc(g.name):"New Riding Goal"}</h2></div>${closeBtn}</div>
    <form id="rgform" class="stack">
      <div class="field"><label for="rg-name">Goal</label><input id="rg-name" maxlength="60" value="${esc(g?g.name:"")}" placeholder="e.g. A big day out"></div>
      <div class="field"><label for="rg-what">Details</label><input id="rg-what" maxlength="100" value="${esc(g?g.what||"":"")}" placeholder="e.g. Three mountains in one day"></div>
      <div class="field"><label for="rg-month">Target Month</label><input id="rg-month" type="month" value="${esc(g?g.month||"":"")}"></div>
      <div class="field"><label for="rg-steps">Stepping Stones</label><textarea id="rg-steps" placeholder="One per line">${esc(g?(g.steps||[]).map(x=>x.t).join("\n"):"")}</textarea></div>
      ${g?`<button type="button" class="check" id="rg-done" aria-pressed="${!!g.done}"><span class="box">✓</span><span class="plain">Done</span></button>`:""}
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
  openSheet(`<div class="sheethead"><div><span class="label">${esc(g.name)}</span><h2 class="t30">Plan an Attempt</h2></div>${closeBtn}</div>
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
function hdrRaceDraw(){ try { const hr = $("#hdrRace"), hl = Store.ready && headlineRace(), nr = Store.ready && nextRace(); const r = nr && hl && nr.id!==hl.id && daysTo(nr.date) <= 7 ? nr : (hl || nr); if (hr && r){ const d = daysTo(r.date); hr.classList.toggle("flagged", d <= 7); hr.innerHTML = `${d<=7?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SKULL_P}"/></svg>`:""}<span>${esc(raceShort(r))}</span><b>${d<=0?"Race Day":d+" d"}</b>`; hr.hidden = false; } } catch(e){} }


TEAM.clicks.push(async (a, t) => {
  const ds = todayKey(), ex = dailyFor(ds), put = o => Store.put("daily", Object.assign({}, ex||{}, {id: ex ? ex.id : "d"+ds.replace(/-/g,""), date:ds, savedAt: ex ? ex.savedAt : Date.now()}, o));
  if (a==="vittap"){ await put({vit: !(ex||{}).vit}); return true; }
  if (a==="habday"){ const d = t.dataset.d; if (!d || d > ds) return true; const e = dailyFor(d), o = Object.assign({}, e||{}, {id: e ? e.id : "d"+d.replace(/-/g,""), date:d, savedAt: e ? e.savedAt : Date.now()});
    if (t.dataset.k==="vit") o.vit = !o.vit;
    else if (t.dataset.k==="water"){ if (habDone(o, "water")){ o.water = o.waterPrev || 0; delete o.waterPrev; } else { o.waterPrev = o.water || 0; o.water = waterGoal(d); } }
    await Store.put("daily", o); return true; }
  if (a==="todaynote"){ const ng = nigActive(); openSheet(`<div class="sheethead"><div><span class="label">${esc(fmtDow(parseYmd(ds)))}</span><h2 class="t30">Note</h2></div>${closeBtn}</div>
      <div class="field"><label for="tn-note">Note</label><input id="tn-note" maxlength="120" value="${esc((ex||{}).note||"")}"></div>
      <div class="row between small"><span class="muted">${ng.length?esc(ng.map(n=>`${n.area} ${nigPain(n)}/10`).join(", ")):""}</span><button type="button" class="linkbtn" data-act="todayniggle">${ng.length?"Update niggle":"Log a niggle"}</button></div>
      <button class="btn primary block" data-act="todaynotesave">Save</button>`); return true; }
  if (a==="todaynotesave"){ await put({note: $("#tn-note").value.trim()}); closeOverlay(); toast("Saved"); return true; }
  if (a==="todayniggle"){ nigReturn = null; openNiggle(nigActive()[0] ? nigActive()[0].id : null); return true; }
  return false; });
TEAM.clicks.push(async (a, t) => { if (a!=="water") return false; const ds = todayKey(), ex = dailyFor(ds), before = (ex||{}).water || 0;
  const ml = Math.max(0, before + Number(t.dataset.d||0)), save = v => { const cur = dailyFor(ds); return Store.put("daily", Object.assign({}, cur||{}, {id: cur ? cur.id : "d"+ds.replace(/-/g,""), date:ds, water:v, savedAt: cur ? cur.savedAt : Date.now()})); };
  await save(ml); toast(`${+(ml/1000).toFixed(2)} L`, {undo: () => save(before)}); return true; });
/* One mood a day (Dec 10): no Evening section. Old moodPM and Grateful For entries stay in the data and backups. */
function openEvening(ds){ openDaily(ds); }
/* ----- Daily Check-In: Race Plate layout (big date plate, Bed / Wake / Weight row, flat list, word for the chosen value) ----- */
const DQ_WORDS = Object.assign({mood:["low","meh","okay","good","great"]}, SCALE_WORDS);
const dqWord = (k, v) => v ? (DQ_WORDS[k] || DQ_WORDS.mood)[v-1] : "";
function dqClock(t, ghost){ if (!t){ if (!ghost) return `<b class="dqnone">--:--</b>`; const g = clock12(ghost).split(" "); return `<b class="dqghost">${esc(g[0])}<em>${esc(g[1]||"")}</em></b>`; } const c = clock12(t).split(" "); return `<b>${esc(c[0])}<em>${esc(c[1]||"")}</em></b>`; }
function dqPlate(ds, preset){ ds = ds || todayKey();
    const sh = overlay.querySelector(".sheet"), head = overlay.querySelector(".sheethead"), note = $("#dq-note"); if (!sh || !head || !note) return;
    sh.classList.add("dqsheet"); const st = overlay._daily || {}, d = parseYmd(ds), today = todayKey();
    const nav = head.querySelector(".dqnav"), back = head.querySelector(".dqtoday"); nav.querySelector(".label").remove();
    const plate = document.createElement("div"); plate.className = "dqhead";
    plate.innerHTML = `<div class="dqtop"><div class="dqttl"><span class="dqslash" aria-hidden="true"><i></i><i></i><i></i><i></i></span><h2>Daily Alignment</h2></div>${closeBtn}</div>
      <div class="dqplate"><div class="dqpl" aria-label="${esc(fmtDow(d))}"><span class="dqdd num">${String(d.getDate()).padStart(2,"0")}</span><span class="dqmm"><span>${DOW[d.getDay()]}</span><span>${MON[d.getMonth()]}</span></span></div></div>`;
    plate.querySelector(".dqplate").append(nav); if (back) plate.append(back);
    // Sick: a thermometer button by the day arrows; on = red button + SICK stamp by the date
    nav.insertAdjacentHTML("afterbegin", `<button type="button" class="iconbtn dqsick" id="dq-sick" data-v="sick" aria-label="Sick" aria-pressed="${!!st.sick}">${lico("thermo", 20)}</button>`);
    const stamp = () => { const pl = plate.querySelector(".dqpl"), x = pl.querySelector(".dqstamp"); if (st.sick && !x) pl.insertAdjacentHTML("beforeend", `<span class="dqstamp">Sick</span>`); else if (!st.sick && x) x.remove(); };
    stamp(); nav.querySelector("#dq-sick").addEventListener("click", e => { st.sick = !st.sick; e.currentTarget.setAttribute("aria-pressed", String(st.sick)); stamp(); });
    head.replaceWith(plate);
    // Bed / Wake / Weight on one row; the tiles drive the existing time pickers and weight input
    const sb = $("#sb-times"), wt = $("#dq-wt"), sleepF = sb.closest(".field"), wtF = wt && wt.closest(".field");
    const row = document.createElement("div"); row.className = "dqtimes";
    const tg = sleepTargets(), TG = {bed: tg.bed, wake: tg.up};
    const tile = (k, t) => `<div class="dqt dqtw"><button type="button" class="dqtime" data-dqt="${k}"><small>${t}</small><span></span></button><span class="dqstep"><button type="button" data-dqs="${k}" data-v="-15" aria-label="${t} 15 min earlier">−</button><button type="button" data-dqs="${k}" data-v="15" aria-label="${t} 15 min later">+</button></span></div>`;
    row.innerHTML = `${tile("bed", "Bed")}${tile("wake", "Wake")}${wt?`<label class="dqt" for="dq-wt"><small>Weight</small><span class="dqwt"></span></label>`:""}`;
    const paint = () => { ["bed", "wake"].forEach(k => { row.querySelector(`[data-dqt="${k}"] span`).innerHTML = dqClock(st[k], TG[k]); }); };
    sleepF.before(row); sleepF.hidden = true;
    paint();
    const hmAdd = (t, d) => { const m = ((hm2m(t) + d) % 1440 + 1440) % 1440; return String(Math.floor(m/60)).padStart(2,"0") + ":" + String(m%60).padStart(2,"0"); };
    row.parentNode.addEventListener("click", e => { const b = e.target.closest("[data-dqs]"); if (!b) return; const k = b.dataset.dqs;
      st[k] = hmAdd(st[k] || TG[k], Number(b.dataset.v));
      st.sleepH = sleepHours(st); paint(); });
    if (wt){ row.querySelector(".dqwt").append(wt); row.querySelector(".dqwt").insertAdjacentHTML("beforeend", "<em>kg</em>"); wtF.remove(); }
    row.addEventListener("click", e => { const b = e.target.closest("[data-dqt]"); if (b) sb.querySelector(`[data-sbt="${b.dataset.dqt}"]`).click(); });
    new MutationObserver(paint).observe(sb, {childList:true, subtree:true});
    // scales: chosen word beside the label, no end labels
    overlay.querySelectorAll(".scale.grad").forEach(g => { const f = g.closest(".field"), lb = f && f.querySelector(":scope > label"); if (!lb) return;
      const k = g.dataset.dq || "mood", lr = document.createElement("div"); lr.className = "dqlrow"; lb.before(lr); lr.append(lb); lr.insertAdjacentHTML("beforeend", `<span class="dqval"></span>`);
      const sync = () => { const on = g.querySelector('[aria-pressed="true"]'); lr.querySelector(".dqval").textContent = on ? dqWord(k, Number(on.dataset.v)) : ""; };
      g.addEventListener("click", () => setTimeout(sync)); sync(); f.classList.add("dqscale"); });
    // Note row carries the niggle link
    const nf = note.closest(".field"), nr = overlay.querySelector('[data-act="dniggle"]'), nrow = nr && nr.closest(".row");
    if (nr){ const lr = document.createElement("div"); lr.className = "dqlrow"; const lb = nf.querySelector("label"); lb.before(lr); lr.append(lb, nr); const t = nrow.querySelector(".muted"); if (t && t.textContent.trim()) nf.append(t); nrow.remove(); }
  }
/* ----- Settings sheet (gear) and the season grid on the Plan tab ----- */
TEAM.clicks.push(async (a) => { if (a==="settings"){ openSettings(); return true; } return false; });
/* ============ Title Case: every title and subtitle (house style) ============ */
const TC_SMALL = new Set("a an the and but or nor for so yet as at by in of on per to via vs with from into onto".split(" "));
const TC_KEEP = new Set("min h s m mm cm km mg ml kg lb psi m:ss x e.g. i.e. am pm".split(" ")); // units stay lower case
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
const TC_SEL = "h1,h2,h3,h4,.label,.wlabel,.phasehead,.calhead,summary,.hitem b,.dayitem b,.rolecard b,.bmrow .nm,.row.between > b,#ac-type option,.sheethead span,.field > label,.dqlrow > label";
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
/* The one page watcher. After anything is drawn: Race Plate sheet heads, Title Case on headings and labels
   (move names double as log keys, so they are cased on screen, not in the data), then one orange button per screen. */
let paintQ = 0;
new MutationObserver(ms => {
  bandSheet();
  ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType===1) tcApply(n); else if (n.nodeType===3 && n.parentElement) tcApply(n.parentElement); }));
  if (!paintQ) paintQ = requestAnimationFrame(() => { paintQ = 0; if (typeof markPrimary === "function") markPrimary(); }); // tabs.js may still be loading
}).observe(document.body, {childList:true, subtree:true});
tcApply(document.body);

