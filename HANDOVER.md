# Överlämning – Kilnhollow: Clay & Kiln (2026-12-15)

App: io.eightbitcat.kilnclay · Apple ID 6846880461 · repo 8bitcat/kilnhollow-clay · Pages https://8bitcat.github.io/kilnhollow-clay/

## Läget nu
- **App Store:** version 1.0 (bygge 1) ligger hos Apple (inskick 6186b504, AFTER_APPROVAL). Den ska inte dras tillbaka.
- **Självuppdatering (OTA):** 1.0.3 (dela + Fler spel) gick ut på Pages. Efter det har en annan session släppt 1.0.4
  (09e6645, «15 språk och vintermarknaden»). Den bygger på 1.0.3 och har därför dela och Fler spel med. Den sessionen äger
  1.1-arbetet (språk, vintermarknaden, Game Center) och skriver sin egen överlämning för det.
- **Paus 15 dec 22:25 (flytt till C:):** dela-uppdraget i det här fönstret var klart före pausen. Inget pågår och inga vakter körs.

## Klart i det här fönstret (Kontrolltornet «Dela + Fler spel»)
- «Tipsa en vän» (EN «Tell a friend») i Fler spel-rutan delar `https://apps.apple.com/app/id6846880461` med flerspel8.dela
  (navigator.share i WKWebView, annars kopieras länken). `js/flerspel8.js` är en oförändrad kopia av appar-8bitcat/klient.
- Fler spel läser https://appar.8bitcat.io/flerspel (31 spel 15 dec, Apples ikoner, sidor om 12, utan appen själv). Den inbyggda
  listan `MORE` i js/menus.js är bara reserv utan nät.
- Integritetssidan nämner appar.8bitcat.io och Tipsa en vän.
- Tornet (appstore-oversikt-4e) har kvitterat.

## Väntar
- **Apple:** granskningen av 1.0. Inget att göra när den godkänns: OTA 1.0.3 når appen av sig själv.
- **Byggkön / grafikkortet:** inget från det här fönstret. (AI-ljuden, job-000032, sköts av sin egen kedja och kommer via OTA.)

## Nästa steg (när fönstret väcks)
- Ingenting krävs. Vid nästa App Store-version: ta nya butiksbilder i Drömgården-stilen (butiken visar gamla stilen, se BESLUT.md 2026-12-15).
- Vill man ha delningsrutan via @capacitor/share i stället för navigator.share krävs ett nytt bygge. Det behövs inte nu.

## Öppna frågor
- Inga. Risken med 4.3 (två Kilnhollow-appar från samma konto) står i BESLUT.md och är redan nämnd för Carl.

## Bevis
- Commits: a9b539d (feat dela + Fler spel), 9613fd7 (release 1.0.3, tagg v1.0.3), 8c02d4b (BESLUT), ffbc028 (integritet).
- Prov: `node tools/dela-prov.mjs` → «allt ok» (delning, kopiering, levande lista, reserv utan nät, inga JS-fel).
  Skärmbilder: shots/dela-1-flerspel.png … dela-4-offline.png (ignoreras av git).
- Obs: gh står på carlpalsson. Pusha till 8bitcat-repot med
  `git -c http.https://github.com/.extraheader="Authorization: Basic <base64 x-access-token:$(gh auth token --user 8bitcat)>" push`,
  utan att byta konto.
