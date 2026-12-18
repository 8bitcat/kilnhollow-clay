// Guiden (rapporten 18 dec, u1 + m4 + m5; regel 1c i grundreglerna): spelaren gör för att komma framåt. Guiden följer
// första krukan – lappen, drejskivan, glaseringen, ugnen, torget och leveransen – och lyser på den riktiga knappen.
// Resten av skärmen tonas ned, och i verkstaden och på torget tar bara den utpekade knappen emot tryck. Steget räknas
// fram ur spelets läge varje bild, så guiden går vidare av sig själv när spelaren trycker. Inga «Nästa»-knappar:
// steget när ugnen bränner förklarar bara och går vidare när krukan är klar. «Hoppa över» står kvar uppe till höger,
// och «Visa guiden» i Inställningar kör den igen på nästa kruka (s.guideAgain). Clemmies tips (clemmie.js) tar över
// efter guiden och för den som hoppar över.
import { ui, btn, txt, wrap, note, ICONS, INK, CLAY, SMALL } from './ui.js';
import { clemmieSprite, drawStanding } from './art.js';
import { kilnBusy, kilnFree, bestFor } from './state.js';
import { VILLAGER } from './data.js';
import { t } from './i18n.js';

const KEY = 'kilnclay.guide';
const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } };
const markSeen = () => { try { localStorage.setItem(KEY, '1'); } catch { /* privat läge */ } };
export const N = 6;
let tm = 0, started = false, lastN = 0;

export function guideActive(s) { return !!s && ((s.tut < 99 && !seen()) || !!s.guideAgain); }
export function guideFinish(G, skipped = false) {
  const s = G.save; markSeen(); if (s) s.guideAgain = false;
  G.st8?.(skipped ? 'guide_hoppad' : 'guide_klar'); G.persist?.();
}
export function guideRestart(G) { const s = G.ensureSave(); s.guideAgain = true; started = false; lastN = 0; G.persist(); }

// steget just nu: { n (1–6, null = sidosteg), text, id (knappens id) eller rect, block (bara knappen tar emot tryck) }
function step(G) {
  const s = G.save, sc = G.scene, name = sc?.name;
  if (name === 'verkstad') {
    if (sc._fire) return null;                              // elden har egen text
    if (s.shelf.length) return { n: 5, id: 'torg', block: true, text: t('Krukan är bränd! Tryck på Torget.') };
    if (s.rack.length && kilnFree(s) >= 0) return { n: 4, id: 'kiln', block: true, text: t('Krukan har torkat. Tryck på Bränn och stoppa elden i det gröna.') };
    if (kilnBusy(s)) {
      const o = s.orders.find((x, i) => i > 0 && bestFor(s, x) < 0) ? 1 : -1;
      return { n: null, id: o > 0 ? 'order:1' : null, block: false, text: o > 0 ? t('Ugnen bränner av sig själv, även när du är borta. Medan du väntar kan du dreja {0}s kruka.', t(VILLAGER[s.orders[1].who].name)) : t('Ugnen bränner av sig själv, även när du är borta.') };
    }
    if (G.work) return null;
    const o = s.orders[0];
    return o ? { n: 1, id: 'order:0', block: true, text: t('Byborna sätter upp beställningar på tavlan. Tryck på {0}s lapp.', t(VILLAGER[o.who].name)) } : null;
  }
  if (name === 'dreja') {
    const g = sc._guide; if (!g) return null;
    if (g.worked < 0.4 || g.q < 0.5) return { n: 2, rect: g.rect, block: false, text: t('Dra fingret längs den prickade linjen. Krukan följer fingret.') };
    return { n: 2, id: 'klar', block: false, text: t('Bra! Tryck på Klar när krukan liknar linjen.') };
  }
  if (name === 'glasyr') {
    const g = sc._guide; if (!g) return null;
    if (!g.painted) return { n: 3, rect: g.rect, block: false, text: t('Hinken är vald. Tryck på krukan för att måla hela.') };
    return { n: 3, id: 'klar', block: false, text: t('Tryck på Klar. Krukan ställs på tork i fönstret.') };
  }
  if (name === 'torg') {
    if (sc._debug?.summary) return null;
    const i = s.orders.findIndex((o) => bestFor(s, o) >= 0);
    if (i >= 0) return { n: 6, id: 'v:' + i, block: true, text: t('Tryck på {0} för att lämna krukan.', t(VILLAGER[s.orders[i].who].name)) };
    return null;
  }
  return null;
}

export function drawGuide(ctx, G, dt) {
  const s = G.save;
  if (!guideActive(s)) return;
  tm += dt;
  const st = step(G);
  if (!st) return;
  if (!started) { started = true; G.st8?.('guide_start'); }
  if (st.n && st.n !== lastN) { lastN = st.n; G.st8?.('guide_steg_' + st.n); }
  const r = st.id ? ui.find(st.id) : null, rect = r ? [r.x, r.y, r.w, r.h] : st.rect || null;
  if (st.block) ui.add('guide:block', 0, 0, 384, 216);
  if (rect) {
    const [rx, ry, rw, rh] = [rect[0] - 2, rect[1] - 2, rect[2] + 4, rect[3] + 4];
    ctx.fillStyle = 'rgba(30,22,18,0.55)';
    ctx.fillRect(0, 18, 384, Math.max(0, ry - 18)); ctx.fillRect(0, ry + rh, 384, 216 - ry - rh);
    ctx.fillRect(0, ry, rx, rh); ctx.fillRect(rx + rw, ry, 384 - rx - rw, rh);
    const on = ((tm * 3) | 0) % 2;
    ctx.fillStyle = on ? '#f6d050' : '#fff8ec';
    ctx.fillRect(rx - 1, ry - 1, rw + 2, 1); ctx.fillRect(rx - 1, ry + rh, rw + 2, 1); ctx.fillRect(rx - 1, ry, 1, rh); ctx.fillRect(rx + rw, ry, 1, rh);
    if (r && st.block) ui.add(r.id, r.x, r.y, r.w, r.h, r.data);   // knappen går före spärren
    // pekfingret studsar mot knappens nedre högra hörn (inte över drejskivan, där fingret behövs själv)
    if (st.id) { const b = Math.round(Math.abs(Math.sin(tm * 4)) * 3); ctx.drawImage(ICONS.peka, Math.min(374, rx + rw - 6 + b), Math.min(204, ry + rh - 4 + b)); }
  }
  // lappen med Clemmie: på motsatt halva mot det som lyser
  const top = !rect || rect[1] + rect[3] / 2 > 110;
  const nw = 200, lines = wrap(st.text, nw - 50), nh = Math.max(34, lines.length * 8 + 18 + (st.n ? 8 : 0));
  let nx = rect ? Math.round(rect[0] + rect[2] / 2 - nw / 2) : 92; nx = Math.max(4, Math.min(384 - nw - 4, nx));
  if (rect && rect[0] < 130 && nx < rect[0] + rect[2]) nx = Math.min(384 - nw - 4, rect[0] + rect[2] + 6);   // inte över det som lyser
  const ny = top ? 22 : 212 - nh;
  note(ctx, nx, ny, nw, nh, { tint: 0xfff4d0 });
  drawStanding(ctx, clemmieSprite(tm), nx + 20, ny + nh - 5);
  let ty = ny + 6;
  if (st.n) { txt(ctx, t('Steg {0} av {1}', st.n, N), nx + 40, ty, CLAY); ty += 9; }
  lines.forEach((l, i) => txt(ctx, l, nx + 40, ty + i * 8, INK));
  btn(ctx, 'guide:skip', 4, 200, 56, 14, t('Hoppa över'), { style: 'paper', font: SMALL });
}

export function guideClick(G, r) {
  if (r.id === 'guide:skip') { guideFinish(G, true); return true; }
  return r.id === 'guide:block';
}
