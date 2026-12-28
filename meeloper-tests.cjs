'use strict';
/* Tests voor de meeloper: de nieuwe sync die onzichtbaar meeloopt (de module Meelopen in doen.html, regeltabel CC). Draaien:
     NODE_PATH=<map met fake-indexeddb> node meeloper-tests.cjs
   Omgeving: APP (een andere doen.html), ALLEEN (een deel van de naam), ZAAD (andere willekeurige dagen).
   De echte kern, toestelopslag (op fake-indexeddb) en het echte verkeer, op de nagebootste OneDrive van verkeer-tests.cjs. De
   gewone sync van de app is hier eenvoudig nagebootst: een ronde brengt de eigen wijzigingen naar de server en haalt de rest op. De
   aansluiting op de echte app staat in de DOM-tests (5zGM). */
const fs = require('fs'), path = require('path');
const { IDBFactory } = require('fake-indexeddb');
const APP = process.env.APP || path.join(__dirname, 'doen.html'), html = fs.readFileSync(APP, 'utf8'), ZAAD = +process.env.ZAAD || 20261228;
const stuk = (begin, eind, erbij) => { const a = html.indexOf(begin), b = html.indexOf(eind, a); if (a < 0 || b < 0) throw new Error('niet gevonden: ' + begin); return html.slice(a, b + (erbij ? eind.length : 0)); };
const CODE = stuk('/* == kern == */', '/* == einde kern == */') + stuk('/* == module Toestelopslag van de nieuwe sync ==', '/* == einde module Toestelopslag van de nieuwe sync == */', true) +
  stuk('/* == module OneDrive van de nieuwe sync ==', '/* == einde module OneDrive van de nieuwe sync == */', true) + stuk('/* == module Meelopen ==', '/* -- de aansluiting op de app -- */');
const laad = new Function('indexedDB', 'BroadcastChannel', 'crypto', 'setTimeout', "'use strict';" + CODE + '; return { Synckern, Synctoestel, schilMaak, meeloperMaak, Terug, Overzet, leesBestand, schrijfBestand, FORMAAT, pasAllesToe, SCHEMA, bouwAfvinken, bouwTerugGedaan, actieVan, recordNaarJson };');
const drive = () => require('./tests/nep-drive.cjs')(Date.UTC(2026, 11, 28, 9, 0), 'proef');
const controles = [];
function controle(naam, fn) { if (!process.env.ALLEEN || naam.indexOf(process.env.ALLEEN) !== -1) controles.push([naam, fn]); }
function gelijk(a, b) { return a === b ? true : 'verwacht ' + JSON.stringify(b) + ', kreeg ' + JSON.stringify(a); }
const MIN = 60000, UUR = 3600000, DAG = 86400000;
const even = () => new Promise((r) => setImmediate(r));
/* Wachten tot er echt niets meer loopt: geen verzoek, geen hash (die rekent buiten de klok van de test) en een poos stil. */
const bezig = { n: 0 }, telt = (f) => (...a) => { bezig.n++; const p = f(...a); p.then(() => { bezig.n--; }, () => { bezig.n--; }); return p; };
const digest = telt((...a) => crypto.subtle.digest(...a));
/* Kort: na een wekker die niets begon; begint er wel iets, dan gewoon wachten. */
const kort = async () => { for (let i = 0; i < 8; i++) { await even(); if (bezig.n) return rust(); } };
const rust = async () => { for (let stil = 0; stil < 60; stil++) { await even(); if (bezig.n) stil = 0; } };
const K0 = laad({ open: () => { throw new Error('geen opslag'); } }, undefined, crypto, setTimeout);
/* De wereld van de app: doen.json en de mapbestanden, als tekst (zo krijgt elk toestel zijn eigen kopie). */
const tekstVan = (w) => [K0.schrijfBestand(w.centraal), Array.from(w.mappen).map(([b, m]) => [b, K0.schrijfBestand(m)])];
const wereldVan = ([c, ms]) => { const lees = (t) => { const g = K0.leesBestand(t); if (!g.ok) throw new Error('bestand: ' + g.reden); return g.model; }; return { centraal: lees(c), mappen: new Map(ms.map(([b, t]) => [b, lees(t)])) }; };
const begin = () => [JSON.stringify({ versie: K0.FORMAAT, mappen: { map01: { naam: 'A' }, map02: { naam: 'B' } }, items: { los01: { naam: 'los' } } }),
  [['map01', JSON.stringify({ versie: K0.FORMAAT, map: { id: 'map01', naam: 'A' }, lijsten: [{ id: 'lst01', naam: 'L' }], items: { itm01: { naam: 'melk', lijst: 'lst01', notitie: '[ ] een\n[x] twee' }, wek01: { naam: 'vuilnis', datum: '2026-12-28', herhaal: 'week' } } })],
    ['map02', JSON.stringify({ versie: K0.FORMAAT, map: { id: 'map02', naam: 'B' }, items: { itm02: { naam: 'i2' }, af001: { naam: 'af', klaar: '2026-12-01T10:00' } } })]]];
const doeOud = (w, hs) => { for (const b of new Set(hs.map((h) => h.b))) K0.pasAllesToe(b ? w.mappen.get(b) : w.centraal, hs.filter((h) => h.b === b)); };
/* De wereld van een test: één OneDrive, één server van de gewone sync, een klok en de wekkers daarvan. */
function wereld(z) { const d = drive(); return { d, server: wereldVan(begin()), wekkers: [], toestellen: [], z: z || 1 }; }
const wekkerVan = (W) => (f, ms) => { const w = { f, op: W.d.nu + ms, af: false }; W.wekkers.push(w); return () => { w.af = true; }; };
/* De klok vooruit: elke wekker gaat op zijn tijd af. */
async function vooruit(W, ms) {
  const tot = W.d.nu + ms; let zelfde = 0;
  await rust();
  for (;;) {
    W.wekkers = W.wekkers.filter((w) => !w.af);
    const eerst = W.wekkers.reduce((m, w) => (w.op <= tot && (!m || w.op < m.op) ? w : m), null);
    if (!eerst) break;
    zelfde = eerst.op > W.d.nu ? 0 : zelfde + 1; if (zelfde > 500) throw new Error('blijft op hetzelfde moment bezig');
    W.d.nu = Math.max(W.d.nu, eerst.op); eerst.af = true; const voor = W.d.verzoeken.length; eerst.f(); await kort();
    if (W.d.verzoeken.length !== voor || W.toestellen.some((x) => x.m && x.m.stand().soort === 'bezig')) await rust();
  }
  W.d.nu = tot; await rust();
}
/* De vensters van één toestel horen elkaar. */
const kanaalVan = (schijf) => class { constructor(naam) { this.naam = naam; this.oren = []; schijf.kanalen.add(this); } addEventListener(s, f) { this.oren.push(f); } close() { schijf.kanalen.delete(this); }
  postMessage(data) { for (const k of schijf.kanalen) if (k !== this && k.naam === this.naam) setImmediate(() => { if (k.onmessage) k.onmessage({ data }); k.oren.forEach((f) => f({ data })); }); } };
/* Een toestel: de app (w, wacht) en de meeloper m. */
function toestel(W, naam, meer, deel) {
  const fabriek = deel ? deel.fabriek : new IDBFactory(), schijf = deel ? deel.schijf : { log: null, kanalen: new Set() }, x = { fabriek, schijf, naam, w: wereldVan(tekstVan(W.server)), wacht: [], uit: [], zichtbaar: true, online: true, rondes: 0, bewaard: 0, geheugen: {}, p: 0, n: 0, wekker: wekkerVan(W) };
  let nr = 0;
  const K = laad({ open: (a, b) => fabriek.open(a, b), deleteDatabase: (a) => fabriek.deleteDatabase(a) }, kanaalVan(schijf), { randomUUID: () => naam + '-' + (++nr), subtle: { digest }, getRandomValues: (u) => crypto.getRandomValues(u) }, setTimeout); x.K = K;
  /* Een ronde van de gewone sync, van alle mappen. */
  x.ronde = () => { doeOud(W.server, x.wacht); x.wacht = []; x.w = wereldVan(tekstVan(W.server)); x.rondes++; if (x.m) x.m.naRonde(); };
  x.omgeving = Object.assign({ schil: K.schilMaak('doen-sync-proef'), haal: telt(W.d.haal), download: telt(W.d.download), nu: () => W.d.nu, loop: () => W.d.nu, wekker: x.wekker, zichtbaar: () => x.zichtbaar, online: () => x.online, mobiel: () => false,
    profiel: () => (naam + 'aaaaaaaa').slice(0, 7) + (++x.p % 9), nieuwId: () => naam + 'n' + (1000 + ++x.n), tijdstip: () => new Date(W.d.nu).toISOString().slice(0, 16), dag: () => new Date(W.d.nu).toISOString().slice(0, 10),
    live: () => ({ centraal: x.w.centraal, mappen: { get: (b) => x.w.mappen.get(b) } }), vers: telt(async () => { if (x.wacht.length) return null; x.ronde(); await even(); return wereldVan(tekstVan(x.w)); }), rustig: () => !x.wacht.length,
    lees: async () => (schijf.log ? JSON.parse(schijf.log) : undefined), bewaar: async (l) => { x.bewaard++; schijf.log = JSON.stringify(l); }, uit: (w) => x.uit.push(w), meld: () => {} }, meer);
  x.maak = () => { x.m = K.meeloperMaak(x.omgeving); return x.m; };
  /* Een wijziging in de app, zoals handelen: eerst de meeloper, dan de app; stil: de meeloper hoort het niet. */
  x.doe = (hs, stil) => { if (!stil && x.m) x.m.wijziging(hs); doeOud(x.w, hs); x.wacht = x.wacht.concat(hs); };
  x.logNu = () => JSON.parse(x.m.kopie());
  x.afvink = (b, id, kid) => { const m = b ? x.w.mappen.get(b) : x.w.centraal, r = m.items.get(id), t = x.omgeving.tijdstip(); return K0.bouwAfvinken(K0.actieVan(r, m), r, t, t.slice(0, 10), '', kid || '', false).map((h) => Object.assign({ b }, h)); };
  W.toestellen.push(x);
  return x;
}
const zet = (b, id, veld, oud, nieuw) => ({ actie: 'zet', soort: 'item', b, id, veld, oud, nieuw });
const nieuwH = (b, id, velden) => ({ actie: 'nieuw', soort: 'item', b, id, velden });
const zeg = (x) => { const s = x.m.stand(), l = x.logNu(); return s.soort + (s.aantal ? s.aantal : '') + ' verschil ' + l.verschil.map((d) => d.soort + '/' + d.id + '/' + d.veld).join() + ' bedoeld ' + JSON.stringify(l.bedoeld).replace(/["{}]/g, '') + (l.fouten.length ? ' FOUTEN ' + l.fouten.map((f) => f.waar + ' ' + f.tekst).join() : '') + (Object.keys(l.niet).length ? ' NIET ' + JSON.stringify(l.niet) : ''); };
const puts = (W) => W.d.verzoeken.splice(0).filter((p) => p.startsWith('PUT')).length;

controle('het begin en aansluiten (CC4): het eerste toestel zet de gegevens klaar, het tweede sluit aan en vult aan wat het eerder zelf al had; daarna werken ze samen en is alles gelijk, zonder verschillen', async () => {
  const W = wereld(), a = toestel(W, 'a'), b = toestel(W, 'b'), uit = []; a.ronde(); await a.maak().start(); await vooruit(W, 10 * 1000); uit.push('a: ' + a.logNu().begin + ' ' + zeg(a) + ' bestanden ' + Array.from(W.d.bestanden.keys()).filter((p) => p.startsWith('wijzer')).length);
  b.doe([nieuwH('map01', 'eer01', { naam: 'eerder' }), zet('map01', 'itm01', 'prio', '', 'hoog')]); b.ronde(); await b.maak().start(); await vooruit(W, 10 * 1000); uit.push('b: ' + b.logNu().begin + ' ' + zeg(b) + ' aangesloten ' + b.logNu().aangesloten);
  a.ronde(); await vooruit(W, 5 * MIN); a.doe(a.afvink('map01', 'wek01', 'kid01')); a.doe([zet('map01', 'itm01', 'naam', 'melk', 'karnemelk')]); await vooruit(W, 1000); a.ronde(); b.ronde(); b.doe([nieuwH('map02', 'nwb01', { naam: 'van b' })]); b.ronde(); a.ronde(); await vooruit(W, 5 * MIN);
  uit.push('wijzigingen ' + a.logNu().wijzigingen + ' ' + b.logNu().wijzigingen); for (let i = 0; i < 6; i++) { await vooruit(W, 12 * UUR); a.ronde(); b.ronde(); } await vooruit(W, 5 * MIN); uit.push('a: ' + zeg(a), 'b: ' + zeg(b)); uit.push('aantal ' + a.logNu().aantal + ' ' + b.logNu().aantal + ' bewaard ' + a.logNu().bewaard);
  return gelijk(uit.join('\n'), 'a: gemaakt gelijk verschil  bedoeld  bestanden 2\nb: stond gelijk verschil  bedoeld  aangesloten 2\nwijzigingen 2 1\na: gelijk verschil  bedoeld \nb: gelijk verschil  bedoeld \naantal 11 11 bewaard 0'); });
controle('een gemiste wijziging (CC6, CC7): eerst een kandidaat, een uur later een verschil, en daarna is het gelijkgetrokken; ook het andere toestel is dan weer gelijk', async () => {
  const W = wereld(), a = toestel(W, 'a'), b = toestel(W, 'b'), uit = []; a.ronde(); b.ronde(); await a.maak().start(); await vooruit(W, 10000); await b.maak().start(); await vooruit(W, 10000); a.doe([zet('map01', 'itm01', 'prio', '', 'hoog')], true); a.ronde(); b.ronde();
  await vooruit(W, 19 * UUR); uit.push('na 19 uur ' + zeg(a) + ' ' + a.logNu().kandidaten.length); await vooruit(W, 70 * MIN); uit.push('na 20 uur ' + zeg(a) + ' ' + a.logNu().kandidaten.length); await vooruit(W, 45 * MIN); uit.push('nog geen uur ' + zeg(a)); await vooruit(W, 30 * MIN); uit.push('een uur ' + zeg(a) + ' ' + a.logNu().kandidaten.length);
  b.ronde(); await vooruit(W, 45 * UUR); uit.push('later a ' + zeg(a), 'b ' + zeg(b)); return gelijk(uit.join('\n'), 'na 19 uur gelijk verschil  bedoeld  0\nna 20 uur gelijk verschil  bedoeld  1\nnog geen uur gelijk verschil  bedoeld \neen uur verschil1 verschil item/itm01/prio bedoeld  0\nlater a verschil1 verschil item/itm01/prio bedoeld \nb gelijk verschil  bedoeld '); });
controle('afgeschermd (CC2): een fout komt nooit bij de app; twee fouten op een dag en hij loopt door en trekt gelijk; bij de derde zet hij zichzelf uit en doet niets meer; de schakelaar zet hem weer aan', async () => {
  const W = wereld(); let stuk1 = false; const a = toestel(W, 'a'), live = a.omgeving.live, uit = []; a.omgeving.live = () => { if (stuk1) throw new TypeError('kapot'); return live(); }; a.ronde(); await a.maak().start(); await vooruit(W, 10000);
  const tik = (n) => { let r = 'stil'; try { a.doe([zet('map01', 'itm01', 'prio', '', n % 2 ? 'hoog' : 'laag')]); } catch (e) { r = 'GOOIT'; } return r; }; stuk1 = true; uit.push(tik(1) + ' ' + tik(2)); stuk1 = false; a.ronde(); await vooruit(W, 15 * MIN); uit.push(zeg(a) + ' uit ' + a.uit.join() + ' gemist ' + a.logNu().gemist + ' aangesloten ' + a.logNu().aangesloten);
  stuk1 = true; uit.push(tik(3) + ' uit ' + a.uit.join() + ' ' + zeg(a)); W.d.verzoeken.length = 0; stuk1 = false; uit.push(tik(4)); a.ronde(); await vooruit(W, 2 * UUR); uit.push('daarna ' + W.d.verzoeken.length + ' verzoeken, wekkers ' + W.wekkers.length); await a.maak().start(); await vooruit(W, 10000); uit.push('opnieuw geladen ' + a.m.stand().soort + ' ' + a.uit.join() + ' ' + W.wekkers.length); a.uit.length = 1; a.doe([zet('map01', 'itm01', 'datum', '', '2027')], true); a.ronde();
  await a.maak().start(true); await vooruit(W, 10000); uit.push('weer aan ' + zeg(a) + ' ' + a.uit.length + ' aangesloten ' + a.logNu().aangesloten); stuk1 = true; tik(5); tik(6); await vooruit(W, 25 * UUR); tik(7); uit.push('verspreid over dagen ' + a.uit.length); return gelijk(uit.join('\n'), 'stil stil\ngelijk verschil  bedoeld  FOUTEN wijziging TypeError: kapot,wijziging TypeError: kapot uit  gemist false aangesloten 1\nstil uit fout uit verschil  bedoeld  FOUTEN wijziging TypeError: kapot,wijziging TypeError: kapot,wijziging TypeError: kapot\nstil\ndaarna 0 verzoeken, wekkers 0\nopnieuw geladen uit fout,fout 0\nweer aan gelijk verschil  bedoeld  FOUTEN wijziging TypeError: kapot,wijziging TypeError: kapot,wijziging TypeError: kapot 1 aangesloten 2\nverspreid over dagen 1'); });
controle('een start die niet afkwam (CC2): twee keer achter elkaar en hij start niet meer; een gelukte start telt weer vanaf nul; een opslag die niet opent raakt de app niet', async () => {
  const W = wereld(), a = toestel(W, 'a'), uit = []; for (const n of [0, 1, 2]) { a.schijf.log = JSON.stringify({ starts: n }); a.uit.length = 0; W.d.verzoeken.length = 0; a.ronde(); await a.maak().start(); await rust(); uit.push(n + ' ' + a.m.stand().soort + ' ' + a.uit.join() + ' ' + JSON.parse(a.schijf.log).starts); a.m.stop(); }
  a.schijf.log = null; a.maak().start(); while (!a.schijf.log || JSON.parse(a.schijf.log).starts !== 1) await even(); a.zichtbaar = false; a.m.verborgen(); await even(); uit.push('weggeklikt ' + JSON.parse(a.schijf.log).starts); a.zichtbaar = true; await vooruit(W, 10000); a.m.stop();
  const b = toestel(W, 'b', { schil: { schilVenster: () => { throw new Error('geen opslag'); } } }); b.ronde(); let r = 'stil'; try { await b.maak().start(); b.doe([zet('map01', 'itm01', 'prio', '', 'hoog')]); b.m.verborgen(); await b.m.terug(); await vooruit(W, 5 * MIN); } catch (e) { r = 'GOOIT ' + e.message; } uit.push(r + ' ' + b.logNu().fouten.map((f) => f.waar + ' ' + f.tekst).join());
  const c = toestel(W, 'c', { lees: async () => { throw new Error('kv'); } }); r = 'stil'; try { await c.maak().start(); c.doe([zet('map01', 'itm01', 'prio', '', 'laag')]); c.m.naRonde(); c.m.tel('app', 1, 1); r += ' ' + JSON.stringify(c.m.stand()); } catch (e) { r = 'GOOIT ' + e.message; } uit.push(r); return gelijk(uit.join('\n'), '0 bezig  0\n1 bezig  0\n2 uit start 2\nweggeklikt 0\nstil starten Error: geen opslag\nstil {"soort":"","aantal":0,"tijd":0}'); });
controle('wanneer niet (CC4 tot CC6, CC8): zonder verbinding, op de achtergrond of als de app nog iets te versturen heeft gebeurt er niets; wijzig je tijdens het ophalen, dan later; een map die niet bijgewerkt kon worden houdt het tegen', async () => {
  const W = wereld(), a = toestel(W, 'a'), uit = [], vers = a.omgeving.vers, haal = a.omgeving.haal; let mag = true, tussen = null, keer = 0, dicht = false; a.omgeving.haal = async (p, i) => { if (dicht) throw new TypeError('netwerk'); return haal(p, i); }; a.omgeving.vers = async () => { keer++; if (tussen) { tussen(); tussen = null; } return mag ? vers() : null; };
  a.online = false; a.ronde(); await a.maak().start(); await vooruit(W, 10 * MIN); uit.push('geen verbinding ' + W.d.verzoeken.length); a.online = true; a.zichtbaar = false; await vooruit(W, 10 * MIN); uit.push('achtergrond ' + W.d.verzoeken.length); a.zichtbaar = true; a.doe([zet('map01', 'itm01', 'prio', '', 'hoog')]); await vooruit(W, 10 * MIN); uit.push('niet rond ' + W.d.verzoeken.length + ' ' + keer);
  a.ronde(); mag = false; for (let i = 0; i < 60; i++) { await vooruit(W, 10000); a.m.naRonde(); } uit.push('een map mist ' + W.d.verzoeken.length + ' ' + keer); mag = true; await vooruit(W, 6 * MIN); uit.push('nu wel ' + zeg(a)); const eerst = a.logNu().laatst; await vooruit(W, 19 * UUR); let n = 0, op1 = 0; tussen = () => { n++; op1 = W.d.nu; a.doe([zet('map01', 'itm01', 'datum', '', '2027')]); a.ronde(); }; const op = eerst + 20 * UUR; await vooruit(W, op + 5 * MIN - W.d.nu); uit.push('tijdens het ophalen gewijzigd ' + n + ', pas een minuut later ' + (a.logNu().laatst - op1 >= MIN) + ' ' + zeg(a));
  const l2 = a.logNu().laatst; await vooruit(W, l2 + 20 * UUR - 10000 - W.d.nu); a.doe([zet('map01', 'itm01', 'datum', '2027', '2028')]); a.ronde(); const op2 = W.d.nu; await vooruit(W, 5 * MIN); uit.push('net gewijzigd, een minuut later ' + (a.logNu().laatst - op2 >= MIN) + ' ' + (a.logNu().laatst > l2));
  const l3 = a.logNu().laatst; dicht = true; await vooruit(W, 21 * UUR); uit.push('ophalen lukt niet ' + (a.logNu().laatst === l3)); dicht = false; await vooruit(W, UUR); uit.push('en nu ' + (a.logNu().laatst > l3) + ' ' + zeg(a));
  return gelijk(uit.join('\n'), 'geen verbinding 0\nachtergrond 0\nniet rond 0 0\neen map mist 0 3\nnu wel gelijk verschil  bedoeld \ntijdens het ophalen gewijzigd 1, pas een minuut later true gelijk verschil  bedoeld \nnet gewijzigd, een minuut later true true\nophalen lukt niet true\nen nu true gelijk verschil  bedoeld '); });
controle('wijzigingen vlak na elkaar en bij wegklikken (CC3): elke wijziging ziet de vorige; bij wegklikken staat alles op het toestel en gaat wat klaar staat weg; na opnieuw openen is er niets kwijt', async () => {
  const W = wereld(), a = toestel(W, 'a'), uit = []; a.ronde(); await a.maak().start(); await vooruit(W, 10000); a.doe([nieuwH('map01', 'snel1', { naam: 'een' })]); a.doe([zet('map01', 'snel1', 'naam', 'een', 'twee')]); a.doe([zet('map01', 'snel1', 'naam', 'twee', 'drie'), zet('map01', 'snel1', 'prio', '', 'hoog')]); a.m.verborgen(); await rust(); a.m.stop(); a.ronde();
  await a.maak().start(); await vooruit(W, 10000); uit.push(a.logNu().nu.wachtend + ' ' + a.logNu().wijzigingen); await vooruit(W, 21 * UUR); uit.push(zeg(a) + ' ' + a.logNu().kandidaten.length); return gelijk(uit.join('\n'), '0 3\ngelijk verschil  bedoeld  0'); });
controle('de schakelaar snel aan en uit, en wijzigen voor hij klaar is met starten (CC2, CC3): na uit gebeurt er niets meer en wordt er niets meer bewaard; wat vroeg gewijzigd is telt als gemist, niet als verschil', async () => {
  const W = wereld(), a = toestel(W, 'a'), uit = []; a.ronde(); a.maak().start(); a.m.stop(); await vooruit(W, 10 * MIN); uit.push(W.d.verzoeken.length + ' ' + W.wekkers.length + ' ' + a.bewaard); const p = a.maak().start(); await even(); await even(); a.m.stop(); await p; const n = a.bewaard; await vooruit(W, 10 * MIN); uit.push(W.d.verzoeken.length + ' ' + W.wekkers.length + ' ' + (a.bewaard - n));
  await a.maak().start(); await vooruit(W, 10000); const voor = a.logNu().aangesloten; for (let k = 0; k < 12; k++) { a.m.stop(); const q = a.maak().start(); for (let i = 0; i < k; i++) await (k < 7 ? null : even()); a.doe([zet('map01', 'itm01', 'datum', '', '20' + (30 + k))]); await q; a.ronde(); await vooruit(W, 25 * UUR); a.ronde(); await vooruit(W, 2 * UUR); } a.m.stop(); uit.push('wekkers na uit ' + W.wekkers.filter((w) => !w.af).length); a.doe([zet('map01', 'itm01', 'prio', '', 'hoog')], true); a.ronde(); await a.maak().start(true); await vooruit(W, 45 * UUR); uit.push('eerst ' + voor); uit.push(zeg(a) + ' ' + a.logNu().aangesloten + ' gemist ' + a.logNu().gemist); return gelijk(uit.join('\n'), '0 0 0\n0 0 0\nwekkers na uit 0\neerst 0\ngelijk verschil  bedoeld  13 gemist false'); });
controle('twee vensters op één toestel (CC3): alleen het venster in beeld werkt; wissel je, dan gaat het andere verder met het logboek zoals het nu is, zonder verschillen', async () => {
  const W = wereld(), a = toestel(W, 'a'), uit = []; a.ronde(); await a.maak().start(); await vooruit(W, 10000); const b = toestel(W, 'a', {}, a); b.omgeving.nieuwId = a.omgeving.nieuwId; b.zichtbaar = false; b.ronde(); a.zichtbaar = false; a.m.verborgen(); b.zichtbaar = true; await b.maak().start(); await rust(); b.doe([zet('map01', 'itm01', 'prio', '', 'hoog')]); b.ronde(); await vooruit(W, 5 * MIN); uit.push('b ' + zeg(b) + ' ' + b.logNu().wijzigingen + ' gemist ' + b.logNu().gemist);
  b.zichtbaar = false; b.m.verborgen(); await rust(); a.zichtbaar = true; a.ronde(); await a.m.terug(); await rust(); a.doe([zet('map01', 'itm01', 'datum', '', '2027')]); a.ronde(); await vooruit(W, 5 * MIN); uit.push('a ' + a.logNu().wijzigingen + ' gemist ' + a.logNu().gemist); await vooruit(W, 45 * UUR); uit.push('a ' + zeg(a));
  const W2 = wereld(), c = toestel(W2, 'c'), d = toestel(W2, 'c', {}, c); d.omgeving.nieuwId = c.omgeving.nieuwId; c.zichtbaar = false; await c.maak().start(); d.ronde(); await d.maak().start(); await vooruit(W2, 2 * MIN); d.doe([zet('map01', 'itm01', 'prio', '', 'hoog')]); await rust(); d.m.verborgen(); await rust(); c.m.verborgen(); await rust(); uit.push('c begon niet, d wel: ' + JSON.parse(c.schijf.log).wijzigingen + ' ' + JSON.parse(c.schijf.log).begonnen);
  d.ronde(); d.zichtbaar = false; c.zichtbaar = true; c.ronde(); await c.m.terug(); await rust(); c.doe([zet('map01', 'itm01', 'datum', '', '2027')]); c.ronde(); await vooruit(W2, 30000); uit.push('c ' + c.logNu().wijzigingen + ' wachtend ' + c.logNu().nu.wachtend + ' ' + !!c.logNu().ritme); await vooruit(W2, 45 * UUR); uit.push('c ' + zeg(c)); return gelijk(uit.join('\n'), 'b gelijk verschil  bedoeld  1 gemist false\na 2 gemist false\na gelijk verschil  bedoeld \nc begon niet, d wel: 1 true\nc 2 wachtend 0 true\nc gelijk verschil  bedoeld '); });
controle('het verbruik en de grenzen van het logboek (CC7): per dag, van de app en van de meeloper, veertien dagen; de regel zegt bezig, gelijk of het aantal', async () => {
  const W = wereld(), a = toestel(W, 'a'), uit = []; a.ronde(); a.maak(); uit.push(JSON.stringify(a.m.stand())); const p = a.m.start(); await p; uit.push(a.m.stand().soort); a.m.tel('app', 10, 100); a.m.tel('app', 1, 2); a.m.tel('mee', 5, 0); uit.push(JSON.stringify(a.logNu().telling)); for (let i = 0; i < 20; i++) { W.d.nu += DAG; a.m.tel('mee', 1, 1); } uit.push(Object.keys(a.logNu().telling).length + ' ' + Object.keys(a.logNu().telling).sort()[0]);
  a.schijf.log = JSON.stringify(Object.assign(a.logNu(), { verschil: Array.from({ length: 200 }, () => ({ id: 'x' })), gevonden: 300, laatst: 5, begonnen: true, gemist: false })); a.m.stop(); await a.maak().start(); uit.push(JSON.stringify(a.m.stand()));
  const W3 = wereld(), b = toestel(W3, 'b'); b.ronde(); await b.maak().start(); await vooruit(W3, 10000); const l = b.logNu(); b.m.stop(); b.schijf.log = JSON.stringify(Object.assign(l, { verschil: Array.from({ length: 200 }, () => ({ id: 'x' })), gevonden: 300, gemist: false })); await b.maak().start(); b.doe([zet('map01', 'itm01', 'prio', '', 'hoog')], true); b.ronde(); await vooruit(W3, 45 * UUR); uit.push(b.logNu().verschil.length + ' ' + b.logNu().verschil[199].id + ' ' + JSON.stringify(b.m.stand()).replace(/\d{6,}/, 'T')); return gelijk(uit.join('\n'), '{"soort":"","aantal":0,"tijd":0}\nbezig\n{"2026-12-28":{"app":[2,11,102],"mee":[1,5,0]}}\n14 2027-01-04\n{"soort":"bezig","aantal":0,"tijd":0}\n200 itm01 {"soort":"verschil","aantal":301,"tijd":T}'); });

(async () => {
  let goed = 0, fout = 0;
  if (!controles.length) { fout++; console.log('FOUT  geen controle met die naam'); }
  for (const [naam, fn] of controles) {
    let r; try { r = await fn(); } catch (e) { r = 'fout: ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '); }
    if (r === true) { goed++; console.log('ok    ' + naam.slice(0, 110)); } else { fout++; console.log('FOUT  ' + naam + ' — ' + r); }
  }
  console.log((fout ? 'FOUT: ' : 'OK: ') + goed + ' goed, ' + fout + ' fout  (meeloper, ' + path.relative(path.join(__dirname, '..'), APP) + ', ZAAD=' + ZAAD + ')');
  process.exit(fout ? 1 : 0);
})();
