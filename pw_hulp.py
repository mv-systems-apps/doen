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
  for (const id of ['c0001', 'c0002']) { const m = leegModel(); m.map = { naam: id }; modellen.set(id, m); }
  gekozen = 'c0001';
  handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l0001', velden: { naam: 'Tuin', fav: '1', notitie: 'Bonnetjes in de la', link: 'https://example.org/tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l0002', velden: { naam: 'Boodschappen' } },
    { actie: 'nieuw', soort: 'item', id: 'i0001', velden: { naam: 'Gras maaien', lijst: 'l0001', datum: v } }, { actie: 'nieuw', soort: 'item', id: 'i0002', velden: { naam: 'Heg knippen', lijst: 'l0001', datum: wk, herhaal: 'week', notitie: 'Schaar uit de schuur', link: 'https://example.org/heg', prio: 'hoog' } },
    { actie: 'nieuw', soort: 'item', id: 'i0003', velden: { naam: 'Melk', lijst: 'l0002', vast: '1' } }, { actie: 'nieuw', soort: 'item', id: 'i0004', velden: { naam: 'Recept', soort: 'notitie', notitie: 'Pasta' } },
    { actie: 'nieuw', soort: 'item', id: 'i0005', velden: { naam: 'Lamp vervangen', klaar: v + 'T09:00' } }, { actie: 'nieuw', soort: 'item', id: 'i0006', velden: { naam: 'Band plakken', klaar: v + 'T08:00', notitie: 'Ventiel' } }], 'c0001'));
  afgeleid(); lijstenStand.filter = 'alles'; toonScherm('doen'); tekenLijsten(); }"""

# De nieuwe app in de browser: de echte sync met de echte opslag (IndexedDB), op de nagebootste OneDrive uit verkeer-tests.cjs. De bron
# begint met lege gegevens. Eerst openen , dan NIEUW, dan de gegevens, dan VERSTUURD: daarna is alles op "OneDrive" en
# wacht er niets, zoals in het echt. window.__mis: wat de sync niet kon verwerken.
import os
_V = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'verkeer-tests.cjs'), encoding='utf-8').read()
def _stuk(begin, eind): a = _V.index(begin); return _V[a:_V.index(eind, a)]
_NEP = ("let OP_NAAM = 0; const even = () => Promise.resolve(); " + _stuk('const NUMMER = ', 'const even = ') + _stuk('const tekstBytes', '/* Eén toestel: een eigen')).replace('/v2/1/', '/v2/proefnr1/')

NIEUW = "async () => { const nepMaak = (KT) => { " + _NEP + "\nreturn drive(); };" + r"""
  proefLos();
  const G = 'https://graph.microsoft.com/v1.0', nep = window.__nep = nepMaak(Date.now()), echt = window.fetch;
  const antw = (status, j) => ({ ok: status < 300, status, headers: { get: () => null }, json: async () => j, text: async () => '' });
  window.fetch = async (u, i) => {
    u = String(u); nep.nu = Date.now();
    if (u.startsWith('https://download/')) return nep.download(u);
    if (!u.startsWith(G)) return echt(u, i);
    if (/\/v2:\/children/.test(u)) return antw(200, { value: [{ name: 'proefnr1' }] });
    return /\/v2\/proefnr1\/|\/items\//.test(u) ? nep.haal(u.slice(G.length), i) : antw(404, {});
  };
  toegang = async () => 'nep';
  const naam = 'doen-proefapp-browsertest', mis = window.__mis = [];
  await new Promise((ja) => { const q = indexedDB.deleteDatabase(naam); q.onsuccess = q.onerror = q.onblocked = ja; });
  await kvSet('auth', { refresh: 'x', aangemeldOp: Date.now() }); proefNet.aan = true;
  const oud = Date.UTC(2020, 0, 1), veld = (w) => [w, oud, 'omzet'], begin = [Synckern.recordMaak({ id: 'zaad0', v: { lijst: veld('00000'), soort: veld('item') }, t: { naam: { o: [veld('Begin')], g: [] } } }).record];
  const b = bronMaak({ schil: schilMaak(naam), profiel: proefProfiel, nu: () => Date.now(), tijdstip: () => tijdstipTekst(new Date()), nieuwId: nieuweId, eerste: async () => begin,
    zichtbaar: () => true, straks: (f, ms) => setTimeout(f, ms), veranderd: proefScherm(proefVanBuiten), meld: proefScherm(proefMeld), niet: (r) => { mis.push(...r); },
    net: { haal: proefHaal, download: proefDownload, loop: () => performance.now(), map: async () => ({ map: 'proefnr1' }), wekker: (f, ms) => { const id = setTimeout(f, ms); return () => clearTimeout(id); },
      online: () => true, mobiel: () => false, sync: proefScherm(proefSync) } });
  const reden = await b.open(); if (reden) throw new Error('bron: ' + reden);
  proefBron = b;
  for (let i = 0; i < 400 && !b.sync().compleet; i++) await new Promise((r) => setTimeout(r, 25));
  if (!b.sync().compleet) throw new Error('niet compleet: ' + JSON.stringify(b.sync()));
  gekoppeld = proefGekoppeld(); proefModel(); handelen([{ actie: 'weg', soort: 'item', b: '', id: 'zaad0' }]);
  toonScherm('doen'); tekenAlles(); proefTekenen(); }"""

VERSTUURD = r"""async () => { for (let i = 0; i < 1200; i++) { const s = proefBron.sync(); if (!s.wacht) return true; if (!s.bezig) proefBron.nu(); await new Promise((r) => setTimeout(r, 25)); }
  throw new Error('niet verstuurd: ' + JSON.stringify(proefBron.sync())); }"""

# Voor test-opmaak: een model dat de test zelf maakt en met modellen.set een map geeft, hoort daarna bij die map; pasToe erop is dan een
# gewone handeling. De nieuwe app maakt zijn modellen zelf (alleen te lezen).
# window.__d is window.__doen met die hulp erin.
MAPHULP = r"""() => { const echt = window.__doen, van = new Map();
  const nepKaart = (kaart) => new Proxy(kaart, { get: (k, naam) => (naam === 'set' ? (b, m) => { if (m && m.items) van.set(m, b); return k; } : naam === 'get' ? (b) => { const m = k.get(b); if (m && m.items) van.set(m, b); return m; } : naam === 'delete' ? () => true : typeof k[naam] === 'function' ? k[naam].bind(k) : k[naam]) });
  const pasToe = (m, h) => { if (!van.has(m)) throw new Error('pasToe op een onbekend model'); handelen([Object.assign({ b: van.get(m) }, h)]); };
  /* Het bewerkscherm bewaart vanzelf: elke controle begint met ac1 zoals hij was (zonder datum, open), in Zonder map. */
  const fris = () => { const r = centraalModel.items.get('ac1'), wil = { notitie: '#Ronnie', soort: '', klaar: '', datum: '', herhaal: '', herhaalNa: '', prio: '', vast: '', inbox: '', link: '', lijst: '' }; if (gekozen) { gekozen = ''; afgeleid(); }
    if (r) handelen(Object.keys(wil).filter((v) => (r[v] || '') !== wil[v]).map((v) => ({ actie: 'zet', soort: 'item', b: '', id: 'ac1', veld: v, oud: r[v] || '', nieuw: wil[v] }))); };
  const openen = (id, b) => { if (id === 'ac1' && bewerkStand.id !== 'ac1') fris(); return echt.actieOpenen(id, b); };
  /* Een map zoals hij in het model staat. */
  window.__kaart = (id, velden) => Object.assign({ id, naam: '', notitie: '', link: '', kleur: '', fav: '', vast: '', prio: '', tags: '', extra: {} }, velden);
  window.__d = new Proxy(echt, { get: (o, naam) => (naam === 'pasToe' ? pasToe : naam === 'actieOpenen' ? openen : naam === 'modelVan' ? (b) => { const m = echt.modelVan(b); if (m) van.set(m, b); return m; } : naam === 'model' ? (van.set(echt.model, ''), echt.model) : naam === 'modellen' ? nepKaart(modellen) : o[naam]) }); }"""
