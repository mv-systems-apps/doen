/* Tests voor het overzetten van de oude gegevens naar records van de nieuwe sync, en weer terug (de blokken Overzetten en
   Teruglezen in doen.html, regeltabel BW en BX), met node:   node overzet-tests.cjs
   Met APP=<pad> een andere versie controleren; ALLEEN=<stuk van de naam> draait alleen die controles; ZAAD=<getal> andere
   willekeurige gegevens. Exitcode 1 bij een fout.

   Opzet: de hele kern wordt los geladen. De oude gegevens gaan als bestand door de leesfunctie van de app zelf (leesBestand),
   zoals bij een echt bestand. De narekening (`reken`) staat hier apart uitgeschreven, per veld, en deelt geen code met het blok. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const APP = process.env.APP || path.join(__dirname, 'doen.html'), html = require('./test-hulp.cjs').metOud(fs.readFileSync(APP, 'utf8')), ZAAD = +process.env.ZAAD || 20261228;
const van = html.indexOf('/* == kern == */'), tot = html.indexOf('/* == einde kern == */');
if (van < 0 || tot < 0) throw new Error('de kern is niet gevonden');
const K = new Function("'use strict';" + html.slice(van, tot) + '; return { Synckern, Overzet, Terug, leesBestand, FORMAAT, dubbeleIds, isGedaan };')();
const SK = K.Synckern, FORMAAT = K.FORMAAT, overzet = K.Overzet.overzet;
const controles = [];
function controle(naam, fn) { if (!process.env.ALLEEN || naam.indexOf(process.env.ALLEEN) !== -1) controles.push([naam, fn]); }
function gelijk(a, b) { return a === b ? true : 'verwacht ' + JSON.stringify(b) + ', kreeg ' + JSON.stringify(a); }

const MOMENT = Date.UTC(2026, 11, 28, 10, 0);
const lees = (o) => { const u = K.leesBestand(JSON.stringify(Object.assign({ versie: FORMAAT }, o))); if (!u.ok) throw new Error(u.reden + ' ' + (u.detail || '')); return u.model; };
/* { '': {...}, m01: {...} }: de bestanden als gewone objecten. */
const wereld = (bestanden) => ({ centraal: lees(bestanden[''] || {}), mappen: new Map(Object.keys(bestanden).filter((b) => b).map((b) => [b, lees(bestanden[b])])), moment: MOMENT });
const zet = (bestanden) => overzet(wereld(bestanden));
/* Een record als tekst: elk veld met zijn waarde, en met `tijd` ook de tijd van zijn sleutel. */
const toon = (r, tijd) => r.id + '{' + SK.veldNamen(r).sort().map((v) => v + '=' + SK.veldWaarde(r, v) + (tijd ? '@' + new Date(SK.veldSleutel(r, v)[0]).toISOString().slice(0, 16) + SK.veldSleutel(r, v)[1] : '')).join(',') + '}';
const alles = (u, tijd) => u.records.map((r) => toon(r, tijd)).join(' ');
const verslag = (u) => u.verslag.niet.map((x) => [x.b, x.soort, x.id, x.veld, x.reden].join('/')).join(' ') + ' | ' + u.verslag.hernoemd.map((x) => x.soort + ':' + x.b + '/' + x.id + '>' + x.naar).join(' ') + ' | mist ' + u.verslag.mist.join();

controle('een gewone wereld (BW2, BW3): een map onder Context?, een lijst in zijn map, een item in zijn lijst, zonder lijst en zonder map; een regel uit Archief wordt een afgerond item; elk veld gaat mee', () => {
  const u = zet({ '': { mappen: { map01: { naam: 'Huis', kleur: 'groen', notitie: 'n', link: 'https://voorbeeld.nl/a', prio: 'laag', tags: '#werk', vast: '1', fav: '3' } }, items: { los01: { naam: 'Zonder map' } } },
    map01: { map: { id: 'map01', naam: 'Huis' }, lijsten: [{ id: 'lst01', naam: 'Winkel', fav: '2', notitie: 'ln', tags: '#a #b' }], items: {
      itm01: { naam: 'melk', lijst: 'lst01', datum: '2026-12-29', notitie: 'halfvol\n[ ] twee', link: 'https://voorbeeld.nl/melk', prio: 'hoog', vast: '1', inbox: '1', uitgesteld: '2027-01-02' },
      itm02: { naam: 'los', soort: 'notitie', lijst: 'bestaatniet'.slice(0, 5) }, itm03: { naam: 'huur', datum: '2026-12-31', herhaal: 'maand', herhaalNa: '1', maanddag: '31', klaar: '2026-11-30T09:00' }, itm04: { naam: 'gedaan', klaar: '2026-12-01T08:00', volg: '1', van: 'itm03' } },
    archief: { arc01: { naam: 'oud', tijd: '2025-03-04T10:00', datum: '2025-03-04', herhaal: 'week', lijst: 'lst01', notitie: 'an', link: 'https://voorbeeld.nl/oud', wat: 'notitie' } } } });
  return gelijk(alles(u) + ' || ' + JSON.stringify(u.verslag.aantal) + ' ' + verslag(u), 'arc01{aard=notitie,datum=2025-03-04,herhaalde=week,klaar=2025-03-04T10:00,lijst=lst01,link.oud1=https://voorbeeld.nl/oud,naam=oud,notitie=an,soort=item} itm01{datum=2026-12-29,inbox=1,lijst=lst01,link.oud1=https://voorbeeld.nl/melk,naam=melk,notitie=halfvol\n[ ] twee,prio=hoog,soort=item,uitgesteld=2027-01-02,vast=1} itm02{aard=notitie,lijst=0map01,naam=los,soort=item} itm03{datum=2026-12-31,herhaal=maand,herhaalNa=1,klaar=2026-11-30T09:00,lijst=0map01,maanddag=31,naam=huur,soort=item} itm04{herhaalde=maand,klaar=2026-12-01T08:00,lijst=0map01,naam=gedaan,soort=item,van=itm03,volg=1} los01{lijst=00000,naam=Zonder map,soort=item} lst01{fav=1,map=map01,naam=Winkel,notitie=ln,soort=lijst,tags=#a #b,volgorde=map01 2} map01{context=000,fav=1,kleur=groen,link.oud1=https://voorbeeld.nl/a,naam=Huis,notitie=n,prio=laag,soort=map,tags=#werk,volgorde=000 3} || {"mappen":1,"lijsten":1,"open":4,"gedaan":1,"archief":1,"gekoppeld":0,"dubbel":0}  |  | mist ');
});
controle('de sleutels (BW5): de tijd uit gew, anders opu, anders op, anders 2020; klaar zijn eigen tijd; een archiefregel helemaal zijn tijd; plaatselijke tijd als wereldtijd; nooit later dan het moment; profiel omzet', () => {
  const u = zet({ '': { mappen: { map01: { naam: 'M' } } }, map01: { items: {
    aaa01: { naam: 'a', datum: '2026-01-01', op: '2026-05-01T12:00', opu: '2026-05-01T10:00', gew: 'datum=2026-06-02T11:11 lijst=2026-06-03T11:11' }, aaa02: { naam: 'b', op: '2026-05-01T12:00', klaar: '2026-07-01T09:00' },
    aaa03: { naam: 'c', opu: '2031-01-01T00:00', klaar: '2099-01-01T00:00' } }, archief: { arc01: { naam: 'd', tijd: '2025-03-31T23:59', gewijzigd: '2026-01-01T00:00', datum: '2025-03-31' } } } });
  return gelijk(alles(u, true), 'aaa01{datum=2026-01-01@2026-06-02T11:11omzet,gemaakt=2026-05-01T12:00@2026-05-01T10:00omzet,lijst=0map01@2026-06-03T11:11omzet,naam=a@2026-05-01T10:00omzet,soort=item@2026-05-01T10:00omzet} aaa02{gemaakt=2026-05-01T12:00@2026-05-01T12:00omzet,klaar=2026-07-01T09:00@2026-07-01T09:00omzet,lijst=0map01@2026-05-01T12:00omzet,naam=b@2026-05-01T12:00omzet,soort=item@2026-05-01T12:00omzet} aaa03{klaar=2099-01-01T00:00@2026-12-28T10:00omzet,lijst=0map01@2026-12-28T10:00omzet,naam=c@2026-12-28T10:00omzet,soort=item@2026-12-28T10:00omzet} arc01{datum=2025-03-31@2025-03-31T23:59omzet,klaar=2025-03-31T23:59@2025-03-31T23:59omzet,lijst=0map01@2025-03-31T23:59omzet,naam=d@2025-03-31T23:59omzet,soort=item@2025-03-31T23:59omzet} map01{context=000@2020-01-01T00:00omzet,naam=M@2020-01-01T00:00omzet,soort=map@2020-01-01T00:00omzet}');
});
controle('afgerond of niet (BW4): het laatste vinkje van een herhalende actie gaat alleen mee als hij ook in de nieuwe regels herhaalt; zo is elk item na het overzetten precies zo open of gedaan als in de app', () => {
  const items = {}; let n = 0; for (const datum of ['', '2026-12-29', '2026-W53', '2026-12', '2026-K4', '2026']) for (const herhaal of ['', 'week', 'maand', 'kwartaal', 'halfjaar', 'jaar']) for (const soort of ['', 'actie', 'notitie']) for (const klaar of ['', '2026-12-03T10:00'])
    items['i' + String(++n).padStart(4, '0')] = Object.assign({ naam: 'x' }, datum && { datum }, herhaal && { herhaal }, soort && { soort }, klaar && { klaar });
  const w = wereld({ '': { mappen: { map01: { naam: 'M' } } }, map01: { items } }), u = overzet(w), mis = u.records.filter((r) => SK.veldWaarde(r, 'soort') === 'item' && SK.isAfgerond(r) !== K.isGedaan(w.mappen.get('map01').items.get(r.id))).map((r) => toon(r));
  return gelijk(mis.join(' ') + ' ' + u.records.length + ' ' + u.records.filter((r) => SK.herhaalt(r)).length + ' ' + JSON.stringify(u.verslag.aantal), ' 217 56 {"mappen":1,"lijsten":0,"open":198,"gedaan":18,"archief":0,"gekoppeld":0,"dubbel":0}');
});
controle('Archief en het item dat ernaar verwijst (BW2): een afgerond item met die verwijzing blijft en de regel vervalt; is het item weer open, staat het in een ander bestand of verwijst het nergens naar, dan blijft de regel; een gedane keer krijgt de herhaling van zijn actie', () => {
  const arc = (n) => ({ naam: 'regel ' + n, tijd: '2026-01-0' + n + 'T10:00' });
  const u = zet({ '': { mappen: { map01: { naam: 'M' }, map02: { naam: 'N' } } }, map01: { items: { itm01: { naam: 'gedaan', klaar: '2026-01-01T10:00', archief: 'arc01' }, itm02: { naam: 'open', archief: 'arc02' }, itm03: { naam: 'herhaalt', datum: '2026-02-01', herhaal: 'week', klaar: '2026-01-03T10:00', archief: 'arc03' }, itm04: { naam: 'keer', klaar: '2026-01-04T10:00', van: 'itm03' }, itm05: { naam: 'keer van niets', klaar: '2026-01-04T10:00', van: 'wegwe' }, itm06: { naam: 'vreemd', klaar: '2026-01-05T10:00', archief: 'arc05' } }, archief: { arc01: arc(1), arc02: arc(2), arc03: arc(3), arc04: arc(4) } },
    map02: { items: {}, archief: { arc05: arc(5) } } });
  return gelijk(u.records.filter((r) => SK.veldWaarde(r, 'soort') === 'item').map((r) => r.id + ':' + SK.veldWaarde(r, 'naam') + ':' + SK.isAfgerond(r) + ':' + SK.veldWaarde(r, 'van') + ':' + SK.veldWaarde(r, 'herhaalde')).join(' ') + ' ' + JSON.stringify(u.verslag.aantal), 'arc02:regel 2:true:: arc03:regel 3:true:: arc04:regel 4:true:: arc05:regel 5:true:: itm01:gedaan:true:: itm02:open:false:: itm03:herhaalt:false:: itm04:keer:true:itm03:week itm05:keer van niets:true:wegwe: itm06:vreemd:true:: {"mappen":2,"lijsten":0,"open":2,"gedaan":4,"archief":4,"gekoppeld":1,"dubbel":0}');
});
controle('één kenmerk, één record (BW6): hetzelfde item in twee bestanden: de nieuwste telt, zoals in de app; zonder verschil blijven ze allebei; een kenmerk dat al bezet is of met 0 begint krijgt een nieuw, en verwijzingen gaan mee', () => {
  const u = zet({ '': { mappen: { map01: { naam: 'M', fav: '1' }, '0ab': { naam: 'Nul' }, abc: { naam: 'abc' } }, items: { map01: { naam: 'item met het kenmerk van een map' } } },
    map01: { lijsten: [{ id: 'abc', naam: 'lijst als map', fav: '4' }], items: { dub01: { naam: 'oud', ontv: '2026-01-01T10:00' }, dub02: { naam: 'gelijk 1', lijst: 'abc' }, act01: { naam: 'actie', datum: '2026-12-29', herhaal: 'week' }, lng4567890ab: { naam: 'lang 1' } }, archief: { dub02: { naam: 'regel', tijd: '2026-01-01T10:00' } } },
    '0ab': { lijsten: [{ id: 'abc', naam: 'nog een' }], items: { dub01: { naam: 'nieuw', ontv: '2026-02-01T10:00' }, dub02: { naam: 'gelijk 2', lijst: 'abc' }, kee01: { naam: 'keer', klaar: '2026-01-01T10:00', van: 'dub02' }, kee02: { naam: 'keer elders', klaar: '2026-01-01T10:00', van: 'act01' }, lng4567890ab: { naam: 'lang 2' } } }, abc: {} });
  return gelijk(u.records.map((r) => r.id + ':' + ['naam', 'map', 'lijst', 'van', 'volgorde'].map((v) => SK.veldWaarde(r, v)).join('/')).join(' ') + ' || ' + verslag(u) + ' ' + JSON.stringify(u.verslag.aantal), 'a0ab:Nul//// abc:abc//// abc2:nog een/a0ab/// abc3:lijst als map/map01///map01 4 act01:actie//0map01// dub01:nieuw//0a0ab// dub02:gelijk 2//abc2// dub022:gelijk 1//abc3// dub023:regel//0map01// kee01:keer//0a0ab/dub02/ kee02:keer elders//0a0ab/act01/ lng4567890a2:lang 1//0map01// lng4567890ab:lang 2//0a0ab// map01:M////000 1 map012:item met het kenmerk van een map//00000// ||  | map:/0ab>a0ab lijst:0ab/abc>abc2 lijst:map01/abc>abc3 item:/map01>map012 item:map01/dub02>dub022 item:map01/lng4567890ab>lng4567890a2 archief:map01/dub02>dub023 | mist  {"mappen":3,"lijsten":2,"open":7,"gedaan":2,"archief":1,"gekoppeld":0,"dubbel":1}');
});
controle('wat niet past staat in het verslag, zonder de inhoud (BW7, BW8): een te lange naam of notitie, een onbekend veld, een record en een deel dat de app niet leest, een ontbrekend mapbestand, een mapbestand zonder map; de rest van het record gaat door', () => {
  const u = zet({ '': { iets: 1, mappen: { map01: { naam: 'M', geheim: 'x' }, map09: { naam: 'zonder bestand' } }, items: {} }, map01: { items: { aaa01: { naam: 'n'.repeat(1001), datum: '2026-12-29' }, aaa02: { naam: 'groot', notitie: 'geheim ' + 'n'.repeat(100001) }, aaa03: { naam: 'goed', eigen: 'y', datum: 'geen datum' }, aaa04: { naam: '' }, 'FOUT!': { naam: 'z' } }, archief: { arc01: { naam: 'zonder tijd' } } },
    map05: { map: { id: 'map05', naam: 'Uit de kop' }, items: { bbb01: { naam: 'in map05' } } }, map06: { lijsten: [{ id: 'lst06', naam: 'L' }], items: { bbb02: { naam: 'zonder kop' }, bbb03: { naam: 'in lijst', lijst: 'lst06' } } } });
  return gelijk(alles(u) + ' || ' + verslag(u) + ' ' + JSON.stringify(u.verslag.aantal) + ' geheim ' + (JSON.stringify(u.verslag).indexOf('geheim ') !== -1), 'aaa01{datum=2026-12-29,lijst=0map01,soort=item} aaa02{lijst=0map01,naam=groot,soort=item} aaa03{lijst=0map01,naam=goed,soort=item} bbb01{lijst=0map05,naam=in map05,soort=item} bbb02{lijst=00000,naam=zonder kop,soort=item} bbb03{lijst=lst06,naam=in lijst,soort=item} lst06{map=0000,naam=L,soort=lijst} map01{context=000,naam=M,soort=map} map05{context=000,naam=Uit de kop,soort=map} map09{context=000,naam=zonder bestand,soort=map} || map05/map/map05//uit-kop map06/map/map06//geen-map /map/map01/geheim/onbekend map01/item/aaa01/naam/waarde map01/item/aaa02/notitie/waarde map01/item/aaa03/datum/waarde map01/item/aaa03/eigen/onbekend ///iets/onbekend map01/item/aaa04//kapot map01/item/FOUT!//kapot map01/archief/arc01//kapot |  | mist map09 {"mappen":3,"lijsten":1,"open":6,"gedaan":0,"archief":0,"gekoppeld":0,"dubbel":0} geheim false');
});
controle('de boekhouding van de oude sync (het deel verwerkt) wordt niet gemeld, een ander onbekend deel wel (BW7)', () => {
  const v = { abcdefgh: { t: '2026-12-01T10:00', r: [] } }, u = zet({ '': { mappen: { map01: { naam: 'M' } }, verwerkt: v }, map01: { map: { id: 'map01', naam: 'M' }, verwerkt: v, iets: { a: 1 } } });
  return gelijk(verslag(u), 'map01///iets/onbekend |  | mist ');
});
controle('de aanroep (BW1): zonder model, zonder Map of met een moment dat niet kan is een fout; het moment is de hoogste tijd; de records zijn van de kern en staan op kenmerk; de uitkomst laadt als stand', () => {
  const w = wereld({ '': { items: { zzz01: { naam: 'z' }, aaa01: { naam: 'a' } } } }), fout = [undefined, {}, { centraal: w.centraal, mappen: {}, moment: 5 }, { centraal: w.centraal, mappen: new Map(), moment: 0 }, { mappen: new Map(), moment: 5 }].map((x) => { try { overzet(x); return 'mag'; } catch (e) { return 'fout'; } }).join();
  const u = overzet(w), stand = SK.standNieuw(new Map(u.records.map((r) => [r.id, r])));
  return gelijk([fout, u.records.map((r) => r.id).join(), SK.stukkenVan(stand).map((p) => p[0] + p[1].length).join()].join(' '), 'fout,fout,fout,fout,fout aaa01,zzz01 open-02');
});

/* ---------- willekeurige gegevens ---------- */
const toeval = (z) => { let s = z >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const TEKENS = 'abcdefghijkmnpqrstuvwxyz23456789';
function maakWereld(z, aantal, dicht) {
  const r = toeval(z), kies = (l) => l[Math.floor(r() * l.length)], kans = (p) => r() < p, id = () => { let s = ''; for (let i = 0; i < (dicht ? 3 : 5); i++) s += TEKENS[Math.floor(r() * (dicht ? 4 : TEKENS.length))]; return s; };
  const dag = () => new Date(Date.UTC(2024, 0, 1) + Math.floor(r() * 1100) * 864e5).toISOString().slice(0, 10), tijd = () => dag() + 'T' + String(Math.floor(r() * 24)).padStart(2, '0') + ':' + String(Math.floor(r() * 60)).padStart(2, '0');
  const mapIds = Array.from({ length: 1 + Math.floor(r() * 6) }, id), b = { '': { mappen: {}, items: {} } };
  const soms = (o, veld, p, f) => { if (kans(p)) o[veld] = f(); };
  const items = (lijsten, n) => { const uit = {}, ids = Array.from({ length: n }, id); for (const i of ids) { const o = uit[i] = { naam: 'item ' + i + ' é' + Math.floor(r() * 99) };
    soms(o, 'soort', 0.2, () => kies(['notitie', 'actie'])); soms(o, 'lijst', 0.7, () => kies(lijsten.concat(['nietb']))); soms(o, 'datum', 0.6, () => kies([dag(), dag().slice(0, 7), dag().slice(0, 4), '2026-W10', '2025-K3'])); soms(o, 'herhaal', 0.25, () => kies(['week', 'maand', 'kwartaal', 'halfjaar', 'jaar']));
    soms(o, 'herhaalNa', 0.1, () => '1'); soms(o, 'maanddag', 0.1, () => String(1 + Math.floor(r() * 31))); soms(o, 'notitie', 0.4, () => 'regel een\n[ ] twee ' + Math.floor(r() * 999) + '\n[x] drie'); soms(o, 'link', 0.2, () => 'https://voorbeeld.nl/' + i); soms(o, 'klaar', 0.4, tijd);
    for (const v of ['vast', 'inbox', 'volg']) soms(o, v, 0.1, () => '1'); soms(o, 'prio', 0.2, () => kies(['hoog', 'laag'])); soms(o, 'uitgesteld', 0.1, () => kies(['1', dag()])); soms(o, 'van', 0.15, () => kies(ids)); soms(o, 'archief', 0.2, () => 'g' + kies(ids)); soms(o, 'op', 0.8, tijd); soms(o, 'opu', 0.6, tijd); soms(o, 'ontv', 0.2, tijd);
    soms(o, 'gew', 0.3, () => 'datum=' + tijd() + ' naam=' + tijd()); } return uit; };
  const archief = (lijsten, n, ids) => { const uit = {}; for (let i = 0; i < n; i++) { const o = uit['g' + (kans(0.5) && ids.length ? kies(ids) : id())] = { naam: 'regel ' + i, tijd: tijd() }; soms(o, 'datum', 0.5, dag); soms(o, 'herhaal', 0.2, () => 'week'); soms(o, 'notitie', 0.3, () => 'an ' + i); soms(o, 'lijst', 0.6, () => kies(lijsten.concat(['nietb']))); soms(o, 'link', 0.1, () => 'https://voorbeeld.nl/r' + i); soms(o, 'wat', 0.1, () => 'notitie'); soms(o, 'gewijzigd', 0.1, tijd); } return uit; };
  b[''].items = items([], Math.floor(aantal / 10));
  for (const m of mapIds) { const k = b[''].mappen[m] = { naam: 'map ' + m }; soms(k, 'fav', 0.4, () => String(1 + Math.floor(r() * 9))); soms(k, 'kleur', 0.4, () => kies(['groen', 'paars'])); soms(k, 'prio', 0.2, () => 'laag'); soms(k, 'tags', 0.2, () => '#werk'); soms(k, 'notitie', 0.2, () => 'mn'); soms(k, 'link', 0.2, () => 'https://voorbeeld.nl/m');
    const lijsten = Array.from(new Set(Array.from({ length: Math.floor(r() * 5) }, id))), it = items(lijsten, Math.floor(aantal / mapIds.length));
    b[m] = { map: { id: m, naam: 'map ' + m }, lijsten: lijsten.map((l) => Object.assign({ id: l, naam: 'lijst ' + l }, kans(0.3) ? { fav: '2' } : {}, kans(0.2) ? { prio: 'laag', notitie: 'ln' } : {})), items: it, archief: archief(lijsten, Math.floor(aantal / mapIds.length / 2), Object.keys(it)) }; }
  return b;
}
/* De narekening: van elk oud record zijn nieuwe, veld voor veld. Geeft de verschillen. */
function reken(w, u) {
  const mis = [], nieuw = new Map(u.records.map((r) => [r.id, r])), her = new Map(u.verslag.hernoemd.map((x) => [x.soort + ':' + x.b + '/' + x.id, x.naar])), wordt = (soort, b, id) => her.get(soort + ':' + b + '/' + id) || id, gezien = new Set();
  const dub = new Set(K.dubbeleIds([['', w.centraal]].concat(Array.from(w.mappen))).map((d) => d.b + '/' + d.id));
  const kijk = (soort, b, r, verwacht) => { const id = wordt(soort, b, r.id), n = nieuw.get(id); if (!n || gezien.has(id)) { mis.push('geen record ' + soort + ' ' + b + '/' + r.id); return; } gezien.add(id);
    const v = Object.keys(verwacht).filter((k) => verwacht[k]), f = SK.veldNamen(n); if (v.slice().sort().join() !== f.slice().sort().join()) mis.push(id + ' velden ' + f.filter((x) => !v.includes(x)) + ' te veel, ' + v.filter((x) => !f.includes(x)) + ' te weinig');
    for (const k of v) { if (SK.veldWaarde(n, k) !== verwacht[k]) mis.push(id + '.' + k); const s = SK.veldSleutel(n, k); if (!s || s[1] !== 'omzet' || s[0] > w.moment) mis.push(id + '.' + k + ' sleutel'); } };
  for (const m of w.centraal.mappen.values()) kijk('map', '', m, { soort: 'map', context: '000', naam: m.naam, notitie: m.notitie, 'link.oud1': m.link, kleur: m.kleur, prio: m.prio, tags: m.tags, fav: m.fav ? '1' : '', volgorde: m.fav ? '000 ' + m.fav : '' });
  let gekoppeld = 0;
  for (const [b, m] of [['', w.centraal]].concat(Array.from(w.mappen))) {
    const mapId = b ? wordt('map', '', b) : '', plek = (l) => (l && m.lijsten.has(l) ? wordt('lijst', b, l) : b ? '0' + mapId : '00000'), weg = new Set();
    for (const l of m.lijsten.values()) kijk('lijst', b, l, { soort: 'lijst', map: mapId, naam: l.naam, notitie: l.notitie, 'link.oud1': l.link, prio: l.prio, tags: l.tags, fav: l.fav ? '1' : '', volgorde: l.fav ? mapId + ' ' + l.fav : '' });
    for (const r of m.items.values()) { if (dub.has(b + '/' + r.id)) continue; const gedaan = !!r.klaar && !r.herhaal, past = { 10: 'week maand kwartaal halfjaar jaar', 8: 'week', 7: r.datum[5] === 'K' ? 'kwartaal halfjaar jaar' : 'maand kwartaal halfjaar jaar', 4: 'jaar' }[(r.datum || '').length] || '', herhaalt = !!r.herhaal && r.soort !== 'notitie' && past.split(' ').includes(r.herhaal);
      if (gedaan && r.archief) weg.add(r.archief); const bron = m.items.get(r.van), elders = !bron || dub.has(b + '/' + r.van) ? [['', w.centraal]].concat(Array.from(w.mappen).sort((x, y) => (x[0] < y[0] ? -1 : 1))).find(([c, n]) => n.items.has(r.van) && !dub.has(c + '/' + r.van)) : [b];
      kijk('item', b, r, { soort: 'item', naam: r.naam, notitie: r.notitie, 'link.oud1': r.link, lijst: plek(r.lijst), aard: r.soort, datum: r.datum, herhaal: r.herhaal, herhaalNa: r.herhaalNa, maanddag: r.maanddag, vast: r.vast, prio: r.prio, inbox: r.inbox, uitgesteld: r.uitgesteld, volg: r.volg, gemaakt: r.op,
        van: r.van ? (elders ? wordt('item', elders[0], r.van) : r.van) : '', klaar: gedaan || herhaalt ? r.klaar : '', herhaalde: gedaan && bron ? bron.herhaal : '' }); }
    for (const r of m.archief.values()) { if (weg.has(r.id)) { gekoppeld++; continue; } kijk('archief', b, r, { soort: 'item', naam: r.naam, notitie: r.notitie, 'link.oud1': r.link, lijst: plek(r.lijst), aard: r.wat, datum: r.datum, klaar: r.tijd, herhaalde: r.herhaal }); }
  }
  if (gezien.size !== u.records.length) mis.push('te veel records: ' + (u.records.length - gezien.size));
  const a = u.verslag.aantal; if (a.mappen + a.lijsten + a.open + a.gedaan + a.archief !== u.records.length || a.gekoppeld !== gekoppeld || a.dubbel !== dub.size) mis.push('de telling klopt niet ' + JSON.stringify(a));
  return mis;
}
controle('willekeurige gegevens, veld voor veld nagerekend, ook met kenmerken die vaak samenvallen; nog eens overzetten, of met de bestanden in een andere volgorde, geeft precies hetzelfde; de invoer verandert niet', () => {
  const mis = []; let hernoemd = 0, dubbel = 0, gekoppeld = 0, n = 0;
  for (let z = 0; z < 60; z++) {
    const b = maakWereld(ZAAD + z, 60, z % 2 === 1), w = wereld(b), voor = JSON.stringify(Array.from(w.mappen).map(([k, m]) => [k, Array.from(m.items), Array.from(m.archief)])), u = overzet(w);
    mis.push(...reken(w, u).slice(0, 3).map((x) => 'zaad ' + (ZAAD + z) + ': ' + x));
    const om = {}; for (const k of Object.keys(b).reverse()) om[k] = Object.assign({}, b[k], { items: Object.fromEntries(Object.entries(b[k].items || {}).reverse()) });
    const x = zet(om); if (JSON.stringify(x.records.map(SK.recordSchrijf)) !== JSON.stringify(u.records.map(SK.recordSchrijf)) || JSON.stringify(x.verslag.hernoemd) !== JSON.stringify(u.verslag.hernoemd)) mis.push('zaad ' + (ZAAD + z) + ': volgorde telt');
    if (JSON.stringify(Array.from(w.mappen).map(([k, m]) => [k, Array.from(m.items), Array.from(m.archief)])) !== voor) mis.push('invoer gewijzigd');
    if (u.verslag.niet.length || u.verslag.mist.length) mis.push('zaad ' + (ZAAD + z) + ': ' + verslag(u)); hernoemd += u.verslag.hernoemd.length; dubbel += u.verslag.aantal.dubbel; gekoppeld += u.verslag.aantal.gekoppeld; n += u.records.length;
  }
  return gelijk(mis.slice(0, 5).join('; ') + [hernoemd > 100, dubbel > 20, gekoppeld > 20, n > 2000].join(), 'true,true,true,true');
});
/* ---------- teruglezen (BX) ---------- */
const standVan = (records) => SK.standNieuw(new Map(records.map((r) => [r.id, r])));
const gelezen = (ruw, p) => SK.handelingenLees(ruw, p || 'aaaaaaa1').hs;
/* Een stand uit losse handelingen: elk [id, soort, velden]. */
const bouw = (rij) => { const s = SK.standNieuw(new Map()); SK.standBijwerken(s, SK.rondeVan(s, gelezen(rij.map(([id, soort, velden], i) => ({ a: 'nieuw', id, s: soort, v: velden, h: 1000 + i }))))); return s; };
const kort = (m) => ['mappen', 'lijsten', 'items'].map((d) => Array.from(m[d].values()).sort((a, b) => (a.id < b.id ? -1 : 1)).map((r) => r.id + '{' + Object.keys(r).filter((k) => k !== 'id' && r[k] && k !== 'extra').map((k) => k + '=' + r[k]).join(',') + '}').join(' ')).filter(Boolean).join(' ');
const heel = (u) => '[' + kort(u.centraal) + ']' + Array.from(u.mappen).sort().map(([b, m]) => ' ' + b + '(' + m.map.naam + ')[' + kort(m) + ']').join('');
controle('heen en terug (BX6): willekeurige gegevens overzetten en teruglezen geeft veld voor veld hetzelfde, ook met kenmerken die samenvallen; de vergelijking ziet elk veld dat anders is, een record dat mist en een dat te veel is', () => {
  const mis = []; let aantal = 0;
  for (let z = 0; z < 60; z++) { const w = wereld(maakWereld(ZAAD + z, 60, z % 2 === 1)), u = overzet(w), t = K.Terug.terugMaak().lees(standVan(u.records), null), v = K.Overzet.vergelijk(w, t, u.verslag); aantal += v.aantal;
    if (v.verschil.length || v.aantal !== u.records.length) mis.push('zaad ' + (ZAAD + z) + ': ' + JSON.stringify(v.verschil.slice(0, 3)) + ' ' + v.aantal + '/' + u.records.length); }
  /* Elk veld van elk record één keer anders gemaakt. */
  const w = wereld({ '': { mappen: { map01: { naam: 'M' } }, items: { los01: { naam: 'l' } } }, map01: { lijsten: [{ id: 'lst01', naam: 'L' }], items: { itm01: { naam: 'i', lijst: 'lst01' }, act01: { naam: 'a', datum: '2026-12-29', herhaal: 'week', klaar: '2026-12-22T10:00' } }, archief: { arc01: { naam: 'r', tijd: '2026-01-01T10:00' } } } }), u = overzet(w), gemist = [];
  for (const [b, deel, id, velden] of [['', 'mappen', 'map01', 'naam notitie link kleur fav prio tags'], ['map01', 'lijsten', 'lst01', 'naam notitie link fav prio tags'], ['map01', 'items', 'itm01', 'naam notitie link datum herhaal herhaalNa maanddag vast prio inbox uitgesteld volg op soort lijst van klaar'], ['map01', 'items', 'act01', 'klaar'], ['', 'items', 'los01', 'naam'], ['map01', 'items', 'arc01', 'naam notitie link datum soort klaar herhaalde lijst']]) for (const veld of velden.split(' ')) {
    const t = K.Terug.terugMaak().lees(standVan(u.records), null), verz = (b ? t.mappen.get(b) : t.centraal)[deel]; verz.set(id, Object.assign({}, verz.get(id), { [veld]: 'anders' })); const x = K.Overzet.vergelijk(w, t, u.verslag).verschil; if (x.length !== 1 || x[0].veld !== veld || x[0].id !== id) gemist.push(id + '.' + veld + JSON.stringify(x)); }
  const t = K.Terug.terugMaak().lees(standVan(u.records), null); t.mappen.get('map01').items.delete('itm01'); t.centraal.items.set('erbij', { id: 'erbij' });
  if (![w && t.centraal.mappen.get('map01'), t.mappen.get('map01').lijsten.get('lst01'), t.mappen.get('map01').items.get('act01')].every(Object.isFrozen)) gemist.push('een record is te veranderen');
  return gelijk(mis.slice(0, 4).join(' ') + gemist.join(' ') + (aantal > 2000) + ' ' + JSON.stringify(K.Overzet.vergelijk(w, t, u.verslag).verschil), 'true [{"b":"map01","soort":"item","id":"itm01","veld":"mist"},{"b":"","soort":"item","id":"erbij","veld":"extra"}]');
});
controle('de prullenbak: wat weg is, het laatste vooraan, met waar het terugkomt; een keer die weer open ging is niet weggegooid', () => {
  const basis = [['map01', 'map', { naam: 'M' }], ['map02', 'map', { naam: 'Oud', weg: '2026-01-01T10:00' }], ['lst01', 'lijst', { naam: 'L', map: 'map01' }], ['lst02', 'lijst', { naam: 'Oud', map: 'map01', weg: '2026-01-01T10:00' }],
    ['itm01', 'item', { naam: 'eerst', lijst: 'lst01', notitie: 'n', weg: '2026-05-01T10:00' }], ['itm02', 'item', { naam: 'er nog', lijst: 'lst01' }], ['itm03', 'item', { naam: 'lijst weg', lijst: 'lst02', weg: '2026-05-01T10:00' }], ['itm04', 'item', { naam: 'map weg', lijst: '0map02', weg: '2026-05-01T10:00' }]];
  const s0 = bouw(basis), T = K.Terug.terugMaak(); T.lees(s0, null); const w = T.weggegooid(), x = (id) => { const y = T.weggegooidItem(id, s0, null); return y ? y.b + '/' + y.item.lijst + '/' + y.item.naam + '/' + y.weg : 'niets'; };
  /* Een gedane keer die weer open ging: de losse actie en het weggaan van de keer vlak na elkaar, van hetzelfde profiel. */
  const V = { naam: 'V', van: 'act01', klaar: '2026-05-01T09:00', datum: '2026-05-01', gemaakt: '2026-04-01T09:00' }, W = '2026-05-02T10:00', keer = (...rest) => { const s = SK.standNieuw(new Map()), U = K.Terug.terugMaak(); SK.standBijwerken(s, SK.rondeVan(s, gelezen([{ a: 'nieuw', id: 'act01.2026-05-01', s: 'item', v: V, h: 1000 }].concat(rest)))); U.lees(s, null); return U.weggegooid().map((y) => (y.id === 'los01' ? 'los' : 'keer')).join('+') || '-'; };
  const los = (h, gemaakt) => ({ a: 'nieuw', id: 'los01', s: 'item', v: { naam: 'V', gemaakt: gemaakt || V.gemaakt }, h }), z = (id, w, h) => ({ a: 'zet', id: id || 'act01.2026-05-01', v: 'weg', w, h });
  const uit = [keer(los(2000), z('', W, 2001)), keer(los(2000), z('', W, 2005)), keer(los(2000, '2026-05-02T09:59'), z('', W, 2001)), keer(los(2000), z('', W, 2001), z('los01', W, 3000)), keer(los(2000), z('', W, 2001), z('', '', 3000), z('los01', W, 3001)), keer(los(2000), z('', W, 2001), z('', '', 3000), z('', W, 4000)), keer()];
  /* Het verkeer zet iets in de stand voordat er opnieuw gelezen is, met iets dat hier nog wacht: ook dan is de prullenbak te openen. */
  const laagVan = (s) => SK.wachtlaagVan(s, gelezen([{ a: 'zet', id: 'itm02', v: 'naam', w: 'wacht', h: 9000 }])), s1 = bouw(basis), V1 = K.Terug.terugMaak(); V1.lees(s1, laagVan(s1)); SK.standBijwerken(s1, SK.rondeVan(s1, gelezen([{ a: 'zet', id: 'lst01', v: 'weg', w: W, h: 9500 }])));
  uit.push(V1.weggegooid().map((y) => V1.weggegooidItem(y.id, s1, laagVan(s1)).item.lijst || '-').join(''));
  return gelijk([w.map((y) => y.id).sort().join(), w[0].id, x('itm01'), x('itm02'), x('itm03'), x('itm04'), x('map02')].concat(uit).join(' '), 'itm01,itm03,itm04 itm04 map01/lst01/eerst/2026-05-01T10:00 niets map01//lijst weg/2026-05-01T10:00 //map weg/2026-05-01T10:00 niets - keer keer los - keer - ---');
});
controle('teruglezen, de velden (BX5): de eerste link die niet leeg is, in de volgorde van linkvolgorde; de getoonde stand van de vakjes; een afgerond item zonder herhaal; zonder naam; favorieten met en zonder plek', () => {
  const regel = SK.vakjesVanTekst('[ ] een\n[x] twee'), s = bouw([['map01', 'map', { naam: 'M', fav: '1', volgorde: '000 7', kleur: 'groen', tags: '#a' }], ['map02', 'map', { naam: 'N', fav: '1' }], ['map03', 'map', { naam: 'O', fav: '1' }], ['map04', 'map', { fav: '', volgorde: '000 9' }], ['lst02', 'lijst', { naam: 'b', map: 'map01', fav: '1', volgorde: 'map01 2' }], ['lst01', 'lijst', { naam: 'a', map: 'map01', fav: '1' }],
    ['itm01', 'item', { naam: 'links', lijst: 'lst01', 'link.aaaa': 'https://voorbeeld.nl/a', 'link.bbbb': 'https://voorbeeld.nl/b', 'link.cccc': '', linkvolgorde: 'cccc bbbb aaaa' }], ['itm02', 'item', { naam: 'een link', lijst: '0map01', 'link.zzzz': 'https://voorbeeld.nl/z' }],
    ['itm03', 'item', { lijst: 'lst02', notitie: '[ ] een\n[x] twee', ['vink.' + regel[0].regel + '.1']: '1', ['vink.' + regel[1].regel + '.1']: '' }], ['itm04', 'item', { naam: 'af', lijst: 'lst02', herhaal: 'week', klaar: '2026-01-01T10:00', aard: 'actie', gemaakt: '2025-01-01T10:00', herhaalde: 'maand', van: 'itm09' }], ['itm05', 'item', { naam: 'herhaalt', lijst: 'lst02', datum: '2026-01-08', herhaal: 'week', klaar: '2026-01-01T10:00' }]]);
  return gelijk(heel(K.Terug.terugMaak().lees(s, null)), '[map01{naam=M,kleur=groen,fav=7,tags=#a} map02{naam=N,fav=8} map03{naam=O,fav=9} map04{naam=(zonder naam)}] map01(M)[lst01{naam=a,fav=3} lst02{naam=b,fav=2} itm01{naam=links,lijst=lst01,link=https://voorbeeld.nl/b} itm02{naam=een link,link=https://voorbeeld.nl/z} itm03{naam=(zonder naam),lijst=lst02,notitie=[x] een\n[ ] twee} itm04{naam=af,soort=actie,lijst=lst02,klaar=2026-01-01T10:00,van=itm09,op=2025-01-01T10:00,herhaalde=maand} itm05{naam=herhaalt,lijst=lst02,datum=2026-01-08,herhaal=week,klaar=2026-01-01T10:00}] map02(N)[] map03(O)[] map04((zonder naam))[]');
});
controle('teruglezen, het nummer van een favoriet (BX5): zonder ouder telt het ook; van een andere of weggegooide ouder niet; nooit boven 999; per ouder apart en zonder nummer op kenmerk', () => {
  const lijst = (id, map, volgorde) => [id, 'lijst', Object.assign({ naam: id, map, fav: '1' }, volgorde ? { volgorde } : {})];
  const s = bouw([['map02', 'map', { naam: 'b', fav: '1' }], ['map01', 'map', { naam: 'a', fav: '1' }], ['map03', 'map', { naam: 'weg', weg: '2026-01-01T10:00' }], ['map04', 'map', { naam: 'd', fav: '1', volgorde: '000 998' }], ['map05', 'map', { naam: 'e', fav: '1', volgorde: '000 5000' }],
    lijst('lst01', '000', '000 4'), lijst('lst02', 'map03', 'map03 7'), lijst('lst03', 'map01', 'map02 6'), lijst('lst04', 'map01', 'map01 2'), lijst('lst09', 'map02'), lijst('lst05', 'map02')]);
  const w = wereld({ '': { lijsten: [{ id: 'lst01', naam: 'los', fav: '3' }] } }), u = overzet(w), T = K.Terug.terugMaak(), leeg = T.lees(standVan([]), null);
  return gelijk(heel(K.Terug.terugMaak().lees(s, null)) + ' || ' + JSON.stringify(K.Overzet.vergelijk(w, K.Terug.terugMaak().lees(standVan(u.records), null), u.verslag)) + ' leeg ' + heel(leeg) + leeg.gewijzigd.size + ' ' + heel(T.lees(bouw([['itm01', 'item', { naam: 'eerste' }]]), null)) + ' alleen items ' + heel(K.Terug.terugMaak().lees(bouw([['itm01', 'item', { naam: 'eerste' }]]), null)), '[map01{naam=a,fav=999} map02{naam=b,fav=999} map04{naam=d,fav=998} map05{naam=e,fav=999} lst01{naam=lst01,fav=4} lst02{naam=lst02,fav=5}] map01(a)[lst03{naam=lst03,fav=3} lst04{naam=lst04,fav=2}] map02(b)[lst05{naam=lst05,fav=1} lst09{naam=lst09,fav=2}] map04(d)[] map05(e)[] || {"verschil":[],"aantal":1} leeg []1 [itm01{naam=eerste}] alleen items [itm01{naam=eerste}]');
});
controle('teruglezen, waar iets staat (BX3, BX4): een lege map heeft een model; een lijst van een weggegooide map staat bij de losse items, met zijn items; een item van een weggegooide lijst blijft in zijn map, zonder lijst; weggegooid en onvolledig staan nergens; de context telt niet', () => {
  const s = bouw([['ctx01', 'context', { naam: 'C' }], ['map01', 'map', { naam: 'leeg', context: 'ctx01' }], ['map02', 'map', { naam: 'M' }], ['map03', 'map', { naam: 'weg', weg: '2026-01-01T10:00' }], ['lst01', 'lijst', { naam: 'weg', map: 'map02', weg: '2026-01-01T10:00' }], ['lst02', 'lijst', { naam: 'blijft', map: 'map03' }], ['lst03', 'lijst', { naam: 'nergens' }],
    ['itm01', 'item', { naam: 'a', lijst: 'lst01' }], ['itm02', 'item', { naam: 'b', lijst: 'lst02' }], ['itm03', 'item', { naam: 'c', lijst: '0map03' }], ['itm04', 'item', { naam: 'd', lijst: '0map02' }], ['itm05', 'item', { naam: 'e', lijst: '0map01', weg: '2026-01-01T10:00' }], ['itm06', 'item', { naam: 'f', lijst: '0ctx01' }], ['itm07', 'item', { naam: 'g' }], ['itm08', 'item', { naam: 'h', lijst: '00000' }], ['itm09', 'item', { naam: 'i', lijst: 'lst03' }]]);
  SK.standBijwerken(s, SK.rondeVan(s, gelezen([{ a: 'zet', id: 'onv01', v: 'prio', w: 'hoog', h: 5000 }])));
  return gelijk(heel(K.Terug.terugMaak().lees(s, null)), '[map01{naam=leeg} map02{naam=M} lst02{naam=blijft} lst03{naam=nergens} itm02{naam=b,lijst=lst02} itm03{naam=c} itm06{naam=f} itm07{naam=g} itm08{naam=h} itm09{naam=i,lijst=lst03}] map01(leeg)[] map02(M)[itm01{naam=a} itm04{naam=d}]');
});
controle('teruglezen na een wijziging (BX2): alleen het model waarin iets veranderde is nieuw, en daarin alleen het record; ook door een wachtende wijziging, een verhuizing, weggooien en terugzetten; een andere stand werkt ook', () => {
  const s = bouw([['map01', 'map', { naam: 'M' }], ['map02', 'map', { naam: 'N', fav: '1' }], ['lst01', 'lijst', { naam: 'L', map: 'map01' }], ['itm01', 'item', { naam: 'a', lijst: 'lst01' }], ['itm02', 'item', { naam: 'b', lijst: 'lst01' }], ['itm03', 'item', { naam: 'c', lijst: '0map02' }], ['itm04', 'item', { naam: 'd' }]]), T = K.Terug.terugMaak(), uit = [];
  let laag = null, u = T.lees(s, laag), h = 9000; uit.push('eerst ' + Array.from(u.gewijzigd).sort().join('+'));
  const stap = (naam, ruw, vast) => { const oud = u, hs = gelezen(ruw.map((x) => Object.assign({ h: ++h }, x))); if (vast) { SK.standBijwerken(s, SK.rondeVan(s, hs)); laag = null; } else laag = laag ? SK.wachtlaagErbij(s, laag, hs) : SK.wachtlaagVan(s, hs); u = T.lees(s, laag);
    const zelfde = (d) => { let n = 0, alle = 0; for (const [b, m] of [['', u.centraal]].concat(Array.from(u.mappen))) { for (const [id, r] of m[d]) { alle++; if (Array.from([['', oud.centraal]].concat(Array.from(oud.mappen))).some(([, x]) => x[d].get(id) === r)) n++; } } return n + '/' + alle; };
    const mods = [['', u.centraal]].concat(Array.from(u.mappen)).filter(([b, m]) => m === (b ? oud.mappen.get(b) : oud.centraal)).map((x) => x[0] || 'centraal').join('+');
    uit.push(naam + ': ' + Array.from(u.gewijzigd).map((b) => b || 'centraal').sort().join('+') + ' zelfde model ' + mods + ' items ' + zelfde('items') + (heel(u) === heel(K.Terug.terugMaak().lees(s, laag)) ? '' : ' ANDERS')); };
  const zetHs = (id, v, w) => ({ a: 'zet', id, v, w });
  stap('niets', []); stap('tik', [zetHs('itm01', 'prio', 'hoog')]); stap('verhuizen', [zetHs('itm02', 'lijst', '0map02')]); stap('lijst weg', [zetHs('lst01', 'weg', '2026-01-01T10:00')]); stap('lijst terug', [zetHs('lst01', 'weg', '')]); stap('map weg', [zetHs('map02', 'weg', '2026-01-01T10:00')]); stap('naam van een map', [zetHs('map01', 'naam', 'Mm')]); stap('de laag weg, iets van een ander', [zetHs('itm04', 'datum', '2026')], true); stap('vastgelegd wat al wachtte', [zetHs('itm03', 'prio', 'laag')]); stap('nu vast', [zetHs('itm03', 'prio', 'laag')], true); stap('nieuwe map', [{ a: 'nieuw', id: 'map03', s: 'map', v: { naam: 'O', fav: '1' } }], true);
  const x = bouw([['itm09', 'item', { naam: 'ander toestel' }]]); u = T.lees(x, null); uit.push('andere stand: ' + Array.from(u.gewijzigd).map((b) => b || 'centraal').sort().join('+') + ' ' + heel(u));
  return gelijk(uit.join(' | '), 'eerst +map01+map02 | niets:  zelfde model centraal+map01+map02 items 4/4 | tik: map01 zelfde model centraal+map02 items 3/4 | verhuizen: map01+map02 zelfde model centraal items 3/4 | lijst weg: map01 zelfde model centraal+map02 items 3/4 | lijst terug: map01 zelfde model centraal+map02 items 3/4 | map weg: centraal+map02 zelfde model map01 items 4/4 | naam van een map: centraal+map01 zelfde model  items 4/4 | de laag weg, iets van een ander: centraal+map01+map02 zelfde model  items 1/4 | vastgelegd wat al wachtte: map02 zelfde model centraal+map01 items 3/4 | nu vast:  zelfde model centraal+map01+map02 items 4/4 | nieuwe map: centraal+map03 zelfde model map01+map02 items 4/4 | andere stand: centraal+map01+map02+map03 [itm09{naam=ander toestel}]');
});
controle('willekeurige wijzigingen: een lezer die meeloopt geeft na elke stap hetzelfde als een verse lezer, en noemt precies de modellen die anders zijn; wat gelijk bleef is hetzelfde object', () => {
  const mis = []; let stappen = 0, samen = 0;
  for (let z = 0; z < 25; z++) { const w = wereld(maakWereld(ZAAD + 500 + z, 40)), r = toeval(ZAAD + 900 + z), kies = (l) => l[Math.floor(r() * l.length)], s = standVan(overzet(w).records), T = K.Terug.terugMaak(); let laag = null, u = T.lees(s, null), h = MOMENT + 1000;
    const ids = Array.from(SK.momentopname(s).keys()), oudersVan = ids.filter((id) => SK.veldWaarde(SK.recordVan(s, null, id), 'soort') !== 'item');
    for (let i = 0; i < 40; i++) { const id = kies(ids), rec = SK.recordVan(s, laag, id), soort = SK.veldWaarde(rec, 'soort'), ouder = { item: 'lijst', lijst: 'map', map: 'context' }[soort], n = 'n' + z + 'x' + i;
      const ruw = r() < 0.15 ? { a: 'nieuw', id: n, s: kies(['item', 'lijst', 'map', 'context']), v: { naam: n, lijst: kies(oudersVan), map: kies(oudersVan) } } : { a: 'zet', id: r() < 0.5 ? id : kies(oudersVan), v: kies(['naam', 'weg', 'weg', ouder, ouder, 'fav', 'volgorde', 'prio', 'notitie']), h: 0 };
      if (ruw.a === 'zet') ruw.w = { naam: 'nm' + i, weg: r() < 0.5 ? '' : '2026-01-01T10:00', fav: r() < 0.5 ? '' : '1', volgorde: '000 ' + (1 + i), prio: 'laag', notitie: '[ ] n' + i }[ruw.v] ?? kies([kies(oudersVan), '0' + kies(oudersVan), '00000', '']); if (ruw.a === 'nieuw') ids.push(n);
      const hs = gelezen([Object.assign(ruw, { h: ++h })]); if (!hs.length) continue; if (r() < 0.4) { SK.standBijwerken(s, SK.rondeVan(s, hs)); laag = null; } else laag = laag && r() < 0.8 ? SK.wachtlaagErbij(s, laag, hs) : SK.wachtlaagVan(s, hs);
      const oud = u, vers = K.Terug.terugMaak().lees(s, laag); u = T.lees(s, laag); stappen++; const van = (q) => new Map([['', q.centraal]].concat(Array.from(q.mappen))), a = van(oud), b = van(u), c = van(vers), een = (m) => (m ? (m.map ? m.map.naam : '') + kort(m) : null);
      for (const k of new Set([...a.keys(), ...b.keys(), ...c.keys()])) { if (een(b.get(k)) !== een(c.get(k))) mis.push('zaad ' + z + ' stap ' + i + ' ' + k + ' ' + JSON.stringify(ruw)); const anders = een(a.get(k)) !== een(b.get(k)); if (anders !== u.gewijzigd.has(k) || (!anders && a.get(k) !== b.get(k))) mis.push('zaad ' + z + ' stap ' + i + ' gewijzigd ' + k + ' ' + JSON.stringify(ruw)); if (!anders) samen++; } } }
  return gelijk(mis.slice(0, 3).join('; ') + [stappen > 700, samen > 2000].join(), 'true,true');
});
controle('andere versies: nieuwste eerst, met sleutel; het item is alleen nieuw als er een versie bij komt, weggaat of anders is', () => {
  const s = bouw([['itm01', 'item', { naam: 'a' }]]), T = K.Terug.terugMaak(), uit = []; let h = 9000, r = T.lees(s, null).centraal.items.get('itm01');
  const stap = (ruw, p) => { SK.standBijwerken(s, SK.rondeVan(s, SK.handelingenLees([Object.assign({ id: 'itm01', h: ++h }, ruw)], p).hs)); const n = T.lees(s, null).centraal.items.get('itm01'); uit.push((n === r ? 'zelfde ' : 'nieuw ') + (n.versies || []).map((v) => v.veld + ':' + v.tekst + ':' + (v.sleutel === v.t + '.' + v.sleutel.split('.')[1])).join('+')); r = n; };
  stap({ a: 'zet', v: 'notitie', w: 'een' }, 'aaaaaaa1'); stap({ a: 'zet', v: 'notitie', w: 'twee' }, 'aaaaaaa2'); stap({ a: 'zet', v: 'prio', w: '' }, 'aaaaaaa2'); stap({ a: 'zet', v: 'notitie', w: 'drie' }, 'aaaaaaa3');
  const oudste = r.versies[1].sleutel; stap({ a: 'zet', v: 'notitie', w: 'drie', vt: [oudste, h + '.aaaaaaa3'] }, 'aaaaaaa1'); stap({ a: 'zet', v: 'notitie', w: 'twee' }, 'aaaaaaa1'); stap({ a: 'zet', v: 'notitie', w: 'drie', vt: [h + '.aaaaaaa1'] }, 'aaaaaaa1');
  return gelijk(uit.join(' | '), 'nieuw  | nieuw notitie:een:true | zelfde notitie:een:true | nieuw notitie:twee:true+notitie:een:true | nieuw notitie:twee:true | nieuw notitie:drie:true | nieuw notitie:twee:true');
});
controle('de tijdzone van het toestel telt niet mee', () => {
  const b = maakWereld(ZAAD, 40), oud = process.env.TZ, uit = []; for (const tz of ['Europe/Amsterdam', 'America/Los_Angeles', 'Pacific/Auckland']) { process.env.TZ = tz; new Date().getTimezoneOffset(); uit.push(JSON.stringify(zet(b).records.map(SK.recordSchrijf))); } if (oud === undefined) delete process.env.TZ; else process.env.TZ = oud;
  return gelijk([uit[0] === uit[1], uit[1] === uit[2]].join(), 'true,true');
});
controle('snelheid: 5.000 items binnen 400 ms en 50.000 binnen 4 s op de bouwmachine (de tijd groeit mee met het aantal, niet sneller)', () => {
  if (process.env.MUTATIE) return true;
  const meet = (n) => { const w = wereld(maakWereld(ZAAD, n)); const t = performance.now(); const u = overzet(w); return [performance.now() - t, u.records.length]; }; meet(2000); const a = meet(5000), b = meet(50000);
  console.log('      ' + a[1] + ' records in ' + a[0].toFixed(0) + ' ms, ' + b[1] + ' in ' + b[0].toFixed(0) + ' ms');
  return a[0] < 400 && b[0] < 4000 ? true : a[0].toFixed() + ' en ' + b[0].toFixed() + ' ms';
});

controle('snelheid van het teruglezen: na een tik is een model van 5.000 items binnen 25 ms bij, en van 50.000 binnen 250 ms, op de bouwmachine', () => {
  if (process.env.MUTATIE) return true;
  const meet = (n) => { const s = standVan(overzet(wereld(maakWereld(ZAAD, n))).records), T = K.Terug.terugMaak(), id = Array.from(SK.momentopname(s)).find(([, r]) => SK.veldWaarde(r, 'soort') === 'item')[0]; let t = performance.now(); T.lees(s, null); const eerst = performance.now() - t, rij = []; let laag = null;
    for (let i = 0; i < 15; i++) { const hs = gelezen([{ a: 'zet', id, v: 'prio', w: i % 2 ? 'hoog' : 'laag', h: MOMENT + i }]); laag = laag ? SK.wachtlaagErbij(s, laag, hs) : SK.wachtlaagVan(s, hs); t = performance.now(); T.lees(s, laag); rij.push(performance.now() - t); } return [eerst, rij.sort((x, y) => x - y)[7]]; };
  meet(2000); const a = meet(5000), b = meet(50000); console.log('      5.000: eerst ' + a[0].toFixed(0) + ' ms, na een tik ' + a[1].toFixed(1) + ' ms; 50.000: ' + b[0].toFixed(0) + ' en ' + b[1].toFixed(1) + ' ms');
  return a[1] < 25 && b[1] < 250 ? true : 'te traag';
});

let goed = 0, fout = 0;
if (!controles.length) { fout++; console.log('FOUT  geen enkele controle gedraaid (ALLEEN=' + process.env.ALLEEN + ')'); }
for (const [naam, fn] of controles) {
  let r; try { r = fn(); } catch (e) { r = e.message; }
  if (r === true) { goed++; console.log('ok    ' + naam.slice(0, 110)); } else { fout++; console.log('FOUT  ' + naam + ' — ' + r); }
}
console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (overzet, ' + path.relative(path.dirname(__dirname), APP) + ', ZAAD=' + ZAAD + ')');
process.exitCode = fout ? 1 : 0;
