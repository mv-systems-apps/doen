# Stap D3-0: de proef, de huidige schermen op de nieuwe sync

Opzet: `proef-schermen.py` maakt een kopie van de app. Wat een scherm toont komt uit de stand van de nieuwe sync (Teruglezen), elke tik gaat door Vertalen. De oude sync doet daarnaast nog de
bestanden, zodat de schermtests blijven werken. Zonder het echte verkeer en zonder opslag van de nieuwe sync: dat is D3-1. Elk onderdeel van de schermtests draaide apart.

**Uitkomst:** 284 onderdelen, 241 helemaal goed (1998 controles goed, 69 fout). In 18 onderdelen stopte de test halverwege; wat daarna kwam is dus niet bekeken.

| Waarom niet | Onderdelen |
|---|---|
| Archief is één laag geworden; de tests zoeken de oude archiefregels | 22 van onderwerp archief, en 5z31 5zAV 5zB1 5zCR 5zD5 5zFB 5zEZ 5zB6 |
| Een keer van een herhalende actie terug: wordt een losse actie (BZ4), of het hangt daarmee samen (5z84: niet tot op de regel nagegaan) | 5z83 5zFZ 5z84 |
| Ligt aan de proef: hij maakt modellen steeds opnieuw, ruimt dubbele niet op, of gaat over het oude bestand | 5zBV 5z96 5zGO 5z85 5zA4 5zA6 |
| Anders in de nieuwe sync: naam zonder [map] na het verwijderen van een map en de lijst blijft staan; een item met een lijst die niet bestaat staat bij Map?; het veld `vast` van een map bestaat niet meer | 5z87 5z92 5zE2 |
| **Echt probleem** | 5s |

Van de 22 bij archief is per onderdeel de melding bekeken, niet elke regel. Weggooien en Ongedaan maken daar zijn apart nagespeeld en goed.

**Het echte probleem (5s):** een item staat open met niet-opgeslagen tekst en wordt intussen verwijderd; Terugzetten in de melding geeft het item terug zonder die tekst. `terug` haalt alleen het
weggooien weg (BY7) en kijkt niet of het scherm iets anders meegeeft.

**Bij D3-1 te regelen:** de schermen geven een gedane keer een eigen kenmerk, in de nieuwe sync heet hij naar de actie en zijn datum (de proef vertaalt dat). De melding na het verwijderen van een map
noemt [map] nog.

**Snelheid** (Chrome, 4x vertraagd, 2000 acties, zonder opslaan van de nieuwe sync): een wijziging 21 ms (oud 16), met tekenen 57 (oud 43); een map maken 27 (oud 14). De gewone schermmetingen blijven binnen de grens;
die met een groot archief zijn in de proef niet geldig.

**Besloten (29 december):** Ongedaan maken direct na het afvinken van een herhalende actie zet alles terug zoals het was: de keer weg, en datum en vinkje van de herhalende terug. Een gedane keer later
terugzetten (Archief) blijft een losse actie (BZ4). Het vertalen moet die twee dus uit elkaar kunnen houden: Ongedaan maken geeft dat zelf mee.

**Hierna, D3-1 in delen:**
1. **Gebouwd:** Ongedaan maken na afronden (BZ10) en Terugzetten met niet-opgeslagen tekst (BY13). De knop Ongedaan maken bestaat alleen bij Selecteren › Afronden; een gewone tik op het rondje is binnen
   1,5 s terug te tikken en dan is er niets gebeurd.
2. De verborgen schakelaar, standaard uit: de schermen op de nieuwe sync, met zijn eigen opslag en meer vensters. Nog zonder OneDrive.
3. Het echte verkeer eronder, met het wolkje en de meldingen.
