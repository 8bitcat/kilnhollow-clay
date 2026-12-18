// Skärmbilder till App Store ur riktigt spel (aldrig startskärmen, APPLE-FEL B 2.3.3), liggande.
// p2 (rapporten 18 dec): en rad text överst per bild (Dreja, Glasera, Bränn, Sälj, Bygg ut, Krukboken) på spelets språk,
// i spelets pixeltypsnitt på en pappersremsa, och drejskivan först. Spelet ritas i heltalsskala (aldrig omskalat) på
// verkstadens brädvägg, i samma pixelstorlek som remsans kant. Upplägget följer santa-surfer/tools/storebilder.mjs.
//   node tools/storebilder.mjs [språk|alla] [iphone69|iphone65|ipad]
//   → app/store/skarmbilder/<språk>/iphone69-N.png (2868×1320), iphone65-N.png (2688×1242), ipad-N.png (2752×2064)
// Laddas upp med: node app/tools/asc-app.mjs bilder [--om]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PP_PORT || 0);
let URL = '';
const ALLA = ['en', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs'];
const SPRAK = !process.argv[2] || process.argv[2] === 'alla' ? ALLA : [process.argv[2]];
// rubrikerna per bild (i SCENER-ordning)
const RUBRIK = {
  en: ['Shape the clay with your finger', 'Paint the glaze', 'Fire the kiln', 'Sell at the market', 'Grow your workshop', 'Fill the pot book'],
  sv: ['Forma leran med fingret', 'Måla glasyren', 'Bränn i ugnen', 'Sälj på torget', 'Bygg ut verkstaden', 'Fyll krukboken'],
  de: ['Forme den Ton mit dem Finger', 'Male die Glasur', 'Brenne im Ofen', 'Verkaufe auf dem Markt', 'Baue die Werkstatt aus', 'Fülle das Topfbuch'],
  fr: ["Façonne l'argile du doigt", "Peins l'émail", 'Cuis au four', 'Vends au marché', "Agrandis l'atelier", 'Remplis le carnet'],
  es: ['Moldea la arcilla con el dedo', 'Pinta el esmalte', 'Cuece en el horno', 'Vende en el mercado', 'Amplía el taller', 'Llena el libro'],
  it: ["Modella l'argilla col dito", 'Dipingi lo smalto', 'Cuoci nel forno', 'Vendi al mercato', 'Amplia la bottega', 'Riempi il libro'],
  pt: ['Molde a argila com o dedo', 'Pinte o esmalte', 'Queime no forno', 'Venda na feira', 'Amplie a oficina', 'Complete o livro'],
  nl: ['Vorm de klei met je vinger', 'Schilder het glazuur', 'Bak in de oven', 'Verkoop op de markt', 'Bouw je werkplaats uit', 'Vul het pottenboek'],
  nb: ['Form leiren med fingeren', 'Mal glasuren', 'Brenn i ovnen', 'Selg på torget', 'Bygg ut verkstedet', 'Fyll krukkeboka'],
  da: ['Form leret med fingeren', 'Mal glasuren', 'Brænd i ovnen', 'Sælg på torvet', 'Byg værkstedet ud', 'Fyld krukkebogen'],
  fi: ['Muotoile savea sormella', 'Maalaa lasite', 'Polta uunissa', 'Myy torilla', 'Laajenna pajaa', 'Täytä ruukkukirja'],
  pl: ['Formuj glinę palcem', 'Maluj szkliwo', 'Wypalaj w piecu', 'Sprzedawaj na targu', 'Rozbuduj pracownię', 'Wypełnij księgę'],
  tr: ['Kili parmağınla şekillendir', 'Sırrı boya', 'Fırında pişir', 'Pazarda sat', 'Atölyeni büyüt', 'Çömlek defterini doldur'],
  id: ['Bentuk tanah liat dengan jari', 'Lukis glasirnya', 'Bakar di tungku', 'Jual di pasar', 'Perluas bengkelmu', 'Lengkapi buku pot'],
  cs: ['Tvaruj hlínu prstem', 'Maluj glazuru', 'Vypal v peci', 'Prodávej na trhu', 'Rozšiř dílnu', 'Zaplň knihu nádob'],
};
const ENHET = {
  iphone69: { vp: [956, 440], dpr: 3, mobil: true },    // 2868×1320 – iPhone 6,9"
  iphone65: { vp: [896, 414], dpr: 3, mobil: true },    // 2688×1242 – iPhone 6,5"
  ipad: { vp: [1376, 1032], dpr: 2, mobil: true },      // 2752×2064 – iPad 13"
};
const ENHETER = process.argv[3] ? [process.argv[3]] : Object.keys(ENHET);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function setSave(page, mod) {
  await page.evaluate(async (src) => {
    if (window.__pp) window.__pp.G.persist = () => {};
    const m = await import('/js/state.js');
    const P = await import('/js/pottery.js');
    const D = await import('/js/data.js');
    // en färdig kruka: målprofilen, glasyr (och rand), kvalitet
    const mk = (form, g, accent = null, q = 0.9, fired = true) => {
      const f = D.FORM[form], prof = m.targetRadii(f).map((x) => Math.round(x * 100) / 100), valid = P.cellsValid(prof, f.rows);
      const gi = D.GLAZES.findIndex((x) => x.id === g).toString(36), ai = accent ? D.GLAZES.findIndex((x) => x.id === accent).toString(36) : null;
      const glaze = valid.map((v, i) => (!v ? '.' : ai && ((i / P.COLS) | 0) === 2 ? ai : gi)).join('');
      return { id: m.newId(), form, prof, glaze, main: g, accent, qThrow: q, qGlaze: q, q, fired, firedAt: Date.now() };
    };
    const s = m.newGame();
    s.tut = 99;
    // eslint-disable-next-line no-new-func
    new Function('s', 'm', 'mk', src)(s, m, mk);
    m.save(s);
  }, mod);
  await page.reload();
  await page.waitForFunction(() => window.__pp && window.__pp.scene);
}
async function goto(page, scene, opts = {}) {
  await page.evaluate(([sc, o]) => window.__pp.G.goto(sc, o), [scene, opts]);
  await wait(250);
}
const ORDERS = `s.orders = [
  {id:'o1',who:'hilda',form:'tekanna',glaze:'bla',accent:'vit',special:false,reason:''},
  {id:'o2',who:'vilma',form:'vas',glaze:'seladon',accent:null,special:true,reason:''},
  {id:'o3',who:'bruno',form:'kruka',glaze:'gron',accent:null,special:false,reason:''}];`;
const MITT = `s.starterOffered = true; s.rakuOffered = true; s.day = 9; s.stage = 3; s.coins = 642; s.stars = 52; s.clay = 23; s.glazes = {vit:true,bla:true,ockra:true,gron:true,rod:true,svart:true,seladon:true}; ${ORDERS}`;

// i den ordning de visas i App Store: drejskivan först (p2), sedan glasyr, ugn, torg, verkstaden och krukboken
const SCENER = [
  async function dreja(page) {
    await setSave(page, `${MITT} s.work = { pot: m.startPot(s, 'vas'), order: 'o2' };`);
    await goto(page, 'dreja');
    await page.evaluate(() => { const d = window.__pp.scene._debug; d.prof = d.target.map((x, i) => x * 0.93 + 0.05 * Math.sin(i)); d.setWorked(5); });
    await wait(600);
  },
  async function glasyr(page) {
    await setSave(page, `${MITT} const p = mk('tekanna','bla',null,0.9,false); p.glaze = ''; p.main = null; s.work = { pot: p, order: 'o1' };`);
    await goto(page, 'glasyr');
    await page.evaluate(() => { const d = window.__pp.scene._debug; d.fill('bla'); });
    await wait(400);
  },
  async function ugn(page) {
    await setSave(page, `${MITT} s.rack = [mk('vas','seladon',null,0.9,false)];`);
    await goto(page, 'verkstad');
    await page.evaluate(() => window.__pp.scene._debug.tapKiln());
    await wait(1450);
  },
  async function torg(page) {
    await setSave(page, `${MITT} s.orders.push({id:'o4',who:'mayor',form:'urna',glaze:'svart',accent:null,special:false,reason:''});
      s.stage = 4; s.shelf = [mk('tekanna','bla','vit'), mk('vas','seladon'), mk('kruka','gron'), mk('skal','ockra'), mk('lykta','rod')];`);
    await goto(page, 'torg');
    await wait(700);
  },
  async function verkstad(page) {
    await setSave(page, `${MITT} s.rack = [mk('vas','seladon',null,0.9,false), mk('skal','rod',null,0.8,false)];
      s.kiln = [{pot: mk('tekanna','bla','vit',0.9,false), start: Date.now() - 9000, end: Date.now() + 14000}, {pot: mk('lykta','ockra',null,0.8,false), start: Date.now() - 4000, end: Date.now() + 21000}];
      s.shelf = [mk('kruka','gron'), mk('skal','bla'), mk('vas','ockra','rod')];`);
    await goto(page, 'verkstad');
    await wait(500);
  },
  async function krukbok(page) {
    await setSave(page, `${MITT} for (const [f, gs] of Object.entries({skal:['vit','bla','ockra','gron','rod'],kruka:['bla','ockra','gron','svart'],vas:['vit','bla','seladon'],tekanna:['bla','rod'],lykta:['ockra']})) for (const g of gs) s.book[f + '|' + g] = 0.85;`);
    await goto(page, 'bok', { tab: 'bok' });
    await wait(300);
  },
];

// Bilden: spelets 384×216 tas ur canvasen (heltalsskala ned), ritas i skala g på brädväggen under en remsa med rubriken.
// Allt i samma bildpunkt (g enhetspixlar); rubriken är BIG-typsnittet i dubbel storlek, inget skalas med bråktal.
async function komponera([W, H, rubrik]) {
  const ui = await import('/js/ui.js');
  const src = document.querySelector('canvas'), cw = src.width, ch = src.height;
  const s0 = Math.max(1, Math.floor(Math.min(cw / 384, ch / 216))), ox = Math.floor((cw - 384 * s0) / 2), oy = Math.floor((ch - 216 * s0) / 2);
  const v = document.createElement('canvas'); v.width = 384; v.height = 216;
  const vc = v.getContext('2d'); vc.imageSmoothingEnabled = false;
  vc.drawImage(src, ox, oy, 384 * s0, 216 * s0, 0, 0, 384, 216);
  const g = Math.max(1, Math.floor(Math.min(W / 392, (H * 0.8) / 216)));
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const c = out.getContext('2d'); c.imageSmoothingEnabled = false;
  // brädväggen som spelets ram (main.js drawFrame), i skala g
  const q = 16 * g; c.fillStyle = '#3e2618'; c.fillRect(0, 0, W, H);
  for (let x = ((W / 2) % q) - q, i = 0; x < W; x += q, i++) { c.fillStyle = '#2a1c1e'; c.fillRect(x, 0, g, H); c.fillStyle = '#4a2e1e'; c.fillRect(x + g, 0, g, H); c.fillStyle = '#2a1c1e'; c.fillRect(x + 6 * g, ((i * 53) % 37 + 10) * g, 3 * g, 2 * g); c.fillRect(x + 10 * g, ((i * 31) % 41 + 120) * g, 3 * g, 2 * g); }
  const gw = 384 * g, gh = 216 * g, gx = Math.floor((W - gw) / 2), top = H - gh - Math.max(g * 4, Math.floor((H - gh) * 0.12)), gy = top;
  c.fillStyle = '#000'; c.fillRect(gx - g, gy - g, gw + 2 * g, gh + 2 * g);
  c.drawImage(v, 0, 0, 384, 216, gx, gy, gw, gh);
  // rubriken i spelpixlar: en pappersremsa med BIG-text i dubbel storlek
  const rw = Math.floor(W / g), rh = Math.floor(gy / g) - 2;
  const r = document.createElement('canvas'); r.width = rw; r.height = Math.max(20, rh);
  const rc = r.getContext('2d'); rc.imageSmoothingEnabled = false;
  let sc = 2; while (sc > 1 && ui.tw(rubrik, ui.BIG) * sc > rw - 40) sc--;
  const tw = ui.tw(rubrik, ui.BIG) * sc + 24, th = 9 * sc + 10, tx = (rw - tw) >> 1, ty = Math.max(2, ((rh - th) >> 1));
  ui.note(rc, tx, ty, tw, th, { tint: 0xfff0d0 });
  ui.txt(rc, rubrik, rw >> 1, ty + 6, '#7c3a22', { font: ui.BIG, align: 'center', scale: sc });
  c.drawImage(r, 0, 0, rw, r.height, 0, 0, rw * g, r.height * g);
  return out.toDataURL('image/png');
}

const fel = [];
const srv = await startServer(PORT); URL = `http://127.0.0.1:${srv.address().port}/index.html`;
const browser = await chromium.launch();
try {
  for (const lang of SPRAK) for (const id of ENHETER) {
    const E = ENHET[id];
    const ut = path.join(ROOT, 'app', 'store', 'skarmbilder', lang);
    fs.mkdirSync(ut, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dpr, isMobile: E.mobil, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'sv-SE' });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') fel.push(`[${lang}/${id}] ${m.text()}`); });
    page.on('pageerror', (e) => fel.push(`[${lang}/${id}] ${e.message}`));
    // stats8 får inte skicka något från bildtagningen
    await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
    await page.addInitScript((l) => { try { localStorage.setItem('kilnclay.lang', l); localStorage.setItem('kilnclay.guide', '1'); } catch { /* */ } }, lang);
    await page.goto(URL);
    await page.waitForFunction(() => window.__pp && window.__pp.scene);
    let n = 0;
    for (const scen of SCENER) {
      await scen(page, lang);
      const fil = path.join(ut, `${id}-${++n}.png`);
      const data = await page.evaluate(komponera, [E.vp[0] * E.dpr, E.vp[1] * E.dpr, (RUBRIK[lang] || RUBRIK.en)[n - 1]]);
      fs.writeFileSync(fil, Buffer.from(data.split(',')[1], 'base64'));
      console.log(`${lang}/${id}-${n} (${scen.name})`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  srv.close();
}
if (fel.length) { console.log('KONSOLFEL:\n' + fel.join('\n')); process.exitCode = 1; } else console.log('Inga konsolfel.');
