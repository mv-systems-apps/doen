"""Gedeelde hulp voor de browsertests (test-opmaak.py, test-prestaties.py, test-toegankelijk.py): wachten tot het
scherm klaar is, zoals stil() in tests/hulp-dom.cjs. KORT gaat als init-script mee in de pagina en houdt de korte
timers (≤ 60 ms) en animatieframes van de app bij; stil(pg, n) wacht minstens n ms en daarna tot er niets meer
openstaat (drie keer achter elkaar), hooguit max ms. Bewuste wachttijden blijven wait_for_timeout.
VOORBEELD: verzonnen gegevens (twee mappen, lijsten, acties met notitie en link) voor test-toegankelijk en de
opmaakcontroles op die gegevens in test-opmaak."""
import asyncio, time

KORT = """(() => {
  const kort = new Set(), st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window);
  window.setTimeout = (f, ms, ...a) => {
    if (!(+ms <= 60)) return st(f, ms, ...a);
    const id = st(() => { kort.delete(id); if (typeof f === 'function') f(...a); }, ms); kort.add(id); return id;
  };
  window.clearTimeout = (id) => { kort.delete(id); ct(id); };
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window), fr = new Set();
  window.requestAnimationFrame = (f) => { const id = raf((t) => { fr.delete(id); f(t); }); fr.add(id); return id; };
  window.cancelAnimationFrame = (id) => { fr.delete(id); caf(id); };
  window.__kortOpen = () => kort.size + fr.size;
})();"""


async def stil(pg, minimum=20, maximum=2000):
    await pg.wait_for_timeout(minimum)
    eind = time.monotonic() + maximum / 1000
    rustig = 0
    while time.monotonic() < eind:
        try: open_ = await pg.evaluate('() => (window.__kortOpen ? window.__kortOpen() : 0)')
        except Exception: return
        if open_ == 0:
            rustig += 1
            if rustig >= 3: return
        else: rustig = 0
        await asyncio.sleep(0.004)

# Verzonnen gegevens: twee mappen, lijsten, acties met notitie en link, een notitie, iets in Gedaan en Archief.
VOORBEELD = r"""async () => { gekoppeld = true; await kvSet('auth', { refresh: 'x', aangemeldOp: Date.now() });
  const v = datumTekst(new Date()), wk = weekVan(v);
  handelen([{ actie: 'nieuw', soort: 'map', id: 'c0001', velden: { naam: 'Huis', kleur: 'groen', fav: '1', link: 'https://example.org/huis' } }, { actie: 'nieuw', soort: 'map', id: 'c0002', velden: { naam: 'Vereniging', kleur: 'kobalt' } }]);
  for (const id of ['c0001', 'c0002']) { const m = leegModel(); m.map = { naam: id }; modellen.set(id, m); kopieen.set(id, { formaat: FORMAAT, tekst: '{}', eTag: '' }); }
  gekozen = 'c0001';
  handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l0001', velden: { naam: 'Tuin', fav: '1', notitie: 'Bonnetjes in de la', link: 'https://example.org/tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l0002', velden: { naam: 'Boodschappen' } },
    { actie: 'nieuw', soort: 'item', id: 'i0001', velden: { naam: 'Gras maaien', lijst: 'l0001', datum: v } }, { actie: 'nieuw', soort: 'item', id: 'i0002', velden: { naam: 'Heg knippen', lijst: 'l0001', datum: wk, herhaal: 'week', notitie: 'Schaar uit de schuur', link: 'https://example.org/heg', prio: 'hoog' } },
    { actie: 'nieuw', soort: 'item', id: 'i0003', velden: { naam: 'Melk', lijst: 'l0002', vast: '1' } }, { actie: 'nieuw', soort: 'item', id: 'i0004', velden: { naam: 'Recept', soort: 'notitie', notitie: 'Pasta' } },
    { actie: 'nieuw', soort: 'item', id: 'i0005', velden: { naam: 'Lamp vervangen', klaar: v + 'T09:00' } }, { actie: 'nieuw', soort: 'item', id: 'i0006', velden: { naam: 'Band plakken', klaar: v + 'T08:00', notitie: 'Ventiel' } }], 'c0001'));
  afgeleid(); ((l) => handelen(l.flatMap((a) => { const r = itemVan(a), m = modelVan(a.b || ''); return [Object.assign({ actie: 'archief', soort: 'archief', b: a.b, id: archiefId(r.id) }, archiefVelden(m, r)), { actie: 'weg', soort: 'item', b: a.b, id: a.id }]; })))(acties.filter((a) => a.id === 'i0006')); lijstenStand.filter = 'alles'; lijstenStand.dicht.delete('gedaan'); toonScherm('doen'); tekenLijsten(); }"""
