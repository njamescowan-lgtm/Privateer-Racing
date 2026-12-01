const { chromium } = require("playwright");
(async()=>{ const b=await chromium.launch(); const p=await b.newPage(); p.on('pageerror',e=>console.log('ERR',e.stack.split('\n').slice(0,2).join(' '))); p.on('console',m=>console.log(m.type(),m.text()));
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(2500); await b.close(); })();
