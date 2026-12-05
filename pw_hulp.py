"""Gedeelde hulp voor de browsertests (test-opmaak.py, test-prestaties.py, test-toegankelijk.py): wachten tot het
scherm klaar is, zoals stil() in tests/hulp-dom.cjs. KORT gaat als init-script mee in de pagina en houdt de korte
timers (≤ 60 ms) en animatieframes van de app bij; stil(pg, n) wacht minstens n ms en daarna tot er niets meer
openstaat (drie keer achter elkaar), hooguit max ms. Bewuste wachttijden blijven wait_for_timeout."""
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
