# doen — bouwplan en bouwlog

Geschiedenis van de bouw: het oorspronkelijke bouwplan (stappen 0–13) en daarna per versie wat er veranderde en
waarom (12a–14w, …). De huidige stand staat in `ontwerp.md`; dit log zegt hoe het zo gekomen is. Nieuwe regels
komen onderaan, met dezelfde nummering. Verwijzingen als "§12ee" in de code of tests wijzen naar dit bestand.

---

## 12. Bouwplan (29 nov; elke stap apart voorleggen, pas uitvoeren na akkoord)

Per stap: de bijbehorende tests; vóór een push de volledige reeks plus de mutatietests; pushen alleen na "ja", nooit
force push; committen als `mv-systems <apps@mv-systems.invalid>`.

0. **Voorbereiding:** app-registratie "Doen" in de eigen Azure-tenant (persoonlijke Microsoft-accounts, platform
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
15y. **5 dec (versie 1352952-0BF, review techniek punt 13, keuze A):** `wegHids` (verstuurde of ingetrokken kenmerken, rechtstreeks in de opslag gezet) stond niet in `ALLE_SLEUTELS` en bleef na afmelden staan; nu wel. De afmeldtests (5z12, 5z20b) kijken niet meer naar de lijst maar naar alles wat er werkelijk in de opslag staat (moet leeg zijn); 5z12 verstuurt eerst een wijziging, zodat `wegHids` er staat (faalt op de oude code). Nieuwe kerntest: elke vaste sleutel die het script gebruikt (ook via `st.put`/`store.put`) staat in `ALLE_SLEUTELS`, `KEUZES`, `OUDE_SLEUTELS` of valt onder `kopie_…`. Twee mutaties, beide rood.
15z. **5 dec (versie 1352952-0C0, review techniek punt 14, keuze A):** commentaar zonder dagboek: bouwstappen ("stap 8"), reviewnummers ("Review 1.3", R7, …), "(was …)" en data als "sinds 2 dec" eruit of omgeschreven naar de huidige stand; "zoals vroeger" vervangen door wat de code doet. Voorbeelddata in uitleg en de stappen van de ronde (punt 9) blijven; de notitie-grens verwijst naar `NOTITIE_GEDAAN_VANAF`. Code ongewijzigd (zonder commentaar teken voor teken gelijk). De statusregel in `ontwerp.md` zet `update_cache_version.py` nu zelf (versie, formaat, datum); een kerntest controleert dat hij klopt.
16a. **5 dec (versie 1352952-0C1, review techniek punt 15, keuze A):** CSS opgeruimd. Dood (nergens gezet, uit thuis): `.item` met `.icoon`, `.aantal`, `.onbekend`, `.naam`, `.nieuw`, `.tekst`; `.soorten`; `.notitie .tag.tik`; uit gegroepeerde selectors alleen het `.item`-deel. Twaalf dubbele selectors samengevoegd op de plek van de eerste (met de waarden die al wonnen). Het hoekenblok ("hoeken op één plek", ook de tweede `:root`) blijft bewust apart. `!important` bij `.plusknop.uit` weg (de selector is al sterker); de andere drie zijn nodig. Bewijs: de berekende stijl van elk element (ook `::before`/`::after`) op 24 schermen en toestanden (telefoon en laptop, ook melding, ordenen, tabbalk uit, uitgeschakelde plusknop): 11.848 elementen, 0 verschillen. Twee kerntests (elke klasse wordt ergens gezet; geen selector dubbel, op het hoekenblok na) en twee kernmutaties, beide rood.
16b. **5 dec (versie 1352952-0C2, review techniek punt 16, keuze A):** drie tijdelijke resten van oudere versies weg: `OUDE_SLEUTELS` (7 oude instellingen die bij elke start werden gewist), in de stand van ingeklapte blokken `afgerond` → `gedaan` en het weglaten van `ster:`-sleutels, en afvinken met `voor` (de datum) uit een oude wachtrij. Met hun tests (3) en mutaties (7). Wat kan blijven staan in bestanden of in een ander venster staat nu bij elkaar in ontwerp.md §3 ("Oudere gegevens").
16c. **5 dec (review techniek punt 17, keuze A; geen nieuwe versie, alleen de tests):** `APP` betekent alleen nog welk bestand; een mutatieronde zet zelf `MUTATIE=1` (mutaties.py). Daardoor is de CSP-controle bij een oudere versie via `APP` weer streng, en horen de anker- en ontwerpcontrole alleen bij de eigen `doen.html`. Kerntests op brontekst nagelopen: 24 die een bewuste regel bewaken heten nu "regel: …"; vier lazen CSS als letterlijke tekst en lezen nu eigenschappen (`cssRegel`, volgorde en schrijfwijze maken niet uit; aangetoond met een andere volgorde: nieuw groen, oud rood); notitie-iconen en rondjes worden nu uitgevoerd (`iconenContext`) in plaats van hun tekst te lezen. Vijf nieuwe kernmutaties, alle rood.
16d. **5 dec (versie 1352952-0C3, donkere modus, ontwerp akkoord: vragen 1–6):** Instellingen, Weergave: Donker (Uit · Aan · Systeem · Op tijd · Zon, standaard Uit; per apparaat). Palet: rollen `--oppervlak`, `--accent-vlak`, `--accent2-vlak`, `--herhaal-aan` naast de lijnkleuren (in licht verwijzingen naar de oude kleuren: berekende stijl op 24 schermen gelijk); `:root.donker` met donkere waarden zoals de mockup; iconen uit het script omgezet met `[stroke=…]`/`[fill=…]`-regels (lijn licht, accentvlak donker); kleuren in `style` als variabele (`kleurVar`). Op tijd: twee tijdvelden met de tijdkiezer van het apparaat. Zon: zonsvergelijking (getoetst aan astral, binnen 3 min, ook zuidelijk en poolnacht), plaats uit de tijdzone (518 tijdzones en aliassen uit zone.tab/zone1970.tab/tzdata), verschuiving −60 … +60 min. Wisselen met één timer (hooguit 6 uur vooruit, opnieuw bij terugkomen), Systeem luistert naar het apparaat. Bij het starten Donker als eerste gelezen. Toegankelijkheid (axe) nu ook in donker: één contrastfout gevonden en opgelost (gekozen herhaalknop). Twee kerntests, DOM-test 5zC6, elf mutaties (alle rood).
16e. **5 dec (versie 1352952-0C4, na mockup akkoord, keuze B: alle vensters):** greepje bovenaan elk venster dat van onderen opkomt (zoals Thuis), op één plek (`greepjeAan`, vanuit `keuzeTonen`). Omlaag slepen: volgt de vinger, de achtergrond lichter; los na een derde van de hoogte of een snelle veeg (> 0,8 px/ms) dicht (zoals een tik op de achtergrond), anders terug. Omhoog slepen of tik: vol (tot 8 px onder de titelbalk), alleen als de inhoud niet past; vanuit vol omlaag eerst weer gewoon. Standaardhoogte ongewijzigd (zo hoog als de inhoud, hooguit 80%; leesvenster en Archief-venster al tot onder de titelbalk). Browsertoetsen in test-opmaak (12), DOM-test 5zC7, vier mutaties (alle rood).
16f. **5 dec (versie 1352952-0C5, keuze A):** vegen over de zoekbalk met de tabbalk in beeld wisselt alleen nog het filter, rondom (na Herhaal weer Alles en andersom), nooit een ander tabblad; dat gaat dan via de tabbalk. Archief: rondom langs zijn tijdfilters (via de knop, als bij een tik). Mappen: niets. Tijdens zoeken: niets. Zonder tabbalk ongewijzigd (zoals in de lijst, voorbij het laatste filter naar het volgende tabblad). `filterVegen(stap, rond)`, nieuw `archiefFilterVegen`. Test: browsercheck met echte aanraking in test-opmaak.py (faalt op 0C4).
16g. **6 dec (versie 1352952-0C6, akkoord):** donkere modus: het Leisteen-mapje en het volle lijsticoon in een Leisteen-map effen in het lichte accent (#9BBBDD), zoals de andere mapkleuren; voorheen donkere vulling met lichte rand (leek een randje). Licht ongewijzigd; de kleurstaal in het mapvenster blijft donker (wit vinkje). Test: browsercheck in test-toegankelijk.py (faalt op 0C5); kleurentest staat een klasse voor de omzetregel toe.
16h. **6 dec (versie 1352952-0C7, keuze A):** donkere modus: vensters van onderen beter zichtbaar. Nieuwe rollen `--venster`, `--venster-dim`, `--venster-rand`: in donker het venster `#1B222B` (zoals de kaarten, lichter dan de pagina), een dun licht randje boven (wit 14%) en 60% verduistering; in licht ongewijzigd (pagina-achtergrond, 35%, randje doorzichtig). Velden in het venster blijven herkenbaar aan hun rand. Test: browsercheck in test-toegankelijk.py (faalt op 0C6); contrast in donker blijft goed (axe). Daarnaast: DOM-test 5zAG (Op datum) faalde op zondag (Deze week loopt tot en met zondag en valt dan samen met vandaag; de naam gaat voor): de verwachting houdt daar nu rekening mee.
16i. **6 dec (versie 1352952-0C8, keuze A):** opstartscherm van Android: `background_color` in manifest.json van lichtgrijs (#F3F5F8) naar leisteen #334E68, de kopbalk en `theme_color`; geen lichte flits meer vóór de app (deel 1 van "opstarten in donker"). Test: kerntest manifest = accent = theme_color (faalt op 0C7). Android werkt het manifest van een geïnstalleerde app zelf bij (kan een dag duren).
16j. **6 dec (versie 1352952-0C9, keuze A):** opstarten in donker, deel 2: gemeten (4× tragere processor) eerste tekening na 136–168 ms, `domInteractive` na 160–192 ms, donker pas daarna (na het lezen uit IndexedDB): de eerste tekening was altijd licht. Nu een kopscript in `<head>` (670 tekens) dat uit localStorage `doen.donker` de stand van nu uitrekent (Aan, Systeem via matchMedia, Op tijd, Zon per datum; ook over middernacht) en `html.donker` zet; het grote script zet als eerste `klaar`, schrijft de kopie in `donkerToepassen` (`donkerKopie`, alleen bij verandering) en rekent de stand gewoon opnieuw uit. De oude beslissing bovenin de start (kvGet('donker') vooraf) vervalt. Gemeten: het eerste frame is nu donker, met de body nog onzichtbaar. Tests: kerntest kopscript = donkerNu voor alle standen, elke 10 min op vier dagen (ook zomertijd), systeem aan/uit, kapot = licht, en controle dat de proef echt donker én licht ziet; kerntest plaats/grootte/sleutel/klaar; regel localStorage aangescherpt (alleen deze sleutel, plus het opruimen van de oude proefsleutels); DOM-test 5zC8; mutaties "kopscript: alleen Aan / tijden omgedraaid / zon zonder verschuiving" (de laatste in `donkerKopie`, waar de verschuiving wordt verrekend). mutaties.py kopieert nu ook manifest.json (de manifesttest van 0C8 maakte anders elke mutatie rood).
16k. **6 dec (versie 1352952-0CA, review 1.1, keuze A):** Microsoft te druk (429/503): `graph()` leest `Retry-After` (seconden of datum, hooguit een uur; `wachtVanServer`) en zet `sync.drukTot`; `planSync` wacht altijd minstens `drukWacht()`, ook bij een eigen wijziging of "Nu synchroniseren"; na de ronde precies die tijd en dan vanzelf één ronde; wolkje "even wachten". Zonder (leesbare) `Retry-After` zoals een gewone fout. Of Graph de kop via CORS laat lezen is niet zeker; zo niet, dan blijft het gedrag als voorheen. Test: DOM-test 5zC9 (zonder wachtrij vanzelf een ronde na de wachttijd; met een eigen wijziging geen verzoek ervoor; zonder Retry-After meteen), faalt op 0C9; de gesimuleerde OneDrive kent `od.druk`. Vier DOM-mutaties "druk: …" worden gevangen (de eerste versie plande de ronde na het wachten met de gewone wachttijd van 10 s; de test ving dat).
16l. **6 dec (versie 1352952-0CB, review 1.2, keuze A):** een mapbestand dat weg is, kostte zolang de melding stond elke ronde 3 verzoeken (op id, op naam, de app-map). Nu onthouden in `sync.blijvend` (bestand → reden en de eTag van doen.json); `blijvendOverslaan` slaat het over zolang doen.json gelijk is en er voor die map niets te versturen is; de reden blijft de fout van de ronde (wolkje "niet gelukt", melding blijft). Weer proberen na "Nu synchroniseren", terugkomen in de app, een andere doen.json, of "Terugzetten vanaf dit apparaat". doen.json zelf wordt nooit overgeslagen. Test: DOM-test 5zCA (faalt op 0CA); vijf DOM-mutaties "blijvend: …" worden gevangen.
16m. **6 dec (versie 1352952-0CC, review 1.3, keuze A):** geen toegang meer halverwege een ronde: eerst `naRondeOpslaan` voor de bestanden die deze ronde al schreef (kopie en wachtrij), dan tekenen en stoppen. Voorheen bleef de opgeslagen kopie achter en ging het verstuurde nog een keer over de lijn ("verwerkt" ving het dubbele op). Test: DOM-test 5zCB (faalt op 0CB); DOM-mutatie "geen toegang: niets bewaard" wordt gevangen.
16n. **6 dec (versie 1352952-0CD, review 1.4, keuze A):** de klok meten schreef hetzelfde gegevensbestand nog eens (nieuwe versie in OneDrive, nieuwe eTag: elk ander apparaat haalde alles opnieuw op). Nu `klokMeten`: een klein eigen bestand `doen-klok.json` (apparaat en tijd) via `OPSLAG.meten`; uit het antwoord het klokverschil en de serverdag, bewaard bij de kopie (geen nieuwe eTag). Eén meting per ronde (`sync.gepeild`), ook voor een verdachte klok (voorheen kon het twee keer). Tests: DOM-tests 5zC4 en 5zBQ aangepast (één schrijfactie minder in doen.json, één naar doen-klok.json; drie echte botsingen i.p.v. "meting + drie"); falen op 0CC. DOM-mutatie "r9 meting zet geen kopie" opnieuw verankerd; nieuw "klok: verdacht meet nog een keer"; beide gevangen.
16o. **6 dec (versie 1352952-0CE, review 1.6, keuze A):** de dagbackup haalde voor elk bestand dat die dag voor het eerst werd geschreven de hele lijst van de app-map op. Nu `appMapLijst`: één keer per ronde (`sync.mapLijst`, leeg bij het begin van elke ronde; bij een fout opnieuw), de backup van zojuist erbij en wat weg is eruit. (Review 1.5, tijden op de seconde: bewust niet.) Test: DOM-test 5zCC (drie bestanden: één lijst, drie backups, opruimen per bestand klopt), faalt op 0CD; DOM-mutaties "maplijst: …" gevangen.
16p. **6 dec (versie 1352952-0CF, review 1.8, keuze B, indeling A, Backups-scherm A):** de lijst van de app-map stopte bij 999 (geen `nextLink`), wat vanaf zo'n 35 mappen het opruimen en Backups brak. Nu staan dagbackups per bestand in een eigen map: `backups/doen/` en `backups/<id>/` (ids hebben 5 tekens, dus nooit "doen"); bestandsnamen ongewijzigd, zodat zelf verhuizen alleen slepen is. `OPSLAG.lijst(appMap, pad)` (404 = leeg, met `folder`-kenmerk); de dagbackup schrijft in en ruimt op uit alleen zijn eigen map; `backupLijst` haalt `backups/` en dan elke map tegelijk op (één verzoek per map, alleen bij het openen) en neemt alleen bestanden die bij hun map horen. Daarmee vervalt de lijst per ronde van 0CE (elke map hoort nu bij één bestand). Losse backups in de app-map van vóór vandaag: de app ziet en ruimt ze niet meer; de gebruiker verhuist ze zelf. Gesimuleerde OneDrive kent nu mappen (kinderen van een pad, `od.lijstVan`). Test: DOM-test 5zCC herschreven (geen map: leeg zonder fout; elk bestand zijn eigen map; opruimen; los blijft; verkeerde map telt niet; Backups openen = 4 lijsten), faalt op 0CE; bestaande backuptests naar de nieuwe paden; DOM-mutaties "backupmap: …" en "stap 12" gevangen.
16q. **6 dec (versie 1352952-0D0, review 2.3, keuze A):** zoeken in alle mappen (`/`) bleef aan als je met de tekst nog in het veld naar een ander tabblad ging: elke ronde haalde dan alle mappen erbij. Nu stopt het bij het verlaten van Lijsten (`tabWisselen` → `alleZoekKlaar`); terug op Lijsten met de tekst nog in het veld start het weer. Test: DOM-test 5zCD (faalt op 0CF); DOM-mutatie gevangen.
16r. **6 dec (versie 1352952-0D1, review 3.2, keuze A na mockup):** knoppen bovenin in een vaste volgorde. Rechts in het leesvenster en het bewerkscherm: punaise, !, ↓, kruisje. Links het eigen icoon: in het leesvenster het oog met Nieuw ernaast (in `.leesplek`), in het bewerkscherm de wisselknop met Lezen ernaast (vóór de notitieknoppen; `margin-right:auto` op `#actieLees`). `actieMerkKnoppen` voegt in vóór `.kruis`/`#actieDicht`. Tests: DOM-test 5zCE (faalt op 0D0); DOM-test kop (5z84-deel) en drie opmaakchecks naar de nieuwe volgorde (falen op 0D0); DOM-mutaties "kopknoppen: …" gevangen.
16s. **6 dec (versie 1352952-0D2, review 3.3, keuze A):** de kleurstaal Leisteen in het mapvenster is in donker licht (#9BBBDD), zoals het mapje sinds 0C6, met een donker vinkje. De stalen krijgen hun kleur als variabele (`kleurVar`); nieuwe rol `--op-accent` (licht wit, donker de achtergrond) voor het vinkje op Leisteen. Test: browsercheck in test-toegankelijk.py (faalt op 0D1); contrast in donker goed (axe).
16t. **6 dec (versie 1352952-0D3, verzoek, na mockup):** blok Vastgezet op Lijsten: in de kop alleen de punaise (het woord "Vastgezet" alleen voor de schermlezer); in de regels van dat blok geen punaise meer (wel ! of ↓); elders (zoeken, andere blokken) blijft de punaise in de regel. `rijVoor`/`actieRij`/`notitieRij` krijgen `inVast` (ook in de geheugensleutel); een lege `.rijmerk` komt er niet meer in. Tests: drie DOM-checks in 5z73/5z99 naar de nieuwe stand (falen op 0D2); opmaakchecks: punaise op de plek van het lijsticoon, het woord niet in beeld; punaise en prioriteit onder elkaar gemeten tijdens zoeken. Ook een DOM-check uit 5z73 bijgewerkt die nog de oude plek van het oog (vóór 0D1) verwachtte. DOM-mutaties "vastgezet: …" gevangen.
16u. **6 dec (versie 1352952-0D4, na mockup):** rood in donker van zalmrood #F07167 naar #F04438 (duidelijker rood; contrast 4,3–4,8:1 op venster en pagina, ruim boven 3:1 voor iconen). Raakt alles wat `--rood` gebruikt (prullenbak e.d.); de ! van belangrijk heeft een eigen kleur. Licht ongewijzigd. Test: browsercheck in test-toegankelijk.py (faalt op 0D3); axe in donker goed. Leesvenster: het kruisje blijft naast het greepje (keuze A: muis, toetsenbord en schermlezer).
16v. **6 dec (versie 1352952-0D5, verzoek, na mockup; zonder lang indrukken):** het linkteken in een lijst opende te vaak per ongeluk de link. Nu opent een tik erop het leesvenster (daar staat de link): bij acties en notities het bestaande leesvenster, bij een map en een lijst een nieuw leesvenster `mapLijstLezen` (icoon in de mapkleur; ster, potloodje, kruisje; naam, notitie en link, aantallen open items). Naar links vegen op een map in Mappen en op een lijst in het mapscherm opent dat leesvenster ook (`VEEG_RIJ` en `veegActies` kennen `.maprij`; geen lang indrukken, geen vegen naar rechts). In de lijstkop op Lijsten opent het teken het leesvenster van die lijst. `heeftLink` bewaart geen link meer. Tests: DOM-test 5zCF (nieuw; faalt op 0D4) en 5zAF bijgewerkt (faalt op 0D4); elf DOM-mutaties (link en leesvenster) gevangen. Rode prullenbak: zie 16u.
16w. **6 dec (versie 1352952-0D6, verzoek, na mockup):** sorteermenu: eerst Op datum en A–Z, dan (lijn) Per lijst en Eén lijst, dan (lijn) Acties en Notities. De knop links in de zoekbalk houdt na ! of ↓ de lichtgrijze achtergrond van het vergrootglas (alleen het icoon wisselt); de kleuren `--prio-hoog-vlak`/`--prio-laag-vlak` vervallen (nergens meer gebruikt). Tests: DOM-checks in 5zB2 en de sorteerdelen (falen op 0D5); opmaakcheck achtergrond (faalt op 0D5); DOM-mutaties "sorteermenu: …" gevangen.
16x. **6 dec (versie 1352952-0D7, verzoek, keuze A):** dagbackups in één submap `backups` (zoals Thuis sinds 5 dec), in plaats van een map per bestand (0CF, nooit gepusht). De dagbackup schrijft `backups/<zelfde naam>`; bij 404 maakt de app de submap (`OPSLAG.mapMaken`: POST children, conflictBehavior=fail; 409 = bestond al) en probeert één keer opnieuw. Opruimen, het aantal en Backups kijken alleen in de submap en alleen naar het backuppatroon; `OPSLAG.lijst(appMap, sub)` (404 van de submap = leeg) volgt nu `@odata.nextLink` (hooguit 50 pagina's), zodat er geen grens van 999 is. Oude backups in de app-map: niet verplaatst, niet opgeruimd. `_voor_terugzetten` blijft in de app-map. Gesimuleerde OneDrive: submappen (`od.mappen`), POST children, PUT in een submap die er niet is = 404 (`od.putGeenMap`), pagina's (`od.pagina`). Tests: DOM-test 5zCC herschreven (geen submap; bestond al via 409; mapbackup; opruimen alleen in de submap; Backups alleen de submap; pagina's), faalt op 0D6; bestaande backuptests naar `backups/`; DOM-mutaties "backupmap: …" gevangen. Op voorstel van Thuis drie voorwaarden voor de pagina's: alleen een vervolg bij Microsoft (anders fout, het token gaat nergens anders heen); een mislukte vervolgpagina laat de hele lijst mislukken; hooguit 20 pagina's, daarna nog een vervolg = fout (geen halve lijst als volledig). Mock: `od.vervolgElders`, `od.paginaFout`. Ook een DOM-check die nog de oude plek van de notitieknoppen (vóór 0D1) verwachtte, bijgewerkt.
16y. **6 dec (versie 1352952-0D8):** (1, vergelijking met Thuis, keuze A) de dagbackup komt nu ná het schrijven, met de tekst van ervoor: tussen lezen en schrijven zit geen upload meer, dus minder kans op een botsing (412). Terugzetten blijft: eerst `_voor_terugzetten`, dan schrijven. (2, akkoord na mockup) in donker heeft elk gevuld mapicoon een licht randje, zoals de punaise; Leisteen is weer donker gevuld (de regel van 0C6 voor het mapje vervalt, het lijsticoon in een Leisteen-map blijft licht). Tests: DOM-test 5zCG (volgorde van de verzoeken; faalt op 0D7) en DOM-mutatie "dagbackup: weer vóór het schrijven"; twee browserchecks in test-toegankelijk.py (Leisteen en groen, licht ongewijzigd, leeg mapje zonder randje; falen op 0D7).
16z. **6 dec (versie 1352952-0D9, vergelijking met Thuis punt 2, keuze A):** mislukt een dagbackup (bv. OneDrive vol, 507), dan probeert de app het voor dat bestand een uur niet opnieuw (voorheen elke schrijfronde een extra upload van het hele bestand), en daarna met de tekst van de eerste poging van die dag (de echte stand van vóór het eerste schrijven). `backupWacht` (per bestand, alleen in het geheugen), `BACKUP_WACHT`. Test: DOM-test 5zCH (faalt op 0D8); mock `od.backupFout`; DOM-mutaties "dagbackup: …" gevangen.
17a. **6 dec (versie 1352952-0DA, vergelijking met Thuis punt 3, keuze A; review 4.1):** stil opnieuw aanmelden (aanmelding ouder dan 20 uur) gebeurde alleen bij een koude start; een telefoon houdt de app vaak dagen open. Nu telt terugkomen na minstens een uur op de achtergrond ook als starten (`verborgenSinds`, `STIL_NA_WEG`), met dezelfde voorwaarden (niets open, Microsoft bereikbaar, hooguit eens per half uur, niet binnen 12 uur na een mislukte poging). Test: DOM-check in 5z66 (10 min weg: niet; meer dan een uur: wel), faalt op 0D9; DOM-mutaties "stil: …" gevangen.
17b. **6 dec (versie 1352952-0DB, vergelijking met Thuis punt 4, keuze A):** foutcodes van OneDrive in gewone woorden met het nummer erachter (`FOUTCODE`, `codeTekst`): "OneDrive is vol (507)", "OneDrive vraagt om even te wachten (429)", "Het bestand is even in gebruik (423)", "OneDrive is even niet bereikbaar (500)", "Geen toegang (403)"; onbekend blijft "code 418". In het logboek, de fouttekst bij het wolkje en de meldingen; het wolkje zelf blijft kort. Test: DOM-test 5zCI (faalt op 0DA); DOM-mutatie gevangen.
17c. **6 dec (versie 1352952-0DC, vergelijking met Thuis punt 5, keuze A):** per ronde de kenmerken van een bestand met `$select=id,eTag,size,lastModifiedDateTime,@microsoft.graph.downloadUrl` (zoals Thuis), zo'n 70% kleiner per antwoord. Ontbreekt de downloadlink terwijl de inhoud nodig is, dan één keer zonder `$select` en de rest van de sessie zonder (`selectUit`): nooit slechter dan voorheen. Mock: met `$select` alleen een link als hij erin staat; `od.selectZonderLink` voor het oude meetresultaat. Test 5zCJ (3 controles, faalt op 0DB), 5z31 bijgewerkt; drie nieuwe mutaties, alle rood.
17d. **6 dec (versie 1352952-0DD, vergelijking met Thuis punt 6, keuze A):** de wachttijd die Microsoft bij "te druk" (429/503, `Retry-After`) meegeeft, geldt nu hooguit 10 minuten (`DRUK_MAX`) in plaats van een uur, zoals Thuis. Is het daarna nog druk, dan kost dat één extra verzoek met een nieuwe wachttijd. Test 5zCK (faalt op 0DC), mutatie rood.
17e. **6 dec (versie 1352952-0DE, review 3.4, keuze A):** de naam is ook in `index.html` (titel en link) en als kop van de README "Doen"; technische namen (repo, app-map `Apps/doen`, bestanden) blijven klein. Versie opgehoogd zodat de service worker de nieuwe index.html cachet. Kerntest (faalt op 0DD); kernmutaties kopiëren nu ook index.html en README.md.
17f. **6 dec (versie 1352952-0DF, vraag, keuze A):** de rechtermuisknop geeft nu ook op een map (Mappen) en een lijst (mapscherm) het menu, met alleen Lezen: het leesvenster, net als naar links vegen op de telefoon, ook zonder link. Een archiefregel opent al met een klik. Test 5zCL (faalt op 0DE); drie nieuwe mutaties en twee opnieuw verankerde, alle rood.
17g. **6 dec (versie 1352952-0E0, review 3.5 + verzoek "altijd 24 uur", na mockup):** eigen tijdveld `uu:mm` (`tijdVeld`, `tijdLezen`) in het Archief-venster en bij Donker op tijd, in plaats van het tijdveld van de browser (op een Engels toestel "08:00 AM", afgekapt). Cijfertoetsenbord, na vier cijfers de dubbele punt, netjes bij verlaten; een foute tijd rood (`aria-invalid`) en niet opgeslagen; bij Donker blijft dan de oude tijd. Geen klok/keuzelijst van de browser meer. CSS `.mveld.tijdveld` weg. Test 5zCM (faalt op 0DF), 5zC6 bijgewerkt; zeven mutaties (één opnieuw verankerd), alle rood.
17h. **6 dec (versie 1352952-0E1, verzoek "altijd Europese volgorde", keuze A na mockup):** de datum in het Archief-venster staat er zelf als dd-mm-jjjj (`.datumveld`, `csvDatum`), met het datumveld van de browser onzichtbaar erover: een tik opent de kalender van het toestel (met een muis via showPicker), zoals in het bewerkscherm. Op een Engels toestel stond er 12/05/2026. Test 5zCN (faalt op 0E0), test-opmaak meet nu het zichtbare veld; twee mutaties, rood.
17i. **6 dec (versie 1352952-0E2, melding):** naar links vegen op een map (Mappen) of een lijst (in een map) deed op de telefoon niets: die rijen hadden geen `touch-action:pan-y`, zodat de browser het horizontale vegen overnam (pointercancel). De DOM-test 5zCF stuurt zelf pointer-events en zag dat niet; nagebootst met echte aanraking (Playwright, CDP touch): vóór de fix niets, na de fix het leesvenster. Nu pan-y voor die rijen, ook bij Inzoomen. Kerntest: elke rij uit `VEEG_RIJ` heeft pan-y (faalt op 0E1); twee kernmutaties, rood.
17j. **6 dec (versie 1352952-0E3, tijdveld keuze B):** het eigen invulveld uit 0E0 (nooit gepusht) eruit. De tijd staat er zelf als uu:mm met het tijdveld van de browser onzichtbaar erover, zoals de datum sinds 0E1: in het Archief-venster (met een klokje, nieuw icoon `KLOK`) en bij Donker op tijd (weer zoals vóór 0E0). Een tik opent de klok van het toestel; die volgt de instelling van het toestel. `tijdVeld`/`tijdLezen` weg. Test 5zCM herschreven (faalt op 0E2), 5zC6 weer zoals vóór 0E0; mutaties opnieuw, alle rood.
17k. **6 dec (versie 1352952-0E4, verzoek, na mockup):** Instellingen: elk blok klapt in en uit (`data-klap`, `instKlapKlaarzetten`, `instKlappen`), per apparaat onthouden (keuze `instOpen`: de open blokken), standaard alles dicht. In de kop van Synchroniseren alles in- of uitklappen (`#instAllesKlappen`, iconen zoals op Lijsten). test-opmaak klapt voor het meten alles open. Test 5zCO; vier mutaties, rood.
17l. **6 dec (versie 1352952-0E5, verzoek):** de titel Synchroniseren kleurt mee in `tekenToestand`: rood bij opnieuw aanmelden, niet gelukt of geen toegang; oranje bij offline met wachtende wijzigingen; niet bij "even wachten" (429/503) of offline zonder wijzigingen. Tijdens een ronde blijft de kleur staan. Test 5zCP (faalt op 0E4); vier mutaties, rood.
17m. **6 dec (versie 1352952-0E6, verzoek, zoals Thuis):** Donker op tijd: een keuzelijst per half uur (`HALF_UUR`) in plaats van de klok van het toestel; de gekozen tijd in beeld, zonder de tijd van de andere regel. Een eerder gekozen tijd tussen de halve uren blijft staan en staat in de lijst. CSS `.mveld.tijdveld` weg. 5zC6 bijgewerkt (faalt op 0E5); vier mutaties, rood.
17n. **6 dec (versie 1352952-0E7, verzoek, na mockup):** Instellingen › Vegen (per apparaat, keuze `vegen`, `vegenLezen`, `VEGEN_KEUZES`/`VEGEN_STD`): drie groepen, standaard zoals voorheen. `veegActies` geeft per kant de handeling en het icoon (`rk`/`lk`); nieuw: Terugzetten (terugpijl) en Welke lijst? (lijsticoon) achter de regel; de kant (`nr`/`nl`) bepaalt de uitlijning, de handeling de kleur. Niets: die kant schuift niet. De rechtermuisknop houdt Lezen en Welke lijst? (`lijstKies`). Test 5zCQ (faalt op 0E6), 5zCO telt 8 blokken; zes nieuwe mutaties en vier opnieuw verankerd, alle rood.
17o. **6 dec (versie 1352952-0E8, verzoek):** Enter in de zoekbalk van Lijsten opent nog steeds het bovenste resultaat; is er geen resultaat, dan voegt Enter toe alsof je op + tikt (bij een zoekteken doet + zelf niets). 5zAQ bijgewerkt (faalt op 0E7); mutatie rood.
17p. **6 dec (versie 1352952-0E9, verzoek, keuze A na mockup):** de rechtermuisknop als alternatief voor vegen: eerst wat naar rechts en naar links vegen doen (`rijMenuKeuzes`; Niets niet, dubbel één keer; net afgevinkt: Terugzetten), bij een open item na een lijn Vastzetten/Losmaken, Belangrijk/Niet belangrijk, Onbelangrijk/Niet onbelangrijk (gevuld icoon als het aan staat). Ook in Gedaan en Archief (Verwijderen rood). Welke lijst? staat er alleen nog in als een veegrichting erop staat. Test 5zCR (faalt op 0E8); acht mutaties, rood.
17q. **6 dec (versie 1352952-0EA, verzoek, na mockup):** Welke lijst?: geen ster achter de namen onder Favorieten; in de bovenste inklapkop alles in- of uitklappen (`keuzeLijst` met `allesKlappen`; `keuzeUitklapper` met een knop wordt een div met het pijltje als eigen knop `.uitklappijl`). Test 5zCS (faalt op 0E9); vier mutaties, rood.
17r. **6 dec (versie 1352952-0EB, vraag, keuze A):** lokale backup terugzetten als OneDrive langdurig plat is. Nagebootst: met internet maar OneDrive plat mislukte terugzetten helemaal; op een nieuw apparaat offline kwamen mappen die het nog niet kende leeg terug. Nu: niet gekoppeld of offline → de bestaande offline-weg; online eerst `oneDriveBereikbaar()` (5xx, 429, 401 of netwerk = niet bereikbaar) → dan op dit apparaat met alleen een melding. `lokaalTerugOffline` neemt ook de mappen uit de mappenlijst van de backup mee. Test 5zCT (faalt op 0EA); vier mutaties, rood.
17s. **6 dec (versie 1352952-0EC, melding):** het linkteken staat overal 11 px na de naam (tot de tekening, zoals Nieuw en de ster) en even hoog: in Mappen en het mapscherm stond het 5 px na de naam, in de lijstkop op Lijsten 13. In de lijstkop staat het nu in de naam zelf, zodat het bij een naam over meer regels na de laatste regel komt (stond rechts van het hele blok). Een afgekapte naam (…) houdt een iets grotere ruimte: de browser zet het beletselteken na de laatste letter die past. test-toegankelijk meet het teken in Lijsten (ook een lange lijstnaam), Mappen en het mapscherm (faalt op 0EB).
17t. **6 dec (versie 1352952-0ED, keuze B):** een afgekapte naam met het linkteken: de app maakt de naam precies zo breed als de letters die passen plus "…" (`linkNaamPassen`, gemeten met een canvas, alleen bij regels met een link die afkappen; via `naamMetLink` één keer per getekende regel in een animatieframe, en opnieuw na een andere schermbreedte). De tekst zelf blijft heel (schermlezer, zoeken). Zwaarder dan alleen CSS, maar beperkt tot regels met een link. test-toegankelijk meet wat er na "…" leeg blijft (hooguit 2 px; was 11).
17u. **6 dec (versie 1352952-0EE, vergelijking met Thuis, keuze A):** linkteken, Nieuw-teken en ster 10 px na de naam (was 11), het linkteken midden op de regel (zoals Thuis, `vertical-align:-1px`; in een actieregel 2 px lager gezet). test-opmaak verwacht 10|10|10 (faalt op 0ED), test-toegankelijk 8 px tot het svg en midden ±1.
17v. **6 dec (versie 1352952-0EF, verzoek, keuze A na mockup):** de ster achter de kop Favorieten en ↓ achter de kop Overig, in Mappen, het mapscherm, Welke lijst? en Welke map?; de regels eronder zonder dat teken (`geenMerk` vervangt `geenSter`; `keuzeUitklapper` met `merk`). Een lijst of map staat alleen in Overig als hij zelf ↓ heeft. 5zAY en 5zCS bijgewerkt (faalt op 0EE), Welke map? erbij; vijf mutaties opnieuw verankerd en vijf nieuwe, rood (één, 'niet achter de lijstnaam in de regels', is in 5zAY niet meer te zien).
17w. **6 dec (versie 1352952-0F0, verzoek, keuze A na mockup):** rood in donker dieper: `--rood` #D92D20 voor vlakken, iconen en randen (veegvlak, prullenbak, rand van een rode knop; 3,3:1), en een eigen `--rood-tekst` #F04438 voor rode tekst (menu Verwijderen, Afmelden, te laat, titel Synchroniseren; 4,3:1). In licht is `--rood-tekst` gewoon `--rood`. test-toegankelijk: prullenbak #D92D20 (faalt op 0EF) en een rode knop met tekst #F04438 en rand #D92D20; twee mutaties opnieuw verankerd.
17x. **6 dec (versie 1352952-0F1, verzoek, keuze A):** zoeken na @: na een complete lijstnaam (de langste die past) of `?` is de rest een zoekterm in die lijst; tekst waarmee geen lijst begint zoekt in de hele map; begint er wel een lijst mee, dan blijft het kiezen (`atLijstZoek`). Zoeken in naam en notitie (`zoekerOok`, # op tags). "@Huis Tuin" toont nu alleen Tuin, niet ook Tuin achter. Test 5zCV (faalt op 0F0); vijf nieuwe mutaties en twee opnieuw verankerd, rood.
17y. **6 dec (versie 1352952-0F2, review technische schuld punt 1, keuze A):** één functie voor de knop "alles in- of uitklappen" (`allesKlapKnopMaken(allesOpen, zet, id)`, met `bijwerken()` voor een knop die blijft staan), gebruikt door Lijsten, Instellingen en de keuzelijsten; voorheen drie keer zelf gebouwd. Niets veranderd in beeld. Zes mutaties opnieuw verankerd en twee nieuwe in de gedeelde functie, alle rood (5z83, 5zCO, 5zCS, 5zAZ, 5zBG slagen).
17z. **6 dec (versie 1352952-0F3, review technische schuld punt 2, keuze A na mockup):** Terugzetten (Gedaan, net afgevinkt) heeft nu het icoon van Opnieuw (lijst met plusje), bij vegen en in het rechtermuismenu; het losse terugpijltje en de CSS-klasse `.vonder.terug` zijn weg (punt 2: niets meer dubbel). 5zCQ verwacht het icoon `opn` (faalt op 0F2); mutatie opnieuw verankerd, rood.
18a. **6 dec (versie 1352952-0F4, verzoek):** in het rechtermuismenu heet "Niet onbelangrijk" nu "Neutraal". 5zCR controleert het (faalt op 0F3).
18b. **6 dec (versie 1352952-0F5, review technische schuld punt 3, keuze A; ook punt 4):** `veegActies` geeft één vorm: `{ r, l: { doe, w, icoon, naam } | null, h, lezen, merk }` (`veegGebaar`); vegen, vasthouden, het rechtermuismenu en het linkteken lezen dezelfde namen en iconen. Een map of lijst: naar links Lezen (ook in het menu), zonder aparte tak in het menu. De dode voorwaarde `act.weg` bij vasthouden is weg (punt 4). Niets veranderd in beeld. Tests omgezet naar de nieuwe vorm; DOM-onderwerpen lijsten (361) en archief (104) slagen, test-opmaak en echte aanraking ook; elf mutaties opnieuw verankerd, alle rood.
18c. **6 dec (versie 1352952-0F6, verzoek, keuze A na mockup):** in het leesvenster van een map onderaan grijs de bestandsnaam in OneDrive (`doen_<code>.json`, icoon `BESTAND_IC`), met `user-select:all` zodat een tik hem in één keer selecteert. Niet bij een lijst. 5zCF bijgewerkt (faalt op 0F5); twee mutaties, rood.
18d. **6 dec (versie 1352952-0F7, review technische schuld punt 5, keuze A):** `lokaalTerugOffline` heet nu `lokaalTerugOpApparaat` (wordt sinds 0EB ook online gebruikt). Alleen de naam; kern, mutatiecontrole en 5zCT slagen.
18e. **6 dec (versie 1352952-0F8, review technische schuld punt 6, keuze A):** de ruimte tussen naam en teken in een actieregel is nu `--nmgap` (6 px); het linkteken en het Nieuw-teken halen hun marge daaruit (`calc(-2px - var(--nmgap))`), zodat het verband in de code staat. Niets veranderd in beeld (test-opmaak 10|10|10 en de linktekencontrole slagen). De kleurregel in de kerntests kent nu ook een maat die binnen één regel wordt gezet (geen kleur); de kleurmutaties blijven rood.
18f. **6 dec (versie 1352952-0F9, review technische schuld punt 7, keuze A):** `keuzeUitklapper` bouwt de kop van een deel op één manier: een blok met titel (met teken), aantal, eventueel de knop alles klappen, en het pijltje als eigen knop (`.uitklappijl`, aria-expanded); een tik op het blok klapt ook. Niets veranderd in beeld. Tests lezen aria-expanded en de draaiing nu op het pijltje; DOM-onderwerpen app, bewerken, mappen, lijsten-delen en de browsertests slagen; mutaties opnieuw verankerd en één nieuwe, rood.
18g. **6 dec (versie 1352952-0FA, verzoek, zoals Thuis):** een venster vegen kan nu ook aan de hele kop (niet op een knop, veld of link), niet alleen aan het greepje; omhoog in een venster dat niet groter kan, veert het een kwart mee, hooguit 16 px (`GREEP_VEER`), en terug. Gevonden en opgelost: na slepen gaf de browser een klik naast het venster, die het sloot; die klik telt nu niet (`sleepTot`). De kop selecteert geen tekst meer (anders begon de browser bij een tweede sleep zelf te slepen). test-opmaak: kop omhoog en omlaag (faalt op 0F9).
18h. **6 dec (testgereedschap, review technische schuld punt 8):** `doen-dom.cjs` kent `ONDERWERP=sync` (of `sync,mappen`) en `ONDERWERP=alles`: elk onderwerp in een eigen proces, na elkaar, met een overzicht van goed en fout per onderwerp. Een onbekend onderwerp geeft een fout (de oude versie negeerde `ONDERWERP` en draaide alles). Zonder `ONDERWERP` (CI) blijft het één proces, nu ook met het overzicht. Geen wijziging in de app. Eerste volledige run zo: 1112 goed; één fout was een test die van de klok afhing (Donker op tijd: rond 19 uur is Licht vanaf 21:00, dus ontbreekt 21:00 terecht in de lijst); die test kijkt nu naar de volgorde.
18i. **6 dec (versie 1352952-0FB, verzoek):** (1) Altijd een lijn onder de kop van een venster, zoals Thuis: in keuzelijsten en andere vensters onder de kop, in het leesvenster onder de naam (eerst alleen tijdens scrollen; die scroll-luisteraar is weg). Naam tot eerste regel nu 14 px met de lijn ertussen. test-opmaak (faalt op 0FA). (2) Fout: in het bewerkscherm van een herhalende actie die al eens was afgevinkt, ontbraken punaise, ! en ↓ (de toets keek naar `klaar` in plaats van `isGedaan`; bij een herhalende staat klaar op de laatste keer). Ook in het leesvenster vanuit het bewerkscherm. Test 5zCW (faalt op 0FA), mutatie erbij; mutatie 5zBO opnieuw verankerd.
18j. **6 dec (versie 1352952-0FC, keuze A):** de app ruimt bestanden van verwijderde mappen op. Bij de dagbackup van doen.json (één keer per dag): backups van mappen die niet in doen.json staan en waarvan het mapbestand weg is, volgens dezelfde regel (14 dagen, eerste van de maand over een jaar; een jaar na verwijderen is alles weg), en `_voor_terugzetten` van zo'n map als er geen backup meer van over is. Vangnet: ligt vandaag meer dan een maand na de nieuwste andere backup van doen.json, dan niets. In het logboek. Kost per dag één extra lijst van de app-map en één keer de tekst lezen die net bewaard is. Kerntest wezen en DOM-test 5zCX (falen op 0FB), vijf kernmutaties en twee DOM-mutaties.
18k. **6 dec (versie 1352952-0FD, verzoek):** Instellingen › Lijsten › Ster en ↓ achter de lijstnaam (KEUZE `lijstMerk`, per apparaat, standaard aan): op Lijsten in de kop van een lijstblok de ster (favoriet) of ↓ achter de naam, na het linkteken, 10 px ertussen; voor de schermlezer ", favoriet"/", Overig". Geen extra koppen, volgorde en inklappen blijven. Test 5zCY (faalt op 0FC), twee mutaties; 5z88 leest de lijstnaam nu zonder het teken.
18l. **6 dec (versie 1352952-0FE, verzoek):** punaise, ! en ↓ als knop (bewerkscherm, leesvenster; ook Nieuw) beter leesbaar: uit grijs (`--merk-uit`, licht #A3ABB6, donker #5B6573), aan in de eigen kleur; in donker de punaise licht gevuld (was donkerblauw op donker) en de ! effen (was tweekleurig: lichte rand, donkerrode vulling); ! iets groter en ↓ iets dunner, zodat ze even zwaar ogen. Alleen CSS op `.merkknop`; de regels in de lijsten blijven. test-opmaak (faalt op 0FD).
18m. **6 dec (versie 1352952-0FF, verzoek):** bij @ staat Map? bovenaan (stond onderaan), zoals Lijst? bij de lijsten. 5zAH aangepast (faalt op 0FE).
18n. **6 dec (versie 1352952-100, keuze A):** Instellingen › Vegen › Dubbelklik in elke groep (acties en notities, Gedaan, Archief), standaard Niets. Ingesteld: een klik op de regel wacht 250 ms (`DUBBEL_MS`); komt er een tweede, dan de handeling, anders gaat de klik alsnog door (bewerkscherm, archiefvenster). Zonder instelling geen vertraging. Rondje, blaadje, linkteken en het toetsenbord (klik zonder telling) blijven direct. Eén vangende klikluisteraar (capture) op het document. Test 5zCZ (faalt op 0FF), vijf mutaties; 5zCQ en drie mutaties opnieuw verankerd. In Chromium met een echte dubbelklik nagekeken.
18o. **6 dec (versie 1352952-101, keuze A):** bij @ toont het venster boven de balk ook mappen en lijsten waar de tekst ergens in de naam staat (`atTreffers`: begin, dan begin van een woord, dan elders; binnen een groep de gewone volgorde). Na "@Map tekst" die geen begin van een lijstnaam is: de lijsten waar hij in staat, behalve als een andere map zo begint ("@Werk B" → Werk BV). Het zoeken zelf blijft op het begin van de naam. Scrollen in dat venster kon al (nagekeken met aanraken, 25 mappen). 5zAH uitgebreid (faalt op 100), drie mutaties.
18p. **6 dec (versie 1352952-102, keuze A):** het rechtermuismenu toont ook wat vasthouden en dubbelklik doen (na naar rechts en naar links; Niets niet, een handeling maar één keer), zodat de muis alles kan wat een vinger kan. `veegActies` geeft daarvoor ook `hG` en `dG` (zelfde vorm als r en l). 5zCR uitgebreid (faalt op 101), één mutatie erbij, één opnieuw verankerd.
18q. **6 dec (testgereedschap, review technische schuld punt 9):** de verzonnen gegevens van test-toegankelijk staan als `VOORBEELD` in pw_hulp.py; de zeven opmaakcontroles die daar stonden (Leisteen-mapje, groen mapicoon, venster in donker, kleurstaal, prullenbak, rode knop, linkteken) staan nu in test-opmaak (`opmaak_voorbeeld`). test-toegankelijk doet alleen nog axe (22 schermen). Zelfde aantal controles, allemaal groen. Geen wijziging in de app.
18r. **6 dec (versie 1352952-103, review technische schuld punt 10):** één luisteraar voor een ander formaat (`formaatAnders` op window en visualViewport, hooguit één keer per beeldje) die de taken in vaste volgorde doet via `bijFormaat`: typen (met de taglijst), de kop, de merkknoppen van het bewerkscherm (valt af als het scherm weg is), de breedte (knoppen opnieuw meten, linkteken). Was zeven luisteraars. Kerntest (telt de luisteraars; faalt op 102) en test-opmaak: andere hoogte en breedte (taglijst lager, lange mapnaam krap).
18s. **6 dec (testgereedschap, review technische schuld punt 11):** `update_cache_version.py` controleert eerst het versiestempel: met een letter na F zegt het "Versie 0DG: alleen 0-9 en A-F (hexadecimaal). Na 1352952-0DF komt 1352952-0E0. Er is niets gewijzigd." (de volgende versie uit de laatste commit) en stopt vóór er iets verandert (eerst werd sw-doen.js al opgehoogd). Kerntest in een tijdelijke map (faalt op het oude script).
18t. **6 dec (versie 1352952-104, gemeld door de gebruiker):** in Archief werd een notitie met meer regels te vroeg afgekapt: de regel was zo smal als de naam (de rij is een kolom met `align-items:flex-start`, en het afkappen op één regel nam de breedte van het blok over). Nu `align-self:stretch`: zo breed als de rij. In Lijsten speelde het niet. test-opmaak (faalt op 103).
18u. **6 dec (review technische schuld punt 13):** in het mapscherm de regel weg die een ster of ↓ achter een lijstnaam zette als de blokkop dat teken niet had: sinds 0EF staat elke lijst in het blok van zijn teken, dus deed hij nooit iets; de twee mutaties erop ook weg. Gevonden en hersteld: de test van het rechtermuismenu in 5zAX verwachtte nog het menu van vóór 102 (nu met Welke lijst?, van vasthouden). Lijsten en mappen helemaal groen.
18v. **6 dec (versie 1352952-105, gemeld door de gebruiker):** bij gisteren, vandaag en morgen ontbrak de weekdag ("Vandaag 6 dec"); nu "Vandaag zo 6 dec" (`dagTekst`, lange vorm). Geldt overal waar die vorm staat: de regels in Lijsten als het past, de koppen in Archief, het leesvenster. Kort blijft "vandaag"; de kop van Backups had de weekdag al. 5z48 (faalt op 104).
18w. **6 dec (versie 1352952-106, verzoek):** Instellingen › Lijsten › Linkteken opent de link (KEUZE `linkOpent`, per apparaat, standaard uit). Aan: een tik op het linkteken (actie, notitie, map, lijst, lijstkop) opent de link zelf in plaats van het leesvenster; handig op de laptop. `heeftLink` krijgt de link mee. Test 5zD0 (faalt op 105), twee mutaties; vier mutaties opnieuw verankerd.
18x. **6 dec (review technische schuld punt 14):** ontwerp.md §5.6 noemt nu de afstand van de tekens achter een naam (10 px, midden op de regel, ook na een afgekapte naam), die stond alleen in de bouwlog en de tests.
18y. **6 dec (versie 1352952-107, keuze A):** de regel Archief onderaan Lijsten staat er alleen nog als er geen andere gewone weg naar Archief is (tabbalk uit en geen archiefdoosje in de titelbalk); met de tabbalk (standaard) is hij weg. De schakelaars Tabbalk en Archief in de titelbalk tekenen Lijsten opnieuw. 5zAE (faalt op 106) en de tests die de regel gebruikten (zetten de tabbalk uit), test-opmaak idem; twee mutaties erbij.
18z. **6 dec (versie 1352952-108, gemeld door de gebruiker):** het scherm sprong een paar pixels bij wisselen tussen Lijsten en Archief: de filterknoppen in Archief waren 36 px (Lijsten 40) en stonden 4 px hoger. Nu 40 px, en de kop van Archief zet de filters en het eerste blok op dezelfde hoogte als Lijsten. test-opmaak (faalt op 107: [72,36],120 tegen [74,40],126).
18aa. **6 dec (versie 1352952-109, keuze A):** Opnieuw uit Archief zet een actie in Nieuw (met lijst, notitie en link van toen, zonder datum) en springt erheen (`naarNieuw`: Lijsten, blok Nieuw, oplichten); de Archief-regel blijft. Een exemplaar in Gedaan gaat terug naar Nieuw (klaar, datum leeg, nieuw=1; Ongedaan zet alles terug). Een notitie komt zoals voorheen open in zijn lijst. Melding "… staat weer in Nieuw". 5z11 (faalt op 108), twee mutaties erbij, één opnieuw verankerd.
18ab. **6 dec (tests bij de push):** de volledige reeks vond drie tests die nog "vandaag 6 dec" zonder weekdag verwachtten (gevolg van 105): twee in 5m en de vastgelegde datumvormen (5zBN). datumvormen.json opnieuw vastgelegd; nagekeken dat de 60 verschillen alleen de weekdag na gisteren/vandaag/morgen zijn. Volledige reeks daarna groen (sync 165, gegevens 67, archief 105, mappen 222, lijsten 378, bewerken 110, app 85).
18ac. **6 dec (versie 1352952-10A, keuze A):** het archiefveld `volledig` weg: werd geschreven maar nergens gelezen. Niet meer in SCHEMA, niet meer geschreven; bij het lezen vervalt het (`VELDEN_WEG`, anders bleef het als onbekend veld bewaard), dus bij de volgende keer schrijven is het uit het bestand. Geen nieuw formaat (een regel zonder dit veld kon altijd al gelezen worden). Kerntest (faalt op 109), één kernmutatie erbij, drie opnieuw verankerd.
18ad. **6 dec (test na 10A):** 5z31 controleerde nog `volledig === '1'` op een nieuwe Archief-regel; nu: de regel heeft de goede tijd en geen `volledig` meer. (Bij 10A alleen het onderwerp archief gedraaid, niet sync.)
18ae. **6 dec (versie 1352952-10B, review technische schuld punt 12):** `terugzetten` (78 regels) opgesplitst in stappen zonder gedragsverandering: `terugLezen`, `terugMapOpnieuw`, `terugControle`, `terugMappenHouden`, `terugBewaren`, `terugSchrijven`; dezelfde meldingen, dezelfde volgorde van netwerkverzoeken en bijwerkingen (het houden van de mappen staat nu na de controle; dat raakt alleen de backup, die bij een geweigerde controle niet gebruikt wordt). Bij het opsplitsen bleek dat de meeste weigeringen van terugzetten niet getest werden; nieuwe test 5zD1 (ander bestand, nieuwer formaat, wachtrij, gelukt met dagbackup, stand van ervoor, opruimpauze en onthouden, tweede poging, botsing) en elf mutaties op de stappen, alle gevangen. 5zD1 slaagt ook op 10A (zelfde gedrag).
18af. **6 dec (versie 1352952-10C, gemeld door de gebruiker):** bij @ ging na het kiezen van een lijst het toetsenbord dicht, terwijl je (sinds 0F1) een zoekterm erachter typt. Nu komt er een spatie achter de lijst (of Lijst?) en blijft het vak de focus houden. 5zAH (faalt op 10B), één mutatie.
18ag. **6 dec (onafhankelijke review van punt 12):** een aparte reviewer vergeleek oud en nieuw terugzetten regel voor regel: geen gedragsverschil in de praktijk. Eén theoretisch verschil: mappen houden staat nu na de controle; alleen bij een exception in `mappenVangnet` (vangt zijn eigen fouten al af) met tegelijk een verdachte klok zou de melding anders zijn, de uitkomst niet. Verwerkt: 5zD1 uitgebreid met de weigeringen die nog nergens getest waren (backup onleesbaar, tijdens een synchronisatie, de stand van ervoor niet te bewaren: niets geschreven, schrijven mislukt met code, een fout onderweg: niet meer bezig daarna) en een controle die altijd waar was rechtgezet; de nep-OneDrive laat `weigerPut` ook gelden voor schrijven op naam; twee mutaties erbij (verder na mislukt bewaren, bezig blijft hangen), alle gevangen. 5zAH: ook Map? houdt het toetsenbord open (bewust, zoals een lijst). 5zD1 is een karakterisatietest: hij slaagt ook op de oude code, zoals bij een herschrijving hoort.
18ah. **7 dec (versie 1352952-10D, verzoek, na mockup):** kleuren. In donker de ! zo rood als de prullenbak (`--prio-hoog` #D92D20, was #F07A7A). De datumregel: te laat de tekst in de kleur van de ! (licht #C62828; donker #F04438, zoals voorheen, keuze A), het icoon blijft; vandaag, of vandaag de laatste dag van de periode (de zondag van een week, het eind van een maand), de tekst groen (`--vandaag`: het groen dat Herhaal had, #2F7D32 / #6CC070); Herhaal wordt paars (`--filter-herhaal` #7B3FB0 / #B794F6: filterknoppen, icoon en het stukje "⟳ wk" in de datumregel, klasse `herhaalt`). Test 5zD2 (faalt op 10C), 5zAU bijgewerkt; drie mutaties erbij, twee opnieuw verankerd. Contrast (axe) in licht en donker goed.
18ai. **7 dec (versie 1352952-10E, verzoek):** ook het zoekveld van Archief (`logZoek`) en dat van Welke lijst? in het bewerkscherm (`lzZoek`) zijn type=search, zodat Chrome op Android er geen balk met sleutel en betaalkaart boven het toetsenbord zet (zoals Lijsten en Mappen sinds 055). 5zBH controleert alle zoekvelden (faalt op 10D). De velden Naam en Link in Map/Lijst bewerken en Link in het bewerkscherm zijn nog type=text.
18aj. **7 dec (versie 1352952-10F, verzoek, keuzes A/A):** zoektekens. Pure `zoekTekens`/`zoekTekenErbij` (kern getest): / * ^ ! - vooraan, combineerbaar. Menu: ★ Favoriete mappen, /, 📌 Vastgezet, !, ↓ (teken -), @, #; Mappen: ★ en #; map- en lijstscherm: ^ ! - #. ! en ↓ waren een aan-uitknop op de plek van het vergrootglas (per apparaat bewaard): nu tekens in het vak (KEUZE zoekPrio weg; `zoekStand(vak)` zet zoekPrio/zoekVast per scherm; `prioPast` kijkt naar prio en vastgezet). * zoekt zoals / maar alleen in de favoriete mappen; zonder tekst of met een filter toont het wat open is en past. Toevoegen met ^ ! - zet vastgezet/belangrijk/onbelangrijk; met / of * niets. Tags werken achter de tekens (^#werk). Alleen tekens in het vak: links blijft het menu. Archief telt niet mee bij ^ ! - (heeft die eigenschappen niet). Tests: kern (2), 5zD3 (faalt op 10E), 5zAD/5zAI/5zAH herschreven; mutaties: 5 nieuw, 10 opnieuw verankerd, alle gevangen.
18ak. **7 dec (versie 1352952-110, verzoek):** in het zoekmenu / boven *; / en * tellen alleen als eerste teken ("^/melk" zoekt naar "/melk" in de vastgezette). Kern- en DOM-tests bijgewerkt (falen op 10F), één kernmutatie erbij (gevangen).
18al. **7 dec (versie 1352952-111, review technische schuld 7 dec, punt 1):** het zoekfilter (^ ! -) is geen gedeelde toestand meer (zoekPrio, zoekVast, zoekStand weg): filterPast(u, x) en filterAan(u) krijgen het filter mee, mapFilter() leest het vak van het map- en lijstscherm, Lijsten en Alle mappen gebruiken hun eigen tk. Geen gedragsverandering, dus geen test die faalt op 110; de bestaande tests (kern, DOM lijsten en mappen) blijven groen en 10 mutaties zijn opnieuw verankerd en gevangen.
18am. **7 dec (versie 1352952-112, ontwerp: A, A, A, A, A):** Gedaan als één logboek. Het tabblad Archief heet **Gedaan** (vinkje) en toont per dag de gedane items van de map (nog terug te zetten) en de gearchiveerde regels samen (`gedaanRegels`: een gedaan item in de vorm van een archiefregel, `archiefVelden`); ze zien er gelijk uit. Lijsten heeft geen blok Gedaan meer (ook geen archiefknop, `gedaanNaarArchief` weg); tijdens zoeken onderaan **In Gedaan n** (op naam, naar het tabblad met de zoektekst), bij zoeken in alle mappen per map in plaats van "In Archief n" en zonder de gedane in de lijst. Het venster: naam, datum en tijd te wijzigen (bij een gedaan item `naam` en `klaar`), prullenbak, en **Terugzetten** (nog niet gearchiveerd: weer open zoals het was) of **Opnieuw**. Vegen: één groep In Gedaan (Terug · Leesvenster · Verwijderen · Niets; standaard rechts Terug, links Verwijderen), ook voor gedane items in het map- en lijstscherm; oude instellingen omgezet (Naar Archief wordt Terug, de oude standaard de nieuwe). Instellingen: **Gedaan bijhouden** (was Archief bijhouden), **Terugzetten kan** (was Gedaan naar Archief na; korter met archief aan zonder vraag: niets verdwijnt), **Gedaan in de titelbalk**. Opslag ongewijzigd. Klapknop zonder uitzondering voor Gedaan. Kost: het logboek voegt bij het tekenen de gedane items en het archief van één map samen (honderden), alleen open dagen worden opgebouwd. DOM-test 5zD4 (faalt op 111), tests van Archief, Gedaan, vegen en klappen herschreven (testhulp `archiveer`), 18 DOM-mutaties vervallen, 12 opnieuw verankerd, 11 nieuw. test-opmaak: archiveren via de testhulp, de knopcontrole nu op het vinkje in Huidig, en twee oude gebreken hersteld (de zoekbalkcontrole gebruikte prioZetten, weg sinds 10F; een tik op een vaste plek raakte nu een map). test-prestaties: alleen de bekende ruis in synchroniseren/lezen (ook op 111).
18an. **7 dec (versie 1352952-113, verzoek, keuze B):** (1) Instelling Lijsten › **Linkteken**: Volgen · Leesvenster · Uit (keuzelijst, per apparaat, standaard Uit; was de schakelaar "Linkteken opent de link", aan wordt Volgen). Uit: het teken blijft zichtbaar en een tik doet wat de regel doet. (2) Zoeken in Gedaan (de balk, "In Gedaan n" op Lijsten en bij zoeken in alle mappen) ook in de notitie, niet alleen de naam. DOM-tests 5zD0 (herschreven) en 5zD4 (uitgebreid) falen op 112; 5zAF en 5zCF zetten Leesvenster; vijf DOM-mutaties (gevangen).
18ao. **7 dec (versie 1352952-114, verzoek):** **Ctrl+Enter** (Cmd+Enter op een Mac) drukt op Opslaan in het bewerkscherm (ook vanuit de notitie, waar Enter een nieuwe regel blijft), het Gedaan-venster en map of lijst bewerken; niet in een vraag en niet met een keuzelijst boven het bewerkscherm. Eén keydown-luisteraar (capture). DOM-test 5zD5 (faalt op 113), vier DOM-mutaties (gevangen).
18ap. **7 dec (versie 1352952-115, verzoek: de knop toont de huidige stand):** Weergave › **Per lijst / Eén lijst in de titelbalk** (per apparaat, standaard uit): een knop links van het Gedaan-vinkje met het icoon van de huidige stand (zoals in het sorteermenu); een tik wisselt (`sorteerKiezen`). Alleen op Lijsten met een map (zonder map of op een ander tabblad niets te kiezen). DOM-test 5zD6 (faalt op 114), vijf DOM-mutaties (gevangen).
18aq. **7 dec (versie 1352952-116, verzoek):** Gedaan weer met het archiefdoosje (tabblad, titelbalk, kop Huidig, de kop van Gedaan en het venster); het vinkje in een rondje is het app-icoon. DOM-tests 5zB8 en 5zD4 kijken naar het gevulde doosje (falen op 115).
18ar. **7 dec (versie 1352952-117, keuze B):** in Gedaan krijgt een regel die nog terug kan (bron item) rechts een grijs Terugzetten-icoon (het icoon van Opnieuw, 22 px, tikvlak 44 px, op de plek van punaise en ! in Lijsten); een tik zet meteen terug, de rest van de regel opent het venster. Geen knop in de knop: het icoon is voor de schermlezer verborgen, met het toetsenbord gaat het via het venster. Gearchiveerde regels zonder icoon. DOM-test 5zD4 uitgebreid (faalt op 116), twee DOM-mutaties (gevangen).
18as. **7 dec (versie 1352952-118, review technische schuld 7 dec, punt 2, keuze A):** resten van de oude aan-uitknop voor ! en ↓ weg: `linksKnop` zet geen klassen `prio-hoog`/`prio-laag` meer, krijgt alleen nog de tik van het zoekmenu (`menuTik`; `rust.stand` en `MENU_RUST` weg), en het losse CSS-commentaar over het prioriteitsfilter is weg. Geen gedragsverandering, dus geen test die faalt op 117; kern- en DOM-tests (lijsten, mappen) groen, DOM-mutatie 'mapknop: geen menu' opnieuw verankerd en een nieuwe (aria-haspopup), allebei gevangen.
18at. **7 dec (versie 1352952-119, review technische schuld 7 dec, punt 3, keuze A):** de zoektekens als tekst op één plek: `tekensTekst(u)` (/ of *, dan ^, dan ! of -), gebruikt door `zoekTekens` (u.teken) en `zoekTekenErbij`. Geen gedragsverandering; kerntests en DOM-test 5zD3 groen, twee kernmutaties (gevangen).
18au. **7 dec (versie 1352952-120, review technische schuld 7 dec, punt 4, keuze A):** `veegActies` geeft elk gebaar in één vorm: r, l, h en d allemaal `{ doe, w, icoon, naam }` of null (hG en dG weg); vasthouden en dubbelklik roepen `.doe()` aan, het rechtermuismenu loopt over [r, l, h, d]. Geen gedragsverandering; DOM-onderwerpen lijsten, archief en mappen groen; twee DOM-mutaties opnieuw verankerd en één nieuwe (vasthouden), gevangen.
18av. **7 dec (versie 1352952-121, review technische schuld 7 dec, punt 5, keuze A):** het klokvangnet (31 dagen na de nieuwste andere backup) op één plek: `backupsWeg` en `wezenWeg` gebruiken `klokVerdacht`, dat de ronde al had (geen nieuw hulpje nodig). Geen gedragsverandering; kerntest op de grens erbij (3 dec wel, 4 dec niet), DOM-onderwerp gegevens groen; kernmutatie 'wezen: geen vangnet' opnieuw verankerd, twee nieuwe (backups zonder vangnet, grens 62 dagen), alle gevangen.
18aw. **7 dec (versie 1352952-122, review technische schuld 7 dec, punt 6, keuze A):** CSS-opmerking "knoppen bovenaan, ook bij een titel van meer regels" bij de regel waar hij hoort (`#keuze .kop`), niet meer achter die van het leesvenster. Alleen commentaar; check_app en kerntests groen.
18ax. **7 dec (review technische schuld 7 dec, punt 7, keuze A; alleen tests):** testhulp `zetKeuze(w, naam, waarde)` in tests/hulp-dom.cjs: zet een instelling via `KEUZES` (de bewaarde vorm, zoals bij het starten), bewaart hem en tekent opnieuw; een onbekende naam geeft een fout. De tests die instellingen rechtstreeks zetten (tabbalk, titelArchief, linkTeken, openMet, sorteerDatum, platLijst, vegen) gebruiken hem nu. Interne toestand die geen instelling is (gekozen, sync, lijstenStand, bewerkStand) blijft zoals het was. App ongewijzigd; volledige DOM-reeks groen.
18ay. **7 dec (review technische schuld 7 dec, punt 8, keuze A; alleen tests):** de nep-OneDrive controleert `weigerPut` op één plek, vóór de splitsing naar schrijven op naam of op id (was twee keer). DOM-onderwerpen gegevens en mappen groen; de 17 mutaties van terugzetten (review 12) opnieuw gedraaid, alle gevangen (5zA4 met zijn eigen trage deel). Daarmee is de review technische schuld van 7 dec af.
18az. **7 dec (versie 1352952-123, ontwerp: A, A):** zonder lijst en zonder map alleen het icoon met stippellijn (zoals de punaise bij Vastgezet): de kop van het blok zonder lijst op Lijsten, de lijstkeus in de invoerbalk, de titelbalk zonder map (wit mapje met stippellijn), het Map-veld in het bewerkscherm en de kop zonder map bij zoeken in alle mappen; de naam ("Zonder lijst", "Zonder map") voor de schermlezer. `MAP_GEEN` heeft nu ook een stippellijn (ook in keuzelijsten, waar "Map?" als tekst blijft). Meldingen, export en keuzelijsten houden de tekst. DOM-tests aangepast (falen op 122), volledige DOM-reeks groen.
18ba. **7 dec (versie 1352952-124, keuze D):** de kop van Nieuw toont alleen een gevuld bakje met een witte lijn (`INBOX_VOL`, 24 px, zoals de gevulde punaise bij Vastgezet; in donker het accentvlak), zonder het woord; "Nieuw" voor de schermlezer. `INBOX_IC` (lijn) weg. DOM-tests 5zB3 en 5zBP (faalt op 123), drie DOM-mutaties (gevangen).
18bb. **7 dec (versie 1352952-125, verzoek):** Terugzetten uit Gedaan (venster, icoon, vegen) geeft geen melding meer maar springt naar het item op Lijsten (filter en blok zoals bij toevoegen, de regel licht op; een gedane kopie: de herhalende). Gedeeld met toevoegen via `itemTonen`. Opnieuw springt al naar Nieuw. DOM-test 5zD4 aangepast (faalt op 124); op verzoek geen uitgebreide testreeks.
18bc. **7 dec (versie 1352952-126, verzoek):** licht/donker snel wisselen: Weergave › **Licht / donker in de titelbalk** (per apparaat, standaard uit; knop links van het Gedaan-doosje, het icoon toont de huidige stand: zon of maan) en als laatste keuze **Donker** (vinkvak) in het sorteermenu. Een tik zet Donker op Aan of Uit (een stand Op tijd, Zon of Systeem vervalt dan). DOM-test 5zD7 (faalt op 125), volgorde-test Weergave bijgewerkt; DOM-mutatie van het sorteermenu opnieuw verankerd. Op verzoek geen uitgebreide testreeks.
18bd. **7 dec (versie 1352952-127, verzoek):** het label van de instelling Ster en ↓ achter de lijstnaam toont de ster en ↓ als icoon (zoals achter de lijstnaam); de tekst voor de schermlezer.
18be. **7 dec (versie 1352952-128, verzoek: suggestie gebouwd):** Instellingen › Vegen › **Filterknoppen** (per apparaat): Dubbeltik (op het gekozen filter) en Vasthouden (op een filterknop), elk Op datum / A–Z · Per lijst / Eén lijst · Licht / donker · Niets; standaard zoals het was (dubbeltik Op datum / A–Z, vasthouden Per lijst / Eén lijst). DOM-test 5zD8 (faalt op 127); 5zCQ, 5zAG, 5zD6 bijgewerkt (een derde groep in Vegen, de knop licht/donker in de titelbalk); drie DOM-mutaties opnieuw verankerd. Op verzoek geen uitgebreide testreeks.
18bf. **7 dec (versie 1352952-129, keuze A):** Instellingen › Vegen › **Mappen en lijsten** (een map op Mappen, een lijst in het mapscherm): naar rechts, naar links, vasthouden en dubbelklik, elk Leesvenster · Bewerken · Favoriet (ster aan/uit) · Niets; standaard zoals het was (links Leesvenster, de rest Niets). Het rechtermuismenu volgt dit ("Lezen" blijft zo heten); dubbelklik werkt nu ook op een map- of lijstregel (niet op het pijltje). DOM-test 5zD9 (faalt op 128), 5zCQ bijgewerkt; vijf DOM-mutaties opnieuw verankerd en twee nieuwe, gevangen.
18bg. **7 dec (versie 1352952-130, ontwerp: A, B):** zoeken met @ en =. **Tab** (laptop) vult bij @ of = aan met de bovenste keuze boven de balk (map, dan lijst). **Enter** met een treffer opent het bovenste item (zoals altijd); **zonder treffer** voegt Enter (en +) het item toe in die map en lijst (`atToevoegen`; de naam zoals getypt): je blijft waar je bent, een korte melding "… staat in Werk · Kantoor" en het vak houdt "@Werk Kantoor " voor het volgende item. **=** zoekt lijsten in alle mappen met een kopie hier (de gekozen map eerst, dan favorieten, dan de rest; boven de balk "Tuin · Huis"); een keuze of Tab maakt er "@Huis Tuin " van; "=Tuin heg" zoekt meteen. = staat in het zoekmenu (Lijst). DOM-test 5zDA (faalt op 129); menu- en sorteermenutests bijgewerkt (ook Donker uit 126); vijf nieuwe DOM-mutaties en twee opnieuw verankerd, gevangen.
18bh. **7 dec (versie 1352952-131, ontwerp: A, A, A):** zoeken met **=** alleen in de huidige map ("=Tuin"), **/=** in alle mappen (boven de balk "Tuin · Huis"). In het Gedaan-venster is de **notitie te bewerken** (item: zet notitie; archiefregel: logZet notitie, leeg haalt hem weg). **Gearchiveerde regels** in Gedaan met de naam grijs. Nieuw **leesvenster** voor gedane items en archiefregels (`gedaanLezen`): doosje, Terugzetten/Opnieuw, potloodje (bewerkvenster), kruisje; naam, notitie en link, lijst · map, wanneer gedaan met tijd, herhaling. Vegen in Gedaan standaard links het leesvenster (was Verwijderen). **Opnieuw** heeft het inbox-icoon (vegen, menu, beide vensters), Terugzetten houdt lijst-plus. Zonder lijst in de vensters alleen het gestippelde lijsticoon ("Zonder lijst" voor de schermlezer; `gedaanPlek`). Kern: een gewijzigd tijdstip van gedaan **vervalt** als het item intussen weer open staat (reden heropend), anders werd het stil weer gedaan. Kerntest en DOM-tests in 5zD4 (falen op 130); een kernmutatie en elf DOM-mutaties, gevangen; twee oude verwachtingen bijgewerkt (de notitie staat nu in zijn eigen veld).
18bi. **7 dec (versie 1352952-132, ontwerp: punt 3 en 4):** **Naam en Link** zijn tekstvakken in plaats van invoervelden (bewerkscherm: Link; map en lijst bewerken: Naam en Link), zodat de telefoon geen balk met suggesties toont. `eenRegel`: een geplakte regelovergang wordt een spatie; de naam groeit mee (`vakGroei`), de link blijft één regel (`wrap="off"`, `.eenregel`: white-space pre, opzij scrollen, geen schuifbalk). **Mapscherm**: het blok zonder lijst toont alleen het gestippelde lijsticoon, "Zonder lijst" voor de schermlezer. DOM-test 5zDB en een controle in 5z92 (falen op 131); zes nieuwe DOM-mutaties en één opnieuw verankerd, gevangen. Onderwerpen bewerken en mappen groen (345).
18bj. **7 dec (versie 1352952-133, melding):** in Gedaan schoof bij vegen het grijze Terugzetten-icoon niet mee (het centreert zich met een eigen transform, die de veegverschuiving overschreef) en stond het over het veegicoon. Nu `.logrij.vegen>.terugic{transform:translate(var(--dx,0),-50%)}`. Controle in 5zD4 (faalt op 132); een DOM-mutatie, gevangen.
18bk. **7 dec (versie 1352952-134):** Instellingen › Vegen › Filterknoppen: in het keuzeveld staat het deel na "/" op een eigen regel ("Op datum /" en "A–Z"), het veld wordt zo hoog als nodig (`.mveld.twee`); de keuzelijst zelf blijft op één regel. Controle in 5zD8 (faalt op 133); een DOM-mutatie, gevangen. Verder de opmaaktest bijgewerkt: Gedaan links = leesvenster, het notitieveld in het Gedaan-venster, Donker als zevende keuze in het sorteermenu, de mapkop zonder lijst zonder tekst (CI faalde daarop sinds de push van 132).
18bl. **7 dec (versie 1352952-135):** titelbalk van rechts naar links: Gedaan, sorteren, Per lijst / Eén lijst, licht/donker (was sorteren, Per lijst, licht/donker, Gedaan). Het sorteermenu blijft onder zijn knop (berekend). Op een telefoon van 360 px met alle vier aan past een mapnaam als "Huis" niet meer en staat alleen het icoon; zo gelaten (keuze B: knoppen 44 px, per apparaat zelf kiezen). Controles in 5zAG en 5zD6 (falen op 134); opmaaktest groen.
18bm. **7 dec (versie 1352952-136: C; regel de gebruiker):** de sorteerknop heeft **drie puntjes** onder het icoon (overloopmenu; `#sorteren::after`, binnen de 44 px, wit in licht en donker). **Terugzetten kan** rekent in kalendergrenzen (`gedaanGrens`, kern): tot het begin van de week (maandag) of de maand waarin de termijn begint; 1 week op ma 7 dec = vanaf ma 30 nov, 1 maand = 1 nov, 3 maanden = 1 sep, 6 maanden = 1 jun, 1 jaar = 1 dec vorig jaar. Kerntest (faalt op 135), twee testdatums aangepast aan de nieuwe grens; twee kernmutaties gevangen; opmaakcontrole voor de puntjes (faalt op 135). Onderwerpen archief en gegevens groen.
18bn. **7 dec (versie 1352952-137, ontwerp: A, lang indrukken):** het **menu van de titelbalk** opent met lang indrukken (telefoon, via `kopLang`, met een tril; de klik erna wordt geslikt) of rechtsklikken (laptop; `contextmenu` op de titelbalk, ook de menutoets) ergens op de titelbalk, op elk scherm; het toont wat daar kan (`sorteerbaar`, `indelingKiesbaar`, op Lijsten Acties/Notities) en altijd Donker; onder de vinger of muis, binnen het scherm. De **sorteerknop** is een gewone wisselknop (A–Z ↔ op datum); de drie puntjes van 136 zijn weg. Geen tekstselectie op de titelbalk bij lang indrukken. Focus na het menu terug waar hij was (`kopMenu.terug`). DOM-test 5zDC (faalt op 136) en de sorteertests omgezet naar het nieuwe menu (`kopMenu` in hulp-dom); zes nieuwe DOM-mutaties en vijf opnieuw verankerd, gevangen (de focusmutatie in 5zB1). Ook bijgewerkt: zes verwachtingen in Lijsten die nog van vóór 131 waren (Gedaan links = leesvenster, "Lijst in deze map") en de volgordecontrole van 135 in 5zD7. Onderwerpen app en lijsten groen; opmaak en toegankelijkheid groen.
18bo. **7 dec (versie 1352952-138):** in Gedaan staat **Verwijderen altijd** in het rechtsklikmenu van een regel (als laatste, rood), ook nu links vegen standaard het leesvenster is (`veegActies` geeft voor een regel in Gedaan `weg` mee; `rijMenuKeuzes` voegt het toe als het nog niet bij de gebaren zit). Controles in 5zCR (falen op 137); een DOM-mutatie, gevangen.
18bp. **7 dec (versie 1352952-139):** zonder lijst toont het Lijst-veld in het bewerkscherm en de bovenste keuze van Welke lijst? alleen een grijs, rechtop **?** ("Zonder lijst" voor de schermlezer; keuzeOptie kent nu `label` en `recht`). In het bestand en de export blijft het "Lijst?". Tests in 5z84, 5z85, 5z88 (falen op 138); drie DOM-mutaties, gevangen.
18bq. **7 dec (versie 1352952-140):** Vegen › Mappen en lijsten: naar rechts standaard **Favoriet** (was Niets). Een eigen instelling blijft staan. Het rechtsklikmenu op een map of lijst toont daardoor ook Favoriet. Tests in 5zD9, 5zCQ en 5zCL bijgewerkt (de eerste twee falen op 139); een mutatie erbij en een opnieuw verankerd, gevangen. Onderwerp mappen groen.
18br. **7 dec (versie 1352952-141, review punt 1 en 2):** Gedaan tekende niet opnieuw na alleen een andere notitie: de sleutel van tekenLog bevatte alleen id, tijd en naam. Nu alles wat een rij toont (notitie, datum, herhaling, bron). Controle in 5zD4 die de rij zelf bekijkt (faalt op 140); mutatie gevangen. De mutatie "vastgezet: kopnaam weer alleen voor de schermlezer" is weg: sinds 123 gaf die hetzelfde gedrag (de nachtelijke mutatiereeks zou rood worden); "vastgezet/nieuw: woord toch zichtbaar" bewaken dit.
18bs. **7 dec (versie 1352952-142):** toevoegen met @ of = (Enter of + zonder treffer) **springt naar het nieuwe item**: naar die map (`kiesMap`), het vak leeg, de regel licht op (`itemTonen`); geen melding meer. Controles in 5zDA (falen op 141), ook voor =Tuin in dezelfde map; drie DOM-mutaties, gevangen. ontwerp.md: ook = en /= rechtgezet (review punt 4).
18bt. **7 dec (versie 1352952-143, review punt 3):** het menu van de titelbalk sloot bij elke hertekening als de sorteerknop er niet was (Gedaan, Mappen, Instellingen; o.a. na een synchronisatieronde), een rest van het sorteerknop-ontwerp. Nu sluit het bij een andere tab (`tabWisselen`), een deelscherm dat opent of sluit (deelOpen/deelTerug/deelDicht), een keuze, Escape en ernaast tikken. Controles in 5zDC (faalt op 142); twee DOM-mutaties, gevangen.
18bu. **7 dec (versie 1352952-144, ontwerp: Filterknoppen B):** **Menu** is in elke veeggroep (acties en notities, In Gedaan, mappen en lijsten) een keuze voor alle vier de gebaren; het opent het menu van de regel (`rijMenuBij`: bij de laatste aanraking op die regel, anders links op de regel), zonder Menu zelf. Standaard: vasthouden Menu in alle drie; dubbeltik op een actie Welke lijst?. Lang indrukken werkt nu ook in Gedaan. Een bewaarde instelling zonder `v: 2`: wat nog op de vorige standaard stond schuift mee (`VEGEN_STD_V1`, ook Gedaan links Verwijderen → Leesvenster en Mappen rechts Niets → Favoriet), een eigen keuze blijft; bewaren zet `v: 2`. Bij vegen een icoon met drie puntjes. Gevolg: met een dubbeltik-handeling wacht een tik op een actie even (250 ms) voor het bewerkscherm opent. DOM-test 5zDD (faalt op 143, met echt lang indrukken en dubbeltikken) en bestaande tests bijgewerkt (5z88, 5zCQ, 5zCZ, 5zD9, 5zCL, archief); zeven nieuwe DOM-mutaties en zes opnieuw verankerd, gevangen. Onderwerpen app, bewerken, lijsten, mappen en archief groen.
18bv. **7 dec (versie 1352952-145, melding):** het inbox-icoon achter de naam (in Nieuw) stond te hoog: het linkteken heeft `top:2px`, het inbox-icoon niet (gemeten in Chromium: -1,5 tegen +0,5 px van het midden van de tekst). Nu dezelfde correctie. Opmaakcontrole die het verschil meet (faalt op 144). De opmaaktest ook bij de nieuwe standaard van vasthouden: de focuscontrole zet vasthouden even op Leesvenster, en een nieuwe controle doet lang indrukken met een echte vinger (CDP) en verwacht het menu van de regel. sw, prestaties en toegankelijkheid groen.
18bw. **7 dec (versie 1352952-146):** in- en uitklappen **per filter**: elk filter op Lijsten onthoudt zijn eigen open en dichte blokken (`blokPlek`: "f:<filter>:<sleutel>"); de blokken van het mapscherm (m:…, ls:…) houden één stand. Een stand van vóór 7 dec geldt bij het lezen voor elk filter (`dichtPerFilter`). itemTonen en een nieuwe lijst kiezen eerst het filter en openen dan het blok, dus in dat filter. De beginstand bevat geen 'gedaan' meer (review punt 14). DOM-test 5zDE (faalt op 145); drie DOM-mutaties, gevangen. Onderwerpen lijsten en mappen groen.
18bx. **7 dec (versie 1352952-147):** vergrootglasmenu: `@` en `=` direct onder `*` (/, *, @, =, ^, !, -, #). Bij `*` met hooguit een half woord erachter (`IS_FAV`) boven de balk de favoriete mappen, zoals `=` de lijsten toont; typen filtert (`atTreffers`), Tab of een keuze wordt "@Map ". Controles in 5zDA en 5zAD (falen op 146); drie DOM-mutaties erbij en een opnieuw verankerd, gevangen.
18by. **8 dec (versie 1352952-148, review punten 5–19: "doe ze allemaal"):** archiefregels in Gedaan in een eigen grijs `--archief` (#4A5361, in donker #AEB8C4; contrast 7,8 en 8,0: grijs maar met meer contrast). Review: (5) knop **Menu** voor toetsenbord en schermlezer (aria-haspopup, pas zichtbaar met focus); licht/donker en Per lijst / Eén lijst als wisselknop met `aria-pressed` ("Donker", "Eén lijst"); de sorteerknop heet "Sorteren: A–Z" of "Sorteren: op datum". (6) één plek voor "lijst · map" in een venster (`plekRegel`) en het afmaken van een leesvenster (`leesPaneelAf`); zonder lijst overal alleen het gestippelde icoon, ook in het leesvenster van een actie en het lijstlabel in een regel. (7) `OPNIEUW_IC` heet `LIJSTPLUS_IC`, `logRegelWeg` heet `gedaanBewerken`, `sorteerMenu`/`sorteerMenuDicht` heten `titelMenu`/`titelMenuDicht` (de id `sorteerMenu` blijft); commentaren over het tabblad Gedaan. (8) commentaren in KEUZES en bij de iconen op hun plek. (9) gedeelde hulp `druk` voor lang indrukken in de tests; dode regel in pw_hulp weg. (10) één plek om naar een item te springen (`naarItem`, ook voor naarNieuw, terugzetten en toevoegen met @); de knop Per lijst via `indelingWisselen`. (11) één tabel voor de bewaartijd (weken of maanden, volgorde uit de tabel; geen stille terugval op 3). (12) inbox in lijnen, zon en maan in het iconenregister; de inbox-tekening één keer. (13) `gedaanAantal` telt zonder de regels op te bouwen; mapGewisseld tekent de kop één keer. (15) de parameter `soort` (alleen 'archief') weg uit de functies van Gedaan. (16) eigen melding-id `M.alOpen` voor "staat al open". (17) één regel `IS_AT` en `metAtKeuzes`; het lijstje boven de balk heeft een eigen vlag (`dataset.soort`) in plaats van het aria-label. (19) overbodige regels in de plaatsing van het menu weg. Niet gedaan: (18) de CSP van index.html: check_app.py (apps-basis) eist de vaste CSP, aanpassen vraagt akkoord. Tests per punt (falen op de oude code waar het gedrag veranderde) en mutaties, gevangen.

18bz. **8 dec (versie 1352952-149: B):** dubbeltik op een actie staat standaard weer op Niets (een tik opent meteen, zonder 250 ms wachten). Welke lijst? staat daarom altijd in het menu van een open item in een map (rechtermuisknop, vasthouden), niet bij een net afgevinkt item. Zonder map staat op die plek **Welke map?** (B): kiezen verplaatst meteen, zonder bewerkscherm, langs dezelfde weg als Opslaan (`mapWisselen`/`mapVerhuizen`; de mappenlijst uit één plek, `mapSecties`); moet de map eerst opgehaald worden (tot 15 s), dan zolang een melding "Huis laden…" met draaiend rondje. Bewaarde instelling: versie 3; wie nog de standaard van 7 dec had (dubbeltik Welke lijst?) schuift mee naar Niets, een eigen keuze blijft. Tests (falen op de oude code) en mutaties, gevangen.

18ca. **8 dec (versie 1352952-150, review punt 5: alle):** opruimen, niets verandert zichtbaar. (1) vegen in de tests via één hulp (`veeg` in hulp-dom). (2) de laatste losse tekeningen in het iconenregister (wolk, klappijl, rondjes, punaise, lijst-plus, plusrondje, oog, puntjes, plus, vinkvak, pijl, volle lijst; byte voor byte gelijk), met twee nieuwe plaatshouders: ¶ vulling en ¦ extra inhoud; buiten het register alleen de families met eigen rekenwerk (ster, prio, svgIcoon, map, lijst, blaadje). (3) het tabblad Gedaan heet ook in de code zo: scherm `gedaan`, `#gedaanScherm`, `#tab-gedaan`, `#kopGedaan`, `gedaanTonen`, `gedaanFilterGrens`, `gedaanInFilter`, klasse `gedaanregel`; de bewaarde keuze blijft `titelArchief`; namen over het echte archief blijven. (4) `LOG` en de parameter `soort` weg (`GEDAAN`, `logStand.open` is waar/onwaar). Kerntest voor de iconen (faalt op de oude code); mutaties opnieuw verankerd.

18cb. **8 dec (versie 1352952-150):** een tik op een gearchiveerde regel in Gedaan opent eerst het leesvenster (Opnieuw, potlood, kruisje); het potlood opent het bewerkvenster. Een gedaan item dat nog terug kan: een tik opent meteen het bewerkvenster, zoals voorheen. Het potlood in het leesvenster blijft. Test (faalt op de oude code) en mutatie, gevangen.

18cc. **8 dec (versie 1352952-151: Afronden):** Afvinken heet in het menu van een regel en in Instellingen › Vegen voortaan **Afronden** (de gebruiker vond Afvinken geen mooi woord; eerst Gedaan gekozen, daarna toch Afronden; Doen afgeraden: betekent het omgekeerde en is de naam van de app). Een net afgevinkt item heet in het menu nog Terugzetten. De bewaarde waarde blijft `vink`. Tests aangepast (falen op de oude code).

18cd. **8 dec (versie 1352952-152):** leesvensters gelijk. Nieuw (inbox) staat in het leesvenster van een actie rechts bij de andere knoppen; links alleen het icoon van wat je bekijkt. In het leesvenster van Gedaan zijn Opnieuw (gearchiveerd) en Terugzetten (nog niet gearchiveerd) een aan/uit-knop zoals Nieuw: het venster blijft open, geen sprong en geen melding; uit maakt ongedaan wat aan deed (`logOpnieuw(id, stil)`, `gedaanTerugStil`: elke handeling omgekeerd). Het bewerkvenster, vegen en het menu springen als voorheen. Tests (falen op de oude code) en mutaties, gevangen.

18ce. **8 dec (versie 1352952-153):** Verwijderen staat onderaan het menu van een open actie of notitie (rood, na een lijn, met Ongedaan maken), zoals in Gedaan; niet bij een net afgevinkt item. Test (faalt op de oude code) en mutaties, gevangen.

18cf. **8 dec (versie 1352952-154: A):** in de zoekbalk vult een spatie bij `@`, `=` en `*` aan als er precies één keuze boven de balk staat (de telefoon heeft geen Tab); bij meer keuzes een gewone spatie, zodat een naam met een spatie uit te typen blijft. Tab blijft (altijd de bovenste). Via `beforeinput`, alleen aan het eind van de tekst. Test (faalt op de oude code) en mutaties, gevangen.

18cg. **8 dec (versie 1352952-155):** in Gedaan heeft elk filter (met Herhaal aan of uit) zijn eigen open en dichte dagen: standaard alleen de meest recente dag open, wat je daarna open- of dichtklapt blijft zolang je op het tabblad staat; opnieuw op het tabblad begint alles weer met de meest recente open. Test (faalt op de oude code) en mutatie.

18ch. **8 dec (versie 1352952-156):** de rechtermuisknop geeft geen browsermenu meer waar de app geen eigen menu heeft; in een invoerveld (plakken, spelling) en op een link blijft het. Thuis: later, door de gebruiker. Test (faalt op de oude code) en mutaties.

18ci. **8 dec (versie 1352952-157; stap 1 van 3):** Zonder map. Map? staat in Mappen niet meer bovenaan maar onderaan onder de vaste kop "Zonder map", en alleen als er iets zonder map is: een open of gedaan item of een archiefregel (B, anders is het archief onbereikbaar), of zolang er nog geen mappen zijn; gekozen staat hij onder Huidig, ook als hij leeg is (`zonderMapZichtbaar`). Openen met: Map? alleen zolang er geen mappen zijn; een bewaarde keuze Map? vervalt naar Laatste. Kiezen van Map? in het bewerkscherm, met `@Map?` en bij het verwijderen van een map blijft. Volgende stappen: Lijst en Map in het bewerkvenster van een gedaan item (2) en van een gearchiveerde regel, naar het archief van de nieuwe map (3). Tests (falen op de oude code) en mutaties, gevangen.

18cj. **8 dec (versie 1352952-158; stap 2 van 3):** het bewerkvenster van een gedaan item dat nog terug kan heeft de velden Lijst en Map (zoals het bewerkscherm; een gearchiveerde regel nog alleen lezen, stap 3). Een andere lijst wordt gezet bij Opslaan (een nieuwe lijst ontstaat dan pas); een andere map verplaatst het item via het bestaande `verplaatsen` (§4.5): het blijft gedaan op hetzelfde tijdstip, met Ongedaan maken. Het keuzevenster komt in de plaats van het bewerkvenster; hoe het ook sluit (`naSluiten`), het bewerkvenster komt terug met wat al ingevuld was. Een map zonder kopie: eerst ophalen met de laadmelding (`mapLaadMelding`, gedeeld met Welke map? in het menu). Tests (falen op de oude code) en mutaties.

18ck. **8 dec (versie 1352952-159):** Smal venster voor de laptop: het venster 360 px breed (plus de rand) en 80% van de schermhoogte; nog een keer zet de vorige grootte terug (wisselen). In het menu van de titelbalk met de sneltoets achter de naam, als wisselknop in de titelbalk (Weergave, per apparaat) en met Alt+S. Alleen als geïnstalleerde app met een muis (`smalKan`: display-mode en pointer: fine); in de browser en op een telefoon is er geen menukeuze, knop, instelling of sneltoets. Alt+/ zet de focus in het zoekveld van het tabblad, de tekst geselecteerd. Niet in een echt geïnstalleerd venster getest (Windows kan een eigen minimumbreedte afdwingen). De testomgeving doet zich niet meer voor als geïnstalleerde app. Tests (falen op de oude code) en mutaties.

18cl. **8 dec (versie 1352952-160):** (1) inbox-knop in het bewerkscherm rechts van de prullenbak (B, direct): een open actie meteen in Nieuw of eruit, scherm dicht, sprong naar Nieuw; met wijzigingen eerst de vraag, en daarna wat je bij het tikken wilde (Opslaan haalt een gewijzigd item zelf al uit Nieuw). (2) sneltoetsen Alt+1–4 (tabbladen), Alt+D, Alt+L, Alt+O; op een laptop (`metMuis`: hover en pointer fine) de sneltoets achter de naam in het menu van de titelbalk en onderaan Zoeken (Alt+/) als gewone menukeuze. (3) het notitie-icoon in het notitieveld (bewerkscherm en Gedaan) is een knop die de notitie naar het klembord kopieert, met de tijdelijke melding "Notitie gekopieerd." (`M.klembord`). Tests (falen op de oude code) en mutaties.

18cm. **8 dec (versie 1352952-161: weghalen):** het oog (leesvenster over het bewerkscherm) is weg uit de kop van het bewerkscherm: alles wat het toonde staat in het scherm zelf, en Nieuw staat sinds 160 onderin. Daarmee vervallen `actieVoorbeeld`, `actieNieuwWissel`, de standvelden nieuwAan/nieuwGetikt/voorNieuw en de overloop van de merkknoppen naar het leesvenster (`actieMerkKnoppen` zonder overloop en nieuwEigen); punaise, ! en ↓ passen alle drie in de kop vanaf 267 px (`merkInKop`). Met toetsenbordbediening op een smal scherm verbergt de kop nog wat niet naast de notitieknoppen past; dat staat dan alleen nog in het leesvenster en het menu vanuit de lijst. Onderweg een niet-afgesloten commentaar in actieOpslaan hersteld (gevangen door de tests van omzetten). Tests 5zBO en 5zBR en hun mutaties vervallen; de overige aangepast.

18cn. **8 dec (versie 1352952-162):** (1) smal venster 90% van de schermhoogte (80% was te klein). (2) het menu van de titelbalk zo breed als de langste keuze (min. 230 px, binnen het scherm), elke keuze op één regel. (3) Alt+A en Alt+N: Acties en Notities tonen aan/uit op Lijsten (`toonWissel`, `toonToets`), ook achter de namen in het menu. (4) uit Nieuw bij een bewuste keuze van de lijst: Welke lijst? via menu, vegen of dubbeltik haalt het item uit Nieuw bij elke keuze, ook Zonder lijst (zonder lijst is een gewone lijst) of dezelfde lijst; in het bewerkscherm telt een keuze in Welke lijst? bij Opslaan ook zonder verandering (`bewerkStand.lijstGekozen`; het kruisje vraagt dan eerst). Tests (falen op de oude code) en mutaties.

18co. **8 dec (versie 1352952-163):** (1) de inbox-knoppen uit de kop van de leesvensters: Nieuw bij een actie en Opnieuw bij een gearchiveerde regel (de aan/uit-knop van 152 vervalt daar; Terugzetten bij een gedaan item blijft). (2) mededelingen in de blauwe tint (`info`): Notitie/Link gekopieerd, "staat nu in …", "… laden…", "staat al open" en "je wijziging is daar doorgevoerd"; waarschuwingen en fouten blijven oranje. (3) het linkicoon in de drie linkvelden kopieert de inhoud van het veld (`naarKlembord`; was: de link openen); het notitie-icoon kopieert nu ook bij een map en een lijst. (4) het Map-veld zonder map toont een ? naast het gestippelde mapje (`plekNaam`, gedeeld met het Lijst-veld en het bewerkvenster van Gedaan). (5) de drie notitieknoppen ook in het bewerkvenster van Gedaan, links in de kop en alleen met de focus in de notitie. Tests (falen op de oude code) en mutaties.

18cp. **8 dec (versie 1352952-164):** in Gedaan (gedaan en gearchiveerd) staat de naam op één regel, afgekapt met "…", in plaats van door te lopen over meer regels; de hele naam staat in het leesvenster. Opmaaktest (faalt op de oude code). Verder: de terugknop sluit eerst een open menu: het vergrootglasmenu, het menu van de titelbalk en het menu van een regel zijn een laag in de terugstapel (`menuLaag`); sluit het menu anders, dan vervalt die stap. En het browsermenu bij de rechtermuisknop is nu overal weg, ook op een link en (met een muis) in een invoerveld; op een telefoon blijft lang indrukken in een invoerveld van het toestel. Tests (falen op de oude code) en mutaties.

18cq. **8 dec (versie 1352952-165):** de inbox-knop in het bewerkscherm is uit (disabled, gevuld icoon) als het item al in Nieuw staat; eruit gaat het door een lijst of datum te kiezen. Verder een poging tegen het witte vlak dat op de telefoon even te zien is als het toetsenbord opkomt (vooral in donker): de achtergrondkleur van de app staat nu ook op `html`, niet alleen op `body`. Niet te testen zonder echte telefoon; helpt het niet, dan is de volgende stap een andere toetsenbordstand (`interactive-widget`). Tests (falen op de oude code) en mutatie voor de knop.

18cr. **8 dec (versie 1352952-166: A):** de achtergrond op `html` (165) hielp niet tegen het witte vlak: het vlak is van het Android-venster, dat vrijkomt doordat de pagina krimpt (`resizes-content`) voordat het toetsenbord erin schuift. Proef achter een schakelaar (Weergave › Proef toetsenbord, per apparaat, standaard uit): `resizes-visual`, en `toetsenbordPlek` zet bij elke wijziging van het zichtbare deel `--vvt` en `--vvb`, waarmee `body` en `#keuze` boven het toetsenbord blijven. Niet te testen zonder echte telefoon; de gebruiker probeert het. Tests (falen op de oude code) en mutaties.

18cs. **8 dec (versie 1352952-167):** het Nieuw-teken (bakje) achter een naam stond met zijn onderkant 1,3 px hoger dan het linkteken ernaast (de tekening van het bakje is lager dan die van de link); het kleine bakje is 2 eenheden omlaag gezet (viewBox), de onderkanten zijn nu gelijk. Opmaaktest (faalt op de oude code). Verder: het uitschakelen van de inbox-knop in het bewerkscherm (165) is teruggedraaid: het is weer een aan/uit-knop; staat het item in Nieuw, dan heeft de knop de kleuren van het bakje bij Alles (rand `--nieuw`, vlak `--nieuw-vlak`, gevuld icoon). Tests en mutaties.

18ct. **8 dec (versie 1352952-168):** de sorteerknop in de titelbalk heeft nu ook een schakelaar bij Weergave (Sorteren in de titelbalk; per apparaat, standaard aan zoals het was). Uit: sorteren kan via het menu van de titelbalk en met Alt+O. Tests (falen op de oude code) en mutaties. Verder: het Nieuw-teken achter een naam was te klein en na 167 te laag: het is nu even hoog getekend als het linkteken (12 px; 19 x 16, lijn even dik), boven- en onderkant gelijk. En `#meldingen` staat niet meer in het schuivende deel (`main`) maar erboven: een melding (zoals Ongedaan maken) lag over de lijst als die verschoven was; nu duwt hij de lijst altijd omlaag. Opmaaktests (falen op de oude code).

18cu. **8 dec (versie 1352952-169):** in het menu van een open actie of notitie met een link staat **Volg link**, direct onder Welke lijst? (of Welke map?); het opent de link in een nieuw tabblad. Test (faalt op de oude code) en mutaties. Verder: het venster van de geïnstalleerde app op de laptop wordt niet kleiner dan 300 x 340 binnenmaat (`vensterMin`: een app kan geen ondergrens instellen, dus na het slepen zet hij het venster terug); gemaximaliseerd eerst herstellen vervalt (kan een app niet). De knop licht/donker staat in de titelbalk links van Smal venster.

18cv. **8 dec (versie 1352952-170):** een vierde notitieknop, Tag (`REGEL_TAG`, een #), in het bewerkscherm en het bewerkvenster van Gedaan; de volgorde is nu overal regel boven, regel onder, logregel (datum), tag (na een eerste volgorde). Na een notitieknop schuift de regel met de cursor in beeld (`cursorInBeeld`): bij een notitie hoger dan het scherm gebeurde dat niet altijd, vooral niet naar boven. Tag zet voor nu een nieuwe regel aan het eind van de notitie met een # en de cursor erachter (staat die er al, dan alleen de cursor). Voor later: standaardtags per map, hier te kiezen. Voor de bullets gekozen (nog niet gebouwd): spaties vooraan een notitieregel blijven staan, een tab vooraan wordt twee spaties, spaties midden in een regel blijven één worden (A). Tests (falen op de oude code) en mutaties.

18cw. **10 dec (versie 1352952-171):** vier kleine punten. (1) De datum achter het icoon brak op de laptop af ("za 12" / "dec") bij een gebroken zoomstand: icoon (16) + marge (5) en de 21 px in `calc(100% - 21px)` worden los afgerond, zodat het blokje een fractie tekortkwam; nu `calc(100% - 20px)`. Nagebootst met CSS-zoom 0,3333334 (28 van 38 regels braken af); opmaaktest op 33%, 90% en 80% (faalt op 170). (2) Een `_` in een tag blijft een `_` (label, tagkeuze, zoeken met `#`); 5 px tussen de labels (was 12). Kerntests aangepast (falen op 170), DOM-test in 5zD2, mutatie. (3) Morgen in de gewone tekstkleur (klasse `morgen`, alleen een dag); DOM-test in 5zD2, twee mutaties. (4) De schakelaar Proef toetsenbord is weg (hielp niet): `proefTb`, `toetsenbordPlek`, `--vvt`/`--vvb`, `html.proeftb` en de vijf mutaties verwijderd; 5zDM toetst nu dat hij weg is (faalt op 170).

18cx. **10 dec (versie 1352952-172):** afsluiten op Android. Na Ja op "Doen afsluiten?" bleef de app staan tot de volgende terug: de app stapte zelf terug naar de eerste stap, maar een geïnstalleerde PWA sluit alleen op de echte terugknop. Nu toont terug de vraag zonder de onderste laag terug te zetten en zonder eigen stap voor het venster (`keuzeTonen(k, true)`), zodat de vraag op de eerste stap staat en nog eens terug de app sluit (was: blijven). Nee, kruisje, Escape (sluit het venster zonder `history.back()`) en Gedaan zetten de onderste laag terug (bij Gedaan eerst, zodat Gedaan erboven ligt). Ja alleen met een muis (`metMuis()`). Niet na te bootsen: de terugknop van Android zelf; de gebruiker test op de telefoon. Na een herlaad op dezelfde plek kunnen er nog oude stappen onder liggen; dan kost het één keer extra terug. 5zBS herschreven (faalt op 171); zeven nieuwe mutaties, alle rood.

18cy. **10 dec (versie 1352952-173):** de spatie als aanvuller bij zoeken met `@`, `=` en `*` (Tab is op de telefoon onhandig). Bij meer keuzes vult de spatie aan tot het gemeenschappelijke begin van de keuzes die met het getypte beginnen (`k.dataset.tekst`, vergeleken met `zoekVorm`); een hele naam wordt gekozen zoals een tik, anders blijft de cursor erachter; zonder winst een gewone spatie. Eén keuze: zoals sinds 154. Enter en Tab onveranderd. 5zDA uitgebreid (zeven controles, falen op 172); vier nieuwe mutaties en de twee bestaande aangepast, alle rood.

18cz. **10 dec (versie 1352952-174; review punt 18):** `index.html` staat geen scripts meer toe: `script-src 'none'` (was `'self' 'unsafe-inline'`); het bestand is alleen een doorverwijzing zonder script. In apps-basis (met akkoord): `check_app.py` staat `script-src 'none'` toe voor een pagina zonder `<script>` en zonder `on…=`, en waarschuwt bij een `index.html` zonder script die nog `'unsafe-inline'` heeft; conventies.md en `test_veiligheid.py` (vijf controles) aangepast. Kerntest (faalt op 173). Volgorde bij pushen: eerst apps-basis, dan Doen (CI haalt `check_app.py` van GitHub). Versie opgehoogd zodat de service worker de nieuwe index.html cachet.

18da. **10 dec (versie 1352952-175, lijst):** (1) notitieknoppen in de volgorde log, tag, boven, onder; (2) in het bewerkvenster van Gedaan en Archief bleven ze staan zonder focus: `#keuze .kop .notknoppen{display:flex}` won van `.notknoppen.verstopt` (zwaardere selector); regel toegevoegd; (3) na een notitieknop de cursor opnieuw in beeld bij elke formaatwijziging in de eerste 1,5 s (`bijFormaat`; het toetsenbord komt pas daarna), geldt voor alle notitievelden (één functie `regelErbij`); (4) leesvenster: het notitie-icoon is een knop (`nregelNotitie`, `.leeskopie`) die de notitie kopieert, zonder notitie de link; de linkvelden kopieerden al; (5) week in de regel volgens variant B (`weekRegel`): geen weeknummer en geen nu, `+n ·` voor een andere week, in het leesvenster voluit met nummer; het datumveld (weekTreden) ongemoeid; (6) "In Gedaan / Archief" bij zoeken; (7) Filterknoppen: Vasthouden voor Dubbeltik; (8) icoon Smal venster gevuld bij aan. Foutmeldingen: in de opmaak hebben alle niet-blauwe meldingen al dezelfde kleuren; niets gewijzigd, de gebruiker gevraagd om een voorbeeld. Nieuw deel 5zDO; verwachtingen in 5z49, 5zD4, 5zDL en bij zoeken aangepast; veertien mutaties, alle rood.

18db. **10 dec (versie 1352952-176):** de notitieknoppen Regel bovenaan en Regel onderaan zijn overal weg; Log (datum) en Tag blijven. Verwijderd: de twee iconen (`REGEL_BOVEN`, `REGEL_ONDER`), hun takken in `regelErbij` en de bijbehorende mutaties. Kerntest (geen iconen en geen code meer; faalt op 175), 5zDO/5zDL/5zD4 en de tests van het bewerkscherm en de opmaak aangepast; mutatie "geen Tag" opnieuw rood.

18dc. **10 dec (versie 1352952-177, lijst):** (1) een notitie kan in Nieuw: `notitieLijst` geeft `nieuw` door, het blok Nieuw neemt notities mee (`zichtN`), ze staan dan niet in hun lijst, niet bij Vastgezet en niet bij Ooit; de inbox-knop in het bewerkscherm staat er ook bij een notitie; (2) menu van een open regel: Naar inbox / Uit inbox onder Welke lijst? (`act.inbox`), daarna springen; (3) ook bij Uit inbox springen (bewerkscherm en menu); (4) een actie toegevoegd met een gekozen lijst (`lijstKeus`) krijgt geen `nieuw`; (5) rechtermuisknop op een filterknop: menu met de acties van vasthouden en dubbeltik (`rijMenuOpen` met kant-en-klare keuzes), alleen met een muis. Nog niet: het inbox-teken achter een notitie in Nieuw in het mapscherm en bij zoeken (acties hebben dat wel). Nieuwe delen 5zDP en 5zDQ, 5zAS en 5zDL uitgebreid; zestien mutaties, alle rood.

18dd. **10 dec (versie 1352952-178):** (1) inbox-teken bij een notitie in Nieuw (`notitieRij` kent de groep); (2) vasthouden op een filterknop en het rechtermuismenu alleen op het gekozen filter (`aria-pressed`); bij het bouwen slokte een commentaar achter `tril();` de rest van de regel op, gevangen door de test; (3) springen: `itemTonen` breidt het blok uit als het item voorbij Toon meer staat (eigen blok, of in Eén lijst elk blok met Toon meer); de andere sprongen (Terugzetten, Opnieuw, zoektreffer, inbox) lopen via dezelfde `naarItem`/`itemTonen`; (4) ongedaan-melding "over de lijst": gemeten op 360 px in Lijsten, Gedaan en Mappen, telefoon- en laptopstand: de melding staat altijd boven `main` en duwt de lijst omlaag, maar zonder ruimte ertussen, zodat een gescrolde lijst strak onder de schaduw stond; nu 8 px (`#meldingen` padding). Echte overlap niet kunnen nabootsen. Opmaaktest (faalt op 177), 5zDP/5zDQ/5zD8 uitgebreid, zes mutaties rood.

18de. **11 dec (versie 1352952-179): tags overal.** Schema: `tags` bij `map` en `lijst` (geldig als `schoonTags(v) === v`). Velden `#mapTags` en `#lijstTags` in de bewerkschermen (icoon `VAK_TAG`), bewaard via de bestaande `zet`-handelingen. `tagsSamen(eerst, notities)` zet de standaardtags vooraan (aantal 0 zonder getal) en daarna `tagTelling` op naam; `tagBron(b, lijst)` levert de standaardtags van map en lijst en de notities van alle items en het archief van die map. `tagKeuze` neemt naast een lijst notities nu ook `{ eerst, notities }`. Aangesloten op: het bewerkscherm (`notitieTeksten`, de gekozen map en lijst), het bewerkvenster van Gedaan (`#lzNotitie`), het zoekveld van Lijsten (open items plus de standaardtags van de map), Gedaan (`#logZoek`, en `#…` zoekt met `zoeker`) en Mappen (notitie plus tags van elke map, ook bij het zoeken zelf). De gebruikte tags stonden en staan op naam, niet op aantal (zo was het al; eerder verkeerd aan de gebruiker gemeld). Nieuw deel 5zDR (13 controles, falen op 178); elf mutaties, alle rood (twee pas na aanscherpen van de test).

18df. **11 dec (versie 1352952-180):** het datumveld in het bewerkscherm toont een week zoals de regel (`weekRegel`), met het weeknummer erachter (`weekTreden`: lang + " · wkN", dan lang, dan kort). De oude treden met "wk"/"w", "nu" en de pijl zijn uit het datumveld weg. 5z49 aangepast (falen op 179); drie mutaties rood, twee oude verwijderd.

18dg. **11 dec (versie 1352952-181; variant A uit de mockup):** afronden in het bewerkscherm met het rondje links van de punaise. `bewerkStand.afronden` (uit bij openen), `bewerkGewijzigd` telt het mee, `actieOpslaan` roept na het bewaren `actieAfvinken` aan (ook zonder andere wijziging en na verplaatsen naar een andere map; dat laatste is niet apart getest). De aan-stand is groen: in het donkerblauw was hij niet te onderscheiden van de wisselknop links (ook een gevuld rondje met een vinkje); gezien in de browser. Eerder aan de gebruiker gemeld dat afronden een melding Ongedaan maken geeft: dat klopt niet, afvinken werkt met 1,5 s terugtikken in de lijst en daarna Gedaan. Niet in het bewerkvenster van Gedaan en Archief (keuze). Nieuw deel 5zDS (negen controles), 5zCW aangepast; acht mutaties rood.

18dh. **11 dec (versie 1352952-182):** in de inbox als eigen status. `nieuw` in het model niet meer `&& !datum`; `actieMerk` haalt datum en herhalen niet meer weg; `actieOpslaan` haalt alleen uit de inbox bij `verwerkt` (lijst, datum, map, of gekozen in Welke lijst?); de knop zet `bewerkStand.inboxWil` en roept `actieOpslaan` aan (geen `actieVraag` meer), daarna `spring`. Keuze A van de gebruiker (in Nieuw én op zijn datum): bij Alles staat het item alleen in Nieuw, omdat een regel maar één keer in de lijst kan staan (rijen worden op id gezocht); in de datumfilters staat het op zijn datum met het inbox-teken, en het telt mee in de tellers van die filters. Bestaande gegevens: een item met `nieuw` én een datum kon alleen buiten het bewerkscherm om ontstaan; zo'n item staat nu weer in Nieuw. Nieuw deel 5zDT (dertien controles, acht falen op de oude code); negen mutaties rood.

18di. **11 dec (versie 1352952-183):** Wacht. Schemaveld `wacht`; `wachtWaarde`, `wachtStand(x, vandaag)` ('wacht' | 'terug' | ''); `lijstenBlokken` haalt wat wacht uit `open` en `zichtN` (dus ook uit de tellers) en zet het blok `wacht` als laatste (alleen zonder filter, bij Alles en bij Later; niet tijdens zoeken); `omgekeerd('wacht')` = dicht tot geopend, per filter onthouden zoals de andere blokken. `bouwAfvinken` zet `wacht` leeg; `wachtTerugWeg` bij `actieOpenen` en `actieLezen` (een schrijfactie bij het openen: zo is de zandloper op elk apparaat weg). Icoon ZANDLOPER is een eigen tekening. In de browser gezien: het datumvak lag over de zandloper heen (de tik kwam in het datumvak); opgelost met z-index en vastgelegd in de opmaaktest. De ‘terug’-stand wordt bij het tekenen berekend uit de datum van vandaag; er is geen eigen klok voor: het item komt terug bij de eerstvolgende keer dat de lijst getekend wordt. Nieuw: kerntest voor het blok Wacht, deel 5zDU (21 controles), dertien mutaties rood, een opmaakcontrole.

18dj. **11 dec (versie 1352952-184):** de inbox-knop in het bewerkscherm vraagt bij wijzigingen toch weer Wijzigingen opslaan? (`wijzigingenVraag`); Opslaan loopt via `inboxWil` in `actieOpslaan`, Weggooien zet alleen de inbox om. Geen melding Ongedaan maken. Deel 5zDT aangepast en aangevuld (Weggooien), twee mutaties erbij.

18dk. **11 dec (versie 1352952-185: het blok Wacht klapte onder de rand open):** `klapKlik(kop, open, klik)`: na de tik de nieuwe kop terugvinden (de zoveelste `[data-klapkop]`) en `inBeeld` op zijn blok. In de browser gemeten: het blok Wacht met drie regels staat na openklappen helemaal in beeld. Deel 5zDV (Wacht, een lijst, Gedaan; Mappen niet apart getest, zelfde `klapbareKop`), drie mutaties rood.

18dl. **11 dec (versie 1352952-186; Zonder map stap 3, keuzes: alle regels, item en regel bij elkaar):** `ontvang`/`vertrek` ook voor soort `archief` (`handelOntvang`, `handelVertrek`; schemaveld `ontv` bij archief); `handelLogZet` kent `lijst`; `regelMetItem`, `regelVerplaatsen`, `regelPaar`; `verplaatsen` neemt de regel van een gedaan item mee. De wachtrij houdt `vertrek` vast tot `ontvang` geschreven is; dat deel kijkt alleen naar de actie en het paar en is niet gewijzigd. Getest in de modellen na de synchronisatieronde (deel 5zDW, tien controles, ook via het venster met Welke map?); de inhoud van de bestanden op de nagemaakte OneDrive is niet apart nagekeken, en verplaatsen terwijl een ander apparaat dezelfde regel wijzigt ook niet. Negen mutaties rood.

18dm. **11 dec (versie 1352952-187; keuzes: markering Volgen, ook bij het afronden, alleen als filter in Gedaan, blijft staan tot uitgezet):** schemaveld `volg`; `bouwAfvinken(..., volg)` en `actieAfvinken(a, volg)`; `opruimen` slaat over wat je volgt; heropenen zet `volg` leeg; `logStand.volg`, `gedaanInFilter(..., volg)`, de knop `.logvolg` met het aantal (telt bij elke tekening van de filterbalk alle regels van Gedaan één keer; de balk wordt alleen getekend bij een tik op een filter en na aan/uit zetten); `volgTeken`, `volgWissel`; icoon VLAG is een eigen tekening. De vlagknop staat in het leesvenster, niet in het bewerkvenster van Gedaan. In de browser gezien op 360 px: de filterbalk past met de extra knop. Kerntest (opruimen, afvinken), deel 5zDX (twaalf controles), negen mutaties rood in het deel en één in de kern.

18dn. **11 dec (versie 1352952-188: de vlag rechts van het rondje; eerst gebouwd met één menuknop voor punaise, ! en ↓, na zijn mockup-reactie omgebouwd: punaise los, prioriteit met een menu van drie vaste regels):** `#actieVolg` met `bewerkStand.volg` (bij Opslaan `actieAfvinken(a, wilVolg)`); `actieMerkKnoppen(..., alleen)` voor alleen de punaise; `prioMenuKnop` (hergebruikt `rijMenuOpen`, rol menuitemradio met een vinkje); `volgKnop` in het bewerkvenster van een gedaan item. In de browser gezien op 360 px en gemeten: op 320 px passen de vier knoppen, op 280 px valt de prioriteitsknop weg. Deel 5zDY, elf mutaties.

18do. **11 dec (versie 1352952-189):** Wacht heet Uitgesteld (blok), Uitstellen / Hervatten (menu), Uitstellen (leeg veld en knop); icoon UITSTEL (klok met pauzeteken, eigen tekening) vervangt ZANDLOPER. Alleen zichtbare namen; het veld `wacht`, de sleutel van het blok en de namen in de code zijn niet gewijzigd. Deel 5zDU aangevuld (drie controles), drie mutaties.

18dp. **11 dec (versie 1352952-190; keuze A: zoals Standaard tonen):** `sorteerStandaard` en `platStandaard` naast de stand van nu; de bewaarde keuzes `sorteerDatum` en `platLijst` zijn nu de standaard; `sorteerKiezen` bewaart niet meer; twee radiogroepen in Instellingen. Een ander tabblad dat de standaard wijzigt, zet in dit tabblad ook de stand van nu (de keuze wordt opnieuw gelezen). Deel 5zDZ (vijf controles); zes mutaties. Ook in 190: de wisselknop links in de kop van het bewerkscherm even groot als het rondje Afronden (ACTIE_VOL r 10,9 naar 11,55; BLAADJE_VOL 20 naar 21,2 hoog plus de lijn); opmaakcontrole erbij (de oude maat was 21,8 px tegen 23,1 px; uitgerekend, de controle is niet op de oude code gedraaid).

18dq. **11 dec (versie 1352952-191):** de kop van het blok Uitgesteld toont het icoon in plaats van het woord (`o.uitstel`, dezelfde weg als `o.pin` en `o.inbox`). Een controle in deel 5zDU en een mutatie.

18dr. **11 dec (versie 1352952-192):** het veld Tags van map en lijst zonder #: `schoonTags` zet voor elk woord zonder # een #, `tagsToon` haalt ze weg voor het veld. Het bewaarde formaat en het schema zijn niet gewijzigd. Deel 5zDR aangepast, drie mutaties. Ook in 192 (na gebruik): het teken Uitgesteld in een regel 20 px en gecentreerd (gemeten naast het inbox-teken: 19 bij 16 px tegen 15 bij 15 px en 2 px lager); de knop Volgen in Gedaan links van de filters met het aantal ervoor (17 px, zoals het aantal bij het doosje); de knop alles in- of uitklappen op de bovenste dagkop van Gedaan (`allesKlapKnopMaken`, over de dagen die er staan). Deel 5zE0 (zes controles), twee opmaakcontroles, vier mutaties. Verder in 192: Uitgesteld altijd dicht (`lijstenStand.wachtOpen` = filter en map waarin hij open staat; `toonScherm` wist het); `cursorInBeeld` rekent met de onderkant van de vaste kop (in de browser gemeten: de cursorregel stond 42 px achter de kop, nu 8 px eronder); `scroll-margin` op de blokken. De melding dat het scherm na openklappen "net niet genoeg" schuift is niet nagebootst: de marge is de waarschijnlijke oorzaak, niet gemeten op zijn telefoon. Nog in 192 (het neutrale uitroepteken lijkt niet grijs): in de donkere stand won de regel `:root.donker [fill="#334E68"]` van `.merkuit`, waardoor het uitroepteken blauw was (gemeten: rgb 59,97,133 tegen 91,101,115 voor --merk-uit); de regel is zwaarder gemaakt; opmaakcontrole in licht en donker. Bij 188 stond al dat de donkere stand niet getest was.

## 18ds — 193: uitstellen wint, Gedaan openen (instellingen), universal pin (11 dec)

- wachtStand: uitgesteld wint van de eigen datum; wachtRegel toont eigen datum + "· tot …".
- KEUZES gedaanStandaard (alles|w|m|k, standaard w) en gedaanOpen (alles|recent, standaard alles); gedaanTonen kiest het
  filter (lege periode → Alles); Instellingen: #gedaanStandaard, #gedaanOpen. tests/hulp-dom.cjs start() zet voor de
  bestaande delen het oude gedrag (alles/recent).
- Universal pin: vastIn(b), vastElders(), vastEldersKnop (#pinElders), vastEldersVenster; lege kop Vastgezet
  ({leeg:true}) telt niet mee voor alles klappen; .mappin in mapRij.
- Tests: deel 5zE1 (Gedaan openen), 5zE2 (universal pin), kern Uitgesteld aangepast; mutaties erbij.
- Universal pin leest geen andere mappen in: KEUZE vastIndex ([id, naam, wacht] per map), bijgewerkt in afgeleid()
  via vastBij() voor de ingelezen modellen; vastIn(b) leest alleen de index (5zBV bleef zo groen).
- Donker: `:root .volgorde.volgorde[aria-pressed="true"] svg`; Gedaan: .nm.metvlag met .nmt (vlag buiten het afkappen);
  `.blok.loggroep{scroll-margin-top:68px}`. Opmaakcontrole erbij.

## 18dt — 194: ronde na review data en sync (11 dec) — tests geschreven, NIET gedraaid (op verzoek)

- inBeeld: inBeeldStap (zelf rekenen, direct zetten) + nameten per beeld (max 8, twee keer stil); scroll-margin 68 weg.
- rijMenuKeuzes: vast + drie vaste prioriteitsregels (5e element aan → menuitemradio met .menuvink in rijMenuOpen).
- meldResultaten: BOTSING_MELDEN geldt ook voor de winnaar. bouwTerugGedaan: wist wacht.
- vastIndex: perAppMap, vastIndexNieuw (lees null), pinIndexVullen() na keuzesLaden, mapHierWeg ruimt op.
- puntjesBij/metPuntjes (.puntjes, clip-path), in bezigKnop, syncWoord, wolkTekst en de Bezig…-keuzeknop.
- tagKeuze: filter op elk deel, begin eerst.
- Tests: deel 5zE3, uitbreiding 5zBU, 5zCR en menutests aangepast, 5zDV via inBeeld, opmaakcontrole Gedaan-schuiven.
  Alleen nagegaan dat de code inleesbaar is; kern, DOM, opmaak en mutaties nog draaien.

## 18du — 195: ronde na de review werking / technische schuld / onderhoudbaarheid (12 dec)

- **Universal pin opnieuw** (na doordenken): veld `vast` op de map in doen.json (leeg / "1" / eerste terugkomdag);
  pinWaarde(m), pinActief(b, vandaag), pinVeldBij(goed) na een ronde (alleen bestanden die goed gingen, ingelezen, niets
  in de wachtrij), pinElders(), pinEldersKnop (tik: tabblad Mappen). Weg: vastIndex (keuze), vastBij, vastIn,
  vastElders, het venster, pinIndexVullen, het opruimen in mapHierWeg. Geen nieuw formaat (optioneel veld).
- **Gedaan**: trapsgewijs terugvallen (week → maand → 3 mnd → Alles). Vanuit "In Gedaan / Archief" bij zoeken opent
  Gedaan op Alles (logStand.alles): bleek stuk sinds 193 (treffers buiten het filter vielen weg); kwam boven water toen
  de tests met de echte standaard gingen starten.
- **Iconen donker**: de omkleurregels in :where() (gewicht nul); de twee noodregels (merkuit, volgorde) weer gewoon.
  Schermbeelden voor/na (24, licht en donker) pixelgelijk. Nieuwe opmaakcontrole: elk icoon op een knop steekt af
  (contrast ≥ 2) in licht en donker; vangt de volgordeknop-fout (geprobeerd door de reparatie tijdelijk weg te halen).
  Afwijking van keuze B (iconen ombouwen naar de kleur van de knop): zelfde oorzaak weg zonder elk icoon te raken;
  aan de gebruiker voorgelegd.
- **Eén prioriteitsmenu**: prioKeuzes(nu, kies) voor bewerkscherm en rijmenu; PRIO_GRIJS; VLAG_KNOP(aan);
  bewerkKopKnoppen(id) uit actieOpenen gehaald.
- **Overgangscode weg**: schakelaar lokale backup (aan), linkteken '1', doenDicht 'gedaan', vegen v1/v2/oud (alles
  zonder v: 3 wordt de standaard).
- **Resten**: scroll-margin-regel, klasse rnm, commentaar Sorteermenu op zijn plek.
- **Tests**: starten zoals de app (geen eigen Gedaan-stand in hulp-dom); delen die een andere stand willen kiezen die
  zelf (5zAB, 5zAC, 5zAJ, 5zAM, 5zE0). maakMap in hulp-dom (31 kopieën weg). Delen 5zDU–5zE3 naar hun onderwerp
  (lijsten, archief, app, mappen). ONDERWERP=alles draait twee onderwerpen tegelijk (TEGELIJK=1: na elkaar).
- ontwerp.md: aanvullingen verwerkt, botsing/rijmenu/Gedaan/Uitgesteld bijgewerkt, woordenlijst erbij.
- **Te laat, donker** (12 dec): de rode tekst van de datumregel lichter (--laat-tekst #F97066 in donker; contrast
  5,7 op het oppervlak, was 4,3). Het icoon ongewijzigd. Opmaakcontrole erbij.

## 18dv — 196: hernoeming en nieuw formaat 135295C-276 (12 dec; reviewpunt 8, keuze C)

- Formaat: FORMAAT 135295C-276, OUDSTE_FORMAAT 1352909-51E, MIGRATIES met één stap (veldenHernoemen: wacht → uitgesteld,
  nieuw → inbox, ook in gew, opnieuw op volgorde). handelingNaarNu in metKenmerk (laden van de wachtrij).
- Code: uitgesteld… (was wacht…: Stand, Waarde, TerugWeg, Teken, Sleutel, Rijen, Regel, Datum, Wissel, Tekst, Veld, Knop,
  Open, Nu, de klassen en de id's), blok- en standsleutel 'uitgesteld'; het veld inbox (r.inbox, a.inbox, veld: 'inbox');
  gedaan… (was log…: Stand, rij, Zoek, Openen, Sluiten, filter(s), groep, lijst, tal, tijd, titel, velden, volg, …),
  GEDAAN_TIJD, balk-gedaan. Niet: logZet, LOG_SOORTEN, logboek, h.wacht, mapDoel.wacht, het blok 'nieuw'.
- Gemist bij de eerste ronde en door de tests gevonden: r0.nieuw in de inbox-knop van het bewerkscherm.
- Tests: kern 3 nieuw (omzetting, al nieuw formaat, oude handeling), DOM-deel 5zE4 (oud bestand + oude wachtrij →
  OneDrive in het nieuwe formaat), 9 kernmutaties en 1 DOM-mutatie; alle tests en mutatie-ankers mee hernoemd.
- Workflows: mutaties.yml verdeelt de DOM-mutaties over twee nachten (SCHIJF x/12, even/oneven dag van het jaar; iets
  nieuws in 49 uur); tests.yml draait de DOM-tests met ONDERWERP=alles (twee tegelijk).
- De rode datumtekst donker (#F97066) stond ook in een jsdom-test (lijsten); die verwachting is bijgewerkt (in 195 stond
  die test dus één commit lang rood).

## 18dw — 196 (vervolg): de tot-regel van Uitgesteld (12 dec)

- totIn(el, t): het woord tot in een eigen stukje (.totwoord, accentkleur), in de lijst en in het bewerkscherm.
- uitgesteldRegel geeft { eigen, tot }: in het blok Uitgesteld eerst de eigen datum zoals in de lijst (te laat: rood;
  stond er al zo in het commentaar maar was grijs), daaronder op een eigen regel "tot …" (.uitgesteldtot); zonder dag
  geen tot-regel. Bij een notitie alleen de tot-regel.
- Tests in 5zDU aangepast en uitgebreid, 6 mutaties, opmaakcontrole (tot onder de datum, even groot, accentkleur).

## 18dx — 196 (vervolg): het aantal dagen bij een dag; Mappen met een pin in het zoekmenu (12 dec)

- dagHoe(d, vandaag) en dagRegel(d, vandaag): een dag in de regel van een actie krijgt vanaf twee dagen het aantal dagen
  ervoor ("+3 · di 15 dec", te laat "−2 · do 10 dec"); gisteren, vandaag en morgen blijven het woord; te smal alleen de
  dag. Ook in het datumveld van het bewerkscherm (wanneerTreden: eerst met, dan zonder). tests/datumvormen.json opnieuw
  vastgelegd (alleen wt van dagen veranderd, dr erbij; nagegaan).
- Zoekmenu van Mappen: * , ^ ("Mappen met een pin", direct onder de favorieten) en #. zoekMenu neemt [teken, eigen naam].
  tekenMappen: ^ filtert op pinActief (de universal pin), te combineren met * en zoektekst; kop Vastgezet.

## 18dy — 197: offline in de titelbalk (12 dec)

- tekenWolk zet het teken in het wolkje (#wolkTeken): offline de streep (WOLK_STREEP), anders het vinkje (WOLK_VINK);
  klasse offline op #wolk. Test in dom-sync (bij de bestaande offline-controle), mutatie, opmaakcontrole.

## 18dz — 197: terugpijl na een menukeuze, seintje "+n" naast de punaise (12 dec)

- linksKnop: de terugpijl zodra het vak de focus heeft of iets bevat, ook met alleen zoektekens (de uitzondering van
  7 dec is weg). Gevolg: het menu is er alleen bij een leeg vak; zoekTekenErbij (teken erbij via het menu) is daarmee
  dode code en verwijderd, met zijn kerntest en mutatie. Tekens combineren blijft kunnen door te typen.
- pinEldersKnop: tekst "+n", geen eigen punaise, in de kop direct rechts van de punaise (lijstenBlok, o.pinBij); een tik
  gaat naar Mappen en klapt het blok niet in of uit (stopPropagation). Tests in dom-mappen (5zE2) en dom-lijsten,
  vier mutaties, opmaakcontrole (plaats, hoogte, contrast in licht en donker).

## 18ea — 198: het seintje "+n" zoekt in Mappen op ^ (12 dec)

- pinEldersKnop: vakZet($('mapTekst'), '^') en dan het tabblad; tabWisselen tekent Mappen één keer, met het filter.
  vakZet(inp, tekst): vak vullen zonder focus en zonder zelf te tekenen; knop links en kruisje volgen.
  Test in dom-mappen (5zE2), twee mutaties erbij.

## 18eb — 198: Volgen naast het doosje, vlag vooraan de regel (12 dec)

- gedaanOpenen: de knop Volgen in een eigen plek (.gedaanvolgplek) direct na het aantal bij het doosje; vlag, dan het
  aantal. Fout hersteld: de breedte van de knop stond vast op 34 px (de regel .wdkop .gedaanfilter stond later en won),
  waardoor het aantal ingedrukt buiten het vlak viel; nu .wdkop .gedaanfilter.gedaanvolg met width:auto.
- Rij in Gedaan: de vlag vóór de naam (nog steeds buiten het afgekapte deel).
- Tests in dom-archief (5zDW, 5zDX), opmaakcontrole (plaats, volgorde, knop groeit mee, filters blijven staan), drie
  mutaties erbij, één vervallen.

## 18ec — 199: vlagfilter zet alles open; Instellingen Gedaan (12 dec)

- Vlagfilter: aan onthoudt het tijdfilter (gedaanStand.voorVolg), zet Alles en wist de afwijkingen van die stand
  (gedaanAnders().clear()); vanzelf(d) is met de vlag aan altijd waar. Uit: terug naar voorVolg. Een eigen keuze van een
  tijdfilter wist voorVolg (keuze A van de gebruiker: die blijft staan). Open en dicht van daarvoor komt vanzelf terug, want
  dat staat per filter in gedaanStand.anders. Deel 5zE5.
- gedaanOpen: derde waarde 'twee' (de laatste twee dagen waarop iets gedaan is); label "Gedaan open"; de keuzes heten Alles, Laatste 2, Laatste 1 (langere namen braken af op een smal scherm).
- "Gedaan openen met": knoppen als doenkeuze met het icoon uit GEDAAN_TIJD.
- De vlagknop in de kop dichter bij het aantal van het doosje (marge 1 px in plaats van 10).

## 18ed — 200: "+2d" en "+2w" in de datumregel (12 dec)

- dagHoe: het aantal dagen met een d ("+3d · di 15 dec", "−2d · …"); weekRegel: het aantal weken met een w in de lange
  vorm ("+1w · 14–20 dec"); de korte vorm blijft "+1 wk". Geldt ook in het datumveld. tests/datumvormen.json opnieuw
  vastgelegd. Twee mutaties erbij. Op verzoek alleen de geraakte delen en de mutaties gedraaid, niet de volledige reeks.

## 18ee — 201: alles klappen in Mappen en het mapscherm; kop Zonder lijst (12 dec)

- allesKlapStand(isOpen, zetOpen, teken): blokken melden zich met neem(sleutel), het eerste krijgt de knop; klaar() haalt
  hem weg bij minder dan twee blokken. kopKnopSamen: volgorde en alles klappen samen in één kop.
- tekenMappen (fav, rest, overig) en tekenMapScherm (los, m:fav, m:rest, m:overig); mapLosBlok en tekenLijstBeheer krijgen
  de stand mee. Fout hersteld: in de kop Zonder lijst stonden aantal en pijltje links (de naam is daar verborgen).
- Deel 5zE7 in dom-mappen, drie mutaties. Alleen de geraakte delen en de mutaties gedraaid.
- Na de push: de opmaaktest op GitHub was rood (lokaal overgeslagen). Twee dingen hersteld: de dichte kop Zonder lijst
  met de knop erin was 42 px (nu 41, padding-bottom 3 px), en volgorde en alles klappen samen in één kop stonden op
  ongelijke afstanden (nu 10/10/10). De twee opmaakcontroles daarop aangepast.

## 18ef — 202: het veld Tags groeit mee (12 dec)

- #mapTags en #lijstTags: geen wrap="off" meer, klasse groeit (pre-wrap, geen scroll), eenRegel(tagsEl, true) zodat
  vakGroei de hoogte zet, zoals bij de naam. Tests in dom-archief, opmaakcontrole, twee mutaties.

## 18eg — 203: mapscherm, knoppen recht onder elkaar (12 dec)

- Alles klappen alleen in de kop Zonder lijst stond 4 px links van de volgordeknop van Favorieten eronder, het aantal
  8 px. CSS #mapScherm .kopbalk > .alleskl (left 6 px, margin-left -8 px); opmaakcontrole erbij (gemeten: midden van de
  iconen, rechterrand van de aantallen en pijltjes).

## 18eh — 204: lezen en menu bij mappen en lijsten (12 dec)

- Fout: veegStart sloot alleen .actierij, .gedaanrij en .kopbalk uit; een veeg op een .maprij was dus ook een tabveeg
  (leesvenster open en naar Lijsten). Nu VEEG_RIJ + .kopbalk. Met echte aanraking nagelopen (CDP).
- Notitie en link onder de kop van map- en lijstscherm weg (.kopnotitie en CSS weg; de inspringing van eerder vandaag
  vervalt). kopLeest: icoon en naam in de kop openen mapLijstLezen. mapSchermStand.kopVol weg; kopKlapbaar blijft voor
  het backupscherm (het uitklappen daar heeft nu geen eigen schermtest meer).
- Lijsten: .lijstkop[data-lijst] in VEEG_RIJ (touch-action, vlak tijdens vegen); veegActies behandelt hem als lijst in
  de gekozen map.
- Menu van map en lijst: altijd Bewerken; Volg link als er een veilige link is.
- Deel 5zE8 in dom-mappen; tests in dom-mappen en dom-lijsten aangepast; tien mutaties erbij, vier vervallen.

## 18ei — 205: compact menu van een regel (12 dec)

- rijMenuKeuzes: punaise en de drie prioriteiten als ['iconen', [...]] vooraan; rijMenuOpen tekent ze als .menuiconen
  (knoppen .mic met de naam voor de schermlezer, aria-checked voor de stand). Focus bij openen op de eerste regel.
- aantalHoe(n): verder dan 99 dagen of weken ">99" en te laat "<99" (regel en datumveld); test in 5z49, twee mutaties.

## 18ej — 206: Gedaan met vlagfilter (12 dec)

- Instelling gedaanVlag (KEUZES, per apparaat); gedaanTonen zet volg aan met voorVolg = het standaardfilter, als er iets
  gevolgd wordt en niet vanuit zoeken. Deel 5zE9 in dom-archief, drie mutaties.

## 18ek — 207: zoekmenu compact en overal gelijk; zoektekens & en > (12 dec)

- zoekTekens (kern): & herhaal, > volg; tekensTekst, filterPast en filterAan mee. Met & of > geen nieuw item.
- zoekMenu(knop, vak, regels, iconen): regels met tekst en één rij .menuiconen; Gedaan krijgt een menu.
- tekenMappen: - = Overig; tekenLijstBeheer: * = favoriete lijsten, - = ook de lijsten onder Overig (blok open);
  tekenLog: herhaalNu, volgNu en filterNu uit knop of teken.
- Delen 5zEA (dom-archief) en 5zEB (dom-mappen), kerntest, opmaakcontrole; achttien mutaties verplaatst, dertien erbij.

## 18el — 208: een losse # onderaan een notitie telt niet (12 dec)

- schoonNotitie (kern): onderaan ook regels met alleen "#" weg. Kerntest, schermtest (knop Tag, Escape: geen vraag),
  kernmutatie.

## 18em — 209: stap 1, periodes en schakelaars (12 dec)

- FILTER_SOORTEN zonder herhaal; lijstenStand.herhaal; lijstenBlokken krijgt herhaal (acties gefilterd, notities weg,
  volgorde als het vroegere filter bij Alles); inFilter zonder herhaaltak.
- tekenLijstenFilters: de knop Herhaal als .filter.aanuit met het aantal in de gekozen periode; herhaalAlles() voor
  vasthouden en het rechtsklikmenu. CSS .aanuit[aria-pressed=true] (niet .schakel: die klasse is de schuifschakelaar van Instellingen en legde een rondje over het icoon; gezien op de schermafdruk, niet door de tests): kader in --schakel met color-mix.
- Gedaan: vlag en Herhaal met dezelfde klasse (geen vol vlak meer).
- Tests in dom-lijsten aangepast en uitgebreid, kerntest van inFilter, drie opmaakcontroles aangepast en één erbij,
  zeven mutaties verplaatst (één vervallen), acht erbij.

## 18en — 210: stap 2, sneltoetsen, overzicht en hints (12 dec)

- SNELTOETS: Digit5..8, Comma, Period, KeyH, KeyV via filterToets (tikt de knop aan); Alt+Shift+/ opent
  sneltoetsenTonen() (tabel TOETSEN); regel in het titelmenu met een eigen icoon TOETSEN_IC.
- Hints: één mouseover-luisteraar zet title uit aria-label of de verborgen naam plus data-toets of HINT_TOETS; niets bij
  het tekenen. Instelling hints (KEUZES), veld alleen zichtbaar met een muis.
- Deel 5zEC in dom-app, opmaakcontrole voor het overzicht, dertien mutaties.
- 210 (vervolg): de hint van een filter zegt wat hij toont (FILTER_UITLEG, data-uitleg); grootte van het mapbestand in
  het leesvenster (grootteTekst); LOG_KEUZES met 1000 (meer vraagt een nieuw formaat: regel 1605 keurt een hogere
  waarde af in een oudere versie).

## 18eo — 211: stap 3, het toetsenbord in de lijst (12 dec)

- Eén keydown-luisteraar: lijstStops() (regels en klapbare koppen, niet verborgen), naarStop, eersteRegel (Alt+J en pijl
  omlaag in het zoekvak), pijltjes, Home en End, Escape; op een kop pijl links en rechts; op een regel spatie (het
  rondje), Shift+spatie (vinkvolg) en REGEL_TOETS via regelKeuze (de keuzes van rijMenuKeuzes, dezelfde bron als het
  menu); typen buiten lijst en tekstvak zet de focus in het zoekvak.
- In de browser met een echt toetsenbord nagelopen (Alt+/, pijl omlaag, Escape, Alt+J, typen komt in het vak).
- Deel 5zED in dom-app (jsdom kent geen opmaak: offsetParent nagebootst), dertien mutaties.
- 212: pijl omhoog op de bovenste stop gaat naar het zoekvak (spiegelbeeld van pijl omlaag in het vak); test en mutatie erbij.
- 213: het menu van map en lijst zegt "Leesvenster" (de eigen naam "Lezen" weg, VEGEN_NAAM geldt).

## 18ep — 214: stap 4, knoppen bij de muis (12 dec)

- Eén balk (balk.el) die naar de regel onder de muis of met de focus verhuist (mouseover, focusin en focusout op het
  document); geen knoppen in elke regel. De keuzes komen uit veegActies (balkKeuzes), de punaise uit het menu
  (regelRegel). Vlakken in plaats van knoppen: een Gedaan-regel is zelf een knop; de klik wordt in de vangfase opgevangen.
- regelKeuze: het leesvenster (R) werkt nu ook als het niet in het menu staat.
- Instelling muisknoppen (KEUZES, per apparaat). In de browser met de muis nagekeken (plaats links van het uitroepteken,
  36 px hoog, hints).
- Deel 5zEE (13 controles), tien mutaties.
- 215: de vlag in het rijtje van Gedaan gevuld bij een gevolgde regel (act.volg.aan); controle en mutatie erbij.

## 18eq — 216: stap 5, slepen met de muis (13 dec)

- Eigen aanwijzer-afhandeling (pointerdown op #midden, pointermove/up op het document; geen HTML-slepen): sleep-stand,
  sleepKop (het doel onder de muis; de eigen lijst niet), sleepSchuif (meeschuiven per beeld bij de rand), sleepStop.
  Het doel komt uit het doel van pointermove (de muis heeft geen vaste greep), bij meeschuiven uit elementFromPoint.
- De klik direct na het loslaten telt niet (60 ms); eerst 400 ms, maar dan slikte hij ook een snelle klik op Ongedaan
  maken (gevonden met de test).
- In de browser met de muis nagekeken (kaartje, kader, lichte regel, melding). Deel 5zEF (12 controles), elf mutaties;
  opmaakcontrole voor stap 4 en 5.
- Volledige reeks na stap 5 (13 dec): kern 246, schermreeks 1638, opmaak en toegankelijk zonder fouten. Een test in dom-lijsten (5zCR) had een vaste datum (5 dec) en viel na middernacht buiten de afgelopen week: nu gisteren.
- 217: de aanwijs-markering van de knoppen bij de muis weg; kerntest erbij.

## 18er — 218: opsommingen in een notitie, stap 1 (13 dec)

- Kern: bolRegel, bolTekst, bolEnter; schoonNotitie laat ook een los streepje onderaan vallen. Tonen: notitieTekstIn
  (voluit met blokken nrun/nbol, in de lijst alleen tekst). Bewerken: knop Opsomming (regelErbij 'bol'), Enter via
  beforeinput (ook het schermtoetsenbord), vakVervang via execCommand (Ctrl+Z blijft werken), anders setRangeText.
- In de browser getypt en nagekeken (Enter, dubbele Enter, Ctrl+Z, leesvenster).
- Kerntests (251), deel 5zEG (12 controles), 7 kern- en 8 schermmutaties rood. Reeksen bewerken, archief en lijsten.
  De opmaaktest gaf twee verwachtingen die bij de derde knop horen (aantal notitieknoppen; een merkknop minder in de
  kop met het toetsenbord); bijgewerkt, opnieuw draaien na stap 2.

## 18es — 219: genummerde lijstjes, knop Nummer, schakelaar Lijstjes (13 dec)

- Kern: numRegel; bolEnter geeft bij een nummer [van, tot, nieuw, cursor] en neemt de doortellende regels eronder mee
  (hernummeren bij Enter). Tonen: nnum met het nummer in een eigen vak (flex). regelErbij 'bol' en 'num' in één tak.
- Instelling lijstjes (KEUZES); categorie Notities in Instellingen; na wisselen actieGeheugen.clear().
- In de browser getypt (telefoon 320 en 390 px): vier knoppen passen, tussenvoegen hernummert.
- Kerntests (253), deel 5zEH (13 controles); 9 kern- en 18 schermmutaties rood.

## 18et — 220: vet, leesstand in het bewerkscherm, kopiëren met opmaak (13 dec)

- Kern: vetDelen (stukken met hun plek), notitieHtml. notitieTekstIn bouwt nu uit stukjes tekst die hun plek in de
  getypte tekst kennen (van); zonder lijstje en zonder sterretje blijft het één textContent (snelle weg).
- Leesstand in notitieKnoppen (dus bewerkscherm en Gedaan-venster): .notlees naast het tekstvak, klasse leest op de
  omhulling; caretPositionFromPoint/caretRangeFromPoint voor de plek van de tik; regelErbij roept eerst leesUit.
- naarKlembord: ClipboardItem met text/plain en text/html, anders writeText.
- In de browser (telefoon, aanraken): leesstand en tekstvak even groot, de tik op "volkoren" zet de cursor midden in
  dat woord, het klembord heeft beide vormen.
- Kerntests (255), deel 5zEI (17 controles), 9 kern- en 18 schermmutaties; opmaakcontrole voor de leesstand.
- 220 (vervolg): een verborgen tekstvak kan geen focus krijgen (de oude tests en de tagkeuze liepen daarop vast): het
  tekstvak komt zelf uit de leesstand als het de focus krijgt (vak.focus). Daardoor waren drie stukjes code dubbel
  (mutaties bleven groen): weggehaald. Voor de schermlezer is de leesstand een alleen-lezen tekstvak (axe: de naam van
  een knop moet zijn tekst bevatten). Opmaaktest: metingen aan het notitievak nemen nu de omhulling; met vier
  notitieknoppen en het toetsenbord 0, 0, 1 en 2 merkknoppen in de kop (280–420 px).
- Volledige reeks: kern 255, schermreeks alle onderwerpen groen (bewerken 226, archief 205, lijsten 514, mappen 283,
  sync 172, app 204, gegevens 78), opmaak en toegankelijk zonder fouten.

## 18eu — 221–223: datumregel, filter op vandaag, menu van een regel (13 dec)

- 221: nadrukLengte en dagIn met een soort; het woord in <b class="dw">; VANDAAG_PAD (de tekening van Events, uit die
  repo gelezen); klasse opvandaag op de regel (geen :has: goedkoper bij lange lijsten).
- 222: totVandaag (kern); lijstenStand.vandaag en alleenVandaag in lijstenBlokken; de knop Nu wisselt; zoekteken punt
  (zoekTekens, filterPast met de dag één keer per gelezen vak); Alt+6 wisselt rechtstreeks (geen klik: twee keer snel is
  geen dubbeltik); rechtermuisknop op Nu.
- 223: rijmenu met twee schakelaars; de kaderregel en de uitzondering in regelRegel (tweede ! naar neutraal) weg: de
  schakelaar doet dat zelf.
- Tests: kern 258; delen 5zEJ (8) en 5zEK (14); bestaande menutests bijgewerkt; opmaakcontrole voor de datumregel.
- Gevonden met de mutaties: op zondag is "deze week" gelijk aan "vandaag", dus de proef zet de klok van het venster op
  woensdag; Alt+6 op het gekozen Nu deed niets (filterToets sloeg een gekozen filter over): wisselt nu rechtstreeks.
  Rechtermuisknop op Nu: "Alleen vandaag" / "Hele week".
- Volledig: kern 258; reeksen lijsten 536 (voor de laatste aanvulling van 5zEK), mappen 283, app 204, bewerken 226,
  archief 205; opmaak en toegankelijk zonder fouten; de mutaties van deze drie stappen rood.

## 18ev — 224–225: maandkoppen, Archief opruimen, tot 5000 regels, Alleen op wifi (13 dec)

- 224: tekenLog: maanden en perMaand over alle regels van het filter; zicht (zonder de dichte maanden) en dan pas
  "per keer"; maandKop en maandenTot (ook de dichte maanden tussen en na de getoonde regels); de klapstand in
  gedaanAnders ("m:jjjj-mm").
- 225: maandenTerug (kern); archiefOpruimLijst en de knop (handelen met weg per regel, voor de gekozen map);
  LOG_KEUZES en LOG_BEWAREN tot 5000, FORMAAT 135295D-225 met een lege omzetting; verbindingSoort, wifiWacht,
  sync.wifi en sync.eenmaal in syncRonde.
- Op de schermafbeelding gezien (tests en check_app waren groen): de nieuwe regel in Instellingen was niet afgesloten en
  slokte de regel Logboek op. Hersteld, met een opmaakcontrole erbij.
- Tests: kern 260; delen 5zEL (11), 5zEM (8), 5zEN (10). Dat een apparaat een nieuwer bestand niet overschrijft stond al
  in dom-gegevens ("nieuwer formaat: melding, niets geschreven").
- Volledig na 225: kern 260; schermreeks bewerken 226, lijsten 539, mappen 283, archief 224, app 204, sync 182,
  gegevens 78; opmaak en toegankelijk zonder fouten; de mutaties van deze stappen rood. De archiefproeven van vóór de
  maandkoppen draaien met alle maanden open (startOud in dom-archief).

## 18ew — 226: & en . bedienen de knoppen, Nu groen op vandaag, filterbalk blijft staan, Vandaag in menu en muisknoppen (13 dec)
- Herhaalicoon in de menu's: de tekening nam de gevraagde kleur niet over (stroke stond vast op currentColor); nu een
  plaatshouder met currentColor als standaard. Kerntest erbij.
- & (Lijsten en Gedaan) zet de knop Herhaal aan of uit en gaat uit het vak; . (Lijsten) zet Nu op vandaag of terug naar de
  week. Met / of * ervoor blijven het zoektekens; in een geopende map (geen knoppen) ook. > in Gedaan is niet gewijzigd.
- Nu op vandaag: de knop is groen (KLEUR.vandaag, met donkere omzetting).
- De filterbalk van Lijsten is sticky (top 14 px, een vlak erachter via ::before zodat de maat van de balk gelijk blijft);
  inBeeldStap rekent de balk mee als vaste kop; scroll-margin-top op de knoppen in de lijst voor het lopen met de pijlen.
- Vandaag: in het rijmenu links van de punaise en bij de muisknoppen; zet de datum op vandaag (actieMerk), groen als dat
  al zo is (dan doet hij niets), grijs anders; niet bij een notitie.
- Tests: 5zEK, 5zEA, 5zEB, 5zEE en twee controles in 5zAx (rijmenu) bijgewerkt; opmaak: vaste balk, vijf muisknoppen, vier
  iconen in het menu. Mutaties: twaalf nieuw, alle rood.
- Daarna (zelfde versie): > in Gedaan bedient de vlagknop zoals & de knop Herhaal (gedaanVolgWissel, gedeeld met de knop);
  het teken gaat uit het vak. 5zEA bijgewerkt, drie mutaties.
- Gemeld door de gebruiker: een notitie met opmaak is in het bewerkscherm niet te bewerken. Niet na te bootsen (tik en klik, telefoon-
  en laptopformaat, op vet, opsomming, nummer, lange notitie; ook gemeten dat het tekstvak tijdens de overstap niet verborgen
  is). Niets gewijzigd; wacht op wat hij precies ziet.
- Gevonden (alleen op de laptop): stand loopt na elke pointerdown en bouwde de leestekst opnieuw op; met de muis zit
  er tijd tussen indrukken en loslaten, het aangeklikte stukje was dan weg en de klik kwam niet aan. Alleen met opmaak (de
  tekst bestaat dan uit losse stukjes). Nu alleen opnieuw opbouwen als de tekst anders is. Test in 5zEI, één mutatie.
  De proeven misten het omdat een nagebootste klik geen tijd laat tussen indrukken en loslaten.
- Tags in het tabblad Mappen per map (keuze A): de bron van het zoekvak geeft groepen (naam, icoon, notities); tagKeuze
  tekent per groep een kopje (role group, de kop zelf aria-hidden) met de tags eronder, zonder aantal; een groep zonder
  passende tag valt weg, ook bij doortypen. Uit het overzicht, niets opgehaald. Een tik op een tag opent het bewerkscherm van die map
  (mapBewerken; de map zelf wordt niet geladen). Deel 5zEO (5), vier mutaties rood.
- Volledig na 226 (vóór de push): kern 261; schermreeks 1751 (bewerken 227, lijsten 539, mappen 291, archief 227, sync 182,
  app 207, gegevens 78); opmaak en toegankelijk zonder fouten. Gepusht als 1b3c827.

## 18ex — 227: zoektekens weer los van de knoppen, met oplichten (13 dec)
- De gebruiker probeerde 226 (het teken bedient de knop en verdwijnt) en koos daarna: het vak is een tijdelijke zoekopdracht, de
  knoppen blijven wat ze waren. Eerst half gebouwd en weer weggehaald: vak en knop als één toestand (twee kanten op).
- & . > blijven in het vak en filteren zoals vóór 226 (filterPast; in Gedaan herhaalNu, volgNu, filterNu). Oplichten:
  tekenLijstenFilters leest de tekens (Herhaal aan; Nu met de stip en klasse licht, of groen gevuld als Nu gekozen is);
  in Gedaan onthoudt gedaanStand.licht welke tekens er staan en tekent de knoppen opnieuw als dat wisselt.
- Tests: 5zEA, 5zEB en 5zEK terug naar de zoektekens, met controles voor het oplichten; tien mutaties rood.

## 18ey — 228: robuustheid uit de vergelijking met Thuis (13 dec)
- Zestien punten uit Thuis naast Doen gelegd; per punt besloten. Gebouwd: 1+2, 4, 5, 11, 12, 13, 16. Niet: 9 (blijft
  fataal), 7, 10; 3, 6, 8, 14 en 15 had Doen al of zijn niet van toepassing.
- Bij het bouwen gevonden: het overzicht zei dat Doen aanmelding en map elke ronde vers leest; dat klopte niet, kvGet
  onthoudt auth en map per venster (KV_GEHEUGEN). Een tweede venster bleef dus synchroniseren na afmelden. aanmeldingVers
  leest ze nu vers (elke ronde en vóór naRondeOpslaan) en maakt het venster leeg als de aanmelding weg is.
- metGrens: bij een download met een leesbare stroom per stuk een nieuwe klok; AbortError geeft traag (blijft ook
  geenVerbinding voor de bestaande plekken); sync.traag, wolkje, Instellingen, vanzelf opnieuw (ook zonder wachtrij).
- MAX_BESTAND 20 MB: ophalen geeft TE_GROOT in plaats van de inhoud, leesBestand maakt er reden te-groot van; OPSLAG.inhoud
  (Backups) gooit een fout. OPSLAG.bestaat vóór de dagbackup. recordUitJson: schoonTekst op de naam.
- test-kruis.cjs, in tests.yml bij de kernstap (fetch-depth 0, VORIGE_REF = de vorige push). Nagegaan met een formaat
  zonder omzetting: faalt. De wissel van vanochtend (276 naar 225) is er nu ook echt mee nagespeeld: goed.
- Tests: kern 263; delen 5zEP (3), 5z67 (+3), 5zCC (+1), "bestand: geen UTF-8…" (+3); hulp-dom: size bij een bestand en
  een trage download in stukken. Mutaties: achttien nieuw, alle rood.

## 18ez — 228 vervolg: review op werking, gegevens, veiligheid en snelheid (13 dec)
- Acht bevindingen, per punt besloten. Gebouwd: Vandaag (Ongedaan maken, een uitstel eraf, niet bij een herhalende actie
  met een periode: daar staat de knop er niet, in plaats van grijs, want grijs is al "nog niet vandaag"); de prestatietest
  met een archief van 5000 regels (openen, Alles, zoeken, lezen, ronde; grenzen 2,5x de meting); WEG_MAX van 2000 naar
  10000 (nagespeeld in 5zEQ: bij 3000 opgeruimde regels verstuurde een tweede venster de rest nog eens, één schrijfronde
  te veel, verder zonder gevolgen); de voornaam uit alle huidige bestanden (voortaan alleen de datum).
- Niet gebouwd: dataverbruik per wijziging (staat bij Bewust niet in ontwerp.md, met twee opties voor later); de
  werkstroomstappen blijven op een versielabel. Op GitHub door de eigenaar zelf: de hoofdtak beschermd (geen geforceerde
  push, niet verwijderen; staat aan sinds 13 dec), e-mailadres privé houden.
- Gemeten bij de review: bestand met 5000 archiefregels 0,4 tot 1,5 MB; kern lezen 35 ms, ronde 31 ms (node); in de
  browser vier keer vertraagd Gedaan openen 58 ms. Kopiëren met opmaak ontsnapt HTML; de mapkleur komt uit een vaste lijst.
- Volledig vóór de push van 227 en 228: kern 263; schermreeks 1771 (bewerken 227, lijsten 543, mappen 290, archief 227,
  sync 190, app 213, gegevens 81); opmaak, toegankelijk, prestaties en kruistest zonder fouten. Gepusht.

## 18fa — 135295D-001: tweede review en eigen punten, eerste ronde (13 dec)
- Versiestempel: het datumdeel loopt weer mee (hex van de datum, volgnummer per dag vanaf 001), met de hand gezet zoals de
  gedeelde afspraak zegt; update_cache_version.py blijft van het stempel af. 135295D-001 volgt op 1352952-228 (groter als
  getal, dus de melding Nieuwe versie werkt).
- Nachtreeks: 5zEP (twee vensters), 5zEQ (3000 regels) en het nieuwe 5zER (trage download, uit 5z67 gehaald) staan in
  TRAAG en draaien alleen voor hun eigen mutaties.
- aanmeldingVers onthoudt zijn uitkomst niet meer (viel het lezen samen met het wegschrijven van een nieuwe aanmelding,
  dan bleef de oude stand staan). De kern laden staat één keer in test-hulp.cjs (kernLaden), voor kerntests en kruistest.
- Te groot: ophalen geeft { item, teGroot }; de drie plekken die de inhoud lezen handelen het zelf af (geen afgesproken
  tekst meer door leesBestand). Een afgebroken verzoek is traag of geenVerbinding, nooit allebei.
- Gedaan bijhouden: grijs regeltje "Huis: 312 van 5000" (gekozen map); het getal achter Archief opruimen is weg.
- Lokale backup: toestemming voor de eigen map direct na de tik (vóór het ophalen van de mappen); per bestand bijgehouden
  of het in de map staat, de rest naar Downloads; de melding zegt in de map, deels of Downloads; de reden in het logboek.
  Aanleiding: op de laptop "geen toegang, staat in Downloads" terwijl de backup in de map stond; de oorzaak is niet
  vastgesteld, het logboek moet het bij een volgende keer laten zien.
- Een spatie vooraan in het zoekvak schakelt de tekens uit (ook @ en =); het overzicht Sneltoetsen heeft een groep Zoekvak.
- Gemeld: het aantal naast de vlag in Gedaan was met de vlag aan niet te lezen in de lichte stand (wit op een lichte tint,
  nog van toen aan een vol vlak was); nu in de kleur van de vlag, met een opmaakcontrole op contrast in licht en donker.

## 18fb — 135295D-001: tweede ronde (13 dec)
- Notitie: potlood in het notitieveld (bewerken aan en uit), rechtermuismenu in de notitie (Bewerken met een vinkje en de
  vier notitieknoppen, die het bewerken aanzetten), Escape in twee stappen. Het vanzelf aangaan bij een tik blijft.
- Een notitie van één regel houdt één icoon (keuze A): het notitie-icoon wisselt tijdens het bewerken met het potlood,
  het veld blijft één regel hoog. Afgewezen: bij bewerken naar twee regels groeien (alles eronder schuift 32 px) en het
  potlood rechts in het veld (de tekst wordt smaller). Of een regel afbreekt wordt gemeten, alleen als tekst, stand of
  breedte verandert.
- Gemeld vanaf de telefoon: de vervolgregel van een opsomming stond een paar px te ver naar rechts. Oorzaak: een vaste
  inspringmaat (1,15 em) die alleen bij het lettertype van de laptop ongeveer klopte. Het bolletje staat nu in een eigen
  vak, zoals het nummer; de opmaaktest meet dat elke vervolgregel precies onder de eerste begint.
- Smal venster is een rondgang: rechts, links, normaal, met een icoon per stand (moveTo; niet op een echt scherm of met
  twee beeldschermen geprobeerd).
- Knoppen bij de muis: zelf kiezen welke en in welke volgorde (alle handelingen uit het rechtermuismenu; schakelaar en
  greep per knop; per apparaat). Overwogen: alleen de vijf bestaande aan of uit; gekozen is alles, omdat de voorkeur per
  handeling pas in gebruik blijkt. De bewaarde keuze is "code+" of "code-" per knop; een onbekende code vervalt, een
  nieuwe knop komt er uit achteraan bij.
- Sneltoetsen: het overzicht ook via Instellingen › App.
- ontwerp.md: de alinea's van 13 dec staan op hun plek in het hoofdstuk, zonder datum en voorgeschiedenis.
- De opmaakcontrole van Archief opruimen ging nog uit van het getal achter de regel (weg sinds 18fa); bijgewerkt.
- Gevonden door de volledige reeks: na een 401 werd geen nieuw token gehaald (5z74 rood sinds 18fa). Oorzaak: sinds het
  vers lezen van de aanmelding zijn geheugen wist, kon een lezing die al onderweg was zijn oude uitkomst terugzetten
  nadat het token ongeldig was gemaakt. Vergeten telt nu mee (kvVergeet): een lezing van vóór het schrijven zet niets
  meer in het geheugen. Les: 18fa was niet met de sync-reeks gedraaid.
- De lege kop Vastgezet (er staat alleen in een andere map iets vast) toont zijn aantal: 0.
- Taglijstje bij # in een notitie: stond boven het veld en had daar in het bewerkscherm ruimte voor twee regels. Nu bij de
  cursor (keuze A; afgewezen: een vaste strook boven het toetsenbord, en boven of onder het veld), met groepjes lijst,
  map en overig. Tab, spatie en pijltjes vullen bij # nog niet aan (alleen bij @ en =); voorstel ligt voor.
- Gemeld: met Herhaal aan toonde Alles ook de lijsten zonder herhalende items. Bij Alles blijft een lege lijst bewust
  staan, maar de Herhaal-knop telde daar niet als filter (het teken & wel). Nu wel; kerntest erbij.
- Alleen morgen in het rechtermuismenu van Nu (alleen laptop, zo gevraagd): los van de week, want morgen kan in de
  volgende week vallen. Vastgezet blijft erboven staan, zoals bij elk filter.
- Toetsen bij het taglijstje (keuze A): Tab, pijltjes en Enter; de spatie bewust niet. Eén luisteraar in de vangfase, zodat
  de eigen toetsen van het vak (Enter in een opsomming, Enter in het zoekvak) er niet tussen komen.

## 18fc — 135295D-002: slimmer schuiven in vensters met velden (13 dec)
- Gemeld met een schermafbeelding (naam afgekapt in het bewerkvenster van een map). Gevonden: het venster was hooguit 80%
  van de zichtbare hoogte, ook met het toetsenbord open; het middendeel kon niet schuiven, dus Opslaan viel weg; de browser
  verschoof het hele venster om het veld te tonen en liet dat staan. Gekozen: A (vaste kop en knoppenrij, volle hoogte bij
  typen, veld met ruimte in beeld, terug naar boven); B was alleen het herstel.
- Het toetsenbord is nagebootst met een lager scherm (jsdom en Chromium); op een echte telefoon niet geprobeerd.
- De proefinstelling voor het toetsenbord uit 18cr bestaat niet meer; er is één stand (resizes-content).

## 18fd — 135295D-003: altijd één icoon in het notitieveld (13 dec)
- Gemeld vanaf de telefoon: bij een notitie van twee regels stak het potlood tijdens het bewerken onder het veld uit
  (de minimale hoogte verloor het in het bewerkscherm van de 48 px van `#actieScherm textarea`).
- Daarop gekozen (A): altijd één icoon. In rust het notitie-icoon, tijdens het bewerken het potlood op dezelfde plek,
  zonder vlak. Het potlood staat er alleen als er bewerkt wordt; een tik stopt het. Vervalt: twee iconen onder elkaar,
  het meten of een regel afbreekt, het ophogen van het veld (en daarmee de fout hierboven), en het potlood als
  aan-knop in rust (aanzetten blijft met een tik in de tekst of het rechtermuismenu). Opvullen als teken voor aan is
  bekeken: de vorm heeft bijna geen binnenkant, het verschil is niet te zien.
- De 0 in de lege kop Vastgezet stond 8 px links van de andere aantallen: een lege knoppengroep in de kop nam nog een
  tussenruimte in. Een lege groep neemt nu geen ruimte; de opmaaktest meet de afstand tot de pijl.
- Taglijstje bij doortypen: één rij, de tag links en de herkomst (lijst of map) rechts; bij alleen # blijven de groepjes.
  Mockup van vijf situaties voorgelegd en zo gebouwd, ook voor het tabblad Mappen.
- Gemeld: het taglijstje kwam in een notitie niet altijd op. Oorzaak: het sloot bij elke verschuiving van het scherm,
  ook als de app zelf schoof (veld groeit, cursor in beeld, toetsenbord op); sinds 18fc schuift de app vaker. In een
  notitie schuift het lijstje nu mee met de typregel en sluit het pas als die uit beeld is.
- Schakelaars aan (keuze A): alleen een rand, de lichte vulling is weg (rustiger, en duidelijker naast het volle vlak
  van de periode). Gevonden bij het vergelijken: het aantal naast de vlag was uit grijs en aan gekleurd, terwijl de
  aantallen op Lijsten altijd de kleur van hun icoon hebben; en de rand viel weg zolang de knop na een tik de focus
  hield (stilfocus haalde elke schaduw weg). Beide rechtgezet.
- Opnieuw gemeld (de 0 bij Vastgezet) en nu in elke soort kop gemeten: bij Uitgesteld (en elke kop zonder knoppen) stond
  het aantal 4 px verder naar rechts dan bij een lijst, omdat de losse pijl 20 px breed is en de pijlknop 28. De losse
  pijl staat nu in een vak van dezelfde maat. Cijfers in een kop zijn even breed (tabular-nums): een 0 stond met zijn
  midden links van een 1. De opmaaktest meet nu alle koppen zonder knop tegelijk, en de breedte van de cijfers.

## 18fe — 135295D-004: Versturen na en de ruimte onder een melding (13 dec)
- Versturen na: instelbaar per apparaat. Gevraagd waren twaalf keuzes tot 10 minuten; gebouwd zijn er vijf tot 2 minuten,
  omdat de vaste ronde (elke 3 minuten) toch verstuurt wat wacht: een langere keuze zou niets doen. Bij het verlaten
  van de app en bij Nu synchroniseren gaat het altijd meteen.
- Tags blijven zoals ze zijn (overal in de notitie); alleen op de laatste regel is afgewezen.
- Ruimtes: onder een melding stond 22 px tot de filters (8 van de melding plus 14 van het scherm); nu 14. Onder de
  filters blijft 12 px: dat is bewust gelijk aan de ruimte tussen de blokken en aan het tabblad Gedaan (drie bestaande
  opmaakcontroles). Op twee schermafbeeldingen oogde het 10 px, op een latere 12; vermoedelijk stond de lijst daar een
  paar px geschoven onder de vaste filterbalk. Niet na te bootsen.
- Datumregel: overal een punt tussen hoe ver en wanneer (keuze D). Er stond wel een punt na het aantal (+3d, −2d) en geen
  na gisteren, vandaag en morgen. Overwogen: nergens een punt (korter, maar bij later twee getallen tegen elkaar).

## 18ff — 135295E-001: pre-release review, stap 1: gegevens (14 dec)
- Review van 13/14 dec: eigen onderzoek van het taglijstje (108 metingen) en twee onafhankelijke reviews met
  bewijsscripts. Zestien punten één voor één voorgelegd en besloten; gebouwd in drie stappen. Dit is stap 1.
- Punt 1 (hoog): een ronde kortte het archief in met de instellingen van vóór de ronde, of met de standaard op een nieuw
  apparaat (800 → 500 regels, een item van 5 maanden weg). De instellingen komen nu uit het hoofdbestand van die ronde;
  onbekend = niet opruimen en niet inkorten.
- Punt 8: een map zonder kopie ging vóór het hoofdbestand, telde als onbekend en zijn wachtende wijzigingen vervielen.
- Punt 5: na een afgebroken ronde werd de kopie van wat al geschreven was nooit bewaard (de volgende ronde sloeg dat
  bestand over).
- Punt 7: kvSet, kvSetWachtrij en kvDel luisterden niet naar onabort: de belofte hing, geen melding, sync.bezig bleef aan.
- Punt 6 (keuze B): Alleen op wifi haalt een map zonder kopie niet op; de lijst zegt "Wacht op wifi" met Nu ophalen.
  Het ontwerp beloofde ophalen; aangepast.
- Punt 14: onbekende prioriteit of afvinkdatum liet het scherm omvallen; zonder verbinding terugzetten werd meteen
  opgeruimd; terugzetten met lagere bewaarinstelling zegt dat vooraf; na afmelden in een ander venster schrijft een
  lopende ronde geen backupdag of logregel meer.
- 135295D-004 (Versturen na, de punt in de datumregel, 14 px onder een melding) is niet apart gepusht en zit hierin.
- De volledige reeks vond nog een gevolg van de punt in de datumregel (18fe): de vastgelegde datumvormen (255 gevallen, app-reeks) waren niet bijgewerkt; die reeks was toen niet gedraaid. Opnieuw vastgelegd; alleen de 24 regels met gisteren, vandaag en morgen verschillen.

## 18fg — 135295E-002: pre-release review, stap 2: schermen (14 dec)
- Punt 2 (hoog): het bewerkscherm kon 28 px opzij schuiven: de regel voor alle velden van het bewerkscherm won van de
  breedte van het onzichtbare datumveld van Uitstellen. Opmaakcontrole erbij: geen tabblad of bewerkscherm breder dan het beeld.
- Punt 3 (hoog): een tik in een notitie zonder opmaak zette de cursor aan het eind; gewone tekst onthield zijn plek niet.
- Punt 9: "toetsenbord open" stond er twee keer en onthield alleen de grootste hoogte: na een hoger venster zag de app
  een lager venster als toetsenbord. Nu één functie (toetsenbordOpen); de volle hoogte volgt een wissel zonder focus in
  een tekstveld; met alleen een muis nooit.
- Punt 10: focus met het toetsenbord. focusPlek/focusOpPlek zetten de focus terug op dezelfde plek na opnieuw opbouwen
  (filterknoppen, Instellingen, Knoppen bij de muis); het potlood is geen Tab-stop; een tag met Tab of Enter houdt de
  focus in het zoekvak.
- Punt 11: Sneltoetsen is met het toetsenbord te schuiven (het overzicht krijgt de focus).
- Punt 12: de knoppen bij de muis: zoveel als passen; rondje en 120 px tekst blijven vrij.
- Punt 13: boven 12 px op elk tabblad (was 14), onder een melding ook 12. De kop van de bewerkschermen (-14 px naar
  boven) en de kop van Gedaan zijn mee aangepast, zodat daar niets verschuift en Lijsten en Gedaan gelijk blijven.
- Punt 15: rood in het menu in donker (contrast 4,3 → 5,7); dubbeltik op Nu in Alleen morgen bleef niet op morgen;
  keuzegroepen één Tab-stop met pijltjes (één luisteraar voor alle groepen); taken bij een ander formaat ruimen
  zichzelf op (bijFormaatEven, bijFormaatBij: op de laptop bleven er per geopend bewerkscherm drie staan); vier dode
  [hidden]-regels weg; zichtHoogte en zichtBodem in plaats van zes keer uitgeschreven.
- Tests: deel 5zEX (29 controles), opmaak (marges, breedte, muisbalk, tik en Tab in de notitie), de toegankelijkheidstest
  opent nu ook het menu van een regel en Sneltoetsen, de prestatietest meet typen in een notitie (ook met het taglijstje open).
- Niet gedaan (besloten): volgorde van de muisknoppen met het toetsenbord; Smal venster onthoudt zijn stand niet.
- Het taglijstje (punt 4 en 15c, g, i) is stap 3.
- Gevonden bij de volledige reeks (niet door stap 2): de klokcontrole in 5zC4 faalde twee van de vier keer. Oorzaak in
  de app, al ouder: een tijd zonder gemeten klokverschil wordt op de minuut afgekapt, en na de correctie nog eens; met een
  paar ms netwerktijd in het gemeten verschil valt hij dan een minuut te vroeg. Valt de wijziging in de laatste seconden
  van een minuut, dan komt de afwijking boven de 2 min van de test. Na akkoord hersteld: na de correctie het midden
  van de minuut nemen en dan pas afkappen (deel 5zEY, faalt op de oude code).
- Gedaan-venster (gemeld 14 dec): wijzigingen verdwenen bij Terugzetten en Opnieuw (en, bewust zo ontworpen, bij het
  kruisje). Keuze A: overal eerst Wijzigingen opslaan?, zoals het bewerkscherm. Het venster maakt plaats voor de vraag
  (zoals bij Welke lijst?) en komt terug bij verder bewerken of een fout bij Opslaan. Kruisje en naast tikken worden in het
  venster zelf opgevangen (vangfase); Escape en de terugknop via de bestaande haak vraag van de laag. Deel 5zEZ (12
  controles, faalt op de oude code), negen mutaties rood.

## 18fh — 135295E-003: pre-release review, stap 3: taglijstje (14 dec)
- Het lijstje sprong boven de typregel als er onder minder dan 156 px was (de grens lag op een paar px: "springt"), rekende
  tot de onderrand van het scherm in plaats van tot Opslaan, en luisterde niet naar het verschuiven van het zichtbare deel.
- Instelling Taglijstje (per apparaat): Bij de regel (A, standaard) of Onderaan (B). Nooit meer boven de regel.
  A: past er onder de regel geen vier tags, dan schuift de notitie zodat de typregel bovenaan het zicht staat. B: een
  strook boven de knoppen, die kleiner wordt bij een klein zicht (eerste versie duwde de typregel onder de kop; gemeten
  en hersteld). Zo nodig tijdelijk ruimte onder de inhoud (padding), weg zodra het lijstje dicht gaat (MutationObserver
  op hidden, één plek voor alle manieren van sluiten).
- Gemeten in Chromium (nagebootst toetsenbord, 7 hoogtes × 2 standen): in alle 14 het lijstje onder de regel, binnen het
  zicht, de typregel in beeld. Het echte Android-toetsenbord is niet na te bootsen.
- 15c aria (controls, expanded, autocomplete, activedescendant); 15g lange tag afgekapt; 15i lijstje ook bij de pijltjes.
- Tests: deel 5zFA (11 controles, faalt op de oude code), opmaak (drie controles vervangen of nieuw, plus lange tag),
  zes mutaties rood.
- Sneltoetsen voor de notitie (gevraagd, keuze A): Alt+N, L, T, O, G. Eén luisteraar (vangfase) voor alle notities met
  notitieknoppen; welke notitie telt, bepaalt notitieVanNu (Gedaan-venster, anders het bewerkscherm, niets als er een
  ander venster boven staat). In het menu achter de naam, in de hint (data-toets) en in het overzicht. Deel 5zFB (10
  controles), zes mutaties rood; een zevende (stopPropagation weg) bleef groen en is gelijkwaardig: de weergavetoetsen
  doen in het bewerkscherm al niets. Weggehaald.
- Flikkeren bij kopiëren (gemeld, keuze A): de melding duwde de lijst achter het leesvenster 62 px omlaag en na 6 s terug.
  Tijdelijke meldingen zonder knop gaan nu naar een zwevende laag (#zwevend, z-index 30, boven een venster). Gemeten: de
  lijst blijft op dezelfde plek. Deel 5zFC, opmaakcontrole, drie mutaties rood.

## 18fi — 135295E-004: geen sneltoetsen in de menu's (14 dec)
- Gevraagd: kijken of alle rechtermuismenu's hun sneltoetsen tonen. Alleen de titelbalk en (sinds 003) de notitie deden
  dat; het menu van een regel, Gedaan, Mappen en de filters niet. Besluit van de gebruiker: overal weg (rustiger), wel
  alles in het overzicht. metToets en SMAL_TOETS zijn weg; de hints bij knoppen (data-toets) blijven.
- Het overzicht naast de code gelegd: alle Alt-toetsen stonden erin. Erbij: de menutoets (Shift+F10), de pijltjes in
  een menu en in een groep keuzes, en in de notitie Enter (bewerken), tags aanvullen en Escape (bewerken stoppen).
- Daarna gevraagd: Alt+D zet alleen de datum (zoals de log) op de plek van de cursor; in het overzicht "Datum bovenaan
  (log)". De toetsen blijven in de hints; alle knoppen zonder tekst nagelopen op elk scherm (lijst van hints per scherm):
  Escape bij sluiten en bewerken stoppen, Spatie bij het rondje, Alt+D en Alt+S bij Donker en Smal venster erbij; het
  mapicoon in Mappen had geen hint. Controles in 5zFB, vier mutaties rood.
- Daarna: Alt+T de tijd (uu:mm en een spatie) op de cursor; de toetsen voor Tag, Opsomming en Nummer weg (Alt+T, O, G);
  in het overzicht een kopje Notities (typen) met -, 1., #woord, *tekst*.
- Icoontjes (gemeld: het oogje leek klein): alle knoppen bij de muis en het menu van een regel gemeten. Oogje 14x10 (op
  17 px), Volg link 12 px, Verwijderen 13 px; in het menu het vinkje 11 px en Welke lijst? en de vlag 14 px, omdat het
  menu elk icoon in een vak van 20 px perste. Nu elk 14–17 px, het menu in de eigen maat (vak 24 px). Opmaakcontrole erbij.
- Vraag van de gebruiker over prio in het bewerkscherm (drie keuzes, elders twee): advies laten, voorgelegd.
- Prio in het bewerkscherm: laten (besloten).
- Lijsticoon in een kop (gemeld: "de lijst springt raar weg"): gemeten, het scherm ging van 1438 px gescrold naar 0.
  Oorzaak: tekenLijsten maakte de lijst leeg en riep daarna lijstKeusInvoer aan, dat het zoekveld meet (offsetLeft);
  met een lege lijst zet de browser de scroll dan op 0. Alleen met een gekozen lijst, dus alleen bij het lijsticoon.
  lijstKeusInvoer staat nu vóór het leegmaken. Opmaakcontrole erbij.
- Openklappen schuift niet meer (gemeld, keuze A): klapKlik roept alleen nog de klik aan; inBeeld blijft voor andere
  plekken (een nieuw item, terug uit het bewerkscherm). 5zDV omgedraaid (faalt op de oude code), mutatie rood.
- Smal venster onthouden (gevraagd, keuze A; in de review eerst "laten"): KEUZES.smal met stand en vorige grootte en
  plek. smalNakijken bij het starten en bij elk ander formaat: breder dan 400 px binnenmaat = normaal. Deel 5zFD met een
  echte herstart op dezelfde opslag, vijf mutaties rood.
- Openklappen, vervolg: alleen niet schuiven was niet genoeg. In Gedaan verschoof de kop toch 14 en 165 px, omdat na
  het opnieuw tekenen de dagen erboven eerst een geschatte hoogte krijgen (content-visibility). Gemeten: de scroll bleef
  gelijk, de kop niet. Nu houdt opPlekHouden de aangeklikte kop op dezelfde plek (een paar beelden nameten, zoals
  inBeeld). Opmaakcontrole: de dagkop blijft binnen 1 px.

## 18fj — 135295E-005: Smal venster in het menu een opdracht (14 dec)
- Gemeld: Smal venster is geen schakelaar maar een opdracht (de rondgang rechts, links, normaal). In het menu van de
  titelbalk nu een gewone menukeuze zonder vinkje en zonder aria-checked; het icoon toont de stand van nu.
- Kopiëren met opmaak (gemeld: in OneNote werd één lege regel er twee): een lege regel was <div><br></div>; nu
  <div>&nbsp;</div>. Niet in OneNote zelf te controleren; de gebruiker kijkt het na. Kerntest aangepast, mutatie rood.
- Notitie: Datum invoegen en Tijd invoegen ook in het rechtermuismenu (gemeld; de sneltoetsen werkten al). regelErbij
  kent nu 'nu' en 'tijd', ook voor Alt+D en Alt+T.
- Uitstellen in het bewerkscherm (gemeld: aan en uit leken op elkaar; twee mockups, keuze E): het icoon aan dikker
  (2,8) in de accentkleur, "tot" vet. Opmaakcontrole erbij.

## 18fk — 135295E-006: vinklijstje in een notitie (14 dec)
- Gevraagd, mockup getoond, keuze A. `[ ] ` en `[x] ` vooraan een regel (vinkRegel), hokje in een eigen vak zoals het
  bolletje (nvink), afgevinkt grijs en doorgestreept; kaal en bij kopiëren ☐ en ☑. Vijfde notitieknop Vinklijst (icoon in
  ICOON, net als de hokjes). Enter gaat door met `[ ] `. Een tik op een hokje (één luisteraar, vangfase): in de leesstand
  het tekstvak (vinkWissel op volgnummer, zodat het ook klopt als tags uit de getoonde tekst zijn gehaald), in het
  leesvenster van een open item meteen handelen. Kerntest, deel 5zFF (9 controles), zes mutaties rood.
- "tot" ook vet in de datumregel in de lijst (gevraagd): .totwoord overal vet. Opmaakcontrole erbij.
- Door de vijfde notitieknop past op de laptop met toetsenbordbediening in een smal venster één merkknop minder naast de
  notitieknoppen (bij 420 px alleen nog Afronden); opmaakcontrole aangepast.
- Notitiemenu (gevraagd): datum en tijd bij elkaar (Datum bovenaan, Datum invoegen, Tijd invoegen), dan Tag, Opsomming, Nummer, Vinklijst.
- Daarna ook een lijn onder Tag (gevraagd: dat is een ander ding dan de lijstjes).
- "tot" toch zonder accentkleur (gevraagd: rustiger, net als morgen): vet in de kleur van de regel.

## 18fl — 135295E-007: tot niet meer vet (14 dec)
- "tot" ook niet meer vet (gevraagd: het betere contrast van het icoon doet het werk): de regel voor .totwoord is weg.

## 18fm — 135295E-008: kopiëren als gewone tekst (14 dec)
- Gemeld: in OneNote werden vinkregels een los vinkje (☑) in plaats van OneNotes eigen vierkantje, en plakken als tekst
  werkte niet lekker; in Kladblok ging het goed. Uitgezocht: OneNote herkent bij plakken alleen zijn eigen hokjes
  (data-tag werkt alleen via de Graph-API). Keuze van de gebruiker: gewoon de tekst, "minder mooi maar heel effectief".
  naarKlembord schrijft alleen nog writeText; notitieHtml en de bijbehorende tests en mutaties zijn weg.

## 18fn — 135295E-009: datumregel en uitstelregel (14 dec)
- Voorstel op verzoek, per punt gekozen. (1) Een oplopende schaal voor "hoe ver", overal: dagen tot twee weken, weken
  tot twee maanden, maanden tot een jaar, dan jaren; naar beneden afgerond (">2w" vond hij te gezocht), maanden op de
  kalender (afstandHoe; vervangt aantalHoe met >99). (2) De uitstelregel: het klokje in de kleur van Later en de dag
  zoals een datum, zonder "tot" (uitstelIn). (3) Zonder dag "onbepaalde tijd" (gekozen uit acht teksten). (4) Het veld
  blijft onderaan in het bewerkscherm. (5) In het veld ‹ › zoals bij de datum. (6) Zonder dag "onbepaalde tijd", ‹ uit,
  › is morgen; eerder dan morgen is weer onbepaald. (7) Uitgesteld tot na de eigen datum: rood (uitstelTeLaat), ook in
  het veld; tekenWanneer en tekenSoort tekenen het veld mee.
- De pijl rechts draait via de opmaak (een tweede svg-tekst buiten ICOON mag niet). Tests: 5z49 (schaal met vaste
  data), 5zDU (regel, rood, pijlen), opmaak (klokje gelijk met de naam, pijlen midden in het veld).
- Ook tests/datumvormen.json opnieuw vastgelegd (alleen het getal vooraan veranderde: "+40d" → "+5w", ">99d" → "+1j").

## 18fo — 135295E-010: Gedaan-venster, vlag wijkt voor de notitieknoppen (14 dec)
- Gemeld: in het Gedaan-venster nemen de notitieknoppen te veel ruimte. Gezien: de vlag bleef staan en duwde het
  kruisje uit beeld. Vier opties voorgelegd (zelfde regel als het bewerkscherm, schermvullend, zwevende balk boven het
  toetsenbord, één opmaakknop); gekozen A. De vlag heeft de klasse wijktvoornot en telt mee in de wissel van de
  notitieknoppen (geen merkknop: die krijgt uit een andere kleur). Tests: 5zDS (jsdom) en opmaak (kruisje in beeld).

## 18fp — 135295E-011: selecteren in Gedaan (14 dec)
- Gevraagd: een aantal Gedaan- en archiefregels in één keer weggooien. Ontwerp in zes punten voorgelegd, telkens A:
  Selecteren in het menu; hokjes en een tik op de regel (Shift+klik); dagkop met hokje (mixed); balk met kruisje links,
  aantal, Alles/Geen en prullenbak; meteen weg met Ongedaan maken; stoppen bij kruisje, terug, Escape, verwijderen,
  tabblad en map (filter of zoeken houdt wat in beeld blijft).
- gedaanStand.kies (Set van "bron:id"), kiesB (de map), kiesLaatst (Shift-anker: alleen een aangevinkte regel), zicht
  (wat filter en zoeken tonen). Aan- en uitvinken tekent niet opnieuw (gedaanKiesBij werkt hokjes, dagkoppen, aantal en
  Alles/Geen bij). Verwijderen: één handelen met items (met hun b) en archiefregels (zonder b), één ongedaanMelding.
  De laag (menuLaag.kies) voor de terugknop; Escape met een eigen luisteraar (na menu's en vensters). Nieuw icoon
  HOKJE_DEEL. Tests: 5zFG (15 controles, 18 mutaties) en opmaak (balk, hokjes uitgelijnd, ook bij twee regels).

## 18fq — mutatiereeks: het vangende deel eerst (15 dec)
- Gevonden: sinds 11 dec is geen nachtrun afgelopen (na 5 uur afgebroken; GitHub mailt daar niet over). Oorzaak: per
  mutatie draaien alle delen tot er één faalt; wat laat gevangen wordt kost bijna een hele reeks. Gekozen A: per mutatie
  onthouden welk deel hem vangt (mutaties-vangers.json, 1001 uit de logs van de laatste vijf runs) en dat deel eerst
  alleen draaien; vangt het niet meer, dan alle delen zoals altijd (uitkomst gelijk). Gemeten: 5 s in plaats van minuten.
- Zelflerend op GitHub: elk stuk schrijft zijn vangers weg (VANGERS_UIT, artefact vangers-<run>-<stuk>, 14 dagen) en
  leest die van de vorige runs vóór het begint (permissions actions: read). Lokaal bijwerken: python3
  mutaties-vangers.py <uitvoer>. Let op: de volgorde in DEEL telt niet (delen draaien in de volgorde van de bestanden).

## 18fr — 135295F-001: review W1 en W5 (15 dec)
- Review van 14 dec langsgelopen (besluiten in doen-ontwerp/review-20261214.md). W1: ongedaanMelding kent "blijf"
  (aftel 0: geen balkje, wel het vinkje; weg bij een tik of toets buiten de melding); Gedaan gebruikt het vanaf
  VEEL_WEG = 25. W5: in de selectiestand Delete en Ctrl+A (niet in een tekstveld), groep in het overzicht Sneltoetsen.
  Vanaf nu in ontwerp.md geen datums of versies meer (T2).

## 18fs — 135295F-002: Escape via de lagen (review T3) en --versie (T10) (15 dec)
- Eén capture-luisteraar (bovensteLaag): slepen, escUit op het actieve element (notitie bewerken), de vraag Doen
  afsluiten?, dan de bovenste laag behalve de basis- en tablaag. Eerst via history.back, maar dat komt later binnen:
  een test sloot het menu intussen zelf, de terugstap viel dan op de basislaag en vroeg "Doen afsluiten?". Nu sluit
  Escape de laag meteen zoals het kruisje (dode stap in de geschiedenis, die terug overslaat). De losse luisteraars
  (rijmenu, titelmenu, zoekmenu, notitie, slepen, selecteren) zijn weg; titel- en zoekmenu geven via hun laag de focus
  terug. Kerntest: precies twee Escape-vergelijkingen (centraal en de lijst). Tests: twee bewerk-tests drukken nu twee
  keer Escape (de eerste stopt het bewerken, zoals in een echte browser waar het doel het tekstveld is); 5zAT focus
  terug en Escape zonder lagen.
- update_cache_version.py --versie: het volgende volgnummer van vandaag (hex), daarna cache, hash en ontwerp.md.
- test-prestaties.py: elke meting drie keer, de mediaan telt (T9); voorbereiding (sluiten, ander tabblad) buiten de meting.

## 18ft — 135295F-003: één kopregel (review T5), maakMap (T6), Lijsten in twee stukken en vier banen (T8) (15 dec)
- kopIndelen(kop) vervangt de rekensom merkInKop (breedte geschat uit vaste maten): wijkers (.merkknop, .wijktvoornot)
  weg tijdens typen (niet met het toetsenbord), daarna van rechts af tot de kop niet meer overloopt; past het dan nog
  niet, klasse krap: notitieknoppen 36 px, tussenruimte 2 px (alleen rond 320 px). Aangeroepen vanuit de stand van de
  notitieknoppen, keuzeTonen (Gedaan-venster, leesvenster), actieOpenen en bij elk formaat (bijFormaat). Gemeten past de
  prioriteit al vanaf 310 px (de rekensom zei 320); de opmaaktest volgt de meting. Nieuwe opmaaktest: drie koppen, rust en
  typen, 320/360/1200 px: kruisje in beeld, geen overloop, niets platgedrukt (faalde op de oude code bij 320 px typen).
- T6: 29 keer de mapopzet vervangen door maakMap (bestond al in hulp-dom.cjs). T8: tests/dom-lijsten2.cjs (tweede helft
  van Lijsten), ONDERWERPEN en de volgorde in doen-dom.cjs; op GitHub TEGELIJK=4.

## 18fu — 135295F-004: vijf grote functies opgedeeld (review T4/T7), ontwerp.md zonder datums (T2) (15 dec)
- tekenLog: gedaanMaandSectie, gedaanDagSectie, gedaanRegelKnop. gedaanBewerken: gedaanPlekVelden, datumTijdTonen,
  gedaanWijzigVraag. notitieKnoppen: notitieLeesstand, notitieBewerken. syncRonde: syncMagNu, volgendeRondePlannen.
  actieOpenen: uitstelVeldBij, bewerkVeldenBij. Gedrag gelijk (volledige reeks groen); zeven ankers opnieuw verankerd.
- ontwerp.md: 149 datum- en versieverwijzingen weg (haakjes met alleen een datum of versie weg, gemengde haakjes zonder
  het datumdeel, enkele zinnen met geschiedenis weg); voorbeelden van de datumregel blijven tussen aanhalingstekens.
  Kerntest: geen datums of versies buiten de statusregel en aanhalingstekens.

## 18fv — 135295F-005: datums uit het commentaar (review T1), toegankelijkheidstest uitgebreid (T12) (15 dec)
- Gemeten (Chrome, 4x tragere processor, mediaan van 11, drie rondes): zonder enig commentaar laadt de pagina
  ongeveer 15 tot 80 ms sneller (420/357/484 tegen 331/351/344 ms tot domInteractive; veel ruis). Al het commentaar is
  ±210 KB van de 875 KB script.
- Commentaar met een JS-parser (acorn, alleen gereedschap) opgezocht: 404 stukken met een datum; haakjes met alleen een
  datum of versie weg, gemengde haakjes zonder het datumdeel, "(review 7 dec …)", "(was: …)", "heette tot …", "Sinds …"
  weg; voorbeelden tussen aanhalingstekens. Het bestand werd daar maar 4 KB kleiner van: de uitleg zelf blijft. Een
  volledige herschrijving van al het commentaar naar "wat en waarom nu" is niet gedaan (zou per functie handwerk zijn).
  Kerntest: geen datum buiten aanhalingstekens in het script.
- test-toegankelijk.py: ook het Gedaan-venster en het bewerkscherm tijdens typen, en de selectiestand; axe vond niets.

## 18fw — 135295F-006: Gedaan als tijdlijn; selecteren per kop; Archief opruimen weg (15 dec)
- Indeling (gedaanIndeling): deze week per dag; daarvoor per week binnen de huidige maand (geknipt op de 1e; de week
  vlak voor deze heet "Vorige week · 7 – 13 dec", een geknipte week "1 – 6 dec"); eerder dit jaar per maand; vorige
  jaren per jaar met de maanden erin. In een week, maand of jaar staat de dag klein rechts in de regel (zonder jaar).
  Maandkop vet in de accentkleur, jaarkop groter met een accentlijn.
- Tijdfilters Week/Maand/3 mnd weg. Eén instelling "Gedaan opent met": Vandaag, En gisteren (standaard), Deze week,
  Ook vorige (twee bij twee: op 320 px passen ze niet op één rij); oude waarden omgezet (Laatste 1 → Vandaag, de rest → En gisteren). Vlag, Herhaal en zoeken: alles open.
  Per open kop hooguit "per keer" regels met "Nog n tonen" in die kop; een dichte kop tekent niets.
- Filterbalk zoals Lijsten: doosje (Alles, met totaal) en het lege hokje (Selecteren) links, vlag en Herhaal rechts, elk
  met aantal, één tegelijk (radiogroep; nog een tik = Alles). Alt+5 is het doosje; vegen en Alt+komma/punt lopen de drie rond.
- Selecteren: hokje op elke kop (ook dicht), schakelaar Archief / + Gedaan (standaard Archief), Ouder dan … (3/6 maanden,
  1/2 jaar, met aantallen), gevolgde items nooit (geen hokje; ook niet via Shift+klik of Ctrl+A). Knop Alles/Geen weg.
  Menu-icoon Selecteren = het lege hokje.
- Archief opruimen uit Instellingen weg (de statusregel onder Gedaan bijhouden blijft).
- Tests: dom-archief 5zAJ (tijdlijn, met vaste klok), 5zAM (filters), 5zE1 (instelling), 5zE5/5zE9/5zEA/5zE0/5zFG
  herschreven; 5zEL (maandkoppen) en 5zEM (opruimen) vervallen. 75 mutaties vervallen, 26 nieuwe. Opmaaktest: filterbalk,
  instelling, selectiebalk, vlag als filter.
- Uitlijning: de filterbalk (doosje links, Herhaal rechts) en de selectiebalk (kruisje, prullenbak, schakelaar, Ouder dan)
  staan op de randen van de kaarten eronder, zoals de filters op Lijsten; het kophokje recht boven de regelhokjes
  (opmaaktest).

## 18fx — review na de tijdlijn, stap 1: tijdlijn en datums (15 dec)
- Review (eigen + onafhankelijk), 16 punten, alle A; werkdocument review-20261215.md.
- Punt 1: gisteren altijd een dagkop (ook op maandag); de vorige week altijd één kop, ook over de maand- of jaargrens
  ("30 nov – 6 dec"; op maandag zonder zondag: "7 – 12 dec"); daarna de rest van de maand per week. Ook een fout
  gevonden: vanzelf gaf undefined voor gewone weekkoppen, waardoor die met "Ook vorige" open gingen.
- Punt 2: in week, maand en jaar de dag kort ("za 5 dec") naast de naam in een eigen rij (.nmrij); de naam kapt af.
  In de selectiestand geen ruimte meer voor het verborgen terugzet-icoon.
- Punt 8: bij het lezen ook een dag en tijd die bestaan (2026-12-32, 2025-13-01, 25:00 = record overgeslagen).
- Punt 13: deel 5zFH (maandag, zondag, de 1e, 2 januari, met de klok ver vooruit); de testaanmelding volgt de
  verschoven klok (anders stille aanmelding zonder crypto in jsdom).
- Punt 16: de oude sleutel gedaanStandaard wordt bij het laden weggehaald (OUDE_KEUZES; leeg = null). Middernacht:
  bestond al (vasteRonde → dagNagaan → tekenAlles → tekenLog), niets gebouwd. Jaartal in dagkop en Alt+6–8: zo gelaten.

## 18fy — review stap 2: selecteren en toegankelijkheid; schakelaar weg (15 dec)
- Punt 6: gedaanTonen bouwde filterbalk en selectiebalk twee keer (twee .selbalk); één keer nu.
- Punt 3: een item dat tijdens selecteren via sync gevolgd wordt valt uit de keuze; de prullenbak slaat gevolgd over.
- Punt 4: Shift+klik over de regels in de DOM (open koppen, al getoond), niet over gedaanStand.zicht.
- Punt 7: Toon meer per kop een eigen sleutel ('log:' + groep), de focus blijft in die kop.
- Punt 9: Spatie wisselt een regel; .kopkies in LIJST_STOP; gevolgd met aria-disabled; voorleestekst ", selecteren";
  de radiogroep is een lege div met aria-owns naar de drie filters (het hokje staat er zichtbaar tussen maar hoort er
  niet bij); filterToets en vegen doen niets tijdens selecteren.
- Punt 14: itemWegStap/archiefWegStap/wegMetOngedaan: één verwijderfunctie voor menu, vegen en selecteren; de melding
  noemt de regel die echt weg is.
- Op verzoek: met het terugzet-icoon staat de datum boven het icoon (rechts gelijk), niet ernaast.
- Op verzoek (keuze C): de schakelaar Archief / + Gedaan is weg; koppen, Ouder dan en Ctrl+A nemen alles behalve
  gevolgd (Ouder dan vond bij afgevinkte acties niets). Ouder dan staat in de balk vlak voor de prullenbak.
- Tests: 5zFI nieuw; 5zFG en 5zAB bijgewerkt; mutaties voor alle punten (alle rood).

## 18fz — 135295F-007: review stap 3, prestaties en opruimen (15 dec)
- Punt 10: tekenLog bouwt eerst een korte sleutel (zoeken, filter, dag, open koppen, Toon meer, instelling, per keer,
  map, afgeleidTeller en een paar aantallen) en stopt als die gelijk is, zonder de regels samen te stellen; de oude
  sleutel (alle regels als tekst, ~1 MB in data-sleutel) is weg. afgeleidTeller telt in afgeleid(). Bij openen worden
  de regels één keer samengesteld (vlag, filters en lijst samen). Prestatietest: tekenen zonder verandering.
- Punt 5: de aantallen bij de filters (gedaanTal) bij elke tekenbeurt mee; de balk alleen opnieuw als een getal of het
  oplichten anders is.
- Punt 15: tekenLog opgeknipt in gedaanZoekStand, gedaanFiltersBij, gedaanKeuzeBij, gedaanGroepenTekenen en
  gedaanRegelsTekenen; geen regel boven 300 tekens in dit deel.
- Punt 11: gedaanStand.max weg (meerTerug leegt nu gedaanStand.meer: per keer wijzigen zet Toon meer terug);
  herhaal/volg weg (afgeleid van filter); anders één Set (een ander filter begint opnieuw); dataset.dag weg; tekenLog
  als terugroep ingepakt (een Event als argument). bouwAfvinken: de archieftak blijft bewust (kerntests van de
  samenloop met bij/voorKlaar), met uitleg in het commentaar.
- Punt 12: commentaar rechtgezet (Gedaan, filters, archiefsymbool); 41 datums uit CSS-commentaar, kerntest kijkt nu ook
  naar de CSS; oude maandkopregel weg; ontwerp "Toon meer (nog n)"; uitleg grenzen prestatietest.
- Op verzoek: dagkoppen in Gedaan met een punt na vandaag, gisteren en morgen ("Vandaag · di 15 dec"), zoals in Lijsten.

## 18ga — 135295F-008: versturen per netwerk, comprimeren; Gedaan zonder terugzet-icoon (15 dec)
- Versturen na · wifi (standaard 1,5 s) en · mobiel (standaard 10 s, alleen te zien als de browser het soort verbinding
  meldt); syncPauzeNu() kiest op verbindingSoort(). Onder elk een statusregel met de grootte (met Comprimeren de
  ingepakte grootte) en een advies (PAUZE_ADVIES).
- Comprimeren (per apparaat, standaard uit): naarOneDrive() pakt de bestanden van Doen in (gzip, CompressionStream);
  lezen herkent ingepakt aan de eerste twee bytes en pakt uit (hooguit 50 MB); beschadigd: reden 'ingepakt-kapot', niet
  te lezen, niets schrijven. Backups en de stand van vóór het terugzetten blijven tekst.
- Testhulp: de nagemaakte OneDrive bewaart bytes (zetInhoud), het venster krijgt ReadableStream en (De)CompressionStream.
  5zEN start met mobiel 1,5 s (gaat over Alleen op wifi). Nieuw deel 5zFJ.
- Op verzoek: het terugzet-icoon in Gedaan weg (terugzetten via menu, vegen en de knoppen bij de muis; in de muisbalk
  nu ook Terugzetten); naam en datum op één regel met dezelfde onderkant.
- Op verzoek: de filterbalk van Gedaan eerst Alles, de vlag en Herhaal (minstens zo breed als een filter op Lijsten,
  6 px ertussen, groeit mee met het getal: 1000 en 5000 passen), rechts het lege hokje (Selecteren).

## 18gb — 135295F-009: bewaren als tekst in het leesvenster (15 dec)
- Knop Bewaren als tekst (icoon TEKSTBESTAND, 24 px) in de kop van het leesvenster van een actie of notitie
  (actieLezen) en van Gedaan (gedaanLezen); zonder notitie uit. tekstBestandNaam, alsTekstBewaren (navigator.share met
  het bestand bij pointer: coarse, anders download via een Blob-URL), tekstKnopBij.
- Nieuw deel 5zFK (faalt op de oude code); zeven mutaties "tekst: …", alle gevangen. Opmaakcontrole: in het
  leesvenster nu vier knoppen 4 px uit elkaar.
- Op verzoek: in de selectiebalk van Gedaan alleen het getal (het woord paste niet op 360 px, ook niet bij 88);
  "geselecteerd" alleen voor de schermlezer. 5zFG een controle erbij, mutatie "kies: het woord weer in beeld".
- Op verzoek: Verwijderen altijd als laatste in het menu van een regel; stond vegen, vasthouden of dubbelklik op
  Verwijderen, dan kwam het tussen de veeghandelingen. Nieuw deel 5zFL; mutatie "rijmenu: Verwijderen niet als laatste".
- Op verzoek: Selecteren uit het menu van een regel in Gedaan (deed hetzelfde als het hokje in de titelbalk);
  gedaanKiesStart zonder regel, MENU_IC.kies weg. De prullenbak in de selectiebalk pas te zien als er iets gekozen is
  (visibility, de plek blijft). Bewaren als tekst bewust niet in het menu.
- Op verzoek: het icoon van Volg link in het menu en bij de muis in de accentkleur (was currentColor: de tekstkleur).

## 18gc — 135295F-00A: meer tegelijk bewaren als tekst; Volg link boven Uitstellen (15 dec)
- Op verzoek: de knop Bewaren als tekst in het leesvenster als eerste van de rechtergroep (links van de punaise; in
  Gedaan links van de andere knoppen). Tests aangepast; mutatie "tekst: de knop voor het kruisje".
- Stap 3, meer tegelijk bewaren als tekst: tekstenBewaren (filter op notitie, melding M.tekst, delenKan, anders zip),
  zipMaken (stored, crc32, UTF-8-vlag) en crc32; Lijsten: lijstenKiesStart/Stop/Balk/Bij/Tekst, lijstenStand.kies en
  kiesB, tekenLijsten is nu tekenLijstenKern + lijstenKiesBij, klik en veegActies kennen de selectiestand, tabWisselen
  stopt; Selecteren… in titelMenu. Gedaan: seltekst in de selectiebalk, gedaanKiesTekst, gedaanAanmaakDag (één plek).
  Kerntest: meldingTijdelijk nu 6 keer. Nieuw deel 5zFM (faalt op de oude code); 15 mutaties, alle gevangen. De zip ook
  in Chromium gemaakt en met Pythons zipfile gecontroleerd.
- Op verzoek: in het menu van een regel Volg link boven Uitstellen.
- Op verzoek teruggedraaid: Bewaren als tekst in het leesvenster weer direct links van het kruisje.
- Na de nachtrun (16 dec): 5zEN wacht na de wijziging op mobiel netwerk tot het wolkje "wacht op wifi · 1" toont
  (hooguit 6 s, dan nog 0,5 s) in plaats van vast 2,5 s; 10× los groen, de wifi-mutaties blijven gevangen. Alleen de test.
- Twee archieftests (5zE5, 5zE0) zetten de app-klok op 15 dec maar maakten "vandaag" met de echte datum: na 15 dec
  fout. Nu de klok van de app. Volledige reeks daarna groen.

## 18gd — 1352960-001: selecteren in Lijsten bijgewerkt, bewerkvenster in Gedaan (16 dec)
- Na stoppen bleven de hokjes staan in regels die niet opnieuw getekend werden (de rondjes kwamen er weer naast):
  lijstenKiesBij haalt ze nu weg. 5zFM uitgebreid; mutatie "lkies: hokjes blijven na stoppen".
- De selectiebalk in Lijsten op de plek van de filterbalk (sticky, de regels beginnen even hoog) en de iconen op de
  randen van de kaarten, zoals in Gedaan. Nieuwe opmaakcontrole.
- Bewerkvenster in Gedaan: onder de lijn van de kop 6 px extra (even veel ruimte als tussen de velden); de infozin alleen
  bij een datum, herhaling of link (niet meer "geen datum"). 5zFL en een opmaakcontrole erbij.
- Opmaaktest selecteren in Gedaan zocht kruisje en aantal in het hele document en vond sinds de Lijsten-balk die van
  Lijsten; nu binnen Gedaan.
- Smal venster op de laptop: bleef bij normaal; het venster werd breder dan 360 (minimale breedte bij schaling) en
  smalNakijken zette de stand meteen terug. Nu telt het eerste formaat na het eigen resizeTo (smalTot, smalBreed).
  Gemaximaliseerd (smalGemax): geen knop, menukeuze of Alt+S (smalNu); de knop wordt bij elk formaat bijgewerkt.
  5zDJ uitgebreid; mutaties "smal venster: …".

## 18ge — 1352960-002: smal venster breed genoeg (16 dec)
- Het smalle venster was 360 inclusief de vaste scrollbalkruimte (scrollbar-gutter op main), dus de inhoud 15-17 px
  smaller dan op de telefoon; regels liepen te snel over. Nu 360 + die ruimte. 5zDJ uitgebreid; mutatie
  "smal venster: zonder de scrollbalk".
- Op verzoek: de inbox-knop onderin het bewerkscherm zonder vlak; staat het item in Nieuw, dan is het icoon gevuld in de
  kleur van Nieuw (zoals in de lijst). In donker kreeg fill #0A6570 geen omzetting; nu var(--nieuw). 5zDL; mutatie
  "inbox: aan als lijn".

## 18gf — 1352960-003: melding boven de kaarten (16 dec)
- Op de laptop stond een melding 7 px (bij een smal venster 15 px) naar rechts: #meldingen ligt buiten main en had
  geen scrollbalkruimte. Nu over de volle breedte met scrollbar-gutter en de meldingen zelf 612 px, zoals de kaarten.
  Opmaakcontrole met een vaste scrollbalk (faalt op de oude code).

## 18gg — 1352960-004: instelbare menu's (16 dec)
- Op verzoek: het menu van een regel los van vegen en instelbaar, zoals de knoppen bij de muis. MENU_CODES, menuLees,
  menuKeuze (KEUZES.menuLijsten/menuGedaan), menuRegel, instelMenu, iconenRij (uit rijMenuKeuzes gehaald); veegActies
  geeft menu ('lijsten'/'gedaan'), terug en weg. rijMenuKeuzes(act, true) geeft alles (voor regelRegel: knoppen bij de
  muis en sneltoetsen). Instellingen: nieuwe groep Menu's (menuIconenLijst, menuLijstenLijst, menuGedaanLijst, tekenMenus)
  met de knoppen bij de muis erbij (uit de groep Lijsten). Kaarten en mappen houden hun menu zoals het was.
- Nieuw deel 5zFN (faalt op de oude code); 5 mutaties "menu: …", alle gevangen; mutatie "rijmenu: de standen weer als
  regels onderaan" naar het nieuwe anker.
- Rijen in de lijsten van Menu's en Knoppen bij de muis 56 px hoog (zoals de andere rijen in Instellingen). Oude tests in
  lijsten2 (menu volgde het vegen) en app (aantal groepen in Instellingen) aangepast.

## 18gh — 1352960-005: selecteren met het vlagfilter (16 dec)
- Op verzoek: met het vlagfilter in Gedaan zijn gevolgde items te kiezen (gedaanAlleenTekst, gedaanKiesbaar,
  rijNietKiesbaar), alleen om als tekst te bewaren; selweg en selouder verborgen; gedaanKiesWeg weigert gevolgde items
  nog steeds. Nieuw deel 5zFO; mutaties "vlag: …" en de bestaande "kies: …" naar de nieuwe ankers.

## 18gi — 1352960-006: UI straktrekken (16 dec)
- UI-review (pre-release), vier punten, alle A: selecteren in Lijsten verbergt ook het blaadje (namen op één lijn);
  kopjes in Instellingen › Menu's als in Vegen (vegenkop, regels direct eronder); Vegen › In Gedaan "Terugzetten" in
  plaats van "Terug"; overal "Dubbeltik" (was in Vegen "Dubbelklik").
- Nieuw deel 5zFP; 5zCZ verwacht Dubbeltik; twee opmaakcontroles (uitlijning bij selecteren, afstand kopje Menu's);
  mutaties "straktrekken: …".

## 18gj — 1352960-007: knoppen bij de muis in Gedaan, ruimte onder Dag/Wk (16 dec)
- Op verzoek: Knoppen bij de muis ook in Gedaan instelbaar (muisbalkGedaan, MUISGEDAAN_CODES terug/volg/lezen/weg,
  standaard terugzetten, leesvenster en de vlag aan, in die volgorde: op verzoek de vlag na het leesvenster);
  Instellingen met kopjes In Lijsten en In Gedaan (MUISRIJTJES, muisRijtje). 5zEE volgt de nieuwe volgorde.
  Nieuw deel 5zFQ; mutaties "muis Gedaan: …", de "muisknoppen: …"-ankers naar de nieuwe code.
- Bewerkscherm: onder Dag/Wk/Mnd de gewone 12 px tot het volgende veld (was 8); boven de herhaalkeuze blijft het 8.
  Opmaakcontrole erbij.

## 18gk — 1352960-008: Dag/Wk ook boven op 12 px (16 dec)
- Op verzoek: geen margin-top:-4px meer op #wanneerVeld; boven en onder Dag/Wk/Mnd de gewone 12 px. Opmaakcontrole
  verwacht nu 12,12; de herhaalcontrole boven Dag/Wk ook 12 (eronder naar de herhaaluitleg blijft 8).

## 18gl — 1352960-009: geen sprong bij een klik in een lange notitie (16 dec)
- Gemeld: een klik in de leesstand van een grote notitie liet het veld ver verspringen. Oorzaak: leesUit gaf eerst de
  focus (cursor nog aan het eind; vakGroei hield die in beeld en scrolde door) en zette pas daarna de cursor. Nu eerst de
  cursor, dan focus met preventScroll, scrollTop terug en de getikte regel op de hoogte van de klik.
- Opmaakcontrole: klik midden in 80 regels, cursor op de aangeklikte regel op dezelfde hoogte (faalt op de oude code).

## 18gm — 1352960-00A: breder op een groot scherm (16 dec)
- Op verzoek: --breed = min(max(640px, 50vw), 960px) en --inhoud = --breed − 28 px in plaats van de vaste 640/612 px
  (.scherm, #zwevend, meldingen, zoekbalk, bewerkknoppen, panelen, tabknoppen). Opmaakcontrole op 1000/1440/2400 px
  (640/720/960); de bestaande controles op 1280 px (612) blijven gelden.

## 18gn — 1352961-001: dubbeltik en een tik op een icoontje (17 dec)
- Logboek telefoon: "doel.click is not a function". Met Dubbeltik ingesteld ging de uitgestelde tik naar e.target; bij
  een tik op een icoontje is dat een svg zonder click(), dus het bewerkscherm opende niet. Nu naar de knop of regel
  eromheen (closest button/a/.gedaanrij/.maprij). Deel 5zFR, mutatie "dubbeltik: tik weer naar het icoon zelf".

## 18go — 1352961-002: zoeken op Lijsten ook in de notitie (17 dec)
- Gemeld: op Lijsten zocht hij binnen een map alleen op naam (zoeker), elders ook in de notitie (zoekerOok). Nu één
  zoeker (naam + notitie, # op tags), zoekerOok weg. vormVan bewaart de zoekvorm per tekst (ZOEK_VORM, leeg bij > 60000).
  Keuze B: gevonden in de notitie → het stukje rond de treffer onder de naam, ook op Lijsten (zoekStukje, stukjeIn; het
  stukje zit in de sleutel van het regelgeheugen, dus na leegmaken weer de gewone regel).
- Gemeld tijdens de bouw: het stukje toonde "- " in plaats van het bolletje. Nu de hele regel met het lijstteken, door
  notitieTekstIn (zoals de notitieregel); een lange regel ingekort rond de treffer.
- Kerntest zoeken op naam én notitie; deel 5zFS; mutaties "zoeken: …" en "zoeken Lijsten: …"; oude ankers bijgewerkt.

## 18gp — 1352961-003: lege regel tussen lijstjes (17 dec)
- Gemeld met een vinklijst: in de leesstand verdween de lege regel tussen twee lijstjes (een .nrun met alleen "" is 0 px,
  een laatste "\n" geeft geen regel). Nu sluit() met een onzichtbaar teken (\u200b) als het blok op een lege regel eindigt;
  niet aan het eind van de notitie. Opmaakcontrole 0/1/2 regels ruimte (oud: 0/0/1).

## 18gq — 1352961-004: notitie blijft bewerkbaar tijdens het rechtermuismenu (17 dec)
- Gemeld: rechtsklik in een notitie zette hem in de leesstand (het menu kreeg de focus, blur → leesBij). Nu vak.inMenu
  tijdens het menu (leesBij kijkt ernaar) en rijMenu.naDicht: na sluiten de focus terug in het vak (cursor op zijn plek),
  of opnieuw de stand als je ergens anders bent gaan staan. Testen in 5zFB ("5zFT …"), mutaties "notitiemenu: …",
  ankers "leesstand: …" bijgewerkt.

## 18gr — 1352961-005: leesvenster zonder punaise en prioriteit (17 dec)
- Op verzoek: in de kop van het leesvenster alleen nog Bewaren als tekst en het kruisje. actieMerkKnoppen maakt alleen
  nog de punaise van het bewerkscherm (de prio-delen en de parameter alleen weg; dode opmaak .merk-hoog/.merk-laag weg).
  Tests 5z73, 5zBJ en de opmaakcontroles aangepast (punaisekleur nu in het bewerkscherm); vervallen mutaties weg,
  "leesvenster: weer punaise en prioriteit" en "punaise: knop niet bijgewerkt na de tik" erbij.

## 18gs — 1352961-006: Gedaan-knop als dichte of open doos (17 dec)
- Op verzoek (keuze A): #kopGedaan heeft twee iconen, .doos-dicht en .doos-open (deksel schuin open); aria-pressed kiest
  welke; de achtergrond in Gedaan is weg. Opmaakcontrole (jsdom past die selectors niet goed toe, dus in de browser).
- De opmaakcontrole "! en ↓ niet hoger dan de punaise" (leesvenster) is vervallen met stap 18gr.

## 18gt — 1352961-007: rondje in de kop van het bewerkscherm 21 px (17 dec)
- Gemeld: het rondje voelde te groot. Gemeten: geen rand; de cirkel vult zijn vak (24 px) bijna, vlag en punaise niet.
  Keuze A: 21 px, en de wisselknop links (rondje met vinkje of blaadje) mee naar 21 px, zodat ze even groot blijven
  (wens van 11 dec). Opmaakcontroles meten beide apart (21x21; blaadje even hoog als het rondje).

## 18gu — 1352961-008: breedte met de helft van het scherm (17 dec)
- Gemeld: een venster op de halve schermbreedte bleef op 640 px (50vw is de helft van het venster). Keuze A: schermHalf()
  zet --half op de helft van screen.availWidth (bij start en elke formaatwijziging, via formaatTaken); --breed =
  min(max(640px, var(--half, 50vw)), 960px). Opmaakcontrole met een nagebootst scherm (ook 1920 met een venster van 960).
- Testen (17 dec): archieftests met een vaste afronddatum (15/16 dec) faalden twee dagen later (de dag stond dicht in
  Gedaan); nu met de datum van vandaag (5zFL, 5zFM, 5zFO en de vlagtest).

## 18gv — 1352961-009: Vet en de lijstknop (17 dec)
- Keuze B: in de knoppenrij Datum bovenaan, Tag, Vet (REGEL_VET) en één lijstknop (.notlijst, aria-haspopup, KLAPPIJL)
  met een menuutje Opsomming/Nummer/Vinklijst; het icoon volgt de laatste keuze (notLijstLaatst). Het menu gaat via
  vak.menuOpen (menuBij in notitieBewerken: dezelfde inMenu/naDicht als het rechtermuismenu). vetWissel (puur, kerntest):
  selectie of woord bij de cursor, spaties buiten de sterretjes, al vet → eraf. Ctrl+B; Vet in het rechtermuismenu.
- Deel 5zFU; bestaande tests via het menuutje (lijstSoort); kern- en DOM-mutaties voor vet en de lijstknop. Het pijltje
  van de lijstknop 12 px zoals bij de prioriteit; opmaakcontroles op vier notitieknoppen (meer ruimte: 0, 0, 1, 2 merkknoppen).

## 18gw — 1352961-00A: drie niveaus in lijstjes (17 dec)
- Keuze C: twee spaties per niveau (LIJST_INSPRING, LIJST_NIVEAUS = 3, lijstNiveau); bolRegel/numRegel/vinkRegel kennen
  spaties ervoor; BOLLEN • ◦ ▪ (bolTekst, notitieTekstIn met data-niveau, ingesprongen 1,05/2,1 em: precies onder de
  tekst erboven). bolEnter: de nieuwe regel springt mee in, leeg op niveau 2/3 een niveau terug, nummers per niveau.
  inspringen(vak, ±1): Tab / Shift+Tab op lijstregels, Inspringen/Terug (REGEL_IN/REGEL_UIT) in het menuutje.
- Kerntest drie niveaus; vinklijsttest: ' [ ] a' is nu een vinkregel; deel 5zFV; opmaakcontrole uitlijning; mutaties.

## 18gx — 1352961-00B: gevonden tekst geel gemarkeerd (17 dec)
- Keuze A: markeerIn(rij, q) zet <mark> om het gevonden stuk in .nm en .notitie .ntekst (zoekvorm per teken, zodat de
  plek klopt bij accenten); in rijVoor/actieRijUitGeheugen (q in de sleutel), zoekRij en Gedaan (gedaanStand.zoekQ).
  Kleuren --zoekmark / --zoekmark-tekst (licht #FFE58A, donker #C9A93B met #11161C); --markeer bestond al (oplichten).
- Deel 5zFW, opmaakcontrole van de kleuren, mutaties "markeren: …"; ankers van "vastgezet …" en "zoeken Lijsten …" mee.

## 18gy — 1352961-00C: de tweede tik, vet met één sterretje, lijstknop op de telefoon (17 dec)
- Punt 20, de tweede tik op de gekozen periode: Later → alleen morgen (FILTER_PAD.morgen, keuze H uit acht: een ring met
  een pijl, de punt op 10,25 zodat hij met de ronde lijnen precies in het midden staat), Alles → Per lijst / Eén lijst
  (FILTER_PAD.een), Ooit → alleen notities (NOTITIE_ICOON); Herhaal geen tweede tik (keuze A: Nu plus Herhaal geeft al
  wat herhaalt tot eind volgende week). lijstenStand.vandaag heet nu lijstenStand.tweede (TWEEDE_TIK, tweedeTik,
  tweedeVan, TWEEDE_NAAM); lijstenBlokken krijgt tweede (morgen, alleenNot; geen Uitgesteld bij Morgen). Ook Alleen
  morgen van Nu toont nu de ring met de pijl. Vasthouden staat standaard op Niets (FILTERGEBAAR_STD.h).
- Een klik op een filterknop die intussen opnieuw getekend is, telt niet (b.isConnected): de klik na lang indrukken.
- Gemeld: Vet gaf twee sterretjes, en die las de leesstand niet (vetDelen leest er één). vetWissel zet er nu één;
  kerntest dat wat de knop maakt ook vet getoond wordt.
- Gemeld: het menuutje van de lijstknop ging op de telefoon meteen weer dicht (de focus ging naar het menu, het
  toetsenbord ging dicht, resize sluit het menu). Aangetikt terwijl je typt (geen muis, geen toetsenbord) blijft de
  focus in de notitie (rijMenuOpen houd; pointerdown/mousedown in het menu zonder focus).
- Kerntests (tweede tik in lijstenBlokken, vet), deel 5zFX, 5zFU aangevuld, 5zEK/5zD8/5zFT bijgewerkt, opmaakcontrole
  pijltje in het midden; mutaties.

## 18gz — 1352961-00D: kopiconen gemeten, lijstknopmenu (17 dec, avond)
- Gemeten (inkt, niet de svg-maat): open rondje 21 px tegen de vlag 19; links gevuld rondje 20, blaadje 20,5. Keuze A:
  het open rondje 19 px (lijn 1,65 px zoals voorheen: dikte 2.43), de wisselknop links 23 px (22 px inkt). Opmaakcontrole
  meet de inkt op een canvas (rondje = vlag, links 22).
- Laptop: met de muis ging de focus naar het menu en verdween de rij notitieknoppen (nagemeten). vak.menuNu houdt de
  rij zichtbaar zolang een menu bij de notitie open is; na sluiten opnieuw kijken (vak.rijStand).
- Telefoon: het menu ging aan en uit. In de nabootsing niet te zien; een menu met de focus in de notitie (houd) sluit
  nu niet meer bij resize of scroll (het toetsenbord verschuift het zichtbare deel).
- Breedte: gemeten dat de inhoud met het venster meegaat tot de helft van het scherm (640–960); op 150% is een scherm
  van 1920 voor de browser 1280 breed, de helft 640 = de ondergrens. Navraag gedaan naar resolutie en schaal.

## 18ha — 1352961-00E: Inklappen in de titelbalk (17 dec, avond)
- Punt 10, keuze A: #kopKlap (Weergave › Inklappen in de titelbalk, titelKlap, standaard uit) op Lijsten, in het
  mapscherm en in Gedaan; volgt de eerste .alleskl van dat scherm (kopKlapBron) en klikt die. Bijgewerkt via
  kopKlapLater (één keer per taak) vanuit sorteerKnop en vanuit bijwerken van elke alles-klapknop (Gedaan tekent
  zonder sorteerKnop). Links van de sorteerknop: de sorteervolgorde blijft rechts te zien (wens).
- Punt 39 (A–Z-teken) afgewezen na mockup; punt 4 (lege lijsten) wacht: eerst kijken of de tweede tik op Alles volstaat.
- Deel 5zFY; mutaties "titelklap: …"; anker "klapknop: icoon toont de huidige stand" mee.

## 18hb — 1352961-00F: meer doen met selecteren; punaise achter een map (17 dec, avond)
- Punt 27, keuze B: in de balk Afronden (.selaf) en Meer (.selmeer, menu): Vandaag, Morgen, Volgende week, Kies
  periode…, Zonder datum, Welke lijst?, Welke map?. lijstenKiesItems, lijstenKiesAfronden (bouwAfvinken per item,
  terug via bouwTerugGedaan, ook de kopie van een herhalende), lijstenKiesDatum (uit Nieuw, niet meer uitgesteld,
  herhaling passend bij de periode), lijstenKiesPeriode (keuzePaneel met segment en periodeBlader), lijstenKiesLijst
  (lijstPaneel), lijstenKiesMap (verplaatsBouw per item, bezette namen ook binnen de selectie).
- Padvinder: periodeBlader los uit tekenWanneer (ook voor Kies periode; CSS via :is(#wanneerBlader,.periodeblader));
  verplaatsBouw los uit verplaatsen (heen en terug, zonder te doen).
- Punaise achter een map 16 → 20 px (gemeten; keuze A: zo groot als de ster in die regel; achter een actie 24 px).
- Deel 5zFZ; mutaties "selecteren: …"; ankers van verplaatsen, lkies en het kalendericoon mee.

## 18hc — 1352961-010: focus naar de volgende regel (17 dec, avond)
- Gemeten: na verwijderen stond de focus nergens (body). Keuze A: overal waar een regel verdwijnt. rijFocus onthoudt de
  regel met de focus en de volgorde; rijFocusNaTekenen (na tekenLijsten) kiest de volgende of de vorige; rijFocusHerstel
  ook na rijMenuDicht en sluitKeuze (uitgesteld: de keuze tekent eerst), en via tekenLijsten bij deelDicht.
- Deel 5zG0; mutaties "focus na verdwijnen: …".

## 18hd — 1352961-011: gevonden tekst geel als je het item opent (17 dec, avond)
- Punt 13 (prioriteit als twee knoppen): na mockup B, het menuutje blijft.
- Gevraagd: de markering ook in het geopende item. zoekQNu (Lijsten of Gedaan); actieLezen markeert naam en notitie
  (markeerIn kreeg een selector); de leesstand van de notitie (vak.zoekQ, weg bij de eerste wijziging); het naamveld
  via zoekLaag: een laag achter het tekstvak (stijl overgenomen met getComputedStyle, LAAG_STIJL), het vak doorzichtig,
  weg bij input of een andere maat (bijFormaatBij). Geel gehouden (mockup met accentkleur en tint); in donker in het
  veld --zoekmark-vak #6B5A1E (contrast 5,7 met de lichte tekst; #C9A93B gaf 1,9).
- Deel 5zG1; opmaakcontrole van de laag (plek, maat, letter, afbreking, doorzichtig, weg na wijziging); mutaties "openen: …".
- Nog in 011 (keuze B na mockup): in donker overal donkergeel met de lichte tekst, ook in de lijsten en de notitie
  (--zoekmark #6B5A1E, --zoekmark-tekst inherit; --zoekmark-vak volgt --zoekmark). Licht ongewijzigd.

## 18he — 1352961-012: datumveld in kleur; Escape terug naar Lijsten (17 dec, avond)
- Punt 37, keuze A: periodeBlader zet laat/vandaag/morgen op de blader en het eerste woord in een <b class="dw">
  (nadrukLengte, zoals dagIn); CSS .blader.laat/.vandaag/.morgen .dw. Deel 5zG2.
- Gemeld: Escape na het leegmaken van het zoekveld moet doen wat terug doet. Op een ander tabblad (tabLaag) nu terug
  naar Lijsten, alleen vanuit het lege zoekveld of zonder focus; met tekst laat de handler de browser het veld leeg
  maken (eerder blokkeerde preventDefault dat niet, want tabLaag werd overgeslagen). Deel 5zG3; mutaties.

## 18hf — 1352961-013: Morgen in het menu en bij de muis (17 dec, avond)
- Gevraagd: naast Vandaag ook Morgen, met het nieuwe icoon (FILTER_PAD.morgen), ook in de instellingen. iconenRij,
  MENU_ICONEN, MUISBALK_CODES (standaard nu zes aan), BALK_KNOP.morgen; actieDag (actieVandaag gebruikt hem).
  ontbrekendErbij: een nieuwe code komt achteraan, behalve met een maatje (NIEUW_NAAST: morgen → vandaag): direct
  erachter in diens stand. Tests met vaste posities en lijsten bijgewerkt; deel 5zG4; mutaties.

## 18hg — 1352961-014: één zoekfunctie, het blok Gedaan / Archief (17 dec, nacht; stap 1 van 3)
- Gemeld: "In Gedaan / Archief" sprong naar een zoekveld met andere functies. Keuze A: gedaanRegelsVan (elke map),
  gedaanPast (zoeker; > volg, & herhaal; ^ ! - . : op Lijsten niets, in Gedaan genegeerd), gedaanZoekBlok (Lijsten en per
  map bij zoeken in alle mappen; inklapbaar, Toon meer, geel), gedaanZoekOpen (andere map eerst kiezen),
  tekenGedaanAlle (/ en * in Gedaan). inGedaanRegel weg; gedaanZoekStand gebruikt gedaanPast. veegActies: een gedane regel
  in het zoekblok veegt als In Gedaan (alleen de gekozen map).
- Tests: 5zG5; de oude In-Gedaan-tests omgezet naar het blok; ankers en mutaties "zoekfunctie: …".

## 18hh — 1352961-015: zoektekens : en [ (17 dec, nacht; stap 2 van 3)
- Gevraagd bij het zoekplan: : voor morgen, [ voor open vinkvakjes. zoekTekens (u.morgen, u.vakjes), openVakjes (met
  cache VAKJES), vakjesIn (.vaktal in de regel); filterPast, gedaanPast, tekenGedaanAlle en allesOpen kennen ze; het
  zoekmenu ook (Lijsten, map- en lijstscherm; Gedaan alleen [). Nu en Later lichten op met een kader (ook als gekozen,
  --licht) en zijn dan aria-disabled; een tik doet niets. lijstenStand/gedaanStand.vakjes in de sleutel van de rijen.
- Gevraagd (23:33): de iconen in twee rijen met wat bij elkaar hoort: ^ ! - & > en . : [ # ('|' in de lijst van
  zoekMenu begint een rij; elke icoon 44 px). En alle tekens in het overzicht Sneltoetsen: : en [ ontbraken; kerntest
  vergelijkt ZOEKTEKENS met TOETSEN en ZOEKMENU.
- Nu gekozen met . in het vak: nu een kader in plaats van groen gevuld (test omgezet).
- Tests: kern (zoekTekens, openVakjes), deel 5zG6, opmaak zoekmenu; mutaties "oplichten: …" en "zoekteken …".

## 18hi — prestaties van het zoeken gemeten (17 dec, nacht; stap 3 van 3, alleen tests)
- test-prestaties.py meet nu ook /bel (alle mappen met het blok Gedaan / Archief), : en [ (en /[), en bij 5000
  archiefregels /ding 49 en [ in Gedaan en zoeken op Lijsten met het blok. Gemeten (4x vertraagd): 46-59, 16-21, 4-7,
  5 ms; archief 1-2, 18-21, 23-28 ms. Grenzen zo'n 2,5x.
- Eenmalig met N=20000 acties (bestand 1,7 MB): zoeken 30-126 ms (: het traagst), filters 135-244 ms, lezen + model
  560 ms, synchroniseer 716-800 ms. Grenzen gelden voor 2000; de zware meting is niet vast in de reeks.

## 18hj — 1352962-001: modulair, opruimen, vaste klok (18 dec; review punten 18-21 en 23)
- Inhoudsopgave bovenin het script en twee blokken met een vaste kop: Zoektekens (in de kern: zoekTekens, zoeker,
  vormVan, openVakjes) en Zoeken (alle mappen, @ = *, blok Gedaan / Archief, markeren, zoekLaag, vakjesIn, zoekmenu).
  Alleen verplaatst en opgeknipt tot regels van hooguit 160 tekens; TEKEN_VELD vervangt de rij else-ifs in zoekTekens
  en tekensTekst. ARCHITECTUUR.md als startpunt; README verwijst ernaar.
- Opgeruimd: gedaanZoekVorm/gedaanZoekGeheugen, gedaanAnders en BOL (ongebruikt); één mapkop (zoekMapSectie),
  nietDoorzocht en leegRegel voor beide zoekvormen; het zoekmenu krijgt rijen als lijst van rijen (geen '|'); de
  lokale lijst in lijstenKiesMeer heet metActies; zoekLaag ruimt een vorige laag met zijn luisteraar op (het
  notitieveld van het bewerkscherm is steeds nieuw, daar was geen lek); vakjesIn zonder overbodige controle.
- Commentaren bijgewerkt (Escape, zoektekens, filterPast, zoekmenu, tekensTekst).
- Tests: kern (blokken, ongebruikte namen), opmaak (één luisteraar na opnieuw tekenen); DOM-tests op een vaste klok
  (hulp-dom: 12:00 van vandaag of DATUM), deel 5zG7; mutatie-ankers bijgewerkt.
- Twee bestaande DOM-mutaties vangt hun opgeslagen deel niet (ook niet op de vorige versie): "zoeken /: alleen archief
  geeft niets gevonden" (5zAL) en "zoekmenu: @ en = weer onderaan" (5zAH; de volgorde van ZOEKMENU bepaalt het menu niet
  meer). Te bekijken bij de volledige mutatierun.

## 18hk — 1352962-002: zoektekens en meldingen (18 dec; review punten 1, 7, 8, 9, 13)
- Punt 1 (keuze C): toevoegen met `.` (vandaag) en `:` (morgen) vooraan, te combineren met `^ ! -`; dan niet in Nieuw.
  Een ander teken (`/ * & > [`, `.` en `:` samen) of `#` vooraan voegt niets toe en + is grijs (plusUit met toevoegKan,
  in de kern). Een notitie met `.` of `:`: niets. Met een spatie vooraan is alles de naam.
- Punt 7: "Niets gevonden" bij elk zoekteken (filterAan) op Lijsten, in het lijstscherm en in Gedaan.
- Punt 8: `>` (Volgen) in het zoekmenu van het map- en lijstscherm (eerste rij zes iconen).
- Punt 9: het aantal open vakjes ook in zoekRij (zoeken in alle mappen, map- en lijstscherm; o.vk).
- Punt 13: "1 item staat nu in …" (de enige melding met een getal en een werkwoord).
- Tests: kern toevoegKan; deel 5zG8; 5zFZ (één item), lijsten (mapschermmenu); mutaties.
- 5zEK: de oude verwachting "met . voeg je niets toe" omgezet naar de nieuwe keuze (een actie voor vandaag).

## 18hl — 1352962-003: focus (18 dec; review punten 2 en 11)
- Punt 2 (keuze B): de app vergeet de regel met de focus als je hem zelf weghaalt (focusout naar buiten de lijst, niet
  naar zijn menu, een venster, het deelscherm of de selectiebalk, en niet als de regel zelf verdween); een tekenbeurt
  (ook na een sync) zet de focus dan niet meer terug. Delete, U I L R en ^ ! - werken alleen op een regel met een
  zichtbare focusrand (:focus-visible); anders gaat een letter naar het zoekvak en doet Delete niets.
- Punt 11: een knop met een menu (Meer in de selectiebalk, de lijstknop, prioriteit) meldt open en dicht
  (aria-expanded) en krijgt na sluiten de focus terug (niet in de houd-stand op de telefoon); de knop Menu van de
  titelbalk meldt het ook.
- Tests: deel 5zG9 (de rand nagebootst: jsdom kent geen muis); mutaties. De bestaande mutatie "lijsttoetsen: ook op een
  regel gaat typen naar het zoekvak" is in jsdom niet te vangen (zoekVak heeft daar geen offsetParent).

## 18hm — 1352962-004: Gedaan en alle mappen (18 dec; review punten 3, 4, 5, 6, 14, 22)
- Punt 3: de functies voor een gedane regel krijgen de map mee (gedaanB, gedaanModelVan, gedaanItem; gedaanRegel,
  gedaanLezen, gedaanBewerken, gedaanOpslaan, gedaanWijzigVraag, gedaanTerug, gedaanWeg, gedaanOpnieuw,
  archiefWegStap, regelMetItem, gedaanPlek). veegActies laat regels van een andere map niet meer leeg; selecteren in
  Gedaan van alle mappen kiest met de map in de sleutel (gedaanSleutel, rijSleutel) en verwijdert per map.
- Punt 4: gedaanZoekOpen wisselt niet meer van map; het venster toont de map (plekregel).
- Punt 5: tekenAlleZoeken stopt niet bij het maximum: daarna alleen nog de blokken Gedaan / Archief, ingeklapt
  (sleutel zoekgedaan-vol, standaard dicht via omgekeerd).
- Punt 6: nagespeeld: na een wijziging in een andere map tekent Gedaan van alle mappen meteen opnieuw (afgeleidTeller
  telt ook die mee); de tellers op de filterknoppen tellen nu alle mappen (gedaanFiltersBij met de treffers).
- Punt 14: een map met alleen gedane treffers: kop zonder aantal.
- Opgeruimd: de parameter stil van gedaanOpnieuw (nergens gebruikt) en zijn mutatie.
- Tests: 5zG5 uitgebreid (venster zonder wisselen, tellers, hertekenen, menu Verwijderen, selecteren over mappen met
  Ongedaan), 5zFz-test omgezet naar de nieuwe keuze, deel 5zGA; mutaties. De bestaande mutatie "archief-venster: geen
  lijstregel" vangt geen enkel deel (een gat, al van voor deze versie).

## 18hn — 1352962-005: datum en afronden (18 dec; review punten 10 en 12)
- Punt 10: datumZetten(r, d) geeft de handelingen voor een nieuwe datum zoals het bewerkscherm (uit Nieuw, niet meer
  uitgesteld, de onthouden dag van de maand vervalt, de herhaling past zich aan de periode aan); Vandaag en Morgen in
  het menu (actieDag) en selecteren (lijstenKiesDatum) gebruiken hem. Het bewerkscherm doet hetzelfde al in zijn eigen
  vergelijking met de stand bij het openen en is niet omgebouwd.
- Punt 12: nagespeeld: een net afgevinkte regel die je ook via selecteren afrondt, schuift maar één keer door (de
  tweede afvinking doet niets). Geen codewijziging; deel 5zGB houdt het vast.
- Tests: deel 5zGB; mutaties.

## 18ho — 1352962-006: zoeklaag en prestaties (18 dec; review punten 15 en 17)
- Punt 15 (keuze B): de gele laag in het naamveld gaat ook weg als het veld van plek verandert (offsetLeft/offsetTop);
  het menu van de lijstknop bij scrollen blijft zoals het is tot de telefoontest van het flikkeren.
- Punt 17: gedaanRegels(past) en gedaanRegelsVan(b, past) toetsen eerst op het ruwe record en stellen alleen de
  treffers samen en sorteren die; gedaanPast één keer per zoekbeurt voor alle mappen. Het geheugen van openVakjes laat
  bij meer dan VAKJES_MAX teksten alleen de oudste los (was: alles wissen).
- Prestatietest: vijf mappen met elk 5000 regels in Archief (Lijsten en Gedaan, / en /[), met grenzen. Gemeten (4x
  vertraagd), voor en na: Gedaan "/[" 34 en 26, "/ding 49" 38 en 18; Lijsten "/[" 54 en 39, "/d" 101 en 84, "/ding 49"
  86 en 60 ms. De metingen van Gedaan tekenen nu echt (de sleutel van tekenLog leeg per meting); de oudere metingen
  van zoeken in een groot archief in Gedaan (1-3 ms) meten het wachten van het vak, niet het tekenen.
- Tests: kern (vakjesgeheugen), opmaak (zoeklaag na verschuiven), 5zGA met een archiefregel die niet past; mutaties.

## 18hp — 1352962-007: één betekenis per icoon (18 dec)
- Gemeld: het icoon van Alles klopte niet bij de tweede tik. De bolletjeslijst betekende op het filter Alles en in het
  menu Eén lijst; de tweede tik toonde drie strepen. Gekozen C: bolletjes = Alles, blokken = per lijst, drie strepen =
  één lijst. PLAT_IC (menu Weergave, knop in de titelbalk) is nu de drie strepen van FILTER_PAD.een.
- Tests: kern (PLAT_IC gelijk aan FILTER_PAD.een, anders dan Alles); mutatie.

## 18hq — 1352962-008: na het testen (18 dec)
- Flikkeren van de lijstknop: een tik op de open knop sluit het menu. Sloot de pointerdown op de knop zelf het menu al,
  dan opent de klik die volgt het niet weer (rijMenu.dichtKnop, 600 ms); een tik ernaast blokkeert de knop niet.
- Geel bij openen: een wijziging in naam of notitie haalt het geel in beide weg.
- Leesvenster van een actie of notitie: een potlood (bewerken). Elk leesvenster rechts: tekstbestand, potlood,
  kruisje; het potlood daar 24 px (POTLOOD_LEES).
- Escape in een leeg zoekveld op Lijsten: de focus eraf, het vergrootglas terug.
- Aantal open vakjes vooraan de datumregel; zonder datumregel een eigen regel (.vakregel) onder de naam.
- Selecteren (keuze: alles onder ⋯): Lijsten kruisje, aantal, Meer (Afronden, de datums, lijst, map, Bewaren als
  tekst). Gedaan kruisje, aantal, Meer (Terugzetten, Volgen / Niet meer volgen, Ouder dan, Bewaren als tekst,
  Verwijderen); gedaanKiesKeuzes, gedaanKiesTerug (gedaanTerugStil en gedaanOpnieuw met stil), gedaanKiesVolg.
  Meer uit als er niets te doen is.
- Het afvinkrondje in de regel 26 px (was 28; keuze B), het tikvlak blijft 44 px.
- Zoekmenu in drie rijen (keuze B): eigenschappen, wanneer (met Herhaal), vakjes en tag; ook mapscherm en Gedaan.
- Zoeken in het mapscherm blijft met de gedane items (keuze B).
- Tests: delen 5zGC en 5zGD; vaktal-plek in 5zG6; selectietests omgezet naar Meer; opmaak (Meer op de rand,
  leesvenster); mutaties.
- Volledige reeks: groen op twee na. Een archieftest verwachtte Bewaren als tekst nog direct naast het kruisje;
  die test is bijgewerkt. Deel 5zEQ (sync, 3000 regels opruimen met een tweede venster) faalde één keer onder de
  last van de reeks; los drie keer groen; niet geraakt door deze versie.

## 18hr — 1352962-009: Weergave en het zoekblok (18 dec)
- Licht/donker (keuzes: menu A, rondgang B, blijven B): menu, knop, Alt+D en gebaar zetten een tijdelijke stand
  (donker.even: licht, donker of leeg = Volg instelling) over de instelling heen; de instelling verandert niet meer.
  Menu: de regel Weergave met drie knopjes (weergaveRij), het menu blijft open. Knop: zon, maan of de halve cirkel
  (nieuw icoon LICHTDONKER). Rondgang: Volg → het andere uiterlijk → het eigen uiterlijk vast → Volg. De stand blijft tot
  Volg instelling of een keuze in Instellingen; ook in de kopie voor het kopscript (e). donkerVolgens: wat de
  instelling zelf geeft. Weg: ZON_IC, isDonker, de tak donker in sorteerKiezen.
- Zoeken op Lijsten: in het blok Gedaan / Archief eerst wat je volgt, dan de rest.
- Tests: kern (tijdelijke stand, kopscript met e), 5zD7 herschreven, menutests (Weergave), 5zGE; opmaak (de regel
  Weergave); mutaties.
- Na het testen: de notitie gaan bewerken (focus, nog zonder wijziging) haalt meteen ook het geel in de naam weg
  (de leesstand verdwijnt dan toch). Zoekmenu toch in twee rijen: eigenschappen, en wanneer met vakjes en tag.
- Tabbalk net boven 640 px (venster smaller dan de inhoud): de knoppen samen niet breder dan de kaarten (was 8 px aan
  elke kant). Een zwevende melding staat midden boven de kaarten, binnen main zonder zijn scrollbalk (stond 8 px te ver
  naar rechts op de laptop). Gemeten op 390, 640, 660, 700, 900 en 1280 px.

## 18hs — 1352962-00A: op een regel alleen navigeren (18 dec)
- Gemeld: tijdens het typen van aantekeningen was een actie ineens weg (niet te vinden met /, niets in het logboek):
  vrijwel zeker verwijderd met Delete op een regel met focusrand, na Escape uit de notitie. Gekozen A: op een regel
  werken alleen navigatietoetsen (pijlen, Home, End, Escape, Enter opent, menutoets / Shift+F10 opent het menu). Weg:
  spatie (afronden), Shift+spatie, ^ ! - U I L R en Delete; een letter gaat naar het zoekvak. In Gedaan tijdens
  selecteren: spatie kiest nog, Delete niet meer (Verwijderen via Meer). REGEL_TOETS, regelKeuze en de toetsen in de
  hints van de knoppen bij de muis zijn weg; het overzicht Sneltoetsen bijgewerkt.
- Tests: 5zED (alleen navigeren, letter naar het zoekvak, Enter opent), 5zG9, 5zFG, 5zFN, hints, muisknoppen; mutaties.

## 18ht — 1352962-00B: drie meldingen (18 dec)
- Geel ook in het leesvenster van een regel in Gedaan of het archief tijdens zoeken (gedeelde hulp leesGeel).
- Leesvenster: de link op een eigen regel met het linkicoon vooraan (kopiëren) en het pijltje erachter (volgen;
  keuze A, pijltje gehouden); linkVolgen gedeeld met de notitieregel in de lijst.
- Gedaan-venster: een linkveld zoals in het bewerkscherm (keuze A: altijd, ook leeg), bij een gedaan item (zet link)
  en een archiefregel (logZet met link; alleen een veilige https-link, leeg haalt hem weg; een oudere versie slaat
  het veld over). Telt mee voor Wijzigingen opslaan?.
- Tests: kern (logZet met link), 5zGE (geel), 5zGF (linkregel), 5zGG (linkveld), 5zB8; mutaties.
- Weergave in het menu zonder het woord (de groep heet zo voor de schermlezer); de knopjes rechts, 4 px rondom, zodat
  onder het kader even veel ruimte is als rechts.

## 18hu — 1352962-00C: 📥 en + in de invoerbalk (18 dec)
- Lijsten: 📥 (rustig, accentkleur) links van de + (vlak). 📥 en Enter (niets gevonden) voegen direct toe; + en
  Ctrl+Enter voegen toe en openen het bewerkscherm (een bestaande naam: die openen; ook bij @map). Leeg: allebei grijs
  (in licht het icoon op de grijze + in --grijs, wit stak te weinig af). Mapscherm: + direct, Ctrl+Enter bewerken
  (mapSchermStand.bewerkNa; een tik op + zet het terug). Instelling Nieuw item (nieuwBewerken) weg.
- Tests: 5zBC herschreven, plustests via 📥, overzicht Sneltoetsen (groep Zoeken en toevoegen); mutaties.
- Gedaan-venster: het infoblok staat nu onder het linkveld (opmaaktest 12 px tussen alles).

## 18hv — 1352962-00D: fase 4 en morgen (18 dec)
- Morgen in de datumregel: het eigen icoon (FILTER_PAD.morgen) en de kleur van Later; in het bewerkscherm het woord in die kleur.
- Gedaan per lijst: de wisselknop (.gedaanindeling) links van het hokje, per apparaat (gedaanLijst); gedaanPerLijstIndeling:
  een kop per lijst op naam, Zonder lijst onderaan, archiefregels onder hun lijst, alles open, de dag naast de naam.
- Deze week: een smalle regel (.weektotaal) met het totaal boven de dagen van deze week.
- Herhalen na afronden: veld herhaalNa ("1"); bouwAfvinken: één periode na vandaag, maanddag vervalt; bewerkscherm:
  segment Vast schema / Na afronden onder de herhaalkeuze (alleen bij een dag), telt mee voor gewijzigd.
- Tests: kern (herhalen na afronden), 5zGH, 5zGI, 5zEJ (morgen), 5zAB; mutaties.
- 📥 en + bij een leeg vak niet meer grijs: een tik zet alleen de cursor in het vak. De filterbalk van Gedaan iets compacter (6 px binnenruimte) zodat de knop Per lijst erbij past op 360 px.

## 18hw — 1352962-00E: fase 5, instellingen opgeschoond (18 dec)
- Deze week in Gedaan dichter onder de filterbalk (geen ruimte erboven, regel 20 px).
- Vast, geen instelling meer: sorteren (altijd op datum, dezelfde datum op naam; geen sorteerknop, menukeuze of Alt+O;
  filtergebaar zonder sorteren, standaard Niets), Comprimeren (altijd aan), Hints (altijd met een muis), Ster en ↓,
  Lijstjes, Vet, Eerst lezen, Tabbalk (de regel Gedaan onderaan Lijsten is weg), Bijschrift onder het icoon,
  Rijen per keer (50), Gedaan opent met (vandaag en gisteren).
- Per lijst / Eén lijst: de laatste keuze blijft (platZetten bewaart); geen standaard in Instellingen.
- Titelbalk: één keuzeveld met vinkjes (TITELBALK); keuzeLijst kent vinkjes (venster blijft open, focus blijft).
- Doen afsluiten?: geen knop Gedaan meer; Nee gevuld met de focus, Ja alleen met een muis.
- Opgeruimd: sorteerKnop heet titelKnoppen, sorteerKiezen heet titelKeuze; gedaanRij en gedaanAantal weg.
- Tests: kern (op datum), DOM-delen herschreven (5z9l, 5zDN, 5zDZ, 5zE1, 5zAG, 5zAT, 5zDC, 5zBS e.a.), opmaak; mutaties.

## 18hx — 1352962-00F: knoppenrijen in Instellingen (18 dec)
- Uit/Aan wordt een schakelaar (Alleen op wifi, Gedaan met vlagfilter, Knoppen bij de muis); meer keuzes een keuzeveld
  (Versturen na · wifi en · mobiel met het advies onder het label, Taglijstje). Standaard tonen blijft de iconenrij.
- Eén tabel INST_KEUZES (soort, nu, zet); tekenInstellingen tekent, de klik zet of opent keuzeLijst.
- Tests: hulpen instStand, instKies, instOpties; 5zE9, 5zEE, 5zEN, 5zEV, 5zEX, 5zFA, 5zFJ; mutaties.
- Gedaan per lijst: 12 px tussen de kaarten, zoals per periode (test in 5zGH).

## 18hy — 1352962-010: het script in modules (18 dec)
- Alleen verplaatst, geen regel logica gewijzigd: alle code staat nu in 28 modules met een kop (Doet) en een einde, plus
  de kern en het blok Zoeken. De oude sectiekoppen (---------- naam ----------) buiten de kern zijn vervallen.
- Gedaan met een hulpscript dat het script in 1301 eenheden knipt (elk onderdeel met zijn commentaar) en ze per module
  terugzet. Gecontroleerd: dezelfde eenheden voor en na (niets erbij of weg); geen luisteraars op hetzelfde doel en
  dezelfde gebeurtenis van volgorde gewisseld; de formaattaken in dezelfde volgorde; het laden zonder fouten.
- De volgorde van de modules volgt daarom de oude volgorde van het bestand, niet de volgorde van het eerste voorstel.
  Extra kleine modules om de volgorde te houden: Vensterkop, Formaat en schermtoetsenbord, Tags en keuzegroepen,
  Zoekvak (toevoegen en toetsen), Vegen tussen tabbladen.
- Inhoudsopgave en ARCHITECTUUR.md met de modules; kerntest "modules" (kop, einde, inhoudsopgave, geen code erbuiten).
- Test 5zEH hersteld (Taglijstje is een keuzeveld): die faalde op GitHub na 00F.

## 18hz — 1352963-001: vier kleine wijzigingen (19 dec)
- Herhalen Na afronden ook bij een periode (week, maand, kwartaal, jaar): de volgende keer is de periode van dezelfde
  soort waarin de afronddag plus één stap valt (`naAfronden`, `periodeVanDag` in de kern). In het bewerkscherm staat
  de keuze Vast schema / Na afronden nu ook bij een periode. Kerntest met op tijd, te laat en te vroeg; deel 5zGI.
- Gedaan: het grijze regeltje Deze week met het weektotaal is weg (deel 5zGH; de opmaakmeting ervan vervalt).
- Staat Inklappen in de titelbalk, dan is de knop "alles in- of uitklappen" op de eerste kop niet te zien (klasse
  intitel; hij blijft bestaan als bron voor de knop in de titelbalk). Geldt op Lijsten, in Gedaan en in het
  mapscherm; Instellingen houdt zijn eigen knop. Deel 5zFY.
- Zoeken met `=lijst`, `@map lijst` en `@map` toont met een zoekterm nu ook het blok Gedaan / Archief, met alleen
  de regels van die lijst (of map), eerst wat je volgt. Zonder zoekterm geen blok: je geeft dan alleen aan waar je
  zoekt. Voorheen toonde dit scherm alleen open items. Nieuw deel 5zGJ.

## 18ia — 1352963-002: de tweede tik in Gedaan wisselt de indeling (19 dec)
- Gedaan: nog een tik op het gekozen filter (Alles, Gevolgd, Herhalend) wisselt per periode en per lijst; de aparte
  wisselknop in de filterbalk is weg. Het doosje toont de indeling (kalender of lijst, variant A van de mockup), ook
  als een ander filter gekozen is, en zegt hem voor de schermlezer. Een tik op de vlag of Herhaal gaat dus niet meer
  terug naar Alles: dat is een tik op het doosje. Alt+V en Alt+H blijven aan of uit; Alt+5 op het gekozen doosje
  wisselt de indeling. Delen 5zGH, 5zAM, 5zE5, 5zEC.

## 18ib — 1352963-003: Inklappen in de titelbalk blijft staan (19 dec)
- De knop Inklappen in de titelbalk verdween zodra er niets in te klappen viel (zoeken, Eén lijst, één kop, Gedaan met
  Gevolgd of Herhalend, Mappen, Instellingen); dat las als een knop die kwijt was. Hij blijft nu staan zolang de
  instelling aan staat, en is grijs en niet te bedienen als er niets in te klappen valt. Deel 5zFY.

## 18ic — 1352963-004: bij @ is = altijd een lijst en een los woord altijd een zoekterm (19 dec)
- Na `@map` raadde de app of een woord een lijst was (een hele naam, of het begin ervan) en zocht pas daarna in de
  map. `@Huis tuin` zocht dus niet naar "tuin" zodra er een lijst Tuin was, en `@Huis tuin opruimen` voegde "opruimen"
  toe in Tuin. Nu één regel: `@Huis tuin` zoekt in de hele map, `@Huis =Tuin` is de lijst, `@Huis =Tuin heg` zoekt in
  die lijst, `@Huis =tu` toont de lijsten die zo beginnen. Lijst? is `=?` (ook los, in de huidige map); de oude vorm
  `@Huis ?` is weg. Een spatie na `=` mag.
- Keuzes boven de balk: de lijsten na `@Huis ` en na `=`; een keuze wordt `@Huis =Tuin `. Bij een zoekterm geen
  keuzes meer (Tab en spatie maken van een zoekwoord dus nooit een lijst). `/=` kiest `@Map =Lijst`.
- Toevoegen volgt dezelfde regel. Delen 5zCV, 5zDA, 5zGJ (lijsten2), 5zAH (lijsten).

## 18id — 1352963-005: Titelbalk als lijst bij de Menu's, met eigen volgorde (19 dec)
- De instelling Titelbalk was één keuzeveld met vinkjes in Weergave, met een vaste volgorde. Nu een lijst bovenaan het
  blok Menu's, zoals Menu in Lijsten: per knop icoon, naam, schakelaar en greep. Verslepen bepaalt de volgorde in de
  titelbalk (nieuwe keuze `titelVolgorde`, per apparaat; leeg = de standaard). Smal venster staat er alleen waar het
  kan en houdt anders zijn plek achter zijn voorganger.
- Per lijst / Eén lijst verdween buiten Lijsten en zonder map; hij blijft nu staan, grijs, net als Inklappen.
- Opgeruimd: twee opmerkingen in de kop over een sorteerknop die er niet meer is. Delen 5zGK (nieuw), 5zBB, 5zD6.

## 18ie — de naad met de sync bewaakt (19 dec; alleen tests, de app is niet gewijzigd)
- Voorbereiding op de nieuwe sync (stap 0): vastgelegd welke namen de rest van de app van de modules Stand en model en
  Sync mag gebruiken (17 namen, lijst NAAD in doen-tests.cjs). Een kerntest meet het echte gebruik; de 50 namen die
  er nu nog langs gaan staan in LEKKEN. Die lijst mag alleen korter worden en moet leeg zijn bij de overstap. Een
  tweede kerntest bewaakt de meting zelf (commentaar, tekst en eigenschappen tellen niet mee).

## 18if — proef.html: de OneDrive-proef (19 dec; tijdelijk, geen onderdeel van de app)
- Een losse testpagina naast de app, voor stap 0 van de nieuwe sync: dertien metingen aan OneDrive en de browser
  (alleen aanmaken, ook tegelijk en met keepalive; grootte en hash in het antwoord; lijstverzoek, paginering en
  downloadlinks; If-Match; versturen bij verbergen; de tijd van OneDrive; strikt wegschrijven in IndexedDB). Schrijft
  alleen in de submap proef/ van de app-map en leent de aanmelding van de app, alleen-lezen. Staat niet in de service
  worker en niet in het menu. Gaat na de proef weer weg. Nagespeeld tegen een nagemaakte OneDrive; de echte uitslag
  komt van de apparaten zelf.

## 18ij (hoofdtak) — 1352963-006: het aantal in de eerste kop bij Inklappen in de titelbalk (19 dec)
- Staat Inklappen in de titelbalk, dan is de knop in de eerste kop weg. De lege groep eromheen hield nog een
  tussenruimte van 8 px over, waardoor het aantal in die kop 8 px links van de andere stond. De groep neemt nu geen
  ruimte meer in als zijn enige knop in de titelbalk staat. Opmaaktest erbij (faalt zonder de herstelling: −8).

## 18ik (hoofdtak) — 1352964-001: alles klappen altijd in de bovenste kop (20 dec)
- Wens van de gebruiker: op de laptop is de knop in de titelbalk te ver weg voor de muis. De knop Alles in-/uitklappen
  staat weer altijd in de bovenste kop, ook als Inklappen in de titelbalk aan staat (die knop komt er dan bij), en ook
  als de bovenste kop de lege kop Vastgezet is. De klasse intitel en zijn twee opmaakregels zijn weg.
- Tests die falen op de oude code: schermtest 5zFY (drie controles) en 5zE2 (één); de opmaaktest van 18ij meet nu dat
  het aantal op dezelfde plek blijft. Drie mutaties in plaats van de twee die niet meer aangrepen.
- Het versienummer 1352964-001 bestaat ook op de tak sync-logboeken (daar de synckern); bij het samenvoegen krijgt
  de app een nieuw nummer.

## 18il (hoofdtak) — 1352964-002: Gedaan opent met, en Smal venster grijs als het venster gemaximaliseerd is (20 dec)
- Wens van de gebruiker: de schakelaar "Gedaan met vlagfilter" was niet terug te vinden als startfilter en kende geen
  Herhaal. Het is nu het keuzeveld "Gedaan opent met": Alles, Volgen of Herhaal. De bewaarde waarde houdt de oude naam
  (gedaanVlag; "1" is Volgen), zodat een eerdere keuze blijft staan. Herhaalt er niets, dan opent Gedaan op Alles.
- Melding van de gebruiker: de knop Smal venster verscheen niet na aanzetten. Oorzaak: in een gemaximaliseerd venster
  was de knop weg (besluit van 16 dec). Nu blijft hij staan, grijs en niet te bedienen, zoals Per lijst en Inklappen.
- Tests die falen op de oude code: 5zE9 (keuzeveld, Herhaal, terugval op Alles) en 5zDJ (gemaximaliseerd). Vijf
  mutaties erbij, alle gevangen door deze delen.

## proef.html vervangen door de tweede OneDrive-proef, deel A (25 dec; tijdelijk, geen onderdeel van de app)

- Alleen proef.html is vervangen (uit de branch sync-logboeken, 3f5a8e4); de app en zijn versie zijn niet veranderd.
- De pagina staat op main omdat hij alleen daar op het adres van de app te openen is. Schrijft alleen in proef2/.

## proef.html hersteld na de eerste uitslagen (25 dec; tijdelijk, geen onderdeel van de app)

- Uit de branch sync-logboeken (33fe47b): A1 las een gelukt antwoord twee keer en gaf daardoor geen uitslag; het
  vooraf maken van de map (400) is weg; A3 vraagt elke vorm drie keer. De app en zijn versie zijn niet veranderd.

## proef.html: meting A8 erbij (26 dec; tijdelijk, geen onderdeel van de app)

- Uit de branch sync-logboeken (b06eeca): een knop voor meting A8, schrijven op het vaste nummer van een bestand.
  De app en zijn versie zijn niet veranderd.

## proefb.html erbij: de tweede OneDrive-proef, deel B (26 dec; tijdelijk, geen onderdeel van de app)

- Uit de branch sync-logboeken (1f82024): een losse proefpagina met de code van de nieuwe sync, die alleen in de map
  proef2/ en in een eigen opslag op het toestel schrijft. De app en zijn versie zijn niet veranderd.

## proefb.html bijgewerkt (26 dec; tijdelijk, geen onderdeel van de app)

- Uit de branch sync-logboeken (6d7fa36): een echte kopie van de opslag voor de proef met de dubbelganger, en de
  teller van bytes terug. De app en zijn versie zijn niet veranderd.

## proefb.html hersteld: de knop B7 (26 dec; tijdelijk, geen onderdeel van de app)

- Uit de branch sync-logboeken (3b705ed): de lus van knop B7 draaide bij een verlopen aanmelding zonder rem door;
  hersteld, met een eigen noodrem voor de pagina. De app en zijn versie zijn niet veranderd.

## proefc.html: de tweede OneDrive-proef, deel C (26 dec; tijdelijk, geen onderdeel van de app)

- Uit de branch sync-logboeken (6227538): een losse proefpagina die alleen in de map proef2/c/ schrijft: een groot
  stuk schrijven en ophalen, een bestaand stuk nog eens aanmaken, en twee toestellen die tegelijk hetzelfde
  bestand aanmaken. De app en zijn versie zijn niet veranderd.

## proefd.html: de tweede OneDrive-proef, deel D (27 dec; tijdelijk, geen onderdeel van de app)

- Meet waar het opruimen van de nieuwe sync op leunt: wat weghalen antwoordt, of de lijst van een map de datum van
  aanmaken noemt, en hoe lang vijftig weghalen duurt. Schrijft en verwijdert alleen in de map proef2/d/.

## proefe.html: heen en terug met een echte backup (28 dec; tijdelijk, geen onderdeel van de app)

- Uit de branch sync-logboeken (1b81fe4): kies een lokale backup, de pagina rekent hem om naar de nieuwe sync, leest hem terug en vergelijkt veld voor
  veld. Toont alleen aantallen, veldnamen en vormen. Geen toegang tot het netwerk; de app en zijn versie zijn niet veranderd.

## 18ig — 1352963-006: stap A1 van de nieuwe sync, het blok Synckern (19 dec; tak sync-logboeken)
- De eerste zuivere functies van de nieuwe sync, in de kern: de sleutel (hlc, profiel), de patronen van id, ?-id,
  veldnaam en waarde (de veldtabel), het lezen van een handeling uit een logbestand, en het toepassen van `nieuw` en
  `zet` op gewone velden, met onvolledige records. Een record is { id, velden } met per veld [waarde, hlc, profiel].
  De app roept nog niets hiervan aan; de oude sync blijft tot de overstap. Tekstvelden, vinkvelden, `noem`, `vink`
  en `volgorde` worden bij het lezen geweigerd tot stap A2.
- Tests in een eigen bestand, sync-tests.cjs (75 controles): vaste scenario's per regel, een generator van
  willekeurige handelingen (ook ongeldige) met een vast zaadje, een orakel dat de stand op een andere manier
  uitrekent, eigenschapstests (elke volgorde, twee keer toepassen, elke snede, niets verdwijnt, bevroren invoer) en
  de prestatienorm. Gemeten: 50.000 handelingen toepassen in ±100 ms (norm 250), lezen ±95 ms.
- 32 mutaties (naam begint met `synckern:`), alle gevangen; mutaties.py draait die tegen sync-tests.cjs. De controle
  op GitHub draait sync-tests.cjs mee. De lijst WACHTEND in sync-tests.cjs noemt wat de app nog niet aanroept.

## 18ih — stap A1 herzien na review 11 (19 dec; tak sync-logboeken, versie blijft 1352963-006)
- Een onafhankelijke review van het blok Synckern gaf 5 ernstige, 9 belangrijke en 9 kleine punten; de regels zelf
  klopten, de geldigheid hing op vier plekken van het apparaat af. Herzien volgens negen besluiten:
  - het blok staat op zichzelf (niets van de schermcode, geen Date, geen URL, geen Unicode-tabellen): eigen
    rekenkunde voor dag en week, een vast patroon voor een link, vaste regels voor tags en naam, grenzen op elk veld,
    geen losse halftekens;
  - een noodrem op de hlc (1 januari 2100);
  - `velden` is een Map; lezen via veldWaarde, veldSleutel en veldNamen;
  - afspelen geeft een laag en de gewijzigde ids, kopieert een record hooguit één keer per ronde en kan boven een
    laag werken (de eigen wachtende handelingen);
  - een logbestand met een onbekende actie geeft niets toepasbaars; elke handeling draagt zijn plek in het bestand;
  - het veld `volgorde` wordt tot stap A2 geweigerd.
- sync-tests.cjs: 95 controles, ook onder vijf tijdzones; 73 mutaties, alle gevangen.

## 18ii — stap A1 herzien na review 12 (19 dec; tak sync-logboeken)
- De tweede review vond geen ernstige fouten meer; wel een te streng linkpatroon, een valkuil in de laag,
  verplaatste kosten en 43 mutaties die geen controle rood maakte. Herzien volgens vier besluiten:
  - links mogen `{ } | ^` bevatten (OneNote, SharePoint); tags op een vaste reeks verboden tekens, geteld in
    codepunten; een jaar van 0001 t/m 9999;
  - een element zonder actie is rommel, alleen een bij naam genoemde onbekende actie houdt een bestand tegen;
  - `laagVan` (de laag opnieuw opbouwen) en `standBijwerken` (de stand op zijn plek bijwerken), met de regel dat een
    laag bij precies één stand hoort; `veldNamen` gesorteerd.
- sync-tests.cjs: 111 controles; 126 mutaties, alle gevangen. Het kopiëren van een groot record wordt geteld in
  plaats van geklokt. Regeltabel 5.2 (hoofdstuk M bijgewerkt, hoofdstuk N nieuw).

## 18ij — 1352963-007 en 1352964-001: stap A1 herzien na review 13 (19 dec; tak sync-logboeken)
- De derde review vond geen ernstige fouten: 145 miljoen vergelijkingen met een eigen, onafhankelijke uitwerking van de
  regeltabel gaven één verschil (geërfde eigenschappen, via JSON niet te bereiken). Wel twee plekken waar de kern
  verkeerd gebruik stil toeliet, en 14 mutaties die geen controle rood maakte. Herzien volgens drie besluiten:
  - toepassen neemt alleen een handeling aan die door `handelingLees` is gegaan (een merkteken); iets anders geeft een
    fout. Ook een eigen wijziging gaat dus langs de controle op geldigheid;
  - de stand, de ronde en de wachtlaag zijn drie dingen die de kern zelf uit elkaar houdt: `standNieuw`, `rondeVan`,
    `standBijwerken` (alleen een ronde van deze stand en deze telling, precies één keer), `wachtlaagVan`,
    `wachtlaagErbij`, `recordVan` en `momentopname`. Een wachtlaag kan nooit in de stand verwerkt worden en een
    verouderde wachtlaag geeft een fout. `afspelen`, `laagVan` en `metLaag` zijn vervallen;
  - `regelToe` weigert een handeling voor een ander record; lezen telt alleen eigen eigenschappen; een poort is
    hooguit 65535; een logbestand met iets van stap A2 wordt als geheel tegengehouden.
- De uitwerking van de reviewer staat als vast orakel in tests/sync-referentie.cjs; sync-tests.cjs vergelijkt de kern
  ermee vanaf de ruwe handelingen (de stand, het lezen per element, de randen van elk patroon, de hele veldtabel).
  De veldtabel van de tests kreeg buurwaarden; de twee controles die niets bewezen zijn herschreven.
- sync-tests.cjs: 138 controles (node en bun, drie zaden); 219 mutaties, alle gevangen. De kinderen van de
  tijdzonecontrole slaan de controles over: de hele reeks duurt ±7 s.
- Gemeten, oud tegenover nieuw (beste van vijf, twee keer): 50.000 handelingen lezen 66 → 88 ms, toepassen 31 → 41 ms,
  één ronde op grote records 51 → 69 ms; 100 rondes en 500 losse rondes gelijk; het echte patroon (500 rondes op
  50.000 records) 8 → 10 ms. Het merkteken en het lezen van eigen eigenschappen kosten samen ±0,4 µs per handeling.
- Bevriezen van wat de kern teruggeeft kostte gemeten 10% bij het lezen en 13 tot 25% bij het toepassen, meer dan de
  afgesproken tiende; voorgelegd en toch gekozen (1352964-001): een gelezen handeling met zijn velden, een record
  en het drietal van een veld zijn bevroren. De Map `velden` kan dat niet zijn. Daarmee 139 controles en 226
  mutaties, alle gevangen.
- Regeltabel 5.3 (hoofdstuk O). De weigering van een hoger formaat schuift naar stap A3.

## 18ik — 1352964-002: stap A2a, tekst in de synckern (20 dec; tak sync-logboeken)
- Stap A2 is in drie deelstappen geknipt (tekst, vinkjes, volgorde); dit is de eerste. Vinkjes blijven een eigen veld
  per regel. Per deelstap breidt een onafhankelijke schrijver, die alleen de regeltabel kent, de referentie uit
  vóór de kern gebouwd wordt; zijn 24 + 8 raadpunten zijn in de regeltabel gedicht (5.4 hoofdstuk P, 5.5 hoofdstuk Q).
- De kern leest nu een tekst-`zet` met `voort`, een `noem` en een `nieuw` met tekstvelden, en past ze toe. Een
  verwijzing telt alleen als hij naar een lagere sleutel wijst; al het andere wordt overgeslagen en geteld, de tekst
  zelf geldt. Twee verschillende teksten met dezelfde sleutel blijven allebei. Een record is { id, velden, tekst }.
  Nieuw: `andereVersies`, `getoondeVersies`, `genoemdeSleutels`.
- Vinkjes en volgorde houden een logbestand nog als geheel tegen; tekst en `noem` niet meer.
- De vergelijking met de referentie vond één verschil (de telling bij een `nieuw` zonder tekstveld); de kern is
  aangepast. sync-tests.cjs: 158 controles; 276 mutaties, alle gevangen.
- Gemeten: 5.000 tekstwijzigingen in losse rondes ±60 ms, 50.000 in één ronde ±210 ms. De rij genoemde sleutels is
  niet bevroren: dat kost in JavaScriptCore een milliseconde per keer.

## 18il — 1352964-003: stap A2a herzien na review 14 (20 dec; tak sync-logboeken)
- Review 14 vond geen ernstige fouten en geen verschil in 11 miljoen eigen vergelijkingen. Twee belangrijke punten:
  de kern leidde "van deze ronde" af uit "niet bevroren" (een vreemd record werd ter plekke beschreven), en
  prestatienorm 2 mat de test in plaats van de kern (een tellende Map-onderklasse, en geen echte laag meer).
- Herzien: een ronde houdt zelf bij wat hij maakte; records dragen een merkteken en een vreemd record wordt geweigerd;
  zoeken in de rijen van een tekstveld met halveren en een lange voort in één gang; de gelezen voort gesorteerd en
  zonder dubbelen; `voortBijOpenen` en `overgeslagenBij` erbij; de rijen van een tekstveld zijn niet bevroren.
- Tests: tellen van kopieën alleen binnen `metTelling`; norm 2 met een echte wachtlaag (grens 2,5 s); controles die
  stappen tellen werken ook in de mutatieloop; de proef "zoals een correcte app" maakt nu ook een nieuw item met
  tekst en gooit weg in het bewerkscherm. 168 controles; 295 mutaties, alle gevangen. Regeltabel 5.6 (hoofdstuk R).

## 18im — 1352964-004: stap A2b, vinkjes in de synckern (20 dec; tak sync-logboeken)
- De regels staan in regeltabel 5.7 en 5.8 (hoofdstuk S en T); de onafhankelijke schrijver vond 26 raadpunten en één
  echt gat: openen en ongewijzigd opslaan zette een vinkje uit. Besloten: het bewerkscherm opent met de getoonde
  standen in de tekst.
- De kern leest een `vink` (een fout vakje vervalt alleen zelf; twee keer hetzelfde vakje: aan wint) en past hem toe;
  de vinkvelden staan in een eigen deel van het record. Rekenregels als gewone functies: de regel met een vakje, de
  hash, de vakjes van een tekst, getoond, de notitie met de getoonde standen, de tik, opslaan, en "alleen in vakjes
  verschillen". Alleen `volgorde` houdt een logbestand nog tegen.
- Kern en referentie gaven geen enkel verschil. sync-tests.cjs: 183 controles; 377 mutaties, alle gevangen.
- Gemeten: 2.000 vakjes in 100.000 tekens tonen in ±10 ms; 5.000 tikken 50 ms bij 100 vakjes en 0,4 s bij 2.000
  vakjes (een ronde kopieert de Map met vinkvelden; de norm is daarop gesplitst).


## 18in — 1352964-005: synckern, vinkjes na review 15 (20 dec)
- Review 15 op stap A2b: geen ernstige bevinding, één belangrijke (de snelheidscijfers maten de testomgeving en van
  een tik alleen het toepassen), negen kleine, vier vragen. Alle besluiten gebouwd (regeltabel 5.9, hoofdstuk U).
- Kern: een tik geeft het getoonde vakje terug en ontleedt de notitie niet opnieuw; notitieOpenen geeft tekst en basis
  samen; een vakje zonder volgnr telt bij het vergelijken als gewone tekst; de hash rekent een los halfteken als
  U+FFFD en staat uitgeschreven; elk deel van een vink-element wordt één keer gelezen; opslaan en vergelijken geven
  een fout bij verkeerde invoer. De referentie is door de onafhankelijke schrijver bijgewerkt vanuit de regeltabel.
- Tests: 191 controles. De normen voor vakjes meten op de kern zoals de app hem laadt, met een norm voor de hele tik
  en voor openen en opslaan, en een controle dat alles recht meegroeit. 393 mutaties, alle gevangen.

## 18io — 1352964-006: synckern stap A2c, volgorde lezen en toepassen (20 dec)
- De handeling volgorde en het veld volgorde worden gelezen en toegepast (regeltabel 6.0, hoofdstuk V): dubbelen
  tellen één keer (de laatste plek), ongeldige ids vervallen alleen zelf, de nummering is aaneengesloten, meer dan
  9999 ids of geen enkel geldig id laat de handeling als geheel vervallen. Sorteren komt in A3, met de boom.
- "Nog niet gebouwd" bestaat niet meer; alleen een onbekende actie houdt een logbestand tegen.
- De onafhankelijke schrijver heeft de referentie uitgebreid vanuit de regeltabel; kern en referentie gaven geen
  verschil. 198 controles, 416 mutaties (alle gevangen).

## 18ip — 1352964-007: synckern, volgorde na review 16 (20 dec)
- Review 16 op stap A2c: geen ernstige en geen belangrijke bevinding, acht kleine, vier vragen voor A3.
- Kern: de lengte van een rij (k, ids) wordt één keer gelezen; het toepassen van een volgorde is een eigen functie;
  een actie die handelingToe niet kent, geeft een fout. Verder geen wijziging in gedrag.
- Tests: alle prestatienormen meten op de kern zoals de app hem laadt; de controle op de generator hangt bij geen
  zaad meer van het toeval af (duizend zaden groen); vaste gevallen voor drie regels; een controle dat een volgorde
  recht meegroeit. 200 controles, 425 mutaties (alle gevangen).

## 18iq — 1352964-008: synckern stap A3a, de boom (20 dec)
- De boom zegt wat waar staat (regeltabel 6.1, hoofdstuk W): de plaats van elk record en elke ?-knoop, de kinderen van
  een knoop in groepen, of een ?-knoop in beeld is, en de geldige plek van een favoriet of context. Onder een ?-knoop
  geldt geen eigen volgorde. Sorteren op naam blijft bij het scherm.
- De index wordt per record bijgewerkt; een wijziging van een context, map of lijst plaatst alleen opnieuw wie naar
  hem wijst.
- De onafhankelijke schrijver heeft de referentie uitgebreid; kern en referentie gaven geen verschil. 210 controles,
  52 nieuwe mutaties (alle gevangen).

## 18ir — 1352965-001: synckern, de boom na review 17 (21 dec)
- Review 17 op stap A3a: geen ernstige bevinding, één belangrijke (een boom die door de aanroeper wordt bijgewerkt,
  veroudert stil als die een record vergeet; aangetoond met wachtlaagErbij), negen kleine, vier vragen.
- De boom hoort nu bij een stand en houdt zichzelf bij: standBijwerken werkt hem bij, en elke vraag noemt de
  wachtlaag waardoor gekeken wordt. boomNieuw, boomBij en boomVerversen zijn er voor de aanroeper niet meer.
- Opnieuw plaatsen gaat hooguit drie lagen diep; het niveau van een knoop zonder recursie; de lengte van een rij ook
  in voortLees en handelingenLees één keer gelezen.
- Tests: 216 controles; vaste gevallen voor de gaten die de reviewer vond; de generator voor bossen heeft een zware
  stand; drie verhoudingscontroles meten tot drie keer; mutaties.py geeft een mutatie vijf minuten. 503 mutaties, alle
  gevangen (alle opnieuw gedraaid).

## 18is — 1352965-002: synckern, de boom na review 18 (21 dec)
- Review 18 op de boom na review 17: geen ernstige bevinding, één belangrijke (wisselen van laag kost per keer de
  hele laag en geen controle bewaakte het), zes kleine, drie vragen.
- Afspraak: één beeld, één laag. standNieuw kopieert de Map die hij krijgt. Een fout in de boom laat een ronde niet
  mislukken; de boom bouwt daarna opnieuw op. Alleen undefined en null zijn "geen laag".
- Tests: 220 controles; het vangnet is getest; elke vraag ook als enige en eerste vraag met een laag; de normen meten
  wat ze zeggen; de groeicontrole meet ook wisselen van laag en hernoemen.

- 514 mutaties van de synckern, alle opnieuw gedraaid en alle gevangen (twee via de tijdgrens van vijf minuten). Eén
  mutatie is geschrapt als gelijkwaardig: de boom bijwerken vóór de telling, nu de boom een fout inslikt.

## 18it — 1352965-003: synckern stap A3b, herhalen (21 dec)
- De kern maakt de handelingen van afronden en terugtikken van een herhalende actie en beantwoordt "herhaalt dit?" en
  "is dit afgerond?" (regeltabel 6.3, hoofdstuk X). De volgende datum en de tijdstippen komen van de app.
- Besluiten: een item met al drie datums in het id rondt af als gewone actie; terugtikken terwijl de actie weg of
  onvolledig is, maakt van het gedane item een gewone open actie; "de laatste keer?" loopt één keer door alle records.
- De onafhankelijke schrijver heeft de referentie uitgebreid; kern en referentie gaven geen verschil. 241 controles;
  95 nieuwe mutaties, alle gevangen (609 in totaal; de 514 oudere zijn niet opnieuw gedraaid: hun code is niet gewijzigd).

## 18iu — 1352965-004: synckern, herhalen na review 19 (21 dec)
- Review 19 op stap A3b: twee ernstige bevindingen (opnieuw afronden wiste een aantekening op het gedane item; de
  controle tegen de referentie was op de helft van de zaden rood door de volgorde binnen een voort), acht belangrijke.
- Besluiten: geen voort meer bij opnieuw afronden; een vaste kop in elke ronde; "de laatste keer" is wat het laatst is
  afgerond; de gewone tak van terugtikken alleen bij een levende herhalende herkomst; herhalen uit stuurt altijd klaar
  leeg; de functies zijn opnieuw aan te roepen tegen een nieuwe stand (een wachtende afronding van een keer die elders
  al is afgerond, vervalt); de kern kan zeggen dat een keer al als gedaan staat.
- De onafhankelijke schrijver heeft de referentie bijgewerkt (regeltabel 6.4); geen verschil op 62 zaden. 246 controles;
  122 mutaties van herhalen, alle gevangen (636 in totaal; de 514 oudere zijn niet opnieuw gedraaid).

## 18iv — 1352965-005: synckern, herhalen na review 20 (21 dec)
- Review 20: de besluiten van review 19 waren goed gebouwd (halve uitkomsten door sleutels door elkaar: 0 van 26).
  Twee ernstige punten over opnieuw uitrekenen: welke sleutel een opnieuw uitgerekende aanroep krijgt (besluit: die
  van het moment van synchroniseren; opslagstap), en een fout waar "niets" hoort (hersteld in de kern).
- Kern: afronden vervalt alleen als de keer echt al gedaan is, anders wordt de keer afgerond waar de actie nu op
  staat; keer voor keer terug (klaar naar de keer ervoor); de voort noemt alleen de sleutel van de vorige afronding;
  een notitie afronden doet niets.
- Regeltabel 6.5: hoofdstuk Z vervangt X en Y. De onafhankelijke schrijver heeft de referentie bijgewerkt.
- 254 controles; 144 mutaties van herhalen, alle gevangen (658 in totaal; de 514 oudere zijn niet opnieuw gedraaid).
  Geen verschil met de referentie op 43 zaden.

## 18iw — 1352965-006: synckern, herhalen na review 21 (21 dec)
- Review 21 op de kern van herhalen: klaar om op verder te bouwen, niets ernstigs; vier keuzes en twee gaten in de
  tests.
- Besluiten: een afronding doet niets als de actie op een keer staat die al gedaan is; afronden geeft ook terug welke
  keer is afgerond; staat de actie al open op de keer van het getikte item, dan gaat alleen dat item weg; terugtikken
  zet een actie nooit vooruit in de tijd en werkt ook als klaar van de actie naar geen keer meer wijst.
- In plaats van een volledige review: de zoektocht van de reviewer opnieuw op de nieuwe kern (ruim 1,1 miljoen
  toestanden: geen fout, geen tekst kwijt, geen keer uit beeld door terugtikken) en de referentie op 43 zaden.
- 259 controles; 163 mutaties van herhalen, alle gevangen (677 in totaal; de 514 oudere zijn niet opnieuw gedraaid).
  Eén mutatie geschrapt als gelijkwaardig (de vraag naar de vorm van de datum in keerGedaan: zo'n id komt niet
  door het lezen); één gat gedicht (een keer met dezelfde sleutel waar klaar van de actie naar wijst).

## 18ix — 1352965-007: synckern stap A3c, de klok en een heel logbestand (21 dec)
- De kern leest een heel logbestand (formaat, regelversie, profiel): een nieuwer formaat of een nieuwere regelversie
  wordt tegengehouden tot de app is bijgewerkt; tijden die niet oplopen worden toegepast en gemeld.
- De klok als rekenwerk zonder klok: de voorlopige hlc, gezien, en het begrenzen bij het samenstellen (H3). Een blok
  van één aanroep blijft aaneengesloten.
- De onafhankelijke schrijver heeft de referentie uitgebreid (regeltabel 6.7, hoofdstuk AA); geen verschil.
- 270 controles; 61 mutaties van de klok en het logbestand, alle gevangen (738 in totaal; de oudere zijn niet opnieuw
  gedraaid). Drie gaten gedicht (geërfde eigenschappen en een rij met een kop).

## 18iy — 1352965-008: synckern, de klok na review 22 (21 dec)
- Review 22 op stap A3c (en herhalen meegelezen): klaar om de opslagstap op te bouwen, niets ernstigs; drie keuzes
  en veel gaten in de tests van de klok (16 van 36 mutaties van de reviewer overleefden).
- Besluiten: de kern geeft geen hlc af boven de noodrem (een fout); een blok is ondeelbaar, met een controle in de
  kern (blok en aantal per element) en een regel voor de opslagstap; een logbestand met tijden ver vooruit wordt
  geweigerd (opslagstap). Verder: een onmogelijke tijd van OneDrive is een fout; een hogere regelversie gaat voor
  een kapot profiel.
- 275 controles; 88 mutaties van de klok en het logbestand, alle gevangen (765 in totaal; de oudere zijn niet opnieuw
  gedraaid). Vijf gaten gedicht; één overbodige controle uit de code gehaald.
- In plaats van een volledige review: de proeven van de reviewer opnieuw op de nieuwe kern (20.000 keer twee
  apparaten: 0 gemengde koppen, en de drie tegenproeven worden nu alle geweigerd; de eigenschappen van begrenzen op
  225.000 wachtrijen; de scenario's van J) en de referentie op 43 zaden.

## 18iz — stap A3d, samenpersen: alleen de regels (21 dec)
- Besluit: samenpersen in de wachtrij wordt gebouwd bij de opslagstap, samen met de wachtrij zelf. De regels die nog
  ontbraken (nooit over of in een blok, vinken, volgordes) staan in de regeltabel (6.9, hoofdstuk AB). Geen code.
- De kern van de nieuwe sync (stap A1 tot en met A3) is hiermee af; hierna een brede review over de hele kern.

## 18ja — 1352965-009: synckern, de kern afgerond na review 23 (21 dec)
- Review 23, breed over de hele kern: een solide basis voor de opslagstap, niets ernstigs. 9.600 willekeurige
  werelden met twee en drie profielen (1,75 miljoen handelingen): geen tegenvoorbeeld. Negen belangrijke punten,
  bijna allemaal besluiten voor de opslagstap; 17 kleine voor het onderhoud van de kern.
- Tien besluiten van de gebruiker (besluiten-review23.md): de stand is altijd volledig geladen; de hash van de
  stukken met de ingebouwde SHA-256, buiten de kern; elk record van schijf wordt nagekeken; volgnummers voor
  wachtende teksten met een controle; wat getypt is blijft bewaard of gaat zichtbaar naar "niet toegepast"; de rode
  stip komt als mockup; elke fout van de kern draagt een soort; de wachtlaag wordt na elk ophalen gecorrigeerd; het
  venster waarin gewerkt wordt is vanzelf de baas (er schrijft er altijd maar één); het plan belooft alleen de
  omvang die getest wordt.
- Gebouwd in de kern, zonder iets aan de uitkomst te veranderen: de soort van een fout (noodrem, tijd, gebruik);
  verkeerd gebruik van de stand is een fout van de kern; een `nieuw` leest elke waarde één keer; elke uitkomst van
  herhalen is bevroren; de groep met prio laag heet `prioLaag`; elke grens staat één keer; vaste waarden en
  merktekens staan vóór hun eerste gebruik; de testhaak `tel` is uit terugtikken (de tests tellen nu zelf, met een
  eigen kern); een dubbele regel in de boom en een dubbele lege rij zijn weg.
- 286 controles (was 275). Zeven falen op de oude code; vier zijn bewaking die op de oude code al goed was (geen naam
  van de kern elders in de app, twee tellers op de boom voor de gaten uit de steekproef van de reviewer, een norm
  voor een wachtlaag van 2.000). Terugtikken op 50.000 records is niet trager geworden (3,5 ms, gemeten naast de
  oude code).
- Mutaties van de kern: 780 (was 765; één vervallen omdat het patroon niet meer bestaat, 16 nieuw). Alle 780 zijn op
  deze kern gedraaid en gevangen. Vier daarvan door de tijdgrens van vijf minuten: twee die alleen de snelheid
  raken, één die een eigenschapstest zo traag maakt dat hij na ruim vijf minuten faalt (los nagedraaid: de controle
  "een blok is ondeelbaar" vangt hem), en één waarbij de kern in een eindeloze lus raakt (een blok met aantal nul);
  die laatste wordt dus alleen gevangen doordat de reeks niet eindigt. De lijst in mutaties.py is voortaan de bron
  (de hulpscripts waarmee hij gemaakt is, zijn niet bewaard).
- De regeltabel is 6.10: de kernhoofdstukken bevroren, een leeswijzer vooraan met de plekken die later vervangen
  zijn, X en Y weggehaald, hoofdstuk AC voor deze ronde. De regels voor de opslagstap komen in een eigen opslagtabel.
- Niet gebouwd, hoort bij de opslagstap: de maakfunctie, de volgnummers, het opnieuw uitrekenen, de vensters.

## 18jb — 1352966-001: synckern, tweede ronde na review 24 (22 dec)
- Review 24 op de vorige ronde: de kern is klaar om de opslagstap op te ontwerpen, niets ernstigs; de uitkomst van
  de kern was gelijk gebleven (ruim 4 miljoen vergelijkingen oud naast nieuw). Wel drie wijzigingen naar buiten die
  in 18ja niet genoemd waren: een ronde en een wachtlaag nemen alleen nog een echte rij; `standNieuw(0)` en
  `standNieuw(false)` zijn een fout; de boom geeft op een record dat niet van de kern komt een fout van de motor.
  En: er waren 43 mutaties herschreven, niet 39.
- Vijf besluiten van de gebruiker (besluiten-review24.md), waarvan vier nu gebouwd:
  - wat geen item (meer) is, geeft bij afronden, terugtikken en herhalen uit niets in plaats van een fout: een ouder
    bestand van een ander apparaat kan de soort veranderen terwijl de wijziging wacht;
  - een tijd van OneDrive die geen bruikbaar getal is, heeft de soort `tijd`, niet `gebruik`;
  - een noodrem zegt waardoor (`eigen`, `gezien` of `klok`), en bij meer redenen tegelijk gaat `gebruik` voor, dan
    `tijd`, dan `noodrem`;
  - de kern staat in één afgesloten ruimte (`Synckern`); de test op namen buiten het blok is daarmee vervallen.
  Het vijfde (ook de leesfuncties weigeren een record zonder merkteken) hoort bij de maakfunctie in de opslagstap.
- Verder: de klok van het toestel mag onder nul staan (geen fout in de code); de lus van begrenzen eindigt altijd,
  ook als de controle op het aantal zou ontbreken; een stand begint leeg of met een Map van records van de kern,
  elk onder zijn eigen id; mutaties.py toont bij de tijdgrens wat er tot dan rood was.
- De onafhankelijke referentie is opnieuw uit de regeltabel (6.11) bijgewerkt, zonder de kern te zien; hij kon dat
  zonder de weggehaalde hoofdstukken X en Y. Kern en referentie geven op 4.000 vijandige aanroepen van begrenzen en
  4.000 van de voorlopige hlc dezelfde uitkomst, dezelfde soort en dezelfde oorzaak (in één keer gelijk).
- 295 controles (was 286): tien nieuwe, één vervallen (de test op namen). Negen van de tien falen op de oude code
  (één doordat de oude code daar blijft hangen); één is bewaking voor twee gaten in snelheid die de reviewer vond.
  Zes bestaande controles zijn aangepast aan de
  nieuwe regels. Snelheid oud naast nieuw op 50.000 records, node en bun: geen verschil buiten de ruis.
- De regeltabel is 6.11 (hoofdstuk AD; de leeswijzer noemt nu ook de plekken die AD vervangt); het plan is 5.1
  (hoofdstuk 5 en 14 volgen de besluiten over de vensters, het volledig laden en de omvang).
- Mutaties van de kern: 805 (was 780: 25 nieuw, 33 herschreven omdat hun regel veranderde). Alle 805 op deze kern
  gedraaid en gevangen. Twee daarvan alleen door de tijdgrens van vijf minuten; beide raken alleen de snelheid. De
  mutatie die de kern eerder in een eindeloze lus bracht (een blok met aantal nul) valt nu binnen de tijd op een
  gewone controle.

## 18jc — 1352966-003: synckern, opslag deel 1: de vorm op het toestel en de maakfunctie (22 dec)
- Ontwerp (opslag-deel1.md) en twee besluiten (besluiten-opslag.md): een record wordt voluit weggeschreven, elk
  veld met zijn eigen sleutel (geen regel voor "de sleutel die het vaakst voorkomt": ongeveer de helft meer bytes,
  geen verschil in snelheid); het archief staat per maand in een stuk in plaats van per jaar (per dag ongeveer 9 kB
  over de lijn in plaats van ongeveer 105 kB bij 2.500 afgeronde items per jaar).
- Ook besloten, uit de mockup van de rode stip: één blok bovenaan met één knop, zeven gevallen, de herstelknop
  zonder bevestiging, de lijst heet Niet gelukt en een melding sluit je met een kruisje (besluiten-review24.md).
- Gebouwd in de kern, als zuivere functies (regeltabel 6.12, hoofdstuk AE): `recordSchrijf` (de vaste vorm van een
  record), `recordMaak` (de maakfunctie: kijkt alles na en geeft een record of de reden; nooit een fout),
  `stukTekst` en `stukLees` (de tekst van een heel stuk; wat niet klopt komt apart met plek en reden, de rest
  laadt), `stukVan` (boom, open per map, archief per maand van de hlc van `klaar`, onvolledig; de maand wordt
  zonder klok of tijdzone uitgerekend).
- Besluit 24-4: elke vraag aan een record weigert wat geen record van de kern is. Een nagemaakt record of een kopie
  via JSON geeft nu een fout van de kern in plaats van een fout van de motor of stil een verkeerd antwoord; ook in
  de boom.
- De onafhankelijke referentie heeft hoofdstuk AE nagebouwd zonder de kern te zien. Op 300 willekeurige standen
  geven kern en referentie van elk record dezelfde vorm, hetzelfde stuk en dezelfde tekst van een stuk, en op
  ruim 6.700 beschadigde vormen dezelfde reden; in één keer gelijk. Zijn zeventien opmerkingen over de tabel staan in
  AE8.
- 304 controles (was 295): negen nieuwe, alle falen op de oude code (de functies bestonden niet; lezen nam een
  nagemaakt record aan); twee bestaande aangepast. De maand van het archief is tegen de kalender van de motor
  gelegd op elke maandgrens van 1970 tot 2100 en 4.000 willekeurige tijdstippen.
- Gemeten: een stuk van 50.000 records (12,8 MB) lezen met alles nakijken 340 tot 370 ms, de stand met de boom
  daarna 105 ms (node, de bouwmachine). De bestaande metingen oud naast nieuw op 50.000 records: binnen de ruis;
  terugtikken 3,3 naar 3,6 ms door het nakijken van het merkteken. Niet gemeten: IndexedDB, de telefoon.
- Nog niet: het echte opslaan, de hash van een stuk, de wachtrij, de vensters, OneDrive.
- Mutaties van de kern: 886 (was 805; 81 nieuw voor de vorm op het toestel). Alle gedraaid op deze kern en gevangen;
  twee alleen door de tijdgrens (beide raken alleen de snelheid). Van de nieuwe bleven er eerst drie over: één wees
  op een dubbele controle in de code (weggehaald, met de twee mutaties die erbij hoorden), twee op een gat in de
  tests (een tekststand waarvan `o` geen rij is; een item waarvan de lijst geen lijst is maar wel een map noemt);
  beide gedicht en opnieuw gedraaid.

## 18jd — 1352966-004: synckern, de kern van buiten dicht (na review 25, 22 dec)
- Review 25 (opslag deel 1) vond niets ernstigs; vijf besluiten (besluiten-review25.md). Gebouwd is besluit 25-1 en
  wat zonder keuze kon; 25-2 tot 25-5 horen bij de opslagtabel en deel 2.
- Besluit 25-1, de volledige afsluiting: wat de kern naar buiten geeft is een bevroren kaartje zonder inhoud. Een
  record toont alleen zijn id; een stand en een boom zijn leeg; een ronde en een wachtlaag dragen alleen een
  bevroren lijst van ids. De inhoud van een record staat in een eigen veld van een klasse (even snel als een
  gewone eigenschap; een WeakMap maakte terugtikken van 3 naar ruim 5 ms en viel af), die van een stand, ronde,
  wachtlaag en boom in een WeakMap. Via een record is de klasse niet te vinden. Twee functies erbij voor wat de
  app eerst zelf uitlas: `standTelling` en `wachtlaagIds` (regeltabel 6.13, hoofdstuk AF).
- Geen regel van de sync verandert. Nagerekend door de kern van vóór de afsluiting en de kern van nu dezelfde
  willekeurige handelingen te geven en elk antwoord dat van buiten te vragen is te vergelijken: 3.000 runs op node
  (484.107 vergeleken antwoorden) en 1.500 op bun, geen verschil (doen-ontwerp/afsluiting-bewijs). (Rechtgezet
  na review 26: dit script was smaller dan deze zin zegt: alleen geldige handelingen, één ronde en één wachtlaag
  per run, en de velden van een afronding gesorteerd. De reviewer heeft het breder nagedaan, zie 18je.) Wat wel anders
  is: `stukVan` neemt alleen een record dat in de stand staat; `regelToe`, `recordVan`, `momentopname` en de boom
  nemen alleen niets of null als "er is er geen" (0, een lege tekst en onwaar zijn een fout van de aanroeper);
  `voortBijOpenen` weigert een nagemaakt record ook bij een gewoon veld.
- De maakfunctie leest elke waarde één keer: wat nagekeken is, is wat bewaard wordt, en het record deelt niets met
  wat binnenkwam. Een geërfde `o` of `g` telt niet meer.
- `stukLees` geeft het kapotte element mee en noemt hooguit duizend meldingen (`kapotAantal` telt ze allemaal): een
  stuk vol rommel kost geen geheugen meer.
- `herhaalAfronden` noemt de links op naam: dezelfde afronding geeft voor en na het laden dezelfde handeling, teken
  voor teken.
- Een controle die niet meer te bereiken was, is weggehaald (in een stand kan van buiten niets meer gezet worden).
- De tests kijken in de kern door een kijkgat dat alleen het testbestand toevoegt; de app heeft het niet. 308
  controles (was 304): vier nieuwe, alle falen op de oude code; een paar honderd regels omgezet naar het kijkgat.
  De achttien gaten die review 25 vond zijn gedicht, en de generator van beschadigde vormen maakt nu ook sleutels
  van het profiel `omzet`, hlc's van een verschillend aantal cijfers, tekens buiten het basisvlak, namen die op
  een tekstveld of vinkveld lijken en twee beschadigingen tegelijk; kern en onafhankelijke referentie blijven
  gelijk.
- Rechtgezet in het ontwerp: per dag ongeveer 17 kB over de lijn, niet 9; het merkteken kostte 22 tot 36 ns per
  lezing, niet 7. Plan 5.2: stukken voluit en het archief per maand staan nu ook in hoofdstuk 4 en 6.
- Gemeten (node, de bouwmachine, 50.000 records): een stuk lezen met alles nakijken 304 ms, stand en boom 65 ms,
  de boom opbouwen 69 ms, terugtikken 3 tot 4,5 ms; oud naast nieuw binnen de ruis. Niet gemeten: de telefoon.
- Mutaties van de kern: 930 (was 886): 106 herschreven omdat de code eronder veranderde, 3 vervallen (het
  merkteken bestaat niet meer als los ding), 47 nieuw.
- Alle 930 mutaties van de kern gedraaid op deze kern en gevangen; twee alleen door de tijdgrens (beide raken
  alleen de snelheid). Van de nieuwe bleven er eerst twee over: één was gelijkwaardig (een getal in de
  maandberekening dat tussen 1970 en 2100 niets uitmaakt; weggehaald), één wees op een gat in de tests (een waarde
  die bij een tweede keer lezen iets anders geeft; gedicht).
- Review 26 op deze ronde (doen-ontwerp/review26-afsluiting-20261222.md): niets ernstigs, drie belangrijke punten
  en acht kleine; nog niet verwerkt.

## 18je — 1352966-005: synckern, na review 26 (22 dec)
- Review 26 op de afsluiting (doen-ontwerp/review26-afsluiting-20261222.md): niets ernstigs. Eigen vergelijking
  van de reviewer, oud naast nieuw: 4.000 runs op node en 2.000 op bun, 3,6 miljoen antwoorden, ook met ongeldige
  handelingen, de klok en logbestanden; geen onverwacht verschil. Snelheid en geheugen gelijk (gedeelde machine).
- B1, een fout die er al zat: een ronde of wachtlaag die berekend werd terwijl de stand tussendoor werd bijgewerkt
  (alleen mogelijk met een rij die zelf code uitvoert bij het doorlopen), werd aangenomen en kon een veld stil
  laten verdwijnen. De kern legt de telling van de stand nu vast vóór het rekenen; zo'n ronde is verouderd.
- Besluit 26-1 (keuze C): de kop en de regeltabel (6.14, hoofdstuk AG) zeggen eerlijk wat de afsluiting belooft
  (een afweer tegen vergissingen van de app) en wat niet (code die een ingebouwde functie van de pagina vervangt;
  zonder de strikte modus). Twee controles erbij: het script begint met de strikte modus, en de app vervangt
  nergens een ingebouwde functie.
- `standNieuw` neemt alleen een echte Map, uitgelezen met de eigen functie van Map.
- Elke fout van de kern draagt nu een soort, ook bij een veldnaam, tekst of sleutel van de verkeerde soort
  (veertien functies gaven dan een kale fout van de motor).
- De tests testen nu ook wat de app werkelijk naar buiten geeft: het hele blok geladen, elke naam dezelfde functie
  als de binnenkant, niets tussen het eindmerk en de uitgang. En dat de maakfunctie elke plek van de vorm precies
  één keer leest (29 plekken geteld).
- Resten opgeruimd: de grens van `stukLees` staat bij de andere grenzen, drie opmerkingen die het oude beschreven,
  twee testregels die niets meer deden. De ondergrens van de browser staat in het ontwerp (Chromium of Edge 94,
  Safari 16.4; uit de documentatie).
- Blijft liggen (stapA3-vragen.md): de grote controle van de afsluiting opknippen; de lange regels in het
  testbestand.
- 314 controles (was 308): zes nieuwe. Drie falen op de vorige code (B1, de echte Map, de soort van een fout); drie
  bewaken iets wat al goed was en zijn met mutaties nagelopen. Mutaties van de kern: 964 (was 930): 13 herschreven,
  34 nieuw.

## 18jf — 1352967-001: synckern, opslag deel 2a: de wachtrij (23 dec)
- Ontwerp (opslag-deel2.md) en drie besluiten (besluiten-opslag2.md): bouwen in vier stappen met een review na de
  tweede en de vierde; een kapotte regel in de wachtrij zet zichzelf en alles erna apart, wat ervoor staat wordt
  verstuurd; afronden en terugtikken vallen alleen tegen elkaar weg als er niets tussen staat.
- Gebouwd in de kern, als zuivere functies (regeltabel 6.15, hoofdstuk AH): `wachtrijNieuw`, `wachtrijLees` (de
  maakfunctie voor de wachtrij van het toestel), `wachtrijSchrijf`, `wachtrijAantal`, `wachtrijHandelingen` (de
  wachtende handelingen met de sleutels die bij versturen zouden gelden, besluit 23-8) en `wachtrijErbij` (een
  eigen handeling of een blok erbij; een eigen handeling die niet in zijn geheel geldt, is een luide fout).
- Besluit 23-4: een tekst die voortbouwt op een wachtende eigen tekst, onthoudt het volgnummer van die regel
  (`#41`), niet een sleutel die nog verandert. `wachtrijErbij` zet de sleutel die een scherm aanlevert zelf om; een
  eigen sleutel die de wachtrij niet kent, is een fout.
- Twee regels kwamen er bij het bouwen bij. Een sleutel van een ander toestel in een voort mag niet hoger zijn
  dan wat de regel gezien had: een eigenschapstest vond dat hij anders bij een achterlopende klok stil zou
  worden overgeslagen. En een eigen sleutel in een voort mag niet boven de laatst verzegelde liggen; de nabouwer
  wees erop dat een beschadigde wachtrij anders in zijn geheel onbruikbaar zou worden, dus kijkt `wachtrijLees`
  dat nu na en zet hij zo'n regel apart.
- De onafhankelijke nabouwer bouwde hoofdstuk AH na zonder de kern te zien (43 opmerkingen over de tekst, verwerkt
  in AH12). Naast elkaar gelegd op 120 willekeurige sessies en 720 beschadigde wachtrijen: gelijk, nadat één echte
  fout in de kern was hersteld die de vergelijking vond (een voort die geen rij is, voor een veld dat er niet
  staat, werd aangenomen).
- 326 controles (was 314): twaalf nieuwe; de functies bestonden niet, dus alle falen op de oude code.
- Gemeten (node, de bouwmachine): een tik bij 2.000 wachtende regels 0,2 ms (norm 5 ms); alles opnieuw opbouwen
  uit de wachtrij 4 tot 6 ms (norm 100 ms); de wachtrij op het toestel 267 kB. Niet gemeten: de telefoon.
- Nog niet: samenpersen (2b), opnieuw uitrekenen (2c), samenstellen (2d); het echte opslaan.
- Mutaties van de kern: 1.105 (was 964): 141 nieuw voor de wachtrij. Die zijn in twee rondes gedraaid. De eerste
  ronde liet 28 overlevers zien: een deel wees op code die niets deed (weggehaald), de rest op gaten in de tests
  (gedicht, onder meer een voort met een verwijzing naar een nummer dat niet bestaat). Na de tweede ronde en het
  opnieuw draaien van wat daarna nog veranderde, worden alle 141 gevangen. De andere 964 zijn niet opnieuw
  gedraaid (afspraak: de volledige reeks één keer aan het eind van de opslagstap).

## 18jg — 1352967-002: synckern, opslag deel 2b: samenpersen (23 dec)
- Gebouwd in de kern (regeltabel 6.16, hoofdstuk AI; voert I en AB uit): `wachtrijPers` geeft de samengeperste
  wachtrij. Twee losse zets op hetzelfde gewone veld worden één; een tekst gaat op in de tekst die erop voortbouwt;
  twee vinks worden één (hooguit 999 vakjes); een volgorde gaat op in een volgorde direct erna die al zijn ids
  heeft. Een blok, een regel met een aanroep en een volgorde zijn een grens. Een regel op een ander record mag
  ertussen staan.
- Een keuze die anders uitpakte dan in het ontwerp stond. Het ontwerp zei: samenpersen alleen bij het versturen.
  De wachtrij op het toestel blijft inderdaad zoals hij is (het klad en een open bewerkscherm verwijzen naar zijn
  volgnummers), maar de sleutels van de wachtende regels zijn nu altijd die van de samengeperste wachtrij, ook
  voor wat je ziet. Reden: samenpersen verschuift de sleutels van de regels erna een paar duizendsten van een
  seconde; rekende het scherm met de niet samengeperste rij, dan kon wat je ziet in een zeldzaam geval anders zijn
  dan wat er verstuurd wordt (besluit 23-8 wil dat die twee gelijk zijn).
- Wat het kost, gemeten (node, de bouwmachine, 2.000 wachtende regels die niet samen te persen zijn): een gewone
  tik 0,24 ms; een tik die opgaat in de vorige (typen in hetzelfde veld) bouwt de wachtlaag opnieuw op: 6,4 ms.
  Dat is de zwaardere variant, bewust gekozen omdat hij eenvoudig en altijd goed is; bij een gewone wachtrij van
  een paar tientallen regels is het niet te meten. Niet gemeten: de telefoon.
- De nabouwer vond drie keer een tegenvoorbeeld in de regels zoals ik ze eerst schreef: een `noem` die zonder
  voort overbleef, een sleutel boven wat de regel gezien had, en een wachtrij die bij nog eens samenpersen verder
  kromp. De regel is daarom eenvoudiger geworden: een tekst gaat alleen op als de latere op dat moment de enige
  is die naar hem verwijst; verwijzingen worden nooit vervangen. Daarna vond hij op een half miljoen willekeurige
  wachtrijen geen tegenvoorbeeld meer.
- De eigenschappen, elk een test op willekeurige wachtrijen: de uitkomst is gelijk (117 sessies, 1.768 opgegane
  regels: dezelfde waarden, vakjes, geldende teksten en andere versies als regel voor regel, met en zonder tijd
  van OneDrive); de samengeperste wachtrij is zelf een geldige wachtrij; nog eens samenpersen verandert niets.
  Kern en nabouwer geven op 120 sessies dezelfde samengeperste wachtrij.
- 330 controles (was 326): vier nieuwe; vier van stap 2a aangepast aan de nieuwe sleutels.
- Mutaties van de kern: 1.164 (was 1.105): 62 nieuw voor het samenpersen; drie van de wachtrij vervielen omdat
  de code eronder overbodig bleek. Alle 200 mutaties van de wachtrij en het samenpersen zijn gedraaid: de eerste
  ronde liet er 11 over (vier wezen op overbodige code, die is weggehaald; zeven op gaten in de tests, gedicht),
  daarna alle gevangen. De andere 964 zijn niet opnieuw gedraaid (afspraak).

## 18jh — 1352967-003: synckern, de ronde na review 27 (23 dec)
- Review 27 (onafhankelijk, op 1352967-002) vond één ernstig punt, vijf belangrijke en zes kleine. Verwerkt in
  regeltabel 6.17, hoofdstuk AJ; twee keuzes zijn van de eigenaar (besluiten 27-1 en 27-2).
- E1, twee vinks (besluit 27-1). Twee tikken op verschillende vakjes werden één handeling met het tijdstip van de
  tweede. Een vakje dat alleen de eerste noemde, won daardoor van wat er op een ander toestel tussendoor mee
  gebeurde. Nu gaat een vink alleen op in een latere die al zijn vakjes ook noemt.
- B3, een scherm bewaart volgnummers (besluit 27-2). Nieuw: `wachtrijVoort` zet de voort van het scherm om naar
  volgnummers. `wachtrijErbij` zet niets meer om en weigert een eigen wachtende sleutel: een sleutel van een
  wachtende tekst verandert bij een latere tik, een volgnummer niet.
- B1, mijn fout. In stap 2b haalde ik bij `opnieuw` de vergelijking van het volgnummer per plek weg, omdat ik hem
  overbodig vond. Dat was hij niet: komt er één regel terug en gaat er één op, dan klopt het aantal en kunnen de
  sleutels per plek gelijk zijn, terwijl er andere regels staan. Het scherm toonde dan iets anders dan er
  verstuurd werd. De vergelijking staat terug, met een vaste test voor dat geval. Daarna bleek de telling van het
  aantal zelf overbodig (de nieuwe regel staat altijd achteraan, dus op een oude plek); die is weg.
- B2: de voort van een samengenomen tekst is nu bevroren. Een test probeert alles wat de wachtrij teruggeeft te
  wijzigen, tot op de bodem.
- B4, snelheid, gemeten (node, de bouwmachine; niet de telefoon). Een tik op iets anders terwijl er veel wacht dat
  samen te persen is: 100 keer slepen in een lijst van 300 en 500 vinkjes 0,3 ms (was 46 ms); 100 keer slepen in
  een lijst van 1.000 acties 0,03 ms (was 101 ms). Hoe: of een volgorde in een latere opgaat wordt per paar regels
  onthouden, en de vakjes en ids worden als verzameling vergeleken. Nieuwe prestatienorm 13. Niet opgelost in deze
  ronde: een tik die opgaat in de vorige bouwt de wachtlaag opnieuw op (4 ms bij 2.000 wachtende regels, rond
  40 ms bij 10.000); dat hoort bij stap 2c.
- B5, de tests. De eigenschap "de uitkomst is gelijk" sloot precies het geval van E1 uit. Nu krijgt elke sessie
  twaalf handelingen van een ander toestel erbij, gemikt vlak na een eigen regel op hetzelfde vakje, veld of
  dezelfde ouder; de helft van de sessies heeft een klok die gewoon loopt. Met de oude vinkregel teruggezet valt
  de test om. Waar samenpersen een sleutel verschuift (de klok liep terug of stond stil), kan de uitkomst anders
  zijn dan regel voor regel; dat stond al in AJ7 en de nabouwer vond hetzelfde: in zijn proef geen enkel verschil
  dat niet door een verschoven sleutel komt. Verder vaste tests voor de voorbeelden van de review (paklijst, twee
  vensters op één notitie, een verwijzing vanuit een blok).
- K1 tot K3: de actie en de soort van een aanroep worden één keer gelezen; meer dan een miljoen regels is `vorm`;
  een klok of gezien op of boven de noodrem zet de regel apart, en bij een nieuwe tik is het een noodrem. K5: de
  kop van het blok en opslag-deel2.md bijgewerkt. K6: bij de samengeperste wachtrij komt geen regel (`gebruik`).
- De nabouwer bouwde AJ na (referentie-aj, 14 opmerkingen). Kern en nabouwer geven op 120 sessies dezelfde
  wachtrij, dezelfde samengeperste wachtrij en dezelfde voort (3.666 keer `wachtrijVoort` vergeleken). Eén
  opmerking is niet opgelost en staat in AJ8: een regel met een gezien één onder de noodrem mag nog en legt de
  wachtrij dan stil met een noodrem.
- 337 controles (was 330): zeven nieuw, negen aangepast aan de nieuwe regels.
- Mutaties van de kern: 1.184 (was 1.164): 154 voor de wachtrij, 66 voor het samenpersen. Alle 220 zijn gedraaid:
  de eerste ronde liet er drie over (twee wezen op de overbodige telling, één op een overbodige vergelijking; de
  code is weg), daarna alle gevangen. De andere 964 zijn niet opnieuw gedraaid (afspraak: één keer aan het eind
  van de opslagstap).

## 18ji — 1352967-004: synckern, stap 2c-1: de volgende keer in de kern (23 dec)
- Besluit 4 van besluiten-opslag2.md (advies H1 van review 27, keuze C): de kern rekent de volgende keer van een
  herhalende actie zelf uit, in plaats van hem van de app te krijgen. Opnieuw uitrekenen na het ophalen (stap 2c)
  wordt daarmee één zuivere functie van de kern. Regeltabel 6.18, hoofdstuk AK.
- Nieuw in de kern: `herhaalVolgende(datum, herhaal, vandaag, maanddag, na)`. Rekent met kale kalenderdagen (een
  dag is een geheel getal), zonder de datumfunctie van de browser, zonder klok en zonder tijdzone. Rekent direct
  uit hoeveel stappen er nodig zijn, niet stap voor stap.
- Afronden vraagt geen volgende datum meer: de invoer is de datum die je zag, het tijdstip en volgen. "Vandaag" is
  de dag van dat tijdstip, zodat dezelfde aanroep later en op een ander toestel dezelfde uitkomst geeft.
- Een keer die al gedaan is, wordt overgeslagen. De regels vroegen dat al van de app (Z12); de nabouwer wees erop
  dat het nu nergens meer gebeurde en de actie dan vast kwam te staan op een keer waar afronden niets doet.
- Twee bewuste verschillen met de schermen van nu (die rekenen tot stap D zelf): bij herhalen na afronden, te
  vroeg gedaan, gaf de app dezelfde of een eerdere periode; de kern gaat dan naar de volgende keer van het vaste
  schema. En een actie die meer dan duizend stappen achterloopt krijgt in de app een datum in het verleden, in de
  kern de eerste keer die niet voorbij is.
- Bewijs dat de som klopt, drie keer onafhankelijk: tegen de rekensom van de app op 20.000 gevallen (16.291
  gelijk, 3.348 keer het eerste verschil, 330 keer het tweede, geen ander verschil); tegen een eenvoudige
  uitwerking in de test die stap voor stap zoekt (20.000 gevallen); en tegen de nabouwer, die alleen de regels
  las en zonder datumfunctie bouwde (30.000 gevallen, jaren 1 tot 9999, ook ongeldige invoer en fouten). De
  nabouwer vergeleek zijn uitwerking zelf nog met een tweede. Afronden: kern en nabouwer gelijk op 7.155
  afrondingen.
- De nabouwer gaf 21 opmerkingen (referentie-ak/verslag.md). Verwerkt: het overslaan, en vijf verduidelijkingen
  in AK2. Niet veranderd, wel genoteerd: gedrag dat de app nu ook heeft (bij herhalen na afronden schuift de dag
  van de maand mee met de dag waarop je afrondt; een dag van vandaag is voorbij, een week die loopt niet).
- 345 controles (was 337): acht nieuw; negen aangepast, omdat een test de volgende datum niet meer kan opgeven.
  Een test die een bepaalde volgende keer wil, kiest nu de dag van afronden die daarbij hoort.
- Mutaties van de kern: 1.269 (was 1.184): 88 nieuw voor de rekensom en het overslaan; drie over de oude controle op de volgende
  datum vervielen. De nieuwe en de 20 geraakte zijn gedraaid en gevangen (één nieuwe bleek geen verschil te maken
  en is weggehaald); de rest is niet opnieuw gedraaid (afspraak).

## 18jj — 1352967-005: synckern, stap 2c: opnieuw uitrekenen (23 dec)
- Gebouwd in de kern (regeltabel 6.19, hoofdstuk AL; werkt Z10 uit, met de besluiten 3, 5, 6 en 7 van
  besluiten-opslag2.md): `wachtrijOpnieuw` rekent na het ophalen elke wachtende afronding, terugtik en "herhalen
  uit" opnieuw uit tegen de stand plus wat ervoor wacht. Wat verandert en alles erachter krijgt de klok van het
  moment van synchroniseren (besluit 20-1); wat ervoor staat blijft precies zo.
- Wat de gebruiker ervan merkt. Is de datum elders verzet, dan geldt de afronding voor de keer waar de actie nu
  op staat. Is dezelfde keer elders al afgerond, dan verdwijnt de eigen afronding en komt wat je in het gedane
  item typte op het item van het andere toestel, als andere versie. Wordt het gedane item niet meer gemaakt, dan
  komt wat erin getypt is in `nietGelukt`, met de tekst erbij (besluit 6 en 23-5). Afronden en terugtikken met
  niets ertussen vallen weg (besluit 3).
- De nrs van de wachtrij hoeven niet meer op te lopen (besluit 5): een regel die blijft houdt zijn nr, een extra
  regel krijgt een nieuw nr achteraan. De volgorde van de wachtrij is die van de rij.
- Nieuw: `wachtrijVorm`, de handelingen van afronden, terugtikken en herhalen uit in de vorm voor
  `wachtrijErbij`. De `datum` van een aanroep mag leeg zijn (een actie zonder datum).
- De nabouwer vond in mijn eerste versie van de regels zes echte problemen; alle zes zijn opgelost en staan als
  test vast: nog eens uitrekenen gaf weer iets nieuws (nu wordt de gang herhaald tot er niets verandert); een
  wachtrij die ongeldig werd doordat een regel verwees naar een `nieuw` die een link niet meer zette; tekst die
  op een onzichtbaar, onvolledig record terechtkwam als een volgorde dat record noemde; een terugtik die bleef of
  verdween naar gelang wat er toevallig tussen stond (nu vervalt de terugtik van een afronding die verviel altijd
  mee); een afronding die stil verdween terwijl het item geen actie meer was (nu gemeld); en, buiten deze stap:
  afronden, een link op de actie zetten, terugtikken en weer afronden werd door `wachtrijErbij` geweigerd.
  De eigen eigenschapstest had de eerste al gevonden; de andere vijf niet, omdat de generator geen links en geen
  volgorde met een gedaan item had. Die zitten er nu in.
- Een keuze van de bouwer waar de eigenaar iets van kan vinden: rondde een ander toestel dezelfde keer ook af,
  en tikte je de eigen afronding daarna terug, dan vervallen de eigen afronding en de terugtik allebei en blijft
  de keer gedaan (het afvinken van het andere toestel staat). Zonder melding.
- Bewijs. Op 300 willekeurige sessies (ruim 2.200 keer opnieuw uitrekenen, 232 keer met een verandering): de
  wachtrij blijft geldig, nog eens uitrekenen geeft niets nieuws, alles vóór de eerste verandering staat er
  precies zo, geen gewone regel verdwijnt stil, geen regel komt op een record dat er niet is; en de nabouwer geeft
  elke keer precies dezelfde wachtrij en dezelfde `nietGelukt`. De nabouwer draaide zelf ruim 37.000 toneeltjes
  zonder tegenvoorbeeld.
- Snelheid, gemeten (node, de bouwmachine; niet de telefoon), 2.000 wachtende regels waaronder 40 afrondingen:
  60 tot 90 ms als er niets verandert, rond 145 ms als alles opnieuw moet; zonder afronding in de wachtrij 0,1 ms.
  Dit is bewust de eenvoudige variant: per wachtende afronding wordt de wachtende laag opnieuw opgebouwd. Bij een
  gewone wachtrij (tientallen regels) is dat een paar milliseconden per ronde. Prestatienorm 14 bewaakt 400 ms.
- 360 controles (was 345): vijftien nieuw. Eén tijdnorm viel één keer om op bun terwijl de machine ook mutaties
  draaide; opnieuw gedraaid groen.
- Mutaties van de kern: 1.372 (was 1.269): 101 nieuw voor opnieuw uitrekenen en de vorm; de wachtrij 156 (was
  154). Gedraaid: 133 in de eerste ronde, 30 bleven over. Elf wezen op code die niets deed (een bijgehouden
  verzameling nrs die niemand las, drie controles die altijd waar waren) of op een fout zonder verschil; die code
  en die mutaties zijn weg. Voor de andere negentien zijn tests bijgekomen. Tweede ronde 37: twee over, beide
  zonder verschil in uitkomst (weg, met een vereenvoudiging). Derde ronde: alle gevangen. De rest van de kern is
  niet opnieuw gedraaid (afspraak).

## 18jk — 1352967-006: synckern, wie het laatst tikte wint (23 dec)
- Besluit 10 van besluiten-opslag2.md (keuze van de eigenaar; vervangt de keuze van de bouwer in 18jj). Rondde een
  ander toestel dezelfde keer ook af en tikte je de eigen afronding terug, dan beslist het tijdstip van tikken:
  is de terugtik later getikt dan die afronding, dan staat de keer weer open; anders blijft hij gedaan. Het maakt
  niet uit of er tussen de eigen afronding en terugtik iets stond. Regeltabel AL4, AL5.2 en AL7.
- Vergeleken worden de tijdstippen `weg` (van de terugtik) en `klaar` (van het gedane item), als tekst, op de
  minuut. Bekende grenzen: het zijn de klokken van twee toestellen zonder tijdzone of correctie (loopt een klok
  minuten voor, of staat een toestel in een andere tijdzone, dan kan de verkeerde winnen), en in dezelfde minuut
  blijft de keer gedaan.
- De nabouwer bouwde het na: op ruim 37.000 toneeltjes geen tegenvoorbeeld; kern en nabouwer geven op de eigen
  sessies (ruim 2.200 keer opnieuw uitrekenen) weer precies dezelfde uitkomst. Twee voorwaarden bleken geen
  verschil te maken en zijn uit de code.
- 361 controles (was 360). Mutaties van de kern: 1.379 (was 1.372); de 25 nieuwe en geraakte zijn gedraaid en
  gevangen.
- Open, genoteerd in stapA3-vragen.md: besluit 20-1 geeft bij een opnieuw uitgerekende afronding ook alles wat
  erachter in de wachtrij staat het tijdstip van synchroniseren; daar gaat tiktijd dus niet boven het
  sync-moment.

## 18jl — 1352967-007: synckern, tikken gaat boven synchroniseren (23 dec)
- Besluit 11 (keuze B van de eigenaar): bij opnieuw uitrekenen krijgt alleen een blok dat anders uitpakt, en wat
  daarna op dezelfde records volgt, het tijdstip van synchroniseren. Al het andere houdt het tijdstip van tikken.
  De wachtrij bestaat daardoor uit een deel dat blijft en een staart; nrs zijn uniek maar lopen niet meer op.
- Besluit 12: de toets "wie het laatst tikte" vergelijkt niet meer de tijden van het scherm (`weg` en `klaar`),
  maar de gecorrigeerde wereldtijd. Elke aanroep onthoudt daarvoor zijn `tik`; `wachtrijErbij` zet die zelf.
  Fout van de bouwer in 18jk: daar werden de schermtijden van twee toestellen vergeleken, terwijl het
  klokprobleem al was opgelost met de wereldtijd en de controle tegen OneDrive. De eigenaar wees daarop.
- Een klok die met de correctie erbij op of boven de noodrem komt, geeft in `wachtrijErbij` een noodrem.
- De nabouwer bouwde het in drie rondes na en vond telkens echte fouten in de regels van de bouwer:
  - de toets en de sleutels gebruikten een andere correctie: een terugtik die wint gaat nu naar de staart;
  - een verschoven volgorde sleepte een hele lijst mee, en na de eerste reparatie kon een eerdere sleep winnen
    van een latere: nu onthoudt een verschoven volgorde alleen de items die hij een plek gaf, en gaat alleen mee
    wat daarna hun plek zet;
  - de bouwer had het nieuwe blok uit de meeschuivers gehaald ("maakt geen verschil"); daardoor kon getypte tekst
    vóór de `nieuw` van zijn eigen item komen en in één geval stil op een record blijven dat niemand meer maakt.
    Het nieuwe blok telt weer mee; de drie gevallen staan als vaste test in de reeks.
- De willekeurige sessies toetsen nu ook: geen regel vóór de `nieuw` van zijn eigen record, en twee regels die
  hetzelfde veld zetten wisselen niet van volgorde. Kern en nabouwer geven op vijf zaden precies hetzelfde.
- Open, voorgelegd aan de eigenaar: rond je een actie twee keer af, typ je in het tweede gedane item, tik je het
  eerste terug en verzette een ander toestel intussen de datum, dan komt de terugtik op het item met de tekst
  terecht. De tekst staat dan in een weggetikt item, zonder melding.
- Gemeten op de bouwmachine: opnieuw uitrekenen bij 2.000 wachtende regels met 40 afrondingen 60 tot 90 ms als er
  niets verandert en 145 tot 190 ms als alles verandert (de eenvoudige variant: de wachtlaag wordt per aanroep
  opnieuw gemaakt).
- 365 controles (was 361). Mutaties van de kern: 1416; de 151 nieuwe en geraakte zijn gedraaid. Zes bleven
  eerst overeind (de noodrem met correctie, drie rond de plek in een lijst, twee rond een blok dat meeschuift en
  een regel verliest); daar zijn tests voor bijgekomen en ze worden nu gevangen.

## 18jm — 1352967-008: synckern, terugtikken eenvoudig, stap 1 (23 dec)
- Besluit 13 (keuze van de eigenaar): herhalende acties werden te ingewikkeld en daardoor risicovol. Een
  afgevinkte keer terugtikken maakt er voortaan een losse open actie van; de herhalende actie loopt door. Eén
  uitzondering, het vangnet voor per ongeluk afvinken: de laatst afgevinkte keer, waarbij de actie nog staat
  waar het afvinken hem neerzette en op het afgevinkte item niets gezet is, gaat terug met behoud van de
  herhaling. Ontwerp in terugtik-eenvoudig.md, regels in regeltabel AM.
- Het ontwerp "weggetikt" (een melding voor tekst in een item dat door een verschoven terugtik werd weggetikt) is
  gebouwd en dezelfde avond weggegooid, niet vastgelegd: met de nieuwe regel bestaat dat geval niet meer.
- Nieuw in de kern: `wachtrijTerugtik`. Het toestel beslist op het moment van tikken. Wacht het afvinken nog,
  dan gaat het uit de wachtrij en is er niets gebeurd; anders komen er gewone handelingen, zonder aanroep.
  De volgende keer wordt nagerekend met dezelfde functie als bij afvinken (`keerNa`, uit `herhaalAfronden`
  gehaald).
- Bewust de eenvoudige weg: bij elke terugtik wordt de wachtlaag van de hele wachtrij gemaakt. Terugtikken doet
  de gebruiker zelf en zelden.
- De oude weg (`herhaalTerug`, de aanroep `terug`, wegvallen tegen elkaar, wie het laatst tikte, de tiktijd in
  de aanroep) staat er nog en gaat er in stap 2 uit.
- De nabouwer bouwde AM na en vond: het vangnet werkte de tweede keer niet bij een notitie met vakjes (afvinken
  zet die zelf op een gedaan item dat er al was). Vakjes tellen daarom niet als "iets gezet". Zijn andere
  vondsten staan in AM9 als bekend.
- Kern en nabouwer geven op alle voorbeelden en op 690 gevallen (elke herhaling, soort datum, maanddag, vast of
  na afronden, op tijd of te laat) precies hetzelfde: afvinken en meteen terugtikken geeft de regels van ervoor.
- 368 controles (was 365). Mutaties van de kern: 1465; de 56 nieuwe en geraakte zijn gedraaid. Tien bleven eerst
  overeind: drie wezen op overbodige code (weg), voor zeven zijn tests bijgekomen. Alle 56 worden nu gevangen.

## 18jn — 1352967-009: synckern, stap 2: niets wordt meer opnieuw uitgerekend (23 dec)
- Besluit 14 (keuze A van de eigenaar): ook afvinken wordt bij synchroniseren niet meer opnieuw uitgerekend. Het
  toestel beslist op het moment van tikken; bij een botsing wint per veld de laatste tik. De eigenaar vroeg of er
  meer gezochte constructies in de kern zaten; dit was de grootste. Het opnieuw uitrekenen was bedacht toen het
  tijdstip van synchroniseren nog telde, en diende één zeldzaam geval.
- Uit de kern: `wachtrijOpnieuw` met alles eronder (de staart, wat meeschuift, tegen elkaar wegvallen, wie het
  laatst tikte), de aanroep in de wachtrij met de tiktijd, `nietGelukt`, en het oude `herhaalTerug` (keer voor
  keer terug). Ruim 1.300 regels minder in kern, tests en opzettelijke fouten samen. Het werk van 18jj tot en
  met 18jl (versies 005 tot en met 007) is daarmee grotendeels vervangen; het staat in git.
- Nieuw: staat een herhalende actie op een keer die al gedaan is (twee toestellen vinkten door elkaar af), dan
  schuift afvinken hem alleen door naar de volgende open keer. Zag de gebruiker een keer die al gedaan is terwijl
  de actie ergens anders staat (het scherm liep achter), dan gebeurt er niets.
- Het wachtende afvinken wordt voor het vangnet herkend aan het blok dat begint met de `nieuw` van het gedane
  item. Een regel in de wachtrij met een aanroep is ongeldig (vorm).
- Regeltabel 6.22: hoofdstuk AN, dat vóór alles gaat; de leeswijzer zegt dat bovenaan.
- De nabouwer haalde hetzelfde uit zijn versie en vond: een actie die niet meer herhaalt en op een gedane keer
  stond, was niet af te vinken. Hersteld. Twee uitkomsten met twee toestellen die uit "de laatste tik wint"
  volgen, staan nu in AN10 als bekend.
- Review 28 (onafhankelijk, rapport in review-28.md): niets blokkerends, vijf belangrijke en negen kleine punten.
  Verwerkt: (I1) vinkten twee toestellen dezelfde keer af en tikte je terug terwijl het eigen afvinken nog
  wachtte, dan deed de eerste tik niets; er wordt nu alleen geschrapt als het gedane item er uitsluitend door
  dat wachtende afvinken is. (K1) er wordt alleen geschrapt als het blok niets voor een ander record bevat.
  (I3) de test van het vangnet sloeg door een tikfout alle kwartalen over. (I4) de willekeurige vergelijking
  met de nabouwer bereikte het vangnet nooit. Verouderd commentaar en testtitels bijgewerkt. Voor de eigenaar
  blijven liggen: I2 (twee stille uitkomsten, nu in AN10), K2, K3 en de twee kandidaten voor verdere
  vereenvoudiging.
- Controle: 336 controles (was 368; 35 van het opnieuw uitrekenen en het oude terugtikken eruit, nieuwe erbij),
  goed op zes proefreeksen en in een andere tijdzone. Opzettelijke fouten van de kern: 1283 (was 1.447). Omdat er
  veel tests zijn weggehaald, zijn alle 533 fouten van herhalen, de wachtrij, samenpersen, de volgende keer en
  terugtikken opnieuw gedraaid. Vijf bleven eerst overeind (hun test was mee weggehaald, of het geval door de
  wachtlaag ontbrak); daar zijn tests voor bijgekomen en ze worden nu gevangen. De volledige ronde over de hele
  kern blijft staan voor vóór de overstap, zoals afgesproken.

## 18jo — 1352968-001: synckern, terugtikken zonder uitzondering (24 dec)
- Besluit 15 (keuze van de eigenaar): ook het vangnet gaat eruit. De eigenaar begreep de twee stille uitkomsten
  met twee toestellen die bij het vangnet hoorden pas na een tweede uitleg, en vond de hele uitzondering daarna te
  ingewikkeld. Terugtikken van een afgevinkt item maakt er altijd een losse open actie van; de herhalende actie
  loopt door. Er wordt nooit iets weggegooid. Ook de kleine uitzondering "de actie staat al open op die keer" is
  weg: de keer staat dan twee keer open en de gebruiker gooit er zelf één weg.
- Uit de kern: `wachtrijTerugtik`, het vangnet (narekenen waar de actie hoort te staan), het schrappen van een
  wachtend afvinken en het tijdstip bij terugtikken. In de plaats: `herhaalTerug(stand, laag, id)`, vier regels.
  Het werk van 18jm (stap 1) en de herstellingen I1 en K1 van review 28 zijn daarmee vervangen.
- Regeltabel 6.23, hoofdstuk AO; AM vervalt helemaal.
- De nabouwer bouwde het na: kern en nabouwer geven hetzelfde. Hij vond één gevolg dat nog aan de eigenaar wordt
  voorgelegd (AO5): het losse item houdt het id van de keer, dus wie die keer later opnieuw afvinkt, vinkt het
  losse item mee af.
- 334 controles (was 336), goed op vier proefreeksen. Opzettelijke fouten van de kern: 1239. De 159 van herhalen,
  afvinken en de nieuwe functie zijn gedraaid: één bleef overeind en wees op een overbodige vraag in de code
  (wat geen item is, is ook niet afgerond); die is eruit. Alles wordt gevangen.

## 18jp — 1352968-002: synckern, de losse actie krijgt een eigen id (24 dec)
- Besluit 16 (keuze B van de eigenaar). De nabouwer vond bij 18jo: de losse actie hield het id van de keer, dus
  wie die keer later opnieuw afvinkte (een toestel dat achterliep, of na het terugzetten van de herhalende actie)
  vinkte de losse actie mee af en overschreef naam en datum.
- `herhaalTerug(stand, laag, id, { nieuwId, weg })`: kwam het afgevinkte item van een herhalende actie, dan komt
  er een nieuwe actie met het nieuwe id en alles wat op het item stond, en gaat het item zelf naar de prullenbak.
  Niet mee: wat bij de afgevinkte keer hoort (klaar, herkomst, herhaling, maanddag, volgen, plek). Een gewoon
  afgevinkt item gaat alleen weer open.
- Aanvaard en in AO4 vastgelegd: het item van de keer staat in de prullenbak; twee toestellen die allebei
  terugtikken geven twee losse acties; wat een ander toestel intussen in het afgevinkte item typte en nog niet
  binnen was, staat alleen in het item in de prullenbak.
- Regeltabel 6.24. Kern en nabouwer geven hetzelfde. 334 controles, goed op vier proefreeksen. Opzettelijke
  fouten van de kern: 1257; de 28 van terugtikken zijn gedraaid. Twee bleven eerst overeind: één wees op een
  overbodig veld in de lijst (weg), voor de ander kwam een test bij. Tussendoor maakte de bouwer een fout bij het
  opschonen (een veld lezen van een item dat er niet is); de bestaande test ving die meteen.

## 18jq — 1352968-003: synckern, de nrs van de wachtrij lopen weer op (24 dec)
- Review 28, tweede kandidaat voor eenvoud. "Een nr is van één regel, de nrs hoeven niet op te lopen" was er
  voor het opnieuw uitrekenen en is weg. Een nr moet weer hoger zijn dan dat van de regel ervoor; anders gaat de
  regel met alles erna apart. Een regel op nr zoeken gaat weer met zoeken in de gesorteerde rij in plaats van
  met een bijgehouden tabel. Regeltabel 6.25, hoofdstuk AP.
- De eerste kandidaat (afvinken in één stap) is door de eigenaar naar stap D verwezen; genoteerd in
  stapA3-vragen.md.
- Kern en nabouwer geven hetzelfde. 335 controles, goed op vier proefreeksen. Opzettelijke fouten van de kern:
  1261; de 16 van dit onderdeel zijn gedraaid en gevangen. Bij het opschonen van de lijst gooide de bouwer eerst
  zes fouten weg die alleen een nieuw aangrijpingspunt nodig hadden; die zijn teruggezet.

## 18jr — 1352968-004: synckern, na review 29 (24 dec)
- De eigenaar vroeg of de vereenvoudiging van herhalende acties de kern instabiel had gemaakt. Eerlijk antwoord
  van de bouwer: het risico is klein, maar review 28 was van vóór de laatste drie wijzigingen, en de onderdelen
  die niet zijn aangeraakt zijn niet opnieuw doorgemeten. Daarom review 29 (onafhankelijk, rapport in
  review-29.md) op het schrappen van het vangnet, de losse actie met eigen id en de oplopende nrs: niets
  blokkerends, twee belangrijke en zes kleine punten. Bij de nrs geen bevinding.
- Besluit 17 (keuze B van de eigenaar, I1): afvinken geeft belangrijk en vastgezet mee aan het gedane item, zodat
  de losse actie ze na terugtikken nog heeft. Zonder vangnet miste de losse actie die twee.
- I2: drie zinnen uit AO hadden geen test (een onvolledig record op het nieuwe id, een veld dat de kern niet
  kent, de invoer bij een gewoon afgevinkt item). Tests en opzettelijke fouten erbij.
- K4: een nieuw id met een punt wordt geweigerd; zo'n id is dat van een keer.
- Verouderde zinnen bijgewerkt in de regeltabel (leeswijzer, AN1, AN9), besluit 15, het commentaar bij syncItem
  en twee plekken in de tests. Als bekend vastgelegd in AO7: K1, K5 en K6.
- Regeltabel 6.26. Kern en nabouwer geven hetzelfde. 335 controles, goed op vier proefreeksen. Opzettelijke
  fouten van de kern: 1269; de 42 van afvinken en terugtikken zijn gedraaid. Twee bleven eerst overeind (de
  volgorde van belangrijk en vastgezet, en een nieuw id dat alleen in de wachtrij bestaat); daar zijn tests voor
  bijgekomen.
- Nog open: de volledige ronde met alle opzettelijke fouten over de hele kern.

## 18js — 1352968-005: synckern, belangrijk en vastgezet toch niet mee; volgen wel (24 dec)
- Besluit 18 (keuze van de eigenaar; vervangt besluit 17 van een uur eerder): belangrijk en vastgezet gaan bij
  afvinken niet mee naar het gedane item. Die bekijk je bij het maken van een actie, dus ook bij de losse actie
  na terugtikken. Volgen gaat bij terugtikken wel mee naar de losse actie. Permanent wordt later ontworpen.
- De eis "een nieuw id zonder punt", de drie tests van I2 en het bijgewerkte commentaar uit 18jr blijven.
- Regeltabel 6.27. Kern en nabouwer geven hetzelfde. 335 controles, goed op vier proefreeksen. Opzettelijke
  fouten van de kern: 1267; de 44 van afvinken en terugtikken zijn gedraaid en gevangen.

## 18jt — 1352968-006: synckern, samenstellen (opslag deel 2d) (24 dec)
- Nieuw in de kern: wachtrijSamenstel(wachtrij, klokstand). Maakt van wat er wacht één logbestand en zegt wat er
  daarna nog wacht (rest), met de nieuwe laatsteEigen en per verstuurde regel zijn sleutel. Rekent alleen.
- Hooguit 2.000 regels en 1.000.000 tekens per bestand, altijd hele blokken; te veel tekst halveert het aantal
  regels tot het past. Wat niet meegaat blijft wachten; verwijzingen naar verstuurde tekst worden sleutels.
- Een lege voort gaat niet mee in het bestand (bij lezen is weg hetzelfde als leeg): één vorm, minder tekens.
- Het samenpersen is één functie geworden (persVan) die ook een deel kan persen en dan de rest meetelt.
- Regeltabel 6.29, hoofdstuk AQ. De nabouwer bouwde het na uit AQ; kern en nabouwer maken letter voor letter
  hetzelfde bestand. Zijn vragen zijn in AQ verwerkt (lege voort, volgorde binnen vt, tekens geen bytes,
  verwijzingen naar AH).
- Bekend en vastgelegd in AQ11 (gevonden door de nabouwer, oorzaak in begrens en niet in het samenstellen): is de
  klok van het toestel tussen twee tikken teruggezet en zette een ander toestel intussen hetzelfde veld, dan kan
  het andere toestel winnen terwijl het scherm de eigen waarde toonde. Meenemen in de uitgebreide review.
- Gemeten: samenstellen van 2.005 wachtende regels 15 ms, een bestand van 226.000 tekens. Eén regel erbij zetten
  bij 2.000 wachtende regels: 1,3 ms.
- 339 controles (vier nieuw). Opzettelijke fouten van de kern: 49 nieuw voor samenstellen; die en de 64 van
  samenpersen zijn gedraaid.

## 18ju — 1352968-007: synckern, samenstellen eenvoudiger na review 30 (24 dec)
- Review 30 (onafhankelijk, uitgebreid; verslag in het ontwerp, review-30.md): niets blokkerends, vier belangrijke
  en negen kleine punten. Oordeel: stabiel genoeg om op door te bouwen.
- Besluit 19 (keuze A van de eigenaar, I4): eerst de hele wachtrij samenpersen, dan één keer knippen. De lus met
  halveren, de blokgrens en het samenpersen van een deel zijn weg; het samenpersen is weer één functie. De grens
  is 2.000 handelingen en 1.000.000 tekens; het eerste blok gaat altijd mee; de rest staat samengeperst.
- Bijvangst: het bestand krijgt de sleutels die de wachtlaag met de tijd van OneDrive toont. Bij een teruggezette
  klok maakt de plek van de knip niet meer uit (AQ11 bijgewerkt; het blijft bekend dat het andere toestel dan kan
  winnen, zonder verlies).
- I1: de wilde proef draait ook met kleine grenzen (de kern een tweede keer geladen met andere getallen), zodat
  de knip ruim duizend keer per reeks valt, herhaald tot de wachtrij leeg is, en met een klok die terugspringt of
  voorloopt. Kern en nabouwer geven ook dan letter voor letter hetzelfde.
- I2: tests erbij voor tekens tegenover bytes, de grens precies op het teken, de weigering bij een oude
  laatsteEigen via samenstellen, bevroren in het lege geval en een noem in de rest.
- I3 (voor de opslaglaag): met automatisch bewaren mag de wachtrij op het toestel niet met een hele notitie per
  bewaring groeien; meenemen in het ontwerp van die stap.
- Regeltabel 6.31. 339 controles. Opzettelijke fouten voor samenstellen: 56 (was 49).

## 18jv — 1352968-008: de toestelopslag als rekenlaag (opslag deel 3 en 4a) (24 dec)
- Besloten door de eigenaar: het venster waarin je niet werkt ververst mee zonder te schrijven; een venster neemt
  over zodra het naar voren komt; mislukt bewaren, dan direct laten zien en opnieuw proberen; de stip gaat aan
  vanaf 2.000 wachtende wijzigingen en (OneDrive-stap) als er langer dan een dag iets wacht terwijl er internet is.
- Nieuw blok Synctoestel (regeltabel AR, 6.33), nog niet aangesloten: laden, tik, samenstellen, bevestigd,
  opgehaald. Elke functie werkt het toestel in het geheugen bij en geeft een schrijfopdracht die de opslag in één
  keer uitvoert of niet. De bewaking van de vensters zit in de opdracht: de beurt en het kenmerk van het venster.
- Tests in een eigen bestand (opslag-tests.cjs, 17 controles) met een nagebootste opslag: uitval na elke opdracht,
  twee vensters door elkaar, meeverversen, kapotte inhoud van elke soort. Ook in de testreeks op GitHub.
- De nabouwer bouwde het na uit AR. Hij vond een echt gat (twee vensters die tegelijk laden werden allebei de
  baas; opgelost met het kenmerk van het venster) en een stil verlies (de sleutel van wat uit de wachtrij apart
  gaat was niet uniek; opgelost). Kern en nabouwer geven nu bij elke aanroep letter voor letter dezelfde opdracht
  en tonen hetzelfde (ruim 5.000 vergeleken aanroepen per reeks).
- Zelf gevonden bij het bouwen: na het apart zetten van een kapot record kwam bij opnieuw laden de oude versie uit
  de basis terug; het kapotte record blijft nu in de laag staan.
- Bewust eenvoudig, gemeld: een tik vraagt de hele wachtrij in schrijfvorm op (1,7 ms bij 2.000 wachtende regels).
- Gemeten (bouwmachine): wissel van venster met 20.000 records 77 ms.
- Opzettelijke fouten voor dit blok: 105, alle gevangen. mutaties.py kiest opslag-tests.cjs voor deze groep.
- Niet afgemaakt: de controle van de opzettelijke fouten in de niet-aangeraakte delen van de kern (120 van 751
  gedaan, alle gevangen; de loop valt stil als de sessie pauzeert). Blijft staan voor de volledige ronde vóór live.

## 18jw — 1352968-009: de schil om de toestelopslag (opslag deel 4b) (24 dec)
- Nieuwe module "Toestelopslag van de nieuwe sync" (nog niet aangesloten): een eigen IndexedDB met zes vakken,
  lezen in één transactie, een schrijfopdracht in één transactie (strikt), en per venster een rij opdrachten die
  in volgorde geschreven wordt. De bestaande opslag van de app blijft zoals hij is.
- Mislukt het schrijven, dan meldt het venster dat, blijft het werk in het geheugen en probeert het opnieuw (bij
  elke handeling en om de drie tellen), altijd in volgorde.
- Een venster dat naar voren komt neemt over. De oude baas hoort dat via een seintje met de beurt en stopt meteen;
  hoort hij het niet, dan wordt zijn volgende opdracht geweigerd. Een seintje van een eerdere baas doet niets.
- Meeverversen: een kwart tel na een seintje één keer lezen, zonder te schrijven.
- Tests in schil-tests.cjs (9 controles, met fake-indexeddb; ook in de DOM-taak op GitHub). Opzettelijke fouten: 55,
  alle gevangen. De testreeks meldt het nu ook als een belofte nooit terugkomt.
- Niet gemeten: echte tijden van IndexedDB (kan alleen in een browser). Niet nagebouwd door de nabouwer.

## 18jx — 1352968-00A: herstelronde op de schil na review 31 (24 dec)
- Review 31 (onafhankelijk; review-31.md in het ontwerp): de rekenlaag in orde, twee blokkerende punten in de
  schil, elf belangrijke, negen kleine. De schil was nergens op aangesloten.
- B1: overnemen las en schreef in twee transacties; wat de oude baas daartussen bewaarde, raakte de nieuwe kwijt
  en werd overschreven. Nu één transactie (schilNeemOver); de lus van vijf pogingen is weg.
- B2: twee keer naar voren komen tegelijk in één venster verving het geheugen. Nu krijgt de tweede aanroep de
  lopende belofte.
- I1: een baas kijkt bij het naar voren komen op het toestel of hij het nog is. I2: meldingen en seintjes kunnen
  het bewaren niet meer raken. I3: een dode verbinding wordt losgelaten. I4: overgenomen noemt het aantal niet
  bewaarde opdrachten. I5: naar voren komen meldt een storing en probeert opnieuw. I6: stelSamen geeft het bestand
  pas als het geschreven is. I8: het vak klad, herhaalbaar aanmaken, de melding versie. I9: in AR11.
  I11: meeverversen een tel na het laatste seintje en alleen als het venster te zien is.
- Vereenvoudigd waar een opzettelijke fout liet zien dat iets dubbel was: één toets op het kenmerk in plaats van
  beurt en kenmerk bij "ben ik nog de baas", geen vlaggen meer bij het meeverversen, twee overbodige toetsen bij
  het verzegelde bestand weg. Erbij: de sleutels van het verzegelde bestand worden nagekeken (K8).
- I10: de schiltests van 9 naar 18 controles, opslag-tests van 17 naar 20. Opzettelijke fouten: schil 85 (was
  55), toestelopslag 120 (was 105), alle gevangen. De eigen fouten van de reviewer voor de toestelopslag worden nu
  gevangen, op twee na die alleen trager of gelijkwaardig zijn. Een testreeks die geen enkele controle draait,
  is nu een fout (K6).
- Nog open voor de eigenaar: I7 (een verzegeld bestand versturen terwijl er iets apart staat).

## 18jy — 1352968-00B: de schil na de nacontrole van review 31 (24 dec)
- De reviewer keek de herstelronde na (review-31b.md): alles van review 31 is dicht, niets nieuws blokkerends, één
  nieuw belangrijk punt en acht kleine.
- Nieuw I1: de wekker van een mislukte overname nam drie tellen later over van het venster waarin de gebruiker
  intussen werkte. Nu probeert een mislukte overname het alleen vanzelf opnieuw als het venster vooraan staat.
- Kleine punten: de stip gaat weer uit zodra een nacontrole lukt; loslaten sluit de oude verbinding; na de melding
  versie krijgt wie op bewaard() wacht antwoord; één wekker probeert pomp en overname allebei; van twee lezingen
  door elkaar telt de laatste; de gebeurtenis "verbinding gesloten door de browser" heeft een test.
- Besloten door de eigenaar (I7, keuze A): een bestand dat al klaarstond mag nog naar OneDrive als er daarna iets
  apart ging; nieuwe bestanden niet. Vastgelegd in AR6, met een test.
- Schiltests 19 controles; opzettelijke fouten voor de schil 92, voor de toestelopslag 121, alle gevangen.

## 18jz — 1352968-00C: ophalen als rekenlaag (OneDrive stap 5a, deel 1) (24 dec)
- De eigenaar koos de volgorde (keuze A): OneDrive in vier stappen, elk met een eigen review. Stap 5a (het verkeer
  als rekenlaag) gaat in vier delen; dit is deel 1, het ophalen. Er is nog geen verkeer met OneDrive.
- Nieuw in het blok Synctoestel: toestelOphaalPlan (welke wijzers en bestanden zijn nodig) en een nieuwe vorm van
  toestelOpgehaald (wijzers en bestanden erin, een opdracht en wat gemeld wordt eruit). Nieuw vak gelezen: per
  ander profiel tot welk bestand gelezen is, tot welk nr er bestanden zijn en de eTag van de wijzer.
- Regels (AR8 herschreven, AR12 nieuw): per profiel aaneengesloten; een bestand dat niet kan wordt gemeld met een
  reden en houdt alleen dat profiel tegen; hoogstens 200 bestanden per ronde; een wijzer met dezelfde eTag wordt
  niet opnieuw gelezen; tot zakt nooit; van twee wijzers van een profiel telt de laatste.
- Gevonden door de onafhankelijke referentie: één onleesbaar bestand vooraan liet een profiel elke ronde alle 200
  plekken innemen, zodat een ander profiel nooit aan de beurt kwam. Nu vraagt een profiel dat vastzit alleen dat
  ene bestand. Dat staat alleen in het geheugen; na opnieuw laden is het vergeten.
- Tests: opslag-tests 27 controles, met een nagebootste OneDrive; kern en referentie (referentie-at) geven letter
  voor letter hetzelfde. Opzettelijke fouten voor de toestelopslag 185, alle gevangen.
- Gemeten (node, 1.500 items): plan onder 1 ms; 200 bestanden van elk 50 handelingen toepassen 28 ms.
- Open voor de volgende delen: de eigen wijzer en wat daarin gemeld wordt, de klokcorrectie, de waarschuwing na
  een dag (deel 2); een nieuw profiel na een kloon (deel 3); de weg terug uit apart (deel 4). De schil levert
  straks de hash-controle en het maakmoment van een bestand aan (stap 5b).

## 18ka — 1352968-00D: ophalen na review 32 (24 dec)
- Review 32 (review-32.md): niets blokkerends, vijf belangrijke en zeven kleine punten. Geen geval waarin werk
  van een ander toestel verloren gaat, dubbel telt of in de verkeerde volgorde komt (12.000 rondes).
- Besloten door de eigenaar (besluit 20): een bestand zonder maakmoment wordt niet toegepast (reden klok); en de
  laatste teller telt, zodat een teller die ooit te hoog was niet voorgoed "ontbreekt" geeft.
- Mijn fout (I5): het vak gelezen kwam erbij zonder de versie van de database op te hogen; een opslag die al
  bestond liep daarop vast. Nu versie 2, met een test die een opslag van versie 1 opent.
- Vastzitten: een profiel komt pas los als gelezen vooruitgaat, en vraagt niets boven het doel.
- Tests: tien fouten van de reviewer die bleven staan hebben nu een test, ook de drie die alleen de referentie
  ving; de nagebootste OneDrive geeft een echt maakmoment. Opslag-tests 29 controles; opzettelijke fouten voor
  de toestelopslag 201, voor de schil 94.
- Voor stap 5b vastgelegd in AR12: een ontbrekend bestand meegeven als null, in porties toepassen, de ronde
  afbreken bij een onvolledige lijst. De nabouwer vond daarbij: stopt een profiel in een portie, dan de rest
  van dat profiel uit de latere porties laten.
- Niet gedaan (K4): vastzitten wordt na opnieuw laden vergeten; laten tot het in het echt stoort.

## 18kb — 1352968-00E: versturen als rekenlaag (OneDrive stap 5a, deel 2) (24 dec)
- De nacontrole van review 32 (review-32b.md): alles dicht, niets nieuws in de code. Eén punt voor deel 3: een
  toestel dat teruggezet is, zet eerst de teller van zijn oude id goed.
- Nieuw in het blok Synctoestel: toestelVerstuurPlan ("wat is de volgende stap naar OneDrive?") en
  toestelVerstuurd ("dit was het antwoord"). Het plan leidt alles af uit wat op het toestel staat en verandert
  zelf niets: zo komt elke onderbreking vanzelf goed. Regels in AR13 en AR14.
- De stappen: samenstellen, het bestand (alleen aanmaken), de teller, niets of gestopt. Eerst het bestand, dan de
  teller. Zonder verse meting van de tijd van OneDrive gaat eerst de teller.
- De antwoorden: gemaakt en gelijk bevestigen; anders zet gestopt (de uitweg is deel 3); mislukt verandert
  niets en het plan noemt later dezelfde tekst. Een antwoord op een eigen schrijfactie zet de correctie van de
  klok.
- Het verzegelde bestand draagt nu zijn eigen nr in de tekst. De staat kan groeien: wijzerNr, wijzerEtag en
  gestopt mogen ontbreken, en namen die deze versie niet kent blijven staan.
- toestelStaat geeft gestopt en wachtSinds (voor de waarschuwing na een dag, die de schermen maken).
- De nabouwer vond: een onmogelijke tijd in een antwoord liet de kern vastlopen nadat het bestand al bevestigd
  was in het geheugen. Nu telt zo'n meting niet. Verder kern en nabouw (referentie-av) letter voor letter gelijk.
- Tests: opslag-tests 35 controles, waaronder twee toestellen die naar elkaar versturen met mislukte en
  zoekgeraakte antwoorden en uitval. Opzettelijke fouten voor de toestelopslag 262.
- Niet in dit deel: de teller noemt alleen het nr (regelversie, naam en backupdag later); "kapot" melden en een
  beschadigd bestand opnieuw neerzetten gaat naar deel 4.

## 18kc — 1352968-00F: versturen na review 33 (24 dec)
- Review 33 (review-33.md): niets blokkerends, vier belangrijke en zes kleine punten; in 48.000 stappen geen
  werk verloren, dubbel of blijven hangen.
- Mijn fout (I1): een antwoord verwerken kon vastlopen nadat het geheugen al was bijgewerkt (bij een klok die
  tientallen jaren verkeerd stond); daarna kon een bestand overschreven worden. Nu wordt de nieuwe klokstand
  eerst geprobeerd op wat wacht; kan dat niet, dan telt de meting niet en gaat de rest gewoon door.
- Een verzegeld bestand dat apart ging wordt niet meer door de teller genoemd (anders wachten lezers er
  voorgoed op); de echte uitweg is deel 4.
- Een laat antwoord zet het nr van de teller niet terug. wachtSinds is minstens 1 zolang er iets wacht.
- Voor deel 3, deel 4 en stap 5b vastgelegd in AR1 en AR14 en in onedrive-deel2.md (hoofdstuk 9).
- Tests: opslag-tests 36 controles; opzettelijke fouten voor de toestelopslag 272. Kern en nabouw
  (referentie-aw) letter voor letter gelijk.

## 18kd — 1352968-010: ben ik nog mezelf, het herkennen (OneDrive stap 5a, deel 3a) (24 dec)
- De nacontrole van review 33 (review-33b.md): alles dicht, twee kleine punten (een test, een notitie voor
  deel 4).
- Besloten door de eigenaar: deel 3 in twee stappen. Dit is 3a: herkennen en stoppen; 3b is de nieuwe id.
- Een toestel is niet (meer) de enige schrijver van zijn profiel als OneDrive onder zijn nr al een ander
  bestand heeft, of als zijn eigen teller op OneDrive meer noemt dan het zelf heeft. In beide gevallen: gestopt
  (reden ander of teller). Wie stopt, houdt al zijn werk en kan gewoon doortikken.
- De teller wordt met een voorwaarde geschreven: alleen als hij op OneDrive nog is zoals dit toestel hem het
  laatst zag. Is hij veranderd, dan leest het toestel hem (uitkomst gewijzigd) en neemt hem over, of stopt. Zo
  kan een teruggezet toestel zijn teller niet verlagen (review 32b).
- Bij het ophalen wordt de eigen teller meegelezen als hij anders is dan het toestel hem kent.
- Anders dan het plan: de toets rekent niet op het antwoord van de laatste eigen schrijfactie. Bij het
  dichtklappen komt dat antwoord meestal niet binnen; dat zou bijna dagelijks vals alarm geven.
- Tests: opslag-tests 39 controles, waaronder twee klonen die allebei doorwerken (hooguit één blijft versturen,
  de tekst van een bestand verandert nooit) en een teruggezette opslag. Opzettelijke fouten 295, alle gevangen.

## 18ke — 1352968-011: het herkennen na review 34 (24 dec)
- Review 34 (review-34.md): niets blokkerends, drie belangrijke en vier kleine punten. De afwijking van het
  plan (twee toetsen op nummers) is houdbaar: in 600 reeksen geen vals alarm, bij twee klonen altijd precies
  één gestopt, een teruggezet toestel altijd gestopt.
- Mijn gat (I1): een gestopt toestel kon nog bestanden samenstellen onder zijn verloren id; alleen het plan
  stopte. Nu geeft toestelSamenstel bij gestopt niets, ook niet het bestand dat al klaarstond.
- De stap bestand van het plan geeft de eTag voor de teller mee (voor het versturen bij verbergen).
- De reden van het stoppen staat nu als eigen naam op het toestel (gestoptReden) in plaats van afgeleid uit de
  nrs: dat was te slim en zou bij de nieuwe id niet meer kloppen.
- Voor stap 3b vastgelegd in onedrive-deel3.md: eerst vergelijken met wat er al op OneDrive staat, de oude id
  doorlezen tot het eerste nr dat ontbreekt, en een eenvoudiger weg dan sleutels omzetten in de kern.
- Tests: opslag-tests 40 controles; opzettelijke fouten 304.

## 18kf — 1352968-012: de nieuwe id (OneDrive stap 5a, deel 3b) (24 dec)
- De nacontrole van review 34 (review-34b.md): alles dicht.
- Besloten door de eigenaar (besluit 21): het bestand dat klaarstond wordt hernoemd tot bestand 1 van de nieuwe
  id, met dezelfde inhoud en tijdstempels. De weg "terugzetten naar wachtend" viel af: ook die moet
  verwijzingen omzetten in de kern, en raakt meer.
- Nieuw in de kern (regeltabel AS): voortVerhuis zet in een handeling de verwijzingen naar sleutels van de oude
  id om naar de nieuwe. Verder verandert de kern niet.
- Nieuw in de toestelopslag (AR16): toestelNieuweId. In één opdracht: de nieuwe id, de oude id als ander
  profiel (gelezen tot het bevestigde nr, te lezen tot het hoogste bestand dat er staat), het bestand hernoemd,
  de wachtrij mee, gestopt uit. Alles wordt eerst uitgerekend en nagekeken.
- Het plan: wie gestopt is krijgt de stap nieuweId. Stond er een bestand klaar en was de reden de teller, dan
  gaat dat bestand eerst nog onder de oude id (zonder teller), zodat bekend is of het er al staat.
- Gevonden bij het bouwen: de kern laat een wachtende regel alleen verwijzen naar sleutels van anderen tot en
  met zijn "gezien". Na het wisselen zijn de eigen oude sleutels van een ander; gezien gaat daarom mee tot de
  laatste eigen sleutel.
- De oude id wordt gelezen tot het laatste bestand dat er staat, niet alleen tot de teller (het geval van de
  nabouwer uit 18kd).
- Tests: opslag-tests 43 controles, waaronder twee klonen tot het eind met typen aan dezelfde tekst: beide gaan
  door, beide en een derde toestel tonen hetzelfde, en er ontstaat geen andere versie door het wisselen.
- Gevonden door de nabouwer: (1) geen ander toestel zag het laatste bestand van de oude id als diens teller
  achterliep, want niemand schrijft die teller nog; de schil schrijft hem daarom bij vóór het wisselen (regel in
  AR16); (2) een laat antwoord van vóór de nieuwe id kon het hernoemde bestand raken; elk antwoord draagt nu de
  id waaronder het verzoek ging, en een antwoord van een andere id verandert niets. De nabouwer liep ook op de
  "gezien"-regel vast, onafhankelijk van mij.
- Opzettelijke fouten: toestelopslag 348, kern (de nieuwe functie en de geraakte uitgangen) 19, alle gevangen.
  Kern en nabouw (referentie-az) letter voor letter gelijk; bij de nabouwer halen 400 van 400 klonen en 400 van
  400 teruggezette toestellen het eind, en een lezer toont steeds hetzelfde.

## 18kg — 1352969-001: de nieuwe id na review 35 (25 dec)
- Review 35 (review-35.md): niets blokkerends, twee belangrijke en vijf kleine punten. Hernoemen met dezelfde
  tijdstempels is veilig: in 300 reeksen weigerde het wisselen nooit, toonde elk toestel hetzelfde en ging
  niets verloren.
- Besloten door de eigenaar (besluit 22): na een kloon of een teruggezet toestel kan dezelfde tekst twee keer
  gepubliceerd zijn; de toestellen tonen dan een andere versie met dezelfde inhoud. Dat wordt aanvaard en bij
  de schermen verborgen, op de ene plek in de kern die de getoonde versies bepaalt; bij bewaren worden ook de
  verborgen versies genoemd. Niet bij het wisselen voorkomen. Moet af zijn vóór live.
- toestelNieuweId geeft nu ook terug wat verhuisd is (van, naar, de hlc's), voor een bewerkscherm dat openstond.
- Een antwoord moet de id dragen waaronder het verzoek ging; ontbreekt die, dan is dat een fout (een schil die
  het vergeet valt zo meteen op).
- Wat er apart staat blijft na het wisselen in het geheugen hetzelfde als na opnieuw laden.
- Tests: opslag-tests 44 controles (erbij: noem en een nieuw met voort over het wisselen heen; het bekende
  geval van besluit 22 ligt vast).

## 18kh — 1352969-002: herstel (OneDrive stap 5a, deel 4) (25 dec)
- De nacontrole van review 35 (review-35b.md): alles dicht. De regel van besluit 22 (een gelijke andere versie
  niet tonen, en bij bewaren ook de verborgen versies noemen) blijkt al in de kern te zitten, met tests; stap D
  hoeft hem alleen te gebruiken. Eén geval dekt hij niet (verder getypt vóór de dubbele versie binnen was):
  bekend, één tik voor de gebruiker.
- Besloten door de eigenaar (besluit 23): herstel gaat vanzelf. Een beschadigd bestand van een ander toestel
  wordt niet opnieuw gestuurd; de uitweg is de basis (stap 5c). Het plan vervalt op dat punt.
- Herstel (AR17) is opnieuw beginnen als een nieuw toestel dat zijn onverstuurde werk meeneemt: toestelLaad met
  herstel. Een nieuwe id; de kopie van de items en gelezen leeg; wachtend werk dat leest gaat mee; wat niet
  leest gaat letterlijk opzij (een nieuw vak; het houdt niets tegen). Werkt ook als de staat niet klopt.
- Het plan zegt herstel zodra er iets apart staat en er geen bestand meer klaarstaat. De stap gestopt bestaat
  niet meer.
- De klok die niet kan (AR18): bij een tijdmeting krijgt een wachtende regel met een klok na nu de klok van nu.
  Daarmee telt de meting weer (de toezegging uit 18kc).
- De teller van de oude id gaat bij herstel naar het laatste bestand dat er staat, ook omlaag en ook als er nog
  geen teller was (de andere toezegging). Dat laatste vond ik met de eigen wilde proef: een bestand zonder
  teller werd door niemand gelezen.
- De opslag heeft een vak opzij erbij; de versie van de database is 3.
- De nabouwer vond een gezocht geval: regels die bij de meting dezelfde klok krijgen, krijgen opvolgende
  sleutels en kunnen zo net boven de hoogste hlc uitkomen; het toestel kon dan zijn beeld niet meer maken. Ik
  had de proef die dat ving eerder in deze stap weggehaald als overbodig; dat was fout. Hij staat terug, met een
  test en twee mutanten.
- De referentie (referentie-bb, zelftest 553 goed) en de kern geven overal hetzelfde. Eén verschil in lezing dat
  geen test raakt: de nabouwer neemt bij de proef op de sleutels de laatsteEigen van de staat, de kern die van
  na het bevestigen van het bestand. Het scheelt alleen bij een verzegeld bestand met sleutels vlak onder de
  hoogste hlc, en dan staat het toestel hoe dan ook op de noodrem.
- Review 36 (review-36.md): 0 B, 3 I, 5 K. I1: een correctie waarmee de kern geen sleutels kan maken had geen
  uitweg. Eerst gebouwd als "laden geeft de reden staat, herstel begint bij 0"; de nabouwer vond twee gevallen
  waarin dat niet genoeg was (er wacht niets: elke tik geweigerd; er staat een bestand klaar: klem). Daarna
  eenvoudiger gemaakt (akkoord eigenaar): het toestel zet de correctie zelf op 0, bij laden en bij een tik, en
  gaat verder op de eigen klok tot de volgende meting. Geen herstel nodig, er gaat niets opzij.
- I2: besloten (besluit 24): de schil remt na het tweede herstel binnen een dag; te bouwen in stap 5b. I3 (wat
  de regels voor de schil nog missen): als lijst opgenomen in onedrive-deel4.md voor het ontwerp van 5b. K1: twee
  tests erbij (herstel van een gestopt toestel; wat niet leest verdwijnt uit de wachtrij), elk met een mutant.
  Het derde geval (de regels lezen niet na het terugzetten van de klok) is niet te maken: een blok heeft één
  klok, dus wat eerst las, leest daarna ook; de controle blijft staan als vangnet. K2: de schil leest van apart en opzij
  alleen nog de sleutels; de waarden van apart komen alleen mee als het herstel erom vraagt (een test die telt
  welke vakken volledig gelezen worden, vier mutanten). K3: als bekend opgenomen in AR17 (d).
  K4: als eis voor stap 5c opgenomen in onedrive-deel4.md. Daarmee is review 36 afgehandeld.
- De nacontrole (review-36b.md): alles dicht, 0 B, 1 I, 2 K nieuw. I1: zette het toestel zijn correctie zelf op
  0, dan wist de schil dat niet en telde zijn meting nog als vers. Nu zegt de uitkomst van laden en van een tik
  het erbij (correctieOm); de schil meet dan eerst opnieuw (stap 5b). Vier mutanten erbij (toestel 402).
- K1 van de nacontrole (zeven overlevende fouten in de reparatie): twee tests erbij (laden dat ook met correctie
  0 niet kan gooit niet; overnemen geeft de vraag om de waarden van apart door), elk met een mutant. Twee
  takken vereenvoudigd omdat ze geen verschil konden maken: een tik probeert het bij elke noodrem opnieuw, en
  mislukt de tweede poging, dan komt die fout terug (dezelfde). Drie blijven vangnet zonder voorbeeld: een
  andere fout dan een noodrem bij het beeld of bij een tik, en de laatsteEigen in de proef van het herstel
  (staat die te ver, dan mislukt het herstel met en zonder).
- Tests: opslag 47, schil 19. Mutanten: toestel 400, schil 100, allemaal gevangen.

## 18ki — 1352969-003: de verzoeken en het ophalen (OneDrive stap 5b-1) (25 dec)
- Het ontwerp van stap 5b staat in onedrive-deel5.md. Besloten door de eigenaar: in drie stappen, elk met een
  review (de verzoeken en het ophalen; versturen, meten, wachten en het ritme; nieuwe id, herstel en de rem).
- Een nieuwe module "OneDrive van de nieuwe sync" (Syncverkeer; regeltabel AT). De app gebruikt hem nog niet.
  Hij krijgt aangereikt wat de verzoeken doet, het venster van de toestelopslag en de klok.
- De vorm van een logbestand op OneDrive: de tekst, een regeleinde en de sha256; boven 4096 bytes ingepakt
  (gzip, met wat de browser zelf heeft).
- De ophaalronde: de lijst van wijzers (alle pagina's), de wijzers die veranderd zijn, de bestanden die
  ontbreken (hooguit zes taken tegelijk), toepassen in porties van twintig. Een ronde zonder nieuws is één
  verzoek. Bij 429 of 503 stopt de ronde en begint er geen nieuwe tot het zover is.
- Anders dan de regeltabel eerst zei: bij een wijzer gaat de eTag uit de lijst mee, niet die van het antwoord.
  Het echte OneDrive geeft bij de inhoud van een bestand geen eTag. De lijst is van vóór de lezing, dus de eTag
  is nooit nieuwer dan wat gelezen is; AR12 is aangepast.
- Bewust de eenvoudige, zwaardere variant: per logbestand twee verzoeken (eerst het tijdstip van aanmaken, dan
  de inhoud), omdat het toestel dat tijdstip eist en OneDrive het niet bij de inhoud geeft. In het gewone
  gebruik is dat één verzoek extra per nieuw bestand. Zuiniger kan (de tijdstippen van een portie in één
  verzoek), maar dat is niet gemeten tegen het echte OneDrive; te meten met de proefpagina.
- Tests: verkeer-tests.cjs, 9 controles tegen een nagebootste OneDrive die alles kan laten misgaan, met de
  echte toestelopslag; ook op GitHub. Mutanten: 83, allemaal gevangen.
- Review 37 (review-37.md): 0 B, 3 I, 5 K. I1: ik had gemeld dat met de eTag uit de lijst nooit iets gemist
  wordt; dat klopte niet. Komt er één keer een verouderde inhoud binnen bij een nieuwe eTag, dan las het toestel
  die wijzer niet meer tot dat profiel weer iets verstuurde. Hersteld (keuze A van de eigenaar): elk verzoek
  vraagt om verse inhoud (cache: no-store, zoals de bestaande sync), en de eerste ronde na het openen leest
  alle wijzers. Een test met een verouderde wijzer; vijf mutanten erbij (88).
- I2 en K1 van review 37 (keuze A): een logbestand lezen is nu één verzoek aan Graph om de kenmerken (het
  tijdstip van aanmaken, de grootte en het downloadadres) en dan de inhoud rechtstreeks van dat adres, zoals de
  bestaande sync. Dat is één verzoek aan Graph per bestand in plaats van twee, en een groot bestand krijgt meer
  tijd (de grootte gaat mee). Komt het adres niet mee met $select, dan één keer zonder en voortaan zonder; komt
  het nooit, dan de inhoud via Graph. Daarmee vervalt de "eenvoudige, zwaardere variant" hierboven.
- Een vangnet: een verzoek dat nooit antwoordt telt na vijf minuten als mislukt en houdt de ronde niet vast.
- De nabouwer vond dat het vangnet het lezen van een antwoord niet dekte (een antwoord dat binnen is maar
  waarvan het lijf nooit komt, hield de ronde vast). Het lezen hoort nu bij het verzoek, binnen dezelfde wekker;
  een antwoord dat niet te lezen is telt als mislukt (eenvoudiger: geen aparte leesfout meer).
- I3 van review 37 (keuze A): de uitkomst van een ronde noemt de reden van een mislukt verzoek: toegang (401,
  403), storing (een andere status) of netwerk (geen antwoord of niet te lezen); de zwaarste telt. Zo kan stap
  5b-2 bij "toegang" stoppen met proberen en om opnieuw aanmelden vragen.
- K2 van review 37 (keuze A): kenmerken zonder leesbaar tijdstip van aanmaken tellen als "lezen mislukt"
  (reden storing); het toestel krijgt nooit een bestand zonder tijdstip. K1, K4 en K5 zijn dicht (zuiniger
  ophalen; de nagebootste OneDrive kent nu verouderde inhoud, verzoeken die niet antwoorden en andere
  statussen; de tekst van het ontwerp).
- K3: als eis voor stap D vastgelegd (stapA3-vragen.md): geen rode stip bij de eerste `ontbreekt`. Daarmee is
  review 37 afgehandeld.
- Tests: verkeer 11 controles; mutanten 115, allemaal gevangen.
- De nacontrole (review-37b.md): alles dicht, 0 B, 1 I, 4 K nieuw. I1 was een fout van mij in verkeer-tests.cjs:
  bleef de reeks hangen, dan liep node leeg met exitcode 0 en telde dat als geslaagd (schil-tests.cjs had daar
  een bewaking voor, de nieuwe reeks niet). Mijn eigen hulpscript telde zo'n run wel als gevangen, de controle
  van de repo niet: twee mutanten vielen erdoor. De bewaking staat er nu in, ook in doen-dom.cjs; alle 115
  mutanten zijn opnieuw gedraaid met de maatstaf van mutaties.py (een FOUT-regel) en gevangen.
- K1 van de nacontrole (keuze A): verkeerMaak kijkt bij het maken na of alles er is (haal, download, het
  venster, de functies van het toestel) en gooit anders meteen; een wekker die geen functie teruggeeft laat de
  ronde met een fout eindigen in plaats van te hangen. K4: een variabele in de ronde heette net als de functie
  erboven; hernoemd. Tests: verkeer 12 controles; mutanten 126, allemaal gevangen (maatstaf van mutaties.py).
- K2 en K3 van de nacontrole (keuze A): een downloadadres dat weigert of niets meer heeft (401, 403, 404) is een
  verlopen adres en heet storing, niet toegang; de volgende ronde vraagt een nieuw adres. Mutanten 129, de
  geraakte opnieuw gedraaid en gevangen. Daarmee is de nacontrole van review 37 afgehandeld.

## 18kj — 1352969-004: versturen en meten (OneDrive stap 5b-2, deel 1) (25 dec)
- Het ontwerp staat in onedrive-deel5.md hoofdstuk 11. Besloten door de eigenaar: bij verbergen gaat alleen
  weg wat al klaarstaat (keuze A); in twee delen bouwen (eerst versturen en meten, dan het ritme en verbergen).
- De module Syncverkeer kan nu schrijven (regeltabel AU): een logbestand maken met alleen-aanmaken (201
  gemaakt; 409: lezen wat er staat en de tekst vergelijken, gelijk of anders) en de eigen wijzer met zijn eTag
  als voorwaarde (gezet; 412 of 409: de eigen wijzer lezen, gewijzigd).
- De verstuurronde vraagt het toestel telkens wat de volgende stap is, tot er niets meer te doen is; nieuwe id
  en herstel meldt hij als uitkomst (stap 5b-3). Vóór de eerste ophaalronde van een sessie verstuurt hij niets.
- De meting: de tijd van OneDrive uit het antwoord op een eigen schrijfactie. Vers tot een kwartier, niet meer
  als de klok van het apparaat versprong (vergeleken met een klok die niet verspringt) of als de app zegt dat
  het toestel zijn correctie zelf op 0 zette. Geeft OneDrive geen tijd, dan stopt de ronde in plaats van de
  teller te blijven schrijven.
- Eén ding tegelijk: ophalen en versturen lopen nooit door elkaar.
- Een wijziging versturen met een verse meting is twee verzoeken; is er niets te doen, dan geen verzoek.
- Tests: verkeer 17 controles (versturen, de antwoorden op een bestand en op de teller, de meting, één ding
  tegelijk, en drie toestellen die wild versturen en ophalen met zoekgeraakte antwoorden en ongelijke klokken).
  Mutanten: 208, allemaal gevangen (maatstaf van mutaties.py).
- Review 38 (review-38.md): 0 B, 3 I, 6 K; het versturen zelf is in orde (geen verlies, niets dubbel, niets
  dat blijft hangen). I1 (keuze A van de eigenaar): de klok van de meting werd pas afgelezen bij het verwerken
  van het antwoord; een antwoord dat 8 tellen duurde gaf een tijd 8 tellen te vroeg. Nu onthoudt de module de
  klok vóór het verzoek en neemt het midden; een antwoord dat tien tellen of langer duurde (op de klok of op
  de loopklok), of waarbij de klok terugging, telt wel als antwoord maar niet als meting. De grens is tien
  tellen en niet vijf: de aanmelding breekt een verzoek zelf al na tien tellen af, en met het midden is de fout
  hooguit vijf tellen. I3: een test kijkt nu welke tijd er in een verstuurd bestand staat.
- I2 van review 38 (keuze A): opnieuw meten gebeurde door de teller nog eens te schrijven met dezelfde inhoud;
  of OneDrive daar een nieuw tijdstip bij zet, is nooit gemeten. De teller draagt nu ook de klok van het toestel
  ({"nr":5,"t":...}), zodat de inhoud elke keer anders is. Lezers kijken alleen naar het nr. Een wijziging in
  het toestel (AR13), met een test en vier mutanten (toestel 406).
- K1 van review 38 (keuze A): na twaalf stappen heette een ronde mislukt terwijl er niets mislukte (wie vlot
  doortikt, haalt de grens na vier bestanden). Nu heet dat verder: het ritme gaat er meteen op door. Met een
  test op de grens zelf. Mutanten verkeer 223.
- K2 van review 38 (keuze A): is de eigen wijzer van OneDrive verdwenen, dan mislukte elke ronde zonder reden.
  De module herkent het nu en geeft de reden wijzer (een intern woord; wat de gebruiker ziet is stap D). De
  uitweg zelf hoort bij herstel in stap 5b-3. Wat het echte OneDrive antwoordt op een schrijfactie met
  voorwaarde naar een bestand dat er niet is, staat op de lijst voor de proefpagina. Mutanten verkeer 227.
- K3, K4 en K6 van review 38 (keuze A): de tijdsgrens voor een lijf van bytes en het stilstaan bij een opslag
  die niet schrijft staan als eisen in onedrive-deel5.md (11.8); drie gaten in de tests gedicht (precies twee
  tellen sprong; 409 en 412 bij lezen; een schrijfverzoek vraagt geen verse inhoud). K5 was al rechtgezet.
  Daarmee is review 38 afgehandeld. Mutanten verkeer 230.

## 18kk — 1352969-005: de tijdsgrens voor een ingepakt bestand (25 dec)
- Gevonden bij review 38 (K3) en bevestigd door de eigenaar: de tijdsgrens van een verzoek groeide bij het
  versturen alleen mee met een lijf van tekst (tien tellen plus een tel per 25 kB). Een ingepakt bestand is een
  lijf van bytes en kreeg altijd tien tellen, hoe groot ook; dat zat ook al in de bestaande sync. metGrens telt
  nu ook de lengte van een lijf van bytes. Een verzoek krijgt hierdoor alleen meer tijd, nooit minder.
- Een test die de grens nakijkt voor tekst, bytes, geen lijf en een download (in verkeer-tests.cjs, omdat die
  reeks op antwoorden kan wachten), en vier mutanten (verkeer 234).
- De nacontrole van review 38 (review-38b.md): alles dicht, 0 B, 1 I, 3 K nieuw. I1 was een fout in mijn
  reparatie van K1: na twaalf stappen heette de ronde altijd verder, ook als hij niets opschoot (de teller
  telkens geweigerd); het ritme zou dan zonder pauze blijven vragen. Nu alleen verder als er in de ronde een
  bestand is aangekomen, anders mislukt. Met een test op dat geval. Mutanten verkeer 236.
- K1 tot K3 van de nacontrole (keuze A): voor stap 5b-3 genoteerd dat de reden wijzer ook na één losse 404
  komt (pas herstellen als het bevestigd is); AR18 noemt dat een tik uit de tweede helft van een meetverzoek
  de klok van het midden krijgt; een test op precies tien tellen op de loopklok; de titel van onedrive-deel5.md.
  Daarmee is de nacontrole van review 38 afgehandeld. Mutanten verkeer 237.

## 18kl — 1352969-006: het ritme en wegklikken (OneDrive stap 5b-2, deel 2) (25 dec)

- De module OneDrive van de nieuwe sync voert nu ook verkeerRitme uit: wanneer er een ophaalronde en een
  verstuurronde komt (regeltabel AV, versie 6.64). Bij openen en terugkomen ophalen (niet binnen vijftien
  tellen na de vorige), daarna elke drie minuten (mobiel vijf); versturen twee tellen na een wijziging en
  hooguit één verstuurronde per vijftien tellen. Niet te zien of geen verbinding: niets.
- Na een mislukte ronde opnieuw na 15, 30, 60, 120, 240 tellen en dan elke vijf minuten, apart voor ophalen
  en versturen. Vraagt OneDrive te wachten, dan wacht het ritme. Verlopen aanmelding of een ander venster
  nam het over: gestopt tot aanmelden of terugkomen. Nieuwe id, herstel en een verdwenen wijzer leggen alleen
  het versturen stil (stap 5b-3 pakt dat op).
- Eén wekker en één ronde tegelijk. Een ronde of klaarzetten die gooit of geen uitkomst geeft telt als fout,
  zodat het ritme nooit stilvalt.
- verkeerMaak geeft ook klaarzetten (de vorm van een bestand dat klaarstaat alvast maken) en verstuurNu (bij
  wegklikken): het bestand en de eigen wijzer beginnen in de aanroep zelf, met keepalive als ze samen hooguit
  60000 bytes zijn. De stappen van een verstuurronde zijn daarvoor in eigen functies gezet (verwerk, vormVan).
- Tests: zeven nieuwe controles in verkeer-tests.cjs (27), waaronder een dag met drie toestellen en hun
  ritme. De module en de nagebouwde referentie (referentie-bu) geven op alle controles hetzelfde. Mutanten
  verkeer 352, alle gevangen.
- Twee gelijkwaardige toetsen weggehaald in plaats van een test erbij: een beurt begint alleen via de
  wekker (die er niet staat tijdens een beurt of na sluiten), en alleen een verstuurronde krijgt het aantal
  wijzigingen mee. Eén mutant niet opgenomen: na een overname wordt het antwoord op de wijzer niet meer
  verwerkt; het verschil is van buiten niet te zien.
- De nabouwer vond twee dingen die nog voorgelegd worden: wegklikken vlak na een wijziging verstuurt niets
  (er staat dan nog geen bestand klaar), en een wijzer die er nooit was telt na een geweigerde eerste
  schrijfactie als verdwenen.
- Na de nabouwer, punt 1 (keuze A): stond er bij wegklikken niets klaar terwijl er werk wacht (net gewijzigd),
  dan volgt meteen een gewone verstuurronde, zonder de tussenpozen. Niet als OneDrive vroeg te wachten, de
  vorige verstuurronde net mislukte, er eerst opgehaald moet worden, de verbinding weg is of er al een ronde
  loopt. Die ronde gaat zonder keepalive: sluit het systeem de app echt af voor hij klaar is, dan gaat het
  werk bij terugkomen weg. Regeltabel 6.65 (AV8); referentie-bv geeft op alle controles hetzelfde.
- De nabouwer vond daarbij een fout in mijn eerste versie: was je alweer terug voordat het antwoord kwam, dan
  stond er nog een wekker en konden er twee rondes naast elkaar lopen. Een beurt zegt nu zelf de wekker af,
  en kijkt na het ophalen opnieuw of versturen nog mag. Met tests. Mutanten verkeer 366.
- Review 39 (review-39.md): 1 B, 3 I, 7 K. B1 gebouwd (keuze A en B): het ritme kon zonder pauze blijven
  draaien als het briefje van een ander toestel niet te lezen was terwijl er werk wacht (ophalen zei klaar,
  versturen zei eerst ophalen, en zo door). Nu loopt de wachttijd voor het ophalen op (15, 30, 60 tellen en
  verder) als het versturen keer op keer om ophalen vraagt, en beginnen twee rondes van dezelfde soort nooit
  binnen twee tellen na elkaar (vangnet; de ronde bij wegklikken valt daar niet onder). Regeltabel 6.66;
  referentie-bw geeft op alle controles hetzelfde. Tests: de lus met het nagebootste en met het echte
  verkeer (tien minuten storing: zes ophaalrondes in plaats van honderden). Mutanten verkeer 378.
  De overige punten van review 39 worden nog voorgelegd.
- Review 39 I1 (keuze A): werk van een vorige keer (de app werd gesloten voor het weg was) bleef wachten tot
  er weer iets gewijzigd werd. Bij openen en terugkomen gaat het ritme er nu van uit dat er werk kan wachten;
  de verstuurronde die volgt kost geen verzoek als er niets is. Regeltabel 6.67; referentie-bx. De tests van
  het ritme beginnen nu twintig tellen na het openen, zodat ze nog toetsen wat ze toetsten. Mutanten verkeer 380.
- Review 39 I2 (keuze A): een achterstand van meer dan tweehonderd bestanden kwam met tweehonderd per drie
  minuten binnen. Een ophaalronde zegt nu verder als alles van de ronde is toegepast, er niets gemeld is en
  er nog meer wacht; het ritme haalt dan na twee tellen weer op. Zo loopt ook een profiel dat vastzat sneller
  in. 450 bestanden: drie rondes achter elkaar. Regeltabel 6.68 (AT stap 6, AV7); referentie-by.
  Mutanten verkeer 390.
- I3 van review 39 (versturen bij wegklikken doet weinig): besloten beide wegen te houden zoals ze zijn.
- Review 39, de kleine punten. K2: vroeg OneDrive bij het ophalen te wachten, dan komt het ophalen opnieuw
  zodra dat om is (was: na drie tot vijf minuten). K3: ging de klok van het apparaat meer dan een minuut
  terug, dan beginnen de tijdstippen van het ritme opnieuw (was: een uur niets). K7: tests voor wat de
  reviewer niet gevangen zag (verstuurNu in de rij, verder tegenover de wachttijd van OneDrive, aangemeld
  wist de wachttijden, het begin van de ophaalronde, de bytes van de wijzer bij keepalive, klaarzetten na elke
  ronde), en het commentaar "valt nooit stil" aangescherpt. K6 genoteerd als eis voor het aansluiten. K1 en
  K5 bekend en zo gelaten; K4 verviel door I1. Regeltabel 6.69; referentie-bz. Mutanten verkeer 402.
  Bekend: ging de klok terug terwijl OneDrive vroeg te wachten, dan houdt het verkeer die wachttijd nog aan.
- Na de nabouwer, punt 2 (keuze A): een wijzer die er nog nooit was en bij de eerste keer schrijven één keer
  geweigerd wordt, telde als verdwenen en legde het versturen stil. Dat geldt nu alleen nog voor een wijzer
  die er al was; anders is het een gewone mislukte poging en lukt de volgende ronde. Regeltabel 6.70 (AU);
  referentie-ca. Mutanten verkeer 404.

## 18km — 1352969-007: verder onder een nieuwe id (OneDrive stap 5b-3, deel 1) (25 dec)

- Ontwerp: onedrive-deel5.md hoofdstuk 13, acht keuzes besloten (alle A). Stap 5b-3 gaat in drie delen: de
  dubbelganger (dit deel), de beschadigde opslag, het verdwenen briefje.
- Is het toestel gestopt omdat er een dubbelganger onder zijn id schrijft, dan handelt de verstuurronde dat
  nu zelf af (regeltabel AW, versie 6.72): de wijzer van de oude id lezen, de lijst van zijn logbestanden
  opvragen (nieuw verzoek, met vervolgpagina's), de wijzer goedzetten op het hoogste nr dat er zonder gaten
  staat (hoger of lager, alleen als hij sinds het lezen niet veranderd is), en dan pas het toestel laten
  wisselen naar een nieuwe id. Daarna gaat het werk in dezelfde ronde onder de nieuwe id weg.
- Lukt een stap niet (geen internet, de wijzer veranderde intussen, de gekozen id kan niet), dan verandert er
  niets en probeert een volgende ronde het opnieuw met de gewone oplopende wachttijd.
- De nieuwe id: acht tekens uit a tot z en 1 tot 9 uit de toevalsbron van de browser; een test geeft zijn
  eigen keuze mee. De lijst van wijzers en van een logmap delen nu één functie (lijstVan).
- Tests: twee nieuwe controles in verkeer-tests.cjs (29): elke regel van de wissel met elk einde, en twee
  toestellen onder dezelfde id met een derde dat alles ophaalt. De module en de nagebouwde referentie
  (referentie-cc) geven op alle controles hetzelfde. Mutanten verkeer 444, de nieuwe alle gevangen.
- Weggehaald in plaats van getest: een toets op de status die nooit iets anders dan 200 of 404 kan zijn, en
  de toets of het nr van de wijzer een getal is (alles wat niet gelijk is, wordt toch geschreven).
- Bekend en besloten (keuze 3): bij een gat gaat de wijzer van de oude id omlaag (hij zegt 5, er staan 1, 2,
  3 en 5: hij wordt 3); wat na het gat staat lezen andere toestellen dan niet.

## 18kn — 1352969-008: herstel en de rem (OneDrive stap 5b-3, deel 2) (25 dec)

- De opslag van het toestel is beschadigd: er staat iets apart, of het toestel is niet te lezen. Het toestel
  begint dan opnieuw onder een nieuwe id, neemt zijn onverstuurde werk mee en haalt alles opnieuw op
  (regeltabel AX, versie 6.73; AR17; besluit 24; keuzes 4, 5 en 6 van onedrive-deel5.md 13.3).
- Toestelopslag: herstel in één transactie (schilHerstel; venster.herstel), met de rem: de staat onthoudt onder
  `hersteld` wanneer er hersteld is; na twee keer binnen een dag gebeurt er niets meer vanzelf, tot `toch`.
  Verder venster.lees, staat().onleesbaar en venster.gooiWeg (één ding uit opzij weggooien, daarna opnieuw
  laden). De kern en het toestel (Synctoestel) zijn niet veranderd.
- Verkeer: de herstelstap. Een bestand dat klaarstond wordt eerst onder zijn eigen id en nr aangemaakt (alleen
  aanmaken); staat het er en sluit het aan, dan gaat het niet opzij. De wijzer van de oude id wordt goedgezet
  (gedeeld met de wissel: zetOudeWijzer); is de oude id onbekend, dan niet. De verstuurronde doet dit zelf als
  het plan herstel zegt en vraagt daarna om eerst op te halen; herstelRonde doet het als het toestel niet te
  lezen is.
- Ritme: het seintje herstel (ook met toch). Zolang er herstel gevraagd is komt er geen gewone ronde; de rem
  legt het versturen stil tot herstel met toch. De oplopende wachttijd staat nu op één plek (wachtLanger).
- Tests: schil-tests 20 (één nieuwe controle), verkeer-tests 31 (twee nieuwe). Mutanten: verkeer 516, schil
  141, de nieuwe alle gevangen. Weggehaald in plaats van getest: drie toetsen die niets konden veranderen.
- Bekend: de rem staat in dezelfde opslag die beschadigd kan zijn; is ook dat stuk onleesbaar, dan telt hij
  opnieuw vanaf nul. De knoppen (toch herstellen, weggooien uit opzij) komen in stap D.
- Na de nabouwer (regeltabel 6.74 en 6.75; referentie-cf): (1) een lege lijst van de logmap (kan ook een
  storing zijn) verlaagt de wijzer van de oude id niet meer: in zijn wilde proef ging daardoor een item
  verloren; (2) toch na de rem raakte op als er eerst nog een bestand weg moest: de module onthoudt het nu tot
  het herstel gelukt is; (3) is het bestand dat klaarstond aangemaakt maar noemt de lijst het niet, dan later
  opnieuw in plaats van opzij. De naam onleesbaar van het venster heet nietTeLezen (de oude sync gebruikt
  die naam al). Mutanten verkeer 528.
- Bekend: een lijst die onvolledig maar goed gevormd terugkomt kan de wijzer van de oude id nog verlagen
  (gevolg van keuze 3); voor de review.

## 18ko — 1352969-009: de eigen wijzer is verdwenen (OneDrive stap 5b-3, deel 3) (25 dec)

- Vindt een schrijfactie de eigen wijzer niet, dan gelooft de module dat pas als hij ook in de lijst van de
  volgende ophaalronde ontbreekt (regeltabel AY, versie 6.77; keuzes 7 en 8). Eén losse "bestaat niet" kost
  alleen een extra ophaalronde. Is hij echt weg en staan de eigen logbestanden er nog, dan maakt de volgende
  verstuurronde hem opnieuw aan. Zijn die ook weg (de map is opgeruimd), dan ligt het versturen stil tot
  terugkomen; de uitweg is stap 5d. Er wordt nooit hersteld of van id gewisseld om een verdwenen wijzer.
- Een lege lijst van een logmap waarop iets besloten wordt (een wijzer verlagen, een map als opgeruimd zien)
  wordt één keer opnieuw gevraagd: de nabouwer vond dat één storing bij herstel anders bestanden zonder
  wijzer onleesbaar achterliet (in zijn wilde proef was een item overal weg).
- Tests: één nieuwe controle in verkeer-tests.cjs (32). De module en referentie-ch geven op alle controles
  hetzelfde. Mutanten verkeer 551, de nieuwe alle gevangen.
- Bekend: twee keer achter elkaar een lege lijst telt nog als leeg; een toestel waarvan de wijzer verdween
  merkt dat pas als het iets te versturen heeft.
- Review 40 (review-40.md): 1 B, 2 I, 4 K; met één venster alles in orde. B1 gebouwd (keuze A): het herstel
  gooide het bestand dat klaarstond weg zonder te kijken of het nog hetzelfde was; zette een ander venster
  intussen een nieuw bestand klaar, dan was dat item nergens meer. Het herstel krijgt nu het nr en de tekst
  van het bestand mee; staat er iets anders klaar, dan gebeurt er niets (bezig) en volgt later een nieuwe
  poging. Regeltabel 6.78 (AX1, AX3); referentie-ci. De overige punten worden nog voorgelegd.
- Review 40 I1 (keuze A): twee vensters herstelden allebei (twee nieuwe ids, en de rem stond er daarna
  onterecht op). Een venster dat niet te lezen is laadt nu eerst opnieuw voordat het herstelt, en het herstel
  krijgt mee wat de vrager zag (de beurt en het venster): is dat in de transactie anders, dan gebeurt er
  niets. Regeltabel 6.79 (AX1, AX2, AX3); referentie-cj.
- Review 40 I2 (keuze A): het ontwerp zegt nu eerlijk dat de app op internet wacht als het toestel niet te lezen
  is én er geen verbinding is; geen code. De kleine punten: K1 de rem telt ook herstellen "in de toekomst"
  (de klok ging terug); K3 het commentaar van de wissel en de herstelstap staat weer boven de goede functie,
  en één zin in de regels is rechtgezet; K4 een test voor verstuurNu terwijl de wijzer vermist is (de test
  met twee vensters kwam er bij I1). K2 (drie verzoeken per ophaalronde bij een opgeruimde map) blijft tot
  stap 5d. Regeltabel 6.80.
- Nacontrole 40b (review-40b.md): 0 B, 1 I, 2 K; de punten van review 40 zijn dicht. Het nieuwe punt (keuze
  A): door "eerst opnieuw laden" pakte een tweede venster één keer de beurt af van het venster waarin gewerkt
  wordt, zodat de volgende tik daar niet bewaard werd. De herstelronde kijkt nu met ververs (alleen lezen,
  zonder de beurt te nemen); is het toestel weer te lezen en is dit venster de baas niet, dan niets.
  Regeltabel 6.81 (AX2); referentie-ck. Genoteerd, niet gebouwd: elke herstelpoging die nog niet kan laden
  meldt opnieuw `staat` (de app moet daartegen kunnen; eis voor het aansluiten), en een rem die blijft staan
  als de klok bij twee herstellen ver vooruit stond.

## 18kp — proef.html: de tweede OneDrive-proef, deel A (25 dec; tijdelijk, geen onderdeel van de app)

- Ontwerp: onedrive-proef2.md (drie keuzes besloten: de code van deel B komt straks met een scriptje uit
  doen.html; twee rondes, eerst deel A; laptop, telefoon op wifi en telefoon op mobiel netwerk).
- proef.html is vervangen door deel A: zeven vragen aan OneDrive waar stap 5b op leunt (schrijven met
  voorwaarde naar een bestand dat er niet is; het tijdstip bij overschrijven; de downloadlink; de lijst van
  een map die niet bestaat en van een lege map; hoe snel een nieuw bestand in de lijst staat, ook tussen twee
  toestellen; hoe snel een weggegooid bestand weg is; drie gewone verzoeken na elkaar bij verbergen).
- Zelfde vorm als de eerste proef: leent de aanmelding van de app (alleen-lezen), schrijft alleen in proef2/,
  telt verzoeken, Kopiëren en Opruimen (ruimt ook proef/ van de eerste proef op). Geen code van derden, CSP met
  hash, alleen textContent. De versie van de app verandert niet.
- Getest met een rooktest tegen een nagebootste OneDrive en pagina (proef2-rooktest.cjs in de ontwerpmap): elke
  meting loopt, Kopiëren en Opruimen werken. De knop "A5 · Wachten" (twee minuten kijken) is alleen nagelezen,
  niet gedraaid. Tegen de echte OneDrive is nog niets gedraaid: dat is de proef zelf.

## 18kq — proef.html: twee fouten van de proefpagina zelf, na de eerste uitslag van de laptop (25 dec)

- Eerste uitslag (laptop): A2, A4, A5 en A6 zoals gehoopt. A3: de link ontbreekt bij de vraag die de nieuwe sync
  stelt ($select met tijd, grootte en link) en komt wel zonder $select; dat vraagt een ontwerpkeuze. A1 gaf geen
  uitslag door een fout van de pagina.
- Fout 1: bij A1 las de pagina een gelukt antwoord twee keer en stopte. Dat het antwoord gelukt was (200 bij het
  lezen van een weggegooid bestand na een schrijfactie met voorwaarde) is zelf een aanwijzing; de nieuwe meting
  moet het laten zien. De rooktest gaf nagebootste antwoorden die wel twee keer te lezen waren en ving dit dus
  niet; hij werkt nu met echte antwoorden en kent een OneDrive die het bestand toch aanmaakt (faalt op de oude
  pagina).
- Fout 2: het vooraf maken van de map gaf 400; dat is weggehaald, een bestand schrijven maakt de map zelf aan.
- A3 vraagt elke vorm nu drie keer en kent een vijfde vorm (link vooraan), omdat twee vormen elkaar tegenspraken.

## 18kr — proef.html: de uitslag van deel A en meting A8 erbij (26 dec)

- Deel A is gedraaid op laptop, telefoon op wifi en telefoon op mobiel netwerk; de uitslag staat in
  onedrive-proef2.md, hoofdstuk 5. Twee aannames klopten niet: schrijven met voorwaarde naar een bestand dat weg
  is maakt het opnieuw aan (201) in plaats van te weigeren, en de downloadlink komt niet mee zodra $select ook
  andere velden noemt.
- Voor de eerste: de eigenaar wil geen app die zelf een briefje weggooit en geen briefje dat er even verkeerd
  staat. Daarom eerst meten of schrijven op het vaste nummer (id) van een bestand wel geweigerd wordt als het weg
  is: meting A8, een eigen knop. De rooktest kent nu ook schrijven op nummer, in een weigerende en een
  toch-aanmakende vorm.

## 18ks — de sync volgt de echte OneDrive: de wijzer op nummer, de kenmerken zonder $select (26 dec; regeltabel 6.82, hoofdstuk AZ)

- Aanleiding: deel A van de tweede proef (18kr; onedrive-proef2.md hoofdstuk 5 en 6). Twee besluiten van de eigenaar.
- **De wijzer op nummer.** Een bestaande wijzer (de eigen, en die van een oude id bij wisselen en herstel) wordt
  geschreven op zijn vaste nummer bij OneDrive, niet meer op naam: op naam maakt OneDrive een wijzer die weg is
  gewoon opnieuw aan, op nummer weigert het. Het nummer komt uit de lijst van wijzers die de ophaalronde al
  vraagt, uit het antwoord op het aanmaken, of anders uit één vraag vooraf; het wordt niet bewaard op het toestel.
  Het eerste aanmaken blijft op naam, alleen als hij er nog niet is. Bij wegklikken zonder nummer: niets (de
  gewone ronde volgt). Niet gevonden op het nummer dat OneDrive zelf noemt: mislukt met reden storing, in plaats
  van het tot de grens van de ronde te herhalen (gevonden bij het bouwen).
- **De kenmerken zonder $select.** Altijd één vraag per bestand, zonder beperking; de terugval (eerst met, dan
  zonder, onthouden per zitting) is weg.
- **De les voor de tests:** de nagebootste OneDrive in verkeer-tests deed wat het ontwerp aannam, niet wat OneDrive
  doet; de referentie van de nabouwer ook. Hij doet nu wat gemeten is (aanmaken bij schrijven op naam met
  voorwaarde, 404 op nummer, geen downloadadres bij $select met meer velden, nummers in lijst en antwoord), en de
  reeks telt elke schrijfactie op naam zonder alleen-aanmaken: dat moeten er nul zijn (AZ6).
- Tests: verkeer 34 (was 32): een nieuwe controle "de echte OneDrive (AZ)" en "nooit op naam". Op de oude code
  falen er 19 van de 34 tegen de nieuwe nagebootste OneDrive. Mutanten: syncverkeer 571 (was 559): 27 bijgewerkt,
  5 vervallen met de terugval, 17 nieuw; alle 97 geraakte gedraaid en gevangen. Eén bedachte mutant is geschrapt
  omdat hij niets verandert: bij wegklikken is de toets op een vermiste wijzer nu dubbel met de toets op het
  nummer (een vermiste wijzer heeft nooit een onthouden nummer); de toets blijft staan omdat de regel hem noemt.
- De nabouwer (referentie-cl) bouwde hoofdstuk AZ na uit alleen de regeltabel: de 34 controles geven met zijn
  referentie hetzelfde (ook met ZAAD=7). Zijn punten: de inleiding van AZ noemde AY2 en AX3 niet, en de tweede zin
  van AZ6 klopte niet als de wijzer al op aanmaken stond: beide in de tekst verbeterd. Eén verschil in een hoek
  die geen test raakt: bij de tegenspraak-regel telt bij hem ook een antwoord zonder eTag; de regel zegt nu
  uitdrukkelijk dat er een eTag moet zijn (zoals de code), zijn referentie volgt bij de volgende ronde.
- Zijn wilde proef vond iets ouds (AY3, niet van deze stap): een id die nog geen enkel bestand stuurde en zijn
  wijzer kwijtraakt, wordt 'weg' genoemd en verstuurt niets meer tot stap 5d. Een lege map en een toestel dat nog
  niets stuurde zijn niet te onderscheiden; genoteerd voor stap 5d (de generatie).
- Nog niet gedaan: de volledige mutatiereeks; de volledige schermtests; deel B van de proef (de echte code tegen
  de echte OneDrive) moet dit bevestigen.

## 18kt — proefb.html: de tweede OneDrive-proef, deel B (26 dec; tijdelijk, geen onderdeel van de app)

- proef-maak.py zet de echte code van de nieuwe sync uit doen.html (kern, toestel, toestelopslag, verkeer) in
  proefb.html, met alleen de map op OneDrive (proef2/) en de naam van de opslag op het toestel (doen-proef2)
  vervangen; proef-b.js is wat eromheen staat (de aanmelding van de app lenen, alleen-lezen; de verzoeken doen en
  tellen; de knoppen). Na elke wijziging van die code: proef-maak.py opnieuw draaien.
- Elk toestel waarop de pagina open staat is een proeftoestel met een eigen id; het ritme loopt zoals het straks in
  de app loopt (ophalen bij openen en terugkomen, versturen na een tik, wegklikken). Het scherm toont de id, het
  aantal items en een vingerafdruk van de stand, en per ronde de uitkomst, de verzoeken en de bytes.
- Knoppen: Tik (B1, B3), Teller op nul (B2), Meet kenmerken (de grootte van het antwoord zonder $select), B7 (300
  bestanden), B6 (het eigen briefje weggooien), B5 (de opslag beschadigen, daarna Herstel), B4 (verder onder de id
  van het andere toestel: een benadering van een dubbelganger, want de rest van de opslag is niet dezelfde).
- Getest met een rooktest (proef2b-rooktest.cjs in de ontwerpmap): twee proeftoestellen tegen een nagebootste
  OneDrive die doet wat gemeten is. Gezien: tik op het ene, zelfde vingerafdruk op het andere; briefje weg: de
  verstuurronde vraagt om ophalen, de ophaalronde kijkt, de volgende maakt het aan; beschadigen en herstel: nieuwe
  id, zelfde vingerafdruk; dubbelganger: na een tik op beide gaan beide verder onder een nieuwe id en tonen ze
  hetzelfde; nergens een schrijfactie op naam. Niet gedraaid in de rooktest: B7, Toch herstellen, Opruimen.

## 18ku — proefb.html: de eerste uitslagen van deel B, en een echte kopie voor de dubbelganger (26 dec)

- Uitslagen tot nu toe: onedrive-proef2.md hoofdstuk 7. B1, B3, B5 en B6 goed tegen de echte OneDrive; B6 bevestigt
  hoofdstuk AZ (de wijzer op nummer).
- B4 (de dubbelganger) was te grof nagebootst: alleen de id overnemen, niet de rest van de opslag. Daardoor schreven
  twee toestellen een ander nr onder één id en mist de telefoon in de proef één item. Nu: de knop maakt een
  volledige kopie van de opslag, en een tweede tabblad met ?kopie achter het adres werkt op die kopie. In de
  rooktest: het eerste toestel houdt zijn id, de kopie stapt over naar een nieuwe, en drie toestellen tonen
  hetzelfde.
- De teller van bytes terug bleef 0 (de kop Content-Length is voor de pagina niet te lezen): een kopie van elk
  antwoord wordt nu uitgelezen en geteld (uitgepakt).

## 18kv — proefb.html: de knop B7 draaide zonder rem door (26 dec; fout van de proefpagina, niet van de sync)

- Bij de eigenaar: de aanmelding was verlopen, de lus van knop B7 kreeg van versturen `ophalen`, van ophalen een
  weigering, en probeerde het direct opnieuw zonder te wachten en zonder te tellen: ruim 37.000 geweigerde
  verzoeken in 39 minuten. Niets geschreven of weggegooid. De knop was uitgeleverd zonder dat de rooktest hem
  draaide; dat stond wel in het bouwlog (18kt), maar zo had hij niet de deur uit gemogen.
- Hersteld: B7 begint niet met minder dan tien minuten aanmelding; elke ronde die niet `klaar` is telt, ook een
  ophaalronde, met minstens twee tellen ertussen; bij geweigerde toegang stopt hij meteen; na twintig op rij ook.
  De pagina heeft een eigen noodrem (veertig geweigerde verzoeken op rij: niets meer tot opnieuw laden).
  Kopiëren blijft werken terwijl er iets loopt.
- De rooktest draait B7 nu (dertig bestanden, het andere toestel haalt ze op en toont hetzelfde) en daarna met een
  verlopen aanmelding: gestopt na 1 verzoek, en in vier minuten daarna 5 verzoeken in totaal (het ritme, dat bij
  `toegang` stopt). De noodrem zelf is niet in de rooktest geraakt (de andere remmen grepen eerder in).
- Les: geen knop in een proefpagina die rondes in een lus aanroept zonder teller en wachttijd, en geen knop
  uitleveren die niet gedraaid is.

## 18kw — deel B van de tweede OneDrive-proef is rond (26 dec)

- Alle zeven proeven goed tegen de echte OneDrive, op laptop en telefoon; de uitslagen en de punten voor later
  staan in onedrive-proef2.md hoofdstuk 7. Hoofdstuk AZ (18ks) is daarmee in het echt bevestigd.
- Onderweg twee fouten van de proefpagina zelf (de te grove dubbelganger, 18ku; de knop B7 zonder rem, 18kv) en
  geen fout van de sync.

## 18kx — stap 5c-1, eerste deel: de indeling in stukken op het toestel (26 dec; regeltabel 6.83, hoofdstuk BA)

- Het ontwerp van stap 5c staat in onedrive-deel6.md: negen keuzes van de eigenaar (in stukken zoals de kern ze al
  indeelt; notities onzichtbaar per maand; een hash per stuk; één winnaar; niets verdwijnt; wat niet geraakt is
  blijft letterlijk gelijk; een tweede toestel vergelijkt en opruimen pas na bevestiging; elk toestel kan de basis
  maken; alleen een melding waar iets mee te doen valt; vanaf de basis bij meer dan driehonderd bestanden).
- **Gebouwd (zonder netwerk):** `stukVan` zet een notitie in `notities-JJJJ-MM`, de maand waarin hij gemaakt is (de
  sleutel van `soort`), zodat een map met veel notities geen groot stuk wordt; `stukkenVan` (kern) geeft de hele
  indeling van een stand; het toestel onthoudt uit welk stuk elk record geladen is en welke ids in de laag staan;
  `toestelIndeel` schrijft in één opdracht de geraakte stukken en maakt de laag leeg. Tot nu toe stond de hele
  stand als losse records in de laag.
- **Twee vondsten van de nabouwer, verwerkt:** (1) stond een id in twee stukken (na schade of een oudere
  indeling), dan kon na indelen bij het laden de oude versie terugkomen: het toestel onthoudt nu ook de dubbele
  stukken en schrijft of verwijdert ze; (2) indelen kon de laatste goede versie weghalen van een record waarvan
  het paar in de laag niet te lezen was: een toestel met schade deelt nu niet in.
- Tests: sync 341 (was 340: notities per maand en stukkenVan), opslag 51 (was 48: een vast voorbeeld, een wilde
  proef met uitval, en dubbele stukken en schade). De referentie van de nabouwer (referentie-cm) geeft bij elke
  aanroep letter voor letter dezelfde opdracht. Mutanten: kern 10 nieuw, toestel 21 nieuw en 5 bijgewerkt; alle
  geraakte gedraaid en gevangen. Eén bedachte mutant verviel met de regel waar hij bij hoorde.
- Nog niet: wanneer er ingedeeld wordt (stap 5c-3), de basis zelf (het vervolg van 5c-1), de volledige
  mutatiereeks en de volledige schermtests.

## 18ky — stap 5c-1, tweede deel a: indelen controleert wat er stond (26 dec; regeltabel 6.84, hoofdstuk BB)

- De controles van keuze 4 en 5 ("niets verdwijnt", "wat niet geraakt is blijft gelijk") gebeuren bij elke
  indeling, tegen de tekst van de stukken die er al stonden. Dat kost geen verkeer en geen extra opslag; omdat
  elke indeling tegen de vorige gecontroleerd is, geldt het ook tegen elke eerdere.
- **Anders dan in keuze 5 afgesproken, en sterker:** niet "wat niet in de laag staat is letterlijk gelijk", maar
  per veld "de sleutel gaat nooit terug, en bij dezelfde sleutel is de waarde dezelfde" (`recordBewaart`, kern).
  Dat volgt uit hoe de kern werkt (de hoogste sleutel wint, bij soort de laagste; een genoemde tekst blijft
  genoemd), vraagt niet bij te houden wat er sinds wanneer geraakt is, en dekt ook de records die wel geraakt
  zijn. Aan de eigenaar gemeld.
- `toestelIndeel(toestel, staan)` krijgt de stukken die er staan en geeft `{ schrijf, stukken, gezet, reden, bij }`:
  reden `schade` (een toestel met schade), `controle` (er stond iets wat de stand niet kent of wat teruggegaan
  zou zijn, een stuk leest niet of ontbreekt) of leeg. Bij weigeren verandert er niets.
- De nabouwer (referentie-cn): in gewoon gebruik geeft de controle nooit iets (170.853 keer een eerdere tegen een
  latere stand, 1.514 keer indelen op het toestel), en hij vangt wat hij moet vangen. Sterker: op 9.449 paren is
  `recordBewaart(A, B)` precies leeg als de stand van B niet verandert door de handelingen van A erbij te nemen.
  Zijn waarschuwing: het geldt voor de stand, niet voor het beeld (eigen werk krijgt bij samenstellen zijn
  definitieve sleutel); stukken komen alleen uit de stand. Op zijn lezing aangepast: de tekst van een paar in
  `staan` hoeft geen tekst te zijn (dat is schade, geen fout van de aanroeper).
- Tests: sync 342, opslag 52; de referentie geeft bij elke aanroep hetzelfde. Mutanten: kern 19 nieuw, toestel 16
  nieuw en 5 bijgewerkt; alle geraakte gedraaid en gevangen. Vijf waren eerst niet gevangen: drie kregen een test
  erbij (zelfde hlc met een ander profiel; de reden bij schade; twee foute stukken, de laagste naam wordt
  genoemd), één verviel als gelijkwaardig (een vinkveld heet nooit soort; de code is daar eenvoudiger van
  geworden), één viel samen met een andere.
- Nog niet: de kop en de snede, een basis lezen, vergelijken (tweede deel b); de volledige mutatiereeks en de
  volledige schermtests.

## 18kz — stap 5c-1, tweede deel b: de kop van een basis, de snede en vergelijken (26 dec; regeltabel 6.86, hoofdstuk BC)

- Kern: `stukNaamGeldig`, `basisKopTekst`, `basisKopLees` (één vaste tekst per kop; een nieuwere vorm is `versie`,
  geen schade; gooit nooit) en `basisVergelijk` (bij een andere snede `overslaan`, anders `gelijk` of `anders` met
  de laagste naam die verschilt). Toestel: `toestelSnede` (van de anderen tot waar gelezen is, van het eigen
  profiel wat OneDrive zeker heeft) en `toestelBasis` (de tekst van de kop en welke stukken nog niet zo in de
  vorige kop staan). Geen netwerk; de hashes rekent de aanroeper uit.
- De nabouwer (referentie-co, na 6.86 referentie-cp): geen schending in gewoon gebruik (5.919 keer de snede nagekeken; 564 keer `gelijk`
  tussen twee net ingedeelde toestellen, nooit `anders` zonder echte afwijking). Zijn punten, verwerkt in 6.86:
  de zin "de stand is wat de logbestanden tot en met de snede opleveren" kent drie uitzonderingen (een paar in
  `gelezen` dat wegviel: de veilige kant; een oude kopie in een lager stuk; schade); vergelijken heeft alleen zin
  als het toestel ook een kop zou mogen maken; en **een fout in mijn eerste versie**: een record dat in de opslag
  in een verkeerd stuk stond gaf toch een kop, waartegen een gezond toestel `anders` zou zeggen. `toestelBasis`
  kijkt nu elk record na tegen de indeling van de stand en zegt dan `indelen`.
- Opgevallen, geen fout: blijft het antwoord op een verstuurd bestand uit, dan is de eigen snede één lager dan
  wat een ander al las en is vergelijken `overslaan` tot het antwoord er is. Telt mee bij "hoe vaak lukt
  bevestigen" in het schaduwdraaien.
- Tests: sync 344, opslag 54 (twee toestellen op één nagebootste OneDrive, andere porties en andere momenten van
  indelen: bij een gelijke snede altijd `gelijk`; één veld anders geeft `anders` bij het goede stuk). Mutanten:
  kern 31, toestel 27; alle gedraaid en gevangen. Vijf waren eerst niet gevangen en kregen elk een test (een
  ongeldig profiel dat wel oploopt; twee verschillen waarvan de laagste naam alleen bij het toestel staat; de
  wijzer verder dan gelezen; een profiel waarvan nog niets gelezen is; alleen een dubbel stuk).
- Nog niet: de controle tegen de vorige basis als een ander toestel hem maakt, starten vanaf een basis (rest van
  5c-1); de volledige mutatiereeks en de volledige schermtests.

## 18la — stap 5c-1, derde deel: dekt dit toestel de vorige basis? (26 dec; regeltabel 6.88, hoofdstuk BD)

- `toestelBasisDekt(toestel, { kop, stukken, teksten })`: voordat een toestel basis N+1 maakt, kijkt het na dat
  zijn stand niets mist en niets ouder heeft dan basis N, ook als een ander toestel die maakte. Het antwoord zegt
  eerst welke stukken nodig zijn (alleen die met een andere hash dan het toestel zelf heeft), daarna of ze gedekt
  zijn (dezelfde controle als bij indelen: `recordBewaart`). Redenen: `schade`, `indelen`, `achter` (het toestel
  las nog niet alles wat in basis N zit), `ophalen`, `controle` (met het stuk of het record), of leeg.
- Padvindersregel: de controle van één stuk (`toestelStukMist`) en "zijn de stukken in de opslag de indeling van de
  stand" (`toestelStukkenReden`) zijn nu elk één functie, gedeeld door indelen, een basis maken en dekken.
- De nabouwer (referentie-cq): de eigenschappen houden (848 keer gedekt na ophalen, 306 keer zonder, 91 keer
  achter, nooit controle zonder afwijking; een veld later of een record erbij gaf altijd controle bij dat id).
  **Zijn vondst:** viel bij de maker een paar in `gelezen` weg, dan beloofde de kop minder dan er in de stukken
  zat, en zei een gezond toestel onterecht `controle` tot het verder gelezen had. Opgelost in 6.88: `toestelBasis`
  zegt `achter` zolang het toestel niet alles gelezen heeft wat de wijzers beloven. Wat overblijft: het moment
  tussen laden en de eerste ronde na zo'n weggevallen paar. Daarom voor 5c-3: een `controle` bij dekken leidt pas
  tot een melding als hij blijft nadat het toestel alles gelezen heeft; en een basis maakt het verkeer alleen
  direct na een geslaagde leesronde (5c-2).
  De nabouwer (referentie-cr) noemt nog een tweede, zeldzamer venster: een weggevallen paar én een wijzer die
  achterloopt op de bestanden. Beide trekken vanzelf recht zodra de bestanden gelezen zijn. `achter` komt ook in
  gewoon gebruik even voor na een nieuwe id, tot de rest van de oude id gelezen is.
- Niet gebouwd, bewust: het "anker" (onthouden welke kop dit toestel zelf maakte of nakeek, zodat het zijn eigen
  vorige basis niet opnieuw hoeft op te halen). Dat hoort bij het schrijven van de kop (5c-2), want het anker
  wordt gezet als OneDrive de kop aannam.
- Tests: opslag 56 (een vast voorbeeld met elk antwoord; twee toestellen, 80 sessies: wie alles las dekt altijd,
  wie niet zover is, is achter, een veld later geeft controle bij dat record). Mutanten: 23 nieuw, 11 bijgewerkt;
  alle geraakte gedraaid en gevangen.
- Nog niet: starten vanaf een basis (laatste deel van 5c-1); de volledige mutatiereeks en de volledige
  schermtests.

## 18lb — stap 5c-1, vierde deel: starten vanaf een basis (26 dec; regeltabel 6.90, hoofdstuk BE)

- Herstel (AR17) neemt nu een basis mee (`keuze.basis`: de kop en de teksten van zijn stukken). Het nieuwe toestel
  begint dan met de stand van de basis in plaats van leeg, onthoudt de snede als "gelezen tot" en leest alleen wat
  daarna kwam. Een leeg toestel start langs dezelfde weg: er is één pad. Het onverstuurde werk gaat mee zoals bij
  elk herstel en ligt erbovenop.
- Een basis die niet bruikbaar is (het nieuwe profiel staat in de snede, een stuk leest niet of is leeg, een id in
  twee stukken, een record in het verkeerde stuk) geeft reden `basis` en verandert niets: de aanroeper herstelt
  dan zonder basis en leest alles.
- `gezien` gaat mee omhoog tot de hoogste hlc in de basis (`recordHoogste`, kern): een eigen handeling daarna wint
  van alles wat het toestel toont, ook met een klok die achterloopt.
- De nabouwer (referentie-cs): 129 keer herstelde een toestel met de basis van een ander naast een tweeling zonder
  basis: steeds dezelfde stand en hetzelfde beeld; onverstuurd werk bleef en kwam aan; een eigen tik direct na het
  starten won 88 keer. **Zijn vondst:** een kop met een leeg stuk gold als bruikbaar, waarna het toestel
  `controle` bleef zeggen (indelen ruimt een leeg stuk nooit op). Opgelost in 6.90: een leeg stuk maakt de basis
  onbruikbaar. Zijn referentie heeft op dat ene punt nog de lezing van 6.89.
- Tests: sync 345, opslag 58 (een vast voorbeeld met elk antwoord; 30 sessies waarin een toestel met en een
  toestel zonder basis na alles lezen dezelfde stukken en hetzelfde beeld hebben als de twee die doorwerkten).
  Mutanten: kern 6, toestel 24 nieuw, 7 bijgewerkt; alle geraakte gedraaid en gevangen. Drie waren eerst niet
  gevangen en kregen een test (een fout paar achter de goede teksten; een kop met een eigenschap te veel).
- Hiermee is 5c-1 (het rekenwerk van de basis) af. Nog niet: de volledige mutatiereeks en de volledige
  schermtests; 5c-2 (het verkeer) en 5c-3 (wanneer, en wat het scherm krijgt).

## 18lc — stap 5c-2: het ontwerp besloten en proefpagina deel C (26 dec; onedrive-deel6.md)

- Besloten: (1) een toestel ziet een nieuwe basis via de wijzer van de maker (twee getallen erbij: de laatste
  basis die ik ken, de laatste die ik bevestigd heb): geen extra verzoek per ronde, en het laat zien wanneer een
  ander toestel actief was; (2) een toestel dat achterloopt leest eerst tot en met de snede van de basis,
  vergelijkt, en leest dan door (anders komt het bijna nooit op precies dat punt en wordt er nooit bevestigd).
- `proefc.html` (los van de app, schrijft alleen in `proef2/c/`): C1 een groot stuk (1,6 MB tekst, en ingepakt)
  schrijven en ophalen; C2 een bestaand stuk nog eens aanmaken en vooraf kijken of het er staat; C3 twee
  toestellen maken tegelijk hetzelfde bestand aan (elk wacht op hetzelfde blok van twintig seconden op de klok;
  precies vijf rondes). Geen knop herhaalt zonder grens; een noodrem na 40 geweigerde verzoeken.
- Rooktest (proef2c-rooktest.cjs): elke knop gedraaid, alleen, met een tweede toestel dat de oneven rondes wint,
  en met een verlopen aanmelding (stopt na één verzoek per knop).

## 18ld — de uitslag van proefpagina deel C (26 dec; onedrive-deel6.md)

- Alle drie zoals gehoopt, op laptop en telefoon: een stuk van 1,6 MB gaat in één verzoek in ongeveer een seconde
  heen en terug; nog eens aanmaken wordt geweigerd en verandert niets; van twee toestellen die tegelijk hetzelfde
  bestand aanmaken wint er precies één (vijf echte rondes, beide richtingen).
- Twee besluiten voor 5c-2: vooraf kijken of een stuk er staat (0,2 kB) in plaats van het blind te sturen; en na
  een verzoek zonder antwoord het briefje teruglezen.
- Een fout van de pagina: een verzoek zonder antwoord kreeg het etiket "KLOPT NIET". De meting zelf klopte.

## 18le — stap 5c-2, eerste deel a: de basis in de staat en in de wijzer (26 dec; regeltabel 6.92, hoofdstuk BF)

- Het eerste deel van 5c-2 is in tweeën gesplitst; dit is de helft zonder het leesplan. De staat van het toestel
  kent nu het anker (`basisNr`, `basisHash`: de laatste kop die het maakte of aannam), `basisBevestigd` (waar het
  voor instaat), `wijzerB`/`wijzerC` (wat de eigen wijzer daarover zegt) en `basisGezien`/`basisAnderC` (het
  hoogste dat een ander in zijn wijzer zei).
- De eigen wijzer is voortaan `{ nr, t, b, c }`. Het verstuurplan schrijft hem ook opnieuw als hij achterloopt op
  wat het toestel van de basis weet, zonder dat er een nieuw bestand is. Het antwoord `gezet` geeft de tekst mee
  die geschreven is (één regel in het verkeer), zodat het toestel precies onthoudt wat er staat.
- `toestelBasisGemaakt(toestel, { nr, hash })`: OneDrive nam de kop van dit toestel aan; het anker verschuift en
  het toestel staat ervoor in. Herstel met een basis begint op het anker van die basis (`basis.hash` erbij); een
  nieuwe id vergeet wat de oude wijzer zei.
- De nabouwer (referentie-ct, ook het verkeer): beide zelftests groen na dezelfde aanpassing als bij ons (de
  tekst in het antwoord `gezet`). Op zijn lezing aangescherpt in 6.92: een eigen wijzer waarvan het nr niet klopt
  geeft alleen zijn eTag door, niet wat hij over de basis zegt (mijn eerste versie zette `wijzerB` en `wijzerC` dan
  op 0). Zijn referentie laat op een toestel dat al gestopt was `wijzerB`/`wijzerC` staan; de regeltabel zegt nu
  dat ze meegaan met het nr. Dat ene geval is niet tegen elkaar gedraaid.
- Tests: opslag 59 (één nieuw vast voorbeeld over alle punten), verkeer 34, sync 345; 7 verwachtingen in opslag en
  5 in verkeer kregen `b` en `c` in de wijzertekst of de zeven namen in de staat van een herstel (nagekeken: geen
  andere verschillen). Mutanten: 33 nieuw, 34 bijgewerkt (hun regel veranderde); alle gedraaid en gevangen. Eén
  verviel als gelijkwaardig (bevestigd kan niet boven het anker liggen; de code is daar eenvoudiger van geworden).
- Nog niet: een kop van een ander aannemen, de tussenstop in het leesplan en de uitkomst van vergelijken (deel
  b); wat de schil van dit alles te zien krijgt; de volledige mutatiereeks en de volledige schermtests.

## 18lf — stap 5c-2, eerste deel b: de basis van een ander, de tussenstop en de uitkomst (26 dec; regeltabel 6.94, hoofdstuk BG)

- Het ophaalplan noemt de kop die een ander in zijn wijzer noemde (`kop`). `toestelBasisKop` neemt hem aan (het
  anker verschuift en er staat een vergelijking open), wijst hem af als hij niet op het anker volgt (`keten`), of
  onthoudt dat hij mist, zodat het plan hem niet elke ronde opnieuw vraagt.
- De tussenstop: loopt het toestel achter op de snede van de aangenomen kop, dan leest het plan eerst tot daar.
  `toestelBasisStand` zegt waar het toestel staat (`geen`, `lezen`, `hier`, `voorbij`); op `hier` vergelijkt de
  schil en meldt ze de uitkomst (`toestelBasisUitkomst`): gelijk bevestigt, anders wordt onthouden, overslaan
  doet geen van beide.
- **Twee vondsten van de nabouwer (referentie-cu), verwerkt in 6.94.** (1) Mijn eerste versie kon vastlopen: op
  de snede gaf het plan niets meer, en als de schil dan `toestelOpgehaald` niet aanriep en geen uitkomst meldde,
  las het toestel nooit meer verder. Nu zorgt het plan er zelf voor: op `hier` leest het gewoon door, en valt er
  naar de snede toe niets te halen, dan geldt het plan zonder tussenstop. (2) Viel bij een toestel een paar in
  `gelezen` weg, dan kan het op de snede komen met een stand die al verder is: onterecht `anders`. Dat is niet
  dichtgemaakt (het toestel weet niet meer dat het verder was); het herstelt zichzelf bij de volgende basis, en
  daarom mag één keer `anders` in 5c-3 nog geen melding geven.
- Vereenvoudigd na de mutanten: twee voorwaarden bleken nooit iets te veranderen en zijn uit de code gehaald
  (`basisNr >= 1` bij de keten; "nog steeds lezen" bij het vervallen zonder vordering).
- Tests: opslag 61 (een vast voorbeeld over alle punten; 60 sessies waarin het toestel dat achterliep via de
  tussenstop op de snede komt en daar gelijk vergelijkt, precies dan als het zelf niet al verder was: 46 gelijk,
  14 overgeslagen, nooit anders). Mutanten: ruim 60 nieuw, 12 bijgewerkt; alle gedraaid en gevangen.
- Na 6.94 (referentie-cv): met een schil die bij een leeg plan `toestelOpgehaald` niet aanroept en nooit een
  uitkomst meldt, kwam het plan in 125 proeven steeds tot rust met alles gelezen. Eén smal geval blijft: tijdens
  de tussenstop blijft het verzoek voor één wijzer mislukken; dan wacht het lezen boven de snede tot die wijzer
  weer te lezen is. Voor het verkeer genoteerd: mislukt een wijzer tijdens de tussenstop, dan `overslaan` melden.
  Een vergelijking kan open blijven staan terwijl alles gelezen is; het lezen heeft daar geen last van.
- Het verkeer gebruikt `kop` nog niet en roept de nieuwe functies nog niet aan: dat is het volgende deel.

## 18lg — stap 5c-2, tweede deel a: het verkeer ontdekt en vergelijkt de basis van een ander (27 dec; regeltabel 6.96, hoofdstuk BH)

- De ophaalronde leest de kop die het plan noemt (`basis/kop/<nr, zes cijfers>.json`, in de vorm van een
  logbestand), meldt hem aan het toestel (aangenomen, of `mist` als hij er niet staat of niet klopt), en
  vergelijkt zodra het toestel op de snede staat: indelen, van elk stuk de hash, `basisVergelijk`, de uitkomst
  melden. Dat gebeurt vóór de eerste portie en na elke portie; daarna leest de volgende ronde door.
- Een kop die mislukt (geen antwoord) houdt de ronde niet op; een kop die mist wordt één keer gevraagd en daarna
  niet meer. Is een wijzer niet te lezen terwijl er naar de snede toe niets meer te halen valt, dan meldt de
  ronde `overslaan` (het gat dat de nabouwer bij BG vond).
- Indelen gebeurt hiermee voor het eerst in de echte schil, maar alleen op het moment van vergelijken.
- Padvindersregel: het ophalen van de inhoud van een bestand is één functie (`leesInhoud`), gedeeld door een
  logbestand en een kop; iets aan het toestel melden en wachten tot het bewaard is ook (`meld`).
- De nabouwer (referentie-cw, het verkeer): de volgorde binnen een ronde klopt, en er wordt nooit een uitkomst
  gemeld als het toestel niet meer op de snede staat. Op zijn punten aangepast in 6.96: een toestel dat bij het
  begin van een ronde al op de snede stond vergeleek niet meer (nu wel, vóór de eerste portie); een opslag die
  op dat moment niet leest is `overslaan` in plaats van een fout in de ronde.
- Per ronde komt er één aanroep van het ophaalplan bij (rekenwerk, geen verkeer). Het vergelijken zelf kost twee
  keer de hele opslag lezen en elk stuk hashen; dat gebeurt alleen als er een nieuwe basis is.
- Tests: verkeer 35 (één nieuw voorbeeld met veertien gevallen, tegen het echte toestel en de nagebootste
  OneDrive). Mutanten: 25 nieuw, 5 bijgewerkt; alle gedraaid en gevangen. Eén verviel als gelijkwaardig (de
  onthouden kop heeft in de huidige code altijd het goede nr; de controle blijft staan als vangnet).
- Nog niet: een basis maken en wegschrijven, starten vanaf een basis; wanneer (5c-3); de volledige mutatiereeks
  en de volledige schermtests.

## 18lh — stap 5c-2, tweede deel b: een basis maken en wegschrijven (27 dec; regeltabel 6.97, hoofdstuk BI)

- `basisRonde()` is een derde ronde van het verkeer, in dezelfde rij als ophalen en versturen. De stappen: geen
  werk dat wacht; indelen; van elk stuk de hash en de grootte (boven 2 MB: geen basis); de vorige kop (onthouden
  of gelezen); nakijken met `toestelBasisDekt` als dit toestel niet voor de vorige basis instaat (alleen de
  stukken die anders zijn worden gehaald); `toestelBasis`; de nieuwe stukken één voor één (eerst kijken of ze er
  staan, dan aanmaken); als laatste de kop aanmaken.
- Wie de kop aanmaakt heeft de basis gemaakt. Stond hij er al of bleef het antwoord uit, dan wordt hij
  teruggelezen: de eigen kop telt als gemaakt, die van een ander wordt aangenomen (`verloren`). Maken twee
  toestellen met precies dezelfde stand tegelijk een basis, dan is het dezelfde kop en staan beide ervoor in.
- Afbreken mag na elke stap: een volgende ronde begint opnieuw en stuurt geen stuk twee keer (kijken kost
  0,2 kB).
- Wanneer een toestel een basis maakt staat hier niet in: de ronde maakt ook een basis als er niets veranderde
  (alleen een nieuwe kop). Dat regelt 5c-3; niets roept `basisRonde` nu al aan.
- Vereenvoudigd na een mutant: bij een gehaald stuk telt alleen dat de tekst de hash van zijn naam heeft.
- Tests: verkeer 36 (één nieuw voorbeeld met vijftien gevallen, tegen het echte toestel; het einde-tot-einde
  geval: het ene toestel maakt de basis met de echte code, het andere vindt haar gelijk). Mutanten: 38 nieuw, 5
  bijgewerkt; alle gedraaid en gevangen.
- De nabouwer (referentie-cy): alle vijftien gevallen geven bij zijn verkeer hetzelfde. Afbreken bij elk verzoek
  (niet aangekomen, of het antwoord zoek) en opnieuw beginnen gaf steeds precies één kop en elk stuk één keer.
  Zijn opmerkingen voor 5c-3: niets remt een tweede basis; na `gemaakt` zien andere toestellen de basis pas als
  de volgende verstuurronde de wijzer schreef. Niet tegen elkaar gedraaid: een functie van het toestel die een
  fout geeft in plaats van een reden (bij hem `niet`, bij ons gaat de fout door tenzij het venster de baas niet
  meer is).
- Nog niet: starten vanaf een basis in het verkeer; wanneer (5c-3); de volledige mutatiereeks en de volledige
  schermtests.

## 18li — stap 5c-2, tweede deel c: herstellen met een basis (27 dec; regeltabel 6.98, hoofdstuk BJ)

- De herstelstap van het verkeer haalt vóór het herstel de laatste basis: de lijst van wijzers, elke wijzer (het
  hoogste `b`), de kop en al zijn stukken, en geeft die mee aan het venster (`venster.herstel` geeft `basis` door
  aan het toestel). Het toestel begint dan met de stand van de basis en leest alleen wat erna kwam.
- Mislukt een verzoek bij het halen, dan wordt er niet hersteld (een ronde later opnieuw). Mist de kop of een
  stuk, of vindt het toestel de basis niet bruikbaar, dan herstelt het in dezelfde ronde zonder basis, zoals het
  was.
- De prijs: elk herstel doet nu eerst de lijst en leest elke wijzer (één verzoek plus één per toestel), ook als
  er geen basis is. De eerste ophaalronde na het herstel leest ze nog een keer. Bewust eenvoudig gehouden: een
  herstel is zeldzaam.
- Hiermee is 5c-2 af, op één ding na dat bij 5c-3 hoort: een leeg toestel en een toestel dat ver achterloopt
  beginnen nog niet langs deze weg (alleen een herstel doet het).
- Tests: verkeer 37 (één nieuw voorbeeld met elf gevallen; met de basis leest het toestel na het herstel 4
  logbestanden in plaats van 8 en toont het hetzelfde). Mutanten: 15 nieuw, 7 bijgewerkt; alle gedraaid en
  gevangen. Eén verviel als gelijkwaardig (een stuk dat mist zou het toestel zelf ook afkeuren; de controle
  blijft, hij spaart een poging). Geleerd: een mutant die geen geldige code oplevert, meldt het hulpscript als
  "niet gevangen"; zo'n mutant is herschreven.
- De nabouwer (referentie-cz): alle gevallen geven bij zijn verkeer hetzelfde, in één keer. Zijn lezingen, gelijk
  aan de onze: een wijzer die niet leest telt niet mee; een wijzer uit de lijst die bij het lezen weg is, is een
  mislukt verzoek (een ronde later staat hij niet meer in de lijst); klopt de hoogste kop niet, dan wordt er
  zonder basis hersteld en niet met een oudere.

## 18lj — de branch veiliggesteld en het ontwerp van 5c-3 besloten (27 dec; onedrive-deel6.md)

- De volledige reeks op 135296B-003: schermtests 2205 goed, sync 345, opslag 61, schil 20, verkeer 37, app 293;
  daarna is de branch sync-logboeken gepusht (961264d). De volledige mutatiereeks is niet gedraaid.
- 5c-3 besloten: (1) een toestel begint alleen vanaf de basis als het meer dan 300 logbestanden achterloopt en
  de basis dat terugbrengt tot 300 of minder; (2) de melding "de toestellen verschillen" komt pas na twee keer
  achter elkaar `anders` bij twee verschillende bases (of twee keer achter elkaar een indeling die weigert).
  Uitgewerkt zonder keuze: een basis na een geslaagde leesronde als er iets bij kwam en de laatste basis en de
  eigen laatste poging oud genoeg zijn (laptop één dag, telefoon drie); hooguit één poging per dag.

## 18lk — een wens voor de schermen (27 dec)

- Herstellen ook zonder melding: een vaste plek in de instellingen om bij twijfel zelf het toestel opnieuw te
  laten beginnen vanaf OneDrive ("alles gelijk trekken"), niet alleen als knop bij de rode stip. Voor stap D;
  niet gebouwd. Het rekenwerk (herstel met een basis, de rem) ligt er.

## 18ll — stap 5c-3, eerste deel: het toestel houdt de klok bij (27 dec; regeltabel 7.01, hoofdstuk BK)

- De staat kent zes namen erbij: wanneer de kop van het anker gemaakt is (`basisTijd`, de tijd van OneDrive),
  hoeveel logbestanden zijn snede dekt (`basisSom`), wanneer de laatste eigen poging was (`basisPoging`), sinds
  wanneer het mislukt (`basisMis`), en hoe vaak achter elkaar een basis anders was (`basisAndersKeer`) of de
  controle iets vond (`basisControleKeer`).
- `toestelBasisNodig(toestel, { klok, telefoon })`: een toestel dat bij is en niets te doen heeft vindt een basis
  nodig als er iets bij kwam en de laatste basis en de laatste eigen poging een dag oud zijn (telefoon: drie),
  of als er meer dan 300 bij kwamen en de laatste poging een dag oud is. `toestelBasisPoging` legt vast hoe een
  poging afliep (geen werk kunnen doen omdat er iets wachtte telt niet).
- Het verkeer geeft de nieuwe velden door: de tijd van een gelezen kop is `createdDateTime` van zijn kenmerken
  (leest die niet, dan is het antwoord niet af: later opnieuw); bij `gemaakt` de klok van dat moment.
- **Een fout van mij, gevonden doordat een mutant niet gevangen werd:** `toestelBasisNodig` keek met `.length`
  of er werk wachtte, maar de wachtrij is geen rij: het antwoord was dus "ja" terwijl er werk wachtte. Hersteld
  (`wachtrijAantal`), met een test die op de oude code faalt. De eerdere test zag het niet omdat er op dat moment
  nog niets bij was gekomen.
- Uit het verslag van de nabouwer, nu regels: een klok die ooit ver vooruit stond houdt een basis niet tegen (een
  onthouden tijd telt als lang geleden bij 0, of als het verschil met nu in welke richting ook de wachttijd of
  meer is; een tijd die maar even na nu ligt, zoals na een bijgestelde correctie, telt gewoon als kort geleden);
  de tijd van OneDrive komt nooit onder 0.
- Vereenvoudigd na een mutant: "geen vergelijking open" hoeft niet apart getoetst; met een vergelijking open is
  er nooit iets bij.
- Tests: opslag 62 (één nieuw vast voorbeeld), verkeer 37 (één geval erbij). Mutanten: 54 nieuw, 19 bijgewerkt;
  alle gedraaid en gevangen.
- Nog niet: het verkeer roept `basisRonde` aan als het nodig is, en begint vanaf de basis bij meer dan 300
  bestanden achterstand (deel 2); de twee feiten voor het scherm (deel 3).

## 18lm — stap 5c-3, tweede deel a: een basis maken als het tijd is (27 dec; regeltabel 7.05, hoofdstuk BL)

- Het verkeer kreeg `basisAlsNodig(telefoon)`: vraagt het toestel of het tijd is (BK8); zo niet, dan gaat er
  geen verzoek uit. Zo ja, dan maakt het de basis (BI) en hoort het toestel hoe het afliep (verloren, niet,
  mislukt, ook als het maken met een fout eindigde), zodat er hooguit één poging per dag komt.
- Het ritme vraagt het direct na elke ophaalronde die klaar gaf, alleen als de app te zien is. Is de basis
  gemaakt, dan volgt meteen een verstuurronde, zodat de wijzer hem noemt. De schermen merken er niets van.
- Erbij gevonden met de dagproef van het ritme: een toestel dat de basis van een ander aannam of gelijk vond,
  moest zijn wijzer bijwerken, maar het ritme wist niet dat er werk was (pas bij de volgende wijziging of bij
  terugkomen). De ophaalronde zegt nu `werk` erbij en het ritme stuurt dan (BL3).
- Vereenvoudigd na een mutant: bij `gemaakt` hoeft het verkeer geen poging te melden; het toestel weet het al.
- Tests: verkeer 39 (twee nieuwe controles, de dagproef opnieuw vastgelegd: er wordt daar nu echt een basis
  gemaakt). Mutanten: 39 nieuw, 13 bijgewerkt; alle gedraaid en gevangen.
- Bekend en zo gelaten: na één mislukte poging (bijvoorbeeld het netwerk viel weg bij de kop) komt de volgende
  pas na de wachttijd (laptop een dag, telefoon drie). De stukken die er al stonden worden dan niet opnieuw
  gestuurd.
- Nog niet: beginnen vanaf de basis bij meer dan 300 bestanden achterstand (deel 2b); de feiten voor het
  scherm (deel 3). De nieuwe sync is nog niet aan de app gekoppeld.

## 18ln — stap 5c-3, tweede deel b: beginnen vanaf de basis bij een grote achterstand (27 dec; regeltabel 7.09, hoofdstuk BM)

- Het ophaalplan zegt erbij hoeveel logbestanden het toestel achterloopt (`achter`) en of beginnen vanaf de basis
  loont (`start`): meer dan 300 achter, en na de basis 300 of minder over.
- Het verkeer begint dan in de ophaalronde opnieuw vanaf die basis, langs de weg van het herstel (een nieuwe id,
  het onverstuurde werk gaat mee) en leest daarna alleen wat na de basis kwam. In de test: 308 bestanden achter
  wordt 1 stuk en 3 bestanden.
- Lukt het niet (geen bruikbare basis, de rem, een mislukt verzoek), dan leest het toestel gewoon verder en
  probeert het niet opnieuw zolang de app open is. De rem legt hier het versturen niet stil. Bij wachten later
  opnieuw. Zonder bruikbare basis wordt er nooit leeg opnieuw begonnen (dat zou meer lezen kosten, niet minder).
- Na het verslag van de nabouwer: hooguit drie pogingen per keer dat de app open is als OneDrive om wachten
  blijft vragen (anders zou het toestel nooit meer gewoon lezen), en een poging die met een fout eindigt wordt
  ook onthouden.
- Vereenvoudigd na mutanten: wat er na de basis overblijft telt per profiel vanaf de snede (het gelezen nr en het
  eigen profiel hoeven niet apart mee); "niet meer de baas" hoeft na de poging niet apart getoetst.
- Tests: opslag 63 (één nieuwe controle), verkeer 40 (één nieuwe). Mutanten: 34 nieuw, 4 bijgewerkt; alle gedraaid
  en gevangen.
- Voor stap D genoteerd: het venster meldt bij dit beginnen `hersteld` (met 0 dingen opzij), net als bij een echt
  herstel; het scherm hoeft daar niets mee te doen. En de rem wordt pas gezien nadat de stukken gehaald zijn
  (één keer per keer dat de app open is).

## 18lo — stap 5c-3, derde deel: twee feiten voor het scherm (27 dec; regeltabel 7.12, hoofdstuk BN)

- `toestelBasisFeiten(toestel)` geeft `{ verschil, luktNiet }`. Verschil: twee bases achter elkaar anders, of de
  controle vond twee pogingen achter elkaar iets. Lukt niet: er loopt een reeks mislukte pogingen en de laatste
  was zeven dagen of meer na de eerste.
- Mijn eerste versie mat "zeven dagen sinds de eerste mislukking" tegen de klok van nu. De nabouwer wees erop
  dat één netwerkfout en dan een week dicht zo meteen een melding gaf, en een sprong in de klok ook. Nu telt
  alleen de tijd tussen de eerste en de laatste mislukte poging; de klok van nu doet niet meer mee.
- Erbij bedacht: `gelijk` wist nu ook de teller van het indelen. Anders bleef "verschil" waar op een toestel dat
  zelf geen basis meer maakt omdat het andere toestel dat steeds eerder doet.
- Het scherm zelf (de stip, de regel, de knop Herstellen) komt bij stap D; het vraagt dit dan aan het toestel
  na een melding van het ritme. Het verkeer hoeft er niets voor door te geven.
- Tests: opslag 64 (één nieuwe controle). Mutanten: 15 nieuw; alle gedraaid en gevangen.
- Bekend en zo gelaten (voor stap D om te weten): "lukt niet" kan na twee mislukkingen komen als daar een week
  tussen zat (één fout, een week dicht, bij openen weer een fout); "verschil" door de controle blijft staan tot
  een basis gelijk bevonden is of het toestel zelf weer een basis maakt; een tweede venster toont de feiten van
  het moment van laden.
- Hiermee is 5c-3 af. Volgt: 5d (opruimen).

## 18lp — 5c-3 gepusht op de branch; het ontwerp van 5d (27 dec)

- De branch sync-logboeken staat op 20b43e5 (versie 135296B-007), na de volledige reeks: schermtests 2205, sync
  345, opslag 64, schil 20, verkeer 40, app 293.
- Het ontwerp van 5d (opruimen) staat in onedrive-deel6.md. Besloten: rustig aan (hooguit 50 per keer en 100 per
  dag per toestel), zodat de mail van OneDrive over veel verwijderde bestanden niet komt.

## 18lq — proefpagina deel D (27 dec)

- proefd.html: meet waar het opruimen op leunt. D1: weghalen (het antwoord, ook de tweede keer; daarna lezen, de
  lijst, de oude link, op nummer). D2: de lijst van een map met de datum van aanmaken, vergeleken met de kenmerken.
  D3: precies vijftig bestanden maken en weghalen, zes tegelijk, met de tijd. Alleen in proef2/d/.
- Gedraaid tegen een nagebootste OneDrive (proef2d-rooktest.cjs in de ontwerpmap) in vier soorten: gewoon, een
  lijst zonder datum, weghalen dat niets weghaalt, en een verlopen aanmelding (stopt na 8 verzoeken).

## 18lr — proefpagina deel D gemeten (27 dec)

- Laptop en telefoon: weghalen geeft 204 (0,3 tot 0,6 s), de tweede keer 404; daarna is het bestand ook bij lezen,
  in de lijst, via de oude link en op nummer weg. De lijst van een map noemt de datum van aanmaken (op de seconde).
  Vijftig weghalen, zes tegelijk: 3,4 s en 4,5 s, niets geremd. De uitkomsten staan in onedrive-deel6.md.
- main staat op ae9503e (alleen proefd.html en een bouwlogregel erbij).

## 18ls — stap 5d, eerste deel: het toestel rekent uit wat weg mag (27 dec; regeltabel 7.15, hoofdstuk BO)

- Nagekeken: de hoogste basis waar dit toestel voor instaat (zelf gemaakt of gelijk bevonden) én een ander toestel
  voor instaat. Vond dit toestel een basis anders en sindsdien geen gelijk, dan mag er niets weg.
- `toestelRuimNodig` (hooguit één keer per dag), `toestelRuimGrens` (de hoogste nagekeken kop die minstens dertig
  dagen ouder is dan de jongste), `toestelRuimPlan` (per id de logbestanden vanaf waar het was tot de snede, hooguit 300, en nooit
  verder dan het toestel zelf verwerkte) en `toestelRuimGedaan` (de grens schuift aaneengesloten op).
- Het bekende gat is dicht: na een herstel telde de wijzer van de eigen oude id als "een ander toestel". De staat
  onthoudt nu de vroegere eigen ids (`eigenOud`); hun wijzers tellen niet. Leest die lijst niet, dan telt geen
  enkele wijzer meer als bevestiging (dan wordt er niet opgeruimd).
- Na het verslag van de nabouwer (hij zocht naar wegen waarlangs er te veel weg zou gaan) aangescherpt:
  ook een nieuwe id zet de oude id bij de vroegere eigen ids; is die lijst niet meer te vertrouwen, dan ruimt dit
  toestel nooit meer op; de grens van dertig dagen rekent niet meer met de klok van het toestel maar met de
  jongste kop (een klok die een maand vooruit staat maakte anders een kop van gisteren "oud"); het plan gelooft
  de vrager niet en geeft alleen iets voor precies de kop van de grens; en de voortgang schuift nooit verder dan
  wat het toestel zelf verwerkte.
- Tests: opslag 65 (één nieuwe controle). Mutanten: 56 nieuw, 37 bijgewerkt; de nieuwe en de geraakte gedraaid en
  gevangen.
- Nog niet in dit deel: de regel voor één toestel alleen (veertien dagen), het weghalen zelf (deel 2), een
  opgeruimd bestand herkennen en oude stukken (deel 3).
- Bewust zo: twee toestellen die elk dagelijks opruimen vragen allebei dezelfde bestanden weg; de tweede krijgt
  "bestaat niet" (klein). Bij het schaduwdraaien tellen; zo nodig later slimmer.

## 18lt — een wankele test hersteld (27 dec)

- De test "tegelijk" van BI (twee toestellen maken tegelijk een basis) ging er stil van uit dat het eerste toestel
  wint. Wie wint hangt van het toeval af (de hash rekent buiten de klok van de test), dus de test faalde af en toe,
  ook tegen de referentie. Hij zet nu de winnaar vooraan. Acht keer achter elkaar groen. De code is niet veranderd.
- Mijn fout erbij: de vastlegging 3628b4b is gedaan terwijl deze test in die ronde rood was (ik keek niet naar de
  uitslag vóór het vastleggen). Er is niets gepusht.

## 18lu — stap 5d, eerste deel: een ander moet leven (27 dec; regeltabel 7.16, BO3)

- De nabouwer vond nog één weg: wie de opslag van de browser wist of de app opnieuw installeert, begint als een nieuw
  toestel, en de wijzer van zijn vorige leven telde dan als "een ander toestel". Daar helpt de lijst van vroegere
  eigen ids niet tegen (die is dan ook weg).
- Nu telt wat een ander zegt alleen als zijn wijzer veranderd is sinds dit toestel hem eerder las. Een wijzer van
  een vorig leven verandert nooit meer; die van een toestel dat in gebruik is wel. De prijs: de eerste keer dat een
  toestel een wijzer ziet (ook na een herstel) telt nog niet; bij de volgende verandering wel.
- Genoteerd, niets aan gedaan: het nr van een kop moet altijd dezelfde kop aanwijzen (koppen worden daarom nooit
  opgeruimd of opnieuw genummerd); en na opruimen merkt een toestel met een teruggezette oude opslag alleen nog aan
  zijn wijzer dat het achterloopt, niet meer aan het bestand dat er al staat.
- Tests: opslag 65, verkeer 40 (verwachtingen bijgewerkt waar een wijzer bij de eerste lezing telde). Mutanten: 3
  nieuw; gedraaid en gevangen.

## 18lv — stap 5d, tweede deel: het verkeer haalt de logbestanden weg (27 dec; regeltabel 7.19, hoofdstuk BP)

- `ruimAlsNodig()`: vraagt het toestel of het mag (BO5); zo niet, dan geen verzoek. Zo ja: de lijst van de koppen
  met hun datum (één verzoek), de kop van de grens, het plan, en dan weghalen met DELETE in porties van vijftig, zes
  tegelijk, tot hooguit honderd echt weg per keer. Wat er al niet stond (404) telt niet mee voor de honderd.
- De poging telt vooraf: vóór het eerste verzoek meldt het verkeer het toestel dat er vandaag opgeruimd is. Raakt
  het venster daarna de baas kwijt of valt het netwerk weg, dan komt er dezelfde dag geen tweede keer.
- Na elke portie hoort het toestel wat weg is; mislukt een bestand, dan stopt het na die portie en gaat het de
  volgende dag verder vanaf dat bestand.
- Er gaat alleen een DELETE uit voor een logbestand uit het plan: een plan met iets anders erin wordt in zijn
  geheel niet uitgevoerd. De nagebootste OneDrive in de tests gooit een fout bij een DELETE op iets anders.
- Het ritme vraagt het direct na de vraag om een basis, na een ophaalronde die klaar gaf. De schermen merken niets.
- Tests: verkeer 42 (twee nieuwe controles). Mutanten: 49 nieuw; gedraaid en gevangen.
- Gemeten gedrag om te onthouden: mislukt bestand 7 van een portie, dan zijn 8 tot en met 50 al weg; de volgende
  dag krijgt het toestel daarvoor 43 keer "bestaat niet". Dat kost kleine verzoeken, geen gegevens.

## 18lw — stap 5d, derde deel a: een logbestand dat is opgeruimd (27 dec; regeltabel 7.24, hoofdstuk BQ)

- Een toestel dat een logbestand nodig heeft dat er niet meer staat, bleef dat bestand eindeloos vragen. Dekt de
  basis waar het toestel naartoe leest dat bestand, dan zegt het ophalen nu `gat`, eindigt de ronde met `verder`,
  en begint de volgende ronde vanaf de basis (de weg van BM). In de test: een nieuw toestel waarvan de oudste
  bestanden zijn opgeruimd komt in drie rondes op hetzelfde uit als de anderen.
- Mijn eerste versie werkte niet: ik liet het ophaalplan `start` zeggen, maar een ronde zonder vordering laat de
  open vergelijking vervallen (BG8), dus de ronde erna wist het plan van niets. De test met het echte verkeer
  bracht dat aan het licht; de toets zit nu in het antwoord van het ophalen zelf.
- Na het verslag van de nabouwer: alleen een bestand dat er echt niet staat telt (niet een bestand dat niet leest
  of om bijwerken vraagt: beginnen vanaf de basis zou dan een bestand van een nieuwere versie van de app
  omzeilen), en het verkeer kijkt eerst nog één keer of het bestand er echt niet staat, zodat één hapering van
  OneDrive geen nieuw begin geeft.
- Is de basis niet te halen, dan blijft het zoals het was: één poging, daarna leest het toestel gewoon verder en
  vraagt het alleen dat ene bestand opnieuw.
- Tests: opslag 66 en verkeer 43 (elk één nieuwe controle). Mutanten: 15 nieuw; gedraaid en gevangen. Eén mutant
  geschrapt als gelijkwaardig ("ook als er niet meer begonnen mag worden": dat geeft hooguit één ronde extra per
  nieuwe basis, geen kring).
- Oude stukken van bases weghalen is nog niet gebouwd: bij het uitwerken bleek dat het een nieuwe basis kan
  stukmaken (een stuk wordt weggehaald op het moment dat een ander het hergebruikt). Als keuze 2 van 5d in
  onedrive-deel6.md gezet. Besloten: A, de stukken blijven staan (hooguit ongeveer 85 MB per jaar; meten bij het
  schaduwdraaien). Daarmee is deel 3 van 5d af.

## 18lx — stap 5d is af (27 dec)

- Keuze 3 besloten: opruimen met één toestel wordt niet gebouwd (de regel van veertien dagen vervalt). Er wordt
  alleen opgeruimd wat door twee toestellen gedragen wordt; met één toestel blijven de kleine logbestanden staan.
- Voor het schaduwdraaien: tellen hoeveel er dubbel wordt weggehaald (404), hoeveel ruimte de stukken van bases
  innemen, en hoeveel briefjes van oude nummers er blijven staan.

## 18ly — review 41 van de basis en het opruimen (27 dec)

- Een nieuwe reviewer las de code van 5c en 5d en speelde scenario's na. Uitkomst: 3 B, 3 I, 2 K (review-41.md en
  review-41-proeven/ in de ontwerpmap). B1, B2 en B3 zijn daarna nog eens zelf nagespeeld en kloppen.
- De rode draad: de stappen van vóór 5d gaan ervan uit dat logbestand 1 er altijd staat. Na opruimen klopt dat niet
  meer. Dat had ik bij het ontwerp van 5d moeten nalopen.
- B1: een nieuw begin zet de oude wijzer naar 0, waarna net verstuurd werk nergens meer gelezen wordt. B2: een gemist,
  opgeruimd bestand wordt na sluiten vergeten en het toestel leest dan niet verder. B3: een tik tijdens het opslaan van
  een nieuw begin verdwijnt.
- De nieuwe sync is nog niet aan de app gekoppeld; er is dus niets kwijt. Stap D begint pas als B1 tot en met B3 zijn
  opgelost en de willekeurige proeven opnieuw gedraaid zijn.

## 18lz — review 41 B1 en K1: de oude wijzer na opruimen (27 dec; regeltabel 7.28, hoofdstuk BR)

- Een toestel dat opnieuw begint of een nieuwe id neemt, telt zijn oude bestanden nu vanaf wat de laatste basis dekt.
  Voorheen telde het vanaf 1, vond daar na opruimen niets en zette de wijzer op 0. Is de kop niet te lezen, dan gaat
  de wijzer nooit omlaag. De oude wijzer houdt ook wat hij van de basis noemde (K1).
- De tests vonden een tweede vorm die niet in de review stond: een teruggezette opslag die een nieuwe id neemt.
- De nabouwer vond nog: een bestand dat klaarstaat onder een nr dat al is opgeruimd. Bij een nieuwe id gaat dat werk nu
  mee, bij herstel gaat het opzij.
- **Een fout van mij, gevonden door de nabouwer:** ik nam een regel over die ook in gewoon gebruik aansloeg (bij
  wegklikken komt soms alleen de wijzer aan; een gezond toestel nam dan een nieuwe id). Een bestaande test ving dat wel,
  maar mijn hulpje pinB overschreef die verwachting stil. De regel is eruit, er is een test voor, en pinB weigert
  voortaan een bestaande verwachting te overschrijven.
- De proeven van de reviewer opnieuw: gewoon gebruik met netwerkfouten en sluiten 0 van 250 mis (was 6 van 550); met
  schade, gewiste en teruggezette opslag 1 van 250 (was 48), en bij die ene kwam het
  bestand aan en werd de opslag van dat toestel gewist vóór zijn wijzer weg was (bestond al vóór 5c).
- Kosten: een herstel doet evenveel verzoeken als eerst; een nieuwe id één voor de lijst, één per wijzer en twee voor de
  kop erbij. Beide zijn zeldzaam.
- Bekend en zo gelaten: teruggezette opslag, een klaarstaand bestand én een nr dat precies gelijk is of een
  zoekgeraakt antwoord; dan heeft alleen dat toestel het werk.
- Tests: verkeer 44 (één nieuwe controle). Mutanten: 15 nieuw, een paar bijgewerkt; gedraaid en gevangen.

## 18ma — review 41 B2: een gat hangt af van OneDrive, niet van het toestel (27 dec; regeltabel 7.29, hoofdstuk BS)

- Mist een toestel een bestand dat is opgeruimd, dan ziet het dat nu aan wat er op OneDrive staat (de laatste basis dekt
  het en het staat er echt niet). Voorheen onthield het dat alleen zolang de app open bleef; na sluiten of één
  hapering las het nooit verder. Een kop of stuk van de basis dat 404 geeft wordt nog één keer gevraagd.
- Het restgeval van B1 is mee opgelost: noemt de eigen wijzer het nr van een klaarstaand bestand al, dan leest het
  toestel eerst of het er staat. Hetzelfde: verstuurd. Iets anders of opgeruimd: verder onder een nieuwe id. In het gewone
  geval kost dat niets extra. De regel van 18lz in de kern (ingehaald) kon daardoor weg.
- **De nabouwer vond drie fouten in mijn eerste versie:** nieuw werk dat bij herstel onnodig opzij ging als de kop
  mist, een basis die alleen de eigen wijzer noemt en niet meetelde, en rondes die elkaar meteen bleven opvolgen als de
  wijzer van een derde niet te lezen was. Alle drie opgelost en met een test vastgelegd.
- De proeven van de reviewer: gewoon gebruik 0 van 250 mis; met schade, gewiste en teruggezette opslag 0 van 250 (was
  48, na B1 nog 1). p2 A tot en met C en p3 D zijn goed; p3 E, F en G (I1, I2, I3) staan nog open.
- Nog open, bij I1 mee te nemen: (a) komt bij wegklikken alleen de wijzer aan én mist op dat moment de kop, dan blijft de
  oude wijzer een nr noemen dat er nooit komt en maakt geen toestel nog een basis; (b) een toestel dat al eens vanaf een
  basis begon en daarna met de app open weer achterraakt voorbij het opruimen, leest pas verder na herladen.
- Tests: verkeer 45 (één nieuwe controle), opslag 65 (één vervallen, het gat zit niet meer in de kern). Mutanten van dit
  deel vernieuwd, gedraaid en gevangen.

## 18mb — review 41 B3: een tik tijdens het opslaan van een nieuw begin (27 dec; regeltabel 7.30, hoofdstuk BT)

- Wat je doet terwijl het toestel opnieuw begint, ging naar het oude toestel en verdween. Nu niet meer: het venster
  onthoudt het, laat het meteen zien en doet het daarna op het nieuwe toestel, vóór de schermen dat zien. Lukt het nieuwe
  begin niet, dan gaat het gewoon in de rij van het oude. Neemt het nieuwe toestel iets niet aan, dan meldt het
  venster `geweigerd` met het aantal (stap D moet daar iets mee doen).
- Dezelfde fout zat in het weggooien uit opzij: meer dan één tik tijdens dat weggooien kon verdwijnen. Ook opgelost.
- De proef van de reviewer (p8): bij alle 20 momenten blijft de tik (was 1 van 20). Willekeurig met een tik in elke ronde:
  gewoon gebruik 0 van 250 mis; met schade, gewiste en teruggezette opslag 1 van 250 (was 31 van 150).
- De zaden 9172 en 5048 (niet verklaard in de review) gaan nu goed. Ernaast 400 runs met valse 404's: 2 mis.
- Alle drie de missers zijn hetzelfde bekende geval: het logbestand kwam aan en de opslag van dat toestel werd gewist
  vóór zijn wijzer weg was. Dat bestond al vóór 5c en blijft zo.
- Tests: schil 21 (één nieuwe controle). Mutanten: 16 nieuw, 15 bijgewerkt, één vervallen; gedraaid en gevangen.

## 18mc — review 41 I1, I2 en I3: een basis die verdwijnt, komt terug (27 dec; regeltabel 7.31, hoofdstuk BU)

- I1: is de laatste kop weg, dan maakt een toestel dat bij is gewoon de volgende, op wat het zelf heeft (niet als het die
  basis anders vond). Een nieuw toestel begint zolang vanaf de kop eronder.
- I2: wie een basis maakt, kijkt voortaan elk stuk na en zet terug wat er niet staat. Dat kost per basis één klein
  verzoek per stuk (0,2 kB). Het opruimen wacht hier niet op: de volgende basis maakt het goed.
- I3: is de eigen wijzer weg en zijn alle eigen logbestanden opgeruimd, dan komt de wijzer terug. In een leeggehaalde map niet.
- De twee gevallen uit 18ma zijn mee opgelost: (a) een klaarstaand bestand waarvan alleen de wijzer aankwam komt er nu onder
  dezelfde id, ook als er geen kop meer is; (b) een toestel begint ook een tweede keer vanaf een basis zonder herladen.
- **Gevonden door een nieuwe willekeurige proef (wild4: koppen, stukken en wijzers verdwijnen):** een toestel dat nog nooit iets
  verstuurde en zijn wijzer kwijtraakt bleef voorgoed stil. Opgelost. De nabouwer vond daarna nog drie randgevallen, ook opgelost.
- Weer weggehaald voor het vastleggen: een eigen rem tegen in het rond beginnen; die voegde niets toe aan de rem van AX1.
- Proeven: p3 E, F en G goed. wild4 zonder schade 0 van 230 mis; met schade, gewiste en teruggezette opslag erbij verschilden
  4 van 130 blijvend (niets kwijt): dat is K2, een toestel dat achter blijft op een gewist toestel waarvan ook de wijzer weg is.
  wild3: gewoon gebruik 0 van 150; met schade 4 van 280, elke keer het bekende geval (gewist tussen bestand en wijzer).
- Bekend en zo gelaten: BU7 (twee koppen met hetzelfde nr, een leeggehaalde map, en een teruggezette opslag op precies hetzelfde nr
  met een verdwenen kop).
- `toestelBasis` geeft geen `nieuw` meer; dat gebruikte niemand nog.
- Tests: verkeer 46 (één nieuwe controle, met 35 gevallen). Mutanten vernieuwd, gedraaid en gevangen.

## 18md — review 41 K2: een toestel dat achterblijft op de basis (27 dec; regeltabel 7.32, hoofdstuk BV)

- Is de wijzer van een ander toestel weg en had dit toestel zijn laatste werk nog niet, dan bleef het voorgoed achter, zonder
  melding. Het begint nu vanaf de basis waar dat werk in zit. Geen melding: de gebruiker kan er niets mee, het toestel wel.
- Een begin vanaf de basis (ook bij een grote achterstand of een gat) gebeurt alleen als het iets oplevert en als dit toestel
  niets heeft dat daarna nergens meer te lezen is. Dat wordt gekeken vóór er een stuk gehaald wordt.
- Mijn eerste versie telde ook een wijzer die even achterloopt; gemeten gaf dat 4 onnodige begins op 80 keer 70 dagen. Nu telt
  alleen een wijzer die echt weg is: 0 keer in 150 gezonde proeven (de teller sloeg wel aan waar het moest).
- De nabouwer vond dat een toestel iets kon kwijtraken als de laatste kop weg is; opgelost (de wijzer telt dan niet).
- In rust kost dit geen verzoek. Is er een wijzer weg, dan na het openen één keer de kop.
- Proeven: wild4 met schade 0 van 130 mis (dezelfde zaden: was 4), zonder schade 0 van 100.
- Bekend en zo gelaten: na een begin dat niet hielp, probeert de app het pas na heropenen opnieuw. Een toestel dat zelf iets heeft dat
  niemand anders heeft én iets mist, blijft verschillen.
- Hiermee is review 41 af. Tests: verkeer 47 (één nieuwe controle). Mutanten: 23 nieuw, gedraaid en gevangen.

## 18me — stap D begint: het ontwerp en deel 1 van D1, overzetten (28 dec; regeltabel 7.33, hoofdstuk BW)

- Ontwerp van stap D (stap-d.md in de ontwerpmap). Besloten: de nieuwe sync loopt eerst stil mee naast de oude (keuze 1, A), en daarvan zie je
  alleen één regel in Instellingen met Gegevens kopiëren, geen rode stip (keuze 2, A). Volgorde: heen en terug (D1), schrijven (D2), meelopen, dan de
  schermen.
- Nieuw blok Overzetten in de kern: rekent de oude gegevens (doen.json en de mapbestanden, zoals de app ze heeft) om naar records van de
  nieuwe sync. Zuiver rekenwerk, de oude gegevens worden alleen gelezen; nog niet aan de app gekoppeld.
- Drie dingen die anders stil mis zouden gaan: het laatste vinkje van een herhalende actie die in de nieuwe regels niet herhaalt (zou afgerond
  lijken), een kenmerk dat in twee bestanden of bij twee soorten voorkomt, en een tijd in de toekomst (zou de volgorde van latere wijzigingen storen).
- Wat niet past, een ontbrekend mapbestand en wat de app zelf al niet kon lezen staan in een verslag, zonder de inhoud.
- De controle op de echte gegevens (per record en per veld) hoort bij het teruglezen, deel 2: dan is het heen en terug, met één vergelijking. In
  deel 1 rekent de test elk veld apart na, op 300 willekeurige werelden; geen verschillen. Snelheid: 7.800 records in 0,13 s, 78.000 in 1,3 s.
- Tests: overzet-tests.cjs (10 controles), ook in de automatische controle op GitHub. Mutanten: 48, gedraaid en gevangen.

## 18mf — D1 deel 2, teruglezen (28 dec; regeltabel 7.34, hoofdstuk BX)

- Nieuw blok Teruglezen in de kern: maakt uit de stand van de nieuwe sync per map het model dat de schermen kennen. Een lezer onthoudt wat hij de
  vorige keer gaf en vergelijkt zelf elk record; wat niet veranderde blijft hetzelfde object. Nog niet aan de app gekoppeld.
- Nieuw in Overzetten: vergelijk legt de oude gegevens naast de teruggelezen, per veld, zonder de inhoud. Dezelfde functie is straks voor de toets met
  de echte gegevens en voor het meelopen.
- Gevonden bij heen en terug: de kern kent geen plek voor favorieten zonder context, en dat zijn bij de overstap alle mappen. De eigen volgorde
  zou zijn weggevallen. De lezer gebruikt nu het getal dat al in volgorde staat. Bij het maken van contexten (later in stap D) moet die volgorde
  mee: aandachtspunt in stap-d.md.
- Gevonden bij het nameten: een wijziging die van wachtend naar vastgelegd gaat, is een nieuw record met dezelfde inhoud; het scherm zou voor niets
  opnieuw opbouwen. Dezelfde inhoud blijft nu hetzelfde object.
- Snelheid na een tik op de bouwmachine: 5.000 items 1,3 ms, 50.000 items 26 ms (de eerste versie, die alles opnieuw indeelde: 4 en 86 ms).
- Afgerond en Archief worden één laag: een oude archiefregel komt terug als afgerond item. Dat is de bedoeling, maar de huidige schermen tonen die dan bij gedaan.
- Tests: overzet-tests.cjs nu 17 controles (heen en terug op 60 willekeurige werelden, bijna 1.000 willekeurige wijzigingen tegen een verse lezer).
  Mutanten: 50, gedraaid en gevangen.

## 18mg — D1 deel 3, de toets met een echte backup (28 dec; tijdelijk, geen onderdeel van de app)

- proefe.html (gemaakt door proef-maak-e.py uit de kern van doen.html en proef-e.js): kies een lokale backup, de pagina rekent hem om, leest hem
  terug en vergelijkt veld voor veld. Toont alleen aantallen, veldnamen en vormen (een cijfer wordt 9, een letter a, van teksten de lengte).
- De pagina heeft door haar CSP geen toegang tot het netwerk, bewaart niets en raakt de opslag van de app niet aan. Ze werkt ook als los bestand.
- Uitgeprobeerd in de browser met nagemaakte backups (gewoon, 50.000 items, een ontbrekend mapbestand met een onbekend veld, alleen de mappenlijst,
  geen backup) en met een kern waarin vier fouten zijn gezet: die verschijnen alle vier.
- De toets met de echte backup is gedaan, op de telefoon: 134 vergeleken, geen verschillen. Omrekenen en teruglezen samen ±17 ms, na een tik 0,2 ms.
- Er werden vier regels gemeld: het deel verwerkt in elk bestand, boekhouding van de oude sync. Dat vervalt bewust; overzetten meldt het nu niet meer
  (regeltabel 7.35, BW7), met een test en een mutant. De pagina online heeft die wijziging nog niet.
- D1 is hiermee klaar. Het ontwerp van D2 (schrijven) staat in stap-d2.md.

## 18mh — D2 deel 1, vertalen: de gewone wijzigingen (28 dec; regeltabel 7.36, hoofdstuk BY)

- Besloten (keuze 3, A): maken twee toestellen zonder verbinding iets met dezelfde naam, dan blijven beide staan.
- Nieuw blok Vertalen in de kern: zet de handelingen van de schermen (maken, wijzigen, weggooien, terug) om naar die van de nieuwe sync. Nog niet aan de
  app gekoppeld. Afronden, verplaatsen en Archief volgen in deel 2 en staan zolang in een lijst van wat niet vertaald is.
- Een aangevinkt vakje gaat als los vakje mee, niet als hele tekst. Kwam er tijdens het bewerken een andere tekst binnen, dan blijft die als andere versie staan.
- Terugzetten haalt een record terug zoals het nu is, met wat een ander toestel intussen wijzigde.
- Tests: vertaal-tests.cjs (12 controles), ook in de automatische controle op GitHub. Dezelfde willekeurige handelingen gaan door de oude kern en, vertaald, door
  de nieuwe; na elke stap is de stand veld voor veld gelijk. Een bewaking kijkt of elke soort handeling en elk veld van de schermen een regel heeft.
- Mutanten: 54, gedraaid en gevangen (vijf pas na extra tests: randen van tekst en vakjes, en hetzelfde kenmerk bij twee soorten).

## 18mi — D2 deel 2, vertalen: afronden, terugtikken, verplaatsen en Archief (28 dec; regeltabel 7.37, hoofdstuk BZ)

- De vertaler herkent wat bij elkaar hoort: een keer van een herhalende actie afronden, die weer openen, verplaatsen (ontvang met vertrek), een map verwijderen of
  terugzetten. Een regel uit Archief is een afgerond item. Alle soorten handelingen van de schermen zijn nu vertaald, op het terugzetten van een backup na (stap E).
- Een gewone actie afronden heeft geen eigen regel nodig: dat is een veld dat verandert. Alleen herhalen loopt via de kern.
- Gevonden bij het nalezen: na terugtikken, dat ongedaan maken en dan weggooien pakte de vertaler het verkeerde record; en een regel uit Archief met het kenmerk van een open
  item zou dat item weggooien. Beide hersteld, met een test.
- Bedoelde verschillen met de oude sync: terugtikken van een herhalende keer geeft een losse actie (de herhalende blijft waar hij is); vooruit afronden bij herhalen na afronden
  schuift door (de oude bleef op dezelfde maand staan); een map verwijderen laat ook zijn gedane items bestaan; een naam mag dubbel (keuze 3).
- Aandachtspunt voor het scherm: een keer weer openen en dat ongedaan maken vindt de losse actie alleen als die het oude kenmerk kreeg. Zodra de schermen op de nieuwe sync
  werken, moet het scherm het kenmerk van de losse actie onthouden.
- Tests: vertaal-tests.cjs nu 25 controles. Willekeurig afronden, terugtikken, verplaatsen, weggooien en Archief gaan door de oude kern en, vertaald, door de nieuwe; ook met
  40 andere reeksen geen verschil. Mutanten: 124 voor het vertalen, gedraaid en gevangen. Snelheid op de bouwmachine: een tik 0,1 ms, 200 tegelijk 2,4 ms, bij 5.000 items.

## 18mj — D2b deel 1, meelopen: het begin (28 dec; regeltabel 7.38, hoofdstuk CA; stap-d2b.md)

- Besloten: de nieuwe sync loopt mee met een schakelaar per toestel, standaard uit (keuze 4 A); een verschil wordt genoteerd en daarna trekt de meeloper zich gelijk (keuze 5 A).
- De bestaande gegevens gaan als basis 1 naar OneDrive, alsof een verzonnen toestel (omzetten) ze verstuurde en zijn logbestand is opgeruimd. Elk toestel, ook dat wat begon, haalt ze op
  langs de weg die er al was. Eenvoudiger dan het ontwerp: er is geen eigen begin om weg te gooien als twee toestellen tegelijk beginnen. De knop Overstappen kan dit straks ook gebruiken.
- Een naam van vijf tekens (omzet, die de kern al kende) werkte niet: het verkeer kent alleen namen van acht, en opruimen zou er elke dag op vastlopen.
- De stukken gaan één voor één (de eerste schrijfactie maakt de mappen aan) en worden nagekeken vóór de kop: naar wat de kop noemt, begint iedereen. Of de echte OneDrive de
  mappen zo aanmaakt, blijkt bij het meelopen; het nakijken vangt het op.
- De map op OneDrive en de naam van de toestelopslag zijn nu een keuze (map, schilMaak); zonder keuze blijft alles zoals het was.
- Tests: vijf controles in verkeer-tests.cjs (nu 52): op elke plek onderbroken, twee toestellen tegelijk in 40 volgordes, daarna gewoon samenwerken tot en met opruimen. Zonder de
  onafhankelijke nabouw; de uitkomst wordt vergeleken met de gegevens van het begin. Mutanten: 28, gedraaid en gevangen.
- Een bestaande test (een basis maken, twee toestellen tegelijk) was af en toe rood: hij ging ervan uit dat steeds hetzelfde toestel de wedloop won. Wint het andere, dan loopt de verliezer
  terecht achter. Nagegaan door het andere expres te laten winnen, in de app en in de nabouw; de test houdt er nu rekening mee.

## 18mk — D2b deel 2, meelopen: vergelijken en gelijktrekken (28 dec; regeltabel 7.39, hoofdstuk CB)

- Nieuw blok Meelopen, het rekenwerk: legt de gegevens van de app naast de stand van de meelopende sync, per record en per veld. Een verschil telt pas als het er de volgende keer
  nog is, en wordt daarna gelijkgetrokken. Nog niet aan de app gekoppeld.
- Bedoelde verschillen tellen apart: een losse actie na terugtikken, doorgeschoven bij herhalen na afronden, een verwijderde map, dubbele namen, kleinigheden. Afgeronde items die de oude
  opruimde blijven staan (alleen het aantal). Grens hiervan: gooi je een afgerond item weg en mist de meeloper dat, dan ziet hij het niet als verschil.
- Gelijktrekken schrijft rechtstreeks uit de omgerekende oude gegevens, niet via de vertaler: die zou van een teruggezette keer opnieuw een losse actie maken.
- Gevonden met de willekeurige toets: een hernoemde herhalende actie na terugtikken telde als fout; van iets dat in een andere map staat werden de andere velden niet bekeken; de oude app kan bij herhalen
  na afronden dezelfde maand twee keer gedaan hebben; een mapbestand zonder regel in de mappenlijst telde als te veel. Alle vier hersteld, met een test.
- Het terugvinden van een kenmerk (BZ1) is een eigen functie geworden, gedeeld met het vertalen, en loopt alles hooguit één keer langs.
- Tests: meeloop-tests.cjs (9 controles), ook in de automatische controle op GitHub. Gewoon gebruik geeft nooit een vals verschil, en met gemiste handelingen klopt na gelijktrekken alles; ook met 30
  andere reeksen. Mutanten: 48, gedraaid en gevangen. Vergelijken van 5.000 items: ±90 ms op de bouwmachine, hooguit één keer per dag.

## 18ml — D2b deel 3, meelopen: aangesloten op de app (28 dec; regeltabel 7.40, hoofdstuk CC)

- Instellingen › Synchroniseren heeft een schakelaar Meelopen, per apparaat, standaard uit. Aan: een regel met Bezig, Gelijk, het aantal verschillen of Uit door een fout, en Kopiëren.
- Met de schakelaar uit gebeurt er niets: geen opslag, geen verzoek, geen wekker. Een fout in de meeloper raakt de app nooit; na drie op een dag, of als hij twee keer achter elkaar
  ergens aan begon wat niet afkwam, zet hij zichzelf uit.
- De app houdt zelf alleen de gekozen map bij. Vóór het begin en vóór elke vergelijking (hooguit eens per dag) komt er daarom één ronde langs alle mappen: een beetje extra verkeer.
- Gevonden bij het testen, vóór er iets mee gebeurde: de naam die een toestel zichzelf gaf werd geweigerd, zodat meelopen nooit begon; snel aan en weer uit liet hem ongezien doorlopen; bij afmelden kon
  zijn logboek na het wissen terugkomen; twee vensters schreven over elkaars logboek; en wat vlak na het openen gewijzigd werd telde niet als gemist. Alle vijf hersteld, met een test.
- Vereenvoudigd: vergelijken wacht niet meer tot alles verstuurd is; dat was niet nodig.
- Tests: meeloper-tests.cjs (9 controles, met de nagebootste OneDrive), ook in de automatische controle op GitHub, en DOM 5zGM (11). Mutanten: 41 voor de meeloper en 13 voor de aansluiting,
  gedraaid en gevangen.
- Meelopen duurt straks minstens één gewone week; een vakantieweek telt niet als meting.

## 18mm — D2b deel 4, meelopen: de grote toets (28 dec; regeltabel 7.41, BY10, CB4, CC6 en hoofdstuk CD)

- Nieuw: samen-tests.cjs. Een telefoon en een laptop, dagenlang willekeurig gebruik, met de oude en de nieuwe sync naast elkaar. Drie soorten: gewoon gebruik, met uitval en afbreken, en door elkaar.
- Gewoon gebruik geeft nul verschillen (behalve na het terugtikken of nog eens doen van een keer); in de andere heeft elk verschil een verklaring, en aan het eind staat alles gelijk. Geen fouten.
- Gevonden en hersteld in de meeloper: hij vergeleek ook als het ophalen niet compleet was (een bestand kwam niet binnen, of de basis was er nog niet); hij trok te vroeg gelijk en kon zo iets nieuws van het andere
  toestel weggooien (een verschil telt nu pas na een dag); wat hij gemist had was na afbreken vergeten; en twee keren van dezelfde actie, in dezelfde minuut afgerond, zag hij in Archief als één.
- Gevonden in het vertalen: wijzig je iets terwijl de nieuwe sync nog achterloopt op het scherm, dan kon de vorige wijziging alsnog winnen. Hersteld.
- Bedoeld anders, en nu als zodanig herkend: na terugtikken en weer afronden, en een datum die je terugzet tot vóór een keer die al gedaan is.
- Verplaatsen beide toestellen hetzelfde item tegelijk naar een andere plek, dan houdt de oude sync er twee over; de nieuwe houdt er één.
- Dit alles raakte alleen de proefgegevens van het meelopen, nooit die van de app.
- Staat er iets nog niet gelijk, dan zegt de regel in Instellingen dat nu (Nog niet gelijk); eerst stond er Gelijk.
- Voor de schermen genoteerd (stap-d.md): een nieuw toestel dat de basis niet kon ophalen moet laten zien dat het niet compleet is.
- Tests: samen-tests.cjs (3), meeloper-tests.cjs nu 13, vertaal-tests.cjs nu 26; de eerste ook in de automatische controle op GitHub. De nagebootste OneDrive en de toestellen staan nu in gedeelde hulpbestanden.

## 18mn — D2b, meelopen: herstel na de review (28 dec; regeltabel 7.42, BZ4, CB4, CB5, CC3 tot en met CC12, CD4)

- Een onafhankelijke review vond echte fouten. De belangrijkste: het meelopen kon tegen de bedoeling in toch de gewone gegevens raken, doordat het de app langs alle mappen stuurde. Het leest de bestanden nu
  zelf, alleen lezen, en haalt alleen wat gewijzigd is.
- Ook gevonden en hersteld: afgemeld tijdens het vernieuwen van de aanmelding, en dan toch weer aangemeld zijn; een volle opslag waarvan de fout in de app terechtkwam; versturen dat stil bleef liggen na een
  onderbreking; wijzigingen buiten de gewone weg om (een verwijderde map terug, een backup, vlak na het openen) die het meelopen niet hoorde; een echte fout die verborgen bleef achter iets anders wat gemist was;
  de regel die Gelijk zei terwijl vergelijken al dagen niet lukte; uitzetten tijdens het begin dat niet alles stopte.
- Kleiner: een venster dat niet de baas is geeft door wat het miste; een te vroeg weggegooid afgerond item is nu een verschil; kort na het openen wordt er nog niet gerekend; duizenden regels Archief tegelijk
  verwijderen is veel sneller.
- Nieuw: DOM 5zGN, twee keer de echte app, dagen achter elkaar, met de echte gewone sync. Die vond nog drie dingen, die ook hersteld zijn: een nieuwe map heeft in de app nog geen bestand, en dan begon het
  meelopen nooit; werken op een scherm dat achterloopt (het andere apparaat had het item al weggegooid of afgerond) gaf een vals verschil; en de losse actie na terugtikken was later niet terug te vinden.
- Tests: meeloper-tests.cjs nu 20, DOM 5zGO (12) en 5zGN (2). Bijna alles daarvan faalt op de versie van voor de review.
- Een bestaande test (beschadigd ingepakt bestand) zocht de melding in de hele pagina en vond dan de programmacode zelf; hij kijkt nu echt naar de melding.

## 18mo — D2b, meelopen: herstel na het nakijken (28 dec; regeltabel 7.43, CC2, CC5, CC6, CC10, CD4)

- De reviewer keek het herstel na: van de 14 eerdere punten 12 opgelost en 2 deels. Het herstel had zelf één ernstige fout: bij zwak bereik zette het meelopen zichzelf na een minuut of zes uit. Een mislukt verzoek
  telt nu niet meer als fout; het wordt later opnieuw geprobeerd.
- Verder: met een kortere bewaartijd meldde het opgeruimde acties in mappen als verschil; een verdwenen mapbestand telde na opnieuw openen als een lege map; een venster op de achtergrond vergat wat er verviel; en na
  afmelden bleef de tekst van de mappen in het geheugen. Alle hersteld.
- De toets met twee keer de echte app was te mild: een veld dat nooit vertaald werd, viel niet op. Hij kijkt nu na elke wijziging of de nieuwe sync dezelfde waarde heeft. Daarmee gevonden: rondden beide apparaten dezelfde
  keer af terwijl de nieuwe sync nog achterliep, dan gaf de tweede keer een vals verschil. Hersteld.
- Tests: meeloper-tests.cjs nu 24, DOM 5zGO nu 24, 5zGN nu 3; 19 mutanten erbij, gedraaid en gevangen.

## 18mp — D2b, meelopen: een fout verbergt zichzelf niet meer (28 dec; regeltabel 7.44, BY10, BY11, CB4, CC3, CC6)

- Twee besluiten (allebei A). Eerst kon een fout die een wijziging nooit overnam op achterlopen lijken zodra hetzelfde nog eens gewijzigd werd; te verwachten geldt nu per veld, en het meelopen kijkt meteen na elke
  wijziging na of de nieuwe sync hem heeft. En na terugtikken was elk verschil in datum en vinkje van die herhalende actie voorgoed bedoeld; dat geldt nu nog een week.
- Het bijhouden hoe vaak hij achterliep op iets wat alleen dit apparaat wijzigde is vervangen door dat nakijken: het vindt de fout direct, en bij de eerste keer.
- Met de toets op de echte app gevonden: verviel er iets op een losse actie (na terugtikken), dan herkende hij die niet onder zijn andere naam. Hersteld.
- Tests: vertaal-tests.cjs nu 27, meeloper-tests.cjs nu 27; mutanten erbij, gedraaid en gevangen.

## 18mq — D2b, meelopen: de laatste vijf punten van de review (28 dec; regeltabel 7.45, BY12, CB4, CC5, CC7, CC12)

- Twee oudere fouten in het vertalen: bij het wijzigen van een regel in Archief werd zijn naam voor zijn soort aangezien; en stond een item in twee mappen, dan gooide de nieuwe sync het hele item weg in plaats van het
  dubbele exemplaar. Voor het laatste geeft de app nu mee in welke map het item blijft; wat zij zelf doet is niet veranderd.
- De testhulp liet weg wat de app op elke handeling zet (de naam van het record); daardoor bleef de eerste onopgemerkt. Dat zit er nu bij.
- Klein: Bezig wordt Nog niet gelijk als het begin een dag niet lukt; een fout in de code zelf telt weer voor de noodrem; hetzelfde verschil telt één keer; na terugtikken geldt bedoeld drie weken (was een week).
- Tests: meeloper-tests.cjs nu 30, DOM 5zGO nu 27; mutanten erbij, gedraaid en gevangen. De nieuwe toetsen falen op de vorige versie.
- De nachtreeks op GitHub: de kernmutaties in tien stukken naast elkaar, met het testgereedschap dat de nieuwe sync nodig heeft. Eerst liepen ze achter elkaar met een grens van dertig minuten; met 3.909 mutaties paste dat niet meer.

## 18mr — tests: gaten uit de nachtreeks (29 dec)

- De nachtreeks op de branch: van de mutaties in de rekenregels drie niet opgemerkt, van de schermmutaties 52 (47 daarvan op de hoofdtak ook). In de app zelf geen fout gevonden.
- Zes over de wachtrij van de gewone sync: sinds twee vensters elkaar een seintje geven (5zB9) kwamen de oude toetsen niet meer in de situatie die ze bewaken. DOM 5zGP: twee vensters die het seintje missen; alle zes worden
  nu gevangen.
- De drie van de nieuwe sync: een draaide bij de verkeerde testreeks, een maakte de code onleesbaar in plaats van fout, en voor een is een toets erbij (een nutteloos verzoek bij herstel).
- Nog te doen: de 46 kleine van de gewone app.
- De laatste wijzigingen van de hoofdtak (19 en 20 dec, en de proefpagina's) samengevoegd met deze tak; hun stukken hierboven heten (hoofdtak).
- De toetsen op de datumregel hielden geen rekening met een datum in het volgende jaar (dan hoort het jaartal erbij); hersteld. Nagedraaid met de klok op 30 en 31 dec en 1 jan.

## 18ms — een week over de jaarwisseling (29 dec)

- Gevonden met de klok op 1 januari: de week van nu heette dan 28 dec – 3 jan '26, het oude jaar achter de laatste dag. Het jaartal staat er nu alleen als geen van de dagen in dit jaar valt, en is dan dat van de laatste dag.
- Test in DOM 5z49 (faalt op de vorige versie), twee mutaties erbij. In datumvormen.json was de fout in één van de 255 gevallen meegeschreven; alleen dat geval is aangepast. Nagedraaid met de klok op 1 en 4 januari.

## 18mt — de ontwerpstukken in de repo (29 dec)

- De ontwerpstukken stonden buiten de repo en zijn verloren gegaan. Ze staan nu in doen-ontwerp/: wat terug was in de oude stand, en opnieuw opgeschreven stap-d.md, stap-d2b.md, bouwplan.md en regeltabel-vervolg.md.
- regels-uit-tests.md: alle regels van de nieuwe sync uit de namen van de tests, gemaakt met maak-regels.py. Verwijzingen in de code naar regelcodes zijn daarin terug te vinden.

## 18mu — Ongedaan maken en Terugzetten, ook voor de nieuwe sync (29 dec)

- De proef met de huidige schermen op de nieuwe sync (doen-ontwerp/stap-d3-0.md) gaf twee dingen in het vertalen. Ongedaan maken na Selecteren › Afronden maakte van een herhalende een losse actie; nu draait het elke
  stap om (BZ10). Terugzetten van een item dat verwijderd werd terwijl het open stond, vergat wat er getypt was (BY13). Dat laatste speelde alleen in de nieuwe sync.
- In de gewone app: Ongedaan maken na Afronden zet nu ook belangrijk, vastgezet en uitgesteld terug.

## 18mv — de bron van de nieuwe sync (29 dec)

- Stap 1 van D3-1 deel 2 (doen-ontwerp/stap-d3-1.md): de module Bron van de nieuwe sync. Beginnen met een kopie van de gewone gegevens in één schrijfopdracht, de modellen voor de schermen geven, hun handelingen vertalen
  en bewaren. Nog niets gebruikt dit. Tests in bron-tests.cjs, ook op GitHub.
- Neemt een ander venster over terwijl er nog iets geschreven moest worden, dan doet het eerste venster dat daarna opnieuw; de toestelopslag meldde dat al, maar deed het niet opnieuw.

## 18mw — de proef: de app op de nieuwe opslag (29 dec)

- Stap 2 van D3-1 deel 2: met `?proef` in het adres draaien de schermen op de bron van de nieuwe sync, met een eigen opslag (doen-proef en doen-proef-sync) en een eigen seinkanaal. Er is nog geen knop naartoe.
- De gewone gegevens worden één keer gelezen om mee te beginnen en nooit geschreven; er gaat geen verzoek naar OneDrive. DOM 5zGQ bewaakt dat letter voor letter.
- Afmelden ruimt ook de opslag van de proef op.

## 18mx — de proef: de lastige momenten (29 dec)

- Stap 3 van D3-1 deel 2: twee vensters (aanraken neemt over, het andere volgt vanzelf), bewaren dat even mislukt, terug in beeld, een nieuwe dag, een open item dat elders verandert of weg gaat, en een gekozen map
  die elders verwijderd wordt. DOM 5zGR.
- Openen twee vensters de proef tegelijk voor het eerst, dan gaat het tweede verder met wat het eerste neerzette.

## 18my — de proef: opnieuw beginnen en de grote controle (29 dec)

- Stap 4 van D3-1 deel 2: de knop Opnieuw beginnen, een melding voor een map die niet op dit apparaat staat, alle schermtests in de proef (IN_PROEF=1) met een verklaring per afwijking, en de snelheid gemeten. De uitkomst
  staat in doen-ontwerp/stap-d3-1.md.

## 18mz — de bron met OneDrive eronder (29 dec)

- Stap 1 van D3-1 deel 3 (doen-ontwerp/stap-d3-2.md): bronNet in de module Bron. Het eerste apparaat zet zijn gegevens neer, een volgend doet mee; dat loopt op de achtergrond en gaat vanzelf verder na uitval. De proef
  gebruikt het nog niet. Tests in bronnet-tests.cjs, ook op GitHub.
- Compleet is een apparaat pas als de inhoud van het begin er staat, niet als het weet dat er een begin is. Wat wacht telt per item, ook als het al in een bestand zit dat nog weg moet.

## 18na — de proef met OneDrive (29 dec)

- Stap 2 van D3-1 deel 3: de proef gebruikt nu bronNet, in een eigen map op OneDrive (proef2) die alle apparaten delen. Het wolkje toont een vinkje, een getal of een streep, met een rode stip als er iets te doen is;
  Instellingen › Synchroniseren zegt in één blok wat er is, met hooguit één knop. Versturen na en de map op OneDrive staan niet in de proef.
- Van de gewone opslag schrijft de proef alleen de aanmelding, als het toegangsbewijs vernieuwd is.
- Onderweg gevonden: bij terugkomen las de proef de aanmelding uit het geheugen, waardoor Opnieuw aanmelden bleef staan; en een verlopen aanmelding gaf ook nog de melding van de gewone app. DOM 5zGS.

## 18nb — de proef: opnieuw beginnen op alle apparaten (29 dec)

- Stap 3, deel 1 van D3-1 deel 3: elke proef een eigen genummerde map op OneDrive; een ander apparaat merkt het hogere nummer en gaat vanzelf mee. Zonder verbinding, of als het begin halverwege wegvalt, gaat het later in
  dezelfde map verder. bronNet vraagt de map pas als het verkeer begint. DOM 5zGT.

## 18nc — de knop Proef openen (29 dec)

- Instellingen › Synchroniseren, onder Meelopen: Proef openen; in de proef staat daar Proef sluiten. De app opent opnieuw. Eerder dan bedoeld (vóór Herstellen en de grote controle), om met de echte OneDrive te proberen.

## 18nd — de proef: Herstellen (29 dec)

- Stap 3, deel 2 van D3-1 deel 3: Herstellen in het blok bij een verschil en onder Gegevens, met wat er stond te kopiëren; vanzelf herstel van een opslag die niet te lezen is; en een eigen melding als de gegevens op
  OneDrive ontbreken. Het verkeer kent nu herstel op verzoek, ook voor een toestel dat zelf in orde is; zonder basis op OneDrive verandert er dan niets. DOM 5zGU.

## 18ne — de proef ging niet open op een toestel met restjes van de testpagina's (29 dec)

- De losse testpagina van de OneDrive-proef liet een opslag met de naam doen-proef achter, met een andere indeling; de proef opende die. De opslag heet nu doen-proefapp en doen-proefapp-sync; de restjes gaan weg bij het
  openen en bij afmelden. DOM 5zGU.
- Meelopen: de eerste vergelijking na het aanzetten begon terwijl de vorige stap nog werd opgeslagen, sloeg dan over en kwam pas een minuut later. Nu meteen erna.

## 18nf — de proef: OneDrive vol, storing, aanmelden en afmelden (29 dec)

- Stap 3, deel 3 en 4 van D3-1 deel 3: OneDrive is vol als eigen melding; een storing krijgt pas na een dag de stip; aanmelden vanuit de proef komt terug in de proef; afmelden in de gewone app sluit een open proef. DOM 5zGV.

## 18ng — de grote controle van de proef (29 dec)

- D3-1 deel 3, stap 4: twee keer de echte app in de proef, dagen willekeurig gebruik met uitval (DOM 5zGW, apart te draaien of met de hele reeks). Uitkomst, snelheid en verbruik in doen-ontwerp/stap-d3-2.md.
- Hersteld: een nieuw apparaat dat de basis een tijd niet kon halen gaat nu vanzelf verder; een fout van de app zelf is te zien en staat in het logboek; mist er bij het begin een map, dan heet dat Geen verbinding.

## 18nh — de dertien punten van de kleine review (30 dec)

- Alle punten hersteld; de lijst staat in doen-ontwerp/stap-d3-2.md. In de gewone app verandert alleen het weghalen van een geweigerd toegangsbewijs: een nieuwere aanmelding of afmelding uit een ander venster blijft staan.
- De testpagina's van de OneDrive-proeven (proef.html, proefb.html tot en met proefe.html, met proef-b.js, proef-e.js en de twee maakscripts) zijn weg; ze staan in de geschiedenis van de repo.

## 18ni — het Archief in de proef, deel 1 (30 dec)

- In de proef heet Gedaan Archief, opent een tik altijd het leesvenster en is er alleen nog Terugzetten. In de gewone app verandert één ding: zet je iets terug in het leesvenster, dan opent het potlood daarna het
  bewerkscherm (het deed niets). DOM 5zGY.
- Snelheidsnorm van 500 losse rondes van 50 naar 75 ms: de meting lag op 50 tot 57 ms, ook bij de versie die al live stond, en was daardoor wisselend rood. De app is niet trager geworden.
- Een wisselvallige DOM-test (oude bewaarde standen, 5zEI) wacht nu tot de notitie op OneDrive staat voordat het tweede venster opent.

## 18nj — het Archief in de proef, deel 2: zoeken op map en lijst (30 dec)

- In het Archief zoeken `@map` en `=lijst` zoals op Lijsten, met de keuzes boven de balk (DOM 5zGZ). Lijsten en Archief gebruiken dezelfde code voor de keuzes, Tab en spatie. In de gewone app verandert niets.

## 18nk — de prullenbak in de proef (30 dec)

- Instellingen › Gegevens › Prullenbak: wat weggegooid is uit alle mappen, de laatste 90 dagen en met Ouder tonen de rest; een tik leest, Terugzetten zet het op zijn oude plek, met Ongedaan maken (DOM 5zH1, overzet-tests).
- De lijst komt uit de gegevens op het apparaat, pas bij het openen: 5 tot 15 ms bij 5000 items waarvan 2500 weg. In de gewone app verandert niets.

## 18nl — . en : in het zoekvak: het gekozen filter telt niet mee (30 dec)

- Gemeld: met Nu gekozen en `:` in het zoekvak bleef Nu meetellen; op zondag gaf dat niets. Nu bepaalt het teken de dag, zonder gekozen filter; de knop die oplicht telt wat je ziet, en de knoppen doen niets tot het vak
  leeg is. Dan staat het filter er weer. Ook in de gewone app (DOM 5zG6).

## 18nm — de knop voor alles in- of uitklappen (30 dec)

- Gevraagd voor het Archief en Lijsten: staat er iets open, dan klapt de knop alles in; pas als alles dicht is klapt hij uit. Het is één gedeelde knop, dus ook in Mappen, Instellingen en Welke lijst?
- Hersteld in Gedaan en Archief: met de vlag, herhaal of een zoekterm deden de koppen niets en was er geen knop. Ze klappen nu gewoon; iets anders zoeken begint weer met alles open, en na het zoeken staan de koppen zoals ze
  stonden. De knop in de titelbalk staat uit als er niets te klappen is.

## 18nn — het Archief in de proef, deel 4: de grote controle (30 dec)

- De grote controle (DOM 5zGW) gebruikt nu ook het Archief en de prullenbak. Hersteld wat hij vond: de prullenbak rekende met de stand van de laatste lezing, dus openen ging mis als de sync er net iets in gezet had (overzet-tests).

## 18nq — het bewerkscherm in de proef, deel 1: vanzelf bewaren (30 dec)

- In de proef bewaart het bewerkscherm zelf (na 0,8 s niet typen, uiterlijk na 3 s, na elke tik, bij sluiten en bij wegklikken); Opslaan en de vraag zijn weg, met onderin Ongedaan maken en daarna Opnieuw (DOM 5zH2).
- De bron kent `rustig`: tijdens het bewerken geen eigen verstuurronde per pauze in het typen (bronnet-tests). Bewaren kost 1 tot 1,5 ms, ook na 600 keer in een notitie van 10 kB.
- Opgeruimd: wat er anders is in het bewerkscherm rekent nu één functie uit (bewerkZets), voor de gewone app en de proef. In de gewone app verandert niets.
- Een fout in een ronde van de sync staat nu in het logboek, dezelfde één keer; eerder was hij nergens te zien (bronnet-tests). Gevonden doordat de testomgeving van de schermtests grote bestanden niet kon inpakken; dat kan hij nu ook.

## 18nr — de backup in de proef, deel 1: maken (30 dec)

- De proef wordt echt gebruikt en had geen backup. Lokale backup staat nu ook in de proef: één bestand met alles (ook het archief, de prullenbak en wat nog niet verstuurd is) en een CSV met alleen open en gevolgde acties en wat vastgezet is (bronnet-tests, DOM 5zH3).
- Het bestand wordt teruggelezen voor het opgeslagen wordt. In een eigen map wordt ook gekeken of het er goed op de schijf staat; dat laatste ook in de gewone app.
- Opnieuw beginnen is weg: het gooide op alle apparaten weg wat er in de proef gedaan was. Ontbreken de gegevens op OneDrive, dan biedt de app nu een backup aan.

## 18ns — de backup in de proef, deel 2: terugzetten (30 dec)

- Uit bestand terugzetten werkt in de proef, voor alle apparaten tegelijk. Eerst staat het nieuwe begin helemaal op OneDrive, dan pas stapt iemand over; wat er stond blijft op elk apparaat bewaard en is terug te zetten (DOM 5zGT).
- De grote controle zet nu halverwege, met uitval, een backup van de dag ervoor terug en vergelijkt daarna alles met de backup. De nagebootste OneDrive las ingepakte bestanden uit een venster verkeerd; hersteld.
- Fout uit deel 1: in een eigen map gold de CSV altijd als anders dan geschreven, omdat de browser het onzichtbare teken vooraan weglaat bij het teruglezen. Er kwam dan een tweede exemplaar in Downloads, met een onterechte melding.

## 18nt — de backup in de proef, deel 3: elke dag vanzelf (30 dec)

- Elke dag een backup op OneDrive, in één ingepakt bestand; 14 dagen, daarvoor 8 weken een per week, daarvoor een per maand tot een jaar (DOM 5zH4, doen-tests). Backups in Instellingen toont ze in de proef en zet ze terug.
- Uit bestand terugzetten leest ook een ingepakte backup, zoals ze op OneDrive staan.

## 18nu — zoeken met een plek, en zoeken in het Archief (30 dec)

- Het gevonden woord is nu ook geel na `@map` en `=lijst`, en in wat je opent na `@`, `=` en `/` (DOM 5zGJ).
- `=lijst` of `@map` zonder zoekwoord toont ook het blok Archief (in de gewone app Gedaan / Archief), ingeklapt. Een lijst met alleen iets in het Archief gaf eerst Niets gevonden.
- Zoeken in het Archief: map en lijst in de kop, zoals op Lijsten, in plaats van de periode (DOM 5zGZ).
- De knop Herstellen heet nu Herstel dit apparaat: hij raakt alleen dit apparaat, anders dan een backup terugzetten.

## 18nv — toevoegen terwijl de opslag niet te lezen is (30 dec)

- Zonder verbinding ging dat verloren als je de app sloot, en het invoervak werd leeg alsof het gelukt was. Het staat nu op een tweede plek tot het in de gegevens zit, en je ziet hoeveel er wacht (DOM 5zH5). Lukt ook dat niet, dan een melding met Kopiëren.
- Zolang niet alles er is staat er niet meer dat er geen acties of notities zijn.
- Fout gevonden: herstelde het ene venster de opslag, dan bleef een tweede venster leeg tot herladen.

## 18nw — andere versie van een tekst (30 dec)

- Typten twee apparaten in dezelfde naam, notitie of link zonder van elkaar te weten, dan gold de laatste en was de andere nergens te zien (hij bestond nog wel). Nu een oranje teken in de lijst en een balk onder het veld; een tik toont de andere tekst met geel wat er anders is, en de keuzes Onder mijn tekst zetten (alleen notitie), Deze gebruiken en Weggooien (DOM 5zH6).
- Kiezen kan met Ongedaan maken terug: de andere versie is pas echt weg als het item dichtgaat. Daarvoor houdt een tekstwijziging hem vast (houd in de vertaler).
- Nog niet bij mappen, lijsten en gedane items.

## 18nx — zoeken in het Archief: de lijst in de regel (30 dec)

- In de proef staat bij zoeken de lijst achter de datumregel, zoals op Lijsten, in plaats van een kop per map en lijst (18nu); ook in het blok Archief op Lijsten. De koppen zijn weer de periodes, en in alle mappen de map (DOM 5zGZ).

## 18ny — de kop en de datumregel van het bewerkscherm (30 dec)

- In de proef: geen onderbalk meer. Bovenin terug, ongedaan maken, pin, volgen, gedaan en een menu met Belangrijk, Onbelangrijk, inbox, omzetten en Weggooien, elk met icoon. Ongedaan maken neemt nu ook de pin en de prioriteit mee (DOM 5zH7).
- De datum op één regel: links de soort met een menu (dezelfde soort nog eens is terug naar nu), rechts herhalen. Zonder datum blijft de regel staan. Te smal: eerst valt de weekdag weg, niet meteen de hele datum.
- Een notitie heeft geen volgen, gedaan of uitstellen meer, ook niet bij vegen, in de menu's en in het Archief; hij gaat naar het Archief. Stond een vlag of uitstel er al op, dan kan het eraf.
- Een hokje aantikken in de leesstand werd pas bij het sluiten bewaard; nu vanzelf.
- Hokjes van een vinklijstje zijn in de proef ook in het leesvenster van het Archief aan te tikken; het item blijft gedaan.

## 18nz — de grote controle typt nu ook, met twee of drie apparaten (31 dec)

- De grote controle (DOM 5zGW) laat de apparaten ook in hetzelfde item typen, met uitval, sluiten midden in het typen en het kiezen uit andere versies: elk bewaard woord staat daarna nog in de tekst of in een andere versie. Met APPARATEN=3 doen er drie mee. Tegenproef: zonder andere versies is hij meteen rood.
- De bevindingen van de tweede volledige review staan in doen-ontwerp/review10-proef-20261231.md.

## 18oa — de knoppenbalk van de datum terug, en vier fouten uit de review (31 dec)

- In de proef staat de knoppenbalk met de periode en herhalen er weer, zoals in de gewone app; de datumregel met het menu (18ny) is weg.
- Toevoegen of wijzigen terwijl de opslag nog niet open is, of al los omdat het venster zo herlaadt, ging verloren. Nu wacht het in het geheugen of op de tweede plek (DOM 5zH8).
- Een te lange naam, notitie of link werd stil niet bewaard. Nu staat het onder het veld; bij het sluiten of toevoegen komt er een melding met de tekst om te kopiëren. Een te lange naam geeft geen item zonder naam meer.
- Ging een apparaat mee met een teruggezette backup en mislukte de eigen backup, dan was weg wat nog niet verstuurd was. Nu blijft de leesbare tekst staan; lukt ook die niet, dan gaat het apparaat niet mee.
- Zetten twee apparaten tegelijk een backup terug, dan gooide de verliezer de map van de winnaar weg. Nu blijft die staan en gaat de verliezer erin mee.

## 18ob — de overstap: de app opent met de nieuwe sync (31 dec)

- Zonder iets in het adres opent nu de nieuwe sync, met dezelfde opslag en dezelfde map op OneDrive als de proef. De oude app is er nog met `?oud`, als weg terug; daar staat een knop Nieuwe app openen. `?proef` blijft werken en geeft ook de nieuwe.
- De gegevens van de oude app worden nooit meer het begin: staat er op OneDrive niets, dan zegt de app dat. Alleen voor de tests bestaat dat begin nog (tests/oud-begin.js). De keuzes van het apparaat gaan nog wel één keer mee.
- Aanmelden kan nu ook op een apparaat waar de oude app nooit was (de opslag voor de aanmelding ontbrak daar), en na twintig uur gaat de app bij het openen zelf even langs Microsoft. In de proef liet hij dat aan de gewone app over; zonder dit was je na een dag afgemeld.
- Afmelden: eerst nog versturen wat er wacht. Lukt dat niet, dan zegt de app hoeveel er verloren gaat, met Wachten of Toch afmelden. Daarna is alles van het apparaat, ook in de andere vensters en wat de oude app bewaarde.
- In de titelbalk alleen het wolkje, zonder Proef. Het commentaar spreekt van de nieuwe en de oude app.
- Tests: DOM 5zH9; de tests van de oude app openen met `?oud`.

## 18oc — herhalen in twee rijen (31 dec)

- De herhaalrij heeft dezelfde indeling als de rij met perioden: vijf perioden en rechts, onder Herh., de schakelaar Na afr. De derde rij met Vast schema en Na afronden is weg. De regel met uitleg staat er nog boven.
- Herhalen na afronden heeft een eigen icoon, het herhaalicoon met een plusje: in de lijst en in het leesvenster. Het leesvenster zegt nu ook "na afronden"; daar stond het als een vast schema (DOM 5zGI).
- Fout gevonden: na afronden weer uitzetten werd niet bewaard (ook in de oude app).

## 18od — wat de review van de overstap vond (31 dec)

- Schermen kunnen de sync niet raken: alles wat de sync laat weten gaat door één afscherming (proefScherm), en een fout daarin staat in het logboek. Eerst was hij opgevangen, maar nergens te zien (DOM 5zI1).
- De records die de schermen krijgen zijn bevroren; wijzigen gaat alleen met een handeling. Een test bewaakt welke functies van proefBron de schermen gebruiken.
- Wat nog wacht wordt eerst gedaan en dan pas getekend, in één keer.
- Stil opnieuw aanmelden wacht als er in een ander tekstvak iets staat. Na afmelden is de aanmelding ook uit het geheugen weg.
- Commentaar nagelopen: twaalf plekken over de nieuwe sync klopten niet meer. ARCHITECTUUR.md beschrijft nu de nieuwe sync en de grens met de schermen.

## 18oe — de tests in de browser, en de regel met de OneDrive-map terug (31 dec)

- De testrun op GitHub was na de overstap rood: de tests van de opmaak, de prestaties en de toegankelijkheid openden de app zonder `?oud` en zetten daar gegevens van de oude app in. Zij openen nu de oude app. Een test van de opmaak verwachtte nog de derde herhaalrij (18oc). Aan de app zelf lag het niet.
- Instellingen › Synchroniseren noemt weer de map op OneDrive (DOM 5zH9). De naam wordt per apparaat één keer gevraagd.

## 18of — Afronden en volgen laat het bewerkscherm open (31 dec)

- De vlag rondt meteen af en zet volgen aan, en het scherm blijft staan: dan kun je opschrijven waar je op wacht. Vlag en rondje zijn dan gevuld; een tik op de vlag zet volgen uit, een tik op het rondje zet het item weer open. Ongedaan maken neemt het mee (DOM 5zH2).
- Een herhalende gaat wel terug naar de lijst: het scherm zou dan de volgende keer tonen.

## 18og — een stip in het herhaalicoon (31 dec)

- Herhalen na afronden heeft een stip in het herhaalicoon in plaats van een plusje: rustiger, en even groot als het gewone icoon.

## 18oh — de schermtests op de nieuwe app (31 dec, loopt)

- De schermtests draaien op de nieuwe app; `tests/oude-delen.cjs` noemt de delen die nog op de oude draaien. `APPMODUS=nieuw` of `oud` kiest de app met de hand.
- Zeven delen omgezet (namen en menu's van het Archief). Het deel dat een map uit het geheugen haalde (5zAH, laatste stap) is vervallen: in de nieuwe app staat elke map op het apparaat.

## 18oi — drie reparaties in het Archief en het leesvenster (31 dec, versie 135296F-007)

- Het filter Herhaal in het Archief miste items uit de oude app en keren waarvan de herhalende weg is: `herhaalde` telt nu mee (DOM 5zAM, 5zE9, 5zEA).
- Een gedane keer terugzetten geeft een losse actie. Je springt daar nu naartoe, en het potlood in het leesvenster opent hem; eerst was dat de herhalende (DOM 5z83).
- Terugzetten in het leesvenster aan en weer uit liet de losse actie staan naast de gedane keer. Bij Selecteren › Terugzetten met Ongedaan maken ging het om dezelfde code. De losse actie gaat nu weg (DOM 5z83).
- Het leesvenster van een map noemt geen bestand meer (DOM 5zCF).
- Zes testdelen extra op de nieuwe app.

## 18oj — de schermtests omgezet (31 dec)

- Alle schermtests die in de nieuwe app iets betekenen, draaien daar nu op. In `tests/oude-delen.cjs` staan alleen nog delen over de oude sync, Opslaan met een vraag en het aparte archief; die gaan weg met de oude app. Uit omgezette delen is weggehaald wat alleen over de oude app ging.
- `bewerkKies` (hulp-dom) kiest iets uit het menu van het bewerkscherm.
- Vastgelegd zoals het nu werkt: een andere map kiezen en dan terug naar de eerste geeft het item zonder lijst (de map verandert meteen; ongedaan maken zet ook de lijst terug); herladen met een open bewerkscherm bewaart eerst.

## 18ok — browsertests op de nieuwe app, en twee foutjes in de kop van het bewerkscherm (31 dec, versie 135296F-008)

- De tests van opmaak, snelheid en toegankelijkheid openen de nieuwe app, met een nagebootste OneDrive (`NIEUW` en `VERSTUURD` in pw_hulp.py). Met 27.000 items kost een wijziging evenveel als met 2500, zolang er weinig wacht. Zoeken in alle mappen is bij 25.000 gedane items 2 tot 4 keer zo traag als in de oude app; de grenzen zijn daarop gezet.
- Donker: de vastgezette punaise en de puntjes van het menu in het bewerkscherm hebben de lichte accentkleur (test-opmaak).
- Smal scherm (320 px): tijdens het typen in de notitie viel het menu buiten beeld; nu maakt ongedaan maken plaats (test-opmaak).
- De grote controle (DOM 5zGW) maakt elke dag zeker één nieuw item: door toeval waren het er op GitHub te weinig en was de testrun rood.

## 18ol — zoeken geeft overal hetzelfde resultaat (31 dec, versie 135296F-009)

- Lijsten en het Archief hadden elk hun eigen resultaat bij zoeken. Nu dezelfde koppen (Open, Volgen, Overig, Prullenbak), die allemaal klappen, met alles klappen op de bovenste. Zoeken op Lijsten vindt nu ook wat in de prullenbak zit, zoeken in het Archief ook wat nog open staat.
- In alle mappen zoeken: Volgen en Overig van alle mappen samen, met de map in de regel; eerst stond er per map een eigen blok.
- Tijdens zoeken in het Archief geen kopjes per periode of per lijst meer.
- De prullenbak wordt pas bij zoeken gelezen, en opnieuw als er iets verandert. DOM 5zHA.

## 18om — de gekozen map bleef weg na opnieuw ophalen (31 dec, versie 135296F-009)

- Haalde een apparaat alles opnieuw op, dan stond het daarna op Map? in plaats van op de gekozen map. De bron zei dat alles er was voordat de gegevens gelezen waren; het scherm vond de map dan nog niet. Nu eerst lezen, dan zeggen. DOM 5zHB.

## 18on — de prioriteit in het naamveld (31 dec, versie 135296F-009)

- De filterknoppen blijven bij zoeken zoals ze waren, op Lijsten en in het Archief (een proef zonder knoppen is teruggedraaid).
- Bewerkscherm: Belangrijk of Onbelangrijk uit het menu was nergens te zien. Het teken staat nu rechts in het naamveld (DOM 5zH7).

## 18oo — gelijke namen, vastzetten in het menu, en een ander icoon voor na afronden (31 dec, versie 135296F-009)

- Open items mogen dezelfde naam hebben (elke week hetzelfde overleg). Inbox en + openden eerst het bestaande item; nu maken ze een nieuw. Enter met de hele naam maakt er ook een, met Ongedaan maken; een deel van de naam opent nog steeds het bovenste resultaat. Bij gelijke namen staat onder de naam het teken van de twee blaadjes, tenzij het item een eigen datum heeft. DOM 5zHC.
- Bewerkscherm: de punaise is uit de kop; Vastzetten staat in het menu en de punaise is te zien in het naamveld, naast de prioriteit (DOM 5zH7).
- Herhalen na afronden: de stip in het herhaalicoon is vervangen door een eigen icoon, een rechte pijl met een vinkje erboven.
- Verplaatsen naar een map waar de naam al staat zet geen herkomst meer achter de naam (DOM 5zHC).

## 18op — drie kleine dingen na 009 (1 jan, versie 1354C15-001)

- Gelijke namen: minder ruimte tussen het oranje teken en de lijst (test-opmaak).
- Archief: de maanden onder een jaar springen niet meer in (test-opmaak).
- Zoeken in het Archief: dezelfde volgorde als op Lijsten, met Open bovenaan (dicht) en Prullenbak onderaan (DOM 5zHA).
- Gelijke namen: staat de lijst achter het teken, dan een punt ertussen (test-opmaak).
- Zoekresultaat: de vlag staat ook in de regels onder de kop Volgen (DOM 5zHA).
- De opmaaktest van de afgekapte lijstnaam gebruikte een lijst die er al was, en slaagde alleen bij een lange datum; hij heeft nu een eigen lijst.
- Van Lijsten naar het Archief en terug gaat de zoekterm mee (DOM 5zHA).
- Archief: bij zoeken wisselt de tweede tik op het doosje de indeling niet meer (er was niets van te zien) (DOM 5zHA).
- Notitie: `[` en een spatie aan het begin van een regel wordt een open hokje; backspace zet terug (DOM 5zFF, test-opmaak met echte toetsen).

## 18oq — de treffer in beeld bij zoeken, en het icoon voor na afronden als vierkant (1 jan, versie 1354C15-002)
- Gevraagd: bij zoeken het stuk tekst laten zien waar de zoekterm staat; dat gebeurde niet bij regels uit het Archief en niet als de term achterin een lange naam stond.
- Een regel uit het Archief of de prullenbak toont nu ook het stukje notitie met de treffer (DOM 5zHA). Staat de treffer verder dan 24 tekens in de regel, dan begint het stukje kort ervoor (kerntest).
- Een lange naam: na het tekenen wordt gemeten of de treffer achter de "…" valt; dan begint de naam met "…" en een paar woorden ervoor, of zonder die woorden als het dan nog niet past (test-opmaak). Gemeten met 50 regels die allemaal ingekort worden: ruim 4 ms per keer tekenen erbij; zonder inkorten alleen het meten.
- De prestatietest liet zien dat meten direct na het tekenen het typen trager maakte (zoeken "bel" van 29 naar ruim 80 ms): het meten wacht nu tot vlak voor het tonen, als de browser de lijst toch opmaakt.
- Herhalen na afronden: de twee pijlen van herhalen als vierkant met afgeronde hoeken, in plaats van de rechte pijl met het vinkje (DOM 5zGI).
- De test van terugzetten uit een bestand verwachtte een datum zonder jaar en faalde sinds de jaarwisseling; hij is goed met en zonder jaar.

## 18or — een vinkje in een notitie met een tag vinkte de verkeerde regel af (1 jan, versie 1354C15-003)
- Gevonden in de diepe review (twee onafhankelijke lezers, elk met proefscripts): notitie "[ ] melk / [x] brood / [ ] kaas / #winkel". In het leesvenster en in de lijst hadden melk en kaas geen hokje, en een tik op het hokje van brood vinkte melk af.
- Oorzaak: bij het weghalen van de tags uit de getoonde tekst gingen ook lege haakjes weg, dus ook het lege hokje "[ ]". Het hokje telde daarna in de getoonde tekst, het wisselen in de echte notitie.
- Nu gaan alleen haakjes en aanhalingstekens weg die om een tag stonden. En een tik geeft de tekst van zijn regel mee: gewisseld wordt de zoveelste vinkregel met die tekst, zoals de sync een vakje ook kent (de regel en de hoeveelste); staat de tekst er niet meer, dan niets. Kerntest en DOM 5zFF.

## 18os — Opslaan in een venster overschreef wat intussen van elders kwam (1 jan, versie 1354C15-004)
- Gevonden in de diepe review, met proef: het venster van een gedaan item staat open, op een ander apparaat wordt de notitie aangevuld, hier alleen de naam gewijzigd en Opslaan: de aanvulling was weg, zonder melding. Bij het bewerken van een map zat hetzelfde.
- Oorzaak: Opslaan vergeleek alle velden van het venster met de stand van nu en stuurde elk verschil, dus ook velden die je niet aanraakte.
- Nu onthoudt het venster wat er bij het openen stond en stuurt Opslaan alleen wat daarna veranderd is, met die oude waarde erbij (eigenZets in Bouwstenen). Raakten beide kanten hetzelfde veld, dan blijft de tekst van elders als andere versie. Een lijst bewerken deed het al goed; daar staat nu ook een test bij. DOM 5zHD.

## 18ot — sluiten met een naam of link die niet kan (1 jan, versie 1354C15-005)
- Gevonden in de diepe review, met proef: een link zonder https plakken (of een naam die met # begint) en binnen 0,8 seconde sluiten: de fout onder het veld was er nog niet, en het getypte was weg zonder melding.
- Nu komt bij het sluiten dezelfde melding als bij een te lange tekst, met Kopiëren ("Een naam of link kan zo niet en is niet bewaard."). Een lege naam zegt niets: de vorige blijft. DOM 5zH8.

## 18ou — vijf kleine fouten uit de diepe review (1 jan, versie 1354C15-006)
- Het mapscherm bleef achter als er iets binnenkwam terwijl er een venster boven open stond (oude naam, een item dat al weg was): het tekent nu alsnog bij het sluiten van dat venster.
- Afvinken en binnen anderhalve tel weggooien (of verplaatsen) van een actie: het afvinken ging toch door, met een gedane keer in het Archief. Nu wordt er dan niets meer afgevinkt. Ook een tik op Afronden voor een item dat intussen weg is doet niets.
- De teller van Ooit en van Alleen notities telde een notitie in Nieuw mee, terwijl die er niet onder staat.
- Van Week naar Maand, Kwartaal of Jaar: valt vandaag in de periode, dan telt vandaag. Op 1 januari 2027 gaf "deze week" (week 53 van 2026) december en 2026, meteen te laat. Kerntest.
- Map verwijderen: de vraag noemt nu ook wat uit het Archief meegaat naar Map?.
- DOM 5zHE.

## 18ov — samengestelde emoji blijven heel (1 jan, versie 1354C15-007)
- Gevonden in de diepe review: een gezin, de regenboogvlag of een beroep viel na bewaren uit elkaar in losse emoji, doordat het lijmteken (U+200D) als onzichtbaar teken werd weggehaald.
- Het lijmteken blijft nu staan tussen twee emoji; overal elders gaat het nog weg. De sync nam zo'n naam al aan (kerntest erbij), dus een apparaat met een oudere versie leest hem gewoon.

## 18ow — het tabblad sluiten vlak na typen (1 jan, versie 1354C15-008)
- Vermoeden uit de diepe review (niet na te bootsen: een nagemaakte browser sluit niet echt): sluit je op de laptop het tabblad binnen een paar seconden na typen, dan kan het wegschrijven naar het toestel te laat komen.
- Nu biedt de app bij het sluiten eerst aan wat er getypt is, en vraagt de browser "Pagina verlaten?" zolang er nog iets naar het toestel onderweg is (geteld van een handeling tot de bron zegt dat alles bewaard is). Dat geldt voor elke wijziging, niet alleen het bewerkscherm. Staat alles er, dan sluit het gewoon. DOM 5zHF (getest tot "de vraag komt", niet tot "de tekst is gered").

## 18ox — terugzetten zei "lukte niet" terwijl de stand er stond (1 jan, versie 1354C15-009)
- Gevonden in de diepe review (eerste helft met proef): raakt bij terugzetten het antwoord op de laatste schrijfactie zoek, dan stond de nieuwe stand compleet op OneDrive, maar zei de app "Terugzetten lukte niet. Er is niets veranderd." Het opruimen daarna werd niet nagekeken; bleef de stand staan, dan stapten de apparaten later alsnog stil over.
- Nu volgt na een hapering één tweede poging: die maakt het af, of ziet dat het er al staat (dan is het gelukt). Lukt het echt niet, dan wordt opgeruimd en nagekeken of dat lukte; zo niet, dan zegt de app dat het niet zeker is en gaat hij meteen na of de stand er staat (dan gaat dit apparaat mee). Eerst geprobeerd in het verkeer zelf na te kijken; dat kan daar niet direct na een storing (het wacht dan), dus de tweede poging zit bij het terugzetten. DOM 5zGT.

## 18oy — een wijziging die een oudere versie niet kent valt niet meer stil weg (1 jan, versie 1354C15-00A)
- Gevonden in de diepe review, met proef: krijgt een bestaand veld in een nieuwe versie een nieuwe geldige waarde zonder dat de regelversie omhoog gaat, dan laat een apparaat met de oudere versie die ene handeling vervallen, telt het bestand als gelezen en meldt niets. De waarde komt daar nooit meer.
- Een test pint de regels voor geldige waarden nu vast aan de regelversie (sync-tests: een afdruk van dat deel van de kern). Wie de regels wijzigt, ziet de test falen en moet beslissen of SYNC_REGELVERSIE omhoog moet. De test uit het plan die dit beloofde, bestond niet.
- Vangnet: het toestel telt wat het uit andermans bestanden liet vervallen (toestelOpgehaald geeft `vervallen`; ook in de referentie), het verkeer geeft dat door, en de app zet het in het logboek en toont "Een wijziging van een ander apparaat is hier niet te lezen." met de knop Werk de app bij. Er loopt niets vast: het bestand telt nog steeds als gelezen. Opslagtest en DOM 5zHF; de schakel tussen verkeer en melding is niet van begin tot eind getest.

## 18oz — de dagbackup op OneDrive wacht op een verse ophaalronde (1 jan, versie 1354C15-00B)
- Vermoeden uit de diepe review: stond de app een nacht open zonder net, dan maakte hij bij terugkomst van het net meteen de backup van de dag, voor hij had opgehaald wat een ander apparaat intussen deed. Er komt één backup per dag, dus die dag miste de backup dat werk.
- Nu alleen als de laatste ophaalronde hooguit tien minuten oud is; na de ronde komt de backup vanzelf (proefSync roept hem aan). DOM 5zH4.

## 18p0 — de sync beschermd tegen schermwijzigingen (1 jan, versie 1354C15-00C)
- Uit de diepe review: vijf plekken waar een schermwijziging de sync kon breken. Er komen veel schermwijzigingen aan, dus elk krijgt een slot met een test.
- Naar de achtergrond terwijl het bewerkscherm open is: de bron seint nu zelf wat stil klaarstond. Eerst hing dat aan de volgorde van twee luisteraars (bronnet-test).
- Een veld of handeling die de sync niet kent: onthouden in een lijst (testhaak onbekend); elke DOM-reeks eindigt met de controle dat die leeg is.
- Starten: de vaste schermdelen klaarzetten staat in proefSchermKlaar, slaat over wat ontbreekt, en een fout daar houdt het openen van de gegevens niet tegen (dat laatste is niet getest: het openen is in de testopzet niet los te herhalen).
- Typen: ook een open venster met invoervelden telt (een map, lijst of gedaan item bewerken), zodat het apparaat dan niet overstapt na een teruggezette backup.
- Een fout in het tekenen laat nagaan en de dagbackup niet meer wegvallen.
- DOM 5zHG. Het overzicht staat in ARCHITECTUUR.md onder De schermen en de sync.

## 18p1 — tabblad sluiten: de telling ging over de vorige wijziging (1 jan, versie 1354C15-00D)
- Eigen fout in 18ow: de app vroeg de bron of alles bewaard was vóór hij de handeling aanbood. Het antwoord ging dus over wat er daarvoor al stond, en de vraag "Pagina verlaten?" kon verdwijnen voor de laatste wijziging op het toestel stond. Nu wordt het na de handeling gevraagd. DOM 5zHF.
- De test met dagen willekeurig gebruik (5zGW) faalde op GitHub met "getypte woorden kwijt" en was lokaal in achttien runs niet na te bootsen. Hij zet bij een fout nu de tekst, de andere versies en de laatste 250 stappen in de uitvoer.

## 18p2 — bewerkscherm: lijntje onder Vastzetten, de punaise boven de prioriteit (1 jan, versie 1354C15-00E)
- Gevraagd: in het menu van het bewerkscherm een lijntje onder Vastzetten, en in het naamveld de punaise boven het teken voor belangrijk of onbelangrijk (zoals in de lijst) in plaats van ernaast. DOM 5zH7 en test-opmaak.

## 18p3 — de oude sync eruit (1 jan, versie 1354C15-00F)
- Gevraagd: zo snel mogelijk opschonen. Weg uit de app: de oude sync (de ronde, de wachtrij, botsingen, de dagbackup), Meelopen, het lezen en schrijven van de oude bestanden, het omrekenen naar records, het klad, de oude backups, het Opslaan-scherm van het bewerkscherm en de schakelaar tussen oude en nieuwe app. De app is daarmee ruim 4.600 regels korter.
- Wat de app vandaag doet is gelijk gebleven: alles van 18oq tot en met 18p2 zit erin. Waar de app vroeg "oude of nieuwe app?" staat nu alleen nog wat de nieuwe deed (dezelfde naam mag vaker, verplaatsen laat de naam staan).
- Tests: de oude leescode staat alleen nog in `tests/oud-bestand.js` (voor de vergelijking met de oude kern). Weg zijn meeloop-tests, meeloper-tests, samen-tests, test-kruis, test-sw-bijwerken en de testdelen en mutaties van wat er niet meer is.
- Nog niet gedaan: de namen met "proef" hernoemen, de gegevens in OneDrive uit de submap halen en de knop OneDrive opruimen.

## 18p4 — Instellingen: het blok Bewaren weg (1 jan, versie 1354C15-010)
- Gevraagd: waarom heeft de kop Bewaren geen telefoontje? Het blok had vroeger ook instellingen voor alle apparaten; sinds de oude sync weg is stond er alleen nog het logboek in. Het blok is weg; de keuze staat nu als "Logboek bewaren" onder Gegevens, direct onder Logboek, met het telefoontje. DOM 5zCO.

## 18p5 — opschonen: de namen met proef hernoemd (1 jan, versie 1354C15-011)
- In de code heten de functies en vaste waarden van de sync op het scherm nu sync… in plaats van proef…; de module heet Koppeling. Het gedrag is gelijk; de tests zijn mee hernoemd.
- Niet hernoemd: de namen waaronder iets bewaard staat (op het apparaat, de aanmelding, het bestand op OneDrive). Die houden het woord proef, anders zijn bestaande gegevens en de aanmelding onvindbaar.

## 18p6 — schoon beginnen: nette namen overal, OneDrive opruimen (1 jan, versie 1354C15-012)
- Gevraagd: het woord proef moet echt overal weg, ook uit wat bewaard staat, en helemaal schoon beginnen vanuit een lokale backup (idee van de gebruiker, eenvoudiger dan verplaatsen).
- OneDrive: alles staat nu in de map `gegevens` van de app-map (`stand1`, `stand2`, `backups`); de oude plek `v2` wordt niet meer gelezen. De telling van de standen begint opnieuw.
- Apparaat: één opslag `doen` (keuzes, aanmelding, logboek) en `doen-gegevens` (de sync). Bij het eerste openen gaan de keuzes en het logboek uit de vorige opslag mee, de gegevens niet. De vorige opslag blijft staan tot `v2` van OneDrive weg is.
- Nieuw: de regel OneDrive opruimen onder Gegevens, alleen zichtbaar als er iets naast `gegevens` staat; na de vraag gaat dat weg.
- Bug gevonden bij het testen: een apparaat dat leeg stond te wachten ("Nog geen gegevens") ging nooit mee als er elders een backup werd teruggezet. Hersteld: ook een wachtend apparaat kijkt nu of er een nieuwere stand is.
- De overgangscode (blok Opslag verhuizen, met de vorige namen erin) kan weg als elk apparaat over is. DOM 5zHH.

## 18p7 — de overgang eruit: het woord proef nergens meer (1 jan, versie 1354C15-013)
- Beide apparaten zijn over (012) en OneDrive is opgeruimd, dus het overgangsblok Opslag verhuizen is weg, met de vorige namen erin. De sleutel die bijhield dat de overstap gedaan was wordt bij het openen weggehaald.
- Het woord staat ook niet meer in de tests en de mutaties (namen, teksten en hulpfuncties hernoemd). Alleen dit bouwlog en de oude ontwerpnotities noemen het nog: dat is geschiedenis.

## 18p8 — drie kleine dingen: Archief-filters bij zoeken, Alt+Enter, ster bij favorieten (1 jan, versie 1354C15-014)
- Archief: tijdens zoeken doet de filterbalk niet mee, zoals op Lijsten: geen knop aan, de aantallen blijven. Zonder zoekterm werken de filters gewoon. Het werkt nu precies zoals op Lijsten: je zoekt in alles, en een tik op een filter zoekt alleen daarbinnen (nog een tik: weer alles); het gekozen filter zelf verandert daar niet van. Eerder deed het gekozen filter stil mee met het zoeken. De tekens & en > in het zoekvak blijven werken.
- Alt+Enter in het zoekvak van Lijsten en in een map: zoals Ctrl+Enter (toevoegen en meteen het bewerkscherm), maar een notitie. Staat in het overzicht van de toetsen.
- In de keuzes bij @ en = staat een ster achter een favoriete map of lijst. DOM 5zHI.

## 18p9 — uit de nachtreview: OneDrive opruimen veilig, selecteren tijdens zoeken (2 jan, versie 1354C16-001)
- De nachtreview (twee onafhankelijke reviewers, bevindingen in de ontwerpnotities) vond dat OneDrive opruimen de map met de gegevens als oud bestand zou zien als hij anders gespeld is (bijvoorbeeld met een hoofdletter); OneDrive let bij namen niet op hoofdletters. De app vergelijkt nu zonder hoofdletters, en het weggooien slaat die map hoe dan ook over. DOM 5zHH.
- Archief, fout uit 18p8 (niet live geweest): selecteren tijdens zoeken keek naar het filter van vóór het zoeken. Met Volgen gekozen ontbraken Verwijderen en Ouder dan. Nu volgt het wat er tijdens het zoeken geldt. DOM 5zHI.

## 18pa — uit de nachtreview: inspringen bewaard, focus op de inklapkop, Alt+O weg (2 jan, versie 1354C16-002)
- Inspringen in een notitie ging verloren bij bewaren (sinds 17 dec): het opschonen haalde de spaties vóór het lijstteken weg. Die blijven nu, op hele niveaus en niet dieper dan drie. De test keek alleen naar het tekstvak; hij kijkt nu ook naar wat bewaard is en naar het scherm na opnieuw openen. DOM 5zFV.
- Enter of spatie op een inklapkop (Lijsten, Archief): de focus was daarna weg. Hij blijft nu op de kop. DOM 5zHI.
- Het overzicht van de toetsen noemde Alt+O (sorteren); die toets bestaat niet meer. Weg uit het overzicht.

## 18pb — uit de nachtreview: Hier beginnen, de kopie blijft, schermlezer (2 jan, versie 1354C16-003)
- Een apparaat dat aangemeld is op een lege OneDrive kwam zonder backupbestand nooit op gang (Nog geen gegevens, de wijzigingen bleven wachten). De knop heet in die toestand nu Hier beginnen: na de vraag wordt wat op dit apparaat staat de eerste stand, langs dezelfde weg als terugzetten. DOM 5zHJ.
- Een apparaat dat leeg stond te wachten en meeging in een nieuwe stand, overschreef de kopie "van vóór het terugzetten" met een lege. Staat er niets, dan wordt er geen kopie gemaakt en blijft de eerdere staan. Tijdens het eigen terugzetten kijkt de app niet tussendoor naar nieuwere standen.
- Tests erbij voor wat de review ongedekt vond: een mislukt tweede blad van de maplijst (geen halve lijst), wat bij het overstappen op het apparaat blijft, opruimen zonder verbinding.
- Schermlezer: het zoekvak met het keuzelijstje heeft de rol van keuzelijst; de filters in het Archief zijn tijdens zoeken knoppen die aan of uit staan. Een https-adres dat niet klopt krijgt "Dit adres klopt niet." DOM 5zHI.

## 18pc — uit de nachtreview: opruimronde (2 jan, versie 1354C16-004)
- Weg uit de app: 19 meldingsnamen die niets meer gebruikte, het kenmerk van de browser dat wel gemaakt maar nergens gelezen werd (de sleutel gaat bij het openen uit de opslag), resten in het verwijderen van een map (een teller die altijd 0 was, een lijst die niemand las, het wijzigen van de modellen van de sync vanuit het scherm), een stukje opmaak zonder element.
- Commentaar dat nog de oude app, het sorteren of het bewerkscherm met Opslaan beschreef is bijgewerkt (een dertigtal plekken). De melding bij een bestand dat geen backup is zegt nu "van Doen".
- Tests: vier controles die niet konden falen zijn echt gemaakt of weggehaald (voorrang van ||, een veld dat niet meer bestond, twee die ook slaagden als het onderdeel ontbrak); een dubbele controle in 5zH9 is enkel. De bewaking van de grens tussen schermen en sync kijkt nu ook in de code buiten de modules (het blok Zoeken) en naar elke naam van een rij; nagegaan met een opzettelijk lek.
- ARCHITECTUUR.md en ontwerp.md: de hoofdstukken over gegevens, synchroniseren en backups beschrijven nu de sync zoals hij is; bovenaan §5 staat wat daar nog verouderd is.
- Bewust niet gedaan: de onbereikbare code rond losse archiefregels (in de schermen, de kern en Vertalen) met zijn tests en mutaties. Dat is een eigen, grotere stap.

## 18pd — opruimen: de schermen kennen geen losse archiefregels meer (2 jan, versie 1354C16-005)
- Het Archief toont alleen gedane items; losse archiefregels bestaan sinds de nieuwe sync niet meer. Uit de schermen is weg wat alleen voor zo'n regel gold: Opnieuw (in het venster, het menu, bij vegen en bij selecteren), het bewerken en verplaatsen van een regel, het weggooien ervan, en de regel die met een verplaatst item meeging. Ruim 130 regels code, met 26 controles die alleen die code raakten.
- Gedrag is gelijk gebleven: de reeksen van het Archief en de lijsten waren groen vóór er één test was aangepast.
- Nog niet gedaan: dezelfde resten in de oude kern (archiveren na een bewaartijd, met zijn eigen tests) en in Vertalen.

## 18pe — opruimen: afvinken en terugzetten maken geen archiefregel meer (2 jan, versie 1354C16-006)
- Uit de rekenregels: bij afvinken kon een id voor een losse archiefregel mee; de app gaf daar altijd niets. Dat argument is weg, met de vier takken erachter. Bij terugzetten is het opzoeken en weghalen van zo'n regel weg (uitArchief), en het argument waarmee de schermen het archief meegaven.
- Gemeten over de hele schermreeks: geen van deze takken werd ooit geraakt.
- Tests: drie kerntests die alleen over het weghalen van zo'n regel gingen zijn weg; zes tests over de samenloop bij een herhalende blijven en kijken nu naar de kopie en het doorschuiven. Negen mutaties op de weggehaalde code zijn weg.
- Nog niet gedaan: de soort archief in het bestandsformaat van de oude kern, de regel Archief in de CSV, archiefBewaren, en de resten in Vertalen.

## 18pf — opruimen: de CSV en de oude instellingen (2 jan, versie 1354C16-007)
- De CSV-export liep nog een lijst losse archiefregels af; die is in de app altijd leeg. De regel is weg; twee kerntests kijken nu dat er geen regel Archief in de CSV komt.
- De tabel met de instellingen uit het oude bestand (bewaartijden, niet opruimen tot) en de functies eromheen las de app nergens meer. Ze staan nu in tests/oud-bestand.js, bij de rest van het oude formaat waarmee de tests hun gegevens klaarzetten. Vijf mutaties op die code zijn weg.

## 18pg — opruimen: de vertaallaag kent geen losse archiefregel meer (2 jan, versie 1354C16-008)
- Uit Vertalen is weg wat een losse regel uit het Archief afhandelde: het opzoeken van het afgeronde item bij zo'n regel (op naam en tijd), het koppelen aan een item dat er nog staat, het wijzigen, weggooien en verplaatsen van een regel, en de eigen veldnamen ervan. De schermen maken zulke handelingen niet meer; komt er toch een, dan wordt hij geweigerd en gemeld (onbekend) in plaats van omgezet.
- De schermtests zetten een gedaan item nu klaar als gewoon item met een afrondmoment, en een gedane keer van een herhalende met zijn herhalende erbij; eerder deden ze dat via een archiefregel. Eén test telde daardoor twee open acties met dezelfde naam en kijkt nu alleen naar de niet-herhalende.
- vertaal-tests: de test over regels (BZ9) is weg; de test over elke soort handeling verwacht nu de weigering; de willekeurige vergelijking met de oude kern loopt zonder regels. 23 mutaties op de weggehaalde code zijn weg. De hulpfunctie archiveer van de schermtests was ongebruikt en is weg.
- Nog niet gedaan: de soort archief en het veld archief in het formaat van de oude kern.
- Ook de browsertests (opmaak, prestaties) zetten gedane items nu zo klaar; de eerste volledige reeks viel daarop om en liet het zien.

## 18ph — opruimen: de app kent de losse archiefregel niet meer (2 jan, versie 1354C16-009)
- Uit de rekenregels is weg: de soort archief in het formaat (met het veldtype tijdstip dat alleen hij gebruikte), het deel archief van een bestand, het veld archief op een item, het archief in een leeg model en het sorteren op tijd bij het schrijven. Vertalen slaat het veld archief niet meer over: het bestaat niet meer.
- De oude gegevens van de tests hebben die stukken nog nodig. Ze staan nu bovenaan tests/oud-bestand.js, dat ze bij het laden aan het formaat toevoegt; het veld archief komt weer op zijn oude plek vóór op, zodat de volgorde bij het schrijven gelijk blijft.
- Tests: een kerntest kijkt dat de app zelf de soort, het deel en het veld niet meer heeft. In vertaal-tests slaat de test over elk veld het veld archief over (dat bestaat alleen in de oude testgegevens). Twee mutaties op het verhuisde veldtype zijn weg.
- Vijf schermtests keken of het archief van een model leeg bleef; dat deel van de controle is weg (één controle bestond alleen daaruit en is vervallen). Drie kerntests over het schrijven van een bestand en over unieke kenmerken lopen zonder archiefregel.

## 18pi — de test over Herstellen legt vast waarom hij omvalt (2 jan, geen nieuwe versie)
- dom-sync 5zGU ("hersteld, met de map die je open had") viel één keer om in een volledige reeks en was daarna niet na te spelen (vijftien keer groen, twaalf daarvan onder zware belasting; herstellen duurt in de test een kwart seconde, de test wacht 20 seconden). De melding paste op twee verklaringen: het herstellen was nog bezig, of de map kwam niet terug.
- De test geeft bij omvallen nu een spoor: of het op tijd klaar was, na hoeveel tijd, welke map gekozen en onthouden is, en hoe de sync erbij staat. Alleen de test is gewijzigd.

## 18pj — opruimwerk dat met een latere stap meegaat, bewaakt door een test (2 jan, geen nieuwe versie)
- Twee dingen ruim ik niet nu op maar bij de stap die ze toch raakt: de uitzonderingen op de naad (LEKKEN) bij de contexten, en het kader Nog bij te werken in ontwerp.md §5 per stap. Dat mag niet vergeten worden, dus een test dwingt het af.
- doen-tests: OPRUIMEN_BIJ legt de namen van de stappen vast (blok of module Notitieformaat, Contexten, Brede weergave). Staat zo'n blok in doen.html, dan moet het werk van die stap gedaan zijn: de regels uit het kader weg, bij Contexten LEKKEN leeg, bij Brede weergave het hele kader weg. Een tweede test speelt dat na met een nagemaakt blok, zodat de bewaking zelf bewaakt is.
- Uit de nachtreview vervalt "dode opmaak .alleskl": die klasse is van de knop alles in- of uitklappen en is in gebruik.

## 18pk — de nachtelijke mutatierun: waarom hij rood was, eerste deel (2 jan, versie 1354C16-00A)
- De run op GitHub is rood sinds minstens 28 dec omdat mutaties overleven, niet door een storing. Van de laatste run (op versie 004): 22 in de kern en 51 in de schermen, waarvan er 16 met het opruimen van vandaag al weg waren. Deel 6/6 van de schermmutaties liep tegen de grens van 5 uur.
- Uitgezocht: de 17 van de sync en de vertaallaag. Acht stonden bij de verkeerde reeks: de mutaties "overzet:" op recordVelden raken sinds het overzetten naar de tests is verhuisd alleen nog Vertalen, en overzet-tests test dat niet; 24 heten nu "vertaal: ov, …" en worden door vertaal-tests gevangen. Eén "bron:" hoort bij bronnet-tests. Twee "meeloop:" wezen naar een reeks die niet meer bestaat en konden dus nooit gevangen worden; mutaties.py meldt een ontbrekende reeks nu als fout.
- Drie zaten op code die niets deed: recordVelden rekende per veld een tijd uit die Vertalen niet gebruikt (rest van het overzetten). Die berekening is weg (vertTijd, vertGew), gewLees staat nu bij de oude gegevens van de tests.
- Zes echte gaten, elk met een test die de mutatie vangt: de losse actie van een teruggetikte keer terugvinden bij wijzigen, weggooien en terugzetten (vertaal-tests, 2 mutaties); wijzigen voor de bron open is wordt geweigerd; na een mislukt openen is het venster vrijgegeven; wat de schermen krijgen is niet te veranderen (bron-tests); een ronde die gooit wordt doorgegeven voor het logboek (verkeer-tests, alleen de eigen module: de referentie kent dat niet).
- Nog te doen: de 40 overlevers van de schermen en het hangende deel.

## 18pl — de mutatierun, tweede deel: de schermmutaties van de sync (2 jan, geen nieuwe versie)
- Een test was hol geworden door het schoon beginnen van 1 jan: "een geweigerd bewijs: een nieuwere aanmelding blijft staan" ving verzoeken naar /v2/, maar die plek heet sindsdien gegevens. Er werd dus niets geweigerd en de test slaagde op niets. Hij vangt nu /gegevens/ en vangt de mutatie weer.
- Alleen op wifi: twee controles erbij (met de instelling uit wordt op het mobiele netwerk niet gewacht; de schakelaar bewaart zijn stand op het apparaat, aan en weer uit). Beide mutaties worden nu gevangen.
- De mutatie op afmelden (het geheugen leeg) stond bij een deel dat er niet naar kijkt; hij staat nu bij 5zH9, dat hem vangt.

## 18pm — een rest van de overstap uit de bron (2 jan, versie 1354C16-00B)
- Bij een fout tijdens het eerste ophalen keek de bron of de fout zelf een reden noemde; de enige reden die zo kon komen was "onleesbaar", van het inlezen van de oude bestanden tijdens de overstap. Dat zit niet meer in de app, dus de melding "Een bestand op OneDrive is niet te lezen" kon niet meer verschijnen. Weg: het is nu altijd een fout van de app, met een regel in het logboek.
- bronnet-tests: een begin dat gooit heet fout en komt in het logboek, ook als de fout een reden noemt (faalt op de oude code). De mutatie op het oude stukje is weg.

## 18pn — het logboek telt een regel die terugkomt (2 jan, versie 1354C16-00C)
- Een regel die er al stond kwam er niet nog eens bij, en hield zijn oude tijd: een fout die terugkwam leek eenmalig en oud. Nu krijgt de regel de tijd van de laatste keer en een teller erachter ("Sync: netwerk (3×)"), en staat hij weer bij het nieuwste. Het logboek wordt er niet langer van. Bewust de iets zwaardere variant: een herhaling schrijft nu één keer naar de opslag van het apparaat, waar dat eerst niets deed.
- dom-app 5zB6: twee controles (één regel met de teller, naar het nieuwste; de tweede keer heet 2×). Drie mutaties erbij, alle gevangen.

## 18po — mislukt het wissen van de gegevens op het apparaat, dan gaat de app niet door (2 jan, versie 1354C16-00C)
- Na afmelden of bij het meegaan in een teruggezette stand wist de app bij het openen de gegevens van de sync op het apparaat (syncVers). Mislukte dat, dan ging hij door alsof het gelukt was: de opdracht verdween en de oude gegevens gingen weer open. Nu blijft de opdracht staan, gaan de gegevens niet open, staat er "De gegevens op dit apparaat konden niet worden gewist." met Opnieuw proberen, en komt er een regel in het logboek. De volgende keer openen probeert het opnieuw.
- dom-sync 5zHK (nieuw deel): wissen mislukt (melding, knop, de opdracht blijft, logboek), en daarna lukt het en komt alles opnieuw van OneDrive. Vijf mutaties, alle gevangen; de bestaande mutatie op de knop is aangepast.

## 18pp — de mutatierun weer bruikbaar: bekende overlevers op een lijst die moet krimpen (2 jan, versie 1354C16-00C)
- De overige overlevers van de schermmutaties (36, geen over de sync) zijn mutaties waarvan de test in de schermrondes van december is aangepast of vervallen. Omdat de run al dagen rood was, viel een nieuwe overlever niet meer op. Ze staan nu in mutaties-bekend.json, elk met de stap waarbij hij wordt uitgezocht en opgeruimd (Notitieformaat 7, Contexten 13, Brede weergave 16). mutaties-dom.py slaat ze over en telt ze niet als fout: de run kan weer groen zijn, en elke nieuwe overlever maakt hem rood.
- De garantie zit in doen-tests: de lijst mag niet groeien (hooguit 36), elke naam moet een bestaande mutatie zijn, en zodra het blok van een stap in doen.html staat mogen er geen overlevers van die stap meer op staan; bij Brede weergave moet de lijst leeg zijn. Een tweede test speelt dat na.
- De run die na vijf uur werd afgebroken: de mutatie "traag: een download in stukken wordt niet per stuk gelezen" laat zijn test eindeloos wachten, en het draaien had geen tijdgrens. Nu wel: tien minuten voor een mutatie met een eigen deel, anderhalf uur voor alle delen; wie daar overheen gaat telt als gevangen, zoals bij de kernmutaties.
- Bekend: de lijst komt uit twee runs op oudere versies, en één deel was onvolledig. Vannacht kunnen er dus nog enkele bij komen; die worden dan uitgezocht of, met reden, op de lijst gezet.
