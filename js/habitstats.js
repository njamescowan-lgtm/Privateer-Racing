"use strict";
/* ============ Log card for rated Life habits (Days Since on, or no target), on their Habit page ============
   Built only from the Life store (Life.days / Life.rates), so it never reaches race data, crew or briefs.
   Stats run to today; the window is the last 12 Mon-Sun weeks. */
const HS_WKS = 12;
const hsRateCol = r => !r ? "color-mix(in srgb, var(--muted) 45%, transparent)" : ["var(--s4)", "var(--s3)", "var(--s2)", "var(--s1)", "color-mix(in srgb, var(--s1) 70%, #000)"][Math.min(5, Math.max(1, Math.round(r))) - 1];
function hsData(h, days){
  const today = todayKey(), end = days[days.length-1] < today ? days[days.length-1] : today;
  const all = Object.keys(Life.days).filter(ds => ds <= end && lifeHit(ds, h.k)).sort();
  const m0 = monOf(end), wk = Array.from({length:HS_WKS}, (_,i) => { const a = addDays(m0, -7*(HS_WKS-1-i)); const ds = Array.from({length:7}, (_,j) => ymd(addDays(a, j))); const on = ds.filter(d => d <= end && lifeHit(d, h.k)); const rs = on.map(d => lifeRate(d, h.k)).filter(Boolean);
    return {a: ymd(a), n: on.length, r: rs.length ? rs.reduce((x,y)=>x+y,0)/rs.length : null}; });
  const w0 = wk[0].a, win = all.filter(ds => ds >= w0), first = all[0];
  // only count weeks since the first entry, so a new habit isn't averaged over empty weeks
  const live = first ? wk.filter(w => ymd(addDays(parseYmd(w.a), 6)) >= first) : [];
  const rs = win.map(ds => lifeRate(ds, h.k)).filter(Boolean);
  const gap = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
  const yr = ymd(addDays(parseYmd(end), -365)), yAll = all.filter(ds => ds >= yr);
  let longest = 0; yAll.forEach((ds, i) => { if (i) longest = Math.max(longest, gap(yAll[i-1], ds)); }); if (yAll.length) longest = Math.max(longest, gap(yAll[yAll.length-1], end));
  const byMo = {}; yAll.forEach(ds => { const m = ds.slice(0,7); byMo[m] = (byMo[m]||0) + 1; });
  const bestMo = Object.keys(byMo).sort().reduce((b, m) => !b || byMo[m] >= byMo[b] ? m : b, null); // ties go to the latest month
  return {end, wk, win, rs, last: all[all.length-1] || null, since: all.length ? gap(all[all.length-1], end) : null,
    perMo: win.length ? win.length / hsMonths(first < w0 ? w0 : first, end) : null, avgR: rs.length ? rs.reduce((x,y)=>x+y,0)/rs.length : null,
    longest: yAll.length > 1 || (yAll.length && gap(yAll[0], end) > 0) ? longest : null,
    mo: days.filter(ds => ds <= end && lifeHit(ds, h.k)).length,
    best: bestMo ? byMo[bestMo] : null, bestName: bestMo ? MON[Number(bestMo.slice(5,7)) - 1] : "",
    atTg: live.filter(w => w.n >= h.tg).length, nLive: live.length, tg: h.tg};
}
// calendar months from a to b, both counted (Nov 9 to Dec 13 = 2), so Per Month reads like the monthly totals
const hsMonths = (a, b) => (Number(b.slice(0,4)) - Number(a.slice(0,4)))*12 + Number(b.slice(5,7)) - Number(a.slice(5,7)) + 1;
const hsChili = px => CHILI.replace(/width="34" height="34"/, `width="${px}" height="${px}"`);
/* 12 weeks of bars, dashed line at the weekly target, each bar coloured by that week's average rating */
function hsBars(d){
  const W = 320, H = 110, L = 18, R = 4, T = 10, B = 20, mx = Math.max(d.tg, ...d.wk.map(w => w.n)), bw = (W-L-R)/HS_WKS, Y = v => T + (mx - v)/mx*(H-T-B);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Times per week" style="display:block">
    <line x1="${L}" y1="${Y(0)}" x2="${W-R}" y2="${Y(0)}" stroke="var(--line)"/>
    ${d.wk.map((w,i) => w.n ? `<rect x="${(L + i*bw + 3).toFixed(1)}" y="${Y(w.n).toFixed(1)}" width="${(bw-6).toFixed(1)}" height="${(Y(0)-Y(w.n)).toFixed(1)}" rx="3" fill="${hsRateCol(w.r)}"/>` : "").join("")}
    <line x1="${L}" y1="${Y(d.tg)}" x2="${W-R}" y2="${Y(d.tg)}" stroke="var(--good)" stroke-width="1.5" stroke-dasharray="4 4"/>
    <text x="${L-5}" y="${Y(d.tg)+4}" text-anchor="end" font-size="11" font-weight="600" fill="var(--good)">${d.tg}</text>
    <text x="${L}" y="${H-5}" font-size="11" fill="var(--muted)">${esc(fmtD(parseYmd(d.wk[0].a)))}</text><text x="${W-R}" y="${H-5}" text-anchor="end" font-size="11" fill="var(--muted)">${esc(fmtD(parseYmd(d.wk[HS_WKS-1].a)))}</text></svg>`;
}
/* Log habits (Days Since on, or no target): one dot per entry over the 12 weeks, height and colour = that day's rating */
function hsDots(h, d){
  const W = 320, H = 130, L = 14, R = 6, T = 8, B = 20, n = HS_WKS*7, a = parseYmd(d.wk[0].a);
  const X = ds => L + (parseYmd(ds) - a)/86400000/(n-1)*(W-L-R), Y = r => T + (5-r)/4*(H-T-B);
  const grid = [1,2,3,4,5].map(r => `<line x1="${L}" x2="${W-R}" y1="${Y(r)}" y2="${Y(r)}" stroke="var(--line)"${r>1?` stroke-dasharray="2 4"`:""}/><text x="${L-5}" y="${Y(r)+4}" text-anchor="end" font-size="10" fill="var(--muted)">${r}</text>`).join("");
  const dots = d.win.map(ds => { const r = lifeRate(ds, h.k), x = X(ds).toFixed(1), col = hsRateCol(r), y = Y(r || 1).toFixed(1);
    return `${r > 1 ? `<line x1="${x}" x2="${x}" y1="${Y(1)}" y2="${y}" stroke="${col}" stroke-width="2"/>` : ""}<circle cx="${x}" cy="${y}" r="6" fill="${col}"/>`; }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Ratings" style="display:block">${grid}${dots}
    <text x="${L}" y="${H-5}" font-size="11" fill="var(--muted)">${esc(fmtD(a))}</text><text x="${W-R}" y="${H-5}" text-anchor="end" font-size="11" fill="var(--muted)">${esc(fmtD(parseYmd(d.wk[HS_WKS-1].a)))}</text></svg>`;
}
function hsCard(h){
  const d = hsData(h, moDays(0)), nm = "This Month";
  if (h.avoid && d.since==null){ const s = avoidStreak(h); d.since = s.n; d.longest = s.best; } // no slips yet: count from the start date
  const fx = v => v==null ? "–" : (Math.round(v*10)/10).toFixed(1);
  const tile = (v, l) => `<div class="stat hsstat"><b>${v}</b><span>${l}</span></div>`;
  const unit = (n, u, col) => `<em class="num"${col?` style="color:${col}"`:""}>${n}</em><small>${u}</small>`;
  const sinceCol = d.since==null ? null : gapCol(d.since), log = h.avoid || h.gap || !h.tg, fl = h.avoid ? `<i class="hgfl${d.since ? "" : " off"}">${FLAME}</i>` : "";
  return `<section class="card stack g12 hscard">${hsHead()}
    <div class="stats hsstats">
      ${tile(d.since==null ? "–" : fl + unit(d.since, d.since===1 ? "Day" : "Days", h.avoid ? null : sinceCol), h.avoid ? "Streak" : "Since Last")}
      ${tile(d.longest==null ? "–" : unit(d.longest, "Days"), h.avoid ? "Best Streak" : "Longest Gap")}
      ${tile(d.avgR==null ? "–" : `${fx(d.avgR)}<i class="hschili">${hsChili(20)}</i>`, "Avg Rating")}
      ${tile(d.mo, nm)}
      ${tile(fx(d.perMo), "Per Month")}
      ${log ? tile(d.best==null ? "–" : unit(d.best, d.bestName), h.avoid ? "Most Slips" : "Best Month") : tile(d.nLive ? unit(`${d.atTg}/${d.nLive}`, "Wks") : "–", "At Target")}
    </div>${!d.win.length ? "" : log ? hsDots(h, d) : hsBars(d)}</section>`;
}
const hsHead = () => `<div class="row between"><span class="label">Stats</span><span class="small muted">Last ${HS_WKS} Weeks</span></div>`;

/* ============ Habit page: a stats card for every habit ============
   Log habits (Days Since on, or no target) keep the log card above; avoid habits count clean days (rated ones use the log card, entries = slips);
   the rest: streak, best streak, weeks at target, and 12 weekly bars against the target. */
const hgDayMode = it => it.g === "Daily" || it.tg >= 5; // same split as habStreak
// this habit's own first entry, so weeks before it started don't count as misses
function hgFirst(it){ const today = todayKey(); for (let d = parseYmd(firstLogDate()); ymd(d) <= today; d = addDays(d, 1)) if (it.on(ymd(d))) return ymd(d); return today; }
function hgBest(it, first){
  const today = todayKey(); let run = 0, best = 0;
  if (hgDayMode(it)){ for (let d = parseYmd(first); ymd(d) <= today; d = addDays(d, 1)){ if (it.on(ymd(d))){ run++; if (run > best) best = run; } else run = 0; } return best; }
  for (let off = -Math.round((monOf(today) - monOf(first)) / (7*86400000)); off <= 0; off++){ const got = monWeek(off).filter(ds => ds <= today && ds >= first && it.on(ds)).length;
    if (got >= it.tg){ run++; if (run > best) best = run; } else if (off !== 0) run = 0; }
  return best;
}
function hgData(it){
  const today = todayKey(), first = hgFirst(it), m0 = monOf(today);
  const wk = Array.from({length:HS_WKS}, (_,i) => { const a = addDays(m0, -7*(HS_WKS-1-i)), ds = Array.from({length:7}, (_,j) => ymd(addDays(a, j)));
    return {a: ymd(a), n: ds.filter(d => d <= today && d >= first && it.on(d)).length, live: ds[6] >= first, cur: i === HS_WKS-1}; });
  // the week in progress only counts once it's at target, so it never drags the numbers down
  const done = wk.filter(w => w.live && !w.cur), cur = wk[HS_WKS-1], cnt = done.concat(cur.n >= it.tg ? [cur] : []);
  const mo = today.slice(0,7), st = habStreak(it), day = hgDayMode(it);
  return {wk, tg: it.tg, day, streak: st ? st.n : 0, best: hgBest(it, first), atTg: cnt.filter(w => w.n >= it.tg).length, nLive: cnt.length,
    week: cur.n, perWk: cnt.length ? cnt.reduce((x, w) => x + w.n, 0) / cnt.length : null,
    mo: moDays(0).filter(ds => ds <= today && ds.startsWith(mo) && it.on(ds)).length};
}
/* weekly bars: green at target, gold below; dashed line at the target */
function hgBars(d){
  const W = 320, H = 110, L = 18, R = 4, T = 10, B = 20, mx = Math.max(d.tg, 1, ...d.wk.map(w => w.n)), bw = (W-L-R)/HS_WKS, Y = v => T + (mx - v)/mx*(H-T-B);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Days per week" style="display:block">
    <line x1="${L}" y1="${Y(0)}" x2="${W-R}" y2="${Y(0)}" stroke="var(--line)"/>
    ${d.wk.map((w,i) => w.n ? `<rect x="${(L + i*bw + 3).toFixed(1)}" y="${Y(w.n).toFixed(1)}" width="${(bw-6).toFixed(1)}" height="${(Y(0)-Y(w.n)).toFixed(1)}" rx="3" fill="${w.n >= d.tg ? "var(--g2)" : "var(--s4)"}"${w.cur && w.n < d.tg ? ` opacity=".55"` : ""}/>` : "").join("")}
    <line x1="${L}" y1="${Y(d.tg)}" x2="${W-R}" y2="${Y(d.tg)}" stroke="var(--g2)" stroke-width="1.5" stroke-dasharray="4 4"/>
    <text x="${L-5}" y="${Y(d.tg)+4}" text-anchor="end" font-size="11" font-weight="600" fill="var(--g2)">${d.tg}</text>
    <text x="${L}" y="${H-5}" font-size="11" fill="var(--muted)">${esc(fmtD(parseYmd(d.wk[0].a)))}</text><text x="${W-R}" y="${H-5}" text-anchor="end" font-size="11" fill="var(--muted)">${esc(fmtD(parseYmd(d.wk[HS_WKS-1].a)))}</text></svg>`;
}
const hgTile = (v, l) => `<div class="stat hsstat"><b>${v}</b><span>${l}</span></div>`;
const hgUnit = (n, u, pre) => `${pre||""}<em class="num">${n}</em><small>${u}</small>`;
function hgItem(k){ const it = wkItemsBase().find(x => x.k === k); if (!it) return null;
  if (BUILTIN[k]){ const m = habMeta(k); Object.assign(it, {t:m.t, ico:m.ico, g:m.g}); } else it.g = habGroup(k); return it; }
function habStatsHtml(k){
  const it = hgItem(k); if (!it) return "";
  try {
    const h = it.life ? lifeHabit(k) : null;
    if (h && (h.avoid ? h.rate : (h.gap || !h.tg))) return hsCard(h);
    if (h && h.avoid){ const s = avoidStreak(h), a = ymd(addDays(monOf(todayKey()), -7*(HS_WKS-1)));
      const slips = Object.keys(Life.days).filter(ds => ds >= a && ds <= todayKey() && lifeSlip(ds, k)).length;
      return `<section class="card stack g12 hscard">${hsHead()}<div class="stats hsstats">${hgTile(hgUnit(s.n, s.n===1 ? "Day" : "Days", `<i class="hgfl">${FLAME}</i>`), "Streak")}${hgTile(hgUnit(s.best, s.best===1 ? "Day" : "Days"), "Best Streak")}${hgTile(slips, "Slips")}</div></section>`; }
    if (k === "water") return hwCard(it);
    if (!(it.tg > 0)) return "";
    const d = hgData(it), u = n => d.day ? (n===1 ? "Day" : "Days") : (n===1 ? "Wk" : "Wks");
    return `<section class="card stack g12 hscard">${hsHead()}<div class="stats hsstats">
      ${hgTile(hgUnit(d.streak, u(d.streak), `<i class="hgfl${d.streak ? "" : " off"}">${FLAME}</i>`), "Streak")}
      ${hgTile(hgUnit(d.best, u(d.best)), "Best Streak")}
      ${hgTile(d.nLive ? hgUnit(`${d.atTg}/${d.nLive}`, "Wks") : "–", "At Target")}
      ${hgTile(hgUnit(d.week, `/ ${d.tg}`), "This Week")}
      ${hgTile(d.perWk==null ? "–" : (Math.round(d.perWk*10)/10).toFixed(1), "Per Week")}
      ${hgTile(d.mo, "This Month")}
    </div>${hgBars(d)}</section>`;
  } catch(e){ console.warn("habit stats", e); return ""; }
}

/* Water: volumes, not just done. Last 4 weeks of daily litres against each day's goal (training or rest day) */
const HW_DAYS = 28;
const hwL = ml => (Math.round(ml/100)/10).toFixed(1);
function hwData(){
  const today = todayKey(), ml = ds => ((dailyFor(ds)||{}).water) || 0;
  let first = null; for (let d = parseYmd(firstLogDate()); ymd(d) <= today; d = addDays(d, 1)) if (ml(ymd(d)) > 0){ first = ymd(d); break; }
  const days = Array.from({length:HW_DAYS}, (_,i) => { const ds = ymd(addDays(parseYmd(today), i-HW_DAYS+1)), v = ml(ds), g = waterGoal(ds); return {ds, v, g, ok: v >= g, live: !!first && ds >= first, cur: ds === today}; });
  // today only counts once it's at goal
  const cnt = days.filter(d => d.live && (!d.cur || d.ok)), logged = days.filter(d => d.live && d.v > 0 && (!d.cur || d.ok));
  let streak = 0; for (let i = 0; i < 800; i++){ const ds = ymd(addDays(parseYmd(today), -i)); if (first && ds >= first && ml(ds) >= waterGoal(ds)) streak++; else if (i !== 0) break; }
  const wk = monWeek(0).filter(ds => ds <= today && ml(ds) > 0);
  return {days, streak, n: cnt.length, ok: cnt.filter(d => d.ok).length,
    avg: logged.length ? logged.reduce((a, d) => a + d.v, 0) / logged.length : null,
    best: Math.max(0, ...days.map(d => d.v)), today: ml(today), goal: waterGoal(today),
    wkAvg: wk.length ? wk.reduce((a, ds) => a + ml(ds), 0) / wk.length : null};
}
function hwBars(d){
  const W = 320, H = 120, L = 22, R = 4, T = 8, B = 20, mx = Math.max(...d.days.map(x => Math.max(x.v, x.g))), bw = (W-L-R)/HW_DAYS, Y = v => T + (mx - v)/mx*(H-T-B);
  const ticks = [1000, 2000, 3000, 4000, 5000].filter(v => v <= mx);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Litres per day" style="display:block">
    ${ticks.map(v => `<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-dasharray="2 4"/><text x="${L-5}" y="${Y(v)+4}" text-anchor="end" font-size="10" fill="var(--muted)">${v/1000}</text>`).join("")}
    <line x1="${L}" y1="${Y(0)}" x2="${W-R}" y2="${Y(0)}" stroke="var(--line)"/>
    ${d.days.map((x, i) => { const bx = L + i*bw + 1.5, w = bw - 3;
      return (x.v ? `<rect x="${bx.toFixed(1)}" y="${Y(x.v).toFixed(1)}" width="${w.toFixed(1)}" height="${(Y(0)-Y(x.v)).toFixed(1)}" rx="2" fill="${x.ok ? "var(--g2)" : "var(--s4)"}"${x.cur && !x.ok ? ` opacity=".55"` : ""}/>` : "")
        + (x.live ? `<line x1="${(bx-1).toFixed(1)}" x2="${(bx+w+1).toFixed(1)}" y1="${Y(x.g).toFixed(1)}" y2="${Y(x.g).toFixed(1)}" stroke="var(--ink)" stroke-width="2"/>` : ""); }).join("")}
    <text x="${L}" y="${H-5}" font-size="11" fill="var(--muted)">${esc(fmtD(parseYmd(d.days[0].ds)))}</text><text x="${W-R}" y="${H-5}" text-anchor="end" font-size="11" fill="var(--muted)">${esc(fmtD(parseYmd(d.days[HW_DAYS-1].ds)))}</text></svg>`;
}
function hwCard(){
  const d = hwData(), u = (n, x) => hgUnit(n, x);
  return `<section class="card stack g12 hscard"><div class="row between"><span class="label">Stats</span><span class="small muted">Last 4 Weeks</span></div><div class="stats hsstats">
    ${hgTile(hgUnit(d.streak, d.streak===1 ? "Day" : "Days", `<i class="hgfl${d.streak ? "" : " off"}">${FLAME}</i>`), "Streak")}
    ${hgTile(d.avg==null ? "–" : u(hwL(d.avg), "L"), "Avg / Day")}
    ${hgTile(d.n ? u(`${d.ok}/${d.n}`, "Days") : "–", "At Goal")}
    ${hgTile(u(hwL(d.today), `/ ${hwL(d.goal)} L`), "Today")}
    ${hgTile(d.wkAvg==null ? "–" : u(hwL(d.wkAvg), "L"), "Week Avg")}
    ${hgTile(d.best ? u(hwL(d.best), "L") : "–", "Best Day")}
  </div>${hwBars(d)}</section>`;
}
