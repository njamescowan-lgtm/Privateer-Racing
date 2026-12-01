"use strict";
/* ============ Team: six roles, one daily check-in, the head coach's brief, season goals ============ */
COLLS.push("daily","goals");
COLLS.forEach(cn => { if (!Store[cn]) Store[cn] = []; });
/* ----- one icon set for every small tile (same stroke as the tab bar) ----- */
const ICO = {
  str:'<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>',
  interval:'<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
  skills:'<path d="M12 3L6.5 18h11L12 3zM8.6 12.5h6.8M4 20.5h16"/>',
  commute:'<path d="M8 16H6.5a4 4 0 0 1-.5-8 6 6 0 0 1 11.3-1.5A4.5 4.5 0 0 1 17.5 16H16"/><path d="M13 11l-3 5h4l-3 5"/>',
  ptest:'<path d="M4 16a8 8 0 1 1 16 0M12 16l4-5M3 20h18"/>',
  park:'<path d="M2 4l20 3.5M12 5.8V11M7 11h10M7 11v4h10v-4M9 15v4M15 15v4"/>',
  shuttle:'<path d="M2 16V7h12l4 4h4v5H2zM14 7v4h4"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  trail:'<path d="M2 20l7-12 4 6 3-4 6 10H2z"/>',
  test:'<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 2.5h4M12 2.5v3.5M18.5 6.5l1.5-1.5"/>',
  run:'<path d="M3 17h17a1 1 0 0 1 1 1v1H3v-2zM3 17l1-9 4 1.5 2.5 3 5.5 1 4 2.5"/>',
  hike:'<path d="M7.5 3.5c2 0 3 2 3 5s-1 4.5-3 4.5-3-1.5-3-4.5 1-5 3-5zM6 16h3M16.5 9.5c2 0 3 2 3 5s-1 4.5-3 4.5-3-1.5-3-4.5 1-5 3-5zM15 22h3"/>',
  gym:'<circle cx="12" cy="15" r="6"/><path d="M8.5 10.2V8a3.5 3.5 0 0 1 7 0v2.2"/>',
  mobility:'<path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/>',
  other:'<path d="M12 4v16M4 12h16"/>',
  mind:'<path d="M12 4.5a3 3 0 0 0-5.5-.5 3 3 0 0 0-3 4 3.2 3.2 0 0 0 0 6 3 3 0 0 0 3 4 3 3 0 0 0 5.5-.5V4.5zM12 4.5a3 3 0 0 1 5.5-.5 3 3 0 0 1 3 4 3.2 3.2 0 0 1 0 6 3 3 0 0 1-3 4 3 3 0 0 1-5.5-.5"/>',
  race:'<path d="M5 21V3.5M5 4h12l-2.5 4.5L17 13H5"/>',
  crash:'<path d="M12 3l10 18H2L12 3zM12 10v5M12 18v.01"/>',
  breath:'<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
  track:'<path d="M2 20l7-12 4 6 3-4 6 10H2zM15 9V3l4 1.5-4 1.5"/>',
  tire:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>'};
const ico = (k, px) => `<svg class="ico-t" viewBox="0 0 24 24" width="${px||24}" height="${px||24}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]||ICO.other}</svg>`;
const ACT_ICO = {park:"park", shuttle:"shuttle", trail:"trail", test:"test", run:"run", hike:"hike", gym:"gym", other:"other", commute:"commute", ptest:"ptest", mobility:"mobility"};
const letterIco = L => L==="I" ? "interval" : L==="S" ? "skills" : "str";
const sessIco = s => s.w==="X" ? (ACT_ICO[s.act]||"other") : letterIco(s.w);
const ROLE_ICO = {
  coach:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  trainer:'<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>',
  scout:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>',
  mech:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8 6.2 21l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  fuel:'<path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3zM8 12h8"/>',
  psych:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'};
const roleIco = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ROLE_ICO[k]}</svg>`;
const ROLES = [
  {k:"coach", name:"Head coach", sub:"Season, goals, races, recap"},
  {k:"trainer", name:"Trainer", sub:"Workouts, load, skills, body and crashes"},
  {k:"scout", name:"Line scout", sub:"Tracks, sections, practice runs"},
  {k:"mech", name:"Mechanic", sub:"Bikes, service, setup"},
  {k:"fuel", name:"Nutritionist", sub:"Protein, race fuel, hydration"},
  {k:"psych", name:"Sports psych", sub:"Mind sessions, cue words, breathing"}];
const roleName = k => (ROLES.find(r=>r.k===k)||{}).name || k;
// Later phases plug into these: status lines, home sections, brief items, daily check-in fields, click handlers.
const TEAM = {status:{}, home:{}, brief:[], daily:[], clicks:[]};
ROLES.forEach(r => { TEAM.status[r.k] = []; TEAM.home[r.k] = []; });
let teamRole = lsGet("dh-role", null);
let miniNext = false;
const todayKey = () => ymd(new Date());
const dailyFor = ds => (Store.daily||[]).find(x => x.date===ds) || null;
const recentDaily = n => { const from = ymd(addDays(new Date(), -(n-1))); return (Store.daily||[]).filter(x => x.date >= from).sort((a,b)=>a.date.localeCompare(b.date)); };
const raceShort = r => r.venue || r.name;
function mainBike(){ const bs = Store.bikes.filter(b=>!b.retired); return bs.find(b=>b.raceBike) || bs.find(b=>b.type==="DH") || bs.find(b=>b.type==="Freeride") || bs.find(b=>b.type==="Enduro") || bs[0] || null; }
function serviceDue(){ const out = []; Store.bikes.filter(b=>!b.retired).forEach(b => (b.services||[]).forEach(sv => { const st = svcStatus(b, sv); if (st.cls) out.push({b, sv, st}); })); return out.sort((a,b)=>(b.st.cls==="over")-(a.st.cls==="over")); }

/* ----- restore one of the safety copies kept on the phone ----- */
async function offerSnapRestore(i){
  const snap = (await safetyCopies())[Number(i)||0];
  if (!snap){ toast("No saved copy on this phone."); return; }
  pendingRestore = snap;
  const box = $("#restorebox") || (openSheet(`<div class="sheethead"><div><span class="label">Backup</span><h2 style="font-size:30px">Restore</h2></div>${closeBtn}</div><div id="restorebox"></div>`), $("#restorebox"));
  box.innerHTML = restoreChoice(`${esc(snap.reason||"Copy")}, ${esc(fmtDow(new Date(snap.exportedAt)))}: ${(snap.sessions||[]).length} sessions, ${(snap.races||[]).length} races, ${(snap.bikes||[]).length} bikes.`);
  box.scrollIntoView({block:"nearest"});
}

/* ----- daily check-in: one 20-second form every role reads ----- */
const SLEEP_OPTS = [[5.5,"<6"],[6,"6"],[6.5,"6.5"],[7,"7"],[7.5,"7.5"],[8,"8"],[8.5,"8.5"],[9,"9+"]];
const DAILY_Q = [
  {k:"energy", t:"Energy", lo:"Flat", hi:"Great"},
  {k:"sore", t:"Muscle soreness", lo:"None", hi:"Very sore"},
  {k:"stress", t:"Stress", lo:"Calm", hi:"Very stressed"},
  {k:"mood", t:"Mood", lo:"Low", hi:"Great"}];
function dailyLine(d){ if (!d) return ""; return [d.sleepH?`slept ${Math.round(d.sleepH*10)/10} h`:"", d.energy?`energy ${SCALE_WORDS.energy[d.energy-1]}`:"", d.sore?`soreness ${SCALE_WORDS.sore[d.sore-1]}`:""].filter(Boolean).join(", "); }
let nigReturn = null;
function dailyStreak(){ let n = 0; for (let i=0;i<60;i++){ const k = ymd(addDays(new Date(), -i)); if (dailyFor(k)) n++; else if (i===0) continue; else break; } return n; }
// the weekly recap can read the week's daily check-ins when there's no weekly one
function weekFromDaily(wk){
  const start = addDays(START, (wk-(Store.settings.offset||0))*7); const ks = Array.from({length:7}, (_,i)=>ymd(addDays(start,i)));
  const ds = (Store.daily||[]).filter(x => ks.includes(x.date)); if (!ds.length) return null;
  const avg = k => { const v = ds.map(x=>x[k]).filter(x=>x!=null); return v.length ? v.reduce((a,b)=>a+b,0)/v.length : null; };
  const sh = avg("sleepH"); const sleep = sh==null ? null : sh>=8?5:sh>=7.5?4:sh>=7?3:sh>=6?2:1;
  const r = x => x==null ? null : Math.round(x);
  return {wk, sleep, sleepH: sh==null ? null : Math.round(sh*10)/10, sore:r(avg("sore")), energy:r(avg("energy")), stress:r(avg("stress")), mood:r(avg("mood")), fromDaily:ds.length};
}

/* ----- season goals ----- */
const GOAL_PRESETS = [
  {text:"Close the gap to the median on your weakest section", roles:["scout","trainer"]},
  {text:"Finish every race crash-free", roles:["trainer","psych"]},
  {text:"Cut my % behind the winner at each race", roles:["coach"]},
  {text:"2 or more strength sessions in 4 of every 5 weeks", roles:["trainer"]},
  {text:"4 mind sessions a week from January", roles:["psych"]},
  {text:"Bike race-ready 2 weeks before each A race", roles:["mech"]}];
const goalsActive = () => (Store.goals||[]).filter(g=>!g.done).sort((a,b)=>(a.savedAt||0)-(b.savedAt||0));
function openGoals(){
  const gs = (Store.goals||[]).slice().sort((a,b)=>(a.done?1:0)-(b.done?1:0) || (a.savedAt||0)-(b.savedAt||0));
  const have = new Set(gs.map(g=>g.text));
  const sel = overlay._goalRoles || (overlay._goalRoles = new Set());
  openSheet(`<div class="sheethead"><div><span class="label">Head coach</span><h2 style="font-size:30px">Season goals</h2></div>${closeBtn}</div>
    
    ${gs.length ? `<div class="card" style="padding-block:4px">${gs.map(g=>`<div class="dayitem"><button type="button" class="check" data-act="goaldone" data-id="${esc(g.id)}" aria-pressed="${!!g.done}" style="border:0;padding:0;flex:1"><span class="box">✓</span><span><b>${esc(g.text)}</b><br><span class="small muted" style="text-decoration:none">${esc((g.roles||[]).map(roleName).join(", ")||"Head coach")}</span></span></button><button class="linkbtn small" data-act="goaldel" data-id="${esc(g.id)}">Remove</button></div>`).join("")}</div>` : ""}
    <section class="card stack"><span class="label">Add a goal</span>
      <form id="goaladd" class="stack" style="gap:8px"><input id="goal-new" maxlength="100" placeholder="e.g. Ride the top section without dabbing" aria-label="New goal">
      <div class="daychips" id="goal-roles">${ROLES.map(r=>`<button type="button" data-gr="${r.k}" aria-pressed="${sel.has(r.k)}">${esc(r.name)}</button>`).join("")}</div>
      <button class="btn sm primary" type="submit">Add goal</button></form>
      ${GOAL_PRESETS.filter(p=>!have.has(p.text)).length ? `<span class="label" style="margin-top:6px">Or tap one to add it</span>${GOAL_PRESETS.filter(p=>!have.has(p.text)).map(p=>`<button class="btn sm ghost" data-act="goalpreset" data-t="${esc(p.text)}" style="justify-content:flex-start;text-align:left;text-transform:none;letter-spacing:0;font-family:var(--body);font-weight:600">+ ${esc(p.text)}</button>`).join("")}` : ""}
    </section>`);
  overlay._goalRoles = sel;
  $("#goal-roles").addEventListener("click", e => { const b = e.target.closest("[data-gr]"); if (!b) return; const k = b.dataset.gr; sel.has(k) ? sel.delete(k) : sel.add(k); b.setAttribute("aria-pressed", String(sel.has(k))); });
  $("#goaladd").addEventListener("submit", async e => { e.preventDefault(); const t = $("#goal-new").value.trim(); if (!t) return; await Store.put("goals", {text:t, roles:[...sel], done:false, savedAt:Date.now()}); overlay._goalRoles = new Set(); openGoals(); });
}
function goalsCard(){
  const gs = goalsActive();
  return `<section class="card stack"><div class="row between"><span class="label">Season goals</span><button class="linkbtn small" data-act="goals">${gs.length?"Edit":"Set goals"}</button></div>
    ${gs.length ? `<ol class="movelist">${gs.map((g,i)=>`<li><span>${i+1}</span><span>${esc(g.text)}</span></li>`).join("")}</ol>` : ``}
    ${(Store.goals||[]).some(g=>g.done) ? `<div class="small" style="color:var(--good);font-weight:600">✓ ${(Store.goals||[]).filter(g=>g.done).length} done</div>` : ""}</section>`;
}

/* ----- 10-minute version: for low-energy days, still counts as a session ----- */
function miniSteps(L, ctx){
  const S = []; const def = workoutDef(L, ctx); const add = o => S.push(Object.assign({part:o.part||"Main block"}, o));
  add({k:"rest", secs:10, name:"10-minute version", cue:"Short and done beats skipped. Mat out, no backpack needed", sec:"Get ready", part:"Warm-up"});
  warmupList(hasBar(ctx)).slice(0,4).forEach((w,i) => add({k:"work", secs:30, name:w[0], cue:w[1], sec:`Warm-up · ${i+1} of 4`, part:"Warm-up"}));
  for (let r=1;r<=2;r++) def.st.forEach((st,si) => { const mv = moveFor(st, Object.assign({}, ctx, {phase:1, week:3}));
    add({k:"work", secs:40, name:mv.move, cue:mv.detail, target:mv.target, sec:`Round ${r} of 2 · move ${si+1} of ${def.st.length}`, st:st.k});
    add({k:"rest", secs:20, name:"Rest", sec:`Round ${r} of 2`, log:{key:`${st.k}|r${r}`, st:st.k, move:mv.move, n:r, hold:mv.hold?1:0, side:mv.side?1:0, def:firstNum(mv.target)}}); });
  return S;
}

/* ----- Bodyweight circuit: no gear, about 12 min, counts as the day's workout ----- */
function bwSteps(){
  const S = []; const add = (name, secs, cue, sec, part) => S.push({k:"work", secs, name, cue, sec, part:part||"Main block"});
  const rest = (secs, sec, part) => S.push({k:"rest", secs, name:"Rest", sec, part:part||"Main block"});
  S.push({k:"rest", secs:10, name:"Bodyweight Circuit", cue:"Mat out. Two rounds", sec:"Get ready", part:"Main block"});
  const R1 = [["Leg raises","Lower back pressed down, slow on the way down"],["Kickstand squats","Back foot on its toes for balance, most weight on the front leg"],["Shoulder-tap push-ups","Push-up, then tap each shoulder. Hips still"],["Scapular push-ups","Arms straight, squeeze and spread the shoulder blades"],["Side lunges","Sit back into the hip, alternate sides"],["Crunches","Chin to the ceiling"]];
  R1.forEach(([n,c],i) => add(n, 60, c, `Round 1 · ${i+1} of ${R1.length}`));
  rest(60, "Round 1 done");
  const R2 = [["Flutter kicks","Small fast kicks, lower back down"],["Kickstand squat, left","Left foot in front"],["Kickstand squat, right","Right foot in front"],["Shoulder-tap push-ups","Hips still"],["Side lunge, left","Sit back into the left hip"],["Side lunge, right","Sit back into the right hip"],["Scapular rolls","Roll both directions"],["Crunches","Chin to the ceiling"]];
  R2.forEach(([n,c],i) => { add(n, 30, c, `Round 2 · ${i+1} of ${R2.length}`); if (i < R2.length-1) rest(10, "Round 2"); });
  return S;
}

/* ----- the head coach's daily brief ----- */
function todaysSession(c){
  const items = plannedFor(c.today); const ctx = ctxOf(c);
  const doneToday = Store.sessions.filter(s => s.date===ymd(c.today) && !(s.w==="X" && s.act==="commute")); // a commute never stands in for the day's session
  const str = items.find(it => !["S","I"].includes(it.L));
  const wkS = Store.sessions.filter(s => s.wk===c.wk);
  const doneL = new Set(wkS.filter(isStrength).map(s=>s.w));
  const left = lettersOf(c).filter(L => !doneL.has(L));
  if (str && !isDone(str)) return {L:str.L, kind:"str", name:workoutDef(str.L, ctx).name};
  const sk = items.find(it => it.L==="S"); if (sk && !rideDone(c.wk)) return {L:"S", kind:"ride"};
  if (doneToday.length) return {kind:"done", s:doneToday[0]};
  // a planned strength day earlier this week that wasn't done: offer it as a make-up, never as a failure
  const missed = []; for (let i=1;i<=6;i++){ const d = addDays(c.today, -i); if (d < c.weekStart) break; plannedFor(d).forEach(it => { if (!["S","I"].includes(it.L) && !isDone(it)) missed.push({it, d}); }); }
  if (missed.length && left.length && !raceSoon(c.today)){ const m0 = missed[missed.length-1]; const L = left.includes(m0.it.L) ? m0.it.L : left[0]; return {L, kind:"catchup", name:workoutDef(L, ctx).name, day:DOW[m0.d.getDay()]}; }
  return {kind:"rest"};
}
TEAM.brief.push(c => {
  const out = []; const d = dailyFor(ymd(c.today)); const x = activeRtr();
  if (x) out.push({p:1, role:"trainer", t:`Return to ride, step ${x.rtr.step} of 6: ${RTR_STEPS[x.rtr.step-1].t.toLowerCase()}. Nothing beyond this step today.`, act:"rtr", id:x.id, btn:"Open"});
  else if (lowDay(d)) { const ts = todaysSession(c); out.push({p:1, role:"trainer", t: ["str","catchup","skills"].includes(ts.kind) ? `Rough morning (${dailyLine(d)}). Do the 10-minute version or just mobility. It still counts.` : `Rough morning (${dailyLine(d)}). Good thing it's a rest day: easy on yourself, early night.`, low:1}); }
  const rs = raceSoon(c.today); if (rs) out.push({p:1, role:"coach", t:`${raceShort(rs)} ${daysTo(rs.date)<=0?"is on":`in ${daysTo(rs.date)} day${daysTo(rs.date)>1?"s":""}`}: no strength work now. Easy spin, sleep, and the pre-race routine.`, next:{act:"race", id:rs.id, tab:"day", label: daysTo(rs.date)<=0 ? "Open race day" : "Race-day plan and kit"}});
  return out;
});
TEAM.brief.push(c => {
  if (activeRtr() || raceSoon(c.today)) return [];
  const ts = todaysSession(c); const dd = dailyFor(ymd(c.today)); const low = lowDay(dd); const rd = readiness(dd); const rdTxt = rd && !low ? ` Readiness ${rd.label.toLowerCase()} (${dailyLine(dd)}).` : "";
  if (ts.kind==="str") return [{p:2, role:"trainer", t:`Workout ${ts.L==="AC"?"A+C":ts.L}, ${ts.name.toLowerCase()}. 20 to 30 min, or the 10-minute version if you're flat.${rdTxt}`, next:{act:"preview", w:ts.L, label:low?`10-min version of Workout ${ts.L==="AC"?"A+C":ts.L}`:`Start Workout ${ts.L==="AC"?"A+C":ts.L}`, mini:low}}];
  if (ts.kind==="ride") return [{p:2, role:"trainer", t:"Trail Ride. 1.5 to 2.5 h on the race bike.", next:{act:"logride", label:"Log Ride", alt:{act:"skpick", label:"Drills"}}}];
  if (ts.kind==="catchup") return [{p:2, role:"trainer", t:`Workout ${ts.L==="AC"?"A+C":ts.L} slid from ${ts.day}. Do it today and you're right on track. No catching up beyond that.${rdTxt}`, next:{act:"preview", w:ts.L, label:low?`10-min version of Workout ${ts.L==="AC"?"A+C":ts.L}`:`Start Workout ${ts.L==="AC"?"A+C":ts.L}`, mini:low}}];
  if (ts.kind==="done") return [{p:2, role:"trainer", t:`✓ ${sessionTitle(ts.s)} done today. Nice. Eat, hydrate, rest.`}];
  return [{p:2, role:"trainer", t:"Rest day. Your commute is the easy ride: keep it conversational."}];
});
TEAM.brief.push(c => {
  const out = []; const nr = nextRace(c.today); if (!nr) return out; const d = daysTo(nr.date);
  serviceDue().filter(x => x.st.cls==="over" || d <= 42).slice(0,1).forEach(x => out.push({p:3, role:"mech", t:`${x.sv.name} ${x.st.cls==="over"?"is due now":"is due soon"} on ${x.b.name} (${x.st.h} of ${x.sv.hours} h).`, act:"role", k:"mech", btn:"Bike"}));
  if (d <= 21 && d >= 1 && !nr.licence) out.push({p:3, role:"coach", t:`Pick your licence for ${raceShort(nr)} (${d} days).`, act:"race", id:nr.id, btn:"Race info"});
  if (d <= 7 && d >= 0 && !(nr.sections||[]).length) out.push({p:3, role:"scout", t:`No track sections yet for ${raceShort(nr)}. Map them on the track walk.`, act:"race", id:nr.id, tab:"track", btn:"Track"});
  if (d <= 3 && d >= 0){ const kit = nr.kit||{}; const nk = (kit.items||DEFAULT_KIT).length, dk = (kit.done||[]).length; if (dk < nk) out.push({p:3, role:"coach", t:`Kit list ${dk} of ${nk} packed for ${raceShort(nr)}.`, act:"race", id:nr.id, tab:"day", btn:"Kit"}); }
  if (d <= 2 && d >= 0 && !nr.start) out.push({p:3, role:"coach", t:`Add your start time for ${raceShort(nr)} so the race-day timeline fills in.`, act:"race", id:nr.id, tab:"day", btn:"Add"});
  return out;
});
TEAM.brief.push(c => {
  const out = []; if (c.before) return out; const dow = c.today.getDay(); const wkS = Store.sessions.filter(s=>s.wk===c.wk);
  if ([6,0,1].includes(dow) && skillsFor(ctxOf(c)) && !rideDone(c.wk) && !plannedFor(c.today).some(it=>it.L==="S")) out.push({p:4, role:"trainer", t:"Trail Ride still open this week.", act:"logride", btn:"Log Ride"});
  if (c.phase!=="M" && (c.deload || c.wk===0) && !Store.benchmarks.some(b => b.wk===c.wk)) out.push({p:4, role:"trainer", t:"Benchmark week: test fresh at the start of a session.", act:"bench", btn:"Record"});
  if (dayIdx(c.today) >= 90){ const lt = Store.sessions.filter(s=>s.w==="X"&&s.act==="test").map(s=>s.date).sort().pop(); if (!lt || daysTo(lt) < -28) out.push({p:4, role:"trainer", t:"Monthly timed test run: same 1 to 3 minute section, filmed.", act:"quicklog", w:"test", btn:"Log"}); }
  if (c.phase!=="M" && !c.before){ const phStart = (c.phase-1)*6; if (!Store.assessments.some(x=>x.wk>=phStart && x.wk<=c.wk)) out.push({p:4.5, role:"trainer", t:`Rate your riding skills for Phase ${c.phase} (2 minutes).`, act:"assess", btn:"Rate"}); }
  return out;
});
TEAM.brief.push(c => {
  const f = latestFocus(); if (f) return [{p:5, role:"coach", t:`Focus from ${raceShort(f.race)}: ${f.focus[0]}.`}];
  const g = goalsActive(); if (g.length){ const pick = g[dayIdx(c.today) % g.length]; return [{p:5, role:"coach", t:`Season goal: ${pick.text}.`}]; }
  return [{p:5, role:"coach", t:"Set 3 to 5 season goals so the team knows what you're chasing.", act:"goals", btn:"Set goals"}];
});
function briefHeader(c){
  const nr = nextRace(c.today); const parts = [];
  if (nr){ const d = daysTo(nr.date); parts.push(`${raceShort(nr)} ${d<=0?"today":d===1?"tomorrow":d<70?`in ${d} days`:`in ${Math.round(d/7)} weeks`}.`); }
  if (c.before) parts.push(`Program starts ${fmtDow(START)}.`);
  return parts.join(" ") || "Here's today.";
}
function briefItems(c){
  const items = [];
  TEAM.brief.forEach((f,i) => { try { (f(c)||[]).forEach(x => { if (x){ x.o = i; items.push(x); } }); } catch(e){ console.warn("brief", e); } });
  return items.sort((a,b) => a.p-b.p || a.o-b.o);
}
function itemBtn(x, cls){
  if (!x.act) return "";
  const attrs = [`data-act="${x.act}"`, x.wk!=null?`data-wk="${x.wk}"`:"", x.id?`data-id="${esc(x.id)}"`:"", x.w?`data-w="${esc(x.w)}"`:"", x.k?`data-k="${esc(x.k)}"`:"", x.tab?`data-tab2="${esc(x.tab)}"`:""].join(" ");
  return `<button class="${cls||"linkbtn small"}" ${attrs}>${esc(x.btn||"Open")}</button>`;
}
function briefSplit(t, label){
  // Big hero title = the first short sentence; the rest becomes the one-line sub.
  const m = String(t||"").match(/^([^.:!?]+[.!?])\s+([\s\S]*)$/);
  if (m && m[1].split(/\s+/).length <= 6) return {title:m[1], sub:m[2]};
  return {title:(label||"Today")+".", sub:t||""};
}
function briefRest(c){
  const items = briefItems(c); const nextIt = items.find(x => x.next);
  const rest = items.filter(x => x!==nextIt && !(nextIt && nextIt.next.act==="mobility" && /^Rest day\./.test(x.t)));
  return {nextIt, rest};
}
function briefCard(c){
  const {nextIt, rest} = briefRest(c);
  const n = nextIt && nextIt.next;
  const alert = rest.find(x => x.p<=1);
  let h = `<section class="card stack brief"><span class="stripes" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="label">${esc(fmtDow(c.today))} · ${n?"Do this next":"Head coach"}</span>`;
  if (n){
    const sp = briefSplit(nextIt.t, n.label);
    h += `<h2 class="herot">${esc(sp.title)}</h2>${sp.sub?`<p class="herosub">${esc(sp.sub)}</p>`:""}<button class="btn primary block" data-act="${n.mini?"startmini":n.act}" data-w="${esc(n.w||"")}" ${n.id?`data-id="${esc(n.id)}"`:""} ${n.tab?`data-tab2="${esc(n.tab)}"`:""}>${esc(n.label)}</button>${n.alt?`<button class="linkbtn small" data-act="${esc(n.alt.act)}" style="align-self:center">${esc(n.alt.label)}</button>`:n.mini||n.act!=="preview"||!isStrength({w:n.w})?"":(["S","I"].includes(n.w)?"":`<button class="linkbtn small" data-act="startmini" data-w="${esc(n.w)}" style="align-self:center">Low energy? 10-minute version</button>`)}`;
  } else h += `<h2 class="herot">${esc(briefHeader(c))}</h2>`;
  if (alert) h += `<div class="heroalert"><span class="who">${roleIco(alert.role)}</span><span><b>${esc(roleName(alert.role))}:</b> ${esc(alert.t)} ${itemBtn(alert)}</span></div>`;
  return h + `</section>`;
}
function briefMore(c){
  const {rest} = briefRest(c);
  const list = rest.filter(x => x.p>1 || x!==rest.find(y => y.p<=1));
  return list.length ? `<section class="card stack"><span class="label">From your crew</span><ul class="brieflist">${list.map(x => `<li><span class="who">${roleIco(x.role)}</span><span><b>${esc(roleName(x.role))}:</b> ${esc(x.t)} ${itemBtn(x)}</span></li>`).join("")}</ul></section>` : "";
}
function waterRow(c){
  const ds = ymd(c.today), ml = (dailyFor(ds)||{}).water || 0, goal = waterGoal(ds), L = v => (Math.round(v/100)/10).toString();
  const done = ml >= goal;
  return `<div class="todayrow" style="cursor:default"><span class="grow" style="min-width:0"><b>${done?"✓ ":""}Water</b> <span class="muted">· ${L(ml)} of ${L(goal)} L</span><span style="display:block;height:6px;border-radius:3px;background:var(--surface2);margin-top:6px;overflow:hidden"><i style="display:block;height:100%;width:${Math.min(100, ml/goal*100)}%;background:${done?"var(--good)":"var(--accent)"}"></i></span></span>
    ${ml?`<button class="btn sm ghost" data-act="water" data-d="-500" aria-label="Remove 500 ml" style="padding:8px 12px">−</button>`:""}<button class="btn sm primary" data-act="water" data-d="500">+500 ml</button></div>`;
}
function vitRow(c){
  const on = !!(dailyFor(ymd(c.today))||{}).vit, n = habCount("vit", monWeek(0)), tg = habTarget("vit");
  return `<div class="todayrow" style="cursor:default"><span class="grow"><b>${on?"✓ ":""}Vitamins</b> <span class="muted">· ${n}/${tg} this week</span></span><button class="btn sm ${on?"ghost":"primary"}" data-act="vittap">${on?"Taken":"Take"}</button></div>`;
}
function noteRow(c){
  const d = dailyFor(ymd(c.today))||{}, ng = nigActive();
  const txt = [d.note||"", ng.length ? `Niggles: ${ng.map(n=>`${n.area} ${nigPain(n)}/10`).join(", ")}` : ""].filter(Boolean).join(" · ");
  return `<button class="todayrow" data-act="todaynote"><span class="grow" style="min-width:0"><b>${txt?"Note":"+ Note"}</b>${txt?` <span class="muted">· ${esc(txt)}</span>`:""}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>`;
}
function checkinRow(c){
  const d = dailyFor(ymd(c.today));
  const chev = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
  const am = !!(d && (d.energy || d.sore || d.stress || d.mood || d.bed || d.wake));
  const pm = !!(d && (d.moodPM || d.grateful));
  const half = (side, on) => `<span class="cihalf ${side}${on?" on":""}"><i></i></span>`;
  return `<button class="todayrow cirow${am&&pm?" done":""}" data-act="daily"><span class="ciarc" aria-hidden="true">${half("l",am)}${half("r",pm)}<span class="cihz"></span></span><span class="grow"><b>Daily Check-In</b><span class="cipips"><em class="${am?"on":""}">AM</em><em class="${pm?"on":""}">PM</em></span></span>${chev}</button>`;
}

/* ----- Team tab and role homes ----- */
function roleStatus(k, c){
  let line = null, dot = false;
  TEAM.status[k].forEach(f => { try { const s = f(c); if (!s) return; if (s.dot) dot = true; if (!line || (s.dot && !line.dot)) line = s; } catch(e){ console.warn("status", e); } });
  return {t: line ? line.t : "", dot};
}
TEAM.status.coach.push(c => { const nr = nextRace(c.today); const g = goalsActive().length; if (!g) return {t:"No season goals set yet", dot:true}; return {t: nr ? `${raceShort(nr)} in ${daysTo(nr.date)} days · ${g} goal${g>1?"s":""}` : `${g} season goal${g>1?"s":""}`}; });
TEAM.status.trainer.push(c => { const x = activeRtr(); if (x) return {t:`Return to ride: step ${x.rtr.step} of 6`, dot:true}; const ts = todaysSession(c); return {t: ts.kind==="str" ? `Today: Workout ${ts.L==="AC"?"A+C":ts.L}` : ts.kind==="ride" ? "Today: Trail Ride" : ts.kind==="done" ? "✓ Trained today" : "Rest day"}; });
TEAM.status.trainer.push(c => (c.phase!=="M" && (c.deload || c.wk===0) && !Store.benchmarks.some(b => b.wk===c.wk)) ? {t:"Benchmarks due this week", dot:true} : null);
TEAM.status.scout.push(c => { const nr = nextRace(c.today); if (!nr) return {t:"Add races to start a track page"}; const n = (nr.sections||[]).length; const d = daysTo(nr.date); return {t: n ? `${n} section${n>1?"s":""} mapped for ${raceShort(nr)}` : `${raceShort(nr)}: walk and map it in race week`, dot: !n && d <= 7}; });
TEAM.status.mech.push(c => { if (!mainBike()) return {t:"Add your bike", dot:true}; const sd = serviceDue(); if (sd.length) return {t:`${sd[0].sv.name}: ${sd[0].st.txt.toLowerCase()}`, dot: sd[0].st.cls==="over"}; return {t:"All services OK"}; });
TEAM.status.fuel.push(c => Store.settings.weight ? {t:`Body weight ${Store.settings.weight} kg`} : {t:"Set your body weight to get targets", dot:true});
TEAM.status.psych.push(c => ({t:"Breathing tools and pre-race routine"}));

function renderTeam(c){
  if (teamRole && ROLES.some(r=>r.k===teamRole)) return renderRole(teamRole, c);
  const st = ROLES.map(r => ({r, s: roleStatus(r.k, c)}));
  const waiting = st.filter(x => x.s.dot), quiet = st.filter(x => !x.s.dot);
  const chev = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
  const row = (x, cls) => `<button class="rolecard rolerow ${cls||""}" data-act="role" data-k="${x.r.k}"><i class="dot ${x.s.dot?"":"ok"}" aria-label="${x.s.dot?"Needs attention":"All quiet"}"></i><span class="grow"><b>${esc(x.r.name)}</b> <span class="muted">· ${esc(x.s.t||x.r.sub)}</span></span>${chev}</button>`;
  let h = `<div><h2 style="font-size:40px;font-weight:800;text-transform:uppercase;line-height:1">Crew</h2><div class="small muted" style="margin-top:4px">${waiting.length?`<b style="color:var(--warn)">${waiting.length} need${waiting.length===1?"s":""} you</b> · `:""}${quiet.length} all quiet</div></div>`;
  if (waiting.length){
    const f = waiting[0];
    h += `<section class="card stack brief"><span class="stripes" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="label">${esc(f.r.name)} · first up</span><h2 class="herot" style="font-size:clamp(30px,9vw,38px)">${esc(f.s.t||f.r.sub)}</h2><button class="btn primary block rolecard" data-act="role" data-k="${f.r.k}">Open ${esc(f.r.name.toLowerCase())}</button></section>`;
    if (waiting.length>1) h += `<span class="label" style="margin-top:6px">Waiting on you</span><div class="crewlist">${waiting.slice(1).map(x => row(x)).join("")}</div>`;
  }
  if (quiet.length) h += `<span class="label" style="margin-top:6px">All quiet</span><div class="crewlist">${quiet.map(x => row(x, "quiet")).join("")}</div>`;
  if (!dailyFor(ymd(c.today))) h += checkinRow(c);
  view.innerHTML = h;
}
function renderRole(k, c){
  const r = ROLES.find(x=>x.k===k);
  let h = `<div class="stack" style="gap:6px"><button class="linkbtn small" data-act="teamback" style="align-self:flex-start">‹ Crew</button><div class="row" style="gap:12px"><span class="ico big">${roleIco(k)}</span><div style="min-width:0"><h2 style="font-size:28px">${esc(r.name)}</h2></div></div></div>`;
  TEAM.home[k].slice().sort((a,b)=>a.o-b.o).forEach(s => { try { h += s.fn(c) || ""; } catch(e){ console.warn("home", k, e); } });
  view.innerHTML = h;
  hydratePhotos(view);
}
// Head coach
TEAM.home.coach.push({o:10, fn:c => goalsCard()});
TEAM.home.coach.push({o:20, fn:c => seasonCard(c)});
TEAM.home.coach.push({o:30, fn:c => focusCard()});
TEAM.home.coach.push({o:40, fn:c => recapCard(progWk==null ? c.wk : progWk, c)});
// Trainer
TEAM.home.trainer.push({o:5, fn:c => rtrBanner()});
TEAM.home.trainer.push({o:10, fn:c => { const ds = recentDaily(7); if (!ds.length) return `<section class="card row between" style="gap:12px"><div style="min-width:0;flex:1"><span class="label">Readiness</span></div><button class="btn sm primary" data-act="daily">Check in</button></section>`;
  const sl = ds.map(x=>x.sleepH).filter(Boolean); const avg = sl.length ? (sl.reduce((a,b)=>a+b,0)/sl.length).toFixed(1) : null; const short = ds.slice(-3).filter(x=>x.sleepH && x.sleepH<7).length;
  return `<section class="card stack"><span class="label">Sleep and recovery · last 7 days</span><div class="grid3"><div><div class="big">${avg??"–"}</div><div class="small muted">avg sleep (h)</div></div><div><div class="big">${ds.length}</div><div class="small muted">check-ins</div></div><div><div class="big">${dailyStreak()}</div><div class="small muted">day streak</div></div></div>${short>=3?`<div class="advice warn">Under 7 hours three nights running. Sleep is the cheapest speed you'll find: aim for an earlier night.</div>`:""}</section>`; }});
TEAM.home.trainer.push({o:20, fn:c => loadCard(c)});
TEAM.home.trainer.push({o:30, fn:c => skillsCard(c)});
TEAM.home.trainer.push({o:40, fn:c => testsCard()});
TEAM.home.trainer.push({o:50, fn:c => `<section class="card row between" style="gap:12px"><div style="min-width:0;flex:1"><span class="label">Benchmarks</span></div><div class="row" style="gap:6px"><button class="btn sm ghost" data-act="gotoprog">Trends</button><button class="btn sm primary" data-act="bench">Record</button></div></section>`});
TEAM.home.trainer.push({o:90, fn:c => crashLogHtml()});
// Line scout
TEAM.home.scout.push({o:10, fn:c => { const up = racesSorted().filter(r => raceDay(r) >= ymd(c.today));
  if (!up.length) return `<div class="empty">Add your races and each one gets a track page: sections, photos with your lines drawn on, and practice runs. <br><br><button class="btn primary" data-act="races">Add races</button></div>`;
  return `<section class="card stack"><span class="label">Upcoming tracks</span>${up.map(r => `<div class="dayitem"><span class="tag ${r.pri==="B"?"":"done"}">${ico("race")}</span><div class="grow"><b>${esc(r.name)}</b><div class="small muted">${(r.sections||[]).length} sections · ${(r.runs||[]).length} practice runs · ${daysTo(r.date)} days</div></div><button class="btn sm ghost" data-act="race" data-id="${esc(r.id)}" data-tab2="track">Track</button></div>`).join("")}</section>`; }});
// Mechanic
TEAM.home.mech.push({o:10, fn:c => garageHtml()});
// Nutritionist
TEAM.home.fuel.push({o:10, fn:c => `<section class="card row between" style="gap:12px"><div style="min-width:0"><span class="label">Body Weight</span><div style="font-weight:700">${Store.settings.weight?`${esc(Store.settings.weight)} kg`:"–"}${Store.settings.wtGoal?`<span class="small muted"> · Race ${esc(Store.settings.wtGoal)} kg</span>`:""}</div></div><button class="btn sm primary" data-act="daily">Log</button></section>`});
// Sports psych
TEAM.home.psych.push({o:50, fn:c => `<section class="card stack"><span class="label">Breathing</span>${BREATH.map(b=>`<button class="dayitem" data-act="breath" data-k="${b.k}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><span class="tag">${ico("breath")}</span><div class="grow"><b>${esc(b.name)}</b><div class="small muted">${b.phases.map(p=>p[1]).join("-")}</div></div></button>`).join("")}</section>
  <section class="card stack"><span class="label">Race day</span><div><b>Pre-race routine</b><div class="small muted">25 min</div></div><button class="btn primary block" data-act="routine">Start routine</button></section>`});

async function teamClick(a, t){
  switch(a){
    case "role": teamRole = t.dataset.k; lsSet("dh-role", teamRole); tab = "team"; lsSet("dh-tab", tab); closeOverlay(); render(); window.scrollTo(0,0); return true;
    case "teamback": teamRole = null; lsSet("dh-role", null); render(); window.scrollTo(0,0); return true;
    case "daily": openDaily(t.dataset.d); return true;
    case "savedaily": await saveDaily(t.dataset.d || todayKey()); return true;
    case "goals": openGoals(); return true;
    case "goalpreset": { const p = GOAL_PRESETS.find(x=>x.text===t.dataset.t); if (p) await Store.put("goals", {text:p.text, roles:p.roles, done:false, savedAt:Date.now()}); openGoals(); toast("Goal added"); return true; }
    case "goaldone": { const g = Store.goals.find(x=>x.id===t.dataset.id); if (g){ await Store.put("goals", Object.assign({}, g, {done:!g.done, doneAt:g.done?null:Date.now()})); if (!g.done) toast("Goal done. Big win."); } openGoals(); return true; }
    case "goaldel": await Store.del("goals", t.dataset.id); openGoals(); return true;
    case "gotoprog": tab = "log"; logSub = "progress"; lsSet("dh-tab", tab); lsSet("dh-logsub", logSub); render(); window.scrollTo(0,0); return true;
    case "startmini": closeOverlay(); miniNext = true; startRun(t.dataset.w); return true;
    case "startbw": closeOverlay(); miniNext = 2; startRun(t.dataset.w); return true;
    case "snaprestore": await offerSnapRestore(t.dataset.i); return true;
  }
  return false;
}
TEAM.clicks.push(teamClick);
document.addEventListener("submit", async e => {
  if (e.target.id !== "tgform") return; e.preventDefault();
  const g = Number($("#wt-goal").value), p = Number($("#pk-goal").value), patch = {};
  if ($("#wt-goal").value){ if (!(g >= 40 && g <= 150)){ toast("Enter a race weight in kg."); return; } patch.wtGoal = Math.round(g*10)/10; }
  if ($("#pk-goal").value){ if (!(p >= 1 && p <= 200)){ toast("Enter a number of park days."); return; } patch.parkTarget = Math.round(p); }
  await Store.setSettings(patch); toast("Targets saved");
});
TEAM.brief.push(c => { if (c.before || c.today.getDay()!==0) return []; const has = Store.checkins.some(x=>x.wk===c.wk); return has ? [] : [{p:4.8, role:"coach", t:"Last day of the training week. Your week in one screen.", act:"checkin", wk:c.wk, btn:"See recap"}]; });

/* ============ Team phase 2: mind log, cue words, confidence and nerves, protein, supplements, niggles, mobility ============ */
COLLS.push("mind","niggles","food");
COLLS.forEach(cn => { if (!Store[cn]) Store[cn] = []; });
const wkRange = c => { const a = ymd(c.weekStart), b = ymd(addDays(c.weekStart, 6)); return x => x.date >= a && x.date <= b; };

/* ----- Sports psych: mind log and weekly goal ----- */
const MIND_TYPES = [
  {k:"med", t:"Meditation", min:10}, {k:"happier", t:"Happier", min:10}, {k:"breath", t:"Breathing", min:3},
  {k:"imagery", t:"Imagery", min:8}, {k:"sim", t:"Race sim", min:5}, {k:"journal", t:"Journal", min:5}];
const mindType = k => MIND_TYPES.find(m=>m.k===k) || {t:k, min:5};
const mindGoal = () => Store.settings.mindGoal || 4;
const MIND_IDEAS = ["3 minutes of box breathing", "a 10-minute Happier session", "imagery: ride your first three turns at race speed", "journal one thing that went well on the bike this week", "imagery: the hardest section you know, ridden clean", "a physiological sigh, 5 rounds, then 5 minutes of quiet", "imagery: the start gate, beep to first pedal strokes", "journal: what you'll say to yourself in the gate"];
function mindWeek(c){ return (Store.mind||[]).filter(wkRange(c)); }
function mindStreak(c){ // weeks in a row at goal; the current week never breaks it
  let n = 0; for (let w=0; w<52; w++){ const st = addDays(c.weekStart, -7*w); const a = ymd(st), b = ymd(addDays(st,6)); const k = (Store.mind||[]).filter(x=>x.date>=a && x.date<=b).length; if (k >= mindGoal()) n++; else if (w===0) continue; else break; } return n; }
async function mindLog(k, min, note, quiet){
  const c = current(); try { await Store.put("mind", {date:todayKey(), type:k, min:Number(min)||mindType(k).min, note:note||"", savedAt:Date.now()}); } catch(e){ toast("Couldn't save. Try again."); return; }
  const n = mindWeek(c).length, g = mindGoal();
  if (!quiet) toast(n===g ? `Goal hit: ${n} of ${g} this week` : n>g ? `${n} this week. Bonus round.` : `Logged · ${n} of ${g} this week`);
  else toast(`${mindType(k).t} logged · ${n} of ${g} this week`);
}
function mindCard(c){
  const ws = mindWeek(c), g = mindGoal(), n = ws.length, st = mindStreak(c);
  const dots = Array.from({length:Math.max(g, n)}, (_,i) => `<i class="${i<n?"on":""}"></i>`).join("");
  const idea = MIND_IDEAS[(dayIdx(new Date())+70) % MIND_IDEAS.length];
  return `<section class="card stack"><div class="row between"><span class="label">Mind sessions this week</span><span class="small muted">${st?`🔥 ${st} week${st>1?"s":""} at goal`:"Goal: "+g+" a week"}</span></div>
    <div class="mdots" aria-label="${n} of ${g}">${dots}</div>
    <div class="small">${n>=g?"<b>Goal hit.</b> Anything more is a bonus.":`Idea for today: ${esc(idea)}.`}</div>
    <span class="label" style="margin-top:4px">One tap to log</span>
    <div class="mgrid">${MIND_TYPES.map(m=>`<button class="btn sm ghost" data-act="mindlog" data-k="${m.k}">${esc(m.t)}<span class="small muted" style="font-family:var(--body);text-transform:none;letter-spacing:0;font-weight:500">${m.min}m</span></button>`).join("")}</div>
    ${ws.length?`<details class="ref"><summary>This week (${ws.length})</summary>${ws.slice().sort(byDate).map(x=>`<div class="row between small" style="border-top:1px solid var(--line);padding-block:6px"><span>${esc(fmtDow(parseYmd(x.date)))} · ${esc(mindType(x.type).t)} · ${esc(x.min)} min</span><button class="linkbtn" data-act="minddel" data-id="${esc(x.id)}">Remove</button></div>`).join("")}</details>`:""}
    <div class="row between small"><span class="muted">Weekly goal</span><span class="row" style="gap:6px">${[2,3,4,5,6].map(v=>`<button class="chip" data-act="mindgoal" data-v="${v}" aria-pressed="${v===g}" style="${v===g?"background:var(--accent);color:var(--accent-ink);border-color:var(--accent)":""}">${v}</button>`).join("")}</span></div>
    </section>`;
}
TEAM.home.psych.push({o:10, fn:c => mindCard(c)});
TEAM.status.psych.length = 0;
TEAM.status.psych.push(c => { const n = mindWeek(c).length, g = mindGoal(); const dow = c.today.getDay(); const late = [0,1].includes(dow); return {t:`Mind ${n} of ${g} this week${mindStreak(c)?` · 🔥 ${mindStreak(c)}`:""}`, dot: late && n < g}; });
TEAM.brief.push(c => {
  if (c.before) return []; const n = mindWeek(c).length, g = mindGoal(); if (n >= g) return [];
  const daysIn = Math.round((c.today - c.weekStart)/86400000) + 1; const pace = Math.floor(g * daysIn / 7);
  if (n >= pace && daysIn < 6) return [];
  const idea = MIND_IDEAS[(dayIdx(c.today)+70) % MIND_IDEAS.length];
  return [{p:4.2, role:"psych", t:`${n} of ${g} mind sessions this week. Tonight: ${idea}.`, act:"role", k:"psych", btn:"Log one"}];
});

/* ----- Sports psych: cue words, rotating ----- */
const CUE_IDEAS = ["Eyes up","Off the brakes","Heavy feet, light hands","Breathe and commit","Look further","Smooth is fast","Loose arms","Attack","Pedal out","Trust the bike","Elbows out","Quiet hands","Exit speed","Chin over the bars","Let it run","One turn at a time"];
const myCues = () => (Store.settings.cues && Store.settings.cues.length) ? Store.settings.cues : ["Eyes up","Off the brakes","Breathe and commit"];
const cueOfDay = d => { const cs = myCues(); return cs[(dayIdx(d||new Date())+100) % cs.length]; };
function cueChip(){ return `<div class="cue"><span class="label">Cue word today</span><b>${esc(cueOfDay())}</b></div>`; }
function cuesCard(){
  const cs = myCues(); const today = cueOfDay(); const fresh = CUE_IDEAS.filter(x=>!cs.includes(x));
  const pick = fresh[(dayIdx(new Date())*7+3) % Math.max(1,fresh.length)];
  return `<section class="card stack"><span class="label">Cue words</span>
    
    <div class="row wrap">${cs.map(x=>`<span class="chip" style="${x===today?"background:var(--accent);color:var(--accent-ink);border-color:var(--accent)":""}">${esc(x)} <button class="linkbtn" data-act="cuerm" data-t="${esc(x)}" aria-label="Remove ${esc(x)}" style="text-decoration:none">×</button></span>`).join("")}</div>
    <form id="cueadd" class="row" style="gap:8px"><input id="cue-new" maxlength="30" placeholder="Your own cue" aria-label="New cue word" style="flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--surface)"><button class="btn sm" type="submit">Add</button></form>
    ${pick?`<div class="row between small"><span>Try a fresh one: <b>${esc(pick)}</b></span><button class="btn sm ghost" data-act="cueadd" data-t="${esc(pick)}">Add it</button></div>`:""}</section>`;
}
TEAM.home.psych.push({o:20, fn:c => cuesCard()});

/* ----- Sports psych: confidence, nerves, evidence bank ----- */
TEAM.daily.push({k:"conf", t:"Confidence on the bike", lo:"Low", hi:"High"});
function evidence(){
  const out = [];
  (Store.goals||[]).filter(g=>g.done).forEach(g => out.push({t:`Season goal done: ${g.text}`}));
  racesSorted().filter(r=>r.result&&r.result.time).forEach(r => { const pb = pctBehind(r.result); out.push({t:`${r.name}: ${fmtTime(r.result.time)}${r.result.place?`, ${r.result.place}${r.result.field?` of ${r.result.field}`:""}`:""}${pb!=null?` (${pb.toFixed(1)}% back)`:""}`}); });
  const bms = Store.benchmarks.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  BENCH.forEach(b => { const v = bms.map(x=>x[b.k]).filter(x=>x!=null && x!==""); if (v.length>1 && Number(v[v.length-1])>Number(v[0])) out.push({t:`${b.name}: ${v[0]} → ${v[v.length-1]} ${b.unit}`}); });
  const tests = Store.sessions.filter(s=>s.w==="X"&&s.act==="test"&&s.time).sort((a,b)=>a.time-b.time); if (tests.length) out.push({t:`Best test run: ${fmtTime(tests[0].time)}${tests[0].place?` at ${tests[0].place}`:""}`});
  const n = Store.sessions.filter(isStrength).length; if (n >= 5) out.push({t:`${n} strength sessions in the bank`});
  (Store.settings.evidence||[]).forEach((t,i) => out.push({t, mine:i}));
  return out;
}
function evidenceCard(){
  const ev = evidence();
  return `<section class="card stack"><span class="label">Evidence bank</span>
    ${ev.length?`<ul class="evlist">${ev.map(x=>`<li>${esc(x.t)}${x.mine!=null?` <button class="linkbtn small" data-act="evrm" data-i="${x.mine}">Remove</button>`:""}</li>`).join("")}</ul>`:`<div class="small muted">Nothing yet.</div>`}
    <form id="evadd" class="row" style="gap:8px"><input id="ev-new" maxlength="120" placeholder="e.g. Cleaned the rock garden" aria-label="Add evidence" style="flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--surface)"><button class="btn sm" type="submit">Add</button></form></section>`;
}
TEAM.home.psych.push({o:30, fn:c => evidenceCard()});
TEAM.brief.push(c => { const nr = nextRace(c.today); if (!nr) return []; const k = ymd(c.today); if (!(k >= startDate(nr) && k <= raceDay(nr)) && daysTo(startDate(nr)) !== 0) return []; return [{p:1.5, role:"psych", t:`Race day. Read your evidence bank, then your cue: "${cueOfDay(c.today)}".`, act:"evidence", btn:"Read it"}]; });
const RM_SCALE = (r, f, label, lo, hi) => { const v = (r.mind||{})[f]; return `<div class="field"><label>${label}</label><div class="scale">${[1,2,3,4,5].map(n=>`<button type="button" data-act="rmind" data-id="${esc(r.id)}" data-f="${f}" data-v="${n}" aria-pressed="${v===n}">${n}</button>`).join("")}</div><div class="scalelbl"><span>${lo}</span><span>${hi}</span></div></div>`; };
function raceMindPre(r){
  const secCues = (r.sections||[]).filter(s=>s.cue);
  return `<section class="card stack"><span class="label">Head space</span>
    <div class="cue"><span class="label">Your cues</span><b>${esc(cueOfDay())}</b>${secCues.length?`<div class="small" style="margin-top:6px">${secCues.map(s=>`<b>${esc(s.name)}:</b> ${esc(s.cue)}`).join(" · ")}</div>`:""}</div>
    ${RM_SCALE(r, "preNerves", "Nerves before your run", "Calm", "Very nervous")}
    ${RM_SCALE(r, "preConf", "Confidence before your run", "Low", "High")}
    
    <button class="btn ghost block" data-act="evidence">Read your evidence bank</button></section>`;
}
function raceMindPost(r){
  const m = r.mind||{};
  return `<section class="card stack"><span class="label">Mental debrief</span>
    ${RM_SCALE(r, "postNerves", "How nervous were you in the gate?", "Calm", "Very nervous")}
    ${RM_SCALE(r, "postConf", "How confident did you ride?", "Held back", "Full send")}
    <div class="field"><label for="rm-told">What did I tell myself?</label><textarea id="rm-told" data-rmind="told" data-id="${esc(r.id)}">${esc(m.told||"")}</textarea></div>
    <div class="field"><label for="rm-calm">What helped me stay calm?</label><textarea id="rm-calm" data-rmind="calm" data-id="${esc(r.id)}">${esc(m.calm||"")}</textarea></div>
    </section>`;
}
{ const _day = raceDayHtml, _res = raceResultHtml;
  raceDayHtml = r => raceMindPre(r) + _day(r);
  raceResultHtml = r => _res(r) + raceMindPost(r); }
document.addEventListener("change", async e => { const f = e.target.dataset && e.target.dataset.rmind; if (!f) return; const r = raceById(e.target.dataset.id); if (!r) return; await raceSave(r.id, {mind:Object.assign({}, r.mind||{}, {[f]:e.target.value.trim()})}); toast("Saved"); });
function openEvidence(){ openSheet(`<div class="sheethead"><div><span class="label">Sports psych</span><h2 style="font-size:30px">You're ready</h2></div>${closeBtn}</div>${cueChip()}${evidenceCard()}`); }

/* ----- Nutritionist: protein, four feedings ----- */
const PORTIONS = [["Chicken or turkey (palm)",30],["Fish or steak (palm)",28],["Protein shake",25],["Greek yogurt (cup)",20],["Cottage cheese (cup)",25],["3 eggs",18],["Tofu or tempeh (cup)",20],["Beans or lentils (cup)",15],["Milk (big glass)",10],["Jerky (bag)",15]];
function proteinFactor(c){ const b = c.block; if (c.phase===2 || c.phase===3 || b==="build" || b==="lighter" || b==="spring") return 1.6; return 1.4; }
function proteinTarget(c){ const w = Number(Store.settings.weight); return w ? Math.round(w * proteinFactor(c) / 5) * 5 : null; }
const foodFor = ds => (Store.food||[]).find(x=>x.date===ds) || null;
const foodG = ds => ((foodFor(ds)||{}).items||[]).reduce((a,x)=>a+(x.g||0),0);
function proteinCard(c){
  const t = proteinTarget(c); if (!t) return `<section class="card stack"><span class="label">Protein</span><div class="small muted">Set body weight to see a target.</div></section>`;
  const g = foodG(todayKey()), y = foodG(ymd(addDays(new Date(),-1))); const items = (foodFor(todayKey())||{}).items||[];
  const pct = Math.min(100, Math.round(g/t*100)); const per = Math.round(t/4/5)*5;
  return `<section class="card stack"><div class="row between"><span class="label">Protein today</span><span class="small muted">${proteinFactor(c)} g/kg · ${c.phase===2||c.phase===3?"strength phase":"base"}</span></div>
    <div class="row between" style="align-items:flex-end"><div class="big">${g}<span style="font-size:18px;color:var(--muted)"> / ${t} g</span></div><span class="small ${g>=t?"":"muted"}" style="${g>=t?"color:var(--good);font-weight:700":""}">${g>=t?"✓ Target hit":`${items.length} of 4 feedings`}</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="small muted">About ${per} g × 4 meals</div>
    <div class="mgrid">${PORTIONS.map(([n,gr],i)=>`<button class="btn sm ghost" data-act="food" data-i="${i}" style="text-transform:none;letter-spacing:0;font-family:var(--body);font-weight:600;font-size:14px;justify-content:space-between">${esc(n)}<span class="muted">${gr}g</span></button>`).join("")}</div>
    ${items.length?`<div class="row between small"><span class="muted">${items.map(x=>esc(x.n.split(" (")[0])).join(", ")}</span><button class="linkbtn" data-act="foodundo">Undo last</button></div>`:""}
    ${y?`<div class="small muted">Yesterday: ${y} g${y>=t?" ✓":""}</div>`:""}
    </section>`;
}
TEAM.home.fuel.push({o:20, fn:c => proteinCard(c)});
TEAM.status.fuel.length = 0;
TEAM.status.fuel.push(c => { const t = proteinTarget(c); if (!t) return {t:"Set your body weight to get targets", dot:true}; return {t:`Protein ${foodG(todayKey())} of ${t} g today`}; });
TEAM.brief.push(c => { const t = proteinTarget(c); if (!t || c.before) return []; const y = foodG(ymd(addDays(c.today,-1))); return [{p:4.4, role:"fuel", t:`${t} g protein today, about ${Math.round(t/4/5)*5} g a meal.${y?` Yesterday ${y} g${y>=t?", nailed it":""}.`:""}`, act:"role", k:"fuel", btn:"Log"}]; });

/* ----- Nutritionist: supplements ----- */
function suppsCard(){
  const ss = Store.settings.supps || [];
  return `<section class="card stack"><span class="label">Supplements</span>
    ${ss.length?ss.map((x,i)=>`<div class="row between small" style="border-top:1px solid var(--line);padding-top:6px"><span><b>${esc(x.n)}</b>${x.when?` · ${esc(x.when)}`:""}</span><button class="linkbtn" data-act="supprm" data-i="${i}">Remove</button></div>`).join(""):``}
    <form id="suppadd" class="grid2" style="gap:8px"><input id="sp-n" maxlength="40" placeholder="e.g. Creatine 5 g" aria-label="Supplement"><input id="sp-w" maxlength="40" placeholder="When, e.g. daily with breakfast" aria-label="When"><button class="btn sm" type="submit" style="grid-column:1/-1">Add</button></form>
    <div class="advice warn small">Sanctioned races can test. Pick third-party tested products (NSF Certified for Sport or Informed Sport) so nothing banned sneaks in.</div></section>`;
}
TEAM.home.fuel.push({o:40, fn:c => suppsCard()});

/* ----- Trainer (physio side): niggles ----- */
const NIG_AREAS = ["Neck","Shoulder","Elbow","Wrist or hand","Lower back","Hip","Knee","Ankle","Other"];
const NIG_MOVES = {"Knee":["squat","lunge","jump","step","snap"], "Lower back":["deadlift","hinge","swing","good morning","row"], "Shoulder":["push","press","pull","hang","plank"], "Wrist or hand":["push","plank","hang","pull","row"], "Hip":["lunge","squat","bridge","step"], "Ankle":["jump","lunge","step","snap","calf"], "Neck":["neck"], "Elbow":["pull","row","push","hang"]};
const nigActive = () => (Store.niggles||[]).filter(n=>!n.resolved).sort((a,b)=>(b.pain||0)-(a.pain||0));
const nigPain = n => { const u = (n.updates||[]).slice().sort((a,b)=>a.date.localeCompare(b.date)).pop(); return u ? u.pain : n.pain; };
function openNiggle(id){
  const ex = id ? Store.niggles.find(n=>n.id===id) : null; const st = {area: ex?ex.area:null, pain: ex?nigPain(ex):null, affects: ex?!!ex.affects:false};
  openSheet(`<div class="sheethead"><div><span class="label">Trainer · body</span><h2 style="font-size:30px">${ex?"Niggle":"Log a niggle"}</h2></div>${closeBtn}</div>
    <div class="field"><label>Where</label><div class="daychips" id="ng-area">${NIG_AREAS.map(a=>`<button type="button" data-v="${a}" aria-pressed="${st.area===a}">${a}</button>`).join("")}</div></div>
    <div class="field"><label>Pain right now, 0 to 10</label><div class="scale" id="ng-pain" style="grid-template-columns:repeat(11,1fr);gap:3px">${Array.from({length:11},(_,n)=>`<button type="button" data-v="${n}" aria-pressed="${st.pain===n}">${n}</button>`).join("")}</div><div class="scalelbl"><span>None</span><span>Worst</span></div></div>
    <button type="button" class="check" id="ng-aff" aria-pressed="${st.affects}"><span class="box">✓</span><span style="text-decoration:none;color:var(--ink)">It affects my riding</span></button>
    <div class="field"><label for="ng-note">Note</label><input id="ng-note" maxlength="120" value="${esc(ex?ex.note||"":"")}" placeholder="What makes it worse"></div>
    <div class="small muted">Sharp pain, swelling, numbness or anything after a crash: see a physio or doctor.</div>
    <button class="btn primary block" data-act="nigsave" data-id="${esc(ex?ex.id:"")}">Save</button>
    ${ex?`<button class="btn ghost block" data-act="nigok" data-id="${esc(ex.id)}">It's gone. Mark it healed</button>`:""}`);
  overlay._nig = st;
  const pick = (sel, k, num) => $(sel).addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; st[k] = num ? Number(b.dataset.v) : b.dataset.v; $(sel).querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed", String(x===b))); });
  pick("#ng-area","area"); pick("#ng-pain","pain",1);
  $("#ng-aff").addEventListener("click", e => { st.affects = !st.affects; e.currentTarget.setAttribute("aria-pressed", String(st.affects)); });
}
function niggleCard(){
  const ns = nigActive();
  return `<section class="card stack"><div class="row between"><span class="label">Niggles</span><button class="btn sm ghost" data-act="niggle">+ Log</button></div>
    ${ns.length?ns.map(n=>{ const p = nigPain(n); return `<button class="dayitem" data-act="niggle" data-id="${esc(n.id)}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><span class="tag" style="${p>=4?"background:var(--danger);color:#fff":""}">${p}</span><div class="grow"><b>${esc(n.area)}</b><div class="small muted">Pain ${p}/10 · Since ${esc(fmtD(parseYmd(n.date)))}${n.affects?" · affects riding":""}${n.note?` · ${esc(n.note)}`:""}</div></div></button>`; }).join(""):`<div class="small muted">Nothing logged.</div>`}</section>`;
}
TEAM.home.trainer.push({o:8, fn:c => niggleCard()});
function nigglePreview(def, ctx){
  const hot = nigActive().filter(n => nigPain(n) >= 4); if (!hot.length) return "";
  const names = def.st.map(st => moveFor(st, ctx).move); const hit = new Set();
  hot.forEach(n => (NIG_MOVES[n.area]||[]).forEach(kw => names.forEach(nm => { if (nm.toLowerCase().includes(kw)) hit.add(nm); })));
  return `<div class="banner warn"><div><strong>${esc(hot.map(n=>`${n.area} ${nigPain(n)}/10`).join(", "))}.</strong> ${hit.size?`Go easy or use the easier version of: ${esc([...hit].join(", "))}. Skip anything that makes it worse.`:"Nothing in this workout loads it much, but stop any move that hurts."}</div></div>`;
}
TEAM.brief.push(c => {
  const out = []; const hot = nigActive().filter(n => nigPain(n) >= 4);
  if (hot.length) out.push({p:1.2, role:"trainer", t:`${hot[0].area} niggle at ${nigPain(hot[0])}/10. Today's workout flags the moves to ease off.`, act:"niggle", id:hot[0].id, btn:"Update"});
  const old = nigActive().filter(n => nigPain(n) >= 3 && daysTo(n.date) <= -3);
  if (old.length && !hot.length) out.push({p:1.6, role:"trainer", t:`${old[0].area} still sore after ${-daysTo(old[0].date)} days. If it isn't easing, book a physio.`, act:"niggle", id:old[0].id, btn:"Update"});
  return out;
});
TEAM.status.trainer.push(c => { const hot = nigActive().filter(n => nigPain(n) >= 4); return hot.length ? {t:`${hot[0].area} niggle ${nigPain(hot[0])}/10`, dot:true} : null; });

/* ----- Trainer: 10-minute mobility block ----- */
function mobilitySteps(){
  const S = []; const add = (n, secs, cue, sec) => S.push({k:"work", secs, name:n, cue, sec, part:"Mobility"});
  const sw = sec => S.push({k:"rest", secs:5, name:"Switch sides", sw:1, sec, part:"Mobility"});
  S.push({k:"rest", secs:10, name:"Mobility block", cue:"Ten minutes: hips, upper back, wrists. Slow and easy, breathe out into each stretch", sec:"Get ready", part:"Mobility"});
  add("90/90 hip switches", 60, "Sit tall, knees at 90 degrees, rotate side to side slowly", "Hips · 1 of 4");
  add("Hip flexor stretch", 40, "Half kneeling, squeeze the back glute, shift forward", "Hips · 2 of 4 · side 1"); sw("Hips"); add("Hip flexor stretch", 40, "Other side", "Hips · 2 of 4 · side 2");
  add("World's greatest stretch", 40, "Long lunge, elbow to instep, then rotate the arm to the sky", "Hips · 3 of 4 · side 1"); sw("Hips"); add("World's greatest stretch", 40, "Other side", "Hips · 3 of 4 · side 2");
  add("Deep squat hold", 45, "Heels down, elbows push knees out, chest up. Hold a door frame if needed", "Hips · 4 of 4");
  add("Cat-cow", 45, "On hands and knees, round then arch, slow with the breath", "Upper back · 1 of 3");
  add("Thread the needle", 35, "On all fours, slide one arm under, then open it to the sky", "Upper back · 2 of 3 · side 1"); sw("Upper back"); add("Thread the needle", 35, "Other side", "Upper back · 2 of 3 · side 2");
  add("Open book", 35, "Lie on your side, knees bent, open the top arm across", "Upper back · 3 of 3 · side 1"); sw("Upper back"); add("Open book", 35, "Other side", "Upper back · 3 of 3 · side 2");
  add("Wrist circles and finger spreads", 40, "Both directions, then open and close the hands", "Wrists · 1 of 3");
  add("Wrist flexor stretch", 40, "Arm straight, palm up, gently pull the fingers back", "Wrists · 2 of 3");
  add("Forearm extensor stretch", 40, "Arm straight, palm down, gently pull the hand toward you. Great for arm pump", "Wrists · 3 of 3");
  add("Child's pose breathing", 45, "Long slow breaths into your back. Done", "Finish");
  return S;
}
function mobilityCard(c){
  const last = Store.sessions.filter(s=>s.w==="X" && s.act==="mobility").map(s=>s.date).sort().pop();
  return `<section class="card row between" style="gap:12px"><div style="min-width:0;flex:1"><span class="label">Mobility · 10 min</span><div style="font-weight:700">Hips, upper back, wrists</div><div class="small muted">${last?`Last done ${esc(fmtDow(parseYmd(last)))}. `:""}</div></div><button class="btn sm primary" data-act="mobility">Start</button></section>`;
}
TEAM.home.trainer.push({o:12, fn:c => mobilityCard(c)});
ACT_TYPES.splice(ACT_TYPES.length-1, 0, {k:"mobility", name:"Mobility", tag:"Mob"});
// rest days and the day after a long park day offer mobility as the one next action
TEAM.brief.push(c => {
  const ts = todaysSession(c); const yPark = Store.sessions.some(s => s.w==="X" && LAP_TYPES.includes(s.act) && s.date===ymd(addDays(c.today,-1)) && (s.dur||0) >= 3*3600);
  const doneMob = Store.sessions.some(s => s.w==="X" && s.act==="mobility" && s.date===ymd(c.today));
  if (doneMob || activeRtr() || raceSoon(c.today)) return [];
  if (ts.kind==="rest" || (yPark && ts.kind!=="str")) return [{p:2.1, role:"trainer", t: yPark ? "Long lift or shuttle day yesterday. Ten minutes of mobility helps tomorrow's legs and forearms." : "Rest day. If you feel like it, 10 minutes of mobility: a small win with a big payoff on the bike.", next:{act:"mobility", label:"Start 10-min mobility"}}];
  return [];
});

/* ----- clicks and forms ----- */
async function team2Click(a, t){
  const c = current();
  switch(a){
    case "mindlog": await mindLog(t.dataset.k); return true;
    case "minddel": await Store.del("mind", t.dataset.id); return true;
    case "mindgoal": await Store.setSettings({mindGoal:Number(t.dataset.v)}); return true;
    case "cuerm": { const cs = myCues().filter(x=>x!==t.dataset.t); await Store.setSettings({cues:cs}); return true; }
    case "cueadd": { const cs = myCues(); if (!cs.includes(t.dataset.t)) await Store.setSettings({cues:cs.concat([t.dataset.t])}); toast("Cue added"); return true; }
    case "evrm": { const ev = (Store.settings.evidence||[]).slice(); ev.splice(Number(t.dataset.i),1); await Store.setSettings({evidence:ev}); if (overlay.innerHTML) openEvidence(); return true; }
    case "evidence": openEvidence(); return true;
    case "rmind": { const r = raceById(t.dataset.id); if (!r) return true; await raceSave(r.id, {mind:Object.assign({}, r.mind||{}, {[t.dataset.f]:Number(t.dataset.v)})}); openRace(r.id); return true; }
    case "food": { const [n,g] = PORTIONS[Number(t.dataset.i)]; const ex = foodFor(todayKey()); const items = ((ex||{}).items||[]).concat([{n, g, at:Date.now()}]); await Store.put("food", Object.assign({}, ex||{}, {id: ex?ex.id:"f"+todayKey().replace(/-/g,""), date:todayKey(), items})); const tg = proteinTarget(c), tot = foodG(todayKey()); toast(tot>=tg ? `${tot} g. Target hit` : `+${g} g · ${tot} of ${tg} g`); return true; }
    case "foodundo": { const ex = foodFor(todayKey()); if (ex){ await Store.put("food", Object.assign({}, ex, {items:(ex.items||[]).slice(0,-1)})); } return true; }
    case "supprm": { const ss = (Store.settings.supps||[]).slice(); ss.splice(Number(t.dataset.i),1); await Store.setSettings({supps:ss}); return true; }
    case "niggle": openNiggle(t.dataset.id); return true;
    case "dniggle": nigReturn = {d:t.dataset.d, st:Object.assign({}, overlay._daily||{}, {note:($("#dq-note")||{value:""}).value})}; openNiggle(nigActive()[0] ? nigActive()[0].id : null); return true;
    case "nigsave": { const st = overlay._nig||{}; if (!st.area || st.pain==null){ toast("Pick where and how much it hurts."); return true; }
      const ex = t.dataset.id ? Store.niggles.find(n=>n.id===t.dataset.id) : null; const note = $("#ng-note").value.trim();
      const doc = ex ? Object.assign({}, ex, {area:st.area, affects:st.affects, note, updates:(ex.updates||[]).filter(u=>u.date!==todayKey()).concat([{date:todayKey(), pain:st.pain}])}) : {area:st.area, pain:st.pain, affects:st.affects, note, date:todayKey(), updates:[{date:todayKey(), pain:st.pain}], savedAt:Date.now()};
      await Store.put("niggles", doc); closeOverlay(); toast(st.pain>=4 ? "Logged. The trainer will flag moves that load it." : "Logged");
      if (nigReturn){ const nr0 = nigReturn; nigReturn = null; openDaily(nr0.d, nr0.st); if (nr0.st.note) $("#dq-note").value = nr0.st.note; } return true; }
    case "nigok": { const ex = Store.niggles.find(n=>n.id===t.dataset.id); if (ex) await Store.put("niggles", Object.assign({}, ex, {resolved:todayKey()})); closeOverlay(); toast("Healed. Nice."); return true; }
    case "mobility": closeOverlay(); startRun("MOB"); return true;
  }
  return false;
}
TEAM.clicks.push(team2Click);
document.addEventListener("submit", async e => {
  const id = e.target.id; if (!["cueadd","evadd","suppadd"].includes(id)) return; e.preventDefault();
  if (id==="cueadd"){ const v = $("#cue-new").value.trim(); if (!v) return; const cs = myCues(); if (!cs.includes(v)) await Store.setSettings({cues:cs.concat([v])}); }
  if (id==="evadd"){ const v = $("#ev-new").value.trim(); if (!v) return; await Store.setSettings({evidence:(Store.settings.evidence||[]).concat([v])}); if (overlay.querySelector("#evadd")) openEvidence(); toast("Added to your evidence bank"); }
  if (id==="suppadd"){ const n = $("#sp-n").value.trim(); if (!n) return; await Store.setSettings({supps:(Store.settings.supps||[]).concat([{n, when:$("#sp-w").value.trim()}])}); }
});

/* ============ Team phase 3: debrief routed to roles, readiness, track library, monthly review ============ */
COLLS.push("todos","tracks");
COLLS.forEach(cn => { if (!Store[cn]) Store[cn] = []; });

/* ----- readiness from the morning check-in ----- */
function readiness(d){
  if (!d) return null; let pts = 0, max = 0;
  if (d.sleepH){ pts += Math.max(0, Math.min(1, (d.sleepH-5)/3))*40; max += 40; }
  if (d.energy){ pts += (d.energy-1)/4*30; max += 30; }
  if (d.sore){ pts += (5-d.sore)/4*20; max += 20; }
  if (d.stress){ pts += (5-d.stress)/4*10; max += 10; }
  if (max < 40) return null;
  const score = Math.round(pts/max*100);
  return {score, band: score>=70?"good":score>=50?"ok":"low", label: score>=70?"Good":score>=50?"OK":"Low"};
}
const lowDay = d => { const r = readiness(d); return (r && r.band==="low") || (d && ((d.sleepH && d.sleepH < 6) || d.sore >= 4 || d.energy <= 1)); };
function readinessCard(c){
  const d = dailyFor(ymd(c.today)); const r = readiness(d);
  if (!r) return "";
  const adv = r.band==="good" ? "Train as planned. Push the quality." : r.band==="ok" ? "Normal session. Drop the finisher if you're dragging." : "Do the 10-minute version or mobility. Recovery today is training.";
  return `<section class="card stack"><div class="row between"><span class="label">Readiness today</span><span class="chip" style="${r.band==="good"?"background:color-mix(in srgb,var(--good) 18%,var(--surface));color:var(--good)":r.band==="low"?"background:color-mix(in srgb,var(--danger) 16%,var(--surface));color:var(--danger)":""}">${r.label} · ${r.score}</span></div><div class="small">${esc(adv)}</div><div class="small muted">From your check-in: ${esc(dailyLine(d))}${d.stress?`, stress ${SCALE_WORDS.stress[d.stress-1]}`:""}.</div></section>`;
}
TEAM.home.trainer.push({o:9, fn:c => readinessCard(c)});
TEAM.status.trainer.push(c => { const r = readiness(dailyFor(ymd(c.today))); return r && r.band==="low" ? {t:`Readiness low (${r.score}): short version today`, dot:true} : null; });

/* ----- debrief: each answer goes to the role that can fix it ----- */
const WHY = [
  {k:"slow", t:"Slow off the start, cautious up top", roles:["trainer","scout","psych"]},
  {k:"fade", t:"Faded in the flat or pedally middle", roles:["trainer"]},
  {k:"fork", t:"Fork diving or bike felt harsh", roles:["mech"]},
  {k:"flat", t:"Felt flat at the gate", roles:["fuel","trainer"]},
  {k:"nervous", t:"Nervous, tight on the bike", roles:["psych"]},
  {k:"crash", t:"Crashed or picked up a niggle", roles:["trainer"]}];
function routedActions(r){
  const why = ((r.debrief||{}).why)||[]; const out = []; const lost = ((r.debrief||{}).lostSecs||[]).map(id => ((r.sections||[]).find(s=>s.id===id)||{}).name).filter(Boolean);
  if (why.includes("slow")){ out.push({role:"trainer", t:"Standing-start sprints and race starts for the next 2 weeks."}); out.push({role:"scout", t:`Review your lines${lost.length?` in ${lost.join(", ")}`:" up top"} before the next race.`}); out.push({role:"psych", t:'New cue for the gate: "Commit from the gate".'}); }
  if (why.includes("fade")) out.push({role:"trainer", t:"Pedal-burst intervals in the next block."});
  if (why.includes("fork")) out.push({role:"mech", t:"Fork setup check: try 2 clicks more low-speed compression or a little more air, then test on a steep section."});
  if (why.includes("flat")){ out.push({role:"fuel", t:"Review race-day food and caffeine timing for the next race."}); out.push({role:"trainer", t:"Check race-week sleep: aim for 8 hours from Wednesday."}); }
  if (why.includes("nervous")) out.push({role:"psych", t:"Physiological sighs and box breathing added to your race-day timeline at minus 5 minutes."});
  if (why.includes("crash")) out.push({role:"trainer", t:"Log the crash or niggle so workouts adjust."});
  return out;
}
function activeDebrief(){ // the latest race debrief with answers, for 4 weeks
  const rs = racesSorted().filter(r => r.debrief && (r.debrief.why||[]).length && r.debrief.at); const r = rs.sort((a,b)=>(a.debrief.at)-(b.debrief.at)).pop();
  return r && (Date.now()-r.debrief.at) < 28*86400000 ? r : null;
}
async function applyDebrief(r){
  const why = (r.debrief||{}).why||[]; const msgs = [];
  if (why.includes("fork") && !Store.todos.some(t=>t.src===r.id+"|fork")){ await Store.put("todos", {role:"mech", text:`Fork after ${raceShort(r)}: try +2 clicks LSC or a little more air, test on a steep section`, src:r.id+"|fork", done:false, savedAt:Date.now()}); msgs.push("mechanic"); }
  if (why.includes("flat") && !Store.todos.some(t=>t.src===r.id+"|flat")){ await Store.put("todos", {role:"fuel", text:`After ${raceShort(r)}: plan race-day meal, fluid and caffeine times for the next race`, src:r.id+"|flat", done:false, savedAt:Date.now()}); msgs.push("nutritionist"); }
  if (why.includes("crash") && !Store.todos.some(t=>t.src===r.id+"|crash")){ await Store.put("todos", {role:"trainer", text:`Log the crash or niggle from ${raceShort(r)}`, src:r.id+"|crash", done:false, savedAt:Date.now()}); }
  if (why.includes("nervous")){ const tl = (Store.settings.timelineTpl || DEFAULT_TIMELINE).slice(); if (!tl.some(x=>/sigh/i.test(x.t))){ tl.push({m:5, t:"3 physiological sighs, then box breathing until the beep"}); await Store.setSettings({timelineTpl:tl}); msgs.push("timeline"); } }
  if (why.includes("slow")){ const cs = myCues(); if (!cs.includes("Commit from the gate")) await Store.setSettings({cues:cs.concat(["Commit from the gate"])}); msgs.push("cues"); }
  return msgs;
}
function whyHtml(r){
  const why = new Set(((r.debrief||{}).why)||[]); const acts = routedActions(r);
  return `<section class="card stack"><span class="label">Where it went wrong · the team picks it up</span>
    <div class="daychips" id="db-why">${WHY.map(w=>`<button type="button" data-why="${w.k}" aria-pressed="${why.has(w.k)}">${esc(w.t)}</button>`).join("")}</div>
    
    ${acts.length?`<ul class="brieflist">${acts.map(x=>`<li><span class="who">${roleIco(x.role)}</span><span><b>${esc(roleName(x.role))}:</b> ${esc(x.t)}</span></li>`).join("")}</ul>`:""}</section>`;
}
{ const _res2 = raceResultHtml; raceResultHtml = r => { const h = _res2(r); const i = h.indexOf('<button class="btn primary block" type="submit">Save result and debrief</button>'); return i>=0 ? h.slice(0,i) + whyHtml(r) + h.slice(i) : h + whyHtml(r); }; }
// interval and skills suggestions follow the debrief for 4 weeks
{ const _iv = ivSuggest; ivSuggest = c => { const r = activeDebrief(); if (r && c.phase!==1){ const w = r.debrief.why; if (w.includes("slow")) return "starts"; if (w.includes("fade")) return "bursts"; } return _iv(c); }; }
TEAM.brief.push(c => { const r = activeDebrief(); if (!r) return []; const acts = routedActions(r); if (!acts.length) return []; return [{p:4.9, role:acts[0].role, t:`From your ${raceShort(r)} debrief: ${acts[0].t}`}]; });

/* ----- to-do lists per role (mechanic, nutritionist, trainer) ----- */
const todosFor = role => (Store.todos||[]).filter(t=>t.role===role && !t.done).sort((a,b)=>(a.due||"9999").localeCompare(b.due||"9999") || (a.savedAt||0)-(b.savedAt||0));
const dueSoon = role => todosFor(role).filter(t => t.due && daysTo(t.due) <= 14);
const dueTag = t => t.due ? `<span class="due${daysTo(t.due)<0?" over":daysTo(t.due)<=14?" soon":""}">${esc(daysTo(t.due)<0?"Overdue":fmtD(parseYmd(t.due)))}</span>` : "";
function todoCard(role, title){
  const ts = todosFor(role); const done = (Store.todos||[]).filter(t=>t.role===role && t.done).length;
  return `<section class="card stack"><span class="label">${esc(title||"To do")}</span>
    ${ts.length?`<div>${ts.map(t=>`<button type="button" class="check" data-act="tododone" data-id="${esc(t.id)}" aria-pressed="false"><span class="box">✓</span><span class="grow">${esc(t.text)}</span>${dueTag(t)}</button>`).join("")}</div>`:`<div class="small muted">All clear${done?`. ${done} done so far`:""}.</div>`}
    <form class="row wrap todoadd" data-role="${role}" style="gap:8px"><input maxlength="100" placeholder="Add a job" aria-label="New job" style="flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--surface)"><input type="date" aria-label="Due date" style="width:150px;flex:none;border:1px solid var(--line);border-radius:10px;padding:10px 4px;background:var(--surface);color:var(--ink)"><button class="btn sm" type="submit">Add</button></form></section>`;
}
TEAM.home.mech.push({o:5, fn:c => todoCard("mech", "Jobs List")});
TEAM.home.coach.push({o:4, fn:c => todoCard("coach", "Team Manager")});
TEAM.status.coach.push(c => { const n = dueSoon("coach").length; return n ? {t:`${n} job${n>1?"s":""} due soon`, dot:true} : null; });
TEAM.brief.push(c => ["coach","mech"].map(role => { const t = dueSoon(role)[0]; if (!t) return null; const d = daysTo(t.due);
  return {p:3, role, t:`${t.text}${d<0?" (overdue)":d===0?" (due today)":` (due ${fmtD(parseYmd(t.due))})`}.`, act:"role", k:role, btn:"List"}; }).filter(Boolean));
TEAM.home.fuel.push({o:15, fn:c => todosFor("fuel").length ? todoCard("fuel") : ""});
TEAM.home.trainer.push({o:7, fn:c => todosFor("trainer").length ? todoCard("trainer") : ""});
TEAM.clicks.push(async (a, t) => { if (a!=="prange") return false; progRange = t.dataset.v; lsSet("dh-prange", progRange); render(); return true; });
TEAM.clicks.push(async (a, t) => { if (a!=="logride") return false; closeOverlay(); openActivity({w:"trail"});
  const rb = mainBike(); if (rb){ const chip = overlay.querySelector(`#ac-bikechips [data-bk="${CSS.escape(rb.id)}"]`); if (chip && chip.getAttribute("aria-pressed")!=="true") chip.click(); } return true; });
TEAM.status.mech.push(c => { const n = todosFor("mech").length; return n ? {t:`${n} job${n>1?"s":""} on the list`, dot:true} : null; });
TEAM.brief.push(c => { const nr = nextRace(c.today); const n = todosFor("mech"); if (!n.length || dueSoon("mech").length) return []; if (!(nr && daysTo(nr.date) <= 14)) return []; return [{p:3, role:"mech", t:`${n[0].text}${n.length>1?` (+${n.length-1} more)`:""}.`, act:"role", k:"mech", btn:"List"}]; });

/* ----- Line scout: track library across years, line choices ----- */
const venueKey = v => String(v||"").trim().toLowerCase();
function venues(){
  const m = new Map();
  racesSorted().forEach(r => { const k = venueKey(r.venue || r.name); if (!m.has(k)) m.set(k, {key:k, name:r.venue || r.name, races:[]}); m.get(k).races.push(r); });
  (Store.tracks||[]).forEach(t => { if (!m.has(t.key)) m.set(t.key, {key:t.key, name:t.name, races:[]}); m.get(t.key).doc = t; });
  return [...m.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
function trackDoc(key){ return (Store.tracks||[]).find(t=>t.key===key) || null; }
function libraryCard(){
  const vs = venues();
  return `<section class="card stack"><div class="row between"><span class="label">Track library</span><button class="linkbtn small" data-act="trackadd">+ Track</button></div>
    
    ${vs.length?vs.map(v=>{ const secs = v.races.reduce((a,r)=>a+(r.sections||[]).length,0); const lines = ((v.doc||{}).lines||[]).length; const yrs = [...new Set(v.races.map(r=>r.date.slice(0,4)))].join(", ");
      return `<button class="dayitem" data-act="track" data-k="${esc(v.key)}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><span class="tag">${ico("track")}</span><div class="grow"><b>${esc(v.name)}</b><div class="small muted">${[yrs, `${secs} section${secs===1?"":"s"}`, `${lines} line choice${lines===1?"":"s"}`].filter(Boolean).join(" · ")}</div></div></button>`; }).join(""):`<div class="small muted">No tracks yet.</div>`}</section>`;
}
TEAM.home.scout.push({o:20, fn:c => libraryCard()});
function openTrack(key){
  const v = venues().find(x=>x.key===key) || {key, name:key, races:[]}; const doc = trackDoc(key) || {key, name:v.name, lines:[], notes:""};
  const runs = v.races.flatMap(r => (r.runs||[]).map(x => Object.assign({race:r}, x)));
  const best = v.races.filter(r=>r.result&&r.result.time).sort((a,b)=>a.result.time-b.result.time)[0];
  openSheet(`<div class="sheethead"><div style="min-width:0"><span class="label">Line scout · track library</span><h2 style="font-size:30px">${esc(v.name)}</h2></div>${closeBtn}</div>
    ${best?`<div class="advice ok">Best here: <b>${esc(fmtTime(best.result.time))}</b> at ${esc(best.name)} (${esc(best.date.slice(0,4))})${pctBehind(best.result)!=null?`, ${pctBehind(best.result).toFixed(1)}% back`:""}.</div>`:""}
    <section class="card stack"><span class="label">Races here</span>${v.races.length?v.races.map(r=>`<div class="dayitem"><span class="tag">${ico("race")}</span><div class="grow"><b>${esc(r.name)}</b><div class="small muted">${esc(r.date.slice(0,4))} · ${(r.sections||[]).length} sections · ${(r.runs||[]).length} practice runs${r.result&&r.result.time?` · ${esc(fmtTime(r.result.time))}`:""}</div></div><button class="btn sm ghost" data-act="race" data-id="${esc(r.id)}" data-tab2="track">Open</button></div>`).join(""):`<div class="small muted">No races here yet.</div>`}</section>
    <section class="card stack"><span class="label">Line choices</span>
      ${(doc.lines||[]).map((l,i)=>`<div class="stack" style="gap:4px;border-top:1px solid var(--line);padding-top:8px"><div class="row between"><b>${esc(l.f)}</b><button class="linkbtn small" data-act="linerm" data-k="${esc(key)}" data-i="${i}">Remove</button></div><div class="small"><span class="chip" style="${l.pick==="A"?"background:var(--accent);color:var(--accent-ink);border-color:var(--accent)":""}">A</span> ${esc(l.a||"–")}</div><div class="small"><span class="chip" style="${l.pick==="B"?"background:var(--accent);color:var(--accent-ink);border-color:var(--accent)":""}">B</span> ${esc(l.b||"–")}</div>${l.cond?`<div class="small muted">Switch when: ${esc(l.cond)}</div>`:""}</div>`).join("")}
      <form id="lineadd" class="stack" style="gap:8px;border-top:1px solid var(--line);padding-top:10px" data-k="${esc(key)}"><input id="ln-f" maxlength="60" placeholder="Feature, e.g. Rock garden after the bridge" aria-label="Feature"><input id="ln-a" maxlength="100" placeholder="A line (fast)" aria-label="A line"><input id="ln-b" maxlength="100" placeholder="B line (safe)" aria-label="B line">
        <div class="seg" style="display:flex" id="ln-pick"><button type="button" data-v="A" aria-pressed="true" style="flex:1;min-height:40px">Race A</button><button type="button" data-v="B" aria-pressed="false" style="flex:1;min-height:40px">Race B</button></div>
        <input id="ln-c" maxlength="80" placeholder="Switch when (wet roots, braking bumps)" aria-label="Condition"><button class="btn sm primary" type="submit">Add line choice</button></form></section>
    <section class="card stack"><span class="label">Notes for next year</span><textarea id="tr-notes" data-k="${esc(key)}" placeholder="Parking, what the dirt is like, where you lost time">${esc(doc.notes||"")}</textarea></section>
    ${runs.length?`<details class="ref card"><summary>All practice runs here (${runs.length})</summary>${runs.map(x=>`<div class="small" style="border-top:1px solid var(--line);padding-block:6px">${esc(x.race.date.slice(0,4))} run ${x.n}: feel ${x.feel||"–"}/5${x.time?` · ${esc(fmtTime(x.time))}`:""}${x.note?` · ${esc(x.note)}`:""}</div>`).join("")}</details>`:""}`);
  overlay._linePick = "A";
  $("#ln-pick").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; overlay._linePick = b.dataset.v; $("#ln-pick").querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed", String(x===b))); });
  overlay.querySelectorAll("#lineadd input").forEach(i => i.setAttribute("style","border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--surface);min-width:0"));
}
async function trackSave(key, patch){ const ex = trackDoc(key); const v = venues().find(x=>x.key===key); await Store.put("tracks", Object.assign({key, name:(v||{}).name||key, lines:[], notes:""}, ex||{}, patch)); }
{ const _trk = raceTrackHtml; raceTrackHtml = r => _trk(r) + `<button class="btn ghost block" data-act="track" data-k="${esc(venueKey(r.venue||r.name))}">Line choices and past years at ${esc(r.venue||r.name)}</button>`; }

/* ----- Head coach: monthly review ----- */
const monthKey = d => ymd(d).slice(0,7);
function reviewDue(c){ const d = c.today; if (d.getDate() > 7) return false; const firstSun = (() => { for (let i=1;i<=7;i++){ const x = new Date(d.getFullYear(), d.getMonth(), i); if (x.getDay()===0) return i; } })(); if (d.getDate() < firstSun) return false; const prev = monthKey(addDays(new Date(d.getFullYear(), d.getMonth(), 1), -1)); return !((Store.settings.reviews||{})[prev]); }
function monthStats(y, m){
  const a = ymd(new Date(y, m, 1)), b = ymd(new Date(y, m+1, 0)); const inM = x => x.date >= a && x.date <= b;
  const ss = Store.sessions.filter(inM);
  return {str:ss.filter(isStrength).length, rides:ss.filter(s=>s.w==="S" || (s.w==="X" && RIDE_TYPES.includes(s.act))).length, mind:(Store.mind||[]).filter(inM).length, bms:Store.benchmarks.filter(inM), races:racesSorted().filter(r=>r.date>=a && r.date<=b)};
}
function openReview(){
  const now = new Date(); const pm = new Date(now.getFullYear(), now.getMonth()-1, 1); const key = monthKey(pm);
  const s = monthStats(pm.getFullYear(), pm.getMonth()); const s0 = monthStats(pm.getFullYear(), pm.getMonth()-1);
  const ex = (Store.settings.reviews||{})[key] || {};
  const bms = Store.benchmarks.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  const gains = BENCH.map(b => { const v = bms.filter(x=>x.date <= ymd(new Date(pm.getFullYear(), pm.getMonth()+1, 0))).map(x=>x[b.k]).filter(x=>x!=null&&x!==""); return v.length>1 ? `${b.name}: ${v[v.length-2]} → ${v[v.length-1]} ${b.unit}` : null; }).filter(Boolean);
  const delta = (a,b) => b ? (a>b?` <span style="color:var(--good)">▲ ${a-b}</span>`:a<b?` <span class="muted">▼ ${b-a}</span>`:"") : "";
  openSheet(`<div class="sheethead"><div><span class="label">Head coach · monthly review</span><h2 style="font-size:30px">${MON[pm.getMonth()]} in one screen</h2></div>${closeBtn}</div>
    <div class="grid3 card"><div><div class="big">${s.str}${delta(s.str,s0.str)}</div><div class="small muted">strength</div></div><div><div class="big">${s.rides}${delta(s.rides,s0.rides)}</div><div class="small muted">rides and skills</div></div><div><div class="big">${s.mind}${delta(s.mind,s0.mind)}</div><div class="small muted">mind sessions</div></div></div>
    ${gains.length?`<section class="card stack"><span class="label">Benchmark changes</span><ul class="evlist">${gains.map(g=>`<li>${esc(g)}</li>`).join("")}</ul></section>`:""}
    ${s.races.length?`<section class="card stack"><span class="label">Races</span>${s.races.map(raceLine).join("")}</section>`:""}
    <section class="card stack"><span class="label">Season goals · one line each</span>${goalsActive().length?goalsActive().map(g=>`<div class="field"><label>${esc(g.text)}</label><input data-rev="${esc(g.id)}" maxlength="100" value="${esc((ex.notes||{})[g.id]||"")}" placeholder="Closer, same, or further? Why?"></div>`).join(""):`<div class="small muted">No active goals. <button class="linkbtn" data-act="goals">Set some</button></div>`}</section>
    <section class="card stack"><span class="label">Next month's one focus</span><input id="rev-focus" maxlength="100" value="${esc(ex.focus||"")}" placeholder="e.g. Hard starts every skills session"></section>
    <button class="btn primary block" data-act="revsave" data-k="${key}">Save review</button>`);
  overlay.querySelectorAll("[data-rev],#rev-focus").forEach(i => i.setAttribute("style","border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--surface);min-width:0;width:100%"));
}
function monthFocus(){ const rv = Store.settings.reviews||{}; const k = Object.keys(rv).sort().pop(); if (!k || !rv[k].focus) return null; const at = rv[k].at||0; return (Date.now()-at) < 45*86400000 ? rv[k] : null; }
TEAM.brief.push(c => reviewDue(c) ? [{p:3.9, role:"coach", t:"First Sunday: your monthly review is ready. Five minutes.", act:"review", btn:"Start"}] : []);
TEAM.home.coach.push({o:15, fn:c => { const f = monthFocus(); return `<section class="card row between" style="gap:12px"><div style="min-width:0;flex:1"><span class="label">Monthly review</span><div style="font-weight:700">${f?`Focus: ${esc(f.focus)}`:"First Sunday of each month"}</div></div><button class="btn sm ${reviewDue(c)?"primary":"ghost"}" data-act="review">${reviewDue(c)?"Start":"Open"}</button></section>`; }});
// the month's focus beats a season goal in the brief, unless a fresh race debrief has its own
{ const i = TEAM.brief.findIndex(f => /Season goal: /.test(f.toString())); if (i>=0){ const _f = TEAM.brief[i]; TEAM.brief[i] = c => { const mf = monthFocus(); const lf = latestFocus(); if (mf && !(lf && lf.race.debrief && lf.race.debrief.at > (mf.at||0))) return [{p:5, role:"coach", t:`This month's focus: ${mf.focus}.`}]; return _f(c); }; } }

/* ----- clicks and forms ----- */
async function team3Click(a, t){
  switch(a){
    case "tododone": { const td = Store.todos.find(x=>x.id===t.dataset.id); if (td){ await Store.put("todos", Object.assign({}, td, {done:true, doneAt:Date.now()})); toast("Done. One less thing."); } return true; }
    case "track": openTrack(t.dataset.k); return true;
    case "trackadd": { openSheet(`<div class="sheethead"><div><span class="label">Track library</span><h2 style="font-size:30px">Add a track</h2></div>${closeBtn}</div><form id="trknew" class="stack"><div class="field"><label for="tk-n">Venue or trail</label><input id="tk-n" maxlength="60" required placeholder="e.g. Your local hill"></div><button class="btn primary block" type="submit">Add</button></form>`); return true; }
    case "linerm": { const d = trackDoc(t.dataset.k); if (d){ const ls = (d.lines||[]).slice(); ls.splice(Number(t.dataset.i),1); await trackSave(t.dataset.k, {lines:ls}); } openTrack(t.dataset.k); return true; }
    case "review": openReview(); return true;
    case "revsave": { const notes = {}; overlay.querySelectorAll("[data-rev]").forEach(i => { if (i.value.trim()) notes[i.dataset.rev] = i.value.trim(); }); const rv = Object.assign({}, Store.settings.reviews||{}, {[t.dataset.k]:{notes, focus:$("#rev-focus").value.trim(), at:Date.now()}}); await Store.setSettings({reviews:rv}); closeOverlay(); toast("Review saved. New month, one focus."); return true; }
  }
  return false;
}
TEAM.clicks.push(team3Click);
document.addEventListener("click", e => { const b = e.target.closest("[data-why]"); if (!b) return; b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed")!=="true")); });
document.addEventListener("submit", async e => {
  const f = e.target;
  if (f.classList.contains("todoadd")){ e.preventDefault(); const v = f.querySelector("input").value.trim(); if (!v) return; const due = (f.querySelector('input[type="date"]')||{}).value || null; await Store.put("todos", {role:f.dataset.role, text:v, due, done:false, savedAt:Date.now()}); return; }
  if (f.id==="lineadd"){ e.preventDefault(); const fe = $("#ln-f").value.trim(); if (!fe){ toast("Name the feature."); return; } const k = f.dataset.k; const d = trackDoc(k); await trackSave(k, {lines:((d||{}).lines||[]).concat([{f:fe, a:$("#ln-a").value.trim(), b:$("#ln-b").value.trim(), pick:overlay._linePick||"A", cond:$("#ln-c").value.trim()}])}); openTrack(k); toast("Line saved"); return; }
  if (f.id==="trknew"){ e.preventDefault(); const n = $("#tk-n").value.trim(); if (!n) return; await Store.put("tracks", {key:venueKey(n), name:n, lines:[], notes:""}); openTrack(venueKey(n)); return; }
});
document.addEventListener("focusout", async e => { if (e.target.id !== "tr-notes") return; await trackSave(e.target.dataset.k, {notes:e.target.value.trim()}); toast("Notes saved"); });

/* ============ Team phase 4: race-weekend fuel, hydration, caffeine trials, setup library, tire log, bike notes ============ */
COLLS.push("fuel","setups","tires");
COLLS.forEach(cn => { if (!Store[cn]) Store[cn] = []; });
const wkg = () => Number(Store.settings.weight) || null;
const r10 = x => Math.round(x/10)*10;

/* ----- caffeine trials ----- */
const cafTrials = () => (Store.fuel||[]).filter(x=>x.kind==="caf").sort(byDate);
const cafScore = x => (x.focus||3) - Math.max(0,(x.nerves||3)-2) - Math.max(0, 3-(x.sleep||3));
function bestCaf(){ const ts = cafTrials(); if (!ts.length) return null; return ts.slice().sort((a,b)=>cafScore(b)-cafScore(a) || a.mg-b.mg)[0]; }
function cafDose(){ const b = bestCaf(); const w = wkg(); if (b) return {mg:b.mg, min:b.minBefore||60, tried:true}; if (!w) return null; return {mg:`${r10(w*2)} to ${r10(w*3)}`, min:60, tried:false}; }
function cafCard(){
  const ts = cafTrials(); const b = bestCaf(); const w = wkg();
  return `<section class="card stack"><span class="label">Caffeine trials</span>
    <div class="small muted">Try it on 2 training days before race day. Start low${w?`: ${r10(w*2)} to ${r10(w*3)} mg (2 to 3 mg/kg)`:" (2 to 3 mg/kg)"}, about 60 min before. DH rewards calm and alert, not jittery.</div>
    ${b?`<div class="advice ok">Best so far: <b>${esc(b.mg)} mg, ${esc(b.minBefore||60)} min before</b> (focus ${b.focus}/5, nerves ${b.nerves}/5). Your race plan uses this.</div>`:""}
    ${ts.slice(0,4).map(x=>`<div class="row between small" style="border-top:1px solid var(--line);padding-top:6px"><span>${esc(fmtD(parseYmd(x.date)))} · ${esc(x.mg)} mg at −${esc(x.minBefore||60)} · focus ${x.focus||"–"}, nerves ${x.nerves||"–"}, sleep ${x.sleep||"–"}</span><button class="linkbtn" data-act="fueldel" data-id="${esc(x.id)}">Remove</button></div>`).join("")}
    <button class="btn sm ghost" data-act="caftrial">+ Log a trial</button></section>`;
}
function openCafTrial(){
  const st = {focus:null, nerves:null, sleep:null}; const w = wkg();
  const sc = (k, label, lo, hi) => `<div class="field"><label>${label}</label><div class="scale" data-cq="${k}">${[1,2,3,4,5].map(n=>`<button type="button" data-v="${n}">${n}</button>`).join("")}</div><div class="scalelbl"><span>${lo}</span><span>${hi}</span></div></div>`;
  openSheet(`<div class="sheethead"><div><span class="label">Nutritionist</span><h2 style="font-size:30px">Caffeine trial</h2></div>${closeBtn}</div>
    <div class="grid2"><div class="field"><label for="cf-mg">Dose (mg)</label><input id="cf-mg" type="number" inputmode="numeric" value="${w?r10(w*2.5):200}"></div><div class="field"><label for="cf-min">Minutes before riding</label><input id="cf-min" type="number" inputmode="numeric" value="60"></div></div>
    <div class="small muted">Coffee is about 80 to 120 mg a cup, a gel 25 to 100 mg, a caffeine pill usually 100 or 200 mg.</div>
    ${sc("focus","Focus on the bike","Foggy","Sharp")}${sc("nerves","Jitters or nerves","Calm","Shaky")}${sc("sleep","Sleep that night","Poor","Normal")}
    <button class="btn primary block" data-act="cafsave">Save trial</button>`);
  overlay._caf = st;
  overlay.querySelectorAll("[data-cq]").forEach(g => g.addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; st[g.dataset.cq] = Number(b.dataset.v); g.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed", String(x===b))); }));
}

/* ----- hydration check ----- */
const hydChecks = () => (Store.fuel||[]).filter(x=>x.kind==="hyd").sort(byDate);
const hydLoss = x => x.pre && x.post ? (x.pre - x.post)/x.pre*100 : null;
function hydCard(){
  const hs = hydChecks(); const last = hs[0]; const avg = hs.length ? hs.map(hydLoss).filter(v=>v!=null).reduce((a,b)=>a+b,0)/hs.length : null;
  return `<section class="card stack"><span class="label">Hydration check</span>
    <div class="small muted">Weigh in before and after a long park or practice day. Keep the loss under 2%, then drink back 150% of what you lost over the next few hours, with a little salt.</div>
    ${last?`<div class="advice ${hydLoss(last)>=2?"warn":"ok"}">Last: lost <b>${hydLoss(last).toFixed(1)}%</b> (${(last.pre-last.post).toFixed(1)} kg) on ${esc(fmtD(parseYmd(last.date)))}. ${hydLoss(last)>=2?"Too much: drink more through the day.":"Good."} Drink back about <b>${(Math.max(0,last.pre-last.post)*1.5).toFixed(1)} L</b>.</div>`:""}
    ${hs.length>1?`<div class="small muted">Your typical loss: ${avg.toFixed(1)}% over ${hs.length} days.</div>`:""}
    <form id="hydform" class="stack" style="gap:8px"><div class="grid3"><div class="field compact"><label for="hy-pre">Before (kg)</label><input id="hy-pre" type="number" inputmode="decimal" step="0.1" value="${esc(wkg()||"")}"></div><div class="field compact"><label for="hy-post">After (kg)</label><input id="hy-post" type="number" inputmode="decimal" step="0.1"></div><div class="field compact"><label for="hy-drank">Drank (L)</label><input id="hy-drank" type="number" inputmode="decimal" step="0.1"></div></div>
      <button type="button" class="check" id="hy-hot" aria-pressed="false"><span class="box">✓</span><span style="text-decoration:none;color:var(--ink)">Hot day</span></button>
      <button class="btn sm primary" type="submit">Work it out</button></form></section>`;
}

/* ----- race-weekend fuel plan ----- */
function fuelItems(r){
  const w = wkg(); if (!w || r.fuelOff) return []; const out = []; const late = r.start && Number(r.start.split(":")[0]) >= 11; const cd = cafDose();
  out.push({m:240, t:`Drink ${r10(w*5)} to ${r10(w*7)} mL of water (5 to 7 mL/kg). Dark pee? Another ${r10(w*3)} to ${r10(w*5)} mL at 2 hours out`, fuel:1});
  if (late) out.push({m:210, t:"Proper meal: carbs plus some protein, low fat and fibre (rice, pasta, bagel, eggs)", fuel:1});
  else out.push({m:105, t:"Light, low-fibre carb snack: banana, white bagel, rice cakes with honey", fuel:1});
  if (cd) out.push({m:cd.min, t:`Caffeine: ${cd.mg} mg${cd.tried?" (your tested dose)":" (low end, 2 to 3 mg/kg)"}`, fuel:1, caf:1});
  out.push({m:25, t:"Last small snack if hungry: gel or chews. A sports-drink mouth rinse in the gate is fine", fuel:1});
  return out;
}
{ const _tl = timelineOf; timelineOf = r => { const base = _tl(r); const f = fuelItems(r); if (!f.length) return base; return base.filter(x => !(f.some(y=>y.caf) && /caffeine/i.test(x.t)) && !/^Snack \(banana/.test(x.t) && !/^Gel or chews$/.test(x.t)).concat(f); }; }
function fuelPlanCard(r){
  const w = wkg();
  if (!w) return `<section class="card stack"><span class="label">Fuel plan · Nutritionist</span><div class="small muted">Set body weight under Nutritionist to fill this in.</div><button class="btn sm ghost" data-act="role" data-k="fuel">Set weight</button></section>`;
  const d0 = parseYmd(startDate(r)); const day = n => fmtDow(addDays(d0, n));
  return `<section class="card stack"><div class="row between"><span class="label">Fuel plan · Nutritionist</span><button class="linkbtn small" data-act="fueltoggle" data-id="${esc(r.id)}">${r.fuelOff?"Turn on":"Turn off"}</button></div>
    ${r.fuelOff?`<div class="small muted">Fuel steps are off for this race's timeline.</div>`:`<ul class="evlist">
      <li><b>${esc(day(-3))} on:</b> top up carbs at every meal (extra rice, pasta, bread). Don't try new foods.</li>
      <li><b>Track walk and practice days:</b> snack between lifts, a bottle an hour, salty snacks in the heat. No caffeine after 2 pm, it costs sleep.</li>
      <li><b>Race day:</b> meal, fluid, caffeine and last snack are on the timeline above${r.start?" at clock times":" once you add your start time"}.</li>
      ${Store.settings.crampHistory?`<li><b>You've cramped on long events before:</b> start well hydrated, drink a sodium-rich mix all day (Skratch, with a higher-sodium sachet for the second half), and don't skip food on practice days.</li>`:""}
      <li><b>After:</b> carbs plus protein within an hour (recovery shake or chocolate milk). Drink back 150% of what you lost.</li></ul>`}
    </section>`;
}
DEFAULT_KIT.push("Salty snacks (pretzels, jerky)","Recovery shake or chocolate milk","Caffeine (your tested dose)");
{ const _day2 = raceDayHtml; raceDayHtml = r => { const h = _day2(r); const i = h.indexOf('<section class="card"><div class="row between"><span class="label">Kit list'); return i>=0 ? h.slice(0,i) + fuelPlanCard(r) + h.slice(i) : h + fuelPlanCard(r); }; }

/* ----- race-day check on the Result tab ----- */
function fuelCheckHtml(r){
  const fc = r.fuelCheck||{}; const q = (k, t) => `<div class="row between small" style="gap:8px"><span>${t}</span><span class="seg" style="display:flex"><button type="button" data-act="fcheck" data-id="${esc(r.id)}" data-k="${k}" data-v="1" aria-pressed="${fc[k]===true}" style="min-height:36px;padding:4px 12px">Yes</button><button type="button" data-act="fcheck" data-id="${esc(r.id)}" data-k="${k}" data-v="0" aria-pressed="${fc[k]===false}" style="min-height:36px;padding:4px 12px">No</button></span></div>`;
  return `<section class="card stack"><span class="label">Race-day fuel check</span>${q("ate","Ate to plan?")}${q("drank","Drank to plan?")}${q("caf","Caffeine on time (or skipped on purpose)?")}${(fc.ate===false||fc.drank===false||fc.caf===false)?`<div class="small muted">Noted.</div>`:""}</section>`;
}
{ const _res4 = raceResultHtml; raceResultHtml = r => { const h = _res4(r); const i = h.indexOf('<section class="card stack"><span class="label">Where it went wrong'); return i>=0 ? h.slice(0,i) + fuelCheckHtml(r) + h.slice(i) : h + fuelCheckHtml(r); }; }

/* ----- Nutritionist home and brief ----- */
TEAM.home.fuel.push({o:30, fn:c => { const nr = nextRace(c.today); return nr && daysTo(nr.date) <= 21 ? `<section class="card row between" style="gap:12px"><div style="min-width:0;flex:1"><span class="label">Race weekend</span><div style="font-weight:700">${esc(nr.name)}</div></div><button class="btn sm primary" data-act="race" data-id="${esc(nr.id)}" data-tab2="day">Open</button></section>` : ""; }});
TEAM.home.fuel.push({o:50, fn:c => hydCard()});
TEAM.home.fuel.push({o:60, fn:c => cafCard()});
TEAM.brief.push(c => { const nr = nextRace(c.today); if (!nr || !wkg()) return []; const d = daysTo(startDate(nr)); const out = [];
  if (d===0 && nr.start && !nr.fuelOff){ const cd = cafDose(); out.push({p:1.4, role:"fuel", t:`Meal or snack, fluid${cd?`, ${cd.mg} mg caffeine at ${minToClock(nr.start, cd.min)}`:""}. It's all on your race-day timeline.`, act:"race", id:nr.id, tab:"day", btn:"Timeline"}); }
  else if (d>0 && d<=3) out.push({p:3.5, role:"fuel", t:"Carb top-up starts now: extra rice, pasta or bread at each meal. Nothing new.", act:"race", id:nr.id, tab:"day", btn:"Fuel plan"});
  else if (d>3 && d<=21 && !cafTrials().length) out.push({p:4.3, role:"fuel", t:`Try your race caffeine on a training day before ${raceShort(nr)}.`, act:"caftrial", btn:"Log a trial"});
  return out; });

/* ----- Mechanic: setup library ----- */
const SETUP_CONDS = ["Dry","Mixed","Wet"];
function setupVals(b){ const vals = {}; SETUP_FIELDS.forEach(([g,fs])=>fs.forEach(([k])=>{ if (b.setup && b.setup[k]!=null && b.setup[k]!=="") vals[k] = b.setup[k]; })); return vals; }
function setupSummary(v){ return [v.forkPsi?`fork ${v.forkPsi} psi`:"", v.forkLSC!=null?`LSC ${v.forkLSC}`:"", v.forkHSC!=null?`HSC ${v.forkHSC}`:"", v.forkHSR!=null?`HSR ${v.forkHSR}`:"", v.forkLSR!=null?`LSR ${v.forkLSR}`:"", v.forkReb!=null?`reb ${v.forkReb}`:"", v.shockPsi?`shock ${v.shockPsi}`:"", v.tyreF||v.tyreR?`tires ${v.tyreF||"–"}/${v.tyreR||"–"}`:"", v.tyres||""].filter(Boolean).join(" · "); }
function suggestSetup(r, cond){
  const k = venueKey(r.venue||r.name);
  const lib = (Store.setups||[]).filter(s=>venueKey(s.venue)===k).sort(byDate);
  const fromRaces = racesSorted().filter(x => x.id!==r.id && venueKey(x.venue||x.name)===k && x.setup && x.setup.vals && x.date < r.date).map(x => ({venue:x.venue, cond:x.cond||null, date:x.date, vals:x.setup.vals, notes:`Raced at ${x.name}`})).reverse();
  const all = lib.concat(fromRaces);
  return (cond && all.find(s=>s.cond===cond)) || all[0] || null;
}
function setupLibCard(){
  const b = mechBike(); const ss = (Store.setups||[]).filter(x => !b || !x.bike || x.bike===b.id).sort(byDate);
  return `<section class="card stack"><span class="label">Setup library${b?` · ${esc(b.name)}`:""}</span>${mechBikeRow()}${b?`<button type="button" class="btn sm ghost" data-act="sutest" data-id="${esc(b.id)}">Setup testing</button>`:""}
    ${ss.length?ss.map(s=>`<div class="stack" style="gap:2px;border-top:1px solid var(--line);padding-top:8px"><div class="row between"><b>${esc(s.venue)} · ${esc(s.cond||"Any")}</b><span class="row" style="gap:12px">${b?`<button class="linkbtn small" data-act="setupuse" data-id="${esc(s.id)}">Use</button>`:""}<button class="linkbtn small" data-act="setuprm" data-id="${esc(s.id)}">Remove</button></span></div><div class="small muted">${esc(fmtD(parseYmd(s.date)))} · ${esc(setupSummary(s.vals)||"no numbers")}</div>${s.notes?`<div class="small">${esc(s.notes)}</div>`:""}</div>`).join(""):""}
    ${b?`<form id="setupsave" class="stack" style="gap:8px;border-top:1px solid var(--line);padding-top:10px"><div class="small">Save <b>${esc(b.name)}</b>'s setup as it is now:</div><input id="su-venue" maxlength="60" placeholder="Track or venue" aria-label="Venue" list="su-venues"><datalist id="su-venues">${venues().map(v=>`<option value="${esc(v.name)}">`).join("")}</datalist><div class="daychips" id="su-cond">${SETUP_CONDS.map(x=>`<button type="button" data-v="${x}" aria-pressed="${x==="Dry"}">${x}</button>`).join("")}</div><input id="su-notes" maxlength="100" placeholder="How it felt" aria-label="Notes"><button class="btn sm primary" type="submit">Save to library</button></form>`:`<div class="small muted">Add your bike first.</div>`}</section>`;
}
TEAM.home.mech.push({o:30, fn:c => setupLibCard()});
{ const _pr = racePracticeHtml; racePracticeHtml = r => { const sg = suggestSetup(r, r.cond); const cond = r.cond||null;
  const box = `<section class="card stack"><span class="label">Mechanic's suggestion</span><div class="daychips">${SETUP_CONDS.map(x=>`<button type="button" data-act="racecond" data-id="${esc(r.id)}" data-v="${x}" aria-pressed="${cond===x}">${x}</button>`).join("")}</div>${sg?`<div class="small">Last setup at ${esc(sg.venue||r.venue)}${sg.cond?` in ${esc(sg.cond).toLowerCase()} conditions`:""} (${esc(sg.date.slice(0,4))}): <b>${esc(setupSummary(sg.vals)||"no numbers saved")}</b>${sg.notes?`. ${esc(sg.notes)}`:""}</div>`:`<div class="small muted">No saved setup for this track yet.</div>`}</section>`;
  return box + _pr(r); }; }

/* ----- Mechanic: tire log ----- */
const tiresOn = () => (Store.tires||[]).filter(t=>!t.removed).sort((a,b)=>(a.pos||"").localeCompare(b.pos||""));
function tireCard(){
  const b = mechBike(); const ts = tiresOn().filter(x => !b || !x.bike || x.bike===b.id);
  return `<section class="card stack"><span class="label">Tires${b?` · ${esc(b.name)}`:""}</span>${mechBikeRow()}
    ${ts.length?ts.map(t=>{ const bk = Store.bikes.find(x=>x.id===t.bike); const h = bk ? rideHours(bk, t.fitted) : 0; return `<div class="dayitem"><span class="tag">${ico("tire")}</span><div class="grow"><b>${esc(t.model||"Tire")}</b><div class="small muted">${t.pos==="R"?"Rear":"Front"} · Fitted ${esc(fmtD(parseYmd(t.fitted)))} · ${h} h ridden${t.psi?` · ${esc(t.psi)} psi`:""}${t.insert?` · ${esc(t.insert)}`:""}${t.notes?` · ${esc(t.notes)}`:""}</div></div><button class="linkbtn small" data-act="tireoff" data-id="${esc(t.id)}">Replaced</button></div>`; }).join(""):``}
    ${b?`<form id="tireadd" class="stack" style="gap:8px;border-top:1px solid var(--line);padding-top:10px"><div class="seg" style="display:flex" id="ti-pos"><button type="button" data-v="F" aria-pressed="true" style="flex:1;min-height:40px">Front</button><button type="button" data-v="R" aria-pressed="false" style="flex:1;min-height:40px">Rear</button></div><input id="ti-model" maxlength="50" placeholder="Model and casing" aria-label="Tire model"><div class="grid2"><input id="ti-psi" maxlength="10" placeholder="psi" aria-label="Pressure"><input id="ti-ins" maxlength="30" placeholder="Insert (optional)" aria-label="Insert"></div><input id="ti-date" type="date" value="${todayKey()}" aria-label="Date fitted"><button class="btn sm ghost" type="submit">Log tire fitted</button></form>`:""}</section>`;
}
TEAM.home.mech.push({o:20, fn:c => tireCard()});
let tirePos = "F";

/* ----- practice notes tagged "bike" go to the mechanic, with a suggested change ----- */
const BIKE_HINTS = [
  [/div|bottom|steep/i, "Fork diving: add 1 or 2 clicks of low-speed compression, or 5 psi"],
  [/harsh|chatter|rough|sting|pump/i, "Harsh: open high-speed compression 1 or 2 clicks, or drop 1 psi in the tires"],
  [/kick|buck|pogo|back end/i, "Rear kicking: slow the rear rebound 1 or 2 clicks"],
  [/wash|slid|grip|drift/i, "Losing grip: drop tire pressure 1 psi and check tire wear"],
  [/brake|lever|fade|spongy/i, "Brakes: check lever reach and pads, bleed if spongy"],
  [/creak|rattle|noise|click/i, "Noise: check pivots, axles, headset and bolts"],
  [/flat|burp|rim/i, "Rim hits: add 1 or 2 psi, or an insert"]];
async function bikeNoteToMech(r, note){
  const hint = (BIKE_HINTS.find(([re]) => re.test(note||""))||[])[1];
  await Store.put("todos", {role:"mech", text:`${raceShort(r)} practice: "${(note||"bike issue").slice(0,80)}"${hint?` · Try: ${hint}`:""}`, src:r.id+"|pr"+Date.now(), done:false, savedAt:Date.now()});
}
{ const _prh = racePracticeHtml; racePracticeHtml = r => { const h = _prh(r); const st = overlay._prun || {}; const tog = `<button type="button" class="check" data-pbike="1" aria-pressed="${!!st.bike}"><span class="box">✓</span><span style="text-decoration:none;color:var(--ink)">Bike issue: send this note to the mechanic</span></button>`; return h.replace('<button class="btn primary block" data-act="prsave"', tog + '<button class="btn primary block" data-act="prsave"'); }; }
document.addEventListener("click", e => { const b = e.target.closest("[data-pbike]"); if (!b) return; const st = overlay._prun || (overlay._prun = {feel:null, good:[], bad:[], crash:false}); st.bike = !st.bike; b.setAttribute("aria-pressed", String(st.bike)); });

/* ----- clicks and forms ----- */
async function team4Click(a, t){
  switch(a){
    case "caftrial": openCafTrial(); return true;
    case "cafsave": { const st = overlay._caf||{}; const mg = Number($("#cf-mg").value); if (!mg){ toast("Enter the dose."); return true; } await Store.put("fuel", {kind:"caf", date:todayKey(), mg, minBefore:Number($("#cf-min").value)||60, focus:st.focus, nerves:st.nerves, sleep:st.sleep, savedAt:Date.now()}); closeOverlay(); toast("Trial saved"); return true; }
    case "fueldel": await Store.del("fuel", t.dataset.id); return true;
    case "fueltoggle": { const r = raceById(t.dataset.id); if (r){ await raceSave(r.id, {fuelOff:!r.fuelOff}); openRace(r.id); } return true; }
    case "fcheck": { const r = raceById(t.dataset.id); if (r){ await raceSave(r.id, {fuelCheck:Object.assign({}, r.fuelCheck||{}, {[t.dataset.k]: t.dataset.v==="1"})}); openRace(r.id); } return true; }
    case "racecond": { const r = raceById(t.dataset.id); if (r){ await raceSave(r.id, {cond: r.cond===t.dataset.v ? null : t.dataset.v}); openRace(r.id); } return true; }
    case "setuprm": await Store.del("setups", t.dataset.id); return true;
    case "setupuse": { const su = (Store.setups||[]).find(x=>x.id===t.dataset.id); const b = mechBike(); if (!su || !b) return true; await Store.put("bikes", Object.assign({}, b, {setup: Object.assign({}, b.setup||{}, su.vals||{})})); toast(`${su.venue} setup is on ${b.name}`); return true; }
    case "tireoff": { const ti = Store.tires.find(x=>x.id===t.dataset.id); if (ti) await Store.put("tires", Object.assign({}, ti, {removed:todayKey()})); toast("Marked replaced. Log the new one below."); return true; }
  }
  return false;
}
TEAM.clicks.push(team4Click);
document.addEventListener("click", e => {
  const c = e.target.closest("#su-cond [data-v], #ti-pos [data-v]"); if (!c) return;
  c.parentElement.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-pressed", String(x===c))); if (c.closest("#ti-pos")) tirePos = c.dataset.v;
});
document.addEventListener("click", e => { const h = e.target.closest("#hy-hot"); if (h) h.setAttribute("aria-pressed", String(h.getAttribute("aria-pressed")!=="true")); });
document.addEventListener("submit", async e => {
  const f = e.target;
  if (f.id==="hydform"){ e.preventDefault(); const pre = Number($("#hy-pre").value), post = Number($("#hy-post").value); if (!pre || !post){ toast("Enter both weights."); return; }
    await Store.put("fuel", {kind:"hyd", date:todayKey(), pre, post, drank:Number($("#hy-drank").value)||null, hot:$("#hy-hot").getAttribute("aria-pressed")==="true", savedAt:Date.now()});
    const loss = (pre-post)/pre*100; toast(loss>=2 ? `Lost ${loss.toFixed(1)}%. Drink about ${((pre-post)*1.5).toFixed(1)} L over the next few hours` : `Lost ${loss.toFixed(1)}%. Nicely managed`); return; }
  if (f.id==="setupsave"){ e.preventDefault(); const b = mechBike(); const v = $("#su-venue").value.trim(); if (!b || !v){ toast("Name the track."); return; } const cond = (f.querySelector('#su-cond [aria-pressed="true"]')||{dataset:{}}).dataset.v || null;
    await Store.put("setups", {bike:b.id, venue:v, cond, vals:setupVals(b), notes:$("#su-notes").value.trim(), date:todayKey(), savedAt:Date.now()}); toast("Setup saved to the library"); return; }
  if (f.id==="tireadd"){ e.preventDefault(); const b = mechBike(); if (!b) return; const model = $("#ti-model").value.trim(); if (!model){ toast("Add the tire model."); return; }
    const old = tiresOn().find(t=>t.pos===tirePos && t.bike===b.id); if (old) await Store.put("tires", Object.assign({}, old, {removed:todayKey()}));
    await Store.put("tires", {bike:b.id, pos:tirePos, model, psi:$("#ti-psi").value.trim(), insert:$("#ti-ins").value.trim(), fitted:$("#ti-date").value||todayKey(), savedAt:Date.now()}); tirePos = "F"; toast("Tire logged"); return; }
});

TEAM.status.trainer.push(c => { const g = legGap(); return g ? {t:`Leg gap ${g.gap}%: extra ${g.weak}-leg set`, dot:false} : null; });
TEAM.brief.push(c => { const g = legGap(); if (!g || ![1,3,5].includes(c.today.getDay())) return []; return [{p:4.8, role:"trainer", t:`Your ${g.weak} leg is ${g.gap}% behind on single-leg squats. Lead with it and add one extra set.`}]; });
/* ----- race history: splits on the Result tab, health and fuel history on role homes ----- */
function splitsHtml(r){
  const sp = r.splits||[]; if (!sp.length) return "";
  return `<section class="card stack"><span class="label">Splits</span><div class="kv">${sp.map(x=>`<span><b>${esc(x.n)}</b>${x.rank?`<br><span class="small muted">${esc(x.rank)}</span>`:""}</span><span>${esc(fmtTime(x.t))}${x.med!=null?`<br><span class="small muted">+${esc(x.med)} s to median</span>`:""}${x.win!=null?`<br><span class="small muted">+${esc(x.win)} s to winner</span>`:""}</span>`).join("")}</div></section>`;
}
{ const _resH = raceResultHtml; raceResultHtml = r => splitsHtml(r) + _resH(r); }
TEAM.home.trainer.push({o:91, fn:c => { const hs = (Store.niggles||[]).filter(n=>n.resolved).sort((a,b)=>(b.date||"").localeCompare(a.date||"")); if (!hs.length) return "";
  return `<section class="card stack"><span class="label">Health history</span>${hs.map(n=>`<div class="small" style="border-top:1px solid var(--line);padding-top:6px"><b>${esc(n.area)}</b> · ${esc(fmtD(parseYmd(n.date)))} ${esc(n.date.slice(0,4))}${n.note?`<br>${esc(n.note)}`:""}</div>`).join("")}</section>`; }});
TEAM.home.fuel.push({o:12, fn:c => { const h = Store.settings.fuelHistory||[]; if (!h.length) return "";
  return `<section class="card stack"><span class="label">Your history</span><ul class="evlist">${h.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></section>`; }});
