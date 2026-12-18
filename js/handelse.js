// Händelsen i spelet (bonus 11, 1.0.4/1.1): «Vintermarknaden i Kilnhollow». Medan den pågår snöar det på startskärmen
// och torget, varje dag finns en vintergåva (lera och mynt) och ett vinteruppdrag (lämna 3 krukor på torget, ger
// mynt och stjärnor). Fem dagar med klart uppdrag ger seladonglasyren (eller mynt om den redan är din).
// Datumen läses från servern (GET kilnclay.8bitcat.io/handelse, G4) och sparas; utan nät gäller standarddatumen.
// Läget per spelare ligger i sparfilen (s.ev), så att «Börja om» börjar om även händelsen.
import { dayKey } from './state.js';
import { GLAZE } from './data.js';

// s1 (rapporten 18 dec): fler händelser än vintermarknaden. Tre sorter med egna texter, egen dekor, egna gästbybor
// (data.js, ev) och en egen glasyr som slutbelöning:
//   vinter  19 dec – 6 jan, snö, seladon (5 dagar)
//   var     20 mars – 5 april, körsbärsblad, körsbärsglasyren (5 dagar)
//   helg    fredag – söndag varannan vecka (jämna veckor), flaggor, honungsglasyren (2 dagar)
// Schemat räknas fram här (fungerar utan nät). Servern (GET /handelse) kan ändra datumen; dess svar gäller bara medan
// det pågår eller är på väg.
const KEY = 'kilnclay.handelse';
const SERVER = 'https://kilnclay.8bitcat.io';
export const EV_GOAL = 3;                 // krukor att lämna per dag
export const EV_GIFT = { lera: 8, kr: 40 };
export const EV_TASK = { kr: 80, stars: 2 };
export const TYPER = {
  vinter: { namn: 'Vintermarknaden', gava: 'Vintergåvan', uppdrag: 'Vinteruppdrag', klart: 'Vinteruppdraget klart!', klartIdag: 'Vinteruppdraget klart i dag!', status: 'Vinteruppdrag: {0}/{1} krukor', over: 'Vintermarknaden är över för i år.',
    text: 'Det snöar i Kilnhollow! Byborna handlar julklappar på torget. Varje dag finns en vintergåva och ett vinteruppdrag.', ikon: 'snow', col: '#2e5a7a', tint: 0xe8f0f8, meter: '#5a9ac0', ruta: '#c8e0ec', days: 5, glaze: 'seladon', kr: 400 },
  var: { namn: 'Vårmarknaden', gava: 'Vårgåvan', uppdrag: 'Våruppdrag', klart: 'Våruppdraget klart!', klartIdag: 'Våruppdraget klart i dag!', status: 'Våruppdrag: {0}/{1} krukor', over: 'Vårmarknaden är över för i år.',
    text: 'Körsbärsträden blommar i Kilnhollow! Byborna köper krukor till vårens blommor. Varje dag finns en vårgåva och ett våruppdrag.', ikon: 'blom', col: '#a8506a', tint: 0xfbe4ea, meter: '#e08aa0', ruta: '#f6c8d4', days: 5, glaze: 'korsbar', kr: 400 },
  helg: { namn: 'Helgmarknaden', gava: 'Helggåvan', uppdrag: 'Helguppdrag', klart: 'Helguppdraget klart!', klartIdag: 'Helguppdraget klart i dag!', status: 'Helguppdrag: {0}/{1} krukor', over: 'Helgmarknaden är över. Nästa kommer om två veckor.',
    text: 'Helgmarknad på torget! Flaggor, fiol och gäster från grannbyn. Varje dag finns en helggåva och ett helguppdrag.', ikon: 'flagga', col: '#9a3a2a', tint: 0xfdf0d8, meter: '#d8a040', ruta: '#f4d8a0', days: 2, glaze: 'honung', kr: 200 },
};
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dag = (s) => new Date(s + 'T00:00:00').getTime();
const isoWeek = (d) => { const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = x.getUTCDay() || 7; x.setUTCDate(x.getUTCDate() + 4 - n); const y0 = new Date(Date.UTC(x.getUTCFullYear(), 0, 1)); return Math.ceil(((x - y0) / 864e5 + 1) / 7); };
// händelsen som pågår vid tiden now enligt schemat, eller null
export function schema(now = Date.now()) {
  const d = new Date(now), y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate();
  if (m === 12 && dd >= 19) return { id: 'vinter' + String(y).slice(2), typ: 'vinter', fran: `${y}-12-19`, till: `${y + 1}-01-06` };
  if (m === 1 && dd <= 6) return { id: 'vinter' + String(y - 1).slice(2), typ: 'vinter', fran: `${y - 1}-12-19`, till: `${y}-01-06` };
  const v0 = dag(`${y}-03-20`), v1 = dag(`${y}-04-05`) + 864e5;
  if (now >= v0 && now < v1) return { id: 'var' + String(y).slice(2), typ: 'var', fran: `${y}-03-20`, till: `${y}-04-05` };
  // helgmarknaden: fredag–söndag i jämna veckor (fredagens vecka)
  const wd = d.getDay(), back = wd === 5 ? 0 : wd === 6 ? 1 : wd === 0 ? 2 : -1;
  if (back >= 0) {
    const fri = new Date(y, m - 1, dd - back), sun = new Date(y, m - 1, dd - back + 2);
    if (isoWeek(fri) % 2 === 0) return { id: 'helg' + iso(fri).replace(/-/g, ''), typ: 'helg', fran: iso(fri), till: iso(sun) };
  }
  return null;
}
const typAv = (h) => (h?.typ && TYPER[h.typ] ? h.typ : String(h?.id || '').startsWith('var') ? 'var' : String(h?.id || '').startsWith('helg') ? 'helg' : 'vinter');
const current = (h, now = Date.now()) => !!h && now >= dag(h.fran) && now < dag(h.till) + 864e5;
let H = schema() || { id: 'vinter26', typ: 'vinter', fran: '2026-12-19', till: '2027-01-06' };
export let EV_DAYS = TYPER[typAv(H)].days;
function setH(h) { H = { ...h, typ: typAv(h) }; EV_DAYS = TYPER[H.typ].days; }
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s?.fran && s?.till && (current(s) || dag(s.fran) > Date.now())) setH(s); } catch { /* ingen lagring */ }
// pågår ingen sparad händelse används schemat (byter vid midnatt även medan appen är öppen)
function refresh(now = Date.now()) { if (!current(H, now)) { const n = schema(now); if (n && n.id !== H.id) setH(n); } }

// hämtas en gång vid start (main.js); tyst om det inte går
export function hamtaHandelse() {
  try {
    fetch(SERVER + '/handelse').then((r) => r.json()).then((j) => {
      if (j?.ok && j.fran && j.till && (current(j) || dag(j.fran) > Date.now()) && !(current(H) && !current(j))) { setH({ id: j.id, typ: j.typ, fran: j.fran, till: j.till }); try { localStorage.setItem(KEY, JSON.stringify(H)); } catch { /* ok */ } }
    }).catch(() => {});
  } catch { /* inget nät */ }
}
// pågår händelsen nu? (till och med sista dagen, i telefonens egen tid). ?vinter=1 / ?var=1 / ?helg=1 tvingar på den.
export function hasEvent(now = Date.now()) {
  try {
    if (typeof location !== 'undefined') for (const k of Object.keys(TYPER)) if (location.search.includes(k + '=1')) { if (H.typ !== k) setH({ id: k + 'test', typ: k, fran: iso(new Date(now)), till: iso(new Date(now + 3 * 864e5)) }); return true; }
  } catch { /* ok */ }
  refresh(now);
  return current(H, now);
}
export const eventInfo = () => ({ ...H });
export const evTyp = () => (hasEvent() ? H.typ : null);
export const TYP = () => TYPER[H.typ] || TYPER.vinter;
// datum som «19/12» (siffror fungerar på alla språk i pixeltypsnittet)
export const kortDatum = (s) => { const [, m, d] = s.split('-').map(Number); return `${d}/${m}`; };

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
    const T = TYP();
    if (!s.glazes[T.glaze]) { s.glazes[T.glaze] = true; res.final = T.glaze; }
    else { s.coins += T.kr; res.finalKr = T.kr; }
  }
  return res;
}
export const finalName = () => GLAZE[TYP().glaze].name;
// dekoren över en scen: snö (vinter), körsbärsblad (vår) eller flaggspel och konfetti (helg)
export function snow(ctx, tm, { y0 = 0, y1 = 216, flags = true } = {}) {
  const h = y1 - y0, typ = H.typ;
  if (typ === 'var') {
    // 40 körsbärsblad, 2×1 eller 2×2, rosa, som singlar ned i bågar
    for (let i = 0; i < 40; i++) {
      const sp = 8 + (i * 5) % 10, y = y0 + ((tm * sp + i * 41) % h);
      const x = Math.round((i * 71 + Math.sin(tm * 1.1 + i * 2) * 7 + tm * 6) % 384);
      ctx.fillStyle = i % 3 ? '#f6c8d4' : '#e08aa0'; ctx.fillRect(x, Math.round(y), 2, i % 4 ? 1 : 2);
    }
    return;
  }
  if (typ === 'helg') {
    // flaggspel i två bågar högst upp och lite konfetti
    for (let b = 0; b < (flags ? 2 : 0); b++) {
      const x0 = b * 192, cols = ['#c0463a', '#e6b84a', '#3f8f9a', '#5a9a4a', '#fff8ec'];
      for (let x = 0; x < 192; x++) { const yy = y0 + 4 + Math.round(Math.sin((x / 192) * Math.PI) * 9); ctx.fillStyle = '#56321e'; ctx.fillRect(x0 + x, yy, 1, 1); }
      for (let k = 0; k < 11; k++) {
        const fx = x0 + 8 + k * 16, fy = y0 + 5 + Math.round(Math.sin(((fx - x0) / 192) * Math.PI) * 9), sw = Math.round(Math.sin(tm * 3 + k) * 0.6);
        ctx.fillStyle = cols[(k + b) % 5]; ctx.fillRect(fx - 2 + sw, fy, 5, 2); ctx.fillRect(fx - 1 + sw, fy + 2, 3, 2); ctx.fillRect(fx + sw, fy + 4, 1, 1);
      }
    }
    for (let i = 0; i < 18; i++) { const y = y0 + 20 + ((tm * 12 + i * 47) % (h - 20)), x = Math.round((i * 89 + Math.sin(tm + i) * 5) % 384); ctx.fillStyle = ['#c0463a', '#e6b84a', '#3f8f9a'][i % 3]; ctx.fillRect(x, Math.round(y), 1, 1); }
    return;
  }
  for (let i = 0; i < 60; i++) {
    const sp = 10 + (i * 7) % 14, big = i % 5 === 0;
    const y = y0 + ((tm * sp + i * 37) % h);
    const x = Math.round((i * 67 + Math.sin(tm * 0.8 + i) * 4 + tm * 3) % 384);
    ctx.fillStyle = big ? '#fff8ec' : '#f0e4d4';
    ctx.fillRect(x, Math.round(y), big ? 2 : 1, big ? 2 : 1);
  }
}
// för proven
export function _setEvent(fran, till, id = 'test', typ = null) { setH({ id, typ, fran, till }); }
