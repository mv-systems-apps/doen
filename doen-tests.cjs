/* Controles voor doen.html, met node:   node doen-tests.cjs
   Met APP=<pad> een andere versie controleren (bijvoorbeeld de vorige), om te
   laten zien dat een nieuwe controle daar faalt. Exitcode 1 bij een fout.

   De functies worden uit de scripts van doen.html geknipt en los uitgevoerd,
   zodat de tests geen browser nodig hebben. Een test waarvan de naam begint met "regel:" bewaakt een bewuste regel in
   de brontekst (veiligheid, één plek voor kleuren en iconen, geen dode CSS); de andere controleren gedrag, of lezen de
   CSS als eigenschappen (cssRegel), niet als letterlijke tekst. In de mutatieloop zet mutaties.py MUTATIE=1. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const APP = process.env.APP || path.join(__dirname, 'doen.html');
const html = fs.readFileSync(APP, 'utf8');
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n');

let goed = 0, fout = 0;
function controle(naam, fn) {
  try {
    const r = fn();
    if (r === true) { goed++; return; }
    fout++; console.log('FOUT  ' + naam + (r === false || r === undefined ? '' : ' — ' + r));
  } catch (e) {
    fout++; console.log('FOUT  ' + naam + ' — ' + e.message);
  }
}
function gelijk(a, b) { return a === b ? true : 'verwacht ' + JSON.stringify(b) + ', kreeg ' + JSON.stringify(a); }

/* Knipt "function naam(...) { ... }" uit de scripts, door accolades te tellen. */
function functieBron(naam) {
  const m = new RegExp('function\\s+' + naam + '\\s*\\(').exec(scripts);
  if (!m) throw new Error('functie ' + naam + ' niet gevonden');
  let i = scripts.indexOf('{', m.index), diep = 0;
  for (let j = i; j < scripts.length; j++) {
    if (scripts[j] === '{') diep++;
    else if (scripts[j] === '}' && --diep === 0) return scripts.slice(m.index, j + 1);
  }
  throw new Error('functie ' + naam + ' niet afgesloten');
}
function laad(...namen) {
  const mapStand = vm.createContext({ btoa: (s) => Buffer.from(s, 'binary').toString('base64'), TextEncoder });
  vm.runInContext(namen.map(functieBron).join('\n'), mapStand);
  return mapStand;
}

/* ---------- browserherkenning ---------- */
const UA = {
  edgeAndroid: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 EdgA/131.0.2903.87',
  chromeAndroid: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  samsung: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
  edgeDesktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.86'
};
controle('Edge op Android heet Edge (niet Chrome)', () => gelijk(laad('browserNaam').browserNaam(UA.edgeAndroid), 'Edge'));
controle('Chrome op Android heet Chrome', () => gelijk(laad('browserNaam').browserNaam(UA.chromeAndroid), 'Chrome'));
controle('Samsung Internet herkend', () => gelijk(laad('browserNaam').browserNaam(UA.samsung), 'Samsung Internet'));
controle('Edge op Windows heet Edge', () => gelijk(laad('browserNaam').browserNaam(UA.edgeDesktop), 'Edge'));

/* ---------- opslag: alleen de app-map (stap 4) ---------- */
controle('regel: aanmelden: eigen app-registratie, alleen de app-map en offline_access (geen User.Read, geen hele OneDrive)', () =>
  gelijk([(scripts.match(/const CLIENT_ID = '([^']+)'/) || [])[1], (scripts.match(/const SCOPE = '([^']+)'/) || [])[1]].join('|'), '16777d58-ea38-4f39-b837-9674a49c99a4|Files.ReadWrite.AppFolder offline_access'));
controle('regel: opslag: adressen in de app-map; geen deellink, /shares of /drives meer', () =>
  (/\/me\/drive\/special\/approot/.test(scripts) && !/\/shares\/|\/drives\/|deellink|deelSleutel|wieBenIk/.test(scripts) && !/id="deellink"/.test(html)) || 'nog een spoor van de gedeelde map');

/* ---------- notitieknoppen (29 nov) ---------- */
controle('notitie: datum, regel bovenaan en onderaan (een lege regel wordt hergebruikt; cursor op de nieuwe regel), tag (8 dec: # op een nieuwe laatste regel, één keer)', () => {
  const c = laad('tweeCijfers', 'datumKort', 'regelErbij');
  c.Event = function Event(t) { this.type = t; }; c.cursorInBeeld = () => {}; c.setTimeout = () => 0; c.bijFormaat = () => {}; c.bijFormaatEven = () => {}; // het schuiven zelf: opmaaktest
  const vak = (v) => ({ value: v, sel: -1, focus() {}, setSelectionRange(a) { this.sel = a; }, dispatchEvent(e) { this.ev = e.type; }, scrollHeight: 0 });
  const dk = c.datumKort(new Date(2026, 2, 5));
  c.Date = class extends Date { constructor() { super(2026, 2, 5); } };
  const r = (start, waar) => { const v = vak(start); c.regelErbij(v, waar); return JSON.stringify(v.value) + '@' + v.sel + v.ev; };
  return gelijk([dk, r('a', 'datum'), r('\na', 'datum'), r('', 'datum'), r('05-03 ', 'datum'), r('05-03\na', 'datum'), r('a', 'tag'), r('a\n', 'tag'), r('', 'tag'), r('a\n#', 'tag')].join(' '),
    '05-03  "05-03 \\na"@6input "05-03 \\na"@6input "05-03 "@6input "05-03 "@6input "05-03 \\na"@6input "a\\n#"@3input "a\\n#"@3input "#"@1input "a\\n#"@3input');
});

controle('regel: iconen op één plek (review techniek punt 5): elke tekening in ICOON met zijn plaatshouders, en geen varianten door de tekst te bewerken', () => {
  const t = (/const ICOON = \{([\s\S]*?)\n\};/.exec(scripts) || [])[1] || '';
  const regels = t.split('\n').filter((r) => /^\s+\w+: \{/.test(r));
  const mis = regels.filter((r) => (/ m: /.test(r) !== /§/.test(r)) || (/ w: /.test(r) !== /‡/.test(r)) || (/ k: /.test(r) && !/¤/.test(r))).map((r) => r.trim().split(':')[0]);
  const bewerk = (scripts.match(/\.replace(All)?\((ACCENT|\/#[0-9A-Fa-f]{6}\/g|'width="\d+" height="\d+"'|\/width="\d+" height="\d+"\/|'stroke-width="[\d.]+"')/g) || []);
  return (regels.length >= 30 && !mis.length && !bewerk.length) || JSON.stringify({ regels: regels.length, mis, bewerk });
});
controle('regel: ook de laatste losse tekeningen in ICOON (8 dec, review punt 5): buiten ICOON alleen de families met eigen rekenwerk (ster, prio, svgIcoon, map, lijst, blaadje)', () => {
  const buiten = scripts.replace(/const ICOON = \{[\s\S]*?\n\};/, '');
  const los = buiten.split('\n').filter((r) => r.includes("'<svg"));
  const nieuw = ['WOLK', 'KLAPPIJL', 'KLAPPIJL_OPEN', 'RONDJE_LEEG', 'RONDJE_VOL', 'PIN', 'LIJSTPLUS', 'PLUS_RONDJE', 'OOG', 'PUNTJES', 'PLUS', 'VINKVAK', 'VINKVAK_AAN', 'PIJL_VOLGENDE', 'LIJST_VOL'];
  const tabel = (/const ICOON = \{[\s\S]*?\n\};/.exec(scripts) || [''])[0], mist = nieuw.filter((n) => !new RegExp('\\n  ' + n + ': \\{').test(tabel));
  return (los.length === 7 && !mist.length) || JSON.stringify({ los: los.map((r) => r.trim().slice(0, 40)), mist });
});
controle('niet in een frame van een andere site: dan is de pagina verborgen; als eigen venster niet (13 dec)', () => {
  const m = /try\{if\(window\.top!==window\.self\)document\.documentElement\.hidden=true\}catch\(e\)\{document\.documentElement\.hidden=true\}/.exec(html);
  if (!m) return 'de regel staat er niet';
  const proef = (maak) => { const doc = { documentElement: { hidden: false } }, c = vm.createContext({ document: doc }); maak(c); vm.runInContext(m[0], c); return doc.documentElement.hidden; };
  const eigen = proef((c) => { c.window = c; c.self = c; c.top = c; c.window.self = c; c.window.top = c; });
  const inFrame = proef((c) => { c.window = { top: {}, self: null }; c.window.self = c.window; });
  const dicht = proef((c) => { c.window = { get top() { throw new Error('geen toegang'); }, self: {} }; });
  return (eigen === false && inFrame === true && dicht === true && html.indexOf(m[0]) < html.indexOf('const KLEUR')) || [eigen, inFrame, dicht].join();
});
controle('icoon(): het herhaalicoon neemt de gevraagde kleur over, zonder kleur de tekstkleur (13 dec)', () => {
  const tabel = (/const ICOON = \{[\s\S]*?\n\};/.exec(scripts) || [''])[0], acc = ((/const KLEUR = Object\.freeze\(\{[\s\S]*?\n\}\);/.exec(scripts) || [''])[0]) + '\n' + ((/const ACCENT = [^;]*;/.exec(scripts) || [''])[0]);
  const c = vm.createContext({}); const fn = (/function icoon\(naam, o = \{\}\) \{[\s\S]*?\n\}/.exec(scripts) || [''])[0];
  vm.runInContext(acc + '\n' + tabel + '\n' + fn + '\nthis.icoon = icoon;', c);
  const paars = c.icoon('HERHAAL_IC', { kleur: '#7B3FB0' });
  return (paars.includes('stroke="#7B3FB0"') && c.icoon('HERHAAL_IC').includes('stroke="currentColor"')) || paars;
});
controle('icoon(): zonder opties het standaardicoon; maat, kleur en dikte vervangen alleen hun eigen plaatshouder', () => {
  const tabel = (/const ICOON = \{[\s\S]*?\n\};/.exec(scripts) || [''])[0], acc = ((/const KLEUR = Object\.freeze\(\{[\s\S]*?\n\}\);/.exec(scripts) || [''])[0]) + '\n' + ((/const ACCENT = [^;]*;/.exec(scripts) || [''])[0]);
  const c = vm.createContext({}); const fn = (/function icoon\(naam, o = \{\}\) \{[\s\S]*?\n\}/.exec(scripts) || [''])[0]; /* functieBron struikelt over de standaardwaarde {} */
  vm.runInContext(acc + '\n' + tabel + '\n' + fn + '\nthis.icoon = icoon; this.ACCENT = ACCENT;', c);
  const kaal = c.icoon('KRUIS'), groot = c.icoon('KRUIS', { maat: 31 }), rood = c.icoon('KRUIS', { kleur: '#AA0000' }), dik = c.icoon('KRUIS', { dikte: '3.3' }), wit = c.icoon('VINK_WIT');
  const ok = /width="24" height="24"/.test(kaal) && kaal.includes('stroke="' + c.ACCENT + '"') && !/[§¤‡]/.test(kaal)
    && /width="31" height="31"/.test(groot) && groot.includes('viewBox="0 0 24 24"') && groot.replace(/31/g, '24') === kaal
    && rood.includes('stroke="#AA0000"') && !rood.includes(c.ACCENT) && /width="24"/.test(rood)
    && dik.includes('stroke-width="3.3"') && dik.replace('3.3', '2') === kaal
    && wit.includes('stroke="#FFFFFF"') && wit.includes('stroke-width="2.6"')
    && !/[{}]/.test(c.icoon('ACTIE_VOL')) && c.icoon('ACTIE_VOL').includes('#FFFFFF') && c.icoon('INBOX_KLEIN').includes('#0A6570');
  return ok || [kaal, groot, rood, dik, wit, c.icoon('ACTIE_VOL')].join('\n');
});
controle('regel: toestandsobjecten (review techniek punt 8): elk veld dat ergens een waarde krijgt, staat in de declaratie', () => {
  const fout = [];
  for (const m of scripts.matchAll(/^const ([a-z]\w*) = \{/gm)) {
    let i = m.index + m[0].length, diep = 1, sleutels = new Set(), woord = '';
    for (; i < scripts.length && diep; i++) { // sleutels op het bovenste niveau van de objectliteral
      const c = scripts[i];
      if (c === "'" || c === '"' || c === '`') { const e = scripts.indexOf(c, i + 1); i = e; continue; }
      if ('{[('.includes(c)) diep++; else if ('}])'.includes(c)) diep--;
      else if (diep === 1 && c === ':' && woord) sleutels.add(woord);
      woord = /\w/.test(c) ? (/\w/.test(scripts[i - 1]) ? woord + c : c) : (/\s/.test(c) ? woord : '');
    }
    const n = m[1];
    for (const a of scripts.matchAll(new RegExp('(?<![.\\w$])' + n + '\\.(\\w+)\\s*(?:=(?!=)|\\+=|-=|\\+\\+|--)', 'g'))) if (!sleutels.has(a[1])) fout.push(n + '.' + a[1]);
    for (const a of scripts.matchAll(new RegExp('Object\\.assign\\(' + n + ', \\{([^}]*)\\}', 'g'))) for (const k of a[1].matchAll(/(?:^|, )(\w+)(?=[:,]|$)/g)) if (!sleutels.has(k[1])) fout.push(n + '.' + k[1] + ' (assign)');
  }
  return !fout.length || JSON.stringify([...new Set(fout)]);
});
controle('regel: opslagsleutels (review techniek punt 13): elke vaste sleutel die het script gebruikt, staat in ALLE_SLEUTELS (of KEUZES, kopie_…)', () => {
  const lijst = (naam) => [...((new RegExp('const ' + naam + ' = \\[([^\\]]*)\\]').exec(scripts) || ['', ''])[1].matchAll(/'([^']+)'/g))].map((m) => m[1]);
  const alle = new Set(lijst('ALLE_SLEUTELS'));
  const kb = (/const KEUZES = \{([\s\S]*?)\n\};/.exec(scripts) || ['', ''])[1];
  for (const m of kb.matchAll(/^  (\w+): \{/gm)) alle.add(m[1]);
  const gebruikt = new Set();
  for (const m of scripts.matchAll(/\b(?:kvSet|kvGet|kvDel|kvLees|bewaar)\('([^']+)'/g)) gebruikt.add(m[1]);
  for (const m of scripts.matchAll(/\b(?:st|store)\.(?:put|get|delete)\([^;]*?'(\w+)'\)/g)) gebruikt.add(m[1]);
  const mist = [...gebruikt].filter((k) => !alle.has(k) && k.indexOf('kopie_') !== 0);
  return (gebruikt.size >= 15 && !mist.length) || JSON.stringify({ mist, gebruikt: [...gebruikt] });
});
/* Alleen voor de eigen doen.html van de repo (ontwerp.md hoort bij die versie). */
const EIGEN_APP = path.resolve(APP) === path.join(__dirname, 'doen.html');
if (EIGEN_APP) controle('regel: ontwerp.md beschrijft de app zoals hij nu is (review 15 dec): geen datums of versienummers, behalve in de statusregel en in voorbeelden tussen aanhalingstekens (de geschiedenis staat in bouwlog.md)', () => {
  const regels = fs.readFileSync(path.join(__dirname, 'ontwerp.md'), 'utf8').split('\n').filter((r) => !r.startsWith('Status ('));
  const fout = regels.map((r) => r.replace(/"[^"]*"/g, '')).filter((r) => /\b\d{1,2} (nov|dec)\b|\bversies? [0-9A-F]{3,}/.test(r));
  return !fout.length || fout.length + ' regel(s): ' + fout.slice(0, 3).map((r) => r.slice(0, 80)).join(' | ');
});
if (EIGEN_APP) controle('regel: ontwerp.md (review techniek punt 14): de statusregel noemt het versiestempel en het formaat van doen.html', () => {
  const ontwerp = fs.readFileSync(path.join(__dirname, 'ontwerp.md'), 'utf8');
  const st = /^Status \(\d{1,2}-\d{1,2}-\d{4}\): in gebruik, versie ([0-9A-F]+-[0-9A-F]+), formaat ([0-9A-F]+-[0-9A-F]+)\./m.exec(ontwerp);
  const versie = (/id="app-version-stamp">Versie ([0-9A-F]+-[0-9A-F]+)</.exec(html) || [])[1], formaat = (/const FORMAAT = '([0-9A-F]+-[0-9A-F]+)';/.exec(scripts) || [])[1];
  return (!!st && st[1] === versie && st[2] === formaat) || JSON.stringify({ ontwerp: st && st.slice(1), versie, formaat });
});
/* Het palet, de icoontabel en icoon() los uitgevoerd (voor tests die tekeningen controleren, niet hun schrijfwijze). */
function iconenContext() {
  const kleur = (/const KLEUR = Object\.freeze\(\{[\s\S]*?\n\}\);/.exec(scripts) || [''])[0], acc = (/const ACCENT = [^;]*;/.exec(scripts) || [''])[0];
  const tabel = (/const ICOON = \{[\s\S]*?\n\};/.exec(scripts) || [''])[0], fn = (/function icoon\(naam, o = \{\}\) \{[\s\S]*?\n\}/.exec(scripts) || [''])[0];
  const rondje = (/const RONDJE = \{[\s\S]*?\n\};/.exec(scripts) || [''])[0];
  const c = vm.createContext({});
  vm.runInContext([kleur, acc, tabel, fn, rondje, 'this.icoon = icoon; this.ACCENT = ACCENT; this.KLEUR = KLEUR; this.RONDJE = typeof RONDJE === "undefined" ? null : RONDJE;'].join('\n'), c);
  return c;
}
/* ---------- CSS (review techniek punt 15) ---------- */
const CSS_SCHOON = ((/<style>([\s\S]*?)<\/style>/.exec(html) || [])[1] || '').replace(/\/\*[\s\S]*?\*\//g, '');
/* De eigenschappen van een selector (buiten @media), in volgorde samengevoegd: losser dan de tekst vastpinnen. */
function cssRegel(sel) {
  const uit = {}; let diep = 0, i = 0; const t = CSS_SCHOON;
  while (i < t.length) {
    const j = t.indexOf('{', i), k = t.indexOf('}', i);
    if (j === -1) break;
    if (k !== -1 && k < j) { diep = Math.max(0, diep - 1); i = k + 1; continue; }
    const kop = t.slice(i, j).trim();
    if (kop.startsWith('@')) { diep++; i = j + 1; continue; }
    const e = t.indexOf('}', j);
    if (!diep && kop.split(',').map((x) => x.trim()).includes(sel)) for (const d of t.slice(j + 1, e).split(';')) { const c = d.indexOf(':'); if (c > 0) uit[d.slice(0, c).trim()] = d.slice(c + 1).trim(); }
    i = e + 1;
  }
  return uit;
}
controle('update_cache_version.py: een versie met een niet-hexadecimale letter geeft een duidelijke melding en wijzigt niets (review 11)', () => {
  const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'doen-versie-')), bron = __dirname;
  for (const f of ['doen.html', 'sw-doen.js', 'ontwerp.md', 'update_cache_version.py']) fs.copyFileSync(path.join(bron, f), path.join(d, f));
  fs.writeFileSync(path.join(d, 'doen.html'), fs.readFileSync(path.join(d, 'doen.html'), 'utf8').replace(/Versie ([0-9A-F]+)-[0-9A-F]+</, 'Versie $1-0DG<'));
  const sw = fs.readFileSync(path.join(d, 'sw-doen.js'), 'utf8'), r = spawnSync('python3', [path.join(d, 'update_cache_version.py')], { encoding: 'utf8' });
  const ok = r.status === 1 && /0DG: alleen 0-9 en A-F/.test(r.stderr) && fs.readFileSync(path.join(d, 'sw-doen.js'), 'utf8') === sw;
  fs.rmSync(d, { recursive: true, force: true });
  return ok || 'status ' + r.status + ': ' + (r.stderr || '').trim();
});
controle('regel: één luisteraar voor een ander formaat (window en visualViewport; de rest via bijFormaat, review 10)', () =>
  gelijk([...scripts.matchAll(/addEventListener\('resize'/g)].length + '|' + /window\.addEventListener\('resize', formaatAnders\)/.test(scripts) + '|' + /visualViewport\.addEventListener\('resize', formaatAnders\)/.test(scripts), '2|true|true'));
controle('regel: CSS: elke klasse wordt ergens gezet (geen dode regels)', () => {
  const klassen = new Set([...CSS_SCHOON.replace(/\{[^{}]*\}/g, '{}').matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]));
  const woorden = new Set(), voeg = (t) => t.split(/\s+/).forEach((w) => w && woorden.add(w));
  for (const m of html.matchAll(/class="([^"]*)"/g)) voeg(m[1]);
  const teksten = (stuk) => [...stuk.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map((m) => m[1]);
  for (const m of scripts.matchAll(/className = ([^;]*);/g)) teksten(m[1]).forEach(voeg);
  for (const m of scripts.matchAll(/classList\.(?:add|remove|toggle|contains|replace)\(([^)]*)\)/g)) teksten(m[1]).forEach(voeg);
  for (const m of scripts.matchAll(/(?:klasse|naamKlasse|pijlKlasse|kopKlasse)\s*[:=]\s*([^,;})]*)/g)) teksten(m[1]).forEach(voeg);
  for (const m of scripts.matchAll(/klapPijl\(([^)]*)\)/g)) teksten(m[1]).forEach(voeg);
  for (const t of teksten(scripts)) for (const m of t.matchAll(/(?:^|[\s,(>:~+])\.([a-zA-Z][\w-]*)/g)) woorden.add(m[1]);
  const prefixen = [...scripts.matchAll(/'([\w-]+-)' \+/g)].map((m) => m[1]);
  /* Door het script samengesteld: 'melding ' + soort (info), en 'vonder ' + de sleutel van VEEG_ICOON. */
  const veeg = ((/const VEEG_ICOON = \{([\s\S]*?)\};/.exec(scripts) || ['', ''])[1]).replace(/\/\/[^\n]*/g, '');
  const samengesteld = ['info'].concat([...veeg.matchAll(/(?:^|,)\s*(?:\/\*[\s\S]*?\*\/\s*)?(?:get )?(\w+)(?:\(\))?\s*[:(]/g)].map((m) => m[1]));
  const dood = [...klassen].filter((k) => !woorden.has(k) && !samengesteld.includes(k) && !prefixen.some((p) => k.startsWith(p)));
  return (klassen.size > 150 && !dood.length) || 'nergens gezet: ' + dood.join(' ');
});
controle('regel: CSS: geen selector twee keer (zelfde @media); alleen het hoekenblok mag hoeken (border-radius, overflow, --r, --rk) later zetten', () => {
  const regels = []; let ctx = [], i = 0, t = CSS_SCHOON;
  while (i < t.length) {
    const j = t.indexOf('{', i), k = t.indexOf('}', i);
    if (j === -1 && k === -1) break;
    if (k !== -1 && (j === -1 || k < j)) { ctx.pop(); i = k + 1; continue; }
    const sel = t.slice(i, j).trim();
    if (sel.startsWith('@')) { ctx.push(sel); i = j + 1; continue; }
    const e = t.indexOf('}', j); regels.push({ ctx: ctx.join('|'), sel, body: t.slice(j + 1, e) }); i = e + 1;
  }
  const gezien = new Map(), fout = [];
  for (const r of regels) {
    if (r.ctx.startsWith('@keyframes')) continue;
    const sleutel = r.ctx + ' ' + r.sel;
    if (gezien.has(sleutel)) { const props = r.body.split(';').map((d) => d.split(':')[0].trim()).filter(Boolean); if (!props.every((p) => /^(border(-\w+)*-radius|overflow|--r|--rk)$/.test(p))) fout.push(r.sel); }
    gezien.set(sleutel, true);
  }
  return (regels.length > 300 && !fout.length) || 'dubbel: ' + fout.join(' | ');
});
/* ---------- donkere modus ---------- */
function donkerContext(tz) {
  const c = vm.createContext({ Intl, window: {}, document: {} });
  const plaatsen = (/const ZON_PLAATSEN = '[^']*';/.exec(scripts) || [''])[0];
  vm.runInContext(["const DONKER_STANDEN = ['uit', 'aan', 'systeem', 'tijd', 'zon'];", 'const ZON_VERSCHUIF = [-60, -30, 0, 30, 60];', 'const UUR_MIN = /^([01]\\d|2[0-3]):[0-5]\\d$/;',
    "const DONKER_EVEN = ['', 'licht', 'donker'];", "let donker = { stand: 'uit', van: '21:00', tot: '07:00', zonVan: 0, zonTot: 0, even: '' };", plaatsen, 'let zonPlaatsen = null;',
    ...['donkerLezen', 'plaatsVanTijdzone', 'zonTijden', 'donkerMomenten', 'systeemDonker', 'donkerNu', 'donkerVolgens', 'donkerKopie'].map(functieBron),
    'function eigenTijdzone() { return ' + JSON.stringify(tz || 'Europe/Amsterdam') + '; }',
    'this.zet = (o) => donkerLezen(o); this.stand = () => JSON.stringify(donker); this.donkerNu = donkerNu; this.zonTijden = zonTijden; this.plaats = plaatsVanTijdzone; this.kopie = donkerKopie;'].join('\n'), c);
  return c;
}
controle('donker: zonsop- en ondergang binnen 3 minuten van een onafhankelijke berekening (astral), ook zuidelijk en in de poolnacht', () => {
  const c = donkerContext(), uit = [];
  const ref = [['Europe/Amsterdam', [2026, 5, 21], '03:18', '20:06'], ['Europe/Amsterdam', [2026, 11, 21], '07:48', '15:28'], ['Europe/Amsterdam', [2026, 2, 20], '05:43', '17:53'],
    ['Asia/Kolkata', [2026, 11, 21], '00:42', '11:27'], ['Australia/Sydney', [2026, 11, 21], '18:41', '09:05']];
  const min = (hm) => +hm.slice(0, 2) * 60 + +hm.slice(3), dmin = (d) => d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
  const verschil = (a, b) => { const x = Math.abs(a - b) % 1440; return Math.min(x, 1440 - x); };
  for (const [tz, [j, m, d], op, onder] of ref) {
    const p = c.plaats(tz), z = c.zonTijden(new Date(j, m, d), p.lat, p.lon);
    if (!z || verschil(dmin(z.op), min(op)) > 3 || verschil(dmin(z.onder), min(onder)) > 3) uit.push(tz + ' ' + [j, m + 1, d].join('-') + ': ' + (z ? z.op.toISOString().slice(11, 16) + '/' + z.onder.toISOString().slice(11, 16) : 'null'));
  }
  const pool = c.plaats('Arctic/Longyearbyen') || { lat: 78.2, lon: 15.6 };
  if (c.zonTijden(new Date(2026, 11, 21), pool.lat, pool.lon) !== null) uit.push('poolnacht niet herkend');
  if (!c.plaats('Asia/Calcutta') || !c.plaats('Europe/Amsterdam') || c.plaats('Europe/Amsterdam').naam !== 'Amsterdam' || c.plaats('Nergens/Bestaat')) uit.push('tijdzonetabel');
  return !uit.length || uit.join('; ');
});
controle('donker: Op tijd (ook over middernacht), Zon met verschuiving, en het volgende wisselmoment', () => {
  const c = donkerContext(), uit = [];
  const t = (h, m, d = 5) => new Date(2026, 11, d, h, m);
  const kijk = (naam, nu, verwacht, wisselNaar) => { const r = c.donkerNu(nu); const w = r.wissel === null ? null : new Date(nu.getTime() + r.wissel);
    if (r.donker !== verwacht || (wisselNaar === null ? w !== null : !w || w.getTime() !== wisselNaar.getTime())) uit.push(naam + ': ' + r.donker + ' ' + (w ? w.toString().slice(4, 21) : 'null')); };
  c.zet({ stand: 'tijd', van: '21:00', tot: '07:00' });
  kijk('22:00', t(22, 0), true, t(7, 0, 6)); kijk('03:00', t(3, 0), true, t(7, 0)); kijk('12:00', t(12, 0), false, t(21, 0)); kijk('precies 21:00', t(21, 0), true, t(7, 0, 6));
  c.zet({ stand: 'tijd', van: '08:00', tot: '17:30' }); kijk('overdag donker', t(12, 0), true, t(17, 30)); kijk('avond', t(20, 0), false, t(8, 0, 6));
  c.zet({ stand: 'tijd', van: '07:00', tot: '07:00' }); kijk('gelijke tijden', t(12, 0), false, null);
  c.zet({ stand: 'aan' }); kijk('aan', t(12, 0), true, null); c.zet({ stand: 'uit' }); kijk('uit', t(23, 0), false, null);
  c.zet({ stand: 'onzin', van: '25:00', zonVan: 15 }); if (c.donkerNu(t(23, 0)).donker !== false || c.stand() !== JSON.stringify({ stand: 'uit', van: '21:00', tot: '07:00', zonVan: 0, zonTot: 0, even: '' })) uit.push('onbekende waarden niet terug naar de standaard: ' + c.stand());
  /* De tijdelijke stand (menu, knop, Alt+D) gaat voor de instelling, zonder wisselmoment; onzin is Volg instelling. */
  c.zet({ stand: 'aan', even: 'licht' }); kijk('aan, even licht', t(23, 0), false, null);
  c.zet({ stand: 'tijd', van: '21:00', tot: '07:00', even: 'donker' }); kijk('op tijd, even donker', t(12, 0), true, null);
  c.zet({ stand: 'tijd', van: '21:00', tot: '07:00', even: 'paars' }); kijk('even onzin: de instelling', t(12, 0), false, t(21, 0));
  /* Zon (Amsterdam, 5 dec): ondergang rond 15:31 UTC; met 30 min ervoor donker vanaf ongeveer 15:01 UTC. */
  const p = c.plaats('Europe/Amsterdam'), z = c.zonTijden(new Date(2026, 11, 5), p.lat, p.lon);
  c.zet({ stand: 'zon', zonVan: -30, zonTot: 60 });
  const voor = new Date(z.onder.getTime() - 31 * 6e4), na = new Date(z.onder.getTime() - 29 * 6e4), ochtend = new Date(z.op.getTime() + 59 * 6e4), laterOchtend = new Date(z.op.getTime() + 61 * 6e4);
  if (c.donkerNu(voor).donker || !c.donkerNu(na).donker) uit.push('zon −30 min');
  if (!c.donkerNu(ochtend).donker || c.donkerNu(laterOchtend).donker) uit.push('zon +60 min ochtend');
  if (Math.abs(c.donkerNu(voor).wissel - 6e4) > 1) uit.push('wissel zon ' + c.donkerNu(voor).wissel);
  return !uit.length || uit.join('; ');
});
/* Het kopscript in <head> (6 dec): zet donker vóór de eerste tekening, uit de kopie in localStorage. */
const KOP = (/<link rel="manifest" href="manifest\.json">\n<script>([\s\S]*?)<\/script>/.exec(html) || [])[1] || '';
/* Het kopscript draaien met een nagebootste opslag, systeeminstelling en klok; true als het donker zet. */
function kopDonker(opslag, nu, systeem) {
  const zet = new Set();
  class D extends Date { constructor(...a) { super(...(a.length ? a : [nu.getTime()])); } static now() { return nu.getTime(); } }
  const c = vm.createContext({ Date: D, localStorage: { getItem: (k) => (Object.prototype.hasOwnProperty.call(opslag, k) ? opslag[k] : null) },
    matchMedia: (q) => ({ matches: q === '(prefers-color-scheme: dark)' && !!systeem }), document: { documentElement: { classList: { add: (k) => zet.add(k) } } } });
  vm.runInContext(KOP, c);
  return zet.has('donker');
}
controle('kopscript: in <head> direct na de manifest-link, klein, dezelfde sleutel; het grote script zet eerst klaar; tot dan onzichtbaar', () => {
  if (!KOP) return 'kopscript niet gevonden (direct na de manifest-link, in <head>)';
  if (html.indexOf('<script>' + KOP) > html.indexOf('</head>')) return 'kopscript staat niet in <head>';
  if (KOP.length >= 1200) return 'kopscript te groot: ' + KOP.length;
  if (KOP.indexOf("localStorage.getItem('doen.donker')") === -1) return 'kopscript leest een andere sleutel';
  const groot = (/<\/nav>\s*<script>\n'use strict';\n([^\n]*)/.exec(html) || [])[1];
  if (groot !== "document.documentElement.classList.add('klaar');") return 'eerste regel van het grote script: ' + groot;
  return /html:not\(\.klaar\) body\{visibility:hidden\}/.test(html) || 'regel html:not(.klaar) body{visibility:hidden} ontbreekt';
});
controle('kopscript: zelfde uitkomst als donkerNu voor alle standen, elke 10 minuten op vier dagen (ook zomertijd), systeem aan en uit; kapot is licht', () => {
  const c = donkerContext(), uit = [];
  let donkerGezien = 0, lichtGezien = 0;
  const standen = [{ stand: 'uit' }, { stand: 'aan' }, { stand: 'systeem' }, { stand: 'tijd', van: '21:00', tot: '07:00' }, { stand: 'tijd', van: '08:00', tot: '17:30' },
    { stand: 'tijd', van: '12:00', tot: '12:00' }, { stand: 'zon', zonVan: 0, zonTot: 0 }, { stand: 'zon', zonVan: -30, zonTot: 60 }, { stand: 'zon', zonVan: 60, zonTot: -60 },
    { stand: 'uit', even: 'donker' }, { stand: 'aan', even: 'licht' }, { stand: 'tijd', van: '21:00', tot: '07:00', even: 'licht' }, { stand: 'systeem', even: 'donker' }];
  for (const [j, m, dg] of [[2026, 11, 6], [2026, 5, 21], [2026, 2, 29], [2026, 9, 25]]) {
    const begin = new Date(j, m, dg);
    for (const st of standen) {
      c.zet(st);
      const opslag = { 'doen.donker': JSON.stringify(c.kopie(begin)) };
      for (const systeem of st.stand === 'systeem' ? [false, true] : [false]) {
        c.window.matchMedia = (q) => ({ matches: q === '(prefers-color-scheme: dark)' && systeem });
        let fout = 0, eerste = '';
        for (let min = 0; min < 24 * 60; min += 10) {
          const nu = new Date(j, m, dg, 0, min), k = kopDonker(opslag, nu, systeem), v = c.donkerNu(nu).donker;
          if (k) donkerGezien++; else lichtGezien++;
          if (k !== v) { fout++; if (!eerste) eerste = nu.toString().slice(4, 21) + ' kop ' + k + ' kern ' + v; }
        }
        if (fout) uit.push(JSON.stringify(st) + (systeem ? ' systeem donker' : '') + ' ' + begin.toDateString() + ': ' + fout + 'x, eerst ' + eerste);
      }
    }
  }
  delete c.window.matchMedia;
  /* De proef moet echt beide zien (anders bewijst hij niets). */
  if (donkerGezien < 500 || lichtGezien < 500) uit.push('proef ziet te weinig: donker ' + donkerGezien + ', licht ' + lichtGezien);
  const nacht = new Date(2026, 11, 6, 23, 0);
  for (const kapot of [undefined, '', '{', 'null', '[]', '"aan"', '{"s":"tijd","v":"21:00"}', '{"s":"zon"}', '{"s":"zon","z":{"2026-12-06":[1,"x"]}}', '{"s":"zon","z":{"2026-12-05":[0,1]}}', '{"s":"tijd","v":"25:00","t":"07:00"}']) {
    if (kopDonker(kapot === undefined ? {} : { 'doen.donker': kapot }, nacht, true)) uit.push('kapot gaf donker: ' + kapot);
  }
  return !uit.length || uit.slice(0, 4).join('; ');
});
controle('notitieknoppen: regel boven en regel onder zijn weg (10 dec): geen iconen, geen code', () => {
  return (!/REGEL_BOVEN|REGEL_ONDER|Regel bovenaan|Regel onderaan/.test(html) && /\[\['datum', 'Datum bovenaan', REGEL_DATUM\], \['tag', 'Tag', REGEL_TAG\], \['vet', 'Vet', REGEL_VET\], \['bol', 'Opsomming', REGEL_BOL\], \['num', 'Nummer', REGEL_NUM\], \['vink', 'Vinklijst', REGEL_VINK\]\];/.test(html)) || 'de knoppen of hun iconen staan er nog';
});

/* ---------- duur ---------- */
controle('duurTekst onder het uur', () => gelijk(laad('duurTekst').duurTekst(45 * 60000), '45 min'));
controle('duurTekst boven het uur', () => gelijk(laad('duurTekst').duurTekst(90 * 60000), '1 u 30 min'));
controle('duurTekst nooit negatief', () => gelijk(laad('duurTekst').duurTekst(-5 * 60000), '0 min'));

/* ---------- opbouw van de pagina ---------- */
controle('regel: tabbalk heeft precies Mappen, Lijsten, Gedaan en Instellingen (Gedaan derde, 7 dec; was Archief)', () => {
  const nav = (html.match(/<nav[\s\S]*?<\/nav>/) || [''])[0];
  const labels = [...nav.matchAll(/<button[^>]*aria-label="([^"]+)"/g)].map((m) => m[1]);
  return gelijk(labels.join('|'), 'Mappen|Lijsten|Gedaan|Instellingen');
});
controle('regel: nieuwe-versie-melding aanwezig, alleen op de eigen cache (doen-)', () => {
  if (!/async function checkAppUpdate\s*\(/.test(scripts)) return 'checkAppUpdate ontbreekt';
  return gelijk((scripts.match(/const CACHE_PREFIX = '([^']+)'/) || [])[1], 'doen-');
});
controle('regel: geen externe scripts', () => !/<script[^>]*\bsrc=/i.test(html) || 'er staat een <script src>');
/* localStorage wordt gedeeld met de andere apps op dit domein: alleen de kopie van Donker voor het kopscript (6 dec);
   de aanmelding en al het andere staan in IndexedDB. */
controle('regel: localStorage alleen voor de kopie van Donker (doen.donker), aanmelding nooit', () => {
  const sleutel = (/const DONKER_KOPIE = '([^']+)';/.exec(scripts) || [])[1];
  if (sleutel !== 'doen.donker') return 'DONKER_KOPIE is ' + sleutel;
  const gebruik = [...scripts.matchAll(/localStorage\.(\w+)\(([^,)]*)/g)].map((m) => m[1] + '(' + m[2]);
  /* removeItem: alleen de resten van de proef (doen-proef-…) opruimen. */
  return gelijk(gebruik.join(' '), "getItem('doen.donker' removeItem(k setItem(DONKER_KOPIE");
});
controle('regel: versiestempel aanwezig', () => /Versie [0-9A-F]{7}-[0-9A-F]{3}/.test(html));
controle('regel: verborgen blijft verborgen, ook met een eigen display', () =>
  /\[hidden\]\{display:none!important\}/.test(html) || 'regel [hidden]{display:none!important} ontbreekt');
controle('regel: opslag wordt vastgezet (navigator.storage.persist), en getoond bij App', () =>
  (/navigator\.storage\.persist\(\)/.test(scripts) && /id="appOpslag"/.test(html)) || 'persist of de regel bij App ontbreekt');
controle('regel: meldingen verdwijnen niet vanzelf, behalve via meldingTijdelijk (één timer; Ongedaan maken, ook na terugzetten, de lokale backup, Notitie gekopieerd (8 dec) en Bewaren als tekst (15 dec))', () => {
  /* Elke setTimeout(…) met zijn volledige argumenten (haakjes geteld), in welke schrijfwijze ook. */
  const timers = [];
  for (let i = scripts.indexOf('setTimeout('); i !== -1; i = scripts.indexOf('setTimeout(', i + 1)) {
    let diepte = 0, j = i + 'setTimeout'.length;
    for (; j < scripts.length; j++) { if (scripts[j] === '(') diepte++; else if (scripts[j] === ')' && --diepte === 0) break; }
    const stuk = scripts.slice(i, j + 1);
    if (/meldingWeg/.test(stuk)) timers.push({ i, stuk });
  }
  if (timers.length !== 1) return 'verwacht 1 timer die een melding weghaalt, gevonden: ' + timers.map((t) => t.stuk.slice(0, 60)).join(' | ');
  const f = /function meldingTijdelijk[^\n]*\n/.exec(scripts);
  const wie = [...scripts.matchAll(/meldingTijdelijk\((?!id\) \{)/g)].length;
  return (!!f && timers[0].i >= f.index && timers[0].i < f.index + f[0].length && wie === 6) || 'de timer staat niet in meldingTijdelijk, of die wordt niet precies 6 keer gebruikt (' + wie + ')';
});

controle('regel: alle meldingsnamen in één tabel M (geen dubbele waarden), nergens anders een losse \'m-…\'', () => {
  const m = /const M = Object\.freeze\(\{\n([\s\S]*?)\n\}\);/.exec(scripts);
  if (!m) return 'geen tabel M';
  const paren = m[1].split(',\n').map((r) => /^\s*([A-Za-z]+): '(m-[a-z0-9-]*)'$/.exec(r));
  if (paren.some((x) => !x)) return 'regel in M niet in de vorm naam: \'m-…\'';
  const waarden = paren.map((x) => x[2]), dubbel = waarden.filter((v, i) => waarden.indexOf(v) !== i);
  const buiten = scripts.slice(0, m.index) + scripts.slice(m.index + m[0].length);
  const los = buiten.match(/['"`]m-[a-z0-9-]*['"`]/g) || [];
  return (paren.length >= 30 && !dubbel.length && !los.length) || ('dubbel: ' + dubbel.join() + '; los: ' + los.join());
});
controle('regel: geen datums in het commentaar, ook niet in de CSS (review 15 dec): de geschiedenis staat in bouwlog.md; alleen voorbeelden tussen aanhalingstekens ("vr 18 dec")', () => {
  const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => (m[1].match(/\/\*[\s\S]*?\*\//g) || []).join('\n')).join('\n');
  const fout = scripts.split('\n').concat(css.split('\n')).filter((r) => /\b\d{1,2}(?: en \d{1,2})? (?:nov|dec)\b/.test(r.replace(/"[^"]*"/g, '')));
  return !fout.length || fout.length + ' regel(s): ' + fout.slice(0, 3).map((r) => r.trim().slice(0, 70)).join(' | ');
});
controle('regel: Escape op één plek (review 15 dec): de centrale luisteraar (die via de lagen doet wat de terugknop doet) en de lijst (terug naar het zoekvak); geen losse Escape-luisteraars erbij', () => {
  const n = (scripts.match(/key\s*[!=]==?\s*'Escape'/g) || []).length, centraal = /function bovensteLaag\(\)/.test(scripts) && /if \(e\.key !== 'Escape' \|\| e\.defaultPrevented\) return;\n  const a = document\.activeElement/.test(scripts);
  return (n === 2 && centraal) || ('Escape-vergelijkingen: ' + n + (centraal ? '' : ', geen centrale luisteraar'));
});
controle('regel: geen dubbele namen bovenin het script (29 nov: een tweede function met dezelfde naam vervangt stil de eerste, ook in de kern)', () => {
  const namen = [...scripts.matchAll(/^(?:async )?function ([A-Za-z0-9_$]+)|^(?:const|let|var) ([A-Za-z0-9_$]+)/gm)].map((m) => m[1] || m[2]);
  const dubbel = namen.filter((n, i) => namen.indexOf(n) !== i);
  return !dubbel.length || 'dubbel: ' + Array.from(new Set(dubbel)).join(', ');
});

controle('regel: sync: elk veld dat de code gebruikt staat in de declaratie, en elk gedeclareerd veld wordt gelezen (review 4 dec)', () => {
  const m = /^const sync = \{([\s\S]*?)\n\};/m.exec(scripts);
  if (!m) return 'declaratie van sync niet gevonden (const sync = { … }; over meerdere regels)';
  const decl = new Set([...m[1].replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([A-Za-z]+):/g)].map((x) => x[1]));
  const rest = scripts.replace(m[0], '');
  const gebruikt = new Set([...rest.matchAll(/\bsync\.([A-Za-z]+)/g)].map((x) => x[1]));
  const mist = [...gebruikt].filter((x) => !decl.has(x));
  /* Gelezen: minstens één gebruik dat geen toewijzing is (sync.x = …, maar niet ===). */
  const gelezen = (x) => [...rest.matchAll(new RegExp('\\bsync\\.' + x + '\\b(.{0,3})', 'g'))].some((g) => !/^\s*=[^=]/.test(g[1]));
  const ongelezen = [...decl].filter((x) => !gelezen(x));
  return (!mist.length && !ongelezen.length) || 'niet gedeclareerd: ' + mist.join(', ') + '; nooit gelezen: ' + ongelezen.join(', ');
});

controle('testhaak window.__doen: bevroren, niet te overschrijven, en elke naam bestaat in het script (review 4 dec)', () => {
  const m = /Object\.defineProperty\(window, '__doen', \{ value: Object\.freeze\(\{([\s\S]*?)\}\) \}\);/.exec(scripts);
  if (!m) return 'testhaak niet gevonden (Object.defineProperty(window, \'__doen\', { value: Object.freeze({ … }) }))';
  const getters = [...m[1].matchAll(/get (\w+)\(\) \{ return (\w+); \}/g)].map((x) => x[2]);
  const functies = m[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/get \w+\(\) \{ return \w+; \}/g, '').split(/[,\s]+/).filter(Boolean);
  const bestaat = (n) => new RegExp('^(?:async )?function ' + n + '\\(|^(?:const|let) ' + n + '\\b', 'm').test(scripts);
  const mist = getters.concat(functies).filter((n) => !bestaat(n));
  return (getters.length + functies.length >= 40 && !mist.length) || 'ontbreekt: ' + mist.join(', ') + ' (' + getters.length + ' getters, ' + functies.length + ' functies)';
});

/* ---------- Lijsten indelen: lijstenBlokken (puur; review 4 dec, punt 8) ---------- */
function blokkenOmgeving() {
  const Kk = kern();
  const opPrio = (/^const opPrio = [^\n]*$/m.exec(scripts) || [''])[0];
  if (!opPrio) throw new Error('opPrio niet gevonden');
  const ctx = vm.createContext({ actieGroep: Kk.actieGroep, inFilter: Kk.inFilter, totVandaag: Kk.totVandaag, opMorgen: Kk.opMorgen, SORTEER: new Intl.Collator('nl', { sensitivity: 'base', numeric: true }), sorteerDatum: false, Map, Set });
  vm.runInContext(opPrio + '\n' + functieBron('blokVolgorde') + '\n' + functieBron('uitgesteldStand') + '\n' + functieBron('lijstenBlokken') + '\n;this.__b = lijstenBlokken;', ctx);
  return ctx.__b;
}
const VDG = '2026-11-21';
const it = (id, x) => Object.assign({ id, naam: id, soort: '', open: true, vast: '', nieuw: false, b: 'm1', lijst: '', prio: '', datum: '', begin: '', eind: '', klaar: '', herhaal: '', rec: { op: '' }, notitie: '' }, x);
const stBasis = (x) => Object.assign({ acties: [], notities: [], toonActies: true, toonNotities: true, z: '', past: () => true, prioPast: () => true, filterAan: false, actief: 'alles', gekozen: 'm1', platLijst: false, vertrekt: new Map(), vandaag: VDG, lijsten: [{ id: 'l1', naam: 'Tuin' }, { id: 'l2', naam: 'Leeg' }], volgVan: () => new Map() }, x);
const blokSleutels = (r) => r.blokken.map((b) => b[0] + '=' + b[2].map((x) => x[0].id).join('+')).join(' ');
controle('lijstenBlokken: Vastgezet bovenaan, Nieuw eronder (niet dubbel), dan Lijst? en de lijsten; een lege lijst blijft bij Alles', () => {
  const B = blokkenOmgeving();
  const r = B(stBasis({ acties: [it('a', { vast: '1', lijst: 'l1' }), it('n', { inbox: true, vast: '1' }), it('b', { lijst: 'l1' }), it('c')] }));
  return gelijk(blokSleutels(r), 'vast=a nieuw=n lijst:=c lijst:l1=b lijst:l2=');
});
controle('lijstenBlokken: Uitgesteld (11 dec) onderaan bij Alles en Later, niet in zijn lijst, Vastgezet of Nieuw; terug op de dag; de eigen datum haalt niet terug (uitstellen wint); zoeken vindt het gewoon', () => {
  const B = blokkenOmgeving();
  const ac = [it('a', { lijst: 'l1' }), it('w1', { lijst: 'l1', uitgesteld: '1' }), it('w2', { lijst: 'l1', uitgesteld: '2026-11-25', vast: '1' }), it('w3', { uitgesteld: '2026-11-23', inbox: true }),
    it('t1', { lijst: 'l1', uitgesteld: '2026-11-21' }), it('t2', { lijst: 'l1', uitgesteld: '1', datum: '2026-11-20', begin: '2026-11-20', eind: '2026-11-20' }), it('g', { lijst: 'l1', uitgesteld: '1', open: false })];
  const alles = B(stBasis({ acties: ac, notities: [it('nw', { soort: 'notitie', uitgesteld: '1' })] }));
  const later = B(stBasis({ acties: ac, actief: 'later' })), nu = B(stBasis({ acties: ac, actief: 'nu' })), zoek = B(stBasis({ acties: ac, z: 'x', actief: '' }));
  return gelijk([blokSleutels(alles), alles.open.map((x) => x.id).join(), blokSleutels(later), blokSleutels(nu), blokSleutels(zoek)].join(' | '),
    'lijst:l1=a+t1 lijst:l2= uitgesteld=w3+w2+nw+t2+w1 | a,t1 | uitgesteld=w3+w2+t2+w1 |  | zoek=w2+t2+a+t1+w1+w3'); // zoeken: op datum (18 dec), zonder datum op naam
});
controle('lijstenBlokken: in een filter verdwijnen lege lijsten en Nieuw; Vastgezet blijft (ook buiten het filter)', () => {
  const B = blokkenOmgeving();
  const r = B(stBasis({ actief: 'nu', acties: [it('a', { vast: '1' }), it('n', { inbox: true }), it('b', { lijst: 'l1', datum: VDG, eind: VDG })] }));
  return gelijk(blokSleutels(r), 'vast=a lijst:l1=b');
});
controle('lijstenBlokken: Alles met Herhaal aan is ook een filter: geen lege lijsten (13 dec); zonder Herhaal wel', () => {
  const B = blokkenOmgeving(), ac = [it('h', { lijst: 'l1', herhaal: 'week', datum: VDG, eind: VDG }), it('g', { lijst: 'l1' })];
  return gelijk(blokSleutels(B(stBasis({ acties: ac, herhaal: true }))) + ' | ' + blokSleutels(B(stBasis({ acties: ac }))), 'lijst:l1=h | lijst:l1=h+g lijst:l2=');
});
controle('lijstenBlokken: Alleen morgen (13 dec) toont wat morgen afloopt, ook als morgen in de volgende week valt (dan zit het niet in Nu)', () => {
  const B = blokkenOmgeving(), zo = '2026-11-22', ma = '2026-11-23'; // VDG is een zaterdag; zondag is morgen, maandag niet
  const ac = [it('v', { lijst: 'l1', datum: VDG, eind: VDG }), it('m', { lijst: 'l1', datum: zo, eind: zo }), it('o', { lijst: 'l1', datum: ma, eind: ma }), it('z', { lijst: 'l1' })];
  const zondagVandaag = B(Object.assign(stBasis({ acties: [it('m2', { lijst: 'l1', datum: ma, eind: ma }), it('v2', { lijst: 'l1', datum: zo, eind: zo })], actief: 'nu', tweede: 'morgen' }), { vandaag: zo }));
  return gelijk(blokSleutels(B(stBasis({ acties: ac, actief: 'nu', tweede: 'morgen' }))) + ' | ' + blokSleutels(zondagVandaag), 'lijst:l1=m | lijst:l1=m2');
});
controle('lijstenBlokken: de tweede tik (17 dec): Later → alleen morgen (ook binnen de week; geen Uitgesteld), Ooit → alleen notities (ook geen vastgezette acties)', () => {
  const B = blokkenOmgeving(), zo = '2026-11-22'; // VDG is een zaterdag: zondag is morgen (nog in Nu)
  const ac = [it('m', { lijst: 'l1', datum: zo, eind: zo }), it('l', { lijst: 'l1', datum: '2026-12-20', eind: '2026-12-20' }), it('z', { lijst: 'l1' }), it('v', { vast: '1' }), it('w', { lijst: 'l1', uitgesteld: '1' })];
  const no = [it('n', { soort: 'notitie', lijst: 'l1' })];
  const later = B(stBasis({ acties: ac, actief: 'later' })), morgen = B(stBasis({ acties: ac, actief: 'later', tweede: 'morgen' }));
  const ooit = B(stBasis({ acties: ac, notities: no, actief: 'ooit' })), notities = B(stBasis({ acties: ac, notities: no, actief: 'ooit', tweede: 'notities' }));
  return gelijk([later, morgen, ooit, notities].map(blokSleutels).join(' | '), 'vast=v lijst:l1=l uitgesteld=w | vast=v lijst:l1=m | vast=v lijst:l1=z+n | lijst:l1=n');
});
controle('lijstenBlokken: zoeken en Eén lijst: één blok zonder kop, vastgezet eerst, geen apart Vastgezet', () => {
  const B = blokkenOmgeving();
  const a = [it('z1', { naam: 'Zaag', lijst: 'l1' }), it('v', { naam: 'Vast', vast: '1' }), it('a1', { naam: 'Appel' })];
  const zoek = B(stBasis({ z: 'a', acties: a })), plat = B(stBasis({ platLijst: true, acties: a }));
  return gelijk(blokSleutels(zoek) + ' | ' + blokSleutels(plat), 'zoek=v+a1+z1 | plat=v+a1+z1');
});
controle('lijstenBlokken: altijd op datum (18 dec), dezelfde datum en zonder datum op naam; belangrijk boven, onbelangrijk onder; notities erna', () => {
  const B = blokkenOmgeving();
  const a = [it('b', { naam: 'Bel', datum: '2026-11-25', eind: '2026-11-25' }), it('a', { naam: 'Aap', datum: '2026-11-30', eind: '2026-11-30' }), it('c', { naam: 'Cel', datum: '2026-11-25', eind: '2026-11-25' }),
    it('z', { naam: 'Zon' }), it('d', { naam: 'Dak' }), it('h', { naam: 'Hoog', prio: 'hoog' }), it('l', { naam: 'Laag', prio: 'laag' })];
  const n = [it('nt', { naam: 'Notitie', soort: 'notitie' })];
  return gelijk(blokSleutels(B(stBasis({ gekozen: '', acties: a, notities: n }))), 'zonder=h+b+c+a+d+z+l+nt');
});
controle('lijstenBlokken: Nieuw nieuwste eerst; binnen dezelfde minuut de volgorde van toevoegen (volgVan)', () => {
  const B = blokkenOmgeving();
  const a = [it('n1', { inbox: true, rec: { op: '2026-11-21T09:00' } }), it('n2', { inbox: true, rec: { op: '2026-11-21T10:00' } }), it('n3', { inbox: true, rec: { op: '2026-11-21T10:00' } })];
  const r = B(stBasis({ acties: a, volgVan: () => new Map([['n2', 0], ['n3', 1]]) }));
  return gelijk(r.blokken[0][0] + '=' + r.blokken[0][2].map((x) => x[0].id).join('+'), 'nieuw=n3+n2+n1');
});
controle('lijstenBlokken: gedane staan in geen blok (het tabblad Gedaan, 7 dec); wat nog vertrekt staat nog open', () => {
  const B = blokkenOmgeving();
  const a = [it('g1', { open: false, klaar: '2026-11-20T10:00' }), it('w', { open: false, klaar: '2026-11-21T09:00' })];
  const n = [it('gn', { soort: 'notitie', open: false, klaar: '2026-11-19T10:00' })];
  const r = B(stBasis({ gekozen: '', acties: a, notities: n, vertrekt: new Map([['w', {}]]) }));
  const inBlok = r.blokken.flatMap((b) => b[2].map((x) => x[0].id));
  return gelijk(inBlok.join('+') + ' ' + r.open.map((x) => x.id).join('+') + ' ' + ('gedaan' in r), 'w w false');
});

/* ---------- service worker ---------- */
const swPad = path.join(path.dirname(APP), 'sw-doen.js');
controle('service worker: eigen cachenaam en doen.html in de verplichte lijst', () => {
  const sw = fs.readFileSync(swPad, 'utf8');
  if (!/const CACHE_NAME = 'doen-v' \+ CACHE_VERSION;/.test(sw)) return 'cachenaam is niet doen-v<n>';
  return /const VERPLICHT = \['\.\/doen\.html'\];/.test(sw) || 'doen.html staat niet in VERPLICHT';
});

/* Het opstartscherm van Android (manifest background_color) heeft de kleur van de kopbalk in licht, zodat het bij
   opstarten in donker niet licht flitst (6 dec). */
controle('manifest: opstartkleur = kleur van de kopbalk (leisteen) = theme_color', () => {
  const man = JSON.parse(fs.readFileSync(path.join(path.dirname(APP), 'manifest.json'), 'utf8'));
  const lei = (/:root\s*\{[^}]*?--accent:(#[0-9A-Fa-f]{6})/.exec(html) || [])[1];
  if (!lei) return 'leisteen niet gevonden';
  return (man.background_color.toUpperCase() === lei.toUpperCase() && man.theme_color.toUpperCase() === lei.toUpperCase()) || `background_color ${man.background_color}, theme_color ${man.theme_color}, leisteen ${lei}`;
});


/* De naam van de app is overal "Doen" (6 dec, review 3.4); technische namen (repo, app-map, bestanden) blijven klein. */
controle('naam: index.html en README heten "Doen", zoals de app', () => {
  const map = path.dirname(APP);
  const idx = fs.readFileSync(path.join(map, 'index.html'), 'utf8'), rd = fs.readFileSync(path.join(map, 'README.md'), 'utf8');
  return (/<title>Doen<\/title>/.test(idx) && />Naar Doen</.test(idx) && /^# Doen\n/.test(rd) && /<title>Doen<\/title>/.test(html)) || 'index.html of README niet "Doen"';
});

/* index.html is alleen een doorverwijzing, zonder script: daar draait niets (script-src 'none'; 10 dec, review punt 18). */
controle("index.html: script-src 'none' en geen script in de pagina", () => {
  const idx = fs.readFileSync(path.join(path.dirname(APP), 'index.html'), 'utf8');
  return (/default-src 'none'; script-src 'none'; /.test(idx) && !/unsafe-inline'; style/.test(idx.replace("style-src 'self' 'unsafe-inline'", '')) && !/<script\b/i.test(idx) && !/\son[a-z]+\s*=/i.test(idx)) || 'index.html staat nog scripts toe';
});

/* Elke rij die je veegt (VEEG_RIJ) heeft touch-action pan-y, ook met Inzoomen aan; anders neemt de browser horizontaal
   vegen over en komt er niets aan (6 dec: mappen en lijsten veegden niet op een echte telefoon). */
controle('vegen: elke rij uit VEEG_RIJ heeft touch-action pan-y (ook bij Inzoomen)', () => {
  const v = /const VEEG_RIJ = '([^']+)';/.exec(html);
  if (!v) return 'VEEG_RIJ niet gevonden';
  const css = ((/<style>([\s\S]*?)<\/style>/.exec(html) || [])[1] || '').replace(/\/\*[\s\S]*?\*\//g, ''), regels = [];
  css.replace(/([^{}]+)\{([^{}]*)\}/g, (_, sel, body) => { regels.push({ sel: sel.split(',').map((x) => x.trim()), body }); });
  const mist = [];
  for (const deel of v[1].split(',').map((x) => x.trim())) {
    if (!regels.some((r) => r.sel.indexOf(deel) !== -1 && /touch-action:pan-y(?!\s*pinch)/.test(r.body))) mist.push(deel);
    if (!regels.some((r) => r.sel.indexOf('html.zoom ' + deel) !== -1 && /touch-action:pan-y pinch-zoom/.test(r.body))) mist.push('zoom ' + deel);
  }
  return !mist.length || 'zonder pan-y: ' + mist.join(' | ');
});

/* ================= kern: bestand en samenvoegen ================= */
function kern() { return require('./test-hulp.cjs').kernLaden(html, 'FORMAAT, handelingNaarNu, gedaanGrens, allesWeg, datumTekst, normNaam, zoekVorm, zoekTekens, openVakjes, VAKJES, VAKJES_MAX, toevoegKan, vetWissel, vetDelen, lijstNiveau, zoekStukje, vormVan, ZOEK_VORM, notitieStukje, stukjeBegin, schoonTekst, schoonNotitie, bolRegel, numRegel, vinkRegel, vinkWissel, bolTekst, vetDelen, bolEnter, leegModel, maakId, leesBestand, schrijfBestand, migreren, MIGRATIES, recordSleutel, HANDELINGEN, instelling, INSTELLINGEN, recordUitJson, recordNaarJson, verzameling, DEEL, bouwAfvinken, pasToe, pasAllesToe, vervangIds, opruimen, synchroniseer, backupsWeg, wezenWeg, tijdstipTekst, veiligeLink, linkNaam, linkVanInvoer, linkTekst, periodeGrenzen, verschuif, volgendeKeer, actieGroep, inFilter, totVandaag, opMorgen, maandenTerug, naarSoort, periodeTekst, weekVan, periodeSoort, herhaalTekst, actieLijst, tagsVan, zoeker, tagTelling, backupCsv, csvCel, lokaalStam, lokaalOpruimen, bestandsnaam, doelVan, backupNaam, GELDIG_DOEL, notitieLijst, bouwTerugGedaan, dubbeleIds, herhaalWoord, HERHAAL_BIJ, zetVolgendeWeek, filterBand'); }
const K = kern();
const NU = new Date(2026, 10, 21, 10, 0); // za 21-11-2026 10:00 lokale tijd
/* Een bestand opbouwen: B({ items, archief, ... }) → JSON-tekst met versie. */
const B = (delen) => JSON.stringify(Object.assign({ versie: K.FORMAAT }, delen));
const lees = (delen) => { const r = kern().leesBestand(typeof delen === 'string' ? delen : B(delen)); if (!r.ok) throw new Error(r.reden + ' ' + (r.detail || '')); return r.model; };
const uit = (k, m) => JSON.parse(k.schrijfBestand(m));
const H = (x) => Object.assign({ t: '2026-11-21T10:00' }, x);
const VB = {
  instellingen: {},
  items: {
    act01: { naam: 'Schilder bellen', notitie: 'na 17 uur' },
    vui01: { naam: 'Vuilnis buiten', datum: '2026-11-24', herhaal: 'week' },
    ken01: { naam: 'Kentekenbewijs', datum: '2026-12', link: 'https://www.rdw.nl/' }
  },
  archief: { h0001: { naam: 'Ramen lappen', tijd: '2026-11-20T15:30' } }
};

/* ---------- lokale backup: CSV en opruimen (28 nov) ---------- */
const VB_CSV = () => lees(Object.assign({}, VB, {
  items: { act01: { naam: 'Schilder bellen', notitie: 'na 17 uur; "dringend"\nanders morgen', datum: '2026-11-24', herhaal: 'week' }, act02: { naam: '=SOM(A1)', notitie: '-5 graden' },
    ken01: { naam: 'Kentekenbewijs', datum: '2026-12', klaar: '2026-11-20T09:00' } } }));
controle('CSV: BOM, puntkomma\'s, kop en een regel per actie en per regel in Archief', () => {
  const t = K.backupCsv(VB_CSV()), r = t.slice(1).split('\r\n');
  const soorten = r.slice(1).filter(Boolean).map((x) => x.split(';')[2]);
  const tel = (s) => soorten.filter((x) => x === s).length;
  return gelijk([t.charCodeAt(0) === 0xFEFF, r[0], tel('Actie'), tel('Archief'), t.endsWith('\r\n')].join('|'), 'true|map;lijst;soort;naam;type;notitie;link;datum;status|3|1|true');
});
controle('CSV: periodes leesbaar, gedaan met datum en tijd, Archief met datum; geen id\'s', () => {
  const t = K.backupCsv(VB_CSV());
  const ok = [/\nMap\?;;Actie;Kentekenbewijs;;;;december 2026;gedaan 20-11-2026 09:00\r/, /\nMap\?;;Archief;Ramen lappen;;;;20-11-2026 15:30;\r/, /\nMap\?;;Actie;Schilder bellen;elke week;/];
  const mist = ok.filter((x) => !x.test(t)).map(String);
  return !mist.length && !/act01|h0001/.test(t) || mist.join(' ');
});
controle('CSV: notitie met ; " en een regeleinde in één cel; formules onschadelijk (=, -5)', () => {
  const t = K.backupCsv(VB_CSV());
  return gelijk([/;"na 17 uur; ""dringend""\nanders morgen";/.test(t), /\nMap\?;;Actie;'=SOM\(A1\);/.test(t), /;'-5 graden;/.test(t), K.csvCel('- lijstje'), K.csvCel('a;b')].join('|'), 'true|true|true|- lijstje|"a;b"');
});
controle('CSV: vastgezet en prioriteit in de status van een actie (2 dec)', () => { const m = VB_CSV(); m.items.get('act01').vast = '1'; m.items.get('act01').prio = 'laag'; return /\nMap\?;;Actie;Schilder bellen;[^\r]*;vastgezet, onbelangrijk\r/.test(K.backupCsv(m)) || 'niet gevonden'; });
controle('CSV over alle bestanden (stap 12): kolommen map en lijst; in een map zonder lijst "Lijst?"', () => {
  const huis = lees({ map: { id: 'k1111', naam: 'Huis' }, lijsten: [{ id: 'l1111', naam: 'Tuin' }], items: { h1111: { naam: 'Gras', lijst: 'l1111' }, h2222: { naam: 'Lamp' } } });
  const t = K.backupCsv([{ naam: 'Map?', model: lees({ items: { a1111: { naam: 'Los' } } }) }, { naam: 'Huis', model: huis }]);
  return gelijk([/\nMap\?;;Actie;Los;/.test(t), /\nHuis;Tuin;Actie;Gras;/.test(t), /\nHuis;Lijst\?;Actie;Lamp;/.test(t)].join(), 'true,true,true');
});
controle('dagbackups van de nieuwe sync: 14 dagen, dan 8 weken een per week, dan een per maand; dag na dag opgeruimd blijven het er weinig, zonder gaten', () => {
  let namen = []; const uit = [], dag = (n) => K.datumTekst(new Date(2026, 0, 1 + n)), meest = { n: 0 };
  for (let n = 0; n < 800; n++) { namen.push('doen_alles_' + dag(n).replace(/-/g, '') + '.json'); const weg = K.allesWeg(namen, dag(n)); namen = namen.filter((x) => !weg.includes(x)); meest.n = Math.max(meest.n, namen.length); if (n > 500) { const oud = namen.map((x) => Math.round((new Date(2026, 0, 1 + n) - new Date(+x.slice(11, 15), +x.slice(15, 17) - 1, +x.slice(17, 19))) / 864e5)).sort((a, b) => a - b); if (oud.slice(0, 14).join() !== '0,1,2,3,4,5,6,7,8,9,10,11,12,13' || oud.filter((x) => x >= 14 && x < 70).length < 8 || oud.some((x, i) => i && x - oud[i - 1] > 31) || oud[oud.length - 1] < 330) uit.push(n + ':' + oud.join()); } }
  uit.push(meest.n <= 36 ? 'weinig' : 'veel ' + meest.n); /* Een klok die een jaar voorloopt gooit niets weg; andere bestanden ook niet. */
  uit.push(K.allesWeg(['doen_alles_20260101.json', 'doen_alles_20260102.json'], '2027-06-01').length, K.allesWeg(['doen_lokaal_20200101_1200.json', 'x.json', 'doen_alles_20200101_1200.json', 'doen_alles_20260601.json'], '2026-06-02').join());
  return gelijk(uit.join('|'), 'weinig|0|');
});
controle('lokale backup: naam met datum en tijd', () => gelijk(K.lokaalStam(new Date(2026, 10, 28, 9, 5)), 'doen_lokaal_20261128_0905'));
controle('lokale backup opruimen: deze maand 2 per week, daarvoor 2 per maand, ouder dan de termijn weg, json en csv samen, andere bestanden nooit', () => {
  const st = ['20261128_0900', '20261127_2000', '20261126_0800', '20261120_1000', '20261102_1000', '20261030_1000', '20261015_1000', '20261001_1000', '20260810_1000', '20260520_1000'];
  const namen = st.flatMap((x) => ['doen_lokaal_' + x + '.json', 'doen_lokaal_' + x + '.csv']).concat(['doen.json', 'doen_backup_20261101.json', 'doen_lokaal_20261128_0900.txt', 'mijn.csv']);
  const weg = (p, m) => [...new Set(K.lokaalOpruimen(namen, new Date(2026, 10, 28, 12, 0), p, m).map((n) => n.slice(12, 25)))].join(',');
  return gelijk([weg('w', 12), weg('w', 3), weg('m', 12), K.lokaalOpruimen(namen, new Date(2026, 10, 28, 12, 0), 'w', 12).length].join(' / '),
    '20261001_1000,20261126_0800 / 20260520_1000,20260810_1000,20261001_1000,20261126_0800 / 20261001_1000,20261102_1000,20261120_1000,20261126_0800 / 4');
});

/* ---------- bestand ---------- */
controle('bestand: lezen en terugschrijven verliest niets', () => {
  const o = uit(K, lees(VB));
  const opSleutel = (x) => Object.keys(x).sort().map((k) => k + JSON.stringify(x[k])).join();
  return gelijk(['items', 'archief', 'instellingen'].map((d) => opSleutel(o[d])).join('|'), ['items', 'archief', 'instellingen'].map((d) => opSleutel(VB[d])).join('|'));
});
controle('bestand: precies deze opmaak (versie, één record per regel op naam, lege delen kort, Archief nieuwste eerst)', () => gelijk(
  K.schrijfBestand(lees({ items: { a2222: { naam: 'Zolder', datum: '2026-12' }, a1111: { naam: 'Bellen', notitie: 'x', vast: '1' } },
    archief: { h1111: { naam: 'Oud', tijd: '2026-11-01T10:00' }, h2222: { naam: 'Nieuw', tijd: '2026-11-20T10:00' } } })),
  '{\n"versie": "' + K.FORMAAT + '",\n"instellingen": {},\n"items": {\n "a1111": {"naam":"Bellen","notitie":"x","vast":"1"},\n "a2222": {"naam":"Zolder","datum":"2026-12"}\n},\n' +
  '"archief": {\n "h2222": {"naam":"Nieuw","tijd":"2026-11-20T10:00"},\n "h1111": {"naam":"Oud","tijd":"2026-11-01T10:00"}\n}\n}\n'));
controle('bestand: schrijven is stabiel', () => { const een = K.schrijfBestand(lees(VB)); return gelijk(K.schrijfBestand(K.leesBestand(een).model), een); });
controle('bestand: BOM genegeerd bij lezen, nooit geschreven (L7)', () => { const r = K.leesBestand('﻿' + B({})); return gelijk(r.ok + '|' + (K.schrijfBestand(r.model).charCodeAt(0) === 0xFEFF), 'true|false'); });
controle('bestand: geen geldige UTF-8 wordt niet gelezen', () => gelijk(K.leesBestand(new Uint8Array([0x7B, 0x7D, 0xFF])).reden, 'geen-utf8'));
controle('bestand: een naam met onzichtbare tekens of richtingstekens wordt bij het lezen opgeschoond; een schone naam blijft gelijk (13 dec)', () => {
  const g = K.leesBestand(JSON.stringify({ versie: K.FORMAAT, items: { ab0001: { naam: 'Me\u200Blk\u202E' }, ab0002: { naam: 'Brood en kaas' } } }));
  if (!g.ok) return g.reden;
  const uit = JSON.parse(K.schrijfBestand(g.model));
  return gelijk([g.model.items.get('ab0001').naam, g.model.items.get('ab0002').naam, uit.items.ab0001.naam].join('|'), 'Melk|Brood en kaas|Melk');
});
controle('zoekTekens: : is morgen, [ is open vinkvakjes (17 dec), te combineren met de andere tekens en /', () => {
  const a = K.zoekTekens(':'), b = K.zoekTekens('/[ offerte'), c = K.zoekTekens('.:&');
  return gelijk([a.morgen, a.vandaag, b.alle, b.vakjes, b.rest, b.teken, c.vandaag, c.morgen, c.herhaal, c.teken].join(), 'true,false,true,true,offerte,/[,true,true,true,&.:');
});
controle('blokken: elk met een kop (Doet, Geeft, Tests) en een einde, in de inhoudsopgave in dezelfde volgorde, geen regel langer dan 160 tekens (18 dec, review punt 21)', () => {
  const js = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((x) => x[1]).join('\n');
  const inh = /\/\* == inhoudsopgave ==([\s\S]*?)\*\//.exec(js), fout = [];
  if (!inh) return gelijk('geen inhoudsopgave', '');
  const lijst = [...inh[1].matchAll(/^\s*- ([^:\n]+):/gm)].map((m) => m[1].trim());
  const open = [...js.matchAll(/\/\* == blok (.+?) ==\n/g)].map((m) => m[1]);
  const blokken = [...js.matchAll(/\/\* == blok (.+?) ==\n([\s\S]*?)\*\/\n([\s\S]*?)\/\* == einde \1 == \*\//g)];
  if (blokken.length !== open.length) fout.push('blok zonder einde');
  for (const [, naam, kop, code] of blokken) {
    for (const v of ['Doet:', 'Geeft:', 'Tests:']) if (kop.indexOf(v) === -1) fout.push(naam + ' mist ' + v);
    const lang = (kop + '\n' + code).split('\n').filter((r) => r.length > 160).length;
    if (lang) fout.push(naam + ': ' + lang + ' regels langer dan 160');
  }
  if (open.join() !== lijst.join()) fout.push('inhoudsopgave ' + lijst.join() + ' / blokken ' + open.join());
  return gelijk(fout.join('; '), '');
});
controle('modules: elk met een kop (Doet) en een einde, niet in elkaar, in de inhoudsopgave in dezelfde volgorde, en geen code buiten een module, de kern of het blok Zoeken (18 dec)', () => {
  const js = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((x) => x[1]).pop();
  const inh = /\/\* == inhoudsopgave ==([\s\S]*?)\*\//.exec(js), fout = [];
  if (!inh) return gelijk('geen inhoudsopgave', '');
  const lijst = [...inh[1].matchAll(/^\s*\* (.+)$/gm)].map((m) => m[1].trim());
  const open = [...js.matchAll(/\/\* == module (.+?) ==\n/g)].map((m) => m[1]);
  const mods = [...js.matchAll(/\/\* == module (.+?) ==\n([\s\S]*?)\*\/\n([\s\S]*?)\/\* == einde module \1 == \*\//g)];
  if (!open.length) fout.push('geen modules');
  if (mods.length !== open.length) fout.push('module zonder einde');
  for (const [, naam, kop, code] of mods) {
    if (kop.indexOf('Doet:') === -1) fout.push(naam + ' mist Doet:');
    if (/\/\* == module /.test(code)) fout.push(naam + ' bevat een andere module');
  }
  if (open.join('|') !== lijst.join('|')) fout.push('inhoudsopgave ' + lijst.join('|') + ' / modules ' + open.join('|'));
  let rest = js; for (const m of mods) rest = rest.replace(m[0], '');
  rest = rest.replace(/\/\* == kern == \*\/[\s\S]*?\/\* == einde kern == \*\//, '').replace(/\/\* == blok Zoeken ==[\s\S]*?\/\* == einde Zoeken == \*\//, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const los = rest.split('\n').map((r) => r.trim()).filter((r) => r && r !== "'use strict';" && r !== "document.documentElement.classList.add('klaar');");
  if (los.length) fout.push('code buiten een module: ' + los.slice(0, 3).join(' / ').slice(0, 160));
  return gelijk(fout.join('; '), '');
});
/* De naad tussen de app en de sync (naad.md in het ontwerp): buiten de modules Stand en model, Proef en Sync gebruikt de app
   alleen de afgesproken namen. LEKKEN zijn de plekken die er nu nog langs gaan; die lijst mag alleen korter worden en
   wordt leeg als de oude sync eruit gaat. `mid` staat erbij omdat andere modules die naam lokaal gebruiken. */
const NAAD = ['gekozen', 'gekoppeld', 'centraalModel', 'modelVan', 'huidigModel', 'acties', 'notities', 'itemVan', 'zoekItem',
  'handelen', 'metDoel', 'nieuweId', 'kopieVan', 'proefStatus', 'PROEF_OPSLAG', 'proefOphalen', 'proefVerbinding', 'proefWachtMap', 'proefBron', 'proefNaar', 'proefNietBewaard', 'proefOnbekend', 'planSync', 'tekenWolk', 'logboek', 'bewaar'];
const LEKKEN = ('NIEUWER_TEKST OPSLAG SYNC_PAUZE SYNC_PAUZES SYNC_PAUZE_MOBIEL TERUG_RUST VERVERS_GEWOON aantalBekend aantalNuTeVersturen afgeleid '
  + 'afgeleidTeller bestandOphalen bewaarKopie botsingenTerug bouwMapModel bouwModel centraalKopie dagNagaan dagbackup eigenTeller gegevensLaden '
  + 'inpakkenTekst itemsVan klokInfo kopieen mapDoelen mapNietWegMelden mappenMet mappenVangnet metKenmerk mid modellen naarOneDrive nieuweKopie '
  + 'nieuwereWachten rondeGepland rondeLoopt serverDag standNagaan sync syncPauze syncPauzeMobiel syncPauzeNu terugWacht verbindingSoort vreemdItem '
  + 'wachtrij wachtrijVerlorenTekst wifiWacht zetKopie').split(' ');
function naadMeting(js) {
  const mods = [...js.matchAll(/\/\* == module (.+?) ==\n([\s\S]*?)\*\/\n([\s\S]*?)\/\* == einde module \1 == \*\//g)];
  const SYNC = ['Stand en model', 'Proef', 'Sync'], namen = new Set(), buiten = new Set();
  const kaal = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'[^'\n]*'/g, "''");
  for (const m of mods) if (SYNC.includes(m[1])) for (const r of kaal(m[3]).split('\n')) {
    const f = /^(?:async )?function (\w+)/.exec(r); if (f) namen.add(f[1]);
    const c = /^const (\w+)/.exec(r); if (c) namen.add(c[1]);
    if (/^let /.test(r)) for (const x of r.matchAll(/(?:^let |, )(\w+)(?= = |,|;)/g)) namen.add(x[1]);
  }
  for (const m of mods) if (!SYNC.includes(m[1])) for (const x of kaal(m[3]).matchAll(/(?<![.\w$])[A-Za-z_$][\w$]*/g)) if (namen.has(x[0])) buiten.add(x[0]);
  return { namen, buiten };
}
controle('de naad (19 dec): buiten de modules van de sync alleen de afgesproken namen; de lijst met lekken klopt en groeit niet', () => {
  const js = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((x) => x[1]).pop();
  const { namen, buiten } = naadMeting(js);
  const nieuw = [...buiten].filter((n) => !NAAD.includes(n) && !LEKKEN.includes(n)), dicht = LEKKEN.filter((n) => !buiten.has(n)), weg = NAAD.filter((n) => !namen.has(n));
  const dubbel = LEKKEN.filter((n) => NAAD.includes(n));
  return gelijk([namen.size >= 100 ? '' : 'te weinig namen gevonden: ' + namen.size, nieuw.length ? 'nieuw lek: ' + nieuw.join(', ') : '', dicht.length ? 'gedicht, haal uit LEKKEN: ' + dicht.join(', ') : '',
    weg.length ? 'staat in NAAD maar bestaat niet: ' + weg.join(', ') : '', dubbel.length ? 'in NAAD en LEKKEN: ' + dubbel.join(', ') : '', LEKKEN.length <= 50 ? '' : 'LEKKEN is gegroeid: ' + LEKKEN.length].filter(Boolean).join('; '), '');
});
/* Wat de schermen van de bron gebruiken; de rest (openen, sluiten, herstellen, handelen) is voor de module Proef. */
const BRON_BUITEN = ['bewaard', 'modellen', 'records', 'rustig', 'sync', 'verborgen', 'weggegooid', 'weggegooidItem'];
controle('de naad (31 dec): buiten de module Proef alleen de afgesproken functies van proefBron, en nooit een toewijzing', () => {
  const js = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((x) => x[1]).pop().replace(/\/\* == module Proef ==[\s\S]*?\/\* == einde module Proef == \*\//, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const zet = /proefBron\s*=[^=]/.test(js) ? ' toewijzing' : '';
  return gelijk([...new Set([...js.matchAll(/proefBron\.(\w+)/g)].map((m) => m[1]))].sort().join() + zet, BRON_BUITEN.join());
});
controle('de naad: de meting ziet een nieuw gebruik buiten de sync, en telt commentaar, tekst en eigenschappen niet mee', () => {
  const m = (buitenCode) => [...naadMeting('/* == module Sync ==\n Doet: x */\nfunction geheim() {}\nlet a = 1, teller = 2;\nconst VAST = 3; // let op: nep\n/* == einde module Sync == */\n/* == module Scherm ==\n Doet: y */\n' + buitenCode + '\n/* == einde module Scherm == */').buiten].sort().join();
  return gelijk([m('geheim();'), m('x = teller + VAST;'), m("/* geheim */ // teller\nconst s = 'geheim'; o.geheim = 1; nep = 2;")].join(' | '), 'geheim | VAST,teller | ');
});
controle('geen ongebruikte functies of constanten in het script (18 dec, review punt 18)', () => {
  const js = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((x) => x[1]).join('\n');
  const namen = [...js.matchAll(/^(?:async )?function (\w+)\(|^(?:const|let) (\w+)\b/gm)].map((m) => m[1] || m[2]);
  const los = namen.filter((n) => (js.match(new RegExp('\\b' + n + '\\b', 'g')) || []).length < 2);
  return gelijk(los.join(), '');
});
controle('iconen met één betekenis: Eén lijst (menu, titelbalk) is FILTER_PAD.een, niet de bolletjes van Alles (18 dec)', () => {
  const plat = /PLAT_IC: \{[^\n]*?<path d="([^"]+)"/.exec(html)[1], een = /een: \(\) => '<path d="([^"]+)"/.exec(html)[1], alles = /alles: \(\) => '<path d="([^"]+)"/.exec(html)[1];
  return gelijk([plat === een, plat !== alles].join(), 'true,true');
});
controle('elk zoekteken staat in het overzicht Sneltoetsen en zoektekens en in het zoekmenu (17 dec)', () => {
  const tekens = /const ZOEKTEKENS = '([^']+)'/.exec(html)[1] + '#@=', zv = /\['Zoekvak \(tekens vooraan\)', (\[.*?\])\]\],\n/.exec(html)[1], zm = /const ZOEKMENU = (\[[\s\S]*?\]\]);\n/.exec(html)[1];
  const losse = [...zv.matchAll(/\['([^']*)', '/g)].map((m) => m[1]).join(' ').split(/\s+/), menu = [...zm.matchAll(/\['(.)', '/g)].map((m) => m[1]);
  const mis = [...tekens].filter((t) => !losse.includes(t) || !menu.includes(t));
  return gelijk(mis.join(''), '');
});
controle('toevoegKan: ^ ! - . : mogen (. vandaag, : morgen), andere tekens, . en : samen of # niet; spatie vooraan: alles is de naam (18 dec, review punt 1)', () => {
  const k = (t) => { const x = K.toevoegKan(t); return x.kan + ':' + x.dag + ':' + x.tk.rest; };
  return gelijk([': overleg', '. bel', '^!: x', '[WIP] rapport', '& x', '> x', '/ x', '.: x', '#tag', ' [WIP] rapport', ':) blij'].map(k).join('|'),
    'true:1:overleg|true:0:bel|true:1:x|false:-1:WIP] rapport|false:-1:x|false:-1:x|false:-1:x|false:0:x|false:-1:#tag|true:-1:[WIP] rapport|true:1:) blij');
});
controle('openVakjes: het geheugen houdt hooguit VAKJES_MAX teksten en laat dan alleen de oudste los (18 dec, review punt 17)', () => {
  K.VAKJES.clear(); for (let i = 0; i <= K.VAKJES_MAX; i++) K.openVakjes('[ ] tekst ' + i);
  const r = [K.VAKJES.size === K.VAKJES_MAX, !K.VAKJES.has('[ ] tekst 0'), K.VAKJES.has('[ ] tekst 1'), K.VAKJES.has('[ ] tekst ' + K.VAKJES_MAX)].join();
  K.VAKJES.clear(); return gelijk(r, 'true,true,true,true');
});
controle('openVakjes: alleen open vakjes ([ ]), niet afgevinkt ([x]), ook ingesprongen; zonder [ ] meteen 0 (17 dec)', () => gelijk(
  [K.openVakjes('a\n[ ] een\n[x] twee\n  [ ] drie'), K.openVakjes('geen'), K.openVakjes(''), K.openVakjes(null), K.openVakjes('[ ]zonder spatie erna'), K.openVakjes('tekst [ ] midden')].join(), '2,0,0,0,0,0'));
controle('zoekTekens: een spatie vooraan schakelt de tekens uit (letterlijk); zonder spatie werken ze zoals altijd (13 dec)', () => {
  const a = K.zoekTekens(' - melk halen'), b = K.zoekTekens('- melk halen'), c = K.zoekTekens('  .NET cursus'), d = K.zoekTekens(' '), e = K.zoekTekens(' /overal');
  return gelijk([a.letterlijk, a.prio, a.rest, b.letterlijk, b.prio, b.rest, c.letterlijk, c.vandaag, c.rest, d.letterlijk, e.alle, e.rest].join('|'), 'true||- melk halen|false|laag|melk halen|true|false|.NET cursus|false|false|/overal');
});
controle('bestand: kapotte JSON wordt niet gelezen', () => gelijk([K.leesBestand('{"versie": "' + K.FORMAAT + '", "items": {').reden, K.leesBestand('[1]').reden].join(), 'geen-json,geen-json'));
controle('bestand: versie — nieuwer weigert (melding bijwerken), ouder of ontbrekend ook; leeg is niet geldig (B1)', () => gelijk(
  [K.leesBestand('{"versie": "FFFFFFFF-FFFF"}').reden, K.leesBestand('{"versie": "1352902-3FF"}').reden, K.leesBestand('{}').reden, K.leesBestand('').reden, K.leesBestand(' \n').reden].join(),
  'nieuwer-formaat,te-oud-formaat,onbekend-formaat,leeg,leeg'));
/* Review 14 dec, punt 14. */
controle('onbekende waarde in prio of klaar (14 dec): op het scherm leeg (geen prioriteit, niet afgevinkt), in het bestand ongewijzigd', () => {
  const tekst = JSON.stringify({ versie: K.FORMAAT, items: { act01: { naam: 'A', prio: 'zzz' }, act02: { naam: 'B', klaar: 'gisteren' }, act03: { naam: 'C', prio: 'hoog', klaar: '2026-11-20T10:00' }, not01: { naam: 'N', soort: 'notitie', prio: 'zzz', klaar: 'x' } } });
  const g = K.leesBestand(tekst), a = K.actieLijst(g.model).map((x) => [x.naam, x.prio, x.klaar, x.open].join(':')).join(), n = K.notitieLijst(g.model).map((x) => [x.naam, x.prio, x.klaar, x.open].join(':')).join();
  const terug = JSON.parse(K.schrijfBestand(g.model)).items;
  return gelijk([g.ok, a, n, terug.act01.prio, terug.act02.klaar].join(' | '), 'true | A:::true,B:::true,C:hoog:2026-11-20T10:00:false | N:::true | zzz | gisteren');
});
controle('terugzetten zonder verbinding (vervang in de wachtrij, 14 dec): tot en met die dag niet opruimen, zoals met verbinding', () => {
  const backup = JSON.stringify({ versie: K.FORMAAT, map: { id: 'k1111', naam: 'Huis' }, items: { h0001: { naam: 'Oud gedaan', klaar: '2026-06-10T10:00' }, h0002: { naam: 'Open' } } });
  const nuTekst = JSON.stringify({ versie: K.FORMAAT, map: { id: 'k1111', naam: 'Huis' }, items: {} });
  const nu = new Date(2026, 10, 26, 12, 0), h = [{ actie: 'vervang', soort: 'bestand', b: 'k1111', tekst: backup, hid: 'aaaaaa', tu: '2026-11-26T11:00' }];
  const r = K.synchroniseer(nuTekst, h, nu, '2026-11-26', { archief: { bewaren: '0' } }, 'abcdefgh'), j = JSON.parse(r.tekst);
  /* De dag erna ruimt hij wel op. */
  const r2 = K.synchroniseer(r.tekst, [], new Date(2026, 10, 27, 12, 0), '2026-11-27', { archief: { bewaren: '0' } }, 'abcdefgh'), j2 = JSON.parse(r2.tekst || r.tekst);
  return gelijk([Object.keys(j.items).sort().join(), j.instellingen.opruimen.tot, Object.keys(j2.items).join()].join(' | '), 'h0001,h0002 | 2026-11-26 | h0002');
});
controle('ronde: een leeg bestand op OneDrive wordt niet overschreven (B1)', () => {
  const r = K.synchroniseer('', [{ actie: 'nieuw', soort: 'item', id: 'act01', velden: { naam: 'Bellen' } }], NU);
  return gelijk(r.ok + '|' + r.reden + '|' + (r.tekst === undefined), 'false|leeg|true');
});
/* Review 1.3: een deel dat niet klopt (of een instelling) maakt het bestand onleesbaar; één record dat niet klopt wordt
   overgeslagen en ongewijzigd bewaard (kapot). */
const kapotOf = (r) => (r.ok ? 'kapot' + r.model.kapot.length : r.reden);
const OPBOUW_DEEL = [['items is een lijst', { items: [] }], ['instelling geen object', { instellingen: { gedaan: '1m' } }], ['instelling klopt niet', { instellingen: { gedaan: { bewaren: '2j' } } }]];
for (const [naam, delen] of OPBOUW_DEEL) {
  controle('bestand: verkeerde opbouw van een deel wordt niet gelezen (dan schrijft de app niets) — ' + naam, () => gelijk(K.leesBestand(B(delen)).reden, 'onjuiste-opbouw'));
}
const OPBOUW = [
  ['actie is tekst', { items: { a1111: 'Bellen' } }],
  ['actie zonder naam', { items: { a1111: { notitie: 'x' } } }],
  ['actie-veld geen tekst', { items: { a1111: { naam: 'Bellen', notitie: 3 } } }],
  ['ongeldige datum (geen tekst)', { items: { a1111: { naam: 'Bellen', datum: 20261201 } } }],
  ['ongeldige id', { items: { 'a b': { naam: 'Bellen' } } }],
  ['Archief met ongeldige tijd', { archief: { h1111: { naam: 'Bellen', tijd: 'gisteren' } } }],
  ['Archief met een dag die niet bestaat', { archief: { h1111: { naam: 'Bellen', tijd: '2026-12-32T10:00' } } }],
  ['Archief met een maand die niet bestaat', { archief: { h1111: { naam: 'Bellen', tijd: '2025-13-01T10:00' } } }],
  ['Archief met een uur dat niet bestaat', { archief: { h1111: { naam: 'Bellen', tijd: '2026-12-01T25:00' } } }]
];
for (const [naam, delen] of OPBOUW) {
  controle('bestand (1.3): één record dat niet klopt wordt overgeslagen en ongewijzigd teruggeschreven — ' + naam, () => {
    const k = Object.keys(delen)[0], id = Object.keys(delen[k])[0];
    const r = K.leesBestand(B(k === 'items' ? { items: Object.assign({ goed1: { naam: 'Goed' } }, delen.items) } : Object.assign({ items: { goed1: { naam: 'Goed' } } }, delen)));
    const terug = r.ok && JSON.parse(K.schrijfBestand(r.model));
    return gelijk(kapotOf(r) + '|' + (r.ok && !K.verzameling(r.model, K.DEEL[k]).has(id)) + '|' + (r.ok && r.model.items.has('goed1')) + '|' + (terug && JSON.stringify(terug[k][id]) === JSON.stringify(delen[k][id])), 'kapot1|true|true|true');
  });
}
controle('bestand: een id "__proto__" (ook als sleutel in JSON) wordt geweigerd, niets vervuild', () => {
  const r = K.leesBestand('{"versie": "' + K.FORMAAT + '", "items": {"__proto__": {"naam": "X"}}}');
  return gelijk(r.reden + '|' + ({}).naam, 'onjuiste-opbouw|undefined');
});
controle('bestand: onbekende delen en velden blijven staan', () => {
  const o = uit(K, lees({ items: { a1111: { naam: 'Bellen', kleur: 'groen', maat: { l: 2 } } }, toekomst: [1, 2], mappen: { k1111: { naam: 'Huis' } } }));
  return gelijk(JSON.stringify([o.items.a1111, o.toekomst, o.mappen]), '[{"naam":"Bellen","kleur":"groen","maat":{"l":2}},[1,2],{"k1111":{"naam":"Huis"}}]');
});
controle('bestand: ; | : = en " in namen zijn geen probleem', () => {
  const n = 'Bellen: 1+1=2; "x" | y';
  return gelijk(uit(K, K.leesBestand(K.schrijfBestand(lees({ items: { a1111: { naam: n } } }))).model).items.a1111.naam, n);
});
controle('lezen/schrijven: onbekende velden als "constructor" en "__proto__" blijven bewaard (K8)', () => {
  const tekst = '{"versie": "' + K.FORMAAT + '", "items": {"a1111": {"naam": "Bellen", "constructor": "x", "toString": 1, "__proto__": {"a": 1}}}}';
  const uitTekst = K.schrijfBestand(K.leesBestand(tekst).model);
  return gelijk(['"constructor":"x"', '"toString":1', '"__proto__":{"a":1}'].map((s) => uitTekst.includes(s)).join(), 'true,true,true');
});
controle('id: vijf tekens zonder 0 o 1 l i, uniek binnen het model (ook tegenover Archief en kapotte records)', () => {
  const m = lees({ items: { aaaaa: { naam: 'X' }, bcdef: 'kapot' }, archief: { cdefg: { naam: 'Y', tijd: '2026-11-20T10:00' } } });
  let i = 0; const reeks = [[0, 0, 0, 0, 0], [1, 2, 3, 4, 5], [2, 3, 4, 5, 6], [3, 4, 5, 6, 7]];
  const id = K.maakId(m, () => reeks[i++]);
  return gelijk(id + '|' + /^[a-hj-km-np-z2-9]{5}$/.test(id), 'defgh|true');
});
controle('notitie: meer regels blijven; per regel opgeschoond, geen lege regels aan begin/eind, hooguit één lege regel', () =>
  gelijk(JSON.stringify(K.schoonNotitie('\n\n  Halfvol  \r\nNiet  de grote\n\n\n\nVraag <b>Sanne</b>\n\n')), JSON.stringify('Halfvol\nNiet de grote\n\nVraag Sanne')));
controle('schoonNotitie: een los streepje onderaan valt weg (13 dec), ook na een losse #; een streepje midden in de tekst en een opsommingsregel blijven', () =>
  gelijk(JSON.stringify([K.schoonNotitie('Melk\n- '), K.schoonNotitie('Melk\n#\n-\n\n'), K.schoonNotitie('- a\n-\nb'), K.schoonNotitie('- a\n- b')]), JSON.stringify(['Melk', 'Melk', '- a\n-\nb', '- a\n- b'])));
controle('bolRegel: streepje en spatie maakt een opsommingsregel; zonder spatie, zonder tekst, midden in de regel of met een sterretje niet (13 dec)', () =>
  gelijk(JSON.stringify(['- melk', '-  twee spaties', '-melk', '- ', '-', 'a - b', '* melk', '-- x'].map(K.bolRegel)), JSON.stringify(['melk', 'twee spaties', null, null, null, null, null, null])));
controle('bolTekst: een bolletje voor elke opsommingsregel, de rest blijft', () =>
  gelijk(K.bolTekst('Kop\n- a\n- b\nslot - niet'), 'Kop\n\u2022\u2002a\n\u2022\u2002b\nslot - niet'));
controle('bolEnter: door met een streepje op een opsommingsregel (ook midden in de regel), stoppen op een lege, anders gewoon Enter (13 dec)', () =>
  gelijk(JSON.stringify([K.bolEnter('- melk', 6), K.bolEnter('a\n- melk\nb', 5), K.bolEnter('a\n- ', 4), K.bolEnter('a\n-', 3), K.bolEnter('gewoon', 6), K.bolEnter('-streep', 7), K.bolEnter('- \nb', 2), K.bolEnter('- tekst', 2), K.bolEnter('- a\nb', 5)]),
    JSON.stringify([[6, 6, '\n- '], [5, 5, '\n- '], [2, 4, ''], [2, 3, ''], null, null, [0, 2, ''], null, null])));
controle('numRegel: getal, punt en spatie maakt een genummerde regel; zonder spatie, zonder tekst, met een haakje of meer dan drie cijfers niet (13 dec)', () =>
  gelijk(JSON.stringify(['1. melk', '12.  twee', '1.melk', '1. ', '1) melk', '2026. jaar', 'a 1. b', '007. x'].map(K.numRegel)), JSON.stringify([[1, 'melk'], [12, 'twee'], null, null, null, null, null, [7, 'x']])));
controle('bolEnter genummerd: het volgende nummer, de cursor erachter; regels eronder die doortellen schuiven op, tot de eerste die niet doortelt; een lege genummerde regel stopt (13 dec)', () =>
  gelijk(JSON.stringify([K.bolEnter('1. a', 4), K.bolEnter('1. a\n2. b\n3. c\nslot\n4. d', 4), K.bolEnter('1. a\n5. b', 4), K.bolEnter('1. ab\n2. c', 4), K.bolEnter('9. a\n10. b', 4), K.bolEnter('1. a\n2. ', 8), K.bolEnter('1. a\n2.', 7), K.bolEnter('1.a', 3)]),
    JSON.stringify([[4, 4, '\n2. ', 8], [4, 14, '\n2. \n3. b\n4. c', 8], [4, 4, '\n2. ', 8], [4, 10, '\n2. b\n3. c', 8], [4, 10, '\n10. \n11. b', 9], [5, 8, ''], [5, 7, ''], null])));
controle('vetDelen: *tekst* is vet (direct om de tekst, op een regel); rekensommen, een los sterretje, spaties aan de binnenkant en een webadres blijven gewone tekst (13 dec)', () =>
  gelijk(JSON.stringify(['*let op* nu', 'a *b c* d *e*', '5 * 3', '5*3 = 15', '5*3*2', '* niet*', '*niet *', 'zie https://x.nl/a*b*c ok', '(*vet*)', '*a**b*', 'kaal', ''].map((x) => K.vetDelen(x).map((d) => (d[1] ? '[' + d[0] + '@' + d[2] + ']' : d[0])).join(''))),
    JSON.stringify(['[let op@1] nu', 'a [b c@3] d [e@11]', '5 * 3', '5*3 = 15', '5*3*2', '* niet*', '*niet *', 'zie https://x.nl/a*b*c ok', '([vet@2])', '*a**b*', 'kaal', ''])));
controle('drie niveaus in lijstjes (17 dec): twee spaties per niveau; Enter springt mee in, leeg op niveau 2 een niveau terug, nummers tellen per niveau; bolletjes • ◦ ▪; vinkjes ingesprongen omzetten', () =>
  gelijk(JSON.stringify([K.lijstNiveau('- a'), K.lijstNiveau('  - a'), K.lijstNiveau('    1. a'), K.lijstNiveau('        [ ] a'), K.lijstNiveau('  gewoon'), K.bolRegel('  - a'), K.numRegel('  2. b'),
    K.bolEnter('- a\n  - b', 9), K.bolEnter('- a\n  - ', 8), K.bolEnter('- a\n- ', 6), K.bolEnter('1. a\n  1. b\n  2. c', 11), K.bolEnter('1. a\n  1. b\n  ', 14),
    K.bolEnter('1. a\n  1. ', 10), K.bolTekst('- a\n  - b\n    - c'), K.vinkWissel('- a\n  [ ] b', 0)]),
    JSON.stringify([1, 2, 3, 3, 0, 'a', [2, 'b'], [9, 9, '\n  - '], [4, 8, '- '], [4, 6, ''], [11, 18, '\n  2. \n  3. c', 17], null,
      [5, 10, '2. '], '\u2022\u2002a\n\u25E6\u2002b\n\u25AA\u2002c', '- a\n  [x] b'])));
controle('soort wisselen in een week over de jaargrens: valt vandaag in de periode, dan deze maand, dit kwartaal en dit jaar; anders bij de donderdag van de week', () => gelijk([K.naarSoort('2026-W53', 'maand', '2027-01-01'), K.naarSoort('2026-W53', 'jaar', '2027-01-02'), K.naarSoort('2026-W53', 'kwartaal', '2027-01-03'), K.naarSoort('2026-W53', 'maand', '2026-12-30'), K.naarSoort('2026-W53', 'jaar', '2027-02-01'), K.naarSoort('2026-W53', 'dag', '2027-01-01'), K.naarSoort('2027-01', 'week', '2027-01-20'), K.naarSoort('2027-01', 'week', '2027-03-01')].join(), '2027-01,2027,2027-K1,2026-12,2026,2027-01-01,2027-W03,2027-W01'));
controle('vinklijst: een tik met de tekst van het hokje erbij wisselt de regel met die tekst (de hoeveelste met die tekst), waar hij ook staat, en anders niets', () => gelijk(JSON.stringify([K.vinkWissel('[ ] a\n[ ] b', 0, 'a'), K.vinkWissel('[ ] nieuw\n[ ] a\n[ ] b', 0, 'b'), K.vinkWissel('[ ] a\n[ ] b', 0, 'weg'), K.vinkWissel('[ ] a\n[ ] x\n[ ] a', 1, 'a'), K.vinkWissel('[ ] a', 1, 'a'), K.vinkWissel('[ ] a #t\n[ ] b', 0, 'a', (r) => r.replace(' #t', ''))]), JSON.stringify(['[x] a\n[ ] b', '[ ] nieuw\n[ ] a\n[x] b', '[ ] a\n[ ] b', '[ ] a\n[ ] x\n[x] a', '[ ] a', '[x] a #t\n[ ] b'])));
controle('vinklijst (14 dec): [ ] en [x] vooraan, met tekst erna; omzetten per volgnummer; kaal als ☐ en ☑; Enter gaat door met een open hokje, een lege vinkregel stopt', () =>
  gelijk(JSON.stringify([K.vinkRegel('[ ] melk'), K.vinkRegel('[x] brood'), K.vinkRegel('[X]  kaas'), K.vinkRegel('[ ]'), K.vinkRegel('[ ]melk'), K.vinkRegel('[y] a'), K.vinkRegel(' [ ] a'),
    K.vinkWissel('kop\n[ ] a\n- b\n[x] c', 1), K.vinkWissel('[ ] a\n[ ] b', 0), K.vinkWissel('[ ] a', 5), K.bolTekst('[ ] a\n[x] b\n- c'),
    K.bolEnter('[ ] melk', 8), K.bolEnter('a\n[x] ', 6), K.bolEnter('[ ] ', 4)]),
    JSON.stringify([[false, 'melk'], [true, 'brood'], [true, 'kaas'], null, null, null, [false, 'a'], // 17 dec: spaties ervoor mogen (inspringen)
      'kop\n[ ] a\n- b\n[ ] c', '[x] a\n[ ] b', '[ ] a', '\u2610\u2002a\n\u2611\u2002b\n\u2022\u2002c',
      [8, 8, '\n[ ] '], [2, 6, ''], [0, 4, '']])));
controle('zoekTekens: de punt is vandaag, vrij te combineren; een punt verderop in de tekst is tekst (13 dec)', () => {
  const w = (x) => { const u = K.zoekTekens(x); return u.teken + '[' + u.rest + ']' + (u.vandaag ? 'v' : ''); };
  return gelijk(JSON.stringify(['.', '. melk', '!.', '.^ heg', 'melk.', 'a . b', '/.', '&.>']).length > 0 && JSON.stringify(['.', '. melk', '!.', '.^ heg', 'melk.', 'a . b', '&.>'].map(w)), JSON.stringify(['.[]v', '.[melk]v', '!.[]v', '^.[heg]v', '[melk.]', '[a . b]', '&>.[]v']));
});
controle('totVandaag: vandaag en te laat, ook een week of maand die vandaag of eerder afloopt; morgen, deze week (nog niet om) en zonder datum niet (13 dec)', () => {
  const tv = K.totVandaag;
  return gelijk(JSON.stringify([tv('2026-12-13', '2026-12-13'), tv('2026-12-11', '2026-12-13'), tv('2026-12-14', '2026-12-13'), tv('2026-W50', '2026-12-13'), tv('2026-W50', '2026-12-10'), tv('2026-W49', '2026-12-10'), tv('2026-11', '2026-12-10'), tv('2026-12', '2026-12-31'), tv('', '2026-12-13')]), JSON.stringify([true, true, false, true, false, true, true, true, false]));
});
controle('maandenTerug: de dag zoveel maanden eerder; de 31e wordt de laatste dag van een kortere maand; over de jaargrens (13 dec)', () =>
  gelijk(JSON.stringify([K.maandenTerug('2026-12-13', 1), K.maandenTerug('2026-12-13', 6), K.maandenTerug('2026-12-13', 12), K.maandenTerug('2026-03-31', 1), K.maandenTerug('2026-01-15', 3), K.maandenTerug('2024-03-31', 1)]), JSON.stringify(['2026-11-13', '2026-06-13', '2025-12-13', '2026-02-28', '2025-10-15', '2024-02-29'])));
controle('nadrukLengte: te laat het aantal of gisteren, vandaag het woord of de hele periode, morgen het woord, later niets (13 dec)', () => {
  const n = laad('nadrukLengte').nadrukLengte, deel = (s, soort) => s.slice(0, n(s, soort));
  return gelijk(JSON.stringify([deel('−2d · vr 11 dec', 'laat'), deel('gisteren za 12 dec', 'laat'), deel('gisteren', 'laat'), deel('−1w · 30 nov–6 dec', 'laat'), deel('vr 11 dec', 'laat'), deel('november', 'laat'), deel('vandaag zo 13 dec', 'vandaag'), deel('vandaag', 'vandaag'), deel('7–13 dec', 'vandaag'), deel('december', 'vandaag'), deel('morgen ma 14 dec', 'morgen'), deel('morgen', 'morgen'), deel('ma 14 dec', 'morgen'), deel('+3d · wo 16 dec', ''), deel('vandaagse', 'vandaag')]),
    JSON.stringify(['−2d', 'gisteren', 'gisteren', '−1w', 'vr 11 dec', 'november', 'vandaag', 'vandaag', '7–13 dec', 'december', 'morgen', 'morgen', '', '', 'vandaagse']));
});
controle('schoonNotitie: een losse # onderaan valt weg (12 dec), ook meerdere en met lege regels ertussen; een # midden in de tekst en #tag blijven', () =>
  gelijk([K.schoonNotitie('nummer\n#'), K.schoonNotitie('nummer\n#\n\n # \n'), K.schoonNotitie('#'), K.schoonNotitie('a\n#\nb'), K.schoonNotitie('a\n#werk'), K.schoonNotitie('a #'), K.schoonNotitie('a\n#werk\n#')].join('|'), 'nummer|nummer||a\n#\nb|a\n#werk|a #|a\n#werk'));
controle('invoer: stuurtekens en spaties opgeschoond', () => gelijk(K.schoonTekst('  Melk;\nhalfvol | 1 L  '), 'Melk; halfvol | 1 L'));
controle('naam vergelijken: hoofdletters, spaties en NFC', () => gelijk(K.normNaam('  Crème   Fraîche ') === K.normNaam('crème fraîche'), true));

/* ---------- datamodel (stap 5): items, mappen, lijsten, map ---------- */
controle('item: soort actie of notitie (zonder = actie), lijst, van, op en opu; ongeldig = dat record overgeslagen', () => {
  const r = K.leesBestand(B({ items: {
    a1111: { naam: 'Bellen', soort: 'actie', lijst: 'l1111', op: '2026-11-29T08:30', opu: '2026-11-29T07:30' },
    n1111: { naam: 'Maten kozijn', soort: 'notitie', notitie: 'Breedte 82 cm' },
    k1111: { naam: 'Kopie', klaar: '2026-11-20T10:00', van: 'a1111' },
    x1111: { naam: 'Raar', soort: 'taak' }, x2222: { naam: 'Raar2', lijst: 'a b' }, x3333: { naam: 'Raar3', op: 'gisteren' }, x4444: { naam: 'Raar4', van: 5 } } }));
  return gelijk([r.ok, [...r.model.items.keys()].sort().join(), r.model.kapot.map((x) => x.id).sort().join(), r.model.items.get('n1111').soort, r.model.items.get('a1111').lijst].join('|'),
    'true|a1111,k1111,n1111|x1111,x2222,x3333,x4444|notitie|l1111');
});
controle('item: velden in vaste volgorde (naam, soort, lijst, datum, herhaal, …, op, opu), onbekende erachter', () => gelijk(
  JSON.stringify(uit(K, lees({ items: { a1111: { opu: '2026-11-29T07:30', zz: 1, op: '2026-11-29T08:30', notitie: 'n', datum: '2026-12', lijst: 'l1111', soort: 'actie', naam: 'X' } } })).items.a1111),
  '{"naam":"X","soort":"actie","lijst":"l1111","datum":"2026-12","notitie":"n","op":"2026-11-29T08:30","opu":"2026-11-29T07:30","zz":1}'));
controle('item: soort en lijst zetten (alleen geldige waarden); op en opu niet te zetten', () => {
  const k = kern(), m = lees({ items: { a1111: { naam: 'Bellen', op: '2026-11-29T08:30' } } });
  const z = (veld, oud, nieuw) => k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'a1111', veld, oud, nieuw })).status;
  return gelijk([z('soort', '', 'notitie'), z('soort', 'notitie', 'taak'), z('lijst', '', 'l2222'), z('lijst', 'l2222', 'a b'), z('op', '2026-11-29T08:30', '2026-11-29T09:00'), z('van', '', 'h1111')].join() + '|' + JSON.stringify(uit(k, m).items.a1111),
    'ok,vervallen,ok,vervallen,vervallen,ok|{"naam":"Bellen","soort":"notitie","lijst":"l2222","van":"h1111","op":"2026-11-29T08:30"}');
});
controle('notities horen niet bij de acties (actieLijst, opruimen); in de CSV als Notitie', () => {
  const m = lees({ items: { a1111: { naam: 'Bellen' }, n1111: { naam: 'Maten', soort: 'notitie', notitie: 'x' } } });
  return gelijk(K.actieLijst(m).map((a) => a.naam).join() + '|' + /\nMap\?;;Notitie;Maten;;x;;;\r/.test(K.backupCsv(m)), 'Bellen|true');
});
controle('2 dec: een gedane notitie gaat na de bewaartijd naar Archief, als notitie (was: nooit opgeruimd)', () => {
  const m = lees({ items: { a1111: { naam: 'Oud af', klaar: '2026-12-02T10:00' }, n1111: { naam: 'Maten', soort: 'notitie', klaar: '2026-12-02T10:00', notitie: 'x' }, n2222: { naam: 'Open', soort: 'notitie' } } });
  const n = K.opruimen(m, new Date(2028, 0, 10, 10, 0));
  const arch = Array.from(m.archief.values()).map((r) => r.naam + ':' + (r.wat || '')).sort().join();
  return gelijk(n + '|' + Array.from(m.items.keys()).join() + '|' + arch, '2|n2222|Maten:notitie,Oud af:');
});
controle('volgen (11 dec): een gedaan item dat je volgt, blijft na de bewaartijd in Gedaan; zonder volgen gaat het naar Archief; afvinken met volgen zet het veld (herhalend: op de gedane kopie)', () => {
  const m = lees({ items: { a1111: { naam: 'Gevolgd', klaar: '2026-12-02T10:00', volg: '1' }, a2222: { naam: 'Gewoon', klaar: '2026-12-02T10:00' }, a3333: { naam: 'Open' }, h1111: { naam: 'Elke week', datum: '2026-12-07', herhaal: 'week' } } });
  const n = K.opruimen(m, new Date(2028, 0, 10, 10, 0));
  const act = (id) => K.actieLijst(m).find((a) => a.id === id);
  const een = K.bouwAfvinken(act('a3333'), m.items.get('a3333'), '2028-01-10T10:00', '2028-01-10', '', '', true), zonder = K.bouwAfvinken(act('a3333'), m.items.get('a3333'), '2028-01-10T10:00', '2028-01-10', '', '');
  const her = K.bouwAfvinken(act('h1111'), m.items.get('h1111'), '2028-01-10T10:00', '2028-01-10', '', 'k1111', true);
  const kopie = her.find((h) => h.actie === 'nieuw');
  return gelijk([n, Array.from(m.items.keys()).sort().join(), een.some((h) => h.veld === 'volg' && h.nieuw === '1'), zonder.some((h) => h.veld === 'volg'), kopie.velden.volg, her.some((h) => h.veld === 'volg')].join('|'), '1|a1111,a3333,h1111|true|false|1|false');
});
controle('herhalen na afronden: de volgende keer is één periode na de dag van afronden (niet het vaste schema); de gewenste dag vervalt; zonder het veld het vaste schema', () => {
  const m = lees({ items: { hn111: { naam: 'Filter', datum: '2027-01-31', herhaal: 'kwartaal', herhaalNa: '1', maanddag: '31' }, hn222: { naam: 'Vast', datum: '2027-01-31', herhaal: 'kwartaal' } } });
  const act = (id) => K.actieLijst(m).find((a) => a.id === id), dat = (hs) => (hs.find((h) => h.veld === 'datum') || {}).nieuw, md = (hs) => { const h = hs.find((x) => x.veld === 'maanddag'); return h ? h.nieuw : '='; };
  const na = K.bouwAfvinken(act('hn111'), m.items.get('hn111'), '2027-02-20T10:00', '2027-02-20', '', 'kn111'), vast = K.bouwAfvinken(act('hn222'), m.items.get('hn222'), '2027-02-20T10:00', '2027-02-20', '', 'kn222');
  return gelijk([dat(na), md(na), dat(vast)].join('|'), '2027-05-20||2027-04-30');
});
controle('herhalen na afronden bij een periode (19 dec): de volgende keer is de periode van dezelfde soort waarin afronddag plus stap valt; op tijd, te laat en te vroeg; zonder het veld het vaste schema', () => {
  const geval = (datum, herhaal, vandaag, na) => {
    const m = lees({ items: { hp111: Object.assign({ naam: 'Filter', datum, herhaal }, na ? { herhaalNa: '1' } : {}) } });
    const a = K.actieLijst(m).find((x) => x.id === 'hp111');
    return (K.bouwAfvinken(a, m.items.get('hp111'), vandaag + 'T10:00', vandaag, '', 'kp111').find((h) => h.veld === 'datum') || {}).nieuw;
  };
  return gelijk([
    geval('2026-12', 'kwartaal', '2026-12-19', true), geval('2026-12', 'kwartaal', '2027-01-20', true), geval('2026-12', 'kwartaal', '2026-11-10', true),
    geval('2026-12', 'kwartaal', '2027-01-20', false),
    geval('2027-W05', 'week', '2027-02-20', true), geval('2027-W05', 'week', '2027-02-20', false),
    geval('2026-K4', 'jaar', '2027-02-01', true), geval('2026-K4', 'halfjaar', '2026-12-31', true), geval('2026', 'jaar', '2027-03-01', true), geval('2026-12', 'maand', '2027-01-31', true)].join('|'),
  '2027-03|2027-04|2027-02|2027-03|2027-W08|2027-W07|2028-K1|2027-K2|2028|2027-02');
});
controle('review 2 dec: een notitie met een klaar-moment van vóór 2 dec (samenloop) is open; het bestand telt als omgezet', () => {
  const r = kern().leesBestand(B({ items: { n1111: { naam: 'Oud', soort: 'notitie', klaar: '2025-06-01T10:00' }, n2222: { naam: 'Nieuw', soort: 'notitie', klaar: '2026-12-02T09:00' }, a1111: { naam: 'Actie', klaar: '2025-06-01T10:00' } } }));
  const r2 = kern().leesBestand(B({ items: { n2222: { naam: 'Nieuw', soort: 'notitie', klaar: '2026-12-02T09:00' } } }));
  return gelijk([r.omgezet, r.model.items.get('n1111').klaar || '-', r.model.items.get('n2222').klaar, r.model.items.get('a1111').klaar, r2.omgezet].join('|'), 'true|-|2026-12-02T09:00|2025-06-01T10:00|false');
});
controle('mappen: naam, notitie, link, kleur uit de vaste reeks, fav als volgnummer; op naam in het bestand', () => {
  const r = K.leesBestand(B({ mappen: { k2222: { naam: 'Werk', kleur: 'kobalt', fav: '2' }, k1111: { naam: 'Huis', kleur: 'leisteen', fav: '1', link: 'https://voorbeeld.nl/' },
    k3333: { naam: 'Raar', kleur: 'roze' }, k4444: { naam: 'Raar2', fav: '0' } } }));
  const o = r.ok && uit(K, r.model);
  return gelijk([r.ok, Object.keys(o.mappen).join(), r.model.kapot.map((x) => x.id).sort().join(), JSON.stringify(o.mappen.k2222)].join('|'),
    'true|k1111,k2222,k3333,k4444|k3333,k4444|{"naam":"Werk","kleur":"kobalt","fav":"2"}');
});
controle('mappen: nieuw (zelfde naam: de tweede heet "huis 2", 30 nov), kleur en fav zetten, hernoemen, weg', () => {
  const k = kern(), m = lees({ mappen: { k1111: { naam: 'Huis' } } });
  const st = [k.pasToe(m, H({ actie: 'nieuw', soort: 'map', id: 'k2222', velden: { naam: 'Werk' } })).status,
    k.pasToe(m, H({ actie: 'nieuw', soort: 'map', id: 'k3333', velden: { naam: 'huis' } })).status,
    k.pasToe(m, H({ actie: 'zet', soort: 'map', id: 'k2222', veld: 'kleur', oud: '', nieuw: 'oker' })).status,
    k.pasToe(m, H({ actie: 'zet', soort: 'map', id: 'k2222', veld: 'kleur', oud: 'oker', nieuw: 'roze' })).status,
    k.pasToe(m, H({ actie: 'zet', soort: 'map', id: 'k2222', veld: 'fav', oud: '', nieuw: '1' })).status,
    k.pasToe(m, H({ actie: 'zet', soort: 'map', id: 'k1111', veld: 'naam', oud: 'Huis', nieuw: 'Thuis' })).status,
    k.pasToe(m, H({ actie: 'weg', soort: 'map', id: 'k1111' })).status];
  return gelijk(st.join() + '|' + JSON.stringify(uit(k, m).mappen), 'ok,ok,ok,vervallen,ok,ok,ok|{"k3333":{"naam":"huis 2"},"k2222":{"naam":"Werk","kleur":"oker","fav":"1"}}');
});
controle('lijsten: een reeks in de volgorde van het bestand (id vooraan); nieuw komt achteraan; weg', () => {
  const k = kern(), m = lees({ lijsten: [{ id: 'z8pd4', naam: 'Tuin' }, { id: 'a3xm9', naam: 'Klussen' }] });
  const st = [k.pasToe(m, H({ actie: 'nieuw', soort: 'lijst', id: 'b4444', velden: { naam: 'Afval' } })).status, k.pasToe(m, H({ actie: 'nieuw', soort: 'lijst', id: 'b5555', velden: { naam: 'tuin' } })).status,
    k.pasToe(m, H({ actie: 'zet', soort: 'lijst', id: 'a3xm9', veld: 'naam', oud: 'Klussen', nieuw: 'Klusjes' })).status, k.pasToe(m, H({ actie: 'weg', soort: 'lijst', id: 'z8pd4' })).status];
  const t = k.schrijfBestand(m);
  return gelijk(st.join() + '|' + JSON.stringify(JSON.parse(t).lijsten) + '|' + /"lijsten": \[\n \{"id":"a3xm9","naam":"Klusjes"\},\n \{"id":"b4444","naam":"Afval"\},\n \{"id":"b5555","naam":"tuin 2"\}\n\]/.test(t),
    'ok,ok,ok,ok|[{"id":"a3xm9","naam":"Klusjes"},{"id":"b4444","naam":"Afval"},{"id":"b5555","naam":"tuin 2"}]|true');
});
controle('lijsten: favoriet (fav, volgnummer, 1 dec) zetten en weer weg; ongeldig nummer vervalt; in het bestand', () => {
  const k = kern(), m = lees({ lijsten: [{ id: 'z8pd4', naam: 'Tuin' }, { id: 'a3xm9', naam: 'Klussen' }] });
  const st = [k.pasToe(m, H({ actie: 'zet', soort: 'lijst', id: 'a3xm9', veld: 'fav', oud: '', nieuw: '1' })).status, k.pasToe(m, H({ actie: 'zet', soort: 'lijst', id: 'z8pd4', veld: 'fav', oud: '', nieuw: 'x' })).status];
  const t1 = JSON.stringify(JSON.parse(k.schrijfBestand(m)).lijsten);
  k.pasToe(m, H({ actie: 'zet', soort: 'lijst', id: 'a3xm9', veld: 'fav', oud: '1', nieuw: '' }));
  return gelijk(st.join() + '|' + t1 + '|' + JSON.stringify(JSON.parse(k.schrijfBestand(m)).lijsten) + '|' + (() => { const r = K.leesBestand(B({ map: { id: 'k1111', naam: 'Huis' }, lijsten: [{ id: 'l0001', naam: 'Tuin', fav: '0' }, { id: 'l0002', naam: 'Werk', fav: '2' }] })); return [...r.model.lijsten.keys()].join() + '/' + r.model.kapot.length; })(),
    'ok,vervallen|[{"id":"z8pd4","naam":"Tuin"},{"id":"a3xm9","naam":"Klussen","fav":"1"}]|[{"id":"z8pd4","naam":"Tuin"},{"id":"a3xm9","naam":"Klussen"}]|l0002/1');
});
controle('lijsten: geen reeks = onleesbaar; een element zonder naam of met een dubbele id: overgeslagen en op zijn plek bewaard (achteraan)', () => {
  const geen = K.leesBestand(B({ lijsten: { a3xm9: { naam: 'Klussen' } } })).reden;
  const r = K.leesBestand(B({ lijsten: [{ id: 'a3xm9', naam: 'Klussen' }, { id: 'b4444' }, { id: 'a3xm9', naam: 'Dubbel' }, { id: 'c5555', naam: 'Tuin' }] }));
  return gelijk([geen, r.ok, [...r.model.lijsten.keys()].join(), r.model.kapot.length, JSON.stringify(JSON.parse(K.schrijfBestand(r.model)).lijsten)].join('|'),
    'onjuiste-opbouw|true|a3xm9,c5555|2|[{"id":"a3xm9","naam":"Klussen"},{"id":"c5555","naam":"Tuin"},{"id":"b4444"},{"id":"a3xm9","naam":"Dubbel"}]');
});
controle('map (in het mapbestand): id en naam, vooraan in het bestand; zonder id of naam = onleesbaar', () => {
  const r = K.leesBestand(B({ map: { id: 'k7f2q', naam: 'Huis' }, items: {} }));
  const t = r.ok && K.schrijfBestand(r.model);
  return gelijk([r.ok, t && t.split('\n')[2].replace(/,$/, ''), K.leesBestand(B({ map: { naam: 'Huis' } })).reden, K.leesBestand(B({ map: 'Huis' })).reden].join('|'),
    'true|"map": {"id":"k7f2q","naam":"Huis"}|onjuiste-opbouw|onjuiste-opbouw');
});
controle('lege delen: mappen, lijsten en archief blijven weg; items staat er altijd', () => gelijk(K.schrijfBestand(lees({})), '{\n"versie": "' + K.FORMAAT + '",\n"instellingen": {},\n"items": {}\n}\n'));
controle('id: uniek over alle delen (ook mappen en lijsten)', () => {
  const m = lees({ mappen: { aaaaa: { naam: 'Huis' } }, lijsten: [{ id: 'bbbbb', naam: 'Tuin' }] });
  let i = 0; const reeks = [[0, 0, 0, 0, 0], [1, 1, 1, 1, 1], [2, 2, 2, 2, 2]];
  return gelijk(K.maakId(m, () => reeks[i++]), 'ccccc');
});

/* ---------- samenvoegen ---------- */
controle('nieuw: actie komt erin met id', () => {
  const k = kern(); const m = lees(VB);
  const r = k.pasToe(m, H({ actie: 'nieuw', soort: 'item', id: 'zol01', velden: { naam: 'Zolder opruimen', datum: '2026-12' } }));
  return gelijk(r.status + '|' + JSON.stringify(uit(k, m).items.zol01), 'ok|{"naam":"Zolder opruimen","datum":"2026-12"}');
});
controle('nieuw: twee apparaten maken offline allebei "bellen" → samengevoegd; wat erna komt volgt de bestaande id', () => {
  const k = kern(); const m = lees({ items: { bel01: { naam: 'Bellen' } } });
  const { resultaten, alias } = k.pasAllesToe(m, [
    H({ actie: 'nieuw', soort: 'item', id: 'xyz99', velden: { naam: ' bellen ' } }),
    H({ actie: 'zet', soort: 'item', id: 'xyz99', veld: 'notitie', oud: '', nieuw: 'na 17 uur' })
  ]);
  return gelijk(resultaten.map((r) => r.status).join() + '|' + alias.get('xyz99') + '|' + JSON.stringify(uit(k, m).items), 'samengevoegd,ok|bel01|{"bel01":{"naam":"Bellen","notitie":"na 17 uur"}}');
});
controle('nieuw: zelfde id nogmaals is "al"', () => {
  const k = kern(); const m = lees(VB);
  return gelijk(k.pasToe(m, H({ actie: 'nieuw', soort: 'item', id: 'act01', velden: { naam: 'Schilder bellen' } })).status, 'al');
});
controle('zet: echte botsing wint de laatste, met de vorige waarde', () => {
  const k = kern(); const m = lees(VB);
  const r = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: '', nieuw: 'nummer in mail' }));
  return gelijk(r.status + '|' + r.vorige + '|' + uit(k, m).items.act01.notitie, 'botsing|na 17 uur|nummer in mail');
});
/* Review 5 dec, punt 2: per veld onthouden wanneer het laatst gewijzigd is (gew); de wijziging die echt het laatst is gedaan wint. */
controle('gew: een wijziging met tijd legt per veld de tijd vast (wereldtijd, alleen later)', () => {
  const k = kern(); const m = lees(VB);
  k.pasToe(m, H({ tu: '2026-12-05T09:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'na 17 uur', nieuw: 'Rood model' }));
  k.pasToe(m, H({ tu: '2026-12-05T08:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'link', oud: '', nieuw: 'https://www.voorbeeld.nl/' }));
  k.pasToe(m, H({ tu: '2026-12-05T11:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'naam', oud: 'Schilder bellen', nieuw: 'Schilder mailen' }));
  k.pasToe(m, H({ tu: '2026-12-05T07:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'na 17 uur', nieuw: 'Rood model' })); // al, maar eerder: tijd blijft
  return gelijk(uit(k, m).items.act01.gew, 'link=2026-12-05T08:00 naam=2026-12-05T11:00 notitie=2026-12-05T09:00');
});
controle('gew: beide gewijzigd, de oudere wijziging komt later binnen: die vervalt (later-gewijzigd), de nieuwere blijft', () => {
  const k = kern(); const m = lees(VB);
  k.pasToe(m, H({ tu: '2026-12-05T12:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'na 17 uur', nieuw: 'Blauw model' }));
  const r = k.pasToe(m, H({ tu: '2026-12-05T10:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'na 17 uur', nieuw: 'Rood model' }));
  return gelijk(r.status + '|' + r.reden + '|' + r.vorige + '|' + uit(k, m).items.act01.notitie, 'vervallen|later-gewijzigd|Blauw model|Blauw model');
});
controle('gew: de nieuwere wijziging komt later binnen: die wint, met botsing en de vorige waarde', () => {
  const k = kern(); const m = lees(VB);
  k.pasToe(m, H({ tu: '2026-12-05T10:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'na 17 uur', nieuw: 'Rood model' }));
  const r = k.pasToe(m, H({ tu: '2026-12-05T12:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'na 17 uur', nieuw: 'Blauw model' }));
  return gelijk(r.status + '|' + r.vorige + '|' + uit(k, m).items.act01.notitie, 'botsing|Rood model|Blauw model');
});
controle('gew: alleen hetzelfde veld telt (een latere naamwijziging laat een oudere notitie niet verliezen)', () => {
  const k = kern(); const m = lees(VB);
  k.pasToe(m, H({ tu: '2026-12-05T09:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'na 17 uur', nieuw: 'Laptop' }));
  k.pasToe(m, H({ tu: '2026-12-05T12:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'naam', oud: 'Schilder bellen', nieuw: 'Schilder mailen' }));
  const r = k.pasToe(m, H({ tu: '2026-12-05T10:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'na 17 uur', nieuw: 'Telefoon' }));
  return gelijk(r.status + '|' + uit(k, m).items.act01.notitie, 'botsing|Telefoon');
});
controle('gew: ook de naam; zonder tijd (oudere app) of zonder gew (oud item): zoals vroeger, de laatste die binnenkomt', () => {
  const k = kern(); const m = lees(VB), m2 = lees(VB);
  k.pasToe(m, H({ tu: '2026-12-05T12:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'naam', oud: 'Schilder bellen', nieuw: 'Schilder mailen' }));
  const n = k.pasToe(m, H({ tu: '2026-12-05T10:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'naam', oud: 'Schilder bellen', nieuw: 'Schilder appen' }));
  const z = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'naam', oud: 'Schilder bellen', nieuw: 'Schilder appen' }));
  const o = k.pasToe(m2, H({ tu: '2026-12-05T10:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: '', nieuw: 'x' }));
  return gelijk(n.status + '|' + n.reden + ' ' + z.status + ' ' + o.status + '|' + uit(k, m).items.act01.naam, 'vervallen|later-gewijzigd botsing botsing|Schilder appen');
});
controle('gew: stille en technische velden (klaar, maanddag) krijgen geen tijd', () => {
  const k = kern(); const m = lees(VB);
  k.pasToe(m, H({ tu: '2026-12-05T10:00', actie: 'zet', soort: 'item', id: 'act01', veld: 'klaar', oud: '', nieuw: '2026-12-05T11:00' }));
  k.pasToe(m, H({ tu: '2026-12-05T10:00', actie: 'zet', soort: 'item', id: 'vui01', veld: 'maanddag', oud: '', nieuw: '5' }));
  const u = uit(k, m).items;
  return gelijk(String(u.act01.gew) + ' ' + String(u.vui01.gew), 'undefined undefined');
});
controle('gew: alleen bij items (een map of lijst krijgt geen gew); een stil veld (maanddag) ook geen botsingsregel', () => {
  const k = kern(); const m = lees({ mappen: { c0001: { naam: 'Huis' } } });
  k.pasToe(m, H({ tu: '2026-12-05T10:00', actie: 'zet', soort: 'map', id: 'c0001', veld: 'notitie', oud: '', nieuw: 'x' }));
  k.pasToe(m, H({ tu: '2026-12-05T10:00', actie: 'zet', soort: 'map', id: 'c0001', veld: 'naam', oud: 'Huis', nieuw: 'Thuis' }));
  return gelijk(JSON.stringify(uit(k, m).mappen.c0001) + '|' + (m.mappen.get('c0001').gew === undefined), '{"naam":"Thuis","notitie":"x"}|true');
});
controle('gew: opruimen haalt tijden ouder dan 30 dagen weg en telt dat (dan schrijven)', () => {
  const k = kern(); const m = lees({ items: { a0001: { naam: 'Oud', gew: 'naam=2026-10-01T10:00 notitie=2026-12-01T10:00' }, a0002: { naam: 'Ouder', gew: 'link=2026-09-01T10:00' }, a0003: { naam: 'Vers', gew: 'naam=2026-12-04T10:00' } } });
  const n = k.opruimen(m, new Date('2026-12-05T12:00:00Z'));
  const u = uit(k, m).items;
  return gelijk(n + '|' + u.a0001.gew + '|' + (u.a0002.gew === undefined) + '|' + u.a0003.gew, '2|notitie=2026-12-01T10:00|true|naam=2026-12-04T10:00');
});
controle('gew: een kapotte gew bij het lezen: overgeslagen en ongewijzigd bewaard (zoals elk ongeldig strikt veld)', () => {
  const r = kern().leesBestand(B({ items: { a0001: { naam: 'X', gew: 'naam=gisteren' } } }));
  return gelijk(String(r.ok) + '|' + r.model.items.size, 'true|0');
});
controle('zet: hetzelfde al gedaan = al; de oude waarde = ok', () => {
  const k = kern(); const m = lees(VB);
  return gelijk([k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'x', nieuw: 'na 17 uur' })).status,
    k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'na 17 uur', nieuw: 'morgen' })).status].join(), 'al,ok');
});
controle('zet: alleen bekende, zetbare velden', () => {
  const k = kern(); const m = lees(VB);
  return gelijk([k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'kleur', oud: '', nieuw: 'x' })).status,
    k.pasToe(m, H({ actie: 'zet', soort: 'archief', id: 'h0001', veld: 'tijd', oud: '', nieuw: '2026-11-20T15:31' })).status].join(), 'vervallen,vervallen');
});
controle('hernoemen: alleen de naam verandert (zelfde id); naar een bezette naam vervalt', () => {
  const k = kern(); const m = lees(VB);
  const a = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'naam', oud: 'Schilder bellen', nieuw: 'Schilder mailen' })).status;
  const b = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'naam', oud: 'Schilder mailen', nieuw: 'vuilnis BUITEN' })).status;
  return gelijk([a, b, uit(k, m).items.act01.naam].join('|'), 'ok|vervallen|Schilder mailen');
});
controle('handeling op een verwijderde actie vervalt (geen zombie); verwijderen en terug met dezelfde id', () => {
  const k = kern(); const m = lees(VB);
  const record = k.recordNaarJson('item', m.items.get('act01'));
  const st = [k.pasToe(m, H({ actie: 'weg', soort: 'item', id: 'act01' })).status, k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'na 17 uur', nieuw: 'x' })).status,
    k.pasToe(m, H({ actie: 'weg', soort: 'item', id: 'act01' })).status, k.pasToe(m, H({ actie: 'terug', soort: 'item', id: 'act01', record })).status, k.pasToe(m, H({ actie: 'terug', soort: 'item', id: 'act01', record })).status];
  return gelijk(st.join() + '|' + JSON.stringify(uit(k, m).items.act01), 'ok,vervallen,al,ok,al|{"naam":"Schilder bellen","notitie":"na 17 uur"}');
});
controle('terug: naam intussen opnieuw gebruikt → vervalt (naam bezet)', () => {
  const k = kern(); const m = lees({ items: { bel02: { naam: 'Bellen' } } });
  const r = k.pasToe(m, H({ actie: 'terug', soort: 'item', id: 'bel01', record: { naam: 'Bellen' } }));
  return gelijk(r.status + '|' + r.reden, 'vervallen|naam-bezet');
});
controle('vervangIds: id volgt een samenvoeging (ook bij Archief)', () => {
  const al = new Map([['oud01', 'nie01']]);
  return gelijk([K.vervangIds({ actie: 'zet', soort: 'item', id: 'oud01' }, al).id, K.vervangIds({ actie: 'archief', soort: 'archief', id: 'oud01' }, al).id, K.vervangIds({ actie: 'instelling', naam: 'archief' }, al).naam].join(), 'nie01,nie01,archief');
});
controle('handelingen: elke soort zegt welke velden een id bevatten', () => {
  const k = kern();
  const zonder = Object.keys(k.HANDELINGEN).filter((n) => !Array.isArray(k.HANDELINGEN[n].ids));
  return gelijk(zonder.join(), '');
});
controle('samengestelde emoji blijven heel (het lijmteken tussen twee emoji blijft); een los lijmteken in of na gewone tekst gaat weg', () => gelijk(JSON.stringify([K.schoonTekst('\u{1F468}\u200D\u{1F469}\u200D\u{1F467} thuis') === '\u{1F468}\u200D\u{1F469}\u200D\u{1F467} thuis', K.schoonTekst('\u{1F3F3}\uFE0F\u200D\u{1F308}') === '\u{1F3F3}\uFE0F\u200D\u{1F308}', K.schoonTekst('\u{1F469}\u{1F3FD}\u200D\u{1F4BB}') === '\u{1F469}\u{1F3FD}\u200D\u{1F4BB}', K.schoonTekst('Me\u200Dlk'), K.schoonTekst('melk\u200D\u{1F468}') === 'melk\u{1F468}', K.schoonTekst('\u{1F468}\u200Dmelk') === '\u{1F468}melk', K.schoonNotitie('\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\nregel') === '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\nregel']), JSON.stringify([true, true, true, 'Melk', true, true, true])));
controle('platte tekst: HTML-tags gaan eruit, losse < > blijven (B9); onzichtbare en richting-tekens weg (K20)', () => gelijk([
  K.schoonTekst(' Kaas <img src=x onerror=1> en <b>brood</b> 3 > 2 '), K.schoonTekst('kip < 500 g en > 2 stuks'), K.schoonTekst('<3 <!-- x --> ok </div>'),
  K.schoonTekst('Me\u200Blk\u202Eabc\uFEFF'), K.schoonTekst('<script>alert(1)</script>')].join('|'),
  'Kaas en brood 3 > 2|kip < 500 g en > 2 stuks|<3 ok|Melkabc|alert(1)'));
controle('platte tekst: lange plak met veel < blijft snel (K10)', () => { const s = Date.now(); K.schoonTekst('<'.repeat(80000) + 'a'); return gelijk(Date.now() - s < 200, true); });
controle('platte tekst: open "<!--" blijft snel; "<jong>" en "<oud>" blijven staan (K6)', () => {
  const s = Date.now(); K.schoonTekst('<!--' + 'a'.repeat(130000)); const snel = Date.now() - s < 300;
  return gelijk(snel + '|' + K.schoonTekst('Kaas <jong> of <oud>') + '|' + K.schoonTekst('a <B>b</B> <iframe src=x>c'), 'true|Kaas <jong> of <oud>|a b c');
});
controle('herhalen: maandelijks onthoudt de dag: 31 jan → 28 feb → 31 mrt → 30 apr (K5)', () => gelijk([
  K.volgendeKeer('2026-01-31', 'maand', '2026-01-31', 31), K.volgendeKeer('2026-02-28', 'maand', '2026-02-28', 31), K.volgendeKeer('2026-03-31', 'maand', '2026-03-31', 31),
  K.volgendeKeer('2028-02-29', 'jaar', '2028-02-29', 29), K.volgendeKeer('2029-02-28', 'jaar', '2029-02-28', 29)].join(),
  '2026-02-28,2026-03-31,2026-04-30,2029-02-28,2030-02-28'));
controle('link: alleen https; zonder schema komt https:// ervoor; http, javascript, data, naam/wachtwoord en geen domein geweigerd', () => {
  const v = (x) => K.veiligeLink(x);
  return gelijk([v('ah.nl/melk'), v(' https://www.ah.nl/p?x=1 '), v('http://ah.nl'), v('javascript:alert(1)'), v('JavaScript:alert(1)'), v('data:text/html,x'),
    v('https://naam:geheim@ah.nl'), v('https://localhost'), v('https://192.168.1.1'), v('ah .nl'), v('//ah.nl'), v(''), v('https://' + 'a'.repeat(2000) + '.nl')].join('|'),
    'https://ah.nl/melk|https://www.ah.nl/p?x=1|||||||||https://ah.nl/||');
});
controle('link: korte naam is het domein zonder www', () => gelijk(K.linkNaam('https://www.ah.nl/x') + '|' + K.linkNaam('https://recepten.ah.nl/') , 'ah.nl|recepten.ah.nl'));
controle('link of zoekwoorden: alleen een adres als het er echt op lijkt (extensie of /); schema:// = moet een veilig adres zijn; de rest een Google-zoekopdracht', () => {
  const l = (x) => String(K.linkVanInvoer(x));
  const z = K.linkVanInvoer('  philips   hue e27 ');
  return gelijk([l('gamma.nl'), z, K.linkTekst(z), K.linkNaam(z), l('gamma'), l('http://ah.nl'), l('javascript:alert(1)'), l(''), l('x'.repeat(201)),
    K.linkTekst('https://ah.nl/'), K.linkNaam('https://www.google.com/search?q=a&tbm=isch'), l('tomaat & ui'),
    l('ah.nl/bonus'), l('Dr.Oetker'), l('AH:bonus'), K.linkTekst(K.linkVanInvoer('AH:bonus')), l('1/2'), l('ftp://ah.nl')].join('|'),
    'https://gamma.nl/|https://www.google.com/search?q=philips+hue+e27|philips hue e27|"philips hue e27"|https://www.google.com/search?q=gamma|null|https://www.google.com/search?q=javascript%3Aalert(1)||null|https://ah.nl/|google.com|https://www.google.com/search?q=tomaat+%26+ui|' +
    'https://ah.nl/bonus|https://www.google.com/search?q=Dr.Oetker|https://www.google.com/search?q=AH%3Abonus|AH:bonus|https://www.google.com/search?q=1%2F2|null');
});
controle('link: een onveilige link in een handeling of het bestand wordt niet aangenomen of niet getoond', () => {
  const k = kern();
  const m = lees({ items: { a1111: { naam: 'Bellen', link: 'javascript:alert(1)' } } });
  const st = k.pasToe(m, { actie: 'zet', soort: 'item', id: 'a1111', veld: 'link', oud: 'javascript:alert(1)', nieuw: 'http://ah.nl' }).status;
  return gelijk(st + '|' + JSON.stringify(k.actieLijst(m)[0].link), 'vervallen|""');
});

/* ---------- tags ---------- */
controle('tags: # met een letter, aan het begin of na spatie/haakje; _ is spatie; geen subtags; dubbel telt één keer', () => gelijk(
  K.tagsVan('voor #kerst en (#Groot_Feest) #kerst a#nee #1nee #ok-2').map((g) => g.naam + '/' + g.sleutel).join(), 'kerst/kerst,Groot_Feest/groot_feest,ok-2/ok-2'));
controle('tags: hoofdletters en accenten tellen niet; zoeken met of zonder accent', () => gelijk(
  JSON.stringify([K.tagTelling(['#café', '#Cafe', '#crème_brûlée']).map((g) => g.naam + '/' + g.aantal), K.zoeker('#CAFE')('x', '#café'), K.zoeker('#café')('x', '#Cafe'), K.zoeker('#creme_b')('x', '#crème_brûlée'), K.zoeker('#creme b')('x', '#crème_brûlée')]),
  JSON.stringify([['café/2', 'crème_brûlée/1'], true, true, true, false])));
controle('zoeken: met # alleen op tags in de notitie (begint met), zonder # op de naam; # in een naam telt niet als tag', () => gelijk([
  K.zoeker('#ker')('Kaarsen', 'voor #kerst'), K.zoeker('#erst')('Kaarsen', 'voor #kerst'), K.zoeker('#kerst')('Lampjes #kerst', ''), K.zoeker('kaars')('Kaarsen', '#kerst'),
  K.zoeker('creme')('Crème', ''), K.zoeker('#groot_f')('X', '#Groot_Feest')].join(), 'true,false,false,true,true,true'));
controle('vet aan of uit (17 dec): selectie, woord bij de cursor, geen woord, al vet (binnen of buiten de selectie), spaties buiten', () => gelijk([
  K.vetWissel('bel de klant', 4, 6), K.vetWissel('bel de klant', 9, 9), K.vetWissel('a  b', 2, 2), K.vetWissel('bel *de* klant', 5, 7), K.vetWissel('bel *de* klant', 4, 8), K.vetWissel('bel de klant', 3, 7)].map((x) => x.join('/')).join('|'),
  '4/6/*de*/5/7|7/12/*klant*/8/13|2/2/**/3/3|4/8/de/4/6|4/8/de/4/6|4/6/*de*/5/7'));
controle('vet (17 dec): wat de knop maakt, wordt ook vet getoond (één sterretje, zoals vetDelen leest)', () => { const [van, tot, nieuw] = K.vetWissel('bel de klant', 4, 6), t = 'bel de klant'.slice(0, van) + nieuw + 'bel de klant'.slice(tot);
  return gelijk(JSON.stringify(K.vetDelen(t).filter((d) => d[1]).map((d) => d[0])), '["de"]'); });
controle('zoeken op naam én notitie, overal hetzelfde (17 dec); een gewijzigde notitie telt meteen', () => gelijk([K.zoeker('kozijn')('Raam', 'maat Kozijn 120'), K.zoeker('kozijn')('Raam', ''), K.zoeker('kozijn')('Raam', 'maat deur'), K.zoeker('raam')('Raam', null), K.zoekStukje('Raam', 'maat kozijn 120', 'kozijn'), K.zoekStukje('Raam', 'x', 'raam'), K.notitieStukje('Intro\n- hang bij de leverancier', 'leverancier'), K.notitieStukje('a\n[ ] ' + 'x'.repeat(90) + ' doel ' + 'y'.repeat(90), 'doel').slice(0, 6)].join('|'), 'true|false|false|true|maat kozijn 120||- hang bij de leverancier|[ ] …d'));
controle('zoeken: het stukje begint kort voor de treffer als die ver in de regel staat (een smal scherm toont alleen het begin); dichtbij het begin de hele regel', () => gelijk([K.notitieStukje('Afspraken uit het overleg van vorige week over de planning', 'planning'), K.notitieStukje('Kort over de planning van volgende week', 'planning'), K.notitieStukje('- ' + 'lang woord '.repeat(12) + 'doel', 'doel'), K.stukjeBegin('abcdefghijklmnopqrstuvwxyz', 24)].join('|'), '…week over de planning|Kort over de planning van volgende week|- …lang woord doel|8'));
controle('tags: telling per notitie, op naam', () => gelijk(K.tagTelling(['#kerst #kerst', 'voor #kerst #buiten', '', null]).map((x) => x.naam + ':' + x.aantal).join(), 'buiten:1,kerst:2'));

/* ---------- formaat ---------- */
controle('formaat: oude versies stap voor stap omzetten; onbekende tussenversie = niet lezen', () => {
  const tabel = [{ van: 'A-1', naar: 'A-2', doe: (d) => { d.stap = (d.stap || '') + '1'; } }, { van: 'A-2', naar: 'A-3', doe: (d) => { d.stap = (d.stap || '') + '2'; } }];
  const a = { versie: 'A-1' }, b = { versie: 'A-2' }, c = { versie: 'A-0' };
  return gelijk([K.migreren(a, tabel), a.versie, a.stap, K.migreren(b, tabel), b.stap, K.migreren(c, tabel)].join(), 'true,A-3,12,true,2,false');
});

controle('instellingen: standaard als hij ontbreekt of niet klopt; zet alleen geldige, zetbare velden', () => {
  const k = kern(), m = lees({});
  const st = [['gedaan', 'bewaren', '1w'], ['gedaan', 'bewaren', '2j'], ['opruimen', 'tot', '2026-11-21'], ['onbekend', 'x', '1'], ['archief', 'bewaren', '20']]
    .map(([naam, veld, nieuw]) => k.pasToe(m, H({ actie: 'instelling', naam, veld, nieuw })).status).join();
  const fout = lees({}); fout.instellingen.gedaan = { bewaren: '2j' };
  return gelijk([K.instelling(fout, 'gedaan', 'bewaren'), K.instelling(lees({}), 'archief', 'bewaren'), st, k.instelling(m, 'gedaan', 'bewaren'), k.instelling(m, 'archief', 'bewaren')].join('|'),
    '3m|500|ok,vervallen,vervallen,vervallen,ok|1w|20');
});
controle('schema: de regelsleutel verandert bij elk veld', () => {
  const s = (r) => K.recordSleutel('item', r);
  const basis = { id: 'a1111', naam: 'Bellen' };
  const varianten = [{ notitie: 'x' }, { link: 'https://a.nl/' }, { datum: '2026-12' }, { herhaal: 'week' }, { klaar: '2026-11-20T10:00' }, { vast: '1' }, { prio: 'hoog' }, { prio: 'laag' }, { naam: 'Mailen' }];
  const sl = new Set([s(basis)].concat(varianten.map((v) => s(Object.assign({}, basis, v)))));
  return gelijk(sl.size, varianten.length + 1);
});

/* ---------- items: periodes, herhalen, filters ---------- */
controle('herhalen: te laat gedane dag komt niet op vandaag, een lopende maand wel (punt 3)', () => gelijk([K.volgendeKeer('2026-11-16', 'week', '2026-11-23'), K.volgendeKeer('2026-11-23', 'week', '2026-11-23'), K.volgendeKeer('2026-10', 'maand', '2026-11-23'), K.volgendeKeer('2026-11-20', 'week', '2026-11-23')].join(),
  '2026-11-30,2026-11-30,2026-11,2026-11-27'));
controle('groepen: te laat, deze week (t/m zondag), later, geen', () => gelijk(['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11', '2026-10', '2026-K4', '2027', ''].map((d) => K.actieGroep(d, '2026-11-21')).join(),
  'laat,week,week,later,later,laat,later,later,geen'));
controle('week (10): ISO-week, ook over de jaargrens (week 53, week 1)', () => gelijk(['2026-11-28', '2026-11-30', '2026-12-31', '2027-01-03', '2027-01-04', '2026-01-01', '2021-01-03'].map((d) => K.weekVan(d)).join(),
  '2026-W48,2026-W49,2026-W53,2026-W53,2027-W01,2026-W01,2020-W53'));
controle('week: geldig alleen als die week bestaat; grenzen maandag–zondag; verschuiven', () => gelijk([K.periodeSoort('2026-W53'), K.periodeSoort('2027-W53'), K.periodeSoort('2026-W00'), K.periodeSoort('2026-W1'),
  JSON.stringify(K.periodeGrenzen('2026-W53')), K.verschuif('2026-W53', 1, 'week'), K.verschuif('2027-W01', -1, 'week'), K.verschuif('2026-W49', 4, 'week')].join('|'),
  'week|||' + '|{"begin":"2026-12-28","eind":"2027-01-03"}|2027-W01|2026-W53|2026-W53'));
controle('week: tekst, groep, herhalen, soort wisselen, filter', () => gelijk([K.periodeTekst('2026-W49', '2026-11-28'), K.periodeTekst('2027-W01', '2026-11-28', true), K.periodeTekst('2026-W48', '2026-11-28'),
  K.actieGroep('2026-W48', '2026-11-28'), K.actieGroep('2026-W47', '2026-11-28'), K.actieGroep('2026-W49', '2026-11-28'),
  K.volgendeKeer('2026-W40', 'week', '2026-11-28'), K.volgendeKeer('2026-W48', 'week', '2026-11-28'), K.herhaalTekst('2026-W49', 'week'), K.herhaalTekst('2026-W49', 'maand'),
  K.naarSoort('2026-12-05', 'week', '2026-11-28'), K.naarSoort('2026-W49', 'dag', '2026-11-28'), K.naarSoort('2026-W49', 'maand', '2026-11-28'),
  K.inFilter('2026-W48', 'nu', '2026-11-28'), K.inFilter('2026-W49', 'nu', '2026-11-28'), K.inFilter('2026-W49', 'maand', '2026-11-28')].join('|'),
  'wk49 30 nov – 6 dec|week 1 2027 (4–10 jan)|wk48 23–29 nov|week|laat|later|2026-W48|2026-W49|Elke week||2026-W49|2026-11-30|2026-12|true|false|false'));
controle('week: soort wisselen telt bij de donderdag (week 1 = januari); een week over de jaar- of maandgrens hoort bij Week', () => gelijk([
  K.naarSoort('2026-W01', 'maand', '2026-11-28'), K.naarSoort('2026-W01', 'jaar', '2026-11-28'), K.naarSoort('2027', 'week', '2026-11-28'), K.naarSoort('2027-01', 'week', '2026-11-28'),
  ['nu', 'later', 'ooit', 'alles'].map((f) => K.inFilter('2026-W53', f, '2026-12-30')).join('/'), ['nu', 'later'].map((f) => K.inFilter('2026-W49', f, '2026-11-30')).join('/')].join('|'),
  '2026-01|2026|2027-W01|2027-W01|true/false/false/true|true/false'));
controle('R10: naar Dag = vandaag als die in de periode valt, anders de eerste dag', () => gelijk([K.naarSoort('2026-W48', 'dag', '2026-11-28'), K.naarSoort('2026-11', 'dag', '2026-11-28'), K.naarSoort('2026-K4', 'dag', '2026-11-28'),
  K.naarSoort('2026-W49', 'dag', '2026-11-28'), K.naarSoort('2026-12', 'dag', '2026-11-28'), K.naarSoort('', 'dag', '2026-11-28')].join(), '2026-11-28,2026-11-28,2026-11-28,2026-11-30,2026-12-01,2026-11-28'));
controle('R12: actieLijst kent het einde van de periode', () => gelijk(K.actieLijst(lees({ items: { a1111: { naam: 'X', datum: '2026-W49' }, a2222: { naam: 'Y' } } })).map((a) => a.eind).join('|'), '2026-12-06|'));
controle('week: bestand en zet aanvaarden 2026-W49 als datum, herhalen alleen per week', () => {
  const k = kern(); const m = lees({ items: { act01: { naam: 'Ramen lappen' } } });
  const a = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'datum', oud: '', nieuw: '2026-W49' })).status;
  const b = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'datum', oud: '2026-W49', nieuw: '2026-W60' })).status;
  const l = K.actieLijst(Object.assign(lees({}), { items: m.items })).find((x) => x.id === 'act01');
  return gelijk([a, b, l.datum].join('|'), 'ok|vervallen|2026-W49');
});
controle('periode: vandaag en morgen in de lijst, niet in het lange formaat', () => gelijk([K.periodeTekst('2026-11-21', '2026-11-21'), K.periodeTekst('2026-11-22', '2026-11-21'), K.periodeTekst('2026-11-21', '2026-11-21', true)].join('|'),
  'vandaag|morgen|za 21 november'));
controle('herhaaltekst: hoe een herhaling uitpakt', () => gelijk([
  K.herhaalTekst('2026-11-29', 'week'), K.herhaalTekst('2026-12-05', 'maand'), K.herhaalTekst('2027-02-28', 'maand'), K.herhaalTekst('2026-12-31', 'maand'), K.herhaalTekst('2027-02-28', 'maand', 31),
  K.herhaalTekst('2026-12-05', 'kwartaal'), K.herhaalTekst('2026-12-31', 'kwartaal'), K.herhaalTekst('2026-12-05', 'jaar'), K.herhaalTekst('2028-02-29', 'jaar'),
  K.herhaalTekst('2026-12', 'maand'), K.herhaalTekst('2026-12', 'kwartaal'), K.herhaalTekst('2026-12', 'jaar'), K.herhaalTekst('2026-K4', 'kwartaal'), K.herhaalTekst('2026-K4', 'jaar'),
  K.herhaalTekst('2027', 'jaar'), K.herhaalTekst('2026-12', 'week'), K.herhaalTekst('', 'week'), K.herhaalTekst('2026-12-05', '')].join('|'),
  'Elke zondag|Elke maand op de 5e|Elke maand op de 28e|Elke maand op de 31e of de laatste dag|Elke maand op de 31e of de laatste dag|' +
  'Elk kw.: 5 mrt, 5 jun, 5 sep en 5 dec|Elk kw.: 31 mrt, 30 jun, 30 sep en 31 dec|Elk jaar op 5 dec|Elk jaar op 29 feb, anders 28 feb|' +
  'Elke maand|Elk kwartaal: mrt, jun, sep en dec|Elk jaar in dec|Elk kwartaal|Elk jaar in K4|Elk jaar|||'));
controle('Nu tot en met zondag, ook als vandaag zondag is; maandag = Later', () => gelijk(['2026-11-29', '2026-11-30', '2026-W48'].map((d) => ['nu', 'later'].find((f) => K.inFilter(d, f, '2026-11-29'))).join(), 'nu,later,nu'));
controle('lezen: actie met onbekende datum komt in het logboek (K9)', () => gelijk(
  K.leesBestand(B({ items: { a1111: { naam: 'APK', datum: '2026-13' } } })).model.opgelost.join(), 'APK: onbekende datum "2026-13", getoond zonder periode'));
controle('actie vastzetten (29 nov) en prioriteit (2 dec): vast "1", prio hoog of laag, gedeeld in het bestand', () => {
  const k = kern(), m = k.leegModel();
  k.pasToe(m, { actie: 'nieuw', soort: 'item', id: 'act01', velden: { naam: 'Bellen' } });
  const r = [k.pasToe(m, { actie: 'zet', soort: 'item', id: 'act01', veld: 'vast', oud: '', nieuw: '1' }).status, k.pasToe(m, { actie: 'zet', soort: 'item', id: 'act01', veld: 'prio', oud: '', nieuw: '1' }).status,
    k.pasToe(m, { actie: 'zet', soort: 'item', id: 'act01', veld: 'prio', oud: '', nieuw: 'laag' }).status, k.pasToe(m, { actie: 'zet', soort: 'item', id: 'act01', veld: 'ster', oud: '', nieuw: '1' }).status];
  const j = JSON.parse(k.schrijfBestand(m)).items.act01, l = k.actieLijst(m)[0];
  return gelijk([r.join(), j.vast, j.prio, 'ster' in j, l.vast, l.prio].join('|'), 'ok,vervallen,ok,vervallen|1|laag|false|true|laag');
});
controle('periode: grenzen van dag, maand, kwartaal en jaar', () => gelijk(['2026-11-27', '2026-02', '2026-K4', '2027'].map((d) => { const g = K.periodeGrenzen(d); return g.begin + '/' + g.eind; }).join(),
  '2026-11-27/2026-11-27,2026-02-01/2026-02-28,2026-10-01/2026-12-31,2027-01-01/2027-12-31'));
controle('periode: verschuiven, ook over het jaar en de 31e naar een kortere maand', () => gelijk([K.verschuif('2026-11-27', 1, 'week'), K.verschuif('2026-01-31', 1, 'maand'), K.verschuif('2026-12', 1, 'maand'),
  K.verschuif('2026-K4', 1, 'kwartaal'), K.verschuif('2026-K2', 1, 'jaar'), K.verschuif('2026-11', 1, 'kwartaal'), K.verschuif('2026', -1, 'jaar'), K.verschuif('2026-03-01', -1, 'dag')].join(),
  '2026-12-04,2026-02-28,2027-01,2027-K1,2027-K2,2027-02,2025,2026-02-28'));
controle('herhalen: de volgende keer slaat voorbije over', () => gelijk([K.volgendeKeer('2026-11-20', 'week', '2026-11-21'), K.volgendeKeer('2026-08-10', 'week', '2026-11-21'),
  K.volgendeKeer('2026-10', 'maand', '2026-11-21'), K.volgendeKeer('2026-K3', 'kwartaal', '2026-11-21'), K.volgendeKeer('2026-11-21', 'jaar', '2026-11-21')].join(),
  '2026-11-27,2026-11-23,2026-11,2026-K4,2027-11-21'));
controle('doen-filters: Nu (te laat + deze week), Later (daarna), Ooit (zonder periode), elk precies één; Alles = alles (28 nov; Herhaal is sinds 12 dec een schakelaar, geen periode)', () => gelijk([
  ['nu', 'later', 'ooit', 'alles'].map((f) => ['2026-10', '2026-11-22', '2026-11-30', '2026-12', '2026-K4', '2027', '-'].filter((d) => K.inFilter(d === '-' ? '' : d, f, '2026-11-21')).join('+')).join(' / '),
  ['nu', 'later', 'ooit'].map((f) => ['2026-08-09', '2026-08', '2026-K2', '2025', '2026-W31'].filter((d) => K.inFilter(d, f, '2026-08-05')).join('+')).join(' / ')].join(' | '),
  '2026-10+2026-11-22 / 2026-11-30+2026-12+2026-K4+2027 / - / 2026-10+2026-11-22+2026-11-30+2026-12+2026-K4+2027+- | ' +
  '2026-08-09+2026-K2+2025+2026-W31 / 2026-08 / '));
controle('periode: andere soort kiezen houdt de plek; teksten kort en lang', () => gelijk([K.naarSoort('2026-11-27', 'kwartaal', '2026-11-21'), K.naarSoort('', 'maand', '2026-11-21'), K.naarSoort('2026-K2', 'dag', '2026-11-21'),
  K.periodeTekst('2026-11-27', '2026-11-21'), K.periodeTekst('2027-01-05', '2026-11-21'), K.periodeTekst('2026-12', '2026-11-21'), K.periodeTekst('2026-K4', '2026-11-21'), K.periodeTekst('2026-11-27', '2026-11-21', true),
  K.periodeTekst('2026-12', '2026-11-21', true), K.periodeTekst('2026-K4', '2026-11-21', true), K.periodeTekst('2027-K1', '2026-11-21')].join('|'),
  '2026-K4|2026-11|2026-04-01|vr 27 nov|di 5 jan \'27|dec|K4|vr 27 november|december|kwartaal 4|K1 \'27'));
controle('items: open = nooit gedaan of herhalend; ongeldige herhaling bij een periode telt niet; onveilige link niet', () => {
  const al = K.actieLijst(lees({ items: { a1111: { naam: 'Vuilnis', datum: '2026-11-27', herhaal: 'week', klaar: '2026-11-20T08:00' }, a2222: { naam: 'Lamp', klaar: '2026-11-20T08:00' },
    a3333: { naam: 'Filter', datum: '2026-12', herhaal: 'week', link: 'javascript:x' } } }));
  return gelijk(al.map((a) => a.naam + ':' + a.open + ':' + a.herhaal + ':' + a.link).join(), 'Filter:true::,Lamp:false::,Vuilnis:true:week:');
});
controle('items: ongeldige datum, herhaling of link in een handeling vervalt', () => {
  const k = kern(); const m = lees({ items: { a1111: { naam: 'X' } } });
  return gelijk(['2026-13-40', '2026-02-30', '2026-13', 'morgen'].map((d) => k.pasToe(m, { actie: 'zet', soort: 'item', id: 'a1111', veld: 'datum', oud: '', nieuw: d }).status).join() + '|' +
    k.pasToe(m, { actie: 'zet', soort: 'item', id: 'a1111', veld: 'herhaal', oud: '', nieuw: 'dag' }).status + '|' + k.pasToe(m, { actie: 'zet', soort: 'item', id: 'a1111', veld: 'link', oud: '', nieuw: 'http://x.nl' }).status,
    'vervallen,vervallen,vervallen,vervallen|vervallen|vervallen');
});
controle('jaartal alleen als het niet dit jaar is: lijst en leesstand/kiezer', () => gelijk([
  K.periodeTekst('2026-03-05', '2026-11-26'), K.periodeTekst('2026-03-05', '2026-11-26', true), K.periodeTekst('2027-03-05', '2026-11-26', true),
  K.periodeTekst('2026-12', '2026-11-26', true), K.periodeTekst('2027-01', '2026-11-26', true), K.periodeTekst('2027-K1', '2026-11-26', true)].join('|'),
  'do 5 mrt|do 5 maart|vr 5 maart 2027|december|januari 2027|kwartaal 1 2027'));

/* ---------- afvinken ---------- */
const bouwTest = (delen, fn) => { const k = kern(); const m = lees(delen); return fn(k, m); };
controle('3.1 afvinken: herhalend schuift door en onthoudt de dag van de maand; Archief alleen met een id', () => bouwTest(
  { items: { a1111: { naam: 'Huur', datum: '2026-01-31', herhaal: 'maand' }, a2222: { naam: 'Bellen' } } }, (k, m) => {
    const L = k.actieLijst(m);
    const huur = L.find((a) => a.id === 'a1111'), bel = L.find((a) => a.id === 'a2222');
    const h1 = k.bouwAfvinken(huur, m.items.get('a1111'), '2026-02-01T10:00', '2026-02-01', 'h1111');
    const h2 = k.bouwAfvinken(bel, m.items.get('a2222'), '2026-02-01T10:00', '2026-02-01', '');
    return gelijk([h1.map((h) => h.actie + (h.veld ? ':' + h.veld + '=' + h.nieuw : '')).join(), h2.map((h) => h.actie).join()].join('|'),
      'archief,zet:datum=2026-02-28,zet:maanddag=31,zet:klaar=2026-02-01T10:00|zet');
  }));
controle('afvinken (29 nov): eenmalig → vast en prioriteit eraf; herhalend houdt ze', () => bouwTest(
  { items: { a1111: { naam: 'Huur', datum: '2026-01-31', herhaal: 'maand', vast: '1', prio: 'hoog' }, a2222: { naam: 'Bellen', vast: '1', prio: 'hoog' }, a3333: { naam: 'Mailen', prio: 'laag' } } }, (k, m) => {
    const L = k.actieLijst(m), a = (id) => L.find((x) => x.id === id);
    const vel = (id) => k.bouwAfvinken(a(id), m.items.get(id), '2026-02-01T10:00', '2026-02-01', '').filter((h) => h.veld === 'vast' || h.veld === 'prio').map((h) => h.veld + '=' + h.nieuw).join();
    return gelijk([vel('a1111'), vel('a2222'), vel('a3333')].join('|'), '|vast=,prio=|prio=');
  }));
controle('tijdstip van gedaan wijzigen (Gedaan, 7 dec) terwijl het elders al is teruggezet: vervalt, het blijft open; afvinken en twee keer afvinken werken zoals altijd', () => {
  const k = kern(), m = lees({ items: { a1111: { naam: 'Bellen', klaar: '2026-11-20T10:00' }, a2222: { naam: 'Mail' }, a3333: { naam: 'Post', klaar: '2026-11-20T10:00' } } });
  k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'a1111', veld: 'klaar', oud: '2026-11-20T10:00', nieuw: '' }));
  const w = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'a1111', veld: 'klaar', oud: '2026-11-20T10:00', nieuw: '2026-11-19T09:00' }));
  const af = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'a2222', veld: 'klaar', oud: '', nieuw: '2026-11-21T10:00' })).status;
  const twee = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'a3333', veld: 'klaar', oud: '', nieuw: '2026-11-21T10:00' })).status;
  const ok = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'a3333', veld: 'klaar', oud: '2026-11-21T10:00', nieuw: '2026-11-19T09:00' })).status;
  return gelijk([w.status, w.reden, m.items.get('a1111').klaar || '', af, twee, ok, m.items.get('a3333').klaar].join('|'), 'vervallen|heropend||ok|ok|ok|2026-11-19T09:00');
});
controle('terugdraaien: klaar leeg maakt de actie weer open', () => {
  const k = kern(), m = lees({ items: { a1111: { naam: 'Bellen', klaar: '2026-11-20T10:00' } } });
  const r = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'a1111', veld: 'klaar', oud: '2026-11-20T10:00', nieuw: '' })).status;
  return gelijk(r + '|' + k.actieLijst(m)[0].open, 'ok|true');
});

/* ---------- stap 8: lijsten, notities, Gedaan ---------- */
controle('stap 8: herhalend afvinken laat een gedane kopie achter (met lijst en notitie, van = de herhalende)', () => bouwTest(
  { lijsten: [{ id: 'l1111', naam: 'Tuin' }], items: { a1111: { naam: 'Gras', datum: '2026-02-01', herhaal: 'week', lijst: 'l1111', notitie: 'kort' } } }, (k, m) => {
    const a = k.actieLijst(m)[0];
    const hs = k.bouwAfvinken(a, m.items.get('a1111'), '2026-02-01T10:00', '2026-02-01', '', 'k1111');
    for (const h of hs) k.pasToe(m, H(h));
    const kop = m.items.get('k1111');
    return gelijk([kop.naam, kop.klaar, kop.datum, kop.van, kop.lijst, kop.notitie, m.items.get('a1111').datum].join('|'), 'Gras|2026-02-01T10:00|2026-02-01|a1111|l1111|kort|2026-02-08');
  }));
controle('stap 8: eenmalig afvinken maakt geen kopie, ook niet met een kopie-id', () => bouwTest(
  { items: { a1111: { naam: 'Bellen' } } }, (k, m) => gelijk(k.bouwAfvinken(k.actieLijst(m)[0], m.items.get('a1111'), '2026-02-01T10:00', '2026-02-01', '', 'k1111').filter((h) => h.actie === 'nieuw').length, 0)));
controle('stap 8: kopie terugtikken (de laatste keer) zet de herhalende terug en haalt de kopie weg', () => bouwTest(
  { items: { a1111: { naam: 'Gras', datum: '2026-02-01', herhaal: 'week' } } }, (k, m) => {
    for (const h of k.bouwAfvinken(k.actieLijst(m)[0], m.items.get('a1111'), '2026-02-01T10:00', '2026-02-01', '', 'k1111')) k.pasToe(m, H(h));
    const kop = k.actieLijst(m).find((x) => x.id === 'k1111');
    for (const h of k.bouwTerugGedaan(kop, m.items.get('k1111'), m.items.get('a1111'))) k.pasToe(m, H(h));
    const her = m.items.get('a1111');
    return gelijk([m.items.has('k1111'), her.datum, her.klaar || ''].join('|'), 'false|2026-02-01|');
  }));
controle('4 dec: maandelijks op de laatste dag (30 nov, maanddag 31): afronden, terugtikken, opnieuw afronden → 31 dec, niet 30 dec', () => bouwTest(
  { items: { a1111: { naam: 'Huur', datum: '2026-11-30', herhaal: 'maand', maanddag: '31' } } }, (k, m) => {
    const her = () => m.items.get('a1111'), st = [];
    for (const h of k.bouwAfvinken(k.actieLijst(m)[0], her(), '2026-11-30T10:00', '2026-11-30', '', 'k1111')) k.pasToe(m, H(h));
    st.push(her().datum + '/' + (her().maanddag || '') + '/kopie ' + (m.items.get('k1111').maanddag || ''));
    for (const h of k.bouwTerugGedaan(k.actieLijst(m).find((x) => x.id === 'k1111'), m.items.get('k1111'), her())) k.pasToe(m, H(h));
    st.push(her().datum + '/' + (her().maanddag || ''));
    for (const h of k.bouwAfvinken(k.actieLijst(m).find((x) => x.id === 'a1111'), her(), '2026-11-30T11:00', '2026-11-30', '', 'k2222')) k.pasToe(m, H(h));
    st.push(her().datum + '/' + (her().maanddag || ''));
    return gelijk(st.join(' | '), '2026-12-31//kopie 31 | 2026-11-30/31 | 2026-12-31/');
  }));
controle('4 dec: terugtikken met de datum op de gewenste dag laat de maanddag leeg (31 jan → 28 feb met maanddag 31 → terug: 31 jan, leeg)', () => bouwTest(
  { items: { a1111: { naam: 'Huur', datum: '2026-01-31', herhaal: 'maand' } } }, (k, m) => {
    const her = () => m.items.get('a1111');
    for (const h of k.bouwAfvinken(k.actieLijst(m)[0], her(), '2026-01-31T10:00', '2026-01-31', '', 'k1111')) k.pasToe(m, H(h));
    const na = her().datum + '/' + (her().maanddag || '');
    for (const h of k.bouwTerugGedaan(k.actieLijst(m).find((x) => x.id === 'k1111'), m.items.get('k1111'), her())) k.pasToe(m, H(h));
    return gelijk(na + ' | ' + her().datum + '/' + (her().maanddag || ''), '2026-02-28/31 | 2026-01-31/');
  }));
controle('4 dec: een oude kopie zonder maanddag laat de maanddag van de herhalende ongemoeid; per week krijgt de kopie geen maanddag', () => bouwTest(
  { items: { a1111: { naam: 'Huur', datum: '2026-02-28', herhaal: 'maand', maanddag: '31', klaar: '2026-01-31T10:00' }, k1111: { naam: 'Huur', datum: '2026-01-31', klaar: '2026-01-31T10:00', van: 'a1111' },
    a2222: { naam: 'Gras', datum: '2026-02-04', herhaal: 'week' } } }, (k, m) => {
    for (const h of k.bouwTerugGedaan(k.actieLijst(m).find((x) => x.id === 'k1111'), m.items.get('k1111'), m.items.get('a1111'))) k.pasToe(m, H(h));
    const w = k.bouwAfvinken(k.actieLijst(m).find((x) => x.id === 'a2222'), m.items.get('a2222'), '2026-02-04T10:00', '2026-02-04', '', 'k2222').find((h) => h.actie === 'nieuw');
    return gelijk(m.items.get('a1111').datum + '/' + (m.items.get('a1111').maanddag || '') + ' | week ' + (w.velden.maanddag || '-'), '2026-01-31/31 | week -');
  }));
controle('4 dec: dezelfde keer op twee apparaten afgevinkt: één regel in Archief, één kopie, één keer doorschuiven', () => bouwTest(
  { items: { a1111: { naam: 'Gras', datum: '2026-02-01', herhaal: 'week' } } }, (k, m) => {
    const snap = JSON.parse(JSON.stringify(m.items.get('a1111'))), a = k.actieLijst(m)[0];
    const hs = k.bouwAfvinken(a, snap, '2026-02-01T10:00', '2026-02-01', 'h1111', 'k1111').concat(k.bouwAfvinken(a, snap, '2026-02-01T10:05', '2026-02-01', 'h2222', 'k2222'));
    for (const h of hs) k.pasToe(m, H(h));
    return gelijk([m.archief.size, [...m.items.values()].filter((r) => r.van).length, m.items.get('a1111').datum].join('|'), '1|1|2026-02-08');
  }));
controle('4 dec: datum met de hand verschoven terwijl elders dezelfde keer wordt afgevinkt: Archief-regel en kopie komen toch door', () => bouwTest(
  { items: { a1111: { naam: 'Gras', datum: '2026-02-01', herhaal: 'week' } } }, (k, m) => {
    const snap = JSON.parse(JSON.stringify(m.items.get('a1111'))), a = k.actieLijst(m)[0];
    const hs = k.bouwAfvinken(a, snap, '2026-02-01T10:05', '2026-02-01', 'h2222', 'k2222');
    k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'a1111', veld: 'datum', oud: '2026-02-01', nieuw: '2026-02-15' }));
    for (const h of hs) k.pasToe(m, H(h));
    return gelijk([m.archief.size, m.items.has('k2222'), m.items.get('a1111').klaar].join('|'), '1|true|2026-02-01T10:05');
  }));
controle('4 dec: hernoemd en dan teruggetikt: precies zijn regel in Archief weg (kopie en gewone actie); een oude zonder id op naam en tijd', () => bouwTest(
  { items: { a1111: { naam: 'Gras', datum: '2026-02-01', herhaal: 'week' }, b1111: { naam: 'Bellen' }, c1111: { naam: 'Mailen', klaar: '2026-01-05T09:00' } },
    archief: { h9999: { naam: 'Mailen', tijd: '2026-01-05T09:00' } } }, (k, m) => {
    for (const h of k.bouwAfvinken(k.actieLijst(m).find((x) => x.id === 'a1111'), m.items.get('a1111'), '2026-02-01T10:00', '2026-02-01', 'h1111', 'k1111')) k.pasToe(m, H(h));
    k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'k1111', veld: 'naam', oud: 'Gras', nieuw: 'Gras maaien' }));
    for (const h of k.bouwTerugGedaan(k.actieLijst(m).find((x) => x.id === 'k1111'), m.items.get('k1111'), m.items.get('a1111'), m.archief)) k.pasToe(m, H(h));
    const r1 = m.archief.has('h1111');
    for (const h of k.bouwAfvinken(k.actieLijst(m).find((x) => x.id === 'b1111'), m.items.get('b1111'), '2026-02-01T11:00', '2026-02-01', 'h2222', '')) k.pasToe(m, H(h));
    const idMee = m.items.get('b1111').archief;
    k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'b1111', veld: 'naam', oud: 'Bellen', nieuw: 'Bellen met de bank' }));
    for (const h of k.bouwTerugGedaan(k.actieLijst(m).find((x) => x.id === 'b1111'), m.items.get('b1111'), null, m.archief)) k.pasToe(m, H(h));
    for (const h of k.bouwTerugGedaan(k.actieLijst(m).find((x) => x.id === 'c1111'), m.items.get('c1111'), null, m.archief)) k.pasToe(m, H(h));
    return gelijk([r1, idMee, m.archief.has('h2222'), m.items.get('b1111').archief || '', m.archief.has('h9999')].join('|'), 'false|h2222|false||false');
  }));
{
  /* Verloren antwoord (4 dec): de upload lukte, de app weet het niet en stuurt dezelfde wachtrij nog eens. */
  const NU2 = new Date('2026-11-21T10:00:00'), F0 = B({ items: { a1111: { naam: 'Bellen' }, b1111: { naam: 'Mailen' } } });
  const hA = [H({ hid: 'aaaaaa', actie: 'zet', soort: 'item', id: 'a1111', veld: 'notitie', oud: '', nieuw: 'om 3 uur' }), H({ hid: 'aaaaab', actie: 'nieuw', soort: 'item', id: 'c1111', velden: { naam: 'Kopen' } })];
  const hB = [H({ hid: 'bbbbbb', actie: 'zet', soort: 'item', id: 'a1111', veld: 'notitie', oud: 'om 3 uur', nieuw: 'om 4 uur' }), H({ hid: 'bbbbbc', actie: 'weg', soort: 'item', id: 'c1111' })];
  controle('4 dec: verloren antwoord, een ander apparaat ertussen: de tweede keer versturen verandert niets (geen botsing, niets terug)', () => {
    const F1 = K.synchroniseer(F0, hA, NU2, undefined, undefined, 'telA0001').tekst;
    const F2 = K.synchroniseer(F1, hB, NU2, undefined, undefined, 'telB0001').tekst;
    const r = K.synchroniseer(F2, hA, NU2, undefined, undefined, 'telA0001'), m = lees(r.tekst);
    return gelijk([m.items.get('a1111').notitie, m.items.has('c1111'), r.resultaten.map((x) => x.status + ':' + (x.reden || '')).join(','), r.gewijzigd].join('|'), 'om 4 uur|false|al:verwerkt,al:verwerkt|false');
  });
  controle('4 dec: verloren antwoord, twee vensters op één apparaat: ook na een upload van het andere venster overgeslagen', () => {
    const F1 = K.synchroniseer(F0, hA, NU2, undefined, undefined, 'telA0001').tekst;
    const F2 = K.synchroniseer(F1, hB, NU2, undefined, undefined, 'telA0001').tekst;
    const r = K.synchroniseer(F2, hA.concat([H({ hid: 'aaaaac', actie: 'nieuw', soort: 'item', id: 'd1111', velden: { naam: 'Later erbij' } })]), NU2, undefined, undefined, 'telA0001'), m = lees(r.tekst);
    return gelijk([m.items.get('a1111').notitie, m.items.has('c1111'), m.items.has('d1111'), r.resultaten.filter((x) => x.reden === 'verwerkt').length].join('|'), 'om 4 uur|false|true|2');
  });
  controle('4 dec: verwerkt: alleen de eigen regel telt; een oudere app (zonder kenmerk) laat het deel staan', () => {
    const F1 = K.synchroniseer(F0, hA, NU2, undefined, undefined, 'telA0001').tekst;
    const ander = K.synchroniseer(F1, [H({ hid: 'aaaaaa', actie: 'zet', soort: 'item', id: 'b1111', veld: 'notitie', oud: '', nieuw: 'x' })], NU2, undefined, undefined, 'telB0001');
    const oud = K.synchroniseer(F1, [H({ hid: 'cccccc', actie: 'zet', soort: 'item', id: 'b1111', veld: 'notitie', oud: '', nieuw: 'y' })], NU2);
    const v = (tekst) => JSON.stringify(JSON.parse(tekst).verwerkt);
    return gelijk([lees(ander.tekst).items.get('b1111').notitie, v(oud.tekst) === v(F1), /telA0001/.test(v(F1))].join('|'), 'x|true|true');
  });
  controle('review 4 dec: verwerkt: één groep per dag', () => {
    let F = B({ items: { a1111: { naam: 'Bellen' } } }), oud = '';
    const z = (hid, nu) => { F = K.synchroniseer(F, [H({ hid, actie: 'zet', soort: 'item', id: 'a1111', veld: 'notitie', oud, nieuw: hid })], nu, undefined, undefined, 'telA0001').tekst; oud = hid; };
    z('d1a', new Date('2026-11-21T09:00:00')); z('d1b', new Date('2026-11-21T12:00:00')); z('d1c', new Date('2026-11-21T18:00:00')); z('d2a', new Date('2026-11-22T09:00:00'));
    const r = JSON.parse(F).verwerkt.telA0001.r;
    const veel = Array.from({ length: 320 }, (_, i) => H({ hid: 'v' + i, actie: 'zet', soort: 'item', id: 'a1111', veld: 'notitie', oud: i ? 'v' + (i - 1) : 'd2a', nieuw: 'v' + i }));
    const groot = JSON.parse(K.synchroniseer(F, veel, new Date('2026-11-22T12:00:00'), undefined, undefined, 'telA0001').tekst).verwerkt.telA0001.r;
    return gelijk(r.map((x) => x.h.join('+')).join(' / ') + ' | ' + groot.length + '/' + groot[0].h.length + '/' + groot[0].h[299], 'd1a+d1b+d1c / d2a | 1/300/v319');
  });
  controle('4 dec: verwerkt opruimen: eigen uploads ouder dan 14 dagen weg, hoogstens 300 kenmerken, een regel van 90 dagen niet bijgewerkt weg', () => {
    const veel = Array.from({ length: 320 }, (_, i) => 'k' + i);
    const F = JSON.stringify(Object.assign(JSON.parse(B({ items: { a1111: { naam: 'Bellen' } } })), { verwerkt: { telA0001: { t: '2026-11-20T10:00', r: [{ t: '2026-11-01T10:00', h: ['oudje'] }, { t: '2026-11-20T10:00', h: veel }] }, telC0001: { t: '2026-08-01T10:00', r: [{ t: '2026-08-01T10:00', h: ['zzz'] }] }, telD0001: { t: '2026-10-01T10:00', r: [{ t: '2026-10-01T10:00', h: ['yyy'] }] } } }));
    const r = K.synchroniseer(F, [H({ hid: 'nieuw1', actie: 'zet', soort: 'item', id: 'a1111', veld: 'notitie', oud: '', nieuw: 'x' })], NU2, undefined, undefined, 'telA0001');
    const v = JSON.parse(r.tekst).verwerkt, e = v.telA0001, alle = e.r.flatMap((x) => x.h);
    /* Zonder het maximum: oudje (20 dagen) gaat er alleen om de 14 dagen uit. */
    const F2 = JSON.stringify(Object.assign(JSON.parse(B({ items: { a1111: { naam: 'Bellen' } } })), { verwerkt: { telA0001: { t: '2026-11-20T10:00', r: [{ t: '2026-11-01T10:00', h: ['oudje'] }, { t: '2026-11-10T10:00', h: ['jonger'] }] } } }));
    const r2 = K.synchroniseer(F2, [H({ hid: 'nieuw2', actie: 'zet', soort: 'item', id: 'a1111', veld: 'notitie', oud: '', nieuw: 'x' })], NU2, undefined, undefined, 'telA0001');
    const alle2 = JSON.parse(r2.tekst).verwerkt.telA0001.r.flatMap((x) => x.h);
    return gelijk([Object.keys(v).join(), alle.includes('oudje'), alle.includes('nieuw1'), alle.length <= 301, alle2.join()].join('|'), 'telA0001,telD0001|false|true|true|jonger,nieuw2');
  });
}
controle('review 4 dec: een achterlopend apparaat vinkt een keer af die elders al twee keer verder is: niets verandert (geen datum terug, geen botsing)', () => bouwTest(
  { items: { a1111: { naam: 'Gras', datum: '2026-02-01', herhaal: 'week' } } }, (k, m) => {
    const oud = JSON.parse(JSON.stringify(m.items.get('a1111'))), a0 = k.actieLijst(m)[0];
    for (const h of k.bouwAfvinken(a0, m.items.get('a1111'), '2026-02-01T10:00', '2026-02-01', 'h1111', 'k1111')) k.pasToe(m, H(h));
    for (const h of k.bouwAfvinken(k.actieLijst(m).find((x) => x.id === 'a1111'), m.items.get('a1111'), '2026-02-08T10:00', '2026-02-08', 'h2222', 'k2222')) k.pasToe(m, H(h));
    const st = k.bouwAfvinken(a0, oud, '2026-02-09T10:00', '2026-02-01', 'h3333', 'k3333').map((h) => k.pasToe(m, H(h)).status);
    const r = m.items.get('a1111');
    return gelijk([r.datum, r.klaar, m.archief.size, st.every((x) => x === 'al')].join('|'), '2026-02-15|2026-02-08T10:00|2|true');
  }));
controle('30 nov: terugzetten uit Gedaan haalt de regel in Archief weg (zelfde naam en moment); zonder archief blijft hij', () => bouwTest(
  { items: { a1111: { naam: 'Bellen', klaar: '2026-02-01T10:00' }, a2222: { naam: 'Mailen', klaar: '2026-02-01T10:00' } },
    archief: { h3333: { naam: 'Mailen', tijd: '2026-02-01T10:00' }, h1111: { naam: 'Bellen', tijd: '2026-02-01T10:00' }, h2222: { naam: 'Bellen', tijd: '2026-01-01T10:00' } } }, (k, m) => {
    const bel = k.actieLijst(m).find((x) => x.id === 'a1111');
    for (const h of k.bouwTerugGedaan(bel, m.items.get('a1111'), null, m.archief)) k.pasToe(m, H(h));
    const mail = k.actieLijst(m).find((x) => x.id === 'a2222');
    for (const h of k.bouwTerugGedaan(mail, m.items.get('a2222'), null)) k.pasToe(m, H(h));
    return gelijk([[...m.archief.keys()].sort().join(), m.items.get('a1111').klaar || '', m.items.get('a2222').klaar || ''].join('|'), 'h2222,h3333||');
  }));
controle('30 nov: kopie van een herhalende terugtikken haalt ook zijn regel in Archief weg', () => bouwTest(
  { items: { a1111: { naam: 'Gras', datum: '2026-02-01', herhaal: 'week' } } }, (k, m) => {
    for (const h of k.bouwAfvinken(k.actieLijst(m)[0], m.items.get('a1111'), '2026-02-01T10:00', '2026-02-01', 'h1111', 'k1111')) k.pasToe(m, H(h));
    const kop = k.actieLijst(m).find((x) => x.id === 'k1111');
    for (const h of k.bouwTerugGedaan(kop, m.items.get('k1111'), m.items.get('a1111'), m.archief)) k.pasToe(m, H(h));
    return gelijk([m.archief.size, m.items.has('k1111')].join('|'), '0|false');
  }));
controle('1 dec: een map terugzetten waarvan de naam bezet is: terug met een nummer ("Huis 2", dan "Huis 3"); een item met een bezette naam vervalt nog steeds', () => bouwTest(
  { mappen: { m1111: { naam: 'Huis' }, m2222: { naam: 'Huis 2' } }, items: { a1111: { naam: 'Bellen' } } }, (k, m) => {
    const r1 = k.pasToe(m, H({ actie: 'terug', soort: 'map', id: 'm3333', record: { naam: 'Huis', kleur: 'groen' } }));
    const r2 = k.pasToe(m, H({ actie: 'terug', soort: 'item', id: 'a2222', record: { naam: 'Bellen' } }));
    return gelijk([r1.status, r1.hernoemd, m.mappen.get('m3333').naam, m.mappen.get('m3333').kleur, r2.status, r2.reden].join('|'), 'ok|Huis 3|Huis 3|groen|vervallen|naam-bezet');
  }));
controle('1 dec: een herhalende die al voor deze keer afgevinkt is (datum doorgeschoven): geen tweede kopie en geen tweede regel in Archief', () => bouwTest(
  { items: { a1111: { naam: 'Filter', datum: '2026-02-01', herhaal: 'maand' } } }, (k, m) => {
    const oud = k.actieLijst(m)[0], rec = Object.assign({}, m.items.get('a1111'));
    for (const h of k.bouwAfvinken(oud, m.items.get('a1111'), '2026-02-01T10:00', '2026-02-01', 'h1111', 'k1111')) k.pasToe(m, H(h));
    const tweede = k.bouwAfvinken(oud, rec, '2026-02-01T10:05', '2026-02-01', 'h2222', 'k2222');
    const st = tweede.map((h) => k.pasToe(m, H(h)));
    return gelijk([m.archief.size, Array.from(m.items.values()).filter((x) => x.van === 'a1111').length, m.items.get('a1111').datum, st.filter((r) => r.reden === 'al-gedaan').length].join('|'), '1|1|2026-03-01|' + tweede.length); // sinds 4 dec het hele afvinken
  }));
controle('1 dec: gewoon afvinken (één apparaat): de kopie en Archief komen er wel', () => bouwTest(
  { items: { a1111: { naam: 'Filter', datum: '2026-02-01', herhaal: 'maand' } } }, (k, m) => {
    for (const h of k.bouwAfvinken(k.actieLijst(m)[0], m.items.get('a1111'), '2026-02-01T10:00', '2026-02-01', 'h1111', 'k1111')) k.pasToe(m, H(h));
    return gelijk([m.archief.size, m.items.has('k1111'), m.items.get('a1111').datum].join('|'), '1|true|2026-03-01');
  }));
controle('stap 8: oudere kopie terugtikken wordt een gewone open actie (van eraf); herhalende blijft', () => bouwTest(
  { items: { a1111: { naam: 'Gras', datum: '2026-02-15', herhaal: 'week', klaar: '2026-02-08T10:00' }, k1111: { naam: 'Gras', datum: '2026-02-01', klaar: '2026-02-01T10:00', van: 'a1111' } } }, (k, m) => {
    const kop = k.actieLijst(m).find((x) => x.id === 'k1111');
    for (const h of k.bouwTerugGedaan(kop, m.items.get('k1111'), m.items.get('a1111'))) k.pasToe(m, H(h));
    const r = m.items.get('k1111');
    return gelijk([r.klaar || '', r.van || '', m.items.get('a1111').datum].join('|'), '||2026-02-15');
  }));
controle('stap 8: een gedane naam mag opnieuw (nieuw item ernaast); een open naam niet', () => bouwTest(
  { items: { a1111: { naam: 'Bellen', klaar: '2026-02-01T10:00' }, a2222: { naam: 'Mailen' } } }, (k, m) => {
    const n1 = k.pasToe(m, H({ actie: 'nieuw', soort: 'item', id: 'a3333', velden: { naam: 'bellen' } })).status;
    const n2 = k.pasToe(m, H({ actie: 'nieuw', soort: 'item', id: 'a4444', velden: { naam: 'mailen' } })).status;
    return gelijk(n1 + '|' + (n2 === 'ok' ? 'ok' : 'niet') + '|' + m.items.has('a3333'), 'ok|niet|true');
  }));
controle('stap 8: notitieLijst geeft alleen notities (met lijst als die bestaat); actieLijst geen notities', () => {
  const m = lees({ lijsten: [{ id: 'l1111', naam: 'Tuin' }], items: { n1111: { naam: 'Maten', soort: 'notitie', lijst: 'l1111', notitie: '3 m' }, n2222: { naam: 'Losse', soort: 'notitie', lijst: 'l9999' }, a1111: { naam: 'Gras' } } });
  return gelijk(K.notitieLijst(m).map((n) => n.naam + ':' + (n.lijst || '-') + ':' + n.soort).sort().join() + '|' + K.actieLijst(m).map((a) => a.naam).join(), 'Losse:-:notitie,Maten:l1111:notitie|Gras');
});
controle('stap 8: volgorde van lijsten: genoemde eerst, de rest erachter, onbekend genegeerd; gelijk = al', () => bouwTest(
  { lijsten: [{ id: 'l1111', naam: 'A' }, { id: 'l2222', naam: 'B' }, { id: 'l3333', naam: 'C' }] }, (k, m) => {
    const r1 = k.pasToe(m, H({ actie: 'volgorde', soort: 'lijst', volgorde: ['l3333', 'lxxxx', 'l1111'] })).status;
    const na = Array.from(m.lijsten.keys()).join();
    const r2 = k.pasToe(m, H({ actie: 'volgorde', soort: 'lijst', volgorde: ['l3333', 'l1111', 'l2222'] })).status;
    const r3 = k.pasToe(m, H({ actie: 'volgorde', soort: 'lijst', volgorde: 'x' })).status;
    return gelijk([r1, na, r2, r3].join('|'), 'ok|l3333,l1111,l2222|al|vervallen');
  }));
controle('stap 8: volgorde blijft na schrijven en lezen', () => bouwTest(
  { lijsten: [{ id: 'l1111', naam: 'A' }, { id: 'l2222', naam: 'B' }] }, (k, m) => {
    k.pasToe(m, H({ actie: 'volgorde', soort: 'lijst', volgorde: ['l2222'] }));
    const terug = k.leesBestand(k.schrijfBestand(m)).model;
    return gelijk(Array.from(terug.lijsten.keys()).join(), 'l2222,l1111');
  }));

/* ---------- oude formaten (2 dec, stap 2): 51A–51C niet meer te lezen, met een eigen reden ---------- */
controle('oude formaten 51A–51D: niet gelezen, reden te-oud-formaat (2 dec, stap 2); 51E wel', () => gelijk(
  ['51A', '51B', '51C', '51D', '51E'].map((v) => { const r = K.leesBestand(JSON.stringify({ versie: '1352909-' + v, instellingen: {}, items: {} })); return r.ok ? 'ok' : r.reden; }).join(),
  'te-oud-formaat,te-oud-formaat,te-oud-formaat,te-oud-formaat,ok'));
controle('een bestand van een nieuwere versie wordt niet gelezen (zo leest een apparaat dat nog niet is bijgewerkt het nieuwe formaat niet)', () => gelijk(K.leesBestand(JSON.stringify({ versie: K.FORMAAT.replace(/-.*/, '-FFFF'), items: {} })).reden, 'nieuwer-formaat'));
controle('formaat 135295D-225 (13 dec): een bestand in het vorige formaat (135295C-276) wordt gelezen en telt als omgezet; Gedaan bijhouden mag nu tot 5000; het geschreven bestand draagt het nieuwe nummer', () => {
  const g = K.leesBestand(JSON.stringify({ versie: '135295C-276', items: { ab0001: { naam: 'Blijft' } }, instellingen: { archief: { bewaren: '1000' } } }));
  const h = K.leesBestand(JSON.stringify({ versie: K.FORMAAT, items: {}, instellingen: { archief: { bewaren: '5000' } } })), te = K.leesBestand(JSON.stringify({ versie: K.FORMAAT, items: {}, instellingen: { archief: { bewaren: '5001' } } }));
  return gelijk([g.ok, g.omgezet, g.ok && g.model.items.get('ab0001').naam, g.ok && JSON.parse(K.schrijfBestand(g.model)).versie === K.FORMAAT, K.FORMAAT, h.ok, te.ok].join('|'), 'true|true|Blijft|true|135295D-225|true|false');
});
/* ---------- formaat 135295C-276 (12 dec): wacht → uitgesteld, nieuw → inbox ---------- */
controle('omzetting 51E → 135295C-276: de velden wacht en nieuw van een item heten uitgesteld en inbox, ook in gew; de rest blijft; het bestand telt als omgezet', () => {
  const oud = JSON.stringify({ versie: '1352909-51E', items: { ab0001: { naam: 'Uitgesteld item', wacht: '2026-12-20', nieuw: '1', vast: '1', gew: 'nieuw=2026-12-10T09:00 vast=2026-12-09T08:00 wacht=2026-12-11T10:00' }, ab0002: { naam: 'Gewoon', datum: '2026-12-13' } } });
  const g = K.leesBestand(oud), r = g.ok && g.model.items.get('ab0001'), s = g.ok && g.model.items.get('ab0002');
  return gelijk([g.ok, g.omgezet, r && r.uitgesteld, r && r.inbox, r && r.vast, r && r.wacht, r && r.nieuw, r && r.gew, s && s.datum, JSON.parse(K.schrijfBestand(g.model)).versie].join('|'),
    'true|true|2026-12-20|1|1|||inbox=2026-12-10T09:00 uitgesteld=2026-12-11T10:00 vast=2026-12-09T08:00|2026-12-13|' + K.FORMAAT);
});
controle('omzetting: een bestand dat al in het nieuwe formaat staat blijft zoals het is (niet omgezet)', () => {
  const g = K.leesBestand(JSON.stringify({ versie: K.FORMAAT, items: { ab0001: { naam: 'Al nieuw', uitgesteld: '1', inbox: '1' } } })), r = g.ok && g.model.items.get('ab0001');
  return gelijk([g.ok, !!g.omgezet, r && r.uitgesteld, r && r.inbox].join('|'), 'true|false|1|1');
});
controle('een handeling van vóór de omzetting in de wachtrij: het veld in een zet, de velden van een nieuw item en het record van een verplaatsing krijgen de nieuwe naam; een handeling van nu en een andere soort blijven zoals ze zijn', () => {
  const zet = K.handelingNaarNu({ fv: '1352909-51E', actie: 'zet', soort: 'item', id: 'ab0001', veld: 'wacht', oud: '', nieuw: '1' });
  const nw = K.handelingNaarNu({ fv: '1352909-51E', actie: 'nieuw', soort: 'item', id: 'ab0002', velden: { naam: 'X', nieuw: '1' } });
  const ont = K.handelingNaarNu({ fv: '1352909-51E', actie: 'ontvang', soort: 'item', id: 'ab0003', record: { naam: 'Y', wacht: '1', gew: 'wacht=2026-12-11T10:00' } });
  const nu = { fv: K.FORMAAT, actie: 'zet', soort: 'item', id: 'ab0001', veld: 'naam', oud: 'a', nieuw: 'b' }, map = { fv: '1352909-51E', actie: 'zet', soort: 'map', id: 'cd0001', veld: 'kleur', oud: '', nieuw: 'groen' };
  return gelijk([zet.veld, zet.nieuw, zet.fv === K.FORMAAT, JSON.stringify(nw.velden), JSON.stringify(ont.record), K.handelingNaarNu(nu) === nu, K.handelingNaarNu(map) === map].join('|'),
    'uitgesteld|1|true|{"naam":"X","inbox":"1"}|{"naam":"Y","gew":"uitgesteld=2026-12-11T10:00","uitgesteld":"1"}|true|true');
});
/* ---------- herhalen elk half jaar (29 nov, als thuis 1352909-005) ---------- */
controle('half jaar: verschuiven bij dag (zelfde dag-regel als maand: 31 aug → 28 feb), maand en kwartaal', () => gelijk([
  K.volgendeKeer('2026-03-05', 'halfjaar', '2026-03-06'), K.volgendeKeer('2026-08-31', 'halfjaar', '2026-09-01', 31), K.volgendeKeer('2027-02-28', 'halfjaar', '2027-03-01', 31),
  K.volgendeKeer('2026-03', 'halfjaar', '2026-04-01'), K.volgendeKeer('2026-K4', 'halfjaar', '2027-01-01'), K.volgendeKeer('2026-K1', 'halfjaar', '2026-04-01')].join(),
  '2026-09-05,2027-02-28,2027-08-31,2026-09,2027-K2,2026-K3'));
controle('half jaar: tekst bij dag, maand en kwartaal; niet bij week en jaar', () => gelijk([K.herhaalTekst('2026-03-05', 'halfjaar'), K.herhaalTekst('2026-03', 'halfjaar'),
  K.herhaalTekst('2026-K3', 'halfjaar'), K.herhaalTekst('2026-K2', 'halfjaar'), K.herhaalTekst('2026-W10', 'halfjaar'), K.herhaalTekst('2026', 'halfjaar')].join(' | '),
  'Elk half jaar: 5 mrt en 5 sep | Elk half jaar: mrt en sep | Elk half jaar: K1 en K3 | Elk half jaar: K2 en K4 |  | '));
controle('half jaar: schema accepteert halfjaar; bij een week of jaar telt het niet (actie niet herhalend)', () => {
  const k = kern(), m = lees({ items: { a1111: { naam: 'Filter', datum: '2026-03-05' }, a2222: { naam: 'Week', datum: '2026-W10' }, a3333: { naam: 'Jaar', datum: '2026' } } });
  const z = ['a1111', 'a2222', 'a3333'].map((id) => k.pasToe(m, H({ actie: 'zet', soort: 'item', id, veld: 'herhaal', oud: '', nieuw: 'halfjaar' })).status);
  const z2 = k.pasToe(m, H({ actie: 'zet', soort: 'item', id: 'a1111', veld: 'herhaal', oud: 'halfjaar', nieuw: 'tweejaar' })).status;
  const L = k.actieLijst(m), her = (n) => L.find((a) => a.naam === n).herhaal;
  return gelijk([z.join(), z2, her('Filter'), her('Week') || '-', her('Jaar') || '-', K.HERHAAL_BIJ.week.join(), K.HERHAAL_BIJ.jaar.join()].join('|'), 'ok,ok,ok|vervallen|halfjaar|-|-|week|jaar');
});
controle('herhaalWoord op één plek: elk kwartaal (niet "elke kwartaal"), elk half jaar; CSV gebruikt het', () => {
  const m = VB_CSV(); m.items.get('act01').herhaal = 'kwartaal';
  const t = K.backupCsv(m);
  return gelijk(['week', 'maand', 'kwartaal', 'halfjaar', 'jaar'].map(K.herhaalWoord).join(',') + '|' + /\nMap\?;;Actie;Schilder bellen;elk kwartaal;/.test(t), 'elke week,elke maand,elk kwartaal,elk half jaar,elk jaar|true');
});

/* ---------- Volgende week erbij vanaf (29 nov, per apparaat) ---------- */
controle('volgende week erbij: n.v.t. = t/m deze zondag; vanaf zaterdag op zaterdag en zondag t/m de zondag erna, vrijdag nog niet', () => {
  const k = kern(), band = (d, v) => k.filterBand(d, v);
  /* 2026-12-04 vr, 05 za, 06 zo; 09 = wo volgende week; W50 = 7–13 dec; 14 = ma daarna. */
  const r = [];
  k.zetVolgendeWeek(0); r.push([band('2026-12-09', '2026-12-05'), band('2026-12-06', '2026-12-05')].join());
  k.zetVolgendeWeek(6); r.push([band('2026-12-09', '2026-12-04'), band('2026-12-09', '2026-12-05'), band('2026-12-13', '2026-12-06'), band('2026-W50', '2026-12-05'), band('2026-12-14', '2026-12-05')].join());
  k.zetVolgendeWeek(1); r.push([band('2026-12-09', '2026-11-30'), band('2026-12-14', '2026-11-30')].join());
  k.zetVolgendeWeek(-1); r.push(band('2026-12-09', '2026-12-05'));
  k.zetVolgendeWeek('6'); r.push(band('2026-12-09', '2026-12-05'));
  /* Zelfde dag, andere instelling: niet het onthouden antwoord. */
  k.zetVolgendeWeek(6); const a = band('2026-12-09', '2026-12-05'); k.zetVolgendeWeek(0); r.push(a + ',' + band('2026-12-09', '2026-12-05'));
  return gelijk(r.join(' | '), 'later,nu | later,nu,nu,nu,later | nu,later | later | later | nu,later');
});

/* ---------- stap 10: verplaatsen ---------- */
const OV = (id, record, tu, extra) => H(Object.assign({ actie: 'ontvang', soort: 'item', id, record, paar: 'p1', tu }, extra || {}));
const VT = (id, tu) => H({ actie: 'vertrek', soort: 'item', id, paar: 'p1', tu });
controle('stap 10: ontvang zet het hele item met ontv; nog eens = al', () => {
  const k = kern(), m = lees({ lijsten: [{ id: 'l1111', naam: 'Tuin' }] });
  const r1 = k.pasToe(m, OV('a1111', { naam: 'Gras', notitie: 'kort', lijst: 'l1111', vast: '1', datum: '2026-12-01' }, '2026-11-29T16:00')).status;
  const r2 = k.pasToe(m, OV('a1111', { naam: 'Gras' }, '2026-11-29T16:05')).status;
  const r = m.items.get('a1111');
  return gelijk([r1, r2, r.notitie, r.lijst, r.vast, r.datum, r.ontv].join('|'), 'ok|al|kort|l1111|1|2026-12-01|2026-11-29T16:00');
});
controle('stap 10: ontvang met een lijst die hier niet bestaat: zonder lijst', () => {
  const k = kern(), m = lees({});
  k.pasToe(m, OV('a1111', { naam: 'Gras', lijst: 'l9999' }, '2026-11-29T16:00'));
  return gelijk(m.items.get('a1111').lijst || '', '');
});
controle('stap 10: ontvang bij een open item met dezelfde naam vervalt; bij een gedane niet', () => {
  const k = kern(), m = lees({ items: { b1111: { naam: 'Gras' }, b2222: { naam: 'Lamp', klaar: '2026-11-01T10:00' } } });
  return gelijk([k.pasToe(m, OV('a1111', { naam: 'gras' }, '2026-11-29T16:00')).reden, k.pasToe(m, OV('a2222', { naam: 'Lamp' }, '2026-11-29T16:00')).status].join('|'), 'naam-bezet|ok');
});
controle('stap 10: vertrek haalt weg; weg = al; later opnieuw ontvangen = blijft', () => {
  const k = kern(), m = lees({ items: { a1111: { naam: 'Gras' }, a2222: { naam: 'Lamp', ontv: '2026-11-29T17:00' } } });
  return gelijk([k.pasToe(m, VT('a1111', '2026-11-29T16:00')).status, k.pasToe(m, VT('a1111', '2026-11-29T16:00')).status, k.pasToe(m, VT('a2222', '2026-11-29T16:00')).reden, m.items.has('a2222'), k.pasToe(m, VT('a2222', '2026-11-29T17:00')).status].join('|'),
    'ok|al|later-ontvangen|true|ok');
});
controle('stap 10: ontv blijft na schrijven en lezen; een ongeldige ontv maakt het record kapot', () => {
  const k = kern(), m = lees({});
  k.pasToe(m, OV('a1111', { naam: 'Gras' }, '2026-11-29T16:00'));
  const t = k.leesBestand(k.schrijfBestand(m)).model.items.get('a1111').ontv;
  const kapot = lees({ items: { a1111: { naam: 'Gras', ontv: 'gisteren' } } }).kapot.length;
  return gelijk(t + '|' + kapot, '2026-11-29T16:00|1');
});
controle('stap 10: dubbele id: de oudste ontv weg; gelijk of zonder ontv niets', () => {
  const m1 = lees({ items: { a1111: { naam: 'Gras' }, a2222: { naam: 'Lamp', ontv: '2026-11-29T10:00' }, a3333: { naam: 'Kast' } } });
  const m2 = lees({ items: { a1111: { naam: 'Gras', ontv: '2026-11-29T16:00' }, a2222: { naam: 'Lamp', ontv: '2026-11-29T09:00' }, a3333: { naam: 'Kast' } } });
  return gelijk(K.dubbeleIds([['', m1], ['c1111', m2]]).map((d) => d.b + ':' + d.id + '>' + d.naar).join(), ':a1111>c1111,c1111:a2222>');
});

/* ---------- Archief ---------- */
controle('Archief bijhouden (instelling archief, zoals Aankopen): standaard 500, 2 = de nieuwste 2, 0 = leeg; ongeldig vervalt (13 dec: tot 5000 geldig)', () => {
  const k = kern();
  const regel = (id, tijd) => H({ actie: 'archief', soort: 'archief', id, naam: 'Gras maaien', tijd });
  const veel = [];
  for (let i = 0; i < 505; i++) veel.push(regel('h' + String(1000 + i), '2026-11-' + String(10 + (i % 10)) + 'T' + String(10 + (i % 12)) + ':' + String(10 + (i % 50))));
  const r500 = K.synchroniseer(B({}), veel, NU);
  const twee = K.synchroniseer(B({ instellingen: { archief: { bewaren: '2' } } }), [regel('h0001', '2026-11-18T10:00'), regel('h0002', '2026-11-20T10:00'), regel('h0003', '2026-11-19T10:00')], NU);
  const nul = K.synchroniseer(B({ instellingen: { archief: { bewaren: '0' } } }), [regel('h0001', '2026-11-18T10:00')], NU);
  const st = ['0', '5000', '5001', 'x'].map((v) => k.pasToe(lees({}), H({ actie: 'instelling', naam: 'archief', veld: 'bewaren', nieuw: v })).status).join();
  return gelijk(Object.keys(JSON.parse(r500.tekst).archief).length + '|' + Object.keys(JSON.parse(twee.tekst).archief).sort().join() + '|' + (JSON.parse(nul.tekst).archief === undefined) + '|' + st,
    '500|h0002,h0003|true|ok,ok,vervallen,vervallen');
});
controle('Archief: dubbel = één, weghalen, nieuwste eerst; ongeldige tijd in het bestand = dat record overgeslagen', () => {
  const regel = (id, tijd) => H({ actie: 'archief', soort: 'archief', id, naam: 'Gras maaien', tijd });
  const r = K.synchroniseer(B({}), [regel('h1111', '2026-11-20T10:00'), regel('h2222', '2026-11-21T09:00'), regel('h1111', '2026-11-20T10:00'), regel('h3333', '2026-11-21T09:30'),
    H({ actie: 'weg', soort: 'archief', id: 'h3333' })], NU);
  return gelijk(r.resultaten.map((x) => x.status).join() + '|' + Object.keys(JSON.parse(r.tekst).archief).join() + '|' + kapotOf(K.leesBestand(B({ archief: { h1111: { naam: 'X', tijd: 'gisteren' } } }))),
    'ok,ok,al,ok,ok|h2222,h1111|kapot1');
});
controle('Archief wijzigen (logZet): naam en tijd; ongeldig vervalt; gelijk = al', () => {
  const k = kern(), m = k.leegModel();
  k.pasToe(m, { actie: 'archief', soort: 'archief', id: 'his01', naam: 'Gras maaien', tijd: '2026-11-20T15:00' });
  const r = [k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'his01', naam: ' Gazon  maaien ' }).status, k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'his01', tijd: '2026-11-20T16:00' }).status,
    k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'his01', tijd: '2026-11-20' }).status, k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'his01', naam: 'Gazon maaien' }).status,
    k.pasToe(m, { actie: 'logZet', soort: 'item', id: 'his01', naam: 'x' }).status, k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'weg01', naam: 'x' }).status];
  return gelijk(r.join() + '|' + JSON.stringify(JSON.parse(k.schrijfBestand(m)).archief.his01), 'ok,ok,vervallen,al,vervallen,vervallen|{"naam":"Gazon maaien","tijd":"2026-11-20T16:00"}');
});
controle('Archief wijzigen (logZet, 7 dec): ook de notitie; leeg haalt hem weg; een lege naam vervalt', () => {
  const k = kern(), m = k.leegModel();
  k.pasToe(m, { actie: 'archief', soort: 'archief', id: 'his02', naam: 'Heg', tijd: '2026-11-20T15:00' });
  const a = k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'his02', notitie: 'Met de  grote schaar' }).status, na = JSON.parse(k.schrijfBestand(m)).archief.his02.notitie;
  const b = k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'his02', notitie: '' }).status, c = k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'his02', naam: '  ' }).status;
  return gelijk([a, na, b, c, JSON.stringify(JSON.parse(k.schrijfBestand(m)).archief.his02)].join('|'), 'ok|Met de grote schaar|ok|vervallen|{"naam":"Heg","tijd":"2026-11-20T15:00"}');
});
controle('Archief wijzigen (logZet): ook de link; alleen een veilige https-link; leeg haalt hem weg', () => {
  const k = kern(), m = k.leegModel(), lees = () => JSON.parse(k.schrijfBestand(m)).archief.his03.link;
  k.pasToe(m, { actie: 'archief', soort: 'archief', id: 'his03', naam: 'Offerte', tijd: '2026-11-20T15:00' });
  const a = k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'his03', link: 'https://voorbeeld.nl/a' }).status, na = lees();
  const b = k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'his03', link: 'http://voorbeeld.nl/' }).status, c = k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'his03', link: 'javascript:alert(1)' }).status;
  const d = k.pasToe(m, { actie: 'logZet', soort: 'archief', id: 'his03', link: '' }).status;
  return gelijk([a, na, b, c, d, String(lees())].join('|'), 'ok|https://voorbeeld.nl/a|vervallen|vervallen|ok|undefined');
});
controle('Archief tegelijk gewijzigd: de echt laatste wijziging (wereldtijd) wint, ook als die eerder synchroniseert', () => {
  const k = kern(), m = k.leegModel();
  k.pasToe(m, { actie: 'archief', soort: 'archief', id: 'his01', naam: 'Gras maaien', tijd: '2026-11-20T15:00' });
  const lon = k.pasToe(m, { t: '2026-11-21T09:30', tu: '2026-11-21T09:30', actie: 'logZet', soort: 'archief', id: 'his01', naam: 'Londen' }).status;
  const nl = k.pasToe(m, { t: '2026-11-21T10:05', tu: '2026-11-21T09:05', actie: 'logZet', soort: 'archief', id: 'his01', naam: 'Nederland' });
  return gelijk([lon, nl.status, nl.reden, m.archief.get('his01').naam].join('|'), 'ok|vervallen|later-gewijzigd|Londen');
});

/* ---------- opruimen ---------- */
controle('Terugzetten kan (7 dec): tot het begin van de week (maandag) of de maand waarin de termijn begint', () => {
  const k = kern(), m = k.leegModel(), g = (nu) => ['1w', '1m', '3m', '6m', '1j'].map((b) => k.gedaanGrens(m, nu, b)).join(',');
  return gelijk([g(new Date(2026, 11, 7, 21, 0)), g(new Date(2026, 11, 13, 9, 0)), g(new Date(2026, 10, 21, 10, 0)), g(new Date(2026, 0, 3, 10, 0))].join('|'),
    '2026-11-30,2026-11-01,2026-09-01,2026-06-01,2025-12-01|2026-11-30,2026-11-01,2026-09-01,2026-06-01,2025-12-01|2026-11-09,2026-10-01,2026-08-01,2026-05-01,2025-11-01|2025-12-22,2025-12-01,2025-10-01,2025-07-01,2025-01-01');
});
controle('gedane acties gaan na de ingestelde tijd (standaard 3 maanden) naar Archief (1 dec); Archief niet op tijd (wel op aantal)', () => {
  const r = K.synchroniseer(B({ archief: { h0001: { naam: 'Afval', tijd: '2026-11-20T08:00' }, h0002: { naam: 'Bellen', tijd: '2025-07-01T10:00' } },
    items: { a1111: { naam: 'Pakket', klaar: '2026-11-10T10:00' }, a2222: { naam: 'Oud', klaar: '2026-07-01T10:00' } } }), [], NU);
  const kort = K.synchroniseer(B({ instellingen: { gedaan: { bewaren: '1w' } }, archief: { h0001: { naam: 'Afval', tijd: '2026-11-20T08:00' }, h0003: { naam: 'Fiets', tijd: '2026-11-10T10:00' } },
    items: { a1111: { naam: 'Pakket', klaar: '2026-11-08T10:00' }, a3333: { naam: 'Nieuw', klaar: '2026-11-20T10:00' }, a4444: { naam: 'Afval', herhaal: 'week', datum: '2026-11-28', klaar: '2026-01-01T10:00' } } }), [], NU);
  const d = JSON.parse(r.tekst), k = JSON.parse(kort.tekst);
  return gelijk([Object.keys(d.archief).join(), Object.keys(d.items).join(), Object.keys(k.archief).join(), Object.keys(k.items).join()].join('|'), 'h0001,ga2222,h0002|a1111|h0001,h0003,ga1111|a4444,a3333');
});
controle('opruimen naar Archief: naam, tijd = gedaan, datum, herhaal (ook van de herhalende), notitie, lijst; Archief uit (0): gewoon weg', () => {
  const b = (gd) => B(Object.assign({ map: { id: 'k1111', naam: 'Huis' }, lijsten: [{ id: 'l0001', naam: 'Tuin' }],
    items: { her01: { naam: 'Gras', herhaal: 'week', datum: '2026-11-28', klaar: '2026-11-20T10:00' }, kop01: { naam: 'Gras', van: 'her01', datum: '2026-07-01', klaar: '2026-07-02T09:00' },
      oud01: { naam: 'Schuur', klaar: '2026-07-01T10:00', notitie: 'Sleutel', lijst: 'l0001', datum: '2026-06-30' } } }, gd));
  const d = JSON.parse(K.synchroniseer(b({}), [], NU).tekst), uit = JSON.parse(K.synchroniseer(b({ instellingen: { archief: { bewaren: '0' } } }), [], NU).tekst);
  const g = d.archief || {}, s = g.goud01 || {}, k = g.gkop01 || {};
  return gelijk([s.naam, s.tijd, s.datum, s.notitie, s.lijst, String(s.volledig), k.herhaal, k.datum, Object.keys(d.items).join(), Object.keys(uit.archief || {}).length, Object.keys(uit.items).join()].join('|'),
    'Schuur|2026-07-01T10:00|2026-06-30|Sleutel|l0001|undefined|week|2026-07-01|her01|0|her01');
});
const OUD = () => B({ items: { oud01: { naam: 'Oud', klaar: '2026-07-01T10:00' }, nie01: { naam: 'Nieuw', klaar: '2026-11-20T10:00' } } });
controle('opruimen: niet op de dag van een teruggezette backup (B5)', () => {
  const b = B({ instellingen: { opruimen: { tot: '2026-11-21' } }, items: { oud01: { naam: 'Oud', klaar: '2026-07-01T10:00' }, nie01: { naam: 'Nieuw', klaar: '2026-11-20T10:00' } } });
  const r = K.synchroniseer(b, [], NU), morgen = K.synchroniseer(b, [], new Date(2026, 10, 22, 10, 0));
  return gelijk(!!JSON.parse(r.tekst).items.oud01 + '|' + !!JSON.parse(morgen.tekst).items.oud01, 'true|false');
});
controle('opruimen: niet als de klok van de telefoon ver na de nieuwste datum staat; wel in het logboek (B5)', () => {
  const ver = K.synchroniseer(OUD(), [], new Date(2027, 5, 1, 10, 0));
  const goed = K.synchroniseer(OUD(), [], NU);
  return gelijk(!!JSON.parse(ver.tekst).items.oud01 + '|' + ver.opgelost.some((x) => /lijkt niet te kloppen/.test(x)) + '|' + !!JSON.parse(goed.tekst).items.oud01, 'true|true|false');
});
controle('opruimen: instelling 1 week t/m 1 jaar; ongeldige waarde maakt het bestand ongeldig', () => {
  const st = ['1w', '1m', '3m', '6m', '1j', '2j', ''].map((v) => kern().pasToe(lees({}), H({ actie: 'instelling', naam: 'gedaan', veld: 'bewaren', nieuw: v })).status).join();
  return gelijk(st + '|' + K.leesBestand(B({ instellingen: { gedaan: { bewaren: '5d' } } })).ok, 'ok,ok,ok,ok,ok,vervallen,vervallen|false');
});

controle('opruimen: 6 maanden: 4 maanden blijft, 7 maanden gaat weg', () => {
  const r = K.synchroniseer(B({ instellingen: { gedaan: { bewaren: '6m' } }, items: { vie01: { naam: 'Vier', klaar: '2026-07-21T10:00' }, zev01: { naam: 'Zeven', klaar: '2026-04-21T10:00' },
    nie01: { naam: 'Nieuw', klaar: '2026-11-20T10:00' } } }), [], NU);
  return gelijk(Object.keys(JSON.parse(r.tekst).items).sort().join(), 'nie01,vie01');
});

/* ---------- klok ---------- */
controle('klok een jaar vooruit: twee rondes lang geen opruimen (B3)', () => {
  const ver = new Date(2027, 10, 20, 10, 0);
  const r1 = K.synchroniseer(OUD(), [], ver);
  const r2 = K.synchroniseer(r1.tekst, [], ver);
  return gelijk(!!JSON.parse(r2.tekst).items.oud01 + '|' + r1.klokVerdacht + '|' + r2.klokVerdacht, 'true|true|true');
});
controle('klok vooruit: tegen de servertijd blijft hij ook de tweede ronde verdacht (M1)', () => {
  const ver = new Date(2027, 1, 1, 10, 0);
  const r1 = K.synchroniseer(OUD(), [H({ actie: 'zet', soort: 'item', id: 'nie01', veld: 'notitie', oud: '', nieuw: 'x' })], ver, '2026-11-23');
  const r2 = K.synchroniseer(r1.tekst, [], ver, '2026-11-23');
  return gelijk(r1.klokVerdacht + '|' + r2.klokVerdacht + '|' + !!JSON.parse(r2.tekst).items.oud01, 'true|true|true');
});
controle('lang niet gebruikt of oude backup: tegen de servertijd niet verdacht (M2)', () => {
  const r = K.synchroniseer(B({ items: { a1111: { naam: 'Oud', klaar: '2026-03-01T10:00' } } }), [], NU, '2026-11-21');
  return gelijk(r.klokVerdacht, false);
});
controle('klok gemeten tegen de server: meer dan een dag voor of achter is verdacht (M3/L4 ronde 4)', () => {
  const b = B(VB);
  const v = (s) => K.synchroniseer(b, [], NU, { serverDag: '2026-11-21', scheef: s }).klokVerdacht;
  return gelijk([v(5 * 864e5), v(-3 * 864e5), v(2 * 3600e3), v(-2 * 3600e3)].join(), 'true,true,false,false');
});
controle('klok: ook met een oude meting verdacht als de klok later sprong (anderhalf jaar vooruit, of terug) (review)', () => {
  const b = B(VB);
  const v = (nu, dag) => K.synchroniseer(b, [], nu, { serverDag: dag, scheef: 2000 }).klokVerdacht;
  return gelijk([v(new Date(2028, 4, 1), '2026-11-21'), v(new Date(2026, 10, 10), '2026-11-21'), v(new Date(2026, 10, 25), '2026-11-21'), v(new Date(2026, 10, 20, 12), '2026-11-21')].join(), 'true,true,false,false');
});

/* ---------- vreemde invoer ---------- */
controle('ongeldige handelingen vervallen; het bestand blijft leesbaar (M5)', () => {
  const fouten = [
    H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'klaar', oud: '', nieuw: 5 }),
    H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'klaar', oud: '', nieuw: 'gisteren' }),
    H({ actie: 'nieuw', soort: 'item', id: 'x1111', velden: { naam: '' } }),
    H({ actie: 'archief', soort: 'archief', id: 'h9999', naam: 'X' })];
  const r = K.synchroniseer(B(VB), fouten, NU);
  return gelijk(r.resultaten.map((x) => x.status).join() + '|' + K.leesBestand(r.tekst).ok, 'vervallen,vervallen,vervallen,vervallen|true');
});
controle('technische velden: geen botsing, de nieuwste datum wint stil (L2)', () => {
  const r = K.synchroniseer(B({ items: { afv01: { naam: 'Afval', datum: '2026-11-28', herhaal: 'week', klaar: '2026-11-23T09:00' } } }), [
    H({ actie: 'zet', soort: 'item', id: 'afv01', veld: 'klaar', oud: '', nieuw: '2026-11-23T10:00' })], NU);
  return gelijk(r.resultaten.map((x) => x.status).join() + '|' + JSON.parse(r.tekst).items.afv01.klaar, 'ok|2026-11-23T10:00');
});
controle('namen als constructor en toString: deel bewaard, handeling vervalt netjes (L11)', () => {
  const r = K.leesBestand('{"versie":"' + K.FORMAAT + '","constructor":{"x":1}}');
  const h1 = K.pasToe(K.leegModel(), { actie: 'toString', soort: 'item', id: 'abc12' });
  const h2 = K.pasToe(K.leegModel(), { actie: 'instelling', naam: 'constructor', veld: 'name', nieuw: 'x' });
  return gelijk(r.ok + '|' + /"constructor"/.test(K.schrijfBestand(r.model)) + '|' + h1.status + '|' + h2.status, 'true|true|vervallen|vervallen');
});
controle('handeling met een onverwachte vorm vervalt, de rest gaat door (L2 data)', () => {
  const r = K.synchroniseer(B(VB), [
    H({ actie: 'nieuw', soort: 'item', id: 'kaa01', velden: null }),
    H({ actie: 'nieuw', soort: 'item', id: 'kaa02', velden: { naam: 'Kapper bellen' } })], NU);
  return gelijk(r.ok + '|' + r.resultaten.map((x) => x.status).join() + '|' + !!JSON.parse(r.tekst).items.kaa02, 'true|vervallen,ok|true');
});

/* ---------- een hele ronde ---------- */
controle('ronde: wachtrij toepassen op de nieuwste versie, met resultaten', () => {
  const r = K.synchroniseer(B(VB), [
    H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'klaar', oud: '', nieuw: '2026-11-21T10:00' }),
    H({ actie: 'archief', soort: 'archief', id: 'h0002', naam: 'Schilder bellen', tijd: '2026-11-21T10:00' }),
    H({ actie: 'zet', soort: 'item', id: 'weg99', veld: 'klaar', oud: '', nieuw: '2026-11-21T10:00' })
  ], NU);
  return gelijk(r.resultaten.map((x) => x.status).join() + '|' + r.gewijzigd, 'ok,ok,vervallen|true');
});
controle('ronde (review R F2): zonder eigen wachtrij geen schrijven, ook als de opmaak anders is; met wachtrij wel', () => gelijk([K.synchroniseer(B(VB), [], NU).gewijzigd, K.synchroniseer(B(VB), [H({ actie: 'zet', soort: 'item', id: 'act01', veld: 'notitie', oud: 'na 17 uur', nieuw: 'x' })], NU).gewijzigd].join(), 'false,true'));
controle('ronde (review 2.1): meerDanWachtrij alleen als er iets anders veranderde dan de eigen wachtrij (opruimen)', () => {
  const t2 = K.schrijfBestand(lees({ items: { nie01: { naam: 'Nieuw', klaar: '2026-11-20T10:00' } } }));
  return gelijk([K.synchroniseer(OUD(), [], NU).meerDanWachtrij, K.synchroniseer(t2, [], NU).meerDanWachtrij, K.synchroniseer(t2, [H({ actie: 'zet', soort: 'item', id: 'nie01', veld: 'notitie', oud: '', nieuw: 'x' })], NU).meerDanWachtrij].join(), 'true,false,false');
});
controle('ronde: zonder wachtrij en zonder terugzetten is er niets te schrijven', () => {
  return gelijk(K.synchroniseer(K.schrijfBestand(lees(VB)), [], NU).gewijzigd, false);
});
controle('ronde: alleen een BOM is geen reden om te schrijven; bij een wijziging gaat hij eruit (L7)', () => {
  return gelijk(String(K.synchroniseer('﻿' + K.schrijfBestand(lees(VB)), [], NU).gewijzigd), 'false');
});
controle('ronde: een bestand dat geen UTF-8 is of een verkeerde opbouw heeft, wordt nooit verwerkt', () =>
  gelijk(K.synchroniseer(new Uint8Array([0xC3, 0x28]), [], NU).ok + '|' + K.synchroniseer(B({ items: [] }), [], NU).reden, 'false|onjuiste-opbouw'));

/* ---------- backups ---------- */
controle('backups: laatste 14 dagen plus de eerste van elke maand (12 maanden); alleen exacte namen', () => {
  const namen = ['doen_backup_20261122.json', 'doen_backup_20261109.json', 'doen_backup_20261108.json', 'doen_backup_20261101.json', 'doen_backup_20261102.json',
    'doen_backup_20261015.json', 'doen_backup_20261020.json', 'doen_backup_20251201.json', 'doen_backup_20251105.json', 'doen.json', 'doen_backup_20251105.json.bak', 'mijn_backup_20251105.json'];
  return gelijk(K.backupsWeg(namen, '2026-11-22').sort().join(), 'doen_backup_20251105.json,doen_backup_20261020.json,doen_backup_20261102.json,doen_backup_20261108.json');
});
controle('backups: vandaag ruim na de nieuwste andere backup (klok vooruit) → niets weg (H1 ronde 4)', () => {
  const namen = ['doen_backup_20261014.json', 'doen_backup_20261101.json', 'doen_backup_20261120.json', 'doen_backup_20261123.json', 'doen_backup_20271228.json'];
  return gelijk(K.backupsWeg(namen, '2027-12-28').join(), '');
});
controle('klokvangnet: de grens is 31 dagen na de nieuwste andere backup (review 7 dec, punt 5: één regel voor backups, wezen en de ronde)', () => {
  /* Nieuwste andere backup 2 nov; + 31 dagen = 3 dec: op 3 dec gaat 2 nov weg (ouder dan 14 dagen, niet de eerste van de maand), op 4 dec niets. */
  const namen = ['doen_backup_20261101.json', 'doen_backup_20261102.json'];
  return gelijk(K.backupsWeg(namen, '2026-12-03').join() + '|' + K.backupsWeg(namen, '2026-12-04').join(), 'doen_backup_20261102.json|');
});

controle('wezen (6 dec): backups van verwijderde mappen volgen dezelfde regel; _voor_terugzetten weg als er geen backup meer is; bestaande mappen (ook zonder mapbestand) en een nog aanwezig mapbestand blijven; klok vooruit → niets', () => {
  const namen = ['doen_backup_20261205.json', 'doen_backup_20261206.json', 'doen_wees1_backup_20251105.json', 'doen_wees1_backup_20251201.json', 'doen_wees1_backup_20261020.json', 'doen_wees1_backup_20261205.json',
    'doen_wees2_backup_20251101.json', 'doen_k7f2q_backup_20251105.json', 'doen_z9999_backup_20251105.json', 'doen_k8888_backup_20251105.json'];
  const app = ['doen.json', 'doen_k7f2q.json', 'doen_z9999.json', 'doen_wees1_voor_terugzetten.json', 'doen_wees2_voor_terugzetten.json', 'doen_wees3_voor_terugzetten.json', 'doen_k7f2q_voor_terugzetten.json'];
  const w = K.wezenWeg(namen, app, '2026-12-06', new Set(['k7f2q', 'k8888'])), v = K.wezenWeg(namen, app, '2027-12-28', new Set(['k7f2q', 'k8888']));
  return gelijk([w.backups.sort().join(), w.voor.sort().join(), v.backups.length + v.voor.length].join('|'),
    'doen_wees1_backup_20251105.json,doen_wees1_backup_20251201.json,doen_wees2_backup_20251101.json|doen_wees2_voor_terugzetten.json,doen_wees3_voor_terugzetten.json|0');
});

controle('archief: het oude kenmerk volledig vervalt bij het lezen en wordt niet meer geschreven (6 dec); een onbekend veld blijft wel', () => {
  const r = K.recordUitJson('archief', 'gab01', { naam: 'Schuur', tijd: '2026-07-01T10:00', volledig: '1', nieuwveld: 'x' });
  const o = K.recordNaarJson('archief', r);
  return gelijk([String(o.volledig), o.nieuwveld, o.tijd].join('|'), 'undefined|x|2026-07-01T10:00');
});

controle('zoektekens (7 dec): / of * alleen als eerste, ^ ! - daarna in elke volgorde en te combineren; daarna de zoektekst', () => {
  const v = (t) => { const u = K.zoekTekens(t); return [u.alle ? '/' : '', u.fav ? '*' : '', u.vast ? '^' : '', u.prio, '[' + u.rest + ']'].join(''); };
  return gelijk([v('melk'), v('^melk'), v('!^ melk'), v('*^!kaas'), v('/^'), v('-'), v('/*x'), v('!-x'), v(' ^ #werk'), v('melk!'), v('')].join(' '),
    '[melk] ^[melk] ^hoog[melk] *^hoog[kaas] /^[] laag[] /[*x] laag[x] ^[#werk] [melk!] []')
    && gelijk([v('^/melk'), v('!*'), v(' / ^x')].join(' '), '^[/melk] hoog[*] /^[x]')
    /* & herhaal en > volgen (12 dec): vrij te combineren met ^ ! -, in elke volgorde; / en * alleen vooraan. */
    && (() => { const w = (t) => { const u = K.zoekTekens(t); return u.teken + '[' + u.rest + ']'; };
      return gelijk([w('&melk'), w('>'), w('&!^x'), w('^>& x'), w('/&x'), w('&/x'), w('melk&')].join(' '), '&[melk] >[] ^!&[x] ^&>[x] /&[x] &[/x] [melk&]'); })();
});

/* ---------- meerdere bestanden (stap 6) ---------- */
controle('bestanden: doen.json en doen_<id>.json; het doel van een handeling (zonder b: doen.json); alleen geldige doelen', () => gelijk(
  [K.bestandsnaam(''), K.bestandsnaam('k7f2q'), K.doelVan({}), K.doelVan({ b: 'k7f2q' }), K.doelVan({ b: 5 }), K.GELDIG_DOEL(''), K.GELDIG_DOEL('k7f2q'), K.GELDIG_DOEL('../x')].join(),
  'doen.json,doen_k7f2q.json,,k7f2q,,true,true,false'));
controle('backups per bestand: eigen naam; opruimen alleen binnen dat bestand', () => {
  const namen = ['doen_backup_20251105.json', 'doen_backup_20261120.json', 'doen_k7f2q_backup_20251105.json', 'doen_k7f2q_backup_20261120.json', 'doen_z9999_backup_20251105.json', 'doen_z9999_backup_20261121.json'];
  return gelijk([K.backupNaam('20261129', ''), K.backupNaam('20261129', 'k7f2q'), K.backupsWeg(namen, '2026-11-22').join(), K.backupsWeg(namen, '2026-11-22', 'k7f2q').join()].join('|'),
    'doen_backup_20261129.json|doen_k7f2q_backup_20261129.json|doen_backup_20251105.json|doen_k7f2q_backup_20251105.json');
});

controle('mapbestand: de bewaartijden van doen.json gelden (centraal); geen leeg instellingen-deel', () => {
  const b = B({ map: { id: 'k1111', naam: 'Huis' }, items: { oud01: { naam: 'Oud', klaar: '2026-09-30T10:00' }, nie01: { naam: 'Nieuw', klaar: '2026-11-20T10:00' } } }); // 1 maand op 21 nov: vanaf 1 okt
  const eigen = K.synchroniseer(b, [], NU), centraal = K.synchroniseer(b, [], NU, null, { gedaan: { bewaren: '1m' } });
  return gelijk([Object.keys(JSON.parse(eigen.tekst).items).join(), Object.keys(JSON.parse(centraal.tekst).items).join(), /"instellingen"/.test(centraal.tekst)].join('|'), 'nie01,oud01|nie01|false');
});

/* ---------- pagina ---------- */
controle('tabbalk staat altijd in beeld: body vast aan de schermranden, geen 100dvh; scherm krimpt met het toetsenbord', () =>
  (cssRegel('body').position === 'fixed' && cssRegel('body').inset === '0' && !/100dvh/.test(cssRegel('body').height || '') && /interactive-widget=resizes-content/.test(html)) || JSON.stringify(cssRegel('body')));
controle('nieuwe versie: oranje melding bovenaan met gevulde knop Herladen (zoals events)', () =>
  (/melding\(M\.versie, 'Nieuwe versie beschikbaar\.', \[\{ tekst: 'Herladen', klasse: 'warn'/.test(scripts) && /\$\('meldingen'\)\.prepend\(\$\(M\.versie\)\)/.test(scripts) &&
   cssRegel('.melding .knop.warn').background === 'var(--geel)' && !/update-bar/.test(html)) || 'niet zoals events');
controle('regel: veiligheid: CSP — alleen eigen bestanden en Microsoft, alleen het eigen script (hash, 6.1), geen formulieren of base', () => {
  const m = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html);
  if (!m) return 'CSP ontbreekt';
  const c = m[1];
  /* 6.1: geen 'unsafe-inline' voor scripts, maar de hash van het eigen script, en die klopt. */
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((x) => "'sha256-" + require('crypto').createHash('sha256').update(x[1], 'utf8').digest('base64') + "'");
  /* In de mutatieloop (MUTATIE=1, gezet door mutaties.py) verandert het script en dus de hash: dan alleen nagaan dat er een hash staat. */
  const scriptRegel = process.env.MUTATIE ? (/script-src 'self' 'sha256-[A-Za-z0-9+/]{43}=';/.exec(c) || ['ontbreekt'])[0] : "script-src 'self' " + scripts.join(' ') + ';';
  const regels = ["default-src 'none'", scriptRegel, "base-uri 'none'", "form-action 'none'", 'connect-src \'self\' https://login.microsoftonline.com https://graph.microsoft.com'];
  const mist = regels.filter((r) => c.indexOf(r) === -1);
  const vreemd = (/connect-src([^;]*)/.exec(c)[1].match(/https:\/\/[^\s;]+/g) || []).filter((h) => !/(microsoftonline\.com|graph\.microsoft\.com|1drv\.com|microsoftpersonalcontent\.com|sharepoint\.com|livefilestore\.com)$/.test(h));
  return (!mist.length && !vreemd.length) || JSON.stringify({ mist, vreemd });
});
controle('regel: veiligheid: geen verwijzer meesturen', () => /<meta name="referrer" content="no-referrer">/.test(html) || 'referrer-regel ontbreekt');
controle('regel: veiligheid: gegevens nooit via innerHTML (alleen vaste tekst, iconen en getallen)', () => {
  const verdacht = (scripts.match(/innerHTML\s*[+]?=\s*[^;]+;/g) || []).filter((r) => /\.naam|\.tekst|\.notitie|\.link|titel\b|opt\.(titel|naam)|naam\s*\+|\+\s*naam/.test(r));
  return !verdacht.length || verdacht.join(' | ');
});
controle('meldingen: systeemknoppen over de breedte en omrand (zoals Afmelden), niet gevuld', () =>
  ((cssRegel('.melding .knoppen .knop').flex || '').startsWith('1 1 0') && cssRegel('.melding .knop').background === 'var(--oppervlak)' && cssRegel('.melding .knop').color === 'var(--accent)' && cssRegel('.melding .knop').border === '2px solid var(--accent)') || JSON.stringify(cssRegel('.melding .knop')));
controle('regel: kleuren op één plek (review techniek punt 6): het palet in :root, het script spiegelt het in KLEUR, verder nergens een kleurcode', () => {
  const css = (/<style>([\s\S]*?)<\/style>/.exec(html) || ['', ''])[1];
  const rootTekst = [...css.matchAll(/:root\{([^}]*)\}/g)].map((m) => m[1]).join('\n');
  const palet = {}; for (const m of rootTekst.matchAll(/--([\w-]+):\s*([^;}]+)/g)) palet[m[1]] = m[2].trim();
  const fout = [];
  /* 1. CSS buiten :root: geen kleurcodes; doorzichtig alleen als rgba(var(--…-rgb), a), a mag een calc() zijn */
  /* De donkere modus: een eigen blok :root.donker (alleen namen die :root kent) en de omzetting van iconkleuren
     ([stroke="#…"]/[fill="#…"], eventueel met één klasse ervoor, met een kleur uit KLEUR, naar een bestaande variabele;
     12 dec: in :where(), zodat ze niet meewegen en de eigen stijl van een knop altijd wint). */
  const donkerTekst = ((/:root\.donker\{([^}]*)\}/.exec(css) || ['', ''])[1]);
  const donker = {}; for (const m of donkerTekst.matchAll(/--([\w-]+):\s*([^;}]+)/g)) donker[m[1]] = m[2].trim();
  const omzet = [...css.matchAll(/:where\(:root\.donker (?:\.[\w-]+)?\[(stroke|fill)="(#[0-9A-F]{6})"\]\)\{\1:var\(--([\w-]+)\)\}/g)];
  let cssRest = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/:root\{[^}]*\}/g, '').replace(/:root\.donker\{[^}]*\}/g, '');
  for (const m of omzet) cssRest = cssRest.replace(m[0], '');
  (cssRest.match(/#[0-9A-Fa-f]{3,8}\b|rgba?\((?!var\(--[\w-]+-rgb\),(?:[\d.]+\)|calc\())[^)]*\)/g) || []).forEach((k) => fout.push('css ' + k));
  /* 2. HTML buiten style en script: alleen theme-color */
  html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, '').split('\n').filter((l) => /#[0-9A-Fa-f]{6}/.test(l) && !/name="theme-color"/.test(l)).forEach((l) => fout.push('html ' + l.trim().slice(0, 60)));
  /* 3. script: kleurcodes alleen in KLEUR */
  const kb = (/const KLEUR = Object\.freeze\(\{([\s\S]*?)\n\}\);/.exec(scripts) || ['', ''])[1];
  (scripts.replace(kb, '').match(/#[0-9A-Fa-f]{6}\b/g) || []).forEach((k) => fout.push('script ' + k));
  /* 4. elke KLEUR-waarde gelijk aan zijn variabele in :root; de theme-color is het accent */
  const kleur = {}; for (const m of kb.matchAll(/(\w+): '(#[0-9A-F]{6})'/g)) kleur[m[1]] = m[2];
  for (const [k, v] of Object.entries(kleur)) { const n = k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()); if (palet[n] !== v) fout.push('KLEUR.' + k + ' ' + v + ' ≠ --' + n + ' ' + palet[n]); }
  if ((/name="theme-color" content="([^"]+)"/.exec(html) || [])[1] !== palet.accent) fout.push('theme-color');
  /* 4b. donker: alleen bestaande namen, iets wezenlijks (meer dan 20), kanalen kloppen; omzetting alleen van KLEUR-waarden */
  Object.keys(donker).filter((n) => !(n in palet)).forEach((n) => fout.push('donker onbekend --' + n));
  if (Object.keys(donker).length < 20) fout.push('donker te klein');
  for (const [n, v] of Object.entries(donker)) if (/-rgb$/.test(n) && donker[n.slice(0, -4)]) { const h = donker[n.slice(0, -4)]; if ([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join() !== v.replace(/\s/g, '')) fout.push('donker kanaal ' + n); }
  /* elke kleur uit KLEUR met een donkere waarde wordt in iconen ook omgezet (anders blijft dat icoon licht-donker op donker) */
  for (const [k, v] of Object.entries(kleur)) { const n = k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()); if (n in donker && !omzet.some((m) => m[2] === v)) fout.push('niet omgezet ' + k); }
  for (const m of omzet) { if (!Object.values(kleur).includes(m[2])) fout.push('omzet ' + m[2] + ' niet in KLEUR'); if (!(m[3] in palet)) fout.push('omzet naar onbekend --' + m[3]); }
  /* 5. het palet heeft elke kleur één keer, en de kanalen kloppen met hun kleur */
  const hex = Object.entries(palet).filter(([, v]) => /^#/.test(v)), dubbel = hex.filter(([, v], i) => hex.findIndex(([, w]) => w === v) !== i);
  dubbel.forEach(([n]) => fout.push('dubbel --' + n));
  for (const [n, v] of Object.entries(palet)) if (/-rgb$/.test(n) && palet[n.slice(0, -4)]) { const h = palet[n.slice(0, -4)]; if ([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join() !== v.replace(/\s/g, '')) fout.push('kanaal ' + n); }
  /* 6. elke var(--…) bestaat (in :root of door het script gezet), en elke kleurnaam in een icoontekening bestaat in KLEUR */
  const gezet = new Set([...scripts.matchAll(/setProperty\('--([\w-]+)'|'--([\w-]+):/g)].map((m) => m[1] || m[2]));
  /* Een maat die alleen binnen één regel geldt (zoals --nmgap): daar gezet, geen kleur. */
  for (const m of cssRest.matchAll(/[{;]\s*--([\w-]+):\s*([^;}]+)/g)) if (!/#|rgb/.test(m[2])) gezet.add(m[1]);
  [...new Set([...html.matchAll(/var\(--([\w-]+)/g)].map((m) => m[1]))].filter((n) => !(n in palet) && !gezet.has(n)).forEach((n) => fout.push('onbekend --' + n));
  const tabel = (/const ICOON = \{([\s\S]*?)\n\};/.exec(scripts) || ['', ''])[1];
  [...tabel.matchAll(/\{(\w+)\}/g)].filter((m) => !(m[1] in kleur)).forEach((m) => fout.push('icoon {' + m[1] + '}'));
  return (Object.keys(kleur).length >= 20 && hex.length >= 40 && !fout.length) || JSON.stringify(fout.slice(0, 8));
});
controle('rondjes: één definitie (leeg en vol), gevuld even groot als de buitenkant van open (13,5 = 12,4 + 2,2/2)', () => {
  const c = iconenContext(), r = c.RONDJE;
  if (!r || !r.leeg || !r.vol) return 'RONDJE ontbreekt';
  const cirkels = (t) => [...t.matchAll(/<circle[^>]*>/g)].map((m) => ({ r: +(/ r="([\d.]+)"/.exec(m[0]) || [])[1], vol: !/fill="none"/.test(m[0]), w: +((/stroke-width="([\d.]+)"/.exec(m[0]) || [0, 0])[1]) }));
  const buiten = [...cirkels(r.leeg), ...cirkels(r.vol)].map((x) => (x.vol ? x.r : x.r + x.w / 2));
  return (buiten.length >= 2 && buiten.every((x) => Math.abs(x - 13.5) < 0.01) && (s => s.split('const RONDJE = {').length === 2)(scripts)) || JSON.stringify({ leeg: cirkels(r.leeg), vol: cirkels(r.vol) });
});
controle('knoppen bij de muis: geen eigen achtergrond bij aanwijzen (13 dec)', () => !/\.muisknop:hover/.test(html));
controle('rondjes: krimpen nooit (flex-shrink:0)', () => cssRegel('.rondsvg')['flex-shrink'] === '0' || JSON.stringify(cssRegel('.rondsvg')));
controle('regel: tabbalk: alleen weg als het toetsenbord echt open is (niet op focus alleen)', () =>
  /visualViewport/.test(scripts) && !/addEventListener\('focus', \(\) => document\.body\.classList\.add\('typen'\)\)/.test(scripts) || 'tabbalk verdwijnt al bij focus');

/* De mutaties grijpen nog aan (3 dec): de snelle controle hoort bij de gewone run, niet pas bij de lange mutatieloop.
   Alleen voor de eigen doen.html van de repo: de ankers horen bij die versie (niet bij een oudere via APP, en niet bij een
   gemuteerde, waar de gemuteerde tekst juist ontbreekt en deze controle een mutatie zou vangen die de tests zelf missen). */
if (EIGEN_APP && !process.env.MUTATIE) controle('mutaties grijpen nog aan (elk precies één keer in doen.html)', () => {
  const r = require('child_process').spawnSync('python3', [path.join(__dirname, 'mutaties-controle.py')], { encoding: 'utf8' });
  return r.status === 0 || (r.stdout || r.stderr || 'python3 ontbreekt').trim().split('\n').filter((l) => !/: \d+ mutaties$/.test(l)).join('; ');
});

console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (' + path.basename(path.dirname(APP)) + '/' + path.basename(APP) + ')');
process.exit(fout ? 1 : 0);
