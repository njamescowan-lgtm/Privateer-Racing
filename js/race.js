"use strict";
/* ============ Season: races drive the plan after Apr 5 ============ */
const RACE_PRESETS = []; // races are added by the rider (or arrive in their personal import)
const calWkOf = ds => Math.floor(dayIdx(parseYmd(ds))/7);
const raceDay = r => ymd(addDays(parseYmd(r.date), (Number(r.days)||1)-1));
function racesSorted(){ return (Store.races||[]).filter(r=>r.date).slice().sort((a,b)=>a.date.localeCompare(b.date)); }
function nextRace(from){ const k = ymd(from || new Date()); return racesSorted().find(r => raceDay(r) >= k) || null; }
function daysTo(ds){ return Math.round((parseYmd(ds) - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()))/86400000); }
/* Season phases after Phase 3, built from the races: Spring Build, each other race week, Race Season stretches,
   the A race block, its taper and race, then Recovery and Off-Season. Weeks are calendar weeks from START. */
function seasonTarget(){
  const rs = racesSorted().filter(r => r.date >= ymd(START)), As = rs.filter(r => r.pri!=="B");
  return As.find(r => r.id===Store.settings.headline) || As.slice(-1)[0] || null;
}
function seasonPhases(){
  const rs = racesSorted().filter(r => r.date >= ymd(START)); if (!rs.length) return [];
  const rw = r => calWkOf(raceDay(r)), A = seasonTarget(), aw = A ? rw(A) : null, last = Math.max(aw ?? 0, ...rs.map(rw)) + 1;
  const sh = r => (r.venue || r.name).replace(/\s+(Mountain|Mtn|Bike Park|Resort)$/i, "");
  const kindOf = w => {
    if (A && w === aw + 1) return {k:"rec", name:"Recovery"};
    if (A && w > aw + 1) return {k:"off", name:"Off-Season"};
    if (A && aw - w <= 1 && w <= aw) return {k:"taper", name:`${sh(A)} Taper + Race`};
    if (A && aw - w >= 2 && aw - w <= 7) return {k:"block", name:`${sh(A)} Block`};
    const r = rs.find(x => x !== A && rw(x) === w); if (r) return {k:"race", name:`${sh(r)} (${r.pri==="B"?"B":"A"})`, id:r.id};
    return w < rw(rs[0]) ? {k:"spring", name:"Spring Build"} : {k:"summer", name:"Race Season"};
  };
  const out = [];
  for (let w = 18; w <= Math.max(last, 19); w++){ const k = kindOf(w), p = out[out.length-1];
    if (p && p.k === k.k && p.name === k.name && (k.k !== "race" || p.id === k.id)) p.to = w; else out.push(Object.assign({from:w, to:w}, k)); }
  let n = 4; out.forEach(p => { p.n = ["rec","off"].includes(p.k) ? null : n++; p.len = p.to - p.from + 1; });
  return out;
}
function seasonPhaseAt(cw){ const ps = seasonPhases(); const p = ps.find(x => cw >= x.from && cw <= x.to) || (ps.length && cw > ps[ps.length-1].to ? ps[ps.length-1] : null); return p ? Object.assign({i: Math.min(cw, p.to) - p.from + 1}, p) : null; }
// the Gravity Ride becomes a DH-bike day from the week after the first race of the season
function firstRaceWk(){ const rs = racesSorted().filter(r => r.date >= ymd(START)); return rs.length ? calWkOf(raceDay(rs[0])) : null; }
function seasonWeek(wk){
  const cw = wk - (Store.settings.offset||0);
  const rs = racesSorted().filter(r => r.date >= ymd(START));
  const rw = r => calWkOf(raceDay(r)), isA = r => r.pri!=="B";
  if (!rs.length) return {block:"maint", title:"In-Season Maintenance", letters:["AC","B"], sets:2, note:"Two short sessions a week."};
  const inWk = rs.filter(r => rw(r)===cw), inA = inWk.find(isA);
  if (inA) return {block:"race", race:inA, title:`Race Week: ${inA.name}`, letters:["AC"], sets:2, noJump:1, note:"One short session early in the week, no jumps, and nothing in the 48 hours before the race. Rehearse your race-day routine once on a ride."};
  if (inWk.length){ const r = inWk[0]; return {block:"raceB", race:r, bRace:1, title:`Race Week: ${r.name}`, letters:["AC","B"], sets:2, noJump:1, note:"Train through it: two short sessions, no jumps, nothing in the 3 days before race day."}; }
  const next = rs.find(r => rw(r) > cw), nextA = rs.find(r => isA(r) && rw(r) > cw);
  const past = rs.filter(r => rw(r) < cw);
  const out = nextA ? rw(nextA)-cw : null;
  if (out===1) return {block:"taper", race:nextA, title:`Taper for ${nextA.name}`, letters:["AC","B"], sets:2, noJump:1, note:"Two lighter sessions, no jumps. Keep rides short and sharp. Check your race info and kit list."};
  const prevA = rs.filter(r => isA(r) && rw(r)===cw-1);
  if (prevA.length) return {block:"recover", race:prevA[0], title:"Recovery Week", letters:["AC"], sets:2, noJump:1, note:`Easy week after ${prevA[0].name}: one light session and easy rides. Write your debrief while it's fresh.`};
  // A block: the 7 weeks before an A race. B races inside it are part of the run-in.
  if (nextA && out <= 7){ const lastA = past.filter(isA).map(rw); const gap = lastA.length ? rw(nextA) - Math.max(...lastA) : 99;
    if (gap >= 7){
      if (out===2) return {block:"lighter", race:nextA, title:`Sharpen for ${nextA.name}`, letters:["AC","B"], sets:2, heavy:1, note:"Phase 3 moves, 2 sets. Fresh legs for the taper."};
      return {block:"build", race:nextA, title:`Build for ${nextA.name}`, letters:["AC","B"], sets:3, heavy:1, note:`Phase 3 moves, 3 sets, and plenty of steep, rough riding. ${out} weeks to go.`}; } }
  if (!past.length && (cw - 17) % 4 === 0) return {block:"spring", race:next, title:"Spring Build", letters:["AC","B"], sets:2, heavy:1, lighter:1, note:"Lighter week: 2 sets of the Phase 3 moves."};
  if (!past.length) return {block:"spring", race:next, title:"Spring Build", letters:["AC","B"], sets:3, heavy:1, note:`Two sessions with the heavier Phase 3 moves, jumps included. Riding builds to 2 or 3 days a week, and a timed test run once a month.${next?` ${rw(next)-cw} weeks to ${next.name}.`:""}`};
  if (next) return {block:"summer", race:next, title:"Race Season", letters:["AC","B"], sets:2, note:`Between races: two short sessions to hold strength, plus park days. Next up: ${next.name}.`};
  return {block:"off", title:"Season Done", letters:["AC","B"], sets:2, note:"Two short sessions a week hold your strength until the next off-season."};
}
function ctxOf(p){ return {phase:p.phase, week:p.week, deload:p.deload, wk:p.wk, heavy:!!p.heavy, noJump:!!p.noJump, msets:p.sets||2, block:p.block, gym:atGym()}; }
function lettersOf(p){ return p.phase==="M" ? (p.letters || ["AC","B"]) : ["A","B","C"]; }
function planLabel(p){
  if (p.phase!=="M") return wkLabel(p);
  const sp = seasonPhaseAt((p.wk||0) - (Store.settings.offset||0));
  return sp ? `${sp.n?`Phase ${sp.n} · `:""}${sp.name}${sp.len>1?` · Week ${sp.i} of ${sp.len}`:""}` : (p.title || "Race Season");
}
function raceSoon(d){ const k = ymd(d||new Date()); return racesSorted().find(r => { const n = Math.round((parseYmd(r.date) - parseYmd(k))/86400000); return n>=0 && n<=2 || (k>=r.date && k<=raceDay(r)); }) || null; }

/* season skills: weighted to steep terrain and starts, but mixed so it carries over to shorter, flatter BC Cup tracks */
const SEASON_SKILLS = {where:"Local DH trails or the bike park. Shuttle or ride the lift so you're fresh for the drills. Mix the terrain: steep, flat turns and jumps.", blocks:[
  [SK("Steep chutes and slabs","Short steep section. Heels down, hips back but not behind the saddle, eyes past it. Brake before the steep, roll it on light brakes, let go at the bottom. Commit a little more each run","6 to 8 runs"),
   SK("Pedal out of turns","Flat or open turns: brake early, carry speed through, then 2 or 3 hard pedal strokes on the exit","8 to 10 turns")],
  [SK("Braking in rough terrain","Brake on the smooth patches before roots and rocks, let off over the rough. Hit roots square","6 to 8 runs"),
   SK("Mixed-section linking","Pick 3 different sections (steep, flat turns, jumps). Ride them in a different order each run, never the same one twice in a row","6 runs")],
  [SK("Race-run sims","2 or 3 timed full runs at race pace. Compare times and film them","2 to 3 runs"),
   SK("Berms vs flat turns","Berms: feet level, bike loaded. Loose flat turns: weight forward, inside foot ready","6 of each")]]};
const RACE_STARTS = {name:"Race starts", detail:"From a standstill: 2 or 3 clean, hard pedal strokes, then the first three turns at race speed. Commit from the gate. Walk back and rest between", target:"4 to 5 starts · about 5 min"};

/* interval presets */
const IV_PRESETS = {
  std:{name:"Hard efforts", sub:"6 × 45s hard, 2:30 easy between", why:"General anaerobic work for repeated hard runs.", get where(){ return `${ivClimb()[0].toUpperCase()+ivClimb().slice(1)}, in Eco or Off.`; }},
  starts:{name:"Standing-start sprints", sub:"6 × 8s from a standstill, 2 min easy between", why:"Start power: the first 10 to 15 seconds of a run predict the rest.", where:"Bike park or trail only, never in traffic."},
  bursts:{name:"Pedal bursts", sub:"2 sets of 6 × 15s hard, 45s easy, 3 min between sets", why:"Pedalling punch out of corners, where the flatter middle of a track is won.", get where(){ return `${ivClimb()[0].toUpperCase()+ivClimb().slice(1)}, in Eco or Off.`; }},
  sim3:{name:"Race sim, 3 min", sub:"3 × 3 min at race effort, 5 min easy between", why:"Short-track race length.", hidden:1, get where(){ return `${ivClimb()[0].toUpperCase()+ivClimb().slice(1)}, in Eco or Off.`; }},
  sim4:{name:"Race sim, 4 min", sub:"3 × 4 min at race effort, 6 min easy between", why:"About race-run length at most DH tracks. Hold position, pump, and pedal in bursts all the way down.", get where(){ return `${ivClimb()[0].toUpperCase()+ivClimb().slice(1)}, in Eco or Off.`; }},
  sim5:{name:"Race sim, 5 min", sub:"2 × 5 min at race effort, 6 min easy between", why:"Longer-track length. Builds the fatigue resistance a 5-minute run needs.", get where(){ return `${ivClimb()[0].toUpperCase()+ivClimb().slice(1)}, in Eco or Off.`; }},
  sim6:{name:"Race sim, 6 to 7 min", sub:"2 × 6:30 at race effort, 7 min easy between", why:"For long tracks. Pace it so the last minute is still clean.", get where(){ return `${ivClimb()[0].toUpperCase()+ivClimb().slice(1)}, in Eco or Off.`; }}};
function ivSteps(k){
  const S = []; const w = (secs, name, cue, sec, easy) => S.push({k:"work", secs, name, cue, sec, easy:easy?1:0, part:"Intervals"}); const r = (secs, name, sec) => S.push({k:"rest", secs, name, sec, part:"Intervals"});
  r(10, "Get on the bike", "Get ready");
  const long = /^sim/.test(k);
  w(long?300:180, "Easy spin", "Warm up, easy gear", "Warm-up", 1);
  if (long||k==="starts"){ for (let i=1;i<=2;i++){ w(10, "Opener", "Quick spin-up, not all out", `Warm-up · opener ${i} of 2`); r(50, "Easy spin", "Warm-up"); } }
  if (k==="starts") for (let i=1;i<=6;i++){ w(8, "Standing start", "From a standstill, cranks level, explode. 2 or 3 strokes seated-to-standing, full gas", `Sprint ${i} of 6`); r(i<6?120:180, i<6?"Roll easy, come to a stop":"Cool-down spin", i<6?`Recover · ${i} of 6 done`:"Cool-down"); }
  else if (k==="bursts") for (let s=1;s<=2;s++) for (let i=1;i<=6;i++){ w(15, "Pedal burst", "From slow speed like a corner exit. Big gear, hard and smooth", `Set ${s} · burst ${i} of 6`); r(i<6?45:(s<2?180:180), i<6?"Easy":"Set done: easy spin", i<6?`Set ${s} · recover`:(s<2?"Between sets":"Cool-down")); }
  else if (/^sim/.test(k)){ const cfg = {sim3:[3,180,300], sim4:[3,240,360], sim5:[2,300,360], sim6:[2,390,420]}[k]; const [n, len, rec] = cfg;
    for (let i=1;i<=n;i++){ w(len, "Race-run effort", "Attack position. Pedal hard for 5 to 10s out of imaginary corners, then hold position and breathe. Don't fade in the last minute", `Run ${i} of ${n}`); r(i<n?rec:180, i<n?"Easy spin":"Cool-down spin", i<n?`Recover · ${i} of ${n} done`:"Cool-down"); } }
  else for (let i=1;i<=6;i++){ w(45, "Hard", "Race-run effort", `Effort ${i} of 6`); r(i<6?150:180, i<6?"Easy spin":"Cool-down spin", i<6?`Recover · ${i} of 6 done`:"Cool-down"); }
  return S;
}
/* interval type: a race debrief decides first */
function ivSuggest(c){ return ivFromDebrief(c) || ivSuggestBase(c); }
function ivSuggestBase(c){
  if (c.phase===1 || c.phase===2) return "sim4";
  if (c.phase===3) return c.week%2 ? "sim5" : "sim4"; // build from 4 to 5 minutes in spring
  const cw = c.wk - (Store.settings.offset||0); const r = c.race || nextRace();
  if (["race","raceB","recover"].includes(c.block)) return "starts";
  if (cw%2){ if (r && Number(r.runMin)>=6) return "sim6"; if (c.block==="summer") return "sim4"; return ["spring","build","lighter","taper"].includes(c.block) || (r && Number(r.runMin)>=5) ? "sim5" : "sim4"; }
  return cw%4===0 ? "bursts" : "starts";
}
let ivSel = null;

/* training load: session effort (1 to 10) × minutes */
const FEEL_RPE = {easy:4, right:6, hard:8, pain:7};
function sessLoad(s){ const mins = (s.dur||0)/60; const e = s.rpe || FEEL_RPE[s.feel] || 5; return Math.round(mins*e); }
/* Heavy-week check: needs 3 earlier weeks with load; optional Bonus sessions never trigger it (they still count on the load chart) */
const warnLoad = wk => Store.sessions.filter(s => s.wk===wk && !(s.w==="X" && s.act==="bonus")).reduce((a,s)=>a+sessLoad(s),0);
function heavyWeek(wk){
  const prev = []; for (let w=wk-4; w<wk; w++) if (w>=0){ const l = warnLoad(w); if (l>0) prev.push(l); }
  const load = warnLoad(wk), avg = prev.length>=3 ? prev.reduce((a,b)=>a+b,0)/prev.length : 0;
  return {load, avg, heavy: !!(avg && load > avg*1.2), pct: avg ? Math.round((load/avg-1)*100) : 0};
}
function loadCard(c){
  const N = 10, end = c.wk, startWk = Math.max(0, end-N+1);
  const wks = []; for (let w=startWk; w<=end; w++) wks.push({w, load: Store.sessions.filter(s=>s.wk===w).reduce((a,s)=>a+sessLoad(s),0)});
  const max = Math.max(100, ...wks.map(x=>x.load));
  const W0 = 320, H0 = 120, bw = W0/wks.length;
  const bars = wks.map((x,i) => { const h = Math.round((x.load/max)*(H0-34)); const now = x.w===c.wk; const lbl = planLabel(planAt(x.w));
    return `<g><title>${esc(lbl)}: load ${x.load}</title><rect x="${(i*bw+3).toFixed(1)}" y="${H0-16-h}" width="${(bw-6).toFixed(1)}" height="${Math.max(h,1)}" rx="4" fill="${now?"var(--s4)":"color-mix(in srgb,var(--muted) 40%,transparent)"}"/>${now&&x.load?`<text x="${(i*bw+bw/2).toFixed(1)}" y="${H0-20-h}" text-anchor="middle" font-size="11" fill="var(--ink)">${x.load}</text>`:""}<text x="${(i*bw+bw/2).toFixed(1)}" y="${H0-2}" text-anchor="middle" font-size="10" fill="var(--muted)">${x.w+1}</text></g>`; }).join("");
  const cur = wks[wks.length-1].load, hw = heavyWeek(end), avg = hw.avg;
  let msg = "";
  if (hw.heavy) msg = `Heavy week: ${hw.pct}% above your 4-week average. Turn the assist up to Tour+ or Cargo on your commutes rather than skipping strength.`;
  else if (avg && cur && cur < avg*0.6 && c.today.getDay()===0) msg = "A light week compared with your recent average. Fine for a taper or recovery week.";
  return `<section class="card stack"><h3 class="t22">Training Load</h3>${msg?`<div class="small muted">${esc(msg)}</div>`:""}
    <svg viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Weekly training load, program weeks ${startWk+1} to ${end+1}" style="width:100%;height:auto"><line x1="0" y1="${H0-16}" x2="${W0}" y2="${H0-16}" stroke="var(--line)"/>${bars}</svg>
    <details class="ref"><summary>Numbers</summary>${wks.slice().reverse().map(x=>`<div class="row between small" style="padding-block:4px;border-top:1px solid var(--line)"><span>Week ${x.w+1} · ${esc(planLabel(planAt(x.w)))}</span><b class="num">${x.load}</b></div>`).join("")}</details></section>`;
}

/* timed test runs */
const fmtTime = s => { if (s==null) return ""; const r = Math.round(s*10)/10, sec = r%60; return `${Math.floor(r/60)}:${sec<10?"0":""}${Number.isInteger(sec)?sec:sec.toFixed(1)}`; };
const parseTime = t => { t = String(t||"").trim(); if (!t) return null; const m0 = t.match(/^(\d+):(\d{1,2}(?:\.\d+)?)$/); if (m0) return Number(m0[1])*60+Number(m0[2]); const n = Number(t); return isFinite(n) && n>0 ? n : null; };
function testsCard(){
  const tests = Store.sessions.filter(s=>s.w==="X" && s.act==="test" && s.time).sort((a,b)=>a.date.localeCompare(b.date));
  let h = `<section class="card stack"><div class="row between"><h3 class="t22">Timed test runs</h3><button class="btn sm ghost" data-act="quicklog" data-w="test">+ Test run</button></div>`;
  if (!tests.length) return h + `</section>`;
  const by = {}; tests.forEach(t => (by[t.place||"Unnamed section"] = by[t.place||"Unnamed section"] || []).push(t));
  Object.entries(by).forEach(([pl, ts]) => { const f = ts[0].time, l = ts[ts.length-1].time;
    h += `<div class="bmrow" style="grid-template-columns:1fr auto auto"><div class="nm">${esc(pl)}<small>${ts.length} run${ts.length>1?"s":""} · first ${esc(fmtTime(f))}</small></div>${spark(ts.map(t=>-t.time))}<div class="v" style="font-size:20px">${esc(fmtTime(l))}${ts.length>1?`<small class="${l<f?"":"flat"}">${l<f?"−":"+"}${esc((Math.abs(l-f)).toFixed(1))}s</small>`:""}</div></div>`; });
  return h + `</section>`;
}

/* races sheet (Step 3 adds the full race pages) */
function openRaces(){
  const rs = racesSorted();
  let h = `<div class="sheethead"><div><span class="label">Season</span><h2 class="t30">Your Races</h2></div>${closeBtn}</div>
    `;
  if (rs.length) h += `<div class="card">${rs.map(r=>`<button class="dayitem" data-act="raceedit" data-id="${esc(r.id)}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><span class="tag ${r.pri==="B"?"":"done"}">${ico("race")}</span><div class="grow"><b>${esc(r.name)}</b> ${regChip(r)}<div class="small muted">${esc(fmtDow(parseYmd(r.date)))}${Number(r.days)>1?` to ${esc(fmtD(parseYmd(raceDay(r))))}`:""}${r.confirmed?"":" · date not confirmed"}</div></div></button>`).join("")}</div>`;
  const done = rs.filter(r => raceDay(r) < ymd(new Date()) && (r.result||{}).time);
  if (done.length) h += `<section class="card"><span class="label">Results</span>${done.slice().reverse().map(raceLine).join("")}</section>`;
  const missing = RACE_PRESETS.filter(p => !rs.some(r=>r.preset===p.k));
  if (missing.length) h += `<div class="card stack"><span class="label">${rs.length?"Add More":"Add Your Races"}</span>${missing.map(p=>`<button type="button" class="check" data-preset="${p.k}" aria-pressed="${!rs.length && !!p.on}"><span class="box">✓</span><span class="plain"><b>${esc(p.name)}</b> · ${p.pri==="B"?"B, tune-up":"A, target"}<br><span class="small muted">${esc(fmtDow(parseYmd(p.date)))} · ${esc(p.note)}</span></span></button>`).join("")}<button class="btn primary block" data-act="addpresets">Add selected</button></div>`;
  h += `<button class="btn ghost block" data-act="raceedit">+ Add Another Race</button>`;
  openSheet(h);
  overlay.querySelectorAll("[data-preset]").forEach(b => b.addEventListener("click", () => b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed")!=="true"))));
}
function openRaceEdit(id){
  const ex = id ? Store.races.find(r=>r.id===id) : null; const r = ex || {pri:"A", days:1, runMin:3};
  openSheet(`<div class="sheethead"><div><span class="label">${ex?"Edit race":"New race"}</span><h2 class="t30">${ex?esc(ex.name):"Add a race"}</h2></div>${closeBtn}</div>
    <form id="raceform" class="stack">
      <div class="field"><label for="rc-name">Race</label><input id="rc-name" required maxlength="80" value="${esc(r.name||"")}" placeholder="e.g. BC Cup Silver Star"></div>
      <div class="grid2"><div class="field"><label for="rc-venue">Venue</label><input id="rc-venue" maxlength="60" value="${esc(r.venue||"")}"></div>
        <div class="field"><label for="rc-date">First day</label><input id="rc-date" type="date" required value="${esc(r.date||"")}"></div></div>
      <div class="grid2"><div class="field"><label for="rc-days">Days</label><select id="rc-days">${[1,2,3].map(n=>`<option ${Number(r.days)===n?"selected":""}>${n}</option>`).join("")}</select></div>
        <div class="field"><label for="rc-run">Run length (min)</label><input id="rc-run" type="number" inputmode="decimal" min="1" max="10" step="0.5" value="${esc(r.runMin||"")}"></div></div>
      <div class="field"><label>Priority</label><div class="daychips"><button type="button" data-pri="A" aria-pressed="${r.pri!=="B"}">A: target race</button><button type="button" data-pri="B" aria-pressed="${r.pri==="B"}">B: tune-up</button></div></div>
      <button type="button" class="check" id="rc-head" aria-pressed="${!!(ex && headlineRace() && headlineRace().id===ex.id)}"><span class="box">✓</span><span class="plain">Headline target of the season</span></button>
      <button type="button" class="check" id="rc-reg" aria-pressed="${!!r.registered}"><span class="box">✓</span><span class="plain">Registered</span></button>
      <button type="button" class="check" id="rc-conf" aria-pressed="${!!r.confirmed}"><span class="box">✓</span><span class="plain">Date confirmed by the organizer</span></button>
      <button class="btn primary block" type="submit">Save race</button>
    </form>
    ${ex?`<div class="confirm" data-coll="races" data-id="${esc(ex.id)}"><button type="button" class="btn sm ghost" data-act="askdel">Delete race</button></div>`:""}`);
  let pri = r.pri||"A";
  overlay.querySelectorAll("[data-pri]").forEach(b => b.addEventListener("click", () => { pri = b.dataset.pri; overlay.querySelectorAll("[data-pri]").forEach(x=>x.setAttribute("aria-pressed", String(x===b))); }));
  $("#rc-head").addEventListener("click", e => { const b = e.currentTarget; b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed")!=="true")); });
  $("#rc-reg").addEventListener("click", e => { const b = e.currentTarget; b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed")!=="true")); });
  $("#rc-conf").addEventListener("click", e => { const b = e.currentTarget; b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed")!=="true")); });
  $("#raceform").addEventListener("submit", async e => { e.preventDefault();
    const doc = Object.assign({}, ex||{}, {name:$("#rc-name").value.trim(), venue:$("#rc-venue").value.trim(), date:$("#rc-date").value, days:Number($("#rc-days").value)||1, runMin:Number($("#rc-run").value)||null, pri, confirmed:$("#rc-conf").getAttribute("aria-pressed")==="true", registered:$("#rc-reg").getAttribute("aria-pressed")==="true", savedAt: ex?ex.savedAt:Date.now()});
    try { const rid = await Store.put("races", doc); if ($("#rc-head").getAttribute("aria-pressed")==="true") await Store.setSettings({headline:rid}); else if (Store.settings.headline===rid) await Store.setSettings({headline:null}); openRaces(); toast("Race saved. The plan follows it."); } catch(err){ toast("Couldn't save. Try again."); } });
}
function seasonCard(c){
  const nr = nextRace();
  if (!racesSorted().length) return `<section class="card row between g14"><div class="grow0"><span class="label">Race season</span><div class="fw7">Add your races</div></div><button class="btn sm primary" data-act="races">Add</button></section>`;
  if (!nr) return `<section class="card row between g14"><div class="grow0"><span class="label">Season</span><div class="fw7">No races left on the calendar</div></div><button class="btn sm ghost" data-act="races">Races</button></section>`;
  const d = daysTo(nr.date);
  return `<section class="card row between g14"><div class="grow0"><span class="label">Next race${nr.pri==="B"?" · tune-up":""}</span><div class="fw7">${esc(nr.name)}</div><div class="small muted">${esc(fmtDow(parseYmd(nr.date)))} · ${d<=0?"today":d===1?"tomorrow":d<70?`${d} days`:`${Math.round(d/7)} weeks`}${nr.confirmed?"":" · date not confirmed"}</div></div><button class="btn sm ghost" data-act="races">Races</button></section>`;
}

async function seasonClick(a, t){
  switch(a){
    case "races": openRaces(); return true;
    case "raceedit": openRaceEdit(t.dataset.id); return true;
    case "addpresets": { const ks = [...overlay.querySelectorAll('[data-preset][aria-pressed="true"]')].map(b=>b.dataset.preset); if (!ks.length){ toast("Tick at least one race."); return true; }
      for (const k of ks){ const p = RACE_PRESETS.find(x=>x.k===k); await Store.put("races", {preset:p.k, name:p.name, venue:p.venue, date:p.date, days:p.days, pri:p.pri, runMin:p.runMin, confirmed:false, savedAt:Date.now()}); }
      openRaces(); toast(`${ks.length} race${ks.length>1?"s":""} added. Fix dates as they're announced.`); return true; }
    case "ivsel": ivSel = t.dataset.k; openPreview("I"); return true;
    case "sumrpe": run.rpe = Number(t.dataset.v); saveRun(); overlay.querySelectorAll('[data-act="sumrpe"]').forEach(b=>b.setAttribute("aria-pressed", String(b===t))); return true;
  }
  return false;
}

/* ============ Race tools: events, race day, track map, practice, result ============ */
const LICENCES = ["Cycling BC provincial","UCI","Single-event","SORCA membership","Not sure yet"];
const SEC_TAGS = ["Steep","Roots","Rock garden","Jumps","Drops","Flat turns","Berms","Pedal","Fast and open"];
const DEFAULT_KIT = ["Full-face helmet","Goggles (and a spare lens)","Back protector","Knee pads","Elbow pads","Full-finger gloves","Long-sleeve jersey","Race plate and timing tag, clear of cables","Licence or membership card","Tools, shock pump, floor pump","Tube or plug kit, spare hanger","Water, electrolytes, cooler","Snacks and gels","Damp towel, chair or shade","Sunscreen","Phone charged"];
const DEFAULT_TIMELINE = [
  {m:120, t:"Last practice run done by now (check the schedule)"},
  {m:90, t:"Snack (banana or wrap). Sit in the shade, sip water with electrolytes"},
  {m:60, t:"Caffeine now if you use it"},
  {m:45, t:"Head up to the start. Be at the top 30 minutes before your time"},
  {m:30, t:"Check in at the start and confirm your time on the start list. Light mobility in the shade. Check tire pressure at the top"},
  {m:20, t:"Easy spin 3 to 4 min plus 2 short sprints, then back to the shade"},
  {m:15, t:"Gel or chews"},
  {m:10, t:"Goggles on, cold water. Visualise the first three turns"},
  {m:2, t:"Open and close your fists 20 times. Box breathing. Commit from the gate"},
  {m:0, t:"Start"}];
let raceTab = "info";
const raceById = id => Store.races.find(r=>r.id===id);
async function raceSave(id, patch){ const r = raceById(id); if (!r) return; await Store.put("races", Object.assign({}, r, patch)); }
const pctBehind = res => res && res.time && res.winner ? ((res.time - res.winner)/res.winner*100) : null;
const startDate = r => r.startDate || raceDay(r);
/* race-day timeline, with the fuel plan merged in */
function timelineOf(r){ return withFuelTimeline(r, timelineOfBase(r)); }
function timelineOfBase(r){ return (r.timeline && r.timeline.length) ? r.timeline : (Store.settings.timelineTpl || DEFAULT_TIMELINE); }
const minToClock = (hhmm, before) => { const [h,mi] = hhmm.split(":").map(Number); let t = h*60+mi-before; t = (t+1440)%1440; const H = Math.floor(t/60), M = t%60; return `${(H%12)||12}:${pad(M)} ${H<12?"am":"pm"}`; };
/* the newest focus: race debrief, then a newer vision session, then a newer ride debrief */
function latestFocus(){ return rideDebriefFocus(visionFocus(latestFocusBase())); }
function latestFocusBase(){ const done = racesSorted().filter(r => r.debrief && (r.debrief.focus||[]).some(Boolean)); const r = done[done.length-1]; return r ? {race:r, focus:r.debrief.focus.filter(Boolean)} : null; }
function focusCard(){ const f = latestFocus(); if (!f) return ""; return `<section class="card stack"><span class="label">Skill focus · from your ${esc(f.race.name)} debrief</span><ol class="movelist">${f.focus.map((x,i)=>`<li><span>${i+1}</span><span>${esc(x)}</span></li>`).join("")}</ol></section>`; }
function venueTwin(r){ const v = (r.venue||"").trim().toLowerCase(); if (!v) return null; return racesSorted().filter(x => x.id!==r.id && (x.venue||"").trim().toLowerCase()===v && x.date < r.date && ((x.sections||[]).length || x.debrief || x.setup)).pop() || null; }

/* photos: stored as JPEG blobs in IndexedDB, keyed by id */
const photoUrls = {};
async function photoUrl(key){ if (!key) return null; if (photoUrls[key]) return photoUrls[key]; try { const b = await IDB.get("photos", key); if (!b) return null; return (photoUrls[key] = URL.createObjectURL(b)); } catch(e){ return null; } }
async function savePhoto(file, max, q){
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const sc = Math.min(1, (max||1600)/Math.max(img.naturalWidth, img.naturalHeight));
  const cv = document.createElement("canvas"); cv.width = Math.round(img.naturalWidth*sc); cv.height = Math.round(img.naturalHeight*sc);
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(img.src);
  const blob = await new Promise(r => cv.toBlob(r, "image/jpeg", q||0.82));
  const key = "ph-" + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  await IDB.set("photos", key, blob); return key;
}
const MK_COL = {g:"#2FD36B", y:"#FFD23F", r:"#FF4D4D"};
function drawMarks(cx, w, h, marks){
  const lw = Math.max(3, w/140);
  (marks||[]).forEach(m => {
    if (m.c==="b" || m.c==="t"){
      const x = m.at[0]*w, y = m.at[1]*h;
      if (m.c==="b"){ const rr = Math.max(10, w/36); cx.beginPath(); cx.arc(x, y, rr, 0, 7); cx.fillStyle = "#fff"; cx.fill(); cx.lineWidth = lw*.8; cx.strokeStyle = "#FF4D4D"; cx.stroke(); cx.fillStyle = "#111"; cx.font = `800 ${Math.round(rr*1.1)}px system-ui,sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText("B", x, y+1); }
      else { cx.font = `800 ${Math.round(Math.max(14, w/26))}px system-ui,sans-serif`; cx.textAlign = "left"; cx.textBaseline = "middle"; cx.lineWidth = lw; cx.strokeStyle = "rgba(0,0,0,.85)"; cx.strokeText(m.text, x, y); cx.fillStyle = "#fff"; cx.fillText(m.text, x, y); }
      return;
    }
    if (!m.pts || m.pts.length<2) return;
    cx.lineJoin = cx.lineCap = "round";
    [[lw*2, "rgba(0,0,0,.6)"], [lw, MK_COL[m.c]]].forEach(([wd, col]) => { cx.beginPath(); m.pts.forEach((p,i) => i ? cx.lineTo(p[0]*w, p[1]*h) : cx.moveTo(p[0]*w, p[1]*h)); cx.lineWidth = wd; cx.strokeStyle = col; if (m.c==="y") cx.setLineDash([wd*2.2, wd*1.6]); else cx.setLineDash([]); cx.stroke(); });
    cx.setLineDash([]);
  });
}
async function hydratePhotos(root){
  for (const cv of (root||document).querySelectorAll("canvas[data-ph]")){
    const [rid, sid] = cv.dataset.ph.split("|"); const r = raceById(rid); const sec = r && (r.sections||[]).find(x=>x.id===sid); if (!sec) continue;
    const url = await photoUrl(sec.photo); if (!url) continue;
    const img = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; }); if (!img) continue;
    const w = cv.clientWidth || 320; const h = Math.round(w*img.naturalHeight/img.naturalWidth);
    const dpr = Math.min(2, window.devicePixelRatio||1); cv.width = w*dpr; cv.height = h*dpr; cv.style.height = h+"px";
    const cx = cv.getContext("2d"); cx.scale(dpr, dpr); cx.drawImage(img, 0, 0, w, h); drawMarks(cx, w, h, sec.marks);
  }
}

/* Race tab */
// Registered races fly the black flag; the rest are targets
const regChip = r => r.registered ? `<span class="regchip on">${FLAG_SVG}Registered</span>` : `<span class="regchip">Target</span>`;
function raceLine(r){
  const res = r.result||{}; const pb = pctBehind(res);
  const sub = res.time ? `${fmtTime(res.time)}${res.place?` · ${res.place}${res.field?` of ${res.field}`:""}`:""}${pb!=null?` · ${pb.toFixed(1)}% behind the winner`:""}` : `${fmtDow(parseYmd(r.date))}${r.confirmed?"":" · date not confirmed"}`;
  return `<button class="dayitem" data-act="race" data-id="${esc(r.id)}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><span class="tag ${r.pri==="B"?"":"done"}">${ico("race")}</span><div class="grow"><b>${esc(r.name)}</b> ${res.time?"":regChip(r)}<div class="small muted">${esc(sub)}</div></div></button>`;
}
/* Race tab: next race, readiness, the crew list, then Plunder */
function renderRace(){ renderRaceBase(); view.insertAdjacentHTML("beforeend", `<section class="stack g8"><div class="crewlab">${STRIPES4} Crew</div>${crewListHtml(current())}</section>${plunderCard()}`); }
function renderRaceBase(){
  const rs = racesSorted(); const today = ymd(new Date());
  const up = rs.filter(r => raceDay(r) >= today), past = rs.filter(r => raceDay(r) < today);
  let h = `<div class="pghead">${slashTtl("Race")}</div>`;
  if (!rs.length){ view.innerHTML = h + `<div class="empty">No races yet.<br><br><button class="btn primary" data-act="races">Add races</button></div>`; return; }
  const nr = up[0];
  h += nr ? nextRaceCard(nr) : `<section class="card row between g14"><span class="fw7">No Races Coming Up</span><button class="nrflag sm" data-act="races" aria-label="Races">${CHECKER_SVG(48)}</button></section>`;
  h += raceReadyCard() + focusCard();
  if (up.length>1) h += `<section class="card"><span class="label">Coming up</span>${up.slice(1).map(raceLine).join("")}</section>`;
  view.innerHTML = h;
}
// Next race: race-plate countdown with a Desert Run stripe sweep; the checkered flag opens Races
function nextRaceCard(nr){
  const d = daysTo(nr.date), kit = nr.kit||{}, nk = (kit.items||DEFAULT_KIT).length, dk = (kit.done||[]).length, ns = (nr.sections||[]).length, nru = (nr.runs||[]).length;
  return `<section class="nrcard"><span class="nrsweep" aria-hidden="true"><i></i><i></i><i></i><i></i></span><button class="nrflag" data-act="races" aria-label="Races">${CHECKER_SVG(92)}</button>
    <span class="nrlab">Next Race${nr.pri==="B"?" · Tune-Up":""}</span>
    <div class="nrcd num">${d<=0 ? `<span class="nrday">Race Day</span>` : `${d}<small>D</small>`}</div>
    <h3>${esc(nr.name)}</h3><div class="nrwhen">${esc(fmtDow(parseYmd(nr.date)))}${Number(nr.days)>1?` to ${esc(fmtD(parseYmd(raceDay(nr))))}`:""}${nr.venue?` · ${esc(nr.venue)}`:""}${nr.start?` · start ${esc(minToClock(nr.start,0))}`:""}</div>
    <div class="row wrap small"><span class="chip">${ns} Track Section${ns===1?"":"s"}</span><span class="chip">Kit ${dk}/${nk}</span><span class="chip">${nru} Practice Run${nru===1?"":"s"}</span></div>
    <button class="btn primary block" data-act="race" data-id="${esc(nr.id)}">Open Race</button></section>`;
}

/* one race */
function openRace(id, tb){
  const r = raceById(id); if (!r){ closeOverlay(); return; }
  if (tb) raceTab = tb;
  const tabs = [["info","Info"],["day","Race Day"],["track","Track"],["practice","Practice"],["result","Result"]];
  let h = `<div class="sheethead" data-plate="race"><div class="mw0"><span class="label">${esc(fmtDow(parseYmd(r.date)))}${r.venue?` · ${esc(r.venue)}`:""}</span><h2 class="t28">${esc(r.name)}</h2></div>${closeBtn}</div>
    <div class="seg" role="tablist" style="display:flex;overflow-x:auto">${tabs.map(([k,l])=>`<button data-act="racetab" data-id="${esc(r.id)}" data-k="${k}" aria-pressed="${raceTab===k}" style="flex:1;white-space:nowrap;padding:8px 10px">${l}</button>`).join("")}</div>`;
  const twin = venueTwin(r);
  if (twin && !(r.sections||[]).length && !r.twinDismissed) h += `<div class="banner info"><div class="stack g8"><span>You raced here before: <b>${esc(twin.name)}</b> (${esc(fmtD(parseYmd(twin.date)))}). Bring across last time's track map, setup and debrief?</span><div class="row wrap"><button class="btn sm primary" data-act="racecopy" data-id="${esc(r.id)}" data-from="${esc(twin.id)}">Copy them in</button><button class="btn sm ghost" data-act="racetwinno" data-id="${esc(r.id)}">No thanks</button></div></div></div>`;
  h += ({info:raceInfoHtml, day:raceDayHtml, track:raceTrackHtml, practice:racePracticeHtml, result:raceResultHtml})[raceTab](r);
  const keep = overlay.querySelector(".sheet") && overlay._raceId===id ? overlay.querySelector(".sheet").scrollTop : 0;
  openSheet(h); overlay._raceId = id; if (keep && overlay._raceTabWas===raceTab) overlay.querySelector(".sheet").scrollTop = keep; overlay._raceTabWas = raceTab;
  if (raceTab==="info") bindRaceInfo(r);
  if (raceTab==="practice") bindPractice(r);
  if (raceTab==="result") bindResult(r);
  hydratePhotos(overlay);
}
function raceInfoHtml(r){
  const sch = (r.schedule||[]).slice().sort((a,b)=>((a.d||"")+(a.time||"")).localeCompare((b.d||"")+(b.time||"")));
  return `<form id="rinfo" class="stack">
    <div class="grid2"><div class="field"><label for="ri-cat">Category</label><input id="ri-cat" maxlength="40" value="${esc(r.category??"")}" placeholder="e.g. Masters Men"></div>
      <div class="field"><label for="ri-plate">Plate number</label><input id="ri-plate" maxlength="10" value="${esc(r.plate||"")}"></div></div>
    <div class="field"><label for="ri-lic">Licence</label><select id="ri-lic"><option value="">Pick one</option>${LICENCES.map(l=>`<option ${r.licence===l?"selected":""}>${esc(l)}</option>`).join("")}</select></div>
    <div class="grid2"><div class="field"><label for="ri-len">Course length (km)</label><input id="ri-len" type="number" inputmode="decimal" step="0.1" value="${esc(r.length||"")}"></div>
      <div class="field"><label for="ri-vert">Vertical drop (m)</label><input id="ri-vert" type="number" inputmode="numeric" value="${esc(r.vert||"")}"></div></div>
    <div class="field"><label for="ri-guide">Tech guide or race page link</label><input id="ri-guide" type="url" maxlength="300" value="${esc(r.guide||"")}" placeholder="https://"></div>
    ${r.guide?`<a href="${esc(r.guide)}" target="_blank" rel="noopener" class="small">Open the tech guide</a>`:""}
    <div class="field"><label for="ri-notes">Notes</label><textarea id="ri-notes" placeholder="Parking, shuttle, plate pickup, anything to remember">${esc(r.notes||"")}</textarea></div>
    </form>
    <section class="card stack"><span class="label">Schedule</span>
      ${sch.length?sch.map(x=>`<div class="row between small rule6"><span><b>${esc(x.t)}</b> · ${esc(x.d?fmtDow(parseYmd(x.d)):"")}${x.time?` ${esc(minToClock(x.time,0))}`:""}</span><button class="linkbtn" data-act="schrm" data-id="${esc(r.id)}" data-k="${esc(x.k)}">Remove</button></div>`).join(""):``}
      <form id="schadd" class="stack g8"><input id="sc-t" maxlength="60" placeholder="e.g. Plate pickup" aria-label="What"><div class="grid2"><input id="sc-d" type="date" value="${esc(r.date)}" aria-label="Day"><input id="sc-time" type="time" aria-label="Time"></div><button class="btn sm ghost" type="submit">Add to schedule</button></form></section>
    <div class="row wrap"><button class="btn sm ghost" data-act="raceedit" data-id="${esc(r.id)}">Change name, dates or priority</button></div>`;
}
function bindRaceInfo(r){
  // saves as you go: each field saves when you leave it (Enter does the same)
  const save = async () => { const guide = $("#ri-guide").value.trim(), had = (raceById(r.id)||{}).guide||"";
    await raceSave(r.id, {category:$("#ri-cat").value.trim(), plate:$("#ri-plate").value.trim(), licence:$("#ri-lic").value, length:Number($("#ri-len").value)||null, vert:Number($("#ri-vert").value)||null, guide, notes:$("#ri-notes").value.trim()});
    if (guide !== had) openRace(r.id); };
  $("#rinfo").addEventListener("change", save);
  $("#rinfo").addEventListener("submit", e => { e.preventDefault(); save(); });
  $("#schadd").addEventListener("submit", async e => { e.preventDefault(); const t = $("#sc-t").value.trim(); if (!t) return;
    await raceSave(r.id, {schedule:(r.schedule||[]).concat([{k:Date.now().toString(36), t, d:$("#sc-d").value, time:$("#sc-time").value}])}); openRace(r.id); });
}
function raceDayHtml(r){
  const tl = timelineOf(r).slice().sort((a,b)=>b.m-a.m);
  const kit = r.kit || {}; const items = kit.items || DEFAULT_KIT; const done = new Set(kit.done||[]);
  return raceMindPre(r) + `<section class="card stack"><span class="label">Your start</span>
      <div class="grid2"><div class="field"><label for="rd-date">Race day</label><input id="rd-date" type="date" value="${esc(startDate(r))}"></div><div class="field"><label for="rd-time">Start time</label><input id="rd-time" type="time" value="${esc(r.start||"")}"></div></div>
      <button class="btn sm ghost" data-act="rdsave" data-id="${esc(r.id)}">Save start time</button>
      </section>
    <section class="card stack"><div class="row between"><span class="label">Race-day timeline</span><button class="linkbtn" data-act="tledit" data-id="${esc(r.id)}">Edit</button></div>
      <div>${tl.map(x=>`<div class="dayitem"><span class="tag" style="min-width:64px">${r.start?esc(minToClock(r.start,x.m)):(x.m?`−${x.m} min`:"Start")}</span><div class="grow small">${esc(x.t)}</div></div>`).join("")}</div>
      <button class="btn primary block" data-act="ics" data-id="${esc(r.id)}" ${r.start?"":"disabled"}>${r.start?"Add timeline and schedule to my calendar":"Add your start time to export"}</button>
      
      <button class="btn ghost block" data-act="routine">Start the 25-minute pre-race routine</button></section>
    ${fuelPlanCard(r)}<section class="card"><div class="row between"><span class="label">Kit list · ${done.size} of ${items.length}</span>${done.size?`<button class="linkbtn" data-act="kitclear" data-id="${esc(r.id)}">Untick all</button>`:""}</div>
      ${items.map((x,i)=>`<button type="button" class="check" data-act="kittick" data-id="${esc(r.id)}" data-i="${i}" aria-pressed="${done.has(i)}"><span class="box">✓</span><span>${esc(x)}</span></button>`).join("")}
      <form id="kitadd" class="row" style="margin-top:8px;gap:8px" data-id="${esc(r.id)}"><input id="kit-new" maxlength="60" placeholder="Add an item" class="f1" aria-label="New kit item"><button class="btn sm ghost" type="submit">Add</button></form></section>`;
}
function openTimelineEdit(r){
  const tl = timelineOf(r).slice().sort((a,b)=>b.m-a.m);
  openSheet(`<div class="sheethead"><div><span class="label">${esc(r.name)}</span><h2 class="t28">Edit timeline</h2></div><button class="iconbtn" data-act="race" data-id="${esc(r.id)}" aria-label="Back">${closeBtn.match(/<svg[\s\S]*<\/svg>/)[0]}</button></div>
    
    <div id="tlrows" class="stack g8">${tl.map((x,i)=>`<div class="row g8"><input type="number" inputmode="numeric" min="0" max="600" value="${x.m}" data-tlm="${i}" style="width:72px" aria-label="Minutes before"><input value="${esc(x.t)}" data-tlt="${i}" maxlength="140" class="f1" aria-label="What to do"></div>`).join("")}</div>
    <button class="btn sm ghost" data-act="tladd">+ Add a step</button>
    <button class="btn primary block" data-act="tlsave" data-id="${esc(r.id)}">Save for this race</button>
    <button class="btn ghost block" data-act="tlsave" data-id="${esc(r.id)}" data-tpl="1">Save, and use for future races too</button>
    <button class="btn ghost block" data-act="tlreset" data-id="${esc(r.id)}">Reset to the default</button>`);
}
function readTimeline(){ const rows = []; overlay.querySelectorAll("[data-tlm]").forEach(inp => { const i = inp.dataset.tlm; const t = overlay.querySelector(`[data-tlt="${i}"]`).value.trim(); if (t) rows.push({m:Math.max(0, Number(inp.value)||0), t}); }); return rows; }
function icsFor(r){
  const stamp = new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
  const loc = (d, hhmm, minus) => { const [h,mi] = hhmm.split(":").map(Number); const dt = new Date(parseYmd(d).getFullYear(), parseYmd(d).getMonth(), parseYmd(d).getDate(), h, mi - (minus||0)); return `${dt.getFullYear()}${pad(dt.getMonth()+1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`; };
  const escI = t => String(t).replace(/\\/g,"\\\\").replace(/[,;]/g, m=>"\\"+m).replace(/\n/g,"\\n");
  const ev = (uid, when, title, desc) => ["BEGIN:VEVENT", `UID:${uid}@dh-tracker`, `DTSTAMP:${stamp}`, `DTSTART:${when}`, "DURATION:PT5M", `SUMMARY:${escI(title)}`, desc?`DESCRIPTION:${escI(desc)}`:null, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escI(title)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"].filter(Boolean).join("\r\n");
  const evs = timelineOf(r).map((x,i) => ev(`${r.id}-tl${i}`, loc(startDate(r), r.start, x.m), x.m ? `${r.name}: ${x.t.split(".")[0]}` : `${r.name}: START`, x.t));
  (r.schedule||[]).filter(x=>x.d && x.time).forEach(x => evs.push(ev(`${r.id}-sc${x.k}`, loc(x.d, x.time, 0), `${r.name}: ${x.t}`, "")));
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//DH Tracker//EN","CALSCALE:GREGORIAN"].concat(evs).concat(["END:VCALENDAR"]).join("\r\n");
}
function raceTrackHtml(r){
  const secs = r.sections||[];
  return `<div class="small muted"><b style="color:#2FD36B">Green</b> line · <b style="color:#E6B800">yellow dashed</b> backup · <b style="color:#FF4D4D">red</b> hazards · <b>B</b> braking</div>
    ${secs.map((sec,i)=>`<section class="card stack"><div class="row between"><span class="label">${i+1}. ${esc(sec.name||"Section")}</span><span class="row" style="gap:4px">${i>0?`<button class="iconbtn" data-act="secmove" data-id="${esc(r.id)}" data-s="${esc(sec.id)}" data-d="-1" aria-label="Move up">↑</button>`:""}${i<secs.length-1?`<button class="iconbtn" data-act="secmove" data-id="${esc(r.id)}" data-s="${esc(sec.id)}" data-d="1" aria-label="Move down">↓</button>`:""}</span></div>
      ${sec.photo?`<canvas data-ph="${esc(r.id)}|${esc(sec.id)}" style="width:100%;border-radius:10px;background:var(--surface2)"></canvas>`:""}
      ${(sec.tags||[]).length?`<div class="row wrap">${sec.tags.map(t=>`<span class="chip">${esc(t)}</span>`).join("")}</div>`:""}
      ${sec.note?`<div class="note">${esc(sec.note)}</div>`:""}
      ${sec.cue?`<div class="small"><b>Cue:</b> ${esc(sec.cue)}</div>`:""}
      ${sec.video?`<a class="small" href="${esc(sec.video)}" target="_blank" rel="noopener">Video</a>`:""}
      <div class="row wrap">${sec.photo?`<button class="btn sm primary" data-act="secdraw" data-id="${esc(r.id)}" data-s="${esc(sec.id)}">Draw lines</button>`:""}<button class="btn sm ghost" data-act="secedit" data-id="${esc(r.id)}" data-s="${esc(sec.id)}">Edit</button></div></section>`).join("")}
    ${secs.length?"":`<div class="empty">No sections yet. Walk the track top to bottom and add each key section: the start, any steep or technical crux, jumps, and the finish.</div>`}
    <button class="btn primary block" data-act="secedit" data-id="${esc(r.id)}">+ Add section</button><button class="btn ghost block" data-act="track" data-k="${esc(venueKey(r.venue||r.name))}">Line choices and past years at ${esc(r.venue||r.name)}</button>`;
}
function openSection(r, sid){
  const ex = sid ? (r.sections||[]).find(s=>s.id===sid) : null; const sec = ex || {tags:[]}; const tags = new Set(sec.tags||[]);
  openSheet(`<div class="sheethead"><div><span class="label">${esc(r.name)} · track</span><h2 class="t28">${ex?"Edit section":"New section"}</h2></div><button class="iconbtn" data-act="race" data-id="${esc(r.id)}" aria-label="Back">${closeBtn.match(/<svg[\s\S]*<\/svg>/)[0]}</button></div>
    <form id="secform" class="stack">
      <div class="field"><label for="se-name">Name</label><input id="se-name" maxlength="60" required value="${esc(sec.name||"")}" placeholder="e.g. Cheese grater slabs"></div>
      <div class="field"><label for="se-photo">Photo</label><input id="se-photo" type="file" accept="image/*"></div>
      <div class="field"><label>Terrain</label><div class="daychips">${SEC_TAGS.map(t=>`<button type="button" data-tag="${esc(t)}" aria-pressed="${tags.has(t)}">${esc(t)}</button>`).join("")}</div></div>
      <div class="field"><label for="se-note">Notes</label><textarea id="se-note" placeholder="Line choice, where to brake, what to look at">${esc(sec.note||"")}</textarea></div>
      <div class="field"><label for="se-cue">Cue words for this section</label><input id="se-cue" maxlength="40" value="${esc(sec.cue||"")}" placeholder="e.g. Eyes up, off the brakes"></div>
      <div class="field"><label for="se-video">Video link (optional)</label><input id="se-video" type="url" maxlength="300" value="${esc(sec.video||"")}" placeholder="Google Photos or YouTube link"></div>
      <button class="btn primary block" type="submit">Save section</button></form>
    ${ex?`<button class="btn ghost block" data-act="secdel" data-id="${esc(r.id)}" data-s="${esc(ex.id)}">Delete section</button>`:""}`);
  overlay.querySelectorAll("[data-tag]").forEach(b => b.addEventListener("click", () => { const t = b.dataset.tag; tags.has(t) ? tags.delete(t) : tags.add(t); b.setAttribute("aria-pressed", String(tags.has(t))); }));
  $("#secform").addEventListener("submit", async e => { e.preventDefault(); const btn = e.target.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = "Saving…";
    let photo = sec.photo || null; const f = $("#se-photo").files[0]; let fresh = false;
    if (f){ try { photo = await savePhoto(f); fresh = true; } catch(err){ toast("Couldn't read that photo."); btn.disabled = false; btn.textContent = "Save section"; return; } }
    const doc = Object.assign({}, sec, {id: sec.id || Date.now().toString(36), name:$("#se-name").value.trim(), photo, tags:[...tags], note:$("#se-note").value.trim(), video:$("#se-video").value.trim()||null, cue:$("#se-cue").value.trim()||null, marks: fresh ? [] : (sec.marks||[])});
    const list = (r.sections||[]).slice(); const i = list.findIndex(x=>x.id===doc.id); if (i>=0) list[i] = doc; else list.push(doc);
    await raceSave(r.id, {sections:list}); raceTab = "track";
    if (fresh) openMarkup(raceById(r.id), doc.id); else openRace(r.id); });
}
async function openMarkup(r, sid){
  const sec = (r.sections||[]).find(s=>s.id===sid); if (!sec || !sec.photo) return;
  const url = await photoUrl(sec.photo); if (!url){ toast("Photo not found on this phone."); return; }
  const marks = JSON.parse(JSON.stringify(sec.marks||[])); let tool = "g";
  const tools = [["g","My line"],["y","Backup"],["r","Hazard"],["b","Brake"],["t","Label"]];
  openSheet(`<div class="sheethead"><div><span class="label">${esc(sec.name)}</span><h2 style="font-size:26px">Draw your lines</h2></div><button class="iconbtn" data-act="race" data-id="${esc(r.id)}" aria-label="Back">${closeBtn.match(/<svg[\s\S]*<\/svg>/)[0]}</button></div>
    <div class="daychips" role="group" aria-label="Tool">${tools.map(([k,l])=>`<button type="button" data-mk="${k}" aria-pressed="${k===tool}">${k==="g"||k==="y"||k==="r"?`<i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${MK_COL[k]};margin-right:6px"></i>`:""}${l}</button>`).join("")}</div>
    <input id="mk-text" maxlength="24" placeholder="Label text, then tap the photo" hidden aria-label="Label text">
    <canvas id="mk" style="width:100%;border-radius:10px;touch-action:none;background:#000"></canvas>
    <div class="row wrap"><button class="btn sm ghost" id="mk-undo" type="button">Undo</button><button class="btn sm ghost" id="mk-clear" type="button">Clear all</button></div>
    <button class="btn primary block" id="mk-save" type="button">Save drawing</button>`);
  const cv = $("#mk"); const img = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = url; });
  const w = cv.clientWidth, h = Math.round(w*img.naturalHeight/img.naturalWidth); const dpr = Math.min(2, window.devicePixelRatio||1);
  cv.width = w*dpr; cv.height = h*dpr; cv.style.height = h+"px"; const cx = cv.getContext("2d"); cx.scale(dpr, dpr);
  const redraw = () => { cx.clearRect(0,0,w,h); cx.drawImage(img, 0, 0, w, h); drawMarks(cx, w, h, marks); };
  redraw();
  overlay.querySelectorAll("[data-mk]").forEach(b => b.addEventListener("click", () => { tool = b.dataset.mk; overlay.querySelectorAll("[data-mk]").forEach(x=>x.setAttribute("aria-pressed", String(x===b))); $("#mk-text").hidden = tool!=="t"; if (tool==="t") $("#mk-text").focus(); }));
  const pos = e => { const b = cv.getBoundingClientRect(); return [Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)), Math.min(1,Math.max(0,(e.clientY-b.top)/b.height))]; };
  let cur = null;
  cv.addEventListener("pointerdown", e => { e.preventDefault(); const p = pos(e);
    if (tool==="b"){ marks.push({c:"b", at:p}); redraw(); return; }
    if (tool==="t"){ const t = $("#mk-text").value.trim(); if (!t){ toast("Type the label first, then tap the photo."); return; } marks.push({c:"t", at:p, text:t}); $("#mk-text").value = ""; redraw(); return; }
    cur = {c:tool, pts:[p]}; marks.push(cur); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!cur) return; const p = pos(e); const l = cur.pts[cur.pts.length-1]; if (Math.hypot(p[0]-l[0], p[1]-l[1]) > 0.004){ cur.pts.push(p.map(v=>Math.round(v*1000)/1000)); redraw(); } });
  const end = () => { if (cur && cur.pts.length<2) marks.pop(); cur = null; redraw(); };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  $("#mk-undo").addEventListener("click", () => { marks.pop(); redraw(); });
  $("#mk-clear").addEventListener("click", () => { marks.length = 0; redraw(); });
  $("#mk-save").addEventListener("click", async () => { const rr = raceById(r.id); const list = (rr.sections||[]).map(s => s.id===sid ? Object.assign({}, s, {marks}) : s); await raceSave(r.id, {sections:list}); raceTab = "track"; openRace(r.id); toast("Drawing saved"); });
}
function racePracticeHtml(r){
  const runs = r.runs||[]; const secs = r.sections||[]; const bikes = Store.bikes.filter(b=>!b.retired);
  const st = overlay._prun || (overlay._prun = {feel:null, good:[], bad:[], crash:false});
  let h = resetBtn(r.id, "Drop-in reset before your run · 60 s") + mechSuggestHtml(r) + `<section class="card stack"><span class="label">Log practice run ${runs.length+1}</span>
    <div class="field"><label>Feel</label><div class="scale" role="group">${[1,2,3,4,5].map(n=>`<button type="button" data-pfeel="${n}" aria-pressed="${st.feel===n}" style="min-height:52px;font-size:20px;font-weight:800">${n}</button>`).join("")}</div><div class="small muted">1 sketchy, 5 flowing</div></div>
    ${secs.length?`<div class="field"><label>Sections: tap once if it went well, twice if it went badly</label><div class="daychips">${secs.map(s=>`<button type="button" data-psec="${esc(s.id)}" data-state="${st.good.includes(s.id)?"good":st.bad.includes(s.id)?"bad":""}" style="${st.good.includes(s.id)?"background:var(--good);color:#fff;border-color:var(--good)":st.bad.includes(s.id)?"background:var(--danger);color:#fff;border-color:var(--danger)":""}">${esc(s.name)}</button>`).join("")}</div></div>`:""}
    <div class="grid2"><div class="field"><label for="pr-time">Time (optional)</label><input id="pr-time" inputmode="decimal" placeholder="m:ss" value="${esc(st.time||"")}"></div>
      <div class="field"><label>Crash?</label><div class="seg" style="display:flex"><button type="button" data-pcrash="0" aria-pressed="${!st.crash}" style="flex:1;min-height:44px">No</button><button type="button" data-pcrash="1" aria-pressed="${!!st.crash}" style="flex:1;min-height:44px">Yes</button></div></div></div>
    <div class="field"><label for="pr-setup">Setup change before this run</label><input id="pr-setup" maxlength="80" placeholder="e.g. rear rebound 2 clicks slower" value="${esc(st.setup||"")}"></div>
    <div class="field"><label for="pr-video">Video link (optional)</label><input id="pr-video" type="url" maxlength="300" placeholder="Google Photos or YouTube link" value="${esc(st.video||"")}"></div>
    <div class="field"><label for="pr-note">Note</label><textarea id="pr-note" placeholder="Tap the mic on your keyboard to talk">${esc(st.note||"")}</textarea></div>
    <button type="button" class="check" data-pbike="1" aria-pressed="${!!st.bike}"><span class="box">✓</span><span class="plain">Bike issue: send this note to the mechanic</span></button><button class="btn primary block" data-act="prsave" data-id="${esc(r.id)}" style="min-height:56px">Save run</button></section>`;
  if (runs.length) h += `<section class="card"><span class="label">Runs</span>${runs.slice().reverse().map(x=>`<div class="dayitem"><span class="tag">${x.n}</span><div class="grow small"><b>Feel ${x.feel||"–"}/5</b>${x.time?` · ${esc(fmtTime(x.time))}`:""}${x.crash?` · <b style="color:var(--danger)">crash</b>`:""}${x.setup?`<br>Setup: ${esc(x.setup)}`:""}${(x.good||[]).length?`<br><span style="color:var(--good)">Good:</span> ${esc(x.good.map(id=>(secs.find(s=>s.id===id)||{}).name||"").filter(Boolean).join(", "))}`:""}${(x.bad||[]).length?`<br><span style="color:var(--danger)">Bad:</span> ${esc(x.bad.map(id=>(secs.find(s=>s.id===id)||{}).name||"").filter(Boolean).join(", "))}`:""}${x.note?`<br>${esc(x.note)}`:""}${x.video?`<br><a href="${esc(x.video)}" target="_blank" rel="noopener">Video</a>`:""}</div><button class="linkbtn" data-act="prdel" data-id="${esc(r.id)}" data-n="${x.n}">Delete</button></div>`).join("")}</section>`;
  // setup used
  const su = r.setup;
  h += `<section class="card stack"><span class="label">Setup for this race</span>`;
  if (su && su.vals){ const b = Store.bikes.find(x=>x.id===su.bike); h += `<div class="small muted">${esc(b?b.name:"Bike")} · saved ${esc(fmtDow(new Date(su.at)))}</div><div class="kv">${SETUP_FIELDS.flatMap(([g,fs])=>fs.filter(([k])=>su.vals[k]!=null&&su.vals[k]!=="").map(([k,l])=>`<span>${esc(g)} ${esc(l.toLowerCase())}</span><span>${esc(su.vals[k])}</span>`)).join("")}</div>`; }
  const changes = runs.filter(x=>x.setup); if (changes.length) h += `<div class="small"><b>Changes over the weekend:</b> ${changes.map(x=>`run ${x.n}: ${esc(x.setup)}`).join("; ")}</div>`;
  h += bikes.length ? `<div class="row wrap">${bikes.map(b=>`<button class="btn sm ghost" data-act="setupsnap" data-id="${esc(r.id)}" data-b="${esc(b.id)}">${su?"Update from":"Save setup from"} ${esc(b.name)}</button>`).join("")}</div>` : ``;
  return h + `</section>`;
}
function bindPractice(r){
  const st = overlay._prun;
  const keepText = () => { st.time = $("#pr-time").value; st.setup = $("#pr-setup").value; st.note = $("#pr-note").value; st.video = $("#pr-video").value; };
  overlay.querySelectorAll("[data-pfeel]").forEach(b => b.addEventListener("click", () => { st.feel = Number(b.dataset.pfeel); overlay.querySelectorAll("[data-pfeel]").forEach(x=>x.setAttribute("aria-pressed", String(x===b))); }));
  overlay.querySelectorAll("[data-pcrash]").forEach(b => b.addEventListener("click", () => { st.crash = b.dataset.pcrash==="1"; overlay.querySelectorAll("[data-pcrash]").forEach(x=>x.setAttribute("aria-pressed", String(x===b))); }));
  overlay.querySelectorAll("[data-psec]").forEach(b => b.addEventListener("click", () => { keepText(); const id = b.dataset.psec;
    if (st.good.includes(id)){ st.good = st.good.filter(x=>x!==id); st.bad.push(id); } else if (st.bad.includes(id)){ st.bad = st.bad.filter(x=>x!==id); } else st.good.push(id);
    openRace(r.id); }));
}
function raceResultHtml(r){
  const res = r.result||{}; const db = r.debrief||{}; const pb = pctBehind(res); const f = db.focus||[];
  const secs = r.sections||[]; const lost = new Set(db.lostSecs||[]);
  return splitsHtml(r) + `<form id="resform" class="stack"><section class="card stack"><span class="label">Result</span>
      <div class="grid2"><div class="field"><label for="rs-time">Your time</label><input id="rs-time" inputmode="decimal" placeholder="m:ss.s" value="${esc(res.time?fmtTime(res.time):"")}"></div>
        <div class="field"><label for="rs-win">Winner's time (category)</label><input id="rs-win" inputmode="decimal" placeholder="m:ss.s" value="${esc(res.winner?fmtTime(res.winner):"")}"></div></div>
      <div class="grid2"><div class="field"><label for="rs-place">Place</label><input id="rs-place" type="number" inputmode="numeric" min="1" value="${esc(res.place||"")}"></div>
        <div class="field"><label for="rs-field">Riders in category</label><input id="rs-field" type="number" inputmode="numeric" min="1" value="${esc(res.field||"")}"></div></div>
      ${pb!=null?`<div class="advice ok"><b>${pb.toFixed(1)}% behind the winner.</b> That figure compares fairly across tracks of different lengths.</div>`:``}</section>
    <section class="card stack"><span class="label">Debrief</span>
      <div class="field"><label for="db-well">What went well</label><textarea id="db-well">${esc(db.well||"")}</textarea></div>
      <div class="field"><label for="db-lost">Where you lost time</label><textarea id="db-lost">${esc(db.lost||"")}</textarea></div>
      ${secs.length?`<div class="field"><label>Sections that cost you</label><div class="daychips">${secs.map(s=>`<button type="button" data-lost="${esc(s.id)}" aria-pressed="${lost.has(s.id)}">${esc(s.name)}</button>`).join("")}</div></div>`:""}
      <div class="field"><label>1 to 3 things to train next</label>${[0,1,2].map(i=>`<input id="db-f${i}" maxlength="80" value="${esc(f[i]||"")}" placeholder="${["e.g. Commit on steep slabs from the gate","e.g. Pedal out of flat turns","(optional)"][i]}" class="mt6">`).join("")}</div>
    </section>
    ${fuelCheckHtml(r)}${whyHtml(r)}<button class="btn primary block" type="submit">Save result and debrief</button></form>` + raceMindPost(r);
}
function bindResult(r){
  const lost = new Set((r.debrief||{}).lostSecs||[]);
  overlay.querySelectorAll("[data-lost]").forEach(b => b.addEventListener("click", () => { const id = b.dataset.lost; lost.has(id) ? lost.delete(id) : lost.add(id); b.setAttribute("aria-pressed", String(lost.has(id))); }));
  $("#resform").addEventListener("submit", async e => { e.preventDefault();
    const result = {time:parseTime($("#rs-time").value), winner:parseTime($("#rs-win").value), place:Number($("#rs-place").value)||null, field:Number($("#rs-field").value)||null, cat:r.category||null};
    const debrief = {well:$("#db-well").value.trim(), lost:$("#db-lost").value.trim(), lostSecs:[...lost], focus:[0,1,2].map(i=>$("#db-f"+i).value.trim()), why:[...overlay.querySelectorAll('#db-why [aria-pressed="true"]')].map(b=>b.dataset.why), at:Date.now()};
    await raceSave(r.id, {result, debrief}); const msgs = await applyDebrief(raceById(r.id)); toast(debrief.why.length ? "Saved. The team has its jobs." : "Result saved"); openRace(r.id); });
}

async function raceClick(a, t){
  const id = t.dataset.id; const r = id ? raceById(id) : null;
  switch(a){
    case "race": overlay._prun = null; if (overlay._raceId!==id) raceTab = "info"; openRace(id, t.dataset.tab2); return true;
    case "racetab": raceTab = t.dataset.k; overlay._prun = overlay._prun && raceTab==="practice" ? overlay._prun : null; openRace(id); return true;
    case "racecopy": { const from = raceById(t.dataset.from); if (!from) return true; await raceSave(id, {sections:JSON.parse(JSON.stringify(from.sections||[])), setup:from.setup||null, notes:[r.notes, from.debrief&&from.debrief.lost?`Last time (${from.name}): ${from.debrief.lost}`:""].filter(Boolean).join("\n"), timeline:from.timeline||null}); toast("Copied from last time"); openRace(id); return true; }
    case "racetwinno": await raceSave(id, {twinDismissed:true}); openRace(id); return true;
    case "schrm": await raceSave(id, {schedule:(r.schedule||[]).filter(x=>x.k!==t.dataset.k)}); openRace(id); return true;
    case "rdsave": await raceSave(id, {startDate:$("#rd-date").value||null, start:$("#rd-time").value||null}); toast("Start time saved"); openRace(id); return true;
    case "tledit": openTimelineEdit(r); return true;
    case "tladd": { const box = $("#tlrows"); const i = box.children.length + Date.now()%1000; box.insertAdjacentHTML("beforeend", `<div class="row g8"><input type="number" inputmode="numeric" min="0" max="600" value="5" data-tlm="${i}" style="width:72px" aria-label="Minutes before"><input data-tlt="${i}" maxlength="140" class="f1" aria-label="What to do"></div>`); return true; }
    case "tlsave": { const rows = readTimeline(); await raceSave(id, {timeline:rows}); if (t.dataset.tpl) await Store.setSettings({timelineTpl:rows}); toast("Timeline saved"); openRace(id, "day"); return true; }
    case "tlreset": await raceSave(id, {timeline:null}); openRace(id, "day"); return true;
    case "ics": { if (!r.start){ toast("Add your start time first."); return true; } const res = await saveFile(`${r.name.replace(/[^\w]+/g,"-").toLowerCase()}-race-day.ics`, icsFor(r), "text/calendar"); if (res==="download") toast("Saved. Open it from Downloads to add to your calendar"); else if (res==="unavailable") toast("Calendar export works in the installed app."); else if (res) toast("Calendar file ready"); return true; }
    case "kittick": { const kit = Object.assign({items:DEFAULT_KIT.slice(), done:[]}, r.kit||{}); const i = Number(t.dataset.i); kit.done = kit.done.includes(i) ? kit.done.filter(x=>x!==i) : kit.done.concat([i]); await raceSave(id, {kit}); openRace(id); return true; }
    case "kitclear": await raceSave(id, {kit:Object.assign({items:DEFAULT_KIT.slice()}, r.kit||{}, {done:[]})}); openRace(id); return true;
    case "secedit": openSection(r, t.dataset.s); return true;
    case "secdraw": openMarkup(r, t.dataset.s); return true;
    case "secmove": { const list = (r.sections||[]).slice(); const i = list.findIndex(s=>s.id===t.dataset.s), j = i+Number(t.dataset.d); if (i<0||j<0||j>=list.length) return true; [list[i], list[j]] = [list[j], list[i]]; await raceSave(id, {sections:list}); openRace(id); return true; }
    case "secdel": { const sec = (r.sections||[]).find(s=>s.id===t.dataset.s), before = (r.sections||[]).slice(); await raceSave(id, {sections:before.filter(s=>s.id!==t.dataset.s)});
      raceTab = "track"; openRace(id);
      toast("Deleted", {undo: async () => { await raceSave(id, {sections:before}); if (overlay.innerHTML) openRace(id); },
        after: async () => { if (sec && sec.photo && !Store.races.some(x=>(x.sections||[]).some(s=>s.photo===sec.photo))){ try { await IDB.del("photos", sec.photo); } catch(e){} } }});
      return true; }
    case "prsave": { const st = overlay._prun || {}; const runs = (r.runs||[]).slice(); const n = runs.reduce((a,x)=>Math.max(a,x.n),0)+1;
      runs.push({n, feel:st.feel, good:st.good||[], bad:st.bad||[], crash:!!st.crash, time:parseTime($("#pr-time").value), setup:$("#pr-setup").value.trim()||null, video:$("#pr-video").value.trim()||null, note:$("#pr-note").value.trim(), bike:!!st.bike, at:Date.now()});
      await raceSave(id, {runs}); if (st.bike) await bikeNoteToMech(r, $("#pr-note").value.trim()); overlay._prun = null; toast(st.bike ? `Run ${n} saved. Mechanic has the note` : `Run ${n} saved`); openRace(id); return true; }
    case "prdel": await raceSave(id, {runs:(r.runs||[]).filter(x=>x.n!==Number(t.dataset.n))}); openRace(id); return true;
    case "setupsnap": { const b = Store.bikes.find(x=>x.id===t.dataset.b); if (!b) return true; const vals = {}; SETUP_FIELDS.forEach(([g,fs])=>fs.forEach(([k])=>{ if (b.setup && b.setup[k]!=null) vals[k] = b.setup[k]; else if (b[k]!=null) vals[k] = b[k]; })); await raceSave(id, {setup:{bike:b.id, vals, at:Date.now()}}); toast("Setup saved to this race"); openRace(id); return true; }
    case "logsub": logSub = t.dataset.v; lsSet("dh-logsub", logSub); render(); window.scrollTo(0,0); return true;
  }
  return false;
}
document.addEventListener("submit", async e => {
  if (e.target.id!=="kitadd") return; e.preventDefault(); const id = e.target.dataset.id; const r = raceById(id); const v = $("#kit-new").value.trim(); if (!v) return;
  const kit = Object.assign({items:DEFAULT_KIT.slice(), done:[]}, r.kit||{}); kit.items = kit.items.concat([v]); await raceSave(id, {kit}); openRace(id);
});

/* ============ Return to ride after a head hit (Canadian Guideline on Concussion in Sport, 2024) ============ */
const RTR_STEPS = [
  {t:"Daily activities", d:"Normal daily activities that don't make symptoms worse. Short walks are fine. Rest from screens if they bother you."},
  {t:"Light aerobic activity", d:"Walking or easy stationary bike, building to moderate effort. No riding outdoors yet, no strength work."},
  {t:"Easy riding, no impact risk", d:"Easy spins on smooth roads or paths. No jumps, drops or technical trail. Light bodyweight work is OK."},
  {t:"Harder training, still no impact risk", d:"Skills drills on easy terrain, intervals, normal strength sessions. You need a medical clearance letter before starting this step.", clear:1},
  {t:"Full training", d:"Normal riding on all terrain, including trail and park laps."},
  {t:"Racing", d:"Back to racing."}];
function activeRtr(){ return Store.crashes.filter(x => x.rtr && !x.rtr.done).sort(byDate)[0] || null; }
function rtrBanner(){ const x = activeRtr(); if (!x) return ""; return `<div class="banner warn"><div><strong>Return to ride after your head hit: step ${x.rtr.step} of 6.</strong> ${esc(RTR_STEPS[x.rtr.step-1].t)}. <button class="linkbtn" data-act="rtr" data-id="${esc(x.id)}">Open</button></div></div>`; }
function openRtr(id){
  const x = Store.crashes.find(c=>c.id===id); if (!x || !x.rtr) return;
  const r = x.rtr; const hrs = (Date.now() - r.since)/3600000; const ready = hrs >= 24; const nextNeedsClear = RTR_STEPS[r.step] && RTR_STEPS[r.step].clear && !r.cleared;
  openSheet(`<div class="sheethead"><div><span class="label">Crash on ${esc(fmtD(parseYmd(x.date)))}</span><h2 class="t28">Return to ride</h2></div>${closeBtn}</div>
    <p class="muted m0">Six steps from Canada's 2024 concussion guideline. Each step takes at least 24 hours. If symptoms come back or get worse, drop back a step. If symptoms are severe or getting worse, see a doctor now.</p>
    <div class="card">${RTR_STEPS.map((s,i)=>`<div class="dayitem"><span class="tag ${i+1<r.step||r.done?"done":""}" style="${i+1===r.step&&!r.done?"background:var(--ink);color:var(--bg);border-color:var(--ink)":""}">${i+1}</span><div class="grow"><b>${esc(s.t)}</b><div class="small muted">${esc(s.d)}</div></div></div>`).join("")}</div>
    ${r.done ? `<div class="advice ok">All six steps done. Welcome back.</div>` : `
    <div class="small muted">On step ${r.step} for ${hrs<48?`${Math.floor(hrs)} hours`:`${Math.floor(hrs/24)} days`}.${ready?"":` You can move on after ${Math.ceil(24-hrs)} more hours.`}</div>
    ${RTR_STEPS[r.step] && RTR_STEPS[r.step].clear ? `<button type="button" class="check" data-act="rtrclear" data-id="${esc(x.id)}" aria-pressed="${!!r.cleared}"><span class="box">✓</span><span class="plain">I have a clearance letter from a doctor or nurse practitioner</span></button>` : ""}
    <button class="btn primary block" data-act="rtrnext" data-id="${esc(x.id)}" ${ready && !nextNeedsClear ? "" : "disabled"}>${r.step===6?"Done: back to racing":`Step ${r.step} done with no symptoms: go to step ${r.step+1}`}</button>
    <button class="btn ghost block" data-act="rtrback" data-id="${esc(x.id)}">Symptoms came back${r.step>1?`: drop to step ${r.step-1}`:""}</button>`}
    ${(r.hist||[]).length?`<details class="ref"><summary>History</summary>${r.hist.slice().reverse().map(h=>`<div class="small" style="border-top:1px solid var(--line);padding-block:4px">${esc(fmtDow(new Date(h.at)))}: ${esc(h.what)}</div>`).join("")}</details>`:""}`);
}
async function rtrClick(a, t){
  const x = t.dataset.id ? Store.crashes.find(c=>c.id===t.dataset.id) : null;
  const upd = async patch => { const r = Object.assign({}, x.rtr, patch); await Store.put("crashes", Object.assign({}, x, {rtr:r})); openRtr(x.id); };
  switch(a){
    case "rtr": openRtr(t.dataset.id); return true;
    case "rtrclear": await upd({cleared:!x.rtr.cleared}); return true;
    case "rtrnext": { const r = x.rtr; if (r.step>=6){ await upd({done:true, hist:(r.hist||[]).concat([{at:Date.now(), what:"Finished step 6"}])}); toast("Back to racing"); return true; }
      await upd({step:r.step+1, since:Date.now(), hist:(r.hist||[]).concat([{at:Date.now(), what:`Moved to step ${r.step+1}`}])}); return true; }
    case "rtrback": { const r = x.rtr; const st = Math.max(1, r.step-1); await upd({step:st, since:Date.now(), hist:(r.hist||[]).concat([{at:Date.now(), what:`Symptoms came back, step ${st}`}])}); return true; }
  }
  return false;
}

