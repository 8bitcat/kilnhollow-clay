// Remsan överst (18 px), en mörk ekbjälke: dagen, mynten, leran (med + för att köpa), stjärnorna, nästa mål med
// mätare och knapparna för butiken och inställningarna/pausen. Progressionen syns alltid.
import { ui, txt, meter, btn, fit, ICONS, INK, GOLD, PAPER, WOOD_TXT, BIG, SMALL } from './ui.js';
import { stageOf, stageReady, bookCount, bookTotal } from './state.js';
import { CLAY_PACK, CLAY_PRICE } from './data.js';
import { dot } from './ui.js';
import { owns } from './kop.js';
import { t } from './i18n.js';

export const HUD_H = 18;
export function nextGoal(s) {
  const r = stageReady(s);
  if (r) return { title: t('Nästa: {0}', t(r.stage.name)), coins: [s.coins, r.stage.cost], stars: [s.stars, r.stage.stars] };
  return { title: t('Krukboken {0}/{1}', bookCount(s), bookTotal(s)), coins: null, stars: null, book: bookCount(s) / bookTotal(s) };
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
  // a4: siffrorna räknar upp när mynten och stjärnorna från torget kommer fram (G.hudLag), och studsar (G.hudBump)
  const lag = G?.hudLag || {}, now = performance.now(), up = (k) => (G?.hudBump?.[k] > now ? 1 : 0);
  ctx.drawImage(ICONS.coin, x, 3 - up('coins')); txt(ctx, String(Math.floor(s.coins - (lag.coins || 0))), x + 11, 4 - up('coins'), '#fff4dc', { font: BIG, shadow: '#56321e' }); x += 46;
  ctx.drawImage(ICONS.clay, x, 4); txt(ctx, String(s.clay), x + 12, 4, '#fff4dc', { font: BIG, shadow: '#56321e' });
  ui.add('hud:clay', x + 26, 0, 22, 21);   // u2: större tryckyta än knappen
  btn(ctx, 'hud:clay', x + 31, 2, 12, 13, '+', { style: 'clay', font: SMALL, data: { pack: CLAY_PACK, price: CLAY_PRICE } }); x += 49;
  ctx.drawImage(ICONS.star, x, 3 - up('stars')); txt(ctx, String(Math.round(s.stars - (lag.stars || 0))), x + 11, 4 - up('stars'), '#fff4dc', { font: BIG, shadow: '#56321e' }); x += 34;
  // nästa mål
  const g = nextGoal(s);
  // u2 (rapporten 18 dec): mätarna fick ikon och siffror (mynt och stjärnor kvar till nästa steg), och ett tryck öppnar Bygg
  if (G && ['verkstad', 'torg'].includes(G.scene?.name)) ui.add('hud:goal', x - 2, 0, 124, 18);
  txt(ctx, fit(g.title, 118), x, 2, PAPER, { shadow: '#56321e' });
  if (g.coins) {
    let gx = x;
    for (const [ic, [have, need]] of [[ICONS.coinS, g.coins], [ICONS.starS, g.stars]]) {
      const ok = have >= need, lab = Math.floor(Math.min(have, need)) + '/' + need;
      ctx.drawImage(ic, gx, 10); txt(ctx, lab, gx + 7, 10, ok ? '#a8d65a' : '#fff0a0', { shadow: '#56321e' });
      gx += 7 + Math.max(36, lab.length * 4 + 6);
    }
  } else meter(ctx, x + 1, 11, 110, 3, g.book);
  ui.add('hud:shop', 338, 0, 25, 22); ui.add(pause ? 'hud:pause' : 'hud:gear', 363, 0, 21, 22);   // u2: större tryckytor
  btn(ctx, 'hud:shop', 344, 1, 19, 15, '', { style: 'paper', icon: ICONS.bag });
  // p5: påsen får ett märke så länge startpaketet erbjuds (72 timmar)
  if (s.starterOffered && Date.now() - s.starterOffered < 72 * 3600000 && !owns('starter') && !owns('keys')) dot(ctx, 360, 0, performance.now() / 1000);
  btn(ctx, pause ? 'hud:pause' : 'hud:gear', 364, 1, 19, 15, '', { style: pause ? 'wood' : 'paper', icon: pause ? ICONS.pause : ICONS.gear });
}
export function hudClick(G, r) {
  const id = r.id;
  if (id === 'hud:shop') { G.butik.show('hud'); return true; }
  if (id === 'hud:gear') { G.menus.show('settings'); return true; }
  if (id === 'hud:pause') { G.menus.show('pause'); return true; }
  if (id === 'hud:clay') { G.buyClay(); return true; }
  if (id === 'hud:goal') { G.goto('bok', { tab: 'bygg' }); return true; }
  return false;
}
