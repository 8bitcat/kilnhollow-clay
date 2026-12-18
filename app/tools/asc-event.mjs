// Händelser i App Store (In-App Events) för Kilnhollow: Clay & Kiln via API (kopierad från Cafe Tycoons verktyg 2026-12-15,
// bonus 11 i «Bygg om och skicka in»). Händelsen: Vintermarknaden i Kilnhollow (19 dec – 6 jan).
// Nyckeln (94H7H2CY53, App Manager) läses bara för att signera anropen – skrivs aldrig ut. Högst ett anrop per sekund,
// 60 s paus vid 429 och tornets gemensamma paus (D:/GamesProjects/_lock/asc-paus.json), eftersom nyckeln delas.
//   node app/tools/asc-event.mjs lage                                   händelserna och deras läge
//   node app/tools/asc-event.mjs skapa vintermarknad                    skapa/uppdatera händelsen, texterna och tiderna
//   node app/tools/asc-event.mjs bilder vintermarknad app/store/event/vintermarknad   kortet (kort.jpg 1920×1080) och sidan (sida.jpg 1080×1920)
//   node app/tools/asc-event.mjs skicka vintermarknad                   skicka händelsen till App Review
// Bilderna görs med tools/event-bilder.mjs (ingen text i bilden, samma på alla språk).
// I spelet: js/handelse.js (Vintermarknaden 19 dec – 6 jan, datumen hämtas från kilnclay.8bitcat.io/handelse; vintergåva, vinteruppdrag, seladon).
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846880461';   // Kilnhollow: Clay & Kiln
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
let senast = 0;
async function call(method, p, body, forsok = 0) {
  for (;;) {   // tornets gemensamma paus
    let till = 0; try { till = JSON.parse(fs.readFileSync('D:/GamesProjects/_lock/asc-paus.json', 'utf8')).till || 0; } catch { /* ingen paus */ }
    if (Date.now() >= till) break;
    await new Promise((res) => setTimeout(res, Math.min(till - Date.now() + 1000, 60000)));
  }
  const vanta = senast + 1000 - Date.now(); if (vanta > 0) await new Promise((res) => setTimeout(res, vanta));
  senast = Date.now();
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 429 && forsok < 20) { console.log('ASC 429 – väntar 60 s'); await new Promise((res) => setTimeout(res, 60000)); return call(method, p, body, forsok + 1); }
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; } };

// appens språk i App Store Connect
const LOC = { sv: 'sv', en: 'en-US', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it', pt: 'pt-BR', nl: 'nl-NL', nb: 'no', da: 'da', fi: 'fi', pl: 'pl', tr: 'tr', id: 'id', cs: 'cs' };
const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : null; };
// text per språk: [namn ≤30, kort ≤50, lång ≤120] – Apple tillåter inga emojier. Namnet = spelets egen text (js/handelse.js).
// Tider: hela Vintermarknaden i svensk tid (19 dec 00:00 – 6 jan 23:59). Publiceras så tidigt Apple tillåter
// (högst 14 dagar före start), men aldrig bakåt i tiden.
const EV_START = '2026-12-18T23:00:00Z', EV_SLUT = '2027-01-06T22:59:00Z';
const publicera = () => {
  const tidigast = new Date(new Date(EV_START).getTime() - 14 * 864e5), nu = new Date(Math.ceil((Date.now() + 15 * 60000) / 36e5) * 36e5);
  return (nu > tidigast ? nu : tidigast).toISOString().replace('.000', '');
};
export const EVENTS = {
  vintermarknad: {
    ref: 'Vintermarknaden (19 dec – 6 jan)', lank: 'https://apps.apple.com/app/id6846880461',   // Apple kräver länk vid inskick; 1.0 saknar URL-schema → appens sida (byt till kilnclay:// i 1.1) badge: 'SPECIAL_EVENT', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: publicera(), start: EV_START, slut: EV_SLUT,
    text: {
      sv: ['Vintermarknaden', 'Snö i byn, en gåva och ett uppdrag varje dag', 'Det snöar i Kilnhollow. Ta vintergåvan, lämna tre krukor om dagen och få seladonglasyren efter fem dagar.'],
      en: ['Winter Market', 'Snow in the village, a gift and a task every day', 'It is snowing in Kilnhollow. Take the winter gift, deliver three pots a day and earn the celadon glaze after five days.'],
      de: ['Wintermarkt', 'Schnee im Dorf, täglich Geschenk und Aufgabe', 'Es schneit in Kilnhollow. Hol das Wintergeschenk, liefere täglich drei Töpfe und erhalte nach fünf Tagen Seladonglasur.'],
      fr: ["Marché d'hiver", 'Neige au village, un cadeau et une quête par jour', "Il neige à Kilnhollow. Prends le cadeau d'hiver, livre trois pots par jour et gagne l'émail céladon après cinq jours."],
      es: ['Mercado de invierno', 'Nieve en el pueblo, regalo y tarea cada día', 'Nieva en Kilnhollow. Recoge el regalo de invierno, entrega tres vasijas al día y gana el esmalte celadón en cinco días.'],
      it: ["Mercato d'inverno", 'Neve nel villaggio, un dono e un compito al giorno', "Nevica a Kilnhollow. Prendi il dono d'inverno, consegna tre vasi al giorno e ottieni lo smalto celadon in cinque giorni."],
      pt: ['Feira de Inverno', 'Neve na vila, um presente e uma tarefa por dia', 'Neva em Kilnhollow. Pegue o presente de inverno, entregue três vasos por dia e ganhe o esmalte celadon em cinco dias.'],
      nl: ['Wintermarkt', 'Sneeuw in het dorp, elke dag een cadeau en taak', 'Het sneeuwt in Kilnhollow. Pak het wintercadeau, lever drie potten per dag en verdien na vijf dagen het seladonglazuur.'],
      nb: ['Vintermarkedet', 'Snø i landsbyen, en gave og et oppdrag hver dag', 'Det snør i Kilnhollow. Ta vintergaven, lever tre krukker om dagen og få seladonglasuren etter fem dager.'],
      da: ['Vintermarkedet', 'Sne i landsbyen, en gave og en opgave hver dag', 'Det sner i Kilnhollow. Tag vintergaven, aflever tre krukker om dagen og få seladonglasuren efter fem dage.'],
      fi: ['Talvimarkkinat', 'Lunta kylässä, lahja ja tehtävä joka päivä', 'Kilnhollowissa sataa lunta. Ota talvilahja, toimita kolme ruukkua päivässä ja saat seladonlasitteen viidessä päivässä.'],
      pl: ['Zimowy jarmark', 'Śnieg w wiosce, prezent i zadanie każdego dnia', 'W Kilnhollow pada śnieg. Odbierz zimowy prezent, oddawaj trzy garnki dziennie i zdobądź szkliwo seladonowe w pięć dni.'],
      tr: ['Kış Pazarı', 'Köyde kar, her gün bir hediye ve bir görev', "Kilnhollow'a kar yağıyor. Kış hediyesini al, günde üç çömlek teslim et ve beş gün sonra seladon sırını kazan."],
      id: ['Pasar Musim Dingin', 'Salju di desa, hadiah dan tugas setiap hari', 'Salju turun di Kilnhollow. Ambil hadiah musim dingin, antar tiga pot sehari, dan raih glasir seladon setelah lima hari.'],
      cs: ['Zimní trh', 'Sníh ve vesnici, každý den dárek a úkol', 'V Kilnhollow sněží. Vyzvedni si zimní dárek, doruč tři hrnce denně a po pěti dnech získej seladonovou glazuru.'],
    },
  },
};
for (const [id, E] of Object.entries(EVENTS)) for (const [l, [a, b, c]] of Object.entries(E.text)) {
  if ([...a].length > 30 || [...b].length > 50 || [...c].length > 120) throw new Error(`${id} ${l}: för lång text (${[...a].length}/${[...b].length}/${[...c].length})`);
}
// inga emojier (Apple) och högst 31 dagar
for (const [id, E] of Object.entries(EVENTS)) {
  if (/\p{Extended_Pictographic}/u.test(JSON.stringify(E.text))) throw new Error(`${id}: emojier i texten`);
  if (E.start && (new Date(E.slut) - new Date(E.start)) / 864e5 > 31) throw new Error(`${id}: längre än 31 dagar`);
}
const finns = async () => alla(`/v1/apps/${APP}/appEvents?limit=50`);
const [cmd, a1, a2] = argv;
if (cmd === 'lage') {
  const evs = await finns();
  if (!evs.length) console.log('inga händelser i App Store Connect');
  for (const s of await alla(`/v1/reviewSubmissions?filter[app]=${APP}&filter[state]=READY_FOR_REVIEW,WAITING_FOR_REVIEW,IN_REVIEW,UNRESOLVED_ISSUES&limit=20`)) {
    console.log(`inskick ${s.id} ${s.attributes.state} ${s.attributes.submittedDate || ''}`);
  }
  for (const e of evs) {
    console.log(e.id, e.attributes.referenceName, e.attributes.eventState, e.attributes.badge);
    // bildernas läge per språk (COMPLETE = klar hos Apple)
    const lage = {};
    for (const l of await alla(`/v1/appEvents/${e.id}/localizations?limit=50`)) {
      for (const s of await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`)) {
        const k = `${s.attributes.appEventAssetType} ${s.attributes.assetDeliveryState?.state}`;
        (lage[k] ||= []).push(l.attributes.locale);
      }
    }
    for (const [k, v] of Object.entries(lage)) console.log(`  ${k}: ${v.length} (${v.join(' ')})`);
  }
}
if (cmd === 'skapa') {
  // bara länderna där appen finns (Kina m.fl. är otillgängliga och ska inte få händelsen heller)
  const tillg = (await get(`/v1/apps/${APP}/appAvailabilityV2`)).data;
  const terr = (await alla(`/v2/appAvailabilities/${tillg.id}/territoryAvailabilities?limit=200&include=territory`))
    .filter((t) => t.attributes.available).map((t) => t.relationships?.territory?.data?.id).filter(Boolean);
  if (terr.length < 10) throw new Error(`för få länder (${terr.length}) – kolla tillgängligheten`);
  console.log(`länder: ${terr.length}${terr.includes('CHN') ? ' (MED Kina)' : ' (utan Kina)'}`);
  const har = await finns();
  if (a1 && !EVENTS[a1]) throw new Error(`okänd händelse: ${a1}`);
  for (const [id, E] of Object.entries(EVENTS).filter(([id]) => !a1 || id === a1)) {
    let ev = har.find((x) => x.attributes.referenceName === E.ref);
    const attrs = { referenceName: E.ref, ...(E.lank ? { deepLink: E.lank } : {}), badge: E.badge, primaryLocale: 'en-US', priority: E.priority, purpose: E.purpose, purchaseRequirement: 'NO_COST_ASSOCIATED',
      territorySchedules: [{ territories: terr, publishStart: E.publish, eventStart: E.start, eventEnd: E.slut }] };
    await steg(`händelse ${id}`, async () => {
      if (ev) { await call('PATCH', `/v1/appEvents/${ev.id}`, { data: { type: 'appEvents', id: ev.id, attributes: attrs } }); return `uppdaterad ${ev.id}`; }
      ev = (await call('POST', '/v1/appEvents', { data: { type: 'appEvents', attributes: attrs, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      return `skapad ${ev.id}`;
    });
    // Apple hoppar tyst över badge, priority och purpose när de kommer tillsammans med territorySchedules (18 dec): egen PATCH
    if (ev) await steg(`  ${id} märke och prio`, async () => { await call('PATCH', `/v1/appEvents/${ev.id}`, { data: { type: 'appEvents', id: ev.id, attributes: { badge: E.badge, priority: E.priority, purpose: E.purpose, ...(E.lank ? { deepLink: E.lank } : {}) } } }); return E.badge; });
    if (!ev) continue;
    const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
    for (const [l, [name, shortDescription, longDescription]] of Object.entries(E.text)) {
      const locale = LOC[l], f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${id} ${locale}`, async () => {
        if (f) { await call('PATCH', `/v1/appEventLocalizations/${f.id}`, { data: { type: 'appEventLocalizations', id: f.id, attributes: { name, shortDescription, longDescription } } }); return 'uppdaterad'; }
        await call('POST', '/v1/appEventLocalizations', { data: { type: 'appEventLocalizations', attributes: { locale, name, shortDescription, longDescription }, relationships: { appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
        return 'ny';
      });
    }
  }
}
if (cmd === 'bilder') {
  const E = EVENTS[a1], mapp = a2;
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte – kör skapa först');
  const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
  for (const l of lok) {
    for (const [typ, fil] of [['EVENT_CARD', 'kort.jpg'], ['EVENT_DETAILS_PAGE', 'sida.jpg']]) {
      const loc = l.attributes.locale, egen = path.join(mapp, loc, fil), fall = path.join(mapp, fil);
      const f = fs.existsSync(egen) ? egen : fall;
      await steg(`  ${a1} ${loc} ${typ}`, async () => {
        const gamla = await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`);
        for (const g of gamla.filter((x) => x.attributes.appEventAssetType === typ)) await call('DELETE', `/v1/appEventScreenshots/${g.id}`);
        const buf = fs.readFileSync(f);
        const res = (await call('POST', '/v1/appEventScreenshots', { data: { type: 'appEventScreenshots', attributes: { fileName: path.basename(f), fileSize: buf.length, appEventAssetType: typ }, relationships: { appEventLocalization: { data: { type: 'appEventLocalizations', id: l.id } } } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/appEventScreenshots/${res.id}`, { data: { type: 'appEventScreenshots', id: res.id, attributes: { uploaded: true } } });
        return path.relative(mapp, f);
      });
    }
  }
}
if (cmd === 'skicka') {
  const E = EVENTS[a1];
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte');
  await steg(`${a1} → App Review`, async () => {
    // ett osänt utkast som redan har händelsen, eller ett tomt (ett tidigare försök stoppades): skicka det i stället
    // för att skapa ett nytt – ett kvarlämnat utkast skulle annars stoppa nästa inskick av appversionen
    const utkast = (await alla(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&limit=50`));
    for (const r of utkast) {
      const items = await alla(`/v1/reviewSubmissions/${r.id}/items?include=appEvent&limit=50`);
      const har = items.some((i) => i.relationships?.appEvent?.data?.id === ev.id);
      if (!har && items.length) continue;   // någon annans utkast (t.ex. appversionen) – rör inte
      if (!har) await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: r.id } }, appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
      await call('PATCH', `/v1/reviewSubmissions/${r.id}`, { data: { type: 'reviewSubmissions', id: r.id, attributes: { submitted: true } } });
      return `inskickad (${r.id}, utkastet från förra försöket)`;
    }
    const sub = await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } });
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.data.id } }, appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
    await call('PATCH', `/v1/reviewSubmissions/${sub.data.id}`, { data: { type: 'reviewSubmissions', id: sub.data.id, attributes: { submitted: true } } });
    return `inskickad (${sub.data.id})`;
  });
}
