// Köpen i appen (konceptets betalplan): vilka produkter som finns och vad som är köpt.
// Det köpta sparas för sig (kilnclay.kop), inte i sparfilen, så att «Börja om» aldrig tar bort ett köp.
// Allt går att låsa upp genom att spela – köpen gör det bara snabbare. Inga annonser, inga prenumerationer.
export const KOP_KEY = 'kilnclay.kop';

// usd = reservpriset som visas tills StoreKit har svarat (StoreKit visar spelarens egen valuta).
// clay = lera som läggs i sparfilen direkt vid köpet.
export const PRODUCTS = {
  keys: { once: true, usd: '$9.99', clay: 50, gives: ['starter', 'raku'], name: 'Mästarens nyckelknippa', desc: 'Alla former, glasyrer och alla verkstadens steg, snabb ugn, extra ugnsplats och dubbla mynt för alltid' },
  starter: { once: true, usd: '$2.99', clay: 50, name: 'Krukmakarens start', desc: '50 lera, glasyren seladon och en extra plats i ugnen' },
  raku: { once: true, usd: '$4.99', name: 'Rakuugnen', desc: 'Ugnen bränner dubbelt så fort för alltid, och raku-glasyren ingår' },
  // p6 (rapporten 18 dec): förbrukningsköp, går att köpa flera gånger. Visas först när App Store har svarat med ett pris.
  lerpase: { usd: '$0.99', clay: 60, name: 'Lerpåse', desc: '60 lera direkt' },
};
export const ORDER = ['keys', 'starter', 'raku'];

function read() {
  try { const k = JSON.parse(localStorage.getItem(KOP_KEY) || '{}'); return { own: k.own || {}, tx: k.tx || [], clay: k.clay || 0 }; } catch { return { own: {}, tx: [], clay: 0 }; }
}
export const kop = read();
export function persistKop() { try { localStorage.setItem(KOP_KEY, JSON.stringify(kop)); } catch { /* ingen lagring */ } }
// nyckelknippan ger allt det andra också
export const owns = (k) => !!kop.own[k] || (k !== 'keys' && !!kop.own.keys && PRODUCTS.keys.gives.includes(k));

let getSave = () => null, saveNow = () => {};
export function bindSave(get, persist) { getSave = get; saveNow = persist; }
// lera som köptes utan sparfil läggs i nästa nya spel
export function claimPendingClay(s) {
  if (!s || !kop.clay) return;
  s.clay += kop.clay; kop.clay = 0; persistKop();
}
// ger köpet; → true om något nytt gavs
export function grantProduct(k) {
  const p = PRODUCTS[k];
  if (!p) return false;
  if (p.once && kop.own[k]) return false;
  if (p.once) kop.own[k] = true;
  if (p.clay) {
    const s = getSave();
    if (s) { s.clay += p.clay; saveNow(); } else kop.clay += p.clay;
  }
  persistKop();
  return true;
}
