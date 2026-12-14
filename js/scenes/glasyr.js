// GLASERINGEN. Krukan står i tre gångers storlek, uppdelad i rutor (en per lerrad och fjärdedels kolumn).
// Fyra verktyg: penseln (en ruta), randen (hela raden), hinken (hela krukan) och sudden. Glasyrerna man äger står i
// burkar till höger. Beställningen syns uppe till vänster med en bock när färgen stämmer. Obränd glasyr är matt och
// ljus – den riktiga färgen kommer i ugnen (en liten förhandsvisning visar hur den blir).
import { ui, btn, txt, wrap, fit, toast, plank, meter, ICONS, INK, GOLD, PAPER, TEAL, WOOD_TXT, CLAY, BIG, SMALL } from '../ui.js';
import { workshopBg, drawAt, stars as drawStars } from '../art.js';
import { potCanvasLive, COLS, cellsValid, cellIx, potStats, glazeQuality, half, potCellAt, potSink } from '../pottery.js';
import { FORM, GLAZES, GLAZE, VILLAGER, starsFor } from '../data.js';
import { glazesOwned, rackFree, finishGlaze } from '../state.js';
import { drawHud, hudClick } from '../hud.js';
import { hint, drawClemmie } from '../clemmie.js';
import { orderText } from './verkstad.js';
import { play } from '../sound.js';
import { t } from '../i18n.js';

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
function drawBench(ctx) {
  ctx.fillStyle = '#2e1d17'; ctx.fillRect(60, BASE + 4, 180, 12);
  ctx.fillStyle = '#7a4e32'; ctx.fillRect(60, BASE + 2, 180, 3);
  ctx.fillStyle = '#9a6a44'; ctx.fillRect(60, BASE + 2, 180, 1);
  // skivans fot och skiva
  ctx.fillStyle = '#3c3632'; ctx.fillRect(CX - 10, BASE + 4, 20, 6);
  pixEllipse(ctx, CX, BASE + 5, 62, 5, '#2a2624');
  pixEllipse(ctx, CX, BASE + 3, 62, 5, '#5c5550');
  pixEllipse(ctx, CX - 2, BASE + 2, 54, 3, '#77706a');
  ctx.fillStyle = 'rgba(255,240,220,.35)'; ctx.fillRect(CX - 44, BASE - 1, 30, 1);
}

export function makeGlasyr(G) {
  const s = G.ensureSave();
  const work = G.work;
  if (!work?.pot?.prof) { G.goto('verkstad'); return { name: 'glasyr', draw() {} }; }
  const pot = work.pot, f = FORM[pot.form], order = s.orders.find((o) => o.id === work.order) || null;
  const valid = cellsValid(pot.prof, f.rows);
  const own = glazesOwned(s);
  let cells = (pot.glaze || '').padEnd(f.rows * COLS, '.').split('');
  let tool = 'pensel', tm = 0, msg = '', msgT = 0, painting = false, lastCell = -1;
  let gsel = own.findIndex((g) => g.id === order?.glaze); if (gsel < 0) gsel = 0;
  const say = (m) => { msg = m; msgT = 2.4; };
  const gi = () => GLAZES.findIndex((g) => g.id === own[gsel].id).toString(36);

  // spelpixel → ruta på krukan (eller -1)
  // var krukan står: kant-botten på bordsskivan, framkanten lite nedanför
  function potRect() {
    const img = potCanvasLive(f.id, pot.prof, '', false);
    const w = img.width * SC, h = img.height * SC;
    return { img, w, h, left: Math.round(CX - w / 2), top: Math.round(BASE + 2 - h + potSink(f.id, pot.prof) * SC) };
  }
  function cellAt(x, y) {
    const { left, top } = potRect();
    const i = potCellAt(f.id, pot.prof, (x - left) / SC - 1, (y - top) / SC - 1);
    return i >= 0 && valid[i] ? i : -1;
  }
  function paint(i) {
    if (i < 0) return;
    const row = Math.floor(i / COLS);
    const ch = tool === 'sudd' ? '.' : gi();
    let changed = false;
    const set = (k) => { if (valid[k] && cells[k] !== ch) { cells[k] = ch; changed = true; } };
    if (tool === 'pensel' || tool === 'sudd') set(i);
    else if (tool === 'rand') for (let c = 0; c < COLS; c++) set(cellIx(row, c));
    else if (tool === 'hink') for (let k = 0; k < cells.length; k++) set(k);
    if (changed) play(tool === 'sudd' ? 'tick' : 'pensel');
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
    update(dt) { tm += dt; if (msgT > 0) msgT -= dt; },
    draw(ctx) {
      ctx.drawImage(workshopBg(), 0, 0);
      ctx.fillStyle = 'rgba(20,10,6,.4)'; ctx.fillRect(0, 18, 384, 198);
      drawHud(ctx, s, G, { pause: true });
      // ljuskägla från fönstret över arbetsplatsen
      const lg = ctx.createRadialGradient(CX - 20, 70, 10, CX, 120, 130);
      lg.addColorStop(0, 'rgba(255,226,170,.22)'); lg.addColorStop(1, 'rgba(255,226,170,0)');
      ctx.fillStyle = lg; ctx.fillRect(40, 18, 220, 198);
      // arbetsbordet och glaseringsskivan
      drawBench(ctx);
      const pr = potRect();
      const img = potCanvasLive(f.id, pot.prof, str(), false);
      // skugga på skivan, åt höger bort från ljuset
      pixEllipse(ctx, CX + 8, BASE + 3, pr.w * 0.42, 4, 'rgba(30,14,10,.45)');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, pr.left, pr.top, pr.w, pr.h);
      // förhandsvisning: så här blir den bränd
      const prev = half(potCanvasLive(f.id, pot.prof, str(), true));
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(196, 150, 46, 50);
      drawAt(ctx, prev, 219, 196);
      txt(ctx, t('Bränd'), 219, 152, WOOD_TXT, { align: 'center' });
      // verktygen (vänster)
      const tools = [['pensel', ICONS.brush, t('Pensel')], ['rand', ICONS.row, t('Rand')], ['hink', ICONS.bucket, t('Hink')], ['sudd', ICONS.eraser, t('Sudd')]];
      tools.forEach(([id, ic, lab], i) => btn(ctx, 'tool:' + id, 6, 64 + i * 24, 54, 20, lab, { style: tool === id ? 'gold' : 'wood', font: SMALL, icon: ic, sel: tool === id }));
      // beställningen (uppe till vänster)
      const st = stats();
      if (order) {
        const v = VILLAGER[order.who], okMain = st.main === order.glaze, okAcc = !order.accent || st.accent === order.accent;
        txt(ctx, t('Till {0}:', t(v.name)), 6, 24, WOOD_TXT);
        wrap(orderText(order), 120).slice(0, 2).forEach((l, j) => txt(ctx, l, 6, 32 + j * 7, PAPER));
        if (okMain && okAcc) ctx.drawImage(ICONS.check, 6, 48); else ctx.drawImage(ICONS.cross, 6, 48);
        txt(ctx, okMain && okAcc ? t('Färgen stämmer') : t('Fel färg än'), 14, 48, okMain && okAcc ? '#a0f0a0' : '#ffb090');
      } else txt(ctx, t('Fri glasering'), 6, 24, WOOD_TXT);
      // glasyrburkarna (höger)
      const px = 262, py = 24;
      ctx.drawImage(plank(118, 186), px, py);
      txt(ctx, t('Glasyr'), px + 18, py + 6, GOLD, { font: BIG, shadow: '#2a1a12' });
      own.forEach((g, i) => {
        const cx = px + 8 + (i % 3) * 36, cy = py + 20 + ((i / 3) | 0) * 30, id = 'gl:' + i;
        ui.add(id, cx, cy, 34, 28, i);
        const d = ui.pressed === id ? 1 : 0, on = i === gsel;
        if (on) { ctx.fillStyle = GOLD; ctx.fillRect(cx - 1, cy - 1, 36, 30); }
        ctx.fillStyle = '#2a1a12'; ctx.fillRect(cx + d, cy + d, 34, 28);
        // burken
        ctx.fillStyle = '#d8c8b0'; ctx.fillRect(cx + 9 + d, cy + 4 + d, 16, 13); ctx.fillStyle = '#b8a890'; ctx.fillRect(cx + 9 + d, cy + 15 + d, 16, 2);
        ctx.fillStyle = '#' + g.c.toString(16).padStart(6, '0'); ctx.fillRect(cx + 10 + d, cy + 5 + d, 14, 5);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(cx + 11 + d, cy + 5 + d, 3, 1);
        txt(ctx, fit(t(g.name), 32), cx + 17 + d, cy + 20 + d, on ? GOLD : PAPER, { align: 'center' });
      });
      const q = glazeQuality(st);
      txt(ctx, t('Täckning {0} %', Math.round(st.covered * 100)), px + 8, py + 134, PAPER);
      meter(ctx, px + 8, py + 143, 102, 4, q, { col: q >= 0.85 ? '#6ac46a' : GOLD });
      btn(ctx, 'klar', px + 8, py + 152, 102, 24, t('Klar'), { style: 'main', font: BIG, icon: ICONS.check });
      const h0 = hint(s, 'glasyr');
      if (h0) drawClemmie(ctx, 34, 212, tm, h0, 110);
      if (msg && msgT > 0) toast(ctx, msg, 150, 30);
    },
    down(x, y) { const i = cellAt(x, y); if (i >= 0) { painting = true; lastCell = i; paint(i); } },
    move(x, y) { if (!painting || tool === 'hink') return; const i = cellAt(x, y); if (i >= 0 && i !== lastCell) { lastCell = i; paint(i); } },
    up() { painting = false; lastCell = -1; },
    click(r) {
      if (r.id === 'hud:pause') { G.menus.show('pause'); return; }
      if (hudClick(G, r)) return;
      if (r.id.startsWith('tool:')) { tool = r.id.slice(5); play('tick'); }
      else if (r.id.startsWith('gl:')) { gsel = r.data; play('tick'); }
      else if (r.id === 'klar') done();
    },
    key(code) { if (code === 'Enter') done(); if (code === 'Escape') G.menus.show('pause'); },
    _debug: { get cells() { return cells; }, fill(gId) { gsel = own.findIndex((g) => g.id === gId); tool = 'hink'; paint(valid.findIndex(Boolean)); }, done, stats, cellAt },
  };
}
