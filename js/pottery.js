// Krukans geometri och utseende. En kruka är en profil (radie per lerrad, nerifrån och upp) och en glasyrsträng
// (en ruta per lerrad och kolumn: GLAZES-index i bas 36, '.' = ingen glasyr). Härifrån ritas krukan pixel för pixel
// med ljus från vänster, obränd (matt, ljus) eller bränd (blank, med glans). Samma bild används på drejskivan,
// vid glaseringen, i ugnen, på hyllan, på torget, i galleriet och i krukboken.
import { mix, mul, hash, css } from './core/floor-pix.js';
import { GLAZES, CLAY_COL, CLAY_FIRED, FORM } from './data.js';
import { grid, gset, outlined, gCanvas, cached } from './art.js';

export const HW = 20;          // halva största bredden i pixlar
export const RH = 3;           // pixlar per lerrad
export const COLS = 10;        // glasyrrutor per rad (4 px breda)
export const CW = (2 * HW) / COLS;

// radien (i pixlar) på höjden y (pixlar nerifrån), mjukt mellan raderna
export function radiusAt(prof, y) {
  const f = y / RH - 0.5, i = Math.max(0, Math.min(prof.length - 1, Math.floor(f))), j = Math.min(prof.length - 1, i + 1);
  const k = Math.max(0, Math.min(1, f - i));
  return (prof[i] + (prof[j] - prof[i]) * k) * HW;
}
// vilka rutor som ligger på krukan (mitten av rutan innanför profilen)
export function cellsValid(prof, rows) {
  const out = [];
  for (let r = 0; r < rows; r++) {
    const rad = prof[r] * HW;
    for (let c = 0; c < COLS; c++) { const cx = -HW + (c + 0.5) * CW; out.push(Math.abs(cx) <= rad - 0.5); }
  }
  return out;
}
export const cellIx = (r, c) => r * COLS + c;
export const glazeAt = (str, i) => { const ch = str[i]; return ch && ch !== '.' ? parseInt(ch, 36) : -1; };

// s2 (rapporten 18 dec): mönster som Stämpeln målar i en glasyr över hela krukan. Var och en täcker högst var fjärde
// ruta, så att grundfärgen förblir krukans huvudglasyr.
export const PATTERNS = {
  prickar: (r, c) => r % 3 === 1 && (c + ((r / 3) | 0)) % 3 === 1,
  vagor: (r, c) => (r + [0, 1, 1, 0][c % 4]) % 4 === 0,
  rutor: (r, c) => ((r >> 1) & 1) === 0 && ((c >> 1) & 1) === 0,
  blad: (r, c) => { const a = r % 4, b = c % 4; return (a === 1 && b === 1) || (a === 2 && (b === 0 || b === 2)); },
};
export const PATTERN_IDS = Object.keys(PATTERNS);
export const PATTERN_NAME = { prickar: 'Prickar', vagor: 'Vågor', rutor: 'Rutor', blad: 'Blad' };
// vilket mönster krukan har: minst 80 % av mönstrets rutor i samma glasyr och högst 20 % av övriga rutor i den
export function patternOf(prof, rows, str) {
  const valid = cellsValid(prof, rows);
  for (const id of PATTERN_IDS) {
    const P = PATTERNS[id], hit = {};
    let on = 0;
    valid.forEach((v, i) => { if (v && P((i / COLS) | 0, i % COLS)) { on++; const g = glazeAt(str, i); if (g >= 0) hit[g] = (hit[g] || 0) + 1; } });
    const best = Object.entries(hit).sort((a, b) => b[1] - a[1])[0];
    if (!best || on < 4 || best[1] < on * 0.8) continue;
    const gx = +best[0];
    let off = 0, same = 0;
    valid.forEach((v, i) => { if (v && !P((i / COLS) | 0, i % COLS)) { off++; if (glazeAt(str, i) === gx) same++; } });
    if (same <= off * 0.2) return { id, g: GLAZES[gx].id };
  }
  return null;
}
// huvudglasyr (vanligast), accent (näst vanligast, minst en rads bredd) och täckning 0..1
export function potStats(prof, rows, str) {
  const valid = cellsValid(prof, rows), count = {};
  let n = 0, covered = 0;
  valid.forEach((v, i) => { if (!v) return; n++; const g = glazeAt(str, i); if (g >= 0) { covered++; count[g] = (count[g] || 0) + 1; } });
  const ranked = Object.entries(count).sort((a, b) => b[1] - a[1]);
  const main = ranked[0] ? GLAZES[+ranked[0][0]].id : null;
  const rowCells = Math.max(3, Math.round(n / rows * 0.8));
  const accent = ranked[1] && ranked[1][1] >= rowCells ? GLAZES[+ranked[1][0]].id : null;
  const mainShare = ranked[0] ? ranked[0][1] / Math.max(1, n) : 0;
  // s2: ett mönster i en annan färg än huvudglasyren räknas som mönster, inte som rand
  const pat = patternOf(prof, rows, str), pattern = pat && pat.g !== main ? pat.id : null;
  return { main, accent: pattern ? null : accent, pattern, covered: n ? covered / n : 0, mainShare, n };
}
// glaseringens kvalitet: täckt kruka, och en tydlig huvudfärg
export function glazeQuality(st) {
  return Math.max(0, Math.min(1, st.covered * 0.75 + Math.min(1, st.mainShare / 0.55) * 0.25));
}
// drejningens kvalitet: hur nära målprofilen (medelfel per rad)
export function throwQuality(prof, target) {
  let e = 0;
  for (let i = 0; i < target.length; i++) e += Math.abs((prof[i] ?? 0) - target[i]);
  e /= target.length;
  return Math.max(0, Math.min(1, 1 - e / 0.2));
}

// ---------- färgerna: en ramp per glasyr (Drömgården: ljus, bas, skugga, mörk) ----------
const RAMPS = new Map();
function rampOf(gi, fired) {
  const key = gi + '|' + fired;
  let r = RAMPS.get(key);
  if (r) return r;
  if (gi < 0) r = fired ? [0xd8966a, 0xb8704a, 0x8e5236, 0x643826] : [0xc8885a, 0xa8673f, 0x84502e, 0x5e3420];
  else {
    const G = GLAZES[gi];
    let c = G.c;
    if (!fired) { c = mix(mix(c, 0xf4ecdc, 0.2), CLAY_COL, 0.06); r = [mix(c, 0xfff4dc, 0.24), c, mix(mul(c, 0.84), 0x3a1c2a, 0.08), mix(mul(c, 0.66), 0x2a1c1e, 0.14)]; }
    else {
      if (G.fx === 'soft') c = mix(c, CLAY_FIRED, 0.14);
      r = [mix(c, 0xfff4dc, 0.3), c, mix(mul(c, 0.76), 0x3a1c2a, 0.1), mix(mul(c, 0.54), 0x2a1c1e, 0.2)];
    }
  }
  RAMPS.set(key, r);
  return r;
}

// ---------- krukan i 3D ----------
// Krukan ses lite uppifrån: varje vågrät cirkel blir en ellips (TILT = höjd/bredd). Botten och kanten blir rundade,
// glasyrränderna böjer sig runt krukan och öppningen visar insidan. Ljuset kommer uppifrån vänster, och ljuset
// delas i fyra platta band (ingen gradient). k = bildpunkter per enhet: krukan ritas i den storlek den visas i, så
// att en bildpunkt alltid är en spelpixel (k = 2 på drejskivan, 3 vid glaseringen, 0,5 på hyllan).
const TILT = 0.2;
const LIGHT = (() => { const v = [-0.55, 0.5, 0.67], l = Math.hypot(...v); return v.map((a) => a / l); })();
const HALF = (() => { const v = [LIGHT[0], LIGHT[1], LIGHT[2] + 1], l = Math.hypot(...v); return v.map((a) => a / l); })();

// handtag och pipar sticker ut till vänster/höger (s8: muggen och kannan har handtag till höger, kannan en pip till vänster)
const EXTRA = { tekanna: [7, 8], urna: [4, 4], mugg: [0, 6], kanna: [3, 6] };
function geo(form, prof) {
  const f = FORM[form], rows = f.rows, H = rows * RH;
  const closed = form === 'tekanna' || form === 'lykta';
  const rb = radiusAt(prof, 0.5), rt = radiusAt(prof, H - 0.5);
  const d = TILT * rb, e = TILT * rt;
  const [extraL, extraR] = EXTRA[form] || [0, 0];   // plats för handtag och pip utanför krukan
  const pad = closed ? 4 : 0;
  const HT = Math.ceil(H + d + e) + pad + 1;
  return { f, rows, H, closed, rt, d, e, extraL, extraR, W: 2 * HW + extraL + extraR, HT, ox: HW + extraL };
}
// närmaste giltiga ruta för varje (rad, kolumn): kantpixlar utanför en giltig ruta tar glasyren från rutan innanför,
// så att en helt täckt kruka också ser helt täckt ut
const NEAR = new Map();
function nearMap(prof, rows) {
  const key = rows + '|' + prof.join(',');
  if (NEAR.has(key)) return NEAR.get(key);
  const valid = cellsValid(prof, rows), out = new Array(rows * COLS).fill(-1);
  const mid = (COLS - 1) / 2;
  for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) {
    let best = -1, bd = 1e9;
    for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < COLS; cc++) {
      const k = cellIx(rr, cc); if (!valid[k]) continue;
      const dd = Math.abs(rr - r) * 10 + Math.abs(cc - c) + (Math.abs(cc - mid) > Math.abs(c - mid) ? 0.5 : 0);
      if (dd < bd) { bd = dd; best = k; }
    }
    out[cellIx(r, c)] = best;
  }
  if (NEAR.size > 200) NEAR.clear();
  NEAR.set(key, out);
  return out;
}
// punkt i bilden (cx från mitten, Y nerifrån, i enheter) → punkt på krukan: {kind: 'body'|'lip'|'in'|'lid', h, nx, nz, z}
function surfAt(prof, g, cx, Y) {
  const { H, d, rt } = g;
  let h = Y - d, r = 0, nz = 0, ok = true;
  for (let i = 0; i < 5; i++) {
    r = radiusAt(prof, Math.max(0, Math.min(H, h)));
    if (Math.abs(cx) > r) { ok = false; break; }
    nz = Math.sqrt(1 - (cx / r) ** 2);
    h = Y - d + TILT * r * nz;
  }
  if (ok && h >= 0 && h <= H && Math.abs(cx) <= r) return { kind: 'body', h, r, nx: cx / r, nz };
  if (h < 0 && ok) return null;
  const z = (H + d - Y) / TILT;
  const q = cx * cx + z * z;
  if (q > rt * rt) return null;
  if (g.closed) return { kind: 'lid', h: H - 0.5, r: rt, nx: cx / rt, nz: Math.sqrt(Math.max(0, 1 - q / (rt * rt))), z, q };
  const lipW = Math.max(2.1, rt * 0.13);
  if (q > (rt - lipW) ** 2) return { kind: 'lip', h: H - 0.5, r: rt, nx: cx / rt, z, outer: q > (rt - Math.max(1.05, rt * 0.065)) ** 2 };
  return { kind: 'in', h: H - 0.5, r: rt, nx: cx / (rt - lipW), z: z / (rt - lipW) };
}
// rutan som en punkt i krukbilden träffar (gx, gy i enheter från bildens övre vänstra hörn, utan kontur), eller -1
export function potCellAt(form, prof, gx, gy) {
  const g = geo(form, prof), xu = gx - g.ox, Y = g.HT - gy;
  if (xu < -HW || xu >= HW) return -1;
  const s = surfAt(prof, g, xu, Y);
  if (!s) return -1;
  const row = Math.max(0, Math.min(g.rows - 1, Math.floor(s.h / RH))), col = Math.max(0, Math.min(COLS - 1, Math.floor((xu + HW) / CW)));
  return nearMap(prof, g.rows)[cellIx(row, col)];
}
// krukbildens mått i storlek k (med konturen) och var dess övre kant hamnar när bottenplanets mitt står på baseY
export function potSize(form, prof, k = 1) {
  const g = geo(form, prof);
  return { w: Math.ceil(g.W * k) + 2, h: Math.ceil(g.HT * k) + 2, top: (baseY) => Math.round(baseY - (g.HT - g.d) * k) - 1, left: (cx) => Math.round(cx - (g.ox * k)) - 1 };
}
export function potSink(form, prof) { return Math.round(geo(form, prof).d); }

const dot = (n, v) => n[0] * v[0] + n[1] * v[1] + n[2] * v[2];
// band ur ljuset: 0 ljus, 1 bas, 2 skugga, 3 mörk
const bandOf = (dif) => (dif >= 0.86 ? 0 : dif >= 0.45 ? 1 : dif >= 0.18 ? 2 : 3);
// handtag, pip och knoppar som kapslar (x från mitten, Y nerifrån, radie) i enheter
function decos(form, prof, g) {
  const { H, d } = g, out = [];
  const cap = (x0, y0, x1, y1, r0, r1 = r0) => out.push([x0, y0 + d, x1, y1 + d, r0, r1]);
  if (form === 'tekanna') {
    const hb = H * 0.42, rm = radiusAt(prof, hb);
    cap(rm - 1.5, hb, rm + 4, hb + H * 0.18, 2.2, 1.7); cap(rm + 4, hb + H * 0.18, rm + 7.2, hb + H * 0.36, 1.7, 1.1);
    const h1 = H * 0.72, h2 = H * 0.3, r1 = radiusAt(prof, h1), r2 = radiusAt(prof, h2);
    let px = -r1 + 1, py = h1;
    for (let a = 1; a <= 10; a++) { const t = a / 10, x = -(r1 + (r2 - r1) * t) - Math.sin(t * Math.PI) * 6 + 1, y = h1 + (h2 - h1) * t; cap(px, py, x, y, 1.2); px = x; py = y; }
    cap(0, H + g.e + 1.2, 0, H + g.e + 2.2, 1.8);
  } else if (form === 'lykta') {
    cap(-2.2, H + g.e + 1, 2.2, H + g.e + 1, 1); cap(0, H + g.e + 1, 0, H + g.e + 3, 1);
  } else if (form === 'mugg' || form === 'kanna') {
    // s8: ett C-format handtag till höger; kannan har också en pip i kanten till vänster
    const top = H * (form === 'mugg' ? 0.82 : 0.7), bot = H * (form === 'mugg' ? 0.22 : 0.3), out = form === 'mugg' ? 3.6 : 4.2;
    const rT = radiusAt(prof, top), rB = radiusAt(prof, bot), rr = Math.max(rT, rB) + out;
    cap(rT - 0.6, top, rr, top - 0.8, 1.1); cap(rr, top - 0.8, rr, bot + 0.8, 1.1); cap(rr, bot + 0.8, rB - 0.6, bot, 1.1);
    if (form === 'kanna') { const rt = radiusAt(prof, H - 0.5); cap(-rt + 0.4, H - 1.2, -rt - 2.2, H + 0.6, 1.2, 0.8); }
  } else if (form === 'urna') {
    for (const s of [-1, 1]) {
      const hy = H * 0.78, r = radiusAt(prof, hy);
      cap(s * (r - 0.5), hy + 2, s * (r + 2.6), hy + 1, 1.1); cap(s * (r + 2.6), hy + 1, s * (r + 2.6), hy - 3, 1.1); cap(s * (r + 2.6), hy - 3, s * (r - 0.5), hy - 4, 1.1);
    }
  }
  return out;
}
function decoAt(D, x, Y) {
  for (const [x0, y0, x1, y1, r0, r1] of D) {
    const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1e-6;
    const t = Math.max(0, Math.min(1, ((x - x0) * vx + (Y - y0) * vy) / L2));
    const ex = x - (x0 + vx * t), ey = Y - (y0 + vy * t), r = r0 + (r1 - r0) * t, dd = Math.hypot(ex, ey);
    if (dd <= r) return { ox: ex / r, oy: ey / r };
  }
  return null;
}
// en kruka som pixelrutnät i storlek k (utan kontur)
function potGrid(form, prof, str, fired, k = 1) {
  const g = geo(form, prof), { rows, H, ox } = g;
  const GW = Math.ceil(g.W * k), GH = Math.ceil(g.HT * k);
  const G = grid(GW, GH);
  const near = str ? nearMap(prof, rows) : null;
  const mainIx = (() => { const st = str ? potStats(prof, rows, str) : null; return st?.main ? GLAZES.findIndex((q) => q.id === st.main) : -1; })();
  const glazeOf = (h, x) => {
    if (!str) return -1;
    const row = Math.max(0, Math.min(rows - 1, Math.floor(h / RH))), col = Math.max(0, Math.min(COLS - 1, Math.floor((x + HW) / CW)));
    return glazeAt(str, near[cellIx(row, col)]);
  };
  const D = decos(form, prof, g), step = 1 / k;
  for (let py = 0; py < GH; py++) {
    const Y = g.HT - (py + 0.5) / k;
    for (let px = 0; px < GW; px++) {
      const x = (px + 0.5) / k - ox;
      const s = x >= -HW && x < HW ? surfAt(prof, g, x, Y) : null;
      if (!s) {
        const dc = D.length ? decoAt(D, x, Y) : null;
        if (dc) { const R = rampOf(mainIx, fired), L = -(dc.ox * 0.62 - dc.oy * 0.78); gset(G, px, py, R[L > 0.45 ? 0 : L < -0.3 ? 2 : 1]); }
        continue;
      }
      const gi = glazeOf(s.h, x), R = rampOf(gi, fired);
      let c;
      if (s.kind === 'body') {
        const slope = (radiusAt(prof, Math.min(H, s.h + 1)) - radiusAt(prof, Math.max(0, s.h - 1))) / 2;
        const n = [s.nx, -slope, s.nz], l = Math.hypot(...n); n[0] /= l; n[1] /= l; n[2] /= l;
        let b = bandOf(Math.max(0, dot(n, LIGHT)));
        if (s.h < 1.1 && b < 3) b++;                                                    // mörkare mot bordet
        if (!fired && gi < 0 && b < 2 && Math.abs(((s.h + RH / 2) % RH) - RH / 2) < 0.5 * step && s.h > 2) b++;   // drejspår, ett per lerrad
        if (!g.closed && s.h > H - Math.max(0.9, step)) b = Math.min(b, s.nx > 0.55 ? 1 : 0);   // kantens framsida
        c = R[b];
        const row = Math.floor(s.h / RH);
        if (form === 'lykta' && row >= 2 && row <= rows - 4 && (row % 2 === 0) && ((Math.floor((x + HW) / CW) + (row >> 1)) % 3 === 1) && (Math.floor(s.h) % RH === 1) && s.nz > 0.45) c = fired ? 0xffd870 : 0x3a2620;
        if (fired && gi >= 0) {
          const sp = dot(n, HALF), G0 = GLAZES[gi];
          // glansen: en smal ljus reflex på 1–2 bildpunkter och en prick ovanför
          const rx = Math.abs(x + 0.32 * s.r), hw = 0.42 / k + 0.2;
          if (sp > 0.9 && rx < hw && ((s.h > H * 0.4 && s.h < H * 0.64) || Math.abs(s.h - H * 0.71) < 0.5 / k + 0.2)) c = mix(R[0], 0xffffff, 0.7);
          if (G0.fx === 'crackle' && (Math.abs(Math.sin(x * 1.3 + s.h * 0.4) + Math.sin(s.h * 0.9 - x * 0.5)) < 0.06)) c = R[3];
          if (G0.fx === 'gold' && b <= 1 && hash(Math.floor(x * 2), Math.floor(s.h * 2), 91) < 0.035) c = 0xfff4b0;
        }
      } else if (s.kind === 'lip') {
        c = s.outer ? R[s.nx > 0.5 ? 1 : 0] : R[s.nx > 0.3 ? 2 : 1];
      } else if (s.kind === 'in') {
        // insidan: den bakre högra innerväggen får ljus från vänster, resten ligger i skugga
        c = s.z < 0.15 && s.nx > -0.1 ? R[2] : R[3];
      } else if (s.kind === 'lid') {
        const b = s.q > (g.rt - Math.max(1, step)) ** 2 ? 2 : s.nx < -0.25 && s.z < 0.3 ? 0 : s.nx > 0.45 ? 2 : 1;
        c = R[b];
      }
      gset(G, px, py, c);
    }
  }
  return G;
}
// krukan som bild med kontur (cachas per kruka, läge och storlek)
export function potSprite(pot, fired = !!pot.fired, k = 1) {
  const key = `pot2|${pot.form}|${pot.prof.join(',')}|${pot.glaze}|${fired ? 1 : 0}|${k}`;
  return cached(key, () => gCanvas(outlined(potGrid(pot.form, pot.prof, pot.glaze, fired, k))));
}
// utan cache (drejskivan och glaseringen ändras medan man arbetar)
export function potCanvasLive(form, prof, str, fired = false, k = 1) {
  return gCanvas(outlined(potGrid(form, prof, str, fired, k)));
}
// ikon av en form i en glasyr (startskärmen, belöningar): målprofilen, hela krukan i glasyren
function fullStr(f, glazeId, accent) {
  const gi = glazeId ? GLAZES.findIndex((g) => g.id === glazeId) : -1, ai = accent ? GLAZES.findIndex((g) => g.id === accent) : -1;
  let str = '';
  for (let r = 0; r < f.rows; r++) for (let c = 0; c < COLS; c++) str += ai >= 0 && (r === f.rows - 2 || r === 1) ? ai.toString(36) : gi >= 0 ? gi.toString(36) : '.';
  return str;
}
export function formIcon(form, glazeId, fired = true, accent = null, k = 1) {
  return cached(`fi2|${form}|${glazeId}|${fired}|${accent}|${k}`, () => {
    const f = FORM[form];
    return gCanvas(outlined(potGrid(form, targetProf(f), fullStr(f, glazeId, accent), fired, k)));
  });
}
// kvar för äldre anrop: krukan i halva storleken (ritas om, inte förminskas)
export function half(img) { return img; }
export function targetProf(f) {
  const out = [];
  for (let i = 0; i < f.rows; i++) {
    const t = f.rows === 1 ? 0 : i / (f.rows - 1), P = f.prof;
    let j = 0; while (j < P.length - 2 && t > P[j + 1][0]) j++;
    const [t0, r0] = P[j], [t1, r1] = P[j + 1];
    out.push(r0 + (r1 - r0) * Math.max(0, Math.min(1, (t - t0) / (t1 - t0 || 1))));
  }
  return out;
}
// liten kruka (beställningslappar, pratbubblor, krukboken): samma ritning i storlek 0,36, med glasyr och accentrand
export function miniPot(form, glazeId, accent = null, fired = true) {
  return cached(`mini2|${form}|${glazeId}|${accent}|${fired}`, () => {
    const f = FORM[form];
    return gCanvas(outlined(potGrid(form, targetProf(f), fullStr(f, glazeId, accent), fired, 0.36)));
  });
}
export const glazeCss =(id) => css(GLAZES.find((g) => g.id === id)?.c ?? 0x888888);
