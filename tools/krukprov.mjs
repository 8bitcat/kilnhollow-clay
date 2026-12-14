// Krukprov: ritar alla former i stor skala – lera, obränd glasyr (helt täckt och med rand) och bränd – till
// shots/krukprov.png, så att utseendet kan bedömas utan att spela fram till varje form.
//   node tools/krukprov.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const srv = await startServer(0); const PORT = srv.address().port;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1500, height: 1180 } });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
await p.goto(`http://127.0.0.1:${PORT}/tools/krukprov.html`);
await p.waitForFunction(() => window.__klar === true, null, { timeout: 15000 }).catch(() => errs.push('ritades inte klart'));
await p.screenshot({ path: 'shots/krukprov.png' });
console.log(errs.length ? 'FEL: ' + errs.join('\n') : 'ok shots/krukprov.png');
await b.close(); srv.close();
