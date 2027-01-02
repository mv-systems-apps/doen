/* Tests voor de bron: de module "Bron van de nieuwe sync" in doen.html, waar de schermen straks hun gegevens uit krijgen. Met node:
     NODE_PATH=<map met fake-indexeddb> node bron-tests.cjs
   Met APP=<pad> een andere versie controleren; ALLEEN=<stuk van de naam> draait alleen die controles; ZAAD=<getal> ander toeval.
   Exitcode 1 bij een fout.

   Opzet: de hele kern, de toestelopslag en de module worden los geladen op een nagebootste IndexedDB. Eén apparaat is één opslag met één
   kanaal; elk venster is een eigen lading. Een apparaat kan het schrijven laten mislukken. */
'use strict';
const fs = require('fs'), path = require('path');
const { IDBFactory } = require('fake-indexeddb');
const APP = process.env.APP || path.join(__dirname, 'doen.html'), html = require('./test-hulp.cjs').metOud(fs.readFileSync(APP, 'utf8')), ZAAD = +process.env.ZAAD || 20261229;
const stuk = (begin, eind) => { const a = html.indexOf(begin), b = html.indexOf(eind, a); if (a < 0 || b < 0) throw new Error('niet gevonden: ' + begin); return html.slice(a, b + eind.length); };
const CODE = stuk('/* == kern == */', '/* == einde kern == */') + stuk('/* == module Toestelopslag van de nieuwe sync ==', '/* == einde module Toestelopslag van de nieuwe sync == */') +
  stuk('/* == module Bron van de nieuwe sync ==', '/* == einde module Bron van de nieuwe sync == */');
const laad = new Function('indexedDB', 'BroadcastChannel', 'crypto', 'setTimeout', "'use strict';" + CODE +
  '; return { Synckern, Synctoestel, schilMaak, bronMaak, Overzet, leesBestand, FORMAAT, pasAllesToe, bouwAfvinken, bouwTerugGedaan, actieVan, recordNaarJson };');
const controles = [];
function controle(naam, fn) { if (!process.env.ALLEEN || naam.indexOf(process.env.ALLEEN) !== -1) controles.push([naam, fn]); }
function gelijk(a, b) { return a === b ? true : 'verwacht ' + JSON.stringify(b) + ', kreeg ' + JSON.stringify(a); }
const even = () => new Promise((r) => setImmediate(r)), rust = async () => { for (let i = 0; i < 80; i++) await even(); };
const KLOK = Date.UTC(2026, 11, 29, 10, 0);

/* Een apparaat: een eigen opslag en kanaal. stuk: elk schrijven mislukt; leeg: er zijn geen gewone gegevens. */
function apparaat(gegevens) {
  const p = { fabriek: new IDBFactory(), kanalen: new Set(), stuk: false, nr: 0, klok: KLOK, gegevens };
  class Kanaal {
    constructor() { p.kanalen.add(this); this.onmessage = null; }
    postMessage(data) { for (const k of p.kanalen) if (k !== this) setImmediate(() => { if (k.onmessage && p.kanalen.has(k)) k.onmessage({ data }); }); }
    close() { p.kanalen.delete(this); }
  }
  const opslag = { open: (naam, versie) => {
    const req = p.fabriek.open(naam, versie);
    req.addEventListener('success', () => { const d = req.result, echt = d.transaction.bind(d);
      d.transaction = (vakken, soort, keuze) => { if (soort === 'readwrite') { p.schrijf = (p.schrijf || 0) + 1; if (p.stuk === true || p.stuk === p.schrijf) throw new Error('de opslag is vol'); } return echt(vakken, soort, keuze); }; });
    return req;
  } };
  p.venster = (meer) => {
    const nr = ++p.nr, K = laad(opslag, Kanaal, { randomUUID: () => 'venster-' + nr + '-' + (++p.klok), getRandomValues: (u) => u }, setTimeout), x = { K, meld: [], anders: [], niet: [], wekkers: [], zichtbaar: true };
    const lees = (o) => { const g = K.leesBestand(JSON.stringify(Object.assign({ versie: K.FORMAAT }, o))); if (!g.ok) throw new Error(g.reden + ' ' + g.detail); return g.model; };
    x.oud = () => ({ centraal: lees(p.gegevens.centraal), mappen: new Map(Object.entries(p.gegevens.mappen).map(([b, m]) => [b, lees(Object.assign({ map: { id: b, naam: p.gegevens.centraal.mappen[b].naam } }, m))])) });
    let n = 0;
    x.bron = K.bronMaak(Object.assign({ schil: K.schilMaak('sync'), profiel: () => 'aaaaaaa' + nr, nu: () => (p.klok += 1000), tijdstip: () => '2026-12-29T11:00', nieuwId: () => 'nw' + nr + '0' + (++n), zichtbaar: () => x.zichtbaar,
      straks: (f, ms) => { x.wekkers.push(Object.assign(f, { ms })); }, veranderd: (a) => x.anders.push(Array.from(a).sort().join('+')),
      meld: (wat, aantal) => x.meld.push(wat + (aantal === undefined ? '' : ':' + aantal)), niet: (rij) => x.niet.push(...rij.map((d) => [d.soort, d.veld, d.reden].join('/'))) }, typeof meer === 'function' ? meer(K) : meer));
    /* Bij de eerste keer openen staan de gegevens van de test als wachtende wijzigingen op het apparaat. */
    const echt = x.bron;
    x.bron = Object.assign({}, echt, { open: async () => { if (!p.begonnen) { p.begonnen = true; await begin(K, x.oud()); } return echt.open(); } });
    x.wek = async () => { await rust(); while (x.wekkers.length) { x.wekkers.shift()(); await rust(); } };
    return x;
  };
  return p;
}
async function begin(K, oud) {
  const v = K.schilMaak('sync').schilVenster({ profiel: 'bbbbbbb1', zichtbaar: () => true, vooraan: () => true, straks: () => {}, meld: () => {} }); await v.naarVoren();
  const SK = K.Synckern, handelingen = K.Overzet.overzet(Object.assign({ moment: KLOK }, oud)).records.map((e) => ({ a: 'nieuw', id: e.id, s: SK.veldWaarde(e, 'soort'), v: Object.fromEntries(SK.veldNamen(e).filter((veld) => veld !== 'soort').map((veld) => [veld, SK.veldWaarde(e, veld)])) }));
  v.doe((t) => K.Synctoestel.toestelTik(t, { handelingen, klok: KLOK })); await v.bewaard(); v.sluit();
}
const GEGEVENS = () => ({ centraal: { mappen: { map01: { naam: 'Huis', kleur: 'groen' }, map02: { naam: 'Werk' } }, items: { los01: { naam: 'los' } } },
  mappen: { map01: { lijsten: [{ id: 'lst01', naam: 'Tuin' }], items: { itm01: { naam: 'melk', lijst: 'lst01', notitie: '[ ] een\n[x] twee' }, wek01: { naam: 'vuilnis', datum: '2026-12-29', herhaal: 'week' }, af001: { naam: 'af', klaar: '2026-12-01T10:00' } }, archief: { goud1: { naam: 'heel oud', tijd: '2025-01-01T10:00' } } },
    map02: { items: { itm02: { naam: 'i2', prio: 'hoog' } } } } });
/* Wat de schermen zien: per map de items met hun naam, * is gedaan. */
const zicht = (x) => { const u = x.bron.modellen(), toon = (m) => Array.from(m.items.values()).map((r) => r.naam + (r.lijst ? '@' + r.lijst : '') + (r.klaar && !r.herhaal ? '*' : '') + (r.datum ? ' ' + r.datum : '')).sort().join(', '); return [['', u.centraal]].concat(Array.from(u.mappen).sort()).map(([b, m]) => b + ': ' + toon(m)).join(' | '); };
const ALLES = ': los | map01: af*, heel oud*, melk@lst01, vuilnis 2026-12-29 | map02: i2';
const zet = (b, id, veld, oud, nieuw) => ({ actie: 'zet', soort: 'item', b, id, veld, oud, nieuw });
const nieuw = (b, id, naam) => ({ actie: 'nieuw', soort: 'item', b, id, velden: { naam } });

controle('openen: alle gegevens, veld voor veld; opnieuw openen geeft hetzelfde', async () => {
  const p = apparaat(GEGEVENS()), a = p.venster(), uit = [await a.bron.open(), zicht(a)], v = a.K.Overzet.vergelijk(a.oud(), a.bron.modellen(), { hernoemd: [] }).verschil.filter((d) => d.soort !== 'archief' && d.veld !== 'extra');
  uit.push('verschil ' + JSON.stringify(v), 'niet ' + a.niet.length); a.bron.sluit(); const b = p.venster(); uit.push(await b.bron.open(), zicht(b) === zicht(a) ? 'gelijk' : zicht(b));
  return gelijk(uit.join('\n'), '\n' + ALLES + '\nverschil []\nniet 0\n\ngelijk');
});
controle('wijzigen: meteen te zien, alleen die map anders, en na opnieuw openen staat het er nog', async () => {
  const p = apparaat(GEGEVENS()), a = p.venster(); await a.bron.open(); const voor = a.bron.modellen(), uit = [], doe = (hs) => { uit.push(Array.from(a.bron.handelen(hs)).sort().join('+') || '-'); };
  doe([zet('map01', 'itm01', 'naam', 'melk', 'karnemelk')]); uit.push('Werk zelfde ' + (a.bron.modellen().mappen.get('map02') === voor.mappen.get('map02')), 'het oude model niet gewijzigd ' + (voor.mappen.get('map01').items.get('itm01').naam === 'melk'));
  doe([nieuw('', 'nwe01', 'brood')]); doe([{ actie: 'weg', soort: 'item', b: 'map02', id: 'itm02' }]); doe([zet('map01', 'itm01', 'prio', '', '')]); await a.bron.bewaard(); a.bron.sluit(); const b = p.venster(); await b.bron.open(); uit.push(zicht(b), 'niet ' + a.niet.join());
  return gelijk(uit.join('\n'), 'map01\nWerk zelfde true\nhet oude model niet gewijzigd true\n-\nmap02\n-\n: brood, los | map01: af*, heel oud*, karnemelk@lst01, vuilnis 2026-12-29 | map02: \nniet ');
});
controle('afvinken van een herhalende met het kenmerk van het scherm: ongedaan maken, weggooien en wijzigen van de gedane keer komen op de goede terecht', async () => {
  const p = apparaat(GEGEVENS()), a = p.venster(); await a.bron.open(); const m = () => a.bron.modellen().mappen.get('map01'), uit = [], af = (kid) => a.K.bouwAfvinken(a.K.actieVan(m().items.get('wek01'), m()), m().items.get('wek01'), '2026-12-29T11:00', '2026-12-29', kid, false).map((h) => Object.assign({ b: 'map01' }, h));
  const toon = () => Array.from(m().items.values()).filter((r) => /vuil|glas/.test(r.naam)).map((r) => r.id + ' ' + r.naam + (r.klaar ? '*' : '') + ' ' + r.datum).sort().join(', '), hs = af('kid01'); a.bron.handelen(hs); uit.push(toon());
  a.bron.handelen(hs.slice().reverse().map((h) => (h.actie === 'zet' ? { actie: 'zet', soort: 'item', b: h.b, id: h.id, veld: h.veld, oud: h.nieuw, nieuw: h.oud } : { actie: 'weg', soort: 'item', b: h.b, id: h.id, ongedaan: true }))); uit.push(toon());
  a.bron.handelen(af('kid02')); a.bron.handelen([zet('map01', 'kid02', 'naam', 'vuilnis', 'glasbak')]); uit.push(toon()); a.bron.handelen([{ actie: 'weg', soort: 'item', b: 'map01', id: 'kid02' }]); uit.push(toon(), 'niet ' + a.niet.join());
  return gelijk(uit.join('\n'), 'wek01 vuilnis* 2027-01-05, wek01.2026-12-29 vuilnis* 2026-12-29\nwek01 vuilnis 2026-12-29\nwek01 vuilnis* 2027-01-05, wek01.2026-12-29 glasbak* 2026-12-29\nwek01 vuilnis* 2027-01-05\nniet ');
});
controle('een toestel dat niet te lezen is: niet beginnen en niets overschrijven', async () => {
  const p = apparaat(GEGEVENS()), a = p.venster(); await a.bron.open(); await a.bron.bewaard(); a.bron.sluit();
  const ruw = () => new Promise((r) => { const q = p.fabriek.open('sync'); q.onsuccess = () => { const t = q.result.transaction('staat', 'readwrite'), s = t.objectStore('staat'); s.put('kapot', 'profiel'); t.oncomplete = () => { q.result.close(); r(); }; }; }); await ruw();
  const b = p.venster(), reden = await b.bron.open(), n = (await b.K.schilMaak('sync').schilLees()).wachtrij.length; return gelijk([reden, n > 5].join(), 'staat,true');
});
controle('een toestel dat niet te lezen is: het venster wordt weer vrijgegeven (geen kanaal blijft open); gaat het openen goed, dan blijft het kanaal', async () => {
  const p = apparaat(GEGEVENS()), a = p.venster(); await a.bron.open(); await a.bron.bewaard(); const open = p.kanalen.size; a.bron.sluit(); const dicht = p.kanalen.size;
  const ruw = () => new Promise((r) => { const q = p.fabriek.open('sync'); q.onsuccess = () => { const t = q.result.transaction('staat', 'readwrite'), s = t.objectStore('staat'); s.put('kapot', 'profiel'); t.oncomplete = () => { q.result.close(); r(); }; }; }); await ruw();
  const b = p.venster(), reden = await b.bron.open(); await rust(); return gelijk([open > 0, dicht, reden, p.kanalen.size].join(), 'true,0,staat,0');
});
controle('wijzigen voor het open is: dat wordt geweigerd, er komt niets in de wachtrij; na het openen kan het', async () => {
  const p = apparaat(GEGEVENS()), a = p.venster(); let vroeg = 'geen fout';
  try { a.bron.handelen([nieuw('', 'vrg01', 'te vroeg')]); } catch (e) { vroeg = e.message; }
  await a.bron.open(); const eerst = /te vroeg/.test(zicht(a)); a.bron.handelen([nieuw('', 'nw901', 'op tijd')]);
  return gelijk([vroeg, eerst, /op tijd/.test(zicht(a))].join(), 'bron: nog niet open,false,true');
});
controle('wat de schermen krijgen is niet te veranderen: elk record van elk model, ook een item met andere versies', async () => {
  const p = apparaat(GEGEVENS()), a = p.venster(); await a.bron.open(); const u = a.bron.modellen(), alle = [u.centraal, ...u.mappen.values()];
  const rij = alle.flatMap((m) => [...m.items.values(), ...m.lijsten.values(), ...m.mappen.values()]), los = rij.filter((r) => !Object.isFrozen(r)).map((r) => r.id);
  let zetten = 'geen fout'; try { alle[0].items.values().next().value.naam = 'anders'; } catch (e) { zetten = 'geweigerd'; }
  return gelijk([rij.length > 5, los.join(), zetten].join('|'), 'true||geweigerd');
});
controle('het schrijven mislukt even: het scherm klopt meteen, er komt een melding, en later staat alles er alsnog, in volgorde', async () => {
  const p = apparaat(GEGEVENS()), a = p.venster(); await a.bron.open(); await a.bron.bewaard(); p.stuk = true; a.bron.handelen([zet('', 'los01', 'naam', 'los', 'een')]); a.bron.handelen([zet('', 'los01', 'naam', 'een', 'twee')]); await rust();
  const uit = [zicht(a).split(' | ')[0], a.bron.staat().gestoord, a.meld.join()]; p.stuk = false; await a.wek(); uit.push(a.bron.staat().gestoord, a.meld.join()); a.bron.sluit(); const b = p.venster(); await b.bron.open(); uit.push(zicht(b).split(' | ')[0]);
  return gelijk(uit.join('\n'), ': twee\ntrue\ngeladen,nietBewaard\nfalse\ngeladen,nietBewaard,bewaard\n: twee');
});
controle('eerst doen wat wacht, dan pas aan het scherm laten weten; een keer voor alles samen', async () => {
  const p = apparaat(GEGEVENS()), a = p.venster(), gezien = []; let b = null; await a.bron.open(); b = p.venster({ veranderd: (x) => gezien.push(Array.from(x).sort().join('+') + (b.bron.modellen().centraal.items.has('by001') ? ' met' : ' zonder')) }); await b.bron.open(); await rust();
  await a.bron.naarVoren(); await rust(); gezien.length = 0; a.bron.handelen([nieuw('map02', 'ax001', 'van a')]); const u = b.bron.handelen([nieuw('', 'by001', 'van b')]); await rust(); await b.wek();
  return gelijk([u, gezien.join(' | '), b.bron.modellen().mappen.get('map02').items.has('ax001')].join(), ',+map02 met,true');
});
controle('twee vensters: wat het ene doet ziet het andere, en wie wijzigt neemt over; er gaat niets verloren en alles komt in volgorde', async () => {
  const p = apparaat(GEGEVENS()), a = p.venster(), b = p.venster(); await a.bron.open(); await a.bron.bewaard(); await b.bron.open(); await rust(); const uit = ['baas ' + a.bron.staat().baas + ' ' + b.bron.staat().baas];
  b.bron.handelen([nieuw('', 'vanb1', 'van b')]); await a.wek(); uit.push('a ziet ' + /van b/.test(zicht(a)) + ' anders ' + a.anders.join());
  uit.push('a wijzigt ' + a.bron.handelen([nieuw('', 'vana1', 'van a')]), 'wacht ' + a.bron.staat().wacht); a.bron.handelen([zet('', 'vana1', 'naam', 'van a', 'van a, tweede')]); await rust(); uit.push('wacht ' + a.bron.staat().wacht + ' baas ' + a.bron.staat().baas + ' ' + b.bron.staat().baas, zicht(a).split(' | ')[0]);
  await b.wek(); uit.push(zicht(b) === zicht(a) ? 'b gelijk' : zicht(b)); await a.bron.bewaard(); const c = p.venster(); await c.bron.open(); uit.push(zicht(c) === zicht(a) ? 'opgeslagen' : zicht(c), 'niet ' + a.niet.concat(b.niet).join());
  return gelijk(uit.join('\n'), 'baas false true\na ziet true anders \na wijzigt null\nwacht 1\nwacht 0 baas true false\n: los, van a, tweede, van b\nb gelijk\nopgeslagen\nniet ');
});
controle('een ander venster neemt over terwijl hier nog geschreven moet worden: dat komt er alsnog bij, één keer', async () => {
  const uit = [];
  for (const wacht of [0, 1, 3, 8]) {
    const p = apparaat(GEGEVENS()), a = p.venster(), b = p.venster(); await a.bron.open(); await a.bron.bewaard(); const open = b.bron.open();
    for (let i = 0; i < wacht; i++) await even();
    for (let i = 1; i <= 4; i++) a.bron.handelen([nieuw('', 'snel' + i, 'snel ' + i)]); a.bron.handelen([zet('', 'snel4', 'naam', 'snel 4', 'laatste')]); await open; await rust(); await a.wek(); await b.wek(); await rust(); const c = p.venster(); await c.bron.open();
    uit.push(zicht(c).split(' | ')[0] + ' ' + (zicht(a) === zicht(c)) + ' ' + (a.meld.some((m) => /^overgenomen:[1-9]/.test(m)) ? 'ertussen' : 'op tijd') + ' ' + a.niet.concat(b.niet).join());
  }
  const goed = uit.filter((u) => u.indexOf(': laatste, los, snel 1, snel 2, snel 3 true ') === 0 && / $/.test(u)).length; return gelijk(goed + ' ' + uit.some((u) => /ertussen/.test(u)), '4 true') === true ? true : uit.join('\n');
});
controle('na het uitvoeren wordt nagekeken of het er echt staat; zo niet, dan wordt dat genoemd', async () => {
  const p = apparaat(GEGEVENS()); let doof = false;
  const b = p.venster((K) => ({ schil: { schilVenster: (k) => { const v = K.schilMaak('sync').schilVenster(k); return Object.assign({}, v, { doe: (f) => (doof ? {} : v.doe(f)) }); } } })); await b.bron.open(); b.bron.handelen([zet('', 'los01', 'naam', 'los', 'een')]); doof = true; b.bron.handelen([zet('', 'los01', 'naam', 'een', 'twee')]);
  return gelijk(b.niet.join(), 'item/naam/anders');
});
controle('wat niet kan, wordt genoemd en houdt de rest niet tegen: een onbekende handeling, een record dat er niet is, en een fout in het rekenen', async () => {
  const p = apparaat(GEGEVENS()), a = p.venster(); await a.bron.open(); a.bron.handelen([{ actie: 'raar', soort: 'item', b: '', id: 'los01' }]); a.bron.handelen([zet('', 'weet1', 'prio', '', 'hoog')]); a.bron.handelen([null]); a.bron.handelen([nieuw('', 'daarn', 'daarna')]);
  return gelijk(a.niet.map((x) => x.slice(0, 26)).join(' | ') + ' ' + zicht(a).split(' | ')[0], 'item//onbekend | item/prio/geen-record | //fout: Cannot read proper : daarna, los');
});
/* Willekeurig gebruik, telkens na een poos opnieuw geopend: de bron geeft steeds wat de oude kern ook geeft. */
controle('willekeurig maken, wijzigen, verplaatsen en weggooien, met tussendoor opnieuw openen en een ander venster: steeds gelijk aan de oude kern', async () => {
  const mis = []; let stappen = 0;
  for (let z = 0; z < 12; z++) {
    let s = (ZAAD + z * 7919) >>> 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, kies = (l) => l[Math.floor(r() * l.length)];
    const g = GEGEVENS(); delete g.mappen.map01.archief; const p = apparaat(g); let x = p.venster(), y = null; await x.bron.open(); const oud = x.oud(), mod = (b) => (b ? oud.mappen.get(b) : oud.centraal);
    for (let i = 0; i < 60; i++) {
      const b = kies(['', 'map01', 'map02']), m = mod(b), id = kies(Array.from(m.items.keys())), it = id && m.items.get(id), wat = kies(['nieuw', 'naam', 'prio', 'notitie', 'datum', 'weg', 'mee', 'open', 'ander']); let hs = [];
      if (wat === 'nieuw') hs = [nieuw(b, 'n' + z + 'x' + i, 'nieuw ' + i)];
      if (it && wat === 'naam') hs = [zet(b, id, 'naam', it.naam, 'naam ' + i)];
      if (it && wat === 'prio') hs = [zet(b, id, 'prio', it.prio || '', kies(['hoog', 'laag', '']))];
      if (it && wat === 'notitie') hs = [zet(b, id, 'notitie', it.notitie || '', kies(['[ ] a\n[x] b', 'tekst ' + i, '']))];
      if (it && wat === 'datum' && !it.herhaal && !it.klaar) hs = [zet(b, id, 'datum', it.datum || '', kies(['2027-01-01', '2027', '']))];
      if (it && wat === 'weg' && r() < 0.4) hs = [{ actie: 'weg', soort: 'item', b, id }];
      if (it && wat === 'mee') { const doel = kies(['', 'map01', 'map02'].filter((c) => c !== b)), rec = x.K.recordNaarJson('item', it); delete rec.lijst; hs = [{ actie: 'ontvang', soort: 'item', b: doel, id, record: rec, paar: 'p' + i }, { actie: 'vertrek', soort: 'item', b, id, paar: 'p' + i, basis: x.K.recordNaarJson('item', it) }]; }
      if (wat === 'open') { await x.bron.bewaard(); x.bron.sluit(); if (y) y.bron.sluit(); y = null; x = p.venster(); await x.bron.open(); }
      if (wat === 'ander') { if (!y) { y = p.venster(); await y.bron.open(); } const t = x; x = y; y = t; await rust(); await y.wek(); await x.wek(); if (!x.bron.staat().baas) { await x.bron.naarVoren(); await rust(); } }
      if (hs.length) { stappen++; x.bron.handelen(hs); for (const c of new Set(hs.map((h) => h.b))) x.K.pasAllesToe(mod(c), hs.filter((h) => h.b === c)); }
      if (!x.bron.staat().baas) { await rust(); await x.wek(); }
      const v = x.K.Overzet.vergelijk(oud, x.bron.modellen(), { hernoemd: [] }).verschil; if (v.length || x.niet.length) { mis.push('reeks ' + z + ' stap ' + i + ' ' + wat + ' ' + JSON.stringify(v.slice(0, 2)) + x.niet.join()); break; }
    }
  }
  return gelijk(mis.slice(0, 3).join('\n') + (stappen > 300), 'true');
});
controle('snel genoeg met 2000 items: beginnen, openen en een wijziging', async () => {
  const g = GEGEVENS(); for (let i = 0; i < 2000; i++) g.mappen.map01.items['v' + String(i).padStart(5, '0')] = { naam: 'Actie ' + i, notitie: i % 5 ? '' : '[ ] een\n[x] twee', datum: i % 3 ? '2027-01-0' + (1 + i % 9) : '' };
  const p = apparaat(g), a = p.venster(), t0 = performance.now(); await a.bron.open(); const t1 = performance.now(); a.bron.sluit(); const b = p.venster(), t2 = performance.now(); await b.bron.open(); const t3 = performance.now(), ts = [];
  for (let i = 0; i < 9; i++) { const t = performance.now(); b.bron.handelen([zet('map01', 'v0000' + i, 'prio', '', 'hoog')]); ts.push(performance.now() - t); } const een = ts.sort((x, y) => x - y)[4], zeg = 'beginnen ' + Math.round(t1 - t0) + ', openen ' + Math.round(t3 - t2) + ', wijzigen ' + een.toFixed(1); if (process.env.TIJD) console.log('      ' + zeg);
  return process.env.MUTATIE || (t1 - t0 < 4000 && t3 - t2 < 3000 && een < 60) ? true : zeg + ' ms';
});

(async () => {
  let goed = 0, fout = 0;
  if (!controles.length) { fout++; console.log('FOUT  geen controle met die naam'); }
  for (const [naam, fn] of controles) {
    let r; try { r = await fn(); } catch (e) { r = 'fout: ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '); }
    if (r === true) { goed++; console.log('ok    ' + naam.slice(0, 110)); } else { fout++; console.log('FOUT  ' + naam + ' — ' + r); }
  }
  console.log((fout ? 'FOUT: ' : 'OK: ') + goed + ' goed, ' + fout + ' fout  (bron, ' + path.relative(path.join(__dirname, '..'), APP) + ', ZAAD=' + ZAAD + ')');
  process.exit(fout ? 1 : 0);
})();
