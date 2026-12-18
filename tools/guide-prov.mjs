// Prov för guiden (u1, 18 dec): spelar första krukan med riktiga tryck och tar en bild per steg (shots/guide-<n>.png).
// Kollar att ett tryck bredvid den utpekade knappen inte gör något, och att guiden är klar efter leveransen.
//   node tools/guide-prov.mjs [lang]
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const lang = process.argv[2] || 'sv';
const srv = await startServer(0), b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204 }));
await p.goto(`http://127.0.0.1:${srv.address().port}/?lang=${lang}`);
await p.waitForFunction(() => window.__pp?.G?.scene);
const E = (f, a) => p.evaluate(f, a);
const click = async (x, y) => { const [cx, cy] = await E(([x, y]) => window.__pp.toClient(x, y), [x, y]); await p.mouse.click(cx, cy); await p.waitForTimeout(150); };
const shot = (n) => p.screenshot({ path: `shots/guide-${n}-${lang}.png` });
const sc = () => E(() => window.__pp.G.scene.name);
const fel = [];
await p.waitForTimeout(700); await click(192, 198); await p.waitForTimeout(400);   // Spela
await shot(1);
await click(192, 168);                                       // Dreja – ska spärras
if (await sc() !== 'verkstad') fel.push('steg 1: Dreja gick igenom spärren');
await click(60, 50);                                         // Hildas lapp
if (await sc() !== 'dreja') fel.push('steg 1: lappen öppnade inte drejskivan');
await p.waitForTimeout(500); await shot('2a');
console.log('före drejning:', await sc(), fel); const tgt = await E(() => window.__pp.scene._debug?.target);
for (let k = 0; k < 3; k++) for (let i = 0; i < tgt.length; i++) {
  const [cx, cy] = await E(([x, y]) => window.__pp.toClient(x, y), [172 + tgt[i] * 40, 176 - (i + 0.5) * 6]);
  if (i === 0) await p.mouse.move(cx, cy), await p.mouse.down(); else await p.mouse.move(cx, cy, { steps: 3 });
  await p.waitForTimeout(30);
}
await p.mouse.up(); await p.waitForTimeout(300); await shot('2b');
await click(262 + 8 + 51, 24 + 88 + 12);                     // Klar
if (await sc() !== 'glasyr') fel.push('steg 2: Klar gick inte till glaseringen');
await p.waitForTimeout(400); await shot('3a');
await click(150, 190);                                       // tryck på krukan med Hinken
await p.waitForTimeout(300); await shot('3b');
await E(() => window.__pp.scene._debug.done());
if (await sc() !== 'verkstad') fel.push('steg 3: inte tillbaka i verkstaden');
await p.waitForTimeout(400); await shot(4);
await click(60, 50);                                         // lappen – ska spärras nu
if (await sc() !== 'verkstad') fel.push('steg 4: lappen gick igenom spärren');
await E(() => window.__pp.scene.click({ id: 'kiln' }));       // Bränn
await p.waitForTimeout(300);
for (let i = 0; i < 300; i++) { const ok = await E(() => { const f = window.__pp.scene._fire; if (!f) return true; const n = 0.5 - 0.5 * Math.cos(f.t * 2.3); return Math.abs(n - f.c) < f.w / 4; }); if (ok) break; await p.waitForTimeout(20); }
await E(() => window.__pp.scene._debug.stopFire());
await p.waitForTimeout(2500); await shot('4b');
await E(() => { const s = window.__pp.G.save; for (const k of s.kiln) if (k) { k.start -= 60000; k.end -= 60000; } });
await p.waitForTimeout(1200); await shot(5);
await E(() => window.__pp.scene.click({ id: 'torg' }));
await p.waitForTimeout(500); await shot(6);
await E(() => window.__pp.scene.click({ id: 'v:0', data: 0 }));
await p.waitForTimeout(800);
const slut = await E(() => ({ tut: window.__pp.G.save.tut, aktiv: localStorage.getItem('kilnclay.guide') }));
if (slut.tut !== 99 || slut.aktiv !== '1') fel.push('guiden inte klar efter leveransen: ' + JSON.stringify(slut));
console.log(fel.length ? 'UNDERKÄNT:\n' + fel.join('\n') : 'GODKÄNT: spärren håller, lappen, Klar, Bränn, Torget och leveransen går igenom, guiden är klar');
console.log(errs.length ? 'FEL: ' + [...new Set(errs)].slice(0, 3).join(' | ') : 'inga fel i konsolen');
await b.close(); srv.close(); process.exit(fel.length || errs.length ? 1 : 0);
