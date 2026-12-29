# Stap D: de schermen op de nieuwe sync

Opnieuw opgeschreven op 29 december 2026.

## 1. Waar we staan

- De nieuwe sync (kern, toestel, venster, verkeer, ritme) is af. Geen scherm gebruikt hem.
- D1 (heen en terug), D2 (schrijven) en D2b (meelopen) zijn gebouwd. Het meelopen staat standaard uit.
- De schermen lezen per map een model (`modelVan(b)`) en schrijven handelingen in de oude vorm via `handelen(hs)`: 12 soorten actie (nieuw, zet, weg, terug, vervang, volgorde,
  archief, vertrek, ontvang, bestandWeg, logZet, instelling).
- De naad is benoemd en bewaakt (NAAD en LEKKEN in doen-tests.cjs). De lijsten mogen niet groeien; de lekken zijn nog niet gedicht.

## 2. Wat er gebouwd moet worden

1. **Lezen:** uit de nieuwe stand per map het model in de vorm die de schermen kennen (het blok Teruglezen doet dit al). Alleen opnieuw opbouwen wat een wijziging raakt.
2. **Schrijven:** van oude naar nieuwe handelingen, plus afronden en terugtikken via de kern (het blok Vertalen doet dit al).
3. **Aansturen:** start, venster, ritme, verbergen, terugkomen, aanmelden.
4. **Tonen:** het wolkje, de rode stip, Instellingen › Synchroniseren, Niet gelukt, andere versies.
5. **Rust op het scherm** bij binnenkomende wijzigingen (logboeken-plan.md).
6. **Hernoemen** naar Archief, als laatste.

## 3. Besloten

- **Volgorde:** eerst laten meelopen, dan de schermen omzetten.
- **Meelopen:** alleen één regel in Instellingen met Gegevens kopiëren, geen rode stip.
- **Dezelfde naam op twee toestellen:** beide blijven staan. Een ongedaan gemaakte verwijdering geeft het item zoals het nu is.
- **Een toestel dat nog niet alles heeft** (de eerste keer, of na Herstellen): geen half overzicht. Ophalen… met hoe ver; valt de verbinding weg, dan Geen verbinding, en hij gaat
  vanzelf verder. Iets nieuws toevoegen kan intussen wel.
- **Niet gelukt:** één lijst voor alles wat niet verwerkt kon worden, ook wat na Herstellen opzij bleef. Per regel de naam, de tekst en Kopiëren; een kruisje haalt hem weg. Alleen te
  zien als er iets in staat.
- **Automatisch bewaren** in het bewerkscherm komt meteen in D4, in delen voor te leggen. De knop Opslaan verdwijnt; bewaren gebeurt meteen op het toestel, synchroniseren mag wachten
  tot het scherm verlaten wordt.
- **Andere versie van een tekst:** één regel onder de notitie (Andere versie, toestel, tijd). Een tik opent een venster met die tekst, alleen lezen, met gemarkeerd wat anders is, en
  Kopiëren en Weggooien. Hij blijft staan tot hij weggegooid wordt. In de lijst hetzelfde icoon bij het item. Zijn de teksten gelijk, dan is er niets te zien.
- **Lijst van toestellen** (naam, laatst gezien, Vergeten): nu niet, onthouden voor na live. Een toestel dat niet meer meedoet houdt niets tegen.
- **Map verwijderen:** alleen `weg` op de map; de lijsten blijven en komen onder Zonder map.
- **Rode stip** alleen als de gebruiker iets moet doen of gegevens gevaar lopen; een tik opent Instellingen › Synchroniseren. Eén blok bovenaan: titel, één regel, één knop; de rest
  grijze regels; geen uitleg.
- **Herstellen:** één tik, geen bevestiging; eerst bewaren wat er stond en wat wachtte. Niet vanzelf bij een verschil tussen toestellen. Ook altijd in Instellingen, zonder melding.
- **Verschil tussen toestellen:** stip, Herstellen en Gegevens kopiëren. Een basis lukt een week niet: stip en Gegevens kopiëren.
- **Na twee keer herstel op een dag:** stil met de stip, tot "toch herstellen". Leeggehaalde map: stil met de stip.
- **Niet bewaard op het toestel:** meteen de stip. Veel wachtend: vanaf 2.000, of langer dan een dag terwijl er internet is. Geen stip bij de eerste keer dat een logbestand ontbreekt.
- `syncStand()` is de enige ingang voor het tonen.
- Belangrijk en vastgezet gaan bij afvinken niet mee; volgen gaat bij terugtikken wel mee.
- Terugtikken van een afgevinkte keer geeft altijd een losse actie; de herhaling loopt door.

## 4. Eisen uit eerdere stappen, nog te bouwen

- Afvinken in één stap: één functie die uitrekent én in de wachtrij zet.
- Een item zonder lijst in map M: `lijst` = `0` + M, nooit leeg.
- Een open bewerkscherm zet bij een nieuwe id zijn voort om met `verhuisd`; hetzelfde na een herstel.
- "Er wacht iets" komt uit `toestelStaat`, niet uit het ritme. `terug()` ook als een venster weer de baas wordt.
- Meldingen van het venster die een plek nodig hebben: geladen, ververst, overgenomen, nietBewaard, bewaard, staat, versie, rem, hersteld, geweigerd.
- Lukt op een nieuw toestel het ophalen van de basis niet, dan heet de ronde nu toch klaar en probeert hij het pas weer na opnieuw openen. Voor de schermen moet hij het vaker proberen.
- Een herhalende actie waarvan je de datum terugzet, schuift na afronden door voorbij keren die al gedaan zijn. De oude app deed zo'n keer nog eens.
- Krijgt een map een context, dan moet zijn favorietplek mee (`volgorde` met `000` geldt daar niet meer).

## 5. Volgorde

**Besloten (29 december): eerst de huidige schermen op de nieuwe sync laten draaien, dan pas scherm voor scherm verbouwen.** Het lezen gaat via het blok Teruglezen en het schrijven via het blok
Vertalen, achter een verborgen schakelaar die uit staat. Tegen: een deel van het vertaalwerk gaat er later weer uit.

1. D1, D2 en D2b: klaar.
2. **D3-0, de proef:** de schermen op de nieuwe sync in de tests, zonder OneDrive. Meten hoeveel van de bestaande schermtests zo slagen, en waarom de rest niet. Valt het tegen, dan toch per scherm.
3. **D3-1:** de schakelaar in de app, met het echte verkeer, het venster en het tonen van de toestand.
4. **Archief op één laag** (stap-d3.md), daarna het bewerkscherm (D4) en de andere schermen.
5. De tweede volledige review, vóór live.

## 6. Na de overstap

- **Tags als eigen veld van een item** (besloten 30 december): een tagvak zoals bij mappen en lijsten, met meer tags; bij twee apparaten wint de laatste. De tags uit de notities gaan dan eenmalig naar dat veld. Het
  nieuwe bewerkscherm (D4) houdt er plek voor. Nog te kiezen: wat er gebeurt met een tag midden in een zin.
