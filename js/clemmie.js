// Clemmies handledning: grävlingen som drev verkstaden förut säger vad nästa steg är, tills första krukan är
// levererad (s.tut = 99). Inga rutor som måste klickas bort – bara en pratbubbla som följer det man gör.
import { txt, wrap, INK } from './ui.js';
import { bubble, clemmieSprite, drawStanding } from './art.js';
import { kilnBusy, stageN, stageReady, bestFor } from './state.js';
import { STAGES } from './data.js';
import { t } from './i18n.js';
import { guideActive } from './guide.js';

export function hint(s, scene) {
  if (!s || guideActive(s)) return null;   // guiden pratar själv
  if (s.tut >= 99) return laterHint(s, scene);
  if (scene === 'dreja') return t('Dra fingret mot leran. Krukan följer fingret - håll dig nära den prickade linjen. Tryck Klar när den liknar.');
  if (scene === 'glasyr') return t('Måla krukan i beställningens färg. Hinken fyller allt på en gång, penseln en ruta.');
  if (scene === 'torg') return s.shelf.length ? t('Tryck på Hilda för att lämna skålen.') : t('Här lämnar du krukorna. Hyllan är tom än.');
  if (s.shelf.length) return t('Skålen är bränd! Gå till torget och lämna den.');
  if (kilnBusy(s)) return t('Ugnen bränner. Den fortsätter även när du är borta.');
  if (s.rack.length) return t('Krukan står på tork i fönstret. Tryck på ugnen för att bränna den.');
  return t('Välkommen till Kilnhollow! Tryck på Hildas lapp för att dreja hennes skål.');
}
// m5 (rapporten 18 dec): efter första krukan hjälper Clemmie resten av första dagen (nästa kruka medan ugnen bränner,
// sälja det ingen beställt) och säger till när det första bygget går att köpa, vilken dag det än är.
function laterHint(s, scene) {
  if (scene === 'verkstad') {
    const rd = stageReady(s);
    if (stageN(s) === 1 && rd?.cashOk && rd?.starsOk) return t('Du har råd med {0}! Tryck på Bygg.', t(STAGES[1].name));
    if (s.day >= 2) return null;
    if (s.orders.some((o) => bestFor(s, o) >= 0)) return t('En kruka passar en beställning. Gå till torget och lämna den.');
    if (kilnBusy(s) && s.orders.length) return t('Ugnen bränner. Dreja nästa beställning under tiden.');
    if (s.orders.length) return t('Tryck på nästa lapp. När tavlan är tom är dagen slut.');
    return null;
  }
  if (scene === 'torg' && s.day < 2 && s.shelf.length && !s.orders.some((o) => bestFor(s, o) >= 0)) return t('Krukor som ingen beställt kan du sälja i ståndet.');
  return null;
}
// Clemmie med pratbubbla (x = fötternas mitt, y = fötterna)
export function drawClemmie(ctx, x, y, tm, text, bw = 150, tipY = null, boxCx = x) {
  const sp = clemmieSprite(tm);
  drawStanding(ctx, sp, x, y);
  if (!text) return;
  const lines = wrap(text, bw - 8);
  const h = lines.length * 7;
  const [bx, by] = bubble(ctx, x, tipY ?? y - sp.height - 1, bw - 8, h, true, boxCx);
  lines.forEach((l, i) => txt(ctx, l, bx, by + i * 7, INK));
}
