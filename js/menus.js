// Rutorna som ligger ovanpå scenerna (main.js ritar dem sist och skickar klicken hit medan en är öppen):
// inställningar, dagens gåva (sju kort + svit), «Fler spel från 8bitcat», spelets egen notisfråga, belöningsrutan,
// paus och erbjudandena (startpaketet efter dag 3, rakuugnen när ugnen varit flaskhals). Allt på träbrickor
// med lersigill och papperslappar, i Kilnhollows jordfärger.
import { ui, btn, txt, tw, wrap, fit, note, dim, plank, panel, toggle, band, ICONS, GOLD, GOLD_INK, INK, INK_SOFT, PAPER, CLAY, TEAL, WOOD_TXT, BIG, SMALL } from './ui.js';
import { stars, clemmieSprite, pipSprite, villagerSprite, drawAt, drawStanding } from './art.js';
import { formIcon, miniPot } from './pottery.js';
import { play, isMuted, setMuted, isMusicOff, setMusicOff } from './sound.js';
import { t, LANG, LANGS, setLang, langName } from './i18n.js';
import { CARDS, preview, giftReady, claim, gv, streakNow } from './gavor.js';
import { notisOn, setNotis, askOnce, declineAsk } from './notify.js';
import { restore, buy, priceText, canBuy, hasPrice } from './shop.js';
import { PRODUCTS, owns } from './kop.js';
import { APP_STORE_ID, VERSION, WEB, STATS_APP } from './config.js';
import { CLAY_PACK, CLAY_PRICE, FORM, VILLAGER, GLAZE, LAB_COST } from './data.js';
import { sharePot } from './dela.js';
import { potSprite } from './pottery.js';
import { collectGallery, pipEvery, pipKnows, pipSpeedCost, pipLearnable, pipFaster, pipLearn, glazesOwned, hasGlaze, labGlazes, labRecipe, labMix } from './state.js';
import { guideRestart } from './guide.js';
import { hasEvent, eventInfo, kortDatum, ev, giftOpen, claimGift, EV_GOAL, EV_DAYS, EV_GIFT, EV_TASK, finalName, TYP, evTyp } from './handelse.js';

// «Fler spel från 8bitcat»: listan läses från https://appar.8bitcat.io/flerspel med js/flerspel8.js (App Store direkt,
// bara våra spel som är ute, uppdateras av sig själv, Apples ikoner). Listan nedan är bara reserven utan nät, med
// ikonerna i img/more/<id>.jpg (ligger i appen). Appen själv står aldrig här.
export const MORE = [
  { id: '6818844405', sv: 'Pixelcity: Familj & husdjur', en: 'Pixelcity: Life Sim' },
  { id: '6844266864', sv: 'Add & Conquer', en: 'Add & Conquer' },
  { id: '6845627013', sv: 'Kurvkungen', en: 'Kurvkungen' },
  { id: '6845551031', sv: 'Survive the Sea', en: 'Survive the Sea' },
  { id: '6843474604', sv: 'Moon Dust Inc', en: 'Moon Dust Inc' },
  { id: '6843512242', sv: 'Last Fire: Survive the Night', en: 'Last Fire: Survive the Night' },
  { id: '6839119728', sv: 'Mobilfabriken: Tycoon', en: 'Smartphone Empire: Tycoon' },
  { id: '6840295031', sv: 'Imperium: Lagar & Nationer', en: 'Imperium: Laws & Nations' },
  { id: '6843678986', sv: '2011 Jupiter Incident Lite', en: '2011 Jupiter Incident Lite' },
  { id: '6841989640', sv: 'Momiji: Lär dig japanska', en: 'Momiji: Learn Japanese' },
  { id: '6840662887', sv: 'Strength Stretching', en: 'Strength Stretching' },
  { id: '6821125548', sv: 'Pixelskolan: Matte & läxor', bara: 'sv' },
  { id: '6842198520', sv: 'Elprisprognos: Elpris idag', bara: 'sv' },
].filter((g) => g.id !== APP_STORE_ID);
export const BUNDLE = 'io.eightbitcat.kilnclay';
export const storeUrl = (id) => `https://apps.apple.com/app/id${id}?pt=129555837&ct=kilnclay-flerspel&mt=8`;
// reserven i samma form som flerspel8.hamta ger: { id, namn, ikon, url }
const reserv = () => MORE.filter((g) => !g.bara || g.bara === LANG).map((g) => ({ id: g.id, bundle: '', namn: g[LANG] || g.en, ikon: `img/more/${g.id}.jpg`, url: storeUrl(g.id) }));
let moreList = null, moreBusy = false;
export const moreGames = () => moreList || reserv();
export function loadMore() {
  if (moreBusy || !window.flerspel8) return;
  moreBusy = true;
  window.flerspel8.hamta({ app: STATS_APP, bundle: BUNDLE, reserv: reserv() })
    .then((l) => { if (Array.isArray(l) && l.length) moreList = l.filter((a) => a.id !== APP_STORE_ID && a.bundle !== BUNDLE); })
    .catch(() => { /* reserven gäller */ })
    .finally(() => { moreBusy = false; });
}
// Apples ikon (mzstatic) i första hand; går den inte att hämta (utan nät) tas appens egen bild, annars bara ramen
const ICON_PX = 24, iconCache = {};
function moreIcon(a) {
  const k = a.id;
  if (iconCache[k] !== undefined) return iconCache[k];
  iconCache[k] = null;
  const srcs = [a.ikon, `img/more/${a.id}.jpg`].filter(Boolean);
  const tryNext = () => {
    const src = srcs.shift();
    if (!src) { iconCache[k] = false; return; }
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = ICON_PX; c.height = ICON_PX;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(img, 0, 0, ICON_PX, ICON_PX);
      iconCache[k] = c;
    };
    img.onerror = tryNext;
    img.src = src;
  };
  tryNext();
  return null;
}
// «Tipsa en vän»: delar appens riktiga App Store-länk (flerspel8.dela: iOS delningsruta → navigator.share → kopiera)
export async function shareGame() {
  if (!window.flerspel8) return 'avbruten';
  return window.flerspel8.dela({ id: APP_STORE_ID, titel: 'Kilnhollow: Clay & Kiln', text: t('Dreja krukor med mig i Kilnhollow: Clay & Kiln!') });
}
const reviewUrl = () => `https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`;
const open = (u) => { try { window.open(u, '_blank'); } catch { /* ok */ } };

// sviten: en liten lerkruka med låga och antalet dagar
export function streakBadge(ctx, x, y, n, tm = 0) {
  const w = tw(String(n), BIG) + 22;
  band(ctx, x, y, w, 14);
  ctx.drawImage(ICONS.flame, x + 3, y + 3 + (((tm * 4) | 0) % 2 ? 0 : 1));
  txt(ctx, String(n), x + 14, y + 3, n > 0 ? GOLD : '#e0c890', { font: BIG, shadow: '#56321e' });
  return w;
}

// Guiden (APPSTORE-regeln: 3–6 korta steg som pekar på de riktiga knapparna, kan hoppas över och öppnas igen från
// inställningarna). Visas över verkstaden första gången spelet startar. r = knappens ruta i verkstaden, n = lappens läge.

export function makeMenus(G) {
  let kind = null, tm = 0, data = null, flash = '', flashT = 0, confetti = [], confirmNew = 0, busy = false, morePage = 0;
  loadMore();   // listan hämtas i förväg (sparas 12 h), så rutan är klar när den öppnas
  const say = (m) => { flash = m; flashT = 2.5; };
  const M = {
    get open() { return kind; },
    show(k, d = null) {
      kind = k; data = d; flashT = 0; play('open');
      if (k === 'more') { G.st8?.('fler_spel'); morePage = 0; loadMore(); }
      if (k === 'offer') G.st8?.('erbjudande_' + (d?.k || ''));
      if (k === 'lera') G.st8?.('lera_slut');
      if (k === 'reward') confetti = Array.from({ length: 40 }, (_, i) => ({ x: 192 + (Math.random() - 0.5) * 40, y: 80, vx: (Math.random() - 0.5) * 150, vy: -60 - Math.random() * 90, c: ['#3f8f9a', '#e6b84a', '#a8673f', '#f1e2c8', '#c0463a'][i % 5] }));
    },
    hide() { const k = kind; kind = null; play('click'); if (k === 'reward') data?.after?.(); },
    update(dt) {
      tm += dt; if (flashT > 0) flashT -= dt; if (confirmNew > 0) confirmNew -= dt;
      for (const c of confetti) { c.vy += 160 * dt; c.x += c.vx * dt; c.y += c.vy * dt; }
      confetti = confetti.filter((c) => c.y < 230);
    },
    draw(ctx) {
      if (!kind) return;
      ui.add('m:block', 0, 0, 384, 216);
      if (kind === 'settings') drawSettings(ctx);
      else if (kind === 'langs') drawLangs(ctx);
      else if (kind === 'gift') drawGift(ctx);
      else if (kind === 'more') drawMore(ctx);
      else if (kind === 'notis') drawNotis(ctx);
      else if (kind === 'reward') drawReward(ctx);
      else if (kind === 'pause') drawPause(ctx);
      else if (kind === 'offer') drawOffer(ctx);
      else if (kind === 'event') drawEvent(ctx);
      else if (kind === 'lera') drawLera(ctx);
      else if (kind === 'valkommen') drawValkommen(ctx);
      else if (kind === 'pip') drawPip(ctx);
      else if (kind === 'perfekt') drawPerfekt(ctx);
      else if (kind === 'labb') drawLabb(ctx);
      if (flash && flashT > 0) { const w = tw(flash) + 14; band(ctx, 192 - (w >> 1), 200, w, 11); txt(ctx, flash, 192, 203, PAPER, { align: 'center', shadow: '#56321e' }); }
    },
    async click(r) {
      const id = r.id;
      if (id === 'm:close') { M.hide(); return; }
      if (kind === 'settings') {
        if (id === 'm:musik') { setMusicOff(!isMusicOff()); play('tap'); }
        else if (id === 'm:ljud') { setMuted(!isMuted()); play('tap'); }
        else if (id === 'm:notis') { setNotis(!notisOn()); play('tap'); }
        else if (id === 'm:langs') { kind = 'langs'; play('open'); }
        else if (id === 'm:restore') {
          play('click');
          const n = await restore(false);
          if (n === 'web') say(t('Köpen finns i appen i App Store'));
          else if (n === 'error') say(t('Något gick fel. Försök igen.'));
          else if (n > 0) { say(t('{0} köp återställda', n)); G.onPurchase?.(null); }
          else say(t('Inga köp att återställa'));
        } else if (id === 'm:rate') { play('click'); G.st8?.('betyg_knapp'); if (APP_STORE_ID) open(reviewUrl()); else say(t('Betygsätt när appen finns i App Store')); }
        else if (id === 'm:privacy') { play('click'); open(WEB + 'privacy.html'); }
        else if (id === 'm:more') { kind = 'more'; play('open'); G.st8?.('fler_spel'); morePage = 0; loadMore(); }
        else if (id === 'm:guide') { kind = null; play('click'); guideRestart(G); G.goto('verkstad'); }   // u1: guiden följer nästa kruka
        else if (id === 'm:home') { M.hide(); G.persist(); G.goto('start'); }
        else if (id === 'm:new') { if (confirmNew > 0) { kind = null; play('click'); G.newGame(); } else { confirmNew = 2.5; play('tap'); } }
      } else if (kind === 'langs') {
        if (id.startsWith('m:lang:')) { const l = id.slice(7); play('click'); if (l !== LANG) { G.st8?.('sprak_' + l); G.persist(); setLang(l); } else kind = 'settings'; }
      } else if (kind === 'gift') {
        if (id === 'm:claim') {
          const p = claim(G.ensureSave());
          if (p) { G.persist(); play('gift'); G.st8?.('gava_' + (p.ix + 1)); M.show('reward', { title: t('Dagens gåva'), p, after: data?.after }); }
        }
      } else if (kind === 'more') {
        if (id.startsWith('m:app:')) { play('click'); G.st8?.('fler_spel_oppnad'); open(r.data); }
        else if (id === 'm:more:prev') { morePage = Math.max(0, morePage - 1); play('tap'); }
        else if (id === 'm:more:next') { morePage++; play('tap'); }
        else if (id === 'm:dela' && !busy) {
          busy = true; play('click'); G.st8?.('dela');
          const res = await shareGame();
          busy = false;
          if (res === 'kopierad') say(t('Länken är kopierad'));
          else if (res === 'delad') say(t('Tack för att du tipsar!'));
        }
      } else if (kind === 'notis') {
        if (id === 'm:notis:ja') { kind = null; play('click'); askOnce(); }
        else if (id === 'm:notis:nej') { kind = null; play('click'); declineAsk(); }
      } else if (kind === 'event') {
        if (id === 'm:evgift') {
          const p = claimGift(G.ensureSave());
          if (p) { G.persist(); play('gift'); G.st8?.(evTyp() === 'vinter' ? 'vinter_gava' : evTyp() + '_gava'); M.show('reward', { title: t(TYP().gava), lines: [t('+{0} mynt', p.kr), t('+{0} lera', p.lera)] }); }
        } else if (id === 'm:evgo') { kind = null; play('click'); G.ensureSave(); G.goto('torg'); }
      } else if (kind === 'lera') {
        // m7: köp lera direkt och fortsätt till drejskivan om det räcker
        const s = G.ensureSave(), f = FORM[data?.form];
        if (id === 'm:lera:kop') {
          G.buyClay();
          if (f && s.clay >= f.clay) { const go = data?.after; kind = null; go?.(); }
        } else if (id === 'm:lera:pase' && !busy) {
          busy = true; play('click'); G.st8?.('lera_pase_tryck');
          const res = await buy('lerpase'); busy = false;
          if (res === 'ok') { play('kop'); G.onPurchase?.('lerpase'); if (f && s.clay >= f.clay) { const go = data?.after; kind = null; go?.(); } }
          else if (res === 'pending') say(t('Köpet väntar på godkännande'));
          else if (res !== 'cancel') say(t('Något gick fel. Försök igen.'));
        } else if (id === 'm:lera:torg') { kind = null; play('click'); G.goto('torg'); }
        else if (id === 'm:later') M.hide();
      } else if (kind === 'perfekt') {
        // s4: dela den perfekta krukan som bild
        if (id === 'm:dela:kruka' && !busy) {
          busy = true; play('click'); G.st8?.('dela_kruka');
          const res = await sharePot(data.pot); busy = false;
          if (res === 'delad') { say(t('Tack för att du delar!')); G.st8?.('dela_kruka_klar'); } else if (res === 'sparad') say(t('Bilden är sparad')); else if (res === 'kopierad') say(t('Länken är kopierad'));
        } else if (id === 'm:ok') M.hide();
      } else if (kind === 'pip') {
        // s7: lär upp Pip
        const s = G.ensureSave();
        if (id === 'm:pip:fart') {
          if (pipFaster(s)) { G.persist(); play('mynt'); G.st8?.('pip_fart_' + s.pipLv); say(t('Pip drejar snabbare!')); } else play('fel');
        } else if (id.startsWith('m:pip:f:')) {
          const f = id.slice(8);
          if (pipLearn(s, f)) { G.persist(); play('mynt'); G.st8?.('pip_form_' + f); say(t('Pip kan nu dreja: {0}', t(FORM[f].name))); } else play('fel');
        }
      } else if (kind === 'labb') {
        // s6: välj två glasyrer och blanda
        const s = G.ensureSave(), d = data || (data = {});
        if (id.startsWith('m:lab:g:')) {
          const g = id.slice(8); play('tick');
          if (d.a === g) d.a = null; else if (d.b === g) d.b = null; else if (!d.a) d.a = g; else if (!d.b) d.b = g; else { d.a = d.b; d.b = g; }
        } else if (id === 'm:lab:mix') {
          const res = labMix(s, d.a, d.b);
          if (res.ok && !res.had) { G.persist(); play('niva'); G.st8?.('labb_' + res.id); G.happy?.('labb'); say(t('Ny glasyr: {0}!', t(GLAZE[res.id].name))); G.hudBump = { ...(G.hudBump || {}), coins: performance.now() + 200 }; }
          else if (res.ok) { play('tick'); say(t('Den har du redan: {0}', t(GLAZE[res.id].name))); }
          else if (res.why === 'mynt') { play('fel'); say(t('För få mynt')); }
          else { play('fel'); say(t('Ingen ny färg. Prova en annan blandning.')); }
        }
      } else if (kind === 'valkommen') {
        // m6: galleriets mynt hämtas med «Fortsätt», dagens gåva öppnas direkt om den väntar
        if (id === 'm:ok' || id === 'm:gava') {
          const s = G.ensureSave(), n = collectGallery(s);
          if (n) { play('mynt'); G.hudBump = { ...(G.hudBump || {}), coins: performance.now() + 200 }; }
          G.persist(); kind = null;
          if (id === 'm:gava') M.show('gift'); else play('click');
        }
      } else if (kind === 'reward') { if (id === 'm:ok' || id === 'm:block') M.hide(); }
      else if (kind === 'pause') {
        if (id === 'm:resume') M.hide();
        else if (id === 'm:settings') { kind = 'settings'; play('open'); }
        else if (id === 'm:home') { kind = null; play('click'); G.persist(); G.goto('start'); }
      } else if (kind === 'offer') {
        if (id === 'm:buy' && !busy) {
          busy = true; play('click');
          const res = await buy(data.k);
          busy = false;
          if (res === 'ok') { play('kop'); G.onPurchase?.(data.k); M.show('reward', { title: t('Tack!'), lines: [t('{0} är din.', t(PRODUCTS[data.k].name))] }); }
          else if (res === 'web') say(t('Köpen finns i appen i App Store'));
          else if (res === 'cancel') say(t('Köpet avbröts'));
          else if (res === 'pending') say(t('Köpet väntar på godkännande'));
          else if (res !== 'owned') say(t('Något gick fel. Försök igen.'));
        } else if (id === 'm:later') M.hide();
      }
    },
    key(code) { if (code === 'Escape' && kind !== 'notis') M.hide(); },
  };

  // vintermarknaden (handelse.js): datum, dagens gåva, dagens uppdrag och de fem dagarna till slutbelöningen
  function drawEvent(ctx) {
    const H = eventInfo(), s = G.save, T = TYP();   // s1: vinter, vår eller helg
    const [x, y] = panel(ctx, 300, 176, t(T.namn));
    txt(ctx, `${kortDatum(H.fran)} - ${kortDatum(H.till)}`, x + 286, y + 22, INK_SOFT, { align: 'right' });
    if (!hasEvent()) { wrap(t(T.over), 260).forEach((l, i) => txt(ctx, l, x + 150, y + 76 + i * 9, INK, { align: 'center' })); return; }
    const e = s ? ev(s) : { n: 0, done: false, days: 0, final: false };
    wrap(t(T.text), 270).forEach((l, i) => txt(ctx, l, x + 14, y + 32 + i * 8, INK));
    // dagens gåva
    note(ctx, x + 12, y + 62, 134, 60, { tint: T.tint });
    txt(ctx, t(T.gava), x + 20, y + 68, T.col);
    txt(ctx, t('+{0} mynt, +{1} lera', EV_GIFT.kr, EV_GIFT.lera), x + 20, y + 78, INK);
    if (!s || giftOpen(s)) btn(ctx, 'm:evgift', x + 20, y + 94, 118, 20, t('Ta emot'), { style: 'main', font: SMALL, icon: ICONS.gift });
    else { ctx.drawImage(ICONS.check, x + 20, y + 98); txt(ctx, t('Kom tillbaka i morgon!'), x + 30, y + 99, INK_SOFT); }
    // dagens uppdrag
    note(ctx, x + 154, y + 62, 134, 60, { tint: 0xfff0c8 });
    txt(ctx, t(T.uppdrag), x + 162, y + 68, CLAY);
    txt(ctx, fit(t('Lämna {0} krukor', EV_GOAL), 120), x + 162, y + 78, INK);
    txt(ctx, fit(t('+{0} mynt  +{1} stjärnor', EV_TASK.kr, EV_TASK.stars), 120), x + 162, y + 87, GOLD_INK);
    if (e.done) { ctx.drawImage(ICONS.check, x + 162, y + 99); txt(ctx, t('Klart i dag!'), x + 172, y + 100, INK_SOFT); }
    else btn(ctx, 'm:evgo', x + 162, y + 94, 118, 20, t('Till torget {0}/{1}', e.n, EV_GOAL), { style: 'wood', font: SMALL, icon: ICONS.arrow });
    // fem dagar → slutbelöningen
    for (let i = 0; i < EV_DAYS; i++) {
      const cx = x + 14 + i * 22, on = i < e.days;
      ctx.fillStyle = '#56321e'; ctx.fillRect(cx, y + 130, 18, 18);
      ctx.fillStyle = on ? T.ruta : '#e0c890'; ctx.fillRect(cx + 1, y + 131, 16, 16);
      if (on) ctx.drawImage(ICONS[T.ikon], cx + 5, y + 135); else txt(ctx, String(i + 1), cx + 9, y + 136, INK_SOFT, { align: 'center' });
    }
    const fin = e.final ? t('Slutbelöningen är din!') : t('{0} dagar ger glasyren {1}', EV_DAYS, t(finalName()));
    const fx = x + 18 + EV_DAYS * 22;
    wrap(fin, x + 290 - fx).slice(0, 2).forEach((l, i) => txt(ctx, l, fx, y + 132 + i * 8, INK));
    drawStanding(ctx, formIcon('vas', T.glaze, true, null, 0.4), x + 272, y + 160);
  }
  function drawSettings(ctx) {
    const [x, y] = panel(ctx, 300, 186, t('Inställningar'));
    const row = (i, label, id, on) => { const yy = y + 26 + i * 17; ui.add(id, x + 8, yy - 3, 230, 17); txt(ctx, label, x + 14, yy + 3, INK); toggle(ctx, id, x + 130, yy, on); };   // u5: hela raden
    row(0, t('Musik'), 'm:musik', !isMusicOff());
    row(1, t('Ljud'), 'm:ljud', !isMuted());
    row(2, t('Påminnelser'), 'm:notis', notisOn());
    txt(ctx, t('Språk'), x + 14, y + 80, INK);
    ui.add('m:langs', x + 8, y + 73, 230, 19);   // u5: hela raden
    btn(ctx, 'm:langs', x + 130, y + 76, 108, 13, langName().toUpperCase(), { style: 'paper', font: SMALL, icon: ICONS.globe });
    btn(ctx, 'm:restore', x + 14, y + 100, 132, 16, t('Återställ köp'), { style: 'paper', font: SMALL });
    btn(ctx, 'm:rate', x + 154, y + 100, 132, 16, t('Betygsätt'), { style: 'paper', font: SMALL, icon: ICONS.star });
    btn(ctx, 'm:more', x + 14, y + 120, 132, 16, t('Fler spel'), { style: 'paper', font: SMALL });
    btn(ctx, 'm:privacy', x + 154, y + 120, 132, 16, t('Integritet och support'), { style: 'paper', font: SMALL });
    if (G.scene?.name !== 'start') btn(ctx, 'm:home', x + 14, y + 144, 132, 18, t('Till start'), { style: 'wood', font: SMALL, icon: ICONS.back });
    else if (G.hasSave()) btn(ctx, 'm:new', x + 14, y + 144, 132, 18, confirmNew > 0 ? t('Säker? Tryck igen') : t('Börja om'), { style: 'paper', font: SMALL });
    btn(ctx, 'm:guide', x + 154, y + 144, 132, 18, t('Visa guiden'), { style: 'paper', font: SMALL, icon: ICONS.book });
    txt(ctx, 'Kilnhollow ' + VERSION + ' · 8bitcat', x + 286, y + 172, INK_SOFT, { align: 'right' });
  }
  // språktavlan (1.1): alla 15 språk på egna namn, tre spalter. Ett tryck byter och laddar om.
  function drawLangs(ctx) {
    const [x, y] = panel(ctx, 252, 166, t('Språk'));
    LANGS.forEach(([id, namn], i) => {
      const col = i % 3, row = (i / 3) | 0;
      btn(ctx, 'm:lang:' + id, x + 10 + col * 79, y + 28 + row * 26, 74, 20, namn.toUpperCase(), { style: id === LANG ? 'main' : 'paper', font: SMALL, sel: id === LANG });
    });
  }
  function giftCard(ctx, i, cx, cy, cw, ch, cur, ready) {
    const c = CARDS[i], done = i < cur || (i === cur && !ready), now = i === cur && ready;
    note(ctx, cx, cy, cw, ch, { pin: now, tint: now ? 0xfff0a0 : done ? 0xc8bca8 : 0xf2e0b8 });
    txt(ctx, t('Dag {0}', i + 1), cx + (cw >> 1), cy + 4, CLAY, { align: 'center' });
    const mid = cy + 22;
    if (c.kind === 'mystery') {
      const gi = ICONS.gift; ctx.drawImage(gi, cx + (cw >> 1) - (gi.width >> 1) - 6, mid - (gi.height >> 1));
      txt(ctx, '?', cx + (cw >> 1) + 7, mid - 5, '#a04a2e', { font: BIG, align: 'center', shadow: '#f6d050' });
      txt(ctx, t('Mysterium'), cx + (cw >> 1), cy + ch - 10, INK, { align: 'center' });
    } else {
      ctx.drawImage(ICONS.coin, cx + (cw >> 1) - 11, mid - 6); ctx.drawImage(ICONS.clay, cx + (cw >> 1) + 1, mid - 5);
      txt(ctx, '+' + c.kr, cx + (cw >> 1), cy + ch - 17, INK, { align: 'center' });
      txt(ctx, t('{0} lera', c.lera), cx + (cw >> 1), cy + ch - 10, '#7a4428', { align: 'center' });
    }
    if (done) { ctx.fillStyle = 'rgba(30,26,20,.22)'; ctx.fillRect(cx + 1, cy + 1, cw - 2, ch - 2); ctx.drawImage(ICONS.check, cx + cw - 11, cy + 2); }
    if (now && ((tm * 2) | 0) % 2) { ctx.fillStyle = '#f6d050'; ctx.fillRect(cx - 1, cy - 2, cw + 2, 1); ctx.fillRect(cx - 1, cy + ch + 1, cw + 2, 1); ctx.fillRect(cx - 2, cy - 1, 1, ch + 2); ctx.fillRect(cx + cw + 1, cy - 1, 1, ch + 2); }
  }
  function drawGift(ctx) {
    const [x, y] = panel(ctx, 340, 176, t('Dagens gåva'));
    const ready = giftReady(), cur = ready ? gv.ix % 7 : (gv.ix + 6) % 7;
    for (let i = 0; i < 7; i++) giftCard(ctx, i, x + 10 + i * 46, y + 26, 42, 52, cur, ready);
    const st = ready ? streakNow() + 1 : gv.streak;
    streakBadge(ctx, x + 12, y + 88, st, tm);
    txt(ctx, t('{0} dagar i rad', st), x + 52, y + 92, INK);
    const bonus = Math.min(100, Math.max(0, st - 1) * 10);
    wrap(t('Varje dag i rad ger +10 % (högst +100 %). En missad dag nollar bara bonusen - korten fortsätter där du var.'), 300).forEach((l, i) => txt(ctx, l, x + 12, y + 108 + i * 8, INK_SOFT));
    if (bonus) txt(ctx, t('Bonus i dag: +{0} %', bonus), x + 326, y + 92, GOLD_INK, { align: 'right' });
    if (ready) { const p = preview(); btn(ctx, 'm:claim', x + 90, y + 136, 160, 26, t('Ta emot'), { style: 'main', font: BIG, icon: ICONS.gift, sub: p.mystery ? t('Mysterielådan!') : t('+{0} mynt, +{1} lera', p.kr, p.lera) }); }
    else txt(ctx, t('Kom tillbaka i morgon för nästa kort!'), x + 170, y + 146, GOLD_INK, { align: 'center' });
  }
  function drawMore(ctx) {
    const [x, y] = panel(ctx, 360, 198, t('Fler spel från 8bitcat'));
    txt(ctx, t('Tryck på ett spel för att öppna App Store'), x + 10, y + 22, INK_SOFT);
    const all = moreGames(), PER = 12, pages = Math.max(1, Math.ceil(all.length / PER));
    morePage = Math.min(morePage, pages - 1);
    all.slice(morePage * PER, morePage * PER + PER).forEach((g, i) => {
      const col = i % 4, rw = (i / 4) | 0, cx = x + 10 + col * 86, cy = y + 32 + rw * 40;
      const id = 'm:app:' + g.id;
      ui.add(id, cx, cy, 82, 36, g.url || storeUrl(g.id));
      const d = ui.pressed === id ? 1 : 0;
      note(ctx, cx + d, cy + d, 82, 36, { pin: false });
      const ic = moreIcon(g);
      ctx.fillStyle = '#56321e'; ctx.fillRect(cx + 2 + d, cy + 5 + d, ICON_PX + 2, ICON_PX + 2);
      if (ic) ctx.drawImage(ic, cx + 3 + d, cy + 6 + d);
      wrap(g.namn || '', 48).slice(0, 3).forEach((l, j) => txt(ctx, l, cx + 31 + d, cy + 7 + j * 8 + d, INK));
    });
    const by = y + 158;
    if (pages > 1) {
      btn(ctx, 'm:more:prev', x + 10, by, 24, 18, '', { style: 'paper', icon: ICONS.back, disabled: morePage === 0 });
      txt(ctx, `${morePage + 1} / ${pages}`, x + 59, by + 6, INK_SOFT, { align: 'center' });
      btn(ctx, 'm:more:next', x + 84, by, 24, 18, '', { style: 'paper', icon: ICONS.arrow, disabled: morePage >= pages - 1 });
    }
    btn(ctx, 'm:dela', x + 226, by, 124, 18, busy ? '...' : t('Tipsa en vän'), { style: 'main', font: SMALL, icon: ICONS.gift, disabled: busy });
  }
  function drawPause(ctx) {
    dim(ctx, 0.55);
    const w = 160, h = 120, x = (384 - w) >> 1, y = (216 - h) >> 1;
    ctx.drawImage(plank(w, h), x, y);
    txt(ctx, t('Paus'), x + w / 2, y + 6, GOLD, { font: BIG, align: 'center', shadow: '#56321e' });
    btn(ctx, 'm:resume', x + 16, y + 24, w - 32, 24, t('Fortsätt'), { style: 'main', font: BIG, icon: ICONS.arrow });
    btn(ctx, 'm:settings', x + 16, y + 54, w - 32, 20, t('Inställningar'), { style: 'paper', font: SMALL, icon: ICONS.gear });
    btn(ctx, 'm:home', x + 16, y + 80, w - 32, 20, t('Till start'), { style: 'paper', font: SMALL, icon: ICONS.back });
  }
  function drawNotis(ctx) {
    dim(ctx, 0.6);
    const x = 72, y = 40, w = 240, h = 132;
    note(ctx, x, y, w, h, { tint: 0xf4e4c4 });
    drawStanding(ctx, clemmieSprite(tm), x + 24, y + h - 30);
    ctx.drawImage(ICONS.bell, x + 10, y + 9);
    txt(ctx, t('Ska jag säga till?'), x + 24, y + 10, CLAY, { font: BIG });
    wrap(t('Clemmie säger till när bränningen är klar och när byborna har nya beställningar. Högst två gånger om dagen, aldrig på natten.'), w - 60).forEach((l, i) => txt(ctx, l, x + 46, y + 28 + i * 8, INK));
    btn(ctx, 'm:notis:nej', x + 46, y + h - 30, 80, 20, t('Inte nu'), { style: 'paper', font: SMALL });
    btn(ctx, 'm:notis:ja', x + w - 108, y + h - 30, 96, 20, t('Ja, gärna'), { style: 'main', font: BIG });
  }
  function drawReward(ctx) {
    dim(ctx, 0.65);
    const x = 92, y = 40, w = 200, h = 136;
    note(ctx, x, y, w, h, { tint: 0xfff0d0 });
    txt(ctx, data.title || t('Belöning'), x + w / 2, y + 10, CLAY, { font: BIG, align: 'center' });
    let lines = data.lines || [];
    const p = data.p;
    if (p) {
      lines = [t('+{0} mynt', p.kr)];
      if (p.lera) lines.push(t('+{0} lera', p.lera));
      if (p.stars) lines.push(t('+{0} stjärnor', p.stars));
      if (p.streak > 1) lines.push(t('{0} dagar i rad: +{1} %', p.streak, Math.round(p.bonus * 100)));
      data.lines = lines; data.p = null;
    }
    // s3: brev från en bybo – bybon till vänster och brevet radbrutet till höger
    if (data.who && VILLAGER[data.who]) {
      drawStanding(ctx, villagerSprite(VILLAGER[data.who], tm, 0), x + 30, y + 92);
      ctx.drawImage(ICONS.hjarta, x + 26, y + 40);
      let yy = y + 26;
      for (const [k, l] of lines.entries()) for (const r of wrap(l, 138)) { txt(ctx, r, x + 56, yy, k % 2 ? CLAY : INK); yy += 8; }
      for (const c of confetti) { ctx.fillStyle = c.c; ctx.fillRect(Math.round(c.x), Math.round(c.y), 2, 2); }
      btn(ctx, 'm:ok', x + w / 2 - 40, y + h - 24, 80, 18, t('Härligt!'), { style: 'main', font: BIG });
      return;
    }
    const icon = data.glaze ? formIcon('vas', data.glaze) : data.house ? null : formIcon('kruka', 'ockra');
    if (icon) drawStanding(ctx, icon, x + w / 2, y + 74, 0.32);
    else drawStanding(ctx, clemmieSprite(tm), x + w / 2, y + 72);
    lines.slice(0, 4).forEach((l, i) => txt(ctx, l, x + w / 2, y + 80 + i * 9, INK, { align: 'center' }));
    for (const c of confetti) { ctx.fillStyle = c.c; ctx.fillRect(Math.round(c.x), Math.round(c.y), 2, 2); }
    btn(ctx, 'm:ok', x + w / 2 - 40, y + h - 24, 80, 18, t('Härligt!'), { style: 'main', font: BIG });
  }
  // s4 (rapporten 18 dec): en perfekt kruka kom ut ur ugnen – visa den stort och erbjud att dela bilden
  function drawPerfekt(ctx) {
    dim(ctx, 0.65);
    const x = 102, y = 34, w = 180, h = 150, p = data.pot;
    note(ctx, x, y, w, h, { tint: 0xfff0d0 });
    txt(ctx, t('Perfekt kruka!'), x + w / 2, y + 10, CLAY, { font: BIG, align: 'center' });
    stars(ctx, x + w / 2 - 15, y + 22, 3);
    drawStanding(ctx, potSprite(p, true), x + w / 2, y + 88);
    txt(ctx, Math.round((p.q || 0) * 100) + ' %', x + w / 2, y + 94, INK_SOFT, { align: 'center' });
    btn(ctx, 'm:ok', x + 10, y + h - 26, 70, 20, t('Härligt!'), { style: 'paper', font: SMALL });
    btn(ctx, 'm:dela:kruka', x + 86, y + h - 26, w - 96, 20, busy ? '...' : t('Dela bilden'), { style: 'main', font: SMALL, disabled: busy });
  }
  // s7 (rapporten 18 dec): lärlingen Pip – snabbare och fler former mot mynt
  function drawPip(ctx) {
    const s = G.ensureSave(), w = 300, h = 150, [x, y] = panel(ctx, w, h, t('Lärlingen Pip'));
    drawStanding(ctx, pipSprite(tm, false), x + 28, y + h - 12);
    const lx = x + 56;
    txt(ctx, fit(t('Drejar en kruka var {0}:e sekund', pipEvery(s)), w - 70), lx, y + 26, INK);
    txt(ctx, t('Kan dreja:'), lx, y + 38, INK_SOFT);
    let px = lx + tw(t('Kan dreja:')) + 6;
    for (const f of pipKnows(s)) { const ic = miniPot(f, 'bla'); ctx.drawImage(ic, px, y + 46 - ic.height); px += ic.width + 3; }
    const c = pipSpeedCost(s);
    if (c == null) btn(ctx, 'm:pip:fart', lx, y + 52, 120, 24, t('Högsta farten'), { style: 'paper', font: SMALL, disabled: true });
    else btn(ctx, 'm:pip:fart', lx, y + 52, 120, 24, t('Snabbare'), { style: 'main', font: SMALL, sub: t('{0} mynt', c), disabled: s.coins < c });
    txt(ctx, fit(t('Kvalitet {0} %', Math.round((0.62 + 0.04 * (s.pipLv || 0)) * 100)), 100), lx + 128, y + 61, INK_SOFT);
    txt(ctx, t('Lär Pip en ny form:'), lx, y + 84, INK);
    const L = pipLearnable(s).slice(0, 4);
    if (!L.length) wrap(t('Fler former när verkstaden byggs ut.'), w - 70).slice(0, 2).forEach((l, i) => txt(ctx, l, lx, y + 96 + i * 8, INK_SOFT));
    L.forEach((f, i) => btn(ctx, 'm:pip:f:' + f.id, lx + i * 58, y + 94, 55, 26, fit(t(FORM[f.id].name), 51), { style: 'gold', font: SMALL, sub: t('{0} mynt', f.cost), disabled: s.coins < f.cost }));
    txt(ctx, t('Du har {0} mynt', s.coins), lx, y + h - 18, INK_SOFT);
  }
  // s6 (rapporten 18 dec): glasyrlabbet – välj två glasyrer du äger och blanda. Fyra recept; varje upptäckt blir en
  // ny glasyr i burkarna och en ny kolumn i krukboken. Korten nedtill visar recepten (den första färgen avslöjas).
  function drawLabb(ctx) {
    const s = G.ensureSave(), w = 320, h = 160, [x, y] = panel(ctx, w, h, t('Glasyrlabbet'));
    const d = data || (data = {}), own = glazesOwned(s).filter((g) => !g.lab);
    txt(ctx, t('Välj två glasyrer och blanda dem:'), x + 12, y + 24, INK_SOFT);
    own.forEach((g, i) => {
      const bx = x + 12 + i * 27, on = d.a === g.id || d.b === g.id;
      btn(ctx, 'm:lab:g:' + g.id, bx, y + 32, 25, 22, '', { style: on ? 'gold' : 'paper', sel: on });
      const ic = miniPot('skal', g.id); ctx.drawImage(ic, bx + ((25 - ic.width) >> 1), y + 32 + ((20 - ic.height) >> 1));
    });
    // blandningen: A + B = ?
    const slot = (id, sx) => { note(ctx, sx, y + 60, 30, 26, { tint: 0xfff4dc, pin: false }); if (id) { const ic = miniPot('vas', id); ctx.drawImage(ic, sx + ((30 - ic.width) >> 1), y + 84 - ic.height); } else txt(ctx, '?', sx + 15, y + 68, INK_SOFT, { font: BIG, align: 'center' }); };
    const r = d.a && d.b ? labRecipe(d.a, d.b) : null, known = r && hasGlaze(s, r.id);
    slot(d.a, x + 12); txt(ctx, '+', x + 49, y + 68, INK, { font: BIG, align: 'center' }); slot(d.b, x + 56);
    txt(ctx, '=', x + 93, y + 68, INK, { font: BIG, align: 'center' }); slot(known ? r.id : null, x + 100);
    btn(ctx, 'm:lab:mix', x + 142, y + 60, 90, 26, t('Blanda'), { style: 'main', font: BIG, sub: t('{0} mynt', LAB_COST), disabled: !(d.a && d.b) });
    txt(ctx, t('Du har {0} mynt', s.coins), x + 240, y + 70, INK_SOFT);
    // recepten
    txt(ctx, t('Recept'), x + 12, y + 94, CLAY);
    labGlazes().forEach((g, i) => {
      const cx = x + 12 + i * 75, cy = y + 104, have = hasGlaze(s, g.id);
      note(ctx, cx, cy, 71, 44, { tint: have ? 0xd8f0b8 : 0xe8dcf0, pin: false });
      if (have) { const ic = miniPot('vas', g.id); ctx.drawImage(ic, cx + 4, cy + 40 - ic.height); txt(ctx, fit(t(g.name), 44), cx + 25, cy + 6, INK); }
      else { txt(ctx, '?', cx + 11, cy + 16, INK_SOFT, { font: BIG, align: 'center' }); txt(ctx, '???', cx + 25, cy + 6, INK_SOFT); }
      txt(ctx, fit(t(GLAZE[g.lab[0]].name), 44), cx + 25, cy + 18, INK_SOFT);
      txt(ctx, '+ ' + (have ? fit(t(GLAZE[g.lab[1]].name), 38) : '?'), cx + 25, cy + 27, INK_SOFT);
    });
  }
  // m6 (rapporten 18 dec): «Välkommen tillbaka» – det som hände medan appen var stängd
  function drawValkommen(ctx) {
    const d = data || {}, rows = [];
    if (d.fired) rows.push({ ic: ICONS.flame, text: d.fired === 1 ? t('1 kruka blev klar i ugnen') : t('{0} krukor blev klara i ugnen', d.fired) });
    if (d.wait) rows.push({ ic: ICONS.flame, text: t('{0} till väntar i ugnen. Hyllan är full.', d.wait), col: CLAY });
    if (d.pip) rows.push({ ic: miniPot('skal', 'bla'), text: d.pip === 1 ? t('Pip drejade en skål') : t('Pip drejade {0} skålar', d.pip) });
    if (d.gal) rows.push({ ic: ICONS.coin, text: t('Galleriet gav {0} mynt', d.gal) });
    if (d.gift) rows.push({ ic: ICONS.gift, text: t('Dagens gåva väntar') });
    const pots = (d.pots || []).slice(0, 6), potH = pots.length ? Math.max(...pots.map((p) => miniPot(p.form, p.main, p.accent).height)) + 4 : 0;
    const h = 62 + rows.length * 14 + potH;
    const w = 260, [x, y] = panel(ctx, w, h, t('Välkommen tillbaka!'));
    drawStanding(ctx, clemmieSprite(tm), x + 24, y + h - 10);
    let yy = y + 26;
    if (pots.length) {
      // krukorna som kom ut ur ugnen, i rad på en hylla
      const ics = pots.map((p) => miniPot(p.form, p.main, p.accent)), tot = ics.reduce((a, c) => a + c.width + 4, -4);
      let px = x + 48 + ((w - 56 - tot) >> 1);
      ctx.fillStyle = '#8a5a34'; ctx.fillRect(x + 50, yy + potH - 3, w - 60, 2);
      for (const c of ics) { ctx.drawImage(c, px, yy + potH - 3 - c.height); px += c.width + 4; }
      yy += potH + 2;
    }
    for (const r of rows) {
      ctx.drawImage(r.ic, x + 50 + ((12 - r.ic.width) >> 1), yy + ((10 - r.ic.height) >> 1));
      txt(ctx, fit(r.text, w - 76), x + 66, yy + 2, r.col || INK);
      yy += 14;
    }
    const by = y + h - 28;
    if (d.gift) {
      btn(ctx, 'm:ok', x + 48, by, 84, 20, t('Fortsätt'), { style: 'paper', font: SMALL });
      btn(ctx, 'm:gava', x + 138, by, w - 148, 20, t('Dagens gåva'), { style: 'gold', font: SMALL, icon: ICONS.gift });
    } else btn(ctx, 'm:ok', x + 48, by, w - 58, 20, d.gal ? t('Hämta {0} mynt', d.gal) : t('Fortsätt'), { style: 'main', font: SMALL, icon: d.gal ? ICONS.coin : null });
  }
  // m7 (rapporten 18 dec): för lite lera → köp direkt, i stället för att peka på det lilla + uppe i remsan
  function drawLera(ctx) {
    const s = G.ensureSave(), f = FORM[data?.form], rad = f ? f.clay : 0, pank = s.coins < CLAY_PRICE, pase = hasPrice('lerpase') && canBuy();
    const [x, y] = panel(ctx, 240, pase ? 134 : 112, t('För lite lera'));
    drawStanding(ctx, clemmieSprite(tm), x + 26, y + 96);
    // p6: lerpåsen (60 lera) som köp, när App Store har den
    if (pase) btn(ctx, 'm:lera:pase', x + 48, y + 104, 182, 20, busy ? '...' : t('{0}: 60 lera för {1}', t(PRODUCTS.lerpase.name), priceText('lerpase')), { style: 'gold', font: SMALL, icon: ICONS.clay, disabled: busy });
    note(ctx, x + 48, y + 24, 182, pank ? 46 : 28, { tint: 0xfff0c8 });
    if (f) txt(ctx, fit(t('{0} behöver {1} lera.', t(f.name), rad), 170), x + 54, y + 30, INK);
    txt(ctx, t('Du har {0} lera och {1} mynt.', s.clay, s.coins), x + 54, y + 40, INK_SOFT);
    if (pank) wrap(s.shelf.length ? t('Sälj en kruka på torget för att få mynt.') : t('Leverera en beställning för att få mynt.'), 170).slice(0, 2).forEach((l, i) => txt(ctx, l, x + 54, y + 52 + i * 8, CLAY));
    btn(ctx, 'm:later', x + 48, y + 78, 60, 22, t('Senare'), { style: 'paper', font: SMALL });
    if (pank && s.shelf.length) btn(ctx, 'm:lera:torg', x + 114, y + 78, 116, 22, t('Till torget'), { style: 'gold', font: SMALL, icon: ICONS.house });
    else btn(ctx, 'm:lera:kop', x + 114, y + 78, 116, 22, t('Köp {0} lera', CLAY_PACK), { style: 'main', font: SMALL, sub: t('{0} mynt', CLAY_PRICE), disabled: pank });
  }
  function drawOffer(ctx) {
    const k = data?.k || 'starter', p = PRODUCTS[k];
    const [x, y] = panel(ctx, 270, 150, k === 'raku' ? t('Ugnen är flaskhalsen') : t('Ett erbjudande från Clemmie'));
    drawStanding(ctx, clemmieSprite(tm), x + 26, y + 124);
    note(ctx, x + 50, y + 26, 208, 76, { tint: 0xfff0c8 });
    txt(ctx, t(p.name), x + 58, y + 32, CLAY, { font: BIG });
    wrap(t(p.desc), 140).slice(0, 4).forEach((l, i) => txt(ctx, l, x + 58, y + 46 + i * 8, INK));
    ctx.drawImage(formIcon(k === 'raku' ? 'urna' : 'vas', k === 'raku' ? 'raku' : 'seladon'), x + 206, y + 32);
    if (k === 'starter' && G.save?.starterOffered) {
      const left = Math.max(0, 72 * 3600000 - (Date.now() - G.save.starterOffered));
      txt(ctx, t('Visas i {0} timmar till', Math.ceil(left / 3600000)), x + 58, y + 92, GOLD_INK);
    }
    btn(ctx, 'm:later', x + 50, y + 112, 80, 22, t('Senare'), { style: 'paper', font: SMALL });
    if (owns(k)) btn(ctx, 'm:owned', x + 140, y + 112, 118, 22, t('Upplåst'), { style: 'paper', font: SMALL, icon: ICONS.check, disabled: true });
    else btn(ctx, 'm:buy', x + 140, y + 112, 118, 22, canBuy() ? (busy ? '...' : priceText(k)) : t('Finns i appen'), { style: 'gold', font: BIG, disabled: busy || !canBuy() });
  }
  return M;
}
export { stars };
