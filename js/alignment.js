"use strict";
/* ============ Daily Alignment: one pane, habits live in Weekly Alignment ============ */
const LICO = {
  water:'<path d="M12 3c3.5 4.4 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 2.5-6.6 6-11z"/>',
  vit:'<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-40 12 12)"/><path d="M9.3 9.3l5.4 5.4" transform="rotate(5 12 12)"/>',
  med:'<path d="M12 19c-4.5 0-7.5-2.3-8.5-5.5 3.5 0 6.5 1.5 8.5 5.5zM12 19c4.5 0 7.5-2.3 8.5-5.5-3.5 0-6.5 1.5-8.5 5.5zM12 19c-2.2-2.2-3.2-4.5-3.2-7.2 0-2.3 1.2-4.6 3.2-6.8 2 2.2 3.2 4.5 3.2 6.8 0 2.7-1 5-3.2 7.2z"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  flag:'<path d="M5 21V3.5M5 4h12l-2.5 4.5L17 13H5"/>',
  heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  coin:'<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.6-.8-1.5-1.2-2.6-1.2-1.6 0-2.6.8-2.6 2s1 1.6 2.7 2c1.7.4 2.8.9 2.8 2.1s-1.1 2-2.8 2c-1.2 0-2.2-.5-2.8-1.3M12 6.5V8M12 16v1.5"/>',
  chili:'<path d="M14.5 5.5c-.3-1.6.6-3 2-3.5"/><path d="M12.6 6.8c2.2-1.5 5.3-.6 6 2 .8 3-1.6 6.6-5.6 9.4-3.4 2.4-7.7 3.6-9.6 2.6-.9-.5-.5-1.4.4-1.9 3-1.6 5.3-3.6 6.5-6.4.8-1.9 1-4.3 2.3-5.7z"/>',
  book:'<path d="M4 19.5V5.5A2.5 2.5 0 0 1 6.5 3H20v14H6.5A2.5 2.5 0 0 0 4 19.5zm0 0A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  walk:'<circle cx="13" cy="4" r="2"/><path d="M10 21l2-6 3 3v3M9 12l2-4 4 2 2 3M11 8l-3 2-1 3"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  fork:'<path d="M7 3v7a2 2 0 0 0 4 0V3M9 10v11M17 21V3c-2 0-3.5 2-3.5 5.5S15 13 17 13"/>',
  str:'<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>',
  ride:'<path d="M2 20l7-12 4 6 3-4 6 10H2z"/>',
  phone:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M7 2.5l10 19"/>'
};
const HAB_ICOS = ["flag", "heart", "coin", "chili", "book", "walk", "star", "sun", "fork", "phone"];
const lico = (k, px) => `<svg viewBox="0 0 24 24" width="${px||24}" height="${px||24}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LICO[k]||LICO.flag}</svg>`;
const habIco = h => LICO[h.ico] ? h.ico : (h.rate ? "chili" : "flag");
/* Daily Alignment is one pane (one mood a day, no Evening section since Dec 10) */
{ const _oda = openDaily; openDaily = (ds, preset) => { _oda(ds, preset);
    const sh = overlay.querySelector(".dqsheet"); if (!sh) return;
    sh.classList.add("dq2"); const inner = sh.querySelector(".in"), head = inner && inner.querySelector(".dqhead"), end = sh.querySelector('[data-act="savedaily"]'); if (!head || !end) return;
    const am = document.createElement("div"); am.className = "dqpane";
    let n = head.nextElementSibling; const mov = []; while (n && n!==end){ mov.push(n); n = n.nextElementSibling; } mov.forEach(x => am.append(x));
    end.before(am);
  }; }
