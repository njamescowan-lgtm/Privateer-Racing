"use strict";
/* The check-in saves as you tap: an autosave takes a snapshot of the text fields (dqSnap) and saves quietly (dqQuiet), so the sheet stays open */
let dqSnap = null, dqQuiet = false;
const dqField = id => dqSnap ? dqSnap[id] : ($("#"+id) ? $("#"+id).value : undefined);
function dqStreakToast(){ if (!dqFull(dailyFor(ymd(new Date())))) return toast("Saved"); const s = dailyStreakInfo(); toast(s.n>1 ? `Aligned · ${s.n} days running${s.graceNow?" · grace day used":""}` : "Aligned"); }
/* Daily Alignment save: the weigh-in first, then the day */
async function saveDaily(ds){ await saveWeighIn(ds); return saveDailyBase(ds); }
async function saveDailyBase(ds){
  const st = overlay._daily || {}; const ex = dailyFor(ds), nv = dqField("dq-note");
  const doc = Object.assign({}, ex||{}, st, {id: ex ? ex.id : "d"+ds.replace(/-/g,""), date:ds, note: nv!=null ? String(nv).trim() : ((ex||{}).note||""), savedAt: ex ? ex.savedAt : Date.now()});
  try { await Store.put("daily", doc); if (!dqQuiet){ closeOverlay(); dqStreakToast(); } } catch(e){ toast("Couldn't save. Try again."); }
}
/* Daily Alignment: the base sheet, then each layer in order (weight, sleep tiles, colour scales, date plate, autosave, panes) */
function openDaily(ds, preset){ openDailyBase(ds, preset); dqWeightField(ds, preset); dqSleepTimes(ds, preset); dqTint(ds, preset); dqPlate(ds, preset); dqAutosaveStart(ds, preset); dqPanes(ds, preset); }
function openDailyBase(ds, preset){
  ds = ds || todayKey(); const ex = dailyFor(ds) || {};
  const last = (Store.daily||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0] || {};
  const st = Object.assign({sleepH: ex.sleepH ?? null}, ex, preset||{});
  const qs = DAILY_Q.concat(TEAM.daily);
  const scale = q => `<div class="field"><label>${esc(q.t)}</label><div class="scale" data-dq="${q.k}">${[1,2,3,4,5].map(n=>`<button type="button" data-v="${n}" aria-pressed="${st[q.k]===n}">${n}</button>`).join("")}</div><div class="scalelbl"><span>${esc(q.lo)}</span><span>${esc(q.hi)}</span></div></div>`;
  const today = todayKey(), dPrev = ymd(addDays(parseYmd(ds), -1)), dNext = ymd(addDays(parseYmd(ds), 1)), oldest = ymd(addDays(parseYmd(today), -7));
  const dayBtn = (d, dis, lbl, path) => `<button type="button" class="iconbtn" data-act="daily" data-d="${d}" aria-label="${lbl}" ${dis?"disabled":""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></button>`;
  openSheet(`<div class="sheethead"><div><div class="dqnav">${dayBtn(dPrev, ds<=oldest, "Previous day", "M15 6l-6 6 6 6")}<span class="label">${esc(fmtDow(parseYmd(ds)))}</span>${dayBtn(dNext, ds>=today, "Next day", "M9 6l6 6-6 6")}</div><h2 class="t30">Daily Alignment</h2>${ds<today?`<button type="button" class="linkbtn small dqtoday" data-act="daily" data-d="${today}">Back To Today</button>`:""}</div>${closeBtn}</div>
    
    <div class="field"><label>Sleep last night (hours)</label><div class="daychips" id="dq-sleep">${SLEEP_OPTS.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${st.sleepH===v}">${l}</button>`).join("")}</div>${!ex.date && last.sleepH?`<div class="small muted">Last time: ${esc(last.sleepH)} h</div>`:""}</div>
    ${qs.map(scale).join("")}
    <div class="row between small"><span class="muted">${nigActive().length?`Niggles: ${esc(nigActive().map(n=>`${n.area} ${nigPain(n)}/10`).join(", "))}`:""}</span><button type="button" class="linkbtn" data-act="dniggle" data-d="${esc(ds)}">${nigActive().length?"Update":"Log a niggle"}</button></div>
    <div class="field"><label for="dq-note">Note</label><input id="dq-note" maxlength="120" value="${esc(st.note||"")}"></div>
    <button class="btn primary block" data-act="savedaily" data-d="${esc(ds)}">Save check-in</button>`);
  overlay._daily = st;
  $("#dq-sleep").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; const v = Number(b.dataset.v); st.sleepH = st.sleepH===v ? null : v; $("#dq-sleep").querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed", String(Number(x.dataset.v)===st.sleepH))); });
  overlay.querySelectorAll("[data-dq]").forEach(g => g.addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; const k = g.dataset.dq, v = Number(b.dataset.v); st[k] = st[k]===v ? null : v; g.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed", String(Number(x.dataset.v)===st[k]))); }));
}
/* ============ Views ============ */
let tab = "today", logSub = "log";
const view = $("#view");
document.querySelectorAll("nav.tabs button").forEach(b => b.addEventListener("click", () => { if (b.dataset.tab==="team") teamRole = null; tab = b.dataset.tab; lsSet("dh-tab", tab); render(); window.scrollTo(0,0); }));
tab = lsGet("dh-tab", "today"); logSub = lsGet("dh-logsub", "log");

/* every redraw: next motto on opening Weekly, the screen, bike photos, header race countdown, Race tab lit on crew pages */
function render(){ mottoTick(); renderBase(); hydrateBikePhotos(); hdrRaceDraw(); teamTabAria(); }
function renderBase(){
  document.querySelectorAll("nav.tabs button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab===tab)));
  const c = current();
  $("#hdrSub").textContent = c.phase==="M" ? (c.title||"Race season") : `Phase ${c.phase} · Week ${c.n}`;
  try { const nr = Store.ready && nextRace(c.today), hr = $("#hdrRace"); if (nr){ const d = daysTo(nr.date); hr.innerHTML = `<span>${esc(raceShort(nr))}</span><b>${d<=0?"Race day":d+" d"}</b>`; hr.hidden = false; } else hr.hidden = true; } catch(e){}
  if (!Store.ready){ view.innerHTML = `<div class="empty">Loading your training log…</div>`; return; }
  if (tab==="progress") tab = "weekly";
  if (tab==="log"){ if (logSub==="progress") tab = "weekly"; else { tab = "cal"; planView = "history"; } }
  if (tab==="garage"){ tab = "team"; teamRole = "mech"; }
  document.querySelectorAll("nav.tabs button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab===tab)));
  if (tab==="today") renderToday(c); else if (tab==="cal") renderCal(c); else if (tab==="team") renderTeam(c); else if (tab==="race") renderRace(); else if (tab==="life") renderLife(c); else if (tab==="weekly") renderWeeklyPage(c);
  else { if (logSub==="progress") renderProgress(c); else renderLog(); view.insertAdjacentHTML("afterbegin", `<div class="seg" role="tablist" style="display:flex;margin-bottom:4px"><button data-act="logsub" data-v="log" aria-pressed="${logSub!=="progress"}" class="f1">Log</button><button data-act="logsub" data-v="progress" aria-pressed="${logSub==="progress"}" class="f1">Progress</button></div>`); }
}


function renderToday(c){
  const wkSessions = Store.sessions.filter(s => s.wk===c.wk);
  const doneL = new Set(wkSessions.filter(isStrength).map(s=>s.w));
  const letters = lettersOf(c);
  const nextL = letters.find(L => !doneL.has(L));
  const ctx = ctxOf(c);
  const weekEnd = addDays(c.weekStart, 6);
  let h = "";

  // phase header
  const seasonBars = Array.from({length:PROG_WKS}, (_,j) => { const i = j + RESTART_WK; return `<i class="p${planAt(i).phase} ${i<c.wk?"past":""} ${i===c.wk?"now":""}"></i>`; }).join(""), progNo = Math.max(1, c.wk - RESTART_WK + 1);
  h += `<section class="phasehead g8">
    <div class="phaseline"><span>${c.phase==="M" ? `<b>${esc(c.title||"Race season")}</b>` : `<b>${esc(PHASES[c.phase])}</b> · Week ${progNo} of ${PROG_WKS}`}</span><span class="num">${c.before ? `Starts ${fmtDow(START)}` : fmtRange(c.weekStart, weekEnd)}</span></div>
    ${c.phase!=="M" ? `<div class="season" aria-label="Season progress: week ${progNo} of ${PROG_WKS}">${seasonBars}</div>` : ""}
  </section>${tipHtml()}`;

  h += briefCard(c);
  // banners
  const offset = Store.settings.offset||0;
  if (offset<0) h += `<div class="banner warn"><div>You're repeating weeks: <strong>${-offset} week${offset<-1?"s":""} behind</strong> the calendar. <button class="linkbtn" data-act="resetoffset">Back on schedule</button></div></div>`;
  if (hasAnyData()){ const ba = backupAge(); if (ba==null || ba>=7) h += `<div class="banner warn"><div>${ba==null ? "<strong>You haven't saved a backup yet.</strong> Your log lives only on this phone." : `<strong>Last backup was ${ba} days ago.</strong>`} <button class="linkbtn" data-act="backup">Back up now</button></div></div>`; }
  if (c.phase!=="M" && c.deload){
    h += `<div class="banner"><div><strong>Deload week.</strong> Lighter, no jumps.</div></div>`;
  }
  const di = dayIdx(c.today);
  if (di >= 21 && di <= 34) h += `<div class="banner"><div><strong>Holiday weeks</strong> are flexible. Two sessions a week is fine.</div></div>`;

  { const nr = nextRace(); if (nr && daysTo(nr.date) <= 14){ const kit = nr.kit||{}; const nk = (kit.items||DEFAULT_KIT).length, dk = (kit.done||[]).length; const d = daysTo(nr.date);
      h += `<section class="card next stack"><div class="row between"><span class="label">Race ${d<=0?"day":d===1?"tomorrow":`in ${d} days`}</span><span class="small muted">${nr.start?`Start ${esc(minToClock(nr.start,0))}`:"Start time not set"}</span></div><h3>${esc(nr.name)}</h3><div class="row wrap small"><span class="chip">Kit ${dk}/${nk}</span><span class="chip">${(nr.sections||[]).length} track section${(nr.sections||[]).length===1?"":"s"}</span><span class="chip">${(nr.runs||[]).length} practice run${(nr.runs||[]).length===1?"":"s"}</span></div><button class="btn primary block" data-act="race" data-id="${esc(nr.id)}">Open race</button></section>`; }
  }
  // week tiles
  h += `<section class="stack"><div class="row between"><span class="label">This week</span><span class="small muted num">${doneL.size} of ${letters.length}</span></div>
    <div class="week3" style="grid-template-columns:repeat(${letters.length},1fr) 40px">${letters.map(L => {
      const s = wkSessions.filter(x=>x.w===L).sort(byDate)[0];
      return `<button class="wtile ${s?"done":""}" data-act="preview" data-w="${L}">${s?`<span class="wax" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${SKULL_P}"/></svg></span>`:""}<span class="L">${ico(letterIco(L), 30)}</span><span class="t">${esc((L==="AC"?"A+C":L)+" · "+workoutDef(L,ctx).name)}</span>${s ? `<span class="st">✓ ${esc(DOW[parseYmd(s.date).getDay()])}</span>` : ""}</button>`;}).join("")}${flagPole(letters.length ? doneL.size/letters.length : 0)}</div></section>`;
  h += checkinRow(c) + weeklyRow();
  h += commuteCard(c);

  h += `<details class="more"><summary>More This Week</summary><div class="stack" style="margin-top:12px">${briefMore(c)}${commuteLoadCard(c)}`;
  // Sunday Gravity Ride: the core ride of the week; drills are the wet or dark fallback
  const sk = skillsFor(ctx);
  if (sk){
    const rd = rideDone(c.wk);
    h += `<section class="card stack"><div class="row between"><span class="label">Gravity Ride</span><span class="small ${rd?"":"muted"}">${rd?"✓ Done":gravSub(c.wk)}</span></div>
      <ol class="movelist"><li><span>V</span><span><b>${esc(sk.vision.name)}</b> · ${esc(sk.vision.target)}</span></li></ol>
      <div class="row g8"><button class="btn ${rd?"ghost":"primary"}" style="flex:1" data-act="logride">Log Ride</button><button class="btn ghost f1" data-act="skpick">Drills</button></div></section>`;
  }
  // intervals
  const ivCount = wkSessions.filter(s=>s.w==="I").length;
  if (c.wk >= 5 || c.phase==="M"){ const ivp = IV_PRESETS[ivSuggest(c)]; const pt = ptestDue(c.today); h += `<section class="card row between wrap"><div class="grow0"><span class="label">Interval commute · once a week</span><div class="fw7">${pt?"Power test this week":esc(ivp.name)}</div><div class="small muted">${ivCount ? `✓ ${ivCount} done this week` : pt ? "20 min steady on the climb, then log the average watts." : `${esc(ivp.sub)}. ${esc(ivp.where||"")}`} Never go hard with a passenger on board.</div></div><button class="btn sm ghost" data-act="${pt?"quicklog":"preview"}" data-w="${pt?"ptest":"I"}">${pt?"Log test":"Open"}</button></section>`; }
  if (!(c.wk >= 5 || c.phase==="M")) h += `<details class="ref card"><summary>Interval commute (from week 5)</summary><p>${esc(ivClimb()[0].toUpperCase()+ivClimb().slice(1))}, Eco or Off. Never with a passenger on board. <button class="linkbtn" data-act="preview" data-w="I">Open the interval timer</button></p></details>`;

  if (c.phase===1){
    const bar = Store.settings.hasBar===true;
    h += `<section class="card row between g14"><div class="grow0"><span class="label">Pull-up bar</span><div class="fw7">${bar ? "Bar moves are on" : "No bar yet: doorframe holds instead"}</div><div class="small muted">${bar ? "Dead hangs in the warm-up and Workout B finisher." : ""}</div></div><button class="btn sm ${bar?"ghost":"primary"}" data-act="togglebar" aria-pressed="${bar}">${bar?"Turn off":"I have it"}</button></section>`;
  }
  // plan adjust
  h += `<details class="ref card"><summary>Missed a week? Adjust the plan</summary>
    <div class="row wrap mt10"><button class="btn sm ghost" data-act="shift" data-d="-1">Repeat a week (shift back 1)</button>${offset<0?`<button class="btn sm ghost" data-act="shift" data-d="1">Shift forward 1</button>`:""}</div></details>`;
  h += `</div></details>`;

  view.innerHTML = h;
}

function renderLog(){
  const list = Store.sessions.slice().sort(byDate);
  let h = `<div class="row between"><h2 class="t28">Training log</h2><button class="btn sm primary" data-act="quicklog">+ Log activity</button></div>`;
  if (!list.length){ h += `<div class="empty">Nothing logged yet.</div>`; view.innerHTML = h; return; }
  h += `<div class="hist">` + list.map(s => {
    const d = parseYmd(s.date); const p = planAt(s.wk||0);
    const title = sessionTitle(s);
    const bystation = {};
    (s.entries||[]).forEach(e => { (bystation[e.st] = bystation[e.st] || {move:canon(e.move), es:[]}).es.push(e); });
    const feel = s.feel ? FEEL.find(f=>f.k===s.feel) : null;
    return `<div class="hitem"><button data-act="toggle" aria-expanded="false">
      <span class="L">${ico(sessIco(s), 26)}</span>
      <span class="mw0"><b>${["A","B","C","AC"].includes(s.w)?esc((s.w==="AC"?"A+C":s.w)+" · "):""}${esc(title)}</b><br><span class="small muted">${esc(fmtDow(d))} · ${p.phase==="M"?esc(p.title||"Season"):`P${p.phase} W${p.n}`}${s.dur?` · ${Math.round(s.dur/60)} min`:""}${s.quick&&s.w!=="X"?" · logged after":""}${s.mini?" · 10-min version":""}</span></span>
      <span class="small muted">${feel?esc(feel.t):s.rpe?`RPE ${esc(s.rpe)}`:""}</span></button>
      <div class="detail" hidden>
        ${Object.keys(bystation).length ? `<div class="kv">${Object.entries(bystation).map(([k,v])=>`<span>${esc(v.move)}</span><span>${esc(summarize(v.es))}</span>`).join("")}</div>` : ""}
        ${actDetails(s)}
        ${s.notes ? `<div class="note">${esc(s.notes)}</div>` : ""}
        <div class="confirm" data-id="${esc(s.id)}">${s.quick?`<button class="btn sm ghost" data-act="editact" data-id="${esc(s.id)}">Edit</button>`:""}<button class="btn sm ghost" data-act="askdel">Delete</button></div>
      </div></div>`;
  }).join("") + `</div>`;
  view.innerHTML = h;
}

function spark(vals){
  const pts = vals.filter(v=>v!=null);
  if (pts.length < 1) return `<svg viewBox="0 0 96 32" aria-hidden="true"><line x1="0" y1="16" x2="96" y2="16" stroke="var(--line)" stroke-dasharray="3 3" fill="none"/></svg>`;
  const min = Math.min(...pts), max = Math.max(...pts), rng = max-min || 1;
  const n = vals.length; const xy = vals.map((v,i)=> v==null?null:[n===1?48:4+i*(88/(n-1)), 28-((v-min)/rng)*24]).filter(Boolean);
  const path = xy.map((p,i)=>`${i?"L":"M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
  const last = xy[xy.length-1];
  return `<svg viewBox="0 0 96 32" aria-hidden="true"><path d="${path}" stroke="var(--ink)" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${xy.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.5"/>`).join("")}<circle cx="${last[0]}" cy="${last[1]}" r="4" fill="var(--accent)"/></svg>`;
}

/* ----- Body weight: one weigh-in per day, rolling 7-day average, race-weight line ----- */
COLLS.push("weights");
const wtAM = w => !w.time || w.time < "10:00";
const fmtClock = t => { if (!t) return ""; const [h,m] = t.split(":").map(Number); return `${(h%12)||12}:${String(m).padStart(2,"0")} ${h<12?"AM":"PM"}`; };
function weightChart(ws, goal, all){
  if (ws.length < 2) return "";
  const W = 320, H = 150, L = 34, R = 8, T = 10, B = 22;
  const t0 = parseYmd(ws[0].date).getTime(), t1 = parseYmd(ws[ws.length-1].date).getTime(), span = Math.max(t1-t0, 86400000);
  const avg = ws.map((w,i) => { const lo = parseYmd(w.date).getTime() - 6*86400000; const win = ws.slice(0,i+1).filter(x => parseYmd(x.date).getTime() >= lo); return win.reduce((a,x)=>a+x.kg,0)/win.length; });
  const vals = ws.map(w=>w.kg).concat(goal?[goal]:[]); let lo = Math.floor(Math.min(...vals)-0.5), hi = Math.ceil(Math.max(...vals)+0.5); if (hi-lo < 2) hi = lo+2;
  const X = d => L + (parseYmd(d).getTime()-t0)/span*(W-L-R), Y = v => T + (hi-v)/(hi-lo)*(H-T-B);
  const line = ws.map((w,i)=>`${i?"L":"M"}${X(w.date).toFixed(1)},${Y(avg[i]).toFixed(1)}`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Body weight trend" style="display:block">
    <line x1="${L}" y1="${Y(hi)}" x2="${W-R}" y2="${Y(hi)}" stroke="var(--line)"/><line x1="${L}" y1="${Y(lo)}" x2="${W-R}" y2="${Y(lo)}" stroke="var(--line)"/>
    <text x="${L-6}" y="${Y(hi)+4}" text-anchor="end" font-size="11" fill="var(--muted)">${hi}</text><text x="${L-6}" y="${Y(lo)+4}" text-anchor="end" font-size="11" fill="var(--muted)">${lo}</text>
    ${goal?`<line x1="${L}" y1="${Y(goal)}" x2="${W-R}" y2="${Y(goal)}" stroke="var(--good)" stroke-width="1.5" stroke-dasharray="4 4"/><text x="${W-R}" y="${Y(goal)-5}" text-anchor="end" font-size="11" font-weight="600" fill="var(--good)">Race ${goal}</text>`:""}
    ${(all||ws).filter(w=>w.kg>=lo&&w.kg<=hi).map(w=>`<circle cx="${X(w.date).toFixed(1)}" cy="${Y(w.kg).toFixed(1)}" r="2.5" ${wtAM(w)?`fill="var(--muted)" opacity=".5"`:`fill="none" stroke="var(--muted)" stroke-width="1.2"`}/>`).join("")}
    <path d="${line}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="${L}" y="${H-5}" font-size="11" fill="var(--muted)">${esc(fmtD(parseYmd(ws[0].date)))}</text><text x="${W-R}" y="${H-5}" text-anchor="end" font-size="11" fill="var(--muted)">${esc(fmtD(parseYmd(ws[ws.length-1].date)))}</text></svg>`;
}
/* Race weight pace: a straight line from the first weigh-in to the goal on the A race;
   on pace when the 7-day average sits at or under it (0.3 kg of slack for day-to-day noise) */
function wtPace(goal){
  const A = typeof seasonTarget==="function" ? seasonTarget() : null; if (!goal || !A) return null;
  const all = (Store.weights||[]).filter(w => w.kg).sort((a,b)=>(a.date+(a.time||"")).localeCompare(b.date+(b.time||"")));
  if (all.length < 2) return null;
  const day = ds => parseYmd(ds).getTime()/86400000, t0 = day(all[0].date), tA = day(A.date), tn = day(todayKey());
  if (tn - t0 < 14 || tA <= tn) return null;
  const firsts = all.filter((w,i) => !i || all[i-1].date !== w.date), wk = firsts.filter(w => day(w.date) > tn - 7);
  if (!wk.length) return null;
  const avg = wk.reduce((a,w)=>a+w.kg,0)/wk.length, k0 = all[0].kg, exp = k0 - (k0 - goal)*(tn - t0)/(tA - t0);
  return {ok: avg <= exp + 0.3, avg, exp};
}
function weightCard(){
  const since = ymd(addDays(new Date(), -182));
  const all = (Store.weights||[]).filter(w => w.kg && w.date >= since).sort((a,b)=>(a.date+(a.time||"")).localeCompare(b.date+(b.time||"")));
  const ws = all.filter((w,i) => !i || all[i-1].date !== w.date);
  const goal = Number(Store.settings.wtGoal)||null, now = ws.length ? ws[ws.length-1].kg : Number(Store.settings.weight)||null;
  const chg = ws.length > 1 ? Math.round((now - ws[0].kg)*10)/10 : null, togo = now && goal ? Math.round((now - goal)*10)/10 : null;
  const inp = (id, val, lbl) => `<div class="field compact" style="flex:1;min-width:0"><label for="${id}">${lbl}</label><input id="${id}" type="number" inputmode="decimal" step="0.1" min="40" max="150" value="${esc(val??"")}" placeholder="kg"></div>`;
  const last = all[all.length-1], pace = wtPace(goal);
  return `<section class="card stack" id="wtcard"><div class="row between"><span class="label">Race Weight</span><span class="small muted">${pace ? `<span class="status${pace.ok?"":" soon"}">${pace.ok?"On Pace":"Behind"}</span> ` : ""}${now?`${now} kg`:""}${now && togo!=null?" · ":""}${togo==null?"":togo<=0?"At race weight":`${togo} kg to go`}</span></div>
    ${weightChart(ws, goal, all)}<div class="tglist">${tgStepRow("wt", "Goal")}</div></section>`;
}
function dqWeightField(ds, preset){ ds = ds || todayKey();
    const ex = (Store.weights||[]).find(w => w.id===`wt-${ds}-ci`); const f = overlay.querySelector(".field"); if (!f || !overlay.querySelector("#dq-note")) return;
    f.insertAdjacentHTML("afterend", `<div class="field"><label for="dq-wt">Body Weight (kg)</label><input id="dq-wt" type="number" inputmode="decimal" step="0.1" min="40" max="150" value="${esc(ex?ex.kg:"")}" placeholder="${esc(Store.settings.weight||"")}"></div>`); }
// the morning weigh-in from Daily Alignment goes to the weights log
async function saveWeighIn(ds){ const wv = dqField("dq-wt"); const v = wv!=null && String(wv).trim()!=="" ? Number(wv) : 0;
    if (v >= 40 && v <= 150){ const kg = Math.round(v*10)/10, id = `wt-${ds}-ci`, ex = (Store.weights||[]).find(w => w.id===id); const n = new Date();
      const time = ex ? ex.time : ds===todayKey() ? `${String(n.getHours()).padStart(2,"0")}:${String(n.getMinutes()).padStart(2,"0")}` : null;
      if (!ex || ex.kg !== kg) await Store.put("weights", {id, date:ds, time, kg, savedAt: ex ? ex.savedAt : Date.now()});
      const latest = (Store.weights||[]).slice().sort((a,b)=>(b.date+(b.time||"")).localeCompare(a.date+(a.time||"")))[0];
      if (latest && latest.kg !== Number(Store.settings.weight)) await Store.setSettings({weight: latest.kg}); } }
let progWk = null;
const wtOfDay = ds => { const w = (Store.weights||[]).filter(x => x.date===ds && x.kg).sort((a,b)=>(a.time||"").localeCompare(b.time||""))[0]; return w ? w.kg : null; };
const SKULL_P = "M12 2C7 2 4 5.5 4 10c0 2.6 1.2 4.6 3 5.8V19h2v2h2v-2h2v2h2v-2h2v-3.2c1.8-1.2 3-3.2 3-5.8 0-4.5-3-8-8-8zm-3.5 8.5a2 2 0 110-4 2 2 0 010 4zm7 0a2 2 0 110-4 2 2 0 010 4z";
function flagPole(frac, mini){
  const f = Math.max(0, Math.min(1, frac||0)), full = f>=1;
  return `<span class="bflag${mini?" mini":""}${full?" full":""}" style="--f:${f}" aria-hidden="true"><svg class="cloth" viewBox="0 0 34 26"><path class="fc" d="M1 3 C9 0 19 6 33 2 L33 23 C22 27 11 20 1 24 Z"/><path class="sk" transform="translate(9.5 5) scale(.62)" d="${SKULL_P}"/></svg></span>`;
}
function weekCard(c){
  const wk = Math.max(0, Math.min(progWk==null ? c.wk : progWk, c.wk));
  const r = recapData(wk), a = adviceFor(r, c);
  const days = Array.from({length:7}, (_,i) => ymd(addDays(r.start, i)));
  const strength = Store.sessions.filter(isStrength);
  let streak = 0; for (let w=c.wk; w>=0; w--){ const n = strength.filter(s=>s.wk===w).length; if (n>=2) streak++; else if (w===c.wk) continue; else break; }
  const arrow = (d, dis, path) => `<button class="iconbtn" data-act="recapwk" data-d="${d}" aria-label="${d<0?"Previous":"Next"} week" ${dis?"disabled":""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="${path}"/></svg></button>`;
  return `<section class="card stack recap g14"><div class="row between">${arrow(-1, wk<=0, "M15 6l-6 6 6 6")}
    <div class="tc"><span class="label">Week</span><div class="fw7">${esc(planLabel(r.p))} · ${esc(fmtD(r.start))}</div></div>${arrow(1, wk>=c.wk, "M9 6l6 6-6 6")}</div>
    <div class="row between small"><b>Training Time</b><span class="muted">${hmText(r.mins)}</span></div>
    ${commuteRow(r)}
    ${r.load||r.iv||r.other||streak||dhMinutes(days[0], days[6]) ? `<div class="row wrap small g6">${dhMinutes(days[0], days[6])?`<span class="chip">DH-Bike ${dhHrs(dhMinutes(days[0], days[6]))} h</span>`:""}${r.load?`<span class="chip">Load ${r.load}</span>`:""}${r.iv?`<span class="chip">${r.iv} interval${r.iv>1?"s":""}</span>`:""}${r.other?`<span class="chip">${r.other} other</span>`:""}${streak?`<span class="chip">${streak}-week streak</span>`:""}</div>`:""}
    ${r.bms.length ? `<div class="small"><b>Benchmarks tested this week.</b></div>`:""}
    <div class="advice ${a.cls}">${esc(a.t)}${a.repeat && wk===c.wk ? ` <button class="linkbtn" data-act="shift" data-d="-1">Repeat this week</button>`:""}</div>
    <div class="row between wrap g8 rule10"><span class="small grow0">${r.notes?esc(r.notes):""}</span><button class="btn sm ghost" data-act="checkin" data-wk="${wk}">Week Notes</button></div></section>`;
}
/* DH-bike hours: ride time on the race bike (park, shuttle, trail, test runs, skills sessions) */
const DH_ACTS = ["park","shuttle","trail","test"];
function dhMinutes(from, to){ const rb = mainBike(); if (!rb) return 0; return Store.sessions.filter(s => s.bike===rb.id && s.date>=from && (!to || s.date<=to) && (s.w==="S" || (s.w==="X" && DH_ACTS.includes(s.act)))).reduce((a,s)=>a+(s.dur||0),0)/60; }
const dhHrs = m => (Math.round(m/6)/10).toFixed(1);
function parkDays(){ const from = ymd(START); return new Set(Store.sessions.filter(s => s.w==="X" && ["park","shuttle"].includes(s.act) && s.date>=from).map(s=>s.date)).size; }
const parkTarget = () => Number(Store.settings.parkTarget) || 15;
function dhSeasonCard(){
  const pd = parkDays(), tg = parkTarget();
  return `<section class="card stack"><span class="label">DH Bike</span><div class="grid3">
    <div><div class="big">${dhHrs(dhMinutes(ymd(START)))}<span class="unit"> h</span></div><div class="small muted">DH-Bike Hours</div></div>
    <div><div class="big">${pd}<span class="unit">/${tg}</span></div><div class="small muted">Park Days</div></div>
    <div>${flagPole(Math.min(1, pd/tg))}</div></div><div class="tglist">${tgStepRow("park", "Park Days Target")}</div></section>`;
}
let progRange = lsGet("dh-prange", "wk");
const loadWeeks = c => { let n = 0; for (let w=0; w<=c.wk; w++) if (Store.sessions.some(s => s.wk===w && sessLoad(s) > 0)) n++; return n; };
function renderProgress(c){
  const R = [["wk","Week"],["season","Season"]]; if (progRange==="4wk") progRange = "wk"; // 4 Weeks moved to Monthly Alignment on Life
  let h = `<div class="row between wrap g8"><h2 class="t28">Progress</h2><div class="seg" role="tablist" style="display:flex">${R.map(([v,t])=>`<button data-act="prange" data-v="${v}" aria-pressed="${(progRange||"wk")===v}">${t}</button>`).join("")}</div></div>`;
  if (progRange==="season") h += seasonView(c);
  else h += `${weekCard(c)}${loadWeeks(c) >= 2 ? loadCard(c) : ""}`;
  view.innerHTML = h;
}
/* Season view: the long goals, from today to the last race */
function seasonView(c){
  return raceRunCard(c) + phaseLineCard(c) + dhSeasonCard() + streaksCard(c) + benchCard() + (typeof ptestCard==="function" ? ptestCard() : "") + testsCard() + skillsCard(c) + strengthLogCard();
}
function raceRunCard(c){
  const rs = racesSorted(); if (!rs.length) return `<section class="card row between"><h3 class="t22">Races</h3><button class="btn sm primary" data-act="races">Add</button></section>`;
  const today = ymd(c.today), hl = rs.find(r => r.id===Store.settings.headline) || rs.filter(r=>r.pri==="A").pop() || rs[rs.length-1];
  const d = daysTo(hl.date);
  const t0 = parseYmd(today).getTime(), t1 = Math.max(parseYmd(hl.date).getTime(), t0+86400000);
  const pos = ds => Math.max(0, Math.min(100, (parseYmd(ds).getTime()-t0)/(t1-t0)*100));
  const marks = rs.filter(r => raceDay(r) >= today && r.date <= hl.date).map(r => `<span class="rmark ${r.pri==="A"?"a":"b"}${r.registered?"":" t"}" style="left:${pos(r.date)}%" title="${esc(r.name)}"></span>`).join("");
  const rows = rs.filter(r => raceDay(r) >= today).map(r => { const n = daysTo(r.date); return `<div class="row between small"><span><b class="rtag ${r.pri==="A"?"a":"b"}">${r.pri==="A"?"A":"B"}</b> ${esc(r.name)}${r.registered?` <span class="regchip on" title="Registered">${FLAG_SVG}</span>`:""}</span><span class="muted">${esc(fmtD(parseYmd(r.date)))} · ${n<=0?"Today":n<70?`${n} d`:`${Math.round(n/7)} wk`}</span></div>`; }).join("");
  return `<section class="card stack"><div class="row between"><span class="label">${esc(hl.name)}</span><button class="btn sm ghost" data-act="races">Races</button></div>
    <div class="big">${d<=0?"Race Day":d}<span class="unit">${d<=0?"":" days"}</span></div>
    <div class="rline"><span class="rnow"></span>${marks}</div>${rows}</section>`;
}
const PHASE_COL = {spring:"var(--g2)", race:"var(--s4)", summer:"var(--s2)", block:"var(--s1)", taper:"#000", rec:"var(--muted)", off:"var(--surface2)"};
function phaseLineCard(c){
  const ps = seasonPhases().filter(p => p.k !== "off"), endWk = ps.length ? ps[ps.length-1].to + 1 : 30;
  const segs = [{from:RESTART_WK,to:5,n:1,name:PHASES[1],col:"var(--s4)"},{from:6,to:11,n:2,name:PHASES[2],col:"var(--s3)"},{from:12,to:17,n:3,name:PHASES[3],col:"var(--s1)"}]
    .concat(ps.length ? ps.map(p => ({from:p.from, to:p.to, n:p.n, name:p.name, col:PHASE_COL[p.k]})) : [{from:18,to:endWk-1,n:null,name:"Race Season",col:"var(--pm)"}]);
  const pct = w => Math.max(0, Math.min(100, (w-RESTART_WK)/(endWk-RESTART_WK)*100)), off = Store.settings.offset||0, cw = c.wk - off, now = Math.min(cw+0.5, endWk);
  const A = seasonTarget(), wkD = w => fmtD(addDays(START, (w+off)*7));
  const segInfo = g => `${g.n?`Phase ${g.n} · `:""}${titleCase(g.name)} · ${wkD(g.from)} – ${fmtD(addDays(START, (g.to+off)*7+6))}`;
  const races = racesSorted().filter(r => r.date >= ymd(START)).map(r => ({r, w:calWkOf(raceDay(r)) - off})).filter(x => x.w < endWk);
  const flag = (x) => { const a = x.r.pri !== "B", reg = !!x.r.registered, sz = a ? 22 : 15;
    return `<button type="button" class="pflag${a?" a":""}" style="left:${pct(x.w+0.5)}%" data-act="pinfo" data-t="${esc(`${x.r.name} · ${fmtD(parseYmd(x.r.date))} · ${a?"A race":"B race"} · ${reg?"Registered":"Target"}`)}" aria-label="${esc(x.r.name)}"><svg viewBox="0 0 12 14" width="${sz}" height="${Math.round(sz*14/12)}" aria-hidden="true"><path d="M1.5 1v12.5" stroke="currentColor" stroke-width="1.6"/><path d="M2.5 1.5h8l-2 3 2 3h-8z" style="fill:${reg?"currentColor":"var(--surface)"}" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg></button>`; };
  const cur = segs.find(g => cw >= g.from && cw <= g.to);
  return `<section class="card stack"><div class="row between"><span class="label">Plan</span><span class="small muted">${esc(planLabel(c))}</span></div>
    <div class="pwrap"><div class="pflags">${races.map(flag).join("")}</div>
    <div class="pline">${segs.map(g => { const w = pct(g.to+1)-pct(g.from); return `<button type="button" style="left:${pct(g.from)}%;width:${w}%;background:${g.col}${/s4|s3|surface2/.test(g.col)?";color:#141414":""}" data-act="pinfo" data-t="${esc(segInfo(g))}" aria-label="${esc(segInfo(g))}">${w>4.5&&g.n?g.n:""}</button>`; }).join("")}<i style="left:${pct(now)}%"></i></div>
    <div class="pnow" style="left:${pct(now)}%">Today</div></div>
    <div class="row between small muted"><span>${esc(fmtD(addDays(START, RESTART_WK*7)))}</span><span>${A?esc(fmtD(parseYmd(A.date))):""}</span></div>
    <div class="pinfo small" id="pinfo">${cur?esc(segInfo(cur)):""}</div></section>`;
}
function streaksCard(c){
  const run = f => { let n = 0; for (let w = f(c.wk) ? c.wk : c.wk-1; w >= 0 && f(w); w--) n++; return n; };
  const flagWk = w => { const r = recapData(w); return r.target > 0 && r.strength >= r.target; };
  let gt = 0, ft = 0; for (let w=0; w<=c.wk; w++){ if (rideDone(w)) gt++; if (flagWk(w)) ft++; }
  return `<section class="card stack"><span class="label">Streaks</span><div class="grid2">
    <div><div class="big">${run(rideDone)}<span class="unit"> wk</span></div><div class="small muted">Gravity Ride · ${gt}/${c.wk+1}</div></div>
    <div class="row g8"><div class="grow0"><div class="big">${run(flagWk)}<span class="unit"> wk</span></div><div class="small muted">Black Flag Weeks · ${ft}/${c.wk+1}</div></div>${flagPole(Math.min(1, run(flagWk)/4), true)}</div>
  </div></section>`;
}
function benchCard(){
  let h = "";
  const bms = Store.benchmarks.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  h += `<section class="card stack"><div class="row between"><h3 class="t22">Benchmarks</h3><button class="btn sm primary" data-act="bench">Record</button></div>
    ${(() => { const nx = [0,5,11,17].map(w=>addDays(START,w*7)).find(d => ymd(addDays(d,6)) >= todayKey()); return nx ? `<div class="small muted">Next: ${esc(fmtD(nx))}</div>` : ""; })()}`;
  { const g = legGap(); if (g) h += `<div class="advice warn"><b>Single-leg squat gap: ${g.gap}%</b> (left ${g.L}, right ${g.R}). Start each set with your ${g.weak} leg and add one extra set on it until the gap is under 20%.</div>`; }
  if (!bms.length) h += `<div class="empty">No benchmarks yet.</div>`;
  else {
    h += `<div class="bm">` + BENCH.map(b => {
      const vals = bms.map(x => x[b.k]==null || x[b.k]==="" ? null : Number(x[b.k]));
      const real = vals.filter(v=>v!=null);
      const last = real.length ? real[real.length-1] : null, first = real.length ? real[0] : null;
      const diff = real.length>1 ? last-first : null;
      return `<div class="bmrow"><div class="nm">${esc(b.name)}<small>${esc(b.sub)}</small></div>${spark(vals)}<div class="v">${last==null?"–":esc(last)}<span style="font-size:13px;color:var(--muted)">${last==null?"":esc(b.unit==="reps"?"":b.unit)}</span>${diff!=null?`<small class="${diff>0?"":"flat"}">${diff>0?"+":""}${esc(diff)} ${esc(b.unit)}</small>`:""}</div></div>`;
    }).join("") + `</div>`;
    h += `<details class="ref"><summary>All tests (${bms.length})</summary>${bms.slice().reverse().map(x=>`<div class="row between small" style="padding-block:6px;border-top:1px solid var(--line)"><span>${esc(fmtDow(parseYmd(x.date)))}</span><span class="row"><button class="linkbtn" data-act="bench" data-id="${esc(x.id)}">Edit</button></span></div>`).join("")}</details>`;
  }
  h += `</section>`;

  return h;
}
function strengthLogCard(){
  let h = "";
  // strength log for load moves
  const loadMoves = [];
  ["A","B","C"].forEach(L => W[L].st.forEach(st => st.p.forEach((mv,pi) => { if (pi>0) loadMoves.push({st:st.k, move:mv.move, load:mv.load, hold:mv.hold}); })));
  const rows = [];
  const seen = new Set();
  loadMoves.forEach(lm => {
    const key = lm.st+"|"+lm.move; if (seen.has(key)) return; seen.add(key);
    const hist = Store.sessions.filter(s=>(s.entries||[]).some(e=>e.st===lm.st&&e.move===lm.move)).sort((a,b)=>a.date.localeCompare(b.date));
    if (!hist.length) return;
    const best = s => { const es = s.entries.filter(e=>e.st===lm.st&&e.move===lm.move); return es.reduce((b,e)=> (!b || (e.load||0)>(b.load||0) || ((e.load||0)===(b.load||0) && e.reps>b.reps)) ? e : b, null); };
    const first = best(hist[0]), last = best(hist[hist.length-1]);
    rows.push(`<div class="bmrow" style="grid-template-columns:1fr auto"><div class="nm">${esc(lm.move)}<small>${hist.length} session${hist.length>1?"s":""} · first ${esc(first.reps)}${first.load?` × ${esc(first.load)} lb`:""}</small></div><div class="v" style="font-size:20px">${esc(last.reps)}${last.load?`<span style="font-size:15px"> × ${esc(last.load)} lb</span>`:""}</div></div>`);
  });
  h += rows.length ? `<details class="card ref"><summary><b>Strength Log</b></summary><div class="bm" style="margin-top:8px">${rows.join("")}</div></details>` : "";
  return h;
}
function seasonGridCard(c){
  let h = "";
  h += `<section class="card stack"><h3 class="t22">Season</h3><div class="grid18">
    <span></span><span class="h">A</span><span class="h">B</span><span class="h">C</span><span></span>`;
  for (let w=RESTART_WK; w<18; w++){
    const pw = planAt(w);
    if (pw.n===1) h += `<span class="ph" style="color:var(--p${pw.phase})">Phase ${pw.phase} · ${esc(PHASES[pw.phase])}</span>`;
    const ss = Store.sessions.filter(s=>s.wk===w);
    const iv = ss.filter(s=>s.w==="I").length, skn = ss.filter(s=>s.w==="S").length, rides = ss.filter(s=>s.w==="X" && RIDE_TYPES.includes(s.act)).length;
    const d = addDays(START, w*7);
    h += `<span class="wk">${pw.n}${pw.deload?"d":""} · ${fmtD(d)}</span>` + ["A","B","C"].map(L=>`<span class="c ${ss.some(s=>s.w===L)?"on":""} ${w===c.wk?"now":""}" title="Workout ${L}"></span>`).join("") + `<span class="ex">${[skn?"skills":"", iv?`${iv} int`:"", rides?`${rides} ride${rides>1?"s":""}`:""].filter(Boolean).join(" · ")}</span>`;
  }
  const off = Store.settings.offset||0, A = seasonTarget();
  seasonPhases().filter(p => p.k !== "off").forEach(p => {
    const col = p.k==="off" || p.k==="rec" ? "var(--muted)" : p.k==="taper" ? "var(--ink)" : PHASE_COL[p.k];
    h += `<span class="ph" style="color:${col}">${p.n?`Phase ${p.n} · `:""}${esc(p.name)}</span>`;
    for (let cw = p.from; cw <= p.to; cw++){
      const w = cw + off, ss = Store.sessions.filter(s=>s.wk===w), d = addDays(START, cw*7), e = ymd(addDays(d, 6));
      const race = racesSorted().find(r => r.date <= e && raceDay(r) >= ymd(d));
      const rides = ss.filter(s=>s.w==="X" && RIDE_TYPES.includes(s.act)).length;
      h += `<span class="wk">${cw-p.from+1} · ${fmtD(d)}</span>` + [["AC","A"],["B"],["C"]].map(Ls=>`<span class="c ${ss.some(s=>Ls.includes(s.w))?"on":""} ${w===c.wk?"now":""}"></span>`).join("")
        + `<span class="ex">${race ? `<b class="rtag ${race===A||race.pri!=="B"?"a":"b"}">${race===A||race.pri!=="B"?"A":"B"}</b> ${esc(race.venue||race.name)}` : rides ? `${rides} ride${rides>1?"s":""}` : ""}</span>`;
    }
  });
  h += `</div></section>`;

  return h;
}
/* Targets: one list, a stepper on the right of each row, saved on every tap */
const TG_ROWS = [
  {g:"", life:1, k:"wt", t:"Race Weight", u:"kg", step:0.5, min:40, max:150},
  {g:"", life:1, k:"waterL", t:"Daily Water", u:"L", step:0.25, min:1, max:8},
  {g:"", life:1, k:"waterRestL", t:"Rest Day Water", u:"L", step:0.25, min:1, max:8},
  {g:"", life:1, k:"bed", t:"Bedtime", clock:1, step:15},
  {g:"", life:1, k:"up", t:"Wake Time", clock:1, step:15},
  {g:"Days a Week", life:1, k:"vit", t:"Vitamins", step:1, min:1, max:7},
  {g:"Days a Week", life:1, k:"water", t:"Water", step:1, min:1, max:7},
  {g:"Days a Week", life:1, k:"wake", t:"Wake Up", step:1, min:1, max:7},
  {g:"Days a Week", k:"str", t:"Strength", step:1, min:1, max:7},
  {g:"Days a Week", life:1, k:"med", t:"Meditation", step:1, min:1, max:7},
  {g:"Days a Week", k:"ride", t:"Ride", step:1, min:1, max:7},
  {g:"Season", k:"park", t:"Park Days", step:1, min:1, max:200}];
function tgVal(k){
  if (k==="wt") return Store.settings.wtGoal!=null && Store.settings.wtGoal!=="" ? Number(Store.settings.wtGoal) : null;
  if (k==="park") return parkTarget();
  if (k==="bed" || k==="up") return sleepTargets()[k];
  if (k==="med") return mindGoal();
  if (k==="waterL") return (Number(Store.settings.waterGoal)||3000)/1000;
  if (k==="waterRestL") return (Number(Store.settings.waterRest)||2500)/1000;
  return habTarget(k);
}
async function tgSet(k, v){
  if (k==="wt") return Store.setSettings({wtGoal: v});
  if (k==="park") return Store.setSettings({parkTarget: v});
  if (k==="bed" || k==="up") return Store.setSettings({sleepTargets: Object.assign({}, Store.settings.sleepTargets||{}, {[k]: v})});
  if (k==="med") return Store.setSettings({mindGoal: v});
  if (k==="waterL") return Store.setSettings({waterGoal: Math.round(v*1000)});
  if (k==="waterRestL") return Store.setSettings({waterRest: Math.round(v*1000)});
  return Store.setSettings({habitTargets: Object.assign({}, Store.settings.habitTargets||{}, {[k]: v})});
}
const tgOut = (r, v) => v==null ? "–" : r.clock ? clock12(v).replace(/ (am|pm)$/, "<small> $1</small>") : `${esc(String(v))}${r.u?`<small> ${esc(r.u)}</small>`:""}`;
function targetsList(life){
  let h = "", g = null;
  TG_ROWS.filter(r => !r.life === !life).forEach(r => {
    if (r.g !== g){ h += `${g!=null?"</div>":""}${r.g?`<span class="label">${esc(r.g)}</span>`:""}<div class="tglist">`; g = r.g; }
    const sub = r.k==="park" ? ` <small class="muted">${parkDays()} done</small>` : "";
    h += `<div class="tgrow"><span>${esc(r.t)}${sub}</span><div class="tgstep"><button type="button" data-act="tgstep" data-k="${r.k}" data-d="-1" aria-label="Lower ${esc(r.t)}">−</button><output id="tg-${r.k}" class="num">${tgOut(r, tgVal(r.k))}</output><button type="button" data-act="tgstep" data-k="${r.k}" data-d="1" aria-label="Raise ${esc(r.t)}">+</button></div></div>`;
  });
  return h + "</div>";
}
document.addEventListener("change", e => { if (e.target && e.target.id==="set-start") setProgStart(e.target.value).then(() => { const i = $("#set-start"); if (i) i.value = ymd(START); }); });
function settingsHtml(){
  let h = "";
  h += `<section class="card stack"><h3 class="t22">Backup</h3><div class="small muted">${Store.settings.lastBackup?`Last backup: ${esc(fmtDow(new Date(Store.settings.lastBackup)))}`:"No backup yet"}</div>
    <div class="row wrap"><button class="btn sm primary" data-act="backup">Save backup file</button><label class="btn sm ghost" for="restore-file">Restore from file</label><input id="restore-file" type="file" accept=".txt,.json,text/plain,application/json" hidden></div><div id="restorebox"></div></section>
    ${mottosCard()}<section class="card stack"><h3 class="t22">Program</h3><div class="field" style="margin:0"><label for="set-start">Program Start</label><input id="set-start" type="date" value="${esc(ymd(START))}"></div></section><section class="card stack"><h3 class="t22">Safety Copies</h3><div id="snaplist" class="stack g6"></div></section>`;
  h += exportCard();
  h += `<div class="small muted tc">Version ${esc(APP_VERSION.replace(/^dh-v/,""))}</div>`;
  return h;
}
function openSettings(){ openSheet(`<div class="sheethead"><div><span class="label">App</span><h2 class="t30">Settings</h2></div>${closeBtn}</div>${settingsHtml()}`); fillSnapList(); }

/* ============ Overlays: preview, quick log, benchmarks ============ */
const overlay = $("#overlay");
function closeOverlay(){ if (typeof breathStop==="function") breathStop(); overlay.innerHTML = ""; document.body.style.overflow = ""; }
function openSheet(html){ overlay.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="in">${html}</div></div>`; document.body.style.overflow = "hidden"; overlay.querySelector(".sheet").scrollTop = 0; }
const closeBtn = `<button class="iconbtn" data-act="close" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;

let previewSets = null;
/* workout preview, then the skills-day extras */
function openPreview(L){ openPreviewBase(L); previewResetBtn(L); previewSkillsPick(L); }
function openPreviewBase(L){
  const c = current();
  const ctx = ctxOf(c);
  if (L==="I"){
    const sug = ivSuggest(c); const k = ivSel || sug; const pr = IV_PRESETS[k]; const mins = Math.round(ivSteps(k).reduce((a,x)=>a+(x.secs||0),0)/60);
    openSheet(`<div class="sheethead" data-plate="interval"><div><span class="label">Conditioning</span><h2 class="t30">${INTERVALS.name}</h2></div>${closeBtn}</div>
      <div class="banner warn m0"><div>${esc(IV_SAFE)}</div></div>
      <div class="card stack g6">${Object.entries(IV_PRESETS).filter(([kk,v])=>!v.hidden || kk===k).map(([kk,v])=>`<button type="button" class="check" data-act="ivsel" data-k="${kk}" aria-pressed="${kk===k}"><span class="box">✓</span><span class="plain"><b>${esc(v.name)}</b>${kk===sug?` <span class="small" style="color:var(--good)">suggested this week</span>`:""}<br><span class="small muted">${esc(v.sub)}</span></span></button>`).join("")}</div>
      <div class="card"><b>${esc(pr.name)}</b> · about ${mins} min<div class="small muted">${pr.where?`<b>${esc(pr.where)}</b> `:""}${esc(pr.why)} Warm-up and cool-down spins are built in.</div></div>
      <button class="btn primary block" data-act="start" data-w="I">Start interval timer</button>
      <button class="btn ghost block" data-act="quicklog" data-w="I">Log without timer</button>`);
    return;
  }
  if (L==="S"){
    const sk = skillsFor(ctx);
    if (!sk){ openSheet(`<div class="sheethead"><h2 class="t30">Skills session</h2>${closeBtn}</div><p class="muted">No skills session this week.</p><button class="btn ghost block" data-act="quicklog" data-w="S">Log a skills ride</button>`); return; }
    openSheet(`<div class="sheethead" data-plate="skills"><div><span class="label">${esc(planLabel(c))} · on the bike</span><h2 class="t30">${SKILLS_DEF.name}</h2></div>${closeBtn}</div>
      <p class="muted m0">${esc(SKILLS_DEF.blurb)} ${esc(sk.where)}</p>
      <div class="card"><div class="station"><span class="n">W</span><div><span class="label">Warm-up · 5 to 8 min</span><h4>Easy riding, then 4 attack-position efforts</h4><p>Chin over the stem, hinged at the hips, elbows out, heels down</p></div></div>
      <div class="station"><span class="n">V</span><div><span class="label">Vision · ~8 min</span><h4>${esc(sk.vision.name)}</h4><p>${esc(sk.vision.detail)}</p><span class="tgt">${esc(sk.vision.target)}</span></div></div>
      ${sk.drills.map((d,i)=>`<div class="station"><span class="n">${i+1}</span><div><span class="label">Drill ${i+1} · ~10 min</span><h4>${esc(d.name)}</h4><p>${esc(d.detail)}</p><span class="tgt">${esc(d.target)}</span></div></div>`).join("")}
      ${sk.starts?`<div class="station"><span class="n">S</span><div><span class="label">Race starts · ~5 min</span><h4>${esc(RACE_STARTS.name)}</h4><p>${esc(RACE_STARTS.detail)}</p><span class="tgt">${esc(RACE_STARTS.target)}</span></div></div>`:""}
      <div class="station"><span class="n">A</span><div><span class="label">Apply it · 5 to 10 min</span><h4>Ride it for real</h4><p>A loop, pump track or trail section using this week's skill. Film 2 or 3 reps and watch them before you leave.</p></div></div></div>
      <div class="small muted">${sk.season ? "" : `These drills run for weeks ${Math.floor((c.week-1)/2)*2+1} and ${Math.floor((c.week-1)/2)*2+2} of the phase.`}</div>
      <button class="btn primary block" data-act="start" data-w="S">Start skills session</button>
      <button class="btn ghost block" data-act="quicklog" data-w="S">Log without timer</button>`);
    return;
  }
  const def = workoutDef(L, ctx);
  const fin = finFor(L, ctx);
  const pairs = c.phase!==1;
  const base = pairs ? setsFor(ctx) : null;
  if (previewSets==null || previewSets.L!==L) previewSets = {L, n:base};
  ctx.sets = previewSets.n;
  const neckAfter = (L==="C" && c.phase!==3) || c.phase==="M";
  const neckWarm = L==="A" && c.phase===3;
  let h = `<div class="sheethead" data-plate="str"><div><span class="label">${esc(planLabel(c))}</span><h2 class="t30">Workout ${L==="AC"?"A+C":L}: ${esc(def.name)}</h2></div>${closeBtn}</div>
  <div class="row between wrap g8"><div class="small muted grow0">${esc(def.blurb)}</div><div class="seg" role="group" aria-label="Where"><button data-act="where" data-w="${L}" data-v="home" aria-pressed="${!ctx.gym}">Home</button><button data-act="where" data-w="${L}" data-v="gym" aria-pressed="${!!ctx.gym}">Gym</button></div></div>
  ${nigglePreview(def, ctx)}
  <div class="card stack"><div class="row between wrap"><div><span class="label">Main block</span><div class="fw7">${esc(formatLine(ctx))}</div></div>
  ${pairs && c.week===5 ? `<div class="seg" role="group" aria-label="Sets per pair">${[3,4].map(n=>`<button data-act="sets" data-n="${n}" aria-pressed="${previewSets.n===n}">${n}</button>`).join("")}</div>` : ""}</div>
  ${pairs ? `<div class="small muted">Pair 1 is moves 1 and 2, pair 2 is moves 3 and 4. A set of each, then rest. Aim for 5 to 8 hard reps, or 3 to 5 crisp jumps.</div>` : `<div class="small muted">All four moves back to back, ${P1.rounds[c.week-1]} times. Count your reps; the app asks during each rest.</div>`}
  ${c.deload ? `<div class="banner warn"><div><strong>Deload week:</strong> lighter, no jumps.${pairs?(ctx.gym?" Lighter weights.":" Lighter backpack."):""}</div></div>` : ""}
  </div>
  <div class="card"><span class="label">Warm-up · 5 min${neckWarm?" + neck":""}</span><div class="small muted" style="margin-top:4px">${warmupList(hasBar(ctx), ctx.gym).map(w=>esc(w[0])).join(", ")}, then 2 min of tennis-ball reaction catches${neckWarm?". Then neck isometrics.":"."}</div></div>
  <div class="card"><div class="stack" style="gap:0">`;
  def.st.forEach((st,i) => {
    const mv = moveFor(st, ctx); const last = lastFor(st.k, mv.move);
    h += `<div class="station"><span class="n">${i+1}</span><div><span class="label">${esc(st.label)}${mv.load && c.phase!==1 && !ctx.gym?" · Backpack Or Dumbbells":""}</span><h4>${esc(mv.move)}</h4><p>${esc(mv.detail)}</p>${mv.demo?`<p><a href="${esc(mv.demo)}" target="_blank" rel="noopener">Watch a demo</a></p>`:""}<span class="tgt">${esc(mv.target)}${pairs?(mv.uni&&mv.ps?` per set · ${mv.ps}s each side`:" per set"):c.phase===1?(mv.uni?` · ${Math.min(P1.work[c.week-1],mv.cap||999)}s each side`:` in ${P1.work[c.week-1]}s`):""}</span>${mv.limit && mv.limit.weeks.includes(c.week)?`<div class="last">Weeks 1–2: 2 sets only</div>`:""}${last?`<div class="last">Last time (${esc(fmtD(parseYmd(last.date)))}): <b>${esc(summarize(last.entries))}</b></div>`:""}</div></div>`;
  });
  h += `</div></div>
  <div class="card"><span class="label">Finisher · 4 min</span><div style="font-weight:700;margin-top:2px">${esc(fin.title)}</div>${/ttack/.test(JSON.stringify(fin.steps))?`<div class="small" style="margin-top:4px"><a href="https://www.bikeradar.com/advice/skills/mtb-attack-position/" target="_blank" rel="noopener">How to hold the attack position</a>. Check it side-on in a mirror or a phone video.</div>`:""}${neckAfter?`<div class="small muted">Then neck isometrics, about 2 min: press and resist front, back, each side, 10s each, 2 rounds at half effort.</div>`:""}</div>
  <div class="small muted">Finish each set feeling you could do 2 more good reps. Joint pain (not muscle burn) means switch to the easier version.</div>
  <button class="btn primary block" data-act="start" data-w="${L}">Start · 20–30 min</button>
  <button class="btn ghost block" data-act="startmini" data-w="${L}">Low energy? 10-minute version</button>
  <button class="btn ghost block" data-act="startbw" data-w="${L}">No gear? Bodyweight circuit · 12 min</button>
  <button class="btn ghost block" data-act="quicklog" data-w="${L}">Log without timer</button>`;
  openSheet(h);
}

function openQuickLog(L, date, editId){ openActivity({w:L, date, editId}); }
/* ============ Activities (any training, not just the program) ============ */
const ACT_TYPES = [
  {k:"park", name:"Bike Park Day", tag:"Park", ride:1},
  {k:"shuttle", name:"Shuttle Day", tag:"Shuttle", ride:1},
  {k:"trail", name:"Trail Ride", tag:"Ride", ride:1},
  {k:"test", name:"Timed Test Run", tag:"Test", ride:1},
  {k:"run", name:"Run", tag:"Run"},
  {k:"hike", name:"Hike", tag:"Hike"},
  {k:"gym", name:"Gym Session", tag:"Gym"},
  {k:"other", name:"Other Training", tag:"Other"}];
const RIDE_TYPES = ACT_TYPES.filter(a=>a.ride).map(a=>a.k);
const LAP_TYPES = ["park","shuttle"]; // lift or shuttle days: laps, descent-only bike hours
const CONDS = ["Dry","Mixed","Wet","Snow"];
/* ride notes: one tap each, routed to the crew on save */
const RIDE_NOTES = [
  {k:"pump", t:"Arm Pump", g:"Body"}, {k:"cramp", t:"Cramps", g:"Body"}, {k:"legs", t:"Tired Legs", g:"Body"},
  {k:"sketchy", t:"Sketchy Moment", g:"Mind"}, {k:"hesitate", t:"Hesitated", g:"Mind"}, {k:"cleaned", t:"Cleaned a Feature", g:"Mind"}, {k:"flow", t:"Flow Day", g:"Mind"}, {k:"eyesup", t:"Eyes Up", g:"Mind"}, {k:"wheel", t:"Wheel Gazing", g:"Mind"},
  {k:"mech", t:"Mechanical", g:"Bike"}, {k:"flat", t:"Flat Tire", g:"Bike"}, {k:"crash", t:"Crash", g:"Bike"}];
const rideNotesOf = s => s ? (s.rnotes || (s.armpump ? ["pump"] : [])) : [];
function actType(k){ return ACT_TYPES.find(a=>a.k===k) || ACT_TYPES.find(a=>a.k==="other"); }
function sessionTitle(s){
  if (s.w==="X") return actType(s.act).name + (s.place ? ` · ${s.place}` : "");
  if (s.w==="I") return INTERVALS.name + (s.preset && IV_PRESETS[s.preset] ? ` · ${IV_PRESETS[s.preset].name}` : "");
  if (s.w==="S") return SKILLS_DEF.name;
  if (s.w==="AC") return MAINT.AC.name;
  return (W[s.w]||MAINT.B).name;
}
function sessionTag(s){ if (s.w==="X") return actType(s.act).tag; if (s.w==="I") return "Int"; if (s.w==="S") return "Skills"; if (s.w==="AC") return "A+C"; return s.w; }
/* session details: commute rows or the base rows, then ride debrief and confidence */
function actDetails(s){ let h = commuteDetails(s); if (h === null) h = actDetailsBase(s); return withConfidence(s, withRideDebrief(s, h)); }
function actDetailsBase(s){
  const rows = [];
  if (s.w==="X" || s.w==="S"){
    if (s.bike){ const b = Store.bikes.find(x=>x.id===s.bike); if (b) rows.push(["Bike", b.name]); }
    if (s.laps) rows.push(["Laps", s.laps]);
    if (s.time) rows.push(["Time", fmtTime(s.time)]);
    { const rn = rideNotesOf(s); if (rn.length) rows.push(["Ride notes", rn.map(k => (RIDE_NOTES.find(x=>x.k===k)||{t:k}).t).join(", ")]); }
    if (s.video) rows.push(["Video", s.video]);
    if (s.cond) rows.push(["Conditions", s.cond==="Snow or ice" ? "Snow" : s.cond]);
    if (s.rpe) rows.push(["Effort", `${s.rpe} / 10`]);
  }
  return rows.length ? `<div class="kv">${rows.map(r=>`<span>${esc(r[0])}</span><span>${esc(r[1])}</span>`).join("")}</div>` : "";
}
/* Log Activity: tap tiles, the last 3 used first */
function actTiles(sel){
  const c = current(), prog = (c.phase==="M" ? ["AC","B"] : ["A","B","C"]).concat(["S","I"]);
  const name = k => k.startsWith("mind:") ? mindType(k.slice(5)).t : ACT_TYPES.some(a=>a.k===k) ? actType(k).name.replace(/ \(e-cargo\)$/,"").replace(/, 20 min$/,"") : k==="S" ? "Skills Session" : k==="I" ? "Bike Intervals" : `Workout ${k==="AC"?"A+C":k}`;
  const icon = k => k.startsWith("mind:") ? "mind" : ACT_TYPES.some(a=>a.k===k) ? (ACT_ICO[k]||"other") : letterIco(k);
  const tile = k => `<button type="button" class="acttile" data-at="${esc(k)}" aria-pressed="${k===sel}">${ico(icon(k), 22)}<span>${esc(name(k))}</span></button>`;
  const used = Store.sessions.slice().sort(byDate).map(x => x.w==="X" ? x.act : x.w).concat((Store.mind||[]).slice().sort(byDate).map(m => "mind:"+m.type));
  const recent = [...new Set(used)].filter(k => k && (ACT_TYPES.some(a=>a.k===k) || prog.includes(k) || k.startsWith("mind:"))).slice(0, 3);
  const ride = ACT_TYPES.filter(a=>a.ride).map(a=>a.k), other = ACT_TYPES.filter(a=>!a.ride).map(a=>a.k);
  const mind = MIND_TYPES.filter(m=>m.k!=="reset" && !m.old).map(m=>"mind:"+m.k);
  const grp = (t, ks) => ks.length ? `<div class="stack g6"><span class="label">${t}</span><div class="acttiles">${ks.map(tile).join("")}</div></div>` : "";
  return `<div id="ac-tiles" class="stack g12">${recent.length ? grp("Recent", recent) : ""}${grp("Ride", ride)}${grp("Train", other)}
    <details class="ref"><summary>Mind And Program</summary><div class="stack" style="gap:12px;margin-top:10px">${grp("Mind", mind)}${grp("Program", prog)}</div></details></div>`;
}
/* Log Activity: commutes go to their own sheet; otherwise the base form, then bike chips, confidence and the Setup Testing link */
function openActivity(o){ if (acIsCommute(o)) return openCommute(o); openActivityBase(o); acCommuteSwitch(o); acBikeChips(o); acConfidence(o); acSetupTestLink(o); }
function openActivityBase(o){
  const c = current();
  const ex = o.editId ? Store.sessions.find(x=>x.id===o.editId) : null;
  const progOpts = (c.phase==="M" ? ["AC","B"] : ["A","B","C"]).concat(["S","I"]);
  const lastAct = Store.sessions.filter(x => x.w==="X" && !["commute","ptest"].includes(x.act)).sort(byDate)[0];
  const sel = ex ? (ex.w==="X" ? ex.act : ex.w) : (o.w || (lastAct ? (lastAct.w==="X" ? lastAct.act : lastAct.w) : "park"));
  const bikes = Store.bikes.filter(b=>!b.retired);
  const st = {rpe: ex ? ex.rpe||null : null, cond: ex ? ex.cond||null : null};
  const optLabel = x => x==="I" ? "Bike intervals" : x==="S" ? "Skills session (on the bike)" : `Workout ${x==="AC"?"A+C":x}: ${workoutDef(x,{phase:c.phase}).name}`;
  openSheet(`<div class="sheethead"><div><span class="label">${ex?"Edit":"Add to log"}</span><h2 class="t30">${ex?"Edit activity":"Log activity"}</h2></div>${closeBtn}</div>
    <form id="actform" class="stack">
      ${ex ? "" : actTiles(sel)}<div class="field" ${ex ? "" : "hidden"}><label for="ac-type">What Did You Do?</label><select id="ac-type">
        <optgroup label="Riding and other training">${ACT_TYPES.map(a=>`<option value="${a.k}" ${a.k===sel?"selected":""}>${esc(a.name)}</option>`).join("")}</optgroup>
        <optgroup label="Mind">${MIND_TYPES.filter(m=>m.k!=="reset" && !m.old).map(m=>`<option value="mind:${m.k}">${esc(m.t)}</option>`).join("")}</optgroup>
        <optgroup label="Program session done without the timer">${progOpts.map(x=>`<option value="${x}" ${x===sel?"selected":""}>${esc(optLabel(x))}</option>`).join("")}</optgroup></select></div>
      <div class="grid2"><div class="field"><label for="ac-date">Date</label><input id="ac-date" type="date" value="${esc(ex?ex.date:(o.date||ymd(new Date())))}" max="${ymd(addDays(new Date(), 1))}"></div>
        <div class="field"><label for="ac-dur">Minutes</label><input id="ac-dur" type="number" inputmode="numeric" min="0" step="5" value="${ex&&ex.dur?Math.round(ex.dur/60):""}" placeholder="e.g. 90"></div></div>
      <div id="ac-ride" class="stack">
        ${bikes.length ? `<div class="field"><label for="ac-bike">Bike</label><select id="ac-bike"><option value="">None</option>${bikes.map(b=>`<option value="${esc(b.id)}" ${(ex?ex.bike:bikes[0].id)===b.id?"selected":""}>${esc(b.name)}</option>`).join("")}</select></div>` : ``}
        <div class="grid2"><div class="field"><label for="ac-place">Trail or park</label><input id="ac-place" type="text" maxlength="60" value="${esc(ex?ex.place||"":"")}" placeholder="e.g. Local trail"></div>
          <div class="field" id="ac-lapsf"><label for="ac-laps">Laps</label><input id="ac-laps" type="number" inputmode="numeric" min="0" value="${esc(ex?ex.laps||"":"")}"></div>
          <div class="field" id="ac-timef"><label for="ac-time">Time (m:ss)</label><input id="ac-time" type="text" inputmode="decimal" maxlength="9" placeholder="1:42.5" value="${esc(ex&&ex.time?fmtTime(ex.time):"")}"></div></div>
        <div class="field" id="ac-videof"><label for="ac-video">Video link (optional)</label><input id="ac-video" type="url" maxlength="300" placeholder="Paste a Google Photos or YouTube link" value="${esc(ex?ex.video||"":"")}"></div>
        <div class="field"><label>Ride Notes</label><div class="daychips" id="ac-rnotes">${RIDE_NOTES.map(x=>`<button type="button" data-rn="${x.k}" aria-pressed="${rideNotesOf(ex).includes(x.k)}">${esc(x.t)}</button>`).join("")}</div></div>
        <div class="field"><label>Conditions</label><div class="daychips" id="ac-cond">${CONDS.map(x=>`<button type="button" data-cond="${x}" aria-pressed="${st.cond===x || (x==="Snow" && st.cond==="Snow or ice")}">${x}</button>`).join("")}</div></div>
      </div>
      <div class="field"><label>Effort, 1 (easy) to 10 (all out)</label><div class="rpe" id="ac-rpe">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button type="button" data-rpe="${n}" aria-pressed="${st.rpe===n}">${n}</button>`).join("")}</div></div>
      <div class="field"><label for="ac-notes">Notes</label><textarea id="ac-notes" placeholder="How it went, what you worked on, anything that hurt">${esc(ex?ex.notes||"":"")}</textarea></div>
      <button class="btn primary block" type="submit">${ex?"Save changes":"Save to log"}</button>
    </form>`);
  const typeSel = $("#ac-type");
  const sync = () => { const v = typeSel.value; const ride = RIDE_TYPES.includes(v) || v==="S"; { const rp = $("#ac-rpe"); if (rp) rp.closest(".field").hidden = v.startsWith("mind:"); } $("#ac-ride").hidden = !ride; $("#ac-lapsf").hidden = !LAP_TYPES.includes(v); $("#ac-timef").hidden = v!=="test"; $("#ac-videof").hidden = v!=="test"; const pl = $("#ac-place"); if (pl) pl.placeholder = v==="test" ? "Section name, e.g. Top rock garden" : "e.g. Local trail"; };
  typeSel.addEventListener("change", sync); sync();
  const tiles = $("#ac-tiles");
  if (tiles){
    tiles.addEventListener("click", e => { const b = e.target.closest("[data-at]"); if (!b) return; typeSel.value = b.dataset.at; tiles.querySelectorAll("[data-at]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.at===typeSel.value))); typeSel.dispatchEvent(new Event("change")); });
    typeSel.addEventListener("change", () => { // the last bike and conditions used for this kind of activity
      const last = Store.sessions.filter(x => (x.w==="X" ? x.act : x.w)===typeSel.value).sort(byDate)[0]; if (!last) return;
      if (last.bike){ const chip = overlay.querySelector(`#ac-bikechips [data-bk="${CSS.escape(last.bike)}"]`); if (chip && chip.getAttribute("aria-pressed")!=="true") chip.click(); }
      if (last.cond && !st.cond){ const cb = overlay.querySelector(`[data-cond="${CSS.escape(last.cond==="Snow or ice"?"Snow":last.cond)}"]`); if (cb) cb.click(); }
    });
  }
  overlay.querySelectorAll("[data-rn]").forEach(b => b.addEventListener("click", () => b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed")!=="true"))));
  overlay.querySelectorAll("[data-rpe]").forEach(b => b.addEventListener("click", () => { st.rpe = Number(b.dataset.rpe); overlay.querySelectorAll("[data-rpe]").forEach(x=>x.setAttribute("aria-pressed", String(x===b))); }));
  overlay.querySelectorAll("[data-cond]").forEach(b => b.addEventListener("click", () => { st.cond = st.cond===b.dataset.cond ? null : b.dataset.cond; overlay.querySelectorAll("[data-cond]").forEach(x=>x.setAttribute("aria-pressed", String(x.dataset.cond===st.cond))); }));
  $("#actform").addEventListener("submit", async e => {
    e.preventDefault();
    if (typeSel.value.startsWith("mind:")){ const k = typeSel.value.slice(5); const date = $("#ac-date").value || ymd(new Date()); try { await Store.put("mind", {date, type:k, min:Number($("#ac-dur").value)||mindType(k).min, note:$("#ac-notes").value.trim(), savedAt:Date.now()}); closeOverlay(); toast(`${mindType(k).t} logged`); } catch(err){ toast("Couldn't save. Try again."); } return; }
    const v = typeSel.value, date = $("#ac-date").value || ymd(new Date());
    const wk = Math.max(0, Math.floor(dayIdx(parseYmd(date))/7) + (Store.settings.offset||0));
    const isAct = ACT_TYPES.some(a=>a.k===v);
    const ride = RIDE_TYPES.includes(v) || v==="S";
    const mins = Number($("#ac-dur").value)||0;
    const doc = Object.assign({}, ex||{}, {w: isAct ? "X" : v, act: isAct ? v : null, date, wk, quick:true, entries: ex ? ex.entries||[] : [], dur: mins*60,
      rpe: st.rpe, notes: $("#ac-notes").value.trim(), savedAt: ex ? ex.savedAt : Date.now()});
    if (ride){ const bs = $("#ac-bike"); doc.bike = bs ? bs.value||null : null; doc.place = $("#ac-place").value.trim()||null; doc.laps = LAP_TYPES.includes(v) ? (Number($("#ac-laps").value)||null) : null; doc.cond = st.cond; doc.time = v==="test" ? parseTime($("#ac-time").value) : null; doc.video = v==="test" ? ($("#ac-video").value.trim()||null) : null; doc.rnotes = [...overlay.querySelectorAll("[data-rn][aria-pressed=\"true\"]")].map(b=>b.dataset.rn); doc.armpump = doc.rnotes.includes("pump"); }
    else { doc.bike = null; doc.place = null; doc.laps = null; doc.cond = null; doc.rnotes = []; doc.armpump = false; }
    try { const sid = await Store.put("sessions", doc); closeOverlay(); toast(ex ? "Changes saved" : "Saved to your log"); routeRideNotes(Object.assign({}, doc, {id:sid}), rideNotesOf(ex)); }
    catch(err){ toast("Couldn't save. Check your connection and try again."); }
  });
}

/* ============ Calendar ============ */
const DEFAULT_DAYS = {str:[2,4,6], skills:0, iv:[3]}; // A Tue, C Thu, B Sat, skills Sun, interval commute Wed
function trainDays(){ return Object.assign({}, DEFAULT_DAYS, (Store.settings.commuteV1 && Store.settings.days)||{}); }
function planWkFor(d){ return Math.max(0, Math.floor(dayIdx(d)/7) + (Store.settings.offset||0)); }
function basePlanned(d){
  if (dayIdx(d) < 0) return [];
  const td = trainDays(); const wk = planWkFor(d); const p = planAt(wk);
  const ctx = ctxOf(p);
  const items = [];
  const calWkStart = addDays(START, Math.floor(dayIdx(d)/7)*7);
  const strDates = []; for (let i=0;i<7;i++){ const x = addDays(calWkStart, i); if (td.str.includes(x.getDay())) strDates.push(ymd(x)); }
  const letters = lettersOf(p);
  const idx = strDates.indexOf(ymd(d));
  // no strength in the 48 hours before an A race, or the 3 days before a B race (race days included)
  const clear = x => !racesSorted().some(r => { const n = Math.round((parseYmd(r.date) - x)/86400000); return (n>=0 && n<=(r.pri==="B"?3:2)) || (ymd(x)>=r.date && ymd(x)<=raceDay(r)); });
  const order = letters.length===3 ? [letters[0], letters[2], letters[1]] : letters; // A, C, B: legs on the no-commute Tuesday
  if (p.bRace){ // B race week: sessions on the clear days furthest apart (earliest and latest)
    const days = Array.from({length:7}, (_,k) => addDays(calWkStart, k)).filter(clear);
    const pick = order.length===1 ? days.slice(0,1) : days.length > 1 ? [days[0], days[days.length-1]] : days;
    const i = pick.findIndex(x => ymd(x)===ymd(d)); if (i>=0 && order[i]) items.push({L:order[i], wk});
  } else if (idx>=0 && idx<order.length && clear(d)) items.push({L:order[idx], wk});
  if (d.getDay()===td.skills && skillsFor(ctx)) items.push({L:"S", wk});
  if ((td.iv||[]).includes(d.getDay()) && (wk>=5)) items.push({L:"I", wk, opt:1});
  return items;
}
function plannedFor(d){
  const key = ymd(d); const mv = Store.settings.moved || {};
  let items = basePlanned(d).filter(it => !mv[`${key}|${it.L}`]);
  Object.entries(mv).forEach(([k,to]) => { if (to===key){ const [from,L] = k.split("|"); const orig = basePlanned(parseYmd(from)).find(x=>x.L===L); if (orig) items.push(Object.assign({}, orig, {from})); } });
  return items;
}
// Weekly Gravity Ride: off-season any steep ride on any bike counts; in race season it's a DH-bike day on the race bike
const CORE_RIDES = ["trail","park","shuttle"];
const gravPark = wk => { const f = firstRaceWk(); return f == null ? planAt(wk).phase==="M" : wk - (Store.settings.offset||0) > f; };
function rideDone(wk){ return !!rideSess(wk); }
function rideSess(wk){ const park = gravPark(wk), rb = park ? mainBike() : null; return Store.sessions.find(s => s.wk===wk && (s.w==="S" || (s.w==="X" && (CORE_RIDES.includes(s.act) || (!park && s.act==="test")) && (!rb || !s.bike || s.bike===rb.id)))); }
const gravSub = wk => gravPark(wk) ? "1.5 to 2.5 h · DH Bike" : "1.5 to 2.5 h";
function doneSess(it){ return it.L==="S" ? rideSess(it.wk) : Store.sessions.find(s => s.w===it.L && s.wk===it.wk); }
function isDone(it){ return !!doneSess(it); }
// a planned session done on another day shows on the day it was logged, not on its planned day
const doneElsewhere = (it, k) => { const s = doneSess(it); return !!s && s.date !== k; };
const planIco = L => L==="S" ? "trail" : letterIco(L);
let calMonth = null, calSel = null;
let planView = lsGet("dh-planview", "week"), planWkOff = 0;
const planSeg = () => `<div class="pghead">${slashTtl("Plan")}<div class="seg" role="tablist" style="display:flex">${[["week","Week"],["month","Month"],["history","History"]].map(([v,t])=>`<button data-act="planview" data-v="${v}" aria-pressed="${planView===v}">${t}</button>`).join("")}</div></div>`;
/* Plan tab, then the season bar and grid (not on History) */
function renderCal(c){ renderCalBase(c); if (planView!=="history") view.insertAdjacentHTML("beforeend", phaseLineCard(c) + seasonGridCard(c)); }
function renderCalBase(c){
  if (planView==="history") return renderHistory();
  if (planView !== "month") return renderWeekPlan(c);
  const today = new Date();
  if (!calMonth){ const base = dayIdx(today) < 0 ? START : today; calMonth = new Date(base.getFullYear(), base.getMonth(), 1); }
  if (!calSel) calSel = ymd(dayIdx(today) < 0 ? START : today);
  const first = calMonth; const startGrid = addDays(first, -((first.getDay()+6)%7));
  const tk = ymd(today);
  let h = planSeg() + `<div class="calhead"><button class="iconbtn" data-act="calmonth" data-d="-1" aria-label="Previous month"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg></button>
    <h2>${MON[first.getMonth()]} ${first.getFullYear()}</h2>
    <button class="iconbtn" data-act="calmonth" data-d="1" aria-label="Next month"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg></button></div>
  <div class="calgrid">${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(x=>`<span class="dh">${x}</span>`).join("")}`;
  for (let i=0;i<42;i++){
    const d = addDays(startGrid, i); const k = ymd(d);
    if (i>=35 && d.getMonth()!==first.getMonth()) break;
    const pl = plannedFor(d).filter(it => !doneElsewhere(it, k));
    const acts = Store.sessions.filter(s=>s.date===k && (s.w==="X"));
    const progDone = Store.sessions.filter(s=>s.date===k && s.w!=="X");
    const chips = pl.map(it => `<span class="pill ${isDone(it)?"done":(k<tk?"miss":"")}">${ico(planIco(it.L), 12)}</span>`).join("")
      + progDone.filter(s=>!pl.some(it=>it.L===s.w)).map(s=>`<span class="pill done">${ico(sessIco(s), 12)}</span>`).join("")
      + acts.map(s=>`<span class="pill act">${ico(sessIco(s), 12)}</span>`).join("")
      + extraPlans(k).filter(x=>!extraDone(x)).map(x=>`<span class="pill ${k<tk?"miss":""}">${ico(planActIco(x.act), 12)}</span>`).join("")
      + racesSorted().filter(r => k>=r.date && k<=raceDay(r)).map(r=>`<span class="pill race">${ico("race", 12)}</span>`).join("");
    h += `<button class="cday ${d.getMonth()!==first.getMonth()?"out":""} ${k===tk?"today":""} ${k===calSel?"sel":""}" data-act="calday" data-date="${k}" aria-label="${esc(fmtDow(d))}"><span class="dn">${d.getDate()}</span><span class="ch">${chips}</span></button>`;
  }
  h += `</div>`;
  // selected day
  h += dayCardHtml(calSel);
  // training days
  const td = trainDays();
  const dayBtns = (field, multi) => [1,2,3,4,5,6,0].map(n => `<button type="button" data-act="setday" data-field="${field}" data-n="${n}" aria-pressed="${multi ? (td[field]||[]).includes(n) : td[field]===n}">${DOW[n]}</button>`).join("");
  h += `<details class="ref card"><summary>Training days</summary>
    <div class="stack mt10">
      <div class="field"><label>Strength days (pick 3, not back to back)</label><div class="daychips">${dayBtns("str",1)}</div>${td.str.length!==3?`<div class="small" style="color:var(--warn)">Pick exactly 3 days. You have ${td.str.length}.</div>`:""}</div>
      <div class="field"><label>Skills ride</label><div class="daychips">${dayBtns("skills",0)}</div></div>
      <div class="field"><label>Interval commute day (from program week 6)</label><div class="daychips">${dayBtns("iv",1)}</div></div>
      ${Object.keys(Store.settings.moved||{}).length?`<button class="linkbtn" data-act="clearmoves">Undo all moved sessions</button>`:""}
    </div></details>`;
  view.innerHTML = h;
}
/* Extra planned rides and activities, added by the rider to one day (settings.plans) */
const PLAN_ACTS = [["trail","Gravity Ride"],["park","Bike Park Day"],["shuttle","Shuttle Day"],["S","Skills Session"],["run","Run"],["hike","Hike"],["gym","Gym Session"],["mobility","Mobility"],["other","Other Training"]];
const planActName = a => (PLAN_ACTS.find(x=>x[0]===a)||[0,"Activity"])[1];
const planActIco = a => a==="S" ? "trail" : (ACT_ICO[a] || "other");
const extraPlans = k => (Store.settings.plans||[]).filter(x => x.date===k);
const extraDone = x => Store.sessions.some(s => s.date===x.date && (x.act==="S" ? s.w==="S" : s.w==="X" && s.act===x.act));
function dayCardHtml(k, compact){
  const d = parseYmd(k), tk = todayKey();
  const pl = plannedFor(d).filter(it => !doneElsewhere(it, k)), ex = extraPlans(k);
  const daySessions = Store.sessions.filter(s=>s.date===k), races = racesSorted().filter(r => k>=r.date && k<=raceDay(r));
  let h = `<section class="card stack${compact?" dayc":""}${k===tk?" today":""}"><div class="row between"><h3 class="${compact?"t18":"t22"}">${esc(fmtDow(d))}</h3><div class="row g6">${k>=tk?`<button class="btn sm ghost" data-act="planadd" data-date="${k}">+ Plan</button>`:""}${k<=tk?`<button class="btn sm ghost" data-act="quicklog" data-date="${k}">+ Log</button>`:""}</div></div><div>`;
  races.forEach(r => { h += `<div class="dayitem"><span class="tag race">${ico("race")}</span><div class="grow"><b>${esc(r.name)}</b> ${regChip(r)}<div class="small muted">${esc(r.venue||"")}</div></div><button class="btn sm ghost" data-act="raceedit" data-id="${esc(r.id)}">Edit</button></div>`; });
  if (!pl.length && !ex.length && !daySessions.length && !races.length) h += `<div class="small muted">${compact?"Rest":"Nothing planned."}</div>`;
  pl.forEach(it => {
    const done = isDone(it);
    const nm = it.L==="S" ? "Gravity Ride" : it.L==="I" ? INTERVALS.name+" (optional)" : `Workout ${it.L==="AC"?"A+C":it.L}: ${workoutDef(it.L,{phase:planAt(it.wk).phase}).name}`;
    h += `<div class="dayitem"><span class="tag ${done?"done":""}">${ico(planIco(it.L))}</span><div class="grow"><b>${esc(nm)}</b><div class="small muted">${done?"Done":"Planned"}${it.from?` · moved from ${esc(fmtD(parseYmd(it.from)))}`:""}</div></div>
      ${done?"":`<div class="row g6">${k<=tk?(it.L==="S"?`<button class="btn sm primary" data-act="logride">Log Ride</button>`:`<button class="btn sm primary" data-act="calstart" data-w="${it.L}" data-wk="${it.wk}">Start</button>`):""}<button class="btn sm ghost" data-act="calmove" data-w="${it.L}" data-from="${esc(it.from||k)}" data-day="${k}">Move</button></div>`}</div>`;
  });
  ex.forEach(x => { const done = extraDone(x);
    h += `<div class="dayitem"><span class="tag ${done?"done":""}">${ico(planActIco(x.act))}</span><div class="grow"><b>${esc(planActName(x.act))}</b><div class="small muted">${done?"Done":"Planned"}</div></div>
      ${done?"":`<div class="row g6">${k<=tk?`<button class="btn sm primary" data-act="quicklog" data-w="${esc(x.act)}" data-date="${k}">Log</button>`:""}<button class="btn sm ghost" data-act="pmove" data-id="${esc(x.id)}" data-day="${k}">Move</button><button class="btn sm ghost" data-act="premove" data-id="${esc(x.id)}" aria-label="Remove">✕</button></div>`}</div>`; });
  daySessions.filter(s=>!pl.some(it=>it.L===s.w)).forEach(s => {
    h += `<div class="dayitem"><span class="tag ${s.w==="X"?"act":"done"}">${ico(sessIco(s))}</span><div class="grow"><b>${esc(sessionTitle(s))}</b><div class="small muted">${s.dur?`${Math.round(s.dur/60)} min`:"Logged"}${s.rpe?` · effort ${esc(s.rpe)}/10`:""}</div></div></div>`;
  });
  return h + `</div><div class="movebox" id="movebox-${k}"></div></section>`;
}
function renderWeekPlan(c){
  const today = new Date(), mon = addDays(today, -((today.getDay()+6)%7) + planWkOff*7);
  const wk = planWkFor(mon), p = dayIdx(mon) >= 0 ? planAt(wk) : null;
  let h = planSeg() + `<div class="calhead"><button class="iconbtn" data-act="planwk" data-d="-1" aria-label="Previous week"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg></button>
    <div class="tc"><h2 style="font-size:22px">${esc(fmtRange(mon, addDays(mon, 6)))}</h2>${p?`<div class="small muted">${esc(planLabel(p))}</div>`:""}</div>
    <button class="iconbtn" data-act="planwk" data-d="1" aria-label="Next week"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg></button></div>`;
  for (let i=0; i<7; i++) h += dayCardHtml(ymd(addDays(mon, i)), true);
  if (planWkOff) h += `<button class="linkbtn" data-act="planwk" data-d="0">This Week</button>`;
  view.innerHTML = h;
}
function openPlanAdd(k){
  const box = $(`#movebox-${k}`); if (!box) return;
  box.innerHTML = `<div class="stack mt10"><span class="label">Add To ${esc(fmtD(parseYmd(k)))}</span><div class="daychips">${PLAN_ACTS.map(([a,n])=>`<button type="button" data-act="planpick" data-date="${k}" data-v="${a}">${esc(n)}</button>`).join("")}</div></div>`;
}
function openPlanMove(id, day){
  const box = $(`#movebox-${day}`); if (!box) return; const x = (Store.settings.plans||[]).find(y=>y.id===id); if (!x) return;
  const f = parseYmd(x.date), opts = []; for (let i=-3;i<=6;i++){ if (!i) continue; const d = addDays(f, i); if (ymd(d) < todayKey()) continue; opts.push(d); }
  box.innerHTML = `<div class="stack mt10"><span class="label">Move To</span><div class="daychips">${opts.map(d=>`<button type="button" data-act="pmoveto" data-id="${esc(id)}" data-to="${ymd(d)}">${esc(fmtDow(d))}</button>`).join("")}</div></div>`;
}
async function setPlans(fn){ await Store.setSettings({plans: fn((Store.settings.plans||[]).slice())}); }
function openMove(L, from, day){
  const box = $(`#movebox-${day||from}`) || $(".movebox"); if (!box) return;
  const f = parseYmd(from); const opts = [];
  for (let i=-3;i<=6;i++){ if (!i) continue; const d = addDays(f, i); if (dayIdx(d) < 0) continue; opts.push(d); }
  box.innerHTML = `<div class="stack mt10"><span class="label">Move to</span><div class="daychips">${opts.map(d=>`<button type="button" data-act="domove" data-w="${L}" data-from="${esc(from)}" data-to="${ymd(d)}">${esc(fmtDow(d))}</button>`).join("")}</div>${(Store.settings.moved||{})[`${from}|${L}`]?`<button class="linkbtn" data-act="domove" data-w="${L}" data-from="${esc(from)}" data-to="">Put it back on ${esc(fmtD(f))}</button>`:""}</div>`;
}

