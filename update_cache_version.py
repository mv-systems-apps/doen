#!/usr/bin/env python3
"""
Hoogt de cache-versie in sw-doen.js met 1 op, zodat gebruikers na een update de
nieuwste bestanden krijgen.

Het VERSIESTEMPEL in doen.html hoogt dit script niet op. Dat gaat met de hand,
zoals de gedeelde conventies het voorschrijven: een script verhoogt het stempel
ook bij een wijziging die niemand hoeft te zien, en dan staat er een
nieuwe-versie-melding tegenover niets.

Dit script deed dat eerder wél, met een goede reden: het stempel werd vergeten,
en dan ziet de updatecontrole geen nieuwe versie en blijft de melding uit. Die
reden is nu afgedekt door check_app.py in apps-basis, dat waarschuwt zodra
doen.html is gewijzigd terwijl het stempel nog op de oude waarde staat --
zowel vóór het committen als wanneer de laatste commit het heeft laten staan.
Dus: dit script voor de cachenaam, check_app.py als vangnet voor het stempel.

Verder zet het de versie en het formaat in de statusregel van ontwerp.md. Daarnaast zet het de hash van het
script in de CSP van doen.html (script-src zonder 'unsafe-inline',
conventies.md); alleen dat: python3 update_cache_version.py --alleen-hash

Gebruik:
    python3 update_cache_version.py
    python3 ../apps-basis/check_app.py doen.html --basis ../apps-basis

Verwacht dat dit script in dezelfde map staat als sw-doen.js (of pas SW_PATH
hieronder aan).
"""

import re
import sys
from pathlib import Path

SW_PATH = Path(__file__).parent / "sw-doen.js"
VERSION_RE = re.compile(r"const CACHE_VERSION = (\d+);")


HTML_PATH = Path(__file__).parent / "doen.html"
CSP_HASH_RE = re.compile(r"(script-src 'self')((?: 'sha256-[A-Za-z0-9+/]{43}=')+|( 'unsafe-inline'))")


def script_hash():
    """Zet de hash van het eigen script in de CSP van doen.html (conventies.md: script-hash in plaats van
    'unsafe-inline'). Na elke wijziging in het script nodig; check_app.py weigert een verkeerde hash."""
    import base64, hashlib
    text = HTML_PATH.read_text(encoding="utf-8")
    scripts = re.findall(r"<script>([\s\S]*?)</script>", text)
    hashes = " ".join("'sha256-" + base64.b64encode(hashlib.sha256(t.encode("utf-8")).digest()).decode() + "'" for t in scripts)
    new_text, n = CSP_HASH_RE.subn(lambda m: m.group(1) + " " + hashes, text, count=1)
    if n != 1:
        print("Kon script-src in de CSP van doen.html niet vinden.", file=sys.stderr)
        sys.exit(1)
    if new_text != text:
        HTML_PATH.write_text(new_text, encoding="utf-8")
        print("Script-hash in de CSP van doen.html bijgewerkt.")
    else:
        print("Script-hash in de CSP van doen.html klopt al.")


ONTWERP_PATH = Path(__file__).parent / "ontwerp.md"
STATUS_RE = re.compile(r"^Status \(\d{1,2}-\d{1,2}-\d{4}\): in gebruik, versie [0-9A-F]+-[0-9A-F]+, formaat [0-9A-F]+-[0-9A-F]+\.", re.M)


def ontwerp_status():
    """Zet in ontwerp.md de statusregel op het versiestempel en het formaat uit doen.html, met de datum van vandaag
    (review techniek punt 14: met de hand liep hij achter). Een kerntest controleert dat ze gelijk zijn."""
    import datetime
    html = HTML_PATH.read_text(encoding="utf-8")
    versie = re.search(r'id="app-version-stamp">Versie ([0-9A-F]+-[0-9A-F]+)<', html)
    formaat = re.search(r"const FORMAAT = '([0-9A-F]+-[0-9A-F]+)';", html)
    if not versie or not formaat or not ONTWERP_PATH.exists():
        print("Kon versie, formaat of ontwerp.md niet vinden.", file=sys.stderr)
        sys.exit(1)
    d = datetime.date.today()
    tekst = ONTWERP_PATH.read_text(encoding="utf-8")
    nieuw, n = STATUS_RE.subn(f"Status ({d.day}-{d.month}-{d.year}): in gebruik, versie {versie.group(1)}, formaat {formaat.group(1)}.", tekst, count=1)
    if n != 1:
        print("Kon de statusregel in ontwerp.md niet vinden.", file=sys.stderr)
        sys.exit(1)
    if nieuw != tekst:
        ONTWERP_PATH.write_text(nieuw, encoding="utf-8")
        print(f"ontwerp.md: versie {versie.group(1)}, formaat {formaat.group(1)}.")


def stempel_controle():
    """Het versiestempel in doen.html moet hexadecimaal zijn (0-9 en A-F; review technische schuld punt 11). Anders een
    duidelijke melding, met de volgende geldige versie na de laatst gecommitte (als git die kent), en niets gewijzigd."""
    import subprocess
    html = HTML_PATH.read_text(encoding="utf-8")
    m = re.search(r'id="app-version-stamp">Versie ([^<]*)<', html)
    if not m:
        print("Kon het versiestempel in doen.html niet vinden.", file=sys.stderr)
        sys.exit(1)
    versie = m.group(1)
    if re.fullmatch(r"[0-9A-F]+-[0-9A-F]+", versie):
        return
    advies = ""
    try:
        oud = subprocess.run(["git", "show", "HEAD:doen.html"], cwd=HTML_PATH.parent, capture_output=True, text=True, check=True).stdout
        v = re.search(r'id="app-version-stamp">Versie ([0-9A-F]+)-([0-9A-F]+)<', oud)
        if v:
            volgend = format(int(v.group(2), 16) + 1, "X").rjust(len(v.group(2)), "0")
            advies = f" Na {v.group(1)}-{v.group(2)} komt {v.group(1)}-{volgend}."
    except Exception:
        pass
    print(f"Versie {versie}: alleen 0-9 en A-F (hexadecimaal).{advies} Er is niets gewijzigd.", file=sys.stderr)
    sys.exit(1)


def main():
    stempel_controle()
    if not SW_PATH.exists():
        print(f"Kan {SW_PATH} niet vinden.", file=sys.stderr)
        sys.exit(1)

    text = SW_PATH.read_text(encoding="utf-8")
    match = VERSION_RE.search(text)
    if not match:
        print("Kon CACHE_VERSION niet vinden in sw-doen.js.", file=sys.stderr)
        sys.exit(1)

    old_version = int(match.group(1))
    new_version = old_version + 1
    new_text = VERSION_RE.sub(f"const CACHE_VERSION = {new_version};", text, count=1)

    SW_PATH.write_text(new_text, encoding="utf-8")
    script_hash()
    ontwerp_status()
    print(f"Cache-versie bijgewerkt: doen-v{old_version} -> doen-v{new_version}")
    print("Het versiestempel in doen.html is NIET aangeraakt: dat gaat met de hand.")
    print("Vergeet niet doen.html en sw-doen.js samen opnieuw te uploaden.")


if __name__ == "__main__":
    if sys.argv[1:] == ["--alleen-hash"]:
        stempel_controle()
        script_hash()
    else:
        main()
