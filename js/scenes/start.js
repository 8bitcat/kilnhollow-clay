// STARTSKÄRMEN: dalgången Kilnhollow i morgonljus, verkstaden med rök ur skorstenen och Clemmie på stigen.
// Allt med ett tryck: Spela/Fortsätt (stor), dagens gåva (med prick och svit), butiken, verkstadens steg,
// inställningarna och «Fler spel». Första starten går rakt in i verkstaden.
import { ui, btn, txt, wrap, fit, note, meter, dot, ICONS, INK, GOLD, PAPER, CLAY, WOOD_TXT, BIG, SMALL } from '../ui.js';
import { valleyBg, drawAt, x2, clemmieSprite, villagerSprite } from '../art.js';
import { formIcon } from '../pottery.js';
import { STAGES, VILLAGER } from '../data.js';
import { stageN, stageReady, bookCount, bookTotal, lastReady, kilnBusy } from '../state.js';
import { giftReady, streakNow, gv } from '../gavor.js';
import { streakBadge } from '../menus.js';
import { play, music } from '../sound.js';
import { ctxText } from '../core/floor-pix.js';
import { t } from '../i18n.js';
import { VERSION } from '../config.js';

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
    for (let i = 0; i < STAGES.length; i++) { ctx.fillStyle = INK; ctx.fillRect(x + 6 + i * 19 + d, y + 26 + d, 17, 5); ctx.fillStyle = i < n ? '#3f8f9a' : '#cdbb98'; ctx.fillRect(x + 7 + i * 19 + d, y + 27 + d, 15, 3); }
    const r = s && stageReady(s);
    if (r) { txt(ctx, fit(t('Nästa: {0}', t(r.stage.name)), 92), x + 6 + d, y + 36 + d, '#5a3a26'); meter(ctx, x + 6 + d, y + 45 + d, 92, 3, Math.min(s.coins / r.stage.cost, s.stars / r.stage.stars)); }
    else if (s) { txt(ctx, t('Krukboken {0}/{1}', bookCount(s), bookTotal()), x + 6 + d, y + 36 + d, '#5a3a26'); meter(ctx, x + 6 + d, y + 45 + d, 92, 3, bookCount(s) / bookTotal()); }
    else txt(ctx, t('Nästa: {0}', t(STAGES[1].name)), x + 6 + d, y + 36 + d, '#5a3a26');
  }
  return {
    name: 'start',
    update(dt) { tm += dt; },
    draw(ctx) {
      ctx.drawImage(valleyBg(), 0, 0);
      // rök ur verkstadens skorsten
      for (let i = 0; i < 5; i++) { const py = 76 - ((tm * 8 + i * 9) % 44); ctx.fillStyle = `rgba(240,236,230,${Math.max(0, 0.6 - (76 - py) / 70)})`; ctx.fillRect(124 + Math.round(Math.sin(tm + i) * 3 + (76 - py) * 0.2), Math.round(py), 4, 3); }
      // titeln i lersigill-stil
      const title = 'KILNHOLLOW';
      const w3 = txt(ctx, title, -999, -999, '#000', { font: BIG, scale: 3 });
      ctxText(ctx, BIG, title, 192 - (w3 >> 1) + 2, 16, '#3a2620', 3);
      ctxText(ctx, BIG, title, 192 - (w3 >> 1), 14, '#f6e8cc', 3);
      txt(ctx, t('CLAY & KILN'), 192, 40, '#a8673f', { font: BIG, align: 'center', shadow: '#f6e8cc' });
      txt(ctx, t('Dreja · glasera · bränn · sälj'), 192, 51, '#3a2620', { align: 'center' });
      // krukor vid stigen, Clemmie och en bybo
      ctx.drawImage(formIcon('vas', 'bla'), 214, 140); ctx.drawImage(formIcon('skal', 'ockra'), 246, 162); ctx.drawImage(formIcon('kruka', 'gron'), 180, 160);
      drawAt(ctx, x2(clemmieSprite(tm)), 150, 184);
      drawAt(ctx, x2(villagerSprite(VILLAGER.hilda, tm, 1)), 300, 190);
      const s = G.save, has = G.hasSave();
      progressCard(ctx, 6, 62);
      if (s && kilnBusy(s)) { const left = Math.max(0, Math.ceil((lastReady(s) - Date.now()) / 1000)); note(ctx, 6, 124, 104, 18, { tint: 0xffe0b0, pin: false }); ctx.drawImage(ICONS.flame, 10, 129); txt(ctx, left ? t('Ugnen bränner {0}:{1}', (left / 60) | 0, String(left % 60).padStart(2, '0')) : t('Krukorna är klara!'), 18, 130, INK); }
      btn(ctx, 'play', 126, 186, 132, 26, has ? t('Fortsätt') : t('Spela'), { style: 'main', font: BIG, icon: ICONS.arrow, sub: has ? t('Dag {0}', s.day) : null });
      btn(ctx, 'gift', 6, 190, 92, 22, t('Dagens gåva'), { style: 'clay', font: SMALL, icon: ICONS.gift });
      if (giftReady()) dot(ctx, 93, 186, tm);
      streakBadge(ctx, 6, 172, giftReady() ? streakNow() : gv.streak, tm);
      btn(ctx, 'shop', 286, 190, 92, 22, t('Butiken'), { style: 'gold', font: SMALL, icon: ICONS.bag });
      btn(ctx, 'more', 4, 4, 58, 14, t('Fler spel'), { style: 'paper', font: SMALL });
      btn(ctx, 'gear', 362, 4, 18, 14, '', { style: 'paper', icon: ICONS.gear });
      txt(ctx, VERSION, 380, 22, '#5a4a3a', { align: 'right' });
    },
    click(r) {
      if (r.id === 'play') { play('click'); G.startGame(); }
      else if (r.id === 'gift') G.menus.show('gift');
      else if (r.id === 'shop') G.butik.show('start');
      else if (r.id === 'more') G.menus.show('more');
      else if (r.id === 'gear') G.menus.show('settings');
      else if (r.id === 'prog') { play('click'); if (G.save) G.goto('bok', { tab: 'bygg' }); else G.startGame(); }
    },
    key(code) { if (code === 'Enter' || code === 'Space') G.startGame(); },
    _debug: {},
  };
}
