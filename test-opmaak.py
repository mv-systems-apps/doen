"""Opmaak in een echte browser: wat de schermtests (jsdom, zonder opmaak) niet kunnen zien.
  1. Een melding blijft bovenaan in beeld, ook als je ver naar beneden gescrold bent.
  2. De tagkeuze zweeft net boven het notitieveld en boven het zoekvak, zonder de
     randen van het vak te bedekken (ook als de tabbalk tijdens het typen verdwijnt).
  8–10. Standaard tonen kort, geen knijpzoom, tabbalk op een laptop.
  11. Een notitie met meer regels: in een lijst één regel (met …), in de band onder de titel alles.
  12. Laptop: ruimte voor de scrollbalk blijft vrij (beeld verspringt niet); Wanneer: knop terug naar nu.
  13. Vegen: Doen rechts = afvinken, links = notitie; Archief links = weg; lang indrukken = notitie.
  15–18. Regelafstand, focus in het bewerkscherm, randen, ronde hoeken.
  Op de verzonnen gegevens (VOORBEELD): kleuren in donker, prullenbak, rode tekst, linkteken (opmaak_voorbeeld).

  python3 test-opmaak.py            (vanuit de map van de app)
  APP=<map> python3 test-opmaak.py  (een andere versie van de app)
"""
import asyncio, http.server, threading, functools, os, sys
from playwright.async_api import async_playwright
from pw_hulp import KORT, stil, VOORBEELD  # wachten tot het scherm klaar is; verzonnen gegevens (zie pw_hulp.py)
import json

MAP = os.environ.get('APP') or os.path.dirname(os.path.abspath(__file__))
if os.path.basename(MAP) == 'tests': MAP = os.path.dirname(MAP)

fouten = []
def check(naam, ok, info=''):
    print(f"  {'ok  ' if ok else 'FOUT'} {naam}" + ('' if ok else f" — {info}"))
    if not ok: fouten.append(naam)

H = type('S', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None})
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=MAP))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASIS = f'http://127.0.0.1:{srv.server_address[1]}/'

# Een kleine verzameling: 40 acties, twee met een tag.
DATA = r"""() => {
  const hs = [];
  for (let i = 0; i < 40; i++) hs.push({ actie: 'nieuw', soort: 'item', id: 'ax' + String(i).padStart(3, '0'), velden: { naam: 'Actie ' + String(i).padStart(2, '0') } });
  hs.push({ actie: 'nieuw', soort: 'item', id: 'ac1', velden: { naam: 'Keuken', notitie: '#Ronnie' } }, { actie: 'nieuw', soort: 'item', id: 'ac2', velden: { naam: 'Schilderen', notitie: '#Ronnie' } });
  gekoppeld = true; handelen(hs); lijstenStand.filter = 'alles'; toonScherm('doen');
}"""


# Opmaak op de verzonnen gegevens van test-toegankelijk (VOORBEELD in pw_hulp.py; 6 dec hierheen verhuisd, review punt 9):
# kleuren in donker, de prullenbak, rode tekst en het linkteken.
async def opmaak_voorbeeld(b, pagefout):
    ctx = await b.new_context(viewport={'width': 390, 'height': 760}); pg = await ctx.new_page()
    pg.on('pageerror', lambda e: pagefout.append(str(e)))
    await pg.add_init_script(KORT); await pg.goto(BASIS + 'doen.html'); await pg.wait_for_timeout(800)
    await pg.evaluate(VOORBEELD); await pg.wait_for_timeout(300)
    await pg.evaluate("() => donkerZetten({ stand: 'aan' })")  # de eerste controle begint in donker (zoals na de axe-ronde)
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
    check("Leisteen-mapje: donker gevuld met licht randje, lijsticoon licht; licht ongewijzigd", goed, lei_d + ' / ' + lei_l + ' / ' + acc)
    GRO = """(aan) => { donkerZetten({ stand: aan ? 'aan' : 'uit' }); const d = document.createElement('div'); d.innerHTML = MAP_IC(KLEUR_HEX.groen) + MAP_GEEN(); document.body.appendChild(d);
      const [g, l] = d.querySelectorAll('.mapic'), r = [getComputedStyle(g).fill, getComputedStyle(g).stroke, getComputedStyle(l).stroke].join('|'); d.remove(); donkerZetten({ stand: 'uit' }); return r; }"""
    gd = await pg.evaluate(GRO, True); gl = await pg.evaluate(GRO, False)
    g = gd.split('|'); h = gl.split('|')
    goed = g[0] == h[0] and g[1] == acc and h[1] == h[0] and g[2] != acc
    check("groen mapicoon: donker licht randje, licht ongewijzigd; leeg mapje (Map?) zonder randje", goed, gd + ' / ' + gl + ' / ' + acc)
    # Venster in donker: lichter dan de pagina, dun randje boven, verduistering 60%; licht ongewijzigd (6 dec).
    VEN = """(aan) => { sluitKeuze(); donkerZetten({ stand: aan ? 'aan' : 'uit' }); mapBewerken('c0001'); const k = document.getElementById('keuze'), p = k.querySelector('.paneel');
      const r = [getComputedStyle(p).backgroundColor, getComputedStyle(document.body).backgroundColor, getComputedStyle(p).boxShadow, getComputedStyle(k).backgroundColor].join('|'); sluitKeuze(); return r; }"""
    vd = await pg.evaluate(VEN, True); vl = await pg.evaluate(VEN, False)
    d = vd.split('|'); l = vl.split('|')
    goed = d[0] == 'rgb(27, 34, 43)' and d[1] == 'rgb(17, 22, 28)' and '0.14' in d[2] and d[3] == 'rgba(0, 0, 0, 0.6)' and l[0] == l[1] and l[3].endswith('0.35)')
    check("venster in donker lichter dan de pagina, randje boven, verduistering 60%; licht ongewijzigd", goed, vd + ' / ' + vl)
    # Kleurstaal Leisteen (6 dec): in donker licht zoals het mapje, met een donker vinkje; in licht ongewijzigd.
    STA = """async (aan) => { sluitKeuze(); donkerZetten({ stand: aan ? 'aan' : 'uit' }); mapBewerken('c0001'); await new Promise((x) => setTimeout(x, 50));
      [...document.querySelectorAll('#mapKleur button')].find((b) => b.getAttribute('aria-label') === 'Leisteen').click(); await new Promise((x) => setTimeout(x, 30));
      const b = [...document.querySelectorAll('#mapKleur button')].find((x) => x.getAttribute('aria-label') === 'Leisteen'), sv = b.querySelector('svg');
      const r = [getComputedStyle(b, '::before').backgroundColor, sv ? getComputedStyle(sv).stroke : 'geen vinkje'].join('|'); sluitKeuze(); donkerZetten({ stand: 'uit' }); return r; }"""
    sd = await pg.evaluate(STA, True); sl = await pg.evaluate(STA, False)
    goed = sd == 'rgb(155, 187, 221)|rgb(17, 22, 28)' and sl == 'rgb(51, 78, 104)|rgb(255, 255, 255)'
    check("kleurstaal Leisteen: donker licht met donker vinkje, licht ongewijzigd", goed, sd + ' / ' + sl)
    # Prullenbak in donker (6 dec): dieper rood #D92D20 (icoon en rand), rode tekst #F04438 (leesbaar); licht #B42318.
    PRU = """async (aan) => { sluitKeuze(); donkerZetten({ stand: aan ? 'aan' : 'uit' }); mapBewerken('c0001'); await new Promise((x) => setTimeout(x, 50));
      const p = document.getElementById('mapWeg'), r = [getComputedStyle(p).borderTopColor, getComputedStyle(p.querySelector('svg')).stroke].join('|'); sluitKeuze(); donkerZetten({ stand: 'uit' }); return r; }"""
    pd = await pg.evaluate(PRU, True); pl = await pg.evaluate(PRU, False)
    goed = pd == 'rgb(217, 45, 32)|rgb(217, 45, 32)' and pl == 'rgb(180, 35, 24)|rgb(180, 35, 24)'
    check("prullenbak: donker #D92D20, licht #B42318", goed, pd + ' / ' + pl)
    RT = """(aan) => { donkerZetten({ stand: aan ? 'aan' : 'uit' }); const b = document.createElement('button'); b.className = 'knop rood'; b.textContent = 'x'; document.body.appendChild(b);
      const r = getComputedStyle(b).color + '|' + getComputedStyle(b).borderTopColor; b.remove(); donkerZetten({ stand: 'uit' }); return r; }"""
    rd = await pg.evaluate(RT, True)
    goed = rd == 'rgb(240, 68, 56)|rgb(217, 45, 32)'
    check("rode knop in donker: tekst #F04438 (leesbaar), rand #D92D20", goed, rd)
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
    check("linkteken: overal 10 px na de naam (tot de tekening) en midden op de regel, zoals Thuis (Lijsten, Mappen, mapscherm), ook na een afgekapte naam", goed, str(lk))
    # Archief (6 dec): een notitie met meer regels niet zo smal als de naam (afgekapt waar nog ruimte was).
    ar = await pg.evaluate("""async () => { const v = datumTekst(new Date()); donkerZetten({ stand: 'uit' });
      handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'ia901', velden: { naam: 'Korte naam', notitie: '06-12 mail Ilse voorkeur ontbijt\\nTweede regel', klaar: v + 'T10:00' } }], gekozen)); afgeleid();
      ((l) => handelen(l.flatMap((a) => { const r = itemVan(a), m = modelVan(a.b || ''); return [Object.assign({ actie: 'archief', soort: 'archief', b: a.b, id: archiefId(r.id) }, archiefVelden(m, r)), { actie: 'weg', soort: 'item', b: a.b, id: a.id }]; })))(acties.filter((a) => a.id === 'ia901')); gedaanOpenen(); await new Promise((x) => setTimeout(x, 300));
      const rij = [...document.querySelectorAll('#gedaanScherm .gedaanrij')].find((x) => x.textContent.includes('Korte naam'));
      const cs = getComputedStyle(rij), binnen = rij.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), n = rij.querySelector('.notitie').getBoundingClientRect().width;
      gedaanSluiten(); return [Math.round(binnen), Math.round(n)]; }""")
    check('Archief: notitie met meer regels zo breed als de regel (niet zo smal als de naam)', abs(ar[0] - ar[1]) <= 1, ar)
    await ctx.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 360, 'height': 700}, has_touch=True, is_mobile=True)
        # Archief klapt bij openen alles behalve vandaag in (4 dec): metingen aan regels klappen eerst alle dagen open.
        await ctx.add_init_script("window.__alleDagenOpen = async () => { for (let i = 0; i < 200; i++) { const k = document.querySelector('#gedaanScherm .gedaanlijst .kopbalk[aria-expanded=\"false\"], #gedaanScherm .gedaanlijst .kopbalk [aria-expanded=\"false\"]'); if (!k) return; k.click(); await new Promise((x) => setTimeout(x, 10)); } };")
        pg = await ctx.new_page()
        pagefout = []
        pg.on('pageerror', lambda e: pagefout.append(str(e)))
        await pg.add_init_script(KORT); await pg.goto(BASIS + 'doen.html'); await pg.wait_for_timeout(600)
        await pg.evaluate(DATA); await stil(pg, 100)

        # 1. Melding in beeld, ook als je ver naar beneden gescrold bent
        await pg.evaluate("() => { window.__doen.toonScherm('doen'); document.getElementById('midden').scrollTop = 99999; }")
        await stil(pg, 100)
        scroll = await pg.evaluate("() => document.getElementById('midden').scrollTop")
        await pg.evaluate("() => { const a = window.__doen.acties.find((x) => x.id === 'ax039'); window.__doen.handelen([{ actie: 'weg', soort: 'item', id: a.id }]); melding('m-test', [{ vet: a.naam }, ' verwijderd.'], [{ tekst: 'Ongedaan maken', actie: () => {} }]); }"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("() => { const m = document.querySelector('.melding'); if (!m) return null; const r = m.getBoundingClientRect(); return [r.top, r.bottom, innerHeight, document.getElementById('midden').scrollTop]; }")
        check('melding: ver gescrold (' + str(scroll) + ' px) en toch helemaal in beeld', scroll > 100 and r is not None and r[0] >= 0 and r[1] <= r[2] and r[3] > 100, r)
        await pg.evaluate("() => { for (const m of document.querySelectorAll('.melding')) m.remove(); document.getElementById('midden').scrollTop = 0; }")

        # 2. Tagkeuze direct boven het notitieveld, en boven de balk onderaan
        await pg.evaluate("() => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); }"); await stil(pg, 100)
        await pg.click('#notitieVeld'); await pg.keyboard.press('Control+A'); await pg.keyboard.type('#'); await pg.wait_for_timeout(150)
        # In een notitie staat het lijstje bij de cursor (13 dec): 6 px onder de regel waar je typt, even breed als het veld,
        # binnen het scherm, en met ruimte voor minstens drie regels (boven het veld was dat er maar voor twee).
        t = await pg.evaluate("() => { const l = document.getElementById('tagLijst'), v = document.getElementById('actieNotitie'), lr = l.getBoundingClientRect(), vr = v.getBoundingClientRect(); return [l.hidden, Math.round(lr.top - cursorOnder(v)), Math.round(lr.left - vr.left), Math.round(lr.right - vr.right), lr.bottom <= innerHeight, parseFloat(l.style.maxHeight) >= 156]; }")
        check('tagkeuze in een notitie: bij de cursor (6 px onder de typregel), even breed als het veld, binnen het scherm, ruimte voor drie regels', t == [False, 6, 0, 0, True, True], t)
        await pg.evaluate("() => { const v = document.getElementById('actieNotitie'); v.value = Array(40).join('regel\\n') + '#'; v.setSelectionRange(v.value.length, v.value.length); vakGroei(v); const s = scrollOuder(v); if (s) s.scrollTop += cursorOnder(v) - (s.getBoundingClientRect().bottom - 30); }"); await pg.wait_for_timeout(450)
        await pg.evaluate("() => { document.getElementById('actieNotitie').dispatchEvent(new Event('input')); }"); await pg.wait_for_timeout(150)
        # 14 dec (review): nooit meer boven de typregel. Staat de cursor onderaan, dan schuift de notitie zodat de typregel
        # bovenaan het zicht staat; het lijstje eronder, binnen het zicht (boven Opslaan), met ruimte voor vier tags.
        t = await pg.evaluate("() => { const l = document.getElementById('tagLijst'), v = document.getElementById('actieNotitie'), lr = l.getBoundingClientRect(), y = cursorOnder(v), z = zichtbaarIn(schuifGebied(v)); return [l.hidden, Math.round(lr.top - y), lr.bottom <= z.onder + 1, y > z.boven && y < z.boven + 60, parseFloat(l.style.maxHeight) >= 4 * 52]; }")
        check('tagkeuze in een notitie, cursor onderaan: de typregel schuift naar boven, het lijstje 6 px eronder, boven Opslaan, vier tags', t == [False, 6, True, True, True], t)
        # Onderaan (B): een strook boven de knoppen, hooguit vier tags; de typregel erboven in beeld.
        t = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 200)), v = document.getElementById('actieNotitie'); tagStrook = true; v.value = Array(40).join('regel\\n') + 'x'; v.setSelectionRange(v.value.length, v.value.length); v.dispatchEvent(new Event('input')); await w();
          v.value += ' #'; v.setSelectionRange(v.value.length, v.value.length); v.dispatchEvent(new Event('input')); await w();
          const l = document.getElementById('tagLijst'), lr = l.getBoundingClientRect(), y = cursorOnder(v), z = zichtbaarIn(schuifGebied(v)), uit = [l.hidden, Math.round(z.onder - lr.bottom), lr.top > y, y > z.boven, parseFloat(l.style.maxHeight) <= 4 * 52 + 4];
          tagStrook = false; return uit; }''')
        check('tagkeuze Onderaan: een strook 6 px boven de knoppen, hooguit vier tags, de typregel erboven in beeld', t == [False, 6, True, True, True], t)
        # Tijdelijke ruimte onder de inhoud (om de typregel naar boven te krijgen) is weg als het lijstje dicht gaat.
        t = await pg.evaluate('''async () => { const v = document.getElementById('actieNotitie'), s = schuifGebied(v); v.value = 'kort #'; v.setSelectionRange(6, 6); v.dispatchEvent(new Event('input')); await new Promise((x) => setTimeout(x, 200));
          const met = s.style.paddingBottom; v.value = 'kort'; v.dispatchEvent(new Event('input')); await new Promise((x) => setTimeout(x, 100)); return [document.getElementById('tagLijst').hidden, s.style.paddingBottom === ''].join('/') + ' ' + met + '>' + s.style.paddingBottom; }''')
        check('de tijdelijke ruimte onder de notitie is weg als het lijstje dicht gaat', t.startswith('true/true'), t)
        # Een heel lange tag (14 dec, review): afgekapt met puntjes; het lijstje schuift niet zijwaarts.
        t = await pg.evaluate('''async () => { const v = document.getElementById('actieNotitie'), lang = 'heelergelangewoordzonderspatiesdatnietpastinhetlijstjevandetags'; window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'lt901', velden: { naam: 'Lang', notitie: '#' + lang } }]); await new Promise((x) => setTimeout(x, 150));
          v.value = '#heel'; v.setSelectionRange(5, 5); v.dispatchEvent(new Event('input')); await new Promise((x) => setTimeout(x, 150));
          const l = document.getElementById('tagLijst'), nm = [...l.querySelectorAll('.tagoptie .nm')].find((x) => x.textContent === lang), uit = [!l.hidden, !!nm, l.scrollWidth <= l.clientWidth, !!nm && nm.scrollWidth > nm.clientWidth && getComputedStyle(nm).textOverflow === 'ellipsis'].join('/');
          v.value = ''; v.dispatchEvent(new Event('input')); window.__doen.handelen([{ actie: 'weg', soort: 'item', id: 'lt901' }]); return uit; }''')
        check('een heel lange tag in het lijstje: afgekapt met puntjes, het lijstje schuift niet zijwaarts', t == 'true/true/true/true', t)
        # Kopiëren in het leesvenster (14 dec, gemeld: flikkeren): de melding zweeft over het venster; de lijst eronder
        # blijft staan, ook als de melding weggaat.
        t = await pg.evaluate('''async () => { const w = (ms) => new Promise((x) => setTimeout(x, ms)); window.__doen.actieDicht(); await w(150); window.__doen.toonScherm('doen'); lijstenStand.filter = 'alles'; tekenLijsten(); await w(150);
          const top = () => Math.round(document.querySelector('#doenLijst > *').getBoundingClientRect().top), voor = top(); actieLezen(window.__doen.acties.find((x) => x.notitie) || window.__doen.acties[0]); await w(250); melding(M.klembord, 'Notitie gekopieerd.', null, 'info'); meldingTijdelijk(M.klembord); await w(100);
          const m = document.getElementById(M.klembord), r = m ? m.getBoundingClientRect() : null; document.getElementById('zwevend').style.pointerEvents = 'auto'; /* elementFromPoint slaat pointer-events:none over */ const e = r ? document.elementFromPoint(r.left + 20, r.top + r.height / 2) : null; document.getElementById('zwevend').style.pointerEvents = ''; const kop = document.querySelector('header').getBoundingClientRect().bottom;
          const uit = [!!m, top() === voor, !!e && m.contains(e), !!r && r.top >= kop].join('/'); meldingWeg(M.klembord); await w(100); const na = top() === voor; sluitKeuze(); return uit + '/' + na; }''')
        check('gekopieerd: de melding zweeft over het leesvenster, onder de titelbalk; de lijst eronder verschuift niet (ook niet bij weggaan)', t == 'true/true/true/true/true', t)
        await pg.evaluate("() => window.__doen.actieDicht()")
        await pg.evaluate("() => window.__doen.toonScherm('doen')"); await stil(pg, 100)
        await pg.click('#doenTekst'); await pg.keyboard.type('#'); await pg.wait_for_timeout(150)
        boven = "() => { const l = document.getElementById('tagLijst'), b = document.querySelector('#balk-doen .invoerbalk'); return [l.hidden, Math.round(b.getBoundingClientRect().top - l.getBoundingClientRect().bottom)]; }"
        t1 = await pg.evaluate(boven)
        await pg.evaluate("() => { zicht.vol = 2000; typenBijwerken(); }")  # zoals een open toetsenbord: de tabbalk gaat weg; await stil(pg, 100)
        t2 = await pg.evaluate(boven)
        tb = await pg.evaluate("() => document.body.classList.contains('typen')")
        check('tagkeuze: 9 px boven het zoekvak (randen zichtbaar), ook als de tabbalk verdwijnt', not t1[0] and t1[1] == 9 and tb and not t2[0] and t2[1] == 9, (t1, tb, t2))
        await pg.evaluate("() => { zicht.vol = innerHeight; document.body.classList.remove('typen'); const v = document.getElementById('doenTekst'); v.value = ''; v.dispatchEvent(new Event('input')); v.blur(); }")

        # 8. Standaard tonen: altijd kort, op elke breedte
        # Instellingen klapt sinds 6 dec in (standaard dicht): voor het meten alles open.
        await pg.evaluate("() => { window.__doen.toonScherm('instellingen'); instOpen = new Set(instBlokken().map((b) => b.dataset.klap)); instKlappen(); }"); await pg.wait_for_timeout(150)
        smal = await pg.evaluate("() => [...document.querySelectorAll('#doenStandaard button')].map((b) => b.textContent).join(' ')")
        await pg.set_viewport_size({'width': 600, 'height': 700}); await pg.wait_for_timeout(400)
        breed = await pg.evaluate("() => [...document.querySelectorAll('#doenStandaard button')].map((b) => b.textContent).join(' ')")
        lucht = await pg.evaluate("() => [...document.querySelectorAll('#doenStandaard button')].every((b) => { const r = document.createRange(); r.selectNodeContents(b); return r.getBoundingClientRect().width <= b.clientWidth - 12; })")
        await pg.set_viewport_size({'width': 360, 'height': 700}); await pg.wait_for_timeout(400)
        check('Standaard tonen: altijd de kortste naam (Alles Nu Later Ooit; Herhaal is sinds 12 dec een schakelaar) onder het icoon, overal lucht (28 nov)', smal == breed == 'Alles Nu Later Ooit' and lucht, [smal, breed, lucht])

        # 9. Geen knijpzoom: touchpad (wiel + Ctrl) tegengehouden, viewport met maximum-scale=1, touch-action op html
        kz = await pg.evaluate("""() => { const e = new WheelEvent('wheel', { ctrlKey: true, deltaY: -10, cancelable: true, bubbles: true }); document.getElementById('midden').dispatchEvent(e);
          const g = new WheelEvent('wheel', { deltaY: 10, cancelable: true, bubbles: true }); document.getElementById('midden').dispatchEvent(g);
          return [e.defaultPrevented, g.defaultPrevented, /maximum-scale=1/.test(document.querySelector('meta[name=viewport]').content), getComputedStyle(document.documentElement).touchAction]; }""")
        check('knijpzoom uit: Ctrl+wiel tegengehouden, gewoon scrollen niet; maximum-scale=1; touch-action pan', kz[0] and not kz[1] and kz[2] and kz[3] == 'pan-x pan-y', kz)

        # 10. Laptop: tabknoppen even breed als de inhoud; telefoon: over de hele breedte
        await pg.set_viewport_size({'width': 1280, 'height': 700}); await pg.wait_for_timeout(300)
        tb = await pg.evaluate("() => { const b = [...document.querySelectorAll('nav button')]; const v = document.querySelector('.onderbalk .invoerbalk') || document.querySelector('.invoerbalk'); return [Math.round(b[0].getBoundingClientRect().left), Math.round(b[b.length - 1].getBoundingClientRect().right), innerWidth]; }")
        # Net boven 640 px (het venster smaller dan de inhoud): de tabknoppen samen even breed als de zoekbalk, niet breder.
        smal = []
        for bw in (640, 660):
            await pg.set_viewport_size({'width': bw, 'height': 700}); await pg.wait_for_timeout(300)
            smal.append(await pg.evaluate("() => { window.__doen.toonScherm('doen'); const b = [...document.querySelectorAll('nav button')], vv = [...document.querySelectorAll('.invoerbalk')].find((e) => e.offsetParent); if (!vv) return 'geen zoekbalk'; const v = vv.getBoundingClientRect(); return Math.round(b[0].getBoundingClientRect().left - v.left) + ',' + Math.round(b[b.length - 1].getBoundingClientRect().right - v.right); }"))
        check('tabknoppen op 640 en 660 px: even breed als de zoekbalk (niet tot de rand)', smal == ['0,0', '0,0'], smal)
        # Een zwevende melding (zonder knop) op de laptop: precies boven de kaarten, ook met de scrollbalk van de lijst.
        zw = []
        for bw in (1280, 660):
            await pg.set_viewport_size({'width': bw, 'height': 700}); await pg.wait_for_timeout(300)
            zw.append(await pg.evaluate("async () => { window.__doen.toonScherm('doen'); melding('m-meet', 'Meten.', [], 'info'); meldingTijdelijk('m-meet'); await new Promise((x) => setTimeout(x, 100)); const m = document.querySelector('#zwevend .melding'), k = document.querySelector('#doenLijst > *'); if (!m || !k) return 'geen'; const a = m.getBoundingClientRect(), c = k.getBoundingClientRect(); meldingWeg('m-meet'); return Math.round(a.left - c.left) + ',' + Math.round(a.right - c.right); }"))
        check('zwevende melding op 1280 en 660 px: precies boven de kaarten (niet een halve scrollbalk naar rechts)', zw == ['0,0', '0,0'], zw)
        await pg.set_viewport_size({'width': 360, 'height': 700}); await pg.wait_for_timeout(300)
        tm = await pg.evaluate("() => { const b = [...document.querySelectorAll('nav button')]; return [Math.round(b[0].getBoundingClientRect().left), Math.round(b[b.length - 1].getBoundingClientRect().right)]; }")
        check('tabknoppen: op 1280 px binnen 612 px in het midden, op 360 px de hele breedte', tb[0] == (1280 - 612) // 2 and tb[1] == (1280 + 612) // 2 and tm == [0, 360], [tb, tm])
        # Breder op een groot scherm (16 dec; 17 dec: met de helft van het scherm, niet van het venster): minstens 640 en
        # hooguit 960 px, nooit breder dan het venster; zoekbalk (als die in beeld is), tabknoppen en een paneel even breed.
        br = []
        for sw, bw in ((1000, 1000), (1440, 1440), (2400, 2400), (1920, 960), (1920, 1920)):
            await pg.set_viewport_size({'width': bw, 'height': 700}); await pg.wait_for_timeout(200)
            br.append(await pg.evaluate("""(sw) => { Object.defineProperty(screen, 'availWidth', { configurable: true, get: () => sw }); schermHalf(); return new Promise((ok) => setTimeout(() => {
              const sc = document.querySelector('.scherm:not([hidden])').getBoundingClientRect(), b = [...document.querySelectorAll('nav button')], vs = [...document.querySelectorAll('.invoerbalk')].find((e) => e.offsetParent), v = vs ? vs.getBoundingClientRect() : { width: sc.width - 28 };
              keuzeLijst({ titel: 'Test', secties: [{ opties: [{ id: 'a', naam: 'A' }] }], kies: () => {} }); const p = document.querySelector('#keuze .paneel').getBoundingClientRect(); window.__doen.sluitKeuze();
              const w = Math.round(sc.width), i = w - 28, vol = Math.round(document.querySelector('main').clientWidth); ok([w === vol ? 'vol' : w, Math.round(v.width) === i, Math.round(b[b.length - 1].getBoundingClientRect().right - b[0].getBoundingClientRect().left) === i, Math.round(p.width) === i].join('/')); }, 150)); }""", sw))
        await pg.set_viewport_size({'width': 360, 'height': 700}); await pg.evaluate("() => { delete screen.availWidth; schermHalf(); }"); await pg.wait_for_timeout(300)
        check('breed scherm: de inhoud tot de helft van het scherm (640 / 720 / hooguit 960), een venster op de halve breedte gevuld; zoekbalk, tabknoppen en paneel even breed', br == ['640/true/true/true', '720/true/true/true', '960/true/true/true', 'vol/true/true/true', '960/true/true/true'], br)

        # 11. Notitie met meer regels: in een lijst één regel (de band onder de kop van een map bestaat niet meer, 12 dec)
        nr = await pg.evaluate("""() => { window.__doen.toonScherm('doen'); const s = document.getElementById('scherm-doen'); const uit = [];
          for (const [kl, tekst] of [['actierij', 'Eén'], ['actierij', 'Een\\nTwee\\nDrie\\nVier']]) {
            const d = document.createElement('div'); d.className = kl; d.appendChild(notitieRegel({ notitie: tekst + ' #tag', link: 'https://www.voorbeeld.nl' })); s.appendChild(d);
            const n = d.querySelector('.ntekst'); uit.push([Math.round(n.getBoundingClientRect().height), n.scrollHeight > n.clientHeight + 1, !!d.querySelector('.ntags .tag'), !!d.querySelector('.link')]); d.remove(); }
          return uit; }""")
        een = nr[0][0]
        check('notitie met meer regels: lijst 1 regel (rest afgekapt); tags en link eronder', een > 10 and abs(nr[1][0] - een) <= 2 and nr[1][1] and all(x[2] and x[3] for x in nr), nr)

        # 12. Scrollbalk verspringt niet; knop terug naar nu onder de datum
        sg = await pg.evaluate("() => getComputedStyle(document.querySelector('main')).scrollbarGutter")
        await pg.evaluate("() => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); window.__doen.bewerkStand.datum = window.__doen.verschuif(window.__doen.datumTekst(new Date()), 3, 'dag'); tekenWanneer(); }"); await stil(pg, 100)
        nu = await pg.evaluate("() => { const bl = document.getElementById('wanneerBlader'), n = document.getElementById('wanneerNu').getBoundingClientRect(), b = bl.getBoundingClientRect(), pijl = [...bl.querySelectorAll('[aria-label=Eerder],[aria-label=Later]')].map((x) => Math.round(x.getBoundingClientRect().width)); return [document.getElementById('wanneerNu').getAttribute('aria-label'), Math.round(n.width) >= 44 && Math.round(n.height) >= 44, Math.abs(n.left - b.left) <= 3, pijl.join(), document.getElementById('datumVeld').previousElementSibling.id]; }")
        await pg.evaluate("() => window.__doen.actieDicht()")
        check('scrollbalk: ruimte blijft vrij; datumveld onder de notitie, kalendericoon links is de knop Vandaag (44 px), pijlen 40 px (1 dec)', sg == 'stable' and nu == ['Vandaag', True, True, '40,40', 'notitieVeld'], [sg, nu])

        # 13. Vegen: Doen rechts = afvinken, links = notitie (ook zonder); Archief links = weg; lang indrukken = notitie
        await pg.set_viewport_size({'width': 360, 'height': 700}); await pg.wait_for_timeout(200)
        await pg.evaluate("() => { for (const m of document.querySelectorAll('.melding')) m.remove(); }")
        cdp2 = await ctx.new_cdp_session(pg)
        async def veeg(sel, dx, dy=0):
            x, y = await pg.evaluate("(s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }", sel)
            await cdp2.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
            for i in range(1, 13):
                await cdp2.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx * i / 12, 'y': y + dy * i / 12}]})
                await stil(pg, 16)
            await cdp2.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            await pg.wait_for_timeout(250)
        await pg.evaluate("() => { window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'vg001', velden: { naam: 'Veegactie' } }, { actie: 'nieuw', soort: 'item', id: 'vg002', velden: { naam: 'Veegnotitie', notitie: 'Halfvol' } }]); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); document.querySelector('#doenLijst .actierij[data-id=vg001]').id = 'dveeg'; document.querySelector('#doenLijst .actierij[data-id=vg002]').id = 'nveeg'; document.getElementById('nveeg').scrollIntoView({ block: 'center' }); }"); await pg.wait_for_timeout(150)
        await veeg('#nveeg', 60)
        kort = await pg.evaluate("() => !window.__doen.lijstenStand.vertrekt.has('vg002') && !document.querySelector('#doenLijst .actierij.vegen')")
        await veeg('#nveeg', -200)
        links = await pg.evaluate("() => { const k = document.getElementById('keuze'); const v = !!k && /Halfvol/.test(k.textContent) && document.getElementById('actieScherm').hidden; if (k) k.querySelector('.kruis').click(); return v; }")
        await stil(pg, 100)
        await veeg('#nveeg', 80, 200)
        schuin = await pg.evaluate("() => !window.__doen.lijstenStand.vertrekt.has('vg002') && !document.getElementById('keuze')")
        await pg.evaluate("() => document.getElementById('nveeg').scrollIntoView({ block: 'center' })"); await stil(pg, 100)
        x, y = await pg.evaluate("() => { const r = document.querySelector('#nveeg .nm').getBoundingClientRect(); return [r.x + 10, r.y + r.height / 2]; }")
        await pg.evaluate("() => { vegen.open.h = 'lezen'; }")  # 7 dec: standaard is vasthouden Menu; hier het leesvenster (focus)
        await cdp2.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]}); await pg.wait_for_timeout(650)
        al = await pg.evaluate("() => !!document.getElementById('keuze')")
        # 2 dec: na lang indrukken staat de focus op het kruisje, maar zonder focusrand (die is voor het toetsenbord).
        rand = await pg.evaluate("() => { const kr = document.querySelector('#keuze .kruis'); if (!kr || document.activeElement !== kr) return 'geen focus'; const cs = getComputedStyle(kr); return cs.outlineStyle + '/' + cs.boxShadow; }")
        check('leesvenster na lang indrukken: focus op het kruisje zonder focusrand (2 dec)', rand == 'none/none', rand)
        await cdp2.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(300)
        lang = al and await pg.evaluate("() => { const k = document.getElementById('keuze'); const v = !!k && /Halfvol/.test(k.textContent) && document.getElementById('actieScherm').hidden; if (k) k.querySelector('.kruis').click(); if (!document.getElementById('actieScherm').hidden) window.__doen.actieDicht(); return v; }")
        # 7 dec: de standaard (Menu) met een echte vinger: het menu van de regel, de vinger er nog op; geen bewerkscherm.
        await pg.evaluate("() => { vegen.open.h = 'menu'; }"); await pg.wait_for_timeout(500)
        await cdp2.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]}); await pg.wait_for_timeout(650)
        menu_v = await pg.evaluate("() => [...document.querySelectorAll('.rijmenu button')].map((b) => b.textContent).join()")
        await cdp2.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(500)
        menu_na = await pg.evaluate("() => !!document.querySelector('.rijmenu') && document.getElementById('actieScherm').hidden")
        await pg.evaluate("() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }"); await pg.wait_for_timeout(100)
        check('lang indrukken met een echte vinger (standaard Menu, 7 dec): het menu van de regel; na loslaten blijft het open, geen bewerkscherm', menu_v.startswith('Vandaag,Morgen,Vastzetten,Belangrijk,Onbelangrijk,Afronden,Afronden en volgen,Leesvenster') and menu_na, [menu_v, menu_na])
        # 2 dec: in het lijstscherm vegen de regels zoals op Lijsten (echte aanraking): links lezen, rechts afvinken.
        await pg.evaluate("async () => { const oud = gekozen; window.__doen.handelen([{ actie: 'nieuw', soort: 'map', id: 'cm001', velden: { naam: 'Veegmap' } }]); const m = window.__doen.leegModel(); m.map = { naam: 'Veegmap' }; window.__doen.modellen.set('cm001', m); window.__doen.kopieen.set('cm001', { formaat: FORMAAT, tekst: '{}', eTag: '' }); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'lijst', id: 'lm001', velden: { naam: 'Veeglijst' } }); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'vm001', velden: { naam: 'Mapveeg', lijst: 'lm001', notitie: 'Inmap' } }); gekozen = 'cm001'; window.__doen.afgeleid(); gekozen = oud; window.__doen.afgeleid(); window.__doen.toonScherm('mappen'); window.__doen.mapOpenen('cm001'); await new Promise((x) => setTimeout(x, 80)); window.__doen.lijstOpenen('lm001'); await new Promise((x) => setTimeout(x, 80)); }")
        await veeg('#mapScherm .zoekrij[data-id="vm001"]', -220)
        mlinks = await pg.evaluate("() => { const k = document.getElementById('keuze'); const v = !!k && /Inmap/.test(k.textContent) && !document.getElementById('scherm-mappen').hidden; if (k) window.__doen.sluitKeuze(); return v; }")
        await stil(pg, 100)
        await veeg('#mapScherm .zoekrij[data-id="vm001"]', 220)
        mrechts = await pg.evaluate("() => window.__doen.lijstenStand.vertrekt.has('vm001') && !document.getElementById('scherm-mappen').hidden")
        await pg.wait_for_timeout(1800)
        await pg.evaluate("() => { window.__doen.lijstSluiten(); window.__doen.mapSluiten(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); }"); await stil(pg, 100)
        check('lijstscherm: vegen naar links opent het leesvenster, naar rechts vinkt af, geen tabwissel (2 dec)', mlinks and mrechts, str(mlinks) + '/' + str(mrechts))
        await pg.evaluate("() => document.getElementById('dveeg').scrollIntoView({ block: 'center' })"); await stil(pg, 100)
        await veeg('#dveeg', 200)
        doen_r = await pg.evaluate("() => window.__doen.lijstenStand.vertrekt.has('vg001')")
        await pg.wait_for_timeout(1800)
        panY = await pg.evaluate("() => getComputedStyle(document.querySelector('#doenLijst .actierij')).touchAction")
        await pg.evaluate("() => { ((l) => handelen(l.flatMap((a) => { const r = itemVan(a), m = modelVan(a.b || ''); return [Object.assign({ actie: 'archief', soort: 'archief', b: a.b, id: archiefId(r.id) }, archiefVelden(m, r)), { actie: 'weg', soort: 'item', b: a.b, id: a.id }]; })))(window.__doen.acties.filter((a) => a.id === 'vg001' && !a.open)); window.__doen.gedaanOpenen(); }"); await pg.wait_for_timeout(300); await pg.evaluate("() => window.__alleDagenOpen()")  # Archief pas na archiveren (1 dec)
        await pg.evaluate("() => { const r = [...document.querySelectorAll('#gedaanScherm .gedaanrij')].find((x) => /Veegactie/.test(x.textContent)); r.id = 'hveeg'; window.__hid = r.dataset.id; }")
        await veeg('#hveeg', -200)
        lees_g = await pg.evaluate("() => !!document.querySelector('#keuze .lsbewerk') && !!document.querySelector('#keuze .leesnaam') && window.__doen.model.archief.has(window.__hid)")
        await pg.evaluate("() => { window.__doen.sluitKeuze(); vegen.gedaan.l = 'weg'; }"); await stil(pg, 100)
        await veeg('#hveeg', -200)
        weg = await pg.evaluate("() => !window.__doen.model.archief.has(window.__hid) && [...document.querySelectorAll('.melding')].some((m) => /Veegactie/.test(m.textContent) && /Ongedaan maken/.test(m.textContent))")
        await pg.evaluate("() => [...[...document.querySelectorAll('.melding')].pop().querySelectorAll('button')].find((b) => /Ongedaan maken/.test(b.textContent)).click()"); await pg.wait_for_timeout(200)
        terug = await pg.evaluate("() => window.__doen.model.archief.has(window.__hid)")
        await pg.evaluate("() => { vegen.gedaan.l = 'lezen'; }")
        await pg.evaluate("() => window.__doen.gedaanSluiten()")
        check('vegen: kort = terug, links = notitie, schuin = niets, lang indrukken = notitie (vinger er nog op, geen bewerkscherm), rechts = afvinken; rij pan-y; Gedaan links = leesvenster (7 dec), ingesteld op Verwijderen: weg met Ongedaan maken',
              [kort, links, schuin, lang, doen_r, panY == 'pan-y', lees_g, weg, terug] == [True] * 9, [kort, links, schuin, lang, doen_r, panY, lees_g, weg, terug])
        # Vegen naast de regels op Lijsten (1 dec): eerst langs de filters, voorbij het laatste of eerste naar het tabblad.
        await pg.evaluate("() => { window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); const z = document.createElement('div'); z.id = 'veegvlak'; z.style.height = '60px'; $('doenLijst').appendChild(z); }"); await pg.wait_for_timeout(150)
        stappen = []
        for i in range(5):
            await pg.evaluate("() => { if (!document.getElementById('veegvlak')) { const z = document.createElement('div'); z.id = 'veegvlak'; z.style.height = '60px'; $('doenLijst').appendChild(z); } document.getElementById('veegvlak').scrollIntoView({ block: 'center' }); }")
            await veeg('#veegvlak', -200)
            stappen.append(await pg.evaluate("() => document.getElementById('scherm-doen').hidden ? 'tab:' + TABS.find((n) => !$('scherm-' + n).hidden) : window.__doen.lijstenStand.filter"))
        await pg.evaluate("() => { window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); const z = document.createElement('div'); z.id = 'veegvlak'; z.style.height = '60px'; $('doenLijst').appendChild(z); z.scrollIntoView({ block: 'center' }); }"); await pg.wait_for_timeout(150)
        await veeg('#veegvlak', 200)
        stappen.append(await pg.evaluate("() => document.getElementById('scherm-doen').hidden ? 'tab:' + TABS.find((n) => !$('scherm-' + n).hidden) : window.__doen.lijstenStand.filter"))
        await pg.evaluate("() => { window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); }")
        check('vegen op Lijsten: eerst de periodes (Nu, Later, Ooit; 12 dec: Herhaal is een schakelaar en doet niet mee), dan Archief (4 dec); terug vanaf Alles: Mappen', stappen[:4] == ['nu', 'later', 'ooit', 'tab:gedaan'] and stappen[-1] == 'tab:mappen', stappen)
        # Vegen op een (inklap)kop doet niets (4 dec): geen ander filter of tabblad.
        await pg.evaluate("() => { window.__doen.toonScherm('mappen'); const k = document.querySelector('#mapLijst .kopbalk'); k.id = 'veegkop'; k.scrollIntoView({ block: 'center' }); }"); await pg.wait_for_timeout(150)
        await veeg('#veegkop', -200)
        kopveeg = await pg.evaluate("() => TABS.find((n) => !$('scherm-' + n).hidden)")
        await pg.evaluate("() => window.__doen.toonScherm('doen')")
        check('vegen op een kop (Mappen): niets, het tabblad blijft', kopveeg == 'mappen', kopveeg)

        # 15. Regelafstand in het notitiepaneel gelijk aan de lijsten
        maat = await pg.evaluate("""async () => {
          const meet = (box) => { if (!box) return 'geen'; const r = [...box.querySelectorAll(':scope > .nregel')].map((x) => x.getBoundingClientRect());
            const gaps = []; for (let i = 1; i < r.length; i++) gaps.push(Math.round(r[i].top - r[i - 1].bottom));
            const f = getComputedStyle(box.querySelector('.nregel')); return f.fontSize + '/' + f.lineHeight + '/' + [...new Set(gaps)].join(','); };
          window.__doen.handelen([{ actie: 'zet', soort: 'item', id: 'ac1', veld: 'notitie', oud: '#Ronnie', nieuw: 'Eerste regel\\nTweede regel #Ronnie' }]);
          const a = window.__doen.acties.find((x) => x.id === 'ac1'); notitiePaneel(a, actieVol(a)); await new Promise((r) => setTimeout(r, 100));
          const p = meet(document.querySelector('#keuze .notitievol')); window.__doen.sluitKeuze(); return p; }""")
        check('regelafstand: notitiepaneel 17 px, regelhoogte 22,1 px, geen extra ruimte', maat == '17px/22.1px/0', maat)

        # 16. Bewerkscherm openen op een touchscherm: focus op de kop, geen invoerveld (dus geen toetsenbord)
        fc = await pg.evaluate("""async () => {
          window.__doen.actieOpenen('ac1'); await new Promise((r) => setTimeout(r, 100));
          const e = document.activeElement; const uit = e.tagName + '/' + e.textContent; window.__doen.actieDicht(); return uit; }""")
        check('bewerkscherm op touch: focus op de kop "Actie", niet in een invoerveld', fc == 'H2/Actie', fc)

        # 18. Randen van invoervelden: licht (bewuste keuze, zie ontwerp §7a); versiestempel grijs als de andere grijze tekst
        rand = await pg.evaluate("""async () => { window.__doen.actieOpenen('ac1'); await new Promise((r) => setTimeout(r, 100));
          const c = getComputedStyle(document.getElementById('actieNotitie')).borderTopColor; window.__doen.actieDicht();
          return [c, getComputedStyle(document.querySelector('.stempel')).color]; }""")
        check('randen invoervelden licht #C7D0DA (bewuste keuze), versiestempel var(--grijs)', rand == ['rgb(199, 208, 218)', 'rgb(90, 100, 114)'], rand)

        # Gedane hoeken (29 nov): knoppen en velden 6px, kaarten 10px; kop + lijst één blok; ingeklapt de kop rond.
        await pg.evaluate("() => { for (const k of document.querySelectorAll('#keuze')) k.remove(); window.__doen.toonScherm('instellingen'); tekenLokaal(); }"); await stil(pg, 100)
        r = await pg.evaluate('''() => { const cs = (el) => el ? getComputedStyle(el) : null, sel = (q) => cs(document.querySelector(q));
          const kaart = [...document.querySelectorAll('#scherm-instellingen .blok')].find((b) => b.querySelector('.kopbalk') && b.querySelector('.kaart:not([hidden])'));
          return [sel('#scherm-instellingen .knop').borderTopLeftRadius, sel('#scherm-instellingen .mveld').borderTopLeftRadius, cs(kaart.querySelector('.kopbalk')).borderTopLeftRadius,
            cs(kaart.querySelector('.kopbalk')).borderBottomLeftRadius, cs(kaart.querySelector('.kaart:not([hidden])')).borderTopLeftRadius,
            cs(kaart.querySelector('.kaart:not([hidden])')).borderBottomLeftRadius, sel('#scherm-instellingen .kaart').overflow, sel('#tagLijst').overflowY, sel('#tagLijst').borderTopLeftRadius].join(); }''')
        check('ronde hoeken: knop 6, keuzeveld 6, kop boven 10 en onder 0, kaart boven 0 en onder 10, kaart knipt af; de taglijst blijft scrollen', r == '6px,6px,10px,0px,0px,10px,hidden,auto,10px', r)
        # Wacht (11 dec): de regel is zo hoog en breed als het linkveld, en de zandloper ligt boven het datumvak (een tik
        # op de zandloper mag niet in het datumvak belanden).
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await new Promise((x) => setTimeout(x, 50));
          const kn = document.getElementById('uitgesteldKnop'), vak = document.querySelector('#uitgesteldVeld .uitgestelddatum'), link = document.getElementById('actieLink');
          kn.scrollIntoView({ block: 'center' }); await new Promise((x) => setTimeout(x, 30));
          const a = kn.getBoundingClientRect(), v = vak.getBoundingClientRect(), l = link.getBoundingClientRect();
          const boven = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2), inp = document.elementFromPoint(v.right - 30, v.top + v.height / 2);
          const res = [kn.contains(boven), inp && inp.id, Math.round(v.height) === Math.round(l.height), Math.round(v.width) === Math.round(l.width), Math.round(a.width), getComputedStyle(vak).borderTopWidth === getComputedStyle(link).borderTopWidth];
          window.__doen.actieDicht(); return res.join(); }''')
        check('wacht: de regel als het linkveld (hoogte, breedte, rand); de zandloper (44 px) ligt boven het datumvak, rechts ervan het datumvak', r == 'true,uitgesteldDatum,true,true,44,true', r)
        # Gedaan, de knop Volgen (12 dec): direct rechts van het doosje met zijn aantal, eerst de vlag en dan het aantal
        # (zo groot als het aantal bij het doosje); de knop groeit mee met het getal (ook ingedrukt valt het getal binnen
        # het vlak) en de filters rechts verschuiven niet.
        # Het aantal naast de vlag als de vlag aan staat (13 dec, gemeld): leesbaar in licht en donker (contrast met de
        # achtergrond van de kop minstens 4,5), in de kleur van de vlag en niet wit op een lichte tint.
        r = await pg.evaluate("""async () => { const w = () => new Promise((x) => setTimeout(x, 100)), uit = [];
          const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
          for (const stand of ['uit', 'aan']) { donkerZetten({ stand }); window.__doen.toonScherm('doen'); window.__doen.gedaanOpenen(); await w();
            const vb = document.querySelector('#gedaanScherm .gedaanvolg'); if (!vb) { uit.push('geen vlagknop'); continue; }
            if (vb.getAttribute('aria-checked') !== 'true') { vb.click(); await w(); }
            const k = document.querySelector('#gedaanScherm .gedaanvolg'), a = lum(getComputedStyle(k.querySelector('.n')).color), b = lum(getComputedStyle(k).backgroundColor);
            uit.push(k.getAttribute('aria-checked') + '/' + ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 3)); k.click(); await w(); window.__doen.gedaanSluiten(); }
          donkerZetten({ stand: 'uit' }); return uit.join(); }""")
        check('Gedaan: de vlag gekozen (een vol vlak, zoals een filter op Lijsten): het aantal erop te lezen, in licht en donker', r == 'true/true,true/true', r)
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); window.__doen.toonScherm('doen'); window.__doen.gedaanOpenen(); await w();
          const kop = document.querySelector('#gedaanScherm .wdkop').getBoundingClientRect(), b = (s) => document.querySelector('#gedaanScherm ' + s).getBoundingClientRect(), mid = (x) => Math.round(x.top + x.height / 2);
          toonScherm('doen'); await w(); const lf = Math.round(document.querySelector('#doenFilters .filter').getBoundingClientRect().width); window.__doen.gedaanOpenen(); await w();
          const kaart = b('.gedaanlijst .klapkop'), doos = b('.gedaanalles'), kies = b('.gedaankiesknop'), vlag = b('.gedaanvolg'), her = b('.gedaanherhaal'), n = document.querySelector('#gedaanScherm .gedaanalles .n');
          const gelijk = [doos, vlag, her].every((x) => Math.round(x.width) >= lf - 1), naast = Math.round(vlag.left - doos.right) === 6 && Math.round(her.left - vlag.right) === 6;
          n.textContent = '5000'; document.querySelector('#gedaanScherm .gedaanvolg .n').textContent = '1000'; const d2 = document.querySelector('#gedaanScherm .gedaanalles');
          const past = [...document.querySelectorAll('#gedaanScherm .gedaanfilter')].every((x) => x.scrollWidth <= x.clientWidth + 1) && Math.round(b('.gedaankiesknop').right) === Math.round(kaart.right);
          const uit = [Math.round(doos.left) === Math.round(kaart.left), gelijk, naast, Math.round(kies.right) === Math.round(kaart.right), [vlag, her, kies].every((x) => Math.abs(mid(x) - mid(doos)) <= 1), past];
          window.__doen.gedaanSluiten(); return uit.join(); }''')
        check('Gedaan: de filterbalk: links Alles, de vlag en Herhaal (minstens zo breed als op Lijsten, 6 px ertussen), rechts het hokje; één hoogte; met 5000 en 1000 past alles', r == 'true,true,true,true,true,true', r)
        # Instellingen, Gedaan (12 dec): drie keuzes bij "Gedaan open" passen naast elkaar op een smal scherm (elk op één
        # regel, niets afgekapt), en "Gedaan openen met" heeft de vorm van "Standaard tonen" (icoon met de naam eronder, even hoog).
        r = await pg.evaluate('''async () => { const w = (n) => new Promise((x) => setTimeout(x, n || 150)); window.__doen.toonScherm('instellingen'); await w();
          const blok = document.querySelector('[data-klap="lijsten"]'); if (!blok.querySelector('.kaart').offsetHeight) { blok.querySelector('.kopbalk').click(); await w(); }
          const bs = [...document.querySelectorAll('#gedaanOpen button')], past = bs.every((b) => { const r = document.createRange(); r.selectNodeContents(b); return b.scrollWidth <= b.clientWidth && r.getClientRects().length === 1; });
          const t = (b) => Math.round(b.getBoundingClientRect().top), uit = [bs.length, past, t(bs[0]) === t(bs[1]) && t(bs[2]) === t(bs[3]) && t(bs[2]) > t(bs[0]), !document.getElementById('gedaanStandaard')];
          window.__doen.toonScherm('doen'); await w(); return uit.join(); }''')
        check('Instellingen: de vier keuzes bij Gedaan opent met twee bij twee, elk voluit op één regel', r == '4,true,true,true', r)
        # Datum bovenaan in een lange notitie (11 dec, schermafdruk van de gebruiker): de nieuwe eerste regel staat onder de vaste kop
        # van het bewerkscherm, niet erachter.
        r = await pg.evaluate('''async () => { const w = (n) => new Promise((x) => setTimeout(x, n || 80)); window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await w();
          const vak = document.getElementById('actieNotitie'); vak.value = Array.from({ length: 60 }, (_, i) => 'regel ' + i).join('\\n'); vak.dispatchEvent(new Event('input', { bubbles: true })); vak.focus(); await w();
          const s = scrollOuder(vak); s.scrollTop = s.scrollHeight; await w();
          const kn = [...document.querySelectorAll('#actieScherm .wdkop .notknop')].find((b) => b.getAttribute('aria-label') === 'Datum bovenaan'); kn.click(); await w(200);
          const kop = document.querySelector('#actieScherm .wdkop').getBoundingClientRect(), v = vak.getBoundingClientRect(), regel = parseFloat(getComputedStyle(vak).lineHeight);
          const pt = parseFloat(getComputedStyle(vak).paddingTop) + parseFloat(getComputedStyle(vak).borderTopWidth); const uit = [Math.round(v.top + pt) >= Math.round(kop.bottom), v.top < kop.bottom + 2 * regel, s.scrollHeight > s.clientHeight + 200, Math.round(v.top + pt - kop.bottom)];
          vak.value = ''; vak.dispatchEvent(new Event('input', { bubbles: true })); window.__doen.actieDicht(); const k = [...document.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Weggooien'); if (k) k.click(); await w();
          return uit.join(); }''')
        check('Datum bovenaan in een lange notitie: de eerste regel staat onder de vaste kop (niet erachter) en dicht eronder', r.startswith('true,true,true,'), r)
        # De prioriteitsknop op neutraal (11 dec: leek niet grijs): het uitroepteken in de knop en in het menu is grijs
        # (--merk-uit), ook in de donkere stand.
        r = await pg.evaluate('''async () => { const w = (n) => new Promise((x) => setTimeout(x, n || 250)), uit = [];
          const kleur = (c) => { const e = document.createElement('i'); e.style.color = c; document.body.appendChild(e); const x = getComputedStyle(e).color; e.remove(); return x; };
          handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'pn901', velden: { naam: 'Neutraalproef' } }], gekozen)); afgeleid();
          for (const dk of [false, true]) {
            donkerZetten({ stand: dk ? 'aan' : 'uit' }); await w(); window.__doen.toonScherm('doen'); actieOpenen('pn901'); await w();
            const grijs = kleur(getComputedStyle(document.documentElement).getPropertyValue('--merk-uit').trim());
            document.getElementById('actiePrio').click(); await w(100);
            const f = (el) => [...el.querySelectorAll('path,circle')].every((p) => getComputedStyle(p).fill === grijs);
            uit.push(f(document.querySelector('#actiePrio .merkuit')) && f(document.querySelectorAll('.rijmenu button')[1].querySelector('.merkuit')));
            rijMenuDicht(); actieDicht(); await w(100);
          }
          donkerZetten({ stand: 'uit' }); handelen(metDoel([{ actie: 'weg', soort: 'item', id: 'pn901' }], gekozen)); afgeleid(); await w(); return uit.join(); }''')
        check('prioriteitsknop op neutraal: het uitroepteken grijs in de knop en in het menu, licht en donker', r == 'true,true', r)
        # De volgordeknop bij Favorieten, ingedrukt in de donkere stand (11 dec, schermafdruk van de gebruiker: een egaal vlak): de
        # puntjes zijn wit, niet de kleur van het vlak. En in Gedaan schuift een opengeklapte dag onder de vaste kop (68).
        r = await pg.evaluate('''async () => { const w = (n) => new Promise((x) => setTimeout(x, n || 250));
          const soort = Object.keys(VELDEN).find((k) => /map/.test(k)), al = new Set(centraalModel.mappen.keys());
          for (const [id, naam] of [['mproef01', 'Proef een'], ['mproef02', 'Proef twee']]) centraalModel.mappen.set(id, recordUitJson(soort, id, { naam, fav: '1' }));
          donkerZetten({ stand: 'aan' }); await w(); window.__doen.toonScherm('mappen'); tekenMappen(); await w(100);
          document.querySelector('.volgorde').click(); await w(100);
          const k = document.querySelector('.volgorde'), uit = getComputedStyle(k.querySelector('svg')).fill + '|' + (getComputedStyle(k).backgroundColor !== getComputedStyle(k.querySelector('svg')).fill);
          k.click(); for (const id of ['mproef01', 'mproef02']) if (!al.has(id)) centraalModel.mappen.delete(id);
          donkerZetten({ stand: 'uit' }); tekenMappen(); window.__doen.toonScherm('doen'); await w();
          return uit; }''')
        check('volgordeknop ingedrukt, donker: witte puntjes op het vlak', r == 'rgb(255, 255, 255)|true', r)
        # Universal pin (12 dec): het seintje "+n" staat direct rechts van de punaise in de kop Vastgezet, op dezelfde
        # hoogte, en is in beide standen leesbaar.
        r = await pg.evaluate('''async () => { const w = (n) => new Promise((x) => setTimeout(x, n || 250)), uit = [];
          const soort = Object.keys(VELDEN).find((k) => /map/.test(k));
          for (const id of ['mproef01', 'mproef02']) centraalModel.mappen.set(id, recordUitJson(soort, id, { naam: 'Proef ' + id, vast: '1' }));
          const lum = (c) => { const [r, g, b] = c.match(/[0-9.]+/g).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
          for (const stand of ['uit', 'aan']) { donkerZetten({ stand }); afgeleid(); toonScherm('doen'); tekenLijsten(); await w();
            const k = document.querySelector('.pinelders'); if (!k) { uit.push('geen seintje'); continue; }
            const pin = k.parentElement.querySelector('svg').getBoundingClientRect(), b = k.getBoundingClientRect(), st = getComputedStyle(k);
            const a = lum(st.color), o = lum(st.backgroundColor), c = (Math.max(a, o) + 0.05) / (Math.min(a, o) + 0.05);
            const gat = b.left - pin.right, mid = Math.abs((b.top + b.bottom) / 2 - (pin.top + pin.bottom) / 2);
            uit.push([k.textContent, gat >= 4 && gat <= 16, mid <= 1.5, c >= 4.5, b.height >= 24].join('/')); }
          donkerZetten({ stand: 'uit' }); for (const id of ['mproef01', 'mproef02']) centraalModel.mappen.delete(id); afgeleid(); tekenLijsten(); await w(); return uit.join(); }''')
        check('universal pin: "+2" direct rechts van de punaise, op dezelfde hoogte, leesbaar in licht en donker', r == '+2/true/true/true/true,+2/true/true/true/true', r)
        # Openklappen in Gedaan (11 dec, gemeten): rijen buiten beeld hebben een geschatte hoogte, waardoor de dagkop na het
        # schuiven achter de vaste kop of uit beeld kwam (oude code: 14 px erachter of 37 px boven de rand). Nu: de dagkop
        # staat direct onder de vaste kop, ook als de dag vanaf de onderrand wordt opengeklapt.
        r = await pg.evaluate('''async () => { const w = (n) => new Promise((x) => setTimeout(x, n || 250)), ids = [], hs = [];
          const dag = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return datumTekst(d); };
          for (let n = 1; n <= 8; n++) for (let i = 0; i < 7; i++) { const id = 'sg' + n + i + '0'; ids.push(id); hs.push({ actie: 'nieuw', soort: 'item', id, velden: { naam: 'Schuifproef ' + n + i, notitie: i % 2 ? 'Notitie erbij' : '', klaar: dag(n) + 'T10:0' + i } }); }
          handelen(metDoel(hs, gekozen)); afgeleid();
          window.__doen.toonScherm('gedaan'); await w(400);
          const m = document.getElementById('midden'), ks = () => [...document.querySelectorAll('#gedaanScherm .gedaanlijst [data-klapkop]')], uit = [], n = ks().length;
          for (const i of [n - 2, n - 1]) {
            if (!ks()[i]) { uit.push('geen kop ' + i); continue; }
            if (ks()[i].closest('section').offsetHeight > 80) { ks()[i].click(); await w(500); }
            const mr = m.getBoundingClientRect(), kr = ks()[i].getBoundingClientRect(); m.scrollTop += kr.top - (mr.bottom - kr.height / 2); await w(150);
            const voor = ks()[i].getBoundingClientRect().top; ks()[i].click(); await w(700);
            uit.push(Math.round(ks()[i].getBoundingClientRect().top - voor));
          }
          handelen(metDoel(ids.map((id) => ({ actie: 'weg', soort: 'item', id })), gekozen)); afgeleid(); window.__doen.toonScherm('doen'); await w();
          return uit.join(); }''')
        check('Gedaan: een kop openklappen vanaf de onderrand: de kop blijft staan waar je klikte (14 dec: schoof eerst naar boven)', all(x.lstrip('-').isdigit() and abs(int(x)) <= 1 for x in r.split(',')) and len(r.split(',')) == 2, r)
        # Het teken Uitgesteld achter de naam (11 dec: leek kleiner dan het inbox-teken en stond lager): ongeveer even groot
        # en op dezelfde hoogte als het inbox-teken ernaast.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); window.__doen.toonScherm('doen');
          const v = window.__doen.datumTekst(new Date());
          handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'ut901', velden: { naam: 'Uitsteltekenproef', uitgesteld: v, inbox: '1' } }], gekozen)); afgeleid();
          const z = document.getElementById('doenTekst'); z.value = 'Uitsteltekenproef'; z.dispatchEvent(new Event('input')); await w();
          const rij = document.querySelector('.actierij[data-id="ut901"]'), a = rij.querySelector('.innieuw svg').getBoundingClientRect(), b = rij.querySelector('.uitgesteldteken svg').getBoundingClientRect();
          const uit = [Math.round(b.height), Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) <= 1, Math.abs(b.width - a.width) <= 2];
          z.value = ''; z.dispatchEvent(new Event('input')); handelen(metDoel([{ actie: 'weg', soort: 'item', id: 'ut901' }], gekozen)); afgeleid(); await w(); return uit.join(); }''')
        check('teken Uitgesteld in een regel: 20 px, op dezelfde hoogte en ongeveer zo breed als het inbox-teken', r == '20,true,true', r)
        # De wisselknop links (actie of notitie) is even groot als het rondje Afronden rechts (11 dec: hij leek te klein).
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await new Promise((x) => setTimeout(x, 50));
          document.getElementById('actieAfronden').click(); await new Promise((x) => setTimeout(x, 30));
          const b = (sel) => document.querySelector(sel).getBoundingClientRect();
          const om = b('#actieOmzetten svg circle').width, af = b('#actieAfronden svg circle').width;
          document.getElementById('actieOmzetten').click(); await new Promise((x) => setTimeout(x, 30));
          const bl = b('#actieOmzetten svg path').height + 1.8;
          window.__doen.actieDicht(); const k = document.querySelector('#keuze .knop'); if (k) [...document.querySelectorAll('#keuze .knop')].pop().click();
          return [om - af > 2.5, Math.abs(bl - om) < 0.6, Math.round(om * 10) / 10, Math.round(af * 10) / 10, Math.round(bl * 10) / 10].join(); }''')
        check('kop bewerkscherm: de wisselknop links (rondje, en als notitie het blaadje even hoog) groter dan het open rondje Afronden (17 dec avond, gemeten: 22 tegen 19 px)', r.startswith('true,true,'), r)
        # Kop van het bewerkscherm (1 dec; 2 dec): wisselknop en drie notitieknoppen links, lezen en kruisje rechts; alle
        # zeven op één regel, 44 x 44 zoals het kruisje, binnen de breedte van de telefoon (360 px). De datum als invoerveld.
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await new Promise((x) => setTimeout(x, 50));
          const kop = document.querySelector('#actieScherm .wdkop'), kn = [...kop.querySelectorAll('button')].filter((b) => b.offsetParent);
          const rs = kn.map((b) => b.getBoundingClientRect()), kr = document.getElementById('actieDicht').getBoundingClientRect(), kp = kop.getBoundingClientRect();
          const groep = rs[5].right - rs[1].left, gat = rs[1].left - rs[0].right; // 8 dec: omzetten | punaise ! ↓ kruisje (het oog is weg)
          const res = [kn.length, rs.every((r) => Math.round(r.top) === Math.round(rs[0].top)), rs.every((r) => Math.round(r.width) === Math.round(kr.width) && Math.round(r.height) === Math.round(kr.height)),
            Math.round(kr.width), rs[0].left >= kp.left && rs[rs.length - 1].right <= kp.right, groep < 5 * 44 + 4 * 6 + 1, gat > 8];
          document.querySelector('#wanneerSoort button[aria-label="Dag"]').click(); await new Promise((x) => setTimeout(x, 50));
          const bl = document.getElementById('wanneerBlader'), cb = getComputedStyle(bl), cl = getComputedStyle(document.getElementById('actieLink')), lab = getComputedStyle(bl.querySelector('label'));
          res.push(Math.round(bl.getBoundingClientRect().height) === Math.round(document.getElementById('actieLink').getBoundingClientRect().height), cb.borderTopWidth === cl.borderTopWidth && cb.borderTopColor === cl.borderTopColor,
            cb.borderTopLeftRadius === cl.borderTopLeftRadius, lab.fontSize === cl.fontSize, lab.fontWeight, lab.textDecorationLine);
          window.__doen.actieDicht(); return res.join(); }''')
        check('bewerkscherm: zes knoppen in de kop (omzetten | rondje, vlag, punaise, prioriteit, kruisje; 11 dec; de notitieknoppen alleen in de notitie) op één regel, 44 x 44 als het kruisje, in twee groepen, binnen 360 px; datum als invoerveld (hoogte, rand, hoek, letter, niet vet, niet onderstreept)', r == '6,true,true,44,true,true,true,true,true,true,true,400,none', r)
        # Stap 9: het Lijst-veld oogt als de andere velden (hoogte, rand, hoek, letter, afstand label-veld); de omzetknop is
        # even groot als de prullenbak.
        r = await pg.evaluate('''async () => {
          window.__doen.handelen([{ actie: 'nieuw', soort: 'map', id: 'cx001', velden: { naam: 'Huis' } }]);
          const m = window.__doen.leegModel(); m.map = { naam: 'Huis' }; window.__doen.modellen.set('cx001', m); gekozen = 'cx001';
          window.__doen.handelen(window.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ix001', velden: { naam: 'Gras' } }], 'cx001')); window.__doen.afgeleid();
          window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ix001'); await new Promise((x) => setTimeout(x, 50));
          const cs = (id) => getComputedStyle(document.getElementById(id)), rc = (id) => document.getElementById(id).getBoundingClientRect();
          const l = cs('actieLijst'), n = cs('actieLink');
          const lab = document.getElementById('lijstLabel').getBoundingClientRect(), labL = document.querySelector('label[for="actieLink"]').getBoundingClientRect();
          const res = [Math.round(rc('actieLijst').height) === Math.round(rc('actieLink').height), l.borderTopWidth === n.borderTopWidth && l.borderTopColor === n.borderTopColor,
            l.borderTopLeftRadius === n.borderTopLeftRadius, l.fontSize === n.fontSize, Math.round(rc('actieLijst').top - lab.bottom) === Math.round(rc('actieLink').top - labL.bottom),
            Math.round(rc('actieOmzetten').width) === Math.round(rc('actieDicht').width) && Math.round(rc('actieOmzetten').height) === Math.round(rc('actieDicht').height)];
          window.__doen.actieDicht(); gekozen = ''; window.__doen.modellen.delete('cx001'); window.__doen.afgeleid(); return res.join(); }''')
        check('Lijst-veld als de andere velden (hoogte, rand, hoek, letter, afstand tot het label); wisselknop zo groot als het kruisje (1 dec)', r == 'true,true,true,true,true,true', r)
        r = await pg.evaluate('''async () => { const id = nieuweId(); window.__doen.handelen([{ actie: 'nieuw', soort: 'map', b: '', id, velden: { naam: 'Opmaak' } }]); window.__doen.mapBewerken(id); await new Promise((x) => setTimeout(x, 50));
          const kn = [...document.querySelectorAll('#keuze .kop .notknop')].map((b) => b.getBoundingClientRect()), kr = document.querySelector('#keuze .kop .kruis').getBoundingClientRect();
          const res = [kn.length === 0,
            ['mapNaam', 'mapNotitie'].every((f) => document.querySelector('#keuze label[for="' + f + '"]').classList.contains('vh')), (() => { const m = document.querySelector('#mapNotitie').closest('.metic'); return !!m && !!m.querySelector('.vakic svg'); })(),
            !document.querySelector('#keuze .kop .notknoppen') && !document.querySelector('#keuze .notkop')];
          window.__doen.sluitKeuze(); return res.join(); }''')
        check('map bewerken (2 dec): geen notitieknoppen; geen labels boven Naam en Notitie; het notitie-icoon in het veld', r == 'true,true,true,true', r)
        # Vensters met velden (1 dec): 12 px van de kop tot het eerste veld, tussen de velden en tot de knoppen; de kleuren
        # op één rij, het eerste en laatste rondje gelijk met de randen van de velden.
        r = await pg.evaluate('''async () => { const id = nieuweId(); window.__doen.handelen([{ actie: 'nieuw', soort: 'map', b: '', id, velden: { naam: 'Ruimte' } }]); window.__doen.mapBewerken(id); await new Promise((x) => setTimeout(x, 50));
          const g = (s) => document.querySelector(s).getBoundingClientRect(), kr = g('#keuze .kop .kruis'), n = g('#mapNaam'), t = g('#mapNotitie'), kl = g('#mapKleurLabel'), kk = g('#mapKleur'), l = g('#mapLink'), p = g('#keuze .bewerkknoppen .knop');
          const bs = [...document.querySelectorAll('#mapKleur button')].map((b) => b.getBoundingClientRect());
          const tg = document.getElementById('mapTags').getBoundingClientRect();
          const res = [n.top - kr.bottom, t.top - n.bottom, kk.top - t.bottom, l.top - kk.bottom, tg.top - l.bottom, p.top - tg.bottom].map(Math.round).join('/') + (kl.width <= 1 ? '' : ' label zichtbaar') + '|' + (new Set(bs.map((b) => Math.round(b.top))).size === 1) + '|' + (Math.round(bs[0].left + 4) === Math.round(n.left) && Math.round(bs[7].right - 4) === Math.round(n.right));
          window.__doen.sluitKeuze(); return res; }''')
        check('venster Map: overal 12 px tussen kop, velden, kleuren (zonder label, 1 dec avond) en knoppen, ook rond het veld Tags (11 dec); de acht kleuren op één rij, gelijk met de velden (1 dec)', r == '12/12/12/12/12/12|true|true', r)
        # Het overzicht van de sneltoetsen (12 dec): past binnen het scherm (smal: schuifbaar), toets en uitleg naast elkaar, de
        # toets op één regel.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 150)); sneltoetsenTonen(); await w();
          const pn = document.querySelector('#keuze .paneel').getBoundingClientRect(), dts = [...document.querySelectorAll('#keuze .toetsen dt')], dds = [...document.querySelectorAll('#keuze .toetsen dd')];
          const uit = [pn.top >= 0 && pn.bottom <= innerHeight + 1 && pn.left >= 0 && pn.right <= innerWidth + 1, dts.length >= 15 && dts.every((x, i) => x.getBoundingClientRect().height < 30 && dds[i].getBoundingClientRect().left > x.getBoundingClientRect().right), document.querySelector('#keuze .toetsen').scrollWidth <= document.querySelector('#keuze .toetsen').clientWidth].join('/');
          sluitKeuze(); return uit; }''')
        check('overzicht sneltoetsen: binnen het scherm, toets (één regel) en uitleg naast elkaar, niets breder dan het venster', r == 'true/true/true', r)
        # Knoppen bij de muis en slepen (12 dec; stap 4 en 5): het rijtje staat in de regel, links van de punaise en
        # de prioriteit, 36 px per knop, en de regel wordt er niet hoger van; het doel van slepen krijgt een kader.
        vpm = pg.viewport_size; await pg.set_viewport_size({'width': 700, 'height': vpm['height']}); await pg.wait_for_timeout(400) # een muis is er op de laptop: daar passen ze alle vijf
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)), oud = metMuis; metMuis = () => true;
          window.__doen.toonScherm('doen'); lijstenStand.filter = 'alles'; lijstenStand.herhaal = false; tekenLijsten(); await w();
          const rijen = [...document.querySelectorAll('#scherm-doen .actierij')], rij = rijen.find((x) => x.querySelector('.rijmerk')) || rijen[0]; if (!rij) return 'geen regel'; const h0 = rij.getBoundingClientRect().height;
          balkBij(rij); await w();
          const b = document.querySelector('.muisbalk'), rr = rij.getBoundingClientRect(), br = b ? b.getBoundingClientRect() : null, mk = rij.querySelector('.rijmerk') ? rij.querySelector('.rijmerk').getBoundingClientRect() : { left: rr.right - 9 };
          const uit = [!!b && b.parentNode === rij && b.children.length === 6, !!br && br.top >= rr.top && br.bottom <= rr.bottom && br.right <= mk.left && br.left > rr.left + 100, !!b && [...b.children].every((k) => { const x = k.getBoundingClientRect(); return Math.round(x.width) === 36 && Math.round(x.height) === 36; }), Math.abs(rij.getBoundingClientRect().height - h0) < 0.5];
          balkWeg(); const kop = document.createElement('div'); kop.className = 'kopbalk lijstkop dropdoel'; document.getElementById('scherm-doen').appendChild(kop); uit.push(getComputedStyle(kop).boxShadow !== 'none'); kop.remove();
          metMuis = oud; return uit.join('/'); }''')
        check('knoppen bij de muis: zes in de regel (13 dec: Vandaag erbij; 17 dec: Morgen), links van de prioriteit, 36 px, de regel even hoog; het doel van slepen heeft een kader', r == 'true/true/true/true/true', r)
        await pg.set_viewport_size(vpm); await pg.wait_for_timeout(400)
        # Zoveel knoppen als passen (14 dec, review): met alle knoppen aan blijven het rondje en minstens 120 px van de
        # tekst vrij; wat niet past valt achteraan af, en de knoppen die er staan doen wat ze tonen.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)), oud = metMuis, was = muisbalk; metMuis = () => true; muisbalk = muisbalk.map((x) => [x[0], true]);
          const rij = [...document.querySelectorAll('#scherm-doen .actierij')].find((x) => x.querySelector('.tekstknop')); if (!rij) return 'geen regel';
          const alle = balkKeuzes(rij).length; balkBij(rij); await w();
          const b = document.querySelector('.muisbalk'), tk = rij.querySelector('.tekstknop').getBoundingClientRect(), br = b ? b.getBoundingClientRect() : null;
          const uit = [alle >= 7, !b || (br.left - tk.left >= 120 && b.children.length === balk.doen.length && b.children.length <= alle), !!b || tk.width < 120 + 20 + 36, !b || b.children.length === alle || br.left - tk.left < 120 + 36].join('/') + ' ' + alle + ' ' + (b ? b.children.length + ' ' + Math.round(br.left - tk.left) : 'geen');
          balkWeg(); muisbalk = was; metMuis = oud; return uit; }''')
        check('knoppen bij de muis, alles aan: het rondje en 120 px tekst blijven vrij; er staan er zoveel als passen', r.startswith('true/true/true/true'), r)
        # Icoontjes bij de muis en in het menu van een regel (14 dec, nagemeten): elke tekening 14–17 px op zijn langste kant.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 100)), oud = metMuis, was = muisbalk; metMuis = () => true; muisbalk = muisbalk.map((x) => [x[0], true]); const fout = [];
          const maat = (sel, waar) => { for (const k of document.querySelectorAll(sel)) { const s = k.querySelector('svg'); if (!s) continue; const r = s.getBoundingClientRect(), bb = s.getBBox(), vb = s.viewBox.baseVal, sc = vb && vb.width ? r.width / vb.width : 1, m = Math.round(Math.max(bb.width, bb.height) * sc); if (m < 14 || m > 17) fout.push(waar + ' ' + (k.title || k.textContent.trim() || k.getAttribute('aria-label')) + ' ' + m); } };
          for (const rij of [...document.querySelectorAll('#scherm-doen .actierij')].slice(0, 6)) { balkWeg(); balkBij(rij); await w(); maat('.muisbalk .muisknop', 'balk'); }
          balkWeg(); const rij = document.querySelector('#scherm-doen .actierij'); rijMenuOpen(rij, 200, 200, veegActies(rij)); await w(); maat('.rijmenu button', 'menu'); rijMenuDicht();
          muisbalk = was; metMuis = oud; return fout.length ? fout.join(', ') : 'goed'; }''')
        check('icoontjes bij de muis en in het menu van een regel: elke tekening 14–17 px (het oogje was 14x10, het vinkje in het menu 11 px)', r == 'goed', r)
        # Uitstellen in het bewerkscherm (14 dec, keuze E): aan = het icoon dikker in de accentkleur; uit = grijs en dun.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 150)); const a = window.__doen.acties.find((x) => !x.herhaal); window.__doen.actieOpenen(a.id); await w();
          const kn = document.getElementById('uitgesteldKnop'); if (!kn) { actieDicht(); return 'geen knop'; } const sw = () => { const p = kn.querySelector('svg'); return parseFloat(getComputedStyle(p).strokeWidth); };
          bewerkStand.uitgesteld = ''; tekenUitgesteld(); const uit = sw(); bewerkStand.uitgesteld = verschuif(datumTekst(new Date()), 4, 'dag'); tekenUitgesteld(); const aan = sw(), tot = document.querySelector('#uitgesteldTekst .totwoord');
          const res = [aan > uit + 0.5, !tot].join('/') + ' ' + uit + '>' + aan; bewerkStand.uitgesteld = ''; actieDicht(); await w(); return res; }''')
        check('uitstellen aan in het bewerkscherm: het icoon duidelijk dikker dan uit; geen woord "tot" meer (14 dec)', r.startswith('true/true'), r)
        # Gedaan-venster (14 dec, gemeld): tijdens het typen in de notitie past alles in de kop, het kruisje in beeld.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 200)); const a = acties.find((x) => x.open && !x.herhaal), kl = tijdstipTekst(new Date()); handelen(metDoel([{ actie: 'zet', soort: 'item', id: a.id, veld: 'klaar', oud: '', nieuw: kl }], a.b)); await w();
          const g = gedaanRegels().find((x) => x.id === a.id); if (!g) return 'geen gedaan item';
          gedaanBewerken(g.id, g.bron); await w(); const k = document.querySelector('#keuze .kop'), n = document.getElementById('lzNotitie'); n.focus(); await w();
          const kr = k.querySelector('.kruis').getBoundingClientRect(), kb = k.getBoundingClientRect(), nb = [...k.querySelectorAll('.notknop')].filter((b) => b.offsetParent).length;
          const smal = [...k.querySelectorAll('button')].filter((b) => b.offsetParent && b.getBoundingClientRect().width < 36).map((b) => b.getAttribute('aria-label'));
          const res = [kr.right <= kb.right + 1 && kr.left >= kb.left, k.scrollWidth <= k.clientWidth + 1, nb, smal.join(',') || 'geen'].join('/'); n.blur(); sluitKeuze(); handelen(metDoel([{ actie: 'zet', soort: 'item', id: a.id, veld: 'klaar', oud: kl, nieuw: '' }], a.b)); await w(); return res; }''')
        check('Gedaan-venster: tijdens het typen in de notitie het kruisje in beeld, de kop loopt niet over, de notitieknoppen staan er (17 dec: vier, met Vet en de lijstknop) en geen knop is platgedrukt (de vlag)', r == 'true/true/4/geen', r)
        # Eén kopregel (review 15 dec): bewerkscherm, Gedaan-venster en leesvenster, in rust en tijdens typen, smal en breed:
        # het kruisje in beeld, de kop loopt niet over, geen knop platgedrukt.
        kr = []
        for bw in (320, 360, 1200):  # smaller dan 320 passen de vijf notitieknoppen zelf niet meer
            octx = await b.new_context(viewport={'width': bw, 'height': 760}); op = await octx.new_page()
            await op.add_init_script(KORT); await op.goto(BASIS + 'doen.html'); await op.wait_for_timeout(500); await op.evaluate(DATA); await stil(op, 100)
            kr.append((bw, await op.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 150)), uit = [];
              const kijk = (naam, kop) => { const kb = kop.getBoundingClientRect(), x = kop.querySelector('.kruis, #actieDicht'), xb = x.getBoundingClientRect();
                const plat = [...kop.querySelectorAll('button')].filter((q) => q.offsetParent && q.getBoundingClientRect().width < 36).length;
                uit.push(naam + ':' + (xb.width > 30 && xb.right <= kb.right + 1 && xb.left >= kb.left && kop.scrollWidth <= kop.clientWidth + 1 && !plat ? 'ok' : 'x' + Math.round(xb.right - kb.right) + '/' + (kop.scrollWidth - kop.clientWidth) + '/' + plat)); };
              const a = acties.find((x) => x.open && !x.herhaal); toonScherm('doen'); actieOpenen(a.id); await w(); const bk = document.querySelector('#actieScherm .wdkop');
              kijk('bewerk', bk); document.getElementById('actieNotitie').focus(); await w(); kijk('bewerk typen', bk); actieDicht(); await w();
              actieLezen(a); await w(); kijk('lees', document.querySelector('#keuze .kop')); sluitKeuze(); await w();
              const kl = tijdstipTekst(new Date()); handelen([{ b: a.b, actie: 'zet', soort: 'item', id: a.id, veld: 'klaar', oud: '', nieuw: kl }]); await w();
              const g = gedaanRegels().find((x) => x.id === a.id); gedaanBewerken(g.id, g.bron); await w(); const gk = document.querySelector('#keuze .kop');
              kijk('gedaan', gk); document.getElementById('lzNotitie').focus(); await w(); kijk('gedaan typen', gk); sluitKeuze(); await w();
              handelen([{ b: a.b, actie: 'zet', soort: 'item', id: a.id, veld: 'klaar', oud: kl, nieuw: '' }]); return uit.join(' '); }''')))
            await octx.close()
        check('één kopregel: bewerkscherm, leesvenster en Gedaan-venster, in rust en tijdens typen, 320/360/1200 px: kruisje in beeld, niets loopt over of is platgedrukt', all(r.count(':ok') == 5 for _, r in kr), str(kr))
        # Een melding precies boven de kaarten (16 dec: op de laptop stond hij 7 px naar rechts door de scrollbalkruimte).
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 200)); toonScherm('doen'); await w();
          const st = document.createElement('style'); st.textContent = '::-webkit-scrollbar{width:15px}'; document.head.appendChild(st); /* een vaste scrollbalk zoals op de laptop */
          melding('opmaak-test', 'Meten', [{ tekst: 'Knop', actie: () => {} }], 'info'); await w();
          const m = document.querySelector('#meldingen > .melding').getBoundingClientRect(), k = document.querySelector('#doenLijst > *').getBoundingClientRect();
          const uit = Math.round(m.left - k.left) + ',' + Math.round(m.right - k.right); meldingWeg('opmaak-test'); st.remove(); await w(); return uit; }''')
        check('een melding precies boven de kaarten, links en rechts (16 dec)', r == '0,0', r)
        # Selecteren in Lijsten (16 dec): de balk op de plek van de filterbalk (de eerste regel even hoog), het kruisje en
        # het tekstbestand op de randen van de kaarten, zoals in Gedaan.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 200)); toonScherm('doen'); await w();
          const top = () => Math.round(document.querySelector('#doenLijst > *').getBoundingClientRect().top), voor = top();
          lijstenKiesStart(); await w(); document.querySelector('#doenLijst .actierij').click(); await w();
          const sb = document.getElementById('lijstSelBalk'), k = document.querySelector('#doenLijst > *').getBoundingClientRect(), x = sb.querySelector('.selstop svg').getBoundingClientRect(), t = sb.querySelector('.selmeer svg').getBoundingClientRect();
          const uit = [top() - voor, Math.round(x.left - k.left), Math.round(k.right - t.right)].join(); lijstenKiesStop(); await w(); return uit; }''')
        check('selecteren in Lijsten: de eerste regel blijft even hoog, kruisje en Meer op de randen van de kaarten', r == '0,0,0', r)
        # Bewerkvenster in Gedaan (16 dec): onder de lijn van de kop even veel ruimte als tussen naam en notitie.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 200)); const a = acties.find((x) => x.open && !x.herhaal), kl = tijdstipTekst(new Date());
          handelen([{ b: a.b, actie: 'zet', soort: 'item', id: a.id, veld: 'klaar', oud: '', nieuw: kl }]); await w(); toonScherm('gedaan'); await w();
          const g = gedaanRegels().find((x) => x.id === a.id); gedaanBewerken(g.id, g.bron); await w(); const k = document.getElementById('keuze');
          const kop = k.querySelector('.kop').getBoundingClientRect(), nm = k.querySelector('#lzNaam').getBoundingClientRect(), nt = k.querySelector('#lzNotitie').closest('.metic, .veld').getBoundingClientRect();
          const uit = Math.round(nm.top - kop.bottom) + ',' + Math.round(nt.top - nm.bottom); sluitKeuze(); await w();
          handelen([{ b: a.b, actie: 'zet', soort: 'item', id: a.id, veld: 'klaar', oud: kl, nieuw: '' }]); toonScherm('doen'); await w(); return uit; }''')
        check('bewerkvenster in Gedaan: onder de lijn even veel ruimte als tussen naam en notitie (16 dec)', abs(int(r.split(',')[0]) - int(r.split(',')[1])) <= 2, r)
        # Selecteren in Gedaan (14 dec): de balk past (kruisje links, prullenbak rechts), hokjes midden op de eerste regel.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 200)); const as = acties.filter((x) => x.open && !x.herhaal).slice(0, 2), kl = tijdstipTekst(new Date());
          handelen(as.map((a) => ({ b: a.b, actie: 'zet', soort: 'item', id: a.id, veld: 'klaar', oud: '', nieuw: kl }))); await w();
          toonScherm('gedaan'); await w(); gedaanStand.filter = 'alles'; tekenLog(); await w(); const rij = document.querySelector('#gedaanScherm .gedaanrij[data-bron="item"]'); if (!rij) return 'geen regel';
          gedaanKiesStart(); await w(); document.querySelector('#gedaanScherm .gedaanrij[data-id="' + rij.dataset.id + '"]').click(); await w(); // sinds 15 dec niet meer via het menu: hokje in de titelbalk, dan de regel aantikken
          const kop = document.querySelector('#gedaanScherm .wdkop').getBoundingClientRect(), st = document.querySelector('#gedaanScherm .selstop').getBoundingClientRect(), weg = document.querySelector('#gedaanScherm .selmeer').getBoundingClientRect(), tl = document.querySelector('#gedaanScherm .seltal').getBoundingClientRect(); // binnen Gedaan: Lijsten heeft sinds 15 dec een eigen balk
          const r2 = document.querySelector('#gedaanScherm .gedaanrij[aria-pressed="true"]'), h = r2.querySelector('.selhok').getBoundingClientRect(), nm = r2.querySelector('.nm').getBoundingClientRect(), mid = (x) => (x.top + x.bottom) / 2;
          const dk = [...document.querySelectorAll('#gedaanScherm .kopkies')].find((x) => !x.hidden), dh = dk.querySelector('svg').getBoundingClientRect(), kn = dk.parentElement.querySelector('.kopnaam').getBoundingClientRect();
          const andere = document.querySelector('#gedaanScherm .gedaanrij[aria-pressed="false"]'), bg = getComputedStyle(r2).backgroundColor !== (andere ? getComputedStyle(andere).backgroundColor : '');
          const res = [st.left - kop.left < 30 && kop.right - weg.right < 30 && Math.abs(mid(weg) - mid(st)) <= 2 && weg.left >= tl.right - 1, Math.abs(mid(h) - mid(nm)) <= 3 && nm.left >= h.right + 8, Math.abs(mid(dh) - mid(kn)) <= 3 && kn.left >= dh.right + 8, bg, Math.round(h.width)].join('/');
          gedaanKiesStop(); handelen(as.map((a) => ({ b: a.b, actie: 'zet', soort: 'item', id: a.id, veld: 'klaar', oud: kl, nieuw: '' }))); toonScherm('doen'); await w(); return res; }''')
        check('selecteren in Gedaan: kruisje links en Meer rechts in de kop, op één regel met het aantal; hokjes midden op de eerste regel, de naam erachter; ook in de dagkop; een gekozen regel gekleurd', r == 'true/true/true/true/24', r)
        # De uitstelregel in de lijst (14 dec): het klokje 16 px op de plek van het icoon van de datumregel, de tekst grijs zoals die regel.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 150)); const a = window.__doen.acties.find((x) => !x.herhaal && x.open); window.__doen.handelen(metDoel([{ actie: 'zet', soort: 'item', id: a.id, veld: 'uitgesteld', oud: '', nieuw: verschuif(datumTekst(new Date()), 4, 'dag') }], a.b));
          window.__doen.toonScherm('doen'); lijstenStand.filter = 'alles'; tekenLijsten(); await w(); for (const k of document.querySelectorAll('#doenLijst [data-blok="uitgesteld"] [data-klapkop][aria-expanded="false"], #doenLijst [data-blok="uitgesteld"] .klappijl[aria-expanded="false"]')) k.click(); await w();
          const rij = document.querySelector('#doenLijst .actierij[data-id="' + a.id + '"]'), t = rij && rij.querySelector('.uitgesteldtot'), g = t && t.querySelector('.wicoon svg'), nm = rij && rij.querySelector('.nm');
          const uit = t && g ? [Math.round(g.getBoundingClientRect().width), Math.abs(g.getBoundingClientRect().left - nm.getBoundingClientRect().left) <= 1, (() => { const p = document.createElement('span'); p.style.color = 'var(--grijs)'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return getComputedStyle(t).color === c; })(), getComputedStyle(t).fontWeight].join('/') : 'geen';
          window.__doen.handelen(metDoel([{ actie: 'zet', soort: 'item', id: a.id, veld: 'uitgesteld', oud: verschuif(datumTekst(new Date()), 4, 'dag'), nieuw: '' }], a.b)); await w(); return uit; }''')
        check('de uitstelregel in de lijst: het klokje 16 px, links gelijk met de naam (zoals het icoon van de datumregel), de tekst grijs en niet vet', r == '16/true/true/400', r)
        # Een tik op het lijsticoon in een kop (14 dec, gemeld): de lijst kiezen laat de lijst staan (sprong naar boven).
        r = await pg.evaluate('''async () => { const w = (ms) => new Promise((x) => setTimeout(x, ms)), m = document.getElementById('midden'); window.__doen.toonScherm('doen'); const plat0 = platLijst, v = document.getElementById('doenTekst'); platLijst = false; v.value = ''; v.dispatchEvent(new Event('input')); const g0 = gekozen, metLijst = window.__doen.mapLijst().find((c) => { const md = modelVan(c.id); return md && md.lijsten.size; }); if (metLijst && gekozen !== metLijst.id) { await kiesMap(metLijst.id); await w(300); } const extra = []; for (let i = 0; i < 25; i++) extra.push({ actie: 'nieuw', soort: 'item', id: 'kq' + String(i).padStart(3, '0'), velden: { naam: 'Vulsel ' + i } }); await handelen(metDoel(extra, gekozen)); lijstenStand.filter = 'alles'; tekenLijsten(); await w(150);
          const kop = [...document.querySelectorAll('#doenLijst .lijstkop')].filter((x) => x.dataset.lijst).pop(); if (!kop) { platLijst = plat0; return 'geen lijstkop ' + gekozen + ' ' + document.querySelectorAll('#doenLijst .lijstkop').length; } m.scrollTop = m.scrollHeight; await w(100); const id = kop.dataset.lijst, voor = m.scrollTop;
          kop.querySelector('.lijstkies').click(); await w(200); const na = m.scrollTop, ok = !!lijstKeus && lijstKeus.id === id; lijstKeusWeg(); await handelen(metDoel(extra.map((h) => ({ actie: 'weg', soort: 'item', id: h.id })), gekozen)); platLijst = plat0; if (gekozen !== g0) { await kiesMap(g0); await w(300); } tekenLijsten(); await w(100); return [voor > 0, na === voor, ok].join('/') + ' ' + voor + '>' + na; }''')
        check('een tik op het lijsticoon in een kop kiest de lijst en de lijst blijft staan (sprong naar boven)', r.startswith('true/true/true'), r)
        # Notitie: altijd één icoon (13 dec). In rust het notitie-icoon; bij bewerken op dezelfde plek het potlood, zonder
        # vlak, en het veld even hoog (er schuift niets). Ook bij een notitie van meer regels: geen tweede icoon, het
        # veld niet opgehoogd.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 150)), uit = [];
          for (const [id, n] of [['kn001', 'een regel'], ['kn002', '- een\\n- twee']]) if (!window.__doen.acties.some((a) => a.id === id)) window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id, velden: { naam: 'Proef ' + id, notitie: n } }]);
          await w();
          for (const id of ['kn001', 'kn002']) {
            window.__doen.actieOpenen(id); await w();
            const v = document.getElementById('actieNotitie'); v.blur(); await w();
            const veld = v.parentNode, l = veld.querySelector('.notlees'), pot = veld.querySelector('.notbewerk'), ic = veld.querySelector('.notkopie'), zicht = (e) => !!e.offsetParent && getComputedStyle(e).display !== 'none';
            const h0 = l.getBoundingClientRect().height, y0 = veld.nextElementSibling ? veld.nextElementSibling.getBoundingClientRect().top : veld.getBoundingClientRect().bottom, icr = ic.getBoundingClientRect();
            uit.push(zicht(ic) && !zicht(pot) && h0 <= (id === 'kn001' ? 52 : 78));
            l.click(); await w();
            const vr = v.getBoundingClientRect(), y1 = veld.nextElementSibling ? veld.nextElementSibling.getBoundingClientRect().top : veld.getBoundingClientRect().bottom, pr = pot.getBoundingClientRect();
            uit.push(document.activeElement === v && zicht(pot) && !zicht(ic) && Math.abs(vr.height - h0) < 1.5 && Math.abs(y1 - y0) < 1.5 && Math.abs((pr.left + pr.right) / 2 - (icr.left + icr.right) / 2) < 2 && Math.abs((pr.top + pr.bottom) / 2 - (icr.top + icr.bottom) / 2) < 2 && pr.bottom <= vr.bottom && getComputedStyle(pot).backgroundColor === 'rgba(0, 0, 0, 0)');
            v.blur(); await w(); uit.push(zicht(ic) && !zicht(pot));
            window.__doen.actieDicht(); await w(); }
          return uit.join('/'); }''')
        check('notitie: altijd één icoon (in rust het notitie-icoon, bij bewerken het potlood op dezelfde plek, zonder vlak, binnen het veld), even hoog en niets schuift; ook bij twee regels', r == 'true/true/true/true/true/true', r)
        # Het aantal in een kop (13 dec, twee keer gemeld): in elke soort kop zonder knop ervoor staat het aantal even ver
        # van de rechterrand (de lege kop Vastgezet, een lijst, Zonder lijst, Uitgesteld), open en dicht. Een lege
        # knoppengroep nam nog een tussenruimte in, en de losse pijl was smaller dan de pijlknop.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 200)); window.__doen.toonScherm('doen');
          const vast = acties.filter((x) => x.vast).map((x) => [x.id, x.vast]), oudPin = pinElders, oudF = lijstenStand.filter, uitst = acties.filter((x) => x.open && !x.vast && !x.uitgesteld)[0];
          for (const [id, v] of vast) handelen(metDoel([{ actie: 'zet', soort: 'item', id, veld: 'vast', oud: v, nieuw: '' }], gekozen));
          if (uitst) handelen(metDoel([{ actie: 'zet', soort: 'item', id: uitst.id, veld: 'uitgesteld', oud: '', nieuw: '1' }], gekozen));
          pinElders = () => 1; lijstenStand.filter = 'alles'; tekenLijsten(); await w();
          const meet = () => [...document.querySelectorAll('#doenLijst [data-blok] > * .kopbalk, #doenLijst [data-blok] > .kopbalk')].filter((k) => k.querySelector('.tal') && !k.querySelector('.kopknoppen button')).map((k) => [k.closest('[data-blok]').dataset.blok.split(':')[0], Math.round((k.getBoundingClientRect().right - k.querySelector('.tal').getBoundingClientRect().right) * 10) / 10]);
          const m = meet(), soorten = [...new Set(m.map((x) => x[0]))], maten = [...new Set(m.map((x) => x[1]))];
          const breed = [...new Set([...document.querySelectorAll('#doenLijst .kopbalk .tal')].filter((t) => t.textContent.length === 1).map((t) => Math.round(t.getBoundingClientRect().width * 10) / 10))]; // cijfers even breed: de 0 recht onder de 1
          const uit = [document.querySelector('#doenLijst [data-blok="vast"] .tal').textContent, soorten.includes('vast') && soorten.includes('uitgesteld') && soorten.length >= 2, maten.length === 1, breed.length === 1].join('/') + ' ' + JSON.stringify(m);
          for (const [id, v] of vast) handelen(metDoel([{ actie: 'zet', soort: 'item', id, veld: 'vast', oud: '', nieuw: v }], gekozen));
          if (uitst) handelen(metDoel([{ actie: 'zet', soort: 'item', id: uitst.id, veld: 'uitgesteld', oud: '1', nieuw: '' }], gekozen));
          pinElders = oudPin; lijstenStand.filter = oudF; tekenLijsten(); await w(); return uit; }''')
        check('het aantal staat in elke soort kop zonder knop even ver van de rand en elk cijfer is even breed (lege Vastgezet toont 0, ook Uitgesteld)', r.startswith('0/true/true/true'), r)
        # Ruimtes rond de filterbalk (13 dec, gemeld): boven de filters 14 px, ook als er een melding boven staat (was 22);
        # onder de filters 12 px, gelijk aan tussen de blokken.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 250)); window.__doen.toonScherm('doen'); lijstenStand.filter = 'alles'; tekenLijsten(); document.getElementById('midden').scrollTop = 0; await w();
          const rr = (e) => e.getBoundingClientRect(), meet = () => { const f = rr(document.querySelector('.doenfilters')), b = rr(document.querySelector('#doenLijst > *')), md = rr(document.getElementById('midden')), ml = [...document.getElementById('meldingen').children].filter((x) => x.offsetParent).map(rr).pop(); return [Math.round(f.top - (ml ? ml.bottom : md.top)), Math.round(b.top - f.bottom)]; };
          const zonder = meet(); melding('m_proef', 'Proef.', []); await w(); const met = meet(); meldingWeg('m_proef'); await w(); const na = meet();
          return [zonder, met, na].map((x) => x.join()).join('/'); }''')
        check('ruimtes rond de filterbalk: boven 12 px, ook onder een melding; onder de filters 12 px zoals tussen de blokken', r == '12,12/12,12/12,12', r)
        # Boven 12 px op elk tabblad, opzij 14 (14 dec): overal dezelfde rand.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 150)), uit = [], md = () => document.getElementById('midden').getBoundingClientRect();
          for (const t of ['doen', 'gedaan', 'mappen', 'instellingen']) { window.__doen.toonScherm(t); document.getElementById('midden').scrollTop = 0; await w(); const s = document.getElementById('scherm-' + t), e = [...s.children].find((c) => c.offsetParent), r = e.getBoundingClientRect(), sr = s.getBoundingClientRect(); uit.push(Math.round(r.top - md().top) + ',' + Math.round(r.left - sr.left)); }
          window.__doen.toonScherm('doen'); await w(); return uit.join('/'); }''')
        check('elk tabblad begint 12 px onder de titelbalk en 14 px van de zijkant', r == '12,14/12,14/12,14/12,14', r)
        # Niets is breder dan het beeld (14 dec, review): het bewerkscherm schoof 28 px opzij door het onzichtbare
        # datumveld van Uitstellen. Elk tabblad en het bewerkscherm van elke soort regel.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 150)), fout = [], md = document.getElementById('midden');
          const meet = (wat) => { const breed = [...document.querySelectorAll('#midden input, #midden textarea, #midden button, #midden .veld')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.id || e.className); if (document.documentElement.scrollWidth > innerWidth || md.scrollWidth > md.clientWidth || breed.length) fout.push(wat + ': ' + md.scrollWidth + '>' + md.clientWidth + ' ' + breed.join()); };
          for (const t of ['doen', 'gedaan', 'mappen', 'instellingen']) { window.__doen.toonScherm(t); await w(); meet(t); }
          window.__doen.toonScherm('doen'); await w(); let n = 0;
          for (const a of window.__doen.acties.slice(0, 6)) { window.__doen.actieOpenen(a.id); await w(); n += document.getElementById('uitgesteldDatum') ? 1 : 0; meet('bewerken ' + a.naam); actieDicht(); await w(); }
          return n > 0 && !fout.length ? 'goed' : n + ' ' + fout.join(' | '); }''')
        check('geen tabblad en geen bewerkscherm is breder dan het beeld (het datumveld van Uitstellen stak 28 px uit)', r == 'goed', r)
        # Een tik in een gewone notitie (14 dec, review): de cursor komt op de plek van de tik, niet aan het eind. En Tab
        # uit de notitie gaat naar het volgende veld, niet naar het potlood (dat verdwijnt).
        await pg.evaluate('''async () => { if (!window.__doen.acties.some((a) => a.id === 'kn003')) window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kn003', velden: { naam: 'Proef gewoon', notitie: 'gewone tekst zonder opmaak' } }]); await new Promise((x) => setTimeout(x, 150)); window.__doen.actieOpenen('kn003'); await new Promise((x) => setTimeout(x, 250)); document.getElementById('actieNotitie').blur(); await new Promise((x) => setTimeout(x, 150)); }''')
        vak = await pg.evaluate("() => { const rg = document.createRange(); rg.selectNodeContents(document.querySelector('#actieScherm .notlees')); const r = rg.getBoundingClientRect(); return [r.left, r.top]; }")
        await pg.mouse.click(vak[0] + 40, vak[1] + 10); await pg.wait_for_timeout(250)  # in de eerste regel, een paar letters van het begin
        r = await pg.evaluate("() => { const v = document.getElementById('actieNotitie'); return [document.activeElement === v, v.selectionStart > 0 && v.selectionStart < 12 && v.selectionStart === v.selectionEnd].join('/') + ' ' + v.selectionStart; }")
        check('een tik vooraan in een gewone notitie: het tekstvak opent met de cursor daar (was: aan het eind)', r.startswith('true/true'), r)
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(200)
        r = await pg.evaluate("() => { const a = document.activeElement; const uit = [a !== document.body, !!a.offsetParent, !a.classList.contains('notbewerk'), !!a.closest('#actieScherm')].join('/'); actieDicht(); return uit; }"); await pg.wait_for_timeout(200)
        check('Tab uit de notitie: de focus staat op het volgende veld (was: op het potlood, dat verdwijnt)', r == 'true/true/true/true', r)
        # Schakelaars aan (13 dec): alleen een rand, geen vulling (Herhaal op Lijsten, vlag en Herhaal in Gedaan), ook als
        # de knop na een tik de focus houdt; het aantal naast de vlag heeft aan én uit de kleur van de vlag.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 150)), uit = [];
          const leeg = (e) => { const m = getComputedStyle(e).backgroundColor.match(/[0-9.]+/g) || []; return m.length === 4 && +m[3] === 0; }, rand = (e) => getComputedStyle(e).boxShadow !== 'none';
          window.__doen.toonScherm('doen'); lijstenStand.filter = 'alles'; lijstenStand.herhaal = true; tekenLijsten(); await w();
          const h = document.querySelector('#doenFilters .aanuit'); uit.push(h.getAttribute('aria-pressed') === 'true' && rand(h) && leeg(h));
          lijstenStand.herhaal = false; tekenLijsten(); await w();
          window.__doen.gedaanOpenen(); await w();
          const vlag = () => document.querySelector('#gedaanScherm .gedaanvolg'), uitKleur = getComputedStyle(vlag().querySelector('.n')).color;
          vlag().click(); await w(); vlag().classList.add('stilfocus'); vlag().focus(); await w();
          uit.push(vlag().getAttribute('aria-checked') === 'true' && !leeg(vlag()) && getComputedStyle(vlag()).boxShadow === 'none' && getComputedStyle(vlag().querySelector('.n')).color === getComputedStyle(vlag()).color);
          const d = document.createElement('span'); d.style.color = 'var(--grijs)'; document.body.appendChild(d); uit.push(uitKleur !== getComputedStyle(d).color); d.remove();
          vlag().click(); await w(); window.__doen.gedaanSluiten(); await w(); return uit.join('/'); }''')
        check('schakelaar aan op Lijsten: alleen een rand, ook met de focus; de vlag in Gedaan is een filter: gekozen een vol vlak zonder rand, het aantal erop in dezelfde kleur; niet gekozen het aantal in de kleur van de vlag (niet grijs)', r == 'true/true/true', r)
        # Vensters met velden (13 dec): met een laag zichtbaar deel (toetsenbord open) staat de kop bovenaan en de
        # knoppenrij met Opslaan onderaan in beeld, alleen de velden schuiven, het veld met de cursor staat er helemaal
        # in met ruimte eronder; daarna (toetsenbord dicht) staat alles weer bovenaan en is de naam niet afgekapt.
        vp = pg.viewport_size
        await pg.evaluate("() => { window.__doen.toonScherm('doen'); mapBewerken(gekozen || [...centraalModel.mappen.keys()][0]); }"); await pg.wait_for_timeout(400)
        await pg.evaluate("() => document.getElementById('mapTags').focus()"); await pg.wait_for_timeout(150)
        await pg.set_viewport_size({'width': vp['width'], 'height': 340}); await pg.wait_for_timeout(500)
        METING = """() => { const p = document.querySelector('#keuze .paneel'), s = p.querySelector('.bewerk'), k = p.querySelector('.kop').getBoundingClientRect(), o = p.querySelector('.bewerkknoppen .knop').getBoundingClientRect(), sr = s.getBoundingClientRect(), v = document.activeElement.getBoundingClientRect(), nm = document.getElementById('mapNaam').getBoundingClientRect();
          return { kop: k.top >= 0 && k.bottom <= sr.top + 1, knop: o.bottom <= innerHeight && o.top >= sr.bottom - 1, veld: v.top >= sr.top && v.bottom <= sr.bottom, schuift: s.scrollHeight > s.clientHeight + 1, top: s.scrollTop, paneel: p.scrollTop, max: p.style.maxHeight, naam: nm.top >= sr.top && nm.bottom <= sr.bottom }; }"""
        r = await pg.evaluate(METING)
        check('venster met velden, toetsenbord open: kop en Opslaan in beeld, alleen de velden schuiven, het veld met de cursor staat er helemaal in', r['kop'] and r['knop'] and r['veld'] and r['schuift'] and r['top'] > 0 and r['paneel'] == 0 and r['max'] == '332px', r)
        await pg.evaluate("() => document.getElementById('mapNaam').focus()"); await pg.wait_for_timeout(200)
        r = await pg.evaluate(METING)
        check('venster met velden: naar het bovenste veld schuift de inhoud terug', r['veld'] and r['top'] == 0 and r['kop'] and r['knop'], r)
        await pg.evaluate("() => document.getElementById('mapTags').focus()"); await pg.wait_for_timeout(200)
        await pg.set_viewport_size(vp); await pg.wait_for_timeout(500)
        r = await pg.evaluate(METING)
        check('venster met velden, toetsenbord dicht: gewone hoogte, alles bovenaan, de naam niet afgekapt', r['max'] == '' and r['top'] == 0 and r['paneel'] == 0 and r['naam'] and r['knop'], r)
        await pg.evaluate("() => { document.activeElement.blur(); sluitKeuze(); }"); await pg.wait_for_timeout(300)
        # Welke knoppen bij de muis (13 dec): twaalf regels in Instellingen, elk met icoon, naam, schakelaar en greep op
        # één lijn en binnen de kaart; verslepen met een echte muis zet de vijfde bovenaan.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 150)); window.__mm = metMuis; metMuis = () => true;
          window.__doen.toonScherm('instellingen'); window.__io = instOpen.has('lijsten'); instOpen.add('lijsten'); instKlappen(); tekenInstellingen(); await w();
          document.getElementById('muisknoppenVeld').scrollIntoView({ block: 'start' }); scrollBy(0, -80); await w();
          const l = document.getElementById('muisbalkLijst'), lr = l.getBoundingClientRect(), rijen = [...l.querySelectorAll('.sleeprij')];
          const goed = rijen.every((x) => { const rr = x.getBoundingClientRect(), d = ['.mbic', '.label', '.schakel', '.greep'].map((k) => x.querySelector(k).getBoundingClientRect()); return rr.height >= 48 && rr.height < 60 && d.every((q, i) => q.width > 0 && q.right <= lr.right + 1 && q.left >= lr.left - 1 && Math.abs((q.top + q.bottom) / 2 - (rr.top + rr.bottom) / 2) < 3 && (!i || q.left >= d[i - 1].right - 1)); });
          const g = (i) => { const q = rijen[i].querySelector('.greep').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; };
          return { vorm: [rijen.length === 13, goed, document.documentElement.scrollWidth <= innerWidth].join('/'), van: g(5), naar: g(0) }; }''')
        check('welke knoppen bij de muis: dertien regels, icoon, naam, schakelaar en greep op één lijn binnen de kaart', r['vorm'] == 'true/true/true', r['vorm'])
        await pg.mouse.move(*r['van']); await pg.mouse.down(); await pg.wait_for_timeout(80)
        for y in range(int(r['van'][1]), int(r['naar'][1]) - 12, -12):
            await pg.mouse.move(r['van'][0], y); await pg.wait_for_timeout(15)
        await pg.wait_for_timeout(80); await pg.mouse.up(); await pg.wait_for_timeout(200)
        r = await pg.evaluate('''async () => { const uit = muisbalkTekst(muisbalk).indexOf('lezen+,vinkvolg+,vandaag+,morgen+') === 0 && document.querySelector('#muisbalkLijst .label').textContent === 'Leesvenster';
          muisbalk = muisbalkLees(''); keuzeBewaren('muisbalk'); if (!window.__io) instOpen.delete('lijsten'); instKlappen(); metMuis = window.__mm; tekenInstellingen(); window.__doen.toonScherm('doen'); await new Promise((x) => setTimeout(x, 150)); return String(uit); }''')
        check('welke knoppen bij de muis: verslepen met de muis zet de zesde (Leesvenster) bovenaan', r == 'true', r)
        # Leesstand van de notitie (13 dec): hetzelfde vak als het tekstvak (plaats en breedte gelijk), de eerste regel
        # tekst op dezelfde plek, het kader 1 px in plaats van 2 px, vet is vet; in het leesvenster springt een lange
        # opsommingsregel en een lange genummerde regel in onder zijn eigen tekst.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 150)), id = 'ls001';
          const lang = 'een lange regel die zeker over de rand van het scherm heen loopt en dus afbreekt naar een volgende regel';
          if (!window.__doen.acties.some((a) => a.id === id)) { window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id, velden: { naam: 'Leesproef', notitie: 'Eerste *vet* woord\\n- ' + lang + '\\n1. ' + lang } }]); await w(); }
          window.__doen.actieOpenen(id); await w();
          const v = document.getElementById('actieNotitie'), l = v.parentNode.querySelector('.notlees'), leest = v.parentNode.classList.contains('leest');
          const lr = l.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(l.querySelector('.nrun')); const t1 = rg.getClientRects()[0];
          const rand = getComputedStyle(l).borderTopWidth, vet = getComputedStyle(l.querySelector('b')).fontWeight;
          const inspring = (el, kop) => { const g = document.createRange(); g.selectNodeContents(el); const rs = [...g.getClientRects()].filter((x) => x.width > 1), eerste = rs[0], onder = rs.filter((x) => x.top > eerste.top + 5); return onder.length > 0 && onder.every((x) => x.left > kop + 6); };
          const recht = (el) => { const g = document.createRange(); g.selectNodeContents(el.lastChild); const rs = [...g.getClientRects()].filter((x) => x.width > 1); const per = {}; for (const x of rs) { const k = Math.round(x.top); per[k] = Math.min(per[k] === undefined ? 1e9 : per[k], x.left); } const li = Object.values(per); return li.length > 1 && li.every((x) => Math.abs(x - li[0]) < 0.6); }; // de vervolgregel precies onder de tekst van de eerste
          const bolOk = inspring(l.querySelector('.nbol'), lr.left + 45) && recht(l.querySelector('.nbol')) && recht(l.querySelector('.nnum')), numOk = inspring(l.querySelector('.nnum > span:last-child'), l.querySelector('.nnum .nr').getBoundingClientRect().left);
          l.click(); await w();
          const vr = v.getBoundingClientRect(), open = !v.parentNode.classList.contains('leest') && document.activeElement === v;
          const uit = [leest, Math.abs(lr.left - vr.left) < 0.5 && Math.abs(lr.top - vr.top) < 0.5 && Math.abs(lr.width - vr.width) < 0.5, Math.abs(t1.left - (vr.left + 46)) < 1.5 && Math.abs(t1.top - (vr.top + 11)) < 3, rand, getComputedStyle(v).borderTopWidth, Number(vet) >= 600, bolOk, numOk, open];
          v.blur(); await w(); document.getElementById('actieDicht').click(); await w(); return uit.join('/'); }''')
        check('leesstand van de notitie: zelfde vak en plek als het tekstvak, kader 1 px (tekstvak 2 px), vet is vet, lange lijstregels springen in, een tik opent het tekstvak', r == 'true/true/true/1px/2px/true/true/true/true', r)
        # Met de muis (13 dec, gemeld door de gebruiker): tijd tussen indrukken en loslaten; de klik moet aankomen, ook op een vet woord.
        await pg.evaluate("() => { window.__doen.actieOpenen('ls001'); }"); await stil(pg, 250)
        bx = await pg.evaluate("() => { const r = document.querySelector('#actieScherm .notlees b').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")
        await pg.mouse.move(bx[0], bx[1]); await pg.mouse.down(); await stil(pg, 120); await pg.mouse.up(); await stil(pg, 150)
        r = await pg.evaluate("() => { const v = document.getElementById('actieNotitie'), uit = !v.parentNode.classList.contains('leest') && document.activeElement === v; v.blur(); document.getElementById('actieDicht').click(); return uit; }"); await stil(pg, 150)
        check('leesstand met de muis: indrukken, even wachten, loslaten op een vet woord opent het tekstvak', r is True, r)
        # De datumregel (13 dec): de datum grijs, het eerste woord vet; vandaag groen (woord en icoon) met een lijntje van
        # 2 px links van de regel; te laat het woord rood; morgen vet in de kleur van Later, met zijn eigen icoon.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 200)), v = datumTekst(new Date()), dag = (n) => verschuif(v, n, 'dag');
          handelen(metDoel([['dr1', 'Datumproef laat', dag(-2)], ['dr2', 'Datumproef vandaag', v], ['dr3', 'Datumproef morgen', dag(1)], ['dr4', 'Datumproef later', dag(4)]].map(([id, naam, datum]) => ({ actie: 'nieuw', soort: 'item', id, velden: { naam, datum } })), gekozen)); afgeleid();
          window.__doen.toonScherm('doen'); lijstenStand.filter = 'alles'; lijstenStand.tweede = false; tekenLijsten(); await w();
          const rij = (id) => document.querySelector('.actierij[data-id="' + id + '"]'), cs = (el) => getComputedStyle(el), grijs = cs(rij('dr4').querySelector('.pasblok')).color;
          const dw = (id) => rij(id).querySelector('.wanneer .dw'), groen = cs(dw('dr2')).color;
          const uit = [['dr1', 'dr2', 'dr3'].every((id) => Number(cs(dw(id)).fontWeight) >= 700) && !dw('dr4'), cs(dw('dr1')).color !== grijs && cs(dw('dr1')).color !== groen, groen !== grijs && cs(rij('dr2').querySelector('.wicoon')).color === groen, cs(dw('dr3')).color !== grijs && cs(dw('dr3')).color !== groen && cs(rij('dr3').querySelector('.wicoon')).color === cs(dw('dr3')).color,
            ['dr1', 'dr2', 'dr3'].every((id) => cs(rij(id).querySelector('.pasblok')).color === grijs), /inset/.test(cs(rij('dr2')).boxShadow) && /2px 0px 0px/.test(cs(rij('dr2')).boxShadow), ['dr1', 'dr3', 'dr4'].every((id) => cs(rij(id)).boxShadow === 'none')];
          handelen(metDoel(['dr1', 'dr2', 'dr3', 'dr4'].map((id) => ({ actie: 'weg', soort: 'item', id })), gekozen)); afgeleid(); tekenLijsten(); await w(); return uit.join('/'); }''')
        check('datumregel: het eerste woord vet (later niet); te laat rood, vandaag groen met groen icoon, morgen in de kleur van Later met zijn icoon in die kleur; de datum overal grijs; lijntje van 2 px alleen bij vandaag', r == 'true/true/true/true/true/true/true', r)
        # Schakelaars (12 dec): Herhaal op Lijsten en vlag en Herhaal in Gedaan krijgen aan een kader in hun eigen kleur
        # zonder vulling (13 dec; geen vol vlak); de gekozen periode houdt zijn volle vlak; in licht en donker leesbaar.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)), uit = [];
          const lum = (c) => { const [r, g, b] = c.match(/[0-9.]+/g).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
          for (const stand of ['uit', 'aan']) { donkerZetten({ stand }); window.__doen.toonScherm('doen'); lijstenStand.filter = 'nu'; lijstenStand.herhaal = true; tekenLijsten(); await w();
            const h = document.querySelector('#doenFilters .aanuit'), p = document.querySelector('#doenFilters .filter[aria-pressed="true"]:not(.aanuit)'), sh = getComputedStyle(h), sp = getComputedStyle(p);
            const vol = (s) => { const m = s.backgroundColor.match(/[0-9.]+/g) || []; return m.length < 4 || +m[3] > 0.9; };
            const ic = h.querySelector('svg'), kleurIc = getComputedStyle(ic).color, achter = getComputedStyle(document.getElementById('midden')).backgroundColor, a = lum(kleurIc), o = lum(achter), c = (Math.max(a, o) + 0.05) / (Math.min(a, o) + 0.05);
            const na = getComputedStyle(h, '::after').content, vrij = (na === 'none' || na === 'normal') && Math.abs(h.getBoundingClientRect().width - p.getBoundingClientRect().width) <= 2 && ic.getBoundingClientRect().width >= 18;
            uit.push([sh.boxShadow !== 'none', !vol(sh), vol(sp) && sp.boxShadow === 'none', c >= 3, vrij].join('/')); lijstenStand.herhaal = false; lijstenStand.filter = 'alles'; tekenLijsten(); }
          donkerZetten({ stand: 'uit' }); gedaanOpenen(); await w(); const vb = document.querySelector('.gedaanvolg'); vb.click(); await w(); const v2 = document.querySelector('.gedaanvolg'), s2 = getComputedStyle(v2);
          const na2 = getComputedStyle(v2, '::after').content, hb2 = document.querySelector('.gedaanherhaal'), na3 = getComputedStyle(hb2, '::after').content, ok = (x) => x === 'none' || x === 'normal';
          uit.push([v2.getAttribute('aria-checked') === 'true', s2.boxShadow === 'none', /rgb\\(\\d+, \\d+, \\d+\\)$/.test(s2.backgroundColor), ok(na2) && ok(na3) && hb2.getBoundingClientRect().width >= 34].join('/')); v2.click(); await w(); window.__doen.toonScherm('doen'); return uit.join(); }''')
        check('schakelaars: Herhaal aan heeft een kader en geen vol vlak, de gekozen periode een vol vlak zonder kader (licht en donker); de vlag in Gedaan een filter: gekozen een vol vlak zonder kader; niets over het icoon heen', r == 'true/true/true/true/true,true/true/true/true/true,true/true/true/true', r)
        # Compact zoekmenu (12 dec): op Lijsten vier regels en daaronder één rij iconen (elk 44 px, binnen het menu, onder
        # de regels); in Mappen alleen de rij; het menu staat boven de zoekbalk en binnen beeld.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)), uit = []; const tl = document.getElementById('tagLijst');
          const meet = () => { const mr = tl.getBoundingClientRect(), ic = [...tl.querySelectorAll('.menuicoon')].map((x) => x.getBoundingClientRect()), rg = [...tl.querySelectorAll('.menuoptie')].map((x) => x.getBoundingClientRect());
            return [rg.length, ic.length, [...tl.querySelectorAll('.menuiconen')].map((r) => new Set([...r.children].map((x) => Math.round(x.getBoundingClientRect().top))).size).join('') === '1'.repeat(tl.querySelectorAll('.menuiconen').length), ic.every((x) => x.width >= 44 && x.height >= 44 && x.left >= mr.left && x.right <= mr.right), tl.querySelectorAll('.menuiconen').length, !rg.length || ic[0].top >= rg[rg.length - 1].bottom, mr.top >= 0 && mr.bottom <= innerHeight].join('/'); };
          window.__doen.toonScherm('doen'); await w(); document.getElementById('doenLinks').click(); await w(); uit.push(meet()); zoekMenuDicht();
          window.__doen.toonScherm('mappen'); await w(); document.getElementById('mapLinks').click(); await w(); uit.push(meet()); zoekMenuDicht(); window.__doen.toonScherm('doen'); await w(); return uit.join(); }''')
        # Negen iconen op Lijsten, in twee rijen (eigenschappen; wanneer, vakjes en tag).
        # Weergave in het menu van de titelbalk: drie knopjes van 44 px op één regel, rechts van de naam, binnen het menu;
        # de gekozen met een kader in de accentkleur.
        r2 = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)); window.__doen.toonScherm('doen'); await w(); titelMenu(false); await w();
          const m = document.getElementById('sorteerMenu'), rij = m.querySelector('.weergaverij'), mr = m.getBoundingClientRect(), rr = rij.getBoundingClientRect();
          const bs = [...rij.querySelectorAll('button')].map((b) => b.getBoundingClientRect()), gek = rij.querySelector('[aria-checked="true"]'), cs = getComputedStyle(gek);
          const uit = [bs.length, bs.every((b) => Math.round(b.width) === 44 && Math.round(b.height) === 44 && Math.abs(b.top - bs[0].top) < 1 && b.right <= mr.right - 2) && Math.round(rr.right - bs[2].right) === Math.round(rr.bottom - bs[2].bottom) && Math.round(rr.bottom - bs[2].bottom) === 4,
            cs.borderTopColor === getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || cs.borderTopColor !== 'rgba(0, 0, 0, 0)', mr.right <= document.documentElement.clientWidth].join('/');
          titelMenuDicht(); return uit; }''')
        check('menu: Weergave met drie knopjes van 44 px rechts op één regel (zonder naam), onder en rechts 4 px, binnen het menu en in beeld; de gekozen met een kader', r2 == '3/true/true/true', r2)
        check('compact zoekmenu: Lijsten vier regels en twee rijen iconen (negen), Mappen één rij van vier; elke rij recht, iconen 44 px, binnen het menu en in beeld', r == '4/9/true/true/2/true/true,0/4/true/true/1/true/true', r)
        # Compact menu (12 dec): bovenaan vier iconen op één rij (elk minstens 44 px), de huidige stand met een kader;
        # daaronder de regels; het menu past in beeld, in licht en donker.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)), uit = []; window.__doen.toonScherm('doen'); lijstenStand.filter = 'alles'; tekenLijsten(); await w();
          const rij = [...document.querySelectorAll('.actierij')].find((x) => { const a = zoekItem(x.dataset.id); return a && a.open; });
          for (const stand of ['uit', 'aan']) { donkerZetten({ stand }); rijMenuOpen(rij, 40, 80, veegActies(rij)); await w();
            const m = rijMenu.el, mr = m.getBoundingClientRect(), ic = [...m.querySelectorAll('.menuiconen .mic')], b = ic.map((x) => x.getBoundingClientRect()), nu = ic.filter((x) => getComputedStyle(x).boxShadow !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(x).backgroundColor));
            uit.push([ic.length, new Set(b.map((x) => Math.round(x.top))).size === 1, b.every((x) => x.width >= 44 && x.height >= 44 && x.left >= mr.left && x.right <= mr.right), nu.length === 0, mr.bottom <= innerHeight && mr.top >= 0, b[0].bottom <= m.querySelector('button:not(.mic)').getBoundingClientRect().top].join('/')); rijMenuDicht(); }
          donkerZetten({ stand: 'uit' }); return uit.join(); }''')
        check('compact menu: vijf iconen op één rij (vandaag, morgen, punaise, belangrijk, onbelangrijk), elk 44 px, binnen het menu, geen kader of vlak, boven de regels; in licht en donker', r == '5/true/true/true/true/true,5/true/true/true/true/true', r)
        # Tags van een map (12 dec): het veld groeit mee met veel tags (niets schuift opzij) en is leeg zo hoog als het linkveld.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); const id = nieuweId(); window.__doen.handelen([{ actie: 'nieuw', soort: 'map', b: '', id, velden: { naam: 'Tagruimte' } }]); window.__doen.mapBewerken(id); await w();
          const t = document.getElementById('mapTags'), l = document.getElementById('mapLink'), h = () => Math.round(t.getBoundingClientRect().height), leeg = h();
          t.value = Array.from({ length: 14 }, (_, i) => 'langetag' + i).join(' '); t.dispatchEvent(new Event('input', { bubbles: true })); await w();
          const uit = [leeg === Math.round(l.getBoundingClientRect().height), h() >= leeg + 40, t.scrollWidth <= t.clientWidth, t.scrollHeight <= t.clientHeight + 4];
          window.__doen.sluitKeuze(); return uit.join(); }''')
        check('veld Tags: leeg zo hoog als het linkveld; met veel tags groeit het mee, niets schuift opzij of valt weg', r == 'true,true,true,true', r)
        # Notitieknoppen op de laptop (muis, geen aanraakscherm; 29 nov, als thuis 1352909-004): 24 px hoog, 8 px ruimte
        # tot het veld erboven, 6 px tot het notitieveld, de labelregel niet hoger.
        lctx2 = await b.new_context(viewport={'width': 1280, 'height': 800}); lp2 = await lctx2.new_page()
        await lp2.add_init_script(KORT); await lp2.goto(BASIS + 'doen.html'); await lp2.wait_for_timeout(600); await lp2.evaluate(DATA); await stil(lp2, 100)
        r = await lp2.evaluate('''async () => { const fijn = matchMedia('(hover:hover) and (pointer:fine)').matches; window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await new Promise((x) => setTimeout(x, 50)); document.getElementById('actieNotitie').focus(); await new Promise((x) => setTimeout(x, 30));
          const k = document.querySelector('#actieScherm .wdkop .notknop').getBoundingClientRect(), kr = document.getElementById('actieDicht').getBoundingClientRect();
          const res = [fijn, Math.round(k.height) === Math.round(kr.height), Math.round(k.width) === Math.round(kr.width), Math.round(k.top) === Math.round(kr.top)];
          window.__doen.actieDicht(); return res.join(); }''')
        # Panelen op de laptop (29 nov; 1 dec: zo breed als de inhoud, 612 px): in het midden, niet schermbreed.
        r2 = await lp2.evaluate('''async () => { keuzeLijst({ titel: 'Test', secties: [{ opties: [{ id: 'a', naam: 'A' }] }], kies: () => {} });
          const p = document.querySelector('#keuze .paneel').getBoundingClientRect(), sc = document.querySelector('.scherm:not([hidden])').getBoundingClientRect(); window.__doen.sluitKeuze();
          return [Math.round(p.width), Math.abs(p.left + p.width / 2 - (sc.left + sc.width / 2)) < 1, Math.round(p.width) === Math.round(sc.width - 28) && Math.abs(p.left - (sc.left + 14)) < 1].join(); }''')
        await lctx2.close()
        check('panelen op de laptop: zo breed als de inhoud (612 px), precies erboven (1 dec)', r2 == '612,true,true', r2)
        check('notitieknoppen op de laptop (muis): in de kop (in de notitie), even groot als het kruisje (1 dec)', r == 'true,true,true,true', r)
        # Herhalen kiezen (29 nov, als thuis 1352909-006): de uitleg eronder komt in beeld, zonder zelf te scrollen.
        await pg.evaluate("() => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); document.getElementById('midden').scrollTop = 0; }"); await pg.wait_for_timeout(200)
        await pg.click('#wanneerSoort button[aria-label="Dag"]'); await pg.wait_for_timeout(700)
        await pg.click('#herhaalAan'); await pg.wait_for_timeout(300)  # 1 dec: eerst Herhalen aan
        await pg.click('#herhaalSoort button[aria-label="Maand"]'); await pg.wait_for_timeout(800)
        r = await pg.evaluate('''() => { const u = document.getElementById('herhaalUitleg').getBoundingClientRect(), m = document.querySelector('main').getBoundingClientRect();
          const res = [!!document.getElementById('herhaalUitleg').textContent, u.bottom <= m.bottom + 1, u.top >= m.top]; document.getElementById('actieDicht').click();
          const k = document.getElementById('keuze'); if (k) [...k.querySelectorAll('.knop')][0].click(); return res.join(); }''')
        check('herhalen kiezen: de uitleg staat in beeld', r == 'true,true,true', r)
        # Omzetten naar actie (29 nov): Wanneer verschijnt onderaan en komt in beeld (lange notitie duwt het omlaag).
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('doen');
          window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'nt001', velden: { naam: 'Lange notitie', soort: 'notitie', notitie: Array.from({ length: 30 }, (_, i) => 'regel ' + i).join('\\n') } }]); window.__doen.afgeleid();
          window.__doen.actieOpenen('nt001'); await new Promise((x) => setTimeout(x, 100)); document.getElementById('midden').scrollTop = 0;
          document.getElementById('actieOmzetten').click(); await new Promise((x) => setTimeout(x, 800));
          const u = document.getElementById('wanneerVeld').getBoundingClientRect(), m = document.querySelector('main').getBoundingClientRect();
          const res = [u.bottom <= m.bottom + 1, u.top >= m.top]; window.__doen.actieDicht(); window.__doen.handelen([{ actie: 'weg', soort: 'item', id: 'nt001' }]); return res.join(); }''')
        check('omzetten naar actie: Wanneer staat in beeld', r == 'true,true', r)
        # Bewerkscherm (16 dec): Dag/Wk/Mnd 12 px onder de datum (eerst 8) en 12 px boven de link, zoals tussen de andere velden.
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('doen');
          window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'wv001', velden: { naam: 'Ruimte', datum: datumTekst(new Date()) } }]); window.__doen.afgeleid();
          window.__doen.actieOpenen('wv001'); await new Promise((x) => setTimeout(x, 150));
          const v = (id) => document.getElementById(id).getBoundingClientRect(), na = document.getElementById('wanneerVeld').nextElementSibling;
          const volg = (na.hidden ? na.nextElementSibling : na).getBoundingClientRect();
          const res = [Math.round(v('wanneerVeld').top - v('datumVeld').bottom), Math.round(volg.top - v('wanneerVeld').bottom)];
          window.__doen.actieDicht(); window.__doen.handelen([{ actie: 'weg', soort: 'item', id: 'wv001' }]); return res.join(); }''')
        check('bewerkscherm: Dag/Wk/Mnd 12 px onder de datum en 12 px boven de link', r == '12,12', r)
        # Instellingen (1 dec, avond): alle rijen 56 px; met Compacte filters ook hier de koppen 41 px; synchroniseren 12 px rondom.
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('instellingen'); await new Promise((x) => setTimeout(x, 60)); const hs = [...document.querySelectorAll('#scherm-instellingen .rij')].filter((x) => x.offsetParent).map((x) => Math.round(x.getBoundingClientRect().height));
          const st = getComputedStyle($('syncToestand')).paddingTop; await new Promise((x) => setTimeout(x, 60)); const k = Math.max(...[...document.querySelectorAll('#scherm-instellingen .kopbalk')].map((x) => Math.round(x.getBoundingClientRect().height))); window.__doen.toonScherm('doen');
          const twee = hs.filter((x) => x !== 56); return (twee.length ? 'anders:' + twee.join('/') : 'alle56') + ',' + k + ',' + st; }''')
        check('Instellingen: rijen 56 px (behalve twee regels tekst), koppen 41 px, synchroniseren 12 px', r.startswith('alle56') or all(int(x) > 56 for x in r.split(',')[0][7:].split('/')), r)
        check('Instellingen: koppen 41 px, synchroniseren 12 px', r.endswith(',41,12px') or r.endswith(',40,12px'), r)
        # Volgorde-knop aan (29 nov): witte rondjes op het accent (Lijsten en Mappen).
        r = await pg.evaluate('''async () => {
          window.__doen.handelen([{ actie: 'nieuw', soort: 'map', id: 'cv001', velden: { naam: 'Vereniging' } }]);
          const m = window.__doen.leegModel(); m.map = { naam: 'Huis' }; window.__doen.modellen.set('cv001', m); window.__doen.kopieen.set('cv001', { formaat: FORMAAT, tekst: '{}', eTag: '' }); gekozen = 'cv001'; window.__doen.afgeleid();
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'lijst', id: 'lv001', velden: { naam: 'Tuin', fav: '1' } }); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'lijst', id: 'lv002', velden: { naam: 'Klussen', fav: '2' } }); // Volgorde alleen bij favorieten (1 dec)
          window.__doen.toonScherm('mappen'); window.__doen.mapOpenen('cv001'); if (!document.getElementById('lijstVolgorde')) return 'GEEN ' + [window.__doen.mapSchermStand.id, document.getElementById('mapScherm').hidden, document.getElementById('mapScherm').textContent.slice(0, 200), deel.el && deel.el.id].join('/'); document.getElementById('lijstVolgorde').click();
          const k = document.getElementById('lijstVolgorde'), uit = [k.getAttribute('aria-pressed'), getComputedStyle(k).backgroundColor, getComputedStyle(k.querySelector('svg')).fill].join('|');
          window.__doen.mapSluiten(); window.__doen.toonScherm('mappen');
          const bk = document.querySelector('#mapLijst .maprij .mapknop').getBoundingClientRect();
          gekozen = ''; window.__doen.modellen.delete('cv001'); window.__doen.kopieen.delete('cv001'); window.__doen.afgeleid(); window.__doen.toonScherm('doen');
          return uit + '|' + Math.round(bk.width) + 'x' + Math.round(bk.height); }''')
        check('volgorde-knop aan (mapscherm): witte rondjes op het accent; bolletje in Mappen 44 x 44', r == 'true|rgb(51, 78, 104)|rgb(255, 255, 255)|44x44', r)
        # Geen paarse restjes uit thuis (29 nov): het aftelbalkje van Ongedaan maken in leisteen.
        r = await pg.evaluate('''() => { const s = document.createElement('span'); s.className = 'aftel'; document.body.appendChild(s); const c = getComputedStyle(s).backgroundColor; s.remove();
          const paars = /#9A93C9|#A7A2C4|rgba\\(75, ?60, ?192|#4B3CC0/i.test(document.documentElement.outerHTML); return c + '|' + paars; }''')
        check('aftelbalkje leisteen (#9FB3C8), geen paarse kleuren meer in de pagina', r == 'rgb(159, 179, 200)|false', r)
        # Punaise, prioriteit en kruisje (29 nov, 2 dec): 4 px ertussen, in het bewerkscherm en in het leesvenster.
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await new Promise((x) => setTimeout(x, 50));
          const kn = [...document.querySelectorAll('#actieScherm .wdkop .icoonknop')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect());
          const a = kn.slice(1).map((r, i) => Math.round(r.left - kn[i].right)).map((x) => (x > 8 ? 'gat' : x)); window.__doen.actieDicht();
          window.__doen.actieLezen(window.__doen.acties.find((x) => x.id === 'ac1')); await new Promise((x) => setTimeout(x, 50));
          const kk = [...document.querySelectorAll('#keuze .kop .icoonknop, #keuze .kop .kruis')].map((b) => b.getBoundingClientRect());
          const b = kk.slice(1).map((r, i) => Math.round(r.left - kk[i].right)).map((x) => (x > 8 ? 'gat' : x)); window.__doen.sluitKeuze(); return a.join() + '|' + b.join(); }''')
        check('knoppen in de kop 4 px uit elkaar, twee groepen (6 dec: bewerkscherm omzetten oog | punaise ! ↓ kruisje; leesvenster sinds 8 dec: oog | punaise ! ↓ kruisje, zonder Nieuw; 11 dec: het rondje erbij in het bewerkscherm; 15 dec: Bewaren als tekst erbij in het leesvenster; leesvenster: Bewaren als tekst, potlood en kruisje)', r.split('|')[0] == 'gat,4,4,4,4' and r.split('|')[1] == '4,4', r)
        # Grote knoppen (1 dec): 48 px, zo hoog als de zoekvelden (Instellingen: Aanmelden e.d.).
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('instellingen'); await new Promise((x) => setTimeout(x, 50));
          const h = [...document.querySelectorAll('#scherm-instellingen .knop')].filter((b) => b.offsetParent).map((b) => Math.round(b.getBoundingClientRect().height)); window.__doen.toonScherm('doen');
          return h.length + '|' + h.every((x) => x === 48); }''')
        check('Instellingen: grote knoppen 48 px', r.endswith('|true') and not r.startswith('0|'), r)
        # Vastgezet (1 dec, avond): de lijstnaam achter de datum, op de telefoon en in de laptopmodus.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 50)); window.__doen.handelen([{ actie: 'nieuw', soort: 'map', id: 'cv001', velden: { naam: 'Vast' } }]); const m = window.__doen.leegModel(); m.map = { naam: 'Vast' }; window.__doen.modellen.set('cv001', m); window.__doen.kopieen.set('cv001', { formaat: FORMAAT, tekst: '{}', eTag: '', fileId: '', tijd: Date.now(), serverDag: '', scheef: null });
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'lijst', id: 'lv001', velden: { naam: 'Tuin' } }); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iv001', velden: { naam: 'Dakgoot', lijst: 'lv001', vast: '1', datum: window.__doen.verschuif(window.__doen.weekVan(window.__doen.datumTekst(new Date())), 1, 'week') } });
          const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); await w();
          const meet = () => { const r = document.querySelector('#doenLijst .actierij[data-id="iv001"]'); const d = r.querySelector('.metlijst .wanneer').getBoundingClientRect(), l = r.querySelector('.metlijst .lijstlabel').getBoundingClientRect(); return (l.top >= d.bottom - 1 ? 'onder' : Math.abs(l.top - d.top) < 6 && l.left > d.right ? 'achter' : 'anders'); };
          const tel = meet(); tabbalk = false; titelGedaan = true; naast = true; window.__doen.weergaveToepassen(); window.__doen.tekenLijsten(); await w(); const lap = meet(); tabbalk = true; titelGedaan = false; naast = false; window.__doen.weergaveToepassen(); gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return tel + '|' + lap; }''')
        check('Vastgezet: lijstnaam achter de datum, ook op de telefoon (1 dec, avond); één regel', r == 'achter|achter', r)
        # Zoeken (1 dec, avond): kleine filters over de hele breedte, 12 px eronder; lange lijstnaam afgekapt op één regel; wolk en sorteerknop rechts.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 60)); const m = window.__doen.modellen.get('cv001');
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'lijst', id: 'lv002', velden: { naam: 'Een heel lange lijstnaam die nooit op een telefoonregel past' } });
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iv003', velden: { naam: 'Zoekding', lijst: 'lv002', datum: window.__doen.datumTekst(new Date()) } });
          const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); const v = $('doenTekst'); v.value = 'Zoekding'; window.__doen.tekenLijsten(); await w();
          const f = $('doenFilters').getBoundingClientRect(), k = [...document.querySelectorAll('#doenFilters .filter')].map((b) => b.getBoundingClientRect()), l = $('doenLijst').firstElementChild.getBoundingClientRect();
          const rij = document.querySelector('#doenLijst .actierij[data-id="iv003"]'), ml = rij.querySelector('.metlijst').getBoundingClientRect(), ls = rij.querySelector('.lijstlabel span');
          const h = document.querySelector('header').getBoundingClientRect(), so = $('sorteren').getBoundingClientRect(), wo = $('wolk').getBoundingClientRect();
          const br = k.map((x) => Math.round(x.width)), gelijk = Math.max(...br) - Math.min(...br) <= 1;
          const mid = [...document.querySelectorAll('#doenFilters .filter')].every((b) => { const ic = b.querySelector('svg').getBoundingClientRect(), r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b.querySelector('.n')); const t = g.getBoundingClientRect(); return Math.abs((ic.left - r.left) - (r.right - t.right)) <= 1 && Math.round(t.left - ic.right) === 8; });
          const uit = [gelijk, mid, Math.round(k[0].left - l.left), Math.round(l.right - k[4].right), Math.round(k[0].height), Math.round(l.top - f.bottom), Math.round(ml.height), ls.scrollWidth > ls.clientWidth, Math.round(h.right - so.right) <= 8, Math.round(so.left - wo.right) <= 4].join(',');
          v.value = ''; gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return uit; }''')
        check('zoeken: filters vijf gelijke vakken (icoon en aantal samen in het midden, 8 px ertussen, zoals laptop; 2 dec), 40 px over de hele breedte, 12 px eronder; lijstnaam afgekapt op één regel; wolk en sorteerknop rechts', r == 'true,true,0,0,40,12,22,true,true,true', r)
        # Standaard tonen (1 dec, avond): elke naam past in zijn knop, ook op 360 px.
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('instellingen'); await new Promise((x) => setTimeout(x, 80));
          const u = [...document.querySelectorAll('#doenStandaard button')].filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.textContent.trim()); window.__doen.toonScherm('doen'); return u.join() || 'ok'; }''')
        check('Standaard tonen: elke naam past in zijn knop op 360 px', r == 'ok', r)
        # Compacte filters (1 dec, avond): de koppen in Lijsten 41 px (knoppen 32), anders 49.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 60)); const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); await w();
          const h = () => [...document.querySelectorAll('#doenLijst .kopbalk.klapbaar')].map((k) => Math.round(k.getBoundingClientRect().height)).reduce((m, x) => Math.min(m, x), 999); // de laagste: een lange naam mag twee regels
          const gewoon = h(); window.__doen.tekenLijsten(); await w(); const klein = h(); gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return gewoon + '|' + klein; }''')
        check('lijstkoppen altijd 41 px (2 dec: geen Compacte filters meer)', r == '41|41', r)
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 60)); tabbalk = false; window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); await w(); const h = () => { const e = document.querySelector('#doenLijst .gedaanregel .rij'); return e ? Math.round(e.getBoundingClientRect().height) : 0; };
          const a = h(); window.__doen.tekenLijsten(); await w(); const b = h(); tabbalk = true; window.__doen.tekenLijsten(); return a + '|' + b; }''')
        check('regel Archief in Lijsten (zonder tabbalk): zo laag als de koppen (40)', r == '40|40', r)
        # Ook in Mappen (met de volgordeknop) en het mapscherm lager; Instellingen niet (1 dec, avond).
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 60)); const max = () => Math.max(...[...document.querySelectorAll('.kopbalk')].filter((k) => k.offsetParent).map((k) => Math.round(k.getBoundingClientRect().height)));
          window.__doen.toonScherm('mappen'); await w(); const m = max(); window.__doen.mapOpenen('cv001'); await w(); const ms = max(); window.__doen.mapSluiten(); window.__doen.toonScherm('instellingen'); await w(); const i = max();
          window.__doen.toonScherm('doen'); return [m, ms, i].join(); }''')
        check('ook de koppen in Mappen, het mapscherm (12 dec: met de knop alles klappen op de bovenste kop) en (1 dec, avond) Instellingen hooguit 41 px', all(x in ('40', '41') for x in r.split(',')), r)
        # Mappen (1 dec, avond): het mapicoon op de plek van het lijsticoon in het mapscherm, 12 px tot de naam.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 60)); const meet = (sel) => { const r = [...document.querySelectorAll(sel)].find((x) => x.offsetParent && x.querySelector('svg') && x.querySelector('.nm')); const ic = r.querySelector('svg').getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(r.querySelector('.nm')); return [Math.round(ic.left), Math.round(g.getBoundingClientRect().left - ic.right)]; };
          window.__doen.toonScherm('mappen'); await w(); const m = meet('#mapLijst .maprij'); const kn = document.querySelector('#mapLijst .mapknop').getBoundingClientRect();
          window.__doen.mapOpenen('cv001'); await w(); const l = meet('#mapScherm .maprij'); window.__doen.mapSluiten(); window.__doen.toonScherm('doen'); return m.join('/') + '|' + l.join('/') + '|' + Math.round(kn.width); }''')
        check('Mappen: mapicoon op de plek van het lijsticoon, 12 px tot de naam; tikvlak 44 px', r.split('|')[0] == r.split('|')[1] and r.split('|')[0].endswith('/12') and r.endswith('|44'), r)
        # Archief als tabblad (4 dec): geen pijl; links het doosje (op de plek van het mapicoon in het mapscherm), de filters
        # rechts tegen de rand van de inhoud; op één hoogte; de titel voor de schermlezer; 12 px onder de knoppen.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); window.__doen.gedaanOpenen(); await w(); await window.__alleDagenOpen();
          const k = document.querySelector('#gedaanScherm .wdkop'), h = k.querySelector('h2'), ic = k.querySelector('.gedaanalles').getBoundingClientRect(), fs = [...k.querySelectorAll('.gedaanfilter')].map((x) => x.getBoundingClientRect()), f = fs[0], l = k.querySelector('.gedaankiesknop').getBoundingClientRect();
          const kaart = k.nextElementSibling.firstElementChild.getBoundingClientRect(), mid = (b) => Math.round(b.top + b.height / 2);
          const uit = [Math.abs(Math.round(ic.left) - Math.round(kaart.left)) <= 12, mid(ic) === mid(f), Math.abs(Math.round(l.right) - Math.round(kaart.right)) <= 8, !k.querySelector('.terug'), h.classList.contains('vh') && h.textContent === 'Gedaan', Math.round(kaart.top - f.bottom)]; window.__doen.toonScherm('doen'); return uit.join(); }''')
        r3 = await pg.evaluate('''async () => { window.__doen.toonScherm('mappen'); window.__doen.mapOpenen(window.__doen.mapLijst()[0].id); await new Promise((x) => setTimeout(x, 80)); const ic = [...document.querySelectorAll('.wdkop')].find((x) => x.offsetParent).querySelector('.kopicoon svg').getBoundingClientRect(); window.__doen.mapSluiten(); window.__doen.toonScherm('doen'); return Math.round(ic.left); }''')
        check('Gedaan (tabblad): het doosje links bij de rand van de inhoud, het hokje rechts tegen de rand, op één hoogte, geen pijl; titel voor de schermlezer; 12 px eronder', r == 'true,true,true,true,true,12', (r, r3))
        # Punaise en prioriteit (1 dec, avond; 2 dec): 20 px, onder elkaar (punaise boven), één alleen verticaal in het midden van de rij.
        r = await pg.evaluate('''async () => { const m = window.__doen.modellen.get('cv001'); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iv004', velden: { naam: 'Beide', lijst: 'lv001', vast: '1', prio: 'hoog' } }); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iv005', velden: { naam: 'Alleen prio', lijst: 'lv001', prio: 'laag' } });
          /* Tijdens zoeken (geen blok Vastgezet): daar staat de punaise in de regel (in Vastgezet niet, 6 dec). */
          const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; document.getElementById('doenTekst').value = 'e'; window.__doen.tekenLijsten(); await new Promise((x) => setTimeout(x, 60));
          const svg = (id) => [...document.querySelectorAll('#doenLijst .actierij[data-id="' + id + '"] .rijmerk svg')].map((e) => e.getBoundingClientRect());
          const b = svg('iv004'), e = svg('iv005'), rij = document.querySelector('#doenLijst .actierij[data-id="iv005"]').getBoundingClientRect();
          const uit = [b.length, Math.round(b[0].width), Math.round(b[1].top - b[0].bottom), Math.round(b[0].left) === Math.round(b[1].left), Math.abs((e[0].top + e[0].bottom) / 2 - (rij.top + rij.bottom) / 2) <= 1].join(); document.getElementById('doenTekst').value = ''; gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return uit; }''')
        check('punaise en prioriteit: 20 px onder elkaar met 2 px ertussen; één alleen in het midden', r == '2,20,2,true,true', r)
        # Knop links in de zoekbalk (6 dec): na ! of ↓ dezelfde lichtgrijze achtergrond als het vergrootglas, alleen het icoon anders.
        r = await pg.evaluate('''async () => { const k = document.getElementById('doenLinks'), bg = () => getComputedStyle(k).backgroundColor; window.__doen.toonScherm('doen');
          const v = document.getElementById('doenTekst'), zet = async (t) => { v.value = t; v.dispatchEvent(new Event('input')); k.bijwerken(); await new Promise((x) => setTimeout(x, 30)); };
          await zet(''); const rust = bg(); await zet('!'); const hoog = bg(); await zet('-'); const laag = bg();
          await zet(''); v.blur(); return [rust === hoog, rust === laag, rust].join(); }''')
        check('zoekbalk: met ! of - vooraan (zoekteken, 7 dec) dezelfde achtergrond als het vergrootglas', r.startswith('true,true,'), r)
        # Naam op één regel in de lijst, helemaal in het leesvenster (1 dec, avond).
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); const m = window.__doen.modellen.get('cv001'); const lang = 'Een hele lange naam van een actie die nooit op één regel van een telefoon past';
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iv006', velden: { naam: lang, lijst: 'lv001' } });
          const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); await w();
          const rij = document.querySelector('#doenLijst .actierij[data-id="iv006"]'), nm = rij.querySelector('.nm'), een = Math.round(nm.getBoundingClientRect().height) <= 27 && nm.scrollWidth > nm.clientWidth;
          veegActies(rij).l.doe(); await w(); const h = document.querySelector('#keuze .leesnaam'); const vol = h.textContent === lang && h.scrollHeight <= h.clientHeight + 1 && !h.classList.contains('kort') && Math.round(h.getBoundingClientRect().height) > 50;
          window.__doen.sluitKeuze(); gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return een + ',' + vol; }''')
        check('naam: in de lijst één regel met …, in het leesvenster helemaal', r == 'true,true', r)
        # Vensters onderin (1 dec, avond): de kop 56 px, zo hoog als de rijen; met Compacte filters de tabbalk 44 px.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 60)); window.__doen.toonScherm('doen'); lijstWisselen({ id: 'iv001', b: 'cv001' }); await w();
          const k = Math.round(document.querySelector('#keuze .kop').getBoundingClientRect().height), o = Math.round(document.querySelector('#keuze .opties .optie').getBoundingClientRect().height); window.__doen.sluitKeuze();
          const n1 = Math.round(document.querySelector('nav').getBoundingClientRect().height); await w(); const n2 = Math.round(document.querySelector('nav').getBoundingClientRect().height); return [k, o, n1, n2].join(); }''')
        check('vensters onderin: kop 56 px zoals de rijen; tabbalk 44 px (2 dec: altijd)', r == '56,56,44,44', r)
        # Vensters onderin (1 dec, avond): knoppen bovenaan bij een lange titel, de eerste regel midden ernaast; vraag 12 px
        # tussen kop en knoppen, 16 px eronder; het wisselicoon in het bewerkscherm 22 px.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); const m = window.__doen.modellen.get('cv001');
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iv007', velden: { naam: 'Kort', lijst: 'lv001' } }); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iv008', velden: { naam: 'Een hele lange naam van een actie die over meerdere regels in de kop van het leesvenster loopt', lijst: 'lv001' } });
          const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); await w();
          const lees = async (id) => { veegActies(document.querySelector('#doenLijst .actierij[data-id="' + id + '"]')).l.doe(); await w(); const k = document.querySelector('#keuze .kop').getBoundingClientRect(), x = document.querySelector('#keuze .kruis').getBoundingClientRect(), hn = document.querySelector('#keuze .leesnaam'), h = hn.getBoundingClientRect(), tg = document.createRange(), _ = tg.selectNodeContents(hn), tl = tg.getClientRects()[0].left, pl = [!!document.querySelector('#keuze .leesplek svg circle'), document.querySelector('#keuze .leesplek').textContent, (document.querySelector('#keuze .leesplekregel') || {}).textContent, !!document.querySelector('#keuze .leesplekregel + .nregel.grijs')], p = document.querySelector('#keuze .paneel').getBoundingClientRect(); window.__doen.sluitKeuze(); await w(); return [Math.round(x.top - k.top), h.top >= k.bottom - 1 && Math.round(tl - p.left) === 16 && Math.round(p.right - h.right) === 0 && pl[0] && pl[1] === '' && /^Tuin · /.test(pl[2]) && pl[3]]; };
          const kort = await lees('iv007'), lang = await lees('iv008');
          window.__doen.actieOpenen('iv007'); await w(); const wi = Math.round(document.querySelector('#actieOmzetten svg').getBoundingClientRect().width);
          $('actieNaam').value = 'Kort!'; $('actieNaam').dispatchEvent(new Event('input')); actieVraag(() => {}); await w();
          const p = document.querySelector('#keuze .paneel').getBoundingClientRect(), x = document.querySelector('#keuze .kruis').getBoundingClientRect(), kn = document.querySelector('#keuze .bewerkknoppen .knop').getBoundingClientRect();
          const vraag = Math.round(kn.top - x.bottom) + '/' + Math.round(p.bottom - kn.bottom); window.__doen.sluitKeuze(); window.__doen.actieDicht(); await w(); if ($('keuze')) { document.querySelector('#keuze .knop.tweede').click(); await w(); }
          gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return [kort.join('/'), lang.join('/'), wi, vraag].join(','); }''')
        check('vensters onderin: knoppen bovenaan (6 px); leesvenster: het oog links in de knoppenrij, de naam eronder over de volle breedte, lijst en map direct boven de datumregel (2 dec, middag); wisselicoon 23 px (17 dec avond, zoals in het bewerkscherm; was 24, toen 21); vraag 12 px tussen, 16 eronder', r == '6/true,6/true,23,12/16', r)
        # Venster van een Archief-regel (1 dec, avond): geen zichtbare labels, 12 px tussen alles, 16 eronder; Opnieuw grijs, 48 px.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); const m = window.__doen.modellen.get('cv001'); const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid();
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iv009', velden: { naam: 'Archiefding', lijst: 'lv001', datum: '2026-11-30', klaar: '2026-11-30T10:00' } }); window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); ((l) => handelen(l.flatMap((a) => { const r = itemVan(a), m = modelVan(a.b || ''); return [Object.assign({ actie: 'archief', soort: 'archief', b: a.b, id: archiefId(r.id) }, archiefVelden(m, r)), { actie: 'weg', soort: 'item', b: a.b, id: a.id }]; })))(window.__doen.acties.filter((a) => a.id === 'iv009')); await w();
          window.__doen.gedaanOpenen(); await w(); await window.__alleDagenOpen(); [...document.querySelectorAll('#gedaanScherm .gedaanrij')].find((r) => /Archiefding/.test(r.textContent)).click(); await w(); { const pb = document.querySelector('#keuze .lsbewerk'); if (pb) { pb.click(); await w(); } }
          const g = (q) => document.querySelector(q).getBoundingClientRect(); const x = g('#keuze .kruis'), n = g('#lzNaam'), nt = g('#lzNotitie'), a = g('#keuze .archiefinfo'), d = g('#keuze .datumveld'), k = g('#keuze .bewerkknoppen .prul'), p = g('#keuze .paneel'), o = g('#keuze .opnknop');
          const labels = [...document.querySelectorAll('#keuze .gedaanvelden label')].every((l) => l.classList.contains('vh'));
          const ai = document.querySelector('#keuze .archiefinfo .nregel svg').getBoundingClientRect();
          const uit = [n.top - x.bottom, nt.top - n.bottom, g('#lzLink').top - nt.bottom, a.top - g('#lzLink').bottom, d.top - a.bottom, g('#lzLijst').top - d.bottom, g('#lzMap').top - g('#lzLijst').bottom, k.top - g('#lzMap').bottom, p.bottom - k.bottom, o.width, Math.abs(ai.left - n.left) <= 4 ? 'lijn' : 'scheef ' + Math.round(ai.left - n.left)].map((v) => typeof v === 'number' ? Math.round(v) : v).join('/') + ',' + labels + ',' + getComputedStyle(document.querySelector('#keuze .opnknop')).backgroundColor;
          window.__doen.sluitKeuze(); window.__doen.gedaanSluiten(); for (const x of document.querySelectorAll('.melding')) x.remove(); gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return uit; }''')
        check('venster Archief-regel (16 dec: met een datum, anders geen infozin; onder het kruisje 18 px, onder de lijn 12): geen zichtbare labels, 12 px tussen alles (ook rond de notitie, 7 dec, en wat er bewaard is, 3 dec), 16 eronder, Opnieuw 48 px, zonder vlak (4 dec); 11 dec: Lijst en Map eronder, ook 12 px', r == '18/12/12/12/12/12/12/12/16/48/lijn,true,rgba(0, 0, 0, 0)', r)
        # Review 3 dec: de naam groeit mee (zoals in het bewerkscherm), zonder schuifbalk.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); const m = window.__doen.modellen.get('cv001'); const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid();
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iv010', velden: { naam: 'Een heel lange naam van een gearchiveerde actie die op een telefoon zeker over meer dan één regel loopt', klaar: '2026-11-30T10:00' } }); window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); ((l) => handelen(l.flatMap((a) => { const r = itemVan(a), m = modelVan(a.b || ''); return [Object.assign({ actie: 'archief', soort: 'archief', b: a.b, id: archiefId(r.id) }, archiefVelden(m, r)), { actie: 'weg', soort: 'item', b: a.b, id: a.id }]; })))(window.__doen.acties.filter((a) => a.id === 'iv010')); await w();
          window.__doen.gedaanOpenen(); await w(); await window.__alleDagenOpen(); [...document.querySelectorAll('#gedaanScherm .gedaanrij')].find((r) => /gearchiveerde/.test(r.textContent)).click(); await w(); { const pb = document.querySelector('#keuze .lsbewerk'); if (pb) { pb.click(); await w(); } }
          const n = document.getElementById('lzNaam'), h = Math.round(n.getBoundingClientRect().height), past = n.scrollHeight <= n.clientHeight + 1;
          window.__doen.sluitKeuze(); window.__doen.gedaanSluiten(); for (const x of document.querySelectorAll('.melding')) x.remove(); gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return [h > 60, past].join(); }''')
        check('venster Archief-regel: een lange naam groeit mee, zonder schuifbalk (review 3 dec)', r == 'true,true', r)
        # Titelbalk (2 dec, 360 px, met de sorteerknop): de status blijft heel; de mapnaam kapt af, en met minder dan
        # ~3 letters over alleen het icoon (naam blijft voor de schermlezer).
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('doen'); const t = $('wolkTekst').textContent, nm = $('kopNaam').textContent; $('sorteren').hidden = false;
          const zet = async (n, st) => { $('kopNaam').textContent = n; $('wolkTekst').textContent = st; kopPassen(); await new Promise((x) => setTimeout(x, 30)); const a = $('kopNaam'), b = $('wolkTekst');
            return (b.scrollWidth <= b.clientWidth ? 'heel' : 'kort') + '/' + (a.classList.contains('vh') ? 'icoon' : a.scrollWidth <= a.clientWidth ? 'naam' : a.clientWidth >= 64 ? 'naam…' : 'te kort') + '/' + (document.documentElement.scrollWidth <= innerWidth) + '/' + (a.closest('button').getBoundingClientRect().right <= $('wolk').getBoundingClientRect().left + 0.5); };
          const u = [await zet('Vereniging Oost', 'geen OneDrive-map'), await zet('Werk', 'geen OneDrive-map'), await zet('Werk en vereniging met een lange naam', '06:01'), await zet('Doen', 'niet aangemeld'), await zet('Vereniging Oost', '06:01')];
          $('wolkTekst').textContent = t; $('kopNaam').textContent = nm; kopTekenen(); return u.join(); }''')
        check('titelbalk: status heel; lange naam kapt af, te weinig ruimte: alleen het icoon', r == 'heel/icoon/true/true,heel/icoon/true/true,heel/naam…/true/true,heel/naam/true/true,heel/naam…/true/true', r)
        # Leesvenster (2 dec): 12 px van de knoppen tot de naam, 6 px van de naam tot de regel eronder (tekst tot tekst).
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); const m = window.__doen.modellen.get('cv001'); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iv010', velden: { naam: 'Leesding', lijst: 'lv001', datum: window.__doen.datumTekst(new Date()) } });
          const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); await w(); veegActies(document.querySelector('#doenLijst .actierij[data-id="iv010"]')).l.doe(); await w();
          const x = document.querySelector('#keuze .kruis').getBoundingClientRect(), h = document.querySelector('#keuze .leesnaam'), g = document.createRange(); g.selectNodeContents(h); const hr = g.getBoundingClientRect();
          const e = [...h.nextElementSibling.querySelectorAll('*')].find((q) => q.children.length === 0 && q.textContent.trim()), g2 = document.createRange(); g2.selectNodeContents(e); const dr = g2.getBoundingClientRect();
          const uit = Math.round(hr.top - x.bottom) + '/' + Math.round(dr.top - hr.bottom); window.__doen.sluitKeuze(); gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return uit; }''')
        check('leesvenster: 12 px knoppen tot naam, 14 px naam tot datum (met de lijn ertussen, 6 dec)', r == '12/14', r)
        # Kop van Vastgezet (1 dec): de naam op dezelfde lijn als de lijstnamen (punaise 22 px, als het lijsticoon).
        r = await pg.evaluate('''async () => { const m = window.__doen.modellen.get('cv001'); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iv002', velden: { naam: 'Schuur', lijst: 'lv001' } });
          const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); await new Promise((x) => setTimeout(x, 50));
          /* 6 dec: in de kop van Vastgezet alleen de punaise (de naam alleen voor de schermlezer): de punaise op de plek van het lijsticoon. */
          const ic = (sel) => { const n = [...document.querySelectorAll(sel)].find((k) => /Vastgezet|Tuin/.test(k.textContent)); return n.querySelector('svg').getBoundingClientRect().left; };
          const v = ic('[data-blok="vast"] .kopbalk'), l = ic('[data-blok^="lijst"] .kopbalk'), vh = document.querySelector('[data-blok="vast"] .kopnaam .vh').getBoundingClientRect();
          gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten();
          return Math.round(v - l) + ',' + (vh.width <= 1 && vh.height <= 1); }''')
        check('kop Vastgezet: de punaise op de plek van het lijsticoon, het woord niet in beeld (6 dec)', r in ('0,true', '1,true', '-1,true'), r)
        # Lijst kiezen (2 dec): het icoon is een knop van 44 px over de hele kophoogte; icoon en naam staan waar ze stonden (8 px ertussen, 14 px van links).
        r = await pg.evaluate('''async () => { const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); await new Promise((x) => setTimeout(x, 50));
          const k = document.querySelector('[data-blok^="lijst:lv"] .kopbalk'), kr = k.getBoundingClientRect(), b = k.querySelector('.lijstkies').getBoundingClientRect(), i = k.querySelector('.lijstic').getBoundingClientRect(), n = k.querySelector('.lnm').getBoundingClientRect();
          const uit = [Math.round(b.width), Math.round(b.height) === Math.round(kr.height - 1), Math.round(i.left - kr.left - 1), Math.round(n.left - i.right)].join(); gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return uit; }''')
        check('lijstkop: het icoon is een knop van 44 px over de kophoogte; icoon 14 px van links, 8 px tot de naam (2 dec)', r == '44,true,14,8', r)
        # Menu van de titelbalk (7 dec; was het sorteermenu van 2 dec): net onder de titelbalk, onder de muis, binnen het scherm; regels 48 px.
        r = await pg.evaluate('''async () => { const oud = gekozen, wasG = gekoppeld; gekozen = 'cv001'; gekoppeld = true; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); sorteerKnop(); await new Promise((x) => setTimeout(x, 50));
          const k = document.getElementById('sorteren'), hd = document.querySelector('header'), op = (x) => hd.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: x, clientY: 30 }));
          op(innerWidth / 2); await new Promise((x) => setTimeout(x, 30));
          const m = document.getElementById('sorteerMenu'), mr = m.getBoundingClientRect(), h = hd.getBoundingClientRect();
          const midden = Math.abs(Math.round((mr.left + mr.right) / 2 - innerWidth / 2)) <= 1;
          const uit = [getComputedStyle(k, '::after').content === 'none' && Math.round(k.getBoundingClientRect().width) === 44, m.querySelectorAll(':scope > button, :scope > .weergaverij').length, Math.round(mr.top - h.bottom) === 4, midden, mr.left >= 0 && mr.right <= innerWidth, [...m.querySelectorAll(':scope > button, :scope > .weergaverij')].every((b) => Math.round(b.getBoundingClientRect().height) >= 48)];
          op(innerWidth / 2); op(innerWidth - 2); await new Promise((x) => setTimeout(x, 30)); const r2 = m.getBoundingClientRect(); uit.push(Math.round(innerWidth - r2.right) === 8);
          op(2); gekozen = oud; gekoppeld = wasG; window.__doen.afgeleid(); window.__doen.tekenLijsten(); sorteerKnop(); return uit; }''')
        r = ','.join(str(x).lower() for x in r) if isinstance(r, list) else r
        check('menu van de titelbalk (7 dec, rechtsklik of lang indrukken): de sorteerknop 44 px zonder puntjes; keuzes (ook Acties en Notities, en Weergave), 4 px onder de titelbalk, onder de muis, binnen het scherm (aan de rand 8 px ervan), regels 48 px; acht met Selecteren…', r == 'true,8,true,true,true,true,true', r)
        # Een melding staat boven het schuivende deel en duwt het omlaag, ook als de lijst verschoven is (8 dec).
        r = await pg.evaluate("""async () => { const wasG = gekoppeld; gekoppeld = true; const hs = [];
          for (let i = 0; i < 40; i++) hs.push({ actie: 'nieuw', soort: 'item', id: 'ml' + String(100 + i), velden: { naam: 'Meldingproef ' + i } });
          window.__doen.handelen(hs); window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); await new Promise((x) => setTimeout(x, 150));
          const m = document.getElementById('midden'); m.scrollTop = 300; await new Promise((x) => setTimeout(x, 50));
          const top0 = m.getBoundingClientRect().top, verschoven = m.scrollTop > 100;
          sluitMelding('m-proef', 'Proefmelding'); await new Promise((x) => setTimeout(x, 80));
          const ml = document.getElementById('m-proef').getBoundingClientRect(), top1 = m.getBoundingClientRect().top;
          const uit = [verschoven, ml.bottom <= top1 + 1, top1 > top0 + 20, m.scrollTop > 100, !m.contains(document.getElementById('meldingen'))];
          meldingWeg('m-proef'); window.__doen.handelen(hs.map((h) => ({ actie: 'weg', soort: 'item', id: h.id }))); gekoppeld = wasG; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return uit.join(); }""")
        check('melding met de lijst verschoven: boven de lijst (niet eroverheen), de lijst schuift omlaag en blijft op zijn plek (8 dec)', r == 'true,true,true,true,true', r)
        # Notitieknop in een lange notitie (8 dec): de regel met de cursor schuift in beeld, ook naar boven.
        r = await pg.evaluate("""async () => { const wasG = gekoppeld; gekoppeld = true; const w = (n) => new Promise((x) => setTimeout(x, n));
          window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'ci001', velden: { naam: 'Cursorproef', notitie: Array.from({ length: 60 }, (_, i) => 'regel ' + i).join('\\n') } }]);
          window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ci001'); await w(200);
          const v = document.getElementById('actieNotitie'), s = scrollOuder(v) || document.getElementById('midden');
          v.focus(); v.setSelectionRange(v.value.length, v.value.length); s.scrollTop = s.scrollHeight; await w(80);
          const diep = s.scrollTop > 200;
          document.querySelector('#actieScherm .wdkop .notknop[aria-label="Datum bovenaan"]').click(); await w(120);
          const sr = s.getBoundingClientRect(), y = cursorOnder(v), boven = y - 30 >= sr.top && y <= sr.bottom;
          document.querySelector('#actieScherm .wdkop .notknop[aria-label="Tag"]').click(); await w(120);
          const y2 = cursorOnder(v), onder = y2 <= Math.min(s.getBoundingClientRect().bottom, innerHeight) + 1 && y2 - 30 >= sr.top;
          window.__doen.actieDicht(); const kz = document.getElementById('keuze'); if (kz) [...kz.querySelectorAll('.knop')].find((b) => /Weggooien|Niet/.test(b.textContent)).click(); await w(60);
          window.__doen.handelen([{ actie: 'weg', soort: 'item', id: 'ci001' }]); gekoppeld = wasG; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return [diep, boven, onder].join(); }""")
        check('notitieknop in een lange notitie: de regel met de cursor komt in beeld, boven (datum) en onder (8 dec)', r == 'true,true,true', r)
        # Nieuw-teken en linkteken achter de naam (8 dec): de onderkant van de tekeningen gelijk.
        r = await pg.evaluate("""async () => { const wasG = gekoppeld; gekoppeld = true;
          window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'nw001', velden: { naam: 'Zzonderkant', inbox: '1', link: 'https://example.org/' } }]);
          window.__doen.afgeleid(); window.__doen.toonScherm('doen'); const v = document.getElementById('doenTekst'); v.value = 'Zzonderkant'; window.__doen.tekenLijsten(); await new Promise((x) => setTimeout(x, 150));
          const rij = document.querySelector('#doenLijst [data-id="nw001"]'), rand = (kl, f, k) => { const rs = [...rij.querySelectorAll('.' + kl + ' svg path')].map((q) => q.getBoundingClientRect()); return f(...rs.map((r) => r[k])); };
          const uit = rij && rij.querySelector('.innieuw') && rij.querySelector('.heeftlink') ? Math.round(Math.max(Math.abs(rand('innieuw', Math.max, 'bottom') - rand('heeftlink', Math.max, 'bottom')), Math.abs(rand('innieuw', Math.min, 'top') - rand('heeftlink', Math.min, 'top'))) * 10) / 10 : 'geen tekens';
          v.value = ''; window.__doen.handelen([{ actie: 'weg', soort: 'item', id: 'nw001' }]); gekoppeld = wasG; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return String(uit); }""")
        check('Nieuw-teken en linkteken achter de naam: even hoog getekend, boven- en onderkant gelijk (hooguit 0,3 px; 8 dec)', r not in ('geen tekens',) and float(r) <= 0.3, r)
        # Gedaan (8 dec): een lange naam op één regel met "…", bij een gedaan item en een gearchiveerde regel, met en zonder notitie.
        r = await pg.evaluate("""async () => { const lang = 'Een heel lange naam die echt niet op een regel van een telefoon past en dus afgekapt moet worden met puntjes';
          window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'ln001', velden: { naam: lang + ' een', klaar: window.__doen.datumTekst(new Date()) + 'T08:00' } }, { actie: 'nieuw', soort: 'item', id: 'ln002', velden: { naam: lang + ' twee', notitie: 'met notitie', klaar: window.__doen.datumTekst(new Date()) + 'T08:01' } }]);
          window.__doen.afgeleid(); window.__doen.toonScherm('gedaan'); await new Promise((x) => setTimeout(x, 120));
          const nms = [...document.querySelectorAll('#gedaanScherm .gedaanrij .nm')].filter((n) => /heel lange naam/.test(n.textContent));
          const uit = [nms.length, nms.every((n) => n.getBoundingClientRect().height < 32), nms.every((n) => n.scrollWidth > n.clientWidth && getComputedStyle(n).textOverflow === 'ellipsis'), nms.every((n) => n.getBoundingClientRect().right <= n.closest('.gedaanrij').getBoundingClientRect().right)];
          window.__doen.handelen([{ actie: 'weg', soort: 'item', id: 'ln001' }, { actie: 'weg', soort: 'item', id: 'ln002' }]); window.__doen.afgeleid(); window.__doen.toonScherm('doen'); return uit.join(); }""")
        check('Gedaan: een lange naam op één regel, afgekapt met "…", binnen de regel (8 dec)', r == '2,true,true,true', r)
        # Met de sneltoetsen achter de namen (laptop, 8 dec): het menu breder, elke keuze op één regel, binnen het scherm.
        r = await pg.evaluate("""async () => { const oud = gekozen, wasG = gekoppeld, mm = window.matchMedia; gekozen = 'cv001'; gekoppeld = true; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); sorteerKnop();
          window.matchMedia = (q) => (/hover: hover/.test(q) ? { matches: true, addEventListener() {} } : mm.call(window, q)); await new Promise((x) => setTimeout(x, 50));
          const hd = document.querySelector('header'), op = (x) => hd.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: x, clientY: 30 }));
          op(innerWidth / 2); await new Promise((x) => setTimeout(x, 30));
          const m = document.getElementById('sorteerMenu'), mr = m.getBoundingClientRect(), nm = [...m.querySelectorAll('.nm')];
          const uit = [!nm.some((n) => /\\(Alt\\+/.test(n.textContent)), nm.every((n) => n.getBoundingClientRect().height < 30 && n.scrollWidth <= n.clientWidth + 1), [...m.querySelectorAll(':scope > button')].every((b) => b.scrollWidth <= b.clientWidth + 1 && Math.round(b.getBoundingClientRect().height) === 48), mr.left >= 0 && mr.right <= innerWidth];
          op(2); window.matchMedia = mm; gekozen = oud; gekoppeld = wasG; window.__doen.afgeleid(); window.__doen.tekenLijsten(); sorteerKnop(); return uit.join(); }""")
        check('menu van de titelbalk (14 dec: zonder sneltoetsen): elke keuze op één regel van 48 px, niets afgekapt, binnen het scherm', r == 'true,true,true,true', r)
        # De pijl van volgende week (1 dec): aan beide kanten ongeveer even veel ruimte (2–4 px).
        r = await pg.evaluate('''async () => { const el = document.createElement('span'); el.style.fontSize = '17px'; document.body.appendChild(el); metPijl(el, 'wk→ 7–13 dec');
          const p = el.querySelector('svg.pijl').getBoundingClientRect(), r1 = document.createRange(); r1.selectNodeContents(el.firstChild); const a = r1.getBoundingClientRect();
          const r2 = document.createRange(); r2.setStart(el.lastChild, 1); r2.setEnd(el.lastChild, 2); const b = r2.getBoundingClientRect(); el.remove();
          const v = p.left - a.right, n = b.left - p.right; return (v >= 2 && v <= 4 && n >= 2 && n <= 4 && Math.abs(v - n) <= 1) + '|' + v.toFixed(1) + '|' + n.toFixed(1); }''')
        check('pijl van volgende week: aan beide kanten 2–4 px, gelijk (1 dec)', r.startswith('true'), r)
        # Bewerkscherm (1 dec): onder de knoppen 12 px tot het naamveld, gelijk aan tussen de velden.
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await new Promise((x) => setTimeout(x, 50));
          const k = $('actieDicht').getBoundingClientRect(), n = $('actieNaam').getBoundingClientRect(), t = $('actieNotitie').parentNode.getBoundingClientRect(); window.__doen.actieDicht();
          return Math.round(n.top - k.bottom) + '|' + Math.round(t.top - n.bottom); }''')
        check('bewerkscherm: 7 px onder de kopknoppen (4 dec: kop 50 px, zichtbaar 17 px onder de iconen), 12 tussen de velden', r == '7|12', r)
        # Witruimte onder de filters (29 nov): 12 px, net als tussen de blokken.
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); await new Promise((x) => setTimeout(x, 50));
          const f = $('doenFilters').getBoundingClientRect(), l = $('doenLijst'); const k = [...l.children].map((e) => e.getBoundingClientRect());
          return Math.round(k[0].top - f.bottom) + '|' + (k.length > 1 ? Math.round(k[1].top - k[0].bottom) : 12); }''')
        check('onder de filters 12 px, gelijk aan tussen de blokken', r == '12|12', r)
        # De filterbalk blijft staan bij schuiven (13 dec): 14 px onder de bovenrand, met een dicht vlak erachter tot de randen.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)), m = $('midden'), l = $('doenLijst'), vul = document.createElement('div'); vul.style.height = '1500px'; l.appendChild(vul); await w();
          m.scrollTop = 300; await w(); const f = $('doenFilters').getBoundingClientRect(), mr = m.getBoundingClientRect(), v = getComputedStyle($('doenFilters'), '::before');
          const boven = document.elementFromPoint(mr.left + mr.width / 2, f.top + 20), uit = [Math.round(f.top - mr.top), !!boven && !!boven.closest('#doenFilters'), v.backgroundColor !== 'rgba(0, 0, 0, 0)', parseFloat(v.width) >= mr.width - 1];
          vul.remove(); m.scrollTop = 0; await w(); return uit.join('/'); }''')
        check('de filterbalk blijft staan bij schuiven: 12 px onder de rand, boven de lijst, met een dicht vlak over de hele breedte', r == '12/true/true/true', r)
        # Knop in een kop (het doosje naar Gedaan in Huidig op Mappen; 7 dec, eerder de archiefknop van Gedaan): 32 px leisteen,
        # tikvlak 44 px (review 5 dec, punt 9: 6 px rondom).
        await pg.evaluate("() => { window.__doen.toonScherm('mappen'); }"); await stil(pg, 100)
        r = await pg.evaluate('''() => { const k = document.querySelector('#mapLijst .naararchief'); if (!k) return 'geen knop'; k.scrollIntoView({ block: 'center' });
          const kr = k.getBoundingClientRect(), cy = kr.top + kr.height / 2;
          const wie = (x, y) => { const e = document.elementFromPoint(x, y); return e === k || k.contains(e) ? 'a' : 'x'; };
          return Math.round(kr.width) + 'x' + Math.round(kr.height) + '|' + k.querySelector('svg').getAttribute('stroke') + '|' + [wie(kr.left - 5, cy), wie(kr.right + 5, cy), wie(kr.left + 16, kr.top - 5), wie(kr.left + 16, kr.bottom + 5)].join(''); }''')
        await pg.evaluate("() => { window.__doen.toonScherm('doen'); }"); await stil(pg, 100)
        check('knop in een kop (doosje naar Gedaan): 32x32 leisteen, tikvlak 44 px rondom', r == '32x32|#334E68|aaaa', r)
        # Koppen (30 nov, zoals thuis 1352909-00C): pijl tot icoon hooguit 8 px; een lange naam houdt de kop 60 px hoog;
        # open via icoon en naam, ook na opnieuw tekenen.
        r = await pg.evaluate('''async () => { const wacht = () => new Promise((x) => setTimeout(x, 60));
          const lang = 'Verbouwing zolder en badkamer boven met een nieuwe dakkapel aan de achterkant';
          window.__doen.handelen([{ actie: 'nieuw', soort: 'map', b: '', id: 'kop01', velden: { naam: lang } }]);
          const m = window.__doen.leegModel(); m.map = { id: 'kop01', naam: lang }; window.__doen.kopieen.set('kop01', { formaat: FORMAAT, tekst: schrijfBestand(m), eTag: '', tijd: Date.now() }); window.__doen.modellen.set('kop01', bouwMapModel('kop01'));
          window.__doen.toonScherm('mappen'); window.__doen.mapOpenen('kop01'); await wacht();
          const k = document.querySelector('#mapScherm .wdkop'), p = k.querySelector('.terug svg').getBoundingClientRect(), ic = k.querySelector('.kopicoon svg').getBoundingClientRect();
          const afstand = Math.round(ic.left - p.right), dicht = Math.round(k.getBoundingClientRect().height);
          /* 12 dec: het icoon en de naam openen het leesvenster (met de hele naam); de kop zelf blijft 60 px. */
          k.querySelector('.kopicoon').click(); await wacht(); const v1 = document.getElementById('keuze'), hele = !!v1 && v1.querySelector('.leesnaam').textContent === lang, open1 = Math.round(document.querySelector('#mapScherm .wdkop').getBoundingClientRect().height);
          sluitKeuze(); document.querySelector('#mapScherm .wdkop h2').click(); await wacht(); const viaNaam = !!document.getElementById('keuze'); sluitKeuze();
          window.__doen.mapSluiten(); window.__doen.toonScherm('doen');
          return [afstand <= 8 && afstand >= 0, dicht, hele, viaNaam, open1].join('|'); }''')
        check('koppen: pijl tot icoon hooguit 8 px; lange naam 60 px; icoon en naam openen het leesvenster met de hele naam, de kop blijft 60 px', r == 'true|60|true|true|60', r)
        # Vensters onderin (30 nov): titel, labels, velden, knoppen en kruisje op 16 px van de rand (map en lijst);
        # in de tabel Lijsten een lijsticoon voor de naam.
        r = await pg.evaluate('''async () => { const wacht = () => new Promise((x) => setTimeout(x, 60)), W = innerWidth, uit = [];
          window.__doen.handelen(window.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'kl001', velden: { naam: 'Tuin' } }], 'kop01'));
          const randen = () => { const k = document.getElementById('keuze'), l = [], rr = [];
            for (const e of k.querySelectorAll('h3, .veld label:not(.vh), .veld input, .veld textarea, .bewerkknoppen .prul')) l.push(Math.round(e.getBoundingClientRect().left));
            for (const e of k.querySelectorAll('.veld input, .veld textarea, .bewerkknoppen .knop, .kruis')) rr.push(Math.round(W - e.getBoundingClientRect().right));
            return l.concat(rr).every((x) => x === 16) ? 'ok' : l.join() + '/' + rr.join(); };
          window.__doen.mapBewerken('kop01'); await wacht(); uit.push(randen()); window.__doen.sluitKeuze();
          window.__doen.toonScherm('mappen'); window.__doen.mapOpenen('kop01'); await wacht();
          const rij = [...document.querySelectorAll('#mapScherm .maprij')].find((x) => x.dataset.id === 'kl001');
          const ic = rij && rij.querySelector('.lijstic svg'), nm = rij && rij.querySelector('.nm');
          uit.push(!!ic && ic.getBoundingClientRect().right < nm.getBoundingClientRect().left);
          lijstBewerken('kl001', 'kop01'); await wacht(); uit.push(randen()); window.__doen.sluitKeuze(); window.__doen.mapSluiten(); window.__doen.toonScherm('doen');
          return uit.join('|'); }''')
        check('vensters onderin: alles op 16 px van de rand (map en lijst); lijsticoon voor de naam in de tabel Lijsten', r == 'ok|true|ok', r)
        # Tabbalk zoals Golf (30 nov): 54 px. Laptopmodus: geen tabbalk, de filters 46 px met het aantal naast het
        # icoon; uit: weer zoals het was.
        r = await pg.evaluate('''async () => { const wacht = () => new Promise((x) => setTimeout(x, 60)), nav = document.querySelector('nav');
          window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); await wacht();
          const tel = Math.round(nav.getBoundingClientRect().height);
          $('swTabbalk').click(); await wacht(); window.__doen.tekenLijsten(); await wacht();
          const f = document.querySelector('#doenFilters .filter'), ic = f.querySelector('svg').getBoundingClientRect(), n = f.querySelector('.n').getBoundingClientRect();
          const lap = [getComputedStyle(nav).display, Math.round(f.getBoundingClientRect().height), n.left > ic.right && Math.abs((n.top + n.bottom) / 2 - (ic.top + ic.bottom) / 2) < 4];
          $('swTabbalk').click(); await wacht(); window.__doen.tekenLijsten(); await wacht();
          const terug = [getComputedStyle(nav).display !== 'none', Math.round(document.querySelector('#doenFilters .filter').getBoundingClientRect().height)];
          return [tel, lap.join(), terug.join()].join('|'); }''')
        check('tabbalk 44 px; Tabbalk uit: geen tabbalk; de filters overal 40 px met het aantal ernaast (2 dec: één versie)', r == '44|none,40,true|true,40', r)
        # De kop onder de titelbalk staat vast (30 nov avond: hij schoof 14 px mee); geen label "Naam" in het bewerkscherm.
        r = await pg.evaluate('''async () => { const wacht = () => new Promise((x) => setTimeout(x, 60)), m = $('midden'), h = document.querySelector('header');
          window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await wacht();
          const naam = !document.querySelector('label[for="actieNaam"]') && $('actieNaam').getAttribute('aria-label') === 'Naam';
          $('actieNotitie').value = 'regel\\n'.repeat(80); $('actieNotitie').dispatchEvent(new Event('input')); await wacht();
          const k = document.querySelector('#actieScherm .wdkop'), a = Math.round(k.getBoundingClientRect().top - h.getBoundingClientRect().bottom);
          m.scrollTop = 40; await wacht(); const b = Math.round(k.getBoundingClientRect().top - h.getBoundingClientRect().bottom); m.scrollTop = 0;
          $('actieNotitie').value = ''; window.__doen.actieDicht(); return [naam, a, b].join(); }''')
        check('kop onder de titelbalk staat vast bij scrollen; geen label Naam', r == 'true,0,0', r)
        # Velden (1 dec): geen label bij Notitie (de knoppen staan in de kop), wel bij Link en Lijst; het link-icoon in het veld.
        r = await pg.evaluate('''async () => { const wacht = () => new Promise((x) => setTimeout(x, 60));
          window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await wacht(); $('lijstVeld').hidden = false;
          const zicht = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
          const lab = [zicht(document.querySelector('label[for="actieNotitie"]')), zicht(document.querySelector('label[for="actieLink"]')), zicht($('lijstLabel'))];
          const ic = $('actieLink').getBoundingClientRect(), svg = $('actieLink').parentNode.querySelector('.vakic svg').getBoundingClientRect();
          const binnen = svg.left > ic.left && svg.right < ic.left + 44 && svg.top > ic.top && svg.bottom < ic.bottom;
          window.__doen.actieDicht(); return [lab.join(), binnen].join('|'); }''')
        check('velden: geen label Notitie, wel Link en Lijst; het link-icoon staat in het veld', r == 'false,true,true|true', r)
        # Wanneer- en herhaalknoppen: het onderschrift onder het icoon, op de laptop rechts ervan (compact bestaat niet meer).
        r = await pg.evaluate('''async () => { const wacht = () => new Promise((x) => setTimeout(x, 60));
          const meet = () => { const b = document.querySelector('#wanneerSoort button[aria-label="Dag"]'), ic = b.querySelector('svg').getBoundingClientRect(), t = b.querySelector('span');
            const z = t.getClientRects().length > 0; return [z ? (t.getBoundingClientRect().left >= ic.right ? 'rechts' : 'onder') : 'weg', Math.round(b.getBoundingClientRect().height)].join(' '); };
          window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await wacht(); const a = meet(); window.__doen.actieDicht();
          $('swNaast').click(); window.__doen.actieOpenen('ac1'); await wacht(); const l = meet(); window.__doen.actieDicht();
          $('swCompact').click(); window.__doen.actieOpenen('ac1'); await wacht(); const nc = meet(); window.__doen.actieDicht(); $('swCompact').click(); $('swNaast').click();
          $('swCompact').click(); window.__doen.actieOpenen('ac1'); await wacht(); const c = meet(); window.__doen.actieDicht(); $('swCompact').click();
          return [a, l, c, nc].join('|'); }''')
        check('wanneer-knoppen: gewoon het onderschrift onder het icoon, Bijschrift naast het icoon rechts ervan, Knoppen zonder bijschrift alleen het icoon (44 px), ook als naast aan staat', r == 'onder 54|rechts 44|weg 44|weg 44', r)
        # Ruimte en kleur (1 dec): 12 px tussen de velden, 6 px binnen een groep; herhaalknoppen en Herhalen blauwgrijs.
        r = await pg.evaluate('''async () => { const wacht = () => new Promise((x) => setTimeout(x, 60));
          window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'rh001', velden: { naam: 'Ruimte', datum: window.__doen.datumTekst(new Date()), herhaal: 'week', notitie: 'x' } }]); window.__doen.afgeleid();
          window.__doen.toonScherm('doen'); window.__doen.actieOpenen('rh001'); await wacht();
          const q = (s) => document.querySelector(s).getBoundingClientRect();
          const rij = ['#actieNaam', '#notitieVeld .metic', '#wanneerBlader', '#wanneerSoort', '#herhaalUitleg', '#herhaalSoort', '#herhaalWijze', '#actieLink'].map(q);
          const gaten = rij.slice(1).map((r, i) => Math.round(r.top - rij[i].bottom));
          const hk = document.querySelector('#herhaalSoort button[aria-checked="true"]'), hu = document.querySelector('#herhaalSoort button[aria-checked="false"]');
          const kl = [getComputedStyle(hk).backgroundColor, getComputedStyle(hu).backgroundColor, getComputedStyle($('herhaalAan')).backgroundColor, $('herhaalAan').textContent];
          window.__doen.actieDicht(); window.__doen.handelen([{ actie: 'weg', soort: 'item', id: 'rh001' }]); return gaten.join() + '|' + kl.join(); }''')
        check('ruimte 12 px tussen velden, ook boven de rij Dag/Wk/Mnd (16 dec); eronder 8 px tot de herhaaluitleg; 6 px tussen toelichting, herhaalknoppen en Vast schema / Na afronden; herhaalknoppen en Herh. (aan) blauwgrijs, Herh. uit zonder vlak (4 dec)', r == '12,12,12,8,6,6,12|rgb(91, 108, 143),rgba(0, 0, 0, 0),rgb(91, 108, 143),Herh.', r)
        # Knoppen onderin (1 dec): hooguit zo hoog als de zoekbalk (48 px) in de onderbalk, de melding en de panelen; 8 px
        # boven en onder in de onderbalk; op de laptop de onderbalk 640 px breed in het midden.
        r = await pg.evaluate('''async () => { const wacht = () => new Promise((x) => setTimeout(x, 60)), h = (e) => Math.round(e.getBoundingClientRect().height);
          window.__doen.toonScherm('doen'); await wacht(); const zb = h(document.querySelector('#balk-doen .invoerbalk')), ob = getComputedStyle($('balk-doen'));
          ongedaanMelding([{ vet: 'X' }, ' verwijderd.'], []); await wacht(); const mk = [...document.querySelectorAll('.melding .knoppen button')].map(h);
          for (const m of document.querySelectorAll('.melding')) m.remove();
          window.__doen.actieOpenen('ac1'); await wacht(); const bk = [h($('actieWeg')), h($('actieOpslaan'))]; window.__doen.actieDicht();
          bevestigPaneel({ titel: 'Test?', opJa: () => {} }); await wacht(); const pk = [...document.querySelectorAll('#keuze .bewerkknoppen button')].map(h); window.__doen.sluitKeuze();
          return [zb, ob.paddingTop, ob.paddingBottom, mk.every((x) => x <= zb) && mk.length > 0, bk.every((x) => x <= zb), pk.every((x) => x <= zb) && pk.length > 0].join(); }''')
        check('knoppen onderin, in de melding en in panelen hooguit 48 px (de zoekbalk); onderbalk 8 px boven en onder', r == '48,8px,8px,true,true,true', r)
        # Melding boven een gescrolde lijst (10 dec): de lijst begint 8 px onder de melding, niet strak eronder (het leek alsof hij erover lag).
        r = await pg.evaluate('''async () => { const w = (ms) => new Promise((x) => setTimeout(x, ms || 80)); const D = window.__doen; const hs = [];
          for (let i = 0; i < 40; i++) hs.push({ actie: 'nieuw', soort: 'item', id: 'mo' + String(100 + i), velden: { naam: 'Meldruimte ' + i } }); D.handelen(hs); D.toonScherm('doen'); D.lijstenStand.filter = 'alles'; D.tekenLijsten(); await w();
          const m = document.getElementById('midden'); m.scrollTop = 300; await w(); const id = ongedaanMelding([{ vet: 'Proef' }, ' verwijderd.'], []); await w(150);
          const r = document.getElementById(id).getBoundingClientRect(), mr = m.getBoundingClientRect(), uit = Math.round(mr.top - r.bottom) + '|' + (m.scrollTop >= 300);
          meldingWeg(id); D.handelen(hs.map((h) => ({ actie: 'weg', soort: 'item', id: h.id }))); await w(); m.scrollTop = 0; return uit; }''')
        check('ongedaan-melding boven een gescrolde lijst: 8 px ruimte eronder, de lijst blijft waar hij was (10 dec)', r == '8|true', r)
        # Zoom (10 dec): bij een gebroken zoomstand breekt de datum achter het icoon niet af ("za 12" / "dec").
        zr = []
        for z in [0.3333334, 0.9, 0.8]:
            zctx = await b.new_context(viewport={'width': 1280, 'height': 800}); zp = await zctx.new_page()
            await zp.add_init_script(KORT); await zp.goto(BASIS + 'doen.html'); await zp.wait_for_timeout(500); await zp.evaluate(DATA); await stil(zp, 100)
            zr.append(await zp.evaluate('''async (z) => { document.documentElement.style.zoom = z; const w = () => new Promise((x) => setTimeout(x, 80)); const D = window.__doen; D.handelen([{ actie: 'nieuw', soort: 'map', id: 'cz001', velden: { naam: 'Zoom' } }]); const m = D.leegModel(); m.map = { naam: 'Zoom' }; D.modellen.set('cz001', m); D.kopieen.set('cz001', { formaat: FORMAAT, tekst: '{}', eTag: '', fileId: '', tijd: Date.now(), serverDag: '', scheef: null });
              D.pasToe(m, { actie: 'nieuw', soort: 'lijst', id: 'lz001', velden: { naam: 'Tuin' } }); const v = D.datumTekst(new Date());
              for (let i = 2; i < 40; i++) D.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iz' + String(i).padStart(3, '0'), velden: { naam: 'Dag ' + i, lijst: 'lz001', vast: '1', datum: D.verschuif(v, i, 'dag') } });
              gekozen = 'cz001'; D.afgeleid(); D.toonScherm('doen'); D.lijstenStand.filter = 'alles'; D.tekenLijsten(); await w(); for (const b of document.querySelectorAll('.meerb')) b.click(); await w();
              let n = 0, fout = 0;
              for (const p of document.querySelectorAll('#doenLijst .metlijst .wanneer .pasblok')) { n++; const h = p.getBoundingClientRect().height, lh = (parseFloat(getComputedStyle(p).lineHeight) || 20) * z; if (h > lh * 1.5) fout++; }
              return n + '|' + fout; }''', z))
            await zctx.close()
        check('Zoom: de datum achter het icoon breekt niet af bij een gebroken zoomstand (33%, 90%, 80%; 10 dec)', all(x.endswith('|0') and not x.startswith('0|') for x in zr), str(zr))
        lctx3 = await b.new_context(viewport={'width': 1280, 'height': 800}); lp3 = await lctx3.new_page()
        await lp3.add_init_script(KORT); await lp3.goto(BASIS + 'doen.html'); await lp3.wait_for_timeout(600); await lp3.evaluate(DATA); await stil(lp3, 100)
        r = await lp3.evaluate('''async () => { tabbalk = false; window.__doen.weergaveToepassen(); window.__doen.toonScherm('doen'); const i = document.querySelector('#balk-doen .invoerbalk').getBoundingClientRect(), m = $('doenLijst').getBoundingClientRect();
          const zoek = [Math.round(i.left) === Math.round(m.left) && Math.round(i.right) === Math.round(m.right), getComputedStyle($('balk-doen')).backgroundColor, getComputedStyle($('balk-doen'), '::before').content];
          window.__doen.actieOpenen('ac1'); await new Promise((x) => setTimeout(x, 50)); const k = document.querySelector('#balk-actie .bewerkknoppen').getBoundingClientRect(), v = $('actieNaam').getBoundingClientRect();
          const res = zoek.concat([getComputedStyle($('balk-actie')).backgroundColor, Math.round(k.left) === Math.round(v.left) && Math.round(k.right) === Math.round(v.right), Math.round(innerHeight - k.bottom)]); window.__doen.actieDicht(); return res.join(); }''')
        await lctx3.close()
        check('zonder tabbalk (laptop): zoekbalk en knoppen van het bewerkscherm zo breed als de lijsten en velden, zonder wit vlak; 14 px tot de onderrand (1 dec)', r == 'true,rgba(0, 0, 0, 0),none,rgba(0, 0, 0, 0),true,14', r)
        r = await pg.evaluate('''() => { window.__doen.toonScherm('doen'); const b = getComputedStyle($('balk-doen')), a = getComputedStyle($('balk-actie')); return [b.backgroundColor, b.borderTopWidth, b.boxShadow, a.backgroundColor, a.boxShadow].join('|'); }''')
        check('telefoon: geen wit vlak achter de zoekbalk en de knoppen van het bewerkscherm (1 dec)', r == 'rgba(0, 0, 0, 0)|0px|none|rgba(0, 0, 0, 0)|none', r)
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await new Promise((x) => setTimeout(x, 50)); const k = getComputedStyle(document.querySelector('#actieScherm .wdkop'));
          const res = [k.backgroundColor === getComputedStyle(document.body).backgroundColor, k.borderBottomWidth, k.position]; window.__doen.actieDicht(); return res.join(); }''')
        check('bewerkscherm: knoppenbalk bovenin in de kleur van de app, zonder lijn, blijft staan bij scrollen (1 dec)', r == 'true,0px,sticky', r)
        r = await pg.evaluate('''async () => { window.__doen.handelen([{ actie: 'nieuw', soort: 'map', id: 'cm001', velden: { naam: 'Ruim' } }]); const m = window.__doen.leegModel(); m.map = { naam: 'Ruim' }; window.__doen.modellen.set('cm001', m); window.__doen.kopieen.set('cm001', { formaat: FORMAAT, tekst: '{}', eTag: '' });
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'lijst', id: 'lm001', velden: { naam: 'Tuin' } }); window.__doen.afgeleid(); window.__doen.toonScherm('mappen'); window.__doen.mapOpenen('cm001'); await new Promise((x) => setTimeout(x, 50));
          const k = document.querySelector('#mapScherm .wdkop').getBoundingClientRect(), e = document.querySelector('#mapScherm .mapinhoud > *').getBoundingClientRect(); const r = Math.round(e.top - k.bottom); window.__doen.mapSluiten(); window.__doen.toonScherm('doen'); return r; }''')
        check('mapscherm: 12 px tussen de kop en het eerste blok (1 dec)', r == 12, r)
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 50)); window.__doen.toonScherm('mappen'); window.__doen.mapOpenen('cm001'); window.__doen.lijstOpenen('lm001'); await w();
          const k = document.querySelector('#mapScherm .wdkop').getBoundingClientRect(), e = document.querySelector('#mapScherm .mapinhoud > *').getBoundingClientRect(); const g = Math.round(e.top - k.bottom);
          window.__doen.lijstSluiten(); window.__doen.mapSluiten(); await w(); const knop = document.querySelector('#mapLijst .maprij .mapknop'); const bg = knop ? getComputedStyle(knop).backgroundColor : 'geen'; window.__doen.toonScherm('doen'); return g + '|' + bg; }''')
        check('lijstscherm: 4 px onder de kop met twee regels; Mappen: het mapicoon zonder grijs vlak (1 dec)', r == '4|rgba(0, 0, 0, 0)', r)
        # Mapscherm (12 dec): geen notitie meer onder de kop; het eerste blok 20 px onder de knoppen van de kop (8 van de
        # kop en 12 van de inhoud, zoals een map zonder notitie altijd al had); een tik
        # op de naam opent het leesvenster met de notitie.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); window.__doen.handelen([{ actie: 'zet', soort: 'map', id: 'cm001', veld: 'notitie', oud: '', nieuw: 'Een notitie' }]); window.__doen.afgeleid();
          window.__doen.toonScherm('mappen'); window.__doen.mapOpenen('cm001'); await w(); const kn = [...document.querySelectorAll('#mapScherm .wdkop button')].pop().getBoundingClientRect(), e = document.querySelector('#mapScherm .mapinhoud > *').getBoundingClientRect();
          const zonder = !document.querySelector('#mapScherm .kopnotitie') && !/Een notitie/.test(document.getElementById('mapScherm').textContent);
          document.querySelector('#mapScherm .wdkop h2').click(); await w(); const k = document.getElementById('keuze'), lees = !!k && /Een notitie/.test(k.textContent);
          sluitKeuze(); const g = zonder + '|' + Math.round(e.top - kn.bottom) + '|' + lees; window.__doen.mapSluiten(); window.__doen.toonScherm('doen'); return g; }''')
        check('mapscherm: geen notitie onder de kop, het eerste blok 20 px onder de knoppen; de naam opent het leesvenster met de notitie', r == 'true|20|true', r)
        # Zonder lijst in het mapscherm (7 dec): alleen het icoon, zoals op Lijsten.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 50)); const m = window.__doen.modelVan('cm001'); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'im001', velden: { naam: 'Los ding' } }); window.__doen.afgeleid();
          window.__doen.toonScherm('mappen'); window.__doen.mapOpenen('cm001'); await w(); const k = document.querySelector('#mapLos .kopbalk'); const g = k ? (k.querySelector('svg.lijstic') && k.querySelector('.kopnaam').classList.contains('vh') ? 'icoon' : 'tekst') : 'geen';
          window.__doen.mapSluiten(); window.__doen.toonScherm('doen'); return g; }''')
        check('mapscherm: zonder lijst alleen het gestippelde icoon, de naam voor de schermlezer (7 dec; was 8 px tot de tekst)', r == 'icoon', r)
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 50)), achter = getComputedStyle(document.body).backgroundColor, uit = [];
          const kop = (s) => { const k = getComputedStyle(document.querySelector(s + ' .wdkop')); return (k.backgroundColor === achter) + '/' + k.borderBottomWidth; };
          window.__doen.handelen([{ actie: 'nieuw', soort: 'map', id: 'ck001', velden: { naam: 'Kop', notitie: 'Een notitie' } }]); const m = window.__doen.leegModel(); m.map = { naam: 'Kop' }; window.__doen.modellen.set('ck001', m); window.__doen.kopieen.set('ck001', { formaat: FORMAAT, tekst: '{}', eTag: '' });
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'lijst', id: 'lk001', velden: { naam: 'Tuin' } }); window.__doen.afgeleid(); window.__doen.toonScherm('mappen'); window.__doen.mapOpenen('ck001'); await w();
          uit.push(kop('#mapScherm')); window.__doen.lijstOpenen('lk001'); await w(); uit.push(kop('#mapScherm')); window.__doen.lijstSluiten(); window.__doen.mapSluiten();
          window.__doen.toonScherm('doen'); window.__doen.gedaanOpenen(); await w(); await window.__alleDagenOpen(); uit.push(kop('#gedaanScherm')); window.__doen.gedaanSluiten(); return uit.join(); }''')
        check('koppen van map, lijst en Archief in de kleur van de app, zonder lijn (1 dec)', r == 'true/0px,true/0px,true/0px', r)
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await new Promise((x) => setTimeout(x, 50)); const p = $('actieWeg'), k = $('actieDicht');
          const res = [getComputedStyle(p).backgroundColor !== getComputedStyle(k).backgroundColor, p.querySelector('svg').getAttribute('stroke')]; window.__doen.actieDicht(); return res.join(); }''')
        check('prullenbak: het icoon rood (1 dec); sinds 4 dec een eigen licht rood vlak (niet als de andere knoppen)', r == 'true,#B42318', r)
        # Het blaadje in een regel (2 dec): optisch 1 px rechts en 1,5 px lager dan het midden van het rondje erboven.
        r = await pg.evaluate("""async () => { const m = window.__doen.modellen.get('cv001'); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'ib001', velden: { naam: 'Blad', lijst: 'lv001', soort: 'notitie' } });
          const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); await new Promise((x) => setTimeout(x, 60));
          const c = (e) => { const r = e.getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2]; };
          const rij = document.querySelector('#doenLijst .actierij[data-id="ib001"]'), b = c(rij.querySelector('.blaadje svg')), tk = rij.querySelector('.blaadje').getBoundingClientRect();
          const uit = [(b[0] - (tk.left + tk.right) / 2).toFixed(1), (b[1] - (tk.top + tk.bottom) / 2).toFixed(1)].join();
          window.__doen.pasToe(m, { actie: 'weg', soort: 'item', id: 'ib001' }); gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return uit; }""")
        check('blaadje in de regel: 1 px rechts, 1,5 px lager dan het midden van zijn vak', r == '1.0,1.5', r)
        # Selecteren in Lijsten (UI-review 16 dec): ook het blaadje wijkt voor het hokje, de namen op één lijn.
        r = await pg.evaluate("""async () => { const m = window.__doen.modellen.get('cv001'); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'ib002', velden: { naam: 'Blad', lijst: 'lv001', soort: 'notitie' } });
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'ib003', velden: { naam: 'Ding', lijst: 'lv001' } });
          const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten();
          lijstenKiesStart(); await new Promise((x) => setTimeout(x, 80));
          const nm = (id) => document.querySelector('#doenLijst .actierij[data-id="' + id + '"] .nm').getBoundingClientRect().left, bl = document.querySelector('#doenLijst .actierij[data-id="ib002"] .blaadje');
          const uit = [Math.round(nm('ib002') - nm('ib003')), getComputedStyle(bl).display].join();
          lijstenKiesStop(); window.__doen.pasToe(m, { actie: 'weg', soort: 'item', id: 'ib002' }); window.__doen.pasToe(m, { actie: 'weg', soort: 'item', id: 'ib003' }); gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return uit; }""")
        check('selecteren in Lijsten: geen blaadje naast het hokje, de naam van een notitie op één lijn met die van een actie', r == '0,none', r)
        # Instellingen › Menu's (UI-review 16 dec): de kopjes zoals in Vegen, de regels direct eronder.
        r = await pg.evaluate("""async () => { const oud = new Set(instOpen); toonScherm('instellingen'); instOpen = new Set(instBlokken().map((b) => b.dataset.klap)); instKlappen(); await new Promise((x) => setTimeout(x, 300));
          const af = (k) => Math.round(k.nextElementSibling.getBoundingClientRect().top - k.querySelector('.label2').getBoundingClientRect().bottom);
          const uit = [af($('menuLijstenLabel').parentElement), af($('menuGedaanLijst').previousElementSibling), af(document.querySelector('#vegenKaart .vegenkop'))].join();
          instOpen = oud; instKlappen(); toonScherm('doen'); return uit; }""")
        check("Instellingen › Menu's: onder een kopje direct de regels, zoals in Vegen", r == '0,0,0', r)
        # Map? en Lijst? (2 dec): grijs en schuin in de blokkop; schuin in de titelbalk.
        r = await pg.evaluate("""async () => { const m = window.__doen.modellen.get('cv001'); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iz001', velden: { naam: 'Los iets' } });
          const oud = gekozen; gekozen = 'cv001'; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); await new Promise((x) => setTimeout(x, 60));
          const kop = document.querySelector('#doenLijst .kopbalk.zonderlijst .lnm'), cs = kop && getComputedStyle(kop);
          const uit = [kop && kop.classList.contains('vh') && kop.textContent.trim(), !!document.querySelector('#doenLijst .kopbalk.zonderlijst svg[stroke-dasharray]')];
          gekozen = ''; window.__doen.afgeleid(); kopTekenen(); uit.push(!!$('kopNaam').querySelector('svg[stroke-dasharray]'), ($('kopNaam').querySelector('.vh') || {}).textContent);
          window.__doen.pasToe(m, { actie: 'weg', soort: 'item', id: 'iz001' }); gekozen = oud; window.__doen.afgeleid(); kopTekenen(); window.__doen.tekenLijsten(); return uit.join('|'); }""")
        check('zonder lijst en zonder map (7 dec): alleen het icoon met stippellijn in de blokkop en de titelbalk, de naam voor de schermlezer', r == 'Zonder lijst|true|true|Zonder map', r)
        # Gedaan: de filterbalk en de selectiebalk op de randen van de kaarten eronder, zoals de filters op Lijsten; het
        # hokje in een kop recht boven de hokjes in de regels.
        r = await pg.evaluate("""async () => { const w = () => new Promise((x) => setTimeout(x, 120)); window.__doen.toonScherm('doen'); window.__doen.gedaanOpenen(); await w();
          const b = (s) => document.querySelector('#gedaanScherm ' + s).getBoundingClientRect(), k = b('.gedaanlijst .klapkop'), uit = [];
          uit.push(Math.round(b('.gedaanalles').left - k.left), Math.round(k.right - b('.gedaankiesknop').right));
          gedaanKiesStart(); await w();
          uit.push(Math.round(b('.selstop svg').left - k.left), Math.round(k.right - b('.selmeer svg').right), Math.round(b('.kopkies svg').left - b('.selhok svg').left));
          gedaanKiesStop(); window.__doen.gedaanSluiten(); return uit.join(); }""")
        check('Gedaan: het doosje en het hokje, het kruisje en Meer op de randen van de kaarten; kop- en regelhokje recht onder elkaar', r == '0,0,0,0,0', r)
        # Gedaan (review punt 2): in een week, maand of jaar staat de dag naast de naam; een lange naam kapt af en loopt
        # nooit over de datum, ook niet in de selectiestand.
        r = await pg.evaluate("""async () => { const w = (n) => new Promise((x) => setTimeout(x, n || 120)); const d = new Date(); d.setDate(d.getDate() - 40);
          const tijd = datumTekst(d) + 'T09:00', id = 'hlg01';
          handelen(metDoel([{ actie: 'archief', soort: 'archief', id, naam: 'Een heel lange naam die nooit op één regel past bij de datum', tijd }], gekozen)); window.__doen.toonScherm('doen'); window.__doen.gedaanOpenen(); await w(); await window.__alleDagenOpen(); await w();
          const meet = () => { const r = document.querySelector('#gedaanScherm .gedaanrij[data-id="' + id + '"]'); if (!r) return 'geen regel'; const n = r.querySelector('.nm').getBoundingClientRect(), t = r.querySelector('.wdat').getBoundingClientRect(), b = r.getBoundingClientRect(); return [n.right <= t.left, Math.abs(t.right - (b.right - 14)) <= 2, Math.abs(n.bottom - t.bottom) <= 4].join('/'); };
          const a = meet(); gedaanKiesStart(); await w(); const k = meet(); gedaanKiesStop(); window.__doen.gedaanSluiten();
          handelen(metDoel([{ actie: 'weg', soort: 'archief', id }], gekozen)); return a + ',' + k; }""")
        check('Gedaan: in een week, maand of jaar de dag naast de naam; een lange naam kapt af en loopt niet over de datum; de datum op de rand, met de naam op één regel (zelfde onderkant), ook bij selecteren', r == 'true/true/true,true/true/true', r)
        # Drie niveaus in lijstjes (17 dec): het bolletje van niveau 2 staat onder de tekst van niveau 1, niveau 3 onder die van 2.
        r = await pg.evaluate("""() => { const d = document.createElement('div'); d.className = 'notitie'; d.style.cssText = 'position:absolute;left:0;top:0;width:320px'; const e = document.createElement('span'); e.className = 'ntekst'; d.appendChild(e); document.body.appendChild(d);
          notitieTekstIn(e, '- een\\n  - twee\\n    - drie', true); const ks = [...e.querySelectorAll('.nbol')], x = (k, s) => k.querySelector(s).getBoundingClientRect().left;
          const u = [Math.abs(x(ks[1], '.nr') - x(ks[0], '.nr + span')) <= 1.5, Math.abs(x(ks[2], '.nr') - x(ks[1], '.nr + span')) <= 1.5, ks.map((k) => k.querySelector('.nr').textContent.trim()).join('')]; d.remove(); return u.join(); }""")
        check('lijstjes op niveau 2 en 3: het bolletje onder de tekst van het niveau erboven; • ◦ ▪', r == 'true,true,\u2022\u25E6\u25AA', r)
        # Zoeken (17 dec): het gevonden stuk geel gemarkeerd; in donker donkergeel met de lichte tekst (niet de oplichtkleur).
        r = await pg.evaluate("""async () => { const m = document.createElement('mark'); m.textContent = 'x'; document.body.appendChild(m); const u = [];
          for (const dk of [false, true]) { donkerZetten({ stand: dk ? 'aan' : 'uit' }); await new Promise((x) => setTimeout(x, 100)); u.push(getComputedStyle(m).backgroundColor + (dk ? ' ' + (getComputedStyle(m).color === getComputedStyle(document.body).color ? 'tekstkleur' : getComputedStyle(m).color) : '')); }
          donkerZetten({ stand: 'uit' }); m.remove(); return u.join(' | '); }""")
        check('zoeken: markering geel (licht); in donker donkergeel met de gewone lichte tekst, overal gelijk, ook in het naamveld (17 dec avond)', r == 'rgb(255, 229, 138) | rgb(107, 90, 30) tekstkleur', r)
        # Gedaan in de titelbalk (17 dec): op Lijsten een dichte doos, in Gedaan een open doos, geen achtergrond.
        r = await pg.evaluate("""async () => { const oud = titelGedaan, w = () => new Promise((x) => setTimeout(x, 100)); titelGedaan = true; window.__doen.weergaveToepassen();
          const ka = document.getElementById('kopGedaan'), d = () => [getComputedStyle(ka.querySelector('.doos-dicht')).display, getComputedStyle(ka.querySelector('.doos-open')).display].join();
          window.__doen.toonScherm('doen'); await w(); const a = d(); window.__doen.toonScherm('gedaan'); await w(); const b = d() + ' ' + getComputedStyle(ka).backgroundColor;
          window.__doen.toonScherm('doen'); titelGedaan = oud; window.__doen.weergaveToepassen(); await w(); return a + ' | ' + b; }""")
        check('Gedaan in de titelbalk: dichte doos op Lijsten, open doos in Gedaan, geen achtergrond', r == 'block,none | none,block rgba(0, 0, 0, 0)', r)
        # Lege regel tussen twee lijstjes (17 dec, gemeld): in de leesstand verdween hij (leeg blok, 0 px). Nu één regel
        # hoog; twee lege regels twee regels.
        r = await pg.evaluate("""() => { const maak = (t) => { const d = document.createElement('div'); d.className = 'notitie'; d.style.cssText = 'position:absolute;left:0;top:0;width:300px';
            const e = document.createElement('span'); e.className = 'ntekst'; d.appendChild(e); document.body.appendChild(d); notitieTekstIn(e, t, true); return d; };
          const gat = (t) => { const d = maak(t), v = d.querySelectorAll('.nvink'), lh = parseFloat(getComputedStyle(v[0]).lineHeight) || v[0].getBoundingClientRect().height;
            const g = v[2].getBoundingClientRect().top - v[1].getBoundingClientRect().bottom; d.remove(); return Math.round(g / lh); };
          return [gat('[ ] a\\n[ ] b\\n[ ] c'), gat('[ ] a\\n[ ] b\\n\\n[ ] c'), gat('[ ] a\\n[ ] b\\n\\n\\n[ ] c')].join(); }""")
        check('lege regel tussen lijstjes: 0, 1 en 2 regels ruimte voor 0, 1 en 2 lege regels', r == '0,1,2', r)
        # Klik midden in een lange notitie in de leesstand (16 dec): de pagina sprong naar het eind (de cursor stond bij de
        # focus nog achteraan). Nu staat de cursor op de aangeklikte regel, op de hoogte van de klik.
        await pg.set_viewport_size({'width': 360, 'height': 740}); await pg.wait_for_timeout(200)
        await pg.evaluate("""async () => { window.__oudLezen = notitieLezen; notitieLezen = true; window.__doen.toonScherm('doen');
          const tekst = Array.from({ length: 80 }, (_, i) => 'gewone regel met wat tekst ' + i).join('\\n');
          window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'sp001', velden: { naam: 'Groot', notitie: tekst } }]); window.__doen.afgeleid();
          window.__doen.actieOpenen('sp001'); await new Promise((x) => setTimeout(x, 300));
          const l = document.querySelector('#actieScherm .notlees'), s = scrollOuder(l); s.scrollTop += l.getBoundingClientRect().top + 900 - innerHeight / 2; }""")
        await pg.wait_for_timeout(200)
        xy = await pg.evaluate("(() => { const r = document.querySelector('#actieScherm .notlees').getBoundingClientRect(); return [r.left + 40, Math.round(innerHeight / 2)]; })()")
        await pg.mouse.click(xy[0], xy[1]); await pg.wait_for_timeout(300)
        r = await pg.evaluate("""() => { const v = document.getElementById('actieNotitie'), uit = [document.activeElement === v, v.selectionStart > 200 && v.selectionStart < v.value.length - 200, Math.abs(cursorOnder(v) - 11 - innerHeight / 2) < 24];
          v.blur(); window.__doen.actieDicht(); window.__doen.handelen([{ actie: 'weg', soort: 'item', id: 'sp001' }]); notitieLezen = window.__oudLezen; return uit.join(); }""")
        check('klik midden in een lange notitie (leesstand): de cursor op de aangeklikte regel, die blijft waar je klikte (geen sprong)', r == 'true,true,true', r)
        # Typen in een lange notitie (2 dec): het vak groeit mee en de regel waar je typt blijft boven het toetsenbord
        # (lage viewport = toetsenbord open), ook onderaan gescrold en midden in de tekst. Een notitie: weinig onder het vak.
        await pg.set_viewport_size({'width': 360, 'height': 420}); await pg.wait_for_timeout(300)
        await pg.evaluate("() => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); if (window.__doen.bewerkStand.soort !== 'notitie') actieOmzetten(); }"); await pg.wait_for_timeout(150)
        await pg.click('#notitieVeld'); await pg.keyboard.press('Control+A'); await pg.keyboard.press('Delete')
        zicht = []
        caret = """() => { const v = $('actieNotitie'), m = $('midden').getBoundingClientRect(), cs = getComputedStyle(v), d = document.createElement('div');
          for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'paddingTop', 'paddingLeft', 'paddingRight', 'borderTopWidth', 'boxSizing']) d.style[k] = cs[k];
          d.style.width = v.offsetWidth + 'px'; d.style.whiteSpace = 'pre-wrap'; d.style.overflowWrap = 'break-word'; d.style.position = 'absolute'; d.style.visibility = 'hidden';
          d.textContent = v.value.slice(0, v.selectionEnd) + '|'; document.body.appendChild(d); const y = v.getBoundingClientRect().top + d.offsetHeight - parseFloat(cs.paddingBottom || 0); d.remove();
          return Math.round(m.bottom - y); }"""
        for i in range(14):
            await pg.keyboard.type('regel ' + str(i)); await pg.keyboard.press('Enter'); await stil(pg, 40)
            zicht.append(await pg.evaluate(caret))
        await pg.evaluate("() => { const v = $('actieNotitie'), m = $('midden'); v.selectionStart = v.selectionEnd = v.value.indexOf('regel 9'); m.scrollTop = m.scrollHeight; }")
        for i in range(3):
            await pg.keyboard.type('onder ' + str(i)); await pg.keyboard.press('Enter'); await stil(pg, 40)
            zicht.append(await pg.evaluate(caret))
        await pg.evaluate("() => { const v = $('actieNotitie'); v.selectionStart = v.selectionEnd = v.value.indexOf('regel 7'); $('midden').scrollTop = 0; }")
        for i in range(3):
            await pg.keyboard.type('extra ' + str(i)); await pg.keyboard.press('Enter'); await stil(pg, 40)
            zicht.append(await pg.evaluate(caret))
        check('typen in een lange notitie: de regel met de cursor blijft 16 px boven de onderrand, ook onderaan gescrold en midden in de tekst', min(zicht) >= 16, zicht)
        await pg.evaluate("() => { window.__doen.bewerkStand.notitie = ''; window.__doen.actieDicht(); }")
        await pg.set_viewport_size({'width': 360, 'height': 700}); await pg.wait_for_timeout(300)
        # Archief (2 dec): een lange notitie op één regel.
        r = await pg.evaluate('''async () => { window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'ar901', velden: { naam: 'Archiefnotitie', notitie: 'Een heel lange notitie die op een telefoon nooit op één regel past, want hij gaat maar door en door #tag', klaar: window.__doen.tijdstipTekst(new Date()) } }]);
          window.__doen.afgeleid(); ((l) => handelen(l.flatMap((a) => { const r = itemVan(a), m = modelVan(a.b || ''); return [Object.assign({ actie: 'archief', soort: 'archief', b: a.b, id: archiefId(r.id) }, archiefVelden(m, r)), { actie: 'weg', soort: 'item', b: a.b, id: a.id }]; })))(window.__doen.acties.filter((a) => a.id === 'ar901')); window.__doen.gedaanOpenen(); await window.__alleDagenOpen(); await new Promise((x) => setTimeout(x, 80));
          const rij = [...document.querySelectorAll('#gedaanScherm .gedaanrij')].find((x) => x.querySelector('.nm').textContent === 'Archiefnotitie');
          const n = rij && rij.querySelector('.notitie'); const h = n ? Math.round(n.getBoundingClientRect().height) : -1; window.__doen.gedaanSluiten && window.__doen.gedaanSluiten(); window.__doen.toonScherm('doen'); return h; }''')
        check('Archief: een lange notitie op één regel (2 dec)', 18 <= r <= 28, r)
        # Leesvenster bij een lange notitie (2 dec): tot 8 px onder de titelbalk; de lijn onder de naam staat er altijd (6 dec, zoals Thuis).
        r = await pg.evaluate('''async () => { const t = Array.from({ length: 60 }, (_, i) => 'regel ' + i + ' met wat tekst erbij').join('\\n');
          window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'lv901', velden: { naam: 'Lange notitie', notitie: t } }]); window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.tekenLijsten();
          window.__doen.actieLezen(window.__doen.zoekItem('lv901')); await new Promise((x) => setTimeout(x, 80));
          const p = document.querySelector('#keuze .paneel'), h = document.querySelector('header'), n = document.querySelector('#keuze .leesnaam'), v = document.querySelector('#keuze .notitievol');
          const boven = Math.round(p.getBoundingClientRect().top - h.getBoundingClientRect().bottom), voor = getComputedStyle(n).boxShadow;
          v.scrollTop = 200; v.dispatchEvent(new Event('scroll')); await new Promise((x) => setTimeout(x, 30));
          const na = getComputedStyle(n).boxShadow; v.scrollTop = 0; v.dispatchEvent(new Event('scroll')); await new Promise((x) => setTimeout(x, 30));
          const terug = getComputedStyle(n).boxShadow; window.__doen.sluitKeuze(); return [boven, voor !== 'none', na !== 'none', terug !== 'none'].join(); }''')
        check('leesvenster, lange notitie: tot 8 px onder de titelbalk; lijn onder de naam, ook zonder scrollen (6 dec)', r == '8,true,true,true', r)
        # Review 3 dec: focus die de app zelf zet na aanraken (terug naar de mapknop na een paneel) tekent geen rand; met Tab wel.
        await pg.evaluate("() => { window.__doen.toonScherm('mappen'); tekenMappen(); }"); await stil(pg, 100)
        # Aanraken op een plek die niets doet (de kop Huidig); eerder een vaste plek, die sinds 7 dec een map kon raken.
        hx, hy = await pg.evaluate("() => { const r = document.querySelector('#mapLijst .kopbalk h2').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")
        await pg.touchscreen.tap(hx, hy); await stil(pg, 50)
        r = await pg.evaluate('''async () => { const k = document.querySelector('#mapLijst .mapknop'); if (!k) return 'geen knop';
          const w = () => new Promise((x) => setTimeout(x, 30));
          const v = document.getElementById('mapTekst'); v.focus(); await w(); // een invoerveld heeft altijd focus-visible: Chrome geeft dat door
          k.focus(); await w(); const na = getComputedStyle(k).outlineStyle + (k.classList.contains('stilfocus') ? '+stil' : '');
          return na; }''')
        await pg.keyboard.press('Tab'); await pg.keyboard.press('Shift+Tab'); await stil(pg, 50)
        r += '/' + await pg.evaluate('''async () => { const a = document.activeElement; const uit = a && a.classList.contains('mapknop') ? getComputedStyle(a).outlineStyle : 'focus: ' + (a && a.className); a && a.blur(); window.__doen.toonScherm('doen'); return uit; }''')
        check('focus die de app zet na aanraken: stil (geen rand, ook niet als Chrome hem van een invoerveld doorgeeft); na Tab wel (review 3 dec)', r == 'none+stil/solid', r)
        # 3 dec: zonder tabbalk dezelfde zoekbalk als met; het enige verschil is de tabbalk.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); await w();
          const maat = () => { const r = document.querySelector('#balk-doen .invoerbalk').getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.width); };
          const was = tabbalk; tabbalk = true; window.__doen.weergaveToepassen(); await w(); const tel = maat(); tabbalk = false; window.__doen.weergaveToepassen(); await w(); const lap = maat();
          tabbalk = was; window.__doen.weergaveToepassen(); await w(); return tel === lap ? 'gelijk' : tel + ' / ' + lap; }''')
        check('zonder tabbalk: zoekbalk even breed en op dezelfde plek als met (3 dec)', r == 'gelijk', r)
        # Inzoomen aan: knijpen mag ook volgens touch-action (pagina en regels), uit: niet.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 50)); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles';
          if (!document.querySelector('#doenLijst .actierij')) window.__doen.handelen(window.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iz999', velden: { naam: 'Knijpen' } }], window.__doen.gekozen)); // sinds 7 dec staat wat gedaan is niet meer op Lijsten
          window.__doen.tekenLijsten(); await w();
          const rij = document.querySelector('#doenLijst .actierij'), ta = () => getComputedStyle(document.documentElement).touchAction + '|' + (rij ? getComputedStyle(rij).touchAction : '-');
          const was = inzoomen; inzoomen = false; window.__doen.weergaveToepassen(); await w(); const uit = ta(); inzoomen = true; window.__doen.weergaveToepassen(); await w(); const aan = ta();
          inzoomen = was; window.__doen.weergaveToepassen(); return uit + ' / ' + aan; }''')
        check('inzoomen: uit geen knijpen, aan knijpen op de pagina en op de regels', '/' in r and 'pinch' not in r.split(' / ')[0] and all(x in ('manipulation',) or 'pinch-zoom' in x for x in r.split(' / ')[1].split('|')), r)
        # Aanraakscherm: geen tekstselectie op koppen (lang indrukken klapt alles).
        tp = await b.new_page(viewport={'width': 390, 'height': 760}, has_touch=True, is_mobile=True)
        await tp.add_init_script(KORT); await tp.goto(BASIS + 'doen.html'); await tp.wait_for_timeout(600)
        r = await tp.evaluate("() => { const k = document.querySelector('.kopbalk'); return matchMedia('(pointer:coarse)').matches + ',' + (k ? getComputedStyle(k).userSelect || getComputedStyle(k).webkitUserSelect : '-'); }")
        # Vegen op de titelbalk = als de tabbalk (meteen een ander tabblad); op de zoekbalk = als in de lijst (eerst de filters).
        cdpT = await tp.context.new_cdp_session(tp)
        async def veegT(sel, dx):
            x, y = await tp.evaluate("(s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }", sel)
            await cdpT.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
            for i in range(1, 13):
                await cdpT.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx * i / 12, 'y': y}]}); await stil(tp, 16)
            await cdpT.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await tp.wait_for_timeout(250)
        stand = "() => [TABS.find((n) => !document.getElementById('scherm-' + n).hidden), lijstenStand.filter].join()"
        await tp.evaluate("() => { window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); $('balk-doen').hidden = false; $('doenFilters').hidden = false; }"); await stil(tp, 100)  # zonder aanmelding en gegevens verborgen
        await veegT('#balk-doen', -150); z1 = await tp.evaluate(stand)
        await tp.evaluate("() => { window.__doen.lijstenStand.filter = 'alles'; window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); }"); await stil(tp, 100)
        await veegT('header', -150); z2 = await tp.evaluate(stand)
        # 5 dec: met de tabbalk in beeld wisselt vegen over de zoekbalk alleen het filter, rondom; nooit een ander tabblad.
        zst = []
        for begin, dx in (('herhaal', -150), ('alles', 150)):
            await tp.evaluate("(f) => { window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = f; window.__doen.tekenLijsten(); $('balk-doen').hidden = false; $('doenFilters').hidden = false; }", begin); await stil(tp, 100)
            await veegT('#balk-doen', dx); zst.append(await tp.evaluate(stand))
        await tp.evaluate("() => { gedaanOpenen(); toonScherm('gedaan'); $('balk-gedaan').hidden = false; }"); await stil(tp, 150)
        a0 = await tp.evaluate("() => [...document.querySelectorAll('.gedaantijd .gedaanfilter')].findIndex((b) => b.getAttribute('aria-checked') === 'true')")
        await veegT('#balk-gedaan', 150)
        a1 = await tp.evaluate("() => [TABS.find((n) => !document.getElementById('scherm-' + n).hidden), [...document.querySelectorAll('.gedaantijd .gedaanfilter')].findIndex((b) => b.getAttribute('aria-checked') === 'true'), document.querySelectorAll('.gedaantijd .gedaanfilter').length].join()")
        await tp.evaluate("() => { gedaanSluiten(); toonScherm('mappen'); $('balk-mappen').hidden = false; }"); await stil(tp, 100)
        await veegT('#balk-mappen', -150); m1 = await tp.evaluate("() => TABS.find((n) => !document.getElementById('scherm-' + n).hidden)")
        # Zonder tabbalk: zoals in de lijst (voorbij Herhaal naar Archief).
        await tp.evaluate("() => { tabbalk = false; weergaveToepassen(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'ooit'; window.__doen.tekenLijsten(); $('balk-doen').hidden = false; $('doenFilters').hidden = false; }"); await stil(tp, 100)
        await veegT('#balk-doen', -150); zonder = await tp.evaluate(stand)
        await tp.evaluate("() => { tabbalk = true; weergaveToepassen(); window.__doen.toonScherm('doen'); }")
        n_log = int(a1.split(',')[2]) if a1.count(',') == 2 else 0
        check('zoekbalk met tabbalk: alleen de periodes, rondom (Ooit → Alles, Alles → Ooit); Archief rondom langs zijn filters; Mappen niets; zonder tabbalk zoals nu (voorbij Ooit: Archief)',
              zst == ['doen,alles', 'doen,ooit'] and a0 == 0 and a1 == 'gedaan,' + str(n_log - 1) + ',' + str(n_log) and m1 == 'mappen' and zonder.startswith('gedaan'), [zst, a0, a1, m1, zonder])
        await tp.close()
        check('aanraakscherm: koppen niet selecteerbaar', r == 'true,none', r)
        check('vegen op de zoekbalk: eerst het volgende filter (zoals in de lijst); op de titelbalk: meteen het volgende tabblad (Archief, 4 dec)', z1 == 'doen,nu' and z2.startswith('gedaan'), z1 + ' | ' + z2)
        # Knoppen in koppen en het potlood in de titelregel: zonder vlak (de 9 puntjes in de volgordestand wel).
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); await w();
          const a = document.querySelector('.kopbalk :is(.alleskl, .kopicoon)'), uit = [a ? getComputedStyle(a).backgroundColor : 'geen'];
          window.__doen.toonScherm('mappen'); window.__doen.mapOpenen('cv001'); await w(); const pot = document.querySelector('#mapScherm .wdkop .bewerk'); uit.push(pot ? getComputedStyle(pot).backgroundColor : 'geen');
          window.__doen.mapSluiten && window.__doen.mapSluiten(); window.__doen.toonScherm('doen'); return uit.join('|'); }''')
        check('kopknoppen en potlood zonder vlak', r == 'rgba(0, 0, 0, 0)|rgba(0, 0, 0, 0)', r)
        # Knoppen zonder vlak, velden met rand (vast sinds 4 dec, de schakelaars zijn weg): icoonknoppen en notitieknoppen zonder vlak,
        # keuzeknoppen alleen de gekozen; velden in het bewerkscherm en in Instellingen met rand.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)), bg = (e) => e ? getComputedStyle(e).backgroundColor : 'geen', rand = (e) => e ? getComputedStyle(e).borderTopColor : 'geen';
          const meet = async () => { const id = 'vw001'; if (!window.__doen.acties.some((a) => a.id === id)) { window.__doen.handelen([{ actie: 'nieuw', soort: 'item', id, velden: { naam: 'Vlakproef', datum: window.__doen.datumTekst(new Date()) } }]); await w(); } window.__doen.actieOpenen(id); await w();
            const k = document.getElementById('actieDicht'), nk = document.querySelectorAll('#actieScherm .notknop'), s = [...document.querySelectorAll('#wanneerSoort button')], g = s.find((x) => x.getAttribute('aria-checked') === 'true') || s[0], n = s.filter((x) => x !== g).map(bg).find((x) => x !== 'rgba(0, 0, 0, 0)') || 'rgba(0, 0, 0, 0)';
            const u = [bg(k), nk.length === 4 && [...nk].every((x) => bg(x) === 'rgba(0, 0, 0, 0)'), bg(g) !== 'rgba(0, 0, 0, 0)', n, rand(document.getElementById('actieNaam'))]; document.getElementById('actieDicht').click(); await w();
            u.push(rand(document.getElementById('archiefBewaren'))); return u.join('|'); };
          return await meet(); }''')
        check('knoppen zonder vlak (ook de notitieknoppen), alleen de gekozen keuze met vlak; velden met rand', r == 'rgba(0, 0, 0, 0)|true|true|rgba(0, 0, 0, 0)|rgb(199, 208, 218)|rgb(199, 208, 218)', r)
        # Ook het kruisje en de merkknoppen in een paneel (zoals Archief bewerken en het leesvenster) volgen "Knoppen zonder vlak";
        # "Filters zonder vlak" (3 dec): alleen het gekozen filter met vlak.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)), bg = (e) => e ? getComputedStyle(e).backgroundColor : 'geen', T = 'rgba(0, 0, 0, 0)';
          const meet = async () => { const n = window.__doen.notities[0] || window.__doen.acties.find((a) => !a.klaar); window.__doen.actieLezen(n); await w(); const k = document.querySelector('#keuze .kruis'), m = document.querySelector('#keuze .kop .lstekst');
            const u = [bg(k) === T, bg(m) === T]; window.__doen.sluitKeuze(); await w(); window.__doen.toonScherm('doen'); window.__doen.lijstenStand.filter = 'alles'; window.__doen.tekenLijsten(); await w();
            const f = [...document.querySelectorAll('#doenFilters .filter')]; u.push(bg(f.find((x) => x.getAttribute('aria-pressed') === 'true')) !== T, f.filter((x) => x.getAttribute('aria-pressed') === 'false').every((x) => bg(x) === T)); return u.join(); };
          return await meet(); }''')
        check('paneelknoppen zonder vlak; filters: alleen het gekozen filter met vlak', r == 'true,true,true,true', r)
        # Alle schermen nagelopen (3 dec): ook ingedrukte ster/punaise zonder vlak (het icoon toont de stand), de ingedrukte volgordeknop
        # houdt zijn vlak; in Instellingen het standaardfilter als de filters.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)), T = 'rgba(0, 0, 0, 0)', bg = (e) => e ? getComputedStyle(e).backgroundColor : 'geen';
          const u = [];
          const n = window.__doen.acties.find((a) => !a.klaar && a.soort !== 'notitie'); window.__doen.actieOpenen(n.id); await w(); const m = document.querySelector('#actieScherm .wdkop .merk-vast'); // 4 dec: in de kop van het bewerkscherm
          m.setAttribute('aria-pressed', 'true'); u.push(bg(m) === T); window.__doen.actieDicht(); await w();
          const v = document.createElement('button'); v.className = 'icoonknop volgorde'; v.setAttribute('aria-pressed', 'true'); const kb = document.querySelector('.kopbalk'); kb.appendChild(v); u.push(bg(v) !== T); v.remove();
          window.__doen.toonScherm('doen'); await w(); sorteerKnop(); await w(); u.push(bg(document.getElementById('sorteren')) === T); // 7 dec: een wisselknop, geen open stand
          window.__doen.toonScherm('instellingen'); await w(); const dk = [...document.querySelectorAll('.doenkeuze')]; u.push(dk.filter((x) => x.getAttribute('aria-checked') === 'false').every((x) => bg(x) === T) && dk.some((x) => x.getAttribute('aria-checked') === 'true' && bg(x) !== T));
          window.__doen.toonScherm('doen'); return u.join(); }''')
        check('ingedrukte merkknop zonder vlak, volgordeknop met vlak, sorteerknop (wisselknop, 7 dec) zonder vlak, standaardfilter in Instellingen als de filters', r == 'true,true,true,true', r)
        # Pop-ups licht grijs, zoals het bewerkscherm (4 dec); hun velden met rand.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)); const m = window.__doen.mapLijst()[0]; if (!m) return 'geen map'; window.__doen.mapBewerken(m.id); await w();
          const p = document.querySelector('#keuze .paneel'), v = document.getElementById('mapNaam'), u = [getComputedStyle(p).backgroundColor, getComputedStyle(v).borderTopColor];
          window.__doen.sluitKeuze(); await w(); return u.join('|'); }''')
        check('pop-ups grijs, hun velden met rand', r == 'rgb(243, 245, 248)|rgb(199, 208, 218)', r)
        # Tekens achter een naam (4 dec; 6 dec 10 px zoals Thuis): link, Nieuw en ster allemaal 10 px na de naam (tot de tekening).
        r = await pg.evaluate('''() => { window.__doen.toonScherm('doen'); const box = document.getElementById('doenLijst'), vandaag = window.__doen.datumTekst(new Date());
          const eind = (nm) => { const g = document.createRange(); g.selectNodeContents(nm); return [...g.getClientRects()].pop().right; };
          const links = (el) => Math.min(...[...el.querySelectorAll('path, polygon')].map((x) => x.getBoundingClientRect().left));
          const a = actieRij({ id: 'zz1', naam: 'Proef', open: true, inbox: true, datum: '', notitie: '', rec: {} }, vandaag, '', false);
          const l = actieRij({ id: 'zz2', naam: 'Proef', open: true, link: 'https://example.org', datum: '', notitie: '', rec: {} }, vandaag, '', false);
          const kop = document.createElement('div'); const sp = document.createElement('span'); sp.textContent = 'Proef'; kop.appendChild(sp); blokMerk(kop, 'fav'); box.prepend(a, l, kop);
          const u = [links(a.querySelector('.innieuw')) - eind(a.querySelector('.nm')), links(l.querySelector('.heeftlink')) - eind(l.querySelector('.nm')), links(kop.querySelector('.blokmerk')) - eind(sp)].map(Math.round);
          a.remove(); l.remove(); kop.remove(); return u.join('|'); }''')
        check('Nieuw-teken, link en ster: 10 px na de naam (zoals Thuis)', r == '10|10|10', r)
        # De schakelaars zijn weg (4 dec): velden in Instellingen wit met rand; het bewerkscherm licht grijs met witte velden.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)), c = (e) => getComputedStyle(e); window.__doen.toonScherm('instellingen'); const v = document.getElementById('archiefBewaren');
          const u = [c(v).backgroundColor, c(v).borderTopColor, typeof randloos, typeof vlakloos, typeof filterloos]; window.__doen.toonScherm('doen'); const id = window.__doen.acties.find((a) => !a.klaar).id; window.__doen.actieOpenen(id); await w();
          u.push(c(document.body).backgroundColor, c(document.getElementById('actieNaam')).backgroundColor); document.getElementById('actieDicht').click(); await w(); return u.join('|'); }''')
        check('geen schakelaars meer: velden wit met rand, bewerkscherm grijs', r == 'rgb(255, 255, 255)|rgb(199, 208, 218)|undefined|undefined|undefined|rgb(243, 245, 248)|rgb(255, 255, 255)', r)
        # De knoppen naast Opslaan (4 dec): een lijn zoals in Instellingen, 48 px zoals Opslaan; prullenbak rood, Opnieuw blauwgrijs.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)), c = (e) => getComputedStyle(e); const id = window.__doen.acties.find((a) => !a.klaar).id; window.__doen.actieOpenen(id); await w();
          const p = document.getElementById('actieWeg'), u = [c(p).backgroundColor + ' ' + c(p).borderTopWidth + ' ' + c(p).borderTopColor, Math.round(p.getBoundingClientRect().height) + '/' + Math.round(document.getElementById('actieOpslaan').getBoundingClientRect().height)];
          document.getElementById('actieDicht').click(); await w(); window.__doen.mapBewerken(window.__doen.mapLijst()[0].id); await w(); u.push(c(document.getElementById('mapWeg')).borderTopColor); window.__doen.sluitKeuze(); await w();
          const o = document.createElement('div'); o.id = 'keuze'; o.innerHTML = '<div class="bewerkknoppen"><button class="prul opnknop"></button></div>'; document.body.appendChild(o); u.push(c(o.querySelector('.opnknop')).borderTopColor); o.remove(); return u.join('|'); }''')
        check('knoppen naast Opslaan: lijn, even hoog; prullenbak rood (ook map bewerken), Opnieuw blauwgrijs', r == 'rgb(255, 255, 255) 2px rgb(180, 35, 24)|48/48|rgb(180, 35, 24)|rgb(51, 78, 104)', r)
        # Opnieuw: een lijst met een plus in Archief bewerken en bij het vegen, niet het ronde icoon van Herhalen of een terug-pijl.
        r = await pg.evaluate('''() => { const terug = (x) => /M4 6h10M4 12h10M4 18h6/.test(x) && /M18 14v6M15 17h6/.test(x) && !/M9 14 4 9l5-5/.test(x) && !/M4 12a8 8 0 0 1 14-5\.3/.test(x);
          return [terug(VEEG_ICOON.opn), typeof LIJSTPLUS_IC === 'function' && terug(LIJSTPLUS_IC('#334E68', 26)), /M4 12a8 8 0 0 1 14-5\.3/.test(HERHAAL_IC)].join(); }''')
        check('Opnieuw: lijst met plus (Archief en vegen); Herhalen houdt het ronde icoon', r == 'true,true,true', r)
        # Notitieknoppen alleen zichtbaar in het notitieveld (4 dec); een tik op een knop houdt de focus in het veld.
        await pg.evaluate("async () => { const id = window.__doen.acties.find((a) => !a.klaar && a.soort !== 'notitie').id; window.__doen.actieOpenen(id); await new Promise((x) => setTimeout(x, 150)); }")
        await pg.mouse.click(5, 5); await stil(pg, 50)
        zicht = "() => getComputedStyle(document.querySelector('#actieScherm .notknoppen')).display === 'none' ? 'hidden' : 'visible'"
        z0 = await pg.evaluate(zicht)
        await pg.click('#notitieVeld'); await stil(pg, 80); z1 = await pg.evaluate(zicht)
        await pg.click('#actieScherm .notknop[aria-label="Datum bovenaan"]'); await stil(pg, 80)
        z2 = await pg.evaluate("() => [getComputedStyle(document.querySelector('#actieScherm .notknoppen')).display === 'none' ? 'hidden' : 'visible', document.activeElement.id].join('/')")
        await pg.click('#actieNaam'); await stil(pg, 80); z3 = await pg.evaluate(zicht)
        await pg.keyboard.press('Tab'); await stil(pg, 80); z4 = await pg.evaluate(zicht)
        await pg.evaluate("() => { document.getElementById('actieNotitie').value = ''; window.__doen.actieDicht(); }")
        check('notitieknoppen alleen zichtbaar in het notitieveld (met het toetsenbord altijd); tikken houdt de focus daar', [z0, z1, z2, z3, z4] == ['hidden', 'visible', 'visible/actieNotitie', 'hidden', 'visible'], str([z0, z1, z2, z3, z4]))
        # Punaise, ! en ↓ in de kop van het bewerkscherm (4 dec), op de plek van de notitieknoppen; in de notitie de notitieknoppen.
        await pg.evaluate("async () => { const id = window.__doen.acties.find((a) => !a.klaar && a.soort !== 'notitie').id; window.__doen.actieOpenen(id); await new Promise((x) => setTimeout(x, 150)); }")
        await pg.mouse.click(5, 300); await stil(pg, 60)
        kz = "() => [...document.querySelectorAll('#actieScherm .wdkop button')].filter((b) => b.offsetParent).map((b) => b.getAttribute('aria-label')).join(',')"
        k1 = await pg.evaluate(kz); await pg.click('#notitieVeld'); await stil(pg, 80); k2 = await pg.evaluate(kz)
        await pg.evaluate("() => window.__doen.actieDicht()")
        check('bewerkscherm: buiten de notitie het rondje (11 dec), punaise, ! en ↓ in de kop; in de notitie de notitieknoppen; Nieuw niet in het bewerkscherm', k1.split(',')[1:5] == ['Afronden', 'Afronden en volgen', 'Vastzetten', 'Prioriteit'] and 'Nieuw' not in k1 and 'Lezen' not in k1 and k2.split(',')[1:3] == ['Datum bovenaan', 'Tag'] and 'Regel' not in k2 and 'Vastzetten' not in k2, k1 + ' / ' + k2)
        # Overloop (4 dec): wat niet in de kop van het bewerkscherm past, staat in het leesvenster; niets dubbel, samen alle drie.
        ov = []
        for bw in (280, 296, 310, 320, 360, 1280):
            octx = await b.new_context(viewport={'width': bw, 'height': 760}); op = await octx.new_page()
            await op.add_init_script(KORT); await op.goto(BASIS + 'doen.html'); await op.wait_for_timeout(500); await op.evaluate(DATA); await stil(op, 100)
            if bw > 1000: await op.evaluate("() => { tabbalk = false; titelGedaan = true; naast = true; window.__doen.weergaveToepassen(); }")
            await op.evaluate("async () => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await new Promise((x) => setTimeout(x, 150)); }")
            await op.mouse.click(2, 400); await stil(op, 60)
            kop = await op.evaluate("() => [...document.querySelectorAll('#actieScherm .wdkop .merkknop')].filter((x) => x.offsetParent).map((x) => x.getAttribute('aria-label'))")
            lees = []; nw = True  # het oog is weg (8 dec): alles staat in de kop
            # Vanuit de lijst (4 dec): alles, ook wat in de kop van het bewerkscherm past; alles in beeld.
            await op.evaluate("async () => { window.__doen.sluitKeuze(); window.__doen.actieDicht(); window.__doen.actieLezen(window.__doen.acties.find((x) => x.id === 'ac1')); await new Promise((x) => setTimeout(x, 80)); }")
            lijst = await op.evaluate("() => { const kp = document.querySelector('#keuze .kop'), r = kp.getBoundingClientRect(); return [...kp.querySelectorAll('.merkknop, .kruis')].every((x) => { const q = x.getBoundingClientRect(); return q.width > 0 && q.left >= r.left - 0.5 && q.right <= r.right + 0.5; }) ? [...kp.querySelectorAll('.merkknop')].map((x) => x.getAttribute('aria-label')).join() : 'buiten beeld'; }")
            ov.append((bw, kop, lees, nw, lijst)); await octx.close()
        goed = all(sorted(k + l) == ['Belangrijk', 'Onbelangrijk', 'Vastzetten'] and not set(k) & set(l) and n for (_, k, l, n, _l) in ov)
        check('kop van het bewerkscherm: rondje, vlag, punaise en prioriteit (11 dec) passen alle vier vanaf 310 px (15 dec: gemeten op de echte kop in plaats van berekend); smaller valt de prioriteit weg; 280–1280 px', all(k == ['Afronden', 'Afronden en volgen', 'Vastzetten', 'Prioriteit'][:4 if bw >= 310 else 3] for (bw, k, l, n, _l) in ov), str([(x[0], x[1]) for x in ov]))
        check('leesvenster vanuit de lijst: geen punaise, ! en ↓ meer (17 dec); 280–1280 px', all(x[4] == '' for x in ov), str([(x[0], x[4]) for x in ov]))
        # Met het toetsenbord (review 4 dec): notitie- en merkknoppen samen in de kop; wat daar niet past staat in het leesvenster.
        tb = []
        for bw in (280, 320, 360, 420):
            octx = await b.new_context(viewport={'width': bw, 'height': 760}); op = await octx.new_page()
            await op.add_init_script(KORT); await op.goto(BASIS + 'doen.html'); await op.wait_for_timeout(500); await op.evaluate(DATA); await stil(op, 100)
            await op.evaluate("async () => { window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await new Promise((x) => setTimeout(x, 150)); }")
            await op.keyboard.press('Shift'); await op.keyboard.press('Tab'); await stil(op, 80)
            kop = await op.evaluate("() => { const nk = document.querySelector('#actieScherm .notknoppen'); if (nk && nk.stand) nk.stand(); return [...document.querySelectorAll('#actieScherm .wdkop .merkknop')].filter((x) => !x.hidden && x.offsetParent).map((x) => x.getAttribute('aria-label')); }")
            lees = []
            tm = await op.evaluate('metToetsen')
            tb.append((bw, kop, lees, tm)); await octx.close()
        check('toetsenbord: notitie- en merkknoppen samen in de kop; wat niet past verbergt de kop van rechts af (8 dec: zonder oog een meer, 10 dec: met twee notitieknoppen passen ze bij 420 px allemaal; 11 dec: met het rondje vooraan 1, 2, 3 en 4; 13 dec: met vier notitieknoppen 0, 0, 1 en 2; 14 dec: met vijf (Vinklijst) 0, 0, 0 en 1; 17 dec: vier (Vet en de lijstknop) 0, 0, 1 en 2); 280–420 px', all(t and k == ['Afronden', 'Afronden en volgen', 'Vastzetten', 'Prioriteit'][:len(k)] for (_, k, l, t) in tb) and [len(x[1]) for x in tb] == [0, 0, 1, 2], str([(w, k, t) for (w, k, l, t) in tb]))
        # Iconen in de kop van het bewerkscherm en in het leesvenster allemaal 24 px (4 dec).
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); const maat = (sel) => [...document.querySelectorAll(sel)].filter((s) => s.closest('button').offsetParent).map((s) => Math.round(s.getBoundingClientRect().width) + 'x' + Math.round(s.getBoundingClientRect().height));
          window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await w(); const kop = maat('#actieScherm .wdkop button:not(#actieAfronden):not(#actieOmzetten) svg:not(#actiePrio > svg:last-child):not(.notlijst > svg:last-child)'), rond = maat('#actieAfronden svg, #actieOmzetten svg').join(); const pijl = maat('#actiePrio > svg:last-child').join(); document.getElementById('actieNotitie').focus(); await w(); const not = maat('#actieScherm .wdkop .notknop svg:not(.notlijst > svg:last-child)'); window.__doen.actieDicht();
          window.__doen.actieLezen(window.__doen.acties.find((x) => x.id === 'ac1')); await w(); const lees = maat('#keuze .kop button svg'); window.__doen.sluitKeuze();
          return JSON.stringify([...new Set(kop.concat(not, lees))]) + ' ' + pijl + ' ' + kop.length + '/' + not.length + '/' + lees.length + ' rondje ' + rond; }''')
        check('kop bewerkscherm (ook wisselknop en notitieknoppen) en leesvenster: alle iconen 24 px; het pijltje van de prioriteitsknop 12 px (11 dec); de wisselknop links 23 px, het rondje 19 px (17 dec, gemeten)', r.startswith('["24x24"] 12x12 ') and r.endswith(' rondje 23x23,19x19') and '/0 ' not in r, r)
        # Gemeten inkt (17 dec): het open rondje even hoog als de vlag (19 px), links het gevulde rondje en het blaadje 22 px
        # hoog. Elk icoon zwart op een canvas (4x), dan de hoogte van wat er getekend is.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80));
          const inkt = async (svg) => { const k = svg.cloneNode(true), b = svg.getBoundingClientRect(), F = 4;
            for (const e of [k, ...k.querySelectorAll('*')]) { for (const a of ['stroke', 'fill']) { const v = e.getAttribute(a); if (v && v !== 'none') e.setAttribute(a, '#000'); } }
            k.setAttribute('width', b.width * F); k.setAttribute('height', b.height * F); k.removeAttribute('style'); k.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(k.outerHTML); await img.decode();
            const c = document.createElement('canvas'); c.width = b.width * F; c.height = b.height * F; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
            const d = x.getImageData(0, 0, c.width, c.height).data; let lo = 1e9, hi = -1;
            for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) if (d[(y * c.width + i) * 4 + 3] > 100) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
            return +((hi - lo + 1) / F).toFixed(2); };
          window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await w();
          const q = (s) => document.querySelector(s + ' svg'), uit = { rondje: await inkt(q('#actieAfronden')), vlag: await inkt(q('#actieVolg')), wissel: await inkt(q('#actieOmzetten')) };
          document.getElementById('actieOmzetten').click(); await w(); uit.blaadje = await inkt(q('#actieOmzetten'));
          window.__doen.actieDicht(); await w(); const k = document.querySelector('#keuze .knop'); if (k) [...document.querySelectorAll('#keuze .knop')].pop().click(); await w();
          return JSON.stringify(uit); }''')
        ik = json.loads(r)
        check('gemeten inkt in de kop van het bewerkscherm: het open rondje even hoog als de vlag; links het rondje en het blaadje 22 px (17 dec)', abs(ik['rondje'] - ik['vlag']) <= 0.5 and abs(ik['wissel'] - 22) <= 0.6 and abs(ik['blaadje'] - 22) <= 0.8, r)
        # Gevonden tekst in het naamveld (17 dec): de laag achter het vak ligt er precies onder (zelfde plek, maat, letter en
        # afbreking: even hoog uitgevouwen), het vak is doorzichtig, het geel staat op de goede regels; weg na een wijziging.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120));
          const a = window.__doen.acties.find((x) => x.id === 'ac1'), oud = a.naam;
          handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'ac1', veld: 'naam', oud, nieuw: 'Gras maaien en daarna het gras opruimen bij de schuur achterin' }], a.b));
          window.__doen.toonScherm('doen'); const v = document.getElementById('doenTekst'); v.value = 'gras'; v.dispatchEvent(new Event('input')); await w();
          window.__doen.actieOpenen('ac1'); await w();
          const vak = document.getElementById('actieNaam'), l = document.querySelector('.zoeklaag');
          const uit = { laag: !!l };
          if (l) { const a1 = l.getBoundingClientRect(), b1 = vak.getBoundingClientRect(), cs = getComputedStyle(vak), lc = getComputedStyle(l), ms = [...l.querySelectorAll('mark')].map((m) => m.getBoundingClientRect());
            uit.plek = [a1.x - b1.x, a1.y - b1.y, a1.width - b1.width, a1.height - b1.height].map((x) => Math.round(x * 10) / 10).join();
            uit.hoog = l.scrollHeight === vak.scrollHeight; uit.letter = ['fontFamily', 'fontSize', 'lineHeight', 'paddingLeft', 'paddingTop', 'whiteSpace', 'overflowWrap'].every((p) => cs[p] === lc[p]);
            uit.vak = cs.backgroundColor; uit.marks = ms.length; uit.regels = [...new Set(ms.map((m) => Math.round(m.top)))].length; uit.binnen = ms.every((m) => m.left >= a1.left && m.right <= a1.right + 0.5);
            /* 18 dec (review punt 20): nog eens de laag tekenen ruimt de vorige met zijn luisteraar op (er blijft er één over). */
            const los = new Set(), ae = vak.addEventListener.bind(vak), re = vak.removeEventListener.bind(vak);
            vak.addEventListener = (t, f, o) => { if (t === 'input') los.add(f); ae(t, f, o); }; vak.removeEventListener = (t, f, o) => { los.delete(f); re(t, f, o); };
            zoekLaag(vak, 'gras'); zoekLaag(vak, 'gras'); uit.luister = los.size; delete vak.addEventListener; delete vak.removeEventListener;
            /* 18 dec (review punt 15): het veld verschuift zonder een andere maat: de laag gaat weg; daarna weer tekenen. */
            vak.style.marginTop = '6px'; window.dispatchEvent(new Event('resize')); await w(); uit.verschoven = !document.querySelector('.zoeklaag');
            vak.style.marginTop = ''; await w(); zoekLaag(vak, 'gras');
            vak.value += '!'; vak.dispatchEvent(new Event('input')); uit.weg = !document.querySelector('.zoeklaag') && getComputedStyle(vak).backgroundColor !== 'rgba(0, 0, 0, 0)'; }
          window.__doen.actieDicht(); await w(); const k = document.querySelector('#keuze .knop'); if (k) [...document.querySelectorAll('#keuze .knop')].pop().click(); await w();
          handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'ac1', veld: 'naam', oud: window.__doen.acties.find((x) => x.id === 'ac1').naam, nieuw: oud }], a.b)); v.value = ''; v.dispatchEvent(new Event('input')); await w();
          return JSON.stringify(uit); }''')
        lg = json.loads(r)
        check('gevonden tekst in het naamveld: de laag precies onder het vak (plek, maat, letter, afbreking), het vak doorzichtig, geel op twee regels, weg na een wijziging (17 dec); opnieuw tekenen laat één luisteraar over, verschoven: weg (18 dec)', lg.get('luister') == 1 and lg.get('verschoven') and lg.get('laag') and lg.get('plek') == '0,0,0,0' and lg.get('hoog') and lg.get('letter') and lg.get('vak') == 'rgba(0, 0, 0, 0)' and lg.get('marks') == 2 and lg.get('regels') in (1, 2) and lg.get('binnen') and lg.get('weg'), r)
        # Filters (review 4 dec): alleen het gekozen filter een vlak, in Doen en bij Standaardfilter; geen tint meer in de code.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 60)); const bg = (e) => getComputedStyle(e).backgroundColor;
          window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); await w(); const f = [...document.querySelectorAll('.filter')].map((e) => e.getAttribute('aria-pressed') + ':' + (bg(e) === 'rgba(0, 0, 0, 0)' ? 'leeg' : 'vlak'));
          window.__doen.toonScherm('instellingen'); await w(); const k = [...document.querySelectorAll('.doenkeuze')].map((e) => e.getAttribute('aria-checked') + ':' + (bg(e) === 'rgba(0, 0, 0, 0)' ? 'leeg' : 'vlak'));
          window.__doen.toonScherm('doen'); return JSON.stringify([...new Set(f)].sort()) + JSON.stringify([...new Set(k)].sort()) + (typeof DOEN_TINT); }''')
        check('filters en Standaardfilter: gekozen met vlak, de rest zonder; geen DOEN_TINT', r == '["false:leeg","true:vlak"]["false:leeg","true:vlak"]undefined', r)
        # Morgen (17 dec, de tweede tik op Later): het pijltje precies in het midden van de ring (met de ronde lijnen is het
        # midden van de lijn ook het midden van wat je ziet), op hooguit 0,1 van het midden.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 60)); const st = window.__doen.lijstenStand;
          window.__doen.toonScherm('doen'); st.filter = 'later'; st.tweede = 'morgen'; window.__doen.tekenLijsten(); await w();
          const b = document.querySelector('#doenFilters .filter[data-filter="later"]'), c = b.querySelector('circle'), p = b.querySelector('path'), k = p.getBBox();
          const uit = [+(k.x + k.width / 2 - +c.getAttribute('cx')).toFixed(3), +(k.y + k.height / 2 - +c.getAttribute('cy')).toFixed(3)];
          st.tweede = false; st.filter = 'alles'; window.__doen.tekenLijsten(); return JSON.stringify(uit); }''')
        mid = json.loads(r)
        check('Morgen: het pijltje in het midden van de ring (afwijking hooguit 0,1)', abs(mid[0]) <= 0.1 and abs(mid[1]) <= 0.1, r)
        # (! en ↓ als losse knoppen bestaan niet meer: sinds 17 dec ook niet in het leesvenster.)
        # Knoppen (4 dec): geen tekst selecteren (filters, tabs, kop); tekstvakken wel. Laptopstand: het archiefdoosje helemaal
        # rechts in de titelbalk, op dezelfde plek op Lijsten (met sorteerknop) en in het Archief (zonder).
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 60)); window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); await w();
          const us = (e) => getComputedStyle(e).userSelect || getComputedStyle(e).webkitUserSelect;
          const knop = [...document.querySelectorAll('#doenFilters button, nav button, header button')].every((b) => us(b) === 'none'), vak = us(document.getElementById('doenTekst')) !== 'none';
          titelGedaan = true; window.__doen.weergaveToepassen(); const s = document.getElementById('sorteren'), sv = s.hidden; s.hidden = false; await w(); const a = Math.round(document.getElementById('kopGedaan').getBoundingClientRect().right);
          window.__doen.toonScherm('gedaan'); await w(); const b = Math.round(document.getElementById('kopGedaan').getBoundingClientRect().right); window.__doen.toonScherm('doen'); s.hidden = sv; titelGedaan = false; window.__doen.weergaveToepassen(); await w();
          return [knop, vak, a === b, a > 0].join(); }''')
        check('knoppen: geen tekst selecteren, tekstvakken wel; laptopstand: archiefdoosje rechts op dezelfde plek in Lijsten en Archief', r == 'true,true,true,true', r)
        # Mappen (4 dec): het archiefdoosje rechts in de kop Huidig (met een gekozen map).
        r = await pg.evaluate('''async () => { window.__doen.toonScherm('mappen'); await new Promise((x) => setTimeout(x, 60)); const k = document.querySelector('#mapLijst .naararchief');
          const kop = k && k.closest('.kopbalk'); const uit = !!k && /Huidig/.test(kop.textContent) && kop.lastElementChild === k && kop.getBoundingClientRect().right - k.getBoundingClientRect().right <= 20; window.__doen.toonScherm('doen'); return String(uit); }''')
        check('Mappen: archiefdoosje rechts in de kop Huidig', r == 'true', r)
        # Panelen (4 dec): 4 px tussen de knoppen in de kop, ook bij map en lijst bewerken (ster, ↓, kruisje).
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); const gat = () => { const k = [...document.querySelectorAll('#keuze .kop button')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect()); return k.slice(1).map((r, i) => Math.round(r.left - k[i].right)).join(','); };
          window.__doen.mapBewerken(window.__doen.mapLijst()[0].id); await w(); const m = gat(); window.__doen.sluitKeuze(); return m; }''')
        check('map bewerken: 4 px tussen ster, ↓ en kruisje', r == '4,4', r)
        # Kopknoppen (4 dec): de knop tussen het aantal en het klappijltje (alles in- of uitklappen, volgorde) precies in het midden.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); const r = (e) => e.getBoundingClientRect();
          /* Eén knop: midden tussen aantal en pijltje. Twee knoppen (volgorde en alles klappen, 12 dec): drie gelijke afstanden. */
          const mid = (kop) => { const els = [kop.querySelector('.tal'), ...kop.querySelectorAll('.volgorde svg, .alleskl svg'), kop.querySelector('.klappijl svg')].map(r), g = els.slice(1).map((e, i) => Math.round(e.left - els[i].right)); return Math.max(...g) - Math.min(...g); };
          const m = window.__doen.modellen.get('cv001'), oud = gekozen, pl = platLijst; window.__doen.pasToe(m, { actie: 'nieuw', soort: 'lijst', id: 'lkk02', velden: { naam: 'Tweede lijst' } }); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'ikk01', velden: { naam: 'Kopding', lijst: 'lkk02' } });
          { const ander = window.__doen.mapLijst().find((c) => c.id !== 'cv001'); if (ander && !ander.fav) window.__doen.pasToe(window.__doen.model, { actie: 'zet', soort: 'map', id: ander.id, veld: 'fav', oud: '', nieuw: '1' }); }
          gekozen = 'cv001'; platLijst = false; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); await w(); const k1 = [...document.querySelectorAll('#doenLijst .kopbalk')].find((k) => k.querySelector('#allesKlappen'));
          window.__doen.toonScherm('mappen'); await w(); const k2 = [...document.querySelectorAll('#mapLijst .kopbalk')].find((k) => k.querySelector('.volgorde'));
          const uit = [k1 ? mid(k1) <= 1 : 'geen', k2 ? mid(k2) <= 1 && !!k2.querySelector('.volgorde + .alleskl') : 'geen'].join(); gekozen = oud; platLijst = pl; window.__doen.afgeleid(); window.__doen.toonScherm('doen'); return uit; }''')
        check('kopknoppen: alles klappen midden tussen aantal en klappijltje; in Mappen volgorde en alles klappen op gelijke afstanden', r == 'true,true', r)
        # Mapscherm (12 dec, schermafdruk van de gebruiker): alles klappen in de kop Zonder lijst staat recht boven de volgordeknop van
        # Favorieten, en de aantallen van die twee koppen staan recht onder elkaar.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 120)); const r = (e) => e.getBoundingClientRect(), mid = (e) => (r(e).left + r(e).right) / 2;
          const m = window.__doen.modellen.get('cv001'), nw = [['lijst', 'lrk01', { naam: 'Recht een', fav: '1' }], ['lijst', 'lrk02', { naam: 'Recht twee', fav: '2' }], ['item', 'irk01', { naam: 'Los recht' }]];
          for (const [soort, id, velden] of nw) window.__doen.pasToe(m, { actie: 'nieuw', soort, id, velden });
          window.__doen.afgeleid(); window.__doen.toonScherm('mappen'); window.__doen.mapOpenen('cv001'); await w();
          const los = document.querySelector('#mapLos .kopbalk'), fav = document.querySelector('#lijstFav .kopbalk'), a = los && los.querySelector('.alleskl svg'), v = fav && fav.querySelector('.volgorde svg');
          const uit = a && v ? [Math.abs(mid(a) - mid(v)) <= 1, Math.abs(r(los.querySelector('.tal')).right - r(fav.querySelector('.tal')).right) <= 1, Math.abs(r([...los.querySelectorAll('svg')].pop()).right - r([...fav.querySelectorAll('svg')].pop()).right) <= 1].join() : 'geen ' + !!a + !!v;
          window.__doen.mapSluiten(); for (const [soort, id] of nw.reverse()) window.__doen.pasToe(m, { actie: 'weg', soort, id }); window.__doen.afgeleid(); window.__doen.toonScherm('doen'); await w(); return uit; }''')
        check('mapscherm: alles klappen recht boven de volgordeknop; aantallen en pijltjes recht onder elkaar', r == 'true,true,true', r)
        # Zoekvelden (4 dec): het vergrootglas links op een licht grijs vlak (#F3F5F8), in elk zoekveld van de app.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); const bg = (e) => getComputedStyle(e).backgroundColor, uit = [];
          for (const id of ['doenLinks', 'mapLinks', 'gedaanLinks']) uit.push(id + ':' + bg(document.getElementById(id)));
          window.__doen.toonScherm('doen'); window.__doen.actieOpenen('ac1'); await w(); document.getElementById('actieLijst').click(); await w(); const z = document.querySelector('#keuze .zoeklinks, #keuze .linksknop'); uit.push('keuze:' + (z ? bg(z) : 'geen')); window.__doen.sluitKeuze(); window.__doen.actieDicht();
          return uit.join('|'); }''')
        check('zoekvelden: vergrootglas op een licht grijs vlak (Lijsten, Mappen, Archief, Welke lijst?)', r.count('rgb(243, 245, 248)') == 4, r)
        # Regel boven/onder toevoegen: de nieuwe regel in het icoon zonder grijze vulling (4 dec).
        r = await pg.evaluate("() => [typeof REGEL_BOVEN, typeof REGEL_ONDER].join()")
        check('regel boven en regel onder zijn weg (10 dec): geen iconen meer', r == 'undefined,undefined', r)
        # Greepje bovenaan elk venster (5 dec): tik = groter/kleiner (alleen als de inhoud niet past), naar boven slepen = vol,
        # naar beneden: terugveren of sluiten.
        # Leesvenster met een lange notitie: dat mag al tot onder de titelbalk, dus geen Groter (alleen dichtvegen).
        await pg.evaluate("() => { sluitKeuze(); actieDicht(); toonScherm('doen'); const a = zoekItem('ac1'); handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'ac1', veld: 'notitie', oud: a.notitie || '', nieuw: Array.from({ length: 40 }, (_, i) => 'Regel ' + (i + 1)).join('\\n') }], a.b)); afgeleid(); actieLezen(zoekItem('ac1')); }"); await pg.wait_for_timeout(300)
        lv = await pg.evaluate("() => { const g = document.querySelector('#keuze .greepje'), p = document.querySelector('#keuze .paneel'); return !!g && !g.getAttribute('role') && Math.round(p.getBoundingClientRect().height) === innerHeight - Math.round(document.querySelector('header').getBoundingClientRect().bottom) - 8; }")
        check('greepje: ook in het leesvenster; met een lange notitie al tot onder de titelbalk, dus geen Groter', lv, lv)
        # Een lange keuzelijst: afgekapt op 80%, daar kan het groter.
        await pg.evaluate("() => { sluitKeuze(); keuzeLijst({ titel: 'Proef', secties: [{ opties: Array.from({ length: 40 }, (_, i) => ({ id: String(i), naam: 'Keuze ' + i })) }], kies: () => {} }); }"); await pg.wait_for_timeout(300)
        async def greep():
            return await pg.evaluate("() => { const g = document.querySelector('#keuze .greepje'), p = document.querySelector('#keuze .paneel'); if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: Math.round(p.getBoundingClientRect().height), vol: p.classList.contains('vol'), label: g.getAttribute('aria-label') || '', rol: g.getAttribute('role') || '', kop: Math.round(document.querySelector('header').getBoundingClientRect().bottom), scherm: innerHeight }; }")
        async def sleep(dy, stappen=8):
            g = await greep(); await pg.mouse.move(g['x'], g['y']); await pg.mouse.down(); await pg.mouse.move(g['x'], g['y'] + dy, steps=stappen); await pg.mouse.up(); await pg.wait_for_timeout(300)
        g0 = await greep()
        check('greepje: lange keuzelijst, afgekapt op 80%: een knop Groter', g0 is not None and g0['rol'] == 'button' and g0['label'] == 'Groter' and abs(g0['h'] - round(g0['scherm'] * 0.8)) <= 2, g0)
        await pg.mouse.click(g0['x'], g0['y']); await pg.wait_for_timeout(300); g1 = await greep()
        check('greepje: tik = zo hoog als het scherm, tot 8 px onder de titelbalk; label Kleiner', g1['vol'] and g1['h'] == g1['scherm'] - g1['kop'] - 8 and g1['label'] == 'Kleiner', g1)
        await pg.mouse.click(g1['x'], g1['y']); await pg.wait_for_timeout(300); g2 = await greep()
        check('greepje: nog een tik = weer gewoon', not g2['vol'] and g2['h'] == g0['h'], g2)
        await sleep(-120); g3 = await greep()
        check('greepje: naar boven slepen = vol', g3['vol'] and g3['h'] == g3['scherm'] - g3['kop'] - 8, g3)
        await sleep(80, 12); g4 = await greep()
        check('greepje: vanuit vol een stukje omlaag = weer gewoon (niet dicht)', g4 is not None and not g4['vol'] and g4['h'] == g0['h'], g4)
        await sleep(20, 12); g5 = await greep()
        t5 = await pg.evaluate("() => document.querySelector('#keuze .paneel').style.transform")
        check('greepje: een klein stukje omlaag = terugveren, open', g5 is not None and not g5['vol'] and t5 == '', [g5, t5])
        await sleep(int(g0['h'] * 0.45), 16); await pg.wait_for_timeout(200)
        check('greepje: ver genoeg omlaag = dicht', await pg.evaluate("() => !document.getElementById('keuze')"))
        await pg.evaluate("() => { toonScherm('instellingen'); document.getElementById('perKeer').click(); }"); await pg.wait_for_timeout(300)
        k0 = await greep()
        check('greepje: kort venster (Rijen per keer): geen knop, zo hoog als de inhoud', k0 is not None and k0['rol'] == '' and k0['h'] < k0['scherm'] * 0.8 - 10, k0)
        await pg.mouse.click(k0['x'], k0['y']); await pg.wait_for_timeout(300); k1 = await greep()
        check('greepje: tik in een kort venster doet niets', k1 is not None and not k1['vol'] and k1['h'] == k0['h'], k1)
        await sleep(int(k0['h'] * 0.5), 10); await pg.wait_for_timeout(200)
        check('greepje: kort venster dichtvegen', await pg.evaluate("() => !document.getElementById('keuze')"))
        await pg.evaluate("() => document.getElementById('perKeer').click()"); await pg.wait_for_timeout(300)
        k2 = await greep(); await pg.mouse.move(k2['x'], k2['y']); await pg.mouse.down(); await pg.mouse.move(k2['x'], k2['y'] + 60, steps=2); await pg.mouse.up(); await pg.wait_for_timeout(400)
        check('greepje: snelle veeg omlaag = dicht', await pg.evaluate("() => !document.getElementById('keuze')"))
        # Zoals Thuis (6 dec): ook aan de kop vegen (niet op een knop); omhoog in een kort venster veert het een stukje mee
        # (een kwart, hooguit 16 px) en terug.
        await pg.evaluate("() => document.getElementById('perKeer').click()"); await pg.wait_for_timeout(300)
        kp = await pg.evaluate("() => { const h = document.querySelector('#keuze .kop h3'), r = h.getBoundingClientRect(); return { x: r.x + 10, y: r.y + r.height / 2 }; }")
        await pg.mouse.move(kp['x'], kp['y']); await pg.mouse.down(); await pg.mouse.move(kp['x'], kp['y'] - 200, steps=10)
        tv = await pg.evaluate("() => document.querySelector('#keuze .paneel').style.transform")
        await pg.mouse.up(); await pg.wait_for_timeout(300)
        tn = await pg.evaluate("() => document.querySelector('#keuze .paneel').style.transform")
        check('kop: omhoog in een kort venster veert hooguit 16 px mee en terug (zoals Thuis); loslaten naast het venster sluit het niet', tv == 'translateY(-16px)' and tn == '' and await pg.evaluate("() => !!document.getElementById('keuze')"), [tv, tn])
        await pg.mouse.move(kp['x'], kp['y']); await pg.mouse.down(); await pg.mouse.move(kp['x'], kp['y'] + 200, steps=12)
        td = await pg.evaluate("() => { const p = document.querySelector('#keuze .paneel'); return p ? p.style.transform : 'weg'; }")
        await pg.mouse.up(); await pg.wait_for_timeout(400)
        check('kop: omlaag vegen aan de kop sluit, net als aan het greepje', await pg.evaluate("() => !document.getElementById('keuze')"), td)
        # Altijd een lijn onder de kop (6 dec, zoals Thuis): in een keuzelijst onder de kop, in het leesvenster onder de naam;
        # ook zonder te scrollen.
        ln = await pg.evaluate("""async () => { const w = () => new Promise((r) => setTimeout(r, 300)), lijn = getComputedStyle(document.documentElement).getPropertyValue('--lijn').trim();
          const kleur = (c) => { const e = document.createElement('i'); e.style.color = c; document.body.appendChild(e); const x = getComputedStyle(e).color; e.remove(); return x; };
          const heeft = (el) => { const b = getComputedStyle(el).boxShadow; return b.includes(kleur(lijn)) && /0px 1px 0px/.test(b); };
          document.getElementById('perKeer').click(); await w(); const a = heeft(document.querySelector('#keuze .kop')); sluitKeuze(); await w();
          actieLezen(zoekItem('ac1')); await w(); const lk = document.querySelector('#keuze .kop'), ln = document.querySelector('#keuze .leesnaam');
          const b = !heeft(lk) && heeft(ln) && document.querySelector('#keuze .lsinhoud, #keuze .paneel > :last-child').scrollTop === 0; sluitKeuze(); await w(); return [a, b]; }""")
        check('kop: altijd een lijn eronder (keuzelijst onder de kop, leesvenster onder de naam), ook zonder scrollen', ln == [True, True], ln)
        # De punaise als knop (bewerkscherm; sinds 17 dec de enige merkknop): uit grijs (--merk-uit), aan in de accentkleur
        # (donker: gevuld).
        mk = await pg.evaluate("""async () => { const w = () => new Promise((r) => setTimeout(r, 250)), uit = [];
          const kleur = (c) => { const e = document.createElement('i'); e.style.color = c; document.body.appendChild(e); const x = getComputedStyle(e).color; e.remove(); return x; };
          const v = (n) => kleur(getComputedStyle(document.documentElement).getPropertyValue(n).trim());
          handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'mk901', velden: { naam: 'Merk' } }], gekozen)); afgeleid();
          for (const dk of [false, true]) {
            donkerZetten({ stand: dk ? 'aan' : 'uit' }); await w(); window.__doen.actieOpenen('mk901'); await w();
            const q = () => document.querySelector('#actieScherm .wdkop .merk-vast svg'), cs = (el) => getComputedStyle(el);
            uit.push(cs(q()).stroke === v('--merk-uit'));
            document.querySelector('#actieScherm .wdkop .merk-vast').click(); await w();
            uit.push(cs(q()).stroke !== v('--merk-uit') && (!dk || cs(q()).fill === v('--accent')));
            document.querySelector('#actieScherm .wdkop .merk-vast').click(); await w(); window.__doen.actieDicht(); await w();
          }
          handelen(metDoel([{ actie: 'weg', soort: 'item', id: 'mk901' }], gekozen)); afgeleid();
          donkerZetten({ stand: 'uit' }); await w(); return uit; }""")
        check('punaise: uit grijs, aan in de accentkleur, licht en donker', mk == [True, True, True, True], mk)
        await opmaak_voorbeeld(b, pagefout)
        # Lijsten en Archief (6 dec): de filterbalk en het eerste blok op dezelfde hoogte, dan springt het scherm niet bij wisselen.
        sctx = await b.new_context(viewport={'width': 360, 'height': 760}); sp = await sctx.new_page()
        await sp.add_init_script(KORT); await sp.goto(BASIS + 'doen.html'); await sp.wait_for_timeout(700); await sp.evaluate(VOORBEELD); await sp.wait_for_timeout(300)
        MEET = """() => { const r = (sel) => { const e = [...document.querySelectorAll(sel)].find((x) => x.offsetParent); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.height)]; };
          const f = r('#doenFilters, #gedaanScherm .gedaantijd'), e = r('#doenLijst .blok, #gedaanScherm .gedaanlijst > :first-child'); /* Gedaan: het eerste wat er staat (ook Deze week) */ return JSON.stringify([f, e && e[0]]); }"""
        await sp.evaluate("() => { document.querySelectorAll('#meldingen .melding').forEach((m) => m.remove()); toonScherm('doen'); tekenLijsten(); }"); await sp.wait_for_timeout(300)
        ml = await sp.evaluate(MEET)
        await sp.evaluate("() => gedaanOpenen()"); await sp.wait_for_timeout(400)
        ma = await sp.evaluate(MEET)
        check('Lijsten en Archief: filterbalk (40 px) en eerste blok op dezelfde hoogte (scherm springt niet)', ml == ma and '40]' in ml, [ml, ma])
        await sctx.close()
        # Een ander formaat (6 dec, review 10: één luisteraar): de taglijst past zich aan de nieuwe hoogte aan, en een lange
        # mapnaam in de kop wordt bij een smaller scherm alleen het icoon (krap).
        fctx = await b.new_context(viewport={'width': 390, 'height': 760}); fp = await fctx.new_page()
        await fp.add_init_script(KORT); await fp.goto(BASIS + 'doen.html'); await fp.wait_for_timeout(700)
        await fp.evaluate(VOORBEELD); await fp.wait_for_timeout(300)
        await fp.evaluate("""() => { document.querySelectorAll('#meldingen .melding').forEach((m) => m.remove()); toonScherm('doen');
          handelen([{ actie: 'zet', soort: 'map', id: 'c0001', veld: 'naam', oud: 'Huis', nieuw: 'Huis met een behoorlijk lange naam erbij' }]); afgeleid(); toonScherm('doen');
          const v = document.getElementById('doenTekst'); v.focus(); v.value = '@'; v.dispatchEvent(new Event('input')); }"""); await fp.wait_for_timeout(300)
        h0 = await fp.evaluate("() => [document.getElementById('tagLijst').hidden, parseFloat(document.getElementById('tagLijst').style.maxHeight), document.getElementById('wolk').classList.contains('krap')]")
        await fp.set_viewport_size({'width': 250, 'height': 560}); await fp.wait_for_timeout(500)
        h1 = await fp.evaluate("() => [document.getElementById('tagLijst').hidden, parseFloat(document.getElementById('tagLijst').style.maxHeight), document.getElementById('wolk').classList.contains('krap')]")
        check('ander formaat: de taglijst past zich aan (lager), een lange mapnaam in de kop wordt krap', not h0[0] and not h1[0] and h1[1] < h0[1] - 100 and not h0[2] and h1[2], [h0, h1])
        await fctx.close()
        # Tekens achter de naam (7 dec): het inbox-icoon (in Nieuw) en het linkteken even hoog, midden op de tekst.
        r = await pg.evaluate('''async () => { const w = () => new Promise((x) => setTimeout(x, 80)); const m = window.__doen.modellen.get('cv001'); const oud = gekozen, of = lijstenStand.filter; gekozen = 'cv001';
          window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iu001', velden: { naam: 'Inbox achter de naam', inbox: '1', vast: '1' } }); window.__doen.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'iu002', velden: { naam: 'Link achter de naam', vast: '1', link: 'https://example.org' } });
          window.__doen.afgeleid(); window.__doen.toonScherm('doen'); lijstenStand.filter = 'ooit'; window.__doen.tekenLijsten(); await w();
          const mid = (b) => (b.top + b.bottom) / 2, tekst = (rij) => { const r = document.createRange(); r.selectNodeContents(rij.querySelector('.nm').firstChild); return mid(r.getBoundingClientRect()); };
          const i = document.querySelector('.innieuw'), l = [...document.querySelectorAll('.actierij[data-id="iu002"] .heeftlink')].pop();
          const uit = i && l ? [(mid(i.querySelector('svg').getBoundingClientRect()) - tekst(i.closest('.actierij'))).toFixed(1), (mid(l.querySelector('svg').getBoundingClientRect()) - tekst(l.closest('.actierij'))).toFixed(1)].join() : 'geen';
          lijstenStand.filter = of; gekozen = oud; window.__doen.afgeleid(); window.__doen.tekenLijsten(); return uit; }''')
        ab = [float(x) for x in r.split(',')] if r != 'geen' else [99, -99]
        check('inbox-icoon en linkteken achter de naam even hoog (hoogstens 0,5 px verschil) en midden op de tekst (hoogstens 1,5 px; 7 dec)', abs(ab[0] - ab[1]) <= 0.5 and all(abs(x) <= 1.5 for x in ab), r)
        # Iconen op knoppen (12 dec): in licht en donker, op de hoofdschermen en in de standen die daar voorkomen (gekozen
        # filter, volgordeknop ingedrukt, vlag aan, menu's), moet elk icoon afsteken tegen zijn eigen achtergrond: ten minste
        # één lijn of vlak met contrast 2 of meer. Vangt het icoon dat op een gekleurd vlak dezelfde kleur krijgt.
        ICOON_JS = '''() => { const rgb = (t) => { const m = /rgba?\\(([^)]+)\\)/.exec(t || ''); if (!m) return null; const p = m[1].split(',').map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
          const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
          const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
          const achter = (el) => { let c = [0, 0, 0, 0]; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const gs = getComputedStyle(e), k = gs.backgroundImage.indexOf('gradient') !== -1 ? rgb(gs.backgroundImage) : rgb(gs.backgroundColor); if (!k || !k[3]) continue;
              c = [k[0] * k[3] * (1 - c[3]) + c[0], k[1] * k[3] * (1 - c[3]) + c[1], k[2] * k[3] * (1 - c[3]) + c[2], c[3] + k[3] * (1 - c[3])]; if (c[3] > 0.99) break; }
            const rest = 1 - c[3], d = document.documentElement.classList.contains('donker') ? 0 : 255; return [c[0] + d * rest, c[1] + d * rest, c[2] + d * rest]; };
          const fout = [];
          for (const svg of document.querySelectorAll('button svg, [role="button"] svg, [role="radio"] svg, [role="menuitem"] svg, [role="menuitemradio"] svg')) {
            const q = svg.getBoundingClientRect(); if (!q.width || !q.height || q.bottom < 0 || q.top > innerHeight) continue;
            const knop = svg.closest('button, [role]'); if (knop.disabled || getComputedStyle(knop).visibility === 'hidden' || parseFloat(getComputedStyle(knop).opacity) < 0.5) continue;
            const bg = achter(svg); let best = 0;
            for (const el of [svg, ...svg.querySelectorAll('path, circle, rect, line, polyline, polygon, ellipse')]) { const st = getComputedStyle(el);
              for (const k of [st.stroke !== 'none' && parseFloat(st.strokeWidth) > 0 && el !== svg ? rgb(st.stroke) : null, st.fill !== 'none' && el !== svg ? rgb(st.fill) : null]) if (k && k[3] > 0.3) best = Math.max(best, contrast(k, bg)); }
            if (best < 2) fout.push((knop.id || knop.className || knop.getAttribute('aria-label') || '?').toString().slice(0, 40) + (knop.getAttribute('aria-pressed') === 'true' || knop.getAttribute('aria-checked') === 'true' ? ' (aan)' : '') + ' ' + best.toFixed(2));
          }
          return Array.from(new Set(fout)); }'''
        ICOON_STAPPEN = [
          ('Lijsten', "lijstenStand.filter = 'alles'; window.__doen.toonScherm('doen'); window.__doen.tekenLijsten()"),
          ('rijmenu', "metMuis = () => true; (() => { const r = document.querySelector('#doenLijst .actierij'); if (!r) return; const q = r.getBoundingClientRect(); r.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: q.left + 40, clientY: q.top + 10 })); })()"),
          ('bewerkscherm', "rijMenuDicht(); (() => { const r = document.querySelector('#doenLijst .actierij'); if (r) actieOpenen(r.dataset.id); })()"),
          ('prioriteitsmenu', "document.getElementById('actiePrio') && document.getElementById('actiePrio').click()"),
          ('Mappen, volgorde aan', "rijMenuDicht(); bewerkStand.oud = null; actieDicht(); document.getElementById('tab-mappen').click(); document.querySelector('.volgorde') && document.querySelector('.volgorde').click()"),
          ('Gedaan, Volgen aan', "document.querySelector('.volgorde') && document.querySelector('.volgorde').click(); document.getElementById('tab-gedaan').click(); document.querySelector('.gedaanvolg') && document.querySelector('.gedaanvolg').click()"),
          ('Instellingen', "document.querySelector('.gedaanvolg') && document.querySelector('.gedaanvolg').click(); document.getElementById('tab-instellingen').click(); document.querySelectorAll('#scherm-instellingen [aria-expanded=\"false\"]').forEach((k) => k.click())"),
        ]
        await pg.evaluate('''() => { const soort = Object.keys(VELDEN).find((k) => /map/.test(k));
          for (const [id, naam] of [['mproef01', 'Proef een'], ['mproef02', 'Proef twee']]) centraalModel.mappen.set(id, recordUitJson(soort, id, { naam, fav: '1' }));
          handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'ic0001', velden: { naam: 'Vast en belangrijk', vast: '1', prio: 'hoog' } }, { actie: 'nieuw', soort: 'item', id: 'ic0002', velden: { naam: 'Onbelangrijk in inbox', prio: 'laag', inbox: '1' } },
            { actie: 'nieuw', soort: 'item', id: 'ic0003', velden: { naam: 'Uitgesteld', uitgesteld: '1' } }, { actie: 'nieuw', soort: 'item', id: 'ic0004', velden: { naam: 'Gedaan en gevolgd', klaar: tijdstipTekst(new Date()), volg: '1' } }], gekozen)); afgeleid(); }''')
        icoonfout = []
        for stand in ('uit', 'aan'):
            await pg.evaluate("() => donkerZetten({ stand: '%s' })" % stand); await pg.wait_for_timeout(300)
            for naam, js in ICOON_STAPPEN:
                await pg.evaluate('() => { ' + js + ' }'); await pg.wait_for_timeout(350)
                for f in await pg.evaluate(ICOON_JS): icoonfout.append(('donker' if stand == 'aan' else 'licht') + ' · ' + naam + ' · ' + f)
            await pg.evaluate("() => { document.getElementById('tab-doen').click(); }")
        await pg.evaluate("() => { donkerZetten({ stand: 'uit' }); for (const id of ['mproef01', 'mproef02']) centraalModel.mappen.delete(id); handelen(metDoel(['ic0001', 'ic0002', 'ic0003', 'ic0004'].map((id) => ({ actie: 'weg', soort: 'item', id })), gekozen)); afgeleid(); }")
        check('elk icoon op een knop steekt af tegen zijn achtergrond, in licht en donker', not icoonfout, icoonfout[:12])
        # Te laat in de donkere stand (12 dec): de rode tekst van de datumregel mocht meer contrast hebben (was 4,3 op het
        # oppervlak); nu ten minste 5,5. Het icoon blijft zoals het was.
        r = await pg.evaluate('''async () => { const w = (n) => new Promise((x) => setTimeout(x, n || 250));
          const gisteren = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return datumTekst(d); })();
          handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'tl0001', velden: { naam: 'Te laat proef', datum: gisteren } }], gekozen)); afgeleid();
          donkerZetten({ stand: 'aan' }); lijstenStand.filter = 'alles'; window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); await w(350);
          const el = document.querySelector('.actierij[data-id="tl0001"] .wanneer.laat .dw'); let uit = 'geen regel';
          if (el) { const rgb = (t) => /rgba?\\(([^)]+)\\)/.exec(t)[1].split(',').map(parseFloat), lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
            let e = el, bg = null; while (e && !bg) { const k = rgb(getComputedStyle(e).backgroundColor); if (k.length < 4 || k[3] > 0.99) bg = k; e = e.parentElement; }
            const a = lum(rgb(getComputedStyle(el).color)), b = lum(bg || [17, 22, 28]); uit = ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2); }
          donkerZetten({ stand: 'uit' }); handelen(metDoel([{ actie: 'weg', soort: 'item', id: 'tl0001' }], gekozen)); afgeleid(); window.__doen.tekenLijsten(); await w();
          return uit; }''')
        check('te laat, donker: de rode tekst van de datumregel heeft contrast 5,5 of meer', r.replace('.', '').isdigit() and float(r) >= 5.5, r)
        # Uitgesteld (12 dec): het woord tot in de accentkleur (lijst en bewerkscherm); in het blok Uitgesteld staat de
        # tot-regel op een eigen regel onder de datumregel.
        r = await pg.evaluate('''async () => { const w = (n) => new Promise((x) => setTimeout(x, n || 250));
          const dag = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return datumTekst(d); };
          handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'ut0001', velden: { naam: 'Uitgesteld proef', datum: dag(2), uitgesteld: dag(9) } }], gekozen)); afgeleid();
          lijstenStand.filter = 'alles'; window.__doen.toonScherm('doen'); window.__doen.tekenLijsten(); await w(200);
          const kop = document.querySelector('#doenLijst [data-blok="uitgesteld"] [data-klapkop]'); if (kop && !document.querySelector('.actierij[data-id="ut0001"]')) { kop.click(); await w(300); }
          const rij = document.querySelector('.actierij[data-id="ut0001"]'); let uit = 'geen regel';
          if (rij) { const wa = rij.querySelector('.wanneer'), tot = rij.querySelector('.uitgesteldtot'), tw = tot && tot.querySelector('.totwoord');
            const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(); const proef = document.createElement('span'); proef.style.color = acc; document.body.appendChild(proef); const accRgb = getComputedStyle(proef).color; proef.remove();
            const ia = wa && wa.querySelector('.wicoon'), ib = tot && tot.querySelector('.wicoon');
            actieOpenen('ut0001'); await w(300); const bt = document.getElementById('uitgesteldTekst'), pl = document.getElementById('uitstelPijlen'), vd = bt && bt.closest('.datumveld');
            const r1 = bt.getBoundingClientRect(), r2 = pl.getBoundingClientRect(), r3 = vd.getBoundingClientRect(), mid = (x) => (x.top + x.bottom) / 2;
            uit = [!!wa && !!tot && tot.getBoundingClientRect().top >= wa.getBoundingClientRect().bottom - 1, !tw && !!ia && !!ib && Math.abs(ia.getBoundingClientRect().left - ib.getBoundingClientRect().left) <= 1, !pl.hidden && r1.right <= r2.left + 1 && Math.abs(mid(r2) - mid(r3)) <= 2 && r2.right <= r3.right + 1, !!tot && getComputedStyle(tot).fontSize === getComputedStyle(wa).fontSize].join();
            bewerkStand.oud = null; actieDicht(); }
          handelen(metDoel([{ actie: 'weg', soort: 'item', id: 'ut0001' }], gekozen)); afgeleid(); window.__doen.tekenLijsten(); await w();
          return uit; }''')
        check('Uitgesteld: de uitstelregel onder de datumregel, even groot, de iconen recht onder elkaar (14 dec: geen woord tot); in het bewerkscherm de pijlen rechts in het veld, midden, de tekst ervoor', r == 'true,true,true,true', r)
        check('geen fouten op de pagina', not pagefout, pagefout)
        await b.close()

asyncio.run(main())
print('\n' + ('GEEN FOUTEN' if not fouten else f'{len(fouten)} FOUT(EN): ' + ', '.join(fouten)))
sys.exit(1 if fouten else 0)
