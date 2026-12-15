// Händelsen i spelet (bonus 11, 1.0.4/1.1): «Vintermarknaden i Kilnhollow». Medan den pågår snöar det på startskärmen
// och torget, varje dag finns en vintergåva (lera och mynt) och ett vinteruppdrag (lämna 3 krukor på torget, ger
// mynt och stjärnor). Fem dagar med klart uppdrag ger seladonglasyren (eller mynt om den redan är din).
// Datumen läses från servern (GET kilnclay.8bitcat.io/handelse, G4) och sparas; utan nät gäller standarddatumen.
// Läget per spelare ligger i sparfilen (s.ev), så att «Börja om» börjar om även händelsen.
import { dayKey } from './state.js';
import { GLAZE } from './data.js';

const KEY = 'kilnclay.handelse';
const SERVER = 'https://kilnclay.8bitcat.io';
export const EV_GOAL = 3;                 // krukor att lämna per dag
export const EV_DAYS = 5;                 // dagar med klart uppdrag för slutbelöningen
export const EV_GIFT = { lera: 8, kr: 40 };
export const EV_TASK = { kr: 80, stars: 2 };
export const EV_FINAL = { glaze: 'seladon', kr: 400 };
let H = { id: 'vinter26', fran: '2026-12-19', till: '2027-01-06' };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s?.fran && s?.till) H = s; } catch { /* ingen lagring */ }

// hämtas en gång vid start (main.js); tyst om det inte går
export function hamtaHandelse() {
  try {
    fetch(SERVER + '/handelse').then((r) => r.json()).then((j) => {
      if (j?.ok && j.fran && j.till) { H = { id: j.id, fran: j.fran, till: j.till }; try { localStorage.setItem(KEY, JSON.stringify(H)); } catch { /* ok */ } }
    }).catch(() => {});
  } catch { /* inget nät */ }
}
const dag = (iso) => new Date(iso + 'T00:00:00').getTime();
// pågår händelsen nu? (till och med sista dagen, i telefonens egen tid). ?vinter=1 tvingar på den (prov, skärmbilder).
export function hasEvent(now = Date.now()) {
  try { if (typeof location !== 'undefined' && location.search.includes('vinter=1')) return true; } catch { /* ok */ }
  return now >= dag(H.fran) && now < dag(H.till) + 24 * 3600e3;
}
export const eventInfo = () => ({ ...H });
// datum som «19/12» (siffror fungerar på alla språk i pixeltypsnittet)
export const kortDatum = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${d}/${m}`; };

// spelarens läge i händelsen, nollas när en ny händelse (nytt id) börjar
export function ev(s) {
  if (!s.ev || s.ev.id !== H.id) s.ev = { id: H.id, day: '', n: 0, done: false, gift: '', days: 0, final: false };
  const d = dayKey();
  if (s.ev.day !== d) { s.ev.day = d; s.ev.n = 0; s.ev.done = false; }
  return s.ev;
}
export const giftOpen = (s) => hasEvent() && ev(s).gift !== dayKey();
// vintergåvan → { lera, kr } eller null
export function claimGift(s) {
  if (!giftOpen(s)) return null;
  const e = ev(s);
  e.gift = dayKey(); s.clay += EV_GIFT.lera; s.coins += EV_GIFT.kr;
  return { ...EV_GIFT };
}
// en kruka lämnad på torget → null, eller { task: true, final: glasyr-id | null, kr } när dagens uppdrag blev klart
export function onDeliver(s) {
  if (!hasEvent()) return null;
  const e = ev(s);
  if (e.done) return null;
  e.n = Math.min(EV_GOAL, e.n + 1);
  if (e.n < EV_GOAL) return null;
  e.done = true; e.days += 1;
  s.coins += EV_TASK.kr; s.stars += EV_TASK.stars;
  const res = { task: true, kr: EV_TASK.kr, stars: EV_TASK.stars, final: null, finalKr: 0 };
  if (e.days >= EV_DAYS && !e.final) {
    e.final = true;
    if (!s.glazes[EV_FINAL.glaze]) { s.glazes[EV_FINAL.glaze] = true; res.final = EV_FINAL.glaze; }
    else { s.coins += EV_FINAL.kr; res.finalKr = EV_FINAL.kr; }
  }
  return res;
}
export const finalName = () => GLAZE[EV_FINAL.glaze].name;
// snöfall över en scen: 60 flingor i 1–2 bildpunkter, gräddvita (aldrig rent vitt), som faller och vajar
export function snow(ctx, tm, { y0 = 0, y1 = 216 } = {}) {
  const h = y1 - y0;
  for (let i = 0; i < 60; i++) {
    const sp = 10 + (i * 7) % 14, big = i % 5 === 0;
    const y = y0 + ((tm * sp + i * 37) % h);
    const x = Math.round((i * 67 + Math.sin(tm * 0.8 + i) * 4 + tm * 3) % 384);
    ctx.fillStyle = big ? '#fff8ec' : '#f0e4d4';
    ctx.fillRect(x, Math.round(y), big ? 2 : 1, big ? 2 : 1);
  }
}
// för proven
export function _setEvent(fran, till, id = 'test') { H = { id, fran, till }; }
