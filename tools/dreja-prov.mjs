// Prov för drejningen (rapporten 18 dec, m1): ett finger som följer den prickade linjen exakt ska kunna ge 100 % och
// tre stjärnor på alla former, och ett finger som ligger 3 punkter fel ska ge klart sämre. Anropar scenen direkt
// (down/move/update) med fasta steg, så att resultatet inte beror på datorns fart.
//   node tools/dreja-prov.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const srv = await startServer(0), PORT = srv.address().port, b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 844, height: 390 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
await p.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
await p.waitForFunction(() => window.__pp?.G?.scene);
const res = await p.evaluate(async () => {
  const G = window.__pp.G, D = await import('/js/data.js'), po = await import('/js/pottery.js');
  G.ensureSave(); G.menus.hide?.();
  const ut = {};
  for (const f of D.FORMS) {
    const r = {};
    for (const [namn, fel] of [['exakt', 0], ['3pt', 3]]) {
      G.work = { pot: { form: f.id }, order: null }; G.goto('dreja');
      const sc = window.__pp.G.scene, tgt = sc._debug.target, h = f.rows * po.RH * 2;
      const at = (y) => { const row = y / (po.RH * 2) - 0.5, i0 = Math.max(0, Math.min(f.rows - 1, Math.floor(row))), i1 = Math.min(f.rows - 1, i0 + 1); return tgt[i0] + (tgt[i1] - tgt[i0]) * Math.max(0, Math.min(1, row - i0)); };
      for (let pass = 0; pass < 4; pass++) {
        sc.down(172 + at(0) * po.HW * 2 + fel, 176);
        for (let k = 0; k <= 60; k++) { const y = (pass % 2 ? 1 - k / 60 : k / 60) * h; sc.move(172 + at(y) * po.HW * 2 + fel, 176 - y); sc.update(1 / 60); }
        sc.up();
      }
      for (let k = 0; k < 60; k++) sc.update(1 / 60);   // leran vilar en sekund
      r[namn] = Math.round(sc._debug.quality() * 100);
    }
    ut[f.id] = r;
  }
  return ut;
});
console.log(res);
const daliga = Object.entries(res).filter(([, r]) => r.exakt < 95 || r['3pt'] > r.exakt - 10);
console.log(errs.length ? 'FEL: ' + errs.join(' | ') : 'inga fel i konsolen', '\n', daliga.length ? 'UNDERKÄNT: ' + daliga.map((d) => d[0]).join(', ') : 'GODKÄNT: exakt ≥ 95 % och 3 punkter fel ger minst 10 % mindre');
await b.close(); srv.close(); process.exit(daliga.length || errs.length ? 1 : 0);
