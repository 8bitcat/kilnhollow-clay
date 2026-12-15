// Bilderna till Game Center-prestationerna (app/gamecenter.json → app/gc/<id>.png, 512×512 utan genomskinlighet).
// Kopia av Cafe Tycoons tools/gc-bilder.mjs (6142395). Ritas i webbläsaren med spelets egna figurer (krukorna i alla
// glasyrer och ikonerna i art.js) på en medalj i spelets formspråk: 64×64 spelpixlar,
// förstorade 8× utan utjämning. Ringens färg visar nivån (brons, silver, guld). Inga köpta bilder.
//   node tools/gc-bilder.mjs   →  app/gc/*.png och shots/gc-bilder.png (alla på ett ark)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UT = path.join(ROOT, 'app', 'gc'); fs.mkdirSync(UT, { recursive: true });
const GCJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'app', 'gamecenter.json'), 'utf8'));
const PORT = +(process.env.PP_PORT || 8965);
await startServer(PORT);
const b = await chromium.launch();
const page = await b.newPage();
await page.goto(`http://127.0.0.1:${PORT}/index.html?ingenguide`);
await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
const ids = GCJ.achievements.map((a) => a.id);
const bilder = await page.evaluate(async (ids) => {
  const { ICONS } = await import('/js/ui.js');
  const { formIcon } = await import('/js/pottery.js');
  const N = 64, S = 8;
  const NIVA = { brons: [0xe0a060, 0xb8743a, 0x7a4a20], silver: [0xeef2f6, 0xb8c2cc, 0x6e7a86], guld: [0xfff0a0, 0xf0c040, 0xa8701a] };
  const kr = (f, g, k = 0.5) => formIcon(f, g, true, null, k);
  const { star, check, flame, book, house, snow, coin, clay } = ICONS;
  // vad varje prestation visar: [nivå, [bild, skala, dx, dy]…]
  const MOTIV = {
    forsta_krukan: ['brons', [kr('skal', 'bla', 0.6), 1, 0, 0]],
    krukor_25: ['brons', [kr('skal', 'bla'), 1, -9, 4], [kr('kruka', 'ockra'), 1, 9, 2]],
    krukor_100: ['silver', [kr('skal', 'bla'), 1, -11, 6], [kr('kruka', 'ockra'), 1, 11, 4], [kr('vas', 'gron'), 1, 0, -6]],
    krukor_500: ['guld', [kr('urna', 'guld', 0.6), 1, 0, 0]],
    gasugnen: ['brons', [flame, 4, 0, 0]],
    drejskivor: ['silver', [kr('tekanna', 'rod'), 1, -8, 2], [kr('lykta', 'svart'), 1, 9, 0]],
    fonsterhyllan: ['silver', [house, 4, 0, 0]],
    galleriet: ['guld', [kr('vas', 'guld'), 1, -10, 2], [star, 2, 9, -8], [kr('urna', 'seladon'), 1, 9, 6]],
    perfekt: ['silver', [kr('vas', 'seladon', 0.6), 1, 0, 2], [star, 2, 0, -18]],
    krukbok_10: ['brons', [book, 4, 0, 0]],
    krukbok_27: ['silver', [book, 3, -6, 2], [star, 2, 10, -8]],
    krukbok_54: ['guld', [book, 4, 0, 4], [star, 2, -10, -12], [star, 2, 10, -12]],
    alla_glasyrer: ['guld', ...['vit', 'bla', 'ockra', 'gron', 'rod', 'svart', 'seladon', 'raku', 'guld'].map((g, i) => [kr('skal', g, 0.35), 1, -12 + (i % 3) * 12, -10 + ((i / 3) | 0) * 10])],
    branningar_100: ['silver', [flame, 3, -8, 2], [flame, 3, 8, 2], [flame, 3, 0, -8]],
    svit_7: ['silver', [flame, 4, 0, 0], [coin, 2, 12, 10]],
    vintermarknaden: ['guld', [snow, 4, 0, -2], [kr('vas', 'seladon', 0.35), 1, 12, 10]],
  };
  const hex = (v) => '#' + v.toString(16).padStart(6, '0');
  const ut = {};
  for (const id of ids) {
    const [niva, ...lager] = MOTIV[id] || ['brons', [clay, 4, 0, 0]];
    const R = NIVA[niva];
    const c = document.createElement('canvas'); c.width = N; c.height = N;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    // bakgrund: tegelugnens röda tegel i rutor, som appikonen
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) { x.fillStyle = ((xx >> 3) + (yy >> 3)) % 2 ? '#8a3e2a' : '#a8673f'; x.fillRect(xx, yy, 1, 1); }
    // medaljen: ring i tre toner (ljus uppe till vänster), varm espressobrun insida
    const cx = 31.5, cy = 31.5;
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
      const d = Math.hypot(xx - cx, yy - cy);
      if (d > 29.5) continue;
      let f;
      if (d > 28.5) f = 0x2a1c1e;
      else if (d > 24.5) f = (xx + yy < 58) ? R[0] : (xx + yy < 70 ? R[1] : R[2]);
      else if (d > 23.5) f = 0x2a1c1e;
      else f = d < 20 && xx + yy < 50 ? 0x4a2c1e : 0x3a2014;
      x.fillStyle = hex(f); x.fillRect(xx, yy, 1, 1);
    }
    for (const [img, k, dx, dy] of lager) {
      const w = img.width * k, h = img.height * k;
      x.drawImage(img, Math.round(32 - w / 2 + dx), Math.round(32 - h / 2 + dy), w, h);
    }
    const big = document.createElement('canvas'); big.width = N * S; big.height = N * S;
    const bx = big.getContext('2d'); bx.imageSmoothingEnabled = false; bx.drawImage(c, 0, 0, N * S, N * S);
    ut[id] = big.toDataURL('image/png');
  }
  return ut;
}, ids);
for (const [id, url] of Object.entries(bilder)) fs.writeFileSync(path.join(UT, id + '.png'), Buffer.from(url.split(',')[1], 'base64'));
// ett ark med alla, för att titta
await page.setContent(`<body style="margin:0;background:#222;display:flex;flex-wrap:wrap;width:1040px">${ids.map((id) => `<img src="data:image/png;base64,${bilder[id].split(',')[1]}" style="width:200px;height:200px;margin:4px">`).join('')}</body>`);
fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });
await page.setViewportSize({ width: 1040, height: 640 });
await page.screenshot({ path: path.join(ROOT, 'shots', 'gc-bilder.png'), fullPage: true });
await b.close();
console.log(`${ids.length} bilder i app/gc/`); process.exit(0);
