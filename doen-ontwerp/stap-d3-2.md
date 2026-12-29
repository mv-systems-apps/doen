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
3. Het blok Synchroniseren in Instellingen: (open)
