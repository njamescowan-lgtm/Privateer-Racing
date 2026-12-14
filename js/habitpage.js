"use strict";
/* ============ Habit page: one place to add, edit, group, hide or delete any habit (replaces the Targets lists) ============
   Built-in habits keep their data where it always was; their name, icon, group, When and Hide live in settings.habMeta.
   Life habits keep everything on the habit itself in the private Life store (g = group). */
const HAB_GROUPS = ["Training", "Daily", "Life"];
/* Weekly box order: Training, Daily, Life, then your own groups (Life.groups, private store); only custom habits join those */
const habGroups = () => [...HAB_GROUPS, ...(Life.groups||[]).map(g => g.k)];
const lifeGroup = g => (Life.groups||[]).find(x => x.k===g);
const groupName = g => (lifeGroup(g)||{}).t || g;
const HP_ICOS = HAB_ICOS;
const BUILTIN = {
  wake:{t:"Wake Up", ico:"sun", g:"Daily", auto:1, nowhen:1, extra:["up", "bed"]},
  vit:{t:"Vitamins", ico:"vit", g:"Daily"},
  water:{t:"Water", ico:"water", g:"Daily", extra:["waterL", "waterRestL"]},
  med:{t:"Meditation", ico:"med", g:"Daily"},
  str:{t:"Strength", ico:"str", g:"Training", auto:1},
  ride:{t:"Ride", ico:"ride", g:"Training", auto:1}};
const habMeta = k => Object.assign({}, BUILTIN[k], (Store.settings.habMeta||{})[k]);
async function setHabMeta(k, patch){
  const all = Object.assign({}, Store.settings.habMeta), o = Object.assign({}, all[k], patch);
  Object.keys(o).forEach(x => { if (o[x]==null || o[x]==="" || o[x]===BUILTIN[k][x]) delete o[x]; });
  if (Object.keys(o).length) all[k] = o; else delete all[k];
  await Store.setSettings({habMeta: all});
}
const habGroup = k => { if (BUILTIN[k]) return habMeta(k).g; const g = (lifeHabit(k)||{}).g; return g && (HAB_GROUPS.includes(g) || lifeGroup(g)) ? g : "Life"; };
const habHidden = k => !!(BUILTIN[k] && habMeta(k).hide);

/* Weekly: built-ins take their name, icon, group and When from habMeta; hidden ones drop out; rows sort Training, Daily, Life, your groups */
// Weekly rows: hidden habits out, built-in edits applied, sorted by group
function hpWkItems(items){ return items.filter(it => !habHidden(it.k)).map(it => {
    if (BUILTIN[it.k]){ const m = habMeta(it.k); Object.assign(it, {t:m.t, ico:m.ico, g:m.g}); if (m.when) it.when = m.when; }
    else it.g = habGroup(it.k);
    return it; }).map((it, i) => ({it, i})).sort((a, b) => { const o = habGroups(); return (o.indexOf(a.it.g) - o.indexOf(b.it.g)) || (a.i - b.i); }).map(x => x.it); }
/* Monthly: same names, hidden built-ins left out */
// built-in habit rows carry their edited name and drop when hidden
const HP_BYT = {"Strength":"str", "Ride":"ride", "Wake Up":"wake", "Meditation":"med", "Vitamins":"vit", "Water":"water"};
function hpHabitRows(rows){ return rows.filter(r => { const k = r.act==="lifeday" ? null : (BUILTIN[r.k] ? r.k : HP_BYT[r.t]); if (!k) return true; r.t = habMeta(k).t; return !habHidden(k); }); }

/* one stepper row: built-in targets use the shared tgstep rows */
function tgStepRow(k, label){ const r = TG_ROWS.find(x => x.k===k); if (!r) return "";
  return `<div class="tgrow"><span>${esc(label || r.t)}</span><div class="tgstep"><button type="button" data-act="tgstep" data-k="${r.k}" data-d="-1" aria-label="Lower ${esc(label || r.t)}">−</button><output id="tg-${r.k}" class="num">${tgOut(r, tgVal(r.k))}</output><button type="button" data-act="tgstep" data-k="${r.k}" data-d="1" aria-label="Raise ${esc(label || r.t)}">+</button></div></div>`; }
const hpSeg = (act, k, opts, on) => `<div class="seg" style="display:flex">${opts.map(([v, t]) => `<button type="button" class="f1 h40" data-hp="${act}" data-k="${esc(k)}" data-v="${esc(v)}" aria-pressed="${v===on}">${esc(t)}</button>`).join("")}</div>`;
// custom habits that sit together on Weekly: same group, and avoid habits always after the rest
const hpSibs = h => Life.habits.filter(x => habGroup(x.k)===habGroup(h.k) && !!x.avoid===!!h.avoid);
function habPageHtml(k){
  const b = BUILTIN[k], h = b ? null : lifeHabit(k); if (!b && !h) return "";
  const m = b ? habMeta(k) : h, ic = b ? m.ico : habIco(h), g = habGroup(k), ek = esc(k), name = b ? m.t : h.t;
  let x = `<div class="hphead"><div class="dqtop"><div class="dqttl"><span class="dqslash" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="hpkind">Habit</span>${b && b.auto ? `<span class="chip hpauto">Auto</span>` : ""}</div>${closeBtn}</div><div class="hpplate"><span class="hpico">${lico(ic, 40)}</span><h2 class="hptitle">${esc(name)}</h2></div></div>${habStatsHtml(k)}<section class="card stack g14">`;
  x += `<div class="field" style="margin:0"><label for="hp-name">Name</label><input id="hp-name" class="${b ? "hpname" : "lifename"}" data-k="${ek}" maxlength="30" value="${esc(name)}"></div>`;
  x += `<div class="stack g6"><span class="flbl">Group</span>${hpGrpPick(k, g, b)}</div>`;
  if (!(b && b.nowhen) && !(h && h.avoid)) x += `<div class="field" style="margin:0"><label for="hp-when">When</label><input id="hp-when" class="${b ? "hpwhen" : "lifewhen"}" data-k="${ek}" maxlength="24" value="${esc(m.when||"")}"></div>`;
  x += `<div class="tglist">`;
  if (b) x += tgStepRow(k, "Days a Week") + (b.extra||[]).map(e => tgStepRow(e)).join("");
  else if (h.avoid) x += `<div class="tgrow"><span>Since</span><input type="date" class="lifesince" data-k="${ek}" value="${esc(h.since||"")}" max="${todayKey()}" aria-label="Since"></div>`;
  else x += `<div class="tgrow"><span>Days a Week</span><div class="tgstep"><button type="button" data-hp="tg" data-k="${ek}" data-v="-1" aria-label="Lower Days a Week">−</button><output class="num">${esc(h.tg)}</output><button type="button" data-hp="tg" data-k="${ek}" data-v="1" aria-label="Raise Days a Week">+</button></div></div>`;
  x += `</div>`;
  if (h) x += `<div class="tglist"><div class="tgrow"><span>Rating</span>${hpSeg("rate", k, [["0","Off"],["1","On"]], h.rate ? "1" : "0")}</div><div class="tgrow"><span>Avoid</span>${hpSeg("avoid", k, [["0","Off"],["1","On"]], h.avoid ? "1" : "0")}</div>${h.avoid ? "" : `<div class="tgrow"><span>Days Since</span>${hpSeg("gap", k, [["0","Off"],["1","On"]], h.gap ? "1" : "0")}</div>`}</div>`;
  if (h){ const sib = hpSibs(h), i = sib.indexOf(h); if (sib.length > 1) x += `<div class="tglist"><div class="tgrow"><span>Order</span><div class="tgstep"><button type="button" data-hp="mv" data-k="${ek}" data-v="-1" aria-label="Move up" ${i===0?"disabled":""}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg></button><output class="num">${i+1}<small class="muted">/${sib.length}</small></output><button type="button" data-hp="mv" data-k="${ek}" data-v="1" aria-label="Move down" ${i===sib.length-1?"disabled":""}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></div></div></div>`; }
  x += `<div class="stack g6"><span class="flbl">Icon</span><div class="hpicos">${HP_ICOS.map(i => `<button type="button" data-hp="ico" data-k="${ek}" data-v="${i}" aria-pressed="${i===ic}" aria-label="${i}">${lico(i, 22)}</button>`).join("")}</div></div>`;
  x += `</section><button type="button" class="btn ghost hpbottom${b ? "" : " hpdel"}" data-hp="${b ? "hide" : "del"}" data-k="${ek}">${b ? "Hide Habit" : "Delete Habit"}</button>`;
  return x;
}
// group pills: built-ins pick Daily, Life or Training; custom habits pick any group, plus + to start a new one (named in place)
function hpGrpPick(k, g, b){ const ek = esc(k);
  if (hpNewGrp===k) return `<form class="row g8 hpgadd" data-k="${ek}"><div class="field f1" style="margin:0"><input id="hp-gnew" maxlength="20" aria-label="Group Name" placeholder="Group Name"></div><button class="btn primary">Add</button></form>`;
  return `<div class="daychips hpgrp">${(b ? HAB_GROUPS : habGroups()).map(v => `<button type="button" data-hp="grp" data-k="${ek}" data-v="${esc(v)}" aria-pressed="${v===g}">${esc(groupName(v))}</button>`).join("")}${b ? "" : `<button type="button" class="hpgplus" data-hp="gnew" data-k="${ek}" aria-label="Add Group">+</button>`}</div>`; }
let hpNewGrp = null;
function openHabit(k){ hpNewGrp = null; const html = habPageHtml(k); if (!html) return; openSheet(`<div id="hpbox" data-k="${esc(k)}">${html}</div>`); }
const hpDraw = k => { const box = $("#hpbox"); if (box && box.dataset.k===k) box.innerHTML = habPageHtml(k); };
function openAddHabit(){
  const hidden = Object.keys(BUILTIN).filter(habHidden);
  openSheet(`<div class="hphead"><div class="dqtop"><div class="dqttl"><span class="dqslash" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="hpkind">Habit</span></div>${closeBtn}</div><div class="hpplate"><span class="hpico">${lico("star", 40)}</span><h2 class="hptitle">Add Habit</h2></div></div>
    <form class="row g8 hpadd"><div class="field f1" style="margin:0"><input id="hp-new" maxlength="30" aria-label="Name" placeholder="Name"></div><button class="btn primary">Add</button></form>
    ${(Life.groups||[]).length ? `<span class="label" style="margin-top:14px;display:block">Groups</span><div class="tglist">${Life.groups.map(g => `<div class="tgrow"><input class="hpgname" data-g="${esc(g.k)}" maxlength="20" value="${esc(g.t)}" aria-label="Group Name"><button type="button" class="btn sm ghost hpdel" data-hp="gdel" data-g="${esc(g.k)}">Delete</button></div>`).join("")}</div>` : ""}
    ${hidden.length ? `<span class="label" style="margin-top:14px;display:block">Hidden</span><div class="tglist">${hidden.map(k => `<div class="tgrow"><span>${esc(habMeta(k).t)}</span><button type="button" class="btn sm ghost" data-hp="show" data-k="${k}">Show</button></div>`).join("")}</div>` : ""}`);
}
document.addEventListener("submit", async e => {
  const f = e.target.closest && e.target.closest(".hpadd"); if (!f) return; e.preventDefault();
  const t = f.querySelector("input").value.trim().slice(0,30); if (!t) return;
  if (Life.habits.some(h => h.t.toLowerCase()===t.toLowerCase()) || Object.keys(BUILTIN).some(k => habMeta(k).t.toLowerCase()===t.toLowerCase())){ toast("Already on the list"); return; }
  const k = "h" + Date.now().toString(36); Life.habits.push({k, t, tg:3}); await Life.save(); openHabit(k);
});
document.addEventListener("submit", async e => {
  const f = e.target.closest && e.target.closest(".hpgadd"); if (!f) return; e.preventDefault();
  const k = f.dataset.k, h = lifeHabit(k), t = f.querySelector("input").value.trim().slice(0,20); hpNewGrp = null; if (!h){ hpDraw(k); return; }
  if (t){ const ex = habGroups().find(g => groupName(g).toLowerCase()===t.toLowerCase());
    if (ex && !lifeGroup(ex)){ toast("Already on the list"); hpDraw(k); return; }
    const g = ex || "g" + Date.now().toString(36); if (!ex) Life.groups.push({k:g, t}); h.g = g; await Life.save(); }
  hpDraw(k);
});
document.addEventListener("click", async e => {
  const el = e.target.closest && e.target.closest("[data-hp]"); if (!el) return; const a = el.dataset.hp, k = el.dataset.k, v = el.dataset.v;
  if (a==="gdel"){ const i = Life.groups.findIndex(g => g.k===el.dataset.g); if (i<0) return; const g = Life.groups[i], moved = Life.habits.filter(h => h.g===g.k);
    Life.groups.splice(i, 1); moved.forEach(h => delete h.g); await Life.save(); closeOverlay();
    toast(`${g.t} deleted`, {undo: async () => { Life.groups.splice(Math.min(i, Life.groups.length), 0, g); moved.forEach(h => h.g = g.k); await Life.save(); }}); return; }
  if (a==="open"){ openHabit(k); return; }
  if (a==="add"){ openAddHabit(); return; }
  if (a==="show"){ await setHabMeta(k, {hide:null}); closeOverlay(); toast(`${habMeta(k).t} is back`); return; }
  const b = BUILTIN[k], h = b ? null : lifeHabit(k); if (!b && !h) return;
  if (a==="ico"){ if (b) await setHabMeta(k, {ico:v}); else { h.ico = v; await Life.save(); } hpDraw(k); return; }
  if (a==="gnew" && h){ hpNewGrp = k; hpDraw(k); const i = $("#hp-gnew"); if (i) i.focus(); return; }
  if (a==="grp"){ if (!(b ? HAB_GROUPS : habGroups()).includes(v)) return; if (b) await setHabMeta(k, {g:v}); else { if (v==="Life") delete h.g; else h.g = v; await Life.save(); } hpDraw(k); return; }
  if (a==="tg" && h){ h.tg = Math.min(7, Math.max(1, h.tg + Number(v))); await Life.save(); hpDraw(k); return; }
  if (a==="rate" && h){ if (v==="1") h.rate = 1; else delete h.rate; await Life.save(); hpDraw(k); return; }
  if (a==="gap" && h){ if (v==="1") h.gap = 1; else delete h.gap; await Life.save(); hpDraw(k); return; }
  if (a==="mv" && h){ const sib = hpSibs(h), j = sib.indexOf(h) + Number(v); if (j < 0 || j >= sib.length) return;
    const a1 = Life.habits.indexOf(h), a2 = Life.habits.indexOf(sib[j]); Life.habits[a1] = sib[j]; Life.habits[a2] = h; await Life.save(); hpDraw(k); return; }
  if (a==="avoid" && h){ if (v==="1"){ if (!h.avoid){ h.avoid = 1; h.tg = 7; if (!h.since) h.since = todayKey(); } } else delete h.avoid; await Life.save(); hpDraw(k); return; }
  if (a==="hide" && b){ await setHabMeta(k, {hide:1}); closeOverlay(); toast(`${habMeta(k).t} hidden`, {undo: () => setHabMeta(k, {hide:null})}); return; }
  if (a==="del" && h){ const i = Life.habits.indexOf(h); Life.habits.splice(i, 1); await Life.save(); closeOverlay();
    toast(`${h.t} deleted`, {undo: async () => { Life.habits.splice(Math.min(i, Life.habits.length), 0, h); await Life.save(); }}); return; }
});
document.addEventListener("change", async e => { const el = e.target; if (!el.classList) return;
  if (el.classList.contains("hpname")){ const k = el.dataset.k, val = el.value.trim().slice(0,30); await setHabMeta(k, {t: val || null}); if (!val) el.value = habMeta(k).t; return; }
  if (el.classList.contains("hpgname")){ const g = lifeGroup(el.dataset.g), t = el.value.trim().slice(0,20); if (!g) return;
    if (!t || habGroups().some(x => x!==g.k && groupName(x).toLowerCase()===t.toLowerCase())){ el.value = g.t; if (t) toast("Already on the list"); return; }
    g.t = t; await Life.save(); return; }
  if (el.classList.contains("hpwhen")){ await setHabMeta(el.dataset.k, {when: el.value.trim().slice(0,24) || null}); return; }
});
// the page title follows the name once it's saved
document.addEventListener("change", e => { const el = e.target; if (el && el.id==="hp-name"){ const t = document.querySelector("#hpbox h2"); if (t && el.value.trim()) t.firstChild.textContent = el.value.trim().slice(0,30); } });
