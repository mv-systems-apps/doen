# Stap D3-1 deel 3: het echte verkeer onder de proef

In ontwerp (29 december). De proef draait op de nieuwe opslag (stap-d3-1.md); hier komt OneDrive eronder.

## Uitgangspunten

- **Eén proef voor alle apparaten**, in een eigen map op OneDrive, naast die van het meelopen. Het eerste apparaat dat de proef opent zet zijn gegevens neer; een volgend apparaat doet mee en haalt ze op. Opnieuw beginnen geldt
  daarom voor alle apparaten.
- Het verkeer en het ritme zijn af en getest (Syncverkeer, meelopen). Nieuw is het aansluiten op de bron, wat je ervan ziet, en de meldingen.
- De aanmelding is die van de gewone app. De proef heeft een eigen opslag; het token moet dus uit de gewone opslag gelezen en vernieuwd kunnen worden zonder de gewone gegevens te raken.
- Eerder besloten en te bouwen: `syncStand()` als enige ingang voor het tonen, de rode stip alleen als er iets te doen is, één blok in Instellingen, Herstellen, Niet gelukt (stap-d.md §3).

## Keuzes

1. **Alleen het wolkje, zonder tijd of woord:** een vinkje (alles is bij), een getal (zoveel wijzigingen staan alleen nog hier; pas na een halve minuut, of meteen zonder verbinding), een streep (geen verbinding, met het getal
   erbij). De rode stip alleen als er iets te doen is; een tik gaat naar Instellingen › Synchroniseren, waar ook de tijd van de laatste ronde staat. In de proef staat Proef ernaast.
2. **Alleen op wifi blijft; Versturen na (wifi en mobiel) vervalt.** Het ritme regelt dat zelf: twee tellen na de laatste wijziging, hooguit eens per 15 tellen.
3. **Eén blok met wat er aan de hand is,** hooguit één regel eronder en één knop: bijgewerkt (Nu synchroniseren, blijft altijd staan), geen verbinding (geen knop), opnieuw aanmelden, niet gelijk aan een ander apparaat
   (Herstellen, en een regel Gegevens kopiëren). Daaronder Alleen op wifi.
4. **Opnieuw beginnen geldt voor alle apparaten, en een ander apparaat gaat vanzelf mee:** het merkt dat er opnieuw begonnen is, gooit zijn oude proef weg en haalt de nieuwe op. De vraag vooraf zegt dat het voor alle
   apparaten is. Alleen in de proef: in de echte app gooit een apparaat nooit vanzelf gegevens weg.
5. **De proef gaat eerder live,** met de knop Proef openen (en Proef sluiten), vóór Herstellen, OneDrive vol en het terugkomen na aanmelden: uitproberen met de echte OneDrive, terwijl de rest gebouwd wordt.

## Bouwvoorstel

- 3a. **Gebouwd** (bronNet, bronnet-tests.cjs). Beginnen of meedoen via OneDrive op de achtergrond, versturen, ophalen, het ritme. Compleet = de gegevens van het begin staan in de stand (het verzonnen begin-apparaat staat bij
  wat gelezen is). Zolang het niet compleet is kan er al toegevoegd worden. Wat wacht telt per item, lijst of map; een gedane keer met zijn herhalende samen als één.
- 3b. **Gebouwd** (module Proef, DOM 5zGS). `proefStand()` is de enige ingang voor wat je ziet: het wolkje, het blok in Instellingen en de titel ervan. Alleen op wifi, de aanmelding van de gewone app, en Ophalen… op een
  apparaat dat nog niet alles heeft (toevoegen kan dan al). De proef gaat nooit uit zichzelf naar Microsoft en toont geen eigen melding over aanmelden.
- 3c. **Als het misgaat**, in vier delen, elk met eigen tests:
  1. **Gebouwd** (DOM 5zGT). Opnieuw beginnen voor alle apparaten: elke proef heeft een eigen genummerde map op OneDrive (proefnr1, proefnr2, …) en opnieuw beginnen is het volgende nummer. Een apparaat dat achterloopt
     schrijft dus nooit in de nieuwe. Het kijkt bij openen, terugkomen, Nu synchroniseren en verder hooguit eens per kwartier; ziet het een hoger nummer, dan gooit het zijn proef weg en haalt de nieuwe op (niet terwijl er
     getypte tekst openstaat). Wie de nieuwste heeft ruimt de oudere mappen op. Is de eigen map weg zonder een nieuwere, dan is dat een zaak van Herstellen (2).
  2. **Gebouwd** (bronnet-tests.cjs, DOM 5zGU). Herstellen: één tik, vanuit het blok bij een verschil en altijd onder Gegevens. Eerst wordt alles wat er te zien is als tekst bewaard (Van vóór het herstel, met Kopiëren), dan
     begint het toestel opnieuw vanaf de basis met wat het nog niet verstuurd had; tot alles gelezen is staat er Ophalen…. Staat er op OneDrive niets om mee te herstellen, dan verandert er niets. Een toestel dat niet te
     lezen is herstelt bij het openen vanzelf; te vaak op een dag, dan wacht het op de gebruiker. Nog niet: een basis die een week niet lukt (stip en Gegevens kopiëren), en Niet gelukt voor wat opzij ging.
     Wat je toevoegt terwijl een onleesbaar toestel nog hersteld moet worden, staat ook op een tweede plek (de opslag van de keuzes) en komt er na het
     herstel in, ook als de app intussen dicht was (DOM 5zH5). Boven de lijst staat hoeveel er wacht.
  3. **Gebouwd** (DOM 5zGV). OneDrive vol (507 bij het schrijven): eigen woord met de stip tot er weer iets geschreven is. Een storing of traag: geen stip; wel na een dag, of bij 2.000 wijzigingen die wachten. Een storing bij
     de eerste keer staat er als storing en niet als Ophalen…. Een account dat OneDrive om de ruimte blokkeert geeft misschien 403; dat heet nu Opnieuw aanmelden (niet geprobeerd).
  4. **Gebouwd** (DOM 5zGV). Aanmelden vanuit de proef komt terug in de proef; mislukt het, dan staat de melding in de gewone app. Afmelden in de gewone app sluit een open proef, ook als die het seintje miste. Twee vensters: om
     de beurt de baas, elke wijziging gaat één keer weg.
- 3d. **Gedaan** (DOM 5zGW; ZAAD, DAGEN en CIJFERS voor andere reeksen). Twee keer de echte app in de proef, dagen willekeurig gebruik met uitval, sluiten midden in iets, Herstellen en Opnieuw beginnen: steeds gelijk en niets
  kwijt. Zes ingebouwde fouten werden alle zes gevonden. Hij vond er twee: een nieuw apparaat dat de basis een paar keer niet kon halen bleef op Ophalen… staan tot opnieuw openen (nu vanzelf verder), en een ronde die op
  een fout van de app zelf stukliep was niet te zien (nu Synchroniseren lukt niet).
  Snelheid (Chrome, 4x vertraagd, gewone app naast de proef): lijst in beeld na 0,72 en 0,84 s met 400 items, 0,83 en 0,96 s met 2000; een wijziging 12 en 19 ms, met 2000 items 24 en 33 ms. Verbruik, een dag meelopen met 134
  items en 9 wijzigingen, het begin meegeteld: de nieuwe sync 90 verzoeken, 30 kB heen en 28 kB terug; de gewone app 89 verzoeken, 178 kB heen en 6 kB terug.

**Eén uitzondering op "de gewone opslag blijft gelijk":** de aanmelding. Die is van beide; wordt het toegangsbewijs in de proef vernieuwd, dan moet het nieuwe ook in de gewone opslag staan. Alleen die ene sleutel (`auth`), en
een test bewaakt dat de rest letter voor letter gelijk blijft.

## De kleine review (30 december)

Een aparte reviewer las de laag van 29 december en vond dertien punten; alle dertien zijn hersteld, elk met een test (DOM 5zGX, bronnet-tests.cjs).

1. Herstellen voordat er begonnen was sloeg het begin over. Nu begint hij dan gewoon; de knop staat er pas als alles er is. Een onleesbaar toestel zonder begin op OneDrive herstelt eerst en begint dan.
2. Een achterblijvend apparaat kon de verse map weghalen. Een nieuw nummer ligt nu ook boven het eigen vorige, en een apparaat ruimt alleen de mappen op die er al waren toen zijn nummer begon (`oud`).
3. Na een overname ging soms een al bewaarde wijziging opnieuw. Het venster van de toestelopslag noemt nu precies welke handelingen niet geschreven zijn.
4. Een onleesbare kopie van een map werd een lege map. Nu telt het bestand op OneDrive; is dat ook niet te lezen, dan begint hij niet en zegt dat.
5. Hield een ander venster de opslag vast, dan bleef het scherm leeg. Nu staat er wat je kunt doen.
6. en 7. Van vóór het herstel bewaart de laatste drie; mislukt het bewaren, dan staat dat er en kan het opnieuw.
8. Een venster dat het verkeer niet doet, toont geen eigen oude reden meer.
9. Is de map van de proef weg, dan kijkt een apparaat meteen of er elders opnieuw begonnen is.
10. Ook tekst in het toevoegvak houdt het meegaan tegen.
11. Meedoen haalt de oude mappen niet meer op.
12. Een geweigerd toegangsbewijs wordt onder het slot en vers gelezen weggehaald; een nieuwere aanmelding of afmelding blijft staan. Geldt ook in de gewone app.
13. Een handeling die stukloopt geeft een melding, met Kopiëren.
