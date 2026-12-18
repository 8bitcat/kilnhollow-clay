// Kilnhollows grafik, ritad i koden i Drömgården-stilen (D:\GamesProjects\grafikstilar\dromgarden\README.md):
// en bildpunkt = en spelpixel överallt, ljus uppifrån vänster med ramper på 3–5 toner, platta ytor utan gradienter
// eller brus, en 1 px sel-out-kontur (mörkare ton av grannfärgen, aldrig svart) runt varje föremål och figur, varma
// skuggor och en platt markskugga under allt som står på marken. Byborna (igelkottar, kaniner, en ekorre, en
// mullvad och musen som är borgmästare), grävlingen Clemmie, drejskivan, vedugnen, hyllorna, verkstaden, torget och
// dalgången på startskärmen ritas här.
import { Pix, mix, mul, css, hash, bayer } from './core/floor-pix.js';
import { BIG, eachTextPixel } from './core/floor-pix.js';

// ---------- paletten (Drömgårdens ARK.PAL) ----------
export const PAL = {
  kontur: 0x2a1c1e,
  gras: [0xa8d65a, 0x86c04a, 0x67a63e, 0x4c8a36, 0x386c2e],
  jord: [0xd8a868, 0xb98450, 0x96643c, 0x74482c, 0x52301e],
  sand: [0xf2dca0, 0xe2c27e, 0xc8a062, 0xa07c48],
  tra: [0xe8b878, 0xc98e52, 0xa46a3a, 0x7c4a2a, 0x56321e],
  tak: [0xe8705a, 0xc8503e, 0xa03a32, 0x762a2a],
  skiffer: [0x8cb0c0, 0x6a8ea4, 0x4e6e86, 0x364e68],
  sten: [0xd8d0c0, 0xb0a898, 0x8a8278, 0x645e58, 0x443e3c],
  vatten: [0xa8e4f0, 0x6cc4e4, 0x3e9ad0, 0x2a70b0, 0x1e4c84],
  vitt: [0xfff8ec, 0xf0e4cc, 0xd8c8ac],
  gul: [0xfff0a0, 0xf6d050, 0xd8a030, 0xa87020],
  rod: [0xff9a84, 0xe8604c, 0xc23e3a, 0x8c2636],
  bla: [0xb8d8ff, 0x5a90dc, 0x3d6cb8, 0x284a88],
  lila: [0xe0b8f0, 0xa874d0, 0x7a4ca8, 0x52307c],
  papper: [0xfff4dc, 0xf2e0b8, 0xe0c890, 0xc8a468, 0x9c7a48],
};
const { tra: TRA, sten: STEN, gras: GRAS, gul: GUL, vitt: VITT, tak: TAK, vatten: VAT, sand: SAND, jord: JORD, papper: PAP, rod: ROD } = PAL;
export const SKUGGA = 'rgba(30,26,20,.26)';
// sel-out: grannfärgen × 0,42, blandad 40 % mot konturfärgen
export const selout = (c) => mix(mul(c, 0.42), PAL.kontur, 0.4);
// en ramp ur en färg: [ljus, bas, skugga, mörk]
export function ramp(c) { return [mix(c, 0xfff4dc, 0.3), c, mix(mul(c, 0.76), 0x3a1c2a, 0.1), mix(mul(c, 0.54), PAL.kontur, 0.2)]; }

export const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const SPR = new Map();
export function cached(key, make) { let c = SPR.get(key); if (!c) { c = make(); SPR.set(key, c); } return c; }

// ---------- pixelrutnät ----------
export const grid = (w, h) => ({ w, h, d: new Array(w * h).fill(-1) });
export function gset(G, x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < G.w && y < G.h) G.d[y * G.w + x] = c; }
export const gget = (G, x, y) => (x >= 0 && y >= 0 && x < G.w && y < G.h ? G.d[y * G.w + x] : -1);
export function gblit(G, S, ox, oy) { for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const v = S.d[y * S.w + x]; if (v !== -1) gset(G, x + ox, y + oy, v); } }
// 1 px sel-out-kontur runt allt (rutnätet växer 1 px åt varje håll)
export function outlined(G) {
  const O = grid(G.w + 2, G.h + 2);
  gblit(O, G, 1, 1);
  seloutIn(O);
  return O;
}
// sel-out i samma rutnät (det som ritats måste ha 1 px fritt runt sig)
export function seloutIn(O) {
  const src = O.d.slice();
  for (let y = 0; y < O.h; y++) for (let x = 0; x < O.w; x++) {
    if (src[y * O.w + x] !== -1) continue;
    let best = -1;
    for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= O.w || yy >= O.h) continue;
      const v = src[yy * O.w + xx]; if (v === -1) continue;
      best = v; if (dy === 1 || dx === 1) break;          // helst grannen nedanför/till höger (skuggsidan)
    }
    if (best !== -1) O.d[y * O.w + x] = selout(best);
  }
}
export function gCanvas(G) {
  const c = newCanvas(G.w, G.h), x2d = c.getContext('2d'), im = x2d.createImageData(G.w, G.h), p = im.data;
  for (let i = 0; i < G.w * G.h; i++) {
    const v = G.d[i]; if (v === -1) continue;
    p[i * 4] = (v >> 16) & 255; p[i * 4 + 1] = (v >> 8) & 255; p[i * 4 + 2] = v & 255; p[i * 4 + 3] = 255;
  }
  x2d.putImageData(im, 0, 0);
  return c;
}
export function mapSprite(map, pal, outline = true) {
  const w = Math.max(...map.map((r) => r.length)), G = grid(w, map.length);
  map.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (pal[row[x]] !== undefined) gset(G, x, y, pal[row[x]]); });
  return gCanvas(outline ? outlined(G) : G);
}
export const drawAt = (ctx, s, cx, by) => ctx.drawImage(s, Math.round(cx - (s.width >> 1)), Math.round(by - s.height + 1));
// platt markskugga (ellips i hela pixelrader), ritas före föremålet
export function shadow(ctx, cx, cy, rx, ry = 2, col = SKUGGA) {
  ctx.fillStyle = col;
  for (let dy = -Math.floor(ry); dy <= Math.floor(ry); dy++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    if (w > 0) ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 1);
  }
}
// figur/kruka som står på marken: skugga först, sedan bilden (fötterna på by)
export function drawStanding(ctx, s, cx, by, sw = 0.36) { shadow(ctx, cx, by, Math.max(3, Math.round(s.width * sw)), 2); drawAt(ctx, s, cx, by); }
// kvar för äldre anrop: samma bild (ingen förstoring – en bildpunkt är alltid en spelpixel)
export const x2 = (s) => s;

// ---------- formritning med ljus uppifrån vänster ----------
// band 0 = ljus, 1 = bas, 2 = skugga
const band = (dx, dy) => { const L = -(dx * 0.62 + dy * 0.78); return L > 0.42 ? 0 : L < -0.34 ? 2 : 1; };
function ell(G, cx, cy, rx, ry, R, mod = null) {
  for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++) for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = Math.hypot(dx, dy), lim = mod ? mod(Math.atan2(dy, dx), dx, dy) : 1;
    if (d <= lim) gset(G, x, y, R[band(dx / Math.max(1, lim), dy / Math.max(1, lim))]);
  }
}
function box(G, x0, y0, w, h, R, { round = true } = {}) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (round && (y === h - 1) && (x === 0 || x === w - 1)) continue;
    let c = R[1];
    if (x === 0 || (y === 0 && x < w - 1)) c = R[0];
    if (x >= w - (w > 4 ? 2 : 1) || y === h - 1) c = R[2];
    gset(G, x0 + x, y0 + y, c);
  }
}

// ---------- byborna ----------
// Alla står framifrån, ca 25 bildpunkter höga: stort huvud, 2 punkters ögon med vit glimt och rosa kinder.
const FUR = {
  igelkott: { fur: [0x9a7a56, 0x74563a, 0x4a3424], face: [0xfff0dc, 0xf0dcc0, 0xd2b294], leg: [0x8a6a48, 0x6a4e36, 0x4e3828] },
  kanin: { fur: [0xfff8ec, 0xe8dece, 0xc4b4a2], face: [0xfffcf6, 0xfff8ec, 0xe8dece], leg: [0xe8dece, 0xc4b4a2, 0xa09080] },
  ekorre: { fur: [0xec9a5c, 0xc8743a, 0x8e4c24], face: [0xfff6e2, 0xf4e4cc, 0xd8c0a0], leg: [0xc8743a, 0x9a5a2c, 0x744020] },
  mullvad: { fur: [0x766a74, 0x52484f, 0x352e34], face: [0x766a74, 0x52484f, 0x352e34], leg: [0x52484f, 0x403840, 0x2e282e] },
  mus: { fur: [0xe0d8dc, 0xbcb4b8, 0x8e868c], face: [0xf4eef0, 0xe0d8dc, 0xbcb4b8], leg: [0xbcb4b8, 0x9a9298, 0x7a7278] },
  gravling: { fur: [0x847c80, 0x625a5e, 0x443e42], face: [0xfffcf4, 0xf2eee6, 0xcec6bc], leg: [0x4e484c, 0x3e383c, 0x2e282c] },
};
const PINK = [0xffc8d0, 0xf0a0ac, 0xc8788a], CHEEK = 0xf49a9a, EYE = 0x24161a, GLINT = 0xfff8ec, NOSE = 0x3a2424;
const SHOE = [TRA[3], TRA[4], 0x3e2416];
function head(G, kind, blink, C) {
  const F = FUR[kind];
  if (kind === 'igelkott') {
    // taggarna: tydliga spetsar som sticker ut runt huvudet, ljusa streck som strålar ut
    const tri = (v) => Math.abs(((v % 2) + 2) % 2 - 1);
    const jag = (a, dx, dy) => (dy < 0.5 ? 0.9 + 0.3 * tri(a * 7 / Math.PI + 1) : 0.95);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.02 + i * 0.12), ca = Math.cos(a), sa = Math.sin(a);
      for (let t = 0; t <= 4.5; t += 0.25) {
        const wdt = 2.2 * (1 - t / 4.5), px = 11.5 + ca * (8 + t), py = 13.8 + sa * (7.2 + t);
        for (let s = -wdt; s <= wdt; s += 0.5) gset(G, px - sa * s, py + ca * s, s < 0 ? F.fur[0] : F.fur[1]);
      }
    }
    ell(G, 11.5, 13.8, 9.2, 8.2, F.fur, jag);
    for (let y = 3; y < 20; y++) for (let x = 1; x < 23; x++) {
      const v = gget(G, x, y); if (v !== F.fur[1] && v !== F.fur[0]) continue;
      const a = Math.atan2(y + 0.5 - 13.8, x + 0.5 - 11.5);
      if (tri(a * 7 / Math.PI + 1) > 0.82) gset(G, x, y, x < 12 ? F.fur[0] : F.fur[1]);
      else if (tri(a * 7 / Math.PI + 1) < 0.18) gset(G, x, y, F.fur[2]);
    }
    ell(G, 11.5, 16.6, 6.2, 5, F.face);
    ell(G, 11.5, 18.6, 2.6, 1.7, F.face);
    ell(G, 5.6, 12.2, 1.4, 1.4, [F.face[2], F.face[2], F.face[2]]); ell(G, 17.4, 12.2, 1.4, 1.4, [F.face[2], F.face[2], F.face[2]]);
  } else if (kind === 'kanin') {
    ell(G, 8.5, 5.5, 2, 5.6, F.fur); ell(G, 14.5, 5.5, 2, 5.6, F.fur);
    for (let y = 2; y < 9; y++) { gset(G, 8, y, PINK[1]); gset(G, 14, y, PINK[1]); }
    ell(G, 11.5, 15, 8, 6.6, F.fur);
    ell(G, 11.5, 18.2, 3.4, 2, F.face);
  } else if (kind === 'ekorre') {
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j <= 3 - i; j++) gset(G, 11.5 + sx * (5 + j) - (sx < 0 ? 1 : 0), 9 - i, i === 3 ? F.fur[2] : j === 0 ? F.fur[0] : F.fur[1]);
    ell(G, 11.5, 15, 8, 6.6, F.fur);
    ell(G, 11.5, 18.4, 4.6, 2.6, F.face);
  } else if (kind === 'mullvad') {
    ell(G, 11.5, 15, 8.2, 6.8, F.fur);
    for (const [x, y] of [[10, 8], [11, 7], [12, 8], [13, 7]]) gset(G, x, y, F.fur[0]);
  } else if (kind === 'mus') {
    ell(G, 4.8, 9.5, 3.6, 3.6, F.fur); ell(G, 18.2, 9.5, 3.6, 3.6, F.fur);
    ell(G, 4.8, 9.6, 2, 2, PINK); ell(G, 18.2, 9.6, 2, 2, PINK);
    ell(G, 11.5, 15, 7.8, 6.6, F.fur);
    ell(G, 11.5, 18.4, 3.6, 2.2, F.face);
    // borgmästarens hatt
    const HAT = [0x5a545a, 0x2e2a2e, 0x1c181c];
    for (let x = 6; x <= 17; x++) gset(G, x, 8, x < 8 ? HAT[0] : x > 15 ? HAT[2] : HAT[1]);
    for (let y = 2; y <= 7; y++) for (let x = 8; x <= 15; x++) gset(G, x, y, x === 8 ? HAT[0] : x >= 14 ? HAT[2] : HAT[1]);
    for (let x = 8; x <= 15; x++) gset(G, x, 7, x === 8 ? GUL[0] : x >= 14 ? GUL[2] : GUL[1]);
  } else if (kind === 'gravling') {
    ell(G, 5.6, 9.6, 2, 2, F.fur); ell(G, 17.4, 9.6, 2, 2, F.fur); gset(G, 5, 8, F.face[1]); gset(G, 17, 8, F.face[1]);
    ell(G, 11.5, 15, 8.2, 6.8, F.face);
    const ST = [0x4a4448, 0x343034, 0x242024];
    for (let y = 7; y < 23; y++) for (let x = 2; x < 22; x++) {
      const v = gget(G, x, y); if (v === -1 || !F.face.includes(v)) continue;
      const ax = Math.abs(x + 0.5 - 11.5);
      if (ax > 5.2) gset(G, x, y, F.fur[ax > 6.6 ? 2 : 1]);
      else if (ax > 1.6 && y < 17) gset(G, x, y, ST[x < 11 ? 0 : 1]);
    }
  }
  // ögon, kinder, nos
  for (const ex of [8, 14]) {
    if (blink) { gset(G, ex, 15, EYE); gset(G, ex + 1, 15, EYE); }
    else { gset(G, ex, 14, GLINT); gset(G, ex + 1, 14, EYE); gset(G, ex, 15, EYE); gset(G, ex + 1, 15, EYE); }
  }
  if (kind !== 'gravling' && kind !== 'mullvad') { gset(G, 6, 17, CHEEK); gset(G, 7, 17, CHEEK); gset(G, 16, 17, CHEEK); gset(G, 17, 17, CHEEK); }
  if (kind === 'mullvad') { ell(G, 11.5, 18.4, 2.6, 1.6, PINK); }
  else if (kind === 'kanin' || kind === 'mus') { gset(G, 11, 17, PINK[1]); gset(G, 12, 17, PINK[2]); }
  else { gset(G, 11, 18, NOSE); gset(G, 12, 18, NOSE); }
}
// en bybo som bild. blink = ögonen stängda, kind = djuret, col = kläderna, apron = förkläde (Clemmie)
// a3 (rapporten 18 dec): pose = null | 'andas' (överkroppen 1 bildpunkt högre) | 'vinka' (höger arm uppe) |
// 'arbeta1'/'arbeta2' (båda händerna framför kroppen, upp och ned – Pip vid drejskivan)
export function animalSprite(kind, col, blink = false, apron = false, pose = null) {
  return cached(`dj2|${kind}|${col}|${blink}|${apron}|${pose}`, () => {
    const G = grid(24, 34), F = FUR[kind] || FUR.igelkott, C = ramp(col);
    if (kind === 'ekorre') { ell(G, 19.6, 22, 4, 8.4, [0xf0a868, F.fur[1], F.fur[2]]); for (let y = 16; y < 28; y++) gset(G, 21, y, F.fur[0]); }
    // ben och skor
    for (const lx of [8, 13]) { box(G, lx, 29, 3, 3, F.leg, { round: false }); for (let x = -1; x < 3; x++) gset(G, lx + x + (lx > 10 ? 1 : 0), 32, SHOE[x === -1 && lx < 10 ? 0 : 1]); }
    // kroppen (kläderna) och armarna
    box(G, 6, 20, 12, 10, C, { round: false });
    for (let y = 26; y < 30; y++) { gset(G, 5, y, C[0]); gset(G, 18, y, C[2]); }
    const hand = kind === 'mullvad' ? PINK : F.leg, work = pose === 'arbeta1' || pose === 'arbeta2';
    if (work) {
      const hy = pose === 'arbeta1' ? 25 : 27;
      box(G, 4, 21, 2, 3, [C[0], C[0], C[1]], { round: false }); box(G, 18, 21, 2, 3, [C[1], C[2], C[2]], { round: false });
      ell(G, 7, hy, 1.5, 1.4, hand); ell(G, 16, hy, 1.5, 1.4, hand);
    } else {
      box(G, 4, 21, 2, 5, [C[0], C[0], C[1]], { round: false });
      if (pose === 'vinka') { box(G, 19, 15, 2, 7, [C[1], C[2], C[2]], { round: false }); ell(G, 20, 14, 1.5, 1.4, hand); }
      else { box(G, 18, 21, 2, 5, [C[1], C[2], C[2]], { round: false }); ell(G, 19, 27, 1.5, 1.4, hand); }
      ell(G, 5, 27, 1.5, 1.4, hand);
    }
    if (apron) {
      for (let y = 22; y < 30; y++) for (let x = 8; x < 16; x++) gset(G, x, y, x === 8 ? PAP[0] : x >= 14 ? PAP[2] : PAP[1]);
      for (let x = 10; x < 14; x++) gset(G, x, 26, PAP[3]); gset(G, 10, 27, PAP[3]); gset(G, 13, 27, PAP[3]);
      for (let x = 7; x < 17; x++) gset(G, x, 22, x < 9 ? PAP[0] : PAP[1]);
    } else {
      gset(G, 11, 23, C[2]); gset(G, 11, 26, C[2]);                 // knappar
      for (let x = 7; x < 17; x++) gset(G, x, 29, C[2]);
    }
    if (kind === 'mus') { for (const [x, y] of [[7, 21], [8, 22], [9, 23], [10, 24], [13, 24], [14, 23], [15, 22], [16, 21]]) gset(G, x, y, GUL[1]); gset(G, 11, 25, GUL[0]); gset(G, 12, 25, GUL[1]); gset(G, 11, 26, GUL[2]); gset(G, 12, 26, GUL[2]); }
    head(G, kind, blink, C);
    if (pose === 'andas') for (let y = 0; y < 28; y++) for (let x = 0; x < G.w; x++) G.d[y * G.w + x] = G.d[(y + 1) * G.w + x];
    const O = outlined(G);
    // beskär uppifrån (bubblorna placeras över huvudet)
    let top = 0; while (top < O.h - 1 && O.d.slice(top * O.w, top * O.w + O.w).every((v) => v === -1)) top++;
    const T = grid(O.w, O.h - top); T.d = O.d.slice(top * O.w);
    return gCanvas(T);
  });
}
// andas var 2,4 s och vinkar en kort stund ibland; seed sprider byborna så att de inte rör sig i takt
const poseAt = (t, seed, wave = 9) => { const w = (t * 0.9 + seed * 2.3) % wave; if (w > wave - 0.7) return 'vinka'; return ((t * 0.8 + seed * 0.53) % 2.4) > 1.2 ? 'andas' : null; };
export function villagerSprite(v, t = 0, seed = 0, still = false) {
  const blink = ((t * 0.7 + seed * 0.37) % 4) > 3.85;
  return animalSprite(v.kind, v.col, blink, false, still ? null : poseAt(t, seed));
}
export function clemmieSprite(t = 0) { return animalSprite('gravling', 0x8a5a3a, (t % 4.3) > 4.15, true, poseAt(t, 0.4, 11)); }
// Pip drejar: händerna upp och ned vid skivan
export function pipSprite(t = 0, work = true) { return animalSprite('igelkott', 0x5a9a4a, (t % 3.7) > 3.55, false, work ? (((t * 4) | 0) % 2 ? 'arbeta1' : 'arbeta2') : poseAt(t, 1.7)); }

// ---------- ikoner ----------
// Små ikoner med ramp och sel-out (ritas i spelpixlar, 6–9 bildpunkter + kontur).
export function mapIcon(key, rows, pal, outline = true) { return cached('ic2|' + key, () => mapSprite(rows, pal, outline)); }
const IC = {
  coin: [['..aab..', '.abbbc.', 'abbdbbc', 'abbdbbc', 'abbdbbc', '.bbbcc.', '..ccc..'], { a: GUL[0], b: GUL[1], c: GUL[2], d: GUL[2] }],
  clay: [['...ab...', '..abbb..', '.abbbbc.', 'abbbbbcc', 'bbbbbccc', '.cccccc.'], { a: 0xd8946a, b: 0xb06c44, c: 0x84502e }],
  star: [['...a...', '...a...', 'aaabbbc', '.abbbc.', '..bbb..', '.bc.cb.', '.c...c.'], { a: GUL[0], b: GUL[1], c: GUL[2] }],
  starOff: [['...a...', '...a...', 'aaaaaaa', '.aaaaa.', '..aaa..', '.aa.aa.', '.a...a.'], { a: 0x8a7462 }],
  lock: [['..aaa..', '.a...b.', '.a...b.', 'ccccccd', 'ceeeeed', 'ceefeed', 'ceefeed', '.ddddd.'], { a: STEN[1], b: STEN[3], c: GUL[0], e: GUL[1], d: GUL[2], f: JORD[4] }],
  check: [['......a', '.....ab', 'a...ab.', 'ba.ab..', '.bab...', '..b....'], { a: GRAS[0], b: GRAS[2] }],
  cross: [['aa...aa', '.aa.ab.', '..aab..', '..abb..', '.ab.bb.', 'ab...bb'], { a: ROD[1], b: ROD[2] }],
  arrow: [['a...', 'aa..', 'aaa.', 'aaab', 'aab.', 'ab..', 'b...'], { a: VITT[0], b: VITT[2] }],
  back: [['...a', '..aa', '.aaa', 'aaab', '.aab', '..ab', '...b'], { a: VITT[0], b: VITT[2] }],
  gear: [['...a...', '.aaabb.', '.ab.bb.', 'aa...bb', '.ab.bb.', '.abbbb.', '...b...'], { a: STEN[0], b: STEN[2] }],
  pause: [['ab.ab', 'ab.ab', 'ab.ab', 'ab.ab', 'ab.ab', 'ab.ab'], { a: VITT[0], b: VITT[2] }],
  bag: [['..aaa..', '.a...a.', 'bbbbbbd', 'bcccccd', 'bccecdd', 'bcccccd', '.ddddd.'], { a: TRA[3], b: TRA[0], c: TRA[1], d: TRA[2], e: GUL[1] }],
  gift: [['.aa.aa.', '..aaa..', 'bbbabbc', 'deeaeef', 'deeaeef', '.ffaff.'], { a: GUL[1], b: ROD[0], c: ROD[1], d: ROD[1], e: ROD[2], f: ROD[3] }],
  bell: [['...a...', '..abb..', '.abbbc.', '.abbbc.', 'abbbbcc', '...d...'], { a: GUL[0], b: GUL[1], c: GUL[2], d: TRA[3] }],
  book: [['aaaaaab', 'acccdcb', 'acccdcb', 'acccdcb', 'aeeeeeb', 'bbbbbbb'], { a: ROD[1], b: ROD[3], c: PAP[0], d: ROD[2], e: PAP[2] }],
  house: [['...a...', '..aab..', '.aaabb.', 'aaaabbb', '.ccdcc.', '.ccdcc.'], { a: TAK[0], b: TAK[2], c: VITT[1], d: TRA[3] }],
  flame: [['...a...', '..ab...', '..abb..', '.abcba.', '.bcccb.', '..bbb..'], { a: ROD[1], b: GUL[2], c: GUL[0] }],
  brush: [['.....a', '....a.', '...b..', '..cc..', '.cd...', 'dd....'], { a: TRA[2], b: STEN[1], c: VAT[1], d: VAT[3] }],
  row: [['aaaaaa', 'bbbbbb'], { a: VAT[1], b: VAT[3] }],
  bucket: [['.a..a.', '.aaaa.', 'bccccd', 'beeeed', '.dddd.'], { a: STEN[2], b: STEN[0], c: VAT[1], e: STEN[1], d: STEN[3] }],
  eraser: [['..aab', '.aabb', 'ccbb.', 'cdb..'], { a: PINK[0], b: PINK[2], c: VITT[0], d: VITT[2] }],
  coinS: [['.aab.', 'abbbc', 'abdbc', 'abbbc', '.bcc.'], { a: GUL[0], b: GUL[1], c: GUL[2], d: GUL[2] }],   // små ikoner i remsan (u2)
  starS: [['..a..', 'aabbc', '.abc.', '.b.c.', 'b...c'], { a: GUL[0], b: GUL[1], c: GUL[2] }],
  peka: [['..a.....', '.aab....', '.aab....', '.aabaa..', '.aabaab.', 'aaaaaaab', 'aaaaaaab', '.aaaaab.', '..aaabb.', '...bbb..'], { a: 0xffe0c0, b: 0xd8986e }],   // pekfingret (guiden, drejskivan)
  hand: [['..a.a..', '.aaaa.a', '.aaaaaa', '.aaaaab', '.aaaab.', '..abb..'], { a: 0xffe0c0, b: 0xd8986e }],
  music: [['..aaa', '..a.a', '..a.a', 'aaa.a', 'aaa..'], { a: TRA[3] }],
  snow: [['..a..', 'a.b.a', '.bab.', 'abcba', '.bab.', 'a.b.a', '..a..'], { a: VAT[1], b: 0xc8e0ec, c: VITT[0] }],
  blom: [['.a.a.', 'aabaa', '.aaa.', '.ac..', '..c..', '.cc..'], { a: PINK[0], b: GUL[0], c: GRAS[1] }],            // s1: vårmarknaden
  flagga: [['abbbb', 'abccb', 'abbbb', 'a....', 'a....', 'a....'], { a: TRA[3], b: ROD[1], c: GUL[0] }],          // s1: helgmarknaden
  stamp: [['.aaa.', '.aba.', '..b..', 'ccccc', 'cdcdc', '.ccc.'], { a: TRA[1], b: TRA[2], c: ROD[1], d: ROD[2] }],     // s2: stämpeln
  hjarta: [['.ab.ab.', 'abbbbbc', 'abbbbbc', '.bbbbc.', '..bbc..', '...c...'], { a: PINK[0], b: ROD[1], c: ROD[2] }],      // s3: vänskapen
  hjartaS: [['ab.ab', 'bbbbc', '.bbc.', '..c..'], { a: PINK[0], b: ROD[1], c: ROD[2] }],
  trophy: [['a.....a', 'abbbbba', 'abbcbba', '.bbbbb.', '..bbb..', '...b...', '..ddd..'], { a: GUL[2], b: GUL[1], c: GUL[0], d: TRA[3] }],
  globe: [['.aaa.', 'abaab', 'aabba', 'baaba', '.bbb.'], { a: VAT[1], b: GRAS[2] }],
  speaker: [['...a...', '..aa.b.', 'aaaa..b', 'aaaa..b', '..aa.b.', '...a...'], { a: TRA[3], b: VAT[2] }],
};
export const ICONS = {};
for (const [k, [rows, pal]] of Object.entries(IC)) Object.defineProperty(ICONS, k, { get: () => mapIcon(k, rows, pal, k !== 'starOff' && k !== 'music' && k !== 'speaker') });
export function stars(ctx, x, y, n, max = 3) {
  const w = ICONS.star.width;
  for (let i = 0; i < max; i++) ctx.drawImage(i < n ? ICONS.star : ICONS.starOff, x + i * w, y);
  return max * w;
}

// ---------- logotypen ----------
// Stora bokstäver ur BIG-typsnittet, 3 bildpunkter tjocka streck med ljus överkant, skuggad underkant och sel-out.
export function logo(text, R = [VITT[0], 0xfff0c8, PAP[2]]) {
  return cached('logo|' + text, () => {
    let w = 0; eachTextPixel(BIG, text, 0, 0, 3, (x) => { w = Math.max(w, x + 1); });
    const G = grid(w + 2, 24);
    eachTextPixel(BIG, text, 1, 1, 3, (x, y) => gset(G, x, y, R[1]));
    const src = G.d.slice();
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
      if (src[y * G.w + x] === -1) continue;
      const up = y > 0 ? src[(y - 1) * G.w + x] : -1, dn = y < G.h - 1 ? src[(y + 1) * G.w + x] : -1, lf = x > 0 ? src[y * G.w + x - 1] : -1;
      if (dn === -1) G.d[y * G.w + x] = R[2]; else if (up === -1 || lf === -1) G.d[y * G.w + x] = R[0];
    }
    // tjock nedre kant (läpp) i trä, sedan sel-out
    const O = grid(G.w, G.h + 2);
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) { const v = G.d[y * G.w + x]; if (v !== -1) { gset(O, x, y + 2, TRA[3]); gset(O, x, y + 1, TRA[2]); } }
    gblit(O, G, 0, 0);
    return gCanvas(outlined(O));
  });
}

// ---------- små motiv som återkommer ----------
// ett runt träd (krona i tre gröna toner, stam), sel-out
function treeGrid(r = 9, seed = 1, autumn = false) {
  const R = autumn ? [GUL[1], GUL[2], 0xc8702a] : [GRAS[1], GRAS[2], GRAS[3]];
  const G = grid(2 * r + 4, 2 * r + 10), cx = r + 2, cy = r + 2;
  for (let y = 0; y < 8; y++) for (let x = -1; x <= 1; x++) gset(G, cx + x - 0.5, cy + r - 3 + y, x < 0 ? TRA[1] : x > 0 ? TRA[3] : TRA[2]);
  const bump = (a) => 1 + 0.09 * Math.cos(a * 5 + seed);
  ell(G, cx, cy, r, r * 0.92, R, bump);
  // ljusa tuvor uppe till vänster, mörka nere till höger
  for (const [dx, dy, c] of [[-4, -4, autumn ? GUL[0] : GRAS[0]], [-1, -6, autumn ? GUL[0] : GRAS[0]], [-6, 0, autumn ? GUL[0] : GRAS[0]], [3, 3, R[2]], [5, -1, R[2]], [0, 5, R[2]]]) {
    gset(G, cx + dx, cy + dy, c); gset(G, cx + dx + 1, cy + dy, c); gset(G, cx + dx, cy + dy + 1, c);
  }
  return outlined(G);
}
function bushGrid(r = 4, flowers = 0) {
  const G = grid(2 * r + 4, r + 5), cx = r + 2, cy = r + 2;
  ell(G, cx, cy, r, r * 0.8, [GRAS[1], GRAS[2], GRAS[3]]);
  for (let i = 0; i < flowers; i++) gset(G, cx - r + 2 + ((i * 3) % (2 * r - 2)), cy - 1 + (i % 2) * 2, [ROD[0], VITT[0], GUL[1]][i % 3]);
  return outlined(G);
}
function blitGrid(P, G, x0, y0) { for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) { const v = G.d[y * G.w + x]; if (v !== -1) P.px(x0 + x, y0 + y, v); } }
// moln: gräddvitt med en skuggrad
function cloud(P, x, y, w) {
  const h = Math.max(4, Math.round(w / 4));
  for (let j = 0; j < h; j++) {
    const k = j / (h - 1), half = Math.round(w / 2 * Math.sqrt(1 - (1 - k) ** 2 * 0.85));
    for (let i = -half; i < half; i++) P.px(x + i, y + j, j === h - 1 ? VITT[1] : j === 0 && i < 0 ? 0xffffff : VITT[0]);
  }
  for (let i = -Math.round(w * 0.2); i < Math.round(w * 0.1); i++) for (let j = -2; j < 0; j++) P.px(x + i, y + j, VITT[0]);
}
// gräsyta med glesa tuvor och några blomprickar (inga konturer)
function grassArea(P, x0, y0, w, h, seed = 1, base = GRAS[1]) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) P.px(x, y, base);
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const r = hash(x, y, seed);
    if (r < 0.018) { P.px(x, y, GRAS[0]); P.px(x + 1, y, GRAS[0]); P.px(x, y - 1, GRAS[0]); }
    else if (r < 0.032) { P.px(x, y, GRAS[2]); P.px(x + 1, y, GRAS[2]); P.px(x + 1, y - 1, GRAS[2]); }
    else if (r < 0.0345) P.px(x, y, VITT[0]);
    else if (r < 0.036) P.px(x, y, GUL[1]);
  }
}

// ---------- verkstaden (bakgrunden) ----------
// Väggar av lodräta bräder med fogar, takbjälke, stengolv med ljus överkant, fönster ut mot dalen och en lykta.
export function workshopBg() {
  return cached('verkstad2', () => {
    const P = new Pix(384, 216);
    // väggen
    const W = [TRA[3], mix(TRA[3], TRA[2], 0.32), mix(TRA[3], TRA[4], 0.22)];
    for (let x = 0; x < 384; x++) {
      const b = (x / 12) | 0, lx = x % 12, c = W[(b * 7) % 3];
      for (let y = 24; y < 147; y++) P.px(x, y, lx === 0 ? TRA[4] : lx === 1 ? mix(c, TRA[2], 0.55) : lx === 11 ? mix(c, TRA[4], 0.3) : c);
    }
    for (let b = 0; b < 32; b++) {
      const x = b * 12;
      P.px(x + 3, 27, STEN[2]); P.px(x + 3, 26, STEN[1]); P.px(x + 3, 141, STEN[2]); P.px(x + 3, 140, STEN[1]);
      const ky = 40 + ((b * 37) % 88);
      if (b % 3 !== 1) { P.px(x + 6, ky, TRA[4]); P.px(x + 7, ky, TRA[4]); P.px(x + 6, ky - 1, mix(W[(b * 7) % 3], TRA[2], 0.6)); P.px(x + 8, ky + 1, mix(W[(b * 7) % 3], TRA[4], 0.5)); }
    }
    // takbjälke
    P.rect(0, 18, 384, 6, TRA[3]); P.hl(0, 18, 384, TRA[2]); P.hl(0, 19, 384, mix(TRA[2], TRA[3], 0.5)); P.hl(0, 23, 384, TRA[4]);
    for (let x = 20; x < 384; x += 64) { P.rect(x, 19, 3, 3, STEN[2]); P.px(x, 19, STEN[0]); }
    P.hl(0, 24, 384, mix(TRA[4], TRA[3], 0.3));                                // bjälkens skugga på väggen
    // golvlist
    P.rect(0, 144, 384, 6, TRA[3]); P.hl(0, 144, 384, TRA[1]); P.hl(0, 145, 384, TRA[2]); P.hl(0, 149, 384, TRA[4]);
    // golvet: stenplattor i varm sten, platta ytor med ljus över- och vänsterkant
    const FL = STEN.map((c, i) => mix(c, [SAND[0], SAND[1], SAND[2], JORD[3], JORD[4]][i], 0.22));
    for (let y = 150; y < 216; y++) {
      const row = ((y - 150) / 11) | 0, off = row & 1 ? 12 : 0, ly = (y - 150) % 11;
      for (let x = 0; x < 384; x++) {
        const lx = (x + off) % 24, tile = ((x + off) / 24) | 0, alt = hash(tile, row, 21) < 0.3;
        let c = alt ? mix(FL[1], FL[2], 0.35) : FL[1];
        if (lx === 0 || ly === 0) c = FL[4];
        else if (ly === 1 || lx === 1) c = alt ? FL[1] : FL[0];
        else if (ly === 10 || lx === 23) c = FL[3];
        P.px(x, y, c);
      }
    }
    P.hl(0, 150, 384, mix(STEN[4], TRA[4], 0.5));
    // fönstret mot dalen (bakom drejskivan)
    const wx = 150, wy = 30, ww = 84, wh = 50;
    for (let y = wy; y < wy + wh; y++) for (let x = wx; x < wx + ww; x++) P.px(x, y, y < wy + 18 ? VAT[0] : mix(VAT[0], PAP[0], 0.55));
    cloud(P, wx + 22, wy + 9, 16); cloud(P, wx + 62, wy + 14, 12);
    for (let x = wx; x < wx + ww; x++) {
      const h1 = Math.round(wy + 30 + Math.sin(x * 0.07) * 4), h2 = Math.round(wy + 38 + Math.sin(x * 0.05 + 2) * 3);
      for (let y = h1; y < wy + wh; y++) P.px(x, y, y === h1 ? GRAS[1] : mix(GRAS[2], VAT[1], 0.18));
      for (let y = h2; y < wy + wh; y++) P.px(x, y, y === h2 ? GRAS[0] : GRAS[1]);
    }
    for (const [hx, hy, rc] of [[166, 59, TAK], [204, 63, PAL.skiffer], [220, 58, [GUL[1], GUL[1], GUL[2], GUL[3]]]]) {
      P.rect(hx, hy, 7, 5, VITT[0]); P.vl(hx + 6, hy, 5, VITT[2]);
      for (let i = 0; i < 3; i++) P.hl(hx - 1 + i, hy - 3 + i, 9 - 2 * i, i === 0 ? rc[2] : rc[1]);
      P.hl(hx - 1, hy, 9, rc[2]); P.px(hx + 2, hy + 2, GUL[1]); P.px(hx + 4, hy + 3, TRA[3]); P.px(hx + 4, hy + 4, TRA[3]);
    }
    for (let i = 0; i < 9; i++) { P.px(wx + 6 + i, wy + 4 + i, 0xffffff, 0.55); P.px(wx + 50 + i, wy + 3 + i, 0xffffff, 0.45); }
    // ramen: trä med ljus vänster/överkant, mörk höger/underkant, sel-out runt
    P.box(wx - 4, wy - 4, ww + 8, wh + 8, selout(TRA[2]));
    for (let i = 1; i <= 3; i++) {
      const c0 = i === 1 ? TRA[1] : TRA[2], c1 = i === 1 ? TRA[3] : TRA[2];
      P.hl(wx - 4 + i, wy - 4 + i, ww + 8 - 2 * i, c0); P.vl(wx - 4 + i, wy - 4 + i, wh + 8 - 2 * i, c0);
      P.hl(wx - 4 + i, wy + wh + 3 - i, ww + 8 - 2 * i, c1); P.vl(wx + ww + 3 - i, wy - 4 + i, wh + 8 - 2 * i, c1);
    }
    P.box(wx - 1, wy - 1, ww + 2, wh + 2, TRA[4]);
    P.rect(wx + (ww >> 1) - 1, wy, 3, wh, TRA[2]); P.vl(wx + (ww >> 1) - 1, wy, wh, TRA[1]); P.vl(wx + (ww >> 1) + 1, wy, wh, TRA[3]);
    P.rect(wx, wy + (wh >> 1) - 1, ww, 3, TRA[2]); P.hl(wx, wy + (wh >> 1) - 1, ww, TRA[1]); P.hl(wx, wy + (wh >> 1) + 1, ww, TRA[3]);
    // fönsterbänken
    P.rect(wx - 7, wy + wh + 2, ww + 14, 5, TRA[2]); P.hl(wx - 7, wy + wh + 2, ww + 14, TRA[0]); P.hl(wx - 7, wy + wh + 3, ww + 14, TRA[1]);
    P.hl(wx - 7, wy + wh + 6, ww + 14, TRA[3]); P.box(wx - 8, wy + wh + 1, ww + 16, 7, selout(TRA[2]));
    P.hl(wx - 6, wy + wh + 8, ww + 12, mix(TRA[3], TRA[4], 0.5));
    // lyktan på väggen mellan tavlan och fönstret
    const L = grid(9, 16);
    for (let y = 0; y < 3; y++) gset(L, 4, y, STEN[3]);
    for (let x = 1; x < 8; x++) { gset(L, x, 3, x < 3 ? TRA[2] : TRA[3]); gset(L, x, 13, x < 3 ? TRA[2] : TRA[3]); }
    for (let x = 2; x < 7; x++) gset(L, x, 2, TRA[3]);
    for (let y = 4; y < 13; y++) for (let x = 1; x < 8; x++) gset(L, x, y, x === 1 || x === 7 ? TRA[3] : x === 4 ? TRA[3] : y < 7 ? GUL[0] : x < 4 ? GUL[1] : GUL[2]);
    gset(L, 2, 5, 0xffffff); gset(L, 3, 9, GUL[0]); for (let x = 2; x < 7; x++) gset(L, x, 14, TRA[4]);
    blitGrid(P, outlined(L), 127, 26);
    // krokar med verktyg mellan fönstret och ugnen
    P.rect(240, 36, 20, 3, TRA[2]); P.hl(240, 36, 20, TRA[1]); P.box(239, 35, 22, 5, selout(TRA[2]));
    const T = grid(18, 22);
    for (let y = 0; y < 16; y++) { gset(T, 3, y, y < 10 ? TRA[1] : STEN[1]); gset(T, 4, y, y < 10 ? TRA[2] : STEN[2]); }
    for (let y = 10; y < 15; y++) for (let x = 2; x < 6; x++) gset(T, x, y, x === 2 ? STEN[0] : STEN[1]);
    for (let y = 0; y < 9; y++) gset(T, 11, y, TRA[2]); for (let y = 0; y < 9; y++) gset(T, 12, y, TRA[3]);
    for (let y = 9; y < 16; y++) for (let x = 10; x < 14; x++) gset(T, x, y, y < 11 ? STEN[2] : x < 12 ? VAT[1] : VAT[2]);
    blitGrid(P, outlined(T), 241, 39);
    return P.flush();
  });
}

// ---------- drejskivan ----------
// Skivan av järn sedd lite uppifrån: ljus överyta, roterande märken, mörk kantband, träfot. Allt i ramper.
export function drawWheel(ctx, cx, cy, rx, tm, spin = 1.2) {
  const ry = Math.max(3, Math.round(rx * 0.22)), edge = Math.max(2, Math.round(rx / 16));
  shadow(ctx, cx + 3, cy + ry + 22, rx - 2, 3);
  const P = (x, y, c) => { ctx.fillStyle = css(c); ctx.fillRect(x, y, 1, 1); };
  const R = (x, y, w, h, c) => { ctx.fillStyle = css(c); ctx.fillRect(x, y, w, h); };
  // foten och pedalen
  R(cx - 5, cy + ry, 10, 23, selout(TRA[2])); R(cx - 4, cy + ry, 8, 22, TRA[2]); R(cx - 4, cy + ry, 2, 22, TRA[1]); R(cx + 2, cy + ry, 2, 22, TRA[3]);
  R(cx - rx + 3, cy + ry + 17, 2 * rx - 6, 7, selout(TRA[2])); R(cx - rx + 4, cy + ry + 18, 2 * rx - 8, 5, TRA[2]); R(cx - rx + 4, cy + ry + 18, 2 * rx - 8, 1, TRA[1]); R(cx - rx + 4, cy + ry + 22, 2 * rx - 8, 1, TRA[3]);
  // kantbandet (framsidan) och konturen
  const ew = (yy) => (yy < -ry || yy > ry ? -1 : Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy / (ry + 0.5)) ** 2))));
  const uw = (y) => { let m = -1; for (let t = 0; t <= edge; t++) m = Math.max(m, ew(y - t)); return m; };
  for (let y = -ry - 1; y <= ry + edge + 1; y++) { const w = Math.max(uw(y - 1), uw(y), uw(y + 1)); if (w >= 0) R(cx - w - 1, cy + y, 2 * w + 2, 1, selout(STEN[2])); }
  for (let y = -ry; y <= ry + edge; y++) { const w = uw(y); if (w > 0) { R(cx - w, cy + y, 2 * w, 1, STEN[3]); R(cx - w, cy + y, Math.max(1, Math.round(w * 0.35)), 1, STEN[2]); } }
  // överytan
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
    for (let x = -w; x < w; x++) {
      const a = Math.atan2(y / ry, x / rx) + tm * spin * Math.PI * 2;
      const mark = Math.cos(a * 3) > 0.93;
      const lit = (x / rx) * 0.7 + (y / ry) * 0.7 < -0.35;
      P(cx + x, cy + y, mark ? STEN[2] : lit ? STEN[0] : STEN[1]);
    }
  }
  R(cx - 3, cy - 1, 6, 2, STEN[2]); R(cx - 3, cy - 1, 3, 1, STEN[1]);
}

// ---------- vedugnen ----------
// Ett tegelvalv (gasugnen: grå sten) med rader av tegel med ljus överkant, skorsten och stensockel, med sel-out.
export function kilnBg(w, h, gas = false) {
  return cached(`ugn2|${w}x${h}|${gas}`, () => {
    const G = grid(w, h);
    const B = gas ? [STEN[1], STEN[2], STEN[3], STEN[4]] : [TAK[1], TAK[2], TAK[3], 0x5a2424];
    const arch = Math.min(14, h * 0.2), chimW = Math.max(6, Math.round(w * 0.09));
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const dx = (x + 0.5 - w / 2) / (w / 2 - 1), top = 1 + 6 + arch * (1 - Math.sqrt(Math.max(0, 1 - dx * dx)));
      if (y < top) continue;
      const row = ((y - 1) / 5) | 0, off = row & 1 ? 5 : 0, lx = (x + off) % 10, ly = (y - 1) % 5;
      let c = B[1];
      if (lx === 0 || ly === 4) c = B[3];
      else if (ly === 0) c = B[0];
      else if (lx === 9 || ly === 3) c = B[2];
      if (x > w - 9 && c === B[1]) c = B[2];                       // skuggsidan
      gset(G, x, y, c);
    }
    // skorstenen
    const sx = (w >> 1) - (chimW >> 1);
    for (let y = 1; y < 9; y++) for (let x = sx; x < sx + chimW; x++) gset(G, x, y, y === 1 ? B[0] : x === sx ? B[0] : x === sx + chimW - 1 ? B[2] : B[1]);
    for (let x = sx - 1; x <= sx + chimW; x++) gset(G, x, 1, B[0]);
    // sockeln
    for (let y = h - 7; y < h - 1; y++) for (let x = 1; x < w - 1; x++) gset(G, x, y, y === h - 7 ? STEN[0] : y === h - 2 ? STEN[3] : x > w - 9 ? STEN[2] : (x % 14 === 0 ? STEN[3] : STEN[1]));
    seloutIn(G);
    return gCanvas(G);
  });
}
// en lucka i ugnen: valvbåge av tegel, mörk öppning, glöd i platta band (prog), gnistor
export function kilnDoor(ctx, x, y, w, h, prog, tm, done) {
  const R = (xx, yy, ww, hh, c) => { ctx.fillStyle = css(c); ctx.fillRect(xx, yy, ww, hh); };
  const cx = x + w / 2, r = w / 2, top = y + r, f = Math.sin(tm * 7 + x) > 0 ? 1 : 0;
  const heat = done ? 1 : prog >= 0 ? 2 : 0;
  const bands = heat === 2 ? [[0.12 + f * 0.03, GUL[1]], [0.26, ROD[1]], [0.42 + f * 0.04, ROD[2]], [0.64 + f * 0.05, ROD[3]], [2, 0x3a1c1e]] : heat === 1 ? [[0.2, 0x7a4a30], [0.4, 0x5a3424], [2, 0x2e1a1a]] : [[2, 0x2e1a1a]];
  const hw = (dy, rad) => (dy < 0 ? (Math.abs(dy) <= rad ? Math.sqrt(rad * rad - dy * dy) : -1) : rad);
  // valvbågen av tegel runt luckan, ljus till vänster
  for (let yy = y - 4; yy < y + h + 1; yy++) {
    const dy = yy + 0.5 - top, o = hw(dy, r + 3), m = hw(dy, r + 2), i = hw(dy, r);
    if (o > 0) R(Math.round(cx - o), yy, Math.round(2 * o), 1, selout(TAK[2]));
    if (m > 0) { R(Math.round(cx - m), yy, Math.round(m), 1, TAK[0]); R(Math.round(cx), yy, Math.round(m), 1, TAK[2]); }
    if (i > 0 && yy < y + h) {
      const k = (y + h - yy) / h; let c = 0x2e1a1a;
      for (const [lim, bc] of bands) if (k <= lim) { c = bc; break; }
      R(Math.round(cx - i), yy, Math.round(2 * i), 1, c);
    }
  }
  for (const a of [-0.9, -0.3, 0.3, 0.9]) R(Math.round(cx + Math.sin(a) * (r + 2)), Math.round(top - Math.cos(a) * (r + 2)), 1, 1, TAK[3]);
  R(x - 3, y + h, w + 6, 2, STEN[1]); R(x - 3, y + h, w + 6, 1, STEN[0]);
  if (heat === 2) for (let i = 0; i < 4; i++) {
    const fx = x + 3 + ((i * 7 + ((tm * 9) | 0)) % Math.max(1, w - 6)), fy = y + h - 5 - ((tm * 20 + i * 5) % (h * 0.5));
    R(fx | 0, fy | 0, 1, 2, i & 1 ? GUL[0] : GUL[1]);
  }
}

// ---------- hyllan ----------
export function shelfBoard(ctx, x, y, w) {
  const R = (xx, yy, ww, hh, c) => { ctx.fillStyle = css(c); ctx.fillRect(xx, yy, ww, hh); };
  R(x - 1, y - 1, w + 2, 6, selout(TRA[2]));
  R(x, y, w, 4, TRA[2]); R(x, y, w, 1, TRA[0]); R(x, y + 1, w, 1, TRA[1]); R(x, y + 3, w, 1, TRA[3]);
  for (const bx of [x + 3, x + w - 6]) { R(bx - 1, y + 4, 5, 6, selout(TRA[3])); R(bx, y + 4, 3, 5, TRA[3]); R(bx, y + 4, 1, 5, TRA[2]); }
  R(x, y + 5, w, 1, 0x3e2416);
}

// ---------- pratbubbla ----------
// Gräddvit med 1 px kontur, rundade hörn och en spets ner mot den som pratar.
export function bubble(ctx, cx, tipY, iw, ih, hot = false, boxCx = cx) {
  const w = iw + 8, h = ih + 6, x = Math.max(2, Math.min(382 - w, Math.round(boxCx - w / 2))), y = Math.max(19, tipY - h - 3);
  cx = Math.max(x + 4, Math.min(x + w - 5, Math.round(cx)));
  const face = hot ? GUL[0] : VITT[0], line = selout(hot ? GUL[1] : VITT[2]), low = hot ? GUL[1] : VITT[1];
  const R = (xx, yy, ww, hh, c) => { ctx.fillStyle = css(c); ctx.fillRect(xx, yy, ww, hh); };
  R(x + 1, y + h + 1, w - 1, 1, 0x1e1a14); ctx.globalAlpha = 1;
  R(x + 1, y - 1, w - 2, 1, line); R(x + 1, y + h, w - 2, 1, line); R(x - 1, y + 1, 1, h - 2, line); R(x + w, y + 1, 1, h - 2, line);
  R(x, y, 1, 1, line); R(x + w - 1, y, 1, 1, line); R(x, y + h - 1, 1, 1, line); R(x + w - 1, y + h - 1, 1, 1, line);
  R(x + 1, y, w - 2, h, face); R(x, y + 1, w, h - 2, face);
  R(x + 1, y + h - 1, w - 2, 1, low);
  // spetsen
  R(cx - 2, y + h, 5, 1, face); R(cx - 1, y + h + 1, 3, 1, face); R(cx, y + h + 2, 1, 1, face);
  R(cx - 3, y + h, 1, 1, line); R(cx + 3, y + h, 1, 1, line); R(cx - 2, y + h + 1, 1, 1, line); R(cx + 2, y + h + 1, 1, 1, line);
  R(cx - 1, y + h + 2, 1, 1, line); R(cx + 1, y + h + 2, 1, 1, line); R(cx, y + h + 3, 1, 1, line);
  return [x + 4, y + 3];
}

// ---------- hus i Drömgården-stil ----------
// Sadeltak med takfotslist, mönstrade väggar (sten, bräder, puts), fönster med spröjs och reflex, blomlåda, dörr.
const ROOFS = { tegel: TAK, skiffer: PAL.skiffer, halm: [SAND[0], SAND[1], SAND[2], SAND[3]], gron: [GRAS[1], GRAS[2], GRAS[3], GRAS[4]], gul: [GUL[1], GUL[2], GUL[3], 0x7a5018] };
function wallCol(kind, x, y, x0, y0, w) {
  const lx = x - x0, ly = y - y0;
  if (kind === 'sten') { const row = (ly / 4) | 0, off = row & 1 ? 4 : 0, bx = (lx + off) % 8, by = ly % 4; return bx === 0 || by === 3 ? STEN[3] : by === 0 ? STEN[0] : STEN[1]; }
  if (kind === 'rod') { const bx = lx % 5; return bx === 0 ? ROD[3] : bx === 1 ? ROD[1] : ROD[2]; }
  if (kind === 'bla') { const bx = lx % 5; return bx === 0 ? PAL.skiffer[3] : bx === 1 ? PAL.skiffer[1] : PAL.skiffer[2]; }
  if (kind === 'gul') return ly % 9 === 8 && lx % 7 === 3 ? GUL[2] : (lx * 3 + ly * 5) % 23 === 0 ? GUL[2] : 0xf4d890;
  if (kind === 'puts') return (lx * 3 + ly * 5) % 29 === 0 ? VITT[2] : VITT[1];
  return VITT[1];
}
function houseGrid(w, wallH, wall, roof, { windows = 2, door = false, light = true, seed = 0 } = {}) {
  const RF = ROOFS[roof] || TAK, rh = Math.round(w * 0.32), H = rh + wallH + 2;
  const G = grid(w + 6, H + 4), x0 = 3, y0 = rh + 2;
  // väggen
  for (let y = y0; y < y0 + wallH; y++) for (let x = x0 + 1; x < x0 + w - 1; x++) {
    let c = wallCol(wall, x, y, x0, y0, w);
    if (x >= x0 + w - 3) c = mix(c, PAL.kontur, 0.22);
    gset(G, x, y, c);
  }
  // takfotens skugga på väggen
  for (let x = x0 + 1; x < x0 + w - 1; x++) gset(G, x, y0, mix(wallCol(wall, x, y0, x0, y0, w), PAL.kontur, 0.35));
  // taket: rader av pannor med ljus överkant
  for (let y = 0; y <= rh; y++) {
    const half = Math.round((w / 2 + 2) * (y / rh)), cx = x0 + w / 2;
    for (let x = Math.floor(cx - half); x < Math.ceil(cx + half); x++) {
      const ry = (rh - y) % 3, lx = x - x0, right = x >= cx;
      let c = ry === 2 ? RF[0] : ry === 0 ? RF[2] : RF[1];
      if (ry === 1 && (lx + ((rh - y) / 3 | 0) * 2) % 5 === 0) c = RF[2];
      if (right && c === RF[1]) c = mix(RF[1], RF[2], 0.45);
      gset(G, x, y + 1, c);
    }
  }
  for (let x = x0 - 2; x < x0 + w + 2; x++) gset(G, x, rh + 1, RF[3]);
  // fönster med spröjs och reflex, blomlåda under
  const wy = y0 + 4, wh = Math.min(10, wallH - 10), slots = windows + (door ? 1 : 0);
  for (let i = 0; i < slots; i++) {
    const wxm = Math.round(x0 + (w * (i + 1)) / (slots + 1));
    if (door && i === Math.floor(slots / 2)) {
      const dw = 8, dh = Math.min(14, wallH - 3), dx = wxm - 4, dy = y0 + wallH - dh;
      for (let y = dy; y < dy + dh; y++) for (let x = dx; x < dx + dw; x++) gset(G, x, y, x === dx || x === dx + dw - 1 || y === dy ? TRA[4] : x === dx + 1 ? TRA[2] : (x - dx) % 3 === 0 ? TRA[4] : TRA[3]);
      gset(G, dx + dw - 3, dy + (dh >> 1), GUL[1]);
      continue;
    }
    const ww = 9, wx = wxm - 4;
    for (let y = wy; y < wy + wh; y++) for (let x = wx; x < wx + ww; x++) {
      const fr = x === wx || x === wx + ww - 1 || y === wy || y === wy + wh - 1, bar = x === wx + 4 || y === wy + (wh >> 1);
      let c = fr ? VITT[0] : bar ? VITT[1] : light && (i + seed) % 2 === 0 ? (y < wy + 3 ? GUL[0] : GUL[1]) : (y < wy + 3 ? VAT[0] : VAT[1]);
      if (!fr && !bar && x - wx + (y - wy) === 3) c = 0xffffff;
      gset(G, x, y, c);
    }
    for (let x = wx - 1; x < wx + ww + 1; x++) { gset(G, x, wy + wh, TRA[2]); gset(G, x, wy + wh + 1, TRA[3]); }
    for (let k = 0; k < 4; k++) gset(G, wx + 1 + k * 2, wy + wh - 1, [ROD[1], GUL[1], ROD[0], GRAS[1]][(k + i + seed) % 4]);
  }
  return outlined(G);
}

// ---------- torget ----------
export function marketBg() {
  return cached('torg2', () => {
    const P = new Pix(384, 216);
    for (let y = 18; y < 100; y++) for (let x = 0; x < 384; x++) P.px(x, y, y < 52 ? VAT[0] : y < 74 ? mix(VAT[0], PAP[0], 0.4) : mix(VAT[0], PAP[0], 0.7));
    cloud(P, 60, 30, 26); cloud(P, 250, 24, 34); cloud(P, 340, 40, 18);
    // träd bakom husen
    for (const [tx, r, s] of [[62, 11, 1], [128, 9, 2], [190, 10, 5], [254, 10, 3], [322, 11, 4]]) blitGrid(P, treeGrid(r, s), tx - r - 3, 104 - (2 * r + 12));
    // husen runt torget
    const HS = [['sten', 'skiffer', 1, true], ['rod', 'halm', 2, false], ['puts', 'tegel', 1, true], ['gul', 'gron', 2, false], ['bla', 'tegel', 1, true], ['puts', 'skiffer', 2, false]];
    HS.forEach(([wall, roof, win, door], i) => {
      const w = 58, H = houseGrid(w, 42, wall, roof, { windows: win, door, seed: i });
      blitGrid(P, H, i * 64 + 1, 134 - H.h + 2);
    });
    // gräskant och buskar vid husens fot
    grassArea(P, 0, 132, 384, 5, 7, GRAS[1]);
    P.hl(0, 132, 384, GRAS[0]); P.hl(0, 136, 384, GRAS[3]);
    for (const [bx, f] of [[30, 3], [92, 0], [160, 2], [226, 0], [290, 3], [352, 1]]) blitGrid(P, bushGrid(4, f), bx, 126);
    // kullerstenen: platta stenar med ljus överkant, mörka fogar
    const CB = [mix(SAND[1], STEN[1], 0.55), mix(SAND[0], STEN[0], 0.55), mix(SAND[2], STEN[2], 0.55)], CA = [STEN[1], STEN[0], STEN[2]], JOINT = mix(SAND[3], STEN[3], 0.5);
    for (let y = 137; y < 216; y++) {
      const row = ((y - 137) / 8) | 0, off = (row & 1) * 7, ly = (y - 137) % 8;
      for (let x = 0; x < 384; x++) {
        const lx = (x + off) % 14, st = ((x + off) / 14) | 0, T = hash(st, row, 6) < 0.3 ? CA : CB;
        let c = T[0];
        if (lx === 0 || ly === 7) c = JOINT;
        else if (ly === 0 || lx === 1) c = T[1];
        else if (ly === 6 || lx === 13) c = T[2];
        P.px(x, y, c);
      }
    }
    // fontänen mitt på torget
    const F = grid(70, 30), fc = 35;
    for (let y = 0; y < 30; y++) for (let x = 0; x < 70; x++) {
      const dx = (x + 0.5 - fc) / 32, dy = (y + 0.5 - 22) / 6;
      if (dx * dx + dy * dy <= 1) gset(F, x, y, dy > 0.45 ? STEN[2] : STEN[1]);
      const ix = (x + 0.5 - fc) / 28, iy = (y + 0.5 - 21) / 4.2;
      if (ix * ix + iy * iy <= 1) gset(F, x, y, iy < -0.4 ? VAT[1] : (x + y * 3) % 11 === 0 ? VAT[0] : VAT[2]);
    }
    for (let y = 4; y < 21; y++) for (let x = fc - 3; x < fc + 3; x++) gset(F, x, y, x === fc - 3 ? STEN[0] : x >= fc + 1 ? STEN[2] : STEN[1]);
    for (let x = fc - 7; x < fc + 7; x++) { gset(F, x, 4, x < fc ? STEN[0] : STEN[1]); gset(F, x, 5, STEN[2]); }
    for (let i = 0; i < 6; i++) { gset(F, fc - 6 - i, 6 + i * 2, VAT[0]); gset(F, fc + 5 + i, 6 + i * 2, VAT[1]); }
    gset(F, fc, 1, VAT[0]); gset(F, fc, 2, VAT[0]); gset(F, fc - 1, 3, VAT[1]); gset(F, fc + 1, 3, VAT[1]);
    blitGrid(P, outlined(F), 192 - fc - 1, 116);
    return P.flush();
  });
}
// torgståndet: markis i rött och gräddvitt med tungor, stolpar och disk av trä, en skylt med namnet
export function drawStall(ctx, x, y, w) {
  const R = (xx, yy, ww, hh, c) => { ctx.fillStyle = css(c); ctx.fillRect(xx, yy, ww, hh); };
  // stolparna
  for (const px of [x + 2, x + w - 6]) { R(px - 1, y + 9, 6, 53, selout(TRA[2])); R(px, y + 9, 4, 52, TRA[2]); R(px, y + 9, 1, 52, TRA[1]); R(px + 3, y + 9, 1, 52, TRA[3]); }
  // markisen
  R(x - 3, y - 2, w + 6, 14, selout(ROD[2]));
  for (let i = -2; i < w + 2; i++) {
    const s = (((i + 2) / 8) | 0) & 1, tong = ((i + 2) % 8) < 7 ? 2 : 0;
    const c = s ? VITT[0] : ROD[1], c2 = s ? VITT[1] : ROD[2];
    R(x + i, y - 1, 1, 1, s ? 0xffffff : ROD[0]); R(x + i, y, 1, 8, c); R(x + i, y + 8, 1, 1 + tong, c2);
    if (((i + 2) % 8) === 7) R(x + i, y, 1, 9, s ? VITT[2] : ROD[3]);
  }
  // skylten
  const sx = x + 30, sw = w - 60;
  R(sx - 1, y + 10, sw + 2, 11, selout(TRA[2])); R(sx, y + 11, sw, 9, TRA[2]); R(sx, y + 11, sw, 1, TRA[1]); R(sx, y + 19, sw, 1, TRA[3]);
  R(sx + 3, y + 9, 1, 2, STEN[3]); R(sx + sw - 4, y + 9, 1, 2, STEN[3]);
  // disken
  R(x - 3, y + 43, w + 6, 18, selout(TRA[2]));
  R(x - 2, y + 44, w + 4, 16, TRA[2]);
  R(x - 2, y + 44, w + 4, 1, TRA[0]); R(x - 2, y + 45, w + 4, 2, TRA[1]); R(x - 2, y + 47, w + 4, 1, TRA[3]);
  for (let i = 0; i < w + 4; i += 10) { R(x - 2 + i, y + 48, 1, 12, TRA[4]); R(x - 1 + i, y + 48, 1, 12, mix(TRA[2], TRA[1], 0.5)); }
  R(x - 2, y + 59, w + 4, 1, TRA[3]);
}

// ---------- dalgången (startskärmen) ----------
export function valleyBg() {
  return cached('dal2', () => {
    const P = new Pix(384, 216);
    for (let y = 0; y < 216; y++) for (let x = 0; x < 384; x++) P.px(x, y, y < 46 ? VAT[0] : y < 74 ? mix(VAT[0], PAP[0], 0.45) : mix(VAT[0], PAP[0], 0.78));
    // solen
    for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) { const d = Math.hypot(x, y); if (d <= 15) P.px(300 + x, 46 + y, d > 12 ? GUL[0] : x + y > 6 ? GUL[1] : 0xfff6c0); }
    cloud(P, 70, 36, 30); cloud(P, 214, 22, 22); cloud(P, 352, 70, 20);
    // kullarna: platta band med ljus överkant
    for (let x = 0; x < 384; x++) {
      const h1 = Math.round(98 + Math.sin(x * 0.02) * 9 + Math.sin(x * 0.05 + 1) * 3), h2 = Math.round(122 + Math.sin(x * 0.03 + 2) * 7), h3 = Math.round(150 + Math.sin(x * 0.025 + 4) * 5);
      for (let y = h1; y < 216; y++) P.px(x, y, y === h1 ? mix(GRAS[1], VAT[1], 0.2) : mix(GRAS[2], VAT[1], 0.22));
      for (let y = h2; y < 216; y++) P.px(x, y, y === h2 ? GRAS[0] : y === h2 + 1 ? GRAS[1] : mix(GRAS[1], GRAS[2], 0.5));
      for (let y = h3; y < 216; y++) P.px(x, y, y === h3 ? GRAS[0] : GRAS[1]);
    }
    grassArea(P, 0, 160, 384, 56, 3, GRAS[1]);
    for (let x = 0; x < 384; x++) { const h3 = Math.round(150 + Math.sin(x * 0.025 + 4) * 5); for (let y = h3 + 1; y < 160; y++) if (hash(x, y, 5) < 0.02) P.px(x, y, GRAS[0]); }
    // stigen ner till verkstaden
    for (let y = 150; y < 216; y++) {
      const k = (y - 150) / 66, w = 4 + (y - 150) * 0.42, cx = 136 + (192 - 136) * k + Math.sin(k * 3) * 6;
      for (let x = Math.round(cx - w); x < Math.round(cx + w); x++) P.px(x, y, x === Math.round(cx - w) || x === Math.round(cx + w) - 1 ? JORD[2] : (x + y * 2) % 13 === 0 ? SAND[2] : SAND[1]);
    }
    // husen längre bort och träden
    for (const [hx, hy, wall, roof, s] of [[214, 114, 'puts', 'tegel', 0], [256, 106, 'rod', 'halm', 1], [300, 112, 'sten', 'skiffer', 2], [338, 104, 'gul', 'tegel', 3]]) {
      const H = houseGrid(28, 18, wall, roof, { windows: 1, seed: s }); blitGrid(P, H, hx, hy - H.h + 14);
    }
    for (const [tx, ty, r, s, au] of [[30, 150, 11, 1, false], [214, 126, 7, 2, false], [250, 140, 8, 3, true], [370, 140, 10, 4, false], [12, 112, 8, 5, false]]) blitGrid(P, treeGrid(r, s, au), tx - r - 2, ty - 2 * r - 6);
    // verkstaden: stenhus med halmtak, stort fönster, dörr, skorsten och en liten tegelugn bredvid
    const vx = 97, vy = 108;
    const V = houseGrid(78, 42, 'sten', 'halm', { windows: 1, door: true, seed: 0 });
    blitGrid(P, V, vx, vy);
    const cxm = vx + 56, cym = vy + 4;
    for (let y = cym; y < cym + 18; y++) for (let x = cxm; x < cxm + 8; x++) P.px(x, y, x === cxm ? STEN[0] : x > cxm + 5 ? STEN[2] : (y - cym) % 4 === 3 ? STEN[3] : STEN[1]);
    P.box(cxm - 1, cym - 1, 10, 19, selout(STEN[2])); P.hl(cxm - 1, cym, 10, STEN[0]);
    const K = kilnGridSmall(); blitGrid(P, K, vx + 82, vy + 40);
    // skylt med en kruka
    P.rect(vx + 8, vy + 40, 12, 9, TRA[2]); P.hl(vx + 8, vy + 40, 12, TRA[1]); P.box(vx + 7, vy + 39, 14, 11, selout(TRA[2]));
    P.rect(vx + 12, vy + 42, 4, 5, TAK[1]); P.hl(vx + 11, vy + 42, 6, TAK[0]); P.vl(vx + 15, vy + 43, 4, TAK[2]);
    blitGrid(P, bushGrid(5, 3), vx - 6, vy + 66 - 8); blitGrid(P, bushGrid(4, 2), vx + 62, vy + 66 - 7);
    return P.flush();
  });
}
function kilnGridSmall() {
  const G = grid(26, 30);
  for (let y = 1; y < 29; y++) for (let x = 1; x < 25; x++) {
    const dx = (x + 0.5 - 13) / 12, top = 1 + 12 * (1 - Math.sqrt(Math.max(0, 1 - dx * dx)));
    if (y < top) continue;
    const row = (y / 4) | 0, off = row & 1 ? 3 : 0, lx = (x + off) % 6, ly = y % 4;
    gset(G, x, y, lx === 0 || ly === 3 ? TAK[3] : ly === 0 ? TAK[0] : x > 20 ? TAK[2] : TAK[1]);
  }
  for (let y = 18; y < 29; y++) for (let x = 9; x < 17; x++) { const dx = (x + 0.5 - 13) / 4, top = 18 + 3 * (1 - Math.sqrt(Math.max(0, 1 - dx * dx))); if (y >= top) gset(G, x, y, y > 24 ? GUL[1] : y > 22 ? ROD[1] : 0x2e1a1a); }
  seloutIn(G);
  return G;
}
export { mix, mul, css, hash, bayer, Pix };
