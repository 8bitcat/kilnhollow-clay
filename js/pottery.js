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
  return { main, accent, covered: n ? covered / n : 0, mainShare, n };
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

// ---------- färgen på en pixel ----------
function glazeCol(g, fired, x, y, nx) {
  const G = GLAZES[g];
  let c = G.c;
  if (!fired) return mix(mix(c, 0xf4ecdc, 0.2), CLAY_COL, 0.06);   // obränd glasyr: matt pulver
  if (G.fx === 'soft') c = mix(c, CLAY_FIRED, 0.12 + 0.1 * hash(x >> 1, y >> 1, 5));
  if (G.fx === 'crackle') { const h = hash(x, y >> 1, 77), v = hash(x >> 2, y, 78); if (h < 0.09 || v < 0.05) c = 0x3a3430; }
  if (G.fx === 'gold') { if (hash(x, y, 91) < 0.07) c = 0xfff4b0; else if (nx < -0.2) c = mix(c, 0xfff0a0, 0.3); }
  return c;
}

// ---------- krukan i 3D ----------
// Krukan ses lite uppifrån: varje vågrät cirkel blir en ellips (TILT = höjd/bredd). Botten och kanten blir rundade,
// glasyrränderna böjer sig runt krukan och öppningen visar insidan. Ljuset kommer uppifrån vänster.
const TILT = 0.2;
const LIGHT = (() => { const v = [-0.55, 0.5, 0.67], l = Math.hypot(...v); return v.map((a) => a / l); })();
const HALF = (() => { const v = [LIGHT[0], LIGHT[1], LIGHT[2] + 1], l = Math.hypot(...v); return v.map((a) => a / l); })();
const SHADOW = 0x2a1830, WARM = 0xfff1d8;

function geo(form, prof) {
  const f = FORM[form], rows = f.rows, H = rows * RH;
  const closed = form === 'tekanna' || form === 'lykta';
  const rb = radiusAt(prof, 0.5), rt = radiusAt(prof, H - 0.5);
  const d = TILT * rb, e = TILT * rt;
  const extraL = form === 'tekanna' ? 7 : form === 'urna' ? 4 : 0, extraR = form === 'tekanna' ? 8 : form === 'urna' ? 4 : 0;
  const pad = closed ? 4 : 0;
  const HT = Math.ceil(H + d + e) + pad + 1;
  return { f, rows, H, closed, rt, d, e, extraL, extraR, W: 2 * HW + extraL + extraR, HT, ox: HW + extraL, oy: Math.round(HT - H - d) };
}
// närmaste giltiga ruta för varje (rad, kolumn): kantpixlar utanför en giltig ruta tar glasyren från rutan innanför,
// så att en helt täckt kruka också ser helt täckt ut
function nearMap(prof, rows) {
  const valid = cellsValid(prof, rows), out = new Array(rows * COLS).fill(-1);
  const mid = (COLS - 1) / 2;
  for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) {
    let best = -1, bd = 1e9;
    for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < COLS; cc++) {
      const k = cellIx(rr, cc); if (!valid[k]) continue;
      // samma rad först, sedan inåt mot mitten
      const dd = Math.abs(rr - r) * 10 + Math.abs(cc - c) + (Math.abs(cc - mid) > Math.abs(c - mid) ? 0.5 : 0);
      if (dd < bd) { bd = dd; best = k; }
    }
    out[cellIx(r, c)] = best;
  }
  return out;
}
// skärmpixel (x från mitten, Y nerifrån) → punkt på krukan: {kind: 'body'|'lip'|'in'|'lid', h, nx, nz, z}
function surfAt(prof, g, x, Y) {
  const cx = x + 0.5, { H, d, rt } = g;
  let h = Y - d, r = 0, nz = 0, ok = true;
  for (let i = 0; i < 5; i++) {
    r = radiusAt(prof, Math.max(0, Math.min(H, h)));
    if (Math.abs(cx) > r) { ok = false; break; }
    nz = Math.sqrt(1 - (cx / r) ** 2);
    h = Y - d + TILT * r * nz;
  }
  if (ok && h >= 0 && h <= H && Math.abs(cx) <= r) return { kind: 'body', h, r, nx: cx / r, nz };
  if (h < 0 && ok) return null;
  // ovansidan: kanten och öppningen (eller locket)
  const z = (H + d - Y) / TILT;
  const q = cx * cx + z * z;
  if (q > rt * rt) return null;
  if (g.closed) return { kind: 'lid', h: H - 0.5, r: rt, nx: cx / rt, nz: Math.sqrt(Math.max(0, 1 - q / (rt * rt))), z };
  const lipW = Math.max(2.1, rt * 0.13);
  if (q > (rt - lipW) ** 2) return { kind: 'lip', h: H - 0.5, r: rt, nx: cx / rt, z };
  return { kind: 'in', h: H - 0.5, r: rt, nx: cx / (rt - lipW), z: z / (rt - lipW) };
}
// rutan som en spelpixel i krukbilden (utan kontur) träffar, eller -1
export function potCellAt(form, prof, gx, gy) {
  const g = geo(form, prof), x = Math.floor(gx) - g.ox, Y = g.HT - 1 - Math.floor(gy) + 0.5;
  if (x < -HW || x >= HW) return -1;
  const s = surfAt(prof, g, x, Y);
  if (!s) return -1;
  const row = Math.max(0, Math.min(g.rows - 1, Math.floor(s.h / RH))), col = Math.max(0, Math.min(COLS - 1, Math.floor((x + HW) / CW)));
  return nearMap(prof, g.rows)[cellIx(row, col)];
}
// hur många pixlar krukans kant-botten ligger ovanför bildens underkant (för att ställa den på bordet/skivan)
export function potSink(form, prof) { return Math.round(geo(form, prof).d); }

const dot = (n, v) => n[0] * v[0] + n[1] * v[1] + n[2] * v[2];
// en kruka som pixelrutnät (utan kontur)
function potGrid(form, prof, str, fired) {
  const g = geo(form, prof), { rows, H, ox, oy } = g;
  const G = grid(g.W, g.HT);
  const near = str ? nearMap(prof, rows) : null;
  const mainIx = (() => { const st = str ? potStats(prof, rows, str) : null; return st?.main ? GLAZES.findIndex((q) => q.id === st.main) : -1; })();
  const colorOf = (gi, x, y, nx) => (gi >= 0 ? glazeCol(gi, fired, x, y, nx) : fired ? CLAY_FIRED : CLAY_COL);
  const glazeOf = (h, x) => {
    if (!str) return -1;
    const row = Math.max(0, Math.min(rows - 1, Math.floor(h / RH))), col = Math.max(0, Math.min(COLS - 1, Math.floor((x + HW) / CW)));
    return glazeAt(str, near[cellIx(row, col)]);
  };
  // ljus + färgton: skuggor drar mot kallt lila, högdagrar mot varmt
  const shade = (c, n, gi, x, py, wet) => {
    const dif = Math.max(0, dot(n, LIGHT));
    let l = 0.3 + 0.86 * dif;
    if (n[0] > 0.72) l += 0.12 * (n[0] - 0.72) / 0.28;               // reflex från ugnen till höger
    let out = mul(c, Math.min(1.12, l));
    out = mix(out, SHADOW, (1 - dif) * 0.22);
    if (l > 0.98) out = mix(out, WARM, (l - 0.98) * 0.9);
    const sp = Math.max(0, dot(n, HALF));
    if (fired && gi >= 0) out = mix(out, 0xffffff, Math.min(0.75, sp ** 70 * 0.95) + sp ** 8 * 0.1);   // blank glasyr: liten skarp glans
    else if (wet) out = mix(out, 0xffe8d0, sp ** 14 * 0.32);                                 // våt lera glänser lite
    if (!fired && gi >= 0) out = mul(out, 0.975 + hash(x, py, 11) * 0.045);                  // obränd glasyr: pulverkorn
    else if (gi < 0) out = mul(out, 0.98 + hash(x, py, 3) * 0.035);
    return out;
  };
  for (let py = 0; py < g.HT; py++) {
    const Y = g.HT - 1 - py + 0.5;
    for (let x = -HW; x < HW; x++) {
      const s = surfAt(prof, g, x, Y);
      if (!s) continue;
      const gi = glazeOf(s.h, x);
      let c = colorOf(gi, x, py, s.nx);
      if (s.kind === 'body') {
        const slope = (radiusAt(prof, Math.min(H, s.h + 1)) - radiusAt(prof, Math.max(0, s.h - 1))) / 2;
        const n = [s.nx, -slope, s.nz], l = Math.hypot(...n); n[0] /= l; n[1] /= l; n[2] /= l;
        c = shade(c, n, gi, x, py, !fired && gi < 0);
        if (!fired && gi < 0 && Math.abs(Math.sin(s.h * 1.9)) > 0.93) c = mul(c, 0.88);               // drejspår
        if (s.h < 2.2) c = mul(c, 0.78 + 0.1 * s.h);                                                       // mörkare mot bordet
        if (!g.closed && s.h > H - 1.1) c = mix(mul(c, 1.08), WARM, 0.2);                                   // kantens framsida
        const row = Math.floor(s.h / RH);
        if (form === 'lykta' && row >= 2 && row <= rows - 4 && (row % 2 === 0) && ((Math.floor((x + HW) / CW) + (row >> 1)) % 3 === 1) && (Math.floor(s.h) % RH === 1) && s.nz > 0.45) c = fired ? 0xffd870 : 0x3a2620;
      } else if (s.kind === 'lip') {
        // kanten: ljus överkant, ljusast bak till vänster
        // ytterdelen av kanten ljus, innerdelen (där den viker in) lite mörkare
        const dist = Math.hypot(x + 0.5, s.z), outer = dist > g.rt - Math.max(1.05, g.rt * 0.065);
        c = mul(c, (outer ? 1.06 : 0.9) + 0.1 * Math.max(0, -s.nx) + (s.z < 0 ? 0.03 : 0));
        if (outer) c = mix(c, WARM, 0.2);
        if (fired && gi >= 0 && s.nx < -0.3 && s.z < 0) c = mix(c, 0xffffff, 0.35);
      } else if (s.kind === 'in') {
        // insidan: bakre innerväggen får ljus (från vänster träffar den högra innerväggen), framkanten skuggar
        const back = Math.max(0, -s.z), front = Math.max(0, s.z);
        c = mul(c, 0.5 + 0.3 * Math.max(0, s.nx) + 0.22 * back - 0.16 * front);
        c = mix(c, SHADOW, 0.14 + 0.18 * front + 0.12 * Math.max(0, -s.nx));
      } else if (s.kind === 'lid') {
        const n = [s.nx * 0.6, 0.8, s.nz * 0.4], l = Math.hypot(...n); n[0] /= l; n[1] /= l; n[2] /= l;
        c = shade(c, n, gi, x, py, !fired && gi < 0);
      }
      gset(G, ox + x, py, c);
    }
  }
  const top = oy;
  const at = (x, y, c) => gset(G, ox + x, y + top, c);
  const mc = (nx = 0, x = 0, y = 0) => colorOf(mainIx, x, y, nx);
  if (form === 'tekanna') {
    const rm = radiusAt(prof, H * 0.55) | 0;
    // pip till höger
    for (let i = 0; i < 8; i++) { const yy = Math.round(H * 0.55 - i * 0.9); at(rm + i - 1, yy, mul(mc(0.5, i, yy), 0.9)); at(rm + i - 1, yy + 1, mul(mc(0.5, i, yy), 0.75)); }
    // handtag till vänster
    const lx = -(radiusAt(prof, H * 0.5) | 0);
    for (let a = 0; a <= 12; a++) { const t = (a / 12) * Math.PI; at(lx - Math.round(Math.sin(t) * 6), Math.round(H * 0.3 + (1 - Math.cos(t)) * H * 0.18), mul(mc(-0.6), 0.85)); }
    // lockets knopp
    for (let x = -2; x <= 2; x++) at(x, -2, mc(x / 3)); for (let x = -1; x <= 1; x++) at(x, -3, mc(x / 2));
    for (let x = -Math.round(radiusAt(prof, H - 1)); x <= Math.round(radiusAt(prof, H - 1)); x++) at(x, -1, mul(mc(x / 6), 0.9));
  } else if (form === 'lykta') {
    for (let x = -1; x <= 1; x++) { at(x, -1, mc()); at(x, -2, mc()); } at(0, -3, mc()); at(0, -4, mul(mc(), 0.8));
  } else if (form === 'urna') {
    const ry = Math.round(H * 0.2), rr = radiusAt(prof, H * 0.78) | 0;
    for (let i = 0; i < 5; i++) { at(-rr - 1 - (i < 4 ? 1 : 0), ry + i, mul(mc(-0.7), 0.9)); at(rr + (i < 4 ? 1 : 0), ry + i, mul(mc(0.7), 0.7)); }
    at(-rr - 3, ry + 1, mul(mc(-0.7), 0.9)); at(-rr - 3, ry + 2, mul(mc(-0.7), 0.9)); at(rr + 2, ry + 1, mul(mc(0.7), 0.7)); at(rr + 2, ry + 2, mul(mc(0.7), 0.7));
  }
  return G;
}
// krukan som bild med kontur (cachas per kruka och läge)
export function potSprite(pot, fired = !!pot.fired) {
  const key = `pot|${pot.form}|${pot.prof.join(',')}|${pot.glaze}|${fired ? 1 : 0}`;
  return cached(key, () => gCanvas(outlined(potGrid(pot.form, pot.prof, pot.glaze, fired))));
}
// utan cache (drejskivan och glaseringen ändras varje bildruta)
export function potCanvasLive(form, prof, str, fired = false) {
  return gCanvas(outlined(potGrid(form, prof, str, fired)));
}
// liten ikon av en form i en glasyr (beställningslappar, krukboken): målprofilen, hela krukan i glasyren
export function formIcon(form, glazeId, fired = true, accent = null) {
  return cached(`fi|${form}|${glazeId}|${fired}|${accent}`, () => {
    const f = FORM[form];
    const prof = targetProf(f);
    const gi = glazeId ? GLAZES.findIndex((g) => g.id === glazeId) : -1, ai = accent ? GLAZES.findIndex((g) => g.id === accent) : -1;
    let str = '';
    for (let r = 0; r < f.rows; r++) for (let c = 0; c < COLS; c++) str += ai >= 0 && (r === f.rows - 2 || r === 1) ? ai.toString(36) : gi >= 0 ? gi.toString(36) : '.';
    return gCanvas(outlined(potGrid(form, prof, str, fired)));
  });
}
// halv storlek (för små platser): varannan pixel
export function half(img) {
  return cached('half|' + (img.__k || (img.__k = Math.random().toString(36).slice(2))), () => {
    const c = document.createElement('canvas'); c.width = Math.ceil(img.width / 2); c.height = Math.ceil(img.height / 2);
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, c.width, c.height);
    return c;
  });
}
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
// liten kruka (beställningslappar, pratbubblor, krukboken): målprofilen, halvbredd 7 px, glasyr och accentrand
export function miniPot(form, glazeId, accent = null, fired = true) {
  return cached(`mini|${form}|${glazeId}|${accent}|${fired}`, () => {
    const f = FORM[form], prof = targetProf(f), H = Math.round(f.rows * 1.15) + 2, R = 7;
    const g = glazeId ? GLAZES.find((q) => q.id === glazeId) : null, a = accent ? GLAZES.find((q) => q.id === accent) : null;
    const G = grid(2 * R + 6, H + 2), ox = R + 3;
    for (let py = 0; py < H; py++) {
      const yb = H - 1 - py, t = yb / (H - 1), fi = t * (prof.length - 1), i0 = Math.floor(fi), i1 = Math.min(prof.length - 1, i0 + 1);
      const r = (prof[i0] + (prof[i1] - prof[i0]) * (fi - i0)) * R;
      for (let x = -R; x < R; x++) {
        const cx = x + 0.5; if (Math.abs(cx) > r + 0.2) continue;
        const nx = cx / Math.max(1, r);
        let c = (a && (py === 2 || py === H - 3)) ? a.c : g ? g.c : (fired ? CLAY_FIRED : CLAY_COL);
        if (!fired && g) c = mix(c, 0xf4ecdc, 0.35);
        c = mul(c, 1.04 - 0.34 * Math.max(0, nx) ** 1.4);
        if (fired && g && nx > -0.7 && nx < -0.35 && py > 1) c = mix(c, 0xffffff, 0.3);
        if (py === 0 && Math.abs(cx) < r - 1 && form !== 'tekanna' && form !== 'lykta') c = mul(c, 0.5);
        gset(G, ox + x, py + 1, c);
      }
    }
    const main = g ? g.c : CLAY_FIRED;
    if (form === 'tekanna') { const rm = Math.round(prof[Math.round(prof.length * 0.5)] * R); gset(G, ox + rm, Math.round(H * 0.4), main); gset(G, ox + rm + 1, Math.round(H * 0.3), main); gset(G, ox + rm + 2, Math.round(H * 0.2), main); gset(G, ox - rm - 1, Math.round(H * 0.35), mul(main, 0.8)); gset(G, ox - rm - 2, Math.round(H * 0.5), mul(main, 0.8)); gset(G, ox, 0, main); }
    if (form === 'lykta') { gset(G, ox, 0, main); gset(G, ox - 1, 0, main); for (let y = 4; y < H - 3; y += 3) gset(G, ox - 1, y, 0xffd870); }
    if (form === 'urna') { const ry = Math.round(H * 0.25); gset(G, ox - R - 1, ry, main); gset(G, ox - R - 1, ry + 1, main); gset(G, ox + R, ry, mul(main, 0.8)); gset(G, ox + R, ry + 1, mul(main, 0.8)); }
    return gCanvas(outlined(G));
  });
}
export const glazeCss =(id) => css(GLAZES.find((g) => g.id === id)?.c ?? 0x888888);
