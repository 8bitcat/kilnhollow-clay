// Sparfilen och spelets regler: lera, mynt, stjärnor, beställningstavlan, ugnen (bränner i riktig tid, även när
// appen är stängd), torkhyllan, hyllan, lärlingen Pip, galleriet och krukboken.
// Sparas i localStorage under 'kilnclay.save' med versionsfält (v), så att äldre sparfiler kan uppgraderas.
import { evTyp } from './handelse.js';
import { FORMS, FORM, GLAZES, GLAZE, STAGES, START, VILLAGERS, REASONS, FIRST_FIRE, PIP_EVERY, PIP_SPEED, PIP_SPEED_COST, PIP_FORM_COST, GALLERY_SPOTS, GALLERY_RATE, GALLERY_CAP_H, DRY_RACK, CLAY_PACK, CLAY_PRICE, CLAY_CREDIT, starsFor, SELL_FACTOR, SPECIAL_STARS, BOOK_MILESTONE, BOOK_BONUS, LAB_COST, TEHUS_RATE, TEHUS_PER, TEHUS_MAX_WARE, TEHUS_CAP_H, TEA_FORMS } from './data.js';
import { owns } from './kop.js';
import { COLS, cellsValid, potStats, targetProf, PATTERN_IDS } from './pottery.js';

export const SAVE_KEY = 'kilnclay.save';
export const SAVE_V = 1;

export function seedRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let uid = 1;
export const newId = () => 'k' + Date.now().toString(36) + (uid++);
export const dayKey = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function newGame(now = Date.now()) {
  const s = {
    v: SAVE_V,
    day: 1,
    coins: START.coins,
    clay: START.clay,
    stars: 0,                       // alla stjärnor man fått (räknas, spenderas inte)
    stage: 1,
    glazes: { vit: true, bla: true, ockra: true },
    orders: [],
    specialDay: '',                 // kalenderdagen då dagens specialbeställning senast lades ut
    kiln: [],                       // [{ pot, start, end }] – ugnens platser
    rack: [],                       // glaserade krukor som väntar på ugnen
    shelf: [],                      // färdigbrända krukor
    gallery: Array(GALLERY_SPOTS).fill(null),
    galleryT: now,
    teaT: now, teaWare: 0,           // s8: Tehuset (senaste insamlingen, antal lämnade tesaker)
    pipT: now,
    pipLv: 0, pipForms: ['skal'],
    hearts: {},                     // s3: bybornas vänskap, hjärtan per bybo
    wishes: [],                     // s3: bybor med tio hjärtan vars önskekruka inte har kommit upp på tavlan än
    book: {},                       // 'form|glasyr' → bästa kvalitet
    bookPaid: 0,
    waits: 0,                       // gånger man velat bränna men ugnen var full (rakuerbjudandet)
    fires: 0,                       // antal bränningar
    delivered: 0,
    earned: 0,
    dayEarn: 0, dayStars: 0,        // dagens summa (visas när tavlan är tom)
    tut: 0,                         // Clemmies handledning (steg)
    seed: (Math.random() * 0x7fffffff) | 0,
    created: now,
  };
  s.orders = firstOrders(s);
  return s;
}

export function migrate(s) {
  if (!s || typeof s !== 'object') return null;
  if (!s.v) s.v = 1;
  const base = newGame();
  for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
  if (!Array.isArray(s.gallery) || s.gallery.length !== GALLERY_SPOTS) s.gallery = Array.from({ length: GALLERY_SPOTS }, (_, i) => s.gallery?.[i] || null);
  s.v = SAVE_V;
  return s;
}
export function load() {
  try { const raw = localStorage.getItem(SAVE_KEY); return raw ? migrate(JSON.parse(raw)) : null; } catch { return null; }
}
export function save(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch { /* inget att göra */ } }

// ---------- steget och det som är upplåst ----------
export const ALL = () => owns('keys');
export const stageOf = (s) => STAGES[Math.min(STAGES.length, ALL() ? STAGES.length : s.stage) - 1];
export const stageN = (s) => stageOf(s).n;
export const nextStage = (s) => (ALL() ? null : STAGES[s.stage] || null);
export const kilnSlots = (s) => stageOf(s).slots + (owns('starter') || ALL() ? 1 : 0);
export const shelfCap = (s) => stageOf(s).shelf;
export const fireSecs = (s) => {
  if (s.fires === 0) return FIRST_FIRE;
  return Math.round(stageOf(s).fire / (owns('raku') || ALL() ? 2 : 1));
};
export const formOpen = (s, id) => ALL() || FORM[id].stage <= stageN(s);
export const formsOpen = (s) => FORMS.filter((f) => formOpen(s, f.id));
export const hasGlaze = (s, id) => (ALL() && !GLAZE[id]?.ev) || !!s.glazes[id] || (id === 'seladon' && owns('starter')) || (id === 'raku' && owns('raku'));
export const glazesOwned = (s) => GLAZES.filter((g) => hasGlaze(s, g.id));
export const coinMult = () => (ALL() ? 2 : 1);

export function stageReady(s) {
  const nx = nextStage(s);
  if (!nx) return null;
  return { stage: nx, cashOk: s.coins >= nx.cost, starsOk: s.stars >= nx.stars };
}
export function upgradeStage(s) {
  const r = stageReady(s);
  if (!r || !r.cashOk || !r.starsOk) return false;
  s.coins -= r.stage.cost;
  s.stage = r.stage.n;
  s.pipT = Date.now(); s.galleryT = Date.now();
  if (s.stage === 6) s.teaT = Date.now();   // s8: Tehuset börjar räkna när det är byggt
  while (s.kiln.length < kilnSlots(s)) s.kiln.push(null);
  topUpOrders(s);
  return true;
}
export function buyGlaze(s, id) {
  const g = GLAZE[id];
  if (!g || g.ev || g.lab || hasGlaze(s, id) || g.stage > stageN(s) || s.coins < g.cost) return false;
  s.coins -= g.cost; s.glazes[id] = true;
  return true;
}
// s6: glasyrlabbet. Två glasyrer man äger blandas; stämmer de med ett recept blir det en ny glasyr för LAB_COST mynt.
// → { ok, id, had, cost, why } (why: 'agd' = saknar glasyren, 'inget' = inget recept, 'mynt' = för få mynt)
export const labGlazes = () => GLAZES.filter((g) => g.lab);
export const labRecipe = (a, b) => labGlazes().find((g) => (g.lab[0] === a && g.lab[1] === b) || (g.lab[0] === b && g.lab[1] === a)) || null;
export function labMix(s, a, b) {
  if (!a || !b || a === b || !hasGlaze(s, a) || !hasGlaze(s, b)) return { ok: false, why: 'agd' };
  const g = labRecipe(a, b);
  if (!g) return { ok: false, why: 'inget' };
  if (hasGlaze(s, g.id)) return { ok: true, id: g.id, had: true, cost: 0 };
  if (s.coins < LAB_COST) return { ok: false, id: g.id, why: 'mynt' };
  s.coins -= LAB_COST; s.glazes[g.id] = true;
  return { ok: true, id: g.id, had: false, cost: LAB_COST };
}

// ---------- lera ----------
export function buyClay(s) {
  if (s.coins < CLAY_PRICE) return false;
  s.coins -= CLAY_PRICE; s.clay += CLAY_PACK;
  return true;
}
// helt pank: ingen lera, inga mynt och inget att sälja → lerhandlaren ger lite på krita
export function needsCredit(s) {
  const cheapest = Math.min(...formsOpen(s).map((f) => f.clay));
  return s.clay < cheapest && s.coins < CLAY_PRICE && !s.shelf.length && !s.rack.length && !s.kiln.some(Boolean);
}
export function takeCredit(s) { if (!needsCredit(s)) return false; s.clay += CLAY_CREDIT; return true; }

// ---------- beställningarna ----------
function pick(arr, r) { return arr[Math.floor(r() * arr.length) % arr.length]; }
function firstOrders(s) {
  // Clemmies första: en blå skål till Hilda (den lättaste formen), sedan en ockragul blomkruka
  return [
    { id: newId(), who: 'hilda', form: 'skal', glaze: 'bla', accent: null, special: false, reason: REASONS.skal[0] },
    { id: newId(), who: 'nypon', form: 'kruka', glaze: 'ockra', accent: null, special: false, reason: REASONS.kruka[0] },
  ];
}
// s3 (rapporten 18 dec): bybornas vänskap. Varje leverans ger bybon ett hjärta. Fem hjärtan ger ett brev med en gåva,
// tio en önskekruka: en egen beställning på tavlan (den finaste formen man kan göra) som betalar tre gånger och ger
// tre stjärnor extra.
export const PATTERN_CHANCE = 0.25, PATTERN_MULT = 1.5;   // s2: mönsterbeställningar
export const HEART_LETTER = 5, HEART_WISH = 10, LETTER_GIFT = { coins: 60, clay: 8 }, WISH_MULT = 3, WISH_STARS = 3;
function wishOrder(s, who, r) {
  const v = VILLAGERS.find((x) => x.id === who);
  const forms = formsOpen(s).filter((f) => (v?.mayor ? true : f.id !== 'urna')).sort((a, b) => b.base - a.base);
  const form = forms[0] || FORM.skal, gl = glazesOwned(s);
  return { id: newId(), who, form: form.id, glaze: pick(gl, r).id, accent: null, special: false, wish: true, reason: pick(REASONS[form.id], r) };
}
export function makeOrder(s, r, special = false) {
  // s3: en önskekruka som väntar kommer först, när bybon får vara på torget (gästerna bara under sin marknad)
  if (!special && s.wishes?.length) {
    const evt = evTyp();
    const k = s.wishes.findIndex((w) => { const v = VILLAGERS.find((x) => x.id === w); return v && (!v.ev || v.ev === evt) && !s.orders.some((o) => o.who === w); });
    if (k >= 0) return wishOrder(s, s.wishes.splice(k, 1)[0], r);
  }
  const st = stageN(s);
  let forms = formsOpen(s);
  // urnorna kommer bara från borgmästaren
  const mayor = forms.some((f) => f.id === 'urna') && r() < 0.28;
  if (!mayor) forms = forms.filter((f) => f.id !== 'urna');
  const form = mayor ? FORM.urna : pick(forms, r);
  const gl = glazesOwned(s);
  const glaze = pick(gl, r).id;
  let accent = null;
  if (st >= 2 && gl.length > 2 && r() < 0.35) { const others = gl.filter((g) => g.id !== glaze); accent = pick(others, r).id; }
  // s2: från steg 3 vill var fjärde bybo (utan rand) ha ett mönster – betalar en och en halv gång
  let pattern = null;
  if (!special && !accent && st >= 3 && r() < PATTERN_CHANCE) pattern = pick(PATTERN_IDS, r);
  // s1: under en händelse kommer dess gäster ofta (varannan beställning), annars bara byns egna
  const evt = evTyp(), ok = (v) => !v.mayor && (!v.ev || v.ev === evt);
  let people = VILLAGERS.filter((v) => ok(v) && !s.orders.some((o) => o.who === v.id));
  const guests = people.filter((v) => v.ev);
  if (guests.length && r() < 0.5) people = guests;
  const who = mayor ? 'mayor' : pick(people.length ? people : VILLAGERS.filter(ok), r).id;
  return { id: newId(), who, form: form.id, glaze, accent, special, ...(pattern ? { pattern } : {}), reason: pick(REASONS[form.id], r) };
}
// fyller tavlan upp till stegets antal; första beställningen varje kalenderdag är dagens specialbeställning
export function topUpOrders(s, now = Date.now()) {
  const want = stageOf(s).orders;
  const r = seedRng(s.seed + s.day * 7919 + s.orders.length * 31 + (s.delivered || 0));
  let added = 0;
  while (s.orders.length < want) {
    const special = s.tut >= 99 && s.specialDay !== dayKey(now) && !s.orders.some((o) => o.special);
    if (special) s.specialDay = dayKey(now);
    s.orders.push(makeOrder(s, r, special));
    // s5 (rapporten 18 dec): ibland är en beställning brådskande – dubbla mynt om krukan lämnas inom 10 minuter
    const nyss = s.orders[s.orders.length - 1];
    if (!special && !nyss.wish && s.tut >= 99 && s.day >= 3 && !s.orders.some((o) => o.rush) && r() < RUSH_CHANCE) nyss.rush = now + RUSH_MS;
    added++;
  }
  return added;
}

export const RUSH_MS = 10 * 60000, RUSH_CHANCE = 0.22;
export const rushLeft = (o, now = Date.now()) => (o?.rush ? Math.max(0, o.rush - now) : 0);
export const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

// ---------- ugnen ----------
// tar bort brända krukor ur ugnen till hyllan (så långt hyllan räcker), Pips skålar och galleriets mynt.
// Körs varje bildruta och när appen kommer tillbaka. → { fired: antal nya på hyllan, pip: antal skålar }
export function tick(s, now = Date.now()) {
  let fired = 0, pip = 0;
  for (const o of s.orders) if (o.rush && now >= o.rush) delete o.rush;   // s5: för sent – vanligt pris igen
  while (s.kiln.length < kilnSlots(s)) s.kiln.push(null);
  for (let i = 0; i < s.kiln.length; i++) {
    const k = s.kiln[i];
    if (k && now >= k.end && s.shelf.length < shelfCap(s)) {
      k.pot.fired = true; k.pot.firedAt = k.end;
      s.shelf.push(k.pot); s.kiln[i] = null; fired++;
      addToBook(s, k.pot);
    }
  }
  // lärlingen Pip (från steg 3): en kruka var pipEvery(s):e sekund, bara så länge hyllan har plats
  if (stageN(s) >= 3) {
    const every = pipEvery(s);
    const n = Math.floor((now - s.pipT) / 1000 / every);
    if (n > 0) {
      const room = shelfCap(s) - s.shelf.length;
      const make = Math.max(0, Math.min(n, room));
      const r = seedRng(s.seed + Math.floor(s.pipT / 1000));
      for (let i = 0; i < make; i++) { s.shelf.push(pipBowl(s, r, s.pipT + (i + 1) * every * 1000)); pip++; }
      s.pipT = make < n ? now : s.pipT + n * every * 1000;
    }
  } else s.pipT = now;
  return { fired, pip };
}
// s7: Pip drejar en av formerna Pip kan. Varannan gång väljer Pip en beställning på tavlan som Pip klarar (utan
// andra färg), annars en slumpad form och vanlig glasyr. Kvaliteten stiger lite med varje fartsteg.
function pipBowl(s, r, at) {
  const gl = glazesOwned(s).filter((g) => !g.rare), known = pipKnows(s);
  const want = s.orders.filter((o) => !o.accent && !o.pattern && known.includes(o.form) && hasGlaze(s, o.glaze) && !s.shelf.some((p) => potFits(p, o)));
  let fid, g;
  if (want.length && r() < 0.5) { const o = pick(want, r); fid = o.form; g = o.glaze; }
  else { fid = pick(known, r); g = pick(gl, r).id; }
  const f = FORM[fid];
  const prof = targetRadii(f).map((x) => Math.round(x * 100) / 100);
  const valid = cellsValid(prof, f.rows);
  const glaze = valid.map((v) => (v ? GLAZES.findIndex((q) => q.id === g).toString(36) : '.')).join('');
  return { id: newId(), form: fid, prof, glaze, main: g, accent: null, q: 0.62 + 0.04 * (s.pipLv || 0), fired: true, firedAt: at, pip: true };
}
export const pipEvery = (s) => Math.round(PIP_EVERY * PIP_SPEED[Math.min(PIP_SPEED.length - 1, s.pipLv || 0)]);
export const pipKnows = (s) => (s.pipForms || ['skal']).filter((id) => FORM[id] && formOpen(s, id));
export const pipSpeedCost = (s) => PIP_SPEED_COST[s.pipLv || 0] ?? null;
// former Pip kan lära sig nu (öppna i verkstaden, inte redan kända) → [{ id, cost }]
export const pipLearnable = (s) => Object.entries(PIP_FORM_COST).filter(([id]) => formOpen(s, id) && !(s.pipForms || []).includes(id)).map(([id, cost]) => ({ id, cost }));
export function pipFaster(s) {
  const c = pipSpeedCost(s);
  if (c == null || s.coins < c) return false;
  tick(s); s.coins -= c; s.pipLv = (s.pipLv || 0) + 1;
  return true;
}
export function pipLearn(s, id) {
  const c = PIP_FORM_COST[id];
  if (!c || s.coins < c || !formOpen(s, id) || (s.pipForms || []).includes(id)) return false;
  s.coins -= c; s.pipForms = [...(s.pipForms || ['skal']), id];
  return true;
}
export const kilnFree = (s) => s.kiln.findIndex((k) => !k);
export function loadKiln(s, pot, fireMult, now = Date.now()) {
  const i = kilnFree(s);
  if (i < 0) return false;
  pot.fireMult = fireMult;
  pot.q = Math.max(0, Math.min(1, ((pot.qThrow + pot.qGlaze) / 2) * fireMult));
  const secs = fireSecs(s);
  s.kiln[i] = { pot, start: now, end: now + secs * 1000 };
  s.fires += 1;
  return true;
}
export const kilnBusy = (s) => s.kiln.filter(Boolean).length;
// när är nästa kruka klar (ms), eller null
export function nextReady(s) {
  const ends = s.kiln.filter(Boolean).map((k) => k.end);
  return ends.length ? Math.min(...ends) : null;
}
export const lastReady = (s) => { const ends = s.kiln.filter(Boolean).map((k) => k.end); return ends.length ? Math.max(...ends) : null; };

// ---------- krukboken ----------
export const bookKey = (form, glaze) => `${form}|${glaze}`;
export const bookCount = (s) => Object.keys(s.book).length;
// s8: Tehusets former syns i krukboken först när Tehuset är byggt
export const bookForms = (s) => FORMS.filter((f) => !f.late || (s && stageN(s) >= f.stage));
// s6: labbets glasyrer blir egna kolumner i krukboken först när de är upptäckta
export const bookGlazes = (s) => GLAZES.filter((g) => !g.lab || (s && hasGlaze(s, g.id)));
export const bookTotal = (s) => bookForms(s).length * bookGlazes(s).length;
function addToBook(s, pot) {
  if (!pot.main) return false;
  const k = bookKey(pot.form, pot.main), had = k in s.book;
  s.book[k] = Math.max(s.book[k] || 0, pot.q || 0);
  if (!had) s.newPage = k;
  return !had;
}
// bonus var BOOK_MILESTONE:e nya sida → antal mynt (0 = ingen ny bonus)
export function bookBonus(s) {
  const due = Math.floor(bookCount(s) / BOOK_MILESTONE);
  if (due <= s.bookPaid) return 0;
  const n = (due - s.bookPaid) * BOOK_BONUS;
  s.bookPaid = due; s.coins += n;
  return n;
}

// ---------- torget ----------
export const potFits = (pot, o) => pot.form === o.form && pot.main === o.glaze && (!o.accent || pot.accent === o.accent) && (!o.pattern || pot.pattern === o.pattern);
// bästa krukan på hyllan för en beställning (högst kvalitet), eller -1
export function bestFor(s, o) {
  let best = -1;
  s.shelf.forEach((p, i) => { if (potFits(p, o) && (best < 0 || p.q > s.shelf[best].q)) best = i; });
  return best;
}
export function priceOf(pot, special = false) {
  const f = FORM[pot.form];
  let coins = Math.round(f.base * (0.6 + 0.8 * (pot.q || 0)));
  const tip = pot.q >= 0.9 ? Math.round(f.base * 0.25) : 0;
  return { coins: (coins + tip) * coinMult(), tip: tip * coinMult(), stars: starsFor(pot.q || 0) * (special ? SPECIAL_STARS : 1) };
}
// lämnar krukan till beställaren → { coins, tip, stars, unlocked } eller null
export function deliver(s, orderIx, shelfIx) {
  const o = s.orders[orderIx], pot = s.shelf[shelfIx];
  if (!o || !pot || !potFits(pot, o)) return null;
  const pr = priceOf(pot, o.special);
  pr.rush = rushLeft(o) > 0;
  if (pr.rush) { pr.coins *= 2; pr.tip *= 2; }
  if (o.pattern) { pr.coins = Math.round(pr.coins * PATTERN_MULT); pr.pattern = true; }   // s2
  if (o.wish) { pr.coins *= WISH_MULT; pr.tip *= WISH_MULT; pr.stars += WISH_STARS; pr.wish = true; }   // s3
  // s3: vänskapen – ett hjärta per leverans, brevet vid fem och önskekrukan vid tio
  if (!s.hearts) s.hearts = {};
  if (!s.wishes) s.wishes = [];
  const heart = (s.hearts[o.who] || 0) + 1;
  s.hearts[o.who] = heart;
  pr.heart = heart;
  if (heart === HEART_LETTER) { s.coins += LETTER_GIFT.coins; s.clay += LETTER_GIFT.clay; s.earned += LETTER_GIFT.coins; pr.letter = true; }
  if (heart === HEART_WISH && !s.wishes.includes(o.who)) { s.wishes.push(o.who); pr.wishNew = true; }
  s.coins += pr.coins; s.stars += pr.stars; s.earned += pr.coins;
  s.dayEarn += pr.coins; s.dayStars += pr.stars;
  s.delivered += 1;
  if (TEA_FORMS.includes(o.form)) s.teaWare = (s.teaWare || 0) + 1;   // s8
  s.shelf.splice(shelfIx, 1);
  s.orders.splice(orderIx, 1);
  let unlocked = null;
  if (o.special) {
    // dagens specialbeställning: en sällsynt (eller nästa låsta) glasyr på köpet
    const g = GLAZES.filter((q) => !q.ev && !q.lab && !hasGlaze(s, q.id) && q.stage <= stageN(s) + 1).sort((a, b) => a.cost - b.cost)[0];
    if (g) { s.glazes[g.id] = true; unlocked = g.id; } else { s.coins += 100; pr.coins += 100; }
  }
  return { ...pr, unlocked, who: o.who, special: o.special, form: o.form };
}
// krukor som ingen har beställt säljs för halva priset
export function sellRest(s) {
  let coins = 0, n = 0;
  s.shelf = s.shelf.filter((p) => {
    if (s.orders.some((o) => potFits(p, o))) return true;
    coins += Math.max(2, Math.round(priceOf(p).coins * SELL_FACTOR)); n++;
    return false;
  });
  s.coins += coins; s.earned += coins; s.dayEarn += coins;
  return { coins, n };
}
// tavlan tom → dagen är klar
export function endDay(s) {
  const row = { day: s.day, coins: s.dayEarn, stars: s.dayStars };
  s.day += 1; s.dayEarn = 0; s.dayStars = 0;
  topUpOrders(s);
  return row;
}

// ---------- galleriet ----------
export const galleryOpen = (s) => stageN(s) >= 5;
export function galleryPending(s, now = Date.now()) {
  if (!galleryOpen(s)) return 0;
  const q = s.gallery.reduce((a, p) => a + (p ? p.q : 0), 0);
  const mins = Math.min(GALLERY_CAP_H * 60, Math.max(0, (now - s.galleryT) / 60000));
  return Math.floor(q * GALLERY_RATE * mins * coinMult());
}
// s8: Tehuset – byborna dricker te på torget och betalar per timme, mer ju fler tesaker man har lämnat
export const tehusOpen = (s) => stageN(s) >= 6;
export const tehusRate = (s) => (TEHUS_RATE + TEHUS_PER * Math.min(TEHUS_MAX_WARE, s.teaWare || 0)) * coinMult();
export function tehusPending(s, now = Date.now()) {
  if (!tehusOpen(s)) return 0;
  const h = Math.min(TEHUS_CAP_H, Math.max(0, (now - (s.teaT || now)) / 3600000));
  return Math.floor(tehusRate(s) * h);
}
export function collectTehus(s, now = Date.now()) {
  const n = tehusPending(s, now);
  s.coins += n; s.earned += n; s.teaT = now;
  return n;
}
export const galleryFull = (s, now = Date.now()) => galleryOpen(s) && now - s.galleryT >= GALLERY_CAP_H * 3600000 && s.gallery.some(Boolean);
export function collectGallery(s, now = Date.now()) {
  const n = galleryPending(s, now);
  s.coins += n; s.earned += n; s.galleryT = now;
  return n;
}
export function placeInGallery(s, shelfIx, spot) {
  const p = s.shelf[shelfIx];
  if (!p || !galleryOpen(s)) return false;
  collectGallery(s);
  const old = s.gallery[spot];
  s.gallery[spot] = p; s.shelf.splice(shelfIx, 1);
  if (old) s.shelf.push(old);
  return true;
}

// ---------- en ny kruka (från drejskivan) ----------
export function startPot(s, formId) {
  const f = FORM[formId];
  if (!formOpen(s, formId) || s.clay < f.clay) return null;
  s.clay -= f.clay;
  return { id: newId(), form: formId, prof: null, glaze: '', main: null, accent: null, qThrow: 0, qGlaze: 0, q: 0, fired: false };
}
export const rackFree = (s) => s.rack.length < DRY_RACK;
// glaserad kruka: huvudglasyr och accent räknas ur cellerna
export function finishGlaze(pot) {
  const st = potStats(pot.prof, FORM[pot.form].rows, pot.glaze);
  pot.main = st.main; pot.accent = st.accent; pot.pattern = st.pattern || null;   // s2
  return st;
}
// målvärdet för profilen (radier per lerrad)
export const targetRadii = targetProf;
export { COLS };
