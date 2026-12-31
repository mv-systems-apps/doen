# Tweede volledige review van de nieuwe sync (31 december)

Gelezen: de proef, de bron, het verkeer met OneDrive, de opslag op het apparaat, vertalen, teruglezen en vanzelf bewaren. Het rekenwerk van de samenvatting en het opruimen deels, de kern niet
opnieuw (die is in de eerdere reviews gelezen); beide zijn wel met nieuwe toevalsreeksen gedraaid.

## Zwaar beproefd

- Twee en drie apparaten, dagen willekeurig gebruik met uitval, sluiten, herstellen en een backup terugzetten, en tegelijk typen in hetzelfde item. De laatste reeks: 15 van de 15 rondes met drie
  apparaten goed, 536 keer getypt waarvan ruim 300 keer met een botsing; geen woord kwijt.
- Eerdere rondes waren een paar keer rood door de test: hij las de eerste andere versie voor het venster openging, en wachtte niet tot de prullenbak en de andere versies overal gelijk waren. Hersteld.
- De rekentests met zes andere toevalsreeksen: geen fout in de app. Een paar tests zijn gemaakt voor hun vaste reeks (een vast kenmerk, een minimum aantal gevallen); de snelheidsnormen zijn rood als er
  veel tegelijk draait.

## Fouten, elk nagespeeld

1. **Toevoegen terwijl er even geen bron is gaat stil verloren.** In een tweede venster in de anderhalve seconde voor het herladen na een terugzetting, tijdens het opstarten, of als de opslag niet open
   ging. Het invoervak wordt leeg alsof het gelukt is (proefHandelen zonder proefBron). Het eerste geval is nagespeeld, de andere twee volgen uit dezelfde regel code. Voorstel: bewaren op de tweede plek (proefWacht) en na het openen uitvoeren; lukt dat niet, de melding met Kopiëren.
2. **Een te grote tekst wordt stil niet bewaard.** Een notitie boven 100 kB of een naam boven 1.000 tekens blijft in het veld staan, maar na sluiten is hij weg; alleen het logboek weet het. Voorstel:
   dezelfde fout onder het veld als bij een verkeerde link, en bij toevoegen een melding.
3. **Meegaan met een teruggezette backup terwijl de kopie niet te maken is.** Dan gaat wat nog niet verstuurd was verloren (proefLeeg logt en gaat door). Voorstel: dan de leesbare tekst bewaren, en lukt ook
   dat niet, dan niet meegaan.
4. **Op twee apparaten tegelijk een backup terugzetten.** De verliezer gooit de nieuwe map van de winnaar weg (proefTerugzetten na 'stond'). Voorstel: bij 'stond' niets weggooien, maar meegaan.

De punten 1 tot en met 4 zijn hersteld (DOM 5zH8, bouwlog 18oa).

## Ontbreekt nog

5. **Wat bij herstellen opzij gaat is nergens te zien** (een beschadigde wijziging, of een die niet aangenomen werd). Besloten was één lijst Niet gelukt. Alleen bij een beschadigde opslag. Kan na de overstap; tot dan
   minstens een regel in het logboek.
6. Lukt de samenvatting een week niet, dan is dat niet te zien. Alleen gevolg: OneDrive wordt niet opgeruimd. Kan na de overstap.
7. Van vóór het terugzetten blijft maar één kopie staan; de dagbackups vangen dat op. Kan na de overstap.

## Voor de overstap

- De proef wordt de gewone stand; dezelfde opslag en dezelfde map op OneDrive, dus niets om te zetten.
- **Het beginnen met de gewone gegevens moet eruit.** Nu zet een apparaat dat op OneDrive niets vindt de oude gegevens neer. Na de overstap zijn die verouderd.
- Afmelden is in de proef verborgen en moet terug, met alles wat daarbij van het apparaat weg moet.
- Meelopen, de knop Proef openen en de oude sync eruit; als aparte stap, na een paar dagen goed gebruik.
