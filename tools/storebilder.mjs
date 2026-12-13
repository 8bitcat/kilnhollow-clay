// Skärmbilder till App Store ur riktigt spel (aldrig startskärmen, APPLE-FEL B 2.3.3), liggande, utan rubriker:
// exakt så som spelet ser ut på enheten (heltalsskala + spelets egen ram). Upplägget följer santa-surfer/tools/storebilder.mjs.
//   node tools/storebilder.mjs [en|sv] [iphone69|iphone65|ipad]
//   → app/store/skarmbilder/<en|sv>/iphone69-N.png (2868×1320), iphone65-N.png (2688×1242), ipad-N.png (2752×2064)
// Laddas upp med: node app/tools/asc-app.mjs bilder [--om]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PP_PORT || 0);
let URL = '';
const SPRAK = process.argv[2] ? [process.argv[2]] : ['en', 'sv'];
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

// i den ordning de visas i App Store: det första som syns ska vara verkstaden i full gång
const SCENER = [
  async function verkstad(page) {
    await setSave(page, `${MITT} s.rack = [mk('vas','seladon',null,0.9,false), mk('skal','rod',null,0.8,false)];
      s.kiln = [{pot: mk('tekanna','bla','vit',0.9,false), start: Date.now() - 9000, end: Date.now() + 14000}, {pot: mk('lykta','ockra',null,0.8,false), start: Date.now() - 4000, end: Date.now() + 21000}];
      s.shelf = [mk('kruka','gron'), mk('skal','bla'), mk('vas','ockra','rod')];`);
    await goto(page, 'verkstad');
    await wait(500);
  },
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
  async function krukbok(page) {
    await setSave(page, `${MITT} for (const [f, gs] of Object.entries({skal:['vit','bla','ockra','gron','rod'],kruka:['bla','ockra','gron','svart'],vas:['vit','bla','seladon'],tekanna:['bla','rod'],lykta:['ockra']})) for (const g of gs) s.book[f + '|' + g] = 0.85;`);
    await goto(page, 'bok', { tab: 'bok' });
    await wait(300);
  },
];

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
      await page.screenshot({ path: fil });
      console.log(`${lang}/${id}-${n} (${scen.name})`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  srv.close();
}
if (fel.length) { console.log('KONSOLFEL:\n' + fel.join('\n')); process.exitCode = 1; } else console.log('Inga konsolfel.');
