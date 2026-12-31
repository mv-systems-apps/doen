# Review van de overstap en van de grens tussen de schermen en de sync (31 december)

Gelezen: alles sinds review10. Geprobeerd in een kopie: schermen die stukgaan terwijl de sync loopt, schermen die in de gegevens knoeien, onzin als handeling, en een bewerkscherm dat niet netjes sluit.

## Uitkomst van de proeven

- Vijf soorten fouten in de schermen (tekenen, het wolkje, meldingen, de lijst, de afgeleide gegevens): eigen wijzigingen gaan nog weg en die van een ander apparaat komen nog binnen.
- Een scherm dat een item in het geheugen verandert of weghaalt: de bewaarde gegevens blijven gelijk.
- Onzin als handeling: geweigerd, en daarna werkt alles nog.
- Blijft het bewerkscherm ten onrechte "bezig", dan gaat een wijziging mee met de volgende ophaalronde (3 minuten, op mobiel 5).

## Hersteld (DOM 5zI1, bouwlog 18od)

1. Stil opnieuw aanmelden (na twintig uur) let alleen op het bewerkscherm en het toevoegvak, niet op andere tekstvakken (naam van een map of lijst, zoeken in het Archief).
2. Een schermfout tijdens een ronde wordt opgevangen, maar staat nergens. Voorstel: in het logboek.
3. Wat nog wacht wordt na het tekenen gedaan (vanBuiten); een fout in het tekenen kan dat uitstellen. Voorstel: eerst doen, dan tekenen.
4. De records die de schermen krijgen zijn te veranderen. Voorstel: bevriezen. Geprobeerd: alle tests van de schermen in de nieuwe app blijven groen.
5. De test van de naad kent de namen, maar niet wat de schermen van proefBron gebruiken. Voorstel: ook een vaste lijst.
6. Na afmelden staat de aanmelding nog in het geheugen tot het herladen.
7. Commentaar dat niet meer klopt: twaalf plekken ("de app gebruikt het nog niet", "alleen het meelopen gebruikt dit"), en ARCHITECTUUR.md noemt de nieuwe sync nog niet.

## Wat nog door elkaar loopt

- De oude sync: de schermen gebruiken er nog 50 namen van. Die vallen weg als de oude sync eruit gaat.
- De keuze tussen oud en nieuw staat op 58 plekken buiten de sync.
- In de module Proef staan het koppelen (welke map, terugzetten, afmelden) en het tonen (wolkje, Instellingen) bij elkaar. Splitsen bij het verwijderen van de oude sync.
