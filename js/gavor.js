// DAGENS GÅVA och sviten (streak). Sju kort, ett per kalenderdag man öppnar verkstaden: dag 1–4 mynt och lera,
// dag 5 en mysterielåda, dag 6 mynt och dag 7 den stora (mynt + en hel lersäck). En missad dag tar inte
// bort något: kortserien fortsätter där man var. Sviten (dagar i rad) är en bonus ovanpå, +10 % per dag och högst
// +100 %; en missad dag nollar bara bonusen. Dagen räknas på telefonens lokala datum.
// Läget sparas för sig (kilnclay.gavor), så att «Börja om» inte tar bort sviten.
const KEY = 'kilnclay.gavor';
export const CARDS = [
  { kind: 'kr', kr: 25, lera: 3 }, { kind: 'kr', kr: 35, lera: 3 }, { kind: 'kr', kr: 45, lera: 4 }, { kind: 'kr', kr: 60, lera: 4 },
  { kind: 'mystery' }, { kind: 'kr', kr: 80, lera: 5 }, { kind: 'big', kr: 150, lera: 15 },
];
function read() { try { return { ix: 0, last: '', streak: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ix: 0, last: '', streak: 0 }; } }
export const gv = read();
function persist() { try { localStorage.setItem(KEY, JSON.stringify(gv)); } catch { /* ingen lagring */ } }

export const dayKey = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const yesterday = (ms = Date.now()) => { const d = new Date(ms); d.setDate(d.getDate() - 1); return dayKey(d.getTime()); };

export const giftReady = (now = Date.now()) => gv.last !== dayKey(now);
// sviten som gäller i dag: tas i dag → +1 om i går togs, annars 1
export function streakNow(now = Date.now()) {
  if (gv.last === dayKey(now)) return gv.streak;
  return gv.last === yesterday(now) ? gv.streak : 0;
}
export const bonusFor = (streak) => Math.min(1, Math.max(0, streak - 1) * 0.1);
// vad dagens kort ger (med sviten inräknad). Mysterielådan slumpas en gång per dag (fast för dagen).
export function preview(now = Date.now()) {
  const card = CARDS[gv.ix % 7], st = giftReady(now) ? streakNow(now) + 1 : gv.streak, b = bonusFor(st);
  if (card.kind === 'mystery') {
    let h = 0; for (const c of dayKey(now)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const roll = h % 3;
    if (roll === 0) return { card, ix: gv.ix % 7, streak: st, bonus: b, kr: Math.round(120 * (1 + b)), lera: 0, mystery: 'kr' };
    if (roll === 1) return { card, ix: gv.ix % 7, streak: st, bonus: b, kr: Math.round(40 * (1 + b)), lera: 12, mystery: 'lera' };
    return { card, ix: gv.ix % 7, streak: st, bonus: b, kr: Math.round(40 * (1 + b)), stars: 3, mystery: 'stars' };
  }
  return { card, ix: gv.ix % 7, streak: st, bonus: b, kr: Math.round(card.kr * (1 + b)), lera: card.lera || 0 };
}
// tar emot dagens kort och lägger det i sparfilen → vad som gavs, eller null om det redan är taget i dag
export function claim(save, now = Date.now()) {
  if (!giftReady(now) || !save) return null;
  const p = preview(now);
  gv.streak = p.streak; gv.last = dayKey(now); gv.ix = (gv.ix + 1) % 7; gv.best = Math.max(gv.best || 0, gv.streak);
  persist();
  save.coins += p.kr;
  if (p.lera) save.clay += p.lera;
  if (p.stars) save.stars += p.stars;
  return p;
}
export const _gavor = { gv, persist };
