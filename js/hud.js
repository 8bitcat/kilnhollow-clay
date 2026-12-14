// Remsan överst (18 px), en mörk ekbjälke: dagen, mynten, leran (med + för att köpa), stjärnorna, nästa mål med
// mätare och knapparna för butiken och inställningarna/pausen. Progressionen syns alltid.
import { txt, meter, btn, fit, ICONS, INK, GOLD, PAPER, WOOD_TXT, BIG, SMALL } from './ui.js';
import { stageOf, stageReady, bookCount, bookTotal } from './state.js';
import { CLAY_PACK, CLAY_PRICE } from './data.js';
import { t } from './i18n.js';

export const HUD_H = 18;
export function nextGoal(s) {
  const r = stageReady(s);
  if (r) return { title: t('Nästa: {0}', t(r.stage.name)), coins: [s.coins, r.stage.cost], stars: [s.stars, r.stage.stars] };
  return { title: t('Krukboken {0}/{1}', bookCount(s), bookTotal()), coins: null, stars: null, book: bookCount(s) / bookTotal() };
}
export function drawHud(ctx, s, G, { pause = false } = {}) {
  // träbandet: ljus överkant, en fog i mitten, mörk underkant och en platt skugga under
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  R(0, 0, 384, HUD_H, '#a46a3a'); R(0, 0, 384, 1, '#c98e52'); R(0, 1, 384, 1, '#b67c46'); R(0, 15, 384, 1, '#7c4a2a'); R(0, 16, 384, 1, '#56321e');
  R(0, 17, 384, 1, 'rgba(30,26,20,.35)');
  R(63, 2, 1, 13, '#7c4a2a'); R(64, 2, 1, 13, '#c98e52');
  txt(ctx, t('Dag {0}', s.day), 4, 2, GOLD, { font: BIG, shadow: '#56321e' });
  txt(ctx, fit(t(stageOf(s).name), 58), 4, 11, WOOD_TXT);
  // mynt, lera (+), stjärnor
  let x = 67;
  ctx.drawImage(ICONS.coin, x, 3); txt(ctx, String(Math.floor(s.coins)), x + 11, 4, '#fff4dc', { font: BIG, shadow: '#56321e' }); x += 46;
  ctx.drawImage(ICONS.clay, x, 4); txt(ctx, String(s.clay), x + 12, 4, '#fff4dc', { font: BIG, shadow: '#56321e' });
  btn(ctx, 'hud:clay', x + 31, 2, 12, 13, '+', { style: 'clay', font: SMALL, data: { pack: CLAY_PACK, price: CLAY_PRICE } }); x += 49;
  ctx.drawImage(ICONS.star, x, 3); txt(ctx, String(s.stars), x + 11, 4, '#fff4dc', { font: BIG, shadow: '#56321e' }); x += 34;
  // nästa mål
  const g = nextGoal(s);
  txt(ctx, fit(g.title, 118), x, 2, PAPER, { shadow: '#56321e' });
  if (g.coins) {
    meter(ctx, x + 1, 11, 52, 3, g.coins[0] / g.coins[1], { col: '#f6d050' });
    meter(ctx, x + 60, 11, 52, 3, g.stars[0] / g.stars[1], { col: '#f6d050' });
  } else meter(ctx, x + 1, 11, 110, 3, g.book);
  btn(ctx, 'hud:shop', 344, 1, 19, 15, '', { style: 'paper', icon: ICONS.bag });
  btn(ctx, pause ? 'hud:pause' : 'hud:gear', 364, 1, 19, 15, '', { style: pause ? 'wood' : 'paper', icon: pause ? ICONS.pause : ICONS.gear });
}
export function hudClick(G, r) {
  const id = r.id;
  if (id === 'hud:shop') { G.butik.show('hud'); return true; }
  if (id === 'hud:gear') { G.menus.show('settings'); return true; }
  if (id === 'hud:pause') { G.menus.show('pause'); return true; }
  if (id === 'hud:clay') { G.buyClay(); return true; }
  return false;
}
