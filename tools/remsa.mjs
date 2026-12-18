// Bildremsa av en rörelse (rapportens animationsförslag 18 dec): kör förberedelsen, sedan handlingen, och tar bilder
// med spelets falska klocka i fasta steg, så att varje bild visar samma ögonblick varje gång.
//   node tools/remsa.mjs <namn> "<förberedelse>" "<handling>" <antal> <ms mellan> [lang] [extra]
// Bilderna: shots/<namn>-01.png … och shots/<namn>.png (alla i en remsa, spelytan beskuren).
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import { execFileSync } from 'node:child_process';
const [namn, prep, act, antal = '8', steg = '200', lang = 'sv', extra = ''] = process.argv.slice(2);
const srv = await startServer(0), b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 384, height: 216 }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204 }));
await p.clock.install();
await p.goto(`http://127.0.0.1:${srv.address().port}/?lang=${lang}&testkop=1${extra}`);
for (let i = 0; i < 100; i++) { await p.clock.runFor(100); if (await p.evaluate(() => !!window.__pp?.G?.scene)) break; }
const run = (kod) => p.evaluate(`(async () => { const G = window.__pp.G; ${kod} })()`);
await run(prep); await p.clock.runFor(800);
await run(act);
const filer = [];
for (let i = 1; i <= +antal; i++) {
  await p.clock.runFor(+steg);
  const f = `shots/${namn}-${String(i).padStart(2, '0')}.png`; await p.screenshot({ path: f }); filer.push(f);
}
execFileSync('python', ['-c', `import sys
from PIL import Image
fs=sys.argv[1:]; ims=[Image.open(f) for f in fs]; w,h=ims[0].size
W=Image.new('RGB',(w*min(4,len(ims)),h*((len(ims)+3)//4)))
for i,im in enumerate(ims): W.paste(im,((i%4)*w,(i//4)*h))
W.save('shots/${namn}.png')`, ...filer]);
console.log(`shots/${namn}.png`, errs.length ? 'FEL: ' + [...new Set(errs)].slice(0, 3).join(' | ') : 'inga fel');
await b.close(); srv.close();
