// Spelets data: formerna man drejar, glasyrerna, verkstadens sex steg, byborna och ekonomin.
// Allt som balanseras står här, så att en justering bara görs på ett ställe.

// ---------- formerna ----------
// prof = profilen nerifrån och upp: [höjd 0..1, radie 0..1] (radie 1 = drejskivans största bredd).
// rows = hur många lerrader krukan har (höjden), clay = lera den kostar, base = grundpris i mynt.
export const FORMS = [
  { id: 'skal', name: 'Skål', rows: 7, clay: 1, base: 14, stage: 1, prof: [[0, 0.38], [0.45, 0.72], [1, 0.95]] },
  { id: 'kruka', name: 'Blomkruka', rows: 11, clay: 2, base: 22, stage: 1, prof: [[0, 0.44], [0.86, 0.7], [0.87, 0.82], [1, 0.82]] },
  { id: 'vas', name: 'Vas', rows: 15, clay: 2, base: 30, stage: 1, prof: [[0, 0.42], [0.3, 0.78], [0.55, 0.62], [0.8, 0.3], [1, 0.48]] },
  { id: 'tekanna', name: 'Tekanna', rows: 11, clay: 3, base: 48, stage: 2, prof: [[0, 0.55], [0.35, 0.86], [0.72, 0.72], [0.88, 0.42], [1, 0.36]] },
  { id: 'lykta', name: 'Lykta', rows: 13, clay: 3, base: 56, stage: 3, prof: [[0, 0.6], [0.78, 0.6], [0.84, 0.48], [1, 0.22]] },
  { id: 'urna', name: 'Urna', rows: 16, clay: 4, base: 90, stage: 4, prof: [[0, 0.4], [0.14, 0.52], [0.5, 0.92], [0.8, 0.52], [0.9, 0.44], [1, 0.66]] },
  // s8: Tehusets former (steg 6). late = visas i krukboken först när Tehuset är byggt.
  { id: 'mugg', name: 'Mugg', rows: 8, clay: 1, base: 28, stage: 6, late: true, prof: [[0, 0.5], [0.12, 0.54], [1, 0.58]] },
  { id: 'tallrik', name: 'Tallrik', rows: 4, clay: 2, base: 36, stage: 6, late: true, prof: [[0, 0.55], [0.5, 0.84], [1, 0.98]] },
  { id: 'kanna', name: 'Kanna', rows: 13, clay: 3, base: 66, stage: 6, late: true, prof: [[0, 0.52], [0.4, 0.74], [0.8, 0.48], [1, 0.58]] },
];
export const FORM = Object.fromEntries(FORMS.map((f) => [f.id, f]));
export const MAX_ROWS = 16;

// ---------- glasyrerna ----------
// c = färgen (bränd), dim = obränd (matt, ljusare), stage = verkstadssteget där den kan köpas, cost = mynt.
// fx: 'crackle' (raku), 'gold' (guldkant glimmar), 'soft' (seladon, genomskinlig).
export const GLAZES = [
  { id: 'vit', name: 'Vit', c: 0xf2ead8, cost: 0, stage: 1 },
  { id: 'bla', name: 'Blå', c: 0x3f8f9a, cost: 0, stage: 1 },
  { id: 'ockra', name: 'Ockra', c: 0xe6b84a, cost: 0, stage: 1 },
  { id: 'gron', name: 'Grön', c: 0x5a9a4a, cost: 60, stage: 1 },
  { id: 'rod', name: 'Röd', c: 0xc0463a, cost: 140, stage: 2 },
  { id: 'svart', name: 'Svart', c: 0x2e2a2e, cost: 220, stage: 2 },
  { id: 'seladon', name: 'Seladon', c: 0x9cc8b0, cost: 420, stage: 3, fx: 'soft', rare: true },
  { id: 'raku', name: 'Raku', c: 0xb8b0a4, cost: 700, stage: 3, fx: 'crackle', rare: true },
  { id: 'guld', name: 'Guldkant', c: 0xe8c050, cost: 1200, stage: 5, fx: 'gold', rare: true },
  // s1: händelsernas glasyrer – går inte att köpa, fås som slutbelöning (handelse.js). Läggs sist så att indexen består.
  { id: 'korsbar', name: 'Körsbär', c: 0xe8a0b0, cost: 0, stage: 1, rare: true, ev: 'var' },
  { id: 'honung', name: 'Honung', c: 0xd8962e, cost: 0, stage: 1, rare: true, ev: 'helg' },
  // s6: glasyrlabbet – blandas av två glasyrer man äger (state.js labMix), går inte att köpa. Sist, så att indexen består.
  { id: 'havsgron', name: 'Havsgrön', c: 0x4f9e8a, cost: 0, stage: 1, lab: ['bla', 'ockra'] },
  { id: 'plommon', name: 'Plommon', c: 0x8a5a9e, cost: 0, stage: 1, lab: ['bla', 'rod'] },
  { id: 'terrakotta', name: 'Terrakotta', c: 0xc4683c, cost: 0, stage: 1, lab: ['rod', 'ockra'] },
  { id: 'skiffer', name: 'Skiffer', c: 0x7c8590, cost: 0, stage: 1, lab: ['svart', 'vit'] },
];
export const LAB_COST = 150;                // s6: en lyckad blandning i glasyrlabbet
export const GLAZE = Object.fromEntries(GLAZES.map((g) => [g.id, g]));
export const CLAY_COL = 0xa8673f;          // obränd lera
export const CLAY_FIRED = 0xb8704a;        // bränd lera utan glasyr (terrakotta)

// ---------- verkstadens sex steg ----------
// slots = platser i ugnen, fire = sekunder per bränning, zone = bredden på den gröna zonen i ugnen,
// shelf = hyllans tak, orders = beställningar på tavlan, cost/stars = priset för att bygga steget.
export const STAGES = [
  { n: 1, id: 'vedugn', name: 'Vedugnen', cost: 0, stars: 0, slots: 1, fire: 45, zone: 0.17, shelf: 4, orders: 2, desc: 'Clemmies gamla vedugn och en drejskiva' },
  { n: 2, id: 'gasugn', name: 'Gasugnen', cost: 300, stars: 18, slots: 2, fire: 32, zone: 0.24, shelf: 4, orders: 3, desc: 'Två platser i ugnen, snabbare bränning och tekannor' },
  { n: 3, id: 'drejskivor', name: 'Två drejskivor', cost: 750, stars: 45, slots: 2, fire: 30, zone: 0.24, shelf: 5, orders: 3, desc: 'Lärlingen Pip drejar skålar åt dig, även när du är borta. Lyktor' },
  { n: 4, id: 'fonsterhylla', name: 'Fönsterhyllan', cost: 1500, stars: 85, slots: 3, fire: 28, zone: 0.26, shelf: 8, orders: 4, desc: 'Större hylla, tre platser i ugnen och borgmästarens urnor' },
  { n: 5, id: 'galleri', name: 'Galleriet', cost: 2800, stars: 140, slots: 3, fire: 25, zone: 0.28, shelf: 8, orders: 4, desc: 'Ställ ut dina finaste krukor – besökarna betalar även när du är borta. Guldkant' },
  { n: 6, id: 'tehus', name: 'Tehuset', cost: 4500, stars: 220, slots: 3, fire: 22, zone: 0.3, shelf: 8, orders: 4, desc: 'Byborna dricker te ur dina koppar på torget och betalar även när du är borta. Muggar, tallrikar och kannor' },
];
// s8: Tehuset – mynt per timme (mer ju fler muggar, tallrikar, kannor och tekannor man har lämnat), högst 8 timmar
export const TEHUS_RATE = 30, TEHUS_PER = 2, TEHUS_MAX_WARE = 40, TEHUS_CAP_H = 8;
export const TEA_FORMS = ['mugg', 'tallrik', 'kanna', 'tekanna'];
export const FIRST_FIRE = 12;              // första bränningen går fort (ugnen är förvärmd)
export const PIP_EVERY = 150;              // sekunder per skål som lärlingen drejar
// s7 (rapporten 18 dec): lär upp Pip – fyra steg snabbare (och lite bättre krukor) och fler former, mot mynt
export const PIP_SPEED = [1, 0.8, 0.65, 0.5, 0.4];          // PIP_EVERY × faktorn → 150, 120, 98, 75, 60 s
export const PIP_SPEED_COST = [400, 900, 1800, 3200];
export const PIP_FORM_COST = { kruka: 300, vas: 600, tekanna: 1000, lykta: 1500 };
export const GALLERY_SPOTS = 4;
export const GALLERY_RATE = 1.2;           // mynt per minut och kruka (gånger kvaliteten)
export const GALLERY_CAP_H = 8;            // galleriet samlar högst 8 timmar
export const DRY_RACK = 3;                 // torkhyllan: glaserade krukor som väntar på ugnen

// ---------- lera ----------
export const START = { coins: 40, clay: 12 };
export const CLAY_PACK = 10, CLAY_PRICE = 24;
export const CLAY_CREDIT = 4;              // lerhandlaren ger lite på krita när man är helt pank

// ---------- byborna ----------
// kind = vilket djur (art.js ritar dem), col = färg på kläderna. Borgmästaren kommer med urnor från steg 4.
export const VILLAGERS = [
  { id: 'hilda', name: 'Hilda', kind: 'igelkott', col: 0x3f8f9a },
  { id: 'tage', name: 'Tage', kind: 'igelkott', col: 0xc0463a },
  { id: 'nypon', name: 'Nypon', kind: 'kanin', col: 0xe6b84a },
  { id: 'bruno', name: 'Bruno', kind: 'kanin', col: 0x5a9a4a },
  { id: 'vilma', name: 'Vilma', kind: 'ekorre', col: 0x9a6ab0 },
  { id: 'olle', name: 'Olle', kind: 'mullvad', col: 0xd08a3a },
  { id: 'mayor', name: 'Borgmästaren', kind: 'mus', col: 0x2e2a2e, mayor: true },
  // s1: gäster som bara kommer under sin händelse
  { id: 'blom', name: 'Blom', kind: 'kanin', col: 0xe08aa0, ev: 'var' },
  { id: 'ester', name: 'Ester', kind: 'ekorre', col: 0x7ab08a, ev: 'var' },
  { id: 'frans', name: 'Frans', kind: 'ekorre', col: 0xc0463a, ev: 'helg' },
  { id: 'greta', name: 'Greta', kind: 'igelkott', col: 0xe6b84a, ev: 'helg' },
];
export const VILLAGER = Object.fromEntries(VILLAGERS.map((v) => [v.id, v]));

// Varför de vill ha krukan (visas på beställningslappen)
export const REASONS = {
  skal: ['till frukostgröten', 'till hallonen', 'till grannens kalas'],
  kruka: ['till trädgården', 'till pelargonen', 'till fönstret'],
  vas: ['till ängsblommorna', 'till bordet', 'i present'],
  tekanna: ['till igelkottarnas kalas', 'till söndagsteet', 'till farmor'],
  lykta: ['till höstmarknaden', 'till trappan', 'till kvällspromenaden'],
  urna: ['till rådhuset', 'till torgets fontän', 'till byns jubileum'],
  mugg: ['till morgonkaffet', 'till Tehuset', 'till varm choklad'],
  tallrik: ['till söndagsmiddagen', 'till Tehusets bullar', 'till kakfatet'],
  kanna: ['till saften', 'till Tehusets mjölk', 'till trädgårdsfesten'],
};

// ---------- belöningarna ----------
// kvalitet q 0..1 → stjärnor. Mynt = grundpris × (0,6 + 0,8·q), dricks vid q ≥ 0,9.
export const starsFor = (q) => (q >= 0.85 ? 3 : q >= 0.6 ? 2 : 1);
export const SELL_FACTOR = 0.5;            // krukor utan beställning säljs för halva priset på torget
export const SPECIAL_STARS = 2;            // dagens specialbeställning ger dubbla stjärnor
export const BOOK_MILESTONE = 8;           // var åttonde ny sida i krukboken ger en bonus
export const BOOK_BONUS = 120;
