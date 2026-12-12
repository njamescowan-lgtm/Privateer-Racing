/* ----- Mottos: one rotating line on the Weekly page, one rotating tip on Today.
   The words live only in settings (filled from a private merge file or Settings), never in code. ----- */
const mottoList = () => (Store.settings.mottos || []).map(s => String(s).trim()).filter(Boolean);
const tipList = () => (Store.settings.tips || []).filter(x => x && (x.t || x.s));
let mottoIdx = Number(lsGet("dh-motto", 0)) || 0;
function mottoHtml(){ const m = mottoList(); if (!m.length) return ""; return `<div class="mplate">${esc(m[mottoIdx % m.length])}</div>`; }
function tipHtml(){ const t = tipList(); if (!t.length) return "";
  const day = Math.floor((parseYmd(todayKey()) - new Date(2020, 0, 6)) / 86400000), x = t[((day % t.length) + t.length) % t.length];
  return `<div class="mhead">${x.t ? `<b>${esc(x.t)}</b>` : ""}${x.s ? `<span>${esc(x.s)}</span>` : ""}</div>`; }

/* each time the Weekly page is opened, the next motto */
let mottoLastTab = null;
function mottoTick(){ if (tab==="weekly" && mottoLastTab!=="weekly"){ const n = mottoList().length; if (n){ mottoIdx = (mottoIdx + 1) % n; try { localStorage.setItem("dh-motto", String(mottoIdx)); } catch(e){} } } mottoLastTab = tab; }

/* Settings › Mottos */
function mottosCard(){
    const tips = tipList().map(x => [x.t, x.s].filter(Boolean).join(" | ")).join("\n");
    return `<section class="card stack"><h3 class="t22">Mottos</h3>
      <div class="field"><label for="mo-weekly">Weekly</label><textarea id="mo-weekly" rows="3" maxlength="600">${esc(mottoList().join("\n"))}</textarea></div>
      <div class="field"><label for="mo-tips">Today Tips</label><textarea id="mo-tips" rows="4" maxlength="1200">${esc(tips)}</textarea></div>
</section>`;
}
/* saves when you leave a box */
document.addEventListener("change", e => { if (e.target && (e.target.id==="mo-weekly" || e.target.id==="mo-tips")) saveMottos(); });
async function saveMottos(){
  const lines = id => ($("#"+id).value || "").split("\n").map(s => s.trim()).filter(Boolean);
  const tips = lines("mo-tips").map(l => { const [t, ...r] = l.split("|"); return {t: t.trim(), s: r.join("|").trim()}; });
  await Store.setSettings({mottos: lines("mo-weekly").slice(0, 20), tips: tips.slice(0, 20)}); }
