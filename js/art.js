// Kilnhollows grafik, ritad i koden: pixelrutnät med kontur (sel-out), byborna (igelkottar, kaniner, en ekorre,
// en mullvad och musen som är borgmästare), grävlingen Clemmie, drejskivan, vedugnen, hyllorna och verkstadens
// rum, torget och dalgången på startskärmen. Färgerna kommer ur konceptets palett: #3a2620, #a8673f, #f1e2c8,
// #3f8f9a, #e6b84a.
import { Pix, mix, mul, css, hash, bayer } from './core/floor-pix.js';

export const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const SPR = new Map();
export function cached(key, make) { let c = SPR.get(key); if (!c) { c = make(); SPR.set(key, c); } return c; }

// ---------- pixelrutnät ----------
export const grid = (w, h) => ({ w, h, d: new Array(w * h).fill(-1) });
export function gset(G, x, y, c) { if (x >= 0 && y >= 0 && x < G.w && y < G.h) G.d[y * G.w + x] = c; }
export function gblit(G, S, ox, oy) { for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const v = S.d[y * S.w + x]; if (v !== -1) gset(G, x + ox, y + oy, v); } }
// 1 px kontur i en mörkare ton av grannpixeln
export function outlined(G) {
  const O = grid(G.w + 2, G.h + 2);
  gblit(O, G, 1, 1);
  const src = O.d.slice();
  for (let y = 0; y < O.h; y++) for (let x = 0; x < O.w; x++) {
    if (src[y * O.w + x] !== -1) continue;
    for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= O.w || yy >= O.h || src[yy * O.w + xx] === -1) continue;
      O.d[y * O.w + x] = mix(mul(src[yy * O.w + xx], 0.4), 0x1e140f, 0.45);
      break;
    }
  }
  return O;
}
export function gCanvas(G) {
  const c = newCanvas(G.w, G.h), x2 = c.getContext('2d');
  for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
    const v = G.d[y * G.w + x];
    if (v === -1) continue;
    x2.fillStyle = typeof v === 'string' ? v : css(v);
    x2.fillRect(x, y, 1, 1);
  }
  return c;
}
export function mapSprite(map, pal, outline = true) {
  const w = Math.max(...map.map((r) => r.length)), G = grid(w, map.length);
  map.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (pal[row[x]] !== undefined) gset(G, x, y, pal[row[x]]); });
  return gCanvas(outline ? outlined(G) : G);
}
export const drawAt = (ctx, s, cx, by) => ctx.drawImage(s, Math.round(cx - (s.width >> 1)), Math.round(by - s.height + 1));
// samma bild i dubbel storlek (figurerna på torget och Clemmie), sparas per bild
const X2 = new WeakMap();
export function x2(s) {
  let c = X2.get(s);
  if (!c) { c = document.createElement('canvas'); c.width = s.width * 2; c.height = s.height * 2; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, c.width, c.height); X2.set(s, c); }
  return c;
}

// ---------- byborna ----------
// Alla står framifrån. c = kläderna (varje bybo har sin färg), d = mörkare ton, e = ögon (blinkar), n = nos.
const BODY = [
  '...ccccccc...',
  '..ccccccccc..',
  '.hcccccccccch',
  '.hcccdcdccch.',
  '..ccccccccc..',
  '..cccccccccc.',
  '...ll...ll...',
];
const HEADS = {
  igelkott: [
    '.s..s.s.s..s.',
    's.sSsSsSsSs.s',
    '.sSSSSSSSSSs.',
    'sSSSSSSSSSSSs',
    '.SSSfffffSSS.',
    'sSSfefffefSSs',
    '.SSfffffffSS.',
    '..SSfffffSS..',
    '....ffnff....',
  ],
  kanin: [
    '...ww...ww...',
    '...wp...pw...',
    '...wp...pw...',
    '...wp...pw...',
    '..wwww.wwww..',
    '..wwwwwwwww..',
    '.wwwwwwwwwww.',
    '.wwewwwwweww.',
    '.wwwwwnwwwww.',
    '..wwwwwwwww..',
  ],
  ekorre: [
    '..o.......o..',
    '..oo.....oo..',
    '..ooooooooo..',
    '.ooooooooooo.',
    '.ooeoowooeoo.',
    '.ooowwnwwooo.',
    '..oowwwwwoo..',
  ],
  mullvad: [
    '....mmmmm....',
    '..mmmmmmmmm..',
    '.mmmmmmmmmmm.',
    '.mmemmmmmemm.',
    '.mmmmmmmmmmm.',
    '..mmmpppmmm..',
    '...mmpppmm...',
  ],
  mus: [
    '...KKKKKKK...',
    '...KKKKKKK...',
    '...KKKKKKK...',
    '.aaKKKKKKKaa.',
    'aaaGGGGGGGaaa',
    'aqaguuuuugaqa',
    'aaguuuuuuugaa',
    '..ueuuuuueu..',
    '..uuuuuuuuu..',
    '...uuunuuu...',
    '....uuuuu....',
  ],
  gravling: [
    '..bb.....bb..',
    '.bWWbbbbbWWb.',
    '.bWWWbWbWWWb.',
    'bbbWWbWbWWbbb',
    'bbbbWWWWWbbbb',
    'bbebWWWWWbebb',
    '.bbbWWWWWbbb.',
    '..bbWWnWWbb..',
    '...bWWWWWb...',
  ],
};
const FUR = {
  igelkott: { s: 0x8a6a48, S: 0x5a3e28, f: 0xf0dcc0, h: 0xf0dcc0, l: 0x3a2620 },
  kanin: { w: 0xe6dccc, p: 0xe8a8a8, h: 0xe6dccc, l: 0xd8ccb8 },
  ekorre: { o: 0xc8743a, w: 0xf4e4cc, h: 0xc8743a, l: 0x8a4a22 },
  mullvad: { m: 0x4a4048, p: 0xe8a0a8, h: 0xe8a0a8, l: 0x3a3238 },
  mus: { u: 0xb8b0b4, a: 0xb8b0b4, q: 0xe8a8b0, g: 0xb8b0b4, K: 0x1e1a1e, G: 0xe6b84a, h: 0xb8b0b4, l: 0x8a8288 },
  gravling: { b: 0x5a5458, W: 0xf4f0e8, h: 0x5a5458, l: 0x3a3438 },
};
// en bybo som bild. blink = ögonen stängda, kind = djuret, col = kläderna
export function animalSprite(kind, col, blink = false, apron = false) {
  return cached(`dj|${kind}|${col}|${blink}|${apron}`, () => {
    const head = HEADS[kind] || HEADS.igelkott;
    const pal = { ...FUR[kind], c: col, d: mul(col, 0.7), e: blink ? (FUR[kind].f || FUR[kind].w || FUR[kind].o || FUR[kind].m || FUR[kind].u || FUR[kind].b) : 0x1a1012, n: 0x2a1a1a };
    if (kind === 'mus') pal.d = 0xe6b84a;                 // borgmästarkedjan
    let body = BODY;
    if (apron) { body = ['...ccccccc...', '..cAAAAAAAc..', '.hcAAAAAAAch.', '.hcAAAAAAAch.', '..cAAAAAAAc..', '..cAAAAAAAc..', '...ll...ll...']; pal.A = 0xf1e2c8; }
    const map = [...head, ...body];
    if (kind === 'ekorre') {                               // svansen bakom, till höger
      const tail = ['..', '.T', 'TT', 'TT', 'TT', 'TT', 'TT', '.T', '..'];
      for (let i = 0; i < map.length; i++) map[i] = map[i].padEnd(13, '.') + (tail[i - 3] || '..');
      pal.T = 0xd8844a;
    }
    return mapSprite(map, pal);
  });
}
export function villagerSprite(v, t = 0, seed = 0) {
  const blink = ((t * 0.7 + seed * 0.37) % 4) > 3.85;
  return animalSprite(v.kind, v.col, blink);
}
export function clemmieSprite(t = 0) { return animalSprite('gravling', 0x8a5a3a, (t % 4.3) > 4.15, true); }
export function pipSprite(t = 0) { return animalSprite('igelkott', 0x5a9a4a, (t % 3.7) > 3.55); }

// ---------- ikoner ----------
export function mapIcon(key, rows, pal, outline = true) { return cached('ic|' + key, () => mapSprite(rows, pal, outline)); }
export const ICONS = {
  get coin() { return mapIcon('coin', ['.aab.', 'abbbc', 'abdbc', 'abbbc', '.bcc.'], { a: 0xfff0a0, b: 0xe6b84a, c: 0xb8801c, d: 0xa8701a }); },
  get clay() { return mapIcon('clay', ['..aa..', '.abba.', 'abbbbc', 'bbbbcc', '.cccc.'], { a: 0xd08a5a, b: 0xa8673f, c: 0x7a4428 }); },
  get star() { return mapIcon('star', ['..a..', '..a..', 'aabaa', '.bbb.', '.b.b.'], { a: 0xffe070, b: 0xe6b84a }); },
  get starOff() { return mapIcon('star0', ['..a..', '..a..', 'aaaaa', '.aaa.', '.a.a.'], { a: 0x6a5a4c }, false); },
  get lock() { return mapIcon('lock', ['.aaa.', 'a...a', 'a...a', 'bbbbb', 'bbcbb', 'bbcbb', 'bbbbb'], { a: 0xaeb6c2, b: 0xe6b84a, c: 0x6a4a10 }); },
  get check() { return mapIcon('check', ['....a', '...a.', 'a.a..', '.a...'], { a: 0x6ac46a }); },
  get cross() { return mapIcon('cross', ['a...a', '.a.a.', '..a..', '.a.a.', 'a...a'], { a: 0xd9433b }); },
  get arrow() { return mapIcon('arrow', ['a...', 'aa..', 'aaa.', 'aaaa', 'aaa.', 'aa..', 'a...'], { a: 0xffffff }, false); },
  get back() { return mapIcon('back', ['...a', '..aa', '.aaa', 'aaaa', '.aaa', '..aa', '...a'], { a: 0xffffff }, false); },
  get gear() { return mapIcon('gear', ['..a..', '.aaa.', 'aa.aa', '.aaa.', '..a..'], { a: 0x3a2620 }, false); },
  get pause() { return mapIcon('pause', ['aa.aa', 'aa.aa', 'aa.aa', 'aa.aa', 'aa.aa'], { a: 0xffffff }, false); },
  get bag() { return mapIcon('bag', ['..aa..', '.a..a.', 'bbbbbb', 'bccccb', 'bccccb', 'bbbbbb'], { a: 0x3a2620, b: 0xa8673f, c: 0xe6b84a }); },
  get gift() { return mapIcon('gift', ['.a.a.', '..a..', 'bbabb', 'bbabb', 'bbabb'], { a: 0xe6b84a, b: 0x3f8f9a }); },
  get bell() { return mapIcon('bell', ['..a..', '.aaa.', '.aaa.', 'aaaaa', '..b..'], { a: 0xe6b84a, b: 0x8a6010 }); },
  get book() { return mapIcon('book', ['aaaaaa', 'abbcbb', 'abbcbb', 'abbcbb', 'aaaaaa'], { a: 0x6a3a24, b: 0xf1e2c8, c: 0xa8673f }); },
  get house() { return mapIcon('house', ['..a..', '.aaa.', 'aaaaa', '.bcb.', '.bcb.'], { a: 0xc0463a, b: 0xf1e2c8, c: 0x6a3a24 }); },
  get flame() { return mapIcon('flame', ['..a..', '.aba.', '.abba', 'abcba', '.aaa.'], { a: 0xe0582a, b: 0xf0a040, c: 0xfff0a0 }); },
  get brush() { return mapIcon('brush', ['....a', '...a.', '..b..', '.cc..', 'cc...'], { a: 0x8a5a3a, b: 0xc0c0c8, c: 0x3f8f9a }); },
  get row() { return mapIcon('row', ['......', 'aaaaaa', 'aaaaaa', '......'], { a: 0x3f8f9a }, false); },
  get bucket() { return mapIcon('bucket', ['.a..a.', '.aaaa.', 'bccccb', 'bccccb', '.bbbb.'], { a: 0x8a8a92, b: 0x6a6a72, c: 0x3f8f9a }); },
  get eraser() { return mapIcon('eraser', ['..aaa', '.aaab', 'cccb.', 'ccb..'], { a: 0xe8a0a8, b: 0xb87078, c: 0xf1e2c8 }); },
  get hand() { return mapIcon('hand', ['.a.a.', '.a.a.a', 'aaaaa', 'aaaaa', '.aaa.'], { a: 0xf0d8b8 }); },
  get music() { return mapIcon('note', ['..aaa', '..a.a', '..a.a', 'aaa.a', 'aaa..'], { a: 0x3a2620 }, false); },
  get speaker() { return mapIcon('snd', ['...a...', '..aa.b.', 'aaaa..b', 'aaaa..b', '..aa.b.', '...a...'], { a: 0x3a2620, b: 0x3f8f9a }, false); },
};
export function stars(ctx, x, y, n, max = 3) {
  for (let i = 0; i < max; i++) ctx.drawImage(i < n ? ICONS.star : ICONS.starOff, x + i * 7, y);
  return max * 7;
}

// ---------- verkstaden (bakgrunden) ----------
// Stengolv, väggar av ek, ett fönster ut mot dalen, takbjälkar och torkande lera. Ritas en gång och cachas.
export function workshopBg() {
  return cached('verkstad', () => {
    const P = new Pix(384, 216);
    for (let y = 18; y < 216; y++) for (let x = 0; x < 384; x++) {
      let c;
      if (y < 150) {
        // väggen: lodräta ekbräder
        const b = (x / 14) | 0, lx = x % 14;
        c = mix(0x6a4430, 0x7a5238, hash(b, 0, 11) * 0.8);
        c = mul(c, 0.92 + 0.08 * Math.sin(y * 0.11 + b * 2.1 + Math.sin(y * 0.03) * 2));
        if (lx === 0) c = 0x3a2620; else if (lx === 1) c = mix(c, 0xa87858, 0.3);
        if (hash(x, y >> 2, b) < 0.012) c = mul(c, 0.75);      // kvistar
      } else {
        // golvet: stenplattor
        const row = ((y - 150) / 11) | 0, off = row & 1 ? 12 : 0, lx = (x + off) % 24, ly = (y - 150) % 11;
        c = mix(0x8a7a6a, 0x9a8a78, hash(((x + off) / 24) | 0, row, 21) * 0.9);
        c = mul(c, 0.94 + hash(x, y, 4) * 0.06);
        if (lx === 0 || ly === 0) c = 0x5a4c40; else if (ly === 1) c = mix(c, 0xc8b8a0, 0.25);
        c = mul(c, 0.72 + 0.28 * ((y - 150) / 66));
      }
      P.px(x, y, c);
    }
    // takbjälke överst
    P.rect(0, 18, 384, 6, 0x3a2620); P.hl(0, 23, 384, 0x5a3a28);
    // lerkrukor som torkar på en list över tavlan
    P.rect(6, 30, 108, 3, 0x4a3022); P.hl(6, 30, 108, 0x8a5e40);
    // fönstret mot dalen (bakom drejskivan)
    const wx = 150, wy = 30, ww = 84, wh = 50;
    for (let y = wy; y < wy + wh; y++) for (let x = wx; x < wx + ww; x++) {
      const k = (y - wy) / wh;
      let c = mix(0xbfe0e8, 0xf4e4c4, k + (bayer(x, y) - 0.5) * 0.15);
      const hill1 = wy + 30 + Math.sin(x * 0.07) * 4, hill2 = wy + 38 + Math.sin(x * 0.05 + 2) * 3;
      if (y > hill1) c = mix(0x7aa860, 0x6a9850, hash(x >> 1, y >> 1, 2) * 0.6);
      if (y > hill2) c = mix(0x5a8848, 0x4a7840, hash(x >> 1, y >> 1, 3) * 0.6);
      P.px(x, y, c);
    }
    // små hus i dalen
    for (const [hx, hy, rc] of [[166, 58, 0xc0463a], [204, 62, 0x3f8f9a], [220, 57, 0xe6b84a]]) { P.rect(hx, hy, 7, 5, 0xf1e2c8); P.rect(hx - 1, hy - 3, 9, 3, rc); P.px(hx + 3, hy + 2, 0x3a2620); }
    P.box(wx - 3, wy - 3, ww + 6, wh + 6, 0x3a2620); P.box(wx - 2, wy - 2, ww + 4, wh + 4, 0xa8673f); P.box(wx - 1, wy - 1, ww + 2, wh + 2, 0x6a4430);
    P.vl(wx + (ww >> 1), wy, wh, 0xa8673f); P.hl(wx, wy + (wh >> 1), ww, 0xa8673f);
    P.rect(wx - 5, wy + wh + 2, ww + 10, 4, 0x8a5e40); P.hl(wx - 5, wy + wh + 2, ww + 10, 0xc89a70);
    // golvlist
    P.rect(0, 147, 384, 3, 0x3a2620);
    return P.flush();
  });
}

// ---------- drejskivan ----------
// Ovansidan som en ellips med roterande ränder (tm = tid, spin = varv per sekund), foten av trä.
export function drawWheel(ctx, cx, cy, rx, tm, spin = 1.2) {
  const ry = Math.max(3, Math.round(rx * 0.22));
  // fot och pedal
  ctx.fillStyle = '#3a2620'; ctx.fillRect(cx - 4, cy + ry, 8, 22); ctx.fillRect(cx - rx + 4, cy + ry + 18, 2 * rx - 8, 5);
  ctx.fillStyle = '#6a4430'; ctx.fillRect(cx - 3, cy + ry, 6, 21); ctx.fillRect(cx - rx + 5, cy + ry + 19, 2 * rx - 10, 3);
  // kanten
  ctx.fillStyle = '#2a1a14'; ctx.fillRect(cx - rx, cy, 2 * rx, ry + 2);
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
    ctx.fillStyle = '#4a4248'; ctx.fillRect(cx - w, cy + y + 2, 2 * w, 1);
  }
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
    for (let x = -w; x < w; x++) {
      const a = Math.atan2(y / ry, x / rx) + tm * spin * Math.PI * 2;
      const stripe = Math.sin(a * 6) > 0.6;
      ctx.fillStyle = stripe ? '#7a7078' : (x < 0 ? '#9a9098' : '#8a8088');
      ctx.fillRect(cx + x, cy + y, 1, 1);
    }
  }
}

// ---------- vedugnen ----------
// Ett tegelvalv med en lucka per plats. state per lucka: null (tom), { prog 0..1, done } – glöden syns genom luckan.
export function kilnBg(w, h, gas = false) {
  return cached(`ugn|${w}x${h}|${gas}`, () => {
    const P = new Pix(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      // valvet: rundat överst
      const dx = (x - w / 2) / (w / 2), top = 14 * (1 - Math.sqrt(Math.max(0, 1 - dx * dx)));
      if (y < top) continue;
      const row = (y / 5) | 0, off = row & 1 ? 5 : 0, lx = (x + off) % 10, ly = y % 5;
      let c = gas ? mix(0x6a7078, 0x7a8088, hash(((x + off) / 10) | 0, row, 5) * 0.9) : mix(0x9a4a32, 0xb05a3a, hash(((x + off) / 10) | 0, row, 5) * 0.9);
      if (lx === 0 || ly === 0) c = gas ? 0x3a3e46 : 0x5a2a1e;
      c = mul(c, 0.86 + 0.14 * (1 - Math.abs(dx)));
      P.px(x, y, c);
    }
    // skorsten
    P.rect((w >> 1) - 5, 0, 10, 6, gas ? 0x4a4e56 : 0x6a3426); P.hl((w >> 1) - 6, 0, 12, 0x2a1a14);
    // sockel
    P.rect(0, h - 6, w, 6, 0x4a3a32); P.hl(0, h - 6, w, 0x7a6a5a);
    return P.flush();
  });
}
// en lucka i ugnen: mörk öppning, eldens glöd (prog), krukans siluett
export function kilnDoor(ctx, x, y, w, h, prog, tm, done) {
  ctx.fillStyle = '#1e120e'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  const heat = done ? 0.25 : prog >= 0 ? 0.6 + 0.4 * Math.sin(tm * 6 + x) * 0.3 : 0;
  for (let yy = 0; yy < h; yy++) {
    const k = yy / h;
    let c = 0x241612;
    if (heat > 0) c = mix(0x3a1a10, done ? 0x8a5a3a : 0xf08a30, heat * (0.4 + 0.6 * k));
    ctx.fillStyle = css(c); ctx.fillRect(x, y + yy, w, 1);
  }
  if (heat > 0 && !done) for (let i = 0; i < 4; i++) {
    const fx = x + 2 + ((i * 7 + ((tm * 9) | 0)) % (w - 4)), fy = y + h - 2 - ((tm * 20 + i * 5) % (h * 0.6));
    ctx.fillStyle = i & 1 ? '#fff0a0' : '#f0a040'; ctx.fillRect(fx | 0, fy | 0, 1, 2);
  }
  // valvbåge över luckan
  ctx.fillStyle = '#3a2620'; ctx.fillRect(x - 2, y - 3, w + 4, 2);
}

// ---------- hyllan ----------
export function shelfBoard(ctx, x, y, w) {
  ctx.fillStyle = '#3a2620'; ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = '#a8673f'; ctx.fillRect(x, y, w, 3);
  ctx.fillStyle = '#c88a5a'; ctx.fillRect(x, y, w, 1);
  ctx.fillStyle = '#3a2620'; ctx.fillRect(x + 3, y + 4, 2, 4); ctx.fillRect(x + w - 5, y + 4, 2, 4);
}

// ---------- pratbubbla ----------
export function bubble(ctx, cx, tipY, iw, ih, hot = false, boxCx = cx) {
  const w = iw + 8, h = ih + 6, x = Math.max(2, Math.min(382 - w, Math.round(boxCx - w / 2))), y = Math.max(19, tipY - h - 3);
  cx = Math.max(x + 3, Math.min(x + w - 4, Math.round(cx)));
  ctx.fillStyle = '#3a2620'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = hot ? '#fff4c8' : '#f9f1e0'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#3a2620'; ctx.fillRect(cx - 2, y + h + 1, 5, 1); ctx.fillRect(cx - 1, y + h + 2, 3, 1); ctx.fillRect(cx, y + h + 3, 1, 1);
  ctx.fillStyle = hot ? '#fff4c8' : '#f9f1e0'; ctx.fillRect(cx - 1, y + h, 3, 1); ctx.fillRect(cx, y + h + 1, 1, 1);
  return [x + 4, y + 3];
}

// ---------- torget ----------
export function marketBg() {
  return cached('torg', () => {
    const P = new Pix(384, 216);
    for (let y = 18; y < 216; y++) for (let x = 0; x < 384; x++) {
      let c;
      if (y < 92) {
        c = mix(0xbfe0ea, 0xf6e6c6, (y - 18) / 74 + (bayer(x, y) - 0.5) * 0.12);
      } else if (y < 132) {
        // husen runt torget
        const hb = (x / 64) | 0, lx = x % 64;
        c = [0xf1e2c8, 0xe8d0b0, 0xd8e4d8, 0xf0d8c8, 0xe8dcc0, 0xdcd0e0][hb % 6];
        if (lx < 2 || lx > 61) c = 0x6a4430;
        if (((lx - 14) % 28 < 10) && (lx - 14) >= 0 && y > 100 && y < 120) c = mix(0x3a5a70, 0x8ab0c8, (y - 100) / 20);
        c = mul(c, 0.95 + hash(x >> 1, y >> 1, 8) * 0.05);
      } else {
        // kullersten
        const r = (y - 132) / 84, cx = (x / (8 + r * 6)) | 0, cy = ((y - 132) / (4 + r * 3)) | 0;
        c = mix(0x9a8a78, 0xb0a08a, hash(cx, cy, 6) * 0.9);
        if (hash(x, y, 2) < 0.08) c = mul(c, 0.84);
        c = mul(c, 0.8 + 0.2 * r);
      }
      P.px(x, y, c);
    }
    // takfötter (sadeltak)
    for (let hb = 0; hb < 6; hb++) {
      const x0 = hb * 64, col = [0xc0463a, 0x3f8f9a, 0xa8673f, 0x5a9a4a, 0xe6b84a, 0x6a4a7a][hb];
      for (let i = 0; i < 32; i++) { P.vl(x0 + i, 92 - i * 0.5, i * 0.5 + 1, col); P.vl(x0 + 63 - i, 92 - i * 0.5, i * 0.5 + 1, mul(col, 0.85)); }
    }
    // fontänen i mitten
    P.ell(192, 138, 30, 7, 0x6a8a9a, 1, 1); P.ell(192, 136, 26, 5, 0x8ac0d8, 1, 1); P.rect(189, 118, 6, 18, 0x9a9aa0); P.ell(192, 117, 7, 3, 0xb0b0b8, 1, 1);
    return P.flush();
  });
}
// torgståndet: ett bord med markis i konceptets färger
export function drawStall(ctx, x, y, w) {
  for (let i = 0; i < w; i++) { ctx.fillStyle = ((i / 8) | 0) & 1 ? '#f1e2c8' : '#3f8f9a'; ctx.fillRect(x + i, y, 1, 9 + ((i % 8) < 4 ? 2 : 0)); }
  ctx.fillStyle = '#3a2620'; ctx.fillRect(x + 2, y + 9, 3, 52); ctx.fillRect(x + w - 5, y + 9, 3, 52);
  ctx.fillStyle = '#3a2620'; ctx.fillRect(x - 2, y + 44, w + 4, 16);
  ctx.fillStyle = '#a8673f'; ctx.fillRect(x - 1, y + 45, w + 2, 14);
  ctx.fillStyle = '#c88a5a'; ctx.fillRect(x - 1, y + 45, w + 2, 2);
  ctx.fillStyle = '#8a5030'; for (let i = 0; i < w; i += 12) ctx.fillRect(x + i, y + 48, 1, 11);
}

// ---------- dalgången (startskärmen) ----------
export function valleyBg() {
  return cached('dal', () => {
    const P = new Pix(384, 216);
    for (let y = 0; y < 216; y++) for (let x = 0; x < 384; x++) {
      let c = mix(0xf6d6a8, 0xa8d4e0, 1 - y / 120 + (bayer(x, y) - 0.5) * 0.1);
      const h1 = 96 + Math.sin(x * 0.02) * 10 + Math.sin(x * 0.05 + 1) * 4;
      const h2 = 120 + Math.sin(x * 0.03 + 2) * 8;
      const h3 = 150 + Math.sin(x * 0.025 + 4) * 6;
      if (y > h1) c = mix(0x8ab070, 0x7aa060, hash(x >> 2, y >> 2, 1) * 0.6);
      if (y > h2) c = mix(0x6a9a58, 0x5a8a48, hash(x >> 2, y >> 2, 2) * 0.6);
      if (y > h3) c = mix(0x5a8040, 0x4a7038, hash(x >> 1, y >> 1, 3) * 0.6);
      P.px(x, y, c);
    }
    // solen
    P.ell(300, 46, 18, 18, 0xfff0c0, 0.8, 4);
    // stigen ner till verkstaden
    for (let y = 150; y < 216; y++) { const w = 4 + (y - 150) * 0.5, cx = 192 + Math.sin(y * 0.05) * 10; P.rect(cx - w, y, w * 2, 1, mix(0xd8b88a, 0xc8a878, hash(0, y, 1))); }
    // verkstaden: stenhus med halmtak, skorsten med rök
    const vx = 70, vy = 112;
    P.rect(vx, vy, 70, 40, 0xc8b8a0);
    for (let y = vy; y < vy + 40; y++) for (let x = vx; x < vx + 70; x++) if (hash(x >> 2, y >> 1, 3) < 0.25) P.px(x, y, 0xa89880);
    for (let i = 0; i < 44; i++) P.hl(vx - 6 + i * 0.45, vy - i * 0.6, 82 - i * 0.9, mix(0xc89a50, 0xa87a38, hash(i, 0, 3)));
    P.rect(vx + 50, vy - 34, 8, 16, 0x8a5a3a);
    P.rect(vx + 10, vy + 16, 14, 24, 0x6a4430); P.rect(vx + 36, vy + 14, 20, 12, 0xffd878); P.box(vx + 36, vy + 14, 20, 12, 0x3a2620);
    // små hus längre bort
    for (const [hx, hy, rc] of [[250, 108, 0xc0463a], [290, 114, 0x3f8f9a], [330, 106, 0xe6b84a], [220, 118, 0x5a9a4a]]) {
      P.rect(hx, hy, 18, 12, 0xf1e2c8); for (let i = 0; i < 10; i++) P.hl(hx - 2 + i, hy - i * 0.7, 22 - i * 2, rc);
      P.rect(hx + 7, hy + 5, 4, 7, 0x6a4430);
    }
    return P.flush();
  });
}
export { mix, mul, css, hash, bayer, Pix };
