// TORGET. Hyllans krukor står på ståndet. Byborna med beställningar står framför med sin önskan i en pratbubbla
// (guldbubbla = dagens specialbeställning). Ett tryck på en bybo lämnar den bästa krukan som passar: mynt,
// stjärnor och dricks flyger upp. Krukor som ingen beställt kan säljas för halva priset. Lerhandlaren Olle säljer
// lera. När tavlan är tom är dagen klar, och nästa dags beställningar kommer.
import { ui, btn, txt, tw, wrap, fit, toast, plank, note, dim, ICONS, INK, INK_SOFT, GOLD, GOLD_INK, PAPER, CREAM, CLAY, WOOD_TXT, BIG, SMALL } from '../ui.js';
import { marketBg, drawStall, drawAt, drawStanding, villagerSprite, animalSprite, bubble, selout, PAL, stars as drawStars } from '../art.js';
import { potSprite, miniPot } from '../pottery.js';
import { VILLAGER, GLAZE, FORM, CLAY_PACK, CLAY_PRICE } from '../data.js';
import { bestFor, deliver, sellRest, potFits, endDay, priceOf, buyClay, shelfCap, rushLeft, clock, LETTER_GIFT, tehusOpen, tehusPending, collectTehus } from '../state.js';
import { drawHud, hudClick } from '../hud.js';
import { hint, drawClemmie } from '../clemmie.js';
import { orderText } from './verkstad.js';
import { play, music } from '../sound.js';
import { t } from '../i18n.js';
import { guideActive, guideFinish } from '../guide.js';
import { owns } from '../kop.js';
import { hasEvent, onDeliver, snow, ev, EV_GOAL, finalName, TYP, evTyp } from '../handelse.js';

const THANKS = ['Tack! Precis som jag ville ha den.', 'Så fin! Den får stå i fönstret.', 'Underbart, tack ska du ha!', 'Vilken glans! Tack!', 'Perfekt till kalaset!'];
const MEH = ['Tack, den duger fint.', 'Bra, tack!'];

export function makeTorg(G) {
  const s = G.ensureSave();
  let tm = 0, msg = '', msgT = 0, fx = [], talk = null, summary = null, shake = null;
  // a2/a4/a5 (rapporten 18 dec): bybornas synliga x (glider till sin plats), de som går hem med krukan och mynten och
  // stjärnorna som flyger till remsan (G.hudLag håller tillbaka siffran där tills de kommit fram)
  const px = {}, leavers = [], coinsFx = [];
  G.hudLag = { coins: 0, stars: 0 };
  const say = (m) => { msg = m; msgT = 2.6; };
  music('torg');

  // byborna står mellan knapparna till vänster och Olle till höger
  const spots = () => { const n = Math.max(1, s.orders.length), w = Math.min(58, 220 / n), x0 = 196 - (w * n) / 2; return s.orders.map((o, i) => ({ o, i, x: Math.round(x0 + w * (i + 0.5)), y: 212 })); };
  function tapVillager(i) {
    const o = s.orders[i];
    const j = bestFor(s, o);
    if (j < 0) { play('fel'); shake = { i, t: 0.4 }; say(t('Du har ingen {0} på hyllan än', orderText(o).toLowerCase())); return; }
    const sp = spots()[i], pot = s.shelf[j], vx = Math.round(px[o.id] ?? sp.x);
    const res = deliver(s, i, j);
    if (!res) return;
    play('kassa'); setTimeout(() => play('mynt'), 160);
    // a2: bybon står kvar tills krukan landat, hoppar till, tackar och går hem med den. Krukan flyger från sin plats på
    // ståndet (förut 8 bildpunkter fel), och siffrorna stiger rakt över bybon, inte över grannens namn.
    delete px[o.id];
    leavers.push({ who: o.who, i, x: vx, y: sp.y, t: 0, pot, dir: vx < 196 ? -1 : 1 });
    fx.push({ pot, x: 112 + (j % 8) * 20, y: 150, tx: vx, ty: sp.y - 26, t: 0 });
    fx.push({ text: '+' + res.coins, col: '#fff0a0', x: vx + 2, y: sp.y - 66, t: -0.45, icon: ICONS.coin });
    fx.push({ text: '+' + res.stars, col: '#ffe070', x: vx + 2, y: sp.y - 77, t: -0.55, icon: ICONS.star });
    if (res.rush) { fx.push({ text: t('I tid! x2'), col: '#ffb070', x: vx + 2, y: sp.y - 88, t: -0.65 }); G.st8('bradskande_klar'); }   // s5
    // s3: hjärtat stiger över bybon; önskekrukan tackas extra
    fx.push({ text: res.wish ? t('Önskekruka! x3') : '+1', col: '#ff9aa8', x: vx + 2, y: sp.y - (res.rush ? 99 : 88), t: -0.7, icon: ICONS.hjarta });
    if (res.wish) G.st8('van_onskan_klar');
    // a4: mynten och stjärnorna flyger till remsan, som räknar upp och studsar när de kommer fram
    G.hudLag.coins += res.coins; G.hudLag.stars += res.stars;
    const nc = Math.min(6, Math.max(2, Math.round(res.coins / 6))), ns = Math.min(4, Math.max(1, res.stars));
    for (let k = 0; k < nc; k++) coinsFx.push({ kind: 'coins', amt: res.coins / nc, x0: vx - 4 + k * 2, y0: sp.y - 58, x1: 71, y1: 7, t: -0.9 - k * 0.07 });
    for (let k = 0; k < ns; k++) coinsFx.push({ kind: 'stars', amt: res.stars / ns, x0: vx + 4 - k * 2, y0: sp.y - 62, x1: 166, y1: 7, t: -1.05 - k * 0.08 });
    talk = { x: vx, y: sp.y - 30, text: t((pot.q >= 0.75 ? THANKS : MEH)[(s.delivered + i) % (pot.q >= 0.75 ? THANKS.length : MEH.length)]), t: 2.4, who: res.who };
    // u6 (rapporten 18 dec): avslutar leveransen dagen visas specialglasyren och vinteruppdraget i dagens ruta, inte i
    // egna rutor ovanpå den
    const last = !s.orders.length, extras = [];
    if (res.unlocked) {
      if (last) extras.push({ text: t('Ny glasyr: {0}!', t(GLAZE[res.unlocked].name)), glaze: res.unlocked });
      else setTimeout(() => G.menus.show('reward', { title: t('Dagens specialbeställning'), lines: [t('Ny glasyr: {0}!', t(GLAZE[res.unlocked].name)), t('+{0} mynt  +{1} stjärnor', res.coins, res.stars)], glaze: res.unlocked }), 900);
    }
    // första leveransen: handledningen är klar, första vinsten och notisfrågan
    if (guideActive(s)) guideFinish(G);   // u1: guiden är klar när första krukan är lämnad
    if (s.tut < 99) {
      s.tut = 99; G.st8('intro_klar'); G.st8('forsta_vinst');
      G.notisAsk = true;
    }
    if (pot.q >= 0.9) G.happy('perfekt');
    // vintermarknaden: dagens vinteruppdrag (tre krukor) och slutbelöningen efter fem dagar
    const evr = onDeliver(s);
    if (evr) {
      G.st8(evTyp() === 'vinter' ? 'vinter_uppdrag' : evTyp() + '_uppdrag');
      const lines = [t('+{0} mynt  +{1} stjärnor', evr.kr, evr.stars)];
      if (evr.final) lines.push(t('Ny glasyr: {0}!', t(finalName())));
      else if (evr.finalKr) lines.push(t('+{0} mynt', evr.finalKr));
      if (last) {
        extras.push({ text: t(TYP().klart) + ' ' + lines[0], glaze: null, snow: true });
        if (lines[1]) extras.push({ text: lines[1], glaze: evr.final || null, snow: !evr.final });
      } else setTimeout(() => G.menus.show('reward', { title: t(TYP().klart), lines, glaze: evr.final || null }), res.unlocked ? 2600 : 900);
      if (evr.final || evr.finalKr) { G.st8(evTyp() === 'vinter' ? 'vinter_klar' : evTyp() + '_klar'); G.happy('vinter'); }
    }
    // s3: brevet vid fem hjärtan och önskekrukan vid tio
    if (res.letter || res.wishNew) {
      const nm = t(VILLAGER[res.who].name), lines = [];
      if (res.letter) lines.push(t('Tack för alla fina krukor! Här är en liten gåva.'), t('+{0} mynt  +{1} lera', LETTER_GIFT.coins, LETTER_GIFT.clay));
      if (res.wishNew) lines.push(t('Du är min bästa vän i byn. Gör du en önskekruka åt mig?'), t('Den betalar tre gånger så mycket.'));
      G.st8(res.letter ? 'van_brev' : 'van_onskan');
      if (last) extras.push({ text: t('Brev från {0}', nm) + ': ' + lines[lines.length - 1], icon: 'hjarta' });
      else setTimeout(() => G.menus.show('reward', { title: t('Brev från {0}', nm), lines, who: res.who }), 900 + (res.unlocked ? 1700 : 0) + (evr ? 1700 : 0));
    }
    // p5: startpaketet efter en lyckad leverans dag 3–4 (förut hoppade det upp när man gick in i verkstaden dag 4)
    if (!last && s.day >= 3 && pot.q >= 0.6 && !s.starterOffered && !owns('starter') && !owns('keys') && !res.unlocked && !evr) {
      s.starterOffered = Date.now();
      setTimeout(() => { if (!G.menus.open && G.scene?.name === 'torg') G.menus.show('offer', { k: 'starter' }); }, 1800);
    }
    G.persist();
    if (last) setTimeout(() => { summary = { ...endDay(s), extras }; G.persist(); play('niva'); G.happy('dag'); G.st8('dag_' + Math.min(summary.day, 7)); }, 2000);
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
      // a2/a5: byborna glider till sina platser; nya bybor kommer gående från höger
      for (const sp of spots()) {
        if (px[sp.o.id] == null) px[sp.o.id] = tm > 0.3 ? 404 : sp.x;
        px[sp.o.id] += (sp.x - px[sp.o.id]) * Math.min(1, dt * 5);
      }
      for (const l of leavers) l.t += dt;
      for (let k = leavers.length - 1; k >= 0; k--) { const l = leavers[k]; if (l.t > 1.5 && (l.x + l.dir * (l.t - 1.5) * 70 < -20 || l.x + l.dir * (l.t - 1.5) * 70 > 404)) leavers.splice(k, 1); }
      for (const c of coinsFx) c.t += dt;
      for (let k = coinsFx.length - 1; k >= 0; k--) {
        const c = coinsFx[k];
        if (c.t >= 0.55) { G.hudLag[c.kind] = Math.max(0, G.hudLag[c.kind] - c.amt); G.hudBump = { ...(G.hudBump || {}), [c.kind]: performance.now() + 160 }; if (c.kind === 'coins') play('tick'); coinsFx.splice(k, 1); }
      }
    },
    draw(ctx) {
      ctx.drawImage(marketBg(), 0, 0);
      drawHud(ctx, s, G);
      // s8: Tehuset – en skylt på första huset och ett bord med koppar som ångar
      if (tehusOpen(s)) {
        const T = PAL.tra, c6 = (c) => '#' + c.toString(16).padStart(6, '0'), R = (x, y, w, h, c) => { ctx.fillStyle = c6(c); ctx.fillRect(x, y, w, h); };
        const sw = tw(t('Tehuset')) + 8;
        R(31 - (sw >> 1), 74, sw, 11, selout(T[1])); R(32 - (sw >> 1), 75, sw - 2, 9, T[1]); R(32 - (sw >> 1), 75, sw - 2, 1, T[0]);
        txt(ctx, t('Tehuset'), 31, 77, PAPER, { align: 'center', shadow: '#56321e' });
        ctx.fillStyle = 'rgba(30,26,20,.26)'; ctx.fillRect(14, 113, 36, 2);
        R(15, 104, 34, 3, selout(T[2])); R(16, 104, 32, 2, T[1]); R(18, 107, 2, 6, T[3]); R(44, 107, 2, 6, T[3]);
        for (const [cx, g] of [[22, 'bla'], [31, 'ockra'], [40, 'rod']]) {
          const cup = miniPot('mugg', g); ctx.drawImage(cup, cx - (cup.width >> 1), 104 - cup.height);
          const k = (tm * 0.8 + cx * 0.13) % 1; ctx.fillStyle = `rgba(255,248,236,${(0.7 * (1 - k)).toFixed(2)})`; ctx.fillRect(cx + Math.round(Math.sin((tm + cx) * 3)), 96 - Math.round(k * 8), 1, 2);
        }
      }
      // ståndet med hyllans krukor
      drawStall(ctx, 96, 104, 180);
      txt(ctx, fit(t('Kilnhollows krukor'), 116), 186, 117, PAPER, { align: 'center', shadow: '#56321e' });
      s.shelf.forEach((p, j) => {
        const sp = potSprite(p, true, 0.5), x = 112 + (j % 8) * 20, y = 150;
        const wanted = s.orders.some((o) => potFits(p, o));
        drawStanding(ctx, sp, x, y);
        if (wanted) { ctx.fillStyle = '#386c2e'; ctx.fillRect(x - 2, y + 2, 5, 4); ctx.fillStyle = '#86c04a'; ctx.fillRect(x - 1, y + 3, 3, 2); }
      });
      if (!s.shelf.length && !talk) { const m = t('Ståndet är tomt - bränn krukor i ugnen'), w = tw(m) + 10; note(ctx, 186 - (w >> 1), 132, w, 11, { pin: false }); txt(ctx, m, 186, 135, INK, { align: 'center' }); }
      // de som lämnat: står kvar med krukan, hoppar till när den landar och går sedan hem (a2, a3)
      for (const l of leavers) {
        const v = VILLAGER[l.who], img = villagerSprite(v, tm, l.i, true), walk = Math.max(0, l.t - 1.5);
        const x = Math.round(l.x + l.dir * walk * 70), hop = l.t > 0.5 && l.t < 0.8 ? Math.round(Math.sin((l.t - 0.5) / 0.3 * Math.PI) * 4) : 0;
        const step = walk > 0 ? (((walk * 8) | 0) % 2) : 0;
        drawStanding(ctx, img, x, l.y - hop - step);
        if (l.t >= 0.5) { const ps = potSprite(l.pot, true, 0.5); drawAt(ctx, ps, x + l.dir * 6, l.y - 14 - hop - step); }
      }
      // byborna
      for (const sp of spots()) {
        const v = VILLAGER[sp.o.who], dx = (shake?.i === sp.i ? Math.round(Math.sin(tm * 60) * 2) : 0) + Math.round((px[sp.o.id] ?? sp.x) - sp.x);
        const id = 'v:' + sp.i, d = ui.pressed === id ? 1 : 0;
        const img = villagerSprite(v, tm, sp.i), moving = Math.abs(dx) > 2, step = moving ? (((tm * 8) | 0) % 2) : 0;
        ui.add(id, sp.x - 16, sp.y - 60, 32, 60, sp.i);
        drawStanding(ctx, img, sp.x + dx, sp.y + d - step);
        if (moving) continue;   // bubblan kommer när bybon står på sin plats
        const ic = miniPot(sp.o.form, sp.o.glaze, sp.o.accent);
        const nm = fit(t(v.name), Math.min(56, 220 / Math.max(1, s.orders.length)) - 6), iw = Math.max(ic.width, 22, tw(nm));
        const [bx, by] = bubble(ctx, sp.x, sp.y - img.height - 2, iw, ic.height + 8, sp.o.special);
        ctx.drawImage(ic, bx + ((iw - ic.width) >> 1), by);
        txt(ctx, nm, bx + (iw >> 1), by + ic.height + 1, '#5a3a26', { align: 'center' });
        if (sp.o.special) ctx.drawImage(ICONS.star, bx - 8, by - 6);
        // s3: vänskapen – hjärtan i bubblans hörn, önskekrukan med ett stort hjärta
        if (sp.o.wish) ctx.drawImage(ICONS.hjarta, bx - 8, by - 6);
        else {
          const h = s.hearts?.[sp.o.who] || 0;
          if (h) { const m = String(Math.min(h, 99)), hw = ICONS.hjartaS.width, bw = tw(m) + hw + 5, x0 = rushLeft(sp.o) ? bx - 6 - (bw >> 1) : bx + iw + 4 - bw, y0 = rushLeft(sp.o) ? by - 3 : by - 12;
            ctx.fillStyle = '#a8343a'; ctx.fillRect(x0, y0, bw, 9); ctx.fillStyle = '#fff8ec'; ctx.fillRect(x0 + 1, y0 + 1, bw - 2, 7);
            ctx.drawImage(ICONS.hjartaS, x0 + 1, y0 + 9 - ICONS.hjartaS.height); txt(ctx, m, x0 + hw + 2, y0 + 1, '#a8343a'); }
        }
        const rush = rushLeft(sp.o);
        if (rush) { const m = 'x2 ' + clock(rush), mw = tw(m) + 6; ctx.fillStyle = '#c0463a'; ctx.fillRect(bx + (iw >> 1) - (mw >> 1), by - 12, mw, 8); txt(ctx, m, bx + (iw >> 1), by - 11, '#fff8ec', { align: 'center' }); }   // s5
        if (bestFor(s, sp.o) >= 0 && ((tm * 2) | 0) % 2) ctx.drawImage(ICONS.check, sp.x + 9, sp.y - img.height - 4);
      }
      // lerhandlaren Olle till höger
      const olle = animalSprite('mullvad', 0xd08a3a, (tm % 5) > 4.85);
      // Olle står på en lerlåda
      { const T = PAL.tra, c6 = (c) => '#' + c.toString(16).padStart(6, '0'), R = (x, y, w, h, c) => { ctx.fillStyle = c6(c); ctx.fillRect(x, y, w, h); };
        ctx.fillStyle = 'rgba(30,26,20,.26)'; ctx.fillRect(334, 183, 40, 2);
        R(335, 170, 34, 13, selout(T[2])); R(336, 171, 32, 11, T[2]); R(336, 171, 32, 1, T[0]); R(336, 172, 1, 10, T[1]); R(336, 176, 32, 1, T[3]); R(336, 181, 32, 1, T[3]); R(352, 172, 1, 9, T[3]);
        R(340, 166, 24, 5, selout(0xa8673f)); R(341, 166, 22, 4, 0xa8673f); R(341, 166, 22, 1, 0xc8885a); }
      drawAt(ctx, olle, 352, 168);
      if (hasEvent()) {
        snow(ctx, tm, { y0: 14 });
        const T = TYP(), e = ev(s), m = e.done ? t(T.klartIdag) : t(T.status, e.n, EV_GOAL), w = tw(m) + 16;
        note(ctx, 380 - w, 24, w, 12, { tint: e.done ? 0xd8f0c0 : T.tint, pin: false });
        ctx.drawImage(ICONS[T.ikon], 383 - w, 26); txt(ctx, m, 380 - w + 11, 27, INK);
      }
      btn(ctx, 'lera', 320, 184, 60, 24, t('Lera +{0}', CLAY_PACK), { style: 'clay', font: SMALL, icon: ICONS.clay, sub: t('{0} mynt', CLAY_PRICE), disabled: s.coins < CLAY_PRICE });
      // knappar
      btn(ctx, 'hem', 4, 186, 74, 24, t('Verkstan'), { style: 'wood', font: SMALL, icon: ICONS.back });
      if (tehusOpen(s)) { const n = tehusPending(s); btn(ctx, 'tehus', 4, 130, 74, 24, t('Tehuset'), { style: n > 0 ? 'gold' : 'wood', font: SMALL, icon: ICONS.coin, sub: '+' + n, disabled: n < 1 }); }   // s8
      const rest = s.shelf.filter((p) => !s.orders.some((o) => potFits(p, o)));
      if (rest.length) btn(ctx, 'salj', 4, 158, 74, 24, t('Sälj {0}', rest.length), { style: 'gold', font: SMALL, icon: ICONS.coin, sub: '+' + rest.reduce((a, p) => a + Math.max(2, Math.round(priceOf(p).coins * 0.5)), 0) });
      // effekter
      for (const c of coinsFx) {
        if (c.t < 0) continue;
        const k = Math.min(1, c.t / 0.55), e = k * k;
        ctx.drawImage(c.kind === 'coins' ? ICONS.coinS : ICONS.starS, Math.round(c.x0 + (c.x1 - c.x0) * e) - 2, Math.round(c.y0 + (c.y1 - c.y0) * e - Math.sin(k * Math.PI) * 14) - 2);
      }
      for (const f of fx) {
        const k = Math.min(1, f.t / 0.5);
        if (f.pot) { const sp = potSprite(f.pot, true, 0.5); if (f.t >= 0 && f.t < 0.5) drawAt(ctx, sp, Math.round(f.x + (f.tx - f.x) * k), Math.round(f.y + (f.ty - f.y) * k - Math.sin(k * Math.PI) * 20)); }
        else if (f.t > 0) { const yy = Math.round(f.y - f.t * 22); if (f.t < 1.1 || ((f.t * 10) | 0) % 2) { if (f.icon) ctx.drawImage(f.icon, f.x - 11, yy - 1); txt(ctx, f.text, f.x, yy, f.col, { font: BIG, shadow: '#56321e' }); } }
      }
      if (talk) {
        const lines = wrap(talk.text, 90);
        const [bx, by] = bubble(ctx, Math.max(56, Math.min(328, talk.x)), Math.min(talk.y - 22, 84), 90, lines.length * 7);
        lines.forEach((l, i) => txt(ctx, l, bx, by + i * 7, INK));
      }
      const h0 = hint(s, 'torg');
      if (h0 && !talk) { const lines = wrap(h0, 120); note(ctx, 4, 24, 128, lines.length * 7 + 8, { tint: 0xfff4d0 }); lines.forEach((l, i) => txt(ctx, l, 9, 29 + i * 7, INK)); }
      // u4: de tre första dagarna står det vad man gör, så länge någon kan få en kruka
      else if (!h0 && !talk && !summary && s.day <= 3 && !guideActive(s) && s.orders.some((o) => bestFor(s, o) >= 0)) {
        const m = t('Tryck på en bybo som har en bock för att lämna krukan.'), w = tw(m) + 22;
        note(ctx, 192 - (w >> 1), 40, w, 13, { tint: 0xfff4d0, pin: false }); ctx.drawImage(ICONS.check, 192 - (w >> 1) + 5, 43); txt(ctx, m, 192 - (w >> 1) + 15, 44, INK);
      }
      if (msg && msgT > 0) toast(ctx, msg, 192, 26);
      if (summary) {
        ui.add('sumblock', 0, 0, 384, 216);
        dim(ctx, 0.6);
        const ex = summary.extras || [], exH = ex.map((e) => (e.glaze ? miniPot('vas', e.glaze).height + 3 : 12)), exSum = exH.reduce((a, b) => a + b, 0);
        const w = 220, hh = 112 + exSum, x = 82, y = Math.max(20, 52 - (exSum >> 1));
        ctx.drawImage(plank(w, hh), x, y);
        txt(ctx, t('Dag {0} klar!', summary.day), x + w / 2, y + 6, GOLD, { font: BIG, align: 'center', shadow: '#56321e' });
        txt(ctx, t('Alla beställningar är lämnade.'), x + w / 2, y + 26, INK, { align: 'center' });
        ctx.drawImage(ICONS.coin, x + 58, y + 38); txt(ctx, '+' + summary.coins, x + 70, y + 39, GOLD_INK, { font: BIG });
        ctx.drawImage(ICONS.star, x + 118, y + 38); txt(ctx, '+' + summary.stars, x + 130, y + 39, GOLD_INK, { font: BIG });
        let ey = y + 54;
        ex.forEach((e, i) => {
          const yy = ey + ((exH[i] - 7) >> 1); ey += exH[i];
          const ic = e.glaze ? miniPot('vas', e.glaze) : ICONS[e.icon || TYP().ikon] || ICONS.snow, tx = tw(e.text) + ic.width + 4, x0 = x + ((w - tx) >> 1);
          ctx.drawImage(ic, x0, yy + 3 - (ic.height >> 1)); txt(ctx, e.text, x0 + ic.width + 4, yy, CLAY);
        });
        txt(ctx, t('Nya beställningar väntar på tavlan.'), x + w / 2, y + 58 + exSum, INK_SOFT, { align: 'center' });
        btn(ctx, 'sum:ok', x + w / 2 - 55, y + hh - 32, 110, 22, t('Till verkstan'), { style: 'main', font: BIG, icon: ICONS.arrow });
      }
    },
    click(r) {
      const id = r.id;
      if (summary) { if (id === 'sum:ok') { summary = null; play('click'); G.goto('verkstad'); } return; }
      if (hudClick(G, r)) return;
      if (id.startsWith('v:')) tapVillager(r.data);
      else if (id === 'hem') { play('click'); G.goto('verkstad'); }
      else if (id === 'tehus') { const n = collectTehus(s); if (n) { play('kassa'); G.st8('tehus_samla'); G.hudLag.coins += n; for (let k = 0; k < 5; k++) coinsFx.push({ kind: 'coins', amt: n / 5, x0: 41 - k * 2, y0: 130, x1: 71, y1: 7, t: -k * 0.07 }); say(t('+{0} mynt från Tehuset', n)); G.persist(); } }   // s8
      else if (id === 'salj') { const res = sellRest(s); if (res.n) { play('kassa'); say(t('{0} krukor sålda för {1} mynt', res.n, res.coins)); G.persist(); } }
      else if (id === 'lera') { if (buyClay(s)) { play('mynt'); say(t('+{0} lera', CLAY_PACK)); G.persist(); } }
      else if (id === '__disabled' && r.data?.id === 'lera') { play('fel'); say(t('Lera kostar {0} mynt', CLAY_PRICE)); }
    },
    key(code) { if (code === 'Escape') G.goto('verkstad'); },
    _debug: { tapVillager, get summary() { return summary; } },
  };
}
