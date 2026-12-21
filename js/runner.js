"use strict";
/* ============ Phase A click handling ============ */
async function phaseAClick(a, t){
  switch(a){
    case "calmonth": calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth()+Number(t.dataset.d), 1); render(); return true;
    case "calday": calSel = t.dataset.date; render(); const sel = document.querySelector(".card.stack h3"); return true;
    case "calstart": openPreview(t.dataset.w); return true;
    case "calmove": openMove(t.dataset.w, t.dataset.from, t.dataset.day); return true;
    case "domove": { const moved = Object.assign({}, Store.settings.moved||{}); const key = `${t.dataset.from}|${t.dataset.w}`; if (t.dataset.to) moved[key] = t.dataset.to; else delete moved[key]; if (t.dataset.to) calSel = t.dataset.to; await Store.setSettings({moved}); toast(t.dataset.to ? `Moved to ${fmtDow(parseYmd(t.dataset.to))}` : "Moved back"); return true; }
    case "clearmoves": await Store.setSettings({moved:{}}); toast("Sessions back on their planned days"); return true;
    case "setday": { const td = trainDays(); const f = t.dataset.field, n = Number(t.dataset.n);
      if (f==="skills") td.skills = n; else { const arr = new Set(td[f]||[]); arr.has(n) ? arr.delete(n) : arr.add(n); td[f] = [...arr].sort((x,y)=>((x+6)%7)-((y+6)%7)); }
      await Store.setSettings({days:{str:td.str, skills:td.skills, iv:td.iv}, commuteV1:1}); return true; }
    case "recapwk": { const c = current(); progWk = Math.max(0, Math.min(c.wk, (progWk==null?c.wk:progWk) + Number(t.dataset.d))); render(); return true; }
    case "checkin": openCheckin(Number(t.dataset.wk)); return true;
    case "saveck": {
      const wk = Number(t.dataset.wk); const ex = Store.checkins.find(x=>x.wk===wk);
      try { await Store.put("checkins", Object.assign({}, ex||{}, {id: ex?ex.id:`wk-${wk}`, wk, notes:$("#ck-notes").value.trim(), date:ymd(new Date())})); closeOverlay(); toast("Week notes saved"); if ((backupAge()==null || backupAge()>=1)) openSheet(`<div class="sheethead"><div><span class="label">Saved</span><h2 class="t30">Back up while you're here?</h2></div>${closeBtn}</div><div class="row wrap"><button class="btn primary" data-act="backup">Save backup</button><button class="btn ghost" data-act="close">Not now</button></div>`); } catch(err){ toast("Couldn't save. Try again."); }
      return true; }
    case "bike": openBike(t.dataset.id); return true;
    case "addtrack": { const box = $("#tracks"); const n = box.querySelectorAll("[data-track]").length; if (!n) box.innerHTML = ""; box.insertAdjacentHTML("beforeend", trackRow({}, n)); return true; }
    case "svcdone": { const b = collectBike(); const sv = b.services[Number(t.dataset.i)]; sv.last = ymd(new Date()); await saveBike(true); toast(`${sv.name} marked done`); return true; }
    case "precheck": openChecklist(); return true;
    case "checkdone": { const items = overlay._items||[]; const n = overlay.querySelectorAll('.check[aria-pressed="true"]').length; if (n < items.length){ toast(`${items.length-n} item${items.length-n>1?"s":""} left to check`); return true; } await Store.setSettings({lastCheck: Date.now()}); closeOverlay(); toast("Checked. Have a good ride."); return true; }
    case "checkrm": { const items = (Store.settings.checklist || DEFAULT_CHECK).slice(); items.splice(Number(t.dataset.i),1); await Store.setSettings({checklist: items}); openChecklist(); return true; }
    case "checkreset": { const s2 = Object.assign({}, Store.settings); delete s2.checklist; Store.settings = s2; await Store.setSettings({}); openChecklist(); return true; }
    case "crash": openCrash(t.dataset.id); return true;
  }
  return false;
}

let swTimer = null;
function openBench(id){
  const c = current();
  const ex = id ? Store.benchmarks.find(b=>b.id===id) : Store.benchmarks.find(b=>b.wk===c.wk);
  const rec = ex || {};
  openSheet(`<div class="sheethead" data-plate="test"><div><span class="label">Trainer</span><h2 class="t30">Benchmarks</h2></div>${closeBtn}</div><div class="platecue">Test Fresh, at the Start of a Session</div>
    <form id="bmform" class="stack">
      <div class="field"><label for="bm-d">Test date</label><input id="bm-d" type="date" value="${esc(rec.date||ymd(new Date()))}"></div>
      <div class="card" style="padding-block:4px">${BENCH.map(b=>`<div class="bmfield"><label for="bm-${b.k}"><b>${esc(b.name)}</b><br><span class="small muted">${esc(b.sub)} (${esc(b.unit)})${b.bar && !hasBar(c) ? ". Needs a pull-up bar: skip until you have one" : ""}</span></label><input id="bm-${b.k}" type="number" inputmode="numeric" min="0" step="1" value="${rec[b.k]!=null?esc(rec[b.k]):""}" placeholder="–">${b.timed?`<div class="sw row"><button type="button" class="btn sm ghost" data-sw="${b.k}">Start stopwatch</button><span class="small muted num" id="sw-${b.k}"></span></div>`:""}</div>`).join("")}</div>
      <div class="field"><label for="bm-n">Notes (optional)</label><textarea id="bm-n" placeholder="Assisted pull-ups? Which side is weaker?">${esc(rec.notes||"")}</textarea></div>
      <button class="btn primary block" type="submit">Save benchmarks</button>
      ${ex ? `<div class="confirm" data-id="${esc(ex.id)}" data-coll="benchmarks"><button type="button" class="btn sm ghost" data-act="askdel">Delete this test</button></div>` : ""}
    </form>`);
  overlay.querySelectorAll("[data-sw]").forEach(btn => btn.addEventListener("click", () => {
    const k = btn.dataset.sw, out = $("#sw-"+k), input = $("#bm-"+k);
    if (swTimer && swTimer.k===k){ clearInterval(swTimer.i); const s = Math.round((Date.now()-swTimer.t0)/1000); input.value = s; out.textContent = `Stopped at ${s}s`; btn.textContent="Start stopwatch"; swTimer=null; beep(660,.15); return; }
    if (swTimer){ clearInterval(swTimer.i); swTimer=null; }
    ensureAudio(); beep(880,.12);
    const t0 = Date.now(); btn.textContent = "Stop";
    swTimer = {k, t0, i:setInterval(()=>{ out.textContent = `${Math.floor((Date.now()-t0)/1000)}s`; }, 250)};
  }));
  $("#bmform").addEventListener("submit", async e => {
    e.preventDefault();
    if (swTimer){ clearInterval(swTimer.i); swTimer=null; }
    const date = $("#bm-d").value || ymd(new Date());
    const obj = {id:ex?ex.id:undefined, date, wk:Math.max(0, Math.floor(dayIdx(parseYmd(date))/7)+(Store.settings.offset||0)), notes:$("#bm-n").value.trim(), savedAt:Date.now()};
    let any = false;
    BENCH.forEach(b => { const v = $("#bm-"+b.k).value; if (v!==""){ obj[b.k] = Number(v); any = true; } });
    if (!any){ toast("Enter at least one result to save."); return; }
    if (!obj.id) delete obj.id;
    try { await Store.put("benchmarks", obj); closeOverlay(); toast("Benchmarks saved"); } catch(err){ toast("Couldn't save. Check your connection and try again."); }
  });
}

/* ============ Session runner ============ */
function buildSteps(L, ctx){
  if (L==="R") return routineSteps();
  if (L==="MOB") return mobilitySteps();
  if (BONUS[L]) return bonusSteps(L, ctx.gym);
  if (ctx.mini===2) return bwSteps();
  if (ctx.mini) return miniSteps(L, ctx);
  const S = [];
  let part = "Warm-up";
  const add = (o) => { o.part = o.part || part; S.push(o); };
  const neck = sec => { for (let r=1;r<=2;r++) NECK.forEach((n,i)=>{ add({k:"work", secs:10, name:n[0], cue:n[1], sec:`${sec} · round ${r} of 2`}); if (!(r===2 && i===3)) add({k:"rest", secs:5, name:"Switch", sec}); }); };
  if (L==="S"){
    const sk = skillsFor(ctx);
    add({k:"rest", secs:10, name:"Get rolling", cue:sk.where, sec:"Warm-up"});
    add({k:"work", secs:240, name:"Easy riding", cue:"Loosen up, easy pace", sec:"Warm-up", easy:1});
    for (let i=1;i<=4;i++){ add({k:"work", secs:15, name:"Attack-position effort", cue:"Chin over the stem, hinged at the hips, elbows out, heels down", sec:`Warm-up · effort ${i} of 4`}); if (i<4) add({k:"rest", secs:30, name:"Roll easy", sec:"Warm-up"}); }
    part = "Vision";
    add({k:"reps", name:sk.vision.name, cue:sk.vision.detail, target:`${sk.vision.target} · about 8 min`, sec:"Vision"});
    part = "Drills";
    sk.drills.forEach((d,i) => add({k:"reps", switchAt:/each way/.test(d.target)?360:0, name:d.name, cue:d.detail+". Short reps, walk back to recover", target:`${d.target} · about 10 min`, sec:`Drill ${i+1} of 2`}));
    if (sk.starts) add({k:"reps", name:RACE_STARTS.name, cue:RACE_STARTS.detail, target:RACE_STARTS.target, sec:"Race starts"});
    part = "Apply it";
    add({k:"reps", name:"Apply it", cue:"Ride a loop, pump track or trail section using this week's skill. Film 2 or 3 reps and watch them before you leave", target:"5 to 10 min", sec:"Apply it"});
    return S;
  }
  if (L==="I") return ivSteps(ctx.preset || "std");
  const def = workoutDef(L, ctx);
  add({k:"rest", secs:10, name:"Get ready", cue: ctx.gym ? "Dumbbells, med balls and a bench ready" : "Mat out"+(hasBar(ctx)?", pull-up bar up":"")+(ctx.phase!==1?", backpack or dumbbells ready":""), sec:"Warm-up"});
  warmupList(hasBar(ctx), ctx.gym).forEach((w,i) => add({k:"work", secs:20, name:w[0], cue:w[1], sec:`Warm-up · ${i+1} of 9`}));
  add({k:"work", secs:120, name:BALL_CATCH[0], cue:BALL_CATCH[1], sec:"Warm-up · 9 of 9"});
  if (L==="A" && ctx.phase===3){ add({k:"rest", secs:5, name:"Neck isometrics next", sec:"Warm-up"}); neck("Warm-up · Neck"); }
  part = "Main block";
  if (ctx.phase===1){
    const i = ctx.week-1, R = P1.rounds[i];
    add({k:"rest", secs:10, name:"Main block next", sec:`Round 1 of ${R}`});
    for (let r=1;r<=R;r++) def.st.forEach((st,si) => {
      const mv = moveFor(st, ctx);
      const secLbl = `Round ${r} of ${R} · move ${si+1} of 4`;
      const timed = !!mv.hold; // holds keep the clock; rep, carry and weight moves wait for Done
      const lg = {key:`${st.k}|r${r}`, st:st.k, move:mv.move, n:r, hold:mv.hold?1:0, side:mv.side?1:0, load:mv.load?1:0, dist:isDist(mv.target)?1:0, def:firstNum(mv.target)};
      if (!timed) add({k:"reps", name:mv.move, cue:mv.detail, target:mv.target, sec:secLbl, st:st.k, log:lg});
      else if (mv.uni){
        const per = Math.min(P1.work[i], mv.cap || 999);
        add({k:"work", secs:per, name:mv.move, cue:mv.detail, target:mv.target, side:"Side 1 of 2", sec:secLbl, st:st.k});
        add({k:"rest", secs:5, name:"Switch sides", sw:1, sec:secLbl});
        add({k:"work", secs:per, name:mv.move, cue:mv.detail, target:mv.target, side:"Side 2 of 2", sec:secLbl, st:st.k});
      } else add({k:"work", secs:P1.work[i], name:mv.move, cue:mv.detail, target:mv.target, sec:secLbl, st:st.k});
      add(Object.assign({k:"rest", secs:P1.rest[i], name:"Rest", sec:`Round ${r} of ${R}`}, timed ? {log:lg} : {}));
    });
  } else {
    const N = ctx.sets || setsFor(ctx);
    [[0,1],[2,3]].forEach((pr,pi) => {
      for (let s=1;s<=N;s++){
        pr.forEach(si => {
          const st = def.st[si]; const mv = moveFor(st, ctx);
          if (mv.limit && mv.limit.weeks.includes(ctx.week) && s>mv.limit.sets) return;
          const secLbl = `Pair ${pi+1} · set ${s} of ${N}`;
          if (mv.uni && mv.ps && mv.hold){
            add({k:"rest", secs:5, name:`Get set: ${mv.move}`, cue:"Side 1 coming up", sec:secLbl});
            add({k:"work", secs:mv.ps, name:mv.move, cue:mv.detail, target:mv.target, side:"Side 1 of 2", sec:secLbl, st:st.k});
            add({k:"rest", secs:5, name:"Switch sides", sw:1, sec:secLbl});
            add({k:"work", secs:mv.ps, name:mv.move, cue:mv.detail, target:mv.target, side:"Side 2 of 2", sec:secLbl, st:st.k});
          }
          const lg = {key:`${st.k}|s${s}`, st:st.k, move:mv.move, n:s, hold:mv.hold?1:0, side:mv.side?1:0, load:mv.load?1:0, dist:isDist(mv.target)?1:0, def:firstNum(mv.target)};
          add({k:"set", timed:(mv.uni&&mv.ps&&mv.hold)?1:0, name:mv.move, cue:mv.detail, target:mv.target, sec:`Pair ${pi+1} · set ${s} of ${N}`, st:st.k, hold:mv.hold?1:0, log:lg});
        });
        add({k:"rest", secs:60, name: s<N ? "Rest" : (pi===0 ? "Pair 2 next" : "Finisher next"), sec:`Pair ${pi+1} · set ${s} of ${N} done`});
      }
    });
  }
  const fin = finFor(L, ctx);
  const expand = (arr) => arr.forEach(x => {
    if (x[0]==="rounds"){ for (let r=1;r<=x[1];r++) x[2].forEach((y,yi) => { if (y[0]==="r" && r===x[1] && yi===x[2].length-1) return; pushFin(y, `Finisher · round ${r} of ${x[1]}`, r); }); }
    else pushFin(x, "Finisher", 1);
  });
  const pushFin = (y, sec, r) => {
    // finisher moves with weight: "c" = carry (metres), "nl" = reps; both log on the exercise screen
    if (y[0]==="c" || y[0]==="nl"){ const k = `fin-${canon(y[1])}`, c = y[0]==="c", lg = {key:`${k}|r${r}`, st:k, move:y[1], n:r, hold:0, side:/per side/.test(y[3])?1:0, load:1, dist:c?1:0, def:c?y[3]:firstNum(y[3])}; add({k:"reps", name:y[1], cue:y[2], sec, target:c?`${y[3]} m`:y[3], st:k, log:lg}); return; }
    if (y[0]==="w") add({k:"work", secs:y[1], name:y[2], cue:y[3], sec});
    else if (y[0]==="r") add({k:"rest", secs:y[1], name:"Rest", sec});
    else if (y[0]==="n") add({k:"reps", name:`${y[1]} ${y[2]}`, cue:y[3], sec, target:"Tap Done when finished"});
    else if (y[0]==="n2") add({k:"reps", name:y[1], cue:y[2], sec, target:`${y[3]} · tap Done when finished`});
  };
  part = "Finisher";
  if (ctx.phase===1) add({k:"rest", secs:10, name:"Finisher next", sec:"Finisher"});
  expand(fin.steps);
  if ((L==="C" && ctx.phase!==3) || ctx.phase==="M"){ part = "Neck"; add({k:"rest", secs:10, name:"Neck isometrics next", sec:"Neck"}); neck("Neck"); }
  return S;
}

const PART_SECS = {"Drills":1500, "Apply it":600, "Warm-up":300, "Main block":720, "Finisher":240, "Neck":120, "Intervals":1440};
function partTarget(part){ if (!run) return 0; if (BONUS[run.L]) return BONUS_PART[part]||0; if (run.L==="MOB" || (run.ctx && run.ctx.mini)) return run.steps.filter(x=>x.part===part).reduce((a,x)=>a+(x.secs||0),0); if (run.L==="R" || run.L==="I") return run.steps.reduce((a,x)=>a+(x.secs||0),0); if (run.L==="S" && part==="Warm-up") return 420; let t = PART_SECS[part]||0; if (part==="Warm-up" && run.steps.some(s=>s.part==="Warm-up" && s.name.startsWith("Neck"))) t += 120; return t; }
let run = null; // {L, ctx, steps, idx, remain, endAt, paused, log:{}, startedAt}
let tick = null, wakeLock = null, audio = null;
function ensureAudio(){ try { if (!audio) audio = new (window.AudioContext||window.webkitAudioContext)(); if (audio.state==="suspended") audio.resume(); } catch(e){} }
function beep(f=880, d=.12, vol=.25){ try { if (!audio) return; const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value=f; o.type="square"; g.gain.value=vol*.4; o.connect(g); g.connect(audio.destination); const t=audio.currentTime; g.gain.setValueAtTime(vol*.4,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.start(t); o.stop(t+d+.02); } catch(e){} }
function buzz(p){ try { navigator.vibrate && navigator.vibrate(p); } catch(e){} }
async function lockScreen(){ try { if ("wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen"); } catch(e){ wakeLock = null; } }
document.addEventListener("visibilitychange", () => { if (document.visibilityState==="visible" && run && !run.summary) { lockScreen(); runnerTick(); } });
function saveRun(){ if (run) lsSet("dh-run", run); }

function startRun(L){
  const c = current();
  const ctx = Object.assign(ctxOf(c), {sets: (previewSets && previewSets.L===L) ? previewSets.n : null, preset: L==="I" ? (ivSel || ivSuggest(c)) : null, mini: (miniNext && isStrength({w:L})) ? (miniNext===2 ? 2 : 1) : 0});
  miniNext = false;
  if (BONUS[L]) ctx.sets = null;
  else if (ctx.phase!==1 && ctx.phase!=="M" && !ctx.sets && L!=="I" && L!=="S" && L!=="R") ctx.sets = setsFor(ctx);
  else if (ctx.phase==="M" && !ctx.sets && L!=="I" && L!=="S" && L!=="R") ctx.sets = ctx.msets||2;
  ensureAudio(); lockScreen();
  run = {L, ctx, steps:buildSteps(L, ctx), idx:0, log:{}, startedAt:Date.now(), paused:false, lb:1};
  enterStep(0, true);
}
function enterStep(i, autoplay){
  run.idx = i;
  const st = run.steps[i];
  if (!st){ return finishRun(); }
  run.partStart = run.partStart || {};
  if (st.part && run.partStart[st.part]==null) run.partStart[st.part] = Date.now();
  run.stepStart = Date.now();
  if (st.k==="set" || st.k==="reps"){ run.remain = null; run.endAt = null; run.paused = false; }
  else { run.remain = st.secs; run.paused = !autoplay; run.endAt = autoplay ? Date.now()+st.secs*1000 : null; }
  stepLogs(st).forEach(lg => { if (run.log[lg.key]!=null) return;
    const prev = lastFor(lg.st, lg.move);
    const pe = prev && prev.entries.find(e=>e.n===lg.n) || (prev && prev.entries[prev.entries.length-1]);
    const prevSet = lg.n>1 && run.log[`${lg.st}|${lg.key.includes("|s")?"s":"r"}${lg.n-1}`];
    run.log[lg.key] = {reps: (prevSet ? prevSet.reps : (pe ? pe.reps : lg.def)), load: snapLoad(prevSet ? prevSet.load : (pe && pe.load ? pe.load : 0), lg.load ? loadStep(lg) : 1)};
  });
  saveRun(); drawRunner(); startTick();
}
function startTick(){ clearInterval(tick); tick = setInterval(runnerTick, 200); }
let lastBeepSec = null;
function runnerTick(){
  if (!run || run.summary) return;
  const st = run.steps[run.idx]; if (!st) return;
  updatePartClock();
  if (st.k==="set" || st.k==="reps"){
    const el = $("#rcount"); const el2 = (Date.now()-run.stepStart)/1000; if (el) el.textContent = clock(el2);
    if (st.switchAt && el2 >= st.switchAt && run.switched !== run.idx){ run.switched = run.idx; beep(988,.12); setTimeout(()=>beep(988,.12),180); setTimeout(()=>beep(988,.12),360); buzz([80,60,80,60,80]); const sc = $("#rswitch"); if (sc) sc.hidden = false; saveRun(); }
    return; }
  if (!run.paused && run.endAt){
    run.remain = (run.endAt - Date.now())/1000;
    const s = Math.ceil(run.remain);
    if (s<=3 && s>=1 && s!==lastBeepSec){ lastBeepSec = s; beep(660,.09); }
    if (run.remain <= 0){
      lastBeepSec = null;
      const nx = run.steps[run.idx+1];
      if (nx && nx.sw){ beep(988,.12); setTimeout(()=>beep(988,.12),180); setTimeout(()=>beep(988,.12),360); buzz([80,60,80,60,80]); }
      else { beep(nx && nx.k==="work" ? 1175 : 880, .3); buzz(nx && nx.k==="work" ? [120,60,120] : 200); }
      enterStep(run.idx+1, true); return;
    }
  }
  updateClock();
}
function clock(s){ s = Math.max(0, Math.floor(s)); return `${Math.floor(s/60)}:${pad(s%60)}`; }
function updatePartClock(){
  const el = $("#rpart"); if (!el || !run) return;
  const st = run.steps[run.idx]; const t = partTarget(st.part); const st0 = run.partStart && run.partStart[st.part];
  const el2 = $("#rtotal"); if (el2) el2.textContent = clock((Date.now()-run.startedAt)/1000);
  if (!t || st0==null){ el.textContent = ""; return; }
  const left = t - (Date.now()-st0)/1000;
  el.textContent = left >= 0 ? `${clock(left)} left` : `${clock(-left)} over`;
  el.classList.toggle("over", left < 0);
}
function updateClock(){
  const st = run.steps[run.idx];
  const t = $("#rclock"); const ring = $("#rring");
  if (!t || !ring || st.secs==null) return;
  const rem = run.remain==null ? st.secs : Math.max(0, run.remain);
  t.textContent = mmss(rem);
  const C = 2*Math.PI*46;
  ring.setAttribute("stroke-dashoffset", String(C*(1-rem/st.secs)));
}
function nextLabel(i){
  const n = run.steps.slice(i+1).find(s => s.k!=="rest");
  return n ? (n.side ? `${n.name}, ${n.side.toLowerCase()}` : (n.timed ? `Log ${n.name}` : n.name)) : "Finish and log";
}
// Load steps match real kit: machine stacks 10 lb, med balls 2 lb, dumbbells 5 lb, backpack 2.5 lb.
function loadStep(lg){ if (!run.ctx.gym) return 2.5; const mv = String(lg.move||""); if (/seated row|pulldown|machine|cable/i.test(mv)) return 10; if (/med ball/i.test(mv)) return 2; return 5; }
const snapLoad = (x, step) => Math.max(0, Math.round((Number(x)||0)/step)*step);
const stepLogs = s => s ? (s.logs || (s.log ? [s.log] : [])) : [];
function logBoxes(st, named){ return stepLogs(st).map((lg, li) => { const v = run.log[lg.key];
  return `<div class="logbox">${named?`<b>${esc(titleCase(lg.move))}</b>`:""}<div class="lcols"><div class="lcol"><span class="label">${lg.hold?"Seconds Held":lg.dist?"Metres":"Reps"}${lg.side&&!lg.hold?" Per Side":""}</span>${stepperHtml("reps", v.reps, lg.hold?"s":lg.dist?"m":"", lg.hold||lg.dist?5:1, li)}</div>${lg.load?`<div class="lcol"><span class="label">${run.ctx.gym?"Weight":"Backpack Or Dumbbells"}</span>${stepperHtml("load", v.load, "lb", loadStep(lg), li)}</div>`:""}</div></div>`; }).join(""); }
function stepperHtml(id, val, unit, step, li){ li = li||0; return `<div class="stepper"><button type="button" data-step="${id}" data-i="${li}" data-d="-${step}" aria-label="Decrease">−</button><output id="out-${id}-${li}" class="num">${esc(val)}${unit?`<small>${esc(unit)}</small>`:""}</output><button type="button" data-step="${id}" data-i="${li}" data-d="${step}" aria-label="Increase">+</button></div>`; }
function drawRunner(){
  const st = run.steps[run.idx];
  const total = run.steps.length;
  const cls = st.sw ? "switch" : st.k==="work" ? (st.easy?"rest":"work") : st.k==="rest" ? "rest" : "set";
  const C = 2*Math.PI*46;
  let body = "";
  if (st.k==="work" || st.k==="rest"){
    body += `<div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bgc" cx="50" cy="50" r="46" stroke-width="7" fill="none"/><circle id="rring" class="fgc" cx="50" cy="50" r="46" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg><div class="t" id="rclock" role="timer">${mmss(st.secs)}</div></div>`;
    if (st.side) body += `<div class="sidechip">${esc(st.side)}</div>`;
    body += `<div class="rname">${esc(titleCase(st.name||""))}</div>`;
    if (st.target) body += `<div class="rtarget">${esc(st.target)}</div>`;
    if (st.cue) body += `<div class="rcue">${esc(st.cue)}</div>`;
    body += logBoxes(st, true);
  } else if (st.k==="set"){
    const last = lastFor(st.st, st.name);
    if (st.timed) body += `<span class="label">Both Sides Done</span>`;
    else if (st.hold) body += `<div class="countup"><span class="label">Hold Time</span><div id="rcount" class="num" role="timer">0:00</div></div>`;
    body += `<div class="rname">${esc(titleCase(st.name||""))}</div><div class="rtarget">${esc(st.target)}</div>${st.timed?"":`<div class="rcue">${esc(st.cue)}</div>`}`;
    body += logBoxes(st, false);
    if (last) body += `<span class="small muted">Last Time: ${esc(summarize(last.entries))}</span>`;
  } else if (st.k==="reps" && st.st){
    const last = lastFor(st.st, st.name);
    body += `<div class="rname">${esc(titleCase(st.name||""))}</div><div class="rtarget">${esc(st.target||"")}</div><div class="rcue">${esc(st.cue||"")}</div>`;
    body += logBoxes(st, false);
    if (last) body += `<span class="small muted">Last Time: ${esc(summarize(last.entries))}</span>`;
  } else {
    body += `<div class="countup"><span class="label">Time</span><div id="rcount" class="num" role="timer">0:00</div></div>`;
    if (st.switchAt) body += `<div class="sidechip" id="rswitch" style="background:var(--warn)" ${run.switched===run.idx?"":"hidden"}>Switch direction</div><div class="small muted">${run.switched===run.idx?"":`Switch direction prompt at ${clock(st.switchAt)}`}</div>`;
    body += `<div class="rname">${esc(titleCase(st.name||""))}</div><div class="rcue">${esc(st.cue||"")}</div><div class="rtarget">${esc(st.target||"")}</div>`;
  }
  body += `<div class="rnext">Next: <b>${esc(titleCase(nextLabel(run.idx)||""))}</b></div>`;
  const mainBtn = (st.k==="set"||st.k==="reps") ? `<button class="btn primary" data-act="rdone">${st.log?"Done, Log It":"Done"}</button>`
    : `<button class="btn ${run.paused?"primary":""}" data-act="rplay">${run.paused?(run.idx===0?"Start":"Resume"):"Pause"}</button>`;
  overlay.innerHTML = `<div class="runner ${cls}" role="dialog" aria-modal="true" aria-label="Workout in progress"><div class="in">
    <div class="rtop"><div class="sec"><span class="label">${run.L==="I"?"Bike intervals":run.L==="R"?"Pre-race routine":run.L==="MOB"?"Mobility":run.L==="S"?"Skills session":BONUS[run.L]?esc(BONUS[run.L].name):`Workout ${run.L==="AC"?"A+C":esc(run.L)}`}</span><div>${esc(titleCase(st.sec||""))}</div></div>
      ${st.k==="rest"||st.k==="work" ? `<button class="iconbtn" data-act="radd" aria-label="Add 15 seconds" style="width:auto;padding:0 10px;font-weight:700">+15s</button>` : ""}
      <button class="iconbtn" data-act="rexit" aria-label="Exit workout"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="rparts"><span><span class="label">${esc(st.part||"")}</span> <b id="rpart" class="num"></b></span><span class="small muted">Session <b id="rtotal" class="num">0:00</b></span></div>
    <div class="rprog" aria-hidden="true"><i style="width:${(run.idx/total*100).toFixed(1)}%"></i></div>
    <div class="rbody${stepLogs(st).length>1?" logs2":""}">${body}</div>
    <div id="rconfirm"></div>
    <div class="rctrl">
      <button class="iconbtn" data-act="rprev" aria-label="Previous step" ${run.idx===0?"disabled":""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>
      ${mainBtn}
      <button class="iconbtn" data-act="rnext" aria-label="Skip to next step"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>
    </div></div></div>`;
  document.body.style.overflow = "hidden";
  updateClock(); updatePartClock();
}

function finishRun(){
  clearInterval(tick);
  try { wakeLock && wakeLock.release(); } catch(e){}
  beep(988,.15); setTimeout(()=>beep(1319,.3),180); buzz([100,50,100,50,200]);
  if (run.L==="R"){ run = null; lsDel("dh-run"); closeOverlay(); render(); toast("Routine done. Have a great run."); return; }
  if (run.L==="MOB"){ const d0 = new Date(run.startedAt); const doc = {w:"X", act:"mobility", date:ymd(d0), wk:run.ctx.wk, phase:run.ctx.phase, dur:Math.round((Date.now()-run.startedAt)/1000), notes:"10-minute mobility block", quick:1, savedAt:Date.now()}; run = null; lsDel("dh-run"); closeOverlay(); Store.put("sessions", doc).then(()=>toast("Mobility done and logged. Small win.")).catch(()=>toast("Couldn't save. Try again.")); return; }
  run.summary = true; run.dur = Math.round((Date.now()-run.startedAt)/1000);
  saveRun(); drawSummary();
}
const FEEL = [{k:"easy",t:"Easy",d:"Could do a lot more"},{k:"right",t:"Just right",d:"About 2 good reps left"},{k:"hard",t:"Hard",d:"Form slipped late"},{k:"pain",t:"Something hurt",d:"Joint pain, not burn"}];
function logFor(key){ for (const s of run.steps){ const lg = stepLogs(s).find(l=>l.key===key); if (lg) return lg; } return null; }
function drawSummary(){
  const groups = {};
  Object.entries(run.log).forEach(([key,v]) => {
    const lg = logFor(key); if (!lg) return;
    const g = groups[lg.st] = groups[lg.st] || {move:lg.move, rows:[]};
    g.rows.push({key, n:lg.n, kind:key.includes("|s")?"Set":"Round", v, load:lg.load, hold:lg.hold, dist:lg.dist});
  });
  const L = run.L;
  const title = L==="I" ? `${INTERVALS.name}${run.ctx.preset?` · ${IV_PRESETS[run.ctx.preset].name}`:""}` : L==="S" ? SKILLS_DEF.name : BONUS[L] ? BONUS[L].name : `Workout ${L==="AC"?"A+C":L}${run.ctx.mini===2?" · Bodyweight Circuit":run.ctx.mini?" · 10-min version":""}`;
  let h = `<div class="sheethead"><div><span class="label">Session complete · ${Math.round((run.dur||0)/60)} min</span><h2 style="font-size:32px">Nice work. Log it.</h2></div></div>
  <div class="card"><b>${esc(title)}</b> <span class="muted">· ${run.ctx.phase==="M"?esc(planAt(run.ctx.wk).title||"Season"):wkLabel(planAt(run.ctx.wk))}</span></div>`;
  if (Object.keys(groups).length){
    h += `<div class="card stack"><span class="label">What you did · tap a number to fix it</span>`;
    Object.values(groups).forEach(g => {
      h += `<div><b>${esc(g.move)}</b><div class="row wrap mt6">${g.rows.sort((a,b)=>a.n-b.n).map(r=>`<label class="chip" style="gap:4px">${r.kind[0]}${r.n} <input type="number" inputmode="decimal" data-fix="${esc(r.key)}" data-f="reps" value="${esc(r.v.reps)}" style="width:48px;border:0;background:transparent;text-align:center;font-weight:700" aria-label="${r.kind} ${r.n} ${r.hold?"seconds":r.dist?"metres":"reps"}">${r.hold?"s":r.dist?"m":""}${r.load?`× <input type="number" inputmode="decimal" step="0.5" data-fix="${esc(r.key)}" data-f="load" value="${esc(r.v.load)}" style="width:48px;border:0;background:transparent;text-align:center;font-weight:700" aria-label="${r.kind} ${r.n} load lb">lb`:""}</label>`).join("")}</div></div>`;
    });
    h += `</div>`;
  }
  if (L==="S" && Store.bikes.filter(b=>!b.retired).length) h += `<div class="field"><label for="sum-bike">Bike (counts toward service hours)</label><select id="sum-bike"><option value="">None</option>${Store.bikes.filter(b=>!b.retired).map(b=>`<option value="${esc(b.id)}" ${run.bike===b.id?"selected":""}>${esc(b.name)}</option>`).join("")}</select></div>`;
  h += `<div class="stack"><span class="label">Effort, 1 (easy) to 10 (all out)</span><div class="rpe" role="group">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button type="button" data-act="sumrpe" data-v="${n}" aria-pressed="${run.rpe===n}">${n}</button>`).join("")}</div></div>`;
  h += `<div class="stack"><span class="label">How did it feel?</span><div class="feel" role="group">${FEEL.map(f=>`<button type="button" data-feel="${f.k}" aria-pressed="${run.feel===f.k}"><b>${f.t}</b>${f.d}</button>`).join("")}</div></div>
  <div class="field"><label for="sum-notes">Notes</label><textarea id="sum-notes" placeholder="Load, weaker side, anything that hurt">${esc(run.notes||"")}</textarea></div>
  <button class="btn primary block" data-act="savesession">Save to log</button>
  <div id="discardbox" class="row"><button class="btn ghost block" data-act="askdiscard">Discard session</button></div>`;
  openSheet(h);
  overlay.querySelectorAll("[data-fix]").forEach(inp => inp.addEventListener("change", () => { const v = run.log[inp.dataset.fix]; if (v){ v[inp.dataset.f] = Number(inp.value)||0; saveRun(); } }));
  $("#sum-notes").addEventListener("input", e => { run.notes = e.target.value; saveRun(); });
  const sb = $("#sum-bike"); if (sb) sb.addEventListener("change", e => { run.bike = e.target.value; saveRun(); });
}
async function saveSession(){
  const entries = [];
  Object.entries(run.log).forEach(([key,v]) => {
    const lg = logFor(key); if (!lg) return;
    const e = {st:lg.st, move:lg.move, kind:key.includes("|s")?"set":"round", n:lg.n, reps:Number(v.reps)||0};
    if (lg.load) e.load = run.lb ? Number(v.load)||0 : kgToLb(Number(v.load)||0);
    if (lg.hold) e.hold = 1;
    if (lg.dist) e.dist = 1;
    entries.push(e);
  });
  const d = new Date(run.startedAt);
  const doc = {w:run.L, date:ymd(d), wk:run.ctx.wk, phase:run.ctx.phase, week:run.ctx.week||null, sets:run.ctx.sets||null, dur:run.dur||0, entries, feel:run.feel||null, rpe:run.rpe||null, preset:run.ctx.preset||null, gym:run.ctx.gym?1:null, mini:run.ctx.mini||null, notes:(run.notes||"").trim(), bike:run.bike||null, lb:1, savedAt:Date.now()};
  if (BONUS[run.L]) Object.assign(doc, {w:"X", act:"bonus", bk:BONUS[run.L].bk, sets:null, mini:null});
  const btn = overlay.querySelector('[data-act="savesession"]'); if (btn){ btn.disabled = true; btn.textContent = "Saving…"; }
  try { await Store.put("sessions", doc); run = null; lsDel("dh-run"); previewSets = null; closeOverlay(); tab="today"; render(); toast(doc.feel==="pain" ? "Saved. Use the easier version of anything that hurt next time." : "Saved to your log"); }
  catch(err){ if (btn){ btn.disabled=false; btn.textContent="Save to log"; } toast("Couldn't save. Check your connection and try again."); }
}
function exitRun(){ clearInterval(tick); try { wakeLock && wakeLock.release(); } catch(e){} run = null; lsDel("dh-run"); closeOverlay(); render(); }

/* ============ Events ============ */
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-act],[data-step],[data-feel]");
  if (!t) return;
  if (t.dataset.step){
    const id = t.dataset.step, d = Number(t.dataset.d);
    const li = Number(t.dataset.i)||0;
    const lg = stepLogs(run.steps[run.idx])[li]; if (!lg) return; const v = run.log[lg.key];
    const f = id==="load" ? "load" : "reps";
    if (f==="reps"){ run.touched = run.touched || {}; run.touched[lg.key] = 1; }
    v[f] = f==="load" ? snapLoad(Number(v[f]||0)+d, loadStep(lg)) : Math.max(0, Math.round((Number(v[f]||0)+d)*10)/10);
    const out = $(`#out-${id}-${li}`); if (out) out.firstChild.nodeValue = v[f];
    saveRun(); return;
  }
  if (t.dataset.feel){ run.feel = t.dataset.feel; saveRun(); overlay.querySelectorAll("[data-feel]").forEach(b=>b.setAttribute("aria-pressed", String(b.dataset.feel===run.feel))); return; }
  const a = t.dataset.act;
  switch(a){
    case "preview": openPreview(t.dataset.w); break;
    case "close": closeOverlay(); break;
    case "sets": previewSets.n = Number(t.dataset.n); openPreview(previewSets.L); break;
    case "where": await Store.setSettings({gym: t.dataset.v==="gym"}); openPreview(t.dataset.w); break;
    case "start": startRun(t.dataset.w); break;
    case "quicklog": openQuickLog(t.dataset.w, t.dataset.date); break;
    case "editact": openActivity({editId:t.dataset.id}); break;
    case "bench": openBench(t.dataset.id); break;
    case "shift": await shiftPlan(Math.min(0, (Store.settings.offset||0) + Number(t.dataset.d))); toast(Number(t.dataset.d)<0 ? "Plan shifted back a week" : "Plan shifted forward a week"); break;
    case "togglebar": await Store.setSettings({hasBar: !(Store.settings.hasBar===true)}); toast(Store.settings.hasBar ? "Bar moves on" : "Back to doorframe holds"); break;
    case "resetoffset": await shiftPlan(0); toast("Back on the calendar schedule"); break;
    case "toggle": { const d = t.nextElementSibling; d.hidden = !d.hidden; t.setAttribute("aria-expanded", String(!d.hidden)); break; }
    case "askdel": { const box = t.closest(".confirm"); const coll = box.dataset.coll || "sessions"; try { await Store.del(coll, box.dataset.id); if (coll!=="sessions") closeOverlay(); } catch(err){ toast("Couldn't delete. Try again."); } break; }
    // runner
    case "rplay": ensureAudio(); if (run.paused){ run.paused=false; run.endAt = Date.now() + (run.remain ?? run.steps[run.idx].secs)*1000; } else { run.paused=true; run.remain = (run.endAt-Date.now())/1000; run.endAt=null; } saveRun(); drawRunner(); break;
    case "rdone": ensureAudio(); beep(880,.1); { const st = run.steps[run.idx]; if (st.log && st.hold && !st.timed && !(run.touched||{})[st.log.key]) run.log[st.log.key].reps = Math.floor((Date.now()-run.stepStart)/1000); enterStep(run.idx+1, true); } break;
    case "rnext": enterStep(run.idx+1, true); break;
    case "rprev": if (run.idx>0) enterStep(run.idx-1, false); break;
    case "radd": { const st = run.steps[run.idx]; if (run.paused){ run.remain = (run.remain ?? st.secs) + 15; } else { run.endAt += 15000; } st.secs += 15; saveRun(); updateClock(); break; }
    case "rexit": { const box = $("#rconfirm"); box.innerHTML = `<div class="banner warn"><div class="stack" style="gap:8px;width:100%"><span>Leave this workout?</span><div class="row wrap"><button class="btn sm" data-act="rtosummary">Finish early and log</button><button class="btn sm danger" data-act="rquit">Quit without saving</button><button class="btn sm ghost" data-act="rstay">Keep going</button></div></div></div>`; break; }
    case "rstay": $("#rconfirm").innerHTML = ""; break;
    case "rquit": exitRun(); break;
    case "rtosummary": finishRun(); break;
    case "savesession": saveSession(); break;
    case "backup": await doBackup(); if (overlay.innerHTML && !overlay.querySelector("#restorebox")) closeOverlay(); break;
    case "dorestore": await doRestore(t.dataset.how||"merge"); break;
    case "cancelrestore": pendingRestore = null; if ($("#restorebox")) $("#restorebox").innerHTML = ""; break;
    case "askdiscard": $("#discardbox").innerHTML = `<button class="btn danger f1" data-act="rquit">Discard</button><button class="btn ghost f1" data-act="keepsum">Keep</button>`; break;
    case "keepsum": $("#discardbox").innerHTML = `<button class="btn ghost block" data-act="askdiscard">Discard session</button>`; break;
    default: if (await phaseAClick(a, t, e)) break; if (await phaseBClick(a, t)) break; if (await seasonClick(a, t)) break; if (await raceClick(a, t)) break; if (await rtrClick(a, t)) break; if (typeof phaseCClick==="function" && await phaseCClick(a, t)) break; for (const f of TEAM.clicks){ if (await f(a, t)) break; } break;
  }
});

