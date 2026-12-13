// Appikonen och startbilden till Xcode-projektet, ritade med spelets egna krukor (js/pottery.js formIcon): en blå vas
// framför tegelugnens glöd på en trähylla. Ritas i 128×128 spelpixlar och förstoras 8× med heltal (pixelskarpt).
// Sparas som RGB-PNG utan alfakanal (Apple nekar ikoner med alfa) med en egen liten PNG-kodare.
//   node app/tools/ikon.mjs
//   - ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png   1024×1024 RGB
//   - Splash.imageset/splash-2732x2732*.png                               mörk startbild med koppen i mitten
//   - app/out/ikon.png                                                    för granskning
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';
import { startServer } from '../../tools/serve.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const XC = path.join(APP, 'ios/App/App/Assets.xcassets'), OUT = path.join(APP, 'out');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 0;

// ---------- RGB-PNG (färgtyp 2, ingen alfa) ----------
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function pngRGB(w, h, rgba) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = rgba[i]; raw[o + 1] = rgba[i + 1]; raw[o + 2] = rgba[i + 2]; }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const srv = await startServer(PORT); const PORT2 = srv.address().port;
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${PORT2}/index.html`, { timeout: 120000 });
  await page.waitForFunction(() => window.__pp && window.__pp.scene);
  // ritar i sidan: returnerar RGBA för ikonen (128×128 → 1024) och startbilden (2732×2732)
  const out = await page.evaluate(async () => {
    const A = await import('/js/art.js');
    const P = await import('/js/pottery.js');
    const F = await import('/js/core/floor-pix.js');
    const { mix, mul, hash, bayer } = F;
    const css = (c) => '#' + c.toString(16).padStart(6, '0');
    const N = 128, c = A.newCanvas(N, N), x = c.getContext('2d');
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
      let col;
      if (yy < 100) {
        // tegelugnen med glöd bakom vasen
        const row = (yy / 7) | 0, ly = yy % 7, off = row & 1 ? 7 : 0, lx = (xx + off) % 14;
        col = ly === 6 || lx === 13 ? 0x5a2e22 : mix(0xa8483a, 0x8a3a2e, hash(((xx + off) / 14) | 0, row, 5));
        const d = Math.hypot((xx - 64) / 46, (yy - 58) / 44);
        col = mix(col, 0xffb050, Math.max(0, 0.95 - d) * 0.85 + (bayer(xx, yy) - 0.5) * 0.08);
        col = mix(col, 0xfff0c0, Math.max(0, 0.45 - d) * 0.9);
      } else {
        // hyllan av trä
        const pl = yy - 100;
        col = pl < 3 ? 0xd89a5a : [0xa8673f, 0x9a5c38, 0x8a5030][((pl - 3) / 8 | 0) % 3];
        if (pl === 3) col = 0x5a3020;
        if (Math.sin(xx * 0.11 + pl) > 0.93) col = mul(col, 0.9);
      }
      x.fillStyle = css(col); x.fillRect(xx, yy, 1, 1);
    }
    x.imageSmoothingEnabled = false;
    const vas = P.formIcon('vas', 'bla');
    const w = vas.width * 2, h = vas.height * 2;
    x.fillStyle = 'rgba(40,16,8,.45)'; x.fillRect(64 - (w >> 1) + 6, 100, w - 8, 4);
    x.drawImage(vas, 64 - (w >> 1), 102 - h, w, h);
    const skal = P.formIcon('skal', 'ockra');
    x.drawImage(skal, 100 - skal.width / 2 | 0, 102 - skal.height);
    const kr = P.formIcon('kruka', 'gron');
    x.drawImage(kr, 26 - kr.width / 2 | 0, 102 - kr.height);
    const sp2 = P.formIcon('vas', 'bla');
    const big = A.newCanvas(sp2.width * 3, sp2.height * 3), bx = big.getContext('2d'); bx.imageSmoothingEnabled = false; bx.drawImage(sp2, 0, 0, big.width, big.height);
    return { icon: Array.from(x.getImageData(0, 0, N, N).data), spr: Array.from(bx.getImageData(0, 0, big.width, big.height).data), sw: big.width, sh: big.height };
  });
  // förstora med heltal (8×) i Node: varje spelpixel blir 8×8
  const scaleUp = (src, w, h, k) => { const W = w * k, o = Buffer.alloc(W * h * k * 4); for (let y = 0; y < h * k; y++) for (let x2 = 0; x2 < W; x2++) { const i = (((y / k) | 0) * w + ((x2 / k) | 0)) * 4, j = (y * W + x2) * 4; o[j] = src[i]; o[j + 1] = src[i + 1]; o[j + 2] = src[i + 2]; o[j + 3] = 255; } return o; };
  const iconPng = pngRGB(1024, 1024, scaleUp(out.icon, 128, 128, 8));
  fs.writeFileSync(path.join(XC, 'AppIcon.appiconset', 'AppIcon-512@2x.png'), iconPng);
  fs.writeFileSync(path.join(OUT, 'ikon.png'), iconPng);
  // startbilden: spelets mörkbruna ram (#3a2620) med vasen i mitten, 8×
  const SP = 2732, sp = Buffer.alloc(SP * SP * 4);
  for (let i = 0; i < SP * SP; i++) { sp[i * 4] = 0x3a; sp[i * 4 + 1] = 0x26; sp[i * 4 + 2] = 0x20; sp[i * 4 + 3] = 255; }
  const ox = (SP >> 1) - out.sw * 4, oy = (SP >> 1) - out.sh * 4;
  for (let y = 0; y < out.sh * 8; y++) for (let x2 = 0; x2 < out.sw * 8; x2++) {
    const i = (((y / 8) | 0) * out.sw + ((x2 / 8) | 0)) * 4, a = out.spr[i + 3] / 255;
    if (!a) continue;
    const j = ((oy + y) * SP + ox + x2) * 4;
    for (let k = 0; k < 3; k++) sp[j + k] = Math.round(out.spr[i + k] * a + sp[j + k] * (1 - a));
  }
  const splashPng = pngRGB(SP, SP, sp);
  for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) fs.writeFileSync(path.join(XC, 'Splash.imageset', f), splashPng);
  console.log(`✓ ikon 1024×1024 RGB (${(iconPng.length / 1e3).toFixed(0)} kB) och startbild 2732×2732`);
} finally {
  await browser.close();
  srv.close();
}
