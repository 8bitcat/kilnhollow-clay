// Gränssnittet ritat i canvas i Kilnhollows formspråk: träbrickor av ek med ett lersigill i hörnet, lappar av
// grovt papper fästa med en nål, knappar som glaserat kakel (blågrönt för huvudval, terrakotta för lera, ockra för
// guld) och små lerplattor för flikar. Allt i spelpixlar (384×216), pixeltypsnitten från floor-pix.js.
// Knapparna registrerar en träffyta per bildruta (begin → btn → hit).
import { Pix, SMALL, BIG, textW, ctxText, mix, mul, css, hash, bayer } from './core/floor-pix.js';
import { cached, ICONS } from './art.js';

export const INK = '#3a2620', PAPER = '#f1e2c8', CLAY = '#a8673f', TEAL = '#3f8f9a', GOLD = '#e6b84a';
export const TEAL_HI = '#6ab8c0', CREAM = '#fff6e4', RED = '#c0463a', DIM = '#b8a488', WOOD_TXT = '#f6e8cc';

// ---------- text ----------
export function txt(ctx, s, x, y, color, { font = SMALL, align = 'left', shadow = null, scale = 1 } = {}) {
  s = String(s);
  const w = textW(font, s, scale);
  let x0 = align === 'center' ? x - (w >> 1) : align === 'right' ? x - w : x;
  x0 = Math.round(x0); y = Math.round(y);
  if (shadow) ctxText(ctx, font, s, x0 + scale, y + scale, shadow, scale);
  ctxText(ctx, font, s, x0, y, color, scale);
  return w;
}
export const tw = (s, font = SMALL) => textW(font, String(s));
export function wrap(s, maxW, font = SMALL) {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/)) {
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
  press(id) { pressed = id; },
  release() { pressed = null; },
  get pressed() { return pressed; },
  get list() { return regions; },
};

// ---------- ytor ----------
// Träbricka: ekbräder med mörk kant, ljus fas överst och ett lersigill uppe till vänster
export function plank(w, h, seal = true) {
  return cached(`bricka|${w}x${h}|${seal}`, () => {
    const P = new Pix(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fr = Math.min(x, y, w - 1 - x, h - 1 - y);
      const b = (y / 12) | 0;
      let c = mix(0x7a5034, 0x8a5c3c, hash(b, 0, 7) * 0.9);
      c = mul(c, 0.93 + 0.07 * Math.sin(x * 0.09 + b * 3 + Math.sin(x * 0.025 + b) * 2.5));
      if (y % 12 === 11) c = mul(c, 0.7); else if (y % 12 === 0) c = mix(c, 0xd8a878, 0.18);
      if (fr === 0) c = 0x2a1a12;
      else if (fr === 1) c = (x === 1 || y === 1) ? 0xb88a5e : 0x4a2e1e;
      else if (fr === 2) c = mul(c, 0.86);
      P.px(x, y, c);
    }
    if (seal) drawSealPix(P, 8, 8);
    return P.flush();
  });
}
function drawSealPix(P, cx, cy) {
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
    const r = Math.hypot(x, y + 0.3);
    if (r > 4.3) continue;
    let c = r > 3.3 ? 0x7a3a24 : mix(0xc0583a, 0xa8483a, hash(x, y, 3));
    if (r < 2.2 && (x === 0 || y === 0)) c = 0x7a3a24;
    if (x < -1 && y < -1 && r < 3.3) c = mix(c, 0xffd8b8, 0.25);
    P.px(cx + x, cy + y, c);
  }
}
// Papperslapp med nål (beställningar, kort): grovt papper, lätt veck, skugga
export function note(ctx, x, y, w, h, { tint = 0xf1e2c8, pin = true, pinCol = '#c0463a' } = {}) {
  const img = cached(`lapp|${w}x${h}|${tint}`, () => {
    const P = new Pix(w, h);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      let c = mix(tint, mul(tint, 0.9), hash(xx >> 1, yy >> 1, 41) * 0.55);
      if (hash(xx, yy, 43) < 0.025) c = mul(tint, 0.84);
      if (xx === 0 || yy === 0) c = mix(c, 0xffffff, 0.3);
      if (xx === w - 1 || yy === h - 1) c = mul(c, 0.78);
      if (xx === w - 2 && yy === h - 2) c = mul(c, 0.7);
      P.px(xx, yy, c);
    }
    return P.flush();
  });
  ctx.fillStyle = 'rgba(30,16,10,.35)'; ctx.fillRect(x + 2, y + 2, w, h);
  ctx.drawImage(img, x, y);
  if (pin) { ctx.fillStyle = INK; ctx.fillRect(x + (w >> 1) - 2, y - 1, 4, 4); ctx.fillStyle = pinCol; ctx.fillRect(x + (w >> 1) - 1, y, 2, 2); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x + (w >> 1) - 1, y, 1, 1); }
}
// Kakelknapparnas glasyr: style → [yta, kant, text, skugga]
const STYLES = {
  main: ['#3f8f9a', '#255a62', '#ffffff', '#183c42'],
  clay: ['#b8704a', '#7a4428', '#fff4e0', '#4a2414'],
  gold: ['#e6b84a', '#a07820', '#3a2620', null],
  red: ['#c0463a', '#7a2620', '#ffffff', '#4a1410'],
  paper: ['#f1e2c8', '#b8a080', '#3a2620', null],
  wood: ['#6a4430', '#3a2620', '#f6e8cc', '#2a1a12'],
};
// style: main | clay | gold | red | paper | wood. sel = vald (guldram). Returnerar true om nedtryckt.
export function btn(ctx, id, x, y, w, h, label, { style = 'main', font = BIG, disabled = false, icon = null, data = null, sel = false, sub = null } = {}) {
  const down = ui.pressed === id && !disabled;
  if (!disabled) ui.add(id, x, y, w, h, data); else ui.add('__disabled', x, y, w, h, { id, data });
  const o = down ? 1 : 0;
  let [face, edge, text, shadow] = STYLES[style] || STYLES.main;
  if (disabled) { face = mix(parseInt(face.slice(1), 16), 0x8a7a6a, 0.65); face = css(face); edge = '#5a4a40'; text = style === 'paper' || style === 'gold' ? '#7a6a58' : '#d8ccb8'; shadow = null; }
  if (!down) { ctx.fillStyle = 'rgba(30,16,10,.55)'; ctx.fillRect(x + 1, y + 2, w, h); }
  ctx.fillStyle = INK; ctx.fillRect(x + o, y + o, w, h);
  ctx.fillStyle = edge; ctx.fillRect(x + 1 + o, y + 1 + o, w - 2, h - 2);
  ctx.fillStyle = face; ctx.fillRect(x + 1 + o, y + 1 + o, w - 2, h - 3);
  // glasyrens glans: ljus rand upptill och en blank prick
  if (style !== 'paper' && style !== 'wood') { ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x + 2 + o, y + 1 + o, w - 4, 1); ctx.fillRect(x + 2 + o, y + 2 + o, 2, 1); }
  if (style === 'wood') { ctx.fillStyle = 'rgba(255,220,170,.18)'; ctx.fillRect(x + 1 + o, y + 1 + o, w - 2, 1); }
  if (sel) { ctx.fillStyle = GOLD; ctx.fillRect(x - 1 + o, y - 1 + o, w + 2, 1); ctx.fillRect(x - 1 + o, y + h + o, w + 2, 1); ctx.fillRect(x - 1 + o, y + o, 1, h); ctx.fillRect(x + w + o, y + o, 1, h); }
  if (disabled && w > 34 && !icon) ctx.drawImage(ICONS.lock, x + w - 9 + o, y + 1 + o);
  drawLabel(ctx, x + o, y + o - 1, w, h, label, text, shadow, font, icon, sub);
  return down;
}
function drawLabel(ctx, x, y, w, h, label, color, shadow, font, icon, sub) {
  const iw = icon ? icon.width + (label ? 3 : 0) : 0;
  const lw = label ? tw(label, font) : 0;
  const fh = font === BIG ? 7 : 5;
  const totH = sub ? fh + 7 : fh;
  const ty = y + ((h - totH) >> 1) + 1;
  let x0 = x + ((w - iw - lw) >> 1);
  if (icon) { ctx.drawImage(icon, x0, y + ((h - icon.height) >> 1) + (sub ? -3 : 0) + 1); x0 += iw; }
  if (label) txt(ctx, label, x0, ty, color, { font, shadow });
  if (sub) txt(ctx, sub, x + (w >> 1), ty + fh + 2, color, { font: SMALL, align: 'center' });
}
export function meter(ctx, x, y, w, h, frac, { col = TEAL, bg = '#2a1a12', full = GOLD } = {}) {
  frac = Math.max(0, Math.min(1, frac || 0));
  ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  const fw = Math.round(w * frac);
  ctx.fillStyle = frac >= 1 ? full : col; ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x, y, fw, 1);
}
export function toggle(ctx, id, x, y, on) {
  ui.add(id, x - 2, y - 2, 30, 14);
  ctx.fillStyle = INK; ctx.fillRect(x, y, 26, 10);
  ctx.fillStyle = on ? TEAL : '#6a5a4a'; ctx.fillRect(x + 1, y + 1, 24, 8);
  ctx.fillStyle = PAPER; ctx.fillRect(on ? x + 15 : x + 2, y + 2, 9, 6);
  ctx.fillStyle = CLAY; ctx.fillRect(on ? x + 18 : x + 5, y + 4, 3, 2);
}
export function dim(ctx, a = 0.55) { ctx.fillStyle = `rgba(20,10,6,${a})`; ctx.fillRect(0, 0, 384, 216); }
export function toast(ctx, s, cx, y) { const w = tw(s) + 12; ctx.fillStyle = INK; ctx.fillRect(cx - (w >> 1), y, w, 11); ctx.fillStyle = CLAY; ctx.fillRect(cx - (w >> 1), y + 10, w, 1); txt(ctx, s, cx, y + 3, GOLD, { align: 'center' }); }
// liten rund prick (något väntar)
export function dot(ctx, x, y, tm) { const on = ((tm * 3) | 0) % 2; ctx.fillStyle = INK; ctx.fillRect(x, y, 7, 7); ctx.fillStyle = on ? '#ff5a3a' : '#d8402a'; ctx.fillRect(x + 1, y + 1, 5, 5); }
// panel med träbricka och rubrik; returnerar [x, y]
export function panel(ctx, w, h, title, closeId = 'm:close') {
  dim(ctx, 0.6);
  const x = (384 - w) >> 1, y = (216 - h) >> 1;
  ctx.drawImage(plank(w, h), x, y);
  txt(ctx, title, x + 18, y + 6, GOLD, { font: BIG, shadow: '#2a1a12' });
  if (closeId) btn(ctx, closeId, x + w - 20, y + 4, 15, 13, '', { style: 'paper', icon: ICONS.cross });
  return [x, y];
}
export { css, SMALL, BIG, Pix, mix, mul, hash, bayer, ICONS };
