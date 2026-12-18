# Beslut – Kilnhollow: Clay & Kiln (rekommenderat val, en rad per beslut)

- 2026-12-13 Carl: «skapa allt i en egen mapp med eget git repo». Den här mappen (kilnhollow-pottery-b) är en egen version av konceptet k-202612132026-4, byggd parallellt med sessionen «Kilnhollow Pottery» (kilnhollow-pottery-e2) som äger D:\GamesProjects\kilnhollow-pottery och ASC-appen «Kilnhollow Pottery» (io.eightbitcat.kilnhollow, 6846871117). Den mappen och den appen rörs aldrig härifrån.
- 2026-12-13 Namn och id: «Kilnhollow: Clay & Kiln», bundle io.eightbitcat.kilnclay, statistiknamn `kilnhollow-clay`, sparnycklar `kilnclay.*`, pushserver kilnclay.8bitcat.io, repo 8bitcat/kilnhollow-clay. Egen app i ASC, eftersom två kodbaser i samma app skulle blanda byggen i TestFlight.
- 2026-12-13 Risk: två nästan likadana appar i App Store kan avslås som spam (Apple 4.3). Målet för den här versionen är TestFlight. Bara en av de två bör skickas in till App Review – Carl väljer vilken efter att ha provat båda.
- 2026-12-13 Motorn: kopierad med `git archive` från Cafe Tycoon HEAD (bd78917), inte arbetsmappen (en annan session har osparade ändringar där). Kvar: canvas 384×216 med heltalsskala, pixeltypsnitten, köp (StoreKit 2), dagens belöning, notiser + push, betygsfrågan, Fler spel, stats8, självuppdatering. Kaféets scener, figurer och ekonomi är borttagna och skrivs nya.
- 2026-12-13 Utseende (grundregel 1): nytt formspråk – träbrickor med lersigill, jordfärgerna ur konceptet (#3a2620, #a8673f, #f1e2c8, #3f8f9a, #e6b84a), drejskiva, vedugn och bybor (igelkottar, kaniner, en mus som borgmästare, grävlingen Clemmie). All grafik ritas i koden som pixelkartor.
- 2026-12-14: ASC-appen «Kilnhollow: Clay & Kiln» skapad (Apple ID 6846880461, App ID AV3UF96SQR, io.eightbitcat.kilnclay) med
  en egen kopia av ny-app.mjs utan Codemagic. App ID:ts interna namn får inte innehålla «:» och «&» och tvättas därför.
- 2026-12-14: App Privacy = anonym statistik (PRODUCT_INTERACTION + DEVICE_ID, Analytics, inte kopplat). Ingen USER_ID-rad:
  den gällde Cafe Tycoons vänner, som inte finns här. Kompletterat samma dag (app/tools/apple-privacy.rb): DEVICE_ID även
  för App Functionality, eftersom pushkoden skickas till kilnclay.8bitcat.io för kom-tillbaka-notisen. Publicerat.
- 2026-12-14 07:10: Inskick nu i stället för att vänta på AI-ljuden (Carl via Kontrolltornet: «Gå vidare … vänta inte»).
  Rekommenderat val: 1.0 bygge 1 skickas med de egna syntljuden (kod i spelet, inget köpt). AI-ljuden (job-000032) kommer
  via OTA från Pages när GPU-kön når dem, utan nytt bygge.
- 2026-12-14: Köpen som i KONCEPT.md: keys $9.99, starter $2.99, raku $4.99, alla engångsköp, alla länder utom Kina.
- 2026-12-14: Pushservern kilnclay.8bitcat.io väcker sig med ett larm i Durable Object varje timme i stället för cron:
  Cloudflare-kontots gratisnivå har max 5 cron-scheman och de är upptagna. Uppgradering vore en ny kostnad, så den görs inte.
- 2026-12-14: Appikonen är en blå vas, en grön kruka och en ockra skål på en hylla framför tegelugnen (spelets egna krukor, 8×).
- 2026-12-14: Guiden (regeln om tutorial): 5 steg över verkstaden som pekar på tavlan, Dreja, ugnen, Torget och Krukbok/Bygg.
  Visas första gången, kan hoppas över, «Visa guiden» i inställningarna. Clemmies pratbubblor finns kvar som stöd.
- 2026-12-14: AI-ljuden (17 effekter + 2 låtar) står i grafikkortskön (job-000032, kc_kedja.sh). Version 1.0 byggs och skickas
  med spelets syntljud; ljudfilerna kommer sedan med självuppdateringen (app-paket på Pages) utan nytt App Store-bygge.
- 2026-12-14: Carl 13 dec «bygg och släpp till app store när du är klar» → inskick med AFTER_APPROVAL när bygget är VALID.
  Risken för 4.3 (två Kilnhollow-appar från samma konto, e2:s io.eightbitcat.kilnhollow) nämns för Carl i rapporten.
- 2026-12-15: Carl «följ denna grafiska stil med allting» (Drömgården-stilen) → all grafik omritad i kod: 1 bildpunkt = 1 spelpixel
  (inga x2-förstoringar), sel-out-kontur, varma ramper, markskuggor, pergament/träram-UI. Krukorna ritas i egen upplösning per skärm
  (k=2 drejskiva, 3 glasyr, 0,5 hylla). Skickas som OTA 1.0.2; butiksbilderna visar gamla stilen tills nästa version (appen ligger hos Apple).
- 2026-12-15 Kontrolltornet «Dela + Fler spel»: spelet hade ingen delning alls, så «Tipsa en vän» lades i Fler spel-rutan (rekommenderat val).
  Den delar https://apps.apple.com/app/id6846880461 med flerspel8.dela (kopierad oförändrad). @capacitor/share finns inte i 1.0-bygget,
  så iOS delningsruta kommer via navigator.share i WKWebView, och annars kopieras länken. Inget nytt bygge behövs → OTA 1.0.3.
  Fler spel läser appar.8bitcat.io/flerspel (31 spel 15 dec, sidor om 12); den inbyggda listan är reserv utan nät. Ingen CSP i
  index.html, så inget att lägga till där. Provat: tools/dela-prov.mjs. gh stod på carlpalsson → push med 8bitcats token för just
  den pushen (kontot byttes inte, andra sessioner använder det).
- 2026-12-15: AI-ljud (17 effekter + musik verkstad/torg, ACE-Step) valt på mått med kc_valj.py auto (verkstad=2, torg=1) och skickat som OTA 1.0.3. Musiksteget fick 8 GB minnestak i kc_kedja.sh efter att ha dödats vid 6 GB.
- 2026-12-15 Kontrolltornet «Bygg om och skicka in»: 15 språk med Cafe Tycoon 1.2:s motor; översättningarna gjordes av fyra agenter och kontrolleras med tools/i18n-sprak.mjs. Färg+form-ordningen ändrades där språket böjer färgen (it/pt/nl/fr/es/pl/id) – rekommenderat val för att slippa genusböjning.
- 2026-12-15 Händelsen: «Vintermarknaden» 19 dec–6 jan (samma datum som Cafe Tycoons julhändelse), slutbelöning seladon (en sällsynt glasyr som annars kostar 420 mynt på steg 3). Datumen styrs från servern. Språk + händelse släpptes som OTA 1.0.4 direkt, eftersom 1.0 är ute och de inte kräver nytt bygge.
- 2026-12-15 Game Center: topplistor på lämnade krukor och stjärnor (inte mynt, som köpet Mästarens nyckelknippa dubblar). Prestationerna för verkstadsstegen räknas på byggt steg (s.stage), inte på köpet. Kräver bygge 1.1.
- 2026-12-16 Ljudet på iPhone (Carl 15–16 dec, superprio): Capacitors filserver svarar ljudfiler med status 0, så sound.js
  kastade bort alla 19 ljudfiler och bara syntljudet hördes. Rättat (85bedad: status 0 godtas, tom fil ger reservljud) och
  släppt som OTA 1.0.5 «Ljudet spelas nu på iPhone» (2bc8903, tagg v1.0.5; Pages och sha256 845e3518… kontrollerade).
  OTA i stället för nytt bygge: 1.0 är ute med självuppdatering, och rättningen ligger bara i spelkoden. Prov:
  `node tools/ljud-status0-prov.mjs` (19/19 med status 0, 0/19 med koden före rättningen). Guidens 1c-ändring, som var
  tänkt som 1.0.5, blir 1.0.6.
- 2026-12-18 Apprapport (Kontrolltornet, rapport.md) klar: https://kingensdator.taildec823.ts.net/rapport/kilnhollow-pottery-b/
  – fem flikar, 36 förslag (u1–u6, m1–m7, a1–a8, s1–s8, p1–p7). Största fynden: guiden bryter regel 1c («Nästa»), ugnen har
  ingen knapp, 61 av 69 knappar under 44 pt, och ingen form kan nå 3 stjärnor på drejskivan (bästa möjliga 49–84 %). 0 köp, App Store-
  sidan har gamla bilderna (0 hämtningar av 9 sidvisningar). Carl 17 dec «genomför allt den kommer fram till» → alla förslag byggs;
  OTA där det går, resten (In-App Event, nya bilder, nytt köp, PPO) i 1.1. Likhetskoll mot kilnhollow-pottery före inskick (>30 % = stopp).
- 2026-12-18 p1 In-App Event «Vintermarknaden» (6849233654) skapad på 15 språk med kort och sida, inskickad till App Review
  (inskick 00648915…, WAITING_FOR_REVIEW). Apple kräver en djuplänk och 1.0 saknar URL-schema → länken är appens App Store-sida
  (rekommenderat val). badge/priority/purpose måste PATCH:as för sig, annars sparas de inte (verktyget rättat). Byt länk till kilnclay:// i 1.1.
- 2026-12-18 m1 Drejningen: varje lerrad går mot sitt eget mål plus fingrets avvikelse, och utjämningen jämnar bara ut
  avvikelsen. Exakt finger ger 100 % på alla sex former (förut bäst 49–84 %, ingen kunde ge tre stjärnor); 3 punkter fel
  ger 63 %. Prov: node tools/dreja-prov.mjs.
- 2026-12-18 u3 Drejskivan: «Om» heter «Forma om» (egen text: översättningarna av «Börja om» fick inte plats på 49 punkter),
  och ett pekfinger (ny ikon `peka`) drar längs linjen de tre första drejningarna tills spelaren börjar forma.
- 2026-12-18 m2 Glaseringen: en omålad kruka börjar med Hinken vald (alltid, inte bara första gången: de flesta beställningar
  är en färg), en påbörjad med penseln.
- 2026-12-18 m7 «För lite lera» är en ruta i stället för en rad: vad formen behöver, vad du har och «Köp 10 lera · 24 mynt»,
  som köper och går direkt till drejskivan. Pank med krukor på hyllan → «Till torget». Olles kredit ligger kvar före rutan.
- 2026-12-18 p4 Mätning: lera_slut (rutan visas), lera_kopt, butik_<hud|start|bygg> och version_<x_y_z> en gång per ny
  version på enheten (servern sparar versionen bara vid installationen, så alla stod som 1.0.0).
- 2026-12-18 u5 Tryckytor: tryck utanför en ruta (panel med kryss) eller butiken stänger, krysset tar emot tryck på 30×24
  bildpunkter men ritas som förut, hela raden i Inställningar (Musik, Ljud, Påminnelser, Språk) är tryckbar, och bokens flikar
  är 19 bildpunkter höga (förut 15 = 25 pt).
- 2026-12-18 u6 Dagens slut: avslutar leveransen dagen visas specialglasyren och vinteruppdraget som rader i dagens ruta
  (med vas eller snöflinga) i stället för egna belöningsrutor ovanpå den. Mitt på dagen visas rutorna som förut.
- 2026-12-18 OTA 1.0.6 ute (m1, u3, m2, m7, p4, u5, u6). Pushat med 8bitcat-token som miljövariabel till git, utan att byta gh-konto.
- 2026-12-18 u2/m3 Verkstaden: «🔥 Bränn» (röd, pulserar) vid ugnen så fort en kruka torkar och en plats är ledig, också
  efter guiden. Remsan: mätarna ersatta av mynt- och stjärnikon med siffror (grönt när det räcker) och ett tryck på målet
  öppnar Bygg (bara i verkstaden och på torget, så att en påbörjad kruka inte lämnas). +, butiken och kugghjulet tar emot
  tryck på 22–25×21–22 bildpunkter. Dagens gåva är 18 hög (förut 14). Ramen runt spelet är en mörk brädvägg i spelets
  pixelstorlek i stället för svarta schackrutor.
- 2026-12-18 u1 Guiden följer första krukan (js/guide.js, regel 1c): lappen → drejskivan → Klar → Hinken på krukan → Klar →
  Bränn → Torget → bybon, «Steg n av 6» med Clemmie. Steget räknas ur spelets läge, så den går vidare när spelaren trycker
  på den riktiga knappen. I verkstaden och på torget tar bara den utpekade knappen emot tryck (spärren), på drejskivan och
  vid glaseringen lyser bara krukan. Inga Nästa-knappar. «Hoppa över» nere till vänster. «Visa guiden» kör den på nästa
  kruka (s.guideAgain). Den gamla rutguiden med fem Nästa är borttagen. Mätning guide_start/guide_steg_n/guide_klar/guide_hoppad.
  Prov: node tools/guide-prov.mjs [sv|de|fi] (spärren, varje steg, klar efter leveransen).
- 2026-12-18 m4 Medan ugnen bränner pekar guiden (utan spärr och utan stegnummer) på nästa lapp: «Medan du väntar kan du dreja X:s kruka».
- 2026-12-18 m5 Clemmie efter guiden: resten av dag 1 (lämna på torget, nästa beställning medan ugnen bränner, nästa lapp,
  sälja det ingen beställt i ståndet) och, vilken dag det än är, «Du har råd med Gasugnen! Tryck på Bygg».
- 2026-12-18 u4 Torget dag 1–3 (efter guiden): «Tryck på en bybo som har en bock för att lämna krukan» med bockikonen, så
  länge någon kan få en kruka.
- 2026-12-18 a2 Leveransen: bybon står kvar tills krukan landat (den flyger nu från sin riktiga plats på ståndet), hoppar
  till, tackar och går hem med krukan i handen. De andra glider till sina platser (bubblan kommer när de står still), nya
  bybor kommer gående från höger, och siffrorna stiger rakt över bybon. Dagens ruta kommer efter 2 s i stället för 1,3 s.
- 2026-12-18 a4 Mynten och stjärnorna flyger från bybon till remsan, som räknar upp (G.hudLag) och studsar (G.hudBump).
  Prov: node tools/remsa.mjs (bildremsa med falsk klocka).
- 2026-12-18 p5 Startpaketet visas på torget 1,8 s efter en lyckad leverans (kvalitet ≥ 60 %) från dag 3, när ingen annan
  belöningsruta kommer, i stället för att hoppa upp när man går in i verkstaden dag 4 (verkstaden är reserv från dag 5).
  Påsen i remsan har en röd prick de 72 timmar erbjudandet gäller. Priset är oförändrat ($2.99).
- 2026-12-18 a6 Scenbyten: förra bilden tonas bort på 0,25 s ovanpå den nya (main.js goto/loop) i stället för hårda klipp.
- 2026-12-18 a8 Hinken: glasyren stiger rad för rad nerifrån och upp på 0,3 s (bara visningen, sparad glasyr sätts direkt).
- 2026-12-18 a1 Ugnen: efter elden flyger krukan från fönstret in i luckan (0,4 s). När den är klar glider den ut ur luckan,
  går från matt till blank med blinkande glitter och glider i en båge till sin plats på hyllan (1,6 s); platsen står tom tills dess.
- 2026-12-18 a3 Figurerna: animalSprite fick poser (andas = överkroppen 1 bildpunkt högre, vinka = höger arm uppe,
  arbeta1/2 = händerna framför kroppen). Byborna och Clemmie andas var 2,4 s och vinkar en kort stund ibland (osynkat),
  Pip drejar med händerna vid skivan, och bybon hoppar till när krukan kommer (a2). Den som går hem med krukan vinkar inte.
- 2026-12-18 a5 Nya lappar faller ned på tavlan en i taget (0,22 s mellan) och nålen sätts med ett klick när de landat
  (G.seenOrders minns vilka som visats). På torget kommer nya bybor gående från höger (a2). Den gamla blinkande ramen
  runt första lappen är borta, eftersom guiden lyser på den.
- 2026-12-18 a7 Bygget syns i verkstaden: efter «Bygg» går spelet tillbaka till verkstaden, där det nya steget
  (ugnen, hyllan, Pips skiva eller galleriet) tonar fram ur dammoln med konfetti. Belöningsrutan kommer efter 1,5 s.
- 2026-12-18 m6 Välkommen tillbaka: efter minst 5 minuter borta (s.seenAt sätts vid varje sparning) visar verkstaden
  eller torget en ruta med krukorna som blev klara i ugnen (på en liten hylla), krukor som väntar för att hyllan är full,
  Pips skålar, galleriets mynt och dagens gåva. «Hämta N mynt»/«Fortsätt» hämtar galleriet, «Dagens gåva» öppnar gåvan.
  Visas inte under guiden. Händelsen `valkommen` i statistiken.
- 2026-12-18 s5 Brådskande beställningar: från dag 3 blir en ny beställning brådskande med 22 % chans (högst en åt
  gången, aldrig dagens special). Lappen blir orange med nedräkning och «x2», bybon på torget får en röd skylt
  «x2 9:39», och leverans i tid ger dubbla mynt («I tid! x2»). Efter 10 minuter blir den en vanlig beställning.
  Händelserna `bradskande_ny` och `bradskande_klar`.
- 2026-12-18 s7 Lär upp Pip: ett tryck på Pip i verkstaden (röd prick första gången) öppnar «Lärlingen Pip». Fyra
  fartsteg (400/900/1800/3200 mynt: 150 → 120 → 98 → 75 → 60 s per kruka, kvaliteten 62 % → 78 %) och fyra former att
  lära (Blomkruka 300, Vas 600, Tekanna 1000, Lykta 1500, när formen är öppen). Varannan kruka väljer Pip en beställning
  på tavlan som Pip klarar. Ger något att spara till efter steg 5. Händelserna `pip_oppnad`, `pip_fart_N`, `pip_form_X`.
- 2026-12-18 s4 Dela din kruka som bild (js/dela.js): krukan på en hylla framför verkstadens fönster med «Gjord i
  Kilnhollow», stjärnorna och namnet, ritad i 120×120 spelpixlar och förstorad 8 gånger (960×960, samma pixelstorlek).
  Delas med telefonens delningsruta (Web Share med fil), annars länken som förut; på webben sparas bilden. Knappen finns
  på varje kruka i galleriet och i en ny ruta «Perfekt kruka!» när en kruka på minst 90 % kommer ur ugnen (högst en gång
  per speldag). Händelserna `perfekt_kruka`, `dela_kruka`, `dela_kruka_klar`. Delning med fil i WKWebView bekräftas i
  TestFlight; fungerar den inte där delas länken.
- 2026-12-18 s1 Fler händelser efter 6 januari (js/handelse.js): tre sorter med egna texter, dekor, gäster och glasyr.
  Vintermarknaden 19/12–6/1 (snö, seladon, 5 dagar) som förut, Vårmarknaden 20/3–5/4 (körsbärsblad, ny glasyr Körsbär,
  gästerna Blom och Ester, 5 dagar) och Helgmarknaden fredag–söndag varannan vecka (jämna veckor; flaggspel och konfetti
  på torget, ny glasyr Honung, gästerna Frans och Greta, 2 dagar). Gästerna står för varannan beställning under sin
  händelse. Händelseglasyrerna läggs sist i GLAZES (indexen består), går inte att köpa, ingår inte i «Allt direkt» och
  visas i glasyrfliken först när de är ens egna. Schemat räknas i spelet (fungerar utan nät); servern
  (kilnclay.8bitcat.io/handelse, nu med `typ`, driftsatt 18 dec) svarar med samma schema och kan flytta datum.
  Game Center-prestationen «vintermarknaden» gäller bara vintern. Händelser: `var_gava`, `helg_uppdrag` osv.
- 2026-12-18 p6 Lerpåse som köp: förbrukningsköpet io.eightbitcat.kilnclay.lerpase, 60 lera för $0.99 (nytt köp, inget
  befintligt pris ändras, ingen ny kostnad). Skapat i ASC med asc-iap.mjs (READY_TO_SUBMIT, 15 språk, 174 länder utan
  Kina, egen granskningsbild app/store/iap/granskning-lerpase.jpg) och skickas med 1.1. I spelet: en smal rad i butiken
  och en knapp i «För lite lera», båda bara när StoreKit har svarat med ett pris (shop.js hasPrice), så att 1.0-appen
  med självuppdatering aldrig erbjuder ett köp som inte är godkänt.
- 2026-12-18 p3 Undertitel och nyckelord: «Run a cozy potter's workshop» / «Driv byns mysiga krukverkstad» och nyckelord
  med det folk söker (pottery, ceramic, potter, wheel, glaze …) på alla 15 språk, plus två rader överst i Nytt i 1.1.
  Uppladdat till ASC för 1.1 (asc-app.mjs info + version). Appen står inte i NAMNVAL, så namnet behålls.
- 2026-12-18 p2 Nya butiksbilder: storebilder.mjs ritar spelet i heltalsskala på plankväggen med en kort rubrik per bild
  på 15 språk, drejskivan först (det unika). 270 bilder (iPhone 6,9", 6,5", iPad 13"). Sida vid sida med
  kilnhollow-pottery skiljer de sig tydligt (rubrikremsa, inramat spel, annan HUD). likhetskoll: 23 % (gräns 30).
- 2026-12-18 1.1 (2): byggt hemma via BYGGKO (bygg:194), VALID, IN_BETA_TESTING, Carl INSTALLED. inskickskoll 0 fel.
  Game Center: krukbok_54 sänkt från 150 till 100 poäng (Apples tak per prestation). asc-app.mjs väntar nu vid 429.
- 2026-12-18 s3 Bybornas vänskap: varje leverans ger bybon ett hjärta (bricka vid bubblan på torget, «+1» med hjärta
  som stiger). Fem hjärtan ger ett brev (bybon + radbruten text i belöningsrutan) med 60 mynt och 8 lera, tio en
  önskekruka: rosa lapp med hjärta och «x3» på tavlan, den finaste formen man kan göra, tre gånger betalt och tre
  stjärnor extra. Väntar önskan på en plats tar dagens specialbeställning företräde. Gästerna (marknaderna) får sin
  önskekruka först när de är på torget igen. Händelser: van_brev, van_onskan, van_onskan_klar. Dagens ruta visar nu
  rätt ikon för vår- och helgmarknaden (förut alltid snöflinga).
- 2026-12-18 s6 Glasyrlabbet: sista kortet under Glasyrer öppnar labbet. Välj två glasyrer du äger och tryck Blanda;
  stämmer receptet blir det en ny glasyr för 150 mynt (blå+ockra=Havsgrön, blå+röd=Plommon, röd+ockra=Terrakotta,
  svart+vit=Skiffer). Fel blandning kostar inget. Receptkorten visar den första färgen. Labbets glasyrer går inte att
  köpa och ges inte som specialbelöning; de blir nya burkar, kan komma i beställningar och blir nya kolumner i
  krukboken först när de är upptäckta (66 → upp till 90 sidor). «Allt direkt» ger dem som alla andra glasyrer.
  Burkarna i glaseringen går fyra i bredd när de är fler än nio (förut nådde den fjärde raden ner i täckningen).
- 2026-12-18 s2 Mönster och stämplar: femte verktyget vid glaseringen, Stämpel. Ett tryck på krukan stämplar mönstret
  i vald glasyr över hela krukan; ett tryck till på knappen byter mönster (prickar, vågor, rutor, blad). Varje mönster
  täcker högst var fjärde ruta, så grundfärgen förblir huvudglasyren. Från steg 3 vill var fjärde beställning utan rand
  ha ett mönster («Blå vas med prickar»), som betalar 1,5 gånger. Mönstret känns igen ur rutorna (pottery.js patternOf),
  och «Färgen stämmer» kräver det. Första mönsterbeställningen förklaras med en rad på tavlan. Krukbokens
  mönstersidor ingår inte (boken har ingen plats kvar på höjden); mönstren syns på krukorna, i galleriet och i delningsbilden.
- 2026-12-18 s8 Steg 6 Tehuset: 4 500 mynt och 220 stjärnor. Ger muggen (handtag), tallriken och kannan (handtag och
  pip), som syns i drejvalet (nu 3×3) och på en andra sida i krukboken (sex former per sida, «Sida 1/2»). Tehuset står
  på torget med skylt och ett bord med ångande muggar; knappen «Tehuset +N» samlar 30 mynt i timmen plus 2 för varje
  lämnad mugg, tallrik, kanna eller tekanna (högst 40), i högst 8 timmar, även när appen är stängd. Byggstigen har
  sex stenar. «Allt direkt» ger steg 6 som alla andra steg; texten i spelet säger nu «alla verkstadens steg» i stället
  för «fem steg» (köpets texter i App Store Connect nämner inget antal). Butikstexten för 1.1 säger fem steg, vilket
  stämmer med bygget 1.1 (2); steg 6 kommer som självuppdatering.
