"use strict";
/* ============ Bonus workouts: optional 15-min extras once the day's planned session is logged ============
   Logged as w:"X", act:"bonus", bk:<key>. They count toward Training Time and Load only:
   never the Strength target, green weeks, streaks or Crew Rank (isStrength stays A/B/C/AC). */
// bmv(k, move, detail, target, o): o.hold = seconds (timed), o.side = per side, o.load = logs weight
const bmv = (k, move, detail, target, o) => Object.assign({k, move, detail, target}, o||{});
const BONUS = {
  BC:{bk:"core", name:"Bonus: Core", ico:"str", rounds:3, rest:30,
    warm:[["Cat-cow","Slow, move one vertebra at a time"],["Glute bridge","Squeeze at the top, ribs down"]],
    home:[bmv("bc-deadbug","Dead bug","Low back pressed down, 3s out, exhale all the way","8 per side",{side:1}),
          bmv("bc-sideplank","Side plank","Straight line head to heels, hips high",null,{hold:30,side:1}),
          bmv("bc-birddog","Bird dog","Opposite arm and leg long, 2s hold, hips level","8 per side",{side:1}),
          bmv("bc-taps","Plank shoulder taps","Feet wide, hips still, slow taps","10 per side",{side:1}),
          bmv("bc-hollow","Hollow hold","Low back down, arms overhead, legs long and low",null,{hold:25})],
    gym:[bmv("bc-deadbug","Dumbbell dead bug","Light dumbbell held above the chest, low back pressed down, 3s out","8 per side",{side:1,load:1}),
         bmv("bc-sideplank","Side plank","Straight line head to heels, hips high",null,{hold:30,side:1}),
         bmv("bc-revcrunch","Bench reverse crunch","Hold the bench behind your head, curl knees to chest, lower slowly. No swing","10"),
         bmv("bc-renegade","Renegade row","Plank on two dumbbells, feet wide, row one side then the other, hips still","6 per side",{side:1,load:1}),
         bmv("bc-hollow","Hollow hold","Low back down, arms overhead, legs long and low",null,{hold:25})]},
  BU:{bk:"upper", name:"Bonus: Upper Body", ico:"str", rest:45,
    warm:[["Arm circles","Small to big, both directions"],["Scap push-ups","Arms straight, squeeze and spread the shoulder blades"]],
    home:[[3,[bmv("bu-press","Push-ups","3s down, chest to the floor, full lockout","10–20"),
              bmv("bu-row","Backpack bent-over row","Loaded backpack, flat back, pull to the belly, 2s squeeze","10–12",{load:1})]],
          [3,[bmv("bu-curl","Backpack curl","Hold the backpack by the straps, elbows pinned, 3s down","10–15",{load:1}),
              bmv("bu-tri","Couch dip","Hands on the couch edge, elbows straight back, 2s down","10–15")]],
          [1,[bmv("bu-lat","Backpack lateral raise","Backpack strap in each hand or one side at a time, raise to shoulder height, slow down","15–20",{load:1})]]],
    gym:[[3,[bmv("bu-press","Incline dumbbell press","Bench on a low incline, 3s down, drive up","8–12",{load:1}),
             bmv("bu-row","Seated row","Machine, squeeze the shoulder blades, 2s hold","10–12",{load:1})]],
         [3,[bmv("bu-curl","Dumbbell curl","Elbows pinned to your sides, 3s down, no swing","10–12",{load:1}),
             bmv("bu-tri","Overhead dumbbell triceps extension","One dumbbell in both hands, elbows pointing up, lower behind the head","10–12",{load:1})]],
         [1,[bmv("bu-lat","Dumbbell lateral raise","Light dumbbells, raise to shoulder height, slow down","15–20",{load:1})]]]}
};
const isBonus = s => s.w==="X" && s.act==="bonus";
const bonusOf = s => Object.values(BONUS).find(b => b.bk===s.bk) || BONUS.BC;
ACT_ICO.bonus = "str";

/* runner steps: rep moves wait for Done and log reps (+ weight); holds run a clock */
function bonusSteps(L, gym){
  const B = BONUS[L], S = [], add = (part, o) => S.push(Object.assign({part}, o));
  add("Warm-up", {k:"rest", secs:10, name:"Get ready", cue: gym ? "Dumbbells and a bench ready" : "Mat out", sec:"Warm-up"});
  B.warm.forEach((w,i) => add("Warm-up", {k:"work", secs:30, name:w[0], cue:w[1], sec:`Warm-up · ${i+1} of ${B.warm.length}`}));
  const repStep = (part, m, n, sec) => add(part, {k:"reps", name:m.move, cue:m.detail, target:m.target, sec, st:m.k,
    log:{key:`${m.k}|s${n}`, st:m.k, move:m.move, n, hold:0, side:m.side?1:0, load:m.load?1:0, dist:0, def:firstNum(m.target)}});
  const holdStep = (part, m, sec) => {
    add(part, {k:"rest", secs:5, name:`Get set: ${m.move}`, cue:m.side?"Side 1 coming up":m.detail, sec});
    if (!m.side) return add(part, {k:"work", secs:m.hold, name:m.move, cue:m.detail, sec});
    add(part, {k:"work", secs:m.hold, name:m.move, cue:m.detail, side:"Side 1 of 2", sec});
    add(part, {k:"rest", secs:5, name:"Switch sides", sw:1, sec});
    add(part, {k:"work", secs:m.hold, name:m.move, cue:m.detail, side:"Side 2 of 2", sec});
  };
  if (L==="BC"){
    const moves = gym ? B.gym : B.home;
    for (let r=1; r<=B.rounds; r++){
      moves.forEach((m,i) => { const sec = `Round ${r} of ${B.rounds} · move ${i+1} of ${moves.length}`; m.hold ? holdStep("Circuit", m, sec) : repStep("Circuit", m, r, sec); });
      if (r < B.rounds) add("Circuit", {k:"rest", secs:B.rest, name:"Rest", sec:`Round ${r} of ${B.rounds} done`});
    }
    return S;
  }
  const blocks = gym ? B.gym : B.home;
  blocks.forEach(([N, ms], bi) => {
    const part = N>1 ? `Superset ${bi+1}` : "Finisher";
    for (let s=1; s<=N; s++){
      ms.forEach(m => repStep(part, m, s, N>1 ? `${part} · set ${s} of ${N}` : part));
      if (s < N || bi < blocks.length-1) add(part, {k:"rest", secs:B.rest, name: s<N ? "Rest" : (bi+1 < blocks.length-1 ? `Superset ${bi+2} next` : "Finisher next"), sec: N>1 ? `${part} · set ${s} of ${N} done` : part});
    }
  });
  return S;
}
// part clocks: about 15 min in all
const BONUS_PART = {"Warm-up":70, "Circuit":780, "Superset 1":390, "Superset 2":390, "Finisher":60};

/* preview sheet: Home / Gym, the moves, Start */
function openBonus(L){
  const B = BONUS[L], gym = atGym();
  const row = (n, m) => { const last = lastFor(m.k, m.move);
    return `<div class="station"><span class="n">${n}</span><div><h4>${esc(m.move)}</h4><p>${esc(m.detail)}</p><span class="tgt">${esc(m.hold ? `${m.hold}s${m.side?" per side":""}` : m.target)}</span>${last?`<div class="last">Last time (${esc(fmtD(parseYmd(last.date)))}): <b>${esc(summarize(last.entries))}</b></div>`:""}</div></div>`; };
  let body;
  if (L==="BC") body = `<div class="card"><span class="label">${B.rounds} Rounds · ${B.rest}s Rest Between Rounds</span><div class="stack" style="gap:0">${(gym?B.gym:B.home).map((m,i) => row(i+1, m)).join("")}</div></div>`;
  else body = (gym?B.gym:B.home).map(([N, ms], bi) => `<div class="card"><span class="label">${N>1 ? `Superset ${bi+1} · ${N} Sets · ${B.rest}s Rest` : "Finisher · 1 Set"}</span><div class="stack" style="gap:0">${ms.map((m,i) => row(N>1 ? `${bi+1}${"AB"[i]}` : "F", m)).join("")}</div></div>`).join("");
  openSheet(`<div class="sheethead" data-plate="str"><div><span class="label">Bonus · 15 Min</span><h2 class="t30">${esc(B.name)}</h2></div>${closeBtn}</div>
    <div class="row between wrap g8"><span class="label">Warm-Up · 1 Min</span><div class="seg" role="group" aria-label="Where"><button data-act="bwhere" data-w="${L}" data-v="home" aria-pressed="${!gym}">Home</button><button data-act="bwhere" data-w="${L}" data-v="gym" aria-pressed="${gym}">Gym</button></div></div>
    ${body}
    <button class="btn primary block" data-act="bstart" data-w="${L}">Start · 15 Min</button>`);
}

/* Today card: shows once the day's planned work is logged; hidden on rest, sick and race days */
function bonusShow(c){
  const ds = ymd(c.today);
  if (isSick(ds) || activeRtr() || raceSoon(c.today)) return false;
  const ts = todaysSession(c);
  if (ts.kind!=="done") return false;
  return Store.sessions.some(s => s.date===ds && !(s.w==="X" && ["commute","mobility","bonus"].includes(s.act)));
}
function bonusCard(c){
  if (!bonusShow(c)) return "";
  const ds = ymd(c.today), done = k => Store.sessions.some(s => isBonus(s) && s.bk===k && s.date===ds);
  const btn = L => { const B = BONUS[L], d = done(B.bk); return `<button class="btn ghost f1${d?" done":""}" data-act="bonus" data-w="${L}" aria-pressed="${d}">${d?"✓ ":""}${esc(B.name.replace(/^Bonus: /,""))}</button>`; };
  return `<section class="card stack g8 bonuscard"><span class="label">Bonus · 15 Min</span><div class="row g8">${btn("BC")}${btn("BU")}</div></section>`;
}

TEAM.clicks.push(async (a, t) => {
  if (a==="bonus"){ openBonus(t.dataset.w); return true; }
  if (a==="bwhere"){ await Store.setSettings({gym: t.dataset.v==="gym"}); openBonus(t.dataset.w); return true; }
  if (a==="bstart"){ closeOverlay(); startRun(t.dataset.w); return true; }
  return false;
});
