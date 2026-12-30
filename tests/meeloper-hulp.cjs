'use strict';
/* De hulp van meeloper-tests.cjs, bronnet-tests.cjs en samen-tests.cjs: de echte kern, toestelopslag (op fake-indexeddb), het echte verkeer en de meeloper uit
   doen.html, op de nagebootste OneDrive (nep-drive.cjs), met een klok die de test vooruit zet. De gewone sync van de app is hier eenvoudig
   nagebootst (ronde): eigen wijzigingen naar de server met de echte oude kern, en de rest ophalen. */
const fs = require('fs'), path = require('path');
const { IDBFactory } = require('fake-indexeddb');
const APP = process.env.APP || path.join(__dirname, '..', 'doen.html'), html = fs.readFileSync(APP, 'utf8'), ZAAD = +process.env.ZAAD || 20261228;
const stuk = (begin, eind, erbij) => { const a = html.indexOf(begin), b = html.indexOf(eind, a); if (a < 0 || b < 0) throw new Error('niet gevonden: ' + begin); return html.slice(a, b + (erbij ? eind.length : 0)); };
const CODE = stuk('/* == kern == */', '/* == einde kern == */') + stuk('/* == module Toestelopslag van de nieuwe sync ==', '/* == einde module Toestelopslag van de nieuwe sync == */', true) +
  stuk('/* == module OneDrive van de nieuwe sync ==', '/* == einde module OneDrive van de nieuwe sync == */', true) + stuk('/* == module Bron van de nieuwe sync ==', '/* == einde module Bron van de nieuwe sync == */', true) + stuk('/* == module Meelopen ==', '/* -- de aansluiting op de app -- */');
/* Inpakken in de beurt zelf (de echte rekent ernaast, op een moment dat elke keer anders is). */
const zlib = require('zlib'), stroom = (pak) => class extends TransformStream { constructor() { const stukken = []; super({ transform(s) { stukken.push(Buffer.from(s)); }, flush(uit) { uit.enqueue(new Uint8Array(pak(Buffer.concat(stukken)))); } }); } };
/* nepFout.inpak: het inpakken gooit, zoals in een omgeving die het niet kan. */
const nepFout = { inpak: false };
const inpak = stroom((b) => { if (nepFout.inpak) throw new Error('inpakken kan niet'); return zlib.gzipSync(b); }), uitpak = stroom((b) => zlib.gunzipSync(b));
const laadMet = new Function('CompressionStream', 'DecompressionStream', 'indexedDB', 'BroadcastChannel', 'crypto', 'setTimeout', "'use strict';" + CODE + '; return { Synckern, Synctoestel, schilMaak, bronMaak, bronBackup, bronBackupLees, meeloperMaak, Terug, Overzet, leesBestand, schrijfBestand, FORMAAT, pasAllesToe, SCHEMA, bouwAfvinken, bouwTerugGedaan, actieVan, recordNaarJson, opruimen, archiefId, archiefVelden };');
const laad = (...a) => laadMet(inpak, uitpak, ...a);
const drive = () => require('./nep-drive.cjs')(Date.UTC(2026, 11, 28, 9, 0), 'proef');
const controles = [];
function controle(naam, fn) { if (!process.env.ALLEEN || naam.indexOf(process.env.ALLEEN) !== -1) controles.push([naam, fn]); }
function gelijk(a, b) { return a === b ? true : 'verwacht ' + JSON.stringify(b) + ', kreeg ' + JSON.stringify(a); }
const MIN = 60000, UUR = 3600000, DAG = 86400000;
const even = () => new Promise((r) => setImmediate(r));
/* Wachten tot er echt niets meer loopt: geen verzoek, geen hash (die rekent buiten de klok van de test) en een poos stil. */
const bezig = { n: 0 }, telt = (f) => (...a) => { bezig.n++; const p = f(...a); p.then(() => { bezig.n--; }, () => { bezig.n--; }); return p; };
/* De hash in de beurt zelf en geen echt toeval: dan is een reeks precies te herhalen. */
const digest = async (soort, bytes) => { const h = require('crypto').createHash('sha256').update(Buffer.from(bytes.buffer || bytes, bytes.byteOffset || 0, bytes.byteLength)).digest(); return h.buffer.slice(h.byteOffset, h.byteOffset + h.length); };
const lotVan = () => { let loot = 1; return (u) => { for (let i = 0; i < u.length; i++) { loot = (Math.imul(loot, 1103515245) + 12345) >>> 0; u[i] = loot >>> 16; } return u; }; };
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
function wereld(z) { const d = drive(); return { d, lot: lotVan(), server: wereldVan(begin()), wekkers: [], toestellen: [], z: z || 1 }; }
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
  const K = laad({ open: (a, b) => fabriek.open(a, b), deleteDatabase: (a) => fabriek.deleteDatabase(a) }, kanaalVan(schijf), { randomUUID: () => naam + '-' + (++nr), subtle: { digest }, getRandomValues: W.lot }, (f, ms) => (ms ? x.wekker(f, ms) : setImmediate(f))); x.K = K;
  /* Een ronde van de gewone sync, van alle mappen. */
  x.ronde = () => { doeOud(W.server, x.wacht); x.wacht = []; x.w = wereldVan(tekstVan(W.server)); x.rondes++; if (x.m) x.m.naRonde(); };
  x.omgeving = Object.assign({ schil: K.schilMaak('doen-sync-proef'), haal: telt(W.d.haal), download: telt(W.d.download), nu: () => W.d.nu, loop: () => W.d.nu, wekker: x.wekker, zichtbaar: () => x.zichtbaar, online: () => x.online, mobiel: () => false,
    profiel: () => (naam + 'aaaaaaaa').slice(0, 7) + (++x.p % 9), nieuwId: () => naam + 'n' + (1000 + ++x.n), tijdstip: () => new Date(W.d.nu).toISOString().slice(0, 16), dag: () => new Date(W.d.nu).toISOString().slice(0, 10),
    live: () => ({ centraal: x.w.centraal, mappen: { get: (b) => x.w.mappen.get(b) } }), vers: telt(async () => { if (x.wacht.length) return null; x.ronde(); await even(); return wereldVan(tekstVan(x.w)); }), rustig: () => !x.wacht.length,
    lees: async () => (schijf.log ? JSON.parse(schijf.log) : undefined), bewaar: async (l) => { x.bewaard++; schijf.log = JSON.stringify(l); }, uit: (w) => x.uit.push(w), meld: () => {} }, meer);
  x.maak = () => { x.m = K.meeloperMaak(x.omgeving); return x.m; };
  /* Een wijziging in de app, zoals handelen: eerst de meeloper, dan de app; stil: de meeloper hoort het niet. */
  /* Net als handelen: elke handeling krijgt de naam van zijn record mee, een tijd en een kenmerk. */
  const zoals = (h) => { const m = h.b ? x.w.mappen.get(h.b) : x.w.centraal, deel = m && { item: m.items, lijst: m.lijsten, map: m.mappen, archief: m.archief }[h.soort], r = deel && deel.get(h.id); return Object.assign({ fv: K0.FORMAAT }, r ? { wat: r.naam } : {}, h); };
  x.doe = (hs0, stil) => { const hs = hs0.map(zoals); if (!stil && x.m) x.m.wijziging(hs); doeOud(x.w, hs); x.wacht = x.wacht.concat(hs); };
  x.logNu = () => JSON.parse(x.m.kopie());
  x.afvink = (b, id, kid) => { const m = b ? x.w.mappen.get(b) : x.w.centraal, r = m.items.get(id), t = x.omgeving.tijdstip(); return K0.bouwAfvinken(K0.actieVan(r, m), r, t, t.slice(0, 10), '', kid || '', false).map((h) => Object.assign({ b }, h)); };
  W.toestellen.push(x);
  return x;
}
const zet = (b, id, veld, oud, nieuw) => ({ actie: 'zet', soort: 'item', b, id, veld, oud, nieuw });
const nieuwH = (b, id, velden) => ({ actie: 'nieuw', soort: 'item', b, id, velden });
const zeg = (x) => { const s = x.m.stand(), l = x.logNu(); return s.soort + (s.aantal ? s.aantal : '') + ' verschil ' + l.verschil.map((d) => d.soort + '/' + d.id + '/' + d.veld).join() + ' bedoeld ' + JSON.stringify(l.bedoeld).replace(/["{}]/g, '') + (l.fouten.length ? ' FOUTEN ' + l.fouten.map((f) => f.waar + ' ' + f.tekst).join() : '') + (Object.keys(l.niet).length ? ' NIET ' + JSON.stringify(l.niet) : ''); };
const puts = (W) => W.d.verzoeken.splice(0).filter((p) => p.startsWith('PUT')).length;
/* Alle controles draaien; exitcode 1 bij een fout. */
const klaar = async (wat) => {
  let goed = 0, fout = 0;
  if (!controles.length) { fout++; console.log('FOUT  geen controle met die naam'); }
  for (const [naam, fn] of controles) {
    let r; try { r = await fn(); } catch (e) { r = 'fout: ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '); }
    if (r === true) { goed++; console.log('ok    ' + naam.slice(0, 110)); } else { fout++; console.log('FOUT  ' + naam + ' — ' + r); }
  }
  console.log((fout ? 'FOUT: ' : 'OK: ') + goed + ' goed, ' + fout + ' fout  (' + wat + ', ' + path.relative(path.join(__dirname, '..', '..'), APP) + ', ZAAD=' + ZAAD + ')');
  process.exit(fout ? 1 : 0);
};
module.exports = { nepFout, controle, gelijk, klaar, wereld, toestel, vooruit, rust, even, zet, nieuwH, doeOud, wereldVan, tekstVan, zeg, K0, MIN, UUR, DAG, ZAAD };
