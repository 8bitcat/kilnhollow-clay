// Kilnhollow: Clay & Kiln – start. Canvas i 384×216 spelpixlar, förstorad med ett HELTAL i enhetens egna pixlar
// (aldrig bråkskala, aldrig suddigt). Det som blir över runt bilden får en mörk pixelram.
// Scenerna: start → verkstaden ⇄ drejskivan → glaseringen → (ugnen i verkstaden) → torget, och progressionen (bok).
// Ovanpå dem ligger butiken och rutorna i menus.js (inställningar, dagens gåva, Fler spel, notisfrågan, belöningar).
import { load, save, newGame, wipe, buyClay, tick, galleryPending } from './state.js';
import { ui, toast } from './ui.js';
import { unlockAudio, play } from './sound.js';
import { makeStart } from './scenes/start.js';
import { makeVerkstad } from './scenes/verkstad.js';
import { makeDreja } from './scenes/dreja.js';
import { makeGlasyr } from './scenes/glasyr.js';
import { makeTorg } from './scenes/torg.js';
import { makeBok } from './scenes/bok.js';
import { VERSION, STATS_APP } from './config.js';
import { CLAY_PACK, CLAY_PRICE } from './data.js';
import { startaAppuppdatering } from './appupdate.js';
import { happyMoment } from './rate.js';
import { makeButik } from './butik.js';
import { makeMenus } from './menus.js';
import { drawGuide, guideClick, guideActive } from './guide.js';
import { bindSave, claimPendingClay, PRODUCTS } from './kop.js';
import { startShop } from './shop.js';
import { startNotify } from './notify.js';
import { t } from './i18n.js';
import { hamtaHandelse } from './handelse.js';
import { gcLogin, gcSync } from './gamecenter.js';
import { gv, giftReady } from './gavor.js';

startaAppuppdatering();   // tidigt: Capgo vill ha notifyAppReady inom 15 s (på webben gör den ingenting)

const W = 384, H = 216;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
let scale = 2, offX = 0, offY = 0, dpr = 1;
let frameBg = null;

// Säkra kanter på iPhone (notch/Dynamic Island i liggande läge): spelbilden hålls innanför vänster och höger
// safe-area. Upptill/nedtill räknas inte (hemindikatorn får ligga över ramen – annars blir skalan ett steg mindre
// på iPhone 13 mini). Läses från ett osynligt element med env(safe-area-inset-*).
const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)';
document.body.appendChild(probe);
function resize() {
  dpr = window.devicePixelRatio || 1;
  const cw = Math.round(window.innerWidth * dpr), ch = Math.round(window.innerHeight * dpr);
  canvas.width = cw; canvas.height = ch;
  canvas.style.width = window.innerWidth + 'px'; canvas.style.height = window.innerHeight + 'px';
  const cs = getComputedStyle(probe);
  const sl = Math.round((parseFloat(cs.paddingLeft) || 0) * dpr), sr = Math.round((parseFloat(cs.paddingRight) || 0) * dpr);
  const inset = Math.max(sl, sr);   // symmetriskt, så att bilden står mitt på skärmen
  scale = Math.max(1, Math.floor(Math.min((cw - 2 * inset) / W, ch / H)));
  offX = Math.floor((cw - W * scale) / 2); offY = Math.floor((ch - H * scale) / 2);
  frameBg = null;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

// ---------- spelets läge ----------
const SCENES = { start: makeStart, verkstad: makeVerkstad, dreja: makeDreja, glasyr: makeGlasyr, torg: makeTorg, bok: makeBok };
let transImg = null, transT = 0;   // a6: scenbytet
const G = {
  save: load(),
  scene: null,
  keys: { up: false, down: false, left: false, right: false },
  speed: 1,                                    // testerna kan snabba upp tiden (__pp.speed)
  hasSave() { return !!G.save && (G.save.day > 1 || G.save.fires > 0 || G.save.delivered > 0); },
  persist() { if (G.save) { G.save.seenAt = Date.now(); save(G.save); try { gcSync(G.save, gv.streak); } catch { /* Game Center får aldrig stoppa spelet */ } } },
  ensureSave() { if (!G.save) { G.save = newGame(); claimPendingClay(G.save); G.persist(); } return G.save; },
  newGame() { wipe(); G.save = newGame(); claimPendingClay(G.save); G.persist(); G.goto('verkstad'); },
  // pågående kruka (drejad men inte glaserad) ligger i sparfilen, så att den finns kvar efter omstart
  get work() { return G.save?.work || null; },
  set work(v) { if (G.save) G.save.work = v; },
  startGame() {
    // första starten går rakt in i verkstaden (spelet först)
    if (!G.save) { G.newGame(); return; }
    const w = G.save.work;
    G.goto(w?.pot ? (w.pot.prof ? 'glasyr' : 'dreja') : 'verkstad');
  },
  goto(name, opts = {}) {
    ui.release();
    if (G.menus?.open) G.menus.hide();
    G.hudLag = { coins: 0, stars: 0 };   // a4: inga mynt kvar i luften när man byter scen
    // a6 (rapporten 18 dec): förra bilden tonas bort på 0,25 s i stället för ett hårt klipp
    if (G.scene && view) { if (!transImg) { transImg = document.createElement('canvas'); transImg.width = W; transImg.height = H; } transImg.getContext('2d').drawImage(view, 0, 0); transT = 0.25; }
    G.scene = (SCENES[name] || makeStart)(G, opts);
    window.__pp.scene = G.scene;
  },
  buyClay() {
    const s = G.ensureSave();
    if (buyClay(s)) { G.persist(); play('mynt'); G.st8('lera_kopt'); G.flash = t('+{0} lera för {1} mynt', CLAY_PACK, CLAY_PRICE); }
    else { play('fel'); G.flash = t('Lera kostar {0} mynt', CLAY_PRICE); }
    G.flashT = 2.4;
  },
  flash: '', flashT: 0,
};
// anonym statistik (stats.8bitcat.io, js/stats8.js) och betygsfrågan i glada ögonblick (js/rate.js)
G.st8 = (h) => { if (!h) return; try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
G.happy = (why) => setTimeout(() => happyMoment(why, G.save?.day || 0), 1200);
try { window.stats8?.start(STATS_APP, { version: VERSION, befintlig: G.hasSave(), forsta: G.save?.created || undefined }); } catch { /* ingen statistik */ }
// p4 (rapporten 18 dec): servern sparar versionen bara vid installationen, så alla stod som 1.0.0. En händelse per ny
// version på enheten visar om självuppdateringen når telefonerna.
try { if (localStorage.getItem('kilnclay.vsedd') !== VERSION) { G.st8('version_' + VERSION.replace(/\./g, '_')); localStorage.setItem('kilnclay.vsedd', VERSION); } } catch { /* privat läge */ }
window.__pp = { G, get speed() { return G.speed; }, set speed(v) { G.speed = v; }, toClient, scene: null };
// köpen: sparfilen kopplas in (kassapåsar), StoreKit-priser och köp som blir klara senare
bindSave(() => G.save, () => G.persist());
G.butik = makeButik(G);
G.menus = makeMenus(G);
G.onPurchase = (k) => {
  if (G.save) { claimPendingClay(G.save); tick(G.save); G.persist(); }
  G.st8(k ? 'kop_' + k : null);
  G.scene?.onPurchase?.(k);
};
startShop((k) => G.onPurchase(k));
startNotify(G);
hamtaHandelse();   // vintermarknadens datum från servern (G4); utan nät gäller standarddatumen
// Game Center (1.1): tyst inloggning utan await; när spelaren är inloggad skickas det som finns i sparfilen
gcLogin().then((r) => { if (r?.authenticated && G.save) gcSync(G.save, gv.streak); }).catch(() => {});
const overlay = () => (G.menus.open ? G.menus : G.butik.open ? G.butik : null);
// m6 (rapporten 18 dec): «Välkommen tillbaka». Efter minst 5 minuter borta räknas det som hänt medan appen var
// stängd (krukor klara i ugnen, Pips skålar, galleriets mynt, dagens gåva) innan ugnen töms till hyllan, och rutan
// visas nästa gång verkstaden eller torget syns.
const AWAY_MS = 5 * 60000;
function awayNews(s, now = Date.now()) {
  if (!s) return null;
  const away = s.seenAt && now - s.seenAt >= AWAY_MS && s.tut >= 99 && !guideActive(s);
  const r = tick(s, now);
  if (!away) return null;
  const pots = s.shelf.slice(s.shelf.length - r.fired - r.pip, s.shelf.length - r.pip);
  const w = { fired: r.fired, pip: r.pip, pots, gal: galleryPending(s, now), gift: giftReady(now), wait: s.kiln.filter((k) => k && now >= k.end).length };
  return w.fired || w.pip || w.gal || w.gift || w.wait ? w : null;
}
G.welcome = awayNews(G.save);
window.__pp.away = (ms) => { G.save.seenAt = Date.now() - ms; G.welcome = awayNews(G.save); return G.welcome; };   // testerna
if (G.welcome) G.persist();

// spelpixel → CSS-pixel i fönstret (testerna klickar med den)
function toClient(x, y) { return [(offX + (x + 0.5) * scale) / dpr, (offY + (y + 0.5) * scale) / dpr]; }
function toGame(e) { return [Math.floor(((e.clientX * dpr) - offX) / scale), Math.floor(((e.clientY * dpr) - offY) / scale)]; }

// ---------- inmatning ----------
let downRegion = null;
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  e.preventDefault();
  const [x, y] = toGame(e);
  const r = ui.hit(x, y);
  if (r) { downRegion = r; ui.press(r.id); if (!overlay()) G.scene?.downOn?.(r); return; }
  downRegion = null;
  if (!overlay()) G.scene?.down?.(x, y);
});
window.addEventListener('pointerup', (e) => {
  const [x, y] = toGame(e);
  if (downRegion) {
    const r = ui.hit(x, y);
    if (r && r.id === downRegion.id) { const o = overlay(); if (o) o.click(r); else if (!guideClick(G, r)) G.scene?.click?.(r); }
    downRegion = null; ui.release();
  }
  G.scene?.up?.();
});
canvas.addEventListener('pointercancel', () => { downRegion = null; ui.release(); G.scene?.up?.(); });
canvas.addEventListener('pointermove', (e) => { const [x, y] = toGame(e); G.scene?.move?.(x, y); });
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
window.addEventListener('keydown', (e) => {
  unlockAudio();
  if (KEYMAP[e.code]) { G.keys[KEYMAP[e.code]] = true; e.preventDefault(); return; }
  if (e.code === 'Space') e.preventDefault();
  const o = overlay();
  if (o) o.key?.(e.code); else G.scene?.key?.(e.code);
});
window.addEventListener('keyup', (e) => { if (KEYMAP[e.code]) G.keys[KEYMAP[e.code]] = false; });
window.addEventListener('blur', () => { for (const k in G.keys) G.keys[k] = false; });
document.addEventListener('visibilitychange', () => { last = performance.now(); if (!document.hidden && G.save) { const w = awayNews(G.save); if (w) G.welcome = w; G.persist(); } else G.persist(); });

// ---------- ritning ----------
const view = document.createElement('canvas');
view.width = W; view.height = H;
const vctx = view.getContext('2d');
vctx.imageSmoothingEnabled = false;
function drawFrame() {
  // u2 (rapporten 18 dec): ramen runt spelbilden är verkstadens brädvägg i skugga (förut svarta schackrutor, 24 % av
  // skärmen). Lodräta brädor, 16 spelpixlar breda, med mörk fog och ljus kant, i samma pixelstorlek som spelet.
  if (!frameBg) {
    frameBg = document.createElement('canvas'); frameBg.width = canvas.width; frameBg.height = canvas.height;
    const f = frameBg.getContext('2d'), q = 16 * scale, x0 = ((offX % q) + q) % q - q;
    f.fillStyle = '#3e2618'; f.fillRect(0, 0, canvas.width, canvas.height);
    for (let x = x0, i = 0; x < canvas.width; x += q, i++) {
      f.fillStyle = '#2a1c1e'; f.fillRect(x, 0, scale, canvas.height);
      f.fillStyle = '#4a2e1e'; f.fillRect(x + scale, 0, scale, canvas.height);
      f.fillStyle = '#2a1c1e';   // en kvist per bräda
      const ky = ((i * 53) % 37 + 10) * scale; f.fillRect(x + 6 * scale, offY + ky, 3 * scale, 2 * scale);
    }
    f.fillStyle = '#000'; f.fillRect(offX - scale, offY - scale, W * scale + 2 * scale, H * scale + 2 * scale);
  }
  ctx.drawImage(frameBg, 0, 0);
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * G.speed;
  last = now;
  try {
    // flera små steg när tiden snabbas upp (testerna), så att inget hoppar över ett mål
    const n = Math.max(1, Math.ceil(G.speed));
    const paused = !!overlay() || G.paused;
    for (let i = 0; i < n; i++) if (!paused || (G.scene?.name !== 'dreja' && G.scene?.name !== 'glasyr')) G.scene?.update?.(dt / n);
    if (G.flashT > 0) G.flashT -= dt;
    G.menus.update(dt); G.butik.update(dt);
    ui.begin();
    vctx.setTransform(1, 0, 0, 1, 0, 0);
    vctx.fillStyle = '#2a1a12'; vctx.fillRect(0, 0, W, H);
    G.scene?.draw?.(vctx);
    if (!overlay()) drawGuide(vctx, G, dt);   // u1: guiden lyser på den riktiga knappen
    if (G.welcome && !overlay() && transT <= 0 && (G.scene?.name === 'verkstad' || G.scene?.name === 'torg')) { const w = G.welcome; G.welcome = null; G.st8('valkommen'); G.menus.show('valkommen', w); }
    if (G.flash && G.flashT > 0) drawFlash(vctx, G.flash);
    G.butik.draw(vctx, performance.now() / 1000);
    G.menus.draw(vctx);
    if (transT > 0) { vctx.globalAlpha = Math.min(1, transT / 0.25); vctx.drawImage(transImg, 0, 0); vctx.globalAlpha = 1; transT -= dt; }
  } catch (err) { console.error(err); }
  ctx.imageSmoothingEnabled = false;
  drawFrame();
  ctx.drawImage(view, 0, 0, W, H, offX, offY, W * scale, H * scale);
  requestAnimationFrame(loop);
}
function drawFlash(c, m) { toast(c, m, 192, 22); }
G.goto('start');
requestAnimationFrame(loop);
window.addEventListener('pagehide', () => G.persist());
