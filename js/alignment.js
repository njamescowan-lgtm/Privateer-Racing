"use strict";
/* ============ Daily Alignment: one pane, habits live in Weekly Alignment ============ */
const LICO = {
  thermo:'<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v7"/>',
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
  phone:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M7 2.5l10 19"/>',
  dog:'<path d="M8 8.5C8 6.3 9.8 5 12 5s4 1.3 4 3.5V13c0 3-1.8 5.5-4 5.5S8 16 8 13z"/><path d="M8.5 6.3C6.4 5.2 3.5 6.2 3.5 9.5c0 2.1 1 3.6 2.6 3.8L8 10.5M15.5 6.3c2.1-1.1 5-.1 5 3.2 0 2.1-1 3.6-2.6 3.8L16 10.5"/><path d="M10.5 10.5v.5M13.5 10.5v.5M11 14.5h2l-1 1z"/>',
  paw:'<path d="M12 12.5c-2.6 0-5 3.2-5 5.3 0 1.5 1.2 2.2 2.5 2.2 1 0 1.6-.6 2.5-.6s1.5.6 2.5.6c1.3 0 2.5-.7 2.5-2.2 0-2.1-2.4-5.3-5-5.3z"/><circle cx="5.3" cy="10.7" r="1.8"/><circle cx="9.3" cy="6.2" r="2"/><circle cx="14.7" cy="6.2" r="2"/><circle cx="18.7" cy="10.7" r="1.8"/>',
  bed:'<path d="M3 19V5.5M3 15h18v4M21 15v-2.5a3 3 0 0 0-3-3h-7.5V15"/><circle cx="6.8" cy="11.5" r="1.8"/>',
  cup:'<path d="M4.5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM16.5 10.5h1.5a2.5 2.5 0 0 1 0 5h-2M8 3v3M11.5 3v3M15 3v3"/>',
  apple:'<path d="M12 8c-1.5-1-3.2-1.3-4.7-.8C4.8 8 3.8 10.6 4.3 13.5c.6 3.7 3 7 5.2 7 .9 0 1.5-.5 2.5-.5s1.6.5 2.5.5c2.2 0 4.6-3.3 5.2-7 .5-2.9-.5-5.5-3-6.3-1.5-.5-3.2-.2-4.7.8zM12 8c0-2.2.9-3.8 2.8-5"/>',
  bottle:'<path d="M9.5 2.5h5M10.5 2.5V5L9 7.5V20a1.5 1.5 0 0 0 1.5 1.5h3A1.5 1.5 0 0 0 15 20V7.5L13.5 5V2.5M9 12h6"/>',
  tooth:'<path d="M7.5 3.5C5.3 3.5 3.8 5.3 3.8 7.8c0 2.4 1.3 3.9 1.8 6.1.6 2.7.8 6.6 2.7 6.6 1.6 0 1.4-4.5 3.7-4.5s2.1 4.5 3.7 4.5c1.9 0 2.1-3.9 2.7-6.6.5-2.2 1.8-3.7 1.8-6.1 0-2.5-1.5-4.3-3.7-4.3-1.9 0-2.8 1-4.5 1s-2.6-1-4.5-1z"/>',
  scale:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M7.5 10a6 6 0 0 1 9 0l-2.5 2.3a2.6 2.6 0 0 0-4 0z"/>',
  run:'<circle cx="15" cy="4.5" r="2"/><path d="M5 20.5l3.5-.5 2-3.5M13.5 21l1-4.5-3-3 1.5-5-3.5 1-2 3M13 8.5l2 3 3.5 1"/>',
  bike:'<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5L9 9.5h6.5M12 16.5L9 9.5M12 16.5l4-5.5M18.5 16.5L15.5 7H18M8 7.5h3"/>',
  stretch:'<circle cx="12" cy="4" r="2"/><path d="M4.5 8.5L12 10l7.5-1.5M12 10v5l-4 6M12 15l4 6"/>',
  tree:'<path d="M12 2.5l5 7h-3l4.5 6h-13L10 9.5H7zM12 15.5V21.5"/>',
  snow:'<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4.5L12 6.5l2.5-2M9.5 19.5l2.5-2 2.5 2"/>',
  flame:'<path d="M12 21.5c-3.9 0-6.8-2.6-6.8-6.3 0-3.1 1.9-5.2 3.4-7.1.3 1.5 1.1 2.7 2.3 3.2-.2-3.3 1.2-6.3 3.5-8.3.4 2.9 2.1 4.5 3.4 6.3 1 1.4 1.9 3.3 1.9 5.9 0 3.7-2.9 6.3-7.7 6.3z"/>',
  breath:'<path d="M3 8.5h10.5a3 3 0 1 0-3-3M3 12.5h15a3 3 0 1 1-3 3M3 16.5h6"/>',
  brain:'<path d="M12 5.5a3 3 0 0 0-5.6-1.4A3 3 0 0 0 4 8a3.2 3.2 0 0 0-.4 5.2A3.5 3.5 0 0 0 7 18.5a3 3 0 0 0 5 1.5zM12 5.5a3 3 0 0 1 5.6-1.4A3 3 0 0 1 20 8a3.2 3.2 0 0 1 .4 5.2 3.5 3.5 0 0 1-3.4 5.3 3 3 0 0 1-5 1.5"/>',
  pen:'<path d="M16 3.5l4.5 4.5L8.5 20H4v-4.5zM13.5 6l4.5 4.5"/>',
  music:'<path d="M9 18V5.5l11-2V16"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  smile:'<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2M9 9.5v.5M15 9.5v.5"/>',
  sparkle:'<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9zM18.5 15.5l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z"/>',
  leaf:'<path d="M12 21v-9M12 12c0-4.2 2.6-7 7-7 0 4.4-2.8 7-7 7zM12 15.5c0-3-2.2-5-6-5 0 3.3 2.4 5 6 5z"/>',
  home:'<path d="M3 11l9-7.5 9 7.5M5.5 9v11.5h13V9M10 20.5v-6h4v6"/>',
  people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20.5c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.9a3.2 3.2 0 0 1 0 6.2M18 14.8c2.1.7 3.5 3 3.5 5.7"/>',
  chat:'<path d="M4 5.5h16v11H9.5L4 20.5z"/>',
  laptop:'<rect x="4.5" y="4.5" width="15" height="11" rx="1.5"/><path d="M2.5 19.5h19"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  camera:'<path d="M3.5 8.5a2 2 0 0 1 2-2H8l1.5-2h5l1.5 2h2.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
  nodrink:'<path d="M8 3h8l-.4 5a3.6 3.6 0 0 1-7.2 0zM12 11.6v8.4M8.5 20.5h7M4 4l16 16"/>'
};
const HAB_ICOS = ["flag", "star", "target", "heart", "smile", "people", "chat", "dog", "paw", "home", "sparkle", "water", "bottle", "cup", "vit", "fork", "apple", "tooth", "scale", "bed", "moon", "sun", "walk", "run", "bike", "ride", "str", "stretch", "tree", "snow", "flame", "med", "breath", "brain", "book", "pen", "music", "camera", "leaf", "coin", "laptop", "clock", "cal", "phone", "nodrink", "chili"];
const lico = (k, px) => `<svg viewBox="0 0 24 24" width="${px||24}" height="${px||24}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LICO[k]||LICO.flag}</svg>`;
const habIco = h => LICO[h.ico] ? h.ico : (h.rate ? "chili" : "flag");
/* Daily Alignment is one pane (one mood a day, no Evening section since Dec 10) */
function dqPanes(ds, preset){
    const sh = overlay.querySelector(".dqsheet"); if (!sh) return;
    sh.classList.add("dq2"); const inner = sh.querySelector(".in"), head = inner && inner.querySelector(".dqhead"), end = sh.querySelector('[data-act="savedaily"]'); if (!head || !end) return;
    const am = document.createElement("div"); am.className = "dqpane";
    let n = head.nextElementSibling; const mov = []; while (n && n!==end){ mov.push(n); n = n.nextElementSibling; } mov.forEach(x => am.append(x));
    end.before(am);
  }
