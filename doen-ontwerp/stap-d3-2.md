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

## Bouwvoorstel

- 3a. **Gebouwd** (bronNet, bronnet-tests.cjs). Beginnen of meedoen via OneDrive op de achtergrond, versturen, ophalen, het ritme. Compleet = de gegevens van het begin staan in de stand (het verzonnen begin-apparaat staat bij
  wat gelezen is). Zolang het niet compleet is kan er al toegevoegd worden. Wat wacht telt per item, lijst of map; een gedane keer met zijn herhalende samen als één.
- 3b. **Gebouwd** (module Proef, DOM 5zGS). `proefStand()` is de enige ingang voor wat je ziet: het wolkje, het blok in Instellingen en de titel ervan. Alleen op wifi, de aanmelding van de gewone app, en Ophalen… op een
  apparaat dat nog niet alles heeft (toevoegen kan dan al). De proef gaat nooit uit zichzelf naar Microsoft en toont geen eigen melding over aanmelden.
- 3c. **Als het misgaat.** Herstellen, aanmelding verlopen, OneDrive vol of traag, twee vensters met verkeer, Opnieuw beginnen voor alle apparaten (hoe een ander apparaat dat merkt moet nog uitgezocht worden).
  Ook: aanmelden vanuit de proef komt nu terug in de gewone app, niet in de proef; en afmelden in de gewone app terwijl de proef nog open staat.
- 3d. **De grote controle.** Twee keer de echte app in de proef, dagen willekeurig gebruik met uitval; snelheid en verbruik; daarna de knop Proef openen.

**Eén uitzondering op "de gewone opslag blijft gelijk":** de aanmelding. Die is van beide; wordt het toegangsbewijs in de proef vernieuwd, dan moet het nieuwe ook in de gewone opslag staan. Alleen die ene sleutel (`auth`), en
een test bewaakt dat de rest letter voor letter gelijk blijft.
