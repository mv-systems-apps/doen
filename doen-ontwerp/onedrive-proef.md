# De OneDrive-proef (stap 0, opzet)

Status: voorstel, nog niet goedgekeurd. Hoort bij logboeken-plan.md (versie 5), hoofdstuk 15, stap 0.

## 1. Doel

Het plan leunt op een paar eigenschappen van OneDrive en de browser die we niet zeker weten. De proef meet ze, zodat
de opslagtabel (vóór stap C) op feiten staat. Voor de kern (stap A en B) is de uitslag niet nodig.

## 2. Vorm

- Eén losse testpagina, `proef.html`, naast de app. Geen onderdeel van de app, geen service worker, niet in het menu.
- Geen eigen aanmelding. De pagina staat op hetzelfde adres als de app en leest de aanmelding die de app op het
  apparaat bewaart, alleen-lezen. Is die verlopen, dan zegt de pagina: open eerst de app. (De app meldt aan met het
  adres van `doen.html`; een tweede pagina kan dat niet zonder een extra adres bij Microsoft.)
- De pagina schrijft alleen in een eigen submap `proef/` van de app-map. De bestanden van de app worden niet gelezen
  en niet geraakt. Eén knop ruimt `proef/` weer op.
- Geen persoonsgegevens: de inhoud van de testbestanden is vaste tekst en toevalsgetallen.
- Eén knop per meting, en één knop "Alles". De uitslag staat als tabel op het scherm, met een knop Kopiëren, zodat
  je de uitslag in de chat kunt plakken.
- Zelfde regels als de app: geen code van derden, CSP met hash, alleen textContent.
- Na de proef gaat de pagina weer uit de repo.

## 3. De metingen

| Nr | Vraag | Hoe | Waarom het telt |
|---|---|---|---|
| 1 | Werkt "alleen aanmaken" bij een gewone PUT? | twee keer dezelfde naam met `conflictBehavior=fail`; verwacht 201 en dan 409 | logbestanden en de kop (het slot) |
| 2 | En bij twee tegelijk? | twee PUT's in dezelfde tel, 20 keer; precies één 201 per keer | gelijktijdig samenvoegen |
| 3 | En na een zoekgeraakt antwoord? | PUT afbreken na verzenden, dan opnieuw; 409, en de inhoud is de eerste | herhalen zonder dubbel werk |
| 4 | Ook met keepalive? | meting 1 met `keepalive: true` | versturen bij verbergen |
| 5 | Staat de grootte of een hash in het antwoord? | velden `size` en `file.hashes` na een PUT | controle na schrijven |
| 6 | Staat een net geschreven bestand meteen in een lijstverzoek? | PUT, direct `children`; herhalen tot het er staat; tijd meten | ophalen mist geen werk |
| 7 | Ook vanaf een ander profiel? | profiel A schrijft, profiel B leest de lijst (met de hand, twee apparaten) | idem, tussen apparaten |
| 8 | Paginering en downloadlinks | 250 kleine bestanden; `@odata.nextLink`; `@microsoft.graph.downloadUrl` in de lijst | één lijstverzoek per ronde |
| 9 | eTag-controle op één bestand | `If-Match` met een oude eTag; verwacht 412 | generatie.json wisselen |
| 10 | Twee verzoeken met keepalive bij verbergen | bij `visibilitychange` twee PUT's; na terugkomen kijken of beide er staan | logbestand en wijzer bij verbergen |
| 11 | De tijd van OneDrive | kop `Date` en `lastModifiedDateTime` naast de klok van het apparaat | de klok begrenzen |
| 12 | Strikt wegschrijven in IndexedDB | transactie met `durability: 'strict'`; duur meten, 100 keer | vastleggen na een tik |
| 13 | Blijft een profiel een week aangemeld? | een profiel 7 dagen niet openen, dan de app openen; meldt hij stil aan of vraagt hij om aanmelden | een week zonder gebruik |

Meting 7, 10 en 13 vragen iets van jou (twee apparaten, de app verbergen, een week wachten). De rest loopt vanzelf.

## 4. Waar en hoe vaak

- Telefoon (Edge Android): alles, meting 10 is daar het belangrijkst.
- Laptop (Edge): alles behalve 10; meting 2 het liefst met twee profielen tegelijk.
- Meting 1 tot en met 6, 8, 9, 11 en 12 samen: naar schatting twee tot drie minuten en een paar honderd kleine
  verzoeken, één keer per apparaat. Geen herhaling nodig.

## 5. Wat we met de uitslag doen

Elke meting heeft een uitkomst "zoals gehoopt" of "anders". Bij "anders" staat in de opslagtabel wat de sync dan
doet (bijvoorbeeld: geen keepalive voor de wijzer, of zelf de grootte nalezen). Er is geen uitslag die het plan
onmogelijk maakt; wel kan een antwoord een schrijfactie trager of omslachtiger maken.

## 6. Open keuze

Hoe de pagina aan zijn aanmelding komt:

- A (voorstel): `proef.html` staat tijdelijk in de repo op de hoofdtak, naast de app, en leent de aanmelding van de
  app (alleen-lezen). Niets te regelen bij Microsoft. De repo is openbaar; de pagina bevat niets persoonlijks.
- B: de pagina meldt zelf aan. Dan moet er bij Microsoft een tweede adres bij de app-registratie komen, met de hand.
