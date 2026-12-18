// STARTSKÄRMEN: dalgången Kilnhollow i morgonljus, verkstaden med rök ur skorstenen och Clemmie på stigen.
// Allt med ett tryck: Spela/Fortsätt (stor), dagens gåva (med prick och svit), butiken, verkstadens steg,
// inställningarna och «Fler spel». Första starten går rakt in i verkstaden.
import { ui, btn, txt, wrap, fit, note, meter, dot, ICONS, INK, INK_SOFT, GOLD, PAPER, CLAY, WOOD_TXT, BIG, SMALL } from '../ui.js';
import { valleyBg, drawAt, drawStanding, logo, clemmieSprite, villagerSprite } from '../art.js';
import { formIcon } from '../pottery.js';
import { STAGES, VILLAGER } from '../data.js';
import { stageN, stageReady, bookCount, bookTotal, lastReady, kilnBusy } from '../state.js';
import { giftReady, streakNow, gv } from '../gavor.js';
import { streakBadge } from '../menus.js';
import { play, music } from '../sound.js';
import { t } from '../i18n.js';
import { VERSION } from '../config.js';
import { gcState, gcShow } from '../gamecenter.js';
import { hasEvent, eventInfo, kortDatum, ev, giftOpen, EV_GOAL, EV_DAYS, TYP, snow } from '../handelse.js';

export function makeStart(G) {
  let tm = 0;
  music('start');
  function progressCard(ctx, x, y) {
    const s = G.save;
    ui.add('prog', x, y, 104, 56);
    const d = ui.pressed === 'prog' ? 1 : 0;
    note(ctx, x + d, y + d, 104, 56, { tint: 0xf1e2c8 });
    const n = s ? stageN(s) : 1;
    txt(ctx, t('Verkstaden {0} av {1}', n, STAGES.length), x + 6 + d, y + 6 + d, CLAY);
    txt(ctx, fit(t(STAGES[n - 1].name), 92), x + 6 + d, y + 14 + d, INK, { font: BIG });
    for (let i = 0; i < STAGES.length; i++) { ctx.fillStyle = '#56321e'; ctx.fillRect(x + 6 + i * 19 + d, y + 26 + d, 17, 5); ctx.fillStyle = i < n ? '#67a63e' : '#e0c890'; ctx.fillRect(x + 7 + i * 19 + d, y + 27 + d, 15, 3); ctx.fillStyle = i < n ? '#86c04a' : '#f2e0b8'; ctx.fillRect(x + 7 + i * 19 + d, y + 27 + d, 15, 1); }
    const r = s && stageReady(s);
    if (r) { txt(ctx, fit(t('Nästa: {0}', t(r.stage.name)), 92), x + 6 + d, y + 36 + d, INK_SOFT); meter(ctx, x + 6 + d, y + 45 + d, 92, 3, Math.min(s.coins / r.stage.cost, s.stars / r.stage.stars)); }
    else if (s) { txt(ctx, t('Krukboken {0}/{1}', bookCount(s), bookTotal(s)), x + 6 + d, y + 36 + d, INK_SOFT); meter(ctx, x + 6 + d, y + 45 + d, 92, 3, bookCount(s) / bookTotal(s)); }
    else txt(ctx, t('Nästa: {0}', t(STAGES[1].name)), x + 6 + d, y + 36 + d, INK_SOFT);
  }
  // vintermarknaden (handelse.js): kort till höger med datum och dagens uppdrag, ett tryck öppnar rutan
  function eventCard(ctx, x, y) {
    const s = G.save, H = eventInfo();
    ui.add('event', x, y, 104, 56);
    const d = ui.pressed === 'event' ? 1 : 0;
    const T = TYP();   // s1: vinter, vår eller helg
    note(ctx, x + d, y + d, 104, 56, { tint: T.tint });
    ctx.drawImage(ICONS[T.ikon], x + 6 + d, y + 6 + d);
    txt(ctx, fit(t(T.namn), 82), x + 17 + d, y + 6 + d, T.col);
    txt(ctx, `${kortDatum(H.fran)} - ${kortDatum(H.till)}`, x + 6 + d, y + 16 + d, INK_SOFT);
    const e = s ? ev(s) : { n: 0, done: false, days: 0 };
    txt(ctx, fit(e.done ? t('Klart i dag!') : t('Lämna {0} krukor', EV_GOAL), 92), x + 6 + d, y + 27 + d, INK);
    meter(ctx, x + 6 + d, y + 37 + d, 92, 3, e.done ? 1 : e.n / EV_GOAL, { col: T.meter });
    txt(ctx, fit(t('Dag {0} av {1}', Math.min(e.days, EV_DAYS), EV_DAYS), 92), x + 6 + d, y + 44 + d, INK_SOFT);
    if (!s || giftOpen(s)) dot(ctx, x + 99, y - 3, tm);
  }
  return {
    name: 'start',
    update(dt) { tm += dt; },
    draw(ctx) {
      ctx.drawImage(valleyBg(), 0, 0);
      // rök ur verkstadens skorsten
      for (let i = 0; i < 5; i++) { const up = (tm * 8 + i * 9) % 40, py = 109 - up, sz = up > 20 ? 5 : 4, sx = 155 + Math.round(Math.sin(tm + i) * 2 + up * 0.25); ctx.fillStyle = up > 26 ? 'rgba(255,248,236,.5)' : '#f0e4cc'; ctx.fillRect(sx, Math.round(py), sz, sz - 1); ctx.fillStyle = up > 26 ? 'rgba(255,255,255,.4)' : '#fff8ec'; ctx.fillRect(sx, Math.round(py), sz - 1, 1); }
      // titeln i lersigill-stil
      const lg = logo('KILNHOLLOW');
      ctx.drawImage(lg, 192 - (lg.width >> 1), 8);
      txt(ctx, t('CLAY & KILN'), 192, 38, '#7c4a2a', { font: BIG, align: 'center', shadow: '#fff4dc' });
      txt(ctx, t('Dreja · glasera · bränn · sälj'), 192, 50, INK, { align: 'center' });
      // krukor vid stigen, Clemmie och en bybo
      for (const [f, g, cx, by] of [['vas', 'bla', 232, 172], ['kruka', 'gron', 248, 176], ['skal', 'ockra', 264, 178]]) drawStanding(ctx, formIcon(f, g, true, null, 0.5), cx, by, 0.32);
      drawStanding(ctx, clemmieSprite(tm), 176, 182);
      drawStanding(ctx, villagerSprite(VILLAGER.hilda, tm, 1), 318, 186);
      const s = G.save, has = G.hasSave();
      progressCard(ctx, 6, 62);
      if (hasEvent()) eventCard(ctx, 274, 62);
      if (s && kilnBusy(s)) { const left = Math.max(0, Math.ceil((lastReady(s) - Date.now()) / 1000)); note(ctx, 6, 124, 104, 18, { tint: 0xffe0b0, pin: false }); ctx.drawImage(ICONS.flame, 9, 128); txt(ctx, left ? t('Ugnen bränner {0}:{1}', (left / 60) | 0, String(left % 60).padStart(2, '0')) : t('Krukorna är klara!'), 20, 130, INK); }
      btn(ctx, 'play', 126, 186, 132, 26, has ? t('Fortsätt') : t('Spela'), { style: 'main', font: BIG, icon: ICONS.arrow, sub: has ? t('Dag {0}', s.day) : null });
      btn(ctx, 'gift', 6, 190, 92, 22, t('Dagens gåva'), { style: 'clay', font: SMALL, icon: ICONS.gift });
      if (giftReady()) dot(ctx, 93, 186, tm);
      streakBadge(ctx, 6, 172, giftReady() ? streakNow() : gv.streak, tm);
      btn(ctx, 'shop', 286, 190, 92, 22, t('Butiken'), { style: 'gold', font: SMALL, icon: ICONS.bag });
      btn(ctx, 'more', 4, 4, 58, 14, t('Fler spel'), { style: 'paper', font: SMALL });
      btn(ctx, 'gear', 362, 4, 18, 14, '', { style: 'paper', icon: ICONS.gear });
      // Game Center (1.1): bara i appen, när Game Center finns – topplistor och prestationer i Apples egen ruta
      if (gcState().available) btn(ctx, 'gamecenter', 340, 4, 18, 14, '', { style: 'paper', icon: ICONS.trophy });
      txt(ctx, VERSION, 380, 22, '#4e6e86', { align: 'right' });
      if (hasEvent()) snow(ctx, tm, { y0: 0, y1: 180, flags: false });   // s1: flaggspelet bara på torget
    },
    click(r) {
      if (r.id === 'play') { play('click'); G.startGame(); }
      else if (r.id === 'gift') G.menus.show('gift');
      else if (r.id === 'shop') G.butik.show('start');
      else if (r.id === 'more') G.menus.show('more');
      else if (r.id === 'gear') G.menus.show('settings');
      else if (r.id === 'gamecenter') { play('click'); G.st8?.('gamecenter'); gcShow('dashboard'); }
      else if (r.id === 'event') { play('click'); G.menus.show('event'); }
      else if (r.id === 'prog') { play('click'); if (G.save) G.goto('bok', { tab: 'bygg' }); else G.startGame(); }
    },
    key(code) { if (code === 'Enter' || code === 'Space') G.startGame(); },
    _debug: {},
  };
}
