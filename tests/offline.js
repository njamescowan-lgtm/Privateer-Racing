// Offline check: install the service worker, go offline, reload, and the app still boots. Run: node tests/offline.js
const { chromium } = require("playwright"); const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."); const TYPES = {".html":"text/html",".js":"text/javascript",".css":"text/css",".png":"image/png",".webmanifest":"application/manifest+json"};
const server = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, {"Content-Type": TYPES[path.extname(p)] || "application/octet-stream"}); fs.createReadStream(p).pipe(res); });
(async () => {
  await new Promise(r => server.listen(0, r)); const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch(); const ctx = await browser.newContext(); await ctx.addInitScript(() => { window.PR_TEST = 1; });
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto(url); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.waitForTimeout(800);
  await ctx.setOffline(true); await page.reload(); await page.waitForFunction(() => window.PR_EVAL && window.PR_EVAL("Store.ready"), null, {timeout: 8000});
  const ok = await page.evaluate(() => !!document.querySelector("#view .card, #view .brief")); await browser.close(); server.close();
  if (!ok || errs.length) { console.log("FAIL offline", errs); process.exit(1); } console.log("PASS: boots offline from the service worker cache");
})().catch(e => { console.error("FAIL", e.message); process.exit(1); });
