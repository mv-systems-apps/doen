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
const rust = async () => { for (let i = 0; i < 20; i++) await even(); };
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
  /* De opslag zoals één venster hem ziet: dezelfde fabriek, maar een schrijftransactie mislukt als het profiel stuk is. */
  const opslag = { open: (naam, versie) => {
    const req = p.fabriek.open(naam, versie), eigen = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(req), 'result') || Object.getOwnPropertyDescriptor(req, 'result');
    void eigen;
    const zet = (d) => { const echt = d.transaction.bind(d); d.transaction = (vakken, soort, keuze) => { if (soort === 'readwrite') { p.strikt = keuze && keuze.durability; if (p.stuk) throw new Error('de opslag is vol'); } else p.gelezen++; return echt(vakken, soort, keuze); }; };
    req.addEventListener('success', () => zet(req.result));
    return req;
  } };
  p.venster = (meldingen, zonderKanaal) => {
    const m = laad(opslag, zonderKanaal ? undefined : Kanaal, { randomUUID: () => 'kenmerk-' + (++p.vensters) + '-' + Math.random().toString(36).slice(2) }, setTimeout), wekkers = [];
    const v = m.Syncschil.schilVenster({ profiel: P1, meld: (wat) => meldingen.push(wat), straks: (f) => wekkers.push(f) });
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
  const over = { beurt: 0, venster: null, zet: [['staat', 'beurt', 1], ['staat', 'venster', 'va'], ['laag', 'abc', { id: 'abc' }], ['wachtrij', 2, { nr: 2 }], ['wachtrij', 10, { nr: 10 }], ['verzegeld', 'bestand', { nr: 1 }], ['apart', 'laag:zzz', { reden: 'x' }], ['stukken', 'h1', '[]']], weg: [] };
  const ok = await x.voer(over), na = JSON.stringify(await x.lees());
  const geweigerd = [await x.voer({ beurt: 0, venster: null, zet: [['laag', 'abd', {}]], weg: [] }), await x.voer({ beurt: 1, venster: 'vb', zet: [['laag', 'abd', {}]], weg: [] }), await x.voer({ beurt: 2, venster: 'va', zet: [['laag', 'abd', {}]], weg: [] })];
  const gelijkGebleven = JSON.stringify(await x.lees()) === na;
  let fout = 'geen fout';
  try { await x.voer({ beurt: 1, venster: 'va', zet: [['laag', 'abe', { id: 'abe' }], ['laag', 'abf', () => 1]], weg: [['laag', 'abc']] }); } catch (e) { fout = 'fout'; }
  const naFout = JSON.stringify(await x.lees()) === na, weg = await x.voer({ beurt: 1, venster: 'va', zet: [['staat', 'volgend', 5]], weg: [['laag', 'abc'], ['wachtrij', 2], ['verzegeld', 'bestand']] });
  return gelijk([leeg, ok, na, geweigerd.join(), gelijkGebleven, fout, naFout, weg, JSON.stringify(await x.lees()), p.strikt].join(' // '), '{"staat":null,"stukken":[],"laag":[],"wachtrij":[],"verzegeld":null,"apart":[]} // true // {"staat":{"beurt":1,"venster":"va"},"stukken":[["h1","[]"]],"laag":[["abc",{"id":"abc"}]],"wachtrij":[[2,{"nr":2}],[10,{"nr":10}]],"verzegeld":{"nr":1},"apart":["laag:zzz"]} // false,false,false // true // fout // true // true // {"staat":{"beurt":1,"venster":"va","volgend":5},"stukken":[["h1","[]"]],"laag":[],"wachtrij":[[10,{"nr":10}]],"verzegeld":null,"apart":["laag:zzz"]} // strict');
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
  return gelijk([okB, zietB, bewaardA, sa.baas, sa.teSchrijven, t.zicht, weigert, terug, zietA, b2, b3, b.v.staat().baas, eind.zicht, ma.join(), mb.join(), k1 !== k3 && k1.length > 5].join(' // '), 'true // abc{lijst=lsa,naam=Actie abc,soort=item} // false // false // 0 // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} // fout // true // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} // true // false // false // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} abg{lijst=lsa,naam=Actie abg,soort=item} // geladen,overgenomen,geladen // geladen,overgenomen // true');
});
controle('twee vensters met seintjes: neemt een ander venster over, dan hoort de oude baas dat meteen: hij meldt `overgenomen`, schrijft niets meer (een handeling is een fout tot hij weer naar voren komt) en ververst daarna mee; een seintje van een eerdere baas (een lagere beurt) maakt de nieuwe baas niet onzeker', async () => {
  const p = profiel(), ma = [], mb = [], a = p.venster(ma), b = p.venster(mb);
  await a.v.naarVoren(); tik(a, [nieuw('abc')]); await a.v.bewaard();
  await b.v.naarVoren(); await rust(); const sa = a.v.staat(); let weigert = 'geen fout'; try { tik(a, [nieuw('abe')]); } catch (e) { weigert = 'fout'; }
  tik(b, [nieuw('abd')]); await b.v.bewaard(); await wek(a); const meeA = zicht(a, a.v.staat().toestel);
  for (const k of p.kanalen) if (k.onmessage) k.onmessage({ data: 1 });
  await rust(); const sb = b.v.staat(); tik(b, [nieuw('abf')]); const b2 = await b.v.bewaard(), t = await opToestel(p);
  return gelijk([sa.baas, weigert, meeA, sb.baas, b2, t.zicht.indexOf('abf{') !== -1, t.zicht.indexOf('abe{') === -1, ma.join(), mb.join()].join(' // '), 'false // fout // abc{lijst=lsa,naam=Actie abc,soort=item} abd{lijst=lsa,naam=Actie abd,soort=item} // true // true // true // true // geladen,overgenomen,ververst // geladen');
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
controle('een toestel dat niet te lezen is: naar voren komen lukt niet, meldt `staat`, en schrijft niets', async () => {
  const p = profiel(), meld = [], x = p.venster(meld);
  await x.voer({ beurt: 0, venster: null, zet: [['staat', 'beurt', 3], ['staat', 'venster', 'va']], weg: [] });
  const voor = JSON.stringify(await x.lees()), ok = await x.v.naarVoren();
  return gelijk([ok, x.v.staat().baas, meld.join(), JSON.stringify(await x.lees()) === voor].join(' '), 'false false staat true');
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
  for (const [naam, fn] of controles) {
    try { const r = await fn(); if (r === true) goed++; else { fout++; console.log('FOUT  ' + naam + (r === false || r === undefined ? '' : ' — ' + r)); } } catch (e) { fout++; console.log('FOUT  ' + naam + ' — ' + (e && e.message)); }
  }
  console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (schil, ' + path.basename(path.dirname(APP)) + '/' + path.basename(APP) + ')');
  afgemaakt = true;
  process.exit(fout ? 1 : 0);
})();
