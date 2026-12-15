// Prov för 1.1: vintermarknaden (handelse.js), språktavlan och Game Center-koden utan fel.
//   node tools/vinter-prov.mjs [språk]   → shots/vinter-*.png, «allt ok» eller felen
// Startar spelet med ?vinter=1 (händelsen på) och ett nytt spel, lämnar tre krukor genom state-funktionerna,
// tar vintergåvan och kollar att uppdraget, belöningen och snön syns. Inga JS-fel får förekomma.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LANG = process.argv[2] || 'sv';
const PORT = +(process.env.PP_PORT || 8971);
await startServer(PORT);
fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1152, height: 648 } });
const fel = [];
page.on('pageerror', (e) => fel.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) fel.push('console: ' + m.text()); });
await page.route(/stats\.8bitcat\.io|kilnclay\.8bitcat\.io|appar\.8bitcat\.io/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${PORT}/index.html?vinter=1&lang=${LANG}`);
await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
const shot = (n) => page.screenshot({ path: path.join(ROOT, 'shots', `vinter-${LANG}-${n}.png`) });
await page.waitForTimeout(400);
await shot('1-start-nytt');
// ett spel med en del gjort, så att kortet visar framsteg
const r = await page.evaluate(async () => {
  const { G } = window.__pp;
  G.ensureSave();
  localStorage.setItem('kilnclay.guide', '1');
  const H = await import('/js/handelse.js');
  const s = G.save;
  const ut = { ev0: JSON.stringify(H.ev(s)) };
  ut.gava = JSON.stringify(H.claimGift(s));
  ut.gava2 = JSON.stringify(H.claimGift(s));       // andra gången samma dag: null
  ut.d1 = JSON.stringify(H.onDeliver(s)); ut.d2 = JSON.stringify(H.onDeliver(s)); ut.d3 = JSON.stringify(H.onDeliver(s));
  ut.d4 = JSON.stringify(H.onDeliver(s));          // efter klart uppdrag: null
  s.ev.days = 4; s.ev.done = false; s.ev.n = 2;    // dag fem, sista krukan ger seladon
  ut.final = JSON.stringify(H.onDeliver(s));
  ut.seladon = !!s.glazes.seladon;
  const GCm = await import('/js/gamecenter.js');
  ut.mal = JSON.stringify(GCm.gcMal(s, 3));
  ut.gc = JSON.stringify(GCm.gcState());
  s.ev.days = 2; s.ev.done = false; s.ev.n = 1; s.ev.final = false;
  G.persist();
  G.goto('start');
  return ut;
});
console.log(r);
const ok = (c, m) => { if (!c) fel.push('FEL: ' + m); };
ok(JSON.parse(r.gava)?.lera === 8, 'vintergåvan');
ok(r.gava2 === 'null', 'gåvan två gånger samma dag');
ok(r.d1 === 'null' && r.d2 === 'null' && JSON.parse(r.d3)?.task, 'uppdraget efter tre krukor');
ok(r.d4 === 'null', 'uppdraget två gånger samma dag');
ok(JSON.parse(r.final)?.final === 'seladon' && r.seladon, 'slutbelöningen');
ok(JSON.parse(r.mal).vintermarknaden === 100, 'prestationen vintermarknaden');
await page.waitForTimeout(500);
await shot('2-start');
await page.evaluate(() => window.__pp.G.menus.show('event'));
await page.waitForTimeout(300);
await shot('3-handelse');
await page.evaluate(() => { window.__pp.G.menus.hide(); window.__pp.G.goto('torg'); });
await page.waitForTimeout(500);
await shot('4-torg');
await page.evaluate(() => { window.__pp.G.goto('start'); window.__pp.G.menus.show('settings'); });
await page.waitForTimeout(300);
await shot('5-installningar');
await page.evaluate(() => window.__pp.G.menus.click({ id: 'm:langs' }));
await page.waitForTimeout(300);
await shot('6-sprak');
await b.close();
console.log(fel.length ? fel.join('\n') : 'allt ok');
process.exit(fel.length ? 1 : 0);
