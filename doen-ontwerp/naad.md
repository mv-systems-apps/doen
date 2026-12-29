# De naad tussen de app en de sync (stap 0, papier)

Status: voorstel, nog niet goedgekeurd. Hoort bij logboeken-plan.md (versie 5), hoofdstuk 15, stap 0.

## 1. Waarom

De nieuwe sync vervangt twee modules (Stand en model, Sync). De rest van de app mag daar weinig van merken. Daarom
leggen we vooraf vast welke functies de rest van de app van de sync mag gebruiken: de naad. Alles achter de naad mag
vrij veranderen; alles ervoor blijft staan tot stap F.

## 2. Gemeten: wat de rest van de app nu gebruikt

Gemeten op versie 1352963-005, buiten de modules Stand en model en Sync. De twee modules declareren samen 158 namen;
72 daarvan worden elders gebruikt. De meeste daarvan één of twee keer. De grote gebruikers:

| Naam | Keer gebruikt | In hoeveel modules | Soort |
|---|---|---|---|
| `gekozen` | 180 | 21 | lezen |
| `centraalModel` | 98 | 13 | lezen |
| `modelVan(b)` | 76 | 15 | lezen |
| `notities` | 70 | 15 | lezen |
| `handelen(hs)` | 59 | 11 | schrijven |
| `acties` | 55 | 15 | lezen |
| `wachtrij` | 46 | 9 | lek (zie 5) |
| `sync.*` | 42 | 11 | tonen en bedienen |
| `metDoel(hs, b)` | 40 | 9 | schrijven |
| `itemVan(a)` | 37 | 10 | lezen |
| `kopieVan(b)` | 23 | 9 | "is het er" |
| `gekoppeld` | 20 | 8 | lezen |
| `zoekItem(id)` | 18 | 9 | lezen |
| `planSync` | 16 | 8 | bedienen |
| `nieuweId()` | 13 | 5 | schrijven |
| `huidigModel()` | 11 | 4 | lezen |

De schermen lezen dus per map een model (`modelVan(b)` met `lijsten`, `items`, en de gedane regels) en schrijven met
een lijst handelingen in de oude vorm (`{ actie, soort, id, veld, oud, nieuw, b }`).

## 3. De naad: wat blijft bestaan

Vijf groepen. De namen blijven zoals ze zijn; de inhoud erachter wordt nieuw.

**Lezen (de vorm die de schermen kennen)**

- `centraalModel`: mappen, contexten later, instellingen die meereizen.
- `modelVan(b)`, `huidigModel()`: per map de lijsten, de open items en de gedane items.
- `acties`, `notities`: de twee lijsten van de gekozen map, één keer per wijziging opgebouwd.
- `itemVan(a)`, `zoekItem(id)`.
- `gekozen`, `gekoppeld`.

**Schrijven**

- `handelen(hs)`: voert uit, tekent, legt vast. Blijft synchroon voor het scherm (een tik wacht nergens op).
- `metDoel(hs, b)`: blijft, zolang de schermen per map denken.
- `nieuweId()`.

**Is het er**

- `kopieVan(b)` en `kopieHalen(b)`: in deel 1 staat alles in het geheugen (besluit 7 en 27). Achter de naad wordt
  `kopieVan(b)` "deze map bestaat" en `kopieHalen(b)` meteen klaar. De 31 aanroepen blijven in stap D staan en gaan
  in stap F weg.

**Tonen en bedienen**

- `planSync(...)`: "er is iets te versturen" of "nu synchroniseren".
- `syncStand()` (nieuw, vervangt het los lezen van `sync.*`): geeft de drie standen van het wolkje, het getal,
  `bezig`, `offline`, de laatste fout. De rest van de app leest geen velden van `sync` meer.
- `sync.zoek` (13 keer, zoeken in alle mappen): vervalt, want alles staat in het geheugen.
- `tekenWolk()`, `logboek(regels)`.

**Opslag op het apparaat**

- `bewaar(sleutel, waarde)`, `kvGet`, `kvSet`: ongewijzigd, voor keuzes per apparaat. De sync krijgt eigen
  objectopslag in IndexedDB; daar komt de rest van de app niet.

## 4. De tussenlaag (stap D)

De nieuwe kern kent één boom en handelingen `nieuw`, `zet`, `noem`, `vink`, `volgorde`. De tussenlaag vertaalt in
twee richtingen:

- **Stand → model.** Uit de boom per map de vorm die `modelVan(b)` nu geeft. Gedaan gaat echt om: een gedane regel is
  een item met `klaar`, geen archiefregel meer. De tussenlaag levert de schermen van Gedaan toch de regels die ze
  verwachten.
- **Oude handeling → nieuwe handelingen.** Eén tabel, per oude `actie` en `soort`. Voorbeelden: verplaatsen naar een
  andere map wordt één `zet` op het veld `ouder`; afronden van een herhalende actie wordt een `nieuw` met het
  afgeleide id plus een `zet` op de datum; een vinkje in een notitie wordt een `vink`.
- **Opbouwen per wijziging, niet per scherm.** De tussenlaag bouwt alleen de mappen opnieuw op die een handeling
  raakt (zoals `bouwMapModelNieuw` nu). Dat is de prestatie-eis voor stap D, met een meting.

De tabel van de vertaling wordt geschreven vóór stap D, samen met de opdeling D0–D8.

## 5. Lekken: wat nu langs de naad gaat

Deze namen worden buiten de twee modules gebruikt en horen daar niet. Ze worden in stap D en E gedicht.

| Naam | Waar | Wat ermee gebeurt |
|---|---|---|
| `wachtrij` | Opslag (10), Backup (6), Start (4), Aanmelden (3), drie losse | achter `syncStand()` en een functie "wat wacht er"; Backup in stap E |
| `kopieVan` | Mappen (7), Bewerkscherm (6), zes andere | blijft tot stap F (zie 3) |
| `kopieHalen` | Bewerkscherm (3), Mappen (2), drie andere | idem |
| `bouwModel` | Backup (3), Instellingen (2), vier andere | wordt `standOpnieuw()` achter de naad |
| `modellen`, `kopieen`, `centraalKopie` | samen 15 keer | weg; lezen via `modelVan` |
| `OPSLAG`, `graph` | Backup (8), Aanmelden (3) | de backup krijgt in stap E eigen functies in de opslaglaag |

## 6. Bewaking

- Een kerntest "de naad": buiten de modules van de sync komen alleen de namen uit hoofdstuk 3 voor. De lijst van
  uitzonderingen begint met de lekken uit hoofdstuk 5 en moet leeg zijn bij de overstap.
- De kerntest "geen ongebruikte functies" krijgt op de tak de lijst van functies van de nieuwe kern die nog wachten.

## 7. Open keuzes

1. `syncStand()` als enige ingang voor het tonen (voorstel), of de velden van `sync` laten staan.
2. De kerntest op de naad nu al op de hoofdtak zetten met de huidige lekken als uitzondering (voorstel), of pas op de
   tak.
