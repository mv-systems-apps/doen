# Stap D3-1: de schakelaar, de schermen op de nieuwe sync

In ontwerp. Deel 1 (vertalen) is gebouwd, zie stap-d3-0.md.

## Gemeten in de code (29 december)

- De schermen zelf raken de oude sync weinig: buiten Sync en Stand en model komt `wachtrij` vooral voor in Lokale backup (10), Mappen (3) en Aanmelden (3); de kopieën in Mappen (9), Lokale backup (8), Bewerkscherm (6) en
  Instellingen (4). De rest loopt via `centraalModel`, `modelVan` en `handelen`.
- Er moet dus één plek komen die zegt waar de gegevens vandaan komen, onder: laden bij de start, `modelVan`, `handelen`, opnieuw opbouwen, terugkomen in beeld, een nieuwe dag, en een ronde plannen.
- De nieuwe opslag heeft al: één venster dat de baas is, overnemen, opnieuw proberen als bewaren mislukt, meeverversen in een ander venster.
- Lokale backup en terugzetten horen bij stap E: met de schakelaar aan doen die het nog niet.

## Keuzes

1. **Een aparte proefkopie.** Bij het begin krijgt de nieuwe sync een kopie van alles van dat moment; wat er daarna in de proef gebeurt raakt de gewone gegevens nooit. De oude sync staat in de proef stil. In de
   titelbalk staat dan steeds "Proef". Niet dubbel bijhouden: een fout zou dan in de echte gegevens komen, en na het verbouwen van Archief past het niet meer.
2. **Een knop Proef openen** in Instellingen, onder Meelopen; verborgen tot de proef af is. De app opent opnieuw met de proefkopie; na sluiten en openen is het weer de gewone app. De app wisselt dus nooit
   tijdens het gebruik van sync.
3. **Bij opnieuw openen verder met dezelfde proefkopie.** In Instellingen, alleen in de proef, een knop Opnieuw beginnen: een verse kopie van de gewone gegevens.

## Hoe het gebouwd wordt (voorstel)

- **Eigen opslag, helemaal los.** De proef opent met een eigen adres (`?proef`) en dan een eigen `doen-proef` in plaats van `doen`, plus een eigen toestelopslag. Alles wat de app op het apparaat bewaart, ook de keuzes,
  gaat daarheen. De gewone gegevens zijn daardoor ook bij een fout niet te raken. Bij het begin worden de keuzes en de gegevens één keer gekopieerd, alleen lezend.
- **Eén plek die zegt waar de gegevens vandaan komen** (blok Bron): laden, modellen geven, handelen, opnieuw lezen, een nieuwe dag, terugkomen. In de gewone app doet die precies wat er nu gebeurt.
- **De gewone sync staat stil:** geen ronde, geen verzoek naar OneDrive, wachtrij en kopieën leeg.
- **Lezen en schrijven** via Teruglezen en Vertalen, met het nagaan (BY11) erbij; wat niet overkomt staat in het logboek.
- **Doet het in de proef nog niet:** synchroniseren (deel 3), Backups en terugzetten (stap E), bewaartijden van Gedaan. Die knoppen zijn daar niet te zien.

**Stappen:**

- 2a. **Gebouwd** (module Bron van de nieuwe sync, bron-tests.cjs). Beginnen gaat in één schrijfopdracht, dus nooit een halve kopie. Neemt een ander venster over terwijl er nog iets geschreven moest worden, dan
  doet het eerste venster dat daarna opnieuw. Met 2000 items in node: beginnen 160 ms, openen 55 ms, een wijziging 2 ms. De kopie wacht nu als onverstuurd werk; in deel 3 wordt dat een echte basis op OneDrive.
- 2b. **Gebouwd** (module Proef, DOM 5zGQ): het adres `?proef`, eigen opslag en eigen seinkanaal, Proef in de titelbalk, de gewone sync stil. De gewone opslag wordt één keer gelezen en nooit geschreven; elk verzoek
  naar buiten wordt geweigerd. `kopieVan` zegt in de proef van elke map die bestaat dat hij er is. Afmelden ruimt ook de proef op.
- 2c. **Gebouwd** (DOM 5zGR). Een venster dat je aanraakt neemt over; wat het andere doet komt vanzelf binnen, ook in een open bewerkscherm. Een wijziging in een venster dat de baas niet is, komt een tel later. Op de
  achtergrond gebeurt er niets; terug in beeld wordt er meteen gelezen. Gaat de opslag bij het openen niet, dan een melding met Opnieuw proberen. Wat bij een herstel hoort (rem, hersteld, geweigerd) komt in deel 3.
- 2d. **Gebouwd.** Opnieuw beginnen staat in de proef onder Gegevens, met een vraag; andere vensters laten de opslag los en herladen een tel later. Een map die niet op dit apparaat staat is leeg in de proef, met een
  melding (in deel 3 haalt het begin alles van OneDrive). Proef openen is er nog niet.

## De grote controle van de proef (29 december)

Elk onderdeel van de schermtests apart, in de echte proef (`IN_PROEF=1`): 286 onderdelen, 156 helemaal goed, 1614 controles goed en 280 fout; 57 onderdelen stopten halverwege. De rest naast de uitkomst van D3-0
(daar deed de oude sync de bestanden nog, en slaagden 241 van de 284):

| Waarom niet | Onderdelen |
|---|---|
| Gaat over synchroniseren, aanmelden, de wachtrij of twee vensters van de oude sync | 58 van sync, en 5k 5z35 5z75 5zDE 5zEO |
| Gaat over backups, terugzetten of het bestand zelf | 16 van gegevens |
| Kijkt in het bestand op OneDrive of naar de kopie | 5z81 5z85 5z87 5z93 5z91 5zE2 5zE8 5zCF 5zAH 5m 5z73 5z86 5z96 5zEI |
| Archief is één laag geworden (D3) | 22 van archief, en de 8 van D3-0 |
| Een keer terugzetten geeft een losse actie (BZ4) | 5z83 5z84 |
| Licht en donker wordt voor de volgende start niet onthouden, en het logboek begint leeg | 5zC8 5zD7 5z1e |
| Een item met een lijst die niet bestaat staat bij Map? | 5z92 |
| Kijkt naar de wachtrij voor wat er meegegeven werd; de uitkomst op het scherm klopt | 5zFZ 5s |

Gevonden en opgelost: een map die nog nooit was opgehaald, was in de proef stil leeg. Van sync en gegevens is per onderdeel alleen de eerste melding bekeken.

**Snelheid** (Chrome, 4x vertraagd, 8 mappen; gewone app naast de proef): met 400 items staat de lijst er na 0,7 en 0,85 s, met 2000 na 0,85 en 1,3 s; een wijziging met tekenen 12 en 18 ms, met 2000 items 23 en 31 ms. Het openen
is trager omdat alle mappen meteen gelezen worden en de hele kopie nog als onverstuurd werk staat; in deel 3 opnieuw meten.
