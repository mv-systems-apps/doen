"""Een nieuwe versie vraagt één keer om herladen, niet twee keer (29 nov).
De oude service worker bedient de pagina uit de cache en ververst die op de achtergrond (stale-while-revalidate).
Na Herladen staat de nieuwe pagina er dus al, terwijl de nieuwe service worker (andere cachenaam) pas daarna klaar is
en wacht. Die wachtende worker hoort dan stil over te nemen (de pagina is al de nieuwe versie), zonder een tweede
melding "Nieuwe versie beschikbaar".

  python3 test-sw-eenkeer.py            (vanuit de map van de app)
  APP=<map> python3 test-sw-eenkeer.py  (een andere versie van de app)
"""
import asyncio, http.server, threading, functools, os, re, sys, shutil, tempfile
from playwright.async_api import async_playwright

MAP = os.environ.get('APP') or os.path.dirname(os.path.abspath(__file__))
if os.path.basename(MAP) == 'tests': MAP = os.path.dirname(MAP)
WERK = tempfile.mkdtemp(prefix='doen-eenkeer-')
for f in os.listdir(MAP):
    if os.path.isfile(os.path.join(MAP, f)) and not f.endswith(('.py', '.cjs', '.md')): shutil.copy(os.path.join(MAP, f), WERK)
APP, SW = os.path.join(WERK, 'doen.html'), os.path.join(WERK, 'sw-doen.js')
TEKST, SWTEKST = open(APP, encoding='utf-8').read(), open(SW, encoding='utf-8').read()
OUD = re.search(r'Versie ([0-9A-F]{7}-[0-9A-F]{3})', TEKST).group(1)
NIEUW = OUD[:8] + 'FFF'
CV = int(re.search(r'const CACHE_VERSION = (\d+);', SWTEKST).group(1))

fouten = []
def check(naam, echt, verwacht):
    ok = echt == verwacht
    print(f"  {'ok  ' if ok else 'FOUT'} {naam}: {echt!r}" + ('' if ok else f" — verwacht {verwacht!r}"))
    if not ok: fouten.append(naam)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=WERK)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASIS = f'http://127.0.0.1:{srv.server_address[1]}/'
STEMPEL = "() => (document.getElementById('app-version-stamp') || {}).textContent || ''"
MELDING = "() => !!document.getElementById('m-versie')"

async def wacht(pg, js, ms):
    for _ in range(ms // 200):
        if await pg.evaluate(js): return True
        await pg.wait_for_timeout(200)
    return await pg.evaluate(js)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto(BASIS + 'doen.html')
        await pg.evaluate("() => navigator.serviceWorker.ready")
        await pg.reload(); await pg.wait_for_timeout(800)
        check('de service worker bedient de pagina', await pg.evaluate("() => !!navigator.serviceWorker.controller"), True)
        # Een nieuwe versie op de server: ander stempel en een andere cachenaam (zoals update_cache_version.py).
        open(APP, 'w', encoding='utf-8').write(TEKST.replace('Versie ' + OUD, 'Versie ' + NIEUW))
        open(SW, 'w', encoding='utf-8').write(SWTEKST.replace('const CACHE_VERSION = %d;' % CV, 'const CACHE_VERSION = %d;' % (CV + 1)))
        # Openen: de oude worker geeft de oude pagina en ververst de cache op de achtergrond; daarna de melding.
        await pg.reload(); await pg.wait_for_timeout(500)
        check('eerst nog de oude versie (uit de cache)', await pg.evaluate(STEMPEL), 'Versie ' + OUD)
        check('dan de melding "Nieuwe versie beschikbaar"', await wacht(pg, MELDING, 8000), True)
        async with pg.expect_navigation(timeout=15000):
            await pg.click('#m-versie .knop')
        await pg.wait_for_timeout(500)
        check('na één keer Herladen: de nieuwe versie', await pg.evaluate(STEMPEL), 'Versie ' + NIEUW)
        # De nieuwe worker wordt nu pas klaar: geen tweede melding, en hij neemt stil over.
        overgenomen = await wacht(pg, "async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.active && /sw-doen\\.js/.test(r.active.scriptURL) && !r.waiting && !r.installing && (await caches.keys()).includes('doen-v%d')); }" % (CV + 1), 10000)
        await pg.evaluate("() => checkAppUpdate()"); await pg.wait_for_timeout(1500)
        check('geen tweede melding om te herladen', await pg.evaluate(MELDING), False)
        check('de nieuwe service worker heeft stil overgenomen', overgenomen, True)
        await b.close()
    srv.shutdown()
    shutil.rmtree(WERK, ignore_errors=True)
    print("\n" + ("GEEN FOUTEN" if not fouten else f"{len(fouten)} FOUT(EN): " + ', '.join(fouten)))
    sys.exit(1 if fouten else 0)

asyncio.run(main())
