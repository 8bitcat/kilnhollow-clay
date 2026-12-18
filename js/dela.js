// s4 (rapporten 18 dec): dela din kruka som bild. Krukan står på en hylla framför verkstadens fönster med texten
// «Gjord i Kilnhollow» och stjärnorna. Bilden ritas i spelets egna pixlar (120×120) och förstoras 8 gånger utan
// utjämning till 960×960, så att pixelstorleken är densamma överallt. Delas med telefonens delningsruta (Web Share med
// fil i WKWebView), annars delas länken som förut.
import { workshopBg, shelfBoard, drawStanding, stars } from './art.js';
import { potSprite } from './pottery.js';
import { txt, tw, band, GOLD, PAPER, BIG, SMALL } from './ui.js';
import { FORM, GLAZE, starsFor } from './data.js';
import { t } from './i18n.js';
import { APP_STORE_ID } from './config.js';

const S = 120, K = 8;
const url = () => `https://apps.apple.com/app/id${APP_STORE_ID}`;

export function potPicture(pot) {
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.drawImage(workshopBg(), -130, -14);                       // fönstret och väggen bakom
  x.fillStyle = 'rgba(42,28,30,.18)'; x.fillRect(0, 0, S, S);
  shelfBoard(x, 14, 96, 92);
  drawStanding(x, potSprite(pot, true), 60, 95);
  const top = t('Gjord i Kilnhollow'), f = tw(top, BIG) <= S - 16 ? BIG : SMALL, w = tw(top, f) + 14;
  band(x, (S - w) >> 1, 4, w, 14);
  txt(x, top, S >> 1, f === BIG ? 7 : 8, GOLD, { font: f, align: 'center', shadow: '#56321e' });
  const name = GLAZE[pot.main] ? t('{0} {1}', t(GLAZE[pot.main].name), t(FORM[pot.form].name).toLowerCase()) : t(FORM[pot.form].name);   // som på lapparna
  const nw = tw(name) + 10;
  band(x, (S - nw) >> 1, 103, nw, 9);
  txt(x, name, S >> 1, 105, PAPER, { align: 'center', shadow: '#56321e' });
  stars(x, 4, 22, starsFor(pot.q || 0));
  const big = document.createElement('canvas'); big.width = S * K; big.height = S * K;
  const b = big.getContext('2d'); b.imageSmoothingEnabled = false;
  b.drawImage(c, 0, 0, S * K, S * K);
  return big;
}

// → 'delad' | 'sparad' | 'kopierad' | 'avbruten'
export async function sharePot(pot) {
  const big = potPicture(pot);
  const text = t('Min kruka från Kilnhollow: Clay & Kiln') + ' ' + url();
  try {
    const blob = await new Promise((r) => big.toBlob(r, 'image/png'));
    const file = blob && new File([blob], 'kilnhollow.png', { type: 'image/png' });
    if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return 'delad'; }
    if (file && !window.Capacitor?.isNativePlatform?.()) {
      // webben utan delning: spara bilden
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kilnhollow.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      return 'sparad';
    }
  } catch (e) { if (e?.name === 'AbortError') return 'avbruten'; }
  if (window.flerspel8) return window.flerspel8.dela({ id: APP_STORE_ID, titel: 'Kilnhollow: Clay & Kiln', text: t('Min kruka från Kilnhollow: Clay & Kiln') });
  return 'avbruten';
}
