"""Toegankelijkheid in een echte browser (axe-core, alleen testgereedschap; komt nooit in de app): de belangrijkste
schermen op de regels van WCAG 2.1 A en AA (labels, contrast, rollen, namen van knoppen), in licht én donker. Een overtreding = FOUT.
  python3 test-toegankelijk.py   (AXE=<pad naar axe.min.js>; standaard uit NODE_PATH of /tmp/testenv)
  APP=<map> python3 test-toegankelijk.py
"""
import asyncio, http.server, threading, functools, os, sys, glob, json
from playwright.async_api import async_playwright
from pw_hulp import KORT, stil  # wachten tot het scherm klaar is (zie pw_hulp.py)

MAP = os.environ.get('APP') or os.path.dirname(os.path.abspath(__file__))
AXE = os.environ.get('AXE') or next((p for p in [os.path.join(d, 'axe-core', 'axe.min.js') for d in (os.environ.get('NODE_PATH') or '').split(os.pathsep) if d] + ['/tmp/testenv/node_modules/axe-core/axe.min.js'] if os.path.exists(p)), None)
if not AXE: sys.exit('axe-core niet gevonden (npm i axe-core; AXE=<pad naar axe.min.js>)')

H = type('S', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None})
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=MAP))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASIS = f'http://127.0.0.1:{srv.server_address[1]}/'

# Verzonnen gegevens: twee mappen, lijsten, acties met notitie en link, een notitie, iets in Gedaan en Archief.
DATA = r"""async () => { gekoppeld = true; await kvSet('auth', { refresh: 'x', aangemeldOp: Date.now() });
  const v = datumTekst(new Date()), wk = weekVan(v);
  handelen([{ actie: 'nieuw', soort: 'map', id: 'c0001', velden: { naam: 'Huis', kleur: 'groen', fav: '1', link: 'https://example.org/huis' } }, { actie: 'nieuw', soort: 'map', id: 'c0002', velden: { naam: 'Vereniging', kleur: 'kobalt' } }]);
  for (const id of ['c0001', 'c0002']) { const m = leegModel(); m.map = { naam: id }; modellen.set(id, m); kopieen.set(id, { formaat: FORMAAT, tekst: '{}', eTag: '' }); }
  gekozen = 'c0001';
  handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l0001', velden: { naam: 'Tuin', fav: '1', notitie: 'Bonnetjes in de la', link: 'https://example.org/tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l0002', velden: { naam: 'Boodschappen' } },
    { actie: 'nieuw', soort: 'item', id: 'i0001', velden: { naam: 'Gras maaien', lijst: 'l0001', datum: v } }, { actie: 'nieuw', soort: 'item', id: 'i0002', velden: { naam: 'Heg knippen', lijst: 'l0001', datum: wk, herhaal: 'week', notitie: 'Schaar uit de schuur', link: 'https://example.org/heg', prio: 'hoog' } },
    { actie: 'nieuw', soort: 'item', id: 'i0003', velden: { naam: 'Melk', lijst: 'l0002', vast: '1' } }, { actie: 'nieuw', soort: 'item', id: 'i0004', velden: { naam: 'Recept', soort: 'notitie', notitie: 'Pasta' } },
    { actie: 'nieuw', soort: 'item', id: 'i0005', velden: { naam: 'Lamp vervangen', klaar: v + 'T09:00' } }, { actie: 'nieuw', soort: 'item', id: 'i0006', velden: { naam: 'Band plakken', klaar: v + 'T08:00', notitie: 'Ventiel' } }], 'c0001'));
  afgeleid(); gedaanNaarArchief(acties.filter((a) => a.id === 'i0006')); lijstenStand.filter = 'alles'; lijstenStand.dicht.delete('gedaan'); toonScherm('doen'); tekenLijsten(); }"""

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
    ('Archief', "() => { actieDicht(); logOpenen('archief'); }"),
    ('Archief-venster', "() => { document.querySelector('#archiefScherm .logrij').click(); }"),
    ('Instellingen', "() => { sluitKeuze(); logSluiten(); toonScherm('instellingen'); }"),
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
        await pg.evaluate(DATA); await pg.wait_for_timeout(300)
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
        # Leisteen-mapje en het volle lijsticoon in een Leisteen-map: in donker effen in het lichte accent (geen donkere
        # vulling met lichte rand); in licht ongewijzigd (6 dec).
        LEI = """() => { const d = document.createElement('div'); d.innerHTML = MAP_IC(KLEUR_HEX.leisteen) + LIJST_VOL(KLEUR_HEX.leisteen); document.body.appendChild(d);
          const m = getComputedStyle(d.querySelector('.mapic')), l = getComputedStyle(d.querySelector('.lijstvol'));
          const r = [m.fill, m.stroke, l.fill].join('|'); d.remove(); return r; }"""
        lei_d = await pg.evaluate(LEI)
        await pg.evaluate("() => donkerZetten({ stand: 'uit' })"); lei_l = await pg.evaluate(LEI)
        acc = await pg.evaluate("() => { donkerZetten({ stand: 'aan' }); const d = document.createElement('i'); d.style.color = 'var(--accent)'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); donkerZetten({ stand: 'uit' }); return c; }")
        f, st, lv = lei_d.split('|')
        # 6 dec: in donker elk gevuld mapicoon met een licht randje (zoals de punaise); Leisteen weer donker gevuld.
        goed = f == 'rgb(59, 97, 133)' and st == acc and lv == acc and lei_l == 'rgb(51, 78, 104)|rgb(51, 78, 104)|rgb(51, 78, 104)'
        print(f"  {'ok  ' if goed else 'FOUT'} Leisteen-mapje: donker gevuld met licht randje, lijsticoon licht; licht ongewijzigd" + ('' if goed else ' — ' + lei_d + ' / ' + lei_l + ' / ' + acc))
        if not goed: fouten.append('Leisteen-mapje')
        GRO = """(aan) => { donkerZetten({ stand: aan ? 'aan' : 'uit' }); const d = document.createElement('div'); d.innerHTML = MAP_IC(KLEUR_HEX.groen) + MAP_GEEN(); document.body.appendChild(d);
          const [g, l] = d.querySelectorAll('.mapic'), r = [getComputedStyle(g).fill, getComputedStyle(g).stroke, getComputedStyle(l).stroke].join('|'); d.remove(); donkerZetten({ stand: 'uit' }); return r; }"""
        gd = await pg.evaluate(GRO, True); gl = await pg.evaluate(GRO, False)
        g = gd.split('|'); h = gl.split('|')
        goed = g[0] == h[0] and g[1] == acc and h[1] == h[0] and g[2] != acc
        print(f"  {'ok  ' if goed else 'FOUT'} groen mapicoon: donker licht randje, licht ongewijzigd; leeg mapje (Map?) zonder randje" + ('' if goed else ' — ' + gd + ' / ' + gl + ' / ' + acc))
        if not goed: fouten.append('randje mapicoon')
        # Venster in donker: lichter dan de pagina, dun randje boven, verduistering 60%; licht ongewijzigd (6 dec).
        VEN = """(aan) => { sluitKeuze(); donkerZetten({ stand: aan ? 'aan' : 'uit' }); mapBewerken('c0001'); const k = document.getElementById('keuze'), p = k.querySelector('.paneel');
          const r = [getComputedStyle(p).backgroundColor, getComputedStyle(document.body).backgroundColor, getComputedStyle(p).boxShadow, getComputedStyle(k).backgroundColor].join('|'); sluitKeuze(); return r; }"""
        vd = await pg.evaluate(VEN, True); vl = await pg.evaluate(VEN, False)
        d = vd.split('|'); l = vl.split('|')
        goed = d[0] == 'rgb(27, 34, 43)' and d[1] == 'rgb(17, 22, 28)' and '0.14' in d[2] and d[3] == 'rgba(0, 0, 0, 0.6)' and l[0] == l[1] and l[3].endswith('0.35)')
        print(f"  {'ok  ' if goed else 'FOUT'} venster in donker lichter dan de pagina, randje boven, verduistering 60%; licht ongewijzigd" + ('' if goed else ' — ' + vd + ' / ' + vl))
        if not goed: fouten.append('venster donker')
        # Kleurstaal Leisteen (6 dec): in donker licht zoals het mapje, met een donker vinkje; in licht ongewijzigd.
        STA = """async (aan) => { sluitKeuze(); donkerZetten({ stand: aan ? 'aan' : 'uit' }); mapBewerken('c0001'); await new Promise((x) => setTimeout(x, 50));
          [...document.querySelectorAll('#mapKleur button')].find((b) => b.getAttribute('aria-label') === 'Leisteen').click(); await new Promise((x) => setTimeout(x, 30));
          const b = [...document.querySelectorAll('#mapKleur button')].find((x) => x.getAttribute('aria-label') === 'Leisteen'), sv = b.querySelector('svg');
          const r = [getComputedStyle(b, '::before').backgroundColor, sv ? getComputedStyle(sv).stroke : 'geen vinkje'].join('|'); sluitKeuze(); donkerZetten({ stand: 'uit' }); return r; }"""
        sd = await pg.evaluate(STA, True); sl = await pg.evaluate(STA, False)
        goed = sd == 'rgb(155, 187, 221)|rgb(17, 22, 28)' and sl == 'rgb(51, 78, 104)|rgb(255, 255, 255)'
        print(f"  {'ok  ' if goed else 'FOUT'} kleurstaal Leisteen: donker licht met donker vinkje, licht ongewijzigd" + ('' if goed else ' — ' + sd + ' / ' + sl))
        if not goed: fouten.append('kleurstaal Leisteen')
        # Prullenbak in donker (6 dec): dieper rood #D92D20 (icoon en rand), rode tekst #F04438 (leesbaar); licht #B42318.
        PRU = """async (aan) => { sluitKeuze(); donkerZetten({ stand: aan ? 'aan' : 'uit' }); mapBewerken('c0001'); await new Promise((x) => setTimeout(x, 50));
          const p = document.getElementById('mapWeg'), r = [getComputedStyle(p).borderTopColor, getComputedStyle(p.querySelector('svg')).stroke].join('|'); sluitKeuze(); donkerZetten({ stand: 'uit' }); return r; }"""
        pd = await pg.evaluate(PRU, True); pl = await pg.evaluate(PRU, False)
        goed = pd == 'rgb(217, 45, 32)|rgb(217, 45, 32)' and pl == 'rgb(180, 35, 24)|rgb(180, 35, 24)'
        print(f"  {'ok  ' if goed else 'FOUT'} prullenbak: donker #D92D20, licht #B42318" + ('' if goed else ' — ' + pd + ' / ' + pl))
        if not goed: fouten.append('prullenbak rood')
        RT = """(aan) => { donkerZetten({ stand: aan ? 'aan' : 'uit' }); const b = document.createElement('button'); b.className = 'knop rood'; b.textContent = 'x'; document.body.appendChild(b);
          const r = getComputedStyle(b).color + '|' + getComputedStyle(b).borderTopColor; b.remove(); donkerZetten({ stand: 'uit' }); return r; }"""
        rd = await pg.evaluate(RT, True)
        goed = rd == 'rgb(240, 68, 56)|rgb(217, 45, 32)'
        print(f"  {'ok  ' if goed else 'FOUT'} rode knop in donker: tekst #F04438 (leesbaar), rand #D92D20" + ('' if goed else ' — ' + rd))
        if not goed: fouten.append('rode tekst')
        # Linkteken (6 dec): overal even ver na de naam (10 px tot de tekening, 8 tot het svg, zoals Thuis), midden op de regel en even hoog; in Mappen stond het te dicht op de naam.
        LINK = """async () => { const w = () => new Promise((x) => setTimeout(x, 80)); sluitKeuze(); donkerZetten({ stand: 'uit' });
          const meet = (waar) => [...document.querySelectorAll(waar + ' .heeftlink')].filter((l) => l.offsetParent).map((l) => {
            const s = l.querySelector('svg').getBoundingClientRect(); let n = l.previousSibling; while (n && !(n.textContent || '').trim()) n = n.previousSibling;
            const r = document.createRange(); r.selectNodeContents(n); const t = [...r.getClientRects()].pop();
            return [Math.round(s.left - t.right), Math.round((s.top + s.height / 2) - (t.top + t.height / 2))]; });
          toonScherm('doen'); lijstenStand.filter = 'alles'; tekenLijsten(); await w(); const a = meet('#scherm-doen');
          /* Een lijstnaam over meer regels: het teken na de laatste regel. */
          const lm = huidigModel(), lj = [...lm.lijsten.values()].find((x) => x.link), oud = lj.naam;
          lj.naam = 'Een lijst met een hele lange naam die over meer regels loopt'; tekenLijsten(); await w(); a.push(...meet('#scherm-doen .lijstkop')); lj.naam = oud; tekenLijsten(); await w();
          /* Een afgekapte actie met een link: de naam precies zo breed als de letters die passen plus "…" (hooguit 2 px over). */
          handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'lng01', velden: { naam: 'Een actie met een heel lange naam die zeker niet op een regel past', link: 'https://example.org' } }], gekozen));
          tekenLijsten(); await w(); await w();
          const nm = document.querySelector('.actierij[data-id="lng01"] .nm'), c = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(nm);
          c.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
          let k = 0; while (k < nm.textContent.length && c.measureText(nm.textContent.slice(0, k + 1) + '…').width <= nm.clientWidth) k++;
          const over = Math.round(nm.clientWidth - c.measureText(nm.textContent.slice(0, k) + '…').width);
          handelen(metDoel([{ actie: 'weg', soort: 'item', id: 'lng01' }], gekozen)); tekenLijsten(); await w();
          toonScherm('mappen'); await w(); const m = meet('#mapLijst');
          mapOpenen('c0001'); await w(); const s = meet('#mapScherm'); mapSluiten(); toonScherm('doen'); await w();
          return JSON.stringify({ a, m, s, over }); }"""
        lk = json.loads(await pg.evaluate(LINK)); alle = lk['a'] + lk['m'] + lk['s']
        goed = bool(lk['a']) and bool(lk['m']) and bool(lk['s']) and all(7 <= g <= 9 for g, _ in alle) and all(abs(v) <= 1 for _, v in alle) and max(v for _, v in alle) - min(v for _, v in alle) <= 1 and lk['over'] <= 2
        print(f"  {'ok  ' if goed else 'FOUT'} linkteken: overal 10 px na de naam (tot de tekening) en midden op de regel, zoals Thuis (Lijsten, Mappen, mapscherm), ook na een afgekapte naam" + ('' if goed else ' — ' + str(lk)))
        if not goed: fouten.append('linkteken')
        if pagefout: print('  FOUT pagina: ' + '; '.join(pagefout)); fouten.append('pagina')
        await b.close()
    print('\n' + ('GEEN FOUTEN' if not fouten else f'{len(fouten)} FOUT(EN): ' + ', '.join(fouten)))
    sys.exit(1 if fouten else 0)

asyncio.run(main())
