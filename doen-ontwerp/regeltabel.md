# Doen: de regeltabel van de nieuwe sync (versie 5; bij logboeken-plan.md versie 5)

Status: ter goedkeuring. Verwerkt: review 6 tot en met 10 en de besluiten in besluiten-review6.md. Vorige versies:
regeltabel-oud-20261219.md, -b, -c en -d. Deze tabel beschrijft
**deel 1, de veilige kern** (besluit 15): de sync haalt nooit iets weg en verplaatst niets. Wat bij deel 2 hoort,
staat in hoofdstuk K en krijgt eigen regels op het moment dat zo'n stap gebouwd wordt.

De kern (zuivere functies) wordt tegen deze tabel gebouwd en getest. Alle functies in de kern zijn synchroon.

## A. Algemene regels

1. **De stand is een functie van de verzameling handelingen.** Elke volgorde van binnenkomst en elke snede geeft
   dezelfde stand. Een handeling twee keer toepassen geeft hetzelfde als één keer. In deel 1 is er geen uitzondering.
2. **Een record is de som van zijn velden.** Elk veld heeft een waarde en de sleutel van de handeling die het zette.
3. **De sleutel is (hlc, profiel):** de hlc als geheel aantal milliseconden (UTC) en de id van het profiel dat de
   handeling maakte. Vergelijken: eerst de hlc als getal, dan de profiel-id in codepunt-volgorde. Binnen één profiel
   is elke hlc hoger dan de vorige (regel H), dus een sleutel is uniek. (Uitzondering: het profiel `omzet` van de
   overstap geeft veel velden dezelfde sleutel; per veld is dat onschadelijk.)
4. **Per veld wint de hoogste sleutel.** Een handeling met een lagere sleutel verandert het veld niet, ook als hij
   later binnenkomt. Is de sleutel gelijk en de waarde anders (dat kan alleen door een fout), dan wint de hoogste
   waarde in codepunt-volgorde; de bewaking telt het geval. Een leeggemaakt veld houdt zijn sleutel en blijft
   bewaard. Voor tekstvelden geldt in plaats hiervan regel D3 (van twee teksten met dezelfde sleutel blijft de
   hoogste in codepunt-volgorde over).
5. **Afspelen maakt nooit zelf handelingen, hernoemt nooit, verplaatst nooit, laat nooit iets samenvallen en haalt
   nooit iets weg.** Wat je ziet, wordt afgeleid uit de stand.
6. **Geldigheid hangt alleen van de handeling zelf af,** nooit van de stand. Een handeling of een veld vervalt
   alleen in de gevallen van tabel B. Wat vervalt, verandert niets; het profiel dat het maakte, bewaart het in "niet
   toegepast".
7. **Niets wordt weggegooid omdat het onbekend is.** Een onbekend veld, of een bekend veld dat niet bij de soort van
   het record hoort, wordt bewaard met zijn sleutel en niet getoond. Een logbestand met een onbekende actie of een
   hoger formaat wordt niet toegepast en niet als gelezen gemarkeerd (het profiel werkt eerst bij).
8. **Een handeling noemt alleen ids en draagt haar eigen sleutel.** Een handeling die gepubliceerd is, wordt alleen
   letterlijk herhaald, met dezelfde sleutel, ook in een logbestand van een nieuwe profiel-id; door regel A1
   verandert dat niets. Een samengesteld bestand dat niet gepubliceerd blijkt (een 409 met andere inhoud), wordt
   ontbonden: zijn handelingen krijgen altijd een nieuwe sleutel met de nieuwe profiel-id (opnieuw begrensd met hun
   `klok` en `gezien`, en met `voort` omgezet). Een profiel-id staat alleen in sleutels die dat ene apparaat onder
   die id heeft samengesteld.
9. **Toepassen wijzigt een record nooit ter plekke:** het geeft een nieuw record terug (of hetzelfde als er niets
   verandert). De stand met de eigen wachtende handelingen is de stand zonder, met daaroverheen alleen de records die
   afwijken. De kern krijgt nooit een lokaal volgnummer: de wachtrij vervangt een verwijzing bij toepassen door de
   voorlopige sleutel en bij samenstellen door de definitieve.

## B. De handelingen

| Handeling | Wat hij doet | Vervalt als |
|---|---|---|
| `nieuw` (id, soort, velden) | zet `soort` en alle meegegeven velden, elk met de sleutel van de handeling; per veld regel A4; per meegegeven tekstveld een eigen `voort` (meestal leeg) | als geheel: de soort is onbekend. Per veld: de waarde is ongeldig (dat veld vervalt, de rest geldt) |
| `zet` (id, veld, waarde) | zet de waarde als de sleutel hoger is dan wat er staat; bestaat het record nog niet, dan ontstaat een onvolledig record | de waarde is ongeldig voor een bekend veld (veldtabel G); het veld is `soort` |
| `zet` van een tekstveld (met `voort`) | regel D3 | zoals `zet` |
| `noem` (id, veld, `voort`) | noemt alleen andere versies (weggooien, regel D3) en is zelf nooit tekst | het veld is geen tekstveld |
| `vink` (id, hooguit 999 vakjes: regel, volgnr, aan of uit) | zet voor elk genoemd vakje het vinkveld `vink.<regel>.<volgnr>`; regel A4 | per vakje: regel of volgnr past niet in het patroon; als geheel: geen enkel vakje is geldig |
| `volgorde` (ouder, ids) | hetzelfde als een `zet` van het veld `volgorde` op elk genoemd id, met de sleutel van de handeling: (ouder, 1), (ouder, 2), …; wat niet genoemd is, houdt zijn waarde; een id dat twee keer genoemd is, krijgt de laatste plek | de ouder is geen geldig id of ?-id. Een genoemd id dat niet in het patroon past of met `0` begint, wordt overgeslagen; de rest geldt |

Voor `nieuw`, `zet`, `noem` en `vink` geldt: past het id niet in het id-patroon (G), of begint het met `0`, dan
vervalt de handeling. Een `nieuw` zonder ouderveld geldt; de ouder telt dan als onbekend (C3). Een veld waarvan de
naam niet in het patroon past of de waarde geen tekst is, vervalt (G).

Weggooien en terugzetten zijn een `zet` van `weg`; afronden en weer openen een `zet` van `klaar`; verplaatsen een
`zet` van het ouderveld. Een ouderveld mag naar elk geldig id wijzen (ook onbekend, weggegooid of van de verkeerde
soort): de effectieve ouder lost dat op (regel C3). Een handeling `instelling` bestaat in deel 1 niet.

## C. De boom

1. **Soorten en ouders:** context; map (ouderveld `context`); lijst (`map`); item (`lijst`).
2. **Volledig** is een record waarvan `soort` gevuld is. `soort` komt alleen uit een `nieuw`; bij twee `nieuw`s op
   hetzelfde id houdt `soort` de laagste sleutel. Een onvolledig record is onzichtbaar en gaat mee in de basis.
3. **De effectieve ouder** van een knoop met ouder O:
   - O is volledig, van de goede soort en niet weggegooid → O;
   - O is volledig, van de goede soort en weggegooid → de ?-knoop die O vervangt, onder de effectieve ouder van O;
   - O is een geldig `0`-id van het goede niveau → die ?-knoop;
   - anders (onbekend, onvolledig, verkeerde soort, ontbrekend, of een `0`-id met een verkeerde staart) → de ?-knoop
     van dat niveau onder Context?.
4. **?-knopen** zijn afgeleid en nooit opgeslagen: Context? = `000`; Map? van context C = `0` + C; Lijst? van map M =
   `0` + M. Een ?-knoop heeft als ouder het id na de `0`; voor zijn plaats geldt C3 als voor een gewone knoop. Een
   `0`-id is geldig als ouder als het id na de `0` een volledige context of map is, of zelf een geldig `0`-id van
   dat niveau (zo is `00` + C de Lijst? van de Map? van C). Een ?-knoop is nooit weggegooid en alleen in beeld als hij
   zichtbare kinderen heeft.
5. **Zichtbaar** is een record dat volledig is en waarvan `weg` leeg is. Weggegooide ouders maken het niet
   onzichtbaar: het verschijnt in de ?-knoop.
6. **Weggooien wijzigt alleen `weg` van dat ene record.** Kinderen worden nooit gewijzigd. Een weggegooide context,
   map of lijst blijft het volledige record. Wijzigingen op een weggegooid record worden toegepast.
7. **Volgorde.** Het veld `volgorde` draagt (ouder, plek); het geldt alleen als die ouder gelijk is aan de waarde
   van het ouderveld (voor contexten is de ouder `000`). Sorteren binnen één ouder:
   - contexten: met een geldige plek oplopend, dan zonder plek; gelijke op id;
   - mappen en lijsten: eerst de favorieten (`fav` = `1`), met een geldige plek oplopend, dan zonder plek, gelijke
     op id; dan de overige op naam, gelijke op id; dan die met `prio` = `laag`, op naam. Voor niet-favorieten telt
     `volgorde` niet. De naam is de geldende tekst (zonder naam: als lege tekst vooraan). De volgorde op naam is een
     weergave, mag per apparaat verschillen en zit in geen enkele hash.

## D. Samenlopen, tekst en vinkjes

1. **Zelfde gewone veld, twee profielen:** de hoogste sleutel wint, stil.
2. **Verschillende velden van hetzelfde record:** beide gelden.
3. **Tekstvelden** (`naam`, `notitie`, `link.<kenmerk>`):
   - de **vergelijkingsbasis** van een veld is wat het scherm toonde bij het openen of, als het veld daarna ververst
     is, bij het laatste verversen (tekst en getoonde vinkstanden). Het klad bewaart de vergelijkingsbasis naast de
     tekst en de `voort`;
   - een tekst-`zet` wordt alleen gestuurd als de tekst bij opslaan verschilt van de vergelijkingsbasis. Verschillen
     ze alleen in de stand van vakjes, dan gaat er geen tekst-`zet` (alleen de `vink` van D4);
   - een tekst-`zet` draagt **`voort`**: de sleutels van de teksten waarop hij voortbouwt. Dat is de tekst die de
     geldende was toen het bewerkscherm openging, plus de andere versies die het scherm op dat moment niet toonde
     (gelijk aan de geldende, of leeg), plus de andere versies die de gebruiker in dat scherm zelf weggooide. Komt er
     een nieuwere tekst van dat veld binnen terwijl het scherm open is en er in dat veld nog niets getypt is, dan
     verversen het veld en zijn `voort`; zodra er getypt is, niet meer. Wat daarna binnenkomt, staat er niet in;
   - tekst in een `nieuw` heeft een lege `voort`, tenzij het id lokaal al bestaat (F1): dan de geldende en de
     niet-getoonde andere versies, zoals bij het openen van een bewerkscherm;
   - een tekst is **genoemd** als een andere tekst of een `noem` van dat veld hem in `voort` heeft;
   - de **geldende tekst** is de niet-genoemde tekst met de hoogste sleutel; elke andere niet-genoemde tekst is een
     **andere versie**. Zijn er geen niet-genoemde teksten, dan is het veld leeg en zijn er geen andere versies (de
     app maakt zo'n toestand niet: een `voort` verwijst alleen naar een lagere sleutel);
   - een andere versie weggooien zonder de tekst te wijzigen is een `noem`;
   - de stand bewaart per tekstveld: de niet-genoemde teksten met hun sleutel, en **alle genoemde sleutels**, ook
     nadat de tekst binnen is geweest. Een tekst waarvan de sleutel genoemd is, wordt nooit bewaard. Verder niets;
   - een andere versie die gelijk is aan de geldende, of leeg is terwijl de geldende gevuld is, wordt niet getoond
     en niet geteld (een regel van het scherm);
   - een andere versie is alleen te lezen, en toont de vinkstanden uit zijn eigen tekst.
   "Genoemd" is de vereniging van alle `voort`s, dus de uitkomst is op elk profiel gelijk. Een gewone opslag haalt
   een andere versie nooit weg. Kosten: één sleutel per tekstwijziging bij het record.
4. **Vinkjes:**
   - de stand van een vakje is een eigen veld: `vink.<regel>.<volgnr>`. Een regel met een vakje is wat de app nu als
     vinkregel herkent. `regel` is FNV-1a (32 bits, 8 hex-tekens in kleine letters) over de UTF-8 bytes van de
     regeltekst na het vakje, in de opgeslagen vorm (na het opschonen van de notitie en met `[^kenmerk]`), zonder
     spaties aan begin en eind. `volgnr` telt van boven naar beneden de regels met een vakje en dezelfde hash, vanaf
     1;
   - **getoond** wordt per vakje: heeft het vinkveld een sleutel (ook als de waarde leeg is: uit), dan de waarde van
     het vinkveld; anders de stand in de geldende tekst. Wie een notitie leest, leest hem door de ene functie;
   - een tik in de leesstand is één `vink`;
   - **opslaan in het bewerkscherm** vergelijkt de nieuwe opgeslagen tekst met de vergelijkingsbasis (D3). Voor elk
     vakje (regel, volgnr) in de nieuwe tekst: kwam (regel, volgnr) in de vergelijkingsbasis niet voor, of stond het
     daar in een andere stand, dan gaat de stand uit de nieuwe tekst mee in één `vink` (alle vakjes samen). Voor
     de andere vakjes gaat er niets mee. Dit geldt ook als de tekst zelf niet verandert;
   - vinkvelden worden niet opgeruimd.
   Zo blijft een vinkje staan dat tijdens het bewerken van een ander apparaat binnenkomt, krijgt een opnieuw getypte
   regel geen oud vinkje mee, en klopt het als je op één apparaat een van twee gelijke regels weghaalt. Bekend en
   geaccepteerd: is op een ander apparaat de regeltekst gewijzigd of de eerste van twee gelijke regels verwijderd,
   dan landt een vinkje niet of op de andere gelijke regel; een botsing van de hash binnen één notitie raakt één
   vinkje. Nooit tekst.
5. **Twee keer `nieuw` met dezelfde naam:** twee records.
6. **Een `zet`, `noem`, `vink` of `volgorde` die eerder binnenkomt dan de `nieuw` van zijn record:** onvolledig
   record, tot de `nieuw` er is.

## E. Gedaan en de prullenbak (deel 1: alleen weergave)

1. **`herhaalt(record)`:** `aard` is actie, `datum` is geldig, en `herhaal` past bij de periode van `datum` (de
   tabel `HERHAAL_BIJ` van de app). **`isAfgerond(record)`:** `klaar` is gevuld en niet `herhaalt(record)`. Deze
   functies gebruiken `stukVan`, het tellen en het scherm.
2. **De prullenbak** toont records waarvan `weg` gevuld is en de hlc van `weg` jonger is dan 90 dagen. Wat ouder is,
   staat achter "Ouder tonen", uit de eigen gegevens. Er wordt niets verplaatst of weggehaald.
3. **Niets verdwijnt.** Er is in deel 1 geen handeling of procedure die een record uit de stand haalt.

## F. Besloten punten

1. **Afronden van een herhalende actie** (met `datum` D op dat moment, letterlijk) is, in één ronde:
   - een `nieuw` van een gedaan item met id = het id van de actie + `.` + D (aaneengeschakeld) en de velden: `aard`,
     `naam`, `notitie` (de opgeslagen tekst met de getoonde vinkstanden erin), `lijst`, `datum` = D, `klaar`, `weg`
     leeg, `volg` (altijd genoemd; leeg als niet gekozen), `van` = het id van de actie, `herhaalde` = de herhaling,
     `maanddag` (de gewenste dag, als die er is), `gemaakt`, `linkvolgorde` en elk `link.<kenmerk>`. Niet: `herhaal`,
     `herhaalNa`;
   - op de actie zelf: `zet` van `datum` (de volgende keer), zo nodig `maanddag`, `uitgesteld` leeg, en `klaar` (het
     moment van deze afronding).
   Ronden twee profielen dezelfde keer af, dan maken ze hetzelfde id en geldt per veld regel A4: één regel in Gedaan.
   **Terugtikken**, als dit de laatste keer is (er is geen zichtbaar afgerond item met dezelfde `van` en een latere
   `datum`) en `klaar` van de actie gelijk is aan `klaar` van dit item: de actie terug naar D
   (`datum`, `klaar` leeg, `maanddag` zoals vóór het afronden) en `weg` gevuld op het gedane item. Anders (de actie
   is intussen opnieuw afgerond): alleen `klaar` leeg op het gedane item; het is dan een gewone open actie. Opnieuw
   afronden voor D zet `weg` weer leeg. Bekend en geaccepteerd: vinkvelden en links die al op dat gedane item
   stonden, blijven staan; dubbel afronden met verschillende vinkstanden kan een andere versie van de notitie geven.
2. **Favoriet en volgorde na een verhuizing:** de knoop blijft favoriet en komt achteraan bij de favorieten van de
   nieuwe ouder (zijn `volgorde` geldt daar niet, regel C7).
3. **Herhalen uitzetten** in het bewerkscherm stuurt, als `klaar` gevuld is, ook `klaar` leeg.

## G. Veldtabel

Geldigheid gaat per veldnaam en hangt niet van de soort af (A6). Leeg mag overal behalve waar het erbij staat. Elk
veld is een tekst. De kolom Soorten zegt waar het veld getoond wordt.

| Veld | Soorten | Geldige waarde | Bijzonder |
|---|---|---|---|
| `soort` | alle | context, map, lijst, item | alleen in `nieuw`; regel C2 |
| `context` / `map` / `lijst` | map / lijst / item | een geldig id of `0`-id | ouderveld; regel C3 |
| `naam` | alle | tekst zonder regeleinde, hooguit 1.000 bytes | tekstveld (D3); een record zonder naam toont een vaste tekst |
| `notitie` | alle | tekst, hooguit 100.000 UTF-8 bytes in de opgeslagen vorm | tekstveld (D3); verwijzingen als `[^kenmerk]` |
| `link.<kenmerk>` | alle | een veilige https-link | tekstveld (D3); kenmerk = 4 tekens uit a-z en 0-9 |
| `linkvolgorde` | alle | kenmerken met een spatie ertussen | |
| `vink.<regel>.<volgnr>` | alle | `1` of leeg | regel = 8 hex-tekens; volgnr = 1 t/m 999 zonder voorloopnul; D4 |
| `weg` | alle | een tijdstip (voor de weergave) | de leeftijd telt op de hlc van het veld |
| `volgorde` | context, map, lijst | een id of ?-id, één spatie, een getal van 1 t/m 9999 zonder voorloopnul | regel C7 |
| `kleur` | context, map | een sleutel uit de vaste reeks | |
| `tags` | context, map, lijst | zoals nu (`#werk #prive`) | |
| `fav` | map, lijst | `1` | |
| `prio` | item, map, lijst | hoog, laag | bij map en lijst betekent laag het blok Overig |
| `aard` | item | actie, notitie (leeg = actie) | gewoon veld; omzetten is een `zet` |
| `datum` | item | een dag, week, maand, kwartaal of jaar | |
| `herhaal` | item | week, maand, kwartaal, halfjaar, jaar | telt alleen als het bij de datum past (E1) |
| `herhaalNa` | item | `1` | |
| `maanddag` | item | 1 t/m 31 | |
| `klaar` | item | een tijdstip (voor de weergave) | het jaarstuk volgt de hlc van het veld |
| `vast`, `inbox`, `volg`, `permanent` | item | `1` | |
| `uitgesteld` | item | `1` of een dag | |
| `van` | item | een id, ook een afgeleid id | herkomst van een afgerond item |
| `herhaalde` | item | zoals `herhaal` | alleen weergave, op een gedaan item |
| `gemaakt` | alle | een tijdstip | het huidige `op`/`opu` |

**Ids.** Een id is 3 tot 12 tekens uit a-z en 0-9 en begint niet met `0` (de overstap hernoemt een bestaand id dat
wel met `0` begint), gevolgd door nul tot drie keer `.` + een geldige periode (het afgeronde item van een herhalende
actie; een teruggetikt item kan zelf weer herhalen). Een ?-id is naar de vorm `000`, `0000`, `00000`, of één of twee
keer `0` gevolgd door een id; of het ook als ouder klopt, beslist C4 tegen de stand.

**Veldnamen en waarden.** Een veldnaam is 1 tot 40 tekens uit a-z, A-Z, 0-9 en de punt, en begint met een letter;
anders vervalt het veld. Een veldnaam die met `vink.` of `link.` begint en niet in zijn patroon past, vervalt. Een
waarde die geen tekst is, of van een onbekend veld langer dan 100.000 bytes, vervalt. Opschonen van naam en notitie
doet wie schrijft; het is geen geldigheidsregel. Een tijdstip is `JJJJ-MM-DDTUU:MM` in de lokale tijd van het
apparaat dat het zette, alleen voor de weergave; `gemaakt` neemt het huidige `op`.

De overige patronen (tijdstip, periode, veilige link, kleuren) zijn die van de huidige `SCHEMA` in doen.html. Bij de
bouw wordt deze tabel de nieuwe `SCHEMA`, veld voor veld vergeleken met de oude, en een kerntest pint hem vast.

Vervallen velden van de oude versie: `archief`, `ontv`, `gew`, `op`, `opu` (wordt `gemaakt`), `link` (wordt de eerste
`link.<kenmerk>`), `soort` in de betekenis actie/notitie (wordt `aard`), en `vast` van een map (wordt afgeleid). De
gedeelde instellingen (`archief.bewaren`, `gedaan.bewaren`, `opruimen.tot`) vervallen: er wordt niets opgeruimd.

## H. De klok

1. **Bij het maken** krijgt een handeling een voorlopige hlc: de klok van het apparaat plus de laatst bekende
   correctie, maar minstens `gezien` + 1. **`gezien`** is de hoogste hlc uit toegepaste logbestanden van andere
   profielen, uit de kop van de basis en uit de eigen samengestelde logbestanden; eigen wachtende handelingen tellen
   niet mee. De handeling onthoudt lokaal de ruwe klok van het apparaat (`klok`) en `gezien` van dat moment; die
   twee gaan niet mee in het logbestand.
2. **Bij het vastleggen in IndexedDB,** in dezelfde transactie: de voorlopige hlc = max(voorlopig, laatst
   vastgelegde eigen hlc + 1). Zo lopen twee vensters van één profiel niet door elkaar.
3. **Samenstellen** gebeurt alleen met een tijd van OneDrive die in de laatste 15 minuten gemeten is, terwijl de
   klok van het apparaat sinds die meting niet versprongen is. Anders blijven de handelingen wachtend (zonder
   verbinding valt er toch niets te versturen). De wachtende handelingen h1..hk worden dan begrensd met één functie,
   `begrens(wachtend, correctie, tijdOneDrive, laatsteEigen)`, waarin laatsteEigen de hoogste hlc is in de eigen
   samengestelde logbestanden (verstuurd of niet):
   - wens_i = `klok`_i + correctie (een klok die achterliep, komt zo ook goed);
   - grens = tijdOneDrive + 5 minuten;
   - van boven naar beneden: n_k = min(wens_k, grens); n_i = min(wens_i, n_(i+1) − 1);
   - van beneden naar boven, met n_0 = laatsteEigen: n_i = max(n_i, `gezien`_i + 1, n_(i−1) + 1).
   De volgorde blijft, elke hlc is uniek en hoger dan de vorige van dit profiel. Botsen onder- en bovengrens, dan
   wint de ondergrens (hooguit zo ver als een ander al voorlag). Daarna krijgt een `voort` die naar een wachtende
   eigen tekst wees zijn definitieve sleutel, ligt de tekst van het logbestand vast en wordt er niet opnieuw
   begrensd. De lokale stand kan na het begrenzen anders uitkomen dan ervoor; dat is de bedoeling.
4. **Een hlc te ver vooruit** kan door regel H3 alleen nog door een fout ontstaan. Lezers passen hem gewoon toe (zo
   kan er niets uiteenlopen of wegvallen); de bewaking geeft de rode stip als een logbestand een hlc heeft van meer
   dan een dag na zijn aanmaaktijd in OneDrive.
5. **Bekend en geaccepteerd:** verspringt de klok van een apparaat terwijl het offline is, dan kan één correctie de
   handelingen van vóór de sprong niet op hun echte tijd zetten; ze komen op `gezien` + 1 uit. De volgorde blijft en
   er ontstaat niets in de toekomst, maar op gewone velden kunnen ze stil verliezen van wat anderen sindsdien deden.
   Het gewone geval: een laptop start na een lege accu met een verkeerde klok, je werkt offline, en het systeem
   herstelt de klok vóór de app meet. Een sprong binnen één sessie vangt de app op (hij vergelijkt de klok van het
   apparaat met de doorlopende klok van de pagina); een sprong terwijl de app dicht was, niet.

## I. Samenpersen (in de wachtrij, vóór het samenstellen)

- Direct opeenvolgende wachtende `zet`s op hetzelfde veld van hetzelfde record worden één: de laatste waarde, met de
  `klok` en `gezien` van de laatste. Staat er een andere handeling op dat record tussen (bijvoorbeeld een `vink`),
  dan niet.
- Bij een tekstveld alleen als de latere L de eerdere E in `voort` heeft. De nieuwe `voort` is (`voort` van L zonder
  E) verenigd met de `voort` van E. Elke verwijzing naar E (in de wachtrij, in een open bewerkscherm, in het klad)
  wordt vervangen door de `voort` van E.
- Een `voort` naar een wachtende eigen tekst verwijst naar het lokale volgnummer tot het samenstellen.

## J. Tests die bij deze tabel horen

- De generator van willekeurige handelingen maakt ook ongeldige en onmogelijke: een `noem` op de geldende tekst, een
  kring in `voort`, een `zet` op een `0`-id, een veld van de verkeerde soort, twee handelingen met dezelfde sleutel
  en een andere waarde (gewoon veld, tekstveld, vinkveld, `soort`).
- Eigenschapstests op elke handeling: elke volgorde van toepassen geeft dezelfde stand; twee keer toepassen geeft
  hetzelfde; elke snede geeft dezelfde stand (orakel: afspelen van alle handelingen zonder basis); een herhaalde
  handeling met dezelfde sleutel in een ander logbestand verandert niets.
- Elke rij van tabel B en elke regel C tot en met I als vast scenario.
- Tekst: de invariant (elke getypte tekst is de geldende, een andere versie, of genoemd in de `voort` van een tekst
  of `noem` die na hem kwam); T1, T2 (`voort` T1), T3 (`voort` T1) in elke volgorde, en T1 opnieuw na T2; een gewone
  opslag terwijl er een andere versie is; een tekst die binnenkomt terwijl het bewerkscherm openstaat, vóór en na
  het eerste typen; verversen gevolgd door een vinkje of een tekst van het andere apparaat, en dan opslaan; een
  klad dat later wordt hervat; een ongewijzigde notitie opslaan terwijl elders de notitie is bewerkt; alleen een
  vakje omzetten in het bewerkscherm; samenpersen terwijl een
  ander venster nog naar de opgeslokte tekst verwijst; een klad dat na het versturen van zijn basis wordt
  opgeslagen.
- Vinkjes: een tik op een ander apparaat terwijl het bewerkscherm openstaat (beide richtingen, ook twee vensters);
  een regel weghalen en later opnieuw typen; `[x]` typen; een hele notitie plakken; twee gelijke regels op één
  apparaat (de eerste weghalen, een nieuwe erboven typen); een vinkveld dat leeg is tegenover een vinkveld dat
  ontbreekt.
- De boom: een ?-knoop onder een weggegooide map; gestapelde ?-ids; een ouder die eerst onvolledig is; de sortering
  van C7 met en zonder favorieten en na een verhuizing; een `nieuw` met één ongeldig veld en zonder ouderveld.
- Geen record verdwijnt, in geen enkel scenario.
- De klok: de eigenschappen van `begrens` (oplopend, boven `gezien`, boven laatsteEigen, onder de grens tenzij de
  ondergrens wint); +1 uur en drie dagen offline (alles op de echte tijd); −1 maand offline met hetzelfde veld op
  twee profielen (orakel: de latere echte tijd wint); samenstellen zonder verse meting (er ontstaat geen
  logbestand); een samengesteld, niet verstuurd bestand gevolgd door een tweede; een klok die onderweg verspringt
  (uitkomst volgens H5); twee profielen met gelijke hlc op hetzelfde veld.
- Herhalen: het afgeleide id voor elke soort periode; afronden op twee profielen; terugtikken en opnieuw afronden;
  terugtikken met `maanddag` en van een oudere keer; drie keer afronden binnen één minuut en de eerste
  terugtikken; een teruggetikt item herhalend maken en afronden; `herhaal` zonder datum; herhalen uitzetten na een
  afronding.

## K. Niet in deel 1 (krijgt eigen regels bij de bouw van die stap)

- Echte koude stukken (met een index van koude ids, en de regel dat een handeling op een koud id het stuk ophaalt).
- `vernietig` en Definitief verwijderen (met het hele record in "niet toegepast" bij een late handeling).
- De terugzetbasis, ook zonder verbinding, en Ongedaan maken (met een lijst van verdwenen ids).
- Een tak terugzetten als kopie.
- Opruimen van logbestanden, koppen en stukken in OneDrive, met het logarchief; opruimen van oude genoemde sleutels.
- Gedaan bijhouden als grens, en gedeelde instellingen (de handeling `instelling`).
- Een lezersregel die een logbestand met een hlc te ver vooruit weigert.

## L. Het formaat van een handeling en een logbestand

```
Sleutel in tekst      "<hlc als decimaal getal>.<profiel>"      bv. "1797673456789.k3m9x2ab"
Profiel-id            8 tekens uit a-z en 0-9, niet beginnend met 0; `omzet` is gereserveerd
Handeling             { a: "nieuw", id, s: soort, v: { veld: waarde, … }, vt: { tekstveld: [sleutel, …] }, h }
                      { a: "zet", id, v: veld, w: waarde, h }          bij een tekstveld erbij: vt: [sleutel, …]
                      { a: "noem", id, v: veld, vt: [sleutel, …], h }
                      { a: "vink", id, k: [[regel, volgnr, 0 of 1], …], h }
                      { a: "volgorde", o: ouder, ids: [id, …], h }
                      p (profiel) alleen als het afwijkt van het logbestand (een letterlijk herhaalde handeling, A8)
Logbestand            { f: formaat, rv: regelversie, p: profiel, nr, hs: [handeling, …], hash }
In de wachtrij erbij  volgnr, klok, gezien (gaan niet mee in het logbestand)
```

`h` is de hlc; `vt` is `voort`. De controle "binnen één profiel is elke hlc hoger dan de vorige" geldt bij het lezen
van een logbestand niet voor handelingen met een eigen `p`. De canonieke vorm van een stuk en de hash van stukken,
logbestanden en de kop (SHA-256, niet de FNV van de vinkregels) horen bij de opslagtabel, vóór stap C.
