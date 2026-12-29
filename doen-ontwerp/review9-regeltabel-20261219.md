# Review 9: regeltabel versie 3 — bouwen twee bouwers hetzelfde, en klopt het? (19 december 2026)

## Samenvatting

1. **De opzet houdt stand:** per veld de hoogste sleutel, onvolledige records, de effectieve ouder, `voort` en `noem`,
   een vinkveld per regel, `begrens` in twee gangen. Gewone velden, `vink`, `volgorde` en `nieuw` kloppen bij (a), (b), (c).
2. **Vier K-punten, alle in de letterlijke tekst, niet in het idee:** wat de stand per tekstveld onthoudt, hangt van de
   volgorde af (R9-1); overslaan op kenmerk kiest wie het eerst binnenkomt (R9-2); weigeren hangt af van het
   leesmoment (R9-3); "niet aangeraakt" is uit een tekstvak niet te bepalen en laat een vinkje verspringen (R9-4).
3. **Negen H-punten:** samenstellen met een oude klokmeting; `gezien` en de ondergrens; een leeg vinkveld "bestaat";
   `prio` van map en lijst ontbreekt; de sorteervolgorde; een `nieuw` met een ongeldig veld; `isGedaan` op het ruwe
   `herhaal`; het afgeleide id past niet in het id-patroon; terugtikken verliest `maanddag`.
4. **Eenvoudiger:** het kenmerk per handeling en de handeling `instelling` kunnen uit deel 1.
5. **Review 8A:** R8A-11, 12, 13, 16, 17, 18 zijn opgelost; R8A-1, 4, 5, 14 grotendeels (resten: R9-4, 3, 5, 13).
6. **Eindoordeel: nee, nog niet bouwen.** Eerst R9-1 t/m R9-13 in de tabel: ongeveer vijftien regels herschrijven,
   geen nieuw ontwerp. Niets is gemeten; alles is doorgerekend op de letterlijke tekst.

Gelezen: regeltabel.md (v3) en logboeken-plan.md (v5) volledig, besluiten-review6.md, review8a volledig; uit
doen.html: `SCHEMA` (1479-1559), `vinkRegel`/`vinkWissel` (1722-1729), `PERIODE`/`HERHAAL_BIJ` (2771-2774),
`actieVan` (2978-2985), `bouwAfvinken`/`bouwTerugGedaan` (3001-3077), het opslaan van het bewerkscherm (13030-13075),
`maakId`, het gebruik van `fav` en `prio` bij mappen en lijsten.
Notatie: sleutel als hlc/profiel. (a) alle handelingen in sleutelvolgorde, (b) een andere volgorde, (c) vanaf een
stand waarin een deel al zit. Ernst: K = stil verlies of blijvend uiteenlopen; H = twee bouwers komen verschillend
uit op iets dat de gebruiker merkt; M = onduidelijk of gat; L = klein.

---

## K

### R9-1 Wat de stand per tekstveld onthoudt, is geen functie van de verzameling handelingen — **K**

**Tekst.** D3: "de stand bewaart per tekstveld: de niet-genoemde teksten met hun sleutel, en de genoemde sleutels
waarvan de tekst nog niet binnen is. Verder niets." A1: elke volgorde dezelfde stand; twee keer toepassen is één keer.

**Scenario (twee apparaten bewerken dezelfde notitie; het gewoonste samenloopgeval).**
T1 = tekst uit `nieuw`, 100/A. T2 = `zet` notitie, `voort` {100/A}, 200/A. T3 = `zet` notitie, `voort` {100/A}, 210/B.
- (a) T1, T2, T3: na T2 is T1 genoemd en weg. T3 noemt 100/A; die tekst staat niet in de stand, en de stand weet
  niet dat hij er geweest is. Eindstand: teksten {T2, T3}, lijst {100/A}.
- (b) T3, T2, T1: na T3 lijst {100/A}; T1 komt binnen, is genoemd, wordt niet bewaard en gaat van de lijst ("nu
  binnen"). Eindstand: teksten {T2, T3}, lijst {}.
- Een bouwer die niets van de lijst haalt, krijgt met alleen T1 en T2 hetzelfde verschil: (a) lijst {}, (b) {100/A}.

De getoonde tekst is gelijk, de stand niet. De hash van het stuk verschilt dus per profiel: narekenen (plan §7)
geeft "echt verschil" met rode stip en noodbackup zonder dat er iets mis is, en de eigenschapstest van hoofdstuk I
faalt.

**Twee keer toepassen.** Stand {T2} (T1 is genoemd en weg). T1 komt nog een keer (letterlijk herhaald onder een
nieuwe id, of uit de logbestanden boven de snede in een backup): 100/A staat op geen lijst, dus T1 wordt een andere
versie met een oude tekst. Dat spreekt A1 tegen, en het is de reden dat A8 nodig leek.

**Herformulering D3, vijfde punt.**
> de stand bewaart per tekstveld: de niet-genoemde teksten met hun sleutel, en **alle genoemde sleutels**, ook
> nadat de tekst binnen is geweest. Een tekst waarvan de sleutel genoemd is, wordt nooit bewaard. Verder niets.

Dan is "genoemd" de vereniging van alle `voort`'s, de stand een functie van de verzameling, en is een tekst twee
keer toepassen hetzelfde als één keer. Kosten: één sleutel (ongeveer 12 tot 15 bytes) per tekstwijziging, bij het
record; een notitie die 300 keer is opgeslagen draagt ±4 kB. Opruimen van oude genoemde sleutels kan een stap van
deel 2 worden. Test: de drie volgordes hierboven, en T1 opnieuw na T2.

### R9-2 Overslaan op kenmerk (A8) maakt de uitkomst afhankelijk van wie het eerst binnenkomt — **K**

**Tekst.** A8: "Een handeling waarvan het kenmerk al is toegepast, wordt overgeslagen. Zo is opnieuw versturen
(nieuwe id, wachtrij uit een backup) onschadelijk." Plan §5 en §9: opnieuw versturen "onder de nieuwe id (met hun
kenmerk)"; H4: "verstuurt die handelingen opnieuw, begrensd".

**Wat er misgaat.**
1. Opnieuw versturen onder een nieuwe id of na begrenzen geeft dezelfde handeling een andere sleutel. Dat is precies
   het geval waarvoor A8 bedoeld is. Voorbeeld: `zet` datum = vrijdag met kenmerk k, eerst als 100/P, opnieuw als
   500/P2. Profiel X krijgt 100/P eerst en slaat 500/P2 over; profiel Y krijgt 500/P2 eerst en slaat 100/P over.
   Daarna komt `zet` datum = woensdag, 300/Q. X: woensdag wint (300 > 100). Y: vrijdag blijft (500 > 300). Blijvend
   verschillend, ook in elke basis die X of Y maakt.
2. De stand moet alle toegepaste kenmerken onthouden, voor altijd en ook in de basis (anders herkent een profiel dat
   vanaf een basis begint het dubbel niet en verschilt (c) van (a)). Dat staat nergens: geen stuk, geen canonieke
   vorm, geen grens. Bij 100 handelingen per dag is het ±300 kB per jaar die elk profiel laadt.
3. Met R9-1 is het niet meer nodig: een letterlijk herhaalde handeling heeft dezelfde sleutel en verandert niets.

**Herformulering A8.**
> Elke handeling noemt alleen ids en draagt haar eigen sleutel (hlc en het profiel dat haar maakte). Een handeling
> die ooit gepubliceerd is, wordt alleen letterlijk herhaald, met dezelfde sleutel, ook in een logbestand van een
> nieuwe profiel-id. Een handeling die aantoonbaar nooit gepubliceerd is, mag een nieuwe sleutel krijgen (opnieuw
> begrensd, met haar `klok` en `gezien`, en met `voort` omgezet naar de nieuwe sleutels); zij is dan de enige.

Het kenmerk, en het geheugen ervoor, vervalt. In plan §5 en §9 wordt "met hun kenmerk" dan "met hun eigen sleutel".
Wat overblijft: een wachtrij uit een teruggezette backup waarvan de handelingen intussen al verstuurd waren, krijgt
een tweede sleutel. Doordat `klok` bewaard is, komt die bij het oorspronkelijke moment uit: gewone velden
veranderen daardoor niet; een tekst waarop al is voortgebouwd, verschijnt als andere versie. Geen verlies, en gelijk
op elk profiel.

### R9-3 Weigeren (H4) hangt af van het moment van lezen; wat er na een geweigerd nr gebeurt, staat er niet — **K (onder voorwaarde: een hlc van meer dan een dag vooruit)**

**Tekst.** H4: "Een logbestand met een hlc van meer dan een dag vooruit op de tijd van OneDrive wordt door niemand
toegepast, telt niet mee voor 'gezien' en komt niet in een snede. De lezer zet 'geweigerd: profiel/nr' in zijn eigen
wijzer; het makende profiel ziet dat, neemt een nieuwe id en verstuurt die handelingen opnieuw, begrensd."

**Scenario.** P/7 heeft een hlc van OneDrive-tijd + 25 uur. De laptop leest hem meteen: 25 uur vooruit, geweigerd.
De telefoon leest hem twee uur later: 23 uur vooruit, toegepast. P verstuurt opnieuw onder P2 met gewone hlc's. De
telefoon heeft nu de velden met de sleutel van morgen (en met A8 slaat hij de herhaling over); de laptop heeft ze
met de sleutel van vandaag. Elke wijziging van een ander profiel in de komende 23 uur wint op de laptop en verliest
op de telefoon. De samenvoeger kiest, afhankelijk van zijn eigen leesmoment, een van beide.

**Verder open.**
- Logbestanden worden aaneengesloten toegepast. P/8, twee uur later gemaakt, is minder dan een dag vooruit. Slaat een
  lezer 7 over en past hij 8 toe, of wacht 8 voor altijd? "Die handelingen" opnieuw versturen: alleen die van 7?
- Is het makende profiel er niet meer (opslag gewist), dan worden de handelingen nergens toegepast. In deel 1 is dat
  de enige plek waar de sync zelf werk laat vallen.
- H3 zegt "er wordt nooit opnieuw begrensd"; H4 begrenst opnieuw.

**Herformulering H4** (met R9-5 komt zo'n bestand alleen nog door een fout voor):
> De toets is: hoogste hlc in het bestand > het tijdstip waarop OneDrive het bestand aanmaakte + 1 dag. Dat tijdstip
> is voor elke lezer hetzelfde, dus het oordeel ook. Een geweigerd nr en alle hogere nrs van die profiel-id worden
> door niemand toegepast en komen in geen snede. Het makende profiel neemt een nieuwe id en verstuurt alles vanaf
> dat nr opnieuw, met nieuwe sleutels (regel A8); dat is de enige uitzondering op "nooit opnieuw begrenzen".

Aanname: het aanmaaktijdstip is zonder extra verzoek te krijgen bij het ophalen van een logbestand; dat hoort als
vraag bij de OneDrive-proef. Kan het niet, laat dan de regel voor lezers in deel 1 weg: een hlc te ver vooruit kost
dan geen gegevens en laat niets uiteenlopen; alleen lopen de hlc's van alle profielen voor tot de echte tijd het
inhaalt, en tellen de 90 dagen van de prullenbak en het jaarstuk van Gedaan zolang verkeerd.

### R9-4 D4: "aanraakte", "nieuw typte" en "wijzigde" zijn uit een tekstvak niet te bepalen; letterlijk verspringt een vinkje bij twee gelijke regels — **K (klein: één vinkje, stil, op één apparaat)**

**Tekst.** D4: opslaan stuurt een `vink` voor "elk vakje dat de gebruiker in dat scherm omzette, en elke regel met
een vakje die hij nieuw typte of waarvan hij de regeltekst wijzigde. Voor een regel die hij niet aanraakte, stuurt
het niets." Het slot noemt alleen het geval dat **elders** de eerste van twee gelijke regels is verwijderd.

**Scenario (één apparaat, geen samenloop).** Notitie met twee regels `[ ] ei`; de eerste is afgevinkt
(`vink.h.1` = aan), de tweede niet. De gebruiker haalt in het bewerkscherm de eerste regel weg en slaat op. De
overgebleven regel is niet aangeraakt, dus er gaat geen `vink` mee. Hij is nu de eerste met hash h; `vink.h.1`
bestaat en gaat voor: de regel staat afgevinkt, terwijl het de open regel was. Omgekeerd (een nieuwe gelijke regel
boven een bestaande typen) schuift de bestaande naar `vink.h.2` en krijgt hij een oud veld of geen.

**Twee bouwers.** Het bewerkscherm is een tekstvak: de app kent de tekst bij het openen en de tekst bij het opslaan,
niet wat de gebruiker "aanraakte". Is een regel die is weggehaald en in hetzelfde scherm opnieuw getypt "nieuw"? Is
een geplakte notitie in zijn geheel "nieuw getypt"? Elke bouwer kiest een eigen vergelijking.

**Herformulering D4, vierde punt** (een zuivere functie van twee teksten):
> bij opslaan wordt de opgeslagen tekst vergeleken met wat het scherm bij het openen toonde. Voor elk vakje
> (regel, volgnr) in de nieuwe tekst: kwam (regel, volgnr) bij het openen niet voor, of toonde het scherm toen een
> andere stand, dan gaat er een `vink` met de stand uit de nieuwe tekst mee. In alle andere gevallen niets.

Nagerekend: een tik elders tijdens het bewerken blijft staan, in beide richtingen (R8A-1; voor die regel zijn
(regel, volgnr) en stand ongewijzigd). Weghalen en later opnieuw typen stuurt een `vink` (R8A-17). `[x]` typen is een
andere stand. Een hele notitie plakken stuurt alleen voor wat verschilt. In het scenario hierboven toonde
(h, 1) bij het openen aan en nu uit: `vink.h.1` uit gaat mee, en het klopt. Tests: deze vijf, elk ook met een tik
die tijdens het bewerken van een ander apparaat binnenkomt.

---

## H

### R9-5 Samenstellen met een verouderde klokmeting haalt R8A-5 terug en verzegelt verkeerde hlc's — **H**

**Tekst.** H3: `begrens(wachtend, correctie, tijdOneDrive)` met "de laatst gemeten correctie"; daarna "ligt de tekst
van het logbestand vast en wordt er nooit opnieuw begrensd". Plan §5: "een verzendpoging, ook die bij het verbergen
van de app, maakt eerst een logbestand".

**Scenario 1 (klok achter).** De app staat open; de laptop valt uit en start zonder verbinding met de klok een maand
terug; de laatst gemeten correctie is nul. De gebruiker zet een datum op vrijdag en verbergt de app: samenstellen.
wens = klok = een maand geleden; de ondergrens tilt de hlc naar `gezien` + 1, het moment van de laatste ronde. Het
bestand is verzegeld. Bij verbinding gaat het letterlijk weg; de wijziging van vorige week op de telefoon wint. Dat
is R8A-5, alleen nu niet meer te herstellen.

**Scenario 2 (klok voor).** Klok een jaar vooruit, geen verbinding, zelfde verbergen. grens = geschatte tijd + 5
minuten = een jaar vooruit. Verzegeld; daarna H4.

**Herformulering, toevoegen aan H3** (kost niets: zonder verbinding valt er niets te versturen):
> Samenstellen gebeurt alleen met een tijd van OneDrive die in de laatste 15 minuten gemeten is, terwijl de klok
> van het apparaat sinds die meting niet versprongen is. Anders blijven de handelingen wachtend.

Test: beide scenario's; verwacht is dat er geen logbestand ontstaat, en na de eerste meting de echte tijd.

### R9-6 `begrens` is niet volledig bepaald: wat telt als `gezien`, en waarboven moet n_1 liggen — **H**

**Tekst.** H1: "minstens de hoogste hlc die het profiel gezien heeft plus 1"; de handeling onthoudt "die hoogste
geziene hlc (`gezien`)". H3: "n_i = max(n_i, `gezien`_i + 1, n_(i−1) + 1), en n_1 hoger dan de laatst verstuurde
eigen hlc".

1. **Tellen eigen wachtende handelingen mee in `gezien`?** Klok een uur voor, drie dagen zonder verbinding. h1 krijgt
   voorlopig T+1u. Telt die mee, dan is `gezien` van h2 T+1u en ligt de ondergrens van h2 op T+1u+1: `begrens` kan
   niets meer omlaag brengen, en alles gaat met een uur vooruit de deur uit. Telt hij niet mee, dan komt alles op de
   echte tijd uit. Twee bouwers, tegengestelde uitkomst op de test "drie dagen offline met een klok die een uur
   voorloopt".
2. **"De laatst verstuurde eigen hlc".** Een samengesteld bestand dat nog niet verstuurd is, heeft ook definitieve
   hlc's. Nr 7 samengesteld tot hlc 1000, niet verstuurd; nr 8 wordt samengesteld met een lagere correctie en als
   ondergrens de laatst verstuurde (900): n kan 950 worden. Aan (1000) en daarna uit (950) eindigt op aan, en binnen
   het profiel loopt de hlc niet meer op (A3).
3. De functie krijgt de eigen laatste hlc niet mee, en n_(i−1) bestaat niet voor i = 1.
4. De eenheid van de hlc en van "+1" en "5 minuten" staat nergens.

Nagerekend met deze invullingen, en het houdt stand: +1 uur en drie dagen offline (alles op de echte tijd, volgorde
behouden); −1 maand offline met een verse meting (echte tijd); één wachtende handeling; `gezien` boven de grens (de
ondergrens wint, hooguit zo ver als een ander al voorlag); twee rondes na elkaar (de tweede begint boven de eerste).
De lokale stand kan na het begrenzen anders uitkomen dan ervoor (een eigen wijziging die voorlopig won, verliest van
een wijziging van een ander die in echte tijd later was). Dat is de bedoeling en geen verlies.

**Herformulering.**
> H1: `gezien` is de hoogste hlc uit toegepaste logbestanden van andere profielen, uit de kop van de basis en uit de
> eigen samengestelde logbestanden. Eigen wachtende handelingen tellen niet mee. De hlc is een geheel aantal
> milliseconden (UTC).
> H3: `begrens(wachtend, correctie, tijdOneDrive, laatsteEigen)`, met laatsteEigen = de hoogste hlc in de eigen
> samengestelde logbestanden, verstuurd of niet. Van beneden naar boven, met n_0 = laatsteEigen:
> n_i = max(n_i, `gezien`_i + 1, n_(i−1) + 1).

### R9-7 "Het vinkveld als dat bestaat": een uitgevinkt veld is leeg — **H**

**Tekst.** D4: "getoond wordt per vakje: het vinkveld als dat bestaat; anders de stand in de geldende tekst." G:
geldige waarde "`1` of leeg".

**Scenario.** De tekst heeft `[x] melk`. Een tik in de leesstand: `vink` uit, het veld wordt leeg met een sleutel.
Een bouwer die "bestaat" leest als "heeft een waarde", valt terug op de tekst: het vakje blijft aan. Uitvinken werkt
dan nooit op een regel die in de tekst aan staat. Dezelfde valkuil bij de compacte opslag van plan §6: een leeg veld
met een sleutel moet bewaard blijven.

**Herformulering.**
> getoond wordt per vakje: heeft het vinkveld een sleutel (ook als de waarde leeg is: uit), dan de waarde van het
> vinkveld; anders de stand in de geldende tekst.

### R9-8 De veldtabel mist `prio` voor map en lijst — **H**

**Tekst.** G: "`prio` | item | hoog, laag". A7: een bekend veld dat niet bij de soort hoort, wordt "bewaard en niet
getoond".

In de huidige app hebben een map en een lijst `prio` = `laag` (het blok Overig, onderaan en ingeklapt;
`SCHEMA.map.prio`, `SCHEMA.lijst.prio`). Tegen de letterlijke tabel gebouwd wordt het bewaard en niet getoond: het
blok Overig is leeg en alles staat weer tussen de gewone mappen.

**Herformulering.** Rij `prio`: "item: hoog, laag; map en lijst: laag", met de geldigheid per veldnaam (hoog of laag
voor elke soort), zodat geldigheid niet van de soort afhangt (A6). Daarnaast bij de vervallen velden: `vast` van een
map (afgeleid; wordt uit de boom berekend). Controleer bij de bouw de hele tabel veld voor veld tegen `SCHEMA`; dit
is het enige veld dat ik zie ontbreken.

### R9-9 De volgorde van knopen is uit C7 en F2 niet eenduidig te bouwen — **H**

**Tekst.** C7: "Knopen zonder geldige waarde komen achteraan, gelijke op id." F2: "komt achteraan bij de favorieten
van de nieuwe ouder (regel C7); zijn plek tussen de gewone knopen is op naam." G: `fav` = `1` (map, lijst);
`volgorde` = "ouder-id, een spatie, een getal" (context, map, lijst).

C7 leest alsof `volgorde` voor alle knopen geldt, F2 alsof hij alleen favorieten ordent. Verder open: staat een
gewone knoop met een geldige `volgorde` (favoriet uitgezet) op zijn plek of op naam; welke ouder draagt een context;
telt de plek vanaf 0 of 1; is "de huidige ouder" het ouderveld of de effectieve ouder; waar staat Overig.

**Herformulering C7** (en F2 verwijst ernaar):
> Het veld `volgorde` draagt (ouder, plek); het geldt alleen als die ouder gelijk is aan de waarde van het
> ouderveld. De handeling `volgorde` geeft de genoemde ids plek 1, 2, 3, in de genoemde volgorde; voor contexten is
> de ouder `000`. Sorteren binnen één ouder:
> contexten: geldige plek oplopend, dan zonder plek; gelijke op id;
> mappen en lijsten: eerst de favorieten (`fav` = `1`) op dezelfde manier; dan de overige op naam (de sortering van
> de app), gelijke op id; `volgorde` telt voor hen niet; dan die met `prio` = `laag`, op naam.

### R9-10 Een `nieuw` met een ongeldige veldwaarde, zonder ouderveld of met een vreemd id — **H**

**Tekst.** B: `nieuw` vervalt als "het id begint met `0`; de soort is onbekend". `zet` vervalt bij een ongeldige
waarde. C1: "Het ouderveld is altijd gevuld."

Een `nieuw` met één ongeldige waarde (een notitie van 101 kB na plakken, een link zonder https): bouwer 1 laat de
hele `nieuw` vervallen, en dan blijft het record voor altijd onvolledig en onzichtbaar, met elke latere wijziging
erbij. Bouwer 2 laat alleen dat veld vervallen. Bouwer 3 bewaart de waarde. Hetzelfde voor een `nieuw` zonder
ouderveld en voor een id dat in geen patroon past.

**Herformulering, rij `nieuw` en een regel eronder.**
> `nieuw`: vervalt als geheel alleen als het id niet in het id-patroon past (regel G) of met `0` begint, of de soort
> onbekend is. Een veld met een ongeldige waarde vervalt per veld; de rest geldt. Ontbreekt het ouderveld, dan telt
> de ouder als onbekend (C3).
> Voor elke handeling: past het id niet in het id-patroon, dan vervalt zij.

### R9-11 `isGedaan` kijkt naar het ruwe veld `herhaal`; de app naar de geldige herhaling — **H**

**Tekst.** E1: "`klaar` is gevuld en `herhaal` is leeg. Deze ene functie gebruiken `stukVan`, het tellen en het
scherm."

In de app herhaalt een actie alleen als `herhaal` bij de periode van `datum` past (`actieVan`: zonder datum geen
herhaling). Met velden die los van elkaar winnen, ontstaat de combinatie vanzelf: profiel P zet `herhaal` = week
(100/P); profiel Q maakt tegelijk de datum leeg (90/Q). Stand: geen datum, wel `herhaal`. Afronden kan geen
volgende keer berekenen en zet `klaar`. `isGedaan` zegt "niet gedaan" (`herhaal` is gevuld): de actie blijft open,
bij elke tik opnieuw. Een bouwer die het scherm op de geldige herhaling laat rekenen en `stukVan` op E1, krijgt een
item dat in beeld gedaan is en in het open stuk staat.

Tweede gat: wie de herhaling uitzet bij een actie die al eens is afgerond, heeft nog een `klaar` staan; volgens E1 is
de actie dan meteen gedaan. De app stuurt daarom nu `klaar` leeg mee (doen.html 13070); dat staat niet in de tabel.

**Herformulering E1 en een punt bij F.**
> `herhaalt(record)`: `aard` is actie, `datum` is geldig, en `herhaal` past bij de periode van `datum` (de tabel
> `HERHAAL_BIJ`). `isGedaan(record)`: `klaar` is gevuld en niet `herhaalt(record)`.
> F3. Herhalen uitzetten in het bewerkscherm stuurt, als `klaar` gevuld is, ook `klaar` leeg.

### R9-12 Het afgeleide id past niet in het id-patroon waar G naar verwijst — **H**

**Tekst.** F1: "id = het id van de actie + `.` + D". G: "De precieze patronen (id, …) zijn die van de huidige
`SCHEMA`". In doen.html: `ID_PATROON = /^[a-z0-9]{3,12}$/`.

`abcde.2026-12-19` en `abcdefghjkmn.2026-W49` hebben een punt, een streepje, een hoofdletter en tot 23 tekens. Een
bouwer die ids toetst zoals G zegt, laat de `nieuw` van elk gedaan item van een herhalende actie vervallen (het
verschijnt nooit in Gedaan) en ook elke `zet` erop, zoals `weg` bij terugtikken. Een bouwer die niet toetst, heeft
geen last. Het teken `.` zelf botst nergens mee: veldnamen met een punt (`vink.…`, `link.…`) staan in een andere
ruimte, en een item-id komt in geen bestandsnaam.

**Herformulering, in G.**
> Een id is 3 tot 12 tekens uit a-z en 1-9, of zo'n id + `.` + een geldige periode (dag, week, maand, kwartaal,
> jaar). Een ?-knoop is `000`, of `0` + het id van een context, map of ?-knoop. D is de `datum` van de actie op het
> moment van afronden, letterlijk. Een actie zonder geldige datum herhaalt niet (R9-11) en krijgt geen afgeleid id.

### R9-13 Terugtikken verliest de gewenste dag van de maand; een oudere keer terugtikken is niet beschreven — **H**

**Tekst.** F1: op het gedane item "Niet: `herhaal`, `herhaalNa`, `maanddag`". "Terugtikken is: de actie terug naar D
(`datum`, `klaar` leeg) en `weg` gevuld op het gedane item."

1. **`maanddag`.** Elke maand op de 31e; de actie staat op 30 november met `maanddag` = 31. Afronden: de datum wordt
   31 december en `maanddag` leeg. Terugtikken: de datum terug naar 30 november; `maanddag` blijft leeg. Daarna telt
   de 30e als gewenste dag: voortaan elke maand de 30e. De huidige app bewaart de gewenste dag daarom op de kopie en
   zet hem bij terugtikken terug (doen.html 3016 en 3063).
2. **Een oudere keer.** Is de actie daarna al opnieuw afgerond, dan maakt de huidige app van de kopie een gewoon open
   item. Letterlijk volgens F1 gaat de actie terug naar een datum van weken geleden, terwijl de latere gedane items
   blijven staan.

**Herformulering.**
> Het gedane item krijgt ook `maanddag` (de gewenste dag, als die er is); voor `isGedaan` doet dat veld niet mee.
> Terugtikken, als `klaar` van de actie nog gelijk is aan `klaar` van het gedane item: de actie terug naar D
> (`datum`, `klaar` leeg, `maanddag` zoals vóór het afronden) en `weg` gevuld op het gedane item. Anders: alleen
> `klaar` leeg op het gedane item; het is dan een gewone open actie.

---

## M

### R9-14 Wanneer een tekst-`zet` gestuurd wordt; verversen tijdens het bewerken; verborgen lege versies
- Nergens staat dat een tekst-`zet` alleen gaat als de tekst gewijzigd is. Slaat een profiel een ongewijzigde
  notitie mee op (alleen de datum is veranderd) terwijl elders de notitie is bewerkt, dan wordt de oude tekst met
  een hogere sleutel de geldende en de nieuwe een andere versie. **Tekst:** "Een tekst-`zet` wordt alleen gestuurd
  als de tekst bij opslaan verschilt van wat het scherm bij het openen toonde (na de ene functie van plan §12)."
- D3: "Wat tijdens het bewerken binnenkwam, staat er niet in." Plan §6: is er nog niets getypt, "dan verversen het
  scherm en `voort` (daarna nooit meer)". Neem de uitzondering in D3 op en zeg of "nog niets getypt" voor het veld
  of voor het scherm geldt (voorstel: per veld) en of het één keer is (voorstel: zolang er niets getypt is).
- Een lege andere versie naast een gevulde geldende wordt niet getoond en is niet gelijk, dus hij komt nooit in een
  `voort` en blijft voor altijd. **Tekst:** "plus de andere versies die het scherm bij het openen niet toonde
  (gelijk aan de geldende, of leeg)".
- Een `voort` kan een sleutel noemen die nooit komt (een tekst uit een geweigerd bestand). Dat zijn enkele bytes en
  het groeit niet verder; onschadelijk.

### R9-15 F1: welke tekst, welke velden, en een tweede `nieuw` op hetzelfde id
- "`notitie` (de getoonde tekst, met de vinkjes erin)": de getoonde tekst heeft `[3]` voor een link, de opgeslagen
  `[^kenmerk]`. **Tekst:** "de opgeslagen tekst met de getoonde vinkstanden erin".
- `volg` "(als gekozen)": bij opnieuw afronden zonder volgen blijft een eerdere `volg` staan. Stuur `volg` altijd
  mee, leeg als het niet gekozen is. Zeg ook of `gemaakt` meegaat.
- Opnieuw afronden na terugtikken, of dubbel afronden met een andere notitie: de tekst in een `nieuw` heeft een lege
  `voort`, dus de eerdere naam en notitie worden een andere versie op het gedane item. **Tekst:** "Bestaat het id
  lokaal al, dan dragen de tekstvelden in deze `nieuw` als `voort` de teksten die er lokaal op staan."
- Vinkvelden en links die op het eerdere gedane item stonden, blijven en gaan vóór de standen in de nieuwe notitie
  (R8A-14, nog open). Zeldzaam; benoem het als bekend en geaccepteerd, of stuur in dat geval een `vink` per vakje.

### R9-16 ?-knopen: hun eigen ouder, "hetzelfde niveau", gestapelde ids
- De Lijst? van map M (`0`+M) bevat na de overstap alle items zonder lijst. Wordt M weggegooid, waar staat die
  knoop dan? C3 beschrijft alleen records. **Tekst C4:** "Een ?-knoop heeft als ouder het id na de `0`; voor zijn
  plaats geldt C3 als voor een gewone knoop. Hij is nooit weggegooid en alleen in beeld als hij zichtbare kinderen
  heeft."
- C3, tweede punt: "de ?-knoop van hetzelfde niveau" is alleen goed te lezen als "het niveau van de weggegooide
  ouder". **Tekst:** "de ?-knoop die de weggegooide ouder vervangt, onder diens effectieve ouder".
- Ketens geven gestapelde ids (`00`+C: de Lijst? van de Map? van C). **Tekst:** "een `0`-id is geldig als ouder
  als het id na de `0` een volledige context of map is, of zelf een geldig `0`-id van dat niveau; anders is het een
  verkeerde staart".
- Nagerekend en standhoudend: een item naar een weggegooide lijst, een lijst in een weggegooide map in een
  weggegooide context, een ouder die nog onvolledig is (tijdelijk onder Context?), een ouder van de verkeerde soort,
  `soort` met de laagste sleutel. (a), (b) en (c) gelijk.

### R9-17 Regelversie tegenover een nieuw veld of een nieuwe geldige waarde
Plan §6: "Een nieuw veld is geen nieuwe regelversie", en: een kerntest pint de veldtabel vast "zodat een wijziging
zonder ophoging faalt". Die twee botsen. Het tweede is nodig: een ouder profiel met dezelfde regelversie laat een
waarde vervallen die het niet kent (zoals nu `halfjaar`) of behandelt een nieuw tekstveld als gewoon veld; voegt dat
profiel samen, dan is de waarde of de andere versie voor iedereen weg. **Tekst:** "Een nieuw gewoon veld zonder
geldigheidsregel is geen nieuwe regelversie. Een nieuw tekstveld, een nieuwe geldige waarde of een andere
geldigheidsregel wel."

### R9-18 Tabel B: resten
- Veldnamen die met `vink.` of `link.` beginnen en niet in het patroon passen: onbekend veld (bewaren) of ongeldig
  (vervalt)? **Tekst:** "vervalt". Patronen: regel = 8 hex-tekens in kleine letters; volgnr = 1 t/m 999 zonder
  voorloopnul; kenmerk = 4 tekens uit de id-tekens.
- `noem` op een veld dat geen tekstveld is: vervalt.
- `van` en `gemaakt` zijn "alleen in `nieuw`", maar B laat een `zet` ervan gelden. Eenvoudigst: gewone velden, en
  "alleen in `nieuw`" schrappen (R9-13 en het omzetten naar een notitie maken `van` nu al leeg).
- `instelling`: "in deel 1 geen", en een onbekende naam vervalt, anders dan een onbekend veld (A7). Haal de handeling
  uit deel 1.
- `volgorde` die een id twee keer noemt: de laatste plek geldt.
- `naam`: leeg is nu geldig. **Tekst:** "nooit leeg; een record zonder naam toont een vaste tekst".
- `notitie`: "hooguit 100 kB" is 100 000 UTF-8 bytes van de opgeslagen vorm.
- Standhoudend: geen rij hangt van de stand af; een `zet` van `soort` vervalt; een `nieuw` op een bestaand volledig
  id is per veld de hoogste sleutel.

### R9-19 De klok: resten
- Een klok die onderweg verspringt: h1..h5 goed, daarna een jaar vooruit, bij het samenstellen nog steeds fout.
  De correctie is dan −1 jaar, dus h1..h5 krijgen als wens een jaar geleden en komen op `gezien` + 1 uit, het
  moment van de laatste ronde. De volgorde blijft en er ontstaat niets in de toekomst, maar ze verliezen van wat
  anderen sindsdien deden. Eén correctie kan dit niet beter; zet het bij "bekend en geaccepteerd" en geef de test
  in I deze verwachte uitkomst.
- Na een weigering moet een `voort` naar een eigen tekst uit het geweigerde bestand naar de nieuwe sleutel wijzen
  (opgenomen in R9-2).

### R9-20 Vinkjes en hash: resten
- Een andere versie bekijken: met zijn eigen standen uit de tekst, of met de vinkvelden? **Tekst:** "een andere
  versie toont de standen uit zijn eigen tekst"; overnemen is een opslag en valt onder de regel van R9-4.
- De hash: noem de functie (bijvoorbeeld FNV-1a, 32 bits); "een regel met een vakje" is wat `vinkRegel` nu herkent;
  de hash gaat over de regel na `schoonNotitie` en na het omzetten van `[n]` naar `[^kenmerk]`, anders landt de
  `vink` van het bewerkscherm op een andere hash dan de tik in de leesstand.
- "(voor kopiëren, bewaren als tekst en de backup)": kopiëren en bewaren als tekst lezen door de ene functie van
  plan §12; de backup bevat de ruwe stand met de vinkvelden. Tekst en vinkveld mogen blijvend verschillen; niemand
  leest de ruwe tekst. Schrap de zin tussen haakjes of schrijf: "wie een notitie leest, leest hem door de ene
  functie".
- Standhoudend: inspringing en een regel zonder vakje met dezelfde tekst tellen niet mee; het volgnr; een late
  tekst; een tik en een omzetting in het bewerkscherm op hetzelfde vakje (de laatste wint).

### R9-21 Samenpersen hoort in de tabel
Het is een zuivere functie van de kern met eigen regels (plan §5) en een test in I, maar geen regel in de tabel.
Neem de alinea over als regel. Nagerekend: twee vensters (de verwijzing naar de opgeslokte tekst wordt diens `voort`;
beide teksten blijven), de vereniging van `voort`, en een `vink` tussen twee tekst-`zet`s (dan niet samenpersen).

### R9-22 Tests die in I ontbreken
De volgordes van R9-1 en dezelfde tekst twee keer; een herhaalde handeling met dezelfde sleutel in een ander
logbestand; een vinkveld dat leeg is tegenover een vinkveld dat ontbreekt; twee gelijke regels op één apparaat;
plakken; samenstellen zonder verse meting; `gezien` met eigen wachtende handelingen; een samengesteld, niet
verstuurd bestand gevolgd door een tweede; eigenschappen van `begrens` (oplopend, boven `gezien`, boven de eigen
laatste, onder de grens tenzij de ondergrens wint); een `nieuw` met één ongeldig veld; een ?-knoop onder een
weggegooide map; `herhaal` zonder datum; herhalen uitzetten na een afronding; het afgeleide id voor elke periode;
terugtikken met `maanddag` en van een oudere keer; de sortering van R9-9.

---

## L

- **R9-23** A3: de profiel-id vergelijken in codepunt-volgorde, niet met de taalsortering.
- **R9-24** D6 noemt `volgorde` niet: een `volgorde` voor een knoop zonder `nieuw` geeft ook een onvolledig record.
- **R9-25** `tags`: "woorden met een spatie ertussen" tegenover de huidige vorm `#werk #prive`; en zeg wat `tags` op
  een item of context betekent, of beperk de rij tot map en lijst.
- **R9-26** Eén `vink` per vakje bij het typen van een lange lijst is 30 handelingen voor 30 regels. Laat één
  `vink` meer vakjes dragen (id, en per vakje regel, volgnr, stand).
- **R9-27** Dubbel afronden met verschillende vinkstanden geeft op het gedane item een andere versie van de notitie
  die alleen in vakjes verschilt. Zeldzaam; benoemen.
- **R9-28** De teller van andere versies in Instellingen gebruikt dezelfde schermregel (gelijk of leeg telt niet).
- **R9-29** Het profiel `omzet` geeft veel velden dezelfde sleutel. Per veld is dat onschadelijk; A3 ("een sleutel
  is uniek") geldt daar niet letterlijk.

---

## Controle van review 8A op de nieuwe tekst

| Nr | Oordeel | Waarom |
|---|---|---|
| R8A-1 | opgelost in de bedoeling, niet in de letter | er gaat niets mee voor een regel die niet is aangeraakt; "aangeraakt" is niet te bepalen (R9-4) |
| R8A-4 | grotendeels | één functie, ondergrens per handeling, "vooruit op"; open: R9-3, R9-5, R9-6 |
| R8A-5 | onder voorwaarde | wens = klok + correctie werkt met een verse meting; zonder niet (R9-5) |
| R8A-11 | opgelost | drie toestanden, verwijzing naar het lokale volgnummer, vereniging bij samenpersen |
| R8A-12 | opgelost | `noem`; nagerekend: geen stap terug als elders intussen is doorgeschreven |
| R8A-13 | opgelost | volledig = `soort`; `aard`; geldigheid zonder de stand. Rest: R9-10 |
| R8A-14 | grotendeels | velden bij naam, `herhaalde`, `weg` leeg, terugtikken. Rest: R9-13, R9-15 |
| R8A-16 | opgelost | opgeslagen vorm, 32 bits, synchroon. Details: R9-20 |
| R8A-17 | opgelost | met de formulering van R9-4 |
| R8A-18 | opgelost | H2: de hlc bij het vastleggen in dezelfde transactie; nagerekend met twee vensters |
| tabel tegenstrijdigheden | de rijen voor deel 1 zijn weg | nieuw in versie 3: A8 tegen A1; D3 "verder niets"; D3 tegen plan §6 (verversen); G tegen F1 (id-patroon); C7 tegen F2; plan §6 (nieuw veld) tegen de kerntest; H3 tegen H4 |

## Eindoordeel

**Is de kern hiertegen te bouwen: nee, nog niet.** De opzet is goed en ik heb hem niet stuk gekregen; de tekst is
het op dertien plekken wel. Bij R9-1 zou de eigenschapstest het bij de bouw meteen laten zien, maar de bouwer moet
dan zelf een regel verzinnen, en dat is wat deze tabel moet voorkomen.

Minimaal eerst veranderen:

1. D3: alle genoemde sleutels bewaren (R9-1); A8 zonder kenmerk, herhalen met de eigen sleutel (R9-2).
2. D4: de vinkregel als vergelijking van twee teksten (R9-4) en "heeft een sleutel" (R9-7).
3. H: samenstellen alleen met een verse meting (R9-5); `gezien` en de ondergrens (R9-6); H4 op het aanmaaktijdstip
   van het bestand, of uit deel 1 (R9-3).
4. G en B: `prio` voor map en lijst (R9-8); het id-patroon met het afgeleide id (R9-12); een `nieuw` met een
   ongeldig veld (R9-10).
5. C7 als één sorteerregel (R9-9); E1 met `herhaalt` (R9-11); F1 met `maanddag` en de oudere keer (R9-13).

De M-punten kunnen in dezelfde ronde mee; ze houden de bouw van stap A niet tegen, behalve R9-14 (eerste punt) en
R9-16, die een bouwer op dag één tegenkomt. Er komt geen onderdeel bij: het kenmerk en `instelling` gaan eruit, en de
enige nieuwe kosten zijn de genoemde sleutels per tekstveld.
