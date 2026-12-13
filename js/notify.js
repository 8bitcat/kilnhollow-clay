// Notiserna (grundregel 4 och 5: lokala påminnelser + push från vår egen server).
// - Lokala notiser schemaläggs i telefonen när appen går i bakgrunden: «bränningen är klar» exakt när ugnen är
//   färdig, «nya beställningar» nästa dag, sviten på kvällen, galleriet fullt och dagens gåva efter 3 dagar.
// - Pushkoden skickas till kilnclay.8bitcat.io (server/), som skickar en «verkstaden väntar»-push till den som inte
//   öppnat spelet på flera dagar (högst var 4:e dag, aldrig 21–08 i telefonens tid, inget efter 3 veckor).
// Regler: högst 2 lokala per dag, inga 21–08, lov frågas efter första levererade krukan (aldrig vid start), efter
// 14 dagar utan appen kommer inget mer lokalt. Texterna roteras så att samma text inte kommer två gånger i rad.
// Läget sparas för sig (kilnclay.notis), så att «Börja om» inte frågar om lov igen.
import { t, LANG } from './i18n.js';
import { stageReady, lastReady, kilnBusy, galleryOpen } from './state.js';
import { FORM, GLAZE, GALLERY_CAP_H } from './data.js';
import { streakNow, giftReady } from './gavor.js';

const KEY = 'kilnclay.notis';
export const SERVER = 'https://kilnclay.8bitcat.io';
const plugins = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || {} : {}; } catch { return {}; } };
const TESTN = (() => { try { return new URLSearchParams(location.search).has('testnotis'); } catch { return false; } })();
const LN = () => plugins().LocalNotifications || (TESTN ? { checkPermissions: async () => ({ display: 'prompt' }), requestPermissions: async () => ({ display: 'granted' }) } : null);
const PN = () => plugins().PushNotifications || null;
const H = 3600000, DAY = 24 * H;
const IDS = { kiln: 400, tomorrow: 401, streak: 402, upgrade: 403, back3: 404, gallery: 405 };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };

function read() { try { return { asked: false, token: '', days: [], ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { asked: false, token: '', days: [] }; } }
const N = read();
function persistN() { try { localStorage.setItem(KEY, JSON.stringify(N)); } catch { /* ingen lagring */ } }

const dayKey = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
// sviten = dagar i rad som dagens belöning tagits (gavor.js)
export function streak(now = Date.now()) { return { n: streakNow(now), today: !giftReady(now) }; }

function allowed(ms) {
  const d = new Date(ms);
  if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); } else if (d.getHours() < 8) d.setHours(9, 0, 0, 0);
  return d.getTime();
}
const at = (daysAhead, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0); return d.getTime(); };
const usualHour = () => Math.min(20, Math.max(9, new Date().getHours()));

// roterande texter: nästa text i listan varje gång (sparas), så att samma inte kommer två gånger i rad
const ROT = {
  tomorrow: ['Borgmästaren har skickat en ny beställning till Kilnhollow.', 'Byborna har satt upp nya lappar på tavlan.', 'Drejskivan står redo. Dag {0} väntar!', 'Igelkottarna behöver tekoppar till kalaset!', 'Leran är fuktig och fin i dag.'],
  back3: ['Dagens gåva väntar i verkstaden.', 'Clemmie undrar hur det går med ugnen.', 'Torget saknar dina krukor!'],
};
function rot(k, ...a) { const L = ROT[k]; N.rot = N.rot || {}; const i = (N.rot[k] = ((N.rot[k] ?? -1) + 1) % L.length); persistN(); return t(L[i], ...a); }
function kilnText(save) {
  const pots = save.kiln.filter(Boolean).map((k) => k.pot);
  if (!pots.length) return null;
  const p = pots[0], same = pots.every((q) => q.form === p.form && q.main === p.main);
  const what = p.main ? t('{0} {1}', t(GLAZE[p.main].name), t(FORM[p.form].name).toLowerCase()) : t(FORM[p.form].name);
  if (pots.length === 1) return t('Bränningen är klar. Din {0} väntar på hyllan.', what.toLowerCase());
  return same ? t('Bränningen är klar. {0} × {1} väntar på hyllan.', pots.length, what.toLowerCase()) : t('Bränningen är klar. {0} krukor väntar på hyllan.', pots.length);
}

// alla notiser som borde ligga i kö just nu: [{ id, prio, t, body }]
export function plan(save, now = Date.now()) {
  const out = [];
  if (!save) return out;
  const ready = kilnBusy(save) ? lastReady(save) : null;
  if (ready && ready > now + 60000) out.push({ id: IDS.kiln, prio: 0, t: ready, body: kilnText(save), exact: true });
  const ss = streak(now);
  if (ss.today && ss.n >= 2) out.push({ id: IDS.streak, prio: 1, t: at(1, 18, 30), body: t('Håll sviten vid liv: {0} dagar i rad. Öppna verkstaden i kväll!', ss.n) });
  out.push({ id: IDS.tomorrow, prio: 2, t: at(1, usualHour()), body: rot('tomorrow', save.day) });
  const rd = stageReady(save);
  if (rd && rd.cashOk && rd.starsOk) out.push({ id: IDS.upgrade, prio: 3, t: now + 20 * H, body: t('Du har råd att bygga {0}!', t(rd.stage.name).toLowerCase()) });
  if (galleryOpen(save) && save.gallery.some(Boolean)) out.push({ id: IDS.gallery, prio: 3, t: save.galleryT + GALLERY_CAP_H * H, body: t('Galleriet är fullt av besökare. Samla mynten!') });
  out.push({ id: IDS.back3, prio: 4, t: at(3, 17), body: rot('back3') });
  for (const n of out) { n.t = allowed(n.t); n.title = 'Kilnhollow'; }   // även ugnen väntar till morgonen om den blir klar på natten
  const perDay = new Map(), keep = [];
  for (const n of out.sort((a, b) => a.prio - b.prio)) { const d = new Date(n.t).toDateString(), c = perDay.get(d) || 0; if (c < 2 || n.exact) { perDay.set(d, c + 1); keep.push(n); } }
  return keep.filter((n) => n.t > now && n.t < now + 14 * DAY).sort((a, b) => a.t - b.t);
}

async function granted() { const ln = LN(); if (!ln) return false; try { return (await ln.checkPermissions())?.display === 'granted'; } catch { return false; } }
async function schedule(save) {
  const ln = LN(); if (!ln || N.on === false || !(await granted())) return;
  try {
    await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }).catch(() => {});
    const list = plan(save);
    if (list.length) await ln.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, extra: { open: 'spel' }, schedule: { at: new Date(n.t), allowWhileIdle: true } })) });
  } catch (e) { console.warn('notiser:', e?.message || e); }
}
async function clearLocal() { const ln = LN(); if (!ln) return; try { await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }); } catch { /* ok */ } }

// pushkoden till servern (token, språk, tidszon). Anropas vid start och varje gång appen kommer fram,
// så att servern vet när spelet senast öppnades.
function tellServer() {
  if (!N.token) return;
  try {
    fetch(SERVER + '/token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: N.token, lang: LANG, tz: new Date().getTimezoneOffset(), on: N.on !== false }) }).catch(() => {});
  } catch { /* inget nät */ }
}
async function registerPush() {
  const pn = PN(); if (!pn) return;
  try {
    const p = await pn.checkPermissions();
    if (p?.receive === 'prompt') await pn.requestPermissions();
    if ((await pn.checkPermissions())?.receive === 'granted') await pn.register();
  } catch { /* ok */ }
}

// efter första dagen med vinst: iOS-rutan en gång (lokala notiser), sedan push
export async function askOnce() {
  const ln = LN(); if (!ln || N.asked) return;
  N.asked = true; persistN();
  try {
    if ((await ln.checkPermissions())?.display === 'prompt') {
      const r = await ln.requestPermissions();
      st8(r?.display === 'granted' ? 'notis_ja' : 'notis_nej');   // svaret på iOS-rutan (statistiken)
    }
  } catch { /* ok */ }
  registerPush();
}

// vid start: lyssna på tryck, pushkoden till servern, schemalägg när appen göms
export function startNotify(G) {
  // efter första levererade krukan: först spelets egen ruta (varför), sedan Apples ruta (askOnce) om spelaren säger ja
  G.askNotis = () => { if (!N.asked && LN()) G.menus.show('notis'); };
  const ln = LN(), pn = PN();
  if (ln) ln.addListener?.('localNotificationActionPerformed', () => st8('notis_oppnad'));
  if (pn) {
    pn.addListener?.('registration', (tok) => { if (tok?.value) { N.token = tok.value; persistN(); tellServer(); } });
    pn.addListener?.('pushNotificationActionPerformed', () => st8('notis_oppnad'));
    if (N.asked) registerPush();
  }
  if (!ln && !pn) return;
  document.addEventListener('visibilitychange', () => { if (document.hidden) schedule(G.save); else { clearLocal(); tellServer(); } });
  clearLocal();
  tellServer();
}
// «Inte nu» i spelets ruta: frågan ställs inte igen (kan slås på i inställningarna)
export function declineAsk() { N.asked = true; persistN(); st8('notis_nej'); }
export const notisOn = () => N.asked && N.on !== false;
// inställningarna: notiser på/av (av = inga lokala och servern skickar inget)
export function setNotis(on) {
  N.on = !!on; persistN();
  if (on && !N.asked) askOnce(); else if (on) registerPush();
  if (!on) clearLocal();
  tellServer();
}
export const _notis = { N, plan, streak, askOnce };
