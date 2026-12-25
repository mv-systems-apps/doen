#!/usr/bin/env python3
"""Maakt proefb.html: deel B van de tweede OneDrive-proef (onedrive-proef2.md). Tijdelijk, geen onderdeel van de app.
De pagina krijgt de echte code van de nieuwe sync uit doen.html (kern, toestel, toestelopslag, verkeer), met alleen
de map op OneDrive en de naam van de opslag op het toestel vervangen. Draai dit opnieuw na elke wijziging van die code."""
import re, hashlib, base64, os
HIER = os.path.dirname(os.path.abspath(__file__))
html = open(os.path.join(HIER, 'doen.html'), encoding='utf-8').read()
def stuk(begin, eind):
    a = html.index(begin); b = html.index(eind, a); return html[a:b + len(eind)]
code = (stuk('/* == blok Synckern ==', '/* == einde Synckern == */') + '\n' + stuk('/* == blok Synctoestel ==', '/* == einde Synctoestel == */') + '\n' +
        stuk('/* == module Toestelopslag van de nieuwe sync ==', '/* == einde module Toestelopslag van de nieuwe sync == */') + '\n' +
        stuk('/* == module OneDrive van de nieuwe sync ==', '/* == einde module OneDrive van de nieuwe sync == */') + '\n')
def vervang(oud, nieuw):
    global code
    assert code.count(oud) == 1, (oud, code.count(oud)); code = code.replace(oud, nieuw)
vervang("const VERKEER_BASIS = '/me/drive/special/approot:/v2/1/'", "const VERKEER_BASIS = '/me/drive/special/approot:/proef2/v2/1/'")
vervang("const SCHIL_DB = 'doen-sync'", "const SCHIL_DB = 'doen-proef2'")
assert '</script' not in code
versie = re.search(r"versie ([0-9A-Z]+-[0-9]+)", open(os.path.join(HIER, 'ontwerp.md'), encoding='utf-8').read()).group(1)
proef = open(os.path.join(HIER, 'proef-b.js'), encoding='utf-8').read().replace('@VERSIE@', versie)
script = "\n'use strict';\n" + code + proef
kop = '''<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-@HASH@'; style-src 'unsafe-inline'; connect-src https://graph.microsoft.com https://*.1drv.com https://*.microsoftpersonalcontent.com https://*.sharepoint.com https://*.livefilestore.com; base-uri 'none'; form-action 'none'">
<meta name="robots" content="noindex">
<title>OneDrive-proef 2 · deel B</title>
<style>
  body { font: 15px/1.4 system-ui, sans-serif; margin: 12px; color: #111; background: #fff; }
  h1 { font-size: 18px; margin: 0 0 8px; }
  .knoppen { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
  button, input { font: inherit; padding: 8px 10px; border: 1px solid #888; border-radius: 6px; background: #f3f3f3; color: #111; }
  button.hoofd { background: #1a5fb4; color: #fff; border-color: #1a5fb4; }
  button:disabled { opacity: .5; }
  input { width: 9em; background: #fff; }
  pre { white-space: pre-wrap; word-break: break-word; font: 12px/1.35 ui-monospace, monospace; background: #f6f6f6; padding: 8px; border-radius: 6px; margin: 6px 0; }
  @media (prefers-color-scheme: dark) { body { background: #111; color: #eee; } pre { background: #1c1c1c; } button, input { background: #2a2a2a; color: #eee; border-color: #666; } input { background: #111; } }
</style>
</head>
<body>
<h1>OneDrive-proef 2 · deel B</h1>
<div id="status">Bezig…</div>
<pre id="stand"></pre>
<div class="knoppen">
  <button class="hoofd" id="tik" type="button" disabled>Tik</button>
  <button id="nul" type="button" disabled>Teller op nul</button>
  <button id="kenmerk" type="button" disabled>Meet kenmerken</button>
  <button id="b7" type="button" disabled>B7 · 300 bestanden</button>
</div>
<div class="knoppen">
  <button id="b6" type="button" disabled>B6 · Gooi mijn briefje weg</button>
  <button id="b5" type="button" disabled>B5 · Beschadig de opslag</button>
  <button id="herstel" type="button" disabled>Herstel</button>
  <button id="toch" type="button" disabled>Toch herstellen</button>
</div>
<div class="knoppen">
  <input id="andere" type="text" maxlength="8" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="id van het andere toestel">
  <button id="b4" type="button" disabled>B4 · Word dubbelganger</button>
  <button id="kopie" type="button" disabled>Kopiëren</button>
  <button id="ruim" type="button" disabled>Opruimen</button>
</div>
<pre id="log"></pre>
<script>'''
h = base64.b64encode(hashlib.sha256(script.encode('utf-8')).digest()).decode()
uit = kop.replace('@HASH@', h) + script + '</script>\n</body>\n</html>\n'
open(os.path.join(HIER, 'proefb.html'), 'w', encoding='utf-8').write(uit)
print('proefb.html:', len(uit), 'tekens, versie', versie)
