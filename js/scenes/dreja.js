// DREJSKIVAN. Leran snurrar på skivan och följer fingret: där fingret är, där hamnar krukans kant (på den höjden,
// mjukt utsmetat över grannraderna). Den prickade linjen är målformen. Mätaren visar hur lik krukan är, och Klar
// skickar den vidare till glaseringen. Allt sker med ett finger, och leran är förlåtande (den jämnar ut sig lite).
import { ui, btn, txt, wrap, fit, meter, toast, plank, ICONS, INK, INK_SOFT, GOLD, GOLD_INK, OK_INK, BAD_INK, PAPER, TEAL, WOOD_TXT, BIG, SMALL } from '../ui.js';
import { workshopBg, drawWheel, drawAt, stars as drawStars } from '../art.js';
import { potCanvasLive, HW, RH, targetProf, throwQuality, miniPot, potSize } from '../pottery.js';
import { FORM, VILLAGER, starsFor } from '../data.js';
import { drawHud, hudClick } from '../hud.js';
import { hint, drawClemmie } from '../clemmie.js';
import { orderText } from './verkstad.js';
import { play, loop } from '../sound.js';
import { t } from '../i18n.js';

const SC = 2, CX = 172, BASE = 176;     // krukan ritas i storlek 2 (egna bildpunkter), mitten och skivans ovansida

export function makeDreja(G) {
  const s = G.ensureSave();
  const work = G.work;
  if (!work?.pot) { G.goto('verkstad'); return { name: 'dreja', draw() {} }; }
  const f = FORM[work.pot.form], target = targetProf(f);
  const order = s.orders.find((o) => o.id === work.order) || null;
  let prof = target.map(() => 0.5), tm = 0, touch = null, worked = 0, msg = '', msgT = 0, spin = 0;
  const say = (m) => { msg = m; msgT = 2.4; };
  loop('drej', 0.32);

  function rowAt(y) { return (BASE - y) / (RH * SC) - 0.5; }
  // målformens radie på en höjd mellan två rader
  function targetAt(row) {
    const r = Math.max(0, Math.min(f.rows - 1, row)), i0 = Math.floor(r), i1 = Math.min(f.rows - 1, i0 + 1);
    return target[i0] + (target[i1] - target[i0]) * (r - i0);
  }
  // Rapporten 18 dec (m1): förut drogs alla grannrader mot fingrets radie, så krukans kurva plattades till och ingen form
  // kunde nå tre stjärnor (bäst 49–84 %). Nu går varje rad mot sitt eget mål plus fingrets avvikelse från linjen där
  // fingret är: följer man linjen exakt blir krukan exakt, och 100 % går att nå.
  function shape(dt) {
    if (!touch) return;
    const row = rowAt(touch.y), rad = Math.min(1, Math.max(0.05, Math.abs(touch.x - CX) / (HW * SC)));
    if (row < -1.5 || row > f.rows + 1.5) return;
    const off = rad - targetAt(row);
    let moved = 0;
    for (let i = 0; i < prof.length; i++) {
      const w = Math.exp(-((i - row) ** 2) / (2 * 1.15 ** 2));
      if (w < 0.02) continue;
      const goal = Math.max(0.05, Math.min(1, target[i] + off));
      const k = Math.min(1, dt * 9 * w), d = (goal - prof[i]) * k;
      prof[i] += d; moved += Math.abs(d);
    }
    worked += moved;
    if (moved > 0.002) spin = Math.min(1, spin + dt * 4);
  }
  function smooth(dt) {
    // våt lera: ojämnheter jämnar ut sig lite. Det är avvikelsen från målformen som jämnas ut, inte formen själv,
    // annars drar utjämningen bort krukans kurva (m1)
    const k = Math.min(1, dt * 0.8), dv = prof.map((x, i) => x - target[i]);
    for (let i = 1; i < dv.length - 1; i++) prof[i] += ((dv[i - 1] + dv[i + 1]) / 2 - dv[i]) * k * 0.5;
  }
  const quality = () => throwQuality(prof, target);
  function done() {
    if (worked < 0.4) { play('fel'); say(t('Forma leran först - dra fingret mot den')); return; }
    const q = quality();
    work.pot.prof = prof.map((x) => Math.round(x * 100) / 100);
    work.pot.qThrow = q;
    s.throwDemo = (s.throwDemo || 0) + 1;   // fingret som visar (u3) syns de tre första gångerna
    G.st8(s.fires === 0 ? 'dreja_forsta' : 'dreja');
    loop('drej', 0); play('ok');
    G.persist();
    G.goto('glasyr');
  }
  function cancel() {
    // tillbaka: leran läggs tillbaka i säcken
    s.clay += f.clay; G.work = null; G.persist(); loop('drej', 0); play('click'); G.goto('verkstad');
  }

  return {
    name: 'dreja',
    update(dt) {
      tm += dt; if (msgT > 0) msgT -= dt;
      shape(dt); smooth(dt);
      spin = Math.max(0.35, spin - dt * 0.6);
      if (touch && Math.random() < dt * 6) play('lera');
    },
    draw(ctx) {
      ctx.drawImage(workshopBg(), 0, 0);
      ctx.fillStyle = 'rgba(30,22,18,.35)'; ctx.fillRect(0, 18, 384, 198);
      drawHud(ctx, s, G, { pause: true });
      drawWheel(ctx, CX, BASE + 4, 62, tm, 1.2 + spin * 1.4);
      // krukan, ritad i sin egen storlek (en bildpunkt = en spelpixel)
      const img = potCanvasLive(f.id, prof, '', false, SC), ps = potSize(f.id, prof, SC);
      ctx.drawImage(img, ps.left(CX), ps.top(BASE));
      // målformen: prickad linje på båda sidor
      ctx.fillStyle = '#fff8ec';
      for (let y = 0; y < f.rows * RH * SC; y += 3) {
        const row = y / (RH * SC) - 0.5, i0 = Math.max(0, Math.min(f.rows - 1, Math.floor(row))), i1 = Math.min(f.rows - 1, i0 + 1);
        const r = (target[i0] + (target[i1] - target[i0]) * Math.max(0, Math.min(1, row - i0))) * HW * SC;
        ctx.fillRect(Math.round(CX - r) - 1, BASE - y, 2, 1); ctx.fillRect(Math.round(CX + r) - 1, BASE - y, 2, 1);
      }
      // u3: de tre första gångerna drar ett finger längs linjen tills spelaren själv börjar forma
      if (!touch && worked < 0.05 && (s.throwDemo || 0) < 3) {
        const ph = (tm % 2.6) / 2.2;
        if (ph <= 1) {
          const h = f.rows * RH * SC, y = ph * h, row = y / (RH * SC) - 0.5, r = targetAt(row) * HW * SC;
          ctx.drawImage(ICONS.peka, Math.round(CX + r) - 1, Math.round(BASE - y) - 1);
        }
      }
      // fingret
      if (touch) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(touch.x - 2, touch.y - 2, 5, 5); ctx.fillStyle = INK; ctx.fillRect(touch.x, touch.y, 1, 1); }
      // panelen till höger: beställningen, likheten och knapparna
      const px = 262, py = 24;
      ctx.drawImage(plank(118, 154), px, py);
      txt(ctx, t(f.name), px + 18, py + 6, GOLD, { font: BIG, shadow: '#56321e' });
      if (order) {
        const v = VILLAGER[order.who];
        txt(ctx, t('Till {0}:', t(v.name)), px + 8, py + 23, INK_SOFT);
        wrap(orderText(order), 84).slice(0, 2).forEach((l, j) => txt(ctx, l, px + 8, py + 31 + j * 7, INK));
        const ic = miniPot(order.form, order.glaze, order.accent); ctx.drawImage(ic, px + 118 - ic.width - 7, py + 22);
      } else txt(ctx, t('Fri drejning'), px + 8, py + 23, INK_SOFT);
      const q = quality();
      txt(ctx, t('Likhet'), px + 8, py + 54, INK);
      txt(ctx, Math.round(q * 100) + ' %', px + 110, py + 52, q >= 0.85 ? OK_INK : q >= 0.6 ? GOLD_INK : BAD_INK, { align: 'right', font: BIG });
      meter(ctx, px + 8, py + 62, 102, 5, q, { col: q >= 0.85 ? '#67a63e' : q >= 0.6 ? '#f6d050' : '#e8604c' });
      drawStars(ctx, px + 8, py + 72, starsFor(q));
      btn(ctx, 'klar', px + 8, py + 88, 102, 24, t('Klar'), { style: 'main', font: BIG, icon: ICONS.check });
      btn(ctx, 'om', px + 8, py + 116, 49, 16, t('Forma om'), { style: 'clay', font: SMALL });
      btn(ctx, 'tillbaka', px + 61, py + 116, 49, 16, t('Tillbaka'), { style: 'wood', font: SMALL, icon: ICONS.back });
      txt(ctx, t('{0} lera', f.clay), px + 8, py + 139, INK_SOFT);
      const h0 = hint(s, 'dreja');
      if (h0) drawClemmie(ctx, 40, 212, tm, h0, 120);
      else txt(ctx, t('Dra fingret mot leran'), 8, 28, PAPER, { shadow: '#56321e' });
      if (msg && msgT > 0) toast(ctx, msg, 172, 30);
    },
    down(x, y) { if (x < 258) touch = { x, y }; },
    move(x, y) { if (touch) touch = { x: Math.min(256, x), y }; },
    up() { touch = null; },
    click(r) {
      if (r.id === 'hud:pause') { G.menus.show('pause'); return; }
      if (hudClick(G, r)) return;
      if (r.id === 'klar') done();
      else if (r.id === 'om') { prof = target.map(() => 0.5); worked = 0; play('lera'); }
      else if (r.id === 'tillbaka') cancel();
    },
    key(code) { if (code === 'Enter') done(); if (code === 'Escape') G.menus.show('pause'); },
    // guiden (js/guide.js): var krukan står, hur mycket spelaren format och hur lik den är
    get _guide() { return { rect: [CX - 42, BASE - f.rows * RH * SC - 2, 84, f.rows * RH * SC + 4], worked, q: quality() }; },
    _debug: { get prof() { return prof; }, set prof(v) { prof = v; }, target, quality, done, setWorked(v) { worked = v; } },
  };
}
