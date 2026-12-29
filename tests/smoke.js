// Smoke test: boots the app with generic sample data, opens every tab, crew page and sheet,
// round-trips a backup, and fails on any page error. Run: node tests/smoke.js
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const TYPES = {".html":"text/html",".js":"text/javascript",".css":"text/css",".png":"image/png",".webmanifest":"application/manifest+json",".json":"application/json"};
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, {"Content-Type": TYPES[path.extname(p)] || "application/octet-stream"}); fs.createReadStream(p).pipe(res);
});
const SAMPLE = fs.readFileSync(path.join(__dirname, "sample-data.json"), "utf8");
const OPENERS = [
  ["openSettings"], ["openDaily"], ["openActivity", {}], ["openActivity", {w:"X", act:"park"}], ["openCommute", {}],
  ["openPreview", "A"], ["openPreview", "B"], ["openPreview", "C"], ["openBench"], ["openBike"], ["openBike", "t-b1"], ["openCrash"],
  ["openRace", "t-r1"], ["openRace", "t-r0"], ["openRaceEdit"], ["openRaces"], ["openGoals"], ["openRGoal"], ["openNiggle"], ["openNiggle", "t-n1"],
  ["openChecklist"], ["openAssess"], ["openTools"], ["openSkillsPicker"], ["openEvidence"], ["openCafTrial"],
  ["openReset"], ["openBreath", "box"], ["openSetupTest", "t-b1"], ["openLinePlan"], ["openRtr"], ["openMove", "A", "@D+1"], ["openWeekly"], ["openWeekly", -1], ["openHabit", "water"], ["openHabit", "wake"], ["openHabit", "str"], ["openAddHabit"], ["openBonus", "BC"], ["openBonus", "BU"]
];
let failures = [];
// privacy: personal words must never reach this public repo. The list lives outside the repo; point PR_PRIVATE_WORDS at it (one word or phrase per line).
if (process.env.PR_PRIVATE_WORDS) {
  const words = fs.readFileSync(process.env.PR_PRIVATE_WORDS, "utf8").split("\n").map(w => w.trim().toLowerCase()).filter(w => w && !w.startsWith("#"));
  const walk = d => fs.readdirSync(d, {withFileTypes:true}).flatMap(e => e.name.startsWith(".git") && e.name !== ".github" || e.name === "node_modules" ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(ROOT).filter(f => !/\.(png|jpg|webp)$/.test(f))) { const t = fs.readFileSync(f, "utf8").toLowerCase(); for (const w of words) if (t.includes(w)) failures.push(`private word in ${path.relative(ROOT, f)}`); }
}
// a function defined in two files silently replaces the first one, so names must be unique
{ const seen = {}; for (const f of fs.readdirSync(path.join(__dirname, "../js"))) for (const m of fs.readFileSync(path.join(__dirname, "../js", f), "utf8").matchAll(/^(?:async )?function ([\w$]+)/gm)) { if (seen[m[1]]) failures.push(`${m[1]} defined in ${seen[m[1]]} and ${f}`); seen[m[1]] = f; } }
(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/index.html`;
  const browser = await chromium.launch();
  for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: {width: 412, height: 915}, colorScheme: scheme });
    await ctx.addInitScript(() => { window.PR_TEST = 1; });
    const page = await ctx.newPage();
    const app = (fn, arg) => page.evaluate(([src, a]) => window.PR_EVAL(`(${src})`)(a), [fn.toString(), arg]);
    const errs = []; page.on("pageerror", e => errs.push(e.message));
    page.on("console", m => { if (m.type() === "error" && !/fonts\.g|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    const step = async (name, fn) => { const n = errs.length; try { await fn(); await page.waitForTimeout(120); } catch (e) { errs.push(e.message); } if (errs.length > n) failures.push(`[${scheme}] ${name}: ${errs.slice(n).join(" | ")}`); };
    await page.goto(url); await page.waitForFunction(() => window.PR_EVAL && window.PR_EVAL("Store.ready"));
    // seed sample data through the app's own restore path, with dates relative to today
    await step("seed", () => app(async raw => {
      const t = new Date(); const d = s => ymd(addDays(t, Number(s)));
      const b = JSON.parse(raw.replace(/"@D([+-]\d+)"/g, (_, n) => JSON.stringify(d(n))));
      COLLS.forEach(cn => (b[cn]||[]).forEach(x => { if (x.wk === "@WK") x.wk = wkOfDate(x.date); }));
      pendingRestore = b; await doRestore("replace");
    }, SAMPLE));
    await page.reload(); await page.waitForFunction(() => window.PR_EVAL && window.PR_EVAL("Store.ready"));
    await step("boot", async () => { const n = await app(() => Store.sessions.length); if (n < 3) throw new Error("sample data did not persist"); });
    await step("rated avoid habit", async () => {
      const got = await app(async () => {
        const keep = {habits: Life.habits, days: Life.days, rates: Life.rates}, d = n => ymd(addDays(parseYmd(todayKey()), n)), out = [];
        Life.habits = [{k:"tav", t:"Sample", tg:7, avoid:1, rate:1, since:d(-9)}]; Life.days = {[d(-20)]:{tav:1}, [d(-4)]:{tav:1}}; Life.rates = {[d(-20)]:{tav:2}, [d(-4)]:{tav:4}};
        const s = hsData(Life.habits[0], moDays(0)), html = habStatsHtml("tav");
        out.push(lifeSlip(d(-4), "tav"), lifeDone(d(-4), "tav"), lifeDone(d(-3), "tav"), s.since, s.longest, s.avgR, /Best Streak/.test(html) && /<svg[^>]*aria-label="Ratings"/.test(html));
        out.push([-3,-2,-1,0].map(n => slipGold(d(n), "tav") ? 1 : 0).join(""));
        const it = wkItems().find(x => x.k==="tav"); out.push((wkDrawer(d(-4), it).match(/data-wkx="rate"/g)||[]).length);
        delete Life.habits[0].avoid; out.push(lifeDone(d(-4), "tav"), lifeDone(d(-3), "tav"));
        Object.assign(Life.habits[0], {avoid:1}); delete Life.habits[0].rate; out.push(lifeSlip(d(-4), "tav"), />Streak</.test(habStatsHtml("tav")));
        Object.assign(Life, keep); return out.join();
      });
      if (got !== "true,false,true,4,16,3,true,1110,5,true,false,false,true") throw new Error(got);
    });
    await step("audit rules", () => app(() => {
      // Strength counts planned workouts: a repeat of B on another day is not a new one; Heavy Week needs 3 earlier weeks; week streaks show from 2
      const keep = Store.sessions.slice(), mon = monOfYmd(todayKey()), d1 = ymd(addDays(parseYmd(mon), 1)), d2 = ymd(addDays(parseYmd(mon), 2));
      Store.sessions = keep.filter(s => !(isStrength(s) && s.date >= mon)).concat([{w:"B", date:mon, savedAt:1}, {w:"B", date:d1, savedAt:2}, {w:"C", date:d2, savedAt:3}]);
      const got = [strDay(mon), strDay(d1), strDay(d2)].join();
      const wk = 2; Store.sessions = [{wk:1, w:"A", dur:600, savedAt:1}, {wk:2, w:"A", dur:6000, savedAt:2}];
      const hv = heavyWeek(wk).heavy;
      Store.sessions = keep;
      if (got !== "true,false,true") throw new Error(`strDay ${got}`);
      if (hv) throw new Error("Heavy Week fired with one earlier week");
      if (habStreak({tg:3, on: () => false, g:"Training"})) throw new Error("empty streak");
    }));
    for (const t of ["today", "weekly", "life", "cal", "race"]) await step(`tab ${t}`, () => page.click(`#tab-${t}`));
    for (const r of ["wk", "4wk"]) await step(`progress ${r}`, () => app(r => { tab = "log"; logSub = "progress"; progRange = r; render(); }, r));
    await step("progress season", async () => {
      // one home per number: Race = races + crew; DH bike + streaks on Monthly; testing on Trainer; plan bar on Plan
      await app(() => { tab = "race"; render(); }); const rt = await page.textContent("main"); for (const w of ["Benchmarks", "Streaks", "Power Test"]) if (rt.includes(w)) throw new Error(`${w} should not be on Race`);
      await app(() => { tab = "race"; render(); }); if (!(await page.$(".nrcard .nrflag[data-act=races]")) || !(await page.$(".bfcard"))) throw new Error("Race HQ cards missing"); await page.click('[data-act="plunder"]'); await page.waitForTimeout(200); const mt = await page.textContent(".sheet"); for (const w of ["Plunder", "Crew Rank", "Patches", "Park Day Punch Card", "Streaks"]) if (!mt.includes(w)) throw new Error(`${w} missing on Plunder`); await app(() => closeOverlay());
      await app(() => { tab = "team"; teamRole = "trainer"; render(); }); const tt = await page.textContent("main"); for (const w of ["Benchmarks", "Power Test"]) if (!tt.includes(w)) throw new Error(`${w} missing on Trainer`); for (const w of ["Rider Skills", "Timed Test Runs", "POV Study"]) if (tt.includes(w)) throw new Error(`${w} should not be on Trainer`);
      await app(() => { tab = "team"; teamRole = "scout"; render(); }); const ht = await page.textContent("main"); for (const w of ["Rider Skills", "Skills Session", "POV Study", "Line Plans", "Timed Test Runs", "Track Library"]) if (!ht.includes(w)) throw new Error(`${w} missing on the skills crew page`);
      await app(() => { tab = "team"; teamRole = "coach"; render(); }); if (await page.$("main .recap")) throw new Error("Head Coach should link to Weekly, not copy the recap");
      await app(() => { teamRole = null; tab = "cal"; planView = "week"; render(); });
      if (await page.$(".plegend")) throw new Error("legend should be gone");
      await app(() => { closeOverlay(); openHabit("water"); }); if (!(await page.$("#hpbox .hscard"))) throw new Error("Habit page should show its stats card"); await app(() => closeOverlay());
      const nf = await page.$$eval(".pflag", e => e.length), nr = await app(() => racesSorted().filter(r => r.date >= ymd(START)).length);
      if (nf !== nr) throw new Error(`race flags ${nf} vs races ${nr}`);
      await page.click(".pline button:nth-child(2)"); if (!(await page.textContent("#pinfo")).startsWith("Phase 2 · Strength")) throw new Error("tap a phase should name it"); });
    await step("past-day check-in", async () => {
      const [y, t, lo] = await app(async () => { const y = ymd(addDays(new Date(), -1)); const ex = dailyFor(y); await Store.put("daily", Object.assign({}, ex||{}, {id: ex ? ex.id : "d"+y.replace(/-/g,""), date:y, water:1750, vit:true})); return [y, todayKey(), ymd(addDays(new Date(), -7))]; });
      await app(() => { closeOverlay(); openDaily(); });
      if (await page.$(".dqtoday")) throw new Error("Back To Today should hide on today");
      if (!(await page.$eval('.dqnav [aria-label="Next day"]', b => b.disabled))) throw new Error("next should be off on today");
      await page.click('.dqnav [aria-label="Previous day"]');
      if ((await page.getAttribute('[data-act="savedaily"]', "data-d")) !== y) throw new Error("prev arrow should open yesterday");
      if (!(await page.$(".dqtoday"))) throw new Error("Back To Today missing on a past day");
      await app(() => { overlay._daily.bed = "23:00"; overlay._daily.wake = "06:45"; overlay._daily.energy = 4; });
      await app(() => dqAutosave()); await page.waitForTimeout(150);
      const d = await app(y => dailyFor(y), y);
      if (d.water !== 1750 || !d.vit || d.bed !== "23:00" || d.energy !== 4) throw new Error("past-day save lost or missed data: " + JSON.stringify(d));
      await page.click("#dq-sick"); await page.waitForTimeout(150);
      if (!(await app(y => !!dailyFor(y).sick, y))) throw new Error("Sick tap should save on the day");
      await app(lo => { closeOverlay(); openDaily(lo); }, lo);
      if (!(await page.$eval('.dqnav [aria-label="Previous day"]', b => b.disabled))) throw new Error("prev should stop at 7 days back");
      await page.click(".dqtoday");
      if ((await page.getAttribute('[data-act="savedaily"]', "data-d")) !== t) throw new Error("Back To Today should open today");
      await app(() => { closeOverlay(); tab = "log"; logSub = "progress"; progRange = "wk"; progWk = null; render(); });
      if (await page.$(".recap .daytap")) throw new Error("check-in results should be on Life, not Progress");
      await app(() => closeOverlay());
    });
    await step("log list", () => app(() => { tab = "cal"; planView = "history"; render(); if (!document.querySelector("main .hist, main .empty")) throw new Error("history list missing"); }));
    for (const r of ["coach", "tm", "trainer", "scout", "mech", "fuel", "psych"]) await step(`crew ${r}`, () => app(k => { tab = "team"; teamRole = k; render(); }, r));
    await app(() => { tab = "today"; render(); });
    for (const [fn, ...args] of OPENERS) { await step(`sheet ${fn}(${args.map(a => JSON.stringify(a)).join(",")})`, () => app(([fn, args]) => {
      const t = new Date(); args = args.map(a => typeof a === "string" && a.startsWith("@D") ? ymd(addDays(t, Number(a.slice(2)))) : a);
      if (typeof eval(fn) !== "function") throw new Error(`${fn} missing`);
      closeOverlay(); return eval(fn)(...args);
    }, [fn, args]));
    if (process.env.SHOTS) { await page.waitForTimeout(150); await page.screenshot({path: path.join(process.env.SHOTS, `${scheme}-sheet-${fn}-${args.join('_').replace(/[^A-Za-z0-9_-]/g,'')}.png`)}); } }
    await app(() => closeOverlay());
    // backup round-trip: what a backup file holds restores to the same log
    await step("backup round-trip", () => app(async () => {
      const before = JSON.stringify(COLLS.map(cn => (Store[cn]||[]).map(x => x.id).sort()));
      const file = JSON.parse(JSON.stringify(await backupData()));
      pendingRestore = JSON.parse(JSON.stringify(file)); await doRestore("replace");
      const afterReplace = JSON.stringify(COLLS.map(cn => (Store[cn]||[]).map(x => x.id).sort()));
      if (afterReplace !== before) throw new Error("replace changed the log");
      pendingRestore = file; await doRestore("merge");
      const afterMerge = JSON.stringify(COLLS.map(cn => (Store[cn]||[]).map(x => x.id).sort()));
      if (afterMerge !== before) throw new Error("merge duplicated or lost items");
    }));
    await step("crash causes route to the crew; ride confidence saves with the ride", async () => {
      const r = await app(async () => { closeOverlay(); openCrash(); $("#cr-what").value = "Washed out"; overlay.querySelector('[data-cause]').click();
        const nT = Store.todos.length; $("#crashform").requestSubmit(); await new Promise(r => setTimeout(r, 300));
        const cr = Store.crashes.slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0))[0];
        const out = [(cr.cause||[]).length, Store.todos.length > nT];
        closeOverlay(); openActivity({w:"X", act:"trail"}); const c3 = overlay.querySelector('#ac-conf [data-v="3"]'); if (c3) c3.click();
        const n = Store.sessions.length; $("#actform").requestSubmit(); await new Promise(r => setTimeout(r, 300));
        const s = Store.sessions.slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0))[0]; out.push(Store.sessions.length > n, s && s.conf);
        closeOverlay(); return out; });
      if (r[0] !== 1 || !r[1] || !r[2] || r[3] !== 3) throw new Error(`crash/confidence hooks ${r}`);
    });
    await step("merging an old backup runs the data updates it missed", async () => {
      const r = await app(async () => { const keep = JSON.parse(JSON.stringify(await backupData()));
        try { pendingRestore = {app:"dh-offseason-tracker", version:3, exportedAt:new Date().toISOString(), settings:{offset:0}, sessions:[],
            bikes:[{id:"old-b1", name:"Old Bike", setup:{forkReb:7}, savedAt:1}], setups:[{id:"old-x", bikeMatch:"([bad", vals:{}}]};
          await doRestore("merge"); const b = Store.bikes.find(x => x.id==="old-b1"); return [b && b.setup.forkLSR, b && ("forkReb" in b.setup), !!b && !!(b.make || b.nickname || b.model)];
        } finally { pendingRestore = keep; await doRestore("replace"); } });
      if (r[0] !== 7 || r[1] || !r[2]) throw new Error(`old backup not updated ${r}`);
    });
    await step("Program Start moves the plan and moves back", async () => {
      const r = await app(async () => { const wk0 = Store.sessions.map(s => s.wk).join(); const next = ymd(addDays(new Date(), 30));
        await setProgStart(next); const moved = [ymd(START), (START.getDay()), Store.sessions.every(s => !s.date || s.date >= ymd(START) || s.wk === -1), current().before, RESTART_WK];
        await setProgStart(ymd(START_DEFAULT)); return [...moved, Store.settings.progStart || null, ymd(START) === ymd(START_DEFAULT), Store.sessions.map(s => s.wk).join() === wk0]; });
      if (r[1] !== 1 || !r[2] || !r[3] || r[4] !== 0 || r[5] !== null || !r[6] || !r[7]) throw new Error(`program start ${r}`);
    });
    await step("a failed save shows Not Saved, and clears on the next good save", async () => {
      const r = await app(async () => { const si = IDB.set, ls = Storage.prototype.setItem;
        IDB.set = () => Promise.reject(new Error("test")); Storage.prototype.setItem = () => { throw new Error("test"); };
        try { await Store.setSettings({}); } finally { IDB.set = si; Storage.prototype.setItem = ls; }
        const bad = [$("#sync").classList.contains("fail"), $("#sync").textContent];
        await Store.setSettings({}); return [...bad, $("#sync").classList.contains("fail")]; });
      if (!r[0] || !/Not Saved/.test(r[1]) || r[2]) throw new Error(`save status ${r}`);
    });
    await step("your own habit group: add, sort after Life, rename, delete back to Life", async () => {
      const r = await app(async () => { const keep = JSON.parse(JSON.stringify(Life.data()));
        try { Life.habits.push({k:"htg", t:"Group Test", tg:2}); closeOverlay(); openHabit("htg");
          document.querySelector('[data-hp="gnew"]').click(); $("#hp-gnew").value = "Crew Two"; document.querySelector(".hpgadd").requestSubmit(); await new Promise(r => setTimeout(r, 200));
          const g = lifeGroup(lifeHabit("htg").g), its = wkItems().map(x => x.g), out = [!!g, its.indexOf(g && g.k) > its.indexOf("Life") && its.indexOf("Training") === 0, g && groupName(g.k)];
          closeOverlay(); openWeekly(); out.push([...document.querySelectorAll(".wkghead .label")].some(x => /crew two/i.test(x.textContent)));
          closeOverlay(); openAddHabit(); document.querySelector('[data-hp="gdel"]').click(); await new Promise(r => setTimeout(r, 200));
          out.push(habGroup("htg"), Life.groups.length); return out;
        } finally { closeOverlay(); document.querySelectorAll(".toast").forEach(x => x.remove()); Object.assign(Life, {habits:keep.habits, groups:keep.groups}); await Life.save(); } });
      if (!r[0] || !r[1] || r[2] !== "Crew Two" || !r[3] || r[4] !== "Life" || r[5] !== 0) throw new Error(`habit groups ${r}`);
    });
    await step("version matches sw.js", async () => { const v = await app(() => APP_VERSION); const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").match(/VERSION = "([^"]+)"/)[1]; if (v !== sw) throw new Error(`app ${v} vs sw.js ${sw}`); });
    await step("delete then undo", () => app(async () => {
      const id = Store.sessions[0].id; await Store.del("sessions", id);
      if (Store.sessions.some(x => x.id === id)) throw new Error("not deleted");
      const b = document.querySelector(".toastbtn"); if (!b) throw new Error("no Undo button"); b.click(); await new Promise(r => setTimeout(r, 300));
      if (!Store.sessions.some(x => x.id === id)) throw new Error("undo did not bring it back");
    }));
    await step("plan shift keeps this week's sessions", () => app(async () => {
      const today = ymd(new Date()); await Store.put("sessions", {id:"t-shift", w:"B", date:today, wk:current().wk, dur:600});
      await shiftPlan(-1); const s = Store.sessions.find(x => x.id === "t-shift");
      if (s.wk !== current().wk) throw new Error(`session in week ${s.wk}, screen shows week ${current().wk}`);
      await shiftPlan(0); if (Store.sessions.find(x => x.id === "t-shift").wk !== current().wk) throw new Error("shift back failed");
      if ((await safetyCopies()).length < 2) throw new Error("no safety copies saved");
      await Store.del("sessions", "t-shift", {quiet:1});
    }));
    await step("settings lists safety copies", () => app(async () => { openSettings(); await new Promise(r => setTimeout(r, 300)); if (!document.querySelector('#snaplist [data-act="snaprestore"]')) throw new Error("no copies listed"); closeOverlay(); }));
    if (process.env.SHOTS) for (const t of ["today", "weekly", "life", "cal", "race"]) { await page.click(`#tab-${t}`); await page.waitForTimeout(300); await page.screenshot({path: path.join(process.env.SHOTS, `${scheme}-${t}.png`), fullPage: true}); }
    await step("season blocks: B races train through, 7-week A block", () => app(() => {
      const keep = Store.races; const sun = w => ymd(addDays(START, w*7+6));
      Store.races = [{id:"b1", name:"B1", date:sun(30), days:1, pri:"B"}, {id:"b2", name:"B2", date:sun(36), days:1, pri:"B"}, {id:"a1", name:"A1", date:sun(40), days:1, pri:"A"}];
      const got = {}; for (let w=29; w<=41; w++) got[w] = seasonWeek(w).block; Store.races = keep;
      const want = {30:"raceB", 31:"summer", 32:"summer", 33:"build", 34:"build", 35:"build", 36:"raceB", 37:"build", 38:"lighter", 39:"taper", 40:"race", 41:"recover"};
      const bad = Object.entries(want).filter(([w, b]) => got[w] !== b); if (bad.length) throw new Error(JSON.stringify({bad, got}));
    }));
    await step("Gravity Ride: any bike off-season, race bike in season", () => app(() => {
      const other = Store.bikes.find(b => b.id !== (mainBike()||{}).id); if (!other) throw new Error("sample needs two bikes");
      let sw = 0; while (planAt(sw).phase !== "M") sw++;
      const keep = Store.sessions; const mk = wk => ({id:"t-g"+wk, w:"X", act:"trail", wk, date:"2026-01-01", dur:5400, bike:other.id});
      try {
        Store.sessions = keep.filter(s => s.wk !== 0 && s.wk !== sw).concat([mk(0), mk(sw)]);
        if (!rideDone(0)) throw new Error("off-season ride on another bike did not count");
        if (rideDone(sw)) throw new Error("in-season ride on another bike counted");
      } finally { Store.sessions = keep; }
    }));
    await step("gym version of every workout", () => app(async () => {
      await Store.setSettings({gym: true});
      try {
        for (const phase of [1, 2, 3]) for (const L of ["A", "B", "C"]) {
          const ctx = {phase, week: 2, wk: (phase-1)*6+1, gym: true}; const def = workoutDef(L, ctx);
          def.st.forEach(st => { const mv = moveFor(st, ctx); if (!mv || !mv.move) throw new Error(`no gym move for ${st.k} phase ${phase}`); });
          if (!finFor(L, ctx)) throw new Error(`no finisher for ${L}`);
        }
        if (moveFor(W.B.st[1], {phase: 2, week: 2, gym: true}).move !== "Lat pulldown") throw new Error("gym B2 not used");
        if (moveFor(W.B.st[1], {phase: 2, week: 2}).move === "Lat pulldown") throw new Error("gym move shown at home");
        for (const phase of [1, 2, 3, "M"]) for (const L of (phase === "M" ? ["AC", "B"] : ["A", "B", "C"])) {
          const names = buildSteps(L, {phase, week: 2, wk: 20, sets: 2, msets: 2, gym: true}).map(x => x.name || "").join("|");
          if (/pull-up|hang|from the bar/i.test(names)) throw new Error(`gym ${L} phase ${phase} needs a bar: ${names.match(/[^|]*(pull-up|hang|from the bar)[^|]*/i)[0]}`);
        }
        openPreview("B"); if (!overlay.querySelector('[data-act="where"][data-v="gym"][aria-pressed="true"]')) throw new Error("Home / Gym switch missing");
        closeOverlay();
      } finally { await Store.setSettings({gym: false}); }
    }));
    await step("Team Manager page holds the jobs", () => app(async () => {
      await Store.put("todos", {id:"t-tm-old", role:"coach", text:"Old Coach Job", savedAt:1});
      try {
        tab = "team"; teamRole = "tm"; render(); if (!view.textContent.includes("Old Coach Job")) throw new Error("job missing on Team Manager");
        teamRole = "coach"; render(); if (view.textContent.includes("Old Coach Job")) throw new Error("job still on Head Coach");
      } finally { Store.todos = Store.todos.filter(t => t.id !== "t-tm-old"); await Store.saveLocal(); teamRole = null; }
    }));
    await step("season phases 4 to 9 from the races", () => app(async () => {
      const keep = Store.races, kh = Store.settings.headline, koff = Store.settings.offset;
      const day = w => ymd(addDays(START, w*7 + 5));
      Store.races = [{id:"t-b1", name:"Test B One", venue:"Bee One", date:day(28), pri:"B"}, {id:"t-b2", name:"Test B Two", venue:"Bee Two", date:day(32), pri:"B"}, {id:"t-a", name:"Test A", venue:"Ay", date:day(40), pri:"A"}];
      Store.settings.headline = "t-a"; Store.settings.offset = 0;
      try {
        const ps = seasonPhases(), ks = ps.map(p => p.k).join(",");
        if (ks !== "spring,race,summer,race,block,taper,rec") throw new Error(`phases ${ks}`);
        if (ps[0].n !== 4 || ps[0].from !== 18 || ps[0].to !== 27) throw new Error("Spring Build span");
        if (ps.find(p => p.k==="block").name !== "Ay Block" || ps.find(p => p.k==="block").len !== 6 || ps.find(p => p.k==="taper").len !== 2) throw new Error("A block or taper");
        if (seasonWeek(21).sets !== 2 || seasonWeek(20).sets !== 3) throw new Error("lighter 4th week in Spring Build");
        if (gravPark(27) || gravPark(28) || !gravPark(29)) throw new Error("Gravity Ride DH mode should start the week after the first race");
        if (!/^Phase 8 · Ay Block · Week 3 of 6$/.test(planLabel(planAt(35)))) throw new Error(`label ${planLabel(planAt(35))}`);
      } finally { Store.races = keep; Store.settings.headline = kh; Store.settings.offset = koff; }
    }));
    await step("restart: Week 1 again in the second calendar week, Phase 2 keeps its dates", () => app(async () => {
      const ws = [0,1,2,3,4,5,6].map(w => planAt(w)), lbl = ws.map(p => `${p.phase}.${p.n}.${p.week}${p.deload?"d":""}`).join(" ");
      if (lbl !== "1.1.1 1.1.1 1.2.2 1.3.3 1.4.4 1.5.6d 2.1.1") throw new Error(`weeks ${lbl}`);
      if (wkLabel(planAt(5)) !== "Phase 1, Week 5" || planLabel(planAt(1)) !== "Phase 1, Week 1") throw new Error("week labels");
    }));
    await step("logs before the start count for no week; done sessions show on their own day", () => app(async () => {
      const keep = Store.sessions.slice(), pre = ymd(addDays(START, -1));
      try {
        Store.sessions = keep.filter(s => s.wk !== 0).concat([{id:"t-pre", w:"X", act:"trail", wk:0, date:pre, dur:3600}]);
        if (!rideDone(0)) throw new Error("setup: ride should count before the fix");
        await fixPreStart();
        if (rideDone(0)) throw new Error("a ride before the start still counts for week 1");
        if (wkOfDate(pre) !== -1) throw new Error("new logs before the start get a program week");
        const it = {L:"A", wk:0}; Store.sessions.push({id:"t-a0", w:"A", wk:0, date:ymd(START)});
        if (!doneElsewhere(it, ymd(addDays(START, 1))) || doneElsewhere(it, ymd(START))) throw new Error("done workout should show on the day it was logged");
      } finally { Store.sessions = keep; await Store.saveLocal(); }
    }));
    await step("only meditation counts toward the Meditation habit", () => app(async () => {
      const keep = (Store.mind||[]).slice(), t = todayKey();
      try {
        Store.mind = [{id:"m1", date:t, type:"breath", min:3}, {id:"m2", date:t, type:"imagery", min:8}];
        const c = current();
        if (medWeek(c).length !== 0) throw new Error("breathing counted as meditation");
        Store.mind.push({id:"m3", date:t, type:"happier", min:10});
        if (medWeek(c).length !== 1) throw new Error("Happier session should count");
        if (document.querySelector('[data-k="happier"]') || renderLife.toString().includes("Happier")) throw new Error("Happier button should be gone");
        const g = habitGrid(monWeek(0), "life"); if (!g.includes(">Meditation<") || g.includes(">Mind<")) throw new Error("Habits row should read Meditation");
      } finally { Store.mind = keep; await Store.saveLocal(); }
    }));
    await step("Lights Out habit is gone", async () => {
      const r = await app(() => { const days = monWeek(0); return [typeof lightsOut, habitGrid(days, "life").includes("Lights Out"), wkItems().some(it => it.t==="Lights Out"), TG_ROWS.some(x => x.k==="lights")]; });
      if (r.join() !== "undefined,false,false,false") throw new Error(`lights out still showing ${r}`);
    });
    await step("habit targets live on each Habit page", async () => {
      await app(() => { tab = "log"; logSub = "progress"; render(); });
      if (await page.$('[data-act="habtg"]')) throw new Error("target steppers still on Progress");
      await app(() => openSettings());
      if (await page.$('[data-act="tgstep"]')) throw new Error("Targets should be gone from Settings");
      if (await page.$("#tgform")) throw new Error("Save form should be gone");
      const tap = async (k, d, n) => { for (let i=0;i<n;i++) await page.click(`[data-act="tgstep"][data-k="${k}"][data-d="${d}"]`); };
      await app(() => openHabit("ride")); await tap("ride", 1, 1); const s0 = await app(() => habTarget("str")); await app(() => openHabit("str")); await tap("str", 1, 1);
      await app(() => openHabit("wake")); await tap("bed", -1, 2); await tap("up", 1, 1);
      const v0 = await app(() => habTarget("vit")); await app(() => openHabit("vit")); await tap("vit", 1, 6 - v0); await app(() => openHabit("water")); await tap("waterL", 1, 2); await app(() => openHabit("med")); await tap("med", -1, 1);
      const r = await app(() => [habTarget("vit"), Store.settings.waterGoal, mindGoal(), habTarget("ride"), String(habTarget("vit")), habTarget("str"), habitGrid(monWeek(0)).includes(">Strength<") && !habitGrid(monWeek(0)).includes(">Water<"), sleepTargets().bed, sleepTargets().up]);
      await app(async () => { const ht = Object.assign({}, Store.settings.habitTargets); delete ht.vit; delete ht.ride; delete ht.str; await Store.setSettings({sleepTargets: {}, habitTargets: ht, waterGoal: 3000, mindGoal: 4}); closeOverlay(); });
      if (r[2] !== 3 || r[3] !== 2 || r[4] !== "6" || r[5] !== Math.min(7, s0 + 1) || !r[6] || r[7] !== "23:00" || r[8] !== "06:45") throw new Error(`steppers ${r}`);
      const mc = await app(() => mindCard.toString()); if (mc.includes("mindgoal")) throw new Error("meditation goal chips should live in Settings only");
      if (r[0] !== 6 || r[1] !== 3500) throw new Error(`targets not saved ${r}`);
    });
    await step("Water row shows exact 250 ml totals", async () => {
      const t = await app(async () => { const ds = todayKey(), ex = dailyFor(ds); await Store.put("daily", Object.assign({}, ex||{}, {id: ex ? ex.id : "d"+ds.replace(/-/g,""), date:ds, water:1250})); const h = weeklyRow(); await Store.put("daily", Object.assign({}, dailyFor(ds), {water: (ex||{}).water || 0})); return h; });
      if (!t.includes("1.25 of ")) throw new Error("water total rounded: " + t.slice(0, 200));
    });
    await step("rest days use the Rest Day Water target", async () => {
      const r = await app(() => { const days = Array.from({length:21}, (_,i) => ymd(addDays(new Date(), i))); const rest = days.find(isRestDay), train = days.find(k => plannedFor(parseYmd(k)).some(it => !it.opt)); return [rest, train, rest && waterGoal(rest), train && waterGoal(train)]; });
      if (!r[0] || !r[1] || r[2] !== 2500 || r[3] < 3000) throw new Error(`water goals ${r}`);
      await app(() => openHabit("water")); await page.click('[data-act="tgstep"][data-k="waterRestL"][data-d="-1"]');
      const g = await app(k => waterGoal(k), r[0]); await app(async () => { await Store.setSettings({waterRest: 2500}); closeOverlay(); });
      if (g !== 2250) throw new Error(`rest day stepper ${g}`);
    });
    await step("Life is the Monthly Alignment: 4 weeks, view only", async () => {
      await app(() => { closeOverlay(); tab = "life"; lifeMoOff = 0; render(); });
      const t = await page.textContent("main");
      for (const w of ["Monthly Alignment", "Training", "Habits", "Sleep", "Alignment", "DH-Bike Hours"]) if (!t.includes(w)) throw new Error(`${w} missing on Monthly Alignment`);
      if (await page.$('main [data-act="habday"], main [data-act="lifetap"], main [data-act="water"], main [data-act="mindlog"], main .habtile')) throw new Error("Life should be view only");
      if (t.includes("Mood PM")) throw new Error("one mood a day");
      if (!(await page.$('[data-act="lifemo"][data-d="1"][disabled]'))) throw new Error("next should be off now");
      await page.click('[data-act="lifemo"][data-d="-1"]');
      const r = await app(() => [lifeMoOff, document.querySelector("main").textContent.includes("Back To This Month")]);
      await page.click('[data-act="lifemo"][data-d="0"]'); const off = await app(() => lifeMoOff);
      if (r.join() !== "-1,true" || off !== 0) throw new Error(`months ${r} ${off}`);
      await app(() => { tab = "log"; logSub = "progress"; progRange = "4wk"; render(); });
      if (await page.$('[data-act="prange"][data-v="4wk"]')) throw new Error("Progress should drop 4 Weeks");
    });
    await step("Life rides in the one backup but stays off Today and the crew pages", async () => {
      const r = await app(async () => {
        const keepH = Life.habits.slice(), keepD = JSON.parse(JSON.stringify(Life.days)), keepN = JSON.parse(JSON.stringify(Life.notes)), t = todayKey();
        try {
          await mergeLife({app:"privateer-life", habits:[{k:"zz1", t:"Zebra Habit", tg:2}], notes:{[t]:{grateful:"zebra line"}}});
          await wkSetLife(t, "zz1", true);
          const on = lifeDone(t, "zz1");
          const bk = JSON.stringify(await backupData()); await safetyCopy("Test"); const snaps = JSON.stringify(await IDB.get("kv", "snaps"));
          tab = "today"; render(); const today = document.querySelector("main").innerHTML;
          let crew = ""; for (const k of ROLES.map(x => x.k)){ teamRole = k; tab = "team"; render(); crew += document.querySelector("main").innerHTML; } teamRole = null;
          crew += JSON.stringify(briefItems(current()));
          const leak = [today, crew].some(x => x.includes("Zebra") || x.includes("zebra")) || !bk.includes("Zebra Habit") || !snaps.includes("Zebra Habit");
          const water = today.includes('data-act="water"');
          await Life.load(); const kept = lifeHabit("zz1") && lifeDone(t, "zz1");
          return [on, leak, water, !!kept];
        } finally { Life.habits = keepH; Life.days = keepD; Life.notes = keepN; await Life.save(); }
      });
      if (r.join() !== "true,false,true,true") throw new Error(`life wall ${r}`);
    });
    await step("one backup file holds Life, and restoring it brings Life back", async () => {
      const r = await app(async () => {
        const keepH = Life.habits.slice(), keepD = JSON.parse(JSON.stringify(Life.days)), t = todayKey();
        try {
          Life.habits = [{k:"yy1", t:"Yak Habit", tg:2}]; Life.days = {[t]:{yy1:1}}; await Life.save();
          const b = JSON.parse(JSON.stringify(await backupData()));
          Life.habits = []; Life.days = {}; await Life.save();
          pendingRestore = b; await doRestore("merge");
          return [!!b.life, !!lifeHabit("yy1"), lifeDone(t, "yy1")];
        } finally { Life.habits = keepH; Life.days = keepD; await Life.save(); }
      });
      if (r.join() !== "true,true,true") throw new Error(`backup life ${r}`);
      const got = []; const on = d => got.push(d.suggestedFilename()); page.on("download", on);
      await app(() => doBackup()); await page.waitForTimeout(1000); page.off("download", on);
      if (got.length !== 1) throw new Error(`one backup file expected, got ${got}`);
    });
    await step("check-in saves as you tap and stays open", async () => {
      const keep = await app(() => JSON.stringify(dailyFor(todayKey())));
      await app(() => { closeOverlay(); openDaily(); });
      if (await page.isVisible('[data-act="savedaily"]')) throw new Error("Save button should be gone");
      await page.click('.scale[data-dq="stress"] [data-v="2"]'); await page.waitForTimeout(300);
      await page.fill("#dq-note", "autosave note"); await page.dispatchEvent("#dq-note", "change"); await page.waitForTimeout(300);
      const r = await app(() => { const d = dailyFor(todayKey()) || {}; return [d.stress, d.note, !!document.querySelector(".sheet")]; });
      await app(async k => { closeOverlay(); const o = JSON.parse(k), t = todayKey(); Store.daily = Store.daily.filter(x => x.date !== t); if (o) Store.daily.push(o); await Store.saveLocal(); }, keep);
      if (r.join() !== "2,autosave note,true") throw new Error(`autosave ${r}`);
    });
    await step("check-in streak forgives one missed day a week", async () => {
      const r = await app(async () => { const keep = Store.daily.slice();
        try { const t = new Date(); Store.daily = []; let skipped = 0;
          for (let i=1;i<=12;i++){ const d = addDays(t, -i); if ((d.getDay()+6)%7 === 2 && i > 1){ skipped++; continue; } Store.daily.push({id:"t"+i, date:ymd(d), bed:"23:00", wake:"07:00", energy:3, sore:3, stress:3, mood:3}); }
          return [dailyStreak(), 12 - skipped]; } finally { Store.daily = keep; } });
      if (r[0] !== r[1]) throw new Error(`streak should survive one miss a week: ${r}`);
    });
    await step("alignment arch: Sleep half, Feel half, streak needs both", async () => {
      const r = await app(() => [dqHalves({bed:"01:15"}), dqHalves({bed:"23:00", wake:"07:00", energy:3, sore:3, stress:3}), dqFull({bed:"23:00", wake:"07:00", energy:3, sore:3, stress:3, mood:3})].map(x => JSON.stringify(x)).join("|"));
      if (r !== '{"sleep":false,"feel":false}|{"sleep":true,"feel":false}|true') throw new Error(r);
      const s = await app(() => { const keep = Store.daily.slice(); try { Store.daily = [{id:"p1", date:ymd(addDays(new Date(), -1)), bed:"01:15"}]; return dailyStreak(); } finally { Store.daily = keep; } });
      if (s !== 0) throw new Error(`a one-field day should not count: ${s}`);
    });
    await step("sleep and weight targets live on Life, training targets in Settings", async () => {
      const r = await app(() => { const l = targetsList(true), s = targetsList(); return [l.includes("Race Weight") && l.includes("Bedtime") && l.includes("Wake Time"), s.includes("Race Weight") || s.includes("Bedtime"), s.includes("Strength")]; });
      if (r.join() !== "true,false,true") throw new Error(`targets ${r}`);
    });
    await step("Mini logs count and show half filled", async () => {
      const keep = await app(() => JSON.stringify({h:Life.habits, d:Life.days}));
      const r = await app(async () => { const t = todayKey(); Life.habits = [{k:"mm1", t:"Mini Habit", tg:2, when:"After Coffee"}]; Life.days = {}; await Life.save();
        await lifeMiniLog("mm1"); await medMiniLog("med"); tab = "life"; render(); openWeekly(0);
        const html = document.querySelector("main").innerHTML + document.querySelector("#overlay").innerHTML; closeOverlay();
        const res = [lifeDone(t, "mm1"), lifeMini(t, "mm1"), medMini(t), lifeCount("mm1", monWeek(0)), html.includes("linear-gradient"), html.includes("After Coffee"), /wkp[^"]*mini/.test(html)];
        Store.mind = Store.mind.filter(m => !(m.mini && m.date===t)); await Store.saveLocal(); return res; });
      await app(async k => { const o = JSON.parse(k); Life.habits = o.h; Life.days = o.d; await Life.save(); }, keep);
      if (r.join() !== "true,true,true,1,true,true,true") throw new Error(`mini ${r}`);
    });
    await step("rename a Life habit on its Habit page keeps its days", async () => {
      const keep = await app(() => JSON.stringify({h:Life.habits, d:Life.days}));
      await app(async () => { Life.habits = [{k:"rn1", t:"Long Name Day", tg:3}]; Life.days = {[todayKey()]:{rn1:1}}; await Life.save(); openHabit("rn1"); });
      await page.fill('.lifename[data-k="rn1"]', "Short"); await page.dispatchEvent('.lifename[data-k="rn1"]', "change"); await page.waitForTimeout(200);
      const r = await app(() => [lifeHabit("rn1").t, lifeDone(todayKey(), "rn1")]);
      await app(async k => { const o = JSON.parse(k); Life.habits = o.h; Life.days = o.d; await Life.save(); }, keep);
      if (r.join() !== "Short,true") throw new Error(`rename ${r}`);
    });
    await step("Habit page: add, group, rename and hide habits", async () => {
      const keep = await app(() => JSON.stringify({h:Life.habits, m:Store.settings.habMeta||{}}));
      await app(() => { closeOverlay(); tab = "weekly"; wkOff = 0; render(); });
      await page.click('.wkadd'); await page.fill('#hp-new', "Stretch"); await page.click('.hpadd button'); await page.waitForTimeout(250);
      const k = await app(() => (Life.habits.find(h => h.t==="Stretch")||{}).k); if (!k) throw new Error("add habit");
      if (!(await page.$('#hpbox .lifename'))) throw new Error("new habit should open its page");
      await page.click(`[data-hp="grp"][data-k="${k}"][data-v="Training"]`); await page.click(`[data-hp="ico"][data-k="${k}"][data-v="star"]`);
      await page.click('[data-hp="tg"][data-v="1"]');
      const r1 = await app(k => { const h = lifeHabit(k), it = wkItems(); return [h.g, h.ico, h.tg, it[it.length-1].k===k || it.filter(x=>x.g==="Training").some(x=>x.k===k), it.find(x => x.g==="Daily").k]; }, k);
      if (r1.join() !== "Training,star,4,true,wake") throw new Error(`group/icon/order ${r1}`);
      await app(() => openHabit("vit")); await page.fill('.hpname', "Multi"); await page.dispatchEvent('.hpname', "change"); await page.waitForTimeout(150);
      await page.click('[data-hp="hide"][data-k="vit"]'); await page.waitForFunction(() => !document.querySelector("#overlay .sheet"), null, {timeout: 3000});
      const r2 = await app(() => [wkItems().some(x => x.k==="vit"), habitRows("life").some(r => r.t==="Multi" || r.t==="Vitamins"), habMeta("vit").t]);
      if (r2.join() !== "false,false,Multi") throw new Error(`hide/rename ${r2}`);
      await app(() => openAddHabit()); await page.$eval('[data-hp="show"][data-k="vit"]', b => b.click());
      await page.waitForFunction(() => window.PR_EVAL('wkItems().some(x => x.k==="vit" && x.t==="Multi")') && !document.querySelector("#overlay .sheet"), null, {timeout: 3000}).catch(() => { throw new Error("show again"); });
      await app(k => openHabit(k), k); await page.click(`[data-hp="del"][data-k="${k}"]`);
      if (await app(k => !!lifeHabit(k), k)) throw new Error("delete");
      await app(async j => { const o = JSON.parse(j); Life.habits = o.h; await Life.save(); await Store.setSettings({habMeta: o.m}); closeOverlay(); tab = "today"; render(); }, keep);
    });
    await step("a private merge file can rename a habit by key and bring notes", async () => {
      const keep = await app(() => JSON.stringify({h:Life.habits, d:Life.days, r:Life.rates, n:Life.hnotes}));
      const r = await app(async () => { Life.habits = [{k:"q3", t:"Old Name", tg:2, rate:1}]; Life.days = {}; Life.rates = {}; Life.hnotes = {}; await Life.save();
        await mergeLife({app:"privateer-life", habits:[{k:"q3", t:"New Name", tg:2, rate:1, rename:true}], days:{"2026-01-05":{q3:1}}, rates:{"2026-01-05":{q3:4}}, hnotes:{"2026-01-05":{q3:"a note"}}});
        const b = await backupData(); return [Life.habits.length, Life.habits[0].t, lifeRate("2026-01-05", "q3"), lifeHNote("2026-01-05", "q3"), b.life.hnotes["2026-01-05"].q3]; });
      await app(async k => { const o = JSON.parse(k); Life.habits = o.h; Life.days = o.d; Life.rates = o.r; Life.hnotes = o.n; await Life.save(); }, keep);
      if (r.join() !== "1,New Name,4,a note,a note") throw new Error(`rename merge ${r}`);
    });
    await step("Weekly Alignment logs habits and Daily Alignment has none", async () => {
      const keep = await app(() => JSON.stringify({h:Life.habits, d:Life.days, r:Life.rates, n:Life.hnotes}));
      await app(async () => { Life.habits = [{k:"al1", t:"Align Habit", tg:1, rate:1}]; Life.days = {}; Life.rates = {}; Life.hnotes = {}; await Life.save(); closeOverlay(); openDaily(); });
      if (await page.$("#dq-life, #overlay [data-wkx]")) throw new Error("Daily Alignment should not log habits");
      if (await page.$("#dq-eve, #dq-pm, #dq-g")) throw new Error("Daily Alignment should have no Evening section");
      await app(() => { closeOverlay(); tab = "today"; render(); });
      await page.click('#tab-weekly');
      if (!(await page.textContent("main")).includes("Weekly Alignment") || (await page.getAttribute("#tab-weekly", "aria-selected")) !== "true") throw new Error("Weekly Alignment row should open the Weekly page");
      const t = await app(() => todayKey());
      await page.click(`.wkp[data-wkx="tap"][data-k="al1"][data-d="${t}"]`); await page.waitForTimeout(150);
      await page.click('[data-wkx="rate"][data-k="al1"][data-r="3"]'); await page.waitForTimeout(150);
      await page.fill('.wknote[data-k="al1"]', "from weekly"); await page.dispatchEvent('.wknote[data-k="al1"]', "change"); await page.waitForTimeout(150);
      if (!(await page.$('.wkrow.full[data-k="al1"]'))) throw new Error("flag should be raised at target");
      const before = await app(() => { const d = dailyFor(todayKey()) || {}; return [d.water || 0, !!d.vit, (Store.mind||[]).filter(m => m.date===todayKey() && isMed(m)).length]; });
      for (const k of ["water", "vit", "med"]) { await page.click(`.wkp[data-wkx="tap"][data-k="${k}"][data-d="${t}"]`); await page.waitForTimeout(150); }
      const after = await app(() => { const d = dailyFor(todayKey()) || {}; return [d.water || 0, !!d.vit, (Store.mind||[]).filter(m => m.date===todayKey() && isMed(m)).length]; });
      if (after[0] !== before[0] + 250 || after[1] === before[1] || (before[2] ? after[2] !== before[2] - 1 : after[2] !== 1)) throw new Error(`weekly base ${before} -> ${after}`);
      if (!(await page.$('[data-wkx="tap"][data-k="wake"][disabled]'))) throw new Error("Wake Up should fill itself");
      await page.click('[data-wkx="wk"][data-v="-1"]'); if (!(await page.$('.dqtoday[data-wkx="wk"]'))) throw new Error("Back To This Week missing");
      await app(async b => { const t = todayKey(), d = dailyFor(t); await Store.put("daily", Object.assign({}, d, {water: b[0], vit: b[1]})); }, before);
      const r = await app(() => { const t = todayKey(); return [lifeDone(t, "al1"), lifeRate(t, "al1"), lifeHNote(t, "al1")]; });
      await app(async k => { closeOverlay(); const o = JSON.parse(k); Life.habits = o.h; Life.days = o.d; Life.rates = o.r; Life.hnotes = o.n; await Life.save(); }, keep);
      if (r.join() !== "true,3,from weekly") throw new Error(`weekly life ${r}`);
    });
    await step("long-press today's pill in Weekly Alignment logs a Mini; Flag Raised at target", async () => {
      const keep = await app(() => JSON.stringify({h:Life.habits, d:Life.days}));
      await app(async () => { Life.habits = [{k:"lp1", t:"Press Habit", tg:1}]; Life.days = {}; await Life.save(); closeOverlay(); tab = "today"; render(); openWeekly(0); });
      const t = await app(() => todayKey()), sel = `.wkp[data-wkx="tap"][data-k="lp1"][data-d="${t}"]`;
      await app(() => document.querySelectorAll(".toast").forEach(x => x.remove()));
      await page.locator(sel).scrollIntoViewIfNeeded(); const box = await page.locator(sel).boundingBox();
      await page.mouse.move(box.x + 10, box.y + 10); await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up(); await page.waitForTimeout(300);
      const a = await app(() => lifeMini(todayKey(), "lp1"));
      const toastT = await app(() => (document.querySelector(".toast") || {}).textContent || "");
      await app(async k => { closeOverlay(); const o = JSON.parse(k); Life.habits = o.h; Life.days = o.d; await Life.save(); }, keep);
      if (a !== true) throw new Error(`long-press ${a}`);
      if (!/Flag Raised|Full Fleet/.test(toastT)) throw new Error(`no Flag Raised toast: ${toastT}`);
    });
    await step("Weekly: finished groups fold and open again", async () => {
      const keep = await app(() => JSON.stringify({h:Life.habits, d:Life.days}));
      await app(async () => { const t = todayKey(); Life.habits = [{k:"tb1", t:"Fold Habit", tg:1}, {k:"tb2", t:"Done Habit", tg:1}]; Life.days = {[t]: {tb2: 1}}; await Life.save(); closeOverlay(); tab = "weekly"; wkFresh(); render(); });
      await page.click(`.wkp[data-wkx="tap"][data-k="tb1"][data-d="${await app(() => todayKey())}"]`); await page.waitForTimeout(200);
      if (!(await page.$('.wkrow[data-k="tb1"]'))) throw new Error("group finished on this visit should stay open");
      await app(() => { tab = "weekly"; wkFresh(); render(); });
      if (await page.$('.wkrow[data-k="tb1"]')) throw new Error("finished group should fold on the next visit");
      await page.click('.wkgrp.fold .wkghead[data-g="Life"]'); await page.waitForTimeout(150);
      if (!(await page.$('.wkrow[data-k="tb1"]'))) throw new Error("folded group should open on tap");
      await app(async k => { const o = JSON.parse(k); Life.habits = o.h; Life.days = o.d; await Life.save(); tab = "today"; render(); }, keep);
    });
    await step("Today: Weekly Alignment row has +250 ml, Daily Alignment card shows the streak", async () => {
      await app(() => { closeOverlay(); tab = "today"; render(); });
      if (!(await page.$('.todayacts [data-act="water"]'))) throw new Error("+250 ml missing on Today");
      const wf = await app(async () => { const ds = todayKey(), cur = dailyFor(ds), keep = JSON.stringify(cur || null);
        await Store.put("daily", Object.assign({}, cur||{}, {id: cur ? cur.id : "d"+ds.replace(/-/g,""), date:ds, water: waterGoal(ds)/2})); tab = "today"; render();
        const half = document.querySelector(".wpill").style.getPropertyValue("--wf"), d0 = document.querySelector(".wpill.done");
        await Store.put("daily", Object.assign({}, dailyFor(ds), {water: waterGoal(ds)})); render(); const d1 = !!document.querySelector(".wpill.done");
        const o = JSON.parse(keep); if (o) await Store.put("daily", o); else await Store.del("daily", dailyFor(ds).id, {quiet:true}); render();
        return [half, !!d0, d1]; });
      if (wf.join() !== "50%,false,true") throw new Error(`water pill ${wf}`);
      if (await page.$('main [data-act="weekly"]')) throw new Error("Weekly row should be gone from Today");
      if (await page.$(".cipips")) throw new Error("AM / PM chips should be gone");
    });
    await step("tabs: Weekly page goes back to the first log, Monthly is calendar months, history on Plan, season on Race", async () => {
      const keep = await app(() => JSON.stringify(Life.days));
      const r = await app(async () => { closeOverlay(); Life.days["2025-01-06"] = {zz:1}; await Life.save();
        tab = "weekly"; wkOff = 0; render(); const minW = wkMinOff();
        tab = "life"; lifeMoOff = 0; render(); const mon = document.querySelector(".mahead .dqdd").textContent, nDays = moDays(0).length;
        return [minW < -52, mon === MON[new Date().getMonth()], nDays === new Date(new Date().getFullYear(), new Date().getMonth()+1, 0).getDate(), moMinOff() <= -11]; });
      await page.click('.mawks [data-act="gowk"]');
      const w = await app(() => [tab, wkOff <= 0, !!document.querySelector("main .wkpage"), !document.querySelector('main .wkpage [data-act="close"]')]);
      await page.click('main .wkpage [aria-label="Previous week"]'); const w2 = await app(() => wkOff);
      await app(() => { tab = "race"; render(); }); const rt = await page.textContent("main");
      await app(() => { tab = "today"; render(); }); const lb = !!(await page.$('main [data-act="quicklog"]'));
      await app(async k => { Life.days = JSON.parse(k); await Life.save(); wkOff = 0; }, keep);
      if (r.join() !== "true,true,true,true") throw new Error(`limits/month ${r}`);
      if (w.join() !== "weekly,true,true,true" || !(w2 < 0)) throw new Error(`week chip ${w} ${w2}`);
      if (!rt.includes("Crew") || rt.includes("Benchmarks")) throw new Error("Race should hold races and crew only");
      if (!lb) throw new Error("+ Log Activity missing on Today");
      if (await page.$("#tab-log")) throw new Error("Log tab should be gone");
    });
    await step("ISO week numbers on Weekly Alignment", () => app(() => {
      const c = [["2026-12-07",50],["2026-12-13",50],["2025-12-29",1],["2027-01-03",53],["2027-01-04",1],["2021-01-03",53]].filter(([d,w]) => isoWeek(parseYmd(d)) !== w);
      if (c.length) throw new Error("iso week wrong for " + c.map(x=>x[0]).join(", "));
    }));
    await step("Wake Up counts itself from the check-in wake time", async () => {
      const r = await app(async () => { const y = ymd(addDays(new Date(), -1)), ex = dailyFor(y), keep = JSON.stringify(ex || null), tg = sleepTargets().up;
        try { await Store.put("daily", Object.assign({}, ex||{}, {id: ex ? ex.id : "d"+y.replace(/-/g,""), date:y, wake: tg}));
          const a = wakeUp(y); await Store.put("daily", Object.assign({}, dailyFor(y), {wake: "09:45"})); const b = wakeUp(y);
          openWeekly(0); const dis = !!document.querySelector('[data-wkx="tap"][data-k="wake"][disabled]'); closeOverlay();
          return [a, b, dis, habTarget("wake"), habitRows("life").some(x => x.t==="Wake Up")]; }
        finally { const o = JSON.parse(keep); if (o) await Store.put("daily", o); else { const e = dailyFor(y); if (e) await Store.del("daily", e.id, {quiet:true}); } } });
      if (r.join() !== "true,false,true,5,true") throw new Error(`wake up ${r}`);
    });
    await step("Crew lives on the Race tab", async () => {
      if (await page.$("#tab-team")) throw new Error("Crew tab should be gone");
      await page.click("#tab-race"); const t = await page.textContent("main"); if (!t.includes("Head Coach") || !t.includes("Crew")) throw new Error("crew rows missing on Race");
      await page.click('main [data-act="role"][data-k="mech"]'); if ((await page.getAttribute("#tab-race", "aria-selected")) !== "true") throw new Error("Race tab should stay lit on a crew page");
      await page.click('[data-act="teamback"]'); const t2 = await page.textContent("main"); if (!t2.includes("Head Coach")) throw new Error("back should land on Race");
    });
    await step("shortcut opens the check-in, and an hour away opens on Today", async () => {
      const away = await app(() => { closeOverlay(); tab = "life"; lsSet("dh-seen", Date.now() - 2*3600*1000); const a = backFromAway() && tab==="today"; tab = "life"; lsSet("dh-seen", Date.now() - 60*1000); const b = !backFromAway() && tab==="life"; return [a, b]; });
      await page.goto(url + "?go=checkin"); await page.waitForFunction(() => window.PR_EVAL && window.PR_EVAL("Store.ready")); await page.waitForTimeout(300);
      const r = await app(() => [!!document.querySelector('#overlay [data-act="savedaily"]'), location.search]);
      await app(() => closeOverlay());
      if (away.join() !== "true,true" || r.join() !== "true,") throw new Error(`shortcut/away ${away} ${r}`);
    });
    await step("one mood a day; Bed and Wake: 15-minute steps from the target, no On Target button", async () => {
      const keep = await app(() => JSON.stringify(dailyFor(todayKey()) || null));
      await app(() => { closeOverlay(); openDaily(todayKey()); });
      const txt = await page.textContent(".sheet"); if (txt.includes("Mood Tonight") || txt.includes("Grateful For")) throw new Error("Evening should be gone");
      if (await page.$(".dqontg")) throw new Error("On Target button should be gone");
      await page.click('[data-dqs="bed"][data-v="15"]'); await page.click('[data-dqs="bed"][data-v="-15"]'); await page.waitForTimeout(150);
      const a = await app(() => { const tg = sleepTargets(); return [overlay._daily.bed === tg.bed, true]; });
      await page.click('[data-dqs="wake"][data-v="15"]'); await page.waitForTimeout(400);
      const b = await app(() => { const tg = sleepTargets(), d = dailyFor(todayKey()) || {}; return [hm2m(d.wake) - hm2m(tg.up), d.bed === tg.bed, d.sleepH > 0]; });
      await app(async k => { closeOverlay(); const o = JSON.parse(k); if (o) await Store.put("daily", o); else { const e = dailyFor(todayKey()); if (e) await Store.del("daily", e.id, {quiet:true}); } }, keep);
      if (a.join() !== "true,true" || b.join() !== "15,true,true") throw new Error(`bed/wake ${a} ${b}`);
    });
    await step("Workout player: rep moves wait for Done, Done logs reps and weight and moves on", async () => {
      await app(async () => { await Store.setSettings({gym:true}); });
      const r = await app(() => { const c = Object.assign({}, ctxOf("B"), {phase:1, week:1}); const st = buildSteps("B", c);
        const i = st.findIndex(s => s.k === "reps" && s.st); const rest = st[i+1];
        const c2 = Object.assign({}, c, {phase:2, sets:3}); const st2 = buildSteps("B", c2);
        return {i, exLog: st[i].log && st[i].log.load, restLog: !!(rest && rest.log), setLogs: st2.filter(s => s.k === "set" && s.log).length, restLogs: st2.filter(s => s.k === "rest" && (s.log || s.logs)).length}; });
      if (r.i < 0) throw new Error("no rep step in phase 1");
      if (!r.exLog || r.restLog) throw new Error("reps and weight belong on the exercise screen, not the rest");
      if (!r.setLogs || r.restLogs) throw new Error("phase 2 sets should log on the set screen");
      await app(() => { startRun("B"); while (!(run.steps[run.idx].k === "reps" && run.steps[run.idx].st)) enterStep(run.idx+1, false); });
      const key = await app(() => run.steps[run.idx].log.key);
      await page.click('[data-step="load"][data-i="0"][data-d="5"]');
      await page.click('[data-act="rdone"]'); await page.waitForTimeout(100);
      const v = await app(k => run.steps[run.idx].k === "rest" && run.log[k].load, key);
      await app(() => exitRun()); await app(async () => { await Store.setSettings({gym:false}); });
      if (v !== 5) throw new Error("weight stepper didn't step 5 lb in the gym");
      if (!(await app(() => summarize([{reps:8, load:25}]).endsWith("25 lb")))) throw new Error("weights should read in lb");
      const cv = await app(async () => { await Store.put("sessions", {id:"t-kg", w:"A", date:ymd(new Date()), entries:[{st:"x", move:"x", n:1, reps:8, load:10}]}); await loadsToLb(); const s = Store.sessions.find(x => x.id==="t-kg"); const out = [s.lb, s.entries[0].load]; await loadsToLb(); out.push(Store.sessions.find(x => x.id==="t-kg").entries[0].load); await Store.del("sessions", "t-kg", {quiet:true}); return out.join(); });
      if (cv !== "1,22,22") throw new Error(`kg to lb conversion: ${cv}`);
      const timedLoads = await app(async () => { const bad = []; for (const gym of [false, true]) { await Store.setSettings({gym}); for (const L of ["A","B","C"]) for (const ph of [1,2,3]) { const st = buildSteps(L, Object.assign({}, ctxOf(current()), {phase:ph, week:1, gym}));
        st.forEach(s => { if (s.k==="rest" && stepLogs(s).some(l => !l.hold)) bad.push(`${s.name}: reps logged on a rest`); if (s.k==="work" && s.part!=="Warm-up" && /carry|row|press|lunge|squat|push-ups/i.test(s.name)) bad.push(`${s.name}: on a timer`); }); } } await Store.setSettings({gym:false}); return [...new Set(bad)].join("; "); });
      if (timedLoads) throw new Error(timedLoads);
    });
    await step("Bonus workouts: rep moves log, holds time, never count as Strength", async () => {
      const bad = await app(async () => { const out = []; for (const gym of [false, true]) for (const L of ["BC","BU"]) { const st = bonusSteps(L, gym), mins = st.reduce((a,s)=>a+(s.secs||0),0)/60 + st.filter(s=>s.k==="reps").length*0.7;
        if (mins < 11 || mins > 18) out.push(`${L} ${gym?"gym":"home"} ~${Math.round(mins)} min`);
        st.forEach(s => { if (s.k==="work" && s.part!=="Warm-up" && /row|press|curl|crunch|dip|raise|taps|dead bug|bird dog/i.test(s.name)) out.push(`${s.name} on a timer`); if (s.k==="reps" && !s.log) out.push(`${s.name} has no log`); }); } return out.join("; "); });
      if (bad) throw new Error(bad);
      await app(() => { startRun("BU"); while (!(run.steps[run.idx].k === "reps")) enterStep(run.idx+1, false); });
      await page.click('[data-act="rdone"]'); await page.waitForTimeout(100);
      await app(() => { finishRun(); }); await page.waitForTimeout(150);
      await app(() => saveSession()); await page.waitForTimeout(200);
      const r = await app(() => { const s = Store.sessions.filter(isBonus).sort(byDate)[0]; const c = current(); return {w: s && s.w, act: s && s.act, bk: s && s.bk, ents: s ? s.entries.length : 0, str: Store.sessions.filter(isStrength).some(x => x.id === s.id), title: sessionTitle(s), done: todaysSession(c).kind === "done" && todaysSession(c).s && todaysSession(c).s.act === "bonus", id: s && s.id}; });
      if (r.w !== "X" || r.act !== "bonus" || r.bk !== "upper" || !r.ents || r.str || r.title !== "Bonus: Upper Body" || r.done) throw new Error(JSON.stringify(r));
      await app(id => Store.del("sessions", id, {quiet:true}), r.id);
      const vis = await app(() => { const c = current(), keep = todaysSession; const out = [];
        for (const kind of ["rest","done","str","catchup"]) { todaysSession = () => ({kind}); out.push(bonusShow(c)); } todaysSession = keep; return out.join(); });
      if (vis !== "true,true,false,false") throw new Error(`bonus card on rest/done only: ${vis}`);
    });
    await step("Plan: week and month views, add, move and remove a planned activity", async () => {
      await app(() => { planView = "week"; planWkOff = 0; tab = "cal"; render(); });
      const k = await app(() => ymd(addDays(new Date(), 1))), k2 = await app(() => ymd(addDays(new Date(), 2)));
      if ((await page.$$(".dayc")).length !== 7 && !(await page.$(`[data-act="planadd"][data-date="${k}"]`))) throw new Error("week view should show the days");
      if (!(await page.$(`[data-act="planadd"][data-date="${k}"]`))) await app(() => { planWkOff = 1; render(); });
      await page.click(`[data-act="planadd"][data-date="${k}"]`); await page.click(`[data-act="planpick"][data-date="${k}"][data-v="park"]`);
      if (!(await app(k => extraPlans(k).some(x => x.act === "park"), k))) throw new Error("planned park day not saved");
      const id = await app(k => extraPlans(k)[0].id, k);
      await app(([id, k2]) => setPlans(ps => ps.map(x => x.id === id ? Object.assign({}, x, {date: k2}) : x)), [id, k2]);
      if (!(await app(k2 => extraPlans(k2).length === 1, k2))) throw new Error("move failed");
      await app(() => { planWkOff = 0; render(); });
      if (!(await page.$(`[data-act="premove"][data-id="${id}"]`))) await app(() => { planWkOff = 1; render(); });
      await page.click(`[data-act="premove"][data-id="${id}"]`); await page.waitForTimeout(100);
      if (await app(() => (Store.settings.plans||[]).length)) throw new Error("remove failed");
      await app(() => { planView = "month"; planWkOff = 0; render(); }); if (!(await page.$(".calgrid"))) throw new Error("month view missing");
      await app(() => { planView = "week"; render(); });
    });
    await step("B race week: two sessions, none in the 3 days before", () => app(() => {
      const keep = Store.races, sun = ymd(addDays(START, 30*7+6)); Store.races = [{id:"b1", name:"B1", date:sun, days:1, pri:"B"}];
      const days = Array.from({length:7}, (_,i) => addDays(START, 30*7+i)); const items = days.map(d => basePlanned(d).filter(x => x.L!=="S" && x.L!=="I").map(x => x.L));
      Store.races = keep;
      if (items.flat().length !== 2 || items.slice(3).flat().length) throw new Error(JSON.stringify(items));
    }));
    await step("data updates run once with a safety copy", async () => {
      await app(async () => { const d = {settings:{offset:0, weight:80}, savedAt:Date.now(), sessions:[{id:"m1", w:"X", act:"park", date:"2026-01-01", notes:"shuttle laps"}], bikes:[{id:"mb", name:"Sample DH", setup:{forkReb:7}}]};
        COLLS.forEach(cn => d[cn] = d[cn] || []); await IDB.set("kv", "data", d); lsSet("dh-data-v1", d); await IDB.set("kv", "snaps", []); });
      await page.reload(); await page.waitForFunction(() => window.PR_EVAL && window.PR_EVAL("Store.ready"));
      const r = await app(async () => ({flags: MIGRATIONS.every(([k]) => Store.settings[k]), act: Store.sessions.find(x => x.id==="m1").act, lsr: Store.bikes[0].setup.forkLSR, copies: (await IDB.get("kv", "snaps")).length, weights: Store.weights.length}));
      if (!r.flags || r.act !== "shuttle" || r.lsr !== 7 || r.copies !== 1 || r.weights !== 1) throw new Error(JSON.stringify(r));
    });
    await page.reload(); await page.waitForFunction(() => window.PR_EVAL && window.PR_EVAL("Store.ready"));
    await step("no second run", async () => { const n = await app(async () => (await IDB.get("kv", "snaps")).length); if (n !== 1) throw new Error(`copies ${n}`); });
    await step("audit fixes: fatigue, autosave", async () => {
      // a check-in with no sleep times or energy is not a tired week
      const adv = await app(() => { const c = current(); return adviceFor({ck:{sleep:null, energy:null, sore:2}, strength:3, target:3, p:c, wk:c.wk}, c); });
      if (adv.repeat) throw new Error("blank sleep/energy should not warn of fatigue");
      const adv2 = await app(() => { const c = current(); return adviceFor({ck:{sleep:2, energy:4, sore:2}, strength:1, target:3, p:c, wk:c.wk}, c); });
      if (!adv2.repeat) throw new Error("real low sleep should still warn");
      // race info saves when a field changes, with no Save button
      const rid = await app(async () => { closeOverlay(); await Store.put("races", {id:"t-ra", name:"Autosave DH", date:ymd(addDays(new Date(), 30)), days:1, pri:"B", savedAt:1}); openRace("t-ra", "info"); return "t-ra"; });
      if (await page.$('#rinfo button[type="submit"]')) throw new Error("Race info should have no Save button");
      await page.fill("#ri-plate", "42"); await page.dispatchEvent("#ri-plate", "change"); await page.waitForTimeout(150);
      if ((await app(id => raceById(id).plate, rid)) !== "42") throw new Error("race info did not autosave");
      // mottos save when a box changes
      await app(() => { closeOverlay(); openSettings(); });
      if (await page.$('[data-act="mosave"]')) throw new Error("Mottos should have no Save button");
      await page.fill("#mo-weekly", "Line One\nLine Two"); await page.dispatchEvent("#mo-weekly", "change"); await page.waitForTimeout(150);
      const m = await app(() => Store.settings.mottos); if (!m || m.length !== 2) throw new Error("mottos did not autosave");
      await app(async () => { await Store.setSettings({mottos: []}); await Store.del("races", "t-ra"); closeOverlay(); });
    });
    await ctx.close();
  }
  await browser.close(); server.close();
  if (failures.length) { console.log(`FAIL (${failures.length})\n` + failures.join("\n")); process.exit(1); }
  console.log("PASS: tabs, crew pages, " + OPENERS.length + " sheets and backup round-trip, light and dark");
})().catch(e => { console.error(e); process.exit(1); });
