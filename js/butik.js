// BUTIKEN: köpen i appen på en träbricka med papperslappar. «Mästarens nyckelknippa» (allt) överst och störst,
// sedan Krukmakarens start och Rakuugnen. Öppnas från startskärmen, remsan överst och låsen i spelet.
// Priserna kommer från StoreKit (shop.js), reservpriset i USD. Allt i spelet går också att nå utan köp.
import { ui, btn, txt, tw, wrap, fit, note, dim, plank, band, ICONS, GOLD, INK, INK_SOFT, PAPER, CLAY, WOOD_TXT, BIG, SMALL } from './ui.js';
import { formIcon, miniPot } from './pottery.js';
import { kilnBg } from './art.js';
import { PRODUCTS, ORDER, owns } from './kop.js';
import { buy, restore, priceText, canBuy, hasPrice } from './shop.js';
import { play } from './sound.js';
import { t } from './i18n.js';

function drawIcon(ctx, k, cx, cy) {
  const at = (img, dx, dy) => ctx.drawImage(img, Math.round(cx + dx - img.width / 2), Math.round(cy + dy - img.height / 2));
  if (k === 'starter') { at(ICONS.clay, -12, 6); at(ICONS.clay, -6, 9); at(formIcon('vas', 'seladon', true, null, 0.55), 8, 0); }
  else if (k === 'raku') { const kb = kilnBg(26, 22, false); at(kb, -4, 0); at(miniPot('skal', 'raku', null, true), 6, 12); }
  else if (k === 'keys') {
    // nyckelknippan: tre gamla nycklar på en ring
    const O = '#5a3a14';
    ctx.fillStyle = O; ctx.fillRect(cx - 6, cy - 13, 12, 11); ctx.fillStyle = '#f6d050'; ctx.fillRect(cx - 5, cy - 12, 10, 9); ctx.fillStyle = '#fff0a0'; ctx.fillRect(cx - 5, cy - 12, 10, 1); ctx.fillStyle = O; ctx.fillRect(cx - 2, cy - 9, 4, 4);
    for (const [dx, a, b] of [[-6, '#fff0a0', '#d8a030'], [0, '#f6d050', '#a87020'], [6, '#fff0a0', '#d8a030']]) { ctx.fillStyle = O; ctx.fillRect(cx + dx - 2, cy - 4, 4, 16); ctx.fillRect(cx + dx, cy + 6, 4, 5); ctx.fillStyle = a; ctx.fillRect(cx + dx - 1, cy - 3, 1, 14); ctx.fillStyle = b; ctx.fillRect(cx + dx, cy - 3, 1, 14); ctx.fillRect(cx + dx + 1, cy + 7, 2, 1); ctx.fillRect(cx + dx + 1, cy + 9, 1, 1); }
  }
}

export function makeButik(G) {
  let open = false, busy = false, flash = '', flashT = 0, from = '', mark = '';
  const say = (m) => { flash = m; flashT = 3; };
  function buyBtn(ctx, k, x, y, w, h) {
    const p = PRODUCTS[k];
    if (p.once && owns(k)) btn(ctx, 'shop:owned', x, y, w, h, t('Upplåst'), { style: 'paper', font: SMALL, icon: ICONS.check, disabled: true });
    else if (!canBuy()) btn(ctx, 'shop:web', x, y, w, h, t('Finns i appen'), { style: 'paper', font: SMALL, disabled: true });
    else btn(ctx, 'shop:buy:' + k, x, y, w, h, busy ? '...' : priceText(k), { style: 'gold', font: BIG, data: k, disabled: busy });
  }
  const B = {
    get open() { return open; },
    show(src = '', markId = '') { open = true; from = src; mark = markId; flashT = 0; play('open'); G.st8?.('butik'); if (src) G.st8?.('butik_' + String(src).replace(/[^a-z0-9_]/gi, '').toLowerCase()); },   // p4: varifrån
    hide() { open = false; play('click'); G.scene?.onShopClosed?.(); },
    update(dt) { if (flashT > 0) flashT -= dt; },
    draw(ctx, tm = 0) {
      if (!open) return;
      dim(ctx, 0.6);
      const x = 12, y = 8, w = 360, h = 200;
      ui.add('shop:close', 0, 0, 384, 216); ui.add('shop:block', x, y, w, h);   // u5: tryck utanför stänger
      ui.add('shop:close', x + w - 28, y - 4, 30, 24);
      ctx.drawImage(plank(w, h), x, y);
      txt(ctx, t('Butiken'), x + 18, y + 6, GOLD, { font: BIG, shadow: '#56321e' });
      txt(ctx, t('Allt går också att låsa upp genom att spela.'), x + 70, y + 7, WOOD_TXT, { shadow: '#56321e' });
      btn(ctx, 'shop:close', x + w - 20, y + 3, 15, 13, '', { style: 'paper', icon: ICONS.cross });
      // nyckelknippan: överst och störst
      const pk = PRODUCTS.keys, ay = y + 24, hk = mark === 'keys';
      note(ctx, x + 10, ay, w - 20, 60, { tint: hk ? 0xfff0a0 : 0xf6dca0 });
      drawIcon(ctx, 'keys', x + 34, ay + 30);
      txt(ctx, t(pk.name), x + 58, ay + 8, CLAY, { font: BIG });
      wrap(t(pk.desc), 190).slice(0, 4).forEach((l, j) => txt(ctx, l, x + 58, ay + 20 + j * 8, INK));
      buyBtn(ctx, 'keys', x + w - 94, ay + 20, 80, 20);
      const pase = hasPrice('lerpase');
      ORDER.filter((k) => k !== 'keys').forEach((k, i) => {
        const p = PRODUCTS[k], cx = x + 10 + i * 172, cy = y + 92, cw = 166, ch = pase ? 66 : 82, hl = mark === k;
        note(ctx, cx, cy, cw, ch, { tint: hl ? 0xfff0a0 : 0xf2e0b8 });
        if (hl && ((tm * 3) | 0) % 2) { ctx.fillStyle = '#f6d050'; ctx.fillRect(cx - 2, cy - 2, cw + 4, 1); ctx.fillRect(cx - 2, cy + ch + 1, cw + 4, 1); ctx.fillRect(cx - 2, cy - 2, 1, ch + 4); ctx.fillRect(cx + cw + 1, cy - 2, 1, ch + 4); }
        drawIcon(ctx, k, cx + 24, cy + 28);
        txt(ctx, fit(t(p.name), cw - 54), cx + 50, cy + 8, CLAY, { font: BIG });
        wrap(t(p.desc), cw - 56).slice(0, pase ? 3 : 4).forEach((l, j) => txt(ctx, l, cx + 50, cy + 20 + j * 8, INK));
        buyBtn(ctx, k, cx + cw - 76, cy + ch - 22, 70, 16);
      });
      // p6: lerpåsen som en smal rad under korten (bara när App Store har köpet)
      if (pase) {
        const p = PRODUCTS.lerpase, ry = y + 162, hl = mark === 'lerpase';
        note(ctx, x + 10, ry, w - 20, 17, { tint: hl ? 0xfff0a0 : 0xf2e0b8, pin: false });
        ctx.drawImage(ICONS.clay, x + 16, ry + 5);
        txt(ctx, t(p.name), x + 30, ry + 5, CLAY, { font: BIG });
        txt(ctx, fit(t(p.desc), 150), x + 34 + tw(t(p.name), BIG), ry + 6, INK);
        buyBtn(ctx, 'lerpase', x + w - 86, ry + 1, 70, 15);
      }
      btn(ctx, 'shop:restore', x + 10, y + h - 18, 84, 13, t('Återställ köp'), { style: 'paper', font: SMALL, disabled: busy });
      wrap(pase ? t('Inga prenumerationer. Engångsköpen följer ditt Apple-konto.') : t('Engångsköp - inga prenumerationer. Köpen följer ditt Apple-konto.'), w - 110).slice(0, 2).forEach((l, j, a) => txt(ctx, l, x + 100, y + h - (a.length > 1 ? 18 : 14) + j * 7, INK_SOFT));
      if (flash && flashT > 0) { band(ctx, x + 100, y + h - 33, 170, 13); txt(ctx, fit(flash, 160), x + 185, y + h - 29, PAPER, { align: 'center', shadow: '#56321e' }); }
    },
    async click(r) {
      const id = r.id;
      if (id === 'shop:close') { B.hide(); return; }
      if (id === '__disabled') { if (r.data?.id === 'shop:web') { play('fel'); say(t('Köpen finns i appen i App Store')); } return; }
      if (busy) return;
      if (id.startsWith('shop:buy:')) {
        const k = r.data;
        busy = true; play('click');
        const res = await buy(k);
        busy = false;
        if (res === 'ok') { play('kop'); say(t('Tack! {0} är din', t(PRODUCTS[k].name))); G.onPurchase?.(k); }
        else if (res === 'pending') say(t('Köpet väntar på godkännande'));
        else if (res === 'cancel') say(t('Köpet avbröts'));
        else if (res === 'owned') say(t('Du har redan köpt det'));
        else if (res === 'web') say(t('Köpen finns i appen i App Store'));
        else say(t('Något gick fel. Försök igen.'));
      } else if (id === 'shop:restore') {
        busy = true; play('click');
        const n = await restore(false);
        busy = false;
        if (n === 'web') say(t('Köpen finns i appen i App Store'));
        else if (n === 'error') say(t('Något gick fel. Försök igen.'));
        else if (n > 0) { say(t('{0} köp återställda', n)); G.onPurchase?.(null); }
        else say(t('Inga köp att återställa'));
      }
    },
    key(code) { if (code === 'Escape') B.hide(); },
    _debug: { from: () => from, flash: () => flash, mark: () => mark },
  };
  return B;
}
