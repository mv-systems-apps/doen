# doen — ontwerp

Vijfde app naast golf-score, trends, events en thuis. Acties en notities voor één persoon, op meerdere
apparaten (telefoon, laptop) en in meerdere vensters tegelijk. Gegevens in de eigen OneDrive.

Status (1-1-2027): in gebruik, versie 1354C15-00E, formaat 135295D-225. Dit document beschrijft de app **zoals hij
nu is**. Hoe het zo gekomen is, met de reden van elke keuze en de versie, staat in `bouwlog.md` (bouwplan en log
12a–14w en verder); bij twijfel over een regel daar zoeken op het onderwerp. Gekloond van thuis (1352906-007);
volgt `apps-basis/conventies.md`, behalve waar §9 een bewuste afwijking noemt.

Voorbeelden en testdata gebruiken verzonnen namen (de repo is openbaar).

---

## 1. Uitgangspunten

- Eén persoon. Geen "wie", geen samenvoegen tussen personen.
- Veilig met meerdere apparaten en vensters: niets gaat verloren, ook niet offline, ook niet als Android de app op
  de achtergrond afsluit.
- Nooit een onleesbaar, ongeldig of leeg bestand overschrijven; nooit stil iets kwijtraken.
- Werken in één gekozen **map**; wisselen via Mappen.
- Eén bestand per map: alleen de gekozen map (en wat in de wachtrij staat) wordt ververst, dus weinig dataverkeer.
- Snel: één keer inlezen per bestand en alleen wat nodig is, één keer verwerken, alleen tekenen wat zichtbaar is,
  lange lijsten per 50.
- Zelfde uiterlijk en bediening als thuis. Bijna geen uitlegteksten.

## 2. Begrippen

| begrip | betekenis |
|---|---|
| **Item** | Eén ding. Soort `actie` (rondje, kan datum en herhalen hebben) of `notitie` (blaadje, geen datum). Omzetten kan altijd. |
| **Map** | Een werkgebied ("Huis", "Werk"). Eigen bestand, eigen kleur. Favoriet (ster, eigen volgorde) of Overig (↓). |
| **Lijst** | Een blok binnen één map. Favoriet (ster, volgnummer) of Overig (↓); de andere op naam. |
| **Lijst?** | Items in een map zonder (bestaande) lijst. Grijs en schuin. |
| **Map?** | Items zonder map, in `doen.json`. In Mappen onderaan onder de kop "Zonder map", alleen als er iets in staat; zonder lijsten. Grijs en schuin. |
| **Nieuw** | Een actie die via de invoerbalk is toegevoegd en nog niet bekeken (`nieuw=1`, nooit een datum). |
| **Vastgezet** | Een item met de punaise: in elk filter bovenaan. |
| **Belangrijk / Onbelangrijk** | Prioriteit van een item (`prio` hoog: rood uitroepteken, bovenaan in zijn blok; laag: blauwe pijl omlaag, onderaan). |
| **Gedaan** | Afgevinkte acties en gedane notities van een map, in het mapbestand (op alle apparaten gelijk). |
| **Archief** | Wat na de bewaartijd uit Gedaan is gearchiveerd, per map, in het mapbestand; in beeld samen met Gedaan (tabblad Gedaan). |

### Woordenlijst: scherm, code, bestand
Sinds formaat 135295C-276 heten de velden en de code zoals het scherm.

| Op het scherm | In de code | In het bestand | Heette eerst |
|---|---|---|---|
| Uitgesteld, Uitstellen, Hervatten | `uitgesteld…` (uitgesteldStand, uitgesteldWissel) | veld `uitgesteld` van een item | `wacht` |
| Inbox (het blok heet Nieuw) | `inbox`; het blok heeft de sleutel `nieuw` | veld `inbox` van een item | `nieuw` |
| Gedaan | `gedaan…` (gedaanStand, .gedaanrij) | `klaar` op een item; deel `archief` | `log…` (alleen in de code) |
| Vastgezet, punaise | `vast`, `pin…` | veld `vast` van een item; veld `vast` van een map (universal pin) | |
| Volgen | `volg…` | veld `volg` van een item | |

Bewust niet hernoemd: de handeling `logZet` (staat in wachtrijen), `LOG_SOORTEN` (het archief als logboek in de kern),
alles van het logboek zelf, en `wacht` waar het de Ongedaan-tijd van een handeling of `mapDoel.wacht` is.

## 3. Bestanden

De app-map in de eigen OneDrive, `Apps/Doen`. Daarin:

| bestand | inhoud |
|---|---|
| `doen.json` | centraal: `versie`, `instellingen`, `mappen` (id → record), `items` van Map? |
| `doen_<mapid>.json` | per map: `versie`, `map` (id en naam, als vangnet), `lijsten`, `items`, `archief` |
| `backups/doen_backup_JJJJMMDD.json`, `backups/doen_<mapid>_backup_JJJJMMDD.json` | dagbackups, per bestand, in de submap `backups` (de app maakt hem) |
| `doen-klok.json` | klokmeting (niemand haalt het op) |
| `doen_voor_terugzetten.json`, `doen_<mapid>_voor_terugzetten.json` | stand van vóór terugzetten |

- De bestandsnaam bevat de **id** van de map, niet de naam: hernoemen raakt geen bestand. Het mapbestand bevat zelf
  ook id en naam.
- `SCHEMA` in de code is de enige veldtabel (lezen, schrijven, wijzigen); vaste id's van vijf tekens, platte records,
  onbekende velden blijven bewaard, één record per regel. `lijsten` staat als reeks, de andere delen als
  `{ id: record }`; lege delen blijven weg (behalve `items`). Een nieuw optioneel veld is geen formaatwijziging; een
  formaatwijziging krijgt een omzetting en wordt na het lezen meteen in het nieuwe formaat geschreven (elk apparaat loopt
  daarvoor één keer alle mappen langs, `formaatNagekeken`). De app leest alleen nog 51E; een ouder bestand geeft een
  melding en blijft staan.
- Optioneel deel `verwerkt` per bestand: per apparaat de kenmerken (`hid`) van recent verwerkte handelingen, zodat een
  upload waarvan het antwoord verloren ging niet nog eens wordt toegepast (14 dagen, hooguit 300 per dag).

| soort | velden |
|---|---|
| `map` (centraal) | `naam`, `notitie`, `link`, `kleur` (sleutel uit de vaste reeks), `fav` (volgnummer), `prio` (`laag` = Overig) |
| `lijst` (in map) | `id`, `naam`, `notitie`, `link`, `fav`, `prio` (`laag`) |
| `item` | `naam`; `soort` (`notitie`, zonder = actie); `lijst`; `notitie`; `link` (alleen https); `datum`, `herhaal`, `maanddag`, `herhaalNa` (`1`: de volgende keer telt vanaf de dag van afronden; alleen bij een datum op een dag); `klaar` (gedaan, tijdstip); `vast` (`1`); `prio` (`hoog`/`laag`); `nieuw` (`1`); `van` (gedane kopie: id van de herhalende); `archief` (id van zijn regel in Archief); `op`/`opu` (aangemaakt, lokaal/wereldtijd); `ontv` (aangekomen door verplaatsen, wereldtijd); `gew` (per veld de wereldtijd van de laatste wijziging, `naam=… notitie=…`, §4.2) |
| `archief` | `naam`, `tijd`, `gewijzigd`, `datum`, `herhaal`, `notitie`, `lijst`, `link` (te wijzigen met logZet), `wat` (`notitie`) |
| `instellingen` (centraal) | `archief.bewaren` (aantal regels, 0 = uit), `gedaan.bewaren` (bewaartijd, standaard 3 maanden), `opruimen.tot` (na terugzetten) |

**Oudere gegevens** (blijft, want het kan nog in bestanden of in een ander venster staan):
- Archief-regels van vóór formaat 51C: zonder lijst, notitie en herhaling; tellen alleen bij Alles. Het oude veld
  `volledig` vervalt bij het lezen en verdwijnt bij de volgende keer schrijven.
- Gedane kopieën zonder `maanddag`: bij terugzetten blijft de maanddag van de herhalende ongemoeid.
- **Herhalen: vast schema of na afronden.** In het bewerkscherm is de zesde knop van de herhaalrij, onder
  Herh., de schakelaar Na afr. (bij een datum op een dag en bij een periode); in de lijst heeft het herhaalicoon dan een
  stip. Uit is een vast schema (zoals altijd: de volgende keer volgens het schema, na te laat de eerstvolgende in de
  toekomst), aan is na afronden (één stap na de dag van afvinken; de gewenste dag van de maand vervalt). Bij een periode
  (week, maand, kwartaal, jaar) is de volgende keer de periode van dezelfde soort waarin die dag valt: "december"
  met elk kwartaal, afgevinkt op 20 januari, wordt april; op tijd afgevinkt blijft het maart. Een oudere versie kent
  `herhaalNa` niet en houdt het vaste schema aan.
- **Morgen** in de datumregel van de lijst en in het bewerkscherm: het eigen icoon (de ring met de pijl) en de kleur
  van Later, zoals vandaag zijn groene icoon heeft.
- Een eerder ingestelde waarde voor Gedaan bijhouden die niet meer in de keuzelijst staat: staat erbij zolang hij geldt.
- Handelingen zonder wereldtijd (`tu`, uit een venster met een oudere versie): bij een botsing wint die wijziging, met melding.
- Notities met een klaar-moment van vóór `NOTITIE_GEDAAN_VANAF`: worden open gezet; elk apparaat loopt daarvoor één keer
  alle mappen langs (`NAGEKEKEN`).
- Bestanden in een formaat ouder dan `OUDSTE_FORMAAT`: worden niet gelezen (melding).

Formaat **135295D-225** (Gedaan bijhouden tot 5000; alleen het nummer, niets om te zetten): een oudere versie leest zo'n bestand niet en schrijft niets ("App bijwerken").

### Formaat 135295C-276: omzetting
- De velden `wacht` en `nieuw` van een item heten `uitgesteld` en `inbox` (ook in `gew`). De app leest het vorige
  formaat (1352909-51E) nog en zet het bij het lezen om (`MIGRATIES`, `veldenHernoemen`); dat geldt ook voor backups.
- Eén keer per apparaat gaat de app alle mappen langs en schrijft ze in het nieuwe formaat terug (`formaatNagekeken`):
  eenmalig één ophaalronde per map. De dagbackup van vóór het schrijven blijft zoals altijd staan.
- Een wijziging die nog van vóór de update in de wachtrij staat, krijgt bij het laden de nieuwe veldnaam
  (`handelingNaarNu`).
- Een apparaat dat nog niet is bijgewerkt, leest een omgezet bestand niet ("gemaakt door een nieuwere versie van de app.
  Werk de app bij."). Telefoon en laptop dus kort na elkaar bijwerken.

## 4. Synchroniseren

### 4.1 Basis (als thuis)
- Lokaal eerst: kopie per bestand in IndexedDB, elke wijziging een **handeling** in één wachtrij, meteen lokaal
  toegepast. De opgeslagen wachtrij is de waarheid; vensters voegen hun wachtrij samen (`wegHids`).
- Schrijven met `If-Match`; bij 412 opnieuw lezen, de wachtrij opnieuw toepassen, opnieuw schrijven (hooguit 4 keer
  412 per bestand, harde grens 8).
- Handelingen op de oude waarde (oud → nieuw; al nieuw → niets; anders botsing, §4.2). Elke handeling heeft `hid`,
  `t` (lokaal), `tu` (wereldtijd, gecorrigeerd met het gemeten klokverschil) en `fv` (formaat).
- Versturen: meteen na een eigen wijziging, bij openen, bij terugkomen, bij weer online, naar de achtergrond met iets
  in de wachtrij; elke paar minuten zolang in beeld; binnen 30 s na een geslaagde ronde zonder iets klaar niet
  opnieuw. Na een mislukte ronde 10 s, 30 s, 1 min, hooguit 5 min.
  Microsoft te druk (429/503 met `Retry-After`): geen ronde voor die tijd om (ook niet direct na een eigen wijziging),
  wolkje "even wachten", daarna vanzelf één ronde; hooguit 10 minuten; zonder `Retry-After` zoals een gewone fout.
  Een mapbestand dat weg is (melding): daarna niet elke ronde opnieuw zoeken, wel na "Nu synchroniseren", terugkomen in
  de app, een andere doen.json of iets te versturen voor die map; het wolkje blijft "niet gelukt".
  Geen toegang meer halverwege een ronde: wat al geschreven was, eerst op het apparaat bewaren (kopie en wachtrij).
- Meerdere vensters: `navigator.locks` (één ronde tegelijk, token één tegelijk, apparaatkenmerk), `stand`-kenmerk en
  het venster-kanaal (een opslag in het ene venster leest het andere meteen in).
- Klokcontrole tegen de nieuwste servertijd die het apparaat kent; bij een verdachte klok niet opruimen en geen
  dagbackup. Meten (klokverschil, of een verdachte klok): één keer per ronde een klein eigen bestand `doen-klok.json`
  schrijven (met een streepje: nooit een mapbestand); de gegevensbestanden krijgen daardoor geen nieuwe versie. Onleesbaar, leeg, nieuwer of verdwenen bestand: niets schrijven, melding.
- `navigator.storage.persist()`: de browser mag de opslag dan niet zelf opruimen (Instellingen toont ja/nee).
- **Ondergrens van de browser:** Chromium of Edge 94, Safari 16.4, Firefox 93 (uit de documentatie, niet op een toestel geprobeerd). De kern van de nieuwe sync gebruikt eigen velden van een klasse (`#veld`, `#veld in x`) en een `static { }`-blok; een oudere browser kan het hele script niet lezen en toont dan een leeg scherm, ook voor de rest van de app. Het verkeer met OneDrive van de nieuwe sync pakt logbestanden in en uit met `CompressionStream` en `DecompressionStream`; die zijn er in Firefox pas vanaf 113 (Chromium 80, Safari 16.4). De app gebruikt dat verkeer nog niet.
- **Alleen op wifi** (Instellingen › Synchroniseren; per apparaat; standaard uit; alleen te zien als de browser het soort verbinding meldt, dus op Android): op mobiel netwerk wacht de vaste ronde (niets ophalen, niets versturen); het wolkje zegt "wacht op wifi · n". "Nu synchroniseren" gaat één keer toch (een tik op het wolkje opent Instellingen, zoals altijd). Terug op wifi of de instelling uit: vanzelf verder. Een map die nog niet op het apparaat staat wordt niet vanzelf opgehaald: in de lijst staat "Wacht op wifi" met de knop Nu ophalen (alleen die map, één keer).
- **Trage verbinding:** bij downloaden geldt de tijdsgrens per stuk (10 s zonder nieuwe bytes = afbreken); een trage maar levende download komt binnen. Een verzoek dat door de grens is afgebroken heet "trage verbinding" (wolkje en Instellingen), niet offline (het is het een of het ander, nooit allebei), en de app probeert het na de wachttijd vanzelf opnieuw.
- **Maximale bestandsgrootte:** een bestand groter dan 20 MB wordt niet opgehaald; ophalen meldt dat zelf (te groot) en elke plek die de inhoud leest toont het als bij een onleesbaar bestand ("is te groot"), ook bij Backups.
- **Afmelden met meer vensters:** afmelden stuurt een bericht naar de andere vensters; die maken hun geheugen leeg en tonen het aanmeldscherm. Elke ronde leest aanmelding en map vers van het apparaat, en een ronde die onderweg was zet na het afmelden niets terug.

- **Versturen na · wifi** en **Versturen na · mobiel** (Instellingen › Synchroniseren; per apparaat; 1,5 s, 10 s, 30 s, 1 min, 2 min; standaard wifi 1,5 s, mobiel 10 s): hoe lang na de laatste wijziging de app wacht met versturen. Op het mobiele netwerk geldt mobiel, op wifi of als de browser het soort verbinding niet meldt (laptop) wifi; het veld voor mobiel staat er alleen als de browser het meldt. Langer is minder vaak het hele mapbestand uploaden. Onder elk een grijze statusregel met de grootte van wat er voor de gekozen map verstuurd wordt en een advies ("Huis: 340 kB · advies 30 s"): tot 100 kB 1,5 s; tot 500 kB 10 s (wifi 1,5 s); tot 1 MB 30 s (wifi 1,5 s); daarboven 1 min (wifi 10 s). De vaste ronde (elke 3 minuten), het verlaten van de app en Nu synchroniseren versturen altijd meteen wat er wacht; daarom gaat de keuze niet verder dan 2 minuten. Ophalen verandert niet. Per apparaat omdat de afweging per apparaat verschilt (telefoon op mobiel netwerk, laptop op wifi), zoals Alleen op wifi; een keuze voor alle apparaten zou in het bestand moeten staan en dat is een formaatwissel.
- **Comprimeren** (altijd; geen instelling): de app schrijft de bestanden van Doen ingepakt (gzip) naar OneDrive, onder dezelfde naam. Lezen kan altijd beide: een ingepakt bestand herkent de app aan de eerste twee bytes. Uitpakken hooguit 50 MB; beschadigd (het controlegetal klopt niet) of te groot: niet te lezen, melden en niets schrijven. Backups en de stand van vóór het terugzetten blijven gewone tekst. Aanzetten pas als alle apparaten bijgewerkt zijn (een oude versie kan een ingepakt bestand niet lezen). In Windows opent de Verkenner een .gz-bestand zelf.

- **De ronde rekent met het hoofdbestand van nu.** In een ronde gaat het hoofdbestand vóór de mappen (alleen een map die hier net is aangemaakt gaat ervoor: eerst zijn bestand, dan de regel). De instellingen voor een mapbestand (bewaartijden) komen uit het hoofdbestand zoals het in die ronde is gelezen of geschreven; is het niet gelezen, dan ruimt de ronde niets op en kort hij het archief niet in. Een map telt pas als verdwenen als het verse hoofdbestand dat zegt; zonder gelezen hoofdbestand wachten de wijzigingen. Breekt een ronde af, dan is wat al geschreven was wel als kopie op het apparaat bewaard.
- **Een afgebroken bewaring op het apparaat** (de browser breekt het vastleggen af, bijvoorbeeld bij volle opslag) is een fout: de melding "Opslaan niet gelukt" en het synchroniseren loopt door.
- **Versturen na 2 minuten en het apparaat dichtklappen:** de wijziging blijft in de wachtrij op dat apparaat en gaat mee zodra de app daar weer opent. Bij het verlaten van de app plant de app wel een ronde, maar een sluitend venster maakt die niet altijd af. Bewust zo.
- **Terugzetten:** ook zonder verbinding ruimt de app tot en met de dag van terugzetten niets op. Heeft een backup van het hoofdbestand lagere bewaarinstellingen dan nu, dan staat dat erbij vóór je bevestigt.
- **Een waarde die deze versie niet kent** in prioriteit of afvinkdatum: op het scherm als leeg, in het bestand ongewijzigd.

### 4.2 Botsingen tussen eigen apparaten
- De wijziging die echt het laatst is gedaan wint, niet wie het laatst synchroniseert: `tu` van de handeling tegen de
  tijd van dat veld in `gew` van het item. Alleen velden met een botsingsregel krijgen een tijd (niet `klaar`,
  `archief`, `maanddag`, `van`). Tijden ouder dan 30 dagen ruimt de app op. Zonder tijd (oud item, tijd opgeruimd):
  de laatste die binnenkomt.
- Alleen bij tekst (naam, notitie, link) een melding (ook als jouw versie wint). Jouw versie won: "… was
  intussen ook gewijzigd" met **Andere terugzetten**. Jouw oudere tekst verloor: "… is later op een ander apparaat
  gewijzigd" met **Toch mijn versie**. Bij alle andere velden (datum, lijst, herhalen, punaise, prioriteit, inbox,
  uitstellen, volgen, het veld `vast` van een map) stil. Eén melding per item en veld, bewaard (`botsingen`) tot je
  tikt, ook na afsluiten. Altijd een regel in het logboek, met regeleindes.
- Technische velden: `klaar` de nieuwste wint stil; `maanddag`, `van`, `archief`, `fav` de laatste stil.
- Afvinken van een herhalende draagt `voorKlaar`: is hij intussen elders verder afgevinkt, dan vervalt het hele
  afvinken stil (geen dubbele regel, geen terugschuivende datum).

### 4.3 Meerdere bestanden
- Elke handeling heeft een doel `b`: `""` = `doen.json`, anders de map-id.
- **Een ronde** behandelt `doen.json`, de gekozen map en elk bestand waarvoor nog handelingen wachten (die eerst);
  tijdens zoeken met `/` (alleen zolang Lijsten in beeld is) en bij de lokale backup ook de andere. Per bestand het item opvragen met `$select` (id, eTag, size,
  lastModifiedDateTime en expliciet de downloadlink); komt de link toch niet mee, dan één keer zonder `$select` en de rest van de
  sessie zonder. De inhoud alleen bij een andere eTag, via de downloadlink.
- Mislukt één bestand, dan gaan de andere door.

### 4.4 Wisselen van map
- Kiezen in Mappen; de gekozen map geldt per apparaat (Instellingen › Openen met; Laatste of een vaste map; Map? alleen zolang er nog geen mappen zijn; daarna vervalt die keuze naar Laatste).
- Met een kopie meteen tonen, daarna de eTag controleren. Zonder kopie: ophalen; offline niet, met melding.
- Kopieën van eerder geopende mappen blijven op het apparaat, zodat offline wisselen meestal werkt.

### 4.5 Verplaatsen naar een andere map
- Twee handelingen met dezelfde item-id: `ontvang` (doel, het hele item) en daarna `vertrek` (bron, met `basis`:
  wat intussen in de bron veranderde gaat als `zet` mee naar het doel). Halverwege mis: hooguit even in beide
  bestanden, nooit in geen van beide; dezelfde id in twee bestanden ruimt de app op (de nieuwste `ontv` wint, regel in
  het logboek).
- Naam bezet in het doel: "Bellen [Huis]". Doel zonder kopie: online eerst ophalen, offline niet.
- Een wijziging aan een item dat elders verhuisde, gaat naar waar het nu staat; nergens: melding met de waarde.

### 4.6 Map aanmaken en verwijderen
- Aanmaken: eerst het bestand (`conflictBehavior=fail`), dan de regel in `doen.json`. Bestaande naam: "Werk 2".
- Verwijderen: vraag met het aantal items; open items naar Map? (lijst vervalt), Gedaan en Archief gaan met het
  bestand naar de prullenbak van OneDrive. Pas na de Ongedaan-tijd verstuurd; vlak ervoor vers opgehaald (offline met
  een kopie ouder dan een dag kan het niet); een onleesbare regel: niet weg. Elders verwijderd terwijl hier nog iets
  wacht: "Terugzetten met mijn wijzigingen".

## 5. Schermen

Vaste titelbalk, scrollend midden, onderbalk met invoer, tabbalk (instelbaar), vegen tussen tabbladen (op Lijsten
eerst langs de filters; niet op koppen; op de zoekbalk met de tabbalk in beeld alleen de filters, rondom: Lijsten en
Gedaan, Mappen niets, niet tijdens zoeken). Vier tabbladen: **Mappen**, **Lijsten**, **Gedaan**, **Instellingen**. De
app opent op Lijsten. Terug op Lijsten zonder iets erboven: "**Doen** afsluiten?" met alleen Nee (gevuld, met de focus; met een muis ook Ja);
nog eens terug sluit de app. De vraag staat op de eerste stap van de geschiedenis (de onderste laag is dan weg, het
venster heeft geen eigen stap): een geïnstalleerde app op Android sluit alleen op de echte terugknop, niet op een stap
terug vanuit de code. Nee, het kruisje of Escape:
de vraag dicht en de onderste laag terug. **Ja** staat er alleen met een muis (laptop) en stapt zelf terug.

Titelbalk: app-icoon, op Lijsten en Gedaan de gekozen map in zijn kleur (ook de statusbalk; een tik: naar Mappen),
elders "Doen" in leisteen (een tik: naar Lijsten); past de naam niet, dan alleen het icoon. Verder de status
(wolkje, naar Instellingen), dan van links naar rechts: (instelling) licht/donker: zon, maan of de halve cirkel
(volg de instelling); een tik gaat de drie rond (zie Weergave hieronder); (instelling) Per lijst / Eén lijst: het icoon van de
huidige stand, een tik wisselt, alleen op Lijsten met een map; (instelling) helemaal rechts
het doosje van Gedaan.

### 5.1 Mappen
- Huidig (de gekozen map, streep in de mapkleur, doosje naar Gedaan rechts in de kop), Favorieten (eigen volgorde met
  grepen), Mappen, Overig (dicht); Map? onderaan onder de vaste kop "Zonder map": alleen als er een open of gedaan item of een archiefregel zonder map is, of er nog geen mappen zijn; gekozen staat hij bovenaan onder Huidig, ook leeg. Ster of ↓ achter de naam alleen bij Huidig.
- De hele regel kiest de map (naar Lijsten, filter Alles); het pijltje rechts opent het **mapscherm**.
- **Leesvenster van een map of lijst**: volgens Instellingen › Vegen › Mappen en lijsten (standaard naar links
  vegen; Mappen en een lijst in het mapscherm) of een tik op het linkteken. Links het icoon in de mapkleur, rechts ster, potloodje (bewerken) en kruisje; naam
  voluit, notitie en link, aantallen (open; een map zonder kopie hier: zonder aantallen).
- Het **linkteken** achter een naam (actie, notitie, map, lijst, lijstkop) opent standaard niet de link zelf, maar het
  leesvenster (te vaak per ongeluk); in Gedaan en bij zoeken in alle mappen doet een tik wat de regel doet.
  Instelling Lijsten › **Linkteken** (per apparaat): Volgen (de link zelf; handig op de laptop), Leesvenster, of
  Uit (standaard): het teken blijft zichtbaar en een tik doet wat een tik op de regel doet.
- Invoer "Map": typen filtert, Enter opent het mapscherm van de bovenste, + maakt aan. Zoekmenu: `*` (favoriete
  mappen), `^` (Mappen met een pin; de mappen waar iets vastgezet in beeld staat) en `#` (tag in de notitie van
  een map).
- Geen tellers per map (die kloppen alleen voor mappen met een kopie).
- **Universal pin**. Het hoofdbestand houdt per map één veld bij,
  `vast`: vanaf wanneer er in die map iets vastgezet in beeld staat. Leeg (niets), `1` (nu), of de eerste dag waarop
  een uitgesteld vastgezet item terugkomt; elk apparaat vergelijkt die dag zelf met vandaag. Wat gedaan is of voor
  onbepaalde tijd uitgesteld telt niet. Het veld is afgeleid van het mapbestand en wordt alleen gezet door een apparaat
  dat die map in de ronde ervoor goed heeft gesynchroniseerd, zonder iets voor die map in de wachtrij (`pinVeldBij`);
  een verouderde kopie zet het dus nooit, en de laatst gedane wijziging wint. De wijziging gaat één ronde later mee;
  het hoofdbestand wordt alleen geschreven als de waarde verandert. Geen extra ophalen: het hoofdbestand gaat elke
  ronde al mee, en het werkt ook voor mappen zonder kopie op dit apparaat. Een map die hier in het geheugen staat (de
  gekozen map, of met eigen wijzigingen onderweg) telt de app zelf, zodat je eigen wijziging meteen klopt.
  **Scherm:** in Mappen een punaise (20 px, zo groot als de ster) bij elke map waar iets vastgezet in beeld staat; op Lijsten in de kop Vastgezet
  direct rechts van de punaise een seintje "+n" (zonder eigen punaise; het plusje zegt dat er nog meer is) met het aantal ándere mappen (de kop staat er dan ook als de eigen map niets vast heeft; niet
  tijdens zoeken); een tik opent het tabblad Mappen met `^` in het zoekvak (alleen de mappen met een pin;
  zonder focus, dus geen toetsenbord; terugpijl of kruisje toont alle mappen weer). Zonder map telt niet mee. Na de update vult het veld zich per map
  zodra een apparaat die map synchroniseert; één keer zoeken in alle mappen (/) zet alles in één keer goed.
  Wat kan afwijken: valt een apparaat uit tussen het schrijven van de map en van het hoofdbestand, of lopen de klokken
  uiteen, dan staat het veld even fout tot een apparaat die map weer synchroniseert.
- **Mapscherm**: kop met mapicoon, naam, potlood (naam, kleur, notitie, link, ster/↓, verwijderen), de notitie
  eronder; blokken Lijst? (dicht), Favorieten, Lijsten, Overig; een lijst opent het **lijstscherm** (acties en notities
  van die lijst, twee blokken, sorteerknop; tijdens zoeken daaronder grijs **Elders in <map>** met wat in andere lijsten
  en Lijst? past, met de lijst in de regel; + blijft in deze lijst). Invoer: typen filtert lijsten en items, + en Enter maken een lijst (in een
  lijst: een actie). Regels zoals op Lijsten; een tik opent het bewerkscherm eroverheen.
- **Tags per map.** Bij `#` staat er een kopje per map (icoon en naam) met daaronder de tags van die map, uit notitie en standaardtags; bij doortypen vallen mappen zonder passende tag weg. Een tik op een tag opent het bewerkscherm van die map; de map zelf wordt niet geladen. Alles komt uit het geladen overzicht.

### 5.2 Lijsten (de gekozen map)
- Filters (40 px, icoon en aantal, in hun tint, alleen het gekozen met vlak): **Alles · Nu · Later · Ooit · Herhaal**.
  De aantallen tellen open acties (en notities bij Alles en Ooit). Dubbeltik op het gekozen filter en lang indrukken
  op een filter: instelbaar (Instellingen › Vegen › Filterknoppen; standaard allebei Niets).
- Blokken (`lijstenBlokken`), elk inklapbaar met aantal: **Vastgezet**, **Nieuw** (alleen bij Alles, nieuwste eerst),
  **Lijst?**, de lijsten (favorieten, dan op naam, Overig laatst en dicht). Geen blok Gedaan meer: wat gedaan
  is staat in het tabblad Gedaan; tijdens zoeken (of met `>`) staat het onder wat open is, zie **Zoekresultaat**; een tik opent het venster zoals in Gedaan (geen sprong naar het tabblad). **Eén zoekfunctie** (`gedaanPast`, `zoeker`): Lijsten, zoeken in alle mappen en Gedaan zoeken hetzelfde (naam en notitie, `#` op tags); `>` alleen wat je volgt, `&` alleen herhalend; `^ ! - .` laten op Lijsten geen gedane regels over en tellen in Gedaan niet. In Gedaan zoekt `/` (of `*`) in Gedaan van alle (favoriete) mappen. In een filter verdwijnen lege lijsten; bij Alles blijven ze. Belangrijk
  bovenaan, onbelangrijk onderaan in een blok. Te laat: rode datum. Notities alleen bij Alles en Ooit.
  Altijd: in de kop van een lijstblok een ster
  (favoriet) of ↓ achter de naam (na het linkteken); geen extra koppen, de volgorde blijft.
  Kop van Vastgezet: alleen de punaise (het woord voor de schermlezer); in dat blok geen punaise in de regel, elders wel.
- Menu van de titelbalk: met het toetsenbord of een schermlezer via de knop **Menu** (pas zichtbaar met focus,
  links in de titelbalk). Verder **lang indrukken** (telefoon, met een tril) of **rechtsklikken** (laptop) ergens op de titelbalk; de klik erna doet niets. Wat er op dat scherm kan: Op datum / A–Z, Per lijst / Eén lijst, Acties / Notities (vinkjes; per apparaat), en altijd **Weergave**: één regel met rechts drie knopjes (Licht, Donker, Volg instelling; zonder zichtbare naam, 4 px rondom), de gekozen met een kader; een keuze laat het menu open. Opent onder je vinger of de muis, binnen het scherm; met de menutoets rechts, met de focus erin.
- **Het toetsenbord in de lijst, stap 3**. Een stop is een regel of een klapbare kop van het scherm in beeld. **Erin:** pijl omlaag in het zoekvak of Alt+J gaat naar de eerste regel. **Lopen:** pijl omlaag en omhoog langs de stops, Home en End naar de eerste en laatste. Pijl omhoog op de bovenste stop gaat naar het zoekvak. **Op een kop:** pijl links klapt het blok dicht, pijl rechts open. **Op een regel:** alleen navigeren: Enter opent (zoals een tik), de menutoets of Shift+F10 opent het menu van de regel (een keuze daar met Enter). Verder doen toetsen niets met de regel: geen afronden met spatie, geen verwijderen met Delete, geen letters (gekozen nadat doortypen na een notitie ongemerkt een actie verwijderde). Een letter of teken gaat naar het zoekvak. **Escape** op een stop gaat naar het zoekvak. **Typen:** staat de focus niet in de lijst en niet in een tekstvak, dan gaat wat je typt naar het zoekvak (niet in Instellingen, niet met een venster of menu open). Het overzicht (Alt+?) heeft de groep "In de lijst".
  Haal je de focus zelf van de lijst, dan zet de app hem
  er niet meer op; alleen als de regel met de focus verdwijnt (verwijderd, afgerond) gaat hij naar de volgende. Een knop
  met een menu meldt open en dicht en krijgt na sluiten de focus terug.
- **Morgen** (naast Vandaag) in de rij iconen van het menu van een regel en bij de muis: zet de datum op morgen en haalt een uitstel weg, met Ongedaan maken; de ring met de pijl, in de kleur van Later als het al morgen is, anders grijs. Niet bij een notitie of een herhalende met een periode. Een bewaarde keuze (menu of knoppen bij de muis) zonder Morgen krijgt hem direct na Vandaag, in de stand van Vandaag; andere nieuwe knoppen komen er achteraan bij.
- **Knoppen bij de muis.** Alleen met een muis. Op de regel onder de muis, of op de regel met de focus van het toetsenbord, staat rechts (links van de punaise en de prioriteit) een rijtje knoppen van 36 px. Welke knoppen en in welke volgorde kies je zelf (Instellingen › Lijsten, onder Knoppen bij de muis; per apparaat): alle handelingen uit het menu van een open regel, elk met een schakelaar en een greep om te verslepen. Standaard aan, in deze volgorde: afronden en volgen (vlag), Vandaag, punaise (gevuld als hij vaststaat), uitstellen (of hervatten) en leesvenster (oog); uit: afronden, welke lijst?, naar of uit inbox, volg link, belangrijk, onbelangrijk, verwijderen. Een knop die bij een regel niet kan (Vandaag bij een notitie, Volg link zonder link) staat daar niet. Een bewaarde keuze blijft geldig als er later een knop bijkomt: die komt er uit achteraan bij. In **Gedaan** een eigen rijtje, ook instelbaar (Instellingen: kopjes In Lijsten en In Gedaan): terugzetten (bij een regel uit het archief Opnieuw), leesvenster, volgen (of niet meer volgen; de vlag gevuld als de regel gevolgd wordt) en verwijderen; standaard de eerste drie aan, verwijderen uit. De hint noemt de toets ("Uitstellen (U)"). Het rijtje ligt over het eind van de tekst (de regel verspringt niet), met een verloop. Een knop krijgt geen eigen achtergrond bij aanwijzen; de hint zegt welke het is. Er is één balk die naar de regel verhuist. De knoppen zijn er niet voor de schermlezer of de Tab-toets: het menu en de toetsen doen hetzelfde. Knoppen bij de muis staat standaard aan (Uit, Aan; alleen zichtbaar met een muis); het menu en de toetsen bieden altijd alles. Er staan zoveel knoppen als passen, in je eigen volgorde: het rondje en minstens 120 px van de tekst blijven vrij, wat niet past valt achteraan af (in een smal venster bedekte het rijtje de hele regel).
- **Slepen met de muis.** Alleen met een muis, alleen op Lijsten. Een open regel van de gekozen map sleep je naar de **kop van een lijst** (ook Zonder lijst als die kop er staat, ook een dichtgeklapt blok): het item komt in die lijst en gaat, zoals bij Welke lijst?, uit Nieuw. Melding "*naam* naar *lijst*." met **Ongedaan maken** (zet ook de inbox terug). Tijdens het slepen: de regel is licht, een kaartje met de naam volgt de muis, de kop onder de muis krijgt een kader; bij de boven- en onderrand (56 px) schuift het scherm mee. De eigen lijst is geen doel. Loslaten naast een kop of Escape: er gebeurt niets. Slepen begint pas na 6 px; een klik blijft een klik. Geen volgorde slepen, niets op de telefoon. Zonder lijstkoppen (zoeken, één lijst zonder koppen) valt er niets te slepen. Het rondje, de knoppen bij de muis en het linkteken zijn geen beginpunt.
- **Zoektekens en de filterknoppen.** Het zoekvak is een tijdelijke zoekopdracht, de knoppen zijn de blijvende weergave: `&` (herhalend), `.` (vandaag), `:` (morgen), `[` (open vakjes) en `>` (gevolgd) blijven in het vak staan en filteren bovenop wat de knoppen doen; vak leeg is weer wat de knoppen aangeven. Zolang het teken in het vak staat licht de knop op: Herhaal (Lijsten en Gedaan), de vlag (Gedaan) en Nu met de stip in de ring en een groen kader (gekozen: groen gevuld). Een tik op de knop verandert het vak niet. Een **spatie vooraan** in het zoekvak schakelt alle tekens uit (ook `@` en `=`): de rest is letterlijke zoektekst. De filterbalk van Lijsten blijft staan bij schuiven. Tijdens zoeken staat op Lijsten geen filter aan; een tik op een filterknop zoekt alleen daarin (wat open is).
- **De datumregel.** De datum is grijs; het eerste woord draagt de nadruk (vet). Te laat: het aantal ("−2d", "−1w") of "gisteren", rood; zonder aantal de hele tekst. Vandaag: het woord "vandaag", groen; een periode die vandaag afloopt (een week op zijn zondag, een maand op zijn laatste dag) de periode zelf. Morgen: het woord, alleen vet. Later: geen nadruk. Tussen hoe ver en wanneer staat overal een punt: "−2d · vr 11 dec", "gisteren · za 12 dec", "vandaag · zo 13 dec", "morgen · ma 14 dec", "+1w · 14–20 dec"; een periode zonder eerste woord ("7–13 dec") niet. Het datumveld in het bewerkscherm gebruikt dezelfde tekst. Bij vandaag het icoon van Events (een stip in een ring), groen, en een groen lijntje van 2 px links van de regel (zoals Trends, dunner).
- **De tweede tik** op de gekozen periode: **Later** toont alleen morgen (ook als morgen in deze week valt; de knop wordt een ring met een pijl in de kleur van Later, heet Morgen en telt alleen dat; geen blok Uitgesteld), **Alles** wisselt Per lijst / Eén lijst (alleen met een map gekozen; de knop dan de lijst zonder bolletjes, Eén lijst), **Ooit** toont alleen notities (het notitie-icoon; Alleen notities; ook geen vastgezette acties). Nog een tik: terug; een ander filter kiezen zet het uit; Alt+cijfer op het gekozen filter doet hetzelfde. **Herhaal** is een schakelaar en heeft geen tweede tik. Een klik op een knop die intussen opnieuw getekend is (na lang indrukken) telt niet.
- **Filter op vandaag.** nog een tik op **Nu** (dat al aan staat) toont alleen te laat en vandaag; de knop wordt de stip in de ring, groen, heet Vandaag en telt alleen dat; nog een tik: weer de week. Een ander filter kiezen zet het uit. Alt+6 nog een keer doet hetzelfde; rechtermuisknop op Nu: "Alleen vandaag", "Hele week" en "Alleen morgen". **Alleen morgen** staat alleen in dat menu (laptop): toont wat morgen afloopt, ook als morgen in de volgende week valt; de knop is dan de ring met de pijl, heet Morgen en telt alleen dat; nog een tik op de knop is weer de hele week. Het teken **`.`** in het zoekvak filtert op vandaag (vrij te combineren, in elk zoekvak met items; je voegt er niets mee toe), met de regel Vandaag in de rij iconen van het vergrootglas (Lijsten en mapscherm, na Herhaal). Een dubbeltik op Nu blijft het gebaar (sorteren); de wissel van de eerste tik wordt dan teruggezet.
- **Menu van een regel.** De prioriteit is twee schakelaars naast de punaise (belangrijk, onbelangrijk): aan in kleur, uit grijs, geen kader; nog een tik op de stand die aan staat zet hem uit (zoals in het leesvenster). Het bewerkscherm houdt zijn ene prioriteitsknop met menu. Links van de punaise staat **Vandaag**: zet de datum op vandaag (groen als dat al zo is), met Ongedaan maken; een uitstel gaat eraf. Niet bij een notitie en niet bij een herhalende actie met een periode.
- **Selecteren met het vlagfilter** (Gedaan): de gevolgde items zijn dan te kiezen, maar alleen om als tekst te bewaren;
  in Meer geen Verwijderen en geen Ouder dan. Zonder vlagfilter blijven gevolgde items niet te kiezen.
- **Meer tegelijk bewaren als tekst.** Lijsten: Selecteren… in het menu van de titelbalk (geen hokje in de filterbalk:
  te vol). De balk in plaats van de filters: kruisje, het getal en **Meer** (⋯, pas te zien als er iets gekozen is);
  alles staat onder Meer (rustig). Meer: **Afronden** (alles tegelijk; een herhalende schuift door met een gedane
  kopie; Ongedaan maken zet alles precies terug, ook belangrijk, vastgezet en uitgesteld), Vandaag, Morgen, Volgende week, **Kies periode…** (de periodeknoppen en de regel eronder zoals in
  het bewerkscherm, dan Zetten), Zonder datum (alleen acties; uit Nieuw en niet meer uitgesteld; een herhaling die niet
  bij de periode past wordt die van de periode, zonder datum geen herhaling), **Welke lijst?** (de lijsten van de gekozen
  map; uit Nieuw) en **Welke map?** (zoals bij één item: geen lijst, niet meer Nieuw, een bezette naam met de herkomst
  erbij), **Bewaren als tekst**. Na een keuze stopt het selecteren; één melding met Ongedaan maken zet alles terug. Een hokje vooraan in elke regel (in plaats van het rondje of blaadje, de namen op één lijn), een tik vinkt aan of uit; geen vegen,
  menu of knoppen bij de muis. Stoppen: kruisje, terug, Escape, na bewaren, een ander tabblad of een andere map; daarna
  zijn alle hokjes weg. De balk staat op de plek van de filterbalk (de regels beginnen even hoog), kruisje en
  Meer op de randen van de kaarten, zoals in Gedaan. Bewaard wordt alleen wat een notitie heeft (de rest overgeslagen,
  met een melding: "2 bestanden; 1 zonder notitie overgeslagen."). Op een aanraakscherm het deelvenster met alle
  bestanden; anders één zip "JJJJMMDD Doen tekst.zip" (zelf geschreven, niet ingepakt, namen in UTF-8; een naam die al
  voorkomt krijgt " (2)"). Eén bestand gaat zoals vanuit het leesvenster. Daarna stopt het selecteren.
- **Menu van een regel**: Volg link boven Uitstellen.
- **Instelbare menu's** (Instellingen › Menu's, per apparaat, ook op de telefoon): het menu van een regel (rechtsklik of
  lang indrukken) volgt een eigen lijst, niet meer het vegen. Menu in Lijsten: de iconen (Vandaag, punaise, Belangrijk,
  Onbelangrijk) elk aan/uit en te verslepen, altijd als één rij boven de streep; daaronder de regels (Afronden, Afronden
  en volgen, Leesvenster, Welke lijst?, Naar of uit inbox, Volg link, Uitstellen, Verwijderen), elk aan/uit en te
  verslepen. Menu in Gedaan: Terugzetten of Opnieuw, Leesvenster, Volgen, Verwijderen. Standaard alles aan in de
  volgorde van vroeger. Staat Verwijderen als laatste, dan een lijn erboven. Net afgevinkt: Terugzetten op de plek van
  Afronden. De knoppen bij de muis staan in dezelfde groep; zij en de sneltoetsen werken ook voor wat uit het menu is.
- **Leesvenster: elk onderdeel een eigen regel met zijn icoon vooraan**: de notitie (tekst en tags; het icoon kopieert),
  de link (het linkicoon kopieert, een tik op de link of het pijltje erachter opent hem), lijst en map, wanneer.
  Tijdens zoeken staat het gevonden stuk geel, ook in het leesvenster van een regel in Gedaan of het archief.
- **Bewaren als tekst** (leesvenster van een actie, notitie of regel in Gedaan). In de kop, links van het potlood,
  een knop met een tekstbestand (elk leesvenster rechts: tekstbestand, potlood, kruisje; alle 24 px); zonder notitie zichtbaar maar uit. Eén bestand "JJJJMMDD Naam.txt": de dag van aanmaken (zonder
  die de dag van afronden, anders vandaag); tekens die niet in een bestandsnaam kunnen (\ / : * ? " < > |) worden een
  spatie, meer spaties één, geen spatie of punt aan het eind, hooguit 80 tekens. Inhoud: de naam, een lege regel en de
  notitie zoals in Doen (UTF-8). Op een aanraakscherm (Android) het deelvenster met het bestand; op de laptop, of als
  delen niet kan, een download. Alleen in het leesvenster (niet in het menu van een regel: daar zie je ook hoe de
  notitie eruitziet).
- **Overal "Leesvenster"**. Het menu van een map of lijst zei "Lezen", dat van een actie "Leesvenster"; nu overal "Leesvenster".
- **Grootte van een mapbestand en 1000 regels**. In de oude app toont het leesvenster van een map achter de bestandsnaam de grootte van het bestand (uit de kopie op dit apparaat; "· 312 kB", vanaf 1 MB "· 1,3 MB"): dat is wat bij elke wijziging naar OneDrive gaat. Gedaan bijhouden heeft er de keuze 1000 regels bij. Meer dan 1000 kan niet zonder nieuw formaat: een oudere versie van de app keurt een bestand met een hogere waarde af.
- **Sneltoetsen en hints, stap 2**. Op Lijsten en in Gedaan: Alt+5 t/m Alt+8 kiezen de vier periodes (van links naar rechts), Alt+komma en Alt+punt de vorige en volgende periode (rondom), Alt+H zet Herhaal aan of uit, Alt+V de vlag (Gedaan). De toets tikt de knop zelf aan. **Overzicht:** Alt+? of "Sneltoetsen (Alt+?)" in het menu van de titelbalk (met een muis) opent een venster met alle toetsen in groepen (tabel TOETSEN). **Hints:** op een apparaat met een muis krijgt een knop zonder zichtbare tekst de hint van de browser: zijn naam, met de sneltoets erachter als die er is. Een filter zegt in de hint wat hij toont: "Nu: te laat en deze week (Alt+6)", "Later: na deze week (Alt+7)", "Ooit: zonder datum (Alt+8)", "Herhaal: alleen wat herhaalt (Alt+H)". De hint wordt pas gezet als de muis erop komt. Met een muis altijd aan (geen instelling).
- **Periodes en schakelaars**. Een **periode** is een keuze uit één (Lijsten: Alles, Nu, Later, Ooit) en heeft gekozen een vol vlak. Een **schakelaar** zet je aan en uit binnen de gekozen periode (Lijsten: Herhaal) en heeft aan alleen een kader van 1,5 px in zijn eigen kleur, zonder vulling (ook als de knop na een tik de focus houdt): een vol vlak is een periode, een kader een schakelaar. Gedaan heeft geen periodes: daar zijn Alles, de vlag en Herhaal drie filters, één tegelijk, elk gekozen met een vol vlak (zie Gedaan). Herhaal op Lijsten was een vijfde periode en is nu een schakelaar: een tik zet hem aan of uit; vasthouden (telefoon) of rechtsklik (eigen menu: Herhaal aan/uit, Alles wat herhaalt) zet de periode op Alles met Herhaal aan, wat de knop eerst deed. Met Herhaal aan tellen de periodes alleen wat herhaalt; het aantal bij Herhaal is wat er in de gekozen periode herhaalt. Notities herhalen niet en staan er dan niet; een vastgezet item dat niet herhaalt ook niet. Vegen over de filters en de instelling Standaard tonen gaan over de vier periodes (een bewaarde standaard Herhaal wordt Alles). Waar deze tekst elders Herhaal als filter of periode noemt, geldt dit.
- **Losse # onderaan een notitie** (zoals in Thuis): bij het opschonen (schoonNotitie) vallen onderaan niet alleen lege regels weg, maar ook regels met alleen een `#`. Alleen een tik op de knop Tag telt dus niet als wijziging (geen vraag bij wegtikken) en een losse `#` wordt nergens bewaard (item, map, lijst, Gedaan bewerken, sync). Een `#` midden in de tekst en `#tag` blijven.
- **Zoekmenu en zoektekens, één regel voor alle schermen**. Knoppen zijn er voor de periode en de meest gebruikte kenmerken; het vergrootglas biedt alle kenmerken, overal in dezelfde volgorde: eerst waar je zoekt (regels met tekst), dan wat je zoekt en de tag (rijen iconen, compact). Een keuze zet het teken in het lege vak. Nieuwe tekens: `&` herhaal en `>` volgen; vrij te combineren met `^ ! -` in elke volgorde (`/` en `*` alleen vooraan; `@` en `=` zijn een eigen manier van zoeken; `#` na de tekens). Met `&` of `>` in het vak voeg je niets toe.
  - Lijsten: regels `/` alle mappen, `*` in favoriete mappen, `@` map en lijst, `=` lijst in deze map; iconen `^ ! - & #`. `&` toont alles wat herhaalt, los van de periode (zoals de knop Herhaal).
  - Mappen: iconen `*` favoriete mappen, `^` mappen met een pin, `-` overige mappen, `#`.
  - Mapscherm: iconen `*` favoriete lijsten (alleen die lijsten, geen Zonder lijst), `^ ! -` (bij `-` ook de lijsten onder Overig, dat blok open), `&`, `#`.
  - Gedaan (nieuw menu): iconen `>` volgen, `&` herhaal, `#`. Het teken doet hetzelfde als de knop zolang het in het vak staat: `&` en `>` met alles open (de knop licht op met een kader; zijn eigen stand blijft). Een regel in het archief bewaart geen prioriteit, dus `!` en `-` zijn er niet; zoeken in alle mappen bestaat in Gedaan niet.
- **Gedaan opent met** (Instellingen › Lijsten; per apparaat; een keuzeveld: Alles (standaard), Volgen of Herhaal). Volgen: Gedaan opent op de vlag (alles wat je volgt, alles open); Herhaal: op het filter Herhaal. Volg je niets of herhaalt er niets, dan opent Gedaan op Alles; vanuit zoeken ("In Gedaan / Archief") ook. Bewaard onder de oude naam van de schakelaar, zodat een eerdere keuze blijft staan.
- **Compact menu van een actie of notitie** (altijd; geen instelling). Bovenaan een rij van vier iconen voor de standen: punaise (vastzetten of losmaken) en de drie prioriteiten (belangrijk, neutraal, onbelangrijk); de huidige stand heeft een kader. Daaronder de handelingen als regels met tekst (Afronden, Afronden en volgen, Leesvenster, Welke lijst?, Naar inbox, Uitstellen, Volg link) en onderaan Verwijderen. De vier regels Vastzetten, Belangrijk, Neutraal en Onbelangrijk zijn daarmee weg; het menu van de prioriteit in het bewerkscherm houdt zijn drie regels.
- **Lezen en menu bij mappen en lijsten**. Onder de kop van het mapscherm en het lijstscherm staan geen notitie en link meer; die staan in het leesvenster. Een tik op het icoon of de naam in die kop opent het leesvenster (de kop klapt niet meer uit; het leesvenster toont de hele naam). Op Lijsten is de kop van een lijst veegbaar zoals de regel van die lijst in het mapscherm: naar links het leesvenster, rechtsklik het menu; een tik blijft in- en uitklappen en vasthouden blijft daar alles in- of uitklappen, zoals op elke kop (op de telefoon dus geen menu op die kop: Favoriet, Bewerken en de link staan in het leesvenster). Het menu van een map of lijst is overal Favoriet, Lezen, Bewerken en, als er een link is, Volg link. Hersteld: naar links vegen op een map of lijst opende het leesvenster en wisselde ook van tabblad (de tabveeg zag die regels niet als veegbaar). Waar deze tekst elders nog een notitie onder de kop of het uitklappen van de naam in het mapscherm noemt, geldt dit.
- **Alles in- of uitklappen in Mappen en het mapscherm**: de knop van Lijsten staat ook op de bovenste inklapkop van Mappen (Favorieten, Mappen, Overig) en van het mapscherm (Zonder lijst, Favorieten, Lijsten, Overig), direct links van het klappijltje (rechts van de volgordeknop). Staat alles open, dan klapt hij alles dicht; anders alles open. Niet tijdens zoeken en niet met maar één inklapbaar blok. In de kop Zonder lijst staan het aantal en het pijltje rechts, zoals bij de andere koppen.
- Knop links in de zoekbalk: vergrootglas (menu; /; *; @; =; ^; !; -; #; @ en = onder *); na ! of ↓ dat icoon, achtergrond altijd lichtgrijs.
- Eén lijst en zoeken: één blok zonder koppen, vastgezet eerst, de lijst achter de datum.
- **Het doosje in de titelbalk** (Instellingen › Menu's › Titelbalk › Gedaan): op Lijsten een dichte doos, in Gedaan een open doos (deksel schuin open); geen achtergrond. Een tik wisselt tussen Lijsten en Gedaan.
- Zonder lijst en zonder map: alleen het icoon met stippellijn, zoals de punaise bij Vastgezet (kop van het blok
  zonder lijst op Lijsten en in het mapscherm, lijstkeus in de invoerbalk, titelbalk zonder map, Map-veld in het
  bewerkscherm, kop bij zoeken in alle mappen, de vensters van Gedaan); "Zonder lijst"/"Zonder map" voor de schermlezer.
  Het Lijst-veld en Welke lijst? tonen een grijs "?". Tekst ("Map?", "Lijst?") verder in keuzelijsten, meldingen en de
  export, en nog in het leesvenster van een actie en het lijstlabel in een regel (Elders, Vastgezet: review punt 6).
- Klapknop op de eerste kop: alles open ↔ alles dicht. Lang indrukken op een kop doet hetzelfde. Open en dicht per
  filter: elk filter onthoudt zijn eigen blokken (per apparaat); naar een item springen opent het blok in het filter
  waar je dan staat.
- Per regel: rondje (actie, 26 px in een tikvlak van 44 px) of blaadje (notitie), naam op één regel, daaronder periode en lijst, de eerste
  notitieregel; rechts punaise en ! of ↓. Tik = bewerkscherm; rondje = afvinken (1,5 s grijs, dan Gedaan); naar rechts
  vegen, naar links, lang indrukken en dubbeltik volgens Instellingen › Vegen (standaard afvinken/naar Gedaan,
  leesvenster, het menu van de regel, Niets; Map?: leesvenster). Heeft een open item een link, dan staat onder Welke lijst? **Volg link**. Onderaan het menu van een open item staat Verwijderen (rood; met Ongedaan maken). De handeling afvinken heet in het menu en in Instellingen › Vegen **Afronden**. In het menu van een open item in een map staat
  altijd Welke lijst?; zonder map op die plek Welke map? (als er mappen zijn): kiezen verplaatst meteen, zonder
  bewerkscherm, zoals Opslaan daar (geen lijst, niet meer Nieuw, Ongedaan maken; een map zonder kopie eerst ophalen, zolang "Huis laden…" met draaiend rondje). Menu is in elke groep een keuze en opent
  hetzelfde menu als de rechtermuisknop, bij de vinger; standaard bij vasthouden (ook in Gedaan en op een map of lijst). Laptop: de rechtermuisknop geeft wat de vier gebaren doen
  (Niets niet, dubbel één keer), bij een open item daaronder Vastzetten/Losmaken en de prioriteit als drie vaste
  regels (Belangrijk; Neutraal; Onbelangrijk; een vinkje bij de huidige; zoals in het bewerkscherm; één functie voor beide); in Gedaan de gebaren en altijd Verwijderen; op een map of lijst de gebaren van Mappen en lijsten.
- Lijst kiezen voor een nieuw item: tik op het lijsticoon in de kop (5 s aftellen; in de invoerbalk blijft de keus).
- Leesvenster van een map, alleen in de oude app: onderaan grijs de bestandsnaam in OneDrive (`doen_<code>.json`, de interne code; een tik
  selecteert hem), handig bij backups (`backups/doen_<code>_backup_JJJJMMDD.json`).
- Venster Welke lijst?: ? (zonder lijst), Favorieten, Lijsten, Overig; in de bovenste inklapkop alles in- of uitklappen (niet
  onthouden).
- Overal waar de koppen Favorieten en Overig staan (Mappen, mapscherm, Welke lijst?, Welke map?): de ster achter
  Favorieten en ↓ achter Overig; de regels eronder dan zonder dat teken (een lijst of map staat er juist omdat hij het heeft).
- **Rechtsklikken tijdens het bewerken** van een notitie: de notitie blijft in de bewerkstand zolang het menu open is; menu dicht zonder keuze: de cursor terug op zijn plek; Bewerken stoppen: de leesstand.
- **Gevonden tekst gemarkeerd**: bij zoeken (Lijsten, `/`, map- en lijstscherm, Gedaan) het gevonden stuk geel in de naam en het stukje notitie, zonder op hoofdletters en accenten te letten; niet bij # (tags). In donker gedempt geel met donkere tekst. De markering hoort bij de bewaarde regel (de zoekterm zit in de sleutel).
- **Ook als je het item opent** (vanuit Lijsten of Gedaan tijdens zoeken): het leesvenster (naam en notitie, niet de regel met lijst en map), de notitie in de leesstand van het bewerkscherm en het naamveld; een wijziging in de naam, of de notitie gaan bewerken, haalt al het geel weg, in beide. Een invoerveld kan zelf niets markeren: een laag achter het vak met dezelfde tekst, letter, maten en afbreking (overgenomen van het vak), het vak erboven doorzichtig; weg bij de eerste wijziging of een andere maat. Licht: overal lichtgeel met donkere tekst; donker: overal donkergeel (#6B5A1E) met de gewone lichte tekst (een invoerveld kan de tekst niet donker maken; zo is het overal gelijk).
- **Lege regels** tussen lijstjes blijven in de leesstand en het leesvenster staan (een, twee of meer regels hoog, zoals getypt); een lege regel helemaal aan het eind niet.
- **Zoeken** gaat overal op naam én notitie (Lijsten, `/` alle mappen, map- en lijstscherm, Gedaan); `#` zoekt op tags. Staat de treffer alleen in de notitie, dan staat onder de naam het stukje notitie rond de treffer, ook bij een regel uit het Archief of de prullenbak; staat de treffer ver in de regel, dan begint het stukje kort ervoor. Valt de treffer in een lange naam achter de "…", dan begint de naam met "…" (gemeten na het tekenen, alleen de getekende regels). De zoekvorm van elke tekst wordt één keer gemaakt en bewaard, zodat ook grote notities per toets snel blijven.
- **Zoektekens** vooraan in een zoekvak, in elke volgorde en te combineren, spaties ertussen mogen; daarna de
  zoektekst: `/` alle mappen of `*` favoriete mappen (alleen als eerste teken), dan `^` vastgezet, `!` belangrijk,
  `-` onbelangrijk (de laatste van ! en - wint). Lijsten: alle vijf (`*` of een filter zonder tekst toont alles open wat past; `/` zonder
  tekst niets); toevoegen met `^ ! -` geeft het nieuwe item die eigenschap, `.` de datum vandaag en `:` morgen (dan niet
  in Nieuw; een notitie heeft geen datum); met een ander teken (`/ * & > [`, of `.` en `:` samen) of `#` vooraan voeg je
  niets toe en is + grijs. Met een spatie vooraan is alles de naam. Mappen: `*`
  (alleen de favoriete mappen) en `#`. Map- en lijstscherm: `^ ! -` en `#`. Menu: / bovenaan, dan *. Het menu is er
  alleen bij een leeg vak en zet het teken erin; het vak krijgt de focus en links staat dan de terugpijl, ook als er
  alleen tekens staan. Nog een teken
  erbij typ je. ! en ↓ zijn geen aan-uitknop meer en worden niet meer per apparaat bewaard.
- **`:` morgen en `[` open vinkvakjes** (te combineren als de andere tekens). `:` toont wat morgen speelt; `[` toont
  items met minstens één open vakje (`[ ]` vooraan een regel, ook ingesprongen) en zet het aantal in de regel (vakje
  met getal), ook in het blok Gedaan / Archief en in Gedaan. Op Lijsten, in het map- en lijstscherm; in Gedaan alleen `[`.
  Met `.` of `:` in het vak krijgt Nu of Later altijd een kader (ook als de knop gekozen is) en doet de knop niets tot
  het teken weg is. Het zoekmenu toont de iconen in twee rijen: de eigenschappen (`^ ! - >`) en wanneer, vakjes en
  tag (`. : & [ #`), ook in het map- en lijstscherm (daar met `*` vooraan) en in Gedaan (`>`, dan `& [ #`). Het
  aantal open vakjes staat vooraan de datumregel (zonder datumregel een eigen regel onder de naam), ook in de regels bij zoeken in alle mappen en in het map- en lijstscherm. Een zoekteken zonder treffers
  geeft overal "Niets gevonden". Het overzicht Sneltoetsen en zoektekens noemt elk teken (kerntest).
- **Een datum uit het menu** (Vandaag, Morgen) of bij selecteren doet wat het bewerkscherm doet: het item gaat uit
  Nieuw, is niet meer uitgesteld, de onthouden dag van de maand vervalt en de herhaling past zich aan de periode aan.
- **Gedane regels van een andere map** (zoeken in alle mappen, op Lijsten en in Gedaan): vegen, het menu, de knoppen
  bij de muis en selecteren werken op de map van de regel zelf, met Ongedaan maken; een tik opent het venster
  zonder van map te wisselen (je blijft waar je zocht; de map staat in het venster). In Gedaan van alle mappen tellen de filterknoppen alle mappen.
- **Zoekresultaat** (blok Zoekresultaat): op Lijsten en in het Archief dezelfde koppen, elk met icoon en aantal, en alles klappen op de
  bovenste. Lijsten: wat open is (per lijst of map; zonder teken onder Open), **Volgen**, **Overig**, **Prullenbak**. Archief: dezelfde
  volgorde, met **Open** bovenaan. Alleen koppen met treffers; is er niets gevolgds, dan heet Overig gewoon Archief. Alles begint open,
  behalve Prullenbak en (in het Archief) Open; iets anders zoeken begint weer zo. Zoek je in één lijst, dan staat de lijst niet in de
  regel; in alle mappen staat de map erbij ("Huis · Tuin"). Bij selecteren in het Archief geen Prullenbak en Open. Wissel je tussen Lijsten en het Archief, dan gaat de zoekterm mee. Bij zoeken in het Archief doet de tweede tik op het doosje (per periode of per lijst) niets.
- Bij @ boven de balk: Map? bovenaan, dan de mappen; na een map Lijst? bovenaan, dan de lijsten. Na het kiezen van een
  lijst een spatie erachter en het toetsenbord blijft open (door met de zoekterm).
  Ook namen waar de getypte tekst ergens in staat: eerst wat ermee begint, dan een woord dat ermee begint, dan de rest
  (`atTreffers`); na een zoekterm achter de map geen keuzes (alleen de mappen, als een andere map zo begint).
  Het zoeken zelf blijft op het begin van de naam.
- Invoer "Actie of notitie": typen zoekt in de map. Rechts twee knoppen: 📥 maakt een actie (in Nieuw, of op de dag
  bij `.` of `:`), + maakt hem en opent meteen het bewerkscherm (een bestaande naam: die openen); leeg vak: allebei
  gewoon aan, een tik zet alleen de cursor in het vak; grijs alleen bij een zoekteken. Enter opent het bovenste resultaat, of voegt toe zoals 📥 als er niets is; Ctrl+Enter doet de +. In het
  map- en lijstscherm één +, die direct toevoegt; Ctrl+Enter voegt toe en bewerkt. Zoekmenu: `/` (alle mappen), Belangrijk, Onbelangrijk,
  `@` (map en lijst; één regel, overal: `=` is altijd een lijst, een los woord altijd een zoekterm: `@Huis heg` zoekt
  heg in de hele map, `@Huis =Tuin` is de lijst Tuin, `@Huis =Tuin heg` heg in die lijst, `@Huis =tu` de lijsten die
  zo beginnen, `=?` Lijst?; naam en notitie), `#` (tag). Enter opent het bovenste resultaat; is er geen resultaat, dan voegt Enter toe zoals +.
  Bij `@` en `=`: Tab vult aan met de bovenste keuze (map, dan lijst); een spatie vult aan: bij één keuze die keuze; bij meer keuzes tot waar de keuzes die zo beginnen nog gelijk zijn (`@w` met Werk en Werk Thuis wordt `@Werk `, daarna `t` + spatie `@Werk Thuis `); is dat een hele naam, dan is die gekozen, anders blijft de cursor erachter (`@Huis =ke` met Kelderkast en Keldertrap wordt `@Huis =Kelder`); niets te winnen: een gewone spatie. Enter blijft toevoegen; Enter of + zonder treffer voegt toe in die
  map en lijst, en je springt naar het nieuwe item (die map, het vak leeg, de regel licht op). `=` zoekt lijsten in de
  huidige map ("=Tuin", "=?" is Lijst?); `/=` in alle mappen met een kopie hier ("Tuin · Huis"), een keuze wordt
  "@Huis =Tuin ". Toevoegen volgt dezelfde regel: "@Huis melk" komt zonder lijst in Huis, "@Huis =Tuin heg knippen" in Tuin.
  Bij `*` (met hooguit een half woord erachter) boven de balk de favoriete mappen; typen filtert, Tab of een keuze
  wordt "@Map ". Zonder keuze zoekt `*` gewoon in de favoriete mappen.
- Onderaan de regel "Gedaan n" (opent het tabblad).

### 5.3 Gedaan
- Van de gekozen map, één logboek: wat gedaan is en nog terug te zetten (de items met `klaar`) en wat al gearchiveerd
  is (`archief`); die zien er gelijk uit. Nieuwste eerst, als **tijdlijn**: hoe ouder, hoe grover. Deze week (sinds maandag) per dag, en gisteren altijd als dag (ook op maandag); daarna de vorige week als één kop ("Vorige week · 7 – 13 dec"), ook als die over de maand- of jaargrens loopt ("30 nov – 6 dec"; op maandag zonder de zondag: "7 – 12 dec"); dan de rest van de huidige maand per week (geknipt op de 1e: "1 – 6 dec"); eerder dit jaar per maand; vorige jaren per jaar, met de maanden erin. **Per lijst** (de tweede tik op het gekozen filter wisselt per periode en per lijst; het doosje toont de indeling: de kalender of de lijst; per apparaat onthouden): een kop per lijst op naam, Zonder lijst onderaan, gearchiveerde regels onder hun lijst, nieuwste eerst, de dag naast de naam. In een week, maand of jaar staat de dag kort naast de naam ("za 5 dec", zonder jaar, zonder vandaag of gisteren); naam en datum staan op één regel (zelfde onderkant), de datum op de rechterrand; een lange naam kapt af en loopt nooit over de datum. Koppen: een maand vet in de accentkleur, een jaar iets groter met een dun accentlijntje erboven. Gedaan opent met vandaag en gisteren open; de rest staat dicht (geen instelling meer). Zelf open- en dichtklappen blijft zolang je op het tabblad bent. Met de vlag, Herhaal of een zoekterm staat alles open. Per open kop hooguit "per keer" regels, met "Toon meer (nog n)" in die kop; een dichte kop tekent niets. Een kop openklappen zet de dagkop direct onder de vaste kop: de app rekent de plek zelf uit, zet hem direct en meet de volgende beelden na, omdat rijen buiten beeld een geschatte hoogte hebben (gemeten). Filterbalk zoals op Lijsten:
  links de drie filters: het doosje (Alles, met het totaal), de vlag (alleen wat je volgt) en Herhaal, elk met zijn aantal, minstens zo breed als een filter op Lijsten en meegroeiend met het getal (1000 en 5000 passen); rechts het lege hokje (Selecteren). Eén filter tegelijk; nog een tik op het gekozen filter wisselt de indeling (per periode of per lijst), terug naar Alles is een tik op het doosje. Alt+V en Alt+H blijven aan of uit. Vegen over de lijst loopt de drie filters rond; Alt+5 is het doosje, Alt+V de vlag, Alt+H Herhaal, Alt+komma en Alt+punt de vorige en volgende. Leeg:
  "Niets gedaan". Zoeken (balk onderaan) op naam en notitie. Archiveren is opslag: na de bewaartijd (Terugzetten kan) gaat een gedaan item naar het archief. De bewaartijd loopt tot het begin van de week (maandag) of de maand waarin hij begint: bijvoorbeeld op "ma 7 dec": 1 week = vanaf "ma 30 nov", 1 maand = vanaf "1 nov", 3 maanden = vanaf "1 sep", 6 maanden = vanaf "1 jun", 1 jaar = vanaf "1 dec" vorig jaar.
- Per regel naam, periode van toen met herhaling, notitie; wat nog terug kan heeft de naam in de gewone tekstkleur, gearchiveerde regels in een eigen grijs (`--archief`; contrast 7,8). Geen icoon op de regel: terugzetten via het menu van de regel, vegen of de knoppen bij de muis.
  Een tik op de rest opent het bewerkvenster; bij een gearchiveerde regel eerst het leesvenster, met Opnieuw en het potlood
  (een extra stap past bij gearchiveerd). In het leesvenster zijn Opnieuw en Terugzetten een aan/uit-knop: het venster blijft open
  en je springt niet; uit maakt ongedaan wat aan deed. Het bewerkvenster, vegen en het menu springen wel. In het leesvenster
  van een actie staat Nieuw rechts bij de andere knoppen (links alleen het oog). Bij een gedaan item dat nog terug kan ook Lijst en Map: een andere map verplaatst het item bij Opslaan (het blijft gedaan);
  Welke lijst? en Welke map? komen in de plaats van het venster, dat daarna terugkomt met wat je al invulde. Het bewerkvenster: (naam, notitie, link, datum en tijd te wijzigen, ook bij een archiefregel; de link zoals in het
  bewerkscherm: zoekwoorden worden een zoeklink, alleen https; wanneer en herhaling alleen lezen) met de prullenbak en **Terugzetten** (nog niet gearchiveerd: weer open zoals het was,
  met datum, herhaling en lijst) of **Opnieuw** (gearchiveerd).
- Breedte op een groot scherm: de inhoud (kaarten, zoekbalk, tabknoppen, panelen; ook net boven 640 px even breed) tot de helft van het scherm (niet van
  het venster: een venster op de halve breedte wordt gevuld), minstens 640 en hooguit 960 px, nooit breder dan het venster, in het midden; titelbalk en tabbalk over de hele breedte. Op de telefoon het hele scherm.
- Smal venster (laptop, alleen als geïnstalleerde app met een muis): een rondgang in drie standen, zoals Windows+pijl maar smal: rechts (360 px breed, de volle hoogte, tegen de rechterrand), links (hetzelfde tegen de linkerrand) en normaal (de vorige grootte en plek terug). Het icoon toont de stand waar de volgende tik heen gaat. In het menu van de titelbalk ("Smal venster (Alt+S)"), als knop in de titelbalk (Weergave › Smal venster in de titelbalk) en met Alt+S. Elders is er niets van te zien. In het menu van de titelbalk is Smal venster een opdracht zonder vinkje: elke keuze gaat een stand verder, het icoon toont de stand van nu. **Onthouden**: de stand en de vorige grootte en plek per apparaat. Opent de app smal, dan klopt de knop en gaat de volgende tik terug naar de oude grootte; opent hij breed of maak je het smalle venster zelf groter, dan is de stand normaal en vervalt de onthouden grootte.
  Kan het venster niet zo smal (Windows legt bij schaling een minimale breedte op), dan telt de breedte die het kreeg
  als smal. Gemaximaliseerd (dan mag een webapp de grootte niet veranderen): geen knop, geen menukeuze, Alt+S doet niets.
  De breedte is 360 plus de vaste ruimte voor de scrollbalk, zodat de inhoud even breed is als op een telefoon.
- Venster op de laptop (geïnstalleerd): niet kleiner dan 300 x 340 (naam en Opslaan blijven te zien); kleiner gesleept zet de app het terug. In de titelbalk staat licht/donker links van Smal venster.
- Sneltoetsen: het overzicht (Alt+?) staat ook in Instellingen › App (knop Sneltoetsen) en heeft een groep voor de tekens in het zoekvak. Alt+S smal venster; Alt+/ naar het zoekveld van het tabblad, de tekst geselecteerd; Alt+1 t/m 4 Mappen, Lijsten, Gedaan, Instellingen; Alt+D licht/donker; Alt+L Per lijst / Eén lijst; Alt+A en Alt+N Acties en Notities tonen (op Lijsten). Het menu is zo breed als de langste keuze (elke keuze op één regel). **Geen sneltoetsen in de menu's** (rustiger): alle toetsen staan in het overzicht Sneltoetsen (ook de menutoets, de pijltjes in een menu en in een groep keuzes, en Enter en Escape in de notitie); de hint bij de muis op een knop zonder tekst noemt de toets wel (ook Sluiten en Bewerken stoppen met Escape; het rondje in de lijst met de spatie; Donker en Smal venster in de titelbalk; het mapicoon in Mappen had geen hint en heet nu "<map> kiezen"). Op een laptop onderaan het menu van de titelbalk Zoeken en Sneltoetsen.
- Meldingen: boven het schuivende deel van het scherm, niet erin: een melding duwt de lijst altijd omlaag, ook als die verschoven is (eerst lag hij er dan overheen).
- Nieuw-teken achter een naam: even hoog getekend als het linkteken ernaast (12 px), boven- en onderkant gelijk.
- **Sorteren**: altijd op datum (te laat eerst, zonder datum achteraan); dezelfde datum op naam; dan belangrijk boven en onbelangrijk onder. Geen sorteerknop, geen menukeuze, geen sneltoets.
- **Titelbalk** (Instellingen › Menu's, per apparaat): een lijst zoals bij de menu's, bovenaan het blok: per knop het icoon, de naam, een schakelaar en een greep. Knoppen: Licht / donker, Smal venster (alleen waar het kan), Per lijst / Eén lijst, Inklappen en Gedaan (de standaardvolgorde). De volgorde in de lijst is die in de titelbalk, van links naar rechts; verslepen aan de greep. Een knop die hier niet kan, blijft achter de knop waar hij achter stond. Per lijst / Eén lijst en Inklappen blijven staan waar ze niets doen, grijs en niet te bedienen: de balk verspringt niet. Er is geen sorteerknop. Een knop die aan staat maar hier niets kan doen blijft staan, grijs en niet te bedienen (Per lijst, Inklappen, en Smal venster in een gemaximaliseerd venster): de titelbalk verspringt niet.
- **Inklappen in de titelbalk** (Menu's › Titelbalk, per apparaat, standaard uit): doet wat de knop Alles in-/uitklappen in de bovenste kop doet, op Lijsten, in het mapscherm en in Gedaan; het icoon en het label volgen die knop; is die er niet (te weinig koppen, zoeken, of een ander scherm), dan blijft hij staan, grijs en niet te bedienen: de titelbalk verspringt niet. De knop in de bovenste kop blijft daarnaast altijd staan (dicht bij de muis), ook als die kop de lege kop Vastgezet is.
- **Vastgezet, belangrijk of onbelangrijk in het bewerkscherm**: te kiezen in het menu (geen punaise meer in de kop), te zien als teken rechts in het naamveld (zoals rechts in de regel).
- **Gelijke namen** (blok Gelijke namen): open items mogen dezelfde naam hebben. Inbox en + maken altijd een nieuw item. Enter opent het bovenste resultaat; is de hele naam getypt van iets dat er al staat, dan maakt Enter nog een, met een melding en Ongedaan maken. Staan er in een map meer open items met dezelfde naam, dan staat onder de naam het teken van de twee blaadjes, in oranje (met een punt erachter als de lijst volgt); niet bij een item met een eigen datum. Namen van mappen en lijsten blijven uniek. Ook bij verplaatsen naar een andere map blijft de naam zoals hij is.
- **Herhalen na afronden**: een eigen icoon, de twee pijlen van herhalen als vierkant met afgeronde hoeken.
- **De kop van het bewerkscherm** (gemeten op de inkt: het open rondje 19 px, even hoog als de vlag, met de lijn van 1,65 px; de andere iconen 24 px): bij een open item staan rechts vier even grote knoppen: het rondje (afronden), de **vlag** (`#actieVolg`, afronden en volgen), de **punaise** (één tik, direct, zoals altijd) en de **prioriteitsknop** (`#actiePrio`). De vlag zet het rondje mee aan en het rondje uit zet de vlag uit; beide gelden pas bij Opslaan. De prioriteitsknop vervangt de losse ! en ↓: hij toont de stand (oranje !, blauwe ↓ of een grijs uitroepteken) met een pijltje, zodat je ziet dat er een keuze achter zit; een tik opent een menu met drie vaste regels, Belangrijk, Neutraal, Onbelangrijk, met een vinkje bij wat aan staat. Een keuze werkt direct en sluit het menu; de regel die al aan staat verandert niets. Het menu van een regel in de lijst en het leesvenster van een open item zijn niet gewijzigd. In het bewerkvenster van een gedaan item staat de vlagknop Volgen in de kop (zoals in het leesvenster). In het menu staat een lijntje onder Vastzetten; in het naamveld staat de punaise boven het teken van de prioriteit als ze er allebei zijn, zoals in de lijst.
- **Volgen**: een gedaan item dat je nog in de gaten houdt; het veld `volg` (`1`). **Aanzetten bij afronden:** "Afronden en volgen" in het menu van een open regel, direct onder Afronden (het rondje in de lijst en in het bewerkscherm rondt af zonder volgen). **Achteraf:** in het leesvenster van een gedaan item een vlagknop (aan/uit, het venster blijft open) en in het menu van de regel in Gedaan Volgen / Niet meer volgen. **Gedaan:** een oranje vlag vooraan de naam (eerst erachter), en rechts in de filterbalk de vlag met het aantal (een filter: alleen wat je volgt, alles open). **Bewaartermijn:** wat je volgt wordt niet opgeruimd tot je Volgen uitzet. Terugzetten (weer open) haalt Volgen weg. Herhalend: de gedane keer wordt gevolgd, de actie zelf loopt door. Ook voor notities. Geen datum. Niet voor regels die alleen nog in Archief staan.
- **Selecteren in Gedaan**: meer gedaan items en archiefregels tegelijk verwijderen. **Aan:** het lege hokje in de filterbalk, (niet in het menu van een regel: dat deed hetzelfde); er is dan niets gekozen. **Kiezen:** links in elke regel een hokje, een tik op de regel vinkt aan of uit, gekozen regels licht in de accentkleur; Shift+klik kiest alles tussen de laatst aangevinkte regel en deze. Vegen, het menu, de knoppen bij de muis en het leesvenster staan uit. **Koppen:** elke kop (dag, week, maand, jaar) een hokje voor alles eronder (ook dicht of nog niet getoond); half gekozen een streepje; niets dat hij mag nemen: geen hokje. Een kop, Ouder dan en Ctrl+A nemen archiefregels en afgevinkte acties samen (geen schakelaar meer: die was niet te begrijpen en liet Ouder dan bijna niets vinden). **Nooit gevolgd:** een gevolgd item heeft geen hokje en wordt nooit gekozen (ook niet met Shift+klik, Ctrl+A, of als het tijdens het selecteren via sync gevolgd wordt; de prullenbak slaat het ook zelf over); weg alleen via zijn eigen menu. **Ouder dan …:** een lijstje 3 maanden, 6 maanden, 1 jaar, 2 jaar met het aantal (alleen grenzen die iets nemen); een keuze vinkt die regels aan. **Kop:** een balk in plaats van de filters: links het kruisje (Android-gewoonte, en ver van de prullenbak) en het aantal (alleen het getal; de schermlezer hoort "n geselecteerd"), rechts **Meer** (⋯) met alles: Terugzetten (een gedaan item weer open, een archiefregel opnieuw in Nieuw; alles in één keer met één Ongedaan maken), Volgen of Niet meer volgen (alleen gedane items; Niet meer volgen als ze alle gevolgd zijn), Ouder dan …, Bewaren als tekst en Verwijderen (rood, onderaan). Zonder keuze alleen Ouder dan; niets te doen: Meer uit. **Shift+klik** kiest alleen regels die in beeld zijn (open koppen, al getoond). Spatie wisselt een regel zoals Enter; de kophokjes zitten in de volgorde van de pijltjes; filtertoetsen en vegen doen niets tijdens selecteren. **Toetsen:** Shift+klik, Ctrl+A (alles in beeld, zonder gevolgde), spatie (aan of uit), Escape; verwijderen via Meer; in het overzicht Sneltoetsen onder "Selecteren in Gedaan". **Stoppen:** kruisje, terugknop, Escape, na verwijderen, een ander tabblad of een andere map; een ander filter of een zoekterm houdt alleen wat in beeld blijft.
- **Zonder map stap 3: Lijst en Map voor een gearchiveerde regel**: het bewerkvenster van een regel in Archief heeft dezelfde keuzevelden Lijst en Map als dat van een gedaan item, behalve zolang het bijbehorende item nog in Gedaan staat (dan verplaats je het item). Een andere lijst in dezelfde map: `logZet` met `lijst`. Een andere map: de regel gaat naar het archief van die map met het paar `ontvang`/`vertrek` (nu ook voor soort `archief`; de regel krijgt `ontv`), met de melding "… staat nu in [map]" en Ongedaan maken. Een gedaan item dat naar een andere map gaat, neemt zijn regel in Archief mee (met de lijst van het item); Ongedaan maken zet beide terug. Het archief van het doel bewaart alleen de nieuwste regels: zou de regel er meteen buiten vallen, dan wordt het verplaatsen geweigerd met een melding (alleen bij een losse regel; een regel die met zijn item meegaat, kan daar wel buiten de grens vallen).
- **Openklappen schuift niet** (gemeld; het springen was niet fijn): de kop waarop je klikte blijft op dezelfde plek op het scherm (ook als blokken erboven na het tekenen van hoogte veranderen) en je scrolt zelf, overal waar een kop klapt (Lijsten, het map- en lijstscherm, Gedaan, Mappen, Instellingen).
- **Wisselknop in de kop van het bewerkscherm** (naast het rondje Afronden leek hij te klein): het gevulde rondje (actie) en het blaadje (notitie) links zijn 23 px (gemeten: 22 px hoog getekend), groter dan het open rondje rechts.
- **Per lijst / Eén lijst**: de laatste keuze blijft (per apparaat bewaard), hoe je ook wisselt (menu, knop, Alt+L, de tweede tik op Alles). Geen standaard in Instellingen.
- **Uitgesteld staat altijd dicht** (per filter onthouden"): het blok is open alleen zolang je op Lijsten in hetzelfde filter en dezelfde map blijft; een ander filter, een ander tabblad of de app opnieuw openen en het staat weer dicht. Niet bewaard. "Alles openklappen" slaat het over. Springen naar een uitgesteld item opent het wel.
- **In beeld schuiven**: na Datum bovenaan (of Tag) in een lange notitie staat de regel met de cursor onder de vaste kop van het bewerkscherm (was: erachter); een blok dat na openklappen in beeld schuift, houdt 14 px tot de onderrand (was: er strak tegenaan).
- **Een dag in de regel** (zoals een week): vanaf twee dagen het aantal dagen ervoor, "+3d · di 15 dec", te laat "−2d · do 10 dec"; een week met een w ("+1w · 14–20 dec"). **Een oplopende schaal, overal** (dag- en weekregel, datumveld, uitstelregel): tot twee weken in dagen ("+13d"), tot twee maanden in weken ("+3w"), tot een jaar in maanden ("+5m"), daarna in jaren ("+1j"); steeds naar beneden afgerond ("+2w" is minstens twee weken; de echte datum staat ernaast), maanden en jaren op de kalender, te laat met een min ("−3w"); een week in de korte vorm "+2 wk", verder weg "+3m"; gisteren, vandaag en morgen blijven het woord; past het niet, dan alleen de dag. Ook in het datumveld van het bewerkscherm.
- **Het datumveld in het bewerkscherm** in de kleuren van de datumregel: het eerste woord te laat rood, vandaag groen, morgen grijs en vet (zoals in de lijst); later gewoon. Ook in Kies periode (selecteren).
- **Offline in de titelbalk**: naast de tekst "offline" is het wolkje doorgestreept (het vinkje maakt plaats voor de streep); wit, dus op elke mapkleur te zien. Geen kleur: rood valt weg op een rode map en leest als een fout, terwijl offline gewoon werkt.
- **Bezig…**: waar "bezig…" staat (statusregel, synchronisatieblok, bezige knoppen) vloeien de drie puntjes van links naar rechts in beeld; de tekst en de breedte blijven gelijk; stil bij "minder beweging".
- **Tags kiezen**: typen na # filtert op elk deel van de tag; wat ermee begint staat bovenaan.
- **Iconen in de donkere stand**: de regels die een icoon omkleuren staan in `:where()` en wegen dus niet mee; de eigen stijl van een knop wint altijd, in donker net als in licht. Een browsertest meet in licht en donker of elk icoon op een knop afsteekt tegen zijn achtergrond.
- **Gedaan, kop en filters**: de knop **alles in- of uitklappen** staat ook in Gedaan, op de bovenste kop, zoals in Lijsten, en gaat over alle koppen (ook de maanden in een jaar); niet als alles toch open staat (vlag, Herhaal, zoeken). Oude waarden van "Gedaan open" worden omgezet (Laatste 1 wordt Vandaag, de rest En gisteren); "Gedaan openen met" (de tijdfilters) bestaat niet meer.
- **Teken Uitgesteld in een regel**: 20 px en op dezelfde hoogte als het inbox-teken ernaast (was 15 px en lager).
- **Veld Tags van een map of lijst zonder #**: je typt de tags als losse woorden met een spatie of komma ertussen (met # mag ook); het veld toont ze zonder #, met "Tags" als het leeg is. Bewaard blijft "#werk #prive", elk één keer. In een notitie blijft een tag een woord met # ervoor.
- **Kop van het blok Uitgesteld**: de kop toont alleen het icoon (de klok met het pauzeteken), zoals Vastgezet de punaise en Nieuw het bakje; het woord Uitgesteld is er alleen voor de schermlezer.
- **Uitgesteld** (uitstellen en wachten op in één; heette eerst Wacht; met een zandloper). Het veld `uitgesteld` van een item is leeg, `1` (uitgesteld tot je het hervat) of een dag (uitgesteld tot die dag; op die dag zelf komt het terug). **Uitstellen wint altijd:** een uitgesteld item staat in het blok Uitgesteld, ook als zijn eigen datum verstreken is; de regel toont de eigen datum zoals in de lijst (te laat: rood) en daaronder, op een eigen regel, de **uitstelregel**: het uitstelklokje (16 px, in de kleur van Later) en de dag zoals een datum, "+3d · do 17 dec"; zonder dag "onbepaalde tijd". Komt het item pas na zijn eigen datum (de laatste dag van de periode) terug, dan zijn regel en klokje rood: het staat dan meteen te laat. **Bewerkscherm:** een eigen regel onderaan (bewust: uitstellen is een uitzondering) met het icoon (het klokje, aan/uit) en een datumvak ("Uitstellen" / "+3d · do 17 dec" / "onbepaalde tijd", rood zoals in de lijst; geen tweede klokje); de dag is niet verplicht. Staat uitstellen aan, dan staan rechts ‹ › zoals bij de datum: een dag eerder of later; eerder dan morgen is onbepaalde tijd (‹ dan uit), later vanaf onbepaalde tijd is morgen. Alleen bij een open item. **Lijsten:** het blok Uitgesteld staat onderaan bij Alles en Later, altijd dicht bij het openen van het scherm, en doet niet mee met alles in- of uitklappen; de kop toont alleen het icoon. Op de dag zelf staat het item weer op zijn plek, met het teken achter de naam tot je het opent of afrondt. Menu: Uitstellen / Hervatten. Afronden wist het uitstellen; heropenen ook (elders uitgesteld terwijl het hier is afgerond). In het bewerkscherm is het icoon aan dikker in de accentkleur en uit grijs en dun.
- **In de inbox is een eigen status**: het veld `nieuw` staat los van datum, herhalen en lijst. Erin zetten (knop in het bewerkscherm, of Naar inbox in het menu) laat het item zoals het is; een item met een datum kan dus in de inbox staan. Bij Alles staat het dan in het blok Nieuw, met zijn datum in de regel; in de datumfilters (Vandaag, Te laat, week …) staat het op zijn datum, met het inbox-teken. De **knop in het bewerkscherm** heet Naar inbox / Uit inbox: één tik zet de status om, sluit het scherm en springt naar het item. Is er iets gewijzigd, dan eerst de vraag Wijzigingen opslaan? (toch weer de vraag): Opslaan bewaart en zet om, Weggooien zet alleen om; geen melding Ongedaan maken. Een fout in het scherm (naam, link) houdt het scherm open en doet niets. Uit inbox zonder lijst: direct, het item komt in Lijst?. **Opslaan** haalt een item alleen uit de inbox als je het verwerkt hebt: een andere lijst (ook gekozen in Welke lijst?), datum of map; een andere naam, notitie of link laat het erin. Opnieuw vanuit Gedaan zet nog wel de datum eraf (die hoorde bij de vorige keer).
- **Afronden in het bewerkscherm**: in de kop, links van de punaise, staat het rondje van de lijst (`#actieAfronden`). Een tik zet het aan (groen, met een vinkje), nog een tik weer uit; het telt als wijziging. Pas bij **Opslaan** wordt het item afgerond, precies zoals een tik op het rondje in de lijst: de regel staat nog 1,5 s aangevinkt (terugtikken kan) en staat daarna in Gedaan; een herhalende actie schuift door. Ook bij een notitie. Niet bij een item dat al gedaan is: Gedaan en Archief hebben hun eigen venster (terugkijken en volgen). In de kop passen nu vier merkknoppen (`merkInKop`).
- Het **datumveld** in het bewerkscherm toont een week zoals de regel van een actie, met het weeknummer erachter: "7–13 dec · wk50" (deze week), "+1w · 14–20 dec · wk51", "−2 · 16–22 nov · wk47"; te smal: eerst zonder het weeknummer, dan "+1 wk" of "deze wk". Geen "nu" en geen pijl meer.
- **Tags overal**. Een map en een lijst hebben een veld **Tags** (het veld groeit mee met de tags; zoals de naam; in plaats van opzij te schuiven; eerst één regel; het #-teken in het veld): de standaardtags, bijvoorbeeld `#werk #bellen`. Alleen wat met `#` begint telt; bij opslaan blijft elke tag één keer over (`schoonTags`). Het veld staat in het bestand als `tags` bij de map (doen.json) of de lijst (mapbestand); een optioneel veld, geen nieuw formaat. Het **lijstje bij `#`** komt in elk notitieveld van een item: het bewerkscherm en het bewerkvenster van Gedaan (een gedaan item of een archiefregel). Het toont eerst de standaardtags van de map en dan van de lijst, in de ingevulde volgorde en zonder getal als ze nog nergens staan; daarna de gebruikte tags op naam met hun aantal. Gebruikt telt uit de notities van de eigen map: open, Gedaan en archief (`tagBron`); er wordt niets apart bewaard en tags van een andere map staan er niet in. **Zoeken met `#`**: in Gedaan op tag zoals in Lijsten (begint met, met het lijstje); in Mappen vindt `#` een map ook op zijn standaardtags.
- Versie 178: een notitie in Nieuw toont het inbox-teken achter de naam bij zoeken en in het mapscherm (niet in het blok Nieuw zelf), zoals een actie. **Vasthouden op een filterknop** en het rechtermuismenu daar werken alleen op het gekozen filter (zoals dubbeltik). **Springen** naar een item dat voorbij "Toon meer" staat: het blok breidt uit tot het item erin staat (ook in Eén lijst); daarvoor sprong je nergens heen. Onder de meldingen staat 8 px ruimte: een gescrolde lijst schoof anders strak onder een melding en zijn schaduw, alsof de melding erover lag.
- De inbox: ook een **notitie** kan in Nieuw staan (de inbox-knop in het bewerkscherm staat er nu ook bij een notitie); hij staat dan in het blok Nieuw en niet in zijn lijst, en niet bij Ooit. In het menu van een open regel staat **Naar inbox** of **Uit inbox**, direct onder Welke lijst?. Erin én eruit spring je naar het item (eerst alleen bij erin). Een nieuwe actie die je toevoegt nadat je een lijst koos (het icoon in de titel van die lijst), komt meteen in die lijst en niet eerst in Nieuw. **Rechtermuisknop op een filterknop** (alleen met een muis): een menu met wat vasthouden en dubbeltik daar doen (Instellingen › Vegen › Filterknoppen), vasthouden eerst; Niets staat er niet in.
- Er zijn twee notitieknoppen, logregel en tag (regel boven en regel onder zijn weg); ze zijn in een venster (bewerkvenster van Gedaan) zonder focus echt weg. Na een notitieknop volgt de cursor het toetsenbord nog anderhalve seconde (het scherm wordt pas kleiner als het toetsenbord er is). Het notitie-icoon in een leesvenster is een knop die de notitie kopieert (zonder notitie de link). Een **week in de regel**: deze week alleen de dagen ("7–13 dec"), een andere week het aantal weken ervoor ("+1 · 14–20 dec", te laat "−2 · 23–29 nov"); geen weeknummer en geen "nu"; past het niet: "deze wk", "+1 wk". Het leesvenster toont de week voluit met het nummer ("week 51 (14–20 dec)"). Het datumveld in het bewerkscherm is niet veranderd. Bij zoeken heet de regel onderaan "In Gedaan / Archief". Instellingen › Vegen › Filterknoppen: eerst Vasthouden, dan Dubbeltik. Het icoon Smal venster is gevuld als het venster smal staat.
- `index.html` (review punt 18): alleen een doorverwijzing zonder script, dus `script-src 'none'` in plaats van `'unsafe-inline'`. De regel staat in apps-basis (conventies.md, `check_app.py` staat hem toe en waarschuwt bij een `index.html` zonder script die nog `'unsafe-inline'` heeft).
- Datumregel: **morgen** staat in de gewone tekstkleur in plaats van grijs (klasse `morgen`; alleen een dag, geen week die morgen begint). Het datumblokje achter het icoon mag 1 px ruimer zijn dan de regel (`calc(100% - 20px)`): bij een gebroken zoomstand rondt de browser icoon, marge en tekst los af en brak "za 12 dec" af.
- Tags: een `_` in een tag blijft een `_` (was een spatie), in het label, de tagkeuze en bij zoeken met `#`; de labels onder een notitie staan één spatie (5 px) uit elkaar.
- Gedaan: de naam van een regel op één regel, afgekapt met "…" (zoals in de lijsten); helemaal in het leesvenster.
- Leesvensters: geen inbox-knop meer in de kop (Nieuw bij een actie, Opnieuw bij een gearchiveerde regel); dat doe je in het bewerkscherm (inbox-knop onderin), het menu of met vegen. Terugzetten in het leesvenster van een gedaan item blijft.
- Klembord: het notitie-icoon in elk notitieveld en het linkicoon in elk linkveld kopiëren de inhoud; korte mededeling "Notitie gekopieerd." / "Link gekopieerd.". Het linkicoon opende eerst de link; openen kan vanuit de lijst en het leesvenster.
- Mededelingen: wat geen waarschuwing of fout is, heeft de blauwe tint (`info`): gekopieerd, Ongedaan maken, staat nu in …, laden…, staat al open, backup opgeslagen. Oranje blijft voor waarschuwingen en fouten.
- Map-veld zonder map: het gestippelde mapje met een ?, zoals het Lijst-veld (`plekNaam`).
- Notitieknoppen, volgorde: regel boven, regel onder, logregel (datum), tag. Na een knop schuift de regel met de cursor in beeld, ook in een notitie die hoger is dan het scherm. Tag zet voor nu een nieuwe regel aan het eind met een # (de tagkeuze komt dan op); later: kiezen uit de standaardtags van de map.
- Notitieknoppen: in het bewerkscherm en in het bewerkvenster van Gedaan, links in de kop en alleen met de focus in de notitie; niet bij een map of lijst.
- **Gedaan-venster: Wijzigingen opslaan?** (gemeld; wijzigingen verdwenen bij Terugzetten): is er in het venster iets veranderd (naam, notitie, link, datum, tijd, lijst, map), dan vragen Terugzetten, Opnieuw, het kruisje, naast het venster tikken, Escape en de terugknop eerst "Wijzigingen opslaan?", zoals het bewerkscherm. Opslaan stuurt alleen wat in het venster veranderd is sinds het openen (ook bij een map en een lijst): wat intussen van een ander apparaat kwam op een veld dat je niet aanraakte, blijft staan; op hetzelfde veld blijft het als andere versie. Opslaan of Weggooien, daarna gaat het door (terugzetten of opnieuw, of dicht); het kruisje van de vraag = verder bewerken. Lukt Opslaan niet (lege naam, tijd in de toekomst), dan komt het venster terug met de melding en gebeurt er verder niets. De prullenbak vraagt niets.
- **Sneltoetsen voor de notitie** (bewerkscherm en Gedaan-venster): Alt+N naar de notitie (bewerken aan, cursor aan het eind); Alt+L Datum bovenaan (de log), Alt+D de datum (dd-mm en een spatie, zoals de log) en Alt+T de tijd (uu:mm en een spatie) op de plek van de cursor (in het bewerkscherm dus niet licht/donker); Tag, Opsomming en Nummer hebben geen toets (zelf typen: #, -, 1.; het overzicht heeft een kopje Notities (typen) met -, 1., #woord en *tekst*); ook vanuit een ander veld (eerst naar de notitie). Ze staan in de hint bij de notitieknoppen en in het overzicht Sneltoetsen (groep Bewerkscherm), niet in het menu. Met een ander venster erboven doen ze niets. Op Lijsten blijven Alt+L, N en O van de weergave. Het rechtermuismenu in de notitie, met lijnen tussen de groepen: Bewerken | Datum bovenaan, Datum invoegen, Tijd invoegen | Tag | Opsomming, Nummer, Vinklijst.
- **Tijdelijke meldingen zonder knop zweven**: "Notitie gekopieerd.", "Backup opgeslagen" en dergelijke staan direct onder de titelbalk, precies boven de kaarten (de scrollbalk telt niet mee), over de inhoud en boven een open venster, met een schaduw; een tik gaat erdoorheen. Er verschuift niets, ook niet als ze na 6 s weggaan (in de lijst sprong eerst alles omlaag en terug: flikkeren). Meldingen met een knop (Ongedaan maken, Downloaden) en fouten blijven in de rij bovenaan en duwen de inhoud omlaag.
- **Icoontjes bij de muis en in het menu van een regel** (nagemeten): elke tekening 14–17 px op zijn langste kant (het oogje stond op 17 px en was daardoor 14x10, Volg link 12 px, het vinkje in het menu 11 px omdat het menu elk icoon in een vak van 20 px perste). Het menu toont elk icoon in zijn eigen maat.
- **Lijst kiezen met het icoon in een kop** (gemeld): de lijst blijft staan. Het label van de gekozen lijst in het zoekveld wordt gemeten vóór de lijst opnieuw getekend wordt; meten met een lege lijst zette het scherm naar boven.
- Uit Nieuw: een bewuste handeling met lijst of datum haalt een item uit Nieuw. Welke lijst? (menu, vegen, dubbeltik): elke keuze, ook Zonder lijst of dezelfde lijst; sluiten zonder keuze niet. Bewerkscherm: Opslaan met een wijziging, of nadat in Welke lijst? iets gekozen is (ook zonder verandering; het kruisje vraagt dan eerst). Een datum zetten is altijd een wijziging.
- Bewerkscherm: geen oog (leesvenster) meer in de kop: links alleen de wisselknop actie/notitie, rechts punaise, ! en ↓ (passen alle drie vanaf 267 px) en het kruisje.
- Bewerkscherm: rechts van de prullenbak de inbox-knop (alleen een open actie): zet meteen in Nieuw (datum eraf), sluit het scherm en springt naar het item; een aan/uit-knop: staat hij in Nieuw, dan is het icoon gevuld in de kleur van Nieuw (zoals in de lijst, geen vlak achter de knop) en haalt een tik hem eruit. Met wijzigingen eerst Wijzigingen opslaan?. Het notitie-icoon in een notitieveld (bewerkscherm en Gedaan) kopieert de notitie; korte melding "Notitie gekopieerd."
- Rechtermuisknop: alleen de menu's van de app, nergens het browsermenu, ook niet op een link of (met een muis) in een invoerveld; op een telefoon blijft lang indrukken in een invoerveld van het toestel (plakken, selecteren).
- Terugknop: sluit eerst een open menu (vergrootglas, titelbalk, regel), daarna pas wat eronder staat.
- Rechtsklikmenu op een regel: de gebaren van In Gedaan en altijd Verwijderen (rood, als laatste).
- Iconen: **Terugzetten** = lijst-plus (terug op zijn lijst), **Opnieuw** = de inbox in lijnen (een nieuw item in
  Nieuw); bij vegen, in het menu, het leesvenster en het bewerkvenster.
- **Leesvenster** (voor gedane items en archiefregels hetzelfde; standaard naar links vegen): links het doosje,
  rechts Terugzetten of Opnieuw, het potloodje (het bewerkvenster) en kruisje; de naam voluit, notitie en link, lijst · map
  (zonder lijst alleen het gestippelde lijsticoon), "gedaan za 5 september · 10:00" en de herhaling.
- Het tijdstip van gedaan wijzigen terwijl het item elders al is teruggezet: vervalt (het blijft open).
- **Opnieuw**: een actie komt in Nieuw om opnieuw in te regelen, met de naam, notitie, link en lijst van toen
  en zonder datum, en je springt erheen (Lijsten, blok Nieuw, de regel licht op). De regel blijft: Gedaan is het
  logboek van wat je deed. Een exemplaar dat nog gedaan is gaat terug naar Nieuw in plaats van een nieuw; een open
  exemplaar: "staat al open". Een notitie komt open terug in zijn lijst.
- **Gedaan bijhouden** (Instellingen › Bewaren): Uit of een aantal regels tot 5000 (ook 2500). Eronder staat grijs hoeveel de gekozen map er nu bijhoudt ("Huis: 312 van 5000"). Bij 5000 regels is een mapbestand ruim 1,3 MB groter; elke wijziging uploadt het hele bestand.
- **Opruimen**: selecteren in Gedaan (een maand- of jaarkop, of Ouder dan …). De oude knop Archief opruimen in Instellingen is weg.

### 5.4 Bewerkscherm (item) en leesvenster
- **Ctrl+Enter** (Cmd+Enter op een Mac) = Opslaan in het bewerkscherm (ook vanuit de notitie), het Gedaan-venster
  en map of lijst bewerken; niet in een vraag, niet met een keuzelijst erboven. Enter zelf blijft zoals het was.
- Kop: één regel voor het bewerkscherm, het Gedaan-venster en het leesvenster. Links het icoon (wisselknop actie/notitie,
  het doosje); rechts de knoppen die wijken (rondje, vlag, punaise, prioriteit; in het Gedaan-venster de vlag) en het
  kruisje. Het icoon links en het kruisje blijven altijd. Tijdens het typen in de notitie maken de knoppen die wijken
  plaats voor de vier notitieknoppen (met het toetsenbord staan beide er); wat dan niet past valt van rechts af weg,
  gemeten op de echte kop bij openen, typen en een ander formaat. Past het daarna nog niet (rond 320 px), dan worden de
  notitieknoppen iets smaller (36 px). Rechts staan in het bewerkscherm en het leesvenster dezelfde knoppen in dezelfde
  volgorde.
- Velden: Naam (zonder label), Notitie, datumveld (kalendericoon = naar nu, pijlen ‹ ›), Dag/Wk/Mnd/Kw/Jr met
  Herh. (bij een actie; boven en onder de gewone 12 px), Link (icoon opent hem), Lijst, Map (een andere map = verplaatsen). Onderin prullenbak en Opslaan.
- Lijst-veld en Welke lijst? zonder lijst: alleen een grijs vraagteken, rechtop; "Zonder lijst" voor de schermlezer.
- Naam en Link (ook bij map en lijst bewerken) zijn tekstvakken, geen invoervelden: geen balk met suggesties
  boven het toetsenbord. De naam groeit mee over meer regels; de link blijft één regel en scrollt opzij. Een geplakte
  regelovergang wordt een spatie; Enter sluit het toetsenbord.
- Een item gaat pas uit Nieuw als je iets verandert en opslaat.
- **Klad**: gaat de app naar de achtergrond met een niet-opgeslagen wijziging, dan bewaart hij die (`klad`); bij de
  volgende start gaat het bewerkscherm er weer mee open, als nog niet opgeslagen. Alleen de velden die je veranderde,
  over de stand van het item op dat moment. Is het item weg: de tekst in het logboek.
- Sluiten met een wijziging: de vraag Weggooien/Opslaan; een tabblad sluiten: de vraag van de browser.
- Punaise, !, ↓ (en Nieuw) als knop: uit grijs (`--merk-uit`), aan in hun eigen kleur (punaise leisteen gevuld, in donker
  licht; ! effen rood, iets groter; ↓ blauw, iets dunner). Dezelfde simpele iconen, geen vlak.
- **Leesvenster**: rechts Bewaren als tekst, het potlood (bewerken) en het kruisje (geen punaise of prioriteit: dat doen
  het regelmenu en het bewerkscherm); de naam voluit, lijst · map, datum voluit, notitie, link.
- **Notitieknoppen**: Datum bovenaan, Tag, **Vet** en één **lijstknop** met een pijltje (zoals de prioriteit): een tik opent een menuutje met Opsomming, Nummer en Vinklijst; op de knop het icoon van de soort die je het laatst koos. Vet: om de selectie, of zonder selectie om het woord bij de cursor, één sterretje aan elke kant (`*woord*`, zoals de leesstand het leest); staat het er al, dan eraf (ook Ctrl+B en in het rechtermuismenu). Een menu bij de notitie laat hem in de bewerkstand. Aangetikt terwijl je typt (telefoon) houdt het menuutje van de lijstknop de focus in de notitie, ook bij een tik op een keuze: het toetsenbord blijft staan; zo'n menu sluit niet bij resize of scroll (het zichtbare deel verschuift met het toetsenbord). Zolang een menu bij de notitie open is, blijft de rij notitieknoppen staan (ook met de muis, als de focus in het menu staat).
- **Drie niveaus in lijstjes**: twee spaties voor het teken per niveau (opsomming, nummer, vinkje); in beeld ingesprongen tot onder de tekst van de regel erboven, bolletjes • ◦ ▪. Enter springt mee in; Enter op een lege regel op niveau 2 of 3 gaat een niveau terug, op niveau 1 stopt het lijstje; nummers tellen per niveau. Tab en Shift+Tab op een lijstregel (laptop), Inspringen en Terug in het menuutje van de lijstknop.
- **Opsommingen in een notitie.** Een regel die met **streepje en spatie** begint (en daarna tekst heeft) is een opsommingsregel; alleen dat teken, geen sterretje. Het bestand blijft gewone tekst (oudere versies en de export tonen het streepje). **In beeld:** een bolletje in plaats van het streepje; in het leesvenster en de leesstand is elke opsommingsregel een eigen blok met het bolletje in een eigen vak, zodat een lange regel precies onder zijn eigen tekst inspringt (in elk lettertype); in een regel van de lijst (één regel hoog) gewone tekst met het bolletje. Zonder opsomming verandert er niets. **Bewerken:** het tekstvak toont het streepje. Derde notitieknop **Opsomming** (na Datum en Tag): zet het streepje voor de regel met de cursor, of haalt het weg. **Enter** op een opsommingsregel begint de nieuwe regel met een streepje; Enter op een lege opsommingsregel haalt het streepje weg (einde van de opsomming); Ctrl+Z blijft werken. Een los streepje onderaan wordt niet bewaard en telt niet als wijziging (zoals de losse # van de knop Tag). Met het toetsenbord op een smal scherm passen er door de extra notitieknoppen minder merkknoppen in de kop (280–420 px, met vier notitieknoppen: 0, 0, 1, 2).
- **Genummerde lijstjes.** Een regel die met **een getal (1 tot 3 cijfers), een punt en een spatie** begint, is een genummerde regel. **In beeld:** het nummer zoals getypt; in het leesvenster een eigen blok met het nummer in een eigen vak, zodat een lange regel onder zijn tekst inspringt. **Enter** op een genummerde regel: de nieuwe regel krijgt het volgende nummer; regels eronder die doortellen (n+1, n+2, ...) schuiven één op, tot aan de eerste regel die niet doortelt (**hernummeren bij Enter**; een regel weghalen hernummert niet). Enter op een lege genummerde regel haalt het nummer weg. Vierde notitieknop **Nummer**: zet het nummer voor de regel (doortellend na de regel erboven, anders 1), haalt het weg als het er staat; Opsomming en Nummer vervangen elkaars teken. Vier notitieknoppen passen op 320 px (gemeten). Altijd aan.
- **Vinklijstje**: een regel die met `[ ] ` (open) of `[x] ` (afgevinkt) begint, met tekst erna. In beeld een hokje, afgevinkt grijs en doorgestreept; in de lijst ☐ en ☑, bij kopiëren `[ ]` en `[x]`. Een vijfde notitieknop Vinklijst (werkt als Opsomming: de regel met de cursor wordt een vinkregel of weer gewoon; een streepje of nummer wordt vervangen). Enter na een vinkregel geeft een nieuwe `[ ] `, Enter op een lege vinkregel stopt. Een tik op het hokje vinkt af of weer open (de tik hoort bij de tekst van zijn regel en niet bij een plek: de zoveelste vinkregel met die tekst wisselt, ook als er intussen regels bij kwamen, en anders niets; tags in de notitie veranderen de hokjes niet): in de leesstand van het bewerkscherm in het tekstvak (opslaan met Opslaan, bewerken gaat er niet voor aan), in het leesvenster meteen opgeslagen (van een gedaan item alleen in de proef; het blijft gedaan); in de lijst zelf niet. Snel beginnen: `[` en een spatie aan het begin van een regel (ook na inspringen) wordt meteen `[ ] `; één keer backspace direct daarna zet terug wat je typte.
- **Vet, de leesstand en kopiëren met opmaak.** **Vet:** `*tekst*` (de regel van WhatsApp): het eerste sterretje direct voor het eerste teken en het laatste direct na het laatste, op één regel; ervoor en erna geen letter, cijfer of sterretje (5*3*2 blijft heel); nooit in een webadres. In beeld vet zonder de sterretjes: in het leesvenster, de leesstand en ook in de lijst. Geen cursief, doorgehaald, code of citaat (bewust: gewone tekens houden hun betekenis). **Leesstand in het bewerkscherm** (ook het venster van een Gedaan-regel): staat de focus niet in de notitie en is hij niet leeg, dan staat op de plek van het tekstvak dezelfde tekst opgemaakt, in hetzelfde vak met een dunner, lichter kader (1 px, wit vlak; de tekst op dezelfde plek). Eén tik opent het tekstvak met de cursor op de plek van de tik (de pagina scrolt niet: de getikte regel blijft waar je tikte) (elk stukje tekst kent zijn plek in de getypte tekst); Enter of spatie met het toetsenbord (cursor aan het eind; voor de schermlezer een alleen-lezen tekstvak "Notitie, Enter om te bewerken"); geeft de app het tekstvak zelf de focus, dan komt het eerst uit de leesstand; het veld verlaten zet de leesstand terug; een notitieknop gaat eerst naar het tekstvak. Een lege notitie is meteen een tekstvak. **Kopiëren:** een notitie met lijstjes of vet gaat als gewone tekst én als HTML (ul, ol met beginnummer, b; alles ontsnapt) naar het klembord; zonder opmaak of zonder ClipboardItem alleen gewone tekst. **Altijd:** eerst lezen, lijstjes en vet (geen instelling meer). **Kopiëren**: altijd de gewone tekst zoals hij in Doen staat (`- `, `1. `, `[ ] `, `[x] `, `*vet*`); de opgemaakte versie ernaast is weg: OneNote herkent bij plakken geen hokjes van buiten (☑ werd een los vinkje) en maakte van "alleen tekst" geen nette tekst. Zo krijgt elke app hetzelfde.
- **Het taglijstje bij # in een notitie** staat nooit boven de typregel. Twee standen, Instellingen › Notities › **Taglijstje** (per apparaat): **Bij de regel** (standaard) direct onder de regel waar je typt, over de rest van de notitie heen, tot aan het toetsenbord of de knoppenbalk; is daar geen ruimte voor vier tags, dan schuift de notitie zodat de typregel bovenaan het zicht staat. **Onderaan**: een vaste strook van hooguit vier tags net boven het toetsenbord of de knoppenbalk, de typregel erboven in beeld (bij een klein zicht wordt de strook kleiner). Kan de notitie niet verder schuiven, dan komt er zolang het lijstje open is ruimte onder de inhoud. Het lijstje volgt ook het verschuiven van het zichtbare deel (visualViewport scroll), komt op als je met de pijltjes in een tag gaat staan, kapt een heel lange tag af met puntjes, en het vak wijst er voor een schermlezer naar (aria-controls, aria-expanded, aria-activedescendant). Drie groepjes met een kopje (zoals bij # in het tabblad Mappen): de standaardtags van de lijst, die van de map, en Overig (verder gebruikt in notities van de map: open, Gedaan en archief). Een tag staat één keer, in zijn eerste groepje; een leeg groepje valt weg; binnen een groepje staat bovenaan wat met de getypte letters begint. **Doortypen** maakt er één rij zonder kopjes van: links de tag, rechts grijs waar hij vandaan komt (icoon en naam van de lijst of map; bij Overig het aantal); wat met de letters begint staat bovenaan, over de groepjes heen. Zo ook bij # in het tabblad Mappen: rechts de map, en dezelfde tag in twee mappen is twee regels (een tik opent het bewerkvenster van die map). Zonder standaardtags één rij met aantallen. Het lijstje bij # in een zoekvak blijft boven de balk staan. **Toetsen** (elk taglijstje, ook in een zoekvak): Tab vult de bovenste tag aan (of de aangewezen); pijl omlaag en omhoog lopen door het lijstje en Enter kiest de aangewezen tag. Zonder aangewezen tag is Enter gewoon Enter, en de spatie blijft een spatie (anders kun je geen nieuwe tag typen die het begin is van een bestaande).
- **Bewerken aan en uit.** Bewerken gaat vanzelf aan bij een tik in de tekst. In het notitieveld staat altijd **één icoon**: in rust het notitie-icoon (kopiëren), tijdens het bewerken op dezelfde plek een **potlood** zonder vlak; een tik erop stopt het bewerken. Een lege notitie houdt het notitie-icoon. Het veld is er niet hoger voor. Verder het **rechtermuismenu** in de notitie (met een muis; Bewerken met een vinkje, daaronder Datum, Tag, Opsomming en Nummer, die het bewerken ook aanzetten; Shift+rechtsklik geeft het menu van de browser) en **Escape**: de eerste stopt het bewerken, de volgende sluit pas het scherm.

- **Schuiven in vensters met velden** (bewerkvenster van een map, een lijst en een Gedaan-regel): de kop en de knoppenrij (Opslaan) staan vast, alleen de velden ertussen schuiven. Met het toetsenbord open (cursor in een veld en het zichtbare deel onder 80% van de volle hoogte) gebruikt het venster de volle zichtbare hoogte in plaats van 80%. Het veld met de cursor komt in beeld met 60 px ruimte voor het volgende veld, zonder zelf boven de rand uit te schuiven; staat het al goed, dan schuift er niets; een notitie hoger dan het zicht volgt de regel met de cursor. Het venster zelf verschuift niet (de browser deed dat om een veld te laten zien en liet het zo staan). In het bewerkscherm van een actie geldt alleen het in beeld brengen van het veld.
- **Toetsenbord open**: één bepaling, voor de tabbalk en voor de vensters. Het toetsenbord is open als de focus in een tekstveld staat en het zichtbare deel onder 80% van de volle hoogte is. De volle hoogte wordt bij elke wissel van het formaat zonder focus in een tekstveld opnieuw bepaald, ook lager (een kleiner venster, Smal venster terug, de telefoon gedraaid); met de focus in een veld groeit hij alleen. Met een muis en zonder aanraakscherm is er nooit een toetsenbord op het scherm.
- **Instellingen: schakelaars en keuzevelden.** Een keuze tussen Uit en Aan is een schakelaar (Alleen op wifi, Knoppen bij de muis, en de Weergave-schakelaars); meer keuzes is een keuzeveld dat een venster opent (Gedaan opent met, Versturen na · wifi en · mobiel, Taglijstje, Linkteken en dergelijke). Alleen Standaard tonen blijft een rij iconen, zoals de filters. De schakelaars en keuzevelden van Synchroniseren, Lijsten en Notities komen uit één tabel in de code.
- **Toetsenbord en focus**: een groep keuzes (Instellingen, kleur, wanneer, de periode in Gedaan) is één Tab-stop: Tab komt uit bij de gekozen keuze, de pijltjes lopen door de groep en kiezen meteen. Na Enter of spatie op een filterknop, een keuze in Instellingen of een schakelaar bij Knoppen bij de muis blijft de focus op die knop, ook al is hij opnieuw opgebouwd. Een tag kiezen met Tab of Enter in een zoekvak houdt de focus in het vak; met de vinger sluit het toetsenbord. Het potlood bij de notitie is geen Tab-stop (Escape stopt het bewerken). Het overzicht Sneltoetsen krijgt de focus en schuift met de pijltjes, PageUp/Down, Home en End.
- **De focus na een verdwenen regel** (Lijsten): verwijderd, afgerond, naar een andere lijst of map: de focus gaat naar de volgende regel, bij de laatste naar de regel erboven; ook na een menu, venster of het bewerkscherm. Alleen als de focus nergens anders staat.
- **Escape op een ander tabblad** dan Lijsten: een zoekveld met tekst maakt de browser eerst leeg; daarna (leeg zoekveld of geen focus) terug naar Lijsten, zoals de terugknop. Op een regel gaat Escape naar het zoekveld. Op Lijsten zelf doet Escape niets (de terugknop vraagt daar Doen afsluiten?), behalve in een leeg zoekveld: dan gaat de focus eraf en komt het vergrootglas terug.
- **Een knop met een menu wisselt** (Meer, de lijstknop, Menu): een tik opent, nog een tik op dezelfde knop sluit. Sluit een tik het menu al bij het neerzetten, dan opent dezelfde tik het niet meteen weer (dat gaf flikkeren).
- **Escape doet wat de terugknop doet.** Eén plek in de code: eerst slepen afbreken en in een notitie het bewerken stoppen, dan sluit de bovenste laag (menu, selecteren, venster, deelscherm; met wijzigingen eerst de vraag), net als het kruisje. Is er niets open, dan doet Escape niets (geen "Doen afsluiten?" en geen ander tabblad); op een regel in de lijst gaat de focus terug naar het zoekvak. Een menu dat met het toetsenbord geopend is, geeft de focus daarna terug.
- **Ruimte rond de schermen**: elk tabblad begint 12 px onder de titelbalk (ook onder een melding) en 14 px van de zijkant; onder de filters 12 px. Niets is breder dan het beeld.
- **Tik in de notitie** (leesstand): de cursor komt op de plek van de tik, ook in een notitie zonder opmaak (daar kwam hij aan het eind).

### 5.5 Instellingen
- Elk blok klapt in en uit (tik op de kop of het pijltje), per apparaat onthouden, standaard alles dicht. In de kop van
  Synchroniseren het icoon alles in- of uitklappen (zoals op Lijsten).
- Vegen (per apparaat; tussen Weergave en Bewaren), vier groepen:
  acties en notities (naar rechts, naar links, vasthouden, dubbelklik: Afvinken · Leesvenster · Welke lijst? · Menu · Niets;
  standaard Afvinken, Leesvenster, Menu, Welke lijst?),
  in Gedaan (het tabblad en gedane items elders; Terugzetten · Leesvenster · Verwijderen · Menu · Niets, standaard rechts
  Terugzetten, links Leesvenster, vasthouden Menu, dubbeltik Niets; gearchiveerd heet het in het menu Opnieuw).
  Mappen en lijsten: Leesvenster · Bewerken · Favoriet · Menu · Niets
  (standaard rechts Favoriet, links Leesvenster, vasthouden Menu). Een bewaarde instelling van vóór Menu: wat nog op de oude
  standaard stond schuift mee, een eigen keuze blijft. Filterknoppen: Dubbeltik en Vasthouden, elk Per lijst / Eén lijst ·
  Licht / donker · Niets (standaard allebei Niets: Per lijst / Eén lijst is de tweede tik op Alles). Niets: die kant schuift niet. Afvinken zet een net afgevinkte regel terug. Welke lijst?
  zonder map: het leesvenster. Het icoon achter de regel volgt de handeling.
- Rood in donker: vlakken, iconen en randen #D92D20 (`--rood`, minstens 3:1), rode tekst #F04438 (`--rood-tekst`, 4,3:1);
  licht één rood #B42318.
- De titel Synchroniseren is een hint, ook als het blok dicht is: rood bij een probleem (opnieuw aanmelden, niet gelukt,
  geen toegang), oranje als je offline bent en er wijzigingen wachten; anders gewoon (ook bij "even wachten").
- Op volgorde: Synchroniseren (aangemeld als, OneDrive-map, Bijgewerkt, Nu synchroniseren, afmelden), Lijsten (per
  apparaat: Openen met, Nieuw item, Volgende week vanaf, Standaard tonen), Weergave (per apparaat: Knoppen zonder
  bijschrift, Inzoomen; Donker: Uit · Aan · Systeem · Op tijd · Zon, standaard
  Uit; bij Op tijd Donker vanaf / Licht vanaf met een keuzelijst per half uur (zoals Thuis; zonder de tijd van de andere regel), bij Zon Donker vanaf / Licht vanaf van
  1 uur voor tot 1 uur na zonsondergang/-opgang en de Plaats), Notities (per apparaat: Taglijstje), Bewaren (Gedaan bijhouden: het aantal
  gearchiveerde regels, met eronder de stand van de gekozen map; Terugzetten kan: de bewaartijd; Logboek), Lokale backup, Gegevens (Backups per bestand, Logboek), App (versiestempel, Opslag vastgezet, Sneltoetsen). Onder Synchroniseren op Android ook Alleen op wifi; onder Lijsten met een muis Knoppen bij de muis met de lijst van knoppen.
- Een kortere bewaartijd met Gedaan bijhouden aan: meteen (het blijft in Gedaan). Zonder archief, of Gedaan bijhouden kleiner/Uit: online eerst alle mappen ophalen (het veld zegt even
  "Bezig…") en dan precies tellen over alle mappen; offline of niet alles opgehaald: "Minstens n …", en ook zonder
  iets hier de vraag ("… in andere mappen"). Langer bewaren: meteen, zonder vraag.

### 5.6 Uiterlijk
- Kleuren, maten en letters als thuis (17 px minimum, namen 20 px). Hoeken `--r` 6 px, `--rk` 10 px.
- Tekens achter een naam (linkteken, Nieuw, ster of ↓) staan steeds 10 px van de naam en van elkaar, midden op de regel,
  zoals Thuis; ook na een afgekapte naam (precies tot het beletselteken). In een regel via `--nmgap`.
- Namen in het script: "doen" is de app en `doen.json`; het scherm Lijsten heet `lijsten…` (`tekenLijsten`, `lijstenStand`,
  `lijstenBlokken`), de filters `FILTER_…`. De schermkenmerken (`tab-doen`, `scherm-doen`, `doenLijst`) zijn gebleven.
- Kleuren op één plek: het palet staat in `:root` (elke kleur één keer, met een naam; doorzichtige tinten via
  `rgba(var(--…-rgb), a)`); het script spiegelt wat het nodig heeft in `KLEUR` (zelfde namen), en icoontekeningen
  noemen een vaste tweede kleur bij naam (`{wit}`). Verder staat nergens een kleurcode, op de `theme-color` na; een
  kerntest bewaakt dat, ook dat `KLEUR` en `:root` gelijk zijn.
- Onder de kop van elk venster van onderen staat altijd een lijn (`--lijn`), zoals Thuis; in het leesvenster onder de
  naam (kop en naam samen zijn de kop).
- Dubbeltik, ook met de muis (Instellingen › Vegen, per groep, standaard Niets; overal het woord Dubbeltik): alleen als hij ingesteld is, wacht een gewone
  klik 250 ms (`DUBBEL_MS`) en gaat dan alsnog door; rondje, blaadje, linkteken en Enter blijven direct.
- Vegen aan een venster kan aan het greepje en aan de hele kop (niet op een knop of veld), zoals Thuis; omhoog in een
  venster dat niet groter kan, veert het een kwart mee (hooguit 16 px) en terug.
- Vensters van onderen (leesvenster, keuzelijsten, Gedaan-venster, Lijst/Map bewerken, vragen) hebben bovenaan een
  greepje. Naar beneden slepen: het venster volgt; los na een derde van de hoogte of na een snelle veeg sluit het, anders
  veert het terug. Naar boven slepen of een tik: zo hoog als het scherm (tot onder de titelbalk), alleen als de inhoud
  niet past (venster op zijn maximum van 80%; het leesvenster en het Gedaan-venster mogen al tot onder de titelbalk);
  vanuit vol omlaag eerst weer gewoon. Kan het groter, dan is het greepje een knop (Groter/Kleiner).
- Donkere modus: `:root.donker` geeft dezelfde namen donkere waarden (bijna zwarte achtergrond `#11161C`, kaarten `#1B222B`,
  lichte tekst; mapkleuren, wit en geel blijven). Vlakken hebben een eigen rol naast lijnen (`--oppervlak`, `--accent-vlak`,
  `--herhaal-aan`), zodat gevulde knoppen donker blijven met witte tekst. Iconen uit het script houden hun kleur in de tekening;
  in donker zet een CSS-regel per kleur (`[stroke="#…"]`, `[fill="#…"]`) ze om. In donker heeft elk gevuld mapicoon een licht randje
  (zoals de punaise; Leisteen donker gevuld); het volle lijsticoon in een Leisteen-map is effen licht accent. Vensters van onderen (`--venster`): in donker `#1B222B` met een dun licht randje boven en 60%
  verduistering eromheen (licht: pagina-achtergrond, 35%). Opstartscherm van Android (manifest `background_color`): leisteen #334E68, de
  kopbalk, in licht en donker gelijk (één vaste kleur).
- Opstarten in donker: een klein kopscript in `<head>` (direct na de manifest-link) zet `html.donker` vóór de eerste
  tekening, uit een kopie in localStorage (`doen.donker`: stand, van/tot, Zon per datum voor 31 dagen in ms vanaf
  middernacht met de verschuiving verrekend). Kapot, leeg of onvolledig: licht. IndexedDB blijft de bron; het grote
  script zet eerst `klaar` (tot dan `html:not(.klaar) body{visibility:hidden}`), rekent de stand opnieuw uit en schrijft de
  kopie bij elke wijziging. Dit is de enige sleutel in localStorage (gedeeld met de andere apps); twee inline scripts,
  beide met een hash in de CSP. Wisselen gebeurt meteen, met één timer tot
  het volgende moment (en opnieuw bij terugkomen in de app). Zon rekent zonsop- en ondergang zelf uit (zonsvergelijking),
  op de plaats van de tijdzone van het apparaat (tabel uit de openbare tijdzonedatabase); onbekende tijdzone: Zon kan niet.
  Bij het starten wordt Donker als eerste gelezen, zodat het scherm niet eerst licht verschijnt.
- **Weergave: een tijdelijke stand over de instelling.** Het menu (Weergave), de knop in de titelbalk, Alt+D en het
  gebaar veranderen de instelling Donker niet: ze zetten Licht of Donker eroverheen, of Volg instelling. Die stand
  blijft (ook na herstarten, ook in het kopscript) tot je Volg instelling kiest of in Instellingen een stand van Donker
  kiest. Knop, Alt+D en gebaar gaan rond zo dat elke tik iets laat zien: Volg instelling, het andere uiterlijk, het
  eigen uiterlijk vast, en weer Volg instelling.
- Accent leisteen `#334E68` (`--accent`, `KLEUR.accent` = `ACCENT`). App-icoon: wit vinkje in een rondje op leisteen. Filterkleuren: Nu oranje `#C2410C`,
  Later blauwgroen, Ooit grijs, Herhaal groen; te laat warm rood `#B42318`.
- Iconen op één plek: de tabel `ICOON` in het script (per icoon de tekening met plaatshouders voor maat, kleur en
  lijndikte) en `icoon(naam, { maat, kleur, dikte })` voor een variant; een kerntest weert het achteraf bewerken van de tekst.
- Kleur per map uit acht: leisteen, kobalt, paars, framboos, steenrood, okergeel, groen, groenblauw (contrast met wit
  minstens 4,5). De kleur zit in de titelbalk en de mapregel; knoppen en filters houden hun eigen kleur.
- Knoppen en filters zonder vlak (behalve gekozen, +, tekstknoppen, schakelaars); velden met rand; vergrootglas op
  licht grijs. Geen tekstselectie in knoppen en koppen. Focusranden alleen met het toetsenbord.
- Knoppen in de koppen: icoon 32 px, tikvlak 44 px (steekt iets boven en onder uit); knoppen op afstand van het klappijltje en het aantal.

## 6. Veiligheid, backups en terugzetten

- Geen code van anderen; gegevens alleen via `textContent`; links alleen `https://` (bij opslaan én tonen); CSP met
  script-hash (`update_cache_version.py` rekent hem uit, `check_app.py` controleert); geen `on…="…"` in de HTML.
- Aanmelden: eigen PKCE-flow, eigen app-registratie, scope `Files.ReadWrite.AppFolder offline_access` (alleen de
  app-map). Ouder dan 20 uur: stil opnieuw (prompt=none), bij het starten en bij terugkomen na minstens een uur weg
  (zoals Thuis), alleen als er niets openstaat en Microsoft bereikbaar is. Het token staat in IndexedDB op het domein dat de apps delen; de kleine scope beperkt de schade.
- Dagbackup per bestand dat die dag voor het eerst wordt geschreven (ná het schrijven, met de tekst van ervoor; zoals Thuis); 14 dagen plus de eerste van elke maand
  (12 maanden); niet bij een verdachte klok. Bij de dagbackup van doen.json ook de bestanden van verwijderde mappen
  (`wezenWeg`: niet in doen.json en geen mapbestand meer): hun backups volgens dezelfde regel, `_voor_terugzetten` als er
  geen backup meer over is; vangnet op de backups van doen.json. Mislukt hij, dan per bestand een uur niet opnieuw, daarna met de tekst van
  de eerste poging van die dag. In de submap `backups` (zoals Thuis): de app maakt hem bij een 404 (POST;
  409 = bestond al). Opruimen, het aantal en Backups kijken alleen daar en alleen naar het backuppatroon; een lange
  lijst komt in pagina's (`@odata.nextLink`: alleen naar `https://graph.microsoft.com/`, hooguit 20 pagina's;
  mislukt een vervolgpagina of is hij te lang, dan mislukt de hele lijst). Oudere backups in de app-map (van een oudere opzet) ziet en ruimt de app niet;
  die ruimt de gebruiker met de hand op. `_voor_terugzetten` blijft in de app-map.
- Terugzetten per bestand (eerst `_voor_terugzetten`, dan Ongedaan maken); offline met een oranje bevestiging en een
  `vervang`-handeling vooraan.
- Lokale backup per apparaat: één JSON (elk bestand zoals in OneDrive) en één CSV; eerst alles ophalen; offline wat er
  is, met de ontbrekende mappen erbij.
- Lokale backup terugzetten zonder OneDrive (offline, geen map gekoppeld, of OneDrive niet bereikbaar: 5xx, 429, netwerk,
  aanmelden lukt niet): de backup komt meteen op dit apparaat in beeld, met alle mappen uit de backup (ook op een nieuw
  apparaat), en gaat naar OneDrive zodra dat weer werkt. Bij een storing alleen een melding; geen toegang (403/404) blijft
  de gewone foutmelding.
- Een bestand dat er was en nu weg is, wordt nooit stil opnieuw gemaakt. Opslaan op het apparaat mislukt: melding die
  blijft staan. Onverwachte fouten: een regel in het logboek. Foutcodes van OneDrive in gewone woorden met het nummer
  erachter (507 vol, 429/503 even wachten, 423 in gebruik, 5xx niet bereikbaar, 401/403 geen toegang); onbekend: "code n".
- Terugzetten in stappen (review 12): `terugLezen` (backup klaarmaken, geen netwerk), `terugControle` (nieuwer
  formaat, wachtende wijzigingen, klok), `terugMappenHouden`, `terugBewaren` (dagbackup, stand van ervoor),
  `terugSchrijven` (If-Match); een verwijderde map: `terugMapOpnieuw`. `terugzetten` houdt alleen sync.bezig en de melding.
- **Niet in een frame:** in een frame van een andere site toont de app niets (frame-ancestors werkt niet in een meta-CSP).
- **Namen bij het lezen:** opgeschoond zoals bij typen (onzichtbare tekens, richtingstekens); een schone naam blijft gelijk.
- **Dagbackup zuinig:** eerst kijken of de backup van vandaag er al is (een verzoek zonder inhoud); dan niets uploaden.
- **Lokale backup:** de toestemming voor de eigen map wordt direct na de tik gevraagd (vóór het ophalen van de mappen). Per bestand wordt bijgehouden of het in de map staat; wat daar niet lukt gaat naar Downloads. De melding zegt waar de backup staat (in de map, deels in de map, of in Downloads); de reden staat in het logboek.
- **Hoofdtak op GitHub:** beschermd tegen geforceerd pushen en verwijderen (instelling op GitHub, per repo).
- De repo is openbaar: geen persoonlijke gegevens in code, tests, ontwerp of bouwlog (ook geen voornaam); vastleggen onder de naam mv-systems.

## 7. Performance

- Per bestand één keer parsen; een ronde zonder verandering rekent en tekent niets.
- Alleen de gekozen map als model, plus `doen.json`; andere kopieën blijven tekst tot ze nodig zijn (`modelVan`
  leest een map pas bij gebruik in; zoeken met `/` leest alles in en laat het daarna weer los, behalve wat in beeld of
  onderweg is). Een item over alle mappen zoeken (`mappenMet`) leest alleen een map in waarvan de tekst de id bevat.
  Dubbele ids over bestanden: via de ids uit elke kopie (alleen JSON.parse, bewaard zolang de kopie gelijk is). Een
  kopie met dezelfde versie en tekst geeft hetzelfde model (ook na opnieuw lezen of een ronde).
- Kopie per bestand apart opslaan.
- De indeling van Lijsten is een pure functie (`lijstenBlokken`); lijstregels hergebruiken op `recordSleutel`;
  `content-visibility:auto`; per keer 50 (instelbaar) met "Toon meer (nog n)" (elk blok een eigen teller; een tik tekent opnieuw en zet de focus op de knop van
  dat blok; één hulpfunctie `eersteRijen`); een ingeklapt blok wordt niet opgebouwd.
- Zoeken op vooraf genormaliseerde naam, één keer per toets.
- Meten met `test-prestaties.py`: 10 mappen, 2000 items in één map, 4× tragere processor.
- Een ander formaat (draaien, toetsenbord): één luisteraar, hooguit één keer per beeldje, die de taken in vaste
  volgorde doet (`bijFormaat`: typen en taglijst, kop, bewerkscherm, breedte).

## 8. Tests

- `doen-tests.cjs` (kern): schema, lezen/schrijven, handelingen, samenvoegen en botsingen, datums en herhalen,
  filters en blokindeling, klok, meldingsnamen, testhaak, sync-velden; mutatiecontrole.
- `doen-dom.cjs` met `tests/*.cjs` (jsdom en fake-indexeddb, per onderwerp): schermen, netwerkfouten, 412, meerdere
  vensters, terugzetten, lokale backup, klad, botsingsmeldingen, mapmodellen. `DEEL=…` draait één deel; `ONDERWERP=…` een of meer onderwerpen, `ONDERWERP=alles` elk
  onderwerp in een eigen proces, twee tegelijk (`TEGELIJK=1`: na elkaar), met een overzicht. De tests starten zoals de app start (geen eigen standaard voor Gedaan). Testhaak
  `window.__doen`. Korte wachttijden via `stil(min)`: minstens zo lang, dan tot geen venster nog een korte timer
  (≤ 60 ms) of animatieframe heeft; `slaap` alleen voor bewuste wachttijden (1,5 s afvinken, lang indrukken, aftellen).
- **Vaste klok:** de DOM-tests draaien alsof het 12:00 is (vandaag, of `DATUM=jjjj-mm-dd` voor een lastige dag zoals een
  maandag of de jaarwisseling); de tijd loopt vanaf daar door. Middernacht valt zo nooit midden in een test.
- **Opbouw van de code:** inhoudsopgave en blokken met een vaste kop, zie `ARCHITECTUUR.md`; een kerntest bewaakt ze,
  en dat er geen ongebruikte functies of constanten zijn.
- `mutaties.py` (kern) en `mutaties-dom.py` (DOM): elke mutatie moet gevangen worden; een kapotte mutatie opnieuw
  verankeren of weghalen, nooit de code eraan aanpassen.
- `test-opmaak.py`, `test-toegankelijk.py` (axe), `test-prestaties.py`, `test-sw-*.py`. De drie browsertests gebruiken
  ook de testhaak en `stil()` (pw_hulp.py, met een init-script dat de korte timers bijhoudt). De verzonnen gegevens
  `VOORBEELD` staan ook in pw_hulp.py; test-toegankelijk doet alleen axe, de opmaakcontroles daarop staan in test-opmaak.
- Per wijziging de bijbehorende tests, met een test die faalt op de oude code. GitHub Actions: tests per push,
  mutaties 's nachts.
- **Kruistest (test-kruis.cjs):** deze versie en een eerdere lezen elkaars bestand, tegen de vorige push en tegen de laatste versie met een ander formaat; draait bij elke push.
- `test-prestaties.py` meet ook met een groot archief (5000 regels) tegen eigen grenzen. De trage delen (twee vensters, 3000 regels opruimen, trage download) draaien in de schermreeks, maar bij de mutaties alleen voor hun eigen mutaties.
- **Versiestempel:** het datumdeel is de datum in hex (JJJJMMDD), het volgnummer telt per dag vanaf 001; met de hand gezet in `doen.html` en de statusregel hierboven. `update_cache_version.py` rekent alleen de hash en de cacheversie uit.

## 9. Bewuste afwijkingen van conventies.md

- Als thuis: eigen OneDrive, lokaal eerst met wachtrij, ISO-datums, gedane hoeken, Ongedaan maken na 6 s.
- Anders dan thuis: meerdere bestanden (één per map), geen samenvoegen tussen personen, eigen scope (app-map).

## 10. Ontwerpvragen en hoe ze nu staan

1. Items zonder map — Map? staat in Mappen onder "Zonder map", alleen als er iets in staat.
2. Filters — alleen binnen de gekozen map, geen tellers in Mappen.
3. Zoeken — in de map; `/` in alle mappen; `@` en `#`.
4. Verplaatsen zonder kopie — offline niet, met melding.
5. Gedaan — per map, één logboek met het archief (tabblad Gedaan), herhalende als losse kopie; na de bewaartijd naar het archief.
6. Map en scope — app-map, `Files.ReadWrite.AppFolder`.
7. Botsingen — de laatste wijziging wint (tijd per veld); melding bij tekst, de rest stil met logboek.
8. Notitie maken — + maakt een actie; omzetten in het bewerkscherm.
9. Gedane hoeken — waarden van thuis (6/10 px).
10. Kleur — eigen accentkleur en een kleur per map.
11. Lokale backup — eerst alles ophalen; één JSON + één CSV.
12. Tabbladen — Mappen, Lijsten, Gedaan, Instellingen.
13. Map verwijderen — mag met items; die gaan naar Map?.
14. Tik op afgevinkte herhalende — terugdraaien (anders een gewone open actie).

## 11. Bewust niet
- **Dataverbruik per wijziging** (nu niets, misschien later). Elke wijziging stuurt het hele mapbestand naar OneDrive; met 5000 archiefregels is dat 0,4 tot 1,5 MB (gemeten). Twee opties om op terug te komen: (A) op mobiel netwerk langer bundelen (ongeveer 20 s na de laatste wijziging, direct bij het verlaten van de app); (B) het archief in een eigen bestand per map (formaatwissel). Tot dan: Alleen op wifi, of minder regels bijhouden.

- Personen, eigenaren, "wie".
- Subtaken.
- Meldingen of herinneringen.
- Een item in meer dan één map of lijst.
- **Zoeken in Gedaan** met `!` en `-` en over alle mappen.
- **Uit de vergelijking met Thuis:** een ongeldige instelling blijft het bestand onleesbaar maken (een nieuwe keuze is een formaatwissel); versie per handeling; vangnetbestand per apparaat; leesrecht (Doen heeft een eigen app-map).
- Geen cursief, doorgehaald, code of citaat in notities (gewone tekens houden hun betekenis).

### Tijden (§tijden)
- Datumregel: te laat de tekst rood (licht als de !, donker #F04438; het icoon blijft warm rood), vandaag of de
  laatste dag van de periode (de zondag van een week) groen (`--vandaag`), het stukje "⟳ wk" paars zoals het filter
  Herhaal (`--filter-herhaal`, nu paars). In donker is de ! zo rood als de prullenbak.
- Gisteren, vandaag en morgen heten zo; past het, dan met de weekdag en datum erachter ("vandaag zo 6 dec"), ook in de
  koppen van Gedaan.
- Altijd 24 uur. Getoonde tijden met `nl-NL`. In het Gedaan-venster staat de tijd er zelf als uu:mm,
  met het tijdveld van de browser onzichtbaar erover: een tik opent de klok van het toestel (die volgt de instelling van
  het toestel; op een toestel met 12-uursklok dus met AM/PM).
- Datums altijd dd-mm-jjjj: in het Gedaan-venster de tekst zelf, met het datumveld van de browser onzichtbaar erover (een tik
  opent de kalender van het toestel), zoals in het bewerkscherm.
