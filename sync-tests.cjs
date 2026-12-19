/* Tests voor de kern van de nieuwe sync (het blok Synckern in doen.html), met node:   node sync-tests.cjs
   Met APP=<pad> een andere versie controleren; ZAAD=<getal> speelt een run met willekeurige handelingen na. In de
   mutatieloop (mutaties.py) staat MUTATIE=1: dan vervalt alleen de prestatienorm. Exitcode 1 bij een fout.

   Opzet: vaste scenario's per regel van de regeltabel (in het ontwerp), eigenschapstests met een eigen generator van
   willekeurige handelingen (ook ongeldige), een orakel dat de stand op een andere manier uitrekent, een run onder een
   andere tijdzone, en prestatienormen. Het blok wordt helemaal los geladen, zonder de rest van de app en zonder URL,
   Date of DOM in de omgeving: gebruikt het iets van buiten, dan faalt het laden. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const APP = process.env.APP || path.join(__dirname, 'doen.html');
const html = fs.readFileSync(APP, 'utf8');
const blokTekst = (/\/\* == blok Synckern ==\n([\s\S]*?)\*\/\n([\s\S]*?)\/\* == einde Synckern == \*\//.exec(html) || ['', '', '']);
const GEEFT = ((/Geeft: ([\s\S]*?)\.\n/.exec(blokTekst[1]) || ['', ''])[1]).split(/[\s,]+/).filter(Boolean);
const K = vm.createContext({});
/* Een Map die telt hoe vaak een Map van honderd of meer velden gekopieerd wordt: zo is te zien of een ronde een groot
   record één keer kopieert of telkens opnieuw, zonder de klok te gebruiken. */
vm.runInContext('var EchteMap = Map, kopieTel = { groot: 0 }; Map = class extends EchteMap { constructor(x) { super(x); if (x instanceof EchteMap && x.size >= 100) kopieTel.groot++; } };', K);
vm.runInContext("'use strict';" + blokTekst[2] + ';this.uit = { ' + GEEFT.concat(['SYNC_NOG_NIET', 'SYNC_KLEUREN', 'SYNC_HERHAAL', 'SYNC_HLC_MAX']).join(', ') + ' };', K);
const { sleutelVan, sleutelTekst, sleutelLees, sleutelHoger, codepuntHoger, utf8Bytes, profielGeldig, hlcGeldig, idGeldig, vraagIdVorm, veldnaamGeldig, isTekstveld, periodeVorm,
  waardeGeldig, handelingLees, handelingenLees, regelToe, afspelen, laagVan, standBijwerken, metLaag, recordVan, isVolledig, veldWaarde, veldSleutel, veldNamen, SYNC_NOG_NIET, SYNC_KLEUREN, SYNC_HERHAAL, SYNC_HLC_MAX } = K.uit;
const KLEUREN = SYNC_KLEUREN;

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

/* == Hulp == */
const P1 = 'aaaaaaa1', P2 = 'bbbbbbb2', P3 = 'ccccccc3';
const nieuw = (id, s, v, h, p) => Object.assign({ a: 'nieuw', id, s, v: v || {}, h }, p ? { p } : {});
const zet = (id, v, w, h, p) => Object.assign({ a: 'zet', id, v, w, h }, p ? { p } : {});
/* De stand als vaste tekst: ids en velden gesorteerd, zodat twee gelijke standen dezelfde tekst geven. */
function tekst(stand) {
  return JSON.stringify([...stand.keys()].sort().map((id) => { const r = stand.get(id); return [id, veldNamen(r).sort().map((v) => [v, veldWaarde(r, v)].concat(veldSleutel(r, v)))]; }));
}
/* Lezen zonder de plek (i), voor wie handelingen los wil vergelijken of schudden. */
const gelezen = (ruwe, p) => handelingenLees(ruwe, p || P1).hs;
/* Toepassen op een stand en de laag erin verwerken: de nieuwe stand. */
const pas = (stand, hs) => metLaag(stand, afspelen(stand, hs).laag);
const speel = (ruwe, p, stand) => pas(stand || new Map(), gelezen(ruwe, p));
const veld = (stand, id, v) => { const r = stand.get(id), k = veldSleutel(r, v); return k ? [veldWaarde(r, v)].concat(k).join('|') : '(geen)'; };
function bevries(x) { if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); for (const k of Object.keys(x)) bevries(x[k]); if (x instanceof Map) for (const v of x.values()) bevries(v); } return x; }
/* Een vaste reeks toevalsgetallen per zaadje (mulberry32), zodat een fout altijd na te spelen is. */
function toeval(zaad) {
  let a = zaad >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.tot = (n) => Math.floor(r() * n); r.uit = (rij) => rij[r.tot(rij.length)];
  r.schud = (rij) => { const k = rij.slice(); for (let i = k.length - 1; i > 0; i--) { const j = r.tot(i + 1); [k[i], k[j]] = [k[j], k[i]]; } return k; };
  return r;
}
const ZAAD = process.env.ZAAD ? +process.env.ZAAD : 20261219;
/* De generator: ruwe handelingen zoals ze in een logbestand staan, met opzet veel botsingen (weinig ids, weinig
   hlc's, drie profielen) en ook ongeldige en onmogelijke: een verkeerd id, een `zet` van `soort`, een onbekende
   soort, een onbekend veld, een veld dat `constructor` heet, een waarde die geen tekst is, een tekstveld (stap A2),
   en twee handelingen met dezelfde sleutel en een andere waarde. */
const G_IDS = ['abc', 'abd', 'x1y2z3', 'kk9', 'abc.2026-12-19', 'abc.2026-12-19.2027-W01', 'kk9.2026.2027-01.2028-K2', '0abc', 'AB', 'ab'];
const G_HLC = [0, -1, 1.5, '12', 2147483647, 2147483648, 4294967296, 1797673456789, 1797673456790, 4102444800000, 4102444800001, 9007199254740991, 9007199254740993, 1e300, NaN];
const G_VELDEN = [['lijst', ['abc', '0abc', 'x1y2z3', '', '!!']], ['prio', ['hoog', 'laag', '', 'midden']], ['datum', ['2026-12-19', '2026-W51', '2026-12', '', 'morgen']],
  ['klaar', ['2026-12-19T10:00', '', 'gisteren']], ['weg', ['2026-12-18T09:30', '']], ['fav', ['1', '', '2']], ['aard', ['actie', 'notitie', '']], ['kleur', ['kobalt', 'roze', '']],
  ['onbekendVeld', ['iets', '', 'anders']], ['constructor', ['c1', 'c2']], ['toString', ['t']], ['soort', ['item']], ['naam', ['Tekst']], ['9fout', ['x']], ['volgorde', ['abc 1', 'abc 0', '000 12']]];
function gen(r, n, metOnbekend) {
  const uit = [];
  for (let i = 0; i < n; i++) {
    const id = r.uit(G_IDS), h = r() < 0.12 ? r.uit(G_HLC) : 1000 + r.tot(12), p = r() < 0.3 ? r.uit([P1, P2, P3, 'FOUT', '', null, 0, [P1]]) : undefined;
    const kies = () => { const [v, ws] = r.uit(G_VELDEN); return [v, r() < 0.04 ? 7 : r.uit(ws)]; };
    if (r() < 0.35) { const v = {}; for (let k = r.tot(4); k > 0; k--) { const [n2, w] = kies(); v[n2] = w; } uit.push(nieuw(id, r() < 0.1 ? 'doos' : r.uit(['context', 'map', 'lijst', 'item']), v, h, p)); }
    else if (r() < 0.06) uit.push(r() < 0.3 ? r.uit([null, 7, 'zet', []]) : { a: r.uit(['noem', 'vink', 'volgorde'].concat(metOnbekend ? ['vernietig'] : [])), id, h });
    else { const [v, w] = kies(); uit.push(zet(id, v, w, h, p)); }
  }
  return uit;
}
/* Het orakel: de stand zonder regelToe en afspelen, rechtstreeks uit de regels. Per id en veld de handeling met de
   hoogste sleutel (bij `soort` de laagste); bij een gelijke sleutel de hoogste waarde in codepunt-volgorde. */
function orakel(hs) {
  const per = new Map();
  const cp = (a, b) => { const x = Array.from(a), y = Array.from(b); for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i].codePointAt(0) - y[i].codePointAt(0); return x.length - y.length; };
  const beter = (a, b, laagste) => (a[1] !== b[1] ? (a[1] > b[1]) !== laagste : a[2] !== b[2] ? (a[2] > b[2]) !== laagste : cp(a[0], b[0]) > 0);
  const zetOp = (id, v, kand, laagste) => { if (!per.has(id)) per.set(id, {}); const vs = per.get(id); if (!Object.prototype.hasOwnProperty.call(vs, v) || beter(kand, vs[v], laagste)) vs[v] = kand; };
  for (const h of hs) {
    if (h.a === 'zet') zetOp(h.id, h.v, [h.w, h.h, h.p], false);
    else { zetOp(h.id, 'soort', [h.s, h.h, h.p], true); for (const v of Object.keys(h.v)) zetOp(h.id, v, [h.v[v], h.h, h.p], false); }
  }
  return JSON.stringify([...per.keys()].sort().map((id) => [id, Object.keys(per.get(id)).sort().map((v) => [v].concat(per.get(id)[v]))]));
}

/* == De sleutel (regel A3, formaat L) == */
controle('sleutel: naar tekst en terug; de vorm van hoofdstuk L', () => gelijk([sleutelTekst(sleutelVan(1797673456789, 'k3m9x2ab')), JSON.stringify(sleutelLees('1797673456789.k3m9x2ab')), JSON.stringify(sleutelLees('12.omzet'))].join(' '),
  '1797673456789.k3m9x2ab [1797673456789,"k3m9x2ab"] [12,"omzet"]'));
controle('sleutel lezen weigert alles wat niet precies past', () => gelijk(['', '12', '12.', '.k3m9x2ab', '012.k3m9x2ab', '12.K3M9X2AB', '12.k3m9x2a', '12.k3m9x2abc', '12.03m9x2ab', '1.5.k3m9x2ab', '-1.k3m9x2ab', '12.k3m9x2ab ',
  '99999999999999999.k3m9x2ab', 12, null, undefined].map((t) => (sleutelLees(t) ? 'ja' : '-')).join(''), '----------------'));
controle('de hlc: een geheel getal boven 0 en hooguit de noodrem (1 januari 2100); daarboven vervalt de handeling, ook boven 2^53', () => gelijk([1, 1797673456789, SYNC_HLC_MAX, SYNC_HLC_MAX + 1, 9007199254740991, 9007199254740993, 1e300, 0, -1, 1.5, NaN, Infinity, '5', null, undefined, [5]]
  .map((h) => (hlcGeldig(h) ? 'ja' : '-')).join('') + ' ' + SYNC_HLC_MAX + ' ' + Date.UTC(2100, 0, 1), 'jajaja------------- 4102444800000 4102444800000'));
controle('sleutel lezen: de noodrem geldt ook daar, en een getal van 16 cijfers wordt niet afgerond gelezen', () => gelijk([JSON.stringify(sleutelLees(SYNC_HLC_MAX + '.k3m9x2ab')), sleutelLees((SYNC_HLC_MAX + 1) + '.k3m9x2ab'), sleutelLees('9999999999999999.k3m9x2ab'),
  sleutelLees('9007199254740993.k3m9x2ab'), sleutelLees('1'.repeat(40) + '.k3m9x2ab')].map(String).join(' '), '[4102444800000,"k3m9x2ab"] null null null null'));
controle('sleutel hoger: eerst de hlc als getal (9 is lager dan 10), dan het profiel; gelijk is niet hoger', () => gelijk([sleutelHoger([10, P1], [9, P3]), sleutelHoger([9, P3], [10, P1]), sleutelHoger([5, P2], [5, P1]), sleutelHoger([5, P1], [5, P2]),
  sleutelHoger([5, P1], [5, P1]), sleutelHoger([100, P1], [99, P1])].join(), 'true,false,true,false,false,true'));
controle('profiel-id: 8 tekens a-z en 0-9, niet beginnend met 0; omzet is gereserveerd en geldig', () => gelijk(['k3m9x2ab', '9zzzzzzz', 'omzet', '03m9x2ab', 'k3m9x2a', 'k3m9x2abc', 'K3M9X2AB', 'k3m9x2a.', '', 7, null, ['k3m9x2ab'], ['omzet'], { toString: () => 'k3m9x2ab' }].map((p) => (profielGeldig(p) ? 'ja' : '-')).join(''), 'jajaja-----------'));
controle('codepunt-volgorde: een teken buiten het basisvlak staat boven U+FFFF (per UTF-16-eenheid zou het eronder staan)', () => gelijk([codepuntHoger('\u{1F600}', '\uFFFF'), '\u{1F600}' > '\uFFFF', codepuntHoger('b', 'a'), codepuntHoger('a', 'b'),
  codepuntHoger('ab', 'a'), codepuntHoger('a', 'ab'), codepuntHoger('a', 'a'), codepuntHoger('', ''), codepuntHoger('a\u{1F600}', 'a\uFFFF')].join(), 'true,false,true,false,true,false,false,false,true'));
controle('bytes in UTF-8: gelijk aan wat node telt, ook voor tekens buiten het basisvlak en op de grenzen van 1, 2, 3 en 4 bytes', () => {
  const ts = ['', 'abc', 'é', '€', '\u{1F600}', 'a\u{1F600}b€é', 'ÿ\u0800\uFFFF', '\u007f\u0080\u07ff\u0800\ud7ff\ue000\u{10000}\u{10FFFF}'];
  return gelijk(ts.map(utf8Bytes).join(), ts.map((t) => Buffer.byteLength(t, 'utf8')).join());
});
controle('een los halfteken is nooit welgevormd: utf8Bytes geeft -1, en de waarde is in geen enkel veld geldig (twee verschillende geven dezelfde bytes)', () => {
  const los = ['\uD800', '\uDBFF', '\uDC00', 'x\uDC00y', 'a\uD83D', '\uD83Dx', '\uDE00\uD83D', '\uD83D\uE000', '\uD83D\uFFFF', '\uDC00\uDC00', '\uDE00\uDE00x', '\uD83D\uD83D\uDE00'];
  return gelijk([los.map(utf8Bytes).join(), los.filter((t) => waardeGeldig('onbekendVeld', t) || waardeGeldig('notitie', t) || waardeGeldig('naam', t) || waardeGeldig('tags', '#' + t)).length, waardeGeldig('onbekendVeld', '\uD83D\uDE00')].join(' '),
    '-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1 0 true');
});

/* == Ids, veldnamen en waarden (veldtabel G) == */
controle('id: 3 tot 12 tekens a-z en 0-9, niet beginnend met 0; daarna nul tot drie keer een geldige periode', () => {
  const ja = ['abc', 'a1b2c3d4e5f6', '9zz', 'abc.2026-12-19', 'abc.2026-W51', 'abc.2026-12', 'abc.2026-K4', 'abc.2026', 'abc.2026-12-19.2027-01.2028', 'a1b2c3d4e5f6.2026-12-19.2027-12-19.2028-12-19', 'abc.0001'];
  const nee = ['ab', 'a1b2c3d4e5f6g', '0ab', 'ABC', 'a-c', 'abc.', 'abc.x', 'abc.2026-13', 'abc.2026-02-30', 'abc.2026.2027.2028.2029', '.2026', '', 'abc def', 7, null, undefined, ['abc'], 'abc' + '.2026'.repeat(100000), 'abc.0000', 'abc.abcd', 'abc.0000-01-01', 'abc.2026-K9', 'a1b2c3d4e5f6.2026-12-19.2027-12-19.2028-12-19x'];
  return gelijk(ja.map((x) => idGeldig(x)).concat(nee.map((x) => idGeldig(x))).join(), ja.map(() => true).concat(nee.map(() => false)).join());
});
controle('?-id naar de vorm: 000, 0000, 00000, of één of twee keer 0 voor een id', () => gelijk(['000', '0000', '00000', '0abc', '00abc', '0a1b2c3d4e5f6', '0abc.2026', '00abc.2026-12-19.2027-W01', '00a1b2c3d4e5f6.2026-12-19.2027-12-19.2028-12-19', '00', '000000', '000abc', 'abc', '0ab', '0ABC', '0abc.x', '', 7, '0abc' + '.2026'.repeat(100000)]
  .map((x) => (vraagIdVorm(x) ? 'ja' : '-')).join(''), 'jajajajajajajajaja----------'));
controle('een id met een periode is een geldig id, ook als waarde van een ouderveld; de boom vangt een ouder van de verkeerde soort op (besluit review 11)', () => gelijk([waardeGeldig('lijst', 'abc.2026'), waardeGeldig('map', '0abc.2026-12-19'), waardeGeldig('context', 'abc.x')].join(), 'true,true,false'));
controle('een periode, met gewone rekenkunde: dag, week, maand, kwartaal, jaar; schrikkeljaren en jaren met 53 weken; een jaar loopt van 0001 t/m 9999', () => gelijk(['2026-12-19', '2024-02-29', '2000-02-29', '2011-12-30', '1994-12-31', '0001-01-01', '9999-12-31', '2026-W01', '2026-W53', '2020-W53', '2026-12', '2026-K4', '2026',
  '0001', '0001-W52', '0004-02-29', '2026-K1',
  '2026-02-29', '1900-02-29', '2026-04-31', '2026-00-10', '2026-13-01', '2026-12-00', '2026-12-32', '2025-W53', '2026-W00', '2026-W54', '2026-00', '2026-13', '2026-K0', '2026-K5', '2026-K9', '202', '20266', '2026-1-1', '2026-W1', ' 2026', '2026 ', 'morgen', '', 2026, null,
  '0000', '0000-01-01', '0000-02-29', '0000-W01', '0000-W52', '0000-12', '0000-K1', 'abcd', 'ab12', '20x6', '-026', '+026', '2e03', '0x1f', '    ', 'abcd-01', 'abcd-01-01', 'abcd-W01', 'abcd-K1', '٢٠٢٦']
  .map((v) => periodeVorm(v) || '-').join(), 'dag,dag,dag,dag,dag,dag,dag,week,week,week,maand,kwartaal,jaar,jaar,week,dag,kwartaal' + ',-'.repeat(45)));
controle('de kalender klopt voor elk jaar van 1 tot en met 9999: 29 februari, de lengte van elke maand, en week 53 (vergeleken met de UTC-kalender van node)', () => {
  const P = (y) => (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400)) % 7, twee = (n) => String(n).padStart(2, '0');
  for (let j = 1; j <= 9999; j++) {
    const jj = String(j).padStart(4, '0');
    if ((periodeVorm(jj + '-W53') === 'week') !== (P(j) === 4 || P(j - 1) === 3) || periodeVorm(jj + '-W52') !== 'week' || periodeVorm(jj) !== 'jaar') return 'week 53 in ' + jj;
    if (waardeGeldig('klaar', jj + '-06-15T12:00') !== true) return 'tijdstip in ' + jj;
    for (let m = 1; m <= 12; m++) for (const d of [28, 29, 30, 31, 32]) { const x = new Date(Date.UTC(2000, 0, 1)); x.setUTCFullYear(j, m - 1, d); if ((periodeVorm(jj + '-' + twee(m) + '-' + twee(d)) === 'dag') !== (x.getUTCMonth() === m - 1)) return jj + '-' + twee(m) + '-' + twee(d); }
  }
  return true;
});
controle('veldnaam: 1 tot 40 tekens uit letters, cijfers en de punt, beginnend met een letter; vink. en link. alleen in hun patroon', () => {
  const ja = ['a', 'naam', 'herhaalNa', 'x.y.z', 'A9', 'a'.repeat(40), 'vink.0123abcd.1', 'vink.ffffffff.999', 'link.ab12', 'linkvolgorde', 'vinkje', 'constructor'];
  const nee = ['', '9a', '.a', 'a b', 'a-b', 'a_b', 'é', 'a'.repeat(41), 'vink.0123abcd.0', 'vink.0123abcd.1000', 'vink.0123abcd.01', 'vink.0123ABCD.1', 'vink.123.1', 'vink.0123abcd', 'link.abc', 'link.abcde', 'link.AB12', 'link.', 7, null];
  return gelijk(ja.map((x) => veldnaamGeldig(x)).concat(nee.map((x) => veldnaamGeldig(x))).join(), ja.map(() => true).concat(nee.map(() => false)).join());
});
controle('tekstvelden: naam, notitie en link.<kenmerk>; linkvolgorde en vinkvelden niet', () => gelijk(['naam', 'notitie', 'link.ab12', 'linkvolgorde', 'vink.0123abcd.1', 'datum', 'namen'].map((v) => (isTekstveld(v) ? 'ja' : '-')).join(''), 'jajaja----'));
/* Per veld van de veldtabel: geldige en ongeldige waarden. Leeg mag overal, behalve bij soort. */
const VELDTABEL = [
  ['soort', ['context', 'map', 'lijst', 'item'], ['', 'actie', 'notitie', 'Item', 'doos']],
  ['context', ['abc', '000', '0abc', ''], ['ab', '0', 'ABC', 'a b']], ['map', ['abc', '0abc', '00abc', '0000'], ['000abc', '!']], ['lijst', ['x1y2z3', '00000', 'abc.2026'], ['0ab', 'a.b']],
  ['naam', ['Boodschappen', 'é€\u{1F600}', 'x'.repeat(1000), 'é'.repeat(500), ''], ['regel\neen', 'regel\reen', 'regel\u2028een', 'regel\u2029een', 'a\vb', 'a\tb', 'a\u0000b', 'a\u0085b', 'a\u007fb', 'x'.repeat(1001), 'é'.repeat(501)]],
  ['notitie', ['regel 1\nregel 2', 'x'.repeat(100000), ''], ['x'.repeat(100001), '€'.repeat(33334)]],
  ['link.ab12', ['https://voorbeeld.nl/pad?a=1', 'https://voorbeeld.nl', 'https://voorbeeld.nl?x=1', 'https://voorbeeld.nl#deel', 'https://sub.voorbeeld.co.uk:8443/a%20b/c.html?x=1&y=[2]#deel', 'https://voorbeeld.nl:1/', 'https://voorbeeld.nl:65535/',
    'https://xn--bcher-kva.voorbeeld/', 'https://voorbeeld.nl/' + 'a'.repeat(1979), 'https://' + 'a'.repeat(63) + '.nl/', 'https://a.' + 'n'.repeat(63) + '/', 'https://1a.2b.nl/', 'https://a-b.c-d.nl/',
    'https://voorbeeld.nl/Pad/MET/Hoofdletters?Zoek=Tekst#Deel', 'https://voorbeeld.nl/~gebruiker/map_1/bestand-2.txt', 'https://voorbeeld.nl/a@b', 'https://voorbeeld.nl/a!b$c', "https://voorbeeld.nl/a(b)*c+d,e;f'g", 'https://voorbeeld.nl/a:b/c?d=e&f=g',
    'https://voorbeeld.nl/a{b}c', 'https://voorbeeld.nl/a|b', 'https://voorbeeld.nl/a^b', 'https://voorbeeld.nl/?a=[1]',
    /* De vormen van echte links (verzonnen adressen): OneNote, SharePoint en Outlook. */
    'https://onenote.voorbeeld.com/redir?resid=0123456789ABCDEF%21105&page=Edit&wd=target%28Map.one%7C0a1b2c3d-0000-4000-8000-0123456789ab%2FPagina%7C0a1b2c3d-0000-4000-8000-0123456789ac%2F%29',
    'https://bedrijf.sharepoint.voorbeeld.com/sites/Team/_layouts/15/Doc.aspx?sourcedoc={0A1B2C3D-0000-4000-8000-0123456789AB}&file=Notities.docx&action=default&mobileredirect=true',
    'https://bedrijf-my.sharepoint.voorbeeld.com/personal/naam_bedrijf_nl/_layouts/15/Doc.aspx?sourcedoc={0a1b2c3d-0000-4000-8000-0123456789ab}&wd=target(Sectie.one|0A1B2C3D-0000-4000-8000-0123456789AB/Pagina|0A1B2C3D-0000-4000-8000-0123456789AC/)',
    'https://outlook.voorbeeld.com/mail/inbox/id/AAQkAGI2ZjA0%2BAbC%3D%3D?ItemID=AAMkAGI2%2FzA0%2B%3D&exvsurl=1&viewmodel=ReadMessageItem', ''],
    ['http://voorbeeld.nl/', 'voorbeeld.nl', 'javascript:alert(1)', 'https://voorbeeld.nl/ met spatie', 'https://gebruiker@voorbeeld.nl/', 'https://g:w@voorbeeld.nl/', 'https://voorbeeld.nl@kwaad.nl/', 'https://voorbeeld.nl:443@kwaad.nl/', 'https://voorbeeld.nl%2F@kwaad.nl/',
      'https://a.nl/a"b', 'https://a.nl/<b>', 'https://a.nl/é', 'https://a.nl/a\\b', 'https://a.nl/a`b', 'https://a.nl/a\tb', 'https://a.nl/a\u0000b', 'https://a.nl/a\u00a0b', 'https://a.nl/\u{1F600}',
      'https://Voorbeeld.nl/', 'HTTPS://voorbeeld.nl/', 'Https://voorbeeld.nl/', 'https://voorbeeld/', 'https://localhost/', 'https://voorbeeld.1n/x', 'https://-a.nl/', 'https://a-.nl/', 'https://a..nl/', 'https://.nl/', 'https:///pad', 'https://a.nl-/', 'https://a.n-/',
      'https://a_b.nl/', 'https://a.n_l/', 'https://' + 'a'.repeat(64) + '.nl/', 'https://a.' + 'n'.repeat(64) + '/', 'https://voorbeeld.nl:999999/', 'https://voorbeeld.nl:/', 'https://voorbeeld.nl:a/', 'https://voorbeeld.nl/\n',
      'https://voorbeeld.nl/' + 'a'.repeat(1980), ' https://voorbeeld.nl/', 'https://voorbeeld.nl/ ', 'https://127.0.0.1/', 'https://192.168.1.1:8080/x', 'https://[::1]/', 'https://voorbeeld.nl\\pad', 'https:/voorbeeld.nl/', 'https//voorbeeld.nl/', 'ftp://voorbeeld.nl/']],
  ['linkvolgorde', ['ab12', 'ab12 cd34 ef56', 'a001 a002 a003 a004 a005 a006 a007 a008 a009', ''], ['ab1', 'ab12  cd34', 'ab12,cd34', 'AB12', ' ab12', 'ab12 ', 'a001 a002 a003 a004 a005 a006 a007 a008 a009 a010', 'ab12' + ' cd34'.repeat(1000000)]],
  ['vink.0123abcd.1', ['1', ''], ['0', 'x', '11', 'aan']],
  ['weg', ['2026-12-19T10:00', '2026-12-19T00:00', '2026-12-19T23:59', '2024-02-29T12:00', '2011-12-30T08:00', ''], ['2026-12-19', '2026-12-19 10:00', '2026-12-19T10:00:00', 'nu', '9999-99-99T99:99', '2026-02-30T10:00', '2026-12-19T24:00', '2026-12-19T10:60', '2026-13-01T10:00', '0000-06-15T12:00', '2026-12-19T10:00 ', ' 2026-12-19T10:00', '2026-12-19t10:00']],
  ['klaar', ['2026-01-02T03:04'], ['gisteren', '2026-00-02T03:04']], ['gemaakt', ['2025-11-29T08:15'], ['29-11-2025', '2025-11-31T08:15']],
  ['volgorde', ['abc 1', '000 9999', '0abc 12', 'abc.2026-12-19.2027-W01.2028-K1 9999', '00a1b2c3d4e5f6.2026-12-19.2027-12-19.2028-12-19 9999', ''], ['abc', 'abc 0', 'abc 01', 'abc 10000', 'abc  1', ' abc 1', 'ab 1', 'abc 1 ', 'abc -1', 'abc\t1', 'abc\u00a01', 'a'.repeat(5000000) + ' 1']],
  ['kleur', KLEUREN.concat(['']), ['roze', 'Kobalt']],
  ['tags', ['#werk #prive', '#werk', '#privé #日本語 #a_b-c', '#' + 'x'.repeat(50), '#' + '\u{1F600}'.repeat(50), '#\u{1F600}', '#a\u00a0b', '#a\u3000b', '#a\ufeffb', '#a\u00a1b', '#' + 'x'.repeat(48) + ' ' + ('#abcdefgh ').repeat(95).trim(), ('#abcdefgh ').repeat(100).trim() + 'x', ''],
    ['werk', '#werk  #prive', '# werk', '#werk ', ' #werk', '#', '#a#b', '#a\tb', '#a\nb', '#a\rb', '#a\u2028b', '#a\u2029b', '#a\u0000b', '#a\u001fb', '#a\u007fb', '#a\u0080b', '#a\u0085b', '#a\u009fb', '#' + 'x'.repeat(51), '#' + '\u{1F600}'.repeat(51),
      ('#abcdefgh ').repeat(100).trim() + 'xy', ('#abcdefgh ').repeat(101).trim(), '#' + 'é'.repeat(50) + ' ' + ('#' + 'é'.repeat(50) + ' ').repeat(9).trim(), '#' + 'x'.repeat(20000000), ('#a ').repeat(300000).trim()]],
  ['fav', ['1', ''], ['0', 'ja', '2']], ['herhaalNa', ['1'], ['x']], ['vast', ['1'], ['true']], ['inbox', ['1'], ['0']], ['volg', ['1'], ['01']], ['permanent', ['1', ''], ['nee']],
  ['prio', ['hoog', 'laag', ''], ['midden', 'Hoog']], ['aard', ['actie', 'notitie', ''], ['item', 'taak']],
  ['datum', ['2026-12-19', '2026-W51', '2026-12', '2026-K4', '2026', '2011-12-30', '1994-12-31', '1993-08-21', '1844-12-31', '0001-01-01', ''], ['2026-02-30', '2026-13', '2026-K5', '2026-K9', '2026-W54', '19-12-2026', 'morgen', 'abcd', '0000', '0000-06-15']],
  ['herhaal', ['week', 'maand', 'kwartaal', 'halfjaar', 'jaar', ''], ['dag', 'wekelijks']], ['herhaalde', ['week', 'jaar'], ['dag']],
  ['maanddag', ['1', '9', '10', '15', '29', '30', '31', ''], ['0', '32', '01', 'x', '30 ', ' 1', '1.0', '100']], ['uitgesteld', ['1', '2026-12-24', '2011-12-30', ''], ['2026-12', '2', 'ja', '2026-02-30', '2026', '0', '2026-W51', '2026-K1', '11', '0000-01-01']],
  ['van', ['abc', 'abc.2026-12-19', 'abc.2011-12-30', ''], ['0abc', '000', 'ab', 'abc.x', '0abc.2026', '00abc']],
  ['onbekendVeld', ['wat dan ook\nmet een regel', 'x'.repeat(100000), 'é'.repeat(50000), ''], ['x'.repeat(100001), 'é'.repeat(50001), '€'.repeat(33334), '\uD800']]];
for (const [v, ja, nee] of VELDTABEL) {
  controle('veldtabel: ' + v + ' — ' + ja.length + ' geldige en ' + nee.length + ' ongeldige waarden', () => {
    const mis = ja.filter((w) => !waardeGeldig(v, w)).map((w) => 'geweigerd: ' + JSON.stringify(w.slice(0, 30))).concat(nee.filter((w) => waardeGeldig(v, w)).map((w) => 'toegelaten: ' + JSON.stringify(w.slice(0, 30))));
    return gelijk(mis.join('; '), '');
  });
}
controle('een veldnaam die geen tekst is, geeft geen fout maar is ongeldig', () => gelijk([7, null, undefined, {}, ['prio']].map((v) => waardeGeldig(v, 'hoog')).join(), 'false,false,false,false,false'));
controle('een waarde die geen tekst is, is nooit geldig (ook niet bij een onbekend veld)', () => gelijk(['prio', 'onbekendVeld', 'fav', 'soort'].map((v) => [1, null, undefined, true, ['1'], { a: 1 }].filter((w) => waardeGeldig(v, w)).length).join(), '0,0,0,0'));
controle('de vaste lijsten van de kern zijn gelijk aan die van de schermen: de app biedt geen kleur of herhaling aan die de kern weigert', () => {
  const kl = /const KLEUREN = \[([^\]]*)\]/.exec(html), hb = /const HERHAAL_BIJ = \{ dag: \[([^\]]*)\]/.exec(html), lijst = (m) => (m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]).join() : 'niet gevonden');
  return gelijk([lijst(kl), lijst(hb)].join(' / '), [SYNC_KLEUREN.join(), SYNC_HERHAAL.join()].join(' / '));
});
controle('geldigheid hangt niet van de soort af: elk veld van de veldtabel mag in een `nieuw` van elke soort (regel A6)', () => {
  const mis = [];
  for (const s of ['context', 'map', 'lijst', 'item']) for (const [v, ja] of VELDTABEL) if (v !== 'soort' && v !== 'volgorde' && !isTekstveld(v) && v.indexOf('vink.') !== 0) { const r = handelingLees(nieuw('abc', s, { [v]: ja[0] }, 5), P1); if (!r.h || r.vervallen.length || r.h.v[v] !== ja[0]) mis.push(s + '/' + v); }
  return gelijk(mis.join(), '');
});

/* == Een handeling lezen (tabel B, formaat L) == */
const lees = (ruw, p) => { const r = handelingLees(ruw, p === undefined ? P1 : p); return r.h ? 'ok' + (r.vervallen.length ? ' zonder ' + r.vervallen.map((x) => x.join(':')).join(',') : '') : r.reden; };
controle('lezen: een geldige `nieuw` en `zet` krijgen het profiel van het logbestand; een eigen p gaat voor (regel A8)', () => {
  const a = handelingLees(nieuw('abc', 'item', { prio: 'hoog' }, 5), P1).h, b = handelingLees(zet('abc', 'prio', 'laag', 6, P2), P1).h, c = handelingLees(zet('abc', 'prio', 'laag', 6, P1), P1).h, d = handelingLees(zet('abc', 'prio', 'laag', 6, 'omzet'), P1).h;
  return gelijk(JSON.stringify([a, b, c.p, d.p]), JSON.stringify([{ a: 'nieuw', id: 'abc', s: 'item', v: { prio: 'hoog' }, h: 5, p: P1 }, { a: 'zet', id: 'abc', v: 'prio', w: 'laag', h: 6, p: P2 }, P1, 'omzet']));
});
controle('lezen: wat geen handeling is (ook een element zonder actie of met een actie die geen tekst is), een onbekende actie, een ongeldige sleutel', () => gelijk([lees(null), lees('zet'), lees([]), lees({}), lees({ a: 'vernietig', id: 'abc', h: 5 }), lees(zet('abc', 'prio', 'hoog', 0)), lees(zet('abc', 'prio', 'hoog', 1.5)),
  lees(zet('abc', 'prio', 'hoog', '5')), lees(zet('abc', 'prio', 'hoog', 5, 'FOUT')), lees(zet('abc', 'prio', 'hoog', 5), ''), lees(zet('abc', 'prio', 'hoog', SYNC_HLC_MAX + 1)), lees(zet('abc', 'prio', 'hoog', 9007199254740993)), lees(zet('abc', 'prio', 'hoog', SYNC_HLC_MAX))].join(' | '),
  'geen handeling | geen handeling | geen handeling | geen handeling | onbekende actie | sleutel | sleutel | sleutel | sleutel | sleutel | sleutel | sleutel | ok'));
controle('een element zonder actie is rommel en houdt het bestand niet tegen; alleen een actie die bij naam genoemd is en die deze versie niet kent, doet dat (besluit review 12)', () => {
  const rommel = [{}, { a: null }, { h: 5, id: 'abc' }, { a: 7, id: 'abc', h: 5 }, { a: ['zet'], id: 'abc', v: 'prio', w: 'hoog', h: 5 }, { a: { toString: () => 'zet' }, id: 'abc', v: 'prio', w: 'hoog', h: 5 }, { a: undefined }, { a: true }];
  const r = handelingenLees(rommel.concat([zet('abc', 'prio', 'hoog', 5)]), P1), r2 = handelingenLees([zet('abc', 'prio', 'hoog', 5), { a: '', id: 'abc', h: 5 }], P1), r3 = handelingenLees([{ a: 'Zet', id: 'abc', v: 'prio', w: 'hoog', h: 5 }], P1);
  return gelijk([rommel.map((x) => lees(x)).every((x) => x === 'geen handeling'), r.toepasbaar, r.hs.length, r.rommel, r2.toepasbaar, r3.toepasbaar].join(), 'true,true,1,8,false,false');
});
controle('een onbekende actie gaat voor elke andere reden: ook met een ongeldige sleutel of een ongeldig id houdt hij het bestand tegen', () => gelijk([lees({ a: 'vernietig' }), lees({ a: 'vernietig', id: '0abc', h: 0 }), lees({ a: 'vernietig', h: 'x', p: 'FOUT' }),
  handelingenLees([zet('abc', 'prio', 'hoog', 5), { a: 'vernietig', h: -1 }], P1).toepasbaar].join(' | '), 'onbekende actie | onbekende actie | onbekende actie | false'));
controle('de redenen in een vaste volgorde: eerst de sleutel, dan "nog niet gebouwd", dan het id', () => gelijk([lees({ a: 'noem', id: 'abc', h: 0 }), lees({ a: 'noem', id: '0abc', h: 5 }), lees(zet('0abc', '9x', 7, 0)), lees(zet('0abc', '9x', 7, 5)), lees(zet('abc', '9x', 7, 5)), lees(zet('abc', 'soort', 7, 5)),
  lees(zet('abc', 'naam', 7, 5)), lees(zet('abc', 'prio', 7, 5))].map((x) => x.split(SYNC_NOG_NIET).join('A2')).join(' | '), 'sleutel | A2 | sleutel | id | veldnaam | soort alleen bij nieuw | A2 | waarde'));
controle('een hlc die als tekst geschreven is, is geen hlc, hoe lang ook, bij `zet` en bij `nieuw`', () => gelijk(['5', '12', '123456', '1797673456789', ' 5', '5 '].map((h) => lees(zet('abc', 'prio', 'hoog', h)) + '/' + lees(nieuw('abc', 'item', {}, h))).join(), Array(6).fill('sleutel/sleutel').join()));
controle('een leeg veld in een `nieuw` geldt en krijgt zijn sleutel: het wint later van een oudere waarde (regel A4, F1)', () => {
  const h = handelingLees(nieuw('abc', 'item', { weg: '', prio: '', fav: '1' }, 9), P1).h, s = speel([nieuw('abc', 'item', { weg: '', prio: '' }, 9), zet('abc', 'weg', '2026-12-19T10:00', 5), zet('abc', 'prio', 'hoog', 5)]);
  return gelijk([Object.keys(h.v).sort().join('+'), h.v.weg, veld(s, 'abc', 'weg'), veld(s, 'abc', 'prio')].join(' '), 'fav+prio+weg  |9|' + P1 + ' |9|' + P1);
});
controle('lezen: een eigen p die geen geldig profiel is, valt niet terug op het profiel van het bestand maar laat de handeling vervallen', () => gelijk([null, '', 0, false, ['aaaaaaa1'], {}, 'FOUT'].map((p) => lees(Object.assign(zet('abc', 'prio', 'hoog', 5), { p }))).join(), 'sleutel,sleutel,sleutel,sleutel,sleutel,sleutel,sleutel'));
controle('lezen: onbekende eigenschappen van een handeling worden overgeslagen, en de handeling uit het bestand wordt niet gewijzigd', () => {
  const ruw = bevries(Object.assign(zet('abc', 'prio', 'hoog', 5), { s: 'item', vt: ['1.aaaaaaa1'], nieuwVeld: { a: 1 } })), h = handelingLees(ruw, P1).h;
  return gelijk(JSON.stringify(h), JSON.stringify({ a: 'zet', id: 'abc', v: 'prio', w: 'hoog', h: 5, p: P1 }));
});
controle('lezen: het id past niet in het patroon of begint met 0: de handeling vervalt (tabel B)', () => gelijk([lees(zet('0abc', 'prio', 'hoog', 5)), lees(nieuw('000', 'item', {}, 5)), lees(zet('ab', 'prio', 'hoog', 5)), lees(nieuw('ABC', 'item', {}, 5)), lees(zet(undefined, 'prio', 'hoog', 5)),
  lees(zet('abc.2026-12-19', 'prio', 'hoog', 5))].join(' | '), 'id | id | id | id | id | ok'));
controle('lezen `zet`: ongeldige veldnaam, `soort`, ongeldige waarde voor een bekend veld, geen tekst; een onbekend veld geldt (regel A7)', () => gelijk([lees(zet('abc', '9x', 'a', 5)), lees(zet('abc', 'soort', 'item', 5)), lees(zet('abc', 'prio', 'midden', 5)),
  lees(zet('abc', 'prio', 7, 5)), lees(zet('abc', 'prio', undefined, 5)), lees(zet('abc', 'onbekendVeld', 'iets', 5)), lees(zet('abc', 'prio', '', 5)), lees(zet('abc', 'constructor', 'x', 5))].join(' | '),
  'veldnaam | soort alleen bij nieuw | waarde | waarde | waarde | ok | ok | ok'));
controle('lezen `nieuw`: een onbekende soort vervalt als geheel; een ongeldig veld vervalt alleen zelf, de rest geldt (tabel B)', () => gelijk([lees(nieuw('abc', 'doos', { prio: 'hoog' }, 5)), lees(nieuw('abc', '', {}, 5)), lees(nieuw('abc', undefined, {}, 5)),
  lees(nieuw('abc', 'item', { prio: 'midden', fav: '1', '9x': 'a', datum: 7, soort: 'map' }, 5)), lees({ a: 'nieuw', id: 'abc', s: 'item', h: 5 }), lees({ a: 'nieuw', id: 'abc', s: 'item', v: 'x', h: 5 }), lees({ a: 'nieuw', id: 'abc', s: 'item', v: ['x'], h: 5 }), lees({ a: 'nieuw', id: 'abc', s: 'item', v: null, h: 5 }), lees({ a: 'nieuw', id: 'abc', s: 'item', v: 0, h: 5 }),
  lees({ a: 'nieuw', id: 'abc', s: 'item', v: {}, h: 5 })].join(' | '),
  'soort | soort | soort | ok zonder prio:waarde,9x:veldnaam,datum:waarde,soort:soort alleen als s | ok | velden | velden | velden | velden | ok'));
controle('lezen: een `nieuw` zonder ouderveld geldt (de ouder telt dan als onbekend, regel C3)', () => gelijk(lees(nieuw('abc', 'item', { prio: 'hoog' }, 5)), 'ok'));
controle('stap A2 nog niet gebouwd: tekstvelden, vinkvelden, het veld volgorde, noem, vink en volgorde worden geweigerd, niet als gewoon veld behandeld', () => gelijk([lees(zet('abc', 'volgorde', '000 1', 5)), lees(zet('abc', 'naam', 'Tekst', 5)), lees(zet('abc', 'notitie', 'x', 5)), lees(zet('abc', 'link.ab12', 'https://voorbeeld.nl/', 5)),
  lees(zet('abc', 'vink.0123abcd.1', '1', 5)), lees({ a: 'noem', id: 'abc', v: 'naam', vt: [], h: 5 }), lees({ a: 'vink', id: 'abc', k: [], h: 5 }), lees({ a: 'volgorde', o: '000', ids: [], h: 5 }),
  lees(nieuw('abc', 'item', { naam: 'Tekst', prio: 'hoog', 'vink.0123abcd.1': '1', volgorde: '000 1' }, 5))].map((x) => x.split(SYNC_NOG_NIET).join('A2')).join(' | '), 'A2 | A2 | A2 | A2 | A2 | A2 | A2 | A2 | ok zonder naam:A2,vink.0123abcd.1:A2,volgorde:A2'));
controle('een logbestand lezen: wat geldt (met de plek in het bestand), wat verviel (met plek, veld en reden), en de rommel geteld; rommel laat de rest gelden', () => {
  const r = handelingenLees([zet('abc', 'prio', 'hoog', 5), zet('0abc', 'prio', 'hoog', 6), nieuw('abd', 'item', { prio: 'x', fav: '1' }, 7), null, 'zet', zet('abd', 'prio', 'laag', 8)], P1);
  return gelijk(JSON.stringify([r.toepasbaar, r.hs.map((h) => h.a + h.h + '@' + h.i), r.vervallen, r.rommel]),
    JSON.stringify([true, ['zet5@0', 'nieuw7@2', 'zet8@5'], [{ i: 1, veld: '', reden: 'id' }, { i: 2, veld: 'prio', reden: 'waarde' }, { i: 3, veld: '', reden: 'geen handeling' }, { i: 4, veld: '', reden: 'geen handeling' }], 2]));
});
controle('een logbestand met een onbekende actie hoort bij een nieuwere versie: niet toepasbaar, en er komt geen enkele handeling terug (regel A7)', () => {
  const r = handelingenLees([zet('abc', 'prio', 'hoog', 5), { a: 'vernietig', id: 'abc', h: 8 }, nieuw('abd', 'item', {}, 9)], P1), r2 = handelingenLees([zet('abc', 'prio', 'hoog', 5), { a: 'noem', id: 'abc', v: 'naam', vt: [], h: 6 }], P1);
  const r3 = handelingenLees([zet('0abc', 'prio', 'hoog', 5), nieuw('abd', 'item', { prio: 'x' }, 6), { a: 'vernietig', id: 'abc', h: 8 }, null], P1);
  return gelijk(JSON.stringify([r.toepasbaar, r.hs.length, r.vervallen, r2.toepasbaar, r2.hs.length, r3.vervallen, r3.rommel]), JSON.stringify([false, 0, [{ i: 1, veld: '', reden: 'onbekende actie' }], true, 1,
    [{ i: 0, veld: '', reden: 'id' }, { i: 1, veld: 'prio', reden: 'waarde' }, { i: 2, veld: '', reden: 'onbekende actie' }, { i: 3, veld: '', reden: 'geen handeling' }], 1]));
});
controle('wat geen rij is, is geen logbestand: niet toepasbaar, zonder uitzondering', () => gelijk([null, undefined, 'tekst', 7, {}, { length: 2 }].map((x) => { const r = handelingenLees(x, P1); return r.toepasbaar + '/' + r.hs.length + '/' + r.vervallen[0].reden; }).join(), Array(6).fill('false/0/geen rij').join()));
controle('een leeg logbestand is toepasbaar en geeft niets', () => gelijk(JSON.stringify(handelingenLees([], P1)), JSON.stringify({ toepasbaar: true, hs: [], vervallen: [], rommel: 0 })));

/* == Toepassen (regel A1, A2, A4, A5, A7, A9, C2) == */
controle('een record is de som van zijn velden: elk veld draagt zijn waarde en de sleutel van de handeling die het zette (regel A2)', () => {
  const s = speel([nieuw('abc', 'item', { prio: 'hoog', lijst: 'x1y2z3' }, 5), zet('abc', 'datum', '2026-12-19', 7, P2)]);
  return gelijk(tekst(s), JSON.stringify([['abc', [['datum', '2026-12-19', 7, P2], ['lijst', 'x1y2z3', 5, P1], ['prio', 'hoog', 5, P1], ['soort', 'item', 5, P1]]]]));
});
controle('per veld wint de hoogste sleutel, ook als de lagere later binnenkomt (regel A4)', () => {
  const a = zet('abc', 'prio', 'hoog', 9, P1), b = zet('abc', 'prio', 'laag', 10, P1), c = zet('abc', 'prio', '', 10, P2);
  return gelijk([veld(speel([a, b]), 'abc', 'prio'), veld(speel([b, a]), 'abc', 'prio'), veld(speel([a, b, c]), 'abc', 'prio'), veld(speel([c, b, a]), 'abc', 'prio')].join(' '), 'laag|10|' + P1 + ' laag|10|' + P1 + ' |10|' + P2 + ' |10|' + P2);
});
controle('een leeggemaakt veld houdt zijn sleutel en blijft bewaard: een oudere waarde komt niet terug (regel A4)', () => {
  const s = speel([zet('abc', 'prio', '', 10), zet('abc', 'prio', 'hoog', 9)]);
  return gelijk(veld(s, 'abc', 'prio'), '|10|' + P1);
});
controle('verschillende velden van hetzelfde record: beide gelden (regel D2)', () => gelijk(tekst(speel([zet('abc', 'prio', 'hoog', 9, P1), zet('abc', 'datum', '2026', 8, P2)])), JSON.stringify([['abc', [['datum', '2026', 8, P2], ['prio', 'hoog', 9, P1]]]])));
controle('gelijke sleutel met een andere waarde (kan alleen door een fout): de hoogste waarde in codepunt-volgorde wint, in elke volgorde, en het geval wordt gemeld (regel A4)', () => {
  const a = gelezen([zet('abc', 'onbekendVeld', '\u{1F600}', 5), zet('abc', 'onbekendVeld', '\uFFFF', 5), zet('abc', 'onbekendVeld', 'z', 5)]);
  const u1 = afspelen(new Map(), a), u2 = afspelen(new Map(), a.slice().reverse()), u3 = afspelen(new Map(), [a[0], a[0]]), w = (u) => veld(u.laag, 'abc', 'onbekendVeld');
  return gelijk([w(u1) === '\u{1F600}|5|' + P1, w(u2) === '\u{1F600}|5|' + P1, u1.gelijkeSleutels > 0, u2.gelijkeSleutels > 0, u3.gelijkeSleutels].join(), 'true,true,true,true,0');
});
controle('soort komt alleen uit een `nieuw`; bij twee `nieuw`s houdt soort de laagste sleutel, de andere velden de hoogste (regel C2)', () => {
  const a = nieuw('abc', 'item', { prio: 'hoog' }, 5, P2), b = nieuw('abc', 'lijst', { prio: 'laag' }, 9, P1), c = nieuw('abc', 'map', {}, 5, P1);
  const s1 = speel([a, b]), s2 = speel([b, a]), s3 = speel([b, a, c]), s4 = speel([c, a, b]);
  return gelijk([veld(s1, 'abc', 'soort'), veld(s2, 'abc', 'soort'), veld(s1, 'abc', 'prio'), veld(s2, 'abc', 'prio'), veld(s3, 'abc', 'soort'), veld(s4, 'abc', 'soort')].join(' '),
    ['item|5|' + P2, 'item|5|' + P2, 'laag|9|' + P1, 'laag|9|' + P1, 'map|5|' + P1, 'map|5|' + P1].join(' '));
});
controle('een `zet` op een record dat nog niet bestaat: een onvolledig record, dat bewaard blijft; een latere `nieuw` maakt het volledig (regel C2)', () => {
  const s1 = speel([zet('abc', 'prio', 'hoog', 9)]), s2 = speel([nieuw('abc', 'item', { prio: 'laag' }, 5)], P1, s1);
  return gelijk([s1.has('abc'), isVolledig(s1.get('abc')), isVolledig(s2.get('abc')), veld(s2, 'abc', 'prio'), isVolledig(undefined), isVolledig(null)].join(), 'true,false,true,hoog|9|' + P1 + ',false,false');
});
controle('niets wordt weggegooid omdat het onbekend is: een onbekend veld, en een bekend veld dat niet bij de soort hoort, worden bewaard met hun sleutel (regel A7)', () => {
  const s = speel([nieuw('abc', 'context', { datum: '2026-12-19', onbekendVeld: 'iets', fav: '1' }, 5), zet('abc', 'nogOnbekender', 'x', 6)]);
  return gelijk([veld(s, 'abc', 'datum'), veld(s, 'abc', 'onbekendVeld'), veld(s, 'abc', 'fav'), veld(s, 'abc', 'nogOnbekender')].join(' '), ['2026-12-19|5|' + P1, 'iets|5|' + P1, '1|5|' + P1, 'x|6|' + P1].join(' '));
});
controle('een veld lezen van een record dat niet bestaat: een lege waarde, geen sleutel, geen namen, zonder uitzondering; een ontbrekend veld geeft een lege tekst', () => {
  const r = regelToe(null, gelezen([nieuw('abc', 'item', { prio: 'hoog', datum: '2026', aard: 'actie' }, 5)])[0]);
  return gelijk(JSON.stringify([veldWaarde(undefined, 'prio'), veldWaarde(null, 'prio'), veldSleutel(undefined, 'prio'), veldSleutel(null, 'prio'), veldNamen(undefined), veldNamen(null), veldWaarde(r, 'bestaatniet'), veldSleutel(r, 'bestaatniet'), veldWaarde(r, 'prio'), veldSleutel(r, 'prio'),
    veldNamen(r), isVolledig(r), recordVan(new Map(), undefined, 'abc') === undefined, tekst(metLaag(new Map([['abc', r]]), undefined)) === tekst(new Map([['abc', r]]))]), JSON.stringify(['', '', null, null, [], [], '', null, 'hoog', [5, P1], ['aard', 'datum', 'prio', 'soort'], true, true, true]));
});
controle('de namen van de velden komen in een vaste volgorde, niet in die van binnenkomst', () => {
  const a = gelezen([zet('abc', 'prio', 'hoog', 5), zet('abc', 'datum', '2026', 5), zet('abc', 'aard', 'actie', 5)]);
  return gelijk([veldNamen(pas(new Map(), a).get('abc')).join(), veldNamen(pas(new Map(), a.slice().reverse()).get('abc')).join()].join(' '), 'aard,datum,prio aard,datum,prio');
});
controle('een letterlijk herhaalde `nieuw` of `zet` is geen "gelijke sleutel met een andere waarde": de bewaking telt hem niet', () => {
  const hs = gelezen([nieuw('abc', 'item', { prio: 'hoog' }, 5), zet('abc', 'datum', '2026', 6)]);
  return gelijk([afspelen(new Map(), hs.concat(hs)).gelijkeSleutels, afspelen(pas(new Map(), hs), hs).gelijkeSleutels, afspelen(new Map(), hs.concat(gelezen([nieuw('abc', 'lijst', {}, 5)]))).gelijkeSleutels].join(), '0,0,1');
});
controle('een veld dat constructor, toString of hasOwnProperty heet, is een gewoon veld (velden is een Map)', () => {
  const s = speel([zet('abc', 'constructor', 'c', 5), zet('abc', 'toString', 't', 6), nieuw('abd', 'item', { hasOwnProperty: 'h', valueOf: 'v' }, 7), zet('abc', 'constructor', 'b', 4)]);
  return gelijk([veld(s, 'abc', 'constructor'), veld(s, 'abc', 'toString'), veld(s, 'abd', 'hasOwnProperty'), veld(s, 'abd', 'valueOf'), veld(s, 'abd', 'constructor'), Object.prototype.toString.call(s.get('abc').velden)].join(' '),
    ['c|5|' + P1, 't|6|' + P1, 'h|7|' + P1, 'v|7|' + P1, '(geen)', '[object Map]'].join(' '));
});
controle('toepassen wijzigt nooit wat het kreeg: een nieuw record met het id van de handeling, of hetzelfde record als er niets verandert (regel A9)', () => {
  const [a, b, c] = gelezen([nieuw('abc', 'item', { prio: 'hoog' }, 5), zet('abc', 'prio', 'laag', 4), zet('abc', 'prio', 'laag', 6)]).map(bevries);
  const r1 = bevries(regelToe(undefined, a)), een = (r) => tekst(new Map([[r.id, r]])), voor = een(r1), r2 = regelToe(r1, b), r3 = regelToe(r1, a), r4 = regelToe(r1, c), r5 = regelToe(null, bevries(gelezen([zet('kk9', 'prio', 'hoog', 5)])[0]));
  return gelijk([r1.id, r2 === r1, r3 === r1, r4 !== r1, een(r1) === voor, veld(new Map([['abc', r4]]), 'abc', 'prio'), r4.id, r4.velden !== r1.velden, r5.id, Object.keys(r4).sort().join('+'), veldNamen(r1).sort().join('+')].join(),
    'abc,true,true,true,true,laag|6|' + P1 + ',abc,true,kk9,id+velden,prio+soort');
});
controle('afspelen laat de stand met rust en geeft een laag met alleen wat veranderde, plus de ids die veranderden; een ongewijzigd record staat niet in de laag', () => {
  const s0 = bevries(speel([nieuw('abc', 'item', { prio: 'hoog' }, 5), nieuw('abd', 'item', {}, 5), nieuw('kk9', 'item', {}, 5)])), voor = tekst(s0);
  const u = afspelen(s0, bevries(gelezen([zet('abc', 'prio', 'laag', 6), zet('abd', 'prio', 'laag', 1), nieuw('abd', 'item', {}, 5), zet('x1y2z3', 'fav', '1', 7)])));
  const n = metLaag(s0, u.laag);
  return gelijk([tekst(s0) === voor, [...u.laag.keys()].sort().join(), u.gewijzigd.slice().sort().join(), n !== s0, n.get('kk9') === s0.get('kk9'), n.get('abc') !== s0.get('abc'), veld(n, 'abc', 'prio'), veld(n, 'abd', 'prio'), n.size, s0.size,
    recordVan(s0, u.laag, 'abc') === u.laag.get('abc'), recordVan(s0, u.laag, 'kk9') === s0.get('kk9'), recordVan(s0, null, 'abc') === s0.get('abc'), recordVan(s0, u.laag, 'bestaatniet')].join(),
    'true,abc,abd,x1y2z3,abc,abd,x1y2z3,true,true,true,laag|6|' + P1 + ',laag|1|' + P1 + ',4,3,true,true,true,');
});
/* De laag hoort bij precies één stand (besluit review 12). */
controle('de valkuil: een oude laag boven een nieuwe stand verbergt wat een ander profiel wijzigde; laagVan bouwt de laag opnieuw op en dan staan beide wijzigingen er', () => {
  const s0 = speel([nieuw('abc', 'item', { prio: 'hoog' }, 5)]), wachtend = gelezen([zet('abc', 'datum', '2026', 10)]), oudeLaag = laagVan(s0, wachtend);
  const s1 = standBijwerken(new Map(s0), afspelen(s0, gelezen([zet('abc', 'prio', 'laag', 8)], P2)).laag), nieuweLaag = laagVan(s1, wachtend);
  return gelijk([veld(oudeLaag, 'abc', 'prio'), veld(new Map([['abc', recordVan(s1, oudeLaag, 'abc')]]), 'abc', 'prio'), veld(nieuweLaag, 'abc', 'prio'), veld(nieuweLaag, 'abc', 'datum'), veld(s1, 'abc', 'datum'), nieuweLaag !== oudeLaag].join(' '),
    ['hoog|5|' + P1, 'hoog|5|' + P1, 'laag|8|' + P2, '2026|10|' + P1, '(geen)', 'true'].join(' '));
});
controle('een wachtende handeling krijgt bij het samenstellen een andere sleutel: de laag opnieuw opbouwen geeft de nieuwe sleutel; erbij toepassen op de oude laag laat de oude staan', () => {
  const s0 = speel([nieuw('abc', 'item', {}, 5)]), voorlopig = gelezen([zet('abc', 'datum', '2026', 10), zet('abd', 'prio', 'hoog', 10)]), definitief = gelezen([zet('abc', 'datum', '2026', 7), zet('abd', 'prio', 'hoog', 7)]);
  const oud = laagVan(s0, voorlopig), fout = afspelen(s0, definitief, oud).laag, goedL = laagVan(s0, definitief);
  return gelijk([veld(fout, 'abc', 'datum'), veld(goedL, 'abc', 'datum'), veld(goedL, 'abd', 'prio'), [...goedL.keys()].sort().join(), tekst(metLaag(s0, goedL)) === tekst(pas(s0, definitief))].join(' '), ['2026|10|' + P1, '2026|7|' + P1, 'hoog|7|' + P1, 'abc,abd', 'true'].join(' '));
});
controle('laagVan is afspelen op een lege laag: een nieuwe Map met alleen wat afwijkt; zonder wachtende handelingen een lege laag; de stand blijft zoals hij was', () => {
  const s0 = bevries(speel([nieuw('abc', 'item', { prio: 'hoog' }, 5), nieuw('abd', 'item', {}, 5)])), voor = tekst(s0), l = laagVan(s0, gelezen([zet('abc', 'prio', 'laag', 9), zet('abd', 'soort', 'x', 9)])), leeg = laagVan(s0, []);
  return gelijk([tekst(s0) === voor, [...l.keys()].join(), leeg.size, Object.prototype.toString.call(leeg)].join(), 'true,abc,0,[object Map]');
});
controle('standBijwerken werkt de stand op zijn plek bij (dezelfde Map terug, geen kopie) en laat de records die niet in de laag staan dezelfde objecten', () => {
  const s = speel([nieuw('abc', 'item', { prio: 'hoog' }, 5), nieuw('abd', 'item', {}, 5)]), abd = s.get('abd'), abc = s.get('abc'), u = afspelen(s, gelezen([zet('abc', 'prio', 'laag', 9), zet('kk9', 'fav', '1', 9)]));
  const terug = standBijwerken(s, u.laag);
  return gelijk([terug === s, s.get('abd') === abd, s.get('abc') !== abc, s.get('abc') === u.laag.get('abc'), veld(s, 'abc', 'prio'), s.size, veldWaarde(abc, 'prio')].join(), 'true,true,true,true,laag|9|' + P1 + ',3,hoog');
});
controle('een vreemd logbestand, de wachtrij en nieuwe eigen wijzigingen in elke volgorde van binnenkomst: de zichtbare stand is die van alles in één keer (de laag telkens opnieuw opgebouwd): 150 runs', () => {
  for (let i = 0; i < 150; i++) {
    const r = toeval(ZAAD + 4700 + i), alles = handelingenLees(gen(r, 90), P1).hs, stand = new Map(); let wachtend = [], laag = new Map();
    for (let k = 0; k < alles.length;) {
      const n = 1 + r.tot(6), stuk = alles.slice(k, k + n); k += n;
      const keuze = r.tot(3);
      if (keuze === 0) { standBijwerken(stand, afspelen(stand, stuk).laag); laag = laagVan(stand, wachtend); } // een vreemd logbestand: de stand verandert, de laag opnieuw
      else if (keuze === 1) { wachtend = wachtend.concat(stuk); laag = afspelen(stand, stuk, laag).laag; } // een eigen wijziging: erbij op de laag van dezelfde stand
      else { wachtend = wachtend.concat(stuk); standBijwerken(stand, afspelen(stand, wachtend).laag); wachtend = []; laag = laagVan(stand, wachtend); } // verstuurd: de wachtrij gaat de stand in
      const gezien = handelingenLees([], P1) && tekst(metLaag(stand, laag)), hoort = tekst(pas(new Map(), alles.slice(0, k)));
      if (gezien !== hoort) return 'ZAAD=' + (ZAAD + 4700 + i) + ' na ' + k + ' handelingen (stap ' + keuze + ')';
      for (const id of laag.keys()) if (tekst(new Map([[id, recordVan(stand, laag, id)]])) !== tekst(new Map([[id, metLaag(stand, laag).get(id)]]))) return 'ZAAD=' + (ZAAD + 4700 + i) + ': recordVan wijkt af voor ' + id;
    }
  }
  return true;
});
controle('een record met veel velden wordt per ronde hooguit één keer gekopieerd, hoe vaak het ook gewijzigd wordt (geteld, niet geklokt); regelToe kopieert elke keer', () => {
  const v = {}; for (let i = 0; i < 300; i++) v['veld' + i] = 'a';
  const basis = speel([nieuw('abc', 'item', v, 5), nieuw('abd', 'item', v, 5)]), zetjes = gelezen(Array.from({ length: 400 }, (_, i) => zet(i % 2 ? 'abc' : 'abd', 'veld' + (i % 300), 'b', 10 + i)));
  K.kopieTel.groot = 0; afspelen(basis, zetjes); const eenRonde = K.kopieTel.groot;
  K.kopieTel.groot = 0; const l1 = afspelen(basis, zetjes.slice(0, 200)).laag; afspelen(basis, zetjes.slice(200), l1); const tweeRondes = K.kopieTel.groot;
  K.kopieTel.groot = 0; afspelen(basis, zetjes.slice(0, 1).concat(zetjes.slice(0, 1))); const zonderWijziging = K.kopieTel.groot;
  const na = pas(basis, zetjes); K.kopieTel.groot = 0; afspelen(na, zetjes); const nietsNieuws = K.kopieTel.groot;
  K.kopieTel.groot = 0; let r = basis.get('abc'); for (const h of zetjes.filter((h) => h.id === 'abc').slice(0, 10)) r = regelToe(r, h); const los = K.kopieTel.groot;
  return gelijk([eenRonde, tweeRondes, zonderWijziging, nietsNieuws, los].join(), '2,4,1,0,10');
});
controle('elk record in de laag draagt het id waaronder het staat, ook als het in dezelfde ronde vaker gewijzigd is', () => {
  const u = afspelen(new Map(), gelezen([zet('abc', 'prio', 'hoog', 5), zet('abd', 'fav', '1', 5), nieuw('abc', 'item', { datum: '2026' }, 6), zet('abc', 'prio', 'laag', 7), zet('abd', 'fav', '', 8)]));
  return gelijk([...u.laag].map(([id, r]) => id + '=' + r.id + ':' + veldNamen(r).sort().join('+')).sort().join(' '), 'abc=abc:datum+prio+soort abd=abd:fav');
});
controle('een laag erboven (de eigen wachtende handelingen, regel A9): de ronde leest door de laag heen, geeft een nieuwe laag en laat stand en oude laag met rust', () => {
  const s0 = bevries(speel([nieuw('abc', 'item', { prio: 'hoog' }, 5), nieuw('abd', 'item', { prio: 'hoog' }, 5)]));
  const l1 = bevries(afspelen(s0, gelezen([zet('abc', 'prio', 'laag', 9), zet('kk9', 'fav', '1', 9)])).laag), voor = tekst(l1);
  const u = afspelen(s0, bevries(gelezen([zet('abc', 'prio', '', 8), zet('abc', 'datum', '2026', 8), zet('abd', 'prio', 'laag', 8)])), l1);
  return gelijk([tekst(l1) === voor, u.laag !== l1, [...u.laag.keys()].sort().join(), u.gewijzigd.slice().sort().join(), veld(u.laag, 'abc', 'prio'), veld(u.laag, 'abc', 'datum'), veld(u.laag, 'abd', 'prio'), u.laag.get('kk9') === l1.get('kk9'),
    tekst(metLaag(s0, u.laag)) === tekst(speel([nieuw('abc', 'item', { prio: 'hoog' }, 5), nieuw('abd', 'item', { prio: 'hoog' }, 5), zet('abc', 'prio', 'laag', 9), zet('kk9', 'fav', '1', 9), zet('abc', 'prio', '', 8), zet('abc', 'datum', '2026', 8), zet('abd', 'prio', 'laag', 8)]))].join(),
    'true,true,abc,abd,kk9,abc,abd,laag|9|' + P1 + ',2026|8|' + P1 + ',laag|8|' + P1 + ',true,true');
});
controle('een letterlijk herhaalde handeling in een logbestand van een ander profiel (met zijn eigen p) verandert niets (regel A8)', () => {
  const s1 = speel([nieuw('abc', 'item', { prio: 'hoog' }, 5), zet('abc', 'prio', 'laag', 6)], P1);
  const s2 = speel([Object.assign(zet('abc', 'prio', 'laag', 6), { p: P1 }), Object.assign(nieuw('abc', 'item', { prio: 'hoog' }, 5), { p: P1 })], P2, s1);
  return gelijk(tekst(s2), tekst(s1));
});
controle('wat vervalt, verandert niets aan de stand (regel A6)', () => {
  const basis = [nieuw('abc', 'item', { prio: 'hoog' }, 5)], s1 = speel(basis);
  const s2 = speel(basis.concat([zet('abc', 'prio', 'midden', 9), zet('abc', 'soort', 'map', 9), zet('0abc', 'prio', 'laag', 9), nieuw('abd', 'doos', { prio: 'laag' }, 9), zet('abc', '9x', 'a', 9), zet('abc', 'prio', 'laag', 9, 'FOUT')]));
  return gelijk(tekst(s2), tekst(s1));
});

/* == Eigenschapstests (regel A1, A5; hoofdstuk J) == */
controle('de generator maakt geldige en ongeldige handelingen, met gelijke sleutels en een andere waarde, grote stempels en ids met meer periodes', () => {
  const ruw = gen(toeval(ZAAD), 3000), r = handelingenLees(ruw, P1), redenen = new Set(r.vervallen.map((x) => x.reden)), u = afspelen(new Map(), r.hs), ids = new Set(r.hs.map((h) => h.id)), hlcs = new Set(r.hs.map((h) => h.h));
  const metO = handelingenLees(gen(toeval(ZAAD), 3000, true), P1);
  return (r.toepasbaar && r.hs.length > 900 && r.vervallen.length > 600 && r.rommel > 5 && ['id', 'sleutel', 'waarde', 'veldnaam', 'soort', 'geen handeling', SYNC_NOG_NIET, 'soort alleen bij nieuw', 'soort alleen als s'].every((x) => redenen.has(x)) && u.gelijkeSleutels > 20
    && ids.has('kk9.2026.2027-01.2028-K2') && ids.has('abc.2026-12-19.2027-W01') && hlcs.has(SYNC_HLC_MAX) && hlcs.has(2147483648) && hlcs.has(1797673456790) && !hlcs.has(SYNC_HLC_MAX + 1) && !metO.toepasbaar && metO.hs.length === 0)
    || JSON.stringify([r.toepasbaar, r.hs.length, r.vervallen.length, r.rommel, [...redenen], u.gelijkeSleutels, [...ids], [...hlcs].filter((h) => h > 2000), metO.toepasbaar]);
});
controle('het orakel (de stand rechtstreeks uit de regels) geeft hetzelfde als afspelen: 300 runs van 80 handelingen', () => {
  for (let i = 0; i < 300; i++) {
    const hs = handelingenLees(gen(toeval(ZAAD + i), 80), P1).hs, a = tekst(pas(new Map(), hs)), b = orakel(hs);
    if (a !== b) return 'ZAAD=' + (ZAAD + i) + ': afspelen ' + a.slice(0, 200) + ' / orakel ' + b.slice(0, 200);
  }
  return true;
});
controle('elke volgorde van toepassen geeft dezelfde stand: alle 120 volgordes van 5 handelingen, 60 runs', () => {
  const perm = (rij) => (rij.length < 2 ? [rij] : rij.flatMap((x, i) => perm(rij.slice(0, i).concat(rij.slice(i + 1))).map((p) => [x].concat(p))));
  for (let i = 0; i < 60; i++) {
    const r = toeval(ZAAD + 1000 + i); let hs = [];
    while (hs.length < 5) hs = hs.concat(handelingenLees(gen(r, 5), P1).hs).slice(0, 5);
    const eerste = tekst(pas(new Map(), hs));
    for (const p of perm(hs)) if (tekst(pas(new Map(), p)) !== eerste) return 'ZAAD=' + (ZAAD + 1000 + i) + ': ' + JSON.stringify(p).slice(0, 300);
  }
  return true;
});
controle('elke volgorde geeft dezelfde stand: 500 schuddingen van 60 handelingen, 4 runs', () => {
  for (let i = 0; i < 4; i++) {
    const r = toeval(ZAAD + 2000 + i), hs = handelingenLees(gen(r, 110), P1).hs.slice(0, 60), eerste = tekst(pas(new Map(), hs));
    for (let k = 0; k < 500; k++) if (tekst(pas(new Map(), r.schud(hs))) !== eerste) return 'ZAAD=' + (ZAAD + 2000 + i) + ', schudding ' + k;
  }
  return true;
});
controle('twee keer toepassen geeft hetzelfde als één keer (ook dubbel in dezelfde rij), en de tweede keer blijft elk record hetzelfde object: 200 runs', () => {
  for (let i = 0; i < 200; i++) {
    const hs = handelingenLees(gen(toeval(ZAAD + 3000 + i), 60), P1).hs, een = pas(new Map(), hs), twee = pas(een, hs), dubbel = pas(new Map(), hs.concat(hs));
    if (tekst(twee) !== tekst(een) || tekst(dubbel) !== tekst(een)) return 'ZAAD=' + (ZAAD + 3000 + i);
    for (const [id, rec] of een) if (twee.get(id) !== rec) return 'ZAAD=' + (ZAAD + 3000 + i) + ': record ' + id + ' is opnieuw gemaakt';
    for (const [id, rec] of een) if (rec.id !== id) return 'ZAAD=' + (ZAAD + 3000 + i) + ': record onder ' + id + ' heet ' + rec.id;
    const na = afspelen(een, hs); if (na.laag.size || na.gewijzigd.length) return 'ZAAD=' + (ZAAD + 3000 + i) + ': de tweede keer meldt wijzigingen: ' + na.gewijzigd.join();
  }
  return true;
});
controle('elke snede geeft dezelfde stand als alles in één keer, ook als het tweede deel eerst komt: 200 runs', () => {
  for (let i = 0; i < 200; i++) {
    const r = toeval(ZAAD + 4000 + i), hs = handelingenLees(gen(r, 70), P1).hs, k = r.tot(hs.length + 1), alles = tekst(pas(new Map(), hs));
    const a = hs.slice(0, k), b = hs.slice(k);
    if (tekst(pas(pas(new Map(), a), b)) !== alles || tekst(pas(pas(new Map(), b), a)) !== alles) return 'ZAAD=' + (ZAAD + 4000 + i) + ', snede ' + k;
  }
  return true;
});
controle('in rondes met een laag erboven komt dezelfde stand uit als alles in één keer, en gewijzigd noemt precies de records die die ronde anders werden: 200 runs', () => {
  for (let i = 0; i < 200; i++) {
    const r = toeval(ZAAD + 4500 + i), hs = handelingenLees(gen(r, 90), P1).hs, k = r.tot(hs.length + 1), m = k + r.tot(hs.length - k + 1), basis = pas(new Map(), hs.slice(0, k));
    const u1 = afspelen(basis, hs.slice(k, m)), u2 = afspelen(basis, hs.slice(m), u1.laag), zaad = 'ZAAD=' + (ZAAD + 4500 + i);
    if (tekst(metLaag(basis, u2.laag)) !== tekst(pas(new Map(), hs))) return zaad + ', snedes ' + k + ' en ' + m;
    const voor = metLaag(basis, u1.laag), na = metLaag(basis, u2.laag), anders = [...na.keys()].filter((id) => !voor.has(id) || tekst(new Map([[id, voor.get(id)]])) !== tekst(new Map([[id, na.get(id)]]))).sort().join();
    if (u2.gewijzigd.slice().sort().join() !== anders) return zaad + ': gewijzigd ' + u2.gewijzigd.join() + ' / echt anders ' + anders;
    for (const [id, rec] of u2.laag) if (rec.id !== id) return zaad + ': record onder ' + id + ' heet ' + rec.id;
  }
  return true;
});
controle('geen record verdwijnt en geen veld verdwijnt, in geen enkele run; een sleutel van een veld wordt nooit lager (bij soort nooit hoger): 200 runs', () => {
  for (let i = 0; i < 200; i++) {
    const r = toeval(ZAAD + 5000 + i), hs = handelingenLees(gen(r, 80), P1).hs; let s = new Map(), velden = 0;
    for (let k = 0; k < hs.length; k += 8) {
      const n = pas(s, hs.slice(k, k + 8));
      for (const [id, rec] of s) {
        if (!n.has(id)) return 'ZAAD=' + (ZAAD + 5000 + i) + ': record ' + id + ' verdween';
        for (const v of veldNamen(rec)) {
          const o = veldSleutel(rec, v), w = veldSleutel(n.get(id), v);
          if (!w) return 'ZAAD=' + (ZAAD + 5000 + i) + ': veld ' + v + ' van ' + id + ' verdween';
          if (v === 'soort' ? sleutelHoger(w, o) : sleutelHoger(o, w)) return 'ZAAD=' + (ZAAD + 5000 + i) + ': de sleutel van ' + v + ' ging de verkeerde kant op';
        }
        velden += veldNamen(rec).length;
      }
      s = n;
    }
    if (velden < 20) return 'ZAAD=' + (ZAAD + 5000 + i) + ': er zijn te weinig velden bekeken (' + velden + ')';
  }
  return true;
});
controle('toepassen op bevroren invoer gooit geen fout en wijzigt niets (regel A9): 100 runs', () => {
  for (let i = 0; i < 100; i++) {
    const r = toeval(ZAAD + 6000 + i), hs = bevries(handelingenLees(gen(r, 60), P1).hs), s1 = bevries(pas(new Map(), hs.slice(0, 30))), voor = tekst(s1);
    const l1 = bevries(afspelen(s1, hs.slice(30, 45)).laag), lvoor = tekst(l1);
    afspelen(s1, hs.slice(30)); afspelen(s1, hs); afspelen(s1, hs.slice(45), l1); afspelen(s1, hs, l1);
    if (tekst(s1) !== voor || tekst(l1) !== lvoor) return 'ZAAD=' + (ZAAD + 6000 + i);
  }
  return true;
});
controle('lezen wijzigt de ruwe handelingen niet en neemt niets over wat niet gelezen is: 50 runs', () => {
  for (let i = 0; i < 50; i++) {
    const ruw = bevries(gen(toeval(ZAAD + 7000 + i), 60).map((h) => Object.assign({ extra: 'x' }, h))), voor = JSON.stringify(ruw), r = handelingenLees(ruw, P1);
    if (JSON.stringify(ruw) !== voor || r.hs.some((h) => 'extra' in h)) return 'ZAAD=' + (ZAAD + 7000 + i);
  }
  return true;
});

/* == Een ander apparaat == */
/* Geldigheid moet op elk apparaat gelijk uitvallen. De vingerafdruk hieronder vat samen wat geldig is en wat niet,
   voor alle waarden van de veldtabel, voor elke dag, week en maand van een reeks jaren, en voor de stand na een run
   met willekeurige handelingen. Dit bestand draait zichzelf nog eens onder andere tijdzones (ook één waar ooit een dag
   is overgeslagen) en vergelijkt de uitkomst. */
function vingerafdruk() {
  const delen = [], twee = (n) => String(n).padStart(2, '0');
  for (const [v, ja, nee] of VELDTABEL) delen.push(v + ':' + ja.concat(nee).map((w) => (waardeGeldig(v, w) ? 1 : 0)).join(''));
  for (const j of [1844, 1900, 1993, 1994, 2000, 2011, 2024, 2026, 2100]) {
    let t = '';
    for (let m = 0; m <= 13; m++) for (let d = 0; d <= 32; d++) t += periodeVorm(j + '-' + twee(m) + '-' + twee(d)) ? 1 : 0;
    for (let w = 0; w <= 54; w++) t += periodeVorm(j + '-W' + twee(w)) ? 1 : 0;
    delen.push(j + ':' + t + ':' + (idGeldig('abc.' + j + '-12-30') ? 1 : 0) + (waardeGeldig('klaar', j + '-12-30T23:59') ? 1 : 0) + (waardeGeldig('uitgesteld', j + '-12-31') ? 1 : 0));
  }
  delen.push(tekst(pas(new Map(), handelingenLees(gen(toeval(4242), 400), P1).hs)));
  let h = 2166136261; const alles = delen.join('|');
  for (let i = 0; i < alles.length; i++) { h ^= alles.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return alles.length + '-' + h.toString(16);
}
if (process.env.VINGERAFDRUK === '1') { console.log(vingerafdruk()); process.exit(0); }
controle('geldigheid valt in elke tijdzone gelijk uit: dezelfde vingerafdruk onder Pacific/Apia, Pacific/Kiritimati, Asia/Manila, America/New_York en UTC', () => {
  const hier = vingerafdruk(), mis = [];
  for (const tz of ['Pacific/Apia', 'Pacific/Kiritimati', 'Asia/Manila', 'America/New_York', 'UTC']) {
    const r = require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { TZ: tz, VINGERAFDRUK: '1' }), encoding: 'utf8' });
    const uit = r.stdout.trim().split('\n').pop();
    if (uit !== hier) mis.push(tz + ': ' + (uit || r.stderr.slice(0, 120)));
  }
  return gelijk(mis.join('; '), '');
});
controle('de vingerafdruk ziet een verschil: een dag die in één tijdzone ooit is overgeslagen (30 december 2011) telt mee', () => gelijk([periodeVorm('2011-12-30'), idGeldig('abc.2011-12-30'), waardeGeldig('datum', '1994-12-31'), waardeGeldig('uitgesteld', '1993-08-21')].join(), 'dag,true,true,true'));

/* == Prestatie == */
const beste = (n, f) => { let b = Infinity; for (let i = 0; i < n; i++) { const t0 = process.hrtime.bigint(); f(); b = Math.min(b, Number(process.hrtime.bigint() - t0) / 1e6); } return b; };
const NORM = process.env.MUTATIE !== '1';
controle('prestatienorm 1: 50.000 handelingen toepassen op een lege stand binnen 250 ms (beste van vijf); het lezen erbij binnen 250 ms', () => {
  const r = toeval(ZAAD + 9000), ids = Array.from({ length: 5000 }, (_, i) => 'id' + (i + 10000).toString(36)), ruw = [];
  for (const id of ids) ruw.push(nieuw(id, 'item', { lijst: 'x1y2z3', prio: 'hoog', datum: '2026-12-19', gemaakt: '2026-12-19T10:00' }, 1000 + ruw.length));
  const VS = [['prio', ['hoog', 'laag', '']], ['datum', ['2026-12-19', '2026-W51', '']], ['klaar', ['2026-12-19T10:00', '']], ['vast', ['1', '']], ['lijst', ['x1y2z3', 'abc']], ['uitgesteld', ['1', '']]];
  while (ruw.length < 50000) { const [v, ws] = r.uit(VS); ruw.push(zet(r.uit(ids), v, r.uit(ws), 1000 + r.tot(200000), r.uit([P1, P2, P3]))); }
  const hs = handelingenLees(ruw, P1).hs, tLees = beste(5, () => handelingenLees(ruw, P1)), tPas = beste(5, () => afspelen(new Map(), hs));
  if (process.env.METING) console.log('      meting 1: lezen ' + tLees.toFixed(1) + ' ms, toepassen ' + tPas.toFixed(1) + ' ms voor ' + hs.length + ' handelingen');
  return (hs.length === 50000 && (!NORM || (tPas <= 250 && tLees <= 250))) || 'toepassen ' + tPas.toFixed(1) + ' ms, lezen ' + tLees.toFixed(1) + ' ms, ' + hs.length + ' handelingen';
});
controle('prestatienorm 2: 50.000 handelingen op 300 records met elk 500 velden: in één ronde binnen 250 ms, in 100 rondes met een laag binnen 2 s, 500 losse rondes binnen 50 ms', () => {
  const r = toeval(ZAAD + 9100), ids = Array.from({ length: 300 }, (_, i) => 'rec' + (i + 100)), vn = Array.from({ length: 500 }, (_, i) => 'veld' + i), ruw = [];
  for (const id of ids) { const v = {}; for (const n of vn) v[n] = 'a'; ruw.push(nieuw(id, 'item', v, 1000 + ruw.length)); }
  const basis = pas(new Map(), gelezen(ruw)), zetjes = [];
  while (zetjes.length < 50000) zetjes.push(zet(r.uit(ids), r.uit(vn), r.uit(['a', 'b', '']), 5000 + zetjes.length, r.uit([P1, P2, P3])));
  const hs = gelezen(zetjes), een = beste(3, () => afspelen(basis, hs));
  const rondes = beste(3, () => { let laag = new Map(); for (let k = 0; k < 100; k++) laag = afspelen(basis, hs.slice(k * 500, k * 500 + 500), laag).laag; });
  const klein = beste(5, () => { for (let k = 0; k < 500; k++) afspelen(basis, hs.slice(k, k + 1)); });
  if (process.env.METING) console.log('      meting 2: één ronde ' + een.toFixed(1) + ' ms, 100 rondes met een laag ' + rondes.toFixed(1) + ' ms, 500 losse rondes van één handeling ' + klein.toFixed(1) + ' ms');
  return (veldNamen(basis.get('rec100')).length === 501 && (!NORM || (een <= 250 && rondes <= 2000 && klein <= 50))) || 'één ronde ' + een.toFixed(1) + ' ms, 100 rondes ' + rondes.toFixed(1) + ' ms, 500 losse rondes ' + klein.toFixed(1) + ' ms';
});
controle('prestatienorm 3, het echte patroon: 500 rondes van één handeling op een stand van 50.000 records, met het bijwerken van de stand en het opnieuw opbouwen van een laag van 20 wachtende handelingen, binnen 100 ms', () => {
  const ruw = []; for (let i = 0; i < 50000; i++) ruw.push(nieuw('id' + (i + 100000).toString(36), 'item', { prio: 'hoog', lijst: 'x1y2z3' }, 1000 + i));
  const hs = gelezen(Array.from({ length: 500 }, (_, i) => zet('id' + (i * 97 + 100000).toString(36), 'prio', i % 2 ? 'laag' : '', 900000 + i, P2)));
  const wachtend = gelezen(Array.from({ length: 20 }, (_, i) => zet('id' + (i * 97 + 100000).toString(36), 'datum', '2026', 800000 + i)));
  let stand = null; const zet0 = () => { stand = pas(new Map(), gelezen(ruw)); };
  let t = Infinity;
  for (let k = 0; k < 3; k++) { zet0(); const t0 = process.hrtime.bigint(); let laag = laagVan(stand, wachtend); for (const h of hs) { standBijwerken(stand, afspelen(stand, [h]).laag); laag = laagVan(stand, wachtend); } t = Math.min(t, Number(process.hrtime.bigint() - t0) / 1e6); if (laag.size !== 20) return 'laag ' + laag.size; }
  if (process.env.METING) console.log('      meting 3: 500 rondes met bijwerken en een laag van 20 op 50.000 records ' + t.toFixed(1) + ' ms');
  return (stand.size === 50000 && veld(stand, 'id' + (97 + 100000).toString(36), 'prio') === 'laag|900001|' + P2 && (!NORM || t <= 100)) || t.toFixed(1) + ' ms';
});
controle('een ronde kost niets dat meegroeit met de stand: één handeling op 50.000 records duurt hooguit 1 ms (gemiddeld over 200 rondes)', () => {
  const ruw = []; for (let i = 0; i < 50000; i++) ruw.push(nieuw('id' + (i + 100000).toString(36), 'item', { prio: 'hoog' }, 1000 + i));
  const basis = pas(new Map(), gelezen(ruw)), hs = gelezen(Array.from({ length: 200 }, (_, i) => zet('id' + (i * 7 + 100000).toString(36), 'prio', 'laag', 900000 + i)));
  const t = beste(5, () => { for (const h of hs) afspelen(basis, [h]); }) / 200;
  if (process.env.METING) console.log('      meting 4: één handeling op 50.000 records ' + (t * 1000).toFixed(1) + ' µs');
  return (basis.size === 50000 && (!NORM || t <= 1)) || (t * 1000).toFixed(0) + ' µs per ronde';
});

/* == Het blok zelf == */
/* WACHTEND: wat de nieuwe kern geeft en de app nog niet aanroept (de oude sync blijft tot de overstap). De lijst mag
   alleen korter worden en moet leeg zijn bij de overstap. */
const WACHTEND = ['sleutelVan', 'sleutelTekst', 'sleutelLees', 'sleutelHoger', 'codepuntHoger', 'utf8Bytes', 'profielGeldig', 'hlcGeldig', 'idGeldig', 'vraagIdVorm', 'veldnaamGeldig', 'isTekstveld', 'periodeVorm', 'waardeGeldig',
  'handelingLees', 'handelingenLees', 'regelToe', 'afspelen', 'laagVan', 'standBijwerken', 'metLaag', 'recordVan', 'isVolledig', 'veldWaarde', 'veldSleutel', 'veldNamen'];
controle('het blok Synckern: alles wat het zegt te geven bestaat, en de lijst WACHTEND klopt met wat de app buiten het blok nog niet aanroept', () => {
  const js = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((x) => x[1]).join('\n');
  const buiten = js.replace(/\/\* == blok Synckern ==[\s\S]*?\/\* == einde Synckern == \*\//, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const mist = GEEFT.filter((n) => typeof K.uit[n] !== 'function'), wacht = GEEFT.filter((n) => !new RegExp('(?<![.\\w$])' + n + '\\b').test(buiten));
  return gelijk([GEEFT.length >= 26 ? '' : 'Geeft is te kort: ' + GEEFT.length, mist.length ? 'bestaat niet: ' + mist.join() : '', wacht.slice().sort().join() === WACHTEND.slice().sort().join() ? '' : 'WACHTEND hoort te zijn: ' + wacht.join()].filter(Boolean).join('; '), '');
});
controle('het blok Synckern is zuiver en hangt niet van het apparaat af: geen DOM, opslag, klok, toeval of wachten; geen URL-ontleder, taalinstelling, Unicode-tabellen of normalisatie', () => gelijk((blokTekst[2].replace(/\/\*[\s\S]*?\*\//g, '')
  .match(/\b(document|window|indexedDB|localStorage|Date|Math\.random|fetch|await|async|setTimeout|crypto|navigator|URL|Intl|localeCompare|toLocale\w*|normalize|toLowerCase|toUpperCase)\b|\\p\{|\\[sSwWbB]|\/[a-z]*u[a-z]*[;,)\s]/g) || []).join(), ''));
controle('het blok staat op zichzelf: het laadt in een lege omgeving, zonder de rest van de app (dat is hierboven gebeurd), en alleen de kern kent de vorm van velden: deze tests lezen een veld nergens rechtstreeks uit', () => {
  const zelf = fs.readFileSync(__filename, 'utf8').split('\n').filter((r) => /\.velden\s*\[|\.velden\.(get|set|has|keys|values|entries|forEach)\b/.test(r) && r.indexOf('deze regel zelf') === -1); // deze regel zelf
  return gelijk([typeof K.URL, typeof K.document, zelf.length].join(), 'undefined,undefined,0');
});

console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (sync, ' + path.basename(path.dirname(APP)) + '/' + path.basename(APP) + ', ZAAD=' + ZAAD + ')');
process.exit(fout ? 1 : 0);
