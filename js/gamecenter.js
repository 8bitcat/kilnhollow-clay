// Game Center i iPhone-appen (1.1): topplistor, prestationer och Game Center-rutan (kopierad från Cafe Tycoon 1.2,
// 6142395, som kom från Burger Tycoon 1.1 och Frostline Angler 1.1).
// Den nativa delen är den lokala pluginen app/plugins/kiln-gamecenter (window.Capacitor.Plugins.GameCenter).
// Topplistorna och prestationerna skapas i App Store Connect med app/tools/asc-gamecenter.mjs ur app/gamecenter.json –
// samma id:n som i GC nedan.
//
//   gcLogin()               vid start, utan await: tyst inloggning. Apple visar själv sin banner; spelet väntar aldrig.
//   gcSync(save, run)       räknar fram alla prestationer och topplistor ur sparfilen och skickar det som ökat
//                           (main.js anropar den vid varje G.persist, högst en gång per sekund). run = sviten (gavor.js gv.streak)
//   gcScore(board, value)   board = nyckel i GC.lb ('krukor') eller hela id:t ('kiln.krukor')
//   gcAchieve(id, pct=100)  id = nyckel i GC.ach eller hela id:t; procent 0–100 (delvis klar går bra)
//   gcShow(kind)            'dashboard' | 'leaderboards' | 'achievements' | en topplista (nyckel eller id)
//   gcState()               { available, authenticated, name } just nu (synkront)
// Alla är no-ops på webben, när Game Center är avstängt, utloggat eller utan nät. De kastar aldrig, och varje anrop
// har en tidsgräns. Resultat och prestationer som kommer före inloggningen ligger i en liten kö och skickas efteråt.

export const GC = {
  // topplistor (vendorIdentifier i App Store Connect = id:t här)
  lb: {
    krukor: 'kiln.krukor',         // krukor lämnade till byborna totalt
    stjarnor: 'kiln.stjarnor',     // stjärnor totalt
  },
  // prestationer: lägg till  nyckel: 'kiln.<nyckel>'  här, i gcMal OCH i app/gamecenter.json (achievements)
  ach: Object.fromEntries(['forsta_krukan', 'krukor_25', 'krukor_100', 'krukor_500', 'gasugnen', 'drejskivor',
    'fonsterhyllan', 'galleriet', 'perfekt', 'krukbok_10', 'krukbok_27', 'krukbok_54', 'alla_glasyrer',
    'branningar_100', 'svit_7', 'vintermarknaden'].map((k) => [k, 'kiln.' + k])),
};
// hur långt spelaren kommit mot varje prestation (0–100), ur sparfilen. run = sviten (gavor.js gv.streak).
// Fält som saknas (äldre sparfiler) räknas som 0 – inget här får kasta. Steget räknas på s.stage (det man byggt),
// inte på köpet Mästarens nyckelknippa, så att prestationerna går att köpa sig förbi men inte få av ett köp.
export function gcMal(s, run = 0) {
  const p = (v, max) => Math.max(0, Math.min(100, Math.floor((100 * (Number(v) || 0)) / max)));
  const stage = Number(s?.stage) || 1;
  const book = s?.book && typeof s.book === 'object' ? Object.values(s.book).map(Number) : [];
  const glazes = s?.glazes && typeof s.glazes === 'object' ? Object.values(s.glazes).filter(Boolean).length : 0;
  return {
    forsta_krukan: p(s?.delivered, 1), krukor_25: p(s?.delivered, 25), krukor_100: p(s?.delivered, 100), krukor_500: p(s?.delivered, 500),
    gasugnen: p(stage - 1, 1), drejskivor: p(stage - 2, 1), fonsterhyllan: p(stage - 3, 1), galleriet: p(stage - 4, 1),
    perfekt: p(book.some((q) => q >= 0.9) ? 1 : 0, 1),
    krukbok_10: p(book.length, 10), krukbok_27: p(book.length, 27), krukbok_54: p(book.length, 54),
    alla_glasyrer: p(glazes, 9),
    branningar_100: p(s?.fires, 100),
    svit_7: p(Math.max(Number(run) || 0, Number(s?.bestRun) || 0), 7),
    vintermarknaden: p((s?.ev?.final && String(s.ev.id).startsWith('vinter')) || s?.evFinal ? 1 : 0, 1),   // s1: bara vintermarknaden
  };
}
// topplistor där senaste värdet gäller i kön (veckans summa nollas vid veckoskiftet), övriga: högsta värdet
const SENASTE = new Set();

const TID = { login: 8000, skicka: 6000, visa: 4000 };
const KEY = 'kilnclay.gc';
const plug = () => {
  try {
    if (window.__gcTest) return window.__gcTest;   // låtsaspluginen i proven
    const C = window.Capacitor;
    return C?.isNativePlatform?.() ? C.Plugins?.GameCenter || null : null;
  } catch { return null; }
};
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ok */ } };
// ett löfte med tidsgräns som aldrig avvisas
const med = (fn, ms, reserv) => new Promise((res) => {
  let klar = false;
  const t = setTimeout(() => { if (!klar) { klar = true; res(reserv); } }, ms);
  try {
    Promise.resolve(fn()).then((v) => { if (!klar) { klar = true; clearTimeout(t); res(v); } },
      () => { if (!klar) { klar = true; clearTimeout(t); res(reserv); } });
  } catch { klar = true; clearTimeout(t); res(reserv); }
});
const lbId = (b) => (typeof b === 'string' ? GC.lb[b] || b : '');
const achId = (a) => (typeof a === 'string' ? GC.ach[a] || a : '');

let inne = false, namn = '', loginLofte = null, lyssnar = false;
const ko = { lb: new Map(), ach: new Map() };   // id → värde/procent som väntar på inloggning

function lage(s) {
  inne = !!s?.authenticated;
  namn = inne ? String(s.displayName || '') : '';
  if (inne) toma().catch(() => {});
}

export function gcState() { return { available: !!plug(), authenticated: inne, name: namn }; }

export function gcLogin() {
  const P = plug();
  if (!P?.login) return Promise.resolve({ available: false, authenticated: false });
  if (!lyssnar && P.addListener) {
    lyssnar = true;
    try { Promise.resolve(P.addListener('authChanged', (s) => lage(s))).catch(() => {}); } catch { /* ok */ }
  }
  if (!loginLofte) {
    loginLofte = med(() => P.login(), TID.login, null).then((s) => {
      if (!s) { loginLofte = null; return { available: true, authenticated: false, error: 'timeout' }; }  // försök igen nästa gång
      lage(s);
      return s;
    });
  }
  return loginLofte;
}

// kön: skicka allt som väntar när spelaren är inloggad
let tommer = false;
async function toma() {
  const P = plug();
  if (tommer || !P || !inne) return;
  tommer = true;
  try {
    for (const [id, v] of [...ko.lb]) {
      ko.lb.delete(id);
      const r = await med(() => P.submitScore({ leaderboardId: id, value: v }), TID.skicka, null);
      if (!r?.ok) { lagg(ko.lb, id, v, SENASTE.has(id)); break; }   // nät borta: försök vid nästa tillfälle
    }
    for (const [id, p] of [...ko.ach]) {
      ko.ach.delete(id);
      if (!(await skickaAch(P, id, p))) { lagg(ko.ach, id, p, false); break; }
    }
  } finally { tommer = false; }
}
function lagg(m, id, v, senaste) {
  if (m.size >= 40 && !m.has(id)) return;   // liten kö, aldrig obegränsad
  m.set(id, senaste || !m.has(id) ? v : Math.max(m.get(id), v));
}

export async function gcScore(board, value) {
  try {
    const P = plug(), id = lbId(board), v = Math.round(Number(value));
    if (!P?.submitScore || !id || !Number.isFinite(v) || v < 0) return false;
    if (!inne) { lagg(ko.lb, id, v, SENASTE.has(id)); return false; }
    const r = await med(() => P.submitScore({ leaderboardId: id, value: v }), TID.skicka, null);
    if (r?.ok) return true;
    lagg(ko.lb, id, v, SENASTE.has(id));
    return false;
  } catch { return false; }
}

// prestationer som redan är skickade (per Game Center-spelare), så att 100 % inte skickas om och om igen
async function skickaAch(P, id, p) {
  const s = read(), nyckel = (namn || '?').toLowerCase();
  const sant = s.ach?.[nyckel]?.[id] || 0;
  if (p <= sant) return true;
  const r = await med(() => P.reportAchievement({ achievementId: id, percent: p }), TID.skicka, null);
  if (!r?.ok) return false;
  const n = read();
  n.ach ||= {}; n.ach[nyckel] ||= {}; n.ach[nyckel][id] = Math.max(p, n.ach[nyckel][id] || 0);
  write(n);
  return true;
}

export async function gcAchieve(ach, percent = 100) {
  try {
    const P = plug(), id = achId(ach), p = Math.max(0, Math.min(100, Number(percent)));
    if (!P?.reportAchievement || !id || !Number.isFinite(p)) return false;
    if (!inne) { lagg(ko.ach, id, p, false); return false; }
    if (await skickaAch(P, id, p)) return true;
    lagg(ko.ach, id, p, false);
    return false;
  } catch { return false; }
}

export async function gcShow(kind = 'dashboard') {
  try {
    const P = plug();
    if (!P?.show) return false;
    if (!inne) await med(() => gcLogin(), 2500, null);   // visar Apples inloggningsruta om spelaren inte är inloggad
    const arg = ['dashboard', 'leaderboards', 'achievements'].includes(kind) ? { kind } : { kind: 'leaderboards', leaderboardId: lbId(kind) };
    const r = await med(() => P.show(arg), TID.visa, null);
    return !!r?.shown;
  } catch { return false; }
}

// ---------- synk ur sparfilen ----------
let senastSync = 0, synkTimer = null;
// kastar aldrig: anropas också från en timer (utan main.js try/catch runt sig)
export function gcSync(s, run = 0) {
  try { synka(s, run); } catch { /* Game Center får aldrig stoppa spelet */ }
}
function synka(s, run) {
  if (!s || typeof s !== 'object' || !plug()) return;
  const nu = Date.now();
  if (nu - senastSync < 1000) { clearTimeout(synkTimer); synkTimer = setTimeout(() => gcSync(s, run), 1100); return; }
  senastSync = nu;
  // bästa svit sparas i sparfilen (gavor.js nollar sviten efter en missad dag)
  run = Number(run) || 0;
  if (run > (s.bestRun || 0)) s.bestRun = run;
  if (s.ev?.final && String(s.ev.id).startsWith('vinter')) s.evFinal = true;   // vintermarknadens slutbelöning finns kvar när nästa händelse nollar s.ev
  // utloggad: allt läggs i kön (som skickas vid inloggningen) men räknas inte som skickat
  const forra = inne ? read().sync || {} : {};
  const mal = gcMal(s, run);
  for (const [k, v] of Object.entries(mal)) if (v > (forra[k] || 0)) { gcAchieve(k, v); forra[k] = v; }
  const krukor = Number(s.delivered) || 0, stj = Number(s.stars) || 0;
  if (krukor > (forra.lb_krukor || 0)) { gcScore('krukor', krukor); forra.lb_krukor = krukor; }
  if (stj > (forra.lb_stj || 0)) { gcScore('stjarnor', stj); forra.lb_stj = stj; }
  if (inne) { const n = read(); n.sync = forra; write(n); }
}
