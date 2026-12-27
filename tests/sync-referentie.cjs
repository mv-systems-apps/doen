'use strict';
/* Referentie voor de synckern: een onafhankelijke uitwerking van de regeltabel versie 6.40 (de hoofdstukken A tot
   en met AR; AO gaat vóór AN, en AN vóór alles wat eerder staat, gelezen met de leeswijzer), geschreven zonder de code van de kern te kennen. Bewust simpel en traag.
   Verandert een regel, dan wordt dit bestand los van de kern bijgewerkt, door iemand die de kern niet kent.

   Wat erin zit: lezen van een handeling en van een logbestand (A, B, G, L, M, O, P, Q, R, S, T, U, V, AA2, AA3),
   toepassen en de stand (A, P, Q, S, V), tekst opvragen (P, Q, R), vinkjes voor het scherm (S, T, U), de boom (W),
   herhalen (Z, AD1), de klok (AA4 tot en met AA7, AD2 tot en met AD5) en een record op het toestel (AE1 tot en met
   AE5 en AE7; AE6 gaat over de merktekens van de kern en heeft hier geen tegenhanger), AF4 en AG4, en de wachtrij (AH1
   tot en met AH11).
   Wat er niet in zit: de wachtlaag, de ronde en de merktekens (N, O1, O2, R1, AD6), het bevriezen van records (R2),
   samenpersen (I, AB), sorteren op naam (dat doet het scherm, W9), en alles van de opslagstap.

   Fouten (AC1): elke fout die dit bestand gooit is een Error waarvan de tekst met "synckern: " begint, met een
   eigenschap `soort`: 'gebruik', 'tijd' of 'noodrem'. Een fout met soort 'noodrem' heeft ook `oorzaak`: 'gezien',
   'eigen' of 'klok' (AD4). 'tijd' en 'noodrem' komen alleen uit hlcVoorlopig en begrens.

   Afwijkende namen en vormen ten opzichte van de kern (bewust gelijk gehouden met eerdere versies van dit bestand):
   de groep kinderen met prio laag heet hier `laag` (W9; in de kern `prioLaag`, AC5); een record is hier
   { id, velden, tekst } met de vinkvelden in `velden` (in de kern { id, velden, tekst, vink }, leeswijzer bij M6).

   De opmerkingen "RAAD n" in de code wijzen naar plekken waar de regeltabel bij het schrijven liet raden; de
   meeste zijn daarna in de tabel beslist. "A1-RAAD n" zijn die van de bouwer van het eerste deel (stap A1).

   ---- DE VORM VAN WAT DE FUNCTIES TERUGGEVEN ----

   Een sleutel in tekst is "<hlc>.<profiel>", bv. "20.aaaaaaaa" (L, O8).
   Een vakje in een handeling is [regel, volgnr, stand]: regel 8 hex-tekens, volgnr een getal 1..999, stand 0 of 1.

   leesElement(ruw, profielVanBestand) geeft een van:
     { t:'rommel' }                       geen handeling (M4)
     { t:'onbekend' }                     een bij naam genoemde actie die deze versie niet kent
     { t:'vervalt', cat }                 cat is een van: 'sleutel', 'id', 'veldnaam', 'soort', 'waarde',
                                          'vorm' (velden-deel van een nieuw), 'geentekstveld' (noem),
                                          'geenverwijzing' (noem), 'vakjes' (vink), 'geenvakje' (vink),
                                          'ouder' (volgorde), 'ids' (volgorde), 'geenid' (volgorde).
                                          'nogniet' komt niet meer voor (V8).
                                          Alleen bij 'geenverwijzing' erbij: overgeslagen (getal; Q5, R4).
     { t:'geldt', a:'volgorde', ouder, ids, hlc, p, velden: [], veldVervallen: [], voort: {}, overgeslagen: 0, idVervallen }
                                          een gelezen `volgorde` (V1 t/m V5). Hij heeft GEEN eigenschap id.
                                          ouder: de waarde van `o` (een id of ?-id naar de vorm);
                                          ids: [id, …] na ontdubbelen (de laatste plek telt), elk één keer, in de
                                          volgorde waarin ze genummerd worden: ids[n-1] krijgt plek n;
                                          idVervallen: [[plek in ids van de handeling, 'id'], …], oplopend op plek.
                                          Toepassen zet op record ids[n-1] het veld `volgorde` op ouder + ' ' + n.
     { t:'geldt', a, id, hlc, p,          a is 'nieuw', 'zet', 'noem' of 'vink'
       soort,                             alleen bij een nieuw
       velden: [[naam, waarde], …],       de velden die gelden, in de volgorde van het element. Bij een noem: leeg.
                                          Bij een vink: de vinkvelden van de vakjes die gelden, elk één keer, als
                                          ['vink.<regel>.<volgnr>', '1' of ''], in de volgorde van `vakjes`.
       veldVervallen: [[naam, cat], …],   alleen bij een nieuw gevuld
       voort: { tekstveld: [sleutel in tekst, …] },
                                          per tekstveld de verwijzingen die TELLEN (P3), zonder dubbelen, gesorteerd
                                          ALS TEKST (R3): per teken op codepunt, dus "10.aaaaaaaa" vóór "5.cccccccc".
                                          Elk geldend tekstveld heeft een rij (mag leeg zijn). Bij een noem: precies één
                                          veld met een niet-lege rij. Bij een gewoon veld, een vinkveld of een vink: {}.
       overgeslagen,                      wat de bewaking telt (Q5, R4): elke verwijzing die niet telt (ook dezelfde
                                          foute twee keer), plus één voor elke vt die er is maar niet de goede vorm heeft
       vakjes: [[regel, volgnr, stand], …],   ALLEEN bij een vink: de vakjes die gelden, elk één keer (S3: bij twee
                                          keer hetzelfde vakje wint aan), gesorteerd op regel (als tekst) en dan op
                                          volgnr (als GETAL: 9, 10, 100; T9). volgnr en stand zijn getallen; een
                                          1.0 uit JSON is 1 en een -0 is 0 (in de uitkomst staat altijd 0, nooit -0)
       vakVervallen: [[plek in k, 'vakje'], …] }   ALLEEN bij een vink: de elementen van k die vervallen, oplopend op plek

   leesLog(hs, profielVanBestand) geeft
     { toepasbaar, geldig: [leesElement-uitkomst + i], vervallen: [idem], rommel, overgeslagen, overgeslagenBij }
     i is de plek in het bestand. overgeslagen is de som over de geldige handelingen en de noems die vervallen met
     'geenverwijzing'. overgeslagenBij is [[plek, aantal], …], oplopend op plek, alleen de handelingen met aantal > 0
     (T9). Niet toepasbaar (alleen bij een onbekende actie, V8): geldig leeg, overgeslagen 0, overgeslagenBij leeg.

   stand(geldigen) geeft een Map van id naar een record:
     { id,
       velden: Map van veldnaam naar [waarde, hlc, profiel]      gewone velden, `soort`, de vinkvelden (S1) en het
                                                                 veld `volgorde` (V4, V6: "<ouder> <plek>")
       tekst:  Map van tekstveld naar
               { teksten: Map van sleutel in tekst naar een Set van waarden   de niet-genoemde teksten (Q1)
                 genoemd: Set van sleutels in tekst } }                       alle genoemde sleutels
     pasToe(stand, geldige) past één gelezen handeling toe op een bestaande stand (wijzigt die stand).

   Opvragen van tekst (stand, id, veld); een onbekend record of veld geeft het lege antwoord:
     nietGenoemd            [{ sleutel, hlc, p, waarde }, …] sleutel aflopend, bij een gelijke sleutel tekst aflopend (Q2)
     geldendeTekst          de eerste van nietGenoemd; anders { waarde:'', sleutel:null, hlc:null, p:null }
     andereVersies          nietGenoemd zonder de eerste
     getoondeAndereVersies  de andere versies die niet gelijk zijn aan de geldende en niet leeg zijn (R5)
     genoemdeSleutels       [sleutel in tekst, …] oplopend op sleutel (hlc als getal, dan profiel)
     sleutelsMetMeerTeksten [sleutel in tekst, …] oplopend op sleutel
     voortBijOpenen         [sleutel in tekst, …] gesorteerd als tekst, elk één keer: de sleutel van de geldende tekst
                            en de sleutels van de andere versies die niet getoond worden; zonder niet-genoemde tekst [] (R6)
     tekstveldenVan(stand, id)   [veldnaam, …] oplopend
   Opvragen van een veld (S6; de namen komen uit de regeltabel, de vorm is geraden, RAAD 47):
     veldVan(stand, id, veld)      [waarde, hlc, profiel] of null; gewoon veld, vinkveld of tekstveld (P6, Q8)
     veldWaarde(stand, id, veld)   de waarde als tekst; '' als het veld of het record er niet is
     veldSleutel(stand, id, veld)  de sleutel in tekst, of null als het veld geen sleutel heeft
     veldNamen(stand, id)          alle veldnamen van het record (gewone velden, soort, vinkvelden en tekstvelden),
                                   oplopend als tekst

   Vinkjes, de functies voor het scherm:
     utf8Bytes(tekst)              rij getallen 0..255 (een los halfteken wordt U+FFFD, RAAD 44)
     regelHash(regeltekst)         8 hex-tekens in kleine letters: FNV-1a, 32 bits, over de UTF-8 bytes (S9)
     regelMetVakje(regel)          voor één regel (zonder U+000A): null, of { stand: 0 of 1, regeltekst, plek }
                                   met plek de plaats (vanaf 0) van het teken tussen de haken (S8)
     vakjesVanTekst(tekst)         [{ regelnr, regel, volgnr, stand }, …] van boven naar beneden; regelnr telt vanaf 0
                                   over alle regels; regel is de hash; volgnr is 1..999 of null (S10, S11); stand 0 of 1
     getoondeVakjes(stand, id)     als vakjesVanTekst van de geldende notitie, met stand de GETOONDE stand (S12) en
                                   erbij bron: 'veld' (het vinkveld heeft een sleutel) of 'tekst'
     tekstMetGetoond(stand, id)    de geldende notitie met de getoonde standen erin (T1): voor elk vakje waarvan de
                                   getoonde stand afwijkt van de stand in de tekst wordt het teken tussen de haken
                                   'x' (aan) of een spatie (uit); elk ander teken blijft (een [X] dat aan toont
                                   blijft [X]). Zonder geldende notitie: ''
     vergelijkingsbasis(stand, id) { tekst, vakjes } (T1): tekst is tekstMetGetoond(stand, id); vakjes is
                                   [[regel, volgnr, stand], …]: de vakjes van die tekst met een volgnr, van boven naar
                                   beneden, met de getoonde stand (RAAD 60: vakjes zonder volgnr staan er niet in)
     tikVanVakje(vakje)            de k van een tik op een getoond vakje (U3, U11). vakje is { regel, volgnr, stand }
                                   (andere eigenschappen worden niet bekeken): regel 8 hex-tekens, volgnr een geheel
                                   getal 1..999 of null voor "geen" (ontbreken is een fout), stand true of false;
                                   0 en 1, zoals getoondeVakjes ze geeft, gelden ook (RAAD 80). Uitkomst
                                   [[regel, volgnr, omgekeerde stand als 0 of 1]], of null bij volgnr null.
                                   Een andere vorm gooit een Error
     opslaanK(nieuweTekst, vakjes) de k bij een opslag van een bestaand record (S14, T6): vakjes is het deel `vakjes`
                                   van de vergelijkingsbasis. Uitkomst [[regel, volgnr, stand], …] van boven naar
                                   beneden van de nieuwe tekst; [] als er niets is (dan gaat er geen vink). Staat een
                                   vakje twee keer in `vakjes`, dan telt de laatste (T9). Kan langer zijn dan 999.
                                   Gooit een Error als vakjes geen rij is van drietallen in de vorm van S2 (regel 8
                                   hex-tekens in kleine letters, volgnr een geheel getal 1..999, stand 0 of 1), of als
                                   nieuweTekst geen tekst is (U5, U11)
     nieuwOpBestaandK(stand, id, nieuweTekst)   de k van de vink bij een `nieuw` op een id dat al bestaat (U2):
                                   opslaanK met als basis de getoonde vakjes van het bestaande record. Bestaat het
                                   id niet in de stand: [] (T6)
     zonderStanden(tekst)          de tekst met in elke regel met een vakje MET EEN VOLGNR het teken tussen de haken
                                   vervangen door een spatie; een vakje zonder volgnr blijft zoals het is (U1)
     alleenVakjesAnders(tekstA, tekstB)   true of false (T7, U1): true als zonderStanden van beide gelijk is, dus ook
                                   als ze letterlijk gelijk zijn. Bij true gaat er geen tekst-zet. Iets anders
                                   dan twee teksten gooit een Error (U11); zonderStanden ook

   De boom (hoofdstuk W), op een stand S zoals `stand` hem geeft. Alles wordt telkens opnieuw uitgerekend over alle
   records. Een knoop is '' (de wortel), het id van een volledig record, of een ?-id dat een ?-knoop is (W1).
     boomNiveau(S, knoop)        'context', 'map', 'lijst' of 'item'; null als het geen knoop is (de wortel: null)
     boomPlaats(S, id)           de plaats van een knoop (W5) als tekst ('' is de wortel), of null als hij geen
                                 plaats heeft (onvolledig record, onbekend id, een ?-id dat geen ?-knoop is, geen tekst)
     boomKinderen(S, knoop)      { metPlek: [id, …], zonderPlek: [id, …], overige: [id, …], laag: [id, …], vraag }
                                 (W6 t/m W9): vraag is het id van de ?-knoop die kind is, of null. metPlek oplopend
                                 op de plek als getal en dan op id; de andere drie op id (per teken). Voor iets wat
                                 geen knoop is, voor een item en voor een record dat niet leeft: alles leeg, vraag null
     boomInBeeld(S, vraagId)     true of false (W8); false voor alles wat geen ?-knoop is
     boomGeldigePlek(S, id)      het getal n, of null (W7); kijkt niet naar `fav` (RAAD 93)

   Herhalen (hoofdstuk Z; X en Y zijn vervallen). `records` is een Map van id naar record zoals `stand` hem geeft
   (de stand zoals de laag hem toont); een `record` is één waarde uit die Map ({ id, velden, tekst }). De sleutel van
   een veld (voor Z4 die van `klaar`, voor Z3 die van `herhaalde`) komt uit veldVan(records, id, veld) =
   [waarde, hlc, profiel].
   herhalenUit geeft een rij handelingen ZONDER h en p, in de volgorde waarin ze in één logbestand
   gaan; de rij kan leeg zijn ("niets"). afronden geeft { handelingen, keer }: handelingen is zo'n rij, keer is de
   datum van de keer waarvoor een gedaan item is gemaakt (alleen in Z3.6), anders ''; "niets" is
   { handelingen: [], keer: '' }. De vormen van de handelingen (hoofdstuk L):
     { a:'nieuw', id, s:'item', v:{ veld: waarde, … }, vt:{ tekstveld: [sleutel in tekst] } }   vt alleen als het
                                 gedane item al een veld `herhaalde` heeft; dan voor ELK genoemd tekstveld (naam,
                                 notitie, elke genoemde link) precies één sleutel "<hlc>.<profiel>"
     { a:'zet', id, v: veld, w: waarde }
     { a:'vink', id, k: [[regel, volgnr, 0 of 1], …] }   hooguit 999 vakjes per handeling
     herhaalt(record)            true of false (Z2); false voor iets wat geen record is
     isAfgerond(record)          true of false (Z2)
     keerGedaan(records, id, D)  true of false (Z2): de keer D van id is gedaan
     herhaalVolgende(datum, herhaal, vandaag, maanddag, na)   de volgende keer (AK2): de tekst van de datum of '';
                                 bij een fout van de aanroeper { fout: 'gebruik' } (geen Error). Eigen rekenwerk
                                 met dagen, zonder Date
     afronden(records, id, invoer)     invoer { datum, klaar, volg } (Z3, AK3: de volgende keer rekent afronden zelf uit; een volgende in de invoer telt niet); geeft { handelingen, keer } (bevroren, AC3).
                                 De volgorde van de velden in v van
                                 de nieuw: naam, notitie, datum, klaar, weg, volg, van, herhaalde, herhaal, maanddag,
                                 dan (als gevuld) aard, lijst, gemaakt, linkvolgorde en de links op veldnaam
                                 (RAAD 132). Een fout van de aanroeper gooit een Error
     herhalenUit(records, id)    (Z6); een fout van de aanroeper gooit een Error
     alGedaan(records, id)       true of false (Z7): deze keer staat al als gedaan
     periodeVorm(tekst)          hulp: 'dag', 'week', 'maand', 'kwartaal', 'jaar' of null

   De klok en een heel logbestand (hoofdstuk AA). Rekenwerk zonder klok: tijden zijn getallen in milliseconden.
   "Geheel getal" is overal: een getal (geen tekst) dat geheel is en binnen het veilige bereik valt.
     FORMAAT, REGELVERSIE        beide 1 (AA1)
     leesBestand(bestand)        { toepasbaar, reden, geldig, nietOplopend, vervallen, rommel, overgeslagen, overgeslagenBij }
                                 (AA2, AA3). reden is '' (toepasbaar), 'kop', 'formaat', 'regelversie' of
                                 'onbekende actie'. geldig, vervallen, rommel, overgeslagen en overgeslagenBij zijn
                                 die van leesLog(bestand.hs, bestand.p). nietOplopend is [plek in hs, …], oplopend.
                                 Tegengehouden: geldig en nietOplopend leeg; bij 'kop', 'formaat' en 'regelversie'
                                 ook vervallen leeg en de tellingen 0; bij 'onbekende actie' wat leesLog geeft (RAAD 160)
     hlcVoorlopig(klok, correctie, gezien, laatsteEigen)   het hoogste van klok + correctie, gezien + 1 en
                                 laatsteEigen + 1 (AA4); een verkeerde invoer, of een uitkomst boven de noodrem
                                 (HLC_MAX), gooit een Error
     gezienNa(gezien, hlcs)      het hoogste van gezien en elk getal in de rij hlcs (AA5); gezien geen geheel getal
                                 van 0 of hoger, hlcs geen rij, of een element dat geen geheel getal van 0 of hoger
                                 is (RAAD 170), gooit een Error
     begrens(wachtend, correctie, tijdOneDrive, laatsteEigen)   wachtend is [{ klok, gezien, blok, aantal }, …]; de
                                 uitkomst is een rij hlc's, even lang (AA6, AA7). Een Error bij: een verkeerde invoer,
                                 een tijdOneDrive vóór 1767225600000 of boven de noodrem, blokken die niet kloppen,
                                 of een uitkomst boven de noodrem (dan komt er geen enkele hlc uit)

   Een record op het toestel (hoofdstuk AE), in de gegevensvorm van dit bestand:
     De VORM van een record (AE1) is een gewoon object { id, v, t, k } in die volgorde; t en k alleen als ze niet leeg
     zijn. v: { veldnaam: [waarde, hlc, profiel] } voor elk gewoon veld (ook soort); t: { tekstveld: { o, g } } met o
     de niet-genoemde teksten als [tekst, hlc, profiel] (hoogste sleutel eerst, bij een gelijke sleutel de hoogste
     tekst in codepunt-volgorde eerst) en g de genoemde sleutels als tekst, oplopend ALS TEKST; k: de vinkvelden als
     { veldnaam: [waarde, hlc, profiel] }. Binnen v, t en k de veldnamen oplopend als tekst.
     recordSchrijf(S, id)        de vorm van het record met dat id in de stand S; undefined als het id er niet is
     recordMaak(ruw)             { goed, reden, vorm }: goed true of false; reden '' of de eerste reden van AE3
                                 ('vorm', 'id', 'veld', 'waarde', 'volgorde', 'tekst', 'leeg'); vorm bij goed: wat
                                 recordSchrijf van het gemaakte record geeft (AE7), anders null. Gooit nooit
     stukTekst(S, ids)           de tekst van AE4: de JSON van de rij vormen, oplopend op id, zonder witruimte.
                                 ids geen rij, een id dat niet in S staat of twee keer hetzelfde id: gebruik
     stukLees(tekst)             { reden, vormen, kapot }: reden '' of 'vorm'; vormen de vorm van elk element dat
                                 klopt, in volgorde; kapot [{ plek, reden }, …] (plek vanaf 0). Gooit nooit
     stukkenVan(S)               BA2 (6.83): de hele indeling: [[naam, ids], …] oplopend op naam, de ids oplopend; nieuw en los;
                                 iets anders dan een Map: gebruik (gegooid, als bij stukVan)
     toestelIndeel(toestel)      BA4 (6.83): { schrijf, stukken, gezet } (bevroren); schrijf is een opdracht als die van de
                                 andere toestelfuncties, of null; niet de baas of geen toestel: { fout: 'gebruik' }
     stukVan(S, id)              'onvolledig', 'boom', 'archief-JJJJ-MM', (BA1, 6.83) 'notities-JJJJ-MM' of 'open-<map-id of 0>' (AE5); een id dat
                                 niet in S staat is gebruik
     recordUitVorm(vorm)         hulp: het record { id, velden, tekst } van dit bestand bij een goede vorm

   Bijgewerkt naar AF en AG (versie 6.13 en 6.14):
     stukLees(tekst)             geeft nu { reden, vormen, kapot, kapotAantal } (AF4): een melding in kapot is
                                 { plek, reden, ruw } met ruw het element zoals het uit de JSON kwam; kapot noemt
                                 de eerste duizend, kapotAantal telt ze allemaal. (In de kern heet `vormen` `records`.)
     AG4                         iets anders dan een tekst is `gebruik` bij isTekstveld, regelHash, regelMetVakje,
                                 vakjesVanTekst, utf8Bytes en cmpCodepunt (in de kern codepuntHoger); een veldnaam
                                 die geen tekst is, is `gebruik` bij veldWaarde, veldSleutel, andereVersies,
                                 getoondeAndereVersies, voortBijOpenen en genoemdeSleutels

   De wachtrij (hoofdstuk AH), op gewone waarden. `ruw` is { volgend, regels } (AH1); `profiel` het profiel van de
   wachtrij; `klokstand` is { correctie, laatsteEigen, tijdOneDrive } (AH9; tijdOneDrive niets of null: zonder).
   Een ongeldig profiel of een laatsteEigen die geen geheel getal van 0 of hoger is, gooit bij wachtrijLees en
   wachtrijSchrijf een Error met soort `gebruik` (de andere drie lezen de wachtrij met de laatsteEigen van de klokstand); de andere drie
   geven elke fout van dit bestand terug als { fout: soort, oorzaak } (oorzaak undefined als er geen is).
     wachtrijLees(profiel, ruw, laatsteEigen)  { goed, reden, regels, volgend, apart } (AH7): reden 'vorm' (dan goed false, regels
                                 [], volgend null, apart null) of '' (goed true); regels de aangenomen regels in
                                 de vaste schrijfvorm van AH8; apart null of { plek, reden, aantal } met plek de
                                 eerste regel van het eerste blok dat niet klopt en aantal hoeveel elementen
                                 apart gaan (alles vanaf plek)
     wachtrijSchrijf(profiel, ruw, laatsteEigen)   { volgend, regels } in de vaste vorm van AH8, van wat wachtrijLees aanneemt;
                                 null bij de reden 'vorm'
     wachtrijSleutels(profiel, ruw, klokstand)      { hlcs: [hlc, …] } van de aangenomen regels (AH9), of { fout, oorzaak }
     wachtrijHandelingen(profiel, ruw, klokstand)   { hs: [gelezen handeling, …] } (AH10), of { fout, oorzaak }. Een
                                 gelezen handeling is een gewoon object met de eigenschappen in de volgorde a, id
                                 (of o), s, v, w, vt, k, ids, h, p. Een nieuw heeft vt alleen als er een tekstveld
                                 in v staat (dan per tekstveld een rij, in de volgorde van v, eventueel leeg); een
                                 zet op een tekstveld heeft altijd vt, op een gewoon veld nooit
     wachtrijErbij(profiel, ruw, verzoek, klokstand)   { goed: true, ruw, erbij, opnieuw } (AH11) of { fout, oorzaak }:
                                 ruw de nieuwe wachtrij in de vaste vorm, erbij de gelezen handelingen van de nieuwe
                                 regels (null als opnieuw waar is). `ruw` moet een wachtrij zijn die in zijn geheel klopt
   AH13 (wachtrijNieuw, wachtrijAantal, de wachtrij als leeg bevroren object) heeft hier geen tegenhanger: de lege
   wachtrij is { volgend: 1, regels: [] }.

   Samenpersen (hoofdstuk AI):
     wachtrijPers(profiel, ruw, laatsteEigen)   de samengeperste wachtrij in de vaste vorm { volgend, regels } van AH8;
                                 `ruw` moet in zijn geheel kloppen, anders { fout: 'gebruik' } (ook bij een ongeldig
                                 profiel of een ongeldige laatsteEigen)
     AI8                         wachtrijSleutels en wachtrijHandelingen rekenen over de samengeperste wachtrij (van de
                                 aangenomen regels); wachtrijErbij geeft erbij en opnieuw volgens AI8, en als `ruw`
                                 de NIET samengeperste nieuwe wachtrij
     wachtrijHandelingenLos(profiel, ruw, klokstand)   { hs } of { fout, oorzaak }: de gelezen handelingen van ALLE
                                 regels zonder samenpersen, met de hlc's van AH9 over alle regels

   Na review 27 (hoofdstuk AJ): twee vinks gaan alleen op als de latere elk vakje van de eerdere noemt (AJ1);
   wachtrijErbij zet niets meer om (AJ2), `opnieuw` volgens AJ3, de grenzen van AJ4.
     wachtrijVoort(profiel, ruw, klokstand, voort)   { voort: [...] } of { fout, oorzaak } (AJ2): voort is een rij
                                 sleutels; een sleutel van het eigen profiel boven laatsteEigen wordt '#' + het nr
                                 van de regel van de samengeperste wachtrij met die hlc (geen zo'n regel: gebruik);
                                 elke andere sleutel blijft staan; dezelfde volgorde
   AJ5 (het kaartje van wachtrijPers) en het bevriezen van AJ6 hebben hier geen tegenhanger.

   Zonder opnieuw uitrekenen (hoofdstuk AN, versie 6.22): er is geen aanroep meer in de wachtrij (een regel met een
   eigenschap aanroep is ongeldig, reden vorm; in het verzoek van wachtrijErbij wordt hij niet gelezen), een regel is
   los als zijn aantal 1 is, en wachtrijOpnieuw en het terugtikken van Z5 en AM bestaan niet meer (AO). De nrs lopen weer
   op (AP, versie 6.25; AL1 is vervallen). Afronden volgt AN4 (4.2: het scherm liep achter; 4.4: alleen doorschuiven).
     terugtikken(records, id, invoer)  invoer { nieuwId, weg } (AO2, versie 6.24). Een fout van de aanroeper gooit een
                                 Error. Een lege rij; of klaar leeg (gewoon item); of een nieuw met nieuwId en weg op het item
     wachtrijVorm(profiel, ruw, klokstand, handelingen)   { handelingen } of { fout, oorzaak } (AL10): de handelingen
                                 van afronden in de vorm voor het verzoek van
                                 wachtrijErbij: een eigen sleutel boven laatsteEigen wordt '#' + het nr van de regel
                                 van de samengeperste wachtrij met die hlc als die regel dat veld van dat record
                                 zet, en valt anders weg; is er geen regel met die hlc: gebruik

   standTekst(stand) geeft één regel JSON (JSON.stringify zonder opmaak) van deze vorm:
     [ [ id,
         [ [veldnaam, [waarde, hlc, profiel]], … ],
         [ [tekstveld, [ [sleutel in tekst, waarde], … ], [genoemde sleutel in tekst, … ] ], … ]
       ], … ]
     - de records oplopend op id; in het tweede deel de gewone velden, `soort`, het veld `volgorde` (als
       ["volgorde", ["<ouder> <plek>", hlc, profiel]]) en de vinkvelden door elkaar, oplopend
       op veldnaam ALS TEKST (per teken; alle namen zijn ASCII). Een vinkveld staat er als
       ["vink.<regel>.<volgnr>", ["1" of "", hlc, profiel]]; "vink.0123abcd.10" staat dus vóór "vink.0123abcd.2";
     - de tekstvelden oplopend op veldnaam; binnen een tekstveld de niet-genoemde teksten oplopend op sleutel (eerst de
       hlc als GETAL, dan het profiel in codepunt-volgorde) en bij een gelijke sleutel oplopend op de waarde in
       CODEPUNT-volgorde; de geldende tekst is het laatste paar; daarna de genoemde sleutels oplopend op sleutel
       (hlc als getal; anders dan de gelezen voort, RAAD 40);
     - hlc is een JSON-getal, alle andere dingen zijn JSON-teksten;
     - elk record heeft altijd drie delen, ook als een deel leeg is ([]). */

const HLC_MAX = 4102444800000;
// AC1: elke fout draagt zijn soort; AD4: een noodrem zegt waardoor
function fout(soort, tekst, oorzaak) {
  const e = new Error('synckern: ' + tekst);
  e.soort = soort;
  if (soort === 'noodrem') e.oorzaak = oorzaak;
  return e;
}

// ---- hulpjes
function isTekst(x) { return typeof x === 'string'; }
function welgevormd(s) {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDBFF) {
      const d = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
      if (d >= 0xDC00 && d <= 0xDFFF) { i++; continue; }
      return false;
    }
    if (c >= 0xDC00 && c <= 0xDFFF) return false;
  }
  return true;
}
function bytes(s) { // alleen voor welgevormde tekst
  let n = 0;
  for (const ch of s) { const c = ch.codePointAt(0); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; }
  return n;
}
function cps(s) { const r = []; for (let i = 0; i < s.length; i++) { const c = s.codePointAt(i); r.push(c); if (c > 0xFFFF) i++; } return r; }
function cmpCodepunt(a, b) { // -1, 0, 1 in codepunt-volgorde
  const x = cps(a), y = cps(b);
  for (let i = 0; i < x.length && i < y.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return x.length === y.length ? 0 : x.length < y.length ? -1 : 1;
}

// ---- sleutel
function hlcGeldig(h) { return typeof h === 'number' && Number.isInteger(h) && h > 0 && h <= HLC_MAX; }
function profielGeldig(p) { return isTekst(p) && (p === 'omzet' || /^[a-z1-9][a-z0-9]{7}$/.test(p)) && !/\n/.test(p); }
function sleutelUitTekst(t) { // A1-RAAD 12: alleen canoniek decimaal, geen voorloopnul, geen teken
  if (!isTekst(t)) return null;
  const k = t.indexOf('.');
  if (k < 0) return null;
  const a = t.slice(0, k), p = t.slice(k + 1);
  if (!/^[1-9][0-9]*$/.test(a) || /\n/.test(a) || a.length > 13) return null;
  const h = Number(a);
  if (!hlcGeldig(h) || !profielGeldig(p)) return null;
  return [h, p];
}
function sleutelCmp(h1, p1, h2, p2) { return h1 !== h2 ? (h1 < h2 ? -1 : 1) : cmpCodepunt(p1, p2); }

// ---- kalender (eigen rekenwerk, zonder Date; zie ook hoofdstuk AK verderop)
function jaarOk(j) { return j >= 1 && j <= 9999; }
function dagBestaat(j, m, d) {
  if (!jaarOk(j) || m < 1 || m > 12 || d < 1) return false;
  const schrikkel = (j % 4 === 0 && j % 100 !== 0) || j % 400 === 0;
  const len = [31, schrikkel ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  return d <= len;
}
// de weekdag van 1 januari (0 = zondag … 6 = zaterdag), met eigen rekenwerk (AK: zonder Date; 1 januari 0001 is een maandag)
function weekdagJan1(j) { const y = j - 1; return (1 + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400)) % 7; }
function weken53(j) {
  const w = weekdagJan1(j), schrikkel = (j % 4 === 0 && j % 100 !== 0) || j % 400 === 0;
  return w === 4 || (schrikkel && w === 3);
}
function isDag(s) { const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(s); return !!m && !/\n/.test(s) && dagBestaat(+m[1], +m[2], +m[3]); }
function isWeek(s) {
  const m = /^([0-9]{4})-W([0-9]{2})$/.exec(s); if (!m || /\n/.test(s)) return false;
  const j = +m[1], w = +m[2];
  return jaarOk(j) && w >= 1 && (w <= 52 || (w === 53 && weken53(j)));
}
function isMaand(s) { const m = /^([0-9]{4})-([0-9]{2})$/.exec(s); return !!m && !/\n/.test(s) && jaarOk(+m[1]) && +m[2] >= 1 && +m[2] <= 12; }
function isKwartaal(s) { const m = /^([0-9]{4})-K([1-4])$/.exec(s); return !!m && !/\n/.test(s) && jaarOk(+m[1]); }
function isJaar(s) { return /^[0-9]{4}$/.test(s) && !/\n/.test(s) && jaarOk(+s); }
function isPeriode(s) { return isTekst(s) && (isDag(s) || isWeek(s) || isMaand(s) || isKwartaal(s) || isJaar(s)); }
function isTijdstip(s) {
  if (!isTekst(s) || s.length !== 16 || s[10] !== 'T' || s[13] !== ':') return false;
  const u = s.slice(11, 13), m = s.slice(14, 16);
  if (!/^[0-9]{2}$/.test(u) || !/^[0-9]{2}$/.test(m)) return false;
  return isDag(s.slice(0, 10)) && +u <= 23 && +m <= 59;
}

// ---- id
function isId(s) {
  if (!isTekst(s) || s.length > 45) return false;
  const d = s.split('.');
  if (d.length > 4) return false;
  if (!/^[a-z1-9][a-z0-9]{2,11}$/.test(d[0]) || /\n/.test(d[0])) return false;
  for (let i = 1; i < d.length; i++) if (!isPeriode(d[i])) return false;
  return true;
}
function isVraagId(s) { // A1-RAAD 4: de grens van 45 tekens geldt voor het id-deel, niet voor de nullen ervoor
  if (!isTekst(s)) return false;
  if (s === '000' || s === '0000' || s === '00000') return true;
  if (s[0] !== '0') return false;
  if (isId(s.slice(1))) return true;
  return s[1] === '0' && isId(s.slice(2));
}
function isVeldnaam(s) {
  if (!(isTekst(s) && /^[a-zA-Z][a-zA-Z0-9.]{0,39}$/.test(s) && !/\n/.test(s))) return false;
  if (s.startsWith('vink.')) { // G: regel = 8 hex-tekens (A1-RAAD: kleine letters), volgnr 1..999 zonder voorloopnul
    const d = s.split('.'); return d.length === 3 && /^[0-9a-f]{8}$/.test(d[1]) && /^[1-9][0-9]{0,2}$/.test(d[2]);
  }
  if (s.startsWith('link.')) return /^[a-z0-9]{4}$/.test(s.slice(5));
  return true;
}

// ---- waarden
const VERBODEN = c => c <= 0x1F || (c >= 0x7F && c <= 0x9F) || c === 0x2028 || c === 0x2029;
function isNaam(s) { return isTekst(s) && welgevormd(s) && bytes(s) <= 1000 && !cps(s).some(VERBODEN); }
function isTags(s) {
  if (!isTekst(s) || !welgevormd(s)) return false;
  if (s === '') return true;
  if (bytes(s) > 1000) return false;
  for (const t of s.split(' ')) {
    const c = cps(t);
    if (c[0] !== 0x23) return false;
    const rest = c.slice(1);
    if (rest.length < 1 || rest.length > 50) return false;
    if (rest.some(x => x === 0x23 || x === 0x20 || VERBODEN(x))) return false;
  }
  return true;
}
function isLink(s) {
  if (!isTekst(s) || s.length > 2000) return false;
  if (!s.startsWith('https://')) return false;
  let r = s.slice(8);
  // host tot aan eerste : / ? #
  let k = 0; while (k < r.length && !':/?#'.includes(r[k])) k++;
  const host = r.slice(0, k); r = r.slice(k);
  const labels = host.split('.');
  if (labels.length < 2) return false;
  for (const l of labels) {
    if (l.length < 1 || l.length > 63) return false;
    for (const ch of l) if (!'abcdefghijklmnopqrstuvwxyz0123456789-'.includes(ch)) return false;
    if (l[0] === '-' || l[l.length - 1] === '-') return false;
  }
  const top = labels[labels.length - 1];
  if (!'abcdefghijklmnopqrstuvwxyz'.includes(top[0])) return false;
  if (r[0] === ':') {
    let n = 1; while (n < r.length && '0123456789'.includes(r[n])) n++;
    if (n - 1 < 1 || n - 1 > 5) return false;
    if (Number(r.slice(1, n)) > 65535) return false;
    r = r.slice(n);
  }
  if (r === '') return true;
  if (!'/?#'.includes(r[0])) return false;
  const MAG = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~:/?#[]@!$&'()*+,;=%{}|^";
  for (let i = 0; i < r.length; i++) if (!MAG.includes(r[i])) return false;
  return true;
}
function isLinkvolgorde(s) {
  if (s === '') return true;
  const d = s.split(' ');
  return d.length <= 9 && d.every(x => /^[a-z0-9]{4}$/.test(x) && !/\n/.test(x));
}
const KLEUREN = ['leisteen', 'kobalt', 'paars', 'framboos', 'steenrood', 'oker', 'groen', 'groenblauw']; // uit de regeltabel, hoofdstuk M
const HERHAAL = ['week', 'maand', 'kwartaal', 'halfjaar', 'jaar'];
const SOORTEN = ['context', 'map', 'lijst', 'item'];
const een = s => s === '1';
const tijd = s => isTijdstip(s);
const TABEL = {
  context: s => isId(s) || isVraagId(s), map: s => isId(s) || isVraagId(s), lijst: s => isId(s) || isVraagId(s),
  linkvolgorde: isLinkvolgorde,
  weg: tijd, klaar: tijd, gemaakt: tijd,
  kleur: s => KLEUREN.includes(s),
  tags: isTags,
  fav: een, herhaalNa: een, vast: een, inbox: een, volg: een, permanent: een,
  prio: s => s === 'hoog' || s === 'laag',
  aard: s => s === 'actie' || s === 'notitie',
  datum: isPeriode,
  herhaal: s => HERHAAL.includes(s), herhaalde: s => HERHAAL.includes(s),
  maanddag: s => /^([1-9]|[12][0-9]|3[01])$/.test(s) && !/\n/.test(s), // A1-RAAD 10: zonder voorloopnul
  uitgesteld: s => s === '1' || isDag(s),
  van: s => isId(s), // A1-RAAD: "een id, ook een afgeleid id" = geen ?-id
};

// ---- nieuw in A2a: tekstvelden (P1)
function isTekstveld(naam) { return naam === 'naam' || naam === 'notitie' || (isTekst(naam) && naam.length === 9 && naam.startsWith('link.') && /^[a-z0-9]{4}$/.test(naam.slice(5))); }
function sleutelTekst(hlc, p) { return String(hlc) + '.' + p; }

// V6, G: een id of ?-id naar de vorm, één spatie, een getal van 1 t/m 9999 zonder voorloopnul.
// RAAD 82: "één spatie" is precies één U+0020; de ouder mag ook een ?-id zijn dat als ouder niet kan kloppen (C4
// beslist dat tegen de stand, niet het lezen).
function isOuderVorm(s) { return isTekst(s) && (isId(s) || isVraagId(s)); }
function isVolgordeWaarde(w) {
  const k = w.lastIndexOf(' ');
  if (k < 0) return false;
  const plek = w.slice(k + 1);
  return /^[1-9][0-9]{0,3}$/.test(plek) && !/\n/.test(plek) && isOuderVorm(w.slice(0, k));
}
// uitkomst: 'ok' | 'veldnaam' | 'waarde' | 'soort'   ('nogniet' komt sinds V8 niet meer voor)
function veldOordeel(naam, w) {
  if (!isVeldnaam(naam)) return 'veldnaam';
  if (naam === 'soort') return 'soort';
  if (!isTekst(w) || !welgevormd(w) || bytes(w) > 100000) return 'waarde';
  if (w === '') return 'ok'; // leeg mag, ook bij een tekstveld (P1, P6)
  // Q9 (was RAAD 16): de kern controleert van een notitie alleen welgevormd en 100.000 bytes; een link mag leeg zijn
  if (naam.startsWith('vink.')) return w === '1' ? 'ok' : 'waarde'; // S1, S5: `1` of leeg (leeg is hierboven al goed)
  if (naam === 'volgorde') return isVolgordeWaarde(w) ? 'ok' : 'waarde'; // V6
  if (naam === 'naam') return isNaam(w) ? 'ok' : 'waarde';
  if (naam === 'notitie') return 'ok'; // welgevormd en hooguit 100.000 bytes is hierboven al gecontroleerd
  if (naam.startsWith('link.')) return isLink(w) ? 'ok' : 'waarde';
  if (Object.prototype.hasOwnProperty.call(TABEL, naam)) return TABEL[naam](w) ? 'ok' : 'waarde';
  return 'ok'; // onbekend veld: bewaard
}

// ---- voort lezen (P3, Q5). rij is een echte rij; h en p zijn de sleutel van de handeling zelf.
// uitkomst: { telt: [sleutel in tekst, oplopend], overgeslagen }
function leesVoort(rij, h, p) {
  const telt = []; // paren [hlc, profiel]
  let overgeslagen = 0;
  for (let i = 0; i < rij.length; i++) {
    // RAAD 2 (nog open): "welgevormde sleutel in tekst" = wat sleutelUitTekst van A1 aanneemt: hlc binnen de noodrem,
    // een geldig profiel (ook `omzet`), geen voorloopnul
    const s = sleutelUitTekst(rij[i]);
    if (s === null) { overgeslagen++; continue; }               // geen tekst of geen sleutel
    if (sleutelCmp(s[0], s[1], h, p) >= 0) { overgeslagen++; continue; } // gelijk aan of hoger dan de eigen sleutel
    if (telt.some(t => t[0] === s[0] && t[1] === s[1])) continue; // RAAD 1, beslist in Q5: een dubbele telt één keer en wordt niet geteld
    telt.push(s);
  }
  // R3, T9 (was RAAD 40): gesorteerd als tekst = per teken op de code, zonder taalregel; "10.aaaaaaaa" vóór "5.cccccccc".
  const uit = telt.map(t => sleutelTekst(t[0], t[1]));
  uit.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
  return { telt: uit, overgeslagen };
}
// Q5: een vt "die er wel is". RAAD 25: er wel zijn = een eigen eigenschap met een andere waarde dan undefined
// (in JSON bestaat undefined niet; null is er dus wel).
function isEr(x) { return x !== undefined; }

// ---- lezen van één element (vorm van de uitkomst: zie bovenaan)
function leesElement(x, bestandsProfiel) {
  if (x === null || typeof x !== 'object' || Array.isArray(x)) return { t: 'rommel' };
  const eigen = k => Object.prototype.hasOwnProperty.call(x, k) ? x[k] : undefined;
  const a = eigen('a');
  if (!isTekst(a)) return { t: 'rommel' };
  if (!['nieuw', 'zet', 'noem', 'vink', 'volgorde'].includes(a)) return { t: 'onbekend' };
  const h = eigen('h');
  if (!hlcGeldig(h)) return { t: 'vervalt', cat: 'sleutel' };
  let p = eigen('p');
  if (p === undefined) p = bestandsProfiel;
  if (!profielGeldig(p)) return { t: 'vervalt', cat: 'sleutel' };
  if (a === 'volgorde') {
    // V1, V9: na de sleutel de redenen "ouder", "ids", "geen id". Een `id` en andere eigenschappen worden overgeslagen.
    const ouder = eigen('o');
    if (!isOuderVorm(ouder)) return { t: 'vervalt', cat: 'ouder' };
    const rij = eigen('ids');
    if (!Array.isArray(rij)) return { t: 'vervalt', cat: 'ids' };
    const aantal = rij.length; // V10: de lengte van de rij wordt één keer gelezen
    if (aantal > 9999) return { t: 'vervalt', cat: 'ids' }; // geteld vóór het ontdubbelen
    const laatste = new Map(); // id -> laatste plek waarop het genoemd is
    const idVervallen = [];
    for (let i = 0; i < aantal; i++) {
      const e = rij[i]; // U7: elk element wordt één keer gelezen
      if (isId(e)) laatste.set(e, i); else idVervallen.push([i, 'id']); // V2: een ?-id of een id met `0` vooraan geldt niet
    }
    // V5: geen enkel element geldt (ook een lege rij): de handeling vervalt, zonder de elementen te melden
    if (laatste.size === 0) return { t: 'vervalt', cat: 'geenid' };
    // V3: van een dubbel id telt de laatste plek; de overgebleven ids in de volgorde van die plekken
    const ids = [...laatste.entries()].sort((x, y) => x[1] - y[1]).map(x => x[0]);
    // RAAD 81: de vorm is gekozen; een gelezen volgorde heeft geen `id` en zijn velden staan niet in `velden`
    return { t: 'geldt', a, ouder, ids, hlc: h, p, velden: [], veldVervallen: [], voort: {}, overgeslagen: 0, idVervallen };
  }
  const id = eigen('id');
  if (!isId(id)) return { t: 'vervalt', cat: 'id' };

  if (a === 'vink') {
    // S2, S15: na het id de reden "vakjes", dan "geen vakje"
    const k = eigen('k');
    if (!Array.isArray(k)) return { t: 'vervalt', cat: 'vakjes' };
    const aantalK = k.length; // V10: de lengte van de rij wordt één keer gelezen
    if (aantalK > 999) return { t: 'vervalt', cat: 'vakjes' }; // de grens telt alle elementen, ook de ongeldige
    const aan = new Map(); // 'regel.volgnr' -> [regel, volgnr, stand]
    const vakVervallen = [];
    for (let i = 0; i < aantalK; i++) {
      const e = k[i];
      // U7: elk deel van een element wordt één keer gelezen; wat gecontroleerd is, is wat geldt
      let regel, volgnr, st, lengte = -1;
      if (Array.isArray(e)) { lengte = e.length; if (lengte === 3) { regel = e[0]; volgnr = e[1]; st = e[2]; } }
      // T9 (was RAAD 42): getallen zoals JSON ze geeft; 1.0 is 1 en -0 is 0
      const goed = lengte === 3 && isTekst(regel) && /^[0-9a-f]{8}$/.test(regel) && !/\n/.test(regel) &&
        typeof volgnr === 'number' && Number.isInteger(volgnr) && volgnr >= 1 && volgnr <= 999 && (st === 0 || st === 1);
      if (!goed) { vakVervallen.push([i, 'vakje']); continue; }
      const naam = regel + '.' + volgnr;
      const o = aan.get(naam);
      if (!o || st === 1) aan.set(naam, [regel, volgnr, st === 1 || (o && o[2] === 1) ? 1 : 0]); // S3: aan wint
    }
    // T8 (was RAAD 43): bij "geen vakje" worden de elementen niet afzonderlijk gemeld
    if (aan.size === 0) return { t: 'vervalt', cat: 'geenvakje' };
    const vakjes = [...aan.values()].sort((x, y) => x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1]); // S3: regel, dan volgnr (T9, was RAAD 45: als getal)
    // RAAD 55: de vorm is gekozen: de vakjes staan er twee keer in, als `vakjes` en als vinkvelden in `velden`
    return { t: 'geldt', a, id, hlc: h, p, velden: vakjes.map(v => ['vink.' + v[0] + '.' + v[1], v[2] === 1 ? '1' : '']),
      veldVervallen: [], voort: {}, overgeslagen: 0, vakjes, vakVervallen };
  }

  if (a === 'noem') {
    // P4, P10, Q3. Volgorde van de redenen: veldnaam, dan "geen tekstveld", dan "geen verwijzing" (RAAD 3, beslist in Q3).
    const v = eigen('v');
    if (!isTekst(v) || !isVeldnaam(v)) return { t: 'vervalt', cat: 'veldnaam' };
    // RAAD 4 en 5, beslist in Q3: een noem op `soort`, een vinkveld, `volgorde` of een onbekend veld is "geen
    // tekstveld"; een noem houdt een logbestand nooit tegen.
    if (!isTekstveld(v)) return { t: 'vervalt', cat: 'geentekstveld' };
    const vt = eigen('vt');
    // Q5: een vt die er wel is maar geen rij is, telt als één overgeslagen verwijzing; een vt die ontbreekt niet
    if (!Array.isArray(vt)) return { t: 'vervalt', cat: 'geenverwijzing', overgeslagen: isEr(vt) ? 1 : 0 };
    const lv = leesVoort(vt, h, p);
    if (lv.telt.length === 0) return { t: 'vervalt', cat: 'geenverwijzing', overgeslagen: lv.overgeslagen };
    // RAAD 6, beslist in Q3: een `w` (of iets anders) in een noem wordt overgeslagen; de noem geldt en draagt geen tekst.
    return { t: 'geldt', a, id, hlc: h, p, velden: [], veldVervallen: [], voort: { [v]: lv.telt }, overgeslagen: lv.overgeslagen };
  }

  if (a === 'zet') {
    const v = eigen('v'), w = eigen('w');
    if (!isTekst(v)) return { t: 'vervalt', cat: 'veldnaam' };
    const o = veldOordeel(v, w);
    // P1: een tekst-zet met een ongeldige waarde vervalt met zijn voort.
    // RAAD 26: van zo'n vervallen tekst-zet wordt niets geteld (Q5 noemt alleen de noem die vervalt).
    if (o !== 'ok') return { t: 'vervalt', cat: o };
    if (!isTekstveld(v)) {
      // RAAD 7, beslist in Q4: een `vt` bij een zet van een veld dat geen tekstveld is: overgeslagen, niet geteld.
      // S5: ook een vinkveld heeft geen voort.
      return { t: 'geldt', a, id, hlc: h, p, velden: [[v, w]], veldVervallen: [], voort: {}, overgeslagen: 0 };
    }
    const vt = eigen('vt');
    // P2: ontbreekt vt of is het geen rij, dan een lege rij. RAAD 10, beslist in Q5: is hij er wel en geen rij,
    // dan telt dat als één overgeslagen verwijzing.
    const lv = leesVoort(Array.isArray(vt) ? vt : [], h, p);
    return { t: 'geldt', a, id, hlc: h, p, velden: [[v, w]], veldVervallen: [], voort: { [v]: lv.telt },
      overgeslagen: lv.overgeslagen + (isEr(vt) && !Array.isArray(vt) ? 1 : 0) };
  }

  // nieuw
  const s = eigen('s');
  if (!isTekst(s) || !SOORTEN.includes(s)) return { t: 'vervalt', cat: 'soort' };
  const v = eigen('v');
  const velden = [], veldVervallen = [];
  if (v !== undefined) {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) return { t: 'vervalt', cat: 'vorm' };
    for (const n of Object.keys(v)) {
      const w = v[n]; // AC4: elke waarde wordt één keer gelezen
      const o = veldOordeel(n, w);
      if (o === 'ok') velden.push([n, w]); else veldVervallen.push([n, o]);
    }
  }
  // P2: vt is een lijst van tekstveld naar rij. RAAD 20, beslist in Q5: "geen lijst van velden" = null, een rij,
  // of geen object; dat telt als één overgeslagen verwijzing.
  // RAAD 27: die ene telt ook als de nieuw geen enkel geldend tekstveld heeft (Q5 stelt geen voorwaarde).
  let vt = eigen('vt');
  const voort = {};
  let overgeslagen = 0;
  if (vt === null || typeof vt !== 'object' || Array.isArray(vt)) { if (isEr(vt)) overgeslagen++; vt = {}; }
  for (const [n] of velden) {
    if (!isTekstveld(n)) continue;
    const rij = Object.prototype.hasOwnProperty.call(vt, n) ? vt[n] : undefined;
    // RAAD 8, beslist in Q5: staat er bij een geldend tekstveld iets anders dan een rij, dan een lege voort, en dat
    // telt als één overgeslagen verwijzing
    const lv = leesVoort(Array.isArray(rij) ? rij : [], h, p);
    voort[n] = lv.telt; overgeslagen += lv.overgeslagen + (isEr(rij) && !Array.isArray(rij) ? 1 : 0);
  }
  // RAAD 9, beslist in Q5: wat in vt staat bij een veld dat geen geldend tekstveld van deze nieuw is, wordt
  // overgeslagen en niet geteld
  return { t: 'geldt', a, id, hlc: h, p, soort: s, velden, veldVervallen, voort, overgeslagen };
}

function leesLog(hs, bestandsProfiel) {
  const uit = { toepasbaar: true, geldig: [], vervallen: [], rommel: 0, overgeslagen: 0, overgeslagenBij: [] };
  if (!Array.isArray(hs)) return { toepasbaar: false, geldig: [], vervallen: [], rommel: 0, overgeslagen: 0, overgeslagenBij: [] };
  const tel = r => { if (r.overgeslagen > 0) { uit.overgeslagen += r.overgeslagen; uit.overgeslagenBij.push([r.i, r.overgeslagen]); } };
  for (let i = 0; i < hs.length; i++) {
    const r = leesElement(hs[i], bestandsProfiel); r.i = i;
    if (r.t === 'onbekend') uit.toepasbaar = false;
    // V8: O6 is vervallen; alleen een onbekende actie houdt een bestand nog tegen
    else if (r.t === 'rommel') uit.rommel++;
    else if (r.t === 'vervalt') { uit.vervallen.push(r); if (r.cat === 'geenverwijzing') tel(r); }
    else { uit.geldig.push(r); tel(r); }
  }
  // Q5, R4: van een tegengehouden bestand wordt niets geteld.
  // T9 (was RAAD 41): overgeslagenBij noemt alleen de handelingen met een aantal groter dan 0, als [plek, aantal].
  if (!uit.toepasbaar) { uit.geldig = []; uit.overgeslagen = 0; uit.overgeslagenBij = []; }
  return uit;
}

// ---- de stand (vorm: zie bovenaan). Een functie van de VERZAMELING geldige handelingen.
function tekstdeel(rec, veld) {
  if (!rec.tekst.has(veld)) rec.tekst.set(veld, { teksten: new Map(), genoemd: new Set() });
  return rec.tekst.get(veld);
}
// P5, eerste deel: alle sleutels van V worden genoemd, en een niet-genoemde tekst met zo'n sleutel verdwijnt.
// Q1: een sleutel noemen haalt ALLE teksten met die sleutel weg. Q7 (was RAAD 14): per record en per tekstveld.
// RAAD 29: een verwijzing wijst een sleutel aan, geen tekst; van twee teksten onder één sleutel gaat de andere dus mee.
function noemToe(rec, veld, V) {
  const d = tekstdeel(rec, veld);
  for (const k of V) { d.genoemd.add(k); d.teksten.delete(k); }
}
// P5 en Q1: een tekst T met sleutel K en voort V toepassen.
function tekstToe(rec, veld, w, hlc, p, V) {
  // Q6 (was RAAD 12 en 13): de voort telt altijd, ook als de tekst zelf niet bewaard wordt
  noemToe(rec, veld, V);
  const d = tekstdeel(rec, veld);
  const K = sleutelTekst(hlc, p);
  if (d.genoemd.has(K)) return;                 // een tekst waarvan de sleutel genoemd is, wordt nooit bewaard
  // Q1: onthouden op sleutel en inhoud. RAAD 28: "dezelfde tekst" is letterlijk dezelfde tekenreeks, zonder
  // normalisatie. Bij het toepassen wordt niets geteld (was RAAD 17).
  if (!d.teksten.has(K)) d.teksten.set(K, new Set());
  d.teksten.get(K).add(w);
}
function pasToe(st, g) {
  if (g.a === 'volgorde') {
    // V4: het n-de id krijgt het veld volgorde = ouder, één spatie, n, met de sleutel van de handeling (A4).
    // Een id zonder record krijgt een onvolledig record; de ouder zelf krijgt geen record.
    for (let n = 1; n <= g.ids.length; n++) pasToe(st, { a: 'zet', id: g.ids[n - 1], hlc: g.hlc, p: g.p, velden: [['volgorde', g.ouder + ' ' + n]], voort: {} });
    return st;
  }
  // P8, Q6 (was RAAD 18): elke geldige handeling laat het record ontstaan, ook een tekst waarvan de sleutel al genoemd is
  if (!st.has(g.id)) st.set(g.id, { id: g.id, velden: new Map(), tekst: new Map() });
  const rec = st.get(g.id);
  const zet = (n, w, laagsteWint) => {
    const o = rec.velden.get(n);
    if (!o) { rec.velden.set(n, [w, g.hlc, g.p]); return; }
    let c = sleutelCmp(g.hlc, g.p, o[1], o[2]);
    if (laagsteWint) c = -c;
    if (c > 0 || (c === 0 && cmpCodepunt(w, o[0]) > 0)) rec.velden.set(n, [w, g.hlc, g.p]);
  };
  if (g.a === 'nieuw') zet('soort', g.soort, true);
  for (const [n, w] of g.velden) {
    if (isTekstveld(n)) tekstToe(rec, n, w, g.hlc, g.p, g.voort[n] || []);
    else zet(n, w, false);
  }
  if (g.a === 'noem') for (const n of Object.keys(g.voort)) noemToe(rec, n, g.voort[n]);
  return st;
}
function stand(geldigen) {
  if (!Array.isArray(geldigen)) throw fout('gebruik', 'stand: geen rij gelezen handelingen'); // AC2
  const st = new Map();
  for (const g of geldigen) pasToe(st, g);
  return st;
}

// ---- opvragen
function sleutelTekstCmp(a, b) { const x = sleutelUitTekst(a), y = sleutelUitTekst(b); return sleutelCmp(x[0], x[1], y[0], y[1]); }
function deelVan(st, id, veld) { const rec = st.get(id); return rec && rec.tekst.has(veld) ? rec.tekst.get(veld) : null; }
function nietGenoemd(st, id, veld) { // Q2: van de hoogste sleutel naar de laagste, dan van de hoogste tekst naar de laagste
  const d = deelVan(st, id, veld);
  if (!d) return [];
  const uit = [];
  for (const [k, waarden] of d.teksten) { const s = sleutelUitTekst(k); for (const w of waarden) uit.push({ sleutel: k, hlc: s[0], p: s[1], waarde: w }); }
  return uit.sort((a, b) => -(sleutelCmp(a.hlc, a.p, b.hlc, b.p) || cmpCodepunt(a.waarde, b.waarde)));
}
function geldendeTekst(st, id, veld) { // P6, Q2, Q8
  const n = nietGenoemd(st, id, veld);
  return n.length ? n[0] : { waarde: '', sleutel: null, hlc: null, p: null };
}
function andereVersies(st, id, veld) { return nietGenoemd(st, id, veld).slice(1); } // Q2 (was RAAD 15)
function getoondeAndereVersies(st, id, veld) { // R5 (vervangt P7): niet gelijk aan de geldende en niet leeg
  const g = geldendeTekst(st, id, veld);
  return andereVersies(st, id, veld).filter(v => v.waarde !== g.waarde && v.waarde !== '');
}
// R6, T11 (was RAAD 46): "een leeg veld" = een veld zonder niet-genoemde tekst; een lege geldende tekst staat wel
// in de voort. Gesorteerd als tekst, net als de gelezen voort (R3).
function voortBijOpenen(st, id, veld) {
  const g = geldendeTekst(st, id, veld);
  if (g.sleutel === null) return [];
  const getoond = getoondeAndereVersies(st, id, veld);
  const uit = new Set([g.sleutel]);
  for (const v of andereVersies(st, id, veld)) if (!getoond.some(x => x.sleutel === v.sleutel && x.waarde === v.waarde)) uit.add(v.sleutel);
  return [...uit].sort();
}
function genoemdeSleutels(st, id, veld) {
  const d = deelVan(st, id, veld);
  return d ? [...d.genoemd].sort(sleutelTekstCmp) : [];
}
function sleutelsMetMeerTeksten(st, id, veld) { // Q1: "aan de stand te zien"
  const d = deelVan(st, id, veld);
  return d ? [...d.teksten.entries()].filter(e => e[1].size > 1).map(e => e[0]).sort(sleutelTekstCmp) : [];
}
function tekstveldenVan(st, id) { const rec = st.get(id); return rec ? [...rec.tekst.keys()].sort() : []; }
function veldVan(st, id, veld) { // P6: de waarde en de sleutel van een veld, ook van een tekstveld
  const rec = st.get(id);
  if (!rec) return null;
  if (isTekstveld(veld)) { const g = geldendeTekst(st, id, veld); return g.sleutel === null ? null : [g.waarde, g.hlc, g.p]; }
  return rec.velden.has(veld) ? rec.velden.get(veld) : null;
}

// S6. RAAD 47: de regeltabel noemt alleen de namen van deze drie functies; de vorm is gekozen.
function veldWaarde(st, id, veld) { const v = veldVan(st, id, veld); return v === null ? '' : v[0]; }
function veldSleutel(st, id, veld) { const v = veldVan(st, id, veld); return v === null ? null : sleutelTekst(v[1], v[2]); }
function veldNamen(st, id) { const rec = st.get(id); return rec ? [...rec.velden.keys(), ...rec.tekst.keys()].sort() : []; }

// ---- vinkjes: de regel met een vakje, de hash, de vakjes van een tekst, getoond, de tik en opslaan (S8 t/m S14)
function utf8Bytes(s) {
  const uit = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length && s.charCodeAt(i + 1) >= 0xDC00 && s.charCodeAt(i + 1) <= 0xDFFF) {
      c = 0x10000 + ((c - 0xD800) << 10) + (s.charCodeAt(i + 1) - 0xDC00); i++;
    } else if (c >= 0xD800 && c <= 0xDFFF) c = 0xFFFD; // U4 (was RAAD 44): een los halfteken telt als U+FFFD (EF BF BD)
    if (c < 0x80) uit.push(c);
    else if (c < 0x800) uit.push(0xC0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) uit.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else uit.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return uit;
}
function regelHash(regeltekst) { // S9: FNV-1a, 32 bits
  let h = 2166136261;
  for (const b of utf8Bytes(regeltekst)) { h = (h ^ b) >>> 0; h = Math.imul(h, 16777619) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
// S8: één regel (zonder U+000A). Alleen U+0020 is een spatie.
// T5 (was RAAD 48): een U+000D aan het eind van een regel hoort bij de regeltekst; het opschonen haalt die vooraf weg.
function regelMetVakje(regel) {
  let i = 0;
  while (regel[i] === ' ') i++;
  if (regel[i] !== '[' || regel[i + 2] !== ']') return null;
  const t = regel[i + 1];
  if (t !== ' ' && t !== 'x' && t !== 'X') return null;
  if (regel[i + 3] !== ' ') return null; // één of meer spaties na het vakje
  let a = i + 3, b = regel.length;
  while (a < b && regel[a] === ' ') a++;
  while (b > a && regel[b - 1] === ' ') b--;
  if (a === b) return null; // de regeltekst is niet leeg
  // T5 (was RAAD 56): een regeltekst van alleen een tab of een harde spatie is niet leeg, dus dat is een vakje
  return { stand: t === ' ' ? 0 : 1, regeltekst: regel.slice(a, b), plek: i + 1 };
}
function vakjesVanTekst(tekst) { // S10, S11
  const uit = [], teller = new Map();
  const regels = tekst.split('\n');
  for (let nr = 0; nr < regels.length; nr++) {
    const v = regelMetVakje(regels[nr]);
    if (!v) continue;
    const regel = regelHash(v.regeltekst);
    const n = (teller.get(regel) || 0) + 1; teller.set(regel, n);
    uit.push({ regelnr: nr, regel, volgnr: n <= 999 ? n : null, stand: v.stand }); // S10: het duizendste en latere heeft geen volgnr
  }
  return uit;
}
// S12. RAAD 49, beslist in T4: vakjes bestaan alleen in het tekstveld `notitie`.
function getoondeVakjes(st, id) {
  return vakjesVanTekst(geldendeTekst(st, id, 'notitie').waarde).map(v => {
    const veld = v.volgnr === null ? null : veldVan(st, id, 'vink.' + v.regel + '.' + v.volgnr);
    if (veld === null) return { regelnr: v.regelnr, regel: v.regel, volgnr: v.volgnr, stand: v.stand, bron: 'tekst' };
    return { regelnr: v.regelnr, regel: v.regel, volgnr: v.volgnr, stand: veld[0] === '1' ? 1 : 0, bron: 'veld' };
  });
}
// T1 (was RAAD 50): de geldende notitie met de getoonde standen erin. Alleen het teken tussen de haken verandert,
// en alleen waar de getoonde stand afwijkt van de stand in de tekst.
function tekstMetGetoond(st, id) {
  const regels = geldendeTekst(st, id, 'notitie').waarde.split('\n');
  for (const g of getoondeVakjes(st, id)) {
    const v = regelMetVakje(regels[g.regelnr]);
    if (v.stand !== g.stand) regels[g.regelnr] = regels[g.regelnr].slice(0, v.plek) + (g.stand === 1 ? 'x' : ' ') + regels[g.regelnr].slice(v.plek + 1);
  }
  return regels.join('\n');
}
// T1: de vergelijkingsbasis is deze tekst en zijn vakjes (regel, volgnr, stand).
// RAAD 60: de vorm { tekst, vakjes } is gekozen; een vakje zonder volgnr (S10) staat niet in `vakjes`.
function vergelijkingsbasis(st, id) {
  const tekst = tekstMetGetoond(st, id);
  return { tekst, vakjes: vakjesVanTekst(tekst).filter(v => v.volgnr !== null).map(v => [v.regel, v.volgnr, v.stand]) };
}
// S13, U3 (vervangt T10): een tik wijst het getoonde vakje aan; de notitie wordt niet opnieuw ontleed.
// U11: de getoonde stand is waar of onwaar; "geen volgnr" is null; een vakje waarin het volgnr ontbreekt is een fout.
// RAAD 80: getoondeVakjes van deze referentie geeft de stand als 0 of 1 (S11, S12); daarom gelden hier naast true
// en false ook 0 en 1. De uitkomst draagt de stand altijd als 0 of 1 (de vorm van een vink, S2).
// De vorm wordt altijd helemaal gecontroleerd, ook bij een vakje zonder volgnr.
function tikVanVakje(vakje) {
  if (vakje === null || typeof vakje !== 'object' || Array.isArray(vakje)) throw fout('gebruik', 'tikVanVakje: geen vakje');
  const regel = vakje.regel, volgnr = vakje.volgnr, st = vakje.stand;
  if (!isTekst(regel) || !/^[0-9a-f]{8}$/.test(regel) || /\n/.test(regel)) throw fout('gebruik', 'tikVanVakje: regel is geen 8 hex-tekens');
  const geen = volgnr === null; // U11: ontbreken (undefined) is een fout
  if (!geen && !(typeof volgnr === 'number' && Number.isInteger(volgnr) && volgnr >= 1 && volgnr <= 999)) throw fout('gebruik', 'tikVanVakje: volgnr is geen geheel getal van 1 t/m 999 en ook niet "geen"');
  if (st !== 0 && st !== 1 && st !== true && st !== false) throw fout('gebruik', 'tikVanVakje: stand is geen 0 of 1');
  if (geen) return null;
  return [[regel, volgnr, (st === 1 || st === true) ? 0 : 1]];
}
// S14, T9 (was RAAD 52): van boven naar beneden van de nieuwe tekst; staat een vakje twee keer in de basis, dan telt
// de laatste. T13: nieuweTekst is de opgeschoonde tekst zoals hij opgeslagen wordt.
// U5, U11 (was RAAD 72 en 73): de basis is een rij van drietallen in de vorm van S2 (regel 8 hex-tekens in kleine
// letters, volgnr 1 t/m 999, stand 0 of 1); een nieuwe tekst die geen tekst is, is ook een fout.
function opslaanK(nieuweTekst, vakjes) {
  if (!isTekst(nieuweTekst)) throw fout('gebruik', 'opslaanK: de nieuwe tekst is geen tekst');
  if (!Array.isArray(vakjes)) throw fout('gebruik', 'opslaanK: de vergelijkingsbasis is geen rij');
  const oud = new Map();
  for (let i = 0; i < vakjes.length; i++) {
    const b = vakjes[i];
    if (!Array.isArray(b) || b.length !== 3) throw fout('gebruik', 'opslaanK: element ' + i + ' van de vergelijkingsbasis is geen drietal');
    const regel = b[0], volgnr = b[1], st = b[2];
    if (!isTekst(regel) || !/^[0-9a-f]{8}$/.test(regel) || /\n/.test(regel) || typeof volgnr !== 'number' || !Number.isInteger(volgnr) || volgnr < 1 || volgnr > 999 || (st !== 0 && st !== 1)) throw fout('gebruik', 'opslaanK: element ' + i + ' van de vergelijkingsbasis heeft een verkeerde vorm');
    oud.set(regel + '.' + volgnr, st);
  }
  const k = [];
  for (const v of vakjesVanTekst(nieuweTekst)) {
    if (v.volgnr === null) continue;
    const naam = v.regel + '.' + v.volgnr;
    if (!oud.has(naam) || oud.get(naam) !== v.stand) k.push([v.regel, v.volgnr, v.stand]);
  }
  return k;
}
// U2: de vink bij een `nieuw` op een id dat lokaal al bestaat: S14 met als basis de getoonde vakjes van het
// bestaande record.
// U11 (was RAAD 74): "bestaat" = het id heeft een record in de stand, ook een onvolledig (dan is de basis leeg en
// gaat elk vakje van de nieuwe tekst mee). Bestaat het id niet: [] (T6: geen vink).
function nieuwOpBestaandK(st, id, nieuweTekst) {
  if (!isTekst(nieuweTekst)) throw fout('gebruik', 'nieuwOpBestaandK: de nieuwe tekst is geen tekst');
  if (!st.has(id)) return [];
  return opslaanK(nieuweTekst, vergelijkingsbasis(st, id).vakjes);
}
// T7, U1: "alleen in de stand van vakjes verschillen". Alleen bij een vakje MET een volgnr (S10, per tekst apart
// bepaald) wordt het teken tussen de haken een spatie; een vakje zonder volgnr telt als gewone tekst.
function zonderStanden(tekst) {
  if (!isTekst(tekst)) throw fout('gebruik', 'zonderStanden: geen tekst'); // U11
  const regels = tekst.split('\n');
  for (const v of vakjesVanTekst(tekst)) {
    if (v.volgnr === null) continue;
    const plek = regelMetVakje(regels[v.regelnr]).plek;
    regels[v.regelnr] = regels[v.regelnr].slice(0, plek) + ' ' + regels[v.regelnr].slice(plek + 1);
  }
  return regels.join('\n');
}
// RAAD 61: de uitkomst is true als de teksten voor T7 "gelijk" zijn, dus ook als er helemaal niets verschilt.
function alleenVakjesAnders(tekstA, tekstB) {
  if (!isTekst(tekstA) || !isTekst(tekstB)) throw fout('gebruik', 'alleenVakjesAnders: geen twee teksten'); // U11
  return zonderStanden(tekstA) === zonderStanden(tekstB);
}

// ---- de boom (hoofdstuk W). Weergave: wijzigt niets. Bewust simpel en traag: geen index, alles telkens opnieuw.
function boomSoort(S, id) { // de soort van een volledig record (C2), anders null
  if (!isTekst(id) || !S.has(id)) return null;
  const v = S.get(id).velden.get('soort');
  return v && v[0] !== '' ? v[0] : null;
}
// W3: levend = volledig en `weg` leeg. Een leeggemaakt `weg` (met sleutel) is leeg.
function boomLevend(S, id) { return boomSoort(S, id) !== null && veldWaarde(S, id, 'weg') === ''; }
// W4: de drie functies van een verwijzing naar een knoop. Een verwijzing die geen tekst is, telt als "niets".
function contextplaats(S, X) { return boomSoort(S, X) === 'context' && boomLevend(S, X) ? X : '000'; }
function mapplaats(S, Y) {
  if (boomSoort(S, Y) === 'map') { if (boomLevend(S, Y)) return Y; return '0' + contextplaats(S, veldWaarde(S, Y, 'context')); }
  if (isTekst(Y) && Y[0] === '0') return '0' + contextplaats(S, Y.slice(1));
  return '0' + contextplaats(S, null);
}
function lijstplaats(S, Z) {
  if (boomSoort(S, Z) === 'lijst') { if (boomLevend(S, Z)) return Z; return '0' + mapplaats(S, veldWaarde(S, Z, 'map')); }
  if (isTekst(Z) && Z[0] === '0') return '0' + mapplaats(S, Z.slice(1));
  return '0' + mapplaats(S, null);
}
// W1: het niveau van een knoop. Een record: zijn soort. Een ?-id: `000` is context; `0` + een knoop van het niveau
// context is map; `0` + een knoop van het niveau map is lijst.
// RAAD 90: "een knoop van het niveau context (een context-id of 000)" is hier elk VOLLEDIG record van de soort
// context, ook een weggegooid; `0` + een weggegooide context is dus een ?-knoop (die nooit kinderen heeft).
function boomNiveau(S, knoop) {
  if (!isTekst(knoop) || knoop === '') return null;
  if (knoop[0] !== '0') return boomSoort(S, knoop);
  if (knoop === '000') return 'context';
  const onder = boomNiveau(S, knoop.slice(1));
  return onder === 'context' ? 'map' : onder === 'map' ? 'lijst' : null;
}
// W5: de plaats van een knoop.
function boomPlaats(S, id) {
  if (!isTekst(id) || id === '') return null; // RAAD 91: de wortel zelf heeft geen plaats
  if (id[0] === '0') {
    if (id === '000') return '';
    return boomNiveau(S, id) === null ? null : id.slice(1); // een ?-knoop `0` + N: N (ook als N niet leeft, RAAD 90)
  }
  const soort = boomSoort(S, id);
  if (soort === 'context') return '';
  if (soort === 'map') return contextplaats(S, veldWaarde(S, id, 'context'));
  if (soort === 'lijst') return mapplaats(S, veldWaarde(S, id, 'map'));
  if (soort === 'item') return lijstplaats(S, veldWaarde(S, id, 'lijst'));
  return null; // onvolledig of onbekend
}
// W6: de levende records waarvan de plaats N is (zonder de ?-knoop), op id.
function boomRecordsOnder(S, knoop) {
  const uit = [];
  for (const id of S.keys()) if (boomLevend(S, id) && boomPlaats(S, id) === knoop) uit.push(id);
  return uit.sort();
}
// W8: de ?-knoop die kind van N kan zijn: onder de wortel `000`, onder een knoop van het niveau context of map `0` + N.
function boomVraagVan(S, knoop) {
  if (knoop === '') return '000';
  const niveau = boomNiveau(S, knoop);
  return niveau === 'context' || niveau === 'map' ? '0' + knoop : null;
}
function boomInBeeld(S, vraagId) {
  if (!isTekst(vraagId) || vraagId[0] !== '0' || boomNiveau(S, vraagId) === null) return false; // geen ?-knoop
  if (boomRecordsOnder(S, vraagId).length > 0) return true;
  const dieper = boomVraagVan(S, vraagId); // een ?-knoop die zelf in beeld is, telt mee
  return dieper !== null && boomInBeeld(S, dieper);
}
// W7: een geldige plek. RAAD 93: deze functie kijkt niet naar `fav`; dat een plek op een niet-favoriet "niets doet"
// (W9) zit in de groepen van boomKinderen.
function boomGeldigePlek(S, id) {
  if (!boomLevend(S, id)) return null;
  const w = veldWaarde(S, id, 'volgorde');
  if (!isVolgordeWaarde(w)) return null; // leeg, of geen "P n"
  const k = w.lastIndexOf(' '), P = w.slice(0, k), n = Number(w.slice(k + 1));
  const soort = boomSoort(S, id);
  if (soort === 'context') return P === '000' ? n : null;
  if (soort !== 'map' && soort !== 'lijst') return null; // een item heeft geen plek
  const ouder = veldWaarde(S, id, soort === 'map' ? 'context' : 'map');
  return P === ouder && P[0] !== '0' && boomPlaats(S, id) === P ? n : null;
}
// W6, W8, W9: de kinderen, gegroepeerd.
function boomKinderen(S, knoop) {
  const uit = { metPlek: [], zonderPlek: [], overige: [], laag: [], vraag: null };
  // RAAD 92: iets wat geen knoop is, een item en een record dat niet leeft geven alles leeg. Voor een weggegooid
  // record volgt dat ook vanzelf: de functies van W4 geven nooit een niet-levend record als plaats.
  if (knoop !== '' && (boomNiveau(S, knoop) === null || boomNiveau(S, knoop) === 'item')) return uit;
  if (knoop !== '' && knoop[0] !== '0' && !boomLevend(S, knoop)) return uit;
  const plek = new Map();
  for (const id of boomRecordsOnder(S, knoop)) {
    const n = boomGeldigePlek(S, id), soort = boomSoort(S, id);
    if (soort === 'context') { if (n !== null) { plek.set(id, n); uit.metPlek.push(id); } else uit.zonderPlek.push(id); } // RAAD 94: een context staat alleen in metPlek of zonderPlek; fav en prio tellen niet
    else if (soort === 'item') uit.overige.push(id); // alle items, wat hun fav en prio ook zijn
    else if (veldWaarde(S, id, 'fav') === '1') { // W9: een favoriet met prio laag is een favoriet
      if (n !== null) { plek.set(id, n); uit.metPlek.push(id); } else uit.zonderPlek.push(id);
    } else if (veldWaarde(S, id, 'prio') === 'laag') uit.laag.push(id);
    else uit.overige.push(id);
  }
  uit.metPlek.sort((a, b) => plek.get(a) - plek.get(b) || (a < b ? -1 : a > b ? 1 : 0));
  const vraag = boomVraagVan(S, knoop);
  if (vraag !== null && boomInBeeld(S, vraag)) uit.vraag = vraag;
  return uit;
}

// ---- herhalen (hoofdstuk Z, AD1, AC3). De kern rekent geen datums uit; de functies geven handelingen zonder sleutel.
function periodeVorm(s) {
  if (!isTekst(s)) return null;
  return isDag(s) ? 'dag' : isWeek(s) ? 'week' : isMaand(s) ? 'maand' : isKwartaal(s) ? 'kwartaal' : isJaar(s) ? 'jaar' : null;
}
// Z1: de tabel "past bij": bij de vorm van de datum de herhalingen die passen
const PAST_BIJ = {
  dag: ['week', 'maand', 'kwartaal', 'halfjaar', 'jaar'], week: ['week'], maand: ['maand', 'kwartaal', 'halfjaar', 'jaar'],
  kwartaal: ['kwartaal', 'halfjaar', 'jaar'], jaar: ['jaar'],
};
// de waarde van een veld van één record (een tekstveld: de geldende tekst), '' als het er niet is
function isRecord(rec) { return rec !== null && typeof rec === 'object' && rec.velden instanceof Map && rec.tekst instanceof Map; }
function recWaarde(rec, veld) { return veldWaarde(new Map([['x', rec]]), 'x', veld); }
function recVolledig(rec) { return isRecord(rec) && recWaarde(rec, 'soort') !== ''; }
// Z2. RAAD 101: iets wat geen record is (bijvoorbeeld een onbekend id) herhaalt niet en is niet afgerond.
function herhaalt(rec) {
  if (!recVolledig(rec) || recWaarde(rec, 'soort') !== 'item') return false;
  const aard = recWaarde(rec, 'aard');
  if (aard !== '' && aard !== 'actie') return false;
  const vorm = periodeVorm(recWaarde(rec, 'datum')), herhaal = recWaarde(rec, 'herhaal');
  return vorm !== null && herhaal !== '' && PAST_BIJ[vorm].includes(herhaal); // `weg` en `klaar` tellen niet mee
}
function isAfgerond(rec) {
  return recVolledig(rec) && recWaarde(rec, 'soort') === 'item' && recWaarde(rec, 'klaar') !== '' && !herhaalt(rec);
}
const zetH = (id, v, w) => ({ a: 'zet', id, v, w });
const dagVanMaand = dag => String(Number(dag.slice(8, 10))); // van een dag JJJJ-MM-DD, zonder voorloopnul
// Z3, Z5, Z6 met AD1: een record dat niet bestaat, onvolledig is of geen item is, geeft "niets" (hier: null).
// Een id dat geen tekst is, telt als "bestaat niet" (Z11). `records` dat geen Map is, is verkeerd gebruik.
function itemOfNiets(records, id, wie) {
  if (!(records instanceof Map)) throw fout('gebruik', wie + ': records is geen Map');
  const rec = isTekst(id) ? records.get(id) : undefined;
  if (!recVolledig(rec) || recWaarde(rec, 'soort') !== 'item') return null;
  return rec;
}
// AC3, AD7: de uitkomst en de rij zijn bevroren, de handelingen in de rij niet
const vries = rij => Object.freeze(rij);
// Z2: "de keer D van a is gedaan"
function keerGedaan(records, a, D) {
  if (!isTekst(a) || periodeVorm(D) === null) return false;
  const gid = a + '.' + D;
  return boomLevend(records, gid) && isAfgerond(records.get(gid)) && recWaarde(records.get(gid), 'van') === a;
}
function volgEnUitgesteld(uit, A, id, volg) {
  if (volg && recWaarde(A, 'volg') !== '1') uit.push(zetH(id, 'volg', '1'));
  if (recWaarde(A, 'uitgesteld') !== '') uit.push(zetH(id, 'uitgesteld', ''));
}
// Z3, in de volgorde van de regeltabel. De uitkomst is { handelingen, keer }.
function afronden(records, id, invoer) {
  const klaar_ = (handelingen, keer) => Object.freeze({ handelingen: vries(handelingen), keer });
  const NIETS = () => klaar_([], '');
  // 1. fouten van de aanroeper. RAAD 130: een invoer die geen object is, is ook een fout.
  if (invoer === null || typeof invoer !== 'object') throw fout('gebruik', 'afronden: geen invoer');
  const datum = invoer.datum, klaar = invoer.klaar, volg = invoer.volg; // AK3: een `volgende` in de invoer telt niet
  if (!isTijdstip(klaar)) throw fout('gebruik', 'afronden: klaar is geen geldig tijdstip');
  if (volg !== true && volg !== false) throw fout('gebruik', 'afronden: volg is geen waar of onwaar');
  if (!isTekst(datum)) throw fout('gebruik', 'afronden: datum is geen tekst');
  const A = itemOfNiets(records, id, 'afronden');
  // AN4.1: A is er niet, is geen item of is een notitie: niets
  if (A === null || recWaarde(A, 'aard') === 'notitie') return NIETS();
  // AN4.2: is de datum van de invoer een andere dan de datum van A, en is de keer van de invoer gedaan: niets (het
  // scherm liep achter). Staat A op de keer die de gebruiker zag, dan gaat het verder, ook als die keer al gedaan is.
  // Is de invoer `datum` geen geldige datum, dan is die keer niet gedaan (Z11).
  if (recWaarde(A, 'datum') !== datum && keerGedaan(records, id, datum)) return NIETS();
  const uit = [];
  // 3. A herhaalt niet
  if (!herhaalt(A)) {
    if (recWaarde(A, 'klaar') !== '') return NIETS();
    uit.push(zetH(id, 'klaar', klaar));
    volgEnUitgesteld(uit, A, id, volg);
    return klaar_(uit, '');
  }
  // 4. A herhaalt: D is de datum waar A NU op staat (mag een andere zijn dan de invoer)
  const D = recWaarde(A, 'datum');
  // AK3: de kern rekent de volgende keer zelf uit, vanaf de dag van klaar (de eerste tien tekens)
  let volgende = volgendeKeer(D, recWaarde(A, 'herhaal'), klaar.slice(0, 10), recWaarde(A, 'maanddag'), recWaarde(A, 'herhaalNa') === '1');
  // AK3: een keer die al gedaan is, wordt overgeslagen: één stap verder in het vaste schema, zolang het nodig is.
  // w is leeg als herhaalNa van A 1 is of de datum van A geen dag is; anders de maanddag van A, of de dag van de
  // maand van de datum van A.
  const w = recWaarde(A, 'herhaalNa') === '1' || periodeVorm(D) !== 'dag' ? '' : recWaarde(A, 'maanddag') !== '' ? recWaarde(A, 'maanddag') : dagVanMaand(D);
  while (volgende !== '' && keerGedaan(records, id, volgende)) volgende = volgendeKeer(volgende, recWaarde(A, 'herhaal'), klaar.slice(0, 10), w, false);
  // AN4.4: staat A op een keer die al gedaan is, dan schuift A alleen door: de datum, en de maanddag als die anders
  // wordt (Z3.6.5). Geen gedaan item, geen klaar, geen volg, geen uitgesteld; keer is leeg. Geen volgende keer: niets.
  if (keerGedaan(records, id, D)) {
    if (volgende === '') return NIETS();
    uit.push(zetH(id, 'datum', volgende));
    const gw = periodeVorm(D) === 'dag' && recWaarde(A, 'herhaal') !== 'week' ? (recWaarde(A, 'maanddag') !== '' ? recWaarde(A, 'maanddag') : dagVanMaand(D)) : null;
    const md = gw !== null && recWaarde(A, 'herhaalNa') !== '1' && dagVanMaand(volgende) !== gw ? gw : '';
    if (md !== recWaarde(A, 'maanddag')) uit.push(zetH(id, 'maanddag', md));
    return klaar_(uit, '');
  }
  // 5. de grens van drie; AK3: een lege volgende keer geeft hetzelfde
  if (id.split('.').length - 1 >= 3 || volgende === '') {
    uit.push(zetH(id, 'herhaal', ''));
    uit.push(zetH(id, 'klaar', klaar));
    volgEnUitgesteld(uit, A, id, volg);
    return klaar_(uit, ''); // RAAD 150: bij de grens van drie komt er geen gedaan item, dus keer is leeg
  }
  // 6. anders
  const gid = id + '.' + D, bestaatG = records.has(gid); // G: volledig of niet
  let gewenst = null;
  if (periodeVorm(D) === 'dag' && recWaarde(A, 'herhaal') !== 'week') gewenst = recWaarde(A, 'maanddag') !== '' ? recWaarde(A, 'maanddag') : dagVanMaand(D);
  // 6.1 de nieuw. RAAD 132: de volgorde van de velden in v.
  const notitie = tekstMetGetoond(records, id);
  const v = { naam: recWaarde(A, 'naam'), notitie, datum: D, klaar, weg: '', volg: volg ? '1' : '', van: id, herhaalde: recWaarde(A, 'herhaal'), herhaal: '', maanddag: gewenst === null ? '' : gewenst };
  // (AO6 is vervallen, versie 6.27: prio en vast gaan niet mee; Z3.6.1 zoals het was)
  for (const veld of ['aard', 'lijst', 'gemaakt', 'linkvolgorde']) if (recWaarde(A, veld) !== '') v[veld] = recWaarde(A, veld);
  for (const veld of [...A.tekst.keys()].sort()) if (veld.startsWith('link.') && recWaarde(A, veld) !== '') v[veld] = recWaarde(A, veld);
  const nieuw = { a: 'nieuw', id: gid, s: 'item', v };
  // de voort: heeft G een veld `herhaalde` (ook leeg), dan voor elk genoemd tekstveld precies die ene sleutel.
  // RAAD 133: "heeft een veld" = het veld heeft een sleutel in de stand.
  const vorige = bestaatG ? veldVan(records, gid, 'herhaalde') : null;
  if (vorige !== null) { const sleutel = sleutelTekst(vorige[1], vorige[2]); nieuw.vt = {}; for (const veld of Object.keys(v)) if (isTekstveld(veld)) nieuw.vt[veld] = [sleutel]; }
  uit.push(nieuw);
  // 6.2 en 6.3: de rest van de vaste kop
  uit.push(zetH(id, 'klaar', klaar));
  uit.push(zetH(id, 'datum', volgende));
  // 6.4 alleen als G bestaat (ook als G weg is): de vink(s), met de getoonde vakjes van G als basis
  if (bestaatG) { const k = nieuwOpBestaandK(records, gid, notitie); for (let i = 0; i < k.length; i += 999) uit.push({ a: 'vink', id: gid, k: k.slice(i, i + 999) }); }
  // 6.5 maanddag, alleen als de waarde anders is
  const nieuweMaanddag = gewenst !== null && recWaarde(A, 'herhaalNa') !== '1' && dagVanMaand(volgende) !== gewenst ? gewenst : '';
  if (nieuweMaanddag !== recWaarde(A, 'maanddag')) uit.push(zetH(id, 'maanddag', nieuweMaanddag));
  // 6.6 uitgesteld
  if (recWaarde(A, 'uitgesteld') !== '') uit.push(zetH(id, 'uitgesteld', ''));
  return klaar_(uit, D);
}
// ---- de volgende keer (hoofdstuk AK, versie 6.18). Rekenen met dagen van de gregoriaanse kalender, zonder Date,
// zonder klok en zonder tijdzone. Een dag is hier een dagnummer: 0 is 1 januari 0001 (een maandag). Jaren boven 9999
// kunnen tijdens het rekenen voorkomen; of iets "na het jaar 9999" valt, wordt aan het eind bekeken.
const akSchrikkel = j => (j % 4 === 0 && j % 100 !== 0) || j % 400 === 0;
const akMaandLengte = (j, m) => [31, akSchrikkel(j) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
const akJaarLengte = j => akSchrikkel(j) ? 366 : 365;
function akNr(j, m, d) { // het dagnummer van een dag
  const y = j - 1;
  let n = 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400);
  for (let k = 1; k < m; k++) n += akMaandLengte(j, k);
  return n + d - 1;
}
function akDag(nr) { // van een dagnummer naar [jaar, maand, dag]; bewust stap voor stap
  let j = Math.floor(nr / 366) + 1; // nooit te laat
  while (akNr(j + 1, 1, 1) <= nr) j++;
  let rest = nr - akNr(j, 1, 1), m = 1;
  while (rest >= akMaandLengte(j, m)) { rest -= akMaandLengte(j, m); m++; }
  return [j, m, rest + 1];
}
const ak2 = n => (n < 10 ? '0' : '') + n;
const ak4 = n => ('000' + n).slice(-4);
// AK1: een maand een aantal maanden verder: [jaar, maand]
function akMaandVerder(j, m, aantal) { const t = (j * 12 + (m - 1)) + aantal; return [Math.floor(t / 12), t % 12 + 1]; }
// AK1: een dag een aantal maanden verschuiven met een gewenste dag g: het dagnummer
function akVerschuif(j, m, aantal, g) { const [j2, m2] = akMaandVerder(j, m, aantal); return akNr(j2, m2, Math.min(g, akMaandLengte(j2, m2))); }
// AK1: de ISO-week van een dag: [jaar van de week, weeknummer, dagnummer van de maandag]
function akWeekVan(nr) {
  const maandag = nr - nr % 7, donderdag = maandag + 3, j = akDag(donderdag)[0];
  return [j, Math.floor((donderdag - akNr(j, 1, 1)) / 7) + 1, maandag];
}
// de maandag van week w van jaar j: week 1 is de week met 4 januari
function akMaandagVan(j, w) { const jan4 = akNr(j, 1, 4); return jan4 - jan4 % 7 + 7 * (w - 1); }
// Een periode is { soort, jaar, tekst, eerste, laatste }: jaar is het jaar van de periode (bij een week het jaar van
// de week), eerste en laatste zijn dagnummers. De tekst klopt alleen als jaar hooguit 9999 is.
function akPeriodeVanDag(soort, nr) { // AK1: de periode van een soort waarin een dag valt
  const [j, m, d] = akDag(nr);
  if (soort === 'dag') return { soort, jaar: j, tekst: ak4(j) + '-' + ak2(m) + '-' + ak2(d), eerste: nr, laatste: nr };
  if (soort === 'week') { const [wj, w, maandag] = akWeekVan(nr); return { soort, jaar: wj, tekst: ak4(wj) + '-W' + ak2(w), eerste: maandag, laatste: maandag + 6 }; }
  if (soort === 'maand') return { soort, jaar: j, tekst: ak4(j) + '-' + ak2(m), eerste: akNr(j, m, 1), laatste: akNr(j, m, akMaandLengte(j, m)) };
  if (soort === 'kwartaal') { const k = Math.floor((m - 1) / 3) + 1, m1 = 3 * k - 2; return { soort, jaar: j, tekst: ak4(j) + '-K' + k, eerste: akNr(j, m1, 1), laatste: akNr(j, m1 + 2, akMaandLengte(j, m1 + 2)) }; }
  return { soort, jaar: j, tekst: ak4(j), eerste: akNr(j, 1, 1), laatste: akNr(j, 12, 31) };
}
function akPeriodeVanTekst(tekst) { // een geldige datum (Z1) als periode
  const soort = periodeVorm(tekst), j = Number(tekst.slice(0, 4));
  const eersteDag = soort === 'dag' ? akNr(j, Number(tekst.slice(5, 7)), Number(tekst.slice(8, 10))) : soort === 'week' ? akMaandagVan(j, Number(tekst.slice(6, 8)))
    : soort === 'maand' ? akNr(j, Number(tekst.slice(5, 7)), 1) : soort === 'kwartaal' ? akNr(j, 3 * Number(tekst.slice(6, 7)) - 2, 1) : akNr(j, 1, 1);
  return akPeriodeVanDag(soort, eersteDag);
}
const AK_STAP = { maand: 1, kwartaal: 3, halfjaar: 6, jaar: 12 }; // AK1: de stap in maanden (week is 7 dagen)
// AK2, met fouten als Error met soort `gebruik`
function volgendeKeer(datum, herhaal, vandaag, maanddag, na) {
  // 1. fouten van de aanroeper, in deze volgorde
  if (!isTekst(vandaag) || !isDag(vandaag)) throw fout('gebruik', 'herhaalVolgende: vandaag is geen geldige dag');
  if (maanddag !== '' && !(isTekst(maanddag) && /^([1-9]|[12][0-9]|3[01])$/.test(maanddag))) throw fout('gebruik', 'herhaalVolgende: maanddag is niet leeg en geen getal van 1 tot en met 31');
  if (na !== true && na !== false) throw fout('gebruik', 'herhaalVolgende: na is geen waar of onwaar');
  // 2. leeg als datum geen geldige datum is of herhaal niet bij de vorm past
  const vorm = periodeVorm(datum);
  if (vorm === null || !isTekst(herhaal) || !PAST_BIJ[vorm].includes(herhaal)) return '';
  const D = akPeriodeVanTekst(datum), V = akNr(Number(vandaag.slice(0, 4)), Number(vandaag.slice(5, 7)), Number(vandaag.slice(8, 10)));
  const [dj, dm, dd] = akDag(D.eerste);
  // 3. de gewenste dag
  const gewenst = vorm === 'dag' && herhaal !== 'week' ? (maanddag !== '' ? Number(maanddag) : dd) : null;
  // 4. de n-de keer na datum
  const nde = n => {
    if (vorm === 'dag') return akPeriodeVanDag('dag', herhaal === 'week' ? D.eerste + 7 * n : akVerschuif(dj, dm, n * AK_STAP[herhaal], gewenst));
    if (vorm === 'week') return akPeriodeVanDag('week', D.eerste + 7 * n);
    if (vorm === 'maand') { const [j, m] = akMaandVerder(dj, dm, n * AK_STAP[herhaal]); return akPeriodeVanDag('maand', akNr(j, m, 1)); }
    if (vorm === 'kwartaal') { const [j, m] = akMaandVerder(dj, dm, 3 * n * (AK_STAP[herhaal] / 3)); return akPeriodeVanDag('kwartaal', akNr(j, m, 1)); }
    return akPeriodeVanDag('jaar', akNr(dj + n, 1, 1));
  };
  // 5. voorbij op vandaag
  const voorbij = p => p.soort === 'dag' ? p.eerste <= V : p.laatste < V;
  // 6. het vaste schema: de kleinste n waarvoor de n-de keer niet voorbij is (stap voor stap)
  const vast = () => { for (let n = 1; ; n++) { const p = nde(n); if (!voorbij(p)) return p; } };
  let uit;
  if (na) {
    // 7. na afronden: S is de dag één stap na vandaag; K de periode van de soort van datum waarin S valt
    const [vj, vm, vd] = akDag(V);
    const S = herhaal === 'week' ? V + 7 : akVerschuif(vj, vm, AK_STAP[herhaal], vd);
    const K = akPeriodeVanDag(vorm, S);
    if (K.jaar > 9999) return '';
    uit = K.eerste > D.eerste ? K : vast();
  } else uit = vast(); // 8
  // 9. na het jaar 9999: leeg
  return uit.jaar > 9999 ? '' : uit.tekst;
}
// de export: de tekst van de datum of '', en bij een fout van de aanroeper { fout: 'gebruik' }
function herhaalVolgende(datum, herhaal, vandaag, maanddag, na) {
  try { return volgendeKeer(datum, herhaal, vandaag, maanddag, na); } catch (e) {
    if (e instanceof Error && e.soort === 'gebruik') return { fout: 'gebruik' };
    throw e;
  }
}
// Z4 en Z5 (de laatste keer, de keer ervoor, terugtikken) zijn vervallen (AN1); terugtikken is nu dat van AO2.
// AO2 (versie 6.24, besluit 16): terugtikken. `records` is de stand met de wachtlaag; invoer is { nieuwId, weg }.
// Een gewoon afgevinkt item gaat weer open. Een gedaan item van een herhalende actie gaat weg, en er komt een losse
// open actie met een eigen id (een kopie van de gevulde velden); de herhalende actie blijft onaangeroerd.
// versie 6.27: volg gaat wel mee. `weg` hoeft niet genoemd: het is leeg, want G is levend. `soort` staat in s.
const AO_NIET_MEE = ['klaar', 'van', 'herhaal', 'herhaalNa', 'herhaalde', 'maanddag', 'volgorde'];
function terugtikken(records, id, invoer) {
  if (!(records instanceof Map)) throw fout('gebruik', 'terugtikken: records is geen Map');
  // 2.1 de invoer
  if (!isGewoonObject(invoer)) throw fout('gebruik', 'terugtikken: geen invoer');
  const weg = invoer.weg, nieuwId = invoer.nieuwId;
  if (!isTijdstip(weg)) throw fout('gebruik', 'terugtikken: weg is geen geldig tijdstip');
  // AO2.1 (versie 6.26): een nieuwId met een punt erin (de vorm van een afgeleid id, van een keer) is ook gebruik
  if (!isId(nieuwId) || nieuwId.includes('.') || records.has(nieuwId)) throw fout('gebruik', 'terugtikken: nieuwId is geen geldig id, heeft een punt of bestaat al');
  // 2.2 niets
  const G = itemOfNiets(records, id, 'terugtikken');
  if (G === null || !boomLevend(records, id) || !isAfgerond(G)) return vries([]);
  // 2.3 een gewoon afgevinkt item
  if (recWaarde(G, 'van') === '') return vries([zetH(id, 'klaar', '')]);
  // 2.4 G kwam van een herhalende actie: een nieuw item met een eigen id, en G gaat weg.
  // `soort` gaat niet mee (AO2.4 sluit het uit; het is de s van de nieuw).
  const v = {};
  for (const veld of veldNamen(records, id)) {
    if (veld === 'soort' || veld.startsWith('vink.') || AO_NIET_MEE.includes(veld)) continue;
    const w = veld === 'notitie' ? tekstMetGetoond(records, id) : recWaarde(G, veld);
    if (w !== '') v[veld] = w;
  }
  return vries([{ a: 'nieuw', id: nieuwId, s: 'item', v }, zetH(id, 'weg', weg)]);
}
// Z6
function herhalenUit(records, id) {
  const R = itemOfNiets(records, id, 'herhalenUit');
  if (R === null || recWaarde(R, 'herhaal') === '') return vries([]);
  return vries([zetH(id, 'herhaal', ''), zetH(id, 'klaar', '')]);
}
// Z7
function alGedaan(records, id) {
  if (!(records instanceof Map) || !isTekst(id)) return false;
  const A = records.get(id);
  return boomLevend(records, id) && herhaalt(A) && keerGedaan(records, id, recWaarde(A, 'datum'));
}

// ---- de klok en het lezen van een heel logbestand (hoofdstuk AA)
const FORMAAT = 1, REGELVERSIE = 1; // AA1
// AA2: een geheel getal is een getal (geen tekst) dat geheel is en binnen het veilige bereik valt.
// RAAD 163: dezelfde omschrijving geldt hier ook voor de getallen van AA4, AA5 en AA6.
function isGeheel(x) { return typeof x === 'number' && Number.isSafeInteger(x); }
function leesBestand(bestand) {
  const tegen = reden => ({ toepasbaar: false, reden, geldig: [], nietOplopend: [], vervallen: [], rommel: 0, overgeslagen: 0, overgeslagenBij: [] });
  // 1. geen object (ook geen rij en niet niets), of f geen geheel getal van 1 of hoger
  if (bestand === null || typeof bestand !== 'object' || Array.isArray(bestand)) return tegen('kop');
  const eigen = k => Object.prototype.hasOwnProperty.call(bestand, k) ? bestand[k] : undefined; // alleen eigen eigenschappen
  const f = eigen('f');
  if (!isGeheel(f) || f < 1) return tegen('kop');
  // 2. een hoger formaat: naar de rest wordt niet gekeken
  if (f > FORMAAT) return tegen('formaat');
  // 3. rv
  const rv = eigen('rv');
  if (!isGeheel(rv) || rv < 1) return tegen('kop');
  // 4. een hogere regelversie: naar p en hs wordt dan niet gekeken
  if (rv > REGELVERSIE) return tegen('regelversie');
  // 5. p en hs
  const p = eigen('p'), hs = eigen('hs');
  if (!profielGeldig(p) || !Array.isArray(hs)) return tegen('kop');
  // 6. de handelingen lezen met het profiel p; een onbekende actie houdt het bestand tegen
  const log = leesLog(hs, p);
  // RAAD 160: bij een onbekende actie gaan vervallen en rommel van leesLog ongewijzigd mee; geldig is leeg
  if (!log.toepasbaar) return { toepasbaar: false, reden: 'onbekende actie', geldig: [], nietOplopend: [], vervallen: log.vervallen, rommel: log.rommel, overgeslagen: 0, overgeslagenBij: [] };
  // AA3: oplopende tijden, over de geldig gelezen handelingen zonder eigen p, in de volgorde van het bestand.
  // RAAD 161: "geen eigen p" = het element heeft geen eigen eigenschap p (ook een p gelijk aan die van het bestand is
  // een eigen p, M4). RAAD 162: vergeleken wordt met de VORIGE zo'n handeling, niet met de hoogste tot dan toe.
  const nietOplopend = [];
  let vorige = null;
  for (const g of log.geldig) { // leesLog geeft geldig in de volgorde van het bestand
    const ruw = hs[g.i];
    if (Object.prototype.hasOwnProperty.call(ruw, 'p') && ruw.p !== undefined) continue;
    if (vorige !== null && !(g.hlc > vorige)) nietOplopend.push(g.i);
    vorige = g.hlc;
  }
  return { toepasbaar: true, reden: '', geldig: log.geldig, nietOplopend, vervallen: log.vervallen, rommel: log.rommel, overgeslagen: log.overgeslagen, overgeslagenBij: log.overgeslagenBij };
}
// AA4, AD4, AD5: de voorlopige hlc. `klok` mag elk geheel getal zijn (ook onder nul).
function hlcVoorlopig(klok, correctie, gezien, laatsteEigen) {
  if (!isGeheel(klok) || !isGeheel(correctie) || !isGeheel(gezien) || gezien < 0 || !isGeheel(laatsteEigen) || laatsteEigen < 0) throw fout('gebruik', 'hlcVoorlopig: verkeerde invoer');
  const uit = Math.max(klok + correctie, gezien + 1, laatsteEigen + 1);
  // AD4: de oorzaak, in deze volgorde: eigen, dan gezien, anders klok
  if (uit > HLC_MAX) throw fout('noodrem', 'hlcVoorlopig: de uitkomst ligt boven de noodrem', laatsteEigen + 1 > HLC_MAX ? 'eigen' : gezien + 1 > HLC_MAX ? 'gezien' : 'klok');
  return uit;
}
// AA5. RAAD 170: een element dat geen geheel getal van 0 of hoger is, is ook verkeerd gebruik.
function gezienNa(gezien, hlcs) {
  if (!isGeheel(gezien) || gezien < 0) throw fout('gebruik', 'gezienNa: gezien is geen geheel getal van 0 of hoger');
  if (!Array.isArray(hlcs)) throw fout('gebruik', 'gezienNa: de handelingen zijn geen rij');
  let uit = gezien;
  for (let i = 0; i < hlcs.length; i++) { const h = hlcs[i]; if (!isGeheel(h) || h < 0) throw fout('gebruik', 'gezienNa: element ' + i + ' is geen geheel getal van 0 of hoger'); if (h > uit) uit = h; }
  return uit;
}
const TIJD_MIN = 1767225600000; // AA6: tijdOneDrive ligt niet vóór dit getal
// AA6, AA7, AD2 tot en met AD5. De volgorde bij meer redenen tegelijk (AD3): eerst alles van `gebruik` (geen rij; een
// correctie of eigen laatste die niet klopt; een element of een blok dat niet klopt), dan `tijd`, dan `noodrem`.
function begrens(wachtend, correctie, tijdOneDrive, laatsteEigen) {
  if (!Array.isArray(wachtend)) throw fout('gebruik', 'begrens: wachtend is geen rij');
  if (!isGeheel(correctie) || !isGeheel(laatsteEigen) || laatsteEigen < 0) throw fout('gebruik', 'begrens: correctie of laatsteEigen is niet goed');
  const k = wachtend.length;
  for (let i = 0; i < k; i++) {
    const e = wachtend[i];
    // RAAD 172: "een gewoon object" = iets van het soort object dat niet niets en geen rij is
    if (e === null || typeof e !== 'object' || Array.isArray(e)) throw fout('gebruik', 'begrens: element ' + i + ' is geen object');
    // AD5: klok mag elk geheel getal zijn; gezien is 0 of hoger
    if (!isGeheel(e.klok) || !isGeheel(e.gezien) || e.gezien < 0) throw fout('gebruik', 'begrens: element ' + i + ' heeft geen klok als geheel getal en gezien als geheel getal van 0 of hoger');
  }
  // AA7: de blokken. Het eerste element van een blok zegt hoeveel er volgen; dezelfde naam mag verderop terugkomen
  // (AA11), alleen het blok direct ervoor moet anders heten. AD8: elke stap gaat minstens één element verder.
  let vorigBlok = null;
  for (let i = 0; i < k;) {
    const eerste = wachtend[i], naam = eerste.blok, aantal = eerste.aantal;
    if (!isTekst(naam) || naam === '' || !isGeheel(aantal) || aantal < 1) throw fout('gebruik', 'begrens: de blokken kloppen niet: blok of aantal van element ' + i);
    if (naam === vorigBlok) throw fout('gebruik', 'begrens: de blokken kloppen niet: blok ' + naam + ' heeft meer elementen dan zijn aantal (element ' + i + ')');
    if (i + aantal > k) throw fout('gebruik', 'begrens: de blokken kloppen niet: blok ' + naam + ' is niet compleet');
    for (let j = i + 1; j < i + aantal; j++) {
      const e = wachtend[j];
      if (e.blok !== naam || e.aantal !== aantal || e.klok !== eerste.klok || e.gezien !== eerste.gezien) throw fout('gebruik', 'begrens: de blokken kloppen niet: element ' + j + ' past niet in blok ' + naam);
    }
    vorigBlok = naam; i += aantal;
  }
  // AD2: een tijd van OneDrive die geen bruikbaar getal is of buiten het bereik ligt, is `tijd` (ook bij een lege rij)
  if (!isGeheel(tijdOneDrive) || tijdOneDrive < TIJD_MIN || tijdOneDrive > HLC_MAX) throw fout('tijd', 'begrens: de tijd van OneDrive kan niet kloppen');
  const grens = tijdOneDrive + 300000, n = new Array(k);
  for (let i = k - 1; i >= 0; i--) { const wens = wachtend[i].klok + correctie; n[i] = i === k - 1 ? Math.min(wens, grens) : Math.min(wens, n[i + 1] - 1); } // van achter naar voor
  let vorige = laatsteEigen;
  for (let i = 0; i < k; i++) { n[i] = Math.max(n[i], wachtend[i].gezien + 1, vorige + 1); vorige = n[i]; } // van voor naar achter
  // een n_i boven de noodrem: geen enkele hlc. De rij loopt op, dus de laatste is de hoogste. AD4: de oorzaak.
  if (k > 0 && n[k - 1] > HLC_MAX) {
    // AD4: alleen de ondergrens, zonder klok: o_0 = laatsteEigen, o_i = max(gezien_i + 1, o_(i-1) + 1).
    // eigen als laatsteEigen + het aantal elementen boven de noodrem ligt; anders gezien als de laatste o erboven
    // ligt; anders klok.
    let o = laatsteEigen;
    for (let i = 0; i < k; i++) o = Math.max(wachtend[i].gezien + 1, o + 1);
    throw fout('noodrem', 'begrens: een uitkomst ligt boven de noodrem', laatsteEigen + k > HLC_MAX ? 'eigen' : o > HLC_MAX ? 'gezien' : 'klok');
  }
  return n;
}

// ---- een record op het toestel: de vorm, de maakfunctie en de stukken (hoofdstuk AE)
const opTekst = (a, b) => a < b ? -1 : a > b ? 1 : 0; // gewone tekstvergelijking per teken
// AE1: de vorm van één record van dit bestand
function vormVan(rec) {
  const v = {}, k = {}, t = {};
  for (const naam of [...rec.velden.keys()].sort(opTekst)) {
    const d = rec.velden.get(naam);
    (naam.startsWith('vink.') ? k : v)[naam] = [d[0], d[1], d[2]];
  }
  for (const naam of [...rec.tekst.keys()].sort(opTekst)) {
    const d = rec.tekst.get(naam), o = [];
    for (const [sl, waarden] of d.teksten) { const hp = sleutelUitTekst(sl); for (const w of waarden) o.push([w, hp[0], hp[1]]); }
    o.sort((a, b) => -(sleutelCmp(a[1], a[2], b[1], b[2]) || cmpCodepunt(a[0], b[0]))); // de hoogste eerst (P, Q2)
    const g = [...d.genoemd].sort(opTekst); // oplopend ALS TEKST (dus niet op de hlc als getal)
    if (o.length || g.length) t[naam] = { o, g };
  }
  const uit = { id: rec.id, v };
  if (Object.keys(t).length) uit.t = t;
  if (Object.keys(k).length) uit.k = k;
  return uit;
}
function recordSchrijf(S, id) {
  if (!(S instanceof Map)) throw fout('gebruik', 'recordSchrijf: geen stand');
  return S.has(id) ? vormVan(S.get(id)) : undefined;
}
// hulp: van een goede vorm naar het record van dit bestand
function recordUitVorm(vorm) {
  const rec = { id: vorm.id, velden: new Map(), tekst: new Map() };
  for (const n of Object.keys(vorm.v)) rec.velden.set(n, vorm.v[n].slice());
  for (const n of Object.keys(vorm.k || {})) rec.velden.set(n, vorm.k[n].slice());
  for (const n of Object.keys(vorm.t || {})) {
    const d = { teksten: new Map(), genoemd: new Set(vorm.t[n].g) };
    for (const [w, h, p] of vorm.t[n].o) { const sl = sleutelTekst(h, p); if (!d.teksten.has(sl)) d.teksten.set(sl, new Set()); d.teksten.get(sl).add(w); }
    rec.tekst.set(n, d);
  }
  return rec;
}
// AE3: de maakfunctie. De uitkomst hier is de reden ('' als alles klopt), in precies de volgorde van AE3.
// RAAD 180: "een gewoon object" = van het soort object, niet niets en geen rij. "Eigen eigenschappen" = de eigen,
// opsombare eigenschappen met een tekst als naam (wat JSON kan geven).
function isGewoonObject(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }
function drietalMetSleutel(d) { return Array.isArray(d) && d.length === 3 && hlcGeldig(d[1]) && profielGeldig(d[2]); }
function redenVanRuw(ruw) {
  // 1. vorm
  if (!isGewoonObject(ruw)) return 'vorm';
  const heeft = n => Object.prototype.hasOwnProperty.call(ruw, n);
  for (const n of Object.keys(ruw)) if (!['id', 'v', 't', 'k'].includes(n)) return 'vorm';
  if (!heeft('v') || !isGewoonObject(ruw.v)) return 'vorm';
  // RAAD 181: "t of k is er wel" = de eigen eigenschap bestaat, wat zijn waarde ook is (ook null of undefined)
  for (const n of ['t', 'k']) if (heeft(n) && (!isGewoonObject(ruw[n]) || Object.keys(ruw[n]).length === 0)) return 'vorm';
  // 2. id. RAAD 182: een id dat ontbreekt is geen 'vorm' maar 'id'
  if (!heeft('id') || !isId(ruw.id)) return 'id';
  // 3. elk veld van v, in de volgorde van het object; per veld: veld, waarde, volgorde
  let vorige = null;
  for (const n of Object.keys(ruw.v)) {
    const d = ruw.v[n];
    if (!isVeldnaam(n) || isTekstveld(n) || n.startsWith('vink.') || !drietalMetSleutel(d)) return 'veld';
    // RAAD 183: een waarde die geen tekst is, is 'waarde' (niet 'veld'); bij soort mag leeg niet
    if (n === 'soort' ? !SOORTEN.includes(d[0]) : veldOordeel(n, d[0]) !== 'ok') return 'waarde';
    if (vorige !== null && !(n > vorige)) return 'volgorde';
    vorige = n;
  }
  // 4. elk tekstveld van t: veld, volgorde, tekst
  vorige = null;
  for (const n of (heeft('t') ? Object.keys(ruw.t) : [])) {
    if (!isTekstveld(n)) return 'veld';
    if (vorige !== null && !(n > vorige)) return 'volgorde';
    vorige = n;
    const st = ruw.t[n];
    if (!isGewoonObject(st)) return 'tekst';
    const namen = Object.keys(st);
    if (namen.length !== 2 || !Object.prototype.hasOwnProperty.call(st, 'o') || !Object.prototype.hasOwnProperty.call(st, 'g') || !Array.isArray(st.o) || !Array.isArray(st.g)) return 'tekst';
    // eerst heel g: elk een tekst die een geldige sleutel is, en hoger (als tekst) dan de vorige
    const g = new Set();
    for (let i = 0; i < st.g.length; i++) {
      const sl = st.g[i];
      if (sleutelUitTekst(sl) === null || (i > 0 && !(sl > st.g[i - 1]))) return 'tekst';
      g.add(sl);
    }
    // dan o van voor naar achter
    for (let i = 0; i < st.o.length; i++) {
      const e = st.o[i];
      if (!drietalMetSleutel(e) || veldOordeel(n, e[0]) !== 'ok') return 'tekst';
      if (i > 0) { const v2 = st.o[i - 1]; const c = sleutelCmp(v2[1], v2[2], e[1], e[2]) || cmpCodepunt(v2[0], e[0]); if (c <= 0) return 'tekst'; } // niet ná het vorige (ook: gelijk)
      if (g.has(sleutelTekst(e[1], e[2]))) return 'tekst';
    }
    if (st.o.length === 0 && st.g.length === 0) return 'tekst';
  }
  // 5. elk vinkveld van k: veld, waarde, volgorde
  vorige = null;
  for (const n of (heeft('k') ? Object.keys(ruw.k) : [])) {
    const d = ruw.k[n];
    if (!isVeldnaam(n) || !n.startsWith('vink.') || !drietalMetSleutel(d)) return 'veld';
    if (d[0] !== '1' && d[0] !== '') return 'waarde';
    if (vorige !== null && !(n > vorige)) return 'volgorde';
    vorige = n;
  }
  // 6. leeg
  if (Object.keys(ruw.v).length === 0 && !heeft('t') && !heeft('k')) return 'leeg';
  return '';
}
function recordMaak(ruw) {
  // RAAD 184: de functie gooit nooit: gaat het lezen van `ruw` zelf mis (een eigenschap die bij het uitlezen een
  // fout geeft), dan is de reden 'vorm'
  try {
    const reden = redenVanRuw(ruw);
    if (reden !== '') return { goed: false, reden, vorm: null };
    return { goed: true, reden: '', vorm: vormVan(recordUitVorm(ruw)) };
  } catch (e) { return { goed: false, reden: 'vorm', vorm: null }; }
}
// AE4: de tekst van een stuk
function stukTekst(S, ids) {
  if (!(S instanceof Map)) throw fout('gebruik', 'stukTekst: geen stand');
  if (!Array.isArray(ids)) throw fout('gebruik', 'stukTekst: geen rij');
  const gezien = new Set();
  for (const id of ids) {
    if (!S.has(id)) throw fout('gebruik', 'stukTekst: geen record met dit id in de stand');
    if (gezien.has(id)) throw fout('gebruik', 'stukTekst: twee keer hetzelfde id');
    gezien.add(id);
  }
  return JSON.stringify(ids.slice().sort(opTekst).map(id => vormVan(S.get(id))));
}
function stukLees(tekst) {
  const uit = { reden: '', vormen: [], kapot: [], kapotAantal: 0 };
  // AF4: elke melding draagt het element zelf (ruw); kapot noemt de eerste duizend, kapotAantal telt ze allemaal
  const meld = (plek, reden, ruw) => { uit.kapotAantal++; if (uit.kapot.length < 1000) uit.kapot.push({ plek, reden, ruw }); };
  let rij;
  try { rij = isTekst(tekst) ? JSON.parse(tekst) : undefined; } catch (e) { rij = undefined; }
  if (!Array.isArray(rij)) return { reden: 'vorm', vormen: [], kapot: [], kapotAantal: 0 };
  let vorigId = null;
  for (let plek = 0; plek < rij.length; plek++) {
    const m = recordMaak(rij[plek]);
    if (!m.goed) { meld(plek, m.reden, rij[plek]); continue; }
    // RAAD 185: "het vorige element dat klopte" = het vorige element dat in `vormen` is gekomen; een element dat om
    // zijn volgorde bij kapot kwam, telt niet als vorige. Zo lopen de ids in `vormen` altijd strikt op.
    if (vorigId !== null && !(m.vorm.id > vorigId)) { meld(plek, 'volgorde', rij[plek]); continue; }
    uit.vormen.push(m.vorm); vorigId = m.vorm.id;
  }
  return uit;
}
// AE5: in welk stuk een record hoort. Jaar en maand (UTC) van een hlc, met gewone rekenkunde, zonder klok.
function jaarMaandVan(hlc) {
  let dagen = Math.floor(hlc / 86400000), jaar = 1970;
  const schrikkel = j => (j % 4 === 0 && j % 100 !== 0) || j % 400 === 0;
  while (dagen >= (schrikkel(jaar) ? 366 : 365)) { dagen -= schrikkel(jaar) ? 366 : 365; jaar++; }
  const lengtes = [31, schrikkel(jaar) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let maand = 0;
  while (dagen >= lengtes[maand]) { dagen -= lengtes[maand]; maand++; }
  return ('000' + jaar).slice(-4) + '-' + ('0' + (maand + 1)).slice(-2);
}
function stukVan(S, id) {
  if (!(S instanceof Map)) throw fout('gebruik', 'stukVan: geen stand');
  if (!S.has(id)) throw fout('gebruik', 'stukVan: geen record met dit id in de stand');
  const soort = boomSoort(S, id);
  if (soort === null) return 'onvolledig';
  if (soort !== 'item') return 'boom';
  if (isAfgerond(S.get(id))) return 'archief-' + jaarMaandVan(veldVan(S, id, 'klaar')[1]);
  // BA1 (6.83): een ander item waarvan het veld aard de waarde notitie heeft: notities-JJJJ-MM, het jaar en de maand (UTC) van de hlc van het veld soort
  if (veldWaarde(S, id, 'aard') === 'notitie') return 'notities-' + jaarMaandVan(veldVan(S, id, 'soort')[1]);
  // open-<map>: via de lijst naar de map; weggegooid of niet maakt niet uit
  const L = veldWaarde(S, id, 'lijst');
  if (boomSoort(S, L) !== 'lijst') return 'open-0';
  const M = veldWaarde(S, L, 'map');
  return boomSoort(S, M) === 'map' ? 'open-' + M : 'open-0';
}

// BA2 (6.83): de hele indeling van een stand: een rij van [naam, ids], oplopend op naam (codepunt-volgorde), de ids van
// dat stuk oplopend op id (als in stukTekst). In deze referentie staat een record voor zijn id (zoals bij stukVan(S, id) en
// stukTekst(S, ids)); de rij en de rijen erin zijn nieuw en los.
function stukkenVan(S) {
  if (!(S instanceof Map)) throw fout('gebruik', 'stukkenVan: geen stand');
  const per = new Map();
  for (const id of S.keys()) { const naam = stukVan(S, id); if (!per.has(naam)) per.set(naam, []); per.get(naam).push(id); }
  return [...per.entries()].sort((a, b) => AG4.cmpCodepunt(a[0], b[0])).map(([naam, ids]) => [naam, ids.sort(opTekst)]);
}

// ---- de canonieke tekst van de hele stand (vorm: zie bovenaan)
function standTekst(st) {
  // RAAD 57: de genoemde sleutels blijven hier op sleutel gesorteerd (hlc als getal), anders dan de gelezen voort (R3)
  // RAAD 30: bij een gelijke sleutel oplopend op de waarde in codepunt-volgorde (het omgekeerde van Q2)
  const opNaam = (a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
  const ids = [...st.keys()].sort();
  return JSON.stringify(ids.map(id => {
    const rec = st.get(id);
    const velden = [...rec.velden.entries()].sort(opNaam);
    const tekst = tekstveldenVan(st, id).map(veld => [
      veld,
      nietGenoemd(st, id, veld).reverse().map(t => [t.sleutel, t.waarde]),
      genoemdeSleutels(st, id, veld),
    ]);
    return [id, velden, tekst];
  }));
}

// ---- AG4 (versie 6.14): een verkeerde soort waarde is `gebruik`. De functies hierboven blijven zoals ze waren (ze
// worden hierbinnen alleen met teksten aangeroepen); naar buiten gaat de strenge variant onder dezelfde naam.
function eisTekst(wie, x) { if (!isTekst(x)) throw fout('gebruik', wie + ': geen tekst'); }
const metTekst = (wie, f) => x => { eisTekst(wie, x); return f(x); };
const metVeldnaam = (wie, f) => (st, id, veld) => { if (!isTekst(veld)) throw fout('gebruik', wie + ': de veldnaam is geen tekst'); return f(st, id, veld); };
const AG4 = {
  isTekstveld: metTekst('isTekstveld', isTekstveld), regelHash: metTekst('regelHash', regelHash),
  regelMetVakje: metTekst('regelMetVakje', regelMetVakje), vakjesVanTekst: metTekst('vakjesVanTekst', vakjesVanTekst),
  utf8Bytes: metTekst('utf8Bytes', utf8Bytes),
  cmpCodepunt: (a, b) => { eisTekst('cmpCodepunt', a); eisTekst('cmpCodepunt', b); return cmpCodepunt(a, b); }, // in de kern: codepuntHoger
  veldWaarde: metVeldnaam('veldWaarde', veldWaarde), veldSleutel: metVeldnaam('veldSleutel', veldSleutel),
  andereVersies: metVeldnaam('andereVersies', andereVersies), getoondeAndereVersies: metVeldnaam('getoondeAndereVersies', getoondeAndereVersies),
  voortBijOpenen: metVeldnaam('voortBijOpenen', voortBijOpenen), genoemdeSleutels: metVeldnaam('genoemdeSleutels', genoemdeSleutels),
};

// ---- de wachtrij: een regel, een verwijzing, lezen en erbij zetten (hoofdstuk AH, versie 6.15)
// Alles hier werkt op gewone waarden: de wachtrij is het gewone object { volgend, regels } van AH1 (in de kern is hij
// naar buiten een leeg, bevroren object, AH12; dat heeft hier geen tegenhanger).
// RAAD 200: "een gewoon object" is, zoals in AE (RAAD 180), iets van het soort object dat niet niets en geen rij is.
// AH12 (was RAAD 201): "eigen eigenschappen" zijn de eigen, opsombare eigenschappen met een tekst als naam (zoals AE8).
// Een niet-opsombare eigenschap of een met een symbool als naam is er dus niet.
const eigenNamen = x => Object.keys(x);
const alleenUit = (x, toegestaan) => eigenNamen(x).every(n => typeof n === 'string' && toegestaan.includes(n));
const heeftEigen = (x, n) => Object.prototype.propertyIsEnumerable.call(x, n); // eigen én opsombaar
const nul = x => x + 0; // -0 wordt 0 (in de vaste vorm staat nooit -0)

// AH4: de tekst `#` + een volgnummer. Geeft het nummer, of null als het geen verwijzing is.
// RAAD 202: een volgnummer is 1 of hoger (AH2), dus `#0` is geen verwijzing (en dan ook geen sleutel: `handeling`).
function verwijzingNr(x) {
  if (!isTekst(x) || !/^#[1-9][0-9]{0,15}$/.test(x)) return null;
  const n = Number(x.slice(1));
  return Number.isSafeInteger(n) ? n : null;
}
const ACTIE_EIGEN = { nieuw: ['a', 'id', 's', 'v', 'vt'], zet: ['a', 'id', 'v', 'w', 'vt'], noem: ['a', 'id', 'v', 'vt'], vink: ['a', 'id', 'k'], volgorde: ['a', 'o', 'ids'] };

// Een voort uit elkaar: de sleutels (als tekst, zonder dubbelen, oplopend als tekst) en de verwijzingen (nummers,
// zonder dubbelen, oplopend). De rij is al nagekeken: elk element is een verwijzing of een geldige sleutel.
function voortDelen(rij) {
  const sleutels = new Set(), nrs = new Set();
  for (const e of rij) { const n = verwijzingNr(e); if (n === null) sleutels.add(e); else nrs.add(n); }
  return { sleutels: [...sleutels].sort(opTekst), nrs: [...nrs].sort((a, b) => a - b) };
}

// AH3: de handeling van een regel. Geeft null als hij niet in zijn geheel geldt, anders de ontlede handeling:
//   { a:'nieuw', id, s, v: [[veld, waarde], …] in de volgorde van binnenkomst, voort: { tekstveld: { sleutels, nrs } } }
//   { a:'zet', id, veld, w, voort: { sleutels, nrs } of null (geen tekstveld) }
//   { a:'noem', id, veld, voort: { sleutels, nrs } }
//   { a:'vink', id, k: [[regel, volgnr, stand], …] zoals het lezen ze ordent (S3) }
//   { a:'volgorde', o, ids: [id, …] zoals het lezen ze geeft (V3) }
function handelingOntleed(h, profiel) {
  if (!isGewoonObject(h)) return null;
  // elke waarde wordt één keer gelezen: eerst een losse kopie, daarna wordt alleen de kopie bekeken
  const namen = eigenNamen(h);
  if (!namen.every(n => typeof n === 'string')) return null;
  const k = {};
  for (const n of namen) k[n] = h[n];
  if (!isTekst(k.a) || !heeftEigen(ACTIE_EIGEN, k.a)) return null;   // een onbekende actie
  if (!namen.every(n => ACTIE_EIGEN[k.a].includes(n))) return null;   // een andere eigenschap, ook h of p
  const a = k.a;
  const rijKopie = x => Array.isArray(x) ? Array.from(x) : x;
  // RAAD 203: "een vt bij een zet op een veld dat geen tekstveld is" = de eigen eigenschap vt bestaat, wat de waarde
  // ook is (ook undefined)
  if (a === 'zet' && namen.includes('vt') && !(isTekst(k.v) && isTekstveld(k.v))) return null;
  if (a === 'zet' || a === 'noem') k.vt = rijKopie(k.vt);
  if (a === 'nieuw') {
    if (isGewoonObject(k.v)) { const v = {}; for (const n of Object.keys(k.v)) v[n] = k.v[n]; k.v = v; }
    if (isGewoonObject(k.vt)) {
      const vt = {};
      for (const n of eigenNamen(k.vt)) {
        // AH3: een vt van een nieuw mag alleen tekstvelden noemen die in v staan
        if (typeof n !== 'string' || !isTekstveld(n) || !isGewoonObject(k.v) || !heeftEigen(k.v, n)) return null;
        vt[n] = rijKopie(k.vt[n]);
      }
      k.vt = vt;
    }
  }
  if (a === 'vink' && Array.isArray(k.k)) k.k = Array.from(k.k, e => rijKopie(e));
  if (a === 'volgorde') k.ids = rijKopie(k.ids);
  // AH4: bij het nakijken telt een verwijzing als een geldige sleutel: op zijn plek staat dan een sleutel die altijd
  // lager is dan de sleutel waarmee gelezen wordt (de noodrem met het profiel van de wachtrij)
  const stand_in = '1.' + profiel;
  const metStandIn = rij => Array.isArray(rij) ? rij.map(e => verwijzingNr(e) === null ? e : stand_in) : rij;
  const proef = Object.assign({}, k);
  if (a === 'zet' || a === 'noem') proef.vt = metStandIn(k.vt);
  if (a === 'nieuw' && isGewoonObject(k.vt)) { proef.vt = {}; for (const n of Object.keys(k.vt)) proef.vt[n] = metStandIn(k.vt[n]); }
  proef.h = HLC_MAX; proef.p = profiel;
  const r = leesElement(proef, profiel);
  // in zijn geheel gelden: de handeling vervalt niet, geen veld, vakje of id vervalt, geen verwijzing overgeslagen
  if (r.t !== 'geldt' || r.overgeslagen !== 0 || r.veldVervallen.length !== 0) return null;
  if (a === 'vink') return r.vakVervallen.length === 0 ? { a, id: r.id, k: r.vakjes.map(x => x.slice()) } : null;
  if (a === 'volgorde') return r.idVervallen.length === 0 ? { a, o: r.ouder, ids: r.ids.slice() } : null;
  if (a === 'noem') return { a, id: r.id, veld: k.v, voort: voortDelen(k.vt) };
  if (a === 'zet') return { a, id: r.id, veld: k.v, w: k.w, voort: isTekstveld(k.v) ? voortDelen(Array.isArray(k.vt) ? k.vt : []) : null };
  const voort = {};
  for (const [n] of r.velden) if (isTekstveld(n)) voort[n] = voortDelen(isGewoonObject(k.vt) && Array.isArray(k.vt[n]) ? k.vt[n] : []);
  return { a, id: r.id, s: r.soort, v: r.velden.map(x => [x[0], x[1]]), voort };
}
// de voorts van een ontlede handeling als [[tekstveld, { sleutels, nrs }], …]
function voortsVan(H) {
  if (H.a === 'nieuw') return H.v.filter(x => isTekstveld(x[0])).map(x => [x[0], H.voort[x[0]]]);
  if ((H.a === 'zet' && H.voort !== null) || H.a === 'noem') return [[H.veld, H.voort]];
  return [];
}
// AH4: zet deze (ontlede) handeling dat tekstveld van dat id?
function zetTekstveld(H, id, veld) {
  if (H.id !== id) return false; // een volgorde heeft geen id
  return (H.a === 'zet' && H.veld === veld) || (H.a === 'nieuw' && H.v.some(x => x[0] === veld));
}
// AH7, per regel op zichzelf: geeft { reden } of { reden: '', rij } met rij { nr, blok, aantal, klok, gezien, H }.
// AN2: een regel heeft precies nr, blok, aantal, klok, gezien en h; een eigenschap aanroep is een extra eigenschap (vorm).
// `eerder` is de Map van nr naar ontlede handeling van de regels ervoor (ook die van hetzelfde blok).
const REGEL_EIGEN = ['nr', 'blok', 'aantal', 'klok', 'gezien', 'h'];
function regelOntleed(x, profiel, volgend, eerder, laatsteEigen) {
  // vorm
  if (!isGewoonObject(x) || !alleenUit(x, REGEL_EIGEN)) return { reden: 'vorm' };
  for (const n of ['nr', 'blok', 'aantal', 'klok', 'gezien', 'h']) if (!heeftEigen(x, n)) return { reden: 'vorm' };
  const nr = x.nr, blok = x.blok, aantal = x.aantal, klok = x.klok, gezien = x.gezien, h = x.h; // elk één keer gelezen
  // AP (versie 6.25; AL1 vervalt, AH2 en AH7 gelden weer): het nr is hoger dan dat van de regel ervoor (de eerste:
  // hoger dan 0) en lager dan volgend; gaten mogen. `eerder.laatste` is het nr van de regel ervoor.
  if (!isGeheel(nr) || !(nr > (eerder.laatste || 0)) || !(nr < volgend)) return { reden: 'nr' };
  // AJ4: een gezien of een klok van de noodrem of hoger is ongeldig
  if (!isGeheel(klok) || !isGeheel(gezien) || gezien < 0 || gezien >= HLC_MAX || klok >= HLC_MAX) return { reden: 'klok' };
  if (!isTekst(blok) || blok === '' || !isGeheel(aantal) || aantal < 1) return { reden: 'blok' };
  const H = handelingOntleed(h, profiel);
  if (H === null) return { reden: 'handeling' };
  for (const [veld, voort] of voortsVan(H)) for (const n of voort.nrs) {
    const doel = eerder.get(n);
    if (!doel || H.a === 'volgorde' || !zetTekstveld(doel, H.id, veld)) return { reden: 'verwijzing' };
  }
  // AH4, tweede alinea: een sleutel van een ANDER profiel in een voort was al gezien (nagekeken na de verwijzingen
  // met #); een sleutel van het eigen profiel heeft die grens niet (daarvoor geldt AH9)
  for (const [, voort] of voortsVan(H)) for (const sl of voort.sleutels) { const k = sleutelUitTekst(sl); if (k[1] !== profiel && k[0] > gezien) return { reden: 'verwijzing' }; }
  // AH7: en na de rest van 4: een sleutel van het eigen profiel met een hlc boven laatsteEigen (hoort een verwijzing te zijn)
  for (const [, voort] of voortsVan(H)) for (const sl of voort.sleutels) { const k = sleutelUitTekst(sl); if (k[1] === profiel && k[0] > laatsteEigen) return { reden: 'verwijzing' }; }
  return { reden: '', rij: { nr: nul(nr), blok, aantal: nul(aantal), klok: nul(klok), gezien: nul(gezien), H } };
}
// AH7: de hele wachtrij. Geeft { reden: 'vorm' } of { reden: '', volgend, rijen, apart } met apart null of
// { plek, reden, aantal }.
function wachtrijOntleed(profiel, ruw, laatsteEigen) {
  if (!profielGeldig(profiel)) throw fout('gebruik', 'wachtrij: geen geldig profiel'); // RAAD 204: `omzet` is een geldig profiel (G)
  if (!isGeheel(laatsteEigen) || laatsteEigen < 0) throw fout('gebruik', 'wachtrij: laatsteEigen is geen geheel getal van 0 of hoger');
  let volgend, regels, lengte;
  try {
    if (!isGewoonObject(ruw)) return { reden: 'vorm' };
    const namen = eigenNamen(ruw);
    if (namen.length !== 2 || !namen.includes('volgend') || !namen.includes('regels')) return { reden: 'vorm' };
    volgend = ruw.volgend; regels = ruw.regels;
    if (!isGeheel(volgend) || volgend < 1 || !Array.isArray(regels)) return { reden: 'vorm' };
    lengte = regels.length;
    if (lengte > 1000000) return { reden: 'vorm' }; // AJ4
  } catch (e) { return { reden: 'vorm' }; } // nooit een fout om wat ruw is
  const rijen = [], eerder = new Map();
  let apart = null;
  for (let i = 0; i < lengte && apart === null;) {
    // één blok: de regels i tot i + aantal van de eerste regel
    const blok = [];
    let reden = '', eerste = null;
    for (let j = i; reden === '' && (eerste === null || j < i + eerste.aantal); j++) {
      if (j >= lengte) { reden = 'blok'; break; } // de rij houdt op voordat het blok heel is
      let r;
      // RAAD 205: geeft het uitlezen van een regel ergens een fout (ook diep in de handeling of de aanroep), dan is de reden `vorm`
      try { r = regelOntleed(regels[j], profiel, volgend, eerder, laatsteEigen); } catch (e) { r = { reden: 'vorm' }; }
      if (r.reden !== '') { reden = r.reden; break; }
      const rij = r.rij;
      // daarna, voor de regel in zijn blok
      if (eerste === null) { if (rij.blok !== 'b' + rij.nr) { reden = 'blok'; break; } eerste = rij; }
      else if (rij.blok !== eerste.blok || rij.aantal !== eerste.aantal || rij.klok !== eerste.klok || rij.gezien !== eerste.gezien) { reden = 'blok'; break; }
      blok.push(rij); eerder.set(rij.nr, rij.H); eerder.laatste = rij.nr;
    }
    if (reden !== '') { apart = { plek: i, reden, aantal: lengte - i }; break; }
    for (const rij of blok) rijen.push(rij);
    i += blok.length;
  }
  return { reden: '', volgend: nul(volgend), rijen, apart };
}
// AH8: de vaste schrijfvorm
function voortSchrijf(voort) { return voort.sleutels.concat(voort.nrs.map(n => '#' + n)); }
function handelingSchrijf(H) {
  if (H.a === 'nieuw') {
    const v = {}; for (const [n, w] of H.v) v[n] = w;
    const uit = { a: 'nieuw', id: H.id, s: H.s, v };
    const met = Object.keys(H.voort).filter(n => H.voort[n].sleutels.length + H.voort[n].nrs.length > 0).sort(opTekst);
    if (met.length) { uit.vt = {}; for (const n of met) uit.vt[n] = voortSchrijf(H.voort[n]); }
    return uit;
  }
  if (H.a === 'zet') {
    const uit = { a: 'zet', id: H.id, v: H.veld, w: H.w };
    if (H.voort !== null && H.voort.sleutels.length + H.voort.nrs.length > 0) uit.vt = voortSchrijf(H.voort);
    return uit;
  }
  if (H.a === 'noem') return { a: 'noem', id: H.id, v: H.veld, vt: voortSchrijf(H.voort) };
  if (H.a === 'vink') return { a: 'vink', id: H.id, k: H.k.map(x => x.slice()) };
  return { a: 'volgorde', o: H.o, ids: H.ids.slice() };
}
function regelSchrijf(rij) {
  const uit = { nr: rij.nr, blok: rij.blok, aantal: rij.aantal, klok: rij.klok, gezien: rij.gezien, h: handelingSchrijf(rij.H) };
  return uit;
}
function wachtrijLees(profiel, ruw, laatsteEigen) {
  const o = wachtrijOntleed(profiel, ruw, laatsteEigen);
  if (o.reden !== '') return { goed: false, reden: 'vorm', regels: [], volgend: null, apart: null };
  return { goed: true, reden: '', regels: o.rijen.map(regelSchrijf), volgend: o.volgend, apart: o.apart };
}
function wachtrijSchrijf(profiel, ruw, laatsteEigen) {
  const o = wachtrijOntleed(profiel, ruw, laatsteEigen);
  return o.reden !== '' ? null : { volgend: o.volgend, regels: o.rijen.map(regelSchrijf) };
}
// AH9: de hlc's van de wachtende regels bij een klokstand. Gooit de fouten van AA4 en AA6 ongewijzigd.
// De klokstand wordt altijd eerst nagekeken, ook bij een lege wachtrij (was RAAD 206). Andere eigenschappen van de
// klokstand worden overgeslagen.
function klokstandLees(klokstand) {
  if (!isGewoonObject(klokstand)) throw fout('gebruik', 'wachtrij: de klokstand is geen gewoon object');
  const eigen = n => heeftEigen(klokstand, n) ? klokstand[n] : undefined;
  const ks = { correctie: eigen('correctie'), laatsteEigen: eigen('laatsteEigen'), tijdOneDrive: eigen('tijdOneDrive') };
  if (!isGeheel(ks.correctie)) throw fout('gebruik', 'wachtrij: de correctie is geen geheel getal');
  if (!isGeheel(ks.laatsteEigen) || ks.laatsteEigen < 0) throw fout('gebruik', 'wachtrij: laatsteEigen is geen geheel getal van 0 of hoger');
  return ks;
}
function hlcsVan(rijen, ks, profiel) {
  // vóór de klok: een sleutel van het eigen profiel in een voort met een hlc boven laatsteEigen is `gebruik`
  for (const rij of rijen) for (const [, voort] of voortsVan(rij.H)) for (const sl of voort.sleutels) {
    const k = sleutelUitTekst(sl);
    if (k[1] === profiel && k[0] > ks.laatsteEigen) throw fout('gebruik', 'wachtrij: regel ' + rij.nr + ' noemt een eigen sleutel boven laatsteEigen (dat hoort een verwijzing te zijn)');
  }
  if (ks.tijdOneDrive === undefined || ks.tijdOneDrive === null) {
    const uit = [];
    let vorige = ks.laatsteEigen;
    for (const rij of rijen) { vorige = hlcVoorlopig(rij.klok, ks.correctie, rij.gezien, vorige); uit.push(vorige); }
    return uit;
  }
  return begrens(rijen.map(r => ({ klok: r.klok, gezien: r.gezien, blok: r.blok, aantal: r.aantal })), ks.correctie, ks.tijdOneDrive, ks.laatsteEigen);
}
// AH10: de gelezen handelingen bij de hlc's (hlcs loopt gelijk met rijen; `alle` zijn alle rijen van de wachtrij)
function gelezenVan(rij, hlc, profiel, hlcVanNr) {
  const H = rij.H;
  const voort = d => { const s = new Set(d.sleutels); for (const n of d.nrs) s.add(sleutelTekst(hlcVanNr.get(n), profiel)); return [...s].sort(opTekst); };
  let uit;
  if (H.a === 'nieuw') {
    const v = {}; for (const [n, w] of H.v) v[n] = w;
    uit = { a: 'nieuw', id: H.id, s: H.s, v };
    // RAAD 207: vt per tekstveld in de volgorde van de velden in v (zo geeft het lezen ze, AH10 laatste zin)
    const tv = H.v.filter(x => isTekstveld(x[0])).map(x => x[0]);
    if (tv.length) { uit.vt = {}; for (const n of tv) uit.vt[n] = voort(H.voort[n]); }
  } else if (H.a === 'zet') { uit = { a: 'zet', id: H.id, v: H.veld, w: H.w }; if (H.voort !== null) uit.vt = voort(H.voort); }
  else if (H.a === 'noem') uit = { a: 'noem', id: H.id, v: H.veld, vt: voort(H.voort) };
  else if (H.a === 'vink') uit = { a: 'vink', id: H.id, k: H.k.map(x => x.slice()) };
  else uit = { a: 'volgorde', o: H.o, ids: H.ids.slice() };
  uit.h = hlc; uit.p = profiel;
  return uit;
}
function gelezenAlle(rijen, hlcs, profiel, vanaf) {
  const hlcVanNr = new Map(rijen.map((r, i) => [r.nr, hlcs[i]]));
  return rijen.slice(vanaf).map((r, i) => gelezenVan(r, hlcs[vanaf + i], profiel, hlcVanNr));
}
// een fout van dit bestand (met zijn soort) wordt { fout, oorzaak }; iets anders gaat door als fout
function alsUitkomst(f) {
  try { return f(); } catch (e) {
    if (e instanceof Error && isTekst(e.soort) && e.message.startsWith('synckern: ')) return { fout: e.soort, oorzaak: e.oorzaak };
    throw e;
  }
}
// de aangenomen regels van een wachtrij; RAAD 208: een `ruw` met reden `vorm` is geen wachtrij en dus `gebruik`
function aangenomen(profiel, ruw, laatsteEigen) {
  const o = wachtrijOntleed(profiel, ruw, laatsteEigen);
  if (o.reden !== '') throw fout('gebruik', 'wachtrij: geen wachtrij');
  return o;
}
// ---- samenpersen, precies (hoofdstuk AI, versie 6.16)
// De samengeperste rijen van een wachtrij die in zijn geheel klopt. De invoer verandert niet.
const isLos = rij => rij.aantal === 1; // AI2 met AN2
const voortKopie = v => ({ sleutels: v.sleutels.slice(), nrs: v.nrs.slice() });
function hKopie(H) {
  if (H.a === 'nieuw') { const voort = {}; for (const n of Object.keys(H.voort)) voort[n] = voortKopie(H.voort[n]); return { a: H.a, id: H.id, s: H.s, v: H.v.map(x => x.slice()), voort }; }
  if (H.a === 'zet') return { a: H.a, id: H.id, veld: H.veld, w: H.w, voort: H.voort === null ? null : voortKopie(H.voort) };
  if (H.a === 'noem') return { a: H.a, id: H.id, veld: H.veld, voort: voortKopie(H.voort) };
  if (H.a === 'vink') return { a: H.a, id: H.id, k: H.k.map(x => x.slice()) };
  return { a: H.a, o: H.o, ids: H.ids.slice() };
}
function persRijen(rijen) {
  const uit = [];
  let raakt = new Map(); // id -> de regels (in `uit`) die dat record raken sinds de laatste grens, de laatste achteraan
  // AI4b: verwijst deze regel (los of niet) naar regel n? Geteld wordt per regel, niet per #.
  const verwijst = (rij, n) => voortsVan(rij.H).some(x => x[1].nrs.includes(n));
  const weg = rij => { uit.splice(uit.indexOf(rij), 1); };
  for (let plek = 0; plek < rijen.length; plek++) {
    const bron = rijen[plek];
    const R = { nr: bron.nr, blok: bron.blok, aantal: bron.aantal, klok: bron.klok, gezien: bron.gezien, H: hKopie(bron.H) };
    const H = R.H;
    if (!isLos(R)) { uit.push(R); raakt = new Map(); continue; } // AI2: een grens, die zelf ook niets opneemt
    if (H.a === 'volgorde') {
      // AI7: de losse volgorde direct ervoor, met dezelfde ouder en alleen ids die ook in deze staan, verdwijnt;
      // daarna opnieuw naar de regel die er dan direct voor staat
      for (;;) {
        const E = uit[uit.length - 1];
        if (!E || !isLos(E) || E.H.a !== 'volgorde' || E.H.o !== H.o || !E.H.ids.every(id => H.ids.includes(id))) break;
        uit.pop();
      }
      uit.push(R); raakt = new Map(); // AI2: elke volgorde is een grens
      continue;
    }
    const stapel = raakt.get(H.id) || [];
    raakt.set(H.id, stapel);
    // AI2: alleen de laatste eerdere regel die dit record raakt; na het opnemen opnieuw kijken
    for (;;) {
      const E = stapel[stapel.length - 1];
      if (!E) break;
      let gaatOp = false;
      if (H.a === 'zet' && E.H.a === 'zet' && E.H.veld === H.veld) {
        if (H.voort === null) gaatOp = true; // AI3: een gewoon veld
        else {
          // AI4: (a) L verwijst naar E, en (b) L is op dat moment de enige regel die naar E verwijst: geen regel die
          // al doorlopen is en er nog staat (met zijn voort van dat moment), en geen regel die nog komt (zoals hij
          // in de wachtrij staat)
          if (H.voort.nrs.includes(E.nr) && !uit.some(x => verwijst(x, E.nr)) && !rijen.slice(plek + 1).some(x => verwijst(x, E.nr))) {
            const sleutels = new Set(H.voort.sleutels.concat(E.H.voort.sleutels)), nrs = new Set(H.voort.nrs.filter(n => n !== E.nr).concat(E.H.voort.nrs));
            H.voort = { sleutels: [...sleutels].sort(opTekst), nrs: [...nrs].sort((x, y) => x - y) };
            gaatOp = true;
          }
        }
      } else if (H.a === 'vink' && E.H.a === 'vink') {
        // AJ1 (vervangt AI6): alleen als elk vakje van de eerdere (regel en volgnr) ook in de latere staat; de
        // latere blijft zoals hij is
        gaatOp = E.H.k.every(x => H.k.some(y => y[0] === x[0] && y[1] === x[1]));
      }
      if (!gaatOp) break;
      R.gezien = Math.max(R.gezien, E.gezien); // de hoogste gezien van de twee
      stapel.pop(); weg(E);
    }
    uit.push(R); stapel.push(R);
  }
  return uit;
}
function geheel(profiel, ruw, laatsteEigen, wie) {
  const o = aangenomen(profiel, ruw, laatsteEigen);
  if (o.apart !== null) throw fout('gebruik', wie + ': de wachtrij klopt niet in zijn geheel');
  return o;
}
function wachtrijPers(profiel, ruw, laatsteEigen) {
  return alsUitkomst(() => { const o = geheel(profiel, ruw, laatsteEigen, 'wachtrijPers'); return { volgend: o.volgend, regels: persRijen(o.rijen).map(regelSchrijf) }; });
}
// AI8: de sleutels en de gelezen handelingen gaan over de samengeperste wachtrij
function wachtrijSleutels(profiel, ruw, klokstand) {
  // eerst de klokstand; dan wordt de wachtrij gelezen met de laatsteEigen van de klokstand
  return alsUitkomst(() => { const ks = klokstandLees(klokstand), o = aangenomen(profiel, ruw, ks.laatsteEigen); return { hlcs: hlcsVan(persRijen(o.rijen), ks, profiel) }; });
}
function wachtrijHandelingen(profiel, ruw, klokstand) {
  return alsUitkomst(() => { const ks = klokstandLees(klokstand), o = aangenomen(profiel, ruw, ks.laatsteEigen), pers = persRijen(o.rijen); return { hs: gelezenAlle(pers, hlcsVan(pers, ks, profiel), profiel, 0) }; });
}
// zonder samenpersen: de gelezen handelingen van alle regels, elk met zijn eigen sleutel (AH9 over alle regels; AI9)
function wachtrijHandelingenLos(profiel, ruw, klokstand) {
  return alsUitkomst(() => { const ks = klokstandLees(klokstand), o = aangenomen(profiel, ruw, ks.laatsteEigen); return { hs: gelezenAlle(o.rijen, hlcsVan(o.rijen, ks, profiel), profiel, 0) }; });
}
// AJ2: de voort van een scherm (sleutels) wordt een voort met volgnummers voor wachtende eigen teksten
function wachtrijVoort(profiel, ruw, klokstand, voort) {
  return alsUitkomst(() => {
    const ks = klokstandLees(klokstand), o = aangenomen(profiel, ruw, ks.laatsteEigen);
    // RAAD 230: de vorm van de voort (een rij van sleutels) wordt vóór de klok nagekeken (`gebruik` gaat voor, AD3)
    if (!Array.isArray(voort)) throw fout('gebruik', 'wachtrijVoort: de voort is geen rij');
    const sleutels = Array.from(voort, e => { const k = sleutelUitTekst(e); if (k === null) throw fout('gebruik', 'wachtrijVoort: een element is geen sleutel'); return k; });
    const pers = persRijen(o.rijen), hlcs = hlcsVan(pers, ks, profiel);
    const nrVanHlc = new Map(pers.map((r, i) => [hlcs[i], r.nr]));
    return { voort: sleutels.map(k => {
      if (k[1] !== profiel || !(k[0] > ks.laatsteEigen)) return sleutelTekst(k[0], k[1]);
      if (!nrVanHlc.has(k[0])) throw fout('gebruik', 'wachtrijVoort: een eigen sleutel die de wachtrij niet kent');
      return '#' + nrVanHlc.get(k[0]);
    }) };
  });
}
// AH11 met AI8 en AJ2 tot en met AJ4: één blok achteraan
function wachtrijErbij(profiel, ruw, verzoek, klokstand) {
  return alsUitkomst(() => {
    const ks = klokstandLees(klokstand); // is de klokstand niet geldig, dan eerst die fout
    const o = geheel(profiel, ruw, ks.laatsteEigen, 'wachtrijErbij');
    if (!isGewoonObject(verzoek)) throw fout('gebruik', 'wachtrijErbij: het verzoek is geen gewoon object');
    const eigen = n => heeftEigen(verzoek, n) ? verzoek[n] : undefined;
    const hsRuw = eigen('handelingen'), klok = eigen('klok'), gezien = eigen('gezien'); // AN3: een aanroep in het verzoek wordt niet gelezen
    if (!Array.isArray(hsRuw) || hsRuw.length === 0) throw fout('gebruik', 'wachtrijErbij: geen of een lege rij handelingen');
    const hs = Array.from(hsRuw);
    // 9 over de samengeperste bestaande wachtrij (AI8; de fouten komen ongewijzigd naar buiten)
    const oudPers = persRijen(o.rijen);
    const oud = hlcsVan(oudPers, ks, profiel);
    // AJ4: een klok (een geheel getal) van de noodrem of hoger is `noodrem` met oorzaak `klok`, na 9 over de
    // bestaande wachtrij en vóór de regels zelf
    // AL2 (vult AJ4 aan): ook als klok plus correctie van de noodrem of hoger is, met of zonder aanroep
    if (isGeheel(klok) && (klok >= HLC_MAX || klok + ks.correctie >= HLC_MAX)) throw fout('noodrem', 'wachtrijErbij: de klok ligt op of boven de noodrem', 'klok');
    const regels = o.rijen.map(regelSchrijf);
    // AJ2: er wordt niets meer omgezet; een eigen sleutel boven laatsteEigen in het verzoek is `verwijzing` (AH7), dus `gebruik`
    hs.forEach((h, i) => {
      const regel = { nr: o.volgend + i, blok: 'b' + o.volgend, aantal: hs.length, klok, gezien, h };
      regels.push(regel);
    });
    // daarna gelden 2 tot 6: de nieuwe wachtrij moet in zijn geheel gelezen worden
    const nieuw = wachtrijOntleed(profiel, { volgend: o.volgend + hs.length, regels }, ks.laatsteEigen);
    if (nieuw.reden !== '' || nieuw.apart !== null) throw fout('gebruik', 'wachtrijErbij: een nieuwe regel geldt niet');
    // 9 over de samengeperste nieuwe wachtrij
    const nieuwPers = persRijen(nieuw.rijen);
    const hlcs = hlcsVan(nieuwPers, ks, profiel);
    // AJ3: opnieuw als de samengeperste nieuwe wachtrij niet zoveel regels heeft als de samengeperste oude plus het
    // aantal nieuwe, of als op een plek van de oude een regel met een ander nr of een andere hlc staat
    const vanaf = nieuwPers.length - hs.length;
    const opnieuw = nieuwPers.length !== oudPers.length + hs.length || oudPers.some((r, i) => nieuwPers[i].nr !== r.nr || hlcs[i] !== oud[i]);
    return { goed: true, ruw: { volgend: nieuw.volgend, regels: nieuw.rijen.map(regelSchrijf) },
      erbij: opnieuw ? null : gelezenAlle(nieuwPers, hlcs, profiel, vanaf), opnieuw };
  });
}

// ---- de vorm van de wachtrij voor handelingen van de kern (AL10; de rest van AL is vervallen, AN1)
// AL10: de vorm van de wachtrij voor handelingen die de kern maakte, tegen samengeperste rijen met hun hlc's
function vormVoor(pers, hlcs, ks, profiel, handelingen) {
  const rijVanHlc = new Map(pers.map((r, i) => [hlcs[i], r]));
  const om = (rij, id, veld) => {
    if (!Array.isArray(rij)) return rij;
    const uit = [];
    for (const e of rij) {
      const k = sleutelUitTekst(e);
      if (k === null || k[1] !== profiel || !(k[0] > ks.laatsteEigen)) { uit.push(e); continue; } // blijft staan
      const doel = rijVanHlc.get(k[0]);
      if (doel === undefined) throw fout('gebruik', 'wachtrijVorm: een eigen sleutel die de wachtrij niet kent');
      if (zetTekstveld(doel.H, id, veld)) uit.push('#' + doel.nr); // anders valt de sleutel weg
    }
    return uit;
  };
  return Array.from(handelingen, h => {
    if (!isGewoonObject(h)) return h;
    const hh = Object.assign({}, h);
    if (hh.a === 'zet' || hh.a === 'noem') { if (hh.vt !== undefined) hh.vt = om(hh.vt, hh.id, hh.v); }
    else if (hh.a === 'nieuw' && isGewoonObject(hh.vt)) { const vt = {}; for (const n of Object.keys(hh.vt)) vt[n] = om(hh.vt[n], hh.id, n); hh.vt = vt; }
    return hh;
  });
}
function wachtrijVorm(profiel, ruw, klokstand, handelingen) {
  return alsUitkomst(() => {
    const ks = klokstandLees(klokstand), o = aangenomen(profiel, ruw, ks.laatsteEigen);
    if (!Array.isArray(handelingen)) throw fout('gebruik', 'wachtrijVorm: de handelingen zijn geen rij');
    const pers = persRijen(o.rijen);
    return { handelingen: vormVoor(pers, hlcsVan(pers, ks, profiel), ks, profiel, handelingen) };
  });
}
// AL3 tot en met AL9 (wachtrijOpnieuw) zijn vervallen (AN1).

// AM (wachtrijTerugtik, het vangnet) is vervallen (AO1).

// ---- samenstellen (hoofdstuk AQ, versie 6.30; opslag deel 2d)
const AQ_MAX_HANDELINGEN = 2000, AQ_MAX_TEKENS = 1000000;
function diepVries(x) { if (x !== null && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); for (const k of Object.keys(x)) diepVries(x[k]); } return x; }
// AQ5: een handeling van het bestand uit een gelezen handeling (AH10), in de vaste volgorde a, id, o, s, v, w, k, ids,
// vt, h; geen p. Een lege voort gaat niet mee (bij een noem staat vt er altijd); in de vt van een nieuw de velden
// oplopend op naam (AQ5, versie 6.30).
function aqHandeling(g) {
  const uit = { a: g.a };
  if (g.a === 'volgorde') { uit.o = g.o; uit.ids = g.ids.slice(); }
  else {
    uit.id = g.id;
    if (g.a === 'nieuw') {
      uit.s = g.s; uit.v = Object.assign({}, g.v);
      const met = Object.keys(g.vt || {}).filter(n => g.vt[n].length > 0).sort(opTekst);
      if (met.length) { uit.vt = {}; for (const n of met) uit.vt[n] = g.vt[n].slice(); }
    } else if (g.a === 'zet') { uit.v = g.v; uit.w = g.w; if (g.vt !== undefined && g.vt.length > 0) uit.vt = g.vt.slice(); }
    else if (g.a === 'noem') { uit.v = g.v; uit.vt = g.vt.slice(); }
    else uit.k = g.k.map(x => x.slice());
  }
  uit.h = g.h;
  return uit;
}
function samenstel(profiel, ruw, klokstand, maxHandelingen, maxTekens) {
  return alsUitkomst(() => {
    // AQ1: de fouten. De klokstand eerst (hij is nodig om de wachtrij te lezen); hier altijd met een tijdOneDrive.
    const ks = klokstandLees(klokstand);
    if (ks.tijdOneDrive === undefined || ks.tijdOneDrive === null) throw fout('gebruik', 'wachtrijSamenstel: de klokstand heeft geen tijdOneDrive');
    const o = geheel(profiel, ruw, ks.laatsteEigen, 'wachtrijSamenstel');
    // AQ2: niets te versturen (de klokstand wordt wel nagekeken: de fouten van AH9 en begrens over een lege rij)
    if (o.rijen.length === 0) { hlcsVan([], ks, profiel); return diepVries({ bestand: null, rest: { volgend: o.volgend, regels: [] }, laatsteEigen: ks.laatsteEigen, sleutels: [] }); }
    // AQ3 (versie 6.30): eerst de hele wachtrij samenpersen; de sleutels van begrens over alle samengeperste regels
    const pers = persRijen(o.rijen), hlcs = hlcsVan(pers, ks, profiel);
    const alle = gelezenAlle(pers, hlcs, profiel, 0).map(aqHandeling);
    // AQ4: één keer knippen, blok voor blok. Het eerste blok gaat altijd mee; een volgend blok als het bestand daarmee
    // hooguit maxHandelingen handelingen heeft en de tekst JSON.stringify(hs) hooguit maxTekens tekens. De lengte van
    // die tekst is 2 (de haken) plus de lengtes van de handelingen plus een komma tussen elke twee.
    const len = alle.map(h => JSON.stringify(h).length);
    let T = 0, tekens = 2;
    for (;;) {
      const aantal = pers[T].aantal;
      let erbij = 0; for (let i = T; i < T + aantal; i++) erbij += len[i] + (i > 0 ? 1 : 0);
      if (T > 0 && (T + aantal > maxHandelingen || tekens + erbij > maxTekens)) break;
      T += aantal; tekens += erbij;
      if (T >= pers.length) break;
    }
    const hs = alle.slice(0, T);
    // AQ6: de rest (samengeperst); een verwijzing naar een regel die in het bestand staat wordt de sleutel van die regel
    const sleutelVanNr = new Map(pers.slice(0, T).map((r, i) => [r.nr, sleutelTekst(hlcs[i], profiel)])), restNrs = new Set(pers.slice(T).map(r => r.nr));
    const om = voort => {
      const sl = new Set(voort.sleutels), nrs = [];
      for (const n of voort.nrs) {
        if (restNrs.has(n)) { nrs.push(n); continue; }
        if (!sleutelVanNr.has(n)) throw new Error('wachtrijSamenstel: de rest verwijst naar een regel die is opgegaan'); // hoort niet te kunnen (AI4)
        sl.add(sleutelVanNr.get(n));
      }
      return { sleutels: [...sl].sort(opTekst), nrs: nrs.sort((x, y) => x - y) };
    };
    const regels = pers.slice(T).map(rij => {
      const H = hKopie(rij.H);
      if (H.a === 'nieuw') { for (const n of Object.keys(H.voort)) H.voort[n] = om(H.voort[n]); }
      else if ((H.a === 'zet' && H.voort !== null) || H.a === 'noem') H.voort = om(H.voort);
      return regelSchrijf({ nr: rij.nr, blok: rij.blok, aantal: rij.aantal, klok: rij.klok, gezien: rij.gezien, H });
    });
    return diepVries({ bestand: { f: FORMAAT, rv: REGELVERSIE, p: profiel, hs }, rest: { volgend: o.volgend, regels },
      laatsteEigen: hlcs[T - 1], sleutels: pers.slice(0, T).map((r, i) => ({ nr: r.nr, sleutel: sleutelTekst(hlcs[i], profiel) })) });
  });
}
function wachtrijSamenstel(profiel, ruw, klokstand) { return samenstel(profiel, ruw, klokstand, AQ_MAX_HANDELINGEN, AQ_MAX_TEKENS); }
// alleen voor de proeven van AQ9: dezelfde functie met kleinere grenzen (handelingen, tekens), zodat er vaak geknipt wordt
function wachtrijSamenstelGrenzen(profiel, ruw, klokstand, maxHandelingen, maxTekens) { return samenstel(profiel, ruw, klokstand, maxHandelingen, maxTekens); }

// ---- de toestelopslag (hoofdstuk AR, versie 6.35; opslag deel 4a en OneDrive 5a-1)
// Een toestel van deze laag is een gewoon object dat de functies hieronder bijwerken. In het geheugen: de staat, de
// stand (uit de stukken en de laag, een Map zoals `stand` hem geeft), de wachtrij (ruw, in de vaste vorm), het
// verzegelde bestand en het aantal dat apart staat. Fouten komen terug als { fout, oorzaak }; er wordt niet gegooid.
const AR_VAKKEN = ['staat', 'stukken', 'laag', 'wachtrij', 'verzegeld', 'gelezen', 'apart', 'opzij'];
const AR_STAAT = ['beurt', 'venster', 'profiel', 'laatsteEigen', 'correctie', 'gezien', 'volgend', 'bestandNr'];
// versie 6.39: de staat mag ook wijzerNr, wijzerEtag en gestopt hebben; in een opdracht staan ze na bestandNr, in deze volgorde
const BF_NAMEN = ['basisNr', 'basisHash', 'basisBevestigd', 'wijzerB', 'wijzerC', 'basisGezien', 'basisAnderC', 'basisSnede', 'basisAfgewezen', 'basisAnders', 'basisTijd', 'basisSom', 'basisPoging', 'basisMis', 'basisAndersKeer', 'basisControleKeer', 'eigenOud', 'ruimTot', 'ruimTijd']; // BO1 (7.13) // en BK1 (6.99) // BF1 (6.91) en BG1 (6.93)
const bfKlopt = s => BF_NAMEN.every(n => !heeftEigen(s, n) || n === 'eigenOud' || n === 'ruimTot' /* BO1: wat niet leest telt als leeg, de staat blijft geldig */ || (n === 'basisHash' ? (s[n] === '' || bcHash(s[n])) : n === 'basisSnede' ? isTekst(s[n]) : (isGeheel(s[n]) && s[n] >= 0)));
const bfLeeg = () => ({ basisNr: 0, basisHash: '', basisBevestigd: 0, wijzerB: 0, wijzerC: 0, basisGezien: 0, basisAnderC: 0, basisSnede: '', basisAfgewezen: 0, basisAnders: 0, basisTijd: 0, basisSom: 0, basisPoging: 0, basisMis: 0, basisAndersKeer: 0, basisControleKeer: 0, eigenOud: '', ruimTot: '', ruimTijd: 0 });
// BO1 (7.14): eigenOud leest als leeg of de JSON van een rij geldige ids (anders: leest niet, zie BO3); ruimTot als de JSON van
// een snede (BC), anders leeg. RAAD 458: ook iets dat geen tekst is leest niet (eigenOud) of telt als leeg (ruimTot); RAAD 459: de tekst hoeft niet de vaste schrijfwijze te hebben, en een id
// mag twee keer in eigenOud staan.
function boEigenOud(x) { if (x === '') return []; let r = null; try { r = isTekst(x) ? JSON.parse(x) : null; } catch (e) { r = null; } return Array.isArray(r) && r.every(profielGeldig) ? r : null; } // 7.14: null als hij niet leest
// BO2 (7.15): de oude id erbij (herstel en nieuwe id). Is niet meer te zeggen welke ids van dit toestel waren (de oude eigenOud
// leest niet, de oude id is geen geldige id, de oude staat is er niet, of het worden er meer dan 50), dan de tekst ? (leest niet)
function boErbij(heeftStaat, oudeEigenOud, oudeId) {
  if (!heeftStaat || !profielGeldig(oudeId)) return '?';
  const oud = boEigenOud(oudeEigenOud === undefined ? '' : oudeEigenOud); if (oud === null) return '?';
  const rij = oud.includes(oudeId) ? oud : oud.concat([oudeId]);
  return rij.length > 50 ? '?' : JSON.stringify(rij);
}
function boRuimTot(x) { let r = null; try { r = isTekst(x) && x !== '' ? JSON.parse(x) : null; } catch (e) { r = null; } return r !== null && bcSnedeKlopt(r) ? r : []; }
const bfGetal = x => (isGeheel(x) && x >= 0 ? x : 0); // BF5: een b of c die ontbreekt of niet klopt telt als 0
const AR_STAAT_VOLGORDE = AR_STAAT.concat(['wijzerNr', 'wijzerEtag', 'gestopt', 'gestoptReden']).concat(BF_NAMEN); // versie 6.42: gestoptReden erbij
const arToestellen = new WeakSet();
function arStandKopie(stand) { const uit = new Map(); for (const [id, rec] of stand) uit.set(id, recordUitVorm(vormVan(rec))); return uit; }
// AR2: de vaste volgorde van zet en weg: op vak; binnen staat de volgorde van AR1; binnen wachtrij oplopend op nr als
// getal (RAAD 270: een sleutel die geen getal is komt daarna, oplopend als tekst); verder oplopend op sleutel als tekst.
const AR_VAKKEN_ORDE = AR_VAKKEN; // toestelVakken noemt ook opzij (versie 6.45, na RAAD 299)
function arVolgorde(a, b) {
  const va = AR_VAKKEN_ORDE.indexOf(a[0]), vb = AR_VAKKEN_ORDE.indexOf(b[0]);
  if (va !== vb) return va - vb;
  if (a[0] === 'staat') return AR_STAAT_VOLGORDE.indexOf(a[1]) - AR_STAAT_VOLGORDE.indexOf(b[1]);
  if (a[0] === 'wachtrij') {
    const ga = typeof a[1] === 'number', gb = typeof b[1] === 'number';
    if (ga && gb) return a[1] - b[1];
    if (ga !== gb) return ga ? -1 : 1;
  }
  return opTekst(String(a[1]), String(b[1]));
}
function arSchrijf(beurt, venster, zet, weg) {
  if (zet.length === 0 && weg.length === 0) return null;
  return diepVries({ beurt, venster, zet: zet.slice().sort(arVolgorde), weg: weg.slice().sort(arVolgorde) });
}
function arBaas(toestel, wie) {
  if (!arToestellen.has(toestel)) throw fout('gebruik', wie + ': geen toestel van deze laag');
  if (!toestel.baas) throw fout('gebruik', wie + ': het toestel is geen baas');
}
// het verzegelde bestand lezen: de handelingen (gelezen) of null als het niet klopt (AR3)
function arVerzegeldLees(v, staat) {
  if (!isGewoonObject(v) || v.nr !== staat.bestandNr || !isTekst(v.tekst) || !Array.isArray(v.sleutels)) return null;
  // versie 6.35: sleutels is een rij van gewone objecten met elk een nr (een veilig geheel getal) en een sleutel (een tekst)
  if (!v.sleutels.every(k => isGewoonObject(k) && isGeheel(k.nr) && isTekst(k.sleutel))) return null;
  let bestand; try { bestand = JSON.parse(v.tekst); } catch (e) { return null; }
  const l = leesBestand(bestand);
  if (!l.toepasbaar || l.vervallen.length > 0 || l.overgeslagen > 0 || l.nietOplopend.length > 0 || l.geldig.length === 0) return null;
  if (l.geldig.some(g => g.veldVervallen && g.veldVervallen.length > 0)) return null;
  // versie 6.39: het nr in de tekst is dat van het bestand
  if (!isGewoonObject(bestand) || !heeftEigen(bestand, 'nr') || bestand.nr !== v.nr) return null;
  if (bestand.p !== staat.profiel || l.geldig.length !== bestand.hs.length || l.geldig[l.geldig.length - 1].hlc !== staat.laatsteEigen) return null;
  return l.geldig;
}
// AR3: het beeld: de stand met als wachtlaag eerst de handelingen van het verzegelde bestand en dan die van de wachtrij
function arBeeld(t) {
  const S = arStandKopie(t.stand);
  if (t.verzegeld !== null) for (const g of leesBestand(JSON.parse(t.verzegeld.tekst)).geldig) pasToe(S, g);
  const hs = wachtrijHandelingen(t.staat.profiel, t.wachtrij, { correctie: t.staat.correctie, laatsteEigen: t.staat.laatsteEigen });
  if (hs.fout) throw fout(hs.fout, 'toestel: de wachtlaag is niet te maken', hs.oorzaak);
  for (const h of hs.hs) { const r = leesElement(h, t.staat.profiel); if (r.t === 'geldt') pasToe(S, r); }
  return S;
}
function arStaatKlopt(s) {
  const hlc0 = x => isGeheel(x) && x >= 0 && x <= HLC_MAX, nat0 = x => isGeheel(x) && x >= 0;
  if (!isGewoonObject(s) || !AR_STAAT.every(n => heeftEigen(s, n))) return false;
  if ((heeftEigen(s, 'wijzerNr') && !nat0(s.wijzerNr)) || (heeftEigen(s, 'gestopt') && !nat0(s.gestopt)) || (heeftEigen(s, 'wijzerEtag') && !isTekst(s.wijzerEtag)) || (heeftEigen(s, 'gestoptReden') && !isTekst(s.gestoptReden)) || !bfKlopt(s)) return false;
  return !(!isGeheel(s.beurt) || s.beurt < 0 || !isGeheel(s.bestandNr) || s.bestandNr < 0 || !isGeheel(s.volgend) || s.volgend < 1 || !profielGeldig(s.profiel) || !hlc0(s.laatsteEigen) || !hlc0(s.gezien) || !isGeheel(s.correctie) || !isTekst(s.venster));
}
// AR17 (versie 6.45): herstel: het toestel begint opnieuw als een nieuw toestel dat zijn onverstuurde werk meeneemt
// BE1 (6.89): de hoogste hlc die in een record voorkomt (gewone velden, vinkvelden, de versies van een tekstveld en de
// genoemde sleutels). Aanroep: recordHoogste(stand.get(id)) of recordHoogste(recordUitVorm(vorm)); iets anders gooit
// gebruik. RAAD 410: een record zonder één sleutel geeft 0.
function recordHoogste(rec) {
  if (!isRecord(rec) || !isTekst(rec.id)) throw fout('gebruik', 'recordHoogste: geen record');
  let h = 0;
  for (const d of rec.velden.values()) if (d[1] > h) h = d[1];
  for (const d of rec.tekst.values()) { for (const sl of d.teksten.keys()) { const x = sleutelUitTekst(sl)[0]; if (x > h) h = x; } for (const sl of d.genoemd) { const x = sleutelUitTekst(sl)[0]; if (x > h) h = x; } }
  return h;
}
// BE2, BE3 (6.89): de basis van een herstel nakijken. Geeft null (geen basis), of { bruikbaar, stand, plek, stukken }.
// RAAD 411: de vorm van basis (gebruik) wordt bekeken bij de andere fouten van de aanroeper, dus vóór staat en verzegeld.
function arBasisLees(keuze) {
  const basis = keuze.basis;
  if (basis === null || basis === undefined) return null;
  let goed = false, teksten = null;
  try { goed = isGewoonObject(basis) && bcKopKlopt(basis.kop) && bcHash(basis.hash) && isGeheel(basis.tijd) && basis.tijd >= 0 && Array.isArray(basis.teksten) && basis.teksten.every(e => Array.isArray(e) && e.length === 2 && isTekst(e[0]));
    if (goed) { teksten = new Map(); for (const [naam, tekst] of basis.teksten) if (!teksten.has(naam)) teksten.set(naam, tekst); goed = basis.kop.stukken.every(e => teksten.has(e[0])); } } catch (e) { goed = false; }
  if (!goed) throw fout('gebruik', 'toestelLaad: basis heeft niet de vorm van BE2 of een stuk van de kop ontbreekt');
  const uit = { bruikbaar: false, kop: basis.kop, hash: basis.hash, tijd: basis.tijd, stand: new Map(), plek: new Map(), stukken: [], hoogste: 0 };
  if (basis.kop.snede.some(e => e[0] === keuze.profiel)) return uit;
  for (const [naam] of basis.kop.stukken) {
    const tekst = teksten.get(naam), l = stukLees(tekst);
    if (l.reden !== '' || l.kapotAantal > 0 || l.vormen.length === 0) return uit; // 6.90: ook een stuk zonder records
    for (const vorm of l.vormen) { if (uit.stand.has(vorm.id)) return uit; uit.stand.set(vorm.id, recordUitVorm(vorm)); uit.plek.set(vorm.id, naam); }
    uit.stukken.push([naam, tekst]);
  }
  for (const [naam, ids] of stukkenVan(uit.stand)) for (const id of ids) if (uit.plek.get(id) !== naam) return uit;
  for (const rec of uit.stand.values()) uit.hoogste = Math.max(uit.hoogste, recordHoogste(rec));
  uit.bruikbaar = true; return uit;
}
function arHerstel(inhoud, keuze) {
  if (keuze.lezen === true || !(isTekst(keuze.venster) && keuze.venster !== '') || !isGeheel(keuze.klok) || keuze.klok < 0) throw fout('gebruik', 'toestelLaad: herstel met lezen, zonder kenmerk van het venster of zonder klok');
  const paren = x => Array.isArray(x) && x.every(p => Array.isArray(p) && p.length === 2);
  if (!paren(inhoud.stukken) || !paren(inhoud.laag) || !paren(inhoud.wachtrij) || !paren(inhoud.gelezen) || !Array.isArray(inhoud.apart) || (inhoud.opzij !== undefined && !Array.isArray(inhoud.opzij)) || (inhoud.apartVol !== undefined && !paren(inhoud.apartVol))) throw fout('gebruik', 'toestelLaad: de inhoud heeft niet de vorm van AR1');
  const basis = arBasisLees(keuze); // BE2: een basis zonder de vorm is gebruik
  const geen = reden => ({ toestel: null, reden, apart: [], schrijf: null, opzij: [], correctieOm: false });
  const s = inhoud.staat, klopt = arStaatKlopt(s), naar = keuze.profiel;
  if (!profielGeldig(naar) || (klopt && s.profiel === naar)) return geen('staat');
  const heeftVerzegeld = inhoud.verzegeld !== null && inhoud.verzegeld !== undefined;
  if (klopt && heeftVerzegeld && arVerzegeldLees(inhoud.verzegeld, s) !== null) return geen('verzegeld');
  if (basis !== null && !basis.bruikbaar) return geen('basis'); // BE3
  // de oude staat, voor zover bruikbaar
  const o = isGewoonObject(s) ? s : {}, eig = n => heeftEigen(o, n) ? o[n] : undefined, hlc0 = x => isGeheel(x) && x >= 0 && x <= HLC_MAX;
  const beurt = isGeheel(eig('beurt')) && eig('beurt') >= 0 ? eig('beurt') : 0, laatsteEigen = hlc0(eig('laatsteEigen')) ? eig('laatsteEigen') : 0, gezienOud = hlc0(eig('gezien')) ? eig('gezien') : 0;
  const correctie = isGeheel(eig('correctie')) ? eig('correctie') : 0, volgendOud = isGeheel(eig('volgend')) && eig('volgend') >= 1 ? eig('volgend') : 1;
  const volgend = Math.max(volgendOud, 1 + Math.max(0, ...inhoud.wachtrij.map(p => p[0]).filter(k => isGeheel(k) && k >= 1)));
  const staat = { beurt: beurt + 1, venster: keuze.venster, profiel: naar, laatsteEigen, correctie, gezien: Math.max(gezienOud, laatsteEigen, basis !== null ? basis.hoogste : 0), volgend, bestandNr: 0, wijzerNr: 0, wijzerEtag: '', gestopt: 0, gestoptReden: '' };
  Object.assign(staat, bfLeeg()); if (basis !== null) { staat.basisNr = basis.kop.nr; staat.basisHash = basis.hash; staat.basisTijd = basis.tijd; staat.basisSom = basis.kop.snede.reduce((n, e) => n + e[1], 0); } // BF8 (6.91), BK5 (6.99)
  // BO2 (7.15): de oude id erbij; ruimTot gaat ongewijzigd mee als hij leest; ruimTijd wordt 0
  staat.eigenOud = boErbij(isGewoonObject(s), heeftEigen(o, 'eigenOud') ? o.eigenOud : undefined, eig('profiel')); staat.ruimTot = boRuimTot(eig('ruimTot')).length ? eig('ruimTot') : ''; staat.ruimTijd = 0;
  const opzij = [], zet = AR_STAAT_VOLGORDE.map(n => ['staat', n, staat[n]]), weg = [];
  // de wachtrij: de paren op nr zoals in AR3; gezien omhoog tot de oude laatsteEigen, klok omlaag tot de klok van de aanroep
  const isNr = k => typeof k === 'number' && !Number.isNaN(k);
  const gesorteerd = inhoud.wachtrij.filter(p => isNr(p[0])).sort((a, b) => a[0] - b[0]).concat(inhoud.wachtrij.filter(p => !isNr(p[0])));
  let vanaf = gesorteerd.findIndex(p => { try { return !isGewoonObject(p[1]) || p[1].nr !== p[0]; } catch (e) { return true; } }), redenOpzij = 'sleutel';
  if (vanaf < 0) vanaf = gesorteerd.length;
  const aangepast = gesorteerd.slice(0, vanaf).map(p => { const r = p[1], meer = {}; if (isGeheel(r.gezien)) meer.gezien = Math.max(r.gezien, laatsteEigen); if (isGeheel(r.klok)) meer.klok = Math.min(r.klok, keuze.klok); return Object.assign({}, r, meer); });
  let lees; try { lees = wachtrijLees(naar, { volgend, regels: aangepast }, laatsteEigen); } catch (e) { lees = { goed: false }; }
  let wachtrij = { volgend, regels: [] };
  if (!lees.goed) { vanaf = 0; redenOpzij = 'vorm'; }
  else { wachtrij = { volgend: lees.volgend, regels: lees.regels }; if (lees.apart !== null) { vanaf = lees.apart.plek; redenOpzij = lees.apart.reden; wachtrij.regels = lees.regels.slice(0, vanaf); } }
  if (vanaf < gesorteerd.length) opzij.push([beurt + ':wachtrij:' + gesorteerd[vanaf][0], { reden: redenOpzij, ruw: gesorteerd.slice(vanaf).map(p => p[1]) }]);
  for (let i = 0; i < vanaf; i++) if (JSON.stringify(wachtrij.regels[i]) !== JSON.stringify(gesorteerd[i][1])) zet.push(['wachtrij', gesorteerd[i][0], wachtrij.regels[i]]);
  for (const p of gesorteerd.slice(vanaf)) weg.push(['wachtrij', p[0]]);
  // een verzegeld bestand (dat niet klopt, of bij een staat die niet klopt): opzij zoals het er stond
  if (heeftVerzegeld) { opzij.push([beurt + ':verzegeld', inhoud.verzegeld]); weg.push(['verzegeld', 'bestand']); }
  // wat er apart stond: onverstuurd werk (wachtrij: en verzegeld:) gaat opzij; alle sleutels van apart weg
  const vol = new Map(inhoud.apartVol || []);
  for (const sleutel of inhoud.apart) {
    if (isTekst(sleutel) && (sleutel.startsWith('wachtrij:') || sleutel.startsWith('verzegeld:'))) { if (!vol.has(sleutel)) throw fout('gebruik', 'toestelLaad: herstel zonder de waarde van ' + sleutel + ' in apartVol'); opzij.push([beurt + ':' + sleutel, vol.get(sleutel)]); }
    weg.push(['apart', sleutel]);
  }
  // leeg: stukken, laag en gelezen
  // BE4: met een basis komen de stukken van de kop en de paren van de snede erin; alleen wat daar niet bij hoort gaat weg
  const inKop = new Set(basis !== null ? basis.kop.stukken.map(e => e[0]) : []), inSnede = new Set(basis !== null ? basis.kop.snede.map(e => e[0]) : []), gelezenNu = new Map();
  if (basis !== null) { for (const [naam, tekst] of basis.stukken) zet.push(['stukken', naam, tekst]); for (const [profiel, nr] of basis.kop.snede) { const g = { nr, tot: nr, etag: '' }; gelezenNu.set(profiel, g); zet.push(['gelezen', profiel, { nr, tot: nr, etag: '' }]); } }
  for (const p of inhoud.stukken) if (!inKop.has(p[0])) weg.push(['stukken', p[0]]);
  for (const p of inhoud.laag) weg.push(['laag', p[0]]);
  for (const p of inhoud.gelezen) if (!inSnede.has(p[0])) weg.push(['gelezen', p[0]]);
  for (const [sleutel, waarde] of opzij) zet.push(['opzij', sleutel, waarde]);
  // versie 6.46: de correctie gaat alleen mee als de kern er met de nieuwe wachtrij en de overgenomen laatsteEigen
  // sleutels mee kan maken; anders wordt hij 0 (de eerste meting zet hem goed)
  let correctieOm = false; // versie 6.48: waar als het toestel in deze aanroep zijn correctie zelf op 0 zette (RAAD 305: niet bij een oude correctie die onbruikbaar was en daarom als 0 telde, en niet als hij al 0 was)
  if (wachtrijHandelingen(naar, wachtrij, { correctie, laatsteEigen }).fout) { correctieOm = correctie !== 0; staat.correctie = 0; zet.find(e => e[0] === 'staat' && e[1] === 'correctie')[2] = 0; }
  const toestel = { plek: basis !== null ? basis.plek : new Map(), laagIds: new Set(), dubbel: new Set(), baas: true, staat, stand: basis !== null ? basis.stand : new Map(), wachtrij, verzegeld: null, gelezen: gelezenNu, vast: new Set(), apartSleutels: new Set(), apartAantal: 0, opzijSleutels: new Set((inhoud.opzij || []).concat(opzij.map(p => p[0]))) };
  arBeeld(toestel);
  opzij.sort((a, b) => opTekst(a[0], b[0]));
  arToestellen.add(toestel);
  return { toestel, reden: '', apart: [], schrijf: arSchrijf(beurt, null, zet, weg), opzij: diepVries(opzij.map(p => [p[0], p[1]])), correctieOm };
}
function toestelLaad(inhoud, keuze) {
  return alsUitkomst(() => {
    // RAAD 271: een inhoud of keuze die de vorm van AR1 en AR3 niet heeft, is een fout van de schil: gebruik
    if (!isGewoonObject(inhoud) || !isGewoonObject(keuze) || (keuze.lezen !== true && keuze.lezen !== false && keuze.lezen !== undefined)) throw fout('gebruik', 'toestelLaad: geen inhoud of geen keuze');
    if (keuze.herstel === true) return arHerstel(inhoud, keuze);
    const niets = { toestel: null, reden: 'staat', apart: [], schrijf: null, correctieOm: false };
    // de staat
    let staat, leeg = false;
    if (inhoud.staat === null) {
      if (!profielGeldig(keuze.profiel)) return niets;
      staat = { beurt: 0, venster: '', profiel: keuze.profiel, laatsteEigen: 0, correctie: 0, gezien: 0, volgend: 1, bestandNr: 0, wijzerNr: 0, wijzerEtag: '', gestopt: 0, gestoptReden: '' }; Object.assign(staat, bfLeeg()); leeg = true;
    } else {
      const s = inhoud.staat, hlc0 = x => isGeheel(x) && x >= 0 && x <= HLC_MAX;
      // versie 6.39: de acht eigenschappen zijn er alle (als eigen eigenschap); andere namen worden niet bekeken
      if (!isGewoonObject(s) || !AR_STAAT.every(n => heeftEigen(s, n))) return niets;
      const nat0 = x => isGeheel(x) && x >= 0;
      if ((heeftEigen(s, 'wijzerNr') && !nat0(s.wijzerNr)) || (heeftEigen(s, 'gestopt') && !nat0(s.gestopt)) || (heeftEigen(s, 'wijzerEtag') && !isTekst(s.wijzerEtag)) || (heeftEigen(s, 'gestoptReden') && !isTekst(s.gestoptReden)) || !bfKlopt(s)) return niets;
      if (!isGeheel(s.beurt) || s.beurt < 0 || !isGeheel(s.bestandNr) || s.bestandNr < 0 || !isGeheel(s.volgend) || s.volgend < 1 || !profielGeldig(s.profiel) || !hlc0(s.laatsteEigen) || !hlc0(s.gezien) || !isGeheel(s.correctie) || !isTekst(s.venster)) return niets;
      staat = {}; for (const n of AR_STAAT) staat[n] = s[n];
      staat.wijzerNr = heeftEigen(s, 'wijzerNr') ? s.wijzerNr : 0; staat.wijzerEtag = heeftEigen(s, 'wijzerEtag') ? s.wijzerEtag : ''; staat.gestopt = heeftEigen(s, 'gestopt') ? s.gestopt : 0; staat.gestoptReden = heeftEigen(s, 'gestoptReden') ? s.gestoptReden : ''; { const l0 = bfLeeg(); for (const n of BF_NAMEN) staat[n] = heeftEigen(s, n) ? s[n] : l0[n]; /* BO1: eigenOud en ruimTot blijven staan zoals ze zijn; wie ze leest beslist */ }
    }
    // de staat is eerst nagekeken (versie 6.35); nu het kenmerk van het venster: een niet-lege tekst, anders gebruik
    if (keuze.lezen !== true && !(isTekst(keuze.venster) && keuze.venster !== '')) throw fout('gebruik', 'toestelLaad: overnemen zonder kenmerk van het venster');
    const paren = x => Array.isArray(x) && x.every(p => Array.isArray(p) && p.length === 2);
    if (!paren(inhoud.stukken) || !paren(inhoud.laag) || !paren(inhoud.wachtrij) || !paren(inhoud.gelezen) || !Array.isArray(inhoud.apart)) throw fout('gebruik', 'toestelLaad: de inhoud heeft niet de vorm van AR1');
    const apart = [], weg = [];
    // de stukken, oplopend op hash (als tekst)
    const stand = new Map(), plek = new Map(), laagIds = new Set(), dubbel = new Set(); // BA3 (6.83): de plek van elk record uit het vak stukken, de laag-ids en de dubbele stukken
    for (const [hash, tekst] of inhoud.stukken.slice().sort((a, b) => opTekst(String(a[0]), String(b[0])))) {
      const l = stukLees(tekst);
      if (l.reden !== '') { apart.push(['stuk:' + hash, { reden: l.reden, ruw: tekst }]); weg.push(['stukken', hash]); continue; }
      if (l.kapot.length > 0) apart.push(['stuk:' + hash, { reden: 'records', kapot: l.kapot }]);
      // staat een id in twee stukken, dan telt het stuk met de laagste naam; het latere stuk is een dubbel stuk
      for (const vorm of l.vormen) if (!stand.has(vorm.id)) { stand.set(vorm.id, recordUitVorm(vorm)); plek.set(vorm.id, hash); } else if (plek.has(vorm.id)) dubbel.add(hash);
    }
    // de laag, in de gegeven volgorde
    for (const [sleutel, ruw] of inhoud.laag) {
      const m = recordMaak(ruw);
      if (m.goed && m.vorm.id === sleutel) { stand.set(sleutel, recordUitVorm(m.vorm)); laagIds.add(sleutel); continue; }
      // het kapotte record blijft in de laag staan (niet weggehaald); het id is uit de stand weg (besluit 25-3)
      apart.push(['laag:' + sleutel, { reden: m.goed ? 'sleutel' : m.reden, ruw }]); stand.delete(sleutel);
    }
    // het verzegelde bestand
    let verzegeld = null;
    if (inhoud.verzegeld !== null && inhoud.verzegeld !== undefined) {
      if (arVerzegeldLees(inhoud.verzegeld, staat) !== null) verzegeld = { nr: inhoud.verzegeld.nr, tekst: inhoud.verzegeld.tekst, sleutels: inhoud.verzegeld.sleutels };
      else { apart.push(['verzegeld:' + staat.bestandNr, inhoud.verzegeld]); weg.push(['verzegeld', 'bestand']); }
    }
    // de wachtrij: de paren oplopend op sleutel als getal; een sleutel die geen getal is achteraan, in de gegeven volgorde
    const isNr = k => typeof k === 'number' && !Number.isNaN(k);
    const gesorteerd = inhoud.wachtrij.filter(p => isNr(p[0])).sort((a, b) => a[0] - b[0]).concat(inhoud.wachtrij.filter(p => !isNr(p[0])));
    // het eerste paar waarvan de regel geen gewoon object is of een ander nr heeft dan zijn sleutel, gaat met alles erna
    // apart (reden sleutel); de paren daarvoor gaan door wachtrijLees
    let vanaf = gesorteerd.findIndex(p => { try { return !isGewoonObject(p[1]) || p[1].nr !== p[0]; } catch (e) { return true; } }), redenApart = 'sleutel';
    if (vanaf < 0) vanaf = gesorteerd.length;
    const lees = wachtrijLees(staat.profiel, { volgend: staat.volgend, regels: gesorteerd.slice(0, vanaf).map(p => p[1]) }, staat.laatsteEigen);
    let wachtrij = { volgend: staat.volgend, regels: [] };
    if (!lees.goed) { vanaf = 0; redenApart = 'vorm'; }
    else {
      wachtrij = { volgend: lees.volgend, regels: lees.regels };
      if (lees.apart !== null) { vanaf = lees.apart.plek; redenApart = lees.apart.reden; }
    }
    // één sleutel: wachtrij:<sleutel van het eerste paar dat apart gaat>, met de regels vanaf daar; die paren weg
    if (vanaf < gesorteerd.length) apart.push(['wachtrij:' + gesorteerd[vanaf][0], { reden: redenApart, ruw: gesorteerd.slice(vanaf).map(p => p[1]) }]);
    for (const p of gesorteerd.slice(vanaf)) weg.push(['wachtrij', p[0]]);
    // gelezen: een paar dat niet klopt wordt weggehaald en telt als afwezig (niet apart)
    const gelezen = new Map();
    for (const [profiel, w] of inhoud.gelezen) {
      let goed = false;
      try { goed = profielGeldig(profiel) && profiel !== staat.profiel && isGewoonObject(w) && eigenNamen(w).length === 3 && ['nr', 'tot', 'etag'].every(n => heeftEigen(w, n)) && isGeheel(w.nr) && w.nr >= 0 && isGeheel(w.tot) && w.tot >= w.nr && isTekst(w.etag); } catch (e) { goed = false; }
      if (goed) gelezen.set(profiel, { nr: w.nr, tot: w.tot, etag: w.etag }); else weg.push(['gelezen', profiel]);
    }
    const lezen = keuze.lezen === true;
    // het aantal dat apart staat: de verschillende sleutels van AR1 samen met die van dit laden
    const stond = new Set(inhoud.apart);
    const toestel = { plek, laagIds, dubbel, baas: !lezen, staat, stand, wachtrij, verzegeld, gelezen, vast: new Set(), opzijSleutels: new Set(Array.isArray(inhoud.opzij) ? inhoud.opzij : []), apartSleutels: new Set(inhoud.apart.concat(apart.map(a => a[0]))), apartAantal: new Set(inhoud.apart.concat(apart.map(a => a[0]))).size };
    if (!lezen) { toestel.staat.beurt = staat.beurt + 1; toestel.staat.venster = keuze.venster; }
    // het beeld moet te maken zijn. Versie 6.46 (AR17, de correctie die niet kan): geeft dat een fout van de soort noodrem
    // (de kern kan voor wat wacht geen sleutels maken), dan is de uitkomst die van een staat die niet klopt; een andere
    // fout van de kern gaat ongewijzigd door
    // Versie 6.47: het toestel repareert zijn correctie zelf: bij een noodrem wordt staat.correctie 0 en wordt het beeld
    // opnieuw opgebouwd; lukt dat, dan is er gewoon een toestel en zet de opdracht van het laden ook staat.correctie;
    // geeft het ook met 0 een noodrem, dan geen toestel met reden staat
    let correctieGezet = false;
    try { arBeeld(toestel); } catch (e) {
      if (!(e instanceof Error && e.soort === 'noodrem')) throw e;
      if (toestel.staat.correctie === 0) return niets;
      toestel.staat.correctie = 0; correctieGezet = true;
      try { arBeeld(toestel); } catch (e2) { if (e2 instanceof Error && e2.soort === 'noodrem') return niets; throw e2; }
    }
    apart.sort((a, b) => opTekst(a[0], b[0]));
    let schrijf = null;
    if (!lezen) {
      const zet = leeg ? AR_STAAT.map(n => ['staat', n, toestel.staat[n]]) : [['staat', 'beurt', toestel.staat.beurt], ['staat', 'venster', toestel.staat.venster]];
      if (correctieGezet && !leeg) zet.push(['staat', 'correctie', 0]);
      for (const [sleutel, waarde] of apart) if (!stond.has(sleutel)) zet.push(['apart', sleutel, waarde]); // alleen sleutels die er nog niet stonden
      schrijf = arSchrijf(toestel.staat.beurt - 1, null, zet, weg); // alleen de opdracht van het overnemen heeft venster null
    }
    arToestellen.add(toestel);
    return { toestel, reden: '', apart: diepVries(apart.map(a => [a[0], a[1]])), schrijf, correctieOm: correctieGezet };
  });
}
function toestelTik(toestel, verzoek) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelTik');
    if (!isGewoonObject(verzoek)) throw fout('gebruik', 'toestelTik: geen verzoek');
    const s = toestel.staat;
    let u = wachtrijErbij(s.profiel, toestel.wachtrij, { handelingen: verzoek.handelingen, klok: verzoek.klok, gezien: s.gezien }, { correctie: s.correctie, laatsteEigen: s.laatsteEigen });
    // versie 6.47 (AR17, de correctie die niet kan): een noodrem met oorzaak klok terwijl de correctie niet 0 is: de tik
    // opnieuw met correctie 0; lukt dat, dan telt de tik en wordt staat.correctie 0 in dezelfde opdracht; anders blijft
    // de eerste fout staan en verandert er niets
    let correctieNul = false;
    if (u.fout === 'noodrem' && u.oorzaak === 'klok' && s.correctie !== 0) {
      const u2 = wachtrijErbij(s.profiel, toestel.wachtrij, { handelingen: verzoek.handelingen, klok: verzoek.klok, gezien: s.gezien }, { correctie: 0, laatsteEigen: s.laatsteEigen });
      if (!u2.fout) { u = u2; correctieNul = true; }
    }
    if (u.fout) throw fout(u.fout, 'toestelTik: wachtrijErbij geeft een fout', u.oorzaak);
    if (correctieNul) s.correctie = 0;
    const nieuw = u.ruw.regels.slice(toestel.wachtrij.regels.length);
    toestel.wachtrij = u.ruw; s.volgend = u.ruw.volgend;
    return { schrijf: arSchrijf(s.beurt, s.venster, nieuw.map(r => ['wachtrij', r.nr, r]).concat([['staat', 'volgend', s.volgend]], correctieNul ? [['staat', 'correctie', 0]] : []), []), correctieOm: correctieNul };
  });
}
function toestelSamenstel(toestel, tijdOneDrive) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelSamenstel');
    const s = toestel.staat;
    // versie 6.42: is er gestopt, dan geen bestand, ook als er een verzegeld bestand staat
    if (s.gestopt > 0) return { bestand: null, reden: 'gestopt', schrijf: null };
    if (toestel.verzegeld !== null) return { bestand: diepVries({ nr: toestel.verzegeld.nr, tekst: toestel.verzegeld.tekst, sleutels: toestel.verzegeld.sleutels }), reden: '', schrijf: null };
    if (toestel.apartAantal > 0) return { bestand: null, reden: 'apart', schrijf: null };
    if (toestel.wachtrij.regels.length === 0) return { bestand: null, reden: '', schrijf: null };
    const u = wachtrijSamenstel(s.profiel, toestel.wachtrij, { correctie: s.correctie, laatsteEigen: s.laatsteEigen, tijdOneDrive });
    if (u.fout) throw fout(u.fout, 'toestelSamenstel: wachtrijSamenstel geeft een fout', u.oorzaak);
    // versie 6.39: de tekst is { f, rv, p, nr, hs }: het bestand van AQ5 met zijn eigen nr erin, in deze volgorde
    const bestand = { nr: s.bestandNr + 1, tekst: JSON.stringify({ f: u.bestand.f, rv: u.bestand.rv, p: u.bestand.p, nr: s.bestandNr + 1, hs: u.bestand.hs }), sleutels: u.sleutels };
    // de wachtrij: weg elk nr dat niet in de rest staat; zet elke regel van de rest die anders is dan hij was (als tekst)
    const was = new Map(toestel.wachtrij.regels.map(r => [r.nr, JSON.stringify(r)])), blijft = new Set(u.rest.regels.map(r => r.nr));
    const zet = [['staat', 'laatsteEigen', u.laatsteEigen], ['staat', 'bestandNr', bestand.nr], ['verzegeld', 'bestand', bestand]];
    for (const r of u.rest.regels) if (was.get(r.nr) !== JSON.stringify(r)) zet.push(['wachtrij', r.nr, r]);
    const weg = toestel.wachtrij.regels.filter(r => !blijft.has(r.nr)).map(r => ['wachtrij', r.nr]);
    s.laatsteEigen = u.laatsteEigen; s.bestandNr = bestand.nr; toestel.verzegeld = bestand; toestel.wachtrij = { volgend: u.rest.volgend, regels: u.rest.regels };
    return { bestand: diepVries(bestand), reden: '', schrijf: arSchrijf(s.beurt, s.venster, zet, weg) };
  });
}
// de handelingen als ronde de stand in; geeft de ids waarvan het record anders is geworden, oplopend
function arRonde(stand, geldigen) {
  const voor = new Map();
  const raak = id => { if (!voor.has(id)) voor.set(id, stand.has(id) ? JSON.stringify(vormVan(stand.get(id))) : null); };
  for (const g of geldigen) { if (g.a === 'volgorde') for (const id of g.ids) raak(id); else raak(g.id); pasToe(stand, g); }
  return [...voor.keys()].filter(id => stand.has(id) && JSON.stringify(vormVan(stand.get(id))) !== voor.get(id)).sort(opTekst);
}
function toestelBevestigd(toestel) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelBevestigd');
    if (toestel.verzegeld === null) throw fout('gebruik', 'toestelBevestigd: er staat geen verzegeld bestand');
    const gewijzigd = arRonde(toestel.stand, leesBestand(JSON.parse(toestel.verzegeld.tekst)).geldig);
    toestel.verzegeld = null;
    for (const id of gewijzigd) toestel.laagIds.add(id);
    return { schrijf: arSchrijf(toestel.staat.beurt, toestel.staat.venster, gewijzigd.map(id => ['laag', id, vormVan(toestel.stand.get(id))]), [['verzegeld', 'bestand']]) };
  });
}
// AR8 (versie 6.35): wat er van OneDrive kwam toepassen. binnen is { wijzers, bestanden }.
const AR_DAG = 86400000;
function toestelOpgehaald(toestel, binnen) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelOpgehaald');
    // RAAD 280: binnen, wijzers of bestanden zonder de vorm (geen gewoon object, geen rij, een element dat geen gewoon
    // object is) is een fout van de schil: gebruik
    if (!isGewoonObject(binnen) || !Array.isArray(binnen.wijzers) || !Array.isArray(binnen.bestanden) || !binnen.wijzers.every(isGewoonObject) || !binnen.bestanden.every(isGewoonObject)) throw fout('gebruik', 'toestelOpgehaald: binnen heeft niet de vorm van AR8');
    const s = toestel.staat, telt = p => profielGeldig(p) && p !== s.profiel;
    const plekBegin = arPlek(toestel); // BG8 (6.93)
    // BQ1 (7.23): gat: de bestanden die in deze aanroep de reden ontbreekt krijgen terwijl er voor de aanroep een vergelijking
    // openstond en het nr niet hoger is dan het nr van dat profiel in haar snede (in de volgorde van gemeld)
    const snedeBegin = plekBegin !== 'geen' ? new Map(bgSnede(s.basisSnede)) : null;
    const gemeld = [], nieuw = new Map(); // nieuw: profiel -> { nr, tot, etag } zoals het wordt
    const van = p => { if (!nieuw.has(p)) { const g = toestel.gelezen.get(p); nieuw.set(p, g ? { nr: g.nr, tot: g.tot, etag: g.etag } : { nr: 0, tot: 0, etag: '' }); } return nieuw.get(p); };
    // de wijzers, in de gegeven volgorde (RAAD 281: een etag die geen tekst is: de wijzer klopt niet)
    // versie 6.41 (AR15), de eigen wijzer: klopt hij niet: gemeld met reden wijzer en verder niets; noemt hij een nr boven
    // bestandNr: staat.gestopt wordt dat nr (als er nog niet gestopt is) en { profiel, nr, reden: 'teller' } wordt gemeld
    // (RAAD 287: gemeld wordt er ook als er al gestopt was); anders worden wijzerEtag en wijzerNr die van de wijzer (ook
    // als het nr lager is dan wat er stond). Meer eigen wijzers gaan in volgorde. Niets in gelezen.
    const eigenNu = { wijzerNr: s.wijzerNr, wijzerEtag: s.wijzerEtag, gestopt: s.gestopt, gestoptReden: s.gestoptReden, wijzerB: s.wijzerB, wijzerC: s.wijzerC, basisGezien: s.basisGezien, basisAnderC: s.basisAnderC };
    const uitRuw = (ruw, n) => bfGetal(heeftEigen(ruw, n) ? ruw[n] : 0), eigenOudNu = boEigenOud(s.eigenOud);
    for (const w of binnen.wijzers) {
      if (!profielGeldig(w.profiel)) continue;
      const klopt = isGewoonObject(w.ruw) && heeftEigen(w.ruw, 'nr') && isGeheel(w.ruw.nr) && w.ruw.nr >= 0 && isTekst(w.etag);
      if (!klopt) { gemeld.push({ profiel: w.profiel, nr: 0, reden: 'wijzer' }); continue; }
      if (w.profiel === s.profiel) {
        if (w.ruw.nr > s.bestandNr) { if (eigenNu.gestopt === 0) { eigenNu.gestopt = w.ruw.nr; eigenNu.gestoptReden = 'teller'; } gemeld.push({ profiel: w.profiel, nr: w.ruw.nr, reden: 'teller' }); }
        else { eigenNu.wijzerEtag = w.etag; eigenNu.wijzerNr = w.ruw.nr; eigenNu.wijzerB = uitRuw(w.ruw, 'b'); eigenNu.wijzerC = uitRuw(w.ruw, 'c'); } // BF5 (6.92): precies wanneer het nr wordt overgenomen, ook als er al gestopt was
        continue;
      }
      if (eigenOudNu === null) eigenNu.basisGezien = Math.max(eigenNu.basisGezien, uitRuw(w.ruw, 'b')); /* 7.14: eigenOud leest niet: basisAnderC verandert door geen enkele wijzer */
      else if (!eigenOudNu.includes(w.profiel)) { eigenNu.basisGezien = Math.max(eigenNu.basisGezien, uitRuw(w.ruw, 'b'));
        // BO3 (7.16) een ander moet leven: c telt alleen als dit toestel van dat profiel al een paar had met een eTag die niet leeg is
        // en anders dan die van deze wijzer. RAAD 464: het paar zoals het voor deze aanroep was (een eerdere wijzer in dezelfde aanroep telt niet)
        const had = toestel.gelezen.get(w.profiel); if (had !== undefined && isTekst(had.etag) && had.etag !== '' && had.etag !== w.etag) eigenNu.basisAnderC = Math.max(eigenNu.basisAnderC, uitRuw(w.ruw, 'c')); } // BF6; BO3 (7.13): de wijzer van een vroegere eigen id telt niet als een ander
      const g = van(w.profiel); g.tot = Math.max(w.ruw.nr, g.nr); g.etag = w.etag; // de laatste wijzer telt (versie 6.38): tot mag zakken, nooit onder nr
    }
    // de bestanden, per profiel oplopend, aaneengesloten vanaf het eerste nr na gelezen
    const perProfiel = new Map();
    for (const b of binnen.bestanden) { if (!telt(b.profiel) || !isGeheel(b.nr)) continue; if (!perProfiel.has(b.profiel)) perProfiel.set(b.profiel, new Map()); const m = perProfiel.get(b.profiel); if (!m.has(b.nr)) m.set(b.nr, b); } // RAAD 282: twee keer hetzelfde nr: de eerste
    const geldigen = [], vastNu = new Map(), nrVoor = new Map(); // vastNu: profiel -> stopte dit profiel op een bestand?
    for (const profiel of [...perProfiel.keys()].sort(opTekst)) {
      vastNu.set(profiel, false); nrVoor.set(profiel, van(profiel).nr);
      const m = perProfiel.get(profiel), g = van(profiel), hoogste = Math.max(...m.keys());
      for (let nr = g.nr + 1; ; nr++) {
        const b = m.get(nr);
        // RAAD 283: "het volgende nr is er niet" wordt alleen gemeld als er voor dit profiel wel een hoger nr binnenkwam
        // (een gat); houdt de rij gewoon op, dan is er niets te melden
        if (b === undefined) { if (nr < hoogste) { gemeld.push({ profiel, nr, reden: 'ontbreekt' }); vastNu.set(profiel, true); } break; }
        let reden = '', l = null;
        if (b.bestand === null || b.bestand === undefined) reden = 'ontbreekt';
        else if (b.hashKlopt !== true) reden = 'hash';
        else {
          l = leesBestand(b.bestand);
          if (!l.toepasbaar) reden = l.reden === 'kop' ? 'vorm' : 'bijwerken';
          else if (b.bestand.p !== profiel) reden = 'profiel';
          // versie 6.36: het bestand heeft geen eigen nr of een ander: een logbestand op OneDrive draagt altijd zijn nr
          else if (!heeftEigen(b.bestand, 'nr') || b.bestand.nr !== nr) reden = 'nr';
          // versie 6.38: gemaakt is verplicht: geen eindig getal is ook reden klok
          else if (!(typeof b.gemaakt === 'number' && Number.isFinite(b.gemaakt)) || l.geldig.some(x => x.hlc > b.gemaakt + AR_DAG)) reden = 'klok';
        }
        if (reden !== '') { gemeld.push({ profiel, nr, reden }); vastNu.set(profiel, true); break; }
        for (const x of l.geldig) geldigen.push(x);
        g.nr = nr; if (g.tot < nr) g.tot = nr;
      }
    }
    // tot hier is het toestel niet veranderd; nu de ronde de stand in en gelezen bijwerken
    const gewijzigd = arRonde(toestel.stand, geldigen), hoogsteHlc = Math.max(s.gezien, ...geldigen.map(x => x.hlc));
    const zet = gewijzigd.map(id => ['laag', id, vormVan(toestel.stand.get(id))]);
    for (const id of gewijzigd) toestel.laagIds.add(id);
    if (hoogsteHlc > s.gezien) { s.gezien = hoogsteHlc; zet.push(['staat', 'gezien', hoogsteHlc]); }
    for (const n of ['wijzerNr', 'wijzerEtag', 'gestopt', 'gestoptReden', 'wijzerB', 'wijzerC', 'basisGezien', 'basisAnderC']) if (eigenNu[n] !== s[n]) { s[n] = eigenNu[n]; zet.push(['staat', n, s[n]]); }
    let nrOmhoog = false;
    for (const [profiel, g] of nieuw) { const was = toestel.gelezen.get(profiel); if (g.nr > (was ? was.nr : 0)) nrOmhoog = true; if (!was || was.nr !== g.nr || was.tot !== g.tot || was.etag !== g.etag) { toestel.gelezen.set(profiel, g); zet.push(['gelezen', profiel, { nr: g.nr, tot: g.tot, etag: g.etag }]); } }
    // BG8: hier of voorbij aan het begin: basisSnede leeg; lezen aan het begin en nog steeds lezen zonder dat een nr omhoog ging: ook
    if (s.basisSnede !== '' && (plekBegin === 'hier' || plekBegin === 'voorbij' || (plekBegin === 'lezen' && !nrOmhoog))) { s.basisSnede = ''; zet.push(['staat', 'basisSnede', '']); }
    // AR12, een profiel dat vastzit (versie 6.38): vanaf een toestelOpgehaald waarin van dat profiel een bestand zat en
    // het op een bestand stopte; niet meer na de eerste waarin gelezen van dat profiel vooruitging en het nergens op
    // stopte; anders blijft het zoals het was. Alleen in het geheugen (na laden vergeten).
    for (const [profiel, vast] of vastNu) { if (vast) toestel.vast.add(profiel); else if (nieuw.get(profiel).nr > nrVoor.get(profiel)) toestel.vast.delete(profiel); }
    gemeld.sort((a, b) => opTekst(a.profiel, b.profiel) || a.nr - b.nr);
    // RAAD 471: ook de reden ontbreekt van een nr dat niet bij de aanlevering zat (terwijl er een hoger nr bij zat) telt
    const gat = snedeBegin === null ? [] : gemeld.filter(g => g.reden === 'ontbreekt' && g.nr >= 1 && g.nr <= (snedeBegin.get(g.profiel) || 0)).map(g => ({ profiel: g.profiel, nr: g.nr }));
    return diepVries({ schrijf: arSchrijf(s.beurt, s.venster, zet, []), gemeld, gat });
  });
}
// AR12: wat er deze ronde van OneDrive gelezen moet worden; verandert niets
function toestelOphaalPlan(toestel, lijst, wijzers) {
  return alsUitkomst(() => {
    if (!arToestellen.has(toestel)) throw fout('gebruik', 'toestelOphaalPlan: geen toestel van deze laag');
    if (!Array.isArray(lijst) || !Array.isArray(wijzers)) throw fout('gebruik', 'toestelOphaalPlan: de lijst of de wijzers zijn geen rij');
    const eigen = toestel.staat.profiel, etagVan = new Map();
    for (const e of lijst) { // alleen <profiel>.json met een geldig profiel dat niet het eigen is; elk profiel één keer (de eerste)
      if (!isGewoonObject(e) || !isTekst(e.naam) || !e.naam.endsWith('.json')) continue;
      const p = e.naam.slice(0, -5);
      if (profielGeldig(p) && !etagVan.has(p)) etagVan.set(p, e.etag);
    }
    // versie 6.41: het eigen profiel telt alleen voor wijzers: lezen als zijn eTag in de lijst anders is dan
    // staat.wijzerEtag en hij niet met die eTag in wijzers zit; nooit eigen bestanden
    const lees = [], bestanden = [];
    if (etagVan.has(eigen)) { const etag = etagVan.get(eigen); etagVan.delete(eigen); if (etag !== toestel.staat.wijzerEtag && !wijzers.some(w => isGewoonObject(w) && w.profiel === eigen && w.etag === etag)) lees.push(eigen); }
    const profielen = [...etagVan.keys()].sort(opTekst);
    const wKlopt = w => isGewoonObject(w) && isGewoonObject(w.ruw) && heeftEigen(w.ruw, 'nr') && isGeheel(w.ruw.nr) && w.ruw.nr >= 0 && isTekst(w.etag);
    for (const p of profielen) {
      const g = toestel.gelezen.get(p), etag = etagVan.get(p);
      if ((g === undefined || g.etag !== etag) && !wijzers.some(w => isGewoonObject(w) && w.profiel === p && w.etag === etag)) lees.push(p);
    }
    // BG7 (6.94): de tussenstop geldt alleen op de plek lezen: geen bestand boven wat de snede voor dat profiel wil. Levert
    // dat geen enkel bestand op terwijl het plan ook geen wijzers te lezen noemt, dan zijn de bestanden die van AR12
    const bestandenVoor = stop => { const uit = [];
      for (const p of profielen) {
        const g = toestel.gelezen.get(p) || { nr: 0, tot: 0 };
        let doel = g.tot, laatste = null;
        for (const w of wijzers) if (isGewoonObject(w) && w.profiel === p) laatste = w; // van twee wijzers van hetzelfde profiel geldt de laatste
        // klopt de (laatste) wijzer van dat profiel in wijzers, dan is het doel het hoogste van zijn nr en het nr van gelezen
        if (laatste !== null && wKlopt(laatste)) doel = Math.max(laatste.ruw.nr, g.nr);
        if (stop !== null) doel = Math.min(doel, stop.get(p) || 0);
        // een profiel dat vastzit: alleen het ene bestand na gelezen, en ook dat niet als het boven het doel ligt
        if (toestel.vast.has(p)) { if (g.nr + 1 <= doel && uit.length < 200) uit.push({ profiel: p, nr: g.nr + 1 }); continue; }
        for (let nr = g.nr + 1; nr <= doel && uit.length < 200; nr++) uit.push({ profiel: p, nr });
      }
      return uit; };
    const stop = arPlek(toestel) === 'lezen' ? new Map(bgSnede(toestel.staat.basisSnede)) : null;
    let gekozen = bestandenVoor(stop);
    if (stop !== null && gekozen.length === 0 && lees.length === 0) gekozen = bestandenVoor(null);
    for (const e of gekozen) bestanden.push(e);
    lees.sort(opTekst);
    // BG6 (6.93): kop: het hoogste van basisGezien en het b van elke deze ronde gelezen wijzer van een ander profiel waarvan
    // het nr klopt, als dat hoger is dan basisNr en hoger dan basisAfgewezen; anders 0
    let kop = toestel.staat.basisGezien;
    for (const w of wijzers) if (wKlopt(w) && profielGeldig(w.profiel) && w.profiel !== eigen) kop = Math.max(kop, bfGetal(heeftEigen(w.ruw, 'b') ? w.ruw.b : 0));
    if (!(kop > toestel.staat.basisNr && kop > toestel.staat.basisAfgewezen)) kop = 0;
    // BM1 (7.06): achter: wat dit toestel in totaal nog niet las (de tussenstop, de grens van 200 en vastzitten tellen niet);
    // start: de plek is lezen, achter is hoger dan 300 en rest (wat er na een begin vanaf die basis nog te lezen is) is 300 of lager.
    // tot van een profiel: het nr van de (laatste) wijzer van deze ronde als die klopt, anders de onthouden tot (zonder paar: 0)
    const snedeOpen = arPlek(toestel) === 'lezen' ? new Map(bgSnede(toestel.staat.basisSnede)) : null;
    let achter = 0, rest = 0;
    for (const p of profielen) {
      const g = toestel.gelezen.get(p) || { nr: 0, tot: 0 };
      let tot = g.tot, laatste = null;
      for (const w of wijzers) if (isGewoonObject(w) && w.profiel === p) laatste = w;
      if (laatste !== null && wKlopt(laatste)) tot = laatste.ruw.nr;
      achter += Math.max(0, tot - g.nr);
      if (snedeOpen !== null) rest += Math.max(0, tot - (snedeOpen.get(p) || 0)); // 7.07: het gelezen nr en het eigen profiel tellen niet apart (op lezen heeft het toestel van geen profiel meer dan de snede)
    }
    const start = snedeOpen !== null && achter > 300 && rest <= 300;
    return diepVries({ wijzers: lees, bestanden, kop, achter, start });
  });
}
function toestelVakken() { return Object.freeze(AR_VAKKEN.slice()); }
// AR13 (versie 6.39): wat de volgende stap naar OneDrive is; verandert niets; alleen de baas
function toestelVerstuurPlan(toestel, nu) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelVerstuurPlan');
    if (!isGewoonObject(nu) || !isGeheel(nu.klok) || nu.klok < 0) throw fout('gebruik', 'toestelVerstuurPlan: geen klok');
    // versie 6.59: de tekst van de eigen wijzer is {"nr":<nr>,"t":<klok>} met de klok van deze aanroep: zo is de tekst bij
    // elke schrijfactie anders en zet OneDrive er altijd een nieuw tijdstip bij; lezers kijken alleen naar nr
    const s = toestel.staat, teller = nr => '{"nr":' + nr + ',"t":' + nu.klok + ',"b":' + s.basisNr + ',"c":' + s.basisBevestigd + '}'; // BF2 (6.91): b en c erbij
    // versie 6.40: het bevestigde nr is bestandNr, of bestandNr - 1 als het verzegelde bestand met dat nr apart staat
    const bevestigd = toestel.apartSleutels.has('verzegeld:' + s.bestandNr) ? s.bestandNr - 1 : s.bestandNr;
    // versie 6.43: gestopt: het verzegelde bestand eerst onder de oude id proberen bij reden teller (zonder teller en
    // etag: er gaat geen wijzer mee); anders de stap nieuweId met vanaf = het bevestigde nr (stap 3) plus 1
    if (s.gestopt > 0) {
      const reden = s.gestoptReden === 'teller' ? 'teller' : 'ander';
      if (toestel.verzegeld !== null && reden === 'teller') return Object.freeze({ stap: 'bestand', nr: toestel.verzegeld.nr, tekst: toestel.verzegeld.tekst });
      // het bevestigde nr is hier bestandNr, of één lager als er een verzegeld bestand staat of dat apart ging; nooit onder 0
      return Object.freeze({ stap: 'nieuweId', reden, nr: s.gestopt, oud: s.profiel, vanaf: Math.max(0, toestel.verzegeld !== null ? s.bestandNr - 1 : bevestigd) + 1 });
    }
    if (toestel.verzegeld !== null) return Object.freeze({ stap: 'bestand', nr: toestel.verzegeld.nr, tekst: toestel.verzegeld.tekst, teller: teller(toestel.verzegeld.nr), etag: s.wijzerEtag });
    // versie 6.45, stap 2b: er staat iets apart: de schil herstelt vanzelf (AR17); de stap gestopt bestaat niet meer
    if (toestel.apartAantal > 0) return Object.freeze({ stap: 'herstel' });
    if (s.wijzerNr < bevestigd || s.wijzerB < s.basisNr || s.wijzerC < s.basisBevestigd) return Object.freeze({ stap: 'teller', nr: bevestigd, tekst: teller(bevestigd), etag: s.wijzerEtag });
    if (toestel.wachtrij.regels.length === 0) return Object.freeze({ stap: 'niets' });
    if (nu.vers !== true) return Object.freeze({ stap: 'teller', nr: bevestigd, tekst: teller(bevestigd), etag: s.wijzerEtag });
    return Object.freeze({ stap: 'samenstel', tijdOneDrive: nu.klok + s.correctie });
  });
}
// AR14 (versie 6.39): een antwoord van OneDrive verwerken; alleen de baas
function toestelVerstuurd(toestel, antwoord) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelVerstuurd');
    // versie 6.44: profiel (de id waaronder het verzoek ging; een tekst) hoort erbij, anders gebruik
    if (!isGewoonObject(antwoord) || (antwoord.soort !== 'bestand' && antwoord.soort !== 'teller') || !isTekst(antwoord.profiel)) throw fout('gebruik', 'toestelVerstuurd: geen antwoord');
    const s = toestel.staat, uitkomst = antwoord.uitkomst, nat = x => isGeheel(x) && x >= 0, tijd = x => nat(x) && x <= HLC_MAX;
    // versie 6.43: een antwoord met een profiel dat niet het profiel van het toestel is (een verzoek van vóór de nieuwe id)
    // verandert niets, na de toets op de vorm (RAAD 298: de vorm is hier soort, uitkomst en bij een bestand het nr; nr en
    // etag van gezet en de etag van gewijzigd worden bij een ander profiel niet meer nagekeken)
    const anderProfiel = antwoord.profiel !== s.profiel;
    // de meting (versie 6.40): alleen bij gemaakt of gezet, met een tijdOneDrive en een klok die veilige gehele getallen
    // van 0 tot en met de hoogste hlc zijn; en hij telt ook niet als de kern met de nieuwe correctie de sleutels van wat
    // wacht niet kan maken. Dat wordt hier eerst geprobeerd, vóór er iets verandert: er wordt nooit gegooid om de meting.
    let meting = (uitkomst === 'gemaakt' || uitkomst === 'gezet') && tijd(antwoord.tijdOneDrive) && tijd(antwoord.klok) ? antwoord.tijdOneDrive - antwoord.klok : null;
    // AR18 (versie 6.45): eerst krijgt elke regel met een klok boven de klok van het antwoord die klok (opnieuw gelezen met
    // wachtrijLees); daarna wordt de meting geprobeerd op die wachtrij. Telt de meting, dan worden de veranderde regels
    // gezet in dezelfde opdracht; anders verandert er niets aan de regels. RAAD 300: lezen de regels met de lagere klok
    // niet, dan wordt de meting geprobeerd op de wachtrij zoals hij was.
    // Lezen de regels met de lagere klok niet, dan telt de meting niet en verandert er niets. De proef "kan de kern de
    // sleutels maken" is vervallen (na AR18 komt geen sleutel boven de tijd van OneDrive uit).
    let wachtrijNa = toestel.wachtrij; const regelZet = [];
    if (meting !== null && toestel.wachtrij.regels.some(r => r.klok > antwoord.klok)) {
      const regels = toestel.wachtrij.regels.map(r => r.klok > antwoord.klok ? Object.assign({}, r, { klok: antwoord.klok }) : r);
      let l = null; try { l = wachtrijLees(s.profiel, { volgend: toestel.wachtrij.volgend, regels }, s.laatsteEigen); } catch (e) { l = null; }
      if (l !== null && l.goed && l.apart === null && l.regels.length === regels.length) { wachtrijNa = { volgend: l.volgend, regels: l.regels }; l.regels.forEach((r, k) => { if (JSON.stringify(r) !== JSON.stringify(toestel.wachtrij.regels[k])) regelZet.push(['wachtrij', r.nr, r]); }); }
      else meting = null;
    }
    // AR14 (bijgewerkt): kan de kern met de nieuwe correctie geen sleutels maken voor wat dan wacht (regels met dezelfde
    // klok krijgen opvolgende sleutels en kunnen net boven de hoogste hlc uitkomen), dan telt de meting ook niet
    if (meting !== null && wachtrijHandelingen(s.profiel, wachtrijNa, { correctie: meting, laatsteEigen: s.laatsteEigen }).fout) meting = null;
    // metCorrectie zet de correctie (als hij verandert) en de regels van AR18 in de opdracht en in het geheugen
    const metCorrectie = zet => { if (meting === null) return; if (meting !== s.correctie) { zet.push(['staat', 'correctie', meting]); s.correctie = meting; } for (const e of regelZet) zet.push(e); toestel.wachtrij = wachtrijNa; };
    if (antwoord.soort === 'bestand') {
      if (!isGeheel(antwoord.nr) || !['gemaakt', 'gelijk', 'anders', 'mislukt'].includes(uitkomst)) throw fout('gebruik', 'toestelVerstuurd: het antwoord op een bestand klopt niet');
      if (anderProfiel) return Object.freeze({ schrijf: null });
      if (toestel.verzegeld === null || toestel.verzegeld.nr !== antwoord.nr || uitkomst === 'mislukt') return Object.freeze({ schrijf: null }); // een laat of dubbel antwoord, of mislukt
      // BR6 (7.28): gestopt met reden teller en gemaakt: de wijzer noemde dit nr al, dus het stond er en is opgeruimd: als anders.
      // RAAD 478: ook de meting van dat antwoord telt dan niet, zoals bij anders
      if (uitkomst === 'anders' || (uitkomst === 'gemaakt' && s.gestopt > 0 && s.gestoptReden === 'teller')) { // versie 6.43: gestopt op het nr en gestoptReden op ander, ook als er al gestopt was (het bestand dat klaarstaat is dan zeker niet gepubliceerd)
        const zetA = []; if (s.gestopt !== antwoord.nr) { s.gestopt = antwoord.nr; zetA.push(['staat', 'gestopt', s.gestopt]); } if (s.gestoptReden !== 'ander') { s.gestoptReden = 'ander'; zetA.push(['staat', 'gestoptReden', 'ander']); }
        return Object.freeze({ schrijf: arSchrijf(s.beurt, s.venster, zetA, []) }); }
      // gemaakt en gelijk: wat toestelBevestigd doet; bij gemaakt met de meting, in dezelfde opdracht
      const zet = []; metCorrectie(zet);
      const gewijzigd = arRonde(toestel.stand, leesBestand(JSON.parse(toestel.verzegeld.tekst)).geldig);
      toestel.verzegeld = null;
      for (const id of gewijzigd) { zet.push(['laag', id, vormVan(toestel.stand.get(id))]); toestel.laagIds.add(id); }
      return Object.freeze({ schrijf: arSchrijf(s.beurt, s.venster, zet, [['verzegeld', 'bestand']]) });
    }
    if (uitkomst !== 'gezet' && uitkomst !== 'gewijzigd' && uitkomst !== 'mislukt') throw fout('gebruik', 'toestelVerstuurd: het antwoord op een teller klopt niet');
    if (anderProfiel) return Object.freeze({ schrijf: null });
    if (uitkomst === 'mislukt') return Object.freeze({ schrijf: null });
    if (uitkomst === 'gewijzigd') {
      // versie 6.41 (AR15): de voorwaarde hield niet. Noemt ruw een nr boven bestandNr: gestopt wordt dat nr; anders
      // wijzerEtag die eTag en wijzerNr dat nr (klopt ruw niet: alleen de eTag). Meet niet.
      if (!isTekst(antwoord.etag)) throw fout('gebruik', 'toestelVerstuurd: gewijzigd zonder etag');
      const ruw = antwoord.ruw, klopt = isGewoonObject(ruw) && heeftEigen(ruw, 'nr') && nat(ruw.nr), zetG = [];
      if (klopt && ruw.nr > s.bestandNr) { if (s.gestopt === 0) { s.gestopt = ruw.nr; s.gestoptReden = 'teller'; zetG.push(['staat', 'gestopt', s.gestopt], ['staat', 'gestoptReden', 'teller']); } } // versie 6.42: alleen als er nog niet gestopt is
      else {
        if (klopt && s.wijzerNr !== ruw.nr) { s.wijzerNr = ruw.nr; zetG.push(['staat', 'wijzerNr', s.wijzerNr]); }
        // BF5 (6.91): waar eTag en nr worden overgenomen, ook b en c; niet als er gestopt is (RAAD 414), niet als ruw niet klopt (RAAD 415)
        if (klopt) { const b = bfGetal(heeftEigen(ruw, 'b') ? ruw.b : 0), c2 = bfGetal(heeftEigen(ruw, 'c') ? ruw.c : 0); if (s.wijzerB !== b) { s.wijzerB = b; zetG.push(['staat', 'wijzerB', b]); } if (s.wijzerC !== c2) { s.wijzerC = c2; zetG.push(['staat', 'wijzerC', c2]); } }
        if (s.wijzerEtag !== antwoord.etag) { s.wijzerEtag = antwoord.etag; zetG.push(['staat', 'wijzerEtag', s.wijzerEtag]); }
      }
      return Object.freeze({ schrijf: arSchrijf(s.beurt, s.venster, zetG, []) });
    }
    if (!nat(antwoord.nr) || antwoord.nr > s.bestandNr || !isTekst(antwoord.etag)) throw fout('gebruik', 'toestelVerstuurd: nr of etag van de teller klopt niet');
    // BF4 (6.91): de tekst die geschreven is; b en c daaruit worden wijzerB en wijzerC (precies die, niet het hoogste)
    let wt = null; try { wt = isTekst(antwoord.tekst) ? JSON.parse(antwoord.tekst) : null; } catch (e) { wt = null; }
    if (!isGewoonObject(wt) || !heeftEigen(wt, 'b') || !heeftEigen(wt, 'c') || !nat(wt.b) || !nat(wt.c)) throw fout('gebruik', 'toestelVerstuurd: de tekst van de teller klopt niet');
    const zet = []; metCorrectie(zet);
    if (s.wijzerB !== wt.b) { s.wijzerB = wt.b; zet.push(['staat', 'wijzerB', wt.b]); } if (s.wijzerC !== wt.c) { s.wijzerC = wt.c; zet.push(['staat', 'wijzerC', wt.c]); }
    // versie 6.40: wijzerNr wordt het hoogste van wat er stond en het nr van het antwoord (een laat antwoord zet hem niet terug)
    if (antwoord.nr > s.wijzerNr) { s.wijzerNr = antwoord.nr; zet.push(['staat', 'wijzerNr', s.wijzerNr]); }
    if (s.wijzerEtag !== antwoord.etag) { s.wijzerEtag = antwoord.etag; zet.push(['staat', 'wijzerEtag', s.wijzerEtag]); }
    return Object.freeze({ schrijf: arSchrijf(s.beurt, s.venster, zet, []) });
  });
}
// AS (versie 6.43): verwijzingen verhuizen naar een nieuwe id. Geeft een nieuwe handeling in dezelfde ruwe vorm.
// RAAD 293: fouten als { fout, oorzaak } zoals de wachtrij- en toestelfuncties. RAAD 294: valt er in de hele handeling
// niets om te zetten, dan is de uitkomst gelijk aan de handeling (ook de volgorde in de rijen); anders wordt elke rij
// waarin iets is omgezet geordend (eerst alles zonder #, oplopend als tekst en elk één keer, dan de # in hun oude
// volgorde) en blijft een rij waarin niets is omgezet zoals hij was. RAAD 295: een rij met een element dat geen tekst
// is, is "een vt van een onverwachte soort" en blijft letterlijk.
function voortVerhuisKern(handeling, van, naar, hlcSet) {
  const los = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  const omRij = rij => {
    if (!Array.isArray(rij) || !rij.every(isTekst)) return los(rij);
    let iets = false;
    const om = rij.map(t => { if (t.startsWith('#')) return t; const i = t.indexOf('.'); if (i < 1 || t.slice(i + 1) !== van) return t; const hlc = Number(t.slice(0, i)); if (!isGeheel(hlc) || String(hlc) !== t.slice(0, i) || !hlcSet.has(hlc)) return t; iets = true; return hlc + '.' + naar; });
    if (!iets) return rij.slice();
    return [...new Set(om.filter(t => !t.startsWith('#')))].sort(opTekst).concat(om.filter(t => t.startsWith('#')));
  };
  const uit = {};
  for (const n of Object.keys(handeling)) {
    if (n !== 'vt') { uit[n] = los(handeling[n]); continue; }
    const vt = handeling.vt;
    if (handeling.a === 'zet' || handeling.a === 'noem') uit.vt = omRij(vt);
    else if (handeling.a === 'nieuw' && isGewoonObject(vt)) { uit.vt = {}; for (const veld of Object.keys(vt)) uit.vt[veld] = omRij(vt[veld]); }
    else uit.vt = los(vt);
  }
  return uit;
}
function voortVerhuis(handeling, van, naar, hlcs) {
  return alsUitkomst(() => {
    if (!isGewoonObject(handeling) || !profielGeldig(van) || !profielGeldig(naar) || !Array.isArray(hlcs) || !hlcs.every(isGeheel)) throw fout('gebruik', 'voortVerhuis: de handeling, van, naar of hlcs klopt niet');
    return voortVerhuisKern(handeling, van, naar, new Set(hlcs));
  });
}
// AR16 (versie 6.43): het toestel gaat verder onder een nieuwe id; alleen de baas. Alles wordt eerst uitgerekend en
// nagekeken; pas daarna verandert het toestel.
function toestelNieuweId(toestel, keuze) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelNieuweId');
    const s = toestel.staat, oud = s.profiel;
    if (!isGewoonObject(keuze)) throw fout('gebruik', 'toestelNieuweId: geen keuze');
    const naar = keuze.profiel, reden = s.gestoptReden === 'teller' ? 'teller' : 'ander';
    if (s.gestopt === 0) throw fout('gebruik', 'toestelNieuweId: er is niet gestopt');
    if (toestel.verzegeld !== null && reden === 'teller') throw fout('gebruik', 'toestelNieuweId: het verzegelde bestand moet eerst geprobeerd worden');
    if (!profielGeldig(naar) || naar === oud || toestel.gelezen.has(naar) || !isGeheel(keuze.hoogste) || keuze.hoogste < 0 || !isTekst(keuze.etag)) throw fout('gebruik', 'toestelNieuweId: profiel, hoogste of etag klopt niet');
    // het bevestigde nr: bestandNr, of één lager als er een verzegeld bestand staat of dat apart ging (RAAD 296: nooit onder 0)
    const bevestigd = Math.max(0, toestel.verzegeld !== null || toestel.apartSleutels.has('verzegeld:' + s.bestandNr) ? s.bestandNr - 1 : s.bestandNr);
    const gelezenOud = { nr: bevestigd, tot: Math.max(bevestigd, keuze.hoogste), etag: keuze.etag };
    // het verzegelde bestand wordt bestand 1 van de nieuwe id, met dezelfde handelingen en hlc's
    let verzegeld = null, hlcSet = new Set(), verhuisdHlcs = [];
    if (toestel.verzegeld !== null) {
      const b = JSON.parse(toestel.verzegeld.tekst); verhuisdHlcs = b.hs.map(h => h.h); hlcSet = new Set(verhuisdHlcs);
      const staart = '.' + oud;
      verzegeld = { nr: 1, tekst: JSON.stringify({ f: b.f, rv: b.rv, p: naar, nr: 1, hs: b.hs.map(h => voortVerhuisKern(h, oud, naar, hlcSet)) }),
        sleutels: toestel.verzegeld.sleutels.map(k => ({ nr: k.nr, sleutel: k.sleutel.endsWith(staart) ? k.sleutel.slice(0, -staart.length) + '.' + naar : k.sleutel })) };
      if (arVerzegeldLees(verzegeld, { bestandNr: 1, profiel: naar, laatsteEigen: s.laatsteEigen }) === null) throw fout('gebruik', 'toestelNieuweId: het hernoemde bestand leest niet als een geldig verzegeld bestand');
    }
    // de wachtrij gaat mee: voortVerhuis over elke handeling, en opnieuw lezen voor de nieuwe id
    // en gezien wordt het hoogste van wat er stond en laatsteEigen (wat het toestel onder de oude id maakte, heeft het gezien)
    const regels = toestel.wachtrij.regels.map(r => Object.assign({}, r, { gezien: Math.max(r.gezien, s.laatsteEigen), h: voortVerhuisKern(r.h, oud, naar, hlcSet) }));
    let lees; try { lees = wachtrijLees(naar, { volgend: toestel.wachtrij.volgend, regels }, s.laatsteEigen); } catch (e) { throw fout('gebruik', 'toestelNieuweId: de wachtrij leest niet onder de nieuwe id', e); }
    if (!lees.goed || lees.apart !== null || lees.regels.length !== regels.length) throw fout('gebruik', 'toestelNieuweId: de wachtrij leest niet zonder iets apart onder de nieuwe id');
    const nieuweStaat = Object.assign({}, s, { profiel: naar, bestandNr: verzegeld !== null ? 1 : 0, wijzerNr: 0, wijzerEtag: '', gestopt: 0, gestoptReden: '', gezien: Math.max(s.gezien, s.laatsteEigen), wijzerB: 0, wijzerC: 0, eigenOud: boErbij(true, s.eigenOud, oud) }); // BF9: wijzerB en wijzerC op 0; BO2 (7.15): de oude id in eigenOud
    const gelezen = new Map(toestel.gelezen); gelezen.set(oud, gelezenOud);
    const proef = { baas: true, staat: nieuweStaat, stand: toestel.stand, wachtrij: { volgend: lees.volgend, regels: lees.regels }, verzegeld, gelezen };
    try { arBeeld(proef); } catch (e) { throw fout('gebruik', 'toestelNieuweId: het beeld is onder de nieuwe id niet te maken', e); }
    // tot hier is het toestel niet veranderd
    const zet = [];
    for (const n of ['profiel', 'gezien', 'bestandNr', 'wijzerNr', 'wijzerEtag', 'gestopt', 'gestoptReden', 'wijzerB', 'wijzerC', 'eigenOud']) if (s[n] !== nieuweStaat[n]) zet.push(['staat', n, nieuweStaat[n]]);
    zet.push(['gelezen', oud, gelezenOud]);
    if (verzegeld !== null) zet.push(['verzegeld', 'bestand', verzegeld]);
    const was = new Map(toestel.wachtrij.regels.map(r => [r.nr, JSON.stringify(r)]));
    for (const r of lees.regels) if (was.get(r.nr) !== JSON.stringify(r)) zet.push(['wachtrij', r.nr, r]);
    for (const n of ['profiel', 'gezien', 'bestandNr', 'wijzerNr', 'wijzerEtag', 'gestopt', 'gestoptReden', 'wijzerB', 'wijzerC', 'eigenOud']) s[n] = nieuweStaat[n];
    toestel.gelezen = gelezen; toestel.verzegeld = verzegeld; toestel.wachtrij = proef.wachtrij; toestel.vast.delete(oud);
    // versie 6.44: verhuisd = { van, naar, hlcs }: de oude id, de nieuwe, en de hlc's van het hernoemde bestand (leeg zonder bestand)
    return diepVries({ schrijf: arSchrijf(s.beurt, s.venster, zet, []), verhuisd: { van: oud, naar, hlcs: verhuisdHlcs } });
  });
}
// BB1 (6.84): kan `nieuw` een latere stand van hetzelfde record zijn dan `oud`? '' of de eerste reden.
// Aanroep in deze referentie: twee records zoals ze in een stand staan, dus recordBewaart(standOud.get(id),
// standNieuw.get(id)); van een vorm uit een stuk (stukLees) eerst recordUitVorm(vorm). Iets anders gooit `gebruik`.
// RAAD 395: een tekstveld van `oud` zonder teksten en zonder genoemde sleutels (dat staat ook niet in de vorm van AE)
// telt als "heeft het veld niet" en vraagt dus niets van `nieuw`. RAAD 396: "een record van de kern" is hier: een object
// met een id dat een tekst is, velden en tekst als Map; de inhoud van de velden wordt niet opnieuw gekeurd.
function recordBewaart(oud, nieuw) {
  const isR = r => isRecord(r) && isTekst(r.id);
  if (!isR(oud) || !isR(nieuw)) throw fout('gebruik', 'recordBewaart: geen twee records');
  if (oud.id !== nieuw.id) return 'id';
  const namen = [...oud.velden.keys()].sort(opTekst), isVink = n => n.startsWith('vink.');
  for (const soortVeld of [false, true]) for (const naam of namen) {
    if (isVink(naam) !== soortVeld) continue;
    const o = oud.velden.get(naam), n = nieuw.velden.get(naam);
    if (!n) return 'veld';
    const c = sleutelCmp(n[1], n[2], o[1], o[2]);
    if (c === 0) { if (n[0] !== o[0] && cmpCodepunt(n[0], o[0]) <= 0) return 'waarde'; }
    else if (naam === 'soort' ? c > 0 : c < 0) return 'sleutel';
  }
  for (const naam of [...oud.tekst.keys()].sort(opTekst)) {
    const o = oud.tekst.get(naam);
    if (o.genoemd.size === 0 && [...o.teksten.values()].every(s => s.size === 0)) continue; // RAAD 395
    const n = nieuw.tekst.get(naam);
    if (!n) return 'tekst';
    for (const k of o.genoemd) if (!n.genoemd.has(k)) return 'tekst';
    for (const [k, waarden] of o.teksten) { if (n.genoemd.has(k)) continue; for (const w of waarden) if (!(n.teksten.has(k) && n.teksten.get(k).has(w))) return 'tekst'; }
  }
  return '';
}
// BA4 (6.83) en BB2 (6.84): de stand opnieuw indelen in stukken, na de controle tegen wat er stond (`staan`: een rij
// van [naam, tekst], de inhoud van het vak stukken). Geeft { schrijf, stukken, gezet, reden, bij }.
// RAAD 397: de volgorde is: alleen de baas, dan de vorm van `staan` (gebruik), dan schade, dan de controle.
// RAAD 398: een paar is een rij van twee met een naam die een tekst is; de tekst zelf wordt niet gekeurd (een geraakt
// stuk waarvan de tekst geen tekst is, leest als `vorm` en geeft dus controle bij die naam; een niet geraakt stuk
// wordt niet gelezen). RAAD 399: "de plek van een record" is de plek die het toestel van een record onthoudt.
function toestelIndeel(toestel, staan) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelIndeel');
    if (!Array.isArray(staan) || !staan.every(p => Array.isArray(p) && p.length === 2 && isTekst(p[0]))) throw fout('gebruik', 'toestelIndeel: staan is geen rij van [naam, tekst]');
    const indeling = stukkenVan(toestel.stand), nuIn = new Map(), geraakt = new Set();
    // een toestel met schade deelt niet in: er verandert niets, ook niet aan wat het toestel onthoudt
    if (toestel.apartAantal !== 0) return diepVries({ schrijf: null, stukken: indeling.length, gezet: 0, reden: 'schade', bij: '' });
    for (const [naam, ids] of indeling) for (const id of ids) nuIn.set(id, naam);
    // geraakt: een record erin is een laag-id; een record erin heeft een andere plek (ook: geen plek); het is de plek van een
    // record dat nu in een ander stuk staat; of het is een dubbel stuk
    for (const [naam, ids] of indeling) for (const id of ids) {
      if (toestel.laagIds.has(id)) geraakt.add(naam);
      const p = toestel.plek.get(id);
      if (p !== naam) { geraakt.add(naam); if (p !== undefined) geraakt.add(p); }
    }
    const metRecords = new Set(indeling.map(s => s[0]));
    for (const naam of toestel.dubbel) geraakt.add(naam);
    // BB2: de controle, vóór er iets verandert. Van twee paren met dezelfde naam telt het eerste.
    const stond = new Map(); for (const [naam, tekst] of staan) if (!stond.has(naam)) stond.set(naam, tekst);
    const weiger = bij => diepVries({ schrijf: null, stukken: indeling.length, gezet: 0, reden: 'controle', bij });
    const geraaktOp = [...geraakt].sort(opTekst);
    for (const naam of geraaktOp) {
      if (!stond.has(naam)) continue;
      const l = stukLees(stond.get(naam));
      if (l.reden !== '' || l.kapotAantal > 0) return weiger(naam);
      for (const vorm of l.vormen) if (!toestel.stand.has(vorm.id) || recordBewaart(recordUitVorm(vorm), toestel.stand.get(vorm.id)) !== '') return weiger(vorm.id);
    }
    const plekken = new Set(toestel.plek.values());
    for (const naam of geraaktOp) if (!stond.has(naam) && plekken.has(naam)) return weiger(naam);
    const zet = [], weg = [];
    for (const [naam, ids] of indeling) if (geraakt.has(naam)) zet.push(['stukken', naam, stukTekst(toestel.stand, ids)]);
    for (const naam of geraakt) if (!metRecords.has(naam)) weg.push(['stukken', naam]);
    for (const id of toestel.laagIds) weg.push(['laag', id]);
    const schrijf = arSchrijf(toestel.staat.beurt, toestel.staat.venster, zet, weg);
    // daarna: de plek van elk record van de stand is zijn stuk van nu, er zijn geen laag-ids, en andere plekken zijn vergeten
    toestel.plek = nuIn; toestel.laagIds = new Set(); toestel.dubbel = new Set();
    return diepVries({ schrijf, stukken: indeling.length, gezet: zet.length, reden: '', bij: '' });
  });
}
// ================= BC (6.85): de kop van een basis, de snede en vergelijken =================
// Aanroepen in deze referentie:
//   toestelSnede(toestel)                 bevroren rij van [profiel, nr], oplopend op profiel; mag op een toestel dat
//                                         alleen leest; iets anders dan een toestel: { fout: 'gebruik' }
//   basisKopTekst(kop)                    de tekst van een kop; een kop zonder de vorm van BC2 gooit gebruik
//   basisKopLees(tekst)                   { kop, reden }: reden '' (kop bevroren), 'vorm' of 'versie' (kop null); gooit nooit
//   basisVergelijk(kop, snede, stukken)   { uitkomst: 'overslaan' | 'anders' | 'gelijk', bij } (bevroren); gooit gebruik
//   toestelBasis(toestel, keuze)          keuze { stukken: [[naam, hash, bytes], …], vorig: null of { nr, hash, stukken } };
//                                         bevroren { kop, nr, nieuw, reden }; fouten als { fout: 'gebruik' }
const BC_HASH = /^[0-9a-f]{64}$/, BC_MAAND = /^(archief|notities)-[0-9]{4}-(0[1-9]|1[0-2])$/;
const bcHash = h => isTekst(h) && BC_HASH.test(h) && !/\n/.test(h);
function bcStukNaam(n) {
  if (!isTekst(n) || /\n/.test(n)) return false;
  if (n === 'boom' || n === 'onvolledig' || n === 'open-0') return true;
  if (n.startsWith('open-')) return isId(n.slice(5));
  return BC_MAAND.test(n);
}
const bcNr = x => isGeheel(x) && x >= 1;
function bcSnedeKlopt(s) {
  if (!Array.isArray(s)) return false;
  for (let i = 0; i < s.length; i++) {
    const e = s[i];
    if (!Array.isArray(e) || e.length !== 2 || !profielGeldig(e[0]) || !bcNr(e[1])) return false;
    if (i > 0 && !(opTekst(s[i - 1][0], e[0]) < 0)) return false;
  }
  return true;
}
// de rij stukken van een kop: [naam, hash, bytes], oplopend op naam, geen naam twee keer, minstens één
function bcStukkenKlopt(r) {
  if (!Array.isArray(r) || r.length === 0) return false;
  for (let i = 0; i < r.length; i++) {
    const e = r[i];
    if (!Array.isArray(e) || e.length !== 3 || !bcStukNaam(e[0]) || !bcHash(e[1]) || !(isGeheel(e[2]) && e[2] >= 2)) return false;
    if (i > 0 && !(opTekst(r[i - 1][0], e[0]) < 0)) return false;
  }
  return true;
}
function bcKopKlopt(kop) {
  if (!isGewoonObject(kop)) return false;
  const namen = eigenNamen(kop);
  if (namen.length !== 5 || !['f', 'nr', 'vorig', 'snede', 'stukken'].every(n => heeftEigen(kop, n))) return false;
  if (kop.f !== 1 || !bcNr(kop.nr)) return false;
  if (kop.nr === 1 ? kop.vorig !== '' : !bcHash(kop.vorig)) return false;
  return bcSnedeKlopt(kop.snede) && bcStukkenKlopt(kop.stukken);
}
function basisKopTekst(kop) {
  let goed = false; try { goed = bcKopKlopt(kop); } catch (e) { goed = false; }
  if (!goed) throw fout('gebruik', 'basisKopTekst: geen kop met de vorm van BC2');
  return JSON.stringify({ f: 1, nr: kop.nr, vorig: kop.vorig, snede: kop.snede.map(e => [e[0], e[1]]), stukken: kop.stukken.map(e => [e[0], e[1], e[2]]) });
}
function basisKopLees(tekst) {
  const geen = reden => Object.freeze({ kop: null, reden });
  try {
    if (!isTekst(tekst)) return geen('vorm');
    let x; try { x = JSON.parse(tekst); } catch (e) { return geen('vorm'); }
    if (isGewoonObject(x) && heeftEigen(x, 'f') && isGeheel(x.f) && x.f > 1) return geen('versie');
    if (!bcKopKlopt(x)) return geen('vorm');
    const kop = { f: 1, nr: x.nr, vorig: x.vorig, snede: x.snede.map(e => [e[0], e[1]]), stukken: x.stukken.map(e => [e[0], e[1], e[2]]) };
    if (basisKopTekst(kop) !== tekst) return geen('vorm');
    return Object.freeze({ kop: diepVries(kop), reden: '' });
  } catch (e) { return geen('vorm'); }
}
function basisVergelijk(kop, snede, stukken) {
  let goed = false;
  try { goed = bcKopKlopt(kop) && bcSnedeKlopt(snede) && Array.isArray(stukken) && stukken.every(e => Array.isArray(e) && e.length === 2 && isTekst(e[0]) && bcHash(e[1])) && new Set(stukken.map(e => e[0])).size === stukken.length; } catch (e) { goed = false; }
  if (!goed) throw fout('gebruik', 'basisVergelijk: kop, snede of stukken heeft niet de vorm van BC4');
  const uit = (uitkomst, bij) => Object.freeze({ uitkomst, bij });
  if (snede.length !== kop.snede.length || snede.some((e, i) => e[0] !== kop.snede[i][0] || e[1] !== kop.snede[i][1])) return uit('overslaan', '');
  const vanKop = new Map(kop.stukken.map(e => [e[0], e[1]])), eigen = new Map(stukken.map(e => [e[0], e[1]]));
  const anders = [...new Set([...vanKop.keys(), ...eigen.keys()])].filter(n => vanKop.get(n) !== eigen.get(n)).sort(opTekst);
  return anders.length ? uit('anders', anders[0]) : uit('gelijk', '');
}
// het bevestigde eigen nr (AR16): bestandNr, of één lager als er een verzegeld bestand staat of dat apart ging
function arBevestigdNr(toestel) {
  const s = toestel.staat;
  return Math.max(0, toestel.verzegeld !== null || toestel.apartSleutels.has('verzegeld:' + s.bestandNr) ? s.bestandNr - 1 : s.bestandNr);
}
function toestelSnede(toestel) {
  return alsUitkomst(() => {
    if (!arToestellen.has(toestel)) throw fout('gebruik', 'toestelSnede: geen toestel van deze laag');
    const uit = [];
    for (const [profiel, g] of toestel.gelezen) if (profiel !== toestel.staat.profiel && g.nr >= 1) uit.push([profiel, g.nr]);
    const eigen = arBevestigdNr(toestel);
    if (eigen >= 1) uit.push([toestel.staat.profiel, eigen]);
    uit.sort((a, b) => opTekst(a[0], b[0]));
    return diepVries(uit);
  });
}
// RAAD 400: de volgorde is: alleen de baas, de vorm van keuze (gebruik), schade, indelen, controle, leeg.
// 6.86: RAAD 401 is beslist (de namen van de indeling van de stand). RAAD 402: een element van keuze.stukken is een rij
// van drie met een hash en bytes van de vorm van BC2 en een naam die een tekst is (geen tekst: gebruik, RAAD 408). RAAD 403: vorig.stukken
// heeft de hele vorm van de rij stukken van BC2 (hij komt uit een kop die gelezen is). Andere eigenschappen van keuze
// of vorig worden niet gelezen.
function toestelBasis(toestel, keuze) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelBasis');
    let goed = false;
    try { goed = isGewoonObject(keuze) && Array.isArray(keuze.stukken) && keuze.stukken.every(e => Array.isArray(e) && e.length === 3 && isTekst(e[0]) && bcHash(e[1]) && isGeheel(e[2]) && e[2] >= 2)
      && (keuze.vorig === null || (isGewoonObject(keuze.vorig) && bcNr(keuze.vorig.nr) && bcHash(keuze.vorig.hash) && bcStukkenKlopt(keuze.vorig.stukken))); } catch (e) { goed = false; }
    if (!goed) throw fout('gebruik', 'toestelBasis: keuze heeft niet de vorm van BC5');
    const geen = reden => diepVries({ kop: '', nr: 0, nieuw: [], reden });
    if (toestel.apartAantal !== 0) return geen('schade');
    // 6.86: indelen ook als een record in de opslag in een ander stuk staat dan waar het volgens de indeling van de stand hoort;
    // controle tegen de namen van de indeling van de stand; leeg als de stand geen records heeft
    const indeling = stukkenVan(toestel.stand);
    if (toestel.laagIds.size !== 0 || toestel.dubbel.size !== 0 || indeling.some(([naam, ids]) => ids.some(id => toestel.plek.get(id) !== naam))) return geen('indelen');
    // 6.88: achter als het toestel van een ander profiel minder gelezen heeft dan diens wijzer belooft (nr lager dan tot)
    for (const [profiel, g] of toestel.gelezen) if (profiel !== toestel.staat.profiel && g.nr < g.tot) return geen('achter');
    const namen = keuze.stukken.map(e => e[0]), horen = new Set(indeling.map(s => s[0]));
    if (new Set(namen).size !== namen.length || namen.length !== horen.size || namen.some(n => !horen.has(n))) return geen('controle');
    if (toestel.stand.size === 0) return geen('leeg');
    const vorig = keuze.vorig, nr = vorig === null ? 1 : vorig.nr + 1;
    if (!isGeheel(nr)) throw fout('gebruik', 'toestelBasis: het nr van vorig is te hoog');
    const stukken = keuze.stukken.map(e => [e[0], e[1], e[2]]).sort((a, b) => opTekst(a[0], b[0]));
    const snede = toestelSnede(toestel).map(e => [e[0], e[1]]);
    const stond = new Map(vorig === null ? [] : vorig.stukken.map(e => [e[0], e[1]]));
    return diepVries({ kop: basisKopTekst({ f: 1, nr, vorig: vorig === null ? '' : vorig.hash, snede, stukken }), nr, nieuw: stukken.filter(e => stond.get(e[0]) !== e[1]).map(e => e[0]), reden: '' });
  });
}
// BD (6.87): dekt dit toestel de vorige basis? Aanroep: toestelBasisDekt(toestel, { kop, stukken, teksten }) met kop het
// object van basisKopLees, stukken een rij van [naam, hash] van de eigen opslag en teksten een rij van [naam, tekst].
// Geeft bevroren { reden, bij, nodig }; reden is '', 'schade', 'indelen', 'controle', 'achter' of 'ophalen'. Alleen de
// baas; fouten als { fout: 'gebruik' }. RAAD 409: een naam twee keer in stukken is controle (als BC5), geen gebruik (BC4).
function toestelBasisDekt(toestel, keuze) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelBasisDekt');
    let goed = false;
    try { goed = isGewoonObject(keuze) && bcKopKlopt(keuze.kop) && Array.isArray(keuze.stukken) && keuze.stukken.every(e => Array.isArray(e) && e.length === 2 && isTekst(e[0]) && bcHash(e[1]))
      && Array.isArray(keuze.teksten) && keuze.teksten.every(e => Array.isArray(e) && e.length === 2 && isTekst(e[0])); } catch (e) { goed = false; }
    if (!goed) throw fout('gebruik', 'toestelBasisDekt: keuze heeft niet de vorm van BD1');
    const uit = (reden, bij, nodig) => diepVries({ reden, bij, nodig });
    if (toestel.apartAantal !== 0) return uit('schade', '', []);
    const indeling = stukkenVan(toestel.stand);
    if (toestel.laagIds.size !== 0 || toestel.dubbel.size !== 0 || indeling.some(([naam, ids]) => ids.some(id => toestel.plek.get(id) !== naam))) return uit('indelen', '', []);
    const namen = keuze.stukken.map(e => e[0]), horen = new Set(indeling.map(s => s[0]));
    if (new Set(namen).size !== namen.length || namen.length !== horen.size || namen.some(n => !horen.has(n))) return uit('controle', '', []);
    const eigenSnede = new Map(toestelSnede(toestel)), achter = keuze.kop.snede.filter(e => !(eigenSnede.get(e[0]) >= e[1])).map(e => e[0]).sort(opTekst);
    if (achter.length) return uit('achter', achter[0], []);
    const eigen = new Map(keuze.stukken), nodig = keuze.kop.stukken.filter(e => eigen.get(e[0]) !== e[1]).map(e => e[0]).sort(opTekst);
    const teksten = new Map(); for (const [naam, tekst] of keuze.teksten) if (!teksten.has(naam)) teksten.set(naam, tekst);
    if (nodig.some(n => !teksten.has(n))) return uit('ophalen', '', nodig);
    for (const naam of nodig) {
      const l = stukLees(teksten.get(naam));
      if (l.reden !== '' || l.kapotAantal > 0) return uit('controle', naam, []);
      for (const vorm of l.vormen) if (!toestel.stand.has(vorm.id) || recordBewaart(recordUitVorm(vorm), toestel.stand.get(vorm.id)) !== '') return uit('controle', vorm.id, []);
    }
    return uit('', '', []);
  });
}
// BG2 (6.93): de plek van een toestel tegenover de open vergelijking: 'geen', 'voorbij', 'lezen' of 'hier'.
// gelezenNr: profiel -> nr van gelezen (voor de andere profielen); eigenNr: het bevestigde eigen nr.
function bgSnede(tekst) { let s = null; try { s = isTekst(tekst) && tekst !== '' ? JSON.parse(tekst) : null; } catch (e) { s = null; } return s !== null && bcSnedeKlopt(s) ? s : null; }
function bgPlek(tekst, eigen, eigenNr, gelezenNr) {
  const snede = bgSnede(tekst);
  if (snede === null) return 'geen';
  const wil = new Map(snede), heeft = p => (p === eigen ? eigenNr : (gelezenNr.get(p) || 0));
  const profielen = new Set([...wil.keys(), ...gelezenNr.keys(), eigen]);
  let lezen = false;
  for (const p of profielen) { const h = heeft(p), w = wil.get(p) || 0; if (h > w) return 'voorbij'; if (h < w) lezen = true; }
  return lezen ? 'lezen' : 'hier';
}
const bgGelezenNr = toestel => new Map([...toestel.gelezen].filter(e => e[0] !== toestel.staat.profiel).map(([p, g]) => [p, g.nr]));
const arPlek = toestel => bgPlek(toestel.staat.basisSnede, toestel.staat.profiel, arBevestigdNr(toestel), bgGelezenNr(toestel));
// BK2 (6.99): de som van het toestel: het bevestigde eigen nr plus van elk paar in gelezen het nr
const bkSom = toestel => arBevestigdNr(toestel) + [...toestel.gelezen].reduce((n, e) => n + (e[0] === toestel.staat.profiel ? 0 : e[1].nr), 0);
// de tijd van OneDrive van een klok van het toestel: klok plus correctie, en 0 als dat onder 0 komt (7.00). RAAD 441 (rest):
// boven het hoogste veilige gehele getal telt als dat getal (de staat kent alleen veilige gehele getallen)
const bkTijd = (toestel, klok) => Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, klok + toestel.staat.correctie));
const bkKlok = x => isGeheel(x) && x >= 0;
// BG3. Aanroep: toestelBasisStand(toestel) geeft bevroren { stand, nr }; mag op een toestel dat alleen leest.
function toestelBasisStand(toestel) {
  return alsUitkomst(() => {
    if (!arToestellen.has(toestel)) throw fout('gebruik', 'toestelBasisStand: geen toestel van deze laag');
    return Object.freeze({ stand: arPlek(toestel), nr: toestel.staat.basisNr, bevestigd: toestel.staat.basisBevestigd }); // 6.97: bevestigd erbij
  });
}
// BG4. Aanroep: toestelBasisKop(toestel, { kop, hash }) geeft bevroren { schrijf, reden, stand }; reden '', 'oud' of 'keten'.
function toestelBasisKop(toestel, keuze) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelBasisKop');
    // 6.94: een kop die mist: { nr, mist: true }; kop en hash worden dan niet bekeken
    if (isGewoonObject(keuze) && keuze.mist === true) {
      if (!isGeheel(keuze.nr) || keuze.nr < 1) throw fout('gebruik', 'toestelBasisKop: het nr van een kop die mist klopt niet');
      const s0 = toestel.staat, zet0 = [], was = arPlek(toestel);
      if (s0.basisAfgewezen < keuze.nr) { s0.basisAfgewezen = keuze.nr; zet0.push(['staat', 'basisAfgewezen', keuze.nr]); }
      return Object.freeze({ schrijf: arSchrijf(s0.beurt, s0.venster, zet0, []), reden: 'mist', stand: was });
    }
    let goed = false; try { goed = isGewoonObject(keuze) && bcKopKlopt(keuze.kop) && bcHash(keuze.hash) && bkKlok(keuze.tijd); } catch (e) { goed = false; } // BK3 (6.99): ook tijd
    if (!goed) throw fout('gebruik', 'toestelBasisKop: kop, hash of tijd klopt niet');
    const s = toestel.staat, kop = keuze.kop, zet = [], klaar = reden => Object.freeze({ schrijf: arSchrijf(s.beurt, s.venster, zet, []), reden, stand: arPlek(toestel) });
    if (kop.nr < s.basisNr || (kop.nr === s.basisNr && keuze.hash === s.basisHash)) return klaar('oud');
    if (kop.nr === s.basisNr || (kop.nr === s.basisNr + 1 && kop.vorig !== s.basisHash)) { // 6.94: ook zonder anker (basisHash is dan leeg, net als vorig van kop 1)
      if (s.basisAfgewezen < kop.nr) { s.basisAfgewezen = kop.nr; zet.push(['staat', 'basisAfgewezen', kop.nr]); }
      return klaar('keten');
    }
    const snedeTekst = JSON.stringify(kop.snede.map(e => [e[0], e[1]]));
    const voorbij = bgPlek(snedeTekst, s.profiel, arBevestigdNr(toestel), bgGelezenNr(toestel)) === 'voorbij', nieuw = voorbij ? '' : snedeTekst;
    s.basisNr = kop.nr; zet.push(['staat', 'basisNr', kop.nr]);
    if (s.basisHash !== keuze.hash) { s.basisHash = keuze.hash; zet.push(['staat', 'basisHash', keuze.hash]); }
    if (s.basisSnede !== nieuw) { s.basisSnede = nieuw; zet.push(['staat', 'basisSnede', nieuw]); }
    { const zs = (n, w) => { if (s[n] !== w) { s[n] = w; zet.push(['staat', n, w]); } }; zs('basisTijd', keuze.tijd); zs('basisSom', kop.snede.reduce((n, e) => n + e[1], 0)); zs('basisMis', 0); } // BK3
    return Object.freeze({ schrijf: arSchrijf(s.beurt, s.venster, zet, []), reden: '', stand: voorbij ? 'voorbij' : arPlek(toestel) });
  });
}
// BG5. Aanroep: toestelBasisUitkomst(toestel, { nr, uitkomst }) geeft bevroren { schrijf, reden }; reden '', 'oud' of 'plek'.
function toestelBasisUitkomst(toestel, keuze) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelBasisUitkomst');
    if (!isGewoonObject(keuze) || !isGeheel(keuze.nr) || keuze.nr < 1 || !['gelijk', 'anders', 'overslaan'].includes(keuze.uitkomst)) throw fout('gebruik', 'toestelBasisUitkomst: nr of uitkomst klopt niet');
    const s = toestel.staat, plek = arPlek(toestel), zet = [];
    if (keuze.nr !== s.basisNr || plek === 'geen') return Object.freeze({ schrijf: null, reden: 'oud' });
    if (keuze.uitkomst !== 'overslaan' && plek !== 'hier') return Object.freeze({ schrijf: null, reden: 'plek' });
    const zetS = (n, w) => { if (s[n] !== w) { s[n] = w; zet.push(['staat', n, w]); } };
    zetS('basisSnede', '');
    if (keuze.uitkomst === 'gelijk') { zetS('basisBevestigd', keuze.nr); zetS('basisAnders', 0); zetS('basisAndersKeer', 0); zetS('basisControleKeer', 0); } // BN2 (7.12): gelijk wist ook de teller van het indelen
    if (keuze.uitkomst === 'anders') { zetS('basisAnders', keuze.nr); zetS('basisAndersKeer', s.basisAndersKeer + 1); } // BK6
    return Object.freeze({ schrijf: arSchrijf(s.beurt, s.venster, zet, []), reden: '' });
  });
}
// BF7 (6.91): OneDrive nam de kop van dit toestel aan. Aanroep: toestelBasisGemaakt(toestel, { nr, hash }); geeft bevroren
// { schrijf, reden } met reden '' of 'oud'; alleen de baas; fouten als { fout: 'gebruik' }.
// RAAD 416: gelijk nr met dezelfde hash is niet oud: er verandert dan niets (tenzij basisBevestigd lager was) en reden is ''.
function toestelBasisGemaakt(toestel, keuze) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelBasisGemaakt');
    if (!isGewoonObject(keuze) || !isGeheel(keuze.nr) || keuze.nr < 1 || !bcHash(keuze.hash) || !bkKlok(keuze.klok)) throw fout('gebruik', 'toestelBasisGemaakt: nr, hash of klok klopt niet'); // BK4 (6.99): ook klok
    const s = toestel.staat, zet = [];
    if (keuze.nr < s.basisNr || (keuze.nr === s.basisNr && keuze.hash !== s.basisHash)) return Object.freeze({ schrijf: null, reden: 'oud' });
    if (s.basisNr !== keuze.nr) { s.basisNr = keuze.nr; zet.push(['staat', 'basisNr', keuze.nr]); }
    if (s.basisHash !== keuze.hash) { s.basisHash = keuze.hash; zet.push(['staat', 'basisHash', keuze.hash]); }
    if (s.basisBevestigd !== keuze.nr) { s.basisBevestigd = keuze.nr; zet.push(['staat', 'basisBevestigd', keuze.nr]); }
    if (s.basisSnede !== '') { s.basisSnede = ''; zet.push(['staat', 'basisSnede', '']); } // BG9
    { const t = bkTijd(toestel, keuze.klok), zs = (n, w) => { if (s[n] !== w) { s[n] = w; zet.push(['staat', n, w]); } }; zs('basisTijd', t); zs('basisSom', bkSom(toestel)); zs('basisPoging', t); zs('basisMis', 0); zs('basisControleKeer', 0); } // BK4
    return Object.freeze({ schrijf: arSchrijf(s.beurt, s.venster, zet, []), reden: '' });
  });
}
// BK7 (6.99). Aanroep: toestelBasisPoging(toestel, { klok, uitkomst, reden }) geeft bevroren { schrijf }; alleen de baas.
function toestelBasisPoging(toestel, keuze) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelBasisPoging');
    if (!isGewoonObject(keuze) || !bkKlok(keuze.klok) || !['gemaakt', 'verloren', 'niet', 'mislukt'].includes(keuze.uitkomst) || !isTekst(keuze.reden)) throw fout('gebruik', 'toestelBasisPoging: klok, uitkomst of reden klopt niet');
    if (keuze.uitkomst === 'niet' && keuze.reden === 'bezig') return Object.freeze({ schrijf: null }); // dat was geen poging
    const s = toestel.staat, zet = [], t = bkTijd(toestel, keuze.klok), zs = (n, w) => { if (s[n] !== w) { s[n] = w; zet.push(['staat', n, w]); } };
    zs('basisPoging', t);
    if (keuze.uitkomst === 'gemaakt' || keuze.uitkomst === 'verloren') { zs('basisMis', 0); zs('basisControleKeer', 0); }
    else { if (s.basisMis === 0) zs('basisMis', t); if (keuze.reden === 'controle') zs('basisControleKeer', s.basisControleKeer + 1); }
    return Object.freeze({ schrijf: arSchrijf(s.beurt, s.venster, zet, []) });
  });
}
// BK8 (6.99). Aanroep: toestelBasisNodig(toestel, { klok, telefoon }) geeft bevroren { nodig, erbij }; mag ook op een toestel
// dat alleen leest (dan is nodig altijd onwaar). RAAD 442: de vorm van de keuze wordt ook op een lezer nagekeken.
const BK_DAG = 86400000;
function toestelBasisNodig(toestel, keuze) {
  return alsUitkomst(() => {
    if (!arToestellen.has(toestel)) throw fout('gebruik', 'toestelBasisNodig: geen toestel van deze laag');
    if (!isGewoonObject(keuze) || !bkKlok(keuze.klok) || (keuze.telefoon !== true && keuze.telefoon !== false)) throw fout('gebruik', 'toestelBasisNodig: klok of telefoon klopt niet');
    const s = toestel.staat, erbij = bkSom(toestel) - s.basisSom, nee = () => Object.freeze({ nodig: false, erbij });
    if (toestel.baas !== true || toestel.apartAantal !== 0 || s.gestopt > 0 || toestel.wachtrij.regels.length !== 0 || toestel.verzegeld !== null) return nee();
    // 7.00: een open vergelijking wordt niet apart getoetst (dan is erbij nooit hoger dan 0)
    for (const [profiel, g] of toestel.gelezen) if (profiel !== s.profiel && g.nr < g.tot) return nee();
    if (!(erbij >= 1)) return nee();
    const nu = bkTijd(toestel, keuze.klok), wacht = BK_DAG * (keuze.telefoon ? 3 : 1), sinds = (t, w) => t === 0 || Math.abs(nu - t) >= w; // 7.01: 0 is nooit; anders telt het verschil tussen nu en die tijd, in welke richting ook
    const nodig = (sinds(s.basisTijd, wacht) && sinds(s.basisPoging, wacht)) || (erbij > 300 && sinds(s.basisPoging, BK_DAG));
    return Object.freeze({ nodig, erbij });
  });
}
// ---- BO (7.13): opruimen: het toestel rekent uit wat weg mag
const BO_MAAND = 2592000000, BO_MEEST = 300;
// BO4: nagekeken: het laagste van basisBevestigd en basisAnderC; 0 als basisAnders niet 0 is
const boNagekeken = toestel => (toestel.staat.basisAnders !== 0 ? 0 : Math.min(toestel.staat.basisBevestigd, toestel.staat.basisAnderC));
// BO5. Aanroep: toestelRuimNodig(toestel, { klok }) geeft bevroren { nodig, nagekeken }; mag op een toestel dat alleen leest
function toestelRuimNodig(toestel, keuze) {
  return alsUitkomst(() => {
    if (!arToestellen.has(toestel)) throw fout('gebruik', 'toestelRuimNodig: geen toestel van deze laag');
    if (!isGewoonObject(keuze) || !bkKlok(keuze.klok)) throw fout('gebruik', 'toestelRuimNodig: de klok klopt niet');
    const s = toestel.staat, nagekeken = boNagekeken(toestel), nu = bkTijd(toestel, keuze.klok);
    const nodig = toestel.baas === true && toestel.apartAantal === 0 && !(s.gestopt > 0) && nagekeken >= 1 && (s.ruimTijd === 0 || Math.abs(nu - s.ruimTijd) >= BK_DAG);
    return Object.freeze({ nodig, nagekeken });
  });
}
// BO6 (7.15): het hoogste nr uit koppen dat niet hoger is dan nagekeken en waarvan de tijd dertig dagen of meer voor de hoogste
// tijd van de rij ligt; de klok van het toestel doet niet mee. Een element dat de vorm niet heeft telt nergens voor
function boGrens(toestel, koppen) {
  const goed = koppen.filter(k => isGewoonObject(k) && isGeheel(k.nr) && k.nr >= 1 && isGeheel(k.tijd) && k.tijd >= 0), nagekeken = boNagekeken(toestel);
  let jongste = 0, nr = 0; for (const k of goed) if (k.tijd > jongste) jongste = k.tijd;
  for (const k of goed) if (k.nr <= nagekeken && jongste - k.tijd >= BO_MAAND && k.nr > nr) nr = k.nr;
  return nr;
}
// Aanroep: toestelRuimGrens(toestel, { koppen }) geeft bevroren { nr }; mag ook op een toestel dat alleen leest
function toestelRuimGrens(toestel, keuze) {
  return alsUitkomst(() => {
    if (!arToestellen.has(toestel)) throw fout('gebruik', 'toestelRuimGrens: geen toestel van deze laag');
    if (!isGewoonObject(keuze) || !Array.isArray(keuze.koppen)) throw fout('gebruik', 'toestelRuimGrens: koppen is geen rij');
    return Object.freeze({ nr: boGrens(toestel, keuze.koppen) });
  });
}
// wat dit toestel van een profiel zelf verwerkt heeft: het eigen profiel het bevestigde nr, een ander het gelezen nr (0 zonder paar)
const boZelf = (toestel, profiel) => (profiel === toestel.staat.profiel ? arBevestigdNr(toestel) : (toestel.gelezen.has(profiel) ? toestel.gelezen.get(profiel).nr : 0));
// BO7 (7.15). Aanroep: toestelRuimPlan(toestel, { koppen, kop: { nr, snede } }) geeft bevroren { bestanden }; alleen de baas.
// Is kop.nr lager dan 1 of niet precies het nr van BO6 voor deze koppen, dan is de rij leeg
function toestelRuimPlan(toestel, keuze) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelRuimPlan');
    if (!isGewoonObject(keuze) || !Array.isArray(keuze.koppen) || !isGewoonObject(keuze.kop) || !isGeheel(keuze.kop.nr) || !bcSnedeKlopt(keuze.kop.snede)) throw fout('gebruik', 'toestelRuimPlan: koppen of kop klopt niet');
    const s = toestel.staat, bestanden = [];
    if (keuze.kop.nr < 1 || keuze.kop.nr !== boGrens(toestel, keuze.koppen)) return diepVries({ bestanden });
    const tot = new Map(boRuimTot(s.ruimTot));
    for (const [profiel, nrSnede] of keuze.kop.snede) { // de snede staat op profiel in tekstorde
      const zelf = boZelf(toestel, profiel);
      for (let nr = (tot.get(profiel) || 0) + 1; nr <= Math.min(nrSnede, zelf) && bestanden.length < BO_MEEST; nr++) bestanden.push({ profiel, nr });
    }
    return diepVries({ bestanden });
  });
}
// BO8. Aanroep: toestelRuimGedaan(toestel, { klok, weg }) geeft bevroren { schrijf }; alleen de baas
function toestelRuimGedaan(toestel, keuze) {
  return alsUitkomst(() => {
    arBaas(toestel, 'toestelRuimGedaan');
    if (!isGewoonObject(keuze) || !bkKlok(keuze.klok) || !Array.isArray(keuze.weg) || !keuze.weg.every(w => isGewoonObject(w) && profielGeldig(w.profiel) && isGeheel(w.nr) && w.nr >= 1)) throw fout('gebruik', 'toestelRuimGedaan: klok of weg klopt niet');
    const s = toestel.staat, zet = [], zs = (n, w) => { if (s[n] !== w) { s[n] = w; zet.push(['staat', n, w]); } };
    const tot = new Map(boRuimTot(s.ruimTot)), per = new Map(); let schoof = false;
    for (const w of keuze.weg) { if (!per.has(w.profiel)) per.set(w.profiel, new Set()); per.get(w.profiel).add(w.nr); }
    // 7.15: nooit verder dan wat dit toestel van dat profiel zelf verwerkt heeft
    for (const [profiel, nrs] of per) { const was = tot.get(profiel) || 0, zelf = boZelf(toestel, profiel); let n = was; while (n < zelf && nrs.has(n + 1)) n++; if (n !== was) { tot.set(profiel, n); schoof = true; } }
    zs('ruimTijd', bkTijd(toestel, keuze.klok));
    if (schoof) zs('ruimTot', JSON.stringify([...tot].sort((a, b) => opTekst(a[0], b[0]))));
    return Object.freeze({ schrijf: zet.length ? arSchrijf(s.beurt, s.venster, zet, []) : null });
  });
}
// BN1 (7.12). Aanroep: toestelBasisFeiten(toestel) geeft bevroren { verschil, luktNiet }; mag ook op een toestel dat alleen
// leest; er is geen keuze en geen klok. verschil: basisAndersKeer of basisControleKeer is 2 of hoger. luktNiet: basisMis is
// hoger dan 0 en basisPoging min basisMis is zeven dagen of meer (de laatste mislukte poging was een week of langer na de eerste).
const BN_WEEK = 604800000;
function toestelBasisFeiten(toestel) {
  return alsUitkomst(() => {
    if (!arToestellen.has(toestel)) throw fout('gebruik', 'toestelBasisFeiten: geen toestel van deze laag');
    const s = toestel.staat;
    return Object.freeze({ verschil: s.basisAndersKeer >= 2 || s.basisControleKeer >= 2, luktNiet: s.basisMis > 0 && s.basisPoging - s.basisMis >= BN_WEEK });
  });
}
function toestelStaat(toestel) {
  return alsUitkomst(() => {
    if (!arToestellen.has(toestel)) throw fout('gebruik', 'toestelStaat: geen toestel van deze laag');
    const n = toestel.wachtrij.regels.length;
    // wachtSinds: de hlc van de eerste handeling van het verzegelde bestand als dat er is, anders klok van de eerste regel
    // van de wachtrij plus de correctie, anders 0
    // versie 6.40: wacht er iets, dan minstens 1 (0 betekent altijd: er wacht niets)
    const ruwSinds = toestel.verzegeld !== null ? JSON.parse(toestel.verzegeld.tekst).hs[0].h : n > 0 ? toestel.wachtrij.regels[0].klok + toestel.staat.correctie : 0;
    const wachtSinds = toestel.verzegeld !== null || n > 0 ? Math.max(1, ruwSinds) : 0;
    return Object.freeze({ baas: toestel.baas, beurt: toestel.staat.beurt, profiel: toestel.staat.profiel, wachtend: n, veel: n >= 2000, verzegeld: toestel.verzegeld !== null, apart: toestel.apartAantal, gestopt: toestel.staat.gestopt > 0, wachtSinds, opzij: toestel.opzijSleutels ? toestel.opzijSleutels.size : 0 });
  });
}
// AR9: toestelBeeld. De kern geeft { stand, laag }; deze referentie heeft geen laag-object en geeft losse kopieën:
// `stand` (een Map), `beeld` (de stand met de wachtlaag, een Map), en voor het omzetten van een voort naar verwijzingen
// (wachtrijVoort, wachtrijVorm) de ruwe `wachtrij` en de `klokstand` { correctie, laatsteEigen } (RAAD 274).
function toestelBeeld(toestel) {
  return alsUitkomst(() => {
    if (!arToestellen.has(toestel)) throw fout('gebruik', 'toestelBeeld: geen toestel van deze laag');
    return Object.freeze({ stand: arStandKopie(toestel.stand), beeld: arBeeld(toestel), wachtrij: diepVries(JSON.parse(JSON.stringify(toestel.wachtrij))), klokstand: Object.freeze({ correctie: toestel.staat.correctie, laatsteEigen: toestel.staat.laatsteEigen }) });
  });
}
// het beeld (AR3) als gewone waarde: per id (oplopend) de velden (oplopend op naam) met hun waarde; van een tekstveld
// de geldende tekst; vinkvelden staan er als veld vink.<regel>.<volgnr> in
function toestelZicht(toestel) {
  return alsUitkomst(() => {
    if (!arToestellen.has(toestel)) throw fout('gebruik', 'toestelZicht: geen toestel van deze laag');
    const S = arBeeld(toestel), uit = {};
    for (const id of [...S.keys()].sort(opTekst)) { const r = {}; for (const n of veldNamen(S, id)) r[n] = veldWaarde(S, id, n); uit[id] = r; }
    return uit;
  });
}

module.exports = { HLC_MAX, welgevormd, bytes, cps, cmpCodepunt: AG4.cmpCodepunt, hlcGeldig, profielGeldig, sleutelUitTekst, sleutelCmp,
  isDag, isWeek, isMaand, isKwartaal, isJaar, isPeriode, isTijdstip, isId, isVraagId, isVeldnaam, isNaam, isTags, isLink,
  isLinkvolgorde, veldOordeel, leesElement, leesLog, stand, standTekst, KLEUREN, TABEL, HERHAAL, SOORTEN, weken53,
  isTekstveld: AG4.isTekstveld, sleutelTekst, leesVoort, pasToe, nietGenoemd, geldendeTekst, andereVersies: AG4.andereVersies, getoondeAndereVersies: AG4.getoondeAndereVersies,
  genoemdeSleutels: AG4.genoemdeSleutels, sleutelsMetMeerTeksten, tekstveldenVan, veldVan, voortBijOpenen: AG4.voortBijOpenen, veldWaarde: AG4.veldWaarde, veldSleutel: AG4.veldSleutel, veldNamen,
  utf8Bytes: AG4.utf8Bytes, regelHash: AG4.regelHash, regelMetVakje: AG4.regelMetVakje, vakjesVanTekst: AG4.vakjesVanTekst, getoondeVakjes, vergelijkingsbasis, tikVanVakje, opslaanK, nieuwOpBestaandK, tekstMetGetoond,
  zonderStanden, alleenVakjesAnders, isOuderVorm, isVolgordeWaarde,
  boomNiveau, boomPlaats, boomKinderen, boomInBeeld, boomGeldigePlek, contextplaats, mapplaats, lijstplaats,
  recordSchrijf, recordMaak, recordUitVorm, recordBewaart, recordHoogste, basisKopTekst, basisKopLees, basisVergelijk, toestelSnede, toestelBasis, toestelRuimNodig, toestelRuimGrens, toestelRuimPlan, toestelRuimGedaan, toestelBasisFeiten, toestelBasisDekt, toestelBasisGemaakt, toestelBasisStand, toestelBasisKop, toestelBasisUitkomst, toestelBasisPoging, toestelBasisNodig, stukTekst, stukLees, stukVan, stukkenVan, jaarMaandVan,
  wachtrijLees, wachtrijSchrijf, wachtrijSleutels, wachtrijHandelingen, wachtrijErbij, wachtrijPers, wachtrijHandelingenLos, wachtrijVoort, wachtrijVorm, wachtrijSamenstel, wachtrijSamenstelGrenzen,
  toestelLaad, toestelTik, toestelSamenstel, toestelBevestigd, toestelOpgehaald, toestelStaat, toestelBeeld, toestelZicht, toestelOphaalPlan, toestelVakken, toestelVerstuurPlan, toestelVerstuurd, toestelNieuweId, toestelIndeel, voortVerhuis,
  FORMAAT, REGELVERSIE, leesBestand, hlcVoorlopig, gezienNa, begrens,
  herhaalt, isAfgerond, keerGedaan, herhaalVolgende, afronden, terugtikken, herhalenUit, alGedaan, periodeVorm, PAST_BIJ };
