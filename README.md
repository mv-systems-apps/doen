# Doen

Acties en notities voor één persoon, per map in een eigen bestand in de eigen OneDrive (app-map `Apps/doen`).
Vijfde app naast golf-score, trends, events en thuis; gekloond van thuis.

De gedeelde afspraken voor alle apps staan in de repo
[apps-basis](https://github.com/mv-systems-apps/apps-basis): lees eerst `conventies.md` en `README.md` daar.
Het ontwerp van deze app staat in `ontwerp.md` (de huidige stand); het bouwplan en de geschiedenis per versie in
`bouwlog.md`. Het ontwerp van de nieuwe sync en het bouwplan staan in `doen-ontwerp/`.
Wie de code gaat aanpassen, begint bij `ARCHITECTUUR.md` (indeling van het script, vaste regels, werkwijze).

Stand (7 december 2026): in gebruik; zie `ontwerp.md`.

Tests (overgenomen van thuis, omgezet naar acties):
- `node doen-tests.cjs` — kern (bestand, samenvoegen) en opbouw
- `NODE_PATH=<map> node doen-dom.cjs` — rooktest in jsdom met een gesimuleerde OneDrive (`npm i jsdom fake-indexeddb`
  in die map); `DEEL=…` draait alleen de delen met dat woord in hun nummer of titel;
  `ONDERWERP=sync` (of `sync,mappen`) alleen die onderwerpen; `ONDERWERP=alles` elk onderwerp in een eigen proces, met een overzicht;
  de tests draaien op 12:00 van vandaag, `DATUM=2026-12-28` kiest een andere dag
- `python3 mutaties.py` — sloopt de kern op bekende plekken; elke mutatie moet worden gevangen
- `NODE_PATH=<map> python3 mutaties-dom.py` — hetzelfde voor de schermen (alle DOM-delen in `DELEN`); `python3 mutaties-controle.py` controleert snel dat elke mutatie nog precies één keer aangrijpt
- `python3 test-sw-*.py` — service worker in een echte browser (Playwright)
- `python3 test-opmaak.py` — opmaak in een echte browser
- `python3 test-prestaties.py` — snelheid met veel gegevens en een tragere processor
- `python3 test-toegankelijk.py` — toegankelijkheid (axe, WCAG 2.1 A en AA; `AXE=<pad naar axe.min.js>`)

Na elke wijziging aan de app ook:
`python3 ../apps-basis/check_app.py doen.html --basis ../apps-basis`
