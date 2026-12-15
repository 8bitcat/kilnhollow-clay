// Provar «Tipsa en vän» och «Fler spel från 8bitcat» (flerspel8.js) i Chromium:
//   1. delningen ger appens riktiga App Store-länk (navigator.share fångas, och kopiera-vägen utan share)
//   2. Fler spel visar den levande listan från appar.8bitcat.io (sidor), och reservlistan utan nät.
//   node tools/dela-prov.mjs     → skärmbilder i shots/dela-*.png, exit 1 vid fel
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const srv = await startServer(0); const PORT = srv.address().port;
const b = await chromium.launch();
let fel = 0;
const ok = (v, m) => { console.log((v ? '✓ ' : '✗ ') + m); if (!v) fel++; };

async function oppna({ offline = false, share = true } = {}) {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  if (offline) await ctx.route(/appar\.8bitcat\.io|mzstatic\.com/, (r) => r.abort());
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript((share) => {
    window.__delat = [];
    if (share) navigator.share = async (d) => { window.__delat.push(d); };
    else { try { delete Navigator.prototype.share; } catch (e) { /* ok */ } navigator.share = undefined; }
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (s) => { window.__delat.push({ kopierat: s }); } } });
  }, share);
  await p.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
  await p.waitForTimeout(800);
  return { ctx, p, errs };
}
const klick = async (p, x, y) => { const [cx, cy] = await p.evaluate(([x, y]) => window.__pp.toClient(x, y), [x, y]); await p.mouse.click(cx, cy); await p.waitForTimeout(200); };

// 1. levande listan + delning via navigator.share
{
  const { ctx, p, errs } = await oppna();
  await klick(p, 30, 10);                                   // «Fler spel» på startskärmen
  ok(await p.evaluate(() => window.__pp.G.menus.open) === 'more', 'Fler spel-rutan öppnas');
  // listan från appar.8bitcat.io (kan ta några sekunder) + Apples ikoner
  await p.waitForFunction(async () => (await import('./js/menus.js')).moreGames().some((a) => /mzstatic/.test(a.ikon || '')), null, { timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(1500);
  const lista = await p.evaluate(async () => (await import('./js/menus.js')).moreGames());
  ok(lista.length > 13 && lista.every((a) => /^https:\/\/apps\.apple\.com\//.test(a.url)), `levande listan: ${lista.length} spel, alla App Store-länkar`);
  ok(lista.some((a) => /mzstatic/.test(a.ikon || '')), 'Apples ikoner (mzstatic)');
  ok(!lista.some((a) => a.id === '6846880461' || a.bundle === 'io.eightbitcat.kilnclay'), 'appen själv står inte i listan');
  await p.screenshot({ path: 'shots/dela-1-flerspel.png' });
  await p.evaluate(() => window.__pp.G.menus.click({ id: 'm:more:next' }));
  await p.waitForTimeout(1500);
  await p.screenshot({ path: 'shots/dela-2-flerspel-sida2.png' });
  await p.evaluate(() => window.__pp.G.menus.click({ id: 'm:dela' }));
  await p.waitForTimeout(300);
  const d = await p.evaluate(() => window.__delat);
  console.log('  delat:', JSON.stringify(d));
  ok(d.length === 1 && d[0].url === 'https://apps.apple.com/app/id6846880461', 'delningen ger https://apps.apple.com/app/id6846880461');
  ok(!/8bitcat\.(io|github)/.test(JSON.stringify(d)), 'ingen 8bitcat-webbsida i delningen');
  await p.screenshot({ path: 'shots/dela-3-delad.png' });
  ok(!errs.length, 'inga JS-fel ' + errs.join(' '));
  await ctx.close();
}
// 2. utan navigator.share: länken kopieras
{
  const { ctx, p } = await oppna({ share: false });
  await p.evaluate(() => window.__pp.G.menus.show('more'));
  await p.evaluate(() => window.__pp.G.menus.click({ id: 'm:dela' }));
  await p.waitForTimeout(300);
  const d = await p.evaluate(() => window.__delat);
  console.log('  kopierat:', JSON.stringify(d));
  ok(d.length === 1 && /https:\/\/apps\.apple\.com\/app\/id6846880461$/.test(d[0].kopierat || ''), 'utan delningsruta kopieras App Store-länken');
  await ctx.close();
}
// 3. utan nät: reservlistan
{
  const { ctx, p, errs } = await oppna({ offline: true });
  await p.evaluate(() => window.__pp.G.menus.show('more'));
  await p.waitForTimeout(1200);
  const lista = await p.evaluate(async () => (await import('./js/menus.js')).moreGames());
  ok(lista.length >= 10 && lista.every((a) => /^img\/more\//.test(a.ikon)), `utan nät: reservlistan (${lista.length} spel, egna ikoner)`);
  await p.screenshot({ path: 'shots/dela-4-offline.png' });
  ok(!errs.length, 'inga JS-fel utan nät ' + errs.join(' '));
  await ctx.close();
}
await b.close(); srv.close();
console.log(fel ? `${fel} fel` : 'allt ok');
process.exit(fel ? 1 : 0);
