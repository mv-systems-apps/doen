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
3. Bij opnieuw openen verder met dezelfde proefkopie, of telkens een verse: (open)
