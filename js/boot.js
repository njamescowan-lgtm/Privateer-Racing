"use strict";
/* ============ Boot ============ */
/* ----- Skills Session picker: where, how long, then drills for the current skill focus ----- */
const SKP_PLACES = [["dry","Dryland"],["pump","Pump Track"],["jumps","Jumps"],["trail","Trail Section"],["park","Bike Park"]];
const SKP_SURF = [["lot","Parking Lot"],["grass","Grass Field"]];
const SKP_GEAR = [["cones","Cones"],["balls","Tennis Balls"],["kid","Helper"]];
const SKP_MINS = [10,20,45];
const SKP_SKILL = {vision:"Vision", braking:"Braking", cornering:"Cornering", position:"Body Position", jumps:"Jumps", drops:"Drops", lines:"Line Choice", commit:"Commitment", fitness:"Fitness"};
const SD = (k, at, name, sk, detail, target, x) => Object.assign({k, at, name, sk, detail, target}, x||{});
const SKP_DRILLS = [
  SD("eyesup","dry","Eyes-Up Slalom",["vision","cornering"],"5 or 6 cones about 4 paces apart. Eyes two cones ahead, never on the cone you're passing","6 runs",{need:["cones"]}),
  SD("brakebox","dry","Brake Box",["braking"],"Ride in hard and stop inside a 2 m cone box. Mostly front brake, heels down, eyes up","10 stops",{need:["cones"]}),
  SD("fig8","dry","Figure-8 Lean",["cornering","vision"],"Two cones 6 to 8 paces apart. Lean the bike, body upright, outside foot down, eyes on the exit","3 × 1 min",{need:["cones"]}),
  SD("ballgrab","dry","Ball Grab",["position"],"Tennis ball on top of a cone. Grab it while rolling, hips low, bike steady","10 each side",{need:["cones","balls"]}),
  SD("tstand","dry","Track Stand Timer",["position"],"Front wheel turned, pedals level, small pedal pushes to hold it. Beat your best time","5 tries"),
  SD("wlift","dry","Wheel Lifts",["jumps","drops"],"Hips back to lift the front, then small bunny hops over a line or a cone on its side","10 of each"),
  SD("follow","dry","Follow The Leader",["vision","position"],"Trail your helper at walking pace. Eyes on them, never on your front wheel","5 min",{need:["kid"],kid:1}),
  SD("redlight","dry","Red Light Green Light",["braking"],"Your helper calls the stops. Stop square and fast, mostly front brake, heels down","10 stops",{need:["kid"],kid:1}),
  SD("spotball","dry","Spot The Ball",["vision"],"Your helper hides tennis balls around the spot. Call each one out before you reach it","3 rounds",{need:["kid","balls"],kid:1}),
  SD("callit","dry","Call It",["vision"],"Your helper stands at the far end holding up fingers. Shout the number while you ride toward them","10 calls",{need:["kid"],kid:1}),
  SD("slowest","dry","Slowest Wins",["position"],"Race your helper to a line. Last one across wins, a foot down loses","5 races",{need:["kid"],kid:1}),
  SD("coneloop","dry","Cone Loop Race",["cornering","vision"],"Same 4-cone loop, you ride it the other way. Lean the bike, eyes on the next cone","5 laps",{need:["kid","cones"],kid:1}),
  SD("nopedal","pump","No-Pedal Laps",["position"],"Push down on the backsides, light on the faces. Count how far you get, then beat it","5 laps"),
  SD("armsleg","pump","Arms Only, Legs Only",["position"],"One lap pumping with arms only, one with legs only, then put them together","3 rounds"),
  SD("tworoll","pump","Two Rollers Ahead",["vision"],"Eyes always on the next-but-one roller, never the one under you","5 laps"),
  SD("manroll","pump","Manual A Roller",["jumps","drops"],"Manual over one roller, then link two","10 tries"),
  SD("bermexit","pump","Berm Exit Push",["cornering"],"Heavy into the berm, push hard on the exit so it makes speed","10 berms"),
  SD("rollline","jumps","Roll The Line",["position","jumps"],"Ride every feature without leaving the ground and soak it up","5 runs"),
  SD("eyesland","jumps","Eyes To Landing",["vision","jumps"],"Eyes on the landing before the lip, then past it as you land","6 jumps"),
  SD("popmatch","jumps","Pop And Match",["jumps"],"Small pop, land both wheels together. 3 clean before you go bigger","3 clean per size"),
  SD("staylow","jumps","Stay Low",["jumps"],"Jump as low and fast as you can. Absorb the lip, push into the landing","6 jumps"),
  SD("repeats","trail","Section Repeats",["lines"],"One 30 to 60 s section with 3 or more turns. Change one thing each run","5 runs"),
  SD("sayit","trail","Say It Out Loud",["vision","lines"],"Call each feature out loud before you reach it","5 runs"),
  SD("brakemark","trail","Brake Markers",["braking"],"Pick a spot and finish braking there, before the turn. Roll through it","6 runs"),
  SD("walkride","trail","Walk It, Ride It",["lines","commit"],"Walk it like a course walk and pick your lines, then ride them","Walk, then 3 runs"),
  SD("exitfirst","trail","Exit First",["cornering","vision"],"Eyes on the corner's exit before you start into it","10 corners"),
  SD("topsec","park","Top Section Repeats",["vision","commit"],"Steepest, most technical top section you can find. Eyes up, ride it at 70%, then faster","4 runs"),
  SD("follower","park","Follow A Faster Rider",["vision","lines"],"Stay 5 bike lengths back and look past them, not at their wheel","3 laps"),
  SD("nobrake","park","No Brakes In Corners",["braking","cornering"],"Do all your braking before each corner, none in it","2 laps"),
  SD("racesim","park","Race Sim Lap",["fitness","commit"],"One timed lap at race pace, top to bottom","1 to 2 laps")];
function skillFocusKey(){
  const recent = t => t && (Date.now()-t) < 42*86400000;
  const rd = (Store.rdebriefs||[]).filter(d => (d.work||[]).length).sort((a,b)=>(a.at||0)-(b.at||0)).pop();
  const va = Store.settings.visionAt || 0;
  if (rd && recent(rd.at) && rd.at > va && SKP_SKILL[rd.work[0]]) return rd.work[0];
  return "vision";
}
function skpPool(st){
  return SKP_DRILLS.filter(d => d.at===st.at && (st.at!=="dry" || (d.need||[]).every(g => st.gear.has(g))));
}
function skpPick(st){
  const pool = skpPool(st), n = st.mins>=45 ? 3 : st.mins>=20 ? 2 : 1;
  const score = d => (d.sk.includes(st.focus) ? 4 : 0) + (st.gear.has("kid") && d.kid ? 2 : 0) + Math.random()*1.5;
  const sorted = pool.map(d => [score(d), d]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
  const out = sorted.slice(0, n);
  return out;
}
function openSkillsPicker(){
  const last = Store.settings.skPick || {};
  const st = {at:null, surf:last.surf||null, gear:new Set(last.gear||["cones"]), mins:null, focus:skillFocusKey(), drills:null};
  const chips = (attr, list, on) => `<div class="daychips">${list.map(([k,t])=>`<button type="button" data-${attr}="${k}" aria-pressed="${on(k)}">${esc(t)}</button>`).join("")}</div>`;
  const draw = () => {
    const ready = st.at && st.mins && (st.at!=="dry" || st.surf);
    if (ready && !st.drills) st.drills = skpPick(st);
    const pool = st.drills ? skpPool(st) : [];
    openSheet(`<div class="sheethead" data-plate="skills"><div><span class="label">Focus · ${esc(SKP_SKILL[st.focus]||"Vision")}</span><h2 class="t30">Skills Session</h2></div>${closeBtn}</div>
      <div class="field"><label>Where Are You?</label>${chips("skat", SKP_PLACES, k=>k===st.at)}</div>
      ${st.at==="dry" ? `<div class="field"><label>Surface</label>${chips("sksurf", SKP_SURF, k=>k===st.surf)}</div><div class="field"><label>With</label>${chips("skgear", SKP_GEAR, k=>st.gear.has(k))}</div>` : ""}
      ${["trail","park","jumps"].includes(st.at) ? `<button class="btn ghost block" type="button" data-act="lineplan">Line plan</button>` : ""}
      ${st.at ? `<div class="field"><label>How Long?</label>${chips("skmin", SKP_MINS.map(m=>[m, m+" min"]), k=>Number(k)===st.mins)}</div>` : ""}
      ${st.drills ? (st.drills.length ? `<div class="card">${st.drills.map((d,i)=>`<div class="station"><span class="n">${i+1}</span><div><span class="label">${esc(drillPillars(d).map(k=>PILLAR_NAME[k]).join(" · "))}</span><h4>${esc(d.name)}</h4><p>${esc(d.detail)}</p>${d.cue?`<div class="small" style="margin-bottom:4px"><b>“${esc(d.cue)}”</b></div>`:""}<span class="tgt">${esc(d.target)}</span>${pool.length>st.drills.length?`<div><button type="button" class="linkbtn small" data-skshuf="${i}">Shuffle</button></div>`:""}</div></div>`).join("")}</div>
        <button class="btn primary block" type="button" id="sk-done">Done</button>` : `<p class="muted">Nothing fits.</p>`) : ""}`);
    const on = (attr, fn) => overlay.querySelectorAll(`[data-${attr}]`).forEach(b => b.addEventListener("click", () => { fn(b.getAttribute(`data-${attr}`)); draw(); }));
    on("skat", k => { if (st.at!==k){ st.at = k; st.drills = null; } });
    on("sksurf", k => { st.surf = k; st.drills = null; });
    on("skgear", k => { st.gear.has(k) ? st.gear.delete(k) : st.gear.add(k); st.drills = null; });
    on("skmin", k => { st.mins = Number(k); st.drills = null; });
    on("skshuf", i => { const used = new Set(st.drills.map(d=>d.k)); const alt = skpPool(st).filter(d => !used.has(d.k)); if (!alt.length) return; const pref = alt.filter(d => d.sk.includes(st.focus)); const pickFrom = pref.length && st.drills[i].sk.includes(st.focus) ? pref : alt; st.drills[i] = pickFrom[Math.floor(Math.random()*pickFrom.length)]; });
    const done = $("#sk-done"); if (done) done.addEventListener("click", async () => {
      const date = todayKey(), place = (SKP_PLACES.find(p=>p[0]===st.at)||[])[1] + (st.at==="dry" ? ` · ${(SKP_SURF.find(s=>s[0]===st.surf)||[])[1]}` : "");
      const doc = {w:"S", act:null, date, wk:Math.max(0, Math.floor(dayIdx(parseYmd(date))/7) + (Store.settings.offset||0)), quick:true, entries:[], dur:st.mins*60, rpe:null,
        place, spot:st.at, drills:st.drills.map(d=>d.k), notes:st.drills.map(d=>d.name).join(" · "), bike:null, laps:null, cond:null, rnotes:[], savedAt:Date.now()};
      try { const sid = await Store.put("sessions", doc); await Store.setSettings({skPick:{surf:st.surf, gear:[...st.gear]}}); toast("Skills session logged"); openRideDebrief(sid); }
      catch(err){ toast("Couldn't save. Try again."); }
    });
  };
  draw();
}
{ const _op2 = openPreview; openPreview = L => { _op2(L); if (L==="S"){ const g = overlay.querySelector('[data-act="start"][data-w="S"]') || overlay.querySelector('[data-act="quicklog"][data-w="S"]'); if (g) g.insertAdjacentHTML("beforebegin", `<button class="btn primary block" data-act="skpick">Pick drills for my spot</button>`); if (overlay.querySelector('[data-act="start"][data-w="S"]')) overlay.querySelector('[data-act="start"][data-w="S"]').classList.remove("primary"); } }; }
TEAM.clicks.push(async (a) => { if (a==="skpick"){ openSkillsPicker(); return true; } return false; });
/* ----- Setup Testing: one variable, three settings, same section each lap ----- */
COLLS.push("setuptests");
COLLS.forEach(cn => { if (!Store[cn]) Store[cn] = []; });
const SUT_VARS = [
  ["forkLSR","Fork LSR",2,"clicks"],["forkHSR","Fork HSR",2,"clicks"],["shockReb","Shock Rebound",2,"clicks"],
  ["forkLSC","Fork Compression",2,"clicks"],["shockLSC","Shock Compression",2,"clicks"],
  ["forkPsi","Fork Pressure",5,"psi"],["shockPsi","Shock Pressure",10,"psi"],
  ["tyreF","Front Tire",2,"psi"],["tyreR","Rear Tire",2,"psi"]];
const SUT_RATE = [["grip","Grip"],["support","Support"],["comfort","Comfort"]];
function openSetupTest(bid){
  const bikes = liveBikes();
  if (!bikes.length){ openSheet(`<div class="sheethead"><h2 class="t30">Setup Testing</h2>${closeBtn}</div><p class="muted">No bikes yet.</p>`); return; }
  const st = {bike:(bikes.find(x=>x.id===bid)||mechBike()||bikes[0]).id, k:null, base:null, rows:null};
  const bike = () => Store.bikes.find(b=>b.id===st.bike);
  const varOf = () => SUT_VARS.find(v=>v[0]===st.k);
  const fmtV = (v, d) => { const n = v - st.base; return n===0 ? `Base · ${v}` : `${n>0?"+":"−"}${Math.abs(n)} · ${v}`; };
  const build = () => { const [, , step] = varOf(); const clicks = varOf()[3]==="clicks"; st.rows = [st.base, st.base-step, st.base+step].filter(v => !clicks || v>=0).map(v => ({v, grip:null, support:null, comfort:null, time:null})); };
  const score = r => { const xs = SUT_RATE.map(([k])=>r[k]).filter(Boolean); return xs.length ? xs.reduce((a,b)=>a+b,0)/xs.length : null; };
  const winner = () => { if (!st.rows) return null; const rated = st.rows.filter(r => score(r)!=null); if (rated.length < 2) return null;
    return rated.slice().sort((a,b) => (score(b)-score(a)) || ((a.time||1e9)-(b.time||1e9)))[0]; };
  const draw = () => {
    const b = bike(), V = varOf(), w = winner();
    openSheet(`<div class="sheethead" data-plate="tire"><div><span class="label">${esc(b ? b.name : "")}</span><h2 class="t30">Setup Testing</h2></div>${closeBtn}</div>
      ${bikes.length>1 ? `<div class="field"><label>Bike</label><div class="daychips">${bikes.map(x=>`<button type="button" data-sutb="${esc(x.id)}" aria-pressed="${x.id===st.bike}">${esc(x.name)}</button>`).join("")}</div></div>` : ""}
      <div class="field"><label>Change One Thing</label><div class="daychips">${SUT_VARS.map(([k,t])=>`<button type="button" data-sutk="${k}" aria-pressed="${k===st.k}">${esc(t)}</button>`).join("")}</div></div>
      ${V && st.base==null ? `<div class="field"><label for="sut-base">Base ${esc(V[3])}</label><input id="sut-base" type="number" inputmode="decimal" step="any"></div><button class="btn primary block" type="button" id="sut-go">Set Bracket</button>` : ""}
      ${V && st.rows ? st.rows.map((r,i)=>`<section class="card stack" style="${w===r?"border-color:var(--good);box-shadow:0 0 0 2px color-mix(in srgb,var(--good) 45%,transparent)":""}"><div class="row between"><span class="label">Lap ${i+1} · ${esc(V[1])}</span><b>${esc(fmtV(r.v))} ${esc(V[3])}</b></div>
          ${SUT_RATE.map(([k,t])=>`<div class="field"><label>${t}</label><div class="scale" data-sutr="${i}:${k}" data-sk="${k}">${[1,2,3,4,5].map(n=>`<button type="button" data-v="${n}" style="--sc:${scaleCol(k,n)}" aria-pressed="${r[k]===n}">${n}</button>`).join("")}</div></div>`).join("")}
          <div class="field"><label for="sut-t${i}">Time (m:ss)</label><input id="sut-t${i}" data-sutt="${i}" type="text" inputmode="decimal" maxlength="9" placeholder="1:42.5" value="${esc(r.time?fmtTime(r.time):"")}"></div></section>`).join("")
        + (w ? `<button class="btn primary block" type="button" id="sut-save">Save ${esc(String(w.v))} ${esc(V[3])} to ${esc(b.name)}</button>` : "") : ""}`);
    overlay.querySelectorAll("[data-sutr]").forEach(g => tintScale(g, g.dataset.sk));
    overlay.querySelectorAll("[data-sutb]").forEach(x => x.addEventListener("click", () => { st.bike = x.dataset.sutb; st.k = null; st.base = null; st.rows = null; draw(); }));
    overlay.querySelectorAll("[data-sutk]").forEach(x => x.addEventListener("click", () => { if (st.k===x.dataset.sutk) return; st.k = x.dataset.sutk; const cur = Number(((bike()||{}).setup||{})[st.k]); st.base = isFinite(cur) && String(((bike()||{}).setup||{})[st.k]??"").trim()!=="" ? cur : null; st.rows = null; if (st.base!=null) build(); draw(); }));
    const go = $("#sut-go"); if (go) go.addEventListener("click", () => { const v = Number($("#sut-base").value); if (!$("#sut-base").value.trim() || !isFinite(v)){ toast("Enter the base first."); return; } st.base = v; build(); draw(); });
    overlay.querySelectorAll("[data-sutr]").forEach(g => g.addEventListener("click", e => { const bt = e.target.closest("[data-v]"); if (!bt) return; const [i,k] = g.dataset.sutr.split(":"); const r = st.rows[Number(i)], v = Number(bt.dataset.v); r[k] = r[k]===v ? null : v; const y = overlay.querySelector(".sheet").scrollTop; draw(); overlay.querySelector(".sheet").scrollTop = y; }));
    overlay.querySelectorAll("[data-sutt]").forEach(inp => inp.addEventListener("change", () => { st.rows[Number(inp.dataset.sutt)].time = parseTime(inp.value); const y = overlay.querySelector(".sheet").scrollTop; draw(); overlay.querySelector(".sheet").scrollTop = y; }));
    const sv = $("#sut-save"); if (sv) sv.addEventListener("click", async () => {
      const b = bike(), wn = winner(); if (!b || !wn) return;
      try {
        await Store.put("bikes", Object.assign({}, b, {setup: Object.assign({}, b.setup||{}, {[st.k]: wn.v})}));
        await Store.put("setuptests", {bike:b.id, k:st.k, base:st.base, rows:st.rows, pick:wn.v, date:todayKey(), savedAt:Date.now()});
        closeOverlay(); toast(`${varOf()[1]} set to ${wn.v} on ${b.name}`);
      } catch(err){ toast("Couldn't save. Try again."); }
    });
  };
  draw();
}
TEAM.clicks.push(async (a, t) => { if (a==="sutest"){ openSetupTest(t.dataset.id); return true; } return false; });
{ const _oa = openActivity; openActivity = o => { _oa(o); const ts = $("#ac-type"), box = $("#ac-ride"); if (!ts || !box) return;
    box.insertAdjacentHTML("afterbegin", `<div><button class="linkbtn small" type="button" data-act="sutest" id="ac-sut">Setup Testing</button></div>`);
    const sync = () => { const x = $("#ac-sut"); if (x) x.parentElement.hidden = !["park","shuttle"].includes(ts.value); }; ts.addEventListener("change", sync); sync(); }; }
/* ----- Coaches' framework: Looking, Braking, Body Position, Commit ----- */
const PILLAR_OF = {vision:"look", lines:"look", braking:"brake", position:"body", cornering:"body", jumps:"body", drops:"body", fitness:"body", commit:"commit"};
const PILLAR_NAME = {look:"Looking", brake:"Braking", body:"Body Position", commit:"Commit"};
const drillPillars = d => [...new Set(d.sk.map(k => PILLAR_OF[k]).filter(Boolean))].sort((a,b)=>["look","brake","body","commit"].indexOf(a)-["look","brake","body","commit"].indexOf(b));
SKP_SKILL.vision = "Looking";
const SKP_CUE = {
  eyesup:"Where am I looking? Visual landmarks", brakebox:"Straight legs for stoppies", fig8:"Return to tall & centered", ballgrab:"Push, then return to tall & centered",
  tstand:"Engage the shoulders", wlift:"Be patient, don't engage too early", follow:"Look where you want to go", redlight:"Where? How much?",
  spotball:"Eyes to the next landmark", callit:"Eyes up, wheel last", slowest:"Straight legs and upright as default", coneloop:"Eyes to the next landmark",
  nopedal:"Push to accelerate, return to tall & centered", armsleg:"Engage the shoulders", tworoll:"Eyes to the next landmark", manroll:"Be patient, don't engage too early",
  bermexit:"Push to accelerate, return to tall & centered", rollline:"Active, dynamic", eyesland:"Where am I looking? Visual landmarks", popmatch:"Be patient, don't engage too early",
  staylow:"More active, more dynamic", repeats:"Break it into sections", sayit:"Visual landmarks, one to the next", brakemark:"Where? How much?",
  walkride:"Walk it, pick landmarks, rehearse, commit", exitfirst:"Look where you want to go", topsec:"Match the Gnar-O-Meter. Commit", follower:"Look past them to your next landmark",
  nobrake:"Where? How much?", racesim:"Commit. Execute the plan"};
SKP_DRILLS.forEach(d => { d.cue = SKP_CUE[d.k] || ""; });
/* debrief: Looking, Braking, Body Position and Commit lead */
{ const lead = ["vision","braking","position","commit"]; const nm = {vision:"Looking", braking:"Braking", position:"Body Position", commit:"Commit"};
  const rest = RD_WORK.filter(x => !lead.includes(x[0])); RD_WORK.length = 0; lead.forEach(k => RD_WORK.push([k, nm[k]])); rest.forEach(x => RD_WORK.push(x)); }

/* ----- Line Plan: walk it, pick visual landmarks in order, rate it, rehearse, commit ----- */
COLLS.push("lineplans");
COLLS.forEach(cn => { if (!Store[cn]) Store[cn] = []; });
const LP_SPD = [["walk","Walk"],["jog","Jog"],["run","Run"]];
const LP_BRK = [["none","No Brakes"],["some","Some"],["hard","Hard"]];
const LP_POS = [["tall","Tall & Centered"],["low","Low & Active"]];
const lpWord = (list, k) => (list.find(x=>x[0]===k)||[])[1] || "";
const lpChain = p => (p.marks||[]).map(m=>m.t).filter(Boolean).join(" → ");
const lpRecent = () => (Store.lineplans||[]).slice().sort((a,b)=>(b.usedAt||b.savedAt||0)-(a.usedAt||a.savedAt||0));
function linePlansCard(){
  const ps = lpRecent().slice(0, 6);
  return `<section class="card stack"><div class="row between"><span class="label">Line Plans</span><button class="linkbtn small" data-act="lineplan">+ Line plan</button></div>
    ${ps.length ? ps.map(p=>`<button class="dayitem" data-act="lineplan" data-id="${esc(p.id)}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><span class="tag">${p.gnar||"–"}</span><div class="grow"><b>${esc(p.name||"Line")}</b>${p.place?` <span class="small muted">${esc(p.place)}</span>`:""}<div class="small muted">${esc(lpChain(p))}</div></div></button>`).join("") : `<div class="small muted">None yet.</div>`}</section>`;
}
TEAM.home.psych.push({o:16, fn:c => linePlansCard()});
TEAM.home.scout.push({o:25, fn:c => linePlansCard()});
function openLinePlan(id){
  const ex = id ? (Store.lineplans||[]).find(p=>p.id===id) : null;
  const st = {name: ex ? ex.name||"" : "", place: ex ? ex.place||"" : "", gnar: ex ? ex.gnar||null : null, marks: ex ? (ex.marks||[]).map(m=>Object.assign({}, m)) : [{t:""},{t:""},{t:""}], open:-1};
  const chips = (i, f, list) => `<div class="daychips">${list.map(([k,t])=>`<button type="button" data-lpm="${i}:${f}:${k}" aria-pressed="${st.marks[i][f]===k}">${esc(t)}</button>`).join("")}</div>`;
  const grab = () => { const n = $("#lp-name"); if (!n) return; st.name = n.value; st.place = $("#lp-place").value; overlay.querySelectorAll("[data-lpt]").forEach(inp => { st.marks[Number(inp.dataset.lpt)].t = inp.value; }); };
  const draw = () => {
    const y = overlay.querySelector(".sheet") ? overlay.querySelector(".sheet").scrollTop : 0;
    openSheet(`<div class="sheethead" data-plate="track"><div><span class="label">Looking · Braking · Body Position</span><h2 class="t30">Line Plan</h2></div>${closeBtn}</div>
      <div class="grid2"><div class="field"><label for="lp-name">Feature or Section</label><input id="lp-name" maxlength="60" value="${esc(st.name)}"></div>
        <div class="field"><label for="lp-place">Track</label><input id="lp-place" maxlength="60" list="lp-venues" value="${esc(st.place)}"><datalist id="lp-venues">${venues().map(v=>`<option value="${esc(v.name)}">`).join("")}</datalist></div></div>
      <div class="field"><label>Gnar-O-Meter</label><div class="daychips gnar">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button type="button" data-lpg="${n}" aria-pressed="${st.gnar===n}">${n}</button>`).join("")}</div></div>
      <div class="field"><label>Landmarks</label><div class="stack g8">${st.marks.map((m,i)=>`<div class="card stack" style="padding:10px;gap:8px"><div class="row" style="gap:8px;align-items:center"><span class="num" style="font-weight:800;min-width:18px">${i+1}</span><input data-lpt="${i}" maxlength="50" value="${esc(m.t||"")}" placeholder="${["Notch in the rock","Rut midway","Start of the exit berm","Tree down the trail"][i]||"Next landmark"}" style="flex:1;border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--surface);min-width:0"><button type="button" class="linkbtn small" data-lpx="${i}" aria-label="Remove">✕</button></div>
          ${st.open===i ? `<div class="stack g6">${chips(i,"spd",LP_SPD)}${chips(i,"brk",LP_BRK)}${chips(i,"pos",LP_POS)}</div>` : `<button type="button" class="linkbtn small self-start" data-lpo="${i}">${[lpWord(LP_SPD,m.spd),lpWord(LP_BRK,m.brk),lpWord(LP_POS,m.pos)].filter(Boolean).join(" · ") || "Speed, braking, body"}</button>`}</div>`).join("")}</div>
        <button type="button" class="btn sm ghost" data-lpadd="1" style="margin-top:8px">+ Landmark</button></div>
      <button class="btn primary block" type="button" id="lp-save">Save</button>
      ${ex ? `<button class="btn ghost block" type="button" id="lp-go">Rehearse and commit · drop-in reset</button><button class="linkbtn small" type="button" id="lp-del">Delete this plan</button>` : ""}`);
    overlay.querySelector(".sheet").scrollTop = y;
    const on = (sel, fn) => overlay.querySelectorAll(sel).forEach(b => b.addEventListener("click", () => { grab(); fn(b); draw(); }));
    on("[data-lpg]", b => { const n = Number(b.dataset.lpg); st.gnar = st.gnar===n ? null : n; });
    on("[data-lpx]", b => { st.marks.splice(Number(b.dataset.lpx), 1); if (!st.marks.length) st.marks.push({t:""}); st.open = -1; });
    on("[data-lpo]", b => { st.open = Number(b.dataset.lpo); });
    on("[data-lpm]", b => { const [i,f,k] = b.dataset.lpm.split(":"); const m = st.marks[Number(i)]; m[f] = m[f]===k ? null : k; });
    on("[data-lpadd]", () => { st.marks.push({t:""}); });
    $("#lp-save").addEventListener("click", async () => { grab(); const marks = st.marks.filter(m => (m.t||"").trim()).map(m => ({t:m.t.trim(), spd:m.spd||null, brk:m.brk||null, pos:m.pos||null}));
      if (!marks.length){ toast("Add a landmark first."); return; }
      const doc = Object.assign({}, ex||{}, {name:st.name.trim()||"Line", place:st.place.trim()||null, gnar:st.gnar, marks, savedAt: ex ? ex.savedAt : Date.now(), editedAt:Date.now()});
      try { const nid = await Store.put("lineplans", doc); toast("Line plan saved"); openLinePlan(ex ? ex.id : nid); } catch(err){ toast("Couldn't save. Try again."); } });
    const go = $("#lp-go"); if (go) go.addEventListener("click", () => openReset({plan: ex.id}));
    const del = $("#lp-del"); if (del) del.addEventListener("click", async () => { await Store.del("lineplans", ex.id); closeOverlay(); render(); });
  };
  draw();
}
/* drop-in reset with a plan: breathe, eyes landmark to landmark, match the gnar, commit */
function planSteps(p){
  const S = [];
  for (let i=1;i<=2;i++){ S.push({t:"Breathe in", d:`Slow breath ${i} of 2, through the nose`, secs:4, buzz:60}); S.push({t:"Long breath out", d:"Let the shoulders drop", secs:5, buzz:[30,40,30]}); }
  S.push({t:"Eyes", d:lpChain(p), secs:6, buzz:120});
  (p.marks||[]).forEach((m,i) => S.push({t:m.t, d:[`Landmark ${i+1} of ${p.marks.length}`, lpWord(LP_SPD,m.spd), lpWord(LP_BRK,m.brk), lpWord(LP_POS,m.pos)].filter(Boolean).join(" · "), secs:5, buzz:[60,40,60]}));
  if (p.gnar) S.push({t:`It's a ${p.gnar}`, d:`Ride at a ${p.gnar}. Active, engaged, committed.`, secs:5, buzz:[80,60,80], big:1});
  S.push({t:"Shake out", d:"Shake your arms, bounce your legs, loosen your grip.", secs:6, buzz:120});
  S.push({t:"Commit", d:"Execute the plan.", secs:4, buzz:[100,50,100], big:1});
  return S;
}
{ const _or = openReset; openReset = o => {
    o = o || {};
    const p = o.plan ? (Store.lineplans||[]).find(x=>x.id===o.plan) : null;
    _or(o);
    if (p){
      const steps = planSteps(p), total = steps.reduce((a,s)=>a+s.secs,0);
      resetRun = {steps, total, i:-1, t:null, cue:"Commit. Execute the plan", plan:p.id};
      $("#rs-t").textContent = `${total} seconds`; $("#rs-d").textContent = `${p.name}: ${lpChain(p)}`;
      const lb = overlay.querySelector(".sheethead .label"); if (lb) lb.textContent = `Line Plan · ${p.name}`;
      Store.put("lineplans", Object.assign({}, p, {usedAt:Date.now()})).catch(()=>{});
    } else {
      const ps = lpRecent().slice(0, 4);
      if (ps.length) $("#rs-go").insertAdjacentHTML("afterend", `<div class="field"><label>Line Plan</label><div class="daychips">${ps.map(x=>`<button type="button" data-act="resetplan" data-plan="${esc(x.id)}">${esc(x.name)}</button>`).join("")}<button type="button" data-act="lineplan">+ New</button></div></div>`);
    }
  }; }
{ const _rg = resetGo; resetGo = () => { _rg(); const R = resetRun; if (!R || !R.plan) return;
    const iv = setInterval(() => { if (!$("#rs-box") || !resetRun || resetRun!==R){ clearInterval(iv); return; } if ($("#rs-t").textContent==="Go"){ $("#rs-t").textContent = "Commit"; $("#rs-d").textContent = "Execute the plan."; clearInterval(iv); } }, 150); }; }
TEAM.clicks.push(async (a, t) => {
  if (a==="lineplan"){ openLinePlan(t.dataset.id); return true; }
  if (a==="resetplan"){ openReset({plan:t.dataset.plan}); return true; }
  return false;
});

/* ============ POV Study: vision training on helmet-cam footage, tied to a track's Line Plans ============ */
MIND_TYPES.push({k:"pov", t:"POV Study", min:10});
const POV_MODES = [["hunt","Landmark Hunt"],["call","Call It"],["freeze","Freeze-Frame"],["replay","Eyes-Closed Replay"]];
const povPlans = key => (Store.lineplans||[]).filter(p => venueKey(p.place)===key).sort((a,b)=>(a.order??a.savedAt??0)-(b.order??b.savedAt??0));
const povMarks = key => povPlans(key).flatMap(p => (p.marks||[]).map(m => ({sec:p.name, t:m.t})));
const pvClock = s => `${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,"0")}`;
let povRun = null;
function openPOV(key, mode){
  const vs = venues();
  key = key || (povRun && povRun.key) || (headlineRace() ? venueKey(headlineRace().venue||headlineRace().name) : (vs[0]||{}).key) || "";
  if (!povRun || povRun.key!==key) povRun = {key, start:Date.now(), marks:{}, frz:{}, t0:null, el:null};
  povRun.mode = mode || povRun.mode || "hunt";
  const v = vs.find(x=>x.key===key), doc = trackDoc(key) || {}, name = v ? v.name : (doc.name || key);
  const plans = povPlans(key), marks = povMarks(key), R = povRun;
  const tick = (id, on) => `<span class="row" style="gap:6px;flex:none"><button type="button" class="btn sm ${on===true?"primary":"ghost"}" data-pvk="${id}:1" aria-label="Called it">✓</button><button type="button" class="btn sm ${on===false?"primary":"ghost"}" data-pvk="${id}:0" aria-label="Missed it">✗</button></span>`;
  let body = "";
  if (!key) body = `<div class="small muted">No tracks yet.</div>`;
  else if (R.mode==="hunt") body = `<section class="card stack">${plans.length ? plans.map(p => `<button class="dayitem" data-act="lineplan" data-id="${esc(p.id)}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><span class="tag">${p.gnar||"–"}</span><div class="grow"><b>${esc(p.name||"Section")}</b><div class="small muted">${esc(lpChain(p))}</div></div></button>`).join("") : ""}
      <button class="btn ghost block" type="button" data-act="povsec">+ Section</button></section>`;
  else if (!marks.length) body = `<div class="small muted">No landmarks for this track yet.</div><button class="btn ghost block" type="button" data-pvm="hunt">Landmark Hunt</button>`;
  else if (R.mode==="call"){ const hit = Object.values(R.marks).filter(x=>x===true).length, done = Object.keys(R.marks).length;
    body = `<section class="card stack"><div class="row between"><span class="label">Called</span><b class="num">${hit} / ${marks.length}</b></div>${marks.map((m,i)=>`<div class="row between" style="gap:8px;border-top:1px solid var(--line);padding-top:8px"><div class="mw0"><b>${esc(m.t)}</b><div class="small muted">${esc(m.sec)}</div></div>${tick("m"+i, R.marks["m"+i])}</div>`).join("")}</section>${doc.povCall?`<div class="small muted">Last: ${esc(doc.povCall)}</div>`:""}`; }
  else if (R.mode==="freeze"){ const hard = plans.slice().sort((a,b)=>(b.gnar||0)-(a.gnar||0));
    body = `<section class="card stack">${hard.map((p,i)=>`<div class="stack" style="gap:6px;border-top:1px solid var(--line);padding-top:8px"><div class="row between g8"><div class="mw0"><b>${esc(p.name||"Section")}</b>${p.gnar?` <span class="small muted">· ${p.gnar}</span>`:""}</div>${tick("f"+i, R.frz["f"+i])}</div>${R.frz["r"+i] ? `<div class="small">${esc(lpChain(p))}</div>` : `<button type="button" class="linkbtn small self-start" data-pvr="${i}">Check</button>`}</div>`).join("")}</section>`; }
  else if (R.mode==="replay"){ const el = R.el, len = doc.povLen || null;
    body = `<div class="card stack" style="text-align:center;align-items:center;gap:8px;padding:24px 16px"><div id="pv-clock" class="num" style="font-size:44px;font-weight:800">${R.t0 ? "0:00" : el!=null ? pvClock(el) : "0:00"}</div>
      ${el!=null && len ? `<div class="small"><b>${el>len?"+":"−"}${pvClock(Math.abs(el-len))}</b> vs the video (${pvClock(len)})</div>` : ""}
      <button class="btn primary block" type="button" data-act="povclock">${R.t0 ? "Stop" : el!=null ? "Again" : "Start"}</button></div>
      <div class="field"><label for="pv-len">Video Length</label><input id="pv-len" inputmode="numeric" placeholder="m:ss" value="${len?pvClock(len):""}"></div>`; }
  openSheet(`<div class="sheethead" data-plate="mind"><div class="mw0"><span class="label">Mind · Vision</span><h2 class="t30">POV Study</h2></div>${closeBtn}</div>
    <div class="field"><label for="pv-track">Track</label><input id="pv-track" list="pv-venues" maxlength="60" value="${esc(name)}"><datalist id="pv-venues">${vs.map(x=>`<option value="${esc(x.name)}">`).join("")}</datalist></div>
    ${key ? `<div class="field"><label for="pv-url">Video</label><div class="row g8"><input id="pv-url" type="url" inputmode="url" maxlength="300" value="${esc(doc.pov||"")}" placeholder="https://" style="flex:1;min-width:0">${doc.pov?`<a class="btn sm" href="${esc(doc.pov)}" target="_blank" rel="noopener">Open</a>`:""}</div></div>` : ""}
    <div class="daychips">${POV_MODES.map(([k,t])=>`<button type="button" data-pvm="${k}" aria-pressed="${R.mode===k}">${esc(t)}</button>`).join("")}</div>
    ${body}
    ${key ? `<button class="btn primary block" type="button" data-act="povdone">Log Session</button>` : ""}`);
  const tr = $("#pv-track"); tr.addEventListener("change", () => { const k = venueKey(tr.value); if (k) openPOV(k); });
  const url = $("#pv-url"); if (url) url.addEventListener("change", async () => { const u = url.value.trim(); if (u && !/^https?:\/\//i.test(u)){ toast("Use a full https:// link."); return; } await trackSave(key, {name, pov:u||null}); openPOV(key); });
  const ln = $("#pv-len"); if (ln) ln.addEventListener("change", async () => { const s = parseTime(ln.value); await trackSave(key, {name, povLen: s||null}); openPOV(key); });
  overlay.querySelectorAll("[data-pvm]").forEach(b => b.addEventListener("click", () => openPOV(key, b.dataset.pvm)));
  overlay.querySelectorAll("[data-pvk]").forEach(b => b.addEventListener("click", () => { const [id, v] = b.dataset.pvk.split(":"); const box = id[0]==="m" ? R.marks : R.frz; const val = v==="1"; box[id] = box[id]===val ? undefined : val; if (box[id]===undefined) delete box[id]; openPOV(key); }));
  overlay.querySelectorAll("[data-pvr]").forEach(b => b.addEventListener("click", () => { R.frz["r"+b.dataset.pvr] = true; openPOV(key); }));
  if (R.t0){ const iv = setInterval(() => { const c = $("#pv-clock"); if (!c || !povRun || !povRun.t0){ clearInterval(iv); return; } c.textContent = pvClock((Date.now()-povRun.t0)/1000); }, 250); }
}
TEAM.clicks.push(async (a, t) => {
  if (a==="pov"){ povRun = null; openPOV(t.dataset.k||null); return true; }
  if (a==="povsec"){ const key = povRun && povRun.key; const v = venues().find(x=>x.key===key); openLinePlan(); const pl = $("#lp-place"); if (pl) pl.value = v ? v.name : ((trackDoc(key)||{}).name || key); return true; }
  if (a==="povclock"){ const R = povRun; if (!R) return true; if (R.t0){ R.el = (Date.now()-R.t0)/1000; R.t0 = null; } else { R.t0 = Date.now(); R.el = null; } openPOV(R.key); return true; }
  if (a==="povdone"){ const R = povRun; if (!R) return true; const key = R.key, doc = trackDoc(key) || {}, name = (venues().find(x=>x.key===key)||{}).name || doc.name || key;
    const n = povMarks(key).length, hit = Object.values(R.marks).filter(x=>x===true).length, fz = Object.entries(R.frz).filter(([k,v])=>k[0]==="f" && v===true).length, fzn = Object.keys(R.frz).filter(k=>k[0]==="f").length;
    const parts = [name, POV_MODES.find(m=>m[0]===R.mode)[1]]; if (Object.keys(R.marks).length) parts.push(`called ${hit} of ${n}`); if (fzn) parts.push(`freeze ${fz} of ${fzn}`); if (R.el!=null) parts.push(`replay ${pvClock(R.el)}${doc.povLen?` vs ${pvClock(doc.povLen)}`:""}`);
    if (Object.keys(R.marks).length) await trackSave(key, {name, povCall:`${hit} of ${n} · ${fmtD(new Date())}`});
    const min = Math.max(5, Math.round((Date.now()-R.start)/60000)); povRun = null; closeOverlay(); await mindLog("pov", min, parts.join(" · "), true); return true; }
  return false;
});
TEAM.home.psych.push({o:17, fn:c => `<section class="card row between g12"><div class="grow0"><span class="label">Vision</span><div class="fw7">POV Study</div></div><button class="btn sm primary" data-act="pov">Start</button></section>`});
{ const _rmp2 = raceMindPre; raceMindPre = r => _rmp2(r) + `<button class="btn ghost block" data-act="pov" data-k="${esc(venueKey(r.venue||r.name))}">POV Study · ${esc(r.venue||r.name)}</button>`; }
{ const _osp = openSkillsPicker; let mo = null; openSkillsPicker = () => { _osp(); const add = () => { const at = overlay.querySelector('[data-skat="dry"][aria-pressed="true"]'); if (at && !$("#sk-pov")) at.closest(".field").insertAdjacentHTML("afterend", `<button class="btn ghost block" type="button" id="sk-pov" data-act="pov">POV Study</button>`); };
    add(); if (mo) mo.disconnect(); mo = new MutationObserver(add); mo.observe(overlay, {childList:true, subtree:true}); }; }

/* ============ Daily-use batch ============ */
/* ----- Daily Check-In saves as you tap; after 5 pm today's sheet opens at Evening ----- */
let dqQueue = Promise.resolve(), dqSaved = false;
const dqOpen = () => overlay.querySelector('.dqsheet [data-act="savedaily"]') || overlay.querySelector('[data-act="savedaily"]');
function dqAutosave(){
  const btn = dqOpen(); if (!btn) return dqQueue; const ds = btn.dataset.d || todayKey();
  const snap = {}; ["dq-note", "dq-wt", "dq-g"].forEach(id => { const e = $("#"+id); if (e) snap[id] = e.value; });
  dqQueue = dqQueue.then(async () => { dqSnap = snap; dqQuiet = true; try { await saveDaily(ds); dqSaved = true; } finally { dqSnap = null; dqQuiet = false; } });
  return dqQueue;
}
{ const _odq = openDaily; openDaily = (ds, preset) => { _odq(ds, preset); ds = ds || todayKey(); dqSaved = false;
    const btn = overlay.querySelector('[data-act="savedaily"]'); if (btn) btn.hidden = true;
    if (ds===todayKey() && new Date().getHours() >= 17 && !preset){ const e = $("#dq-eve"); if (e) setTimeout(() => e.scrollIntoView({block:"start"}), 0); } }; }
{ let tmr = null;
  const inDq = el => !!(el && el.closest && (el.closest("#overlay") || el.closest("#tpop")) && dqOpen());
  document.addEventListener("click", e => { if (!inDq(e.target)) return; const a = e.target.closest("[data-act]"); const act = a && a.dataset.act;
    if (act==="close" || act==="daily" || act==="dniggle"){ if (dqSaved && act==="close") setTimeout(dqStreakToast, 0); return; }
    if (e.target.closest("[data-v],[data-sbt],[data-dqt],#tpop button")) setTimeout(dqAutosave, 0); });
  document.addEventListener("change", e => { if (inDq(e.target) && e.target.matches("input,textarea")) dqAutosave(); });
  document.addEventListener("input", e => { if (!inDq(e.target) || !e.target.matches("input,textarea")) return; clearTimeout(tmr); tmr = setTimeout(dqAutosave, 800); });
}
/* ----- Open on Today after an hour away ----- */
const AWAY_MS = 3600*1000;
function backFromAway(){ const seen = Number(lsGet("dh-seen", 0)) || 0;
  if (seen && Date.now()-seen > AWAY_MS && !run && !overlay.innerHTML && tab!=="today"){ tab = "today"; lsSet("dh-tab", tab); return true; } return false; }
backFromAway();
const markSeen = () => lsSet("dh-seen", Date.now());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState==="hidden"){ markSeen(); return; }
  if (backFromAway()){ render(); window.scrollTo(0,0); }
  markSeen(); });
window.addEventListener("pagehide", markSeen);
/* ----- Home-screen shortcuts (long-press the app icon): ?go=checkin | water | commute | log ----- */
function fireAct(act, data){ const b = document.createElement("button"); b.hidden = true; b.dataset.act = act; Object.assign(b.dataset, data||{}); document.body.append(b); b.click(); b.remove(); }
function runShortcut(){
  let go = null; try { go = new URLSearchParams(location.search).get("go"); } catch(e){}
  if (!go) return; try { history.replaceState(null, "", location.pathname); } catch(e){}
  if (run) return;
  if (go==="checkin") openDaily();
  else if (go==="water"){ tab = "life"; lsSet("dh-tab", tab); render(); fireAct("water", {d:"250"}); }
  else if (go==="commute"){ tab = "today"; lsSet("dh-tab", tab); render(); fireAct(lastCommute() ? "comsame" : "comlog"); }
  else if (go==="log") openActivity({});
}
/* ----- Crew lives on the Race tab (five tabs) ----- */
function crewListHtml(c){
  const chev = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
  return `<div class="crewlist">${ROLES.map(r => { const s = roleStatus(r.k, c); return `<button class="rolecard rolerow" data-act="role" data-k="${r.k}"><span class="ico">${roleIco(r.k)}</span><span class="grow"><b>${esc(r.name)}</b> <span class="muted">· ${esc(s.t||r.sub)}</span></span>${chev}</button>`; }).join("")}</div>`;
}
{ const _rr = renderRace; renderRace = () => { _rr(); view.insertAdjacentHTML("beforeend", `<section class="stack g8"><span class="label">Crew</span>${crewListHtml(current())}</section>`); }; }
{ const _rt = renderTeam; renderTeam = c => { if (teamRole && ROLES.some(r=>r.k===teamRole)) return _rt(c); tab = "race"; lsSet("dh-tab", tab); renderRace(); }; }
{ const _rnd = render; render = () => { _rnd(); if (tab==="team"){ const rb = $("#tab-race"); if (rb) rb.setAttribute("aria-selected", "true"); } }; }

render();
Store.init().then(() => runShortcut());
// resume an interrupted session
const saved = lsGet("dh-run", null);
if (saved && saved.steps && (Date.now()-saved.startedAt) < 6*3600*1000){
  run = saved;
  if (run.summary) drawSummary();
  else { const st = run.steps[run.idx]; if (st && st.secs!=null){ if (!run.paused && run.endAt){ run.remain = Math.max(1,(run.endAt-Date.now())/1000); } run.paused = true; run.endAt = null; } drawRunner(); startTick(); }
} else if (saved) lsDel("dh-run");
if (window.PR_TEST) window.PR_EVAL = src => eval(src); // tests only: reach the app's own scope
