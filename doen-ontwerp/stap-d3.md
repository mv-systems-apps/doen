# Stap D3: Archief op één laag

In ontwerp. Nu zijn er twee soorten gedane dingen (net gedaan, en gearchiveerd en ingekort); in de nieuwe sync blijft elk gedaan item een volledig item.

## Al besloten

- Terugzetten kan en Gedaan bijhouden vervallen; alles blijft compleet en kan altijd terug.
- Opnieuw vervalt.
- Gedaan gaat overal Archief heten.
- Een tik opent altijd eerst het leesvenster, met het potlood om te wijzigen en met Terugzetten. Vegen, het menu en de knoppen bij de muis blijven zoals ze zijn.
- Het zoekvak in Archief blijft en kan hetzelfde als op Lijsten: ook `@map` en `=lijst`. De indeling (per periode of per lijst) blijft bij het zoeken.
- De prullenbak komt in Instellingen, bij Gegevens: alle mappen bij elkaar, het laatst weggegooide bovenaan, 90 dagen, met Ouder tonen onderaan. Een tik laat het item lezen; Terugzetten zet het op zijn oude plek.
- Het nieuwe Archief komt eerst alleen in de proef; de gewone app houdt Gedaan tot de overstap (30 december).
- Eén bewerkscherm voor open en gedaan, met bij een gedaan item een regel wanneer het gedaan is, aan te passen. Dat komt samen met D4; tot dan opent het potlood in de proef het huidige venster (30 december).

## Bouwvoorstel (akkoord 30 december)

1. **Gebouwd** (DOM 5zGY). Eén soort gedaan: in de proef is elk gedaan item compleet, dus Opnieuw komt er niet meer voor en de twee instellingen zijn weg. Een tik opent altijd eerst het leesvenster; het heet overal Archief.
   Net teruggezet in het leesvenster: het potlood opent dan het gewone bewerkscherm (ook in de gewone app; het deed daar niets).
2. **Gebouwd** (DOM 5zGZ). Zoeken met `@map` en `=lijst`, ook `@map =lijst`, `/=lijst` en met een zoekterm of tag erachter; de keuzes boven de balk zoals op Lijsten.
   Zonder zoekterm staat er alles wat daar gedaan is. De indeling, de filters en selecteren gelden dan voor die map of lijst; je blijft in de gekozen map.
3. **Gebouwd** (DOM 5zH1). De prullenbak in Instellingen, onder Gegevens: alleen lezen en terugzetten, ook als de map of lijst er niet meer is (dan zonder). Een herhalende keer die weer open ging staat er niet in. Weggegooide mappen en lijsten zelf staan er ook niet in. Definitief verwijderen is een eigen stap na de overstap, als de sync zich bewezen heeft (30 december).
4. **Klaar** (DOM 5zGW). De grote controle zet ook terug uit het Archief en de prullenbak, gooit gedane items weg en kijkt of de prullenbak op beide apparaten gelijk en volledig is. Twaalf reeksen van acht dagen zonder fout; hij vond onderweg dat de prullenbak niet openging als de sync juist iets ophaalde (hersteld).
   Snelheid met 5000 gedane en 5000 weggegooide items, viermaal vertraagd: Archief openen 68 ms, alles uitklappen 152 ms, zoeken 31 tot 62 ms, prullenbak openen 113 ms, met Ouder tonen 140 ms.
