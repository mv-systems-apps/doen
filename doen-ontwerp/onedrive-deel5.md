# OneDrive, stap 5b: de schil naar het echte OneDrive (5b-1 en 5b-2 deel 1 gebouwd; de rest is ontwerp)

Bij onedrive-deel1.md (de opzet), de regeltabel AR12 tot AR18 (alle regels "Voor de schil"), de uitslag van de
proef (onedrive-proef.md), besluit 24 en de open punten onderaan onedrive-deel4.md.

## 1. Waar we staan

- Stap 5a is af: het toestel weet bij elk antwoord van OneDrive wat het moet doen. Het zegt zelf wat de volgende
  stap is ("wat nu?") en verwerkt wat terugkomt ("dit was het antwoord"). Er is nog geen echt verzoek gedaan.
- Stap 5b is het dunne stuk ertussen: de verzoeken zelf, opnieuw proberen, wachten, en wanneer er een ronde komt.
- De app gebruikt de nieuwe sync daarna nog steeds niet: de oude sync blijft tot de overstap. 5b is te testen
  zonder dat er iets aan je gegevens verandert.

## 2. Wat er gebouwd wordt: drie lagen

1. **De verzoeken.** Zes soorten, boven op de aanmelding en de functie `graph` die de app al heeft:
   de lijst van wijzers; één wijzer lezen; een wijzer schrijven (alleen als hij niet veranderd is); een
   logbestand maken (alleen als het er nog niet staat); een logbestand lezen bij naam; de lijst van logbestanden
   van één profiel (alleen bij een nieuwe id en bij herstel, nooit in de gewone ronde).
2. **De rondes.** Een ophaalronde (lijst, gewijzigde wijzers, ontbrekende bestanden zes tegelijk, in porties
   toepassen) en een verstuurronde (plan vragen, één verzoek doen, antwoord geven, tot het plan `niets` zegt).
3. **Het ritme.** Versturen 2 s na de eerste wijziging en daarna hooguit één ronde per ±15 s; bij verbergen
   meteen; ophalen bij openen, bij terugkomen en elke 3 minuten (mobiel 5). Zo staat het in het plan.

Alleen het venster dat de baas is doet verkeer. Een ander venster van hetzelfde profiel leest mee van het toestel.

## 3. Van antwoord naar uitkomst

| OneDrive zegt | De schil geeft door | Daarna |
|---|---|---|
| 201 bij een logbestand | `gemaakt`, met de tijd van OneDrive en de klok van dat moment | verder met het plan |
| 409 bij een logbestand | het bestaande bestand ophalen en de tekst vergelijken: `gelijk` of `anders` | verder met het plan |
| 200 of 201 bij de wijzer | `gezet`, met nr, eTag en de tijd | verder |
| 412 bij de wijzer | `gewijzigd`, met wat er nu staat | verder (het toestel beslist) |
| 404 bij een logbestand lezen | het bestand is er niet (`bestand: null`) | dat profiel wacht |
| 429 of 503 | niets | wachten zolang OneDrive vraagt, anders oplopend |
| 401 | niets | de aanmelding van de app; daarna opnieuw |
| 507 (vol) | `mislukt` | melden; niet blijven proberen |
| geen antwoord, afgebroken, 5xx | `mislukt` | wachten (oplopend, tot een paar minuten), dan hetzelfde opnieuw |

Een afgebroken verzoek kan toch aangekomen zijn (proef 3 en 8). Dat is veilig: hetzelfde bestand opnieuw sturen
geeft 409 met dezelfde tekst, en dat telt als klaar.

## 4. Kleine vaste dingen

- **De hash.** De schil rekent sha256 uit met wat de browser zelf heeft (geen code van derden) en zet hem achter
  de tekst van het bestand; bij het lezen rekent hij hem na en geeft hem mee.
- **De tijd van OneDrive** komt uit het tijdstip van het bestand dat net geschreven is, niet uit de kop.
- **Bij verbergen** gaan het bestand en de teller samen weg met `keepalive` (proef 10). Is het bestand groter
  dan wat de browser daarbij toestaat (64 kB), dan gaat het gewoon en komt de rest bij terugkomen.
- **Een verzoek dat is opgegeven** telt niet meer: komt het antwoord toch nog, dan wordt het weggegooid.
- **De generatie** is in deze stap een vaste map (`v2/1/`); wisselen van generatie is stap 5d.
- **Dataverbruik.** De gewone ronde vraagt één lijst (de wijzers) en verder alleen wat veranderd is. Een ronde
  zonder nieuws kost één klein verzoek.

## 5. Nieuwe id en herstel

Het toestel zegt wanneer het nodig is (plan `nieuweId` of `herstel`). De schil doet dan, in deze volgorde:

1. de lijst van logbestanden van de oude id opvragen en zijn wijzer lezen;
2. die wijzer zo nodig goedzetten op het hoogste aaneengesloten nr dat er staat;
3. een nieuwe id kiezen en het toestel laten wisselen of herstellen, in één keer weggeschreven.

Lukt stap 1 of 2 niet (geen internet), dan gebeurt stap 3 niet en probeert de schil het later opnieuw. Het
toestel blijft tot dan zoals het was: je kunt blijven werken, er wordt alleen niets verstuurd.

De rem (besluit 24): na het tweede herstel binnen een dag herstelt de schil niet meer vanzelf.

## 6. Wat niet in deze stap zit

- De basis (stap 5c) en de generatie (stap 5d).
- De schermen: de stip, de grijze regels in Instellingen, het scherm voor opzij (stap D).
- De overstap: de app blijft de oude sync gebruiken.

## 7. Tests

- Een nagebootste OneDrive op het niveau van de verzoeken, die alles kan laten misgaan: verloren antwoorden,
  404, 409, 412, 429, 5xx, 507, pagina's, afgekapte bestanden, traagheid.
- Samen met de nagebootste opslag: twee en drie toestellen die door elkaar werken via de echte schil; aan het
  eind toont elk toestel hetzelfde, er is niets verloren en niets dubbel.
- Tellen: een ronde zonder nieuws doet precies één verzoek; nooit een lijst van een logmap in de gewone ronde.
- Elke regel "Voor de schil" uit de regeltabel krijgt een eigen test en een mutant.
- Daarna, los van de app: een proefpagina die de schil tegen je echte OneDrive draait in een eigen proefmap.

## 8. Voorstel: in drie stappen, elk met een review

| Stap | Wat |
|---|---|
| 5b-1 | De verzoeken, de vertaling van antwoord naar uitkomst, de hash, en de ophaalronde |
| 5b-2 | De verstuurronde, de tijdmeting, wachten en opnieuw proberen, het ritme, versturen bij verbergen |
| 5b-3 | Nieuwe id, herstel en de rem |

## 9. Keuzes voor de eigenaar (één voor één)

1. De opdeling in drie stappen (hoofdstuk 8). **Besloten: A** — drie stappen, elk met een eigen review.
2. Herstel: met welke voorwaarde wordt de wijzer van de oude id goedgezet (review 36, I3-1)?
3. Herstel zonder internet (I3-2).
4. De oude id is onbekend en zijn wijzer staat te hoog (I3-3).
5. Een bestand dat klaarstaat bij een staat die niet klopt: eerst proberen te versturen of opzij (I3-4)?
6. Iets uit opzij weggooien (I3-5).
7. De rem: wat ziet de gebruiker en hoe gaat hij verder (besluit 24)?

Keuze 2 tot en met 7 horen bij stap 5b-3 en worden voorgelegd bij het begin van die stap.

## 10. Stap 5b-1 in detail: de verzoeken en het ophalen

**Een nieuwe module** "OneDrive van de nieuwe sync" (Syncverkeer), naast de schil van de toestelopslag. De app
gebruikt hem nog niet. De module krijgt de functie die de verzoeken doet aangereikt (in de app is dat `graph`,
met de aanmelding; in de tests een nagebootste OneDrive). Zo is alles te testen zonder netwerk.

**Hoe een logbestand op OneDrive staat.** De tekst van het bestand (precies wat het toestel verzegelde), een
regeleinde, en daarachter de sha256 van die tekst in 64 tekens. Boven ±4 kB ingepakt (gzip, met wat de browser
zelf heeft), zoals het plan zegt; de lezer ziet aan de eerste bytes of het ingepakt is. De naam is
`v2/1/log/<profiel>/<nr>.json`; een wijzer is `v2/1/wijzer/<profiel>.json` met de tekst `{"nr":<nr>}`.

**De vier leesverzoeken van deze stap:**

| Verzoek | Geeft | Als het misgaat |
|---|---|---|
| de lijst van wijzers (alle pagina's) | de rij `{ naam, etag }` | niet compleet: de ronde stopt, er verandert niets |
| één wijzer lezen | `{ profiel, etag, ruw }`, met de eTag uit de lijst | deze ronde niet; volgende ronde opnieuw |
| één logbestand lezen | `{ profiel, nr, bestand, hashKlopt, gemaakt }`; 404 geeft `bestand: null` | mislukt: de ronde stopt vóór dit bestand; wat al binnen is telt |
| (alleen 5b-3) de lijst van één logmap | de nrs | zie 5b-3 |

**De ophaalronde:**

1. de lijst van wijzers lezen; bestaat de map nog niet, dan is de lijst leeg;
2. het toestel vragen welke wijzers gelezen moeten worden; die lezen, zes tegelijk;
3. het toestel vragen welke bestanden; die lezen bij naam, zes tegelijk;
4. toepassen in porties van 20 bestanden, in volgorde, elke portie apart bewaard (het scherm wacht nergens op);
   stopt een profiel in een portie, dan gaat de rest van dat profiel deze ronde niet meer mee;
5. melden wat het toestel meldde (bijvoorbeeld een bestand dat niet klopt), voor de schermen van stap D.

Er loopt nooit meer dan één ronde tegelijk. Vraagt OneDrive om te wachten (429 of 503), dan stopt de ronde en
onthoudt de module tot wanneer; het ritme zelf is stap 5b-2.

**Tests (verkeer-tests.cjs), elk gedrag met een mutant:**

- de vertaling per antwoord (200, 404, 429, 503, 5xx, geen antwoord, een afgekapt of onleesbaar bestand, een
  verkeerde hash, een bestand dat ingepakt is en een dat het niet is);
- de lijst in meer pagina's; een pagina die mislukt breekt de ronde af zonder iets te veranderen;
- een ronde zonder nieuws doet precies één verzoek; er wordt nooit een logmap gelijst;
- porties: een grote eerste ronde (200 bestanden) komt in tien opdrachten, en na een uitval halverwege gaat de
  volgende ronde verder waar het was;
- twee en drie toestellen: het ene schrijft rechtstreeks in de nagebootste OneDrive (versturen is 5b-2), het
  andere haalt op via de echte module; aan het eind tonen ze hetzelfde;
- elke regel "Voor de schil" van AR12 (zes stuks) heeft een eigen test.

De nabouwer krijgt hiervoor een hoofdstuk in de regeltabel (AT), zoals bij de eerdere stappen.

**Na review 37 (gebouwd):** elk verzoek vraagt om verse inhoud en de eerste ronde na het openen leest alle
wijzers (I1). Een logbestand lezen is één verzoek aan Graph om de kenmerken (tijdstip van aanmaken, grootte,
downloadadres) en dan de inhoud van dat adres, zoals de bestaande sync; een verzoek dat nooit antwoordt telt na
vijf minuten als mislukt (I2, K1).

## 11. Stap 5b-2 in detail: versturen, meten, wachten en het ritme (deel 1 gebouwd; deel 2 nog niet)

Stap 5b-1 kan ophalen. Deze stap maakt dezelfde module af: schrijven naar OneDrive, en bepalen wanneer er een
ronde komt. De app gebruikt de module daarna nog steeds niet.

### 11.1 De twee schrijfverzoeken

| Verzoek | OneDrive zegt | De module geeft door aan het toestel |
|---|---|---|
| een logbestand maken ("alleen als het er nog niet staat") | 201 | `gemaakt`, met de tijd van OneDrive (het tijdstip van het bestand) en de klok van dat moment |
| | 409 (het staat er al) | het bestaande bestand lezen en de tekst vergelijken: `gelijk` of `anders`; lukt dat lezen niet: `mislukt` |
| | iets anders, of geen antwoord | `mislukt` |
| de eigen teller schrijven ("alleen als hij niet veranderd is") | 200 of 201 | `gezet`, met het nieuwe versiekenmerk en de tijd |
| | 412 (hij is veranderd) | de eigen teller lezen en doorgeven: `gewijzigd` |
| | iets anders, of geen antwoord | `mislukt` |

Een afgebroken verzoek kan toch aangekomen zijn. Dat is veilig: opnieuw sturen geeft 409 met dezelfde tekst.

### 11.2 De verstuurronde

De module vraagt het toestel "wat nu?" en doet die ene stap, tot het toestel "niets" zegt:

- **samenstellen:** het toestel zet klaar wat wacht; pas als dat bewaard is, gaat het verder;
- **bestand** en **teller:** het verzoek doen en het antwoord doorgeven;
- **nieuwe id** of **herstel:** de ronde stopt en meldt dat (dat is stap 5b-3);
- na `mislukt` stopt de ronde; het ritme bepaalt wanneer het opnieuw mag.

Eén ding tegelijk: versturen en ophalen lopen nooit door elkaar. Wie iets vraagt terwijl er iets loopt, wacht.
De eerste keer versturen in een sessie komt altijd ná een ophaalronde ("ben ik nog mezelf").

### 11.3 De tijdmeting

Het toestel stelt alleen samen met een verse meting van de tijd van OneDrive. De module houdt bij of de meting
vers is: jonger dan 15 minuten, de klok van het apparaat is sindsdien niet versprongen, en het toestel heeft
zijn afwijking niet zelf op 0 gezet (review 36b). Is hij niet vers, dan schrijft het toestel eerst zijn teller
nog eens; dat geeft een nieuwe meting.

### 11.4 Het ritme

| Wanneer | Wat |
|---|---|
| 2 tellen na de eerste wijziging | versturen |
| daarna | hooguit één verstuurronde per 15 tellen |
| bij openen en bij terugkomen in de app | ophalen (en dan versturen als er iets wacht) |
| elke 3 minuten (mobiel 5), alleen als de app te zien is | ophalen |
| na `mislukt` | opnieuw na 15 tellen, dan 30, 60, 120, tot hooguit 5 minuten; na een geslaagde ronde weer gewoon |
| OneDrive vraagt te wachten | niets tot het zover is |
| geen toegang (aanmelding verlopen) | niets meer tot er opnieuw is aangemeld; de bestaande melding verschijnt |
| geen verbinding (de browser zegt "offline") | niets; bij weer online meteen een ronde |

Een ronde zonder nieuws blijft één verzoek. Een wijziging versturen kost twee verzoeken (bestand en teller).

### 11.5 Bij verbergen

Als je de app wegklikt of het scherm uitgaat, kan de browser de app elk moment stilleggen. Wat dan al
klaarstaat, gaat meteen weg: het bestand en de teller samen, zonder op antwoord te wachten (proef 10). Komt het
antwoord toch nog, dan wordt het gewoon verwerkt; anders stuurt de volgende ronde hetzelfde nog eens (veilig).

### 11.6 Tests

- Elk antwoord uit de tabel van 11.1, ook zoekgeraakte antwoorden en een antwoord dat te laat komt.
- Twee en drie toestellen die via de echte module versturen én ophalen, met willekeurige storingen; aan het
  eind tonen ze hetzelfde, niets verloren en niets dubbel.
- Het ritme met een nagebootste klok en wekkers: nooit twee rondes tegelijk, nooit vaker dan de tabel zegt.
- Tellen: een wijziging kost twee verzoeken; een ronde zonder nieuws één.
- De nabouwer bouwt het onafhankelijk na; daarna een review.

### 11.7 Keuzes voor de eigenaar (één voor één)

1. Bij verbergen: alleen versturen wat al klaarstaat, of ook nog klaarzetten wat wacht? **Besloten: A** —
   alleen wat al klaarstaat; wat net getikt is blijft op het toestel en gaat mee bij het weer openen.
2. In één keer bouwen of in twee delen (eerst versturen en meten; dan het ritme en verbergen)?

### 11.8 Na review 38: eisen voor later

- **Bij het aansluiten op de app (de overstap):** `download` wordt `metGrens(adres, { cache: 'no-store' }, grootte)`
  zonder aanmelding. (Dat `metGrens` bij een lijf van bytes de grootte meetelt, is al gebouwd: bouwlog 18kk.)
- **Voor deel 2 (het ritme):** kan het toestel niet opslaan, dan wacht de verstuurronde en staat ook het ophalen
  erachter stil. Het ritme stapelt dan geen rondes op, en de melding van de opslag blijft de enige melding.
- **Voor de proefpagina:** wat het echte OneDrive antwoordt op een schrijfactie met voorwaarde naar een bestand
  dat er niet (meer) is; en of het tijdstip van een bestand verandert als het met andere inhoud wordt
  overschreven (zo meet de app de tijd).
- **Voor stap 5b-3 (review 38b, K1):** de reden `wijzer` komt ook na één losse 404. Herstellen pas als het
  bevestigd is: bijvoorbeeld twee keer achter elkaar, of als de eigen wijzer ook niet in de lijst van een
  geslaagde ophaalronde staat. Een ophaalronde merkt een verdwenen eigen wijzer nu niet op. Geeft het echte
  OneDrive 404 op de schrijfactie zelf, dan is de reden nu `storing` (te meten met de proefpagina).

## 12. Stap 5b-2 deel 2 in detail: het ritme en wegklikken (ontwerp; nog niets gebouwd)

Deel 1 kan ophalen en versturen als iemand erom vraagt. Dit deel is die "iemand": het bepaalt wanneer er een
ronde komt. De app gebruikt het daarna nog steeds niet; het aansluiten is de overstap.

### 12.1 Wat het ritme te horen krijgt

De rest van de app vertelt het ritme alleen wat er gebeurt, in vijf seintjes: er is iets gewijzigd; de app is
geopend of je bent teruggekomen; de app is weggeklikt; er is weer verbinding; er is opnieuw aangemeld. Het ritme
beslist zelf wat het daarmee doet. Het kent geen schermen.

### 12.2 Wanneer er een ronde komt

| Wat er gebeurt | Wat het ritme doet |
|---|---|
| iets gewijzigd | versturen na 2 tellen; nooit vaker dan één verstuurronde per 15 tellen |
| geopend of teruggekomen | ophalen, en daarna versturen als er iets wacht |
| de app is te zien | ophalen elke 3 minuten (mobiel 5) |
| de app is niet te zien | geen ophalen; versturen alleen bij het wegklikken zelf (12.4) |
| een ronde meldt "er is nog meer" | meteen nog een ronde |
| een ronde mislukt | opnieuw na 15 tellen, dan 30, 60, 120, 240 en verder elke 5 minuten; na een geslaagde ronde weer gewoon |
| OneDrive vraagt te wachten | niets tot het zover is |
| de aanmelding is verlopen | niets meer tot er opnieuw is aangemeld |
| geen verbinding | niets; bij weer verbinding meteen een ronde |
| een ander venster nam het over | niets meer in dit venster |
| het toestel vraagt om een nieuwe id of herstel | versturen stopt en het ritme meldt het (stap 5b-3); ophalen gaat door |

### 12.3 Niet opstapelen

Er staat nooit meer dan één wekker klaar, en er loopt nooit meer dan één ronde. Komt er een seintje terwijl er
een ronde loopt, dan onthoudt het ritme alleen dát er daarna nog iets moet. Kan het toestel niet opslaan, dan
wacht de ronde; het ritme start er geen tweede naast (review 38, K4).

### 12.4 Bij wegklikken (besloten: alleen wat al klaarstaat)

Staat er op dat moment een bestand klaar, dan gaan het bestand en het briefje van dit toestel samen weg, zonder
op antwoord te wachten, op de manier die de browser nog afmaakt als de app wordt stilgelegd (proef 10). Daarvoor
ligt het bestand al in de goede vorm klaar vanaf het moment dat het werd klaargezet: bij wegklikken is er geen
tijd meer om te rekenen. Samen groter dan 64 kB (de grens van de browser): dan gaan ze gewoon, en maakt de
volgende ronde het af. Loopt er al een ronde, dan gebeurt er niets extra's. Komt een antwoord nog binnen, dan
wordt het gewoon verwerkt; als tijdmeting telt het alleen als het snel was (review 38).

### 12.5 Wat het ritme meldt

Aan de rest van de app (voor de schermen van stap D), in interne woorden: bezig of rust; de laatste uitkomst en
reden; tot wanneer er gewacht wordt; en dat versturen stilstaat omdat het toestel een nieuwe id of herstel
vraagt. Wat daarvan op een scherm komt, is stap D.

### 12.6 Tests

- Een nagebootste klok en wekkers: elke regel van de tabel in 12.2, met de grenzen (2 en 15 tellen, 3 en 5
  minuten, de oplopende wachttijden).
- Nooit twee rondes tegelijk en nooit meer dan één wekker, ook niet bij een regen van seintjes.
- Tellen: een uur open zonder nieuws is 20 verzoeken (mobiel 12); tien wijzigingen in een minuut zijn hooguit
  vier verstuurrondes.
- Wegklikken: de twee verzoeken gaan meteen en samen; te groot gaat gewoon; een laat antwoord wordt verwerkt;
  een zoekgeraakt antwoord komt bij de volgende ronde goed.
- Drie toestellen die een dag lang (nagebootst) werken, wegklikken, terugkomen en verbinding verliezen: aan het
  eind tonen ze hetzelfde.
- De nabouwer bouwt het onafhankelijk na; daarna een review.

### 12.7 Keuzes voor de eigenaar (één voor één)

1. Bij terugkomen in de app: altijd ophalen, of niet als het laatste ophalen heel kort geleden was?
