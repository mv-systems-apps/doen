"""Snelle controle (een seconde): grijpt elke mutatie nog aan? Elke mutatie moet zijn stukje code precies één keer
in doen.html vinden. Niet gevonden: de code is veranderd en de mutatie moet mee. Meer dan één keer: de mutatie
verandert misschien een andere plek dan bedoeld. Een anker staat alleen op code (geen /* of //) en is minstens 25
tekens lang. Draait in de gewone testrun, zodat de lange mutatieloop (mutaties.py,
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


import re
COMMENTAAR = re.compile(r'/\*|\*/|(?<![:\\])//')  # // na : (https://) of \ (regex) is geen commentaar
MIN_ANKER = 25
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
        # Ankers alleen op code en niet te kort (review techniek punt 11): commentaar verandert zonder dat de code verandert,
        # en een kort stukje kan na een wijziging ongemerkt ergens anders passen.
        if COMMENTAAR.search(van): print('%s: %s: anker bevat commentaar' % (bestand, n)); fout += 1
        if len(van.strip()) < MIN_ANKER: print('%s: %s: anker korter dan %d tekens' % (bestand, n, MIN_ANKER)); fout += 1
    print('%s: %d mutaties' % (bestand, len(m)))
# Elk DOM-testdeel moet in DELEN staan (of in TRAAG), anders draait het nooit in de mutatieloop.
import glob, re
mdom = open(os.path.join(hier, 'mutaties-dom.py'), encoding='utf-8').read()
delen = re.search(r"^DELEN = '([^']*)'", mdom, re.M).group(1).lower().split(',')
traag = ast.literal_eval(re.search(r"^TRAAG = (\[[^\]]*\])", mdom, re.M).group(1))
for f in sorted(glob.glob(os.path.join(hier, 'tests', 'dom-*.cjs'))):
    for titel in re.findall(r"deel\('([^']+)'\)", open(f, encoding='utf-8').read()):
        nr = titel.split(' ')[0].lower()
        gevonden = nr in delen if re.match(r'^\d[0-9a-z]*$', nr) else any(x in titel.lower() for x in delen if not re.match(r'^\d', x))
        if not gevonden and nr not in [x.lower() for x in traag]: print('mutaties-dom.py: deel %s staat niet in DELEN (of TRAAG)' % titel.split(' ')[0]); fout += 1
print('OK' if not fout else '%d FOUT(EN)' % fout)
sys.exit(1 if fout else 0)
