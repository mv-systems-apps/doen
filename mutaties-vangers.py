"""Welk testdeel vangt welke schermmutatie (15 dec). mutaties-dom.py draait dat deel eerst, zodat een mutatie meestal
binnen seconden gevangen is in plaats van na bijna de hele reeks; vangt het deel hem niet meer, dan volgen de andere
delen zoals altijd (de uitkomst verandert dus niet, alleen de duur).

   python3 mutaties-vangers.py log1 [log2 ...]    vangers uit de uitvoer van mutaties-dom.py bijwerken (ook uit de
                                                  logs van GitHub, met de tijd vooraan, en uit de bestanden van
                                                  VANGERS_UIT: "naam<tab>deel"); latere bestanden winnen; namen die
                                                  niet meer bestaan gaan eruit.

's Nachts op GitHub leert de reeks zelf: elk stuk schrijft zijn vangers weg (VANGERS_UIT, als artefact) en de volgende
nacht leest hij de artefacten van de vorige runs eerst in (zie .github/workflows/mutaties.yml)."""
import json, os, re, sys
hier = os.path.dirname(os.path.abspath(__file__))
PAD = os.path.join(hier, 'mutaties-vangers.json')
REGEL = re.compile(r'^(?:\d{4}-\d\d-\d\dT[\d:.]+Z )?(.+?) : \d+ rood \(gevangen door (\w+)\)\s*$')
def lezen():
    try: return json.load(open(PAD, encoding='utf-8'))
    except FileNotFoundError: return {}
if __name__ == '__main__':
    v = lezen(); n = 0
    for f in sys.argv[1:]:
        if not os.path.isfile(f): continue  # een lege map (geen artefact)
        for l in open(f, encoding='utf-8', errors='replace'):
            l = l.rstrip('\n'); m = REGEL.match(l)
            if m: v[m.group(1)] = m.group(2); n += 1
            elif l.count('\t') == 1 and l.split('\t')[1]: k, d = l.split('\t'); v[k] = d; n += 1
    src = open(os.path.join(hier, 'mutaties-dom.py'), encoding='utf-8').read()
    ns = {'__file__': os.path.join(hier, 'mutaties-dom.py')}; exec(src.split("t = open(os.path.join(hier, 'doen.html')")[0], ns)  # alleen de lijst M
    namen = {m[0] for m in ns['M']}
    weg = [k for k in v if k not in namen]
    for k in weg: del v[k]
    json.dump(dict(sorted(v.items())), open(PAD, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print('%d regels gelezen, %d vangers bekend, %d oude namen weg' % (n, len(v), len(weg)))
