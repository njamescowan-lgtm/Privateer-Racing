"use strict";
/* ============ Weekly recap and check-in ============ */
function recapData(wk){
  const ss = Store.sessions.filter(s=>s.wk===wk);
  const p = planAt(wk);
  const strength = ss.filter(isStrength);
  const target = lettersOf(p).length;
  const skills = ss.filter(s=>s.w==="S").length;
  const iv = ss.filter(s=>s.w==="I").length;
  const rides = ss.filter(s=>s.w==="X" && RIDE_TYPES.includes(s.act));
  const other = ss.filter(s=>s.w==="X" && !RIDE_TYPES.includes(s.act) && s.act!=="commute");
  const isCom = s => s.w==="X" && s.act==="commute"; // commutes are base miles, not training time; they still count in load
  const coms = ss.filter(isCom);
  const mins = Math.round(ss.filter(s=>!isCom(s)).reduce((a,s)=>a+(s.dur||0),0)/60);
  const comMins = Math.round(coms.reduce((a,s)=>a+(s.dur||0),0)/60);
  const rideMins = Math.round(rides.concat(ss.filter(s=>s.w==="S")).reduce((a,s)=>a+(s.dur||0),0)/60);
  const hurt = ss.some(s=>s.feel==="pain");
  const hard = ss.filter(s=>s.feel==="hard").length;
  const wkCk = Store.checkins.find(x=>x.wk===wk); const ck = weekFromDaily(wk) || (wkCk && wkCk.sleep ? wkCk : null); const notes = wkCk ? wkCk.notes||"" : "";
  const start = addDays(START, (wk-(Store.settings.offset||0))*7);
  const bms = Store.benchmarks.filter(b=>b.wk===wk);
  const load = ss.reduce((a,s)=>a+sessLoad(s),0);
  return {wk, p, strength:strength.length, target, skills, iv, rides:rides.length, other:other.length, mins, com:coms.length, comMins, rideMins, hurt, hard, ck, notes, start, bms, load};
}
const hmText = m => m>=60 ? `${Math.floor(m/60)}h${pad(m%60)}` : m+"m";
const commuteRow = r => r.com ? `<div class="row between small"><b>Commute</b><span class="muted">${hmText(r.comMins)} · ${r.com} Ride${r.com>1?"s":""}</span></div>` : "";
function adviceFor(r, c){
  // Program weeks run Monday to Sunday: the current week is only "over" on its last day (Sunday), never before the start.
  const weekOver = !c.before && (r.wk < c.wk || (c.today.getDay()===0 && r.wk===c.wk));
  if (c.before) return {cls:"ok", t:`The program starts ${fmtDow(START)}.`};
  const lo = v => v!=null && v<=2; // a blank score is not a low one
  if (r.ck && ((r.ck.sore!=null && r.ck.sore>=4) || lo(r.ck.energy) || lo(r.ck.sleep))) return {cls:"warn", t:"You're carrying fatigue. Take an extra rest day, and if your legs still feel dead on the bike, repeat this week.", repeat:1};
  if (r.hurt) return {cls:"warn", t:"Something hurt in a session this week. Use the easier version of that move next time, and tell me about it if it keeps happening."};
  if (weekOver && r.strength < 2 && r.p.phase!=="M") return {cls:"warn", t:`Only ${r.strength} strength session${r.strength===1?"":"s"} this week. The plan says repeat the week rather than move on.`, repeat:1};
  if (r.strength >= r.target) return {cls:"ok", t:"All strength sessions done. You're on track."};
  return {cls:"ok", t:`${r.target - r.strength} strength session${r.target-r.strength===1?"":"s"} left this week.`};
}
function recapCard(wk, c){
  wk = Math.max(0, Math.min(wk, c.wk));
  const r = recapData(wk); const a = adviceFor(r, c);
  const MOODW = ["low","meh","okay","good","great"], SLEEPW = ["poor","short","okay","good","great"];
  const ckTxt = !r.ck ? "" : r.ck.fromDaily ? [r.ck.sleepH?`Sleep ${r.ck.sleepH} h`:"", r.ck.energy?`Energy ${SCALE_WORDS.energy[r.ck.energy-1]}`:"", r.ck.sore?`Soreness ${SCALE_WORDS.sore[r.ck.sore-1]}`:"", r.ck.stress?`Stress ${SCALE_WORDS.stress[r.ck.stress-1]}`:"", r.ck.mood?`Mood ${MOODW[r.ck.mood-1]}`:""].filter(Boolean).join(" · ") + ` · ${r.ck.fromDaily} day${r.ck.fromDaily>1?"s":""}`
    : [r.ck.sleep?`Sleep ${SLEEPW[r.ck.sleep-1]}`:"", r.ck.energy?`Energy ${SCALE_WORDS.energy[r.ck.energy-1]}`:"", r.ck.sore?`Soreness ${SCALE_WORDS.sore[r.ck.sore-1]}`:""].filter(Boolean).join(" · ");
  return `<section class="card stack recap"><div class="row between"><button class="iconbtn" data-act="recapwk" data-d="-1" aria-label="Previous week" ${wk<=0?"disabled":""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg></button>
    <div class="tc"><span class="label">Week recap</span><div class="fw7">${esc(planLabel(r.p))} · ${esc(fmtD(r.start))}</div></div>
    <button class="iconbtn" data-act="recapwk" data-d="1" aria-label="Next week" ${wk>=c.wk?"disabled":""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg></button></div>
    <div class="grid3"><div><div class="big">${r.strength}<span class="unit">/${r.target}</span></div><div class="small muted">Strength</div></div><div><div class="big">${r.skills+r.rides}</div><div class="small muted">Rides and Skills</div></div><div><div class="big">${hmText(r.mins)}</div><div class="small muted">Training Time</div></div></div>
    ${commuteRow(r)}
    ${r.load ? `<div class="small muted">Training load ${r.load}</div>` : ""}
    ${r.iv||r.other ? `<div class="small muted">${[r.iv?`${r.iv} interval session${r.iv>1?"s":""}`:"", r.other?`${r.other} other workout${r.other>1?"s":""}`:""].filter(Boolean).join(" · ")}</div>`:""}
    ${r.bms.length ? `<div class="small"><b>Benchmarks tested this week.</b> See the trends below.</div>`:""}
    <div class="advice ${a.cls}">${esc(a.t)}${a.repeat && wk===c.wk ? ` <button class="linkbtn" data-act="shift" data-d="-1">Repeat this week</button>`:""}</div>
    ${r.ck?`<div class="small muted">${esc(ckTxt)}</div>`:""}
    <div class="row between wrap g8"><span class="small grow0">${r.notes?esc(r.notes):""}</span><button class="btn sm ghost" data-act="checkin" data-wk="${wk}">Week Notes</button></div>
  </section>`;
}
/* weekly check-in, then coloured scales */
function openCheckin(wk){ openCheckinBase(wk); checkinTint(wk); }
function openCheckinBase(wk){
  const c = current(); const ex = Store.checkins.find(x=>x.wk===wk) || {};
  openSheet(`<div class="sheethead"><div><span class="label">Week Recap</span><h2 class="t30">Week Notes</h2></div>${closeBtn}</div>
    ${recapCard(wk, c).replace(/<div class="row between wrap g8"><span class="small"[\s\S]*?data-act="checkin"[^>]*>[^<]*<\/button><\/div>/, "")}
    <div class="field"><label for="ck-notes">Week Notes</label><textarea id="ck-notes" placeholder="Travel, life stress, niggles">${esc(ex.notes||"")}</textarea></div>
    <button class="btn primary block" data-act="saveck" data-wk="${wk}">Save</button>`);
}

/* ============ Garage: bikes, service, checklist, crashes ============ */
const SERVICE_DEFAULTS = [
  {k:"forkLower", name:"Fork lower leg service", hours:50},
  {k:"forkFull", name:"Fork full service", hours:100},
  {k:"shockAir", name:"Shock air can service", hours:50},
  {k:"shockFull", name:"Shock full service", hours:100},
  {k:"brakePads", name:"Brake pads check", hours:20},
  {k:"brakeBleed", name:"Brake bleed", hours:75},
  {k:"chain", name:"Chain check or replace", hours:30},
  {k:"tyres", name:"Tires check", hours:20},
  {k:"pivots", name:"Pivot bearings check", hours:100}];
const SETUP_FIELDS = [
  ["Fork", [["forkSag","Sag %"],["forkPsi","Pressure (psi)"],["forkTokens","Tokens"],["forkHSC","HSC clicks"],["forkLSC","LSC clicks"],["forkHSR","HSR clicks"],["forkLSR","LSR clicks"]]],
  ["Shock", [["shockSag","Sag %"],["shockPsi","Pressure or spring"],["shockHSC","HSC clicks"],["shockLSC","LSC clicks"],["shockReb","Rebound clicks"]]],
  ["Tires", [["tyreF","Front psi"],["tyreR","Rear psi"],["tyres","Tire models"]]],
  ["Cockpit", [["leverAngle","Lever angle"],["leverReach","Lever reach"],["grips","Grips"],["barHeight","Bar height, spacers"],["barWidth","Bar width (mm)"],["stem","Stem length (mm)"]]]];
const TEXT_SETUP = new Set(["tyres","shockPsi","leverAngle","leverReach","grips","barHeight"]);
const DEFAULT_CHECK = ["Axles and wheels tight","Tire pressures set","Brakes: lever feel and pads","Stem, bars and headset bolts tight","Suspension pressures set","Chain, derailleur and pedals OK"];
const CRASH_PARTS = ["Head","Neck","Shoulder","Collarbone","Wrist or hand","Back","Hip","Knee","Ankle","None"];
const CRASH_SEV = ["Walked it off","Sat out the day","Saw a doctor","Hospital"];
function rideHours(bike, since){
  const created = bike.createdAt ? ymd(new Date(bike.createdAt)) : "2000-01-01";
  const from = since || created;
  const lapMin = Number((bike.setup||{}).lapMin)||0;
  // descending time only: on park days use laps × descent minutes, else a third of the day (lifts and queues aren't wear)
  const ride = s => LAP_TYPES.includes(s.act) ? (s.laps && lapMin ? s.laps*lapMin*60 : (s.dur||0)/3) : (s.dur||0);
  const mins = Store.sessions.filter(s => s.bike===bike.id && (since ? s.date > since : s.date >= from)).reduce((a,s)=>a+ride(s),0)/60;
  return Math.round(mins/6)/10;
}
function svcStatus(bike, sv){
  const h = rideHours(bike, sv.last); const pct = Math.min(1, h / sv.hours);
  const cls = h >= sv.hours ? "over" : h >= sv.hours*0.8 ? "soon" : "";
  return {h, pct, cls, txt: cls==="over" ? "Due now" : cls==="soon" ? "Due soon" : "OK"};
}
function garageHtml(){
  const bikes = Store.bikes.filter(b=>!b.retired);
  const lc = Store.settings.lastCheck;
  let h = `<section class="card row between g12"><div class="grow0"><span class="label">Pre-ride check</span><div class="fw7">${lc ? `Last done ${esc(fmtDow(new Date(lc)))}` : "Run it before every ride"}</div></div><button class="btn sm primary" data-act="precheck">Start check</button></section>`;
  h += `<section class="stack"><div class="row between"><span class="label">Bikes</span><button class="btn sm ghost" data-act="bike">+ Add bike</button></div>`;
  if (!bikes.length) h += `<div class="empty">Add your bike to keep its suspension setup and tire pressures in one place. Ride time you log counts toward service reminders.</div>`;
  bikes.forEach(b => {
    const svcs = (b.services||[]).map(sv => Object.assign({sv}, svcStatus(b, sv)));
    const due = svcs.filter(x=>x.cls==="over").length, soon = svcs.filter(x=>x.cls==="soon").length;
    const hrs = rideHours(b, null);
    // the bike's current setup; anything not set falls back to its newest Setup Library entry
    const lib = (Store.setups||[]).filter(x => x.bike===b.id).sort((x,y)=>(y.date||"").localeCompare(x.date||""))[0];
    const su = Object.assign({}, lib ? lib.vals : {}, b.setup||{});
    h += `<button class="card stack" data-act="bike" data-id="${esc(b.id)}" style="text-align:left;width:100%">${b.photo ? `<img data-bikeph="${esc(b.photo)}" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;background:var(--surface2)">` : ""}
      <div class="row between"><div class="mw0"><h3 style="font-size:24px">${esc(b.name)}</h3><div class="small muted">${esc([b.nickname?bikeMM(b):"",b.type,b.fork,b.shock].filter(Boolean).join(" · "))}</div></div>
      <span class="status ${due?"over":soon?"soon":""}">${due?`${due} due`:soon?`${soon} due soon`:"All good"}</span></div>
      <div class="grid3 small"><div><span class="muted">Fork</span><br><b>${esc(su.forkPsi?su.forkPsi+" psi":"–")}</b></div><div><span class="muted">Shock</span><br><b>${esc(su.shockPsi||"–")}</b></div><div><span class="muted">Tires</span><br><b>${esc(su.tyreF||su.tyreR?`${su.tyreF||"–"}/${su.tyreR||"–"}`:"–")}</b></div></div>
      <div class="small muted">Wear Hours · ${hrs} h</div></button>`;
  });
  h += `</section>`;
  { const since = ymd(addDays(new Date(), -30)); const pumps = Store.sessions.filter(s => s.armpump && s.date >= since).length;
    if (pumps) h += `<div class="banner info"><div><strong>Arm pump on ${pumps} ride${pumps>1?"s":""} in the last 30 days.</strong> It's often setup: try flatter brake levers, reach set so your fingers don't stretch, grips that fit your hand, and a little less compression to take the sting out. Record changes in the Cockpit section of your bike. On the trail: heavy feet, light hands, brake less.</div></div>`; }
  return h;
}
function crashLogHtml(){
  let h = "";
  const crashes = Store.crashes.slice().sort(byDate);
  h += `<section class="card stack"><div class="row between"><h3 class="t22">Crash log</h3><button class="btn sm ghost" data-act="crash">+ Log a crash</button></div>`;
  if (!crashes.length) h += ``;
  else h += crashes.map(x => `<button class="dayitem" data-act="crash" data-id="${esc(x.id)}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><span class="tag">${ico("crash")}</span><div class="grow"><b>${esc(x.place||"Crash")}</b><div class="small muted">${esc([fmtD(parseYmd(x.date)), (x.parts||[]).join(", "), x.sev].filter(Boolean).join(" · "))}${x.daysOff?` · ${esc(x.daysOff)} days off`:""}</div></div></button>`).join("");
  h += `</section>`;
  return h;
}
const bikeMM = b => [b.year, b.make, b.model].filter(Boolean).join(" ");
const bikeLabel = b => b.nickname || [b.make, b.model].filter(Boolean).join(" ") || "My Bike";
const BIKE_MAKES = ["Santa Cruz","Rocky Mountain","Guerrilla Gravity","We Are One","Riese & Müller","Rad Power","Pivot","Trek","Norco","Specialized","Commencal","YT","Giant","Kona","Transition","Devinci","Canyon","Yeti","Scott","Cannondale","Orbea","Intense","Forbidden","Evil","Marin","Ibis","GT","Banshee","Nukeproof","Propain","Mondraker","Knolly","Tern","Surly","Salsa","Cube","Merida","Focus","Lapierre","Polygon","RAAW","Revel","Starling","Privateer","Atherton","Saracen","Whyte","Liv","Juliana","Haro","Diamondback","Chromag","Esker","Ari","Niner","Rocky","Benno","Yuba","Xtracycle","Larry vs Harry","Urban Arrow","Bullitt","Gazelle","Aventon","Lectric","Bianchi"];
function splitBikeName(n){ n = String(n||"").trim(); const lo = n.toLowerCase();
  const m = BIKE_MAKES.find(x => lo===x.toLowerCase() || lo.startsWith(x.toLowerCase()+" "));
  return m ? {make:m, model:n.slice(m.length).trim(), nickname:""} : {make:"", model:"", nickname:n}; }
/* bike sheet, then photo, tires and service extras */
function openBike(id){ openBikeBase(id); bikeSheetExtras(id); }
function openBikeBase(id){
  const ex = id ? Store.bikes.find(b=>b.id===id) : null;
  const b = ex || {name:"", type:"DH", setup:{}, services:SERVICE_DEFAULTS.map(s=>Object.assign({}, s, {last:null})), tracks:[]};
  const su = b.setup||{};
  const fld = (k, label, val, type) => `<div class="field compact"><label for="bk-${k}">${label}</label><input id="bk-${k}" data-k="${k}" type="${type||"text"}" ${type==="number"?'inputmode="decimal" step="any"':""} value="${esc(val??"")}"></div>`;
  let h = `<div class="sheethead"${ex?' data-plate="bike"':""}><div><span class="label">${ex?"Bike":"New bike"}</span><h2 class="t30">${ex?esc(b.name):"Add a bike"}</h2>${ex&&b.nickname&&bikeMM(b)?`<div class="small muted">${esc(bikeMM(b))}</div>`:""}</div>${closeBtn}</div>
  <form id="bikeform" class="stack">
    <div class="field"><label for="bk-nick">Nickname</label><input id="bk-nick" maxlength="40" value="${esc(b.nickname||"")}"></div>
    <div class="grid3"><div class="field compact"><label for="bk-make">Make</label><input id="bk-make" maxlength="30" value="${esc(b.make||"")}"></div><div class="field compact"><label for="bk-model">Model</label><input id="bk-model" maxlength="40" value="${esc(b.model||"")}"></div><div class="field compact"><label for="bk-year">Year</label><input id="bk-year" type="number" inputmode="numeric" min="1980" max="2100" value="${esc(b.year||"")}"></div></div>
    <div class="grid2"><div class="field"><label for="bk-type">Type</label><select id="bk-type">${["DH","Enduro","Trail","Dirt jump","Other"].map(t=>`<option ${b.type===t?"selected":""}>${t}</option>`).join("")}</select></div>
      <div class="field"><label>Race Bike</label><div class="daychips"><button type="button" id="bk-race" aria-pressed="${mainBike() ? (ex && mainBike().id===ex.id) : false}">Race Bike</button></div></div></div>
    <div class="grid2"><div class="field compact"><label for="bk-fork">Fork</label><input id="bk-fork" maxlength="40" value="${esc(b.fork||"")}"></div><div class="field compact"><label for="bk-shock">Shock</label><input id="bk-shock" maxlength="40" value="${esc(b.shock||"")}"></div></div>
    ${SETUP_FIELDS.map(([grp, fs]) => `<div class="card stack p12"><span class="label">${grp} setup</span><div class="grid3">${fs.map(([k,l]) => fld(k, l, su[k], TEXT_SETUP.has(k)?"text":"number")).join("")}</div></div>`).join("")}
    <div class="field"><label for="bk-notes">Setup notes</label><textarea id="bk-notes" placeholder="Bar height, brake lever reach, what you changed and why">${esc(su.notes||"")}</textarea></div>
    <div class="card stack p12"><div class="row between"><span class="label">Setups by track</span><button type="button" class="btn sm ghost" data-act="addtrack">+ Track</button></div><div id="tracks">${(b.tracks||[]).map((t,i)=>trackRow(t,i)).join("")||``}</div></div>`;
  if (ex){
    h += `<div class="card stack p12"><span class="label">Service · ${rideHours(b,null)} h logged</span>${fld("lapMin", "Descent minutes per lap", su.lapMin, "number")}<div>`;
    (b.services||[]).forEach((sv,i) => { const st = svcStatus(b, sv);
      h += `<div class="svc ${st.cls}"><div><b>${esc(sv.name)}</b><div class="small muted">${st.h} of <input type="number" inputmode="numeric" data-svh="${i}" value="${esc(sv.hours)}" style="width:56px;border:1px solid var(--line);border-radius:6px;padding:2px 4px;background:var(--surface)" aria-label="${esc(sv.name)} interval hours"> h${sv.last?` · last done ${esc(fmtD(parseYmd(sv.last)))}`:""}</div></div><div class="row g6"><span class="status ${st.cls}">${st.txt}</span><button type="button" class="btn sm ghost" data-act="svcdone" data-i="${i}">Done today</button></div><div class="bar"><i style="width:${Math.round(st.pct*100)}%"></i></div></div>`; });
    h += `</div></div>`;
  }
  h += `<button class="btn primary block" type="submit">${ex?"Save bike":"Add bike"}</button>
    ${ex?`<div class="confirm" data-id="${esc(ex.id)}" data-coll="bikes"><button type="button" class="btn sm ghost" data-act="askdel">Delete bike</button></div>`:""}
  </form>`;
  openSheet(h);
  overlay._bike = JSON.parse(JSON.stringify(b));
  $("#bk-race").addEventListener("click", e => { const on = e.currentTarget.getAttribute("aria-pressed")!=="true"; e.currentTarget.setAttribute("aria-pressed", String(on)); overlay._bike.raceBike = on; });
  $("#bikeform").addEventListener("submit", async e => { e.preventDefault(); await saveBike(false); });
}
function trackRow(t, i){ return `<div class="grid2" style="grid-template-columns:1fr 2fr;margin-top:8px" data-track="${i}"><input class="trk-name" maxlength="40" value="${esc(t.name||"")}" placeholder="Track" aria-label="Track name" style="border:1px solid var(--line);border-radius:8px;padding:8px;background:var(--surface);min-width:0"><input class="trk-notes" maxlength="200" value="${esc(t.notes||"")}" placeholder="What you ran" aria-label="Setup notes for this track" style="border:1px solid var(--line);border-radius:8px;padding:8px;background:var(--surface);min-width:0"></div>`; }
/* bike form values; new e-cargo and monstercross bikes get their service list */
function collectBike(){ const isNew = overlay._bike && !overlay._bike.id; return withTypeServices(collectBikeBase(), isNew); }
function collectBikeBase(){
  const b = overlay._bike; if (!b) return null;
  b.nickname = $("#bk-nick").value.trim(); b.make = $("#bk-make").value.trim(); b.model = $("#bk-model").value.trim(); b.year = $("#bk-year").value.trim(); b.name = bikeLabel(b); b.type = $("#bk-type").value; b.fork = $("#bk-fork").value.trim(); b.shock = $("#bk-shock").value.trim();
  b.setup = b.setup || {};
  overlay.querySelectorAll("[data-k]").forEach(inp => { const v = inp.value.trim(); if (v==="") delete b.setup[inp.dataset.k]; else b.setup[inp.dataset.k] = inp.type==="number" ? Number(v) : v; });
  b.setup.notes = $("#bk-notes").value.trim();
  b.tracks = [...overlay.querySelectorAll("[data-track]")].map(r => ({name:r.querySelector(".trk-name").value.trim(), notes:r.querySelector(".trk-notes").value.trim()})).filter(t=>t.name||t.notes);
  overlay.querySelectorAll("[data-svh]").forEach(inp => { const sv = b.services[Number(inp.dataset.svh)]; if (sv) sv.hours = Math.max(1, Number(inp.value)||sv.hours); });
  if (!b.createdAt) b.createdAt = Date.now();
  return b;
}
async function saveBike(stay){
  const b = collectBike(); if (!b) return;
  try { const id = await Store.put("bikes", b); b.id = id;
    if (b.raceBike) for (const x of Store.bikes.filter(x => x.id!==id && x.raceBike)) await Store.put("bikes", Object.assign({}, x, {raceBike:false}));
    if (stay){ openBike(id); } else { closeOverlay(); toast("Bike saved"); } }
  catch(err){ toast("Couldn't save. Check your connection and try again."); }
}
function openChecklist(){
  const items = Store.settings.checklist || DEFAULT_CHECK;
  const ticked = new Set();
  const draw = () => {
    openSheet(`<div class="sheethead" data-plate="tire"><div><span class="label">Before you ride</span><h2 class="t30">Pre-ride check</h2></div>${closeBtn}</div>
      <div class="card" style="padding-block:4px">${items.map((it,i)=>`<button type="button" class="check" data-tick="${i}" aria-pressed="${ticked.has(i)}"><span class="box">${ticked.has(i)?"✓":""}</span><span>${esc(it)}</span></button>`).join("")}</div>
      <button class="btn ${ticked.size===items.length?"primary":"ghost"} block" data-act="checkdone">${ticked.size===items.length?"All checked, go ride":`${ticked.size} of ${items.length} checked`}</button>
      <details class="ref card"><summary>Edit the list</summary><div class="stack mt10">${items.map((it,i)=>`<div class="row between small"><span>${esc(it)}</span><button type="button" class="linkbtn" data-act="checkrm" data-i="${i}">Remove</button></div>`).join("")}
        <form id="checkadd" class="row"><input id="checknew" maxlength="60" placeholder="Add an item" style="flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--surface)"><button class="btn sm" type="submit">Add</button></form>
        ${Store.settings.checklist?`<button type="button" class="linkbtn" data-act="checkreset">Reset to the default list</button>`:""}</div></details>`);
    overlay.querySelectorAll("[data-tick]").forEach(b => b.addEventListener("click", () => { const i = Number(b.dataset.tick); ticked.has(i) ? ticked.delete(i) : ticked.add(i); const keep = overlay.querySelector(".sheet").scrollTop; draw(); overlay.querySelector(".sheet").scrollTop = keep; }));
    $("#checkadd").addEventListener("submit", async e => { e.preventDefault(); const v = $("#checknew").value.trim(); if (!v) return; await Store.setSettings({checklist: items.concat([v])}); openChecklist(); });
  };
  overlay._items = items; draw();
}
/* crash log, then the causes the team picks up */
function openCrash(id){ openCrashBase(id); crashCauses(id); }
function openCrashBase(id){
  const ex = id ? Store.crashes.find(x=>x.id===id) : null;
  const st = {parts: new Set(ex ? ex.parts||[] : []), sev: ex ? ex.sev||null : null};
  openSheet(`<div class="sheethead"><div><span class="label">Crash log</span><h2 class="t30">${ex?"Crash":"Log a crash"}</h2></div>${closeBtn}</div>
    <form id="crashform" class="stack">
      <div class="grid2"><div class="field"><label for="cr-date">Date</label><input id="cr-date" type="date" value="${esc(ex?ex.date:ymd(new Date()))}"></div><div class="field"><label for="cr-place">Trail or park</label><input id="cr-place" maxlength="60" value="${esc(ex?ex.place||"":"")}"></div></div>
      <div class="field"><label for="cr-what">What happened</label><textarea id="cr-what" placeholder="Feature, speed, what went wrong">${esc(ex?ex.what||"":"")}</textarea></div>
      <div class="field"><label>What hurt</label><div class="daychips" id="cr-parts">${CRASH_PARTS.map(p=>`<button type="button" data-part="${p}" aria-pressed="${st.parts.has(p)}">${p}</button>`).join("")}</div></div>
      <div class="field"><label>How bad</label><div class="daychips" id="cr-sev">${CRASH_SEV.map(p=>`<button type="button" data-sev="${p}" aria-pressed="${st.sev===p}">${p}</button>`).join("")}</div></div>
      <div class="grid2"><div class="field"><label for="cr-days">Days off the bike</label><input id="cr-days" type="number" inputmode="numeric" min="0" value="${esc(ex?ex.daysOff??"":"")}"></div><div class="field"><label for="cr-dmg">Bike or kit damage</label><input id="cr-dmg" maxlength="80" value="${esc(ex?ex.damage||"":"")}"></div></div>
      <div class="field"><label for="cr-notes">Recovery notes</label><textarea id="cr-notes" placeholder="Treatment, when you rode again, what to change">${esc(ex?ex.notes||"":"")}</textarea></div>
      <div class="small muted">Hit your head? Stop riding for the day, and get checked if you have any concussion symptoms.</div>
      <button class="btn primary block" type="submit">Save</button>
      ${ex?`<div class="confirm" data-id="${esc(ex.id)}" data-coll="crashes"><button type="button" class="btn sm ghost" data-act="askdel">Delete</button></div>`:""}
    </form>`);
  overlay.querySelectorAll("[data-part]").forEach(b => b.addEventListener("click", () => { const p = b.dataset.part; if (st.parts.has(p)) st.parts.delete(p); else { if (p==="None") st.parts.clear(); else st.parts.delete("None"); st.parts.add(p); } overlay.querySelectorAll("[data-part]").forEach(x=>x.setAttribute("aria-pressed", String(st.parts.has(x.dataset.part)))); }));
  overlay.querySelectorAll("[data-sev]").forEach(b => b.addEventListener("click", () => { st.sev = st.sev===b.dataset.sev ? null : b.dataset.sev; overlay.querySelectorAll("[data-sev]").forEach(x=>x.setAttribute("aria-pressed", String(x.dataset.sev===st.sev))); }));
  $("#crashform").addEventListener("submit", async e => {
    e.preventDefault();
    const doc = Object.assign({}, ex||{}, {date:$("#cr-date").value||ymd(new Date()), place:$("#cr-place").value.trim(), what:$("#cr-what").value.trim(), parts:[...st.parts], sev:st.sev, daysOff: $("#cr-days").value===""?null:Number($("#cr-days").value), damage:$("#cr-dmg").value.trim(), notes:$("#cr-notes").value.trim(), savedAt: ex?ex.savedAt:Date.now()});
    if ((doc.parts||[]).includes("Head") && !doc.rtr) doc.rtr = {step:1, since:Date.now(), hist:[{at:Date.now(), what:"Started at step 1"}]};
    try { const cid = await Store.put("crashes", doc); closeOverlay(); toast("Crash logged. Heal up."); if (doc.rtr && doc.rtr.step===1 && !(ex&&ex.rtr)) openRtr(cid); } catch(err){ toast("Couldn't save. Check your connection and try again."); }
  });
}

/* ============ Phase B: skills assessment ============ */
const ASSESS = [
  {k:"position", name:"Body position", drills:["Attack position and bike-body separation"], levels:[
    "Stiff. Weight ends up back, or over the front on steeps",
    "Can hold the attack position on easy trails",
    "Centred and loose on most trails. Arms and legs soak up hits",
    "Move the bike freely under you at speed, pumping and separating",
    "Neutral and active on rough race-pace terrain without thinking"]},
  {k:"braking", name:"Braking", drills:["Braking stops","Brake then turn","Braking in rough terrain"], levels:[
    "Dragging the brakes most of the way down",
    "Mostly brake before features, sometimes still in turns",
    "Brake hard on the straights and release into turns",
    "Pick braking spots on smooth ground through rough sections",
    "Brake late and short, carrying maximum speed at race pace"]},
  {k:"cornering", name:"Cornering", drills:["Lean-the-bike corners","Figure-8s and tight slalom","Smooth lean and release","Pump the turns","Berms vs flat turns"], levels:[
    "Lean the body, not the bike. Unsure in flat turns",
    "OK in berms, but wash out on loose flat turns",
    "Lean the bike, outside foot down, eyes through the turn",
    "Pump turns for speed. Confident on loose and off-camber",
    "Fast and consistent in any turn and on any surface"]},
  {k:"jumps", name:"Jumps", drills:["Wheel lifts","Pump without pedalling"], levels:[
    "Avoid jumps. Wheels stay on the ground",
    "Small rollers and tabletops with control",
    "Comfortable on medium tables, popping off the lip",
    "Clear doubles, adjust in the air and land smoothly",
    "Pump or scrub jumps to keep speed at race pace"]},
  {k:"drops", name:"Drops", drills:["Curb and rolling drops","Wheel lifts"], levels:[
    "Roll small drops slowly, or avoid them",
    "Roll and drop small ledges with control",
    "Manual off medium drops and land balanced",
    "Hit bigger drops at speed and choose the landing",
    "Drops and gaps at race speed with no hesitation"]},
  {k:"lines", name:"Line choice", drills:["High in, early exit","Section and link","Trail repeats"], levels:[
    "Ride wherever the bike goes",
    "Look a few metres ahead and follow the obvious line",
    "Pick lines on a track walk and ride them most of the time",
    "Adapt lines at speed, using high entries and inside or outside lines",
    "Read new tracks quickly and find fast lines in practice"]}];
const LEVEL_NAMES = ["Learning","Building","Solid","Fast","Race-ready"];
function levelOf(scores){ const v = ASSESS.map(a=>scores[a.k]||0).filter(Boolean); if (!v.length) return null; const avg = v.reduce((a,b)=>a+b,0)/v.length; return {avg, name: LEVEL_NAMES[Math.min(4, Math.max(0, Math.round(avg)-1))]}; }
function drillWhen(name){
  for (const ph of [1,2,3]) { const i = SKILLS[ph].blocks.findIndex(bl => bl.some(d=>d.name===name)); if (i>=0) return `Phase ${ph}, weeks ${i*2+1} to ${i*2+2}`; }
  return "";
}
function skillsCard(c){
  const list = Store.assessments.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  const last = list[list.length-1], prev = list[list.length-2];
  let h = `<section class="card stack"><div class="row between"><h3 class="t22">Rider skills</h3><button class="btn sm ${last?"ghost":"primary"}" data-act="assess">${last?"Reassess":"Assess"}</button></div>`;
  if (!last){ h += `</section>`; return h; }
  const lv = levelOf(last.scores);
  h += `<div class="row between"><div><span class="label">Level</span><div style="font-family:var(--display);font-weight:800;font-size:30px;line-height:1">${esc(lv.name)}</div></div><div class="small muted" style="text-align:right">${esc(lv.avg.toFixed(1))} / 5<br>${esc(fmtDow(parseYmd(last.date)))}</div></div><div>`;
  ASSESS.forEach(a => { const v = last.scores[a.k]||0, pv = prev ? prev.scores[a.k]||0 : null;
    h += `<div style="display:grid;grid-template-columns:96px 1fr 40px;gap:8px;align-items:center;padding-block:5px"><span class="small" style="font-weight:600">${esc(a.name)}</span><span style="height:10px;background:var(--surface2);border-radius:5px;position:relative;overflow:hidden">${pv!=null?`<i style="position:absolute;inset:0 auto 0 0;width:${pv*20}%;background:color-mix(in srgb,var(--s4) 45%,transparent)"></i>`:""}<i style="position:absolute;inset:0 auto 0 0;width:${v*20}%;background:var(--accent);border-radius:5px"></i></span><span class="small num" style="text-align:right">${v}${pv!=null&&v!==pv?`<b style="color:${v>pv?"var(--good)":"var(--warn)"}"> ${v>pv?"+":""}${v-pv}</b>`:""}</span></div>`; });
  h += `</div>${prev?``:""}`;
  const weakest = ASSESS.slice().sort((x,y)=>(last.scores[x.k]||0)-(last.scores[y.k]||0)).slice(0,2);
  h += `<div class="stack g6"><span class="label">Focus next</span>${weakest.map(a=>`<div class="small"><b>${esc(a.name)}:</b> ${a.drills.map(d=>`${esc(d)}${drillWhen(d)?` <span class="muted">(${esc(drillWhen(d))})</span>`:""}`).join("; ")}</div>`).join("")}</div></section>`;
  return h;
}
function openAssess(){
  const last = Store.assessments.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")).pop();
  const scores = Object.assign({}, last ? last.scores : {});
  const draw = () => {
    const done = ASSESS.filter(a=>scores[a.k]).length;
    openSheet(`<div class="sheethead" data-plate="star"><div><span class="label">${done} of 6 rated</span><h2 class="t30">Rate your riding</h2></div>${closeBtn}</div>
      
      ${ASSESS.map(a=>`<div class="card stack p12"><span class="label">${esc(a.name)}</span>${a.levels.map((t,i)=>`<button type="button" class="check" data-score="${a.k}" data-v="${i+1}" aria-pressed="${scores[a.k]===i+1}"><span class="box">${i+1}</span><span class="plain">${esc(t)}</span></button>`).join("")}</div>`).join("")}
      <div class="field"><label for="as-notes">Notes (optional)</label><textarea id="as-notes" placeholder="What feels weakest, what you want to work on">${esc(overlay._asNotes||"")}</textarea></div>
      <button class="btn primary block" data-act="saveassess">${done===6?"Save assessment":`Rate all 6 to save (${done} done)`}</button>`);
    overlay.querySelectorAll("[data-score]").forEach(b => b.addEventListener("click", () => { scores[b.dataset.score] = Number(b.dataset.v); overlay._asNotes = $("#as-notes").value; const keep = overlay.querySelector(".sheet").scrollTop; draw(); overlay.querySelector(".sheet").scrollTop = keep; }));
    overlay._scores = scores;
  };
  overlay._asNotes = ""; draw();
}

/* ============ Phase B: breathing and pre-race routine ============ */
const BREATH = [
  {k:"box", name:"Box breathing", use:"Calm and focus at the start gate or before a hard session", phases:[["In",4],["Hold",4],["Out",4],["Hold",4]]},
  {k:"sigh", name:"Physiological sigh", use:"Fast reset after a crash, a bad run or a nervous moment", phases:[["In",2],["Top up",1],["Long out",6]]},
  {k:"relax", name:"4-7-8 wind-down", use:"Settle down the night before a race, or to fall asleep", phases:[["In",4],["Hold",7],["Out",8]]}];
let breath = null;
function openBreath(k){
  const b = BREATH.find(x=>x.k===k) || BREATH[0];
  openSheet(`<div class="sheethead" data-plate="breath"><div><span class="label">Breathing</span><h2 class="t30">${esc(b.name)}</h2></div>${closeBtn}</div>
    ${cueChip()}
    <div class="daychips" role="group" aria-label="Duration">${[1,2,3,5].map(m=>`<button type="button" data-act="breathmin" data-k="${b.k}" data-m="${m}" aria-pressed="${(breath&&breath.min||2)===m}">${m} min</button>`).join("")}</div>
    <div style="display:grid;place-items:center;padding-block:20px"><div id="bcirc" style="width:min(70vw,260px);aspect-ratio:1;border-radius:50%;background:color-mix(in srgb,var(--s4) 22%,var(--surface));border:3px solid var(--s4);display:grid;place-items:center;transform:scale(.6);transition:transform 1s linear"><div class="tc"><div id="bphase" style="font-family:var(--display);font-weight:800;font-size:34px">Ready</div><div id="bcount" class="num muted" style="font-size:20px"></div></div></div></div>
    <div id="bleft" class="small muted tc"></div>
    <button class="btn primary block" data-act="breathgo" data-k="${b.k}">${breath&&breath.running?"Stop":"Start"}</button>`);
  breath = Object.assign(breath && breath.k===b.k ? breath : {min:2}, {k:b.k, b, running:false});
}
function breathStop(){ if (breath){ clearInterval(breath.t); breath.running = false; } }
function breathStart(){
  ensureAudio(); lockScreen();
  const b = breath.b; const total = breath.min*60; const t0 = Date.now(); breath.running = true;
  const cyc = b.phases.reduce((a,p)=>a+p[1],0);
  let lastPh = -1;
  breath.t = setInterval(() => {
    const el = (Date.now()-t0)/1000; const circ = $("#bcirc"); if (!circ){ breathStop(); return; }
    if (el >= total){ breathStop(); $("#bphase").textContent = "Done"; $("#bcount").textContent = ""; circ.style.transform = "scale(.6)"; beep(660,.2,.15); const g = overlay.querySelector('[data-act="breathgo"]'); if (g) g.textContent = "Start again"; mindLog("breath", breath.min, b.name, true); return; }
    let into = el % cyc, i = 0; while (into >= b.phases[i][1]){ into -= b.phases[i][1]; i++; }
    const [name, dur] = b.phases[i];
    if (i !== lastPh){ lastPh = i; beep(name.startsWith("In")||name==="Top up" ? 520 : name.includes("out")||name==="Out" ? 392 : 440, .08, .08); buzz(name.startsWith("In")||name==="Top up" ? 70 : /out|Out/.test(name) ? [35,45,35] : 20);
      const scale = name==="In" ? 1 : name==="Top up" ? 1.05 : /out|Out/.test(name) ? .6 : null;
      if (scale){ circ.style.transitionDuration = dur+"s"; circ.style.transform = `scale(${scale})`; } }
    $("#bphase").textContent = name; $("#bcount").textContent = Math.ceil(dur-into);
    $("#bleft").textContent = `${clock(total-el)} left`;
  }, 100);
}
function routineSteps(){
  const S = []; const add = o => S.push(Object.assign({part:"Routine"}, o));
  add({k:"rest", secs:10, name:"Pre-race routine", cue:"About 25 minutes. Start it so you finish 5 to 10 minutes before your start time", sec:"Get ready"});
  add({k:"work", secs:600, name:"Easy spin", cue:"Trainer, rollers or a gentle road loop. Raise your heart rate slowly", sec:"Warm-up", easy:1});
  for (let i=1;i<=3;i++){ add({k:"work", secs:10, name:"Attack-position effort", cue:"Hard and smooth, out of the saddle", sec:`Efforts · ${i} of 3`}); add({k:"rest", secs:50, name:"Spin easy", sec:"Efforts"}); }
  [["Leg swings, front to back","Each leg, hold something for balance"],["Leg swings, side to side","Each leg"],["Hip openers","Deep lunge, rotate open, both sides"],["Arm circles and wrist rolls","Loosen shoulders, forearms and grip"],["Snap-downs","5 easy reps, wake the legs up"]].forEach(([n,c],i)=>add({k:"work", secs:60, name:n, cue:c, sec:`Mobility · ${i+1} of 5`}));
  add({k:"work", secs:120, name:"Visualise your run", cue:"Eyes closed. Ride the whole track in your head at race speed: braking points, lines, where you'll pedal", sec:"Mind"});
  add({k:"work", secs:15, name:"Short sprint", cue:"Full gas, then ease off", sec:"Sprints · 1 of 2"}); add({k:"rest", secs:60, name:"Spin easy", sec:"Sprints"});
  add({k:"work", secs:15, name:"Short sprint", cue:"Full gas, then ease off", sec:"Sprints · 2 of 2"});
  add({k:"rest", secs:30, name:"Head to the start", sec:"Start gate"});
  for (let i=0;i<8;i++) [["Breathe in",4],["Hold",4],["Breathe out",4],["Hold",4]].forEach(([n,s2])=>add({k:n.startsWith("Breathe")?"work":"rest", secs:s2, name:n, cue:`Box breathing at the gate. Cue: ${cueOfDay()}. Shoulders loose, hands relaxed on the grips`, sec:"Start gate · box breathing", easy:1}));
  return S;
}

/* ============ Phase B: export ============ */
const csvCell = v => { const t = v==null ? "" : String(v); return /[",\n]/.test(t) ? `"${t.replace(/"/g,'""')}"` : t; };
const toCsv = rows => rows.map(r=>r.map(csvCell).join(",")).join("\n");
function exportData(kind){
  const ss = Store.sessions.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  let rows, name;
  if (kind==="sessions"){
    rows = [["Date","Program week","Type","Activity","Minutes","Effort (1-10)","Feel","Trail or park","Laps","Conditions","Bike","Notes"]];
    ss.forEach(s => { const p = planAt(s.wk||0); const b = s.bike ? (Store.bikes.find(x=>x.id===s.bike)||{}).name : "";
      rows.push([s.date, p.phase==="M"?(p.title||"Season"):`P${p.phase} W${p.n}`, sessionTag(s), sessionTitle(s), s.dur?Math.round(s.dur/60):"", s.rpe||"", s.feel?(FEEL.find(f=>f.k===s.feel)||{}).t:"", s.place||"", s.laps||"", s.cond||"", b||"", s.notes||""]); });
    name = "sessions";
  } else if (kind==="sets"){
    rows = [["Date","Workout","Station","Move","Set or round","Number","Reps or seconds","Weight lb"]];
    ss.forEach(s => (s.entries||[]).forEach(e => rows.push([s.date, sessionTag(s), e.st, canon(e.move), e.kind, e.n, e.reps, e.load||""])));
    name = "sets-and-reps";
  } else if (kind==="benchmarks"){
    rows = [["Date"].concat(BENCH.map(b=>`${b.name} (${b.unit})`)).concat(["Notes"])];
    Store.benchmarks.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")).forEach(x => rows.push([x.date].concat(BENCH.map(b=>x[b.k]??"")).concat([x.notes||""])));
    name = "benchmarks";
  } else {
    rows = [["Date","Trail or park","What happened","What hurt","How bad","Days off","Damage","Notes"]];
    Store.crashes.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")).forEach(x => rows.push([x.date, x.place||"", x.what||"", (x.parts||[]).join("; "), x.sev||"", x.daysOff??"", x.damage||"", x.notes||""]));
    name = "crashes";
  }
  return {name:`dh-${name}-${ymd(new Date())}.csv`, text:toCsv(rows), count:rows.length-1};
}
async function saveFile(name, text, mime){
  try { const file = new File([text], name, {type:mime}); if (navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], title:name}); return "shared"; } }
  catch(e){ if (e && e.name==="AbortError") return null; }
  downloadFile(new Blob([text], {type:mime}), name); return "download";
}
function exportCard(){
  return `<section class="card stack"><h3 class="t22">Export</h3>
    <div class="row wrap">${[["sessions","All activities"],["sets","Sets and reps"],["benchmarks","Benchmarks"],["crashes","Crash log"]].map(([k,l])=>`<button class="btn sm ghost" data-act="export" data-k="${k}">${l}</button>`).join("")}</div></section>`;
}

/* ============ Phase B click handling ============ */
async function phaseBClick(a, t){
  switch(a){
    case "assess": openAssess(); return true;
    case "saveassess": { const sc = overlay._scores||{}; if (ASSESS.some(x=>!sc[x.k])){ toast("Rate all six skills to save."); return true; }
      const c = current(); try { await Store.put("assessments", {date:ymd(new Date()), wk:c.wk, scores:sc, notes:$("#as-notes").value.trim()}); closeOverlay(); toast(`Saved. Level: ${levelOf(sc).name}`); } catch(e){ toast("Couldn't save. Try again."); } return true; }
    case "breath": breathStop(); breath = null; openBreath(t.dataset.k); return true;
    case "breathmin": breathStop(); breath.min = Number(t.dataset.m); openBreath(t.dataset.k); return true;
    case "breathgo": if (breath.running){ breathStop(); t.textContent = "Start"; } else { t.textContent = "Stop"; breathStart(); } return true;
    case "routine": closeOverlay(); startRun("R"); return true;
    case "export": { const ex = exportData(t.dataset.k); if (!ex.count){ toast("Nothing to export yet."); return true; } const r = await saveFile(ex.name, ex.text, "text/csv"); if (r==="download") toast("Saved to your Downloads folder"); else if (r==="unavailable") toast("Export isn't available here. Use the installed app."); else if (r) toast("Exported"); return true; }
    case "tools": openTools(); return true;
  }
  return false;
}
function openTools(){
  openSheet(`<div class="sheethead"><div><span class="label">Tools</span><h2 class="t30">Breathing and race day</h2></div>${closeBtn}</div>
    <div class="card stack"><span class="label">Breathing</span>${BREATH.map(b=>`<button class="dayitem" data-act="breath" data-k="${b.k}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left"><span class="tag">${ico("breath")}</span><div class="grow"><b>${esc(b.name)}</b><div class="small muted">${b.phases.map(p=>p[1]).join("-")}</div></div></button>`).join("")}</div>
    <div class="card stack"><span class="label">Race day</span><div><b>Pre-race routine</b><div class="small muted">25 min · start 30 to 35 min before your start</div></div><button class="btn primary block" data-act="routine">Start routine</button></div>`);
}

