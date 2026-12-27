#!/usr/bin/env python3
"""Maakt proefe.html: de toets van heen en terug met een echt backupbestand (stap D1 deel 3). Tijdelijk, geen onderdeel van de app.
De pagina krijgt de echte kern uit doen.html en het lezen van een lokale backup. Draai dit opnieuw na elke wijziging van die code."""
import re, hashlib, base64, os
HIER = os.path.dirname(os.path.abspath(__file__))
html = open(os.path.join(HIER, 'doen.html'), encoding='utf-8').read()
def stuk(begin, eind):
    assert html.count(begin) == 1 and html.count(eind) == 1, (begin, eind)
    return html[html.index(begin):html.index(eind)]
code = stuk('/* == kern == */', '/* == einde kern == */') + '\n' + stuk("const LOKAAL_SOORT = 'doen-lokaal';", 'async function lokaalMaken() {')
assert '</script' not in code
versie = re.search(r"versie ([0-9A-Z]+-[0-9]+)", open(os.path.join(HIER, 'ontwerp.md'), encoding='utf-8').read()).group(1)
proef = open(os.path.join(HIER, 'proef-e.js'), encoding='utf-8').read().replace('@VERSIE@', versie)
script = "\n'use strict';\n" + code + proef
kop = '''<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-@HASH@'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Toets met een backup</title>
<style>
  :root{color-scheme:light dark;--rand:#8884;--goed:#2a8a4a;--anders:#c77700}
  body{font:17px/1.4 system-ui,sans-serif;margin:0;padding:12px 14px 40px;max-width:720px}
  h1{font-size:20px;margin:4px 0 12px}
  .knoppen{display:flex;gap:8px;margin:0 0 16px}
  button{font:inherit;min-height:48px;padding:0 16px;border:1px solid var(--rand);border-radius:6px;background:transparent;color:inherit}
  button.hoofd{font-weight:600}
  button:disabled{opacity:.4}
  #uitslag{font-size:22px;font-weight:600;margin:0 0 12px;min-height:31px}
  .goed{color:var(--goed)} .anders{color:var(--anders)}
  table{border-collapse:collapse;width:100%}
  td{border-top:1px solid var(--rand);padding:9px 6px;vertical-align:top;overflow-wrap:anywhere}
  td:last-child{text-align:right;white-space:nowrap}
</style>
</head>
<body>
<h1>Toets met een backup</h1>
<div class="knoppen">
  <button class="hoofd" id="kies" type="button">Backup kiezen</button>
  <button id="kopie" type="button" disabled>Kopiëren</button>
</div>
<input type="file" id="bestand" accept=".json,application/json" hidden>
<p id="uitslag" role="status"></p>
<table><tbody id="rijen"></tbody></table>
<script>'''
hash_ = base64.b64encode(hashlib.sha256(script.encode('utf-8')).digest()).decode()
open(os.path.join(HIER, 'proefe.html'), 'w', encoding='utf-8').write(kop.replace('@HASH@', hash_) + script + '</script>\n</body>\n</html>\n')
print('proefe.html', versie, len(script))
