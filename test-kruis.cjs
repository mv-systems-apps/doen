/* Kruistest tussen versies (13 dec 2026, uit de vergelijking met Thuis): draait bij elke push. Deze versie en een eerdere
   lezen en schrijven elkaars bestand, twee keer:
   - tegen de vorige push (VORIGE_REF, anders origin/main als die anders is dan HEAD, anders HEAD^): wat nu op de
     apparaten staat;
   - tegen de laatste versie met een ander bestandsformaat (de ouder van de laatste commit die FORMAAT wijzigde), als dat
     een andere is: een apparaat dat de formaatwissel nog niet heeft.
   Zelfde FORMAAT: de eerdere versie leest het bestand van deze zonder kapotte regels, schrijft het met dezelfde gegevens
   terug en een ronde zonder wijzigingen schrijft niets; deze leest wat de eerdere schreef.
   Ander FORMAAT: de eerdere versie weigert het bestand van deze (nieuwer-formaat, schrijft dus niets) en deze leest het
   bestand van de eerdere (een omzetting in MIGRATIES).
   Gebruik: node test-kruis.cjs   (APP=<pad> voor deze versie; VORIGE=<pad naar een doen.html> in plaats van git) */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const HIER = __dirname;
const APP = process.env.APP || path.join(HIER, 'doen.html');
const git = (...a) => execFileSync('git', a, { cwd: HIER, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
const probeer = (...a) => { try { return git(...a).trim(); } catch (e) { return ''; } };

function kern(html) {
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n');
  const m = /\/\* == kern == \*\/([\s\S]*?)\/\* == einde kern == \*\//.exec(scripts);
  if (!m) throw new Error('kernblok ontbreekt');
  class VasteDatum extends Date { constructor(...a) { super(...(a.length ? a : [2026, 10, 26, 12, 0])); } static now() { return new VasteDatum().getTime(); } }
  const ctx = vm.createContext({ TextDecoder, Intl, Map, Set, Date: VasteDatum, JSON, URL });
  vm.runInContext(m[1] + '\n;this.__k = { leesBestand, schrijfBestand, synchroniseer, FORMAAT };', ctx);
  return ctx.__k;
}

let fouten = 0;
function controle(naam, ok, detail) {
  console.log((ok ? '  ok   ' : '  FOUT ') + naam + (ok || detail === undefined ? '' : ' — ' + detail));
  if (!ok) fouten++;
}
/* JSON met de sleutels op volgorde: gelijk = dezelfde gegevens (een veld dat een versie niet kent, schrijft hij achteraan). */
function vast(tekst) {
  const sorteer = (x) => (Array.isArray(x) ? x.map(sorteer) : x && typeof x === 'object'
    ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorteer(x[k])])) : x);
  return JSON.stringify(sorteer(JSON.parse(tekst)), null, 1);
}
function verschil(a, b) {
  const ra = a.split('\n'), rb = b.split('\n');
  const i = ra.findIndex((r, k) => r !== rb[k]);
  return i === -1 ? 'langer: ' + JSON.stringify(rb.slice(ra.length).join('\n').slice(0, 200)) : 'regel ' + (i + 1) + ': ' + JSON.stringify(ra[i]) + ' werd ' + JSON.stringify(rb[i]);
}

/* Een mapbestand met van elke soort de velden (verzonnen gegevens). De klok van de test staat op 26 nov 2026. */
const DELEN = {
  map: { id: 'mp0001', naam: 'Huis' },
  lijsten: [{ id: 'ls0001', naam: 'Tuin' }, { id: 'ls0002', naam: 'Klussen' }],
  items: {
    ab0001: { naam: 'Heg knippen', lijst: 'ls0001', datum: '2026-11-27', herhaal: 'week', notitie: 'Schaar uit de schuur\n- handschoenen\n#tuin', prio: 'hoog' },
    ab0002: { naam: 'Verf kopen', lijst: 'ls0002', vast: '1', link: 'https://example.com/verf' },
    ab0003: { naam: 'Idee voor de schuur', soort: 'notitie', notitie: '*Let op:* eerst meten' },
    ab0004: { naam: 'Kraan gemaakt', klaar: '2026-11-25T09:00', volg: '1' },
    ab0005: { naam: 'Later bekijken', uitgesteld: '1' }
  },
  archief: { ar0001: { naam: 'Gras gemaaid', tijd: '2026-11-20T10:00', notitie: 'ook de randen', datum: '2026-11-20', herhaal: 'week' } }
};

function kruis(label, VORIG, NIEUW) {
  console.log('\n' + label + ': formaat ' + VORIG.FORMAAT + ', deze versie ' + NIEUW.FORMAAT);
  const begin = NIEUW.leesBestand(JSON.stringify(Object.assign({ versie: NIEUW.FORMAAT }, DELEN)));
  controle('deze versie leest het voorbeeld', begin.ok && !begin.model.kapot.length, begin.ok ? begin.model.kapot.map((x) => JSON.stringify(x)).join('; ') : begin.reden + ' ' + (begin.detail || ''));
  if (!begin.ok) return;
  const tekstNieuw = NIEUW.schrijfBestand(begin.model);
  if (VORIG.FORMAAT === NIEUW.FORMAAT) {
    const r = VORIG.leesBestand(tekstNieuw);
    controle('de eerdere versie leest het bestand van deze', r.ok, r.reden);
    if (!r.ok) return;
    controle('… zonder kapotte regels', !r.model.kapot.length, r.model.kapot.map((x) => JSON.stringify(x)).join('; '));
    const terug = VORIG.schrijfBestand(r.model);
    controle('… en schrijft het met dezelfde gegevens terug (niets weg of anders)', vast(terug) === vast(tekstNieuw), verschil(vast(tekstNieuw), vast(terug)));
    const s = VORIG.synchroniseer(tekstNieuw, [], new Date(2026, 10, 26, 12, 0));
    controle('… een ronde zonder wijzigingen op de eerdere versie schrijft niets', s.ok && !s.gewijzigd, s.ok ? 'gewijzigd' : s.reden);
    const n = NIEUW.leesBestand(terug);
    controle('deze versie leest wat de eerdere schreef, met dezelfde gegevens', n.ok && vast(NIEUW.schrijfBestand(n.model)) === vast(tekstNieuw), n.ok ? verschil(vast(tekstNieuw), vast(NIEUW.schrijfBestand(n.model))) : n.reden);
    const s2 = NIEUW.synchroniseer(terug, [], new Date(2026, 10, 26, 12, 0));
    controle('… en een ronde zonder wijzigingen op deze versie schrijft niets', s2.ok && !s2.gewijzigd, s2.ok ? 'gewijzigd' : s2.reden);
  } else {
    const r = VORIG.leesBestand(tekstNieuw);
    controle('ander formaat: de eerdere versie weigert het bestand van deze (schrijft er niets in)', !r.ok && r.reden === 'nieuwer-formaat', r.ok ? 'gelezen' : r.reden);
    const s = VORIG.synchroniseer(tekstNieuw, [{ actie: 'zet', soort: 'item', id: 'ab0002', veld: 'naam', oud: 'Verf kopen', nieuw: 'Verf en kwasten' }], new Date(2026, 10, 26, 12, 0));
    controle('… ook een ronde met een wijziging schrijft niets', !s.ok, 'de ronde ging door');
    const oud = VORIG.leesBestand(JSON.stringify(Object.assign({ versie: VORIG.FORMAAT }, DELEN)));
    controle('de eerdere versie leest het voorbeeld in haar eigen formaat', oud.ok, oud.reden + ' ' + (oud.detail || ''));
    if (!oud.ok) return;
    const n = NIEUW.leesBestand(VORIG.schrijfBestand(oud.model));
    controle('deze versie leest het bestand van de eerdere (omzetting in MIGRATIES)', n.ok && !n.model.kapot.length, n.ok ? 'kapotte regels' : n.reden);
    if (n.ok) controle('… en houdt alle gegevens (namen van items, lijsten en archief)', ['ab0001', 'ab0002', 'ab0003', 'ab0004', 'ab0005'].every((id) => n.model.items.has(id) && n.model.items.get(id).naam === DELEN.items[id].naam) && n.model.lijsten.size === 2 && n.model.archief.has('ar0001'));
  }
}

const NIEUW = kern(fs.readFileSync(APP, 'utf8'));
if (process.env.VORIGE) {
  kruis('opgegeven bestand', kern(fs.readFileSync(process.env.VORIGE, 'utf8')), NIEUW);
} else {
  const hoofd = probeer('rev-parse', 'HEAD');
  if (!hoofd) { console.log('  FOUT geen git-geschiedenis: de kruistest kan de vorige versie niet ophalen'); process.exit(1); }
  /* De vorige push. */
  const nul = /^0+$/;
  let ref = process.env.VORIGE_REF && !nul.test(process.env.VORIGE_REF) ? probeer('rev-parse', process.env.VORIGE_REF + '^{commit}') : '';
  if (!ref) { const om = probeer('rev-parse', 'origin/main'); ref = om && om !== hoofd ? om : probeer('rev-parse', 'HEAD^'); }
  const bij = (c) => { try { return git('show', c + ':doen.html'); } catch (e) { return ''; } };
  const gezien = new Set();
  if (ref && bij(ref)) { gezien.add(ref); kruis('vorige push (' + ref.slice(0, 7) + ')', kern(bij(ref)), NIEUW); }
  else controle('de vorige push is op te halen uit git', false, 'geen eerdere commit gevonden (ondiepe kopie? haal de hele geschiedenis op)');
  /* De laatste versie met een ander formaat. */
  const wissel = probeer('log', '-n', '1', '--format=%H', '-G', "const FORMAAT = '", 'HEAD', '--', 'doen.html');
  const voor = wissel ? probeer('rev-parse', wissel + '^') : '';
  if (voor && !gezien.has(voor) && bij(voor)) {
    const V = kern(bij(voor));
    if (V.FORMAAT !== NIEUW.FORMAAT) kruis('laatste versie met een ander formaat (' + voor.slice(0, 7) + ')', V, NIEUW);
  } else if (!voor) controle('de laatste versie met een ander formaat is op te halen uit git', false, 'niet gevonden (ondiepe kopie?)');
}
console.log('\n' + (fouten ? fouten + ' FOUT(EN)' : 'GEEN FOUTEN'));
process.exit(fouten ? 1 : 0);
