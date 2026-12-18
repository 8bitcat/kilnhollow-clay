// GLASERINGEN. Krukan står i tre gångers storlek, uppdelad i rutor (en per lerrad och fjärdedels kolumn).
// Fyra verktyg: penseln (en ruta), randen (hela raden), hinken (hela krukan) och sudden. Glasyrerna man äger står i
// burkar till höger. Beställningen syns uppe till vänster med en bock när färgen stämmer. Obränd glasyr är matt och
// ljus – den riktiga färgen kommer i ugnen (en liten förhandsvisning visar hur den blir).
import { ui, btn, txt, wrap, fit, toast, plank, note, meter, ICONS, INK, INK_SOFT, GOLD, GOLD_INK, OK_LIGHT, BAD_LIGHT, PAPER, TEAL, WOOD_TXT, CLAY, BIG, SMALL } from '../ui.js';
import { workshopBg, drawAt, drawStanding, shadow, selout, PAL, stars as drawStars } from '../art.js';
import { potCanvasLive, RH, COLS, cellsValid, cellIx, potStats, glazeQuality, potCellAt, potSize, PATTERNS, PATTERN_IDS, PATTERN_NAME } from '../pottery.js';
import { FORM, GLAZES, GLAZE, VILLAGER, starsFor } from '../data.js';
import { glazesOwned, rackFree, finishGlaze } from '../state.js';
import { drawHud, hudClick } from '../hud.js';
import { hint, drawClemmie } from '../clemmie.js';
import { orderText } from './verkstad.js';
import { play } from '../sound.js';
import { t } from '../i18n.js';
import { grid, gset, outlined, gCanvas, mix, mul } from '../art.js';

const SC = 3, CX = 150, BASE = 204;

// fylld ellips i hela pixelrader (skarp pixelkant)
function pixEllipse(ctx, cx, cy, rx, ry, col) {
  ctx.fillStyle = col;
  for (let dy = -Math.floor(ry); dy <= Math.floor(ry); dy++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 1);
  }
}
// bordet med en glaseringsskiva (bandsnurra) av järn som krukan står på
const { tra: TRA, sten: STEN, papper: PAP, gul: GUL } = PAL;
const css6 = (c) => '#' + c.toString(16).padStart(6, '0');
function drawBench(ctx) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = typeof c === 'number' ? css6(c) : c; ctx.fillRect(x, y, w, h); };
  R(59, BASE + 1, 182, 16, selout(TRA[2])); R(60, BASE + 2, 180, 14, TRA[3]);
  R(60, BASE + 2, 180, 1, TRA[0]); R(60, BASE + 3, 180, 2, TRA[1]); R(60, BASE + 5, 180, 1, TRA[2]);
  for (let x = 60; x < 240; x += 30) R(x, BASE + 6, 1, 10, TRA[4]);
  // skivans fot och skiva: platta toner, ljus överyta, mörkt kantband
  R(CX - 9, BASE + 4, 18, 4, STEN[3]); R(CX - 9, BASE + 4, 4, 4, STEN[2]);
  pixEllipse(ctx, CX, BASE + 4, 63, 6, css6(selout(STEN[2])));
  pixEllipse(ctx, CX, BASE + 4, 62, 5, css6(STEN[3]));
  pixEllipse(ctx, CX, BASE + 2, 62, 5, css6(STEN[1]));
  pixEllipse(ctx, CX - 6, BASE + 1, 46, 3, css6(STEN[0]));
  pixEllipse(ctx, CX + 4, BASE + 2, 40, 2, css6(STEN[1]));
}

// en glasyrburk av stengods: gräddvit kruka med glasyren synlig upptill och en sked i kanten
const JARS = new Map();
function jar(c) {
  if (JARS.has(c)) return JARS.get(c);
  const G = grid(13, 13), V = [0xfff8ec, 0xf0e4cc, 0xd8c8ac];
  const L = mix(c, 0xffffff, 0.35), D = mul(c, 0.72);
  for (let y = 2; y < 13; y++) for (let x = 0; x < 13; x++) {
    if ((y === 12 && (x < 2 || x > 10)) || (y === 2 && (x === 0 || x === 12))) continue;
    let col = x <= 1 ? V[0] : x >= 10 ? V[2] : V[1];
    if (y >= 5 && y <= 9) col = x <= 1 ? L : x >= 10 ? D : c;             // glasyrbandet över burkens mitt
    if (y === 10 && x % 3 === 1) col = x >= 10 ? D : c;                    // droppar under bandet
    gset(G, x, y, col);
  }
  for (let x = 1; x < 12; x++) { gset(G, x, 2, x < 4 ? V[0] : V[1]); gset(G, x, 3, x < 3 ? L : x > 9 ? D : c); gset(G, x, 4, V[2]); }
  for (let y = 0; y < 4; y++) gset(G, 9, y, 0xa46a3a);
  gset(G, 2, 6, 0xfff8ec);
  const img = gCanvas(outlined(G)); JARS.set(c, img); return img;
}

export function makeGlasyr(G) {
  const s = G.ensureSave();
  const work = G.work;
  if (!work?.pot?.prof) { G.goto('verkstad'); return { name: 'glasyr', draw() {} }; }
  const pot = work.pot, f = FORM[pot.form], order = s.orders.find((o) => o.id === work.order) || null;
  const valid = cellsValid(pot.prof, f.rows);
  const own = glazesOwned(s);
  let cells = (pot.glaze || '').padEnd(f.rows * COLS, '.').split('');
  // m2 (rapporten 18 dec): en omålad kruka börjar med Hinken vald, så ett tryck målar hela krukan som Clemmie säger
  let pour = null;
  let pat = PATTERN_IDS.includes(order?.pattern) ? order.pattern : 'prickar';   // s2: stämpelns mönster
  let tool = cells.some((c) => c !== '.') ? 'pensel' : 'hink', tm = 0, msg = '', msgT = 0, painting = false, lastCell = -1;
  let gsel = own.findIndex((g) => g.id === order?.glaze); if (gsel < 0) gsel = 0;
  const say = (m) => { msg = m; msgT = 2.4; };
  const gi = () => GLAZES.findIndex((g) => g.id === own[gsel].id).toString(36);

  // spelpixel → ruta på krukan (eller -1)
  // var krukan står: kant-botten på bordsskivan, framkanten lite nedanför
  function potRect() {
    const ps = potSize(f.id, pot.prof, SC);
    return { w: ps.w, h: ps.h, left: ps.left(CX), top: ps.top(BASE) };
  }
  function cellAt(x, y) {
    const { left, top } = potRect();
    const i = potCellAt(f.id, pot.prof, (x - left - 1 + 0.5) / SC, (y - top - 1 + 0.5) / SC);
    return i >= 0 && valid[i] ? i : -1;
  }
  function paint(i) {
    if (i < 0) return;
    const row = Math.floor(i / COLS);
    const ch = tool === 'sudd' ? '.' : gi();
    let changed = false;
    const before = cells.slice();
    const set = (k) => { if (valid[k] && cells[k] !== ch) { cells[k] = ch; changed = true; } };
    if (tool === 'pensel' || tool === 'sudd') set(i);
    else if (tool === 'rand') for (let c = 0; c < COLS; c++) set(cellIx(row, c));
    else if (tool === 'hink') for (let k = 0; k < cells.length; k++) set(k);
    else if (tool === 'stampel') { const P = PATTERNS[pat]; for (let k = 0; k < cells.length; k++) if (P((k / COLS) | 0, k % COLS)) set(k); }   // s2
    if (changed) play(tool === 'sudd' ? 'tick' : 'pensel');
    if (changed && tool === 'hink') pour = { t: 0, prev: before };   // a8: glasyren stiger nerifrån och upp
  }
  const str = () => cells.join('');
  const stats = () => potStats(pot.prof, f.rows, str());
  function done() {
    const st = stats();
    if (st.covered < 0.05) { play('fel'); say(t('Måla lite glasyr på krukan först')); return; }
    if (!rackFree(s)) { play('fel'); say(t('Torkhyllan är full - bränn krukorna i ugnen först')); return; }
    pot.glaze = str();
    pot.qGlaze = glazeQuality(st);
    finishGlaze(pot);
    s.rack.push(pot);
    G.work = null;
    G.st8(s.fires === 0 ? 'glasyr_forsta' : 'glasyr');
    play('ok'); G.persist();
    G.goto('verkstad');
  }

  return {
    name: 'glasyr',
    update(dt) { tm += dt; if (msgT > 0) msgT -= dt; if (pour && (pour.t += dt) >= 0.3) pour = null; },
    draw(ctx) {
      ctx.drawImage(workshopBg(), 0, 0);
      ctx.fillStyle = 'rgba(30,22,18,.38)'; ctx.fillRect(0, 18, 384, 198);
      drawHud(ctx, s, G, { pause: true });
      // arbetsbordet och glaseringsskivan
      drawBench(ctx);
      const pr = potRect();
      // a8 (rapporten 18 dec): Hinken fyller krukan rad för rad nerifrån och upp på 0,3 s i stället för på en gång
      const level = pour ? Math.floor((pour.t / 0.3) * f.rows) : f.rows;
      const shown = pour ? cells.map((c, k) => (Math.floor(k / COLS) <= level ? c : pour.prev[k])).join('') : str();
      const img = potCanvasLive(f.id, pot.prof, shown, false, SC);
      // skugga på skivan, åt höger bort från ljuset
      shadow(ctx, CX + 6, BASE + 2, Math.round(pr.w * 0.4), 3);
      ctx.drawImage(img, pr.left, pr.top);
      // förhandsvisning: så här blir den bränd
      const prev = potCanvasLive(f.id, pot.prof, str(), true, 0.5);
      note(ctx, 196, 148, 46, 52, { tint: 0xf2e0b8, pin: false });
      txt(ctx, t('Bränd'), 219, 152, INK_SOFT, { align: 'center' });
      drawStanding(ctx, prev, 219, 194);
      // verktygen (vänster)
      // s2: Stämpeln är femte verktyget; ett tryck till när den är vald byter mönster
      const tools = [['pensel', ICONS.brush, t('Pensel')], ['rand', ICONS.row, t('Rand')], ['hink', ICONS.bucket, t('Hink')], ['stampel', ICONS.stamp, tool === 'stampel' ? t(PATTERN_NAME[pat]) : t('Stämpel')], ['sudd', ICONS.eraser, t('Sudd')]];
      tools.forEach(([id, ic, lab], i) => btn(ctx, 'tool:' + id, 6, 58 + i * 23, 54, 20, fit(lab, 40), { style: tool === id ? 'gold' : 'wood', font: SMALL, icon: ic, sel: tool === id }));
      // beställningen (uppe till vänster)
      const st = stats();
      if (order) {
        const v = VILLAGER[order.who], okMain = st.main === order.glaze, okAcc = (!order.accent || st.accent === order.accent) && (!order.pattern || st.pattern === order.pattern);
        txt(ctx, t('Till {0}:', t(v.name)), 6, 24, WOOD_TXT, { shadow: '#56321e' });
        wrap(orderText(order), 120).slice(0, 2).forEach((l, j) => txt(ctx, l, 6, 32 + j * 7, PAPER, { shadow: '#56321e' }));
        if (okMain && okAcc) ctx.drawImage(ICONS.check, 5, 47); else ctx.drawImage(ICONS.cross, 5, 47);
        txt(ctx, okMain && okAcc ? t('Färgen stämmer') : okMain && order.pattern && st.pattern !== order.pattern ? t('Saknar mönster') : t('Fel färg än'), 16, 49, okMain && okAcc ? OK_LIGHT : BAD_LIGHT, { shadow: '#56321e' });
      } else txt(ctx, t('Fri glasering'), 6, 24, WOOD_TXT, { shadow: '#56321e' });
      // glasyrburkarna (höger)
      const px = 262, py = 24;
      ctx.drawImage(plank(118, 186), px, py);
      txt(ctx, t('Glasyr'), px + 18, py + 6, GOLD, { font: BIG, shadow: '#56321e' });
      // fler än nio burkar (marknadernas och labbets glasyrer, s1/s6): fyra i bredd och tätare rader, så att
      // de aldrig når ner till täckningen
      const nc = own.length > 9 ? 4 : 3, bw = nc === 4 ? 25 : 34, bs = bw + 2, bh = own.length > 12 ? 25 : 28, rs = bh + 2;
      own.forEach((g, i) => {
        const cx = px + 8 + (i % nc) * bs, cy = py + 20 + ((i / nc) | 0) * rs, id = 'gl:' + i;
        ui.add(id, cx, cy, bw, bh, i);
        const d = ui.pressed === id ? 1 : 0, on = i === gsel;
        note(ctx, cx + d, cy + d, bw, bh, { tint: on ? 0xfff0a0 : 0xf2e0b8, pin: false });
        if (on) { ctx.fillStyle = '#f6d050'; ctx.fillRect(cx - 1, cy - 2, bw + 2, 1); ctx.fillRect(cx - 1, cy + bh + 1, bw + 2, 1); ctx.fillRect(cx - 2, cy - 1, 1, bh + 2); ctx.fillRect(cx + bw + 1, cy - 1, 1, bh + 2); }
        const jr = jar(g.c);
        ctx.drawImage(jr, cx + ((bw - jr.width) >> 1) + d, cy + (bh > 26 ? 3 : 2) + d);
        txt(ctx, fit(t(g.name), bw - 2), cx + (bw >> 1) + d, cy + bh - 8 + d, on ? GOLD_INK : INK, { align: 'center' });
      });
      const q = glazeQuality(st);
      txt(ctx, t('Täckning {0} %', Math.round(st.covered * 100)), px + 8, py + 134, INK);
      meter(ctx, px + 8, py + 143, 102, 4, q, { col: q >= 0.85 ? '#67a63e' : '#f6d050' });
      btn(ctx, 'klar', px + 8, py + 152, 102, 24, t('Klar'), { style: 'main', font: BIG, icon: ICONS.check });
      const h0 = hint(s, 'glasyr');
      if (h0) drawClemmie(ctx, 34, 212, tm, h0, 110);
      if (msg && msgT > 0) toast(ctx, msg, 150, 30);
    },
    down(x, y) { const i = cellAt(x, y); if (i >= 0) { painting = true; lastCell = i; paint(i); } },
    move(x, y) { if (!painting || tool === 'hink' || tool === 'stampel') return; const i = cellAt(x, y); if (i >= 0 && i !== lastCell) { lastCell = i; paint(i); } },
    up() { painting = false; lastCell = -1; },
    click(r) {
      if (r.id === 'hud:pause') { G.menus.show('pause'); return; }
      if (hudClick(G, r)) return;
      if (r.id.startsWith('tool:')) { const nt = r.id.slice(5); if (nt === 'stampel' && tool === 'stampel') pat = PATTERN_IDS[(PATTERN_IDS.indexOf(pat) + 1) % PATTERN_IDS.length]; tool = nt; play('tick'); }
      else if (r.id.startsWith('gl:')) { gsel = r.data; play('tick'); }
      else if (r.id === 'klar') done();
    },
    key(code) { if (code === 'Enter') done(); if (code === 'Escape') G.menus.show('pause'); },
    get _guide() { return { rect: [CX - 62, BASE - f.rows * RH * SC - 2, 124, f.rows * RH * SC + 4], painted: cells.some((c) => c !== '.') }; },   // guiden
    _debug: { get cells() { return cells; }, fill(gId) { gsel = own.findIndex((g) => g.id === gId); tool = 'hink'; paint(valid.findIndex(Boolean)); }, stamp(gId, p) { gsel = own.findIndex((g) => g.id === gId); tool = 'stampel'; if (p) pat = p; paint(valid.findIndex(Boolean)); }, done, stats, cellAt },
  };
}
