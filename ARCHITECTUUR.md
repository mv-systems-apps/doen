# Architectuur van Doen

Startpunt voor wie (ook een nieuwe chat) de app gaat aanpassen. Wat de app doet en waarom: `ontwerp.md`. De
geschiedenis per versie: `bouwlog.md`. De afspraken voor alle apps: `conventies.md` in apps-basis.

## Bestanden in de repo

- `doen.html` — de hele app: opmaak, schermen en script in één bestand, zonder code van anderen.
- `sw-doen.js`, `manifest.json`, `index.html`, iconen — service worker en installatie.
- Tests: `doen-tests.cjs` (kern), `doen-dom.cjs` met `tests/*.cjs` (schermen in jsdom), `test-*.py` (echte browser),
  `mutaties*.py` (mutatietests), `test-kruis.cjs` (oude en nieuwe versie lezen elkaars bestand). Hoe je ze draait: README.

## Indeling van het script

- **Inhoudsopgave** bovenin het grote script: de blokken in volgorde, met een regel uitleg.
- **Kern** (tussen `== kern ==` en `== einde kern ==`): code zonder DOM (lezen en schrijven van bestanden, handelingen,
  samenvoegen, datums, zoektekens). De kerntests laden alleen dit stuk, met een vaste klok.
- **Blokken**: een onderdeel in één aaneengesloten stuk, met een kop (`== blok Naam ==` met Doet, Geeft, Schermdelen,
  Toestand, Tests) en een einde (`== einde Naam ==`). Een blok mag in de kern liggen. Binnen een blok: geen regels
  langer dan 160 tekens, en de toestand van het blok in één object of een paar benoemde constanten.
- **Padvindersregel**: nieuw werk komt meteen in een blok; bestaande code verhuist naar een blok zodra we eraan werken,
  niet in één grote verbouwing. Wat je aanraakt, laat je netter achter.
- Een kerntest bewaakt de blokken (kop, einde, inhoudsopgave, regellengte) en dat er geen ongebruikte functies of
  constanten in het script staan.

## Gegevens

- Eén centraal bestand (`doen.json`: instellingen, mappen, items zonder map) en één bestand per map (lijsten, items,
  archief) in de app-map van de eigen OneDrive. Elke wijziging is een handeling (zet, nieuw, weg) die lokaal meteen
  geldt en in een wachtrij naar OneDrive gaat; botsingen tussen apparaten worden per veld samengevoegd.
- `SCHEMA` in de code is de enige veldtabel. Details: `ontwerp.md`, hoofdstuk Bestanden en Synchroniseren.

## Vaste regels

- Gegevens van de gebruiker alleen via `textContent` (nooit in `innerHTML`); links alleen https (`veiligeLink`).
- CSP met de hash van het script; `update_cache_version.py --alleen-hash` na elke wijziging aan `doen.html`.
- Geen code van anderen, geen persoonlijke gegevens of namen in code, tests of documentatie.
- Commentaar en `ontwerp.md` zonder datums (een kerntest kijkt); de geschiedenis staat in `bouwlog.md`.
- Lokale opslag alleen voor de donkere stand; de rest in IndexedDB en OneDrive.

## Werkwijze

- Per wijziging een test die faalt op de oude code, en een mutatie die de test vangt (`mutaties.py`, `mutaties-dom.py`;
  `mutaties-controle.py` kijkt of elke mutatie nog precies één keer aangrijpt).
- Versiestempel: datumdeel (hex van JJJJMMDD) en een volgnummer per dag, gezet met `update_cache_version.py --versie`.
- Tijdens het bouwen alleen de geraakte tests; vóór elke push de volledige reeks. De DOM-tests draaien op een vaste
  klok (12:00 van vandaag, of `DATUM=jjjj-mm-dd`), zodat het tijdstip van draaien niet uitmaakt.
- Elke versie krijgt een kop in `bouwlog.md`; wijzigt het gedrag, dan ook `ontwerp.md`.
