// Bilderna till In-App Eventet «Vintermarknaden» (app/tools/asc-event.mjs bilder): torget i Kilnhollow när det snöar,
// ritat med spelets egna figurer (torgets bakgrund, ståndet med krukor, byborna och Clemmie) under en gråblå vinterhimmel.
// Ingen text i bilden, samma bild på alla språk. Förstorad med heltal och utan utjämning (Drömgården-stilen).
//   kort.jpg 1920×1080 = scenen 384×216, utsnittet 320×180 (x 32–352, y 30–210) × 6
//   sida.jpg 1080×1920 = utsnittet 108×192 runt ståndet och Clemmie (x 136–244, y 20–212) × 10
//   node tools/event-bilder.mjs  →  app/store/event/vintermarknad/  (och shots/event-*.png att titta på)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'app', 'store', 'event', 'vintermarknad'); fs.mkdirSync(OUT, { recursive: true });
const PORT = +(process.env.PP_PORT || 8972);
await startServer(PORT);
const br = await chromium.launch();
const page = await br.newPage({ viewport: { width: 1152, height: 648 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.route(/stats\.8bitcat\.io|kilnclay\.8bitcat\.io|appar\.8bitcat\.io/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${PORT}/index.html?lang=en&ingenguide`);
await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
const bilder = await page.evaluate(async () => {
  const A = await import('/js/art.js');
  const { formIcon } = await import('/js/pottery.js');
  const { VILLAGER } = await import('/js/data.js');
  const c = document.createElement('canvas'); c.width = 384; c.height = 216;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.drawImage(A.marketBg(), 0, 0);
  // vinterhimmel (den blå himlen blir gråblå) och snö på marken: gräddvita prickar, tätast närmast betraktaren
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const img = x.getImageData(0, 0, 384, 216), d = img.data;
  for (let yy = 0; yy < 216; yy++) for (let xx = 0; xx < 384; xx++) {
    const i = (yy * 384 + xx) * 4;
    if (yy < 120 && d[i + 2] > 200 && d[i + 1] > 190 && d[i] < 215) { d[i] = Math.round(d[i] * 0.45 + 0xc0 * 0.55); d[i + 1] = Math.round(d[i + 1] * 0.45 + 0xcc * 0.55); d[i + 2] = Math.round(d[i + 2] * 0.45 + 0xd8 * 0.55); }
    else if (yy >= 136 && rnd() < 0.10 + (yy - 136) * 0.002) { d[i] = 0xf0; d[i + 1] = 0xe4; d[i + 2] = 0xd4; }
  }
  x.putImageData(img, 0, 0);
  A.drawStall(x, 96, 104, 180);
  // krukor på ståndet
  const pots = [['vas', 'bla'], ['kruka', 'ockra'], ['tekanna', 'rod'], ['skal', 'seladon'], ['lykta', 'svart'], ['vas', 'gron'], ['urna', 'guld'], ['skal', 'vit']];
  pots.forEach(([f, g], j) => A.drawStanding(x, formIcon(f, g, true, null, 0.5), 112 + j * 20, 150));
  // byborna framför ståndet och lerhandlaren Olle
  const folk = [['hilda', 70], ['nypon', 118], ['tage', 266], ['vilma', 316]];
  folk.forEach(([id, cx], i) => A.drawStanding(x, A.villagerSprite(VILLAGER[id], 0.4 + i, i), cx, 204));
  A.drawStanding(x, A.clemmieSprite(0.2), 188, 206);
  // snöfall
  for (let i = 0; i < 140; i++) {
    const big = i % 4 === 0, fx = Math.floor(rnd() * 384), fy = Math.floor(rnd() * 210);
    x.fillStyle = big ? '#fff8ec' : '#f0e4d4'; x.fillRect(fx, fy, big ? 2 : 1, big ? 2 : 1);
  }
  const ut = (sx, sy, sw, sh, k, W, H) => {
    const o = document.createElement('canvas'); o.width = W; o.height = H;
    const ox = o.getContext('2d'); ox.imageSmoothingEnabled = false;
    ox.fillStyle = '#2a1c1e'; ox.fillRect(0, 0, W, H);
    ox.drawImage(c, sx, sy, sw, sh, 0, 0, sw * k, sh * k);
    return o.toDataURL('image/jpeg', 0.92);
  };
  return { kort: ut(32, 30, 320, 180, 6, 1920, 1080), sida: ut(136, 20, 108, 192, 10, 1080, 1920) };
});
for (const [n, d] of Object.entries(bilder)) {
  const buf = Buffer.from(d.split(',')[1], 'base64');
  fs.writeFileSync(path.join(OUT, n + '.jpg'), buf);
  fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'shots', `event-${n}.jpg`), buf);
}
console.log(errs.length ? 'FEL: ' + errs.join(' | ') : 'inga fel');
console.log('→ ' + path.relative(ROOT, OUT) + '/kort.jpg och sida.jpg');
await br.close();
process.exit(errs.length ? 1 : 0);
