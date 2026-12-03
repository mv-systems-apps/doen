"""Snelle controle (een seconde): grijpt elke mutatie nog aan? Elke mutatie moet zijn stukje code precies één keer
in doen.html vinden. Niet gevonden: de code is veranderd en de mutatie moet mee. Meer dan één keer: de mutatie
verandert misschien een andere plek dan bedoeld. Draait in de gewone testrun, zodat de lange mutatieloop (mutaties.py,
mutaties-dom.py) niet pas na uren op zoiets stukloopt.   python3 mutaties-controle.py   (exitcode 1 bij een fout)"""
import ast, os, sys

hier = os.path.dirname(os.path.abspath(__file__))
app = open(os.environ.get('APP') or os.path.join(hier, 'doen.html'), encoding='utf-8').read()


def lijst(bestand, naam):
    """De mutaties uit een script, zonder het uit te voeren: de toewijzing naam = [...] als letterlijke waarde."""
    boom = ast.parse(open(os.path.join(hier, bestand), encoding='utf-8').read())
    for knoop in boom.body:
        if isinstance(knoop, ast.Assign) and any(isinstance(d, ast.Name) and d.id == naam for d in knoop.targets):
            return ast.literal_eval(knoop.value)
    raise SystemExit(bestand + ': geen lijst ' + naam)


fout = 0
for bestand, naam in (('mutaties.py', 'MUTATIES'), ('mutaties-dom.py', 'M')):
    m = lijst(bestand, naam)
    namen = set()
    for x in m:
        n, van = x[0], x[1]
        if n in namen: print('%s: dubbele naam: %s' % (bestand, n)); fout += 1
        namen.add(n)
        keer = app.count(van)
        if keer != 1: print('%s: %s: %s' % (bestand, n, 'grijpt niet aan' if keer == 0 else '%d keer gevonden' % keer)); fout += 1
    print('%s: %d mutaties' % (bestand, len(m)))
print('OK' if not fout else '%d FOUT(EN)' % fout)
sys.exit(1 if fout else 0)
