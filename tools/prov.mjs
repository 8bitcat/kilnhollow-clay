// Provkörning: startar spelet i Chromium (liggande iPhone-storlek), spelar första krukan hela vägen
// (beställning → dreja → glasera → bränna → torget → leverera) och tar skärmbilder i shots/.
//   node tools/prov.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const srv = await startServer(0); const PORT = srv.address().port;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${PORT}/?lang=${process.env.SPRAK || 'sv'}`);
await p.waitForTimeout(600);
const shot = (n) => p.screenshot({ path: `shots/${process.env.SPRAK === 'en' ? 'en-' : ''}${n}.png` });
const click = async (x, y) => { const [cx, cy] = await p.evaluate(([x, y]) => window.__pp.toClient(x, y), [x, y]); await p.mouse.click(cx, cy); await p.waitForTimeout(120); };
const scene = () => p.evaluate(() => window.__pp.scene?.name);
await shot('01-start');
await click(192, 198);                       // Spela
console.log('scen:', await scene(), 'ruta:', await p.evaluate(() => window.__pp.G.menus.open));
// guiden: fem steg, sedan «Börja spela»
for (let i = 1; i <= 5; i++) { await shot('00-guide-' + i); await p.evaluate(() => window.__pp.G.menus.click({ id: 'm:guide:next' })); await p.waitForTimeout(150); }
console.log('guiden stängd:', !(await p.evaluate(() => window.__pp.G.menus.open)));
await shot('02-verkstad');
await click(60, 50);                         // första lappen
console.log('scen:', await scene());
// dreja: dra fingret längs målprofilen
const tgt = await p.evaluate(() => window.__pp.scene._debug.target);
for (let k = 0; k < 3; k++) for (let i = 0; i < tgt.length; i++) {
  const y = 176 - (i + 0.5) * 6, x = 172 + tgt[i] * 40;
  const [cx, cy] = await p.evaluate(([x, y]) => window.__pp.toClient(x, y), [x, y]);
  if (i === 0) await p.mouse.move(cx, cy), await p.mouse.down(); else await p.mouse.move(cx, cy, { steps: 3 });
  await p.waitForTimeout(40);
}
await p.mouse.up();
console.log('likhet:', await p.evaluate(() => window.__pp.scene._debug.quality().toFixed(2)));
await shot('03-dreja');
await p.evaluate(() => window.__pp.scene._debug.done());
console.log('scen:', await scene());
await p.evaluate(() => window.__pp.scene._debug.fill('bla'));
await shot('04-glasyr');
await p.evaluate(() => window.__pp.scene._debug.done());
console.log('scen:', await scene());
await shot('05-torkar');
await p.evaluate(() => window.__pp.scene._debug.tapKiln());
await p.waitForTimeout(700);
await shot('06-branning');
await p.evaluate(() => window.__pp.scene._debug.stopFire());
await p.waitForTimeout(1600);
await shot('07-ugn');
// snabba fram: flytta ugnens sluttid
await p.evaluate(() => { const s = window.__pp.G.save; for (const k of s.kiln) if (k) k.end = Date.now() - 1; });
await p.waitForTimeout(300);
await shot('08-hylla');
await click(322, 183);                      // torget
console.log('scen:', await scene());
await shot('09-torg');
await p.evaluate(() => window.__pp.scene._debug.tapVillager(0));
await p.waitForTimeout(500);
await shot('10-levererad');
await p.waitForTimeout(1500);
await shot('11-notis');
const s = await p.evaluate(() => { const s = window.__pp.G.save; return { coins: s.coins, stars: s.stars, tut: s.tut, delivered: s.delivered, book: Object.keys(s.book) }; });
console.log('läge:', JSON.stringify(s));
await p.evaluate(() => window.__pp.G.menus.hide());
await p.evaluate(() => window.__pp.G.goto('bok', { tab: 'bygg' })); await shot('12-bygg');
await p.evaluate(() => window.__pp.G.goto('bok', { tab: 'glasyr' })); await shot('13-glasyrer');
await p.evaluate(() => window.__pp.G.goto('bok', { tab: 'bok' })); await shot('14-krukbok');
await p.evaluate(() => window.__pp.G.butik.show('test')); await p.waitForTimeout(100); await shot('15-butik');
await p.evaluate(() => { window.__pp.G.butik.hide(); window.__pp.G.menus.show('gift'); }); await p.waitForTimeout(100); await shot('16-gava');
await p.evaluate(() => window.__pp.G.menus.show('settings')); await p.waitForTimeout(100); await shot('17-installningar');
await p.evaluate(() => window.__pp.G.menus.show('more')); await p.waitForTimeout(300); await shot('18-flerspel');
console.log(errs.length ? 'FEL:\n' + errs.join('\n') : 'inga fel i konsolen');
await b.close(); srv.close();
