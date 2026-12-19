/* Tests voor de kern van de nieuwe sync (het blok Synckern in doen.html), met node:   node sync-tests.cjs
   Met APP=<pad> een andere versie controleren; ZAAD=<getal> speelt een run met willekeurige handelingen na. In de
   mutatieloop (mutaties.py) staat MUTATIE=1: dan vervalt alleen de prestatienorm. Exitcode 1 bij een fout.

   Opzet: vaste scenario's per regel van de regeltabel (in het ontwerp), eigenschapstests met een eigen generator van
   willekeurige handelingen (ook ongeldige), een orakel dat de stand op een andere manier uitrekent, en een
   prestatienorm. De kern wordt als geheel los geladen, zonder DOM. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const APP = process.env.APP || path.join(__dirname, 'doen.html');
const html = fs.readFileSync(APP, 'utf8');
const kernTekst = (/\/\* == kern == \*\/([\s\S]*?)\/\* == einde kern == \*\//.exec(html) || ['', ''])[1];
const blokTekst = (/\/\* == blok Synckern ==\n([\s\S]*?)\*\/\n([\s\S]*?)\/\* == einde Synckern == \*\//.exec(html) || ['', '', '']);
const GEEFT = ((/Geeft: ([\s\S]*?)\.\n/.exec(blokTekst[1]) || ['', ''])[1]).split(/[\s,]+/).filter(Boolean);
const K = vm.createContext({ URL });
vm.runInContext("'use strict';" + kernTekst + ';this.uit = { ' + GEEFT.concat(['utf8Bytes', 'SYNC_NOG_NIET', 'KLEUREN']).join(', ') + ' };', K);
const { sleutelVan, sleutelTekst, sleutelLees, sleutelHoger, codepuntHoger, profielGeldig, idGeldig, vraagIdVorm, veldnaamGeldig, isTekstveld,
  waardeGeldig, handelingLees, handelingenLees, regelToe, afspelen, isVolledig, utf8Bytes, SYNC_NOG_NIET, KLEUREN } = K.uit;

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
  return JSON.stringify([...stand.keys()].sort().map((id) => { const r = stand.get(id); return [id, Object.keys(r.velden).sort().map((v) => [v].concat(r.velden[v]))]; }));
}
const speel = (ruwe, p, stand) => afspelen(stand || new Map(), handelingenLees(ruwe, p || P1).hs).stand;
const veld = (stand, id, v) => { const r = stand.get(id); return r && r.velden[v] ? r.velden[v].join('|') : '(geen)'; };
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
const G_IDS = ['abc', 'abd', 'x1y2z3', 'kk9', 'abc.2026-12-19', '0abc', 'AB', 'ab'];
const G_VELDEN = [['lijst', ['abc', '0abc', 'x1y2z3', '', '!!']], ['prio', ['hoog', 'laag', '', 'midden']], ['datum', ['2026-12-19', '2026-W51', '2026-12', '', 'morgen']],
  ['klaar', ['2026-12-19T10:00', '', 'gisteren']], ['weg', ['2026-12-18T09:30', '']], ['fav', ['1', '', '2']], ['aard', ['actie', 'notitie', '']], ['kleur', ['kobalt', 'roze', '']],
  ['onbekendVeld', ['iets', '', 'anders']], ['constructor', ['c1', 'c2']], ['toString', ['t']], ['soort', ['item']], ['naam', ['Tekst']], ['9fout', ['x']], ['volgorde', ['abc 1', 'abc 0', '000 12']]];
function gen(r, n) {
  const uit = [];
  for (let i = 0; i < n; i++) {
    const id = r.uit(G_IDS), h = r() < 0.05 ? r.uit([0, -1, 1.5, '12']) : 1000 + r.tot(12), p = r() < 0.3 ? r.uit([P1, P2, P3, 'FOUT']) : undefined;
    const kies = () => { const [v, ws] = r.uit(G_VELDEN); return [v, r() < 0.04 ? 7 : r.uit(ws)]; };
    if (r() < 0.35) { const v = {}; for (let k = r.tot(4); k > 0; k--) { const [n2, w] = kies(); v[n2] = w; } uit.push(nieuw(id, r() < 0.1 ? 'doos' : r.uit(['context', 'map', 'lijst', 'item']), v, h, p)); }
    else if (r() < 0.06) uit.push({ a: r.uit(['noem', 'vink', 'volgorde', 'vernietig']), id, h });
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
controle('sleutel hoger: eerst de hlc als getal (9 is lager dan 10), dan het profiel; gelijk is niet hoger', () => gelijk([sleutelHoger([10, P1], [9, P3]), sleutelHoger([9, P3], [10, P1]), sleutelHoger([5, P2], [5, P1]), sleutelHoger([5, P1], [5, P2]),
  sleutelHoger([5, P1], [5, P1]), sleutelHoger([100, P1], [99, P1])].join(), 'true,false,true,false,false,true'));
controle('profiel-id: 8 tekens a-z en 0-9, niet beginnend met 0; omzet is gereserveerd en geldig', () => gelijk(['k3m9x2ab', 'omzet', '03m9x2ab', 'k3m9x2a', 'k3m9x2abc', 'K3M9X2AB', 'k3m9x2a.', '', 7, null].map((p) => (profielGeldig(p) ? 'ja' : '-')).join(''), 'jaja--------'));
controle('codepunt-volgorde: een teken buiten het basisvlak staat boven U+FFFF (per UTF-16-eenheid zou het eronder staan)', () => gelijk([codepuntHoger('\u{1F600}', '\uFFFF'), '\u{1F600}' > '\uFFFF', codepuntHoger('b', 'a'), codepuntHoger('a', 'b'),
  codepuntHoger('ab', 'a'), codepuntHoger('a', 'ab'), codepuntHoger('a', 'a'), codepuntHoger('', ''), codepuntHoger('a\u{1F600}', 'a\uFFFF')].join(), 'true,false,true,false,true,false,false,false,true'));
controle('bytes in UTF-8: gelijk aan wat node telt, ook voor tekens buiten het basisvlak en een los halfteken', () => {
  const ts = ['', 'abc', 'é', '€', '\u{1F600}', 'a\u{1F600}b€é', '\uD83D', 'x\uDC00y', 'ÿ\u0800\uFFFF'];
  return gelijk(ts.map(utf8Bytes).join(), ts.map((t) => Buffer.byteLength(t, 'utf8')).join());
});

/* == Ids, veldnamen en waarden (veldtabel G) == */
controle('id: 3 tot 12 tekens a-z en 0-9, niet beginnend met 0; daarna nul tot drie keer een geldige periode', () => {
  const ja = ['abc', 'a1b2c3d4e5f6', '9zz', 'abc.2026-12-19', 'abc.2026-W51', 'abc.2026-12', 'abc.2026-K4', 'abc.2026', 'abc.2026-12-19.2027-01.2028'];
  const nee = ['ab', 'a1b2c3d4e5f6g', '0ab', 'ABC', 'a-c', 'abc.', 'abc.x', 'abc.2026-13', 'abc.2026-02-30', 'abc.2026.2027.2028.2029', '.2026', '', 'abc def', 7, null, undefined];
  return gelijk(ja.map((x) => idGeldig(x)).concat(nee.map((x) => idGeldig(x))).join(), ja.map(() => true).concat(nee.map(() => false)).join());
});
controle('?-id naar de vorm: 000, 0000, 00000, of één of twee keer 0 voor een id', () => gelijk(['000', '0000', '00000', '0abc', '00abc', '0a1b2c3d4e5f6', '00', '000000', '000abc', 'abc', '0ab', '0ABC', '', 7].map((x) => (vraagIdVorm(x) ? 'ja' : '-')).join(''),
  'jajajajajaja--------'));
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
  ['naam', ['Boodschappen', 'é€\u{1F600}', 'x'.repeat(1000), ''], ['regel\neen', 'regel\reen', 'x'.repeat(1001), 'é'.repeat(501)]],
  ['notitie', ['regel 1\nregel 2', 'x'.repeat(100000), ''], ['x'.repeat(100001), '€'.repeat(33334)]],
  ['link.ab12', ['https://voorbeeld.nl/pad?a=1', ''], ['http://voorbeeld.nl/', 'voorbeeld.nl', 'javascript:alert(1)', 'https://voorbeeld.nl/ met spatie', 'https://gebruiker@voorbeeld.nl/']],
  ['linkvolgorde', ['ab12', 'ab12 cd34 ef56', ''], ['ab1', 'ab12  cd34', 'ab12,cd34', 'AB12', ' ab12']],
  ['vink.0123abcd.1', ['1', ''], ['0', 'x', '11', 'aan']],
  ['weg', ['2026-12-19T10:00', ''], ['2026-12-19', '2026-12-19 10:00', '2026-12-19T10:00:00', 'nu']], ['klaar', ['2026-01-02T03:04'], ['gisteren']], ['gemaakt', ['2025-11-29T08:15'], ['29-11-2025']],
  ['volgorde', ['abc 1', '000 9999', '0abc 12', ''], ['abc', 'abc 0', 'abc 01', 'abc 10000', 'abc  1', ' abc 1', 'ab 1', 'abc 1 ', 'abc -1']],
  ['kleur', KLEUREN.concat(['']), ['roze', 'Kobalt']], ['tags', ['#werk #prive', '#werk', ''], ['werk', '#werk  #prive', '# werk']],
  ['fav', ['1', ''], ['0', 'ja', '2']], ['herhaalNa', ['1'], ['x']], ['vast', ['1'], ['true']], ['inbox', ['1'], ['0']], ['volg', ['1'], ['01']], ['permanent', ['1', ''], ['nee']],
  ['prio', ['hoog', 'laag', ''], ['midden', 'Hoog']], ['aard', ['actie', 'notitie', ''], ['item', 'taak']],
  ['datum', ['2026-12-19', '2026-W51', '2026-12', '2026-K4', '2026', ''], ['2026-02-30', '2026-13', '2026-K5', '2026-W54', '19-12-2026', 'morgen']],
  ['herhaal', ['week', 'maand', 'kwartaal', 'halfjaar', 'jaar', ''], ['dag', 'wekelijks']], ['herhaalde', ['week', 'jaar'], ['dag']],
  ['maanddag', ['1', '15', '31', ''], ['0', '32', '01', 'x']], ['uitgesteld', ['1', '2026-12-24', ''], ['2026-12', '2', 'ja']],
  ['van', ['abc', 'abc.2026-12-19', ''], ['0abc', '000', 'ab', 'abc.x']],
  ['onbekendVeld', ['wat dan ook\nmet een regel', 'x'.repeat(100000), ''], ['x'.repeat(100001)]]];
for (const [v, ja, nee] of VELDTABEL) {
  controle('veldtabel: ' + v + ' — ' + ja.length + ' geldige en ' + nee.length + ' ongeldige waarden', () => {
    const mis = ja.filter((w) => !waardeGeldig(v, w)).map((w) => 'geweigerd: ' + JSON.stringify(w.slice(0, 30))).concat(nee.filter((w) => waardeGeldig(v, w)).map((w) => 'toegelaten: ' + JSON.stringify(w.slice(0, 30))));
    return gelijk(mis.join('; '), '');
  });
}
controle('een waarde die geen tekst is, is nooit geldig (ook niet bij een onbekend veld)', () => gelijk(['prio', 'onbekendVeld', 'fav', 'soort'].map((v) => [1, null, undefined, true, ['1'], { a: 1 }].filter((w) => waardeGeldig(v, w)).length).join(), '0,0,0,0'));
controle('geldigheid hangt niet van de soort af: elk veld van de veldtabel mag in een `nieuw` van elke soort (regel A6)', () => {
  const mis = [];
  for (const s of ['context', 'map', 'lijst', 'item']) for (const [v, ja] of VELDTABEL) if (v !== 'soort' && !isTekstveld(v) && v.indexOf('vink.') !== 0) { const r = handelingLees(nieuw('abc', s, { [v]: ja[0] }, 5), P1); if (!r.h || r.vervallen.length || r.h.v[v] !== ja[0]) mis.push(s + '/' + v); }
  return gelijk(mis.join(), '');
});

/* == Een handeling lezen (tabel B, formaat L) == */
const lees = (ruw, p) => { const r = handelingLees(ruw, p === undefined ? P1 : p); return r.h ? 'ok' + (r.vervallen.length ? ' zonder ' + r.vervallen.map((x) => x.join(':')).join(',') : '') : r.reden; };
controle('lezen: een geldige `nieuw` en `zet` krijgen het profiel van het logbestand; een eigen p gaat voor (regel A8)', () => {
  const a = handelingLees(nieuw('abc', 'item', { prio: 'hoog' }, 5), P1).h, b = handelingLees(zet('abc', 'prio', 'laag', 6, P2), P1).h;
  return gelijk(JSON.stringify([a, b]), JSON.stringify([{ a: 'nieuw', id: 'abc', s: 'item', v: { prio: 'hoog' }, h: 5, p: P1 }, { a: 'zet', id: 'abc', v: 'prio', w: 'laag', h: 6, p: P2 }]));
});
controle('lezen: wat geen handeling is, een onbekende actie, een ongeldige sleutel', () => gelijk([lees(null), lees('zet'), lees([]), lees({}), lees({ a: 'vernietig', id: 'abc', h: 5 }), lees(zet('abc', 'prio', 'hoog', 0)), lees(zet('abc', 'prio', 'hoog', 1.5)),
  lees(zet('abc', 'prio', 'hoog', '5')), lees(zet('abc', 'prio', 'hoog', 5, 'FOUT')), lees(zet('abc', 'prio', 'hoog', 5), '')].join(' | '),
  'geen handeling | geen handeling | geen handeling | onbekende actie | onbekende actie | sleutel | sleutel | sleutel | sleutel | sleutel'));
controle('lezen: het id past niet in het patroon of begint met 0: de handeling vervalt (tabel B)', () => gelijk([lees(zet('0abc', 'prio', 'hoog', 5)), lees(nieuw('000', 'item', {}, 5)), lees(zet('ab', 'prio', 'hoog', 5)), lees(nieuw('ABC', 'item', {}, 5)), lees(zet(undefined, 'prio', 'hoog', 5)),
  lees(zet('abc.2026-12-19', 'prio', 'hoog', 5))].join(' | '), 'id | id | id | id | id | ok'));
controle('lezen `zet`: ongeldige veldnaam, `soort`, ongeldige waarde voor een bekend veld, geen tekst; een onbekend veld geldt (regel A7)', () => gelijk([lees(zet('abc', '9x', 'a', 5)), lees(zet('abc', 'soort', 'item', 5)), lees(zet('abc', 'prio', 'midden', 5)),
  lees(zet('abc', 'prio', 7, 5)), lees(zet('abc', 'prio', undefined, 5)), lees(zet('abc', 'onbekendVeld', 'iets', 5)), lees(zet('abc', 'prio', '', 5)), lees(zet('abc', 'constructor', 'x', 5))].join(' | '),
  'veldnaam | soort alleen bij nieuw | waarde | waarde | waarde | ok | ok | ok'));
controle('lezen `nieuw`: een onbekende soort vervalt als geheel; een ongeldig veld vervalt alleen zelf, de rest geldt (tabel B)', () => gelijk([lees(nieuw('abc', 'doos', { prio: 'hoog' }, 5)), lees(nieuw('abc', '', {}, 5)), lees(nieuw('abc', undefined, {}, 5)),
  lees(nieuw('abc', 'item', { prio: 'midden', fav: '1', '9x': 'a', datum: 7, soort: 'map' }, 5)), lees({ a: 'nieuw', id: 'abc', s: 'item', h: 5 }), lees({ a: 'nieuw', id: 'abc', s: 'item', v: 'x', h: 5 }), lees({ a: 'nieuw', id: 'abc', s: 'item', v: ['x'], h: 5 })].join(' | '),
  'soort | soort | soort | ok zonder prio:waarde,9x:veldnaam,datum:waarde,soort:soort alleen als s | ok | velden | velden'));
controle('lezen: een `nieuw` zonder ouderveld geldt (de ouder telt dan als onbekend, regel C3)', () => gelijk(lees(nieuw('abc', 'item', { prio: 'hoog' }, 5)), 'ok'));
controle('stap A2 nog niet gebouwd: tekstvelden, vinkvelden, noem, vink en volgorde worden geweigerd, niet als gewoon veld behandeld', () => gelijk([lees(zet('abc', 'naam', 'Tekst', 5)), lees(zet('abc', 'notitie', 'x', 5)), lees(zet('abc', 'link.ab12', 'https://voorbeeld.nl/', 5)),
  lees(zet('abc', 'vink.0123abcd.1', '1', 5)), lees({ a: 'noem', id: 'abc', v: 'naam', vt: [], h: 5 }), lees({ a: 'vink', id: 'abc', k: [], h: 5 }), lees({ a: 'volgorde', o: '000', ids: [], h: 5 }),
  lees(nieuw('abc', 'item', { naam: 'Tekst', prio: 'hoog', 'vink.0123abcd.1': '1' }, 5))].map((x) => x.split(SYNC_NOG_NIET).join('A2')).join(' | '), 'A2 | A2 | A2 | A2 | A2 | A2 | A2 | ok zonder naam:A2,vink.0123abcd.1:A2'));
controle('een logbestand lezen: wat geldt, wat verviel (met plek, veld en reden), en of er een onbekende actie in zat', () => {
  const r = handelingenLees([zet('abc', 'prio', 'hoog', 5), zet('0abc', 'prio', 'hoog', 6), nieuw('abd', 'item', { prio: 'x', fav: '1' }, 7), { a: 'vernietig', id: 'abc', h: 8 }], P1);
  const r2 = handelingenLees([zet('abc', 'prio', 'hoog', 5)], P1);
  return gelijk(JSON.stringify([r.hs.map((h) => h.a + h.h), r.vervallen, r.onbekend, r2.onbekend, r2.vervallen.length]),
    JSON.stringify([['zet5', 'nieuw7'], [{ i: 1, veld: '', reden: 'id' }, { i: 2, veld: 'prio', reden: 'waarde' }, { i: 3, veld: '', reden: 'onbekende actie' }], true, false, 0]));
});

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
controle('gelijke sleutel met een andere waarde (kan alleen door een fout): de hoogste waarde in codepunt-volgorde wint, in elke volgorde, en het geval wordt geteld (regel A4)', () => {
  const a = handelingenLees([zet('abc', 'onbekendVeld', '\u{1F600}', 5), zet('abc', 'onbekendVeld', '\uFFFF', 5), zet('abc', 'onbekendVeld', 'z', 5)], P1).hs;
  const u1 = afspelen(new Map(), a), u2 = afspelen(new Map(), a.slice().reverse()), u3 = afspelen(new Map(), [a[0], a[0]]);
  return gelijk([veld(u1.stand, 'abc', 'onbekendVeld') === '\u{1F600}|5|' + P1, veld(u2.stand, 'abc', 'onbekendVeld') === '\u{1F600}|5|' + P1, u1.gelijkeSleutels, u2.gelijkeSleutels, u3.gelijkeSleutels].join(), 'true,true,2,2,0');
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
controle('een veld dat constructor, toString of hasOwnProperty heet, is een gewoon veld (velden heeft geen prototype)', () => {
  const s = speel([zet('abc', 'constructor', 'c', 5), zet('abc', 'toString', 't', 6), nieuw('abd', 'item', { hasOwnProperty: 'h', valueOf: 'v' }, 7), zet('abc', 'constructor', 'b', 4)]);
  return gelijk([veld(s, 'abc', 'constructor'), veld(s, 'abc', 'toString'), veld(s, 'abd', 'hasOwnProperty'), veld(s, 'abd', 'valueOf'), veld(s, 'abd', 'constructor'), Object.getPrototypeOf(s.get('abc').velden) === null].join(' '),
    ['c|5|' + P1, 't|6|' + P1, 'h|7|' + P1, 'v|7|' + P1, '(geen)', 'true'].join(' '));
});
controle('toepassen wijzigt nooit wat het kreeg: een nieuw record, of hetzelfde als er niets verandert (regel A9)', () => {
  const [a, b, c] = handelingenLees([nieuw('abc', 'item', { prio: 'hoog' }, 5), zet('abc', 'prio', 'laag', 4), zet('abc', 'prio', 'laag', 6)], P1).hs.map(bevries);
  const r1 = bevries(regelToe(undefined, a)), voor = JSON.stringify(r1), r2 = regelToe(r1, b), r3 = regelToe(r1, a), r4 = regelToe(r1, c);
  return gelijk([r2 === r1, r3 === r1, r4 !== r1, JSON.stringify(r1) === voor, r4.velden.prio.join('|'), r4.velden !== r1.velden, r4.velden.soort === r1.velden.soort].join(), 'true,true,true,true,laag|6|' + P1 + ',true,true');
});
controle('afspelen geeft een nieuwe stand en laat de oude met rust; een ongewijzigd record blijft hetzelfde object', () => {
  const s0 = bevries(speel([nieuw('abc', 'item', { prio: 'hoog' }, 5), nieuw('abd', 'item', {}, 5)])), voor = tekst(s0);
  const u = afspelen(s0, bevries(handelingenLees([zet('abc', 'prio', 'laag', 6)], P1).hs)).stand;
  return gelijk([u !== s0, tekst(s0) === voor, u.get('abd') === s0.get('abd'), u.get('abc') !== s0.get('abc'), veld(u, 'abc', 'prio')].join(), 'true,true,true,true,laag|6|' + P1);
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
controle('de generator maakt geldige en ongeldige handelingen, met gelijke sleutels en een andere waarde', () => {
  const r = handelingenLees(gen(toeval(ZAAD), 2000), P1), redenen = new Set(r.vervallen.map((x) => x.reden)), u = afspelen(new Map(), r.hs);
  return (r.hs.length > 600 && r.vervallen.length > 400 && ['id', 'sleutel', 'waarde', 'veldnaam', 'soort', 'onbekende actie', SYNC_NOG_NIET, 'soort alleen bij nieuw'].every((x) => redenen.has(x)) && u.gelijkeSleutels > 20 && r.onbekend)
    || JSON.stringify([r.hs.length, r.vervallen.length, [...redenen], u.gelijkeSleutels]);
});
controle('het orakel (de stand rechtstreeks uit de regels) geeft hetzelfde als afspelen: 300 runs van 80 handelingen', () => {
  for (let i = 0; i < 300; i++) {
    const hs = handelingenLees(gen(toeval(ZAAD + i), 80), P1).hs, a = tekst(afspelen(new Map(), hs).stand), b = orakel(hs);
    if (a !== b) return 'ZAAD=' + (ZAAD + i) + ': afspelen ' + a.slice(0, 200) + ' / orakel ' + b.slice(0, 200);
  }
  return true;
});
controle('elke volgorde van toepassen geeft dezelfde stand: alle 120 volgordes van 5 handelingen, 60 runs', () => {
  const perm = (rij) => (rij.length < 2 ? [rij] : rij.flatMap((x, i) => perm(rij.slice(0, i).concat(rij.slice(i + 1))).map((p) => [x].concat(p))));
  for (let i = 0; i < 60; i++) {
    const r = toeval(ZAAD + 1000 + i); let hs = [];
    while (hs.length < 5) hs = hs.concat(handelingenLees(gen(r, 5), P1).hs).slice(0, 5);
    const eerste = tekst(afspelen(new Map(), hs).stand);
    for (const p of perm(hs)) if (tekst(afspelen(new Map(), p).stand) !== eerste) return 'ZAAD=' + (ZAAD + 1000 + i) + ': ' + JSON.stringify(p).slice(0, 300);
  }
  return true;
});
controle('elke volgorde geeft dezelfde stand: 500 schuddingen van 60 handelingen, 4 runs', () => {
  for (let i = 0; i < 4; i++) {
    const r = toeval(ZAAD + 2000 + i), hs = handelingenLees(gen(r, 110), P1).hs.slice(0, 60), eerste = tekst(afspelen(new Map(), hs).stand);
    for (let k = 0; k < 500; k++) if (tekst(afspelen(new Map(), r.schud(hs)).stand) !== eerste) return 'ZAAD=' + (ZAAD + 2000 + i) + ', schudding ' + k;
  }
  return true;
});
controle('twee keer toepassen geeft hetzelfde als één keer (ook dubbel in dezelfde rij), en de tweede keer blijft elk record hetzelfde object: 200 runs', () => {
  for (let i = 0; i < 200; i++) {
    const hs = handelingenLees(gen(toeval(ZAAD + 3000 + i), 60), P1).hs, een = afspelen(new Map(), hs).stand, twee = afspelen(een, hs).stand, dubbel = afspelen(new Map(), hs.concat(hs)).stand;
    if (tekst(twee) !== tekst(een) || tekst(dubbel) !== tekst(een)) return 'ZAAD=' + (ZAAD + 3000 + i);
    for (const [id, rec] of een) if (twee.get(id) !== rec) return 'ZAAD=' + (ZAAD + 3000 + i) + ': record ' + id + ' is opnieuw gemaakt';
  }
  return true;
});
controle('elke snede geeft dezelfde stand als alles in één keer, ook als het tweede deel eerst komt: 200 runs', () => {
  for (let i = 0; i < 200; i++) {
    const r = toeval(ZAAD + 4000 + i), hs = handelingenLees(gen(r, 70), P1).hs, k = r.tot(hs.length + 1), alles = tekst(afspelen(new Map(), hs).stand);
    const a = hs.slice(0, k), b = hs.slice(k);
    if (tekst(afspelen(afspelen(new Map(), a).stand, b).stand) !== alles || tekst(afspelen(afspelen(new Map(), b).stand, a).stand) !== alles) return 'ZAAD=' + (ZAAD + 4000 + i) + ', snede ' + k;
  }
  return true;
});
controle('geen record verdwijnt en geen veld verdwijnt, in geen enkele run; een sleutel van een veld wordt nooit lager (bij soort nooit hoger): 200 runs', () => {
  for (let i = 0; i < 200; i++) {
    const r = toeval(ZAAD + 5000 + i), hs = handelingenLees(gen(r, 80), P1).hs; let s = new Map();
    for (let k = 0; k < hs.length; k += 8) {
      const n = afspelen(s, hs.slice(k, k + 8)).stand;
      for (const [id, rec] of s) {
        if (!n.has(id)) return 'ZAAD=' + (ZAAD + 5000 + i) + ': record ' + id + ' verdween';
        for (const v of Object.keys(rec.velden)) { const o = rec.velden[v], w = n.get(id).velden[v]; if (!w) return 'veld ' + v + ' verdween'; if (v === 'soort' ? sleutelHoger([w[1], w[2]], [o[1], o[2]]) : sleutelHoger([o[1], o[2]], [w[1], w[2]])) return 'ZAAD=' + (ZAAD + 5000 + i) + ': de sleutel van ' + v + ' ging de verkeerde kant op'; }
      }
      s = n;
    }
  }
  return true;
});
controle('toepassen op bevroren invoer gooit geen fout en wijzigt niets (regel A9): 100 runs', () => {
  for (let i = 0; i < 100; i++) {
    const r = toeval(ZAAD + 6000 + i), hs = bevries(handelingenLees(gen(r, 60), P1).hs), s1 = bevries(afspelen(new Map(), hs.slice(0, 30)).stand), voor = tekst(s1);
    afspelen(s1, hs.slice(30)); afspelen(s1, hs);
    if (tekst(s1) !== voor) return 'ZAAD=' + (ZAAD + 6000 + i);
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

/* == Prestatie == */
controle('prestatienorm: 50.000 handelingen toepassen op een lege stand binnen 250 ms (beste van vijf)', () => {
  const r = toeval(ZAAD + 9000), ids = Array.from({ length: 5000 }, (_, i) => 'id' + (i + 10000).toString(36)), ruw = [];
  for (const id of ids) ruw.push(nieuw(id, 'item', { lijst: 'x1y2z3', prio: 'hoog', datum: '2026-12-19', gemaakt: '2026-12-19T10:00' }, 1000 + ruw.length));
  const VS = [['prio', ['hoog', 'laag', '']], ['datum', ['2026-12-19', '2026-W51', '']], ['klaar', ['2026-12-19T10:00', '']], ['vast', ['1', '']], ['lijst', ['x1y2z3', 'abc']], ['uitgesteld', ['1', '']]];
  while (ruw.length < 50000) { const [v, ws] = r.uit(VS); ruw.push(zet(r.uit(ids), v, r.uit(ws), 1000 + r.tot(200000), r.uit([P1, P2, P3]))); }
  const hs = handelingenLees(ruw, P1).hs; let beste = Infinity, lees0 = Infinity;
  for (let i = 0; i < 5; i++) { const t0 = process.hrtime.bigint(); handelingenLees(ruw, P1); const t1 = process.hrtime.bigint(); afspelen(new Map(), hs); const t2 = process.hrtime.bigint(); lees0 = Math.min(lees0, Number(t1 - t0) / 1e6); beste = Math.min(beste, Number(t2 - t1) / 1e6); }
  if (process.env.METING) console.log('      meting: lezen ' + lees0.toFixed(1) + ' ms, toepassen ' + beste.toFixed(1) + ' ms voor ' + hs.length + ' handelingen');
  return (hs.length === 50000 && (process.env.MUTATIE === '1' || beste <= 250)) || 'toepassen ' + beste.toFixed(1) + ' ms, ' + hs.length + ' handelingen';
});

/* == Het blok zelf == */
/* WACHTEND: wat de nieuwe kern geeft en de app nog niet aanroept (de oude sync blijft tot de overstap). De lijst mag
   alleen korter worden en moet leeg zijn bij de overstap. */
const WACHTEND = ['sleutelVan', 'sleutelTekst', 'sleutelLees', 'profielGeldig', 'veldnaamGeldig', 'isTekstveld', 'waardeGeldig', 'handelingLees', 'handelingenLees', 'regelToe', 'afspelen', 'isVolledig',
  'sleutelHoger', 'codepuntHoger', 'idGeldig', 'vraagIdVorm'];
controle('het blok Synckern: alles wat het zegt te geven bestaat, en de lijst WACHTEND klopt met wat de app buiten het blok nog niet aanroept', () => {
  const js = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((x) => x[1]).join('\n');
  const buiten = js.replace(/\/\* == blok Synckern ==[\s\S]*?\/\* == einde Synckern == \*\//, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const mist = GEEFT.filter((n) => typeof K.uit[n] !== 'function'), wacht = GEEFT.filter((n) => !new RegExp('(?<![.\\w$])' + n + '\\b').test(buiten));
  return gelijk([GEEFT.length >= 16 ? '' : 'Geeft is te kort: ' + GEEFT.length, mist.length ? 'bestaat niet: ' + mist.join() : '', wacht.slice().sort().join() === WACHTEND.slice().sort().join() ? '' : 'WACHTEND hoort te zijn: ' + wacht.join()].filter(Boolean).join('; '), '');
});
controle('het blok Synckern is zuiver: geen DOM, geen opslag, geen klok, geen toeval, geen wachten', () => gelijk((blokTekst[2].replace(/\/\*[\s\S]*?\*\//g, '').match(/\b(document|window|indexedDB|localStorage|Date|Math\.random|fetch|await|async|setTimeout|crypto|navigator)\b/g) || []).join(), ''));

console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (sync, ' + path.basename(path.dirname(APP)) + '/' + path.basename(APP) + ', ZAAD=' + ZAAD + ')');
process.exit(fout ? 1 : 0);
