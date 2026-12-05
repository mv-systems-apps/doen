# doen — bouwplan en bouwlog

Geschiedenis van de bouw: het oorspronkelijke bouwplan (stappen 0–13) en daarna per versie wat er veranderde en
waarom (12a–14w, …). De huidige stand staat in `ontwerp.md`; dit log zegt hoe het zo gekomen is. Nieuwe regels
komen onderaan, met dezelfde nummering. Verwijzingen als "§12ee" in de code of tests wijzen naar dit bestand.

---

## 12. Bouwplan (29 nov; elke stap apart voorleggen, pas uitvoeren na akkoord)

Per stap: de bijbehorende tests; vóór een push de volledige reeks plus de mutatietests; pushen alleen na "ja", nooit
force push; committen als `mv-systems <apps@mv-systems.invalid>`.

0. **Voorbereiding (Mark):** app-registratie "Doen" in de eigen Azure-tenant (persoonlijke Microsoft-accounts, platform
   SPA, redirect-URI de Pages-URL van `doen.html`, gedelegeerde rechten `Files.ReadWrite.AppFolder` en `offline_access`);
   de client-id doorgeven (die is niet geheim). Schrijftoegang tot `mv-systems-apps/doen` in de sessie.
1. **Proef — gedaan 29 nov** als eerste versie van `doen.html` (versie 1352909-003): aanmelden (ook vanaf het
   beginscherm), app-map, schrijven/lezen, 412 en vernieuwen werken op laptop en telefoon. Oorspronkelijk: (losse `proef.html`, op de telefoon, ook als PWA): aanmelden, `special/approot` maken/lezen, schrijven met
   If-Match en 412 bij een tussentijdse wijziging. Pas daarna verder.
2. **Klonen — gedaan 29 nov** (versie 1352909-001): thuis kopiëren naar doen en hernoemen (`doen.html`, `sw-doen.js`, cache-prefix `doen-`, manifest,
   tests, `update_cache_version.py`, README naar apps-basis); nog niets inhoudelijk anders; tests groen.
3. **Snoeien — gedaan 29 nov** (versie 1352909-005): winkels, afdelingen, artikelen, recepten, Boodschappen, aankopen,
   mandje, bezig, gezien, weergave weg, met hun tests; de algemene tests omgezet naar acties; zoekronde op restanten;
   `check_app.py` en mutaties. De deellink gaat mee in stap 4 (hoort bij de opslag).
4. **Opslag — gedaan 29 nov** (versie 1352909-007): app-map en eigen scope in plaats van de gedeelde map; deellink,
   map koppelen en `User.Read` weg; eerste start zonder deellink (Doen toont "Niet aangemeld" met de knop). De naam
   van de map leest de app na het aanmelden uit OneDrive (standaard `Apps/doen`); Instellingen toont hem.
5. **Datamodel — gedaan 29 nov** (versie 1352909-008, `FORMAAT` 1352909-51A, geen omzetting van eerdere proefbestanden):
   `SCHEMA` voor item (soort actie/notitie), archief, map en lijst; delen `map`, `mappen`, `lijsten` (reeks,
   volgorde telt), `items`, `archief`, voor elk bestand dezelfde regels; lege delen blijven weg (behalve `items`).
   Verwijzingen, tijdstippen en vaste keuzes worden ook bij het lezen gecontroleerd (`streng`). Instelling `historie`
   heet `gedaan`. De app werkt nog met één bestand; notities komen in beeld in stap 8.
6. **Meerdere bestanden — gedaan 29 nov** (versie 1352909-009): kopie per bestand (`kopie`, `kopie_<id>`), model per
   bestand, handeling-doel `b`, ronde over doen.json + gekozen map + bestanden met handelingen (eerst die), mislukt
   er één dan gaan de andere door, dagbackup per bestand (`doen_<id>_backup_…`, `backupDag` per bestand), nieuwe id
   uniek over alle bestanden. Een handeling voor een map die doen.json niet kent, vervalt met een melding (stap 10
   werkt dat uit). Bewust simpel: de wachttijd na een netwerkfout geldt voor de hele ronde, niet per bestand.
7. **Mappen — gedaan 29 nov** (versie 1352909-00A): tabblad Mappen (Huidig, Favorieten met Volgorde/grepen,
   Overige, Zonder map als overzicht), aanmaken (eerst het bestand, dan doen.json; ook offline), kiezen en
   wisselen (kopie meteen; zonder kopie "Laden…"; offline niet, met melding; mislukt = terug), bewerken in een paneel
   (naam, 8 kleuren, notitie, link; ster = favoriet, besloten 29 nov: A), kop in de kleur van de map, accent
   leisteen. Doen toont de gekozen map; een mapbestand gebruikt de bewaartijden van doen.json.
8. **Lijsten — gedaan 29 nov** (versie 1352909-00F): tabblad Lijsten; filters, "2 van 10" (open van alle acties in
   het filter, notities tellen niet) met Volgorde en een klapknop; blokken Vastgezet, Zonder map (grijs, doen.json),
   Zonder lijst, de lijsten in volgorde, Gedaan (nieuwste eerst, ook in filters, met leegmaken); open/dicht per
   apparaat; per 50. Binnen een filter geen tussenkoppen meer (te laat eerst). Notities met een blaadje (tik =
   lezen, naam = bewerken, zonder Wanneer/Herhalen). Plus-keuze: actie, notitie, "Lijst: …". Volgorde-stand met
   grepen en potlood (naam, verwijderen met Ongedaan maken; besloten 29 nov: A). Herhalend afvinken laat een
   gedane kopie achter; terugtikken van de laatste kopie zet de herhalende terug (naar voren gehaald uit stap 9).
   Een gedane naam mag opnieuw.
9. **Bewerkscherm — gedaan 29 nov** (versie 1352909-010; sinds 013 de volgorde Naam, Notitie, Wanneer, Herhalen, Link,
   Lijst, Map, besloten 29 nov): eerst velden Naam, Lijst, Notitie, Link, Wanneer, Herhalen
   (besloten 29 nov: B); Lijst-veld alleen bij een item in een map, paneel "Welke lijst?" met Zonder lijst
   bovenaan en een zoekvak dat een bestaande kiest of een nieuwe; die nieuwe ontstaat pas bij Opslaan (weggooien laat
   niets achter; heet er intussen al een zo, dan die; besloten 29 nov). Omzetknop naast de prullenbak
   (neutraal): wisselt meteen kop en velden, Opslaan legt het vast; naar notitie vervallen datum, herhalen, gedaan en
   de verwijzing naar een herhalende, met Ongedaan maken als er een datum was of hij gedaan was (besloten 29 nov: A,
   ook bij gedaan). Het Map-veld komt in stap 10, tussen Naam en Lijst (besloten 29 nov: A).
10. **Verplaatsen en verwijderen — gedaan 29 nov** (versie 1352909-012; deel 1 in 011): Map-veld in het
    bewerkscherm, ontvang/vertrek (vertrek wacht op ontvang, vervalt als ontvang niet lukt), naam bezet → "[Huis]",
    dubbele id rechtzetten (de nieuwste `ontv` wint), map verwijderen naar Zonder map (vraag, Ongedaan maken,
    bestand naar de prullenbak), elders verwijderd met wachtende wijzigingen: "Terugzetten met mijn wijzigingen".
    Erbij: panelen op de laptop 640 px in het midden, volgorde-knop aan met witte rondjes, okergeel.
10b. **Actieve lijst — gedaan 29 nov** (versie 1352909-013): een tik op de naam van een lijst maakt hem actief (streep
    en stip in de mapkleur, aria-pressed); nog een tik = uit; het pijltje klapt. De invoerbalk zegt "Actie of notitie
    in Tuin" en nieuw komt daarin (het blok klapt open). Per apparaat en per map onthouden (`actieveLijst`); een
    verwijderde lijst is niet meer actief. Zonder lijst kan niet actief zijn (dat is de standaard).
10c. **Mappen als winkels, Lijsten zonder regel — gedaan 29 nov** (versie 1352909-014): in Mappen kiest een tik
    op het bolletje (44 × 44) de map; een tik op de naam opent het mapscherm (terug, naam, ster, potlood) met
    het blok Lijsten (Volgorde-knop, grepen, potlood: naam en verwijderen), zoals de afdelingen van een winkel in Thuis.
    In Lijsten is de regel "2 van 10" met Volgorde en klapknop weg; alles klappen is een knop met 9 puntjes op de
    eerste kop. Reparatie: na het starten stond de invoerbalk van Lijsten er niet tot je van tabblad wisselde.
10d. **Volgende week vanaf — gedaan 29 nov** (versie 1352909-015): instelling per apparaat in het blok Lijsten
    (n.v.t., maandag … zondag; standaard n.v.t.). Vanaf die dag t/m zondag loopt Nu t/m de zondag van volgende week
    (ook een hele week als periode); Later begint daarna.
10e. **Context heet map — gedaan 29 nov** (versie 1352909-016): overal (scherm, code, bestand, ontwerp) heet een
    context nu een map; het tabblad heet Mappen, met een mapicoon in de kleur van de map (Geen/Zonder map: grijs en
    leeg). Formaat 51A → 51B: de delen `contexten` en `context` heten `mappen` en `map`; een oud bestand wordt bij het
    lezen omgezet en pas bij de eerste echte wijziging zo weggeschreven; een wachtende handeling met soort `context`
    heet bij het inlezen `map`. De OneDrive-map heet in de code `appMap` en in het scherm "OneDrive-map"; de map van de
    lokale backup "Backupmap" (`backupMap`).
10f. **Zonder map als gewone keuze — gedaan 29 nov** (versie 1352909-017): in Mappen kiest een tik op de regel Zonder
    map (gekozen: onder Huidig met een grijze streep; geen mapscherm, want zonder lijsten). Lijsten toont alleen de
    gekozen map; de items van Zonder map alleen als Zonder map gekozen is (de kop van de app zegt dan "Zonder map").
    De app opent altijd op Lijsten. Verder: alles klappen met het icoon van thuis (pijlen naar elkaar toe / uit
    elkaar), het vergrootglas in de invoerbalk van Mappen, het aftelbalkje leisteen (#9FB3C8, de laatste paarse
    kleuren weg) en punaise, ster en kruisje 4 px uit elkaar.
11. **Zoeken — gedaan 29 nov** (versie 1352909-018): in de map en `#` zoals in thuis; `/` zoekt in alle mappen.
    Per map een kop (huidige eerst, dan favorieten, de rest, Zonder map laatst), daaronder de treffers op naam en
    notitie, open vóór gedaan, met grijs de lijst en "gedaan". Mappen die hier nog niet staan, haalt de app
    meteen op (een ronde met alleen die bestanden); offline: "n mappen niet doorzocht". Per 50 een knop Meer.
    Een tik opent de map en licht de regel op; terug brengt het zoeken terug. + en Enter maken bij `#` of `/` niets aan.
    Verder: onder de filters 12 px (net als tussen de blokken) en Gedaan leegmaken als prullenbak in leisteen op een
    knop zoals de inklapknop.
11b. **Mapscherm als een winkel in thuis — gedaan 29 nov** (versie 1352909-018): Mappen heeft de balk "Map"; een
    nieuwe map (of een bestaande naam) blijft in Mappen en de regel licht op (kiezen met het mapicoon). Het mapscherm
    houdt de balk, nu "Lijst, actie of notitie": typen filtert de lijsten (geen passende lijst: het blok weg) en
    toont daaronder "Acties en notities" van die map; niets: "Niets gevonden". + of de keuze erboven maakt een lijst,
    actie of notitie in díe map (actie en notitie in de actieve lijst van die map); de tekst blijft staan zodat de
    nieuwe treffer oplicht. Een treffer opent Lijsten in die map; terug brengt het mapscherm met de zoektekst.
    In Lijsten maakt + geen lijst meer. Notitie en link van de map staan onder de kop van het mapscherm.
    De kop van de app: op Lijsten de map met pijl, op Mappen en Instellingen "Doen" (zonder pijl, tik doet niets).
    Linkteken achter de naam ook bij mappen en treffers; punaise en ster in de lijst 24 px (zoals thuis).
11c. **Review 30 nov — gerepareerd** (versie 1352909-019): map verwijderen kijkt vlak voor het weggooien naar het
    bestand zoals het nu is (open items van elders of een vervallen ontvang eerst ook naar Zonder map; onleesbaar:
    niet weg); een eigen nieuwe map in de wachtrij telt niet als elders verwijderd; Weggooien bij een elders
    verwijderde doelmap haalt ook het vertrek uit de bron weg; twee vensters tegelijk voegen hun wachtrij samen
    (bekende kenmerken komen niet terug); het bewerkscherm blijft open als een ander venster een andere map kiest;
    backup bekijken telt items; een notitie is nooit gedaan; maplink alleen veilig (https); statusbalk in de kleur
    van de kop. Open ontwerpvragen uit de review: zie de lijst van 30 nov.
12. **Backups — gedaan 30 nov:** Backups toont eerst de bestanden (Mappenlijst en Map?, dan elke map) met het aantal
    dagbackups; per bestand de datums, bekijken (mappen, lijsten, items, archief) en terugzetten met een eigen
    `doen_<id>_voor_terugzetten.json` en Ongedaan maken. Lokale backup: online eerst een ronde over alle mappen, dan één
    JSON (`soort: doen-lokaal`, per bestand de tekst zoals in OneDrive, `ontbreken`) en één CSV met de kolommen map en
    lijst ("Map?", "Lijst?"); offline wat er is met een oranje melding. Uit bestand terugzetten: Alles of één bestand
    (één bestand of een oude backup: meteen de vraag). Mappen die nu bestaan maar niet in de backup staan, blijven
    (besloten 30 nov); een verwijderde map komt terug (bestand en regel). Offline: oranje bevestiging, `vervang`
    vooraan voor dat bestand, meteen in beeld; de ronde bewaart eerst de stand ervoor, ook als het bestand onleesbaar
    is. Verder: een nieuwe, niet gekozen map krijgt meteen zijn bestand (fout sinds 018).
12b. **Review-besluiten 30 nov, gegevens — gedaan:** (2) verplaatsen neemt mee wat intussen elders in de bron
    veranderde (vertrek met `basis`; verschillen als `zet` naar het doel); (3) een wijziging aan een item dat elders
    verhuisde, gaat naar waar het nu staat (zo nodig na één ronde over alle mappen); nergens: melding met de waarde;
    (4) een map of lijst met een naam die al bestaat heet "Werk 2" (niet samenvoegen); (5) Terugzetten met mijn
    wijzigingen: de hele regel terug (laatst bekende kleur, favoriet, notitie, link) en de items uit Map? terug in de
    map; een elders verwijderde map telt niet mee bij dubbele id's; (6) Leeg beginnen leegt alleen Map?, een nieuwe
    doen.json kent de mappen van dit apparaat; terugzetten van doen.json houdt bestaande mappen; (7) map verwijderen
    haalt eerst vers op; offline met een kopie ouder dan een dag kan het niet.
12c. **30 nov, daarna (versie 135290A-002):** Instellingen › Openen met (per apparaat): Laatste (standaard), Map?
    of een vaste map; alleen bij het starten; een verwijderde vaste map valt terug op Laatste. "Geen lijsten",
    "Geen mappen", "Geen regels", Laatste "Nooit". 12 px tussen de kaarten ook in Mappen en het mapscherm. Het
    app-icoon (cirkel met vinkje) links in de kop. In de regel kort: "nu", "volgende wk", "wk 51", herhalen "wk",
    "mnd", "kw.", "½ jr", "jr" (elders voluit). Koppen zoals thuis 1352909-00C: het icoon na de terugknop 10 px naar
    links (pijl tot icoon 8 px), een lange naam twee regels met "…" (kop 60 px), een tik op icoon of naam toont hem
    helemaal (blijft bij opnieuw tekenen, weer kort bij een ander scherm); ook de naam in het leesvenster.
    Een tik op "Doen" linksboven (Mappen, Instellingen) gaat naar de startmap op Lijsten (Openen met).
12d. **30 nov, avond (versie 135290A-005):** vensters onderin (lijst, map, Archief, vragen): titel, labels, velden,
    knoppen en kruisje op één rand van 16 px. Tabel Lijsten in het mapscherm: lijsticoon voor de naam. Plus-keuze:
    alleen icoon en naam (geen "Lijst:"). Vastgezet blijft los van de lijsten: het item houdt zijn lijst (zichtbaar in
    het bewerkscherm) en staat alleen in het blok Vastgezet; de kop van dat blok is de punaise (geen woord; de
    schermlezer hoort "Vastgezet"), in de regel klein lijsticoon en lijstnaam achter de datum, op één regel, de
    lijstnaam afgekapt met "…"; geen punaise meer rechts in de regel (de ster blijft). Mapscherm: bovenaan een grijs,
    inklapbaar blok Lijst? met de open acties en notities zonder (bestaande) lijst, bij openen dicht, niet tijdens
    zoeken; een tik opent ze in Lijsten, terug komt hier. Na toevoegen in het mapscherm is het vak leeg: zonder
    lijst gaat Lijst? open en licht de regel op, in een lijst licht die lijst op.
    Afvinken geeft geen melding met Ongedaan maken meer (de keuze van de review van 30 nov teruggedraaid): na 1,5 s
    staat de actie in Gedaan en is daar terug te halen.
12e. **30 nov, avond (versie 135290A-006):** tabbalk 54 px (zoals Golf, iconen 28 px). Instellingen › Lijsten ›
    Laptopmodus (per apparaat): geen tabbalk, filters 46 px met het aantal naast het icoon. De kop is de wissel: op
    Lijsten naar Mappen, elders naar Lijsten in de laatst gekozen map (niet meer de startmap); het pijltje staat er
    altijd achter. Instellingen via het wolkje.
12f. **30 nov, avond (versie 135290A-007):** mapscherm zoals een winkel in thuis: een lijst is een knop (icoon, naam,
    aantal open, ›) naar zijn lijstscherm (kop: terug, lijsticoon, naam met de map eronder, potlood; de open acties en
    notities, te laat eerst, dan op naam, notities erna; typen filtert, + en Enter voegen in deze lijst toe). Regels
    in Lijst?, de zoektreffers en het lijstscherm: tweede regel met datum en herhaling (geen lijstnaam), rechts een
    schuine pijl ↗ (springt naar Lijsten; › is voor een subscherm); het rondje is alleen een teken. De kop onder de
    titelbalk staat vast (schoof 14 px mee). Bewerkscherm: geen label "Naam" (aria-label).
    Terugzetten uit Gedaan haalt ook de regel in Archief weg (zelfde naam en moment): hij was dus niet archief;
    opnieuw intypen laat Archief staan.
12g. **30 nov, avond (versie 135290A-008):** bewerkscherm: iconen in de velden (notitie met placeholder "Notitie", link,
    lijst zoals de map; grijs bij Lijst?). Instellingen › Compacte modus (per apparaat, standaard uit): geen labels bij
    Notitie (de knoppen blijven), Link, Lijst en Map.
12h. **30 nov, avond (versie 135290A-009):** de klapknop wisselt tussen alles dicht en de sterstand: elk blok half
    open (alleen de regels met een ster, de kop houdt het totaal en het pijltje van een dicht blok; zonder ster dicht),
    Gedaan dicht; vanuit elke andere stand naar de sterstand. Een tik op een halve kop zet dat blok helemaal open;
    iets nieuws of gevonden zet zijn blok helemaal open. Bewaard als "ster:<blok>" bij de dichte blokken.
12i. **30 nov, avond (versie 135290A-00A):** compact, bewerkscherm: geen woorden Notitie, Wanneer en Herhalen; onder
    het notitieveld één regel met links "Vandaag" (bij een week "Deze week" enz.) en rechts de drie notitieknoppen;
    de datum boven de wanneer-knoppen; op de plek van "Herhalen" de uitleg ("Eenmalig" bij Nee). "Vandaag" blijft een
    woord (een icoon dekt Deze week/maand niet).
12j. **30 nov, avond (versie 135290A-00B):** mapscherm: de plus-keuze in de volgorde Lijst, Actie, Notitie (Enter blijft
    een actie). Wanneer- en herhaalknoppen: laptop het onderschrift rechts van het icoon (44 px), compact alleen het
    icoon (44 px; de schermlezer hoort het label).
12k. **30 nov, avond (versie 135290A-00C):** "volgende wk" heet in de regel "wk →" ("nu" blijft). Het datumveld in het
    bewerkscherm toont dezelfde tekst als de lijsten ("vandaag 30 nov", "wk → (7–13 dec)", "Q4"). Compact: "Vandaag"
    met de onderkant gelijk aan de notitieknoppen.
12l. **30 nov, avond (versie 135290A-00D), review middag punt 1–3:** de opgeslagen wachtrij is de waarheid. Wat een
    venster kende en weglaat (verstuurd, ingetrokken), komt in "wegHids" (de laatste 2000) en gaat voor elk venster
    uit de wachtrij, ook uit een geheugen dat het nog had; wat een ander venster opsloeg komt erbij, en dan wordt er
    opnieuw gerekend en getekend. Elke ronde begint (binnen de lock) met de opgeslagen wachtrij. Na de ronde blijft
    wat de ronde zelf toevoegde (aanvulling bij verplaatsen). "Verstuurd" pas na geslaagd schrijven (B2).
12m. **1 dec (versie 1352951-001), review punt 4:** Terugzetten met mijn wijzigingen (map elders verwijderd) haalt een
    item waarvoor op dit apparaat nog een verplaatsing uit die map wacht, niet uit Map?; zo staat het altijd ergens
    (de latere handeling, map verwijderen, wint van de eerdere verplaatsing).
12n. **1 dec (versie 1352951-002), review punt 5:** een map terugzetten waarvan de naam intussen bezet is, gaat als één
    geheel terug met een nummer ("Huis 2", "Huis 3"; in de kern, dus ook als het pas bij het versturen blijkt), met
    een melding. Een item met een bezette naam vervalt nog steeds.
12o. **1 dec (versie 1352951-003), review punt 6:** een map met een regel die de app niet kan lezen: niet verwijderen
    (meteen een melding met Backups). Blijkt het pas bij het weggooien (elders net zo'n regel): één melding, de
    verwijdering vervalt, het bestand blijft in OneDrive, wat te lezen was staat in Map?; niet meer elke ronde
    downloaden.
12p. **1 dec (versie 1352951-004), review punt 7:** de klokcontrole gebruikt de nieuwste servertijd die dit apparaat kent
    (het bestand zelf, doen.json, of wat het deze sessie las of schreef); een map die lang niet gewijzigd is, geeft
    geen klokmelding en geen extra schrijfactie meer.
12q. **1 dec (versie 1352951-005), review punt 8:** de regel in Archief en de gedane kopie van een herhalende dragen
    bij welke keer ze horen (bij, voor) en komen vóór het doorschuiven; is de datum intussen al doorgeschoven (op een
    ander apparaat afgevinkt), dan vervallen ze stil ("al gedaan", een regel in het logboek).
12r. **1 dec (versie 1352951-006), review punt 9:** wachtOpRonde (map verwijderen, een oudere map openen, lokale
    backup) wacht op een ronde die ná het verzoek begon (sync.gestart / sync.gedaan).
12s. **1 dec (versie 1352951-007), review punt 10:** de wereldtijd van een handeling (tu, o.a. de aankomsttijd bij
    verplaatsen) wordt gecorrigeerd met het gemeten klokverschil van dit apparaat (> 30 s). Nog niet gemeten: de
    handeling krijgt tuRuw; de ronde schrijft dan eerst één keer hetzelfde bestand terug om te meten (één keer per
    apparaat) en corrigeert. Aangetoond: met een klok die 5 minuten voorliep, werd een terugverplaatsing ongedaan.
12t. **1 dec (versie 1352951-008), klapknop, filter en archief:** de klapknop wisselt weer tussen de standaard (alles
    open, Gedaan dicht) en alles dicht (ook Gedaan); het icoon toont wat een tik doet; de sterstand is weg (oude
    ster:-keuzes worden bij het lezen weggelaten). Afvinken zet niets meer in Archief. De knop bij Gedaan is een
    archiefknop: wat in het actieve filter zichtbaar is, gaat naar Archief met datum, herhaling (van de herhalende bij
    een kopie), notitie en lijst; met Ongedaan maken. Na de bewaartijd gaat gedaan ook naar Archief (instelling
    "Gedaan naar Archief na"); staat Archief op 0, dan weg zoals vroeger. Gedaan en Archief volgen het filter, ook in
    het aantal; een gedane kopie telt bij Herhalend; oude Archief-regels (zonder archief) alleen bij Alles. Het
    Archief-scherm toont het filtericoon rechts in de kop en de notitie als tweede regel. Opnieuw maakt een nieuwe actie
    met naam, notitie en lijst, zonder datum.
12u. **1 dec (versie 1352951-009):** in het mapscherm maken + en Enter een lijst (de bovenste keuze in het lijstje
    boven de balk); bestaat die al, dan licht hij op. In een lijst maken ze een actie. De +-knop heet daarnaar
    "Lijst toevoegen" of "Actie toevoegen".
12v. **1 dec (versie 1352951-00A), actieve lijst:** alleen het balkje links, in de mapkleur (geen stip, geen tint).
    Elke lijst een lijsticoon in de mapkleur; Lijst? gestippeld, naam grijs. Lijst? staat er altijd (in een filter of
    tijdens zoeken alleen als er iets in staat) en is de actieve als geen lijst het is; een tik op Lijst? of op de
    actieve lijst maakt Lijst? actief. Invoer: "Actie of notitie in Lijst?". Vastgezet, Gedaan, Archief: geen icoon.
12w. **1 dec (versie 1352951-00B), lijsten:** geen actieve lijst meer (een oude keuze wordt weggelaten): nieuw komt
    altijd in Lijst?; een tik op een lijstkop klapt in en uit. Lijsten kunnen favoriet zijn (fav, volgnummer, zoals een
    map; de ster in de kop van het lijstscherm). Volgorde overal: Lijst?, favorieten op nummer, de andere op naam (de
    volgorde in het bestand telt niet meer). Mapscherm: Favorieten (met Volgorde) en Overige, inklapbaar, per apparaat
    onthouden; zonder favorieten één blok Lijsten. Welke lijst?: Lijst? (gestippeld), Favorieten open, Overige dicht
    (open als de huidige erin staat), zoeken zet alles open; lijsticoon in de mapkleur. Naar links vegen = Welke
    lijst? (meteen, zonder melding; een nieuwe naam maakt meteen de lijst); lang indrukken = leesvenster; zonder map
    blijft links vegen het leesvenster.
12x. **1 dec (versie 1352951-00C), bewerkscherm:** linksboven de wisselknop (toont waar hij heen gaat: blaadje bij een
    actie, rondje met vinkje bij een notitie), direct ernaast de drie notitieknoppen, even groot als het kruisje; rechts
    punaise, ster, kruisje. Het woord Actie/Notitie alleen voor de schermlezer; geen label Notitie. Onderin alleen
    prullenbak en Opslaan. De datum als invoerveld: kalendericoon links, datum links (gewoon, niet vet of onderstreept),
    pijlen samen rechts. De compacte modus is weg (een oude keuze wordt weggelaten); laptopmodus blijft.
12y. **1 dec (versie 1352951-00D), teksten:** kwartaal kort als K (K4, K1 2027) in plaats van Q. Herhaaltoelichting
    kort: maanden afgekort ("Elk jaar op 1 dec", "Elk half jaar: jun en dec"), "K2 en K4", "Elk jaar in K4", "Elke maand
    op de 31e of de laatste dag", en bij een dag elk kwartaal "Elk kw.: …" (past op 360 px).
12z. **1 dec (versie 1352951-00E), knoppen onderin:** in de onderbalk, de melding en de panelen hooguit zo hoog als de
    zoekbalk (48 px); de onderbalk 8 px boven en onder; op de laptop de onderbalk 640 px breed in het midden.
12aa. **1 dec (versie 1352951-00F), Wanneer en Herhalen:** geen woord Wanneer; links Vandaag (terug naar nu), rechts de
    schakelaar "Herhalen" (tekst, uit grijs, aan blauwgrijs en vet). Aan kiest meteen de herhaling bij de periode (dag:
    elke week; anders dezelfde periode); de toelichting staat boven de herhaalknoppen; vijf knoppen (geen Nee), wat
    niet kan grijs; een andere periode met een herhaling die niet past: die van de nieuwe periode. Herhaalknoppen
    blauwgrijs (#5B6C8F / #E6EAF2). Geen zichtbare labels bij Link, Lijst, Map. Ruimte: 12 px tussen velden, 6 px
    binnen een groep. Compacte modus terug, alleen voor de onderschriften bij Wanneer en Herhalen (aan: alleen iconen).
12ab. **1 dec (versie 1352951-010), datumveld en herhalen:** het datumveld direct onder de notitie: kalendericoon (een
    tik: naar vandaag / deze week / …), de datum, pijlen ‹ › (40 px). De eerste knop van de wanneer-rij: zonder datum
    n.v.t., met een datum de herhaalknop "Herh." (aan/uit, blauwgrijs); een tik op de gekozen periode geeft geen datum.
    Weken in het datumveld zonder haakjes ("wk51 14–20 dec", "nu 30 nov–6 dec", "wk→ 7–13 dec"); te smal: "w" en "27",
    dan zonder jaar, dan (over twee maanden) alleen de dagen, dan het woord. Kort overal: "wk51", "wk→", het jaar als
    '27 (een jaar als periode blijft 2027; lang voluit).
12ac. **1 dec (versie 1352951-011):** in het datumveld links het icoon van de gekozen periode (grijs), een tik gaat
    naar nu. Appicoon: voor "any" gedane hoeken (icon.svg met rx, icon-192/512.png met doorzichtige hoeken), voor
    "maskable" eigen PNG's tot de rand (icon-maskable-192/512.png), zoals conventies.md beschrijft.
12ad. **1 dec (versie 1352951-012):** tussen het datumveld en de wanneer-knoppen de gewone ruimte (12 px).
12ae. **1 dec (versie 1352951-013):** op de laptop is het witte vlak onderin zo breed als de lijsten (612 px) en staat het
    er precies boven (ook met de ruimte voor de scrollbalk). De prullenbak heeft de gewone knopachtergrond, alleen het
    icoon is rood.
12af. **1 dec (versie 1352951-014):** geen wit vlak achter de zoekbalken (Lijsten, Mappen, Archief); het bewerkscherm houdt
    het witte vlak onderin. Mapscherm: 12 px tussen de kop en het eerste blok. Appicoon: hoeken 12% (rx 61 van 512).
12ag. **1 dec (versie 1352951-015):** ook onderin het bewerkscherm geen wit vlak; op de laptop 14 px tussen de knoppen
    of de zoekbalk onderin en de rand van het venster.
12ah. **1 dec (versie 1352951-016):** de knoppenbalk bovenin het bewerkscherm in de achtergrondkleur van de app, zonder
    lijn (niet doorzichtig: hij blijft staan en de velden schuiven eronder door).
12ai. **1 dec (versie 1352951-017):** alle koppen (map, lijst, Archief, bewerken) in de kleur van de app, zonder lijn; de
    notitie onder de kop van een map zonder wit vlak.
12aj. **1 dec (versie 1352951-018):** Mappen: het mapicoon zonder grijs vlak (bij indrukken even lichtgrijs). Lijstscherm:
    4 px onder de kop met twee regels.
12ak. **1 dec (versie 1352951-019):** volgende week: "wk" met een eigen korte, dikke pijl (icoon, 0,7 × de letter, kleur
    van de tekst) in plaats van het teken →; in lijsten, datumveld en leesvenster. Instellingen: Volgende week vanaf
    boven Laptopmodus.
12al. **1 dec (versie 1352951-01A):** Volgorde (mappen en favoriete lijsten): de sleepgreep rechts in de regel.
12am. **1 dec (versie 1352951-01B):** map- en lijstscherm: een tik op een regel opent meteen het bewerkscherm eroverheen
    (ook voor een andere map dan de gekozen; die blijft); na Opslaan of Sluiten terug op dezelfde plek. Geen schuine pijl
    meer. Het rondje rondt af zoals op Lijsten (1,5 s grijs, terugtikken = niets). Lijst? alleen als er iets in staat.
    Bewerkscherm: 12 px onder de kopknoppen.
12an. **1 dec (versie 1352951-01C):** filters: Alles (niet gekozen) blauw getint #D6E2F0; Ooit #E2E8EF (de vroegere tint van Alles).
12ao. **1 dec (versie 1352951-01D):** grote knoppen (Aanmelden, Afmelden, synchroniseren, backup) 48 px, zo hoog als de zoekvelden.
12ap. **1 dec (versie 1352951-01E):** mapscherm: Lijst? 8 px tussen icoon en tekst, zoals op Lijsten (was 16).
12aq. **1 dec (versie 1352951-01F):** zoeken in alle mappen (/): een tik opent meteen het bewerkscherm, het rondje rondt
    af, zonder naar die map te gaan (overal hetzelfde). Filters: Alles weer #E2E8EF (de blauwe tint teruggedraaid); Ooit
    blijft #E2E8EF.
12ar. **1 dec (versie 1352951-020), zoekmenu deel 1:** in Lijsten geeft een tik op het vergrootglas een menu (zelfde stijl
    als de taglijst): / Zoeken in alle mappen, # Tag, ★ Met ster. / en # zetten het teken in het vak. ★: alleen acties en
    notities met een ster (tellers volgen, lege lijsten weg, samen met de periodefilters en zoeken); de ster staat dan op
    lichtgeel op de plek van het vergrootglas; een tik zet hem uit. Per apparaat bewaard. Deel 2: @ (map en lijst);
    deel 3: het menu in het map- en lijstscherm (# en ★) en in Mappen (#).
12as. **1 dec (versie 1352951-021):** een maand in de regel voluit ("december", "januari '27"); past het niet, dan kort.
    Datumveld: "januari '27" → "jan '27" → "jan 27" → "jan".
12at. **1 dec (versie 1352951-022):** Gedaan heet Archief, app-breed: schermen (kop, regel onder Lijsten, "Archief
    bijhouden", "Gedaan naar Archief na", archiefknop, backup-overzicht, CSV), code (archiefBewaren, archiefScherm, model.archief
    enz.; het afgevinkte rondje heet RONDJE.vol) en bestand: formaat 1352909-51C, het deel en de instelling heten archief.
    Omzetting 51B → 51C bij het lezen (bestand, kopie, backup) en in de wachtrij (metKenmerk, zoals context → map). Een
    oudere versie leest 51C niet (nieuwer formaat) en schrijft dan niets. Het veld archief="1" in een archiefregel heet volledig
    (ook omgezet). Ook in de eerdere punten van dit document is Gedaan nu Archief.
12au. **1 dec (versie 1352951-023):** het veld archief="1" in een archiefregel heet volledig (omzetting in 51B → 51C en in
    de wachtrij). Link: een tik op het linkteken achter een naam (lijsten, zoeken, mappen) opent de link (tikvlak groter
    dan het teken; niet direct na vegen of lang indrukken); in het bewerkscherm is het linkicoon in het veld een knop
    "Link openen", in het accent als er een geldige link of zoekwoorden staan, anders uit.
12av. **1 dec (versie 1352951-024):** Vastgezet: de lijstnaam op de telefoon op een eigen regel onder de datum, in de
    laptopmodus achter de datum.
12aw. **1 dec (versie 1352951-025):** Lijsten: naast de klapknop een sorteerknop (toont A–Z of datum; een tik wisselt;
    per apparaat bewaard, standaard A–Z). Geldt in elk filter; te laat (op datum) en ster blijven bovenaan; zonder datum
    achteraan bij datum. De vaste sortering (Alles op naam, de filters op datum) vervalt.
12ax. **1 dec (versie 1352951-026):** Afgerond heet Gedaan, app-breed: schermen (blok Gedaan, "gedaan 3 nov", "Gedaan naar
    Archief na", archiefknop "Gedaan naar Archief", "gedane acties", export, schermlezer "… gedaan"), code (isGedaan,
    gedaanBewaren, gedaanNaarArchief, actieAfvinken, blok en id gedaan, klasse .gedaan; sync.rondeKlaar) en bestand:
    formaat 1352909-51D, de instelling afgerond (bewaartijd) heet gedaan, met omzetting. Wachtrij: een nieuwe handeling
    krijgt fv (het formaat); een handeling zonder fv komt van een oudere versie en wordt één keer omgezet (context → map,
    gedaan → archief, instelling gedaan → archief en afgerond → gedaan, in één stap), zodat de oude betekenis van
    "gedaan" (51B: het archief) nooit als de nieuwe gelezen wordt. Open/dicht (per apparaat): afgerond → gedaan.
    Ook in de eerdere punten van dit document heet Afgerond nu Gedaan.
12ay. **1 dec (versie 1352951-027), zoekmenu deel 2:** @ (in het menu, of zelf getypt): boven de balk de mappen met Map?;
    na "@Huis " de lijsten met Lijst?; typen filtert, een tik vult aan (een lijst: toetsenbord dicht). Treffers: de open
    acties en notities van die map per lijst ("Huis · Tuin"); "@Huis tu" = de lijsten die zo beginnen, "@Huis ?" = Lijst?;
    de langste mapnaam die past wint ("@Werk BV"). Regels zoals overal (tik = bewerken, rondje = afvinken); de gekozen map
    blijft; een map die nog niet hier staat, wordt opgehaald. Geen periodefilters; + en Enter doen niets.
12az. **1 dec (versie 1352951-028), zoekmenu deel 3:** hetzelfde menu op de balk van Mappen (#: mappen met die tag in hun
    notitie; Enter doet dan niets) en van het map- en lijstscherm (# en ★). # zoekt in het mapscherm in de items van de
    map, in het lijstscherm in die lijst (de tags boven de balk komen uit dezelfde plek). ★ is één keuze per apparaat
    voor Lijsten en het map- en lijstscherm: alleen wat een ster heeft, lijsten zonder zo'n item vallen weg, de tellers
    volgen; de ster staat dan op de plek van het vergrootglas (in Mappen niet: daar zijn geen sterren).
12ba. **1 dec (versie 1352951-029):** mapkleuren even diep en gedempt als leisteen (#334E68, blijft): kobalt #32548F,
    paars #5D4389, framboos #8A3859, steenrood #8F4232, okergeel #815B22, groen #37674B, groenblauw #286367; wit erop
    overal contrast minstens 6. Namen en bestand ongewijzigd.
    Notitie onder de kop (map- en lijstscherm): 12 px tot de knoppen en 12 px tot het eerste blok (was 16 en 24).
12bb. **1 dec (versie 1352951-02A):** mapkleuren levendig (leisteen blijft #334E68): kobalt #2D69EB, paars #8850E9,
    framboos #D81B79, steenrood #D92E1B, okergeel #AF5B07, groen #178344, groenblauw #0C7D8F; zo licht en verzadigd als
    kan met wit erop (contrast ongeveer 4,8, norm 4,5). Filter Ooit weer #ECEEF1.
12bc. **1 dec (versie 1352951-02B):** naar links vegen = het leesvenster (notitie-icoon onder de rij); lang indrukken =
    Welke lijst? (zonder map: het leesvenster). Laptop: de rechtermuisknop geeft een klein menu bij de muis met Lezen en
    (in een map) Welke lijst?; pijltjes, Escape, buiten tikken of scrollen sluit het.
12bd. **1 dec (versie 1352951-02C):** bewerkscherm van een map: het linkveld zoals bij een actie (geen label erboven, het
    linkicoon in het veld opent de link; uit als er niets geldigs staat).
12be. **1 dec (versie 1352951-02D/02E):** de pijl van volgende week: aan beide kanten ongeveer 3 px. Sorteren op datum:
    het kalendertje los van de pijl. Archief: het filtericoon rechts in de kop is een knop (een tik: het filter hier uit, het
    icoon grijs; nog een tik: weer aan; bij openen aan). Filter Alles (niet gekozen) iets donkerder: #D3DCE6.
12bf. **1 dec (versie 1352951-02F):** panelen (leesvenster, keuzes) op de laptop zo breed als de inhoud (612 px). Het
    leesvenster toont de datum voluit ("volgende week (7–13 december)", "vr 18 december", "januari 2027").
12bg. **1 dec (versie 1352951-030):** panelen op de laptop precies boven de inhoud (dezelfde scrollbalkruimte rechts).
12bh. **1 dec (versie 1352951-031):** datumveld bij een kwartaal: het kalendericoon toont het kwadrant van het gekozen
    kwartaal (K1 rechtsboven, dan met de klok mee).
12bi. **1 dec (versie 1352951-032):** Archief: de vijf filters klein rechts in de kop (de gekozen gevuld in zijn kleur, een
    radiogroep); het archief opent met het filter van Lijsten, een andere keuze hier verandert Lijsten niet. De filterknop
    van 02E vervalt.
12bj. **1 dec (versie 1352951-033):** vegen naast de regels op Lijsten gaat eerst langs de filters (naar links: Alles, Nu,
    Later, Ooit, Herhaal), pas voorbij het laatste of eerste naar het andere tabblad. Op de tabbalk en tijdens zoeken: meteen
    het tabblad.
12bk. **1 dec (versie 1352951-034):** venster Map bewerken zoals het bewerkscherm van een actie: geen labels boven Naam en
    Notitie (wel voor de schermlezer), het notitie-icoon in het veld, de notitieknoppen in de kop (44 px, als het kruisje);
    Kleur houdt zijn label. Lijst bewerken: geen label boven Naam.
12bl. **1 dec (versie 1352951-035):** vensters met velden (map, lijst): 12 px van de kop tot het eerste veld, tussen de
    velden en tot de knoppen (was 24). Kleuren: alle acht op één rij, het eerste en laatste rondje gelijk met de randen van
    de velden; tikvlak 44 px, rondje 36 px; de ring van de gekozen kleur binnen het tikvlak.
12bm. **1 dec (versie 1352951-036):** Instellingen: het label "Archief" heet "Archief bijhouden" (zoals het venster).
12bn. **1 dec (versie 1352951-037):** Archief: de groepkop zoals de datum in Lijsten ("Gisteren 30 nov", "Za 28 nov"), met een
    hoofdletter; geen weekdag bij gisteren/vandaag en geen "·". Backups houden hun eigen notatie.
12bo. **1 dec (versie 1352951-038):** Welke lijst?: het zoekveld zoals de andere zoekbalken (links het vergrootglas, tijdens
    typen de pijl terug; 48 px; placeholder "Lijst").
12bp. **1 dec (versie 1352951-039):** Vastgezet: in de kop naast de punaise ook het woord "Vastgezet", zoals de andere blokken een icoon en een naam hebben.
12bq. **1 dec (versie 1352951-03A):** De +: typen is alleen zoeken, er staat niets boven de balk. De + toont de keuze "+ [icoon] naam" (één regel per soort die nog niet bestaat); nog eens + of verder typen sluit hem. Leeg vak: de cursor erin. Eén soort mogelijk (Mappen): meteen toevoegen. Enter voegt meteen de standaard toe (Lijsten en lijst: actie, mapscherm: lijst).
12br. **1 dec (versie 1352951-03B):** Kop van Vastgezet: de punaise 22 px, zo groot als het lijsticoon, zodat "Vastgezet" op dezelfde lijn staat als de lijstnamen.
12bs. **1 dec (versie 1352951-03C):** Zoeken in Lijsten: de filters klein (36 px, icoon met aantal) over de hele breedte; geen lijstkoppen en geen blok Vastgezet, alles in één blok (vastgezet eerst, dan volgens de sorteerknop), in elke regel de lijst; Gedaan blijft eronder. De lijst staat overal achter de datum op één regel (ook op de telefoon), de lijstnaam afgekapt. De punaise ook rechts in de regel, de ster rechts ervan. De sorteerknop rechts in de titelbalk (alleen op Lijsten, niet met de editor of Archief erover); de wolk ernaast rechts.
12bt. **1 dec (versie 1352951-03D):** Instelling Compacte filters (per apparaat): de filters in Lijsten altijd klein (icoon met aantal, het gekozen filter in zijn kleur), zoals tijdens zoeken. Compacte modus heet nu Knoppen zonder bijschrift (gedrag en opgeslagen keuze ongewijzigd).
12bu. **1 dec (versie 1352951-03E):** Standaard tonen: de namen 15 px (zoals de knoppen met icoon en onderschrift in het bewerkscherm), zodat Herhaal ook op 360 px in zijn knop past.
12bv. **1 dec (versie 1352951-03F):** Kleine filters: vijf gelijke vakken over de hele breedte (6 px ertussen); het icoon links, het aantal midden tussen icoon en rechterkant; het gekozen filter kleurt het hele vak.
12bw. **1 dec (versie 1352951-040):** Met Compacte filters ook de koppen in Lijsten lager: 41 in plaats van 49 px (knoppen 32 px).
12bx. **1 dec (versie 1352951-041):** Archief: het archiefsymbool voor de titel, op de plek van het mapicoon in het mapscherm en op één hoogte met pijl en filters; filters 34 px zonder tussenruimte; past de titel niet (smal scherm, grote letters), dan alleen het symbool (titel voor de schermlezer). Onder de knoppen 12 px tot de lijst, zoals in Lijsten.
12by. **1 dec (versie 1352951-042):** Compacte filters maakt alle inklapbare koppen lager (41 px, knoppen 32 px): Lijsten, Mappen (ook met de volgordeknop), het map- en lijstscherm en Archief; Instellingen niet. Mappen: het mapicoon op de plek van het lijsticoon in het mapscherm, 12 px tot de naam (tikvlak 44 px).
12bz. **1 dec (versie 1352951-043):** Punaise en ster rechts in de regel 20 px, onder elkaar (punaise boven, 2 px ertussen); één alleen staat verticaal in het midden. Altijd 20 px breed, zodat de tekst meer ruimte heeft.
12ca. **1 dec (versie 1352951-044):** De naam van een actie of notitie in de lijsten op één regel met "…" (Lijsten, map- en lijstscherm, zoeken; niet Archief); in het leesvenster altijd helemaal (geen inkorten meer).
12cb. **1 dec (versie 1352951-045):** Vensters onderin: de kop 56 px (6 px boven en onder), zo hoog als de rijen; 12 px tot het eerste veld blijft. Met Compacte filters ook de tabbalk lager: 44 in plaats van 54 px, iconen 24 px.
12cc. **1 dec (versie 1352951-046):** Archief: de dagkoppen inklapbaar (pijltje zoals in Lijsten; bij openen alles open, tijdens zoeken alles open; compact mee met Compacte filters). Eén Gedaan-item naar Archief: een archiefknop in het leesvenster (op de plek van punaise en ster), met Ongedaan maken.
12cd. **1 dec (versie 1352951-047):** Lijstscherm: de sorteerknop in de titelbalk (dezelfde keuze als Lijsten); Acties en Notities als twee inklapbare blokken (per apparaat, voor alle lijsten; tijdens zoeken open; compact mee). Acties: te laat eerst, dan volgens de knop; notities op naam; een leeg blok staat er niet.
12ce. **1 dec (versie 1352951-048):** Vensters onderin: de knoppen bovenaan in de kop, de eerste regel van de titel midden ernaast (ook bij een lange naam in het leesvenster). Vraagvensters: 12 px tussen kop en knoppen, 16 px eronder. Bewerkscherm: het wisselicoon (actie/notitie) 22 px, zoals de notitieknoppen.
12cf. **1 dec (versie 1352951-049):** Leesvenster: bovenaan een knoppenrij met links de lijst en map (grijs, "Tuin · Huis") en rechts punaise, ster (of de archiefknop) en kruisje; daaronder de naam helemaal over de volle breedte (20 px), dan notitie, datum en de rest.
12cg. **1 dec (versie 1352951-04A):** Venster Map: geen zichtbaar label Kleur meer (alleen voor de schermlezer); 12 px tussen notitie, kleuren en link.
12ch. **1 dec (versie 1352951-04B):** Instellingen: Lokale backup zonder schakelaar (altijd open; Herinneren standaard Nooit; wie de oude schakelaar uit had, krijgt Nooit). Met Compacte filters ook hier de koppen 41 px. Alle rijen 56 px (ook met een keuzeveld); Synchroniseren 12 px rondom.
12ci. **1 dec (versie 1352951-04C):** Venster van een Archief-regel zoals de andere vensters: geen zichtbare labels (alleen voor de schermlezer), 12 px tussen kop, velden en knoppen, 16 px eronder; Opnieuw grijs zoals de prullenbak (48 px).
12cj. **1 dec (versie 1352951-04D):** Titelbalk: geen pijltje meer naast de naam; de kop blijft een knop (Lijsten: naar Mappen; elders: naar Lijsten).
12ck. **1 dec (versie 1352951-04E):** Bewerkscherm, de wanneer-rij: geen knop n.v.t. meer (een datum weg: nog eens op de gekozen periode tikken). Herh. helemaal rechts, zoals Herhaal bij de filters; zonder datum grijs en niet te kiezen.
12cl. **2 dec (versie 1352951-04F, review):** Titelbalk: een lange status ("geen OneDrive-map") kapt af, zodat de mapnaam ruimte houdt. Map- en lijstscherm en zoeken in alle mappen: punaise en ster rechts in de regel zoals op Lijsten; het linkje naast de naam (niet erin, anders viel het weg bij "…"); de tweede regel bij zoeken in alle mappen op één regel.
12cm. **2 dec (versie 1352951-050, review):** Met Compacte filters ook de regel Archief onderaan Lijsten 40 px, zo laag als de koppen.
12cn. **2 dec (versie 1352951-051, review):** Dode code weg (alleLijsten, .wkop). Een link in een notitieregel gaat bij openen opnieuw door veiligeLink (alleen https).
12co. **2 dec (versie 1352951-052, review):** Een nieuwe notitie in het lijstscherm licht op (alleen acties deden dat). Oude opmaak van de notitieknoppen naast het label (dood sinds ze in de kop staan) weg.
12cp. **2 dec (versie 1352951-053):** In de lijsten een week zonder haakjes ("nu 30 nov – 6 dec", "wk49 30 nov – 6 dec"), zoals het datumveld; lezen en meldingen nog met. Titelbalk: alleen als de mapnaam niet past, kort de status in (tot 45%); een tijd blijft heel. Fout: na opslaan in een andere map dan de gekozen toonde het bewerkscherm de oude waarde (geheugen keek alleen naar het record, niet naar de inhoud).
12cq. **2 dec (versie 1352951-054):** Leesvenster: 12 px van de knoppen tot de naam, 6 px van de naam tot de regel eronder (naam en datum één blok, zoals in de lijst).
12cr. **2 dec (versie 1352951-055):** Zoeken met /: per map onderaan in het blok "In Archief n" (op naam, zoals Archief zoekt; geen extra netwerk, het archief zit in het bestand van de map). Een tik opent Archief van die map, op Alles, met de zoektekst ingevuld. Alleen in Archief gevonden: de map met alleen die regel, geen "Niets gevonden".
12cs. **2 dec (versie 1352952-001):** Archief-filters op wanneer gearchiveerd: Alles, afgelopen week, maand en 3 maanden (dezelfde dag terug; 31 mrt een maand terug = eind feb), in leisteen; Herhaal apart aan/uit (groen), combineert met elk tijdfilter. Los van het filter van Lijsten; opent op Alles, Herhaal uit. Geen nieuw veld (herhaal werd al bewaard). De regel Archief onderaan Lijsten telt altijd alles.
12ct. **2 dec (versie 1352952-002):** Titelbalk: de status (wolkje) blijft heel; de mapnaam kapt af, en blijven er minder dan ~3 letters over, dan alleen het icoon (de kleur zegt welke map; de naam blijft voor de schermlezer).
12cu. **2 dec (versie 1352952-003):** Fout: typen in een lange notitie kon de regel achter het toetsenbord laten verdwijnen (het meegroeien zette de hoogte even op auto; onderaan gescrold schoof de pagina dan omlaag). Nu blijft de scrollstand staan en de regel met de cursor 16 px boven de onderrand (ook boven een toetsenbord dat over de pagina valt). Geldt voor naam en notitie in het bewerkscherm en de notitie van een map.
12cv. **2 dec (versie 1352952-004):** Archief: Herhaal direct na de tijdfilters, op dezelfde afstand (geen extra 6 px); het groen onderscheidt.
12cw. **2 dec (versie 1352952-005):** Archief bijhouden: geen schakelaar meer; Uit is de eerste keuze in de lijst, dan 50, 100, 250, 500. Uit of minder dan er zijn: eerst de vraag. De schakelaar in keuzeLijst en de grijze opties (alleen hiervoor) weg.
12cx. **2 dec (versie 1352952-006):** Oude formaten opruimen, stap 1: een bestand in een ouder formaat wordt bij het lezen meteen in het huidige geschreven (niet meer pas bij de eerste wijziging). Eén keer per apparaat loopt de ronde na doen.json alle mappen langs (ook niet gekozen); een map zonder bestand wordt daarbij niet aangemaakt. Onthouden per formaat (formaatNagekeken). Kost één keer één ophaalronde per map, en daarna staat van elke map een kopie op het apparaat. Stap 2: gedaan in 017 (2 dec).
12cy. **2 dec (versie 1352952-007):** Archief-filters 4 px uit elkaar (ook Herhaal), zodat twee gevulde knoppen elkaar niet raken. Een reeks (week) ook in het leesvenster met korte maanden: "deze week (30 nov – 6 dec)"; een losse maand of dag blijft daar voluit.
12cz. **2 dec (versie 1352952-008):** Sorteren A–Z: echt op naam, ook wat te laat is (de rode datum laat het zien); op datum staat te laat vanzelf eerst. De ster blijft in beide bovenaan, vastgezet daarboven. Lijsten en het lijstscherm.
12da. **2 dec (versie 1352952-009, formaat 51E):** Prioriteit in plaats van de ster bij acties en notities: belangrijk (rood uitroepteken) of onbelangrijk (blauwe pijl omlaag), zonder rondje. Belangrijk bovenaan, onbelangrijk onderaan in zijn blok (ook in het lijstscherm); vastgezet blijft daarboven. Leesvenster: punaise, ! en ↓ (sluiten elkaar uit; nog eens = uit). Bewerkscherm: één knop die rondgaat (gewoon → ! → ↓), anders past de kop niet op 360 px. Zoekmenu: Belangrijk, Onbelangrijk, @, /, #; het filter op de plek van het vergrootglas op een lichte tint. Omzetting 51D → 51E: ster 1 wordt prio hoog; ook wachtende handelingen van vóór de update. De ster blijft bij mappen en lijsten (favoriet).
12db. **2 dec (versie 1352952-00A):** Het blaadje (notitie) in een regel optisch 1 px naar rechts en 1,5 px omlaag: gemeten stond hij in het midden, maar het omgevouwen hoekje en de lengte lieten hem links en hoog ogen naast het rondje.
12dc. **2 dec (versie 1352952-00B):** Enter in een zoekbalk opent het bovenste resultaat in het bewerkscherm (een open item eerst; ook bij /, # en @); niets gevonden of een leeg vak: niets. In Mappen opent Enter de bovenste map. Toevoegen gaat altijd via + en dan de keuze (twee tikken).
12dd. **2 dec (versie 1352952-00C):** Bewerkscherm: geen punaise en prioriteit meer in de kop; links van het kruisje een leesknop (oog; met wijzigingen eerst de vraag, dan het leesvenster). Lezen is overal een oog (vegen, rechtermuismenu, bovenin het leesvenster als icoon). Het notitie-icoon zonder vouwlijn (in de regel, de wisselknop, + en het notitieveld). Leesvenster: lijst en map direct boven de datumregel. Het uitroepteken een gevulde wig met punt. Fout: in het leesvenster van een item uit een andere map ontbraken punaise en prioriteit.
12de. **2 dec (versie 1352952-00D):** Lijst? en Map? heten voluit Zonder lijst en Zonder map: grijs en schuin in koppen, velden en keuzes, schuin in de titelbalk; in meldingen en de CSV gewoon voluit. Bij @ vult een tik "@Huis Zonder lijst" in ("@Huis ?" werkt nog).
12df. **2 dec (versie 1352952-00E):** Kleine filters: het aantal rechts uitgelijnd, even ver van de rechterrand als het icoon van de linkerrand (8 px).
12dg. **2 dec (versie 1352952-00F):** Kleine filters (compact en tijdens zoeken) uitgelijnd zoals in de laptopmodus: icoon en aantal samen in het midden, 8 px ertussen (vervangt 00E).
12dh. **2 dec (versie 1352952-010):** Kleine filters houden hun tint (de kleuren hebben betekenis), het gekozen filter in zijn kleur; zo zijn ze gelijk aan de laptopmodus, alleen lager.
12di. **2 dec (versie 1352952-011):** Toch weer Lijst? en Map? (kort), maar schuin en grijs zoals in 00D (titelbalk schuin). @ vult weer "@Huis ?" in.
12dj. **2 dec (versie 1352952-012):** Overig: een map of lijst met ↓ (prio laag; ↓ naast de ster in de kop van map en lijst; ster en ↓ sluiten elkaar uit) staat onderaan in een blok Overig, standaard dicht. Mappen: Favorieten, Mappen, Overig. Mapscherm: Favorieten, Lijsten, Overig. Op Lijsten staat een lijst in Overig als laatste en standaard dicht. In "Welke map?" en "Welke lijst?" onderaan, dicht (open als de huidige erin staat). Optioneel veld: geen nieuw formaat.
12dk. **2 dec (versie 1352952-013):** De ↓ staat altijd naast de ster, ook in het bewerkvenster van een map.
12dl. **2 dec (versie 1352952-014):** Eén versie van de filterknoppen (was gewoon 58 px, laptop 46 px, compact en zoeken 36 px): 40 px hoog, icoon (20 px) en aantal (17 px) naast elkaar in het midden, 8 px ertussen, in hun tint; ook tijdens zoeken, dus niets verspringt meer. De instelling Compacte filters is weg: de koppen zijn altijd 41 px, de regel Archief 40 px, de tabbalk 44 px. Dode CSS voor #filters weg.
12dm. **2 dec (versie 1352952-015):** Ster en ↓ niet meer in de kop van het map- en lijstscherm, maar in het bewerkvenster (potlood) naast het kruisje, zoals bij acties en notities (leesvenster). Ook het venster van een lijst heeft ze nu.
12dn. **2 dec (versie 1352952-016):** Bewerkvenster van een map en een lijst: als titel het icoon (map in de gekozen kleur, lijst in de mapkleur; geen knop, de naam voor de schermlezer). Bij een map geen notitieknoppen meer (die blijven bij acties en notities).
12do. **2 dec (versie 1352952-017):** Oude formaten, stap 2 (alle apparaten bijgewerkt en gesynchroniseerd): de omzettingen 51A → 51D en die van wachtende handelingen van vóór 1 dec zijn weg. Een bestand in 51A–51C geeft een melding ("oud formaat dat deze versie niet meer leest") en blijft staan; een oude kopie op het apparaat wordt opnieuw opgehaald (de keuzes blijven). 51D → 51E (ster wordt belangrijk) blijft voorlopig.
12dp. **2 dec (versie 1352952-018):** Ook de omzetting 51D → 51E (ster wordt belangrijk) en die van wachtende handelingen weg: de app leest alleen nog 51E; een ouder bestand geeft de melding "oud formaat". Het eenmalige langslopen van alle mappen per apparaat (formaatNagekeken) blijft, voor een volgende formaatwijziging.
12dq. **2 dec (versie 1352952-019), lijst kiezen voor een nieuw item:** een tik op het lijsticoon in de kop (knop van 44 px; de rest van de kop klapt in en uit, ook bij Lijst?) kiest die lijst. Links in de kop een balkje in de mapkleur dat in 5 s naar beneden krimpt (bij Beweging beperken in 6 stappen); dan vervalt de keus. Nog een tik: meteen weg. Tik je in de invoerbalk, dan stopt de klok en blijft de keus tot je iets toevoegt of de balk verlaat. Bij een lege invoerbalk staan daar icoon en naam van de lijst (afgekapt; Lijst? grijs en schuin) in plaats van "Actie of notitie". Boven de keuze van + staat de lijst als titel. Na het toevoegen is er geen keus meer; het volgende item komt weer in Lijst?. Een keus geldt alleen in de map waar hij gemaakt is.
12dr. **2 dec (versie 1352952-01A), sorteermenu:** de sorteerknop opent een menu (geen directe wissel meer). In Lijsten met een gekozen map: Per lijst / Eén lijst en Op datum / A–Z (vinkje en vet bij de huidige); in het lijstscherm en bij Zonder map alleen de volgorde. Het icoon toont de volgorde; de schermlezer hoort beide ("Eén lijst, A–Z"). Eén lijst: zoals tijdens zoeken één blok zonder koppen, vastgezet bovenaan, de lijst achter de datum; filters en zoekmenu werken gewoon, Gedaan blijft eronder; een gekozen lijst vervalt (er zijn geen lijstkoppen). Per apparaat onthouden voor alle mappen (`platLijst`). Het menu staat 4 px onder de titelbalk, rechts gelijk met de knop; Escape of ernaast tikken sluit het.
12ds. **2 dec (versie 1352952-01B):** de sorteerknop ook in het mapscherm (alleen Op datum / A–Z): Lijst? daar sorteert nu zoals een geopende lijst (op datum te laat eerst, of A–Z; dan belangrijk boven en onbelangrijk onder; notities op naam en prioriteit). Was altijd A–Z zonder prioriteit. De lijsten zelf blijven op favoriet en naam.
12dt. **2 dec (versie 1352952-01C):** Nu echt oranje #B45309 (was rood-oranje #C2410C), licht #FFF1E0 (was zalmroze); te laat donkerrood #B71C1C, tekst én icoon in de regel (was bruin-oranje): rood is overal "let op" (te laat, belangrijk, verwijderen). Herhalend licht #E8F4E9 (contrast 4,5). Een dubbeltik (binnen 0,35 s) op het filter dat al actief was wisselt tussen Per lijst en Eén lijst; op een ander filter kiest een dubbeltik alleen dat filter; niet tijdens zoeken en niet bij Zonder map.
12du. **2 dec (versie 1352952-01D):** Nu terug naar de oorspronkelijke #C2410C (het echte oranje paste niet bij het rood van te laat), licht #FFEDD5 (oranje in plaats van zalmroze, 4,5:1); te laat warm rood #B42318 (familie van Nu, nog duidelijk rood).
12dv. **2 dec (versie 1352952-01E), vegen:** een notitie kan naar Gedaan (keert het besluit van 29 nov om): naar rechts vegen, zoals afvinken; in Gedaan met "gedaan …" en het blaadje, een tik op het blaadje heropent; na de bewaartijd naar Archief. Archief onthoudt een notitie (`wat=notitie`, optioneel veld, geen formaatwijziging; niet `soort`, dat botst met de soort van de handeling); Opnieuw maakt weer een notitie. In Gedaan is naar rechts vegen naar Archief (Archief uit: verwijderen), met Ongedaan maken; heropenen is een tik op rondje of blaadje. In het map- en lijstscherm vegen de regels zoals op Lijsten (rechts afvinken / naar Gedaan, links lezen, lang Welke lijst?); bij zoeken in alle mappen niet.
12dw. **2 dec (versie 1352952-01F):** geen focusrand om het kruisje als een venster opent na vegen, lang indrukken of tikken (de focus staat er wel, voor de schermlezer); met het toetsenbord wel (`stilfocus`, `metToetsen`).
12dx. **2 dec (versie 1352952-020), alle notities:** in het zoekmenu van Lijsten bovenaan "Notities" (blaadje). Toont de open notities van alle mappen, per map (huidige eerst, favorieten, overige, Map? laatst), per map belangrijk, gewoon, onbelangrijk, elk op naam; ontbrekende mappen worden opgehaald zoals bij `/`. Geen filters; typen zoekt in naam en tekst ("Zoeken in notities"); een tik opent de notitie; het blaadje op de plek van het vergrootglas brengt terug. Niet bewaard (bij opnieuw openen de gewone weergave).
12dy. **2 dec (versie 1352952-021), Archief:** per regel de naam, dan (als er een datum was) de periode van toen met een grijs kalendericoon, zonder "nu", "vandaag" of "morgen", met de herhaling erachter; dan de notitie op één regel in de accentkleur (tags en link niet; die staan in het geopende item).
12dz. **2 dec (versie 1352952-022), leesvenster:** een lange notitie laat het venster groeien tot 8 px onder de titelbalk (was 80% van het scherm); zodra je scrolt een dunne lijn onder de naam, bovenaan weer weg.
12e0. **2 dec (versie 1352952-023):** de ster direct achter de blokkop Favorieten en de ↓ achter Overig (Mappen, mapscherm, Welke map?/Welke lijst?); in een geopende map of lijst het kenmerk achter de naam (icoon, geen knop; voor de schermlezer ", favoriet" / ", Overig"). Niet in de regels: de blokken zeggen het al.
12e1. **2 dec (versie 1352952-024):** de knop Alles klappen schakelt ook de lijsten in Overig mee (open = alles open behalve Gedaan; dicht = alles dicht); ze blijven onderaan. Label "Alles openklappen" (was "Standaard openklappen"); in de beginstand, met een dichte lijst in Overig, toont de knop dus openklappen.
12e2. **2 dec avond (versie 1352952-025), review punt 1:** een gedane notitie die je bewerkt en opslaat blijft gedaan (opslaan wiste het klaar-moment van elke notitie); alleen omzetten van actie naar notitie maakt weer open. Een gedane notitie mag, net als een gedane actie, de naam van een open item hebben.
12e3. **2 dec avond (versie 1352952-026), review punt 2:** een notitie met een klaar-moment van vóór 2 dec (samenloop: afgevinkt op het ene apparaat, omgezet op het andere) is bij het lezen open (`rechtzetten`, NOTITIE_GEDAAN_VANAF) en telt als omgezet, zodat het bestand meteen herschreven wordt. Elk apparaat loopt nog één keer alle mappen langs (stempel `NAGEKEKEN` = FORMAAT + '+notities' in kv formaatNagekeken).
12e4. **2 dec avond (versie 1352952-027), review punten 3 en 8:** het label van de gekozen lijst in de invoerbalk wordt bijgewerkt vóór de vroege uitgangen van tekenDoen (/, @, Laden…), dus weg zodra er tekst staat; verloopt de keus terwijl de keuze boven + open staat met die lijst als titel, dan gaat die keuze dicht.
12e5. **2 dec avond (versie 1352952-028), review punt 4:** de knop Alles klappen alleen als er naast Gedaan nog een inklapbaar blok is (niet in Eén lijst of zonder map, waar hij niets of het omgekeerde deed); Gedaan klap je met de kop.
12e6. **2 dec avond (versie 1352952-029), review punt 5:** een lijst kiezen zonder aanraking vlak ervoor (toetsenbord, schermlezer) zet de focus meteen in de invoerbalk; daar staat de keus vast, zonder klok.
12e7. **2 dec avond (versie 1352952-02A):** in Huidig en Gevonden (Mappen) de ster of ↓ achter de mapnaam, want daar zegt geen blok het; voor de schermlezer ", favoriet," / ", Overig," in de naam van de knop.
12e8. **2 dec avond (versie 1352952-02B), review punt 6:** + vanuit Alle notities gaat eerst terug naar de gewone weergave (de getypte tekst blijft) en voegt dan toe, zodat het nieuwe item zichtbaar oplicht.
12e9. **2 dec avond (versie 1352952-02C), review punt 7:** Alle notities gaat uit zodra je Lijsten verlaat (zoals zoeken met /), zodat niet elke ronde alle mappen opgehaald worden.
12ea. **2 dec avond (versie 1352952-02D), review punten 9–16 en de onzekere:** teller Map? zonder gedane notities; "gedaan vandaag" bij een notitie verspringt na middernacht; Opnieuw uit Archief kijkt naar acties én notities (een open item met die naam: "staat al open"); sorteermenu: focus terug op de knop na een keuze met het toetsenbord, pijl omhoog begint onderaan, Tab sluit; geen sorteerknop in Alle notities; de kop van een lijst heet de lijst (aria-label), het label in de invoerbalk zegt "Nieuw item in …" (vh), kleur #5A6472; melding "N items" bij een gemengde selectie; de duur van het balkje uit KEUS_MS (--keusduur); helper alleNotities heet notitieTeksten; na het verlaten van de invoerbalk wordt pas na de tik (of 0,5 s) opnieuw getekend, en alleen als de keus dezelfde is; toetsenbordcode bestand tegen een lege e.key. Leesvenster: de hoogte staat al in dvh, past dus mee bij draaien.
12eb. **2 dec avond (versie 1352952-02E):** "Notities" (alle mappen) uit het zoekmenu weg. In het sorteermenu op Lijsten een derde groep: **Acties** en **Notities** als vinkjes (standaard aan, per apparaat; de laatste uit zet de andere aan). Notities staan nu bij Alles én bij Ooit (geen periode) en tellen daar mee; met Acties uit en Eén lijst zie je alle notities van de map. Niet in het lijst- of mapscherm.
12ec. **2 dec avond (versie 1352952-02F):** in Welke map?/Welke lijst? draait bij openklappen alleen de pijl rechts, niet de ster of ↓ achter de titel.
12ed. **2 dec laat (versie 1352952-030):** de ster en ↓ niet meer achter de blokkoppen Favorieten/Overig, maar achter de naam van elke map en lijst: Mappen, mapscherm, Welke map?, Welke lijst? en de kop van een geopende map of lijst; voor de schermlezer ", favoriet" / ", Overig". Acties en notities houden hun iconen rechts.
12ee. **2 dec laat (versie 1352952-031), Nieuw (inbox):** een actie die je toevoegt via de invoerbalk krijgt `nieuw=1` (optioneel veld, gedeeld via het bestand; geen formaatwijziging). Bij Alles staat zo'n actie in het blok **Nieuw** bovenaan (inbox-icoon, nieuwste eerst, de lijst in de regel), niet nog eens in zijn lijst of in Vastgezet; bij Ooit en de andere filters niet (Ooit is alleen wat bewust geen datum heeft, ook in de teller). Uit Nieuw: één keer opslaan in het bewerkscherm (met of zonder datum). Lijst kiezen, belangrijk, vastzetten of lezen haalt hem er niet uit; afvinken zet hem onder Gedaan, terughalen zonder bekeken zet hem weer in Nieuw. Notities komen nooit in Nieuw. De standaarddatum per filter vervalt hiermee.
12ef. **3 dec (versie 1352952-032), + is altijd een actie:** + in de Lijsten-tab voegt meteen een actie toe, zonder keuze (Enter ook); een notitie maak je door de actie in het bewerkscherm om te zetten (dat haalt hem ook uit Nieuw). De titel boven de keuze (12e…) vervalt daarmee. Na toevoegen van een nieuwe actie: filter Alles, blok Nieuw open, de actie licht op (031 sprong naar Ooit, waar hij niet staat). Nieuw sorteert nieuwste eerst; binnen dezelfde minuut beslist de volgorde van toevoegen (één ronde over de items van de betrokken mappen, alleen bij meer dan één nieuw item).
12eg. **3 dec (versie 1352952-033), Nieuw sorteren zuiniger:** de extra ronde over de items gebeurt alleen als twee nieuwe items dezelfde minuut hebben, en alleen in de map(pen) waar dat speelt. Een regel met de gekozen lijst boven het zoekveld is gemockt en afgewezen: de lijst blijft in de kop (aftellen) en in het lege zoekveld; tijdens het typen zie je hem niet, na toevoegen in Nieuw wel.
12eh. **3 dec (versie 1352952-034), review robuustheid:** (1) herladen na een update bewaart de wachtrij samengevoegd (was: overschreef wat een ander venster intussen in de wachtrij zette; herlaadde dat venster ook, dan was het weg); (2) token vernieuwen leest eerst de opgeslagen aanmelding en gaat over vensters heen één tegelijk (Web Locks): geen vernieuwing met een oude code die een nieuwe aanmelding en zijn grens van 24 uur overschrijft; (3) logboekregels na elkaar bewaren (twee tegelijk: de tweede schreef de eerste weg). (4) Archief-venster: de naam groeit mee zoals in het bewerkscherm (tekstvak, regeleinden worden een spatie). Bekende mutatie 'afvinken mapscherm uit' weer aangrijpend.
12ei. **3 dec (versie 1352952-035 t/m 037):** 035 geen focusrand bij focus die de app zelf zet na aanraken (app-breed, via focusin); 036 laptopmodus heeft dezelfde zoekbalk als de telefoon; 037 één regel voor een actie of notitie overal: het map- en lijstscherm en zoeken in alle mappen gebruiken de regel van Lijsten (notitieregel, link naast de naam, blaadje opent het leesvenster); Lijsten is de basis. Tests: DOM-tests per onderwerp in tests/, mutatiecontrole in de kernrun, GitHub Actions (tests per push, mutaties 's nachts).
12ej. **3 dec (versie 1352952-038), Archief-venster:** onder het naamveld wat er bewaard is, zoals in het leesvenster en alleen lezen: notitie, link, lijst · map, wanneer en herhaling (bij een notitie geen wanneer); het label van het naamveld volgt de soort (Actie/Notitie, voor de schermlezer). De link gaat mee naar Archief (optioneel veld link, geen nieuw formaat) en met Opnieuw terug. Titel van het venster en de kop van het Archief-scherm: alleen het archiefdoosje (de titel voor de schermlezer).
12ek. **3 dec (versie 1352952-039 t/m 044):** 039 vensters in dezelfde browser werken elkaar direct bij na een opslag (bericht 'stand' via het venster-kanaal, gebundeld; een venster op de achtergrond leest bij terugkomen); 040 sluiten van een tabblad met een niet-opgeslagen wijziging in het bewerkscherm: de vraag van de browser; 041 terug in de app binnen 30 s na een geslaagde ronde zonder iets klaar: geen nieuwe ronde (de vaste ronde loopt door); 042 Instellingen: kop Weergave (per apparaat) met Laptopmodus, Knoppen zonder bijschrift en Inzoomen (standaard uit; iOS laat het altijd toe), onder Lijsten Nieuw item: Direct of Bewerken (Bewerken: na toevoegen meteen het bewerkscherm; in de Lijsten-tab voor acties, in het map- en lijstscherm voor acties en notities; het item bestaat al); 043 Mappen: de hele regel kiest de map, het pijltje rechts (eigen knop, 56 px, streepje ervoor) opent het mapscherm, Enter opent het mapscherm van de bovenste; 044 een lijst heeft een notitie en een link (optionele velden), in het bewerkvenster van de lijst, onder de kop van het lijstscherm, een linkteken achter de naam in het mapscherm en in de lijstkop op Lijsten; zoeken op lijsten kijkt ook in de notitie.
12el. **3 dec (versie 1352952-045/046):** 045 toegankelijkheid volgens axe (WCAG 2.1 A/AA, nieuwe test test-toegankelijk.py): de naam die je ziet staat vooraan in wat de schermlezer zegt (kop, Archief-regels, lijstregels in het mapscherm), de synchronisatietekst in de kop wit (contrast op elke kopkleur); inzoomen standaard uit is een bewuste keuze (instelling). Onverwachte fouten komen als regel in het logboek (hooguit vijf per keer openen). 046 opmerkingen opgeruimd: datums en reviewverwijzingen weg (alleen commentaar; het script is token voor token gelijk); wat over gegevens van vóór een datum gaat (bv. notities pas sinds 2 dec gedaan) en voorbeelden van datumteksten blijven.
12em. **3 dec (versie 1352952-047/048):** 047 Zoeken in alle mappen bovenaan in het zoekmenu; 048 een map kiezen via Mappen (de regel of Map?) gaat naar Lijsten op Alles: de hele map, ook de notities (notities staan alleen in Alles en Ooit); een ander filter kies je zelf.
12en. **3 dec (versie 1352952-049/050), lang indrukken:** op een inklapkop (alle schermen: Lijsten, Mappen, map- en lijstscherm, Archief) klapt alle koppen van dat scherm dicht, of open als ze al dicht waren; op Lijsten precies de klapknop (Gedaan blijft dicht). Op een filterknop van Lijsten: wisselen tussen op datum en A–Z; het filter blijft. Kort tikken blijft zoals het was. Een tril van 25 ms bij elk lang indrukken, ook op een actie of notitie (was 10 ms, te kort om te voelen); iOS kan niet trillen.
12eo. **3 dec (versie 1352952-051):** lang indrukken werkt op elke kop van een lijstscherm, ook als die zelf niet klapt (Huidig in Mappen, de regel naar Archief op Lijsten): alle klapkoppen van dat scherm dicht of open; een tik doet wat hij deed. Niet in Instellingen en niet in een paneel.
12ep. **3 dec (versie 1352952-052):** Inzoomen werkte niet: de pagina blokkeerde knijpen ook met touch-action (en ctrl+wiel/touchpad). Met Inzoomen aan: html.zoom laat knijpen toe op de pagina en op de regels, en ctrl+wiel wordt niet meer tegengehouden.
12eq. **3 dec (versie 1352952-053):** de 30-secondenregel gold alleen voor terugkomen; na de achtergrond kwamen ook de vaste ronde (achterstallig) en "weer online" (netwerk terug) meteen, dus er werd toch opgehaald. Nu één regel (netGesynct) voor alle drie; na echt offline zijn wel meteen.
12er. **3 dec (versie 1352952-054):** op een aanraakscherm zijn de koppen (en de regel naar Archief) niet selecteerbaar: lang indrukken klapt alles en selecteert geen tekst.
12es. **3 dec (versie 1352952-055):** de zoekvelden onderin (Lijsten, Mappen) zijn type=search: Chrome op Android laat zoekvelden buiten automatisch invullen (de balk met sleutel en betaalkaart). Zonder eigen opmaak of Chrome-kruisje; maat en uiterlijk ongewijzigd. Of de balk daarmee echt wegblijft, is alleen op een telefoon te zien.
12et. **3 dec (versie 1352952-056):** rustiger koppen: de knoppen in de grijze koppen (alles in-/uitklappen, kopiconen) en het potlood rechtsboven in het map- en lijstscherm hebben geen vlak meer, net als de 9 puntjes; tikmaat en toetsenbordrand blijven, de ingedrukte volgordeknop houdt zijn kleur. Vegen kan nu ook op de titelbalk (meteen een ander tabblad, zoals op de tabbalk) en op de zoekbalk onderin (zoals in de lijst: op Lijsten eerst langs de filters); niet tijdens het typen. Focusranden blijven alleen bij gebruik van het toetsenbord.
12eu. **3 dec (versie 1352952-057):** twee schakelaars onder Weergave, per apparaat, standaard uit. *Knoppen zonder vlak*: losse icoonknoppen (notitieknoppen, oog, kruisje, terugpijl, prullenbak) zonder vlak; bij keuzeknoppen (Dag/Wk/Mnd, herhalen, dagen) alleen de gekozen met vlak, zoals in het archief. Filters, de +, ingedrukte knoppen, tekstknoppen en de teller houden hun vlak. *Velden zonder rand*: alleen waar het veld op grijs staat (het bewerkscherm); op wit (panelen, Instellingen, zoekbalk) blijft de rand, anders is het veld onzichtbaar. De koppen uit 056 blijven altijd zonder vlak.
12ev. **3 dec (versie 1352952-058):** *Knoppen zonder vlak* geldt nu ook in de panelen (kruisje, prullenbak en Opnieuw in Archief bewerken, de merkknoppen in het leesvenster) en voor de notitieknoppen in het bewerkscherm; die volgen de schakelaar (in 057 waren ze altijd zonder vlak). Derde schakelaar *Filters zonder vlak* (per apparaat, standaard uit): de iconen hebben de kleur al, alleen het gekozen filter houdt zijn vlak.
12ew. **3 dec (versie 1352952-059):** alle schermen nagelopen (telefoon en laptop, beide schakelaars aan). *Knoppen zonder vlak* ook voor ingedrukte knoppen (ster in map/lijst bewerken, punaise en prioriteit): het icoon toont de stand al; alleen de ingedrukte volgordeknop houdt zijn vlak (wit icoon). De sorteerknop in de titelbalk houdt zijn vlak zolang het menu open is: dat is een keuzestand. *Filters zonder vlak* geldt ook voor het standaardfilter in Instellingen. Wat overblijft met vlak: de grijze koppen, het gekozen filter (ook in Archief), de gekozen keuzeknop, de +, tekstknoppen, schakelaars en de teller.
12ex. **4 dec (versie 1352952-060), Nieuw:** een item gaat pas uit Nieuw als je in het bewerkscherm iets verandert en opslaat (naam, notitie, link, lijst, map, datum, herhalen, omzetten). Sluiten met het kruisje of Opslaan zonder wijziging laat het in Nieuw (was: één keer opslaan, §12ee).
12ey. **4 dec (versie 1352952-061):** alle pop-ups licht grijs (de achtergrond van de app en het bewerkscherm) in plaats van wit; opties in menu's blijven witte rijen, velden witte vlakken. *Velden zonder rand* geldt nu ook in de pop-ups (map, lijst en archief bewerken); in Instellingen (velden op witte kaarten) blijft de rand.
12ez. **4 dec (versie 1352952-062), Nieuw-knop:** in het leesvenster een knop met het inbox-icoon (vóór de punaise): een bestaande actie zelf in Nieuw zetten, nog een tik haalt hem eruit; aan in de kleuren van het Nieuw-label; niet bij een notitie. Ook een actie mét datum kan nu in Nieuw (eerder telde een datum als verwerkt), met de datum in de regel. Een herhalende actie die je afvinkt gaat uit Nieuw (anders bleef hij er met de volgende datum in).
13a. **4 dec (versie 1352952-063), Nieuw herzien:** een actie in Nieuw heeft nooit een datum en staat nergens anders (niet in een ander blok, niet bij Zonder periode). De Nieuw-knop haalt bij aanzetten de datum, herhalen en maanddag eraf; een actie met nieuw=1 én een datum (van elders) telt niet als Nieuw. Vervangt het tweede deel van 12ez (datum in Nieuw, herhalend afgevinkt).
13b. **4 dec (versie 1352952-064):** een actie in Nieuw met een lijst blijft zichtbaar in die lijst (lijstscherm, mapscherm, zoeken), nooit in een periode. Achter de naam dan een klein Nieuw-teken (inbox, teal; niet in het blok Nieuw zelf); een tik erop gaat naar Lijsten: de map van de actie, filter Alles, blok Nieuw open, de regel licht op.
13c. **4 dec (versie 1352952-065):** tekens achter een naam (link, Nieuw, ster) overal 11 px na de naam (link en Nieuw stonden op 16). *Velden zonder rand* ook in Instellingen: daar staan de velden op witte kaarten, dus krijgen ze een licht grijs vlak.
13d. **4 dec (versie 1352952-066):** *Velden zonder rand* = overal grijze velden op wit, zoals in Instellingen: het bewerkscherm en de pop-ups worden dan wit, de velden licht grijs (vervangt de variant grijze achtergrond met witte velden). De lijsten blijven witte kaarten op grijs; de zoekbalk in een pop-up houdt zijn eigen rand. Schakelaar uit: ongewijzigd.
13e. **4 dec (versie 1352952-067), maanddag bij terugtikken:** de gedane kopie van een herhalende per maand/kwartaal/jaar op een dag krijgt de gewenste dag mee (maanddag, anders de dag van de datum). Terugtikken zet de maanddag van de herhalende terug: leeg als de datum op die dag valt, anders die dag (30 nov bij 31). Een oude kopie zonder maanddag laat hem ongemoeid. Eerst: 30 nov/31 → afronden → terugtikken → opnieuw afronden gaf 30 dec.
13f. **4 dec (versie 1352952-068):** de iconen Regel bovenaan/onderaan: de nieuwe regel (met +) zonder grijze vulling.
13g. **4 dec (versie 1352952-069), dubbel afvinken en Archief bij terugtikken:** de regel in Archief en de kopie van een herhalende dragen voorKlaar (het afvinkmoment van de herhalende vóór dit afvinken) in plaats van voor (de datum) en komen vóór het zetten van klaar; de kern slaat ze over als klaar intussen verschilt. Een met de hand verschoven datum telt niet meer als gedaan; dezelfde keer op twee plekken blijft één regel, één kopie, één keer doorschuiven. Oude handelingen met voor: zoals vroeger. Nieuw optioneel veld archief op een item (gewone actie of kopie): de id van zijn regel in Archief; terugtikken haalt precies die weg (ook na hernoemen) en het veld eraf; zonder veld op naam en tijd.
13h. **4 dec (versie 1352952-070), meldingen:** melding() geeft het element bij elke keer vullen een volgnummer (dataset.keer); meldingTijdelijk haalt na 6 s alleen weg als het nog hetzelfde is (eerst haalde de timer van "Backup opgeslagen" ook een foutmelding van daarna weg). Alle 36 meldingsnamen in één tabel `const M = Object.freeze({…})`, in de code alleen M.naam; een kerntest bewaakt geen dubbele waarden en geen losse 'm-…'.
13i. **4 dec (versie 1352952-071), verloren antwoord:** elke browser krijgt een eigen kenmerk (apparaat, op de telefoon bewaard). Elk bestand houdt een optioneel deel "verwerkt" bij: per apparaat { t, r: [{ t, h: [hid's van die upload] }] }. Een ronde slaat precies die hid's over (stil, status al/verwerkt), waar ze ook in de wachtrij staan. Uploads van de laatste 14 dagen, hoogstens 300 hid's (twee vensters op één apparaat delen de regel; daarom niet alleen de laatste upload zoals in thuis); een regel die 90 dagen niet is bijgewerkt verdwijnt; bij een verdachte klok niet opruimen. Een oudere app laat het deel staan. Eerst: na een verloren antwoord en een wijziging van een ander apparaat ertussen kwam de eigen oude waarde terug (met botsingsmelding) en kwam een daar verwijderd item terug.
13j. **4 dec (versie 1352952-072), datumvormen:** periodeTekst en periodeRegel krijgen opties (jaar 'cijfers'/'geen', bereik false, weekWoord 'w', maand 'lang'); weekBereik krijgt krap ("29 dec–4 jan"). De treden in het datumveld en de regel vragen elke vorm direct op: geen knippen bij de eerste spatie, geen slice op lengte, geen regex achteraf voor het jaar of "wk"→"w", het weekbereik op één plek. Op het scherm verandert niets: tests/datumvormen.json legt alle vormen vast (met de code van 071), DOM-test 5zBN eist exact hetzelfde.
13k. **4 dec (versie 1352952-073), weergave vast:** de schakelaars Knoppen zonder vlak, Filters zonder vlak en Velden zonder rand zijn weg. Vast: knoppen en filters zonder vlak (zoals met de schakelaars aan), velden met rand op de grijze achtergrond (zoals met Velden zonder rand uit). Oude bewaarde keuzes worden bij het starten opgeruimd.
13l. **4 dec (versie 1352952-074):** de prullenbak naast Opslaan krijgt een licht rood vlak (#FBE9EA), 48 px zoals Opslaan: samen een paar, de kleur zegt dat hij iets weghaalt. Ook in map, lijst en archief bewerken; Opnieuw blijft zonder vlak.
13m. **4 dec (versie 1352952-075):** in plaats van het licht rode vlak: een lijn zoals in Instellingen (wit, 2 px): de prullenbak rood, Opnieuw in Archief bewerken blauwgrijs; ook in map en lijst bewerken.
13n. **4 dec (versie 1352952-076):** Opnieuw (uit Archief terug op de lijst) krijgt een terug-pijl in Archief bewerken en bij het vegen; het ronde icoon van Herhalen leek op synchroniseren. Herhalen houdt het ronde icoon. Ongedaan maken is alleen tekst, dus geen verwarring.
13o. **4 dec (versie 1352952-077), review 067–076:** (1) een achterlopend apparaat dat een keer afvinkt die elders al verder is, schoof de datum met een botsing terug: nu dragen ook het doorschuiven, de maanddag en klaar bij/voorKlaar, klaar als laatste; het hele afvinken wordt dan overgeslagen. (2) "verwerkt": één groep per dag (was één per upload; het deel gaat bij elke ronde heen en weer) en ook binnen één dag hoogstens 300 kenmerken. (3) het kenmerk van het apparaat wordt onder een Web Lock gemaakt, zodat twee vensters die tegelijk voor het eerst starten hetzelfde krijgen.
13p. **4 dec (versie 1352952-078):** de drie notitieknoppen in de kop van het bewerkscherm zijn alleen zichtbaar als je in het notitieveld zit (de plek blijft, de kop verspringt niet); een tik op een knop houdt de focus in het veld. Met het toetsenbord blijven ze zichtbaar, zodat je er met Tab bij kunt.
13q. **4 dec (versie 1352952-079):** de rij Dag/Wk/Mnd in het bewerkscherm 4 px dichter op de velden (8 px tot het vak): zonder vlak op de niet-gekozen knoppen oogde 12 px als zo'n 20 px wit.
13r. **4 dec (versie 1352952-080), bewerkscherm en Lijsten:** de kop 10 px lager (50 px; 17 px wit onder de iconen, was 22). Punaise, ! en ↓ terug in de kop, links van het oog, op de plek van de notitieknoppen: buiten de notitie de merkknoppen, in de notitie de notitieknoppen (met het toetsenbord allebei; wat niet past valt van rechts weg en staat in het leesvenster). Nieuw niet in het bewerkscherm (haalt de datum weg die het scherm nog toont). Het oog slaat wijzigingen automatisch op (geen vraag meer) en dan blijft een actie in Nieuw. Bij Lijsten: Vastgezet bovenaan, Nieuw er direct onder.
13s. **4 dec (versie 1352952-081), overloop:** het leesvenster toont van punaise, ! en ↓ alleen wat niet in de kop van het bewerkscherm past (niets dubbel); Nieuw staat altijd in het leesvenster, overloopknoppen komen rechts ervan (Nieuw schuift naar links). Beide gebruiken dezelfde rekensom (merkInKop, uit de schermbreedte; vanaf 320 px passen ze alle drie in de kop); een test vergelijkt 280–1280 px. Draaien van de telefoon rekent opnieuw.
13t. **4 dec (versie 1352952-082), oog in het bewerkscherm:** het leesvenster komt óver het bewerkscherm en slaat niets op (het automatisch opslaan van 080 vervalt); sluiten (kruisje, ernaast, terug) brengt je terug in het bewerkscherm met de wijzigingen. Het toont de stand van het bewerkscherm (ook een nieuwe lijst). Nieuw is daar een wijziging van het bewerkscherm: datum en herhalen eraf, het leesvenster sluit; nog een tik zet ze terug; vastgelegd bij Opslaan (dan blijft hij in Nieuw, ook met andere wijzigingen; met een datum nooit). Punaise, ! en ↓ werken direct; geen Naar Archief; bij een gedaan item geen knoppen.
13u. **4 dec (versie 1352952-083):** het leesvenster vanuit de lijst toont altijd Nieuw, punaise, ! en ↓; de overloop (alleen wat niet in de kop past) geldt alleen vanuit het bewerkscherm.
13v. **4 dec (versie 1352952-084):** de wisselknop in het bewerkscherm toont wat het item is, gevuld (actie: rondje met wit vinkje, notitie: blaadje); een tik zet om.
13w. **4 dec (versie 1352952-085):** Opnieuw (uit Archief terug op de lijst) krijgt een lijst met een plus in plaats van de terug-pijl, in Archief bewerken en bij het vegen.
13x. **4 dec (versie 1352952-086):** alle iconen in de kop van het bewerkscherm (ook wisselknop en notitieknoppen) en in het leesvenster (ook Nieuw) 24 px; filters (20) en titelbalk ongewijzigd.
13y. **4 dec (versie 1352952-087), review punt 2, opnieuw proberen:** in een ronde per bestand telt alleen "intussen gewijzigd" (412) voor het maximum van 4; opnieuw aanmaken en de twee klokmetingen gebeuren elk hooguit één keer, met 8 als harde grens. De meetvlag van de verdachte klok gaat terug na een ronde die niet verdacht is, die van het klokverschil zodra de handelingen met een ruwe tijd verwerkt zijn. Eerst: een meting en drie botsingen gaven al "werd steeds tegelijk gewijzigd", en een venster dat dagen openstond mat maar één keer.
13z. **4 dec (versie 1352952-088), review punt 3:** met het toetsenbord staan notitie- en merkknoppen samen in de kop en verbergt de kop gemeten wat niet past; het leesvenster vanuit het bewerkscherm toont dan precies die knoppen (eerst rekende het leesvenster met merkInKop en stond een knop soms nergens). Zonder toetsenbord blijft de rekensom.
14a. **4 dec (versie 1352952-089), review punt 4:** alleen het gekozen filter krijgt in JS een achtergrond (filterbalk en Standaardfilter); de tinten (DOEN_TINT) en de twee !important-regels die ze weer weghaalden zijn weg. Op het scherm verandert niets.
14b. **4 dec (versie 1352952-090):** ! en ↓ ongeveer 16 px hoog (was 18,5), zoals punaise en oog; overal (kop, leesvenster, markering in de rijen).
14c. **4 dec (versie 1352952-091), review punt 5:** de declaratie van sync staat over een paar regels, per groep met uitleg, en bevat elk veld (persistGevraagd ontbrak); sync.geenToegang (alleen geschreven) en ACTIE_VINK (sinds 084 ongebruikt) zijn weg. Een kerntest bewaakt dat elk gebruikt veld gedeclareerd is en elk gedeclareerd veld gelezen wordt.
14d. **4 dec (versie 1352952-092), review punt 7, testhaak:** window.__doen (bevroren): getters voor gekozen, doen, bd, sync, wachtrij, model en acties en de 28 meest gebruikte functies; de DOM-tests gebruiken die waar het eenvoudig kon (ongeveer de helft van de eval-regels; de rest blijft eval). Een kerntest bewaakt de namen. Verouderde DOM-tests bijgewerkt: 5z92 (sinds 080 rood op GitHub: merkknoppen in de kop, leesvenster over het bewerkscherm) en de filtertinten (089).
14e. **4 dec (versie 1352952-093), Archief als derde tabblad:** Mappen, Lijsten, Archief, Instellingen (archiefdoosje). Archief van de gekozen map; bij elke tik op het tabblad op Alles, Herhaal uit, zoeken leeg. Geen terug-pijl en geen doosje in de kop; de filters beginnen links zoals op Lijsten (titel voor de schermlezer). De regel Archief onderaan Lijsten is weg; "In Archief" bij zoeken opent het tabblad met de zoektekst. Terug (Android) gaat naar Lijsten, zoals bij de andere tabbladen; vegen gaat Lijsten → Archief → Instellingen. Op de laptop vier tabs van 153 px (samen 612).
14f. **4 dec (versie 1352952-094):** Archief: links het doosje, rechts de filters (geen terug-pijl). Laptopstand: het archiefdoosje in de titelbalk (rechts van de wolk) wisselt tussen Archief en Lijsten; op een smalle telefoon in de laptopstand kost dat de mapnaam (alleen het icoon), zie de vraag daarover. Terug op Lijsten (niets erboven): "Doen sluiten?" met Nee en Ja (Ja niet rood); nog eens terug of Nee: blijven; Ja: de app uit (in een browsertabblad de vorige pagina). Filters: dubbeltik op het gekozen filter wisselt op datum / A–Z, lang indrukken Per lijst / Eén lijst (omgedraaid).
14g. **4 dec (versie 1352952-095):** de regel "Archief n" onderaan Lijsten blijft toch, naast het tabblad, als extra ingang; hij opent het tabblad.
14h. **4 dec (versie 1352952-096):** knoppen (filters, tabs, titelbalk, menu's) laten nooit tekst selecteren. Laptopstand: het archiefdoosje helemaal rechts in de titelbalk (na de sorteerknop), zodat het op Lijsten en in het Archief op dezelfde plek staat.
14i. **4 dec (versie 1352952-097):** Mappen: het archiefdoosje rechts in de kop Huidig (ook zonder map); een tik opent het tabblad Archief.
14j. **4 dec (versie 1352952-098/099):** Doen sluiten?: Nee | Ja (licht) en daaronder groot "Archief" (de voorkeur: gevuld, met de focus), dat het tabblad Archief opent.
14k. **4 dec (versie 1352952-09A), Weergave los:** Laptopmodus is opgesplitst (per apparaat): Tabbalk (standaard aan), Archief in de titelbalk, Knoppen zonder bijschrift, Bijschrift naast het icoon (grijs zolang Knoppen zonder bijschrift aan staat; die wint), Inzoomen; de rest standaard uit. De oude keuze Laptopmodus wordt opgeruimd, zonder iets over te zetten.
14l. **4 dec (versie 1352952-09B):** vegen op een (inklap)kop doet niets meer (geen ander filter of tabblad).
14m. **4 dec (versie 1352952-09C):** Archief: rechts van het doosje het aantal regels in Archief (alle, los van filter en zoeken).
14n. **4 dec (versie 1352952-09D):** Archief opent met alleen vandaag uitgeklapt; de andere dagen dicht (met hun aantal). Zelf open- of dichtklappen geldt zolang Archief open is; tijdens zoeken alles open.
14o. **4 dec (versie 1352952-09E):** Archief opent met de meest recente dag uitgeklapt (ook als er vandaag niets is), de rest dicht.
14p. **4 dec (versie 1352952-09F):** wisselknop 2 px groter (rondje 22 px, blaadje 16 × 20); titelicoontjes linksboven gevuld zoals de wisselknop: oog (leesvenster), archiefdoosje (Archief, archiefvenster), lijst in de mapkleur (lijstscherm, lijst bewerken). Bovenaan Instellingen "Bijgewerkt 17:34" (zonder om).
14q. **4 dec (versie 1352952-0A0):** geen ster achter de namen onder de kop Favorieten (Mappen en mapscherm; de schermlezer hoort nog "favoriet"), wel bij Huidig. Map en lijst bewerken: 4 px tussen ster, ↓ en kruisje. De vraag heet "**Doen** afsluiten?" (Doen vet).
14r. **4 dec (versie 1352952-0A1):** de knop Alles in- of uitklappen en de volgordeknop staan precies midden tussen het aantal en het klappijltje; een leeg Archief (of een filter zonder regels) zegt "Niets gearchiveerd".
14s. **4 dec (versie 1352952-0A2):** het vergrootglas links in elk zoekveld (Lijsten, Mappen, Archief, Welke lijst? en de andere keuzevensters) weer op een licht grijs vlak (#F3F5F8), zoals in Thuis; Knoppen zonder vlak had het weggehaald.
14t. **5 dec (versie 1352952-0A3, review punt 8):** de indeling van Lijsten (welke blokken, in welke volgorde, welke rijen) zit nu in een losse pure functie `doenBlokken`; `tekenDoen` tekent alleen nog. Zes kerntests en vijf kernmutaties dekken de regels (Vastgezet/Nieuw, lege lijsten, zoeken en Eén lijst, A–Z en op datum, Nieuw-volgorde, Gedaan). Op het scherm verandert niets: een vergelijking van alle blokken en rijen in 48 standen (map/alle, sortering, Eén lijst, vijf filters en zoeken) is gelijk aan 0A2.
14u. **5 dec (versie 1352952-0A4, review 5 dec punt 1):** klad van het bewerkscherm. Android sluit een app op de achtergrond zonder beforeunload; wat je veranderde ging dan stil verloren. Nu gaat een niet-opgeslagen wijziging bij naar-de-achtergrond (visibilitychange, pagehide) naar de opslag (sleutel `klad`) en gaat het bewerkscherm bij de volgende start er weer mee open, als nog niet opgeslagen (keuze A: geen vraag, geen tekst). Alleen de velden die je veranderde, over de stand van het item op dat moment (zoals actieBijwerken). Opslaan, Weggooien of sluiten wist de klad. Is het item er niet meer, dan komt de tekst in het logboek. Niet aangemeld: de klad blijft staan. Twee vensters tegelijk in bewerking: de laatste die naar de achtergrond gaat, bepaalt de klad.
14v. **5 dec (versie 1352952-0A5, review 5 dec punt 2, keuzes per veld / A / A):** botsingen. Nieuw optioneel veld `gew` bij een item: per veld de wereldtijd van de laatste wijziging ("naam=… notitie=…"), alleen voor velden met een botsingsregel (niet klaar, archief, maanddag, van); geen nieuw formaat. Beide gewijzigd: de oudere wijziging vervalt (later-gewijzigd), ook bij de naam. Opruimen haalt tijden ouder dan 30 dagen weg (netwerkverkeer: alleen recent gewijzigde items dragen tijden). Meldingen per item en veld (m-botsing-<id>-<veld>), bewaard onder sleutel `botsingen` tot je tikt; "Andere terugzetten"/"Toch mijn versie" gaan nu naar de map van het item (eerder de gekozen map). Logboek met regeleindes.
14w. **5 dec (versie 1352952-0A6, review 5 dec punt 3, keuze B):** mapmodellen pas bij gebruik, zoals §7 al zei. Eerder las de app bij elke bouwModel (start, opslag in een ander venster, nieuwe dag) alle mappen met een kopie in, en een opslag in een ander venster liet alles opnieuw verwerken omdat de kopie een nieuw object was. Nu: `modelVan` leest lazy; `mappenMet(id)` zoekt een item over alle mappen en leest alleen een map in waarvan de tekst de id bevat; `nieuweId` kijkt ook in de tekst van niet-ingelezen kopieën; na zoeken met `/` weer los; dubbele ids via een id-lijst per kopie; `bouwMapModel` vergelijkt de kopie op inhoud (versie en tekst), niet alleen op object.
13. **Afvinken:** icoon, prestatietest (10 mappen, 2000 items), volledige tests en mutaties; voorstellen voor
    apps-basis (conventies.md, check_app.py, maak_zips.py, nieuwe-chat.txt) alleen met akkoord.
14x. **5 dec (versie 1352952-0A7, review 5 dec punt 5, keuze A):** ontwerp.md herschreven naar de huidige stand (zelfde nummering §1–§11, zodat verwijzingen in de code kloppen); het bouwplan en het log (12a–14w) staan ongewijzigd in dit bestand, bouwlog.md. Nieuwe logregels komen hier.
14y. **5 dec (versie 1352952-0A8, review 5 dec punt 6, keuze B):** opruimen binnen het ene bestand: 73 opmerkingen zonder datum- en reviewverwijzingen (de geschiedenis staat hier en in git; datums die iets over gegevens zeggen, zoals notities pas sinds 2 dec gedaan, en voorbeelden van datumteksten blijven), de vier lange JS-regels gesplitst, koppen voor Lijsten, Archief, leesvenster en bewerkscherm. Bewezen gelijk: de AST van het script, de CSS en de HTML zonder opmerkingen zijn identiek aan 0A7. Blijven lang: twaalf HTML-regels met inline SVG en de CSP (splitsen kan witruimte tussen inline-elementen toevoegen) en één reguliere expressie.
14z. **5 dec (versie 1352952-0A9, review 5 dec punt 8, keuze A):** de accentkleur op één plek: `const ACCENT` in het script voor alle iconen (`.replace(/#334E68/g, …)` werd `.replaceAll(ACCENT, …)`), in de CSS `var(--accent)` (ook `--kop`, de veegachtergrond, de focusrand), de pijltjes in de keuzevelden van Instellingen met `currentColor` (`.mveld>svg`). Leisteen als mapkleur (`KLEUR_HEX`) blijft een eigen waarde. Pixelvergelijking van Lijsten, Mappen, Archief, Instellingen, bewerkscherm, leesvenster en de focusrand (telefoon en laptop): gelijk (hooguit 1 kleurniveau ruis in een verloop). Kerntest bewaakt dat er geen losse #334E68 meer bijkomt.
15a. **5 dec (versie 1352952-0AA, review 5 dec punt 9, keuze B, mockup akkoord):** knoppen in de koppen (alles klappen, kopiconen, volgorde, klappijltje, lijsticoon) houden hun icoon van 32 px, maar krijgen een tikvlak van 44 px (`::after` met een negatieve inset; steekt iets boven en onder uit). Het archiefdoosje bij Gedaan 12 px van het pijltje en 6 px van het aantal, zodat de vlakken elkaar niet raken en een tik op het aantal niet archiveert. Gedaan naar Archief met Archief op Uit (dan is het verwijderen): eerst "2 acties verwijderen?" met "Archief staat uit." (Annuleren / Verwijderen); vegen van één regel houdt Ongedaan maken zonder vraag. De teltekst ("2 acties", "1 notitie", "3 items") staat in `gedaanTel`.
15b. **5 dec (versie 1352952-0AB, review 5 dec punt 10, keuze B):** de regel Map? in Mappen heet voor de schermlezer "Map?, zonder map, kiezen" (of "…, gekozen"): eerst wat je ziet, dan wat het betekent (WCAG 2.5.3, label in de naam; eerder "Zonder map kiezen"). De logboekregel bij map verwijderen zegt "naar Map?".
15c. **5 dec (versie 1352952-0AC, review 5 dec punt 11, keuze A):** een eigen melding per oorzaak: Opslaan met een lege naam in het bewerkscherm zegt "Geef een naam." (zoals al bij map en lijst; de cursor gaat nog steeds naar het veld); zoekwoorden langer dan 200 tekens zeggen "Zoekwoorden hooguit 200 tekens." (`linkFout`; eerder de https-melding), in het bewerkscherm en bij map en lijst. Een adres zonder https houdt de https-melding.
15d. **5 dec (versie 1352952-0AD, review 5 dec punt 12, keuze B):** de vraag bij een kortere bewaartijd voor Gedaan telde alleen mappen met een kopie op dit apparaat (en kwam niet als hier niets was). Nu haalt de app online eerst alle mappen op (`alleMappenVoorTelling`, zoals de lokale backup; het keuzeveld zegt even "Bezig…") en telt dan over alle mappen (`alleModellen`); offline of niet alles binnen: "Minstens n …", en zonder iets hier toch de vraag ("Gedane acties in andere mappen …"). Langer bewaren gaat meteen. Hetzelfde voor Archief bijhouden (kleiner of Uit): dat telde alleen het Archief van de gekozen map, terwijl de instelling voor alle mappen geldt; met Uit verdween dan zonder telling het Archief van de andere mappen.
15e. **5 dec (versie 1352952-0AE, vorige review punt 11, keuze A):** kleine opruiming. Oude keuzes van eerdere versies (alleenSter, filtersKlein, vlakloos, filterloos, randloos, laptop, en nu ook actieveLijst, waarvan de lege stub in KEUZES weg is) staan in één lijst `OUDE_SLEUTELS` die bij het starten wordt weggehaald. De lokale backup leest de oude naam mapNaam niet meer. De regel "Archief n" onderaan Lijsten heet `archiefregel` (was `naaraankopen`, uit thuis). Inhoudsopgave bovenin het script naar de echte koppen. Op het scherm verandert niets (pixelvergelijking, ook onderaan Lijsten).
15f. **5 dec (versie 1352952-0AF, vorige review punt 12, keuze A):** de korte namen hernoemd: `bd` → `bewerkStand` (bewerkscherm), `cs` → `mapSchermStand` (map- en lijstscherm), `hm()` → `huidigModel()` (model van de gekozen map), ook in de testhaak, de tests en 95 DOM-mutaties. Met een acorn-script dat bereik kent (de lokale `cs = getComputedStyle(…)` in cursorOnder bleef staan); terug hernoemen geeft precies het oude script. `bdGewijzigd` houdt zijn naam.
15g. **5 dec (versie 1352952-0B0):** Archief hoort bij de gekozen map: de titelbalk toont daar, net als op Lijsten, de mapnaam (of Map?) in de kleur van de map, ook in de statusbalk; een tik gaat naar Mappen. Was "Doen" in leisteen, zoals Mappen en Instellingen (stamde uit de tijd dat Archief een venster vanuit Lijsten was).
15h. **5 dec (alleen tests, review 5 dec punt 4 / vorige review punt 7b):** de 1077 korte vaste wachttijden in de DOM-tests (`slaap(10…100)`) zijn `stil(n)`: minstens n ms, daarna wachten tot geen venster nog een korte timer (≤ 60 ms) of animatieframe heeft staan (drie keer achter elkaar), hooguit 2 s. De vensters houden daarvoor hun korte timers bij (tests/hulp-dom.cjs, alleen in de tests). Langere, bewuste wachttijden blijven `slaap`. Volledige run 967 goed in 15 min (was ongeveer 17). Onder belasting (3 rekenprocessen op 2 kernen) waren oud en nieuw op 25 Lijsten-delen allebei groen; het verschil zit in het ergste geval, dat zich toen niet voordeed. De ongeveer 580 losse evals zijn nog niet omgezet naar de testhaak.
15i. **5 dec (versie 1352952-0B1, tests):** de testhaak `window.__doen` is uitgebreid (41 namen: toestand en veelgebruikte functies) en geeft alles via getters, zodat een test die een functie vervangt (planSync, tekenDoen) dezelfde functie ziet als de app. 400 van de 683 `eval`'s in de DOM-tests zijn met een acorn-script omgezet naar `w.__doen.…`, ook die met stukjes uit de test erin ("kiesMap('" + huis + "')" → `kiesMap(huis)`). Er blijven 283 over: toewijzingen aan interne variabelen, functies vervangen, en namen die maar in een paar tests voorkomen (die horen niet in de testhaak). Volledige run 967 goed.
15j. **5 dec (versie 1352952-0B2, mockup akkoord):** zoeken in een lijstscherm vond alleen items in die lijst; "Zorgverzekering Myrthe" (in Lijst?) bleef onvindbaar in de lijst Myrthe. Nu staat er tijdens zoeken onder de treffers een grijs blok **Elders in <map>** met wat in andere lijsten en Lijst? past (acties volgens de sorteerknop, dan notities; geen gedane), met de lijst in de regel (Lijst? schuin en grijs, `metLijstLabel(…, true)`). Inklapbaar (`ls:elders`); een tik opent het bewerkscherm en je blijft in het lijstscherm; + voegt nog steeds toe in deze lijst. "Niets gevonden" alleen als ook elders niets past.
15k. **5 dec (versie 1352952-0B3):** in het lijstscherm geen lijstnaam meer achter de datum bij de items van die lijst zelf (stond er bij vastgezette items); in Elders blijft de lijst in de regel.
15l. **5 dec (alleen tests, review techniek punt 1, keuze B):** de lijst DELEN in mutaties-dom.py miste 44 van de 138 DOM-delen (o.a. veel sync- en basistests), zodat een mutatie die alleen daar gevangen wordt als "niet gevangen" telde. Aangevuld; 5zA4 (wacht een minuut) staat apart in TRAAG. mutaties-controle.py faalt nu als een DOM-deel in geen van beide staat.
15m. **5 dec (versie 1352952-0B4, review techniek punt 2, keuze A):** de browsertests zoals de jsdom-tests: 536 verwijzingen naar interne namen in test-opmaak.py gaan via `window.__doen` (acorn, per evaluate-string; namen die de test zelf toewijst of declareert blijven), de testhaak kreeg pasToe, leegModel, weergaveToepassen en logSluiten erbij. Nieuw pw_hulp.py: `KORT` (init-script dat korte timers en animatieframes bijhoudt) en `stil(pg, n)`; de 74 wachttijden tot 100 ms in de drie tests zijn `stil`. Langere wachttijden (150 ms en meer) en zeldzame interne namen blijven.
15n. **5 dec (versie 1352952-0B5, review techniek punt 3, keuze A):** de app houdt zelf bij of er een ronde gepland staat en hoeveel er lopen (`rondeGepland`, `rondeLoopt`; `synchroniseerNu` telt van begin tot eind, de inhoud staat in `synchroniseerNuDoe`), te lezen via de testhaak. tests/hulp-dom.cjs vervangt geen app-functies meer via eval; rust() leest die tellers. hulp-dom heeft geen eval meer; 3 evals in de tests kwamen nog in aanmerking, de overige 280 raken interne details (toewijzingen, functies vervangen, zeldzame namen). Volledige run 976 goed.
15o. **5 dec (versie 1352952-0B6, review techniek punt 4, keuze A):** de globale variabelen voor doen.json heten `centraalModel` en `centraalKopie` (waren `model` en `kopie`, naast 37 parameters `model` en de map `kopieen`). Hernoemd met een bereikbewust acorn-script (parameters, lokale declaraties en blokken tellen mee; 179 plekken); terug hernoemen geeft het oude script (op één verkorte eigenschap `{ model }` na, die uitgeschreven is). De testhaak houdt `model`, dus de tests via de haak veranderen niet; 20 evals in de tests en test-prestaties zijn mee hernoemd, 12 mutatie-ankers via de verschuiving omgezet. Volledige run 976 goed.
15p. **5 dec (versie 1352952-0B7, review techniek punt 5, keuze A):** iconen op één plek. De tabel `ICOON` bevat per icoon de tekening met plaatshouders (§ maat, ¤ hoofdkleur, ‡ lijndikte); `icoon(naam, { maat, kleur, dikte })` vult ze in, zonder opties precies het oude icoon. De 35 icoonconstanten, de 15 plekken die achteraf `width`/`height`/kleur vervingen, en drie losse kopieën (het kruis en twee witte vinkjes in meldingen en de kleurkeuze) gaan via de tabel; de tweede kalendertekening (`SEG_KAL`) verwijst naar `KAL`. Alle 58 icoonteksten zijn tekst voor tekst gelijk aan 0B6, de schermafbeeldingen ook (op de bekende ruis van één kleurniveau na). Blijven staan: de vaste iconen in de HTML (chevrons in Instellingen e.d.; die kunnen `icoon()` niet aanroepen) en de icoonfuncties met eigen opbouw (WOLK, INBOX, KLAPPIJL, OOG e.d.). Nieuwe kerntests: elke tabelregel heeft zijn plaatshouders en nergens wordt een icoon achteraf bewerkt; `icoon()` zelf (standaard, maat, kleur, dikte). Vijf nieuwe kernmutaties, alle rood.
15q. **5 dec (versie 1352952-0B8, review techniek punt 6, keuze C):** kleuren op één plek. Het palet staat in `:root`: 48 kleuren met een naam, in groepen (basis, grijzen en vlakken, signalen, filters, mapkleuren), plus kanalen voor doorzichtige tinten (`--accent-rgb` e.d.). Alle kleurcodes in de CSS zijn variabelen geworden; de vaste iconen in de HTML hebben `stroke="currentColor"` met een klasse `kl-…`. Het script heeft één tabel `KLEUR` (27 kleuren, zelfde namen als in `:root`); `ACCENT`, `KLEUR_HEX`, `DOEN_KLEUR`, `PRIO_KLEUR`, `LAAT_KLEUR` en `HERHAAL_KLEUR` verwijzen ernaar, en icoontekeningen noemen een vaste tweede kleur bij naam (`{wit}`, ingevuld door `icoon()`). Eén bewuste wijziging: het rood van de prullenbak en het veegvlak (`#B4232A`) is nu `--rood` (`#B42318`), met het oog niet te zien. De andere bijna-gelijke kleuren (grijzen, lichte vlakken, schaduwen) zijn niet samengevoegd. Controle: alle icoonteksten en kleurtabellen tekst voor tekst gelijk aan 0B7 (op de prullenbak na), schermafbeeldingen gelijk (op de prullenbak na). Nieuwe kerntest bewaakt: geen kleurcode buiten `:root` en `KLEUR`, `KLEUR` gelijk aan `:root`, geen dubbele kleur in het palet, kanalen kloppen, elke `var(--…)` bestaat. Zeven nieuwe kernmutaties, alle rood.
15r. **5 dec (versie 1352952-0B9, review techniek punt 7, keuze A):** "Toon meer" via één hulpfunctie `eersteRijen` (de eerste max rijen, en zijn er meer: de knop); de knop heeft een sleutel per blok. Twee fouten hersteld: in het lijstscherm deelden Acties, Notities en Elders één teller (Toon meer onder het ene blok liet ook de andere groeien) — nu `mapSchermStand.lijstMeer` met een teller per blok, leeg bij openen, Elders terug bij een andere zoektekst; en na een tik ging de focus naar de eerste Toon meer op de pagina, nu naar die van hetzelfde blok. Een tik tekent nog steeds het hele scherm opnieuw (bewust: één manier van tekenen). Nieuwe DOM-test 5zC2 (faalt 4× op de oude code), vijf DOM-mutaties, alle rood.
15s. **5 dec (versie 1352952-0BA, na mockup akkoord):** Instellingen, Weergave: "Rijen per keer" (keuzeveld zoals bij Bewaren) met 25 · 50 · 100 · 150 · 250, standaard 50, per apparaat (KEUZES `perKeer`). Geldt meteen voor alle lange lijsten; alle tellers gaan terug naar het nieuwe aantal (`meerTerug`, ook bij inlezen). De constante `PER` heet nu `perKeer` (bereikbewust hernoemd, rondreis gelijk). Gemeten (Lijsten, 600 acties, processor 4× trager): tekenen ±15 ms bij 50, ±29 ms bij 250; per blok, dus bij meerdere grote open lijsten meer. Nieuwe DOM-test 5zC3, vijf DOM-mutaties, alle rood.
15t. **5 dec (versie 1352952-0BB, review techniek punt 8, keuze A):** toestandsobjecten volledig gedeclareerd: `bewerkStand` (laden, laag, nieuwAan, nieuwGetikt, voorNieuw), `deel` (focus), `mapSchermStand` en `backupStand` (kopVol), met hun beginwaarde. Nieuwe kerntest: elk veld dat ergens een waarde krijgt (toekenning of `Object.assign`), staat in de declaratie van het object (alle `const` met kleine letter op het bovenste niveau). Drie kernmutaties, alle rood.
15u. **5 dec (versie 1352952-0BC, review techniek punt 9, keuze A, zorgvuldig):** `rondeBestand` opgeknipt zonder gedragswijziging: `teVersturenVoor` (welke handelingen voor dit bestand), `rondeVooraf` (de gevallen zonder ophalen), `klokTijdenCorrigeren`, `rondeUitrekenen`, `rondeGelezen`, `rondeSchrijven`, `rondeAfronden`, en `zelfdeTerugschrijven` (de twee klokmetingen, was dubbel). `rondeBestand` houdt alleen de volgorde, de pogingen en de vroege uitgangen. `verstuurbaar`/`nuVerstuurbaar` heten `aantalBekend`/`aantalNuTeVersturen` (ze geven een aantal). Werkwijze: eerst de 15 mutaties in deze code op de oude versie gedraaid (alle rood); na het opknippen elke oorspronkelijke regel teruggevonden (9 bewuste omzettingen), 5 ankers verplaatst, 7 nieuwe mutaties op de naden; alle 22 rood. Eén naad bleef eerst groen (na de klokmeting niet opnieuw ophalen: kost een botsing): nieuwe DOM-test 5zC4 (eerste wijziging op een apparaat met een klok 5 min voor: één meting, één schrijfactie, tijd gecorrigeerd). De test slaagt ook op de oude code (gedrag gelijk); hij legt het gedrag vast.
15v. **5 dec (versie 1352952-0BD, review techniek punt 10, keuze A):** twee hulpfuncties. `filterKleuren` kleurt alle filterknoppen (Lijsten, Standaard tonen, Archief): gekozen een vlak met wit icoon, anders het icoon in de filterkleur; het lege vlak in Archief komt nu uit de CSS. `vasteKop` bouwt de vaste koppen (Huidig, mapscherm Lijsten zonder sleutel, Acties en notities, zoeken met / en @, backupgroepen); `klapKop` en `lijstKop` blijven. Schermen gelijk (pixelvergelijking). Drie ankers verplaatst, zes nieuwe mutaties; drie bleven eerst groen (aantal, icoon en klasse van de vaste kop, wit icoon bij gekozen filter): nieuwe DOM-test 5zC5 vangt ze nu (slaagt ook op de oude code: gedrag gelijk).
15w. **5 dec (review techniek punt 11, keuze A; geen nieuwe versie, alleen de mutaties):** 41 mutatie-ankers herschreven: alleen code (geen commentaar) en minstens 25 tekens. Getoetst zonder testrun: per mutatie is het gemuteerde bestand teken voor teken gelijk aan dat van het oude anker (31), of gelijk op het commentaar na (10: de mutatie haalde een regel mét commentaar weg; nu alleen de code). De mutatiecontrole weigert voortaan ankers met `/*`, `*/` of `//` (behalve na `:` of `\`) en ankers korter dan 25 tekens; dat draait mee in de kerntests.
15x. **5 dec (versie 1352952-0BE, review techniek punt 12, keuze A):** namen. Het scherm Lijsten heet in het script niet meer "doen": `tekenDoen` → `tekenLijsten`, het toestandsobject `doen` → `lijstenStand`, `doenBlokken`/`doenBlok` → `lijstenBlokken`/`lijstenBlok`, `DOEN_FILTERS/PAD/KLEUR/KORT/LANG` → `FILTER_SOORTEN/PAD/KLEUR/KORT/LANG`, `doenBand` → `filterBand`, `inDoenFilter` → `inFilter`; `bdGewijzigd` → `bewerkGewijzigd`. Bereikbewust hernoemd (162 plekken, rondreis gelijk); testhaak, tests (215 regels) en mutatie-ankers mee. Opslagsleutels (`doenDicht`, `doenStandaard`) en schermkenmerken (`tab-doen` …) bewust gebleven. In commentaar: 20× "Doen" voor het scherm → "Lijsten", en de 24 verwijzingen naar thuis vervangen door een beschrijving die op zichzelf staat.
