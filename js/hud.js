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
  ctx.fillStyle = '#2a1a12'; ctx.fillRect(0, 0, 384, HUD_H);
  ctx.fillStyle = '#4a3020'; ctx.fillRect(0, 1, 384, HUD_H - 3);
  ctx.fillStyle = '#6a4430'; ctx.fillRect(0, 1, 384, 1);
  ctx.fillStyle = INK; ctx.fillRect(0, HUD_H - 2, 384, 2);
  txt(ctx, t('Dag {0}', s.day), 4, 2, GOLD, { font: BIG, shadow: '#1a0e08' });
  txt(ctx, fit(t(stageOf(s).name), 60), 4, 11, WOOD_TXT);
  // mynt, lera (+), stjärnor
  let x = 68;
  ctx.drawImage(ICONS.coin, x, 3); txt(ctx, String(Math.floor(s.coins)), x + 8, 3, '#fff0b0', { font: BIG }); x += 44;
  ctx.drawImage(ICONS.clay, x, 4); txt(ctx, String(s.clay), x + 9, 3, '#f0c8a0', { font: BIG });
  btn(ctx, 'hud:clay', x + 26, 2, 11, 11, '+', { style: 'clay', font: SMALL, data: { pack: CLAY_PACK, price: CLAY_PRICE } }); x += 42;
  ctx.drawImage(ICONS.star, x, 4); txt(ctx, String(s.stars), x + 8, 3, '#ffe9a0', { font: BIG }); x += 34;
  // nästa mål
  const g = nextGoal(s);
  txt(ctx, fit(g.title, 120), x, 2, PAPER);
  if (g.coins) {
    ctx.drawImage(ICONS.coin, x, 10); meter(ctx, x + 7, 11, 44, 3, g.coins[0] / g.coins[1], { col: '#e6b84a' });
    ctx.drawImage(ICONS.star, x + 56, 10); meter(ctx, x + 63, 11, 44, 3, g.stars[0] / g.stars[1], { col: '#e6b84a' });
  } else meter(ctx, x, 11, 108, 3, g.book);
  btn(ctx, 'hud:shop', 346, 1, 17, 15, '', { style: 'paper', icon: ICONS.bag });
  btn(ctx, pause ? 'hud:pause' : 'hud:gear', 366, 1, 17, 15, '', { style: pause ? 'wood' : 'paper', icon: pause ? ICONS.pause : ICONS.gear });
}
export function hudClick(G, r) {
  const id = r.id;
  if (id === 'hud:shop') { G.butik.show('hud'); return true; }
  if (id === 'hud:gear') { G.menus.show('settings'); return true; }
  if (id === 'hud:pause') { G.menus.show('pause'); return true; }
  if (id === 'hud:clay') { G.buyClay(); return true; }
  return false;
}
