# Överlämning – Kilnhollow: Clay & Kiln (2026-12-15, pausad av tornet 22:25 för flytten till C:)

App: io.eightbitcat.kilnclay · Apple ID 6846880461 · repo 8bitcat/kilnhollow-clay · Pages https://8bitcat.github.io/kilnhollow-clay/
Pågående uppdrag: Kontrolltornet «Bygg om och skicka in» (D:\GamesProjects\kontrolltorn\app\data\start-1797363966050.txt):
15 språk, händelse + In-App Event, Game Center, PPO. Carls ja gäller: bygge via BYGGKO, TestFlight och inskick med
AFTER_APPROVAL utan att fråga (stanna bara vid ny kostnad eller prisändring på ett köp som redan är ute).

## Läget nu
- **16 dec: OTA 1.0.5 «Ljudet spelas nu på iPhone»** (2bc8903, tagg v1.0.5) är ute på Pages, sha kontrollerad. Ljudet
  laddades inte på iPhone (status 0 från Capacitor). Prov: `node tools/ljud-status0-prov.mjs`. Bygge 1.1 får rättningen automatiskt.
  Guidens 1c-ändring (punkt 2 nedan) släpps därför som OTA 1.0.6, inte 1.0.5.
- **App Store:** 1.0 (bygge 1) är READY_FOR_SALE (koll 15 dec). Version 1.1 finns INTE i ASC än.
- **OTA 1.0.4** (15 språk + vintermarknaden, bygger på 1.0.3 med dela/Fler spel/AI-ljud) är ute på Pages:
  version.json säger 1.0.4 (09e6645, tagg v1.0.4). 1.0-appen byter till den vid nästa start.
- **Servern** kilnclay.8bitcat.io är driftsatt: `GET /handelse` → vinter26 19/12–6/1, pushtexter på 15 språk.
- Inget pågår: inga bakgrundsprocesser, vakter eller köplatser (BYGGKO/KO) från det här fönstret.

## Klart (per punkt i uppdraget)
- **15 språk (grund 0):** motorn från Cafe Tycoon 1.2 (js/i18n.js, js/i18n/<id>.js), språktavlan i Inställningar, hake/ring
  för tjeckiskan i pixeltypsnittet. Alla 253 texter på de fr es it pt nl nb da fi pl tr id cs. Butikstexter app/appstore-<id>.md,
  köpen app/store/iap-sprak/, Game Center-texter i app/gamecenter.json (källa app/gc-sprak/). `node tools/i18n-sprak.mjs`
  → SPRÅKEN GODKÄNDA. asc-app.mjs och asc-iap.mjs läser de 13 språken. I spelet via OTA 1.0.4; butikstexterna är INTE
  uppladdade (läggs på 1.1).
- **Händelse i spelet (bonus 11):** js/handelse.js «Vintermarknaden»: snö på start och torget, vintergåva (+40 mynt, +8 lera),
  vinteruppdrag (3 krukor → +80 mynt, +2 stjärnor), 5 dagar → seladonglasyren. Datum från servern (G4).
  Prov: `node tools/vinter-prov.mjs [språk]` → allt ok (sv, cs, fi).
- **In-App Event:** app/tools/asc-event.mjs `vintermarknad` (15 språk, inom Apples gränser), bilder utan text i
  app/store/event/vintermarknad/ (tools/event-bilder.mjs). INTE skapad i ASC än.
- **Game Center (bonus 12):** js/gamecenter.js (no-op på webben), plugin app/plugins/kiln-gamecenter, entitlement
  com.apple.developer.game-center, ios-linux (forbered.sh, asc-xtool.mjs slår på GAME_CENTER och byter profil,
  mall/Package.swift, XtoolPluginer.swift), pokalknapp på startskärmen. 2 topplistor (kiln.krukor, kiln.stjarnor) och
  16 prestationer med bilder i app/gc/ (tools/gc-bilder.mjs), ASC-verktyg app/tools/asc-gamecenter.mjs.
  Kräver bygge 1.1. INTE skapat i ASC än.
- **PPO (bonus 13):** inte påbörjat. Verktyget finns inte i den här mappen. Tornet läser
  `/v1/apps/<id>/appStoreVersionExperimentsV2`, och D:\GamesProjects\_ppo-skapa.log visar att en annan app har gjort ett test
  (A/B med skärmbilder). Leta fram det verktyget och kopiera det.

## Nästa steg (i den här ordningen)
1. `cd app && npm install && npm run sync` – länkar kiln-gamecenter så att GameCenterPlugin hamnar i packageClassList
   (app/ios/App/App/capacitor.config.json). Höj appVersion i app/package.json till 1.1. Committa.
2. Gärna före bygget: grundregel 1c (guiden går vidare när spelaren trycker på den utpekade knappen, utan «Nästa»).
   Guiden i js/menus.js (GUIDE) har fortfarande Nästa-knappar. Släpp som OTA 1.0.5 och ta med i 1.1.
3. `node app/tools/asc-app.mjs nyversion --version 1.1`, sedan `info`, `version` (alla 15 språk) och `granskning`.
4. Nya skärmbilder i Drömgården-stilen per språk (tools/storebilder.mjs <språk>; Cafe Tycoon har tools/sprak-skarm.mjs),
   sedan `asc-app.mjs bilder`.
5. Köpens 13 nya språk till ASC med app/tools/asc-iap.mjs (befintliga köp, priserna ändras inte).
6. `node app/tools/asc-gamecenter.mjs allt`, sedan `version --version 1.1`.
7. Bygget: ställ dig i D:\GamesProjects\_lock\BYGGKO.md, bygg 1.1 (bygg.sh, se APPSTORE-AUTOMATION.md «Bygge hemma»)
   med vakt var 5:e minut. Kontrollera att profilen har game-center (asc-xtool.mjs skriver ut profilens entitlements).
8. När bygget är VALID: `node app/tools/asc-testflight.mjs --bundle io.eightbitcat.kilnclay` (IN_BETA_TESTING och Carl
   ACCEPTED/INSTALLED).
9. inskickskoll.py och APPLE-FEL.md (bl.a. en Game Center-bild per språk, rad 55). Sedan `asc-app.mjs bygge`,
   `asc-gamecenter.mjs inskick --version 1.1` och `asc-app.mjs skicka` (AFTER_APPROVAL).
10. In-App Event (kan göras direkt, 1.0 är ute; publiceras högst 14 dagar före 19 dec):
    `node app/tools/asc-event.mjs skapa vintermarknad`,
    `bilder vintermarknad app/store/event/vintermarknad` och `skicka vintermarknad`.
11. PPO: ett skärmbildstest på den levande versionen. Det ska löpa minst 14 dagar.
12. Svara tornet (appstore-oversikt-…) med vad som gjordes per punkt och kör `klart.mjs` (typ regler/slappt).

## Öppna frågor
- Inga till Carl. Risken med 4.3 (två Kilnhollow-appar) står i BESLUT.md.

## Bevis
- Commits: 889a673 (motor, händelse och GC-kod), 74f9c8a (13 språk), 571253f (GC-bilder och verktyg),
  09e6645 (release 1.0.4, tagg v1.0.4), b1203f9 (BESLUT).
- Dela-uppdraget före det här: a9b539d, 9613fd7 (1.0.3), prov `node tools/dela-prov.mjs` → allt ok.
- Skärmbilder (ignoreras av git): shots/vinter-<sv|cs|fi>-*.png, shots/event-kort.jpg, shots/event-sida.jpg, shots/gc-bilder.png.
- Obs: gh står på carlpalsson. Pusha till 8bitcat-repot med
  `git -c http.https://github.com/.extraheader="Authorization: Basic <base64 x-access-token:$(gh auth token --user 8bitcat)>" push`,
  utan att byta konto.
