# doen

Acties en notities voor één persoon, per map in een eigen bestand in de eigen OneDrive (app-map `Apps/doen`).
Vijfde app naast golf-score, trends, events en thuis; gekloond van thuis.

De gedeelde afspraken voor alle apps staan in de repo
[apps-basis](https://github.com/mv-systems-apps/apps-basis): lees eerst `conventies.md` en `README.md` daar.
Het ontwerp van deze app staat in `ontwerp.md` (met het bouwplan in §12).

Stand (29 november 2026): in opbouw. Stap 1 (aanmelden met de app-map, schrijven met If-Match) is beproefd;
stappen 2 t/m 11 zijn gedaan: opslag in de eigen app-map, een bestand per map, het tabblad Mappen, het tabblad
Lijsten (lijsten, notities, Afgerond), het bewerkscherm met Lijst-veld en omzetten, verplaatsen tussen mappen,
mappen verwijderen, zoeken over alle mappen (`/`) en het mapscherm met zoeken en toevoegen. Backups per bestand volgen (bouwplan §12 in ontwerp.md).

Tests (overgenomen van thuis, omgezet naar acties):
- `node doen-tests.cjs` — kern (bestand, samenvoegen) en opbouw
- `NODE_PATH=<map> node doen-dom.cjs` — rooktest in jsdom met een gesimuleerde OneDrive (`npm i jsdom fake-indexeddb`
  in die map); `DEEL=…` draait alleen de delen met dat woord in hun nummer of titel
- `python3 mutaties.py` — sloopt de kern op bekende plekken; elke mutatie moet worden gevangen
- `NODE_PATH=<map> python3 mutaties-dom.py` — hetzelfde voor het bewerkscherm (DOM-test 5z84)
- `python3 test-sw-*.py` — service worker in een echte browser (Playwright)
- `python3 test-opmaak.py` — opmaak in een echte browser
- `python3 test-prestaties.py` — snelheid met veel gegevens en een tragere processor

Na elke wijziging aan de app ook:
`python3 ../apps-basis/check_app.py doen.html --basis ../apps-basis`
