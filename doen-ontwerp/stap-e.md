# Stap E — backup en terugzetten

De proef wordt al echt gebruikt; daarom komt de backup vóór de rest van het bewerkscherm. Dit vervangt hoofdstuk 11 van logboeken-plan.md waar het anders is.

## Besloten

- **Eén bestand met alle records**, ingedeeld als een eerste basis op OneDrive, met een controlegetal. Geen logbestanden, wachtrij of tellers erin: terugzetten is opnieuw beginnen met deze records, en daar is de inhoud genoeg voor.
- **Een CSV erbij** met alleen open en gevolgde acties en wat vastgezet is. Van de notities straks alleen de permanente; zolang die er niet zijn, de vastgezette.
- **Een halve backup bestaat niet:** is nog niet alles opgehaald of is het bestand niet terug te lezen, dan komt er geen.
- **Opnieuw beginnen heeft geen knop meer.** De overstap begint met de gegevens van de proef, niet met die van de gewone app (voorgelegd 30 december).

## Delen

1. **Gebouwd** (bronnet-tests, DOM 5zH3). De backup maken.
2. **Gebouwd** (DOM 5zGT, 5zGX en de grote controle 5zGW). Terugzetten: een bestand kiezen, zien van wanneer het is en hoeveel erin zit, bevestigen. Daarna hebben alle apparaten precies die stand.
   - Terugzetten is een nieuwe genummerde map op OneDrive met de records uit de backup als begin. Pas als die er helemaal staat, stapt dit apparaat over; de andere volgen. Lukt het niet, dan verandert er
     niets, en een half begin telt voor niemand.
   - Elk apparaat bewaart bij het overstappen wat het had, ook wat nog niet verstuurd was (Van vóór het terugzetten). De keuzes van het apparaat blijven.
   - Ontbreken de gegevens op OneDrive, dan wordt met dezelfde weg de stand van dit apparaat de nieuwe.
3. **Gebouwd** (DOM 5zH4, doen-tests). Elke dag vanzelf, naar OneDrive (besloten 30 december: dan is er geen toestemming voor een map nodig), in de map backups naast die van de sync. Het eerste apparaat
   dat die dag open is maakt hem, twintig tellen na het openen of later; lukt het niet, dan een uur later weer, en na een week een melding. In Instellingen, onder Gegevens, staat de lijst; een tik zet terug. De lokale backup blijft met de hand. Aantallen: 14 per dag, 8 per week, 12 per maand; hetzelfde bestand als de lokale, zonder CSV.
