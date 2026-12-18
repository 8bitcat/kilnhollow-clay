// PROGRESSIONEN, fyra flikar på en träbricka:
//  Bygg      – verkstadens sex steg som en stig: var man är, vad nästa steg kostar (mynt + stjärnor) och ger.
//  Glasyrer  – alla glasyrer: ägda, köpbara och låsta (med steget som låser upp dem). Låset leder till butiken.
//  Krukboken – varje form i varje glasyr som en ruta; tomma rutor syns, bonus var åttonde sida.
//  Galleriet – (steg 5) fyra platser för de finaste krukorna, besökarna betalar även när man är borta.
import { ui, btn, txt, wrap, fit, toast, plank, note, meter, dot, ICONS, INK, INK_SOFT, GOLD, GOLD_INK, OK_INK, PAPER, CLAY, TEAL, WOOD_TXT, BIG, SMALL } from '../ui.js';
import { workshopBg, drawAt, drawStanding } from '../art.js';
import { potSprite, miniPot } from '../pottery.js';
import { STAGES, FORMS, GLAZES, BOOK_MILESTONE, BOOK_BONUS, GALLERY_SPOTS, GALLERY_CAP_H } from '../data.js';
import { stageN, stageReady, upgradeStage, hasGlaze, buyGlaze, bookKey, bookCount, bookTotal, galleryOpen, galleryPending, collectGallery, placeInGallery, ALL, labGlazes, bookGlazes, bookForms } from '../state.js';
import { owns } from '../kop.js';
import { drawHud, hudClick } from '../hud.js';
import { play, music } from '../sound.js';
import { t } from '../i18n.js';
import { sharePot } from '../dela.js';

export function makeBok(G, opts = {}) {
  const s = G.ensureSave();
  let tab = opts.tab || 'bygg', tm = 0, msg = '', msgT = 0, pickSpot = -1, bookPage = 0;
  const say = (m) => { msg = m; msgT = 2.6; };
  const TABS = [['bygg', t('Bygg')], ['glasyr', t('Glasyrer')], ['bok', t('Krukboken')], ['galleri', t('Galleriet')]];

  function drawBygg(ctx, x, y, w) {
    const cur = stageN(s);
    // stigen: fem stenar
    const N = STAGES.length, step = (w - 44) / (N - 1);   // s8: sex stenar med Tehuset
    STAGES.forEach((st, i) => {
      const cx = x + 22 + i * step, cy = y + 18, done = st.n <= cur;
      if (i < N - 1) { ctx.fillStyle = '#9c7a48'; ctx.fillRect(cx, cy - 1, step, 4); ctx.fillStyle = done && st.n < cur ? '#f6d050' : '#e0c890'; ctx.fillRect(cx, cy, step, 2); }
      const [hi, fc, lo] = done ? (st.n === cur ? ['#fff0a0', '#f6d050', '#d8a030'] : ['#86c04a', '#67a63e', '#4c8a36']) : ['#f2e0b8', '#e0c890', '#c8a468'];
      ctx.fillStyle = '#56321e'; ctx.fillRect(cx - 7, cy - 6, 15, 13); ctx.fillRect(cx - 6, cy - 7, 13, 15);
      ctx.fillStyle = fc; ctx.fillRect(cx - 6, cy - 6, 13, 13); ctx.fillStyle = hi; ctx.fillRect(cx - 6, cy - 6, 13, 1); ctx.fillRect(cx - 6, cy - 5, 1, 11); ctx.fillStyle = lo; ctx.fillRect(cx - 6, cy + 5, 13, 2);
      txt(ctx, String(st.n), cx + 1, cy - 4, done ? (st.n === cur ? '#56321e' : '#fff8ec') : '#9c7a48', { font: BIG, align: 'center' });
      wrap(t(st.name), Math.min(56, step - 4)).slice(0, 2).forEach((l, j) => txt(ctx, l, cx, cy + 11 + j * 6, st.n === cur ? GOLD_INK : done ? INK : INK_SOFT, { align: 'center' }));
    });
    const r = stageReady(s);
    if (!r) {
      note(ctx, x + 10, y + 46, w - 20, 70, { tint: 0xfff0c8 });
      txt(ctx, t('Verkstaden är komplett!'), x + w / 2, y + 56, CLAY, { font: BIG, align: 'center' });
      wrap(t('Fyll krukboken, ställ ut i galleriet och ta dagens specialbeställningar.'), w - 40).forEach((l, i) => txt(ctx, l, x + w / 2, y + 72 + i * 8, INK, { align: 'center' }));
      return;
    }
    const st = r.stage;
    note(ctx, x + 10, y + 46, w - 20, 96, { tint: 0xf1e2c8 });
    txt(ctx, t('Nästa: {0}', t(st.name)), x + 20, y + 53, CLAY, { font: BIG });
    wrap(t(st.desc), w - 50).slice(0, 2).forEach((l, i) => txt(ctx, l, x + 20, y + 65 + i * 7, INK));
    ctx.drawImage(ICONS.coin, x + 20, y + 82); txt(ctx, `${Math.floor(s.coins)} / ${st.cost}`, x + 32, y + 84, r.cashOk ? OK_INK : INK);
    meter(ctx, x + 20, y + 93, 120, 4, s.coins / st.cost, { col: GOLD });
    ctx.drawImage(ICONS.star, x + 160, y + 82); txt(ctx, `${s.stars} / ${st.stars}`, x + 172, y + 84, r.starsOk ? OK_INK : INK);
    meter(ctx, x + 160, y + 93, 120, 4, s.stars / st.stars, { col: GOLD });
    const can = r.cashOk && r.starsOk;
    btn(ctx, 'bygg', x + w / 2 - 70, y + 106, 140, 24, can ? t('Bygg {0}', t(st.name)) : t('Samla mer'), { style: can ? 'main' : 'wood', font: SMALL, disabled: !can, icon: ICONS.house });
    if (can) dot(ctx, x + w / 2 + 66, y + 103, tm);
    if (!owns('keys')) btn(ctx, 'nycklar', x + w - 104, y + 146, 94, 16, t('Allt direkt'), { style: 'paper', font: SMALL, icon: ICONS.bag });
  }
  function drawGlasyr(ctx, x, y, w) {
    // s1: händelsernas glasyrer syns först när de är ens egna; fler än nio → tätare rader
    // s6: labbets glasyrer står i labbet, som är sista kortet i rutnätet
    const list = GLAZES.filter((g) => !g.lab && (!g.ev || hasGlaze(s, g.id))), rh = list.length + 1 > 9 ? 38 : 44;
    {
      const i = list.length, cx = x + 10 + (i % 3) * ((w - 20) / 3), cy = y + 4 + ((i / 3) | 0) * rh, cw = (w - 20) / 3 - 6;
      const lab = labGlazes(), found = lab.filter((g) => hasGlaze(s, g.id)), ic = miniPot('vas', (found[0] || lab[1]).id);
      note(ctx, cx, cy, cw, rh - 4, { tint: 0xe8dcf0, pin: false });
      ctx.drawImage(ic, cx + 3, cy + rh - 7 - ic.height);
      txt(ctx, fit(t('Glasyrlabbet'), cw - 30), cx + 26, cy + 5, INK, { font: BIG });
      btn(ctx, 'labb', cx + 26, cy + 16, cw - 30, 16, t('Blanda {0}/{1}', found.length, lab.length), { style: 'main', font: SMALL });
      if (!found.length && stageN(s) >= 2) dot(ctx, cx + cw - 4, cy + 14, tm);
    }
    list.forEach((g, i) => {
      const cx = x + 10 + (i % 3) * ((w - 20) / 3), cy = y + 4 + ((i / 3) | 0) * rh, cw = (w - 20) / 3 - 6;
      const have = hasGlaze(s, g.id), open = g.stage <= stageN(s);
      note(ctx, cx, cy, cw, rh - 4, { tint: have ? 0xd8f0b8 : open ? 0xf2e0b8 : 0xc8bca8, pin: false });
      ctx.drawImage(miniPot('vas', g.id), cx + 3, cy + rh - 7 - miniPot('vas', g.id).height);
      txt(ctx, t(g.name), cx + 26, cy + 5, INK, { font: BIG });
      if (have) { ctx.drawImage(ICONS.check, cx + 25, cy + 17); txt(ctx, t('Din'), cx + 36, cy + 19, OK_INK); }
      else if (open) btn(ctx, 'gl:' + g.id, cx + 26, cy + 16, cw - 30, 16, String(g.cost), { style: s.coins >= g.cost ? 'gold' : 'paper', font: SMALL, icon: ICONS.coin, data: g.id, disabled: s.coins < g.cost });
      else { ctx.drawImage(ICONS.lock, cx + 25, cy + 16); txt(ctx, fit(t(STAGES[g.stage - 1].name), cw - 42), cx + 36, cy + 19, '#5a4a3a'); }
      if (g.rare) txt(ctx, t('Sällsynt'), cx + cw - 4, cy + rh - 12, GOLD_INK, { align: 'right' });
    });
  }
  function drawBok(ctx, x, y, w) {
    const n = bookCount(s), tot = bookTotal(s), next = (Math.floor(n / BOOK_MILESTONE) + 1) * BOOK_MILESTONE;
    // s8: fler än sex former (Tehusets) → sex per sida och en knapp för nästa sida
    const BF = bookForms(s), pages = Math.ceil(BF.length / 6), pg = Math.min(bookPage, pages - 1), FS = BF.slice(pg * 6, pg * 6 + 6);
    txt(ctx, t('{0} av {1} sidor', n, tot), x + 10, y + 2, INK);
    txt(ctx, t('Bonus {0} mynt vid {1}', BOOK_BONUS, Math.min(next, tot)), x + w - (pages > 1 ? 76 : 10), y + 2, GOLD_INK, { align: 'right' });
    if (pages > 1) btn(ctx, 'bokside', x + w - 70, y - 2, 60, 14, t('Sida {0}/{1}', pg + 1, pages), { style: 'gold', font: SMALL, icon: ICONS.arrow });
    meter(ctx, x + 10, y + 10, w - (pages > 1 ? 86 : 20), 3, n / tot);
    const BG = bookGlazes(s), cw = (w - 56) / BG.length;   // s6: upptäckta labbglasyrer blir nya kolumner
    BG.forEach((g, j) => { ctx.fillStyle = '#' + g.c.toString(16).padStart(6, '0'); ctx.fillRect(Math.round(x + 50 + j * cw + cw / 2 - 3), y + 17, 6, 4); });
    FS.forEach((f, i) => {
      const ry = y + 24 + i * 22;
      txt(ctx, fit(t(f.name), 40), x + 8, ry + 8, INK);
      BG.forEach((g, j) => {
        const cx = Math.round(x + 50 + j * cw), q = s.book[bookKey(f.id, g.id)];
        ctx.fillStyle = '#f2e0b8'; ctx.fillRect(cx + 1, ry, Math.floor(cw) - 2, 20); ctx.fillStyle = '#e0c890'; ctx.fillRect(cx + 1, ry + 19, Math.floor(cw) - 2, 1);
        if (q !== undefined) { const ic = miniPot(f.id, g.id); ctx.drawImage(ic, Math.round(cx + cw / 2 - ic.width / 2), ry + 20 - ic.height); }
        else { ctx.fillStyle = '#c8a468'; for (let k = 0; k < Math.floor(cw) - 4; k += 2) { ctx.fillRect(cx + 2 + k, ry + 1, 1, 1); ctx.fillRect(cx + 2 + k, ry + 18, 1, 1); } }
      });
    });
  }
  function drawGalleri(ctx, x, y, w) {
    if (!galleryOpen(s)) {
      note(ctx, x + 20, y + 20, w - 40, 60, { tint: 0xc8b8a0 });
      ctx.drawImage(ICONS.lock, x + 30, y + 30);
      wrap(t('Galleriet byggs i steg 5. Där ställer du ut dina finaste krukor, och besökarna betalar även när du är borta.'), w - 80).forEach((l, i) => txt(ctx, l, x + 42, y + 30 + i * 8, INK));
      return;
    }
    const pend = galleryPending(s);
    txt(ctx, t('Besökarna har betalat {0} mynt (samlas i högst {1} timmar)', pend, GALLERY_CAP_H), x + 10, y + 2, INK);
    btn(ctx, 'samla', x + w - 90, y + 12, 80, 18, t('Samla'), { style: 'gold', font: SMALL, icon: ICONS.coin, disabled: !pend });
    for (let i = 0; i < GALLERY_SPOTS; i++) {
      const cx = x + 14 + i * ((w - 28) / GALLERY_SPOTS), cw = (w - 28) / GALLERY_SPOTS - 8, cy = y + 36;
      ui.add('spot:' + i, cx, cy, cw, 90, i);
      ctx.fillStyle = pickSpot === i ? '#f6d050' : '#9c7a48'; ctx.fillRect(cx - 1, cy - 1, cw + 2, 92);
      ctx.fillStyle = '#fff4dc'; ctx.fillRect(cx, cy, cw, 90); ctx.fillStyle = '#f2e0b8'; ctx.fillRect(cx, cy + 60, cw, 30);
      ctx.fillStyle = '#56321e'; ctx.fillRect(cx + 5, cy + 69, cw - 10, 18); ctx.fillStyle = '#a46a3a'; ctx.fillRect(cx + 6, cy + 70, cw - 12, 16); ctx.fillStyle = '#c98e52'; ctx.fillRect(cx + 6, cy + 70, cw - 12, 2); ctx.fillStyle = '#7c4a2a'; ctx.fillRect(cx + 6, cy + 84, cw - 12, 2);
      const p = s.gallery[i];
      if (p) { drawStanding(ctx, potSprite(p, true), cx + cw / 2, cy + 70); txt(ctx, Math.round(p.q * 100) + ' %', cx + cw / 2, cy + 76, PAPER, { align: 'center', shadow: '#56321e' }); btn(ctx, 'dela:' + i, cx + 3, cy + 3, cw - 6, 14, t('Dela'), { style: 'paper', font: SMALL, data: i }); }   // s4
      else txt(ctx, t('Tom'), cx + cw / 2, cy + 40, '#8a7a68', { align: 'center' });
    }
    if (pickSpot >= 0) {
      txt(ctx, s.shelf.length ? t('Välj en kruka från hyllan:') : t('Hyllan är tom'), x + 10, y + 132, GOLD_INK);
      s.shelf.forEach((p, j) => { const bx = x + 10 + j * 30; btn(ctx, 'hyl:' + j, bx, y + 140, 28, 28, '', { style: 'paper', data: j }); drawAt(ctx, potSprite(p, true, 0.5), bx + 14, y + 165); });
    } else txt(ctx, t('Tryck på en plats för att ställa ut en kruka från hyllan.'), x + 10, y + 132, INK_SOFT);
  }

  return {
    name: 'bok',
    update(dt) { tm += dt; if (msgT > 0) msgT -= dt; },
    draw(ctx) {
      ctx.drawImage(workshopBg(), 0, 0);
      ctx.fillStyle = 'rgba(30,22,18,.45)'; ctx.fillRect(0, 18, 384, 198);
      drawHud(ctx, s, G);
      const x = 8, y = 22, w = 368, h = 190;
      ctx.drawImage(plank(w, h), x, y);
      // u5: flikarna 19 bildpunkter höga (förut 15 = 25 pt)
      TABS.forEach(([id, lab], i) => btn(ctx, 'tab:' + id, x + 18 + i * 76, y + 3, 72, 19, lab, { style: tab === id ? 'gold' : 'wood', font: SMALL, sel: tab === id }));
      btn(ctx, 'hem', x + w - 58, y + 3, 52, 19, t('Verkstan'), { style: 'paper', font: SMALL, icon: ICONS.back });
      const cy = y + 24;
      if (tab === 'bygg') drawBygg(ctx, x, cy, w);
      else if (tab === 'glasyr') drawGlasyr(ctx, x, cy, w);
      else if (tab === 'bok') drawBok(ctx, x, cy, w);
      else drawGalleri(ctx, x, cy, w);
      if (msg && msgT > 0) toast(ctx, msg, 192, 200);
    },
    click(r) {
      const id = r.id;
      if (hudClick(G, r)) return;
      if (id.startsWith('tab:')) { tab = id.slice(4); pickSpot = -1; play('tick'); }
      else if (id === 'bokside') { bookPage = (bookPage + 1) % Math.max(1, Math.ceil(bookForms(s).length / 6)); play('tick'); }
      else if (id === 'hem') { play('click'); G.goto('verkstad'); }
      else if (id === 'bygg') {
        const st = stageReady(s)?.stage;
        // a7 (rapporten 18 dec): tillbaka till verkstaden, där det nya dyker upp med damm och konfetti; rutan kommer efteråt
        if (upgradeStage(s)) { G.persist(); play('niva'); G.st8('steg_' + s.stage); G.happy('steg'); G.goto('verkstad', { built: { n: s.stage, reward: { title: t('{0} är byggd!', t(st.name)), lines: wrap(t(st.desc), 170), house: true } } }); }
      } else if (id === 'nycklar') G.butik.show('bygg', 'keys');
      else if (id === 'labb') { play('click'); G.st8('labb_oppnad'); G.menus.show('labb', {}); }
      else if (id.startsWith('gl:')) { if (buyGlaze(s, r.data)) { G.persist(); play('kop'); say(t('{0} glasyr är din!', t(GLAZES.find((g) => g.id === r.data).name))); } }
      else if (id === '__disabled' && r.data?.id?.startsWith('gl:')) { play('fel'); say(t('För få mynt')); }
      else if (id === 'samla') { const n = collectGallery(s); if (n) { G.persist(); play('kassa'); say(t('+{0} mynt från galleriet', n)); } }
      else if (id.startsWith('dela:')) { const p = s.gallery[r.data]; if (p) { play('click'); G.st8('dela_kruka'); sharePot(p).then((res) => { if (res === 'delad') { say(t('Tack för att du delar!')); G.st8('dela_kruka_klar'); } else if (res === 'sparad') say(t('Bilden är sparad')); }); } }
      else if (id.startsWith('spot:')) { pickSpot = pickSpot === r.data ? -1 : r.data; play('tick'); }
      else if (id.startsWith('hyl:') && pickSpot >= 0) { if (placeInGallery(s, r.data, pickSpot)) { G.persist(); play('ok'); pickSpot = -1; } }
    },
    key(code) { if (code === 'Escape') G.goto('verkstad'); },
    _debug: { get tab() { return tab; } },
  };
}
