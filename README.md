# doen

Acties en notities voor één persoon, per context in een eigen bestand in de eigen OneDrive (app-map `Apps/doen`).
Vijfde app naast golf-score, trends, events en thuis; gekloond van thuis.

De gedeelde afspraken voor alle apps staan in de repo
[apps-basis](https://github.com/mv-systems-apps/apps-basis): lees eerst `conventies.md` en `README.md` daar.
Het ontwerp van deze app staat in `ontwerp.md` (met het bouwplan in §12).

Stand (29 november 2026): in opbouw. Stap 1 (aanmelden met de app-map, schrijven met If-Match) is beproefd;
stap 2 (klonen van thuis), stap 3 (snoeien) en stap 4 (opslag in de app-map, eigen app-registratie) zijn gedaan:
het Doen-scherm van thuis met Gedaan, Instellingen en de hele synchronisatie, nu in de eigen app-map. De contexten, lijsten en notities volgen (bouwplan §12).

Tests (overgenomen van thuis, omgezet naar acties):
- `node doen-tests.cjs` — kern (bestand, samenvoegen) en opbouw
- `NODE_PATH=<map> node doen-dom.cjs` — rooktest in jsdom met een gesimuleerde OneDrive (`npm i jsdom fake-indexeddb`
  in die map); `DEEL=…` draait alleen de delen met dat woord in hun nummer of titel
- `python3 mutaties.py` — sloopt de kern op bekende plekken; elke mutatie moet worden gevangen
- `python3 test-sw-*.py` — service worker in een echte browser (Playwright)
- `python3 test-opmaak.py` — opmaak in een echte browser
- `python3 test-prestaties.py` — snelheid met veel gegevens en een tragere processor

Na elke wijziging aan de app ook:
`python3 ../apps-basis/check_app.py doen.html --basis ../apps-basis`
