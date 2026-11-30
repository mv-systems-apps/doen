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
 ("lijstveld ook zonder map", "  $('lijstVeld').hidden = !bd.map;", "  $('lijstVeld').hidden = false;"),
 ("bewerkscherm volgt wijzigingen van elders niet (fout van voor stap 8)", "  if (nu && bd.oud && bd.oud !== nu) {", "  if (nu && bd.oud && bd.oud.id !== nu.id) {"),
 ("vertrek wacht niet op ontvang", "    return i === -1 ? l : l.slice(0, i);", "    return l;"),
 ("vertrek blijft na mislukte ontvang", "    if (h.actie !== 'ontvang' || gelukt.has(h.paar)) continue;", "    continue;"),
 ("dubbele id niet rechtgezet", "  if (dubbel.length) setTimeout(() => dubbelRechtzetten(dubbel), 0);", ""),
 ("verplaatsen: naam in doel niet aangevuld", "vrijeNaam(naam, doelM.items, o.id, herkomstVan(o.b || ''))", "naam"),
 ("verplaatsen: terug naar de eigen map zonder de eigen lijst", "  if (id === (bd.oud.b || '')) bd.lijst = bd.oud.lijst || '';", ""),
 ("verplaatsen offline zonder kopie toegestaan", "    if (!navigator.onLine) { sluitMelding('m-map'", "    if (false) { sluitMelding('m-map'"),
 ("half jaar in de lijst als halfjaar", "const HERHAAL_KORT = { dag: 'dag', week: 'wk', maand: 'mnd', kwartaal: 'kw.', halfjaar: '½ jr', jaar: 'jr' };", "const HERHAAL_KORT = { dag: 'dag', week: 'wk', maand: 'mnd', kwartaal: 'kw.', jaar: 'jr' };"),
 ("geen knop ½ jr", "h === 'halfjaar' ? '½ jr' : ", ""),
 ("verwijderen: wacht niet op de Ongedaan-tijd", "  const i = rij.findIndex((h) => h && h.wacht > Date.now());", "  const i = -1;"),
 # (30 nov) 'bestand weg voor de items in doen.json staan' vervalt als mutatie: het vangnet in bestandWegDoen (A1) vangt
 # dezelfde volgorde nu op; die wordt getest met 'A1: verwijderen zonder verse controle'.
 ("verwijderen: afgeronde gaan ook mee", "  const mee = Array.from(m.items.values()).filter((r) => !isAfgerond(r));", "  const mee = Array.from(m.items.values());"),
 ("verwijderen: geen [Huis] bij een bezette naam", "    record.naam = vrijeNaam(r.naam, verz, r.id, c.naam);", "    record.naam = r.naam;"),
 ("elders verwijderd: toch versturen", "  if (b && !kent && !wachtrij.some((h) => h.actie === 'bestandWeg' && doelVan(h) === b)) return mapEldersWeg(b, voorDit());", ""),
 ("actieve lijst: nieuw niet in de lijst", "al ? { lijst: al.id } : {}, aangemaakt()", "aangemaakt()"),
 ("actieve lijst: tik op de naam klapt ook", "  kop.addEventListener('click', (e) => { if (!nm.contains(e.target) && !(extra && extra.contains(e.target))) klik(); });", "  kop.addEventListener('click', () => klik());"),
 ("actieve lijst: verwijderde lijst blijft actief", "return id && m && m.lijsten.has(id) ? m.lijsten.get(id) : null; }", "return id && m ? m.lijsten.get(id) || { id, naam: '?' } : null; }"),
 ("mapscherm blijft open bij een ander tabblad", "  if (cs.id) mapSluiten();\n", ""),
 ("mapscherm: bolletje opent in plaats van kiezen", "  if (e.target.closest('.mapknop')) kiesMap(r.dataset.id);", "  if (false) kiesMap(r.dataset.id);"),
 ("zoeken: afgeronde voor open", "    secties.push([b, m, open.concat(af)]);", "    secties.push([b, m, af.concat(open)]);"),
 ("zoeken: ontbrekende mappen niet ophalen", "    for (const b of model.mappen.keys()) sync.zoek.add(b);", ""),
 ("zoeken: + doet ook met /", "  if (naam[0] === '#' || naam[0] === '/') { inp.blur(); return; }", "  if (naam[0] === '#') { inp.blur(); return; }"),
 ("zoeken: terug niet naar het zoeken", "v.value = q; v.dispatchEvent(new Event('input')); return true; });", "return true; });"),
 ("kop: Mappen toont de map", "  $('kopNaam').textContent = c ? c.naam : opLijsten && model && model.mappen.size ? 'Map?' : 'Doen';", "  $('kopNaam').textContent = huidigeMap() ? huidigeMap().naam : 'Doen';"),
 ("kop niet bijgewerkt bij tabwissel", "  $('balk-doen').hidden = naam !== 'doen';\n  kopTekenen();\n", "  $('balk-doen').hidden = naam !== 'doen';\n"),
 ("nieuwe map kiest en gaat naar Lijsten", "  handelen([{ actie: 'nieuw', soort: 'map', b: '', id, velden: { naam } }]);\n  mapAanwijzen(id);", "  handelen([{ actie: 'nieuw', soort: 'map', b: '', id, velden: { naam } }]);\n  kiesMap(id);"),
 ("mapscherm zonder balk", "  deelOpen($('mapScherm'), 'balk-mappen');", "  deelOpen($('mapScherm'), '');"),
 ("mapscherm: lijsten niet gefilterd", "  const zicht = Array.from(m.lijsten.values()).filter((l) => !z || zoekVorm(l.naam).indexOf(z) !== -1);", "  const zicht = Array.from(m.lijsten.values());"),
 ("mapscherm: geen treffers", "  const treffers = z && q[0] !== '#' && q[0] !== '/' ? mapTreffers(inhoud, cs.id, q) : false;", "  const treffers = false;"),
 ("mapscherm: actie in de gekozen map", "    handelen(metDoel([{ actie: 'nieuw', soort: 'item', id, velden: Object.assign({ naam }, soort === 'notitie' ? { soort: 'notitie' } : {}, al ? { lijst: al } : {}, aangemaakt()) }], b));", "    handelen(metDoel([{ actie: 'nieuw', soort: 'item', id, velden: Object.assign({ naam }, soort === 'notitie' ? { soort: 'notitie' } : {}, al ? { lijst: al } : {}, aangemaakt()) }], gekozen));"),
 ("mapscherm: geen actieve lijst", "    const al = actieveLijsten[b] && m.lijsten.has(actieveLijsten[b]) ? actieveLijsten[b] : '';", "    const al = '';"),
 ("mapscherm: placeholder blijft Map", "  const v = $('mapTekst'); vakLeeg(v); v.blur(); mapBalk('Lijst, actie of notitie');", "  const v = $('mapTekst'); vakLeeg(v); v.blur();"),
 ("Lijsten biedt weer Lijst aan", "plusKeuze('doenTekst', () => ['actie', 'notitie'],", "plusKeuze('doenTekst', () => ['actie', 'notitie', 'lijst'],"),
 ("geen linkteken bij een map", "  if (veiligeLink(c.link)) r.querySelector('.nm').appendChild(heeftLink());", ""),
 ("geen notitie onder de mapkop", "  if (c.notitie || ml) { const n = document.createElement('div');", "  if (false) { const n = document.createElement('div');"),
 ("terug uit treffer niet naar het mapscherm", "  alleZoek.laag = laagOpen(() => { alleZoek.laag = null; if (terug) { terug(); return true; }", "  alleZoek.laag = laagOpen(() => { alleZoek.laag = null;"),
 ("A1: verwijderen zonder verse controle", "    if (missen.length) {\n      if (h && h.hid) verstuurd.add(h.hid);", "    if (false) {\n      if (h && h.hid) verstuurd.add(h.hid);"),
 ("A3: eigen nieuwe map telt als elders verwijderd", "    || wachtrij.some((h) => h.soort === 'map' && h.id === b && (h.actie === 'nieuw' || h.actie === 'terug'));", "    || false;"),
 ("A6: vertrek blijft na weggooien doelmap", "  const weg = (h) => doelVan(h) === b || (!!h.paar && paren.has(h.paar) && (h.actie === 'vertrek' || h.actie === 'bestandWeg'));", "  const weg = (h) => doelVan(h) === b;"),
 ("A4: wachtrij van een ander venster overschreven", "      if (!anders) { schrijf(); return; }", "      { schrijf(); return; }"),
 ("statusbalk blijft kobalt", "  const tc = document.querySelector('meta[name=\"theme-color\"]'); if (tc) tc.setAttribute('content', c ? kleurVan(c) : KLEUR_HEX.leisteen);", ""),
 ("A8: bewerkscherm dicht bij andere map", "  if (itemVan(o)) return;\n", ""),
 ("A11: backup bekijken leest acties", "  inhoudEl.appendChild(regel('Items', m.items.size));", "  inhoudEl.appendChild(regel('Items', m.acties.size));"),
 ("stap 12: nieuwe map zonder bestand", "  for (const [b, k] of kopieen) if (k && !k.fileId && uit.indexOf(b) === -1) uit.push(b);", ""),
 ("stap 12: backups alleen doen.json", "    else if (m) uit.push(Object.assign({}, i, { b: m[1], datum: m[2] + '-' + m[3] + '-' + m[4] }));", ""),
 ("stap 12: terugzetten altijd doen.json", "    const gelukt = await terugzetten(new TextDecoder().decode(bytes), true, b.b || '');", "    const gelukt = await terugzetten(new TextDecoder().decode(bytes), true, '');"),
 ("stap 12: geen voor_terugzetten per bestand", "function voorNaam(b) { return b ? 'doen_' + b + '_voor_terugzetten.json' : VOOR_TERUGZETTEN; }", "function voorNaam(b) { return VOOR_TERUGZETTEN; }"),
 ("stap 12: lokale backup zonder ronde", "    await wachtOpRonde(20000);", ""),
 ("stap 12: ontbrekende map niet gemeld", "  if (v.ontbreken.length) sluitMelding('m-lokaal-ontbreekt',", "  if (false) sluitMelding('m-lokaal-ontbreekt',"),
 ("stap 12: mappen uit de backup vervangen nieuwere", "      for (const [id, r] of nu) if (!terug.model.mappen.has(id)) { terug.model.mappen.set(id, r); erbij++; }", ""),
 ("stap 12: verwijderde map niet terug", "      setTimeout(() => handelen([{ actie: 'terug', soort: 'map', b: '', id: b, record }]), 0);", ""),
 ("stap 12: offline vervang achteraan", "    if (eerste !== -1 && eerste < i) { wachtrij.splice(i, 1); wachtrij.splice(eerste, 0, h); }", ""),
 ("stap 12: vervang zonder voor-stand", "      if (vervangt && !(await OPSLAG.vervangen(appMap, voorNaam(b), remoteTekst)))", "      if (false && !(await OPSLAG.vervangen(appMap, voorNaam(b), remoteTekst)))"),
 ("stap 12: offline zonder oranje", "  if (o.oranje) k.querySelector('.bewerkknoppen .knop:last-child').classList.add('oranje');", ""),
 ("stap 12: melding blijft na versturen", "  if (!wachtrij.some((h) => h.actie === 'vervang')) meldingWeg('m-terug-wacht');", ""),
 ("punt 2: verplaatsen zonder basis", "  handelen(metDoel(voor, doel).concat(verplaatsPaar(o.id, record, o.b || '', doel, oorspronkelijk)));", "  handelen(metDoel(voor, doel).concat(verplaatsPaar(o.id, record, o.b || '', doel)));"),
 ("punt 2: na niet in de wachtrij", "  for (const r of ronde.resultaten) if (r.na && r.na.length) for (const z of r.na) wachtrij.push(Object.assign({ hid: willekeurig(6) }, z));", ""),
 ("punt 3: niet doorsturen", "      wachtrij.push(Object.assign({}, z.h, { b: naar, hid: willekeurig(6) })); door = true;", "      door = false;"),
 ("punt 3: geen zoekronde", "    } else if (!z.gezocht && navigator.onLine && model && model.mappen.size) { z.gezocht = true; zoeken = true; nog.push(z); }", "    }"),
 ("punt 5: regel niet onthouden", "  if (nieuw.some((h) => h.soort === 'map')) mapRegelsBij();", ""),
 ("punt 5: items blijven in Map?", "  const ids = g && g.ok ? Array.from(g.model.items.keys()).filter((id) => model && model.items.has(id)) : [];", "  const ids = [];"),
 ("punt 5: dubbel ook bij verwijderde map", "  const dubbel = dubbeleIds([['', model]].concat(Array.from(modellen).filter(([b]) => model.mappen.has(b))));", "  const dubbel = dubbeleIds([['', model]].concat(Array.from(modellen)));"),
 ("punt 6: leeg beginnen wist mappen", "  else for (const [id, r] of mappenVangnet()) start.mappen.set(id, r);", ""),
 ("punt 7: verwijderen niet vers", "    await wachtOpRonde(15000);\n    if (!al) sync.zoek.delete(id);", "    if (!al) sync.zoek.delete(id);"),
 ("punt 7: offline oude kopie toch", "  } else if (Date.now() - (kopieVan(id).tijd || 0) > 864e5) {", "  } else if (false) {"),
 ("punt 8: / niet in de notitie", "  const past = zoekerOok(q);\n", "  const past = zoeker(q);\n"),
 ("punt 8: geen stukje notitie", "    if (st) { const n = document.createElement('span'); n.className = 'wanneer stukje'; n.textContent = st; rij.querySelector('.tekstknop').appendChild(n); }", ""),
 ("afvinken: toch een melding", "    handelen(hs);\n    /* Geen melding met Ongedaan maken", "    handelen(hs); ongedaanMelding([{ vet: a.naam }, ' afgerond.'], () => {}, 'm-af-');\n    /* Geen melding met Ongedaan maken"),
 ("punt 12: Map? niet grijs", "<span class=\"tal\"></span>';\n    r.querySelector('.mapknop').setAttribute('aria-label', 'Zonder map'", "<span class=\"tal\"></span>';\n    r.querySelector('.nm').classList.remove('grijs'); r.querySelector('.mapknop').setAttribute('aria-label', 'Zonder map'"),
 ("punt 13: verplaatsmelding generiek", "    if (r) r.verplaatsGemeld = true;", "    if (r) r.verplaatsGemeld = false; continue;"),
 ("punt 14: mapscherm niet vers", "  else if (navigator.onLine && gekoppeld && Date.now() - (kopieVan(id).tijd || 0) > 60000) {", "  else if (false) {"),
 ("punt 16: alles opnieuw inlezen", "  if (g && g.k === k && g.sleutel === sleutel) {", "  if (false) {"),
 ("punt 17: regel weer een knop", "  if (!o.greep) r.querySelector('.nm').setAttribute('aria-label', c.naam + ' openen');", "  if (!o.greep) { r.querySelector('.nm').setAttribute('aria-label', c.naam + ' openen'); r.setAttribute('role', 'button'); }"),
 ("openen met: niet toegepast", "    openMetToepassen();\n", ""),
 ("openen met: verwijderde map blijft staan", "  else if (model && kopie) { openMet = ''; keuzeBewaren('openMet'); }", ""),
 ("koppen: naam niet ingekort", "  h.classList.add('kort');\n  const zet = () =>", "  const zet = () =>"),
 ("koppen: open vergeten bij opnieuw tekenen", "  zet();\n}\nfunction notitiePaneel", "  stand.kopVol = false; zet();\n}\nfunction notitiePaneel"),
 ("koppen: naam klapt niet", "  h.addEventListener('click', wissel);\n  zet();", "  zet();"),
 ("koppen: open blijft na ander scherm", "  cs.id = id; cs.volgorde = false; cs.kopVol = false;", "  cs.id = id; cs.volgorde = false;"),
 ("lezen: naam klapt niet", "    h.addEventListener('click', wissel);\n    h.addEventListener('keydown'", "    h.addEventListener('keydown'"),
 ("kort: deze week voluit", "w = d === nu ? (lang ? 'deze week' : 'nu')", "w = d === nu ? 'deze week'"),
 ("kort: week voluit", "  if (s === 'week') return (lang ? 'week ' : 'wk ')", "  if (s === 'week') return ('week ')"),
 ("bestaande lijstnaam dubbel", "    if (al) { kies(al.id); return; }", ""),
 ("nieuwe lijst meteen gemaakt", "    bd.nieuweLijst = { id: nieuweId(), naam };", "    bd.nieuweLijst = { id: nieuweId(), naam }; handelen([{ actie: 'nieuw', soort: 'lijst', b, id: bd.nieuweLijst.id, velden: { naam } }]);"),
 ("nieuwe lijst nooit gemaakt", "if (al) lijst = al.id; else voor.push(", "if (al) lijst = al.id; else (() => {})("),
 # 30 nov avond: plus-keuze, tabel Lijsten, Vastgezet, Lijst? in het mapscherm
 ("plus-keuze: weer Lijst: voor de naam", "t.textContent = naam; s.appendChild(t);", "t.textContent = (k === 'lijst' ? 'Lijst: ' : '') + naam; s.appendChild(t);"),
 ("tabel Lijsten zonder icoon", "'<span class=\"lijstic\">' + LIJST_IC + '</span><span class=\"nm\"></span>", "'<span class=\"nm\"></span>"),
 ("vastgezet: geen lijst in de regel", "  if (a.open && a.vast) metLijstLabel(knop, a);\n", ""),
 ("vastgezet notitie: geen lijst in de regel", "  if (n.vast) metLijstLabel(", "  if (false) metLijstLabel("),
 ("vastgezet: punaise weer rechts", "    if (a.ster) rij.appendChild(m);", "    m.innerHTML += a.vast ? PIN(true) : ''; rij.appendChild(m);"),
 ("vastgezet: woord in de kop", "  if (kop && o.pin) {", "  if (false) {"),
 ("vastgezet: lijstnaam uit het geheugen", ", a.vast ? lijstNaamVan(a) : ''].join", "].join"),
 ("vastgezet notitie: lijstnaam uit het geheugen", "'n', x.vast ? lijstNaamVan(x) : ''", "'n'"),
 ("vastgezet: lijst niet achter de datum", "  if (w) w.replaceWith(regel), regel.appendChild(w);", ""),
 ("Lijst? ook tijdens zoeken", "  if (!z) mapLosBlok(inhoud, cs.id);", "  mapLosBlok(inhoud, cs.id);"),
 ("Lijst? niet dicht bij openen", "cs.losOpen = false; cs.losMax = PER;", "cs.losMax = PER;"),
 ("Lijst? gaat niet open na toevoegen", "  if (!lijst) cs.losOpen = true;\n", ""),
 ("mapscherm: tekst blijft na toevoegen", "  vakLeeg(vak);\n  tekenMapScherm();\n  oplichten($('mapScherm').querySelector(lijst", "  tekenMapScherm();\n  oplichten($('mapScherm').querySelector(lijst"),
 ("Lijst?: notities door de acties", ".sort(naam).concat(los.filter((r) => r.soort === 'notitie').sort(naam))", ".concat(los.filter((r) => r.soort === 'notitie')).sort(naam)"),
 ("Lijst?: lijst die niet bestaat telt als lijst", "!(r.lijst && m.lijsten.has(r.lijst))) los.push(r);", "!r.lijst) los.push(r);"),
 ("Lijst?: terug dicht", "mapOpenen(b); cs.losOpen = true; tekenMapScherm(); };", "mapOpenen(b); };"),
 ("Lijst?: lijst licht niet op", "querySelector(lijst ? '.maprij[data-id=\"' + lijst + '\"]' :", "querySelector(lijst ? '.maprij[data-id=\"x\"]' :"),
 ("laptop: niet onthouden", "laptop: { lees: (v) => { laptop = v === '1'; }", "laptop: { lees: (v) => { laptop = false; }"),
 ("kop: elders naar Mappen", "toonScherm($('scherm-doen').hidden ? 'doen' : 'mappen')", "toonScherm('mappen')"),
 ("kop: pijltje alleen op Lijsten", "  k.setAttribute('aria-label', opLijsten ? 'Map kiezen' : 'Naar Lijsten');", "  k.querySelector('svg:not(.appic)').style.display = opLijsten ? '' : 'none'; k.setAttribute('aria-label', opLijsten ? 'Map kiezen' : 'Naar Lijsten');"),
 ("laptop: niet toegepast bij starten", "    laptopToepassen();\n    openMetToepassen();", "    openMetToepassen();"),
]
t = open(os.path.join(hier, 'doen.html'), encoding='utf-8').read()
DELEN = '5z81,5z83,5z84,5z85,5z86,5z87,5z88,5z91,5z92,5z93,5z94,5z95,5z96,5z97,5z98,5z99,5z9l,5z49,5m'
def proef(m):
    naam, a, b = m
    if a not in t: return naam, None
    d = tempfile.mkdtemp(); shutil.copy(os.path.join(hier, 'sw-doen.js'), d)
    open(os.path.join(d, 'doen.html'), 'w', encoding='utf-8').write(t.replace(a, b, 1))
    r = subprocess.run(['node', os.path.join(hier, 'doen-dom.cjs')], env=dict(os.environ, APP=os.path.join(d, 'doen.html'), DEEL=DELEN, STOP='1', NODE_PATH=os.environ.get('NODE_PATH', '')), capture_output=True, text=True)
    rood = [l for l in r.stdout.splitlines() if l.startswith('FOUT ')]
    if not rood and r.returncode != 0: rood = ['gestopt met code %d' % r.returncode]
    shutil.rmtree(d, ignore_errors=True)
    return naam, rood
# Twee tegelijk (30 nov: met 80+ mutaties duurde het achter elkaar uren); de volgorde van de uitvoer blijft die van M.
from concurrent.futures import ThreadPoolExecutor
slecht = 0
with ThreadPoolExecutor(int(os.environ.get('PARALLEL', '2'))) as ex:
    for naam, rood in ex.map(proef, M):
        if rood is None: print(naam, ': grijpt niet aan', flush=True); slecht += 1; continue
        print(naam, ':', len(rood), 'rood', flush=True); slecht += 0 if rood else 1
sys.exit(1 if slecht else 0)
