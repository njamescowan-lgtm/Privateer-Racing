"use strict";
/* ============ Program (from "DH Off-Season Strength Program") ============ */
// a Monday: program weeks run Monday to Sunday. Settings › Program Start moves it for the next off-season (settings.progStart)
const START_DEFAULT = new Date(2026, 10, 30);
let START = START_DEFAULT;
const PHASES = {1:"Foundation", 2:"Strength", 3:"Power and race endurance", M:"In-season maintenance"};
const P1 = {work:[30,35,40,40,45,30], rest:[30,25,20,20,15,30], rounds:[3,3,3,3,3,2],
  notes:["Learn the moves, perfect form","","","Add the harder variation of one move if 40s felt easy","Hardest week of the phase","Deload: no jumps. Retest your benchmarks"]};
const PAIRS = {sets:[2,3,3,3,3,2],
  notes:["New moves, moderate effort","","Add 5 to 10 lb (backpack or dumbbells) on loaded moves","Add another 5 to 10 lb, or go to a harder variation","Hardest week of the phase. 3 to 4 sets","Deload: 2 sets, lighter backpack, no jumps. Retest your benchmarks"]};

const WARMUP = [
  ["Cat-cow","Slow, full range through the spine"],
  ["World's greatest stretch (left)","Lunge, elbow to instep, rotate open"],
  ["World's greatest stretch (right)","Lunge, elbow to instep, rotate open"],
  ["Prone Y-T-W raises","Lie face down, lift arms in a Y, then T, then W"],
  ["Glute bridge","Squeeze at the top"],
  ["Bodyweight squat","Easy pace, full depth"],
  ["Ankle hops","Quick and light, stiff ankles"],
  ["Dead hang","From the pull-up bar, relaxed grip"]];
const DOOR_HOLD = ["Doorframe lean-back hold","Grip the doorframe at chest height, lean back on straight arms, squeeze hard"];
const KB_HOLD = ["Heavy dumbbell hold","A heavy dumbbell in each hand, stand tall, shoulders down, crush the handles"];
function warmupList(bar, gym){ return gym ? WARMUP.slice(0,7).concat([["Dumbbell hold","A dumbbell in each hand, shoulders down, relaxed grip"]]) : bar ? WARMUP : WARMUP.slice(0,7).concat([DOOR_HOLD]); }
// Home: doorframe holds in Phase 1 until the rider has a pull-up bar. The gym has no pull-up bar.
function hasBar(ctx){ if (ctx && ctx.gym) return false; return Store.settings.hasBar===true || (ctx && ctx.phase!==1); }
const NECK = [["Neck: front","Palm on forehead, press and resist, half effort"],["Neck: back","Hands behind head, press back and resist"],["Neck: left","Palm on left side of head, press and resist"],["Neck: right","Palm on right side of head, press and resist"]];

// m(move, detail, target, flags). tp = seconds per rep when a timer has to fit the reps
function m(move, detail, target, f){ return Object.assign({move, detail, target}, f||{}); }
// Timed version of a move (10-minute workout): low end of the rep range, a realistic clock for it,
// and moves done one side at a time get a timed half per side.
function timedMove(mv){
  const t = String(mv.target||""), nums = (t.match(/\d+/g)||[]).map(Number), lo = nums[0]||8, hi = nums[1]||lo;
  const perSide = /per side/.test(t), dist = /\bm\b/.test(t), sides = perSide && (mv.uni || mv.hold || dist) ? 2 : 1;
  const up5 = x => Math.ceil(x/5)*5;
  if (mv.hold) return {sides, secs: Math.min(hi, mv.cap||hi), target: t};
  if (dist) return {sides, secs: up5(lo + 5), target: t};
  const reps = lo * (perSide && sides===1 ? 2 : 1), tp = mv.tp || (/\b[23]s\b|pause|squeeze/.test(mv.detail||"") ? 4 : 3);
  return {sides, secs: Math.max(20, up5(reps*tp + 5)), target: t.replace(/^\d+\s*[–-]\s*\d+/, String(lo))};
}
const SLS_FIN = [["n2","Single-leg squat to couch, left leg","Stand on one leg in front of the couch, other leg held forward. Sit back slowly until you touch the couch, then stand up without the other foot touching down. Knee tracks over toes. Stop 2 reps short of failure","1 set · controlled reps"],["r",10],["n2","Single-leg squat to couch, right leg","Other leg now. Stand on one leg in front of the couch, other leg held forward. Sit back slowly until you touch the couch, then stand up without the other foot touching down. Knee tracks over toes. Stop 2 reps short of failure","1 set · controlled reps"],["r",20]];
const BALL_CATCH = ["Tennis-ball reaction catches","Throw a tennis ball at a wall and catch it. Mix up height, speed and hand"];
const W = {
  A:{name:"Legs and Landing", blurb:"Single-leg strength, knee control and absorbing impacts.",
    st:[
      {k:"A1", label:"Single-leg squat", p:[
        m("Split squat","3s down","6–8 per side",{side:1,uni:1}),
        m("Rear-foot-elevated split squat","Back foot on couch, backpack on, 3s down","5–8 per side",{side:1,load:1,uni:1,ps:40}),
        m("RFE split squat, pause and drive","Backpack on, 2s pause at the bottom, then drive up fast","5–6 per side",{side:1,load:1,uni:1,ps:35})]},
      {k:"A2", label:"Glutes", p:[
        m("Glute bridge","Feet on floor, 2s squeeze at the top","12–15"),
        m("Single-leg glute bridge","Backpack on your hips","8–10 per side",{side:1,load:1,uni:1,ps:35}),
        m("Single-leg hip thrust","Shoulders on couch, backpack on hips","6–8 per side",{side:1,load:1,uni:1,ps:35})]},
      {k:"A3", label:"Landing", p:[
        m("Snap-down","Stand tall on your toes, arms overhead. Snap arms down and drop fast, landing hip-width on the balls of your feet, heels following. Hips back, chest forward, knees over toes, arms forward as if on the bars. Freeze 2s. Quiet, no knees caving, no rocking","6–8",{demo:"https://theprehabguys.com/vimeo-video/snap-down/"}),
        m("Drop squat to squat jump","Small jump, land and stick 2s","5",{jump:1}),
        m("Step-off landing / lateral bound","Step off the couch, land in attack stance, stick 2s (4–5). Alternate sets with lateral bound to stick, 4 per side","4–5",{jump:1})]},
      {k:"A4", label:"Core", p:[
        m("Dead bug","Slow, low back pressed down","6 per side",{side:1}),
        m("Dead bug, 3s hold","Hold 3s at full extension","6 per side",{side:1}),
        m("Hanging knee raise","From the pull-up bar, slow, no swing","6–8")]}],
    fin:[
      {title:"Attack-Position Hold, 3 × 40s", steps:[["rounds",3,[["w",40,"Attack-position hold","Feet about shoulder-width, weight through the balls and mid-foot, heels dropped. Hips back (a hinge, not a squat), knees slightly bent, flat back, core braced. Chest low and forward, hands on invisible bars, elbows out. Eyes 3 to 4 m ahead. Heavy feet, light hands"],["r",20]]]]},
      {title:"Single-Leg Squats + Attack Hold with Pulses, 2 × 50s", steps:SLS_FIN.concat([["rounds",2,[["w",50,"Attack hold with pulses","Attack position (hips back, flat back, elbows out, heavy feet, light hands), with small up-down pulses like a rough trail"],["r",20]]]])},
      {title:"Single-Leg Squats, Then Race-Run Circuit", steps:SLS_FIN.concat([["w",40,"Attack-position hold","Feet about shoulder-width, weight through the balls and mid-foot, heels dropped. Hips back (a hinge, not a squat), knees slightly bent, flat back, core braced. Chest low and forward, hands on invisible bars, elbows out. Eyes 3 to 4 m ahead. Heavy feet, light hands"],["n",10,"Snap-downs","Snap arms down, drop fast, land on the balls of your feet, freeze 2s"],["w",40,"Attack-position hold","Breathe, stay low"],["n","6/side","Lateral bounds to stick","Land soft, knee over toes"],["w",40,"Attack-position hold","Last section. Stay loose"]])}]},
  B:{name:"Upper Body and Grip", blurb:"Arm and shoulder strength to absorb hits, hold the bars and push the bike around.",
    st:[
      {k:"B1", label:"Push", p:[
        m("Incline push-up","Hands on couch, 3s down","8–12"),
        m("Floor push-up","3s down. Backpack on once 12 is easy","6–10",{load:1}),
        m("Decline or archer push-up","Feet on couch with backpack, or archer push-up","5–8",{load:1})]},
      {k:"B2", label:"Pull", p:[
        m("Doorframe row","Grip the frame, lean back with a straight body, pull chest to the frame","10–12"),
        m("Pull-up","Band or feet-assisted if needed, 3s lowering","4–8"),
        m("Pull-up","Backpack on once 8 clean reps are easy","4–6",{load:1})]},
      {k:"B3", label:"Shoulders", p:[
        m("Pike hold","Hips high, push the floor away","30s",{hold:1}),
        m("Pike push-up","Feet on floor","6–8"),
        m("Pike push-up, feet on chair","Head lowers between hands","5–8")]},
      {k:"B4", label:"Anti-rotation", p:[
        m("Plank shoulder taps","Hips still","8 per side",{side:1,tp:2}),
        m("Plank with arm reach","Alternate arms, 2s hold","6 per side",{side:1}),
        m("Push-up to side-plank rotation","Rotate to a side plank at the top","5 per side",{side:1})]}],
    fin:[
      {title:"Dead Hang + Fingertip Plank, 3 Rounds", steps:[["rounds",3,[["w",20,"Dead hang","Pull-up bar, full grip"],["w",20,"Fingertip plank","On spread fingertips, knees down if needed"],["r",20]]]]},
      {title:"Dead Hang + Push-Up Bottom Hold, 3 Rounds", steps:[["rounds",3,[["w",30,"Dead hang","Pull-up bar, full grip"],["w",15,"Push-up bottom hold","Chest 2cm off the floor"],["r",15]]]]},
      {title:"Hang, Plyo Push-Ups, Bear Crawl, 3 Rounds", steps:[["rounds",3,[["w",30,"Dead hang, active shoulders","Shoulders pulled down, away from ears"],["n2","Plyo push-ups","Push hard so your hands leave the floor, land soft with elbows bent","5 reps"],["w",15,"Bear crawl","Knees 2cm off the floor"],["r",20]]]]}]},
  C:{name:"Posterior Chain", blurb:"Hamstrings, glutes and back for the hip hinge in the attack position, plus side-to-side stability.",
    st:[
      {k:"C1", label:"Hinge", p:[
        m("Single-leg RDL","Hand on chair for balance. Flat back, hips go back","6–8 per side",{side:1,uni:1}),
        m("Single-leg RDL, no support","Backpack held in front, 2s pause at the bottom","6–8 per side",{side:1,load:1,uni:1,ps:45}),
        m("Single-leg RDL to knee drive and hop","Hinge, drive the knee up, small hop","5 per side",{side:1,jump:1,uni:1,ps:30})]},
      {k:"C2", label:"Hamstrings", p:[
        m("Glute bridge walkouts","Walk heels out and back","6–8",{tp:5}),
        m("Partial-range Nordic","Heels under couch, lower only as far as you control, push back with hands","3–4",{limit:{weeks:[1,2],sets:2}}),
        m("Nordic curl negatives","Lower as slowly as you can, catch with hands","4–5")]},
      {k:"C3", label:"Lateral", p:[
        m("Lateral lunge","Sit back into the hip","6 per side",{side:1,uni:1,tp:4}),
        m("Lateral lunge to balance","Backpack on, finish balanced on the standing leg","6 per side",{side:1,load:1,uni:1,ps:30}),
        m("Skater hops","Stick 2s on each landing","4–5 per side",{side:1,jump:1})]},
      {k:"C4", label:"Side core", p:[
        m("Side plank","On knees or feet","20–30s per side",{side:1,hold:1,uni:1,cap:30}),
        m("Side plank with top-leg raise","Hips stacked and high. Raise the top leg slowly, lower with control","8–10 raises per side",{side:1,uni:1,ps:30}),
        m("Copenhagen plank","Top leg on couch, lift your hips","15–20s per side",{side:1,hold:1,uni:1,ps:20})]}],
    fin:[
      {title:"Bear Hold + Reverse Lunge, 2 Rounds, Then Neck", steps:[["rounds",2,[["w",30,"Bear hold","Knees 2cm off the floor, back flat"],["n2","Reverse lunge","Alternate legs, controlled","8 per side"]]]]},
      {title:"Bear Crawl + Attack Hold, 2 Rounds, Then Neck", steps:[["rounds",2,[["w",30,"Bear crawl","Knees low, back flat"],["w",30,"Attack-position hold","Feet about shoulder-width, weight through the balls and mid-foot, heels dropped. Hips back (a hinge, not a squat), knees slightly bent, flat back, core braced. Chest low and forward, hands on invisible bars, elbows out. Eyes 3 to 4 m ahead. Heavy feet, light hands"]]]]},
      {title:"Race-Run Circuit, Done Once", steps:[["w",40,"Attack-position hold","Feet about shoulder-width, weight through the balls and mid-foot, heels dropped. Hips back (a hinge, not a squat), knees slightly bent, flat back, core braced. Chest low and forward, hands on invisible bars, elbows out. Eyes 3 to 4 m ahead. Heavy feet, light hands"],["n",5,"Broad jumps to stick","Jump far, land quiet, stick it"],["w",40,"Bear crawl","Knees low, back flat"],["n","6/side","Skater hops","Stick each landing"],["w",40,"Attack-position hold","Last section. Stay loose"]]}]}
};
// Gym versions: same movement pattern per station, gym loading. null = the home move works as is.
const GYM = {
  A1:[m("Goblet split squat","Light dumbbell at the chest, 3s down","6–8 per side",{side:1,load:1,uni:1}),
      m("Rear-foot-elevated split squat","Back foot on a bench, dumbbells in hand, 3s down","5–8 per side",{side:1,load:1,uni:1}),
      m("RFE split squat, pause and drive","Dumbbells, 2s pause at the bottom, then drive up fast","5–6 per side",{side:1,load:1,uni:1})],
  A2:[m("Dumbbell glute bridge","Dumbbell on your hips, 2s squeeze at the top","12–15",{load:1}),
      m("Single-leg hip thrust","Shoulders on a bench, dumbbell on your hips","8–10 per side",{side:1,load:1,uni:1}),
      m("Dumbbell hip thrust","Shoulders on a bench, heavy dumbbell on your hips, 2s squeeze","6–8",{load:1})],
  A3:[m("Goblet drop squat to stick","Light dumbbell at the chest. Drop fast into a half squat, freeze 2s, stand tall","6–8",{load:1}),
      m("Med ball slam to stick","Slam hard, drop into a half squat and stick 2s","6",{load:1}),
      m("Bench step-off landing","Step off a bench, land soft in a half squat, stick 2s","4–5",{jump:1})],
  A4:[m("Dead bug with dumbbell","Light dumbbell held above the chest, low back pressed down","6 per side",{side:1}),
      m("Dead bug, 3s hold","Dumbbell held above the chest, hold 3s at full extension","6 per side",{side:1}),
      m("Bench reverse crunch","Lie on a bench, hold the end behind your head, curl knees to chest, slow, no swing","8–10")],
  B1:[m("Dumbbell bench press","3s down","8–12",{load:1}),
      m("Dumbbell bench press","3s down, drive up","8",{load:1}),
      m("Dumbbell bench press, fast up","Heavy, 2s down, push up fast","5–6",{load:1})],
  B2:[m("Seated row","Machine, squeeze the shoulder blades, 2s hold","10–12",{load:1}),
      m("Lat pulldown","Chest up, pull to the collarbone, 3s lowering","6–8",{load:1}),
      m("Lat pulldown, heavy","Heavy, 1s pause at the chest, 3s lowering","5–6",{load:1})],
  B3:[m("Half-kneeling one-arm dumbbell press","Light dumbbell, ribs down, press straight up","10 per side",{side:1,load:1,uni:1}),
      m("Half-kneeling one-arm dumbbell press","Ribs down, press straight up","8 per side",{side:1,load:1,uni:1}),
      m("Half-kneeling one-arm dumbbell press","Heavier, ribs down","6 per side",{side:1,load:1,uni:1})],
  B4:[m("Dumbbell suitcase carry","One dumbbell, walk tall, no lean","30 m per side",{side:1,load:1}),
      m("Med ball rotational throw","Side-on to a wall, rotate from the hips and throw hard","6 per side",{side:1,load:1}),
      m("Med ball rotational throw, step in","Step toward the wall as you throw","5 per side",{side:1,load:1})],
  C1:[m("Dumbbell Romanian deadlift","Flat back, hips go back, 3s down","8–10",{load:1}),
      m("Single-leg dumbbell RDL","Dumbbell in the opposite hand, 2s pause at the bottom","6–8 per side",{side:1,load:1,uni:1}),
      m("Dumbbell swing","One dumbbell held by the end in both hands, snap the hips, float it to chest height","10–12",{load:1})],
  C2:[null,
      m("Partial-range Nordic","Heels under the lat-pulldown pad, lower only as far as you control, push back with hands","3–4",{limit:{weeks:[1,2],sets:2}}),
      m("Nordic curl negatives","Heels under the lat-pulldown pad, lower as slowly as you can","4–5")],
  C3:[m("Goblet lateral lunge","Light dumbbell at the chest, sit back into the hip","6 per side",{side:1,load:1,uni:1,tp:4}),
      m("Lateral lunge to balance","Dumbbells, finish balanced on the standing leg","6 per side",{side:1,load:1,uni:1}),
      m("Lateral bench step-up","Dumbbells in hand, step up sideways onto a bench, drive the free knee up fast, stick 2s","5 per side",{side:1,load:1,uni:1})],
  C4:[null,
      m("Dumbbell suitcase carry","Heavy dumbbell, walk tall, no lean","30 m per side",{side:1,load:1}),
      m("Copenhagen plank","Top leg on a bench, lift your hips","15–20s per side",{side:1,hold:1,uni:1})]
};
const GYM_FIN_B = {title:"Farmer Carry + Heavy Dumbbell Hold, 3 Rounds", steps:[["rounds",3,[["c","Dumbbell farmer carry","Heavy dumbbells, walk tall",30],["r",60],["w",30,KB_HOLD[0],KB_HOLD[1]],["r",30]]]]};
const GYM_FIN_AC = () => ({title:W.A.fin[1].title+", then bench reverse crunches", steps:W.A.fin[1].steps.concat([["n2","Bench reverse crunches","Lie on a bench, hold the end behind your head, curl knees to chest, 2s pause, lower slowly. No swing","8–10 reps"]])});
const atGym = () => Store.settings.gym === true;
// Gym finishers: swap moves that look odd in a public gym for normal gym moves that train the same thing.
const GYM_STEP = {
  "Attack-position hold":["Dumbbell RDL hold","Dumbbells in hand, hinge until they sit just below the knees. Knees soft, flat back, heavy feet. Hold"],
  "Attack hold with pulses":["Dumbbell RDL hold with pulses","Dumbbells just below the knees, flat back, small up-down pulses"],
  "Snap-downs":["Goblet drop squats","Light dumbbell at the chest, drop fast into a half squat, freeze 2s"],
  "Bear crawl":["Renegade row","Plank on two dumbbells, feet wide, row one side then the other, hips still","5 per side"],
  "Bear hold":["Forearm plank","Elbows under shoulders, squeeze the glutes, flat back"],
  "Skater hops":["Lateral bench step-ups","Dumbbells in hand, step up sideways onto a bench, drive the free knee up, alternate sides"],
  "Lateral bounds to stick":["Lateral bench step-ups","Dumbbells in hand, step up sideways onto a bench, drive the free knee up, alternate sides"]};
function gymStep(st){
  if (!Array.isArray(st)) return st;
  if (st[0]==="rounds") return [st[0], st[1], st[2].map(gymStep)];
  const ni = st[0]==="n2" ? 1 : 2, sw = GYM_STEP[st[ni]], out = st.slice();
  if (sw){ out[ni] = sw[0]; if (st[ni]!=="Attack-position hold" || /^Feet about/.test(st[ni+1]||"")) out[ni+1] = sw[1]; }
  // a timed move swapped for a weighted rep move logs reps and weight instead of running a clock
  if (sw && sw[2] && st[0]==="w") return ["nl", sw[0], sw[1], sw[2]];
  if (typeof out[ni+1]==="string") out[ni+1] = out[ni+1].replace(/\bcouch\b/g, "bench");
  if (typeof out[ni]==="string") out[ni] = out[ni].replace(/\bcouch\b/g, "bench");
  return out;
}
const gymFin = f => Object.assign({}, f, {title: f.title.replace(/Attack[- ]Position Hold|Attack Hold/g, "Dumbbell RDL Hold").replace(/Bear Crawl/g, "Renegade Row").replace(/Bear Hold/g, "Forearm Plank"), steps: f.steps.map(gymStep)});
const MAINT = {
  AC:{name:"Legs and Posterior Chain", blurb:"In-season: A and C stations mixed, Phase 2 moves, 2 sets.",
      st:[W.A.st[0],W.C.st[0],W.A.st[2],W.C.st[2]], fin:{title:W.A.fin[1].title+", then hanging leg raises", steps:W.A.fin[1].steps.concat([["n2","Hanging straight-leg raises","From the bar, legs straight, raise to hip height, 2s pause at the top, lower slowly. No swing","6–8 reps"]])}},
  B:{name:"Upper Body and Grip", blurb:"In-season: Phase 2 moves, 2 sets.", st:W.B.st, fin:W.B.fin[1]}
};
// Weekly on-bike skills session: two drills per 2-week block.
const SK = (name, detail, target) => ({name, detail, target});
const SKILLS = {
  1:{where:"Parking lot, cul-de-sac or grass field. Bring 6 to 10 cones.", blocks:[
    [SK("Attack position and bike-body separation","Ride slowly, push the bike side to side and fore-aft under you, head level","5 × 30s"),
     SK("Braking stops","Stop at a cone line: front brake only, then rear only, then both. Low, heels down, eyes up","3 rounds of each")],
    [SK("Lean-the-bike corners","Cones 15 paces apart in a square. Outside pedal down and loaded, inside arm extended, lean the bike more than your body, look at the exit","10 turns each way"),
     SK("Brake then turn","Brake hard to a cone while upright, release, then turn. No brakes mid-turn","10 reps")],
    [SK("Figure-8s and tight slalom","Two cones for the figure-8, then a 5 to 6 cone slalom about 4 paces apart. Open the hips to the exit; move cones closer as it gets easy","3 × 1 min"),
     SK("Wheel lifts","Front wheel lift (manual start), then small bunny hops over a cone laid on its side","10 of each")]]},
  2:{where:"Grass slope, pump track (indoor if wet), and trails when rideable.", blocks:[
    [SK("Slalom on a grass slope","6 to 8 cones as offset gates. Square hips at entry and exit, front-wheel pressure through the outside hand mid-turn","6 to 8 runs"),
     SK("Pump without pedalling","Pump track or rollers. Push down on backsides, light on faces. Count pedal strokes and need fewer","5 laps")],
    [SK("Smooth lean and release","Cones at entry, apex and exit. Build lean and pressure into the apex, release by the exit. Exit faster than you entered","10 turns each way"),
     SK("Curb and rolling drops","Roll off a curb or small ledge in attack position, let the bike drop away, stay centred. Progress to a small manual off it","10 reps")],
    [SK("Pump the turns","Heavy into the turn, light on the way out, so the turn makes speed","10 reps"),
     SK("Trail repeats","A 30 to 60s section with 3+ turns. Ride it 5 times, changing one thing each time","5 runs")]]},
  3:{where:"Local DH or bike park trails. Shuttle or push up so you're not exhausted. Snowed in? Repeat Phase 2 drills.", blocks:[
    [SK("High in, early exit","Cones mark your braking and turn-in points. Enter high, set up early, prioritise the exit","6 to 8 runs on one turn"),
     SK("Berms vs flat turns","Berms: feet up, bike loaded. Loose flat turns: weight forward, inside foot ready","6 of each")],
    [SK("Braking in rough terrain","Brake on the smooth patches before roots and rocks, let off over the rough. Hit roots square","6 to 8 runs"),
     SK("Section and link","Walk a 1 to 2 min section, pick lines, ride it in three parts, then link it","3 parts, then full")],
    [SK("Race-run sims","2 or 3 timed full runs at race pace. Compare times and film them","2 to 3 runs"),
     SK("Practice-day routine","Track walk, sighting laps at 70%, then 2 faster runs. One change per run","Full routine")]]}
};
// Vision block: opens every skills session, rotates every 2 weeks.
const VISION_DRILLS = [
  SK("Figure-8, Eyes on the Next Cone","Two cones 6 to 8 paces apart. Before you reach one cone, your eyes are already on the next. Eyes first, then head, then hips","3 × 1 min"),
  SK("Slalom, Eyes Two Cones Ahead","5 or 6 cones about 4 paces apart. Look two cones ahead, never at the cone you're passing","6 runs"),
  SK("Spot the Landing","Tennis ball on the landing of a curb or small drop, a cone 5 m past it. Eyes on the ball before take-off, then up to the cone as you land","10 reps")];
function skillsFor(ctx){
  if (ctx.phase==="M"){ if (!["spring","summer","build","lighter","raceB"].includes(ctx.block)) return null; const cw = (ctx.wk||0) - (Store.settings.offset||0); return {where:SEASON_SKILLS.where, drills:SEASON_SKILLS.blocks[Math.floor(cw/2)%3], vision:VISION_DRILLS[Math.floor(cw/2)%3], starts:1, season:1}; }
  const ph = SKILLS[ctx.phase], bi = Math.floor((ctx.week-1)/2); return {where:ph.where, drills:ph.blocks[bi], vision:VISION_DRILLS[bi%3], starts: ctx.phase===3 ? 1 : 0};
}
const SKILLS_DEF = {name:"Skills Session", blurb:"On the bike, 30 to 45 min, on a non-strength day (Sat or Sun). Ride it fresh."};
const ivClimb = () => Store.settings.ivClimb || "your solo interval climb";
const INTERVALS = {name:"Interval Commute", get blurb(){ return `One commute a week from program week 6: race-sim efforts on ${ivClimb()} in Eco or Off. Never go hard with a passenger on board.`; }};
const IV_SAFE = "Never go hard with a passenger on board. Standing-start sprints are for the bike park or trails, not traffic.";

const BENCH = [
  {k:"pushups",name:"Max Push-Ups",sub:"Chest to fist height",unit:"reps"},
  {k:"pullups",name:"Max Pull-Ups",sub:"Clean reps, assisted counts",unit:"reps",bar:1},
  {k:"hang",name:"Dead Hang",sub:"Max time",unit:"s",timed:1,bar:1},
  {k:"broad",name:"Broad Jump",sub:"Best of 3, stick the landing",unit:"cm"},
  {k:"attack",name:"Attack-Position Hold",sub:"Time until form breaks",unit:"s",timed:1},
  {k:"bridge",name:"Single-Leg Glute Bridge",sub:"Max reps, weaker side",unit:"reps"},
  {k:"plank",name:"Side Plank",sub:"Max time, weaker side",unit:"s",timed:1},
  {k:"slsqL",name:"Single-Leg Squat to Couch, Left",sub:"Max controlled reps",unit:"reps"},
  {k:"slsqR",name:"Single-Leg Squat to Couch, Right",sub:"Max controlled reps",unit:"reps"}];
function legGap(){ const b = Store.benchmarks.filter(x=>x.slsqL!=null && x.slsqL!=="" && x.slsqR!=null && x.slsqR!=="").sort((a,b)=>(a.date||"").localeCompare(b.date||"")).pop(); if (!b) return null; const L = Number(b.slsqL), R = Number(b.slsqR), hi = Math.max(L,R); if (!hi) return null; const gap = Math.abs(L-R)/hi*100; return gap > 20 ? {gap:Math.round(gap), weak: L<R ? "left" : "right", L, R} : null; }

