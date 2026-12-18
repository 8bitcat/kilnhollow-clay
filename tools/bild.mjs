// Snabba skärmbilder av en scen för att kolla en ändring (rapportens förslag 18 dec).
//   node tools/bild.mjs <namn> "<js som körs i sidan, får G och vänta(ms)>" [lang]
// Bilden: shots/<namn>-<lang>.png i 844×390 (iPhone liggande, dpr 2).
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const [namn, kod, lang = 'sv', extra = ''] = process.argv.slice(2);   // extra: t.ex. '&vinter=1'
const srv = await startServer(0), b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204 }));
await p.goto(`http://127.0.0.1:${srv.address().port}/?lang=${lang}&testkop=1${extra}`);
await p.waitForFunction(() => window.__pp?.G?.scene);
await p.evaluate(`(async () => { const G = window.__pp.G; const vänta = (ms) => new Promise((r) => setTimeout(r, ms)); ${kod} })()`);
await p.waitForTimeout(300);
await p.screenshot({ path: `shots/${namn}-${lang}.png` });
console.log(`shots/${namn}-${lang}.png`, errs.length ? 'FEL (' + errs.length + '): ' + [...new Set(errs.map((e) => e.split('\n')[0]))].slice(0, 3).join(' | ') : 'inga fel');
await b.close(); srv.close();
