// VERKSTADEN – spelets nav. Till vänster beställningstavlan, i mitten fönstret med torkhyllan och drejskivan med
// Clemmie, till höger ugnen (en lucka per plats, bränner i riktig tid) och hyllan med de färdiga krukorna.
// Nederst: Krukboken, Bygg (verkstadens steg), och Torget. Bränningen är ett eget moment här: stoppa elden i det
// gröna. Allt viktigt nås med ett tryck: en lapp på tavlan startar drejningen av just den krukan.
import { ui, btn, txt, wrap, fit, note, meter, plank, dim, dot, toast, ICONS, INK, GOLD, PAPER, TEAL, CLAY, CREAM, WOOD_TXT, BIG, SMALL } from '../ui.js';
import { workshopBg, drawWheel, kilnBg, kilnDoor, shelfBoard, drawAt, villagerSprite, pipSprite, stars as drawStars } from '../art.js';
import { potSprite, half, miniPot } from '../pottery.js';
import { FORMS, FORM, GLAZE, VILLAGER, STAGES } from '../data.js';
import { stageOf, stageN, kilnSlots, shelfCap, fireSecs, formOpen, startPot, kilnFree, loadKiln, tick, bestFor, stageReady, needsCredit, takeCredit, bookBonus, galleryOpen, galleryPending, galleryFull, nextReady } from '../state.js';
import { owns } from '../kop.js';
import { drawHud, hudClick, HUD_H } from '../hud.js';
import { hint, drawClemmie } from '../clemmie.js';
import { giftReady } from '../gavor.js';
import { play, music, loop } from '../sound.js';
import { t } from '../i18n.js';

const KX = 264, KY = 26, KW = 116, KH = 88;
const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; };
export const orderText = (o) => o.accent ? t('{0} {1} med {2} rand', t(GLAZE[o.glaze].name), t(FORM[o.form].name).toLowerCase(), t(GLAZE[o.accent].name).toLowerCase()) : t('{0} {1}', t(GLAZE[o.glaze].name), t(FORM[o.form].name).toLowerCase());

export function makeVerkstad(G) {
  const s = G.ensureSave();
  let tm = 0, fire = null, picker = false, msg = '', msgT = 0;
  const say = (m) => { msg = m; msgT = 2.6; };
  music('verkstad');
  loop('eld', 0);

  function startOrder(o) {
    if (bestFor(s, o) >= 0) { play('click'); G.goto('torg'); return; }
    begin(o.form, o.id);
  }
  function begin(formId, orderId = null) {
    const f = FORM[formId];
    if (!formOpen(s, formId)) { play('fel'); say(t('{0} låses upp i {1}', t(f.name), t(STAGES[f.stage - 1].name))); return; }
    if (s.clay < f.clay) {
      if (needsCredit(s) && takeCredit(s)) { G.persist(); play('coin'); say(t('Olle ger dig lite lera på krita')); return; }
      play('fel'); say(t('För lite lera. Köp mer med + uppe vid leran.')); G.pulseClay = 2; return;
    }
    const pot = startPot(s, formId);
    G.work = { pot, order: orderId };
    G.persist(); play('click');
    G.goto('dreja');
  }
  function tapKiln() {
    if (s.rack.length && kilnFree(s) >= 0) {
      const pot = s.rack[0];
      const z = stageOf(s).zone;
      fire = { pot, t: 0, c: 0.55 + ((s.fires * 0.137) % 0.25), w: z, res: null, resT: 0 };
      play('open'); loop('eld', 0.35);
      return;
    }
    if (!s.rack.length) { play('fel'); say(s.kiln.some(Boolean) ? t('Nästa kruka är klar om {0}', fmt(nextReady(s) - Date.now())) : t('Dreja och glasera en kruka först')); return; }
    s.waits = (s.waits || 0) + 1; G.persist();
    play('fel'); say(t('Ugnen är full. Nästa plats är ledig om {0}', fmt(nextReady(s) - Date.now())));
    if (s.waits >= 3 && !owns('raku') && !owns('keys') && !s.rakuOffered) { s.rakuOffered = Date.now(); G.persist(); setTimeout(() => G.menus.show('offer', { k: 'raku' }), 900); }
  }
  function stopFire() {
    if (!fire || fire.res) return;
    const p = needle(fire.t), lo = fire.c - fire.w / 2, hi = fire.c + fire.w / 2;
    let mult, label;
    if (p >= lo && p <= hi) { mult = 1.12; label = t('Perfekt bränning!'); play('perfekt'); }
    else if (p >= lo - 0.08 && p <= hi + 0.08) { mult = 1.0; label = t('Bra bränning'); play('ok'); }
    else { mult = 0.82; label = p < lo ? t('Lite för svalt') : t('Lite för varmt'); play('miss'); }
    fire.res = { mult, label, p }; fire.resT = 1.3;
  }
  const needle = (tt) => 0.5 - 0.5 * Math.cos(tt * 2.3);

  function drawBoard(ctx) {
    ctx.drawImage(plank(112, 124, false), 4, 24);
    ctx.fillStyle = '#5a3a26'; ctx.fillRect(9, 36, 102, 108);
    for (let y = 36; y < 144; y += 2) for (let x = 9 + (y & 2); x < 111; x += 4) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x, y, 1, 1); }
    txt(ctx, t('Beställningar'), 60, 28, GOLD, { align: 'center' });
    s.orders.forEach((o, i) => {
      const x = 10, y = 39 + i * 26, w = 100, h = 24, id = 'order:' + i;
      ui.add(id, x, y, w, h, o);
      const d = ui.pressed === id ? 1 : 0, ready = bestFor(s, o) >= 0;
      note(ctx, x + d, y + d, w, h, { tint: o.special ? 0xfff0b8 : ready ? 0xe0f0d8 : 0xf1e2c8, pinCol: o.special ? '#e6b84a' : '#c0463a' });
      const v = VILLAGER[o.who];
      ctx.drawImage(miniPot(o.form, o.glaze, o.accent), x + 2 + d, y + h - miniPot(o.form, o.glaze, o.accent).height - 1 + d);
      txt(ctx, fit(t(v.name), 58), x + 22 + d, y + 3 + d, o.special ? '#a06010' : CLAY);
      wrap(orderText(o), 74).slice(0, 2).forEach((l, j) => txt(ctx, l, x + 22 + d, y + 10 + j * 6 + d, INK));
      if (o.special) { ctx.drawImage(ICONS.star, x + w - 9 + d, y + 3 + d); }
      if (ready) ctx.drawImage(ICONS.check, x + w - 8 + d, y + h - 7 + d);
      else if (s.tut < 99 && i === 0 && !G.work && !s.rack.length && !s.kiln.some(Boolean) && !s.shelf.length) {
        const on = ((tm * 3) | 0) % 2; if (on) { ctx.fillStyle = GOLD; ctx.fillRect(x - 2, y - 2, w + 4, 1); ctx.fillRect(x - 2, y + h + 1, w + 4, 1); ctx.fillRect(x - 2, y - 2, 1, h + 4); ctx.fillRect(x + w + 1, y - 2, 1, h + 4); }
      }
    });
  }
  function drawKiln(ctx) {
    const gas = stageN(s) >= 2;
    ui.add('kiln', KX, KY, KW, KH + 2);
    ctx.drawImage(kilnBg(KW, KH, gas), KX, KY);
    txt(ctx, gas ? t('Gasugnen') : t('Vedugnen'), KX + KW / 2, KY + 16, '#f6e0c0', { align: 'center', shadow: '#2a1208' });
    const n = kilnSlots(s), dw = n > 3 ? 18 : 22, gap = 5, tot = n * dw + (n - 1) * gap, x0 = Math.round(KX + KW / 2 - tot / 2), now = Date.now();
    for (let i = 0; i < n; i++) {
      const k = s.kiln[i], x = x0 + i * (dw + gap), y = KY + 46;
      const done = k && now >= k.end;
      kilnDoor(ctx, x, y, dw, 26, k ? (now - k.start) / (k.end - k.start) : -1, tm, done);
      if (k) {
        const sp = half(potSprite(k.pot, false));
        ctx.globalAlpha = 0.55; ctx.drawImage(sp, Math.round(x + dw / 2 - sp.width / 2), y + 26 - sp.height); ctx.globalAlpha = 1;
        const lab = done ? (s.shelf.length >= shelfCap(s) ? t('Full') : t('Klar')) : fmt(k.end - now);
        ctx.fillStyle = INK; ctx.fillRect(x - 2, y - 12, dw + 4, 9);
        txt(ctx, lab, x + dw / 2, y - 10, done ? '#a0f0a0' : '#ffd890', { align: 'center' });
        meter(ctx, x, y + 28, dw, 2, done ? 1 : (now - k.start) / (k.end - k.start), { col: '#f08a30' });
      }
    }
    // rök ur skorstenen när något bränns
    if (s.kiln.some((k) => k && now < k.end)) for (let i = 0; i < 4; i++) { const py = KY - ((tm * 12 + i * 7) % 26); ctx.fillStyle = `rgba(220,210,200,${0.5 - (KY - py) / 60})`; ctx.fillRect(KX + KW / 2 - 2 + Math.round(Math.sin(tm * 2 + i) * 3), Math.round(py), 3, 3); }
  }
  function drawShelf(ctx) {
    const cap = shelfCap(s), y = 146, w = KW;
    ui.add('shelf', KX, 112, w, 38);
    shelfBoard(ctx, KX, y, w);
    const step = w / cap;
    for (let i = 0; i < cap; i++) {
      const p = s.shelf[i], cx = Math.round(KX + step * (i + 0.5));
      if (!p) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(cx - 3, y - 2, 6, 2); continue; }
      const sp = half(potSprite(p, true));
      drawAt(ctx, sp, cx, y - 1);
    }
    const full = s.shelf.length >= cap;
    txt(ctx, t('Hyllan {0}/{1}', s.shelf.length, cap), KX + w, y + 6, full ? '#ff9a7a' : WOOD_TXT, { align: 'right' });
  }
  function drawRack(ctx) {
    // torkhyllan = fönsterbänken: glaserade krukor som väntar på ugnen
    s.rack.forEach((p, i) => { const sp = half(potSprite(p, false)); drawAt(ctx, sp, 166 + i * 26, 81); });
    if (s.rack.length) txt(ctx, t('Torkar'), 192, 36, '#3a5a6a', { align: 'center' });
  }
  function drawFire(ctx) {
    dim(ctx, 0.55);
    const w = 260, h = 118, x = 62, y = 50;
    ctx.drawImage(plank(w, h), x, y);
    txt(ctx, t('Bränning'), x + 18, y + 6, GOLD, { font: BIG, shadow: '#2a1a12' });
    txt(ctx, t('Stoppa elden när visaren är i det gröna!'), x + w / 2, y + 22, PAPER, { align: 'center' });
    const bx = x + 20, by = y + 40, bw = w - 40, bh = 14;
    ctx.fillStyle = INK; ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    for (let i = 0; i < bw; i++) { const k = i / bw; ctx.fillStyle = `rgb(${(80 + 175 * k) | 0},${(90 + 60 * Math.sin(k * Math.PI)) | 0},${(160 - 140 * k) | 0})`; ctx.fillRect(bx + i, by, 1, bh); }
    const zx = Math.round(bx + (fire.c - fire.w / 2) * bw), zw = Math.round(fire.w * bw);
    ctx.fillStyle = 'rgba(90,220,110,.75)'; ctx.fillRect(zx, by, zw, bh);
    ctx.fillStyle = '#d8ffd8'; ctx.fillRect(zx, by - 2, 1, bh + 4); ctx.fillRect(zx + zw - 1, by - 2, 1, bh + 4);
    const p = fire.res ? fire.res.p : needle(fire.t), nx = Math.round(bx + p * bw);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(nx - 1, by - 5, 3, bh + 10);
    ctx.fillStyle = INK; ctx.fillRect(nx, by - 4, 1, bh + 8);
    txt(ctx, t('Svalt'), bx, by + bh + 4, '#a0c8e0'); txt(ctx, t('Varmt'), bx + bw, by + bh + 4, '#f0a080', { align: 'right' });
    const sp = half(potSprite(fire.pot, false)); drawAt(ctx, sp, x + 32, y + h - 8);
    if (fire.res) txt(ctx, fire.res.label, x + w / 2, y + 86, fire.res.mult > 1.05 ? '#a0f0a0' : fire.res.mult >= 1 ? GOLD : '#ffb090', { font: BIG, align: 'center', shadow: '#1a0e08' });
    else btn(ctx, 'fire:stop', x + 70, y + 78, 140, 26, t('Stoppa elden'), { style: 'red', font: BIG, icon: ICONS.flame });
  }
  function drawPicker(ctx) {
    dim(ctx, 0.6);
    const w = 330, h = 150, x = 27, y = 36;
    ctx.drawImage(plank(w, h), x, y);
    txt(ctx, t('Vad ska du dreja?'), x + 18, y + 6, GOLD, { font: BIG, shadow: '#2a1a12' });
    btn(ctx, 'pick:close', x + w - 20, y + 4, 15, 13, '', { style: 'paper', icon: ICONS.cross });
    FORMS.forEach((f, i) => {
      const cx = x + 10 + (i % 3) * 104, cy = y + 24 + ((i / 3) | 0) * 60, open = formOpen(s, f.id), id = 'pick:' + f.id;
      if (open) ui.add(id, cx, cy, 100, 56, f.id); else ui.add('pick:locked', cx, cy, 100, 56, f.id);
      const d = ui.pressed === id ? 1 : 0;
      note(ctx, cx + d, cy + d, 100, 56, { tint: open ? 0xf1e2c8 : 0xc8b8a0, pin: false });
      const ic = miniPot(f.id, null, null, false);
      ctx.drawImage(ic, cx + 6 + d, cy + 48 - ic.height + d);
      txt(ctx, t(f.name), cx + 28 + d, cy + 6 + d, open ? INK : '#7a6a58', { font: BIG });
      if (open) {
        ctx.drawImage(ICONS.clay, cx + 28 + d, cy + 20 + d); txt(ctx, t('{0} lera', f.clay), cx + 37 + d, cy + 21 + d, s.clay >= f.clay ? INK : '#c0463a');
        ctx.drawImage(ICONS.coin, cx + 28 + d, cy + 31 + d); txt(ctx, t('ca {0}', f.base), cx + 36 + d, cy + 31 + d, INK);
      } else { ctx.drawImage(ICONS.lock, cx + 28 + d, cy + 20 + d); wrap(t('Låses upp i {0}', t(STAGES[f.stage - 1].name)), 66).forEach((l, j) => txt(ctx, l, cx + 28 + d, cy + 30 + j * 7 + d, '#5a4a3a')); }
    });
  }

  return {
    name: 'verkstad',
    update(dt) {
      tm += dt; if (msgT > 0) msgT -= dt;
      const r = tick(s);
      if (r.fired || r.pip) {
        play('klar'); G.persist();
        if (s.newPage) { const k = s.newPage; s.newPage = null; say(t('Ny sida i krukboken!')); const b = bookBonus(s); if (b) setTimeout(() => G.menus.show('reward', { title: t('Krukboken'), lines: [t('{0} sidor fyllda!', Object.keys(s.book).length), t('+{0} mynt', b)] }), 600); G.persist(); void k; }
      }
      if (fire) {
        if (!fire.res) fire.t += dt;
        else if ((fire.resT -= dt) <= 0) {
          const pot = s.rack.shift();
          loadKiln(s, pot, fire.res.mult);
          G.st8('ugn_' + Math.min(s.fires, 3));
          fire = null; loop('eld', 0); G.persist(); play('ugn');
        }
      }
      // startpaketet erbjuds efter dag 3 (en gång, gäller 72 timmar i butiken)
      if (!fire && !picker && !G.menus.open && !G.butik.open && s.day >= 4 && !s.starterOffered && !owns('starter') && !owns('keys')) {
        s.starterOffered = Date.now(); G.persist(); G.menus.show('offer', { k: 'starter' });
      }
    },
    draw(ctx) {
      ctx.drawImage(workshopBg(), 0, 0);
      drawHud(ctx, s, G);
      drawBoard(ctx);
      drawRack(ctx);
      drawWheel(ctx, 192, 124, 32, tm, 0.25);
      if (stageN(s) >= 3) { drawWheel(ctx, 244, 136, 14, tm, 1.2); drawAt(ctx, pipSprite(tm), 236, 154); }
      drawKiln(ctx);
      drawShelf(ctx);
      // knappar
      btn(ctx, 'dreja', 150, 158, 86, 24, t('Dreja'), { style: 'main', font: BIG, icon: ICONS.hand });
      const can = s.orders.filter((o) => bestFor(s, o) >= 0).length;
      btn(ctx, 'torg', KX, 170, KW, 26, t('Torget'), { style: 'gold', font: BIG, icon: ICONS.arrow, sub: can ? t('{0} kan lämnas', can) : s.shelf.length ? t('{0} att sälja', s.shelf.length) : null });
      btn(ctx, 'bok', 4, 176, 56, 22, t('Krukbok'), { style: 'wood', font: SMALL, icon: ICONS.book });
      btn(ctx, 'bygg', 62, 176, 56, 22, t('Bygg'), { style: 'wood', font: SMALL, icon: ICONS.house });
      const rd = stageReady(s);
      if (rd && rd.cashOk && rd.starsOk) dot(ctx, 112, 173, tm);
      if (galleryOpen(s)) { btn(ctx, 'galleri', 4, 152, 114, 18, t('Galleriet +{0}', galleryPending(s)), { style: 'paper', font: SMALL, icon: ICONS.coin }); if (galleryFull(s)) dot(ctx, 112, 149, tm); }
      if (giftReady()) { btn(ctx, 'gava', 150, 186, 86, 14, t('Dagens gåva'), { style: 'clay', font: SMALL, icon: ICONS.gift }); dot(ctx, 230, 183, tm); }
      // Clemmie bredvid drejskivan, bubblan mellan fönsterbrädan och skivan
      const h = G.menus.open === 'guide' ? null : hint(s, 'verkstad');
      drawClemmie(ctx, 132, 150, tm, h, 152, 112, 190);
      if (msg && msgT > 0) toast(ctx, msg, 192, 202);
      if (picker) { ui.add('pickblock', 0, 0, 384, 216); drawPicker(ctx); }
      if (fire) { ui.add('fireblock', 0, 0, 384, 216); drawFire(ctx); }
    },
    down() { if (fire && !fire.res) stopFire(); },
    downOn(r) { if (fire && (r.id === 'fire:stop' || r.id === 'fireblock')) stopFire(); },
    click(r) {
      const id = r.id;
      if (fire) return;
      if (picker) {
        if (id === 'pick:close' || id === 'pickblock') { picker = false; play('click'); }
        else if (id === 'pick:locked') { play('fel'); const f = FORM[r.data]; say(t('{0} låses upp i {1}', t(f.name), t(STAGES[f.stage - 1].name))); }
        else if (id.startsWith('pick:')) { picker = false; begin(r.data); }
        return;
      }
      if (hudClick(G, r)) return;
      if (id.startsWith('order:')) startOrder(r.data);
      else if (id === 'dreja') { play('open'); picker = true; }
      else if (id === 'kiln') tapKiln();
      else if (id === 'shelf' || id === 'torg') { play('click'); G.goto('torg'); }
      else if (id === 'bok') { play('click'); G.goto('bok', { tab: 'bok' }); }
      else if (id === 'bygg') { play('click'); G.goto('bok', { tab: 'bygg' }); }
      else if (id === 'galleri') { play('click'); G.goto('bok', { tab: 'galleri' }); }
      else if (id === 'gava') G.menus.show('gift');
    },
    key(code) {
      if (code === 'Escape') { if (picker) picker = false; else G.menus.show('pause'); }
      if (fire && (code === 'Space' || code === 'Enter')) stopFire();
    },
    _debug: { get fire() { return fire; }, stopFire, begin, tapKiln, get picker() { return picker; } },
  };
}
