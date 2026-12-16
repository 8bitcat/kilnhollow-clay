// Ljudprov för iPhone-felet (LJUDFIX-16-DEC.md): Capacitors filserver svarar ljudfiler med status 0 (ok = false)
// fast filen kom. Provet låtsas att servern gör så och kollar att alla ljudfiler ändå laddas.
//   node tools/ljud-status0-prov.mjs
// Läge 200 = vanlig webbserver, 0 = som iPhone, 404 = kontroll (då ska ALLA misslyckas, annars biter inte provet).
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const antal = new Set([...fs.readdirSync('audio/sfx'), ...fs.readdirSync('audio/music')].filter((f) => f.endsWith('.m4a'))).size;
const srv = await startServer(0); const PORT = srv.address().port;
const b = await chromium.launch();
let fel = 0;
for (const lage of [200, 0, 404]) {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript((lage) => {
    if (lage === 200) return;
    const orig = window.fetch.bind(window);
    window.fetch = async (u, o) => {
      const r = await orig(u, o);
      if (!/\/audio\//.test(String(u))) return r;
      return new Proxy(r, { get(t, k) {
        if (k === 'ok') return false;
        if (k === 'status') return lage;
        const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
      } });
    };
  }, lage);
  await p.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
  await p.waitForTimeout(600);
  await p.mouse.click(422, 195);              // första trycket låser upp ljudet och startar laddningen
  let s;
  for (let i = 0; i < 60; i++) {
    await p.waitForTimeout(250);
    s = await p.evaluate(() => window.__ctSound.status());
    if (s.loaded.length + s.failed.length >= antal) break;
  }
  const filer = (s.loaded.length + s.failed.length);
  const ok = lage === 404 ? s.failed.length === filer && filer > 0 && s.loaded.length === 0
    : s.loaded.length === antal && s.failed.length === 0;
  console.log(`${ok ? '✓' : '✗'} status ${lage}: laddade ${s.loaded.length}/${antal}, misslyckade ${s.failed.length}${s.failed.length ? ' (' + s.failed.join(', ') + ')' : ''}${errs.length ? ' · sidfel: ' + errs.join(' | ') : ''}`);
  if (!ok || errs.length) fel++;
  await p.close();
}
await b.close(); srv.close();
console.log(fel ? `LJUDPROV MISSLYCKADES (${fel})` : 'LJUDPROVET GODKÄNT');
process.exit(fel ? 1 : 0);
