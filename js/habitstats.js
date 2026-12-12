"use strict";
/* ============ Monthly: a stats card for each rated Life habit ============
   Built only from the Life store (Life.days / Life.rates), so it never reaches race data, crew or briefs.
   Stats run to the end of the month on screen (today for this month); the window is the last 12 Mon-Sun weeks. */
const HS_WKS = 12;
const hsRateCol = r => !r ? "color-mix(in srgb, var(--muted) 45%, transparent)" : ["var(--s4)", "var(--s3)", "var(--s2)", "var(--s1)", "color-mix(in srgb, var(--s1) 70%, #000)"][Math.min(5, Math.max(1, Math.round(r))) - 1];
function hsData(h, days){
  const today = todayKey(), end = days[days.length-1] < today ? days[days.length-1] : today;
  const all = Object.keys(Life.days).filter(ds => ds <= end && lifeDone(ds, h.k)).sort();
  const m0 = monOf(end), wk = Array.from({length:HS_WKS}, (_,i) => { const a = addDays(m0, -7*(HS_WKS-1-i)); const ds = Array.from({length:7}, (_,j) => ymd(addDays(a, j))); const on = ds.filter(d => d <= end && lifeDone(d, h.k)); const rs = on.map(d => lifeRate(d, h.k)).filter(Boolean);
    return {a: ymd(a), n: on.length, r: rs.length ? rs.reduce((x,y)=>x+y,0)/rs.length : null}; });
  const w0 = wk[0].a, win = all.filter(ds => ds >= w0), first = all[0];
  // only count weeks since the first entry, so a new habit isn't averaged over empty weeks
  const live = first ? wk.filter(w => ymd(addDays(parseYmd(w.a), 6)) >= first) : [];
  const rs = win.map(ds => lifeRate(ds, h.k)).filter(Boolean);
  const gap = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
  const yr = ymd(addDays(parseYmd(end), -365)), yAll = all.filter(ds => ds >= yr);
  let longest = 0; yAll.forEach((ds, i) => { if (i) longest = Math.max(longest, gap(yAll[i-1], ds)); }); if (yAll.length) longest = Math.max(longest, gap(yAll[yAll.length-1], end));
  const pm = moDays(lifeMoOff - 1);
  return {end, wk, win, rs, last: all[all.length-1] || null, since: all.length ? gap(all[all.length-1], end) : null,
    perMo: live.length ? win.length / (live.length*7) * 30.44 : null, avgR: rs.length ? rs.reduce((x,y)=>x+y,0)/rs.length : null,
    longest: yAll.length > 1 || (yAll.length && gap(yAll[0], end) > 0) ? longest : null,
    mo: days.filter(ds => ds <= end && lifeDone(ds, h.k)).length, pmo: pm.filter(ds => lifeDone(ds, h.k)).length, pmName: MON[parseYmd(pm[0]).getMonth()],
    atTg: live.filter(w => w.n >= h.tg).length, nLive: live.length, tg: h.tg};
}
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
/* every rated entry as a dot (1-5), with a running average of the last 5 */
function hsTrend(d, h){
  const pts = d.win.map(ds => ({ds, r: lifeRate(ds, h.k)})).filter(p => p.r); if (pts.length < 2) return "";
  const W = 320, H = 120, L = 18, R = 6, T = 10, B = 20, t0 = parseYmd(d.wk[0].a).getTime(), t1 = parseYmd(d.end).getTime(), sp = Math.max(t1 - t0, 86400000);
  const X = ds => L + (parseYmd(ds).getTime() - t0)/sp*(W-L-R), Y = v => T + (5 - v)/4*(H-T-B);
  const avg = pts.map((p,i) => { const s = pts.slice(Math.max(0, i-4), i+1); return s.reduce((a,x)=>a+x.r,0)/s.length; });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Rating trend" style="display:block">
    ${[1,3,5].map(v => `<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L-5}" y="${Y(v)+4}" text-anchor="end" font-size="11" fill="var(--muted)">${v}</text>`).join("")}
    ${pts.map(p => `<circle cx="${X(p.ds).toFixed(1)}" cy="${Y(p.r).toFixed(1)}" r="4" fill="${hsRateCol(p.r)}"/>`).join("")}
    <path d="${pts.map((p,i) => `${i?"L":"M"}${X(p.ds).toFixed(1)},${Y(avg[i]).toFixed(1)}`).join("")}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>
    <text x="${L}" y="${H-5}" font-size="11" fill="var(--muted)">${esc(fmtD(parseYmd(d.wk[0].a)))}</text><text x="${W-R}" y="${H-5}" text-anchor="end" font-size="11" fill="var(--muted)">${esc(fmtD(parseYmd(d.end)))}</text></svg>`;
}
/* the month on screen as a calendar, done days filled by rating */
function hsMonthDots(h, days){
  const pad = (parseYmd(days[0]).getDay()+6)%7;
  return `<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;text-align:center;font-size:12px">${"MTWTFSS".split("").map(x => `<span class="muted">${x}</span>`).join("")}${"<span></span>".repeat(pad)}${days.map(ds => { const on = lifeDone(ds, h.k), r = lifeRate(ds, h.k);
    return `<span class="num" style="aspect-ratio:1;border-radius:50%;display:grid;place-items:center;font-weight:600;${on ? `background:${hsRateCol(r)};color:${r>=4?"#fff":"#141414"}` : `background:var(--surface2);color:var(--muted)`}">${parseYmd(ds).getDate()}</span>`; }).join("")}</div>`;
}
function hsCard(h, days, vis){
  const d = hsData(h, days), cur = lifeMoOff === 0, nm = cur ? "This Month" : MON[parseYmd(days[0]).getMonth()];
  const fx = v => v==null ? "–" : (Math.round(v*10)/10).toFixed(1);
  const tile = (v, l) => `<div class="stat hsstat"><b>${v}</b><span>${l}</span></div>`;
  const unit = (n, u, col) => `<em class="num"${col?` style="color:${col}"`:""}>${n}</em><small>${u}</small>`;
  const sinceCol = d.since==null ? null : d.since <= 7 ? "var(--g2)" : d.since <= 14 ? "var(--s4)" : "var(--s1)";
  const vs = vis || "bars", viz = vs==="trend" ? hsTrend(d, h) : vs==="dots" ? hsMonthDots(h, days) : hsBars(d);
  return `<section class="card stack g12 hscard"><div class="row between"><span class="label row g6" style="align-items:center">${lico(habIco(h), 18)}${esc(h.t)}</span><span class="small muted">Last ${HS_WKS} Weeks</span></div>
    <div class="stats hsstats">
      ${tile(d.since==null ? "–" : unit(d.since, d.since===1 ? "Day" : "Days", sinceCol), "Since Last")}
      ${tile(fx(d.perMo), "Per Month")}
      ${tile(d.avgR==null ? "–" : `${fx(d.avgR)}<i class="hschili">${hsChili(20)}</i>`, "Avg Rating")}
      ${tile(d.mo, nm)}
      ${tile(d.longest==null ? "–" : unit(d.longest, "Days"), "Longest Gap")}
      ${tile(d.nLive ? unit(`${d.atTg}/${d.nLive}`, "Wks") : "–", "At Target")}
    </div>${d.win.length ? viz : ""}</section>`;
}
{ const _rl = renderLife; renderLife = function(c){ _rl(c);
    const hs = Life.habits.filter(h => h.rate && !h.avoid); if (!hs.length) return;
    const days = moDays(lifeMoOff); view.insertAdjacentHTML("beforeend", hs.map(h => hsCard(h, days)).join("")); }; }
