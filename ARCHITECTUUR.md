# Architectuur van Doen

Startpunt voor wie (ook een nieuwe chat) de app gaat aanpassen. Wat de app doet en waarom: `ontwerp.md`. De
geschiedenis per versie: `bouwlog.md`. De afspraken voor alle apps: `conventies.md` in apps-basis.

## Bestanden in de repo

- `doen.html` — de hele app: opmaak, schermen en script in één bestand, zonder code van anderen.
- `sw-doen.js`, `manifest.json`, `index.html`, iconen — service worker en installatie.
- Tests: `doen-tests.cjs` (kern), `doen-dom.cjs` met `tests/*.cjs` (schermen in jsdom), `test-*.py` (echte browser),
  `mutaties*.py` (mutatietests), `tests/oud-bestand.js` (de oude bestandsvorm, alleen voor testgegevens). Hoe je ze draait: README.

## Indeling van het script

- **Inhoudsopgave** bovenin het grote script: de modules en de blokken in volgorde.
- **Modules**: alle code staat in een module (`== module Naam ==` met Doet, tot `== einde module Naam ==`), in de kern
  of in het blok Zoeken. De volgorde is die van het laden en ligt vast: wat bij het laden iets nodig heeft, staat erna,
  en luisteraars op hetzelfde doel en dezelfde gebeurtenis lopen in de volgorde van het bestand. Wie code naar een
  andere module verplaatst, controleert dus die twee dingen (en draait alle tests).
- **Kern** (tussen `== kern ==` en `== einde kern ==`): code zonder DOM (lezen en schrijven van bestanden, handelingen,
  samenvoegen, datums, zoektekens). De kerntests laden alleen dit stuk, met een vaste klok.
- **Blokken**: een onderdeel binnen de kern of een module, met een kop (`== blok Naam ==` met Doet, Geeft, Schermdelen,
  Toestand, Tests) en een einde (`== einde Naam ==`). Binnen een blok: geen regels langer dan 160 tekens, en de
  toestand van het blok in één object of een paar benoemde constanten.
- **Padvindersregel**: nieuw werk komt meteen in een blok in de juiste module; wat je aanraakt, laat je netter achter.
- Kerntests bewaken de modules (kop, einde, inhoudsopgave, geen code erbuiten), de blokken (kop, einde, inhoudsopgave,
  regellengte) en dat er geen ongebruikte functies of constanten in het script staan.

### De modules

| Module | Doet |
|---|---|
| Basis | Kleuren, iconen, meldingsnamen, vaste waarden en kleine hulpfuncties die overal gebruikt worden. |
| Kern | Code zonder DOM: formaat en velden (SCHEMA), lezen en schrijven, handelingen, gedeelde instellingen, samenvoegen, datums en acties; met het blok Zoektekens. |
| Opslag op het apparaat | IndexedDB: sleutel en waarde, de wachtrij op het apparaat, de stand tussen vensters. |
| Toestelopslag van de nieuwe sync | De eigen IndexedDB van de sync: laden, wegschrijven en overnemen tussen vensters. |
| OneDrive van de nieuwe sync | De verzoeken naar OneDrive en het ritme: ophalen, versturen, herstellen, samenvatten en opruimen. |
| Bron van de nieuwe sync | Eén ingang voor de app: handelingen erin, modellen eruit; en de backup. |
| Schermbasis | Meldingen, de terugknop en lagen, deelschermen, tabbladen, de donkere stand en alles opnieuw tekenen. |
| Aanmelden en netwerk | Aanmelden bij Microsoft (PKCE), Graph-verzoeken met tijdsgrens, afmelden, de app-map en de status in Instellingen. |
| Instellingen per apparaat | KEUZES: elke instelling die per apparaat bewaard wordt, met lezen en bewaren, en de variabelen waarin de stand staat. |
| Nieuwe versie | Een nieuwe versie ophalen en herladen, de service worker en het kanaal tussen vensters. |
| Stand en model | De kopieën van de bestanden, de gekozen map, het model opbouwen, handelen (een wijziging uitvoeren en bewaren) en het laden bij de start. |
| Koppeling | De schermen op de nieuwe sync: openen, handelen, het wolkje, terugzetten en afmelden. |
| Logboek | Het logboek van wat de app stil rechtzette. |
| Bouwstenen | Gedeelde schermdelen: klapkoppen, de bevestigvraag, de keuzelijst, de datumregel, Toon meer, focus onthouden, Ongedaan maken. |
| Regels | Een actie- of notitieregel opbouwen: periodekleuren, de naam met link en tekens, punaise, vlag, uitgesteld, prioriteit, het geheugen van regels. |
| Tabblad Gedaan | Gedaan en archief: de tijdlijn of per lijst, de filters, het Gedaan-venster, terugzetten, opnieuw en weggooien. |
| Selecteren | Meer regels tegelijk kiezen en behandelen, in Gedaan en in Lijsten. |
| Leesvenster en bewaren als tekst | Het leesvenster van een item, map of lijst, een notitie kopiëren (met de zwevende melding), en notities bewaren als tekstbestand of zip. |
| Vegen en menu's op een regel | Vegen, lang indrukken, dubbeltikken, gebaren op koppen en filters, en het menu van een regel. |
| Formaat en schermtoetsenbord | Eén luisteraar voor een ander formaat met taken in vaste volgorde, de zichtbare hoogte, en bijhouden of het schermtoetsenbord open is. |
| Notities en tekstvakken | De knop + bij een tekstvak, de notitieknoppen, lijstjes, de leesstand, meegroeiende vakken en de cursor in beeld. |
| Tabblad Mappen | Het mappenscherm, het mapscherm en het lijstscherm, een map bewerken en favorieten. |
| Vensterkop | De kop van het bewerkscherm, het Gedaan-venster en het leesvenster: merkknoppen, prioriteit, en indelen als het krap wordt. |
| Muis | Knoppen bij de muis, de instelbare menu's en slepen. |
| Toetsenbord | Sneltoetsen, met de pijltjes door de regels, de focus op een regel, het overzicht van sneltoetsen en de hints. |
| Titelbalk | De knoppen in de titelbalk (inklappen, indeling, licht en donker, smal venster) en het menu van de titelbalk. |
| Zoeken (blok) | Zoeken in beeld en in alle mappen, geel markeren en het zoekmenu. |
| Vinkje starten (blok) | `[` en een spatie aan het begin van een regel in de notitie wordt een open hokje. |
| Opslag verhuizen (blok) | Eén keer per apparaat de keuzes, het logboek en de aanmelding uit de opslag van de vorige versie; de gegevens beginnen schoon. Kan weg als elk apparaat over is. |
| OneDrive opruimen (blok) | De regel onder Gegevens die weghaalt wat er van eerdere versies naast de map `gegevens` staat. |
| Gelijke namen (blok) | Open items met dezelfde naam, met een teken in de regel. |
| Zoekresultaat (blok) | De koppen bij zoeken, op Lijsten en in het Archief gelijk. |
| Tabblad Lijsten | De filters, de blokken per lijst, lijsten beheren, tekenen, afvinken, de gekozen lijst, toevoegen en de knop links in een zoekvak. |
| Tags en keuzegroepen | Het taglijstje bij # in een tekstvak (plaatsen, toetsen, bronnen) en keuzegroepen als één Tab-stop met pijltjes. |
| Zoekvak, toevoegen en toetsen | De knoppen 📥 en + in een zoekvak, het taglijstje aan de zoekvakken koppelen, en Enter, Ctrl+Enter en de zoektekens in het zoekvak van Lijsten. |
| Bewerkscherm | Het bewerkscherm van een actie of notitie, met de gedeelde controles, de knoppen in de kop, verplaatsen en het klad. |
| Tabblad Instellingen | Het tabblad Instellingen tekenen en bedienen: weergave, donker, vegen, logboek, adviezen. |
| Lokale backup en terugzetten | De lokale backup, de backups in OneDrive bekijken, het logboek en terugzetten. |
| Vegen tussen tabbladen | Vegen over het scherm, de tabbalk, de titelbalk en de zoekbalk: naar een ander tabblad of filter. |
| Levenscyclus, testhaak en start | Terugkomen in de app, online en offline, fouten loggen; wat de tests van buiten mogen aanroepen; het opstarten. |

## De schermen en de sync

- De app draait op de nieuwe sync; de oude is eruit. Op OneDrive staat alles in de map `gegevens` van de app-map: een map per stand (`stand1`, `stand2`: een hoger nummer na terugzetten) en `backups`. Op het apparaat: de opslag `doen` (keuzes, aanmelding, logboek) en `doen-gegevens` (de sync). Tests zetten hun gegevens in de oude bestandsvorm klaar: `metOud` (test-hulp.cjs) plakt daarvoor `tests/oud-bestand.js` in de kern.
- Schermen wijzigen gegevens alleen met `handelen`. Wat ze te zien krijgen (de modellen) is alleen te lezen: de records zijn bevroren.
- Een fout in een scherm raakt de sync niet (`syncScherm`) en staat in het logboek.
- Welke namen de schermen van de sync gebruiken ligt vast in `doen-tests.cjs` (NAAD, LEKKEN en BRON_BUITEN).
- Iets nieuws bewaren (een nieuw veld) is werk aan de sync: het Synckern, Teruglezen en Vertalen, met eigen tests.
- Wat een schermwijziging in de sync kan breken, en wat dat bewaakt:
  - Een veld of handeling die de sync niet kent wordt niet bewaard. Elke DOM-reeks eindigt met de controle dat geen scherm zoiets stuurde (testhaak `onbekend`).
  - Een nieuwe geldige waarde voor een bestaand veld laat een apparaat met een oudere versie vervallen. De regels zijn met een afdruk vastgepind aan `SYNC_REGELVERSIE` (`sync-tests.cjs`, `REGELS_AFDRUK`): faalt die test, ga dan na of de vorige versie de nieuwe waarde aanneemt, en hoog anders de regelversie op.
  - Bij het starten zet `syncSchermKlaar` vaste schermdelen klaar; een ontbrekend deel wordt overgeslagen en een fout daar houdt het openen van de gegevens niet tegen.
  - `syncTypt` bepaalt of het apparaat mag overstappen na een teruggezette backup: het bewerkscherm, het toevoegvak, een tekstveld met focus en elk open venster met invoervelden tellen.
  - Versturen bij het verlaten van de app: de bron seint zelf wat stil klaarstond (`verborgen`), los van de volgorde waarin schermen opruimen.
  - `syncSync` gaat na of er een backup is teruggezet en maakt de dagbackup, ook als het tekenen struikelt.
  - Herladen voor een nieuwe versie en het sluiten van een tabblad bieden eerst aan wat getypt is (`bewaarNu`); wie het bewerkscherm ombouwt houdt dat in stand.

## Gegevens (oude app)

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
