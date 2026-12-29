# Doen: sync met logboeken per apparaat — plan (versie 5)

Status: ontwerp, er is nog niets gebouwd. Verwerkt: alle reviews tot en met de eindreview
(review8a-eindreview-dataverlies-20261219.md, review8b-eindreview-eenvoud-prestaties-20261219.md) en de besluiten in
besluiten-review3.md, -review4.md, -review5.md en -review6.md. Vorige teksten: logboeken-plan-oud-20261216.md,
-20261218.md, -20261219.md en -20261219b.md (versie 4, met de volledige uitwerking van deel 2). Waar dit document en
een ouder stuk elkaar tegenspreken, geldt dit document. De regels voor afspelen staan in regeltabel.md (versie 5).

**Twee delen (besluit 15).** De besluiten van de gebruiker blijven het eindbeeld. Dit plan beschrijft **deel 1, de
veilige kern**: versturen, ophalen, samenvoegen, tekst met andere versies, vinkjes, het wolkje, de backup en de
overstap. In deel 1 haalt de sync nooit iets weg, lokaal noch in OneDrive, en verplaatst hij niets. **Deel 2** zijn
losse stappen (hoofdstuk 16) waarover later per stuk beslist wordt; elk krijgt dan een eigen uitwerking.

## 1. Waarom en eisen

Nu gaat bij elke wijziging het hele mapbestand heen en weer. Met logboeken stuurt een profiel alleen zijn nieuwe
handelingen (een paar honderd bytes) en haalt het alleen op wat nieuw is.

1. Geen gegevensverlies, ook niet stil. De open items en het laatste jaar van Gedaan zijn het belangrijkst.
2. Alle profielen komen op precies dezelfde stand uit, in welke volgorde de bestanden ook aankomen.
3. Wat je later deed, wint; tekst die daardoor verdrongen wordt, blijft bewaard.
4. De lokale backup is altijd een reddingsboei, los van hoe de sync zijn bestanden indeelt.
5. Snel en zuinig op de telefoon. Verbruik blijft zuinig; de schaal van hoofdstuk 14 is een bovengrens, geen doel.
6. De sync is in het gebruik niet merkbaar: je kunt weken zonder verbinding of met alleen de telefoon werken, het
   scherm reageert altijd eerst, en er komt alleen een signaal als jij iets moet doen.
7. Zo eenvoudig als kan; elk onderdeel los te testen.

## 2. Datamodel: één boom

- **Context → Map → Lijst → Item**, elk met één ouderveld. Map en context van een item worden afgeleid.
- **Een record is de som van zijn velden**, elk met de sleutel (hlc, profiel) van de handeling die het zette. Een veld
  van een id waarvan de `nieuw` nog niet binnen is, wordt bewaard als onvolledig record. Zo valt een wijziging nooit
  weg doordat iets anders nog niet is opgehaald.
- **De vaste drie (?-knopen):** Context?, per context een Map?, per map een Lijst?. Afgeleid, nooit opgeslagen, met
  een id dat met `0` begint. Verborgen zolang ze leeg zijn (geen zichtbare kinderen). Zolang er geen gewone context
  bestaat, is het niveau context nergens in beeld.
- **Gelijke namen mogen.** Het scherm waarschuwt bij een naam die binnen dezelfde ouder al bestaat (een grijze regel
  onder het naamveld). De sync laat nooit iets samenvallen; bij het invoeren blijft de lokale controle op een
  bestaande open naam in de lijst.
- **Verplaatsen** is een wijziging van het ouderveld. **Weggooien** is het veld `weg`; kinderen worden nooit
  gewijzigd en verschijnen via de effectieve ouder in een ?-knoop. Een weggegooide knoop blijft het volledige record;
  terugzetten brengt alles terug, ook na jaren.
- **Eén soort item** voor open en gedaan (`isAfgerond`). `soort` is context, map, lijst of item en ligt vast; of een
  item een actie of een notitie is, is het gewone veld `aard`.
- **Niets verdwijnt.** Na 90 dagen toont de prullenbak een weggegooid item niet meer; "Ouder tonen" laat het zien
  (hoofdstuk 13).

De vaste samenlopen voor de simulatie (item naar een weggegooide lijst, ketens van weggegooide ouders, twee profielen
met dezelfde naam, tekst en vinkjes op dezelfde notitie, een `zet` vóór zijn `nieuw`, dubbel afronden van een
herhalende actie) staan in de regeltabel, hoofdstuk I.

## 3. Begrippen

- **Profiel**: één installatie (elk Edge-profiel, en Edge op Android), met een vaste willekeurige id en een naam die
  de app kiest ("Telefoon", "Laptop 2") en die je kunt aanpassen. Een profiel met lege opslag is altijd een nieuw
  profiel. Een id wordt nooit hergebruikt.
- **Handeling**: `nieuw`, `zet`, `noem`, `vink`, `volgorde` (regeltabel B). Elk draagt zijn eigen sleutel (hlc en het
  profiel dat hem maakte) en de regelversie.
- **Drie toestanden van een eigen handeling:**
  - **wachtend**: in de wachtrij, met een lokaal volgnummer en een voorlopige hlc; mag samengeperst en begrensd
    worden;
  - **samengesteld**: in een logbestand met een nr; de hlc is definitief en de tekst ligt vast; wordt alleen nog
    letterlijk herhaald;
  - **bevestigd**: het logbestand staat in OneDrive.
- **Logbestand**: handelingen van één profiel, met een **nr** dat per profiel oploopt. Eén keer geschreven, nooit
  overschreven. Logbestanden van één profiel worden alleen in aaneengesloten volgorde toegepast.
- **Basis**: de volledige stand op een snede: een kop en stukken.
- **Snede**: per profiel het hoogste nr dat in de basis zit, aaneengesloten vanaf 1.
- **Generatie**: een willekeurig kenmerk van de hele wereld; het staat in het pad (hoofdstuk 9).

## 4. Indeling in OneDrive

Alles staat in een eigen submap van de app-map; de bestanden van de oude versie worden niet geraakt.

```
v2/
  generatie.json                 wijst de geldende generatie aan; alleen gewisseld met eTag-controle
  <generatie>/
    basis/<N>.kop.json           kop: vorig nummer, snede, dag (uit de tijd van OneDrive), hoogste hlc, regelversie,
                                 herkomst (bij kop 1), de lijst van stukken (sleutel, hash, grootte) en de hash van
                                 die lijst; "alleen aanmaken": de kop is het slot
    stuk/<hash>.json.gz          een stuk van de basis (canoniek, ingepakt); de naam is de hash van de inhoud
    log/<profiel>/<nr>.json      handelingen van één ronde, met eigen hash; "alleen aanmaken"; boven ±4 kB ingepakt
    wijzer/<profiel>.json        hoogste nr, naam, regelversie, gebruikte basis, dag van de laatste gecontroleerde
                                 backup, en meldingen voor anderen (kapot: profiel/nr)
```

- **Stukken:** `stukVan(record)` bepaalt het stuk, na het oplossen van de boom:
  - `boom`: alle contexten, mappen en lijsten;
  - `open-<map>`: de items van één map die niet gedaan zijn (ook de weggegooide);
  - `archief-<jaar>`: de gedane items, op het jaar (UTC) van de hlc van `klaar`;
  - `onvolledig`: de onvolledige records.
  De functie kan later fijner zonder omzetting. Geen id staat in twee stukken.
- **In deel 1 wordt in OneDrive niets weggehaald:** geen logbestanden, koppen, stukken of wijzers. Dat kost ruimte
  (schatting: 20-60 kleine bestanden en 0,1-0,5 MB per dag); opruimen is de eerste stap van deel 2.
- De enige gedeelde schrijfactie met een winnaar is de kop ("alleen aanmaken"): bij gelijktijdig samenvoegen wint er
  precies één. Twee profielen die hetzelfde stuk schrijven, schrijven dezelfde inhoud onder dezelfde naam.
- Strikte filters op bestandsnamen bij het lezen. Een ronde boven ±1 MB gaat in meerdere logbestanden.

## 5. Schrijven

- **Het pad van een tik.** Een tik werkt het model en het scherm meteen bij en krijgt een voorlopige hlc. Het
  vastleggen in IndexedDB start in dezelfde taak; het scherm wacht er niet op. Een tik wacht nooit op een slot of op
  het netwerk. Hashes die bij een tik nodig zijn (een vinkregel, een afgeleid id) zijn synchroon.
- **Vastleggen:** in één IndexedDB-transactie (strikt weggeschreven, als de proef laat zien dat dat kan): de
  handeling, en de hlc = max(voorlopig, laatst vastgelegde eigen hlc + 1).
- **Samenstellen:** een verzendpoging, ook die bij het verbergen van de app, maakt eerst een logbestand: nr uit een
  teller in dezelfde transactie, begrenzen (regeltabel H), de exacte tekst vastleggen. Dat kan alleen met een tijd
  van OneDrive van hooguit 15 minuten oud; anders blijft alles wachtend. Daarna is het bestand verzegeld: latere wijzigingen gaan naar het volgende nr, en bij herhalen gaat
  dezelfde tekst opnieuw.
- **Samenpersen** kan alleen in wachtende handelingen (regeltabel I).
- **Ben ik nog mezelf?** Vóór de eerste schrijfactie van een sessie, ook bij verbergen, moet de controle geslaagd
  zijn: de eTag van de eigen wijzer in het lijstverzoek is die van de eigen laatste schrijfactie, en de eigen snede in
  de nieuwste kop is niet hoger dan het eigen hoogste nr. Tot dan blijft alles in de wachtrij. Faalt de controle, dan
  is het profiel gekloond of teruggezet: het neemt een nieuwe id en verstuurt opnieuw wat niet aantoonbaar
  gepubliceerd is (gepubliceerd = het bestand staat er met de eigen hash). Wat ooit gepubliceerd is, wordt alleen
  letterlijk herhaald, met zijn eigen sleutel; dat verandert niets (regeltabel A8).
- **Logbestand "alleen aanmaken".** Bestaat het al met dezelfde inhoud: klaar. Anders: een nieuwe id, en het eigen
  bestand wordt ontbonden (regeltabel A8). Samenstellen gebeurt pas nadat de controle hieronder in deze sessie
  geslaagd is.
- **Bij verbergen** gaan twee verzoeken met keepalive: het logbestand en de wijzer. Zo ziet een ander apparaat het
  werk meteen. Past het niet onder de grens, dan gaat het bij de volgende keer openen.
- **Verzendritme:** de eerste wijziging na rust gaat na 2 s; daarna hooguit één ronde per ±15 s zolang de app in
  beeld is; bij verbergen meteen. De instelling Versturen na vervalt.
- **Lange tekst:** een notitie is hooguit 100 kB. Het bewerkscherm toont vanaf ±80 kB een teller; boven de grens wordt
  getypte tekst nooit geweigerd: het klad blijft op het apparaat en de app vraagt om te splitsen.
- **Een beschadigd bestand:** de lezer gebruikt het niet en zet "kapot: profiel/nr" in zijn eigen wijzer; het makende
  profiel leest gewijzigde wijzers toch al en zet het bestand opnieuw neer. De toets is altijd dat het bestand faalt
  op zijn eigen hash. Na een gewone PUT vergelijkt het profiel de grootte uit het antwoord.
- De wachtrij heeft een controlegetal. Is hij onleesbaar, dan wordt hij nooit leeggemaakt: de ruwe gegevens worden
  apart bewaard, de rode stip gaat aan en het profiel neemt een nieuwe id.
- **Twee vensters van één profiel** delen IndexedDB en geven elkaar wijzigingen meteen door. Elke ronde heeft een
  oplopend rondenummer; een vastgelopen ronde die later verdergaat, schrijft niets terug.

## 6. Volgorde: wat je later deed, wint

- **Per veld wint de hoogste sleutel (hlc, profiel)**; de sleutels blijven altijd in de stand, compact (één per
  record, per veld alleen als hij afwijkt). De stand is een functie van de verzameling handelingen: een late
  handeling is gewoon toepassen.
- **De klok** (regeltabel H): een hybride klok die zowel een voorlopende als een achterlopende klok corrigeert bij
  het samenstellen, met één functie en alleen met een verse meting. Lezers weigeren nooit iets.
- **Tekst** (regeltabel D3): elke tekstwijziging noemt waarop hij voortbouwt. Een tekst waarop niemand voortbouwde en
  die niet de nieuwste is, blijft als andere versie tot de gebruiker hem uitdrukkelijk weggooit.
- **Minder onnodige andere versies:** een ronde bij het openen van een bewerkscherm als de laatste ouder is dan ±30 s;
  een veld waarin nog niets getypt is, ververst mee (regeltabel D3); een tekst wordt alleen verstuurd als hij
  gewijzigd is; het scherm van een andere versie toont van welk apparaat en wanneer hij is.
- **Vinkjes** (regeltabel D4): een eigen veld per vakje.
- **Wat vervalt,** bewaart het makende profiel in "niet toegepast": geen melding; een grijze regel in Instellingen ›
  Synchroniseren zolang er iets staat, met Kopiëren en Weggooien. Onvolledige records ouder dan 30 dagen staan daar
  ook, met hun velden en Kopiëren.
- **Ids:** nieuwe ids zijn 12 tekens; het gedane item van een herhalende actie heeft een afgeleid id (regeltabel F1);
  een id dat met `0` begint, is een ?-knoop.
- **Regelversie:** een getal dat alleen omhoog gaat als een afspeelregel verandert. Een kerntest pint de veldtabel en
  de regelfuncties vast, zodat een wijziging zonder ophoging faalt. Een nieuw gewoon veld zonder
  geldigheidsregel is geen nieuwe regelversie (een ouder profiel bewaart het ongezien); een nieuw tekstveld, een
  nieuwe geldige waarde of een andere geldigheidsregel wel. Alleen een profiel met de hoogste bekende regelversie voegt samen. Ziet een
  profiel een hogere, dan verstuurt het niet, rekent het niets na, en **werkt de app vanzelf bij**: bij voorkeur bij
  verbergen of terugkomen; in beeld alleen als er geen venster, menu of zoekterm open is. Na het herladen staan
  tabblad, gekozen map en schuifstand terug, wordt de laag opnieuw opgebouwd en de wachtrij omgezet. De knop App
  bijwerken verschijnt alleen als bijwerken mislukt.
- **Canonieke vorm voor hashes:** sorteren op id in codepunt-volgorde, datums als tekst zoals opgeslagen, sleutels in
  de vaste compacte vorm, de hash over de onverpakte bytes; een test met verschillende tijdzones en taalinstellingen.

## 7. Samenvoegen tot een nieuwe basis

- **Wanneer:** één keer per dag als er iets veranderde, eerder bij 100 of meer logbestanden na de basis; hooguit 4
  keer per dag.
- **Wie:** bij voorkeur het laptopprofiel met de backupmap, anders een ander laptopprofiel. De telefoon pas na 7
  dagen zonder basis of bij 500 logbestanden, in rusttijd en op wifi; na 30 dagen ook op mobiel netwerk. Gebeurt het
  niet, dan gaat er niets mis.
- **Inhoud:** basis N+1 = basis N + de logbestanden tot de snede: een zuivere functie, nooit het model van het
  scherm. Alleen de stukken die veranderen, worden opnieuw geschreven. Lokale stukken worden vóór gebruik op hun
  hash gecontroleerd.
- **Snede:** per profiel aaneengesloten. Mist nr 6, dan claimt de basis tot en met 5; de stand hangt daar niet van af.
- **Controle vóór publiceren:** id-behoud (elk id uit N staat in N+1; in deel 1 zonder uitzondering), veld-behoud
  (elk veld dat in waarde of sleutel verschilt, wordt genoemd door een handeling in de samengevoegde logbestanden),
  en geen id in twee stukken. Haalt het samenvoegende profiel die controle niet, dan publiceert het niet en probeert
  het de volgende dag opnieuw; na drie keer de rode stip.
- **Publiceren:** `basis/` vers lijsten; de nieuwe stukken schrijven en van elk hergebruikt stuk bevestigen dat het er
  staat; dan de kop met "alleen aanmaken" (alleen geldig als zijn vorig nummer aansluit). Bij een 409 leest het
  profiel de kop van de ander.
- **Narekenen in plaats van downloaden:** een profiel dat de directe voorganger en precies de logbestanden tussen de
  twee snedes heeft, rekent de stukken zelf uit en vergelijkt de hashes. In elk ander geval (basissen overgeslagen,
  een hogere regelversie) downloadt het zonder oordeel. Bij gelijk wordt het scherm niet opnieuw opgebouwd.
- **Bij een echt verschil** neemt het profiel de gepubliceerde basis in gebruik (alle profielen blijven gelijk),
  maakt het meteen een lokale backup van zijn eigen uitkomst, en gaat de rode stip aan met één regel in Instellingen
  tot de gebruiker hem wegtikt. Herstel, als het nodig is: die backup terugzetten (hoofdstuk 11).
- **Rekenwerk** gebeurt in plakken met vrijgeven ertussen, niet tijdens aanraking of invoer. Een Worker alleen als
  een meting laat zien dat dit de norm van 50 ms niet haalt.
- Wie samenvoegt, lijst één keer per dag alle logmappen: bestanden boven de wijzer die aansluiten, tellen mee.

## 8. Ophalen

- **Ritme:** bij openen en terugkomen (niet binnen 30 s na een geslaagde ronde); zolang de app in beeld is elke 3
  minuten, op mobiel netwerk elke 5; een laptopvenster zonder invoer in de laatste 10 minuten elke 15 minuten; nooit
  als de app verborgen is.
- **Een ronde zonder nieuws is één verzoek:** een lijstverzoek op `wijzer/` met alleen de nodige velden (naam, eTag,
  downloadlink; let op paginering). Alleen gewijzigde wijzers worden gelezen. `generatie.json` wordt gelezen bij de
  start van een sessie, daarna hooguit één keer per uur (met If-None-Match), en bij een onverwachte 404.
- Is er een hoger nr, dan haalt het profiel precies die logbestanden op, bij naam en begrensd parallel (Retry-After
  volgen). Een logbestand dat er nog niet is, komt de volgende ronde.
- **Een nieuwe basis** ontdekt een profiel via de wijzer van het samenvoegende profiel. Het haalt alleen de stukken
  waarvan de hash lokaal ontbreekt, en neemt de basis pas in gebruik als alle stukken er zijn.
- **Een nieuw profiel** is binnen enkele seconden bruikbaar en haalt daarna de rest; tot alles er is, toont het
  wolkje de voortgang.
- Lezers nemen per profiel max(bekend, wijzer.nr). Een vol OneDrive (507) geeft een eigen melding.

## 9. Generatie

Een profiel bewaart lokaal de generatie, de driveId en het hoogste basisnummer. Is de app-map leeg, van een ander
account, wijst generatie.json een andere generatie aan, of is wat er staat ouder dan wat het profiel kent, dan
**stopt het met synchroniseren** en vraagt het: "Gebruik wat in OneDrive staat", "Begin opnieuw vanaf dit apparaat"
of "Backup terugzetten". De gegevens op het profiel blijven staan; het wolkje toont het getal.

- **Een nieuwe generatie maken:** eerst de map volledig schrijven (stukken en kop 1), dan pas generatie.json wisselen
  met eTag (een 412 betekent dat een ander eerder was: stoppen en vragen). Kop 1 noemt de herkomst (de oude generatie
  en de snede daarvan). De snede van een nieuwe generatie is leeg.
- **Overstappen naar een andere generatie:** het profiel neemt een nieuwe id en begint bij nr 1. Het neemt een
  generatie nooit in gebruik zonder geldige kop; "Gebruik wat in OneDrive staat" is niet te kiezen als er niets
  staat. De lokale stand blijft als noodkopie tot de nieuwe een dag in gebruik is.
- **Eigen werk dat er niet in zit** (de wachtrij, en verstuurde logbestanden boven de snede uit de herkomst): het
  profiel vraagt "n wijzigingen van dit apparaat toevoegen?". Bij ja gaan ze mee in logbestanden van de nieuwe id, met
  hun eigen sleutel; bij nee naar "niet toegepast".
- De oude generatie blijft staan en wordt door niemand meer beschreven.

## 10. De overstap van de oude naar de nieuwe sync

Er wordt niet proefgedraaid en er komt geen schakelaar tussen oude en nieuwe sync (besluit 17): de nieuwe sync wordt
op een eigen tak gebouwd en gaat bij de overstap in één keer in gebruik; de oude sync-code verdwijnt in dezelfde
uitgave. De nieuwe sync gebruikt een eigen submap en raakt de oude bestanden niet.

De gebruiker krijgt tegen die tijd een precies stappenlijstje (wat op welk profiel, in welke
volgorde, en waaraan hij ziet dat een stap gelukt is). In grote lijnen:

1. Alle profielen synchroniseren tot er niets meer wacht.
2. Op één profiel een volledige lokale backup maken (met de ruwe oude bestanden erbij); de app toont de aantallen.
3. Daarna nergens meer iets wijzigen. Alle profielen bijwerken naar de nieuwe versie. Een bijgewerkt profiel zonder
   generatie toont zijn oude gegevens alleen-lezen, met de regel "wacht op de overstap".
4. Op één profiel de backup inladen. Dat maakt de generatie en basis 1. De andere profielen halen de nieuwe stand
   vanzelf op.

De bestanden van de oude versie blijven liggen en worden door de app zelf opgeruimd bij stap F, enkele weken na de
overstap.

De omzetting bij het inladen (dezelfde code leest ook later een backup in het oude formaat):

- **deterministisch:** kenmerken en vervangende ids volgen uit het oude id en de map, zodat twee keer inladen
  dezelfde wereld geeft; een profiel dat al een generatie ziet, laadt nooit in maar haalt op;
- **sleutels:** de hlc van `klaar` uit `tijd`/`klaar`, van andere velden uit `gew`, anders uit `opu`, anders een vast
  oud moment; profiel = de vaste naam `omzet`. Zo komen gedane items in het stuk van hun echte jaar en telt de
  prullenbak vanaf de echte datum;
- alle mappen komen in Context?; items zonder lijst in de Lijst? van hun map;
- archiefregels worden gedane items; een archiefregel waar een bestaand item naar verwijst, vervalt (het item
  blijft); een archiefregel met een verdwenen lijst komt in de Lijst? van de map waarin hij stond; zijn herhaling
  gaat naar `herhaalde`;
- `soort` actie/notitie wordt `aard`; de ene link wordt de eerste `link.<kenmerk>`;
- dubbele ids over mappen heen worden hernoemd, ná het koppelen van item en archiefregel, en `van` gaat mee;
- **controle na de omzetting:** per oud record en per veld of het in de nieuwe wereld staat, met de verschillen in
  beeld; daarnaast de som (vóór = items + archiefregels − gekoppelde paren; na = open + gedaan).

Bewust zonder markering voor de oude versie en zonder vergelijking bij de eerste start (besluit 5): wat na stap 2
nog in de oude versie gewijzigd wordt, komt niet mee. Alles is te herstellen uit de backup van stap 2. De nieuwe
versie wist de oude wachtrij op het apparaat nooit vanzelf: is die niet leeg, dan blijft er een melding die de lijst
opent, met "Bewaar als bestand" en "Weggooien".

## 11. De lokale backup

- **Inhoud** (formaat doen-lokaal versie 2; versie 1 blijft leesbaar via de omzetting): alle stukken; **alle**
  logbestanden boven de snede, ook de eigen verstuurde; apart de wachtrij, "niet toegepast" en het klad; profiel-id en
  teller; snede, generatie en een hash; de aantallen per context en map als weergave. Eén leesbaar bestand, ingepakt.
- **Hoe vaak:** op de laptop elke dag als er iets veranderde, in een map die je één keer kiest, bij voorkeur buiten
  OneDrive. Vanzelf kan dat alleen als Edge de toestemming voor die map blijvend onthoudt (vraag voor de proef);
  onthoudt Edge hem niet, dan is het een herinnering en één tik (bewaard: 10 dagelijkse, 8 wekelijkse, 12 maandelijkse); het profiel zet de dag van zijn
  laatste gecontroleerde backup in zijn wijzer. Ook automatisch vóór een riskante stap. Op de telefoon met de hand;
  de telefoon herinnert alleen als geen enkel profiel in 7 dagen een gecontroleerde backup maakte, hooguit één keer
  per 7 dagen.
- **Controle:** de backup wordt na het schrijven teruggelezen en op de hash vergeleken. Een rondgangtest in de
  testreeks, ook met verstuurde, niet-samengevoegde eigen logbestanden.
- **De rode stip voor de backup** gaat alleen aan op het profiel dat de automatische backup maakt, en alleen als een
  poging mislukte of de app daar drie dagen open was zonder gelukte backup. Is de toestemming voor de map weg, dan
  geen vraag bij de start maar een oranje regel in Instellingen.
- **Terugzetten in deel 1:** een backup inladen maakt een nieuwe generatie (hoofdstuk 9). Ongedaan maken is terug
  naar de vorige generatie, die blijft staan. Elk ander profiel met eigen werk krijgt daarna één vraag ("n
  wijzigingen toevoegen?"). Dat vraagt verbinding.
- **Wat de backup niet kan, staat er eerlijk bij:** wat na de backup op andere profielen gebeurde, zit er niet in.

## 12. Links

Nu alleen het formaat; de schermen later, na een ontwerp. Tot dan toont en bewerkt de app de eerste link.

- Een lijstje van hooguit 9 links zonder naam, voor alle soorten. In de notitie typt en ziet de gebruiker [n]; in de
  opslag staat `[^kenmerk]` (een vast kenmerk van vier tekens per link).
- Velden: `link.<kenmerk>` (leeg = weggehaald, de sleutel blijft) en `linkvolgorde`. Een link die niet in de volgorde
  staat, komt achteraan; een kenmerk zonder link wordt genegeerd.
- Een verwijzing naar een link die (nog) niet bestaat, wordt niet getoond en blijft onaangeroerd in de opslag.
  Opslaan verwijdert alleen verwijzingen naar links die de gebruiker in dit bewerkscherm zelf weghaalde.
- Het bewerkscherm maakt bij openen een eigen tabel (nummer → kenmerk); het klad bewaart de opgeslagen vorm en de
  `voort` van het scherm.
- **Eén functie tussen opgeslagen en getoonde notitie** (links en vinkvelden); alles wat een notitie leest, gaat
  erdoor. De teller van open vakjes in een lijstregel neemt tekst en vinkvelden samen en wordt per record bewaard.
  Eigenschapstest: opslaan(tonen(x, V)) = x met de standen van V, met willekeurige tekst.

## 13. Wat je van de sync ziet

**Het wolkje,** drie standen (eerst een mockup):

| Wolkje | Betekent |
|---|---|
| met vinkje | alles van dit apparaat staat in OneDrive, en dit apparaat is bij |
| met een getal | zoveel wijzigingen staan alleen nog op dit apparaat |
| met een streep | geen verbinding; met het getal erbij als er iets wacht |

Het getal verschijnt pas als de oudste wachtende wijziging ouder is dan ±30 s, of meteen zonder verbinding. Wacht er
langer dan een dag iets, dan oranje. De ouderdom van de laatste geslaagde ronde ("3 d") verschijnt pas als de eerste
ronde mislukt of na ±5 s. Op een nieuw apparaat de voortgang tot alles er is. Technische teksten alleen in
Instellingen.

**De rode stip** gaat alleen aan als jij iets moet doen of gegevens gevaar lopen: opnieuw aanmelden (streep plus
stip), een verschil bij narekenen, een onleesbare wachtrij, een samenvoeging die drie keer de controle niet haalde,
een mislukte automatische backup. Een tik opent Instellingen › Synchroniseren. Wat de app zelf herstelde, staat daar
als grijze regel, zonder stip.

**Het teken "andere versie"** bij een item waarvan naam, notitie of een link een andere versie heeft (vorm en scherm
na een mockup). Voor lijsten, mappen en contexten in deel 1: één grijze regel in Instellingen met het aantal.

**De prullenbak** toont wat korter dan 90 dagen geleden is weggegooid; onderaan "Ouder tonen" (standaard dicht) voor
de rest, uit de eigen gegevens, ook zonder verbinding.

**Het scherm bij binnenkomende wijzigingen** (regels van de naad, elk met een test):

1. Toepassen levert de verzameling gewijzigde ids. Staat geen daarvan in beeld en verandert de boom niet, dan wordt
   er niets getekend.
2. Tekenen wacht zolang er een vinger op het scherm staat, er geveegd of gesleept wordt, een menu open is of er
   getypt wordt; hooguit ±2 s, daarna bij de eerstvolgende rust.
3. De schuifstand is verankerd aan de bovenste zichtbare regel.
4. Een open bewerkscherm of leesvenster verandert niet onder de gebruiker (met de ene uitzondering uit hoofdstuk 6).
5. Na lang offline: alles in één keer toepassen en één keer tekenen.

**Namen (besluit 19).** De plek waar afgeronde items staan, heet na de overstap overal **Archief** (tabblad, blok bij
zoeken, instellingen, meldingen); de handeling blijft afronden. In de code geldt hetzelfde: na de overstap komt het
woord gedaan er niet meer in voor als naam voor die plek of die eigenschap (functies, variabelen, klassen, testnamen,
stukken): de plek is archief, de eigenschap is afgerond (`isAfgerond`). Een kerntest bewaakt dat. De hernoeming
gebeurt in stap D, waar dat deel van de code toch wordt vervangen, en niet eerder: nu betekent `archief` in de code nog
de oude tweede laag.

**Instellingen:** weg zijn Alleen op wifi, de wachttijden per netwerk, Versturen na, Terugzetten kan en (in deel 1)
Gedaan bijhouden: alles blijft. Nieuw: de naam van dit apparaat en de lijst van profielen, de map van de automatische
backup, en Synchroniseren (rode stip, zelf hersteld, niet toegepast, onvolledig).

Invarianten, elk met een test en bewaakt in de app:

- dezelfde handelingen geven dezelfde stand, in elke volgorde en bij elke snede;
- elke getypte tekst is de geldende, een andere versie, of genoemd door een latere;
- geen record verdwijnt;
- een basis bevat alleen bevestigde handelingen;
- weggooien van een knoop wijzigt geen kind; elk item heeft een zichtbare effectieve ouder;
- de backup gaat heen en terug zonder verschil;
- de regelversie gaat nooit omlaag; binnen één profiel loopt de hlc altijd op.

## 14. Prestaties en verbruik

- **Werkelijke omvang nu:** enkele honderden tot enkele duizenden items (2-4 MB). Daar is met de eenvoudigste bouw
  geen probleem. **Bovengrens waarop getest wordt:** 20.000 open en 50.000 gedane items, 2.000 notities van 20 kB.
- **Normen op de telefoon:** een tik ≤ 50 ms, ook tijdens een ronde of rekenwerk; zoeken op naam ≤ 50 ms per toets;
  treffers in notities vullen aan binnen ±0,5 s; openen ≤ 1,5 s. Prestatietests bewaken die normen.
- **Eenvoudig beginnen:** bij de start `boom`, alle open-stukken en de laag lezen vóór het eerste scherm (1-3 MB,
  schatting 30-100 ms); de gedane stukken in rusttijd. Alles in het geheugen.
- **De laag:** handelingen na de basis liggen als uitkomst boven de basis (per geraakt record het hele record). De
  eigen wachtende handelingen liggen daarbovenop en worden na het samenstellen opnieuw toegepast met hun definitieve
  sleutel. Bij een nieuwe basis wordt de laag opnieuw opgebouwd en vergeleken met de oude (gratis controle).
- **De deur open** (apart voorleggen als een meting erom vraagt): eerst alleen de gekozen map (boven ±15 MB aan
  open-stukken), oudere jaren van Gedaan op verzoek, Gedaan per maand (boven ±2 MB per jaarstuk), lange tekst apart,
  een bewaarde zoektekst. Geen daarvan vraagt een omzetting.
- **Verbruik (schatting, niet gemeten):** telefoon op mobiel netwerk 10-18 MB per maand, laptop 20-40 MB per maand.
  Het meeste zit in ronden zonder nieuws; het ritme van hoofdstuk 8 bepaalt het.

## 15. Bouwvolgorde en tests

Elke stap wordt apart voorgelegd en pas na akkoord gebouwd, met tests die falen op de oude code en mutaties. De nieuwe
sync wordt op een eigen tak gebouwd; de gewone app blijft intussen op de oude sync werken en krijgt zijn andere
wijzigingen op de hoofdtak, die regelmatig in de tak wordt bijgewerkt. Er zitten nooit twee syncs in één uitgave.

- **0. Papier:** de regeltabel (versie 5), en **de naad**: de kleine set functies die de rest van de app van de sync
  nodig heeft, met de tussenlaag van stap D. Daarnaast, los: de korte **OneDrive-proef** (een testpagina): "alleen
  aanmaken" bij een gewone PUT (ook twee tegelijk, en na een zoekgeraakt antwoord; ook met keepalive); grootte of
  hash in het antwoord; een net geschreven bestand in een lijstverzoek (ook vanaf een ander profiel); paginering en
  downloadlinks; eTag op generatie.json; twee verzoeken met keepalive bij verbergen op Edge voor Android; de tijd van
  OneDrive; strikt wegschrijven in IndexedDB; of een profiel na een week aangemeld blijft. Voor de kern (A en B)
  hoeft niets gemeten te zijn; de proef moet klaar zijn vóór stap C.
- **De opslagtabel (vóór stap C, met een eigen review).** Hoofdstuk 5, 7, 9 en 11 zijn nu doorlopende tekst. Vóór
  stap C worden ze uitgeschreven als tabel: per schrijfactie de voorwaarde, de mogelijke antwoorden en het gevolg.
  Daarin worden de open punten uit review 10A verwerkt (de identiteitscontrole zonder valse klonen, handeling-behoud
  en een knop Opnieuw uitrekenen, eigen werk bij een andere generatie, de backup met samengestelde niet-bevestigde
  bestanden, waar de klokmeting vandaan komt, de hashes, een nr dat nooit komt). Vóór stap D komt de opdeling van het
  aansluiten in kleine stappen op papier (review 10B), en vóór stap E de omzetting en het stappenlijstje.
- **De kerntest "geen ongebruikte functies"** krijgt op de tak een lijst van functies van de nieuwe kern die nog op
  hun aansluiting wachten; de lijst moet leeg zijn bij de overstap.
- **A. Kern, regels:** het formaat, de sleutel, velden en onvolledige records, tekst met `voort` en `noem`,
  vinkvelden, de effectieve ouder en de sortering, `herhaalt` en `isAfgerond`, de klok met `begrens`, samenpersen, het
  afgeleide id. Eigenschapstests: elke
  volgorde, twee keer toepassen.
- **B. Kern, basis:** `stukVan`, de canonieke vorm, samenvoegen, id- en veld-behoud, de regelversie met zijn
  kerntest, en de omzetting van het oude formaat (nodig om de bestaande tests met hun oude zaaigegevens te blijven
  gebruiken). **Regelsimulatie:** 4 profielen, 10.000 willekeurige handelingen, elke volgorde van binnenkomst,
  willekeurige snedes met weggelaten logbestanden, klokken (+1 jaar, +1 uur, −1 maand, verspringend), gelijke hlc's,
  de vaste samenlopen; orakel: afspelen zonder basis, en de invarianten.
- **C. Opslaglaag, zonder iets weg te halen:** logbestanden, wijzers, koppen, stukken, generatie, de drie
  toestanden, verbergen. **Protocolsimulatie** met een nagebootste OneDrive (409, 404, 412, 429, 5xx, 507,
  paginering, afgekapte bestanden): verloren antwoorden, klonen en teruggezette opslag, een wijzer vóór zijn
  logbestand, gelijktijdig samenvoegen, afbreken na elke schrijfactie, twee vensters, de generatiekeuzes op drie
  profielen in elke volgorde. De nachtrun draait beide simulaties met nieuwe toevalsgetallen.
- **D. Aansluiten:** een **tussenlaag** levert de schermen de vorm die ze kennen (per map: lijsten, items, gedaan) uit
  de nieuwe stand en vertaalt de oude handelingen; zo blijven de meeste DOM-tests staan. Gedaan gaat echt om
  (archiefregels worden items). Dan: het wolkje (na de mockup), de rode stip, Synchroniseren, de schermregels, het
  teken "andere versie" bij items (na de mockup), de prullenbak met Ouder tonen. Prestatietests, ook een tik tijdens
  een trage ronde.
- **E. Backup v2 en de overstap** (hoofdstuk 10 en 11), met het stappenlijstje. De oude sync-code gaat in deze
  uitgave weg. Hierna werkt de app op de nieuwe sync.
- **F. Afronden:** de oude bestanden in OneDrive opruimen (na enkele weken); modules één voor één van de tussenlaag
  naar de boom (padvindersregel).

## 16. Deel 2: losse stappen, later te beslissen

Elke stap krijgt bij de bouw een eigen uitwerking in plan en regeltabel, eigen scenario's in de simulatie, en waar
het een scherm is eerst een mockup. De uitwerking van versie 4 (logboeken-plan-oud-20261219b.md) en de bevindingen
uit review 8A zijn het vertrekpunt.

1. **Opruimen in OneDrive:** losse logbestanden met een logarchief (naam op inhoud, hash in de kop, 400 dagen),
   koppen en stukken, stille wijzers. Nodig binnen maanden, niet op dag één.
2. **Het teken "andere versie" bij lijsten, mappen en contexten** (besluit 14).
3. **Een tak terugzetten** uit een backup, als kopie.
4. **Alles terugzetten binnen de generatie,** ook zonder verbinding met een tweede bevestiging (besluit 6), en
   Ongedaan maken.
5. **Definitief verwijderen** (besluit 4).
6. **Echte koude stukken** en Gedaan bijhouden als grens, met Ouder tonen uit OneDrive (besluit 4 en 11).
7. **Alleen als het nodig blijkt:** een gat in een reeks opgeven, noodkopieën op het apparaat, de knop Backup
   controleren, een herstelbasis.

Daarnaast, los van de sync: de schermen voor contexten, meer links en permanent (fase 8 van het bouwplan), en
bijlagen (niet besloten; het ontwerp laat er ruimte voor: een eigen bestand onder de hash van zijn inhoud, en in het
record alleen een verwijzing).

## 17. Risico's die blijven

- Een fout in de afspeelregels geeft op alle profielen dezelfde verkeerde stand. Daartegen: de eigenschapstests en
  de simulatie, veld-behoud, het feit dat in deel 1 geen enkel bestand wordt weggehaald (elke stand is opnieuw uit te
  rekenen), en de lokale backup.
- Wat nog niet verstuurd is, staat alleen op dat ene apparaat. Het wolkje toont het aantal en wordt na een dag
  oranje.
- De overstap hangt af van het stappenlijstje (besluit 5); alles is te herstellen uit de backup van stap 2.
- "Alleen aanmaken", de paginering of keepalive werkt anders dan verwacht. De OneDrive-proef stelt dat vast vóór
  stap C.
- OneDrive groeit in deel 1 met elke dag gebruik, tot stap 1 van deel 2 er is.
- Er wordt niet proefgedraaid: het eerste echte gebruik is de overstap. Daartegen: de simulaties, de OneDrive-proef,
  de backup van stap 2 (waarmee terug naar de oude versie kan) en het feit dat deel 1 nooit iets weghaalt.
- De getallen voor schaal en verbruik zijn schattingen; ze worden na de overstap gemeten op echt gebruik.
