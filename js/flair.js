"use strict";
/* ============ Flair: personal bests, crew rank, A-race readiness, park day punch card, phase patches, race week ============
   Everything here is derived from the log; nothing new is typed in except the DH-bike hours target. */

/* ----- Personal bests: benchmarks, power tests, timed test runs (same section), strength top sets ----- */
function pbList(){
  const out = [], since = d => d || "";
  const push = (k, name, ico, recs, higher, fmt, dfmt) => { // recs: [{date, v, txt}]
    if (!recs.length) return;
    const better = (a, b) => higher ? a.v > b.v : a.v < b.v;
    const best = recs.reduce((b, r) => !b || better(r, b) || (r.v === b.v && since(r.date) < since(b.date)) ? r : b, null);
    const prev = recs.filter(r => since(r.date) < since(best.date)).reduce((b, r) => !b || better(r, b) ? r : b, null);
    out.push({k, name, ico, date: best.date, txt: fmt(best), delta: prev && better(best, prev) ? dfmt(best, prev) : null});
  };
  const signed = (n, u) => `${n > 0 ? "+" : "−"}${Math.abs(Math.round(n*10)/10)}${u}`;
  BENCH.forEach(b => push(`bm-${b.k}`, b.name, "str", Store.benchmarks.filter(x => x[b.k] != null && x[b.k] !== "").map(x => ({date: x.date, v: Number(x[b.k])})), true,
    r => `${r.v} ${b.unit==="reps" ? "Reps" : b.unit}`, (r, p) => signed(r.v - p.v, b.unit==="reps" ? "" : ` ${b.unit}`)));
  push("ptest", "Power Test", "ptest", Store.sessions.filter(s => s.w==="X" && s.act==="ptest" && s.watts).map(s => ({date: s.date, v: Number(s.watts)})), true, r => `${r.v} W`, (r, p) => signed(r.v - p.v, " W"));
  const tests = {}; Store.sessions.filter(s => s.w==="X" && s.act==="test" && s.time).forEach(s => (tests[s.place||""] = tests[s.place||""] || []).push({date: s.date, v: Number(s.time)}));
  Object.entries(tests).forEach(([pl, rs]) => push(`test-${pl}`, pl ? `Test Run · ${pl}` : "Test Run", "test", rs, false, r => fmtTime(r.v), (r, p) => signed(r.v - p.v, " s")));
  const lifts = {}; Store.sessions.filter(isStrength).forEach(s => (s.entries||[]).forEach(e => { if (!e.load || e.hold || e.dist || !e.reps) return;
    const m = canon(e.move); (lifts[m] = lifts[m] || []).push({date: s.date, load: Number(e.load), reps: Number(e.reps), v: Number(e.load)*1000 + Number(e.reps)}); }));
  Object.entries(lifts).forEach(([m, rs]) => push(`lift-${m}`, m, "str", rs, true, r => `${r.load} lb × ${r.reps}`, (r, p) => r.load > p.load ? signed(r.load - p.load, " lb") : `+${r.reps - p.reps} Reps`));
  return out.sort((a, b) => since(b.date).localeCompare(since(a.date)));
}
const pbKey = p => `${p.k}|${p.txt}`;
// a black-flag toast once for each new best (an improvement on an earlier mark) set in the last two days
function pbCheck(){
  if (!Store.ready) return;
  const list = pbList(), seen = lsGet("dh-pbseen", null), keys = list.map(pbKey);
  if (!Array.isArray(seen)){ lsSet("dh-pbseen", keys); return; }
  const recent = ymd(addDays(new Date(), -1)), fresh = list.filter(p => p.delta && p.date >= recent && !seen.includes(pbKey(p)));
  lsSet("dh-pbseen", [...new Set(seen.concat(keys))].slice(-400));
  if (fresh.length) pbToast(fresh[0], fresh.length);
}
function pbToast(p, n){
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const t = document.createElement("div"); t.className = "toast pbt"; t.setAttribute("role", "status");
  t.innerHTML = `${flagPole(1, true)}<div><b>New PB${n > 1 ? ` · ${n}` : ""}</b><div class="small">${esc(p.name)} · ${esc(p.txt)}${p.delta ? ` · ${esc(p.delta)}` : ""}</div></div>`;
  document.body.appendChild(t); try { navigator.vibrate && navigator.vibrate([40, 60, 120]); } catch(e){}
  setTimeout(() => t.remove(), 4200);
}
function trophyCard(){
  const list = pbList(); if (!list.length) return "";
  return `<section class="card stack"><div class="row between"><span class="label">Trophy Case</span><span class="small muted num">${list.length} PB${list.length === 1 ? "" : "s"}</span></div><div>
    ${list.slice(0, 8).map(p => `<div class="trow"><span class="ti">${ico(p.ico, 22)}</span><span class="mw0"><b>${esc(p.name)}</b><br><span class="small muted">${p.date ? esc(p.date === todayKey() ? "Today" : fmtD(parseYmd(p.date))) : ""}</span></span><span class="tv"><b class="num">${esc(p.txt)}</b>${p.delta ? `<br><span class="small up">${esc(p.delta)}</span>` : ""}</span></div>`).join("")}</div></section>`;
}

/* ----- Crew Rank: a green week = the session rows (Strength and Ride) met; custom habits never count, whatever their group; ranks are never lost ----- */
const RANKS = [["Deckhand",0],["Powder Monkey",3],["Gunner",6],["Bosun",12],["Quartermaster",18],["First Mate",24],["Captain",30]];
const RANK_ROWS = ["str", "ride"];
function greenWeek(off){ const its = wkStats(monWeek(off)).filter(it => RANK_ROWS.includes(it.k) && it.tg > 0); return its.length > 0 && its.every(it => it.full); }
function greenWeeks(fromYmd, toYmd){ // Mon-Sun weeks starting from fromYmd's week through toYmd's week (never past this week)
  const thisMon = monOf(todayKey()), a = Math.round((monOf(fromYmd) - thisMon) / (7*86400000)), b = Math.min(0, Math.round((monOf(toYmd || todayKey()) - thisMon) / (7*86400000)));
  let n = 0; for (let o = a; o <= b; o++) if (greenWeek(o)) n++; return n;
}
function rankCard(){
  const g = greenWeeks(ymd(addDays(START, RESTART_WK*7))); let i = 0; RANKS.forEach((r, j) => { if (g >= r[1]) i = j; });
  const nx = RANKS[i+1];
  return `<section class="card stack g14"><div class="row between"><span class="label">Crew Rank</span><span class="small muted num">${g} Green Week${g === 1 ? "" : "s"}</span></div>
    <div class="row between"><span class="rankname">${esc(RANKS[i][0])}</span>${flagPole(nx ? (g - RANKS[i][1]) / (nx[1] - RANKS[i][1]) : 1)}</div>
    <div class="stack g6"><div class="chevs">${RANKS.map((r, j) => `<i class="${j < i ? "on" : j === i ? "now" : ""}"></i>`).join("")}</div><div class="chevlbl">${RANKS.map(r => `<span>${esc(r[0])}</span>`).join("")}</div></div>
    ${nx ? `<div class="stack g6"><div class="row between small"><b>${esc(nx[0])}</b><span class="muted num">${g} / ${nx[1]} Green Weeks</span></div><div class="bar"><i style="width:${Math.round(g / nx[1] * 100)}%"></i></div></div>` : ""}</section>`;
}

/* ----- A-race readiness: strength done, DH-bike hours, park days, race weight ----- */
const dhTarget = () => Number(Store.settings.dhTarget) || 60;
const raceShortName = r => (r.venue || r.name).replace(/\s+(Mountain|Mtn|Bike Park|Resort)$/i, "");
function raceReady(){
  const A = seasonTarget(); if (!A || daysTo(A.date) < 0) return null;
  const from = ymd(START), aw = calWkOf(raceDay(A)) + (Store.settings.offset||0);
  let plan = 0; for (let w = RESTART_WK; w <= aw; w++) plan += lettersOf(planAt(w)).length;
  const str = Store.sessions.filter(s => isStrength(s) && s.date >= from && s.date <= A.date).length, rows = [];
  rows.push({t:"Strength Sessions", v:`${str} / ${plan}`, f: plan ? str / plan : 0});
  const hrs = dhMinutes(from) / 60; rows.push({t:"DH-Bike Hours", v:`${dhHrs(hrs*60)} / ${dhTarget()} h`, f: hrs / dhTarget()});
  rows.push({t:"Park Days", v:`${parkDays()} / ${parkTarget()}`, f: parkDays() / parkTarget()});
  const goal = Number(Store.settings.wtGoal) || null, ws = (Store.weights||[]).filter(w => w.kg).sort((a,b) => (a.date+(a.time||"")).localeCompare(b.date+(b.time||"")));
  if (goal && ws.length > 1){ const k0 = ws[0].kg, now = ws[ws.length-1].kg, pace = wtPace(goal);
    rows.push({t:"Race Weight", v: now <= goal ? "At Race Weight" : pace ? (pace.ok ? "On Pace" : "Behind") : `${Math.round((now - goal)*10)/10} kg To Go`, f: k0 > goal ? (k0 - now) / (k0 - goal) : 1}); }
  rows.forEach(r => { r.f = Math.max(0, Math.min(1, r.f || 0)); });
  return {A, rows, pct: Math.round(rows.reduce((a, r) => a + r.f, 0) / rows.length * 100)};
}
function raceReadyCard(){
  const R = raceReady(); if (!R) return "";
  const p = R.pct / 100, a = Math.PI * (1 - p), x = 90 + 78 * Math.cos(a), y = 90 - 78 * Math.sin(a), d = daysTo(R.A.date);
  return `<section class="card stack g14"><div class="row between"><span class="label">${esc(raceShortName(R.A))} Readiness</span><span class="small muted num">${d <= 0 ? "Race Day" : `${d} Days`}</span></div>
    <div class="gauge"><svg viewBox="0 0 180 96" aria-hidden="true"><path d="M12 90 A78 78 0 0 1 168 90" fill="none" stroke="var(--surface2)" stroke-width="14" stroke-linecap="round"/>${p > 0 ? `<path d="M12 90 A78 78 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="var(--s4)" stroke-width="14" stroke-linecap="round"/>` : ""}</svg><div class="gv num">${R.pct}%</div></div>
    <div class="stack g10">${R.rows.map(r => `<div class="rrow"><b class="small">${esc(r.t)}</b><span class="small muted num">${esc(r.v)}</span><div class="bar gold"><i style="width:${Math.round(r.f*100)}%"></i></div></div>`).join("")}</div></section>`;
}

/* ----- Park Day Punch Card: one stamp per park or shuttle day; a gold stamp for a day at the A-race venue ----- */
function punchCard(){
  const from = ymd(START), A = seasonTarget(), tg = parkTarget(), venue = A ? raceShortName(A).toLowerCase() : null;
  const ss = Store.sessions.filter(s => s.w==="X" && ["park","shuttle"].includes(s.act) && s.date >= from);
  const days = [...new Set(ss.map(s => s.date))].sort(), recon = ds => !!venue && ss.some(s => s.date === ds && String(s.place||"").toLowerCase().includes(venue));
  const sk = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SKULL_P}"/></svg>`, n = Math.max(tg, days.length);
  return `<section class="card stack g14"><div class="row between"><span class="label">Park Day Punch Card</span><span class="small muted num">${days.length} / ${tg}</span></div>
    <div class="punch">${Array.from({length: n}, (_, i) => { const ds = days[i]; return `<span class="stamp${ds ? (recon(ds) ? " recon" : ` on r${1 + i % 3}`) : ""}"${ds ? ` title="${esc(fmtD(parseYmd(ds)))}"` : ""}>${ds ? sk : ""}</span>`; }).join("")}</div>
    <div class="row between small"><b>DH-Bike Hours</b><span class="muted num">${dhHrs(dhMinutes(from))} h</span></div></section>`;
}

/* ----- Phase patches: one for each numbered phase, earned when the phase ends ----- */
function phaseSegs(){
  const ps = seasonPhases().filter(p => p.k !== "off"), endWk = ps.length ? ps[ps.length-1].to + 1 : 30;
  return [{from:RESTART_WK,to:5,n:1,name:PHASES[1],col:"var(--s4)"},{from:6,to:11,n:2,name:PHASES[2],col:"var(--s3)"},{from:12,to:17,n:3,name:PHASES[3],col:"var(--s1)"}]
    .concat(ps.length ? ps.map(p => ({from:p.from, to:p.to, n:p.n, name:p.name, col:PHASE_COL[p.k]})) : [{from:18,to:endWk-1,n:null,name:"Race Season",col:"var(--pm)"}]);
}
function patchRange(g){ const off = Store.settings.offset||0; return {a: ymd(addDays(START, (g.from+off)*7)), b: ymd(addDays(START, (g.to+off)*7+6))}; }
const patchSegs = () => phaseSegs().filter(g => g.n);
const patchDone = g => patchRange(g).b < todayKey();
function patchSvg(g, big){
  const id = `pc${g.n}${big ? "b" : "s"}`, name = String(g.name||"").toUpperCase(), fs = name.length > 14 ? 19 : name.length > 11 ? 23 : 27;
  return `<svg class="${big ? "patch" : ""}" viewBox="0 0 200 200" aria-hidden="true"><clipPath id="${id}"><circle cx="100" cy="100" r="96"/></clipPath><g clip-path="url(#${id})"><circle cx="100" cy="100" r="96" fill="#000"/><circle cx="100" cy="100" r="88" fill="none" stroke="var(--s4)" stroke-width="3" stroke-dasharray="5 4"/>
    <g transform="rotate(-10 100 108)"><rect x="-20" y="92" width="240" height="8" fill="var(--s4)"/><rect x="-20" y="100" width="240" height="8" fill="var(--s3)"/><rect x="-20" y="108" width="240" height="8" fill="var(--s2)"/><rect x="-20" y="116" width="240" height="8" fill="var(--s1)"/></g>
    <path transform="translate(78 26) scale(1.8)" d="${SKULL_P}" fill="#F7F3EA"/>${big ? `<text x="100" y="158" text-anchor="middle" font-family="Barlow Condensed" font-style="italic" font-weight="800" font-size="${fs}" fill="#F7F3EA" letter-spacing="1">${esc(name)}</text><text x="100" y="179" text-anchor="middle" font-family="Barlow Condensed" font-weight="700" font-size="14" fill="var(--s4)" letter-spacing="3">PHASE ${g.n}</text>` : ""}</g></svg>`;
}
function patchStats(g){
  const r = patchRange(g), off = Store.settings.offset||0, ss = Store.sessions.filter(s => s.date >= r.a && s.date <= r.b);
  let mins = 0, rides = 0; for (let w = g.from + off; w <= g.to + off; w++){ mins += recapData(w).mins || 0; if (rideDone(w)) rides++; }
  return {str: ss.filter(isStrength).length, mins, green: greenWeeks(r.a, r.b), len: g.to - g.from + 1, rides};
}
function openPatch(n){
  const g = patchSegs().find(x => x.n === Number(n)); if (!g) return; const st = patchStats(g);
  openSheet(`<div class="sheethead"><div><span class="label">Phase ${g.n}</span><h2 class="t30">Phase Complete</h2></div>${closeBtn}</div>
    <div class="patchwrap">${patchSvg(g, true)}</div>
    <section class="card"><div class="grid2"><div><div class="big">${st.str}</div><div class="small muted">Strength Sessions</div></div><div><div class="big">${hmText(st.mins)}</div><div class="small muted">Training Time</div></div>
    <div><div class="big">${st.green}<span class="unit">/${st.len}</span></div><div class="small muted">Green Weeks</div></div><div><div class="big">${st.rides}</div><div class="small muted">Gravity Rides</div></div></div></section>
    <button class="btn primary block" data-act="patchsew" data-n="${g.n}">Sew It On</button>`);
}
// a finished phase opens its patch once, on Today; phases that ended long ago are marked seen quietly
function patchCheck(){
  if (!Store.ready || tab !== "today" || overlay.querySelector(".sheet")) return;
  const seen = lsGet("dh-patchseen", []), done = patchSegs().filter(patchDone), old = ymd(addDays(new Date(), -14));
  const quiet = done.filter(g => patchRange(g).b < old && !seen.includes(g.n)).map(g => g.n);
  if (quiet.length) lsSet("dh-patchseen", seen.concat(quiet));
  const g = done.find(x => !seen.includes(x.n) && !quiet.includes(x.n)); if (g) openPatch(g.n);
}
function patchesCard(){
  const segs = patchSegs(); if (!segs.length) return ""; const got = segs.filter(patchDone).length;
  return `<section class="card stack"><div class="row between"><span class="label">Patches</span><span class="small muted num">${got} / ${segs.length}</span></div>
    <div class="patchrow" style="grid-template-columns:repeat(${Math.max(9, segs.length)},minmax(0,1fr))">${segs.map(g => patchDone(g) ? `<button type="button" class="pp got" data-act="patch" data-n="${g.n}" aria-label="${esc(`Phase ${g.n} · ${g.name}`)}">${patchSvg(g, false)}</button>` : `<span class="pp" aria-hidden="true"></span>`).join("")}</div></section>`;
}

/* ----- Plunder: everything earned in one place, opened from the chest in the header ----- */
function openPlunder(){
  openSheet(`<div class="sheethead" data-plate="chest"><div><h2 class="t30">Plunder</h2></div>${closeBtn}</div>
    ${rankCard()}${patchesCard()}${trophyCard()}${punchCard()}${streaksCard(current())}`);
}

/* ----- Race HQ: flags for the Race page (black flag card opens Plunder, checkered flag opens Races) ----- */
const FLAG_W = "M8 6 C15 3 21 9 29 6 C34 4 38 5 43 6 L43 30 C38 29 34 28 29 30 C21 33 15 27 8 30 Z";
const flagPoleSvg = c => `<path d="M6 3 V46" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><circle cx="6" cy="3.5" r="2.6" fill="${c}"/>`;
const JOLLY_SVG = (px, pole) => `<svg class="jolly" viewBox="0 0 48 48" width="${px}" height="${px}" aria-hidden="true">${pole ? flagPoleSvg(pole) : ""}<path class="fc" d="${FLAG_W}"/><g class="xb"><path d="M18 21 L33 28"/><path d="M33 21 L18 28"/></g><path class="sk" transform="translate(18.5 7.5) scale(.58)" d="${SKULL_P}"/></svg>`;
let checkSq = ""; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) if ((r + c) % 2 === 0) checkSq += `<rect x="${8 + c*5}" y="${(3 + r*5.4 + Math.sin(c/1.1)*1.4).toFixed(2)}" width="5" height="5.6"/>`;
const CHECKER_SVG = px => `<svg class="checker" viewBox="0 0 48 48" width="${px}" height="${px}" aria-hidden="true">${flagPoleSvg("#141414")}<clipPath id="ckclip"><path d="${FLAG_W}"/></clipPath><path d="${FLAG_W}" fill="#F7F3EA"/><g clip-path="url(#ckclip)" fill="#0D0D0D">${checkSq}</g><path d="${FLAG_W}" fill="none" stroke="#0D0D0D" stroke-width="1"/></svg>`;
const STRIPES4 = `<span class="str4" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
const PATCH_ICO = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.4"/><path transform="translate(6 6) scale(.5)" fill="currentColor" d="${SKULL_P}"/></svg>`;
const TROPHY_ICO = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 01-10 0z"/><path d="M7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v4M8 20h8"/></svg>`;
function bestStreak(){
  try { let best = null; wkItems().filter(it => !it.life).forEach(it => { const s = habStreak(it); if (s && (!best || s.n * (s.u==="w" ? 7 : 1) > best.n * (best.u==="w" ? 7 : 1))) best = s; });
    return best ? `${best.n}${best.u==="w" ? "w" : ""}` : "0"; } catch(e){ return "0"; }
}
// Black flag card: rank, the flag climbs the pole toward the next rank, and a count for each kind of plunder
function plunderCard(){
  const g = greenWeeks(ymd(addDays(START, RESTART_WK*7))); let i = 0; RANKS.forEach((r, j) => { if (g >= r[1]) i = j; });
  const nx = RANKS[i+1], f = nx ? (g - RANKS[i][1]) / (nx[1] - RANKS[i][1]) : 1;
  const segs = patchSegs(), pg = segs.filter(patchDone).length;
  return `<button type="button" class="bfcard" data-act="plunder" aria-label="Plunder"><div class="mw0"><div class="bflab">${STRIPES4} Plunder</div><div class="bfrank">${esc(RANKS[i][0])}</div>${nx ? `<div class="bfnx">${esc(nx[0])} · ${g} / ${nx[1]} Green Weeks</div>` : ""}</div>
    <div class="bfpole" style="--f:${Math.max(0, Math.min(1, f)).toFixed(2)}"><span class="p"></span><span class="k"></span><span class="fl">${JOLLY_SVG(96)}</span></div>
    <div class="bfchips"><span>${PATCH_ICO} ${pg} / ${segs.length}</span><span>${ico("park", 18)} ${parkDays()} / ${parkTarget()}</span><span>${TROPHY_ICO} ${pbList().length}</span><span>${FLAME} ${bestStreak()}</span></div></button>`;
}

/* ----- Race week: the 7 days before any race ----- */
function raceWeek(){ try { const r = Store.ready && nextRace(); if (!r) return null; const d = daysTo(r.date); return d >= 0 && d <= 7 ? {r, d} : null; } catch(e){ return null; } }
const RW_FLAG = () => `<svg class="rwflag" viewBox="0 0 60 48" aria-hidden="true"><line class="pole" x1="4" y1="2" x2="4" y2="47"/><circle class="knob" cx="4" cy="3" r="3"/><path class="fc" d="M6 5 C18 1 30 10 56 4 L56 30 C36 36 20 26 6 32 Z"/><path class="sk" transform="translate(20 7) scale(.85)" d="${SKULL_P}"/></svg>`;
// Phase Heat: each phase lights one more stripe on Today's action card, full red from Spring Build on
const heatOf = c => c.phase === "M" ? 4 : Math.max(1, Math.min(4, Number(c.phase) || 1));
function flairDraw(){ document.body.classList.toggle("raceweek", tab === "today" && !!raceWeek()); pbCheck(); if (tab === "today") setTimeout(patchCheck, 400); }

TEAM.clicks.push(async (a, t) => {
  if (a === "plunder"){ openPlunder(); return true; }
  if (a === "patch"){ openPatch(t.dataset.n); return true; }
  if (a === "patchsew"){ const seen = lsGet("dh-patchseen", []); if (!seen.includes(Number(t.dataset.n))) lsSet("dh-patchseen", seen.concat(Number(t.dataset.n))); closeOverlay(); try { navigator.vibrate && navigator.vibrate([60, 50, 160]); } catch(e){} toast("Patch Sewn On"); return true; }
  return false;
});

/* ----- Habit streaks: Streaks card on Today (race-side habits) and a flame chip on each Weekly row -----
   Daily-group habits and any habit at 5+ days a week: days in a row; a missed day resets it.
   Fewer days a week: weeks in a row at target (shown from 2 weeks). Today and the current week never break a streak.
   Avoid habits keep their own day count; Days Since habits and habits without a target get none. */
function habStreak(it){
  if (!it || it.avoid || it.gap || !(it.tg > 0)) return null;
  const first = firstLogDate(), today = todayKey();
  if (it.g === "Daily" || it.tg >= 5){
    let n = 0;
    for (let i = 0; i < 800; i++){ const ds = ymd(addDays(parseYmd(today), -i)); if (ds < first) break;
      if (it.on(ds)) n++; else if (i !== 0) break; }
    return n >= 2 ? {n, u:"d"} : null;
  }
  let n = 0;
  for (let off = 0; off >= wkMinOff(); off--){ const got = monWeek(off).filter(ds => ds <= today && ds >= first && it.on(ds)).length;
    if (got >= it.tg) n++; else if (off !== 0) break; }
  return n >= 2 ? {n, u:"w"} : null;
}
const FLAME = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5c.8 3.6 4.2 5.6 5.6 9.2 1.7 4.4-.9 10.3-5.6 10.3S4.7 17.6 6 13.4c.6-2 1.9-3 2.4-4.6.8 1.4.9 2.8.7 4 1.9-2.6 3.4-6.6 2.9-11.3zM12 21c1.9 0 3.2-1.4 3.2-3.3 0-2.2-1.9-3.3-2.6-5.2-1.2 1.6-1.5 3-1.2 4.3-.7-.4-1.2-1.1-1.4-1.9-.8.9-1.2 1.8-1.2 2.9C8.8 19.6 10.1 21 12 21z"/></svg>`;
// one flame tag for a habit's streak (same rule everywhere): flame + "n Days" or "n Wks"
function streakTag(k){ let s = null; try { s = habStreak(wkItems().find(x => x.k === k)); } catch(e){ return ""; } if (!s) return "";
  return `<span class="flmtag">${FLAME}${s.n} ${s.u==="d" ? (s.n===1 ? "Day" : "Days") : (s.n===1 ? "Wk" : "Wks")}</span>`; }
function streakChip(it){ if (wkOff !== 0) return ""; const s = habStreak(it); if (!s) return "";
  return `<span class="stchip" aria-label="Streak ${s.n} ${s.u==="d"?"days":"weeks"}">${FLAME}${s.n}${s.u==="w"?"w":""}</span>`; }
/* A finished group's folded bar: weeks in a row with every habit in the group at target (this week included) */
function groupStreak(g){
  let n = 0;
  for (let off = 0; off >= wkMinOff(); off--){ const its = wkStats(monWeek(off)).filter(it => it.g === g);
    if (its.length && its.every(it => it.full)) n++; else if (off !== 0) break; }
  return n;
}
function groupChip(g){ if (wkOff !== 0) return ""; const n = groupStreak(g); if (!n) return "";
  return `<span class="gstreak" aria-label="Streak ${n} ${n===1?"week":"weeks"}">${FLAME}<b>${n}</b><small>${n===1?"Wk":"Wks"}</small></span>`; }
function streaksTodayCard(){
  let list; try { list = wkItems().filter(it => !it.life).map(it => ({it, s: habStreak(it)})).filter(x => x.s); } catch(e){ console.warn("streaks", e); return ""; }
  if (!list.length) return "";
  list.sort((a, b) => b.s.n * (b.s.u==="w" ? 7 : 1) - a.s.n * (a.s.u==="w" ? 7 : 1));
  return `<section class="card stack stkcard"><span class="label">Streaks</span><div class="stk">${list.slice(0, 4).map((x, i) => `<div class="stt${i===0?" hot":""}"><span class="ti">${lico(x.it.ico, 20)}</span><span class="sn num">${x.s.n}</span><span class="su">${x.s.u==="d" ? "Days" : x.s.n===1 ? "Wk" : "Wks"}</span><span class="sl">${esc(x.it.t)}</span></div>`).join("")}</div></section>`;
}
