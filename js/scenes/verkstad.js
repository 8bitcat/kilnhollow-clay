// VERKSTADEN – spelets nav. Till vänster beställningstavlan, i mitten fönstret med torkhyllan och drejskivan med
// Clemmie, till höger ugnen (en lucka per plats, bränner i riktig tid) och hyllan med de färdiga krukorna.
// Nederst: Krukboken, Bygg (verkstadens steg), och Torget. Bränningen är ett eget moment här: stoppa elden i det
// gröna. Allt viktigt nås med ett tryck: en lapp på tavlan startar drejningen av just den krukan.
import { ui, btn, txt, tw, wrap, fit, note, meter, plank, board, band, dim, dot, toast, ICONS, INK, INK_SOFT, GOLD, GOLD_INK, OK_INK, BAD_INK, PAPER, TEAL, CLAY, CREAM, WOOD_TXT, BIG, SMALL } from '../ui.js';
import { workshopBg, drawWheel, kilnBg, kilnDoor, shelfBoard, drawAt, drawStanding, shadow, villagerSprite, pipSprite, stars as drawStars, PAL } from '../art.js';
import { potSprite, miniPot, PATTERN_NAME } from '../pottery.js';
import { FORMS, FORM, GLAZE, VILLAGER, STAGES } from '../data.js';
import { stageOf, stageN, kilnSlots, shelfCap, fireSecs, formOpen, startPot, kilnFree, loadKiln, tick, bestFor, stageReady, needsCredit, takeCredit, bookBonus, galleryOpen, galleryPending, galleryFull, nextReady, rushLeft, clock } from '../state.js';
import { owns } from '../kop.js';
import { drawHud, hudClick, HUD_H } from '../hud.js';
import { hint, drawClemmie } from '../clemmie.js';
import { giftReady } from '../gavor.js';
import { play, music, loop } from '../sound.js';
import { t } from '../i18n.js';

const KX = 264, KY = 26, KW = 116, KH = 88;
const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; };
export const orderText = (o) => o.accent ? t('{0} {1} med {2} rand', t(GLAZE[o.glaze].name), t(FORM[o.form].name).toLowerCase(), t(GLAZE[o.accent].name).toLowerCase())
  : o.pattern ? t('{0} med {1}', t('{0} {1}', t(GLAZE[o.glaze].name), t(FORM[o.form].name).toLowerCase()), t(PATTERN_NAME[o.pattern]).toLowerCase())   // s2
  : t('{0} {1}', t(GLAZE[o.glaze].name), t(FORM[o.form].name).toLowerCase());

export function makeVerkstad(G, opts = {}) {
  const s = G.ensureSave();
  let tm = 0, fire = null, picker = false, msg = '', msgT = 0, perfect = null;
  // a1 (rapporten 18 dec): krukor som åker in i ugnen efter elden och krukor som kommer ut (lucka → blank → hyllan)
  let inAnim = [], outAnim = [];
  const appear = {};   // a5: när varje ny lapp börjar falla
  // a7: det nya steget dyker upp ur ett dammoln med konfetti
  const BUILT_RECT = { 2: [KX, KY, KW, KH], 3: [206, 108, 56, 54], 4: [KX, 112, KW, 40], 5: [4, 150, 114, 22], 6: [266, 172, 112, 24] };   // s8: Tehuset ligger på torget
  let built = opts.built ? { ...opts.built, t: 0, rect: BUILT_RECT[opts.built.n] || [KX, KY, KW, KH], bits: [] } : null;
  if (built) { const [bx, by, bw] = built.rect; built.bits = Array.from({ length: 34 }, (_, i) => ({ x: bx + Math.random() * bw, y: by - 4, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 50, c: ['#3f8f9a', '#e6b84a', '#a8673f', '#fff8ec', '#c0463a'][i % 5] })); play('ugn'); }
  const doorPos = (i) => { const n = kilnSlots(s), dw = n > 3 ? 18 : 22, gap = 5, tot = n * dw + (n - 1) * gap, x0 = Math.round(KX + KW / 2 - tot / 2); return { x: x0 + i * (dw + gap) + (dw >> 1), y: KY + 46 + 25 }; };
  const shelfPos = (j) => { const cap = shelfCap(s); return { x: Math.round(KX + (KW / cap) * (j + 0.5)), y: 146 }; };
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
      play('fel'); G.pulseClay = 2; G.menus.show('lera', { form: formId, after: () => begin(formId, orderId) }); return;   // m7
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

  function drawBuilt(ctx) {
    const [x, y, w, h] = built.rect, t0 = built.t, puff = (cx, cy, r, c) => { ctx.fillStyle = c; for (let dy = -r; dy <= r; dy++) { const hw = Math.floor(Math.sqrt(r * r - dy * dy)); ctx.fillRect(Math.round(cx - hw), Math.round(cy + dy), hw * 2 + 1, 1); } };
    if (t0 < 0.9) {   // dammet: puffar som växer längs kanterna och tunnas ut
      const k = t0 / 0.9, n = 9;
      ctx.globalAlpha = Math.max(0, 1 - k);
      for (let i = 0; i < n; i++) { const px = x + (w * (i + 0.5)) / n, py = y + h - 2 - ((i * 7) % 11), r = Math.round(3 + k * 6 + (i % 3)); puff(ctx, px, py, r, '#a8957c'); puff(ctx, px - 1, py - 1, Math.max(1, r - 2), '#e8d8b8'); }
      if (t0 < 0.35) { ctx.globalAlpha = 1 - t0 / 0.35; ctx.fillStyle = '#e8d8b8'; ctx.fillRect(x, y, w, h); }
      ctx.globalAlpha = 1;
    }
    if (t0 > 0.35) for (const b of built.bits) { ctx.fillStyle = b.c; ctx.fillRect(Math.round(b.x), Math.round(b.y), 2, 2); }
  }
  function drawBoard(ctx) {
    ctx.drawImage(board(112, 124), 4, 24);
    txt(ctx, t('Beställningar'), 60, 27, GOLD, { align: 'center', shadow: '#56321e' });
    // a5 (rapporten 18 dec): nya lappar fästs en i taget – de faller ned på tavlan och nålen sätts när de landat
    G.seenOrders = G.seenOrders || new Set();
    let queue = 0;
    s.orders.forEach((o, i) => {
      if (!G.seenOrders.has(o.id)) { G.seenOrders.add(o.id); appear[o.id] = tm + 0.15 + queue++ * 0.22; if (rushLeft(o) > 0) { say(t('Brådskande! Dubbla mynt om {0} får krukan inom 10 minuter.', t(VILLAGER[o.who].name))); G.st8('bradskande_ny'); } else if (o.pattern && !s.patternSeen) { s.patternSeen = true; G.persist(); say(t('Nytt: mönster! Välj Stämpel när du glaserar.')); G.st8('monster_ny'); } }
      const k = appear[o.id] == null ? 1 : Math.max(0, Math.min(1, (tm - appear[o.id]) / 0.3));
      if (appear[o.id] != null && k >= 1) { delete appear[o.id]; play('tick'); }
      const x = 10, y = 39 + i * 26, w = 100, h = 24, id = 'order:' + i;
      ui.add(id, x, y, w, h, o);
      if (tm < (appear[o.id] ?? 0)) return;
      const d = (ui.pressed === id ? 1 : 0) - Math.round((1 - k) * (1 - k) * 18), ready = bestFor(s, o) >= 0;
      const dx = ui.pressed === id ? 1 : 0;
      const rush = rushLeft(o);
      note(ctx, x + dx, y + d, w, h, { tint: o.special ? 0xfff0a0 : ready ? 0xd8f0b8 : o.wish ? 0xffd8e0 : rush ? 0xffd8b8 : 0xf2e0b8, pinCol: o.special ? '#f6d050' : o.wish ? '#e0607a' : rush ? '#e07a20' : '#c23e3a', pin: k >= 1 });   // s3: önskekrukan är rosa
      const v = VILLAGER[o.who];
      ctx.drawImage(miniPot(o.form, o.glaze, o.accent), x + 2 + dx, y + h - miniPot(o.form, o.glaze, o.accent).height - 1 + d);
      txt(ctx, fit(t(v.name), 58), x + 22 + dx, y + 3 + d, o.special ? GOLD_INK : CLAY);
      wrap(orderText(o), 74).slice(0, 2).forEach((l, j) => txt(ctx, l, x + 22 + dx, y + 10 + j * 6 + d, INK));
      if (o.special) { ctx.drawImage(ICONS.star, x + w - 11 + dx, y + 2 + d); }
      else if (o.wish) { ctx.drawImage(ICONS.hjarta, x + w - 11 + dx, y + 2 + d); txt(ctx, 'x3', x + w - 3 + dx, y + 10 + d, '#c0463a', { align: 'right' }); }   // s3
      else if (rush) { txt(ctx, clock(rush), x + w - 3 + dx, y + 3 + d, '#c0463a', { align: 'right' }); txt(ctx, 'x2', x + w - 3 + dx, y + 10 + d, '#c0463a', { align: 'right' }); }   // s5
      if (ready) ctx.drawImage(ICONS.check, x + w - 11 + dx, y + h - 9 + d);   // (guiden lyser på första lappen, js/guide.js)
    });
  }
  function drawKiln(ctx) {
    const gas = stageN(s) >= 2;
    ui.add('kiln', KX, KY, KW, KH + 2);
    ctx.drawImage(kilnBg(KW, KH, gas), KX, KY);
    const kn = gas ? t('Gasugnen') : t('Vedugnen'), knw = tw(kn) + 12;
    band(ctx, Math.round(KX + KW / 2 - knw / 2), KY + 13, knw, 11);
    txt(ctx, kn, KX + KW / 2, KY + 16, PAPER, { align: 'center', shadow: '#56321e' });
    const n = kilnSlots(s), dw = n > 3 ? 18 : 22, gap = 5, tot = n * dw + (n - 1) * gap, x0 = Math.round(KX + KW / 2 - tot / 2), now = Date.now();
    for (let i = 0; i < n; i++) {
      const k = s.kiln[i], x = x0 + i * (dw + gap), y = KY + 46;
      const done = k && now >= k.end;
      kilnDoor(ctx, x, y, dw, 26, k ? (now - k.start) / (k.end - k.start) : -1, tm, done);
      if (k) {
        const sp = potSprite(k.pot, false, 0.5);
        ctx.globalAlpha = 0.55; ctx.drawImage(sp, Math.round(x + dw / 2 - sp.width / 2), y + 26 - sp.height); ctx.globalAlpha = 1;
        const lab = done ? (s.shelf.length >= shelfCap(s) ? t('Full') : t('Klar')) : fmt(k.end - now);
        band(ctx, x - 3, y - 14, dw + 6, 10);
        txt(ctx, lab, x + dw / 2, y - 12, done ? '#a8d65a' : '#fff0a0', { align: 'center', shadow: '#56321e' });
        meter(ctx, x, y + 28, dw, 2, done ? 1 : (now - k.start) / (k.end - k.start), { col: '#f08a30' });
      }
    }
    // u2/m3 (rapporten 18 dec): ugnen hade ingen knapp. När en kruka torkar och en plats är ledig visas «Bränn», som pulserar
    if (s.rack.length && kilnFree(s) >= 0 && !fire && G.menus.open !== 'guide') {
      const on = Math.sin(tm * 5) > 0;
      btn(ctx, 'kiln', KX + KW / 2 - 32, KY + 80, 64, 20, t('Bränn'), { style: 'red', font: BIG, icon: ICONS.flame, sel: on });
    }
    // a1: in i ugnen (från fönstret till luckan) och ut (luckan → matt till blank med glitter → hyllan)
    for (const a of inAnim) {
      const k = Math.min(1, a.t / 0.4), d = doorPos(a.slot), sp = potSprite(a.pot, false, 0.5);
      drawAt(ctx, sp, Math.round(166 + (d.x - 166) * k), Math.round(82 + (d.y - 82) * k - Math.sin(k * Math.PI) * 18));
    }
    for (const a of outAnim) {
      const d = doorPos(a.slot), j = Math.max(0, s.shelf.indexOf(a.pot)), sh = shelfPos(j);
      let x = d.x, y = d.y;
      if (a.t < 0.35) y = d.y - 2 + Math.round((a.t / 0.35) * 6);                       // glider ut ur luckan
      else if (a.t < 0.95) y = d.y + 4;                                                 // står framför ugnen och blir blank
      else { const k = Math.min(1, (a.t - 0.95) / 0.6); x = d.x + (sh.x - d.x) * k; y = d.y + 4 + (sh.y - d.y - 4) * k - Math.sin(k * Math.PI) * 14; }
      const shine = Math.max(0, Math.min(1, (a.t - 0.35) / 0.45));
      shadow(ctx, Math.round(x), Math.round(y), 4, 2);
      ctx.globalAlpha = 1 - shine; drawAt(ctx, potSprite(a.pot, false, 0.5), Math.round(x), Math.round(y));
      ctx.globalAlpha = shine; drawAt(ctx, potSprite(a.pot, true, 0.5), Math.round(x), Math.round(y)); ctx.globalAlpha = 1;
      if (a.t > 0.45 && a.t < 1.1) for (let g = 0; g < 4; g++) {                       // glitter: små kors som blinkar
        const ph = (a.t * 6 + g * 0.37) % 1; if (ph > 0.5) continue;
        const gx = Math.round(x - 6 + ((g * 7 + Math.floor(a.t * 3) * 5) % 13)), gy = Math.round(y - 4 - ((g * 5 + Math.floor(a.t * 3) * 3) % 12));
        ctx.fillStyle = '#fff8ec'; ctx.fillRect(gx, gy - 1, 1, 3); ctx.fillRect(gx - 1, gy, 3, 1);
      }
    }
    // rök ur skorstenen när något bränns
    if (s.kiln.some((k) => k && now < k.end)) for (let i = 0; i < 4; i++) { const py = KY - ((tm * 12 + i * 7) % 26); const sz = (KY - py) > 12 ? 4 : 3; ctx.fillStyle = (KY - py) > 18 ? 'rgba(240,228,204,.45)' : 'rgba(240,228,204,.8)'; ctx.fillRect(KX + KW / 2 - 2 + Math.round(Math.sin(tm * 2 + i) * 3), Math.round(py), sz, sz - 1); }
  }
  function drawShelf(ctx) {
    const cap = shelfCap(s), y = 146, w = KW;
    ui.add('shelf', KX, 112, w, 38);
    shelfBoard(ctx, KX, y, w);
    const step = w / cap;
    for (let i = 0; i < cap; i++) {
      const p = s.shelf[i], cx = Math.round(KX + step * (i + 0.5));
      if (!p || outAnim.some((a) => a.pot === p)) { ctx.fillStyle = 'rgba(30,26,20,.26)'; ctx.fillRect(cx - 4, y - 1, 8, 1); continue; }
      drawStanding(ctx, potSprite(p, true, 0.5), cx, y);
    }
    const full = s.shelf.length >= cap;
    txt(ctx, t('Hyllan {0}/{1}', s.shelf.length, cap), KX + w, y + 7, full ? '#ff9a84' : WOOD_TXT, { align: 'right', shadow: '#56321e' });
  }
  function drawRack(ctx) {
    // torkhyllan = fönsterbänken: glaserade krukor som väntar på ugnen
    s.rack.forEach((p, i) => drawStanding(ctx, potSprite(p, false, 0.5), 166 + i * 26, 82));
    if (s.rack.length) { const w = tw(t('Torkar')) + 10; band(ctx, 192 - (w >> 1), 33, w, 10); txt(ctx, t('Torkar'), 192, 35, PAPER, { align: 'center', shadow: '#56321e' }); }
  }
  function drawFire(ctx) {
    dim(ctx, 0.55);
    const w = 260, h = 118, x = 62, y = 50;
    ctx.drawImage(plank(w, h), x, y);
    txt(ctx, t('Bränning'), x + 18, y + 6, GOLD, { font: BIG, shadow: '#56321e' });
    txt(ctx, t('Stoppa elden när visaren är i det gröna!'), x + w / 2, y + 24, INK, { align: 'center' });
    const bx = x + 20, by = y + 40, bw = w - 40, bh = 14;
    // termometern: platta färgfält från svalt (blått) till varmt (rött), den gröna zonen och visaren
    ctx.fillStyle = '#56321e'; ctx.fillRect(bx - 2, by - 1, bw + 4, bh + 2); ctx.fillRect(bx - 1, by - 2, bw + 2, bh + 4);
    const HEAT = ['#3e9ad0', '#6cc4e4', '#a8e4f0', '#fff0a0', '#f6d050', '#e8604c', '#c23e3a'];
    for (let i = 0; i < bw; i++) { ctx.fillStyle = HEAT[Math.min(HEAT.length - 1, Math.floor((i / bw) * HEAT.length))]; ctx.fillRect(bx + i, by, 1, bh); }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(bx, by, bw, 2); ctx.fillStyle = 'rgba(30,26,20,.25)'; ctx.fillRect(bx, by + bh - 2, bw, 2);
    const zx = Math.round(bx + (fire.c - fire.w / 2) * bw), zw = Math.round(fire.w * bw);
    ctx.fillStyle = '#67a63e'; ctx.fillRect(zx, by, zw, bh); ctx.fillStyle = '#86c04a'; ctx.fillRect(zx, by, zw, 2); ctx.fillStyle = '#4c8a36'; ctx.fillRect(zx, by + bh - 2, zw, 2);
    ctx.fillStyle = '#a8d65a'; ctx.fillRect(zx, by - 2, 1, bh + 4); ctx.fillRect(zx + zw - 1, by - 2, 1, bh + 4);
    const p = fire.res ? fire.res.p : needle(fire.t), nx = Math.round(bx + p * bw);
    ctx.fillStyle = '#3a2420'; ctx.fillRect(nx - 2, by - 5, 5, bh + 10);
    ctx.fillStyle = '#fff8ec'; ctx.fillRect(nx - 1, by - 4, 3, bh + 8);
    ctx.fillStyle = '#d8c8ac'; ctx.fillRect(nx + 1, by - 4, 1, bh + 8);
    txt(ctx, t('Svalt'), bx, by + bh + 5, '#2a70b0'); txt(ctx, t('Varmt'), bx + bw, by + bh + 5, '#c23e3a', { align: 'right' });
    drawStanding(ctx, potSprite(fire.pot, false, 0.5), x + 32, y + h - 9);
    if (fire.res) txt(ctx, fire.res.label, x + w / 2, y + 86, fire.res.mult > 1.05 ? OK_INK : fire.res.mult >= 1 ? GOLD_INK : BAD_INK, { font: BIG, align: 'center' });
    else btn(ctx, 'fire:stop', x + 70, y + 78, 140, 26, t('Stoppa elden'), { style: 'red', font: BIG, icon: ICONS.flame });
  }
  function drawPicker(ctx) {
    dim(ctx, 0.6);
    // s8: nio former → tre rader med lägre kort
    const rows = Math.ceil(FORMS.length / 3), ch = rows > 2 ? 42 : 56, w = 330, h = 24 + rows * (ch + 4) + 2, x = 27, y = Math.max(20, (216 - h) >> 1);
    ctx.drawImage(plank(w, h), x, y);
    txt(ctx, t('Vad ska du dreja?'), x + 18, y + 6, GOLD, { font: BIG, shadow: '#56321e' });
    btn(ctx, 'pick:close', x + w - 20, y + 3, 15, 13, '', { style: 'paper', icon: ICONS.cross });
    FORMS.forEach((f, i) => {
      const cx = x + 10 + (i % 3) * 104, cy = y + 24 + ((i / 3) | 0) * (ch + 4), open = formOpen(s, f.id), id = 'pick:' + f.id;
      if (open) ui.add(id, cx, cy, 100, ch, f.id); else ui.add('pick:locked', cx, cy, 100, ch, f.id);
      const d = ui.pressed === id ? 1 : 0;
      note(ctx, cx + d, cy + d, 100, ch, { tint: open ? 0xf2e0b8 : 0xc8bca8, pin: false });
      const ic = miniPot(f.id, null, null, false);
      ctx.drawImage(ic, cx + 15 - (ic.width >> 1) + d, cy + ch - 6 - ic.height + d);
      txt(ctx, t(f.name), cx + 30 + d, cy + 6 + d, open ? INK : '#7a6a58', { font: BIG });
      if (open) {
        ctx.drawImage(ICONS.clay, cx + 30 + d, cy + 20 + d); txt(ctx, t('{0} lera', f.clay), cx + 42 + d, cy + 22 + d, s.clay >= f.clay ? INK : BAD_INK);
        ctx.drawImage(ICONS.coin, cx + 30 + d, cy + 32 + d); txt(ctx, t('ca {0}', f.base), cx + 42 + d, cy + 34 + d, INK);
      } else { ctx.drawImage(ICONS.lock, cx + 30 + d, cy + 18 + d); wrap(t('Låses upp i {0}', t(STAGES[f.stage - 1].name)), 64).slice(0, ch > 50 ? 3 : 2).forEach((l, j) => txt(ctx, l, cx + 30 + d, cy + (ch > 50 ? 30 : 27) + j * 7 + d, '#5a4a3a')); }
    });
  }

  return {
    name: 'verkstad',
    update(dt) {
      tm += dt; if (msgT > 0) msgT -= dt;
      const before = s.kiln.map((k) => k?.pot || null);
      const r = tick(s);
      before.forEach((p, i) => { if (p && !s.kiln[i] && s.shelf.includes(p)) { outAnim.push({ pot: p, slot: i, t: 0 }); if ((p.q || 0) >= 0.9 && s.shareDay !== s.day && s.tut >= 99) perfect = p; } });
      // s4: en perfekt kruka (minst 90 %) får sin egen ruta med «Dela bilden», högst en gång per speldag
      if (perfect && !G.menus.open && !G.butik.open && !fire && !picker && outAnim.every((a) => a.t > 1.2)) { s.shareDay = s.day; G.persist(); G.st8('perfekt_kruka'); G.menus.show('perfekt', { pot: perfect }); perfect = null; }
      if (built) {
        built.t += dt;
        if (built.t > 0.35) for (const b of built.bits) { b.vy += 120 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
        if (built.t >= 1.5 && !built.shown) { built.shown = true; G.menus.show('reward', built.reward); }
        if (built.t > 2.6) built = null;
      }
      for (const a of inAnim) a.t += dt; inAnim = inAnim.filter((a) => a.t < 0.45);
      for (const a of outAnim) a.t += dt; outAnim = outAnim.filter((a) => a.t < 1.6);
      if (r.fired || r.pip) {
        play('klar'); G.persist();
        if (s.newPage) { const k = s.newPage; s.newPage = null; say(t('Ny sida i krukboken!')); const b = bookBonus(s); if (b) setTimeout(() => G.menus.show('reward', { title: t('Krukboken'), lines: [t('{0} sidor fyllda!', Object.keys(s.book).length), t('+{0} mynt', b)] }), 600); G.persist(); void k; }
      }
      if (fire) {
        if (!fire.res) fire.t += dt;
        else if ((fire.resT -= dt) <= 0) {
          const pot = s.rack.shift(), slot = kilnFree(s);
          loadKiln(s, pot, fire.res.mult);
          if (slot >= 0) inAnim.push({ pot, slot, t: 0 });
          G.st8('ugn_' + Math.min(s.fires, 3));
          fire = null; loop('eld', 0); G.persist(); play('ugn');
        }
      }
      // startpaketet: p5 (rapporten 18 dec) visar det på torget efter en lyckad leverans dag 3–4; här bara som reserv dag 5
      if (!fire && !picker && !G.menus.open && !G.butik.open && s.day >= 5 && !s.starterOffered && !owns('starter') && !owns('keys')) {
        s.starterOffered = Date.now(); G.persist(); G.menus.show('offer', { k: 'starter' });
      }
    },
    draw(ctx) {
      ctx.drawImage(workshopBg(), 0, 0);
      drawHud(ctx, s, G);
      drawBoard(ctx);
      drawRack(ctx);
      drawWheel(ctx, 192, 124, 32, tm, 0.25);
      if (stageN(s) >= 3) {
        // s7: ett tryck på Pip öppnar lärlingsrutan (lär upp Pip)
        ui.add('pip', 220, 126, 38, 32);
        const pd = ui.pressed === 'pip' ? 1 : 0;
        drawWheel(ctx, 244, 136, 14, tm, 1.2); drawStanding(ctx, pipSprite(tm), 234, 158 + pd);
        if (!s.pipSeen) dot(ctx, 242, 124, tm);
      }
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
      if (giftReady()) { btn(ctx, 'gava', 150, 185, 86, 18, t('Dagens gåva'), { style: 'clay', font: SMALL, icon: ICONS.gift }); dot(ctx, 230, 182, tm); }   // u2: 18 hög (förut 14)
      if (built) drawBuilt(ctx);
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
      else if (id === 'pip') { if (!s.pipSeen) { s.pipSeen = 1; G.persist(); } G.st8('pip_oppnad'); G.menus.show('pip'); }
    },
    key(code) {
      if (code === 'Escape') { if (picker) picker = false; else G.menus.show('pause'); }
      if (fire && (code === 'Space' || code === 'Enter')) stopFire();
    },
    get _fire() { return fire; },   // guiden tystnar medan elden brinner
    _debug: { get fire() { return fire; }, stopFire, begin, tapKiln, get picker() { return picker; } },
  };
}
