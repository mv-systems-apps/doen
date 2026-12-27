/* Tests voor de schil om de toestelopslag (de module "Toestelopslag van de nieuwe sync" in doen.html), met node:
     NODE_PATH=<map met fake-indexeddb> node schil-tests.cjs
   Met APP=<pad> een andere versie controleren; ALLEEN=<stuk van de naam> draait alleen die controles. Exitcode 1 bij
   een fout.

   Opzet: de blokken Synckern en Synctoestel en de module worden los geladen, met een nagebootste IndexedDB
   (fake-indexeddb, alleen testgereedschap) en een nagebootst kanaal tussen vensters. Eén profiel is één opslag met
   één kanaal; elk venster is een eigen lading van de module op dat profiel, zoals twee vensters in een browser.
   Een profiel kan het schrijven laten mislukken (zoals een volle opslag). Echte tijden van IndexedDB meet dit
   niet: dat kan alleen in een browser. */
'use strict';
const fs = require('fs');
const path = require('path');
const { IDBFactory } = require('fake-indexeddb');

const APP = process.env.APP || path.join(__dirname, 'doen.html');
const html = fs.readFileSync(APP, 'utf8');
const stuk = (begin, eind) => { const a = html.indexOf(begin), b = html.indexOf(eind, a); if (a < 0 || b < 0) throw new Error('niet gevonden: ' + begin); return html.slice(a, b + eind.length); };
const CODE = stuk('/* == blok Synckern ==', '/* == einde Synckern == */') + stuk('/* == blok Synctoestel ==', '/* == einde Synctoestel == */') +
  stuk('/* == module Toestelopslag van de nieuwe sync ==', '/* == einde module Toestelopslag van de nieuwe sync == */');
const laad = new Function('indexedDB', 'BroadcastChannel', 'crypto', 'setTimeout', "'use strict';" + CODE + '; return { Synckern, Synctoestel, Syncschil };');

const controles = [];
function controle(naam, fn) { if (!process.env.ALLEEN || naam.indexOf(process.env.ALLEEN) !== -1) controles.push([naam, fn]); }
function gelijk(a, b) { return a === b ? true : 'verwacht ' + JSON.stringify(b) + ', kreeg ' + JSON.stringify(a); }
const P1 = 'aaaaaaa1', P2 = 'bbbbbbb2', KT = 1767312000000;
const even = () => new Promise((r) => setImmediate(r));
const rust = async () => { for (let i = 0; i < 80; i++) await even(); };
/* Alle wekkers van een venster laten aflopen (opnieuw proberen, meeverversen). */
const wek = async (x) => { await rust(); while (x.wekkers.length) { x.wekkers.shift()(); await rust(); } };

/* Eén browserprofiel: een eigen opslag en een eigen kanaal. `stuk` laat elke schrijftransactie mislukken. */
function profiel() {
  const p = { fabriek: new IDBFactory(), kanalen: new Set(), stuk: false, vensters: 0, gelezen: 0 };
  class Kanaal {
    constructor() { p.kanalen.add(this); this.onmessage = null; }
    postMessage(data) { for (const k of p.kanalen) if (k !== this) setImmediate(() => { if (k.onmessage && p.kanalen.has(k)) k.onmessage({ data }); }); }
    close() { p.kanalen.delete(this); }
  }
  /* De opslag zoals één venster hem ziet: dezelfde fabriek, maar openen, lezen of schrijven mislukt als het profiel
     dat zegt (`openStuk`, `leesStuk`, `stuk`). p.dbs houdt de verbindingen bij, om er een met de hand te sluiten. */
  p.dbs = [];
  const opslag = { open: (naam, versie) => {
    if (p.openStuk) throw new Error('de opslag opent niet');
    const req = p.fabriek.open(naam, versie);
    req.addEventListener('success', () => { const d = req.result, echt = d.transaction.bind(d); p.dbs.push(d);
      d.transaction = (vakken, soort, keuze) => { if (soort === 'readwrite') { p.strikt = keuze && keuze.durability; if (p.stuk) throw new Error('de opslag is vol'); } else { if (p.leesStuk) throw new Error('lezen lukt niet'); p.gelezen++; } return echt(vakken, soort, keuze); }; });
    return req;
  } };
  p.venster = (meldingen, zonderKanaal, keuze) => {
    const m = laad(opslag, zonderKanaal ? undefined : Kanaal, { randomUUID: () => 'kenmerk-' + (++p.vensters) + '-' + Math.random().toString(36).slice(2) }, setTimeout), wekkers = [];
    const v = m.Syncschil.schilVenster(Object.assign({ profiel: P1, meld: (wat, aantal) => meldingen.push(wat + (aantal === undefined ? '' : ':' + aantal)), straks: (f, ms) => wekkers.push(Object.assign(f, { ms })) }, keuze));
    return { m, v, wekkers, SK: m.Synckern, ST: m.Synctoestel, lees: m.Syncschil.schilLees, voer: m.Syncschil.schilVoer };
  };
  return p;
}
const nieuw = (id) => ({ a: 'nieuw', id, s: 'item', v: { naam: 'Actie ' + id, lijst: 'lsa' } });
let klok = KT;
const tik = (x, handelingen) => x.v.doe((t) => x.ST.toestelTik(t, { handelingen, klok: (klok += 1000) }));
const zicht = (x, toestel) => { const b = x.ST.toestelBeeld(toestel); return Array.from(x.SK.momentopname(b.stand, b.laag).keys()).sort().map((id) => { const r = x.SK.recordVan(b.stand, b.laag, id);
  return id + '{' + x.SK.veldNamen(r).map((n) => n + '=' + x.SK.veldWaarde(r, n)).join(',') + '}'; }).join(' '); };
/* Wat er op het toestel staat, gelezen door een nieuw venster dat alleen leest. */
const opToestel = async (p) => { const x = p.venster([]), i = await x.lees(), u = x.ST.toestelLaad(i, { profiel: P1, lezen: true }); x.v.sluit(); return { i, zicht: u.toestel ? zicht(x, u.toestel) : 'laadt niet', staat: u.toestel ? x.ST.toestelStaat(u.toestel) : null }; };

controle('lezen en schrijven (AR1, AR2): een leeg toestel leest als een lege inhoud zonder staat; een opdracht wordt in één keer geschreven; met een andere beurt of een ander venster wordt hij geweigerd en verandert er niets; mislukt één onderdeel, dan is er niets van de opdracht geschreven; er wordt strikt weggeschreven', async () => {
  const p = profiel(), x = p.venster([]), leeg = JSON.stringify(await x.lees());
  const over = { beurt: 0, venster: null, zet: [['staat', 'beurt', 1], ['staat', 'venster', 'va'], ['laag', 'abc', { id: 'abc' }], ['wachtrij', 2, { nr: 2 }], ['wachtrij', 10, { nr: 10 }], ['verzegeld', 'bestand', { nr: 1 }], ['apart', 'laag:zzz', { reden: 'x' }], ['stukken', 'h1', '[]'], ['gelezen', 'bbbbbbb2', { nr: 1, tot: 2, etag: 'e' }], ['opzij', '1:wachtrij:4', { ruw: ['x'] }]], weg: [] };
  const ok = await x.voer(over), na = JSON.stringify(await x.lees());
  const geweigerd = [await x.voer({ beurt: 0, venster: null, zet: [['laag', 'abd', {}]], weg: [] }), await x.voer({ beurt: 1, venster: 'vb', zet: [['laag', 'abd', {}]], weg: [] }), await x.voer({ beurt: 2, venster: 'va', zet: [['laag', 'abd', {}]], weg: [] })];
  const gelijkGebleven = JSON.stringify(await x.lees()) === na;
  let fout = 'geen fout';
  try { await x.voer({ beurt: 1, venster: 'va', zet: [['laag', 'abe', { id: 'abe' }], ['laag', 'abf', () => 1]], weg: [['laag', 'abc']] }); } catch (e) { fout = 'fout'; }
  const naFout = JSON.stringify(await x.lees()) === na, weg = await x.voer({ beurt: 1, venster: 'va', zet: [['staat', 'volgend', 5]], weg: [['laag', 'abc'], ['wachtrij', 2], ['verzegeld', 'bestand'], ['gelezen', 'bbbbbbb2'], ['opzij', '1:wachtrij:4']] });
  /* Van apart en opzij leest de schil alleen de sleutels (review 36, K2); alleen voor het herstel komen de waarden van apart mee. */
  const Vak = require('fake-indexeddb/lib/FDBObjectStore').prototype, echtAlles = Vak.getAll, gehaald = []; Vak.getAll = function () { gehaald.push(this.name); return echtAlles.apply(this, arguments); };
  await x.lees(); const gewoon = gehaald.splice(0).sort().join(); const vol = await x.lees(true); const metApart = gehaald.splice(0).sort().join(); Vak.getAll = echtAlles;
  /* Ook bij overnemen in één transactie komt de vraag om de waarden van apart door (de weg van het herstel). */
  const gezien = []; for (const met of [true, false, undefined]) await x.m.Syncschil.schilNeemOver((inhoud) => { gezien.push(JSON.stringify(inhoud.apartVol)); return { toestel: null }; }, met);
  const lezing = [gewoon, metApart, JSON.stringify(vol.apartVol), JSON.stringify(vol.opzij), gezien.join()].join(' ');
  return gelijk([lezing, leeg, ok, na, geweigerd.join(), gelijkGebleven, fout, naFout, weg, JSON.stringify(await x.lees()), p.strikt].join(' // '), 'gelezen,laag,staat,stukken,verzegeld,wachtrij apart,gelezen,laag,staat,stukken,verzegeld,wachtrij [["laag:zzz",{"reden":"x"}]] [] [["laag:zzz",{"reden":"x"}]],, // {"staat":null,"stukken":[],"laag":[],"wachtrij":[],"verzegeld":null,"gelezen":[],"apart":[],"opzij":[]} // true // {"staat":{"beurt":1,"venster":"va"},"stukken":[["h1","[]"]],"laag":[["abc",{"id":"abc"}]],"wachtrij":[[2,{"nr":2}],[10,{"nr":10}]],"verzegeld":{"nr":1},"gelezen":[["bbbbbbb2",{"nr":1,"tot":2,"etag":"e"}]],"apart":["laag:zzz"],"opzij":["1:wachtrij:4"]} // false,false,false // true // fout // true // true // {"staat":{"beurt":1,"venster":"va","volgend":5},"stukken":[["h1","[]"]],"laag":[],"wachtrij":[[10,{"nr":10}]],"verzegeld":null,"gelezen":[],"apart":["laag:zzz"],"opzij":[]} // strict');
});
controle('één venster: naar voren komen neemt over en meldt `geladen`; een handeling is meteen in het geheugen te zien en wordt daarna geschreven; bewaard() zegt wanneer alles er staat; wat een nieuw venster van het toestel leest is hetzelfde als het geheugen, ook na samenstellen en bevestigen; een venster dat niet naar voren is gekomen weigert een handeling', async () => {
  const p = profiel(), meld = [], x = p.venster(meld);
  let eerder = 'geen fout'; try { tik(x, [nieuw('abc')]); } catch (e) { eerder = 'fout'; }
  const ok = await x.v.naarVoren(), s0 = x.v.staat(); tik(x, [nieuw('abc')]); tik(x, [nieuw('abd')]);
  const direct = zicht(x, x.v.staat().toestel), teSchrijven = x.v.staat().teSchrijven, b1 = await x.v.bewaard(), t1 = await opToestel(p);
  const s = x.v.doe((t) => x.ST.toestelSamenstel(t, klok + 60000)); await x.v.bewaard(); const t2 = await opToestel(p);
  x.v.doe((t) => x.ST.toestelBevestigd(t)); tik(x, [{ a: 'zet', id: 'abc', v: 'prio', w: 'hoog' }]); const b3 = await x.v.bewaard(), t3 = await opToestel(p), nogEens = await x.v.naarVoren();
  return gelijk([eerder, ok, s0.baas, s0.teSchrijven, direct, teSchrijven > 0, b1, t1.zicht === direct, t1.staat.wachtend, !!s.bestand, t2.staat.verzegeld, t2.zicht === direct, b3, t3.zicht === zicht(x, x.v.staat().toestel), t3.zicht,
    t3.i.laag.length, nogEens, meld.join(), Object.isFrozen(x.v) && Object.isFrozen(x.v.staat())].join(' // '), 'fout // true // true // 0 // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} // true // true // true // 2 // true // true // true // true // true // abc{lijst=lsa,naam=Actie abc,prio=hoog,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} // 2 // true // geladen // true');
});
controle('twee vensters zonder seintjes (AR4; ook als de browser geen kanaal tussen vensters heeft): het venster dat naar voren komt neemt over en ziet het werk van het andere; het oude venster rekent zijn volgende handeling nog uit, maar die wordt geweigerd: het meldt `overgenomen`, is de baas niet meer, bewaard() zegt nee, en op het toestel staat er niets van; komt het weer naar voren, dan laadt het opnieuw, met een nieuw kenmerk, en ziet het alles', async () => {
  const p = profiel(), ma = [], mb = [], a = p.venster(ma, true), b = p.venster(mb, true);
  await a.v.naarVoren(); tik(a, [nieuw('abc')]); await a.v.bewaard();
  const k1 = (await a.lees()).staat.venster, okB = await b.v.naarVoren(), zietB = zicht(b, b.v.staat().toestel); tik(b, [nieuw('abd')]); await b.v.bewaard();
  tik(a, [nieuw('abe')]); const bewaardA = await a.v.bewaard(), sa = a.v.staat(), t = await opToestel(p);
  let weigert = 'geen fout'; try { tik(a, [nieuw('abf')]); } catch (e) { weigert = 'fout'; }
  const terug = await a.v.naarVoren(), k3 = (await a.lees()).staat.venster, zietA = zicht(a, a.v.staat().toestel); tik(a, [nieuw('abg')]); const b2 = await a.v.bewaard();
  tik(b, [nieuw('abh')]); const b3 = await b.v.bewaard(), eind = await opToestel(p);
  return gelijk([okB, zietB, bewaardA, sa.baas, sa.teSchrijven, t.zicht, weigert, terug, zietA, b2, b3, b.v.staat().baas, eind.zicht, ma.join(), mb.join(), k1 !== k3 && k1.length > 5].join(' // '), 'true // abc{lijst=lsa,naam=Actie abc,soort=item} // false // false // 0 // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} // fout // true // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} // true // false // false // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} abg{lijst=lsa,naam=Actie abg,soort=item} // geladen,overgenomen:1,geladen // geladen,overgenomen:1 // true');
});
controle('twee vensters met seintjes: neemt een ander venster over, dan hoort de oude baas dat meteen: hij meldt `overgenomen`, schrijft niets meer (een handeling is een fout tot hij weer naar voren komt) en ververst daarna mee; een seintje van een eerdere baas (een lagere beurt) maakt de nieuwe baas niet onzeker', async () => {
  const p = profiel(), ma = [], mb = [], a = p.venster(ma), b = p.venster(mb);
  await a.v.naarVoren(); tik(a, [nieuw('abc')]); await a.v.bewaard();
  await b.v.naarVoren(); await rust(); const sa = a.v.staat(); let weigert = 'geen fout'; try { tik(a, [nieuw('abe')]); } catch (e) { weigert = 'fout'; }
  tik(b, [nieuw('abd')]); await b.v.bewaard(); await wek(a); const meeA = zicht(a, a.v.staat().toestel);
  for (const k of p.kanalen) if (k.onmessage) k.onmessage({ data: 1 });
  await rust(); const sb = b.v.staat(); tik(b, [nieuw('abf')]); const b2 = await b.v.bewaard(), t = await opToestel(p);
  return gelijk([sa.baas, weigert, meeA, sb.baas, b2, t.zicht.indexOf('abf{') !== -1, t.zicht.indexOf('abe{') === -1, ma.join(), mb.join()].join(' // '), 'false // fout // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} // true // true // true // true // geladen,overgenomen:0,ververst // geladen');
});
controle('twee vensters komen tegelijk naar voren: beide nemen over, de een na de ander (wie geweigerd wordt probeert het opnieuw); er is daarna precies één baas op het toestel; het andere venster krijgt niets meer geschreven, wat het in het geheugen ook denkt; geen tik van de baas raakt zoek', async () => {
  const uit = [];
  for (let ronde = 0; ronde < 12; ronde++) {
    const p = profiel(), a = p.venster([]), b = p.venster([]);
    if (ronde % 2) { await a.v.naarVoren(); tik(a, [nieuw('abc')]); await a.v.bewaard(); }
    const beide = await Promise.all([a.v.naarVoren(), b.v.naarVoren()]);
    if (a.v.staat().baas) tik(a, [nieuw('aaa')]); if (b.v.staat().baas) tik(b, [nieuw('bbb')]);
    const ba = await a.v.bewaard(), bb = await b.v.bewaard(), t = await opToestel(p), heeftA = t.zicht.indexOf('aaa{') !== -1, heeftB = t.zicht.indexOf('bbb{') !== -1;
    uit.push([beide.every(Boolean), t.i.staat.beurt === 2, ba !== bb, heeftA === ba, heeftB === bb, a.v.staat().baas === ba, b.v.staat().baas === bb, (ronde % 2 ? t.zicht.indexOf('abc{') !== -1 : true)].every(Boolean));
  }
  return gelijk(uit.join(), Array(12).fill(true).join());
});
controle('het schrijven mislukt (keuze 1A bij opslag deel 4): de handelingen staan in het geheugen en in de rij, `nietBewaard` wordt één keer gemeld, er staat niets van op het toestel en er is één wekker gezet; een volgende handeling probeert het opnieuw, in volgorde; lukt het weer (bij de wekker), dan wordt alles in volgorde geschreven, meldt het venster `bewaard` en klopt het toestel met het geheugen', async () => {
  const p = profiel(), meld = [], x = p.venster({ push: (wat) => meld.push(wat + (wat === 'bewaard' ? ' met ' + x.v.staat().teSchrijven + ' te schrijven' : '')) });
  await x.v.naarVoren(); tik(x, [nieuw('abc')]); await x.v.bewaard();
  p.stuk = true; tik(x, [nieuw('abd')]); await rust(); const s1 = x.v.staat(); tik(x, [nieuw('abe')]); await rust(); const s2 = x.v.staat(), z2 = zicht(x, s2.toestel), t1 = await opToestel(p), wekkers1 = x.wekkers.length;
  let klaar = false; x.v.bewaard().then(() => { klaar = true; }); await rust(); const wachtNog = !klaar;
  p.stuk = false; x.wekkers.shift()(); await rust(); const s3 = x.v.staat(), z3 = zicht(x, s3.toestel), t2 = await opToestel(p);
  p.stuk = true; tik(x, [nieuw('abf')]); await rust(); p.stuk = false; tik(x, [nieuw('abg')]); const b = await x.v.bewaard(), t3 = await opToestel(p);
  return gelijk([s1.gestoord, s1.teSchrijven, s2.teSchrijven, z2, t1.zicht, wekkers1, wachtNog, klaar, s3.gestoord, s3.teSchrijven, t2.zicht === z3, t2.i.wachtrij.map((r) => r[1].h.id).join(), b,
    t3.i.wachtrij.map((r) => r[1].h.id).join(), x.wekkers.length, meld.join()].join(' // '), 'true // 1 // 2 // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} abe{lijst=lsa,naam=Actie abe,soort=item} // abc{lijst=lsa,naam=Actie abc,soort=item} // 1 // true // true // false // 0 // true // abc,abd,abe // true // abc,abd,abe,abf,abg // 1 // geladen,nietBewaard,bewaard met 0 te schrijven,nietBewaard,bewaard met 0 te schrijven');
});
controle('meeverversen (keuze B bij opslag deel 3): een venster dat de baas niet is, leest na een seintje opnieuw en toont wat de baas schreef, zonder zelf te schrijven of de baas te worden; dertig seintjes kort na elkaar geven één keer lezen; de baas zelf leest niet opnieuw', async () => {
  const p = profiel(), ma = [], ml = [], a = p.venster(ma), l = p.venster(ml);
  await a.v.naarVoren(); await l.v.ververs(); const leeg = zicht(l, l.v.staat().toestel);
  tik(a, [nieuw('abc')]); await a.v.bewaard(); const nogNiet = zicht(l, l.v.staat().toestel); await wek(l); const na1 = zicht(l, l.v.staat().toestel), voor = p.gelezen;
  for (let i = 0; i < 30; i++) tik(a, [nieuw('m' + String(i).padStart(3, '0'))]);
  await a.v.bewaard(); await wek(l); const keren = p.gelezen - voor, t = await opToestel(p), sl = l.v.staat(), gelezenBaas = p.gelezen; await a.v.ververs(); await wek(a);
  return gelijk([leeg, nogNiet, na1, zicht(l, sl.toestel) === zicht(a, a.v.staat().toestel), l.ST.toestelStaat(sl.toestel).baas, sl.baas, a.v.staat().baas, t.i.staat.beurt, keren, p.gelezen === gelezenBaas, a.wekkers.length, ml.indexOf('ververst') !== -1, ma.join()].join(' // '), ' //  // abc{lijst=lsa,naam=Actie abc,soort=item} // true // false // false // true // 1 // 1 // true // 0 // true // geladen');
});
controle('een toestel dat niet te lezen is: naar voren komen lukt niet, meldt `staat`, en schrijft niets; meeverversen meldt het ook', async () => {
  const p = profiel(), meld = [], x = p.venster(meld);
  await x.voer({ beurt: 0, venster: null, zet: [['staat', 'beurt', 3], ['staat', 'venster', 'va']], weg: [] });
  const voor = JSON.stringify(await x.lees()), ok = await x.v.naarVoren(), ml = [], l = p.venster(ml); await l.v.ververs();
  return gelijk([ok, x.v.staat().baas, meld.join(), JSON.stringify(await x.lees()) === voor, ml.join(), l.v.staat().toestel].join(' '), 'false false staat true staat ');
});
controle('overnemen terwijl de oude baas nog schrijft (review 31, B1): het lezen en het overnemen zijn één geheel; wat de oude baas vlak daarvoor of daarna doet, staat óf op het toestel en in het geheugen van de nieuwe baas, óf is geweigerd en zo gemeld; nooit bewaard bij de een en zoek bij de ander; ook een blok van twee regels blijft heel en er gaat niets apart', async () => {
  const uit = [];
  for (let wacht = 0; wacht < 8; wacht++) {
    const p = profiel(), ma = [], a = p.venster(ma, true), b = p.venster([], true);
    await a.v.naarVoren(); tik(a, [nieuw('abc')]); await a.v.bewaard();
    const komt = b.v.naarVoren(); for (let i = 0; i < wacht; i++) await even();
    let gooide = false; try { tik(a, wacht % 2 ? [nieuw('abd'), nieuw('abx')] : [nieuw('abd')]); } catch (e) { gooide = true; }
    const aBewaard = gooide ? false : await a.v.bewaard(); await komt;
    const zietB = zicht(b, b.v.staat().toestel).indexOf('abd{') !== -1; tik(b, [nieuw('abe')]); const bBewaard = await b.v.bewaard(), t = await opToestel(p), opToestelAbd = t.zicht.indexOf('abd{') !== -1;
    uit.push([aBewaard === zietB, aBewaard === opToestelAbd, bBewaard, t.zicht.indexOf('abe{') !== -1, t.staat.apart === 0, aBewaard || gooide || ma.join().indexOf('overgenomen') !== -1].every(Boolean));
  }
  return gelijk(uit.join(), Array(8).fill(true).join());
});
controle('twee keer naar voren komen in hetzelfde venster (review 31, B2): de tweede aanroep krijgt dezelfde belofte en neemt niet nog eens over; een tik daarna blijft in beeld en op het toestel; een baas die nog de baas is laadt niet opnieuw, maar kijkt dat wel na op het toestel', async () => {
  const p = profiel(), meld = [], x = p.venster(meld), een = x.v.naarVoren(), twee = x.v.naarVoren(), zelfde = een === twee;
  await een; tik(x, [nieuw('abc')]); await twee; const z1 = zicht(x, x.v.staat().toestel); await x.v.bewaard();
  const voor = p.gelezen, weer = await x.v.naarVoren(), lezingen = p.gelezen - voor, z2 = zicht(x, x.v.staat().toestel), t = await opToestel(p);
  return gelijk([zelfde, z1, weer, z2 === z1, lezingen, t.i.staat.beurt, t.zicht === z1, meld.join()].join(' // '), 'true // abc{lijst=lsa,naam=Actie abc,soort=item} // true // true // 1 // 1 // true // geladen');
});
controle('een gemist seintje (review 31, I1): komt de oude baas weer naar voren zonder dat hij iets hoorde, dan ziet hij op het toestel dat hij de baas niet meer is, neemt opnieuw over en laadt het werk van de ander; zijn tik daarna wordt bewaard', async () => {
  const p = profiel(), ma = [], a = p.venster(ma, true), b = p.venster([], true);
  await a.v.naarVoren(); tik(a, [nieuw('abc')]); await a.v.bewaard(); await b.v.naarVoren(); tik(b, [nieuw('abd')]); await b.v.bewaard();
  const dacht = a.v.staat().baas, ok = await a.v.naarVoren(), ziet = zicht(a, a.v.staat().toestel); tik(a, [nieuw('abe')]); const bewaard = await a.v.bewaard(), t = await opToestel(p);
  return gelijk([dacht, ok, ziet, bewaard, t.zicht, t.i.staat.beurt, ma.join()].join(' // '), 'true // true // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} // true // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} abe{lijst=lsa,naam=Actie abe,soort=item} // 3 // geladen,overgenomen:0,geladen');
});
controle('een melding of een seintje dat gooit raakt het bewaren niet (review 31, I2): alles wordt geschreven, bewaard() antwoordt, ook na sluit(); een handeling zonder opdracht (ophalen zonder nieuws) is meteen bewaard', async () => {
  const p = profiel(), x = p.venster([], false, { meld: () => { throw new Error('de stip tekenen mislukt'); } });
  const ok = await x.v.naarVoren(); tik(x, [nieuw('abc')]); tik(x, [nieuw('abd')]); const b1 = await x.v.bewaard();
  p.stuk = true; tik(x, [nieuw('abe')]); await rust(); p.stuk = false; await wek(x); const b2 = await x.v.bewaard();
  for (const k of p.kanalen) k.postMessage = () => { throw new Error('het kanaal is dicht'); };
  tik(x, [nieuw('abf')]); const b3 = await x.v.bewaard(); x.v.sluit(); tik(x, [nieuw('abg')]); const b4 = await x.v.bewaard();
  const niets = x.v.doe((t) => x.ST.toestelOpgehaald(t, { wijzers: [], bestanden: [] })), b5 = await x.v.bewaard(), t = await opToestel(p);
  return gelijk([ok, b1, b2, b3, b4, niets.schrijf, b5, x.v.staat().teSchrijven, t.zicht.match(/\b\w+\{/g).join(''), p.kanalen.size].join(' // '), 'true // true // true // true // true //  // true // 0 // abc{abd{abe{abf{abg{ // 0');
});
controle('de verbinding valt weg (review 31, I3 en I5): sluit de browser de verbinding, dan meldt het venster `nietBewaard`, opent het bij de wekker (na drie tellen) opnieuw en schrijft het alsnog; opent de opslag niet bij het naar voren komen, dan lukt dat niet, wordt het gemeld en bij de wekker opnieuw geprobeerd; ook als het overnemen zelf niet geschreven kan worden', async () => {
  const p = profiel(), meld = [], x = p.venster(meld);
  await x.v.naarVoren(); tik(x, [nieuw('abc')]); await x.v.bewaard();
  for (const d of p.dbs) d.close(); tik(x, [nieuw('abd')]); await rust(); const s1 = x.v.staat(), ms = x.wekkers.map((w) => w.ms).join(); await wek(x); const b1 = await x.v.bewaard(), t1 = await opToestel(p);
  const q = profiel(), mq = [], y = q.venster(mq); q.openStuk = true; const n1 = await y.v.naarVoren(), sy = y.v.staat(), wekkers = y.wekkers.length; let gooit = 'geen fout'; try { tik(y, [nieuw('abc')]); } catch (e) { gooit = 'fout'; }
  q.openStuk = false; await wek(y); const sy2 = y.v.staat(); tik(y, [nieuw('abc')]); const b2 = await y.v.bewaard();
  const r = profiel(), mr = [], z = r.venster(mr); r.stuk = true; const n2 = await z.v.naarVoren(); r.stuk = false; await wek(z); const sz = z.v.staat();
  return gelijk([s1.gestoord, s1.teSchrijven, ms, b1, t1.zicht.indexOf('abd{') !== -1, meld.join(), n1, sy.baas, sy.gestoord, wekkers, gooit, sy2.baas, sy2.gestoord, b2, mq.join(), n2, sz.baas, sz.gestoord, mr.join()].join(' // '), 'true // 1 // 3000 // true // true // geladen,nietBewaard,bewaard // false // false // true // 1 // fout // true // false // true // nietBewaard,bewaard,geladen // false // true // false // nietBewaard,bewaard,geladen');
});
controle('niet bewaard en dan overgenomen (review 31, I4): het venster meldt bij `overgenomen` hoeveel opdrachten daardoor niet bewaard zijn (hier twee), de stip gaat uit, wie op bewaard() wacht hoort nee, en de wekker schrijft daarna niets meer; een gewone wissel meldt nul', async () => {
  const p = profiel(), ma = [], mb = [], a = p.venster(ma), b = p.venster(mb);
  await a.v.naarVoren(); tik(a, [nieuw('abc')]); await a.v.bewaard();
  p.stuk = true; tik(a, [nieuw('abd')]); tik(a, [nieuw('abe')]); await rust(); const sa = a.v.staat(); let antwoord = 'wacht'; a.v.bewaard().then((x) => { antwoord = x; });
  p.stuk = false; await b.v.naarVoren(); await rust(); const sa2 = a.v.staat(); await wek(a); const t = await opToestel(p);
  await a.v.naarVoren(); await rust();
  return gelijk([sa.gestoord, sa.teSchrijven, sa2.baas, sa2.gestoord, sa2.teSchrijven, antwoord, t.zicht.indexOf('abd{') === -1, ma.join(), mb.join()].join(' // '), 'true // 2 // false // false // 0 // false // true // geladen,nietBewaard,overgenomen:2,ververst,geladen // geladen,overgenomen:0');
});
controle('samenstellen voor OneDrive (review 31, I6): stelSamen antwoordt pas als het bestand op het toestel staat; lukt het schrijven even niet, dan wacht het (op het toestel staat dan nog het vorige); is het venster intussen overgenomen of de baas niet, dan komt er geen bestand (reden `overgenomen`); een tweede keer geeft hetzelfde bestand', async () => {
  const p = profiel(), x = p.venster([]), b = p.venster([]);
  await x.v.naarVoren(); tik(x, [nieuw('abc')]); const s1 = await x.v.stelSamen(klok + 60000), t1 = await opToestel(p), s2 = await x.v.stelSamen(klok + 90000);
  x.v.doe((t) => x.ST.toestelBevestigd(t)); tik(x, [nieuw('abd')]); p.stuk = true; let klaar = null; const belofte = x.v.stelSamen(klok + 60000).then((u) => { klaar = u; }); await rust(); const t2 = await opToestel(p), wachtte = klaar === null;
  p.stuk = false; await wek(x); await belofte; const t3 = await opToestel(p);
  x.v.doe((t) => x.ST.toestelBevestigd(t)); tik(x, [nieuw('abe')]); p.stuk = true; const laat = x.v.stelSamen(klok + 60000); await rust(); p.stuk = false; await b.v.naarVoren(); const s4 = await laat, s5 = await x.v.stelSamen(klok + 60000);
  return gelijk([s1.bestand.nr, s1.reden, t1.i.verzegeld.nr, t1.i.verzegeld.tekst === s1.bestand.tekst, s2.bestand.tekst === s1.bestand.tekst, wachtte, t2.i.verzegeld.nr, klaar.bestand.nr, t3.i.verzegeld.nr, Object.isFrozen(s1),
    JSON.stringify(s4), JSON.stringify(s5)].join(' // '), '1 //  // 1 // true // true // true // 1 // 2 // 2 // true // {"bestand":null,"reden":"overgenomen"} // {"bestand":null,"reden":"overgenomen"}');
});
controle('meeverversen, de randen (review 31, I11 en I10): een venster dat niet te zien is leest niet; de wekker van het meeverversen staat op een tel; twee keer vragen is twee keer lezen; komt het venster tijdens het lezen naar voren, dan telt het gelezene niet en is het daarna gewoon de baas; lukt het lezen niet, dan komt de fout terug en werkt het de keer daarna weer; na sluit() luistert het venster niet meer', async () => {
  const p = profiel(), a = p.venster([]), mo = [], onzichtbaar = p.venster(mo, false, { zichtbaar: () => false }), ml = [], l = p.venster(ml);
  await a.v.naarVoren(); tik(a, [nieuw('abc')]); await a.v.bewaard(); await rust(); const ms = l.wekkers.map((w) => w.ms).join(); await wek(onzichtbaar); await wek(l);
  const voor = p.gelezen, een = l.v.ververs(), twee = l.v.ververs(); await een; await twee; const keren = p.gelezen - voor, meldingen = ml.join();
  const lees = l.v.ververs(), komt = l.v.naarVoren(); await lees; await komt; const sl = l.v.staat(); tik(l, [nieuw('abd')]); const b = await l.v.bewaard();
  const r = p.venster([]); p.leesStuk = true; let fout = 'geen fout'; try { await r.v.ververs(); } catch (e) { fout = 'fout'; } p.leesStuk = false; await r.v.ververs(); const zietR = zicht(r, r.v.staat().toestel).indexOf('abd{') !== -1;
  r.v.sluit(); tik(l, [nieuw('abe')]); await l.v.bewaard(); await rust(); const naSluit = r.wekkers.length;
  return gelijk([mo.join(), onzichtbaar.v.staat().toestel, ms, keren, meldingen, ml.join(), sl.baas, l.ST.toestelStaat(sl.toestel).baas, b, fout, zietR, naSluit].join(' // '), ' //  // 1000,1000 // 2 // ververst,ververst // ververst,ververst,geladen // true // true // true // fout // true // 0');
});
controle('de opslag kan groeien (review 31, I8): er is een vak voor het klad; heeft een nieuwere versie van de app de opslag veranderd, dan meldt het venster `versie` en probeert het niet eindeloos opnieuw; een opslag van een eerdere versie zonder het vak gelezen krijgt dat vak erbij en werkt gewoon (review 32, I5)', async () => {
  const p = profiel(), x = p.venster([]); await x.v.naarVoren();
  const vakken = Array.from(p.dbs[0].objectStoreNames).sort().join();
  const q = profiel(), mq = [], y = q.venster(mq);
  await new Promise((resolve, reject) => { const req = q.fabriek.open('doen-sync', 4); req.onupgradeneeded = () => { for (const vak of ['staat', 'stukken', 'laag', 'wachtrij', 'verzegeld', 'apart', 'klad', 'nieuw']) req.result.createObjectStore(vak); }; req.onsuccess = () => { req.result.close(); resolve(); }; req.onerror = reject; });
  const ok = await y.v.naarVoren();
  const o = profiel(), mo = [], z = o.venster(mo);
  await new Promise((resolve, reject) => { const req = o.fabriek.open('doen-sync', 2); req.onupgradeneeded = () => { for (const vak of ['staat', 'stukken', 'laag', 'wachtrij', 'verzegeld', 'apart', 'klad', 'gelezen']) req.result.createObjectStore(vak); }; req.onsuccess = () => { req.result.close(); resolve(); }; req.onerror = reject; });
  const oud = await z.v.naarVoren(), oudVakken = Array.from(o.dbs[0].objectStoreNames).sort().join();
  return gelijk([vakken, ok, mq.join(), y.wekkers.length, y.v.staat().gestoord, oud, mo.join(), oudVakken === vakken].join(' // '), 'apart,gelezen,klad,laag,opzij,staat,stukken,verzegeld,wachtrij // false // versie // 0 // false // true // geladen // true');
});
controle('na review 31b: de wekker van een mislukte overname pakt de beurt niet af van het venster waarin intussen gewerkt wordt (alleen een venster dat vooraan staat probeert het opnieuw); sluit de browser zelf de verbinding, dan wordt hij losgelaten en gaat de volgende tik zonder storing; na een leesfout bij het nakijken gaat de stip weer uit zodra het lukt; mislukken pomp en overname allebei, dan probeert één wekker beide; na `versie` hoort wie op bewaard() wacht nee; van twee lezingen door elkaar telt de laatste', async () => {
  const p = profiel(), ma = [], mb = [], a = p.venster(ma, false, { vooraan: () => a.voor }), b = p.venster(mb); a.voor = true;
  p.stuk = true; const n1 = await a.v.naarVoren(); p.stuk = false; a.voor = false; await b.v.naarVoren(); tik(b, [nieuw('abc')]); await b.v.bewaard();
  await wek(a); const nietAfgepakt = [n1, a.v.staat().baas, b.v.staat().baas].join(); tik(b, [nieuw('abd')]); const bBewaard = await b.v.bewaard(); a.voor = true; await a.v.naarVoren();
  const q = profiel(), mq = [], x = q.venster(mq); await x.v.naarVoren(); tik(x, [nieuw('abc')]); await x.v.bewaard();
  const d = q.dbs[q.dbs.length - 1], heeftSluit = typeof d.onclose === 'function'; d.close(); if (heeftSluit) d.onclose(); tik(x, [nieuw('abd')]); const b1 = await x.v.bewaard(), zonderStoring = mq.indexOf('nietBewaard') === -1;
  q.leesStuk = true; const n2 = await x.v.naarVoren(), s2 = x.v.staat(); q.leesStuk = false; const n3 = await x.v.naarVoren(), s3 = x.v.staat();
  q.stuk = true; q.leesStuk = true; tik(x, [nieuw('abe')]); await rust(); const n4 = await x.v.naarVoren(), wekkers = x.wekkers.length; q.stuk = false; q.leesStuk = false; await wek(x); const s4 = x.v.staat(), b4 = await x.v.bewaard();
  const open = q.dbs.filter((y) => { try { y.transaction(['staat']); return true; } catch (e) { return false; } }).length;
  const r = profiel(), mr = [], z = r.venster(mr); await z.v.naarVoren(); for (const y of r.dbs) y.close();
  await new Promise((resolve, reject) => { const req = r.fabriek.open('doen-sync', 4); req.onupgradeneeded = () => req.result.createObjectStore('nieuw'); req.onsuccess = () => { req.result.close(); resolve(); }; req.onerror = reject; });
  tik(z, [nieuw('abc')]); await wek(z); const b5 = await z.v.bewaard();
  const l = p.venster([]), eerst = l.v.ververs(); tik(a, [nieuw('abx')]); await a.v.bewaard(); const tweede = l.v.ververs(); await eerst; await tweede; const zietL = zicht(l, l.v.staat().toestel).indexOf('abx{') !== -1;
  return gelijk([nietAfgepakt, bBewaard, heeftSluit, b1, zonderStoring, open, n2, s2.gestoord, n3, s3.gestoord, n4, wekkers, s4.gestoord, s4.teSchrijven, b4, b5, mr.join(), zietL, ma.join(), mq.join()].join(' // '), 'false,false,true // true // true // true // true // 1 // false // true // true // false // false // 1 // false // 0 // true // false // geladen,nietBewaard,versie,overgenomen:1 // true // nietBewaard,ververst,bewaard,geladen // geladen,nietBewaard,bewaard,nietBewaard,bewaard');
});
controle('herstel (AR17) en de rem (besluit 24): een toestel dat niet te lezen is begint met herstel opnieuw onder een nieuwe id, in één keer geschreven, en dit venster wordt de baas; wat wachtte gaat mee; de staat onthoudt wanneer; na twee keer binnen een dag gebeurt er niets meer (rem), tot `toch` of tot de dag om is; met zonderVerzegeld (het nr en de tekst van het bestand dat klaarstond) gaat dat bestand weg in plaats van opzij, maar staat er intussen iets anders klaar, dan gebeurt er niets (bezig); een verkeerde klok gooit, een id die niet kan of schrijfwerk dat wacht geeft geen herstel; lukt het schrijven niet, dan verandert er niets', async () => {
  const uit = [], DAG = 86400000;
  /* Een toestel met twee wachtende items waarvan de staat daarna beschadigd is. */
  const stuk = async (p, x) => { const i = await x.lees(); await x.voer({ beurt: i.staat ? i.staat.beurt : 0, venster: null, zet: [['staat', 'profiel', 5]], weg: [] }); };
  const begin = async () => { const p = profiel(), x = p.venster([]); await x.v.naarVoren(); tik(x, [nieuw('ia1')]); tik(x, [nieuw('ia2')]); await x.v.bewaard(); x.v.sluit(); await stuk(p, x); return p; };
  const her = async (y, keuze) => { const u = await y.v.herstel(keuze); return u.toestel + '/' + u.reden + '/' + u.opzij; };
  { const p = await begin(), meld = [], y = p.venster(meld), ok = await y.v.naarVoren(), u = await her(y, { profiel: P2, klok: KT + 5 }), s = y.v.staat(), i = await y.lees();
    uit.push([ok, u, s.baas, y.ST.toestelStaat(s.toestel).profiel === P2, meld.join(), zicht(y, s.toestel).replace(/\{[^}]*\}/g, ''), JSON.stringify(i.staat.hersteld) === JSON.stringify([KT + 5]), i.staat.profiel === P2, (await y.v.lees()).staat.profiel === P2].join(' '));
    /* De rem: de tweede keer mag nog, de derde niet; toch heft het één keer op; een dag na de eerste van de laatste twee mag het weer. */
    const rij = []; for (const [na, toch] of [[10, false], [20, false], [30, true], [40, false], [DAG + 10, false], [DAG + 29, false], [DAG + 31, false]]) { await stuk(p, y); const voor = JSON.stringify(await y.lees()); const r = await her(y, { profiel: na % 20 ? P1 : P2, klok: KT + na, toch }); rij.push(r.split('/')[1] || 'ja', r === 'false/rem/0' ? String(JSON.stringify(await y.lees()) === voor) : ''); }
    uit.push(rij.filter((x) => x).join(','), meld.filter((m) => m === 'rem').length + 'x rem', JSON.stringify((await y.lees()).staat.hersteld.map((k) => k - KT))); }
  /* Het bestand dat klaarstond: opzij, of (staat het al op OneDrive) alleen weg. */
  for (const zonder of [false, true]) { const p = await begin(), y = p.venster([]); await y.voer({ beurt: (await y.lees()).staat.beurt, venster: null, zet: [['verzegeld', 'bestand', { nr: 1, tekst: 'x', sleutels: [] }]], weg: [] });
    const anders = zonder ? [await her(y, { profiel: P2, klok: KT, zonderVerzegeld: { nr: 1, tekst: 'y' } }), await her(y, { profiel: P2, klok: KT, zonderVerzegeld: { nr: 2, tekst: 'x' } }), (await y.lees()).verzegeld.tekst, y.v.staat().baas].join(' ') + ' > ' : '';
    const u = anders + await her(y, { profiel: P2, klok: KT, zonderVerzegeld: zonder ? { nr: 1, tekst: 'x' } : null }), i = await y.lees(); uit.push(u + ' ' + (i.verzegeld === null) + ' ' + i.opzij.join() + ' ' + y.ST.toestelStaat(y.v.staat().toestel).opzij);
    /* Weggooien uit opzij: alleen de baas; het toestel telt daarna opnieuw. */
    if (!zonder) { const z = p.venster([]); const nee = await z.v.gooiWeg(i.opzij[0]), ja = await y.v.gooiWeg(i.opzij[0]), j = await y.lees(); uit.push([nee, ja, j.opzij.length, y.ST.toestelStaat(y.v.staat().toestel).opzij, y.v.staat().baas].join(' '));
      await z.v.naarVoren(); const ml = []; uit.push(String(await y.v.gooiWeg('bestaat niet')) + ' ' + y.v.staat().baas); } }
  { const p = await begin(), meld = [], y = p.venster(meld); let gooit = ''; for (const klok of [undefined, -1, 1.5, '5']) try { y.v.herstel({ profiel: P2, klok }); } catch (e) { gooit += e.message.startsWith('syncschil: ') ? 'g' : '?'; }
    uit.push(gooit, await her(y, { profiel: 'Fout', klok: KT }), await her(y, { profiel: P1.replace('1', '5'), klok: KT }).then((r) => r), meld.join()); }
  { const p = await begin(), meld = [], y = p.venster(meld), voor = JSON.stringify(await y.lees()); p.stuk = true; const u = await her(y, { profiel: P2, klok: KT }); p.stuk = false; uit.push(u + ' ' + meld.join() + ' ' + (JSON.stringify(await y.lees()) === voor) + ' ' + y.v.staat().baas, await her(y, { profiel: P2, klok: KT })); }
  { const p = await begin(), y = p.venster([]); uit.push('geen bestand meer:' + await her(y, { profiel: P2, klok: KT, zonderVerzegeld: { nr: 1, tekst: 'x' } })); }
  /* Meeverversen houdt bij of het toestel te lezen is, zonder de beurt te nemen. */
  { const p = await begin(), l = p.venster([]), y = p.venster([]); await l.v.ververs(); const eerst = l.v.staat().nietTeLezen; await her(y, { profiel: P2, klok: KT }); await l.v.ververs(); uit.push('meeverversen:' + eerst + ' ' + l.v.staat().nietTeLezen + ' ' + l.v.staat().baas + ' ' + y.v.staat().baas); }
  /* Wie herstelt zegt wat hij zag (de beurt en het venster): is dat intussen anders, dan niets (bezig). */
  { const p = await begin(), y = p.venster([]), st = (await y.lees()).staat, rij = []; for (const g of [{ beurt: st.beurt + 1, venster: st.venster }, { beurt: st.beurt, venster: 'anders' }, { beurt: st.beurt, venster: st.venster }]) rij.push(await her(y, { profiel: P2, klok: KT, gezien: g })); uit.push('gezien:' + rij.join(',')); }
  /* De rem telt alleen echte klokstanden, ook die in de toekomst liggen (de klok ging terug); wat apart staat gaat mee naar opzij; tijdens een overname geen herstel; nietTeLezen. */
  for (const lijst of [[String(KT), String(KT)], [KT + 10, KT + 20]]) { const p = await begin(), y = p.venster([]); await y.voer({ beurt: (await y.lees()).staat.beurt, venster: null, zet: [['staat', 'hersteld', lijst]], weg: [] }); uit.push(await her(y, { profiel: P2, klok: KT })); }
  { const p = await begin(), y = p.venster([]); await y.voer({ beurt: (await y.lees()).staat.beurt, venster: null, zet: [['apart', 'wachtrij:9', { reden: 'x', ruw: [1] }]], weg: [] }); uit.push(await her(y, { profiel: P2, klok: KT }) + ' ' + (await y.lees()).opzij.join()); }
  { const p = await begin(), y = p.venster([]), voor = y.v.staat().nietTeLezen, a = y.v.naarVoren(), u = await her(y, { profiel: P2, klok: KT }); await a; const na = y.v.staat().nietTeLezen; await her(y, { profiel: P2, klok: KT }); const hersteld = y.v.staat().nietTeLezen;
    const q = await begin(), z = q.venster([]); await z.v.naarVoren(); await z.voer({ beurt: (await z.lees()).staat.beurt, venster: null, zet: [['staat', 'profiel', P1]], weg: [] }); await z.v.naarVoren(); uit.push([u, voor, na, hersteld, z.v.staat().nietTeLezen].join(' ')); }
  /* Weggooien wacht tot alles bewaard is; is het venster intussen overgenomen (zonder seintje), dan niet, en het meldt de overname. */
  { const p = await begin(), meld = [], y = p.venster(meld, true); await y.voer({ beurt: (await y.lees()).staat.beurt, venster: null, zet: [['verzegeld', 'bestand', { nr: 1, tekst: 'x', sleutels: [] }]], weg: [] }); await her(y, { profiel: P2, klok: KT }); const sl = (await y.lees()).opzij[0];
    tik(y, [nieuw('ib0')]); tik(y, [nieuw('ib2')]); tik(y, [nieuw('ib1')]); const ja = await y.v.gooiWeg(sl); const na = await opToestel(p); const z = p.venster([], true); await z.v.naarVoren(); meld.length = 0; uit.push([ja, na.zicht.indexOf('ib1') !== -1, await y.v.gooiWeg('x'), meld.join(), y.v.staat().baas].join(' ')); }
  { const p = profiel(), x = p.venster([]); await x.v.naarVoren(); p.stuk = true; tik(x, [nieuw('ia1')]); await rust(); uit.push(await her(x, { profiel: P2, klok: KT })); p.stuk = false; const a = x.v.herstel({ profiel: P2, klok: KT }); uit.push(String(await x.v.naarVoren())); await a; }
  return gelijk(uit.join(' | '), 'false true//0 true true staat,hersteld:0 ia1 ia2 true true true | ja,rem,true,ja,rem,true,ja,rem,true,ja | 3x rem | [86400010,86400031] | true//1 true 1:verzegeld 1 | false true 0 0 true | false false | false/bezig/0 false/bezig/0 x false > true//0 true  0 | gggg | false/staat/0 | true//0 | hersteld:0 | false/opslag/0 nietBewaard true false | true//0 | geen bestand meer:false/bezig/0 | meeverversen:true false false true | gezien:false/bezig/0,false/bezig/0,true//0 | true//0 | false/rem/0 | true//1 1:wachtrij:9 | false/bezig/0 false true false false | true true false overgenomen:0 false | false/bezig/0 | true');
});

controle('tikken tijdens een herstel (BT, review 41 B3): wat je doet terwijl het nieuwe begin wordt opgeslagen staat meteen op het scherm en daarna op het nieuwe toestel, al vóór de schermen het nieuwe toestel zien; lukt het herstel niet, dan gaat het in volgorde naar het oude; wordt het venster overgenomen, dan telt het mee als niet bewaard; weigert het nieuwe toestel er een, dan komen de andere wel en zegt het venster het; samenstellen wacht op het nieuwe toestel; ook een tik tijdens het weggooien uit opzij blijft', async () => {
  const uit = [], ids = (y) => zicht(y, y.v.staat().toestel).replace(/\{[^}]*\}/g, ''), wie = (y) => (y.ST.toestelStaat(y.v.staat().toestel).profiel === P2 ? 'nieuw' : 'oud');
  const begin = async () => { const p = profiel(), meld = [], y = p.venster({ push: (w) => meld.push(w + (w.startsWith('hersteld') ? '[' + ids(y) + ']' : '')) }); await y.v.naarVoren(); tik(y, [nieuw('ia1')]); await y.v.bewaard(); meld.length = 0; return { p, y, meld }; };
  const na = async (wat, x, u) => { const b = await x.y.v.bewaard(), t = await opToestel(x.p); uit.push(wat + ': ' + u.toestel + '/' + u.reden + ' ' + wie(x.y) + ' ' + ids(x.y) + ' wachtend ' + x.y.ST.toestelStaat(x.y.v.staat().toestel).wachtend + '=' + t.staat.wachtend + ' bewaard ' + b + ' op het toestel ' + (t.zicht === zicht(x.y, x.y.v.staat().toestel)) + ' ' + x.meld.join()); };
  { const x = await begin(), h = x.y.v.herstel({ profiel: P2, klok: KT }); tik(x.y, [nieuw('ia2')]); tik(x.y, [{ a: 'zet', id: 'ia1', v: 'prio', w: 'hoog' }]); let klaar = false; const w = x.y.v.bewaard().then(() => { klaar = true; }); await Promise.resolve(); await Promise.resolve();
    const direct = ids(x.y) + ' te schrijven ' + x.y.v.staat().teSchrijven + ' klaar ' + klaar, u = await h; await w; uit.push('direct: ' + direct); await na('gelukt', x, u); uit.push(String((await opToestel(x.p)).zicht.indexOf('prio=hoog') !== -1)); }
  { const x = await begin(), st = (await x.y.lees()).staat, h = x.y.v.herstel({ profiel: P2, klok: KT, gezien: { beurt: st.beurt + 1, venster: st.venster } }); tik(x.y, [nieuw('ia2')]); tik(x.y, [nieuw('ia3')]); await na('niet gelukt', x, await h); }
  { const x = await begin(); x.p.stuk = true; const h = x.y.v.herstel({ profiel: P2, klok: KT }); tik(x.y, [nieuw('ia2')]); const u = await h; await rust(); const voor = x.y.v.staat().teSchrijven; x.p.stuk = false; await wek(x.y); await na('opslag stuk, ' + voor + ' te schrijven', x, u); }
  { const x = await begin(), h = x.y.v.herstel({ profiel: P2, klok: KT }); tik(x.y, [nieuw('ia2')]); for (const k of x.p.kanalen) if (k.onmessage) k.onmessage({ data: 99 }); const baas = x.y.v.staat().baas, n = x.y.v.staat().teSchrijven; await h; uit.push('overgenomen: ' + baas + ' ' + n + ' ' + x.meld[0]); }
  { const x = await begin(), h = x.y.v.herstel({ profiel: P2, klok: KT }); let keer = 0; x.y.v.doe((t) => { if (keer++) throw new Error('nee'); return x.ST === t ? null : { schrijf: null }; }); tik(x.y, [nieuw('ia2')]); await na('een geweigerd', x, await h); }
  { const x = await begin(), h = x.y.v.herstel({ profiel: P2, klok: KT }); tik(x.y, [nieuw('ia2')]); const b = await x.y.v.stelSamen(klok + 60000), u = await h; uit.push('samenstellen: ' + (JSON.parse(b.bestand.tekst).p === P2) + ' ' + (await opToestel(x.p)).i.verzegeld.nr + ' ' + u.toestel); }
  { const x = await begin(); await x.y.voer({ beurt: (await x.y.lees()).staat.beurt, venster: null, zet: [['opzij', '1:x', { reden: 'x' }]], weg: [] }); const g = x.y.v.gooiWeg('1:x'); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); for (const id of ['ia2', 'ia3', 'ia4']) tik(x.y, [nieuw(id)]); const ok = await g; await na('weggooien ' + ok, x, { toestel: '', reden: '' }); }
  return gelijk(uit.join(' | '), 'direct: ia1 ia2 te schrijven 2 klaar false | gelukt: true/ nieuw ia1 ia2 wachtend 3=3 bewaard true op het toestel true hersteld:0[ia1 ia2] | true | niet gelukt: false/bezig oud ia1 ia2 ia3 wachtend 3=3 bewaard true op het toestel true  | opslag stuk, 1 te schrijven: false/opslag oud ia1 ia2 wachtend 2=2 bewaard true op het toestel true nietBewaard,bewaard | overgenomen: false 0 overgenomen:1 | een geweigerd: true/ nieuw ia1 ia2 wachtend 2=2 bewaard true op het toestel true hersteld:0[ia1 ia2],geweigerd:1 | samenstellen: true 1 true | weggooien true: / oud ia1 ia2 ia3 ia4 wachtend 4=4 bewaard true op het toestel true geladen');
});

controle('de module gebruikt van de rest van de app alleen Synctoestel, en geen localStorage', async () => {
  const code = stuk('/* == module Toestelopslag van de nieuwe sync ==', '/* == einde module Toestelopslag van de nieuwe sync == */').replace(/\/\*[\s\S]*?\*\//g, '');
  return gelijk([(code.match(/\blocalStorage\b|\bdocument\b|\bwindow\b|\bSynckern\b/g) || []).join(), /\bSynctoestel\.toestelLaad\b/.test(code)].join(' '), ' true');
});

/* Komt een belofte nooit terug, dan loopt node leeg zonder uitslag: dat is een fout, geen stil goed. */
let afgemaakt = false;
process.on('exit', () => { if (!afgemaakt) { console.log('FOUT  de reeks is niet afgemaakt: een belofte kwam nooit terug'); process.exitCode = 1; } });
(async () => {
  let goed = 0, fout = 0;
  if (!controles.length) { fout++; console.log('FOUT  geen enkele controle gedraaid (ALLEEN=' + process.env.ALLEEN + ')'); }
  for (const [naam, fn] of controles) {
    try { const r = await fn(); if (r === true) goed++; else { fout++; console.log('FOUT  ' + naam + (r === false || r === undefined ? '' : ' — ' + r)); } } catch (e) { fout++; console.log('FOUT  ' + naam + ' — ' + (e && e.message)); }
  }
  console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (schil, ' + path.basename(path.dirname(APP)) + '/' + path.basename(APP) + ')');
  afgemaakt = true;
  process.exit(fout ? 1 : 0);
})();
