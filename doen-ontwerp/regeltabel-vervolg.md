# Regeltabel, vervolg

De regels waar een uitleg bij hoort. Alle andere (hoofdstuk M tot en met CA) staan in regels-uit-tests.md. BO en BV volgen de oorspronkelijke tekst (iets ingekort); de rest is op 29 december 2026
opnieuw opgeschreven uit de code en de tests.

## BO. Opruimen: het toestel rekent uit wat weg mag

Logbestanden die in een nagekeken basis zitten en ouder zijn dan dertig dagen mogen van OneDrive af. Het toestel zegt wanneer, tot waar en welke; het verkeer haalt ze weg. Zuiver
rekenwerk.

1. **De staat** krijgt drie namen erbij (mogen ontbreken):
   - `eigenOud`: de ids die dit toestel vroeger zelf had;
   - `ruimTot`: een snede `[[id, nr], …]`, tot en met welk nr de logbestanden van elke id volgens dit toestel weg zijn;
   - `ruimTijd`: de tijd van OneDrive van de laatste keer opruimen.
   Een `ruimTot` die niet leest telt als leeg. Een `eigenOud` die niet leest: zie 3.
2. **De oude id erbij.** Bij herstel en bij een nieuwe id komt de oude id achter `eigenOud`. Is niet meer te zeggen welke ids van dit toestel waren (niet te lezen, of het zouden er meer
   dan 50 worden), dan wordt `eigenOud` de tekst `?`: liever nooit meer opruimen op dit toestel dan een eigen oude wijzer voor een ander aanzien. Bij herstel gaat `ruimTot` mee en
   wordt `ruimTijd` 0.
3. **De wijzer van een vroegere eigen id telt niet als een ander.** Leest `eigenOud` niet, dan verandert `basisAnderC` door geen enkele wijzer.
   **En een ander moet leven:** `basisAnderC` verandert alleen door een wijzer die veranderde sinds dit toestel hem eerder las. Zo telt de wijzer van een vorig leven van dit toestel
   nooit: die verandert niet meer.
4. **Nagekeken.** Het nr van de hoogste basis die door twee toestellen gedragen wordt is het laagste van `basisBevestigd` (dit toestel maakte hem of vond hem gelijk) en `basisAnderC`
   (een ander staat ervoor in). Vond dit toestel een basis anders en sindsdien geen gelijk, dan is het 0.
5. **`toestelRuimNodig`:** alleen als het venster de baas is, er niets apart staat, het toestel niet gestopt is, `nagekeken` 1 of hoger is en `ruimTijd` minstens een dag geleden is.
6. **`toestelRuimGrens`:** het hoogste nr dat niet hoger is dan `nagekeken` en waarvan de tijd dertig dagen of meer vóór de jongste kop ligt. De klok van het toestel doet niet mee.
7. **`toestelRuimPlan`:** hooguit 300 bestanden, van elk profiel aaneengesloten vanaf `ruimTot`, tot het laagste van het nr in de snede en wat dit toestel zelf verwerkt heeft. Een
   toestel ruimt dus nooit op wat het zelf nog niet las.
8. **`toestelRuimGedaan`:** `ruimTot` schuift alleen op zolang het volgende nr echt weg is.

## BV. Een toestel dat achterblijft op de basis

Verdwijnt de wijzer van een toestel dat niet meer bestaat, dan leest niemand zijn laatste logbestanden nog. Wie ze al had, zet ze in de volgende basis; wie ze niet had, zou voor altijd
achterblijven. Zo'n toestel begint vanaf de basis.

1. **Achter** op een kop: de snede van een ander profiel, waarvan de wijzer niet in de lijst van deze ronde staat, noemt een hoger nr dan dit toestel heeft. Staat de wijzer er wel, dan
   telt het niet. Het eigen profiel telt nooit.
2. **In de ophaalronde**, aan het eind en alleen als er niets gemeld is en er geen gat is: is het toestel achter op de kop van `gezien`, dan onthoudt de module een gat en begint de
   volgende ronde vanaf de basis. Werd de kop pas in deze ronde bekend, dan nog niet. Hooguit drie pogingen.
3. **Alleen als het helpt.** Mist het toestel er niets van, of heeft het iets dat daarna nergens meer te lezen is, dan begint het niet vanaf de basis.

## BY10 tot en met BY13 en BZ10. Vertalen: achterlopen, nagaan, een dubbel exemplaar, terug

- **BY10, `verwacht`.** Loopt de nieuwe sync achter op wat het scherm toonde, dan wint de laatste tik toch. De vertaling noemt waar een verschil met de app dan te verwachten is: een veld van
  een record (kenmerk, spatie, veld), of het hele record (alleen het kenmerk; bij afronden en terugtikken ook de keer, de losse actie en de herhalende).
- **BY11, nagaan.** `Vertaal.nagaan` geeft na het uitvoeren elk veld dat niet staat zoals de app het zette, ook nieuw, weg, afgerond en verplaatst. Dat hoort leeg te zijn. Het slaat over wat
  al gemeld is, wat als heel record te verwachten is, en een vakje op een tekst die nog moet binnenkomen.
- **BY12, een dubbel exemplaar.** Staat een item in twee mappen, dan haalt de app er een weg en geeft op die `weg` mee waar het blijft (`blijft`). De nieuwe sync kent er maar één; het blijft
  bestaan en krijgt de plek van het exemplaar dat blijft.
- **BY13, Terugzetten met wat er getypt was.** Is een item verwijderd terwijl het open stond, dan zegt de `terug` per veld dat in het bewerkscherm veranderd was wat er eerst stond (`zelf`). Die
  velden gaan mee; de rest blijft zoals het nu is (BY7).
- **BZ10, Ongedaan maken na afronden** (Selecteren › Afronden) draait elke stap om; de `weg` van de gedane keer draagt `ongedaan`. De herhalende staat dan weer zoals ervoor en er komt geen losse
  actie. Later terugzetten uit Archief blijft BZ4.
- **BZ4, de losse actie na terugtikken** krijgt het oude kenmerk als dat vrij is, anders dat met een `l` erachter (zo blijft hij terug te vinden), en pas daarna een nieuw kenmerk.

## CB. Meelopen: vergelijken

Zuiver rekenwerk (`Meeloop.vergelijk`): de modellen van de app tegen de stand van de nieuwe sync, per record en per veld.

1. Een verschil is `[soort, kenmerk, veld]`. Mist de nieuwe sync een record, dan heet het veld `mist`; heeft hij er een te veel, dan `extra`.
2. Wat al een vorige keer verschilde (`eerder`) is een verschil. Wat nieuw is, is een kandidaat voor de volgende keer.
3. **Zo bedoeld**, geteld en niet gemeld:
   - `dubbel`: een open item te veel (nooit een afgerond) met de naam van een ander open item in dezelfde map;
   - `los`: datum en vinkje van een herhalende actie waarvan een keer is teruggetikt, en een open item te veel met de naam en de datum van zo'n keer. Tot drie weken na het terugtikken: daarna is
     het gelijkgetrokken en telt een verschil weer gewoon;
   - `schuif`: een herhalende actie die in de nieuwe sync voorbij een al gedane keer schoof.
4. **Bewaard:** een afgerond item dat de oude niet meer heeft doordat het opgeruimd is (ouder dan de bewaartijd van die map) of met zijn map weg. Dat blijft staan. Een ander afgerond item dat
   de oude niet heeft is weggegooid, en dus wel een verschil.
5. **Gelijktrekken:** de handelingen die de nieuwe sync gelijk maken aan de app, voor wat een verschil is of verklaard is.
6. **Verdwenen:** een map zonder bestand waar de nieuwe sync wel iets in heeft. Dan hoort dat bestand er te zijn: niet vergelijken.

## CC. Meelopen: de aansturing

1. **Uit is uit.** Standaard uit, per toestel. Bij uitzetten en afmelden verdwijnen de eigen opslag, het logboek en wat gelezen is uit het geheugen.
2. **De noodrem.** Elke fout blijft binnen de meeloper en komt in het logboek. Drie op een dag: uit, met de reden in Instellingen. Een mislukt verzoek (zwak bereik) telt niet; een fout in de
   code zelf wel. Twee keer begonnen zonder klaar te komen: bij de derde keer ook uit.
3. **Een wijziging** van de app wordt vertaald vóór de app hem uitvoert, en komt daarna in de stand.
   - Meteen erna: is hij overgenomen (BY11)? Zo niet, dan is dat direct een verschil.
   - De app meldt alles wat zijn gegevens wijzigt, ook buiten de gewone weg om: een verwijderde map terug, een backup terugzetten (dan kan alles anders zijn), en wat vlak na het openen gewijzigd
     werd.
   - Wat de meeloper uitvoerde maar de app niet (`vervallen`: het andere toestel gooide het al weg of rondde het al af) telt als gemist.
   - Wat hij miste wordt onthouden: per veld, of het hele record. Van een gedane keer ook onder de naam in de nieuwe sync (actie en datum).
4. **Beginnen:** eerst een basis van een ander toestel; is die er niet, dan de bestaande gegevens overzetten. Eén begin wint.
5. **Verse gegevens:** hij leest zelf, alleen lezen: één lijst van wat er op OneDrive staat, en alleen de bestanden die anders zijn dan de kopie van de app of de vorige keer. Ontbreekt een bestand
   of is het niet te lezen, dan gaat het niet door en staat in het logboek welk. Een nieuwe map heeft nog geen bestand; die telt als leeg (zie CB6). De bewaartijden uit doen.json gelden ook voor
   de mappen.
6. **Vergelijken:** ongeveer eens per dag (20 uur), na iets gemists na 10 minuten. Alleen in beeld, als de app rond is en een minuut niet aangeraakt; net geopend is een kwart minuut genoeg. Eerst
   ophalen. Werd er intussen gewerkt, dan opnieuw zodra het rustig is. Lukt het niet, dan na 1, 5, 30 en daarna steeds 60 minuten.
   - Een verschil in iets wat gemist of te verwachten was wordt wel gelijkgetrokken en telt als `verwacht`: per veld, een ander veld van hetzelfde item telt gewoon. Na drie dagen vervalt het, tenzij
     het nog verschilt. Is een herhalende actie te verwachten, dan ook een keer daarvan die alleen de app kent. Alleen als niet bekend is wát er gemist is (net aangezet, een backup) is alles te
     verwachten.
7. **Noteren:** hetzelfde verschil telt binnen drie dagen één keer. Hooguit 200 verschillen en 50 fouten blijven bewaard; het aantal telt door.
8. **Gelijktrekken** in stukken van 200.
9. **Verkeer** wordt per dag geteld, 14 dagen.
10. **Vensters:** één venster is de baas. Komt een ander in beeld of wordt er in een ander gewerkt, dan neemt dat het logboek over, met wat het zelf gemist had. Vervalt er iets op de achtergrond, dan
    onthoudt dat venster het tot het weer in beeld komt.
11. **De app gaat voor:** het ritme volgt de app. Is er weer verbinding, of lukt een gewone ronde weer na een geweigerde aanmelding, dan gaat het versturen vanzelf verder.
12. **De regel in Instellingen:** Bezig…, Gelijk, het aantal verschillen, Uit door een fout, en Nog niet gelijk als het begin al een dag niet lukt, vergelijken al twee dagen niet lukt, of er langer dan
    een dag iets wacht om verstuurd te worden.

## CD. De grote toets

1. **samen-tests.cjs:** twee toestellen, twaalf dagen, willekeurig gebruik, met een nagebootste gewone sync ernaast. Bij gewoon gebruik zijn er alleen verklaarbare verschillen.
2. **Slecht verkeer en afgebroken sessies:** hetzelfde, met verzoeken die mislukken en apps die sluiten.
3. **Verklaringen** die de toets zelf narekent: te laat binnengekomen, op het andere toestel te verwachten, gemist.
4. **DOM 5zGN:** twee keer de echte app, een week openen, werken en sluiten. Na elke gewijzigde naam, prio en elk vakje staat de waarde meteen net zo in de nieuwe sync; aan het eind is alles gelijk, zonder
   fouten, en vond de meeloper zelf geen verschil. DOM 5zGO bewaakt dat hij de gewone gegevens nooit raakt.
5. **Altijd:** geen fouten, en aan het eind staan de twee toestellen gelijk aan elkaar en aan de app.
