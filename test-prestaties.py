"""Prestatiegrens als regressietest (review 3.4): 2000 acties (met notities, tags, periodes, herhalen, gedaan) en
500 regels in Archief in Chrome met 4x tragere processor (een middenklasse telefoon). Elke meting moet onder een ruime
grens blijven (zo'n 2,5x de stand bij het snoeien, stap 3); te traag = FOUT. Elke meting drie keer, de middelste telt
(review 15 dec: één toevallige uitschieter gaf soms een FOUT, telkens bij een andere meting).
Gebruik: python3 test-prestaties.py   (Chrome via playwright; APP=map met doen.html)
"""
import asyncio, http.server, threading, functools, json, sys, os
from playwright.async_api import async_playwright
from pw_hulp import KORT, stil  # wachten tot het scherm klaar is (zie pw_hulp.py)
H = type('S', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None})
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=os.environ.get('APP') or os.path.dirname(os.path.abspath(__file__))))
threading.Thread(target=srv.serve_forever, daemon=True).start()
N = int(os.environ.get('N', 2000))  # N=20000: eenmalige zware meting (grenzen gelden voor 2000)
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
DATA = """(N) => { gekoppeld = true; const v = datumTekst(new Date()); const hs = [];
  const H = ['', '', 'week', 'maand'];
  for (let i = 0; i < N; i++) { const id = 'ac' + String(i).padStart(5, '0'); const d = i % 3 ? verschuif(v, i % 60 - 10, 'dag') : (i % 7 ? '' : verschuif(v.slice(0, 7), i % 4, 'maand'));
    const velden = { naam: 'Actie ' + i + (i % 13 ? '' : ' bellen'), notitie: i % 5 ? '' : 'notitie #tag' + (i % 20) };
    if (d) { velden.datum = d; if (H[i % 4] && d.length === 10) velden.herhaal = H[i % 4]; }
    hs.push({ actie: 'nieuw', soort: 'item', id, velden });
    if (i % 4 === 1 && !velden.herhaal) hs.push({ actie: 'zet', soort: 'item', id, veld: 'klaar', oud: '', nieuw: verschuif(v, -(i % 30), 'dag') + 'T10:00' }); }
  for (let k = 0; k < 500; k++) hs.push({ actie: 'archief', soort: 'archief', id: 'hi' + String(k).padStart(4, '0'), naam: 'Actie ' + (k * 7 % N), tijd: verschuif(v, -Math.floor(k / 10), 'dag') + 'T10:' + String(k % 60).padStart(2, '0') });
  const t0 = performance.now(); handelen(hs); return performance.now() - t0; }"""
MEET = """async () => {
  const uit = {}; const m = (naam, f, voor) => { const ts = []; for (let i = 0; i < 3; i++) { if (voor && i) voor(); const t0 = performance.now(); f(); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); uit[naam] = Math.round(ts[1]); };
  const lay = () => document.body.offsetHeight;
  { const t = schrijfBestand(window.__doen.model); uit['rondgang gelijk'] = t === schrijfBestand(leesBestand(t).model) && !synchroniseer(t, [], new Date(), null).gewijzigd; }
  m('synchroniseer zonder wachtrij', () => synchroniseer(schrijfBestand(window.__doen.model), [], new Date(), null));
  m('bestand schrijven', () => schrijfBestand(window.__doen.model)); uit['bestand KB'] = Math.round(schrijfBestand(window.__doen.model).length / 1024);
  m('lezen + model', () => { const r = leesBestand(schrijfBestand(window.__doen.model)); });
  toonScherm('doen');
  for (const f of ['alles', 'nu', 'later', 'ooit', 'herhaal']) m('Doen filter ' + f, () => { lijstenStand.filter = f; tekenLijsten(); lay(); });
  lijstenStand.filter = 'alles';
  m('Doen alles (2e keer)', () => { tekenLijsten(); lay(); });
  const vak = document.getElementById('doenTekst');
  const typ = (t) => { vak.value = t; vak.dispatchEvent(new Event('input')); lay(); };
  vak.focus(); m('zoeken "b"', () => typ('b')); m('zoeken "be"', () => typ('be')); m('zoeken "bel"', () => typ('bel')); m('zoeken "#tag1"', () => typ('#tag1')); 
  /* Eén zoekfunctie (17 dec): in alle mappen met het blok Gedaan / Archief, : morgen, [ open vakjes. */
  m('zoeken "/bel" (alle mappen + gedaan)', () => typ('/bel')); uit['blok gedaan bij /bel'] = !!document.querySelector('#doenLijst [data-blok^="zoekgedaan"]');
  m('zoeken ":"', () => typ(':')); m('zoeken "["', () => typ('[')); m('zoeken "/["', () => typ('/[')); typ(''); vak.blur();
  m('één actie afvinken (handelen)', () => { actieAfvinken(acties.find((a) => a.open && !a.herhaal)); lay(); });
  m('  afgeleid()', () => afgeleid());
  m('  actieLijst', () => actieLijst(window.__doen.model));
  m('  tekenAlles()', () => { tekenAlles(); lay(); });
  m('  pasAllesToe 1 handeling', () => pasAllesToe(window.__doen.model, [{ actie: 'zet', soort: 'item', id: acties[5].id, veld: 'notitie', oud: acties[5].notitie || '', nieuw: 'x', t: tijdstipTekst(new Date()) }]));
  m('  bewaar-voorbereiding: JSON wachtrij', () => JSON.stringify(wachtrij));
  /* Typen in een notitie (14 dec, review): één toets in het bewerkscherm, ook met het taglijstje open. */
  { actieOpenen(acties[5].id); const v = document.getElementById('actieNotitie'); v.focus(); const typ = (t) => { v.value += t; v.setSelectionRange(v.value.length, v.value.length); v.dispatchEvent(new Event('input')); lay(); };
    typ('een regel tekst\\n'); m('notitie: een toets', () => typ('a')); typ('\\n#'); m('notitie: een toets met het taglijstje open', () => typ('t'), () => { v.value = v.value.slice(0, -1); v.dispatchEvent(new Event('input')); }); uit['taglijstje open'] = !document.getElementById('tagLijst').hidden; actieDicht(); }
  m('tab Instellingen', () => { toonScherm('instellingen'); lay(); }, () => { toonScherm('doen'); lay(); });
  m('tab Doen', () => { toonScherm('doen'); lay(); }, () => { toonScherm('instellingen'); lay(); });
  m('Archief openen', () => { gedaanOpenen('archief'); lay(); }, () => { gedaanSluiten(); lay(); });
  gedaanSluiten();
  return uit; }"""
# Een groot archief (13 dec, review): Gedaan bijhouden mag tot 5000 regels; meten met 5000, verdeeld over ruim een jaar.
GROOT = """async () => {
  const uit = {}; const m = (naam, f, voor) => { const ts = []; for (let i = 0; i < 3; i++) { if (voor && i) voor(); const t0 = performance.now(); f(); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); uit[naam] = Math.round(ts[1]); };
  const lay = () => document.body.offsetHeight, v = datumTekst(new Date()), hs = [];
  await handelen([{ actie: 'instelling', naam: 'archief', veld: 'bewaren', oud: instelling(window.__doen.model, 'archief', 'bewaren'), nieuw: '5000' }]);
  for (let k = 0; k < 4500; k++) hs.push({ actie: 'archief', soort: 'archief', id: 'hg' + String(k).padStart(4, '0'), naam: 'Gedaan ding ' + k, tijd: verschuif(v, -50 - Math.floor(k / 12), 'dag') + 'T11:' + String(k % 60).padStart(2, '0'), notitie: k % 3 ? '' : 'een notitie van gewone lengte #tag' + (k % 20) });
  await handelen(hs);
  uit['regels'] = window.__doen.model.archief.size;
  m('groot archief: Gedaan openen', () => { gedaanOpenen('archief'); lay(); }, () => { gedaanSluiten(); lay(); });
  m('groot archief: tekenen zonder verandering', () => { tekenLog(); tekenLog(); tekenLog(); tekenLog(); tekenLog(); }); // vijf keer: elke toets en elke sync roept het aan
  document.querySelector('#scherm-gedaan .alleskl').click(); lay(); // eerst alles dicht: de knop klapt pas open als er niets open staat
  m('groot archief: alles openklappen', () => { document.querySelector('#scherm-gedaan .alleskl').click(); lay(); }, () => { document.querySelector('#scherm-gedaan .alleskl').click(); lay(); });
  uit['maandkoppen'] = document.querySelectorAll('#scherm-gedaan .maandkop').length;
  const z = document.getElementById('gedaanZoek'), typ = (t) => { z.value = t; z.dispatchEvent(new Event('input')); lay(); };
  m('groot archief: zoeken "d"', () => typ('d')); m('groot archief: zoeken "ding 49"', () => typ('ding 49')); m('groot archief: zoeken "#tag1"', () => typ('#tag1')); 
  m('groot archief: zoeken "/ding 49" (alle mappen)', () => typ('/ding 49')); m('groot archief: zoeken "["', () => typ('[')); typ('');
  gedaanSluiten(); toonScherm('doen'); { const vak = document.getElementById('doenTekst'), t2 = (t) => { vak.value = t; vak.dispatchEvent(new Event('input')); lay(); };
    m('groot archief: Lijsten zoeken "ding 49" (met het blok)', () => t2('ding 49')); m('groot archief: Lijsten zoeken "/d" (alle mappen)', () => t2('/d')); t2(''); }
  gedaanSluiten();
  m('groot archief: lezen + model', () => { leesBestand(schrijfBestand(window.__doen.model)); });
  m('groot archief: synchroniseer zonder wachtrij', () => synchroniseer(schrijfBestand(window.__doen.model), [], new Date(), null));
  uit['bestand KB'] = Math.round(schrijfBestand(window.__doen.model).length / 1024);
  return uit; }"""
# Vijf mappen met elk 5000 regels in Archief (18 dec, review punt 17): zoeken in alle mappen (Lijsten en Gedaan) en [.
MAPPEN = """async () => {
  const uit = {}; const m = (naam, f, voor) => { const ts = []; for (let i = 0; i < 3; i++) { if (voor && i) voor(); const t0 = performance.now(); f(); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); uit[naam] = Math.round(ts[1]); };
  const lay = () => document.body.offsetHeight, v = datumTekst(new Date()), ids = [];
  for (let j = 0; j < 4; j++) {
    const id = 'pm00' + j; ids.push(id);
    await handelen([{ actie: 'nieuw', soort: 'map', b: '', id, velden: { naam: 'Map ' + j } }]);
    const hs = [];
    for (let k = 0; k < 5000; k++) hs.push({ actie: 'archief', soort: 'archief', id: 'p' + j + String(k).padStart(4, '0'), naam: 'Gedaan ding ' + k, tijd: verschuif(v, -50 - Math.floor(k / 12), 'dag') + 'T11:' + String(k % 60).padStart(2, '0'), notitie: k % 3 ? '' : '[ ] vak ' + k });
    await handelen(metDoel(hs, id));
  }
  uit['regels per map'] = ids.map((b) => { const mm = modelVan(b); return mm && mm.archief ? mm.archief.size : 0; }).join();
  toonScherm('doen');
  { const vak = document.getElementById('doenTekst'), t2 = (t) => { vak.value = t; vak.dispatchEvent(new Event('input')); lay(); };
    m('vijf mappen: Lijsten zoeken "/ding 49"', () => t2('/ding 49')); m('vijf mappen: Lijsten zoeken "/d"', () => t2('/d')); m('vijf mappen: Lijsten zoeken "/["', () => t2('/[')); t2(''); }
  gedaanOpenen('archief');
  { const z = document.getElementById('gedaanZoek'), typ = (t) => { z.value = t; z.dispatchEvent(new Event('input')); tekenLog(); lay(); }; // tekenLog: het tekenen zelf (het vak wacht even)
    const opnieuw = () => { gedaanStand.sleutel = ''; }; // elke meting echt tekenen (anders ziet tekenLog dezelfde sleutel)
    m('vijf mappen: Gedaan zoeken "/ding 49"', () => typ('/ding 49'), opnieuw); m('vijf mappen: Gedaan zoeken "/["', () => typ('/['), opnieuw); typ(''); }
  gedaanSluiten();
  return uit; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        pg = await b.new_page(viewport={'width':390,'height':800})
        cdp = await pg.context.new_cdp_session(pg)
        await pg.add_init_script(KORT); await pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/doen.html?oud'); await pg.wait_for_timeout(800)
        t = await pg.evaluate(DATA, N)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
        r = await pg.evaluate(MEET)
        groot = await pg.evaluate(GROOT)
        mappen = await pg.evaluate(MAPPEN)
        await b.close()
    # Stap 8: per 50 per blok; grenzen zo'n 2,5x de stand daarna.
    GRENS = {'synchroniseer zonder wachtrij': 120, 'lezen + model': 100, 'Doen filter alles': 100, 'Doen filter nu': 100,
             'Doen filter later': 180, 'Doen filter ooit': 100, 'Doen filter herhaal': 110, 'Doen alles (2e keer)': 110,
             'zoeken "b"': 140, 'zoeken "bel"': 80, 'zoeken "#tag1"': 80, 'één actie afvinken (handelen)': 180,
             '  tekenAlles()': 200, 'tab Doen': 130, 'Archief openen': 60,
             'zoeken "/bel" (alle mappen + gedaan)': 120, 'zoeken ":"': 60, 'zoeken "["': 40, 'zoeken "/["': 40,  # 17 dec: 46, 16, 7, 5 ms
             'notitie: een toets': 30, 'notitie: een toets met het taglijstje open': 90}  # gemeten 14 dec: 3 en 18-28 ms (zonder vertraging)
    fout = 0
    if r.get('taglijstje open') is not True: print('  FOUT het taglijstje ging niet open bij # in de notitie'); fout += 1
    if r.get('blok gedaan bij /bel') is not True: print('  FOUT zoeken in alle mappen toont het blok Gedaan / Archief niet'); fout += 1
    if r.get('rondgang gelijk') is not True: print('  FOUT schrijven en lezen geven niet hetzelfde bestand'); fout += 1
    for k, g in GRENS.items():
        ok = r.get(k, 1e9) <= g
        print(f"  {'ok  ' if ok else 'FOUT'} {k.strip()}: {r.get(k)} ms (grens {g})")
        fout += 0 if ok else 1
    # Grenzen ongeveer 2,5x de meting (openen 61-75, alles openklappen ongeveer 150, zoeken 41-77, lezen 103-128, ronde 128-157 ms);
    # tekenen zonder verandering: alleen de sleutel, zonder de regels samen te stellen.
    GRENS_GROOT = {'groot archief: Gedaan openen': 190, 'groot archief: alles openklappen': 240, 'groot archief: tekenen zonder verandering': 10, 'groot archief: zoeken "d"': 190,
                   'groot archief: zoeken "ding 49"': 135, 'groot archief: zoeken "#tag1"': 125, 'groot archief: lezen + model': 320,
                   'groot archief: synchroniseer zonder wachtrij': 400,
                   'groot archief: zoeken "/ding 49" (alle mappen)': 30, 'groot archief: zoeken "["': 30, 'groot archief: Lijsten zoeken "ding 49" (met het blok)': 60, 'groot archief: Lijsten zoeken "/d" (alle mappen)': 70}  # 17 dec: 2, 2, 18, 23 ms
    print(f"  groot archief: {groot.get('regels')} regels, {groot.get('maandkoppen')} maandkoppen, bestand {groot.get('bestand KB')} kB")
    if mappen.get('regels per map') != '5000,5000,5000,5000': print('  FOUT de vier andere mappen hebben niet elk 5000 regels'); fout += 1
    if groot.get('regels', 0) < 5000 or groot.get('maandkoppen', 0) < 2: print('  FOUT het grote archief is niet opgebouwd (minder dan 5000 regels of geen maandkoppen)'); fout += 1
    for k, gr in GRENS_GROOT.items():
        ok = groot.get(k, 1e9) <= gr
        print(f"  {'ok  ' if ok else 'FOUT'} {k}: {groot.get(k)} ms (grens {gr})")
        fout += 0 if ok else 1
    # 18 dec, na eerst filteren (review punt 17): 26, 18, 39, 84, 60 ms (ervoor 34, 38, 54, 101, 86).
    GRENS_MAPPEN = {'vijf mappen: Gedaan zoeken "/["': 70, 'vijf mappen: Gedaan zoeken "/ding 49"': 50, 'vijf mappen: Lijsten zoeken "/["': 100,
                    'vijf mappen: Lijsten zoeken "/d"': 210, 'vijf mappen: Lijsten zoeken "/ding 49"': 150}
    print(f"  vijf mappen: {mappen.get('regels per map')} regels in de andere mappen")
    for k in sorted(x for x in mappen if x.startswith('vijf mappen')):
        gr = GRENS_MAPPEN.get(k)
        ok = gr is None or mappen.get(k, 1e9) <= gr
        print(f"  {'ok  ' if ok else 'FOUT'} {k}: {mappen.get(k)} ms (grens {gr})")
        fout += 0 if ok else 1
    print('\n' + ('GEEN FOUTEN' if not fout else f'{fout} FOUT(EN)'))
    sys.exit(1 if fout else 0)
asyncio.run(main())
