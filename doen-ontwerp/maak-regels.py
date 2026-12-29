"""Maakt regels-uit-tests.md: elke regel van de nieuwe sync zoals de tests hem bewaken, per testbestand, in volgorde.
Draaien vanuit de hoofdmap:   python3 doen-ontwerp/maak-regels.py
Niets met de hand wijzigen in het resultaat: wijzig de naam van de test."""
import re, os
hier = os.path.dirname(os.path.abspath(__file__)); top = os.path.dirname(hier)
BESTANDEN = [('sync', 'De kern: sleutels, records, samenvoegen, tekst, vinkjes, volgorde, boom, wachtrij, basis'), ('opslag', 'Het toestel: laden, tikken, versturen, ophalen, herstel, basis, opruimen'),
             ('schil', 'De schil: de opslag in de browser en de vensters'), ('verkeer', 'Het verkeer met OneDrive en het ritme'), ('overzet', 'De oude gegevens overzetten en teruglezen'),
             ('vertaal', 'Wat de schermen doen vertalen naar de nieuwe sync'), ('meeloop', 'Meelopen: vergelijken'), ('meeloper', 'Meelopen: de aansturing'), ('bron', 'De bron voor de schermen'), ('bronnet', 'De bron met OneDrive eronder'), ('samen', 'Meelopen: twee toestellen, dagenlang')]
uit = ['# De regels van de nieuwe sync, zoals de tests ze bewaken', '', 'Gemaakt met maak-regels.py uit de namen van de tests; niet met de hand wijzigen. De codes (AR17, BY10) horen bij de hoofdstukken van de regeltabel.', '']
n = 0
for naam, titel in BESTANDEN:
    t = open(os.path.join(top, naam + '-tests.cjs'), encoding='utf-8').read()
    uit += ['## ' + titel + ' (' + naam + '-tests.cjs)', '']
    for m in re.finditer(r"^controle\((['`])((?:\\.|(?!\1).)*)\1", t, re.M):
        uit.append('- ' + m.group(2).replace("\\'", "'")); n += 1
    uit.append('')
open(os.path.join(hier, 'regels-uit-tests.md'), 'w', encoding='utf-8').write('\n'.join(uit))
print(n, 'regels')
