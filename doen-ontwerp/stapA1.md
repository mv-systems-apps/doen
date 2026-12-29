# Stap A1 van de nieuwe sync: formaat, sleutel en velden (voorstel)

Status: voorstel, nog niet goedgekeurd. Hoort bij logboeken-plan.md (versie 5) hoofdstuk 15 stap A en bij
regeltabel.md (versie 5). Tak: `sync-logboeken`.

## 1. Opdeling van stap A

- **A1 (dit voorstel):** de sleutel, de patronen (id, veldnaam, waarde), het formaat van een handeling, en het
  toepassen van `nieuw` en `zet` op gewone velden, met onvolledige records.
- **A2:** tekstvelden met `voort` en `noem`, de vinkvelden, en de handeling `volgorde`.
- **A3:** de boom (effectieve ouder, ?-knopen, zichtbaar, sortering), `herhaalt`, `isAfgerond`, het afgeleide id, de
  klok met `begrens`, en samenpersen.

Elke stap bouwt op de vorige en krijgt zijn eigen voorstel.

## 2. Welke regels A1 dekt

Regeltabel A1 tot en met A7 en A9; tabel B, de rijen `nieuw` en `zet` (gewone velden); C2 (volledig en onvolledig);
G (veldtabel, ids, veldnamen en waarden); L (sleutel in tekst, profiel-id, de vorm van `nieuw` en `zet`).

Niet in A1: A8 (publiceren en ontbinden: opslaglaag), D (tekst en vinkjes), C3 tot en met C7 (de boom), E, H, I.
Een `zet` op een tekstveld of een `vink` wordt in A1 nog geweigerd met "nog niet gebouwd", zodat een test hem niet
per ongeluk als gewoon veld behandelt.

## 3. De functies

Alle functies zijn zuiver en synchroon: geen DOM, geen opslag, geen klok. Ze staan in de kern van doen.html in een
eigen blok met vaste kop.

| Functie | Wat hij doet | Regel |
|---|---|---|
| `sleutelVan(hlc, profiel)` | maakt een sleutel `[hlc, profiel]` | A3 |
| `sleutelTekst(s)` / `sleutelLees(tekst)` | naar en van `"1797673456789.k3m9x2ab"`; lezen weigert alles wat niet precies past | L |
| `sleutelHoger(a, b)` | eerst de hlc als getal, dan de profiel-id in codepunt-volgorde | A3 |
| `profielGeldig(p)` | 8 tekens a-z en 0-9, niet beginnend met 0; `omzet` mag | L |
| `idGeldig(id)` | 3 tot 12 tekens, niet beginnend met 0, met nul tot drie keer `.` + periode | G |
| `vraagIdVorm(id)` | de vorm van een ?-id (of het als ouder klopt, komt in A3) | G |
| `veldnaamGeldig(naam)` | 1 tot 40 tekens, begint met een letter; `vink.` en `link.` in hun patroon | G |
| `waardeGeldig(veld, waarde)` | per veld uit de veldtabel; een onbekend veld: tekst tot 100.000 bytes | G, A7 |
| `handelingLees(ruw, profielVanBestand)` | van de vorm in het logbestand naar een handeling met sleutel; ongeldig geeft `null` met een reden | L, B |
| `regelToe(record, handeling)` | geeft een nieuw record terug, of hetzelfde als er niets verandert | A2, A4, A9, B, C2 |
| `afspelen(stand, handelingen)` | hetzelfde over een stand (id → record); geeft ook wat verviel, met reden | A1, A5, A6 |
| `isVolledig(record)` | `soort` is gevuld | C2 |

**De vorm van een record in het geheugen:** `{ id, velden }`, met per veld `[waarde, hlc, profiel]`. Ook `soort` is
zo'n veld. Dat is de compactste vorm die per veld de sleutel bewaart, en hij is direct om te zetten naar de
canonieke vorm van een stuk (opslagtabel, later).

**Twee bijzonderheden van `regelToe`:**

- `soort` komt alleen uit een `nieuw`, en bij twee `nieuw`s houdt hij de laagste sleutel (C2). Alle andere velden:
  de hoogste sleutel wint (A4).
- Gelijke sleutel met een andere waarde (kan alleen door een fout): de hoogste waarde in codepunt-volgorde wint, en
  `afspelen` telt het geval.

## 4. De tests

**Vaste scenario's**, één of meer per regel: elke rij van de veldtabel met een geldige en een ongeldige waarde; een
id dat met 0 begint; een `nieuw` met één ongeldig veld (dat veld vervalt, de rest geldt); een `nieuw` met een
onbekende soort (vervalt als geheel); een `zet` op een record dat nog niet bestaat (onvolledig record); een `zet` van
`soort` (vervalt); een onbekend veld (bewaard, met sleutel); een leeggemaakt veld (houdt zijn sleutel); twee `nieuw`s
op hetzelfde id; gelijke sleutel met een andere waarde.

**Eigenschapstests**, met een eigen generator van willekeurige handelingen (ook ongeldige) en een vast zaadje per
run, zodat een fout altijd na te spelen is:

- elke volgorde van toepassen geeft dezelfde stand (alle volgordes bij 5 handelingen; 500 willekeurige schuddingen
  bij 60);
- twee keer toepassen geeft hetzelfde als één keer;
- elke snede geeft dezelfde stand als alles in één keer;
- geen record verdwijnt, en `regelToe` wijzigt nooit het record dat hij kreeg (bevroren invoer).

**Mutaties:** elke regel krijgt een mutatie die hem omkeert (laagste in plaats van hoogste sleutel, profiel niet
meevergelijken, hlc als tekst vergelijken, een ongeldig veld laat de hele `nieuw` vervallen, enzovoort). Elke mutatie
moet door een test gevangen worden.

**Prestatie:** 50.000 handelingen toepassen op een lege stand, met een norm (voorstel: binnen 250 ms op de
testmachine), zodat de vorm van het record vanaf het begin goed is.

## 5. Wat A1 niet verandert

De app zelf doet nog niets met deze functies: geen scherm, geen opslag, geen OneDrive. De kerntest "geen ongebruikte
functies" krijgt een lijst van functies van de nieuwe kern die nog op hun aansluiting wachten; die lijst moet leeg
zijn bij de overstap.

## 6. Keuzes

1. Waar de tests staan: in een eigen bestand `sync-tests.cjs` naast `doen-tests.cjs` (voorstel), of erbij in
   `doen-tests.cjs`.
2. De namen: zonder voorvoegsel zoals hierboven (voorstel; `pasToe` en `pasAllesToe` bestaan al in de oude sync,
   daarom `regelToe` en `afspelen`), of alles met een voorvoegsel.
3. De prestatienorm van 250 ms voor 50.000 handelingen.
