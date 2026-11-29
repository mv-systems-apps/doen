"""Mutaties op het bewerkscherm (stap 9 en 10, half jaar), gevangen door de DOM-tests 5z84 t/m 5z88. Faalt als een mutatie niet aangrijpt of niet
wordt gevangen.   python3 mutaties-dom.py"""
import subprocess, os, shutil, tempfile, sys
hier = os.path.dirname(os.path.abspath(__file__))
M = [
 ("van blijft", "  if (notitie && huidig && huidig.van) h.push(", "  if (false) h.push("),
 ("klaar blijft", "  if (notitie && huidig && huidig.klaar) h.push(", "  if (false) h.push("),
 ("datum blijft bij notitie", "datum: notitie ? '' : bd.datum,", "datum: bd.datum,"),
 ("geen ongedaan", "  if (omgezet && notitie && (o.datum || wasAf))", "  if (false)"),
 ("lijst niet opgeslagen", "link, lijst, datum:", "link, datum:"),
 ("omzetten telt niet als wijziging", "bd.soort !== soortVan(o) || ", ""),
 ("lijstveld ook zonder context", "  $('lijstVeld').hidden = !bd.context;", "  $('lijstVeld').hidden = false;"),
 ("bewerkscherm volgt wijzigingen van elders niet (fout van voor stap 8)", "  if (nu && bd.oud && bd.oud !== nu) {", "  if (nu && bd.oud && bd.oud.id !== nu.id) {"),
 ("vertrek wacht niet op ontvang", "    return i === -1 ? l : l.slice(0, i);", "    return l;"),
 ("vertrek blijft na mislukte ontvang", "    if (h.actie !== 'ontvang' || gelukt.has(h.paar)) continue;", "    continue;"),
 ("dubbele id niet rechtgezet", "  if (dubbel.length) setTimeout(() => dubbelRechtzetten(dubbel), 0);", ""),
 ("verplaatsen: naam in doel niet aangevuld", "vrijeNaam(naam, doelM.items, o.id, herkomstVan(o.b || ''))", "naam"),
 ("verplaatsen: terug naar de eigen context zonder de eigen lijst", "  if (id === (bd.oud.b || '')) bd.lijst = bd.oud.lijst || '';", ""),
 ("verplaatsen offline zonder kopie toegestaan", "    if (!navigator.onLine) { sluitMelding('m-context'", "    if (false) { sluitMelding('m-context'"),
 ("half jaar in de lijst als halfjaar", "a.herhaal === 'halfjaar' ? 'half jaar' : a.herhaal", "a.herhaal"),
 ("geen knop ½ jr", "h === 'halfjaar' ? '½ jr' : ", ""),
 ("verwijderen: wacht niet op de Ongedaan-tijd", "  const i = rij.findIndex((h) => h && h.wacht > Date.now());", "  const i = -1;"),
 ("verwijderen: bestand weg voor de items in doen.json staan", "(h.actie === 'vertrek' || h.actie === 'bestandWeg') && wachtrij.some(", "(h.actie === 'vertrek') && wachtrij.some("),
 ("verwijderen: afgeronde gaan ook mee", "  const mee = Array.from(m.items.values()).filter((r) => !isAfgerond(r));", "  const mee = Array.from(m.items.values());"),
 ("verwijderen: geen [Huis] bij een bezette naam", "    record.naam = vrijeNaam(r.naam, verz, r.id, c.naam);", "    record.naam = r.naam;"),
 ("elders verwijderd: toch versturen", "  if (b && !kent && !wachtrij.some((h) => h.actie === 'bestandWeg' && doelVan(h) === b)) return contextEldersWeg(b, voorDit());", ""),
 ("actieve lijst: nieuw niet in de lijst", "al ? { lijst: al.id } : {}, aangemaakt()", "aangemaakt()"),
 ("actieve lijst: tik op de naam klapt ook", "  kop.addEventListener('click', (e) => { if (!nm.contains(e.target) && !(extra && extra.contains(e.target))) klik(); });", "  kop.addEventListener('click', () => klik());"),
 ("actieve lijst: verwijderde lijst blijft actief", "return id && m && m.lijsten.has(id) ? m.lijsten.get(id) : null; }", "return id && m ? m.lijsten.get(id) || { id, naam: '?' } : null; }"),
 ("contextscherm blijft open bij een ander tabblad", "  if (cs.id) contextSluiten();\n", ""),
 ("contextscherm: bolletje opent in plaats van kiezen", "  if (e.target.closest('.bolknop')) kiesContext(r.dataset.id);", "  if (false) kiesContext(r.dataset.id);"),
 ("bestaande lijstnaam dubbel", "    if (al) { kies(al.id); return; }", ""),
 ("nieuwe lijst meteen gemaakt", "    bd.nieuweLijst = { id: nieuweId(), naam };", "    bd.nieuweLijst = { id: nieuweId(), naam }; handelen([{ actie: 'nieuw', soort: 'lijst', b, id: bd.nieuweLijst.id, velden: { naam } }]);"),
 ("nieuwe lijst nooit gemaakt", "if (al) lijst = al.id; else voor.push(", "if (al) lijst = al.id; else (() => {})("),
]
t = open(os.path.join(hier, 'doen.html'), encoding='utf-8').read()
d = tempfile.mkdtemp(); shutil.copy(os.path.join(hier, 'sw-doen.js'), d)
slecht = 0
for naam, a, b in M:
    if a not in t: print(naam, ': grijpt niet aan'); slecht += 1; continue
    open(os.path.join(d, 'doen.html'), 'w', encoding='utf-8').write(t.replace(a, b, 1))
    r = subprocess.run(['node', os.path.join(hier, 'doen-dom.cjs')], env=dict(os.environ, APP=os.path.join(d, 'doen.html'), DEEL='5z81,5z84,5z85,5z86,5z87,5z88', NODE_PATH=os.environ.get('NODE_PATH', '')), capture_output=True, text=True)
    rood = [l for l in r.stdout.splitlines() if l.startswith('FOUT ')]
    print(naam, ':', len(rood), 'rood'); slecht += 0 if rood else 1
sys.exit(1 if slecht else 0)
