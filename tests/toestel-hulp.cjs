'use strict';
/* De hulp van bronnet-tests.cjs: de echte kern, toestelopslag (op fake-indexeddb), het echte verkeer en de bron uit doen.html, op de
   nagebootste OneDrive (nep-drive.cjs), met een klok die de test vooruit zet. */
const fs = require('fs'), path = require('path');
const { IDBFactory } = require('fake-indexeddb');
const APP = process.env.APP || path.join(__dirname, '..', 'doen.html'), html = require('../test-hulp.cjs').metOud(fs.readFileSync(APP, 'utf8')), ZAAD = +process.env.ZAAD || 20261228;
const stuk = (begin, eind, erbij) => { const a = html.indexOf(begin), b = html.indexOf(eind, a); if (a < 0 || b < 0) throw new Error('niet gevonden: ' + begin); return html.slice(a, b + (erbij ? eind.length : 0)); };
const CODE = stuk('/* == kern == */', '/* == einde kern == */') + stuk('/* == module Toestelopslag van de nieuwe sync ==', '/* == einde module Toestelopslag van de nieuwe sync == */', true) +
  stuk('/* == module OneDrive van de nieuwe sync ==', '/* == einde module OneDrive van de nieuwe sync == */', true) + stuk('/* == module Bron van de nieuwe sync ==', '/* == einde module Bron van de nieuwe sync == */', true);
/* Inpakken in de beurt zelf (de echte rekent ernaast, op een moment dat elke keer anders is). */
const zlib = require('zlib'), stroom = (pak) => class extends TransformStream { constructor() { const stukken = []; super({ transform(s) { stukken.push(Buffer.from(s)); }, flush(uit) { uit.enqueue(new Uint8Array(pak(Buffer.concat(stukken)))); } }); } };
/* nepFout.inpak: het inpakken gooit, zoals in een omgeving die het niet kan. */
const nepFout = { inpak: false };
const inpak = stroom((b) => { if (nepFout.inpak) throw new Error('inpakken kan niet'); return zlib.gzipSync(b); }), uitpak = stroom((b) => zlib.gunzipSync(b));
const laadMet = new Function('CompressionStream', 'DecompressionStream', 'indexedDB', 'BroadcastChannel', 'crypto', 'setTimeout', "'use strict';" + CODE + '; return { Synckern, Synctoestel, schilMaak, bronMaak, bronBackup, bronBackupLees, Terug, Overzet, leesBestand, FORMAAT, bouwAfvinken, actieVan };');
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
const wereldVan = ([c, ms]) => { const lees = (t) => { const g = K0.leesBestand(t); if (!g.ok) throw new Error('bestand: ' + g.reden); return g.model; }; return { centraal: lees(c), mappen: new Map(ms.map(([b, t]) => [b, lees(t)])) }; };
/* De wereld van een test: één OneDrive, een klok en de wekkers daarvan. */
function wereld(z) { const d = drive(); return { d, lot: lotVan(), wekkers: [], z: z || 1 }; }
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
    if (W.d.verzoeken.length !== voor) await rust();
  }
  W.d.nu = tot; await rust();
}
/* De vensters van één toestel horen elkaar. */
const kanaalVan = (schijf) => class { constructor(naam) { this.naam = naam; this.oren = []; schijf.kanalen.add(this); } addEventListener(s, f) { this.oren.push(f); } close() { schijf.kanalen.delete(this); }
  postMessage(data) { for (const k of schijf.kanalen) if (k !== this && k.naam === this.naam) setImmediate(() => { if (k.onmessage) k.onmessage({ data }); k.oren.forEach((f) => f({ data })); }); } };
/* Een toestel: een eigen opslag, en een lading van de app. */
function toestel(W, naam, meer, deel) {
  const fabriek = deel ? deel.fabriek : new IDBFactory(), schijf = deel ? deel.schijf : { kanalen: new Set() }, x = { fabriek, schijf, naam, p: 0, n: 0, wekker: wekkerVan(W) };
  let nr = 0;
  const K = laad({ open: (a, b) => fabriek.open(a, b), deleteDatabase: (a) => fabriek.deleteDatabase(a) }, kanaalVan(schijf), { randomUUID: () => naam + '-' + (++nr), subtle: { digest }, getRandomValues: W.lot }, (f, ms) => (ms ? x.wekker(f, ms) : setImmediate(f))); x.K = K;
  x.omgeving = Object.assign({ schil: K.schilMaak('doen-sync-proef'), haal: telt(W.d.haal), download: telt(W.d.download), nu: () => W.d.nu, loop: () => W.d.nu, wekker: x.wekker,
    profiel: () => (naam + 'aaaaaaaa').slice(0, 7) + (++x.p % 9), nieuwId: () => naam + 'n' + (1000 + ++x.n), tijdstip: () => new Date(W.d.nu).toISOString().slice(0, 16) }, meer);
  return x;
}
const zet = (b, id, veld, oud, nieuw) => ({ actie: 'zet', soort: 'item', b, id, veld, oud, nieuw });
const nieuwH = (b, id, velden) => ({ actie: 'nieuw', soort: 'item', b, id, velden });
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
module.exports = { nepFout, controle, gelijk, klaar, wereld, toestel, vooruit, rust, even, zet, nieuwH, wereldVan, K0, MIN, UUR, DAG, ZAAD };
