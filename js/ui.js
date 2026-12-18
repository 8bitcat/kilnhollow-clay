// Gränssnittet ritat i canvas i Drömgården-stilen: rutor av pergament (#fff4dc) i en träram med guldhörn och ett
// träband för rubriken, lappar av papper med 1 px mörkbrun kant, ljus överkant och mörk underkant, knappar som
// rundade plattor med en mörkare «läpp» som försvinner när man trycker, och band av trä i tra-rampen.
// Allt i spelpixlar (384×216), pixeltypsnitten från floor-pix.js. Knapparna registrerar en träffyta per bildruta.
import { Pix, SMALL, BIG, textW, ctxText, mix, mul, css, hash, bayer } from './core/floor-pix.js';
import { cached, ICONS, PAL, selout, grid, gset, gCanvas, seloutIn } from './art.js';

const { tra: TRA, papper: PAP, gul: GUL, gras: GRAS, sten: STEN, rod: ROD, vitt: VITT } = PAL;
// text: INK på papper, PAPER/WOOD_TXT på trä, GOLD rubriker på trä
export const INK = '#3a2420', INK_SOFT = '#7c4a2a', PAPER = '#fff4dc', CLAY = '#a04a2e', TEAL = '#3f8f9a', GOLD = '#f6d050';
export const TEAL_HI = '#6ab8c0', CREAM = '#fff8ec', RED = '#c23e3a', DIM = '#b8a488', WOOD_TXT = '#f2e0b8';
export const OK_INK = '#3e7a2e', OK_LIGHT = '#a8d65a', BAD_INK = '#b8382e', BAD_LIGHT = '#ff9a84', GOLD_INK = '#a87020';
const C = (c) => (typeof c === 'number' ? css(c) : c);

// ---------- text ----------
export function txt(ctx, s, x, y, color, { font = SMALL, align = 'left', shadow = null, scale = 1 } = {}) {
  s = String(s);
  const w = textW(font, s, scale);
  let x0 = align === 'center' ? x - (w >> 1) : align === 'right' ? x - w : x;
  x0 = Math.round(x0); y = Math.round(y);
  if (shadow) ctxText(ctx, font, s, x0, y + scale, C(shadow), scale);
  ctxText(ctx, font, s, x0, y, C(color), scale);
  return w;
}
export const tw = (s, font = SMALL) => textW(font, String(s));
export function wrap(s, maxW, font = SMALL) {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (let w of para.split(/\s+/)) {
      // ett ord som är bredare än raden delas med bindestreck
      while (textW(font, w) > maxW && w.length > 2) {
        let n = w.length - 1;
        while (n > 1 && textW(font, w.slice(0, n) + '-') > maxW) n--;
        if (line) { out.push(line); line = ''; }
        out.push(w.slice(0, n) + '-'); w = w.slice(n);
      }
      const cand = line ? line + ' ' + w : w;
      if (textW(font, cand) <= maxW || !line) line = cand; else { out.push(line); line = w; }
    }
    out.push(line);
  }
  return out;
}
export function fit(s, maxW, font = SMALL) {
  s = String(s);
  if (textW(font, s) <= maxW) return s;
  while (s.length > 1 && textW(font, s + '..') > maxW) s = s.slice(0, -1);
  return s + '..';
}

// ---------- träffytor ----------
let regions = [], pressed = null;
export const ui = {
  begin() { regions = []; },
  add(id, x, y, w, h, data) { regions.push({ id, x, y, w, h, data }); },
  hit(px, py) {
    for (let i = regions.length - 1; i >= 0; i--) { const r = regions[i]; if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return r; }
    return null;
  },
  find(id) { for (let i = regions.length - 1; i >= 0; i--) if (regions[i].id === id) return regions[i]; return null; },   // guiden
  press(id) { pressed = id; },
  release() { pressed = null; },
  get pressed() { return pressed; },
  get list() { return regions; },
};

const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = C(c); ctx.fillRect(x, y, w, h); };
// rundad platta: hela rektangeln utom de fyra hörnpixlarna
function plate(ctx, x, y, w, h, c) { R(ctx, x + 1, y, w - 2, h, c); R(ctx, x, y + 1, w, h - 2, c); }

// ---------- ytor ----------
// Ruta: träram med guldhörn, ett träband överst (rubriken, 18 px) och pergament under.
export function plank(w, h, seal = true) {
  return cached(`ruta2|${w}x${h}|${seal}`, () => {
    const P = new Pix(w, h), o = selout(TRA[2]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const corner = (x === 0 || x === w - 1) && (y === 0 || y === h - 1);
      if (corner) continue;
      let c;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) c = o;
      else if (y < 18 || x < 4 || x > w - 5 || y > h - 5) {
        // träet: ljus vänster/överkant, mörk höger/underkant, fogar i bandet
        c = TRA[2];
        if (y === 1 || x === 1) c = TRA[1];
        else if (y === h - 2 || x === w - 2) c = TRA[3];
        else if (y === 17 && x >= 4 && x <= w - 5) c = TRA[4];
        else if (y < 17 && y > 1 && x > 3 && x < w - 4 && (y === 9)) c = mix(TRA[2], TRA[3], 0.5);
        else if (y < 17 && y === 2) c = mix(TRA[2], TRA[1], 0.5);
      } else {
        // pergamentet: skuggrad under bandet, ljus vänsterkant, mörkare höger- och underkant
        c = PAP[0];
        if (y === 18) c = mix(PAP[2], TRA[3], 0.35);
        else if (y === 19) c = PAP[1];
        else if (y === h - 5 || x === w - 5) c = PAP[2];
        else if (x === 4) c = PAP[1];
      }
      P.px(x, y, c);
    }
    // guldhörn
    for (const [cx, cy] of [[0, 0], [w - 6, 0], [0, h - 6], [w - 6, h - 6]]) {
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
        const edge = x === 0 || y === 0 || x === 5 || y === 5;
        if ((x === 0 || x === 5) && (y === 0 || y === 5)) continue;
        P.px(cx + x, cy + y, edge ? selout(GUL[2]) : x === 1 || y === 1 ? GUL[0] : x === 4 || y === 4 ? GUL[2] : GUL[1]);
      }
    }
    // lersigillet i bandet
    if (seal) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
      const r = Math.hypot(x, y); if (r > 3.4) continue;
      P.px(10 + x, 9 + y, r > 2.5 ? 0x7a3424 : x + y < -2 ? 0xe8805a : r < 1.2 ? 0x9a4030 : 0xc0583a);
    }
    return P.flush();
  });
}
// Anslagstavlan i verkstaden: träram, ett smalt band för rubriken och mörkare bräder bakom lapparna
export function board(w, h) {
  return cached(`tavla|${w}x${h}`, () => {
    const P = new Pix(w, h), o = selout(TRA[2]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if ((x === 0 || x === w - 1) && (y === 0 || y === h - 1)) continue;
      let c;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) c = o;
      else if (y < 12 || x < 4 || x > w - 5 || y > h - 5) c = y === 1 || x === 1 ? TRA[1] : y === h - 2 || x === w - 2 ? TRA[3] : y === 11 || (y === h - 5 && x > 3 && x < w - 4) ? TRA[4] : x === 3 || x === w - 4 ? TRA[3] : TRA[2];
      else { const lx = (x - 4) % 10; c = lx === 0 ? TRA[4] : lx === 1 ? mix(TRA[3], TRA[2], 0.5) : (((x - 4) / 10) | 0) % 2 ? mix(TRA[3], TRA[4], 0.18) : TRA[3]; if (y === 12) c = TRA[4]; }
      P.px(x, y, c);
    }
    return P.flush();
  });
}
// Papperslapp med nål: ljus överkant, mörk underkant, 1 px mörkbrun kant, platt skugga under
export function note(ctx, x, y, w, h, { tint = 0xf2e0b8, pin = true, pinCol = '#c23e3a' } = {}) {
  const img = cached(`lapp2|${w}x${h}|${tint}`, () => {
    const P = new Pix(w, h), face = mix(tint, PAP[0], 0.35), hi = mix(tint, 0xffffff, 0.55), lo = mix(mul(tint, 0.84), PAP[3], 0.4), edge = mix(mul(tint, 0.5), TRA[4], 0.55);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      if ((xx === 0 || xx === w - 1) && (yy === 0 || yy === h - 1)) continue;
      let c = face;
      if (xx === 0 || yy === 0 || xx === w - 1 || yy === h - 1) c = edge;
      else if (yy === 1) c = hi;
      else if (yy === h - 2 || xx === w - 2) c = lo;
      P.px(xx, yy, c);
    }
    if (w >= 40 && h >= 34) for (const [cx, cy, sx, sy] of [[3, 3, 1, 1], [w - 4, 3, -1, 1], [3, h - 4, 1, -1], [w - 4, h - 4, -1, -1]]) { P.px(cx, cy, lo); P.px(cx + sx, cy, lo); P.px(cx, cy + sy, lo); }
    return P.flush();
  });
  R(ctx, x + 1, y + h, w - 1, 1, 'rgba(30,26,20,.32)'); R(ctx, x + w, y + 2, 1, h - 2, 'rgba(30,26,20,.32)');
  ctx.drawImage(img, x, y);
  if (pin) {
    const px = x + (w >> 1) - 1, py = y - 1, pc = parseInt(pinCol.slice(1), 16);
    plate(ctx, px - 1, py - 1, 5, 5, selout(pc)); R(ctx, px, py, 3, 3, pc); R(ctx, px, py, 1, 1, mix(pc, 0xffffff, 0.6)); R(ctx, px + 2, py + 2, 1, 1, mul(pc, 0.7));
  }
}
// Knapparnas ramper: style → [ljus, yta, läpp, text, textskugga]
const STYLES = {
  main: [GRAS[1], GRAS[2], GRAS[3], VITT[0], GRAS[4]],
  clay: [0xe89a60, 0xc8703e, 0x9a4a2a, VITT[0], 0x6a2e1a],
  gold: [GUL[0], GUL[1], GUL[2], TRA[4], null],
  red: [ROD[1], ROD[2], ROD[3], VITT[0], 0x5a1a22],
  paper: [PAP[0], PAP[1], PAP[3], 0x3a2420, null],
  wood: [TRA[1], TRA[2], TRA[3], PAP[0], TRA[4]],
};
// style: main | clay | gold | red | paper | wood. sel = vald (guldram). Returnerar true om nedtryckt.
export function btn(ctx, id, x, y, w, h, label, { style = 'main', font = BIG, disabled = false, icon = null, data = null, sel = false, sub = null } = {}) {
  const down = ui.pressed === id && !disabled;
  if (!disabled) ui.add(id, x, y, w, h, data); else ui.add('__disabled', x, y, w, h, { id, data });
  let [hi, face, lip, text, shadow] = STYLES[style] || STYLES.main;
  if (disabled) { hi = STEN[0]; face = STEN[1]; lip = STEN[2]; text = STEN[3]; shadow = null; }
  const o = down ? 2 : 0, line = selout(lip);
  if (sel) plate(ctx, x - 2, y - 2, w + 4, h + 4, GUL[1]);
  R(ctx, x + 1, y + h, w - 2, 1, 'rgba(30,26,20,.3)');
  plate(ctx, x, y + o, w, h - o, line);
  plate(ctx, x + 1, y + 1 + o, w - 2, h - 2 - o, face);
  if (!down) R(ctx, x + 1, y + h - 3, w - 2, 2, lip);
  R(ctx, x + 2, y + 1 + o, w - 4, 1, hi); R(ctx, x + 1, y + 2 + o, 1, Math.max(1, h - 6 - o + (down ? 2 : 0)), hi);
  R(ctx, x + w - 2, y + 2 + o, 1, Math.max(1, h - 6 - o + (down ? 2 : 0)), mix(face, lip, 0.5));
  if (disabled && w > 34 && !icon) ctx.drawImage(ICONS.lock, x + w - 11, y + 2);
  drawLabel(ctx, x, y + o, w, h - 2, label, text, shadow, font, icon, sub);
  return down;
}
function drawLabel(ctx, x, y, w, h, label, color, shadow, font, icon, sub) {
  const iw = icon ? icon.width + (label ? 2 : 0) : 0;
  const lw = label ? tw(label, font) : 0;
  const fh = font === BIG ? 7 : 5;
  const totH = sub ? fh + 7 : fh;
  const ty = y + ((h - totH) >> 1) + (sub ? 0 : 0);
  let x0 = x + ((w - iw - lw) >> 1);
  if (icon) { ctx.drawImage(icon, x0, Math.round(y + (h - icon.height) / 2 + (sub ? -3 : 0))); x0 += iw; }
  if (label) txt(ctx, label, x0, ty, color, { font, shadow });
  if (sub) txt(ctx, sub, x + (w >> 1), ty + fh + 2, color, { font: SMALL, align: 'center' });
}
// mätare: mörk ram, fyllning med ljus överkant och mörk underkant, små segment
export function meter(ctx, x, y, w, h, frac, { col = '#67a63e', bg = '#3a2420', full = GOLD } = {}) {
  frac = Math.max(0, Math.min(1, frac || 0));
  const c = parseInt(C(frac >= 1 ? full : col).slice(1), 16);
  plate(ctx, x - 1, y - 1, w + 2, h + 2, selout(TRA[3]));
  R(ctx, x, y, w, h, bg);
  const fw = Math.round(w * frac);
  if (fw > 0) {
    R(ctx, x, y, fw, h, c);
    if (h >= 3) { R(ctx, x, y, fw, 1, mix(c, 0xffffff, 0.4)); R(ctx, x, y + h - 1, fw, 1, mul(c, 0.74)); }
    if (h >= 4) for (let i = 10; i < fw - 1; i += 10) R(ctx, x + i, y + 1, 1, h - 2, mul(c, 0.82));
  }
}
export function toggle(ctx, id, x, y, on) {
  ui.add(id, x - 2, y - 2, 30, 14);
  const [hi, face, lip] = on ? [GRAS[1], GRAS[2], GRAS[3]] : [STEN[1], STEN[2], STEN[3]];
  plate(ctx, x, y, 26, 11, selout(lip)); plate(ctx, x + 1, y + 1, 24, 9, face); R(ctx, x + 2, y + 1, 22, 1, hi); R(ctx, x + 1, y + 8, 24, 1, lip);
  const kx = on ? x + 14 : x + 2;
  plate(ctx, kx, y + 1, 10, 8, selout(PAP[3])); plate(ctx, kx + 1, y + 2, 8, 6, PAP[1]); R(ctx, kx + 1, y + 2, 8, 1, PAP[0]); R(ctx, kx + 1, y + 6, 8, 1, PAP[3]);
}
export function dim(ctx, a = 0.55) { ctx.fillStyle = `rgba(30,22,18,${a})`; ctx.fillRect(0, 0, 384, 216); }
// träband med text (korta besked)
export function band(ctx, x, y, w, h = 11) {
  plate(ctx, x, y, w, h, selout(TRA[2])); R(ctx, x + 1, y + 1, w - 2, h - 2, TRA[2]); R(ctx, x + 1, y + 1, w - 2, 1, TRA[1]); R(ctx, x + 1, y + h - 2, w - 2, 1, TRA[3]);
}
export function toast(ctx, s, cx, y) { const w = tw(s) + 14; band(ctx, cx - (w >> 1), y, w, 11); txt(ctx, s, cx, y + 3, PAPER, { align: 'center', shadow: TRA[4] }); }
// liten röd prick med utropstecken (något väntar)
export function dot(ctx, x, y, tm) {
  const on = ((tm * 3) | 0) % 2;
  plate(ctx, x, y, 7, 8, selout(ROD[2])); plate(ctx, x + 1, y + 1, 5, 6, on ? ROD[1] : ROD[2]); R(ctx, x + 2, y + 1, 2, 1, ROD[0]);
  R(ctx, x + 3, y + 2, 1, 2, VITT[0]); R(ctx, x + 3, y + 5, 1, 1, VITT[0]);
}
// ruta med träband och rubrik; returnerar [x, y]
export function panel(ctx, w, h, title, closeId = 'm:close') {
  dim(ctx, 0.6);
  const x = (384 - w) >> 1, y = (216 - h) >> 1;
  ctx.drawImage(plank(w, h), x, y);
  txt(ctx, title, x + 18, y + 6, GOLD, { font: BIG, shadow: TRA[4] });
  if (closeId) {
    // u5 (rapporten 18 dec): tryck utanför rutan stänger, och krysset tar emot tryck på 30×24 (≈ 50×40 pt), fast det ritas
    // lika litet som förut. Senare registrerade ytor vinner, så rutans egna knappar går före.
    ui.add(closeId, 0, 0, 384, 216); ui.add('__ruta', x, y, w, h);
    ui.add(closeId, x + w - 28, y - 4, 30, 24);
    btn(ctx, closeId, x + w - 20, y + 3, 15, 13, '', { style: 'paper', icon: ICONS.cross });
  }
  return [x, y];
}
export { css, SMALL, BIG, Pix, mix, mul, hash, bayer, ICONS };
