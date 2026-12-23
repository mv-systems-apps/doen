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
/* blokTekst[1] is de kop, [2] de code binnen de afgesloten ruimte (zonder de regel die hem opent en zonder wat hij
   teruggeeft): de tests laden die binnenkant zelf, zodat ze ook bij de functies komen die de kern niet naar buiten
   geeft. blokHeel is het blok zoals de app het laadt. */
const blokTekst = (/\/\* == blok Synckern ==\n([\s\S]*?)\*\/\nconst Synckern = \(\(\) => \{\n\/\* -- binnen de Synckern[^\n]*\n([\s\S]*?)\/\* -- einde binnen de Synckern -- \*\//.exec(html) || ['', '', '']);
const blokHeel = (/\/\* == blok Synckern ==\n[\s\S]*?\*\/\n([\s\S]*?)\/\* == einde Synckern == \*\//.exec(html) || ['', ''])[1];
const GEEFT = ((/Geeft: ([\s\S]*?)\.\n/.exec(blokTekst[1]) || ['', ''])[1]).split(/[\s,]+/).filter(Boolean);
const K = vm.createContext({});
/* Een Map die telt hoe vaak een Map van honderd of meer velden gekopieerd wordt: zo is te zien of een ronde een groot
   record één keer kopieert of telkens opnieuw, zonder de klok te gebruiken. Hij staat alleen aan binnen metTelling:
   een onderklasse van Map maakt kopiëren op de motor van Safari vier keer zo traag, en dat hoort de normen niet te
   raken. */
vm.runInContext('var EchteMap = Map, kopieTel = { groot: 0 }, TelMap = class extends EchteMap { constructor(x) { super(x); if (x instanceof EchteMap && x.size >= 100) kopieTel.groot++; } };', K);
vm.runInContext("'use strict';" + blokTekst[2] + ';this.uit = { __peek: (x) => (isSyncRecord(x) ? inhoud(x) : undefined) || STANDEN.get(x) || WACHTLAGEN.get(x) || RONDES.get(x) || BOMEN.get(x), ' + GEEFT.concat(['SYNC_KLEUREN', 'SYNC_HERHAAL', 'SYNC_HLC_MAX', 'SYNC_HERHAAL_BIJ', 'SYNC_FORMAAT', 'SYNC_REGELVERSIE', 'SYNC_FOUTSOORTEN', 'SYNC_NOODREM_OORZAKEN']).join(', ') + ' };', K);
const { wachtrijTerugtik, wachtrijVorm, wachtrijOpnieuw, wachtrijVoort, wachtrijPers, wachtrijNieuw, wachtrijLees, wachtrijSchrijf, wachtrijAantal, wachtrijHandelingen, wachtrijErbij, standTelling, wachtlaagIds, recordSchrijf, recordMaak, stukTekst, stukLees, stukVan, sleutelVan, sleutelTekst, sleutelLees, sleutelHoger, codepuntHoger, utf8Bytes, profielGeldig, hlcGeldig, idGeldig, vraagIdVorm, veldnaamGeldig, isTekstveld, periodeVorm,
  waardeGeldig, handelingLees, handelingenLees, regelToe, standNieuw, rondeVan, standBijwerken, wachtlaagVan, wachtlaagErbij, recordVan, momentopname, isVolledig, veldWaarde, veldSleutel, veldNamen, andereVersies, getoondeVersies, voortBijOpenen, genoemdeSleutels, regelHash, regelMetVakje, vakjesVanTekst, getoondeVakjes, tekstMetGetoond, vakjesBasis, notitieOpenen, vinkBijTik, vinkBijOpslaan, alleenVakjesAnders, SYNC_KLEUREN, SYNC_HERHAAL, SYNC_HLC_MAX } = K.uit;
const KLEUREN = SYNC_KLEUREN;
const metTelling = (fn) => { vm.runInContext('Map = TelMap; kopieTel.groot = 0;', K); try { fn(); } finally { vm.runInContext('Map = EchteMap;', K); } return K.kopieTel.groot; };
/* Stappen tellen zonder klok: hoe vaak de kern twee teksten vergelijkt om een plek te vinden (tv), in een gesorteerde
   rij zoekt (rz), een rij kopieert (rk) en twee rijen samenvoegt (rs). Zo ziet ook de mutatieloop, waar de tijdnormen uit staan, een fout die
   alleen de snelheid raakt. */
vm.runInContext("var stapTel = { tv: 0, rz: 0, rk: 0, rs: 0 }; (function () { var tv0 = tekstVoor, rz0 = rijZoek, rk0 = rijKopie, rs0 = rijenSamen; tekstVoor = function (a, b, c, d) { stapTel.tv++; return tv0(a, b, c, d); }; rijZoek = function (a, b) { stapTel.rz++; return rz0(a, b); }; rijKopie = function (a) { stapTel.rk++; return rk0(a); }; rijenSamen = function (a, b) { stapTel.rs++; return rs0(a, b); }; })();", K);
/* De snelste van n keer, in ms. */
const beste = (n, f) => { let b = Infinity; for (let i = 0; i < n; i++) { const t0 = process.hrtime.bigint(); f(); b = Math.min(b, Number(process.hrtime.bigint() - t0) / 1e6); } return b; };
const stappen = (fn) => { K.stapTel.tv = 0; K.stapTel.rz = 0; K.stapTel.rk = 0; K.stapTel.rs = 0; fn(); return { tv: K.stapTel.tv, rz: K.stapTel.rz, rk: K.stapTel.rk, rs: K.stapTel.rs }; };

let goed = 0, fout = 0;
function controle(naam, fn) {
  if (process.env.VINGERAFDRUK === '1') return; // het kind dat alleen de vingerafdruk geeft, slaat de controles over
  if (process.env.ALLEEN && naam.indexOf(process.env.ALLEEN) === -1) return; // ALLEEN=<stuk van de naam>: alleen die controles (om één controle op veel zaden te draaien)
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
  return JSON.stringify([...stand.keys()].sort().map((id) => { const r = stand.get(id); return [id, veldNamen(r).sort().map((v) => (isTekstveld(v) ? tekstveldVorm(r, v) : [v, veldWaarde(r, v)].concat(veldSleutel(r, v))))]; }));
}
/* Een tekstveld in de vergelijkingsvorm: [veld, de niet-genoemde teksten (de geldende eerst), de genoemde sleutels]. */
function tekstveldVorm(r, v) {
  const k = veldSleutel(r, v);
  return [v, (k ? [[veldWaarde(r, v)].concat(k)] : []).concat(andereVersies(r, v).map((e) => [e[0], e[1], e[2]])), genoemdeSleutels(r, v)];
}
/* Lezen zonder de plek (i), voor wie handelingen los wil vergelijken of schudden. */
const gelezen = (ruwe, p) => handelingenLees(ruwe, p || P1).hs;
/* Hulp voor de tests die met losse Maps van records werken: een ronde op een stand met die records (de Map zelf, geen
   kopie, zodat te zien is dat hij niet verandert); een Map met een laag eroverheen; en de nieuwe records na een ronde. */
const afspelen = (records, hs) => { const r = rondeVan(standNieuw(records), hs); return { laag: R(r), gewijzigd: r.gewijzigd, gelijkeSleutels: r.gelijkeSleutels }; };
const metLaag = (records, laag) => { const u = new Map(records); if (laag) for (const [id, r] of laag) u.set(id, r); return u; };
const pas = (records, hs) => metLaag(records, afspelen(records, hs).laag);
const gooit = (f) => { try { f(); return 'geen fout'; } catch (e) { return /^synckern: /.test(e.message) ? e.message.slice(10, 39).trim() : 'andere fout: ' + e.message; } };
const speel = (ruwe, p, stand) => pas(stand || new Map(), gelezen(ruwe, p));
const veld = (stand, id, v) => { const r = stand.get(id), k = veldSleutel(r, v); return k ? [veldWaarde(r, v)].concat(k).join('|') : '(geen)'; };
function bevries(x) { if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); for (const k of Object.keys(x)) bevries(x[k]); if (x instanceof Map) for (const v of x.values()) bevries(v); } return x; }
/* De kern nog een keer, geladen als gewone functie (zoals in de app). De afgesloten omgeving hierboven bewaakt dat het
   blok op zichzelf staat, maar maakt elke toegang tot Math, Map en Object trager; alle prestatienormen meten daarom op
   deze kern (review 15 B1, review 16 K4). LK is die kern met dezelfde hulpjes als hierboven; een norm neemt daaruit wat
   hij nodig heeft, onder dezelfde namen. */
const LOS = new Function("'use strict';" + blokTekst[2] + '; return { __peek: (x) => (isSyncRecord(x) ? inhoud(x) : undefined) || STANDEN.get(x) || WACHTLAGEN.get(x) || RONDES.get(x) || BOMEN.get(x), ' + GEEFT.join(', ') + ' };')();
/* De kern geeft van een record, een stand, een ronde, een wachtlaag en een boom alleen een gesloten kaartje. De tests
   kijken er wel in (om te zien wat gedeeld en wat gekopieerd wordt, en om de kern met rommel in zijn binnenste te
   proberen): via een kijkgat dat alleen hier, bij het laden van het blok voor de tests, wordt bijgemaakt. R: de
   records van een stand, ronde of wachtlaag (of van een gewone uitkomst met `records`); T: de telling; I: de inhoud
   van een record. */
const KIJKGATEN = [K.uit.__peek, LOS.__peek];
const peek = (x) => { for (const f of KIJKGATEN) { const u = f(x); if (u) return u; } return undefined; };
const R = (x) => (x && x.records !== undefined ? x.records : peek(x).records);
const T = (x) => peek(x).telling;
const I = (x) => (x && x.velden !== undefined ? x : peek(x));
/* De app laadt de kern bij het starten en gebruikt hem meteen. Hier gebeurt dat ook, met een paar honderd kleine
   rondes: zonder dat begin valt de snelheid van veel kleine rondes later in de reeks drie keer zo wisselend uit
   (gemeten: 50 tot 240 ms voor hetzelfde werk; de motor kiest dan soms een tragere vertaling). */
{ const hs = LOS.handelingenLees([{ a: 'nieuw', id: 'abc', s: 'item', v: { notitie: 'x'.repeat(2000) }, h: 1 }].concat(Array.from({ length: 300 }, (_, i) => ({ a: 'zet', id: 'abc', v: 'notitie', w: 'y'.repeat(1990) + i, h: 2 + i, vt: [(1 + i) + '.aaaaaaa1'] }))), 'aaaaaaa1').hs;
  try { for (let r = 0; r < 4; r++) { const st = LOS.standNieuw(); for (const h of hs) LOS.standBijwerken(st, LOS.rondeVan(st, [h])); } } catch (e) { /* een kapotte kern melden de controles hieronder, niet dit begin */ } }
/* De kern met tellers op interne functies (hoe vaak wordt elk aangeroepen): zo ziet een test, ook in de mutatieloop
   waar de tijdnormen uit staan, een fout die alleen de snelheid of het geheugen raakt, en heeft de kern zelf geen
   testhaak nodig. Een eigen kern: wat hij maakt, kent alleen hij. */
function kernMetTellers(namen) {
  const wikkel = namen.map((n) => 'tel.' + n + ' = 0; { const f0 = ' + n + '; ' + n + ' = function () { tel.' + n + '++; return f0.apply(this, arguments); }; }').join(' ');
  const k = new Function("'use strict';" + blokTekst[2] + '; const tel = {}; ' + wikkel + ' return { tel, __peek: (x) => (isSyncRecord(x) ? inhoud(x) : undefined) || STANDEN.get(x) || WACHTLAGEN.get(x) || RONDES.get(x) || BOMEN.get(x), ' + GEEFT.join(', ') + ' };')();
  KIJKGATEN.push(k.__peek);
  k.gelezen = (ruwe, p) => k.handelingenLees(ruwe, p || P1).hs;
  k.standVan = (ruwe, p) => { const st = k.standNieuw(); k.standBijwerken(st, k.rondeVan(st, k.gelezen(ruwe, p))); return st; };
  return k;
}
const LK = (() => {
  const k = LOS, gelezenL = (ruwe, p) => k.handelingenLees(ruwe, p || P1).hs;
  const afspelenL = (records, hs) => { const r = k.rondeVan(k.standNieuw(records), hs); return { laag: R(r), gewijzigd: r.gewijzigd, gelijkeSleutels: r.gelijkeSleutels }; };
  const pasL = (records, hs) => metLaag(records, afspelenL(records, hs).laag);
  const standVanL = (ruwe, p) => { const st = k.standNieuw(); k.standBijwerken(st, k.rondeVan(st, gelezenL(ruwe, p))); return st; };
  const veldL = (stand, id, v) => { const r = stand.get(id), sl = k.veldSleutel(r, v); return sl ? [k.veldWaarde(r, v)].concat(sl).join('|') : '(geen)'; };
  const vormL = (r, v) => { const sl = k.veldSleutel(r, v); return [v, (sl ? [[k.veldWaarde(r, v)].concat(sl)] : []).concat(k.andereVersies(r, v).map((e) => [e[0], e[1], e[2]])), k.genoemdeSleutels(r, v)]; };
  const tekstL = (stand) => JSON.stringify([...stand.keys()].sort().map((id) => { const r = stand.get(id); return [id, k.veldNamen(r).sort().map((v) => (k.isTekstveld(v) ? vormL(r, v) : [v, k.veldWaarde(r, v)].concat(k.veldSleutel(r, v))))]; }));
  return Object.assign({}, k, { gelezen: gelezenL, afspelen: afspelenL, pas: pasL, standVan: standVanL, veld: veldL, tekst: tekstL });
})();
/* Een controle die twee tijden met elkaar vergelijkt, mag drie keer meten: op een drukke machine valt één meting soms
   te hoog uit (review 17, K5). Goed als één van de drie goed is; anders de laatste melding. */
const drieKeer = (f) => { let uit; for (let k = 0; k < 3; k++) { uit = f(); if (uit === true) return true; } return uit; };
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
   soort, een onbekend veld, een veld dat `constructor` heet, een waarde die geen tekst is, en twee handelingen met
   dezelfde sleutel en een andere waarde. Met extra 'gewoon' alleen gewone velden (geen tekst, vinkjes of volgorde); met
   'onbekend' ook een onbekende actie: zo'n bestand is als geheel niet toepasbaar. */
const G_IDS = ['abc', 'abd', 'x1y2z3', 'kk9', 'abc.2026-12-19', 'abc.2026-12-19.2027-W01', 'kk9.2026.2027-01.2028-K2', '0abc', 'AB', 'ab'];
const G_HLC = [0, -1, 1.5, '12', 2147483647, 2147483648, 4294967296, 1797673456789, 1797673456790, 4102444800000, 4102444800001, 9007199254740991, 9007199254740993, 1e300, NaN];
const G_VELDEN = [['lijst', ['abc', '0abc', 'x1y2z3', '', '!!']], ['prio', ['hoog', 'laag', '', 'midden']], ['datum', ['2026-12-19', '2026-W51', '2026-12', '', 'morgen']],
  ['klaar', ['2026-12-19T10:00', '', 'gisteren']], ['weg', ['2026-12-18T09:30', '']], ['fav', ['1', '', '2']], ['aard', ['actie', 'notitie', '']], ['kleur', ['kobalt', 'roze', '']],
  ['onbekendVeld', ['iets', '', 'anders']], ['constructor', ['c1', 'c2']], ['toString', ['t']], ['soort', ['item']], ['9fout', ['x']]];
const G_TEKST = [['naam', ['Tekst', 'Ander', 'Derde', '', 'a\tb']], ['notitie', ['regel 1\nregel 2', 'x', 'y', '']], ['link.ab12', ['https://voorbeeld.nl/', 'https://voorbeeld.nl/2', 'http://fout', '']]];
const G_VINK = [['vink.0123abcd.1', ['1', '', '0']], ['vink.0123abcd.2', ['1', '']], ['vink.89abcdef.1', ['1', '']], ['vink.0123ABCD.1', ['1']], ['vink.0123abcd.1000', ['1']]];
const G_A2 = [['volgorde', ['abc 1', 'abc 0', '000 12', 'abc 2', '0abc 3', '']]];
/* Een willekeurige `ids` voor een volgorde: ids uit de voorraad (ook dubbel), soms een element dat niet past, soms
   geen rij of een lege rij. */
function genIds(r) {
  if (r() < 0.08) return r.uit([undefined, null, 'abc', 7, {}, []]);
  const ids = [];
  for (let n = 1 + r.tot(5); n > 0; n--) ids.push(r() < 0.15 ? r.uit([null, 7, [], ['abc'], 'AB', '0abc', '000', '', 'ab']) : r.uit(G_IDS));
  return ids;
}
/* Een willekeurige `k` voor een vink: vakjes uit een kleine voorraad (zodat ze elkaar raken, ook twee keer hetzelfde
   vakje met een andere stand), soms een element dat niet past, soms geen rij. */
function genK(r) {
  if (r() < 0.08) return r.uit([undefined, null, 'x', 7, {}, []]);
  const k = [];
  for (let n = 1 + r.tot(4); n > 0; n--) k.push(r() < 0.15 ? r.uit([null, 7, [], ['0123abcd', 1], ['0123abcd', 1, 1, 1], ['0123ABCD', 1, 1], ['0123abc', 1, 1], ['0123abcd', 0, 1], ['0123abcd', 1000, 1], ['0123abcd', '1', 1], ['0123abcd', 1.5, 1], ['0123abcd', 1, 2], ['0123abcd', 1, true], ['0123abcd', 1, '1'], [7, 1, 1]]) : [r.uit(['0123abcd', '89abcdef', '00000000']), 1 + r.tot(3), r.tot(2)]);
  return k;
}
/* Een willekeurige `vt`: meestal een rij sleutels uit dezelfde kleine voorraad als de handelingen (zodat ze elkaar
   raken, ook in een kring), soms met iets wat niet telt (de eigen sleutel, een hogere, geen sleutel, een dubbele), soms
   geen rij en soms niets. */
function genVoort(r) {
  const k = r();
  if (k < 0.2) return undefined;
  if (k < 0.27) return r.uit([null, 'abc', 7, {}, { 0: '1001.' + P1 }]);
  const rij = [];
  for (let n = r() < 0.08 ? 9 + r.tot(8) : r.tot(4); n > 0; n--) rij.push(r() < 0.12 ? r.uit(['x', 5, null, '0.' + P1, '1003.FOUT', '01004.' + P1, '1e3.' + P1, [], '4102444800001.' + P1]) : (1000 + r.tot(12)) + '.' + r.uit([P1, P2, P3, 'omzet']));
  if (rij.length && r() < 0.15) rij.push(rij[0]);
  return rij;
}
function gen(r, n, extra) {
  const tekstvrij = extra === 'gewoon', velden = tekstvrij ? G_VELDEN : G_VELDEN.concat(G_TEKST, G_TEKST, G_VINK, G_A2);
  const acties = (tekstvrij ? [] : ['noem', 'noem', 'noem', 'vink', 'vink', 'vink', 'volgorde', 'volgorde', 'volgorde']).concat(extra === 'onbekend' ? ['vernietig'] : []);
  const uit = [];
  for (let i = 0; i < n; i++) {
    const id = r.uit(G_IDS), h = r() < 0.12 ? r.uit(G_HLC) : 1000 + r.tot(12), p = r() < 0.3 ? r.uit([P1, P2, P3, 'FOUT', '', null, 0, [P1]]) : undefined;
    const kies = () => { const [v, ws] = r.uit(velden); return [v, r() < 0.04 ? 7 : r.uit(ws)]; };
    const metVt = (x, vt) => { if (vt !== undefined) x.vt = vt; return x; };
    if (r() < 0.3) {
      const v = {}, vt = {}; for (let k = r.tot(4); k > 0; k--) { const [n2, w] = kies(); v[n2] = w; if (r() < 0.6) vt[n2] = genVoort(r); }
      uit.push(metVt(nieuw(id, r() < 0.1 ? 'doos' : r.uit(['context', 'map', 'lijst', 'item']), v, h, p), tekstvrij || r() < 0.3 ? undefined : r() < 0.1 ? r.uit([null, [], 'x', 7]) : vt));
    } else if (r() < 0.12) {
      const a = r() < 0.2 || !acties.length ? null : r.uit(acties);
      if (!a) uit.push(r.uit([null, 7, 'zet', [], {}, { a: 7 }]));
      else if (a === 'noem') uit.push(metVt({ a, id, v: r() < 0.85 ? r.uit(G_TEKST)[0] : r.uit(['prio', 'soort', '9x', 'vink.0123abcd.1', 'volgorde', 7, undefined]), h, p, w: r() < 0.1 ? 'x' : undefined }, genVoort(r)));
      else if (a === 'vink') { const x = { a, id, h, p }, k = genK(r); if (k !== undefined) x.k = k; uit.push(x); }
      else if (a === 'volgorde') { const x = { a, o: r() < 0.85 ? r.uit(['abc', '000', '0abc', 'x1y2z3']) : r.uit(['AB', '', 7, undefined, '0', 'abc def']), h, p }, ids = genIds(r); if (ids !== undefined) x.ids = ids; if (r() < 0.1) x.id = id; uit.push(x); }
      else uit.push({ a, id, h });
    } else { const [v, w] = kies(); uit.push(metVt(zet(id, v, w, h, p), tekstvrij || r() < 0.3 ? undefined : genVoort(r))); }
  }
  return uit;
}
/* Het orakel: de stand zonder regelToe en afspelen, rechtstreeks uit de regels. Per id en veld de handeling met de
   hoogste sleutel (bij `soort` de laagste); bij een gelijke sleutel de hoogste waarde in codepunt-volgorde. Voor een
   tekstveld in twee gangen: eerst alle genoemde sleutels verzamelen (de vereniging van elke voort), dan elke tekst
   houden waarvan de sleutel niet genoemd is, zonder dubbelen, de hoogste sleutel en dan de hoogste tekst eerst. */
function orakel(hs) {
  const per = new Map(), tk = new Map();
  const tekstOp = (id, v, w, h, vt) => {
    if (!per.has(id)) per.set(id, {});
    const s = id + '\n' + v; if (!tk.has(s)) tk.set(s, { id, v, teksten: [], genoemd: new Set() });
    const t = tk.get(s); for (const x of vt) t.genoemd.add(x);
    if (w !== undefined && !t.teksten.some((e) => e[0] === w && e[1] === h.h && e[2] === h.p)) t.teksten.push([w, h.h, h.p]);
  };
  const cp = (a, b) => { const x = Array.from(a), y = Array.from(b); for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i].codePointAt(0) - y[i].codePointAt(0); return x.length - y.length; };
  const beter = (a, b, laagste) => (a[1] !== b[1] ? (a[1] > b[1]) !== laagste : a[2] !== b[2] ? (a[2] > b[2]) !== laagste : cp(a[0], b[0]) > 0);
  const zetOp = (id, v, kand, laagste) => { if (!per.has(id)) per.set(id, {}); const vs = per.get(id); if (!Object.prototype.hasOwnProperty.call(vs, v) || beter(kand, vs[v], laagste)) vs[v] = kand; };
  for (const h of hs) {
    if (h.a === 'volgorde') h.ids.forEach((id, n) => zetOp(id, 'volgorde', [h.o + ' ' + (n + 1), h.h, h.p], false));
    else if (h.a === 'noem') tekstOp(h.id, h.v, undefined, h, h.vt);
    else if (h.a === 'vink') { for (const x of h.k) zetOp(h.id, 'vink.' + x[0] + '.' + x[1], [x[2] ? '1' : '', h.h, h.p], false); }
    else if (h.a === 'zet' && isTekstveld(h.v)) tekstOp(h.id, h.v, h.w, h, h.vt);
    else if (h.a === 'zet') zetOp(h.id, h.v, [h.w, h.h, h.p], false);
    else { zetOp(h.id, 'soort', [h.s, h.h, h.p], true); for (const v of Object.keys(h.v)) { if (isTekstveld(v)) tekstOp(h.id, v, h.v[v], h, h.vt[v]); else zetOp(h.id, v, [h.v[v], h.h, h.p], false); } }
  }
  for (const t of tk.values()) {
    const over = t.teksten.filter((e) => !t.genoemd.has(e[1] + '.' + e[2])).sort((a, b) => (a[1] !== b[1] ? b[1] - a[1] : a[2] !== b[2] ? (a[2] < b[2] ? 1 : -1) : cp(b[0], a[0])));
    per.get(t.id)[t.v] = [over, [...t.genoemd].sort()];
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
  const nee = ['ab', 'a1b2c3d4e5f6g', '0ab', 'ABC', 'a-c', 'abc.', 'abc.x', 'abc.2026-13', 'abc.2026-02-30', 'abc.2026.2027.2028.2029', '.2026', '', 'abc def', 7, null, undefined, ['abc'], 'abc' + '.2026'.repeat(100000), 'abc.0000', 'abc.abcd', 'abc.0000-01-01', 'abc.2026-K9', 'abc.2026-k4', 'abc.2026-w51', 'abc.2026-12-19T10:00', 'a1b2c3d4e5f6.2026-12-19.2027-12-19.2028-12-19x'];
  return gelijk(ja.map((x) => idGeldig(x)).concat(nee.map((x) => idGeldig(x))).join(), ja.map(() => true).concat(nee.map(() => false)).join());
});
controle('?-id naar de vorm: 000, 0000, 00000, of één of twee keer 0 voor een id', () => gelijk(['000', '0000', '00000', '0abc', '00abc', '0a1b2c3d4e5f6', '0abc.2026', '00abc.2026-12-19.2027-W01', '00a1b2c3d4e5f6.2026-12-19.2027-12-19.2028-12-19', '00', '000000', '000abc', 'abc', '0ab', '0ABC', '0abc.x', '', 7, '0abc' + '.2026'.repeat(100000)]
  .map((x) => (vraagIdVorm(x) ? 'ja' : '-')).join(''), 'jajajajajajajajaja----------'));
controle('een id met een periode is een geldig id, ook als waarde van een ouderveld; de boom vangt een ouder van de verkeerde soort op (besluit review 11)', () => gelijk([waardeGeldig('lijst', 'abc.2026'), waardeGeldig('map', '0abc.2026-12-19'), waardeGeldig('context', 'abc.x')].join(), 'true,true,false'));
controle('een periode, met gewone rekenkunde: dag, week, maand, kwartaal, jaar; schrikkeljaren en jaren met 53 weken; een jaar loopt van 0001 t/m 9999', () => gelijk(['2026-12-19', '2024-02-29', '2000-02-29', '2011-12-30', '1994-12-31', '0001-01-01', '9999-12-31', '2026-W01', '2026-W53', '2020-W53', '2026-12', '2026-K4', '2026',
  '0001', '0001-W52', '0004-02-29', '2026-K1',
  '2026-02-29', '1900-02-29', '2026-04-31', '2026-00-10', '2026-13-01', '2026-12-00', '2026-12-32', '2025-W53', '2026-W00', '2026-W54', '2026-00', '2026-13', '2026-K0', '2026-K5', '2026-K9', '202', '20266', '2026-1-1', '2026-W1', ' 2026', '2026 ', 'morgen', '', 2026, null,
  '0000', '0000-01-01', '0000-02-29', '0000-W01', '0000-W52', '0000-12', '0000-K1', 'abcd', 'ab12', '20x6', '-026', '+026', '2e03', '0x1f', '    ', 'abcd-01', 'abcd-01-01', 'abcd-W01', 'abcd-K1', '٢٠٢٦',
  '2026-k4', '2026-w51', '2026-K04', '2026-W051', '2026-12-19T10:00', '2026-12-192026-12-19', '2026-W512026-W51', '2026-K42026-K4', '2026-122026-12', '20262026', '2026\n', '\n2026', '2026-12-19\n', '2026-W51\n', '2026-K4\n', '2026-12\n']
  .map((v) => periodeVorm(v) || '-').join(), 'dag,dag,dag,dag,dag,dag,dag,week,week,week,maand,kwartaal,jaar,jaar,week,dag,kwartaal' + ',-'.repeat(61)));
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
  const nee = ['', '9a', '.a', 'a b', 'a-b', 'a_b', 'é', 'a'.repeat(41), 'vink.0123abcd.0', 'vink.0123abcd.1000', 'vink.0123abcd.01', 'vink.0123ABCD.1', 'vink.123.1', 'vink.0123abc.1', 'vink.0123abcde.1', 'vink.0123abcg.1', 'vink.0123abcd', 'link.abc', 'link.abcde', 'link.AB12', 'link.', 7, null];
  return gelijk(ja.map((x) => veldnaamGeldig(x)).concat(nee.map((x) => veldnaamGeldig(x))).join(), ja.map(() => true).concat(nee.map(() => false)).join());
});
controle('tekstvelden: naam, notitie en link.<kenmerk>; linkvolgorde en vinkvelden niet', () => gelijk(['naam', 'notitie', 'link.ab12', 'linkvolgorde', 'vink.0123abcd.1', 'datum', 'namen'].map((v) => (isTekstveld(v) ? 'ja' : '-')).join(''), 'jajaja----'));
/* Per veld van de veldtabel: geldige en ongeldige waarden. Leeg mag overal, behalve bij soort. */
/* Buurwaarden: wat vlak naast een geldige waarde ligt en toch ongeldig is. */
const GEEN_EEN = ['0', '2', '01', '11', 'ja', 'nee', 'true', 'x', ' 1', '1 ', '1\n'];
const GEEN_TIJDSTIP = ['2026-12-19', '2026-W51', '2026-12', '2026', '2026-12-19T10.00', '2026-12-19T10-00', '2026-12-19T1000', '2026-12-19t10:00', '2026-12-19 10:00', '2026-12-19T10:00:00', '2026-12-19T10:00Z', '2026-12-19T10:002026-12-19T10:00', 'x2026-12-19T10:00',
  '2026-12-19T10:00x', '2026-12-19T10:00\n', '\n2026-12-19T10:00', '2026-12-19T24:00', '2026-12-19T10:60', '2026-02-30T10:00', '0000-01-01T10:00', '2026-12-19T1:00', '2026-12-19T10:0'];
const VELDTABEL = [
  ['soort', ['context', 'map', 'lijst', 'item'], ['', 'actie', 'notitie', 'Item', 'doos']],
  ['context', ['abc', '000', '0abc', ''], ['ab', '0', 'ABC', 'a b']], ['map', ['abc', '0abc', '00abc', '0000'], ['000abc', '!']], ['lijst', ['x1y2z3', '00000', 'abc.2026'], ['0ab', 'a.b']],
  ['naam', ['Boodschappen', 'a b', 'a\u00a0b', 'a~b', 'é€\u{1F600}', 'x'.repeat(1000), 'é'.repeat(500), ''], ['regel\neen', 'regel\reen', 'regel\u2028een', 'regel\u2029een', 'a\vb', 'a\tb', 'a\u0000b', 'a\u0085b', 'a\u007fb', 'a\u001fb', 'a\u009fb', 'a\u001eb', 'a\u0080b', 'x'.repeat(1001), 'é'.repeat(501)]],
  ['notitie', ['regel 1\nregel 2', 'x'.repeat(100000), ''], ['x'.repeat(100001), '€'.repeat(33334)]],
  ['link.ab12', ['https://voorbeeld.nl/pad?a=1', 'https://voorbeeld.nl', 'https://voorbeeld.nl?x=1', 'https://voorbeeld.nl#deel', 'https://sub.voorbeeld.co.uk:8443/a%20b/c.html?x=1&y=[2]#deel', 'https://voorbeeld.nl:1/', 'https://voorbeeld.nl:65535/', 'https://voorbeeld.nl:65535', 'https://voorbeeld.nl:00443/', 'https://voorbeeld.nl:0/', 'https://voorbeeld.nl:9999?x',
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
      'https://a_b.nl/', 'https://a.n_l/', 'https://' + 'a'.repeat(64) + '.nl/', 'https://a.' + 'n'.repeat(64) + '/', 'https://voorbeeld.nl:999999/', 'https://voorbeeld.nl:65536/', 'https://voorbeeld.nl:99999/', 'https://voorbeeld.nl:70000', 'https://voorbeeld.nl:/', 'https://voorbeeld.nl:a/', 'https://voorbeeld.nl/\n',
      'https://voorbeeld.nl/' + 'a'.repeat(1980), ' https://voorbeeld.nl/', 'https://voorbeeld.nl/ ', 'https://127.0.0.1/', 'https://192.168.1.1:8080/x', 'https://[::1]/', 'https://voorbeeld.nl\\pad', 'https:/voorbeeld.nl/', 'https//voorbeeld.nl/', 'ftp://voorbeeld.nl/']],
  ['linkvolgorde', ['ab12', 'ab12 cd34 ef56', 'a001 a002 a003 a004 a005 a006 a007 a008 a009', ''], ['ab1', 'ab12  cd34', 'ab12,cd34', 'AB12', ' ab12', 'ab12 ', 'a001 a002 a003 a004 a005 a006 a007 a008 a009 a010', 'ab12' + ' cd34'.repeat(1000000)]],
  ['vink.0123abcd.1', ['1', ''], ['0', 'x', '11', 'aan', 'true', ' 1']],
  ['weg', ['2026-12-19T10:00', '2026-12-19T00:00', '2026-12-19T23:59', '2024-02-29T12:00', '2011-12-30T08:00', ''], ['2026-12-19', '2026-12-19 10:00', '2026-12-19T10:00:00', 'nu', '9999-99-99T99:99', '2026-02-30T10:00', '2026-12-19T24:00', '2026-12-19T10:60', '2026-13-01T10:00', '0000-06-15T12:00', '2026-12-19T10:00 ', ' 2026-12-19T10:00', '2026-12-19t10:00']],
  ['klaar', ['2026-01-02T03:04', ''], ['gisteren', '2026-00-02T03:04'].concat(GEEN_TIJDSTIP)], ['gemaakt', ['2025-11-29T08:15', ''], ['29-11-2025', '2025-11-31T08:15'].concat(GEEN_TIJDSTIP)],
  ['volgorde', ['abc 1', '000 9999', '0abc 12', 'abc.2026-12-19.2027-W01.2028-K1 9999', '00a1b2c3d4e5f6.2026-12-19.2027-12-19.2028-12-19 9999', ''], ['abc', 'abc 0', 'abc 01', 'abc 10000', 'abc  1', ' abc 1', 'ab 1', 'abc 1 ', 'abc -1', 'abc\t1', 'abc\u00a01', 'a'.repeat(5000000) + ' 1']],
  ['kleur', KLEUREN.concat(['']), ['roze', 'Kobalt']],
  ['tags', ['#werk #prive', '#werk', '#privé #日本語 #a_b-c', '#' + 'x'.repeat(50), '#' + '\u{1F600}'.repeat(50), '#\u{1F600}', '#a\u00a0b', '#a\u3000b', '#a\ufeffb', '#a\u00a1b', '#' + 'x'.repeat(48) + ' ' + ('#abcdefgh ').repeat(95).trim(), ('#abcdefgh ').repeat(100).trim() + 'x', ''],
    ['werk', '#werk  #prive', '# werk', '#werk ', ' #werk', '#', '#a#b', '#a\tb', '#a\nb', '#a\rb', '#a\u2028b', '#a\u2029b', '#a\u0000b', '#a\u001fb', '#a\u007fb', '#a\u0080b', '#a\u0085b', '#a\u009fb', '#' + 'x'.repeat(51), '#' + '\u{1F600}'.repeat(51),
      ('#abcdefgh ').repeat(100).trim() + 'xy', ('#abcdefgh ').repeat(101).trim(), '#' + 'é'.repeat(50) + ' ' + ('#' + 'é'.repeat(50) + ' ').repeat(9).trim(), '#' + 'x'.repeat(20000000), ('#a ').repeat(300000).trim()]],
  ['fav', ['1', ''], GEEN_EEN], ['herhaalNa', ['1', ''], GEEN_EEN], ['vast', ['1', ''], GEEN_EEN], ['inbox', ['1', ''], GEEN_EEN], ['volg', ['1', ''], GEEN_EEN], ['permanent', ['1', ''], GEEN_EEN],
  ['prio', ['hoog', 'laag', ''], ['midden', 'Hoog']], ['aard', ['actie', 'notitie', ''], ['item', 'taak']],
  ['datum', ['2026-12-19', '2026-W51', '2026-12', '2026-K4', '2026', '2011-12-30', '1994-12-31', '1993-08-21', '1844-12-31', '0001-01-01', ''], ['2026-02-30', '2026-13', '2026-K5', '2026-K9', '2026-W54', '19-12-2026', 'morgen', 'abcd', '0000', '0000-06-15', '2026-12-19T10:00', '2026-12-19T00:00', '2026-k4', '2026-w51', '2026-12-19 ', '2026-12-192026-12-19', '20262026']],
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
  for (const s of ['context', 'map', 'lijst', 'item']) for (const [v, ja] of VELDTABEL) if (v !== 'soort' && !isTekstveld(v) && v.indexOf('vink.') !== 0) { const r = handelingLees(nieuw('abc', s, { [v]: ja[0] }, 5), P1); if (!r.h || r.vervallen.length || r.h.v[v] !== ja[0]) mis.push(s + '/' + v); }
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
controle('de redenen in een vaste volgorde: eerst de sleutel, dan het id (bij een volgorde: de ouder, de ids, geen id), dan de veldnaam, dan de waarde', () => gelijk([lees({ a: 'noem', id: 'abc', h: 0 }), lees({ a: 'noem', id: '0abc', h: 5 }), lees(zet('0abc', '9x', 7, 0)), lees(zet('0abc', '9x', 7, 5)), lees(zet('abc', '9x', 7, 5)), lees(zet('abc', 'soort', 7, 5)),
  lees(zet('abc', 'volgorde', 7, 5)), lees(zet('abc', 'prio', 7, 5)), lees({ a: 'vink', id: '0abc', h: 5 }), lees({ a: 'volgorde', o: 'AB', h: 0 }), lees({ a: 'volgorde', o: 'AB', ids: 7, h: 5 }), lees({ a: 'volgorde', o: '000', ids: 7, h: 5 }), lees({ a: 'volgorde', o: '000', ids: ['AB'], h: 5 })].join(' | '),
  'sleutel | id | sleutel | id | veldnaam | soort alleen bij nieuw | waarde | waarde | id | sleutel | ouder | ids | geen id'));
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
controle('niets is nog "nog niet gebouwd": het veld volgorde geldt in een zet en in een nieuw, met de vorm van de veldtabel; tekst, noem, vinkvelden en vink gelden (V6, V8)', () => gelijk([lees(zet('abc', 'volgorde', '000 1', 5)), lees(zet('abc', 'volgorde', '', 5)), lees(zet('abc', 'volgorde', 'abd 9999', 5)), lees(zet('abc', 'volgorde', '0abd 12', 5)),
  lees(zet('abc', 'volgorde', 'abd 0', 5)), lees(zet('abc', 'volgorde', 'abd 10000', 5)), lees(zet('abc', 'volgorde', 'abd 01', 5)), lees(zet('abc', 'volgorde', 'abd  1', 5)), lees(zet('abc', 'volgorde', 'AB 1', 5)), lees(zet('abc', 'volgorde', 'abd', 5)), lees(zet('abc', 'naam', 'Tekst', 5)),
  lees(zet('abc', 'vink.0123abcd.1', '1', 5)), lees({ a: 'noem', id: 'abc', v: 'naam', vt: ['4.' + P1], h: 5 }), lees({ a: 'vink', id: 'abc', k: [], h: 5 }), lees(nieuw('abc', 'item', { naam: 'Tekst', prio: 'hoog', 'vink.0123abcd.1': '1', volgorde: '000 1' }, 5)), lees(nieuw('abc', 'item', { volgorde: 'x' }, 5)),
  String(handelingLees(zet('abc', 'volgorde', '000 1', 5, P1), P1).h.vt)].join(' | '), 'ok | ok | ok | ok | waarde | waarde | waarde | waarde | waarde | waarde | ok | ok | ok | geen vakje | ok | ok zonder volgorde:waarde | undefined'));
controle('een logbestand lezen: wat geldt (met de plek in het bestand), wat verviel (met plek, veld en reden), en de rommel geteld; rommel laat de rest gelden', () => {
  const r = handelingenLees([zet('abc', 'prio', 'hoog', 5), zet('0abc', 'prio', 'hoog', 6), nieuw('abd', 'item', { prio: 'x', fav: '1' }, 7), null, 'zet', zet('abd', 'prio', 'laag', 8)], P1);
  return gelijk(JSON.stringify([r.toepasbaar, r.hs.map((h) => h.a + h.h + '@' + h.i), r.vervallen, r.rommel]),
    JSON.stringify([true, ['zet5@0', 'nieuw7@2', 'zet8@5'], [{ i: 1, veld: '', reden: 'id' }, { i: 2, veld: 'prio', reden: 'waarde' }, { i: 3, veld: '', reden: 'geen handeling' }, { i: 4, veld: '', reden: 'geen handeling' }], 2]));
});
controle('een logbestand met een onbekende actie hoort bij een nieuwere versie: niet toepasbaar, en er komt geen enkele handeling terug (regel A7)', () => {
  const r = handelingenLees([zet('abc', 'prio', 'hoog', 5), { a: 'vernietig', id: 'abc', h: 8 }, nieuw('abd', 'item', {}, 9)], P1), r2 = handelingenLees([zet('abc', 'prio', 'hoog', 5), { a: 'volgorde', o: '000', ids: [], h: 6 }, { a: 'vernietig' }], P1);
  const r3 = handelingenLees([zet('0abc', 'prio', 'hoog', 5), nieuw('abd', 'item', { prio: 'x' }, 6), { a: 'vernietig', id: 'abc', h: 8 }, null], P1);
  return gelijk(JSON.stringify([r.toepasbaar, r.hs.length, r.vervallen, r2.toepasbaar, r2.hs.length, r3.vervallen, r3.rommel]), JSON.stringify([false, 0, [{ i: 1, veld: '', reden: 'onbekende actie' }], false, 0,
    [{ i: 0, veld: '', reden: 'id' }, { i: 1, veld: 'prio', reden: 'waarde' }, { i: 2, veld: '', reden: 'onbekende actie' }, { i: 3, veld: '', reden: 'geen handeling' }], 1]));
});
controle('een actie die deze versie niet kent, is altijd een onbekende actie, ook als het woord op een bestaande lijkt', () => gelijk(['instelling', 'vernietig', 'verwijder', 'Nieuw', 'ZET', 'zet ', ' zet', 'nieuw2', 'zetten', '', 'constructor', 'toString', '__proto__']
  .map((a) => lees({ a, id: 'abc', v: 'prio', w: 'hoog', s: 'item', h: 5 })).join('|'), Array(13).fill('onbekende actie').join('|')));
controle('niets houdt een logbestand nog tegen behalve een onbekende actie: volgorde, tekst en vinkjes gelden, en wat vervalt, vervalt alleen zelf (V8)', () => {
  const goed = zet('abc', 'prio', 'hoog', 5), vormen = [zet('abc', 'volgorde', '000 1', 6), { a: 'volgorde', o: '000', ids: ['abd'], h: 6 }, nieuw('abd', 'item', { volgorde: '000 1', prio: 'hoog' }, 6), { a: 'volgorde', o: '000', ids: [], h: 6 }, zet('abc', 'volgorde', 'x', 6)];
  const uit = vormen.map((x) => { const r = handelingenLees([goed, x, goed], P1); return [r.toepasbaar, r.hs.length, r.vervallen.map((v) => v.i + ':' + v.reden).join('+')].join(); });
  const tekstMag = handelingenLees([goed, zet('abc', 'naam', 'Tekst', 6), { a: 'noem', id: 'abc', v: 'naam', vt: ['4.' + P1], h: 7 }, nieuw('abd', 'item', { notitie: 'x' }, 8), { a: 'noem', id: 'abc', v: 'vink.0123abcd.1', vt: ['4.' + P1], h: 7 },
    zet('abc', 'vink.0123abcd.1', '1', 6), { a: 'vink', id: 'abc', k: [['0123abcd', 2, 1]], h: 6 }, { a: 'vink', id: 'abc', k: [], h: 6 }, nieuw('abe', 'item', { prio: 'hoog', 'vink.0123abcd.1': '1' }, 6)], P1);
  return gelijk(uit.join(' ') + ' | ' + [tekstMag.toepasbaar, tekstMag.hs.length, tekstMag.vervallen.map((x) => x.reden).join('+')].join(), 'true,3, true,3, true,3, true,2,1:geen id true,2,1:waarde | true,7,geen tekstveld+geen vakje');
});
controle('wat geen rij is, is geen logbestand: niet toepasbaar, zonder uitzondering', () => gelijk([null, undefined, 'tekst', 7, {}, { length: 2 }].map((x) => { const r = handelingenLees(x, P1); return r.toepasbaar + '/' + r.hs.length + '/' + r.vervallen[0].reden; }).join(), Array(6).fill('false/0/geen rij').join()));
controle('een leeg logbestand is toepasbaar en geeft niets', () => gelijk(JSON.stringify(handelingenLees([], P1)), JSON.stringify({ toepasbaar: true, hs: [], vervallen: [], rommel: 0, overgeslagen: 0, overgeslagenBij: [] })));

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
    veldNamen(r), isVolledig(r), recordVan(standNieuw(), undefined, 'abc') === undefined, recordVan(standNieuw(), null, 'abc') === undefined]), JSON.stringify(['', '', null, null, [], [], '', null, 'hoog', [5, P1], ['aard', 'datum', 'prio', 'soort'], true, true, true]));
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
  return gelijk([veld(s, 'abc', 'constructor'), veld(s, 'abc', 'toString'), veld(s, 'abd', 'hasOwnProperty'), veld(s, 'abd', 'valueOf'), veld(s, 'abd', 'constructor'), Object.prototype.toString.call(I(s.get('abc')).velden)].join(' '),
    ['c|5|' + P1, 't|6|' + P1, 'h|7|' + P1, 'v|7|' + P1, '(geen)', '[object Map]'].join(' '));
});
controle('toepassen wijzigt nooit wat het kreeg: een nieuw record met het id van de handeling, of hetzelfde record als er niets verandert (regel A9)', () => {
  const [a, b, c] = gelezen([nieuw('abc', 'item', { prio: 'hoog' }, 5), zet('abc', 'prio', 'laag', 4), zet('abc', 'prio', 'laag', 6)]).map(bevries);
  const r1 = bevries(regelToe(undefined, a)), een = (r) => tekst(new Map([[r.id, r]])), voor = een(r1), r2 = regelToe(r1, b), r3 = regelToe(r1, a), r4 = regelToe(r1, c), r5 = regelToe(null, bevries(gelezen([zet('kk9', 'prio', 'hoog', 5)])[0]));
  return gelijk([r1.id, r2 === r1, r3 === r1, r4 !== r1, een(r1) === voor, veld(new Map([['abc', r4]]), 'abc', 'prio'), r4.id, I(r4).velden !== I(r1).velden, r5.id, Object.keys(r4).sort().join('+'), veldNamen(r1).sort().join('+')].join(),
    'abc,true,true,true,true,laag|6|' + P1 + ',abc,true,kk9,id,prio+soort');
});
controle('afspelen laat de stand met rust en geeft een laag met alleen wat veranderde, plus de ids die veranderden; een ongewijzigd record staat niet in de laag', () => {
  const s0 = bevries(speel([nieuw('abc', 'item', { prio: 'hoog' }, 5), nieuw('abd', 'item', {}, 5), nieuw('kk9', 'item', {}, 5)])), voor = tekst(s0);
  const u = afspelen(s0, bevries(gelezen([zet('abc', 'prio', 'laag', 6), zet('abd', 'prio', 'laag', 1), nieuw('abd', 'item', {}, 5), zet('x1y2z3', 'fav', '1', 7)])));
  const n = metLaag(s0, u.laag);
  return gelijk([tekst(s0) === voor, [...u.laag.keys()].sort().join(), u.gewijzigd.slice().sort().join(), n !== s0, n.get('kk9') === s0.get('kk9'), n.get('abc') !== s0.get('abc'), veld(n, 'abc', 'prio'), veld(n, 'abd', 'prio'), n.size, s0.size,
    ].join(),
    'true,abc,abd,x1y2z3,abc,abd,x1y2z3,true,true,true,laag|6|' + P1 + ',laag|1|' + P1 + ',4,3');
});
/* De stand, de ronde en de wachtlaag (besluit review 12 en 13). */
const standVan = (ruwe, p) => { const st = standNieuw(); standBijwerken(st, rondeVan(st, gelezen(ruwe, p))); return st; };
const beeld = (st, laag) => tekst(momentopname(st, laag));
controle('een stand heeft records en een telling; een ronde verandert de stand niet; standBijwerken werkt hem op zijn plek bij (dezelfde stand en dezelfde Map terug) en telt één op', () => {
  const st = standVan([nieuw('abc', 'item', { prio: 'hoog' }, 5), nieuw('abd', 'item', {}, 5)]), records = R(st), abd = records.get('abd'), abc = records.get('abc'), voor = tekst(records);
  const r = rondeVan(st, gelezen([zet('abc', 'prio', 'laag', 9), zet('kk9', 'fav', '1', 9), zet('abd', 'prio', 'x', 9)])), tussen = tekst(R(st)) === voor && T(st) === 1, terug = standBijwerken(st, r);
  return gelijk([tussen, terug === st, R(st) === records, T(st), records.get('abd') === abd, records.get('abc') !== abc, records.get('abc') === R(r).get('abc'), veld(records, 'abc', 'prio'), records.size, veldWaarde(abc, 'prio'),
    r.gewijzigd.slice().sort().join('+'), [...R(r).keys()].sort().join('+'), T(standNieuw()), R(standNieuw()).size].join(), 'true,true,true,2,true,true,true,laag|9|' + P1 + ',3,hoog,abc+kk9,abc+kk9,0,0');
});
controle('een ronde kan precies één keer verwerkt worden, en alleen in de stand en bij de telling waarop hij berekend is', () => {
  const st = standVan([nieuw('abc', 'item', {}, 5)]), ander = standVan([nieuw('abc', 'item', {}, 5)]), r1 = rondeVan(st, gelezen([zet('abc', 'prio', 'hoog', 6)])), r2 = rondeVan(st, gelezen([zet('abc', 'datum', '2026', 7)]));
  const a = gooit(() => standBijwerken(ander, r1)); standBijwerken(st, r1);
  const b = gooit(() => standBijwerken(st, r1)), c = gooit(() => standBijwerken(st, r2)), d = gooit(() => momentopname(st, r2));
  return gelijk([a, b, c, d, veld(R(st), 'abc', 'datum'), T(st)].join(' | '), 'de ronde is verouderd: de sta | de ronde is verouderd: de sta | de ronde is verouderd: de sta | de ronde is verouderd: de sta | (geen) | 2');
});
controle('een wachtlaag kan nooit in de stand verwerkt worden, ook niet nagemaakt; wat geen stand, ronde of wachtlaag van de kern is, wordt geweigerd', () => {
  const st = standVan([nieuw('abc', 'item', {}, 5)]), laag = wachtlaagVan(st, gelezen([zet('abc', 'datum', '2026', 10)])), r = rondeVan(st, []);
  return gelijk([gooit(() => standBijwerken(st, laag)), gooit(() => standBijwerken(st, { stand: st, telling: T(st), records: new Map(), gewijzigd: [], gelijkeSleutels: 0 })), gooit(() => standBijwerken(st, Object.assign({}, r))),
    gooit(() => standBijwerken({ records: new Map(), telling: 0 }, r)), gooit(() => rondeVan(new Map(), [])), gooit(() => wachtlaagVan({ records: new Map(), telling: 0 }, [])), gooit(() => recordVan(st, r, 'abc')), gooit(() => recordVan(st, { records: new Map() }, 'abc')),
    gooit(() => momentopname(st, { stand: st, telling: T(st), records: new Map() })), gooit(() => wachtlaagErbij(st, r, [])), gooit(() => recordVan(new Map(), null, 'abc')), gooit(() => momentopname(new Map())), T(st), veld(R(st), 'abc', 'datum')].join(' | '),
    ['alleen een ronde van rondeVan', 'alleen een ronde van rondeVan', 'alleen een ronde van rondeVan', 'dit is geen stand van standNi', 'dit is geen stand van standNi', 'dit is geen stand van standNi', 'dit is geen wachtlaag van wac', 'dit is geen wachtlaag van wac',
      'dit is geen wachtlaag van wac', 'dit is geen wachtlaag van wac', 'dit is geen stand van standNi', 'dit is geen stand van standNi', 1, '(geen)'].join(' | '));
});
controle('een momentopname: de stand alleen, met de wachtlaag erin, of met een nog niet verwerkte ronde erin (gelijk aan de stand na het verwerken); altijd een nieuwe Map, de stand blijft zoals hij was', () => {
  const st = standVan([nieuw('abc', 'item', { prio: 'hoog' }, 5), nieuw('abd', 'item', {}, 5)]), voor = tekst(R(st)), laag = wachtlaagVan(st, gelezen([zet('abc', 'datum', '2026', 10), zet('kk9', 'fav', '1', 10)])), r = rondeVan(st, gelezen([zet('abd', 'prio', 'laag', 8), zet('x1y2z3', 'fav', '1', 8)], P2));
  const kaal = momentopname(st), metL = momentopname(st, laag), metR = momentopname(st, r), ongewijzigd = tekst(R(st)) === voor && R(st).size === 2; standBijwerken(st, r);
  return gelijk([tekst(kaal) === voor, kaal !== R(st), [...metL.keys()].sort().join('+'), veld(metL, 'abc', 'datum'), veld(metL, 'abd', 'prio'), [...metR.keys()].sort().join('+'), veld(metR, 'abd', 'prio'), veld(metR, 'abc', 'datum'), ongewijzigd, tekst(metR) === tekst(R(st))].join(),
    'true,true,abc+abd+kk9,2026|10|' + P1 + ',(geen),abc+abd+x1y2z3,laag|8|' + P2 + ',(geen),true,true');
});
controle('een wachtlaag of ronde van een andere stand wordt geweigerd, ook als de telling toevallig gelijk is', () => {
  const st = standVan([nieuw('abc', 'item', {}, 5)]), ander = standVan([nieuw('abc', 'item', { prio: 'hoog' }, 5)]), laag = wachtlaagVan(ander, gelezen([zet('abc', 'datum', '2026', 10)])), r = rondeVan(ander, gelezen([zet('abc', 'datum', '2026', 10)]));
  return gelijk([T(st) === T(ander), gooit(() => recordVan(st, laag, 'abc')), gooit(() => momentopname(st, laag)), gooit(() => wachtlaagErbij(st, laag, [])), gooit(() => momentopname(st, r)), gooit(() => standBijwerken(st, r)), gooit(() => recordVan(ander, laag, 'abc'))].join(' | '),
    'true | de wachtlaag is verouderd: bo | de wachtlaag is verouderd: bo | de wachtlaag is verouderd: bo | de ronde is verouderd: de sta | de ronde is verouderd: de sta | geen fout');
});
controle('de eerste valkuil is dicht: na een logbestand van een ander profiel is de oude wachtlaag verouderd en geeft hij een fout; opnieuw opgebouwd staan beide wijzigingen er', () => {
  const st = standVan([nieuw('abc', 'item', { prio: 'hoog' }, 5)]), wachtend = gelezen([zet('abc', 'datum', '2026', 10)]), oud = wachtlaagVan(st, wachtend), goed0 = veldWaarde(recordVan(st, oud, 'abc'), 'datum');
  standBijwerken(st, rondeVan(st, gelezen([zet('abc', 'prio', 'laag', 8)], P2)));
  const fouten = [gooit(() => recordVan(st, oud, 'abc')), gooit(() => momentopname(st, oud)), gooit(() => wachtlaagErbij(st, oud, [])), gooit(() => standBijwerken(st, oud))], nieuwL = wachtlaagVan(st, wachtend), rec = recordVan(st, nieuwL, 'abc');
  return gelijk([goed0, fouten.join(' | '), veldWaarde(rec, 'prio'), veldSleutel(rec, 'prio').join('.'), veldWaarde(rec, 'datum'), veld(R(st), 'abc', 'datum')].join(' / '),
    '2026 / de wachtlaag is verouderd: bo | de wachtlaag is verouderd: bo | de wachtlaag is verouderd: bo | alleen een ronde van rondeVan / laag / 8.' + P2 + ' / 2026 / (geen)');
});
controle('de tweede valkuil is dicht: binnenkomende handelingen kunnen niet bovenop de wachtlaag in de stand komen; de wachtende handelingen houden hun voorlopige sleutel buiten de stand', () => {
  const st = standVan([nieuw('abc', 'item', {}, 5)]), wachtend = gelezen([zet('abc', 'datum', '2026', 10)]), laag = wachtlaagVan(st, wachtend), binnen = gelezen([zet('abc', 'prio', 'hoog', 8)], P2);
  const samen = wachtlaagErbij(st, laag, binnen), poging = gooit(() => standBijwerken(st, samen)); standBijwerken(st, rondeVan(st, binnen));
  return gelijk([poging, veld(R(st), 'abc', 'datum'), veld(R(st), 'abc', 'prio'), veldWaarde(recordVan(st, wachtlaagVan(st, wachtend), 'abc'), 'datum')].join(' | '), 'alleen een ronde van rondeVan | (geen) | hoog|8|' + P2 + ' | 2026');
});
controle('een wachtende handeling krijgt bij het samenstellen een andere sleutel: de wachtlaag opnieuw opbouwen geeft de nieuwe sleutel; erbij toepassen op de oude laag laat de oude staan (daarom: opnieuw opbouwen)', () => {
  const st = standVan([nieuw('abc', 'item', {}, 5)]), voorlopig = gelezen([zet('abc', 'datum', '2026', 10), zet('abd', 'prio', 'hoog', 10)]), definitief = gelezen([zet('abc', 'datum', '2026', 7), zet('abd', 'prio', 'hoog', 7)]);
  const oud = wachtlaagVan(st, voorlopig), erbij = wachtlaagErbij(st, oud, definitief), goedL = wachtlaagVan(st, definitief);
  return gelijk([veld(R(erbij), 'abc', 'datum'), veld(R(goedL), 'abc', 'datum'), veld(R(goedL), 'abd', 'prio'), [...R(goedL).keys()].sort().join(), goedL.gewijzigd.slice().sort().join(), beeld(st, goedL) === tekst(pas(R(st), definitief))].join(' '),
    ['2026|10|' + P1, '2026|7|' + P1, 'hoog|7|' + P1, 'abc,abd', 'abc,abd', 'true'].join(' '));
});
controle('wachtlaagVan geeft alleen wat afwijkt en laat de stand zoals hij was; zonder wachtende handelingen een lege laag; wachtlaagErbij laat de oude laag zoals hij was en deelt de ongewijzigde records', () => {
  const st = standVan([nieuw('abc', 'item', { prio: 'hoog' }, 5), nieuw('abd', 'item', {}, 5)]), voor = tekst(R(st)), l = wachtlaagVan(st, gelezen([zet('abc', 'prio', 'laag', 9), zet('abd', 'soort', 'x', 9), zet('kk9', 'fav', '1', 9)])), leeg = wachtlaagVan(st, []);
  const lvoor = tekst(R(l)), l2 = wachtlaagErbij(st, l, gelezen([zet('abc', 'datum', '2026', 9), zet('x1y2z3', 'fav', '1', 9)]));
  return gelijk([tekst(R(st)) === voor, T(st), [...R(l).keys()].sort().join('+'), R(leeg).size, tekst(R(l)) === lvoor, l2 !== l, [...R(l2).keys()].sort().join('+'), l2.gewijzigd.slice().sort().join('+'), R(l2).get('kk9') === R(l).get('kk9'),
    veld(R(l2), 'abc', 'prio'), veld(R(l2), 'abc', 'datum'), recordVan(st, l2, 'abd') === R(st).get('abd'), recordVan(st, l2, 'abc') === R(l2).get('abc'), recordVan(st, l2, 'bestaatniet')].join(),
    'true,1,abc+kk9,0,true,true,abc+kk9+x1y2z3,abc+x1y2z3,true,laag|9|' + P1 + ',2026|9|' + P1 + ',true,true,');
});
controle('een vreemd logbestand, de wachtrij en nieuwe eigen wijzigingen in elke volgorde van binnenkomst: wat de gebruiker ziet is de stand van alles in één keer, en de stand zelf bevat alleen wat verstuurd of binnengekomen is: 150 runs', () => {
  for (let i = 0; i < 150; i++) {
    const r = toeval(ZAAD + 4700 + i), alles = handelingenLees(gen(r, 90), P1).hs, st = standNieuw(); let wachtend = [], laag = wachtlaagVan(st, []), inStand = [], stappen = 0;
    for (let k = 0; k < alles.length;) {
      const n = 1 + r.tot(6), stuk = alles.slice(k, k + n), keuze = r.tot(3); k += n; stappen++;
      if (keuze === 0) { standBijwerken(st, rondeVan(st, stuk)); inStand = inStand.concat(stuk); laag = wachtlaagVan(st, wachtend); } // een vreemd logbestand: de stand verandert, de wachtlaag opnieuw
      else if (keuze === 1) { wachtend = wachtend.concat(stuk); laag = wachtlaagErbij(st, laag, stuk); } // een eigen wijziging: erbij op de wachtlaag van dezelfde stand
      else { wachtend = wachtend.concat(stuk); standBijwerken(st, rondeVan(st, wachtend)); inStand = inStand.concat(wachtend); wachtend = []; laag = wachtlaagVan(st, wachtend); } // verstuurd: het eigen logbestand gaat de stand in
      const zaad = 'ZAAD=' + (ZAAD + 4700 + i) + ' na ' + k + ' handelingen (stap ' + keuze + ')';
      if (beeld(st, laag) !== tekst(pas(new Map(), alles.slice(0, k)))) return zaad + ': het beeld klopt niet';
      if (tekst(R(st)) !== tekst(pas(new Map(), inStand))) return zaad + ': de stand bevat iets anders dan wat verstuurd of binnengekomen is';
      for (const id of R(laag).keys()) if (recordVan(st, laag, id) !== R(laag).get(id)) return zaad + ': recordVan wijkt af voor ' + id;
    }
    if (T(st) < 1 || stappen < 5) return 'ZAAD=' + (ZAAD + 4700 + i) + ': de run deed te weinig (' + stappen + ' stappen)';
  }
  return true;
});
/* == Tekst (regeltabel D3, P en Q; stap A2a) == */
const tz = (id, v, w, h, vt, p) => Object.assign(zet(id, v, w, h, p), vt === undefined ? {} : { vt });
const noem = (id, v, vt, h, p) => Object.assign({ a: 'noem', id, v, h }, vt === undefined ? {} : { vt }, p ? { p } : {});
const sk = (h, p) => h + '.' + (p || P1);
/* Een tekstveld kort: de geldende tekst met zijn sleutel; de andere versies; de genoemde sleutels. */
const tv = (stand, id, v) => { const r = stand.get(id), k = veldSleutel(r, v); return (k ? veldWaarde(r, v) + '@' + k.join('.') : '(leeg)') + ' | ' + andereVersies(r, v).map((e) => e[0] + '@' + e[1] + '.' + e[2]).join(',') + ' | ' + genoemdeSleutels(r, v).join(','); };
const alleVolgordes = (rij) => (rij.length < 2 ? [rij] : rij.flatMap((x, i) => alleVolgordes(rij.slice(0, i).concat(rij.slice(i + 1))).map((r) => [x].concat(r))));
const opGetal = (rij) => rij.slice().sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || (a < b ? -1 : a > b ? 1 : 0)); // sleutels in tekst: eerst de hlc als getal
const leesVol = (ruw, p) => { const r = handelingLees(ruw, p || P1); return (r.h ? 'ok' : r.reden) + ':' + (r.h && r.h.vt ? (Array.isArray(r.h.vt) ? opGetal(r.h.vt).join('+') : Object.keys(r.h.vt).map((n) => n + '=' + opGetal(r.h.vt[n]).join('+')).join(';')) : '-') + ':' + r.overgeslagen; };
const tekstdeel = (rec, v) => I(rec).tekst.get(v); // deze regel zelf: alleen om te zien wat gedeeld en wat bevroren is
controle('tekst: T1, dan T2 en T3 die allebei op T1 voortbouwen, in elke volgorde en ook dubbel: T3 is de geldende, T2 een andere versie, T1 is genoemd en weg (D3, J)', () => {
  const T = [tz('abc', 'naam', 'een', 5), tz('abc', 'naam', 'twee', 6, [sk(5)]), tz('abc', 'naam', 'drie', 7, [sk(5)], P2)], uit = new Set();
  for (const v of alleVolgordes(T)) { uit.add(tv(speel(v), 'abc', 'naam')); uit.add(tv(speel(v.concat(v)), 'abc', 'naam')); let s = new Map(); for (const x of v) s = speel([x], P1, s); uit.add(tv(s, 'abc', 'naam')); }
  return gelijk([...uit].join(' || '), 'drie@7.' + P2 + ' | twee@6.' + P1 + ' | ' + sk(5));
});
controle('tekst: een tekst waarvan de sleutel al genoemd is, wordt nooit bewaard, ook niet als hij later (opnieuw) binnenkomt; zijn eigen voort telt wel en het record ontstaat (P5, Q6, P8)', () => {
  const s1 = speel([tz('abc', 'naam', 'twee', 6, [sk(5)]), tz('abc', 'naam', 'een', 5)]), s2 = speel([tz('abc', 'naam', 'twee', 6, [sk(5)]), tz('abc', 'naam', 'een', 5), tz('abc', 'naam', 'een', 5)]);
  const s3 = speel([noem('kk9', 'notitie', [sk(5)], 9), tz('kk9', 'notitie', 'oud', 5, [sk(3), sk(2)])]), r = s3.get('kk9');
  return gelijk([tv(s1, 'abc', 'naam'), tv(s2, 'abc', 'naam'), tv(s3, 'kk9', 'notitie'), isVolledig(r), veldNamen(r).join(), veldWaarde(r, 'notitie'), veldSleutel(r, 'notitie')].join(' || '),
    ['twee@6.' + P1 + ' |  | ' + sk(5), 'twee@6.' + P1 + ' |  | ' + sk(5), '(leeg) |  | ' + [sk(2), sk(3), sk(5)].join(), 'false', 'notitie', '', ''].join(' || '));
});
controle('tekst: een andere versie weggooien is een noem; een gewone opslag haalt een andere versie nooit weg (D3)', () => {
  const basis = [nieuw('abc', 'item', { naam: 'een' }, 5), tz('abc', 'naam', 'twee', 6, [sk(5)]), tz('abc', 'naam', 'drie', 7, [sk(5)], P2)];
  const opslag = speel(basis.concat([tz('abc', 'naam', 'vier', 9, [sk(7, P2)])])), weg = speel(basis.concat([noem('abc', 'naam', [sk(6)], 9)]));
  return gelijk([tv(opslag, 'abc', 'naam'), tv(weg, 'abc', 'naam'), isVolledig(weg.get('abc'))].join(' || '), ['vier@9.' + P1 + ' | twee@6.' + P1 + ' | ' + [sk(5), sk(7, P2)].join(), 'drie@7.' + P2 + ' |  | ' + [sk(5), sk(6)].join(), 'true'].join(' || '));
});
controle('tekst: twee verschillende teksten met dezelfde sleutel blijven allebei, de hoogste in codepunt-volgorde geldt; dezelfde tekst twee keer is één tekst; een sleutel noemen haalt alle teksten met die sleutel weg (Q1, Q2)', () => {
  const twee = [tz('abc', 'notitie', 'appel', 7, [], 'omzet'), tz('abc', 'notitie', 'peer', 7, [], 'omzet'), tz('abc', 'notitie', 'peer', 7, [], 'omzet'), tz('abc', 'notitie', '\u{1F600}', 7, [], 'omzet'), tz('abc', 'notitie', '\uFFFD', 7, [], 'omzet')];
  const uit = new Set(alleVolgordes(twee.slice(0, 4)).map((v) => tv(speel(v.concat([twee[4]])), 'abc', 'notitie')));
  const opslaan = speel(twee.slice(0, 2).concat([tz('abc', 'notitie', 'peer en druif', 9, [sk(7, 'omzet')])])), weggooien = speel(twee.slice(0, 2).concat([noem('abc', 'notitie', [sk(7, 'omzet')], 9)]));
  return gelijk([[...uit].join(' ## '), tv(opslaan, 'abc', 'notitie'), tv(weggooien, 'abc', 'notitie')].join(' || '),
    ['\u{1F600}@7.omzet | \uFFFD@7.omzet,peer@7.omzet,appel@7.omzet | ', 'peer en druif@9.' + P1 + ' |  | 7.omzet', '(leeg) |  | 7.omzet'].join(' || '));
});
controle('tekst: de volgorde van de andere versies: de hoogste sleutel eerst (hlc als getal, dan het profiel), bij een gelijke sleutel de hoogste tekst eerst (Q2)', () => {
  const T = [tz('abc', 'naam', 'a', 9), tz('abc', 'naam', 'b', 10), tz('abc', 'naam', 'c', 10, [], P2), tz('abc', 'naam', 'd', 100), tz('abc', 'naam', 'e', 10, [], P2), tz('abc', 'naam', '', 10)], uit = new Set();
  for (let i = 0; i < 30; i++) uit.add(tv(speel(toeval(ZAAD + i).schud(T)), 'abc', 'naam'));
  return gelijk([...uit].join(' ## '), 'd@100.' + P1 + ' | e@10.' + P2 + ',c@10.' + P2 + ',b@10.' + P1 + ',@10.' + P1 + ',a@9.' + P1 + ' | ');
});
controle('tekst: een verwijzing telt alleen als het een sleutel is die lager is dan de eigen sleutel; de rest wordt overgeslagen en geteld, een dubbele telt één keer en is geen fout; de tekst zelf geldt altijd (P3)', () => gelijk([
  leesVol(tz('abc', 'naam', 'x', 10, [sk(9), sk(10), sk(11), sk(10, P2), sk(10, '9zzzzzzz'), sk(9, P3), sk(9)])),
  leesVol(tz('abc', 'naam', 'x', 10, ['x', '', 5, null, undefined, [], {}, '09.' + P1, '9', '9.', '9.FOUT', '+9.' + P1, '9e0.' + P1, '0.' + P1, '4102444800001.' + P1, ' ' + sk(9), sk(9) + ' ', sk(9) + '\n', '9.omzet'])),
  leesVol(tz('abc', 'naam', 'x', 10, [sk(10)])), leesVol(tz('abc', 'naam', 'x', 10, Array.from({ length: 20 }, (_, i) => sk(1 + (i % 5))))), leesVol(tz('abc', 'naam', 'x', 1, [sk(1), sk(2)])), leesVol(tz('abc', 'naam', 'x', 10, [sk(9)], P2), P1)].join(' || '),
  ['ok:' + [sk(9), sk(9, P3), sk(10, '9zzzzzzz')].join('+') + ':3', 'ok:9.omzet:18', 'ok::1', 'ok:' + [1, 2, 3, 4, 5].map((h) => sk(h)).join('+') + ':0', 'ok::2', 'ok:' + sk(9) + ':0'].join(' || ')));
controle('tekst: de vt ontbreekt of is geen rij: de tekst geldt met een lege voort; geen rij telt als één overgeslagen (P2, Q5); een vt bij een gewoon veld wordt overgeslagen en niet geteld (Q4)', () => {
  const gewoon = handelingLees(tz('abc', 'prio', 'hoog', 10, [sk(9), 'x']), P1), geenRij = [null, 'abc', 7, {}, { 0: sk(9), length: 1 }, true].map((vt) => leesVol(tz('abc', 'notitie', 'x', 10, vt)));
  return gelijk([leesVol(tz('abc', 'notitie', 'x', 10)), leesVol(tz('abc', 'notitie', 'x', 10, [])), geenRij.join(','), gewoon.h.vt === undefined, gewoon.overgeslagen, Object.keys(gewoon.h).join('+')].join(' || '), ['ok::0', 'ok::0', Array(6).fill('ok::1').join(','), 'true', '0', 'a+id+v+w+h+p'].join(' || '));
});
controle('tekst: een nieuw met tekstvelden: de voort per veld uit vt; een vt van de verkeerde vorm telt één keer (ook zonder tekstveld), een veld zonder rij ook; wat bij een ander of vervallen veld staat, wordt niet geteld (P2, Q5)', () => gelijk([
  leesVol(Object.assign(nieuw('abc', 'item', { naam: 'x', notitie: 'y', prio: 'hoog' }, 10), { vt: { naam: [sk(9), 'x'], prio: ['x', 'y'], lijst: 7, onbekend: [sk(1)] } })),
  leesVol(nieuw('abc', 'item', { naam: 'x', 'link.ab12': '' }, 10)), leesVol(Object.assign(nieuw('abc', 'item', { naam: 'x', notitie: 'y' }, 10), { vt: null })), leesVol(Object.assign(nieuw('abc', 'item', { naam: 'x' }, 10), { vt: [[sk(9)]] })),
  leesVol(Object.assign(nieuw('abc', 'item', { naam: 'x', notitie: 'y' }, 10), { vt: { naam: 'abc', notitie: null } })), leesVol(Object.assign(nieuw('abc', 'item', { naam: 'a\tb', notitie: 'y' }, 10), { vt: { naam: ['x', 'y'], notitie: [sk(4)] } })),
  leesVol(Object.assign(nieuw('abc', 'item', { prio: 'hoog' }, 10), { vt: 'x' })), leesVol(Object.assign(nieuw('abc', 'item', { prio: 'hoog' }, 10), { vt: { prio: 'x' } })), leesVol(Object.assign(nieuw('abc', 'item', {}, 10), { vt: 7 }))].join(' || '),
  ['ok:naam=' + sk(9) + ';notitie=:1', 'ok:naam=;link.ab12=:0', 'ok:naam=;notitie=:1', 'ok:naam=:1', 'ok:naam=;notitie=:2', 'ok:notitie=' + sk(4) + ':0', 'ok:-:1', 'ok:-:0', 'ok:-:1'].join(' || ')));
controle('tekst: een nieuw geeft elk veld zijn eigen stand met dezelfde sleutel; genoemd geldt per record en per tekstveld (Q7); van de vt tellen alleen eigen eigenschappen, en de gelezen voort is bevroren', () => {
  const s = speel([Object.assign(nieuw('abc', 'item', { naam: 'x', notitie: 'y', prio: 'hoog' }, 10), { vt: { naam: [sk(9)] } }), tz('abc', 'notitie', 'oud', 9), tz('abc', 'naam', 'oud', 9), tz('abd', 'naam', 'los', 9), tz('abc', 'link.ab12', 'https://voorbeeld.nl/', 9)]);
  const h = handelingLees(Object.assign(nieuw('abc', 'item', { naam: 'x', notitie: 'y' }, 10), { vt: Object.assign(Object.create({ notitie: [sk(8)] }), { naam: [sk(9)] }) }), P1).h, hz = handelingLees(tz('abc', 'naam', 'x', 10, [sk(9)]), P1).h;
  return gelijk([tv(s, 'abc', 'naam'), tv(s, 'abc', 'notitie'), tv(s, 'abd', 'naam'), tv(s, 'abc', 'link.ab12'), veldNamen(s.get('abc')).join(), veld(s, 'abc', 'prio'), h.vt.naam.join() + '/' + h.vt.notitie.join(), [h.vt, h.vt.naam, h.vt.notitie, hz.vt, hz].map((x) => (Object.isFrozen(x) ? 'j' : 'n')).join('')].join(' || '),
    ['x@' + sk(10) + ' |  | ' + sk(9), 'y@' + sk(10) + ' | oud@' + sk(9) + ' | ', 'los@' + sk(9) + ' |  | ', 'https://voorbeeld.nl/@' + sk(9) + ' |  | ', 'link.ab12,naam,notitie,prio,soort', 'hoog|10|' + P1, sk(9) + '/', 'jjjjj'].join(' || '));
});
controle('tekst: de waarde volgt de regels van het veld; een ongeldige tekst vervalt als geheel, met zijn voort, en in een nieuw alleen dat veld; leeg mag en is een tekst als elke andere (P1, P6)', () => {
  const s = speel([tz('abc', 'naam', 'een', 5), tz('abc', 'naam', 'a\tb', 9, [sk(5)]), tz('abc', 'notitie', 'x', 5), tz('abc', 'notitie', '', 6, [sk(5)])]);
  return gelijk([lees(tz('abc', 'naam', 'a\tb', 9, [sk(5)])), lees(tz('abc', 'naam', 'x'.repeat(1001), 9)), lees(tz('abc', 'naam', 'x'.repeat(1000), 9)), lees(tz('abc', 'link.ab12', 'http://voorbeeld.nl/', 9)), lees(tz('abc', 'link.ab12', '', 9)), lees(tz('abc', 'link.AB12', 'https://voorbeeld.nl/', 9)),
    lees(tz('abc', 'notitie', 'regel 1\nregel 2\t\u0000', 9)), lees(tz('abc', 'notitie', 'x'.repeat(100001), 9)), lees(tz('abc', 'notitie', '\uD800', 9)), lees(tz('abc', 'notitie', 7, 9)), lees(nieuw('abc', 'item', { naam: 'a\nb', notitie: 'goed' }, 9)), tv(s, 'abc', 'naam'), tv(s, 'abc', 'notitie'), veldWaarde(s.get('abc'), 'notitie') === '' && veldSleutel(s.get('abc'), 'notitie').join('.') === sk(6)].join(' || '),
    ['waarde', 'waarde', 'ok', 'waarde', 'ok', 'veldnaam', 'ok', 'waarde', 'waarde', 'waarde', 'ok zonder naam:waarde', 'een@' + sk(5) + ' |  | ', '@' + sk(6) + ' |  | ' + sk(5), 'true'].join(' || '));
});
controle('tekst: een noem: de redenen in hun volgorde (sleutel, id, veldnaam, geen tekstveld, geen verwijzing), andere eigenschappen worden overgeslagen, en een noem houdt een logbestand nooit tegen (P4, Q3)', () => {
  const n = (x) => Object.assign({ a: 'noem', id: 'abc', v: 'naam', vt: [sk(4)], h: 5 }, x), h = handelingLees(n({ w: 'tekst', s: 'item', extra: 1 }), P1).h;
  const bestand = handelingenLees([n({ v: 'vink.0123abcd.1' }), n({ v: 'volgorde' }), n({ vt: 'x' }), n({ vt: [sk(5), 'x'] }), n({})], P1);
  return gelijk([lees(n({ h: 0, id: '0abc', v: '9x' })), lees(n({ id: '0abc', v: '9x' })), lees(n({ v: '9x', vt: 7 })), lees(n({ v: 7 })), lees(n({ v: undefined })), lees(n({ v: 'vink.1' })), lees(n({ v: 'prio', vt: 7 })), lees(n({ v: 'soort' })), lees(n({ v: 'vink.0123abcd.1' })), lees(n({ v: 'volgorde' })), lees(n({ v: 'onbekendVeld' })),
    leesVol(n({ vt: undefined })), leesVol(n({ vt: [] })), leesVol(n({ vt: 'x' })), leesVol(n({ vt: [sk(5), sk(6), 'x'] })), leesVol(n({ v: 'link.ab12' })), leesVol(n({ v: 'notitie', vt: [sk(4), sk(5), sk(4), sk(3, P2)] })), Object.keys(h).join('+'), Object.isFrozen(h) && Object.isFrozen(h.vt),
    [bestand.toepasbaar, bestand.hs.length, bestand.overgeslagen, bestand.vervallen.map((x) => x.reden).join('+')].join()].join(' || '),
    ['sleutel', 'id', 'veldnaam', 'veldnaam', 'veldnaam', 'veldnaam', 'geen tekstveld', 'geen tekstveld', 'geen tekstveld', 'geen tekstveld', 'geen tekstveld', 'geen verwijzing:-:0', 'geen verwijzing:-:0', 'geen verwijzing:-:1', 'geen verwijzing:-:3', 'ok:' + sk(4) + ':0',
      'ok:' + [sk(3, P2), sk(4)].join('+') + ':1', 'a+id+v+vt+h+p', 'true', 'true,1,3,geen tekstveld+geen tekstveld+geen verwijzing+geen verwijzing'].join(' || '));
});
controle('tekst: een noem op een record dat nog niet bestaat, of vóór de tekst die hij noemt: een onvolledig record met alleen de genoemde sleutels; het veld is leeg en heeft geen sleutel (P8, Q8); de tekst komt daarna nooit meer in beeld', () => {
  const s = speel([noem('abc', 'naam', [sk(5), sk(6, P2)], 9)]), r = s.get('abc'), s2 = speel([tz('abc', 'naam', 'een', 5), tz('abc', 'naam', 'twee', 6, [], P2), tz('abc', 'naam', 'drie', 7)], P1, s);
  return gelijk([tv(s, 'abc', 'naam'), isVolledig(r), veldNamen(r).join(), veldWaarde(r, 'naam'), String(veldSleutel(r, 'naam')), andereVersies(r, 'naam').length, getoondeVersies(r, 'naam').length, tv(s2, 'abc', 'naam'), andereVersies(null, 'naam').length + genoemdeSleutels(undefined, 'naam').length + andereVersies(r, 'prio').length + genoemdeSleutels(r, 'notitie').length].join(' || '),
    ['(leeg) |  | ' + [sk(5), sk(6, P2)].join(), 'false', 'naam', '', 'null', '0', '0', 'drie@' + sk(7) + ' |  | ' + [sk(5), sk(6, P2)].join(), '0'].join(' || '));
});
controle('tekst: de getoonde andere versies: niet wat gelijk is aan de geldende tekst, en niet leeg terwijl de geldende gevuld is; in de volgorde van de andere versies (P7)', () => {
  const toon = (ruwe) => getoondeVersies(speel(ruwe).get('abc'), 'naam').map((e) => e[0] + '@' + e[1]).join(',');
  return gelijk([toon([tz('abc', 'naam', 'a', 9), tz('abc', 'naam', 'a', 8), tz('abc', 'naam', '', 7), tz('abc', 'naam', 'b', 6), tz('abc', 'naam', 'c', 5, [], P2), tz('abc', 'naam', 'b', 4)]), toon([tz('abc', 'naam', '', 9), tz('abc', 'naam', '', 8), tz('abc', 'naam', 'b', 6)]),
    toon([tz('abc', 'naam', 'a', 9)]), toon([tz('abc', 'naam', 'a', 9, [], 'omzet'), tz('abc', 'naam', 'b', 9, [], 'omzet')]), getoondeVersies(null, 'naam').length, getoondeVersies(speel([zet('abc', 'prio', 'hoog', 5)]).get('abc'), 'prio').length].join(' || '), ['b@6,c@5,b@4', 'b@6', '', 'a@9', '0', '0'].join(' || '));
});
controle('tekst: een handeling kan nooit een latere tekst uit beeld halen: een kring in voort en een verwijzing naar de toekomst tellen niet, beide teksten blijven (P3, Q13)', () => {
  const kring = speel([tz('abc', 'naam', 'een', 5, [sk(6)]), tz('abc', 'naam', 'twee', 6, [sk(5)])]), toekomst = speel([noem('abc', 'naam', [sk(9), sk(4)], 8), tz('abc', 'naam', 'later', 9), tz('abc', 'naam', 'eerder', 4)]);
  const zelfde = speel([tz('abc', 'naam', 'een', 5, [sk(5, P2)]), tz('abc', 'naam', 'twee', 5, [sk(5)], P2)]);
  return gelijk([tv(kring, 'abc', 'naam'), tv(toekomst, 'abc', 'naam'), tv(zelfde, 'abc', 'naam')].join(' || '), ['twee@' + sk(6) + ' |  | ' + sk(5), 'later@' + sk(9) + ' |  | ' + sk(4), 'twee@' + sk(5, P2) + ' |  | ' + sk(5)].join(' || '));
});
controle('tekst: geen tekst verdwijnt zonder dat zijn sleutel genoemd is, en er staat niets wat niemand zette: 200 runs van 120 willekeurige handelingen, in rondes', () => {
  let teksten = 0, dubbel = 0;
  for (let i = 0; i < 200; i++) {
    const hs = handelingenLees(gen(toeval(ZAAD + 14000 + i), 120), P1).hs; let s = new Map();
    for (let k = 0; k < hs.length; k += 7) s = pas(s, hs.slice(k, k + 7));
    const gezet = new Map(), zetOp = (id, v, w, h) => { const sl = id + '\n' + v; if (!gezet.has(sl)) gezet.set(sl, { id, v, t: new Set() }); if (w !== undefined) gezet.get(sl).t.add(h.h + '.' + h.p + '\n' + w); };
    for (const h of hs) { if (h.a === 'noem') zetOp(h.id, h.v, undefined, h); else if (h.a === 'zet' && h.vt) zetOp(h.id, h.v, h.w, h); else if (h.a === 'nieuw') for (const v in h.vt || {}) zetOp(h.id, v, h.v[v], h); }
    for (const g of gezet.values()) {
      const r = s.get(g.id), genoemd = new Set(genoemdeSleutels(r, g.v)), k = veldSleutel(r, g.v), over = new Set((k ? [[veldWaarde(r, g.v)].concat(k)] : []).concat(andereVersies(r, g.v)).map((e) => e[1] + '.' + e[2] + '\n' + e[0]));
      if (!r || veldNamen(r).indexOf(g.v) === -1) return 'ZAAD=' + (ZAAD + 14000 + i) + ': tekstveld ' + g.v + ' van ' + g.id + ' bestaat niet';
      for (const x of g.t) { teksten++; if (over.has(x) === genoemd.has(x.split('\n')[0])) return 'ZAAD=' + (ZAAD + 14000 + i) + ': tekst ' + JSON.stringify(x) + ' van ' + g.id + '/' + g.v + (over.has(x) ? ' staat er en is toch genoemd' : ' is weg zonder genoemd te zijn'); }
      for (const x of over) if (!g.t.has(x)) return 'ZAAD=' + (ZAAD + 14000 + i) + ': ' + JSON.stringify(x) + ' staat er zonder dat iemand hem zette';
      if (over.size > new Set([...over].map((x) => x.split('\n')[0])).size) dubbel++;
    }
  }
  return (teksten > 2500 && dubbel > 20) || 'te weinig gezien: ' + teksten + ' teksten, ' + dubbel + ' velden met twee teksten onder één sleutel';
});
controle('tekst, zoals een correcte app hem maakt (drie apparaten, eigen klokken, ongelijk bij; opslaan, een nieuw item met tekst, ook op een id dat al bestaat, weggooien los en in het bewerkscherm): elke tekst is aan het eind de geldende, een andere versie, of genoemd door een handeling met een hogere sleutel; een veld dat tekst kreeg houdt een geldende tekst; alle apparaten eindigen gelijk: 300 runs', () => {
  let gemaakt = 0, genoemdN = 0, noems = 0, nieuwen = 0, inScherm = 0;
  for (let i = 0; i < 300; i++) {
    const r = toeval(ZAAD + 15000 + i), alle = [], app = [P1, P2, P3].map((p) => ({ p, heeft: [], klok: 10 + r.tot(50) })), velden = [['abc', 'naam'], ['abc', 'notitie'], ['abd', 'naam']];
    const standVanApp = (a) => pas(new Map(), a.heeft), woord = (stap) => r.uit(['rood', 'geel', 'blauw', '', 'groen ' + stap]);
    for (let stap = 0; stap < 60; stap++) {
      const a = r.uit(app), keus = r();
      if (keus < 0.35) { const ander = r.uit(app); for (const h of ander.heeft) if (a.heeft.indexOf(h) === -1 && r() < 0.8) { a.heeft.push(h); a.klok = Math.max(a.klok, h.h); } continue; }
      const [id, v] = r.uit(velden), rec = standVanApp(a).get(id), getoond = getoondeVersies(rec, v); let ruw;
      if (keus < 0.45 && getoond.length) { const e = r.uit(getoond); ruw = noem(id, v, [e[1] + '.' + e[2]], ++a.klok); noems++; } // een getoonde andere versie weggooien
      else if (keus < 0.55) { ruw = nieuw(id, 'item', { naam: woord(stap), notitie: woord(stap), prio: 'hoog' }, ++a.klok); gemaakt += 2; nieuwen++; } // een nieuw item met tekst, ook als het id al bestaat (een afgeleid id): zonder voort
      else { // opslaan: de voort bij het openen, plus wat de gebruiker in het bewerkscherm weggooide
        const voort = voortBijOpenen(rec, v), weg = getoond.filter(() => r() < 0.3).map((e) => e[1] + '.' + e[2]); if (weg.length) inScherm++;
        ruw = tz(id, v, woord(stap), ++a.klok, voort.concat(weg)); gemaakt++;
      }
      const h = handelingLees(ruw, a.p); if (!h.h || h.overgeslagen) return 'ZAAD=' + (ZAAD + 15000 + i) + ': de app maakte iets wat niet (helemaal) geldt: ' + JSON.stringify(ruw) + ' ' + h.reden + ' ' + h.overgeslagen;
      a.heeft.push(h.h); alle.push(h.h);
    }
    const eind = app.map((a) => { for (const h of alle) if (a.heeft.indexOf(h) === -1) a.heeft.push(h); return tekst(pas(new Map(), r.schud(a.heeft.slice()))); });
    if (eind[0] !== eind[1] || eind[1] !== eind[2] || eind[0] !== tekst(pas(new Map(), alle))) return 'ZAAD=' + (ZAAD + 15000 + i) + ': de apparaten eindigen verschillend';
    const s = pas(new Map(), alle), teksten = [];
    for (const h of alle) { if (h.a === 'zet') teksten.push([h, h.v, h.w]); else if (h.a === 'nieuw') for (const v of ['naam', 'notitie']) teksten.push([h, v, h.v[v]]); }
    for (const [h, v, w] of teksten) {
      const rec = s.get(h.id), eigen = h.h + '.' + h.p, staat = [[veldWaarde(rec, v)].concat(veldSleutel(rec, v) || [])].concat(andereVersies(rec, v)).some((e) => e[1] === h.h && e[2] === h.p && e[0] === w);
      const noemer = alle.find((x) => x.id === h.id && (x.a === 'nieuw' ? false : x.v === v) && x.vt.indexOf(eigen) !== -1 && sleutelHoger([x.h, x.p], [h.h, h.p]));
      if (!staat && !noemer) return 'ZAAD=' + (ZAAD + 15000 + i) + ': tekst ' + eigen + ' is weg zonder genoemd te zijn';
      if (!staat) genoemdN++;
      if (!veldSleutel(rec, v)) return 'ZAAD=' + (ZAAD + 15000 + i) + ': ' + h.id + '/' + v + ' heeft geen geldende tekst meer';
    }
  }
  return (gemaakt > 6000 && genoemdN > 2500 && noems > 150 && nieuwen > 400 && inScherm > 100) || 'te weinig gezien: ' + gemaakt + ' teksten, ' + genoemdN + ' genoemd, ' + noems + ' keer weggegooid, ' + nieuwen + ' keer nieuw, ' + inScherm + ' keer in het scherm';
});
controle('tekst: de voort bij het openen: de geldende tekst en de andere versies die het scherm niet toont; een getoonde andere versie staat er niet in; elke sleutel één keer; een leeg veld of geen record geeft niets (D3, V2 van review 14)', () => {
  const vb = (ruwe, v) => opGetal(voortBijOpenen(speel(ruwe).get('abc'), v || 'naam')).join('+');
  const na = speel([tz('abc', 'naam', 'a', 9), tz('abc', 'naam', 'a', 8), tz('abc', 'naam', '', 7), tz('abc', 'naam', 'b', 6)]), rec = na.get('abc'), opslag = speel([tz('abc', 'naam', 'nieuw', 10, voortBijOpenen(rec, 'naam'))], P1, na);
  return gelijk([vb([tz('abc', 'naam', 'a', 9), tz('abc', 'naam', 'a', 8), tz('abc', 'naam', '', 7), tz('abc', 'naam', 'b', 6), tz('abc', 'naam', 'a', 5, [], P2)]), vb([tz('abc', 'naam', 'a', 9)]), vb([tz('abc', 'naam', '', 9), tz('abc', 'naam', '', 8), tz('abc', 'naam', 'b', 6)]),
    vb([tz('abc', 'naam', 'a', 9, [], 'omzet'), tz('abc', 'naam', 'b', 9, [], 'omzet'), tz('abc', 'naam', 'b', 8)]), vb([tz('abc', 'naam', 'a', 9, [], 'omzet'), tz('abc', 'naam', 'a', 8), tz('abc', 'naam', 'a', 8, [], P2)]), vb([noem('abc', 'naam', [sk(3)], 9)]), vb([zet('abc', 'prio', 'hoog', 9)]), vb([zet('abc', 'prio', 'hoog', 9)], 'prio'), vb([tz('abc', 'naam', 'a', 9, [], 'omzet'), tz('abc', 'naam', '', 9, [], 'omzet'), tz('abc', 'naam', '', 8), tz('abc', 'naam', 'a', 8)]),
    voortBijOpenen(null, 'naam').length + voortBijOpenen(undefined, 'notitie').length, tv(opslag, 'abc', 'naam')].join(' || '),
    [[sk(5, P2), sk(7), sk(8), sk(9)].join('+'), sk(9), [sk(8), sk(9)].join('+'), [sk(8), '9.omzet'].join('+'), [sk(8), sk(8, P2), '9.omzet'].join('+'), '', '', '', [sk(8), '9.omzet'].join('+'), '0', 'nieuw@' + sk(10) + ' | b@' + sk(6) + ' | ' + [sk(7), sk(8), sk(9)].join()].join(' || '));
});
controle('tekst: de bewaking krijgt per handeling te horen hoeveel verwijzingen zijn overgeslagen, met de plek in het logbestand; van een tegengehouden bestand niets (Q5, V3 van review 14)', () => {
  const ruwe = [tz('abc', 'naam', 'a', 9, [sk(8)]), tz('abc', 'naam', 'b', 9, ['x', sk(9)]), 7, noem('abc', 'naam', ['x', 'y', 'z'], 9), zet('abc', 'prio', 'hoog', 9), Object.assign(nieuw('abd', 'item', { naam: 'n' }, 9), { vt: 7 }), tz('abc', 'naam', 'a\tb', 9, ['x'])];
  const r = handelingenLees(ruwe, P1), tegen = handelingenLees(ruwe.concat([{ a: 'vernietig', id: 'abc', h: 9 }]), P1);
  return gelijk(JSON.stringify([r.overgeslagen, r.overgeslagenBij, r.hs.length, tegen.toepasbaar, tegen.overgeslagen, tegen.overgeslagenBij]), JSON.stringify([6, [{ i: 1, aantal: 2 }, { i: 3, aantal: 3 }, { i: 5, aantal: 1 }], 4, false, 0, []]));
});
controle('tekst: vaste gevallen voor regels die anders alleen aan de willekeurige vergelijking hangen: de eigen p van een noem of een nieuw bepaalt of een verwijzing lager is; van een tekst-zet die om zijn waarde vervalt wordt niets geteld; een dubbele foute verwijzing telt elke keer; een nieuw met een onbekende soort en een vinkveld houdt het bestand niet tegen (O8, Q5, Q10)', () => {
  const hoog = 'zzzzzzzz', laag = 'a0000000', q10 = handelingenLees([zet('abc', 'prio', 'hoog', 5), nieuw('abd', 'doos', { 'vink.0123abcd.1': '1', naam: 'x' }, 6)], P1);
  return gelijk([leesVol(noem('abc', 'naam', [sk(9, P1)], 9, hoog), laag), leesVol(noem('abc', 'naam', [sk(9, P1)], 9, laag), hoog), leesVol(noem('abc', 'naam', [sk(9, P1)], 9), hoog), leesVol(noem('abc', 'naam', [sk(9, P1)], 9), laag),
    leesVol(Object.assign(nieuw('abc', 'item', { naam: 'x' }, 9, hoog), { vt: { naam: [sk(9, P1)] } }), laag), leesVol(Object.assign(nieuw('abc', 'item', { naam: 'x' }, 9, laag), { vt: { naam: [sk(9, P1)] } }), hoog), handelingLees(noem('abc', 'naam', [sk(8)], 9, hoog), laag).h.p,
    leesVol(tz('abc', 'naam', 'a\tb', 9, ['x', 'y', sk(9)])), leesVol(tz('abc', 'naam', 'x', 10, [sk(9), sk(9), 'x', 'x', sk(11), sk(11)])), [q10.toepasbaar, q10.hs.length, q10.vervallen.map((x) => x.reden).join()].join()].join(' || '),
    ['ok:' + sk(9, P1) + ':0', 'geen verwijzing:-:1', 'ok:' + sk(9, P1) + ':0', 'geen verwijzing:-:1', 'ok:naam=' + sk(9, P1) + ':0', 'ok:naam=:1', hoog, 'waarde:-:0', 'ok:' + sk(9) + ':4', 'true,1,soort'].join(' || '));
});
controle('tekst: toepassen wijzigt niets wat het kreeg en deelt wat niet verandert: een wijziging van een gewoon veld laat het hele tekstdeel staan, een wijziging van de naam laat de notitie staan (ook met 5.000 genoemde sleutels), en wat de kern teruggeeft is bevroren (de twee rijen van een tekstveld niet: die geeft de kern alleen als kopie, en een ronde schrijft er nooit in zonder ze eerst te kopiëren)', () => {
  const ruw = [nieuw('abc', 'item', { naam: 'n', notitie: 'groot'.repeat(20000), prio: 'hoog' }, 5)]; for (let i = 0; i < 5000; i++) ruw.push(noem('abc', 'notitie', [sk(4, 'p' + String(1000000 + i).slice(1) + 'x')], 6));
  const s0 = speel(ruw), r0 = s0.get('abc'), voor = tekst(s0), d0 = tekstdeel(r0, 'notitie'), n0 = tekstdeel(r0, 'naam');
  const r1 = regelToe(r0, gelezen([zet('abc', 'prio', 'laag', 9)])[0]), r2 = regelToe(r0, gelezen([tz('abc', 'naam', 'nieuw', 9, [sk(5)])])[0]), r3 = regelToe(r0, gelezen([tz('abc', 'notitie', 'klein', 9, [sk(5)])])[0]), r4 = regelToe(r0, gelezen([tz('abc', 'naam', 'n', 5)])[0]);
  const r5 = regelToe(r0, gelezen([tz('abc', 'notitie', 'los', 9)])[0]), r6 = regelToe(r0, gelezen([noem('abc', 'notitie', [sk(3)], 9)])[0]); // alleen een tekst erbij: de genoemde sleutels worden gedeeld; alleen een sleutel erbij: de teksten worden gedeeld
  const bevroren = [r3, tekstdeel(r3, 'notitie'), tekstdeel(r3, 'notitie').over[0], d0, n0, tekstdeel(r2, 'naam'), tekstdeel(r2, 'naam').over[0], andereVersies(speel([tz('abc', 'naam', 'a', 5), tz('abc', 'naam', 'b', 6)]).get('abc'), 'naam')[0]].map((x) => (Object.isFrozen(x) ? 'j' : 'n')).join('');
  const poging = gooit(() => { 'use strict'; d0.over = []; }), poging1 = gooit(() => { 'use strict'; d0.genoemd = []; }), poging2 = gooit(() => { 'use strict'; d0.over[0][0] = 'x'; }), los = genoemdeSleutels(r0, 'notitie'); los.push('x'); andereVersies(r0, 'notitie').push('x');
  return gelijk([genoemdeSleutels(r0, 'notitie').length, I(r1).tekst === I(r0).tekst, I(r1).velden !== I(r0).velden, I(r2).velden === I(r0).velden, tekstdeel(r2, 'notitie') === d0, tekstdeel(r2, 'naam') !== n0, tekstdeel(r3, 'naam') === n0, tekstdeel(r3, 'notitie') !== d0, genoemdeSleutels(r3, 'notitie').length, r4 === r0,
    tekst(s0) === voor, bevroren, poging.indexOf('andere fout') === 0 && poging1.indexOf('andere fout') === 0 && Object.keys(tekstdeel(r3, 'notitie')).join('+') === 'over+genoemd', poging2.indexOf('andere fout') === 0, veldWaarde(r3, 'notitie'), veldWaarde(r0, 'notitie').length,
    tekstdeel(r3, 'notitie').genoemd !== d0.genoemd && d0.genoemd.length === 5000 && d0.over.length === 1, tekstdeel(r5, 'notitie').genoemd === d0.genoemd && tekstdeel(r5, 'notitie').over !== d0.over && d0.over.length === 1 && andereVersies(r5, 'notitie').length === 1, tekstdeel(r6, 'notitie').over === d0.over].join(), '5000,true,true,true,true,true,true,true,5001,true,true,jjjjjjjj,true,true,klein,100000,true,true,true');
});
controle('een record dat niet door de kern gemaakt is, wordt geweigerd: nagemaakt (met een stand van een tekstveld waarin geschreven zou kunnen worden) of gekopieerd via JSON, in regelToe; een stand begint er niet mee (en van buiten komt er niets anders in een stand); er wordt niets in geschreven (B1 van review 14, review 24)', () => {
  const namaak = () => ({ id: 'abc', velden: new Map([['soort', ['item', 5, P1]]]), tekst: new Map([['naam', { over: [['oud', 5, P1]], genoemd: [] }]]) }), vreemd = namaak(), echt = speel([nieuw('abd', 'item', { naam: 'x' }, 5)]).get('abd');
  const st = standNieuw(new Map([['abd', echt]])), hs = gelezen([tz('abc', 'naam', 'nieuw', 9, [sk(5)])]), goed = gelezen([tz('abd', 'naam', 'y', 9, [sk(5)])]), kopie = JSON.parse(JSON.stringify(echt));
  const uit = [gooit(() => regelToe(vreemd, hs[0])), gooit(() => regelToe(kopie, goed[0])), gooit(() => regelToe(Object.assign({}, echt), goed[0])), gooit(() => regelToe(echt, goed[0])), gooit(() => rondeVan(st, goed)), gooit(() => standNieuw(new Map([['abc', namaak()]]))), gooit(() => standNieuw(new Map([['abx', echt]]))), R(st).size];
  return gelijk(uit.join(' | ') + ' | ' + [vreemd.tekst.get('naam').over.length, vreemd.tekst.get('naam').over[0][0], vreemd.tekst.get('naam').genoemd.length, T(st)].join(), Array(3).fill('dit is geen record van de ker').concat(['geen fout', 'geen fout', 'een stand neemt alleen record', 'een stand neemt alleen record', 1]).join(' | ') + ' | 1,oud,0,0'); // deze regel zelf leest het nagemaakte record uit
});
controle('een groot record (300 gewone velden, een notitie van 100.000 tekens met 5.000 genoemde sleutels): een tekstwijziging kopieert de gewone velden niet en een andere tekst niet; een wijziging van een gewoon veld kopieert de velden één keer en het tekstdeel niet (geteld, niet geklokt)', () => {
  const v = { notitie: 'groot'.repeat(20000), naam: 'n' }; for (let i = 0; i < 300; i++) v['veld' + i] = 'a';
  const ruw = [nieuw('abc', 'item', v, 5)]; for (let i = 0; i < 5000; i++) ruw.push(noem('abc', 'notitie', [sk(4, 'p' + String(1000000 + i).slice(1) + 'x')], 6));
  const st = standVan(ruw), r0 = R(st).get('abc'), d0 = tekstdeel(r0, 'notitie'); let r1, r2, s1, s2;
  const k1 = metTelling(() => { s1 = stappen(() => { r1 = R(rondeVan(st, gelezen([tz('abc', 'naam', 'nieuw', 9, [sk(5)])]))).get('abc'); }); }), k2 = metTelling(() => { s2 = stappen(() => { r2 = R(rondeVan(st, gelezen([zet('abc', 'veld7', 'b', 9)]))).get('abc'); }); });
  return gelijk([veldNamen(r0).length, k1, I(r1).velden === I(r0).velden, tekstdeel(r1, 'notitie') === d0, s1.rk, k2, I(r2).tekst === I(r0).tekst, s2.rk, veldWaarde(r1, 'naam'), veldWaarde(r2, 'veld7')].join(), '303,0,true,true,1,1,true,0,nieuw,b');
});
/* Stappen tellen (K4 en K5 van review 14): deze controles gebruiken geen klok en werken dus ook in de mutatieloop. */
controle('stappen: 4.000 niet-genoemde teksten op één veld (alleen door een fout) kosten per tekst een handvol vergelijkingen, in één ronde en in rondes van 100; de rijen worden per ronde hooguit één keer gekopieerd', () => {
  const hs = gelezen(Array.from({ length: 4000 }, (_, i) => tz('abc', 'naam', 't' + ((i * 7919) % 4000), 10 + ((i * 104729) % 4000), [], [P1, P2, P3][i % 3])));
  let een, los = { tv: 0, rk: 0 }; const st = standNieuw(), st2 = standNieuw();
  een = stappen(() => standBijwerken(st, rondeVan(st, hs)));
  for (let k = 0; k < 4000; k += 100) { const s = stappen(() => standBijwerken(st2, rondeVan(st2, hs.slice(k, k + 100)))); los.tv += s.tv; los.rk = Math.max(los.rk, s.rk); }
  const n = andereVersies(R(st).get('abc'), 'naam').length + 1;
  return (n === 4000 && tekst(R(st)) === tekst(R(st2)) && een.tv < 4000 * 30 && een.rk <= 1 && los.tv < 4000 * 30 && los.rk <= 1) || 'teksten ' + n + '; één ronde: ' + een.tv + ' vergelijkingen, ' + een.rk + ' kopieën; rondes van 100: ' + los.tv + ' vergelijkingen, hooguit ' + los.rk + ' kopieën per ronde';
});
controle('stappen: 5.000 opeenvolgende wijzigingen van één notitie in één ronde kopiëren elke rij hooguit één keer en zoeken per wijziging een vast aantal keren; in losse rondes hooguit twee kopieën per ronde', () => {
  const hs = gelezen([nieuw('abc', 'item', { notitie: 'x' }, 1)].concat(Array.from({ length: 5000 }, (_, i) => tz('abc', 'notitie', 'y' + i, 2 + i, [sk(1 + i)])))), st = standNieuw(), st2 = standNieuw(); let erg = 0, ergRz = 0;
  const een = stappen(() => standBijwerken(st, rondeVan(st, hs)));
  for (const h of hs) { const s = stappen(() => standBijwerken(st2, rondeVan(st2, [h]))); erg = Math.max(erg, s.rk); ergRz = Math.max(ergRz, s.rz); }
  return (genoemdeSleutels(R(st).get('abc'), 'notitie').length === 5000 && een.rk <= 2 && een.rs === 0 && een.rz <= 5001 * 6 && een.tv <= 5001 * 6 && erg <= 2 && ergRz <= 6) || 'één ronde: ' + een.rk + ' kopieën, ' + een.rz + ' keer zoeken, ' + een.tv + ' vergelijkingen; losse rondes: hooguit ' + erg + ' kopieën en ' + ergRz + ' keer zoeken per ronde';
});
controle('stappen: een voort van 6.000 verwijzingen op een veld met 6.000 andere versies gaat in één gang (zonder de rij te kopiëren en zonder per verwijzing alle versies langs te gaan): het duurt hooguit negen keer zo lang als een kwart ervan', () => {
  const maak = (n) => { const st = standNieuw(); standBijwerken(st, rondeVan(st, gelezen(Array.from({ length: n }, (_, i) => tz('abc', 'naam', 't' + i, 10 + i, [], P1))))); return { st, h: gelezen([tz('abc', 'naam', 'eind', 10 + n + 5, Array.from({ length: n }, (_, i) => sk(10 + ((i * 7919) % n))), P2)]) }; };
  const klein = maak(1500), groot = maak(6000); let s = null;
  const t1 = beste(5, () => rondeVan(klein.st, klein.h)), t4 = beste(5, () => { s = stappen(() => rondeVan(groot.st, groot.h)); }), na = R(rondeVan(groot.st, groot.h)).get('abc');
  return (andereVersies(na, 'naam').length === 0 && genoemdeSleutels(na, 'naam').length === 6000 && s.rk <= 1 && s.rs === 1 && s.rz <= 6000 * 4 && t4 <= 9 * t1 + 5) || 'kwart ' + t1.toFixed(2) + ' ms, heel ' + t4.toFixed(2) + ' ms; ' + s.rk + ' kopieën, ' + s.rz + ' keer zoeken';
});
controle('tekst: een lange voort gaat in één gang bij de genoemde sleutels en de rij blijft op volgorde: daarna wordt elke genoemde sleutel nog herkend, in elke volgorde van binnenkomst', () => {
  const even = Array.from({ length: 12 }, (_, i) => sk(10 + 2 * i, [P1, P2, P3][i % 3])), oneven = Array.from({ length: 14 }, (_, i) => sk(9 + 2 * i, [P3, P1][i % 2]));
  const ruwe = [tz('abc', 'naam', 'basis', 50, even.slice(0, 5)), tz('abc', 'naam', 'lang', 60, oneven.concat(even.slice(5), [sk(50)]), P2)].concat(even.concat(oneven).map((s, i) => tz('abc', 'naam', 'oud' + i, parseInt(s, 10), [], s.split('.')[1])));
  const uit = new Set(); for (let i = 0; i < 12; i++) { const s = speel(toeval(ZAAD + i).schud(ruwe)); uit.add(tv(s, 'abc', 'naam')); }
  const verwacht = even.concat(oneven, [sk(50)]).sort();
  return gelijk([...uit].join(' ## '), 'lang@' + sk(60, P2) + ' |  | ' + verwacht.join());
});
controle('stappen: een voort lezen kost per verwijzing evenveel, hoe lang hij ook is: 64.000 verwijzingen (met dubbelen) duurt hooguit veertig keer zo lang als 4.000 (recht is zestien keer, kwadratisch ruim tweehonderd keer)', () => drieKeer(() => {
  const ruw = (n) => tz('abc', 'naam', 'x', 100000, Array.from({ length: n }, (_, i) => sk(1 + ((i * 7919) % (n / 2)))));
  const a = ruw(4000), b = ruw(64000), t1 = beste(5, () => handelingLees(a, P1)), t4 = beste(3, () => handelingLees(b, P1)), h = handelingLees(b, P1);
  return (h.h.vt.length === 32000 && h.overgeslagen === 0 && t4 <= 40 * t1 + 5) || '4.000: ' + t1.toFixed(2) + ' ms, 64.000: ' + t4.toFixed(2) + ' ms, ' + h.h.vt.length + ' verwijzingen';
}));
controle('tekst boven een wachtlaag: een eigen tekst erbij op de wachtlaag geeft hetzelfde beeld als alles in één keer, en de stand en de oude laag blijven zoals ze waren', () => {
  const st = standVan([nieuw('abc', 'item', { naam: 'een' }, 5), tz('abc', 'naam', 'twee', 6, [sk(5)], P2)]), voor = tekst(R(st)), w1 = wachtlaagVan(st, gelezen([tz('abc', 'naam', 'drie', 7, [sk(6, P2)])])), l1 = tekst(R(w1));
  const w2 = wachtlaagErbij(st, w1, gelezen([tz('abc', 'naam', 'vier', 8, [sk(7)]), noem('abc', 'notitie', [sk(2)], 8)]));
  return gelijk([tv(R(w1), 'abc', 'naam'), tv(R(w2), 'abc', 'naam'), tv(R(w2), 'abc', 'notitie'), tekst(R(st)) === voor, tekst(R(w1)) === l1, tv(R(st), 'abc', 'naam')].join(' || '),
    ['drie@' + sk(7) + ' |  | ' + [sk(5), sk(6, P2)].join(), 'vier@' + sk(8) + ' |  | ' + [sk(5), sk(6, P2), sk(7)].sort().join(), '(leeg) |  | ' + sk(2), 'true', 'true', 'twee@' + sk(6, P2) + ' |  | ' + sk(5)].join(' || '));
});

/* == Vinkjes (regeltabel D4, S en T; stap A2b) == */
const vk = (id, k, h, p) => Object.assign({ a: 'vink', id, h }, k === undefined ? {} : { k }, p ? { p } : {});
const H_MELK = '9beaf08e', H_EI = '3c1a5dab', H_BROOD = '2a820395';
const leesVink = (ruw, p) => { const r = handelingLees(ruw, p || P1); return (r.h ? r.h.k.map((x) => x.join(':')).join('+') : r.reden) + (r.vervallen.length ? ' zonder ' + r.vervallen.map((x) => x.join(':')).join(',') : ''); };
const metNotitie = (tekst0, meer) => speel([nieuw('abc', 'item', { notitie: tekst0, prio: 'hoog' }, 5)].concat(meer || []));
const toon = (rec) => getoondeVakjes(rec).map((v) => v.nr + ':' + v.regel.slice(0, 4) + '.' + v.volgnr + (v.getoond ? '=aan' : '=uit')).join(' ');
/* Een tik op het vakje van regel nr, zoals het scherm doet: het getoonde vakje teruggeven aan de kern. */
const tik = (rec, nr) => { const v = getoondeVakjes(rec).find((x) => x.nr === nr); return v ? vinkBijTik(v) : null; };
controle('vinkjes: de hash van een regeltekst is FNV-1a over de UTF-8 bytes, 8 hex-tekens met voorloopnullen; waarden los nagerekend, ook buiten ASCII en buiten het basisvlak (S9)', () => gelijk(
  ['', 'a', 'melk', 'é', '\u{1F600}', 'a b', 'melk 2 liter', '\tx', 'ei', '\uFFFD\u00e9\u{10000}z', 'brood'].map(regelHash).join(), '811c9dc5,e40c292c,9beaf08e,1e9de8c1,33a29608,10a3f9f2,dfcbb95a,538848d4,3c1a5dab,d6702714,2a820395'));
controle('vinkjes: een regel met een vakje: spaties, dan [ ], [x] of [X], dan minstens één spatie en een regeltekst zonder spaties aan begin en eind; alleen U+0020 is een spatie (S8, T5)', () => gelijk(
  ['[ ] melk', '  [x] melk  ', '[X] a', '[ ]', '[ ] ', '[ ]    ', '[]  x', '- [ ] melk', 'x [ ] melk', '[ ]melk', '[y] melk', '[ ] \tx', '[ ] \t', '[ ] \u00a0', '\t[ ] melk', '[ ]  twee  woorden ', '[x] melk\r', '', ' ', '[', '[ ', '[x]', '[x] ', '[ ] [ ] x', '\u00a0[ ] x', '[ ]\tx', '[ ]\u00a0x']
    .map((r) => { const v = regelMetVakje(r); return v ? (v.aan ? 'aan' : 'uit') + '<' + v.tekst + '>' + v.plek : '-'; }).join('|'),
  'uit<melk>1|aan<melk>3|aan<a>1|-|-|-|-|-|-|-|-|uit<\tx>1|uit<\t>1|uit<\u00a0>1|-|uit<twee  woorden>1|aan<melk\r>1|-|-|-|-|-|-|uit<[ ] x>1|-|-|-'));
controle('vinkjes: de vakjes van een tekst: het regelnummer telt alle regels, het volgnr de vakjes met dezelfde regeltekst van boven naar beneden; vanaf het duizendste gelijke vakje is er geen volgnr (S10, S11)', () => {
  const v = vakjesVanTekst('kop\n[ ] melk\n\n[x] ei\n  [X] melk \ngewoon\n[ ] ei\n[ ] melk'), veel = vakjesVanTekst(Array(1001).fill('[ ] ei').concat(['[x] melk']).join('\n'));
  return gelijk([v.map((x) => [x.nr, x.regel, x.volgnr, x.aan, x.plek].join(':')).join(' '), vakjesVanTekst('').length, vakjesVanTekst('geen vakje\n[]').length, veel.length, veel[998].volgnr, veel[999].volgnr, veel[1000].volgnr, veel[1001].volgnr, veel[1001].regel].join(' | '),
    ['1:' + H_MELK + ':1:false:1 3:' + H_EI + ':1:true:1 4:' + H_MELK + ':2:true:3 6:' + H_EI + ':2:false:1 7:' + H_MELK + ':3:false:1', 0, 0, 1002, 999, '', '', 1, H_MELK].join(' | '));
});
controle('vinkjes: een vink lezen: de redenen in hun volgorde (sleutel, id, vakjes, geen vakje); een element dat niet past vervalt alleen zelf; hetzelfde vakje telt één keer en aan wint; op regel en dan op volgnr als getal; andere eigenschappen worden overgeslagen (S2, S3, T8, T9)', () => {
  const k1 = [[H_MELK, 10, 0], [H_MELK, 9, 1], [H_EI, 100, 1], [H_MELK, 9, 1], [H_EI, 2, 0], [H_EI, 2, 1], [H_EI, 2, 0], [H_MELK, 1.0, -0]];
  const fout = [null, 7, 'x', {}, [], [H_MELK, 1], [H_MELK, 1, 1, 1], ['9BEAF08E', 1, 1], ['9beaf08', 1, 1], ['9beaf08e0', 1, 1], [H_MELK + '\n', 1, 1], [H_MELK, 0, 1], [H_MELK, 1000, 1], [H_MELK, '1', 1], [H_MELK, 1.5, 1], [H_MELK, -1, 1], [H_MELK, NaN, 1], [H_MELK, 1, 2], [H_MELK, 1, true], [H_MELK, 1, '1'], [H_MELK, 1, null], [7, 1, 1], { 0: H_MELK, 1: 1, 2: 1, length: 3 }, [H_MELK, 999, 0]];
  const h = handelingLees(Object.assign(vk('abc', [[H_MELK, 1, 1]], 5), { w: 'x', v: 'prio', s: 'item', extra: 1 }), P2).h, erf = handelingLees(Object.assign(Object.create({ k: [[H_MELK, 1, 1]] }), { a: 'vink', id: 'abc', h: 5 }), P1);
  const bestand = handelingenLees([vk('abc', [[H_MELK, 1, 1], 'x'], 5), vk('abc', [], 5), vk('abc', 'x', 5), zet('abc', 'vink.' + H_MELK + '.2', '1', 5), nieuw('abd', 'item', { ['vink.' + H_EI + '.1']: '', ['vink.' + H_EI + '.1000']: '1' }, 5)], P1);
  return gelijk([leesVink(vk('0abc', 'x', 0)), leesVink(vk('0abc', 'x', 5)), leesVink(vk('abc', 'x', 5)), leesVink(vk('abc', undefined, 5)), leesVink(vk('abc', null, 5)), leesVink(vk('abc', { 0: [H_MELK, 1, 1], length: 1 }, 5)), leesVink(vk('abc', Array(1000).fill([H_MELK, 1, 1]), 5)),
    leesVink(vk('abc', Array(999).fill([H_MELK, 1, 1]), 5)), leesVink(vk('abc', [], 5)), leesVink(vk('abc', ['x', [H_MELK, 0, 1]], 5)), leesVink(vk('abc', k1, 5)), leesVink(vk('abc', fout, 5)), Object.keys(h).join('+') + '/' + h.p, erf.reden,
    [Object.isFrozen(h), Object.isFrozen(h.k), Object.isFrozen(h.k[0])].join(), [bestand.toepasbaar, bestand.hs.length, bestand.overgeslagen, bestand.vervallen.map((x) => x.i + ':' + x.veld + ':' + x.reden).join(' ')].join()].join(' || '),
    ['sleutel', 'id', 'vakjes', 'vakjes', 'vakjes', 'vakjes', 'vakjes', H_MELK + ':1:1', 'geen vakje', 'geen vakje', [H_EI + ':2:1', H_EI + ':100:1', H_MELK + ':1:0', H_MELK + ':9:1', H_MELK + ':10:0'].join('+'),
      H_MELK + ':999:0 zonder ' + Array.from({ length: 23 }, (_, i) => 'k[' + i + ']:vakje').join(','), 'a+id+k+h+p/' + P2, 'vakjes', 'true,true,true', 'true,3,0,0:k[1]:vakje 1::geen vakje 2::vakjes 4:vink.' + H_EI + '.1000:veldnaam'].join(' || '));
});
controle('vinkjes: toepassen: een vink zet per vakje het vinkveld met de sleutel van de handeling; de hoogste sleutel wint, bij een gelijke sleutel wint aan en dat wordt geteld; een zet van een vinkveld en een vinkveld in een nieuw doen hetzelfde; in elke volgorde (S1, S4, S5)', () => {
  const V1 = 'vink.' + H_MELK + '.1', V2 = 'vink.' + H_MELK + '.2', ruwe = [vk('abc', [[H_MELK, 1, 1], [H_MELK, 2, 0]], 6), vk('abc', [[H_MELK, 1, 0]], 7, P2), zet('abc', V2, '1', 5), vk('abc', [[H_MELK, 2, 1]], 6, P2), vk('abc', [[H_EI, 1, 0]], 8), vk('abc', [[H_EI, 1, 1]], 8),
    nieuw('abd', 'item', { [V1]: '1', prio: 'hoog' }, 4), vk('kk9', [[H_BROOD, 3, 0]], 9)], uit = new Set();
  for (let i = 0; i < 20; i++) { const s = speel(toeval(ZAAD + i).schud(ruwe)); uit.add([veld(s, 'abc', V1), veld(s, 'abc', V2), veld(s, 'abc', 'vink.' + H_EI + '.1'), veld(s, 'abd', V1), veld(s, 'kk9', 'vink.' + H_BROOD + '.3'), isVolledig(s.get('abc')), isVolledig(s.get('abd')), veldNamen(s.get('abc')).join('+'), veldNamen(s.get('abd')).join('+')].join(' ')); }
  const u = afspelen(new Map(), gelezen(ruwe));
  return gelijk([...uit].join(' ## ') + ' | ' + u.gelijkeSleutels, ['|7|' + P2, '1|6|' + P2, '1|8|' + P1, '1|4|' + P1, '|9|' + P1, 'false', 'true', ['vink.' + H_EI + '.1', V1, V2].sort().join('+'), ['prio', 'soort', V1].sort().join('+')].join(' ') + ' | 1');
});
controle('vinkjes: de vinkvelden staan in een eigen deel van het record: een tik kopieert de gewone velden en de tekst niet, en een wijziging van een gewoon veld of van de tekst kopieert de vinkvelden niet (geteld); alles bevroren', () => {
  const v = { notitie: '[ ] melk\n[ ] ei' }; for (let i = 0; i < 300; i++) v['veld' + i] = 'a';
  const ruw = [nieuw('abc', 'item', v, 5), vk('abc', Array.from({ length: 300 }, (_, i) => [H_BROOD, i + 1, i % 2]), 6)], st = standVan(ruw), r0 = R(st).get('abc'); let r1, r2, r3;
  const k1 = metTelling(() => { r1 = R(rondeVan(st, gelezen([vk('abc', [[H_MELK, 1, 1]], 9)]))).get('abc'); }), k2 = metTelling(() => { r2 = R(rondeVan(st, gelezen([zet('abc', 'veld7', 'b', 9)]))).get('abc'); }), k3 = metTelling(() => { r3 = R(rondeVan(st, gelezen([tz('abc', 'notitie', 'x', 9, [sk(5)])]))).get('abc'); });
  const vijftig = gelezen(Array.from({ length: 50 }, (_, i) => vk('abc', [[H_EI, i + 1, 1]], 10 + i))), k4 = metTelling(() => rondeVan(st, vijftig)); // vijftig tikken in één ronde: de vinkvelden één keer gekopieerd
  const poging = gooit(() => { 'use strict'; I(r1).vink = new Map(); }), drie = I(r1).vink.get('vink.' + H_MELK + '.1'); // deze regel zelf: alleen om te zien wat gedeeld en bevroren is
  return gelijk([veldNamen(r0).length, k1, I(r1).velden === I(r0).velden, I(r1).tekst === I(r0).tekst, I(r1).vink !== I(r0).vink, I(r0).vink.size, I(r1).vink.size, k2, I(r2).vink === I(r0).vink, I(r2).velden !== I(r0).velden, k3, I(r3).vink === I(r0).vink, I(r3).velden === I(r0).velden, Object.isFrozen(drie), poging.indexOf('andere fout') === 0, veld(R(st), 'abc', 'vink.' + H_MELK + '.1'), k4].join(), '602,1,true,true,true,300,301,1,true,true,0,true,true,true,true,(geen),1');
});
controle('vinkjes: getoond wordt per vakje de stand van het vinkveld als dat een sleutel heeft (ook als het uit staat), anders de stand in de tekst; een andere versie toont zijn eigen tekst (S12, D3)', () => {
  const s = metNotitie('[ ] melk\n[x] ei\n[x] melk\ntekst\n[ ] brood', [vk('abc', [[H_MELK, 1, 1], [H_EI, 1, 0], [H_BROOD, 2, 1], [H_EI, 7, 1]], 6), tz('abc', 'notitie', '[x] melk\n[ ] brood', 4)]), r = s.get('abc'), andere = andereVersies(r, 'notitie')[0];
  const leeg = speel([vk('abd', [[H_MELK, 1, 1]], 6)]).get('abd');
  return gelijk([toon(r), getoondeVakjes(r).map((v) => (v.inTekst ? 'x' : '-')).join(''), vakjesVanTekst(andere[0]).map((v) => v.regel.slice(0, 4) + (v.aan ? '=aan' : '=uit')).join(' '), toon(leeg), toon(null), getoondeVakjes(undefined).length].join(' | '),
    ['0:9bea.1=aan 1:3c1a.1=uit 2:9bea.2=aan 4:2a82.1=uit', '-xx-', '9bea=aan 2a82=uit', '', '', 0].join(' | '));
});
controle('vinkjes: de notitie met de getoonde standen erin: alleen het teken tussen de haken verandert, en alleen waar de getoonde stand afwijkt; een [X] dat al aan toont blijft [X]; zonder afwijking dezelfde tekst; hiermee opent het bewerkscherm (T1)', () => {
  const t0 = '  [ ] melk  \n[X] ei\n[x] brood\ngewoon [ ] x\n[ ] melk', s = metNotitie(t0, [vk('abc', [[H_MELK, 1, 1], [H_EI, 1, 1], [H_BROOD, 1, 0], [H_MELK, 2, 0]], 6)]), r = s.get('abc'), zonder = metNotitie(t0).get('abc');
  return gelijk([JSON.stringify(tekstMetGetoond(r)), tekstMetGetoond(zonder) === t0, tekstMetGetoond(null), JSON.stringify(vakjesBasis(r)), JSON.stringify(vakjesBasis(zonder)), vakjesBasis(null).length, toon(metNotitie(tekstMetGetoond(r)).get('abc')) === toon(r), vakjesBasis(metNotitie(Array(1001).fill('[x] ei').join('\n')).get('abc')).map((x) => x[1]).filter((n, i) => n !== i + 1).length + '/' + vakjesBasis(metNotitie(Array(1001).fill('[x] ei').join('\n')).get('abc')).length].join(' | '),
    [JSON.stringify('  [x] melk  \n[X] ei\n[ ] brood\ngewoon [ ] x\n[ ] melk'), true, '', JSON.stringify([[H_MELK, 1, 1], [H_EI, 1, 1], [H_BROOD, 1, 0], [H_MELK, 2, 0]]), JSON.stringify([[H_MELK, 1, 0], [H_EI, 1, 1], [H_BROOD, 1, 1], [H_MELK, 2, 0]]), 0, true, '0/999'].join(' | '));
});
controle('vinkjes: een tik in de leesstand is één vink met één vakje: de getoonde stand omgekeerd; niets als op die regel geen vakje staat of het vakje geen volgnr heeft (S13, T10)', () => {
  const s = metNotitie('kop\n[ ] melk\n[x] ei', [vk('abc', [[H_EI, 1, 0]], 6)]), r = s.get('abc'), veel = metNotitie(Array(1001).fill('[ ] ei').join('\n')).get('abc');
  const na = speel([vk('abc', tik(r, 1), 9)], P1, s).get('abc'), naNa = speel([vk('abc', tik(na, 1), 10)], P1, new Map([['abc', na]])).get('abc');
  return gelijk([JSON.stringify(tik(r, 1)), JSON.stringify(tik(r, 2)), tik(r, 0), tik(r, 3), tik(r, -1), tik(null, 1), JSON.stringify(tik(veel, 998)), tik(veel, 999), toon(na), toon(naNa), veldWaarde(na, 'notitie') === veldWaarde(r, 'notitie')].join(' | '),
    [JSON.stringify([[H_MELK, 1, 1]]), JSON.stringify([[H_EI, 1, 1]]), null, null, null, null, JSON.stringify([[H_EI, 999, 1]]), null, '1:9bea.1=aan 2:3c1a.1=uit', '1:9bea.1=uit 2:3c1a.1=uit', true].join(' | '));
});
controle('vinkjes: opslaan in het bewerkscherm: elk vakje dat in de vergelijkingsbasis niet voorkwam of daar anders stond gaat mee met de stand uit de nieuwe tekst, van boven naar beneden; ongewijzigd opslaan geeft niets, ook na tikken; staat een vakje twee keer in de basis dan telt de laatste (S14, T1, T9)', () => {
  const s = metNotitie('[ ] melk\n[x] ei\n[ ] brood', [vk('abc', [[H_MELK, 1, 1]], 6), vk('abc', [[H_EI, 1, 0]], 7, P2)]), r = s.get('abc'), open = tekstMetGetoond(r), basis = vakjesBasis(r);
  const op = (t) => JSON.stringify(vinkBijOpslaan(t, basis));
  return gelijk([open, op(open), op('[ ] melk\n[ ] ei\n[ ] brood'), op('[x] melk\n[ ] ei\n[x] brood\n[ ] kaas'), op('[ ] ei\n[x] melk\n[ ] brood'), op('[x] melk\n[x] melk\n[ ] ei'), op('[x] melk 2 liter\n[ ] ei\n[ ] brood'), op(''), op('geen vakjes'),
    JSON.stringify(vinkBijOpslaan('[x] melk', [[H_MELK, 1, 1], [H_MELK, 1, 0]])), JSON.stringify(vinkBijOpslaan('[x] melk', [[H_MELK, 1, 0], [H_MELK, 1, 1]])), JSON.stringify(vinkBijOpslaan('[x] melk\n[ ] ei', [])), vinkBijOpslaan(Array(1001).fill('[x] ei').concat(Array(5).fill('[ ] melk')).join('\n'), []).length].join(' | '),
    ['[x] melk\n[ ] ei\n[ ] brood', '[]', JSON.stringify([[H_MELK, 1, 0]]), JSON.stringify([[H_BROOD, 1, 1], [regelHash('kaas'), 1, 0]]), '[]', JSON.stringify([[H_MELK, 2, 1]]), JSON.stringify([[regelHash('melk 2 liter'), 1, 1]]), '[]', '[]',
      JSON.stringify([[H_MELK, 1, 1]]), '[]', JSON.stringify([[H_MELK, 1, 1], [H_EI, 1, 0]]), 1004].join(' | '));
});
controle('vinkjes: verschillen twee teksten hooguit in de stand van vakjes: gelijk nadat in elke regel met een vakje het teken tussen de haken een spatie is geworden; dan gaat er geen tekst mee (T7)', () => gelijk(
  [['[ ] melk\nx', '[x] melk\nx'], ['[x] melk', '[X] melk'], ['a', 'a'], ['', ''], ['[ ] melk', '[ ] melk '], ['[ ] melk', '[ ]  melk'], ['[ ] melk', '[x] melk 2'], ['x [ ] melk', 'x [x] melk'], ['[ ] melk\n', '[x] melk'], ['[ ]', '[x]'], ['  [ ] a\n[x] b', '  [x] a\n[ ] b'], ['[ ] a', ' [x] a'], ['[ ] [ ] x', '[x] [ ] x'], ['[ ] [ ] x', '[ ] [x] x']]
    .map(([a, b]) => (alleenVakjesAnders(a, b) ? 'j' : 'n') + (alleenVakjesAnders(b, a) ? 'j' : 'n')).join(' '), 'jj jj jj jj nn nn nn nn nn nn jj nn jj nn'));
controle('vinkjes, review 15: het duizendste gelijke vakje heeft geen vinkveld en telt bij het vergelijken als gewone tekst: omzetten in het bewerkscherm stuurt de tekst mee; het 999e niet (U1)', () => {
  const rs = Array(1000).fill('[ ] ei'), a = rs.join('\n'), b999 = rs.map((x, i) => (i === 998 ? '[x] ei' : x)).join('\n'), b1000 = rs.map((x, i) => (i === 999 ? '[x] ei' : x)).join('\n');
  const basis = vakjesBasis(metNotitie(a).get('abc'));
  return gelijk([alleenVakjesAnders(a, b999), alleenVakjesAnders(b999, a), JSON.stringify(vinkBijOpslaan(b999, basis)), alleenVakjesAnders(a, b1000), alleenVakjesAnders(b1000, a), JSON.stringify(vinkBijOpslaan(b1000, basis)), alleenVakjesAnders(b1000, b1000), alleenVakjesAnders(b999 + '\n[x] ei', b999 + '\n[ ] ei')].concat([b999, b1000].map((t) => require('./tests/sync-referentie.cjs').alleenVakjesAnders(a, t))).join(' | '),
    [true, true, JSON.stringify([[H_EI, 999, 1]]), false, false, '[]', true, false, true, false].join(' | '));
});
controle('vinkjes, review 15: een nieuw op een id dat al bestaat stuurt de vink van opslaan mee, met de vakjes van het bestaande record als basis: dan toont het record de standen uit de nieuwe tekst, ook met een ouder vinkveld op dezelfde regel; zonder die vink bleef het oude vinkje gelden (U2)', () => {
  const s = metNotitie('[ ] melk\n[ ] ei', [vk('abc', [[H_MELK, 1, 1]], 6, P2)]), oud = s.get('abc'), nieuweTekst = '[ ] melk\n[x] ei\n[ ] kaas';
  const k = vinkBijOpslaan(nieuweTekst, vakjesBasis(oud)), zonder = speel([nieuw('abc', 'item', { notitie: nieuweTekst }, 9, P3)], P3, s).get('abc');
  const met = speel([nieuw('abc', 'item', { notitie: nieuweTekst }, 9, P3), vk('abc', k, 9, P3)], P3, s).get('abc');
  return gelijk([toon(oud), JSON.stringify(k), toon(zonder), toon(met)].join(' | '),
    ['0:9bea.1=aan 1:3c1a.1=uit', JSON.stringify([[H_MELK, 1, 0], [H_EI, 1, 1], [regelHash('kaas'), 1, 0]]), '0:9bea.1=aan 1:3c1a.1=aan 2:' + regelHash('kaas').slice(0, 4) + '.1=uit', '0:9bea.1=uit 1:3c1a.1=aan 2:' + regelHash('kaas').slice(0, 4) + '.1=uit'].join(' | '));
});
controle('vinkjes, review 15: een tik geeft het getoonde vakje terug en ontleedt de notitie niet opnieuw: komt er tussen tonen en tikken een andere notitie binnen, dan geldt de tik nog steeds voor de regel die getoond werd; een vakje met een verkeerde vorm is een fout (U3)', () => {
  const s = metNotitie('[ ] melk\n[ ] ei'), getoond = getoondeVakjes(s.get('abc')), ei = getoond[1];
  const later = speel([tz('abc', 'notitie', 'kop\n[ ] brood\n[ ] melk\n[ ] ei', 8, [sk(5)], P2)], P2, s), k = vinkBijTik(ei), na = speel([vk('abc', k, 9)], P1, later).get('abc');
  const fout = [null, undefined, 7, 'x', {}, { regel: H_EI, volgnr: 1 }, { regel: H_EI, volgnr: 1, getoond: 1 }, { regel: 'EI', volgnr: 1, getoond: true }, { regel: H_EI, volgnr: 0, getoond: true }, { regel: H_EI, volgnr: 1000, getoond: true }, { regel: H_EI, volgnr: 1.5, getoond: true },
    { regel: H_EI, volgnr: '1', getoond: true }, { regel: H_EI, getoond: true }, { regel: [H_EI], volgnr: 1, getoond: true }, { regel: 'EI', volgnr: null, getoond: true }, { regel: 7, volgnr: null, getoond: false }].map((v) => gooit(() => vinkBijTik(v)));
  return gelijk([JSON.stringify(k), toon(na), vinkBijTik({ regel: H_EI, volgnr: null, getoond: true }), JSON.stringify(vinkBijTik({ regel: H_EI, volgnr: 999, getoond: true })), Object.keys(ei).sort().join()].concat(fout).join(' | '),
    [JSON.stringify([[H_EI, 1, 1]]), '1:2a82.1=uit 2:9bea.1=uit 3:3c1a.1=aan', null, JSON.stringify([[H_EI, 999, 0]]), 'getoond,inTekst,nr,plek,regel,volgnr'].concat(Array(16).fill('dit is geen getoond vakje')).join(' | '));
});
controle('vinkjes, review 15: de hash rekent een los halfteken als U+FFFD en slikt het teken erna niet in (U4); opslaan en vergelijken weigeren een verkeerde invoer met een fout in plaats van een antwoord (U5)', () => {
  const gelijkeHash = [['\uD800a', '\uFFFDa'], ['a\uD800', 'a\uFFFD'], ['\uDC00a', '\uFFFDa'], ['\uD800\uD800a', '\uFFFD\uFFFDa'], ['\uDC00\uD800', '\uFFFD\uFFFD'], ['a\uD83D\uDE00b', 'a\u{1F600}b']].map(([a, b]) => regelHash(a) === regelHash(b)).join();
  const foutB = ['abc', null, undefined, {}, [[H_EI, 1]], [[H_EI, 1, true]], [[H_EI, '1', 1]], [['ei', 1, 1]], [[H_EI, 0, 1]], [[H_EI, 1000, 1]], [[H_EI, 1, 2]], [null], [[H_EI, 1, 1, 1]], [[[H_EI], 1, 1]]].map((b) => gooit(() => vinkBijOpslaan('[x] ei', b)));
  const foutT = [gooit(() => vinkBijOpslaan(undefined, [])), gooit(() => vinkBijOpslaan(7, [])), gooit(() => alleenVakjesAnders(undefined, undefined)), gooit(() => alleenVakjesAnders('a', null)), gooit(() => alleenVakjesAnders(7, 'a'))];
  return gelijk([gelijkeHash, regelHash('\uD800a') !== regelHash('\uD800'), regelHash('\uFFFD'), JSON.stringify(vinkBijOpslaan('[x] ei', [[H_EI, 1, 0], [H_EI, 999, 1]]))].concat(foutB, foutT).join(' | '),
    ['true,true,true,true,true,true', true, '03479c4a', JSON.stringify([[H_EI, 1, 1]]), 'opslaan vraagt een tekst en e', 'opslaan vraagt een tekst en e', 'opslaan vraagt een tekst en e', 'opslaan vraagt een tekst en e'].concat(Array(10).fill('de vergelijkingsbasis heeft e'), ['opslaan vraagt een tekst en e', 'opslaan vraagt een tekst en e'], Array(3).fill('vergelijken vraagt twee tekst')).join(' | '));
});
controle('vinkjes, review 15: elk deel van een element van een vink wordt één keer gelezen: een element dat bij een tweede lezing iets anders geeft, zet geen ongeldig vinkveld in een record (U7); een regel die geen tekst is maar er zo uitziet, vervalt; een gelezen vink draagt zijn plek in het bestand', () => {
  let keer = 0; const vals = [H_EI, 1, 1]; Object.defineProperty(vals, 0, { get() { return keer++ ? 'ZZZ!' : H_EI; }, enumerable: true });
  const h = handelingLees(vk('abc', [vals], 6), P1), rec = h.h ? speel([nieuw('abc', 'item', { notitie: '[ ] ei' }, 5)]).get('abc') : null, na = h.h ? pas(new Map([['abc', rec]]), [h.h]).get('abc') : null;
  const nep = handelingLees(vk('abc', [[[H_EI], 1, 1], [H_MELK, 1, 1]], 6), P1), log = handelingenLees([zet('abc', 'prio', 'hoog', 5), vk('abc', [[H_EI, 1, 1]], 6), vk('abc', 'x', 7), vk('abc', [[H_MELK, 1, 0]], 8)], P1);
  return gelijk([keer, JSON.stringify(h.h && h.h.k), na && veldNamen(na).filter((v) => v.indexOf('vink.') === 0).join(), JSON.stringify(nep.h.k), JSON.stringify(nep.vervallen), log.hs.map((x) => x.a + '@' + x.i).join()].join(' | '),
    [1, JSON.stringify([[H_EI, 1, 1]]), 'vink.' + H_EI + '.1', JSON.stringify([[H_MELK, 1, 1]]), JSON.stringify([['k[0]', 'vakje']]), 'zet@0,vink@1,vink@3'].join(' | '));
});
controle('vinkjes, review 15, regels zonder eigen geval: alleen U+000A scheidt regels (U+2028 niet); het volgnr telt per hash, ook als twee verschillende regelteksten dezelfde hash hebben; vakjes bestaan alleen in de notitie, niet in de naam (T4); meer dan tien spaties vóór het vakje gelden; een vink van precies 999 elementen met één fout element geldt met de andere 998', () => {
  const bots = vakjesVanTekst('[ ] regel hy9mvs15yis1d\n[ ] regel fwyr7e1p69wiz\n[ ] regel hy9mvs15yis1d'), naam = speel([nieuw('abc', 'item', { naam: '[x] melk', notitie: '' }, 5), vk('abc', [[H_MELK, 1, 1]], 6)]).get('abc');
  const groot = handelingLees(vk('abc', Array.from({ length: 999 }, (_, i) => (i === 500 ? [H_EI, 0, 1] : [H_EI, i + 1, i % 2])), 6), P1), teveel = handelingLees(vk('abc', Array.from({ length: 1000 }, (_, i) => [H_EI, (i % 999) + 1, 1]), 6), P1);
  return gelijk([vakjesVanTekst('[ ] a\u2028[ ] b').length, vakjesVanTekst('[ ] a\u2028[ ] b')[0].regel === regelHash('a\u2028[ ] b'), bots.map((v) => v.regel + '.' + v.volgnr).join(), getoondeVakjes(naam).length, tekstMetGetoond(naam), JSON.stringify(vakjesBasis(naam)),
    JSON.stringify(regelMetVakje(' '.repeat(11) + '[x] melk')), vakjesVanTekst(' '.repeat(40) + '[ ] melk')[0].regel === H_MELK, groot.h && groot.h.k.length, JSON.stringify(groot.vervallen), groot.reden || '', teveel.h, teveel.reden].join(' | '),
    [1, true, '336c03fa.1,336c03fa.2,336c03fa.3', 0, '', '[]', JSON.stringify({ aan: true, tekst: 'melk', plek: 12 }), true, 998, JSON.stringify([['k[500]', 'vakje']]), '', null, 'vakjes'].join(' | '));
});
controle('vinkjes, review 15: waarmee het bewerkscherm opent komt uit één functie: de tekst met de getoonde standen en de vergelijkingsbasis samen, gelijk aan de twee losse functies (U6)', () => {
  const t0 = '  [ ] melk  \n[X] ei\n[x] brood\ngewoon [ ] x\n[ ] melk', r = metNotitie(t0, [vk('abc', [[H_MELK, 1, 1], [H_EI, 1, 1], [H_BROOD, 1, 0], [H_MELK, 2, 0]], 6)]).get('abc'), o = notitieOpenen(r), leeg = notitieOpenen(null), zonder = notitieOpenen(metNotitie(t0).get('abc'));
  return gelijk([o.tekst === tekstMetGetoond(r), JSON.stringify(o.basis) === JSON.stringify(vakjesBasis(r)), JSON.stringify(o.tekst), o.basis.length, leeg.tekst, leeg.basis.length, zonder.tekst === t0, Object.keys(o).sort().join()].join(' | '),
    [true, true, JSON.stringify('  [x] melk  \n[X] ei\n[ ] brood\ngewoon [ ] x\n[ ] melk'), 4, '', 0, true, 'basis,tekst'].join(' | '));
});
/* == Volgorde (stap A2c; regeltabel V) == */
const deeltTekst = (a, b) => I(a).tekst === I(b).tekst && I(a).vink === I(b).vink && I(a).velden !== I(b).velden;
const vg = (o, ids, h, p) => Object.assign({ a: 'volgorde', o, h }, ids === undefined ? {} : { ids }, p ? { p } : {});
controle('volgorde lezen: van een id dat vaker genoemd is telt alleen de laatste plek; een element dat geen geldig id is vervalt alleen zelf en wordt gemeld met zijn plek; de rest krijgt plek 1, 2, 3 zonder gaten; de gelezen handeling draagt de ids één keer, bevroren, met zijn plek in het bestand (V1 tot V3)', () => {
  const r = handelingLees(vg('abc', ['kk9', 'abd', '0abc', 'kk9', 7, 'x1y2z3', 'abd', ['abe'], 'AB', 'abc.2026-12-19'], 6), P1, 4), h = r.h;
  const poging = gooit(() => { 'use strict'; h.ids.push('zzz'); }), eigenP = handelingLees(vg('000', ['abd'], 6, P2), P1).h, metId = handelingLees(Object.assign(vg('000', ['abd'], 6), { id: '0fout', v: 'prio', w: 7 }), P1);
  return gelijk([h.a, h.o, h.ids.join(), h.h, h.p, h.i, h.id, JSON.stringify(r.vervallen), r.reden, r.overgeslagen, Object.isFrozen(h) && Object.isFrozen(h.ids), poging !== 'geen fout', eigenP.p, metId.h && metId.h.ids.join(), Object.keys(metId.h).sort().join()].join(' | '),
    ['volgorde', 'abc', 'kk9,x1y2z3,abd,abc.2026-12-19', 6, P1, 4, undefined, JSON.stringify([['ids[2]', 'id'], ['ids[4]', 'id'], ['ids[7]', 'id'], ['ids[8]', 'id']]), '', 0, true, true, P2, 'abd', 'a,h,ids,o,p'].join(' | '));
});
controle('volgorde lezen, de redenen: de ouder is een geldig id of een ?-id naar de vorm; ids is een rij van hooguit 9999 elementen, geteld vóór het ontdubbelen; geen enkel geldig element: de handeling vervalt als geheel en meldt zijn elementen niet; alleen eigen eigenschappen tellen (V1, V5)', () => {
  const ouders = ['000', '0000', '0abc', '00abc', 'abc', 'abc.2026-12-19', 'AB', '', 7, null, undefined, '0', '00', 'abc def', ['abc'], 'ab'].map((o) => lees(vg(o, ['abd'], 6)));
  const veel = (n, id) => Array.from({ length: n }, (_, i) => id || 'id' + (i + 1000).toString(36)), geerfd = Object.create({ o: '000', ids: ['abd'] }); geerfd.a = 'volgorde'; geerfd.h = 6;
  const max = handelingLees(vg('000', veel(9999), 6), P1), teveel = handelingLees(vg('000', veel(10000), 6), P1), teveelDubbel = handelingLees(vg('000', veel(10000, 'abd'), 6), P1), dubbel = handelingLees(vg('000', veel(9999, 'abd'), 6), P1);
  const geen = handelingLees(vg('000', ['AB', 7, null], 6), P1);
  return gelijk([ouders.join(), [undefined, null, 'abd', 7, {}, { length: 1, 0: 'abd' }].map((x) => lees(vg('000', x, 6))).join(), lees(vg('000', [], 6)), geen.reden + '/' + geen.vervallen.length, lees(geerfd), max.h && max.h.ids.length, max.h && max.h.ids[9998] === veel(9999)[9998], teveel.reden, teveelDubbel.reden, dubbel.h && dubbel.h.ids.join()].join(' | '),
    ['ok,ok,ok,ok,ok,ok,ouder,ouder,ouder,ouder,ouder,ouder,ouder,ouder,ouder,ouder', 'ids,ids,ids,ids,ids,ids', 'geen id', 'geen id/0', 'ouder', 9999, true, 'ids', 'ids', 'abd'].join(' | '));
});
controle('volgorde lezen: elk element wordt één keer gelezen: een rij die bij een tweede lezing iets anders geeft, zet geen ongeldig id in de handeling (V2)', () => {
  let keer = 0; const ids = ['abd', 'abe']; Object.defineProperty(ids, 0, { get() { return keer++ ? '0FOUT' : 'abd'; }, enumerable: true });
  const h = handelingLees(vg('000', ids, 6), P1).h;
  /* Ook de lengte wordt één keer gelezen: een rij die tijdens het lezen groeit, geeft niet meer elementen (review 16, K5). */
  const groeit = ['abd', 'abe'], kGroeit = [[H_EI, 1, 1], [H_MELK, 1, 1]]; Object.defineProperty(groeit, 0, { get() { groeit.push('zzz'); return 'abd'; }, enumerable: true }); Object.defineProperty(kGroeit, 0, { get() { kGroeit.push([H_BROOD, 1, 1]); return [H_EI, 1, 1]; }, enumerable: true });
  const hg = handelingLees(vg('000', groeit, 6), P1).h, hk = handelingLees(vk('abc', kGroeit, 6), P1).h;
  return gelijk([keer, h && h.ids.join(), hg && hg.ids.join(), hk && hk.k.length].join(' | '), '1 | abd,abe | abd,abe | 2');
});
controle('volgorde toepassen: het n-de id krijgt het veld volgorde "ouder n" met de sleutel van de handeling; wat niet genoemd is houdt zijn waarde; een id zonder record krijgt een onvolledig record; de hoogste sleutel wint, ook tegen een gewone zet van het veld; de ronde noemt precies de records die anders worden (V4)', () => {
  const s0 = speel([nieuw('abc', 'lijst', { fav: '1' }, 1), nieuw('abd', 'lijst', {}, 2), nieuw('abe', 'lijst', {}, 3), zet('abe', 'volgorde', 'kk9 7', 4)]);
  const hs = gelezen([vg('kk9', ['abd', 'abc', 'nwe', 'abd'], 10)]), u = afspelen(s0, hs), s1 = metLaag(s0, u.laag);
  const later = pas(s1, gelezen([vg('kk9', ['abc', 'abd'], 9, P2), zet('nwe', 'volgorde', '000 5', 11), vg('x1y2z3', ['abd'], 10, P2)]));
  return gelijk([veld(s1, 'abc', 'volgorde'), veld(s1, 'abd', 'volgorde'), veld(s1, 'nwe', 'volgorde'), veld(s1, 'abe', 'volgorde'), isVolledig(s1.get('nwe')), isVolledig(s1.get('abc')), veld(s1, 'abc', 'fav'), u.gewijzigd.slice().sort().join(), s0.get('abe') === s1.get('abe'), veld(s0, 'abc', 'volgorde'),
    veld(later, 'abc', 'volgorde'), veld(later, 'abd', 'volgorde'), veld(later, 'nwe', 'volgorde')].join(' | '),
    ['kk9 1|10|' + P1, 'kk9 3|10|' + P1, 'kk9 2|10|' + P1, 'kk9 7|4|' + P1, false, true, '1|1|' + P1, 'abc,abd,nwe', true, '(geen)', 'kk9 1|10|' + P1, 'x1y2z3 1|10|' + P2, '000 5|11|' + P1].join(' | '));
});
controle('volgorde toepassen: elke volgorde van binnenkomst en elke opdeling in rondes geeft dezelfde stand; twee keer toepassen verandert niets; bij een gelijke sleutel met een andere waarde blijft de hoogste in codepunt-volgorde en telt de bewaking het geval (A1, A4, V4)', () => {
  const ruwe = [nieuw('abc', 'map', {}, 1), nieuw('abd', 'map', {}, 2), vg('000', ['abc', 'abd', 'abe'], 8), vg('000', ['abe', 'abd'], 8, P2), vg('kk9', ['abd', 'abc'], 7, P3), zet('abc', 'volgorde', '', 9, P3), vg('000', ['abd', 'abe'], 8)];
  const hs = gelezen(ruwe), basis = tekst(pas(new Map(), hs)), r = toeval(ZAAD + 17000);
  for (let i = 0; i < 200; i++) {
    const g = r.schud(hs.slice()), knip = r.tot(g.length + 1), st = standNieuw(); standBijwerken(st, rondeVan(st, g.slice(0, knip))); standBijwerken(st, rondeVan(st, g.slice(knip))); standBijwerken(st, rondeVan(st, g));
    if (tekst(R(st)) !== basis) return 'een andere volgorde of opdeling geeft een andere stand (poging ' + i + ')';
  }
  const eind = pas(new Map(), hs), tweeling = gelezen([vg('000', ['abc', 'abd'], 8), vg('000', ['abd', 'abc'], 8)]), tw = afspelen(new Map(), tweeling), twS = metLaag(new Map(), tw.laag);
  return gelijk([veld(eind, 'abc', 'volgorde'), veld(eind, 'abd', 'volgorde'), veld(eind, 'abe', 'volgorde'), tw.gelijkeSleutels, veld(twS, 'abc', 'volgorde'), veld(twS, 'abd', 'volgorde'), tekst(pas(new Map(), hs)) === orakel(hs) || 'orakel anders'].join(' | '), ['|9|' + P3, '000 2|8|' + P2, '000 1|8|' + P2, 2, '000 2|8|' + P1, '000 2|8|' + P1, true].join(' | '));
});
controle('volgorde: regelToe weigert een volgorde (die raakt meer dan één record); in de wachtlaag en in een ronde werkt hij gewoon; een record van buiten de kern wordt ook hier geweigerd', () => {
  const st = standVan([nieuw('abc', 'lijst', {}, 1), nieuw('abd', 'lijst', {}, 2)]), h = gelezen([vg('kk9', ['abd', 'abc'], 9)])[0], laag = wachtlaagVan(st, [h]);
  const vreemd = new Map([['abc', { id: 'abc', velden: new Map(), tekst: new Map(), vink: new Map() }]]);
  return gelijk([gooit(() => regelToe(R(st).get('abc'), h)), gooit(() => regelToe(undefined, h)), veldWaarde(recordVan(st, laag, 'abc'), 'volgorde'), veldWaarde(recordVan(st, laag, 'abd'), 'volgorde'), veldWaarde(R(st).get('abc'), 'volgorde'), laag.gewijzigd.slice().sort().join(), gooit(() => afspelen(vreemd, [h]))].join(' | '),
    ['een volgorde raakt meer dan é', 'een volgorde raakt meer dan é', 'kk9 2', 'kk9 1', '', 'abc,abd', 'een stand neemt alleen record'].join(' | '));
});
controle('volgorde, review 16, regels zonder eigen geval: alleen een geërfde ids telt niet (O4); de grens van 9999 telt ook de ongeldige elementen; een volgorde van meer dan 999 ids zet ook de hoge plekken; twee losse tweede halftekens in de hash zijn twee keer U+FFFD (U4)', () => {
  const erfIds = Object.create({ ids: ['abd'] }); erfIds.a = 'volgorde'; erfIds.o = '000'; erfIds.h = 6;
  const tien = Array.from({ length: 10000 }, (_, i) => (i === 5 ? 'AB' : 'id' + (i + 1000).toString(36))), negen = tien.slice(0, 9999), rNegen = handelingLees(vg('000', negen, 6), P1);
  const lang = Array.from({ length: 1500 }, (_, i) => 'id' + (i + 1000).toString(36)), s = speel([vg('kk9', lang, 6)]);
  return gelijk([lees(erfIds), lees(vg('000', tien, 6)), rNegen.h && rNegen.h.ids.length, JSON.stringify(rNegen.vervallen), veld(s, lang[998], 'volgorde'), veld(s, lang[999], 'volgorde'), veld(s, lang[1499], 'volgorde'), s.size,
    regelHash('\uDC00\uDC00a') === regelHash('\uFFFD\uFFFDa'), regelHash('\uDC00\uDC00') !== regelHash('\uFFFD'), regelHash('\uDBFF\uDC00') !== regelHash('\uFFFD\uFFFD')].join(' | '),
    ['ids', 'ids', 9998, JSON.stringify([['ids[5]', 'id']]), 'kk9 999|6|' + P1, 'kk9 1000|6|' + P1, 'kk9 1500|6|' + P1, 1500, true, true, true].join(' | '));
});
controle('een volgorde groeit recht mee, ook in de mutatieloop en met veel dubbele ids: lezen en toepassen kosten op 8.000 elementen hooguit tachtig keer (lezen) en veertig keer (toepassen) zoveel als op 500 (recht is zestien keer, kwadratisch ruim tweehonderd keer; de motor van Safari zit bij het lezen op ruim dertig)', () => drieKeer(() => {
  const meet = (n) => {
    const ids = Array.from({ length: n }, (_, i) => 'id' + ((i * 7) % Math.ceil(n * 0.6) + 1000).toString(36)), ruw = vg('000', ids, 9), h = LK.handelingLees(ruw, P1).h, st = LK.standNieuw();
    return [beste(7, () => LK.handelingLees(ruw, P1)), beste(7, () => LK.rondeVan(st, [h]))];
  };
  const klein = meet(500), groot = meet(8000), v = groot.map((t, i) => t / klein[i]);
  if (process.env.METING) console.log('      meting 9: een volgorde van 8.000 tegen 500 elementen: lezen ' + v[0].toFixed(1) + ' keer, toepassen ' + v[1].toFixed(1) + ' keer');
  return (v[0] <= 80 && v[1] <= 40) || 'verhoudingen ' + v.map((x) => x.toFixed(1)).join(', ');
}));
controle('prestatienorm 6, volgorde: een volgorde van 9.999 ids lezen binnen 15 ms en toepassen op 9.999 bestaande records binnen 50 ms; 1.000 volgordes van 50 ids in losse rondes binnen 250 ms; een volgorde kopieert de tekst en de vinkjes van een record niet', () => {
  const { handelingLees, handelingenLees, standNieuw, rondeVan, standBijwerken, wachtlaagVan, wachtlaagErbij, recordVan, veldNamen, veldWaarde, genoemdeSleutels, andereVersies, gelezen, afspelen, pas, standVan, veld, tekst } = LK; // de kern zoals de app hem laadt
  const ids = Array.from({ length: 9999 }, (_, i) => 'id' + (i + 100000).toString(36)), st = standVan(ids.map((id, i) => nieuw(id, 'lijst', { naam: 'Lijst ' + i, fav: '1', 'vink.0123abcd.1': '1' }, 1000 + i))), ruw = vg('000', ids.slice().reverse(), 50000);
  const tLees = beste(5, () => handelingLees(ruw, P1)), h = handelingLees(ruw, P1).h, tPas = beste(5, () => rondeVan(st, [h])), na = R(rondeVan(st, [h])).get(ids[0]), voor = R(st).get(ids[0]);
  const klein = gelezen(Array.from({ length: 1000 }, (_, k) => vg('000', ids.slice(k * 7, k * 7 + 50), 60000 + k))); let tLos = Infinity;
  for (let k = 0; k < 3; k++) { const s2 = standVan(ids.slice(0, 7100).map((id, i) => nieuw(id, 'lijst', {}, 1000 + i))); const t0 = process.hrtime.bigint(); for (const x of klein) standBijwerken(s2, rondeVan(s2, [x])); tLos = Math.min(tLos, Number(process.hrtime.bigint() - t0) / 1e6); }
  if (process.env.METING) console.log('      meting 8: een volgorde van 9.999 ids: lezen ' + tLees.toFixed(2) + ' ms, toepassen ' + tPas.toFixed(1) + ' ms; 1.000 volgordes van 50 ids in losse rondes ' + tLos.toFixed(1) + ' ms');
  return (h.ids.length === 9999 && veldWaarde(na, 'volgorde') === '000 9999' && deeltTekst(voor, na) && veldNamen(voor).indexOf('vink.0123abcd.1') !== -1 && (process.env.MUTATIE === '1' || (tLees <= 15 && tPas <= 50 && tLos <= 250))) || 'lezen ' + tLees.toFixed(2) + ' ms, toepassen ' + tPas.toFixed(1) + ' ms, losse rondes ' + tLos.toFixed(1) + ' ms, ' + veldWaarde(na, 'volgorde');
});
controle('vinkjes, zoals een correcte app ze maakt (drie apparaten, ongelijk bij; tikken, het bewerkscherm openen en opslaan, regels erbij, weg en opnieuw getypt): een tik is op het eigen apparaat direct te zien; openen en ongewijzigd opslaan stuurt niets; een opslag die alleen vakjes wijzigt stuurt geen tekst; een nieuw item stuurt geen vink; alle apparaten tonen aan het eind hetzelfde: 200 runs', () => {
  let tikken = 0, opslagen = 0, alleenVakjes = 0, ongewijzigd = 0, metTekst = 0;
  const regels = ['[ ] melk', '[ ] ei', '[x] brood', '[ ] melk', 'gewoon', '[x] ei', '[ ] kaas'];
  for (let i = 0; i < 200; i++) {
    const r = toeval(ZAAD + 16000 + i), alle = [], app = [P1, P2, P3].map((p) => ({ p, heeft: [], klok: 10 }));
    const stuur = (a, ruw) => { const h = handelingLees(ruw, a.p); if (!h.h || h.overgeslagen || h.vervallen.length) throw new Error('ZAAD=' + (ZAAD + 16000 + i) + ': de app maakte iets wat niet (helemaal) geldt: ' + JSON.stringify(ruw) + ' ' + h.reden); a.heeft.push(h.h); alle.push(h.h); };
    stuur(app[0], nieuw('abc', 'item', { notitie: r.schud(regels.slice()).slice(0, 4).join('\n') }, ++app[0].klok)); // een nieuw item: geen vink erbij
    for (let stap = 0; stap < 50; stap++) {
      const a = r.uit(app), keus = r();
      if (keus < 0.3) { const ander = r.uit(app); for (const h of ander.heeft) if (a.heeft.indexOf(h) === -1 && r() < 0.8) { a.heeft.push(h); a.klok = Math.max(a.klok, h.h); } continue; }
      const rec = pas(new Map(), a.heeft).get('abc'); if (!rec || !veldSleutel(rec, 'notitie')) continue;
      if (keus < 0.65) { // een tik in de leesstand
        const vakjes = getoondeVakjes(rec); if (!vakjes.length) continue;
        const v = r.uit(vakjes), k = vinkBijTik(v); stuur(a, vk('abc', k, ++a.klok)); tikken++;
        const na = getoondeVakjes(pas(new Map(), a.heeft).get('abc')).find((x) => x.nr === v.nr);
        if (na.getoond === v.getoond) return 'ZAAD=' + (ZAAD + 16000 + i) + ': een tik is op het eigen apparaat niet te zien';
      } else { // het bewerkscherm: openen met de getoonde standen, bewerken, opslaan
        const open = tekstMetGetoond(rec), basis = vakjesBasis(rec), voort = voortBijOpenen(rec, 'notitie'); let nieuwT = open; const wat = r();
        if (wat < 0.25) { ongewijzigd++; }
        else if (wat < 0.5) { const rs = open.split('\n'), n = r.tot(rs.length), v = regelMetVakje(rs[n]); if (v) rs[n] = rs[n].slice(0, v.plek) + (v.aan ? ' ' : 'x') + rs[n].slice(v.plek + 1); nieuwT = rs.join('\n'); }
        else if (wat < 0.75) { const rs = open.split('\n'); rs.splice(r.tot(rs.length + 1), 0, r.uit(regels)); nieuwT = rs.join('\n'); }
        else { const rs = open.split('\n'); if (rs.length > 1) rs.splice(r.tot(rs.length), 1); nieuwT = rs.join('\n'); }
        const k = vinkBijOpslaan(nieuwT, basis), alleen = alleenVakjesAnders(nieuwT, open); opslagen++;
        if (nieuwT === open && k.length) return 'ZAAD=' + (ZAAD + 16000 + i) + ': ongewijzigd opslaan stuurt een vink: ' + JSON.stringify(k);
        if (!alleen) { stuur(a, tz('abc', 'notitie', nieuwT, ++a.klok, voort)); metTekst++; } else if (nieuwT !== open) alleenVakjes++;
        if (k.length) stuur(a, vk('abc', k, alleen ? ++a.klok : a.klok));
        const naRec = pas(new Map(), a.heeft).get('abc'), verwacht = vakjesVanTekst(nieuwT).map((v) => (v.aan ? 'x' : '-')).join(''), kreeg = getoondeVakjes(naRec).map((v) => (v.getoond ? 'x' : '-')).join('');
        if ((alleen || veldSleutel(naRec, 'notitie')[1] === a.p) && kreeg !== verwacht) return 'ZAAD=' + (ZAAD + 16000 + i) + ': na opslaan toont het apparaat ' + kreeg + ' in plaats van ' + verwacht;
      }
    }
    const eind = app.map((a) => { for (const h of alle) if (a.heeft.indexOf(h) === -1) a.heeft.push(h); const rec = pas(new Map(), r.schud(a.heeft.slice())).get('abc'); return tekstMetGetoond(rec) + '\n##' + toon(rec); });
    if (eind[0] !== eind[1] || eind[1] !== eind[2]) return 'ZAAD=' + (ZAAD + 16000 + i) + ': de apparaten tonen aan het eind iets anders';
  }
  return (tikken > 2000 && opslagen > 1500 && alleenVakjes > 200 && ongewijzigd > 300 && metTekst > 500) || 'te weinig gezien: ' + [tikken, opslagen, alleenVakjes, ongewijzigd, metTekst].join();
});

/* Alleen gelezen handelingen (besluit review 13). */
controle('toepassen neemt alleen een handeling aan die door handelingLees is gegaan: een ruwe handeling, een kopie van een gelezen handeling en een nagemaakte worden geweigerd, in regelToe, rondeVan, wachtlaagVan en wachtlaagErbij; de stand blijft zoals hij was', () => {
  const st = standVan([nieuw('abc', 'item', {}, 5)]), goed = gelezen([zet('abc', 'prio', 'hoog', 6)])[0], ruw = zet('abc', 'prio', 'hoog', 6), kopie = JSON.parse(JSON.stringify(goed)), nep = Object.assign({}, goed), fout = { a: 'zet', id: 'abc', v: 'prio', w: 'paars', h: 7, p: P1 };
  const voor = tekst(R(st)), laag = wachtlaagVan(st, [goed]), uit = [];
  for (const h of [ruw, kopie, nep, fout, null, 'zet']) uit.push([gooit(() => regelToe(null, h)), gooit(() => rondeVan(st, [goed, h])), gooit(() => wachtlaagVan(st, [h])), gooit(() => wachtlaagErbij(st, laag, [h]))].every((x) => x === 'deze handeling is niet geleze') ? 'nee' : 'ja');
  return gelijk([uit.join(''), gooit(() => regelToe(null, goed)), gooit(() => rondeVan(st, [goed])), handelingLees(ruw, P1).h !== ruw, tekst(R(st)) === voor, T(st)].join(), 'neeneeneeneeneenee,geen fout,geen fout,true,true,1');
});
controle('een eigen wijziging gaat dezelfde weg als een gelezen logbestand: wat handelingLees afkeurt, kan de schrijver niet in zijn eigen stand krijgen', () => {
  const st = standVan([nieuw('abc', 'item', {}, 5)]), pogingen = [zet('abc', 'prio', 'paars', 9), zet('abc', 'datum', '2026-02-30', 9), zet('0abc', 'prio', 'hoog', 9), zet('abc', 'prio', 'hoog', SYNC_HLC_MAX + 1), nieuw('abd', 'doos', {}, 9)];
  const uit = pogingen.map((x) => { const r = handelingLees(x, P1); return r.h ? 'geldig' : gooit(() => wachtlaagVan(st, [x])); });
  return gelijk(uit.join('|'), Array(5).fill('deze handeling is niet geleze').join('|'));
});
const drietal = (rec, v) => I(rec).velden.get(v); // deze regel zelf: alleen om te zien dat het drietal van een veld bevroren is
controle('wat de kern teruggeeft is bevroren: een gelezen handeling met zijn velden, een record en het drietal van een veld, uit regelToe, een ronde en een wachtlaag; een poging tot wijzigen verandert niets', () => {
  const hs = gelezen([nieuw('abc', 'item', { prio: 'hoog' }, 5), zet('abc', 'datum', '2026', 6)]), los = handelingLees(zet('abd', 'fav', '1', 7), P1).h, st = standNieuw(), r = rondeVan(st, hs); standBijwerken(st, r);
  const w = wachtlaagVan(st, [los]), rec = R(st).get('abc'), uitRegel = regelToe(null, los), dingen = [hs[0], hs[0].v, hs[1], los, rec, drietal(rec, 'prio'), drietal(rec, 'soort'), uitRegel, drietal(uitRegel, 'fav'), R(w).get('abd'), drietal(R(w).get('abd'), 'fav'), r, w];
  const poging = gooit(() => { 'use strict'; drietal(rec, 'prio')[0] = 'laag'; }), poging2 = gooit(() => { 'use strict'; hs[0].v.prio = 'laag'; }), poging3 = gooit(() => { 'use strict'; rec.id = 'abd'; });
  return gelijk([dingen.map((x) => (Object.isFrozen(x) ? 'j' : 'n')).join(''), poging.indexOf('andere fout') === 0, poging2.indexOf('andere fout') === 0, poging3.indexOf('andere fout') === 0, veldWaarde(rec, 'prio'), hs[0].v.prio, rec.id].join(), 'jjjjjjjjjjjjj,true,true,true,hoog,hoog,abc');
});
controle('regelToe weigert een handeling voor een ander record: het record houdt zijn id en zijn velden', () => {
  const r = regelToe(null, gelezen([nieuw('abc', 'item', { prio: 'hoog' }, 5)])[0]), ander = gelezen([zet('abd', 'prio', 'laag', 9)])[0], zelf = gelezen([zet('abc', 'prio', 'laag', 9)])[0];
  return gelijk([gooit(() => regelToe(r, ander)), veldWaarde(r, 'prio'), r.id, veldWaarde(regelToe(r, zelf), 'prio'), regelToe(null, ander).id, regelToe(undefined, ander).id].join(), 'de handeling hoort bij abd, h,hoog,abc,laag,abd,abd');
});
controle('lezen telt alleen de eigen eigenschappen van een element: wat het van een prototype erft, bestaat niet, ook een geërfde vt niet', () => {
  const erf = (basis, eigen) => Object.assign(Object.create(basis), eigen), heel = zet('abc', 'prio', 'hoog', 5, P2);
  const uit = [lees(erf(heel, {})), lees(erf({ a: 'zet' }, { id: 'abc', v: 'prio', w: 'hoog', h: 5 })), lees(erf({ a: 'vernietig' }, { id: 'abc', h: 5 })), lees(erf({ h: 5 }, { a: 'zet', id: 'abc', v: 'prio', w: 'hoog' })), lees(erf({ id: 'abc' }, { a: 'zet', v: 'prio', w: 'hoog', h: 5 })),
    lees(erf({ v: 'prio', w: 'hoog' }, { a: 'zet', id: 'abc', h: 5 })), lees(erf({ s: 'item' }, { a: 'nieuw', id: 'abc', h: 5 })), lees(erf({ w: 'hoog' }, { a: 'zet', id: 'abc', v: 'prio', h: 5 }))];
  const p = handelingLees(erf({ p: P3 }, { a: 'zet', id: 'abc', v: 'prio', w: 'hoog', h: 5 }), P1).h, v = handelingLees(erf({ v: { prio: 'hoog' } }, { a: 'nieuw', id: 'abc', s: 'item', h: 5 }), P1).h;
  const veldenErf = handelingLees({ a: 'nieuw', id: 'abc', s: 'item', v: erf({ prio: 'hoog' }, { fav: '1' }), h: 5 }, P1).h;
  const vtErf = [handelingLees(erf({ vt: [sk(4)] }, { a: 'zet', id: 'abc', v: 'naam', w: 'x', h: 5 }), P1), handelingLees(erf({ vt: [sk(4)] }, { a: 'noem', id: 'abc', v: 'naam', h: 5 }), P1), handelingLees(erf({ vt: { naam: [sk(4)] } }, { a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'x' }, h: 5 }), P1)];
  return gelijk(uit.concat([p.p, Object.keys(v.v).join(), Object.keys(veldenErf.v).join(), vtErf[0].h.vt.length, vtErf[1].reden, vtErf[2].h.vt.naam.length]).join('|'), 'geen handeling|geen handeling|geen handeling|sleutel|id|veldnaam|soort|waarde|' + P1 + '||fav|0|geen verwijzing|0');
});
controle('wat de kern teruggeeft, deelt niets met de ruwe invoer: de ruwe handeling daarna wijzigen verandert de gelezen handeling en de stand niet', () => {
  const ruw = nieuw('abc', 'item', { prio: 'hoog' }, 5), h = handelingLees(ruw, P1).h, st = standNieuw(); standBijwerken(st, rondeVan(st, [h]));
  ruw.v.prio = 'laag'; ruw.v.fav = '1'; ruw.id = 'abd'; ruw.h = 99;
  return gelijk([h.id, h.h, h.v.prio, Object.keys(h.v).join(), veld(R(st), 'abc', 'prio'), R(st).has('abd')].join(), 'abc,5,hoog,prio,hoog|5|' + P1 + ',false');
});
controle('een record met veel velden wordt per ronde hooguit één keer gekopieerd, hoe vaak het ook gewijzigd wordt (geteld, niet geklokt); regelToe kopieert elke keer', () => {
  const v = {}; for (let i = 0; i < 300; i++) v['veld' + i] = 'a';
  const basis = speel([nieuw('abc', 'item', v, 5), nieuw('abd', 'item', v, 5)]), zetjes = gelezen(Array.from({ length: 400 }, (_, i) => zet(i % 2 ? 'abc' : 'abd', 'veld' + (i % 300), 'b', 10 + i)));
  const eenRonde = metTelling(() => afspelen(basis, zetjes));
  const st = standNieuw(basis), tweeRondes = metTelling(() => { const l1 = wachtlaagVan(st, zetjes.slice(0, 200)); wachtlaagErbij(st, l1, zetjes.slice(200)); });
  const zonderWijziging = metTelling(() => afspelen(basis, zetjes.slice(0, 1).concat(zetjes.slice(0, 1))));
  const na = pas(basis, zetjes), nietsNieuws = metTelling(() => afspelen(na, zetjes));
  const los = metTelling(() => { let r = basis.get('abc'); for (const h of zetjes.filter((h) => h.id === 'abc').slice(0, 10)) r = regelToe(r, h); });
  return gelijk([eenRonde, tweeRondes, zonderWijziging, nietsNieuws, los].join(), '2,4,1,0,10');
});
controle('elk record in de laag draagt het id waaronder het staat, ook als het in dezelfde ronde vaker gewijzigd is', () => {
  const u = afspelen(new Map(), gelezen([zet('abc', 'prio', 'hoog', 5), zet('abd', 'fav', '1', 5), nieuw('abc', 'item', { datum: '2026' }, 6), zet('abc', 'prio', 'laag', 7), zet('abd', 'fav', '', 8)]));
  return gelijk([...u.laag].map(([id, r]) => id + '=' + r.id + ':' + veldNamen(r).sort().join('+')).sort().join(' '), 'abc=abc:datum+prio+soort abd=abd:fav');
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

/* == De referentie (besluit review 13) ==
   Een tweede uitwerking van de regeltabel, geschreven door een reviewer die de kern niet kende. Hij begint bij de ruwe
   handelingen: zo wordt ook het lezen vergeleken, wat het eigen orakel hieronder niet doet. */
const REF = require(path.join(__dirname, 'tests', 'sync-referentie.cjs'));
const REF_CAT = { 'geen handeling': 'rommel', 'onbekende actie': 'onbekend', sleutel: 'sleutel', id: 'id', veldnaam: 'veldnaam', 'soort alleen bij nieuw': 'soort', waarde: 'waarde', soort: 'soort', velden: 'vorm', 'soort alleen als s': 'soort',
  'geen tekstveld': 'geentekstveld', 'geen verwijzing': 'geenverwijzing', vakjes: 'vakjes', 'geen vakje': 'geenvakje', ouder: 'ouder', ids: 'ids', 'geen id': 'geenid' };
const refCat = (reden) => REF_CAT[reden] || '??' + reden;
const opNaam = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
/* Sleutels in tekst oplopend: eerst de hlc als getal, dan het profiel. */
const opSleutel = (a, b) => { const x = sleutelLees(a), y = sleutelLees(b); return x[0] !== y[0] ? x[0] - y[0] : x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0; };
/* Het oordeel over één element, van de kern en van de referentie, in dezelfde vorm: bij een geldige handeling ook de
   verwijzingen die tellen (per tekstveld) en het aantal overgeslagen verwijzingen. */
function kernOordeel(x, prof) {
  const r = handelingLees(x, prof);
  if (!r.h) { const c = refCat(r.reden); return JSON.stringify(c === 'rommel' || c === 'onbekend' ? [c] : c === 'geenverwijzing' ? ['vervalt', c, r.overgeslagen] : ['vervalt', c]); }
  if (r.h.a === 'volgorde') return JSON.stringify(['geldt', 'volgorde', r.h.o, r.h.h, r.h.p, r.h.ids, r.vervallen.map(([v]) => [parseInt(v.slice(4), 10), 'id'])]);
  const h = r.h, voort = h.a === 'nieuw' ? Object.keys(h.vt || {}).map((n) => [n, h.vt[n].slice().sort(opSleutel)]) : h.vt ? [[h.v, h.vt.slice().sort(opSleutel)]] : [];
  const velden = h.a === 'nieuw' ? Object.keys(h.v).map((n) => [n, h.v[n]]) : h.a === 'zet' ? [[h.v, h.w]] : h.a === 'vink' ? h.k.map((x) => ['vink.' + x[0] + '.' + x[1], x[2] ? '1' : '']) : [];
  return JSON.stringify(['geldt', h.a, h.id, h.h, h.p, h.a === 'nieuw' ? h.s : '', velden.sort(opNaam), h.a === 'vink' ? [] : r.vervallen.map(([v, rd]) => [v, refCat(rd)]).sort(opNaam),
    voort.sort(opNaam), r.overgeslagen, h.a === 'vink' ? h.k.map((x) => [x[0], x[1], x[2]]) : [], h.a === 'vink' ? r.vervallen.map(([v]) => [parseInt(v.slice(2), 10), 'vakje']) : []]);
}
function refOordeel(x, prof) {
  const r = REF.leesElement(x, prof);
  if (r.t !== 'geldt') return JSON.stringify(r.t !== 'vervalt' ? [r.t] : r.cat === 'geenverwijzing' ? ['vervalt', r.cat, r.overgeslagen] : ['vervalt', r.cat]);
  if (r.a === 'volgorde') return JSON.stringify(['geldt', 'volgorde', r.ouder, r.hlc, r.p, r.ids, r.idVervallen]);
  return JSON.stringify(['geldt', r.a, r.id, r.hlc, r.p, r.a === 'nieuw' ? r.soort : '', r.velden.slice().sort(opNaam), r.veldVervallen.slice().sort(opNaam), Object.keys(r.voort).map((n) => [n, r.voort[n].slice().sort(opSleutel)]).sort(opNaam), r.overgeslagen, r.vakjes || [], r.vakVervallen || []]);
}
/* De stand van de kern in de vorm van de referentie: per record de gewone velden en de tekstvelden, met de
   niet-genoemde teksten en de genoemde sleutels oplopend. */
function kernStandTekst(records) {
  return JSON.stringify([...records.keys()].sort().map((id) => {
    const r = records.get(id), namen = veldNamen(r);
    return [id, namen.filter((v) => !isTekstveld(v)).map((v) => [v, [veldWaarde(r, v)].concat(veldSleutel(r, v))]).sort(opNaam),
      namen.filter(isTekstveld).map((v) => { const k = veldSleutel(r, v), over = (k ? [[veldWaarde(r, v)].concat(k)] : []).concat(andereVersies(r, v)); return [v, over.reverse().map((e) => [e[1] + '.' + e[2], e[0]]), genoemdeSleutels(r, v).sort(opSleutel)]; }).sort(opNaam)];
  }));
}
const kort = (x) => { const s = JSON.stringify(x); return s === undefined ? String(x) : s.length > 90 ? s.slice(0, 90) + '…' : s; };
controle('de referentie zelf ziet verschillen: een andere waarde, een andere sleutel en een ontbrekend record geven een andere stand, en een ongeldige waarde een ander oordeel', () => {
  const s = (ruw) => REF.standTekst(REF.stand(REF.leesLog(ruw, P1).geldig)), basis = [nieuw('abc', 'item', { prio: 'hoog' }, 5), zet('abd', 'fav', '1', 6)];
  return gelijk([s(basis) === s(basis.slice().reverse()), s(basis) !== s([nieuw('abc', 'item', { prio: 'laag' }, 5), basis[1]]), s(basis) !== s([nieuw('abc', 'item', { prio: 'hoog' }, 6), basis[1]]), s(basis) !== s(basis.slice(0, 1)), s(basis) === s(basis.concat([zet('abc', 'prio', 'paars', 9)])),
    refOordeel(zet('abc', 'prio', 'paars', 5), P1), refOordeel(zet('abc', 'kleur', 'kobalt', 5), P1) === kernOordeel(zet('abc', 'kleur', 'kobalt', 5), P1), refOordeel(zet('abc', 'kleur', 'roze', 5), P1), REF.KLEUREN.join() === KLEUREN.join(), REF.HLC_MAX === SYNC_HLC_MAX].join(),
    'true,true,true,true,true,["vervalt","waarde"],true,["vervalt","waarde"],true,true');
});
controle('referentie 1, de stand uit ruwe handelingen: kern en referentie komen op dezelfde stand, ook met stap A2 of een onbekende actie in het bestand (dan niets): 400 runs van 80 handelingen', () => {
  let metRecords = 0;
  for (let i = 0; i < 400; i++) {
    const extra = i % 10 === 9 ? 'onbekend' : undefined, prof = [P1, P2, P3, 'omzet'][i % 4], ruw = gen(toeval(ZAAD + 11000 + i), 80, extra), k = handelingenLees(ruw, prof), rf = REF.leesLog(ruw, prof), st = standNieuw();
    standBijwerken(st, rondeVan(st, k.hs));
    if (kernStandTekst(R(st)) !== REF.standTekst(REF.stand(rf.geldig))) return 'ZAAD=' + (ZAAD + 11000 + i) + ' (' + (extra || 'gewoon') + '): de stand verschilt';
    if (k.toepasbaar !== rf.toepasbaar || k.rommel !== rf.rommel || k.hs.length !== rf.geldig.length || k.overgeslagen !== rf.overgeslagen || JSON.stringify(k.overgeslagenBij.map((x) => [x.i, x.aantal])) !== JSON.stringify(rf.overgeslagenBij)) return 'ZAAD=' + (ZAAD + 11000 + i) + ': toepasbaar ' + k.toepasbaar + '/' + rf.toepasbaar + ', rommel ' + k.rommel + '/' + rf.rommel + ', geldig ' + k.hs.length + '/' + rf.geldig.length + ', overgeslagen ' + k.overgeslagen + '/' + rf.overgeslagen;
    if (!extra && !k.toepasbaar) return 'ZAAD=' + (ZAAD + 11000 + i) + ': een gewoon bestand is niet toepasbaar';
    if (R(st).size > 3) metRecords++;
  }
  return metRecords > 300 || 'te weinig runs met een gevulde stand: ' + metRecords;
});
controle('referentie 2, het lezen per element: geldt, vervalt (met de soort reden), rommel of onbekende actie; de opgeschoonde velden en de vervallen velden: 400 runs van 80 ruwe handelingen, met en zonder profiel van het bestand', () => {
  const soorten = new Set(); let n = 0;
  for (let i = 0; i < 400; i++) {
    const prof = [P1, 'omzet', 'FOUT', undefined, null, 7][i % 6], ruw = gen(toeval(ZAAD + 12000 + i), 80, [undefined, 'onbekend', undefined][i % 3]);
    for (let j = 0; j < ruw.length; j++) {
      const a = kernOordeel(ruw[j], prof), b = refOordeel(ruw[j], prof); n++; soorten.add(JSON.parse(a).slice(0, 2).join(':').replace(/^geldt:.*/, 'geldt'));
      if (a !== b) return 'ZAAD=' + (ZAAD + 12000 + i) + ' plek ' + j + ' ' + kort(ruw[j]) + ': kern ' + a + ', referentie ' + b;
    }
  }
  const verwacht = ['geldt', 'rommel', 'onbekend', 'vervalt:sleutel', 'vervalt:id', 'vervalt:veldnaam', 'vervalt:waarde', 'vervalt:soort', 'vervalt:ouder', 'vervalt:ids', 'vervalt:geenid', 'vervalt:vakjes', 'vervalt:geenvakje', 'vervalt:geentekstveld', 'vervalt:geenverwijzing'], mist = verwacht.filter((x) => !soorten.has(x));
  return (n === 32000 && !mist.length) || 'niet gezien: ' + mist.join() + ' (' + n + ' vergelijkingen)';
});
/* De randen: elk teken op elke plek van een handvol basiswaarden (vervangen, invoegen, weglaten), plus de verdubbeling. */
const RAND_TEKENS = (() => {
  const t = [];
  for (let c = 0; c <= 0xA0; c++) t.push(String.fromCharCode(c));
  for (const c of [0xAD, 0xE9, 0xDF, 0x130, 0x131, 0x17F, 0x212A, 0x660, 0x966, 0xFF10, 0xFF41, 0x2000, 0x200B, 0x200D, 0x2028, 0x2029, 0x202E, 0x3000, 0xFEFF, 0xFFFD, 0xFFFF, 0xD7FF, 0xE000, 0x7FF, 0x800, 0x1680, 0x180E, 0x2060, 0xD800, 0xDBFF, 0xDC00, 0xDFFF, 0xD83D]) t.push(String.fromCharCode(c));
  for (const c of [0x10000, 0x10FFFF, 0x1F600, 0x1D7CE, 0xE0001]) t.push(String.fromCodePoint(c));
  return t.concat(['\uDC00\uD800', '\r\n', 'ab', '00', '..']);
})();
function* varianten(basis) {
  yield basis; yield basis + basis; yield basis + ' ' + basis; yield basis + '\n' + basis; yield basis.slice(1) + basis; yield basis + basis.slice(0, -1);
  for (let i = 0; i <= basis.length; i++) {
    for (const t of RAND_TEKENS) { yield basis.slice(0, i) + t + basis.slice(i); if (i < basis.length) yield basis.slice(0, i) + t + basis.slice(i + 1); }
    if (i < basis.length) yield basis.slice(0, i) + basis.slice(i + 1);
  }
}
const GEEN_TEKST = [undefined, null, 0, 1, -1, 1.5, NaN, true, false, [], ['abc'], {}, { a: 1 }, 123456];
const RANDEN = [
  ['profiel', ['k3m9x2ab', 'omzet', '12345678', 'a0000000'], (v) => profielGeldig(v), (v) => REF.profielGeldig(v)],
  ['sleutel lezen', ['1797673456789.k3m9x2ab', '1.omzet', '4102444800000.zzzzzzzz'], (v) => JSON.stringify(sleutelLees(v)), (v) => JSON.stringify(REF.sleutelUitTekst(v))],
  ['periode', ['2026', '2026-12', '2026-12-19', '2026-W51', '2026-K4', '2024-02-29', '2020-W53', '0001-01-01', '9999-12-31'], (v) => periodeVorm(v) || '', (v) => (REF.isDag(v) ? 'dag' : REF.isWeek(v) ? 'week' : REF.isMaand(v) ? 'maand' : REF.isKwartaal(v) ? 'kwartaal' : REF.isJaar(v) ? 'jaar' : '')],
  ['tijdstip (klaar, gemaakt, weg)', ['2026-12-19T17:57', '0001-01-01T00:00', '9999-12-31T23:59', '2024-02-29T23:59'], (v) => [waardeGeldig('klaar', v), waardeGeldig('gemaakt', v), waardeGeldig('weg', v)].join(), (v) => { const g = v === '' || REF.isTijdstip(v); return [g, g, g].join(); }],
  ['datum en uitgesteld', ['2026-12-19', '2026-W51', '2026-K4', '2026-12-19T17:57', '1'], (v) => [waardeGeldig('datum', v), waardeGeldig('uitgesteld', v)].join(), (v) => [REF.veldOordeel('datum', v) === 'ok', REF.veldOordeel('uitgesteld', v) === 'ok'].join()],
  ['id en ?-id', ['abc', 'abcdefghijkl', 'a1b2c3', 'abc.2026-12-19', 'abc.2026-W51.2026-K4.2026', 'abcdefghijkl.2026-12-19.2026-12-20.2026-12-21', 'zzz.0001-01-01'], (v) => [idGeldig(v), vraagIdVorm(v), vraagIdVorm('0' + v), vraagIdVorm('00' + v), vraagIdVorm('000' + v), idGeldig('0' + v)].join(),
    (v) => [REF.isId(v), REF.isVraagId(v), REF.isVraagId('0' + v), REF.isVraagId('00' + v), REF.isVraagId('000' + v), REF.isId('0' + v)].join()],
  ['veldnaam', ['a', 'naam', 'herhaalNa', 'vink.0123abcd.1', 'vink.ffffffff.999', 'link.ab12', 'a.b.c', 'Z9', 'a'.repeat(40), 'vink.0123abcd.1000', 'link.', 'vink', 'linkvolgorde'], (v) => veldnaamGeldig(v), (v) => REF.isVeldnaam(v)],
  ['link', ['https://a.b', 'https://example.com/', 'https://sub.example.co.uk:8443/pad/naar?x=1&y=2#frag', 'https://a-b.c-d.ef:1', 'https://example.com:65535', 'https://a.b/[x]@!$&\'()*+,;=~{a}|b^c'], (v) => waardeGeldig('link.ab12', v), (v) => v === '' || REF.isLink(v)],
  ['tags', ['#werk', '#werk #prive', '#a #b #c', '#' + 'x'.repeat(50), '#é'], (v) => waardeGeldig('tags', v), (v) => REF.veldOordeel('tags', v) === 'ok'],
  ['naam', ['a', 'Boodschappen doen', 'é'], (v) => waardeGeldig('naam', v), (v) => v === '' || REF.isNaam(v)],
  ['linkvolgorde', ['ab12', 'ab12 cd34', 'a001 a002 a003 a004 a005 a006 a007 a008 a009'], (v) => waardeGeldig('linkvolgorde', v), (v) => REF.veldOordeel('linkvolgorde', v) === 'ok'],
  ['de vaste waarden', ['1', 'hoog', 'laag', 'actie', 'notitie', 'week', 'halfjaar', '31', 'kobalt', 'groenblauw', 'abc'], (v) => ['fav', 'herhaalNa', 'vast', 'inbox', 'volg', 'permanent', 'prio', 'aard', 'herhaal', 'herhaalde', 'maanddag', 'kleur', 'van', 'lijst'].map((n) => (waardeGeldig(n, v) ? 1 : 0)).join(''),
    (v) => ['fav', 'herhaalNa', 'vast', 'inbox', 'volg', 'permanent', 'prio', 'aard', 'herhaal', 'herhaalde', 'maanddag', 'kleur', 'van', 'lijst'].map((n) => (REF.veldOordeel(n, v) === 'ok' ? 1 : 0)).join('')]];
for (const [naam, bases, kern, ref] of RANDEN) {
  controle('referentie 3, de randen van ' + naam + ': elk teken op elke plek van ' + bases.length + ' basiswaarden, en wat geen tekst is', () => {
    let n = 0, ja = 0;
    for (const b of bases) for (const v of varianten(b)) { const a = String(kern(v)), r = String(ref(v)); n++; if (a !== 'false' && a !== '' && a !== 'null' && !/^(false,?)+$/.test(a) && !/^0+$/.test(a)) ja++; if (a !== r) return kort(v) + ': kern ' + a + ', referentie ' + r; }
    for (const v of GEEN_TEKST) { const a = String(kern(v)), r = String(ref(v)); n++; if (a !== r) return kort(v) + ': kern ' + a + ', referentie ' + r; }
    return (n > 1000 && ja >= bases.length && n - ja > 100) || 'te weinig vergeleken of alles hetzelfde: ' + n + ' gevallen, ' + ja + ' geldig';
  });
}
controle('referentie 5, vakjes in losse teksten: de hash, de regel met een vakje, de vakjes van een tekst en "alleen in vakjes verschillen" geven hetzelfde, voor elk teken op elke plek van een handvol regels en voor willekeurige teksten', () => {
  const regelVorm = (v) => (v ? [v.aan ? 1 : 0, v.tekst, v.plek].join('\u0001') : '-'), refVorm = (v) => (v ? [v.stand, v.regeltekst, v.plek].join('\u0001') : '-'); let n = 0, ja = 0;
  const welgevormd = (s) => utf8Bytes(s) >= 0;
  for (const b of ['[ ] melk', '  [x] a b  ', '[X] é\u{1F600}', '[ ] [x] x', ' [ ]  x']) for (const v of varianten(b)) {
    if (v.indexOf('\n') !== -1) continue;
    n++; if (regelMetVakje(v)) ja++;
    if (regelVorm(regelMetVakje(v)) !== refVorm(REF.regelMetVakje(v))) return kort(v) + ': regel met een vakje: kern ' + regelVorm(regelMetVakje(v)) + ', referentie ' + refVorm(REF.regelMetVakje(v));
    if (welgevormd(v) && regelHash(v) !== REF.regelHash(v)) return kort(v) + ': de hash verschilt: ' + regelHash(v) + ' / ' + REF.regelHash(v);
  }
  const r = toeval(ZAAD + 17000), stukken = ['[ ] melk', '[x] melk', '[X] ei', '  [ ] ei ', 'gewoon', '', '[ ]', '- [ ] x', '[ ] \tx', '[x] é', '[ ] [ ] x', '[x] melk\r', ' ', '[ ]  melk'];
  for (let i = 0; i < 3000; i++) {
    const a = Array.from({ length: r.tot(8) }, () => r.uit(stukken)).join('\n'), bRij = a.split('\n'); if (r() < 0.7 && bRij.length) { const k = r.tot(bRij.length); bRij[k] = r.uit(stukken); }
    const b = bRij.join('\n'), kv = vakjesVanTekst(a).map((v) => [v.nr, v.regel, v.volgnr, v.aan ? 1 : 0]), rv = REF.vakjesVanTekst(a).map((v) => [v.regelnr, v.regel, v.volgnr, v.stand]); n++;
    if (JSON.stringify(kv) !== JSON.stringify(rv)) return kort(a) + ': de vakjes verschillen: ' + JSON.stringify(kv) + ' / ' + JSON.stringify(rv);
    if (alleenVakjesAnders(a, b) !== REF.alleenVakjesAnders(a, b)) return kort([a, b]) + ': alleen vakjes anders: kern ' + alleenVakjesAnders(a, b) + ', referentie ' + REF.alleenVakjesAnders(a, b);
    if (alleenVakjesAnders(a, b)) ja++;
  }
  const veel = Array(1002).fill('[ ] ei').join('\n');
  if (JSON.stringify(vakjesVanTekst(veel).map((v) => v.volgnr)) !== JSON.stringify(REF.vakjesVanTekst(veel).map((v) => v.volgnr))) return 'meer dan 999 gelijke regels: het volgnr verschilt';
  return (n > 5000 && ja > 800) || 'te weinig vergeleken: ' + n + ' gevallen, ' + ja + ' keer ja';
});
controle('referentie 6, vinkjes op een record: de getoonde vakjes, de notitie met de getoonde standen, de vergelijkingsbasis, een tik op elk getoond vakje, opslaan van een gewijzigde tekst en de voort bij openen geven hetzelfde: 400 runs met tekst, vinkjes en andere versies door elkaar', () => {
  const pool = ['[ ] melk', '[x] melk', '[X] ei', '  [ ] ei ', 'gewoon', '[ ] brood', '[x] kaas', '', '[ ] \tx', '[ ] melk'], hashes = ['melk', 'ei', 'brood', 'kaas', '\tx', 'weg'].map(regelHash); let metVink = 0, tikN = 0, anders = 0;
  for (let i = 0; i < 400; i++) {
    const r = toeval(ZAAD + 18000 + i), notitie = () => Array.from({ length: 1 + r.tot(7) }, () => r.uit(pool)).join('\n'), ruw = [nieuw('abc', 'item', { notitie: notitie(), naam: 'n' }, 1000 + r.tot(4), r.uit([P1, P2]))];
    for (let k = 4 + r.tot(14); k > 0; k--) {
      const h = 1000 + r.tot(12), p = r.uit([P1, P2, P3]), x = r();
      if (x < 0.55) ruw.push(vk('abc', Array.from({ length: 1 + r.tot(3) }, () => [r.uit(hashes), 1 + r.tot(3), r.tot(2)]), h, p));
      else if (x < 0.8) ruw.push(tz('abc', 'notitie', notitie(), h, genVoort(r), p));
      else if (x < 0.9) ruw.push(zet('abc', 'vink.' + r.uit(hashes) + '.' + (1 + r.tot(2)), r.uit(['1', '']), h, p));
      else ruw.push(noem('abc', 'notitie', genVoort(r), h, p));
    }
    const k = handelingenLees(ruw, P1), rf = REF.leesLog(ruw, P1), rec = pas(new Map(), k.hs).get('abc'), S = REF.stand(rf.geldig), zaad = 'ZAAD=' + (ZAAD + 18000 + i);
    const kg = getoondeVakjes(rec).map((v) => [v.nr, v.regel, v.volgnr, v.getoond ? 1 : 0]), rg = REF.getoondeVakjes(S, 'abc').map((v) => [v.regelnr, v.regel, v.volgnr, v.stand]);
    if (JSON.stringify(kg) !== JSON.stringify(rg)) return zaad + ': de getoonde vakjes verschillen: ' + JSON.stringify(kg) + ' / ' + JSON.stringify(rg);
    if (tekstMetGetoond(rec) !== REF.tekstMetGetoond(S, 'abc')) return zaad + ': de notitie met de getoonde standen verschilt';
    const basis = vakjesBasis(rec), rb = REF.vergelijkingsbasis(S, 'abc');
    if (JSON.stringify(basis) !== JSON.stringify(rb.vakjes) || rb.tekst !== tekstMetGetoond(rec)) return zaad + ': de vergelijkingsbasis verschilt';
    for (const v of getoondeVakjes(rec)) { tikN++; const kk = JSON.stringify(vinkBijTik(v)), rk = JSON.stringify(REF.tikVanVakje({ regel: v.regel, volgnr: v.volgnr, stand: v.getoond ? 1 : 0 })); if (kk !== rk) return zaad + ': een tik op een getoond vakje verschilt: ' + kk + ' / ' + rk; }
    { const o = notitieOpenen(rec); if (o.tekst !== rb.tekst || JSON.stringify(o.basis) !== JSON.stringify(rb.vakjes)) return zaad + ': openen in één keer verschilt van de referentie'; }
    { const t2 = notitie(), kn = JSON.stringify(vinkBijOpslaan(t2, vakjesBasis(rec))), rn = JSON.stringify(REF.nieuwOpBestaandK(S, 'abc', t2)); if (rec && kn !== rn) return zaad + ': de vink bij een nieuw op een bestaand id verschilt: ' + kn + ' / ' + rn; }
    const nieuwT = r() < 0.2 ? tekstMetGetoond(rec) : notitie(), ko = vinkBijOpslaan(nieuwT, basis);
    if (JSON.stringify(ko) !== JSON.stringify(REF.opslaanK(nieuwT, rb.vakjes))) return zaad + ': opslaan verschilt: ' + JSON.stringify(ko) + ' / ' + JSON.stringify(REF.opslaanK(nieuwT, rb.vakjes));
    for (const v of ['notitie', 'naam', 'prio']) if (JSON.stringify(voortBijOpenen(rec, v).sort()) !== JSON.stringify(REF.voortBijOpenen(S, 'abc', v).slice().sort())) return zaad + ': de voort bij openen van ' + v + ' verschilt';
    if (kg.some((v, n) => v[3] !== (vakjesVanTekst(veldWaarde(rec, 'notitie'))[n].aan ? 1 : 0))) metVink++;
    if (ko.length) anders++;
  }
  return (metVink > 150 && tikN > 1000 && anders > 150) || 'te weinig gezien: ' + metVink + ' runs waarin een vinkveld de tekst overstemt, ' + tikN + ' tikken, ' + anders + ' opslagen met een vink';
});
controle('referentie 4, de hele veldtabel als handeling: elke waarde uit de tests bij elke veldnaam, als `zet` en als veld van een `nieuw`, geeft hetzelfde oordeel', () => {
  const namen = VELDTABEL.map((x) => x[0]).concat(['soort', 'constructor', 'toString', 'hasOwnProperty', 'Kleur', 'kleur.x', 'link', 'vink', 'x', '9fout', '']), waarden = new Set(['0', '2', '01', '000', '0abc', 'abc 1', 'ab12 cd34', '\uD800', 'x'.repeat(1001)]); let n = 0;
  for (const [, ja, nee] of VELDTABEL) for (const w of ja.concat(nee)) if (w.length <= 3000) waarden.add(w);
  for (const w of [...waarden].concat(GEEN_TEKST)) for (const v of namen) {
    for (const x of [zet('abc', v, w, 5), nieuw('abc', 'item', { [v]: w, prio: 'hoog' }, 5)]) { const a = kernOordeel(x, P1), b = refOordeel(x, P1); n++; if (a !== b) return kort(x) + ': kern ' + a + ', referentie ' + b; }
  }
  return n > 20000 || 'te weinig vergeleken: ' + n;
});

/* == Eigenschapstests (regel A1, A5; hoofdstuk J) == */
controle('de generator maakt geldige en ongeldige handelingen, met gelijke sleutels en een andere waarde, grote stempels en ids met meer periodes', () => {
  /* De zeldzame redenen en soorten komen uit een handvol vaste handelingen: zo hangt de controle bij geen enkel zaad
     van het toeval af (review 16, K1). */
  const vast = [{ a: 'noem', id: 'abc', v: 'naam', vt: ['1.' + P1], h: 1001 }, { a: 'noem', id: 'abd', v: 'notitie', vt: ['1.' + P1], h: 1002 }, { a: 'noem', id: 'kk9', v: 'naam', vt: ['2.' + P1], h: 1003 }, { a: 'noem', id: 'abc', v: 'notitie', vt: ['2.' + P1], h: 1004 },
    { a: 'noem', id: 'abc', v: 'prio', vt: ['1.' + P1], h: 1005 }, { a: 'noem', id: 'abc', v: 'naam', vt: ['x'], h: 1005 }, { a: 'vink', id: 'abc', k: [], h: 1005 }, { a: 'vink', id: 'abc', k: 'x', h: 1005 }, { a: 'vink', id: 'abc', k: [['0123abcd', 1, 1], [7]], h: 1006 },
    { a: 'volgorde', o: '000', ids: 7, h: 1005 }, { a: 'volgorde', o: 'AB', ids: ['abc'], h: 1005 }, { a: 'volgorde', o: '000', ids: ['AB'], h: 1005 }, { a: 'volgorde', o: '000', ids: ['abc', 'AB', 'abd', 'kk9'], h: 1007 }];
  const ruw = gen(toeval(ZAAD), 6000).concat(vast), r = handelingenLees(ruw, P1), redenen = new Set(r.vervallen.map((x) => x.reden)), u = afspelen(new Map(), r.hs), ids = new Set(r.hs.map((h) => h.id)), hlcs = new Set(r.hs.map((h) => h.h));
  const metO = handelingenLees(gen(toeval(ZAAD), 3000, 'onbekend'), P1), vg = r.hs.filter((h) => h.a === 'volgorde');
  return (r.toepasbaar && r.hs.length > 900 && r.vervallen.length > 600 && r.rommel > 5 && ['id', 'sleutel', 'waarde', 'veldnaam', 'soort', 'geen handeling', 'soort alleen bij nieuw', 'soort alleen als s'].every((x) => redenen.has(x)) && ['ouder', 'ids', 'geen id'].every((x) => redenen.has(x)) && r.vervallen.some((x) => x.veld.indexOf('ids[') === 0) && vg.length > 5 && vg.some((h) => h.ids.length > 2) && u.gelijkeSleutels > 20
    && ['geen verwijzing', 'geen tekstveld'].every((x) => redenen.has(x)) && r.overgeslagen > 100 && r.hs.filter((h) => h.a === 'noem').length > 3 && r.hs.filter((h) => h.vt && h.a === 'zet' && h.vt.length).length > 40
    && ['vakjes', 'geen vakje', 'vakje'].every((x) => redenen.has(x)) && r.hs.filter((h) => h.a === 'vink').length > 5
    && ids.has('kk9.2026.2027-01.2028-K2') && ids.has('abc.2026-12-19.2027-W01') && hlcs.has(SYNC_HLC_MAX) && hlcs.has(2147483648) && hlcs.has(1797673456790) && !hlcs.has(SYNC_HLC_MAX + 1) && !metO.toepasbaar && metO.hs.length === 0)
    || JSON.stringify([r.toepasbaar, r.hs.length, r.vervallen.length, r.rommel, [...redenen], u.gelijkeSleutels, [...ids], [...hlcs].filter((h) => h > 2000), metO.toepasbaar, vg.length, r.overgeslagen, r.hs.filter((h) => h.a === 'noem').length, r.hs.filter((h) => h.vt && h.a === 'zet' && h.vt.length).length, r.hs.filter((h) => h.a === 'vink').length]);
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
    const st = standNieuw(basis), w1 = wachtlaagVan(st, hs.slice(k, m)), w2 = wachtlaagErbij(st, w1, hs.slice(m)), u1 = { laag: R(w1) }, u2 = { laag: R(w2), gewijzigd: w2.gewijzigd }, zaad = 'ZAAD=' + (ZAAD + 4500 + i);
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
          if (isTekstveld(v)) { // een tekstveld blijft bestaan en zijn genoemde sleutels worden nooit minder; de geldende tekst mag wisselen
            const g = new Set(genoemdeSleutels(n.get(id), v));
            if (veldNamen(n.get(id)).indexOf(v) === -1 || genoemdeSleutels(rec, v).some((x) => !g.has(x))) return 'ZAAD=' + (ZAAD + 5000 + i) + ': tekstveld ' + v + ' van ' + id + ' verloor iets';
            continue;
          }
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
    const st = standNieuw(s1), w1 = wachtlaagVan(st, hs.slice(30, 45)), l1 = bevries(R(w1)), lvoor = tekst(l1);
    rondeVan(st, hs.slice(30)); rondeVan(st, hs); wachtlaagErbij(st, w1, hs.slice(45)); wachtlaagErbij(st, w1, hs); momentopname(st, w1); momentopname(st, rondeVan(st, hs)); momentopname(st);
    if (tekst(s1) !== voor || tekst(l1) !== lvoor || T(st) !== 0) return 'ZAAD=' + (ZAAD + 6000 + i);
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
function vingerafdruk(periodeVorm = K.uit.periodeVorm) {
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
controle('de vingerafdruk ziet een verschil: met een kalender die één dag anders beoordeelt (30 december 2011, in één tijdzone ooit overgeslagen; of 29 februari 1900) is de afdruk anders, en zonder wijziging twee keer gelijk', () => {
  const echt = vingerafdruk(), anders = (dag, uitkomst) => vingerafdruk((v) => (v === dag ? uitkomst : periodeVorm(v)));
  return gelijk([vingerafdruk() === echt, anders('2011-12-30', '') !== echt, anders('1900-02-29', 'dag') !== echt, anders('2026-W54', 'week') !== echt, anders('2011-12-30', 'dag') === echt].join(), 'true,true,true,true,true');
});

/* == Prestatie == */
const NORM = process.env.MUTATIE !== '1';
const GRENS_LAAG = 2500; // gemeten ±1,1 s op node en ±0,5 s op bun
controle('prestatienorm 1: 50.000 handelingen toepassen op een lege stand binnen 250 ms (beste van vijf); het lezen erbij binnen 250 ms', () => {
  const { handelingLees, handelingenLees, standNieuw, rondeVan, standBijwerken, wachtlaagVan, wachtlaagErbij, recordVan, veldNamen, veldWaarde, genoemdeSleutels, andereVersies, gelezen, afspelen, pas, standVan, veld, tekst } = LK; // de kern zoals de app hem laadt
  const r = toeval(ZAAD + 9000), ids = Array.from({ length: 5000 }, (_, i) => 'id' + (i + 10000).toString(36)), ruw = [];
  for (const id of ids) ruw.push(nieuw(id, 'item', { lijst: 'x1y2z3', prio: 'hoog', datum: '2026-12-19', gemaakt: '2026-12-19T10:00' }, 1000 + ruw.length));
  const VS = [['prio', ['hoog', 'laag', '']], ['datum', ['2026-12-19', '2026-W51', '']], ['klaar', ['2026-12-19T10:00', '']], ['vast', ['1', '']], ['lijst', ['x1y2z3', 'abc']], ['uitgesteld', ['1', '']]];
  while (ruw.length < 50000) { const [v, ws] = r.uit(VS); ruw.push(zet(r.uit(ids), v, r.uit(ws), 1000 + r.tot(200000), r.uit([P1, P2, P3]))); }
  const hs = handelingenLees(ruw, P1).hs, tLees = beste(5, () => handelingenLees(ruw, P1)), tPas = beste(5, () => afspelen(new Map(), hs));
  if (process.env.METING) console.log('      meting 1: lezen ' + tLees.toFixed(1) + ' ms, toepassen ' + tPas.toFixed(1) + ' ms voor ' + hs.length + ' handelingen');
  return (hs.length === 50000 && (!NORM || (tPas <= 250 && tLees <= 250))) || 'toepassen ' + tPas.toFixed(1) + ' ms, lezen ' + tLees.toFixed(1) + ' ms, ' + hs.length + ' handelingen';
});
controle('prestatienorm 2: 50.000 handelingen op 300 records met elk 500 velden: in één ronde binnen 250 ms, in 100 rondes die elk bij de wachtlaag komen binnen 2,5 s, 500 losse rondes binnen 50 ms', () => {
  const { handelingLees, handelingenLees, standNieuw, rondeVan, standBijwerken, wachtlaagVan, wachtlaagErbij, recordVan, veldNamen, veldWaarde, genoemdeSleutels, andereVersies, gelezen, afspelen, pas, standVan, veld, tekst } = LK; // de kern zoals de app hem laadt
  const r = toeval(ZAAD + 9100), ids = Array.from({ length: 300 }, (_, i) => 'rec' + (i + 100)), vn = Array.from({ length: 500 }, (_, i) => 'veld' + i), ruw = [];
  for (const id of ids) { const v = {}; for (const n of vn) v[n] = 'a'; ruw.push(nieuw(id, 'item', v, 1000 + ruw.length)); }
  const basis = pas(new Map(), gelezen(ruw)), zetjes = [];
  while (zetjes.length < 50000) zetjes.push(zet(r.uit(ids), r.uit(vn), r.uit(['a', 'b', '']), 5000 + zetjes.length, r.uit([P1, P2, P3])));
  const hs = gelezen(zetjes), een = beste(3, () => afspelen(basis, hs));
  const stL = standNieuw(basis); let laagste = 0;
  const rondes = beste(3, () => { let laag = wachtlaagVan(stL, []); for (let k = 0; k < 100; k++) laag = wachtlaagErbij(stL, laag, hs.slice(k * 500, k * 500 + 500)); laagste = R(laag).size; });
  const klein = beste(5, () => { for (let k = 0; k < 500; k++) afspelen(basis, hs.slice(k, k + 1)); });
  if (process.env.METING) console.log('      meting 2: één ronde ' + een.toFixed(1) + ' ms, 100 rondes bij de wachtlaag ' + rondes.toFixed(1) + ' ms, 500 losse rondes van één handeling ' + klein.toFixed(1) + ' ms');
  return (veldNamen(basis.get('rec100')).length === 501 && laagste === 300 && (!NORM || (een <= 250 && rondes <= GRENS_LAAG && klein <= 50))) || 'één ronde ' + een.toFixed(1) + ' ms, 100 rondes ' + rondes.toFixed(1) + ' ms, 500 losse rondes ' + klein.toFixed(1) + ' ms';
});
controle('prestatienorm 4, tekst: 5.000 opeenvolgende wijzigingen van één notitie van 2.000 tekens, elk in een eigen ronde, binnen 600 ms (gemeten 60 tot 90 ms, met uitschieters tot 250 ms doordat de motor soms een tragere vertaling kiest); in één ronde binnen 250 ms; en 50.000 in één ronde binnen 1 s', () => {
  const { handelingLees, handelingenLees, standNieuw, rondeVan, standBijwerken, wachtlaagVan, wachtlaagErbij, recordVan, veldNamen, veldWaarde, genoemdeSleutels, andereVersies, gelezen, afspelen, pas, standVan, veld, tekst } = LK; // de kern zoals de app hem laadt
  const maak = (n) => gelezen([nieuw('abc', 'item', { notitie: 'x'.repeat(2000) }, 1)].concat(Array.from({ length: n }, (_, i) => tz('abc', 'notitie', 'y'.repeat(1990) + String(1000000 + i), 2 + i, [sk(1 + i)]))));
  const hs = maak(5000); let los = Infinity, een = Infinity, groot = Infinity, eind = null;
  for (let k = 0; k < 3; k++) {
    const st = standNieuw(); let t0 = process.hrtime.bigint(); for (const h of hs) standBijwerken(st, rondeVan(st, [h])); los = Math.min(los, Number(process.hrtime.bigint() - t0) / 1e6); eind = R(st).get('abc');
    const st2 = standNieuw(); t0 = process.hrtime.bigint(); standBijwerken(st2, rondeVan(st2, hs)); een = Math.min(een, Number(process.hrtime.bigint() - t0) / 1e6);
    if (tekst(R(st)) !== tekst(R(st2))) return 'los en in één ronde geven een andere stand';
  }
  const veel = maak(50000), st3 = standNieuw(), t0 = process.hrtime.bigint(); standBijwerken(st3, rondeVan(st3, veel)); // pas hier gemaakt: 50.000 grote handelingen in het geheugen maken de losse rondes hierboven trager
  groot = Number(process.hrtime.bigint() - t0) / 1e6;
  if (process.env.METING) console.log('      meting 5: 5.000 tekstwijzigingen in losse rondes ' + los.toFixed(1) + ' ms, in één ronde ' + een.toFixed(1) + ' ms; 50.000 in één ronde ' + groot.toFixed(1) + ' ms');
  return (genoemdeSleutels(eind, 'notitie').length === 5000 && andereVersies(eind, 'notitie').length === 0 && veldWaarde(eind, 'notitie').slice(-7) === '1004999' && genoemdeSleutels(R(st3).get('abc'), 'notitie').length === 50000 && (!NORM || (los <= 600 && een <= 250 && groot <= 1000)))
    || 'losse rondes ' + los.toFixed(1) + ' ms, één ronde ' + een.toFixed(1) + ' ms, 50.000 in één ronde ' + groot.toFixed(1) + ' ms';
});
const vakjesNotitie = (n) => Array.from({ length: n }, (_, i) => '[' + (i % 3 ? ' ' : 'x') + '] regel ' + (i % 500) + ' ' + 'tekst '.repeat(6)).join('\n');
const losStand = (ruwe) => LK.standVan(ruwe);
controle('prestatienorm 5, vinkjes, op de kern zoals de app hem laadt: een notitie van 100.000 tekens met 2.000 vakjes: de getoonde vakjes binnen 5 ms, openen (tekst en basis samen) binnen 5 ms, opslaan (de vink en de vergelijking) binnen 12 ms; een hele tik (het vakje teruggeven, de handeling lezen, bij de wachtlaag zetten en opnieuw tonen) binnen 5 ms; 5.000 tikken toepassen in losse rondes binnen 100 ms op 100 vakjes zonder eerdere vinkjes en binnen 1,5 s op alle 2.000 (waarvan 999 al een vinkveld hebben), zonder de gewone velden of de tekst te kopiëren', () => {
  const notitie = vakjesNotitie(2000).slice(0, 100000), vak = LOS.vakjesVanTekst(notitie).filter((v) => v.volgnr);
  const st = losStand([nieuw('abc', 'item', { notitie }, 5), vk('abc', vak.slice(0, 999).map((v, i) => [v.regel, v.volgnr, i % 2]), 6)]), rec = R(st).get('abc');
  const t1 = beste(7, () => LOS.getoondeVakjes(rec)), t2 = beste(7, () => LOS.notitieOpenen(rec)), open = LOS.notitieOpenen(rec), anders = open.tekst.replace(/\[ \] regel 7 /g, '[x] regel 7 ');
  let kOp = 0; const t5 = beste(7, () => { kOp = LOS.vinkBijOpslaan(anders, open.basis).length + (LOS.alleenVakjesAnders(anders, open.tekst) ? 1 : 0); });
  /* Een hele tik zoals het scherm hem doet, op de wachtlaag. */
  let klok = 100, zichtbaar = 0; const getoond = LOS.getoondeVakjes(rec);
  const t6 = beste(3, () => { let laag = LOS.wachtlaagVan(st, []); for (let i = 0; i < 100; i++) { const n = (i * 37) % getoond.length, v = getoond[n], h = LOS.handelingLees(vk('abc', LOS.vinkBijTik(v), ++klok), P1).h; laag = LOS.wachtlaagErbij(st, laag, [h]); if (LOS.getoondeVakjes(LOS.recordVan(st, laag, 'abc'))[n].getoond !== v.getoond) zichtbaar++; } }) / 100;
  let kop = 0;
  const tikTijd = (aantal, begin) => {
    const tikken = LOS.handelingenLees(Array.from({ length: 5000 }, (_, i) => vk('abc', [[vak[i % aantal].regel, vak[i % aantal].volgnr, i % 2]], 10 + i)), P1).hs; let t = Infinity;
    for (let k = 0; k < 3; k++) { const s2 = losStand([nieuw('abc', 'item', { notitie }, 5), vk('abc', vak.slice(0, begin).map((v) => [v.regel, v.volgnr, 0]), 6)].slice(0, begin ? 2 : 1)), r0 = R(s2).get('abc'); const t0 = process.hrtime.bigint(); for (const h of tikken) LOS.standBijwerken(s2, LOS.rondeVan(s2, [h])); t = Math.min(t, Number(process.hrtime.bigint() - t0) / 1e6); const r1 = R(s2).get('abc'); if (I(r1).velden !== I(r0).velden || I(r1).tekst !== I(r0).tekst || r1 === r0) kop++; }
    return t;
  };
  const t3 = tikTijd(100, 0), t4 = tikTijd(vak.length, 999);
  if (process.env.METING) console.log('      meting 6 (los geladen): ' + vak.length + ' vakjes in 100.000 tekens: getoond ' + t1.toFixed(2) + ' ms, openen ' + t2.toFixed(2) + ' ms, opslaan ' + t5.toFixed(2) + ' ms, een hele tik ' + t6.toFixed(2) + ' ms; 5.000 tikken toepassen: ' + t3.toFixed(1) + ' ms op 100 vakjes, ' + t4.toFixed(1) + ' ms op ' + vak.length);
  return (vak.length > 1500 && notitie.length === 100000 && kop === 0 && kOp >= 2 && zichtbaar === 300 && (!NORM || (t1 <= 5 && t2 <= 5 && t5 <= 12 && t6 <= 5 && t3 <= 100 && t4 <= 1500)))
    || vak.length + ' vakjes; getoond ' + t1.toFixed(2) + ', openen ' + t2.toFixed(2) + ', opslaan ' + t5.toFixed(2) + ', tik ' + t6.toFixed(2) + ' ms; tikken toepassen ' + t3.toFixed(1) + ' en ' + t4.toFixed(1) + ' ms, ' + kop + ' keer gekopieerd, ' + kOp + ', ' + zichtbaar;
});
controle('vinkjes groeien recht mee, ook in de mutatieloop: tonen, openen en opslaan kosten op 16.000 vakjes hooguit veertig keer zoveel als op 1.000 (recht is zestien keer, kwadratisch ruim tweehonderd keer)', () => drieKeer(() => {
  const meet = (n) => {
    const notitie = vakjesNotitie(n), basis = LOS.vakjesVanTekst(notitie).filter((v) => v.volgnr).map((v) => [v.regel, v.volgnr, v.aan ? 0 : 1]), ander = notitie.replace(/\[ \]/g, '[x]');
    return [beste(7, () => LOS.vakjesVanTekst(notitie)), beste(7, () => LOS.vinkBijOpslaan(notitie, basis)), beste(7, () => LOS.alleenVakjesAnders(notitie, ander))];
  };
  const klein = meet(1000), groot = meet(16000), v = groot.map((t, i) => t / klein[i]);
  if (process.env.METING) console.log('      meting 7: 16.000 tegen 1.000 vakjes: de vakjes ' + v[0].toFixed(1) + ' keer, opslaan ' + v[1].toFixed(1) + ' keer, vergelijken ' + v[2].toFixed(1) + ' keer');
  return v.every((x) => x <= 40) || 'verhoudingen ' + v.map((x) => x.toFixed(1)).join(', ');
}));
controle('prestatienorm 3, het echte patroon: 500 rondes van één handeling op een stand van 50.000 records, met het bijwerken van de stand en het opnieuw opbouwen van een laag van 20 wachtende handelingen, binnen 100 ms', () => {
  const { handelingLees, handelingenLees, standNieuw, rondeVan, standBijwerken, wachtlaagVan, wachtlaagErbij, recordVan, veldNamen, veldWaarde, genoemdeSleutels, andereVersies, gelezen, afspelen, pas, standVan, veld, tekst } = LK; // de kern zoals de app hem laadt
  const ruw = []; for (let i = 0; i < 50000; i++) ruw.push(nieuw('id' + (i + 100000).toString(36), 'item', { prio: 'hoog', lijst: 'x1y2z3' }, 1000 + i));
  const hs = gelezen(Array.from({ length: 500 }, (_, i) => zet('id' + (i * 97 + 100000).toString(36), 'prio', i % 2 ? 'laag' : '', 900000 + i, P2)));
  const wachtend = gelezen(Array.from({ length: 20 }, (_, i) => zet('id' + (i * 97 + 100000).toString(36), 'datum', '2026', 800000 + i)));
  let st = null; const zet0 = () => { st = standVan(ruw); };
  let t = Infinity;
  for (let k = 0; k < 3; k++) {
    zet0(); const t0 = process.hrtime.bigint(); let laag = wachtlaagVan(st, wachtend);
    for (const h of hs) { standBijwerken(st, rondeVan(st, [h])); laag = wachtlaagVan(st, wachtend); if (recordVan(st, laag, h.id) === undefined) return 'record weg'; }
    t = Math.min(t, Number(process.hrtime.bigint() - t0) / 1e6); if (R(laag).size !== 20 || T(st) !== 501) return 'laag ' + R(laag).size + ', telling ' + T(st);
  }
  const stand = R(st);
  if (process.env.METING) console.log('      meting 3: 500 rondes met bijwerken en een laag van 20 op 50.000 records ' + t.toFixed(1) + ' ms');
  return (stand.size === 50000 && veld(stand, 'id' + (97 + 100000).toString(36), 'prio') === 'laag|900001|' + P2 && (!NORM || t <= 100)) || t.toFixed(1) + ' ms';
});
controle('een ronde kost niets dat meegroeit met de stand: één handeling op 50.000 records duurt hooguit 1 ms (gemiddeld over 200 rondes)', () => {
  const { handelingLees, handelingenLees, standNieuw, rondeVan, standBijwerken, wachtlaagVan, wachtlaagErbij, recordVan, veldNamen, veldWaarde, genoemdeSleutels, andereVersies, gelezen, afspelen, pas, standVan, veld, tekst } = LK; // de kern zoals de app hem laadt
  const ruw = []; for (let i = 0; i < 50000; i++) ruw.push(nieuw('id' + (i + 100000).toString(36), 'item', { prio: 'hoog' }, 1000 + i));
  const basis = pas(new Map(), gelezen(ruw)), hs = gelezen(Array.from({ length: 200 }, (_, i) => zet('id' + (i * 7 + 100000).toString(36), 'prio', 'laag', 900000 + i)));
  const st = standNieuw(basis); // één stand: standNieuw kopieert de Map die hij krijgt
  const t = beste(5, () => { for (const h of hs) rondeVan(st, [h]); }) / 200;
  if (process.env.METING) console.log('      meting 4: één handeling op 50.000 records ' + (t * 1000).toFixed(1) + ' µs');
  return (basis.size === 50000 && (!NORM || t <= 1)) || (t * 1000).toFixed(0) + ' µs per ronde';
});

/* == Het blok zelf == */
/* WACHTEND: wat de nieuwe kern geeft en de app nog niet aanroept (de oude sync blijft tot de overstap). De lijst mag
   alleen korter worden en moet leeg zijn bij de overstap. */
/* == De boom (stap A3a; regeltabel C en W) == */
const { isLevend, boomVan, boomPlaats, boomKinderen, boomInBeeld, boomGeldigePlek } = K.uit;
const kindTekst = (k, groep) => [k.metPlek.join(','), k.zonderPlek.join(','), k.overige.join(','), k[groep || 'prioLaag'].join(','), k.vraag === null ? '-' : k.vraag].join('/');
/* De referentie noemt de groep met prio laag `laag`, zoals de regeltabel (W9); de kern `prioLaag`, omdat `laag` daar de wachtlaag is. */
/* De boom van een losse verzameling records: een eigen stand eromheen (een boom hoort altijd bij een stand). */
const bm = (records) => boomVan(standNieuw(records)); // standNieuw kopieert de Map
const WEG = '2026-12-01T10:00';
/* Een vast bos: twee contexten (één weggegooid), mappen en lijsten in alle soorten van "ouder klopt niet", en items. */
const BOS = [nieuw('cx1', 'context', {}, 1), nieuw('cx2', 'context', { weg: '2026-12-01T10:00' }, 2),
  nieuw('mp1', 'map', { context: 'cx1' }, 3), nieuw('mp2', 'map', { context: 'cx2' }, 4), nieuw('mp3', 'map', { context: 'cx1', weg: '2026-12-01T10:00' }, 5), nieuw('mp4', 'map', { context: 'zzz' }, 6),
  nieuw('mp5', 'map', { context: '0cx1' }, 7), nieuw('mp6', 'map', { context: 'mp1' }, 8), nieuw('mp7', 'map', {}, 9), nieuw('mp8', 'map', { context: '000' }, 10),
  nieuw('ls1', 'lijst', { map: 'mp1' }, 11), nieuw('ls2', 'lijst', { map: 'mp3' }, 12), nieuw('ls3', 'lijst', { map: '0cx1' }, 13), nieuw('ls4', 'lijst', { map: '0cx2' }, 14), nieuw('ls5', 'lijst', { map: 'mp1', weg: '2026-12-01T10:00' }, 15),
  nieuw('ls6', 'lijst', { map: 'cx1' }, 16), nieuw('ls7', 'lijst', { map: '0000' }, 17), nieuw('ls8', 'lijst', { map: 'ls1' }, 18),
  nieuw('it1', 'item', { lijst: 'ls1' }, 21), nieuw('it2', 'item', { lijst: 'ls5' }, 22), nieuw('it3', 'item', { lijst: '0mp1' }, 23), nieuw('it4', 'item', { lijst: '00cx1' }, 24), nieuw('it5', 'item', { lijst: 'zzz' }, 25),
  nieuw('it6', 'item', { lijst: 'ls2' }, 26), nieuw('it7', 'item', {}, 27), nieuw('it8', 'item', { lijst: '0ls1' }, 28), nieuw('it9', 'item', { lijst: 'ls1', weg: '2026-12-01T10:00' }, 29), nieuw('itA', 'item', { lijst: 'mp1' }, 30),
  nieuw('itb', 'item', { lijst: '0mp3' }, 31), nieuw('itc', 'item', { lijst: '00000' }, 32), nieuw('itd', 'item', { lijst: '000000' }, 33), nieuw('ite', 'item', { lijst: 'half' }, 34), zet('half', 'naam', 'x', 35), zet('los', 'prio', 'hoog', 36)];
controle('de boom, de plaats van elk record (W4, W5): de ouder leeft, is weggegooid (dan de ?-knoop onder de plaats van die ouder), is een ?-id, is onbekend, onvolledig, leeg of van de verkeerde soort; een weggegooid record heeft een plaats, een onvolledig record en een onbekend id niet', () => {
  const b = bm(speel(BOS)), ids = ['cx1', 'cx2', 'mp1', 'mp2', 'mp3', 'mp4', 'mp5', 'mp6', 'mp7', 'mp8', 'ls1', 'ls2', 'ls3', 'ls4', 'ls5', 'ls6', 'ls7', 'ls8', 'it1', 'it2', 'it3', 'it4', 'it5', 'it6', 'it7', 'it8', 'it9', 'itb', 'itc', 'itd', 'ite', 'half', 'los', 'zzz'];
  return gelijk(ids.map((id) => id + '=' + boomPlaats(b, id)).join(' '),
    'cx1= cx2= mp1=cx1 mp2=000 mp3=cx1 mp4=000 mp5=000 mp6=000 mp7=000 mp8=000 ls1=mp1 ls2=0cx1 ls3=0cx1 ls4=0000 ls5=mp1 ls6=0000 ls7=0000 ls8=0000 it1=ls1 it2=0mp1 it3=0mp1 it4=00cx1 it5=00000 it6=ls2 it7=00000 it8=00000 it9=ls1 itb=00cx1 itc=00000 itd=00000 ite=00000 half=null los=null zzz=null');
});
controle('de boom, de plaats van een ?-knoop (W1, W5): 000 hangt aan de wortel, de Map? van een context aan die context, de Lijst? van een map of Map? daaraan; wat geen knoop is, heeft geen plaats', () => {
  const b = bm(speel(BOS));
  return gelijk(['000', '0cx1', '0cx2', '0000', '0mp1', '0mp3', '00cx1', '00000', '0ls1', '0zzz', '000000', '0it1', '00mp1', '', '0', '00', 7, null, undefined, '0half'].map((k) => String(k) + '=' + boomPlaats(b, k)).join(' '),
    '000= 0cx1=cx1 0cx2=cx2 0000=000 0mp1=mp1 0mp3=mp3 00cx1=0cx1 00000=0000 0ls1=null 0zzz=null 000000=null 0it1=null 00mp1=null =null 0=null 00=null 7=null null=null undefined=null 0half=null');
});
controle('de boom, de kinderen van elke knoop (W6, W8, W9): alleen levende records; een ?-knoop is kind als hij in beeld is, ook als dat pas een niveau dieper zit; items staan allemaal in overige; een weggegooide of onbekende knoop heeft geen kinderen', () => {
  const b = bm(speel(BOS)), k = (n) => n + ':' + kindTekst(boomKinderen(b, n));
  return gelijk(['', 'cx1', 'cx2', '000', '0cx1', '0000', 'mp1', 'mp3', 'ls1', 'ls2', '0mp1', '00cx1', '00000', 'it1', 'zzz', 'half', '0cx2'].map(k).join(' | ') + ' | ' + ['000', '0cx1', '0cx2', '0000', '0mp1', '0mp3', '00cx1', '00000', '0mp2', 'cx1', '', '0zzz'].map((q) => (boomInBeeld(b, q) ? 'j' : 'n')).join(''),
    [':/cx1///000', 'cx1://mp1//0cx1', 'cx2:////-', '000://mp2,mp4,mp5,mp6,mp7,mp8//0000', '0cx1://ls2,ls3//00cx1', '0000://ls4,ls6,ls7,ls8//00000', 'mp1://ls1//0mp1', 'mp3:////-', 'ls1://it1//-', 'ls2://it6//-', '0mp1://it2,it3//-', '00cx1://it4,itb//-',
      '00000://it5,it7,it8,itc,itd,ite//-', 'it1:////-', 'zzz:////-', 'half:////-', '0cx2:////-'].join(' | ') + ' | jjnjjnjjnnnn');
});
controle('de boom, geldige plek en de groepen (W7, W9): een plek geldt bij een context met ouder 000, en bij een map of lijst als de ouder in het veld volgorde gelijk is aan het ouderveld, geen ?-id is en leeft; alleen een favoriet gebruikt zijn plek; gelijke plekken op id; zonder plek op id; prio laag achteraan; onder een ?-knoop geldt geen plek', () => {
  const ruw = [nieuw('cxa', 'context', {}, 1), nieuw('cxb', 'context', {}, 2), nieuw('cxc', 'context', {}, 3), nieuw('cxd', 'context', {}, 4), vg('000', ['cxc', 'cxa'], 5), zet('cxd', 'volgorde', 'cxa 1', 6),
    nieuw('mpa', 'map', { context: 'cxa', fav: '1' }, 10), nieuw('mpb', 'map', { context: 'cxa', fav: '1' }, 11), nieuw('mpc', 'map', { context: 'cxa', fav: '1' }, 12), nieuw('mpd', 'map', { context: 'cxa', fav: '1' }, 13), nieuw('mpe', 'map', { context: 'cxa' }, 14),
    nieuw('mpf', 'map', { context: 'cxa', prio: 'laag' }, 15), nieuw('mpg', 'map', { context: 'cxa', fav: '1', prio: 'laag' }, 16), nieuw('mph', 'map', { context: 'cxa', prio: 'hoog' }, 17), nieuw('mpi', 'map', { context: 'cxa', fav: '1' }, 18),
    vg('cxa', ['mpc', 'mpa', 'mpe', 'mpg'], 20), zet('mpb', 'volgorde', 'cxa 2', 21), zet('mpd', 'volgorde', 'cxb 1', 22), zet('mpi', 'volgorde', 'cxa 10', 23),
    nieuw('mpx', 'map', { context: '0cxa', fav: '1', volgorde: '0cxa 1' }, 30), nieuw('mpy', 'map', { context: 'weg1', fav: '1', volgorde: 'weg1 1' }, 31), nieuw('weg1', 'context', { weg: '2026-12-01T10:00' }, 32),
    nieuw('lsa', 'lijst', { map: 'mpa', fav: '1', volgorde: 'mpa 3' }, 40), nieuw('lsb', 'lijst', { map: 'mpa', fav: '1', volgorde: 'mpa 3' }, 41), nieuw('lsc', 'lijst', { map: 'mpa', fav: '1', volgorde: 'mpa 1', weg: '2026-12-01T10:00' }, 42),
    nieuw('ita', 'item', { lijst: 'lsa', fav: '1', prio: 'laag', volgorde: 'lsa 1' }, 50)];
  const b = bm(speel(ruw)), plek = (id) => id + '=' + boomGeldigePlek(b, id);
  return gelijk([kindTekst(boomKinderen(b, '')), kindTekst(boomKinderen(b, 'cxa')), kindTekst(boomKinderen(b, '000')), kindTekst(boomKinderen(b, 'mpa')), kindTekst(boomKinderen(b, 'lsa')),
    ['cxa', 'cxc', 'cxb', 'cxd', 'mpa', 'mpb', 'mpc', 'mpd', 'mpe', 'mpg', 'mpi', 'mpx', 'mpy', 'lsa', 'lsc', 'ita', 'zzz', '000'].map(plek).join(' ')].join(' | '),
    ['cxc,cxa/cxb,cxd///000', 'mpc,mpa,mpb,mpg,mpi/mpd/mpe,mph/mpf/-', '/mpx,mpy///-', 'lsa,lsb////-', '//ita//-',
      'cxa=2 cxc=1 cxb=null cxd=null mpa=2 mpb=2 mpc=1 mpd=null mpe=3 mpg=4 mpi=10 mpx=null mpy=null lsa=3 lsc=null ita=null zzz=null 000=null'].join(' | '));
});
controle('de boom, verwijzingen die op een id lijken: alleen een verwijzing die met 0 begint is een ?-id; een onbekend id waarvan de staart toevallig een levende context, map of lijst is, komt in de algemene ?-knoop; gelijke plekken staan op id, in elke volgorde van binnenkomst', () => {
  const ruw = [nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa' }, 2), nieuw('lsa', 'lijst', { map: 'mpa' }, 3), nieuw('lsx', 'lijst', { map: 'xcxa' }, 4), nieuw('itx', 'item', { lijst: 'xmpa' }, 5), nieuw('ity', 'item', { lijst: 'xxcxa' }, 6), nieuw('mpx', 'map', { context: 'xcxa' }, 7),
    nieuw('mpd', 'map', { context: 'cxa', fav: '1', volgorde: 'cxa 2' }, 8), nieuw('mpc', 'map', { context: 'cxa', fav: '1', volgorde: 'cxa 2' }, 9), nieuw('mpb', 'map', { context: 'cxa', fav: '1', volgorde: 'cxa 2' }, 10), nieuw('mpe', 'map', { context: 'cxa', fav: '1', volgorde: 'cxa 1' }, 11)];
  const b = bm(speel(ruw)), b2 = bm(speel(ruw.slice().reverse()));
  return gelijk([['lsx', 'itx', 'ity', 'mpx'].map((id) => id + '=' + boomPlaats(b, id)).join(' '), kindTekst(boomKinderen(b, 'cxa')), kindTekst(boomKinderen(b2, 'cxa'))].join(' | '), 'lsx=0000 itx=00000 ity=00000 mpx=000 | mpe,mpb,mpc,mpd//mpa//- | mpe,mpb,mpc,mpd//mpa//-');
});
controle('de boom, review 17, vaste gevallen: de staart van een ?-id verliest maar één nul (een lijst met map 00cxa staat in 0000); de geldige plek is een getal, ook van een context; een plek van vier cijfers geldt, en 9 komt voor 10 komt voor 1000; een knoop van duizenden nullen is geen knoop en geeft geen fout', () => {
  const b = bm(speel([nieuw('cxa', 'context', { volgorde: '000 3' }, 1), nieuw('lsa', 'lijst', { map: '00cxa' }, 2), nieuw('lsb', 'lijst', { map: '0cxa' }, 3), nieuw('mpa', 'map', { context: 'cxa', fav: '1', volgorde: 'cxa 9999' }, 4),
    nieuw('mpb', 'map', { context: 'cxa', fav: '1', volgorde: 'cxa 1000' }, 5), nieuw('mpc', 'map', { context: 'cxa', fav: '1', volgorde: 'cxa 10' }, 6), nieuw('mpd', 'map', { context: 'cxa', fav: '1', volgorde: 'cxa 9' }, 7)]));
  const LANG_ID = 'abcdefghijkl.2026-12-19.2026-12-20.2026-12-21', lang = '0'.repeat(20000) + 'cxa', b12 = bm(speel([nieuw(LANG_ID, 'context', {}, 1), nieuw('ita', 'item', { lijst: '00' + LANG_ID }, 2)])); // het langste id (45 tekens) met twee nullen ervoor is nog een knoop
  return gelijk([boomPlaats(b, 'lsa'), boomPlaats(b, 'lsb'), typeof boomGeldigePlek(b, 'cxa'), typeof boomGeldigePlek(b, 'mpa'), boomGeldigePlek(b, 'cxa') + boomGeldigePlek(b, 'mpd'), boomGeldigePlek(b, 'mpa'), kindTekst(boomKinderen(b, 'cxa')),
    boomPlaats(b, lang), boomInBeeld(b, lang), kindTekst(boomKinderen(b, lang)), boomPlaats(b, '000cxa'), boomPlaats(b, '0000cxa'), boomPlaats(b, '0'.repeat(14)), boomPlaats(b12, '00' + LANG_ID), boomPlaats(b12, 'ita'), kindTekst(boomKinderen(b12, '00' + LANG_ID)), boomInBeeld(b12, '0' + LANG_ID), LANG_ID.length].join(' | '),
    ['0000', '0cxa', 'number', 'number', 12, 9999, 'mpd,mpc,mpb,mpa////0cxa', null, false, '////-', null, null, null, '0' + LANG_ID, '00' + LANG_ID, '//ita//-', true, 45].join(' | '));
});
/* Een ronde in de stand verwerken: de boom van die stand houdt zichzelf bij. */
const naRonde = (st, ruw) => standBijwerken(st, rondeVan(st, gelezen(ruw)));
controle('de boom houdt zichzelf bij na standBijwerken, ook als hij nog nooit iets gevraagd is (zo start de app); een map die door een oudere nieuw een lijst blijkt te zijn, verliest zijn lijsten, ook als hij weggegooid was; een keten van 6.000 weggegooide mappen die via hun context naar elkaar wijzen geeft geen fout en een goede index', () => {
  const st1 = standVan([nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa' }, 2)]), b1 = boomVan(st1); naRonde(st1, [zet('mpa', 'weg', WEG, 5), nieuw('mpb', 'map', { context: 'cxa' }, 6)]);
  const st2 = standVan([nieuw('cxa', 'context', {}, 1), nieuw('xxa', 'map', { context: 'cxa' }, 10), nieuw('lsb', 'lijst', { map: 'xxa' }, 11)]), b2 = boomVan(st2), voor2 = boomPlaats(b2, 'lsb'); naRonde(st2, [nieuw('xxa', 'lijst', { map: 'zzz' }, 5)]);
  const st3 = standVan([nieuw('cxa', 'context', {}, 1), nieuw('xxa', 'map', { context: 'cxa', map: 'cxa', weg: WEG }, 10), nieuw('lsb', 'lijst', { map: 'xxa' }, 11)]), b3 = boomVan(st3), voor3 = boomPlaats(b3, 'lsb') + ' ' + kindTekst(boomKinderen(b3, '0cxa')); naRonde(st3, [nieuw('xxa', 'lijst', {}, 5)]);
  const n = 6000, id = (k) => 'm' + (k + 100000).toString(36), ruw = [nieuw('cxa', 'context', {}, 1)]; let h = 2;
  for (let k = 0; k < n; k++) ruw.push(nieuw(id(k), 'map', { context: k + 1 < n ? id(k + 1) : 'cxa', weg: WEG }, h++));
  ruw.push(nieuw('lsa', 'lijst', { map: id(n - 1) }, h++));
  const st4 = standVan(ruw), b4 = boomVan(st4), voor4 = boomPlaats(b4, 'lsa'); let keten;
  try { naRonde(st4, [zet(id(n - 1), 'weg', '', h++)]); keten = voor4 + ' ' + kindTekst(boomKinderen(b4, id(n - 1))); } catch (e) { keten = 'gooit ' + e.constructor.name; }
  return gelijk([kindTekst(boomKinderen(b1, 'cxa')), voor2 + ' ' + boomPlaats(b2, 'lsb') + ' ' + kindTekst(boomKinderen(b2, '0000')) + ' ' + kindTekst(boomKinderen(b2, 'xxa')), voor3 + ' ' + kindTekst(boomKinderen(b3, '0cxa')) + ' ' + kindTekst(boomKinderen(b3, '0000')), keten].join(' | '),
    ['//mpb//-', 'xxa 0000 //lsb,xxa//- ////-', '0cxa //lsb//- ////- //lsb//-', '0cxa //lsa//-'].join(' | '));
});
controle('de boom, drie lagen diep: een item onder een weggegooide lijst onder een weggegooide map verhuist mee als de context weggaat en terugkomt (van de Lijst? van de Map? van die context naar de algemene Lijst? en terug)', () => {
  const st = standVan([nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa', weg: WEG }, 2), nieuw('lsa', 'lijst', { map: 'mpa', weg: WEG }, 3), nieuw('ita', 'item', { lijst: 'lsa' }, 4), nieuw('lsb', 'lijst', { map: 'mpa' }, 5)]), b = boomVan(st);
  const beeld = () => [boomPlaats(b, 'ita'), boomPlaats(b, 'lsb'), kindTekst(boomKinderen(b, '00cxa')), kindTekst(boomKinderen(b, '00000')), kindTekst(boomKinderen(b, '0cxa')), kindTekst(boomKinderen(b, '0000'))].join(' ');
  const een = beeld(); naRonde(st, [zet('cxa', 'weg', WEG, 10)]); const twee = beeld(); naRonde(st, [zet('cxa', 'weg', '', 11)]); const drie = beeld();
  return gelijk([een, twee, drie === een].join(' | '), ['00cxa 0cxa //ita//- ////- //lsb//00cxa ////-', '00000 0000 ////- //ita//- ////- //lsb//00000', true].join(' | '));
});
controle('de boom kijkt door de wachtlaag die bij de vraag genoemd wordt, en werkt zichzelf bij als die wisselt: een laag van wachtlaagVan, een laag die met wachtlaagErbij groeit, weer geen laag, en na standBijwerken de stand zonder de oude laag (review 17, B1)', () => {
  const st = standVan([nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa' }, 2), nieuw('mpb', 'map', { context: 'cxa' }, 3)]), b = boomVan(st), k = (laag) => kindTekst(boomKinderen(b, 'cxa', laag));
  const l1 = wachtlaagVan(st, gelezen([zet('mpa', 'weg', WEG, 10)])), l2 = wachtlaagErbij(st, l1, gelezen([zet('mpb', 'prio', 'laag', 11)])), stappen1 = [k(), k(l1), k(l2), k(l1), k(), k(l2), k(null)];
  naRonde(st, [nieuw('mpc', 'map', { context: 'cxa', fav: '1' }, 20)]);
  const l3 = wachtlaagVan(st, gelezen([zet('mpa', 'weg', WEG, 10), zet('mpb', 'prio', 'laag', 11)]));
  return gelijk(stappen1.concat([k(), k(l3), gooit(() => k(l2)), gooit(() => boomPlaats(b, 'mpa', l1)), k()]).join(' | '),
    ['//mpa,mpb//-', '//mpb//-', '///mpb/-', '//mpb//-', '//mpa,mpb//-', '///mpb/-', '//mpa,mpb//-', '/mpc/mpa,mpb//-', '/mpc//mpb/-', 'de wachtlaag is verouderd: bo', 'de wachtlaag is verouderd: bo', '/mpc/mpa,mpb//-'].join(' | '));
});
/* Review 18, vaste gevallen (de reviewer schreef ze uit). */
const bosje = () => standVan([nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa', fav: '1', volgorde: 'cxa 2' }, 2), nieuw('mpb', 'map', { context: 'cxa' }, 3), nieuw('lsa', 'lijst', { map: 'mpa' }, 4), nieuw('ita', 'item', { lijst: 'lsa' }, 5)]);
const kin = (b, kn, l) => kindTekst(boomKinderen(b, kn, l));
controle('de boom na een fout: een ronde met iets erin dat geen record is, wordt gewoon verwerkt (de boom is weergave, de stand de waarheid) en de boom herstelt zich bij de volgende vraag; hetzelfde bij een wachtlaag met zoiets erin: die vraag geeft een fout, de volgende het goede beeld (H1, H2)', () => {
  const st = bosje(), b = boomVan(st); kin(b, 'cxa');
  const rd = rondeVan(st, gelezen([zet('mpa', 'weg', WEG, 20), zet('mpb', 'prio', 'laag', 21)])), echt = [...R(rd)]; R(rd).clear(); R(rd).set('mpq', { rommel: 1 }); for (const [id, r] of echt) R(rd).set(id, r); // de rommel vooraan
  const fout1 = gooit(() => standBijwerken(st, rd)), metRommel = gooit(() => kin(b, 'cxa')).slice(0, 11); R(st).delete('mpq'); // alleen een test mag zo in de stand schrijven
  const na1 = [fout1, T(st), metRommel, gooit(() => kin(b, 'cxa')), kin(b, 'cxa'), kin(b, '0cxa')].join(' | ');
  const st2 = bosje(), b2 = boomVan(st2); kin(b2, 'cxa');
  const l = wachtlaagVan(st2, gelezen([zet('mpa', 'weg', WEG, 20), zet('mpb', 'prio', 'laag', 21)])); R(l).set('mpq', { rommel: 1 });
  const na2 = [gooit(() => kin(b2, 'cxa', l)).slice(0, 11), gooit(() => kin(b2, 'cxa')), kin(b2, 'cxa'), kin(b2, '0cxa')].join(' | ');
  return gelijk(na1 + ' || ' + na2, 'geen fout | 2 | dit is geen | geen fout | ///mpb/0cxa | //lsa//- || dit is geen | geen fout | mpa//mpb//- | ////-'); // een fout van de kern, geen fout van de motor (AE6)
});
controle('elke vraag aan de boom kijkt zelf door de genoemde wachtlaag, ook als eerste vraag met die laag en als eerste vraag aan een nieuwe boom; meteen daarna één vraag zonder laag of met een andere kijkt dáárdoor; een verouderde laag, een laag van een andere stand en iets wat geen laag is (0, een lege tekst, onwaar) zijn bij elke vraag een fout (H3, H4, H6, H8)', () => {
  const st = bosje(), b = boomVan(st), l = wachtlaagVan(st, gelezen([zet('mpa', 'weg', WEG, 20)])), h3 = [];
  h3.push(boomGeldigePlek(b, 'mpa'), boomGeldigePlek(b, 'mpa', l), boomGeldigePlek(b, 'mpa'), boomInBeeld(b, '0cxa'), boomInBeeld(b, '0cxa', l), boomInBeeld(b, '0cxa'), boomPlaats(b, 'lsa'), boomPlaats(b, 'lsa', l), boomPlaats(b, 'lsa'));
  const st4 = bosje(), l4 = wachtlaagVan(st4, gelezen([zet('mpa', 'weg', WEG, 20)])); naRonde(st4, [zet('ita', 'naam', 'x', 30)]);
  const b4 = boomVan(st4), h4 = [gooit(() => boomPlaats(b4, 'mpa', l4))]; kin(b4, 'cxa'); h4.push(gooit(() => boomGeldigePlek(b4, 'mpa', l4)), gooit(() => boomInBeeld(b4, '0cxa', l4)), gooit(() => boomPlaats(b4, 'mpa', l4)), gooit(() => kin(b4, 'cxa', l4)));
  const st6 = bosje(), ander = bosje(), b6 = boomVan(st6), vreemd = wachtlaagVan(ander, gelezen([zet('mpa', 'weg', WEG, 20)])), h6 = [gooit(() => kin(b6, 'cxa', vreemd)), gooit(() => boomPlaats(boomVan(bosje()), 'mpa', vreemd)), T(st6) === T(ander)];
  const st8 = bosje(), b8 = boomVan(st8), l8 = wachtlaagVan(st8, gelezen([zet('mpa', 'weg', WEG, 20)])), een = boomPlaats(b8, 'lsa', l8), twee = boomPlaats(b8, 'lsa');
  const st9 = bosje(), b9 = boomVan(st9), l9 = wachtlaagVan(st9, gelezen([zet('mpa', 'weg', WEG, 20)])), m9 = wachtlaagVan(st9, gelezen([zet('mpb', 'weg', WEG, 21)])), h8 = [een, twee, boomPlaats(b9, 'lsa', l9), boomPlaats(b9, 'lsa', m9), boomPlaats(b9, 'mpb', m9), kin(b9, 'cxa', m9)];
  const geenLaag = [0, '', false, NaN, 'laag', {}, 7].map((x) => gooit(() => boomPlaats(b8, 'lsa', x))), welGeen = [boomPlaats(b8, 'lsa', null), boomPlaats(b8, 'lsa', undefined)];
  return gelijk([h3.map(String).join(' '), h4.join(), h6.join(), h8.join(' '), geenLaag.join(), welGeen.join()].join(' | '),
    ['2 null 2 false true false mpa 0cxa mpa', Array(5).fill('de wachtlaag is verouderd: bo').join(), 'de wachtlaag is verouderd: bo,de wachtlaag is verouderd: bo,true', '0cxa mpa 0cxa mpa cxa mpa////-', Array(7).fill('dit is geen wachtlaag van wac').join(), 'mpa,mpa'].join(' | '));
});
controle('de boom: een keten van 6.000 weggegooide lijsten die via hun map naar elkaar wijzen geeft geen fout (H5)', () => {
  const n = 6000, id = (i) => 'l' + (i + 100000).toString(36), ruw = [nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa' }, 2)]; let h = 3;
  for (let i = 0; i < n; i++) ruw.push(nieuw(id(i), 'lijst', { map: i + 1 < n ? id(i + 1) : 'mpa', weg: WEG }, h++));
  ruw.push(nieuw('ita', 'item', { lijst: id(n - 1) }, h++));
  const st = standVan(ruw), b = boomVan(st), voor = boomPlaats(b, 'ita');
  return gelijk(voor + ' ' + gooit(() => naRonde(st, [zet('mpa', 'weg', WEG, h++)])) + ' ' + gooit(() => boomPlaats(b, 'ita')) + ' ' + boomPlaats(b, 'ita'), '0mpa geen fout geen fout 00cxa');
});
controle('een stand is van zichzelf: standNieuw kopieert de Map die hij krijgt, zodat twee standen nooit records delen en een ronde op de ene de andere en zijn boom niet raakt (review 18, K2)', () => {
  const bron = speel([nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa' }, 2)]), een = standNieuw(bron), twee = standNieuw(R(een)), b2 = boomVan(twee); kin(b2, 'cxa');
  naRonde(een, [nieuw('mpb', 'map', { context: 'cxa' }, 5)]);
  return gelijk([R(een) !== bron, R(twee) !== R(een), bron.size, R(een).size, R(twee).size, T(twee), kin(b2, 'cxa'), kin(boomVan(een), 'cxa'), R(standNieuw()).size].join(' | '), [true, true, 2, 3, 2, 0, '//mpa//-', '//mpa,mpb//-', 0].join(' | '));
});
/* Willekeurige handelingen voor een bos: weinig ids per niveau, ouders die kloppen, niet kloppen, ?-ids (ook met twee
   nullen), weggooien en terugzetten, favoriet, prio, volgordes (ook hoge plekken), en met `zwaar` vaker een nieuw met
   een lagere sleutel en een andere soort op een bestaand id (dan wisselt de soort). Eigen toevalsreeks: de generator
   hierboven blijft zoals hij is. */
const BOS_IDS = { context: ['cxa', 'cxb', 'cxc'], map: ['mpa', 'mpb', 'mpc', 'mpd'], lijst: ['lsa', 'lsb', 'lsc', 'lsd', 'lse'], item: ['ita', 'itb', 'itc', 'itd', 'ite', 'itf', 'itg', 'ith'] };
function genBos(r, n, klok0, zwaar) {
  const alle = [].concat(BOS_IDS.context, BOS_IDS.map, BOS_IDS.lijst, BOS_IDS.item), uit = []; let klok = klok0 || 1;
  const ouder = (soort) => { const k = r(); return soort === 'map' ? (k < 0.6 ? r.uit(BOS_IDS.context) : r.uit(['000', '0cxa', 'zzz', '', 'mpa', '0', 'xcxa']))
    : soort === 'lijst' ? (k < 0.6 ? r.uit(BOS_IDS.map) : r.uit(['0cxa', '0cxb', '0000', '0mpa', 'zzz', '', 'cxa', 'lsa', '00', '00cxa', '00cxb', 'xmpa']))
      : (k < 0.6 ? r.uit(BOS_IDS.lijst) : r.uit(['0mpa', '0mpb', '00cxa', '00000', '0lsa', 'zzz', '', 'mpa', '000', '000000', '000cxa', '00mpa', 'xlsa'])); };
  const veldVan = { context: null, map: 'context', lijst: 'map', item: 'lijst' }, plekken = [1, 2, 3, 4, 9, 10, 100, 1000, 9999];
  for (let i = 0; i < n; i++) {
    const soort = r.uit(['context', 'map', 'map', 'lijst', 'lijst', 'lijst', 'item', 'item', 'item', 'item']), id = r() < (zwaar ? 0.3 : 0.05) ? r.uit(alle) : r.uit(BOS_IDS[soort]), k = r(), h = zwaar && r() < 0.3 ? 1 + r.tot(klok) : ++klok, p = r.uit([P1, P2]);
    if (k < 0.3) { const v = {}; if (veldVan[soort]) v[veldVan[soort]] = ouder(soort); if (zwaar && r() < 0.3) v[r.uit(['context', 'map', 'lijst'])] = r.uit(alle); if (r() < 0.4) v.fav = '1'; if (r() < 0.2) v.prio = 'laag'; if (r() < 0.1) v.weg = WEG; uit.push(nieuw(id, soort, v, h, p)); }
    else if (k < 0.45 && veldVan[soort]) uit.push(zet(id, r() < 0.9 ? veldVan[soort] : r.uit(['context', 'map', 'lijst']), ouder(soort), h, p));
    else if (k < 0.6) uit.push(zet(id, 'weg', r() < 0.5 ? WEG : '', h, p));
    else if (k < 0.7) uit.push(zet(id, r.uit(['fav', 'prio', 'naam']), r.uit(['1', '', 'laag', 'x']) === 'x' ? '' : r.uit(['1', '']), h, p));
    else if (k < 0.8) uit.push(zet(id, 'volgorde', r.uit(['000', 'cxa', 'mpa', 'lsa', '0cxa', 'zzz']) + ' ' + r.uit(plekken), h, p));
    else if (k < 0.93) { const o = r() < 0.4 ? '000' : r.uit([].concat(BOS_IDS.context, BOS_IDS.map, ['0cxa', '0000'])), bron = o === '000' ? BOS_IDS.context : BOS_IDS.context.indexOf(o) !== -1 ? BOS_IDS.map : BOS_IDS.lijst; uit.push(Object.assign(vg(o, r.schud(bron).slice(0, 1 + r.tot(bron.length)), h), { p })); }
    else uit.push(zet(id, 'prio', r.uit(['hoog', 'laag', '']), h, p));
  }
  return uit.filter((x) => handelingLees(x, P1).h);
}
/* Alles wat de boom zegt, als één tekst: de plaats, de plek en de kinderen van elke knoop die kan bestaan. */
function boomBeeld(b, ids, laag) {
  const vraag = ['000', '0000', '00000'];
  for (const id of ids) { vraag.push('0' + id); vraag.push('00' + id); }
  const knopen = [''].concat(ids, vraag, ['zzz', '0zzz']);
  return knopen.map((k) => k + '>' + boomPlaats(b, k, laag) + '#' + boomGeldigePlek(b, k, laag) + '#' + (boomInBeeld(b, k, laag) ? 'j' : 'n') + '#' + kindTekst(boomKinderen(b, k, laag))).join('\n');
}
for (const zwaar of [false, true]) {
  controle('de boom die zichzelf bijhoudt zegt hetzelfde als een verse boom op dezelfde records' + (zwaar ? ', met de zware generator (soort die wisselt, oude sleutels, dubbele oudervelden)' : '') + ': 300 runs van 12 rondes met verhuizen, weggooien, terugzetten en volgordes; de helft begint zonder eerste vraag; met een wachtlaag van wachtlaagVan, een die groeit met wachtlaagErbij, en heen en weer tussen wel en geen laag', () => {
    let rondes = 0, lagen = 0, erbij = 0, inBeeldN = 0, plekN = 0;
    for (let i = 0; i < 300; i++) {
      const r = toeval(ZAAD + (zwaar ? 21000 : 19000) + i), st = standNieuw(), boom = boomVan(st); let klok = 1;
      if (i % 2) boomKinderen(boom, '');
      for (let ronde = 0; ronde < 12; ronde++) {
        naRonde(st, genBos(r, 1 + r.tot(6), klok, zwaar)); klok += 10;
        const soort = r.tot(4); let laag = soort ? wachtlaagVan(st, gelezen(genBos(r, 1 + r.tot(3), klok + 1000, zwaar))) : null;
        for (let stap = 0; stap < 3; stap++) {
          if (laag && soort === 2) { laag = wachtlaagErbij(st, laag, gelezen(genBos(r, 1 + r.tot(2), klok + 2000 + stap * 10, zwaar))); erbij++; }
          const kijk = soort === 3 && stap === 1 ? null : laag, zicht = momentopname(st, kijk || undefined), ids = [...zicht.keys()].sort(), vers = bm(zicht);
          /* Eerst één losse vraag (een willekeurige van de vier): elke vraag moet zelf door de goede laag kijken. */
          { const kn = r.uit(ids.concat(['', '000', '0000', '00000', '0cxa', '0mpa', '00cxa'])), f = r.uit([boomPlaats, boomGeldigePlek, boomInBeeld, (b, k, l) => kindTekst(boomKinderen(b, k, l))]); if (String(f(boom, kn, kijk)) !== String(f(vers, kn))) return 'ZAAD=' + (ZAAD + (zwaar ? 21000 : 19000) + i) + ' ronde ' + ronde + ' stap ' + stap + ': een losse vraag over ' + JSON.stringify(kn) + ' zegt iets anders dan een verse boom'; }
          const beeld = boomBeeld(boom, ids, kijk);
          if (beeld !== boomBeeld(vers, ids)) return 'ZAAD=' + (ZAAD + (zwaar ? 21000 : 19000) + i) + ' ronde ' + ronde + ' stap ' + stap + ': de boom zegt iets anders dan een verse';
          if (kijk) lagen++; if (/#j#/.test(beeld)) inBeeldN++; if (/#[0-9]+#/.test(beeld)) plekN++;
        }
        rondes++;
      }
    }
    return (rondes === 3600 && lagen > 5000 && erbij > 2000 && inBeeldN > 5000 && plekN > 1500) || 'te weinig gezien: ' + [rondes, lagen, erbij, inBeeldN, plekN].join();
  });
}
controle('referentie 7, de boom: kern en referentie geven van elke knoop dezelfde plaats, dezelfde geldige plek, hetzelfde "in beeld" en dezelfde kinderen in dezelfde groepen en volgorde: het vaste bos en 400 willekeurige bossen vanaf ruwe handelingen, de helft met de zware generator', () => {
  const R = require('./tests/sync-referentie.cjs'); let knopenN = 0, vraagN = 0, plekN = 0;
  const vergelijk = (ruw, naam) => {
    const k = handelingenLees(ruw, P1), rf = R.leesLog(ruw, P1), records = pas(new Map(), k.hs), S = R.stand(rf.geldig), b = bm(records);
    const ids = [...records.keys()].sort(), knopen = ['', '000', '0000', '00000', 'zzz', '0zzz', '0', '00', '000000'];
    for (const id of ids) knopen.push(id, '0' + id, '00' + id, '000' + id);
    for (const kn of knopen) {
      knopenN++;
      const a = [boomPlaats(b, kn), boomGeldigePlek(b, kn), boomInBeeld(b, kn), kindTekst(boomKinderen(b, kn))].join(' # '), c = [R.boomPlaats(S, kn), R.boomGeldigePlek(S, kn), R.boomInBeeld(S, kn), kindTekst(R.boomKinderen(S, kn), 'laag')].join(' # ');
      if (a !== c || typeof boomGeldigePlek(b, kn) !== typeof R.boomGeldigePlek(S, kn)) return naam + ' knoop ' + JSON.stringify(kn) + ': kern ' + a + ' / referentie ' + c;
      if (boomInBeeld(b, kn)) vraagN++; if (boomGeldigePlek(b, kn) !== null) plekN++;
    }
    return '';
  };
  const vast = vergelijk(BOS, 'het vaste bos'); if (vast) return vast;
  for (let i = 0; i < 400; i++) { const r = toeval(ZAAD + 20000 + i), fout = vergelijk(genBos(r, 10 + r.tot(60), 1, i % 2 === 1), 'ZAAD=' + (ZAAD + 20000 + i)); if (fout) return fout; }
  return (knopenN > 20000 && vraagN > 800 && plekN > 120) || 'te weinig gezien: ' + [knopenN, vraagN, plekN].join();
});
controle('de boom is van de kern en van één stand: iets anders dan een stand of een boom geeft een fout; boomVan geeft per stand dezelfde boom; de boom wijzigt de stand en zijn records niet; wat boomKinderen teruggeeft is van de aanroeper (wijzigen bederft de boom niet); een wachtlaag van een andere stand wordt geweigerd', () => {
  const st = standVan([nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa' }, 2), nieuw('mpb', 'map', { context: 'cxa' }, 3)]), b = boomVan(st), ander = standVan([nieuw('cxa', 'context', {}, 1)]), vreemd = wachtlaagVan(ander, []);
  const fouten = [gooit(() => boomVan(new Map())), gooit(() => boomVan(undefined)), gooit(() => boomVan({ records: new Map(), telling: 0 })), gooit(() => boomKinderen({}, '')), gooit(() => boomPlaats(null, 'cxa')), gooit(() => boomInBeeld(undefined, '000')), gooit(() => boomGeldigePlek(7, 'cxa')),
    gooit(() => boomKinderen({ stand: st, vuil: true }, '')), gooit(() => boomKinderen(b, '', vreemd)), gooit(() => boomKinderen(b, '', { stand: st, telling: 0, records: new Map() }))];
  const voorRec = [...R(st).values()], k1 = boomKinderen(b, 'cxa'); k1.overige.push('zzz'); k1.overige.length = 0; k1.vraag = 'x';
  return gelijk(fouten.concat([boomVan(st) === b, boomVan(ander) !== b, kindTekst(boomKinderen(b, 'cxa')), R(st).size, [...R(st).values()].every((r, i) => r === voorRec[i]), T(st), Object.keys(st).sort().join(),
    isLevend(R(st).get('cxa')), isLevend(undefined), isLevend(speel([zet('abc', 'prio', 'hoog', 1)]).get('abc')), isLevend(speel([nieuw('abc', 'item', { weg: WEG }, 1)]).get('abc'))]).join(' | '),
    ['dit is geen stand van standNi', 'dit is geen stand van standNi', 'dit is geen stand van standNi', 'dit is geen boom van boomVan', 'dit is geen boom van boomVan', 'dit is geen boom van boomVan', 'dit is geen boom van boomVan', 'dit is geen boom van boomVan', 'de wachtlaag is verouderd: bo', 'dit is geen wachtlaag van wac',
      true, true, '//mpa,mpb//-', 3, true, 1, '', true, false, false, false].join(' | ')); // een stand is van buiten een leeg kaartje
});
controle('een volgorde die niets verandert, raakt geen record: de ronde is leeg en de records blijven dezelfde (review 16, P2)', () => {
  const st = standVan([nieuw('abc', 'lijst', {}, 1), nieuw('abd', 'lijst', {}, 2), vg('kk9', ['abd', 'abc'], 9)]), voor = [R(st).get('abc'), R(st).get('abd')], rd = rondeVan(st, gelezen([vg('kk9', ['abd', 'abc'], 9), vg('kk9', ['abc', 'abd'], 8)]));
  standBijwerken(st, rd);
  return gelijk([R(rd).size, rd.gewijzigd.length, R(st).get('abc') === voor[0], R(st).get('abd') === voor[1]].join(), '0,0,true,true');
});
const bosRuw = (n) => {
  const ruw = [], nc = Math.max(1, n / 1000), nm = Math.max(1, n / 100), nl = Math.max(1, n / 10); let h = 1;
  for (let i = 0; i < nc; i++) ruw.push(nieuw('cx' + (i + 1000).toString(36), 'context', {}, h++));
  for (let i = 0; i < nm; i++) ruw.push(nieuw('mp' + (i + 1000).toString(36), 'map', { context: 'cx' + (i % nc + 1000).toString(36), fav: i % 5 ? '' : '1' }, h++));
  for (let i = 0; i < nl; i++) ruw.push(nieuw('ls' + (i + 10000).toString(36), 'lijst', { map: 'mp' + (i % nm + 1000).toString(36), fav: i % 5 ? '' : '1', volgorde: 'mp' + (i % nm + 1000).toString(36) + ' ' + (i % 7 + 1) }, h++));
  for (let i = 0; ruw.length < n; i++) ruw.push(nieuw('it' + (i + 100000).toString(36), 'item', { lijst: i % 50 ? 'ls' + (i % nl + 10000).toString(36) : '0mp' + (i % nm + 1000).toString(36), prio: 'hoog' }, h++));
  return ruw;
};
controle('prestatienorm 7, de boom op 50.000 records (50 contexten, 500 mappen, 5.000 lijsten): opbouwen binnen 250 ms; 5.000 wijzigingen van een item (ook verhuizen en weggooien) in 100 rondes verwerken, met de boom erbij, binnen 200 ms; de kinderen van 1.000 knopen opvragen binnen 15 ms; een lijst weggooien en zijn kinderen opvragen binnen 1 ms (de beste van drie)', () => {
  const { standVan, standNieuw, gelezen, rondeVan, standBijwerken, boomVan, boomKinderen, boomPlaats } = LK; // de kern zoals de app hem laadt
  const st = standVan(bosRuw(50000)), items = [...R(st).keys()].filter((id) => id.indexOf('it') === 0), lijsten = [...R(st).keys()].filter((id) => id.indexOf('ls') === 0), N = NORM ? 5000 : 200;
  const tBouw = beste(5, () => boomKinderen(boomVan(standNieuw(R(st))), '')), boom = boomVan(st); boomKinderen(boom, '');
  const hs = gelezen(Array.from({ length: N }, (_, i) => (i % 3 === 0 ? zet(items[i * 7 % items.length], 'lijst', lijsten[i * 13 % lijsten.length], 900000 + i) : i % 3 === 1 ? zet(items[i * 7 % items.length], 'weg', i % 2 ? WEG : '', 900000 + i) : zet(items[i * 7 % items.length], 'prio', 'laag', 900000 + i))));
  /* De norm staat op de rondes mét boom. Dezelfde rondes op een stand zonder boom staan erbij ter vergelijking; het
     verschil van die twee losse metingen schommelt te veel om er een norm op te zetten (review 18, K4). */
  const kaal = standVan(bosRuw(50000)), rondesVan = (s) => { const uit = []; for (let k = 0; k < N; k += 50) uit.push(hs.slice(k, k + 50)); const t0 = process.hrtime.bigint(); for (const deel of uit) standBijwerken(s, rondeVan(s, deel)); return Number(process.hrtime.bigint() - t0) / 1e6; };
  const tKaal = rondesVan(kaal), tMet = rondesVan(st), tItems = Math.max(0, tMet - tKaal); boomKinderen(boom, '');
  const knopen = lijsten.slice(0, 900).concat(['', 'cxrs', 'mprs', '000'], [...R(st).keys()].filter((id) => id.indexOf('mp') === 0).slice(0, 96)); let kinderen = 0;
  const tVraag = beste(5, () => { kinderen = 0; for (const k of knopen) { const u = boomKinderen(boom, k); kinderen += u.metPlek.length + u.zonderPlek.length + u.overige.length + u.prioLaag.length; } });
  const zelfde = boomBeeldKort(boom, knopen, boomKinderen, boomPlaats) === boomBeeldKort(boomVan(standNieuw(new Map(R(st)))), knopen, boomKinderen, boomPlaats);
  let tStruct = Infinity, naWeg = null; // de beste van drie lijsten: één meting kan net een opruimbeurt van de motor treffen
  for (let k = 5; k < 8; k++) { const t1 = process.hrtime.bigint(); standBijwerken(st, rondeVan(st, gelezen([zet(lijsten[k], 'weg', WEG, 990000 + k)]))); naWeg = boomKinderen(boom, lijsten[k]); tStruct = Math.min(tStruct, Number(process.hrtime.bigint() - t1) / 1e6); }
  if (process.env.METING) console.log('      meting 10: de boom op 50.000 records: opbouwen ' + tBouw.toFixed(1) + ' ms, ' + N + ' itemwijzigingen in rondes: ' + tMet.toFixed(1) + ' ms met boom, ' + tKaal.toFixed(1) + ' ms zonder (de boom: ' + tItems.toFixed(1) + ' ms), de kinderen van 1.000 knopen ' + tVraag.toFixed(1) + ' ms (' + kinderen + ' kinderen), een lijst weggooien en opvragen ' + tStruct.toFixed(3) + ' ms');
  return (zelfde && kinderen > 8000 && naWeg.overige.length === 0 && (!NORM || (tBouw <= 250 && tMet <= 200 && tVraag <= 15 && tStruct <= 1)))
    || 'opbouwen ' + tBouw.toFixed(1) + ' ms, items met boom ' + tMet.toFixed(1) + ' ms (zonder ' + tKaal.toFixed(1) + '), vragen ' + tVraag.toFixed(1) + ' ms, structuur ' + tStruct.toFixed(3) + ' ms, ' + kinderen + ' kinderen, gelijk ' + zelfde;
});
function boomBeeldKort(b, knopen, kinderenF, plaatsF) { return knopen.map((k) => k + '>' + plaatsF(b, k) + '#' + kindTekst(kinderenF(b, k))).join('\n'); }
controle('de boom groeit niet mee met het totaal, ook in de mutatieloop: 20 itemwijzigingen, een context met tien levende mappen weggooien en terugzetten, 200 keer wisselen tussen een wachtlaag van tien records en geen laag, en 50 keer een map hernoemen kosten op 50.000 records hooguit tien keer zoveel als op 2.000 (het totaal is vijfentwintig keer zo groot; de beste van drie)', () => {
  const { standVan, gelezen, rondeVan, standBijwerken, wachtlaagVan, boomVan, boomPlaats, boomKinderen } = LK;
  const meet = (n) => {
    /* Eén context met tien mappen; alle lijsten en items hangen daaronder. */
    const ruw = [nieuw('cxa', 'context', {}, 1)]; let h = 2;
    for (let i = 0; i < 10; i++) ruw.push(nieuw('mp' + i, 'map', { context: 'cxa' }, h++));
    for (let i = 0; i < n / 10; i++) ruw.push(nieuw('ls' + (i + 10000).toString(36), 'lijst', { map: 'mp' + (i % 10) }, h++));
    for (let i = 0; ruw.length < n; i++) ruw.push(nieuw('it' + (i + 100000).toString(36), 'item', { lijst: 'ls' + (i % (n / 10) + 10000).toString(36) }, h++));
    const st = standVan(ruw), items = [...R(st).keys()].filter((id) => id.indexOf('it') === 0), boom = boomVan(st); boomPlaats(boom, items[0]); const b = [Infinity, Infinity, Infinity, Infinity];
    for (let keer = 0; keer < 3; keer++) {
      const rd = rondeVan(st, gelezen(Array.from({ length: 20 }, (_, i) => zet(items[(keer * 20 + i) * 7 % items.length], 'weg', (i + keer) % 2 ? WEG : '', 900000 + keer * 1000 + i)))); let t0 = process.hrtime.bigint();
      standBijwerken(st, rd); if (boomPlaats(boom, rd.gewijzigd[0]) === null) return null; b[0] = Math.min(b[0], Number(process.hrtime.bigint() - t0) / 1e6);
      const wegR = rondeVan(st, gelezen([zet('cxa', 'weg', WEG, 950000 + keer * 2)])); t0 = process.hrtime.bigint(); standBijwerken(st, wegR); const leeg = boomKinderen(boom, 'cxa').overige.length;
      const terugR = rondeVan(st, gelezen([zet('cxa', 'weg', '', 950001 + keer * 2)])); standBijwerken(st, terugR); const vol = boomKinderen(boom, 'cxa').overige.length; b[1] = Math.min(b[1], Number(process.hrtime.bigint() - t0) / 1e6);
      if (leeg !== 0 || vol !== 10) return null;
      const laag = wachtlaagVan(st, gelezen(Array.from({ length: 10 }, (_, i) => zet(items[i * 11 % items.length], 'prio', 'laag', 960000 + keer * 100 + i)))); t0 = process.hrtime.bigint();
      for (let k = 0; k < 100; k++) { if (boomPlaats(boom, items[0], laag) === null || boomPlaats(boom, items[0]) === null) return null; } b[2] = Math.min(b[2], Number(process.hrtime.bigint() - t0) / 1e6);
      const namen = Array.from({ length: 50 }, (_, i) => rondeVan(st, gelezen([zet('mp1', 'naam', 'Naam ' + keer + ' ' + i, 970000 + keer * 100 + i)]))); t0 = process.hrtime.bigint();
      standBijwerken(st, namen[0]); for (let k = 1; k < 50; k++) standBijwerken(st, rondeVan(st, gelezen([zet('mp1', 'naam', 'Naam ' + keer + ' ' + k, 970000 + keer * 100 + k)]))); if (boomPlaats(boom, 'ls' + (10001).toString(36)) !== 'mp1') return null; b[3] = Math.min(b[3], Number(process.hrtime.bigint() - t0) / 1e6);
    }
    return b;
  };
  const klein = meet(2000), groot = meet(50000);
  if (!klein || !groot) return 'de boom gaf een verkeerd beeld tijdens de meting';
  if (process.env.METING) console.log('      meting 11: de boom op 2.000 en op 50.000 records: 20 itemwijzigingen ' + klein[0].toFixed(3) + ' en ' + groot[0].toFixed(3) + ' ms; een context met tien mappen weg en terug ' + klein[1].toFixed(3) + ' en ' + groot[1].toFixed(3) + ' ms; 200 keer wisselen van laag ' + klein[2].toFixed(3) + ' en ' + groot[2].toFixed(3) + ' ms; 50 keer een map hernoemen ' + klein[3].toFixed(3) + ' en ' + groot[3].toFixed(3) + ' ms');
  return groot.every((t, i) => t <= 10 * klein[i] + 1) || klein.map((x) => x.toFixed(3)).join(' en ') + ' ms op 2.000, ' + groot.map((x) => x.toFixed(3)).join(' en ') + ' ms op 50.000';
});
/* == Herhalen (stap A3b; regeltabel Z) == */
const { herhaalVolgende, herhaalt, isAfgerond, keerAlGedaan, herhaalAfronden, herhaalTerug, herhaalUit } = K.uit;
/* De handelingen van de kern een sleutel geven en sturen zoals de app dat doet: oplopende sleutels in de volgorde
   van de kern, lezen (alles moet gelden, niets mag vervallen) en in één ronde in de stand. */
const metSleutel = (hs, h0) => hs.map((x, i) => Object.assign({}, x, { h: h0 + i }));
function stuur(st, hs, h0, p) {
  const l = handelingenLees(metSleutel(hs, h0), p || P1);
  if (!l.toepasbaar || l.hs.length !== hs.length || l.vervallen.length || l.overgeslagen) throw new Error('de kern maakte een handeling die niet (helemaal) geldt: ' + JSON.stringify(l.vervallen));
  standBijwerken(st, rondeVan(st, l.hs));
}
const T1 = '2026-12-21T09:00', T2 = '2026-12-21T09:05', T3 = '2026-12-22T08:00';
const actieMet = (v, meer) => standVan([nieuw('lsa', 'lijst', {}, 1), nieuw('abc', 'item', Object.assign({ naam: 'Planten water geven', lijst: 'lsa', datum: '2026-12-31', herhaal: 'maand' }, v), 2)].concat(meer || []));
/* Afronden zoals het scherm het doet: met de datum waar de actie nu op staat. */
/* De kern rekent de volgende keer zelf uit vanaf de dag van `klaar`. Een test die een bepaalde volgende keer wil
   en geen tijdstip geeft, krijgt T1 als de kern daar die keer bij geeft, en anders de dag vlak voor die keer (bij
   een week, maand, kwartaal of jaar de eerste dag ervan): dan is de keer daarvoor net voorbij. Geeft de kern ook
   dan iets anders, dan klopt de test niet. */
const dagTekstUTC = (ms) => new Date(ms).toISOString().slice(0, 10);
const eersteDagVan = (p) => { const j = +p.slice(0, 4), s = periodeVorm(p); if (s === 'dag') return Date.UTC(j, +p.slice(5, 7) - 1, +p.slice(8, 10)) - 86400000; if (s === 'maand') return Date.UTC(j, +p.slice(5, 7) - 1, 1); if (s === 'kwartaal') return Date.UTC(j, 3 * (+p.slice(6) - 1), 1); if (s === 'jaar') return Date.UTC(j, 0, 1); const jan4 = Date.UTC(j, 0, 4); return jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * 86400000 + (+p.slice(6) - 1) * 604800000; };
const klaarVoor = (st, laag, id, volgende) => {
  const r = recordVan(st, laag, id), geeft = (t) => herhaalVolgende(veldWaarde(r, 'datum'), veldWaarde(r, 'herhaal'), t.slice(0, 10), veldWaarde(r, 'maanddag'), veldWaarde(r, 'herhaalNa') === '1');
  if (!r || !herhaalt(r) || !periodeVorm(volgende) || geeft(T1) === volgende) return T1;
  const t = dagTekstUTC(eersteDagVan(volgende)) + 'T09:00';
  if (geeft(t) !== volgende) throw new Error('de test vraagt als volgende keer ' + volgende + ', de kern geeft op ' + t + ' ' + geeft(t));
  return t;
};
const afVol = (st, id, volgende, klaar, volg, laag) => herhaalAfronden(st, laag, id, { datum: veldWaarde(recordVan(st, laag, id), 'datum'), klaar: klaar || klaarVoor(st, laag, id, volgende), volg: !!volg });
const af = (st, id, volgende, klaar, volg, laag) => afVol(st, id, volgende, klaar, volg, laag).handelingen;
const velden = (st, id, namen) => namen.map((v) => v + '=' + veldWaarde(recordVan(st, null, id), v)).join(' ');
const hkort = (hs) => hs.map((x) => (x.a === 'zet' ? x.id + ':' + x.v + '=' + x.w : x.a === 'vink' ? x.id + ':vink' + x.k.length : x.id + ':nieuw')).join(' | ');
const zetV = (id, v, w) => ({ a: 'zet', id, v, w });
const ofMelding = (f) => { try { return f(); } catch (e) { return e.message.replace('synckern: ', 'FOUT '); } };
const terug = (st, id, laag) => ofMelding(() => hkort(herhaalTerug(st, laag, id, { weg: T2 })));
const KOP = (g, d, klaar) => g + ':weg=' + T2 + ' | abc:klaar=' + (klaar || '') + ' | abc:datum=' + d;

controle('herhaalt en isAfgerond: de herhaling moet passen bij de vorm van de datum; een notitie, een lijst, een onvolledig record en een actie zonder (geldige) datum herhalen niet; afgerond is klaar zonder te herhalen', () => {
  const datums = ['2026-12-31', '2026-W52', '2026-12', '2026-K4', '2026', ''], uit = [];
  for (const d of datums) {
    let rij = '';
    for (const h of ['week', 'maand', 'kwartaal', 'halfjaar', 'jaar', '']) {
      const st = standVan([nieuw('abc', 'item', Object.assign({ klaar: T1 }, d ? { datum: d } : {}, h ? { herhaal: h } : {}), 1)]), r = recordVan(st, null, 'abc');
      if (herhaalt(r) === isAfgerond(r)) return 'herhaalt en afgerond zijn gelijk bij ' + d + ' ' + h;
      rij += herhaalt(r) ? '1' : '0';
    }
    uit.push(rij);
  }
  const st = standVan([nieuw('abn', 'item', { aard: 'notitie', datum: '2026-12-31', herhaal: 'week', klaar: T1 }, 1), nieuw('aba', 'item', { aard: 'actie', datum: '2026-12-31', herhaal: 'week' }, 2),
    nieuw('abl', 'lijst', { datum: '2026-12-31', herhaal: 'week', klaar: T1 }, 3), zet('abo', 'datum', '2026-12-31', 4), zet('abo', 'herhaal', 'week', 5), zet('abo', 'klaar', T1, 6),
    nieuw('abw', 'item', { datum: '2026-12-31', herhaal: 'week', weg: T1 }, 7), nieuw('abk', 'item', {}, 8)]);
  const r = (id) => recordVan(st, null, id), b = (id) => (herhaalt(r(id)) ? 'h' : '-') + (isAfgerond(r(id)) ? 'a' : '-');
  return gelijk(uit.join(' ') + ' | ' + ['abn', 'aba', 'abl', 'abo', 'abw', 'abk', 'nix'].map(b).join(' ') + ' | ' + herhaalt(null) + isAfgerond(undefined),
    '111110 100000 011110 001110 000010 000000 | -a h- -- -- h- -- -- | falsefalse');
});
controle('de tabel "past bij" van de kern is gelijk aan die van de schermen', () => {
  const m = /const HERHAAL_BIJ = (\{[^;]*\});/.exec(html);
  return m ? gelijk(JSON.stringify(K.uit.SYNC_HERHAAL_BIJ), JSON.stringify(new Function('return ' + m[1])())) : 'HERHAAL_BIJ niet gevonden';
});
controle('afronden van een herhalende actie: een gedaan item met het id van de actie, een punt en de datum, en de actie naar de volgende keer; precies deze handelingen, met de vaste kop (gedaan item, klaar, datum) vooraan en zonder voort', () => {
  const st = actieMet({ uitgesteld: '1' }), LAAT = '2027-02-27T09:00'; // te laat gedaan: de keer van 31 januari is dan ook voorbij
  return gelijk(JSON.stringify(af(st, 'abc', '2027-02-28', LAAT)), JSON.stringify([
    { a: 'nieuw', id: 'abc.2026-12-31', s: 'item', v: { naam: 'Planten water geven', notitie: '', datum: '2026-12-31', klaar: LAAT, weg: '', volg: '', van: 'abc', herhaalde: 'maand', herhaal: '', maanddag: '31', lijst: 'lsa' } },
    { a: 'zet', id: 'abc', v: 'klaar', w: LAAT }, { a: 'zet', id: 'abc', v: 'datum', w: '2027-02-28' }, { a: 'zet', id: 'abc', v: 'maanddag', w: '31' }, { a: 'zet', id: 'abc', v: 'uitgesteld', w: '' }]));
});
controle('afronden, de gewenste dag: de maanddag van de actie gaat voor de dag van de datum; valt de volgende keer op een andere dag, dan onthoudt de actie de gewenste dag; na afronden (herhaalNa) en per week niet; een periode heeft geen gewenste dag', () => {
  const g = (v, volgende) => { const hs = af(actieMet(v), 'abc', volgende); return (hs[0].v.maanddag || '-') + ' ' + hkort(hs.slice(3)); };
  return gelijk([g({}, '2027-01-31'), g({}, '2027-02-28'), g({ maanddag: '31', datum: '2027-02-28' }, '2027-03-31'), g({ maanddag: '31', datum: '2027-02-28' }, '2027-04-30'), g({ herhaalNa: '1' }, '2027-01-21'),
    g({ herhaalNa: '1', maanddag: '30' }, '2027-01-21'), g({ herhaal: 'week' }, '2027-01-07'), g({ herhaal: 'week', maanddag: '5' }, '2027-01-07'), g({ datum: '2026-12', herhaal: 'kwartaal', maanddag: '5' }, '2027-03'),
    g({ datum: '2026-12-05' }, '2027-01-05'), g({ uitgesteld: '2026-12-25', maanddag: '31' }, '2027-01-31')].join(' / '),
  ['31 ', '31 abc:maanddag=31', '31 abc:maanddag=', '31 ', '31 ', '30 abc:maanddag=', '- ', '- abc:maanddag=', '- abc:maanddag=', '5 ', '31 abc:maanddag= | abc:uitgesteld='].join(' / '));
});
controle('afronden, de velden van het gedane item: wat altijd genoemd wordt (ook herhaal leeg), wat alleen als het gevuld is, en wat nooit meegaat; de notitie gaat mee met de getoonde vinkstanden erin', () => {
  const st = actieMet({ aard: 'actie', gemaakt: '2026-01-01T08:00', linkvolgorde: 'aaaa bbbb', 'link.aaaa': 'https://voorbeeld.example/a', 'link.bbbb': 'https://voorbeeld.example/b', notitie: '[ ] melk\n[x] brood',
    fav: '1', prio: 'hoog', vast: '1', tags: 'thuis', herhaalNa: '1', volgorde: 'lsa 3', uitgesteld: '1', volg: '1', kleur: 'groen' }, [vk('abc', [[regelHash('melk'), 1, 1]], 9), zet('abc', 'link.bbbb', '', 10)]);
  const n = af(st, 'abc', '2027-01-21', T1, true)[0], kaal = af(standVan([nieuw('abk', 'item', { datum: '2026-W52', herhaal: 'week' }, 1)]), 'abk', '2026-W53')[0];
  return gelijk(JSON.stringify([n.id, Object.keys(n.v).sort().join(), n.v.notitie, n.v.volg, n.v['link.aaaa'], n.v.gemaakt, n.v.linkvolgorde, n.v.aard, n.v.herhaal, 'vt' in n, Object.keys(kaal.v).sort().join(), kaal.v.naam + kaal.v.notitie + kaal.v.volg + kaal.v.weg + kaal.v.herhaal + kaal.v.maanddag]),
    JSON.stringify(['abc.2026-12-31', 'aard,datum,gemaakt,herhaal,herhaalde,klaar,lijst,link.aaaa,linkvolgorde,maanddag,naam,notitie,van,volg,weg', '[x] melk\n[x] brood', '1', 'https://voorbeeld.example/a', '2026-01-01T08:00', 'aaaa bbbb', 'actie', '', false,
      'datum,herhaal,herhaalde,klaar,maanddag,naam,notitie,van,volg,weg', '']));
});
controle('afronden en sturen: alles wat de kern maakt, geldt bij het lezen; daarna is het gedane item afgerond en staat het in zijn lijst, en de actie herhaalt nog; twee profielen die dezelfde keer afronden, maken één gedaan item', () => {
  const st = actieMet({ notitie: 'tekst', 'link.aaaa': 'https://voorbeeld.example/a', linkvolgorde: 'aaaa' }), hs1 = af(st, 'abc', '2027-01-31', T1), hs2 = af(st, 'abc', '2027-01-31', T2, true);
  stuur(st, hs1, 100, P1); stuur(st, hs2, 200, P2);
  const g = recordVan(st, null, 'abc.2026-12-31'), a = recordVan(st, null, 'abc'), items = [...R(st).keys()].filter((id) => id.indexOf('abc') === 0).join();
  return gelijk([items, isAfgerond(g), herhaalt(g), herhaalt(a), isAfgerond(a), boomPlaats(boomVan(st), 'abc.2026-12-31'), velden(st, 'abc.2026-12-31', ['klaar', 'volg', 'van', 'herhaalde', 'maanddag', 'link.aaaa']), velden(st, 'abc', ['datum', 'klaar', 'maanddag'])].join(' | '),
    ['abc,abc.2026-12-31', true, false, true, false, 'lsa', 'klaar=' + T2 + ' volg=1 van=abc herhaalde=maand maanddag=31 link.aaaa=https://voorbeeld.example/a', 'datum=2027-01-31 klaar=' + T2 + ' maanddag='].join(' | '));
});
controle('opnieuw afronden op een bestaand gedaan item: de voort noemt alleen de sleutel van de vorige afronding; een aantekening die de gebruiker zelf op het gedane item zette, blijft als andere versie staan, en de tekst van de vorige afronding (ook een verbeterde tikfout) verdwijnt', () => {
  const st = actieMet({ naam: 'Plantn water geven', notitie: 'meterstand noteren' });
  stuur(st, af(st, 'abc', '2027-01-31', T1), 100);
  stuur(st, [{ a: 'zet', id: 'abc.2026-12-31', v: 'notitie', w: 'stand 31 dec: 48213', vt: voortBijOpenen(recordVan(st, null, 'abc.2026-12-31'), 'notitie') }], 200);
  stuur(st, herhaalTerug(st, null, 'abc.2026-12-31', { weg: T2 }), 300);
  stuur(st, [{ a: 'zet', id: 'abc', v: 'naam', w: 'Planten water geven', vt: voortBijOpenen(recordVan(st, null, 'abc'), 'naam') }], 350);
  const hs = af(st, 'abc', '2027-01-31', T3), wasWeg = veldWaarde(recordVan(st, null, 'abc.2026-12-31'), 'weg');
  stuur(st, hs, 400);
  const g = recordVan(st, null, 'abc.2026-12-31'), versies = (veld) => getoondeVersies(g, veld).map((e) => e[0]);
  /* Nog een keer: nu noemt de voort de sleutel van de tweede afronding, en groeit er niets aan. */
  stuur(st, herhaalTerug(st, null, 'abc.2026-12-31', { weg: T2 }), 500); const hs3 = af(st, 'abc', '2027-01-31', T3); stuur(st, hs3, 600);
  const g3 = recordVan(st, null, 'abc.2026-12-31');
  return gelijk(JSON.stringify([wasWeg, hkort(hs), hs[0].vt, veldWaarde(g, 'weg'), veldWaarde(g, 'naam'), versies('naam'), veldWaarde(g, 'notitie'), versies('notitie'), isAfgerond(g), hs3[0].vt, andereVersies(g3, 'naam').length, andereVersies(g3, 'notitie').length]),
    JSON.stringify([T2, 'abc.2026-12-31:nieuw | abc:klaar=' + T3 + ' | abc:datum=2027-01-31', { naam: [sk(100)], notitie: [sk(100)] }, '', 'Planten water geven', [], 'meterstand noteren', ['stand 31 dec: 48213'], true, { naam: [sk(400)], notitie: [sk(400)] }, 0, 1]));
});
controle('de voort bij opnieuw afronden: geen voort als het bestaande record geen veld herhaalde heeft (het is geen gedaan item van de kern); wel als dat veld leeg is; ook de links krijgen hem', () => {
  const vt = (g) => JSON.stringify(af(actieMet({ 'link.aaaa': 'https://voorbeeld.example/a' }, g), 'abc', '2027-01-31')[0].vt) || 'geen';
  return gelijk([vt([nieuw('abc.2026-12-31', 'item', { naam: 'los' }, 3)]), vt([zet('abc.2026-12-31', 'naam', 'los', 3)]), vt([nieuw('abc.2026-12-31', 'item', { herhaalde: '' }, 3, P2)]), vt([zet('abc.2026-12-31', 'herhaalde', 'week', 7)])].join(' / '),
    ['geen', 'geen', JSON.stringify({ naam: [sk(3, P2)], notitie: [sk(3, P2)], 'link.aaaa': [sk(3, P2)] }), JSON.stringify({ naam: [sk(7)], notitie: [sk(7)], 'link.aaaa': [sk(7)] })].join(' / '));
});
controle('opnieuw afronden op een bestaand gedaan item, de vakjes: de vink vergelijkt met de getoonde stand van het gedane item (niet met zijn opgeslagen tekst) en staat na de kop; daarna toont het gedane item de standen van de actie', () => {
  const st = actieMet({ notitie: '[x] een\n[ ] twee\n[x] drie' }, [nieuw('abc.2026-12-31', 'item', { notitie: '[ ] een\n[x] twee\n[x] drie', naam: 'oud' }, 3), vk('abc.2026-12-31', [[regelHash('een'), 1, 1], [regelHash('drie'), 1, 0]], 4)]);
  const hs = af(st, 'abc', '2027-01-31', T1);
  stuur(st, hs, 100);
  return gelijk([hkort(hs), JSON.stringify(hs[3].k.map((x) => [x[0] === regelHash('twee') ? 'twee' : x[0] === regelHash('drie') ? 'drie' : 'een', x[2]])), tekstMetGetoond(recordVan(st, null, 'abc.2026-12-31'))].join(' | '),
    'abc.2026-12-31:nieuw | abc:klaar=' + T1 + ' | abc:datum=2027-01-31 | abc.2026-12-31:vink2 | [["twee",0],["drie",1]] | [x] een\n[ ] twee\n[x] drie');
});
controle('opnieuw afronden op een gedaan item dat weg is (na terugtikken), met meer dan 999 gewijzigde vakjes: de vink gaat mee in handelingen van elk hooguit 999, op volgorde, en alles geldt bij het lezen', () => {
  const regels = (teken) => Array.from({ length: 1200 }, (_, i) => '[' + teken + '] regel ' + i).join('\n'), st = actieMet({ notitie: regels(' ') });
  stuur(st, af(st, 'abc', '2027-01-31', T1), 100);
  stuur(st, herhaalTerug(st, null, 'abc.2026-12-31', { weg: T2 }), 200);
  stuur(st, [{ a: 'zet', id: 'abc', v: 'notitie', w: regels('x'), vt: voortBijOpenen(recordVan(st, null, 'abc'), 'notitie') }], 300);
  const hs = af(st, 'abc', '2027-01-31', T3);
  stuur(st, hs, 400);
  return gelijk([hkort(hs), tekstMetGetoond(recordVan(st, null, 'abc.2026-12-31')) === regels('x')].join(' | '), 'abc.2026-12-31:nieuw | abc:klaar=' + T3 + ' | abc:datum=2027-01-31 | abc.2026-12-31:vink999 | abc.2026-12-31:vink201 | true');
});
controle('een bestaand gedaan item dat onvolledig is (alleen een notitie, geen nieuw) krijgt de vink ook; het gedane item krijgt de klaar van deze afronding, niet die nog van de vorige keer op de actie staat', () => {
  const st = actieMet({ notitie: '[x] een', klaar: T2 }, [tz('abc.2026-12-31', 'notitie', '[ ] een', 3, [])]), hs = af(st, 'abc', '2027-01-31', T3);
  return gelijk(hkort(hs) + ' ' + hs[0].v.klaar + ' ' + ('vt' in hs[0]), 'abc.2026-12-31:nieuw | abc:klaar=' + T3 + ' | abc:datum=2027-01-31 | abc.2026-12-31:vink1 ' + T3 + ' false');
});
controle('de grens van drie: een actie met al drie datums in het id rondt af als een gewone actie (herhaal leeg, klaar gevuld) en maakt geen gedaan item; met twee datums nog wel', () => {
  const diep = 'abc.2026-10-31.2026-11-30.2026-12-31', twee = 'abc.2026-10-31.2026-11-30';
  const st = standVan([nieuw(diep, 'item', { datum: '2027-01-31', herhaal: 'maand', uitgesteld: '1' }, 1), nieuw(twee, 'item', { datum: '2027-01-31', herhaal: 'maand', volg: '1' }, 2), nieuw('abd.2026.2026-K1.2026-W01', 'item', { datum: '2027', herhaal: 'jaar', volg: '1' }, 3)]);
  const hs = af(st, diep, '2027-02-28', T1, true), uit = [hkort(hs), hkort(af(st, diep, '2027-02-28', T1, false)), hkort(af(st, 'abd.2026.2026-K1.2026-W01', '2028', T1, true)), hkort(af(st, twee, '2027-02-28', T1)).split(' | ')[0]];
  stuur(st, hs, 100);
  const r = recordVan(st, null, diep);
  return gelijk(uit.concat([isAfgerond(r), herhaalt(r), R(st).size, hkort(af(st, diep, '2027-02-28'))]).join(' / '),
    [diep + ':herhaal= | ' + diep + ':klaar=' + T1 + ' | ' + diep + ':volg=1 | ' + diep + ':uitgesteld=', diep + ':herhaal= | ' + diep + ':klaar=' + T1 + ' | ' + diep + ':uitgesteld=',
      'abd.2026.2026-K1.2026-W01:herhaal= | abd.2026.2026-K1.2026-W01:klaar=' + T1, twee + '.2027-01-31:nieuw', true, false, 3, ''].join(' / '));
});
controle('afronden opnieuw uitgerekend tegen een nieuwe stand: is de keer die de gebruiker zag al gedaan, dan vervalt de afronding (ook als de actie niet meer herhaalt); is de datum alleen verzet (later of eerder), dan wordt de keer afgerond waar de actie nu op staat; herhaalt de actie niet meer, dan is het een gewone afronding; is hij al klaar of een notitie, dan niets', () => {
  const inv = (o) => Object.assign({ datum: '2026-12-31', klaar: T1, volg: true }, o), a = (st, o, id) => ofMelding(() => hkort(herhaalAfronden(st, null, id || 'abc', inv(o)).handelingen));
  const GEDAAN = nieuw('abc.2026-12-31', 'item', { klaar: T2, van: 'abc' }, 3), kop = (d, volgende) => 'abc.' + d + ':nieuw | abc:klaar=' + T1 + ' | abc:datum=' + volgende;
  const gedaan = actieMet({ datum: '2027-01-31' }, [GEDAAN]), verzet = actieMet({ datum: '2027-01-31' }), eerder = actieMet({ datum: '2026-11-30' }), uit = actieMet({ herhaal: '', uitgesteld: '1' }), uitGedaan = actieMet({ herhaal: '', datum: '2027-01-31' }, [GEDAAN]);
  const uitKlaar = actieMet({ herhaal: '', klaar: T2 }), notitie = actieMet({ aard: 'notitie' }), notitieLos = actieMet({ aard: 'notitie', herhaal: '' }), volgt = actieMet({ herhaal: '', volg: '1' }), zonder = actieMet({ datum: '' });
  const nietGedaan = (v) => a(actieMet({ datum: '2027-01-31' }, [nieuw('abc.2026-12-31', 'item', Object.assign({ klaar: T2, van: 'abc' }, v), 3)])).split(' | ')[0];
  return gelijk([a(gedaan), a(verzet).slice(0, kop('2027-01-31', '2027-02-28').length), a(eerder).slice(0, kop('2026-11-30', '2026-12-30').length), a(uit), a(uit, { volg: false }), a(uit, { volgende: 'onzin', datum: 'ook onzin' }), a(uitGedaan), a(uitKlaar), a(notitie), a(notitieLos), a(volgt), a(zonder),
    nietGedaan({ weg: T2 }), nietGedaan({ klaar: '' }), nietGedaan({ van: 'abd' }), nietGedaan({ van: '' }), nietGedaan({ herhaal: 'maand', datum: '2026-12-31' }), a(verzet, { datum: 'geen datum' }).split(' | ')[0], a(gedaan, { datum: '2026-12-3' }).split(' | ')[0]].join(' / '),
  ['', kop('2027-01-31', '2027-02-28'), kop('2026-11-30', '2026-12-30'), 'abc:klaar=' + T1 + ' | abc:volg=1 | abc:uitgesteld=', 'abc:klaar=' + T1 + ' | abc:uitgesteld=', 'abc:klaar=' + T1 + ' | abc:volg=1 | abc:uitgesteld=', '', '', '', '', 'abc:klaar=' + T1, 'abc:klaar=' + T1 + ' | abc:volg=1',
    'abc.2027-01-31:nieuw', 'abc.2027-01-31:nieuw', 'abc.2027-01-31:nieuw', 'abc.2027-01-31:nieuw', 'abc.2027-01-31:nieuw', 'abc.2027-01-31:nieuw', 'abc.2027-01-31:nieuw'].join(' / '));
});
/* ===== De volgende keer (regeltabel AK) ===== */
const hv = (datum, herhaal, vandaag, maanddag, na) => { try { return herhaalVolgende(datum, herhaal, vandaag, maanddag || '', !!na) || 'leeg'; } catch (e) { return e.soort; } };
controle('de volgende keer, het vaste schema (AK2.4 tot 2.6): de eerste keer na de datum die op de dag van afronden niet voorbij is; een vaste dag is ook vandaag voorbij, een periode die nog loopt niet; de 31e wordt in een korte maand de laatste dag en daarna weer de 31e; schrikkeldag, jaarwisseling en week 53', () => {
  return gelijk([hv('2026-12-31', 'maand', '2026-12-21'), hv('2026-12-31', 'maand', '2027-01-30'), hv('2026-12-31', 'maand', '2027-01-31'), hv('2026-12-31', 'maand', '2027-02-27'), hv('2026-12-31', 'maand', '2027-02-28'), hv('2027-02-28', 'maand', '2027-02-28', '31'), hv('2027-02-28', 'maand', '2027-02-28'),
    hv('2024-02-29', 'jaar', '2024-03-01'), hv('2024-02-29', 'jaar', '2027-12-31'), hv('2027-02-28', 'jaar', '2027-03-01', '29'), hv('2026-11-30', 'kwartaal', '2026-12-01'), hv('2026-08-31', 'halfjaar', '2026-09-01'), hv('2026-12-31', 'week', '2026-12-31'), hv('2026-12-31', 'week', '2027-01-06'), hv('2026-12-31', 'week', '2027-01-07'), hv('2026-12-31', 'week', '2020-01-01'),
    hv('2026-W52', 'week', '2026-12-21'), hv('2026-W52', 'week', '2027-01-03'), hv('2026-W52', 'week', '2027-01-04'), hv('2026-W53', 'week', '2027-01-03'), hv('2020-W53', 'week', '2021-01-03'), hv('2020-W52', 'week', '2020-12-21'), hv('2027-W01', 'week', '2027-01-17'), hv('2027-W01', 'week', '2027-01-18'),
    hv('2026-12', 'maand', '2026-12-21'), hv('2026-12', 'maand', '2027-01-31'), hv('2026-12', 'maand', '2027-02-01'), hv('2026-12', 'kwartaal', '2027-03-31'), hv('2026-12', 'kwartaal', '2027-04-01'), hv('2026-12', 'halfjaar', '2026-12-21'), hv('2026-12', 'jaar', '2028-01-01'),
    hv('2026-K4', 'kwartaal', '2026-12-21'), hv('2026-K4', 'kwartaal', '2027-03-31'), hv('2026-K4', 'kwartaal', '2027-04-01'), hv('2026-K4', 'halfjaar', '2027-04-01'), hv('2026-K4', 'halfjaar', '2027-07-01'), hv('2026-K4', 'jaar', '2028-01-01'), hv('2026-K3', 'halfjaar', '2026-12-21'), hv('2026', 'jaar', '2026-12-21'), hv('2026', 'jaar', '2027-12-31'), hv('2026', 'jaar', '2028-01-01')].join(' '),
  '2027-01-31 2027-01-31 2027-02-28 2027-02-28 2027-03-31 2027-03-31 2027-03-28 2025-02-28 2028-02-29 2028-02-29 2027-02-28 2027-02-28 2027-01-07 2027-01-07 2027-01-14 2027-01-07 2026-W53 2026-W53 2027-W01 2027-W01 2021-W01 2020-W53 2027-W02 2027-W03 2027-01 2027-01 2027-02 2027-03 2027-06 2027-06 2028-12 2027-K1 2027-K1 2027-K2 2027-K2 2027-K4 2028-K4 2027-K1 2027 2027 2028');
});
controle('de volgende keer, na afronden (AK2.7): één stap na de dag van afronden, en bij een periode de periode waarin die dag valt; de gewenste dag telt dan niet; te vroeg afgerond gaat de actie toch naar een latere keer (het vaste schema)', () => {
  const n = (d, h, v, md) => hv(d, h, v, md, true);
  return gelijk([n('2026-12-31', 'maand', '2026-12-21'), n('2026-12-31', 'maand', '2026-12-21', '30'), n('2026-12-31', 'maand', '2027-01-31'), n('2026-12-31', 'week', '2026-12-21'), n('2026-12-31', 'week', '2026-12-24'), n('2026-12-31', 'week', '2026-12-25'), n('2024-02-29', 'jaar', '2024-02-29'), n('2026-08-31', 'halfjaar', '2026-08-31'),
    n('2026-12-31', 'maand', '2026-10-15'), n('2026-12-31', 'maand', '2026-11-30'), n('2026-12-31', 'maand', '2026-12-01'), n('2026-12-31', 'maand', '2026-10-15', '30'),
    n('2026-W52', 'week', '2026-12-21'), n('2026-W52', 'week', '2026-12-14'), n('2026-W52', 'week', '2026-12-13'), n('2026-W52', 'week', '2027-02-01'), n('2027-03', 'maand', '2027-02-25'), n('2027-03', 'maand', '2027-03-25'), n('2027-03', 'maand', '2027-01-31'), n('2027-03', 'kwartaal', '2027-03-25'), n('2027-03', 'jaar', '2027-02-25'),
    n('2027-K1', 'kwartaal', '2027-03-31'), n('2027-K1', 'kwartaal', '2026-12-31'), n('2027-K1', 'kwartaal', '2026-12-30'), n('2027-K1', 'halfjaar', '2027-01-01'), n('2027', 'jaar', '2026-03-01'), n('2027', 'jaar', '2027-03-01'), n('2027', 'jaar', '2025-03-01')].join(' '),
  '2027-01-21 2027-01-21 2027-02-28 2027-01-07 2027-01-07 2027-01-01 2025-02-28 2027-02-28 2027-01-31 2027-01-31 2027-01-01 2027-01-30 2026-W53 2026-W53 2026-W53 2027-W06 2027-04 2027-04 2027-04 2027-06 2028-02 2027-K2 2027-K2 2027-K2 2027-K3 2028 2028 2028');
});
controle('de volgende keer, fouten en grenzen (AK2.1, 2.2, 2.9): een dag van afronden die geen dag is, een maanddag die niet leeg of 1 t/m 31 is en een na die geen waar of onwaar is zijn een fout van de aanroeper, in die volgorde; een datum en herhaling die niet bij elkaar passen geven leeg; na het jaar 9999 is er geen volgende keer', () => {
  const f = (...a) => { try { return herhaalVolgende(...a) || 'leeg'; } catch (e) { return e.soort + ':' + e.message.slice(10, 28); } };
  return gelijk([f('2026-12-31', 'maand', '2026-12', '', false), f('2026-12-31', 'maand', '2026-02-30', '', false), f('2026-12-31', 'maand', 20261221, '', false), f('2026-12-31', 'maand', '2026-12-21', '0', false), f('2026-12-31', 'maand', '2026-12-21', '32', false), f('2026-12-31', 'maand', '2026-12-21', '05', false), f('2026-12-31', 'maand', '2026-12-21', 5, false), f('2026-12-31', 'maand', '2026-12-21', undefined, false),
    f('2026-12-31', 'maand', '2026-12-21', '', 1), f('2026-12-31', 'maand', '2026-12-21', '', undefined), f('x', 'maand', 'x', 'x', 'x'), f('x', 'maand', '2026-12-21', 'x', 'x'), f('x', 'maand', '2026-12-21', '', 'x'), f('2026-12-21', 'maand', '2026-12-21', '1', false), f('2026-12-21', 'maand', '2026-12-21', '31', true),
    f('2026-12', 'week', '2026-12-21', '', false), f('2026-W52', 'maand', '2026-12-21', '', false), f('2026-K4', 'maand', '2026-12-21', '', false), f('2026', 'kwartaal', '2026-12-21', '', false), f('2026-12-31', 'dag', '2026-12-21', '', false), f('2026-12-31', '', '2026-12-21', '', false), f('', 'maand', '2026-12-21', '', false), f(null, 'maand', '2026-12-21', '', false), f('2026-12-32', 'maand', '2026-12-21', '', false), f('2026-12-31', 'constructor', '2026-12-21', '', false),
    f('9999-12-31', 'week', '9999-12-01', '', false), f('9999-12-24', 'week', '9999-12-01', '', false), f('9999-12-25', 'week', '9999-12-25', '', true), f('9999-12-24', 'week', '9999-12-24', '', true), f('9999', 'jaar', '9999-01-01', '', false), f('9998', 'jaar', '9999-12-31', '', false), f('9999-12', 'maand', '9999-01-01', '', true), f('9999-K4', 'halfjaar', '2026-01-01', '', false), f('9999-W52', 'week', '2026-01-01', '', false), f('9999-W51', 'week', '2026-01-01', '', false),
    f('0001-01-01', 'week', '0001-01-01', '', false), f('0001-01-01', 'jaar', '2026-12-21', '', false), f('2026-12-31', 'week', '0001-01-01', '', true)].join(' | '),
  ['gebruik:de volgende keer v', 'gebruik:de volgende keer v', 'gebruik:de volgende keer v', 'gebruik:de dag van de maan', 'gebruik:de dag van de maan', 'gebruik:de dag van de maan', 'gebruik:de dag van de maan', 'gebruik:de dag van de maan', 'gebruik:na afronden is waa', 'gebruik:na afronden is waa', 'gebruik:de volgende keer v', 'gebruik:de dag van de maan', 'gebruik:na afronden is waa', '2027-01-01', '2027-01-21',
    'leeg', 'leeg', 'leeg', 'leeg', 'leeg', 'leeg', 'leeg', 'leeg', 'leeg', 'leeg', 'leeg', '9999-12-31', 'leeg', '9999-12-31', 'leeg', '9999', 'leeg', 'leeg', 'leeg', '9999-W52', '0001-01-08', '2027-01-01', '2027-01-07'].join(' | '));
});
controle('de volgende keer tegen een eenvoudige uitwerking (AK2): op 20.000 willekeurige gevallen geeft de kern dezelfde datum als stap voor stap de eerste keer zoeken die niet voorbij is, en bij na afronden de periode van een stap na vandaag of, te vroeg gedaan, het vaste schema; de uitkomst heeft de vorm van de datum en ligt erna', () => {
  const r = toeval(ZAAD * 1000 + 64000), p2 = (n) => String(n).padStart(2, '0'), tel = { vast: 0, na: 0, vroeg: 0, eerste: 0, verder: 0 }, DAG = 86400000, MND = { maand: 1, kwartaal: 3, halfjaar: 6, jaar: 12 };
  const dag = () => { for (;;) { const d = (1990 + r.tot(120)) + '-' + p2(1 + r.tot(12)) + '-' + p2(r() < 0.3 ? 28 + r.tot(4) : 1 + r.tot(31)); if (periodeVorm(d) === 'dag') return d; } };
  const periode = (soort) => { for (;;) { const j = 1990 + r.tot(120), d = soort === 'dag' ? dag() : soort === 'week' ? j + '-W' + p2(r() < 0.3 ? 50 + r.tot(4) : 1 + r.tot(53)) : soort === 'maand' ? j + '-' + p2(1 + r.tot(12)) : soort === 'kwartaal' ? j + '-K' + (1 + r.tot(4)) : '' + j; if (periodeVorm(d) === soort) return d; } };
  const UTC = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)), tekst = (ms) => new Date(ms).toISOString().slice(0, 10), begin = (p) => (periodeVorm(p) === 'dag' ? UTC(p) : eersteDagVan(p));
  const weekTekst = (ms) => { const don = ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAG + 3 * DAG, j = new Date(don).getUTCFullYear(); return j + '-W' + p2(Math.floor((don - Date.UTC(j, 0, 1)) / (7 * DAG)) + 1); };
  const inMaand = (j, m, wens) => tekst(Date.UTC(j, m, Math.min(wens, new Date(Date.UTC(j, m + 1, 0)).getUTCDate())));
  const vanDag = (ms, soort) => { const t = tekst(ms); return soort === 'dag' ? t : soort === 'week' ? weekTekst(ms) : soort === 'maand' ? t.slice(0, 7) : soort === 'kwartaal' ? t.slice(0, 4) + '-K' + (Math.floor((+t.slice(5, 7) - 1) / 3) + 1) : t.slice(0, 4); };
  const nde = (d, h, n, wens) => { const s = periodeVorm(d), j = +d.slice(0, 4); return s === 'dag' ? (h === 'week' ? tekst(UTC(d) + 7 * n * DAG) : inMaand(j, +d.slice(5, 7) - 1 + n * MND[h], wens)) : s === 'week' ? weekTekst(begin(d) + 7 * n * DAG) : vanDag(Date.UTC(j, new Date(begin(d)).getUTCMonth() + n * MND[h], 1), s); };
  const laatste = (p) => { const s = periodeVorm(p), b = new Date(begin(p)); return s === 'dag' ? begin(p) : s === 'week' ? begin(p) + 6 * DAG : Date.UTC(b.getUTCFullYear(), b.getUTCMonth() + (s === 'jaar' ? 12 : MND[s]), 0); };
  const voorbij = (p, v) => (periodeVorm(p) === 'dag' ? UTC(p) <= UTC(v) : laatste(p) < UTC(v));
  for (let i = 0; i < 20000; i++) {
    const soort = r.uit(Object.keys(K.uit.SYNC_HERHAAL_BIJ)), d = periode(soort), h = r.uit(K.uit.SYNC_HERHAAL_BIJ[soort]), na = r() < 0.4, v0 = dag(), v = (+d.slice(0, 4) + r.tot(r() < 0.8 ? 3 : 14) - 1) + v0.slice(4); if (periodeVorm(v) !== 'dag') continue;
    const md = soort === 'dag' && h !== 'week' && r() < 0.5 ? String(1 + r.tot(31)) : '', wens = +(md || d.slice(8, 10)), u = herhaalVolgende(d, h, v, md, na), hier = [d, h, v, md, na].join(' ');
    let n = 1; while (voorbij(nde(d, h, n, wens), v)) n++;
    const vast = nde(d, h, n, wens); let hoort = vast;
    if (na) { const x = new Date(UTC(v)), s = h === 'week' ? UTC(v) + 7 * DAG : UTC(inMaand(x.getUTCFullYear(), x.getUTCMonth() + MND[h], x.getUTCDate())), k = vanDag(s, soort); if (begin(k) > begin(d)) { hoort = k; tel.na++; } else tel.vroeg++; } else { tel.vast++; if (n === 1) tel.eerste++; else tel.verder++; }
    if (u !== hoort) return hier + ': de kern geeft ' + u + ', stap voor stap ' + hoort;
    if (periodeVorm(u) !== soort || !(begin(u) > begin(d))) return hier + ': ' + u + ' heeft een andere vorm of ligt niet na de datum';
  }
  if (process.env.METING) console.log('      meting 25: de volgende keer: ' + JSON.stringify(tel));
  return (tel.vast > 8000 && tel.na > 2000 && tel.vroeg > 1000 && tel.eerste > 2000 && tel.verder > 2000) || 'te weinig gezien: ' + JSON.stringify(tel);
});
controle('de volgende keer tegen de schermen van nu (AK5): op 20.000 willekeurige gevallen geeft de kern dezelfde datum als de rekensom van de app (volgendeKeer en naAfronden), behalve in de twee gevallen die AK5 noemt: na afronden te vroeg gedaan, en meer dan duizend stappen achter (per week negentien jaar, per maand drieëntachtig)', () => {
  const stuk = (van, tot) => { const a = html.indexOf(van), b = html.indexOf(tot, a); if (a < 0 || b < 0) throw new Error('niet gevonden in de app: ' + van); return html.slice(a, b); };
  const oud = new Function(stuk('function tweeCijfers(n)', '\n') + '\n' + stuk('function datumTekst(d)', '\n') + '\n' + stuk('const PERIODE = {', '\n') + '\n' + stuk('function periodeSoort(d)', '/* Te laat (periode voorbij)') + '; return { volgendeKeer, naAfronden, periodeSoort };')();
  const r = toeval(ZAAD * 1000 + 65000), p2 = (n) => String(n).padStart(2, '0'), tel = { gelijk: 0, vroeg: 0, grens: 0 };
  const dag = () => { for (;;) { const d = (1990 + r.tot(120)) + '-' + p2(1 + r.tot(12)) + '-' + p2(r() < 0.3 ? 28 + r.tot(4) : 1 + r.tot(31)); if (periodeVorm(d) === 'dag') return d; } };
  const periode = (soort) => { for (;;) { const j = 1990 + r.tot(120), d = soort === 'dag' ? dag() : soort === 'week' ? j + '-W' + p2(r() < 0.3 ? 50 + r.tot(4) : 1 + r.tot(53)) : soort === 'maand' ? j + '-' + p2(1 + r.tot(12)) : soort === 'kwartaal' ? j + '-K' + (1 + r.tot(4)) : '' + j; if (periodeVorm(d) === soort) return d; } };
  for (let i = 0; i < 20000; i++) {
    const soort = r.uit(Object.keys(K.uit.SYNC_HERHAAL_BIJ)), d = periode(soort), h = r.uit(K.uit.SYNC_HERHAAL_BIJ[soort]), na = r() < 0.4; let v = dag(); if (r() < 0.7) { v = (+d.slice(0, 4) + r.tot(3) - 1) + v.slice(4); if (periodeVorm(v) !== 'dag') continue; }
    if (oud.periodeSoort(d) !== soort || oud.periodeSoort(v) !== 'dag') return 'de app en de kern zijn het niet eens over wat een datum is: ' + d + ' ' + v;
    const md = soort === 'dag' && h !== 'week' && r() < 0.5 ? String(1 + r.tot(31)) : '', wens = soort === 'dag' && h !== 'week' ? +(md || d.slice(8, 10)) : undefined;
    const app = na ? oud.naAfronden(d, h, v) : oud.volgendeKeer(d, h, v, wens), kern = herhaalVolgende(d, h, v, md, na);
    if (app === kern) { tel.gelijk++; continue; }
    if (na && app <= d && kern === oud.volgendeKeer(d, h, v, wens)) { tel.vroeg++; continue; }
    if (!na && +v.slice(0, 4) - +d.slice(0, 4) >= (h === 'week' ? 19 : h === 'maand' ? 83 : 9999) && app < kern) { tel.grens++; continue; }
    return [d, h, v, md, na].join(' ') + ': de app geeft ' + app + ', de kern ' + kern;
  }
  if (process.env.METING) console.log('      meting 26: de volgende keer tegen de app: ' + JSON.stringify(tel));
  return (tel.gelijk > 12000 && tel.vroeg > 1000 && tel.grens > 50) || 'te weinig gezien: ' + JSON.stringify(tel);
});
controle('afronden rekent de volgende keer zelf uit (AK3, AK4): vanaf de dag van klaar, met de maanddag en herhaalNa van de actie; een volgende in de invoer telt niet; dezelfde aanroep geeft tegen dezelfde stand steeds hetzelfde; is er geen volgende keer meer (na het jaar 9999), dan een gewone afronding en de actie herhaalt niet verder', () => {
  const a = (v, klaar, extra) => { const st = actieMet(v); return hkort(herhaalAfronden(st, null, 'abc', Object.assign({ datum: veldWaarde(recordVan(st, null, 'abc'), 'datum'), klaar, volg: false }, extra)).handelingen).split(' | ').slice(1).join(' | '); };
  const st = actieMet({}), inv = { datum: '2026-12-31', klaar: '2027-03-05T10:00', volg: false }, twee = JSON.stringify(herhaalAfronden(st, null, 'abc', inv)) === JSON.stringify(herhaalAfronden(st, null, 'abc', Object.assign({}, inv)));
  return gelijk([a({}, T1), a({}, '2027-03-05T10:00'), a({}, T1, { volgende: '2030-01-31' }), a({}, T1, { volgende: 'onzin' }), a({ maanddag: '15' }, T1), a({ herhaalNa: '1' }, '2027-03-05T10:00'), a({ herhaalNa: '1', datum: '2027-03', herhaal: 'maand' }, '2027-02-25T10:00'), a({ herhaal: 'week' }, '2026-12-31T23:59'), a({ herhaal: 'week' }, '2026-12-30T23:59'),
    hkort(herhaalAfronden(actieMet({ datum: '9999-12-31' }), null, 'abc', { datum: '9999-12-31', klaar: T1, volg: true }).handelingen), hkort(herhaalAfronden(actieMet({ datum: '9999', herhaal: 'jaar', uitgesteld: '1' }), null, 'abc', { datum: '9999', klaar: T1, volg: false }).handelingen), twee].join(' / '),
  ['abc:klaar=' + T1 + ' | abc:datum=2027-01-31', 'abc:klaar=2027-03-05T10:00 | abc:datum=2027-03-31', 'abc:klaar=' + T1 + ' | abc:datum=2027-01-31', 'abc:klaar=' + T1 + ' | abc:datum=2027-01-31', 'abc:klaar=' + T1 + ' | abc:datum=2027-01-15 | abc:maanddag=', 'abc:klaar=2027-03-05T10:00 | abc:datum=2027-04-05', 'abc:klaar=2027-02-25T10:00 | abc:datum=2027-04', 'abc:klaar=2026-12-31T23:59 | abc:datum=2027-01-07', 'abc:klaar=2026-12-30T23:59 | abc:datum=2027-01-07',
    'abc:herhaal= | abc:klaar=' + T1 + ' | abc:volg=1', 'abc:herhaal= | abc:klaar=' + T1 + ' | abc:uitgesteld=', true].join(' / '));
});
controle('de volgende keer, kern tegen de onafhankelijke referentie (AK2): op 30.000 willekeurige gevallen, met jaren van 1 tot 9999, ongeldige datums, herhalingen die niet passen en fouten van de aanroeper, geven kern en referentie dezelfde datum, hetzelfde "leeg" en dezelfde fout', () => {
  const r = toeval(ZAAD * 1000 + 66000), p2 = (n) => String(n).padStart(2, '0'), p4 = (n) => String(n).padStart(4, '0'), tel = { datum: 0, leeg: 0, fout: 0, na: 0 };
  const jaar = () => (r() < 0.6 ? 1990 + r.tot(60) : r() < 0.5 ? 1 + r.tot(9999) : r.uit([1, 2, 1900, 2000, 2100, 9998, 9999]));
  const dag = () => p4(jaar()) + '-' + p2(1 + r.tot(12)) + '-' + p2(r() < 0.3 ? 28 + r.tot(4) : 1 + r.tot(31));
  const periode = () => { const x = r(), j = p4(jaar()); return x < 0.4 ? dag() : x < 0.6 ? j + '-W' + p2(r() < 0.3 ? 50 + r.tot(4) : 1 + r.tot(53)) : x < 0.75 ? j + '-' + p2(1 + r.tot(12)) : x < 0.87 ? j + '-K' + (1 + r.tot(4)) : x < 0.97 ? j : r.uit(['', 'x', null, 7, '2026-13', '2026-W54', '2026-K5']); };
  for (let i = 0; i < 30000; i++) {
    const d = periode(), h = r() < 0.9 ? r.uit(K.uit.SYNC_HERHAAL_BIJ[periodeVorm(d)] || ['week']) : r.uit(['week', 'maand', 'kwartaal', 'halfjaar', 'jaar', '', 'dag', 'constructor', null]);
    const dj = typeof d === 'string' && +d.slice(0, 4) >= 1 ? +d.slice(0, 4) : 2026; // de referentie zoekt stap voor stap: vandaag ligt daarom hooguit tachtig jaar na de datum
    let v = p4(Math.min(9999, Math.max(1, dj + (r() < 0.85 ? r.tot(4) - 1 : r() < 0.5 ? r.tot(80) : -r.tot(3000))))) + dag().slice(4); if (r() < 0.02) v = r.uit(['', '2026-12', null, 20261221, '2026-02-30']);
    const md = r() < 0.5 ? '' : r() < 0.95 ? String(1 + r.tot(31)) : r.uit(['0', '32', '05', 5, null, undefined, 'x']), na = r() < 0.03 ? r.uit([1, 0, null, undefined, 'ja']) : r() < 0.4;
    let kern; try { kern = herhaalVolgende(d, h, v, md, na); } catch (e) { kern = /^synckern: /.test(e.message) ? { fout: e.soort } : { fout: 'andere fout: ' + e.message }; }
    const ref = REF.herhaalVolgende(d, h, v, md, na);
    if (JSON.stringify(kern) !== JSON.stringify(ref)) return 'ZAAD=' + ZAAD + ' ' + JSON.stringify([d, h, v, md, na]) + ': kern ' + JSON.stringify(kern) + ', referentie ' + JSON.stringify(ref);
    if (typeof kern !== 'string') tel.fout++; else if (kern === '') tel.leeg++; else { tel.datum++; if (na === true) tel.na++; }
  }
  if (process.env.METING) console.log('      meting 27: de volgende keer tegen de referentie: ' + JSON.stringify(tel));
  return (tel.datum > 15000 && tel.leeg > 1000 && tel.fout > 1000 && tel.na > 5000) || 'te weinig gezien: ' + JSON.stringify(tel);
});
controle('afronden slaat een keer over die al gedaan is (AK3, Z12): de actie gaat naar de eerste keer die niet voorbij en niet gedaan is, ook twee keer achter elkaar, met de gewenste dag, bij herhalen na afronden, bij een week en als het gedane item alleen in de wachtlaag staat; een gedaan item dat weg is of bij een andere actie hoort telt niet; is er daarna geen keer meer, dan herhaalt de actie niet verder', () => {
  const G = (d, v) => nieuw('abc.' + d, 'item', Object.assign({ klaar: T2, van: 'abc' }, v), 3 + (+d.replace(/\D/g, '') % 50));
  const a = (v, klaar, gedaan) => { const st = actieMet(v, gedaan); return hkort(herhaalAfronden(st, null, 'abc', { datum: veldWaarde(recordVan(st, null, 'abc'), 'datum'), klaar, volg: false }).handelingen).split(' | ').slice(2).join(' | '); };
  const W = { herhaal: 'week', datum: '2026-12-16' }, D23 = '2026-12-23T10:00', stW = actieMet(W), laagW = wachtlaagVan(stW, gelezen([nieuw('abc.2026-12-30', 'item', { klaar: T2, van: 'abc' }, 50)]));
  const inLaag = hkort(herhaalAfronden(stW, laagW, 'abc', { datum: '2026-12-16', klaar: D23, volg: false }).handelingen).split(' | ').slice(2).join(' | ');
  return gelijk([a(W, D23, []), a(W, D23, [G('2026-12-30')]), a(W, D23, [G('2026-12-30'), G('2027-01-06')]), a(W, D23, [G('2027-01-06')]), a(W, D23, [G('2026-12-30', { weg: T2 })]), a(W, D23, [G('2026-12-30', { van: 'abd' })]), a(W, D23, [G('2026-12-30', { klaar: '' })]),
    a({}, T1, [G('2027-01-31')]), a({}, T1, [G('2027-01-31'), G('2027-02-28')]), a({ maanddag: '15' }, T1, [G('2027-01-15')]), a({ herhaalNa: '1' }, T1, [G('2027-01-21')]), a({ herhaalNa: '1', maanddag: '5' }, T1, [G('2027-01-21'), G('2027-02-21')]),
    a({ datum: '2026-W52', herhaal: 'week' }, T1, [G('2026-W53')]), a({ datum: '2026-12', herhaal: 'kwartaal', maanddag: '5' }, T1, [G('2027-03')]), a({ datum: '9998', herhaal: 'jaar' }, T1, [G('9999')]), a({ datum: '9998', herhaal: 'jaar' }, T1, []), inLaag].join(' / '),
  ['abc:datum=2026-12-30', 'abc:datum=2027-01-06', 'abc:datum=2027-01-13', 'abc:datum=2026-12-30', 'abc:datum=2026-12-30', 'abc:datum=2026-12-30', 'abc:datum=2026-12-30',
    'abc:datum=2027-02-28 | abc:maanddag=31', 'abc:datum=2027-03-31', 'abc:datum=2027-02-15 | abc:maanddag=', 'abc:datum=2027-02-21', 'abc:datum=2027-03-21 | abc:maanddag=',
    'abc:datum=2027-W01', 'abc:datum=2027-06 | abc:maanddag=', '', 'abc:datum=9999', 'abc:datum=2027-01-06'].join(' / '));
});
controle('een weggegooide actie afronden gaat gewoon door, herhalend of niet: een afronding die elders al onderweg was, gaat zo niet verloren', () => {
  return gelijk(hkort(af(actieMet({ weg: T2 }), 'abc', '2027-01-31')) + ' / ' + hkort(af(actieMet({ weg: T2, herhaal: '' }), 'abc', '2027-01-31')), 'abc.2026-12-31:nieuw | abc:klaar=' + T1 + ' | abc:datum=2027-01-31 / abc:klaar=' + T1);
});
controle('afronden, fouten van de aanroeper en "niets": een tijdstip dat niet klopt, volgen dat geen waar of onwaar is, geen datum of geen invoer zijn altijd een fout (ook bij een actie die niet herhaalt of niet bestaat); een lijst, map of context geeft niets, net als een record dat er (nog) niet is of onvolledig is (besluit 24-1); een volgende datum in de invoer telt niet meer: de kern rekent hem zelf uit', () => {
  const st = actieMet({}, [nieuw('abe.2026.2026.2026', 'item', { datum: '2027', herhaal: 'jaar' }, 4), zet('abo', 'datum', '2026-12-31', 5), nieuw('abg', 'item', {}, 6), nieuw('mpa', 'map', {}, 7), nieuw('cxa', 'context', {}, 8)]);
  const goed = { datum: '2026-12-31', klaar: T1, volg: false }, met = (o) => Object.assign({}, goed, o);
  const f = (id, inv) => ofMelding(() => (herhaalAfronden(st, null, id, inv).handelingen.length ? 'iets' : 'niets'));
  const DATUM = 'iets', TIJD = 'FOUT afronden vraagt een tijdstip', ITEM = 'niets', VOLG = 'FOUT volgen is waar of onwaar', KEER = 'FOUT afronden vraagt de datum van deze keer';
  return gelijk([f('nix', goed), f(undefined, goed), f('abo', goed), f('lsa', goed), f('mpa', goed), f('cxa', goed), f('abc', met({ klaar: '2026-12-21' })), f('abc', met({ klaar: 7 })), f('abc', met({ klaar: '2026-02-30T10:00' })), f('abc', met({ volg: 1 })), f('abc', met({ volg: undefined })),
    f('abc', met({ datum: undefined })), f('abc', met({ datum: 20261231 })), f('abg', met({ datum: 20261231 })), f('nix', met({ datum: 5 })), f('nix', met({ klaar: 'x' })), f('lsa', met({ volg: 'ja' })), f('abc'), f('abc', null), f('abc', 'x'),
    f('abc', met({ volgende: '2027-01' })), f('abc', met({ volgende: '2027-02-30' })), f('abc', met({ volgende: null })), f('abc', met({ volgende: ['2027-01-31'] })), f('abc', met({ volgende: '2026-12-31' })), f('abc', met({ datum: '2026-01-01', volgende: '2026-12-31' })),
    f('abe.2026.2026.2026', met({ datum: '2027', volgende: '2027-01-31' })), f('abe.2026.2026.2026', met({ datum: '2027', volgende: '2027' })), f('abg', met({ volgende: 'onzin' })), f('abc', met({ volgende: '2026-11-30' })), f('abc', goed)].join(' / '),
  ['niets', 'niets', 'niets', ITEM, ITEM, ITEM, TIJD, TIJD, TIJD, VOLG, VOLG, KEER, KEER, KEER, KEER, TIJD, VOLG, TIJD, TIJD, TIJD, DATUM, DATUM, DATUM, DATUM, DATUM, DATUM, DATUM, DATUM, 'iets', 'iets', 'iets'].join(' / '));
});
controle('afronden kijkt door de wachtlaag: een actie die alleen in de laag herhaalt, en een gedaan item dat alleen in de laag bestaat (dan gaat de vink mee)', () => {
  const st = actieMet({ herhaal: '', notitie: '[x] een' }), laag = wachtlaagVan(st, gelezen([zet('abc', 'herhaal', 'maand', 50), nieuw('abc.2026-12-31', 'item', { naam: 'oud' }, 51)]));
  return gelijk([hkort(af(st, 'abc', '2027-01-31')), hkort(af(st, 'abc', '2027-01-31', T1, false, laag))].join(' / '), 'abc:klaar=' + T1 + ' / abc.2026-12-31:nieuw | abc:klaar=' + T1 + ' | abc:datum=2027-01-31 | abc.2026-12-31:vink1');
});
controle('terugtikken van de laatste keer: het gedane item gaat weg en de actie gaat terug naar die keer (klaar leeg, datum, maanddag naar de gewenste dag), met de vaste kop vooraan; daarna staat de actie precies zoals vóór het afronden', () => {
  const uit = [];
  for (const [v, volgende] of [[{}, '2027-01-31'], [{}, '2027-02-28'], [{ maanddag: '31', datum: '2027-02-28' }, '2027-03-31'], [{ herhaal: 'week' }, '2027-01-07'], [{ datum: '2026-K4', herhaal: 'jaar' }, '2027-K4'], [{ herhaalNa: '1', maanddag: '30' }, '2027-01-21']]) {
    const st = actieMet(v), voor = velden(st, 'abc', ['datum', 'maanddag', 'klaar']), d = veldWaarde(recordVan(st, null, 'abc'), 'datum'), gid = 'abc.' + d;
    stuur(st, af(st, 'abc', volgende), 100);
    const hs = herhaalTerug(st, null, gid, { weg: T2 });
    stuur(st, hs, 200);
    if (velden(st, 'abc', ['datum', 'maanddag', 'klaar']) !== voor || veldWaarde(recordVan(st, null, gid), 'weg') !== T2) return 'niet terug bij ' + JSON.stringify(v) + ': ' + velden(st, 'abc', ['datum', 'maanddag', 'klaar']);
    uit.push(hkort(hs).split(KOP(gid, d)).join('KOP'));
  }
  return gelijk(uit.join(' / '), ['KOP', 'KOP | abc:maanddag=', 'KOP | abc:maanddag=31', 'KOP', 'KOP', 'KOP | abc:maanddag=30'].join(' / '));
});
controle('terugtikken: staat de actie al open op de keer van het gedane item, dan gaat alleen dat gedane item weg (wat klaar en de andere keren ook zijn); de gewone tak stuurt de maanddag alleen als het gedane item er een heeft, een dag is en de waarde anders is; terugtikken zet een actie nooit vooruit in de tijd', () => {
  const st = standVan([nieuw('abc', 'item', { datum: '2026-12-31', herhaal: 'maand', klaar: T3, maanddag: '15' }, 1), nieuw('abc.2026-12-31', 'item', { datum: '2026-12-31', klaar: T1, van: 'abc' }, 2), nieuw('abc.2027-01-31', 'item', { datum: '2027-01-31', klaar: T3, van: 'abc' }, 3),
    nieuw('abd', 'item', { datum: '2027-01', herhaal: 'maand', klaar: T1, maanddag: '15' }, 4), nieuw('abd.2026-12', 'item', { datum: '2026-12', klaar: T1, van: 'abd', maanddag: '31' }, 5),
    nieuw('abe', 'item', { datum: '2026-11-30', herhaal: 'maand', klaar: T1 }, 6), nieuw('abe.2026-12-31', 'item', { datum: '2026-12-31', klaar: T1, van: 'abe' }, 7),
    nieuw('abf', 'item', { datum: '2026-12-31', klaar: T1 }, 8), nieuw('abf.2026-12-31', 'item', { datum: '2026-12-31', klaar: T1, van: 'abf' }, 9)]);
  const weg = wachtlaagVan(st, gelezen([zet('abc', 'weg', T2, 50)]));
  return gelijk([terug(st, 'abc.2026-12-31'), terug(st, 'abc.2026-12-31', weg), terug(st, 'abd.2026-12'), terug(st, 'abe.2026-12-31'), terug(st, 'abf.2026-12-31')].join(' / '),
    ['abc.2026-12-31:weg=' + T2, 'abc.2026-12-31:klaar= | abc.2026-12-31:van=', 'abd.2026-12:weg=' + T2 + ' | abd:klaar= | abd:datum=2026-12', 'abe.2026-12-31:klaar= | abe.2026-12-31:van=', 'abf.2026-12-31:klaar= | abf.2026-12-31:van='].join(' / '));
});
controle('een teruggetikte keer terugzetten uit de prullenbak: de keer staat dan open én gedaan; aftikken doet niets (de keer is al gedaan) en terugtikken haalt alleen het gedane item weg, zodat de keer weer één keer open staat', () => {
  const st = actieMet({ herhaal: 'week' });
  stuur(st, af(st, 'abc', '2027-01-07', T1), 100); stuur(st, herhaalTerug(st, null, 'abc.2026-12-31', { weg: T2 }), 200); stuur(st, [zetV('abc.2026-12-31', 'weg', '')], 300);
  const dubbel = keerAlGedaan(st, null, 'abc'), aftikken = afVol(st, 'abc', '2027-01-07', T3), hs = herhaalTerug(st, null, 'abc.2026-12-31', { weg: T3 });
  stuur(st, hs, 400);
  const open = [...R(st).keys()].filter((id) => id !== 'lsa' && veldWaarde(recordVan(st, null, id), 'weg') === '').join();
  return gelijk([dubbel, JSON.stringify(aftikken), hkort(hs), open, keerAlGedaan(st, null, 'abc'), velden(st, 'abc', ['datum', 'klaar'])].join(' / '), [true, '{"handelingen":[],"keer":""}', 'abc.2026-12-31:weg=' + T3, 'abc', false, 'datum=2026-12-31 klaar='].join(' / '));
});
controle('afronden geeft ook terug welke keer is afgerond: de datum van het gedane item, ook als de datum elders was verzet; leeg bij niets, bij een gewone afronding en bij de grens van drie. Met die keer als invoer geeft dezelfde aanroep na het toepassen niets', () => {
  const st = actieMet({ herhaal: 'week', datum: '2026-12-30' }), inv = { datum: '2026-12-28', volgende: '2027-01-06', klaar: T1, volg: false }, eerste = herhaalAfronden(st, null, 'abc', inv);
  stuur(st, eerste.handelingen, 100);
  const blind = herhaalAfronden(st, null, 'abc', Object.assign({}, inv, { volgende: '2027-01-13' })), metKeer = herhaalAfronden(st, null, 'abc', Object.assign({}, inv, { datum: eerste.keer, volgende: '2027-01-13' }));
  const diep = standVan([nieuw('abc.2026.2026.2026', 'item', { datum: '2027', herhaal: 'jaar' }, 1), nieuw('abd', 'item', {}, 2)]);
  return gelijk([eerste.keer, blind.keer, JSON.stringify(metKeer), afVol(diep, 'abc.2026.2026.2026', '2028').keer + '|' + afVol(diep, 'abd', '2028').keer + '|' + afVol(diep, 'abd', '2028').handelingen.length].join(' / '),
    ['2026-12-30', '2027-01-06', '{"handelingen":[],"keer":""}', '||1'].join(' / '));
});
controle('terugtikken, de andere tak: is de actie weggegooid, onvolledig, onbekend, intussen opnieuw afgerond of niet meer herhalend (maar niet als klaar van de actie alleen met de hand is gewijzigd en naar geen keer meer wijst: dan gaat hij gewoon terug), wijst de herkomst naar het item zelf, naar een lijst of naar een gewoon item, of past de vorm van de datum niet, dan wordt het item een gewone open actie zonder herkomst en blijft de rest onaangeroerd', () => {
  const basis = (meer) => { const st = actieMet({}); stuur(st, af(st, 'abc', '2027-01-31', T1), 100); if (meer) stuur(st, meer(st), 200); return terug(st, 'abc.2026-12-31'); };
  const los = standVan([nieuw('abx', 'item', { klaar: T1 }, 1), nieuw('aby', 'item', { klaar: T1, van: 'nix', datum: '2026-12-31' }, 2), zet('abo', 'klaar', T1, 3), zet('abo', 'datum', '2027-01-31', 4), zet('abo', 'herhaal', 'maand', 4), nieuw('abz', 'item', { klaar: T1, van: 'abo', datum: '2026-12-31' }, 5),
    nieuw('lsb', 'lijst', { klaar: T1, datum: '2027-01-31', herhaal: 'maand' }, 6), nieuw('abv', 'item', { klaar: T1, van: 'lsb', datum: '2026-12-31' }, 7), nieuw('abs', 'item', { klaar: T1, van: 'abs', datum: '2026-12-31' }, 8),
    nieuw('abg', 'item', { klaar: T1, datum: '2027-01-31' }, 9), nieuw('abh', 'item', { klaar: T1, van: 'abg', datum: '2026-12-31' }, 10), nieuw('abp', 'item', { klaar: T1, datum: '2027-01', herhaal: 'maand' }, 11), nieuw('abq', 'item', { klaar: T1, van: 'abp', datum: '2026-12-31' }, 12)]);
  const alleen = 'abc.2026-12-31:klaar= | abc.2026-12-31:van=', t = (id) => terug(los, id);
  return gelijk([basis(), basis(() => [zetV('abc', 'weg', T2)]), basis((st) => af(st, 'abc', '2027-02-28', T2)), basis(() => [zetV('abc', 'klaar', '')]), basis(() => [zetV('abc', 'klaar', T2)]), basis(() => [zetV('abc', 'herhaal', '')]), basis(() => [zetV('abc', 'aard', 'notitie')]),
    t('abx'), t('aby'), t('abz'), t('abv'), t('abs'), t('abh'), t('abq')].join(' / '),
  [KOP('abc.2026-12-31', '2026-12-31'), alleen, alleen, KOP('abc.2026-12-31', '2026-12-31'), KOP('abc.2026-12-31', '2026-12-31'), alleen, alleen, 'abx:klaar=', 'aby:klaar= | aby:van=', 'abz:klaar= | abz:van=', 'abv:klaar= | abv:van=', 'abs:klaar= | abs:van=', 'abh:klaar= | abh:van=', 'abq:klaar= | abq:van='].join(' / '));
});
controle('terugtikken, "de laatste keer" is wat het laatst is afgerond (de sleutel van klaar), niet de laatste datum: drie keer afronden binnen één minuut; datums die niet oplopen; een latere keer die weg is, weer open is, zelf herhaalt, geen item is of van een andere actie is, telt niet', () => {
  const drie = () => { const st = actieMet({ herhaal: 'week' }); stuur(st, af(st, 'abc', '2027-01-07', T1), 100); stuur(st, af(st, 'abc', '2027-01-14', T1), 200); stuur(st, af(st, 'abc', '2027-01-21', T1), 300); return st; };
  const G1 = 'abc.2026-12-31', G2 = 'abc.2027-01-07', G3 = 'abc.2027-01-14', uit = [], ander = (g) => g + ':klaar= | ' + g + ':van=';
  let st = drie(); uit.push(terug(st, G1), terug(st, G2), terug(st, G3));
  for (const hs of [[zetV(G3, 'weg', T2)], [zetV(G3, 'klaar', '')], [zetV(G3, 'herhaal', 'week')], [zetV(G3, 'van', 'abd')]]) { st = drie(); stuur(st, hs, 400); uit.push(terug(st, G2), terug(st, G1)); }
  /* Datums die niet oplopen: de actie is na de eerste afronding met de hand vervroegd, dus de laatste afronding heeft de vroegste datum. */
  st = actieMet({ herhaal: 'week' }); stuur(st, af(st, 'abc', '2027-01-07', T1), 100); stuur(st, [zetV('abc', 'datum', '2026-12-17')], 200); stuur(st, af(st, 'abc', '2026-12-24', T1), 300);
  uit.push(terug(st, 'abc.2026-12-17'), terug(st, G1));
  /* Een record dat geen item is, met dezelfde herkomst en een latere klaar. */
  st = actieMet({ herhaal: 'week', klaar: T1, datum: '2027-01-07' }, [nieuw(G1, 'item', { datum: '2026-12-31', klaar: T1, van: 'abc' }, 3), nieuw('lsq', 'lijst', { klaar: T1, van: 'abc' }, 9)]); uit.push(terug(st, G1));
  /* Gelijke hlc op klaar: dan beslist het profiel (P2 is hoger dan P1), zoals overal. */
  const gelijkeHlc = standVan([nieuw('abc', 'item', { datum: '2027-01-14', herhaal: 'week', klaar: T1 }, 1)]);
  standBijwerken(gelijkeHlc, rondeVan(gelijkeHlc, gelezen([nieuw(G1, 'item', { datum: '2026-12-31', klaar: T1, van: 'abc' }, 100)], P1))); standBijwerken(gelijkeHlc, rondeVan(gelijkeHlc, gelezen([nieuw(G2, 'item', { datum: '2027-01-07', klaar: T1, van: 'abc' }, 100)], P2)));
  const omgekeerd = standVan([nieuw('abc', 'item', { datum: '2027-01-14', herhaal: 'week', klaar: T1 }, 1)]);
  standBijwerken(omgekeerd, rondeVan(omgekeerd, gelezen([nieuw(G1, 'item', { datum: '2026-12-31', klaar: T1, van: 'abc' }, 100)], P2))); standBijwerken(omgekeerd, rondeVan(omgekeerd, gelezen([nieuw(G2, 'item', { datum: '2027-01-07', klaar: T1, van: 'abc' }, 100)], P1)));
  uit.push(terug(gelijkeHlc, G1), terug(gelijkeHlc, G2), terug(omgekeerd, G1), terug(omgekeerd, G2));
  /* Door de wachtlaag: een latere keer die alleen in de laag bestaat telt (ook met een lagere hlc dan de stand kent telt de sleutel), een onvolledige niet; een latere keer die in de laag weg is, telt niet. */
  const erbij = wachtlaagVan(st, gelezen([nieuw('abq', 'item', { datum: '2026-01-01', klaar: T1, van: 'abc' }, 50)])), onvolledig = wachtlaagVan(st, gelezen([zet('abq', 'datum', '2027-01-07', 50), zet('abq', 'klaar', T1, 51), zet('abq', 'van', 'abc', 52)]));
  uit.push(terug(st, G1, erbij), terug(st, G1, onvolledig));
  st = drie(); uit.push(terug(st, G2, wachtlaagVan(st, gelezen([zet(G3, 'weg', T2, 900)]))));
  return gelijk(uit.join(' / '), [ander(G1), ander(G2), KOP(G3, '2027-01-14', T1), KOP(G2, '2027-01-07', T1), ander(G1), KOP(G2, '2027-01-07', T1), ander(G1), KOP(G2, '2027-01-07', T1), ander(G1), KOP(G2, '2027-01-07', T1), ander(G1),
    KOP('abc.2026-12-17', '2026-12-17', T1), ander(G1), KOP(G1, '2026-12-31'), ander(G1), KOP(G2, '2027-01-07', T1), KOP(G1, '2026-12-31', T1), ander(G2), ander(G1), KOP(G1, '2026-12-31'), KOP(G2, '2027-01-07', T1)].join(' / '));
});
controle('terugtikken opnieuw uitgerekend: is het item intussen al open of weggegooid, dan vervalt de terugtik (niets, geen fout); een tijdstip dat niet klopt, is een fout van de aanroeper; wat geen item is, er (nog) niet is of onvolledig is, geeft niets (besluit 24-1)', () => {
  const st = actieMet({ klaar: T1 }, [nieuw('abd', 'item', {}, 3), nieuw('abe', 'item', { klaar: T1 }, 4), nieuw('lsb', 'lijst', { klaar: T1 }, 5), nieuw('abw', 'item', { klaar: T1, weg: T2 }, 6), zet('abo', 'klaar', T1, 7)]);
  const f = (id, inv) => ofMelding(() => hkort(herhaalTerug(st, null, id, inv)) || 'niets');
  return gelijk([f('abc', { weg: T2 }), f('abd', { weg: T2 }), f('abw', { weg: T2 }), f('nix', { weg: T2 }), f('lsb', { weg: T2 }), f('abo', { weg: T2 }), f('nix', { weg: 'x' }), f('abe', { weg: '2026-12-21' }), f('abd', {}), f('abe'), f('abe', null), f('abe', { weg: 5 }), f('abe', { weg: T2 })].join(' / '),
    ['niets', 'niets', 'niets', 'niets', 'niets', 'niets', 'FOUT terugtikken vraagt een tijdstip', 'FOUT terugtikken vraagt een tijdstip', 'FOUT terugtikken vraagt een tijdstip', 'FOUT terugtikken vraagt een tijdstip',
      'FOUT terugtikken vraagt een tijdstip', 'FOUT terugtikken vraagt een tijdstip', 'abe:klaar='].join(' / '));
});
controle('terugtikken kijkt door de wachtlaag: een item dat alleen in de laag afgerond is, en een actie die in de laag is weggegooid of juist alleen daar dezelfde klaar heeft', () => {
  const st = actieMet({ herhaal: 'week', klaar: T1 }, [nieuw('abc.2026-12-24', 'item', { datum: '2026-12-24', klaar: T1, van: 'abc' }, 3), nieuw('abd', 'item', { datum: '2027-01-07', herhaal: 'week', klaar: T3 }, 4),
    nieuw('abd.2026-12-24', 'item', { datum: '2026-12-24', klaar: T3, van: 'abd' }, 5), nieuw('abd.2026-12-31', 'item', { datum: '2026-12-31', klaar: T1, van: 'abd' }, 6), nieuw('abe', 'item', {}, 7)]);
  const t = (id, ruw) => terug(st, id, ruw ? wachtlaagVan(st, gelezen(ruw)) : null);
  return gelijk([t('abe'), t('abe', [zet('abe', 'klaar', T1, 50)]), t('abc.2026-12-24'), t('abc.2026-12-24', [zet('abc', 'weg', T2, 50)]), t('abd.2026-12-31'), t('abd.2026-12-31', [zet('abd', 'klaar', T1, 50)]),
    t('abc.2026-12-24', [zet('abc.2026-12-24', 'klaar', '', 50)])].join(' / '),
  ['', 'abe:klaar=', KOP('abc.2026-12-24', '2026-12-24'), 'abc.2026-12-24:klaar= | abc.2026-12-24:van=', 'abd.2026-12-31:klaar= | abd.2026-12-31:van=', 'abd.2026-12-31:weg=' + T2 + ' | abd:klaar=' + T3 + ' | abd:datum=2026-12-31', ''].join(' / '));
});
controle('herhalen uitzetten: herhaal en klaar gaan altijd samen leeg (ook als klaar hier leeg is: een ander apparaat kan intussen hebben afgerond); niets als er geen herhaling staat of als het geen item is (besluit 24-1); ook door de wachtlaag', () => {
  const st = actieMet({ klaar: T1 }, [nieuw('abd', 'item', { datum: '2026-12-31', herhaal: 'week' }, 3), nieuw('abe', 'item', { klaar: T1 }, 4), nieuw('abf', 'item', { herhaal: 'jaar', klaar: T1 }, 5), zet('abo', 'herhaal', 'week', 6), nieuw('abn', 'item', { aard: 'notitie', herhaal: 'week' }, 7)]);
  const u = (id, laag) => ofMelding(() => hkort(herhaalUit(st, laag, id))), laag = wachtlaagVan(st, gelezen([zet('abe', 'herhaal', 'week', 50), zet('abd', 'herhaal', '', 51)])), hs = herhaalUit(st, null, 'abc');
  const uit = [hkort(hs), u('abd'), u('abe'), u('abf'), u('abe', laag), u('abd', laag), u('nix'), u('lsa'), u('abo'), u('abn')];
  stuur(st, hs, 100);
  return gelijk(uit.concat([herhaalt(recordVan(st, null, 'abc')) + '' + isAfgerond(recordVan(st, null, 'abc'))]).join(' / '),
    ['abc:herhaal= | abc:klaar=', 'abd:herhaal= | abd:klaar=', '', 'abf:herhaal= | abf:klaar=', 'abe:herhaal= | abe:klaar=', '', '', '', '', 'abn:herhaal= | abn:klaar=', 'falsefalse'].join(' / '));
});
controle('"deze keer staat al als gedaan": waar als de actie leeft en herhaalt en het gedane item van de datum waar hij op staat leeft, afgerond is en deze actie als herkomst heeft; ook door de wachtlaag', () => {
  const st = actieMet({ herhaal: 'week' }, [nieuw('abc.2026-12-31', 'item', { klaar: T1, van: 'abc' }, 3), nieuw('abd', 'item', { datum: '2026-12-31', herhaal: 'week' }, 4), nieuw('abd.2026-12-24', 'item', { klaar: T1, van: 'abd' }, 5), nieuw('abe', 'item', { datum: '2026-12-31', herhaal: 'week' }, 6), nieuw('abe.2026-12-31', 'item', { klaar: T1 }, 7)]);
  const k = (ruw, id) => keerAlGedaan(st, ruw ? wachtlaagVan(st, gelezen(ruw)) : null, id || 'abc') ? 'ja' : 'nee', G = 'abc.2026-12-31';
  return gelijk([k(), k([zet(G, 'weg', T2, 50)]), k([zet(G, 'klaar', '', 50)]), k([zet(G, 'herhaal', 'week', 50), zet(G, 'datum', '2026-12-31', 51)]), k([zet('abc', 'weg', T2, 50)]), k([zet('abc', 'herhaal', '', 50)]), k([zet('abc', 'datum', '2027-01-07', 50)]),
    k(null, 'abd'), k([zet('abd', 'datum', '2026-12-24', 50)], 'abd'), k(null, 'nix'), k(null, 'lsa'), k(null, G), k(null, 'abe'), k([zet('abe.2026-12-31', 'van', 'abe', 50)], 'abe'), k([zet('abe.2026-12-31', 'van', 'abc', 50)], 'abe')].join(), 'ja,nee,nee,nee,nee,nee,nee,nee,ja,nee,nee,nee,nee,ja,nee');
});
controle('twee apparaten ronden dezelfde keer af met sleutels die door elkaar lopen: door de vaste kop komen het gedane item, klaar en datum van de actie altijd van hetzelfde apparaat, in elke volgorde van binnenkomst; terugtikken herkent daarna de laatste keer', () => {
  for (let schuif = -4; schuif <= 4; schuif++) {
    for (const v of [{}, { uitgesteld: '1', maanddag: '15', notitie: '[x] een' }]) {
      const basis = () => actieMet(v, [nieuw('abc.2026-12-31', 'item', { notitie: '[ ] een' }, 3)]), s0 = basis();
      const r1 = handelingenLees(metSleutel(af(s0, 'abc', '2027-01-31', T1), 100), P1).hs, r2 = handelingenLees(metSleutel(af(s0, 'abc', '2027-02-28', T2, true), 100 + schuif), P2).hs, beelden = [];
      for (const volgorde of [[r1, r2], [r2, r1]]) {
        const st = basis();
        for (const hs of volgorde) standBijwerken(st, rondeVan(st, hs));
        const a = recordVan(st, null, 'abc'), g = recordVan(st, null, 'abc.2026-12-31'), p = [veldSleutel(g, 'klaar')[1], veldSleutel(a, 'klaar')[1], veldSleutel(a, 'datum')[1]].join();
        if (p !== [P1, P1, P1].join() && p !== [P2, P2, P2].join()) return 'schuif ' + schuif + ': de kop komt van twee apparaten: ' + p;
        if (veldWaarde(a, 'klaar') !== veldWaarde(g, 'klaar') || terug(st, 'abc.2026-12-31').indexOf(KOP('abc.2026-12-31', '2026-12-31')) !== 0) return 'schuif ' + schuif + ': terugtikken herkent de laatste keer niet';
        beelden.push(kernStandTekst(R(st)));
      }
      if (beelden[0] !== beelden[1]) return 'schuif ' + schuif + ': de volgorde van binnenkomst maakt verschil';
    }
  }
  return true;
});
controle('een apparaat dat achterloopt: na het binnenhalen opnieuw uitgerekend vervalt de afronding van een keer die elders al is afgerond, en een terugtik van een keer die elders al is teruggetikt; zonder opnieuw uitrekenen staat de keer open én gedaan, en dat ziet keerAlGedaan', () => {
  const st = actieMet({ herhaal: 'week' }), inv = { datum: '2026-12-31', volgende: '2027-01-07', klaar: T2, volg: false }, oud = herhaalAfronden(st, null, 'abc', inv).handelingen;
  stuur(st, af(st, 'abc', '2027-01-07', T1), 100, P2); stuur(st, af(st, 'abc', '2027-01-14', T1), 200, P2);
  const opnieuw = hkort(herhaalAfronden(st, null, 'abc', inv).handelingen), blind = actieMet({ herhaal: 'week' });
  stuur(blind, af(blind, 'abc', '2027-01-07', T1), 100, P2); stuur(blind, af(blind, 'abc', '2027-01-14', T1), 200, P2); stuur(blind, oud, 300, P1);
  const st2 = actieMet({ herhaal: 'week' }); stuur(st2, af(st2, 'abc', '2027-01-07', T1), 100);
  const terugInv = { weg: T2 }; stuur(st2, herhaalTerug(st2, null, 'abc.2026-12-31', terugInv), 200, P2);
  return gelijk([opnieuw, keerAlGedaan(st, null, 'abc'), velden(blind, 'abc', ['datum']), keerAlGedaan(blind, null, 'abc'), hkort(herhaalTerug(st2, null, 'abc.2026-12-31', terugInv))].join(' / '), ' / false / datum=2027-01-07 / true / ');
});
controle('heen en terug, willekeurig: na afronden en terugtikken van de laatste keer staat de actie weer zoals ervoor, wat er ook op staat; alles wat de kern maakt, geldt bij het lezen', () => {
  const DATUMS = { dag: ['2026-12-31', '2027-01-15', '2027-02-28', '2028-02-29'], week: ['2026-W52', '2026-W53', '2027-W01'], maand: ['2026-12', '2027-01'], kwartaal: ['2026-K4', '2027-K1'], jaar: ['2026', '2027'] };
  for (let i = 0; i < 300; i++) {
    const zaad = ZAAD * 1000 + 31000 + i, r = toeval(zaad), vorm = r.uit(Object.keys(DATUMS)), d = r.uit(DATUMS[vorm].slice(0, -1)), klaar = r.uit([T1, T1, '2027-03-05T10:00', '2028-03-01T08:00', '2026-01-01T00:00']);
    const v = { datum: d, herhaal: r.uit(K.uit.SYNC_HERHAAL_BIJ[vorm]) };
    if (r() < 0.4) v.maanddag = String(1 + r.tot(31));
    if (r() < 0.3) v.herhaalNa = '1';
    if (r() < 0.3) v.uitgesteld = '1';
    if (r() < 0.5) v.notitie = '[' + r.uit([' ', 'x']) + '] een\n[ ] twee';
    const st = actieMet(v, r() < 0.5 ? [vk('abc', [[regelHash('twee'), 1, 1]], 9)] : []), voor = velden(st, 'abc', ['datum', 'maanddag', 'klaar', 'herhaal']), tekst0 = tekstMetGetoond(recordVan(st, null, 'abc'));
    const volgende = herhaalVolgende(d, v.herhaal, klaar.slice(0, 10), v.maanddag || '', v.herhaalNa === '1'); if (!(volgende > d) || periodeVorm(volgende) !== vorm) return 'ZAAD=' + zaad + ': de volgende keer ' + volgende + ' ligt niet na ' + d;
    stuur(st, af(st, 'abc', volgende, klaar, r() < 0.5), 100, r.uit([P1, P2]));
    const g = recordVan(st, null, 'abc.' + d);
    if (!isAfgerond(g) || tekstMetGetoond(g) !== tekst0 || veldWaarde(recordVan(st, null, 'abc'), 'datum') !== volgende || keerAlGedaan(st, null, 'abc')) return 'ZAAD=' + zaad + ': het gedane item klopt niet';
    stuur(st, herhaalTerug(st, null, 'abc.' + d, { weg: T2 }), 200, r.uit([P1, P2]));
    /* Een maanddag bij een periode of per week komt niet terug (het gedane item onthoudt alleen de gewenste dag), en een maanddag gelijk aan de dag van de datum wordt leeg. */
    const na = velden(st, 'abc', ['datum', 'maanddag', 'klaar', 'herhaal']), kan = vorm === 'dag' && v.herhaal !== 'week', opDeDag = v.maanddag === String(+d.slice(8, 10));
    if (kan && !opDeDag ? na !== voor : na.replace(/maanddag=\d*/, '') !== voor.replace(/maanddag=\d*/, '')) return 'ZAAD=' + zaad + ': ' + voor + ' werd ' + na;
    if (veldWaarde(recordVan(st, null, 'abc.' + d), 'weg') !== T2) return 'ZAAD=' + zaad + ': het gedane item is niet weg';
  }
  return true;
});
controle('keer voor keer terug: na twee keer afronden zet de eerste terugtik de actie op de tweede keer met de klaar van de eerste, en de tweede terugtik zet hem op de eerste keer met klaar leeg; er blijft geen losse actie over; is de keer ervoor weggegooid, dan gaat klaar leeg', () => {
  const st = actieMet({ herhaal: 'week' }), voor = velden(st, 'abc', ['datum', 'klaar', 'herhaal']);
  stuur(st, af(st, 'abc', '2027-01-07', T1), 100); stuur(st, af(st, 'abc', '2027-01-14', T2), 200); stuur(st, af(st, 'abc', '2027-01-21', T3), 300);
  const weg = actieMet({ herhaal: 'week' }); stuur(weg, af(weg, 'abc', '2027-01-07', T1), 100); stuur(weg, af(weg, 'abc', '2027-01-14', T2), 200); stuur(weg, [zetV('abc.2026-12-31', 'weg', T3)], 300);
  const stappen = [];
  for (const g of ['abc.2027-01-14', 'abc.2027-01-07', 'abc.2026-12-31']) { const hs = herhaalTerug(st, null, g, { weg: T2 }); stappen.push(hkort(hs)); stuur(st, hs, 400 + stappen.length * 10); }
  const open = [...R(st).keys()].filter((id) => id !== 'lsa' && veldWaarde(recordVan(st, null, id), 'weg') === '').join();
  return gelijk(stappen.concat([velden(st, 'abc', ['datum', 'klaar', 'herhaal']) === voor, open, terug(weg, 'abc.2027-01-07')]).join(' / '),
    [KOP('abc.2027-01-14', '2027-01-14', T2), KOP('abc.2027-01-07', '2027-01-07', T1), KOP('abc.2026-12-31', '2026-12-31'), true, 'abc', KOP('abc.2027-01-07', '2027-01-07')].join(' / '));
});
controle('de herkomst is het veld van, niet de vorm van het id: een gedaan item met een eigen id gaat de gewone tak in, en terugtikken neemt de datum uit het veld; een herkomst die alleen met het id van de actie begint, telt niet als andere keer; "de laatste keer" gaat op de sleutel van klaar, niet op die waarmee het item ontstond', () => {
  const st = actieMet({ herhaal: 'week', klaar: T1 }, [nieuw('abq', 'item', { datum: '2026-12-24', klaar: T1, van: 'abc' }, 3), nieuw('abr', 'item', { datum: '2026-12-10', klaar: T1, van: 'abcd' }, 4)]);
  const sleutel = actieMet({ herhaal: 'week', klaar: T1 }, [nieuw('abq', 'item', { datum: '2026-12-24', klaar: T2, van: 'abc' }, 9), nieuw('abr', 'item', { datum: '2026-12-17', klaar: T1, van: 'abc' }, 3), zet('abr', 'klaar', T1, 20)]);
  return gelijk([terug(st, 'abq'), terug(sleutel, 'abr'), terug(sleutel, 'abq')].join(' / '), ['abq:weg=' + T2 + ' | abc:klaar= | abc:datum=2026-12-24', 'abr:weg=' + T2 + ' | abc:klaar=' + T2 + ' | abc:datum=2026-12-17', 'abq:klaar= | abq:van='].join(' / '));
});
controle('de keer ervoor bij twee andere keren met dezelfde sleutel op klaar (kan alleen door een fout elders): het hoogste id beslist, in elke volgorde van binnenkomst', () => {
  const ruw = [nieuw('lsa', 'lijst', {}, 1), nieuw('abc', 'item', { datum: '2027-01-14', herhaal: 'week', klaar: T1 }, 2), nieuw('abc.2027-01-07', 'item', { datum: '2027-01-07', klaar: T1, van: 'abc' }, 90)];
  const x1 = nieuw('abq', 'item', { datum: '2026-12-24', klaar: T2, van: 'abc' }, 50), x2 = nieuw('abr', 'item', { datum: '2026-12-17', klaar: T3, van: 'abc' }, 50);
  return gelijk(terug(standVan(ruw.concat([x1, x2])), 'abc.2027-01-07') + ' / ' + terug(standVan(ruw.concat([x2, x1])), 'abc.2027-01-07'), KOP('abc.2027-01-07', '2027-01-07', T3) + ' / ' + KOP('abc.2027-01-07', '2027-01-07', T3));
});
controle('wijst klaar van de actie naar een keer die is weggegooid, dan is dat "geen keer meer" en gaat een oudere keer terugtikken de gewone tak in; leeft die keer nog, dan is de oudere niet de laatste', () => {
  const basis = (weg) => standVan([nieuw('abc', 'item', { datum: '2027-01-04', herhaal: 'week', klaar: T2 }, 2), nieuw('abc.2026-12-21', 'item', { datum: '2026-12-21', klaar: T1, van: 'abc' }, 3), nieuw('abc.2026-12-28', 'item', { datum: '2026-12-28', klaar: T2, van: 'abc', weg }, 4)]);
  return gelijk(terug(basis(T3), 'abc.2026-12-21') + ' / ' + terug(basis(''), 'abc.2026-12-21'), KOP('abc.2026-12-21', '2026-12-21') + ' / abc.2026-12-21:klaar= | abc.2026-12-21:van=');
});
controle('een map en een context zijn geen item: ze herhalen niet, zijn niet afgerond, en terugtikken en herhalen uit geven er niets voor (besluit 24-1); een weggegooid item met klaar is wel afgerond', () => {
  const st = standVan([nieuw('mpa', 'map', { datum: '2026-12-31', herhaal: 'week', klaar: T1 }, 1), nieuw('cxa', 'context', { datum: '2026-12-31', herhaal: 'week', klaar: T1 }, 2), nieuw('abw', 'item', { klaar: T1, weg: T2 }, 3)]), r = (id) => recordVan(st, null, id);
  return gelijk([herhaalt(r('mpa')), isAfgerond(r('mpa')), herhaalt(r('cxa')), isAfgerond(r('cxa')), terug(st, 'mpa'), terug(st, 'cxa'), ofMelding(() => hkort(herhaalUit(st, null, 'mpa'))), ofMelding(() => hkort(herhaalUit(st, null, 'cxa'))), isAfgerond(r('abw'))].join(' / '),
    'false / false / false / false /  /  /  /  / true');
});
controle('een wachtende terugtik van een gedaan item waarvan de eigen wachtende afronding verviel: het gedane item bestaat dan niet en de terugtik geeft niets, geen fout; herhalen uit tegen afronden met sleutels door elkaar geeft op beide apparaten dezelfde stand', () => {
  const st = actieMet({ herhaal: 'week' }, [nieuw('abc.2026-12-31', 'item', { klaar: T2, van: 'abc' }, 3), zet('abc', 'datum', '2027-01-07', 4)]);
  const vervallen = hkort(herhaalAfronden(st, null, 'abc', { datum: '2026-12-31', volgende: '2027-01-14', klaar: T1, volg: false }).handelingen), daarna = terug(st, 'abc.2027-01-07');
  for (let schuif = -3; schuif <= 3; schuif++) {
    const basis = () => actieMet({ herhaal: 'week' }), s0 = basis(), r1 = handelingenLees(metSleutel(af(s0, 'abc', '2027-01-07', T1), 100), P1).hs, r2 = handelingenLees(metSleutel(herhaalUit(s0, null, 'abc'), 100 + schuif), P2).hs, beelden = [];
    for (const volgorde of [[r1, r2], [r2, r1]]) { const x = basis(); for (const hs of volgorde) standBijwerken(x, rondeVan(x, hs)); beelden.push(kernStandTekst(R(x))); }
    if (beelden[0] !== beelden[1]) return 'schuif ' + schuif + ': de volgorde van binnenkomst maakt verschil';
  }
  return gelijk(vervallen + ' / ' + daarna, ' / ');
});
controle('"de keer is gedaan" eist een geldige datum en precies deze herkomst (abcd bij abc telt niet, en andersom ook niet); staat de actie op een keer die al gedaan is, dan doet een afronding niets, ook als de gebruiker een andere keer zag', () => {
  const st = actieMet({ herhaal: 'week' }, [nieuw('abc.2026-12-31', 'item', { klaar: T1, van: 'abcd', naam: 'stand toen' }, 3), nieuw('abcd', 'item', { datum: '2026-12-31', herhaal: 'week' }, 4), nieuw('abcd.2026-12-31', 'item', { klaar: T1, van: 'abc' }, 5),
    nieuw('abe', 'item', { datum: '2026-12-31', herhaal: 'week' }, 6), nieuw('abe.2026-12-31', 'item', { klaar: T1, van: 'abe', naam: 'stand toen' }, 7)]);
  const a = (id, datum) => hkort(herhaalAfronden(st, null, id, { datum, volgende: '2027-01-07', klaar: T2, volg: false }).handelingen).split(' | ')[0];
  return gelijk([keerAlGedaan(st, null, 'abc'), keerAlGedaan(st, null, 'abcd'), a('abc', '2026-12-31'), a('abcd', '2026-12-31'), a('abe', '2026-12-24'), a('abe', '2026-12-31'), a('abe', '2026-12-312026-12-31')].join(' / '),
    'false / false / abc.2026-12-31:nieuw / abcd.2026-12-31:nieuw /  /  / ');
});
controle('de datum is elders verzet: het gedane item krijgt in zijn id én in zijn veld datum de keer waar de actie nu op staat; herhalen uit werkt ook op een weggegooid item; een tijdstip als String-object is een fout', () => {
  const st = actieMet({ herhaal: 'week', datum: '2026-12-30', weg: T2 }), n = herhaalAfronden(st, null, 'abc', { datum: '2026-12-28', volgende: '2027-01-06', klaar: T1, volg: false }).handelingen[0];
  /* eslint-disable-next-line no-new-wrappers */
  const obj = new String(T1), f = (g) => ofMelding(() => { g(); return 'geen fout'; });
  return gelijk([n.id, n.v.datum, hkort(herhaalUit(st, null, 'abc')), f(() => herhaalAfronden(st, null, 'abc', { datum: '2026-12-28', volgende: '2027-01-06', klaar: obj, volg: false })), f(() => herhaalAfronden(st, null, 'nix', { datum: '', volgende: '', klaar: [T1], volg: false })),
    f(() => herhaalTerug(st, null, 'abc', { weg: obj }))].join(' / '), 'abc.2026-12-30 / 2026-12-30 / abc:herhaal= | abc:klaar= / FOUT afronden vraagt een tijdstip / FOUT afronden vraagt een tijdstip / FOUT terugtikken vraagt een tijdstip');
});
controle('terugtikken door de laag: de actie krijgt de klaar van de keer ervoor zoals de laag hem toont, niet die uit de stand; een andere keer met precies dezelfde sleutel op klaar als het getikte item (kan alleen door een fout elders) telt niet als later en niet als de keer ervoor', () => {
  const st = actieMet({ herhaal: 'week' });
  stuur(st, af(st, 'abc', '2027-01-07', T1), 100); stuur(st, af(st, 'abc', '2027-01-14', T2), 200);
  const laag = wachtlaagVan(st, gelezen([zet('abc.2026-12-31', 'klaar', T3, 150)]));
  const gelijk2 = standVan([nieuw('abc', 'item', { datum: '2027-01-14', herhaal: 'week', klaar: T1 }, 1), nieuw('abc.2027-01-07', 'item', { datum: '2027-01-07', klaar: T1, van: 'abc' }, 50), nieuw('abq', 'item', { datum: '2026-12-24', klaar: T2, van: 'abc' }, 50)]);
  /* Wijst klaar van de actie naar zo'n keer met dezelfde sleutel, dan is die eerst aan de beurt: de andere tak. */
  const wijst = standVan([nieuw('abc', 'item', { datum: '2027-01-14', herhaal: 'week', klaar: T2 }, 1), nieuw('abc.2027-01-07', 'item', { datum: '2027-01-07', klaar: T1, van: 'abc' }, 50), nieuw('abq', 'item', { datum: '2026-12-24', klaar: T2, van: 'abc' }, 50)]);
  return gelijk([terug(st, 'abc.2027-01-07'), terug(st, 'abc.2027-01-07', laag), terug(gelijk2, 'abc.2027-01-07'), terug(wijst, 'abc.2027-01-07')].join(' / '),
    [KOP('abc.2027-01-07', '2027-01-07', T1), KOP('abc.2027-01-07', '2027-01-07', T3), KOP('abc.2027-01-07', '2027-01-07'), 'abc.2027-01-07:klaar= | abc.2027-01-07:van='].join(' / '));
});
controle('prestatienorm 8: terugtikken van de laatste keer op 50.000 records, waarvan 5.000 gedane items van dezelfde actie, zoekt precies één keer door de records, stelt de hele vraag alleen aan de 5.000 met dezelfde herkomst, en kost hooguit 15 ms (de beste van tien); een terugtik die al eerder afvalt (een andere vorm van de datum), zoekt niet', () => {
  const ruw = [nieuw('lsa', 'lijst', {}, 1), nieuw('abc', 'item', { lijst: 'lsa', datum: '9999-12-31', herhaal: 'week', klaar: T1 }, 2), nieuw('abc.2026', 'item', { lijst: 'lsa', datum: '2026', klaar: T1, van: 'abc' }, 3)];
  for (let i = 0; i < 45000; i++) ruw.push(nieuw('it' + i.toString(36), 'item', { lijst: 'lsa', naam: 'Item ' + i }, 10 + i));
  for (let i = 0; i < 5000; i++) { const d = (1000 + i) + '-01-01'; ruw.push(nieuw('abc.' + d, 'item', { lijst: 'lsa', datum: d, klaar: i === 4999 ? T1 : T2, van: 'abc', weg: i === 4998 ? T2 : '' }, 60000 + i)); }
  const TK = kernMetTellers(['keerErvoor', 'keerTelt']), tel = TK.tel, st = TK.standVan(ruw), laag = TK.wachtlaagVan(st, TK.gelezen([zet('it1', 'naam', 'anders', 900000)]));
  let beste = Infinity, uit = '';
  for (let keer = 0; keer < 10; keer++) {
    const t0 = process.hrtime.bigint(); uit = hkort(TK.herhaalTerug(st, laag, 'abc.5999-01-01', { weg: T2 }));
    beste = Math.min(beste, Number(process.hrtime.bigint() - t0) / 1e6);
  }
  const eerder = hkort(TK.herhaalTerug(st, laag, 'abc.2026', { weg: T2 }));
  if (process.env.METING) console.log('      meting 12: terugtikken op 50.000 records ' + beste.toFixed(2) + ' ms');
  if (uit !== 'abc.5999-01-01:weg=' + T2 + ' | abc:klaar=' + T2 + ' | abc:datum=5999-01-01' || eerder !== 'abc.2026:klaar= | abc.2026:van=') return 'verkeerde uitkomst: ' + uit + ' / ' + eerder;
  if (tel.keerErvoor !== 10 || tel.keerTelt !== 50010) return 'er is ' + tel.keerErvoor + ' keer gezocht (hoort 10) en ' + tel.keerTelt + ' keer de hele vraag gesteld (hoort 50.010)';
  return process.env.MUTATIE ? true : beste <= 15 || beste.toFixed(2) + ' ms';
});
/* Kern tegen de onafhankelijke referentie (geschreven vanuit de regeltabel, zonder de kern te zien): dezelfde
   handelingen, dezelfde fouten. De volgorde van de velden in een `nieuw` ligt niet vast: die wordt gesorteerd. */
const veldenOpNaam = (o) => { const u = {}; for (const n of Object.keys(o).sort()) u[n] = o[n]; return u; };
const hVorm = (hs) => JSON.stringify(hs.map((x) => (x.a === 'nieuw' ? Object.assign({}, x, { v: veldenOpNaam(x.v) }, x.vt ? { vt: veldenOpNaam(x.vt) } : {}) : x)));
const ofFout = (f) => { try { return hVorm(f()); } catch (e) { return 'fout'; } };
const afFout = (f) => { try { const u = f(); return u.handelingen.length ? hVorm(u.handelingen) + ' keer=' + u.keer : '[]' + u.keer; } catch (e) { return 'fout'; } };
function genHerhaal(r) {
  const IDS = ['abc', 'abd', 'abc.2026-12-31', 'abc.2027-01-31', 'abd.2026-W52', 'abc.2026-10-31.2026-11-30.2026-12-31', 'lsa', 'lsb'], ruw = [nieuw('lsa', 'lijst', {}, 1)];
  const DATUMS = ['2026-12-31', '2027-01-31', '2027-02-28', '2026-W52', '2027-W01', '2026-12', '2026-K4', '2026', ''], TIJDEN = [T1, T2, T3, ''];
  const NOTITIES = ['', 'tekst', '[ ] een\n[x] twee', '[x] een\n[ ] twee\n[ ] een', ' [X] drie'];
  const WAARDEN = { datum: DATUMS, herhaal: ['week', 'maand', 'kwartaal', 'halfjaar', 'jaar', ''], klaar: TIJDEN, weg: [T2, '', ''], maanddag: ['31', '28', '5', ''], herhaalNa: ['1', ''], uitgesteld: ['1', '2027-01-01', ''], herhaalde: ['week', 'maand', ''],
    volg: ['1', ''], van: ['abc', 'abd', 'lsa', 'nix', 'abc.2026-12-31', ''], aard: ['actie', 'notitie', ''], lijst: ['lsa', 'lsb', ''], gemaakt: [T1, ''], linkvolgorde: ['aaaa bbbb', ''], naam: ['Naam', 'Andere naam', ''], notitie: NOTITIES,
    'link.aaaa': ['https://voorbeeld.example/a', ''], 'link.bbbb': ['https://voorbeeld.example/b', ''], prio: ['hoog', ''], fav: ['1', ''] };
  const VELDEN = Object.keys(WAARDEN);
  let h = 10;
  for (const id of IDS.slice(0, 6)) {
    if (r() < 0.2) continue;
    const v = {};
    for (const veld of VELDEN) if (r() < 0.45) v[veld] = r.uit(WAARDEN[veld]);
    if (r() < 0.7) { v.datum = r.uit(DATUMS.slice(0, 8)); v.herhaal = r.uit(K.uit.SYNC_HERHAAL_BIJ[periodeVorm(v.datum)]); }
    if (r() < 0.5 && id.indexOf('.') !== -1) { v.klaar = r.uit(TIJDEN.slice(0, 2)); v.van = id.slice(0, 3); v.weg = ''; delete v.herhaal; }
    if (r() < 0.85) ruw.push(nieuw(id, r() < 0.93 ? 'item' : 'lijst', v, h++, r.uit([P1, P2]))); else for (const veld of Object.keys(v)) ruw.push(zet(id, veld, v[veld], h++));
  }
  for (let n = r.tot(10); n > 0; n--) {
    const id = r.uit(IDS), veld = r.uit(VELDEN), k = r();
    if (k < 0.2) ruw.push(vk(id, [[regelHash(r.uit(['een', 'twee', 'drie'])), 1 + r.tot(2), r.tot(2)]], h++, r.uit([P1, P2])));
    else if (isTekstveld(veld)) ruw.push(tz(id, veld, r.uit(WAARDEN[veld]), h++, r() < 0.5 ? [] : undefined, r.uit([P1, P2])));
    else ruw.push(zet(id, veld, r.uit(WAARDEN[veld]), r() < 0.2 ? 5 + r.tot(40) : h++, r.uit([P1, P2])));
  }
  /* Af en toe een paar dat klopt (een herhalende actie en zijn laatst afgeronde keer), anders komt de gewone tak van terugtikken bijna niet voor. */
  if (r() < 0.3) {
    const k = r.uit([T1, T2]);
    ruw.push(nieuw('abd', 'item', { datum: '2027-W01', herhaal: 'week', klaar: k, weg: '', aard: '' }, 900, P1), nieuw('abd.2026-W52', 'item', { datum: '2026-W52', klaar: k, van: 'abd', weg: '', herhaal: '', aard: '', maanddag: r.uit(['', '5']) }, 901, P1));
    if (r() < 0.3) ruw.push(nieuw('abc.2026-12-31', 'item', { klaar: T3, van: 'abd', weg: r.uit(['', T2]), herhaal: '' }, r.uit([899, 902]), r.uit([P1, P2])));
  }
  /* En af en toe een actie waarvan deze keer al als gedaan staat, met andere vakjes op het gedane item. */
  if (r() < 0.2) ruw.push(nieuw('abc', 'item', { datum: '2026-12-31', herhaal: 'maand', weg: '', aard: '', notitie: r.uit(NOTITIES) }, 910, P2), nieuw('abc.2026-12-31', 'item', { klaar: T1, weg: '', herhaal: '', aard: '', notitie: r.uit(NOTITIES) }, 911, P2));
  return { ruw, IDS: IDS.concat(['nix']) };
}
controle('kern tegen de onafhankelijke referentie, herhalen: herhaalt, isAfgerond, "al gedaan", afronden, terugtikken en herhalen uitzetten geven op willekeurige standen dezelfde uitkomst, dezelfde handelingen en dezelfde fouten', () => {
  const INVOER = [{ klaar: T1, volg: false }, { klaar: T3, volg: true }, { klaar: '2027-03-05T10:00', volg: true }, { klaar: '2028-02-29T12:00', volg: false }, { klaar: '2026-01-01T00:00', volg: false }, { klaar: '2027-01-31T23:59', volg: true },
    { klaar: '2031-06-30T23:59', volg: false }, { klaar: 'x', volg: false }, { klaar: T1 }, { volgende: 7, klaar: T1, volg: true }, { volgende: '2030-01-31', klaar: T1, volg: true },
    { datum: '2026-12-31', klaar: T1, volg: false }, { datum: 5, klaar: T1, volg: false }, null];
  const tel = { af: 0, leeg: 0, gewoon: 0, anders: 0, uit: 0, vink: 0, gedaan: 0, vt: 0, open: 0 };
  for (let i = 0; i < 400; i++) {
    const zaad = ZAAD * 1000 + 32000 + i, g = genHerhaal(toeval(zaad)), st = standVan(g.ruw), rf = REF.stand(REF.leesLog(g.ruw, P1).geldig);
    for (const id of g.IDS) {
      const rk = recordVan(st, null, id), rr = rf.get(id);
      if (herhaalt(rk) !== REF.herhaalt(rr) || isAfgerond(rk) !== REF.isAfgerond(rr) || keerAlGedaan(st, null, id) !== REF.alGedaan(rf, id)) return 'ZAAD=' + zaad + ' ' + id + ': herhaalt, isAfgerond of "al gedaan" verschilt';
      if (keerAlGedaan(st, null, id)) tel.gedaan++;
      for (const inv0 of INVOER) {
        const inv = inv0 && !('datum' in inv0) ? Object.assign({ datum: veldWaarde(rk, 'datum') }, inv0) : inv0;
        const a = afFout(() => herhaalAfronden(st, null, id, inv)), b = afFout(() => REF.afronden(rf, id, inv));
        if (a !== b) return 'ZAAD=' + zaad + ' afronden ' + id + ' ' + JSON.stringify(inv) + ': kern ' + a + ', referentie ' + b;
        if (a === '[]') tel.leeg++; else if (a !== 'fout') { tel.af++; if (a.indexOf('"a":"vink"') !== -1) tel.vink++; if (a.indexOf('"vt"') !== -1) tel.vt++; }
      }
      for (const inv of [{ weg: T2 }, { weg: 'x' }, undefined]) {
        const a = ofFout(() => herhaalTerug(st, null, id, inv)), b = ofFout(() => REF.terugtikken(rf, id, inv));
        if (a !== b) return 'ZAAD=' + zaad + ' terugtikken ' + id + ': kern ' + a + ', referentie ' + b;
        if (a !== 'fout' && a !== '[]') tel[a.indexOf('"weg"') === -1 ? 'anders' : a.indexOf('"datum"') === -1 ? 'open' : 'gewoon']++;
      }
      const a = ofFout(() => herhaalUit(st, null, id)), b = ofFout(() => REF.herhalenUit(rf, id));
      if (a !== b) return 'ZAAD=' + zaad + ' herhalen uit ' + id + ': kern ' + a + ', referentie ' + b;
      if (a !== 'fout' && a !== '[]') tel.uit++;
    }
  }
  if (process.env.METING) console.log('      meting 13: herhalen tegen de referentie: ' + JSON.stringify(tel));
  return (tel.af >= 300 && tel.leeg >= 50 && tel.gewoon >= 5 && tel.anders >= 100 && tel.uit >= 300 && tel.vink >= 5 && tel.gedaan >= 5 && tel.vt >= 5 && tel.open >= 5) || 'de generator raakt te weinig: ' + JSON.stringify(tel);
});
/* == De klok en een heel logbestand (stap A3c; regeltabel H en AA) == */
const { logbestandLees, hlcVoorlopig, gezienNa, begrens, SYNC_FORMAAT, SYNC_REGELVERSIE } = K.uit;
const bestand = (hs, meer) => Object.assign({ f: SYNC_FORMAAT, rv: SYNC_REGELVERSIE, p: P1, nr: 1, hs }, meer);
const leesKort = (b) => { const l = logbestandLees(b); return (l.toepasbaar ? 'ja' : 'nee') + ':' + l.reden + ':' + l.hs.length + ':' + l.nietOplopend.join(); };
const klokFout = (f) => { try { return JSON.stringify(f()); } catch (e) { return /^synckern: /.test(e.message) ? 'FOUT' : 'andere fout: ' + e.message; } };
const UUR = 3600000, DAG = 24 * UUR, NU = 1797673456789, NOODREM = K.uit.SYNC_HLC_MAX;
/* Een wachtrij van losse handelingen: elk een blok van één. */
const los = (rij) => rij.map((x, i) => Object.assign({ blok: 'b' + i, aantal: 1 }, x));

controle('een heel logbestand lezen: een bestand met het formaat en de regelversie van deze kern is toepasbaar en geeft dezelfde handelingen als het lezen van zijn hs met zijn profiel; andere eigenschappen worden overgeslagen en geërfde tellen niet', () => {
  const hs = [nieuw('abc', 'item', { naam: 'een' }, 5), zet('abc', 'prio', 'hoog', 6), zet('abc', 'prio', 'raar', 7), zet('abd', 'fav', '1', 8, P2)], l = logbestandLees(bestand(hs, { p: P3, hash: 'x', onbekend: [1] })), k = handelingenLees(hs, P3);
  const geerfd = Object.create(bestand(hs)), deelsGeerfd = Object.assign(Object.create({ f: 1 }), { rv: 1, p: P1, hs }), rijMetKop = Object.assign([], bestand(hs));
  return gelijk([l.toepasbaar, l.reden, JSON.stringify(l.hs) === JSON.stringify(k.hs), l.hs.map((h) => h.p).join(), JSON.stringify(l.vervallen) === JSON.stringify(k.vervallen), l.vervallen.length, l.nietOplopend.length, leesKort(geerfd), leesKort(deelsGeerfd), leesKort(rijMetKop), SYNC_FORMAAT, SYNC_REGELVERSIE].join(' / '),
    [true, '', true, [P3, P3, P2].join(), true, 1, 0, 'nee:kop:0:', 'nee:kop:0:', 'nee:kop:0:', 1, 1].join(' / '));
});
controle('een logbestand wordt tegengehouden (niet toegepast, geen handelingen) bij een kop die niet klopt, een hoger formaat, een hogere regelversie of een onbekende actie; een hoger formaat gaat voor de rest van de kop, en een hogere regelversie voor het profiel, hs en een onbekende actie', () => {
  const hs = [nieuw('abc', 'item', {}, 5)], b = (meer) => leesKort(bestand(hs, meer)), onbekend = [nieuw('abc', 'item', {}, 5), { a: 'toekomst', h: 6 }];
  const KOP = 'nee:kop:0:', FORMAAT = 'nee:formaat:0:', RV = 'nee:regelversie:0:';
  return gelijk([leesKort(null), leesKort(undefined), leesKort('x'), leesKort([bestand(hs)]), leesKort(7), b({ f: undefined }), b({ f: '1' }), b({ f: 0 }), b({ f: 1.5 }), b({ f: NaN }), b({ f: -1 }), b({ f: Infinity }),
    b({ f: 2 }), b({ f: 2, rv: 'x', p: 'AB', hs: 'geen rij' }), b({ f: 99, hs: onbekend }), b({ rv: undefined }), b({ rv: '1' }), b({ rv: 0 }), b({ rv: 2.5 }), b({ p: 'AB' }), b({ p: undefined }), b({ p: '0bcdefgh' }), b({ hs: 'geen rij' }), b({ hs: undefined }), b({ hs: { 0: hs[0], length: 1 } }),
    b({ rv: 2 }), b({ rv: 2, hs: onbekend }), b({ rv: 2, p: 'AB' }), b({ rv: 3, hs: 'geen rij' }), b({ rv: 'x', p: 'AB' }), b({ hs: onbekend }), b({ p: 'omzet' }), b({ hs: [] }), b({})].join(' / '),
  [KOP, KOP, KOP, KOP, KOP, KOP, KOP, KOP, KOP, KOP, KOP, KOP, FORMAAT, FORMAAT, FORMAAT, KOP, KOP, KOP, KOP, KOP, KOP, KOP, KOP, KOP, KOP, RV, RV, RV, RV, KOP, 'nee:onbekende actie:0:', 'ja::1:', 'ja::0:', 'ja::1:'].join(' / '));
});
controle('tijden die niet oplopen in een logbestand: de plek van elke handeling waarvan de hlc niet hoger is dan die van de vorige (alleen geldig gelezen handelingen zonder eigen p tellen), en het bestand wordt toch helemaal toegepast, met dezelfde stand als in de goede volgorde', () => {
  const hs = [nieuw('abc', 'item', { prio: 'hoog' }, 5), zet('abc', 'fav', '1', 9), zet('abc', 'prio', 'laag', 7), zet('abc', 'kleur', 'groen', 8), zet('abc', 'kleur', 'paars', 8), zet('abc', 'tags', '#a', 2, P1), zet('abc', 'prio', 'onzin', 1), 'rommel', zet('abc', 'vast', '1', 9), zet('abc', 'inbox', '1', 3, P2), zet('abc', 'volg', '1', 10)];
  const l = logbestandLees(bestand(hs)), st = standNieuw(), goed = standNieuw();
  standBijwerken(st, rondeVan(st, l.hs)); standBijwerken(goed, rondeVan(goed, logbestandLees(bestand(hs.filter((x) => typeof x === 'object').slice().sort((a, b) => a.h - b.h))).hs));
  return gelijk([l.toepasbaar, l.nietOplopend.join(), l.hs.length, kernStandTekst(R(st)) === kernStandTekst(R(goed)), veldWaarde(recordVan(st, null, 'abc'), 'prio'), logbestandLees(bestand([zet('abc', 'fav', '1', 5), zet('abc', 'fav', '', 5)])).nietOplopend.join(),
    /* Een p die de handeling alleen erft, is geen eigen p: de handeling doet gewoon mee. */
    logbestandLees(bestand([zet('abc', 'fav', '1', 9), Object.assign(Object.create({ p: P2 }), zet('abc', 'fav', '', 5))])).nietOplopend.join()].join(' / '),
    [true, '2,4', 9, true, 'laag', '1', '1'].join(' / '));
});
controle('een logbestand lezen, de randen: een versie buiten het veilige bereik is een kop die niet klopt; de eerste handeling is nooit "niet oplopend", ook niet met hlc 1; een handeling met een eigen p is niet "de vorige" en breekt de rij niet af, een eigen p met de waarde undefined is geen eigen p; een functie met de eigenschappen van een bestand is geen bestand; rv, p en hs tellen elk alleen als eigen eigenschap', () => {
  const hs = [nieuw('abc', 'item', {}, 5)], f = Object.assign(() => 1, bestand(hs)), erft = (naam) => { const kop = bestand(hs), ouder = {}; ouder[naam] = kop[naam]; delete kop[naam]; return leesKort(Object.assign(Object.create(ouder), kop)); };
  return gelijk([leesKort(bestand(hs, { f: Number.MAX_SAFE_INTEGER + 1 })), leesKort(bestand(hs, { rv: Number.MAX_SAFE_INTEGER + 1 })), leesKort(bestand([zet('abc', 'fav', '1', 1), zet('abc', 'fav', '', 2)])),
    leesKort(bestand([zet('abc', 'fav', '1', 5), zet('abc', 'fav', '', 9, P2), zet('abc', 'prio', 'hoog', 7), zet('abc', 'prio', 'laag', 2, P2), zet('abc', 'vast', '1', 6)])),
    leesKort(bestand([zet('abc', 'fav', '1', 9), Object.assign(zet('abc', 'fav', '', 5), { p: undefined })])), leesKort(f), erft('rv'), erft('p'), erft('hs')].join(' / '),
    'nee:kop:0: / nee:kop:0: / ja::2: / ja::5:4 / ja::2:1 / nee:kop:0: / nee:kop:0: / nee:kop:0: / nee:kop:0:');
});
controle('een tegengehouden logbestand: bij een onbekende actie blijft staan wat het lezen meldde (vervallen en rommel), bij de andere redenen is er niets gelezen; elke uitkomst heeft zijn eigen rijen', () => {
  const o = logbestandLees(bestand([zet('abc', 'prio', 'onzin', 1), 'rommel', { a: 'toekomst', h: 6 }])), k = logbestandLees(bestand([zet('abc', 'prio', 'onzin', 1), 'rommel'], { f: 0 })), k2 = logbestandLees(null);
  k.hs.push('x'); k.nietOplopend.push(1); k.vervallen.push('y');
  return gelijk([o.reden, o.vervallen.length, o.rommel, o.hs.length, k.reden, k.rommel, k2.hs.length + k2.nietOplopend.length + k2.vervallen.length, o.hs.length + o.nietOplopend.length].join(' '), 'onbekende actie 3 1 0 kop 0 0 0');
});
controle('een latere kern (formaat 2, regelversie 4) past een lager formaat en een lagere regelversie toe en houdt alleen hogere tegen: de regelversie wordt met de regelversie vergeleken en het formaat met het formaat', () => {
  const regel = 'const SYNC_FORMAAT = 1, SYNC_REGELVERSIE = 1;';
  if (blokTekst[2].split(regel).length !== 2) return 'de regel met SYNC_FORMAAT en SYNC_REGELVERSIE is niet te vinden';
  const later = new Function("'use strict';" + blokTekst[2].replace(regel, 'const SYNC_FORMAAT = 2, SYNC_REGELVERSIE = 4;') + '; return { logbestandLees };')(), hs = [nieuw('abc', 'item', {}, 5)];
  const l = (f, rv) => { const u = later.logbestandLees({ f, rv, p: P1, hs }); return u.toepasbaar ? 'ja' : u.reden; };
  return gelijk([l(1, 1), l(2, 4), l(1, 4), l(2, 1), l(1, 3), l(2, 3), l(3, 1), l(1, 5), l(2, 5), l(3, 5)].join(' '), 'ja ja ja ja ja ja formaat regelversie regelversie formaat');
});
controle('de voorlopige hlc: de klok van het apparaat met de correctie, maar later dan wat gezien is en later dan de eigen vorige; alles wat geen geheel getal is, is een fout van de aanroeper, net als een gezien of eigen vorige onder nul; de klok van het toestel mag onder nul staan (vóór 1970: geen fout in de code, review 24); een uitkomst boven de noodrem ook: de kern geeft geen hlc af die hij bij het lezen zelf laat vervallen', () => {
  const v = (...a) => klokFout(() => hlcVoorlopig(...a));
  return gelijk([v(NU, 0, 0, 0), v(NU, -UUR, 0, 0), v(NU, 250, 5, 6), v(NU, 0, NU + 10, 0), v(NU, 0, NU + 10, NU + 20), v(NU, 0, NU, NU), v(0, -5, 0, 0), v(0, 0, 0, 0),
    v('1', 0, 0, 0), v(NU, '0', 0, 0), v(NU, 0, null, 0), v(NU, 0, 0, undefined), v(1.5, 0, 0, 0), v(NU, 0.5, 0, 0), v(-1, 0, 0, 0), v(NU, 0, -1, 0), v(NU, 0, 0, -1), v(NaN, 0, 0, 0), v(NU, Infinity, 0, 0), v(),
    v(NOODREM, 0, 0, 0), v(NOODREM + 1, 0, 0, 0), v(NU, 0, NOODREM - 1, 0), v(NU, 0, NOODREM, 0), v(NU, 0, 0, NOODREM), v(NOODREM + 5, -5, 0, 0), v(Number.MAX_SAFE_INTEGER + 1, 0, 0, 0), v(NU, 0, Number.MAX_SAFE_INTEGER, 0), v(NU, -(2 ** 53), 0, 0)].join(' '),
  [NU, NU - UUR, NU + 250, NU + 11, NU + 21, NU + 1, 1, 1].join(' ') + ' FOUT'.repeat(6) + ' 1' + ' FOUT'.repeat(5) + ' ' + NOODREM + ' FOUT ' + NOODREM + ' FOUT FOUT ' + NOODREM + ' FOUT FOUT FOUT');
});
controle('gezien na het toepassen: de hoogste hlc die langskwam, ook van een handeling met een eigen p; zonder handelingen blijft het gelijk; wat niet gelezen is, is een fout', () => {
  const hs = gelezen([zet('abc', 'fav', '1', 50), zet('abc', 'fav', '', 900, P2), zet('abc', 'prio', 'hoog', 70)]);
  return gelijk([gezienNa(10, hs), gezienNa(5000, hs), gezienNa(10, []), gezienNa(0, hs.slice(0, 1)), klokFout(() => gezienNa(10, [{ h: 99 }])), klokFout(() => gezienNa('10', hs)), klokFout(() => gezienNa(-1, hs)), klokFout(() => gezienNa(10, undefined)), klokFout(() => gezienNa(10, 'x'))].join(' '), '900 5000 10 50 FOUT FOUT FOUT FOUT FOUT');
});
controle('begrenzen, de vaste gevallen van H: een klok die een uur voorliep of achterliep komt met de correctie op de echte tijd; drie dagen offline blijft op de echte tijd; zonder goede correctie komt een voorlopende klok hooguit vijf minuten na de tijd van OneDrive; de ondergrens (gezien, de eigen vorige) wint van de bovengrens; de volgorde blijft en elke hlc is uniek', () => {
  const w = (...klokken) => los(klokken.map((klok) => ({ klok, gezien: 0 }))), b = (...a) => klokFout(() => begrens(...a).map((x) => x - NU));
  return gelijk([b(w(NU + UUR - 2000, NU + UUR - 1000, NU + UUR), -UUR, NU, 0), b(w(NU - UUR - 2000, NU - UUR), UUR, NU, 0), b(w(NU - 3 * DAG, NU - 2 * DAG, NU - DAG, NU), 0, NU, 0),
    b(w(NU + UUR, NU + UUR + 1, NU + 2 * UUR), 0, NU, 0), b(w(NU, NU, NU), 0, NU, 0), b(w(NU - 10, NU - 10, NU + 5), 0, NU, NU - 9), b(los([{ klok: NU, gezien: NU + DAG }, { klok: NU, gezien: 0 }, { klok: NU + 2 * DAG, gezien: 0 }]), 0, NU, 0),
    b(w(NU - 50), 0, NU, NU + UUR), b([], 0, NU, 0), b(los([{ klok: NU - 100, gezien: NU - 40 }, { klok: NU - 90, gezien: NU - 95 }, { klok: NU - 80, gezien: NU - 10 }]), 0, NU, 0), b(w(5, 4, 3), 0, NU, 0).replace(/-\d+/g, (x) => +x + NU),
    b(w(NU), -2 * NU, NU, 0).replace(/-\d+/g, (x) => +x + NU), b(w(NU - 50, NU - 40), -2 * NU, NU, NU - 7)].join(' | '),
  ['[-2000,-1000,0]', '[-2000,0]', '[' + [-3 * DAG, -2 * DAG, -DAG, 0].join() + ']', '[299998,299999,300000]', '[-2,-1,0]', '[-8,-7,5]', '[' + [DAG + 1, DAG + 2, DAG + 3].join() + ']',
    '[' + (UUR + 1) + ']', '[]', '[-39,-38,-9]', '[1,2,3]', '[1]', '[-6,-5]'].join(' | '));
});
controle('begrenzen, fouten van de aanroeper: geen rij; een element dat geen gewoon object is of geen klok als geheel getal en gezien als geheel getal van nul of hoger heeft (de klok van het toestel mag onder nul staan); een correctie, tijd of eigen laatste die geen geheel getal is; een tijd van OneDrive vóór 2026 of boven de noodrem (seconden of microseconden in plaats van milliseconden); een uitkomst boven de noodrem', () => {
  const goed = los([{ klok: NU, gezien: 0 }]), b = (...a) => klokFout(() => begrens(...a)), e = (x) => b([Object.assign({ klok: NU, gezien: 0, blok: 'a', aantal: 1 }, x)], 0, NU, 0);
  const rij = Object.assign([], { klok: NU, gezien: 0, blok: 'a', aantal: 1 }), functie = Object.assign(() => 1, { klok: NU, gezien: 0, blok: 'a', aantal: 1 });
  return gelijk([b(null, 0, NU, 0), b({ length: 1, 0: goed[0] }, 0, NU, 0), b('x', 0, NU, 0), b([null], 0, NU, 0), b([7], 0, NU, 0), b([rij], 0, NU, 0), b([functie], 0, NU, 0), e({ klok: undefined }), e({ gezien: undefined }), e({ klok: '1' }), e({ gezien: -1 }),
    e({ klok: -1 }), e({ klok: 1.5 }), e({ klok: Number.MAX_SAFE_INTEGER + 1 }), b(goed, '0', NU, 0), b(goed, 0.5, NU, 0), b(goed, 0, null, 0), b(goed, 0, -1, 0), b(goed, 0, NU, -1), b(goed, 0, NU, undefined),
    b(goed, 0, Math.floor(NU / 1000), 0), b(goed, 0, NU * 1000, 0), b(goed, 0, 1767225599999, 0), b(goed, 0, NOODREM + 1, 0), b([], 0, 5, 0), b([], '0', NU, 0), b(goed, 0, NU, NOODREM), b(los([{ klok: NU, gezien: NOODREM }]), 0, NU, 0), b(los([{ klok: NU, gezien: 0 }, { klok: NU, gezien: NOODREM - 1 }, { klok: NU, gezien: 0 }]), 0, NU, 0),
    b(goed, 0, NU, Number.MAX_SAFE_INTEGER), b(goed, -(2 ** 53), NU, 0), e({ klok: 2 ** 53 }), b(goed, -5, NU, 0), b(goed, 0, 1767225600000, 0), b(los([{ klok: NOODREM + UUR, gezien: 0 }]), 0, NOODREM, 0), b(los([{ klok: NU, gezien: NOODREM - 1 }]), 0, NU, 0)].join(' '),
  'FOUT'.concat(' FOUT'.repeat(10)) + ' [1]' + ' FOUT'.repeat(20) + ' [' + (NU - 5) + '] [' + 1767225900000 + '] FOUT [' + NOODREM + ']');
});
controle('een blok is ondeelbaar: de elementen van een blok staan bij elkaar, het zijn er precies het genoemde aantal en ze dragen dezelfde klok en gezien; een blok dat geknipt is (vooraan, achteraan of in het midden), waarvan de klok per handeling gelezen is, of dat geen naam of aantal heeft, is een fout en geeft geen enkele hlc', () => {
  const el = (blok, aantal, meer) => Object.assign({ klok: NU, gezien: 5, blok, aantal }, meer), b = (rij) => klokFout(() => begrens(rij, 0, NU, 0).map((x) => x - NU));
  const heel = [el('a', 1), el('b', 3), el('b', 3), el('b', 3), el('c', 2, { klok: NU + 9 }), el('c', 2, { klok: NU + 9 })];
  return gelijk([b(heel), b(heel.slice(0, 5)), b(heel.slice(2)), b(heel.slice(0, 2).concat(heel.slice(3))), b([el('b', 3), el('b', 3), el('a', 1), el('b', 3)]), b([el('b', 2), el('b', 2, { klok: NU + 1 })]), b([el('b', 2), el('b', 2, { gezien: 6 })]),
    b([el('b', 2), el('b', 3)]), b([el('b', 2), el('c', 2)]), b([el('a', 1), el('a', 1)]), b([el('a', 1), el('', 1)]), b([el(undefined, 1)]), b([el(7, 1)]), b([el('a', 0)]), b([el('a', 1.5)]), b([el('a', '1')]), b([el('a', undefined)]), b([el('a', 2), null]), b([el('a', 1), el('b', 1), el('a', 1)]),
    b([el('a', 2), el('a', 2), el('a', 2), el('a', 2)])].join(' '),
  '[-3,-2,-1,0,8,9] ' + 'FOUT '.repeat(17) + '[-2,-1,0] FOUT');
});
/* Willekeurige wachtrijen: blokken van één tot vijf handelingen met dezelfde klok en dezelfde gezien, klokken die voor- en achterlopen en soms terugspringen. */
function genWachtend(r) {
  const uit = [], blokken = []; let klok = NU - r.tot(3 * DAG), gezien = r() < 0.3 ? 0 : NU - r.tot(4 * DAG);
  for (let n = 1 + r.tot(12); n > 0; n--) {
    klok += r() < 0.15 ? -r.tot(UUR) : r.tot(r() < 0.5 ? 50 : DAG); if (klok < 0) klok = 0;
    if (r() < 0.4) gezien += r.tot(r() < 0.2 ? 2 * DAG : 1000);
    const lang = 1 + r.tot(5); blokken.push([uit.length, lang]);
    for (let i = 0; i < lang; i++) uit.push({ klok, gezien, blok: 'b' + blokken.length, aantal: lang });
  }
  return { wachtend: uit, blokken, correctie: r() < 0.5 ? 0 : r.tot(4 * UUR) - 2 * UUR, tijd: NU + r.tot(DAG) - DAG / 2, laatsteEigen: r() < 0.5 ? 0 : NU - r.tot(2 * DAG) + r.tot(DAG) };
}
controle('begrenzen, de eigenschappen op willekeurige wachtrijen: strikt oplopend; hoger dan wat de handeling gezien had en dan de eigen laatste; nooit boven de grens of boven de eigen wens tenzij de ondergrens dat afdwingt; een blok met dezelfde klok en gezien blijft opeenvolgend; gelijk aan de onafhankelijke referentie', () => {
  let boven = 0, blokken = 0, geknipt = 0;
  for (let i = 0; i < 2000; i++) {
    const zaad = ZAAD * 1000 + 41000 + i, g = genWachtend(toeval(zaad)), n = begrens(g.wachtend, g.correctie, g.tijd, g.laatsteEigen), grens = g.tijd + 300000, f = (t) => 'ZAAD=' + zaad + ': ' + t;
    if (n.length !== g.wachtend.length) return f('de lengte verschilt');
    if (JSON.stringify(n) !== JSON.stringify(REF.begrens(g.wachtend, g.correctie, g.tijd, g.laatsteEigen))) return f('de referentie geeft iets anders');
    for (let j = 0; j < n.length; j++) {
      const vorige = j ? n[j - 1] : g.laatsteEigen, onder = Math.max(g.wachtend[j].gezien + 1, vorige + 1), wens = g.wachtend[j].klok + g.correctie;
      if (!Number.isSafeInteger(n[j]) || n[j] < onder) return f('plek ' + j + ' ligt onder de ondergrens');
      if (n[j] > Math.min(grens, wens) && n[j] !== onder) return f('plek ' + j + ' ligt boven de grens of de wens zonder dat de ondergrens dat afdwingt');
      if (n[j] > grens) boven++;
    }
    for (const [begin, lang] of g.blokken) for (let j = begin + 1; j < begin + lang; j++) { blokken++; if (n[j] !== n[j - 1] + 1) return f('het blok vanaf ' + begin + ' is niet opeenvolgend'); }
    /* Dezelfde wachtrij beschadigd: één element uit een blok geknipt, of één klok per handeling gelezen. Kern en referentie weigeren allebei. */
    const groot = g.blokken.filter((x) => x[1] > 1), r2 = toeval(zaad + 7);
    if (groot.length) {
      const [begin, lang] = r2.uit(groot), plek = begin + r2.tot(lang), kapot = r2() < 0.5 ? g.wachtend.filter((_, j) => j !== plek) : g.wachtend.map((x, j) => (j === plek ? Object.assign({}, x, { klok: x.klok + 1 }) : x));
      const weigert = (fn) => { try { fn(kapot, g.correctie, g.tijd, g.laatsteEigen); return false; } catch (e) { return true; } };
      if (!weigert(begrens) || !weigert(REF.begrens)) return f('een beschadigd blok wordt niet geweigerd'); geknipt++;
    }
  }
  return (boven >= 50 && blokken >= 2000 && geknipt >= 1000) || 'de generator raakt te weinig: ' + boven + ' keer boven de grens, ' + blokken + ' blokstappen, ' + geknipt + ' beschadigde blokken';
});
controle('een blok blijft aaneengesloten, van het maken tot na het begrenzen: de handelingen van één aanroep krijgen met dezelfde klok en gezien opeenvolgende voorlopige hlc\'s, en twee apparaten die zo elk een afronding sturen, winnen de vaste kop als geheel', () => {
  const st = actieMet({ herhaal: 'week', uitgesteld: '1', maanddag: '5' }), hs = af(st, 'abc', '2027-01-07', T1);
  let laatste = NU - 500; const voorlopig = hs.map(() => (laatste = hlcVoorlopig(NU, 0, NU - 1000, laatste)));
  const definitief = begrens(hs.map(() => ({ klok: NU + UUR, gezien: NU - 1000, blok: 'af', aantal: hs.length })).concat([{ klok: NU + UUR + 1, gezien: NU - 1000, blok: 'los', aantal: 1 }]), 0, NU, 0);
  const stap = (rij) => rij.slice(1).map((x, i) => x - rij[i]).join();
  return gelijk([hs.length, stap(voorlopig), stap(definitief), definitief[definitief.length - 1] - NU].join(' / '), [5, '1,1,1,1', '1,1,1,1,1', 300000].join(' / '));
});
function genBestand(r) {
  const k = r(), hs = gen(toeval(r.tot(1e9)), 12).concat(k < 0.12 ? [{ a: 'toekomst', id: 'abc', h: 500 + r.tot(500) }] : []), kop = { f: 1, rv: 1, p: r.uit([P1, P2, P3, 'omzet']), nr: 1 + r.tot(9), hs };
  if (r() < 0.25) kop[r.uit(['f', 'rv'])] = r.uit([2, 3, 2, 99, 0, '1', 1.5, undefined]);
  if (r() < 0.05) kop.p = r.uit(['AB', undefined, 7, '0bcdefgh']);
  if (r() < 0.03) kop.hs = r.uit([undefined, 'x', {}, null]);
  if (r() < 0.03) return r.uit([null, [kop], 'x', 5]);
  return kop;
}
controle('kern tegen de onafhankelijke referentie, een heel logbestand: op willekeurige bestanden dezelfde uitkomst (toepasbaar, reden, de plekken die niet oplopen) en dezelfde stand; de voorlopige hlc en gezien op willekeurige getallen', () => {
  const tel = { ja: 0, kop: 0, formaat: 0, regelversie: 0, 'onbekende actie': 0, nietOplopend: 0 };
  for (let i = 0; i < 600; i++) {
    const zaad = ZAAD * 1000 + 42000 + i, r = toeval(zaad), b = genBestand(r), a = logbestandLees(b), ref = REF.leesBestand(b);
    if (a.toepasbaar !== ref.toepasbaar || a.reden !== ref.reden || a.nietOplopend.join() !== ref.nietOplopend.join()) return 'ZAAD=' + zaad + ': kern ' + leesKort(b) + ', referentie ' + ref.toepasbaar + ':' + ref.reden + ':' + ref.nietOplopend.join();
    tel[a.toepasbaar ? 'ja' : a.reden]++; if (a.nietOplopend.length) tel.nietOplopend++;
    if (a.toepasbaar) { const st = standNieuw(); standBijwerken(st, rondeVan(st, a.hs)); if (kernStandTekst(R(st)) !== REF.standTekst(REF.stand(ref.geldig))) return 'ZAAD=' + zaad + ': de stand verschilt'; }
    else if (a.hs.length || ref.geldig.length) return 'ZAAD=' + zaad + ': een tegengehouden bestand geeft handelingen';
    const x = [r.tot(2 * NU), r.tot(4 * UUR) - 2 * UUR, r() < 0.2 ? NOODREM - r.tot(3) : r.tot(2 * NU), r() < 0.2 ? NOODREM - 2 + r.tot(4) : r.tot(2 * NU)], vl = (fn) => { try { return fn(...x); } catch (e) { return 'fout:' + e.soort + ':' + e.oorzaak; } };
    if (vl(hlcVoorlopig) !== vl(REF.hlcVoorlopig)) return 'ZAAD=' + zaad + ': de voorlopige hlc verschilt bij ' + x.join();
    if (a.toepasbaar && gezienNa(x[0] % 1000, a.hs) !== REF.gezienNa(x[0] % 1000, a.hs.map((h) => h.h))) return 'ZAAD=' + zaad + ': gezien verschilt';
  }
  if (process.env.METING) console.log('      meting 14: logbestanden tegen de referentie: ' + JSON.stringify(tel));
  return (tel.ja >= 150 && tel.kop >= 40 && tel.formaat >= 15 && tel.regelversie >= 15 && tel['onbekende actie'] >= 10 && tel.nietOplopend >= 50) || 'de generator raakt te weinig: ' + JSON.stringify(tel);
});
controle('prestatienorm 9: 100.000 wachtende handelingen begrenzen kost hooguit 50 ms en groeit recht evenredig mee (één keer heen en één keer terug)', () => {
  const maak = (n) => Array.from({ length: n }, (_, i) => ({ klok: NU + i * 7, gezien: NU - 1000 + (i % 50), blok: 'b' + i, aantal: 1 })), meet = (w) => { let beste = Infinity; for (let k = 0; k < 5; k++) { const t0 = process.hrtime.bigint(); LOS.begrens(w, 0, NU + 1e6, 0); beste = Math.min(beste, Number(process.hrtime.bigint() - t0) / 1e6); } return beste; };
  const klein = maak(10000), groot = maak(100000); meet(klein);
  const tk = meet(klein), tg = meet(groot);
  if (process.env.METING) console.log('      meting 15: begrenzen van 10.000 en 100.000 handelingen ' + tk.toFixed(2) + ' en ' + tg.toFixed(2) + ' ms');
  return process.env.MUTATIE ? true : (tg <= 50 && tg <= 30 * tk + 2) || tk.toFixed(2) + ' en ' + tg.toFixed(2) + ' ms';
});
/* ===== Na review 23: de kern afgerond (soorten fouten, grenzen één keer, volgorde in het blok, tellers op de boom) ===== */
const foutSoort = (f) => { try { f(); return 'geen fout'; } catch (e) { return /^synckern: /.test(e.message) ? String(e.soort) : 'andere fout: ' + e.message; } };
/* De code van het blok zonder commentaar en zonder de inhoud van teksten en patronen: voor controles op de tekst. */
const blokCode = blokTekst[2].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
controle('een fout van de kern draagt zijn soort (review 23, B5): boven de noodrem bij de voorlopige hlc en bij begrenzen is `noodrem`, een onmogelijke tijd van OneDrive is `tijd`, verkeerd gebruik is `gebruik`; de soorten zijn precies die drie', () => {
  const st = LOS.standNieuw(), wacht = los([{ klok: NU, gezien: 0 }]);
  return gelijk([foutSoort(() => LOS.hlcVoorlopig(NOODREM, 1, 0, 0)), foutSoort(() => LOS.begrens(los([{ klok: NU, gezien: NOODREM }]), 0, NU, 0)),
    foutSoort(() => LOS.begrens(wacht, 0, 5, 0)), foutSoort(() => LOS.begrens(wacht, 0, NOODREM + 1, 0)),
    foutSoort(() => LOS.hlcVoorlopig('x', 0, 0, 0)), foutSoort(() => LOS.begrens('x', 0, NU, 0)), foutSoort(() => LOS.boomKinderen({}, '')), foutSoort(() => LOS.herhaalTerug(st, null, 'abc', {})),
    foutSoort(() => LOS.standBijwerken(st, {})), foutSoort(() => LOS.hlcVoorlopig(NU, 0, 0, 0)), K.uit.SYNC_FOUTSOORTEN.join()].join(' '),
  'noodrem noodrem tijd tijd gebruik gebruik gebruik gebruik gebruik geen fout noodrem,tijd,gebruik');
});
controle('de lijst van fouten ligt vast (review 23, B5): elke aanroep van syncFout noemt een soort uit de lijst als vaste tekst; drie keer `noodrem`, één keer `tijd`, 56 keer `gebruik`; buiten syncFout gooit de kern alleen een fout door die hij ving', () => {
  const alle = blokCode.match(/syncFout\(/g).length - 1, metSoort = blokCode.match(/syncFout\('(noodrem|tijd|gebruik)', /g) || [], tel = { noodrem: 0, tijd: 0, gebruik: 0 };
  for (const m of metSoort) tel[/'(\w+)'/.exec(m)[1]]++;
  return gelijk([alle, metSoort.length, tel.noodrem, tel.tijd, tel.gebruik, (blokCode.match(/\bthrow\b/g) || []).length, (blokCode.match(/\bthrow e;/g) || []).length].join(), [60, 60, 3, 1, 56, 2, 1].join());
});
controle('verkeerd gebruik van de stand is een fout van de kern, geen fout van de motor (review 23, K3): een stand van iets wat geen rij records is, een ronde of een wachtlaag zonder rij handelingen', () => {
  const st = LOS.standNieuw();
  return gelijk([foutSoort(() => LOS.standNieuw(5)), foutSoort(() => LOS.standNieuw(true)), foutSoort(() => LOS.rondeVan(st, null)), foutSoort(() => LOS.rondeVan(st, 'abc')), foutSoort(() => LOS.wachtlaagVan(st)),
    foutSoort(() => LOS.wachtlaagErbij(st, LOS.wachtlaagVan(st, []), {})), foutSoort(() => LOS.standNieuw(null)), foutSoort(() => LOS.standNieuw(new Map())), foutSoort(() => LOS.rondeVan(st, []))].join(' '),
  'gebruik gebruik gebruik gebruik gebruik gebruik geen fout geen fout geen fout');
});
controle('een nieuw leest elke waarde één keer (review 23, K1): wat nagekeken is, is wat in de handeling staat, ook als de bron de tweede keer iets anders zou geven', () => {
  let gelezen = 0; const v = {};
  Object.defineProperty(v, 'prio', { enumerable: true, get() { gelezen++; return gelezen === 1 ? 'hoog' : { geen: 'tekst' }; } });
  const r = LOS.handelingLees({ a: 'nieuw', id: 'abc', s: 'item', v, h: 5 }, P1);
  return gelijk([gelezen, typeof r.h.v.prio, r.h.v.prio].join(), '1,string,hoog');
});
controle('elke uitkomst van herhalen is bevroren, ook de lege (review 23, K5): afronden geeft een bevroren { handelingen, keer } met een bevroren rij, terugtikken en herhalen uit een bevroren rij; terugtikken vraagt vier dingen, geen teller voor de tests (K9); de handelingen in de rij zijn los: de app zet er de sleutel op', () => {
  const st = standVan([nieuw('lsa', 'lijst', {}, 1), nieuw('abc', 'item', { lijst: 'lsa', datum: '2027-01-07', herhaal: 'week' }, 2), nieuw('abd', 'item', { lijst: 'lsa' }, 3), nieuw('abe', 'item', { lijst: 'lsa', klaar: T1 }, 4),
    nieuw('abc.2026-12-31', 'item', { lijst: 'lsa', klaar: T1, van: 'abc', datum: '2026-12-31' }, 5), zet('abc', 'klaar', T1, 6)]);
  const af = herhaalAfronden(st, null, 'abc', { datum: '2027-01-07', volgende: '2027-01-14', klaar: T2, volg: false }), niets = herhaalAfronden(st, null, 'nix', { datum: '', volgende: '', klaar: T2, volg: false });
  const rijen = [herhaalTerug(st, null, 'abe', { weg: T2 }), herhaalTerug(st, null, 'abd', { weg: T2 }), herhaalTerug(st, null, 'abc.2026-12-31', { weg: T2 }), herhaalUit(st, null, 'abc'), herhaalUit(st, null, 'abd')];
  return gelijk([Object.isFrozen(af), Object.isFrozen(af.handelingen), af.handelingen.length > 2, Object.isFrozen(niets), Object.isFrozen(niets.handelingen), niets.handelingen.length,
    rijen.map((r) => (Array.isArray(r) && Object.isFrozen(r) ? r.length : 'los')).join(), herhaalTerug.length, Object.isFrozen(af.handelingen[0]) || Object.isFrozen(rijen[0][0])].join(' '), 'true true true true true 0 1,0,3,2,0 4 false');
});
controle('de grenzen staan één keer in het blok (review 23, K8, K10): geen patroon herhaalt het getal van SYNC_MAX_PLEK, SYNC_MAX_VAKJES, SYNC_MAX_DIEP of SYNC_MAX_LINKS; er is één lege bevroren rij; en de grenzen zelf zijn onveranderd', () => {
  const dubbel = ['{0,3}', '{0,2}', '{0,8}', '<= 44', 'd.length <= 4', 'SYNC_MAX_ID + 7', 'SYNC_GEEN_VOORT'].filter((x) => blokTekst[2].indexOf(x) !== -1), leeg = (blokTekst[2].match(/Object\.freeze\(\[\]\)/g) || []).length;
  const LANG23 = 'abcdefghijkl.2026-12-19.2026-12-20.2026-12-21', lv = (n) => Array.from({ length: n }, (x, i) => 'lk' + (10 + i)).join(' '), vg = (n) => veldnaamGeldig('vink.0123abcd.' + n), wg = (veld, w) => waardeGeldig(veld, w);
  return gelijk([dubbel.join(), leeg, vg(999), vg(1000), vg('01'), vg(0), vg('1e2'), vg('999 '), idGeldig('abc.2026.2027.2028'), idGeldig('abc.2026.2027.2028.2029'), wg('volgorde', 'cxa 9999'), wg('volgorde', 'cxa 10000'), wg('volgorde', 'cxa 01'),
    wg('volgorde', '00' + LANG23 + ' 9999'), wg('volgorde', '00' + LANG23 + 'x 1'), wg('linkvolgorde', lv(9)), wg('linkvolgorde', lv(10)), wg('linkvolgorde', lv(1) + ' '), wg('linkvolgorde', '')].join(' '),
  ' 1 true false false false false false true false true false false true false true false false true');
});
controle('de volgorde in het blok (review 23, K7): een vaste waarde of een merkteken van het blok staat er vóór de eerste regel die hem noemt, en syncFout vóór zijn eerste aanroep: het blok hangt niet af van wie het eerst wordt aangeroepen', () => {
  const fout = [];
  const eerst = (naam, maakt) => { const m = new RegExp('\\b' + naam + '\\b').exec(blokCode), d = blokCode.indexOf(maakt); if (d === -1 || m.index < d - 1 || m.index > d + maakt.length) fout.push(naam); };
  for (const regel of blokCode.split('\n')) {
    if (!/^const /.test(regel)) continue;
    for (const m of regel.matchAll(/(?:^const |, )([A-Za-z_$][\w$]*) = /g)) eerst(m[1], regel.slice(0, m.index + m[0].length - 3));
  }
  eerst('syncFout', 'function syncFout');
  return gelijk(fout.join(), '');
});
controle('de boom plaatst bij een tik alleen wat verandert (review 23, K11): een tik erbij in een wachtlaag van 200 records plaatst alleen het geraakte record opnieuw; een ronde over 200 records plaatst elk één keer', () => {
  const TK = kernMetTellers(['boomIn']), ruw = [nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa' }, 2), nieuw('lsa', 'lijst', { map: 'mpa' }, 3)], idv = (i) => 'it' + i.toString(36).padStart(3, '0');
  for (let i = 0; i < 300; i++) ruw.push(nieuw(idv(i), 'item', { lijst: 'lsa' }, 10 + i));
  const st = TK.standVan(ruw, P2), boom = TK.boomVan(st), wacht = [], ronde = [];
  for (let i = 0; i < 200; i++) { wacht.push(zet(idv(i), 'prio', 'hoog', 1000 + i)); ronde.push(zet(idv(i), 'prio', 'hoog', 3000 + i)); }
  const laagA = TK.wachtlaagVan(st, TK.gelezen(wacht)); TK.boomKinderen(boom, 'lsa', laagA);
  const laagB = TK.wachtlaagErbij(st, laagA, TK.gelezen([zet(idv(5), 'prio', 'laag', 2000)]));
  let voor = TK.tel.boomIn; const k = TK.boomKinderen(boom, 'lsa', laagB), tik = TK.tel.boomIn - voor;
  TK.boomKinderen(boom, 'lsa'); voor = TK.tel.boomIn;
  TK.standBijwerken(st, TK.rondeVan(st, TK.gelezen(ronde, P2))); TK.boomKinderen(boom, 'lsa');
  return gelijk([k.overige.length, tik <= 2, TK.tel.boomIn - voor].join(), '300,true,200');
});
controle('de index van de boom groeit niet mee met het aantal verhuizingen (review 23, K11): na 2.000 keer verhuizen naar steeds een andere, onbekende lijst staat er per record nog één verwijzing', () => {
  const st = standVan([nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa' }, 2), nieuw('lsa', 'lijst', { map: 'mpa' }, 3), nieuw('ita', 'item', { lijst: 'lsa' }, 4), nieuw('itb', 'item', { lijst: 'lsa' }, 5)]), boom = boomVan(st);
  boomKinderen(boom, 'lsa');
  for (let i = 0; i < 2000; i++) naRonde(st, [zet('ita', 'lijst', 'weg' + i.toString(36), 5000 + i)]);
  return gelijk([boomKinderen(boom, 'lsa').overige.join(), boomPlaats(boom, 'ita'), peek(boom).wijst.size <= 5, peek(boom).doel.size].join(' '), 'itb 00000 true 4');
});
controle('prestatienorm 10, een grote wachtlaag (review 23, K14): met 2.000 wachtende wijzigingen kost een tik erbij met de kinderen van de lijst erna hooguit 15 ms (de beste van tien), en de boom plaatst daarbij hooguit twee records', () => {
  const TK = kernMetTellers(['boomIn']), ruw = [nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa' }, 2), nieuw('lsa', 'lijst', { map: 'mpa' }, 3)], idv = (i) => 'it' + i.toString(36).padStart(3, '0'), wacht = [];
  for (let i = 0; i < 5000; i++) ruw.push(nieuw(idv(i), 'item', { lijst: 'lsa' }, 10 + i));
  for (let i = 0; i < 2000; i++) wacht.push(zet(idv(i), 'prio', 'hoog', 10000 + i));
  const st = TK.standVan(ruw, P2), boom = TK.boomVan(st); let laag = TK.wachtlaagVan(st, TK.gelezen(wacht)), snelst = Infinity, meest = 0, n = 0;
  TK.boomKinderen(boom, 'lsa', laag);
  for (let keer = 0; keer < 10; keer++) {
    const h = TK.gelezen([zet(idv(3000 + keer), 'prio', 'laag', 20000 + keer)]), voor = TK.tel.boomIn, t0 = process.hrtime.bigint();
    laag = TK.wachtlaagErbij(st, laag, h); n = TK.boomKinderen(boom, 'lsa', laag).overige.length;
    snelst = Math.min(snelst, Number(process.hrtime.bigint() - t0) / 1e6); meest = Math.max(meest, TK.tel.boomIn - voor);
  }
  if (process.env.METING) console.log('      meting 14: een tik bij 2.000 wachtende wijzigingen ' + snelst.toFixed(2) + ' ms');
  if (n !== 5000 || meest > 2) return 'kinderen ' + n + ', hooguit geplaatst ' + meest;
  return process.env.MUTATIE ? true : snelst <= 15 || snelst.toFixed(2) + ' ms';
});
/* ===== Na review 24: wat geen item is geeft niets, de tijd van OneDrive, welke fout voorgaat, de oorzaak van de noodrem, de afgesloten ruimte ===== */
const foutKort = (f) => { try { f(); return 'geen fout'; } catch (e) { return /^synckern: /.test(e.message) ? e.soort + (e.oorzaak === undefined ? '' : ':' + e.oorzaak) : 'andere fout: ' + e.message; } };
controle('een wachtende wijziging op iets wat intussen geen item meer is, geeft niets (besluit 24-1): een ouder bestand van een ander apparaat maakt van het id een lijst; afronden, terugtikken en herhalen uit geven daarna niets en geen fout, ook door de wachtlaag; een fout in de invoer blijft een fout', () => {
  const st = standVan([nieuw('lsa', 'lijst', {}, 1), nieuw('abc', 'item', { lijst: 'lsa', datum: '2027-01-07', herhaal: 'week' }, 100), nieuw('abe', 'item', { lijst: 'lsa', klaar: T1 }, 101)]);
  const inv = { datum: '2027-01-07', volgende: '2027-01-14', klaar: T2, volg: false }, voor = herhaalAfronden(st, null, 'abc', inv).handelingen.length + herhaalTerug(st, null, 'abe', { weg: T2 }).length + herhaalUit(st, null, 'abc').length;
  naRonde(st, gelezen([nieuw('abc', 'lijst', {}, 50), nieuw('abe', 'map', {}, 51)], P2));
  const laag = wachtlaagVan(st, gelezen([zet('abc', 'prio', 'hoog', 900)])), af = herhaalAfronden(st, null, 'abc', inv), afL = herhaalAfronden(st, laag, 'abc', inv);
  return gelijk([voor > 5, veldWaarde(recordVan(st, null, 'abc'), 'soort'), af.handelingen.length, af.keer, Object.isFrozen(af), afL.handelingen.length, herhaalTerug(st, null, 'abe', { weg: T2 }).length, herhaalUit(st, null, 'abc').length, herhaalUit(st, laag, 'abc').length,
    keerAlGedaan(st, null, 'abc'), foutKort(() => herhaalAfronden(st, null, 'abc', Object.assign({}, inv, { klaar: 'x' }))), foutKort(() => herhaalTerug(st, null, 'abe', {}))].join(' '), 'true lijst 0  true 0 0 0 0 false gebruik gebruik');
});
controle('de tijd van OneDrive die geen bruikbaar getal is, is `tijd` en geen fout in de code (besluit 24-2): niets, een tekst, geen getal, oneindig, een gebroken of negatief getal, te vroeg, te laat; ook bij een lege rij', () => {
  const wacht = los([{ klok: NU, gezien: 0 }]), t = (tijd, rij) => foutKort(() => LOS.begrens(rij || wacht, 0, tijd, 0));
  return gelijk([t(undefined), t(null), t('1797673456789'), t(NaN), t(Infinity), t(NU + 0.5), t(-1), t(0), t(1767225599999), t(NOODREM + 1), t(2 ** 53), t(NaN, []), t(5, []), t(1767225600000), t(NOODREM, [])].join(' '),
    'tijd tijd tijd tijd tijd tijd tijd tijd tijd tijd tijd tijd tijd geen fout geen fout');
});
controle('welke fout voorgaat (besluit 24-3): bij begrenzen eerst verkeerd gebruik (geen rij, een correctie of eigen laatste die niet klopt, een element of blok dat niet klopt), dan de tijd, dan de noodrem: een fout in de code gaat nooit schuil achter "wacht even"', () => {
  const wacht = los([{ klok: NU, gezien: 0 }]), geknipt = [{ klok: NU, gezien: 0, blok: 'a', aantal: 2 }], vol = los([{ klok: NU, gezien: NOODREM }]), b = (...a) => foutKort(() => LOS.begrens(...a));
  return gelijk([b('x', 0, NaN, 0), b(wacht, 'x', NaN, 0), b(wacht, 0, NaN, -1), b(geknipt, 0, NaN, 0), b([null], 0, 5, 0), b(los([{ klok: 'x', gezien: 0 }]), 0, 5, 0), b(geknipt, 0, NU, NOODREM), b(vol, 0, NaN, 0), b(wacht, 0, 5, NOODREM), b(vol, 0, NU, 0)].join(' '),
    'gebruik gebruik gebruik gebruik gebruik gebruik gebruik tijd tijd noodrem:gezien');
});
controle('de noodrem zegt waardoor (besluit 24-3): de eigen vorige hlc, wat al gezien is, of anders de klok; bij begrenzen telt wat de eigen vorige en wat gezien is samen als ondergrens opleggen; andere fouten hebben geen oorzaak', () => {
  const v = (...a) => foutKort(() => LOS.hlcVoorlopig(...a)), b = (rij, tijd, eigen) => foutKort(() => LOS.begrens(los(rij), 0, tijd, eigen)), el = (gezien, klok) => ({ klok: klok === undefined ? NU : klok, gezien });
  return gelijk([v(NOODREM + 1, 0, 0, 0), v(NOODREM, 1, 5, 6), v(NU, 0, NOODREM, 0), v(NU, 0, 0, NOODREM), v(NU, 0, NOODREM, NOODREM), v(NOODREM + 1, 0, NOODREM, 0), v(NU, 0, NOODREM - 1, NOODREM - 1),
    b([el(NOODREM)], NU, 0), b([el(0), el(NOODREM - 1), el(0)], NU, 0), b([el(0)], NU, NOODREM), b([el(0), el(0)], NU, NOODREM - 1), b([el(NOODREM), el(0)], NU, NOODREM), b([el(0), el(0)], NU, NOODREM - 2),
    b([el(0, NOODREM + UUR), el(0, NOODREM + UUR)], NOODREM, 0), b([el(0, NOODREM + UUR)], NOODREM - 300000, 0), b([el(0, NOODREM + UUR)], NOODREM - 299999, 0), K.uit.SYNC_NOODREM_OORZAKEN.join()].join(' '),
  'noodrem:klok noodrem:klok noodrem:gezien noodrem:eigen noodrem:eigen noodrem:gezien geen fout noodrem:gezien noodrem:gezien noodrem:eigen noodrem:eigen noodrem:eigen geen fout noodrem:klok geen fout noodrem:klok klok,gezien,eigen');
});
controle('de klok van het toestel mag onder nul staan (review 24): bij de voorlopige hlc en bij een wachtend element is dat geen fout; de ondergrenzen winnen; gezien, de eigen vorige en een klok die geen geheel getal is blijven een fout van de aanroeper', () => {
  const b = (rij, eigen) => klokFout(() => LOS.begrens(los(rij), 0, NU, eigen));
  return gelijk([klokFout(() => LOS.hlcVoorlopig(-5000, 0, 7, 3)), klokFout(() => LOS.hlcVoorlopig(-5000, 100, 0, 0)), b([{ klok: -1, gezien: 4 }, { klok: -9, gezien: 0 }], 2), foutKort(() => LOS.hlcVoorlopig(-1.5, 0, 0, 0)),
    foutKort(() => LOS.hlcVoorlopig(NU, 0, -1, 0)), foutKort(() => LOS.hlcVoorlopig(NU, 0, 0, -1)), foutKort(() => LOS.begrens(los([{ klok: NU, gezien: -1 }]), 0, NU, 0)), foutKort(() => LOS.begrens(los([{ klok: -(2 ** 53), gezien: 0 }]), 0, NU, 0))].join(' '),
    '8 1 [5,6] gebruik gebruik gebruik gebruik gebruik');
});
controle('begrenzen eindigt altijd (review 24): een blok dat geen plek opschuift kan de lus niet laten hangen; met een kern waarin een aantal van nul niet meer geweigerd wordt, komt er binnen de tijd een uitkomst of een fout', () => {
  const kapot = new Function("'use strict';" + blokTekst[2].replace(' && aantal >= 1;', ';') + '; return { begrens };')(), t0 = Date.now();
  const uit = klokFout(() => kapot.begrens([{ klok: NU, gezien: 0, blok: 'a', aantal: 0 }, { klok: NU, gezien: 0, blok: 'b', aantal: 1 }], 0, NU, 0));
  return blokTekst[2].indexOf(' && aantal >= 1;') === -1 ? 'de regel die het aantal nakijkt is niet gevonden' : gelijk([uit !== '', Date.now() - t0 < 2000, klokFout(() => LOS.begrens([{ klok: NU, gezien: 0, blok: 'a', aantal: 0 }], 0, NU, 0))].join(), 'true,true,FOUT');
});
controle('een stand begint leeg of met records van de kern, en een ronde vraagt een echte rij (review 24): een tekst, een rij, een Set, een gewoon object, een Map met iets wat geen record is of met een record onder een ander id zijn verkeerd gebruik; een Set van handelingen ook', () => {
  const st = LOS.standNieuw(), echt = R(LK.standVan([nieuw('abc', 'item', {}, 5)])), h = LK.gelezen([zet('abc', 'prio', 'hoog', 9)]);
  const s = (x) => foutSoort(() => LOS.standNieuw(x)), kopie = LOS.standNieuw(echt);
  return gelijk([s('abc'), s(['abc']), s([['abc', echt.get('abc')]]), s(new Set()), s({}), s(0), s(false), s(new Map([['abc', 5]])), s(new Map([['abc', {}]])), s(new Map([['abd', echt.get('abc')]])), s(echt), s(undefined),
    foutSoort(() => LOS.rondeVan(st, new Set(h))), foutSoort(() => LOS.wachtlaagVan(st, new Set(h))), foutSoort(() => LOS.wachtlaagErbij(st, LOS.wachtlaagVan(st, []), new Set(h))), foutSoort(() => LOS.rondeVan(st, h)),
    R(kopie) !== echt, R(kopie).get('abc') === echt.get('abc')].join(' '),
  'gebruik gebruik gebruik gebruik gebruik gebruik gebruik gebruik gebruik gebruik geen fout geen fout gebruik gebruik gebruik geen fout true true');
});
controle('de kern is één afgesloten ruimte (besluit 24-5): het blok geeft één bevroren `Synckern` met precies de namen onder "Geeft"; geen naam van de kern staat daarbuiten; een functie of waarde met dezelfde naam buiten het blok, ervoor of erna gemaakt, verandert niets aan wat de kern doet', () => {
  const ruimte = vm.createContext({});
  vm.runInContext("'use strict'; var isItem = function () { return true; }, SYNC_LEEG = 5; function syncFout() { return 0; }", ruimte);
  vm.runInContext("'use strict';" + blokHeel, ruimte);
  vm.runInContext("function handelingLees() { throw new Error('van buiten'); } var veldWaarde = 7, keerTelt = null; STANDEN = null; inhoud = null; this.isLevend = function () { return false; };", ruimte);
  const proef = vm.runInContext(`(function () { const S = Synckern, st = S.standNieuw(), lees = (x) => S.handelingLees(x, 'aaaaaaa1').h;
    S.standBijwerken(st, S.rondeVan(st, [lees({ a: 'nieuw', id: 'lsa', s: 'lijst', v: {}, h: 1 }), lees({ a: 'nieuw', id: 'abc', s: 'item', v: { lijst: 'lsa', prio: 'hoog', herhaal: 'week', datum: '2027-01-07' }, h: 2 })]));
    let fout = ''; try { S.standNieuw(5); } catch (e) { fout = e.soort; }
    return [S.veldWaarde(S.recordVan(st, null, 'abc'), 'prio'), S.herhaalt(S.recordVan(st, null, 'abc')), S.herhaalUit(st, null, 'abc').length, S.herhaalUit(st, null, 'lsa').length, S.boomKinderen(S.boomVan(st), 'lsa').overige.join(), fout, Object.isFrozen(S), Object.keys(S).sort().join()].join(' '); })()`, ruimte);
  const lek = vm.runInContext("['GELEZEN', 'SYNC_HLC_MAX', 'speelIn', 'begrens', 'boomIn', 'herhaalUitkomst', 'standNieuw'].filter(function (n) { try { return eval('typeof ' + n) !== 'undefined'; } catch (e) { return true; } }).join()", ruimte);
  return gelijk(proef + ' | ' + lek, 'hoog true 2 0 abc gebruik true ' + GEEFT.slice().sort().join() + ' | ');
});
controle('de boom vraagt niets opnieuw als er niets veranderd is, en terugtikken stopt met zoeken bij de eerste latere keer (review 24, k6): een tweede vraag door dezelfde wachtlaag van 200 records werkt geen enkel record bij; met een latere keer vooraan wordt maar één keer gevraagd of een record telt', () => {
  const TK = kernMetTellers(['boomBij', 'keerTelt']), idv = (i) => 'it' + i.toString(36).padStart(3, '0'), ruw = [nieuw('lsa', 'lijst', {}, 1)], wacht = [];
  ruw.push(nieuw('abc', 'item', { lijst: 'lsa', datum: '2030', herhaal: 'jaar', klaar: T1 }, 2), nieuw('abc.2029', 'item', { lijst: 'lsa', datum: '2029', klaar: T3, van: 'abc' }, 3));
  for (let i = 0; i < 300; i++) ruw.push(nieuw(idv(i), 'item', { lijst: 'lsa' }, 10 + i), nieuw('abc.' + (1000 + i), 'item', { lijst: 'lsa', datum: String(1000 + i), klaar: T1, van: 'abc' }, 500 + i));
  for (let i = 0; i < 200; i++) wacht.push(zet(idv(i), 'prio', 'hoog', 5000 + i));
  ruw.push(zet('abc.2029', 'klaar', T3, 9000)); // de latere keer staat vooraan in de stand
  const st = TK.standVan(ruw), boom = TK.boomVan(st), laag = TK.wachtlaagVan(st, TK.gelezen(wacht));
  TK.boomKinderen(boom, 'lsa', laag); const voor = TK.tel.boomBij; TK.boomKinderen(boom, 'lsa', laag); TK.boomPlaats(boom, idv(3), laag); const tweede = TK.tel.boomBij - voor;
  const voorT = TK.tel.keerTelt, uit = hkort(TK.herhaalTerug(st, null, 'abc.1005', { weg: T2 }));
  return gelijk([tweede, TK.tel.keerTelt - voorT, uit].join(' '), '0 1 abc.1005:klaar= | abc.1005:van=');
});
controle('kern tegen de onafhankelijke referentie, de fouten van de klok (review 24): op willekeurige en vijandige invoer geven begrenzen en de voorlopige hlc dezelfde uitkomst of een fout van dezelfde soort met dezelfde oorzaak; elke soort en elke oorzaak komt voor', () => {
  const tel = {}, kort = (fn, a) => { try { return JSON.stringify(fn(...a)); } catch (e) { return /^synckern: /.test(e.message) ? e.soort + ':' + e.oorzaak : 'andere fout: ' + e.message; } };
  for (let i = 0; i < 4000; i++) {
    const zaad = ZAAD * 1000 + 47000 + i, r = toeval(zaad), getal = () => { const x = r(); return x < 0.5 ? NU + r.tot(DAG) - DAG / 2 : x < 0.7 ? NOODREM - 3 + r.tot(6) : x < 0.8 ? r.tot(50) : x < 0.86 ? -r.tot(5000) : r.uit([NaN, undefined, null, '5', 1.5, Infinity, 2 ** 53, 0]); };
    const net = () => (r() < 0.9 ? NU + r.tot(DAG) - DAG / 2 : getal()), rij = []; let n = 0;
    for (let b = r.tot(4); b > 0; b--) { const lang = 1 + r.tot(3), klok = r() < 0.85 ? net() : getal(), gezien = r() < 0.6 ? r.tot(50) : r() < 0.8 ? net() : getal(); n++; for (let j = 0; j < lang; j++) rij.push({ klok, gezien, blok: 'b' + n, aantal: lang }); }
    if (rij.length > 1 && r() < 0.08) rij.splice(r.tot(rij.length), 1);
    const a = [r() < 0.03 ? 'x' : rij, r() < 0.9 ? r.tot(2 * UUR) - UUR : getal(), r() < 0.75 ? net() : getal(), r() < 0.6 ? r.tot(50) : getal()], k = kort(begrens, a), ref = kort(REF.begrens, a);
    if (k !== ref) return 'ZAAD=' + zaad + ': begrenzen: kern ' + k + ', referentie ' + ref;
    const v = [getal(), r() < 0.8 ? r.tot(UUR) : getal(), r() < 0.5 ? r.tot(50) : getal(), r() < 0.5 ? r.tot(50) : getal()], kv = kort(hlcVoorlopig, v), rv = kort(REF.hlcVoorlopig, v);
    if (kv !== rv) return 'ZAAD=' + zaad + ': de voorlopige hlc: kern ' + kv + ', referentie ' + rv + ' bij ' + v.join();
    for (const u of [k, kv]) { const s = u[0] === '[' || /^\d/.test(u) ? 'goed' : u; tel[s] = (tel[s] || 0) + 1; }
  }
  if (process.env.METING) console.log('      meting 16: fouten van de klok tegen de referentie: ' + JSON.stringify(tel));
  const mist = ['goed', 'gebruik:undefined', 'tijd:undefined', 'noodrem:klok', 'noodrem:gezien', 'noodrem:eigen'].filter((x) => !(tel[x] >= 20));
  return mist.length ? 'te weinig gezien van: ' + mist.join() + ' ' + JSON.stringify(tel) : Object.keys(tel).length === 6 || 'onverwachte uitkomst: ' + JSON.stringify(tel);
});
/* ===== Opslag deel 1 (regeltabel AE): de vorm van een record, de maakfunctie, de tekst van een stuk en de stukken ===== */
const jsonKopie = (x) => JSON.parse(JSON.stringify(x));
const maak = (ruw) => { let u; try { u = recordMaak(ruw); } catch (e) { return 'GOOIT ' + e.message; } return u.reden || (u.record ? 'goed' : 'geen record'); };
controle('de vorm van een record ligt vast (AE1): id, v, en alleen als ze er zijn t en k; elk veld met zijn eigen sleutel; veldnamen oplopend; een tekstveld met zijn teksten van hoog naar laag en de genoemde sleutels; een onvolledig record heeft een lege v', () => {
  const st = standVan([nieuw('abc', 'item', { prio: 'hoog', lijst: 'lsa', constructor: 'x', naam: 'Eerst' }, 5), tz('abc', 'naam', 'Later', 9, [sk(5)]), tz('abc', 'naam', 'Ernaast', 7, [], P2), vk('abc', [['0123abcd', 2, 1], ['0123abcd', 1, 0]], 8),
    noem('abd', 'notitie', [sk(3)], 6), nieuw('lsa', 'lijst', {}, 4, P2)]);
  return gelijk(['abc', 'abd', 'lsa'].map((id) => JSON.stringify(recordSchrijf(R(st).get(id)))).join('\n'),
    '{"id":"abc","v":{"constructor":["x",5,"' + P1 + '"],"lijst":["lsa",5,"' + P1 + '"],"prio":["hoog",5,"' + P1 + '"],"soort":["item",5,"' + P1 + '"]},"t":{"naam":{"o":[["Later",9,"' + P1 + '"],["Ernaast",7,"' + P2 + '"]],"g":["5.' + P1 + '"]}},"k":{"vink.0123abcd.1":["",8,"' + P1 + '"],"vink.0123abcd.2":["1",8,"' + P1 + '"]}}\n' +
    '{"id":"abd","v":{},"t":{"notitie":{"o":[],"g":["3.' + P1 + '"]}}}\n{"id":"lsa","v":{"soort":["lijst",4,"' + P2 + '"]}}');
});
controle('heen en terug (AE7) op 300 willekeurige standen: de maakfunctie neemt elke geschreven vorm aan; het gemaakte record geeft dezelfde vorm en dezelfde stand; verder werken op de gemaakte records geeft dezelfde uitkomst als op de oude; elke soort record komt voor', () => {
  const tel = { records: 0, tekst: 0, genoemd: 0, vink: 0, onvolledig: 0, versies: 0 };
  for (let i = 0; i < 300; i++) {
    const zaad = ZAAD * 1000 + 51000 + i, r = toeval(zaad), oud = pas(new Map(), handelingenLees(gen(r, 60), P1).hs), nieuwM = new Map(), meer = handelingenLees(gen(r, 25), P2).hs;
    for (const [id, rec] of oud) {
      const vorm = recordSchrijf(rec), u = recordMaak(jsonKopie(vorm));
      if (u.reden || !u.record) return 'ZAAD=' + zaad + ': ' + id + ' wordt geweigerd: ' + u.reden + ' ' + JSON.stringify(vorm);
      if (JSON.stringify(recordSchrijf(u.record)) !== JSON.stringify(vorm) || u.record === rec) return 'ZAAD=' + zaad + ': ' + id + ' komt anders terug';
      nieuwM.set(id, u.record); tel.records++;
      if (vorm.t) { tel.tekst++; for (const v of Object.keys(vorm.t)) { if (vorm.t[v].g.length) tel.genoemd++; if (vorm.t[v].o.length > 1) tel.versies++; } }
      if (vorm.k) tel.vink++; if (!vorm.v.soort) tel.onvolledig++;
    }
    if (tekst(nieuwM) !== tekst(oud)) return 'ZAAD=' + zaad + ': de stand verschilt na heen en terug';
    if (tekst(pas(nieuwM, meer)) !== tekst(pas(oud, meer))) return 'ZAAD=' + zaad + ': verder werken geeft iets anders';
  }
  if (process.env.METING) console.log('      meting 17: heen en terug: ' + JSON.stringify(tel));
  return (tel.records > 1500 && tel.tekst > 500 && tel.genoemd > 100 && tel.vink > 150 && tel.onvolledig > 50 && tel.versies > 100) || 'te weinig gezien: ' + JSON.stringify(tel);
});
controle('de maakfunctie kijkt alles na en geeft de eerste reden (AE3): vorm, id, veld, waarde, volgorde, tekst, leeg, in die volgorde van nakijken; hij geeft nooit een fout, wat hij ook krijgt', () => {
  const goed = () => ({ id: 'abc', v: { prio: ['hoog', 5, P1], soort: ['item', 5, P1] }, t: { naam: { o: [['B', 9, P1], ['A', 7, P2]], g: ['5.' + P1] } }, k: { 'vink.0123abcd.1': ['1', 8, P1] } });
  const m = (wijzig) => { const x = goed(); const y = wijzig(x); return maak(y === undefined ? x : y); }, geerfd = Object.create({ id: 'abc', v: { soort: ['item', 5, P1] } });
  const uit = [
    m(() => null), m(() => undefined && 0), m(() => 5), m(() => 'x'), m(() => []), m(() => [goed()]), maak(undefined), maak(geerfd), m((x) => { x.extra = 1; }), m((x) => { delete x.v; }), m((x) => { x.v = []; }), m((x) => { x.v = 'x'; }),
    m((x) => { x.t = {}; }), m((x) => { x.k = {}; }), m((x) => { x.t = null; }), m((x) => { x.k = [1]; }), m((x) => { x.k = undefined; }), m((x) => { Object.defineProperty(x, 'v', { enumerable: true, get() { throw new Error('stuk'); } }); }), m(() => new Proxy({}, { ownKeys() { throw new Error('stuk'); } })), maak(JSON.parse('{"id":"abc","v":{"soort":["item",5,"' + P1 + '"]},"__proto__":{"a":1}}')),
    m((x) => { x.id = 'AB'; }), m((x) => { delete x.id; }), m((x) => { x.id = 7; }), m((x) => { x.id = '0abc'; }),
    m((x) => { x.v = { 'niet goed': ['x', 5, P1] }; }), m((x) => { x.v.naam = ['x', 5, P1]; }), m((x) => { x.v['vink.0123abcd.1'] = ['1', 5, P1]; }), m((x) => { x.v.prio = 'hoog'; }), m((x) => { x.v.prio = ['hoog', 5]; }), m((x) => { x.v.prio = ['hoog', 5, P1, 1]; }),
    m((x) => { x.v.prio = ['hoog', 0, P1]; }), m((x) => { x.v.prio = ['hoog', NOODREM + 1, P1]; }), m((x) => { x.v.prio = ['hoog', '5', P1]; }), m((x) => { x.v.prio = ['hoog', 5, 'FOUT']; }), m((x) => { x.v.prio = { 0: 'hoog', 1: 5, 2: P1, length: 3 }; }),
    m((x) => { x.v.prio = [7, 5, P1]; }), m((x) => { x.v.datum = ['2026-02-30', 5, P1]; }), m((x) => { x.v.soort = ['doos', 5, P1]; }), m((x) => { x.v = { soort: ['item', 5, P1], prio: ['hoog', 5, P1] }; }),
    m((x) => { x.v = { soort: ['item', 5, P1], prio: ['hoog', 0, P1] }; }), m((x) => { x.v = { soort: ['item', 5, P1], prio: [7, 5, P1] }; }),
    m((x) => { x.t = { prio: { o: [['a', 5, P1]], g: [] } }; }), m((x) => { x.t = { notitie: { o: [['a', 5, P1]], g: [] }, naam: { o: [['a', 5, P1]], g: [] } }; }), m((x) => { x.t.naam = 'B'; }), m((x) => { x.t.naam = { o: [['B', 9, P1]] }; }), m((x) => { x.t.naam.x = 1; }),
    m((x) => { x.t.naam.o = 'B'; }), m((x) => { x.t.naam.o = {}; }), m((x) => { x.t.naam.g = {}; }), m((x) => { x.t.naam.g = [5]; }), m((x) => { x.t.naam.g = ['05.' + P1]; }), m((x) => { x.t.naam.g = ['5.' + P1, '5.' + P1]; }), m((x) => { x.t.naam.g = ['6.' + P1, '5.' + P1]; }), m((x) => { x.t.naam.o = [['A', 7, P2], ['B', 9, P1]]; }),
    m((x) => { x.t.naam.o = [['B', 9, P1], ['B', 9, P1]]; }), m((x) => { x.t.naam.o = [['A', 9, P1], ['B', 9, P1]]; }), m((x) => { x.t.naam.o = [['B', 9, P1], ['A', 9, P1]]; }), m((x) => { x.t.naam.o = [['B', 5, P1]]; }), m((x) => { x.t.naam.o = [['B\nC', 9, P1]]; }),
    m((x) => { x.t.naam.o = [['B', 9]]; }), m((x) => { x.t.naam = { o: [], g: [] }; }), m((x) => { x.t.naam = { o: [], g: ['5.' + P1] }; }),
    m((x) => { x.k = { prio: ['1', 8, P1] }; }), m((x) => { x.k = { 'vink.0123abcd.1000': ['1', 8, P1] }; }), m((x) => { x.k['vink.0123abcd.1'] = ['ja', 8, P1]; }), m((x) => { x.k['vink.0123abcd.1'] = ['', 8, P1]; }),
    m((x) => { x.k = { 'vink.0123abcd.2': ['1', 8, P1], 'vink.0123abcd.1': ['1', 8, P1] }; }), m((x) => { x.k['vink.0123abcd.1'] = ['1', 8]; }),
    m((x) => ({ id: 'abc', v: {} })), m((x) => ({ id: 'abc', v: {}, k: { 'vink.0123abcd.1': ['1', 8, P1] } })), m((x) => ({ k: x.k, t: x.t, v: x.v, id: x.id })), m(() => {})];
  const hoort = ['vorm', 'goed', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'vorm', 'id', 'id', 'id', 'id',
    'veld', 'veld', 'veld', 'veld', 'veld', 'veld', 'veld', 'veld', 'veld', 'veld', 'veld', 'waarde', 'waarde', 'waarde', 'volgorde', 'veld', 'waarde',
    'veld', 'volgorde', 'tekst', 'tekst', 'tekst', 'tekst', 'tekst', 'tekst', 'tekst', 'tekst', 'tekst', 'tekst', 'tekst', 'tekst', 'tekst', 'goed', 'tekst', 'tekst', 'tekst', 'tekst', 'goed',
    'veld', 'veld', 'waarde', 'goed', 'volgorde', 'veld', 'leeg', 'goed', 'goed', 'goed'];
  return gelijk(uit.map((u, i) => i + ':' + u).join(' '), hoort.map((u, i) => i + ':' + u).join(' '));
});
controle('de tekst van een stuk (AE4): de records oplopend op id, zonder witruimte, in welke volgorde ze ook komen; lezen en weer schrijven geeft dezelfde tekst; een element dat niet klopt of niet hoger is dan het vorige komt in kapot met zijn plek en de rest laadt; wat geen rij is, is vorm; verkeerd gebruik van schrijven is een fout van de kern', () => {
  const st = standVan(gen(toeval(ZAAD + 52000), 80)), recs = [...R(st).values()], tekstA = stukTekst(recs), tekstB = stukTekst(recs.slice().reverse()), gelezenS = stukLees(tekstA);
  const ids = R(gelezenS).map((r) => r.id), ruw = JSON.parse(tekstA), stuk = (x) => { const u = stukLees(typeof x === 'string' ? x : JSON.stringify(x)); return u.reden + '/' + R(u).length + '/' + u.kapot.map((k) => k.plek + ':' + k.reden).join(','); };
  const kapot = jsonKopie(ruw); kapot[1].v.soort = ['doos', 5, P1]; const dubbel = [ruw[0], ruw[0], ruw[1]], om = [ruw[1], ruw[0], ruw[2]];
  return gelijk([recs.length > 5, tekstA === tekstB, /\s/.test(tekstA.replace(/"(?:[^"\\]|\\.)*"/g, '')), gelezenS.reden + gelezenS.kapot.length, ids.join() === ids.slice().sort().join(), stukTekst(R(gelezenS)) === tekstA, stukTekst([]), stuk('[]'),
    stuk(kapot) === '/' + (ruw.length - 1) + '/1:waarde', stuk(dubbel), stuk(om), stuk([ruw[0], 5, null, ruw[1]]), stuk('{"a":1}'), stuk('[1,'), stuk(''), stukLees(7).reden, stukLees(undefined).reden, stukLees(ruw).reden,
    foutSoort(() => stukTekst(null)), foutSoort(() => stukTekst(new Set(recs))), foutSoort(() => stukTekst([recs[0], recs[0]])), foutSoort(() => stukTekst([jsonKopie(recordSchrijf(recs[0]))])), foutSoort(() => recordSchrijf({})), foutSoort(() => recordSchrijf(undefined))].join(' '),
  'true true false 0 true true [] /0/ true /2/1:volgorde /2/1:volgorde /2/1:vorm,2:vorm vorm/0/ vorm/0/ vorm/0/ vorm vorm vorm gebruik gebruik gebruik gebruik gebruik gebruik');
});
controle('in welk stuk een record hoort (AE5): onvolledig; boom voor context, map en lijst; een afgerond item in het archief van de maand (UTC) van de hlc van klaar; elk ander item bij de map van zijn lijst, ook als lijst of map is weggegooid; anders open-0; alleen voor een record dat in de stand staat (een record uit de wachtlaag is verkeerd gebruik)', () => {
  const jan = Date.UTC(2027, 0, 1), st = standNieuw(), ruw = [nieuw('cxa', 'context', {}, 1), nieuw('mpa', 'map', { context: 'cxa' }, 2), nieuw('mpw', 'map', { context: 'cxa', weg: WEG }, 3), nieuw('lsa', 'lijst', { map: 'mpa' }, 4), nieuw('lsw', 'lijst', { map: 'mpw', weg: WEG }, 5),
    nieuw('lsx', 'lijst', { map: 'nix' }, 6), nieuw('lsm', 'lijst', { map: 'lsa' }, 7), nieuw('mpl', 'map', { context: 'cxa', map: 'mpa' }, 9), nieuw('itg', 'item', { lijst: 'mpl' }, 22), nieuw('itp', 'item', { map: 'lsa' }, 25), nieuw('iti', 'item', { lijst: 'ita', map: 'mpa' }, 23), zet('ita', 'map', 'mpa', 24), zet('half', 'prio', 'hoog', 8), nieuw('ita', 'item', { lijst: 'lsa' }, 10), nieuw('itw', 'item', { lijst: 'lsw', weg: WEG }, 11), nieuw('itx', 'item', { lijst: 'lsx' }, 12), nieuw('itm', 'item', { lijst: 'lsm' }, 13),
    nieuw('itn', 'item', { lijst: 'nix' }, 14), nieuw('itl', 'item', {}, 15), nieuw('ith', 'item', { lijst: 'half' }, 16), nieuw('itc', 'item', { lijst: 'mpa' }, 17), nieuw('ith2', 'item', { lijst: 'lsa', datum: '2027-01-07', herhaal: 'week', klaar: T1 }, 18),
    nieuw('itk', 'item', { lijst: 'lsa' }, 19), zet('itk', 'klaar', T1, jan - 1), nieuw('itj', 'item', { lijst: 'lsa' }, 20), zet('itj', 'klaar', T1, jan), nieuw('itf', 'item', { lijst: 'lsa', klaar: T1 }, Date.UTC(2028, 1, 29, 23, 59, 59, 999)),
    nieuw('itv', 'item', { lijst: 'lsa', klaar: T1 }, 21), nieuw('itz', 'item', { lijst: 'lsa', klaar: T1 }, NOODREM), nieuw('itq', 'item', { lijst: 'lsa', klaar: T1, weg: WEG }, Date.UTC(2000, 0, 1))];
  standBijwerken(st, rondeVan(st, gelezen(ruw)));
  const s = (id) => stukVan(st, R(st).get(id)), laag = wachtlaagVan(st, gelezen([zet('ita', 'klaar', T1, jan + 5), zet('ita', 'lijst', 'lsw', jan + 6)]));
  return gelijk([s('half'), s('cxa'), s('mpw'), s('lsx'), s('ita'), s('itw'), s('itx'), s('itm'), s('itn'), s('itl'), s('ith'), s('itc'), s('ith2'), s('itk'), s('itj'), s('itf'), s('itv'), s('itz'), s('itq'), s('itg'), s('iti'), s('itp'), foutSoort(() => stukVan(st, recordVan(st, laag, 'ita'))),
    foutSoort(() => stukVan(st, undefined)), foutSoort(() => stukVan(st, jsonKopie(recordSchrijf(R(st).get('ita'))))), foutSoort(() => stukVan({}, R(st).get('ita'))), foutSoort(() => stukVan(R(st), R(st).get('ita')))].join(' '),
  'onvolledig boom boom boom open-mpa open-mpw open-0 open-0 open-0 open-0 open-0 open-0 open-mpa archief-2026-12 archief-2027-01 archief-2028-02 archief-1970-01 archief-2100-01 archief-2000-01 open-0 open-0 open-0 gebruik gebruik gebruik gebruik gebruik');
});
controle('de maand van het archief klopt voor elke hlc (AE5): 4.000 willekeurige tijdstippen tussen 1970 en 2100 en elke maandgrens (de laatste milliseconde en de eerste) geven het jaar en de maand van UTC, in elke tijdzone van de machine', () => {
  const hlcs = [1, 86399999, 86400000, NOODREM, NOODREM - 1], r = toeval(ZAAD + 53000), ruw = [nieuw('lsa', 'lijst', {}, 1)];
  for (let j = 1970; j < 2100; j++) for (let m = 0; m < 12; m++) { const t = Date.UTC(j, m, 1); if (t > 1) hlcs.push(t, t - 1); }
  for (let i = 0; i < 4000; i++) hlcs.push(1 + Math.floor(r() * NOODREM));
  hlcs.forEach((h, i) => ruw.push(nieuw('it' + i.toString(36), 'item', { lijst: 'lsa', klaar: T1 }, h)));
  const st = standVan(ruw);
  for (let i = 0; i < hlcs.length; i++) { const d = new Date(hlcs[i]), hoort = 'archief-' + d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'), kreeg = stukVan(st, R(st).get('it' + i.toString(36))); if (kreeg !== hoort) return 'hlc ' + hlcs[i] + ': ' + kreeg + ', hoort ' + hoort; }
  return hlcs.length > 7000 || 'te weinig tijdstippen: ' + hlcs.length;
});
controle('lezen weigert wat niet van de kern is (AE6, besluit 24-4): elke vraag aan een record neemt niets of een record van de kern; een nagemaakt record, een kopie via JSON, de geschreven vorm of een andere waarde is verkeerd gebruik, geen verkeerd antwoord', () => {
  const st = standVan([nieuw('abc', 'item', { prio: 'hoog', naam: 'N', notitie: '[ ] een', datum: '2027-01-07', herhaal: 'week' }, 5)]), echt = R(st).get('abc');
  const vragen = { veldWaarde: (x) => veldWaarde(x, 'prio'), veldSleutel: (x) => veldSleutel(x, 'prio'), veldNamen, andereVersies: (x) => andereVersies(x, 'naam'), getoondeVersies: (x) => getoondeVersies(x, 'naam'), voortBijOpenen: (x) => voortBijOpenen(x, 'naam'),
    genoemdeSleutels: (x) => genoemdeSleutels(x, 'naam'), getoondeVakjes, tekstMetGetoond, vakjesBasis, notitieOpenen, isVolledig, isLevend, herhaalt, isAfgerond };
  const vreemd = [{ id: 'abc', velden: new Map([['prio', 'hoog']]), tekst: new Map(), vink: new Map() }, jsonKopie(echt), recordSchrijf(echt), Object.assign({}, echt), 0, '', false, 'abc', []], fout = [];
  for (const naam of Object.keys(vragen)) {
    for (const x of [undefined, null, echt]) if (foutSoort(() => vragen[naam](x)) !== 'geen fout') fout.push(naam + ' weigert ' + (x === echt ? 'een echt record' : String(x)));
    vreemd.forEach((x, i) => { const s = foutSoort(() => vragen[naam](x)); if (s !== 'gebruik') fout.push(naam + ' bij vreemd ' + i + ': ' + s); });
  }
  return gelijk([fout.join('; '), Object.keys(vragen).length, veldWaarde(echt, 'prio'), veldWaarde(undefined, 'prio'), isVolledig(null), herhaalt(echt)].join(' | '), ' | 15 | hoog |  | false | true');
});
controle('prestatienorm 11, laden met nakijken (AE3, AE4): een stuk van 50.000 records lezen (ontleden, elk record nakijken en maken) kost hooguit 1.500 ms en de stand met de boom daarna hooguit 400 ms (de beste van drie); elk record wordt één keer gemaakt', () => {
  const TK = kernMetTellers(['recordMaak', 'tekstMaak']), ruw = [nieuw('cxa', 'context', {}, 1)];
  for (let i = 0; i < 50; i++) ruw.push(nieuw('m' + i.toString(36).padStart(3, '0'), 'map', { context: 'cxa', naam: 'Map ' + i }, 2 + i));
  for (let i = 0; i < 500; i++) ruw.push(nieuw('l' + i.toString(36).padStart(3, '0'), 'lijst', { map: 'm' + (i % 50).toString(36).padStart(3, '0'), naam: 'Lijst ' + i }, 100 + i));
  for (let i = 0; i < 49449; i++) ruw.push(nieuw('i' + i.toString(36).padStart(4, '0'), 'item', Object.assign({ lijst: 'l' + (i % 500).toString(36).padStart(3, '0'), naam: 'Actie ' + i, datum: '2027-01-07' }, i % 2 ? { notitie: '[ ] een\n[x] twee\nregel ' + i } : {}, i % 3 ? { klaar: T1 } : {}), 1000 + i));
  const st = TK.standVan(ruw), tekstS = TK.stukTekst([...R(st).values()]); let u, st2, lees = Infinity, bouw = Infinity;
  for (let keer = 0; keer < 3; keer++) {
    TK.tel.recordMaak = 0; TK.tel.tekstMaak = 0;
    let t0 = process.hrtime.bigint(); u = TK.stukLees(tekstS); lees = Math.min(lees, Number(process.hrtime.bigint() - t0) / 1e6);
    t0 = process.hrtime.bigint(); st2 = TK.standNieuw(new Map(R(u).map((r) => [r.id, r]))); TK.boomKinderen(TK.boomVan(st2), 'cxa'); bouw = Math.min(bouw, Number(process.hrtime.bigint() - t0) / 1e6);
  }
  if (process.env.METING) console.log('      meting 18: een stuk van 50.000 records (' + (tekstS.length / 1e6).toFixed(1) + ' MB) lezen ' + lees.toFixed(0) + ' ms, stand en boom ' + bouw.toFixed(0) + ' ms');
  if (R(u).length !== 50000 || u.kapot.length || TK.tel.recordMaak !== 50000 || TK.tel.tekstMaak !== 49999 + 24724 || TK.stukTekst(R(u)) !== tekstS) return 'gelezen ' + R(u).length + ', kapot ' + u.kapot.length + ', gemaakt ' + TK.tel.recordMaak + ', tekstvelden ' + TK.tel.tekstMaak;
  return process.env.MUTATIE ? true : (lees <= 1500 && bouw <= 400) || 'lezen ' + lees.toFixed(0) + ' ms, stand en boom ' + bouw.toFixed(0) + ' ms';
});
controle('kern tegen de onafhankelijke referentie, de vorm op het toestel (AE): op 300 willekeurige standen geeft elk record dezelfde geschreven vorm, hetzelfde stuk en dezelfde tekst van een stuk; op 6.000 beschadigde vormen geeft de maakfunctie dezelfde reden; een beschadigd stuk geeft dezelfde plekken en redenen', () => {
  const tel = { records: 0, goed: 0 }, stukken = new Set();
  const sloop = (r, x) => {
    const k = r(), delen = ['v', 't', 'k'].filter((d) => x[d]), d = r.uit(delen), namen = Object.keys(x[d]), n = namen.length ? r.uit(namen) : null, junk = () => r.uit([null, 7, 'x', [], {}, ['a'], ['a', 5], ['a', 5, 'FOUT'], ['a', 0, P1], [7, 5, P1], ['a', 5, P1, 1], true]);
    if (k < 0.04) return { id: x.id, v: {} };
    if (k < 0.08) return r.uit([null, 7, 'x', [], [x], true]);
    if (k < 0.16) x[r.uit(['id', 'v', 't', 'k', 'extra'])] = junk();
    else if (k < 0.22) delete x[r.uit(['id', 'v', 't', 'k'])];
    else if (k < 0.3) x.id = r.uit(['AB', '0abc', 'ab', 7, 'abc.2026', 'abc.2026-02-30', 'a'.repeat(13)]);
    else if (k < 0.4 && n) { const o = x[d]; x[d] = {}; for (const m of Object.keys(o).reverse()) x[d][m] = o[m]; }
    else if (k < 0.5) x[d][r.uit(['naam', 'notitie', 'prio', 'vink.0123abcd.1', 'vink.0123abcd.1000', 'link.aaaa', 'Niet goed', 'soort', 'datum', 'x9'])] = r() < 0.5 ? junk() : r.uit([['hoog', 5, P1], ['1', 5, P1], ['', 5, P2], ['doos', 5, P1], ['2026-02-30', 5, P1], { o: [['a', 5, P1]], g: [] }, { o: [], g: ['5.' + P1] }, { o: [], g: [] }]);
    else if (n && d !== 't') { const e = x[d][n]; if (Array.isArray(e)) e[r.tot(3)] = r.uit([7, null, '', 'x', 0, NOODREM + 1, 'FOUT', '1', 'doos', P2]); }
    else if (n) { const st = x.t[n], w = r();
      if (w < 0.25) st.g = st.g.concat(r.uit([[5], ['05.' + P1], st.g.slice(0, 1), ['1.' + P1], ['9999.' + P3], [st.o.length ? st.o[0][1] + '.' + st.o[0][2] : '5.' + P1]]));
      else if (w < 0.5) st.o = st.o.concat(r.uit([[['zz', 1, P1]], [['aa', 9999, P3]], st.o.slice(0, 1), [['a\nb', 3, P1]], [['a', 3]], 'x'])).slice(0, 6);
      else if (w < 0.65) st.o.reverse(); else if (w < 0.75) st.g.reverse(); else if (w < 0.85) x.t[n] = r.uit([null, 'x', [], { o: st.o }, { o: st.o, g: st.g, x: 1 }, { o: [], g: [] }]); else { st.o = []; st.g = []; } }
    return x;
  };
  /* Wat de generator eerst nooit maakte (review 25): sleutels van het profiel omzet, hlc's van een verschillend aantal
     cijfers, tekens buiten het basisvlak bij een gelijke sleutel, namen die op een tekstveld of vinkveld lijken, en
     twee beschadigingen tegelijk. */
  const rijk = (r, x) => {
    const w = r(), d = r.uit(['v', 'k'].filter((y) => x[y])), namen = Object.keys(x[d]), tn = x.t ? Object.keys(x.t) : [];
    if (w < 0.25 && namen.length) x[d][r.uit(namen)][2] = 'omzet';
    else if (w < 0.5 && tn.length) { const st = x.t[r.uit(tn)]; st.g = r.uit([['10.' + P1, '9.' + P1], ['9.' + P1, '10.' + P1], ['100.omzet', '99.omzet'], ['5.omzet']]); if (r() < 0.5) st.o = st.o.concat([['z', r.uit([1, 9, 10, 100]), 'omzet']]); }
    else if (w < 0.7 && tn.length) { const st = x.t[r.uit(tn)], h = r.uit([7, 70]); st.o = r() < 0.5 ? [['\u{1F600}', h, P1], ['\uFFFF', h, P1]] : [['\uFFFF', h, P1], ['\u{1F600}', h, P1]]; }
    else if (w < 0.85) { x.t = x.t || {}; x.t[r.uit(['link.ab', 'link.ABCD', 'link.zzzz', 'naam2'])] = { o: [['https://a.example/', 5, P1]], g: [] }; }
    else { x.k = x.k || {}; x.k[r.uit(['vink.0123abcd.0', 'vink.0123ABCD.1', 'vink.0123abcd.01', 'vink.ffffffff.999'])] = ['1', 5, 'omzet']; }
    return x;
  };
  const sloopMeer = (r, x) => {
    const w = r();
    if (w < 0.25) { tel.rijk++; return rijk(r, x); }
    const y = sloop(r, x);
    if (w < 0.45) { try { tel.dubbel++; return sloop(r, y); } catch (e) { return y; } }
    return y;
  };
  tel.rijk = 0; tel.dubbel = 0;
  for (let i = 0; i < 300; i++) {
    const zaad = ZAAD * 1000 + 54000 + i, r = toeval(zaad), ruw = gen(r, 60).concat(i % 3 ? [] : [nieuw('mpa', 'map', {}, 2), nieuw('lsa', 'lijst', { map: 'mpa' }, 3)]), k = handelingenLees(ruw, P1), st = standNieuw();
    standBijwerken(st, rondeVan(st, k.hs));
    const S = REF.stand(REF.leesLog(ruw, P1).geldig), ids = [...R(st).keys()];
    for (const id of ids) {
      const rec = R(st).get(id), vorm = recordSchrijf(rec), a = JSON.stringify(vorm), b = JSON.stringify(REF.recordSchrijf(S, id));
      if (a !== b) return 'ZAAD=' + zaad + ': de vorm van ' + id + ' verschilt: ' + a + ' / ' + b;
      const sk1 = stukVan(st, rec), sr = REF.stukVan(S, id); stukken.add(sk1.replace(/-.*/, ''));
      if (sk1 !== sr) return 'ZAAD=' + zaad + ': het stuk van ' + id + ': kern ' + sk1 + ', referentie ' + sr;
      tel.records++;
      for (let n = 0; n < 3; n++) {
        const kapot = sloopMeer(r, jsonKopie(vorm)), u = recordMaak(kapot), ref = REF.recordMaak(kapot), reden = u.reden || 'goed', rr = ref.goed ? 'goed' : ref.reden;
        if (reden !== rr) return 'ZAAD=' + zaad + ': de maakfunctie: kern ' + reden + ', referentie ' + rr + ' bij ' + JSON.stringify(kapot);
        if (u.record && JSON.stringify(recordSchrijf(u.record)) !== JSON.stringify(ref.vorm)) return 'ZAAD=' + zaad + ': een aangenomen vorm komt anders terug bij ' + JSON.stringify(kapot);
        tel[reden] = (tel[reden] || 0) + 1;
      }
    }
    const tekstK = stukTekst(ids.map((id) => R(st).get(id))), tekstR = REF.stukTekst(S, ids);
    if (tekstK !== tekstR) return 'ZAAD=' + zaad + ': de tekst van het stuk verschilt';
    const rij = JSON.parse(tekstK).map((x) => (r() < 0.15 ? sloop(r, x) : x)); if (rij.length > 2 && r() < 0.5) rij.splice(r.tot(rij.length), 0, rij[r.tot(rij.length)]);
    const beschadigd = r() < 0.05 ? r.uit(['{', '{"a":1}', '', '7']) : JSON.stringify(rij), lk = stukLees(beschadigd), lr = REF.stukLees(beschadigd), kort = (x) => x.reden + '/' + x.kapot.map((e) => e.plek + ':' + e.reden).join();
    if (kort(lk) !== kort(lr) || R(lk).length !== lr.vormen.length || JSON.stringify(R(lk).map(recordSchrijf)) !== JSON.stringify(lr.vormen)) return 'ZAAD=' + zaad + ': een beschadigd stuk: kern ' + kort(lk) + ', referentie ' + kort(lr);
  }
  if (process.env.METING) console.log('      meting 19: de vorm tegen de referentie: ' + JSON.stringify(tel) + ' stukken ' + [...stukken].join());
  const mist = ['goed', 'vorm', 'id', 'veld', 'waarde', 'volgorde', 'tekst', 'leeg'].filter((x) => !(tel[x] >= 15));
  return mist.length || stukken.size < 4 ? 'te weinig gezien van: ' + mist.join() + ' ' + JSON.stringify(tel) + ' ' + [...stukken].join() : tel.records > 1500 || 'te weinig records';
});
/* ===== Na review 25: de kern is van buiten niet te beschrijven; de gaten in de tests van opslag deel 1 ===== */
controle('de binnenkant is van buiten niet te bereiken (besluit 25-1): een record is een bevroren kaartje met alleen zijn id, een stand en een boom zijn lege bevroren kaartjes, een ronde en een wachtlaag dragen alleen bevroren lijsten van ids; via een record is de klasse niet te vinden en er is geen record mee te maken; wat de kern teruggeeft is een losse kopie', () => {
  const ruimte = vm.createContext({});
  vm.runInContext("'use strict';" + blokHeel, ruimte);
  return gelijk(vm.runInContext(`(function () { const S = Synckern, st = S.standNieuw(), lees = (x) => S.handelingLees(x, 'aaaaaaa1').h, uit = [];
    const ronde = S.rondeVan(st, [lees({ a: 'nieuw', id: 'lsa', s: 'lijst', v: {}, h: 1 }), lees({ a: 'nieuw', id: 'abc', s: 'item', v: { lijst: 'lsa', prio: 'hoog', naam: 'N' }, h: 2 }), lees({ a: 'nieuw', id: 'abd', s: 'item', v: { lijst: 'lsa' }, h: 3 })]);
    S.standBijwerken(st, ronde);
    const laag0 = S.wachtlaagVan(st, [lees({ a: 'zet', id: 'lsa', v: 'fav', w: '1', h: 8 }), lees({ a: 'zet', id: 'abd', v: 'prio', w: 'laag', h: 9 })]), laag = S.wachtlaagErbij(st, laag0, [lees({ a: 'zet', id: 'abc', v: 'fav', w: '1', h: 10 })]), r = S.recordVan(st, null, 'abc'), boom = S.boomVan(st), alles = (x) => Reflect.ownKeys(x).map(String).join('+') + (Object.isFrozen(x) ? ' vast' : ' los');
    uit.push(alles(r), alles(st), alles(boom), alles(ronde), alles(laag), Object.isFrozen(ronde.gewijzigd) && Object.isFrozen(laag.gewijzigd), ronde.gewijzigd.join(), laag0.gewijzigd.join(), laag.gewijzigd.join(), S.wachtlaagIds(st, laag).join(), S.standTelling(st));
    const proto = Object.getPrototypeOf(r); uit.push(proto.constructor === Object, Object.isFrozen(proto), Reflect.ownKeys(proto).length, typeof r.velden, typeof st.records, typeof boom.rec, typeof ronde.records, typeof laag.records);
    let gemaakt = 'nee'; try { const K = proto.constructor; const nep = new K('abc', { velden: new Map() }); S.isVolledig(nep); gemaakt = 'ja'; } catch (e) { gemaakt = e.soort || 'fout'; }
    const nep2 = Object.create(proto); let leest = 'nee'; try { S.veldWaarde(nep2, 'prio'); leest = 'ja'; } catch (e) { leest = e.soort; }
    uit.push(gemaakt, leest);
    const kopie = S.momentopname(st); kopie.delete('abc'); kopie.set('zzz', r); const ids = S.wachtlaagIds(st, laag); ids.push('x'); const kind = S.boomKinderen(boom, 'lsa'); kind.overige.length = 0;
    const vorm = S.recordSchrijf(r); vorm.v.prio[0] = 'ROMMEL'; vorm.t.naam.o[0][0] = 'ROMMEL'; vorm.t.naam.g.push('1.aaaaaaa1'); vorm.v.erbij = ['x', 1, 'aaaaaaa1'];
    uit.push(S.momentopname(st).size, S.recordVan(st, null, 'zzz') === undefined, S.wachtlaagIds(st, laag).join(), S.boomKinderen(boom, 'lsa').overige.join(), S.veldWaarde(r, 'prio'), S.veldWaarde(r, 'naam'), JSON.stringify(S.recordSchrijf(r)).length, S.genoemdeSleutels(r, 'naam').length, S.veldNamen(S.recordVan(st, null, 'abd')).join());
    return uit.join(' | '); })()`, ruimte),
  'id vast |  vast |  vast | gewijzigd+gelijkeSleutels vast | gewijzigd vast | true | lsa,abc,abd | lsa,abd | abc | abc,abd,lsa | 1 | true | true | 0 | undefined | undefined | undefined | undefined | undefined | gebruik | gebruik | 3 | true | abc,abd,lsa | abc,abd | hoog | N | 153 | 0 | lijst,soort');
});
controle('de gaten uit review 25 in de maakfunctie (AE3): een sleutel van het profiel omzet geldt; de genoemde sleutels lopen op als tekst, niet als getal; bij een gelijke sleutel staan teksten in codepunt-volgorde, ook buiten het basisvlak; een naam in t moet een geldige veldnaam zijn; een geërfd id, t of k telt niet; t wordt vóór k nagekeken; elke waarde wordt één keer gelezen; het record houdt niets van de aanroeper vast en alles is bevroren', () => {
  const basis = () => ({ id: 'abc', v: { soort: ['item', 5, 'omzet'], prio: ['hoog', 5, 'omzet'] } }), m = (wijzig) => { const x = basis(); delete x.v.prio; const y = wijzig(x); return maak(y === undefined ? x : y); };
  const geerfd = (proto, eigen) => Object.assign(Object.create(proto), eigen), hoog = '\u{1F600}', laagT = '\uFFFF';
  const ruw = { id: 'abc', v: { prio: ['hoog', 5, P1], soort: ['item', 5, P1] }, t: { naam: { o: [['B', 9, P1], ['A', 7, P2]], g: ['5.' + P1] } }, k: { 'vink.0123abcd.1': ['1', 8, P1] } }, u = recordMaak(ruw), voor = JSON.stringify(recordSchrijf(u.record));
  ruw.v.prio[0] = 'laag'; ruw.v.prio.push('x'); ruw.t.naam.o[0][0] = 'Z'; ruw.t.naam.o.push(['C', 1, P1]); ruw.t.naam.g.push('9999.' + P1); ruw.k['vink.0123abcd.1'][0] = ''; ruw.v.erbij = ['x', 5, P1];
  let keer = 0; const wissel = ['hoog', 0, P1]; Object.defineProperty(wissel, 1, { enumerable: true, get() { return keer++ ? 'later anders' : 5; } });
  const eenKeer = recordMaak({ id: 'abc', v: { prio: wissel } }), gelezen1 = keer;
  const inh = I(u.record), st = inh.tekst.get('naam'), prio = inh.velden.get('prio'), vinkje = inh.vink.get('vink.0123abcd.1'); // deze regel zelf kijkt door het kijkgat of alles bevroren is
  return gelijk([maak({ id: 'abc', v: { soort: ['item', 5, 'omzet'] }, t: { naam: { o: [['N', 5, 'omzet']], g: ['4.omzet'] } }, k: { 'vink.0123abcd.1': ['1', 5, 'omzet'] } }),
    m((x) => { x.t = { naam: { o: [], g: ['10.' + P1, '3.' + P1] } }; }), m((x) => { x.t = { naam: { o: [], g: ['3.' + P1, '10.' + P1] } }; }), m((x) => { x.t = { naam: { o: [[hoog, 9, P1], [laagT, 9, P1]], g: [] } }; }), m((x) => { x.t = { naam: { o: [[laagT, 9, P1], [hoog, 9, P1]], g: [] } }; }),
    m((x) => { x.t = { 'link.ab': { o: [['https://a.example/', 9, P1]], g: [] } }; }), m((x) => { x.t = { 'link.ABCD': { o: [['https://a.example/', 9, P1]], g: [] } }; }), m((x) => { x.t = { 'link.aaaa': { o: [['https://a.example/', 9, P1]], g: [] } }; }),
    maak(geerfd({ id: 'abc' }, { v: { soort: ['item', 5, P1] } })), maak(geerfd({ t: 5, k: 5 }, { id: 'abc', v: { soort: ['item', 5, P1] } })), maak(geerfd({ v: { soort: ['item', 5, P1] } }, { id: 'abc' })),
    m((x) => { x.t = { naam: { o: 'x', g: [] } }; x.k = { 'vink.0123abcd.1': ['ja', 8, P1] }; }), m((x) => { x.t = { naam: geerfd({ g: [] }, { o: [['N', 5, P1]], x: 1 }) }; }), m((x) => { x.t = { naam: geerfd({ g: [] }, { o: [['N', 5, P1]] }) }; }),
    JSON.stringify(recordSchrijf(u.record)) === voor, eenKeer.reden + gelezen1 + JSON.stringify(recordSchrijf(eenKeer.record).v.prio), Object.isFrozen(u.record), Object.isFrozen(inh), Object.isFrozen(prio), Object.isFrozen(st), Object.isFrozen(st.over[0]), Object.isFrozen(vinkje)].join(' '),
  'goed goed tekst goed tekst veld veld goed id goed vorm tekst tekst tekst true 1["hoog",5,"' + P1 + '"] true true true true true true');
});
controle('de gaten uit review 25 bij schrijven en bij een stuk (AE2, AE4, AE5): recordSchrijf geeft een losse waarde, ook de teksten en de genoemde sleutels; stukTekst laat de rij van de aanroeper zoals hij was en weigert iets wat geen record is; een stuk vol rommel geeft hooguit duizend meldingen en telt de rest; een kapot element komt mee terug; afronden noemt de links in een vaste volgorde, in welke volgorde ze ook binnenkwamen', () => {
  const st = standVan([nieuw('lsa', 'lijst', {}, 1), nieuw('abc', 'item', { lijst: 'lsa', naam: 'Eerst', prio: 'hoog' }, 5), tz('abc', 'naam', 'Later', 9, [sk(5)]), tz('abc', 'naam', 'Ernaast', 7, [], P2), nieuw('abb', 'item', { lijst: 'lsa' }, 6)]), r = R(st).get('abc');
  const a = recordSchrijf(r), b = recordSchrijf(r); a.t.naam.o[0][0] = 'ROMMEL'; a.t.naam.o.push(['x', 1, P1]); a.t.naam.g.push('1.' + P1); a.v.prio[0] = 'ROMMEL';
  const rij = [R(st).get('lsa'), R(st).get('abc'), R(st).get('abb')], volgorde = rij.map((x) => x.id).join(), tekstS = stukTekst(rij), rommel = stukLees('[' + Array(2500).fill('7').join(',') + ',' + tekstS.slice(1)), een = stukLees('[{"id":"abc","v":{"soort":["doos",5,"' + P1 + '"]}}]');
  const links = (eerst, dan) => { const s2 = standVan([nieuw('lsa', 'lijst', {}, 1), nieuw('abc', 'item', { lijst: 'lsa', datum: '2027-01-07', herhaal: 'week' }, 5), tz('abc', eerst, 'https://a.example/' + eerst, 6, []), tz('abc', dan, 'https://a.example/' + dan, 7, []), zet('abc', 'linkvolgorde', 'bbbb aaaa', 8)]);
    return JSON.stringify(herhaalAfronden(s2, null, 'abc', { datum: '2027-01-07', volgende: '2027-01-14', klaar: T1, volg: false }).handelingen[0]).replace(/"h":\d+,?/g, ''); };
  return gelijk([JSON.stringify(recordSchrijf(r)) === JSON.stringify(b), a !== b && a.v !== b.v && a.t.naam.o !== b.t.naam.o, genoemdeSleutels(r, 'naam').length, andereVersies(r, 'naam').length, rij.map((x) => x.id).join() === volgorde, volgorde,
    foutSoort(() => stukTekst([null])), foutSoort(() => stukTekst([r, undefined])), foutSoort(() => stukTekst([r, {}])), rommel.reden + rommel.records.length, rommel.kapot.length, rommel.kapotAantal, rommel.kapot[0].plek + ':' + rommel.kapot[0].reden + ':' + rommel.kapot[0].ruw,
    een.kapotAantal + ':' + een.kapot[0].reden + ':' + een.kapot[0].ruw.id, stukLees('7').kapotAantal, links('link.aaaa', 'link.bbbb') === links('link.bbbb', 'link.aaaa'), links('link.bbbb', 'link.aaaa').indexOf('"link.aaaa"') < links('link.bbbb', 'link.aaaa').indexOf('"link.bbbb"')].join(' '),
  'true true 1 1 true lsa,abc,abb gebruik gebruik gebruik 3 1000 2500 0:vorm:7 1:waarde:abc 0 true true');
});
controle('lezen weigert zonder uitzondering (review 25, K3): de voort bij openen van een veld dat geen tekstveld is, toepassen op iets wat geen record is (0, een lege tekst, onwaar), en een wachtlaag of ronde die geen wachtlaag of ronde is', () => {
  const st = standVan([nieuw('abc', 'item', { prio: 'hoog' }, 5)]), h = gelezen([zet('abc', 'prio', 'laag', 9)])[0], nep = { id: 'abc', velden: new Map() };
  return gelijk([foutSoort(() => voortBijOpenen(nep, 'prio')), foutSoort(() => voortBijOpenen(nep, 'naam')), foutSoort(() => voortBijOpenen(undefined, 'prio')), foutSoort(() => regelToe(0, h)), foutSoort(() => regelToe('', h)), foutSoort(() => regelToe(false, h)), foutSoort(() => regelToe(null, h)),
    foutSoort(() => recordVan(st, 0, 'abc')), foutSoort(() => recordVan(st, '', 'abc')), foutSoort(() => recordVan(st, false, 'abc')), foutSoort(() => recordVan(st, null, 'abc')), foutSoort(() => momentopname(st, 0)), foutSoort(() => momentopname(st, false)), foutSoort(() => momentopname(st, null)),
    foutSoort(() => wachtlaagIds(st, {})), foutSoort(() => standTelling({})), foutSoort(() => standTelling(undefined))].join(' '),
  'gebruik gebruik geen fout gebruik gebruik gebruik geen fout gebruik gebruik gebruik geen fout gebruik gebruik geen fout gebruik gebruik gebruik');
});
/* ===== Na review 26 ===== */
controle('een ronde of wachtlaag die berekend wordt terwijl de stand tussendoor wordt bijgewerkt, is verouderd (review 26, B1): een rij die bij het doorlopen een andere ronde laat verwerken, geeft een ronde en een wachtlaag die geweigerd worden; de stand houdt wat de andere ronde bracht', () => {
  const proef = (maak) => {
    const st = standVan([nieuw('lsa', 'lijst', {}, 1), nieuw('abc', 'item', { lijst: 'lsa' }, 5)]), rondeB = rondeVan(st, gelezen([tz('abc', 'naam', 'Blijft staan', 9, [])]));
    const hs = gelezen([zet('abc', 'fav', '1', 8)]), gewoon = hs[Symbol.iterator].bind(hs); let keer = 0;
    hs[Symbol.iterator] = function () { if (!keer++) standBijwerken(st, rondeB); return gewoon(); };
    const laag0 = maak === 'erbij' ? wachtlaagVan(st, []) : null, ding = maak === 'ronde' ? rondeVan(st, hs) : maak === 'laag' ? wachtlaagVan(st, hs) : wachtlaagErbij(st, laag0, hs);
    const fout = maak === 'ronde' ? gooit(() => standBijwerken(st, ding)) : gooit(() => recordVan(st, ding, 'abc'));
    return [keer, fout.slice(0, 22), veldWaarde(recordVan(st, null, 'abc'), 'naam'), standTelling(st)].join('/');
  };
  return gelijk([proef('ronde'), proef('laag'), proef('erbij')].join(' | '), '1/de ronde is verouderd:/Blijft staan/2 | 1/de wachtlaag is veroud/Blijft staan/2 | 1/de wachtlaag is veroud/Blijft staan/2');
});
controle('standNieuw neemt alleen een echte Map (review 26, K1): een object met het etiket Map en een eigen manier van doorlopen is een fout van de aanroeper; van een onderklasse van Map telt wat er echt in zit, niet wat zijn eigen doorloop opgeeft', () => {
  const echt = speel([nieuw('abd', 'item', { naam: 'x' }, 5)]).get('abd'), nep = { [Symbol.toStringTag]: 'Map', size: 1, [Symbol.iterator]: function* () { yield ['abd', echt]; }, forEach(f) { f(echt, 'abd'); } };
  const Eigen = vm.runInContext('(class extends Map { [Symbol.iterator]() { return [][Symbol.iterator](); } forEach() {} })', K), sub = new Eigen(); Map.prototype.set.call(sub, 'abd', echt);
  const st = standNieuw(sub);
  return gelijk([foutSoort(() => standNieuw(nep)), foutSoort(() => standNieuw({})), foutSoort(() => standNieuw([['abd', echt]])), foutSoort(() => standNieuw(new Set([echt]))), foutSoort(() => standNieuw(0)), momentopname(st).size, recordVan(st, null, 'abd') === echt].join(' '), 'gebruik gebruik gebruik gebruik gebruik 1 true');
});
controle('elke fout van de kern draagt een soort, ook als een veldnaam, een tekst of een sleutel geen tekst of rij is (review 26, K2): de zes vragen aan een record en de acht zuivere hulpfuncties geven `gebruik`, met en zonder record', () => {
  const r = R(standVan([nieuw('abc', 'item', { naam: 'x', prio: 'hoog' }, 5)])).get('abc'), fout = [], rommel = [5, null, undefined, {}, ['naam'], true];
  const metVeld = { veldWaarde, veldSleutel, andereVersies, getoondeVersies, voortBijOpenen, genoemdeSleutels };
  for (const naam of Object.keys(metVeld)) for (const x of rommel) for (const rec of [r, undefined]) { const s = foutSoort(() => metVeld[naam](rec, x)); if (s !== 'gebruik') fout.push(naam + '(' + (rec ? 'record' : 'niets') + ', ' + String(x) + '): ' + s); }
  const metTekst = { isTekstveld, regelHash, regelMetVakje, vakjesVanTekst, utf8Bytes, sleutelTekst, sleutelHoger: (x) => sleutelHoger(x, [5, P1]), sleutelHoger2: (x) => sleutelHoger([5, P1], x), codepuntHoger: (x) => codepuntHoger(x, 'a'), codepuntHoger2: (x) => codepuntHoger('a', x) };
  for (const naam of Object.keys(metTekst)) for (const x of [5, null, undefined, {}, true]) { const s = foutSoort(() => metTekst[naam](x)); if (s !== 'gebruik') fout.push(naam + '(' + String(x) + '): ' + s); }
  return gelijk([fout.join('; '), veldWaarde(r, 'prio'), isTekstveld('naam'), sleutelTekst([5, P1]), sleutelHoger([6, P1], [5, P1]), codepuntHoger('b', 'a'), utf8Bytes('é'), foutSoort(() => sleutelTekst('5.x')), foutSoort(() => isTekstveld(['naam']))].join(' | '), ' | hoog | true | 5.' + P1 + ' | true | true | 2 | gebruik | gebruik');
});
controle('de tests testen wat de app geeft (review 26, B3): het blok zoals de app het laadt geeft onder elke naam van "Geeft" dezelfde functie (dezelfde naam, dezelfde tekst) als de binnenkant die de tests laden; tussen het eindmerk en de uitgang staat niets; na de uitgang sluit het blok meteen', () => {
  const app = new Function("'use strict';" + blokHeel + '; return Synckern;')(), los = new Function("'use strict';" + blokTekst[2] + '; return { ' + GEEFT.join(', ') + ' };')();
  const anders = GEEFT.filter((n) => typeof app[n] !== 'function' || app[n].name !== n || String(app[n]) !== String(los[n]));
  const staart = (/\/\* -- einde binnen de Synckern -- \*\/\n([\s\S]*?)return Object\.freeze\(\{([\s\S]*?)\}\);\n([\s\S]*?)\/\* == einde Synckern == \*\//.exec(html) || ['', '?', '?', '?']);
  return gelijk([anders.join(), JSON.stringify(staart[1]), staart[2].split(/[\s,]+/).filter(Boolean).join() === GEEFT.join(), JSON.stringify(staart[3]), Object.keys(app).length === GEEFT.length].join(' | '), ' | "" | true | "})();\\n" | true');
});
controle('de maakfunctie leest elke plek van de vorm precies één keer (review 26, B3): het id, v, t en k, elk veld, elk drietal en elk deel ervan, o en g en elk element; een plek die bij een tweede keer lezen iets anders zou geven, komt in het record zoals hij de eerste keer was', () => {
  const tel = {}, een = (naam, doel, sleutel, waarde) => { tel[naam] = 0; Object.defineProperty(doel, sleutel, { enumerable: true, configurable: true, get() { return tel[naam]++ ? 'TWEEDE KEER' : waarde; } }); };
  const rij = (naam, waarden) => { const a = []; a.length = waarden.length; waarden.forEach((w, i) => een(naam + '[' + i + ']', a, i, w)); return a; };
  const v = {}, t = {}, k = {}, naam = {}, ruw = {};
  een('v.prio', v, 'prio', rij('v.prio', ['hoog', 5, P1])); een('v.soort', v, 'soort', rij('v.soort', ['item', 5, P1]));
  een('o', naam, 'o', rij('o', [rij('o0', ['B', 9, P1]), rij('o1', ['A', 7, P2])])); een('g', naam, 'g', rij('g', ['5.' + P1, '6.' + P1])); een('t.naam', t, 'naam', naam);
  een('k.vink', k, 'vink.0123abcd.1', rij('k.vink', ['1', 8, P1]));
  een('id', ruw, 'id', 'abc'); een('v', ruw, 'v', v); een('t', ruw, 't', t); een('k', ruw, 'k', k);
  const u = recordMaak(ruw), meer = Object.keys(tel).filter((n) => tel[n] !== 1).map((n) => n + ':' + tel[n]);
  return gelijk([u.reden, meer.join(), Object.keys(tel).length, u.record && JSON.stringify(recordSchrijf(u.record))].join(' | '),
    ' |  | 29 | ' + JSON.stringify({ id: 'abc', v: { prio: ['hoog', 5, P1], soort: ['item', 5, P1] }, t: { naam: { o: [['B', 9, P1], ['A', 7, P2]], g: ['5.' + P1, '6.' + P1] } }, k: { 'vink.0123abcd.1': ['1', 8, P1] } }));
});
controle('waar de afsluiting van de kern op rekent (review 26, B2, besluit 26-1): het script van de app begint met de strikte modus (zonder is de binnenkant van de kern met gewone code te pakken), en nergens in de app wordt een ingebouwde functie vervangen of aan een ingebouwd voorbeeld iets toegevoegd (de kern gebruikt Map, Array, Object en JSON zoals de pagina ze op dat moment heeft)', () => {
  const script = (/<script>\n([\s\S]*?)<\/script>/.exec(html) || ['', ''])[1], IN = '(?:Map|WeakMap|Set|WeakSet|Array|Object|String|Number|Boolean|JSON|Reflect|Symbol|Function|Promise|Math|Date|RegExp|Error)';
  const zoek = (code) => [new RegExp('\\b(?:(?:window|self|globalThis)\\.)?' + IN + '(?:\\.prototype)?(?:\\.[A-Za-z_$][\\w$]*|\\[[^\\]]+\\])\\s*(?:[-+*/%&|^]|\\|\\||&&|\\?\\?)?=(?![=>])', 'g'), new RegExp('\\b(?:window|self|globalThis)\\.' + IN + '\\s*=(?![=>])', 'g'),
    new RegExp('\\b(?:defineProperty|defineProperties|assign|setPrototypeOf)\\(\\s*' + IN + '(?:\\.prototype)?\\s*[,)]', 'g'), /\b__proto__\s*=(?![=>])/g, new RegExp('\\bdelete\\s+' + IN + '\\b', 'g')].reduce((n, re) => n.concat(code.match(re) || []), []);
  const proef = ['Array.prototype.sort = f;', 'Map.prototype["get"] = f;', 'Object.freeze = (x) => x;', 'window.JSON = {};', 'Object.defineProperty(Array.prototype, "slice", {});', 'Object.assign(Map.prototype, {});', 'x.__proto__ = y;', 'JSON.parse ||= f;', 'delete Map.prototype.get;'].filter((c) => zoek(c).length !== 1);
  const goed = ['if (Object.prototype.hasOwnProperty.call(o, k)) Object.defineProperty(o, k, {});', "if (id === '__proto__') throw e;", 'const a = Array.prototype.slice.call(x); if (Math.max === y) z = Object.keys(q);'].filter((c) => zoek(c).length);
  return gelijk([script.slice(0, 14) === "'use strict';\n", zoek(script).join(), proef.join(), goed.join(), script.length > 100000].join(' | '), 'true |  |  |  | true');
});
/* ===== Opslag deel 2a: de wachtrij (regeltabel AH) ===== */
const KT = 1767225600000 + 86400000, KS = Object.freeze({ correctie: 0, laatsteEigen: 100 });
/* Een aanroep in een testregel krijgt een tik (het tijdstip van tikken, AL2) als de test er zelf geen noemt. */
const wr = (nr, h, extra) => { const a = extra && extra.aanroep; if (a && typeof a === 'object' && !Array.isArray(a) && !('tik' in a)) a.tik = KT + nr; return Object.assign({ nr, blok: 'b' + nr, aantal: 1, klok: KT + nr, gezien: 50, h }, extra || {}); };
const wq = (regels, volgend) => ({ volgend: volgend || (regels.length ? regels[regels.length - 1].nr + 1 : 1), regels });
const wachtrijLeesP = (ruw, laatsteEigen) => wachtrijLees(P1, ruw, laatsteEigen === undefined ? 1000 : laatsteEigen);
const wLees = (ruw) => { const u = wachtrijLeesP(ruw); return u.reden || (u.apart ? u.apart.plek + ':' + u.apart.reden + ':' + u.apart.ruw.length + '/' + wachtrijAantal(u.wachtrij) : 'goed' + wachtrijAantal(u.wachtrij)); };
const wN = { a: 'nieuw', id: 'abc', s: 'item', v: { lijst: 'lsa', naam: 'Een' } }, wZ = (w, vt) => Object.assign({ a: 'zet', id: 'abc', v: 'naam', w }, vt ? { vt } : {});
controle('de wachtrij op het toestel (AH1, AH2, AH8): heen en terug in een vaste vorm; een voort eerst de sleutels en dan de verwijzingen, zonder dubbelen; de velden van een nieuw in de volgorde van binnenkomst en zijn voort op naam; wat geschreven wordt is een losse waarde en de wachtrij zelf een leeg bevroren kaartje', () => {
  const ruw = wq([wr(1, { a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'Een', lijst: 'lsa', notitie: 'N', 'link.aaaa': 'https://a.example/' }, vt: { notitie: ['9.' + P2, '7.' + P2, '9.' + P2], naam: [], 'link.aaaa': ['3.' + P1] } }),
    wr(4, wZ('Twee', ['#1', '8.' + P2, '#1', '10.' + P2])), wr(5, { a: 'noem', id: 'abc', v: 'naam', vt: ['#4', '#1'] }), wr(6, { a: 'vink', id: 'abc', k: [['0123abcd', 2, 1], ['0123abcd', 1, 0], ['0123abcd', 2, 0]] }),
    wr(7, { a: 'volgorde', o: 'lsa', ids: ['abd', 'abc', 'abd'] }), wr(8, { a: 'zet', id: 'abc', v: 'prio', w: 'hoog' }, { aanroep: { id: 'abc', f: 'uit' } }), Object.assign(wr(9, wZ('Drie')), { blok: 'b9', aantal: 2, klok: 5, gezien: 0, aanroep: { tik: 0, f: 'af', id: 'abc', datum: '2027-W02', klaar: T1, volg: false } }),
    Object.assign(wr(10, { a: 'zet', id: 'abc', v: 'notitie', w: 'x', vt: ['#1'] }), { blok: 'b9', aantal: 2, klok: 5, gezien: 0 })], 20);
  const u = wachtrijLeesP(ruw), s1 = wachtrijSchrijf(u.wachtrij), tekst = JSON.stringify(s1), u2 = wachtrijLeesP(JSON.parse(tekst));
  s1.regels[0].h.v.naam = 'ROMMEL'; s1.regels[1].h.vt.push('#99'); s1.regels[3].h.k[0][2] = 9; s1.regels[4].h.ids.push('zzz'); s1.regels[5].aanroep.id = 'zzz'; s1.regels.length = 1; s1.volgend = 1;
  return gelijk([u.reden, u.apart, JSON.stringify(wachtrijSchrijf(u.wachtrij)) === tekst, JSON.stringify(wachtrijSchrijf(u2.wachtrij)) === tekst, wachtrijAantal(u.wachtrij), Reflect.ownKeys(u.wachtrij).length, Object.isFrozen(u.wachtrij), Object.isFrozen(u), tekst].join(' | '),
    ' |  | true | true | 8 | 0 | true | true | ' + JSON.stringify({ volgend: 20, regels: [{ nr: 1, blok: 'b1', aantal: 1, klok: KT + 1, gezien: 50, h: { a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'Een', lijst: 'lsa', notitie: 'N', 'link.aaaa': 'https://a.example/' }, vt: { 'link.aaaa': ['3.' + P1], notitie: ['7.' + P2, '9.' + P2] } } },
      { nr: 4, blok: 'b4', aantal: 1, klok: KT + 4, gezien: 50, h: { a: 'zet', id: 'abc', v: 'naam', w: 'Twee', vt: ['10.' + P2, '8.' + P2, '#1'] } }, { nr: 5, blok: 'b5', aantal: 1, klok: KT + 5, gezien: 50, h: { a: 'noem', id: 'abc', v: 'naam', vt: ['#1', '#4'] } },
      { nr: 6, blok: 'b6', aantal: 1, klok: KT + 6, gezien: 50, h: { a: 'vink', id: 'abc', k: [['0123abcd', 1, 0], ['0123abcd', 2, 1]] } }, { nr: 7, blok: 'b7', aantal: 1, klok: KT + 7, gezien: 50, h: { a: 'volgorde', o: 'lsa', ids: ['abc', 'abd'] } },
      { nr: 8, blok: 'b8', aantal: 1, klok: KT + 8, gezien: 50, h: { a: 'zet', id: 'abc', v: 'prio', w: 'hoog' }, aanroep: { f: 'uit', id: 'abc', tik: KT + 8 } }, { nr: 9, blok: 'b9', aantal: 2, klok: 5, gezien: 0, h: { a: 'zet', id: 'abc', v: 'naam', w: 'Drie' }, aanroep: { f: 'af', id: 'abc', datum: '2027-W02', klaar: T1, volg: false, tik: 0 } },
      { nr: 10, blok: 'b9', aantal: 2, klok: 5, gezien: 0, h: { a: 'zet', id: 'abc', v: 'notitie', w: 'x', vt: ['#1'] } }] }));
});
controle('de wachtrij lezen (AH7, besluit 2 bij opslag deel 2): wat als geheel niet te lezen is heet vorm; anders gaat het eerste blok dat niet klopt met alles erna apart en laadt wat ervoor staat; per regel de redenen in de vaste volgorde vorm, nr, klok, blok, handeling, verwijzing, aanroep; nooit een fout, wat er ook binnenkomt', () => {
  const goed = () => [wr(1, wN), wr(2, wZ('Twee', ['#1'])), wr(3, wZ('Drie', ['#2']))], met = (i, f) => { const r = goed(); const x = f(r[i], r); if (x !== undefined) r[i] = x; return wLees(wq(r, 9)); };
  const heel = [null, undefined, 7, 'x', [], {}, { volgend: 1 }, { regels: [] }, { volgend: 0, regels: [] }, { volgend: 1.5, regels: [] }, { volgend: '1', regels: [] }, { volgend: 1, regels: {} }, { volgend: 1, regels: [], extra: 1 }, Object.create({ volgend: 1, regels: [] })].map(wLees).join();
  const gooi = { volgend: 5 }; Object.defineProperty(gooi, 'regels', { enumerable: true, get() { throw new Error('kapot'); } });
  const regelGooit = {}; Object.defineProperty(regelGooit, 'nr', { enumerable: true, get() { throw new Error('kapot'); } });
  const perRegel = [met(1, () => null), met(1, () => 7), met(1, () => []), met(1, (x) => { x.extra = 1; }), met(1, (x) => { delete x.h; }), met(1, (x) => { delete x.gezien; }), met(1, () => regelGooit), met(1, () => Object.create(wr(2, wZ('x')))),
    met(1, (x) => { x.nr = 1; }), met(1, (x) => { x.nr = 0; }), met(1, (x) => { x.nr = 2.5; }), met(1, (x) => { x.nr = '2'; }), met(2, (x) => { x.nr = 9; }), met(0, (x) => { x.nr = 2; }),
    met(1, (x) => { x.klok = 'x'; }), met(1, (x) => { x.klok = 1.5; }), met(1, (x) => { x.gezien = -1; }), met(1, (x) => { x.klok = -5; }),
    met(1, (x) => { x.blok = ''; }), met(1, (x) => { x.blok = 7; }), met(1, (x) => { x.aantal = 0; }), met(1, (x) => { x.aantal = 1.5; }), met(1, (x) => { x.blok = 'b9'; }), met(1, (x) => { x.blok = 'x2'; }), met(1, (x) => { x.aantal = 3; }), met(1, (x) => { x.aantal = 2; }),
    met(1, (x) => { x.h = null; }), met(1, (x) => { x.h = { a: 'raar', id: 'abc' }; }), met(1, (x) => { x.h.vt = ['#3']; }), met(1, (x) => { x.h.vt = ['#1']; x.aanroep = { f: 'raar' }; }), met(1, (x) => { x.aanroep = null; }),
    met(1, (x) => { x.nr = 0; x.klok = 'x'; x.blok = ''; x.h = null; }), met(1, (x) => { x.klok = 'x'; x.blok = ''; x.h = null; }), met(1, (x) => { x.blok = ''; x.h = null; }), met(1, (x) => { x.h = { a: 'zet' }; x.aanroep = 7; }), met(1, (x) => { x.h.vt = ['#7']; x.aanroep = 7; })].join();
  const blok3 = (f) => { const r = [wr(1, wN)].concat([4, 5, 6].map((n) => Object.assign(wr(n, wZ('t' + n)), { blok: 'b4', aantal: 3, klok: 9, gezien: 2 })), [wr(7, wZ('na'))]); f(r); return wLees(wq(r, 9)); };
  const blokken = [blok3(() => {}), blok3((r) => { r[2].h = null; }), blok3((r) => { r[3].klok = 10; }), blok3((r) => { r[2].gezien = 3; }), blok3((r) => { r[2].aantal = 2; }), blok3((r) => { r[2].blok = 'b5'; }), blok3((r) => { r[3].aanroep = { f: 'uit', id: 'abc', tik: 5 }; }),
    blok3((r) => { r[1].aanroep = { f: 'uit', id: 'abc', tik: 5 }; }), blok3((r) => { r.length = 3; }), blok3((r) => { r.splice(2, 1); }), blok3((r) => { r[3].h.vt = ['#5']; }), blok3((r) => { r[1].aantal = r[2].aantal = r[3].aantal = 1e15; })].join();
  const zelfde = wachtrijLeesP(wq(goed(), 9)), half = wachtrijLeesP(wq(goed().concat([7, wr(5, wZ('x'))]), 9));
  return gelijk([heel, wLees(gooi), perRegel, blokken, JSON.stringify(half.apart.ruw) === JSON.stringify([7, wr(5, wZ('x'))]), JSON.stringify(wachtrijSchrijf(half.wachtrij)) === JSON.stringify(wachtrijSchrijf(zelfde.wachtrij)), foutSoort(() => wachtrijLees('FOUT', wq([]), 5)), foutSoort(() => wachtrijLees(undefined, wq([]), 5)), foutSoort(() => wachtrijLees(P1, wq([]))), foutSoort(() => wachtrijLees(P1, wq([]), -1)), foutSoort(() => wachtrijLees(P1, wq([]), 'x'))].join(' | '),
    'vorm,vorm,vorm,vorm,vorm,vorm,vorm,vorm,vorm,vorm,vorm,vorm,vorm,vorm | vorm | 1:vorm:2/1,1:vorm:2/1,1:vorm:2/1,1:vorm:2/1,1:vorm:2/1,1:vorm:2/1,1:vorm:2/1,1:vorm:2/1,1:nr:2/1,1:nr:2/1,1:nr:2/1,1:nr:2/1,2:nr:1/2,0:blok:3/0,1:klok:2/1,1:klok:2/1,1:klok:2/1,goed3,'
    + '1:blok:2/1,1:blok:2/1,1:blok:2/1,1:blok:2/1,1:blok:2/1,1:blok:2/1,1:blok:2/1,1:blok:2/1,1:handeling:2/1,1:handeling:2/1,1:verwijzing:2/1,1:aanroep:2/1,1:aanroep:2/1,1:nr:2/1,1:klok:2/1,1:blok:2/1,1:handeling:2/1,1:verwijzing:2/1'
    + ' | goed5,1:handeling:4/1,1:blok:4/1,1:blok:4/1,1:blok:4/1,1:blok:4/1,1:aanroep:4/1,goed5,1:blok:2/1,1:blok:3/1,goed5,1:blok:4/1 | true | true | gebruik | gebruik | gebruik | gebruik | gebruik');
});
controle('de handeling van een regel geldt in zijn geheel (AH3): alleen de eigenschappen van zijn actie, geen sleutel en geen profiel; niets mag vervallen of worden overgeslagen; een voort alleen bij tekst en alleen voor een tekstveld dat er staat; wat het lezen samenneemt mag', () => {
  const h = (x) => wLees(wq([wr(1, x)], 5));
  return gelijk([h(wN), h({ a: 'nieuw', id: 'abc', s: 'item' }), h({ a: 'nieuw', id: 'abc', s: 'item', v: {}, vt: {} }), h(wZ('x', [])), h(wZ('x', ['5.' + P2, '5.' + P2])), h({ a: 'zet', id: 'abc', v: 'onbekendveld', w: 'x' }), h({ a: 'vink', id: 'abc', k: [['0123abcd', 1, 1], ['0123abcd', 1, 0]] }), h({ a: 'volgorde', o: '0abc', ids: ['abc', 'abc'] }), h({ a: 'noem', id: 'abc', v: 'naam', vt: ['5.' + P2] }),
    '|', h(Object.assign({ h: 5 }, wN)), h(Object.assign({ p: P1 }, wN)), h(Object.assign({ extra: 1 }, wN)), h(Object.assign({ w: 'x' }, wN)), h({ a: 'zet', id: 'abc', v: 'prio', w: 'hoog', vt: [] }), h({ a: 'zet', id: 'abc', v: 'prio', w: 'hoog', k: [] }), h({ a: 'noem', id: 'abc', v: 'naam', vt: ['5.' + P2], w: 'x' }), h({ a: 'volgorde', o: 'lsa', ids: ['abc'], id: 'abc' }),
    h({ a: 'nieuw', id: 'abc', s: 'item', v: { prio: 'raar' } }), h({ a: 'nieuw', id: 'abc', s: 'doos', v: {} }), h({ a: 'nieuw', id: 'abc', s: 'item', v: { soort: 'item' } }), h({ a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'x' }, vt: { notitie: [] } }), h({ a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'x' }, vt: { prio: [] } }), h({ a: 'nieuw', id: 'abc', s: 'item', v: { prio: 'hoog' }, vt: { naam: undefined } }), h({ a: 'nieuw', id: 'abc', s: 'item', v: { prio: 'hoog' }, vt: { prio: undefined } }), h({ a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'x' }, vt: [] }), h({ a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'x' }, vt: { naam: 'x' } }),
    h(wZ('x', ['geen sleutel'])), h(wZ('x', 'x')), h(wZ('x', [5])), h(wZ('x', ['#0'])), h(wZ('x', ['#01'])), h(wZ('x', ['#' + '9'.repeat(17)])), h(wZ('x', ['4102444800000.zzzzzzzz'])), h(wZ(7)), h(wZ('a\nb')), h({ a: 'zet', id: 'AB', v: 'naam', w: 'x' }), h({ a: 'zet', id: 'abc', v: 'soort', w: 'item' }),
    h({ a: 'vink', id: 'abc', k: [['0123abcd', 1, 1], ['raar', 1, 1]] }), h({ a: 'vink', id: 'abc', k: [] }), h({ a: 'volgorde', o: 'lsa', ids: ['abc', 'AB'] }), h({ a: 'noem', id: 'abc', v: 'naam', vt: [] }), h({ a: 'noem', id: 'abc', v: 'prio', vt: ['5.' + P2] }), h(Object.create(wN)), h([]), h('zet'), h({ a: ['zet'], id: 'abc', v: 'prio', w: 'hoog' }), h({ a: 'constructor', id: 'abc' })].join(' '),
    'goed1 goed1 goed1 goed1 goed1 goed1 goed1 goed1 goed1 | ' + Array(38).fill('0:handeling:1/0').join(' '));
});
controle('een verwijzing naar een wachtende tekst (AH4, besluit 23-4): geldt alleen naar een eerdere regel van dezelfde wachtrij met hetzelfde id die dat tekstveld zet, ook binnen het eigen blok; een sleutel in een voort ligt niet boven wat de regel gezien had; een noem met alleen verwijzingen geldt; anders is het de reden verwijzing', () => {
  const na = (x, eerst) => wLees(wq((eerst || [wr(1, wN), wr(2, { a: 'zet', id: 'abc', v: 'notitie', w: 'N' }), wr(3, { a: 'nieuw', id: 'abd', s: 'item', v: { naam: 'Ander' } }), wr(4, { a: 'zet', id: 'abc', v: 'prio', w: 'hoog' }), wr(5, { a: 'noem', id: 'abc', v: 'naam', vt: ['#1'] })]).concat([wr(8, x)]), 20));
  const blok = (a, b) => wLees(wq([wr(1, wN)].concat([a, b].map((x, i) => Object.assign(wr(4 + i, x), { blok: 'b4', aantal: 2, klok: 9, gezien: 2 }))), 20));
  return gelijk([na(wZ('x', ['#1'])), na({ a: 'zet', id: 'abc', v: 'notitie', w: 'x', vt: ['#2'] }), na({ a: 'noem', id: 'abc', v: 'naam', vt: ['#1'] }), na({ a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'x', notitie: 'y' }, vt: { naam: ['#1'], notitie: ['#2', '50.' + P2] } }), blok(wZ('a'), wZ('b', ['#4'])), blok({ a: 'nieuw', id: 'abd', s: 'item', v: { naam: 'n' } }, { a: 'zet', id: 'abd', v: 'naam', w: 'b', vt: ['#4'] }),
    '|', na(wZ('x', ['#2'])), na(wZ('x', ['#3'])), na(wZ('x', ['#4'])), na(wZ('x', ['#5'])), na(wZ('x', ['#6'])), na(wZ('x', ['#8'])), na(wZ('x', ['#9'])), na({ a: 'zet', id: 'abd', v: 'naam', w: 'x', vt: ['#1'] }), na({ a: 'noem', id: 'abc', v: 'notitie', vt: ['#1'] }), na({ a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'x', notitie: 'y' }, vt: { naam: ['#2'] } }), na(wZ('x', ['#1', '#2'])), na(wZ('x', ['51.' + P2])), na(wZ('x', ['#1', '50.' + P2, '51.' + P3])), na({ a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'x', notitie: 'y' }, vt: { notitie: ['51.' + P2] } }),
    blok(wZ('a', ['#5']), wZ('b')), blok({ a: 'zet', id: 'abc', v: 'notitie', w: 'a' }, wZ('b', ['#4']))].join(' '),
    'goed6 goed6 goed6 goed6 goed3 goed3 | ' + Array(14).fill('5:verwijzing:1/5').join(' ') + ' 1:verwijzing:2/1 1:verwijzing:2/1');
});
controle('de aanroep van een regel (AH5): af met id, datum, klaar en volg; terug met id en weg; uit met id; precies die eigenschappen, elk geldig; alleen op de eerste regel van een blok', () => {
  const a = (x) => wLees(wq([wr(1, wZ('x'), { aanroep: x })], 5));
  return gelijk([a({ f: 'af', id: 'abc', datum: '2027-01-07', klaar: T1, volg: true }), a({ f: 'af', id: 'abc.2027-01-07', datum: '2027', klaar: T1, volg: false }), a({ f: 'af', id: 'abc', datum: '2027-K1', klaar: T1, volg: false }), a({ f: 'terug', id: 'abc', weg: T1 }), a({ f: 'uit', id: 'abc' }),
    '|', a({ f: 'af', id: 'abc', datum: '2027-01-07', klaar: T1 }), a({ f: 'af', id: 'abc', datum: '2027-01-07', klaar: T1, volg: 1 }), a({ f: 'af', id: 'abc', datum: '2027-02-30', klaar: T1, volg: true }), a({ f: 'af', id: 'abc', datum: 7, klaar: T1, volg: true }), a({ f: 'af', id: 'abc', datum: '2027-01-07', klaar: '2027-01-07', volg: true }), a({ f: 'af', id: 'abc', datum: '2027-01-07', klaar: 7, volg: true }),
    a({ f: 'af', id: 'AB', datum: '2027-01-07', klaar: T1, volg: true }), a({ f: 'af', id: 'abc', datum: '2027-01-07', klaar: T1, volg: true, volgende: '2027-01-14' }), a({ f: 'terug', id: 'abc' }), a({ f: 'terug', id: 'abc', weg: 'x' }), a({ f: 'terug', id: 'abc', weg: T1, volg: true }), a({ f: 'uit' }), a({ f: 'uit', id: 7 }), a({ f: 'uit', id: 'abc', weg: T1 }),
    a({ f: 'af', id: 'abc', datum: '2027-01-07', klaar: { toString: () => T1, slice: (x, y) => T1.slice(x, y) }, volg: true }), a({ f: 'terug', id: 'abc', weg: { toString: () => T1, slice: (x, y) => T1.slice(x, y) } }), a(Object.assign(Object.create({ volg: true }), { f: 'af', id: 'abc', datum: '2027-01-07', klaar: T1 })), a(Object.assign(Object.create({ id: 'abc' }), { f: 'uit' })),
    a({ f: 'raar', id: 'abc' }), a({ id: 'abc' }), a({ f: 'constructor', id: 'abc' }), a(null), a(undefined), a([]), a('uit'), a(Object.create({ f: 'uit', id: 'abc' }))].join(' '),
    'goed1 goed1 goed1 goed1 goed1 | ' + Array(26).fill('0:aanroep:1/0').join(' '));
});
controle('de sleutels van de wachtende regels (AH9, AH10, besluit 23-8): zonder tijd van OneDrive de voorlopige hlc, regel na regel; met een tijd die van begrens; elke verwijzing wordt de sleutel die de regel dan heeft; de uitkomst is wat handelingLees zou geven en een ronde neemt hem aan; een fout van de klok komt ongewijzigd naar buiten', () => {
  const ruw = wq([Object.assign(wr(1, wN), { klok: KT + 500, gezien: 300 }), Object.assign(wr(2, wZ('Twee', ['#1', '7.' + P2])), { klok: KT + 400, gezien: 300 }), Object.assign(wr(3, { a: 'noem', id: 'abc', v: 'naam', vt: ['#2', '#1'] }), { klok: KT + 900000, gezien: KT + 600 }),
    Object.assign(wr(4, { a: 'nieuw', id: 'abd', s: 'item', v: { naam: 'n', prio: 'hoog' } }), { klok: KT + 900001, gezien: 5 })], 9), w = wachtrijLeesP(ruw).wachtrij;
  const hl = (k) => wachtrijHandelingen(w, k).map((h) => h.h - KT + ':' + JSON.stringify(h.vt === undefined ? '-' : h.vt)).join(' ');
  const los = wachtrijHandelingen(w, KS), viaLees = los.map((h, i) => { const x = JSON.parse(JSON.stringify(wachtrijSchrijf(w).regels[i].h).replace(/#(\d)/g, (m, n) => los[+n - 1].h + '.' + P1)); x.h = h.h; return handelingLees(x, P1); });
  const voorlopig = []; let vorige = 100; for (const r of ruw.regels) { vorige = hlcVoorlopig(r.klok, 0, r.gezien, vorige); voorlopig.push(vorige); }
  const st = standNieuw(); standBijwerken(st, rondeVan(st, los));
  const fout = (k) => { try { wachtrijHandelingen(w, k); return 'geen fout'; } catch (e) { return e.soort + ':' + e.oorzaak; } };
  return gelijk([hl(KS), hl({ correctie: 0, laatsteEigen: 100, tijdOneDrive: null }), hl({ correctie: -1000, laatsteEigen: KT + 5000 }), hl({ correctie: 0, laatsteEigen: 100, tijdOneDrive: KT + 1000 }),
    los.map((h) => h.h).join() === voorlopig.join(), JSON.stringify(los) === JSON.stringify(viaLees.map((x) => x.h)), viaLees.every((x) => x.reden === '' && !x.overgeslagen), Object.isFrozen(los) && los.every((h) => Object.isFrozen(h) && (!h.vt || Object.isFrozen(h.vt))), veldWaarde(recordVan(st, null, 'abc'), 'naam'), genoemdeSleutels(recordVan(st, null, 'abc'), 'naam').length,
    JSON.stringify(begrens(ruw.regels, 0, KT + 1000, 100)) === JSON.stringify(wachtrijHandelingen(w, { correctie: 0, laatsteEigen: 100, tijdOneDrive: KT + 1000 }).map((h) => h.h)),
    fout({ correctie: 0, laatsteEigen: 100, tijdOneDrive: 5 }), fout({ correctie: 0, laatsteEigen: 100, tijdOneDrive: 'x' }), fout({ correctie: 0, laatsteEigen: NOODREM }), fout({ correctie: NOODREM, laatsteEigen: 100 }), fout({ correctie: 0, laatsteEigen: NOODREM, tijdOneDrive: KT }), fout({ correctie: 0 }), fout({ laatsteEigen: 5 }), fout({ correctie: 1.5, laatsteEigen: 5 }), fout(null), fout(undefined), fout(7),
    foutSoort(() => wachtrijHandelingen({}, KS)), foutSoort(() => wachtrijAantal(null)), foutSoort(() => wachtrijSchrijf(wachtrijSchrijf(w)))].join(' | '),
    [[500, 501, 900000, 900001], [500, 501, 900000, 900001], [5001, 5002, 899000, 899001], [399, 400, 300999, 301000]].map((x) => x[0] + ':{"naam":[]} ' + x[1] + ':["' + sk(KT + x[0]) + '","' + sk(7, P2) + '"] ' + x[2] + ':["' + sk(KT + x[0]) + '","' + sk(KT + x[1]) + '"] ' + x[3] + ':{"naam":[]}').join(' | ')
    + ' | true | true | true | true |  | 3 | true | tijd:undefined | tijd:undefined | noodrem:eigen | noodrem:klok | noodrem:eigen | gebruik:undefined | gebruik:undefined | gebruik:undefined | gebruik:undefined | gebruik:undefined | gebruik:undefined | gebruik | gebruik | gebruik');
});
controle('een eigen handeling erbij (AH11): een nieuw blok met de volgende nummers; een eigen wachtende sleutel in de voort wordt een verwijzing en een eigen sleutel die de wachtrij niet kent is een fout (besluit 23-4); wat al verzegeld is of van een ander profiel is, blijft een sleutel; erbij is wat de hele rij voor die regels geeft; de oude wachtrij verandert nooit; wat niet in zijn geheel geldt is een luide fout', () => {
  const st = standVan([nieuw('lsa', 'lijst', {}, 1), nieuw('abc', 'item', { lijst: 'lsa', naam: 'Stond er' }, 90)]), K0 = { correctie: 0, laatsteEigen: 100 };
  let w = wachtrijNieuw(P1), laag = wachtlaagVan(st, []);
  const doe = (verzoek) => { const u = wachtrijErbij(w, Object.assign({ klok: KT + 10 * wachtrijAantal(w), gezien: 100 }, verzoek), K0); w = u.wachtrij; laag = u.opnieuw ? wachtlaagVan(st, wachtrijHandelingen(w, K0)) : wachtlaagErbij(st, laag, u.erbij); return u; };
  const typ = (tekst) => doe({ handelingen: [wZ(tekst, wachtrijVoort(w, K0, voortBijOpenen(recordVan(st, laag, 'abc'), 'naam')))] });
  const u1 = typ('Een'), w1 = w, u2 = typ('Twee'), u3 = typ('Drie'), geschreven = wachtrijSchrijf(w).regels.map((r) => r.nr + ':' + r.blok + ':' + JSON.stringify(r.h.vt)).join(' ');
  const u4 = doe({ handelingen: [{ a: 'zet', id: 'abc', v: 'prio', w: 'hoog' }, wZ('Vier', wachtrijVoort(w, K0, voortBijOpenen(recordVan(st, laag, 'abc'), 'naam')).concat([sk(90), sk(99, P2), sk(100, P2)])), { a: 'noem', id: 'abc', v: 'naam', vt: ['#5'] }], aanroep: { f: 'uit', id: 'abc' } });
  const alles = wachtrijHandelingen(w, K0), voor = JSON.stringify(wachtrijSchrijf(w)), fout = (verzoek, k) => { try { wachtrijErbij(w, verzoek, k || K0); return 'geen fout'; } catch (e) { return e.soort + (JSON.stringify(wachtrijSchrijf(w)) === voor ? '' : ' EN GEWIJZIGD'); } };
  const v = (h, extra) => Object.assign({ handelingen: [h], klok: KT + 99, gezien: 100 }, extra || {});
  return gelijk([geschreven, veldWaarde(recordVan(st, laag, 'abc'), 'naam'), andereVersies(recordVan(st, laag, 'abc'), 'naam').length, wachtrijAantal(w1), wachtrijAantal(w), JSON.stringify(wachtrijSchrijf(w).regels.slice(3).map((r) => [r.nr, r.blok, r.aantal, r.h.vt, r.aanroep])),
    JSON.stringify(u4.erbij) === JSON.stringify(alles.slice(alles.length - 3)), alles.length, [u1, u2, u3, u4].map((u) => u.opnieuw + '/' + (u.erbij ? u.erbij.length : '-') + '/' + Object.isFrozen(u) + (u.erbij ? Object.isFrozen(u.erbij) : '')).join(), wachtrijSchrijf(w).volgend,
    fout(v(wZ('x', [sk(KT + 7)]))), fout(v(wZ('x', [sk(101)]))), fout(v(wZ('x', [sk(100)]))), fout(v(wZ('x', [sk(KT + 20)]))), fout(v(wZ('x', [sk(100, P2)]))), fout(v(wZ('x', [sk(101, P2)]))), fout(v(wZ('x', [sk(KT + 20, P2)]))), fout(v(wZ('x', [sk(100)]), { gezien: 99 })), fout(v({ a: 'zet', id: 'abd', v: 'naam', w: 'x', vt: [sk(KT + 20)] })), fout(v({ a: 'zet', id: 'abc', v: 'notitie', w: 'x', vt: [sk(KT + 20)] })),
    fout(v({ a: 'zet', id: 'abc', v: 'prio', w: 'raar' })), fout(v(Object.assign({ h: 5 }, wZ('x')))), fout(v(wZ('x'), { aanroep: { f: 'raar' } })), fout(v(wZ('x'), { aanroep: undefined })), fout(v(wZ('x'), { klok: 'x' })), fout(v(wZ('x'), { gezien: -1 })), fout({ handelingen: [], klok: 1, gezien: 1 }), fout({ handelingen: 'x', klok: 1, gezien: 1 }), fout({ klok: 1, gezien: 1 }), fout(null), fout(7), fout(v(null)), fout(v(wZ('x', ['#99']))),
    fout(v(wZ('x')), { correctie: 0, laatsteEigen: NOODREM }), fout(v(wZ('x')), 7), fout(v(wZ('x')), { correctie: 0, laatsteEigen: 100, tijdOneDrive: 'x' }), foutSoort(() => wachtrijErbij({}, v(wZ('x')), K0)), foutSoort(() => wachtrijErbij(wachtrijSchrijf(w), v(wZ('x')), K0)), foutSoort(() => wachtrijNieuw('FOUT'))].join(' | '),
    '1:b1:["' + sk(90) + '"] 2:b2:["#1"] 3:b3:["#2"] |  | 0 | 1 | 6 | ' + JSON.stringify([[4, 'b4', 3, undefined, { f: 'uit', id: 'abc', tik: KT + 30 }], [5, 'b4', 3, [sk(100, P2), sk(90), sk(99, P2), '#3'], undefined], [6, 'b4', 3, ['#5'], undefined]])
    + ' | true | 4 | false/1/truetrue,true/-/true,true/-/true,false/3/truetrue | 7 | gebruik | gebruik | geen fout | gebruik | geen fout | gebruik | gebruik | geen fout | gebruik | gebruik | gebruik | gebruik | gebruik | geen fout | gebruik | gebruik | gebruik | gebruik | gebruik | gebruik | gebruik | gebruik | gebruik | noodrem | gebruik | tijd | gebruik | gebruik | gebruik');
});
controle('de wachtrij, de gaten uit de eerste mutatieronde (AH): een rij met eigenschappen is geen regel; een verwijzing is precies # en een veilig getal; verwijzingen staan op nummer; een sleutel ver boven duizend geldt; een nr dat niet bestaat is geen buurman; gezien en de klokstand worden altijd nagekeken; een lege voort wordt niet geschreven; een eigen verzegelde sleutel mag boven gezien liggen maar niet boven de laatst verzegelde, bij het lezen al niet', () => {
  const eerst = () => [wr(1, wN), wr(4, wZ('Vier', ['#1']))], na = (x, extra) => wLees(wq(eerst().concat([wr(8, x, extra)]), 20));
  const tien = wq([wr(1, wN)].concat([2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => wr(n, wZ('t' + n)))).concat([wr(11, wZ('x', ['#10', '#9', '#2']))]), 20);
  const lees = (ruw) => wachtrijLeesP(ruw), sleutelFout = (ruw, k) => { try { wachtrijHandelingen(lees(ruw).wachtrij, k); return 'geen fout'; } catch (e) { return e.soort; } };
  const eigen = wq([wr(1, wZ('x', ['500.' + P1, '40.' + P2]))], 5), leeg = wq([], 1), half = lees(wq(eerst().concat([7]), 20));
  let st = standNieuw(), w = wachtrijNieuw(P1); const K0 = { correctie: 0, laatsteEigen: 100 };
  let u = wachtrijErbij(w, { handelingen: [wN], klok: KT, gezien: 100 }, K0); w = u.wachtrij;
  const laag = wachtlaagVan(st, wachtrijHandelingen(w, K0)), verzoek = { handelingen: [{ a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'Opnieuw' }, vt: { naam: wachtrijVoort(w, K0, voortBijOpenen(recordVan(st, laag, 'abc'), 'naam')) } }], klok: KT + 5, gezien: 100 }, voor = JSON.stringify(verzoek);
  u = wachtrijErbij(w, verzoek, K0);
  return gelijk([wLees(wq([Object.assign([], wr(1, wN))], 5)), na(wZ('x', ['#1x'])), na(wZ('x', ['x#1'])), na(wZ('x', ['#9999999999999999'])), na(wZ('x', ['#' + '9'.repeat(30)])), na(wZ('x', ['#3'])), na(wZ('x', ['#2'])), na(wZ('x', ['#4'])),
    JSON.stringify(wachtrijSchrijf(lees(tien).wachtrij).regels[10].h.vt), na(wZ('x', ['45.' + P2]), { gezien: 5000 }), na(wZ('x', ['4999.' + P2]), { gezien: 5000 }), na(wZ('x'), { gezien: 'x' }), na(wZ('x'), { gezien: 1.5 }), na(wZ('x'), { aanroep: { f: 'af', id: 'abc', datum: '2027-01-07', klaar: [T1], volg: true } }),
    wLees({ volgend: 5, regels: 'xy' }), Object.isFrozen(half.apart), JSON.stringify(wachtrijSchrijf(lees(wq([wr(1, wZ('x', []))], 5)).wachtrij).regels[0].h),
    sleutelFout(tien, { correctie: 0, laatsteEigen: 100, tijdOneDrive: 0 }), sleutelFout(leeg, { correctie: 'x', laatsteEigen: 100 }), sleutelFout(leeg, { correctie: 0, laatsteEigen: -1 }), sleutelFout(leeg, { correctie: 0, laatsteEigen: 100 }),
    wLees(eigen), (() => { const x = wachtrijLeesP(eigen, 499); return x.apart.plek + ':' + x.apart.reden; })(), wLees(wq([wr(1, wZ('x', ['1000.' + P1]))], 5)), wLees(wq([wr(1, wZ('x', ['1001.' + P1]))], 5)), wLees(wq([wr(1, wZ('x', ['9.' + P1, '1001.' + P1]))], 5)), sleutelFout(eigen, { correctie: 0, laatsteEigen: 500 }), sleutelFout(eigen, { correctie: 0, laatsteEigen: 499 }), sleutelFout(eigen, { correctie: 0, laatsteEigen: 499, tijdOneDrive: 5 }),
    wachtrijHandelingen(lees(wq([Object.assign(wr(1, wN), { klok: 5, gezien: 7000 }), Object.assign(wr(2, wZ('x')), { klok: 6, gezien: 9000 })], 5)).wachtrij, K0).map((h) => h.h).join(),
    JSON.stringify(wachtrijSchrijf(u.wachtrij).regels[1].h.vt), JSON.stringify(verzoek) === voor].join(' | '),
    '0:vorm:1/0 | 2:handeling:1/2 | 2:handeling:1/2 | 2:handeling:1/2 | 2:handeling:1/2 | 2:verwijzing:1/2 | 2:verwijzing:1/2 | goed3 | ["#2","#9","#10"] | goed3 | goed3 | 2:klok:1/2 | 2:klok:1/2 | 2:aanroep:1/2 | vorm | true | {"a":"zet","id":"abc","v":"naam","w":"x"}'
    + ' | tijd | gebruik | gebruik | geen fout | goed1 | 0:verwijzing | goed1 | 0:verwijzing:1/0 | 0:verwijzing:1/0 | geen fout | gebruik | gebruik | 7001,9001 | {"naam":["#1"]} | true');
});
controle('een regel erbij die een eerdere regel opschuift (AH11): met een tijd van OneDrive en een klok die terugliep krijgt de eerdere regel een lagere hlc; dan is opnieuw waar en erbij leeg, en geeft de hele rij de nieuwe sleutels', () => {
  const K1 = { correctie: 0, laatsteEigen: 100, tijdOneDrive: KT }; let w = wachtrijNieuw(P1);
  const u1 = wachtrijErbij(w, { handelingen: [wN], klok: KT + 5000, gezien: 50 }, K1), u2 = wachtrijErbij(u1.wachtrij, { handelingen: [wZ('x')], klok: KT + 4000, gezien: 50 }, K1), u3 = wachtrijErbij(u2.wachtrij, { handelingen: [wZ('y')], klok: KT + 4500, gezien: 50 }, K1);
  return gelijk([u1.opnieuw, u1.erbij[0].h - KT, u2.opnieuw, u2.erbij, wachtrijHandelingen(u2.wachtrij, K1).map((h) => h.h - KT).join(), u3.opnieuw, u3.erbij.length, wachtrijHandelingen(u3.wachtrij, K1).map((h) => h.h - KT).join()].join(' | '), 'false | 5000 | true |  | 3999,4000 | false | 1 | 3999,4000,4500');
});
controle('willekeurige wachtrijen (AH): 150 sessies van 40 stappen met echte voorten uit de wachtlaag, blokken en een klok die heen en weer loopt; na elke stap gaat de wachtrij heen en terug zonder verschil, geeft erbij hetzelfde als de hele rij, is elke handeling wat handelingLees zou geven, en staat een wachtende eigen tekst er nooit als sleutel; een beschadigde regel zet precies zijn blok en alles erna apart', () => {
  const tel = { stappen: 0, geweigerd: 0, verwijzingen: 0, blokken: 0, opnieuw: 0, beschadigd: 0, opgegaan: 0 };
  for (let i = 0; i < 150; i++) {
    const zaad = ZAAD * 1000 + 61000 + i, r = toeval(zaad), basis = gen(r, 30), st = standNieuw(); standBijwerken(st, rondeVan(st, handelingenLees(basis, P2).hs));
    const metTijd = i % 3 === 0, K0 = () => ({ correctie: -500, laatsteEigen: 2000, tijdOneDrive: metTijd ? KT + klok + 2000 : null }); let klok = 0, w = wachtrijNieuw(P1), laag = wachtlaagVan(st, []); const gezienAl = Math.min(gezienNa(0, handelingenLees(basis, P2).hs), KT);
    for (let stap = 0; stap < 40; stap++) {
      klok += r() < 0.15 ? -r.tot(3000) : r.tot(2000); laag = wachtlaagVan(st, wachtrijHandelingen(w, K0())); // de wachtlaag van de klokstand van nu
      const kies = () => { for (;;) { const x = gen(r, 1)[0]; if (x && typeof x === 'object' && !Array.isArray(x)) { const h = Object.assign({}, x); delete h.h; delete h.p; if (h.a === 'zet' && typeof h.id === 'string' && (h.v === 'naam' || h.v === 'notitie')) { try { h.vt = wachtrijVoort(w, K0(), voortBijOpenen(recordVan(st, laag, h.id), h.v)); } catch (e) { delete h.vt; } } return h; } } };
      const typ = () => { const id = r.uit(['abc', 'abd', 'x1y2z3']), v = r.uit(['naam', 'notitie']); let vt = []; try { vt = wachtrijVoort(w, K0(), voortBijOpenen(recordVan(st, laag, id), v)); } catch (e) { if (e.soort !== 'gebruik') throw e; } return { a: 'zet', id, v, w: 'T' + stap + r.tot(9), vt }; };
      let u = null, hs = null;
      for (let poging = 0; poging < 8 && !u; poging++) {
        const een = () => (r() < 0.3 ? typ() : kies()); hs = r() < 0.15 ? [een(), een()] : [een()];
        const verzoek = { handelingen: hs, klok: KT + klok, gezien: r() < 0.6 ? gezienAl : 1500 + r.tot(100) }; if (hs.length > 1 && r() < 0.5) verzoek.aanroep = { f: 'uit', id: 'abc' };
        try { u = wachtrijErbij(w, verzoek, K0()); } catch (e) { if (e.soort !== 'gebruik') return 'ZAAD=' + zaad + ': ' + e.message; tel.geweigerd++; }
      }
      if (!u) continue;
      tel.stappen++; if (hs.length > 1) tel.blokken++; if (u.opnieuw) tel.opnieuw++;
      const alles = wachtrijHandelingen(u.wachtrij, K0()), n = hs.length;
      if (!u.opnieuw && JSON.stringify(u.erbij) !== JSON.stringify(alles.slice(alles.length - n))) return 'ZAAD=' + zaad + ': erbij wijkt af van de hele rij';
      laag = u.opnieuw ? wachtlaagVan(st, alles) : wachtlaagErbij(st, laag, u.erbij); w = u.wachtrij;
      const vol = wachtlaagVan(st, alles), ids = wachtlaagIds(st, vol);
      if (ids.join() !== wachtlaagIds(st, laag).join() || ids.some((id) => JSON.stringify(recordSchrijf(recordVan(st, vol, id))) !== JSON.stringify(recordSchrijf(recordVan(st, laag, id))))) return 'ZAAD=' + zaad + ': de wachtlaag via erbij wijkt af van de wachtlaag van de hele rij';
      const s1 = wachtrijSchrijf(w), tekst = JSON.stringify(s1), terug = wachtrijLeesP(JSON.parse(tekst), 2000);
      if (terug.reden || terug.apart || JSON.stringify(wachtrijSchrijf(terug.wachtrij)) !== tekst) return 'ZAAD=' + zaad + ': heen en terug verschilt: ' + tekst.slice(0, 300);
      if (JSON.stringify(wachtrijHandelingen(terug.wachtrij, K0())) !== JSON.stringify(alles)) return 'ZAAD=' + zaad + ': na het laden andere handelingen';
      tel.verwijzingen += (tekst.match(/"#\d+"/g) || []).length;
      const pers = wachtrijPers(w), sp = wachtrijSchrijf(pers), spTekst = JSON.stringify(sp), pTerug = wachtrijLeesP(JSON.parse(spTekst), 2000);
      if (pTerug.reden || pTerug.apart || JSON.stringify(wachtrijSchrijf(pTerug.wachtrij)) !== spTekst) return 'ZAAD=' + zaad + ': de samengeperste wachtrij is zelf geen geldige wachtrij: ' + JSON.stringify(pTerug.apart && [pTerug.apart.plek, pTerug.apart.reden]);
      if (JSON.stringify(wachtrijSchrijf(wachtrijPers(pTerug.wachtrij))) !== spTekst || wachtrijPers(pers) !== pers) return 'ZAAD=' + zaad + ': nog eens samenpersen verandert de wachtrij';
      if (sp.regels.length !== alles.length || sp.regels.some((q) => !s1.regels.some((o) => o.nr === q.nr))) return 'ZAAD=' + zaad + ': de samengeperste wachtrij heeft andere regels dan de handelingen';
      tel.opgegaan += s1.regels.length - sp.regels.length;
      for (let j = 0; j < alles.length; j++) {
        const x = JSON.parse(JSON.stringify(sp.regels[j].h).replace(/"#(\d+)"/g, (m, nr) => '"' + alles[sp.regels.findIndex((q) => q.nr === +nr)].h + '.' + P1 + '"')); x.h = alles[j].h;
        const gl = handelingLees(x, P1);
        if (gl.reden || gl.vervallen.length || gl.overgeslagen || JSON.stringify(gl.h) !== JSON.stringify(alles[j])) return 'ZAAD=' + zaad + ': regel ' + j + ' is niet wat handelingLees geeft: ' + JSON.stringify(alles[j]) + ' / ' + JSON.stringify(gl);
        if (new RegExp('"(\\d+)\\.' + P1 + '"', 'g').test(JSON.stringify(sp.regels[j].h.vt || '').replace(new RegExp('"(\\d{1,4})\\.' + P1 + '"', 'g'), ''))) return 'ZAAD=' + zaad + ': een wachtende eigen sleutel staat als sleutel in de wachtrij';
      }
    }
    const s1 = wachtrijSchrijf(w), n = s1.regels.length;
    if (n > 2) {
      const doel = r.tot(n), kapot = jsonKopie(s1), x = kapot.regels[doel], begin = kapot.regels.findIndex((q) => q.blok === x.blok), soort = r.tot(7);
      if (soort === 0) delete x.h; else if (soort === 1) x.nr = 0; else if (soort === 2) x.klok = 'x'; else if (soort === 3) x.blok = 'zz'; else if (soort === 4) x.h.a = 'raar'; else if (soort === 5) x.extra = 1; else kapot.regels[doel] = null;
      const u = wachtrijLeesP(kapot, 2000); tel.beschadigd++;
      if (u.reden || !u.apart || u.apart.plek !== begin || u.apart.ruw.length !== n - begin || JSON.stringify(wachtrijSchrijf(u.wachtrij).regels) !== JSON.stringify(s1.regels.slice(0, begin))) return 'ZAAD=' + zaad + ': een beschadigde regel ' + doel + ' (soort ' + soort + '): ' + JSON.stringify(u.apart && [u.apart.plek, u.apart.reden]) + ', verwacht vanaf ' + begin;
    }
  }
  if (process.env.METING) console.log('      meting 20: willekeurige wachtrijen: ' + JSON.stringify(tel));
  return (tel.stappen > 2500 && tel.verwijzingen > 500 && tel.blokken > 100 && tel.opnieuw > 20 && tel.beschadigd > 100 && tel.geweigerd > 100 && tel.opgegaan > 3000) || 'te weinig gezien: ' + JSON.stringify(tel);
});
controle('prestatienorm 12, een tik met 2.000 wachtende regels die niet samen te persen zijn (AH11, AI8): de regel maken, nakijken, samenpersen en bij de wachtlaag zetten kost hooguit 5 ms (de beste van twintig); een tik die opgaat in de vorige en daarmee alles opnieuw opbouwt hooguit 100 ms (de beste van tien)', () => {
  const st = LK.standNieuw(), K0 = { correctie: 0, laatsteEigen: 100 }; let w = LK.wachtrijNieuw(P1), laag = LK.wachtlaagVan(st, []);
  const doe = (h, i) => { const u = LK.wachtrijErbij(w, { handelingen: [h], klok: KT + i, gezien: 50 }, K0); w = u.wachtrij; laag = u.opnieuw ? LK.wachtlaagVan(st, LK.wachtrijHandelingen(w, K0)) : LK.wachtlaagErbij(st, laag, u.erbij); return u.opnieuw; };
  for (let i = 0; i < 1000; i++) doe({ a: 'nieuw', id: 'i' + i.toString(36).padStart(3, '0'), s: 'item', v: { lijst: 'lsa', naam: 'Actie ' + i } }, i);
  for (let i = 0; i < 1000; i++) { const id = 'i' + i.toString(36).padStart(3, '0'); doe({ a: 'zet', id, v: 'naam', w: 'Naam ' + i, vt: LK.wachtrijVoort(w, K0, LK.voortBijOpenen(LK.recordVan(st, laag, id), 'naam')) }, 1000 + i); }
  let tik = Infinity, opgaan = Infinity, opnieuw1 = null, opnieuw2 = null; const w0 = w, laag0 = laag;
  const typ = (id, tekst, i) => doe({ a: 'zet', id, v: 'naam', w: tekst, vt: LK.wachtrijVoort(w, K0, LK.voortBijOpenen(LK.recordVan(st, laag, id), 'naam')) }, i);
  for (let keer = 0; keer < 20; keer++) { w = w0; laag = laag0; const t0 = process.hrtime.bigint(); opnieuw1 = doe({ a: 'zet', id: 'i007', v: 'prio', w: 'hoog' }, 3000 + keer); tik = Math.min(tik, Number(process.hrtime.bigint() - t0) / 1e6); }
  for (let keer = 0; keer < 10; keer++) { w = w0; laag = laag0; const t0 = process.hrtime.bigint(); opnieuw2 = typ('i' + (999).toString(36).padStart(3, '0'), 'Tik ' + keer, 3000 + keer); opgaan = Math.min(opgaan, Number(process.hrtime.bigint() - t0) / 1e6); }
  if (process.env.METING) console.log('      meting 21: een tik bij 2.000 wachtende regels ' + tik.toFixed(2) + ' ms, een tik die opgaat in de vorige (alles opnieuw) ' + opgaan.toFixed(1) + ' ms, de wachtrij op het toestel ' + (JSON.stringify(LK.wachtrijSchrijf(w0)).length / 1000).toFixed(0) + ' kB');
  if (LK.wachtrijAantal(w0) !== 2000 || LK.wachtrijAantal(LK.wachtrijPers(w0)) !== 2000 || opnieuw1 !== false || opnieuw2 !== true) return 'de opzet klopt niet: ' + [LK.wachtrijAantal(w0), LK.wachtrijAantal(LK.wachtrijPers(w0)), opnieuw1, opnieuw2].join();
  return process.env.MUTATIE ? true : (tik <= 5 && opgaan <= 100) || 'een tik ' + tik.toFixed(2) + ' ms, opgaan ' + opgaan.toFixed(1) + ' ms';
});
controle('prestatienorm 13, een tik terwijl er veel wacht dat wél samen te persen is (AI8, review 27 B4): 100 keer een lijst van 300 acties versleept en 500 tikken op 200 vakjes wachten; een tik op iets anders kost hooguit 5 ms (de beste van twintig), de eerste tik na het lezen, met alles opnieuw opbouwen, hooguit 100 ms', () => {
  const ids = Array.from({ length: 300 }, (x, i) => 'i' + i.toString(36).padStart(3, '0')), regels = [], K0 = { correctie: 0, laatsteEigen: 100 }, st = LK.standNieuw();
  for (let i = 0; i < 100; i++) { const k = ids.slice(), a = i % 300, b = (i * 7 + 3) % 300, t = k[a]; k[a] = k[b]; k[b] = t; regels.push(wr(i + 1, { a: 'volgorde', o: 'lsa', ids: k })); }
  for (let i = 0; i < 500; i++) regels.push(wr(101 + i, { a: 'vink', id: 'abc', k: [['0123abcd', 1 + (i % 200), i % 2]] }));
  const w = LK.wachtrijLees(P1, wq(regels, 700), 1000).wachtrij, tik = (i) => { const t0 = process.hrtime.bigint(), u = LK.wachtrijErbij(w, { handelingen: [{ a: 'zet', id: 'abd', v: 'prio', w: i % 2 ? 'hoog' : '' }], klok: KT + 900, gezien: 50 }, K0); if (i < 0) LK.wachtlaagVan(st, LK.wachtrijHandelingen(u.wachtrij, K0)); return Number(process.hrtime.bigint() - t0) / 1e6; };
  const eerste = tik(-1); let beste = Infinity; for (let i = 0; i < 20; i++) beste = Math.min(beste, tik(i));
  const over = LK.wachtrijAantal(LK.wachtrijPers(w));
  if (process.env.METING) console.log('      meting 24: een tik bij 600 wachtende regels die samen te persen zijn (' + over + ' blijven over): de eerste ' + eerste.toFixed(2) + ' ms, daarna ' + beste.toFixed(3) + ' ms');
  if (LK.wachtrijAantal(w) !== 600 || over !== 501) return 'de opzet klopt niet: ' + LK.wachtrijAantal(w) + ', ' + over;
  return process.env.MUTATIE ? true : (beste <= 5 && eerste <= 100) || 'een tik ' + beste.toFixed(2) + ' ms, de eerste ' + eerste.toFixed(1) + ' ms';
});
controle('kern tegen de onafhankelijke referentie, de wachtrij en het samenpersen (AH, AI, AJ): op 120 willekeurige sessies geven kern en referentie bij elke stap dezelfde nieuwe wachtrij, dezelfde samengeperste wachtrij, dezelfde voort voor een verzoek, dezelfde handelingen met en zonder tijd van OneDrive en dezelfde fout; op beschadigde wachtrijen dezelfde regels, dezelfde plek en dezelfde reden', () => {
  const tel = { goed: 0, fout: 0, opnieuw: 0, opgegaan: 0, beschadigd: 0, apart: 0, vorm: 0, voort: 0, voortNr: 0, voortFout: 0, redenen: {} };
  const kern = (f) => { try { return { u: f() }; } catch (e) { return { fout: /^synckern: /.test(e.message) ? e.soort : 'andere fout: ' + e.message, oorzaak: e.oorzaak }; } };
  for (let i = 0; i < 120; i++) {
    const zaad = ZAAD * 1000 + 62000 + i, r = toeval(zaad), basis = gen(r, 30), st = standNieuw(); standBijwerken(st, rondeVan(st, handelingenLees(basis, P2).hs));
    const gezienAl = Math.min(gezienNa(0, handelingenLees(basis, P2).hs), KT); let klok = 0, w = wachtrijNieuw(P1), laag = wachtlaagVan(st, []);
    const KS2 = (metTijd) => ({ correctie: -500, laatsteEigen: 2000, tijdOneDrive: metTijd ? KT + klok + 2000 : null });
    for (let stap = 0; stap < 30; stap++) {
      klok += r() < 0.15 ? -r.tot(3000) : r.tot(2000);
      const K0 = r() < 0.05 ? r.uit([null, 7, { correctie: 'x', laatsteEigen: 5 }, { correctie: 0, laatsteEigen: 2000, tijdOneDrive: 5 }, { correctie: 0, laatsteEigen: NOODREM }, { correctie: 0, laatsteEigen: 1000 }]) : KS2(i % 3 === 0);
      const kies = () => { for (;;) { const x = gen(r, 1)[0]; if (x && typeof x === 'object' && !Array.isArray(x)) { const h = Object.assign({}, x); if (r() < 0.97) { delete h.h; delete h.p; } return h; } } };
      const typ = () => { const id = r.uit(['abc', 'abd', 'x1y2z3']), v = r.uit(['naam', 'notitie']); let vt; try { vt = wachtrijVoort(w, KS2(i % 3 === 0), voortBijOpenen(recordVan(st, laag, id), v)); } catch (e) { vt = []; } if (r() < 0.1) vt = vt.concat(r.uit([['#1'], ['#' + (1 + r.tot(40))], [sk(2000)], [sk(2001)], [sk(1500, P3)], [sk(KT * 2, P3)], ['x'], [7]])); return { a: r() < 0.1 ? 'noem' : 'zet', id, v, w: 'T' + stap + r.tot(9), vt }; };
      const een = () => (r() < 0.4 ? typ() : kies()), hs = r() < 0.15 ? [een(), een()] : r() < 0.03 ? r.uit([[], 'x', [null], [7]]) : [een()];
      const verzoek = r() < 0.02 ? r.uit([null, 7, [], {}]) : { handelingen: hs, klok: r() < 0.03 ? r.uit(['x', 1.5, null, NOODREM, NOODREM + 5]) : KT + klok, gezien: r() < 0.03 ? r.uit([-1, 'x', 1.5, NOODREM]) : r() < 0.6 ? gezienAl : 1500 + r.tot(100) };
      if (verzoek && !Array.isArray(verzoek) && typeof verzoek === 'object' && r() < 0.2) verzoek.aanroep = r.uit([{ f: 'uit', id: 'abc' }, { f: 'af', id: 'abc', datum: '2027-01-07', klaar: T1, volg: true }, { f: 'terug', id: 'abc', weg: T1 }, { f: 'af', id: 'abc' }, { f: 'raar' }, null, 7, undefined]);
      const ruwVoor = wachtrijSchrijf(w), k = kern(() => wachtrijErbij(w, verzoek, K0)), ref = REF.wachtrijErbij(P1, jsonKopie(ruwVoor), verzoek, K0), hier = 'ZAAD=' + zaad + ' stap ' + stap + ': ';
      if (k.fout || ref.fout) {
        if (k.fout !== ref.fout || k.oorzaak !== ref.oorzaak) return hier + 'erbij: kern ' + (k.fout ? k.fout + '/' + k.oorzaak : 'goed') + ', referentie ' + (ref.fout ? ref.fout + '/' + ref.oorzaak : 'goed') + ' bij ' + JSON.stringify(verzoek) + ' klokstand ' + JSON.stringify(K0);
        tel.fout++; continue;
      }
      const u = k.u, ruwNa = wachtrijSchrijf(u.wachtrij);
      if (JSON.stringify(ruwNa) !== JSON.stringify(ref.ruw)) return hier + 'de nieuwe wachtrij verschilt: ' + JSON.stringify(ruwNa.regels.slice(-2)) + ' / ' + JSON.stringify(ref.ruw.regels.slice(-2));
      if (u.opnieuw !== ref.opnieuw || JSON.stringify(u.erbij) !== JSON.stringify(ref.erbij)) return hier + 'erbij verschilt: ' + u.opnieuw + ' ' + JSON.stringify(u.erbij) + ' / ' + ref.opnieuw + ' ' + JSON.stringify(ref.erbij);
      for (const ks of [K0, KS2(true), KS2(false), { correctie: 0, laatsteEigen: 0 }]) {
        const a = kern(() => wachtrijHandelingen(u.wachtrij, ks)), kort = REF.wachtrijLees(P1, ruwNa, ks.laatsteEigen).apart, b = kort ? { fout: 'gebruik', oorzaak: undefined } : REF.wachtrijHandelingen(P1, ruwNa, ks);
        if ((a.fout || b.fout) ? (a.fout !== b.fout || a.oorzaak !== b.oorzaak) : JSON.stringify(a.u) !== JSON.stringify(b.hs)) return hier + 'de handelingen verschillen bij ' + JSON.stringify(ks) + ': ' + JSON.stringify(a.fout || a.u).slice(0, 300) + ' / ' + JSON.stringify(b.fout || b.hs).slice(0, 300);
      }
      const kp = JSON.stringify(wachtrijSchrijf(wachtrijPers(u.wachtrij))), rp = JSON.stringify(REF.wachtrijPers(P1, ruwNa, 2000));
      if (kp !== rp) return hier + 'de samengeperste wachtrij verschilt:\n  kern: ' + kp.slice(0, 900) + '\n  referentie: ' + rp.slice(0, 900);
      for (let n = 0; n < 3; n++) { // AJ2: de voort van het scherm naar de vorm voor het verzoek
        const ks = r() < 0.1 ? r.uit([null, { correctie: 0, laatsteEigen: -1 }, KS2(true), { correctie: 0, laatsteEigen: 0 }]) : K0, laagNu = kern(() => wachtlaagVan(st, wachtrijHandelingen(u.wachtrij, ks))).u;
        let voort; try { voort = voortBijOpenen(recordVan(st, laagNu || null, r.uit(['abc', 'abd', 'x1y2z3'])), r.uit(['naam', 'notitie'])); } catch (e) { voort = []; }
        if (r() < 0.15) voort = r.uit([voort.concat(['#1']), voort.concat([sk(2000)]), voort.concat([sk(2001)]), voort.concat([sk(KT + klok)]), voort.concat([sk(1500, P3), sk(KT * 2, P3)]), ['x'], [7], 'x', null, voort.concat(voort)]);
        const a = kern(() => wachtrijVoort(u.wachtrij, ks, voort)), kort = ks && Number.isSafeInteger(ks.laatsteEigen) && ks.laatsteEigen >= 0 && REF.wachtrijLees(P1, ruwNa, ks.laatsteEigen).apart, b = kort ? { fout: 'gebruik', oorzaak: undefined } : REF.wachtrijVoort(P1, ruwNa, ks, voort);
        if ((a.fout || b.fout) ? (a.fout !== b.fout || a.oorzaak !== b.oorzaak) : JSON.stringify(a.u) !== JSON.stringify(b.voort)) return hier + 'wachtrijVoort verschilt bij ' + JSON.stringify(voort) + ' en ' + JSON.stringify(ks) + ': ' + JSON.stringify(a.fout || a.u) + ' / ' + JSON.stringify(b.fout || b.voort);
        if (a.fout) tel.voortFout++; else if (a.u.some((x) => x[0] === '#')) tel.voortNr++; else tel.voort++;
      }
      tel.goed++; if (u.opnieuw) tel.opnieuw++; tel.opgegaan += ruwNa.regels.length - JSON.parse(kp).regels.length;
      laag = u.opnieuw || !u.erbij ? wachtlaagVan(st, wachtrijHandelingen(u.wachtrij, K0)) : wachtlaagErbij(st, laag, u.erbij); w = u.wachtrij;
    }
    const s1 = wachtrijSchrijf(w), n = s1.regels.length;
    for (let keer = 0; keer < 6 && n > 1; keer++) {
      const kapot = jsonKopie(s1), rommel = () => r.uit([null, 7, 'x', [], {}, -1, 1.5, '#1', true]);
      for (let slag = r() < 0.3 ? 2 : 1; slag > 0; slag--) {
        const doel = r.tot(kapot.regels.length), x = kapot.regels[doel], soort = r.tot(16);
        if (!x || typeof x !== 'object') continue;
        if (soort === 0) delete x[r.uit(['nr', 'blok', 'aantal', 'klok', 'gezien', 'h'])]; else if (soort === 1) x[r.uit(['nr', 'blok', 'aantal', 'klok', 'gezien', 'h', 'aanroep', 'extra'])] = rommel();
        else if (soort === 2) kapot.regels.splice(doel, 1); else if (soort === 3) kapot.regels.splice(doel, 0, jsonKopie(x)); else if (soort === 4) kapot.regels[doel] = rommel();
        else if (soort === 5 && x.h && typeof x.h === 'object') x.h[r.uit(['a', 'id', 'v', 'w', 'vt', 's', 'k', 'ids', 'o', 'h', 'p'])] = r.uit([null, 7, 'x', [], {}, 'naam', 'prio', ['#1'], ['#' + r.tot(60)], [sk(5)], [sk(KT * 2, P3)], [sk(KT * 2)], 'zet', 'nieuw', 'noem']);
        else if (soort === 6) x.nr = r.uit([0, x.nr + 1, x.nr - 1, kapot.volgend, kapot.volgend - 1]); else if (soort === 7) x.blok = r.uit(['b' + x.nr, 'b1', 'x', '']); else if (soort === 8) x.aantal = r.uit([1, 2, 3, 0]);
        else if (soort === 9) x.aanroep = r.uit([{ f: 'uit', id: 'abc' }, { id: 'abc', f: 'uit' }, { f: 'uit' }, { f: 'af', id: 'abc', datum: '2027', klaar: T1, volg: false }, { f: 'terug', id: 'abc', weg: 'x' }]);
        else if (soort === 10) kapot.volgend = r.uit([0, 1, x.nr, 'x', 1.5]); else if (soort === 11) { x.gezien = r.uit([0, 5, 1000]); } else if (soort === 12) x.klok = r.uit([-5, 0, 'x']);
        else if (soort === 13 && doel + 1 < kapot.regels.length) { kapot.regels[doel] = kapot.regels[doel + 1]; kapot.regels[doel + 1] = x; } else if (soort === 14) kapot.regels.length = doel; else if (x.h && Array.isArray(x.h.vt)) x.h.vt = x.h.vt.concat(r.uit([['#' + x.nr], ['#' + (x.nr + 1)], ['#1'], [sk(3, P2)], ['#01']]));
      }
      const heel = r() < 0.03 ? r.uit([null, [], { volgend: 1 }, { regels: [] }, 7]) : kapot, le = r.uit([2000, 2000, 2000, 1000, 5]), a = wachtrijLees(P1, heel, le), b = REF.wachtrijLees(P1, jsonKopie(heel), le), hier = 'ZAAD=' + zaad + ' beschadigd ' + keer + ': ';
      tel.beschadigd++;
      if (a.reden !== b.reden) return hier + 'reden kern ' + a.reden + ', referentie ' + b.reden;
      if (a.reden) { tel.vorm++; continue; }
      const ka = a.apart ? a.apart.plek + ':' + a.apart.reden + ':' + a.apart.ruw.length : 'heel', kb = b.apart ? b.apart.plek + ':' + b.apart.reden + ':' + b.apart.aantal : 'heel';
      if (ka !== kb || JSON.stringify(wachtrijSchrijf(a.wachtrij).regels) !== JSON.stringify(b.regels) || wachtrijSchrijf(a.wachtrij).volgend !== b.volgend) return hier + 'kern ' + ka + ', referentie ' + kb + ' bij ' + JSON.stringify(heel).slice(0, 600);
      if (a.apart) { tel.apart++; tel.redenen[a.apart.reden] = (tel.redenen[a.apart.reden] || 0) + 1; }
    }
  }
  if (process.env.METING) console.log('      meting 22: de wachtrij tegen de referentie: ' + JSON.stringify(tel));
  const mist = ['vorm', 'nr', 'klok', 'blok', 'handeling', 'verwijzing', 'aanroep'].filter((x) => !(tel.redenen[x] >= 8));
  return (tel.goed > 1000 && tel.fout > 200 && tel.opnieuw > 10 && tel.apart > 300 && !mist.length) || 'te weinig gezien: ' + JSON.stringify(tel);
});
/* ===== Opslag deel 2b: samenpersen (regeltabel I, AB, AI) ===== */
const wPers = (regels, volgend) => wachtrijSchrijf(wachtrijPers(wachtrijLeesP(wq(regels, volgend || 50)).wachtrij)).regels;
const wKort = (regels, volgend) => wPers(regels, volgend).map((r) => r.nr + (r.h.vt ? JSON.stringify(r.h.vt) : '')).join(' ');
const wP = (id, w) => ({ a: 'zet', id, v: 'prio', w }), wT = (id, w, vt) => ({ a: 'zet', id, v: 'naam', w, vt });
controle('samenpersen, gewone velden en de grenzen (I, AB1, AB2, AI2, AI3): twee losse zets op hetzelfde veld van hetzelfde record worden één, op de plek van de laatste met de hoogste gezien; een regel op een ander record mag ertussen staan; een andere regel op hetzelfde record, een blok, een regel met een aanroep of een volgorde niet; de wachtrij zelf verandert niet', () => {
  const blok = (nrs, id) => nrs.map((n) => Object.assign(wr(n, wP(id, 'hoog')), { blok: 'b' + nrs[0], aantal: nrs.length, klok: 9, gezien: 2 }));
  const ruw = wq([Object.assign(wr(1, wP('abc', 'hoog')), { gezien: 80 }), wr(2, wP('abc', 'laag'))], 50), w = wachtrijLeesP(ruw).wachtrij, voor = JSON.stringify(wachtrijSchrijf(w)), p = wachtrijPers(w);
  return gelijk([JSON.stringify(wachtrijSchrijf(p).regels), JSON.stringify(wachtrijSchrijf(w)) === voor, wachtrijAantal(w) + '/' + wachtrijAantal(p), wachtrijPers(w) === p, wachtrijPers(p) === p, Reflect.ownKeys(p).length + String(Object.isFrozen(p)), wachtrijSchrijf(p).volgend, foutSoort(() => wachtrijPers({})), foutSoort(() => wachtrijPers(wachtrijSchrijf(w))),
    wKort([wr(1, wP('abc', 'hoog')), wr(2, wP('abc', 'laag')), wr(3, wP('abc', ''))]), wKort([wr(1, wP('abc', 'hoog')), wr(2, wP('abd', 'hoog')), wr(3, wP('abc', 'laag'))]), wKort([wr(1, wP('abc', 'hoog')), wr(2, wP('abd', 'hoog')), wr(3, wP('abe', 'hoog')), wr(4, wP('abd', '')), wr(5, wP('abc', 'laag'))]),
    wKort([wr(1, wP('abc', 'hoog')), wr(2, { a: 'zet', id: 'abc', v: 'fav', w: '1' }), wr(3, wP('abc', 'laag'))]), wKort([wr(1, wP('abc', 'hoog')), wr(2, { a: 'noem', id: 'abc', v: 'naam', vt: ['5.' + P2] }), wr(3, wP('abc', 'laag'))]), wKort([wr(1, wP('abc', 'hoog')), wr(2, { a: 'vink', id: 'abc', k: [['0123abcd', 1, 1]] }), wr(3, wP('abc', 'laag'))]),
    wKort([wr(1, wP('abc', 'hoog'))].concat(blok([4, 5], 'abd'), [wr(6, wP('abc', 'laag'))])), wKort(blok([4, 5], 'abc').concat([wr(6, wP('abc', 'laag'))])), wKort([wr(1, wP('abc', 'hoog')), wr(2, wP('abc', 'laag'), { aanroep: { f: 'uit', id: 'abc' } })]), wKort([wr(1, wP('abc', 'hoog'), { aanroep: { f: 'uit', id: 'abc' } }), wr(2, wP('abc', 'laag'))]),
    wKort([wr(1, wP('abc', 'hoog')), wr(2, wP('abd', 'hoog'), { aanroep: { f: 'uit', id: 'abd' } }), wr(3, wP('abc', 'laag'))]), wKort([wr(1, wP('abc', 'hoog')), wr(2, { a: 'volgorde', o: 'lsa', ids: ['abd'] }), wr(3, wP('abc', 'laag'))]),
    wKort([wr(1, wN), wr(2, wP('abc', 'hoog'))]), wKort([wr(1, wP('abc', 'hoog')), wr(2, wP('abc', 'laag')), wr(3, wN)]), wKort([wr(1, wP('abc', 'hoog')), wr(2, wP('abd', 'hoog')), wr(3, wP('abd', 'laag')), wr(4, wP('abc', 'laag'))])].join(' | '),
    JSON.stringify([{ nr: 2, blok: 'b2', aantal: 1, klok: KT + 2, gezien: 80, h: { a: 'zet', id: 'abc', v: 'prio', w: 'laag' } }]) + ' | true | 2/1 | true | true | 0true | 50 | gebruik | gebruik | 3 | 2 3 | 3 4 5 | 1 2 3 | 1 2["5.' + P2 + '"] 3 | 1 2 3 | 1 4 5 6 | 4 5 6 | 1 2 | 1 2 | 1 2 3 | 1 2 3 | 1 2 | 2 3 | 3 4');
});
controle('samenpersen, tekst (I, AB3, AI4, AI5): een latere tekst die voortbouwt op de eerdere wachtende neemt hem op en erft zijn voort, ook in een ketting en ook twee versies na elkaar; zonder die verwijzing blijven het twee versies; verwijst nog een andere regel naar de eerdere (een noem, een nieuw, een regel van een blok), dan gaat hij niet op en blijft elke verwijzing kloppen; de eigen verzegelde sleutel van de eerdere blijft meetellen', () => {
  const b = (n, h) => Object.assign(wr(n, h), { blok: 'b8', aantal: 2, klok: 9, gezien: 50 });
  const erf = wachtrijLeesP(wq([wr(1, wT('abc', 'A', ['900.' + P1])), wr(2, wT('abc', 'B', ['#1']))], 9)).wachtrij, fout = (k) => { try { wachtrijHandelingen(erf, k); return 'geen fout'; } catch (e) { return e.soort; } };
  return gelijk([wKort([wr(1, wN), wr(2, wT('abc', 'A', ['#1'])), wr(3, wT('abc', 'B', ['#2'])), wr(4, wT('abc', 'C', ['#3', '7.' + P2]))]), wKort([wr(1, wT('abc', 'A', ['5.' + P2, '9.' + P2])), wr(2, wT('abc', 'B', ['#1', '5.' + P2, '10.' + P2]))]),
    wKort([wr(1, wT('abc', 'A', [])), wr(2, wT('abc', 'B', []))]), wKort([wr(1, wT('abc', 'A', [])), wr(2, wT('abc', 'B', ['5.' + P2]))]), wKort([wr(1, wT('abc', 'A', [])), wr(2, wT('abc', 'B', [])), wr(3, wT('abc', 'C', ['#1', '#2']))]), wKort([wr(1, wT('abc', 'A', [])), wr(2, { a: 'zet', id: 'abc', v: 'notitie', w: 'N', vt: [] }), wr(3, wT('abc', 'B', ['#1']))]),
    wKort([wr(1, wT('abc', 'A', ['5.' + P2])), wr(2, wT('abc', 'B', ['#1'])), wr(3, { a: 'noem', id: 'abc', v: 'naam', vt: ['#1'] }), wr(4, { a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'N', notitie: 'M' }, vt: { naam: ['#1', '#2'], notitie: ['6.' + P2] } }), b(8, wT('abc', 'X', ['#1', '#4'])), b(9, { a: 'noem', id: 'abc', v: 'naam', vt: ['#1'] })]),
    wKort([wr(1, wT('abc', 'A', ['5.' + P2])), wr(2, wT('abc', 'B', ['#1'])), wr(3, wT('abd', 'Z', [])), wr(4, wT('abc', 'C', ['#2'])), wr(5, { a: 'noem', id: 'abc', v: 'naam', vt: ['#1', '#2', '#4'] })]), wKort([wr(1, wT('abc', 'A', ['5.' + P2])), wr(2, wT('abc', 'B', ['#1'])), wr(3, wT('abd', 'Z', [])), wr(4, wT('abc', 'C', ['#2']))]),
    wKort([wr(1, wT('abc', 'A', [])), wr(2, wT('abc', 'B', ['#1'])), wr(3, { a: 'noem', id: 'abc', v: 'naam', vt: ['#1'] })]), wKort([wr(1, wT('abc', 'A', [])), wr(2, wT('abc', 'B', ['#1'])), wr(3, { a: 'noem', id: 'abc', v: 'naam', vt: ['#2'] })]),
    wKort([wr(1, wT('abc', 'A', ['5.' + P2])), wr(2, wT('abc', 'B', ['#1', '7.' + P2]))]), wKort([wr(1, wN)].concat([2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => wr(n, wT('abd', 't' + n, []))), [wr(11, wT('abd', 'A', ['#9'])), wr(12, wT('abd', 'B', ['#11', '#10'])), wr(13, { a: 'noem', id: 'abd', v: 'naam', vt: ['#9', '#10'] })])).split(' ').slice(-2).join(' '),
    wKort([wr(1, wT('abc', 'A', [])), wr(2, wT('abc', 'B', ['#1'])), wr(3, { a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'N' }, vt: { naam: ['#1'] } })]), wKort([wr(1, wT('abc', 'A', [])), wr(2, wT('abc', 'B', ['#1'])), wr(3, wT('abc', 'C', ['#2'])), wr(4, { a: 'noem', id: 'abc', v: 'naam', vt: ['#1'] })]),
    wKort([wr(1, wT('abc', 'A', [])), wr(2, wT('abc', 'B', ['#1'])), wr(3, wT('abc', 'C', ['#1', '#2']))]), wKort([wr(1, wT('abc', 'A', ['5.' + P2])), wr(2, wT('abc', 'B', ['#1'])), wr(3, wT('abc', 'C', ['#1', '#2'])), wr(4, wT('abc', 'D', ['#1', '#2', '#3']))]), wKort([wr(1, wT('abc', 'A', [])), wr(2, wT('abc', 'B', ['#1'])), wr(3, wT('abc', 'C', ['#1', '#2'])), wr(4, { a: 'noem', id: 'abc', v: 'naam', vt: ['#1'] })]),
    wKort([wr(1, wN), wr(2, { a: 'nieuw', id: 'abc', s: 'item', v: { naam: 'N2' }, vt: { naam: ['#1'] } }), wr(3, wT('abc', 'B', ['#2']))]), fout({ correctie: 0, laatsteEigen: 900 }), fout({ correctie: 0, laatsteEigen: 899 }), JSON.stringify(wachtrijHandelingen(erf, { correctie: 0, laatsteEigen: 900 }).map((h) => h.vt))].join(' | '),
    '1 4["7.' + P2 + '","#1"] | 2["10.' + P2 + '","5.' + P2 + '","9.' + P2 + '"] | 1 2 | 1 2["5.' + P2 + '"] | 3 | 1 2 3["#1"] | 1["5.' + P2 + '"] 2["#1"] 3["#1"] 4{"naam":["#1","#2"],"notitie":["6.' + P2 + '"]} 8["#1","#4"] 9["#1"]'
    + ' | 1["5.' + P2 + '"] 2["#1"] 3 4["#2"] 5["#1","#2","#4"] | 3 4["5.' + P2 + '"] | 1 2["#1"] 3["#1"] | 2 3["#2"] | 2["5.' + P2 + '","7.' + P2 + '"] | 12["#9","#10"] 13["#9","#10"] | 1 2["#1"] 3{"naam":["#1"]} | 1 3["#1"] 4["#1"] | 3 | 4["5.' + P2 + '"] | 1 3["#1"] 4["#1"] | 1 2{"naam":["#1"]} 3["#2"] | geen fout | gebruik | [["900.' + P1 + '"]]');
});
controle('samenpersen, vink en volgorde (AB5, AI7, AJ1, besluit 27-1): een losse vink gaat alleen op in een latere vink op hetzelfde record die al zijn vakjes ook noemt; een losse volgorde gaat alleen op in een losse volgorde direct erna met dezelfde ouder waarin elk id van de eerdere staat', () => {
  const V = (id, k) => ({ a: 'vink', id, k }), O = (o, ids) => ({ a: 'volgorde', o, ids }), veel = (van, n) => Array.from({ length: n }, (x, i) => [('0000000' + (van + i).toString(16)).slice(-8), 1, 1]);
  const kv = (regels) => wPers(regels).map((r) => r.nr + ':' + (r.h.k ? r.h.k.map((x) => x[0].slice(-2) + x[1] + x[2]).join() : r.h.ids ? r.h.ids.join() : '')).join(' ');
  return gelijk([kv([wr(1, V('abc', [['0123abcd', 1, 1], ['0123abcd', 2, 0], ['0123abce', 1, 0]])), wr(2, V('abc', [['0123abcd', 2, 1], ['0123abcd', 3, 0], ['0123abce', 1, 1]]))]), kv([wr(1, V('abc', [['0123abcd', 1, 1]])), wr(2, V('abc', [['0123abcd', 1, 0]])), wr(3, V('abc', [['0123abcd', 2, 1]]))]),
    kv([wr(1, V('abc', [['0123abcd', 1, 1]])), wr(2, V('abd', [['0123abcd', 1, 0]]))]), kv([wr(1, V('abc', [['0123abcd', 1, 1]])), wr(2, wP('abc', 'hoog')), wr(3, V('abc', [['0123abcd', 1, 0]]))]),
    wPers([wr(1, V('abc', veel(0, 500))), wr(2, V('abc', veel(0, 999)))]).map((r) => r.nr + ':' + r.h.k.length).join(), wPers([wr(1, V('abc', veel(0, 500))), wr(2, V('abc', veel(1, 500)))]).map((r) => r.nr + ':' + r.h.k.length).join(), kv([wr(1, V('abc', [['0123abcd', 1, 1], ['0123abcd', 2, 1]])), wr(2, V('abc', [['0123abcd', 2, 0], ['0123abcd', 1, 0], ['0123abce', 1, 1]]))]), kv([wr(1, V('abc', [['0123abcd', 1, 1]])), wr(2, V('abc', [['0123abce', 1, 1]]))]),
    kv([wr(1, O('lsa', ['abc', 'abd'])), wr(2, O('lsa', ['abd', 'abe', 'abc']))]), kv([wr(1, O('lsa', ['abc', 'abd'])), wr(2, O('lsa', ['abc']))]), kv([wr(1, O('lsa', ['abc'])), wr(2, O('lsb', ['abc']))]), kv([wr(1, O('lsa', ['abc'])), wr(2, O('lsa', ['abc', 'abd'])), wr(3, O('lsa', ['abd', 'abc']))]), kv([wr(1, O('lsa', ['abc', 'abd'])), wr(2, O('lsa', ['abe'])), wr(3, O('lsa', ['abc', 'abd', 'abe']))]),
    wKort([wr(1, O('lsa', ['abc'])), wr(2, wP('abx', 'hoog')), wr(3, O('lsa', ['abc']))]), wKort([wr(1, O('lsa', ['abc'])), wr(2, O('lsa', ['abc']), { aanroep: { f: 'uit', id: 'abc' } })]), wKort([wr(1, O('lsa', ['abc']), { aanroep: { f: 'uit', id: 'abc' } }), wr(2, O('lsa', ['abc']))]), wKort([wr(1, wP('abc', 'hoog')), wr(2, O('lsa', ['abd'])), wr(3, O('lsa', ['abd'])), wr(4, wP('abc', 'laag'))])].join(' | '),
    '1:cd11,cd20,ce10 2:cd21,cd30,ce11 | 2:cd10 3:cd21 | 1:cd11 2:cd10 | 1:cd11 2: 3:cd10 | 2:999 | 1:500,2:500 | 2:cd10,cd20,ce11 | 1:cd11 2:ce11 | 2:abd,abe,abc | 1:abc,abd 2:abc | 1:abc 2:abc | 3:abd,abc | 3:abc,abd,abe | 1 2 3 | 1 2 | 1 2 | 1 3 4');
});
controle('samenpersen verandert de uitkomst niet (AB, AI9, AJ1): op 150 willekeurige sessies geeft de samengeperste wachtrij op een stand dezelfde waarden, vakjes, geldende teksten en andere versies als de wachtrij regel voor regel (uitgerekend door de onafhankelijke referentie), met en zonder tijd van OneDrive, ook als een ander toestel handelingen heeft met een sleutel tussen de eigen sleutels of erboven', () => {
  const tel = { sessies: 0, regels: 0, opgegaan: 0, velden: 0, tussen: 0, erboven: 0, verschoven: 0 };
  for (let i = 0; i < 150; i++) {
    const zaad = ZAAD * 1000 + 63000 + i, r = toeval(zaad), basis = handelingenLees(gen(r, 30), P2).hs, gezienAl = Math.min(gezienNa(0, basis), KT - 1), st = standNieuw(); standBijwerken(st, rondeVan(st, basis));
    if (gezienNa(0, basis) > KT - 1) continue; // een basis met een sleutel boven de klok: de eigenschap vraagt een stand onder gezien
    let klok = 0, w = wachtrijNieuw(P1), laag = wachtlaagVan(st, []), gezien = gezienAl, vorigeH = null; const K0 = (metTijd) => ({ correctie: -500, laatsteEigen: gezienAl, tijdOneDrive: metTijd ? KT + klok + 2000 : null });
    for (let stap = 0; stap < 40; stap++) {
      klok += i % 2 ? 1 + r.tot(2000) : r() < 0.15 ? -r.tot(3000) : r.tot(2000); if (i % 2 === 0 && r() < 0.1) gezien += r.tot(50); // de oneven sessies hebben een klok die gewoon loopt: dan verschuift samenpersen geen sleutel
      const id = () => r.uit(['abc', 'abd', 'x1y2z3', 'lsa']), kies = () => { for (;;) { const x = gen(r, 1)[0]; if (x && typeof x === 'object' && !Array.isArray(x)) { const h = Object.assign({}, x); delete h.h; delete h.p; delete h.vt; if (r() < 0.7 && h.id) h.id = id(); return h; } } };
      const typ = () => { const d = id(), v = r.uit(['naam', 'notitie']); let vt = []; try { vt = wachtrijVoort(w, K0(false), voortBijOpenen(recordVan(st, laag, d), v)); } catch (e) { vt = []; } if (r() < 0.15) vt = []; return { a: 'zet', id: d, v, w: 'T' + stap + r.tot(9), vt }; };
      const een = () => { const x = r(); return x < 0.35 ? typ() : x < 0.5 ? { a: 'vink', id: id(), k: [[r.uit(['0123abcd', '0123abce']), 1 + r.tot(3), r.tot(2)]] } : x < 0.6 ? { a: 'volgorde', o: 'lsa', ids: r.uit([['abc'], ['abc', 'abd'], ['abd', 'abc', 'x1y2z3']]) } : x < 0.75 ? { a: 'zet', id: id(), v: r.uit(['prio', 'fav']), w: r.uit(['', 'hoog', '1']) } : kies(); };
      let u = null;
      const weer = () => { const h = Object.assign({}, vorigeH); if (h.a === 'zet' && isTekstveld(h.v)) { h.w = 'W' + stap; try { h.vt = wachtrijVoort(w, K0(false), voortBijOpenen(recordVan(st, laag, h.id), h.v)); } catch (e) { h.vt = []; } } else if (h.a === 'zet') h.w = r.uit(['', 'hoog', '1']); return h; };
      for (let poging = 0; poging < 6 && !u; poging++) { const hs = vorigeH && r() < 0.4 ? [weer()] : r() < 0.1 ? [een(), een()] : [een()], verzoek = { handelingen: hs, klok: KT + klok, gezien }; if (r() < 0.05) verzoek.aanroep = { f: 'uit', id: 'abc' }; try { u = wachtrijErbij(w, verzoek, K0(false)); } catch (e) { if (e.soort !== 'gebruik') return 'ZAAD=' + zaad + ': ' + e.message; } }
      if (!u) continue;
      w = u.wachtrij; laag = wachtlaagVan(st, wachtrijHandelingen(w, K0(false))); { const laatste = wachtrijSchrijf(w).regels; vorigeH = laatste[laatste.length - 1].h; if (vorigeH.vt) vorigeH = Object.assign({}, vorigeH, { vt: [] }); }
    }
    const ruw = wachtrijSchrijf(w), pers = wachtrijSchrijf(wachtrijPers(w)); tel.sessies++; tel.regels += ruw.regels.length; tel.opgegaan += ruw.regels.length - pers.regels.length;
    for (const metTijd of [false, true]) {
      const los = REF.wachtrijHandelingenLos(P1, ruw, K0(metTijd)); if (los.fout) return 'ZAAD=' + zaad + ': de referentie geeft ' + los.fout;
      const s1 = standNieuw(), s2 = standNieuw(); for (const s of [s1, s2]) standBijwerken(s, rondeVan(s, basis));
      const gl = handelingenLees(los.hs, P1); if (gl.hs.length !== los.hs.length) return 'ZAAD=' + zaad + ': een handeling van de referentie vervalt';
      const geperstH = wachtrijHandelingen(w, K0(metTijd)), eigenH = los.hs.map((h) => h.h), laag1 = Math.min.apply(null, eigenH.concat([KT])), hoog1 = Math.max.apply(null, eigenH.concat(geperstH.map((h) => h.h), [KT])), bezet = new Set(), ander = [];
      const losOpNr = new Map(ruw.regels.map((q, n) => [q.nr, eigenH[n]])), verschoven = pers.regels.some((q, n) => losOpNr.get(q.nr) !== geperstH[n].h); if (verschoven) tel.verschoven++; // AI1: minder regels, dus soms andere sleutels; dan alleen erboven
      for (let n = 0; n < 12; n++) {
        const boven = verschoven || r() < 0.25, mik = !boven && ruw.regels.length && r() < 0.6 ? r.tot(ruw.regels.length) : -1, q = mik < 0 ? null : ruw.regels[mik].h; // gemikt: vlak na een eigen regel, op hetzelfde vakje, veld of dezelfde ouder
        const h = boven ? hoog1 + 1 + r.tot(5000) : q ? eigenH[mik] + r.tot(3) : laag1 + r.tot(hoog1 - laag1 + 1), d = r.uit(['abc', 'abd', 'x1y2z3', 'lsa']), x = r(); if (bezet.has(h)) continue; bezet.add(h); if (boven) tel.erboven++; else tel.tussen++;
        const raak = !q ? null : q.a === 'vink' ? { a: 'vink', id: q.id, k: [[q.k[0][0], q.k[0][1], r.tot(2)]] } : q.a === 'volgorde' ? { a: 'volgorde', o: q.o, ids: r.uit([['abd'], ['abd', 'abc'], ['x1y2z3', 'abc', 'abd']]) } : q.a !== 'zet' ? null : q.v === 'naam' || q.v === 'notitie' ? { a: 'zet', id: q.id, v: q.v, w: 'A' + n, vt: [] } : q.v === 'prio' ? { a: 'zet', id: q.id, v: 'prio', w: r.uit(['', 'hoog']) } : q.v === 'fav' ? { a: 'zet', id: q.id, v: 'fav', w: r.uit(['', '1']) } : null;
        ander.push(Object.assign({ h }, raak || (x < 0.35 ? { a: 'vink', id: d, k: [[r.uit(['0123abcd', '0123abce']), 1 + r.tot(3), r.tot(2)]] } : x < 0.55 ? { a: 'volgorde', o: 'lsa', ids: r.uit([['abd'], ['abd', 'abc'], ['x1y2z3', 'abc', 'abd']]) } : x < 0.68 ? { a: 'zet', id: d, v: 'prio', w: r.uit(['', 'hoog']) } : x < 0.8 ? { a: 'zet', id: d, v: 'fav', w: r.uit(['', '1']) } : { a: 'zet', id: d, v: r.uit(['naam', 'notitie']), w: 'A' + n, vt: [] })));
      }
      ander.sort((x, y) => x.h - y.h); const ga = handelingenLees(ander, P3).hs, eerst = r() < 0.5; if (ga.length !== ander.length) return 'ZAAD=' + zaad + ': een handeling van het andere toestel vervalt ';
      if (eerst) for (const s of [s1, s2]) standBijwerken(s, rondeVan(s, ga));
      standBijwerken(s1, rondeVan(s1, gl.hs)); standBijwerken(s2, rondeVan(s2, wachtrijHandelingen(w, K0(metTijd))));
      if (!eerst) for (const s of [s1, s2]) standBijwerken(s, rondeVan(s, ga));
      const m1 = momentopname(s1), m2 = momentopname(s2), beeld = (rec) => veldNamen(rec).map((v) => { tel.velden++; return v + '=' + JSON.stringify(veldWaarde(rec, v)) + (isTekstveld(v) ? '/' + JSON.stringify(andereVersies(rec, v).map((e) => e[0]).sort()) : ''); }).join(' ; ');
      if (Array.from(m1.keys()).sort().join() !== Array.from(m2.keys()).sort().join()) return 'ZAAD=' + zaad + ': andere records';
      for (const [d, rec] of m1) if (beeld(rec) !== beeld(m2.get(d))) return 'ZAAD=' + zaad + (metTijd ? ' met tijd' : '') + ': record ' + d + ' verschilt:\n  los:    ' + beeld(rec) + '\n  geperst: ' + beeld(m2.get(d)) + '\n  wachtrij: ' + JSON.stringify(ruw.regels.filter((q) => q.h.id === d || q.h.a === 'volgorde').map((q) => [q.nr, q.aantal, q.h]));
    }
  }
  if (process.env.METING) console.log('      meting 23: samenpersen, de uitkomst: ' + JSON.stringify(tel));
  return (tel.sessies > 80 && tel.opgegaan > 600 && tel.regels > 3 * tel.opgegaan / 2 && tel.tussen > 700 && tel.erboven > 300) || 'te weinig gezien: ' + JSON.stringify(tel);
});
const WACHTEND = ['sleutelVan', 'sleutelTekst', 'sleutelLees', 'sleutelHoger', 'codepuntHoger', 'utf8Bytes', 'profielGeldig', 'hlcGeldig', 'idGeldig', 'vraagIdVorm', 'veldnaamGeldig', 'isTekstveld', 'periodeVorm', 'waardeGeldig',
  'handelingLees', 'handelingenLees', 'regelToe', 'standNieuw', 'rondeVan', 'standBijwerken', 'wachtlaagVan', 'wachtlaagErbij', 'recordVan', 'momentopname', 'isVolledig', 'veldWaarde', 'veldSleutel', 'veldNamen',
  'andereVersies', 'getoondeVersies', 'voortBijOpenen', 'genoemdeSleutels', 'regelHash', 'regelMetVakje', 'vakjesVanTekst', 'getoondeVakjes', 'tekstMetGetoond', 'vakjesBasis', 'notitieOpenen', 'vinkBijTik', 'vinkBijOpslaan',
  'alleenVakjesAnders', 'isLevend', 'boomVan', 'boomPlaats', 'boomKinderen', 'boomInBeeld', 'boomGeldigePlek', 'isAfgerond', 'keerAlGedaan', 'herhaalAfronden', 'herhaalTerug', 'herhaalUit', 'herhaalt', 'logbestandLees', 'hlcVoorlopig', 'gezienNa', 'begrens', 'recordSchrijf', 'recordMaak', 'stukTekst', 'stukLees', 'stukVan', 'standTelling', 'wachtlaagIds', 'wachtrijNieuw', 'wachtrijLees', 'wachtrijSchrijf', 'wachtrijAantal', 'wachtrijHandelingen', 'wachtrijErbij', 'wachtrijPers', 'wachtrijVoort', 'herhaalVolgende', 'wachtrijOpnieuw', 'wachtrijVorm', 'wachtrijTerugtik'];
controle('twee vinks en een vink van een ander toestel ertussen (AJ1, besluit 27-1): eerst het ene vakje, een dag later het andere; een ander toestel zet het eerste vakje daartussen aan en weer uit; de twee regels blijven twee en de uitkomst is die van regel voor regel', () => {
  const basis = [{ a: 'nieuw', id: 'lsa', s: 'lijst', v: {}, h: 1 }, { a: 'nieuw', id: 'abc', s: 'item', v: { lijst: 'lsa', naam: 'Paklijst', notitie: '[ ] paspoort\n[ ] oplader' }, h: 90 }], UUR = 3600000;
  const st0 = () => { const st = standNieuw(); standBijwerken(st, rondeVan(st, handelingenLees(basis, P2).hs)); return st; };
  const vakjes = vakjesVanTekst(veldWaarde(recordVan(st0(), null, 'abc'), 'notitie')), k = (i, aan) => [[vakjes[i].regel, vakjes[i].volgnr, aan]];
  const ruw = wq([wr(1, { a: 'vink', id: 'abc', k: k(0, 1) }, { klok: KT, gezien: 90 }), wr(2, { a: 'vink', id: 'abc', k: k(1, 1) }, { klok: KT + 23 * UUR, gezien: 90 })], 3);
  const ander = [{ a: 'vink', id: 'abc', k: k(0, 1), h: KT + 2 * UUR }, { a: 'vink', id: 'abc', k: k(0, 0), h: KT + 2 * UUR + 60000 }], w = wachtrijLeesP(ruw).wachtrij;
  const uitkomst = (eigen) => { const st = st0(); standBijwerken(st, rondeVan(st, handelingenLees(ander, P2).hs)); standBijwerken(st, rondeVan(st, eigen)); const r = recordVan(st, null, 'abc'); return veldNamen(r).filter((v) => v.startsWith('vink.')).map((v) => veldWaarde(r, v)).join(); };
  const samen = wachtrijHandelingen(w, KS), los = handelingenLees(ruw.regels.map((r) => Object.assign({ h: r.klok }, r.h)), P1).hs;
  return gelijk([samen.length, samen.map((h) => h.h - KT).join(), uitkomst(samen), uitkomst(los)].join(' | '), '2 | 0,82800000 | ,1 | ,1');
});
controle('twee vensters op één notitie (AJ2, AJ3, besluit 27-2): venster A toont v2 en houdt het volgnummer vast; venster B slaat v3 op, die v2 opneemt; A slaat daarna op met zijn volgnummer: v2 staat weer los, beide teksten blijven naast elkaar en opnieuw is waar; de sleutel van toen wordt geweigerd', () => {
  const basis = [{ a: 'nieuw', id: 'lsa', s: 'lijst', v: {}, h: 1 }, { a: 'nieuw', id: 'abc', s: 'item', v: { lijst: 'lsa', naam: 'Boodschappen', notitie: 'v0' }, h: 90 }], uit = [];
  for (const gezien of [KT + 500000, 500]) {
    const K0 = { correctie: 0, laatsteEigen: 400 }, st = standNieuw(); standBijwerken(st, rondeVan(st, handelingenLees(basis, P2).hs));
    let w = wachtrijNieuw(P1), laag = wachtlaagVan(st, []), i = 0, u = null;
    const doe = (h) => { u = wachtrijErbij(w, { handelingen: [h], klok: KT + 1000 * i++, gezien }, K0); w = u.wachtrij; laag = u.opnieuw ? wachtlaagVan(st, wachtrijHandelingen(w, K0)) : wachtlaagErbij(st, laag, u.erbij); };
    const nu = () => recordVan(st, laag, 'abc'), notitie = (tekst, vt) => ({ a: 'zet', id: 'abc', v: 'notitie', w: tekst, vt }), open = () => wachtrijVoort(w, K0, voortBijOpenen(nu(), 'notitie'));
    doe(notitie('[ ] melk v1', open()));
    const v = vakjesVanTekst(veldWaarde(nu(), 'notitie'))[0]; doe({ a: 'vink', id: 'abc', k: [[v.regel, v.volgnr, 1]] });
    doe(notitie('[ ] melk v2', open()));
    const sleutelA = voortBijOpenen(nu(), 'notitie'), voortA = open();
    doe(notitie('[ ] melk v3', open()));
    const regels3 = wachtrijSchrijf(wachtrijPers(w)).regels.map((r) => r.nr).join('');
    let oud; try { wachtrijErbij(w, { handelingen: [notitie('[ ] melk v2 en brood', sleutelA)], klok: KT + 9000, gezien }, K0); oud = 'aangenomen'; } catch (e) { oud = e.soort; }
    doe(notitie('[ ] melk v2 en brood', voortA));
    const vers = wachtlaagVan(st, wachtrijHandelingen(w, K0)), beeld = (l) => { const r = recordVan(st, l, 'abc'); return veldWaarde(r, 'notitie') + '+' + andereVersies(r, 'notitie').map((e) => e[0]).join('+'); };
    uit.push([JSON.stringify(voortA), regels3, oud, u.opnieuw, wachtrijSchrijf(wachtrijPers(w)).regels.map((r) => r.nr).join(''), beeld(laag), beeld(laag) === beeld(vers)].join(' '));
  }
  return gelijk(uit.join(' | '), '["#3"] 124 gebruik true 12345 [ ] melk v2 en brood+[ ] melk v3 true | ["#3"] 124 gebruik true 12345 [ ] melk v2 en brood+[ ] melk v3 true');
});
controle('opnieuw als een eerdere regel weer los komt (AJ3, review 27 B1): regel 2 nam regel 1 op; regel 4 verwijst naar 1 en neemt 3 op: het aantal en de sleutels per plek blijven gelijk, de regels niet; opnieuw is waar en de wachtlaag is die van de hele rij, met een klok die achterloopt, begrensd is en gewoon loopt; ook als één nieuwe regel twee eerdere opneemt', () => {
  const zet = (w, vt) => ({ a: 'zet', id: 'abc', v: 'naam', w, vt }), uit = [];
  for (const geval of ['achter', 'voor', 'gewoon']) {
    const gezien = geval === 'achter' ? KT + 100000 : 500, klok = (i) => KT + (geval === 'voor' ? 9000000 + i * 1000 : i * 1000), K0 = { correctie: 0, laatsteEigen: 400, tijdOneDrive: geval === 'voor' ? KT : null };
    const st = standNieuw(); standBijwerken(st, rondeVan(st, handelingenLees([{ a: 'nieuw', id: 'lsa', s: 'lijst', v: {}, h: 1 }, { a: 'nieuw', id: 'abc', s: 'item', v: { lijst: 'lsa', naam: 'Basis' }, h: 90 }], P2).hs));
    let w = wachtrijNieuw(P1), laag = wachtlaagVan(st, []), i = 0, u = null;
    const doe = (h) => { u = wachtrijErbij(w, { handelingen: [h], klok: klok(i++), gezien }, K0); w = u.wachtrij; laag = u.opnieuw ? wachtlaagVan(st, wachtrijHandelingen(w, K0)) : wachtlaagErbij(st, laag, u.erbij); };
    const beeld = (l) => { const r = recordVan(st, l, 'abc'); return veldWaarde(r, 'naam') + '+' + andereVersies(r, 'naam').map((e) => e[0]).join('+'); };
    doe(zet('A', ['90.' + P2])); doe(zet('B', ['#1'])); doe(zet('M', [])); doe(zet('N', ['#1', '#3']));
    uit.push([u.opnieuw, wachtrijSchrijf(wachtrijPers(w)).regels.map((r) => r.nr).join(''), beeld(laag), beeld(laag) === beeld(wachtlaagVan(st, wachtrijHandelingen(w, K0)))].join(' '));
  }
  const twee = wachtrijLeesP(wq([wr(1, { a: 'vink', id: 'abc', k: [['0123abcd', 1, 1]] }), wr(2, { a: 'vink', id: 'abc', k: [['0123abcd', 2, 1]] })], 3)).wachtrij; // één nieuwe regel neemt er twee op
  const u2 = wachtrijErbij(twee, { handelingen: [{ a: 'vink', id: 'abc', k: [['0123abcd', 1, 0], ['0123abcd', 2, 0]] }], klok: KT + 9, gezien: 60 }, KS);
  uit.push([u2.opnieuw, u2.erbij, wachtrijSchrijf(wachtrijPers(u2.wachtrij)).regels.map((r) => r.nr).join('')].join(' '));
  return gelijk(uit.join(' | '), 'true 124 N+B true | true 124 N+B true | true 124 N+B true | true  3');
});
controle('een verwijzing vanuit een blok telt mee (AI5, review 27 B5): regel 2 bouwt voort op regel 1, een regel in een blok erna noemt regel 1 ook; dan blijft regel 1 staan, en de samengeperste wachtrij wordt gewoon weer aangenomen', () => {
  const ruw = wq([wr(1, wZ('Een')), wr(2, wZ('Twee', ['#1'])), wr(3, wP('abc', 'hoog'), { blok: 'b3', aantal: 2, aanroep: { f: 'uit', id: 'abc' } }), wr(4, { a: 'noem', id: 'abc', v: 'naam', vt: ['#1'] }, { blok: 'b3', aantal: 2, klok: KT + 3 })], 9);
  const w = wachtrijLeesP(ruw).wachtrij, p = wachtrijSchrijf(wachtrijPers(w));
  return gelijk([p.regels.map((r) => r.nr + JSON.stringify(r.h.vt || '')).join(' '), wLees(p), wachtrijHandelingen(w, { correctie: 0, laatsteEigen: 1000 }).length].join(' | '), '1"" 2["#1"] 3"" 4["#1"] | goed4 | 4');
});
controle('wat de wachtrij teruggeeft is niet te veranderen (AJ6, review 27 B2): alles wat wachtrijHandelingen, wachtrijErbij, wachtrijSchrijf en wachtrijVoort geven is tot op de bodem bevroren of een eigen kopie; schrijven erin verandert de wachtrij niet, ook niet de voort van een samengeperste tekst', () => {
  const K0 = { correctie: 0, laatsteEigen: 100 }, ruw = wq([wr(1, wN), wr(2, wZ('Twee', ['40.' + P2])), wr(3, wZ('Drie', ['#2', '41.' + P2])), wr(4, { a: 'vink', id: 'abc', k: [['0123abcd', 1, 1]] }), wr(5, { a: 'volgorde', o: 'lsa', ids: ['abc', 'abd'] }), wr(6, { a: 'nieuw', id: 'abd', s: 'item', v: { lijst: 'lsa', naam: 'x' }, vt: { naam: ['#3'] } })], 9);
  const w = wachtrijLeesP(ruw).wachtrij, beeld = () => JSON.stringify([wachtrijHandelingen(w, K0), wachtrijSchrijf(w), wachtrijSchrijf(wachtrijPers(w))]), voor = beeld();
  let dicht = 0, open = 0;
  const kras = (x, diep) => { if (!x || typeof x !== 'object' || diep > 8) return; if (Object.isFrozen(x)) dicht++; else open++; for (const k of Object.keys(x)) { kras(x[k], diep + 1); try { x[k] = 'kras'; } catch (e) { /* bevroren */ } } try { if (Array.isArray(x)) x.push('kras'); else x.kras = 1; } catch (e) { /* bevroren */ } };
  const u = wachtrijErbij(w, { handelingen: [wZ('Vier', ['#3'])], klok: KT + 50, gezien: 60 }, K0), na = JSON.stringify(wachtrijHandelingen(u.wachtrij, K0));
  kras(wachtrijHandelingen(w, K0), 0); const bevroren = dicht + '/' + open; kras(wachtrijSchrijf(w), 0); kras(wachtrijSchrijf(wachtrijPers(w)), 0); kras(wachtrijVoort(w, K0, ['40.' + P2]), 0); kras(u.erbij, 0); kras(wachtrijHandelingen(u.wachtrij, K0), 0);
  return gelijk([beeld() === voor, JSON.stringify(wachtrijHandelingen(u.wachtrij, K0)) === na, open > 0, /\/0$/.test(bevroren)].join(' | '), 'true | true | true | true');
});
controle('de randen van de wachtrij (AJ4, AJ5, AJ6, review 27 K1–K3): bij de samengeperste wachtrij komt geen regel; een klok of gezien op of boven de noodrem is `klok` bij lezen en een noodrem bij erbij; meer dan een miljoen regels is `vorm`; `a` en `f` worden één keer gelezen; wachtrijVoort laat andermans en verstuurde sleutels staan en weigert wat geen sleutel van deze wachtrij is', () => {
  const K0 = { correctie: 0, laatsteEigen: 100 }, w = wachtrijLeesP(wq([wr(1, wN), wr(2, wZ('Twee')), wr(3, wZ('Drie'))], 9)).wachtrij, fout = (f) => { try { f(); return 'geen fout'; } catch (e) { return e.soort + (e.oorzaak ? ':' + e.oorzaak : ''); } };
  const sl = wachtrijHandelingen(w, K0).map((h) => h.h + '.' + P1), wissel = (naam, waarden) => { let n = 0; const o = { get [naam]() { return waarden[Math.min(n++, waarden.length - 1)]; } }; Object.defineProperty(o, 'n', { value: () => n }); return o; };
  const ha = wissel('a', ['zet', 'nieuw']), h1 = Object.assign(ha, { id: 'abc', v: 'prio', w: 'hoog' }), fa = wissel('f', ['uit', 'af']), a1 = Object.assign(fa, { id: 'abc' });
  const viaA = wLees(wq([wr(1, wN), Object.assign(wr(2, null), { h: h1 })], 9)), viaF = wLees(wq([wr(1, wN), wr(2, wP('abc', 'hoog'), { aanroep: a1 })], 9));
  return gelijk([fout(() => wachtrijErbij(wachtrijPers(w), { handelingen: [wZ('x')], klok: KT + 9, gezien: 60 }, K0)), fout(() => wachtrijErbij(w, { handelingen: [wZ('x')], klok: NOODREM, gezien: 60 }, K0)), fout(() => wachtrijErbij(w, { handelingen: [wZ('x')], klok: NOODREM - 1, gezien: 60 }, K0)),
    wLees(wq([wr(1, wN, { klok: NOODREM })], 9)), wLees(wq([wr(1, wN, { klok: NOODREM - 1 })], 9)), wLees(wq([wr(1, wN, { gezien: NOODREM })], 9)), wLees(wq([wr(1, wN, { gezien: NOODREM - 1 })], 9)),
    wLees({ volgend: 5, regels: { length: 1000001 } }), wLees({ volgend: 5, regels: Array(1000001) }), viaA + ha.n(), viaF + fa.n(),
    JSON.stringify(wachtrijVoort(w, K0, ['40.' + P2, '100.' + P1, sl[1], sl[2], NOODREM + '.' + P2])), fout(() => wachtrijVoort(w, K0, [(+sl[2].split('.')[0] + 1) + '.' + P1])), fout(() => wachtrijVoort(w, K0, [(+sl[0].split('.')[0] - 1) + '.' + P1])), fout(() => wachtrijVoort(w, K0, ['#1'])), fout(() => wachtrijVoort(w, K0, 'x')), fout(() => wachtrijVoort({}, K0, [])),
    fout(() => wachtrijVoort(w, { correctie: 0, laatsteEigen: -1 }, [])), JSON.stringify(wachtrijVoort(wachtrijPers(w), K0, [sl[2]])), Object.isFrozen(wachtrijVoort(w, K0, []))].join(' | '),
    'gebruik | noodrem:klok | geen fout | 0:klok:1/0 | goed1 | 0:klok:1/0 | goed1 | vorm | vorm | goed21 | goed21 | ["40.' + P2 + '","100.' + P1 + '","#2","#3","' + NOODREM + '.' + P2 + '"] | gebruik | gebruik | gebruik | gebruik | gebruik | gebruik | ["#3"] | true');
});
/* ===== Opslag deel 2c: opnieuw uitrekenen (regeltabel AL) ===== */
/* Een toestel dat tikt, afrondt en ophaalt: de stand, de wachtrij en wat er bij het laatste opnieuw uitrekenen niet
   meer kon. Elke tik is een seconde later; opnieuw uitrekenen een minuut. */
const toestel = (v, meer) => {
  const o = { st: actieMet(v, meer), w: wachtrijNieuw(P1), K: { correctie: 0, laatsteEigen: 100 }, klok: KT, gz: 100, laatste: null };
  /* Hetzelfde logboek voor de onafhankelijke referentie: wat actieMet neerzet, en alles wat daarna wordt opgehaald. */
  const logs = [[P1, [nieuw('lsa', 'lijst', {}, 1), nieuw('abc', 'item', Object.assign({ naam: 'Planten water geven', lijst: 'lsa', datum: '2026-12-31', herhaal: 'maand' }, v), 2)].concat(meer || [])]];
  o.refStand = () => REF.stand([].concat(...logs.map((l) => REF.leesLog(l[1], l[0]).geldig)));
  const vorm = (hs) => { const k = JSON.stringify(wachtrijVorm(o.w, o.K, hs)), ref = REF.wachtrijVorm(P1, wachtrijSchrijf(o.w), o.K, JSON.parse(JSON.stringify(hs))); if (ref.fout || JSON.stringify(ref.handelingen) !== k) throw new Error('wachtrijVorm: kern en referentie verschillen: ' + k + ' / ' + JSON.stringify(ref)); return JSON.parse(k); };
  o.laag = () => wachtlaagVan(o.st, wachtrijHandelingen(o.w, o.K));
  o.erbij = (handelingen, aanroep) => { const u = wachtrijErbij(o.w, Object.assign({ handelingen, klok: (o.klok += 1000), gezien: o.gz }, aanroep ? { aanroep } : {}), o.K); o.w = u.wachtrij; return u; };
  o.typ = (id, veld, w) => o.erbij([{ a: 'zet', id, v: veld, w, vt: wachtrijVoort(o.w, o.K, voortBijOpenen(recordVan(o.st, o.laag(), id), veld)) }]);
  o.zet = (id, veld, w) => o.erbij([{ a: 'zet', id, v: veld, w }]);
  o.af = (id, klaar, volg) => { const inv = { datum: veldWaarde(recordVan(o.st, o.laag(), id), 'datum'), klaar: klaar || T1, volg: !!volg }, u = herhaalAfronden(o.st, o.laag(), id, inv); return o.erbij(vorm(u.handelingen), { f: 'af', id, datum: u.keer || inv.datum, klaar: inv.klaar, volg: inv.volg }); };
  o.terug = (id, weg) => o.erbij(vorm(herhaalTerug(o.st, o.laag(), id, { weg: weg || T2 })), { f: 'terug', id, weg: weg || T2 });
  o.uit = (id) => o.erbij(herhaalUit(o.st, o.laag(), id).slice(), { f: 'uit', id });
  /* Terugtikken zoals het toestel het doet (AM): de kern zegt wat er moet gebeuren, de handelingen gaan zonder aanroep de wachtrij in. */
  o.tik = (id, weg) => { const voor = wachtrijSchrijf(o.w), u = wachtrijTerugtik(o.w, o.st, o.K, id, { weg: weg || T2 }), ref = REF.wachtrijTerugtik(P1, voor, o.refStand(), o.K, id, { weg: weg || T2 });
    if (ref.fout || ref.soort !== u.soort || JSON.stringify(ref.handelingen) !== JSON.stringify(u.handelingen) || JSON.stringify(ref.ruw) !== JSON.stringify(wachtrijSchrijf(u.wachtrij))) throw new Error('wachtrijTerugtik: kern en referentie verschillen: ' + u.soort + ' ' + JSON.stringify(u.handelingen) + ' / ' + JSON.stringify(ref).slice(0, 400));
    o.w = u.wachtrij; if (u.handelingen.length) o.erbij(vorm(u.handelingen.slice())); return u.soort; };
  /* Alles wat wacht is verstuurd en verzegeld: het staat in de stand en de wachtrij is leeg. */
  o.verstuur = () => { const hs = wachtrijHandelingen(o.w, o.K); logs.push([P1, wachtrijSchrijf(wachtrijPers(o.w)).regels.length ? hs.map((h) => JSON.parse(JSON.stringify(h))) : []]); standBijwerken(o.st, rondeVan(o.st, hs)); for (const h of hs) o.K.laatsteEigen = Math.max(o.K.laatsteEigen, h.h); o.w = wachtrijNieuw(P1); };
  o.haalOp = (hs, p) => { logs.push([p || P2, hs]); standBijwerken(o.st, rondeVan(o.st, gelezen(hs, p || P2))); for (const h of hs) o.gz = Math.max(o.gz, h.h); };
  o.opnieuw = () => { const voor = o.w, u = wachtrijOpnieuw(o.w, o.st, o.K, { klok: (o.klok += 60000), gezien: o.gz }); o.w = u.wachtrij; o.laatste = u; return (u.veranderd ? 'anders' : u.wachtrij === voor ? 'zelfde' : 'FOUT: niet veranderd maar een andere wachtrij') + (u.nietGelukt.length ? ' niet gelukt: ' + u.nietGelukt.map((x) => x.nr + ' ' + x.reden + ' ' + (x.h.w || x.h.a)).join(', ') : ''); };
  o.rij = () => wachtrijSchrijf(o.w).regels.map((r) => r.nr + ':' + (r.h.a === 'zet' ? r.h.id + '.' + r.h.v + '=' + r.h.w : r.h.a + ' ' + (r.h.id || r.h.o)) + (r.h.vt && r.h.a !== 'nieuw' ? JSON.stringify(r.h.vt) : '') + (r.aanroep ? '!' + r.aanroep.f + (r.aanroep.datum ? ' ' + r.aanroep.datum : '') : '')).join(' | ');
  o.zie = (id, namen) => { const r = recordVan(o.st, o.laag(), id); return r ? namen.map((n) => n + '=' + veldWaarde(r, n)).join(' ') : 'er niet'; };
  /* De wachtrij met de hand bewerken, zoals hij van een toestel kan komen: de bewerking krijgt de ruwe vorm. */
  o.metDeHand = (f) => { const q = wachtrijSchrijf(o.w); f(q); const u = wachtrijLees(P1, q, 100); if (u.apart || u.reden) throw new Error('de bewerkte wachtrij klopt niet: ' + JSON.stringify(u.apart || u.reden).slice(0, 200)); o.w = u.wachtrij; };
  o.heel = () => { const ruwQ = wachtrijSchrijf(o.w), u = wachtrijLees(P1, ruwQ, 100); return !u.apart && JSON.stringify(wachtrijSchrijf(u.wachtrij)) === JSON.stringify(ruwQ); };
  return o;
};
const elders = (v, klaar, vanaf) => { const tw = actieMet(v); return herhaalAfronden(tw, null, 'abc', { datum: veldWaarde(recordVan(tw, null, 'abc'), 'datum'), klaar: klaar || T3, volg: false }).handelingen.map((h, i) => Object.assign({}, h, { h: (vanaf || 500) + i })); };
const klokken = (t) => wachtrijSchrijf(t.w).regels.map((r) => r.nr + '@' + (r.klok - KT) / 1000 + '/' + r.gezien + r.blok + 'x' + r.aantal).join(' ');
controle('opnieuw uitrekenen, er verandert niets (AL3, AL5.2, AL6): zonder aanroep, of als elke aanroep tegen de nieuwe stand hetzelfde geeft, komt dezelfde wachtrij terug, met dezelfde klok en gezien', () => {
  const a = toestel({}); a.zet('abc', 'prio', 'hoog'); a.typ('abc', 'naam', 'Anders'); a.haalOp([zet('abc', 'datum', '2027-01-15', 500)]); const zonder = a.opnieuw();
  const t = toestel({}); t.af('abc'); t.zet('abc', 'prio', 'hoog'); t.uit('abc'); const voor = klokken(t); t.haalOp([zet('lsa', 'naam', 'Lijst', 500), zet('abc', 'fav', '1', 501)]);
  return gelijk([zonder, t.opnieuw(), klokken(t) === voor, t.rij(), t.opnieuw(), t.heel()].join(' // '),
    'zelfde // zelfde // true // 1:nieuw abc.2026-12-31!af 2026-12-31 | 2:abc.klaar=' + T1 + ' | 3:abc.datum=2027-01-31 | 4:abc.prio=hoog | 5:abc.herhaal=!uit | 6:abc.klaar= // zelfde // true');
});
controle('opnieuw uitrekenen, de datum is elders verzet (AL5.2, AL7, besluit 20-1 en 5): de afronding geldt voor de keer waar de actie nu op staat; het gedane item is een ander en krijgt een nieuw nr, de regels die blijven houden hun nr; alles vanaf de eerste verandering krijgt de klok en gezien van nu, wat ervoor staat niet', () => {
  const t = toestel({}); t.zet('abd', 'prio', 'hoog'); t.af('abc'); t.zet('abc', 'prio', 'hoog'); t.haalOp([zet('abc', 'datum', '2027-01-15', 500)]);
  const voor = klokken(t), u = t.opnieuw();
  return gelijk([voor, u, t.rij(), klokken(t), t.zie('abc', ['datum', 'klaar', 'prio']), t.zie('abc.2027-01-15', ['klaar', 'van']), t.zie('abc.2026-12-31', ['klaar']), t.heel(), t.opnieuw(), wachtrijSchrijf(t.w).volgend].join(' // '),
    '1@1/100b1x1 2@2/100b2x3 3@2/100b2x3 4@2/100b2x3 5@3/100b5x1 // anders // 1:abd.prio=hoog | 6:nieuw abc.2027-01-15!af 2027-01-15 | 3:abc.klaar=' + T1 + ' | 4:abc.datum=2027-02-15 | 5:abc.prio=hoog // 1@1/100b1x1 6@63/500b6x3 3@63/500b6x3 4@63/500b6x3 5@63/500b5x1'
    + ' // datum=2027-02-15 klaar=' + T1 + ' prio=hoog // klaar=' + T1 + ' van=abc // er niet // true // zelfde // 7');
});
controle('opnieuw uitrekenen, dezelfde keer is elders al afgerond (AL5.2 "niets", AL5.3, AL7, besluit 6): de eigen afronding verdwijnt zonder melding; wat je in het gedane item typte komt op het item van het andere toestel, als andere versie naast wat er stond', () => {
  const t = toestel({ notitie: 'elke week' }); t.af('abc'); t.typ('abc.2026-12-31', 'notitie', 'ook de varen verpot'); t.zet('abc.2026-12-31', 'prio', 'hoog'); t.haalOp(elders({ notitie: 'elke week' }));
  const u = t.opnieuw(), g = recordVan(t.st, t.laag(), 'abc.2026-12-31');
  return gelijk([u, t.rij(), [veldWaarde(g, 'notitie')].concat(andereVersies(g, 'notitie').map((e) => e[0])).sort().join('+'), t.zie('abc.2026-12-31', ['klaar', 'prio']), t.zie('abc', ['datum', 'klaar']), t.heel(), t.opnieuw()].join(' // '),
    'anders // 4:abc.2026-12-31.notitie=ook de varen verpot | 5:abc.2026-12-31.prio=hoog // elke week+ook de varen verpot // klaar=' + T3 + ' prio=hoog // datum=2027-01-31 klaar=' + T3 + ' // true // zelfde');
});
controle('opnieuw uitrekenen, het gedane item wordt niet meer gemaakt (AL5.3, besluit 6 en 23-5): wat erin getypt is komt in nietGelukt met de tekst erbij, ook een regel die daarop voortbouwt en het hele blok waar zo\'n regel in zit; de rest van de wachtrij blijft; wat terugkomt is bevroren', () => {
  const t = toestel({}); t.af('abc'); t.typ('abc.2026-12-31', 'notitie', 'ook de varen verpot'); t.typ('abc.2026-12-31', 'notitie', 'en de vijg'); t.zet('abd', 'prio', 'hoog');
  t.erbij([{ a: 'zet', id: 'abc.2026-12-31', v: 'prio', w: 'hoog' }, { a: 'zet', id: 'lsa', v: 'naam', w: 'Tuin' }]); t.haalOp([zet('abc', 'datum', '2027-01-15', 500)]);
  const u = t.opnieuw(), n = t.laatste.nietGelukt;
  return gelijk([u, t.rij(), JSON.stringify(n[0]), Object.isFrozen(n) && Object.isFrozen(n[0]) && Object.isFrozen(n[0].h) && Object.isFrozen(n[0].h.vt) && Object.isFrozen(t.laatste), t.heel(), t.opnieuw()].join(' // '),
    'anders niet gelukt: 4 record ook de varen verpot, 5 record en de vijg, 7 record hoog, 8 record Tuin // 6:abd.prio=hoog | 9:nieuw abc.2027-01-15!af 2027-01-15 | 2:abc.klaar=' + T1 + ' | 3:abc.datum=2027-02-15'
    + ' // {"nr":4,"reden":"record","h":{"a":"zet","id":"abc.2026-12-31","v":"notitie","w":"ook de varen verpot","vt":["#1"]}} // true // true // zelfde');
});
controle('opnieuw uitrekenen, afronden en terugtikken vallen tegen elkaar weg (AL4, besluit 3 en 7): alleen als er tussen de twee niets op de actie of het gedane item staat en geen volgorde die een van de twee noemt; iets op een ander record mag ertussen; ook bij een actie die niet herhaalt, en twee keer achter elkaar', () => {
  const proef = (v, tussen, gid) => { const t = toestel(v); t.zet('abd', 'fav', '1'); t.af('abc'); if (tussen) tussen(t); t.terug(gid || 'abc.2026-12-31'); return t.opnieuw() + ' ' + t.rij().replace(/abc\.2026-12-31/g, 'G') + ' ' + t.heel(); };
  const twee = toestel({}); twee.af('abc'); twee.terug('abc.2026-12-31'); twee.af('abc'); twee.terug('abc.2026-12-31'); twee.zet('abc', 'prio', 'hoog');
  const LANG = (extra) => 'zelfde 1:abd.fav=1 | 2:nieuw G!af 2026-12-31 | 3:abc.klaar=' + T1 + ' | 4:abc.datum=2027-01-31 | ' + extra + ':G.weg=' + T2 + '!terug | ';
  return gelijk([proef({}), proef({}, (t) => t.zet('abd', 'prio', 'hoog')), proef({}, (t) => t.erbij([{ a: 'volgorde', o: 'lsa', ids: ['abd'] }])), proef({}, (t) => t.zet('abc', 'prio', 'hoog')), proef({}, (t) => t.zet('abc.2026-12-31', 'prio', 'hoog')),
    proef({}, (t) => t.erbij([{ a: 'volgorde', o: 'lsa', ids: ['abd', 'abc'] }])), proef({}, (t) => t.erbij([{ a: 'volgorde', o: 'abc.2026-12-31', ids: ['abd'] }])), proef({ herhaal: '' }, null, 'abc'), proef({ herhaal: '' }, (t) => t.zet('abc', 'prio', 'hoog'), 'abc'),
    twee.opnieuw() + ' ' + twee.rij()].join(' // '),
  ['anders 1:abd.fav=1 true', 'anders 1:abd.fav=1 | 5:abd.prio=hoog true', 'anders 1:abd.fav=1 | 5:volgorde lsa true', LANG('5:abc.prio=hoog | 6') + '7:abc.klaar= | 8:abc.datum=2026-12-31 true', LANG('5:G.prio=hoog | 6') + '7:abc.klaar= | 8:abc.datum=2026-12-31 true',
    LANG('5:volgorde lsa | 6') + '7:abc.klaar= | 8:abc.datum=2026-12-31 true', LANG('5:volgorde G | 6') + '7:abc.klaar= | 8:abc.datum=2026-12-31 true', 'anders 1:abd.fav=1 true',
    'zelfde 1:abd.fav=1 | 2:abc.klaar=' + T1 + '!af 2026-12-31 | 3:abc.prio=hoog | 4:abc.klaar=!terug true', 'anders 13:abc.prio=hoog'].join(' // '));
});
controle('opnieuw uitrekenen, de terugtik volgt zijn afronding (AL5.2, AL7): staat er iets tussen afronden en terugtikken en is de datum elders verzet, dan geldt de afronding voor de nieuwe keer en de terugtik voor het nieuwe gedane item; per saldo staat de actie weer open op de nieuwe datum', () => {
  const t = toestel({}); t.af('abc'); t.zet('abc', 'prio', 'hoog'); t.terug('abc.2026-12-31'); t.haalOp([zet('abc', 'datum', '2027-01-15', 500)]);
  return gelijk([t.opnieuw(), t.rij(), t.zie('abc', ['datum', 'klaar', 'prio']), t.zie('abc.2027-01-15', ['weg']), t.heel(), t.opnieuw()].join(' // '),
    'anders // 8:nieuw abc.2027-01-15!af 2027-01-15 | 2:abc.klaar=' + T1 + ' | 3:abc.datum=2027-02-15 | 4:abc.prio=hoog | 9:abc.2027-01-15.weg=' + T2 + '!terug | 6:abc.klaar= | 7:abc.datum=2027-01-15 // datum=2027-01-15 klaar= prio=hoog // weg=' + T2 + ' // true // zelfde');
});
controle('opnieuw uitrekenen, een aanroep die niets meer geeft verdwijnt zonder melding (AL5.2): herhalen uit als het elders al uit staat, terugtikken van een item dat elders al is teruggetikt; wat erachter staat blijft, met zijn eigen klok', () => {
  const a = toestel({}); a.uit('abc'); a.zet('abc', 'prio', 'hoog'); a.haalOp([zet('abc', 'herhaal', '', 500)]);
  const b = toestel({ herhaal: '', klaar: T1 }); b.terug('abc'); b.zet('abc', 'prio', 'hoog'); b.haalOp([zet('abc', 'klaar', '', 500)]);
  return gelijk([a.opnieuw(), a.rij(), klokken(a), a.laatste.nietGelukt.length, b.opnieuw(), b.rij(), b.heel()].join(' // '), 'anders // 3:abc.prio=hoog // 3@2/100b3x1 // 0 // anders // 2:abc.prio=hoog // true');
});
controle('opnieuw uitrekenen geeft meer regels dan eerst (AL1, AL5.2, besluit 5): een gewone afronding wordt die van een herhalende actie; de regel die er al was houdt zijn nr, de nieuwe krijgen een nr achteraan; de nrs lopen dan niet meer op en de wachtrij blijft geldig, ook samengeperst en met een verwijzing naar het nieuwe gedane item', () => {
  const t = toestel({ herhaal: '' }); t.af('abc'); t.zet('abc', 'prio', 'hoog'); t.haalOp([zet('abc', 'herhaal', 'maand', 500)]);
  const u = t.opnieuw(); t.typ('abc.2026-12-31', 'notitie', 'achteraf'); t.typ('abc.2026-12-31', 'notitie', 'nog eens');
  return gelijk([u, t.rij(), klokken(t), t.heel(), wachtrijHandelingen(t.w, t.K).length, t.zie('abc.2026-12-31', ['notitie', 'klaar']), wLees(wq([wr(2, wN), wr(1, wZ('x', ['#2']))], 5)), wLees(wq([wr(2, wN), wr(2, wZ('x'))], 5)), wLees(wq([wr(1, wZ('x', ['#2'])), wr(2, wN)], 5)), wLees(wq([wr(0, wN)], 5))].join(' // '),
    'anders // 3:nieuw abc.2026-12-31!af 2026-12-31 | 1:abc.klaar=' + T1 + ' | 4:abc.datum=2027-01-31 | 2:abc.prio=hoog | 5:abc.2026-12-31.notitie=achteraf["#3"] | 6:abc.2026-12-31.notitie=nog eens["#5"] // 3@62/500b3x3 1@62/500b3x3 4@62/500b3x3 2@62/500b2x1 5@63/500b5x1 6@64/500b6x1 // true // 5 // notitie=nog eens klaar=' + T1
    + ' // goed2 // 1:nr:1/1 // 0:verwijzing:2/0 // 0:nr:1/0');
});
controle('opnieuw uitrekenen, fouten (AL3): de samengeperste wachtrij, iets dat geen wachtrij of geen stand is, een klokstand of een nu die niet klopt en een gezien van nu onder die van een wachtende regel zijn een fout van de aanroeper; een klok voorbij de noodrem is een noodrem; de wachtrij die binnenkwam verandert nooit', () => {
  const t = toestel({}); t.af('abc'); t.haalOp([zet('abc', 'datum', '2027-01-15', 500)]); const voor = JSON.stringify(wachtrijSchrijf(t.w)), NU = { klok: KT + 5, gezien: 500 };
  const f = (g) => { try { g(); return 'geen fout'; } catch (e) { return /^synckern: /.test(e.message) ? e.soort + (e.oorzaak ? ':' + e.oorzaak : '') : 'andere fout: ' + e.message; } };
  return gelijk([f(() => wachtrijOpnieuw(wachtrijPers(t.w), t.st, t.K, NU)), f(() => wachtrijOpnieuw({}, t.st, t.K, NU)), f(() => wachtrijOpnieuw(t.w, {}, t.K, NU)), f(() => wachtrijOpnieuw(t.w, t.st, null, NU)), f(() => wachtrijOpnieuw(t.w, t.st, { correctie: 0, laatsteEigen: 100, tijdOneDrive: 5 }, NU)),
    f(() => wachtrijOpnieuw(t.w, t.st, t.K, null)), f(() => wachtrijOpnieuw(t.w, t.st, t.K, [])), f(() => wachtrijOpnieuw(t.w, t.st, t.K, { klok: 'x', gezien: 500 })), f(() => wachtrijOpnieuw(t.w, t.st, t.K, { klok: KT, gezien: 1.5 })), f(() => wachtrijOpnieuw(t.w, t.st, t.K, { klok: KT, gezien: -1 })), f(() => wachtrijOpnieuw(t.w, t.st, t.K, { klok: KT, gezien: NOODREM })),
    f(() => wachtrijOpnieuw(t.w, t.st, t.K, { klok: NOODREM, gezien: 500 })), f(() => wachtrijOpnieuw(t.w, t.st, t.K, { klok: NOODREM - 1, gezien: 500 })), f(() => wachtrijOpnieuw(t.w, t.st, t.K, { klok: KT, gezien: 99 })), f(() => wachtrijOpnieuw(t.w, t.st, t.K, { klok: -5, gezien: 100 })), f(() => wachtrijOpnieuw(wachtrijNieuw(P1), t.st, t.K, { klok: 'x' })), f(() => wachtrijOpnieuw(wachtrijNieuw(P1), {}, t.K, NU)), f(() => wachtrijOpnieuw(t.w, t.st, t.K, { klok: KT, gezien: 500.5 })), f(() => wachtrijOpnieuw(wachtrijNieuw(P1), t.st, t.K, { klok: KT, gezien: -1 })), f(() => wachtrijOpnieuw(wachtrijNieuw(P1), t.st, t.K, NU)), JSON.stringify(wachtrijSchrijf(t.w)) === voor].join(' | '),
    'gebruik | gebruik | gebruik | gebruik | tijd | gebruik | gebruik | gebruik | gebruik | gebruik | gebruik | noodrem:klok | geen fout | gebruik | geen fout | gebruik | gebruik | gebruik | gebruik | geen fout | true');
});
controle('opnieuw uitrekenen, de gevallen van de nabouwer (AL5, AL7): een verwijzing naar een regel die dat veld niet meer zet verdwijnt en de wachtrij blijft geldig; een volgorde die een verdwenen gedaan item noemt maakt er geen bestaand record van; de terugtik van een afronding die verviel vervalt mee; een afronding van iets dat geen actie meer is wordt gemeld; een verwijzing binnen een blok blijft', () => {
  const LINK = 'https://voorbeeld.example/a', uit = [];
  { const t = toestel({ 'link.aaaa': LINK }); t.af('abc'); t.typ('abc.2026-12-31', 'link.aaaa', 'https://voorbeeld.example/b'); t.haalOp([Object.assign(zet('abc', 'link.aaaa', '', 500), { vt: ['2.' + P1] }), zet('abc', 'prio', 'hoog', 501)]);
    uit.push(t.opnieuw() + ' ' + t.rij().replace(/https:\/\/voorbeeld.example\//g, '') + ' ' + t.heel() + ' ' + t.zie('abc.2026-12-31', ['link.aaaa'])); }
  { const t = toestel({}); t.af('abc'); t.erbij([{ a: 'volgorde', o: 'lsa', ids: ['abc.2026-12-31', 'abc'] }]); t.typ('abc.2026-12-31', 'notitie', 'getypt'); t.haalOp([zet('abc', 'datum', '2027-01-15', 500)]);
    uit.push(t.opnieuw() + ' ' + t.rij().split(' | ').slice(3).join(' | ') + ' ' + t.heel() + ' ' + isVolledig(recordVan(t.st, t.laag(), 'abc.2026-12-31'))); }
  { const t = toestel({ notitie: 'elke week' }); t.af('abc'); t.typ('abc.2026-12-31', 'notitie', 'getypt'); t.terug('abc.2026-12-31'); t.zet('abc', 'prio', 'hoog'); t.haalOp(elders({ notitie: 'elke week' }, T3, KT + 1000000));
    const u = t.opnieuw(), g = recordVan(t.st, t.laag(), 'abc.2026-12-31'); uit.push(u + ' ' + t.rij() + ' ' + t.zie('abc.2026-12-31', ['klaar', 'weg']) + ' ' + [veldWaarde(g, 'notitie')].concat(andereVersies(g, 'notitie').map((e) => e[0])).sort().join('+') + ' ' + t.zie('abc', ['datum']) + ' ' + t.heel()); }
  { const t = toestel({}); t.af('abc'); t.erbij([{ a: 'zet', id: 'abd', v: 'naam', w: 'Een' }, { a: 'zet', id: 'abd', v: 'naam', w: 'Twee', vt: ['#4'] }]); t.haalOp([zet('abc', 'datum', '2027-01-15', 500)]); uit.push(t.opnieuw() + ' ' + t.rij().split(' | ').slice(0, 2).join(' | ') + ' ' + t.heel()); }
  { const t = toestel({}); t.af('abc'); t.zet('abc', 'prio', 'hoog'); t.haalOp([zet('abc', 'aard', 'notitie', 500)]); uit.push(t.opnieuw() + ' ' + t.rij() + ' ' + JSON.stringify(t.laatste.nietGelukt[0].aanroep) + ' ' + t.laatste.nietGelukt.map((x) => x.nr + (x.aanroep ? '!' : '')).join()); }
  return gelijk(uit.join(' // '), 'anders 1:nieuw abc.2026-12-31!af 2026-12-31 | 2:abc.klaar=' + T1 + ' | 3:abc.datum=2027-01-31 | 4:abc.2026-12-31.link.aaaa=b true link.aaaa=https://voorbeeld.example/b'
    + ' // anders niet gelukt: 5 record getypt 4:volgorde lsa true false // anders 4:abc.2026-12-31.notitie=getypt | 8:abc.prio=hoog klaar=' + T3 + ' weg= elke week+getypt datum=2027-01-31 true'
    + ' // anders 4:abd.naam=Een | 5:abd.naam=Twee["#4"] true // anders niet gelukt: 1 aanroep nieuw, 2 aanroep ' + T1 + ', 3 aanroep 2027-01-31 4:abc.prio=hoog {"f":"af","id":"abc","datum":"2026-12-31","klaar":"' + T1 + '","volg":false,"tik":' + (KT + 1000) + '} 1!,2,3');
});
controle('de vorm voor de wachtrij (AL10): de handelingen van afronden, terugtikken en herhalen uit gaan zo in een verzoek; de sleutel van een wachtende eigen regel wordt zijn nr, en valt weg als die regel dat veld niet zet: afronden, een link op de actie, terugtikken en weer afronden kan gewoon; wat terugkomt is bevroren en een kopie', () => {
  const t = toestel({}); t.af('abc'); t.typ('abc', 'link.aaaa', 'https://voorbeeld.example/a'); t.terug('abc.2026-12-31');
  const hs = herhaalAfronden(t.st, t.laag(), 'abc', { datum: '2026-12-31', klaar: T3, volg: false }).handelingen, v = wachtrijVorm(t.w, t.K, hs), voor = JSON.stringify(hs);
  t.af('abc', T3);
  const f = (g) => { try { g(); return 'geen fout'; } catch (e) { return e.soort; } };
  return gelijk([JSON.stringify(hs[0].vt).replace(/\d{10,}/g, 'S'), JSON.stringify(v[0].vt), Object.isFrozen(v) && Object.isFrozen(v[0]) && Object.isFrozen(v[0].vt) && Object.isFrozen(v[0].vt.naam) && Object.isFrozen(v[1]), v[1] !== hs[1], JSON.stringify(hs) === voor, t.heel(), wachtrijAantal(t.w),
    f(() => wachtrijVorm({}, t.K, hs)), f(() => wachtrijVorm(t.w, null, hs)), f(() => wachtrijVorm(t.w, t.K, 'x')), f(() => wachtrijVorm(t.w, t.K, [{ a: 'zet', id: 'abc', v: 'naam', w: 'x', vt: [(KT + 99999) + '.' + P1] }])), JSON.stringify(wachtrijVorm(t.w, t.K, [{ a: 'zet', id: 'abc', v: 'naam', w: 'x', vt: ['40.' + P2, '100.' + P1, '5000.' + P2, wachtrijHandelingen(t.w, t.K)[0].h + '.' + P2] }])[0].vt).replace(/\d{10,}/g, 'S'), wachtrijVorm(t.w, t.K, []).length].join(' | '),
    '{"naam":["S.' + P1 + '"],"notitie":["S.' + P1 + '"],"link.aaaa":["S.' + P1 + '"]} | {"naam":["#1"],"notitie":["#1"],"link.aaaa":[]} | true | true | true | true | 10 | gebruik | gebruik | gebruik | gebruik | ["40.' + P2 + '","100.' + P1 + '","5000.' + P2 + '","S.' + P2 + '"] | 0');
});
controle('opnieuw uitrekenen, wie het laatst tikte wint (AL4, AL5.2, besluit 10 en 12): een ander toestel rondde dezelfde keer ook af en je tikte je eigen afronding terug; is de terugtik later getikt dan die afronding, dan staat de keer weer open, anders blijft hij gedaan; vergeleken wordt gecorrigeerde wereldtijd (de tik tegen de sleutel van het andere toestel), niet de tijden op het scherm; precies gelijk telt niet als later; het maakt niet uit of er tussen je afronding en je terugtik iets stond, en ook niet of de correctie van de klok sindsdien gezakt is (een terugtik die wint krijgt een sleutel boven die van het andere toestel); zonder ander toestel doen de twee samen niets', () => {
  /* De terugtik is de derde of vierde tik van het toestel: zijn tik is KT + 3000 of KT + 4000 (elke tik een seconde). De
     schermtijd `weg` staat expres dwars op de uitkomst: vroeg waar de tik laat is, en laat waar hij vroeg is. */
  const proef = (sleutelAnder, tussen, weg, correctie, correctieNu) => { const t = toestel({ notitie: 'elke week' }); if (correctie) t.K = { correctie, laatsteEigen: 100 }; t.af('abc'); if (tussen) t.typ('abc.2026-12-31', 'notitie', 'getypt'); t.terug('abc.2026-12-31', weg); if (correctieNu !== undefined) t.K = { correctie: correctieNu, laatsteEigen: 100 };
    const tik = wachtrijSchrijf(t.w).regels.find((x) => x.aanroep && x.aanroep.f === 'terug').aanroep.tik - KT; if (sleutelAnder !== null) t.haalOp(elders({ notitie: 'elke week' }, T3, KT + sleutelAnder));
    const u = t.opnieuw(); return tik + ' ' + u + ' ' + t.rij().replace(/abc\.2026-12-31/g, 'G').replace(/\d{4}-\d\d-\d\dT\d\d:\d\d/g, 'T') + ' > ' + t.zie('abc', ['datum']) + ' ' + (t.zie('abc.2026-12-31', ['weg']) === 'weg=' ? 'gedaan' : 'open') + ' ' + t.heel() + ' ' + t.opnieuw(); };
  const OPEN = (tik, nrs, extra) => tik + ' anders ' + extra + nrs[0] + ':G.weg=T!terug | ' + nrs[1] + ':abc.klaar= | ' + nrs[2] + ':abc.datum=2026-12-31 > datum=2026-12-31 open true zelfde', DICHT = (tik, extra) => tik + ' anders ' + extra + ' > datum=2027-01-31 gedaan true zelfde';
  return gelijk([proef(1000, false, T2), proef(1000, true, T2), proef(1999, false, T2), proef(2000, false, '2030-01-01T00:00'), proef(2001, false, '2030-01-01T00:00'), proef(900000, true, '2030-01-01T00:00'), proef(2500, false, T2, 600), proef(2599, false, T2, 600), proef(2600, false, T2, 600), proef(2300, false, T2, 600, 0), proef(2300, true, T2, 600, -5000), proef(null, false, T2).replace(/ er niet/, ''), proef(null, true, T2).split(' > ')[0].split(' | ').length].join(' // '),
    [OPEN(2000, [4, 5, 6], ''), OPEN(3000, [5, 6, 7], '4:G.notitie=getypt | '), OPEN(2000, [4, 5, 6], ''), DICHT(2000, ''), DICHT(2000, ''), DICHT(3000, '4:G.notitie=getypt'), OPEN(2600, [4, 5, 6], ''), OPEN(2600, [4, 5, 6], ''), DICHT(2600, ''), OPEN(2600, [4, 5, 6], ''), OPEN(3600, [5, 6, 7], '4:G.notitie=getypt | '), '2000 anders  > datum=2026-12-31 open true zelfde', 7].join(' // '));
});
controle('het tijdstip van tikken in de aanroep (AL2): wachtrijErbij zet het zelf, de klok van het verzoek plus de correctie, minstens nul; een aanroep in het verzoek die er al een heeft is een fout; komt de klok met de correctie op of boven de noodrem, dan is het een noodrem; bij het lezen is een aanroep zonder tik, of met een tik die geen geheel getal van nul tot de noodrem is, ongeldig; bij opnieuw uitrekenen blijft de tik wat hij was', () => {
  const st = actieMet({}), tikVan = (klok, correctie) => { const u = wachtrijErbij(wachtrijNieuw(P1), { handelingen: [{ a: 'zet', id: 'abc', v: 'herhaal', w: '' }], klok, gezien: 50, aanroep: { f: 'uit', id: 'abc' } }, { correctie, laatsteEigen: 100 }); return wachtrijSchrijf(u.wachtrij).regels[0].aanroep.tik; };
  const f = (aanroep) => { try { wachtrijErbij(wachtrijNieuw(P1), { handelingen: [{ a: 'zet', id: 'abc', v: 'herhaal', w: '' }], klok: KT, gezien: 50, aanroep }, { correctie: 0, laatsteEigen: 100 }); return 'geen fout'; } catch (e) { return e.soort; } };
  const a = (x) => wLees(wq([Object.assign(wr(1, wZ('x')), { aanroep: x })], 5));
  const t = toestel({}); t.af('abc'); const tik1 = wachtrijSchrijf(t.w).regels[0].aanroep.tik; t.haalOp([zet('abc', 'datum', '2027-01-15', 500)]); t.opnieuw();
  return gelijk([tikVan(KT, 0) - KT, tikVan(KT, 250) - KT, tikVan(KT, -250) - KT, tikVan(5, -250), tikVan(0, 0), f({ f: 'uit', id: 'abc' }), f({ f: 'uit', id: 'abc', tik: KT }), f({ f: 'uit', id: 'abc', tik: undefined }), f(Object.assign(Object.create({ tik: 5 }), { f: 'uit', id: 'abc' })), f(null), f('uit'),
    a({ f: 'uit', id: 'abc', tik: 0 }), a({ f: 'uit', id: 'abc', tik: NOODREM - 1 }), a({ f: 'terug', id: 'abc', weg: T1, tik: 7 }), a({ f: 'uit', id: 'abc' }), a({ f: 'uit', id: 'abc', tik: -1 }), a({ f: 'uit', id: 'abc', tik: 1.5 }), a({ f: 'uit', id: 'abc', tik: '7' }), a({ f: 'uit', id: 'abc', tik: NOODREM }), a({ f: 'af', id: 'abc', datum: '', klaar: T1, volg: false }),
    JSON.stringify(Object.keys(wachtrijSchrijf(t.w).regels[0].aanroep)), wachtrijSchrijf(t.w).regels[0].aanroep.tik === tik1, tik1 - KT,
    [[NOODREM - 5, 4], [NOODREM - 5, 5], [NOODREM - 5, 9], [NOODREM, -9]].map(([k, c]) => { try { return NOODREM - tikVan(k, c); } catch (e) { return e.soort + ' ' + e.oorzaak; } }).join()].join(' | '),
    '0 | 250 | -250 | 0 | 0 | geen fout | gebruik | gebruik | geen fout | gebruik | gebruik | goed1 | goed1 | goed1 | 0:aanroep:1/0 | 0:aanroep:1/0 | 0:aanroep:1/0 | 0:aanroep:1/0 | 0:aanroep:1/0 | 0:aanroep:1/0 | ["f","id","datum","klaar","volg","tik"] | true | 1000 | 1,noodrem klok,noodrem klok,noodrem klok');
});
controle('opnieuw uitrekenen, tikken gaat boven synchroniseren (AL5, besluit 11): je vinkt zonder bereik een actie af en hernoemt daarna een lijst; op een ander toestel wordt later de datum van de actie verzet en de lijst anders genoemd; na het synchroniseren geldt de afronding voor de nieuwe datum en krijgt alleen zij (met wat je daarna op die actie deed) het tijdstip van synchroniseren; het hernoemen houdt zijn eigen tijdstip en verliest dus van het andere toestel, dat later tikte', () => {
  const t = toestel({}); t.zet('abd', 'prio', 'hoog'); t.af('abc'); t.typ('lsa', 'naam', 'Markt'); t.zet('abc', 'prio', 'hoog'); t.erbij([{ a: 'volgorde', o: 'lsa', ids: ['abd'] }]); t.zet('abd', 'fav', '1');
  const voor = klokken(t); t.haalOp([zet('abc', 'datum', '2027-01-15', KT + 30000), Object.assign(zet('lsa', 'naam', 'Supermarkt', KT + 30001), { vt: ['1.' + P1] })]);
  const u = t.opnieuw(), lijst = recordVan(t.st, t.laag(), 'lsa');
  return gelijk([voor, u, t.rij(), klokken(t).replace(new RegExp(String(KT + 30001), 'g'), 'G'), veldWaarde(lijst, 'naam') + '+' + andereVersies(lijst, 'naam').map((e) => e[0]).join('+'), t.zie('abc', ['datum', 'klaar', 'prio']), t.heel(), t.opnieuw()].join(' // '),
    '1@1/100b1x1 2@2/100b2x3 3@2/100b2x3 4@2/100b2x3 5@3/100b5x1 6@4/100b6x1 7@5/100b7x1 8@6/100b8x1 // anders // 1:abd.prio=hoog | 5:lsa.naam=Markt | 7:volgorde lsa | 8:abd.fav=1 | 9:nieuw abc.2027-01-15!af 2027-01-15 | 3:abc.klaar=' + T1 + ' | 4:abc.datum=2027-02-15 | 6:abc.prio=hoog'
    + ' // 1@1/100b1x1 5@3/100b5x1 7@5/100b7x1 8@6/100b8x1 9@66/Gb9x3 3@66/Gb9x3 4@66/Gb9x3 6@66/Gb6x1 // Supermarkt+Markt // datum=2027-02-15 klaar=' + T1 + ' prio=hoog // true // zelfde');
});
controle('opnieuw uitrekenen, wat meeschuift (AL5): een volgorde die de actie noemt gaat mee, en een latere volgorde van dezelfde lijst ook, maar de andere items van die lijst niet; een blok met een regel op de actie gaat als geheel mee, en wat daarna op zijn andere records staat ook; een tweede afronding op dezelfde actie gaat mee, ook als zij gelijk blijft', () => {
  const t = toestel({}, [nieuw('abe', 'item', { naam: 'Derde', lijst: 'lsa' }, 3)]); t.af('abc'); t.erbij([{ a: 'volgorde', o: 'lsa', ids: ['abc', 'abd'] }]); t.zet('abd', 'prio', 'hoog'); t.erbij([{ a: 'volgorde', o: 'lsa', ids: ['abd'] }]);
  t.erbij([{ a: 'zet', id: 'abc', v: 'fav', w: '1' }, { a: 'zet', id: 'abe', v: 'fav', w: '1' }]); t.zet('abe', 'prio', 'hoog'); t.zet('abd', 'fav', '1'); t.uit('abc'); t.haalOp([zet('abc', 'datum', '2027-01-15', 500)]);
  const u = t.opnieuw(), q = wachtrijSchrijf(t.w).regels, eigen = q.filter((x) => x.gezien === 100).map((x) => x.nr).join(), nu = q.filter((x) => x.gezien === 500).map((x) => x.nr).join();
  return gelijk([u, eigen, nu, t.heel(), t.opnieuw()].join(' // '), 'anders // 5,10 // 13,2,3,4,6,7,8,9,11,12 // true // zelfde');
});
controle('opnieuw uitrekenen, niets komt vóór iets waar het van afhangt (AL5, de tegenvoorbeelden W1 tot W3 van de nabouwer): sleep je een item eerst in de ene lijst en daarna naar een andere, dan blijft de tweede sleep de laatste, ook als de eerste naar achteren schuift, en wat alleen de naam van de lijst of de plek van een ander item zet blijft staan; tekst in een gedaan item komt achter de nieuw van dat item, ook als een eerdere afronding dat item nu maakt; en die tekst verdwijnt niet stil als die afronding daarna tegen zijn terugtik wegvalt', () => {
  const uit = [], plek = (t, id) => veldWaarde(recordVan(t.st, t.laag(), id), 'volgorde').split(' ')[0];
  { const t = toestel({}, [nieuw('lsb', 'lijst', {}, 3), nieuw('abd', 'item', { naam: 'Los', lijst: 'lsa' }, 4)]); t.af('abc'); t.erbij([{ a: 'volgorde', o: 'lsa', ids: ['abc.2026-12-31', 'abd'] }]); t.erbij([{ a: 'volgorde', o: 'lsb', ids: ['abd'] }]); t.zet('abd', 'prio', 'hoog');
    const voor = plek(t, 'abd'); t.haalOp([Object.assign(zet('abc', 'naam', 'Anders', 500), { vt: ['2.' + P1] })]); uit.push(voor + ' ' + t.opnieuw() + ' ' + plek(t, 'abd') + ' ' + wachtrijSchrijf(t.w).regels.map((x) => x.nr + (x.gezien === 500 ? 'n' : '')).join() + ' ' + t.heel()); }
  { const t = toestel({}, [nieuw('lsb', 'lijst', {}, 3), nieuw('abd', 'item', { naam: 'Los', lijst: 'lsa' }, 4), nieuw('abe', 'item', { naam: 'Ander', lijst: 'lsa' }, 5)]); t.af('abc'); t.erbij([{ a: 'volgorde', o: 'lsa', ids: ['abc.2026-12-31', 'abd'] }]);
    t.zet('abd', 'volgorde', 'lsb 1'); t.zet('abe', 'volgorde', 'lsb 2'); t.zet('lsa', 'naam', 'Lijst'); t.zet('abd', 'prio', 'hoog');
    t.haalOp([Object.assign(zet('abc', 'naam', 'Anders', 500), { vt: ['2.' + P1] })]); uit.push(t.opnieuw() + ' ' + plek(t, 'abd') + ' ' + wachtrijSchrijf(t.w).regels.map((x) => x.nr + (x.gezien === 500 ? 'n' : '')).join() + ' ' + t.heel()); }
  for (const metTerug of [false, true]) {
    const t = toestel({ herhaal: 'week', datum: '2026-12-16' }); t.af('abc', '2026-12-16T10:00'); t.af('abc', '2026-12-23T10:00'); t.typ('abc.2026-12-23', 'notitie', 'getypt'); if (metTerug) t.terug('abc.2026-12-16');
    t.haalOp([zet('abc', 'datum', '2026-12-23', 500)]); const u = t.opnieuw(), q = wachtrijSchrijf(t.w).regels, iNieuw = q.findIndex((x) => x.h.a === 'nieuw' && x.h.id === 'abc.2026-12-23'), iTekst = q.findIndex((x) => x.h.w === 'getypt');
    uit.push(u + ' ' + t.rij() + ' > ' + (iTekst < 0 ? 'tekst weg' : iNieuw < 0 ? 'geen nieuw' : iNieuw < iTekst ? 'tekst achter nieuw' : 'TEKST VOOR NIEUW') + ' ' + t.zie('abc.2026-12-23', ['notitie', 'weg']) + ' ' + t.zie('abc', ['datum']) + ' ' + t.heel() + ' ' + t.opnieuw());
  }
  return gelijk(uit.join('\n'), [
    'lsb anders lsb 6,1n,2n,3n,4n,5n true',
    'anders lsb 6,7,1n,2n,3n,4n,5n,8n true',
    'anders 8:nieuw abc.2026-12-23!af 2026-12-23 | 2:abc.klaar=2026-12-16T10:00 | 3:abc.datum=2026-12-30 | 7:abc.2026-12-23.notitie=getypt > tekst achter nieuw notitie=getypt weg= datum=2026-12-30 true zelfde',
    'anders 10:nieuw abc.2026-12-23!af 2026-12-23 | 2:abc.klaar=2026-12-16T10:00 | 3:abc.datum=2026-12-30 | 7:abc.2026-12-23.notitie=getypt | 11:abc.2026-12-23.weg=2026-12-21T09:05!terug | 12:abc.klaar= | 13:abc.datum=2026-12-23 > tekst achter nieuw notitie=getypt weg=2026-12-21T09:05 datum=2026-12-23 true zelfde',
  ].join('\n'));
});
controle('terugtikken, eenvoudig (AM1 tot AM4, besluit 13): per ongeluk afgevinkt en meteen teruggetikt terwijl het afvinken nog wacht, dan is er niets gebeurd; is het al verstuurd, dan staat de actie weer open op die keer, met herhaling; verzette je daarna de datum, typte je in het afgevinkte item of is het een oudere keer, dan wordt het een losse open actie en loopt de herhaling door; staat de actie al open op die keer, dan gaat alleen het afgevinkte item weg; een item dat niet afgevinkt is geeft niets', () => {
  const uit = [], G = 'abc.2026-12-31', toon = (t, soort) => soort + ' [' + t.rij() + '] ' + t.zie('abc', ['datum', 'klaar', 'herhaal']) + ' / ' + t.zie(G, ['klaar', 'van', 'weg', 'notitie']);
  { const t = toestel({}); t.zet('abd', 'prio', 'hoog'); t.af('abc'); t.zet('abd', 'fav', '1'); uit.push(toon(t, t.tik(G)) + ' ' + t.heel()); }
  { const t = toestel({}); t.af('abc'); t.verstuur(); uit.push(toon(t, t.tik(G)) + ' ' + t.heel()); }
  { const t = toestel({}); t.af('abc'); t.zet('abc', 'prio', 'hoog'); uit.push(toon(t, t.tik(G)).replace(/^.*\| 4:/, '4:')); }
  { const t = toestel({}); t.af('abc'); t.erbij([{ a: 'volgorde', o: 'lsa', ids: [G, 'abc'] }]); uit.push(toon(t, t.tik(G)).replace(/^.*\| 4:/, '4:')); }
  { const t = toestel({}); t.af('abc'); t.zet('abc', 'datum', '2027-02-10'); uit.push(toon(t, t.tik(G)).replace(/^.*\| 4:/, '4:')); }
  { const t = toestel({}); t.af('abc'); t.typ(G, 'notitie', 'getypt'); uit.push(toon(t, t.tik(G)).replace(/^.*\| 4:/, '4:')); }
  { const t = toestel({}); t.af('abc'); t.zet(G, 'prio', 'hoog'); t.verstuur(); uit.push(toon(t, t.tik(G))); }
  { const t = toestel({}); t.af('abc'); t.af('abc', T3); uit.push(toon(t, t.tik(G)).replace(/^.*\| 7:/, '7:') + ' ' + t.zie('abc.2027-01-31', ['klaar', 'van']) + ' daarna ' + t.tik('abc.2027-01-31') + ' ' + t.zie('abc', ['datum', 'klaar'])); }
  { const t = toestel({}, [nieuw(G, 'item', { naam: 'x', datum: '2026-12-31', klaar: T1, van: 'abc', herhaalde: 'maand' }, 3)]); uit.push(toon(t, t.tik(G))); }
  { const t = toestel({}, [nieuw('abd', 'item', { naam: 'Los', lijst: 'lsa', klaar: T1 }, 3), nieuw('abe', 'item', { naam: 'Open', lijst: 'lsa' }, 4), nieuw('abf', 'item', { naam: 'Weg', lijst: 'lsa', klaar: T1, weg: T2 }, 5)]);
    uit.push([t.tik('abd'), t.zie('abd', ['klaar']), t.tik('abe'), t.tik('abf'), t.tik('bestaatniet'), t.tik('lsa'), t.tik('abc'), t.rij()].join(' ')); }
  return gelijk(uit.join('\n'), [
    'geschrapt [1:abd.prio=hoog | 5:abd.fav=1] datum=2026-12-31 klaar= herhaal=maand / er niet true',
    'herhaling [1:abc.2026-12-31.weg=2026-12-21T09:05 | 2:abc.klaar= | 3:abc.datum=2026-12-31] datum=2026-12-31 klaar= herhaal=maand / klaar=2026-12-21T09:00 van=abc weg=2026-12-21T09:05 notitie= true',
    '4:abc.prio=hoog | 5:abc.2026-12-31.weg=2026-12-21T09:05 | 6:abc.klaar= | 7:abc.datum=2026-12-31] datum=2026-12-31 klaar= herhaal=maand / klaar=2026-12-21T09:00 van=abc weg=2026-12-21T09:05 notitie=',
    '4:volgorde lsa | 5:abc.2026-12-31.klaar= | 6:abc.2026-12-31.van=] datum=2027-01-31 klaar=2026-12-21T09:00 herhaal=maand / klaar= van= weg= notitie=',
    '4:abc.datum=2027-02-10 | 5:abc.2026-12-31.klaar= | 6:abc.2026-12-31.van=] datum=2027-02-10 klaar=2026-12-21T09:00 herhaal=maand / klaar= van= weg= notitie=',
    '4:abc.2026-12-31.notitie=getypt["#1"] | 5:abc.2026-12-31.klaar= | 6:abc.2026-12-31.van=] datum=2027-01-31 klaar=2026-12-21T09:00 herhaal=maand / klaar= van= weg= notitie=getypt',
    'los [1:abc.2026-12-31.klaar= | 2:abc.2026-12-31.van=] datum=2027-01-31 klaar=2026-12-21T09:00 herhaal=maand / klaar= van= weg= notitie=',
    '7:abc.maanddag=31 | 8:abc.2026-12-31.klaar= | 9:abc.2026-12-31.van=] datum=2027-02-28 klaar=2026-12-22T08:00 herhaal=maand / klaar= van= weg= notitie= klaar=2026-12-22T08:00 van=abc daarna geschrapt datum=2027-01-31 klaar=2026-12-21T09:00',
    'dubbel [1:abc.2026-12-31.weg=2026-12-21T09:05] datum=2026-12-31 klaar= herhaal=maand / klaar=2026-12-21T09:00 van=abc weg=2026-12-21T09:05 notitie=',
    'los klaar= niets niets niets niets niets 1:abd.klaar=',
  ].join('\n'));
});
controle('terugtikken, wanneer het vangnet niet geldt en de randen (AM2, AM5): de herhaling of de maanddag van de actie is sinds het afvinken veranderd, de actie is weg, een notitie geworden of bestaat niet, het afgevinkte item heeft niet het id van die keer of weet niet welke herhaling er gold: een losse actie, ook als de actie toevallig op dezelfde datum uitkomt; een keer die al gedaan was telt mee bij het narekenen, ook als hij nog wacht; alleen het afvinken van dit item gaat uit de wachtrij, geen ander blok dat toevallig met dit item begint; vakjes die het afvinken zelf zette breken het vangnet niet; wacht het afvinken nog maar staat er daarna iets op het afgevinkte item dat geen veld zet, dan gaat het afvinken niet uit de wachtrij maar komen er gewone handelingen bij; een maanddag komt terug zoals hij was; zonder tijdstip of op de samengeperste wachtrij is het een fout', () => {
  const uit = [], G = 'abc.2026-12-31', kort = (t, soort) => soort + ' ' + t.rij().split(' | ').slice(-2).join(' | ') + ' ' + t.zie('abc', ['datum', 'maanddag']);
  { const t = toestel({}); t.af('abc'); t.zet('abc', 'herhaal', 'jaar'); uit.push(kort(t, t.tik(G))); }
  { const t = toestel({}); t.af('abc'); t.zet('abc', 'maanddag', '15'); uit.push(kort(t, t.tik(G))); }
  { const t = toestel({}); t.af('abc'); t.zet('abc', 'weg', T3); uit.push(kort(t, t.tik(G))); }
  { const t = toestel({}, [nieuw('abx.2026-12-31', 'item', { naam: 'x', datum: '2026-12-31', klaar: T1, van: 'abx', herhaalde: 'maand' }, 3)]); uit.push(kort(t, t.tik('abx.2026-12-31'))); }
  { const t = toestel({ datum: '2026-12-30', klaar: T1 }, [nieuw(G, 'item', { naam: 'x', datum: '2026-11-30', klaar: T1, van: 'abc', herhaalde: 'maand' }, 3)]); uit.push(kort(t, t.tik(G))); }
  { const t = toestel({ datum: '2027-01-31', klaar: T1 }, [nieuw(G, 'item', { naam: 'x', datum: '2026-12-31', klaar: T1, van: 'abc' }, 3)]); uit.push(kort(t, t.tik(G))); }
  { const t = toestel({ datum: '2027-01-31', klaar: T1 }, [nieuw(G, 'item', { naam: 'x', datum: '2026-12-31', klaar: T1, van: 'abc', herhaalde: 'maand' }, 3)]); uit.push(kort(t, t.tik(G))); }
  { const t = toestel({}); t.af('abc'); t.metDeHand((q) => { q.regels.push({ nr: 4, blok: 'b4', aantal: 1, klok: KT + 5000, gezien: 100, h: { a: 'noem', id: G, v: 'notitie', vt: ['90.' + P2] } }); q.volgend = 5; }); uit.push(t.tik(G) + ' ' + t.rij().split(' | ').length + ' ' + t.zie('abc', ['datum', 'klaar']) + ' ' + t.heel()); }
  { const t = toestel({ datum: '2027-01-30', maanddag: '31' }); t.af('abc', '2027-01-30T10:00'); const na = t.zie('abc', ['datum', 'maanddag']); t.verstuur(); uit.push(na + ' ' + kort(t, t.tik('abc.2027-01-30'))); }
  { const t = toestel({}); t.af('abc'); t.zet('abc', 'aard', 'notitie'); uit.push(kort(t, t.tik(G))); }
  { const t = toestel({}, ['2027-01-31', '2027-02-28'].map((d, i) => nieuw('abc.' + d, 'item', { naam: 'x', datum: d, klaar: T3, van: 'abc', herhaalde: 'maand' }, 3 + i))); t.af('abc'); const na = t.zie('abc', ['datum']); t.zet('abc', 'herhaal', 'kwartaal'); uit.push(na + ' ' + kort(t, t.tik(G))); }
  { const t = toestel({}); t.zet('abc', 'datum', '2027-01-31'); t.af('abc', T3); t.zet('abc', 'datum', '2026-12-31'); t.af('abc'); const na = t.zie('abc', ['datum']), n = t.rij().split(' | ').length; uit.push(na + ' ' + t.tik(G) + ' ' + (n - t.rij().split(' | ').length) + ' ' + t.zie('abc', ['datum', 'klaar']) + ' ' + t.heel()); }
  { const t = toestel({}, [nieuw('abd', 'item', { naam: 'Tweede', lijst: 'lsa', datum: '2026-W52', herhaal: 'week' }, 3)]); t.af('abc'); t.af('abd'); t.uit('abd'); uit.push(t.tik(G) + ' ' + t.rij().replace(/=[^ ]*/g, '') + ' ' + t.heel()); }
  { const t = toestel({}); t.af('abc'); t.verstuur(); t.metDeHand((q) => { q.regels.push({ nr: q.volgend, blok: 'b' + q.volgend, aantal: 1, klok: KT + 9000, gezien: 100, h: { a: 'noem', id: G, v: 'notitie', vt: ['90.' + P2] }, aanroep: { f: 'uit', id: 'abc', tik: KT } }); q.volgend++; }); uit.push(t.tik(G) + ' ' + t.rij().split(' | ').length); }
  { const t = toestel({ datum: '2026-12-31', weg: T3 }, [nieuw(G, 'item', { naam: 'x', datum: '2026-12-31', klaar: T1, van: 'abc', herhaalde: 'maand' }, 3)]); uit.push(kort(t, t.tik(G))); }
  { const t = toestel({ datum: '2026-12-31', herhaal: '' }, [nieuw(G, 'item', { naam: 'x', datum: '2026-12-31', klaar: T1, van: 'abc', herhaalde: 'maand' }, 3)]); uit.push(kort(t, t.tik(G))); }
  { const t = toestel({ notitie: '[ ] een\\n[ ] twee' }); t.af('abc'); t.verstuur(); const s1 = t.tik(G); t.verstuur(); t.typ('abc', 'notitie', '[x] een\\n[ ] twee'); t.verstuur(); t.af('abc'); const vink = /vink/.test(t.rij()), s2 = t.tik(G), leeg = t.rij();
    t.af('abc'); t.verstuur(); uit.push([s1, vink, s2, leeg === '', t.tik(G), t.zie('abc', ['datum', 'klaar'])].join(' ')); }
  { const t = toestel({}); t.af('abc'); const f = (g) => { try { g(); return 'geen fout'; } catch (e) { return e.soort; } };
    uit.push([f(() => wachtrijTerugtik(t.w, t.st, t.K, G, {})), f(() => wachtrijTerugtik(t.w, t.st, t.K, G, null)), f(() => wachtrijTerugtik(t.w, t.st, t.K, G, { weg: 'gisteren' })), f(() => wachtrijTerugtik(wachtrijPers(t.w), t.st, t.K, G, { weg: T2 })),
      f(() => wachtrijTerugtik({}, t.st, t.K, G, { weg: T2 })), f(() => wachtrijTerugtik(t.w, {}, t.K, G, { weg: T2 })), f(() => wachtrijTerugtik(t.w, t.st, {}, G, { weg: T2 })), Object.isFrozen(wachtrijTerugtik(t.w, t.st, t.K, G, { weg: T2 }).handelingen), Object.isFrozen(wachtrijTerugtik(t.w, t.st, t.K, G, { weg: T2 })), t.rij().split(' | ').length].join(' ')); }
  return gelijk(uit.join('\n'), [
    'los 5:abc.2026-12-31.klaar= | 6:abc.2026-12-31.van= datum=2027-01-31 maanddag=',
    'los 5:abc.2026-12-31.klaar= | 6:abc.2026-12-31.van= datum=2027-01-31 maanddag=15',
    'los 5:abc.2026-12-31.klaar= | 6:abc.2026-12-31.van= datum=2027-01-31 maanddag=',
    'los 1:abx.2026-12-31.klaar= | 2:abx.2026-12-31.van= datum=2026-12-31 maanddag=',
    'los 1:abc.2026-12-31.klaar= | 2:abc.2026-12-31.van= datum=2026-12-30 maanddag=',
    'los 1:abc.2026-12-31.klaar= | 2:abc.2026-12-31.van= datum=2027-01-31 maanddag=',
    'herhaling 2:abc.klaar= | 3:abc.datum=2026-12-31 datum=2026-12-31 maanddag=',
    'herhaling 7 datum=2026-12-31 klaar= true',
    'datum=2027-02-28 maanddag=31 herhaling 2:abc.klaar= | 3:abc.datum=2027-01-30 datum=2027-01-30 maanddag=31',
    'los 5:abc.2026-12-31.klaar= | 6:abc.2026-12-31.van= datum=2027-01-31 maanddag=',
    'datum=2027-03-31 los 5:abc.2026-12-31.klaar= | 6:abc.2026-12-31.van= datum=2027-03-31 maanddag=',
    'datum=2027-02-28 geschrapt 3 datum=2026-12-31 klaar=2026-12-22T08:00 true',
    'geschrapt 4:nieuw abd.2026-W52!af 2026-W52 | 5:abd.klaar | 6:abd.datum | 7:abd.herhaal | 8:abd.klaar true',
    'herhaling 4',
    'los 1:abc.2026-12-31.klaar= | 2:abc.2026-12-31.van= datum=2026-12-31 maanddag=',
    'los 1:abc.2026-12-31.klaar= | 2:abc.2026-12-31.van= datum=2026-12-31 maanddag=',
    'herhaling true geschrapt true herhaling datum=2026-12-31 klaar=',
    'gebruik gebruik gebruik gebruik gebruik gebruik gebruik true true 3',
  ].join('\n'));
});
controle('terugtikken, het vangnet op alle soorten herhaling (AM2): voor elke herhaling, elke soort datum, met en zonder gewenste dag van de maand, vast of na afronden, op tijd of te laat afgevinkt: afvinken en meteen terugtikken geeft de wachtrij van ervoor terug; en is het afvinken al verstuurd, dan staan datum, herhaling en maanddag van de actie weer precies zoals ervoor, is het afgevinkte item weg en geeft nog eens afvinken hetzelfde als de eerste keer', () => {
  const r = toeval(ZAAD + 9100), tel = { gevallen: 0 }, mis = [];
  const data = { dag: ['2026-12-31', '2027-01-30', '2027-02-28', '2028-02-29', '2026-12-07', '2027-03-15'], week: ['2026-W52', '2026-W53', '2027-W01'], maand: ['2026-12', '2027-01'], kwartaal: ['2026-Q4', '2027-Q1'], jaar: ['2026', '2027'] };
  for (const vorm of Object.keys(data)) for (const herhaal of K.uit.SYNC_HERHAAL_BIJ[vorm]) for (const datum of data[vorm]) for (const na of ['', '1']) for (const md of vorm === 'dag' ? ['', '31', '30', '15'] : ['']) for (const klaar of ['2026-12-01T08:00', datum.slice(0, 4) + '-12-30T23:59', '2029-06-15T12:00']) {
    const v = Object.assign({ datum, herhaal }, na ? { herhaalNa: '1' } : {}, md ? { maanddag: md } : {}), naam = JSON.stringify(v) + ' ' + klaar;
    if (herhaal === 'week' && md) continue; // per week wist afvinken een achtergebleven maanddag: die komt met terugtikken niet terug
    const velden = ['datum', 'herhaal', 'maanddag', 'herhaalNa'];
    { const t = toestel(v); t.zet('lsa', 'naam', 'Lijst'); const voor = JSON.stringify(wachtrijSchrijf(t.w).regels), ervoor = t.zie('abc', velden); t.af('abc', klaar); const g = 'abc.' + datum;
      if (!recordVan(t.st, t.laag(), g)) continue;
      tel.gevallen++;
      const soort = t.tik(g); if (soort !== 'geschrapt' || JSON.stringify(wachtrijSchrijf(t.w).regels) !== voor || t.zie('abc', velden) !== ervoor) mis.push(naam + ': wachtend ' + soort + ' ' + t.zie('abc', velden)); }
    /* Een maanddag die gelijk is aan de dag van de datum zelf zegt niets: terugtikken laat hem leeg. */
    { const t = toestel(v), zelfde = vorm === 'dag' && md === String(+datum.slice(8, 10)), ervoor = t.zie('abc', velden).replace(zelfde ? 'maanddag=' + md : '\n', 'maanddag='); t.af('abc', klaar); const eerst = t.rij(); t.verstuur(); const g = 'abc.' + datum, soort = t.tik(g);
      if (soort !== 'herhaling' || t.zie('abc', velden.concat(['klaar'])) !== ervoor + ' klaar=' || t.zie(g, ['weg']) !== 'weg=' + T2 || !t.heel()) { mis.push(naam + ': verstuurd ' + soort + ' ' + t.zie('abc', velden.concat(['klaar'])) + ' was ' + ervoor); continue; }
      const kaal = (x) => (zelfde ? x.replace(/ \| \d+:abc\.maanddag=\d*/, '') : x);
      t.verstuur(); t.af('abc', klaar); if (kaal(t.rij()) !== kaal(eerst)) mis.push(naam + ': nog eens afvinken geeft ' + t.rij() + ' en eerst ' + eerst); }
  }
  return gelijk(mis.slice(0, 4).join('\n') + ' ' + mis.length + ' ' + new Set(mis.map((m) => m.split('"herhaal":')[1].slice(0, 12))).size + ' ' + tel.gevallen, ' 0 0 690');
});
controle('opnieuw uitrekenen, de randen (AL2, AL4, AL5): een afronding van een actie zonder datum; twee afrondingen van hetzelfde item met twee terugtikken vallen elk tegen de dichtstbijzijnde weg, twee terugtikken zonder afronding niet (de tweede geeft dan niets en verdwijnt); een tweede terugtik na een afronding die verviel wordt gewoon uitgerekend en houdt zijn eigen klok (hij verliest dan van het andere toestel, dat later tikte); herhalen uit volgt de tabel niet en kijkt naar wat ervoor wacht; een aanroep die de datum zag in plaats van de keer wordt bijgewerkt', () => {
  const uit = [], kort = (t) => t.rij().replace(/abc\.2026-12-31/g, 'G');
  { const t = toestel({ datum: '', herhaal: '' }); t.af('abc'); t.zet('abc', 'prio', 'hoog'); uit.push(JSON.stringify(wachtrijSchrijf(t.w).regels[0].aanroep.datum) + ' ' + t.heel() + ' ' + t.opnieuw()); }
  { const t = toestel({}); t.af('abc'); t.metDeHand((q) => { const blok = (nr) => q.regels.slice(0, 3).map((x, i) => Object.assign(JSON.parse(JSON.stringify(x)), { nr: nr + i, blok: 'b' + nr })); q.regels = q.regels.concat(blok(4)); q.volgend = 7; });
    t.terug('abc.2026-12-31'); t.metDeHand((q) => { const laatste = q.regels.slice(-3).map((x, i) => Object.assign(JSON.parse(JSON.stringify(x)), { nr: 10 + i, blok: 'b10' })); q.regels = q.regels.concat(laatste); q.volgend = 13; });
    uit.push(wachtrijAantal(t.w) + ' ' + t.opnieuw() + ' ' + wachtrijAantal(t.w)); }
  { const t = toestel({}, [nieuw('abc.2026-12-31', 'item', { naam: 'x', klaar: T2, van: 'abc' }, 3)]); t.terug('abc.2026-12-31'); t.metDeHand((q) => { q.regels = q.regels.concat(q.regels.map((x, i) => Object.assign(JSON.parse(JSON.stringify(x)), { nr: 4 + i, blok: 'b4' }))); q.volgend = 7; }); const voor3 = t.rij(); uit.push(kort({ rij: () => voor3 }) + ' ' + t.opnieuw() + ' ' + kort(t)); }
  { const t = toestel({ notitie: 'elke week' }); t.af('abc'); t.zet('abc', 'prio', 'hoog'); t.terug('abc.2026-12-31'); t.metDeHand((q) => { q.regels = q.regels.concat(q.regels.slice(-3).map((x, i) => Object.assign(JSON.parse(JSON.stringify(x)), { nr: 8 + i, blok: 'b8' }))); q.volgend = 11; });
    t.haalOp(elders({ notitie: 'elke week' }, T3, KT + 1000000)); uit.push(t.opnieuw() + ' ' + kort(t) + ' ' + t.zie('abc.2026-12-31', ['weg']) + ' ' + t.heel()); }
  { const t = toestel({ herhaal: 'week', datum: '2027-01-07' }, [nieuw('abc.2026-12-31', 'item', { naam: 'x', klaar: T2, van: 'abc' }, 3)]); t.uit('abc');
    t.metDeHand((q) => { q.regels.unshift({ nr: 9, blok: 'b9', aantal: 1, klok: KT, gezien: 100, h: { a: 'zet', id: 'abc', v: 'klaar', w: T1 }, aanroep: { f: 'af', id: 'abc', datum: '2026-12-31', klaar: T1, volg: false, tik: KT } }); q.volgend = 10; }); uit.push(t.opnieuw() + ' ' + t.rij()); }
  { const t = toestel({ herhaal: '' }); t.zet('abc', 'herhaal', 'maand'); t.uit('abc'); t.haalOp([zet('lsa', 'naam', 'Lijst', 500)]); uit.push(t.opnieuw() + ' ' + wachtrijAantal(t.w)); }
  { const t = toestel({}); t.af('abc'); t.metDeHand((q) => { q.regels[0].aanroep.datum = '2026-11-30'; }); uit.push(t.opnieuw() + ' ' + wachtrijSchrijf(t.w).regels[0].aanroep.datum + ' ' + klokken(t).split(' ')[0] + ' ' + t.opnieuw()); }
  { const t = toestel({ aard: 'notitie', herhaal: '', klaar: T1 }); t.terug('abc'); t.zet('abd', 'prio', 'hoog'); t.haalOp([zet('abc', 'klaar', '', 500)]); uit.push(t.opnieuw() + ' ' + t.rij()); }
  return gelijk(uit.join(' // '), '"" true zelfde // 12 anders 0 // 1:G.klaar=!terug | 2:G.van= | 4:G.klaar=!terug | 5:G.van= anders 1:G.klaar=!terug | 2:G.van= // anders 4:abc.prio=hoog | 8:G.weg=' + T2 + '!terug | 9:abc.klaar= | 10:abc.datum=2026-12-31 weg= true'
    + ' // anders 1:abc.herhaal=!uit | 2:abc.klaar= // zelfde 3 // anders 2026-12-31 1@61/100b1x3 zelfde // anders 2:abd.prio=hoog');
});
controle('opnieuw uitrekenen, verwijzingen en blokken (AL5.3): uit een voort verdwijnt alleen de verwijzing die niet meer klopt, de sleutels blijven; een noem die niets meer noemt vervalt, een noem met nog een sleutel blijft; valt de eerste regel van een gewoon blok af, dan krijgt het blok de naam en het aantal van wat overblijft, ook als het meeschuift; tekst op een gedaan item dat een later blok opnieuw maakt, blijft; een afronding met twee regels vink houdt beide nrs', () => {
  const uit = [];
  { const t = toestel({ notitie: 'elke week' }); t.af('abc');
    t.metDeHand((q) => { const R = (nr, h, blok, aantal) => ({ nr, blok, aantal, klok: KT + 5000, gezien: 100, h }), G = 'abc.2026-12-31';
      q.regels.push(R(4, { a: 'zet', id: G, v: 'notitie', w: 'met sleutel', vt: ['90.' + P2, '#1'] }, 'b4', 1), R(5, { a: 'noem', id: G, v: 'notitie', vt: ['#1'] }, 'b5', 2), R(6, { a: 'zet', id: G, v: 'prio', w: 'hoog' }, 'b5', 2),
        R(7, { a: 'noem', id: G, v: 'notitie', vt: ['91.' + P2, '#1'] }, 'b7', 1), R(8, { a: 'nieuw', id: 'abd', s: 'item', v: { naam: 'Nieuw' }, vt: { naam: ['92.' + P2] } }, 'b8', 1)); q.volgend = 9; });
    t.haalOp(elders({ notitie: 'elke week' })); uit.push(t.opnieuw() + ' ' + wachtrijSchrijf(t.w).regels.map((x) => x.nr + x.blok + 'x' + x.aantal + ':' + x.h.a + JSON.stringify(x.h.vt || '')).join(' ') + ' ' + t.heel()); }
  { const t = toestel({ notitie: 'elke week' }, [nieuw('abd', 'item', { naam: 'Tweede', lijst: 'lsa', datum: '2026-W52', herhaal: 'week' }, 3)]); t.af('abc'); t.af('abd'); const eerste = wachtrijSchrijf(t.w).regels.length + 1;
    t.metDeHand((q) => { const R = (nr, h) => ({ nr, blok: 'b' + eerste, aantal: 2, klok: KT + 5000, gezien: 100, h }); q.regels.push(R(eerste, { a: 'noem', id: 'abc.2026-12-31', v: 'notitie', vt: ['#1'] }), R(eerste + 1, { a: 'zet', id: 'abd', v: 'prio', w: 'hoog' })); q.volgend = eerste + 2; });
    t.haalOp(elders({ notitie: 'elke week' }).concat([Object.assign(zet('abd', 'naam', 'Anders', 500), { vt: ['3.' + P1] })])); uit.push(t.opnieuw() + ' ' + wachtrijSchrijf(t.w).regels.slice(-1).map((x) => (x.nr - eerste) + x.blok.replace(String(x.nr), '=') + 'x' + x.aantal + ':' + x.h.a + (x.gezien === 100 ? ' oud' : ' nu')).join() + ' ' + t.heel()); }
  { const t = toestel({}); t.af('abc'); t.terug('abc.2026-12-31'); t.af('abc', T3); t.typ('abc.2026-12-31', 'notitie', 'blijft'); uit.push(t.opnieuw() + ' ' + t.rij().split(' | ').slice(3).join(' | ') + ' ' + t.zie('abc.2026-12-31', ['notitie', 'klaar']) + ' ' + t.heel()); }
  { const veel = Array.from({ length: 1100 }, (x, i) => '[x] vakje ' + i).join('\n'), t = toestel({ notitie: veel }, [nieuw('abc.2026-12-31', 'item', { naam: 'x', notitie: veel.replace(/\[x\]/g, '[ ]'), weg: T2, van: 'abc' }, 3)]);
    t.af('abc'); t.zet('abc', 'prio', 'hoog'); t.haalOp([zet('lsa', 'naam', 'Lijst', 500)]); uit.push(wachtrijSchrijf(t.w).regels.filter((x) => x.h.a === 'vink').map((x) => x.nr + ':' + x.h.k.length).join() + ' ' + t.opnieuw() + ' ' + t.heel()); }
  return gelijk(uit.join(' // '), 'anders 4b4x1:zet["90.' + P2 + '"] 6b6x1:zet"" 7b7x1:noem["91.' + P2 + '"] 8b8x1:nieuw{"naam":["92.' + P2 + '"]} true // anders 1b=x1:zet nu true'
    + ' // anders 10:abc.2026-12-31.notitie=blijft["#7"] notitie=blijft klaar=' + T3 + ' true // 4:999,5:101 zelfde true');
});
controle('opnieuw uitrekenen op willekeurige sessies (AL8): 300 toestellen die tikken, typen, afronden, terugtikken en herhalen uitzetten terwijl een ander toestel de datum verzet, afrondt of de herhaling wijzigt; na elke keer opnieuw uitrekenen is de wachtrij geldig, geeft nog eens uitrekenen niets nieuws, houdt elke regel zijn eigen klok tenzij hij op een record staat van een afronding, terugtik of herhalen uit die anders uitpakte (besluit 11), en is geen gewone regel stil verdwenen: hij staat in de wachtrij of in nietGelukt; de onafhankelijke referentie geeft elke keer precies dezelfde wachtrij en dezelfde nietGelukt', () => {
  const tel = { rondes: 0, anders: 0, zelfde: 0, nietGelukt: 0, weggevallen: 0, nieuweNrs: 0, verwijzingWeg: 0, referentie: 0, geschoven: 0, eigenKlok: 0 };
  for (let i = 0; i < 300; i++) {
    const zaad = ZAAD * 1000 + 67000 + i, r = toeval(zaad), t = toestel(Object.assign(r() < 0.5 ? { 'link.aaaa': 'https://voorbeeld.example/a' } : {}, r() < 0.3 ? { herhaal: '' } : r() < 0.5 ? { herhaal: 'week' } : { notitie: '[ ] een\n[x] twee' }), [nieuw('abd', 'item', { naam: 'Tweede', lijst: 'lsa', datum: '2026-W52', herhaal: 'week' }, 3), nieuw('lsb', 'lijst', {}, 4)]);
    let ver = 500; const hier = (wat) => 'ZAAD=' + zaad + ': ' + wat + '\n  ' + t.rij();
    const gedaan = () => { const l = t.laag(); return Array.from(new Set(wachtrijSchrijf(t.w).regels.filter((x) => x.h.a === 'nieuw').map((x) => x.h.id).concat(['abc.2026-12-31', 'abc']))).filter((x) => isVolledig(recordVan(t.st, l, x))); }; // alleen wat er is: in de app kun je niets doen met een item dat je niet ziet
    for (let stap = 0; stap < 14; stap++) {
      const x = r(), id = r.uit(['abc', 'abd']);
      try {
        if (x < 0.2) t.af(id, r.uit([T1, T3, '2027-01-20T10:00']), r() < 0.3);
        else if (x < 0.32) t.terug(r.uit(gedaan()), r.uit([T2, T3, '2026-12-23T10:00', '2027-02-01T08:00']));
        else if (x < 0.38) t.uit(id);
        else if (x < 0.55) { const veld = r.uit(['naam', 'notitie', 'link.aaaa']); t.typ(r.uit(gedaan().concat(['abd'])), veld, veld === 'link.aaaa' ? r.uit(['', 'https://voorbeeld.example/' + stap]) : 'T' + stap); }
        else if (x < 0.65) t.zet(r.uit(gedaan().concat(['abd'])), 'prio', r.uit(['', 'hoog']));
        else if (x < 0.7) t.erbij([{ a: 'volgorde', o: r.uit(['lsa', 'lsa', 'lsb']), ids: r.uit([['abc'], ['abd', 'abc'], ['abd'], [r.uit(gedaan()), 'abd']]) }]);
        else if (x < 0.75) t.erbij([{ a: 'zet', id: r.uit(gedaan()), v: 'fav', w: '1' }, { a: 'zet', id: 'abd', v: 'fav', w: r.uit(['', '1']) }]);
        else if (x < 0.88) t.haalOp([r.uit([zet(id, 'datum', r.uit(id === 'abc' ? ['2027-01-15', '2026-12-31', '2027-02-28'] : ['2026-W53', '2027-W02']), ++ver), zet(id, 'herhaal', r.uit(['', 'week', id === 'abc' ? 'maand' : 'week']), ++ver), zet(id, 'klaar', r.uit(['', T3]), ++ver), zet('abc.2026-12-31', 'weg', T3, ++ver), zet(id, 'aard', r.uit(['notitie', '']), ++ver), Object.assign(zet('abc', 'link.aaaa', '', ++ver), { vt: ['2.' + P1] })])]);
        else if (x < 0.94) { const hs = herhaalAfronden(t.st, null, id, { datum: veldWaarde(recordVan(t.st, null, id), 'datum'), klaar: T3, volg: false }).handelingen.map((h) => Object.assign({}, h, { h: ++ver })); if (hs.length) t.haalOp(hs); }
      } catch (e) { if (e.soort !== 'gebruik') return hier('stap ' + stap + ': ' + e.message); }
      if (x < 0.75 && r() < 0.6) continue;
      const oud = wachtrijSchrijf(t.w), oudVolgend = oud.volgend, laagOud = t.laag(), zichtbaar = new Set(oud.regels.filter((q) => q.h.id && isVolledig(recordVan(t.st, laagOud, q.h.id))).map((q) => q.nr)), u = t.opnieuw(); tel.rondes++;
      if (/^FOUT/.test(u)) return hier(u);
      const ref = REF.wachtrijOpnieuw(P1, oud, t.refStand(), t.K, { klok: t.klok, gezien: t.gz });
      if (ref.fout || JSON.stringify(ref.ruw) !== JSON.stringify(wachtrijSchrijf(t.w)) || ref.veranderd !== t.laatste.veranderd || JSON.stringify(ref.nietGelukt) !== JSON.stringify(t.laatste.nietGelukt)) return hier('kern en referentie verschillen: ' + (ref.fout || '') + '\n  oud: ' + oud.regels.map((q2) => q2.nr + ':' + JSON.stringify(q2.h).slice(0, 80) + (q2.aanroep ? '!' + q2.aanroep.f : '')).join(' | ') + '\n  referentie: ' + (ref.ruw ? ref.ruw.regels.map((q2) => q2.nr + ':' + JSON.stringify(q2.h).slice(0, 60)).join(' | ') : '') + '\n  niet gelukt kern ' + JSON.stringify(t.laatste.nietGelukt).slice(0, 300) + '\n  niet gelukt referentie ' + JSON.stringify(ref.nietGelukt).slice(0, 300));
      tel.referentie++;
      const nieuwQ = wachtrijSchrijf(t.w), nrsNieuw = nieuwQ.regels.map((x2) => x2.nr), nietNrs = t.laatste.nietGelukt.map((x2) => x2.nr);
      if (!t.heel()) return hier('de wachtrij is niet meer geldig: ' + JSON.stringify(wachtrijLees(P1, nieuwQ, 100).apart).slice(0, 300));
      if (new Set(nrsNieuw).size !== nrsNieuw.length) return hier('een nr staat er twee keer');
      let laagNa; try { laagNa = wachtlaagVan(t.st, wachtrijHandelingen(t.w, t.K)); } catch (e) { return hier('de wachtlaag kan niet gemaakt worden: ' + e.message); }
      { const voorNieuw = (q) => { const gezien2 = new Set(), fout2 = new Set(); const gemaakt = new Set(); for (const x2 of q.regels) { if (x2.h.a === 'nieuw') { if (gezien2.has(x2.h.id) && !gemaakt.has(x2.h.id)) fout2.add(x2.h.id); gemaakt.add(x2.h.id); } else if (x2.h.id && !gemaakt.has(x2.h.id)) gezien2.add(x2.h.id); } return fout2; }, was = voorNieuw(oud);
        for (const id2 of voorNieuw(nieuwQ)) if (!was.has(id2) && !isVolledig(recordVan(t.st, null, id2))) return hier('een regel op ' + id2 + ' staat vóór de nieuw van dat record'); }
      { const zet2 = (x2) => (x2.h.a === 'volgorde' ? x2.h.ids.map((y) => y + ' volgorde') : x2.h.a === 'zet' ? [x2.h.id + ' ' + x2.h.v] : []), plekOud = new Map(oud.regels.map((x2, n) => [x2.nr, n])), laatst = new Map();
        for (const x2 of nieuwQ.regels) { if (!plekOud.has(x2.nr)) continue; for (const k2 of zet2(x2)) { if (laatst.has(k2) && laatst.get(k2) > plekOud.get(x2.nr)) return hier('twee regels die ' + k2 + ' zetten zijn van volgorde gewisseld (regel ' + x2.nr + ')'); laatst.set(k2, plekOud.get(x2.nr)); } } }
      for (const q of nieuwQ.regels) if (zichtbaar.has(q.nr) && q.h.id && !isVolledig(recordVan(t.st, laagNa, q.h.id))) return hier('regel ' + q.nr + ' staat nu op een record dat er niet is: ' + JSON.stringify(q.h) + '\n  oud: ' + oud.regels.map((q2) => q2.nr + ':' + JSON.stringify(q2.h).slice(0, 80) + (q2.aanroep ? '!' + q2.aanroep.f : '')).join(' | '));
      if (!t.laatste.veranderd) { tel.zelfde++; if (JSON.stringify(nieuwQ) !== JSON.stringify(oud) || nietNrs.length) return hier('niet veranderd, toch anders'); continue; }
      tel.anders++; tel.nietGelukt += nietNrs.length; tel.nieuweNrs += nrsNieuw.filter((n) => n >= oudVolgend).length;
      /* besluit 11: een regel houdt zijn eigen klok en gezien, of heeft die van nu; die van nu heeft hij alleen als hij op een
         record staat van een blok met een aanroep (oud of nieuw). Een regel op een heel ander record houdt dus altijd zijn klok. */
      const vanAanroep = new Set(); for (const q of [oud, nieuwQ]) for (const x2 of q.regels) { const eerste = q.regels.find((y) => y.blok === x2.blok); if (eerste.aanroep) { vanAanroep.add(eerste.aanroep.id); if (x2.h.id) vanAanroep.add(x2.h.id); } }
      /* Wat meeschuift trekt zijn eigen records mee (een blok gaat als geheel), en een volgorde de latere volgordes van dezelfde ouder. */
      const ouders = new Set(), raaktAanroep = (h) => (h.a === 'volgorde' ? ouders.has(h.o) || h.ids.some((y) => vanAanroep.has(y)) : vanAanroep.has(h.id));
      let geschoven = false;
      for (const x2 of nieuwQ.regels) {
        const o2 = oud.regels.find((y) => y.nr === x2.nr), eigen = o2 && o2.klok === x2.klok && o2.gezien === x2.gezien, vanNu = x2.klok === t.klok && x2.gezien === t.gz;
        if (!eigen && !vanNu) return hier('regel ' + x2.nr + ' heeft niet zijn eigen klok en ook niet die van nu');
        if (!eigen && geschoven === false) geschoven = true;
        if (eigen && geschoven && !(o2.klok === t.klok)) return hier('regel ' + x2.nr + ' houdt zijn klok maar staat achter een regel die naar achteren schoof');
        if (!eigen) { tel.geschoven++; const blok2 = nieuwQ.regels.filter((y) => y.blok === x2.blok); if (!blok2.some((y) => raaktAanroep(y.h))) return hier('regel ' + x2.nr + ' kreeg de klok van nu, maar staat in een blok zonder regel op een record waar een afronding, terugtik of herhalen uit over gaat: ' + JSON.stringify(x2.h)); for (const y of blok2) if (y.h.a === 'volgorde') ouders.add(y.h.o); else vanAanroep.add(y.h.id); } else tel.eigenKlok++;
      }
      /* geen gewone regel stil weg: alleen een blok met een aanroep, een regel van zo\'n blok en een noem mogen verdwijnen */
      for (const x2 of oud.regels) {
        if (nrsNieuw.indexOf(x2.nr) !== -1 || nietNrs.indexOf(x2.nr) !== -1) continue;
        const eerste = oud.regels.find((y) => y.blok === x2.blok);
        if (!eerste.aanroep && x2.h.a !== 'noem') return hier('regel ' + x2.nr + ' (' + JSON.stringify(x2.h) + ') is stil verdwenen');
        tel.weggevallen++;
      }
      for (const x2 of nieuwQ.regels) { const o2 = oud.regels.find((y) => y.nr === x2.nr); if (o2 && JSON.stringify(o2.h.vt || null) !== JSON.stringify(x2.h.vt || null) && !oud.regels.find((y) => y.blok === o2.blok).aanroep) tel.verwijzingWeg++; }
      const eenRij = t.rij() + ' ## ' + klokken(t), weer = t.opnieuw(); if (weer !== 'zelfde') return hier('nog eens uitrekenen geeft weer iets nieuws: ' + weer + '\n  oud: ' + oud.regels.map((q) => q.nr + ':' + JSON.stringify(q.h).slice(0, 70) + (q.aanroep ? '!' + q.aanroep.f : '')).join(' | ') + '\n  na een keer: ' + eenRij + '\n  na twee keer: ' + klokken(t));
    }
  }
  if (process.env.METING) console.log('      meting 28: opnieuw uitrekenen: ' + JSON.stringify(tel));
  return (tel.anders > 150 && tel.zelfde > 150 && tel.nietGelukt > 8 && tel.weggevallen > 100 && tel.nieuweNrs > 25 && tel.verwijzingWeg > 2 && tel.geschoven > 200 && tel.eigenKlok > 200) || 'te weinig gezien: ' + JSON.stringify(tel);
});
controle('prestatienorm 14, opnieuw uitrekenen (AL): 2.000 wachtende regels waaronder 40 afrondingen; verandert er niets, dan hooguit 400 ms; is de datum van de eerste actie elders verzet (alles erna krijgt de klok van nu), dan ook hooguit 400 ms; zonder aanroep in de wachtrij hooguit 5 ms (elk de beste van drie)', () => {
  const basis = [nieuw('lsa', 'lijst', {}, 1)]; for (let i = 0; i < 40; i++) basis.push(nieuw('h' + i.toString(36).padStart(2, '0'), 'item', { naam: 'Actie ' + i, lijst: 'lsa', datum: '2026-12-31', herhaal: 'week' }, 2 + i));
  const maak = (meer) => { const x = LK.standNieuw(); LK.standBijwerken(x, LK.rondeVan(x, LK.handelingenLees(basis, P1).hs)); if (meer) LK.standBijwerken(x, LK.rondeVan(x, LK.handelingenLees(meer, P2).hs)); return x; };
  const st = maak(), K0 = { correctie: 0, laatsteEigen: 100 }; let w = LK.wachtrijNieuw(P1), zonder = LK.wachtrijNieuw(P1), klok = KT;
  const erbij = (q, handelingen, aanroep) => LK.wachtrijErbij(q, Object.assign({ handelingen, klok: ++klok, gezien: 100 }, aanroep ? { aanroep } : {}), K0).wachtrij;
  for (let i = 0; i < 2000; i++) zonder = erbij(zonder, [{ a: 'zet', id: 'i' + i.toString(36).padStart(3, '0'), v: 'prio', w: 'hoog' }]);
  for (let i = 0; i < 40; i++) {
    const id = 'h' + i.toString(36).padStart(2, '0'), u = LK.herhaalAfronden(st, null, id, { datum: '2026-12-31', klaar: T1, volg: false });
    w = erbij(w, u.handelingen.slice(), { f: 'af', id, datum: u.keer, klaar: T1, volg: false });
    for (let j = 0; j < 47; j++) w = erbij(w, [{ a: 'zet', id: 'i' + (i * 47 + j).toString(36).padStart(3, '0'), v: 'prio', w: 'hoog' }]);
  }
  const st2 = maak([zet('h00', 'datum', '2027-01-05', 500)]), tijd = (q, stand, gezien) => { let beste = Infinity, u = null; for (let k = 0; k < 3; k++) { const t0 = process.hrtime.bigint(); u = LK.wachtrijOpnieuw(q, stand, K0, { klok: KT + 99999, gezien }); beste = Math.min(beste, Number(process.hrtime.bigint() - t0) / 1e6); } return [beste, u]; };
  const [tZelfde, uZelfde] = tijd(w, st, 100), [tAnders, uAnders] = tijd(w, st2, 500), [tZonder, uZonder] = tijd(zonder, st2, 500);
  if (process.env.METING) console.log('      meting 29: opnieuw uitrekenen bij ' + LK.wachtrijAantal(w) + ' wachtende regels met 40 afrondingen: niets veranderd ' + tZelfde.toFixed(0) + ' ms, alles opnieuw ' + tAnders.toFixed(0) + ' ms, zonder aanroep ' + tZonder.toFixed(3) + ' ms');
  if (uZelfde.veranderd || !uAnders.veranderd || uZonder.veranderd || LK.wachtrijAantal(uAnders.wachtrij) !== LK.wachtrijAantal(w)) return 'de opzet klopt niet';
  return process.env.MUTATIE ? true : (tZelfde <= 400 && tAnders <= 400 && tZonder <= 5) || 'niets veranderd ' + tZelfde.toFixed(0) + ' ms, alles opnieuw ' + tAnders.toFixed(0) + ' ms, zonder aanroep ' + tZonder.toFixed(2) + ' ms';
});
controle('het blok Synckern: alles wat het zegt te geven bestaat, en de lijst WACHTEND klopt met wat de app buiten het blok nog niet aanroept', () => {
  const js = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((x) => x[1]).join('\n');
  const buiten = js.replace(/\/\* == blok Synckern ==[\s\S]*?\/\* == einde Synckern == \*\//, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const mist = GEEFT.filter((n) => typeof K.uit[n] !== 'function'), wacht = GEEFT.filter((n) => !new RegExp('(?<![.\\w$])' + n + '\\s*\\(').test(buiten));
  return gelijk([GEEFT.length >= 41 ? '' : 'Geeft is te kort: ' + GEEFT.length, mist.length ? 'bestaat niet: ' + mist.join() : '', wacht.slice().sort().join() === WACHTEND.slice().sort().join() ? '' : 'WACHTEND hoort te zijn: ' + wacht.join()].filter(Boolean).join('; '), '');
});
controle('het blok Synckern is zuiver en hangt niet van het apparaat af: geen DOM, opslag, klok, toeval of wachten; geen URL-ontleder, taalinstelling, Unicode-tabellen of normalisatie', () => gelijk((blokTekst[2].replace(/\/\*[\s\S]*?\*\//g, '')
  .match(/\b(document|window|indexedDB|localStorage|Date|Math\.random|fetch|await|async|setTimeout|crypto|navigator|URL|Intl|localeCompare|toLocale\w*|normalize|toLowerCase|toUpperCase)\b|\\p\{|\\[sSwWbB]|\/[a-z]*u[a-z]*[;,)\s]/g) || []).join(), ''));
controle('het blok staat op zichzelf: het laadt in een lege omgeving, zonder de rest van de app (dat is hierboven gebeurd), en alleen de kern kent de vorm van velden: deze tests lezen een veld nergens rechtstreeks uit', () => {
  const zelf = fs.readFileSync(__filename, 'utf8').split('\n').filter((r) => /\.(velden|tekst|vink)\s*\[|\.(velden|tekst|vink)\.(get|set|has|keys|values|entries|forEach)\b/.test(r) && r.indexOf('deze regel zelf') === -1); // deze regel zelf
  return gelijk([typeof K.URL, typeof K.document, zelf.length].join(), 'undefined,undefined,0');
});

console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (sync, ' + path.basename(path.dirname(APP)) + '/' + path.basename(APP) + ', ZAAD=' + ZAAD + ')');
process.exit(fout ? 1 : 0);
