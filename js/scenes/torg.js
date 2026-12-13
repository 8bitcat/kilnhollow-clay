// TORGET. Hyllans krukor står på ståndet. Byborna med beställningar står framför med sin önskan i en pratbubbla
// (guldbubbla = dagens specialbeställning). Ett tryck på en bybo lämnar den bästa krukan som passar: mynt,
// stjärnor och dricks flyger upp. Krukor som ingen beställt kan säljas för halva priset. Lerhandlaren Olle säljer
// lera. När tavlan är tom är dagen klar, och nästa dags beställningar kommer.
import { ui, btn, txt, tw, wrap, fit, toast, plank, note, dim, ICONS, INK, GOLD, PAPER, CREAM, WOOD_TXT, BIG, SMALL } from '../ui.js';
import { marketBg, drawStall, drawAt, x2, villagerSprite, animalSprite, bubble, stars as drawStars } from '../art.js';
import { potSprite, half, miniPot } from '../pottery.js';
import { VILLAGER, GLAZE, FORM, CLAY_PACK, CLAY_PRICE } from '../data.js';
import { bestFor, deliver, sellRest, potFits, endDay, priceOf, buyClay, shelfCap } from '../state.js';
import { drawHud, hudClick } from '../hud.js';
import { hint, drawClemmie } from '../clemmie.js';
import { orderText } from './verkstad.js';
import { play, music } from '../sound.js';
import { t } from '../i18n.js';

const THANKS = ['Tack! Precis som jag ville ha den.', 'Så fin! Den får stå i fönstret.', 'Underbart, tack ska du ha!', 'Vilken glans! Tack!', 'Perfekt till kalaset!'];
const MEH = ['Tack, den duger fint.', 'Bra, tack!'];

export function makeTorg(G) {
  const s = G.ensureSave();
  let tm = 0, msg = '', msgT = 0, fx = [], talk = null, summary = null, shake = null;
  const say = (m) => { msg = m; msgT = 2.6; };
  music('torg');

  // byborna står mellan knapparna till vänster och Olle till höger
  const spots = () => { const n = Math.max(1, s.orders.length), w = Math.min(58, 220 / n), x0 = 196 - (w * n) / 2; return s.orders.map((o, i) => ({ o, i, x: Math.round(x0 + w * (i + 0.5)), y: 212 })); };
  function tapVillager(i) {
    const o = s.orders[i];
    const j = bestFor(s, o);
    if (j < 0) { play('fel'); shake = { i, t: 0.4 }; say(t('Du har ingen {0} på hyllan än', orderText(o).toLowerCase())); return; }
    const sp = spots()[i], pot = s.shelf[j];
    const res = deliver(s, i, j);
    if (!res) return;
    play('kassa'); setTimeout(() => play('mynt'), 160);
    fx.push({ pot, x: 120 + (j % 8) * 18, y: 150, tx: sp.x, ty: sp.y - 40, t: 0 });
    fx.push({ text: '+' + res.coins, col: '#fff0a0', x: sp.x, y: sp.y - 50, t: 0, icon: ICONS.coin });
    fx.push({ text: '+' + res.stars, col: '#ffe070', x: sp.x + 14, y: sp.y - 40, t: 0.15, icon: ICONS.star });
    talk = { x: sp.x, y: sp.y - 30, text: t((pot.q >= 0.75 ? THANKS : MEH)[(s.delivered + i) % (pot.q >= 0.75 ? THANKS.length : MEH.length)]), t: 2.4, who: res.who };
    if (res.unlocked) setTimeout(() => G.menus.show('reward', { title: t('Dagens specialbeställning'), lines: [t('Ny glasyr: {0}!', t(GLAZE[res.unlocked].name)), t('+{0} mynt  +{1} stjärnor', res.coins, res.stars)], glaze: res.unlocked }), 900);
    // första leveransen: handledningen är klar, första vinsten och notisfrågan
    if (s.tut < 99) {
      s.tut = 99; G.st8('intro_klar'); G.st8('forsta_vinst');
      G.notisAsk = true;
    }
    if (pot.q >= 0.9) G.happy('perfekt');
    G.persist();
    if (!s.orders.length) setTimeout(() => { summary = endDay(s); G.persist(); play('niva'); G.happy('dag'); G.st8('dag_' + Math.min(summary.day, 7)); }, 1300);
  }

  return {
    name: 'torg',
    update(dt) {
      tm += dt; if (msgT > 0) msgT -= dt;
      for (const f of fx) f.t += dt;
      fx = fx.filter((f) => f.t < 1.4);
      if (talk && (talk.t -= dt) <= 0) talk = null;
      if (shake && (shake.t -= dt) <= 0) shake = null;
      if (G.notisAsk && !G.menus.open && !summary && fx.length === 0) { G.notisAsk = false; G.askNotis(); }
    },
    draw(ctx) {
      ctx.drawImage(marketBg(), 0, 0);
      drawHud(ctx, s, G);
      // ståndet med hyllans krukor
      drawStall(ctx, 96, 104, 180);
      txt(ctx, t('Kilnhollows krukor'), 186, 117, '#3a2620', { align: 'center' });
      s.shelf.forEach((p, j) => {
        const sp = half(potSprite(p, true)), x = 112 + (j % 8) * 20, y = 150;
        const wanted = s.orders.some((o) => potFits(p, o));
        drawAt(ctx, sp, x, y);
        if (wanted) { ctx.fillStyle = '#6ac46a'; ctx.fillRect(x - 1, y + 2, 3, 2); }
      });
      if (!s.shelf.length && !talk) txt(ctx, t('Ståndet är tomt - bränn krukor i ugnen'), 186, 140, '#5a3a26', { align: 'center' });
      // byborna
      for (const sp of spots()) {
        const v = VILLAGER[sp.o.who], dx = shake?.i === sp.i ? Math.round(Math.sin(tm * 60) * 2) : 0;
        const id = 'v:' + sp.i, d = ui.pressed === id ? 1 : 0;
        const img = x2(villagerSprite(v, tm, sp.i));
        const bob = Math.round(Math.sin(tm * 2 + sp.i) * 0.6);
        ui.add(id, sp.x - 16, sp.y - 60, 32, 60, sp.i);
        drawAt(ctx, img, sp.x + dx, sp.y + d + bob);
        const ic = miniPot(sp.o.form, sp.o.glaze, sp.o.accent);
        const nm = fit(t(v.name), Math.min(56, 220 / Math.max(1, s.orders.length)) - 6), iw = Math.max(ic.width, 22, tw(nm));
        const [bx, by] = bubble(ctx, sp.x, sp.y - img.height - 2, iw, ic.height + 8, sp.o.special);
        ctx.drawImage(ic, bx + ((iw - ic.width) >> 1), by);
        txt(ctx, nm, bx + (iw >> 1), by + ic.height + 1, '#5a3a26', { align: 'center' });
        if (sp.o.special) ctx.drawImage(ICONS.star, bx - 6, by - 4);
        if (bestFor(s, sp.o) >= 0 && ((tm * 2) | 0) % 2) ctx.drawImage(ICONS.check, sp.x + 10, sp.y - img.height - 4);
      }
      // lerhandlaren Olle till höger
      const olle = x2(animalSprite('mullvad', 0xd08a3a, (tm % 5) > 4.85));
      drawAt(ctx, olle, 352, 176);
      ctx.fillStyle = '#3a2620'; ctx.fillRect(334, 177, 38, 4); ctx.fillStyle = '#a8673f'; ctx.fillRect(335, 176, 36, 3);
      btn(ctx, 'lera', 320, 184, 60, 24, t('Lera +{0}', CLAY_PACK), { style: 'clay', font: SMALL, icon: ICONS.clay, sub: t('{0} mynt', CLAY_PRICE), disabled: s.coins < CLAY_PRICE });
      // knappar
      btn(ctx, 'hem', 4, 186, 74, 24, t('Verkstan'), { style: 'wood', font: SMALL, icon: ICONS.back });
      const rest = s.shelf.filter((p) => !s.orders.some((o) => potFits(p, o)));
      if (rest.length) btn(ctx, 'salj', 4, 158, 74, 24, t('Sälj {0}', rest.length), { style: 'gold', font: SMALL, icon: ICONS.coin, sub: '+' + rest.reduce((a, p) => a + Math.max(2, Math.round(priceOf(p).coins * 0.5)), 0) });
      // effekter
      for (const f of fx) {
        const k = Math.min(1, f.t / 0.5);
        if (f.pot) { const sp = half(potSprite(f.pot, true)); if (f.t < 0.5) drawAt(ctx, sp, f.x + (f.tx - f.x) * k, f.y + (f.ty - f.y) * k - Math.sin(k * Math.PI) * 20); }
        else if (f.t > 0) { const yy = f.y - f.t * 22; ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4); if (f.icon) ctx.drawImage(f.icon, f.x - 8, yy); txt(ctx, f.text, f.x, yy, f.col, { font: BIG, shadow: '#3a2620' }); ctx.globalAlpha = 1; }
      }
      if (talk) {
        const lines = wrap(talk.text, 90);
        const [bx, by] = bubble(ctx, Math.max(56, Math.min(328, talk.x)), talk.y - 22, 90, lines.length * 7);
        lines.forEach((l, i) => txt(ctx, l, bx, by + i * 7, INK));
      }
      const h0 = hint(s, 'torg');
      if (h0 && !talk) { const lines = wrap(h0, 120); note(ctx, 4, 24, 128, lines.length * 7 + 8, { tint: 0xfff4d0 }); lines.forEach((l, i) => txt(ctx, l, 9, 29 + i * 7, INK)); }
      if (msg && msgT > 0) toast(ctx, msg, 192, 26);
      if (summary) {
        ui.add('sumblock', 0, 0, 384, 216);
        dim(ctx, 0.6);
        const w = 220, hh = 112, x = 82, y = 52;
        ctx.drawImage(plank(w, hh), x, y);
        txt(ctx, t('Dag {0} klar!', summary.day), x + w / 2, y + 8, GOLD, { font: BIG, align: 'center', shadow: '#2a1a12' });
        txt(ctx, t('Alla beställningar är lämnade.'), x + w / 2, y + 24, PAPER, { align: 'center' });
        ctx.drawImage(ICONS.coin, x + 60, y + 38); txt(ctx, '+' + summary.coins, x + 70, y + 38, '#fff0b0', { font: BIG });
        ctx.drawImage(ICONS.star, x + 120, y + 38); txt(ctx, '+' + summary.stars, x + 130, y + 38, '#ffe070', { font: BIG });
        txt(ctx, t('Nya beställningar väntar på tavlan.'), x + w / 2, y + 56, WOOD_TXT, { align: 'center' });
        btn(ctx, 'sum:ok', x + w / 2 - 55, y + hh - 32, 110, 22, t('Till verkstan'), { style: 'main', font: BIG, icon: ICONS.arrow });
      }
    },
    click(r) {
      const id = r.id;
      if (summary) { if (id === 'sum:ok') { summary = null; play('click'); G.goto('verkstad'); } return; }
      if (hudClick(G, r)) return;
      if (id.startsWith('v:')) tapVillager(r.data);
      else if (id === 'hem') { play('click'); G.goto('verkstad'); }
      else if (id === 'salj') { const res = sellRest(s); if (res.n) { play('kassa'); say(t('{0} krukor sålda för {1} mynt', res.n, res.coins)); G.persist(); } }
      else if (id === 'lera') { if (buyClay(s)) { play('mynt'); say(t('+{0} lera', CLAY_PACK)); G.persist(); } }
      else if (id === '__disabled' && r.data?.id === 'lera') { play('fel'); say(t('Lera kostar {0} mynt', CLAY_PRICE)); }
    },
    key(code) { if (code === 'Escape') G.goto('verkstad'); },
    _debug: { tapVillager, get summary() { return summary; } },
  };
}
