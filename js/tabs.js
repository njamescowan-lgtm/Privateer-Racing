"use strict";
/* ============ Tabs: Today · Weekly · Monthly · Plan · Race (Dec 10) ============
   Weekly = Weekly Alignment as a page (log or fix any past day), with the training recap and load under it.
   Monthly = the Life tab (calendar months, view only; tap a week to fix it on Weekly).
   Plan = Week / Month / History (History is the old Log list). The Progress page is retired: Season lives on Race. */

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
// how far back Weekly and Monthly go: to the first thing ever logged
function firstLogDate(){
  let m = todayKey();
  const see = d => { if (d && d < m) m = d; };
  (Store.daily||[]).forEach(x => see(x.date)); (Store.sessions||[]).forEach(x => see(x.date)); (Store.mind||[]).forEach(x => see(x.date));
  (Store.weights||[]).forEach(x => see(x.date)); Object.keys(Life.days||{}).forEach(see);
  return m;
}
const monOf = ds => { const d = parseYmd(ds); return addDays(d, -((d.getDay()+6)%7)); };
function wkMinOff(){ const a = monOf(firstLogDate()), b = monOf(todayKey()); return Math.min(-1, -Math.round((b - a) / (7*86400000))); }
function moMinOff(){ const a = parseYmd(firstLogDate()), b = new Date(); return Math.min(-1, -((b.getFullYear()-a.getFullYear())*12 + b.getMonth() - a.getMonth())); }

/* ----- Weekly page ----- */
function renderWeeklyPage(c){
  let h = `<div id="wkbox" class="wkpage">${wkHtml(true)}</div>`;
  const pw = c.wk + wkOff;
  if (pw >= 0){ const keep = progWk; progWk = pw; try { h += weekCard(c); } finally { progWk = keep; } }
  if (wkOff===0 && loadWeeks(c) >= 2) h += loadCard(c);
  view.innerHTML = h;
}

/* ----- Plan › History: every activity ever logged ----- */
function renderHistory(){
  renderLog();
  const t = view.querySelector("h2.t28"); if (t) t.remove();
  view.insertAdjacentHTML("afterbegin", planSeg());
}

/* ----- Race: the season (was Progress › Season) ----- */
{ const _rr = renderRace; renderRace = () => { _rr(); const c = current();
    let h = ""; try { h = phaseLineCard(c) + dhSeasonCard() + streaksCard(c) + benchCard() + (typeof ptestCard==="function" ? ptestCard() : "") + testsCard() + skillsCard(c) + strengthLogCard(); } catch(e){ console.warn("season", e); }
    view.insertAdjacentHTML("beforeend", `<h2 class="t28" style="margin-top:8px">Season</h2>${h}`); }; }

/* ----- Today: + Log Activity, and the Weekly row opens the Weekly page ----- */
// Weekly is a tab now, so Today keeps only the two one-tap actions: log an activity, add water
// the water pill fills left to right toward today's goal and turns green when it's reached
weeklyRow = () => { if (!wkFullPrev) wkFullPrev = wkFullNow(); const ds = todayKey(), ml = (dailyFor(ds)||{}).water || 0, f = Math.min(1, ml / waterGoal(ds));
  return `<div class="row g8 todayacts"><button class="btn ghost f1" data-act="quicklog">+ Log Activity</button><button class="btn wpill${f>=1?" done":""}" style="--wf:${Math.round(f*100)}%" data-act="water" data-d="250" aria-label="Add 250 ml water, ${+(ml/1000).toFixed(2)} of ${+(waterGoal(ds)/1000).toFixed(2)} L">+250 ml<small class="num">${+(ml/1000).toFixed(2)} / ${+(waterGoal(ds)/1000).toFixed(2)} L</small></button></div>`; };
TEAM.clicks.unshift(async (a, t) => {
  if (a==="weekly"){ tab = "weekly"; wkOff = 0; wkOpen = null; lsSet("dh-tab", tab); render(); window.scrollTo(0,0); return true; }
  if (a==="gowk"){ tab = "weekly"; wkOff = Math.max(wkMinOff(), Math.min(0, Number(t.dataset.v)||0)); wkOpen = null; lsSet("dh-tab", tab); render(); window.scrollTo(0,0); return true; }
  if (a==="gotoprog"){ tab = "race"; lsSet("dh-tab", tab); render(); window.scrollTo(0,0); return true; }
  return false; });
/* One filled orange button per screen: the main block button (or the first one) stays orange, the rest are outlined */
function markPrimary(){
  [$("#view"), ...document.querySelectorAll("#overlay .sheet")].forEach(root => { if (!root) return;
    const all = [...root.querySelectorAll(".btn.primary")].filter(b => !b.closest("[hidden]"));
    const keep = all.find(b => b.classList.contains("block")) || all[0];
    all.forEach(b => b.classList.toggle("alt", b !== keep)); });
}
{ let q = 0; const mo = new MutationObserver(() => { if (q) return; q = requestAnimationFrame(() => { q = 0; markPrimary(); }); });
  [$("#view"), $("#overlay")].forEach(el => el && mo.observe(el, {childList:true, subtree:true})); }
