"""Toegankelijkheid in een echte browser (axe-core, alleen testgereedschap; komt nooit in de app): de belangrijkste
schermen op de regels van WCAG 2.1 A en AA (labels, contrast, rollen, namen van knoppen), in licht én donker. Een overtreding = FOUT.
  python3 test-toegankelijk.py   (AXE=<pad naar axe.min.js>; standaard uit NODE_PATH of /tmp/testenv)
  APP=<map> python3 test-toegankelijk.py
"""
import asyncio, http.server, threading, functools, os, sys, glob, json
from playwright.async_api import async_playwright
from pw_hulp import KORT, NIEUW, VERSTUURD, stil, VOORBEELD as DATA  # wachten tot het scherm klaar is; verzonnen gegevens (zie pw_hulp.py)

MAP = os.environ.get('APP') or os.path.dirname(os.path.abspath(__file__))
AXE = os.environ.get('AXE') or next((p for p in [os.path.join(d, 'axe-core', 'axe.min.js') for d in (os.environ.get('NODE_PATH') or '').split(os.pathsep) if d] + ['/tmp/testenv/node_modules/axe-core/axe.min.js'] if os.path.exists(p)), None)
if not AXE: sys.exit('axe-core niet gevonden (npm i axe-core; AXE=<pad naar axe.min.js>)')

H = type('S', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None})
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=MAP))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASIS = f'http://127.0.0.1:{srv.server_address[1]}/'

# Scherm openen, dan axe. Elk scherm: (naam, script dat het opent).
SCHERMEN = [
    ('Lijsten', "() => { sluitKeuze(); toonScherm('doen'); tekenLijsten(); }"),
    ('Mappen', "() => { toonScherm('mappen'); tekenMappen(); }"),
    ('mapscherm', "() => { toonScherm('mappen'); mapOpenen('c0001'); }"),
    ('lijstscherm', "() => { lijstOpenen('l0001'); }"),
    ('lijst bewerken', "() => { lijstBewerken('l0001', 'c0001'); }"),
    ('map bewerken', "() => { sluitKeuze(); mapSluiten && mapSluiten(); mapBewerken('c0001'); }"),
    ('leesvenster', "() => { sluitKeuze(); toonScherm('doen'); tekenLijsten(); actieLezen(zoekItem('i0002')); }"),
    ('bewerkscherm', "() => { sluitKeuze(); actieOpenen('i0002'); }"),
    ('Gedaan', "() => { actieDicht(); gedaanOpenen('archief'); }"),
    ('leesvenster in het Archief', "() => { document.querySelector('#gedaanScherm .gedaanrij').click(); }"),
    ('Gedaan-venster', "() => { document.querySelector('#keuze .lsbewerk').click(); }"),
    # Review 15 dec: ook tijdens typen in een notitie (de notitieknoppen in de kop) en de selectiestand in Gedaan.
    ('Gedaan-venster tijdens typen', "() => { document.getElementById('lzNotitie').focus(); }"),
    ('selecteren in Gedaan', "() => { sluitKeuze(); gedaanKiesStart(document.querySelector('#gedaanScherm .gedaanrij')); if (!document.querySelector('#gedaanScherm .selbalk:not([hidden])')) throw new Error('geen selectiestand'); }"),
    ('bewerkscherm tijdens typen', "() => { gedaanKiesStop(); gedaanSluiten(); actieOpenen('i0002'); document.getElementById('actieNotitie').focus(); }"),
    ('menu van het bewerkscherm', "() => { document.getElementById('actieMeer').click(); if (!document.querySelector('.rijmenu')) throw new Error('geen menu'); }"),
    ('prullenbak', "() => { rijMenuDicht(); actieDicht(); toonScherm('instellingen'); document.getElementById('naarPrullenbak').click(); }"),
    ('Instellingen', "() => { sluitKeuze(); actieDicht(); gedaanSluiten(); toonScherm('instellingen'); }"),
    # 14 dec (review): ook een menu en het overzicht van de sneltoetsen (het rood in het menu haalde in donker 4,3).
    ('menu van een regel', "() => { toonScherm('doen'); lijstenStand.filter = 'alles'; tekenLijsten(); rijMenuBij(document.querySelector('#scherm-doen .actierij')); if (!document.querySelector('.rijmenu button.rood')) throw new Error('geen menu met een rode keuze'); }"),
    ('Sneltoetsen', "() => { rijMenuDicht(); sneltoetsenTonen(); if (!document.querySelector('#keuze .toetsen')) throw new Error('geen overzicht'); }"),
]

AXE_RUN = """async () => { const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'],
    rules: { 'meta-viewport': { enabled: false } } }); // inzoomen staat bewust standaard uit (instelling Inzoomen, 3 dec)
  return r.violations.map((v) => v.id + ' (' + v.impact + '): ' + v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')); }"""

async def main():
    fouten = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 760}, bypass_csp=True)  # axe als los script erbij
        pg = await ctx.new_page()
        pagefout = []
        pg.on('pageerror', lambda e: pagefout.append(str(e)))
        await pg.add_init_script(KORT); await pg.goto(BASIS + 'doen.html'); await pg.wait_for_timeout(800)
        await pg.evaluate(NIEUW); await pg.evaluate(DATA); await pg.evaluate(VERSTUURD); await pg.wait_for_timeout(300)
        await pg.add_script_tag(path=AXE)
        # Licht, en dan dezelfde schermen in de donkere modus (contrast: de donkere kleuren moeten ook voldoen).
        for modus in ('licht', 'donker'):
            if modus == 'donker': await pg.evaluate("() => { sluitKeuze(); donkerZetten({ stand: 'aan' }); }")
            for naam, js in SCHERMEN:
                await pg.evaluate(js); await pg.wait_for_timeout(250)
                v = await pg.evaluate(AXE_RUN)
                label = naam + (' (donker)' if modus == 'donker' else '')
                print(f"  {'ok  ' if not v else 'FOUT'} {label}" + ('' if not v else ' — ' + '; '.join(v)))
                if v: fouten.append(label)
        if pagefout: print('  FOUT pagina: ' + '; '.join(pagefout)); fouten.append('pagina')
        await b.close()
    print('\n' + ('GEEN FOUTEN' if not fouten else f'{len(fouten)} FOUT(EN): ' + ', '.join(fouten)))
    sys.exit(1 if fouten else 0)

asyncio.run(main())
