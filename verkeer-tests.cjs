'use strict';
/* Tests voor de module OneDrive van de nieuwe sync (Syncverkeer; regeltabel AT). Draaien:
     NODE_PATH=<map met fake-indexeddb> node verkeer-tests.cjs
   Omgeving: APP (een andere doen.html), ALLEEN (een deel van de naam), ZAAD (de wilde probeer), ZONDER_REF=1 (niet
   vergelijken met tests/verkeer-referentie.cjs), MUTATIE=1 (alleen de eigen module; voor de mutatiesync).
   Een nagebootste OneDrive op het niveau van de verzoeken (lijst met pagina's, inhoud, kenmerken; elke regel kan
   een verzoek laten mislukken) en de echte toestelopslag met fake-indexeddb (alleen testgereedschap). Versturen
   is stap 5b-2: een toestel zet hier zijn bestand en zijn wijzer rechtstreeks in de nagebootste OneDrive.
   Elke controle rekent zijn uitkomst uit met de module uit doen.html en, tenzij ZONDER_REF, ook met de
   onafhankelijke referentie; beide moeten de verwachte uitkomst geven. */
const fs = require('fs'), path = require('path');
const { IDBFactory } = require('fake-indexeddb');

const APP = process.env.APP || path.join(__dirname, 'doen.html');
const html = fs.readFileSync(APP, 'utf8');
const stuk = (begin, eind) => { const a = html.indexOf(begin), b = html.indexOf(eind, a); if (a < 0 || b < 0) throw new Error('niet gevonden: ' + begin); return html.slice(a, b + eind.length); };
const CODE = stuk('/* == blok Synckern ==', '/* == einde Synckern == */') + stuk('/* == blok Synctoestel ==', '/* == einde Synctoestel == */') +
  stuk('/* == module Toestelopslag van de nieuwe sync ==', '/* == einde module Toestelopslag van de nieuwe sync == */') +
  stuk('/* == module OneDrive van de nieuwe sync ==', '/* == einde module OneDrive van de nieuwe sync == */');
const laad = new Function('indexedDB', 'BroadcastChannel', 'crypto', 'setTimeout', "'use strict';" + CODE + '; return { Synckern, Synctoestel, Syncschil, Syncverkeer, schilMaak: typeof schilMaak === \'function\' ? schilMaak : null };');
const ZONDER_REF = process.env.ZONDER_REF === '1' || process.env.MUTATIE === '1';
const REF = ZONDER_REF ? null : require('./tests/verkeer-referentie.cjs');

const controles = [];
/* Hoe vaak een module in deze reeks een bestand op naam schreef zonder alleen-als-het-er-niet-is (AZ6: nooit). */
let OP_NAAM = 0;
/* fn(V) rekent de uitkomst uit met de module V (de eigen of de referentie). */
/* alleenEigen: de referentie kent dit niet (het begin, CA); de controle rekent zijn uitkomst zelf na. */
function controle(naam, fn, verwacht, alleenEigen) { if (!process.env.ALLEEN || naam.indexOf(process.env.ALLEEN) !== -1) controles.push([naam, fn, verwacht, alleenEigen === true]); }
const P1 = 'aaaaaaa1', P2 = 'bbbbbbb2', P3 = 'ccccccc3', P4 = 'ddddddd4', KT = 1767312000000;
const NUMMER = /^\/me\/drive\/items\/([^/?]+)\/content$/;
const BASIS = '/me/drive/special/approot:/gegevens/1/', SELECT = '?$select=createdDateTime,size,@microsoft.graph.downloadUrl', MAAK = ':/content?@microsoft.graph.conflictBehavior=fail';
const even = () => new Promise((r) => setImmediate(r));
const rust = async () => { for (let i = 0; i < 40; i++) await even(); };
const tekstBytes = (t) => new TextEncoder().encode(t);

/* De nagebootste OneDrive. d.regels: functies (pad) => antwoord, 'gooi' of niets; de eerste die iets geeft telt. */
function drive() {
  const d = { bestanden: new Map(), verzoeken: [], regels: [], vlucht: 0, top: 0, pagina: 200, teller: 0, nu: KT, eindeloos: false, link: 'zonder', nummers: new Map(), opNummer: [], opNaam: 0, wekkers: [], adressen: [], groottes: [], koppen: [], zonderEtag: false, keep: [] };
  const antwoord = (status, lijf, kop) => ({ status, ok: status >= 200 && status < 300, json: async () => { if (lijf === undefined) throw new Error('geen json'); return JSON.parse(JSON.stringify(lijf)); },
    arrayBuffer: async () => { const b = lijf instanceof Uint8Array ? lijf : tekstBytes(JSON.stringify(lijf)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); },
    headers: { get: (n) => (kop && Object.prototype.hasOwnProperty.call(kop, n) ? kop[n] : null) } });
  d.antwoord = antwoord;
  /* Nieuwe ids op een rij, zodat een test ze kan voorspellen. */
  d.ids = 0; d.profiel = () => 'nieuw' + String(++d.ids).padStart(3, '0');
  /* Elk bestand heeft een vast nummer (id): overschrijven houdt het, weggooien en opnieuw maken geeft een nieuw. */
  d.zet = (pad, inhoud, gemaakt) => { const e = 'e' + (++d.teller), was = d.bestanden.get(pad), id = was ? was.id : 'N' + d.teller; d.nummers.set(id, pad); d.bestanden.set(pad, { id, bytes: typeof inhoud === 'string' ? tekstBytes(inhoud) : inhoud, etag: e, gemaakt: gemaakt === undefined ? d.nu : gemaakt }); return e; };
  const lijst = (vanaf, map) => {
    const voor = (map || 'wijzer') + '/', alle = Array.from(d.bestanden.keys()).filter((p) => p.startsWith(voor)).sort();
    if (!alle.length && !d.eindeloos) return antwoord(404, { error: {} });
    const datum = (p) => { const g = d.bestanden.get(p).gemaakt; return typeof g === 'number' ? new Date(g).toISOString() : g; };
    const deel = alle.slice(vanaf, vanaf + d.pagina), j = { value: deel.map((p) => (map === 'basis/kop' ? { name: p.slice(voor.length), createdDateTime: datum(p) } : map ? { name: p.slice(voor.length) } : Object.assign({ name: p.slice(7), eTag: d.bestanden.get(p).etag }, d.zonderId ? {} : { id: d.bestanden.get(p).id }))).concat(map && d.vreemd ? d.vreemd : []) };
    if (vanaf + d.pagina < alle.length || d.eindeloos) j['@odata.nextLink'] = 'https://volgende/' + (map ? map + '|' : '') + (vanaf + d.pagina);
    return antwoord(200, j);
  };
  const echt = (pad) => {
    if (pad.startsWith('https://volgende/')) { const r = pad.slice(17).split('|'); return r.length > 1 ? lijst(+r[1], r[0]) : lijst(+r[0]); }
    if (!pad.startsWith(BASIS)) return antwoord(400, {});
    const rest = pad.slice(BASIS.length);
    if (rest.startsWith('wijzer:/children')) return lijst(0);
    if (rest.startsWith('log/') && rest.endsWith(':/children?$select=name&$top=200')) return lijst(0, rest.slice(0, rest.indexOf(':/children')));
    /* De lijst van de koppen met de datum van aanmaken (probeer 2D). */
    if (rest === 'basis/kop:/children?$select=name,createdDateTime&$top=200') return lijst(0, 'basis/kop');
    if (rest.endsWith(':/content')) { const b = d.bestanden.get(rest.slice(0, -9)); return b ? antwoord(200, b.bytes) : antwoord(404, {}); }
    if (rest.startsWith('wijzer/') && rest.endsWith('?$select=id,eTag')) { const b = d.bestanden.get(rest.slice(0, -16)); return b ? antwoord(200, Object.assign({ eTag: b.etag }, d.zonderId ? {} : { id: b.id })) : antwoord(404, {}); }
    /* De kenmerken van een logbestand, zoals de echte OneDrive: het downloadadres komt alleen mee zonder $select (d.link 'zonder'); bij 'nooit' komt het nooit; 'altijd' is een OneDrive die het ook met $select geeft. */
    const met = rest.endsWith(SELECT), naam = met ? rest.slice(0, -SELECT.length) : rest;
    /* Kijken of een bestand van de basis er staat (probeer 2C: 200 met alleen het nummer, of 404). */
    if (rest.startsWith('basis/') && rest.endsWith('?$select=id')) { const b = d.bestanden.get(rest.slice(0, -11)); return b ? antwoord(200, { id: b.id }) : antwoord(404, {}); }
    if ((naam.startsWith('log/') && naam.endsWith('.json')) || naam.startsWith('basis/')) { const b = d.bestanden.get(naam); if (!b) return antwoord(404, {});
      const j = { createdDateTime: typeof b.gemaakt === 'number' ? new Date(b.gemaakt).toISOString() : b.gemaakt, size: b.bytes.length };
      if (d.link === 'altijd' || (d.link === 'zonder' && !met)) j['@microsoft.graph.downloadUrl'] = 'https://download/' + naam;
      return antwoord(200, j); }
    return antwoord(400, {});
  };
  /* Schrijven, zoals de echte OneDrive (onedrive-sync2.md): op naam met alleen-als-het-er-niet-is (409 als het er staat); op naam met If-Match (412 bij
     een andere eTag, maar een bestand dat er niet is wordt gewoon aangemaakt: 201); op nummer (404 als het bestand weg is, 412 bij een andere eTag). */
  const item = (naam) => { const b = d.bestanden.get(naam); return Object.assign({ eTag: b.etag, size: b.bytes.length }, d.zonderId ? {} : { id: b.id }, d.tijdweg ? {} : { lastModifiedDateTime: new Date(d.nu).toISOString() }); };
  const schrijf = (pad, init) => {
    const als = init.headers && init.headers['If-Match'], nr = NUMMER.exec(pad);
    d.koppen.push(Object.keys(init.headers || {}).sort().join('+') + '=' + (init.headers || {})['Content-Type']);
    if (nr) { const naam = d.nummers.get(decodeURIComponent(nr[1])), staat = naam && d.bestanden.get(naam);
      if (!staat || staat.id !== decodeURIComponent(nr[1])) return antwoord(404, {});
      if (als !== undefined && staat.etag !== als) return antwoord(412, {});
      d.zet(naam, init.body); return antwoord(200, d.zonderEtag ? { lastModifiedDateTime: new Date(d.nu).toISOString() } : item(naam)); }
    const rest = pad.slice(BASIS.length), nieuw = rest.endsWith(MAAK), naam = (nieuw ? rest.slice(0, -MAAK.length) : rest).replace(/:\/content$/, ''), staat = d.bestanden.get(naam);
    if (nieuw && staat) return antwoord(409, {});
    if (!nieuw) { d.opNaam++; OP_NAAM++; }
    if (!nieuw && staat && als !== undefined && staat.etag !== als) return antwoord(412, {});
    d.zet(naam, init.body); return antwoord(nieuw || !staat ? 201 : 200, d.zonderEtag ? { lastModifiedDateTime: new Date(d.nu).toISOString() } : item(naam));
  };
  /* Voor een regel die het echte antwoord wil aanpassen: het vraagteken dat de regels zien (zie doe) hoort niet bij het pad. */
  d.echt = (pad) => echt(pad.replace(/\?$/, ''));
  /* Eén verzoek, aan Graph of aan een downloadadres; de regels zien het pad (bij een download: het pad met ':/download'). */
  const doe = async (pad, echtAntwoord, put) => {
    /* Een verzoek op nummer staat in de boekhouding onder de naam van dat bestand (ook als het weg is); d.opNummer zegt dat het op nummer ging. */
    const nr = put && NUMMER.exec(pad), naamVanNr = nr && (d.nummers.get(decodeURIComponent(nr[1])) || 'nummer/' + nr[1]);
    if (nr) d.opNummer.push(naamVanNr);
    const merk = (put ? 'PUT ' : '') + (nr ? BASIS + naamVanNr + ':/content' : pad);
    d.verzoeken.push(merk.replace(BASIS, '')); d.vlucht++; d.top = Math.max(d.top, d.vlucht);
    try {
      await even();
      /* 'verloren': het verzoek komt aan en wordt uitgevoerd, maar het antwoord raakt zoek. */
      /* De regels zien een verzoek om de kenmerken van een logbestand met een vraagteken erachter, zodat ze het van de inhoud kunnen onderscheiden. */
      const voorRegel = !put && /log\/[^:?]*\.json$/.test(merk) ? merk + '?' : merk;
      for (const r of d.regels) { const u = await r(voorRegel); if (u === 'gooi') throw new Error('geen netwerk'); if (u === 'verloren') { echtAntwoord(); throw new Error('antwoord zoek'); } if (u === 'nooit') return new Promise(() => {}); if (u) return u; }
      return echtAntwoord();
    } finally { d.vlucht--; }
  };
  d.download = (adres, grootte) => { d.adressen.push(adres); d.groottes.push(grootte); const naam = adres.replace('https://download/', ''), b = d.bestanden.get(naam);
    return doe(BASIS + naam + ':/download', () => (b ? antwoord(200, b.bytes) : antwoord(404, {}))); };
  d.wekker = (f, ms) => { const w = { f, ms, af: false }; d.wekkers.push(w); return () => { w.af = true; }; };
  d.haal = (pad, init) => { d.methodes = (d.methodes || new Set()).add(init && init.method + ' ' + init.cache + ' ' + Object.keys(init).length); if (init && init.method === 'PUT') d.keep.push(init.keepalive === true ? 'K' : init.keepalive === undefined ? '-' : '?'); const put = init && init.method === 'PUT';
    /* Weghalen (probeer 2D): 204, en 404 als het er niet staat; in de boekhouding met DELETE ervoor. Alleen een logbestand mag: iets anders is een fout van de test. */
    if (init && init.method === 'DELETE') { const naam = pad.slice(BASIS.length); d.weggehaald = (d.weggehaald || []).concat([naam]);
      return doe('DELETE ' + pad, () => { if (!/^log\/[a-z0-9]{8}\/\d+\.json$/.test(naam)) throw new Error('DELETE buiten de logbestanden: ' + naam); return d.bestanden.delete(naam) ? antwoord(204) : antwoord(404, {}); }); }
    return doe(pad, () => (put ? schrijf(pad, init) : echt(pad)), put); };
  /* Tel de verzoeken sinds de vorige keer, per soort. */
  d.geteld = () => { const v = d.verzoeken.splice(0), n = (f) => v.filter(f).length;
    const put = n((p) => p.startsWith('PUT ')), meer = put || n((p) => p.endsWith('?$select=id,eTag')) ? ' S' + n((p) => p.startsWith('PUT log/')) + ' T' + n((p) => p.startsWith('PUT wijzer/')) + ' M' + n((p) => p.endsWith('?$select=id,eTag')) : '';
    return 'L' + n((p) => p.startsWith('wijzer:/children') || p.startsWith('https://')) + ' W' + n((p) => p.startsWith('wijzer/') && p.endsWith(':/content')) + meer + ' K' + n((p) => p.startsWith('log/') && (p.endsWith(SELECT) || p.endsWith('.json'))) + ' I' + n((p) => p.startsWith('log/') && (p.endsWith(':/content') || p.endsWith(':/download'))) +
      (n((p) => p.startsWith('log') && p.indexOf('children') !== -1) ? ' LOGMAP GELIJST' : ''); };
  return d;
}
/* Eén toestel: een eigen opslag, één venster dat de baas is, en de module V op de nagebootste OneDrive. */
async function toestel(d, V, profiel, naam, metKanaal) {
  const fabriek = new IDBFactory(), kanalen = new Set(), namen = [];
  /* Zonder kanaal merkt een venster pas bij het schrijven dat het is overgenomen; met kanaal krijgt het een seintje. */
  class Kanaal { constructor(kanaalNaam) { namen.push(kanaalNaam); kanalen.add(this); this.onmessage = null; } close() { kanalen.delete(this); }
    postMessage(data) { if (metKanaal) for (const k of kanalen) if (k !== this) setImmediate(() => { if (k.onmessage && kanalen.has(k)) k.onmessage({ data }); }); } }
  let nr = 0;
  const m = laad({ open: (n, v) => fabriek.open(n, v) }, Kanaal, { randomUUID: () => naam + '-' + (++nr), subtle: crypto.subtle }, setTimeout);
  const x = { m, d, profiel, namen, ST: m.Synctoestel, SK: m.Synckern, opdrachten: 0, meldingen: [], plannen: [], binnen: [], afwijking: 0, loopExtra: 0, antwoorden: [] };
  /* Wat de module aan het toestel geeft, wordt bijgehouden: de lijst en de wijzers bij elk plan, en de aantallen bij elk toepassen. */
  const bespied = Object.assign({}, m.Synctoestel, { toestelOphaalPlan: (t, lijst, wijzers) => { x.plannen.push(JSON.stringify(lijst) + '/' + wijzers.length); return m.Synctoestel.toestelOphaalPlan(t, lijst, wijzers); },
    toestelOpgehaald: (t, binnen) => { x.binnen.push(binnen.wijzers.length + ':' + binnen.bestanden.length); return m.Synctoestel.toestelOpgehaald(t, binnen); },
    toestelVerstuurd: (t, a) => { x.antwoorden.push(a.soort.slice(0, 1) + ':' + a.uitkomst + (a.tijdOneDrive === undefined ? '' : '+' + (a.tijdOneDrive - a.klok)) + (a.profiel === profiel ? '' : ' PROFIEL ' + a.profiel) + ('traag' in a || 'wijzerWeg' in a ? ' TEVEEL' : '')); return m.Synctoestel.toestelVerstuurd(t, a); } });
  x.bespied = bespied;
  x.open = async () => { x.v = m.Syncschil.schilVenster({ profiel, meld: (w) => x.meldingen.push(w), straks: () => {} }); await x.v.naarVoren();
    const doe = x.v.doe; x.venster = Object.assign({}, x.v, { doe: (f) => { x.opdrachten++; return doe(f); } });
    x.verkeer = V.verkeerMaak({ haal: d.haal, download: d.download, wekker: d.wekker, venster: x.venster, nu: () => d.nu + x.afwijking, loop: () => d.nu + x.loopExtra, toestel: bespied, profiel: () => d.profiel(), kern: m.Synckern }); };
  await x.open();
  x.t = () => x.v.staat().toestel;
  x.tik = async (hs) => { d.nu += 1000; x.v.doe((t) => x.ST.toestelTik(t, { handelingen: hs, klok: d.nu + x.afwijking })); await x.v.bewaard(); };
  x.verstuur = async () => { const u = await x.verkeer.verstuurRonde(); return u.uitkomst + (u.reden ? '(' + u.reden + ')' : ''); };
  /* Versturen zonder de module (stap 5b-2): het plan volgen en rechtstreeks in de nagebootste OneDrive schrijven. */
  x.stuur = async (keuze) => {
    for (let i = 0; i < 12; i++) {
      const plan = x.ST.toestelVerstuurPlan(x.t(), { klok: d.nu, vers: true });
      if (plan.stap === 'niets') return;
      if (plan.stap === 'samenstel') { await x.v.stelSamen(plan.tijdOneDrive); continue; }
      if (plan.stap === 'bestand') { const vorm = await m.Syncverkeer.verkeerVorm(plan.tekst); d.zet('log/' + profiel + '/' + plan.nr + '.json', keuze && keuze.kapot === plan.nr ? vorm.slice(0, vorm.length - 3) : vorm);
        x.v.doe((t) => x.ST.toestelVerstuurd(t, { soort: 'bestand', nr: plan.nr, uitkomst: 'gemaakt', profiel })); await x.v.bewaard(); if (keuze && keuze.zonderWijzer) return; continue; }
      if (plan.stap === 'teller') { const etag = d.zet('wijzer/' + profiel + '.json', plan.tekst);
        x.v.doe((t) => x.ST.toestelVerstuurd(t, { soort: 'teller', uitkomst: 'gezet', nr: plan.nr, etag, profiel, tekst: plan.tekst })); await x.v.bewaard(); continue; }
      throw new Error('onverwachte stap ' + plan.stap);
    }
  };
  x.zicht = () => { const b = x.ST.toestelBeeld(x.t()); return Array.from(x.SK.momentopname(b.stand, b.laag).keys()).sort().map((id) => { const r = x.SK.recordVan(b.stand, b.laag, id);
    return id + '{' + x.SK.veldNamen(r).map((n) => n + '=' + x.SK.veldWaarde(r, n)).join(',') + '}'; }).join(' '); };
  x.aantal = () => x.ids().split(',').filter((i) => i).length;
  x.ids = () => { const b = x.ST.toestelBeeld(x.t()); return Array.from(x.SK.momentopname(b.stand, b.laag).keys()).sort().join(); };
  x.ronde = async () => { const u = await x.verkeer.ophaalRonde(); return u.uitkomst + (u.reden ? '(' + u.reden + ')' : '') + (u.gemeld.length ? '[' + u.gemeld.map((g) => g.profiel.slice(0, 1) + g.nr + g.reden).join() + ']' : ''); };
  return x;
}
const nieuw = (id) => ({ a: 'nieuw', id, s: 'item', v: { naam: 'Actie ' + id, lijst: 'lsa' } });
/* a maakt `aantal` bestanden, elk met één nieuw item. */
async function vul(a, aantal, letter, keuze) { for (let n = 0; n < aantal; n++) { await a.tik([nieuw(letter + String(n).padStart(3, '0'))]); await a.stuur(keuze); } }
const status = (d, code, kop) => () => d.antwoord(code, {}, kop);

controle('de vorm op OneDrive (AT1): de tekst, een regeleinde en de sha256; een klein bestand blijft leesbare tekst, een groot wordt ingepakt; ontleden geeft het bestand terug en rekent de hash na; een gewijzigd teken, een ontbrekende hash, een afgekapt of nietTeLezen bestand klopt niet maar is er wel', async (V) => {
  const klein = JSON.stringify({ f: 1, hs: ['a'] }), groot = JSON.stringify({ f: 1, hs: Array.from({ length: 600 }, (x, i) => 'handeling ' + i) });
  const vk = await V.verkeerVorm(klein), vg = await V.verkeerVorm(groot), tk = new TextDecoder().decode(vk), uit = [];
  uit.push(tk.slice(0, klein.length) === klein, tk[klein.length] === '\n', /^[0-9a-f]{64}$/.test(tk.slice(klein.length + 1)), tk.slice(klein.length + 1) === require('crypto').createHash('sha256').update(klein).digest('hex'));
  uit.push(vg[0] === 0x1f && vg[1] === 0x8b, vg.length < groot.length, vk.length === klein.length + 65);
  const grens = 'x'.repeat(4096 - 65 - 2), opGrens = await V.verkeerVorm(JSON.stringify(grens)), erOver = await V.verkeerVorm(JSON.stringify(grens + 'x')); uit.push(opGrens[0] !== 0x1f, erOver[0] === 0x1f);
  const lees = async (b) => { const u = await V.verkeerOntleed(b instanceof Uint8Array ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b); return JSON.stringify(u.bestand).slice(0, 24) + ':' + u.hashKlopt; };
  uit.push(await lees(vk), (await V.verkeerOntleed(vg.buffer)).hashKlopt, JSON.stringify((await V.verkeerOntleed(vg.buffer)).bestand) === groot);
  const fout = vk.slice(); fout[3] ^= 1; uit.push(await lees(fout), await lees(tekstBytes(klein)), await lees(tekstBytes('geen json\n' + require('crypto').createHash('sha256').update('geen json').digest('hex'))));
  uit.push(await lees(vg.slice(0, vg.length - 9)), await lees(new Uint8Array([0x1f, 0x8b, 1, 2, 3])), await lees(new Uint8Array(0)), await lees(tekstBytes('null\n' + require('crypto').createHash('sha256').update('null').digest('hex'))), await lees(new Uint8Array([0x1f])));
  const sha = (t) => require('crypto').createHash('sha256').update(t).digest('hex'), metRegels = '{\n"f": 1\n}', vreemd = '\u001fgeen gzip';
  uit.push(await lees(tekstBytes(metRegels + '\n' + sha(metRegels))), await lees(tekstBytes(vreemd + '\n' + sha(vreemd))), await lees(await V.verkeerVorm(metRegels)));
  return uit.join(' ');
}, 'true true true true true true true true true {"f":1,"hs":["a"]}:true true true "{\\"f#:1,\\"hs\\":[\\"a\\"]}:false {"f":1,"hs":["a"]}:false "geen json":true "":false "":false "":false "":true "\\u001f":false {"f":1}:true "\\u001fgeen gzip":true {"f":1}:true');

controle('een ronde (AT2, AR12): het ene toestel schrijft, het andere haalt op en toont hetzelfde; een ronde met nieuws van één profiel is vier verzoeken (lijst, wijzer, kenmerken, inhoud); een ronde zonder nieuws is precies één verzoek en schrijft niets; er wordt nooit een logmap gelijst; alle verzoeken zijn GET; een lege OneDrive (de map bestaat nog niet) is een lege lijst', async (V) => {
  const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'), uit = [];
  uit.push(await b.ronde() + ' ' + d.geteld() + ' ' + b.opdrachten);
  await a.tik([nieuw('aaa')]); await a.stuur(); uit.push(await b.ronde() + ' ' + d.geteld() + ' ' + b.opdrachten + ' ' + (b.zicht() === a.zicht()) + ' ' + b.ids());
  uit.push(await b.ronde() + ' ' + d.geteld() + ' ' + b.opdrachten);
  await a.tik([nieuw('aab')]); await a.stuur(); await a.tik([nieuw('aac')]); await a.stuur(); uit.push(await b.ronde() + ' ' + d.geteld() + ' ' + b.opdrachten + ' ' + b.ids());
  await b.tik([nieuw('bbb')]); await b.stuur(); uit.push(await a.ronde() + ' ' + d.geteld() + ' ' + (b.zicht() === a.zicht()) + ' ' + Array.from(d.methodes).join());
  uit.push(await a.ronde() + ' ' + d.geteld() + ' ' + JSON.stringify(a.verkeer.staat()));
  /* Alleen de wijzer veranderde (opnieuw geschreven, zelfde nr): hij wordt gelezen en zijn eTag bewaard, zodat hij de volgende ronde niet weer gelezen wordt. */
  d.zet('wijzer/' + P2 + '.json', '{"nr":1}'); a.binnen.length = 0; uit.push(await a.ronde() + ' ' + d.geteld() + ' ' + a.binnen.join() + ' > ' + await a.ronde() + ' ' + d.geteld());
  await a.ronde(); uit.push(d.verzoeken[0]);
  return uit.join(' | ');
}, 'klaar L1 W0 K0 I0 0 | klaar L1 W1 K1 I1 1 true aaa | klaar L1 W0 K0 I0 1 | klaar L1 W1 K2 I2 2 aaa,aab,aac | klaar L1 W2 K1 I1 true GET no-store 2 | klaar L1 W0 K0 I0 {"bezig":false,"wachtTot":0,"vers":false,"wijzer":""} | klaar L1 W1 K0 I0 1:0 > klaar L1 W0 K0 I0 | wijzer:/children?$select=name,eTag,id&$top=200');

controle('de lijst (AT3): meer pagina\'s worden allemaal gelezen; mislukt een pagina, is hij geen json, geen rij, komt er een 404 na de eerste pagina, is de verwijzing naar de volgende geen tekst of houdt het na vijftig pagina\'s niet op, dan is de uitkomst lijst en verandert er niets; een regel zonder naam of eTag telt niet', async (V) => {
  const d = drive(), uit = [], schrijvers = [];
  for (const p of [P1, P2, P3]) { const s = await toestel(d, V, p, p); await s.tik([nieuw(p.slice(0, 2) + 'x')]); await s.stuur(); schrijvers.push(s); }
  const lezer = async () => toestel(d, V, 'ddddddd4', 'd'), tweede = (wat) => (pad) => (pad.startsWith('https://volgende/') ? wat(pad) : null);
  d.pagina = 1; d.geteld(); const l1 = await lezer(); uit.push(await l1.ronde() + ' ' + d.geteld() + ' ' + l1.ids());
  const probeer = async (regel) => { const l = await lezer(); d.geteld(); d.regels = [regel]; const u = await l.ronde() + ' ' + d.geteld() + ' ' + l.opdrachten + ' [' + l.ids() + ']'; d.regels = []; return u + ' ' + await l.ronde() + ' ' + l.aantal(); };
  uit.push(await probeer(tweede(status(d, 500))), await probeer(tweede(() => 'gooi')), await probeer(tweede(status(d, 404))), await probeer(tweede(() => d.antwoord(200))), await probeer(tweede(() => d.antwoord(200, { value: 'nee' }))));
  uit.push(await probeer(tweede(() => d.antwoord(200, null))), await probeer((pad) => (pad.indexOf('children') !== -1 ? d.antwoord(200, { value: [], '@odata.nextLink': 5 }) : null)), await probeer((pad) => (pad.indexOf('children') !== -1 ? d.antwoord(200, { value: [], '@odata.nextLink': '' }) : null)));
  uit.push(await probeer(status(d, 403)), await probeer((pad) => (pad.indexOf('children') !== -1 ? d.antwoord(200, { value: [{ eTag: 'x' }, { name: P1 + '.json' }, null, { name: 5, eTag: 'y' }] }) : null)));
  const l3 = await lezer(); d.regels = [(pad) => (pad.indexOf('children') !== -1 ? d.antwoord(200, { value: [{ eTag: 'x' }, { name: P1 + '.json' }, null, { name: 5, eTag: 'y' }, { name: 'q.json', eTag: 'z' }] }) : null)]; await l3.ronde(); d.regels = []; uit.push(l3.plannen.join(';'));
  d.eindeloos = true; d.pagina = 0; const l2 = await lezer(); d.geteld(); uit.push(await l2.ronde() + ' ' + d.geteld()); d.eindeloos = false;
  return uit.join(' | ');
}, 'klaar L3 W3 K3 I3 aax,bbx,ccx | lijst(storing) L2 W0 K0 I0 0 [] klaar 3 | lijst(netwerk) L2 W0 K0 I0 0 [] klaar 3 | lijst L2 W0 K0 I0 0 [] klaar 3 | lijst(netwerk) L2 W0 K0 I0 0 [] klaar 3 | lijst L2 W0 K0 I0 0 [] klaar 3 | lijst L2 W0 K0 I0 0 [] klaar 3 | lijst L1 W0 K0 I0 0 [] klaar 3 | lijst L1 W0 K0 I0 0 [] klaar 3 | lijst(toegang) L1 W0 K0 I0 0 [] klaar 3 | klaar L1 W0 K0 I0 0 [] klaar 3 | [{"naam":"q.json","etag":"alles z"}]/0;[{"naam":"q.json","etag":"z"}]/0;[{"naam":"q.json","etag":"z"}]/0 | lijst L50 W0 K0 I0');

controle('een wijzer (AT4): lukt het lezen deze ronde niet (5xx, geen antwoord, 404), dan gaat de rest door en komt hij de volgende ronde; een onleesbare wijzer wordt gemeld en de volgende ronde opnieuw gelezen; de eTag komt uit de lijst', async (V) => {
  const d = drive(), a = await toestel(d, V, P1, 'a'), c = await toestel(d, V, P3, 'c'), uit = []; await a.tik([nieuw('aaa')]); await a.stuur(); await c.tik([nieuw('ccc')]); await c.stuur();
  const wijzerVan = (p, wat) => (pad) => (pad.indexOf('wijzer/' + p) !== -1 ? wat() : null);
  for (const wat of [status(d, 500), () => 'gooi', status(d, 404)]) { const b = await toestel(d, V, P2, 'b'); d.geteld(); d.regels = [wijzerVan(P1, wat)]; const u = await b.ronde() + ' ' + d.geteld() + ' ' + b.ids() + ' ' + b.binnen.join(); d.regels = []; uit.push(u + ' > ' + await b.ronde() + ' ' + d.geteld() + ' ' + b.ids()); }
  const b = await toestel(d, V, P2, 'b'); d.geteld(); d.regels = [wijzerVan(P1, () => d.antwoord(200, tekstBytes('{"nr":')))]; uit.push(await b.ronde() + ' ' + d.geteld() + ' ' + b.ids()); d.regels = []; uit.push(await b.ronde() + ' ' + d.geteld() + ' ' + b.ids());
  const g = (await b.m.Syncschil.schilLees()).gelezen.map((p) => p[0].slice(0, 1) + p[1].nr + (p[1].etag === d.bestanden.get('wijzer/' + p[0] + '.json').etag)).join(); uit.push(g);
  /* Een verouderde inhoud bij een nieuwe eTag (review 37, I1): het toestel denkt dat het bij is en leest die wijzer niet meer; de eerste ronde na opnieuw openen leest alle wijzers en dan komt het bestand. Lukt daarbij een wijzer niet, dan leest ook de ronde daarna ze allemaal. */
  const d3 = drive(), a3 = await toestel(d3, V, P1, 'a'), c3 = await toestel(d3, V, P3, 'c'); await vul(a3, 1, 'a'); await vul(c3, 1, 'c'); const b3 = await toestel(d3, V, P2, 'b'); await b3.ronde(); await vul(a3, 1, 'b'); d3.geteld();
  d3.regels = [wijzerVan(P1, () => d3.antwoord(200, tekstBytes('{"nr":1}')))]; const oud = await b3.ronde() + ' ' + d3.geteld() + ' ' + b3.aantal(); d3.regels = []; const vast = await b3.ronde() + ' ' + d3.geteld() + ' ' + b3.aantal();
  await b3.open(); d3.regels = [wijzerVan(P3, status(d3, 500))]; const half = await b3.ronde() + ' ' + d3.geteld() + ' ' + b3.aantal(); d3.regels = [];
  uit.push(oud + ' > ' + vast + ' > ' + half + ' > ' + await b3.ronde() + ' ' + d3.geteld() + ' > ' + await b3.ronde() + ' ' + d3.geteld());
  /* Een gemelde wijzer stopt het profiel niet: de bestanden die het toestel al kende, komen deze ronde gewoon. */
  const d2 = drive(), a2 = await toestel(d2, V, P1, 'a'); await vul(a2, 25, 'a'); const b2 = await toestel(d2, V, P2, 'b'); d2.regels = [(pad) => (pad.indexOf('/2.json?') !== -1 ? d2.antwoord(500, {}) : null)]; const r1 = await b2.ronde() + ' ' + b2.aantal();
  await vul(a2, 1, 'b'); d2.regels = [wijzerVan(P1, () => d2.antwoord(200, tekstBytes('rommel')))]; b2.binnen.length = 0; uit.push(r1 + ' > ' + await b2.ronde() + ' ' + b2.aantal() + ' ' + b2.binnen.join());
  return uit.join(' | ');
}, 'klaar(storing) L1 W2 K1 I1 ccc 1:1 > klaar L1 W2 K1 I1 aaa,ccc | klaar(netwerk) L1 W2 K1 I1 ccc 1:1 > klaar L1 W2 K1 I1 aaa,ccc | klaar L1 W2 K1 I1 ccc 1:1 > klaar L1 W2 K1 I1 aaa,ccc | klaar[a0wijzer] L1 W2 K1 I1 ccc | klaar L1 W1 K1 I1 aaa,ccc | a1true,c1true | klaar L1 W1 K0 I0 2 > klaar L1 W0 K0 I0 2 > klaar(storing) L1 W2 K1 I1 3 > klaar L1 W2 K0 I0 > klaar L1 W0 K0 I0 | afgebroken(storing) 1 > klaar[a0wijzer] 25 1:20,0:4');

controle('een logbestand (AT5): één verzoek aan Graph om de kenmerken en dan de inhoud van het downloadadres; is het er niet (404 bij de kenmerken), dan wordt de inhoud niet gevraagd en meldt het toestel ontbreekt; een verkeerde hash wordt gemeld; mislukt het lezen (5xx, geen antwoord, een 404 bij de inhoud, kenmerken zonder leesbaar tijdstip van aanmaken, kenmerken of inhoud die niet te lezen zijn), dan is de ronde afgebroken, telt wat ervoor kwam en gaat de volgende ronde verder', async (V) => {
  const uit = [], logVan = (nr, einde, wat) => (pad) => (pad.indexOf('log/' + P1 + '/' + nr + '.json' + einde) !== -1 ? wat(pad) : null);
  const probeer = async (regel, keuze) => { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); await vul(a, 1, 'b', keuze); await vul(a, 1, 'c'); const b = await toestel(d, V, P2, 'b'); d.geteld();
    if (regel) d.regels = [regel(d)]; const u = await b.ronde() + ' ' + d.geteld() + ' ' + b.aantal(); d.regels = []; return u + ' > ' + await b.ronde() + ' ' + d.geteld() + ' ' + b.aantal(); };
  const anders = (d, wijzig) => async (pad) => { const j = await d.echt(pad).json(); wijzig(j); return d.antwoord(200, j); };
  uit.push(await probeer((d) => logVan(3, '?', status(d, 404))), await probeer((d) => logVan(3, ':/download', status(d, 404))), await probeer(null, { kapot: 3 }));
  uit.push(await probeer((d) => logVan(3, '?', anders(d, (j) => { j.createdDateTime = 'ooit'; }))), await probeer((d) => logVan(3, '?', anders(d, (j) => { delete j.createdDateTime; }))));
  uit.push(await probeer((d) => logVan(3, '?', status(d, 500))), await probeer((d) => logVan(3, ':/download', status(d, 502))), await probeer((d) => logVan(3, '?', () => 'gooi')), await probeer((d) => logVan(3, ':/download', () => 'gooi')));
  uit.push(await probeer((d) => logVan(3, '?', () => d.antwoord(200))), await probeer((d) => logVan(3, ':/download', () => Object.assign(d.antwoord(200, {}), { arrayBuffer: async () => { throw new Error('afgebroken'); } }))), await probeer((d) => logVan(1, '?', status(d, 500))));
  uit.push(await probeer((d) => logVan(3, '?', () => d.antwoord(200, null))), await probeer((d) => logVan(3, ':/download', status(d, 204))));
  uit.push(await probeer((d) => logVan(3, '', (pad) => (/:\/(download|content)$/.test(pad) ? null : d.antwoord(200, null)))));
  /* Het tijdstip van aanmaken gaat mee naar het toestel: een bestand dat volgens OneDrive lang vóór zijn handelingen is aangemaakt, wordt gemeld (klok). */
  uit.push(await probeer((d) => { d.bestanden.get('log/' + P1 + '/3.json').gemaakt = KT - 864000000; return () => null; }));
  return uit.join(' | ');
}, 'klaar[a3ontbreekt] L1 W1 K4 I3 2 > verder L1 W0 K1 I1 3 | afgebroken(storing) L1 W1 K4 I4 2 > klaar L1 W0 K2 I2 4 | klaar[a3hash] L1 W1 K4 I4 2 > klaar[a3hash] L1 W0 K1 I1 2 | afgebroken(storing) L1 W1 K4 I3 2 > klaar L1 W0 K2 I2 4 | afgebroken(storing) L1 W1 K4 I3 2 > klaar L1 W0 K2 I2 4 | afgebroken(storing) L1 W1 K4 I3 2 > klaar L1 W0 K2 I2 4 | afgebroken(storing) L1 W1 K4 I4 2 > klaar L1 W0 K2 I2 4 | afgebroken(netwerk) L1 W1 K4 I3 2 > klaar L1 W0 K2 I2 4 | afgebroken(netwerk) L1 W1 K4 I4 2 > klaar L1 W0 K2 I2 4 | afgebroken(netwerk) L1 W1 K4 I3 2 > klaar L1 W0 K2 I2 4 | afgebroken(netwerk) L1 W1 K4 I4 2 > klaar L1 W0 K2 I2 4 | afgebroken(storing) L1 W1 K4 I3 0 > klaar L1 W0 K4 I4 4 | afgebroken(storing) L1 W1 K4 I3 2 > klaar L1 W0 K2 I2 4 | afgebroken(storing) L1 W1 K4 I4 2 > klaar L1 W0 K2 I2 4 | afgebroken(storing) L1 W1 K4 I3 2 > klaar L1 W0 K2 I2 4 | klaar[a3klok] L1 W1 K4 I4 2 > klaar[a3klok] L1 W0 K1 I1 2');

controle('het downloadadres, de grootte en het vangnet (AT5, AT10): de inhoud komt van het adres uit de kenmerken, met de grootte erbij voor de tijdsgrens (een grootte die geen heel getal boven nul is telt als 0); de kenmerken worden altijd zonder $select gevraagd, één keer per bestand (met $select laat de echte OneDrive het adres weg; AZ1); komt het adres toch niet mee, dan de inhoud via Graph; een verzoek dat nooit antwoordt telt na vijf minuten als mislukt en houdt de ronde niet vast, en de wekker van een verzoek dat wel antwoordde is afgezegd; ook het lezen van een antwoord valt eronder', async (V) => {
  const uit = [], maak = async (link) => { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 3, 'a'); d.link = link; const b = await toestel(d, V, P2, 'b'); d.geteld(); d.adressen.length = 0; d.groottes.length = 0; return { d, a, b }; };
  const paden = (d) => d.verzoeken.filter((p) => p.startsWith('log/')).map((p) => p.replace('log/' + P1 + '/', '').replace(SELECT, '?S')).join();
  const x = await maak('zonder'); await x.b.ronde(); uit.push(x.d.adressen.join().split('https://download/log/' + P1 + '/').join('') + ' ' + (x.d.groottes.join() === [1, 2, 3].map((n) => x.d.bestanden.get('log/' + P1 + '/' + n + '.json').bytes.length).join()) + ' ' + paden(x.d));
  for (const link of ['zonder', 'nooit']) { const y = await maak(link); const r = await y.b.ronde() + ' ' + paden(y.d) + ' ' + y.b.aantal(); y.d.verzoeken.length = 0; await vul(y.a, 1, 'b'); uit.push(r + ' > ' + await y.b.ronde() + ' ' + paden(y.d) + ' ' + y.d.adressen.length); }
  const g = await maak('zonder'), grootte = async (waarde) => { const h = await maak('zonder'); h.d.regels = [async (pad) => { if (pad.indexOf('/1.json?') === -1) return null; const j = await h.d.echt(pad).json(); j.size = waarde; return h.d.antwoord(200, j); }]; await h.b.ronde(); return h.d.groottes[0]; };
  uit.push([await grootte(0), await grootte(-5), await grootte(2.5), await grootte('77'), await grootte(undefined), await grootte(77)].join());
  /* Het vangnet. */
  const nooit = async (waar, wat) => { const z = await maak('zonder'); z.d.wekkers.length = 0; z.d.regels = [(pad) => (pad.indexOf(waar) !== -1 ? (wat ? wat(z.d) : 'nooit') : null)]; const r = z.b.verkeer.ophaalRonde(); await rust();
    const open = z.d.wekkers.filter((w) => !w.af), voor = z.b.verkeer.staat().bezig + ' ' + open.length + ' ' + open.map((w) => w.ms).join(); for (const w of open) { w.af = true; w.f(); } const u = await r; z.d.regels = [];
    return voor + ' ' + u.uitkomst + ' ' + z.b.aantal() + ' ' + z.d.wekkers.filter((w) => !w.af).length + ' > ' + await z.b.ronde() + ' ' + z.b.aantal() + ' ' + z.d.wekkers.filter((w) => !w.af).length; };
  uit.push(await nooit('/2.json:/download'), await nooit('/2.json?'), await nooit('children'), await nooit('wijzer/' + P1));
  /* Ook het lezen van een antwoord dat er al is valt onder het vangnet. */
  const hangt = (d) => Object.assign(d.antwoord(200, {}), { json: () => new Promise(() => {}), arrayBuffer: () => new Promise(() => {}) });
  uit.push(await nooit('/2.json:/download', hangt), await nooit('/2.json?', hangt), await nooit('children', hangt), await nooit('wijzer/' + P1, hangt));
  return uit.join(' | ');
}, '1.json,2.json,3.json true 1.json,2.json,3.json,1.json:/download,2.json:/download,3.json:/download | klaar 1.json,2.json,3.json,1.json:/download,2.json:/download,3.json:/download 3 > klaar 4.json,4.json:/download 4 | klaar 1.json,2.json,3.json,1.json:/content,2.json:/content,3.json:/content 3 > klaar 4.json,4.json:/content 0 | 0,0,0,0,0,77 | true 1 300000 afgebroken 1 0 > klaar 3 0 | true 1 300000 afgebroken 1 0 > klaar 3 0 | true 1 300000 lijst 0 0 > klaar 3 0 | true 1 300000 klaar 0 0 > klaar 3 0 | true 1 300000 afgebroken 1 0 > klaar 3 0 | true 1 300000 afgebroken 1 0 > klaar 3 0 | true 1 300000 lijst 0 0 > klaar 3 0 | true 1 300000 klaar 0 0 > klaar 3 0');

controle('de reden (AT12): de uitkomst zegt erbij waarom een verzoek mislukte: toegang bij 401 en 403, storing bij een andere status, netwerk als er geen antwoord kwam of het niet te lezen was; de zwaarste van de ronde telt (toegang, dan storing, dan netwerk); wachten is geen reden; een ronde zonder mislukt verzoek heeft geen reden, ook niet na een ronde die er een had; ook een wijzer die mislukt geeft de reden, al is de uitkomst klaar; een downloadadres dat weigert is een storing', async (V) => {
  const uit = [], d = drive(), a = await toestel(d, V, P1, 'a'), c = await toestel(d, V, P3, 'c'); await vul(a, 3, 'a'); await vul(c, 1, 'c');
  const probeer = async (regels) => { const b = await toestel(d, V, P2, 'b'); d.regels = regels; const u = await b.ronde(); d.regels = []; return u + '>' + await b.ronde(); }, bij = (waar, wat) => (pad) => (pad.indexOf(waar) !== -1 ? wat() : null);
  for (const code of [401, 403, 500, 507, 400, 204, 201, 409, 412]) uit.push(code + ':' + await probeer([bij('children', status(d, code))]));
  uit.push(await probeer([bij('children', () => 'gooi')]), await probeer([bij('children', () => d.antwoord(200))]), await probeer([bij('children', status(d, 429))]), await probeer([bij('wijzer/' + P1, status(d, 401))]), await probeer([bij('wijzer/' + P1, () => 'gooi')]));
  uit.push(await probeer([bij('/1.json?', () => 'gooi'), bij('/2.json?', status(d, 500))]), await probeer([bij('/1.json?', status(d, 500)), bij('/2.json?', status(d, 403)), bij('/3.json?', () => 'gooi')]), await probeer([bij('/2.json:/download', status(d, 403))]));
  uit.push(await probeer([bij('wijzer/' + P1, status(d, 500)), bij('wijzer/' + P3, status(d, 429))]), await probeer([bij('/2.json?', status(d, 404))]));
  /* Een downloadadres dat weigert of niets meer heeft is verlopen: storing, geen toegang; de inhoud via Graph die weigert is wel toegang. */
  uit.push(await probeer([bij('/2.json:/download', status(d, 401))]), await probeer([bij('/2.json:/download', status(d, 404))]));
  d.link = 'nooit'; uit.push(await probeer([bij('/2.json:/content', status(d, 403))]), await probeer([bij('/2.json:/content', status(d, 404))])); d.link = 'zonder';
  return uit.join(' | ');
}, '401:lijst(toegang)>klaar | 403:lijst(toegang)>klaar | 500:lijst(storing)>klaar | 507:lijst(storing)>klaar | 400:lijst(storing)>klaar | 204:lijst(storing)>klaar | 201:lijst(storing)>klaar | 409:lijst(storing)>klaar | 412:lijst(storing)>klaar | lijst(netwerk)>klaar | lijst(netwerk)>klaar | wacht>wacht | klaar(toegang)>klaar | klaar(netwerk)>klaar | afgebroken(storing)>klaar | afgebroken(toegang)>klaar | afgebroken(storing)>klaar | wacht(storing)>wacht | klaar[a2ontbreekt]>verder | afgebroken(storing)>klaar | afgebroken(storing)>klaar | afgebroken(toegang)>klaar | afgebroken>klaar');

controle('wachten (AT6): bij 429 of 503 stopt de ronde met de uitkomst wacht en begint er geen nieuwe tot het zover is (zonder één verzoek); Retry-After in seconden of als datum, hooguit tien minuten, en zonder kop een halve minuut; bij een bestand telt wat ervoor kwam; bij een wijzer wordt er niets toegepast; de langste wachttijd telt', async (V) => {
  const uit = [], d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 3, 'a');
  const probeer = async (waar, code, kop, stap) => { const b = await toestel(d, V, P2, 'b'); d.nu = KT + 5000000; d.geteld(); d.regels = [(pad) => (pad.indexOf(waar) !== -1 ? d.antwoord(code, {}, kop) : null)];
    const u = [await b.ronde(), d.geteld(), b.verkeer.staat().wachtTot - d.nu, b.aantal()]; d.regels = []; d.nu += stap - 1; u.push(await b.ronde(), d.geteld()); d.nu += 1; u.push(await b.ronde(), b.aantal()); return u.join(' '); };
  uit.push(await probeer('children', 429, { 'Retry-After': '120' }, 120000), await probeer('children', 503, undefined, 30000), await probeer('children', 429, { 'Retry-After': ' 7 ' }, 7000), await probeer('children', 429, { 'Retry-After': '99999' }, 600000));
  uit.push(await probeer('children', 503, { 'Retry-After': new Date(KT + 5000000 + 45000).toUTCString() }, 45000), await probeer('children', 429, { 'Retry-After': 'straks' }, 30000), await probeer('children', 429, { 'Retry-After': '0' }, 30000));
  uit.push(await probeer('log/' + P1 + '/2.json?', 429, { 'Retry-After': '60' }, 60000), await probeer('log/' + P1 + '/2.json:/download', 503, { 'Retry-After': '60' }, 60000), await probeer('wijzer/' + P1, 429, { 'Retry-After': '60' }, 60000));
  const b = await toestel(d, V, P2, 'b'); d.nu += 1000000; d.regels = [(pad) => (/log\/.*\/1\.json\?/.test(pad) ? d.antwoord(429, {}, { 'Retry-After': '300' }) : /log\/.*\/2\.json\?/.test(pad) ? d.antwoord(429, {}, { 'Retry-After': '20' }) : null)];
  uit.push(await b.ronde() + ' ' + (b.verkeer.staat().wachtTot - d.nu)); d.regels = [];
  return uit.join(' | ');
}, 'wacht L1 W0 K0 I0 120000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 30000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 7000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 600000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 45000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 30000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 30000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W1 K3 I2 60000 1 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W1 K3 I3 60000 1 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W1 K0 I0 60000 0 wacht L0 W0 K0 I0 klaar 3 | wacht 300000');

controle('porties (AT7): de bestanden worden in porties van twintig gelezen en toegepast, elke portie een eigen opdracht, hooguit zes verzoeken tegelijk; mislukt er een bestand, dan telt wat ervoor kwam (ook in dezelfde portie) en gaat de volgende ronde verder; stopt een profiel in een portie op een bestand, dan wordt de rest van dat profiel deze ronde niet meer gevraagd en niet nog eens gemeld', async (V) => {
  const uit = [], d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 45, 'a');
  const b = await toestel(d, V, P2, 'b'); d.geteld(); d.top = 0; uit.push(await b.ronde() + ' ' + d.geteld() + ' ' + b.opdrachten + ' ' + d.top + ' ' + b.aantal() + ' ' + (b.zicht() === a.zicht()) + ' ' + b.binnen.join());
  const c = await toestel(d, V, P3, 'c'); d.geteld(); d.regels = [(pad) => (pad.indexOf('/31.json:/download') !== -1 ? d.antwoord(500, {}) : null)]; uit.push(await c.ronde() + ' ' + d.geteld() + ' ' + c.opdrachten + ' ' + c.aantal());
  d.regels = []; uit.push(await c.ronde() + ' ' + d.geteld() + ' ' + c.opdrachten + ' ' + c.aantal());
  const e = await toestel(d, V, 'eeeeeee5', 'e'); d.geteld(); d.regels = [(pad) => (pad.indexOf('/21.json:/download') !== -1 ? d.antwoord(500, {}) : null)]; uit.push(await e.ronde() + ' ' + d.geteld() + ' ' + e.opdrachten + ' ' + e.aantal() + ' ' + e.binnen.join()); d.regels = [];
  const d2 = drive(), a2 = await toestel(d2, V, P1, 'a'); await vul(a2, 4, 'a'); await vul(a2, 1, 'b', { kapot: 5 }); await vul(a2, 20, 'c'); const c2 = await toestel(d2, V, P3, 'c'); await vul(c2, 22, 'd');
  const b2 = await toestel(d2, V, P2, 'b'); d2.geteld(); uit.push(await b2.ronde() + ' ' + d2.geteld() + ' ' + b2.opdrachten + ' ' + b2.aantal());
  return uit.join(' | ');
}, 'klaar L1 W1 K45 I45 3 6 45 true 1:20,0:20,0:5 | afgebroken(storing) L1 W1 K40 I40 2 30 | klaar L1 W0 K15 I15 3 45 | afgebroken(storing) L1 W1 K40 I40 1 20 1:20 | klaar[a5hash] L1 W2 K42 I42 3 26');

controle('de baas en één ronde tegelijk (AT8): een venster dat de baas niet is doet geen verzoek; wordt het tijdens de ronde overgenomen, dan is de uitkomst baas en schrijft het niets meer; wie een ronde vraagt terwijl er een loopt krijgt de uitkomst van die ronde, en daarna begint er gewoon een nieuwe', async (V) => {
  const uit = [], d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 25, 'a');
  const b = await toestel(d, V, P2, 'b'), eerste = b.venster; d.geteld();
  const twee = [b.verkeer.ophaalRonde(), b.verkeer.ophaalRonde()], bezig = b.verkeer.staat().bezig, u = await Promise.all(twee); uit.push(bezig + ' ' + (u[0] === u[1]) + ' ' + u[0].uitkomst + ' ' + d.geteld() + ' ' + b.verkeer.staat().bezig + ' ' + await b.ronde() + ' ' + d.geteld());
  await vul(a, 25, 'b'); const oudVerkeer = b.verkeer; let over = null;
  d.regels = [(pad) => { if (pad.indexOf('/30.json?') !== -1 && !over) over = b.m.Syncschil.schilVenster({ profiel: P2, straks: () => {} }).naarVoren(); return null; }];
  const tijdens = await oudVerkeer.ophaalRonde(); await over; d.regels = []; d.geteld(); const na = await oudVerkeer.ophaalRonde();
  uit.push(tijdens.uitkomst + ' ' + eerste.staat().baas + ' ' + na.uitkomst + ' ' + d.geteld());
  /* Met een seintje tussen de vensters weet het oude venster het al vóór het schrijven: ook dan baas, zonder fout. */
  const c = await toestel(d, V, P3, 'c', true); let over2 = null;
  d.regels = [async (pad) => { if (pad.indexOf('/30.json?') !== -1 && !over2) { over2 = c.m.Syncschil.schilVenster({ profiel: P3, straks: () => {} }).naarVoren(); await over2; await rust(); } return null; }];
  let u2; try { u2 = (await c.verkeer.ophaalRonde()).uitkomst; } catch (e2) { u2 = 'GOOIT'; } await over2; await rust(); d.regels = []; uit.push(u2 + ' ' + c.v.staat().baas + ' ' + c.aantal());
  return uit.join(' | ');
}, 'true true klaar L1 W1 K25 I25 false klaar L1 W0 K0 I0 | baas false baas L0 W0 K0 I0 | baas false 20');

controle('een keuze die niet klopt (AT13): ontbreekt haal, download, het venster (staat, doe, bewaard) of een functie van het toestel, of is nu of wekker iets anders dan een functie, dan geeft verkeerMaak meteen een fout; nu en wekker mogen ontbreken; een wekker die geen functie teruggeeft laat de ronde met een fout eindigen in plaats van te hangen', async (V) => {
  const d = drive(), x = await toestel(d, V, P1, 'a'), goed = () => ({ haal: d.haal, download: d.download, venster: x.venster, nu: () => d.nu, wekker: d.wekker, toestel: x.m.Synctoestel });
  const probeer = (wijzig) => { const k = goed(); wijzig(k); try { V.verkeerMaak(k); return 'ok'; } catch (e) { return /^syncverkeer: /.test(e.message) ? 'fout' : 'ANDERS ' + e.message; } };
  const uit = [probeer(() => {}), probeer((k) => { delete k.haal; }), probeer((k) => { delete k.download; }), probeer((k) => { k.download = 'x'; }), probeer((k) => { delete k.venster; }), probeer((k) => { k.venster = Object.assign({}, k.venster, { bewaard: null }); })];
  for (const naam of ['staat', 'doe', 'stelSamen', 'herstel', 'lees', 'ververs']) uit.push(probeer((k) => { k.venster = Object.assign({}, k.venster, { [naam]: undefined }); }));
  for (const naam of ['toestelOphaalPlan', 'toestelOpgehaald', 'toestelVerstuurPlan', 'toestelVerstuurd', 'toestelStaat', 'toestelNieuweId']) uit.push(probeer((k) => { k.toestel = Object.assign({}, k.toestel, { [naam]: undefined }); }));
  uit.push(probeer((k) => { k.loop = 5; }), probeer((k) => { delete k.loop; }));
  uit.push(probeer((k) => { k.nu = 5; }), probeer((k) => { k.wekker = 5; }), probeer((k) => { delete k.nu; delete k.wekker; }));
  /* De functies van de basis (BH1): van het toestel en van de kern. */
  for (const naam of ['toestelBasisKop', 'toestelBasisStand', 'toestelBasisUitkomst', 'toestelIndeel', 'toestelSnede']) uit.push(probeer((k) => { k.toestel = Object.assign({}, k.toestel, { [naam]: undefined }); }));
  uit.push(probeer((k) => { k.kern = x.m.Synckern; }), probeer((k) => { k.kern = { basisKopLees: x.m.Synckern.basisKopLees }; }), probeer((k) => { k.kern = { basisVergelijk: x.m.Synckern.basisVergelijk }; }));
  let zonder; try { V.verkeerMaak(); zonder = 'ok'; } catch (e) { zonder = 'fout'; } uit.push(zonder);
  const k = goed(); k.wekker = () => undefined; let r; try { r = (await V.verkeerMaak(k).ophaalRonde()).uitkomst; } catch (e) { r = /^syncverkeer: /.test(e.message) ? 'fout' : 'ANDERS'; } uit.push(r);
  return uit.join(' ');
}, 'ok fout fout fout fout fout fout fout fout fout fout fout fout fout fout fout fout fout fout ok fout fout ok fout fout fout fout fout ok fout fout fout fout');

controle('versturen (AU1, AU2): vóór de eerste ophaalronde verstuurt de module niets (uitkomst ophalen); daarna vraagt hij het toestel telkens wat nu: zonder verse meting eerst de teller (dat meet de tijd), dan samenstellen, het bestand en de teller; met een verse meting kost een wijziging twee verzoeken; er is niets te doen: geen verzoek; het andere toestel haalt op en toont hetzelfde; de correctie van een klok die een uur achterloopt wordt gemeten; het bestand gaat met alleen-aanmaken en de teller met zijn eTag als voorwaarde', async (V) => {
  const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'), uit = []; a.afwijking = -3600000;
  await a.tik([nieuw('aaa')]); uit.push(await a.verstuur() + ' ' + d.geteld() + ' ' + a.verkeer.staat().vers); await a.ronde(); d.geteld();
  uit.push(await a.verstuur() + ' ' + d.geteld() + ' ' + a.antwoorden.splice(0).join() + ' ' + a.verkeer.staat().vers + ' ' + (await a.m.Syncschil.schilLees()).staat.correctie);
  uit.push(d.verzoeken.join() + (await a.verstuur()) + ' ' + d.geteld() + '.');
  await a.tik([nieuw('aab')]); uit.push(await a.verstuur() + ' ' + d.geteld() + ' ' + a.antwoorden.splice(0).join());
  await b.ronde(); uit.push(b.zicht() === a.zicht(), b.ids(), d.koppen.join(' '));
  const paden = []; d.regels = [(pad) => { paden.push(pad.replace(BASIS, '')); return null; }]; await a.tik([nieuw('aac')]); await a.verstuur(); d.regels = []; uit.push(paden.join(' '), Array.from(d.methodes).sort().join(';'));
  return uit.join(' | ');
}, 'ophalen L0 W0 K0 I0 false | klaar L0 W0 S1 T2 M0 K0 I0 t:gezet+3600000,b:gemaakt+3600000,t:gezet+3600000 true 3600000 | klaar L0 W0 K0 I0. | klaar L0 W0 S1 T1 M0 K0 I0 b:gemaakt+3600000,t:gezet+3600000 | true | aaa,aab | Content-Type=application/json Content-Type=application/octet-stream Content-Type+If-Match=application/json Content-Type=application/octet-stream Content-Type+If-Match=application/json | PUT log/aaaaaaa1/3.json:/content?@microsoft.graph.conflictBehavior=fail PUT wijzer/aaaaaaa1.json:/content | GET no-store 2;PUT undefined 3');

controle('het antwoord op een bestand (AU3): 201 is gemaakt; raakt het antwoord zoek, dan is het mislukt en geeft de volgende ronde 409 met dezelfde tekst: gelijk, en het andere toestel ziet het één keer; staat er een ander bestand, dan anders en zegt het plan daarna nieuweId; lukt het lezen na een 409 niet, een andere status of geen antwoord: mislukt, en de ronde stopt; wachten is wacht; een bestand met dezelfde tekst maar een verkeerde hash is anders', async (V) => {
  const uit = [], probeer = async (regel, vooraf) => { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'); await a.ronde(); await a.tik([nieuw('aaa')]); if (vooraf) await vooraf(d, a);
    d.geteld(); d.regels = regel ? [regel(d)] : []; const u = await a.verstuur() + ' ' + d.geteld() + ' ' + a.antwoorden.splice(0).join(); d.regels = []; d.nu += 700000;
    const na = await a.verstuur() + ' ' + a.antwoorden.splice(0).join(); await b.ronde(); return u + ' > ' + na + ' ' + b.ids() + ' ' + d.geteld().replace(/^.* (S\d+ T\d+ M\d+).*$/, '$1'); };
  const putLog = (wat) => (d) => (pad) => (pad.startsWith('PUT ') && pad.indexOf('/log/') !== -1 ? wat(d) : null);
  uit.push(await probeer(null), await probeer(putLog(() => 'verloren')), await probeer(putLog(() => 'gooi')), await probeer(putLog((d) => d.antwoord(500, {}))), await probeer(putLog((d) => d.antwoord(429, {}, { 'Retry-After': '60' }))), await probeer(putLog((d) => d.antwoord(403, {}))));
  uit.push(await probeer(null, async (d) => { d.zet('log/' + P1 + '/1.json', await V.verkeerVorm('{"f":1,"iets":"anders"}')); }));
  uit.push(await probeer((d) => (pad) => (pad.indexOf('/1.json?') !== -1 ? d.antwoord(500, {}) : null), async (d) => { d.zet('log/' + P1 + '/1.json', await V.verkeerVorm('{"f":1,"iets":"anders"}')); }));
  uit.push(await probeer(putLog((d) => d.antwoord(409, {}))), await probeer(putLog((d) => d.antwoord(404, {}))));
  uit.push(await probeer(putLog((d) => d.antwoord(412, {})), async (d) => { d.zet('log/' + P1 + '/1.json', await V.verkeerVorm('{"f":1,"iets":"anders"}')); }));
  /* Zolang er gewacht moet worden, doet een volgende ronde geen verzoek. */
  const dw = drive(), aw = await toestel(dw, V, P1, 'a'); await aw.ronde(); await aw.tik([nieuw('aaa')]); dw.regels = [(pad) => (pad.startsWith('PUT ') ? dw.antwoord(503, {}, { 'Retry-After': '40' }) : null)]; const w1 = await aw.verstuur(); dw.regels = []; dw.geteld();
  dw.nu += 39000; const w2 = await aw.verstuur() + ' ' + dw.geteld(); dw.nu += 1000; uit.push(w1 + ' > ' + w2 + ' > ' + await aw.verstuur());
  /* Dezelfde tekst met een verkeerde hash: wat er staat kan geen lezer gebruiken, dus het is niet "gelijk". */
  const d = drive(), a = await toestel(d, V, P1, 'a'); await a.ronde(); await a.tik([nieuw('aaa')]); let tekst = null; d.regels = [(pad) => { if (pad.startsWith('PUT ') && pad.indexOf('/log/') !== -1) return d.antwoord(500, {}); return null; }];
  const echt = a.venster.stelSamen; await a.verstuur(); const plan = a.ST.toestelVerstuurPlan(a.t(), { klok: d.nu, vers: true }); tekst = plan.tekst; d.regels = []; d.zet('log/' + P1 + '/1.json', tekstBytes(tekst + '\n' + '0'.repeat(64)));
  uit.push(plan.stap + ' ' + await a.verstuur() + ' ' + a.antwoorden.join());
  return uit.join(' | ');
}, 'klaar L0 W0 S1 T2 M0 K0 I0 t:gezet+0,b:gemaakt+0,t:gezet+0 > klaar  aaa L1 W1 K1 I1 | mislukt(netwerk) L0 W0 S1 T1 M0 K0 I0 t:gezet+0,b:mislukt > klaar b:gelijk,t:gezet+0 aaa S1 T1 M0 | mislukt(netwerk) L0 W0 S1 T1 M0 K0 I0 t:gezet+0,b:mislukt > klaar b:gemaakt+0,t:gezet+0 aaa S1 T1 M0 | mislukt(storing) L0 W0 S1 T1 M0 K0 I0 t:gezet+0,b:mislukt > klaar b:gemaakt+0,t:gezet+0 aaa S1 T1 M0 | wacht L0 W0 S1 T1 M0 K0 I0 t:gezet+0,b:mislukt > klaar b:gemaakt+0,t:gezet+0 aaa S1 T1 M0 | mislukt(toegang) L0 W0 S1 T1 M0 K0 I0 t:gezet+0,b:mislukt > klaar b:gemaakt+0,t:gezet+0 aaa S1 T1 M0 | klaar L1 W2 S2 T3 M1 K1 I1 LOGMAP GELIJST t:gezet+0,b:anders,b:gemaakt+0 PROFIEL nieuw001,t:gezet+0 PROFIEL nieuw001 > klaar  aaa L1 W2 K2 I2 | mislukt(storing) L0 W0 S1 T1 M0 K1 I0 t:gezet+0,b:mislukt > klaar b:anders,b:gemaakt+0 PROFIEL nieuw001,t:gezet+0 PROFIEL nieuw001 aaa S2 T2 M1 | mislukt L0 W0 S1 T1 M0 K1 I0 t:gezet+0,b:mislukt > klaar b:gemaakt+0,t:gezet+0 aaa S1 T1 M0 | mislukt(storing) L0 W0 S1 T1 M0 K0 I0 t:gezet+0,b:mislukt > klaar b:gemaakt+0,t:gezet+0 aaa S1 T1 M0 | mislukt L0 W0 S1 T1 M0 K0 I0 t:gezet+0,b:mislukt > klaar b:anders,b:gemaakt+0 PROFIEL nieuw001,t:gezet+0 PROFIEL nieuw001 aaa S2 T2 M1 | wacht > wacht L0 W0 K0 I0 > klaar | bestand klaar t:gezet+0,b:mislukt,b:anders,b:gemaakt+0 PROFIEL nieuw001,t:gezet+0 PROFIEL nieuw001');

controle('het antwoord op de teller (AU4): 200 of 201 is gezet met de eTag en de meting; de eerste keer gaat hij met alleen-aanmaken; hield de voorwaarde niet (412, of 409 bij de eerste keer) of noemt het antwoord geen eTag, dan leest de module de eigen wijzer (eerst zijn eTag, dan de inhoud) en geeft gewijzigd door; noemt die wijzer meer dan het toestel heeft, dan stopt het toestel; lukt dat lezen niet: mislukt', async (V) => {
  const uit = [], probeer = async (vooraf, regel) => { const d = drive(), a = await toestel(d, V, P1, 'a'); await a.ronde(); await a.tik([nieuw('aaa')]); await a.verstuur(); await a.tik([nieuw('aab')]); d.nu += 1000000; if (vooraf) await vooraf(d, a);
    d.geteld(); a.antwoorden.length = 0; d.regels = regel ? [regel(d)] : []; const u = await a.verstuur() + ' ' + d.geteld() + ' ' + a.antwoorden.splice(0).join(); d.regels = []; d.nu += 1000000;
    return u + ' > ' + await a.verstuur() + ' ' + a.antwoorden.splice(0).join() + ' ' + (d.bestanden.has('wijzer/' + P1 + '.json') ? JSON.stringify(JSON.parse(new TextDecoder().decode(d.bestanden.get('wijzer/' + P1 + '.json').bytes))).replace(/,"t":\d+/, '') : 'weg'); };
  const putWijzer = (wat) => (d) => (pad) => (pad.startsWith('PUT ') && pad.indexOf('/wijzer/') !== -1 ? wat(d) : null);
  uit.push(await probeer(null), await probeer((d) => { d.zet('wijzer/' + P1 + '.json', '{"nr":1}'); }), await probeer((d) => { d.zet('wijzer/' + P1 + '.json', '{"nr":7}'); }), await probeer((d) => { d.zet('wijzer/' + P1 + '.json', 'rommel'); }));
  uit.push(await probeer((d) => { d.zonderEtag = true; }), await probeer(null, putWijzer(() => 'verloren')), await probeer(null, putWijzer((d) => d.antwoord(500, {}))), await probeer((d) => { d.zet('wijzer/' + P1 + '.json', '{"nr":1}'); }, (d) => (pad) => (pad.endsWith('?$select=id,eTag') ? d.antwoord(500, {}) : null)));
  uit.push(await probeer((d) => { d.zet('wijzer/' + P1 + '.json', '{"nr":1}'); }, (d) => (pad) => (pad.endsWith('?$select=id,eTag') ? d.antwoord(200, { eTag: 5 }) : null)), await probeer((d) => { d.zet('wijzer/' + P1 + '.json', '{"nr":1}'); }, (d) => (pad) => (!pad.startsWith('PUT ') && pad.endsWith('.json:/content') ? d.antwoord(500, {}) : null)));
  uit.push(await probeer(null, putWijzer((d) => d.antwoord(404, {}))), await probeer((d) => { d.zonderEtag = true; }, (d) => (pad) => (!pad.startsWith('PUT ') && pad.endsWith('.json:/content') ? d.antwoord(200, tekstBytes('{"nr":9}')) : null)));
  /* De eigen wijzer is van OneDrive verdwenen: mislukt met de reden wijzer, elke ronde (de uitweg is stap 5b-3); er gaat niets mee naar het toestel dat het niet kent. */
  uit.push(await probeer((d) => { d.bestanden.delete('wijzer/' + P1 + '.json'); }));
  /* Een wijzer die er nog nooit was en één keer geweigerd wordt, is niet verdwenen: gewoon mislukt, en de volgende ronde lukt. */
  for (const code of [412, 409]) { const d2 = drive(), n = await toestel(d2, V, P1, 'n'); await n.ronde(); await n.tik([nieuw('aaa')]); let keer = 0; d2.regels = [(pad) => (pad.startsWith('PUT ') && pad.indexOf('wijzer/') !== -1 && keer++ === 0 ? d2.antwoord(code, {}) : null)];
    const u1 = await n.verkeer.verstuurRonde(), u2 = await n.verkeer.verstuurRonde(); uit.push('nooit geweest ' + code + ':' + u1.uitkomst + '(' + u1.reden + ') ' + u2.uitkomst + ' ' + n.antwoorden.join()); }
  /* De allereerste teller: alleen aanmaken; staat er toch al een, dan 409 en lezen. */
  const d = drive(), a = await toestel(d, V, P1, 'a'); await a.ronde(); await a.tik([nieuw('aaa')]); d.zet('wijzer/' + P1 + '.json', '{"nr":0}'); d.geteld(); uit.push(await a.verstuur() + ' ' + d.geteld() + ' ' + a.antwoorden.join());
  return uit.join(' | ');
}, 'klaar L0 W0 S1 T2 M0 K0 I0 t:gezet+0,b:gemaakt+0,t:gezet+0 > klaar  {"nr":2,"b":0,"c":0} | klaar L0 W1 S1 T3 M1 K0 I0 t:gewijzigd,t:gezet+0,b:gemaakt+0,t:gezet+0 > klaar  {"nr":2,"b":0,"c":0} | klaar L1 W3 S1 T4 M2 K0 I0 LOGMAP GELIJST t:gewijzigd,t:gezet+0 PROFIEL nieuw001,b:gemaakt+0 PROFIEL nieuw001,t:gezet+0 PROFIEL nieuw001 > klaar  {"nr":1,"b":0,"c":0} | klaar L0 W1 S1 T3 M1 K0 I0 t:gewijzigd,t:gezet+0,b:gemaakt+0,t:gezet+0 > klaar  {"nr":2,"b":0,"c":0} | klaar L0 W2 S1 T2 M2 K0 I0 t:gezet+0,b:gemaakt+0,t:gezet+0 > klaar  {"nr":2,"b":0,"c":0} | mislukt(netwerk) L0 W0 S0 T1 M0 K0 I0 t:mislukt > klaar t:gewijzigd,t:gezet+0,b:gemaakt+0,t:gezet+0 {"nr":2,"b":0,"c":0} | mislukt(storing) L0 W0 S0 T1 M0 K0 I0 t:mislukt > klaar t:gezet+0,b:gemaakt+0,t:gezet+0 {"nr":2,"b":0,"c":0} | mislukt(storing) L0 W0 S0 T1 M1 K0 I0 t:mislukt > klaar t:gewijzigd,t:gezet+0,b:gemaakt+0,t:gezet+0 {"nr":2,"b":0,"c":0} | mislukt L0 W0 S0 T1 M1 K0 I0 t:mislukt > klaar t:gewijzigd,t:gezet+0,b:gemaakt+0,t:gezet+0 {"nr":2,"b":0,"c":0} | mislukt(storing) L0 W1 S0 T1 M1 K0 I0 t:mislukt > klaar t:gewijzigd,t:gezet+0,b:gemaakt+0,t:gezet+0 {"nr":2,"b":0,"c":0} | mislukt(storing) L0 W0 S0 T1 M1 K0 I0 t:mislukt > klaar t:gezet+0,b:gemaakt+0,t:gezet+0 {"nr":2,"b":0,"c":0} | mislukt L1 W4 S0 T2 M3 K0 I0 LOGMAP GELIJST t:gewijzigd > klaar t:gezet+0 PROFIEL nieuw001,b:gemaakt+0 PROFIEL nieuw001,t:gezet+0 PROFIEL nieuw001 {"nr":1,"b":0,"c":0} | ophalen L0 W0 S0 T1 M1 K0 I0 t:mislukt > ophalen  weg | nooit geweest 412:mislukt() klaar t:mislukt,t:gezet+0,b:gemaakt+0,t:gezet+0 | nooit geweest 409:mislukt() klaar t:mislukt,t:gezet+0,b:gemaakt+0,t:gezet+0 | klaar L0 W1 S1 T3 M1 K0 I0 t:gewijzigd,t:gezet+0,b:gemaakt+0,t:gezet+0');

controle('de meting en samenstellen (AU5): de meting is vers tot een kwartier, niet meer als de klok van het apparaat versprong (ook terug) of als de app zegt dat de correctie op 0 ging (nietVers), en niet bij een nieuwe verkeerMaak; een antwoord zonder leesbare tijd meet niet, en is er dan nog geen verse meting, dan stopt de ronde (storing) in plaats van de teller te blijven schrijven; weigert het toestel bij het samenstellen de tijd, dan meet de module één keer opnieuw en geeft het daarna op met reden klok; is het venster overgenomen, dan baas', async (V) => {
  const uit = [], d = drive(), a = await toestel(d, V, P1, 'a'); await a.ronde(); const stap = async (wat) => { await a.tik([nieuw('m' + String(uit.length).padStart(2, '0'))]); if (wat) await wat(); d.geteld(); const u = await a.verstuur(); return u + ' ' + d.geteld().replace(/^.*(S\d+ T\d+).*$/, '$1') + ' ' + a.verkeer.staat().vers; };
  uit.push(await stap(), await stap(), await stap(() => { d.nu += 899000 - 1000; }), await stap(() => { d.nu += 900000; }), await stap(() => { a.afwijking += 5000; }), await stap(() => { a.afwijking -= 5000; }), await stap(() => { a.afwijking += 1500; }));
  uit.push(await stap(() => { d.nu += 900000 - 1000; }), await stap(() => { a.afwijking -= 1500; a.loopExtra -= 1000; }), await stap(() => { a.afwijking += 2000; }), await stap(() => { a.afwijking += 1999; }));
  uit.push(await stap(() => { a.verkeer.nietVers(); }), await stap(() => { a.loopExtra += 9000; }), await stap(async () => { await a.open(); await a.ronde(); }));
  /* Een antwoord zonder leesbare tijd: gezet, maar geen meting. */
  d.nu += 2000000; d.tijdweg = true; uit.push(await stap() + ' ' + a.antwoorden.slice(-1)); d.tijdweg = false; uit.push(await stap());
  /* Met een verse meting is een teller zonder tijd geen bezwaar. */
  d.tijdweg = true; uit.push(await stap() + ' ' + a.antwoorden.slice(-2).join()); d.tijdweg = false;
  /* Het toestel weigert de tijd. */
  await a.open(); await a.ronde(); const metWeiger = async (n, soort) => { const echt2 = a.venster.stelSamen; let k2 = n; a.verkeer = V.verkeerMaak({ haal: d.haal, download: d.download, wekker: d.wekker, nu: () => d.nu + a.afwijking, loop: () => d.nu, toestel: a.m.Synctoestel,
    venster: Object.assign({}, a.venster, { stelSamen: (t) => (k2-- > 0 ? Promise.reject(soort ? Object.assign(new Error('x'), { soort }) : new Error('iets anders')) : echt2(t)) }) }); await a.ronde(); await a.tik([nieuw('w' + n + (soort || 'x'))]); d.geteld();
    let u; try { u = await a.verstuur(); } catch (e) { u = 'GOOIT ' + e.message; } return u + ' ' + d.geteld().replace(/^.*(S\d+ T\d+).*$/, '$1'); };
  uit.push(await metWeiger(1, 'tijd'), await metWeiger(2, 'tijd'), await metWeiger(1, 'noodrem'), await metWeiger(1, null), await metWeiger(0, 'tijd'));
  /* Samenstellen geeft geen bestand: overgenomen is baas, iets anders is mislukt. */
  for (const reden of ['overgenomen', 'apart']) { a.verkeer = V.verkeerMaak({ haal: d.haal, download: d.download, wekker: d.wekker, nu: () => d.nu + a.afwijking, loop: () => d.nu, toestel: a.m.Synctoestel,
    venster: Object.assign({}, a.venster, { stelSamen: async () => ({ bestand: null, reden }) }) }); await a.ronde(); await a.tik([nieuw('z' + reden.slice(0, 2))]); uit.push(await a.verstuur()); }
  return uit.join(' | ');
}, 'klaar S1 T2 true | klaar S1 T1 true | klaar S1 T1 true | klaar S1 T2 true | klaar S1 T2 true | klaar S1 T2 true | klaar S1 T1 true | klaar S1 T2 true | klaar S1 T2 true | klaar S1 T2 true | klaar S1 T1 true | klaar S1 T2 true | klaar S1 T2 true | klaar S1 T2 true | mislukt(storing) S0 T1 false t:gezet | klaar S1 T2 true | klaar S1 T1 true b:gemaakt,t:gezet | klaar S1 T3 | mislukt(klok) S0 T2 | klaar S1 T3 | GOOIT iets anders S0 T1 | klaar S1 T2 | baas | mislukt');

controle('de tijd in het bestand en trage antwoorden (AU4, review 38): een toestel waarvan de klok een uur achterloopt zet toch de tijd van OneDrive in zijn bestand; de klok van de meting is die van halverwege het verzoek; duurde het verzoek tien tellen of langer (op de klok of op de loopklok), of ging de klok intussen terug, dan telt het antwoord wel maar niet als meting; is er dan geen verse meting, dan stopt de ronde met reden netwerk; met een verse meting is een traag antwoord geen bezwaar', async (V) => {
  const uit = [], tijdIn = async (d, p, nr) => { const o = await V.verkeerOntleed(d.bestanden.get('log/' + p + '/' + nr + '.json').bytes.slice().buffer); return JSON.stringify(o.bestand).match(/1[67]\d{11}/g).map((t) => +t - d.nu).filter((v, i, r) => r.indexOf(v) === i).map((v) => Math.round(v / 1000)).join('/'); };
  const d = drive(), a = await toestel(d, V, P1, 'a'); a.afwijking = -3600000; await a.ronde(); await a.tik([nieuw('aaa')]); await a.verstuur(); uit.push(await tijdIn(d, P1, 1) + ' ' + (await a.m.Syncschil.schilLees()).staat.correctie);
  const traag = async (ms, wat, eerstVers) => { const dd = drive(), x = await toestel(dd, V, P1, 'a'); x.afwijking = -3600000; await x.ronde(); if (eerstVers) { await x.tik([nieuw('eer')]); await x.verstuur(); }
    await x.tik([nieuw('aaa')]); x.antwoorden.length = 0; let keer = 0; dd.regels = [(pad) => { if (pad.startsWith('PUT ') && pad.indexOf('/wijzer/') !== -1 && !keer++) { if (wat === 'loop') x.loopExtra += ms; else if (wat === 'terug') x.afwijking -= ms; else if (wat === 'vooruit') x.afwijking += ms; else dd.nu += ms; } return null; }];
    const u = await x.verstuur() + ' ' + x.antwoorden.join(); dd.regels = []; const na = await x.verstuur(); return u + ' > ' + na + ' ' + (await x.m.Syncschil.schilLees()).staat.correctie; };
  uit.push(await traag(8000), await traag(9999), await traag(10000), await traag(3600000), await traag(12000, 'loop'), await traag(500, 'terug'), await traag(12000, 'klok', true), await traag(10000, 'vooruit'), await traag(9999, 'loop'), await traag(10000, 'loop'));
  return uit.join(' | ');
}, '0 3600000 | klaar t:gezet+3604000,b:gemaakt+3600000,t:gezet+3600000 > klaar 3600000 | klaar t:gezet+3604999,b:gemaakt+3600000,t:gezet+3600000 > klaar 3600000 | mislukt(netwerk) t:gezet > klaar 3600000 | mislukt(netwerk) t:gezet > klaar 3600000 | mislukt(netwerk) t:gezet > klaar 3600000 | mislukt(netwerk) t:gezet > klaar 3600500 | klaar b:gemaakt+3600000,t:gezet > klaar 3600000 | mislukt(netwerk) t:gezet > klaar 3590000 | klaar t:gezet+3600000,b:gemaakt+3600000,t:gezet+3600000 > klaar 3600000 | mislukt(netwerk) t:gezet > klaar 3600000');

controle('de grens van een ronde (AU5, review 38 K1): komt er tijdens het versturen steeds werk bij, dan stopt de ronde na twaalf stappen met de uitkomst verder (er mislukte niets); de volgende ronde maakt het af en er gaat niets verloren; kwam er in de twaalf stappen geen bestand aan, dan is de uitkomst mislukt', async (V) => {
  const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'), uit = []; await a.ronde(); await a.tik([nieuw('g00')]); let n = 0;
  d.regels = [async (pad) => { if (pad.startsWith('PUT ') && pad.indexOf('/log/') !== -1) await a.tik([nieuw('g' + String(++n).padStart(2, '0'))]); return null; }]; d.geteld();
  uit.push(await a.verstuur() + ' ' + d.geteld()); d.regels = []; uit.push(await a.verstuur() + ' ' + d.geteld()); await b.ronde(); uit.push(b.aantal() + ' ' + (b.zicht() === a.zicht()) + ' ' + n);
  /* Schiet de ronde niets op (de teller wordt telkens geweigerd terwijl hij het eigen nr noemt), dan is het na twaalf stappen mislukt en niet verder: anders zou het ritme zonder pauze blijven vragen (review 38b). */
  await a.tik([nieuw('g99')]); d.nu += 1000000; d.regels = [(pad) => (pad.startsWith('PUT ') && pad.indexOf('/wijzer/') !== -1 ? d.antwoord(412, {}) : null)]; d.geteld(); a.antwoorden.length = 0;
  uit.push(await a.verstuur() + ' ' + d.geteld() + ' ' + a.antwoorden.filter((x, i, r) => r.indexOf(x) === i).join() + ' ' + a.antwoorden.length); d.regels = []; uit.push(await a.verstuur());
  return uit.join(' | ');
}, 'verder L0 W0 S4 T4 M0 K0 I0 | klaar L0 W0 S1 T2 M0 K0 I0 | 5 true 4 | mislukt L0 W12 S0 T12 M12 K0 I0 t:gewijzigd 12 | klaar');

controle('één ding tegelijk (AU6): ophalen en versturen lopen nooit door elkaar; wie iets vraagt terwijl er iets loopt komt erna; wie hetzelfde vraagt als wat al loopt of wacht krijgt die uitkomst; een venster dat de baas niet is verstuurt niets; wordt het tijdens het versturen overgenomen, dan baas; na een ronde die met een fout eindigde loopt de volgende gewoon', async (V) => {
  const uit = [], d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'); await vul(b, 3, 'b'); await a.ronde(); await a.tik([nieuw('aaa')]); await vul(b, 2, 'c'); d.geteld();
  const o1 = a.verkeer.ophaalRonde(), v1 = a.verkeer.verstuurRonde(), o2 = a.verkeer.ophaalRonde(), v2 = a.verkeer.verstuurRonde(), bezig = a.verkeer.staat().bezig; const us = await Promise.all([o1, v1, o2, v2]);
  const soort = d.verzoeken.map((p) => (p.startsWith('PUT ') ? 'S' : 'O')).join('').replace(/O+/g, 'O').replace(/S+/g, 'S'); uit.push(bezig + ' ' + (o1 === o2) + (v1 === v2) + ' ' + us.map((u) => u.uitkomst).join() + ' ' + soort + ' ' + a.verkeer.staat().bezig + ' ' + d.geteld());
  const v3 = a.verkeer.verstuurRonde(), o3 = a.verkeer.ophaalRonde(); await a.tik([nieuw('aab')]); await Promise.all([v3, o3]); uit.push(d.verzoeken.map((p) => (p.startsWith('PUT ') ? 'S' : 'O')).join('').replace(/O+/g, 'O').replace(/S+/g, 'S')); d.geteld();
  /* Niet de baas, en overgenomen tijdens het versturen. */
  await a.tik([nieuw('aac')]); let over = null; d.regels = [async (pad) => { if (pad.startsWith('PUT ') && !over) { over = a.m.Syncschil.schilVenster({ profiel: P1, straks: () => {} }).naarVoren(); await over; await rust(); } return null; }];
  const tijdens = await a.verstuur(); d.regels = []; d.geteld(); uit.push(tijdens + ' ' + await a.verstuur() + ' ' + await a.ronde() + ' ' + d.geteld());
  /* Met een seintje weet het oude venster het al vóór het antwoord verwerkt wordt: ook dan baas, zonder fout. */
  const e = await toestel(d, V, 'eeeeeee5', 'e', true); await e.ronde(); await e.tik([nieuw('eee')]); let over2 = null;
  d.regels = [async (pad) => { if (pad.startsWith('PUT ') && !over2) { over2 = e.m.Syncschil.schilVenster({ profiel: 'eeeeeee5', straks: () => {} }).naarVoren(); await over2; await rust(); } return null; }];
  let ue; try { ue = await e.verstuur(); } catch (fout2) { ue = 'GOOIT ' + fout2.message; } d.regels = []; uit.push(ue);
  /* Zegt het plan herstel (er staat iets apart), dan stopt de ronde met die uitkomst, zonder verzoek (stap 5b-3). */
  const h = await toestel(d, V, 'fffffff6', 'f'); await h.tik([nieuw('fff')]); const st = (await h.m.Syncschil.schilLees()).staat; await h.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['laag', 'zzz', 'kapot']], weg: [] });
  await h.open(); await h.ronde(); d.geteld(); uit.push(await h.verstuur() + ' ' + d.geteld());
  /* Een ronde die met een fout eindigt, houdt de rij niet vast. */
  const c = await toestel(d, V, P3, 'c'); const echtPlan = c.verkeer; let gooi = true; c.verkeer = V.verkeerMaak({ haal: d.haal, download: d.download, wekker: d.wekker, venster: c.venster, nu: () => d.nu, loop: () => d.nu,
    toestel: Object.assign({}, c.m.Synctoestel, { toestelOphaalPlan: (t, l, w) => { if (gooi) { gooi = false; throw new Error('stuk'); } return c.m.Synctoestel.toestelOphaalPlan(t, l, w); } }) });
  let fout; try { await c.verkeer.ophaalRonde(); fout = 'geen fout'; } catch (e) { fout = e.message; } uit.push(fout + ' ' + c.verkeer.staat().bezig + ' ' + await c.ronde() + ' ' + await c.verstuur());
  return uit.join(' | ');
}, 'true truetrue klaar,klaar,klaar,klaar OS false L1 W1 S1 T2 M0 K2 I2 | SO | baas baas baas L0 W0 K0 I0 | baas | ophalen L1 W3 S0 T0 M1 K0 I0 LOGMAP GELIJST | stuk false klaar klaar');

/* Het ritme los van de module: een nagebootst verkeer dat bijhoudt wanneer welke ronde gevraagd werd (O ophalen, V versturen, N nu bij wegklikken, met de
   tel sinds het begin) en de uitkomst geeft die de test klaarzet ('hang': de ronde komt nooit terug; 'gooi': hij eindigt met een fout). */
function ritmeMet(V, zonder) {
  const d = { nu: KT, wekkers: [] }, o = { zichtbaar: true, online: true, mobiel: false, gemeld: [], max: 0 }, f = { log: [], uit: { O: [], V: [], N: [], H: [], T: [], B: [], R: [] }, klaar: 0 };
  const geef = (soort, rij) => { f.log.push(soort + (d.nu - KT) / 1000); const u = f.uit[rij || soort].length ? f.uit[rij || soort].shift() : { uitkomst: soort === 'N' ? 'niets' : 'klaar', reden: '', wachtTot: 0 };
    if (u && typeof u.straks === 'function') u.straks();
    return u === 'hang' ? new Promise(() => {}) : u === 'gooi' ? Promise.reject(new Error('stuk')) : Promise.resolve(Object.assign({ reden: '', wachtTot: 0 }, u)); };
  f.ophaalRonde = () => geef('O'); f.verstuurRonde = () => geef('V'); f.verstuurNu = () => geef('N'); f.herstelRonde = (toch) => geef(toch ? 'T' : 'H'); f.klaarzetten = async () => { f.klaar++; return false; };
  /* De vraag om een basis (B, op een telefoon Bt) komt alleen in het logboek als de test er een uitkomst voor klaarzette. */
  f.ruimAlsNodig = () => (f.uit.R.length ? geef('R') : Promise.resolve({ uitkomst: 'niet', reden: 'tijd', weg: 0, wachtTot: 0 }));
  f.basisAlsNodig = (telefoon) => (f.uit.B.length ? geef(telefoon ? 'Bt' : 'B', 'B') : Promise.resolve({ uitkomst: 'niet', reden: 'tijd', nr: 0, wachtTot: 0 }));
  d.wekker = (fn, ms) => { const w = { fn, ms, op: d.nu + ms, af: false }; d.wekkers.push(w); return () => { w.af = true; }; };
  const open = () => d.wekkers.filter((w) => !w.af);
  const keuze = { verkeer: f, nu: () => d.nu, wekker: d.wekker, zichtbaar: () => o.zichtbaar, online: () => o.online, mobiel: () => o.mobiel, meld: (st) => o.gemeld.push(st) };
  if (zonder) zonder(keuze);
  const r = V.verkeerRitme(keuze);
  /* De klok loopt `tellen` verder; elke wekker gaat af op zijn tijd. */
  const loop = async (tellen) => { const tot = d.nu + tellen * 1000; await rust(); o.max = Math.max(o.max, open().length);
    for (;;) { const w = open().filter((x) => x.op <= tot).sort((a, b) => a.op - b.op)[0]; if (!w) break; d.nu = Math.max(d.nu, w.op); w.af = true; w.fn(); await rust(); o.max = Math.max(o.max, open().length); }
    d.nu = tot; await rust(); };
  return { d, f, o, r, loop, open, log: () => f.log.splice(0).join(' '), zet: (soort, ...us) => { for (const u of us) f.uit[soort].push(typeof u === 'string' && u !== 'hang' && u !== 'gooi' ? { uitkomst: u.split(':')[0], reden: u.split(':')[1] || '' } : u); } };
}

controle('verder onder een nieuwe id (AW1 tot AW4): de wijzer van de oude id wordt goedgezet op het hoogste nr dat er zonder gaten staat (hoger, lager, of aangemaakt als hij er niet is en er iets te noemen valt), met zijn eTag als voorwaarde; hoogste is het hoogste nr dat er staat, ook na een gat; vreemde namen in de map tellen niet; lukt het lezen van de wijzer, de lijst (ook een latere pagina) of het schrijven niet, of veranderde de wijzer intussen, dan mislukt de ronde en blijft het toestel zoals het was; daarna wisselt het toestel en gaat het werk onder de nieuwe id weg; een id die niet kan: mislukt en de volgende ronde kiest een andere; zonder eigen keuze komt de id uit de toevalsbron', async (V) => {
  const uit = [], wz = (d, p) => (d.bestanden.has('wijzer/' + p + '.json') ? new TextDecoder().decode(d.bestanden.get('wijzer/' + p + '.json').bytes).replace(/,"t":\d+/, ',t') : 'weg');
  const lijstStuk = (pad) => (pad.indexOf('log/' + P1 + ':/children') !== -1 ? 'gooi' : null);
  /* Een toestel dat gestopt is (zijn wijzer noemt meer dan het heeft), met de lijst nog onbereikbaar; daarna de stand op OneDrive zoals de sync hem wil. */
  const gestopt = async (wijzerNr, nrs) => { const d = drive(), a = await toestel(d, V, P1, 'a'); await a.ronde(); await a.tik([nieuw('aaa')]); await a.verstuur(); await a.tik([nieuw('aab')]); d.nu += 1000000;
    d.zet('wijzer/' + P1 + '.json', '{"nr":9}'); d.regels = [lijstStuk]; const eerst = await a.verstuur(); d.regels = [];
    if (wijzerNr === null) d.bestanden.delete('wijzer/' + P1 + '.json'); else d.zet('wijzer/' + P1 + '.json', JSON.stringify({ nr: wijzerNr }));
    for (const n of nrs) d.zet('log/' + P1 + '/' + n + '.json', 'x'); d.geteld(); a.antwoorden.length = 0; return { d, a, eerst }; };
  const na = async (x, u) => { await x.a.venster.bewaard(); const g = ((await x.a.m.Syncschil.schilLees()).gelezen.find((p) => p[0] === P1) || [])[1]; return u + ' ' + x.a.ST.toestelStaat(x.a.t()).profiel + ' wijzer ' + wz(x.d, P1) + ' gelezen ' + (g ? g.nr + '-' + g.tot + (g.etag === (x.d.bestanden.get('wijzer/' + P1 + '.json') || {}).etag ? ' eTag klopt' : ' eTag ' + JSON.stringify(g.etag)) : 'geen') + ' ' + x.d.verzoeken.filter((p) => p.startsWith('PUT wijzer/' + P1)).length + 'x geschreven, ' + x.d.verzoeken.filter((p) => p.indexOf(P1) !== -1).length + ' verzoeken'; };
  const probeer = async (wijzerNr, nrs, regel) => { const x = await gestopt(wijzerNr, nrs); if (regel) x.d.regels = [regel(x.d)]; const u = await x.a.verstuur(); const r = await na(x, u); x.d.regels = []; x.d.geteld(); return regel ? r + ' > ' + await na(x, await x.a.verstuur()) : r; };
  { const x = await gestopt(3, [2, 3]); uit.push('de lijst lukt niet:' + x.eerst + ' ' + x.a.ST.toestelStaat(x.a.t()).profiel.replace(P1, 'oud')); }
  uit.push('gelijk:' + await probeer(3, [2, 3]), 'achter:' + await probeer(3, [2, 3, 4, 5]), 'te hoog:' + await probeer(7, [2, 3]), 'gat:' + await probeer(7, [2, 4]), 'nietTeLezen:' + await probeer('x', [2]));
  uit.push('geen wijzer:' + await probeer(null, [2]));
  { const x = await gestopt(3, [2, 3]); x.d.vreemd = [{ name: 'x.json' }, { name: '04.json' }, { name: '0.json' }, { name: '4.txt' }, { name: 5 }, null, { name: '99999999999999999999.json' }]; uit.push('vreemde namen:' + await na(x, await x.a.verstuur())); }
  { const x = await gestopt(3, []); for (let n = 2; n <= 250; n++) x.d.zet('log/' + P1 + '/' + n + '.json', 'x'); x.d.pagina = 100; x.d.geteld(); uit.push('drie pagina\'s:' + await na(x, await x.a.verstuur())); }
  /* Het eerste bestand is van OneDrive weg: aaneen begint bij wat dit toestel bevestigd weet. En: geen wijzer en niets te noemen, dan komt er geen. */
  { const x = await gestopt(3, [2, 3]); x.d.bestanden.delete('log/' + P1 + '/1.json'); uit.push('begin weg:' + await na(x, await x.a.verstuur())); }
  { const d = drive(), a = await toestel(d, V, P1, 'a'); await a.ronde(); await a.tik([nieuw('aaa')]); d.zet('wijzer/' + P1 + '.json', '{"nr":9}'); d.regels = [lijstStuk]; await a.verstuur(); d.regels = []; d.bestanden.delete('wijzer/' + P1 + '.json'); d.geteld(); uit.push('niets te noemen:' + await na({ d, a }, await a.verstuur())); }
  /* De map lijkt leeg (een 404, dat kan ook een storing zijn): de wijzer gaat dan niet omlaag; omhoog en aanmaken kan dan ook niet. */
  { const x = await gestopt(7, [2, 3]); x.d.regels = [(pad) => (pad.indexOf('log/' + P1 + ':/children') !== -1 ? x.d.antwoord(404, {}) : null)]; uit.push('lege lijst:' + await na(x, await x.a.verstuur())); }
  { const x = await gestopt(0, []); x.d.regels = [(pad) => (pad.indexOf('log/' + P1 + ':/children') !== -1 ? x.d.antwoord(404, {}) : null)]; uit.push('lege lijst, wijzer te laag:' + await na(x, await x.a.verstuur())); }
  /* Eén keer een lege lijst (een storing): hij wordt opnieuw gevraagd, en dan telt wat er staat. */
  { const x = await gestopt(null, [2]); let keer = 0; x.d.regels = [(pad) => (pad.indexOf('log/' + P1 + ':/children') !== -1 && !keer++ ? x.d.antwoord(404, {}) : null)]; uit.push('één keer leeg:' + await na(x, await x.a.verstuur())); }
  const bij = (stuk, wat) => (d) => (pad) => (pad.indexOf(stuk) !== -1 ? wat(d) : null);
  uit.push('eTag lezen mislukt:' + await probeer(3, [2, 3, 4], bij('wijzer/' + P1 + '.json?$select=id,eTag', (d) => d.antwoord(500, {}))));
  uit.push('eTag lezen zonder antwoord:' + await probeer(3, [2, 3, 4], bij('wijzer/' + P1 + '.json?$select=id,eTag', () => 'gooi')), 'eTag met een fout:' + await probeer(3, [2, 3, 4], bij('wijzer/' + P1 + '.json?$select=id,eTag', (d) => d.antwoord(500, { eTag: 'e1' }))), 'eTag die geen tekst is:' + await probeer(3, [2, 3, 4], bij('wijzer/' + P1 + '.json?$select=id,eTag', (d) => d.antwoord(200, { eTag: 5 }))));
  uit.push('wijzer lezen mislukt:' + await probeer(3, [2, 3, 4], (d) => (pad) => (!pad.startsWith('PUT ') && pad.endsWith('wijzer/' + P1 + '.json:/content') ? 'gooi' : null)));
  uit.push('tweede pagina mislukt:' + await (async () => { const x = await gestopt(3, [2, 3, 4]); x.d.pagina = 2; x.d.regels = [(pad) => (pad.startsWith('https://volgende/log') ? x.d.antwoord(503, {}) : null)]; const u = await na(x, await x.a.verstuur()); x.d.regels = []; x.d.nu += 1000000; return u + ' > ' + await na(x, await x.a.verstuur()); })());
  uit.push('schrijven mislukt:' + await probeer(3, [2, 3, 4], (d) => (pad) => (pad.startsWith('PUT ') && pad.indexOf('wijzer/' + P1 + '.json:/content') !== -1 ? d.antwoord(500, {}) : null)));
  /* De dubbelganger schreef intussen zelf: de voorwaarde houdt niet, er wordt niet gewisseld; de volgende ronde ziet de nieuwe stand. */
  uit.push('intussen veranderd:' + await probeer(3, [2, 3, 4], (d) => { let keer = 0; return (pad) => { if (pad.indexOf('log/' + P1 + ':/children') !== -1 && !keer++) { d.zet('log/' + P1 + '/5.json', 'x'); d.zet('wijzer/' + P1 + '.json', '{"nr":5}'); } return null; }; }));
  /* Een id die niet kan (de eigen, een ongeldige): mislukt; de volgende ronde kiest de volgende. */
  for (const fout of [P1, 'Te lang en fout']) { const x = await gestopt(3, [2, 3]); let keer = 0; const echt = x.d.profiel; x.d.profiel = () => (keer++ ? echt() : fout); const u = await na(x, await x.a.verstuur()); uit.push('id kan niet:' + u + ' > ' + await na(x, await x.a.verstuur())); }
  /* Het venster raakte de baas kwijt tijdens het kijken. */
  { const x = await gestopt(3, [2, 3]); x.d.regels = [(pad) => { if (pad.indexOf('log/' + P1 + ':/children') !== -1) x.a.venster.staat = ((echt) => () => Object.assign({}, echt(), { baas: false }))(x.a.venster.staat); return null; }]; uit.push('geen baas meer:' + await na(x, await x.a.verstuur())); }
  /* De wissel zelf gooit: was het venster de baas niet meer, dan baas; een andere fout dan een id die niet kan gaat door. */
  for (const soort of ['baas', 'stuk']) { const x = await gestopt(3, [2, 3]); const echt = x.a.venster.staat; let weg = false; x.a.venster.staat = () => Object.assign({}, echt(), weg ? { baas: false } : {});
    x.a.bespied.toestelNieuweId = () => { if (soort === 'baas') weg = true; throw new Error('stuk'); }; uit.push('de wissel gooit (' + soort + '):' + await x.a.verstuur().catch((e) => 'gooit ' + e.message)); }
  /* Zonder eigen keuze: een geldige id uit de toevalsbron, elke keer een andere. */
  const ids = []; for (let n = 0; n < 3; n++) { const x = await gestopt(3, [2, 3]); x.a.verkeer = V.verkeerMaak({ haal: x.d.haal, download: x.d.download, wekker: x.d.wekker, venster: x.a.venster, nu: () => x.d.nu, loop: () => x.d.nu, toestel: x.a.m.Synctoestel }); await x.a.verkeer.ophaalRonde(); await x.a.verkeer.verstuurRonde(); ids.push(x.a.ST.toestelStaat(x.a.t()).profiel); }
  uit.push('toeval:' + ids.every((p) => /^[a-z1-9]{8}$/.test(p) && p !== P1) + ' ' + new Set(ids).size);
  return uit.join(' | ');
}, 'de lijst lukt niet:mislukt(netwerk) oud | gelijk:klaar nieuw001 wijzer {"nr":3} gelezen 1-3 eTag klopt 0x geschreven, 4 verzoeken | achter:klaar nieuw001 wijzer {"nr":5,t,"b":0,"c":0} gelezen 1-5 eTag klopt 1x geschreven, 5 verzoeken | te hoog:klaar nieuw001 wijzer {"nr":3,t,"b":0,"c":0} gelezen 1-3 eTag klopt 1x geschreven, 5 verzoeken | gat:klaar nieuw001 wijzer {"nr":2,t,"b":0,"c":0} gelezen 1-4 eTag klopt 1x geschreven, 5 verzoeken | nietTeLezen:klaar nieuw001 wijzer {"nr":2,t,"b":0,"c":0} gelezen 1-2 eTag klopt 1x geschreven, 5 verzoeken | geen wijzer:klaar nieuw001 wijzer {"nr":2,t,"b":0,"c":0} gelezen 1-2 eTag klopt 1x geschreven, 3 verzoeken | vreemde namen:klaar nieuw001 wijzer {"nr":3} gelezen 1-3 eTag klopt 0x geschreven, 4 verzoeken | drie pagina\'s:klaar nieuw001 wijzer {"nr":250,t,"b":0,"c":0} gelezen 1-250 eTag klopt 1x geschreven, 7 verzoeken | begin weg:klaar nieuw001 wijzer {"nr":3} gelezen 1-3 eTag klopt 0x geschreven, 4 verzoeken | niets te noemen:klaar nieuw001 wijzer weg gelezen 0-0 eTag "" 0x geschreven, 3 verzoeken | lege lijst:klaar nieuw001 wijzer {"nr":7} gelezen 1-1 eTag klopt 0x geschreven, 5 verzoeken | lege lijst, wijzer te laag:klaar nieuw001 wijzer {"nr":1,t,"b":0,"c":0} gelezen 1-1 eTag klopt 1x geschreven, 6 verzoeken | één keer leeg:klaar nieuw001 wijzer {"nr":2,t,"b":0,"c":0} gelezen 1-2 eTag klopt 1x geschreven, 4 verzoeken | eTag lezen mislukt:mislukt(storing) aaaaaaa1 wijzer {"nr":3} gelezen geen 0x geschreven, 2 verzoeken > klaar nieuw001 wijzer {"nr":4,t,"b":0,"c":0} gelezen 1-4 eTag klopt 1x geschreven, 5 verzoeken | eTag lezen zonder antwoord:mislukt(netwerk) aaaaaaa1 wijzer {"nr":3} gelezen geen 0x geschreven, 2 verzoeken > klaar nieuw001 wijzer {"nr":4,t,"b":0,"c":0} gelezen 1-4 eTag klopt 1x geschreven, 5 verzoeken | eTag met een fout:mislukt(storing) aaaaaaa1 wijzer {"nr":3} gelezen geen 0x geschreven, 2 verzoeken > klaar nieuw001 wijzer {"nr":4,t,"b":0,"c":0} gelezen 1-4 eTag klopt 1x geschreven, 5 verzoeken | eTag die geen tekst is:mislukt aaaaaaa1 wijzer {"nr":3} gelezen geen 0x geschreven, 2 verzoeken > klaar nieuw001 wijzer {"nr":4,t,"b":0,"c":0} gelezen 1-4 eTag klopt 1x geschreven, 5 verzoeken | wijzer lezen mislukt:mislukt(netwerk) aaaaaaa1 wijzer {"nr":3} gelezen geen 0x geschreven, 1 verzoeken > klaar nieuw001 wijzer {"nr":4,t,"b":0,"c":0} gelezen 1-4 eTag klopt 1x geschreven, 5 verzoeken | tweede pagina mislukt:wacht aaaaaaa1 wijzer {"nr":3} gelezen geen 0x geschreven, 5 verzoeken > klaar nieuw001 wijzer {"nr":4,t,"b":0,"c":0} gelezen 1-4 eTag klopt 1x geschreven, 11 verzoeken | schrijven mislukt:mislukt(storing) aaaaaaa1 wijzer {"nr":3} gelezen geen 1x geschreven, 5 verzoeken > klaar nieuw001 wijzer {"nr":4,t,"b":0,"c":0} gelezen 1-4 eTag klopt 1x geschreven, 5 verzoeken | intussen veranderd:mislukt aaaaaaa1 wijzer {"nr":5} gelezen geen 1x geschreven, 7 verzoeken > klaar nieuw001 wijzer {"nr":5} gelezen 1-5 eTag klopt 0x geschreven, 4 verzoeken | id kan niet:mislukt aaaaaaa1 wijzer {"nr":3} gelezen geen 0x geschreven, 4 verzoeken > klaar nieuw001 wijzer {"nr":3} gelezen 1-3 eTag klopt 0x geschreven, 8 verzoeken | id kan niet:mislukt aaaaaaa1 wijzer {"nr":3} gelezen geen 0x geschreven, 4 verzoeken > klaar nieuw001 wijzer {"nr":3} gelezen 1-3 eTag klopt 0x geschreven, 8 verzoeken | geen baas meer:baas aaaaaaa1 wijzer {"nr":3} gelezen geen 0x geschreven, 4 verzoeken | de wissel gooit (baas):baas | de wissel gooit (stuk):gooit stuk | toeval:true 3');

controle('twee toestellen onder dezelfde id (AW, eigenschap): het tweede merkt het bij zijn eerste verstuurronde, gaat in die ronde verder onder een nieuwe id en verstuurt zijn werk; het eerste werkt gewoon door; een derde toestel dat alles ophaalt toont hetzelfde als de twee, en zij als elkaar; de wijzer van de oude id blijft van het eerste', async (V) => {
  const uit = [], d = drive(), a = await toestel(d, V, P1, 'a'), k = await toestel(d, V, P1, 'k'), c = await toestel(d, V, P3, 'c');
  await a.ronde(); await a.tik([nieuw('aaa')]); uit.push('a:' + await a.verstuur());
  await k.ronde(); await k.tik([nieuw('kkk')]); d.geteld(); uit.push('k:' + await k.verstuur() + ' ' + k.ST.toestelStaat(k.t()).profiel + ' ' + d.geteld().replace(/ K\d+ I\d+$/, ''));
  await a.tik([nieuw('aab')]); uit.push('a:' + await a.verstuur() + ' ' + a.ST.toestelStaat(a.t()).profiel.replace(P1, 'oud')); await k.tik([nieuw('kkl')]); uit.push('k:' + await k.verstuur());
  for (let n = 0; n < 2; n++) for (const x of [a, k, c]) await x.ronde();
  uit.push(a.ids(), String(a.zicht() === c.zicht() && k.zicht() === c.zicht()), 'wijzers ' + Array.from(d.bestanden.keys()).filter((p) => p.startsWith('wijzer/')).map((p) => p.slice(7, -5).replace(P1, 'oud') + new TextDecoder().decode(d.bestanden.get(p).bytes).replace(/,"t":\d+/, '')).join(' '));
  return uit.join(' | ');
}, 'a:klaar | k:klaar nieuw001 L1 W2 S1 T2 M1 K0 I0 LOGMAP GELIJST | a:klaar oud | k:klaar | aaa,aab,kkk,kkl | true | wijzers oud{"nr":2,"b":0,"c":0} nieuw001{"nr":2,"b":0,"c":0}');

controle('de eigen wijzer is verdwenen (AY1 tot AY4): vindt een schrijfactie de eigen wijzer niet, dan vraagt de verstuurronde om eerst op te halen; staat hij in de lijst, dan was het een hapering en gaat alles gewoon door; staat hij er niet maar de eigen logbestanden wel, dan maakt de volgende verstuurronde hem opnieuw aan; zijn die ook weg, dan is de uitkomst mislukt met reden wijzer, zonder verzoek, tot hij terug is; lukt het kijken of het aanmaken niet, dan later opnieuw; zolang dit speelt verstuurt verstuurNu niets', async (V) => {
  const uit = [], wz = (d, p) => (d.bestanden.has('wijzer/' + p + '.json') ? new TextDecoder().decode(d.bestanden.get('wijzer/' + p + '.json').bytes).replace(/,"t":\d+/, ',t') : 'weg');
  const begin = async () => { const d = drive(), a = await toestel(d, V, P1, 'a'), c = await toestel(d, V, P3, 'c'); await c.ronde(); await c.tik([nieuw('caa')]); await c.verstuur(); await a.ronde(); await a.tik([nieuw('aaa')]); await a.verstuur(); await a.tik([nieuw('aab')]); d.nu += 1000; d.geteld(); return { d, a, c }; };
  const stap = async (x, wat) => { const u = wat === 'O' ? (await x.a.verkeer.ophaalRonde()).uitkomst : await x.a.verstuur(); return u + '[' + x.a.verkeer.staat().wijzer + '] ' + x.d.geteld().replace(/ K\d+ I\d+$/, '').replace(/ M\d+/, ''); };
  const eind = async (x) => { await x.c.ronde(); await x.c.ronde(); return x.c.ids() + ' wijzer ' + wz(x.d, P1); };
  { const x = await begin(); x.d.bestanden.delete('wijzer/' + P1 + '.json'); uit.push('weg, bestanden staan er:' + await stap(x, 'V') + ' > ' + await stap(x, 'V') + ' > ' + await stap(x, 'O') + ' > ' + await stap(x, 'V') + ' > ' + await eind(x)); }
  { const x = await begin(); x.d.regels = [(pad) => (pad.endsWith('wijzer/' + P1 + '.json?$select=id,eTag') ? x.d.antwoord(404, {}) : null), (pad) => (pad.startsWith('PUT ') && pad.indexOf('wijzer/') !== -1 ? x.d.antwoord(412, {}) : null)]; const v = await stap(x, 'V'); x.d.regels = []; uit.push('een hapering:' + v + ' > ' + await stap(x, 'O') + ' > ' + await stap(x, 'V') + ' > ' + await eind(x)); }
  { const x = await begin(); x.d.bestanden.delete('wijzer/' + P1 + '.json'); const v0 = await stap(x, 'V'); for (const p of Array.from(x.d.bestanden.keys())) if (p.indexOf(P1) !== -1) x.d.bestanden.delete(p); const v = v0 + ' > ' + await stap(x, 'O') + ' > ' + await stap(x, 'V') + ' > ' + await stap(x, 'V'); x.d.zet('wijzer/' + P1 + '.json', '{"nr":1}'); uit.push('de map is weg:' + v + ' > ' + await stap(x, 'O')); }
  { const x = await begin(); x.d.bestanden.delete('wijzer/' + P1 + '.json'); await stap(x, 'V'); x.d.regels = [(pad) => (pad.indexOf('log/' + P1 + ':/children') !== -1 ? x.d.antwoord(500, {}) : null)]; const o = await stap(x, 'O'); x.d.regels = []; const nu2 = (await x.a.verkeer.verstuurNu()).uitkomst; await stap(x, 'O');
    x.d.regels = [(pad) => (pad.startsWith('PUT ') && pad.indexOf('wijzer/') !== -1 ? x.d.antwoord(500, {}) : null)]; const v = await stap(x, 'V'); x.d.regels = []; uit.push('kijken en aanmaken mislukt:' + o + ' ' + nu2 + ' > ' + v + ' > ' + await stap(x, 'V')); }
  /* De eigen logmap lijkt één keer leeg (een storing): opnieuw gevraagd, dus aanmaken en niet weg. */
  { const x = await begin(); x.d.bestanden.delete('wijzer/' + P1 + '.json'); await stap(x, 'V'); let keer = 0; x.d.regels = [(pad) => (pad.indexOf('log/' + P1 + ':/children') !== -1 && !keer++ ? x.d.antwoord(404, {}) : null)]; uit.push('één keer leeg:' + await stap(x, 'O')); }
  /* Er staat een bestand klaar met zijn vorm, maar de wijzer is vermist: verstuurNu verstuurt niets (review 40 K4). */
  { const x = await begin(); x.d.bestanden.delete('wijzer/' + P1 + '.json'); await stap(x, 'V'); await x.a.tik([nieuw('aac')]); await x.a.venster.stelSamen(x.d.nu); const klaar = await x.a.verkeer.klaarzetten(); x.d.geteld();
    uit.push('wegklikken terwijl de wijzer vermist is:' + klaar + ' ' + (await x.a.verkeer.verstuurNu()).uitkomst + ' ' + x.d.verzoeken.length); }
  /* Hij is er intussen toch (een ander schreef hem): alleen aanmaken geeft 409, de module leest hem en gaat door. */
  { const x = await begin(); x.d.bestanden.delete('wijzer/' + P1 + '.json'); await stap(x, 'V'); await stap(x, 'O'); x.d.zet('wijzer/' + P1 + '.json', '{"nr":1}'); uit.push('toch terug:' + await stap(x, 'V') + ' ' + x.a.antwoorden.slice(-4).join() + ' > ' + await eind(x)); }
  /* Na herstel begint het opnieuw. */
  { const x = await begin(); x.d.bestanden.delete('wijzer/' + P1 + '.json'); await stap(x, 'V'); for (const p of Array.from(x.d.bestanden.keys())) if (p.indexOf(P1) !== -1) x.d.bestanden.delete(p); await stap(x, 'O'); const voor = x.a.verkeer.staat().wijzer; const st = (await x.a.m.Syncschil.schilLees()).staat; await x.a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'profiel', 5]], weg: [] });
    const nv = x.a.m.Syncschil.schilVenster({ profiel: P1, meld: () => {}, straks: () => {} }); await nv.naarVoren(); Object.assign(x.a.venster, nv); uit.push('na herstel:' + voor + ' ' + (await x.a.verkeer.herstelRonde()).uitkomst + '[' + x.a.verkeer.staat().wijzer + ']'); }
  return uit.join(' | ');
}, 'weg, bestanden staan er:ophalen[vermist] L0 W0 S1 T1 > ophalen[vermist] L0 W0 > klaar[aanmaken] L1 W0 K0 I0 LOGMAP GELIJST > klaar[] L0 W0 S0 T1 > aaa,aab,caa wijzer {"nr":2,t,"b":0,"c":0} | een hapering:ophalen[vermist] L0 W0 S1 T1 > klaar[] L1 W0 > klaar[] L0 W0 S0 T1 > aaa,aab,caa wijzer {"nr":2,t,"b":0,"c":0} | de map is weg:ophalen[vermist] L0 W0 S1 T1 > klaar[weg] L1 W0 K0 I0 LOGMAP GELIJST > mislukt(wijzer)[weg] L0 W0 > mislukt(wijzer)[weg] L0 W0 > klaar[] L1 W1 | kijken en aanmaken mislukt:klaar[vermist] L1 W0 K0 I0 LOGMAP GELIJST niets > mislukt(storing)[aanmaken] L0 W0 S0 T1 > klaar[] L0 W0 S0 T1 | één keer leeg:klaar[aanmaken] L1 W0 K0 I0 LOGMAP GELIJST | wegklikken terwijl de wijzer vermist is:true niets 0 | toch terug:klaar[] L0 W1 S0 T2 b:gemaakt+0,t:mislukt,t:gewijzigd,t:gezet+0 > aaa,aab,caa wijzer {"nr":2,t,"b":0,"c":0} | na herstel:weg klaar[]');

controle('herstel (AX1 tot AX4): staat er iets apart, dan herstelt de verstuurronde het toestel en vraagt hij daarna om eerst op te halen; daarna gaat wat wachtte onder de nieuwe id weg en toont elk toestel hetzelfde; is het toestel niet te lezen, dan doet herstelRonde hetzelfde (een gewone ronde zegt baas); een bestand dat klaarstond wordt eerst onder zijn eigen id en nr aangemaakt en gaat dan niet opzij, behalve als er iets anders staat of het na een gat komt; de wijzer van de oude id wordt goedgezet, behalve als de oude id onbekend is; lukt een stap niet, dan verandert er niets; de rem: na twee keer binnen een dag rem, tot toch; valt er niets te herstellen: niets', async (V) => {
  const uit = [], PH = 'hhhhhhh8';
  const wz = (d, p) => (d.bestanden.has('wijzer/' + p + '.json') ? new TextDecoder().decode(d.bestanden.get('wijzer/' + p + '.json').bytes).replace(/,"t":\d+/, ',t') : 'weg');
  const voer = async (h, zet, weg) => { const st = (await h.m.Syncschil.schilLees()).staat; await h.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet, weg: weg || [] }); };
  const opToestel = async (h) => { await h.venster.bewaard(); const i = await h.m.Syncschil.schilLees(); return h.ST.toestelStaat(h.t()).profiel + ' opzij ' + i.opzij.length + ' hersteld ' + (i.staat.hersteld || []).length + ' wacht ' + h.ST.toestelStaat(h.t()).wachtend; };
  /* Een toestel dat één item verstuurd heeft en één item heeft wachten (of klaarstaan). */
  const begin = async (klaarstaan) => { const d = drive(), h = await toestel(d, V, PH, 'h'), c = await toestel(d, V, P3, 'c'); await h.ronde(); await h.tik([nieuw('haa')]); await h.verstuur(); await h.tik([nieuw('hab')]);
    if (klaarstaan) { await h.venster.stelSamen(h.ST.toestelVerstuurPlan(h.t(), { klok: d.nu, vers: true }).tijdOneDrive); } d.nu += 1000000; d.geteld(); h.antwoorden.length = 0; return { d, h, c }; };
  const eind = async (x) => { for (let n = 0; n < 2; n++) { await x.h.ronde(); await x.h.verstuur(); await x.c.ronde(); } return x.h.ids() + ' ' + (x.h.zicht() === x.c.zicht()) + ' wijzer ' + wz(x.d, PH); };
  /* Er staat iets apart: de verstuurronde herstelt. */
  { const x = await begin(false); await voer(x.h, [['laag', 'zzz', 'kapot']]); await x.h.open(); await x.h.ronde(); x.d.geteld(); const u = await x.h.verstuur(); uit.push('apart:' + u + ' ' + await opToestel(x.h) + ' ' + x.d.geteld().replace(/ K\d+ I\d+$/, '') + ' > ' + await eind(x)); }
  /* Het toestel is niet te lezen: een gewone ronde zegt baas, herstelRonde herstelt. De oude id is onbekend: geen verzoek. */
  const stuk = async (x) => { await voer(x.h, [['staat', 'profiel', 5]]); await x.h.open(); x.d.geteld(); };
  const her = async (x, toch) => { const u = await x.h.verkeer.herstelRonde(toch); return u.uitkomst + (u.reden ? '(' + u.reden + ')' : ''); };
  { const x = await begin(false); await stuk(x); const gewoon = await x.h.verstuur() + ' ' + (await x.h.verkeer.ophaalRonde()).uitkomst + ' ' + x.h.venster.staat().nietTeLezen; const u = await her(x);
    uit.push('niet te lezen:' + gewoon + ' ' + u + ' ' + await opToestel(x.h) + ' ' + x.d.verzoeken.length + ' verzoeken ' + x.h.venster.staat().nietTeLezen + ' > ' + await eind(x)); }
  /* Een bestand stond klaar: het wordt eerst aangemaakt en gaat dan niet opzij. */
  const klaar = async (vooraf, regel) => { const x = await begin(true); await stuk(x); if (vooraf) vooraf(x.d); if (regel) x.d.regels = [regel(x.d)]; const u = await her(x); x.d.regels = []; const na = await opToestel(x.h).catch(() => 'niet te lezen');
    const tel = x.d.geteld().replace(/ K\d+ I\d+$/, ''); return u + ' ' + na + ' ' + tel + (regel ? ' > ' + await her(x) + ' ' + await opToestel(x.h) : '') + ' > ' + await eind(x); };
  uit.push('klaar:' + await klaar(), 'staat er al:' + await klaar((d) => { d.zet('log/' + PH + '/2.json', d.bestanden.get('log/' + PH + '/1.json').bytes); }));
  uit.push('na een gat:' + await klaar((d) => { d.bestanden.delete('log/' + PH + '/1.json'); }));
  uit.push('aanmaken mislukt:' + await klaar(null, (d) => (pad) => (pad.startsWith('PUT ') && pad.indexOf('log/' + PH) !== -1 ? d.antwoord(500, {}) : null)));
  uit.push('wijzer lezen mislukt:' + await klaar(null, (d) => (pad) => (pad.indexOf('wijzer/' + PH + '.json?$select=id,eTag') !== -1 ? 'gooi' : null)));
  /* Het bestand is aangemaakt, maar de lijst noemt het niet (een storing): niet opzij, later opnieuw. */
  uit.push('lijst zonder het bestand:' + await klaar(null, (d) => (pad) => (pad.indexOf('log/' + PH + ':/children') !== -1 ? d.antwoord(404, {}) : null)));
  /* Een bestand dat geen bestand is (geen tekst, nr 0, geen geldige id, een ander nr, of van een andere id dan de staat noemt): niet aanmaken; het gaat opzij. */
  const vreemd = async (maak, staatStuk) => { const x = await begin(true); const v = (await x.h.m.Syncschil.schilLees()).verzegeld, kop = JSON.parse(v.tekst); await voer(x.h, [['verzegeld', 'bestand', maak(v, kop)]]); await voer(x.h, [staatStuk || ['staat', 'profiel', 5]]); await x.h.open(); x.d.geteld();
    const u = await her(x); return u + ' ' + x.d.verzoeken.filter((p) => p.startsWith('PUT log/')).length + ' aangemaakt, opzij ' + (await x.h.m.Syncschil.schilLees()).opzij.length + (x.d.verzoeken.some((p) => p.indexOf('/0.json') !== -1) ? ' EN GEVRAAGD OM BESTAND 0' : ''); };
  uit.push('geen tekst:' + await vreemd((v) => Object.assign({}, v, { tekst: [v.tekst] })), 'nr 0:' + await vreemd((v, kop) => Object.assign({}, v, { nr: 0, tekst: JSON.stringify(Object.assign({}, kop, { nr: 0 })) })));
  uit.push('geen id:' + await vreemd((v, kop) => Object.assign({}, v, { tekst: JSON.stringify(Object.assign({}, kop, { p: 'Fout' })) })), 'ander nr:' + await vreemd((v) => Object.assign({}, v, { nr: 7 })));
  uit.push('andere id:' + await vreemd((v, kop) => Object.assign({}, v, { tekst: JSON.stringify(Object.assign({}, kop, { p: 'zzzzzzz9' })) }), ['staat', 'bestandNr', 'x']));
  /* Een id in de staat die er geen is (begint met een nul, of te lang): de oude id is onbekend, geen verzoek. */
  for (const id of ['0hhhhhhh', PH + '9', 'Hhhhhhh8', 5, null, ['h', 'h', 'h', 'h', 'h', 'h', 'h', '8']]) { const x = await begin(false); await voer(x.h, [['staat', 'profiel', id]]); await x.h.open(); x.d.geteld(); uit.push('geen id in de staat:' + await her(x) + ' ' + x.d.verzoeken.length); }
  /* Het venster herstelt niet: de reden; en na herstel eerst ophalen en opnieuw meten. */
  { const x = await begin(false); await x.h.verstuur(); const voor = x.h.verkeer.staat().vers; await voer(x.h, [['staat', 'profiel', 5]]); const nv = x.h.m.Syncschil.schilVenster({ profiel: PH, meld: () => {}, straks: () => {} }); await nv.naarVoren(); Object.assign(x.h.venster, nv); x.d.geteld(); const echt = x.d.profiel; let keer = 0; x.d.profiel = () => (keer++ ? echt() : 'Fout'); const u = await her(x); uit.push('het toestel weigert:' + u + ' ' + await her(x) + ' ' + voor + x.h.verkeer.staat().vers + ' ' + await x.h.verstuur());
    for (const reden of ['opslag', 'bezig']) { const y = await begin(false); await stuk(y); y.h.verkeer = V.verkeerMaak({ haal: y.d.haal, download: y.d.download, wekker: y.d.wekker, nu: () => y.d.nu, loop: () => y.d.nu, toestel: y.h.m.Synctoestel, profiel: y.d.profiel, venster: Object.assign({}, y.h.venster, { herstel: async () => ({ toestel: false, reden, opzij: 0 }) }) }); uit.push(reden + ':' + await her(y)); } }
  /* Er staat drie keer iets apart: de derde keer zegt de verstuurronde rem. */
  { const x = await begin(false); const rij = []; for (let n = 0; n < 3; n++) { await voer(x.h, [['laag', 'zzz' + n, 'kapot']]); await x.h.open(); await x.h.ronde(); rij.push(await x.h.verstuur()); x.d.nu += 1000; } uit.push('drie keer apart:' + rij.join()); }
  /* De map van de oude id lijkt leeg: de wijzer blijft staan (niet naar 0), het herstel gaat door. */
  { const x = await begin(false); await stuk(x); await voer(x.h, [['staat', 'profiel', PH]]); await voer(x.h, [['staat', 'bestandNr', 'x']]); await x.h.open(); x.d.geteld(); x.d.regels = [(pad) => (pad.indexOf('log/' + PH + ':/children') !== -1 ? x.d.antwoord(404, {}) : null)]; uit.push('lege lijst:' + await her(x) + ' wijzer ' + wz(x.d, PH)); }
  /* Er staat iets apart en er staat nog een bestand klaar, na de rem: herstelRonde met toch zegt niets (eerst het bestand), en de verstuurronde herstelt daarna toch. Zonder toch: rem. */
  for (const toch of [true, false]) { const x = await begin(false); for (let n = 0; n < 2; n++) { await stuk(x); await her(x); x.d.nu += 1000; } await x.h.ronde(); await x.h.verstuur(); await x.h.tik([nieuw('hac')]); await x.h.venster.stelSamen(x.h.ST.toestelVerstuurPlan(x.h.t(), { klok: x.d.nu, vers: true }).tijdOneDrive);
    const apart = async (n) => { await x.h.venster.bewaard(); await voer(x.h, [['laag', 'zzz' + n, 'kapot']]); const nv = x.h.m.Syncschil.schilVenster({ profiel: PH, meld: () => {}, straks: () => {} }); await nv.naarVoren(); Object.assign(x.h.venster, nv); };
    await apart(0); const eerst = await her(x, toch), dan = await x.h.verstuur(), weer = await her(x, false);
    /* Het onthouden geldt één keer: staat er daarna weer iets apart, dan geldt de rem weer. En toch bij een gezond toestel wordt niet onthouden. */
    let later = ''; if (toch) { await x.h.verkeer.ophaalRonde(); const gezond = await her(x, true); await apart(1); later = ' ' + gezond + ' ' + (await x.h.verkeer.ophaalRonde()).uitkomst + ' ' + await x.h.verstuur(); }
    uit.push('toch onthouden (' + toch + '):' + eerst + ' ' + dan + ' ' + weer + later); }
  /* Twee vensters (review 40 I1): het andere venster herstelde al. De herstelronde laadt eerst opnieuw en herstelt niet nog eens. En herstelt het andere venster precies tussen het lezen en het herstel, dan gebeurt er niets (later opnieuw). */
  { const x = await begin(false); await stuk(x); const ander = x.h.m.Syncschil.schilVenster({ profiel: PH, meld: () => {}, straks: () => {} }); await ander.herstel({ profiel: 'ander001', klok: x.d.nu }); ander.sluit();
    const baas = (await x.h.m.Syncschil.schilLees()).staat.venster; uit.push('al hersteld:' + await her(x) + ' ' + x.h.venster.staat().nietTeLezen + ' hersteld ' + (await x.h.m.Syncschil.schilLees()).staat.hersteld.length + ' ' + (await x.h.m.Syncschil.schilLees()).staat.profiel + ' de ander blijft de baas ' + ((await x.h.m.Syncschil.schilLees()).staat.venster === baas) + ' ' + x.h.venster.staat().baas); }
  { const x = await begin(false); await stuk(x); const lees = x.h.venster.lees; x.h.venster.lees = async () => { const i = await lees(); const ander = x.h.m.Syncschil.schilVenster({ profiel: PH, meld: () => {}, straks: () => {} }); await ander.herstel({ profiel: 'ander001', klok: x.d.nu }); ander.sluit(); x.h.venster.lees = lees; return i; };
    uit.push('net hersteld:' + await her(x) + ' hersteld ' + (await x.h.m.Syncschil.schilLees()).staat.hersteld.length + ' > ' + await her(x) + ' hersteld ' + (await x.h.m.Syncschil.schilLees()).staat.hersteld.length); }
  /* Een toestel dat wel te lezen is en waarvan een ander venster de baas is: baas, en de herstelronde neemt het niet over. */
  { const x = await begin(false); const ander = x.h.m.Syncschil.schilVenster({ profiel: PH, meld: () => {}, straks: () => {} }); await ander.naarVoren(); await rust(); const voor = (await x.h.m.Syncschil.schilLees()).staat.venster; uit.push('een ander venster is de baas:' + await her(x) + ' ' + ((await x.h.m.Syncschil.schilLees()).staat.venster === voor)); ander.sluit(); }
  /* De rem, en toch. */
  { const x = await begin(false); const rij = []; for (const toch of [false, false, false, true, false]) { await stuk(x); rij.push(await her(x, toch)); x.d.nu += 1000; } uit.push('rem:' + rij.join() + ' ' + x.h.meldingen.filter((m) => m === 'rem').length); }
  /* Niets te herstellen; de baas niet; OneDrive vroeg te wachten; de opslag leest niet. */
  { const x = await begin(false); uit.push('gezond:' + await her(x) + ' ' + x.d.verzoeken.length); x.h.venster.staat = ((echt) => () => Object.assign({}, echt(), { baas: false }))(x.h.venster.staat); uit.push('baas niet:' + await her(x));
    const w = await begin(true); await stuk(w); w.d.regels = [() => w.d.antwoord(429, {}, { 'Retry-After': '50' })]; uit.push('wachten:' + await her(w) + ' ' + w.d.geteld().replace(/ K\d+ I\d+$/, '') + ' ' + await her(w) + ' ' + w.d.verzoeken.length); w.d.regels = [];
    const q = await begin(false); await stuk(q); q.h.verkeer = V.verkeerMaak({ haal: q.d.haal, download: q.d.download, wekker: q.d.wekker, nu: () => q.d.nu, loop: () => q.d.nu, toestel: q.h.m.Synctoestel, profiel: q.d.profiel, venster: Object.assign({}, q.h.venster, { lees: async () => { throw new Error('leest niet'); } }) }); uit.push('leest niet:' + await her(q)); }
  return uit.join(' | ');
}, 'apart:ophalen nieuw001 opzij 0 hersteld 1 wacht 1 L1 W2 S0 T0 M1 K0 I0 LOGMAP GELIJST > haa,hab true wijzer {"nr":1,t,"b":0,"c":0} | niet te lezen:baas baas true klaar nieuw001 opzij 0 hersteld 1 wacht 1 2 verzoeken false > haa,hab true wijzer {"nr":1,t,"b":0,"c":0} | klaar:klaar nieuw001 opzij 0 hersteld 1 wacht 0 L1 W2 S1 T1 M1 K0 I0 LOGMAP GELIJST > haa,hab true wijzer {"nr":2,t,"b":0,"c":0} | staat er al:klaar nieuw001 opzij 1 hersteld 1 wacht 0 L1 W2 S1 T1 M1 K1 I1 LOGMAP GELIJST > haa true wijzer {"nr":2,t,"b":0,"c":0} | na een gat:klaar nieuw001 opzij 1 hersteld 1 wacht 0 L1 W2 S1 T1 M1 K0 I0 LOGMAP GELIJST >  true wijzer {"nr":0,t,"b":0,"c":0} | aanmaken mislukt:mislukt(storing) niet te lezen L1 W1 S1 T0 M0 > klaar nieuw001 opzij 0 hersteld 1 wacht 0 > haa,hab true wijzer {"nr":2,t,"b":0,"c":0} | wijzer lezen mislukt:mislukt(netwerk) niet te lezen L1 W1 S1 T0 M1 > klaar nieuw001 opzij 0 hersteld 1 wacht 0 > haa,hab true wijzer {"nr":2,t,"b":0,"c":0} | lijst zonder het bestand:mislukt niet te lezen L1 W2 S1 T0 M1 K0 I0 LOGMAP GELIJST > klaar nieuw001 opzij 0 hersteld 1 wacht 0 > haa,hab true wijzer {"nr":2,t,"b":0,"c":0} | geen tekst:klaar 0 aangemaakt, opzij 1 | nr 0:klaar 0 aangemaakt, opzij 1 | geen id:klaar 0 aangemaakt, opzij 1 | ander nr:klaar 0 aangemaakt, opzij 1 | andere id:klaar 0 aangemaakt, opzij 1 | geen id in de staat:klaar 2 | geen id in de staat:klaar 2 | geen id in de staat:klaar 2 | geen id in de staat:klaar 2 | geen id in de staat:klaar 2 | geen id in de staat:klaar 2 | het toestel weigert:mislukt(toestel) klaar truefalse ophalen | opslag:mislukt(opslag) | bezig:mislukt(opslag) | drie keer apart:ophalen,ophalen,rem | lege lijst:klaar wijzer {"nr":1,t,"b":0,"c":0} | toch onthouden (true):niets ophalen niets niets klaar rem | toch onthouden (false):niets rem rem | al hersteld:niets false hersteld 1 ander001 de ander blijft de baas true false | net hersteld:mislukt(opslag) hersteld 1 > niets hersteld 1 | een ander venster is de baas:niets true | rem:klaar,klaar,rem,klaar,rem 2 | gezond:niets 0 | baas niet:baas | wachten:wacht L1 W0 wacht 0 | leest niet:mislukt(opslag)');

controle('het ritme, wanneer (AV2): bij openen meteen ophalen; versturen twee tellen na de eerste wijziging en hooguit één verstuurronde per vijftien tellen; ophalen elke drie minuten (mobiel vijf) zolang de app te zien is; na openen of terugkomen volgt ook een verstuurronde (er kan werk wachten van een vorige keer); bij terugkomen ophalen, behalve binnen vijftien tellen na het begin van de vorige ophaalronde; niet te zien of geen verbinding: niets; bij weer verbinding meteen; na elke ronde wordt de vorm van wat klaarstaat alvast gemaakt', async (V) => {
  const uit = [], x = ritmeMet(V); await x.loop(10); uit.push('niets:' + x.log()); x.r.terug(); await x.loop(20); uit.push(x.log());
  x.r.gewijzigd(); await x.loop(0.5); x.r.gewijzigd(); await x.loop(1.4); uit.push('nog niet:' + x.log()); await x.loop(0.2); uit.push(x.log());
  await x.loop(3); x.r.gewijzigd(); await x.loop(11); uit.push('te vroeg:' + x.log()); await x.loop(2); uit.push(x.log()); x.r.gewijzigd(); await x.loop(14.9); uit.push(':' + x.log()); await x.loop(0.2); uit.push(x.log());
  await x.loop(600); uit.push(x.log()); x.o.mobiel = true; await x.loop(900); uit.push(x.log()); x.o.mobiel = false;
  const rond = (x2, t) => x2.log().replace(/\d+(\.\d+)?/g, (g) => Math.round((+g - (t - KT) / 1000) * 10) / 10);
  await x.loop(50); const t0 = x.d.nu; x.r.terug(); await x.loop(0); const eerst = rond(x, t0); await x.loop(14.9); x.r.terug(); await x.loop(0); const net = rond(x, t0); await x.loop(0.1); x.r.terug(); await x.loop(0); uit.push('terug:' + eerst + ' te snel:' + net + ' precies:' + rond(x, t0)); await x.loop(5); x.log();
  x.o.zichtbaar = false; x.r.verborgen(); await x.loop(1000); x.r.gewijzigd(); await x.loop(100); uit.push('weg:' + x.log() + ' ' + x.open().length); x.o.zichtbaar = true; const t1 = x.d.nu; x.r.terug(); await x.loop(20); uit.push(x.log().replace(/\d+(\.\d+)?/g, (g) => Math.round((+g - (t1 - KT) / 1000) * 10) / 10));
  x.o.online = false; x.r.gewijzigd(); await x.loop(1000); uit.push('zonder:' + x.log()); x.o.online = true; const t2 = x.d.nu; x.r.verbonden(); await x.loop(5); uit.push(x.log().replace(/\d+(\.\d+)?/g, (g) => Math.round((+g - (t2 - KT) / 1000) * 10) / 10));
  uit.push(x.f.klaar > 5, x.o.max);
  return uit.join(' | ');
}, 'niets: | O10 V12 | nog niet: | V32 | te vroeg: | V47 | :V62 |  | O190 O370 O550 | O850 O1150 O1450 | terug:O0 te snel:V2 precies:O15 | weg:N1633.2 0 | O0 V0 | zonder: | O0 V0 | true | 1');

controle('het ritme na een ronde (AV3): mislukt een ronde, dan opnieuw na 15, 30, 60, 120, 240 tellen en verder elke 5 minuten, ook voor het ophalen, en na een geslaagde ronde weer gewoon; vraagt OneDrive te wachten, dan niets tot het zover is; is de aanmelding verlopen, dan niets tot er opnieuw is aangemeld; een ander venster nam het over: niets tot je terugkomt; nieuwe id, herstel en een verdwenen wijzer leggen het versturen stil maar niet het ophalen; verder is meteen nog een ronde; eerst ophalen is een ophaalronde en dan versturen; een ronde die met een fout eindigt telt als mislukt', async (V) => {
  const uit = [], begin = async () => { const x = ritmeMet(V); x.r.terug(); await x.loop(20); x.log(); return x; }, rel = (x, t) => x.log().replace(/\d+(\.\d+)?/g, (g) => Math.round((+g - (t - KT) / 1000) * 10) / 10);
  let x = await begin(); x.zet('V', 'mislukt', 'mislukt:netwerk', 'afgebroken:storing', 'mislukt', 'gooi', 'mislukt', 'mislukt', 'mislukt'); x.r.gewijzigd(); let t = x.d.nu; await x.loop(1400); uit.push(rel(x, t).replace(/O\S+ ?/g, '').trim() + ' ' + x.r.staat().wachtend);
  /* Na een geslaagde ronde weer gewoon; en het ophalen heeft zijn eigen wachttijd. */
  x.r.gewijzigd(); x.zet('V', 'mislukt'); t = x.d.nu; await x.loop(40); uit.push('daarna:' + rel(x, t).replace(/O\S+ ?/g, '').trim());
  x = await begin(); x.zet('O', 'lijst:netwerk', 'afgebroken', 'lijst', 'klaar', 'lijst'); t = x.d.nu; x.r.gewijzigd(); await x.loop(700); uit.push('ophalen mislukt:' + rel(x, t));
  x = await begin(); x.zet('V', { uitkomst: 'wacht', wachtTot: x.d.nu + 100000 }); x.r.gewijzigd(); t = x.d.nu; await x.loop(400); uit.push(rel(x, t));
  x = await begin(); x.zet('V', 'mislukt:toegang'); x.r.gewijzigd(); t = x.d.nu; await x.loop(2000); const stil = rel(x, t) + ' ' + x.r.staat().gestopt + ' ' + x.open().length; t = x.d.nu; x.r.aangemeld(); await x.loop(20); uit.push(stil + ' > ' + rel(x, t) + ' ' + x.r.staat().gestopt);
  x = await begin(); x.zet('O', 'lijst:toegang'); t = x.d.nu; await x.loop(2000); uit.push('ophalen:' + rel(x, t) + ' ' + x.r.staat().gestopt);
  x = await begin(); x.zet('V', 'baas'); x.r.gewijzigd(); t = x.d.nu; await x.loop(2000); const over = rel(x, t) + ' ' + x.r.staat().gestopt; t = x.d.nu; x.r.terug(); await x.loop(20); uit.push(over + ' > ' + rel(x, t));
  for (const wat of ['nieuweId', 'herstel', 'mislukt:wijzer']) { x = await begin(); x.zet('V', wat); x.r.gewijzigd(); t = x.d.nu; await x.loop(400); x.r.gewijzigd(); await x.loop(100); uit.push(rel(x, t) + ' ' + x.r.staat().stil); }
  x = await begin(); x.zet('V', 'verder', 'verder', 'klaar'); x.r.gewijzigd(); t = x.d.nu; await x.loop(60); uit.push(rel(x, t));
  x = await begin(); x.zet('V', 'ophalen'); x.r.gewijzigd(); t = x.d.nu; await x.loop(60); uit.push(rel(x, t));
  x = await begin(); x.zet('O', 'gooi'); t = x.d.nu; await x.loop(200); uit.push(rel(x, t) + ' ' + JSON.stringify(x.r.staat()));
  return uit.join(' | ');
}, 'V2 V17 V47 V107 V227 V467 V767 V1067 V1367 false | daarna:V2 V17 | ophalen mislukt:V2 O160 O175 O205 O265 O445 O460 O640 | V2 V100 O160 O340 | V2 toegang 0 > O0 V0  | ophalen:O160 toegang | V2 baas > O0 V0 | V2 O160 O340 nieuweId | V2 O160 O340 herstel | V2 O160 O340 wijzer | V2 V4 V6 | V2 O2 V4 | O160 O175 {"bezig":false,"uitkomst":"klaar","reden":"","wachtTot":0,"gestopt":"","stil":"","wachtend":false}');

controle('het ritme stapelt niet op (AV4): nooit meer dan één wekker en één ronde, ook niet bij een regen van seintjes; komt er tijdens een ronde werk bij, dan volgt er daarna nog een ronde; een ronde die niet terugkomt (het toestel kan niet opslaan) krijgt er geen tweede naast; na sluiten gebeurt er niets meer; wat het ritme meldt', async (V) => {
  const uit = [], x = ritmeMet(V); for (let n = 0; n < 50; n++) { x.r.terug(); x.r.gewijzigd(); x.r.verbonden(); x.r.aangemeld(); } uit.push(x.open().length); await x.loop(30); uit.push(x.log() + ' ' + x.o.max);
  /* Werk tijdens een ronde. */
  const y = ritmeMet(V); y.r.terug(); await y.loop(20); y.log(); let klaarY; const wacht = new Promise((r) => { klaarY = r; }); y.f.verstuurRonde = () => { y.f.log.push('V' + (y.d.nu - KT) / 1000); return wacht; };
  y.r.gewijzigd(); await y.loop(3); y.r.gewijzigd(); y.r.terug(); await y.loop(500); uit.push('hangt:' + y.log() + ' ' + y.open().length + ' ' + y.r.staat().bezig); delete y.f.verstuurRonde; y.f.verstuurRonde = () => { y.f.log.push('V' + (y.d.nu - KT) / 1000); return Promise.resolve({ uitkomst: 'klaar', reden: '', wachtTot: 0 }); };
  const t = y.d.nu; klaarY({ uitkomst: 'klaar', reden: '', wachtTot: 0 }); await y.loop(30); uit.push('los:' + y.log().replace(/\d+(\.\d+)?/g, (g) => Math.round((+g - (t - KT) / 1000) * 10) / 10) + ' ' + y.r.staat().wachtend);
  y.r.sluit(); y.r.gewijzigd(); y.r.terug(); await y.loop(1000); uit.push('dicht:' + y.log() + ' ' + y.open().length);
  const z = ritmeMet(V); z.zet('O', 'lijst:netwerk'); z.r.terug(); await z.loop(1); uit.push(z.o.gemeld.map((st) => (st.bezig ? 'b' : 'r') + st.uitkomst + (st.reden ? '(' + st.reden + ')' : '') + (st.wachtTot ? '+' + (st.wachtTot - KT) / 1000 : '')).join(','), Object.isFrozen(z.r.staat()), Object.keys(z.r.staat()).join());
  const m = ritmeMet(V, (k) => { k.meld = () => { throw new Error('scherm stuk'); }; }); m.r.terug(); m.r.gewijzigd(); await m.loop(5); uit.push('melding gooit:' + m.log());
  return uit.join(' | ');
}, '1 | O0 V2 1 | hangt:V22 0 true | los:O0 V0 false | dicht: 0 | b,rlijst(netwerk)+15 | true | bezig,uitkomst,reden,wachtTot,gestopt,stil,wachtend | melding gooit:O0 V2');

controle('het ritme, de randen (AV5, AV7, AV8): na sluiten tijdens een ophaalronde volgt er geen verstuurronde meer; vroeg het versturen om eerst op te halen en mislukt dat ophalen, dan wacht het versturen tot het ophalen lukt; na verder en klaar wacht een nieuwe wijziging weer gewoon; wacht telt niet als mislukt; terug heft een verlopen aanmelding niet op en aangemeld geen overname; weer verbinding haalt meteen op en wist de wachttijd; niets bij wegklikken laat de laatste uitkomst staan; een ronde of klaarzetten die gooit, wordt afgewezen of geen uitkomst geeft, telt als fout en het ritme loopt door; gestopt of gesloten: bij wegklikken niets; vraagt het versturen keer op keer om eerst op te halen, dan loopt de wachttijd op; twee rondes van dezelfde soort beginnen nooit binnen twee tellen na elkaar; vroeg OneDrive bij het ophalen te wachten, dan opnieuw zodra dat om is; ging de klok van het apparaat meer dan een minuut terug, dan beginnen de tijdstippen opnieuw; verder gaat niet voor de wachttijd van OneDrive; aangemeld wist de wachttijden; de tussenpoos telt vanaf het begin van de ophaalronde; na elke ronde klaarzetten', async (V) => {
  const uit = [], rel = (x, t) => x.log().replace(/-?\d+(\.\d+)?/g, (g) => Math.round((+g - (t - KT) / 1000) * 10) / 10);
  const begin = async () => { const x = ritmeMet(V); x.r.terug(); await x.loop(20); x.log(); return x; };
  let x = await begin(), t = x.d.nu; x.r.gewijzigd(); await x.loop(20); x.r.gewijzigd(); let los; const echt = x.f.ophaalRonde; x.f.ophaalRonde = () => { x.f.log.push('O' + (x.d.nu - KT) / 1000); return new Promise((r) => { los = r; }); };
  x.r.terug(); await x.loop(5); x.r.sluit(); x.f.ophaalRonde = echt; los({ uitkomst: 'klaar', reden: '', wachtTot: 0 }); await x.loop(100); uit.push('sluit:' + rel(x, t) + ' ' + x.open().length);
  x = await begin(); t = x.d.nu; x.zet('V', 'ophalen'); x.zet('O', 'lijst:netwerk', 'lijst:netwerk'); x.r.gewijzigd(); await x.loop(50); uit.push('eerst ophalen:' + rel(x, t));
  x = await begin(); t = x.d.nu; x.zet('V', 'verder', 'klaar'); x.r.gewijzigd(); await x.loop(5); x.r.gewijzigd(); await x.loop(1); const vroeg = rel(x, t); await x.loop(20); uit.push('na verder:' + vroeg + ' > ' + rel(x, t));
  x = ritmeMet(V); t = x.d.nu; x.zet('O', { uitkomst: 'wacht', wachtTot: x.d.nu + 5000 }); x.r.terug(); await x.loop(170); const eerder = rel(x, t); await x.loop(20); uit.push('wacht:' + eerder + ' > ' + rel(x, t) + ' ' + x.r.staat().wachtTot % 1000);
  x = ritmeMet(V); t = x.d.nu; x.zet('O', { uitkomst: 'wacht', wachtTot: x.d.nu + 400000 }); x.r.terug(); await x.loop(100); x.r.terug(); await x.loop(500); uit.push('lang wachten:' + rel(x, t));
  x = await begin(); x.zet('V', 'mislukt:toegang'); x.r.gewijzigd(); await x.loop(5); x.log(); t = x.d.nu; x.r.terug(); await x.loop(500); uit.push('terug na toegang:' + rel(x, t) + x.r.staat().gestopt);
  x = await begin(); x.zet('V', 'baas'); x.r.gewijzigd(); await x.loop(5); x.log(); t = x.d.nu; x.r.aangemeld(); await x.loop(500); uit.push('aangemeld na baas:' + rel(x, t) + x.r.staat().gestopt);
  x = await begin(); x.o.online = false; await x.loop(3); x.o.online = true; t = x.d.nu; x.r.verbonden(); await x.loop(1); uit.push('verbonden:' + rel(x, t));
  x = await begin(); x.zet('V', 'mislukt', 'mislukt', 'mislukt'); x.r.gewijzigd(); await x.loop(50); x.log(); t = x.d.nu; x.r.verbonden(); await x.loop(20); uit.push('wachttijd weg:' + rel(x, t));
  x = await begin(); x.zet('V', 'verder', 'mislukt:storing'); x.r.gewijzigd(); await x.loop(5); x.o.zichtbaar = false; x.r.verborgen(); await x.loop(5); uit.push('niets:' + x.r.staat().uitkomst + '(' + x.r.staat().reden + ')');
  /* Het ritme valt nooit stil: een ronde of klaarzetten die gooit, wordt afgewezen of iets geks teruggeeft, telt als fout. */
  for (const gek of [() => { throw new Error('stuk'); }, () => Promise.reject(new Error('stuk')), () => undefined, () => Promise.resolve(null), () => Promise.resolve({}), () => Promise.resolve('klaar')]) {
    x = await begin(); t = x.d.nu; const vr = x.f.verstuurRonde, oo = x.f.ophaalRonde; let keer = 0;
    x.f.verstuurRonde = () => { vr(); return gek(); }; x.r.gewijzigd(); await x.loop(10); x.f.verstuurRonde = vr; x.f.klaarzetten = () => { if (keer++ % 2) throw new Error('stuk'); return Promise.reject(new Error('stuk')); };
    x.f.ophaalRonde = () => { oo(); return gek(); }; await x.loop(200); x.f.ophaalRonde = oo; uit.push(rel(x, t) + ' ' + x.r.staat().uitkomst + ' ' + x.open().length); }
  /* Rondjes draaien (review 39 B1): het versturen vraagt keer op keer om eerst op te halen terwijl het ophalen lukt. En de ondergrens. */
  x = await begin(); t = x.d.nu; x.zet('V', ...Array(4).fill('ophalen'), 'klaar'); x.r.gewijzigd(); await x.loop(200); x.r.gewijzigd(); x.zet('V', 'ophalen', 'ophalen'); const lus = rel(x, t), t3 = x.d.nu; await x.loop(40); uit.push('lus:' + lus + ' > ' + rel(x, t3));
  x = await begin(); t = x.d.nu; x.zet('V', ...Array(5).fill('verder')); x.r.gewijzigd(); await x.loop(13); uit.push('ondergrens:' + rel(x, t)); x.r.verbonden(); x.r.verbonden(); const t4 = x.d.nu; await x.loop(1); x.r.verbonden(); await x.loop(5); uit.push(rel(x, t4));
  /* Verder van een ophaalronde: meteen (na de ondergrens) nog een; het versturen dat op het ophalen wachtte gaat door. */
  x = ritmeMet(V); t = x.d.nu; x.zet('O', 'verder', 'verder', 'klaar'); x.r.terug(); await x.loop(100); uit.push('ophalen verder:' + rel(x, t) + ' ' + x.r.staat().wachtend);
  x = await begin(); t = x.d.nu; x.zet('V', 'ophalen', 'verder', 'klaar'); x.zet('O', 'verder', 'lijst', 'klaar'); x.r.gewijzigd(); await x.loop(40); uit.push('verder en eerst ophalen:' + rel(x, t) + ' ' + x.r.staat().wachtend);
  x = await begin(); t = x.d.nu; x.zet('V', 'mislukt', 'verder', 'mislukt'); x.r.gewijzigd(); await x.loop(60); uit.push('verder wist de wachttijd:' + rel(x, t));
  /* Review 39 K2, K3 en K7. */
  x = await begin(); await x.loop(200); x.log(); t = x.d.nu; x.zet('O', { uitkomst: 'wacht', wachtTot: x.d.nu + 140000 + 30000 }); await x.loop(400); uit.push('ophalen na wachten:' + rel(x, t));
  x = await begin(); t = x.d.nu; x.zet('V', 'mislukt', 'mislukt'); x.r.gewijzigd(); await x.loop(18); x.log(); x.d.nu -= 3600000; x.r.gewijzigd(); const t5 = x.d.nu; await x.loop(200); uit.push('klok een uur terug:' + rel(x, t5));
  x = await begin(); x.zet('O', { uitkomst: 'lijst', wachtTot: x.d.nu + 900000 }); await x.loop(200); x.log(); x.d.nu -= 3600000; x.r.terug(); const t7 = x.d.nu; await x.loop(300); uit.push('klok terug na een mislukte ophaalronde:' + rel(x, t7));
  x = await begin(); t = x.d.nu; x.zet('V', 'mislukt'); x.r.gewijzigd(); await x.loop(3); x.log(); x.d.nu -= 59000; x.r.gewijzigd(); const t6 = x.d.nu; await x.loop(80); uit.push('klok een minuut terug:' + rel(x, t6));
  x = await begin(); t = x.d.nu; x.zet('V', { uitkomst: 'verder', wachtTot: x.d.nu + 2000 + 50000 }, 'klaar'); x.r.gewijzigd(); await x.loop(100); uit.push('verder en wachten:' + rel(x, t).replace(/O\S+ ?/g, '').trim());
  x = await begin(); t = x.d.nu; x.zet('V', { uitkomst: 'wacht', wachtTot: x.d.nu + 5000 }, { uitkomst: 'wacht', wachtTot: x.d.nu + 20000 }); x.r.gewijzigd(); await x.loop(60); uit.push('twee keer wachten bij versturen:' + rel(x, t));
  x = await begin(); x.zet('V', 'mislukt', 'mislukt', 'mislukt'); x.r.gewijzigd(); await x.loop(50); x.log(); t = x.d.nu; x.r.aangemeld(); await x.loop(20); uit.push('aangemeld wist de wachttijd:' + rel(x, t));
  { const y = ritmeMet(V); let los; const oo = y.f.ophaalRonde; y.f.ophaalRonde = () => { const u = oo(); return new Promise((r2) => { los = () => r2(u); }); }; y.r.terug(); await y.loop(100); los(); await y.loop(100); los(); await y.loop(10); uit.push('trage ophaalronde:' + y.log().replace(/V\S+ ?/g, '').trim()); }
  { const y = ritmeMet(V); y.r.terug(); await y.loop(1); const na1 = y.f.klaar; await y.loop(4); uit.push('klaarzetten:' + na1 + ',' + y.f.klaar); }
  for (const wat of ['gestopt', 'dicht']) { x = await begin(); if (wat === 'dicht') x.r.sluit(); else { x.zet('V', 'baas'); x.r.gewijzigd(); await x.loop(5); x.log(); } x.o.zichtbaar = false; x.r.verborgen(); await x.loop(5); uit.push(wat + ':' + x.log()); }
  return uit.join(' | ');
}, 'sluit:V2 O20 0 | eerst ophalen:V2 O2 O17 O47 V47 | na verder:V2 V4 > V19 | wacht:O0 O5 V5 > O185 0 | lang wachten:O0 O400 V400 O580 | terug na toegang:toegang | aangemeld na baas:baas | verbonden:O0 | wachttijd weg:O0 V12 | niets:mislukt(storing) | V2 V17 O160 O175 O205 fout 1 | V2 V17 O160 O175 O205 fout 1 | V2 V17 O160 O175 O205 fout 1 | V2 V17 O160 O175 O205 fout 1 | V2 V17 O160 O175 O205 fout 1 | V2 V17 O160 O175 O205 fout 1 | lus:V2 O2 V4 O19 V19 O49 V49 O109 V109 > V2 O2 V4 O19 V19 | ondergrens:V2 V4 V6 V8 V10 V12 | O0 O2 | ophalen verder:O0 O2 V2 O4 false | verder en eerst ophalen:V2 O2 O4 V4 V6 O19 false | verder wist de wachttijd:V2 V17 V19 V34 | ophalen na wachten:O140 O170 O350 | klok een uur terug:O0 V2 O180 | klok terug na een mislukte ophaalronde:O0 V2 O180 | klok een minuut terug:V73 | verder en wachten:V2 V52 | twee keer wachten bij versturen:V2 V17 V32 | aangemeld wist de wachttijd:O0 V12 | trage ophaalronde:O0 O180 | klaarzetten:1,2 | gestopt: | dicht:');

controle('het ritme en herstel (AX5): na het seintje herstel komt er meteen een herstelronde en tot die gelukt is geen gewone ronde; daarna meteen ophalen en versturen; mislukt hij, dan opnieuw met de oplopende wachttijd; de rem legt het versturen stil tot herstel met toch; ook een verstuurronde kan rem zeggen; een overname stopt het, het seintje herstel heft dat op; niets te herstellen: gewoon verder', async (V) => {
  const uit = [], rel = (x, t) => x.log().replace(/-?\d+(\.\d+)?/g, (g) => Math.round((+g - (t - KT) / 1000) * 10) / 10);
  const begin = async () => { const x = ritmeMet(V); x.r.terug(); await x.loop(20); x.log(); return x; };
  let x = await begin(), t = x.d.nu; x.zet('H', 'mislukt', 'mislukt:netwerk', 'klaar'); x.r.gewijzigd(); x.r.herstel(); x.r.herstel(); await x.loop(100); uit.push('herstel:' + rel(x, t) + ' ' + x.open().length);
  x = await begin(); t = x.d.nu; x.zet('H', 'rem'); x.r.gewijzigd(); x.r.herstel(); await x.loop(400); const stil = x.r.staat().stil; x.log(); t = x.d.nu; x.r.herstel(); await x.loop(5); const nogStil = rel(x, t) + x.r.staat().stil; x.zet('H', 'rem'); x.r.herstel(true); await x.loop(5); uit.push('rem:' + stil + ' > ' + nogStil + ' > ' + rel(x, t) + ' ' + x.r.staat().stil);
  x = await begin(); t = x.d.nu; x.r.herstel(true); x.r.herstel(); await x.loop(5); uit.push('toch blijft toch:' + rel(x, t));
  x = await begin(); t = x.d.nu; x.zet('V', 'rem'); x.r.gewijzigd(); await x.loop(100); uit.push('verstuurronde zegt rem:' + rel(x, t).replace(/O\S+ ?/g, '').trim() + ' ' + x.r.staat().stil);
  x = await begin(); t = x.d.nu; x.zet('O', 'baas'); x.r.terug(); await x.loop(1); x.zet('H', 'baas', 'niets'); x.r.herstel(); await x.loop(5); const gestopt = x.r.staat().gestopt; x.r.herstel(); await x.loop(5); uit.push('baas:' + rel(x, t) + ' ' + gestopt + ' ' + x.r.staat().gestopt);
  x = await begin(); t = x.d.nu; x.zet('H', { uitkomst: 'wacht', wachtTot: x.d.nu + 30000 }, 'mislukt:toegang'); x.r.herstel(); await x.loop(100); uit.push('wachten en toegang:' + rel(x, t) + ' ' + x.r.staat().gestopt);
  x = await begin(); t = x.d.nu; x.zet('H', 'baas', 'baas'); x.r.herstel(); await x.loop(0.5); x.r.herstel(); await x.loop(5); uit.push('ondergrens:' + rel(x, t));
  x = await begin(); t = x.d.nu; x.zet('H', 'mislukt', 'klaar'); x.zet('O', 'lijst', 'klaar'); x.r.herstel(); await x.loop(60); uit.push('na klaar weer gewoon:' + rel(x, t).replace(/V\S+ ?/g, '').trim());
  x = await begin(); t = x.d.nu; x.zet('H', { uitkomst: 'wacht', wachtTot: x.d.nu + 30000 }, 'mislukt', 'klaar'); x.r.herstel(); await x.loop(70); uit.push('wacht telt niet als mislukt:' + rel(x, t).replace(/[OV]\S+ ?/g, '').trim());
  x = await begin(); x.zet('H', 'rem'); x.r.herstel(); await x.loop(5); x.zet('T', 'mislukt'); const voorToch = x.r.staat().stil; x.r.herstel(true); uit.push('toch heft de rem op:' + voorToch + ' > ' + x.r.staat().stil);
  x = await begin(); x.zet('V', 'mislukt:toegang'); x.r.gewijzigd(); await x.loop(5); x.log(); x.r.herstel(); await x.loop(50); uit.push('toegang blijft:' + x.log() + x.r.staat().gestopt);
  x = await begin(); x.zet('V', 'mislukt:wijzer'); x.r.gewijzigd(); await x.loop(100); const stilW = x.r.staat().stil; x.log(); t = x.d.nu; x.r.terug(); await x.loop(5); uit.push('de map was weg:' + stilW + ' > ' + rel(x, t) + ' ' + x.r.staat().stil);
  x = await begin(); x.zet('V', 'rem'); x.r.gewijzigd(); await x.loop(5); x.r.terug(); uit.push('terug laat de rem staan:' + x.r.staat().stil);
  x = await begin(); x.zet('H', 'baas'); x.r.herstel(); await x.loop(1); x.log(); x.d.nu -= 3600000; t = x.d.nu; x.r.herstel(); await x.loop(5); uit.push('klok terug:' + rel(x, t).replace(/[OV]\S+ ?/g, '').trim());
  x = await begin(); t = x.d.nu; x.o.zichtbaar = false; x.r.herstel(); await x.loop(50); x.o.zichtbaar = true; x.r.terug(); await x.loop(1); x.r.sluit(); x.r.herstel(); await x.loop(50); uit.push('niet te zien, gesloten:' + rel(x, t));
  return uit.join(' | ');
}, 'herstel:H0 H15 H45 O45 V45 1 | rem:rem > H0 O0 V0 > T5 O5  | toch blijft toch:T0 O0 V2 | verstuurronde zegt rem:V2 rem | baas:O0 H1 H6 O6 V6 baas  | wachten en toegang:H0 H30 toegang | ondergrens:H0 H2 | na klaar weer gewoon:H0 H15 O15 O30 | wacht telt niet als mislukt:H0 H30 H45 | toch heft de rem op:rem >  | toegang blijft:toegang | de map was weg:wijzer > O0 V0  | terug laat de rem staan:rem | klok terug:H0 | niet te zien, gesloten:H50 O50');

controle('een ronde die gooit wordt doorgegeven, zodat het in het logboek komt, en het ritme gaat door; ook als het doorgeven zelf gooit; een uitkomst die geen uitkomst is geeft niets door', async (V) => {
  const uit = [], verder = (x) => x.log().split(' ').filter(Boolean).length > 1;
  { const gemeld = [], x = ritmeMet(V, (k) => { k.fout = (e) => gemeld.push(e.message); }); x.zet('O', 'gooi'); x.r.terug(); await x.loop(200); uit.push('gooit:' + gemeld.join() + ' ' + verder(x)); }
  { const x = ritmeMet(V, (k) => { k.fout = () => { throw new Error('melder stuk'); }; }); x.zet('O', 'gooi'); x.r.terug(); await x.loop(200); uit.push('melder gooit:' + verder(x)); }
  { const gemeld = [], x = ritmeMet(V, (k) => { k.fout = (e) => gemeld.push(String(e)); }); x.zet('O', { uitkomst: 5 }); x.r.terug(); await x.loop(200); uit.push('geen uitkomst:' + gemeld.length + ' ' + verder(x)); }
  return uit.join(' | ');
}, 'gooit:stuk true | melder gooit:true | geen uitkomst:0 true', true); // alleen de eigen module: de referentie geeft een fout niet door

controle('het ritme bij wegklikken en zijn keuze (AV5, AV1): bij wegklikken vraagt het ritme meteen om te versturen wat klaarstaat, tenzij er geen verbinding is of het versturen stilligt; de uitkomst daarvan telt als die van een verstuurronde; stond er niets klaar terwijl er werk wacht, dan meteen een gewone verstuurronde, behalve als OneDrive vroeg te wachten, de vorige verstuurronde net mislukte, er eerst opgehaald moet worden, de verbinding weg is of er al een ronde loopt; daarna geen wekker tot je terug bent; ontbreekt het verkeer of een functie ervan, of is een meegegeven functie geen functie, dan gooit verkeerRitme', async (V) => {
  const uit = [], rel = (x, t) => x.log().replace(/\d+(\.\d+)?/g, (g) => Math.round((+g - (t - KT) / 1000) * 10) / 10);
  const begin = async () => { const x = ritmeMet(V); x.r.terug(); await x.loop(20); x.log(); return x; };
  let x = await begin(); x.r.gewijzigd(); await x.loop(1); x.o.zichtbaar = false; let t = x.d.nu; x.zet('N', 'klaar'); x.r.verborgen(); await x.loop(500); uit.push(rel(x, t) + ' ' + x.open().length + ' ' + x.r.staat().wachtend);
  x = await begin(); x.r.gewijzigd(); x.o.zichtbaar = false; t = x.d.nu; x.zet('N', 'mislukt:netwerk'); x.r.verborgen(); await x.loop(500); x.o.zichtbaar = true; x.r.terug(); await x.loop(0); const direct = rel(x, t); await x.loop(20); uit.push(direct + ' > ' + rel(x, t) + ' ' + x.r.staat().wachtend);
  x = await begin(); x.o.zichtbaar = false; x.o.online = false; x.r.verborgen(); await x.loop(5); uit.push('offline:' + x.log());
  x = await begin(); x.zet('V', 'herstel'); x.r.gewijzigd(); await x.loop(5); x.log(); x.o.zichtbaar = false; x.r.verborgen(); await x.loop(5); uit.push('stil:' + x.log());
  x = await begin(); x.f.verstuurNu = () => { throw new Error('plan stuk'); }; x.o.zichtbaar = false; x.r.verborgen(); await x.loop(5); uit.push('gooit:' + x.r.staat().uitkomst);
  /* Stond er niets klaar terwijl er werk wacht, dan meteen een gewone verstuurronde. */
  const weg = async (voor, tellen) => { const y = await begin(); await voor(y); y.log(); y.o.zichtbaar = false; const t0 = y.d.nu; y.r.verborgen(); await y.loop(tellen || 500); return rel(y, t0) + ' ' + y.open().length + ' ' + y.r.staat().wachtend; };
  uit.push('net gewijzigd:' + await weg(async (y) => { y.r.gewijzigd(); await y.loop(1); }), 'geen werk:' + await weg(async () => {}));
  uit.push('net mislukt:' + await weg(async (y) => { y.zet('V', 'mislukt'); y.r.gewijzigd(); await y.loop(5); }), 'na de wachttijd:' + await weg(async (y) => { y.zet('V', 'mislukt'); y.r.gewijzigd(); await y.loop(17.5); y.zet('V', 'klaar'); y.r.gewijzigd(); }));
  uit.push('OneDrive vroeg te wachten:' + await weg(async (y) => { y.zet('O', { uitkomst: 'wacht', wachtTot: y.d.nu + 900000 }); await y.loop(200); y.r.gewijzigd(); }));
  uit.push('eerst ophalen:' + await weg(async (y) => { y.zet('V', 'ophalen'); y.zet('O', 'lijst'); y.r.gewijzigd(); await y.loop(5); }));
  uit.push('verbinding valt weg:' + await weg(async (y) => { y.r.gewijzigd(); const nu2 = y.f.verstuurNu; y.f.verstuurNu = () => { const u = nu2(); y.o.online = false; return u; }; }));
  uit.push('gesloten:' + await weg(async (y) => { y.r.gewijzigd(); const nu2 = y.f.verstuurNu; y.f.verstuurNu = () => { const u = nu2(); y.r.sluit(); return u; }; }));
  uit.push('wijziging tijdens de ronde:' + await weg(async (y) => { y.r.gewijzigd(); const vr = y.f.verstuurRonde; y.f.verstuurRonde = () => { y.r.gewijzigd(); return vr(); }; }));
  { const y = await begin(); await y.loop(20); let los; const oo = y.f.ophaalRonde; y.f.ophaalRonde = () => { oo(); return new Promise((r2) => { los = r2; }); }; y.r.terug(); await y.loop(1); y.log(); y.r.gewijzigd(); y.o.zichtbaar = false; y.r.verborgen(); await y.loop(5); const tijdens = y.log();
    los({ uitkomst: 'klaar', reden: '', wachtTot: 0 }); await y.loop(50); uit.push('er loopt al een ronde:' + tijdens.replace(/\d+/g, '') + ' > ' + y.log() + ' ' + y.r.staat().wachtend); }
  /* Het antwoord op wegklikken komt pas als je al terug bent: de wekker wordt opnieuw gezet. En: intussen verliep de aanmelding. */
  { const y = await begin(); y.zet('V', 'mislukt', 'mislukt'); y.r.gewijzigd(); await y.loop(19); y.log(); let los; y.f.verstuurNu = () => new Promise((r2) => { los = r2; }); const t0 = y.d.nu; y.o.zichtbaar = false; y.r.verborgen(); await y.loop(1); y.o.zichtbaar = true; y.r.terug(); await y.loop(1);
    los({ uitkomst: 'klaar', reden: '', wachtTot: 0 }); await y.loop(40); uit.push('laat antwoord:' + rel(y, t0)); }
  { const y = await begin(); await y.loop(20); let losO, losN; const oo = y.f.ophaalRonde; y.f.ophaalRonde = () => { oo(); return new Promise((r2) => { losO = r2; }); }; y.f.verstuurNu = () => new Promise((r2) => { losN = r2; }); y.r.terug(); await y.loop(1); y.log(); y.r.gewijzigd(); y.o.zichtbaar = false; y.r.verborgen(); await y.loop(1);
    losO({ uitkomst: 'lijst', reden: 'toegang', wachtTot: 0 }); await y.loop(1); losN({ uitkomst: 'niets', reden: '', wachtTot: 0 }); await y.loop(50); uit.push('intussen gestopt:' + y.log() + y.r.staat().gestopt); }
  /* Niets, maar je bent alweer terug: de beurt zegt de wekker af (geen twee rondes naast elkaar); stopt het ophalen in die beurt, dan geen verstuurronde. */
  for (const ophaal of ['klaar', 'lijst:toegang', 'baas']) { const y = await begin(); await y.loop(20); y.log(); y.r.gewijzigd(); let los; y.f.verstuurNu = () => new Promise((r2) => { los = r2; }); const t0 = y.d.nu; y.o.zichtbaar = false; y.r.verborgen(); await y.loop(1); y.o.zichtbaar = true; y.zet('O', ophaal); y.r.terug();
    const hang = []; const vr = y.f.verstuurRonde, oo = y.f.ophaalRonde; let tegelijk = 0, max = 0; const traag = (f) => () => { tegelijk++; max = Math.max(max, tegelijk); const u = f(); return new Promise((r2) => hang.push(() => { tegelijk--; r2(u); })); }; y.f.verstuurRonde = traag(vr); y.f.ophaalRonde = traag(oo);
    los({ uitkomst: 'niets', reden: '', wachtTot: 0 }); for (let n = 0; n < 6; n++) { await y.loop(1); while (hang.length) hang.shift()(); } await y.loop(10); uit.push('terug en niets (' + ophaal + '):' + rel(y, t0) + ' ' + max + ' ' + y.o.max); }
  const probeer = (wijzig) => { try { ritmeMet(V, wijzig); return 'ok'; } catch (e) { return /^syncverkeer: /.test(e.message) ? 'fout' : 'ANDERS ' + e.message; } };
  uit.push(probeer(() => {}), probeer((k) => { delete k.verkeer; }), ...['ophaalRonde', 'verstuurRonde', 'herstelRonde', 'verstuurNu', 'klaarzetten'].map((n) => probeer((k) => { k.verkeer = Object.assign({}, k.verkeer, { [n]: undefined }); })));
  uit.push(...['nu', 'wekker', 'zichtbaar', 'online', 'mobiel', 'meld'].map((n) => probeer((k) => { k[n] = 5; })), probeer((k) => { for (const n of ['nu', 'wekker', 'zichtbaar', 'online', 'mobiel', 'meld']) delete k[n]; }));
  let zonder; try { V.verkeerRitme(); zonder = 'ok'; } catch (e) { zonder = 'fout'; } uit.push(zonder);
  return uit.join(' | ');
}, 'N0 0 true | N0 O500 V500 >  false | offline: | stil: | gooit:fout | net gewijzigd:N0 V0 0 false | geen werk:N0 0 false | net mislukt:N0 0 true | na de wachttijd:N0 V0 0 false | OneDrive vroeg te wachten:N0 0 true | eerst ophalen:N0 0 true | verbinding valt weg:N0 0 true | gesloten:N0 0 true | wijziging tijdens de ronde:N0 V0 0 true | er loopt al een ronde:N >  true | laat antwoord:O1 V13 | intussen gestopt:toegang | terug en niets (klaar):O1 V2 1 1 | terug en niets (lijst:toegang):O1 1 1 | terug en niets (baas):O1 1 1 | ok | fout | fout | fout | fout | fout | fout | fout | fout | fout | fout | fout | fout | ok | fout');

controle('versturen bij wegklikken (AV6): staat er een bestand klaar en ligt zijn vorm klaar, dan beginnen het bestand en de eigen wijzer in de aanroep zelf, samen en met keepalive; de antwoorden worden verwerkt (eerst het bestand, dan de wijzer) en een ander toestel ziet het; samen boven de grens: zonder keepalive; er staat niets klaar, er loopt al iets, nog niet opgehaald, wachten of niet de baas: geen verzoek; na opnieuw openen ligt de vorm pas klaar na klaarzetten; raken beide antwoorden zoek, dan maakt de volgende ronde het af; komt alleen de wijzer aan, dan meldt een lezer ontbreekt tot het bestand er is; komt alleen het bestand aan, dan is de uitkomst mislukt; een plan zonder wijzer, of met een ander nr of een andere tekst dan de klaargelegde vorm: geen verzoek', async (V) => {
  const uit = [];
  /* Een bestand dat klaarstaat: het versturen mislukte op het bestand zelf. */
  const klaar = async (groot) => { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'); await a.ronde(); await a.tik([nieuw('aaa')]); await a.verstuur();
    let z = 7; const ruis = (n) => { let t = ''; while (t.length < n) { z = (z * 1103515245 + 12345) % 2147483648; t += z.toString(36); } return t.slice(0, n); };
    await a.tik(groot ? [{ a: 'nieuw', id: 'gro', s: 'item', v: { naam: 'Groot', lijst: 'lsa', notitie: ruis(95000) } }] : [nieuw('aab')]);
    d.regels = [(pad) => (pad.startsWith('PUT ') && pad.indexOf('/log/') !== -1 ? d.antwoord(500, {}) : null)]; const eerst = await a.verstuur(); d.regels = []; d.geteld(); d.keep.length = 0; a.antwoorden.length = 0; return { d, a, b, eerst }; };
  let x = await klaar(); const p1 = x.a.verkeer.verstuurNu(), meteen = x.d.verzoeken.join(' ').replace(/aaaaaaa1/g, 'P'), bezig = x.a.verkeer.staat().bezig, u1 = await p1; await x.b.ronde();
  uit.push(x.eerst + ' ' + meteen + ' ' + x.d.keep.join('') + ' ' + bezig + ' ' + u1.uitkomst + ' ' + x.a.antwoorden.join() + ' ' + x.b.ids() + ' ' + (await x.a.verstuur()) + ' ' + Object.isFrozen(u1));
  x = await klaar(true); const u2 = await x.a.verkeer.verstuurNu(); uit.push('groot:' + u2.uitkomst + ' ' + x.d.keep.join('') + ' ' + x.d.geteld());
  /* Geen verzoek. */
  const stil = async (wat) => { const y = await klaar(); const r = await wat(y); return r + ' ' + y.d.geteld().replace(/ K0 I0$/, ''); };
  uit.push(await stil(async (y) => { await y.a.verstuur(); return (await y.a.verkeer.verstuurNu()).uitkomst; }), await stil(async (y) => { const r = y.a.verkeer.ophaalRonde(), u = await y.a.verkeer.verstuurNu(); await r; return u.uitkomst; }));
  uit.push(await stil(async (y) => { y.d.regels = [() => y.d.antwoord(429, {}, { 'Retry-After': '50' })]; await y.a.ronde(); y.d.regels = []; y.d.geteld(); return (await y.a.verkeer.verstuurNu()).uitkomst; }));
  uit.push(await stil(async (y) => { await y.a.open(); const zonder = (await y.a.verkeer.verstuurNu()).uitkomst; await y.a.ronde(); y.d.geteld(); const nog = (await y.a.verkeer.verstuurNu()).uitkomst, zette = await y.a.verkeer.klaarzetten(); return zonder + ',' + nog + ',' + zette + ',' + (await y.a.verkeer.verstuurNu()).uitkomst + ',' + (await y.a.verkeer.klaarzetten()); }));
  uit.push(await stil(async (y) => { await y.a.m.Syncschil.schilVenster({ profiel: P1, straks: () => {} }).naarVoren(); await y.a.tik([nieuw('zzz')]).catch(() => {}); await rust(); return (await y.a.verkeer.verstuurNu()).uitkomst + ',' + (await y.a.verkeer.klaarzetten()); }));
  /* Zoekgeraakte antwoorden, en alleen de wijzer komt aan. */
  x = await klaar(); x.d.regels = [(pad) => (pad.startsWith('PUT ') ? 'verloren' : null)]; const u3 = await x.a.verkeer.verstuurNu(); x.d.regels = []; x.a.antwoorden.length = 0; uit.push('zoek:' + u3.uitkomst + '(' + u3.reden + ') ' + (await x.a.verstuur()) + ' ' + x.a.antwoorden.join() + ' ' + (await x.b.ronde()) + ' ' + x.b.ids());
  x = await klaar(); x.d.regels = [(pad) => (pad.startsWith('PUT ') && pad.indexOf('/log/') !== -1 ? x.d.antwoord(500, {}) : null)]; const u4 = await x.a.verkeer.verstuurNu(); x.d.regels = []; const lezer = await x.b.ronde(); x.a.antwoorden.length = 0;
  uit.push('alleen wijzer:' + u4.uitkomst + ' ' + lezer + ' > ' + (await x.a.verstuur()) + ' ' + x.a.antwoorden.join() + ' ' + (await x.b.ronde()) + ' ' + (await x.b.ronde()) + ' ' + x.b.ids());
  /* Het bestand komt aan, de wijzer niet; en een plan zonder wijzer of met een andere tekst dan de klaargelegde vorm. */
  x = await klaar(); x.d.regels = [(pad) => (pad.startsWith('PUT ') && pad.indexOf('/wijzer/') !== -1 ? x.d.antwoord(500, {}) : null)]; const u5 = await x.a.verkeer.verstuurNu(); x.d.regels = []; uit.push('alleen bestand:' + u5.uitkomst + '(' + u5.reden + ') ' + x.a.antwoorden.join());
  const anders = async (maak) => stil(async (y) => { const echt = y.a.bespied.toestelVerstuurPlan; y.a.bespied.toestelVerstuurPlan = (t, n) => { const p = echt(t, n); return p.stap === 'bestand' ? maak(p) : p; }; return (await y.a.verkeer.verstuurNu()).uitkomst; });
  uit.push('zonder wijzer:' + await anders((p) => ({ stap: p.stap, nr: p.nr, tekst: p.tekst })), 'andere tekst:' + await anders((p) => Object.assign({}, p, { tekst: p.tekst + ' ' })), 'ander nr:' + await anders((p) => Object.assign({}, p, { nr: p.nr + 1 })));
  /* Review 39 K7: een ophaalronde die tijdens verstuurNu gevraagd wordt, komt erna; en de bytes van de wijzer tellen mee voor keepalive. */
  { const y = await klaar(); let los; const wacht = new Promise((r2) => { los = r2; }); y.d.regels = [async (pad) => { if (pad.startsWith('PUT ')) await wacht; return null; }]; const p = y.a.verkeer.verstuurNu(), r = y.a.verkeer.ophaalRonde(); await rust(); const tijdens = y.d.verzoeken.length; los(); await p; await r; uit.push('in de rij:' + tijdens + ' ' + y.d.geteld().replace(/ K0 I0$/, '')); }
  { const y = await klaar(); const echt = y.a.bespied.toestelVerstuurPlan; y.a.bespied.toestelVerstuurPlan = (t, n) => { const p = echt(t, n); return p.stap === 'bestand' ? Object.assign({}, p, { teller: p.teller + ' '.repeat(59900) }) : p; }; await y.a.verkeer.verstuurNu(); uit.push('grote wijzer:' + y.d.keep.join('')); }
  return uit.join(' | ');
}, 'mislukt(storing) PUT log/P/2.json:/content?@microsoft.graph.conflictBehavior=fail PUT wijzer/P.json:/content KK true klaar b:gemaakt+0,t:gezet+0 aaa,aab klaar true | groot:klaar -- L0 W0 S1 T1 M0 K0 I0 | niets L0 W0 S1 T1 M0 | bezig L1 W0 | wacht L0 W0 | ophalen,niets,true,klaar,false L0 W0 S1 T1 M0 | baas,false L0 W0 | zoek:mislukt(netwerk) klaar b:gelijk,t:gewijzigd klaar aaa,aab | alleen wijzer:mislukt klaar[a2ontbreekt] > klaar b:gemaakt+0 klaar klaar aaa,aab | alleen bestand:mislukt(storing) b:gemaakt+0,t:mislukt | zonder wijzer:niets L0 W0 | andere tekst:niets L0 W0 | ander nr:niets L0 W0 | in de rij:2 L1 W0 S1 T1 M0 | grote wijzer:--');

controle('een dag met het ritme (AV, eigenschap): drie toestellen met elk hun ritme tikken, klikken weg, komen terug en verliezen verbinding, terwijl verzoeken mislukken en antwoorden zoekraken; er staat per toestel nooit meer dan één wekker van het ritme; een uur open zonder nieuws is twintig verzoeken (mobiel twaalf); aan het eind tonen ze hetzelfde, niets dubbel of verloren', async (V) => {
  let zaad = +(process.env.ZAAD || 20261225); const kans = () => { zaad = (zaad * 1103515245 + 12345) % 2147483648; return zaad / 2147483648; };
  const uit = [];
  const maak = async (d, p, naam) => { const x = await toestel(d, V, p, naam); x.te = true; x.wek = []; x.maxWek = 0;
    const wekker = (fn, ms) => { const w = { fn, op: d.nu + ms, af: false }; x.wek.push(w); x.maxWek = Math.max(x.maxWek, x.wek.filter((q) => !q.af).length); return () => { w.af = true; }; };
    x.ritme = V.verkeerRitme({ verkeer: x.verkeer, nu: () => d.nu, wekker, zichtbaar: () => x.te, online: () => d.online, mobiel: () => x.mobiel === true }); return x; };
  /* Wachten tot er op geen toestel nog een ronde loopt: de hash en het inpakken lopen buiten de klok van de test om. */
  const stil = async (ts) => { for (let n = 0; n < 5000; n++) { await rust(); if (ts.every((x) => !x.ritme.staat().bezig && !x.verkeer.staat().bezig)) return; await new Promise((r) => setTimeout(r, 1)); } throw new Error('een ronde komt niet terug'); };
  const loop = async (d, ts, tellen) => { const tot = d.nu + tellen * 1000; await stil(ts);
    for (;;) { let w = null; for (const x of ts) for (const q of x.wek) if (!q.af && q.op <= tot && (!w || q.op < w.op)) w = q; if (!w) break; d.nu = Math.max(d.nu, w.op); w.af = true; w.fn(); await stil(ts); }
    d.nu = tot; await stil(ts); };
  /* Een uur open zonder nieuws. */
  for (const mobiel of [false, true]) { const d = drive(); d.online = true; const a = await maak(d, P1, 'a'); a.mobiel = mobiel; a.ritme.terug(); await loop(d, [a], 1); d.geteld(); await loop(d, [a], 3600); uit.push(d.geteld() + ' ' + a.maxWek); }
  /* Review 39 I2: een achterstand van meer dan tweehonderd bestanden komt in rondes achter elkaar binnen, niet per drie minuten. */
  { const d = drive(); d.online = true; const b = await toestel(d, V, P2, 'b'); await vul(b, 450, 'b'); const a = await maak(d, P1, 'a'); const rondes = []; const oo = a.verkeer.ophaalRonde;
    a.ritme = V.verkeerRitme({ verkeer: Object.assign({}, a.verkeer, { ophaalRonde: async () => { const u = await oo(); rondes.push(u.uitkomst + a.aantal()); return u; } }), nu: () => d.nu, wekker: (fn, ms) => { const w = { fn, op: d.nu + ms, af: false }; a.wek.push(w); return () => { w.af = true; }; }, zichtbaar: () => true, online: () => true });
    a.ritme.terug(); await loop(d, [a], 10); uit.push('achterstand:' + rondes.join() + ' ' + d.geteld().replace(/ K\d+ I\d+$/, '')); }
  /* Review 39 I1: werk van een vorige keer (de app werd gesloten voor het weg was) gaat na het openen vanzelf weg, zonder nieuwe wijziging. */
  { const d = drive(); d.online = true; const a = await maak(d, P1, 'a'); await a.tik([nieuw('aaa')]); a.ritme.terug(); await loop(d, [a], 10); const na = a.ST.toestelVerstuurPlan(a.t(), { klok: d.nu, vers: true }).stap + ' ' + a.ritme.staat().wachtend; d.geteld();
    a.te = false; a.ritme.verborgen(); await loop(d, [a], 5); a.te = true; a.ritme.terug(); await loop(d, [a], 30); uit.push('werk van eerder:' + na + ' > ' + d.geteld()); }
  /* Review 39 B1 met het echte verkeer: de wijzer van een ander toestel is niet te lezen terwijl er werk wacht. */
  { const d = drive(); d.online = true; const b = await toestel(d, V, P2, 'b'); await b.ronde(); await b.tik([nieuw('bbb')]); await b.verstuur(); const a = await maak(d, P1, 'a'); a.ritme.terug(); await loop(d, [a], 1);
    d.regels = [(pad) => (pad.indexOf('wijzer/' + P2 + '.json:/content') !== -1 ? d.antwoord(500, {}) : null)]; const a2 = await maak(d, P1, 'a2'); a2.ritme.terug(); await loop(d, [a2], 1); await a2.tik([nieuw('aaa')]); a2.ritme.gewijzigd(); d.geteld(); await loop(d, [a2], 600);
    const tijdens = d.geteld(); d.regels = []; await loop(d, [a2], 400); uit.push('wijzer stuk:' + tijdens + ' > ' + a2.ST.toestelVerstuurPlan(a2.t(), { klok: d.nu, vers: true }).stap); }
  for (let probeer = 0; probeer < 3; probeer++) {
    const d = drive(); d.online = true; const ts = [await maak(d, P1, 'a'), await maak(d, P2, 'b'), await maak(d, P3, 'c')]; let gemaakt = 0; ts[2].mobiel = true; for (const x of ts) x.ritme.terug();
    d.regels = [(pad) => { const k = kans(); return k < 0.04 ? 'gooi' : k < 0.07 && pad.startsWith('PUT ') ? 'verloren' : k < 0.1 ? d.antwoord(500, {}) : k < 0.12 ? d.antwoord(429, {}, { 'Retry-After': '20' }) : null; }];
    for (let stap = 0; stap < 120; stap++) { const x = ts[Math.floor(kans() * 3)], wat = kans();
      if (wat < 0.45) { if (x.te && x.v.staat().baas) { await x.tik([nieuw('d' + probeer + 'n' + String(gemaakt++).padStart(3, '0'))]); x.ritme.gewijzigd(); } }
      else if (wat < 0.6) { if (x.te) { x.te = false; x.ritme.verborgen(); } else { x.te = true; x.ritme.terug(); } }
      else if (wat < 0.65) { d.online = !d.online; if (d.online) for (const y of ts) y.ritme.verbonden(); }
      await loop(d, ts, [1, 3, 20, 200, 700][Math.floor(kans() * 5)]); }
    d.regels = []; d.online = true; for (const x of ts) { x.te = true; x.ritme.verbonden(); x.ritme.terug(); } await loop(d, ts, 2000);
    const z = ts.map((x) => x.zicht()), rust2 = ts.map((x) => x.ST.toestelVerstuurPlan(x.t(), { klok: d.nu, vers: true }).stap + (x.ritme.staat().wachtend ? '!' : '')).join();
    uit.push((z[0] === z[1] && z[1] === z[2]) + ':' + (ts[0].aantal() === gemaakt) + ':' + (gemaakt > 10) + ':' + rust2 + ':' + Math.max(...ts.map((x) => x.maxWek)));
  }
  return uit.join(' | ');
}, 'L20 W0 K0 I0 1 | L12 W0 K0 I0 1 | achterstand:verder200,verder400,klaar450 L3 W1 S0 T1 M0 | werk van eerder:niets false > L1 W0 S0 T1 M0 K0 I0 | wijzer stuk:L6 W12 K0 I0 > teller | true:true:true:niets,niets,niets:1 | true:true:true:niets,niets,niets:1 | true:true:true:niets,niets,niets:1');

controle('de tijdsgrens van een verzoek groeit mee met het lijf (metGrens; review 38 K3): tien tellen plus een tel per 25 kB, voor tekst en ook voor een lijf van bytes (een ingepakt bestand); zonder lijf tien tellen; bij een download telt de opgegeven grootte', async () => {
  const bron = stuk('function geenVerbinding(e) {', '\n}\n') + stuk('async function metGrens(url, init, grootte) {', '\n}\n'), grenzen = [];
  const metGrens = new Function('fetch', 'setTimeout', 'clearTimeout', 'AbortController', 'GRENS', 'meeTel', bron + '; return metGrens;')(async () => ({ status: 200 }), (f, ms) => { grenzen.push(ms); return 0; }, () => {}, class { constructor() { this.signal = {}; } abort() {} }, 10000, () => {});
  for (const lijf of [undefined, 'x'.repeat(50000), new Uint8Array(50000), new Uint8Array(50000).buffer, new Uint8Array(1), 'x', new Uint8Array(0), { byteLength: 'veel' }, 5]) await metGrens('https://x', lijf === undefined ? { method: 'GET' } : { method: 'PUT', body: lijf });
  await metGrens('https://x', { cache: 'no-store' }, 100000); await metGrens('https://x', undefined, 0); await metGrens('https://x');
  return grenzen.join();
}, '10000,12000,12000,12000,11000,11000,10000,10000,10000,14000,10000,10000');

controle('drie toestellen, wild (AT, AU, eigenschap): ze tikken, versturen en halen op door elkaar via de module, de verzoeken mislukken willekeurig (geen antwoord, een antwoord dat zoekraakt, 5xx, wachten, 404), de klokken lopen ongelijk, en aan het eind, als alles weer werkt, tonen ze alle drie hetzelfde en is er niets dubbel of verloren', async (V) => {
  let zaad = +(process.env.ZAAD || 20261225); const kans = () => { zaad = (zaad * 1103515245 + 12345) % 2147483648; return zaad / 2147483648; };
  const uit = [];
  for (let probeer = 0; probeer < 6; probeer++) {
    const d = drive(), ts = [await toestel(d, V, P1, 'a'), await toestel(d, V, P2, 'b'), await toestel(d, V, P3, 'c')]; let gemaakt = 0; ts[1].afwijking = -40000; ts[2].afwijking = 90000;
    d.regels = [(pad) => { const k = kans(); return k < 0.05 ? 'gooi' : k < 0.09 && pad.startsWith('PUT ') ? 'verloren' : k < 0.13 ? d.antwoord(500, {}) : k < 0.16 ? d.antwoord(429, {}, { 'Retry-After': '5' }) : k < 0.18 && !pad.startsWith('PUT ') ? d.antwoord(404, {}) : null; }];
    for (let stap = 0; stap < 80; stap++) { const x = ts[Math.floor(kans() * 3)], wat = kans(); d.nu += 3000 + (kans() < 0.05 ? 1000000 : 0);
      if (wat < 0.4) await x.tik([nieuw('p' + probeer + 'n' + String(gemaakt++).padStart(3, '0'))]); else if (wat < 0.7) await x.verstuur(); else await x.ronde(); }
    d.regels = []; d.nu += 700000;
    for (let n = 0; n < 4; n++) for (const x of ts) { await x.ronde(); await x.verstuur(); }
    for (const x of ts) await x.ronde();
    const z = ts.map((x) => x.zicht()), stappen = ts.map((x) => x.ST.toestelVerstuurPlan(x.t(), { klok: d.nu + x.afwijking, vers: true }).stap).join();
    uit.push((z[0] === z[1] && z[1] === z[2]) + ':' + (ts[0].aantal() === gemaakt) + ':' + (gemaakt > 5) + ':' + stappen);
  }
  return uit.join(' ');
}, 'true:true:true:niets,niets,niets true:true:true:niets,niets,niets true:true:true:niets,niets,niets true:true:true:niets,niets,niets true:true:true:niets,niets,niets true:true:true:niets,niets,niets');

controle('de echte OneDrive (AZ): een bestaande wijzer wordt op zijn vaste nummer geschreven en nooit op naam, want op naam maakt OneDrive een wijzer die weg is opnieuw aan; het nummer komt uit de lijst van de ophaalronde, uit het antwoord op het aanmaken, of anders uit één vraag vooraf; is de wijzer weggegooid, dan staat hij er na de verstuurronde niet opnieuw; is hij weggegooid en opnieuw gemaakt (een ander nummer), dan leest de module hem en gaat hij verder op het nieuwe nummer; zonder nummer geen schrijfverzoek, en verstuurNu wacht niet op een vraag; spreekt OneDrive zichzelf tegen (niet gevonden op het nummer dat het zelf noemt), dan mislukt met reden storing', async (V) => {
  const uit = [], W = 'wijzer/' + P1 + '.json', wz = (d) => (d.bestanden.has(W) ? new TextDecoder().decode(d.bestanden.get(W).bytes).replace(/,"t":\d+/, '') + '#' + d.bestanden.get(W).id : 'weg');
  const begin = async (zonderOphalen) => { const d = drive(), a = await toestel(d, V, P1, 'a'); await a.ronde(); await a.tik([nieuw('aaa')]); await a.verstuur(); if (!zonderOphalen) await a.ronde(); await a.tik([nieuw('aab')]); d.nu += 1000; d.geteld(); d.opNummer.length = 0; a.antwoorden.length = 0; return { d, a }; };
  const stuur = async (x) => { const u = await x.a.verstuur(), v = x.d.verzoeken.splice(0).map((p) => p.replace(P1, 'P').replace(MAAK, ':nieuw')).join(' '); return u + '[' + x.a.verkeer.staat().wijzer + '] ' + v + ' op nummer:' + x.d.opNummer.splice(0).length + ' op naam:' + x.d.opNaam + ' ' + x.a.antwoorden.splice(0).join(); };
  /* Gewoon: het nummer uit de lijst; en zonder ophaalronde sinds het aanmaken: het nummer uit het antwoord op het aanmaken. */
  { const x = await begin(); uit.push('uit de lijst:' + await stuur(x) + ' ' + wz(x.d)); }
  { const x = await begin(true); uit.push('uit het aanmaken:' + await stuur(x) + ' ' + wz(x.d)); }
  /* De lijst noemde geen nummer: één vraag vooraf, daarna niet meer. */
  { const x = await begin(true); x.d.zonderId = true; await x.a.ronde(); x.d.zonderId = false; x.d.geteld(); const een = await stuur(x); await x.a.tik([nieuw('aac')]); x.d.nu += 20000; uit.push('vraag vooraf:' + een + ' > ' + await stuur(x)); }
  /* OneDrive noemt nergens een nummer: geen schrijfverzoek naar de wijzer, en verstuurNu vraagt niets. */
  { const x = await begin(true); x.d.zonderId = true; await x.a.ronde(); await x.a.venster.stelSamen(x.d.nu); const klaar = await x.a.verkeer.klaarzetten(); x.d.geteld();
    const nu = klaar + ' ' + (await x.a.verkeer.verstuurNu()).uitkomst + ' ' + x.d.verzoeken.length; uit.push('nergens een nummer: nu:' + nu + ' > ' + await stuur(x)); }
  /* Een lijst die niet compleet is verandert niets aan wat de module onthoudt. */
  { const x = await begin(); x.d.regels = [(pad) => (pad.indexOf('children') !== -1 ? x.d.antwoord(500, {}) : null)]; const o = await x.a.ronde(); x.d.regels = []; x.d.geteld(); uit.push('onvolledige lijst:' + o + ' > ' + await stuur(x)); }
  /* Weggegooid: hij komt niet terug door het schrijven; de vraag vooraf (na een lijst zonder hem) vindt hem ook niet. */
  { const x = await begin(); x.d.bestanden.delete(W); const een = await stuur(x) + ' ' + wz(x.d); x.a.verkeer.nietVers(); uit.push('weggegooid:' + een); }
  { const x = await begin(true); x.d.zonderId = true; await x.a.ronde(); x.d.zonderId = false; x.d.geteld(); x.d.bestanden.delete(W); uit.push('weggegooid vóór de vraag vooraf:' + await stuur(x) + ' ' + wz(x.d)); }
  /* Weggegooid en door een ander opnieuw gemaakt: een ander nummer. Niet gevonden op het oude, gelezen op naam, verder op het nieuwe. */
  { const x = await begin(); x.d.bestanden.delete(W); x.d.zet(W, '{"nr":1}'); const nieuwNr = x.d.bestanden.get(W).id; const een = await stuur(x); uit.push('ander nummer:' + een + ' ' + (wz(x.d).endsWith('#' + nieuwNr) ? 'op het nieuwe nummer' : wz(x.d))); }
  /* Niet gevonden op nummer, maar op naam staat hij er met datzelfde nummer. */
  { const x = await begin(); x.d.regels = [(pad) => (pad.startsWith('PUT ') && pad.indexOf('/wijzer/') !== -1 ? x.d.antwoord(404, {}) : null)]; uit.push('tegenspraak:' + await stuur(x)); }
  /* De eTag lezen geeft een antwoord zonder nummer: het onthouden nummer vervalt, de volgende keer wordt het weer gevraagd. */
  { const x = await begin(); x.d.zet(W, '{"nr":1}'); x.d.regels = [async (pad) => { if (!pad.endsWith('?$select=id,eTag')) return null; const j = await x.d.echt(pad).json(); delete j.id; return x.d.antwoord(200, j); }]; const een = await stuur(x); x.d.regels = []; x.d.nu += 20000; uit.push('nummer vervalt:' + een + ' > ' + await stuur(x)); }
  return uit.join(' | ');
}, 'uit de lijst:klaar[] PUT log/P/2.json:nieuw PUT wijzer/P.json:/content op nummer:1 op naam:0 b:gemaakt+0,t:gezet+0 {"nr":2,"b":0,"c":0}#N1 | uit het aanmaken:klaar[] PUT log/P/2.json:nieuw PUT wijzer/P.json:/content op nummer:1 op naam:0 b:gemaakt+0,t:gezet+0 {"nr":2,"b":0,"c":0}#N1 | vraag vooraf:klaar[] PUT log/P/2.json:nieuw wijzer/P.json?$select=id,eTag PUT wijzer/P.json:/content op nummer:1 op naam:0 b:gemaakt+0,t:gezet+0 > klaar[] PUT log/P/3.json:nieuw PUT wijzer/P.json:/content op nummer:1 op naam:0 b:gemaakt+0,t:gezet+0 | nergens een nummer: nu:true niets 0 > mislukt[] PUT log/P/2.json:nieuw wijzer/P.json?$select=id,eTag op nummer:0 op naam:0 b:gemaakt+0,t:mislukt | onvolledige lijst:lijst(storing) > klaar[] PUT log/P/2.json:nieuw PUT wijzer/P.json:/content op nummer:1 op naam:0 b:gemaakt+0,t:gezet+0 | weggegooid:ophalen[vermist] PUT log/P/2.json:nieuw PUT wijzer/P.json:/content wijzer/P.json?$select=id,eTag op nummer:1 op naam:0 b:gemaakt+0,t:mislukt weg | weggegooid vóór de vraag vooraf:ophalen[vermist] PUT log/P/2.json:nieuw wijzer/P.json?$select=id,eTag op nummer:0 op naam:0 b:gemaakt+0,t:mislukt weg | ander nummer:klaar[] PUT log/P/2.json:nieuw PUT wijzer/P.json:/content wijzer/P.json?$select=id,eTag wijzer/P.json:/content PUT wijzer/P.json:/content op nummer:2 op naam:0 b:gemaakt+0,t:gewijzigd,t:gezet+0 op het nieuwe nummer | tegenspraak:mislukt(storing)[] PUT log/P/2.json:nieuw PUT wijzer/P.json:/content wijzer/P.json?$select=id,eTag op nummer:1 op naam:0 b:gemaakt+0,t:mislukt | nummer vervalt:mislukt[] PUT log/P/2.json:nieuw PUT wijzer/P.json:/content wijzer/P.json?$select=id,eTag wijzer/P.json:/content wijzer/P.json?$select=id,eTag op nummer:1 op naam:0 b:gemaakt+0,t:gewijzigd,t:mislukt > klaar[] wijzer/P.json?$select=id,eTag PUT wijzer/P.json:/content op nummer:1 op naam:0 t:gezet+0');

controle('nooit op naam (AZ6): in deze hele reeks ging er geen enkele schrijfactie op naam de deur uit zonder alleen-als-het-er-niet-is', async () => {
  return String(OP_NAAM);
}, '0');

/* Komt een belofte nooit terug, dan loopt node leeg zonder uitslag: dat is een fout, geen stil goed. */
let afgemaakt = false;
process.on('exit', () => { if (!afgemaakt) { console.log('FOUT  de reeks is niet afgemaakt: een belofte kwam nooit terug'); process.exitCode = 1; } });
/* == De basis van een ander ontdekken en vergelijken (BH) == */
const shaT = (t) => require('crypto').createHash('sha256').update(t).digest('hex');
/* Wat de maker later zelf doet (nog niet in de module): indelen, de kop schrijven, het melden en de wijzer bijwerken. */
async function maakBasis(V, x, nr, vorig) {
  const staan = (await x.v.lees()).stukken; x.v.doe((t) => x.ST.toestelIndeel(t, staan)); await x.v.bewaard();
  const stukken = (await x.v.lees()).stukken.map((p) => [p[0], shaT(p[1]), Buffer.byteLength(p[1])]), bs = x.ST.toestelBasis(x.t(), { stukken, vorig: vorig || null });
  if (bs.reden) throw new Error('geen basis: ' + bs.reden);
  x.d.zet('basis/kop/' + String(nr).padStart(6, '0') + '.json', await V.verkeerVorm(bs.kop));
  x.v.doe((t) => x.ST.toestelBasisGemaakt(t, { nr, hash: shaT(bs.kop), klok: x.d.nu })); await x.v.bewaard(); await x.stuur();
  return { nr, hash: shaT(bs.kop), stukken: x.SK.basisKopLees(bs.kop).kop.stukken.map((e) => e.slice()), tekst: bs.kop };
}
const basisVan = async (x) => { const s = (await x.v.lees()).staat, g = (n) => (s[n] === undefined ? '-' : s[n]); return x.ST.toestelBasisStand(x.t()).stand + ' anker ' + g('basisNr') + ' staat in voor ' + g('basisBevestigd') + ' afgewezen ' + g('basisAfgewezen') + ' anders ' + g('basisAnders'); };
const opBasis = (d) => { const v = d.verzoeken.filter((p) => p.indexOf('basis/') !== -1).map((p) => p.replace(/^GET /, '').replace('https://download/', 'inhoud ')); return v.length ? v.join(',') : 'geen'; };

controle('de basis van een ander in een ronde (BH): noemt de wijzer van een ander een nieuwe basis, dan leest de ronde eerst de kop, daarna de bestanden tot de snede, vergelijkt daar en leest in de volgende ronde door; het toestel staat dan voor die basis in; een kop die er niet staat of niet klopt wordt één keer gevraagd en daarna niet meer; mislukt het lezen van de kop, dan gaat de ronde gewoon door; was het toestel zelf al verder, dan wordt er niet vergeleken', async (V) => {
  const uit = [];
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); await b.ronde(); await vul(a, 2, 'b'); const kop = await maakBasis(V, a, 1); await vul(a, 2, 'c'); d.geteld(); b.binnen.length = 0;
    const r1 = await b.ronde(), v1 = opBasis(d), tel1 = d.geteld(), s1 = await basisVan(b) + ' hash ' + ((await b.v.lees()).staat.basisHash === kop.hash), ids1 = b.aantal();
    const r2 = await b.ronde(), v2 = opBasis(d); d.geteld();
    uit.push('gewoon: ' + r1 + ' ' + v1 + ' ' + tel1 + ' toegepast ' + b.binnen.join() + ' items ' + ids1 + ' ' + s1 + ' > ' + r2 + ' ' + v2 + ' items ' + b.aantal() + ' ' + (b.zicht() === a.zicht()) + ' ' + await basisVan(b) + ' > ' + await b.ronde() + ' ' + opBasis(d));
    /* De ander zegt het in zijn wijzer; a ziet dat b ervoor instaat. */
    await b.stuur(); await a.ronde(); uit.push('wijzer van b: ' + (d.bestanden.has('wijzer/' + P2 + '.json') ? new TextDecoder().decode(d.bestanden.get('wijzer/' + P2 + '.json').bytes).replace(/"t":\d+/, 't') : 'geen') + ' a zag de eerste keer ' + ((await a.v.lees()).staat.basisAnderC || 0) + (await (async () => { await b.tik([nieuw('bzy')]); await b.stuur(); await a.ronde(); return ' en na een verandering ' + (await a.v.lees()).staat.basisAnderC; })())); }
  /* De kop staat er niet, of klopt niet: één keer vragen, dan nooit meer; de ronde leest alles. */
  for (const [wat, bederf] of [['weg', (d) => d.bestanden.delete('basis/kop/000001.json')], ['hash', (d) => { const b = d.bestanden.get('basis/kop/000001.json'); b.bytes = b.bytes.slice(0, b.bytes.length - 2); }],
    ['ander nr', async (d, V2, kop) => d.zet('basis/kop/000001.json', await V2.verkeerVorm(kop.tekst.replace('"nr":1,"vorig":""', '"nr":2,"vorig":"' + 'a'.repeat(64) + '"')))], ['geen kop', async (d, V2) => d.zet('basis/kop/000001.json', await V2.verkeerVorm('{"f":1}'))]]) {
    const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); const kop = await maakBasis(V, a, 1); await vul(a, 1, 'c'); await bederf(d, V, kop); d.geteld();
    const r1 = await b.ronde(), v1 = opBasis(d); d.geteld(); uit.push(wat + ': ' + r1 + ' ' + v1 + ' items ' + b.aantal() + ' ' + await basisVan(b) + ' > ' + await b.ronde() + ' ' + opBasis(d)); }
  /* Het verzoek voor de kop mislukt: de ronde gaat door en leest alles; een ronde later is de kop er, maar het toestel is voorbij. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); await maakBasis(V, a, 1); await vul(a, 1, 'c'); d.geteld(); d.regels = [(pad) => (pad.indexOf('basis/kop') !== -1 ? 'gooi' : null)];
    const r1 = await b.ronde(), v1 = opBasis(d); d.geteld(); d.regels = []; a.d.zet('wijzer/' + P1 + '.json', new TextDecoder().decode(d.bestanden.get('wijzer/' + P1 + '.json').bytes));
    uit.push('mislukt: ' + r1 + ' ' + v1 + ' items ' + b.aantal() + ' ' + await basisVan(b) + ' > ' + await b.ronde() + ' ' + opBasis(d) + ' ' + await basisVan(b)); }
  /* b had zelf al een bestand dat a niet las: voorbij, geen vergelijking. En na opnieuw openen leest de module de kop opnieuw voor het vergelijken. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); await maakBasis(V, a, 1); await vul(b, 1, 'b'); d.geteld();
    uit.push('zelf verder: ' + await b.ronde() + ' ' + opBasis(d) + ' ' + await basisVan(b)); }
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 3, 'a'); await maakBasis(V, a, 1); d.geteld(); d.regels = [(pad) => (pad.indexOf('log/' + P1 + '/3.json') !== -1 ? 'gooi' : null)];
    const r1 = await b.ronde(), s1 = await basisVan(b); d.regels = []; d.geteld(); await b.open();
    uit.push('opnieuw geopend: ' + r1 + ' ' + s1 + ' > ' + await b.ronde() + ' ' + opBasis(d) + ' ' + await basisVan(b)); }
  /* b stond al op de snede toen a de basis maakte: vergelijken zonder één bestand te halen. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); await b.ronde(); await maakBasis(V, a, 1); d.geteld(); b.binnen.length = 0;
    uit.push('al op de snede: ' + await b.ronde() + ' ' + opBasis(d) + ' ' + d.geteld() + ' toegepast ' + b.binnen.join() + ' ' + await basisVan(b)); }
  /* De snede noemt een derde toestel waarvan de wijzer niet te lezen is: eerst wat wel kan, en valt er dan naar de
     snede toe niets meer te halen, dan wordt er overgeslagen en leest het toestel door. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'), c = await toestel(d, V, P3, 'c');
    await vul(a, 2, 'a'); await vul(c, 1, 'c'); await a.ronde(); await maakBasis(V, a, 1); await vul(a, 1, 'd'); d.regels = [(pad) => (pad.indexOf('wijzer/' + P3 + '.json:/content') !== -1 ? 'gooi' : null)];
    const r1 = await b.ronde(), s1 = await basisVan(b), n1 = b.aantal(), r2 = await b.ronde(), s2 = await basisVan(b), n2 = b.aantal(); d.regels = [];
    uit.push('wijzer niet te lezen: ' + r1 + ' items ' + n1 + ' ' + s1 + ' > ' + r2 + ' items ' + n2 + ' ' + s2 + ' > ' + await b.ronde() + ' items ' + b.aantal()); }
  /* Het toestel stond bij het begin van de ronde al op de snede (de vorige ronde nam de kop aan maar kon niet
     vergelijken): het vergelijkt nu eerst, en leest dan door. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); await b.ronde(); const kop = await maakBasis(V, a, 1); await vul(a, 1, 'c');
    b.v.doe((t) => b.ST.toestelBasisKop(t, { kop: b.SK.basisKopLees(kop.tekst).kop, hash: kop.hash, tijd: 1000 })); await b.v.bewaard(); const s0 = await basisVan(b); d.geteld(); b.binnen.length = 0;
    uit.push('al op de snede bij het begin: ' + s0 + ' > ' + await b.ronde() + ' ' + opBasis(d) + ' toegepast ' + b.binnen.join() + ' items ' + b.aantal() + ' ' + await basisVan(b)); }
  /* De opslag is op het moment van vergelijken niet te lezen: overslaan, en de ronde gaat gewoon door. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); await maakBasis(V, a, 1); await vul(a, 1, 'c'); b.venster.lees = async () => { throw new Error('de opslag leest niet'); };
    const r1 = await b.ronde(); uit.push('opslag leest niet: ' + r1 + ' ' + await basisVan(b) + ' > ' + await b.ronde() + ' items ' + b.aantal()); }
  /* De kop heeft geen leesbaar tijdstip van aanmaken: dat antwoord is niet af (als bij een logbestand); later opnieuw. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); await maakBasis(V, a, 1); await vul(a, 1, 'c'); const kopB = d.bestanden.get('basis/kop/000001.json'), echt = kopB.gemaakt; kopB.gemaakt = 'ooit';
    const r1 = await b.ronde(), s1 = await basisVan(b); kopB.gemaakt = echt; uit.push('kop zonder tijdstip: ' + r1 + ' items ' + b.aantal() + ' ' + s1 + ' > ' + await b.ronde() + ' ' + await basisVan(b) + ' tijd ' + ((await b.v.lees()).staat.basisTijd === echt)); }
  /* OneDrive vraagt te wachten bij de kop: de ronde wacht en haalt niets. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); await maakBasis(V, a, 1); d.geteld(); d.regels = [(pad) => (pad.indexOf('basis/kop') !== -1 ? d.antwoord(429, {}, { 'Retry-After': '5' }) : null)];
    const r1 = await b.ronde(); d.regels = []; uit.push('wachten bij de kop: ' + r1 + ' items ' + b.aantal() + ' ' + await basisVan(b)); }
  /* De kop noemt voor één stuk een andere hash dan het toestel heeft: anders, en dat wordt onthouden. */
  const metKop = async (d, kop, wijzig) => { const k = JSON.parse(kop.tekst); wijzig(k); d.zet('basis/kop/000001.json', await V.verkeerVorm(JSON.stringify(k))); };
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); const kop = await maakBasis(V, a, 1); await metKop(d, kop, (k) => { k.stukken[0][1] = 'a'.repeat(64); });
    uit.push('een stuk anders: ' + await b.ronde() + ' ' + await basisVan(b)); }
  /* De snede belooft meer dan er op OneDrive staat: het toestel leest wat er is en blijft naar de snede toe lezen;
     er wordt niets overgeslagen zolang elke wijzer te lezen was. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); const kop = await maakBasis(V, a, 1); await metKop(d, kop, (k) => { k.snede[0][1] = 5; });
    const r1 = await b.ronde(), s1 = await basisVan(b); uit.push('snede te ver: ' + r1 + ' items ' + b.aantal() + ' ' + s1 + ' > ' + await b.ronde() + ' ' + await basisVan(b)); }
  return uit.join(' | ');
}, 'gewoon: verder basis/kop/000001.json,basis/kop/000001.json:/download L1 W1 K2 I2 toegepast 1:2,0:2 items 4 geen anker 1 staat in voor 1 afgewezen - anders - hash true > klaar geen items 6 true geen anker 1 staat in voor 1 afgewezen - anders - > klaar geen | wijzer van b: {"nr":0,t,"b":1,"c":1} a zag de eerste keer 0 en na een verandering 1 | weg: klaar basis/kop/000001.json,basis/kop/000001.json items 3 geen anker - staat in voor - afgewezen 1 anders - > klaar geen | hash: klaar basis/kop/000001.json,basis/kop/000001.json:/download items 3 geen anker - staat in voor - afgewezen 1 anders - > klaar geen | ander nr: klaar basis/kop/000001.json,basis/kop/000001.json:/download items 3 geen anker - staat in voor - afgewezen 1 anders - > klaar geen | geen kop: klaar basis/kop/000001.json,basis/kop/000001.json:/download items 3 geen anker - staat in voor - afgewezen 1 anders - > klaar geen | mislukt: klaar(netwerk) basis/kop/000001.json items 3 geen anker - staat in voor - afgewezen - anders - > klaar basis/kop/000001.json,basis/kop/000001.json:/download geen anker 1 staat in voor - afgewezen - anders - | zelf verder: klaar basis/kop/000001.json,basis/kop/000001.json:/download geen anker 1 staat in voor - afgewezen - anders - | opnieuw geopend: afgebroken(netwerk) lezen anker 1 staat in voor - afgewezen - anders - > klaar basis/kop/000001.json,basis/kop/000001.json:/download geen anker 1 staat in voor 1 afgewezen - anders - | al op de snede: klaar basis/kop/000001.json,basis/kop/000001.json:/download L1 W1 K0 I0 toegepast 1:0 geen anker 1 staat in voor 1 afgewezen - anders - | wijzer niet te lezen: klaar(netwerk) items 2 lezen anker 1 staat in voor - afgewezen - anders - > klaar(netwerk) items 3 geen anker 1 staat in voor - afgewezen - anders - > klaar items 4 | al op de snede bij het begin: hier anker 1 staat in voor - afgewezen - anders - > klaar basis/kop/000001.json,basis/kop/000001.json:/download toegepast 1:1 items 3 geen anker 1 staat in voor 1 afgewezen - anders - | opslag leest niet: verder geen anker 1 staat in voor - afgewezen - anders - > klaar items 3 | kop zonder tijdstip: klaar(storing) items 3 geen anker - staat in voor - afgewezen - anders - > klaar geen anker 1 staat in voor - afgewezen - anders - tijd true | wachten bij de kop: wacht items 0 geen anker - staat in voor - afgewezen - anders - | een stuk anders: klaar geen anker 1 staat in voor - afgewezen - anders 1 | snede te ver: klaar items 2 lezen anker 1 staat in voor - afgewezen - anders - > klaar lezen anker 1 staat in voor - afgewezen - anders -');


/* == Een basis maken en wegschrijven (BI) == */
const basisRonde = async (x) => { const u = await x.verkeer.basisRonde(); return u.uitkomst + (u.reden ? '(' + u.reden + ')' : '') + (u.nr ? ' nr ' + u.nr : '') + (Object.isFrozen(u) ? '' : ' LOS'); };
/* De verzoeken aan de basis, kort: K kijken, S stuk sturen, G stuk halen, k kop halen, P kop sturen (met een cijfer erachter voor het aantal). */
const basisVerkeer = (d) => { const v = d.verzoeken.filter((p) => p.indexOf('basis/') !== -1), n = (f) => v.filter(f).length, stuk = (p) => p.indexOf('basis/stuk/') !== -1, kop = (p) => p.indexOf('basis/kop/') !== -1, put = (p) => p.startsWith('PUT ');
  d.verzoeken.length = 0; return 'K' + n((p) => stuk(p) && p.endsWith('?$select=id')) + ' S' + n((p) => stuk(p) && put(p)) + ' G' + n((p) => stuk(p) && p.endsWith(':/download')) + ' k' + n((p) => kop(p) && p.endsWith(':/download')) + ' P' + n((p) => kop(p) && put(p)); };
const opDrive = (d) => { const namen = Array.from(d.bestanden.keys()); return 'stukken ' + namen.filter((p) => p.startsWith('basis/stuk/')).length + ' koppen ' + namen.filter((p) => p.startsWith('basis/kop/')).map((p) => +p.slice(10, 16)).join(); };
/* Klopt de kop op OneDrive met de stukken die er staan? */
const kopKlopt = async (V, d, x, nr) => { const o = await V.verkeerOntleed(d.bestanden.get('basis/kop/' + String(nr).padStart(6, '0') + '.json').bytes.slice().buffer), kop = x.SK.basisKopLees(o.tekst).kop; if (!o.hashKlopt || !kop) return 'KOP LEEST NIET';
  for (const e of kop.stukken) { const b = d.bestanden.get('basis/stuk/' + e[1]); if (!b) return 'STUK ' + e[0] + ' ONTBREEKT'; const s = await V.verkeerOntleed(b.bytes.slice().buffer); if (!s.hashKlopt || shaT(s.tekst) !== e[1] || Buffer.byteLength(s.tekst) !== e[2]) return 'STUK ' + e[0] + ' KLOPT NIET'; }
  return 'klopt'; };

controle('een basis maken en wegschrijven (BI): na indelen gaan de nieuwe stukken één voor één naar OneDrive (eerst kijken of ze er staan) en als laatste de kop; het toestel staat dan voor zijn basis in en een ander toestel vindt haar gelijk; een volgende basis stuurt alleen de stukken die veranderden; wie de vorige basis niet zelf nakeek, haalt eerst de stukken die anders zijn en kijkt ze na; van twee toestellen tegelijk maakt er één de basis en verliest de ander; een antwoord dat zoek raakt wordt teruggelezen; afbreken en opnieuw beginnen stuurt geen stuk twee keer; een toestel met werk dat wacht maakt geen basis', async (V) => {
  const uit = [];
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); d.geteld(); d.verzoeken.length = 0;
    uit.push('eerste: ' + await basisRonde(a) + ' ' + basisVerkeer(d) + ' ' + opDrive(d) + ' ' + await kopKlopt(V, d, a, 1) + ' ' + await basisVan(a));
    await a.stuur(); await b.ronde(); uit.push('de ander: ' + await basisVan(b));
    /* Meer werk, een tweede basis: alleen wat veranderde gaat mee, en de vorige kop is onthouden. */
    await vul(a, 1, 'b'); d.verzoeken.length = 0; uit.push('tweede: ' + await basisRonde(a) + ' ' + basisVerkeer(d) + ' ' + opDrive(d) + ' ' + await kopKlopt(V, d, a, 2) + ' ' + await basisVan(a));
    d.verzoeken.length = 0; uit.push('meteen nog een: ' + await basisRonde(a) + ' ' + basisVerkeer(d) + ' ' + opDrive(d));
    /* b vond basis 1 gelijk, las door en neemt 3 over: voorbij, dus niet nagekeken. Maakt b nu een basis, dan kijkt het de vorige eerst na. */
    await a.stuur(); await b.stuur(); await b.ronde(); await b.ronde(); const voor = await basisVan(b); d.verzoeken.length = 0;
    uit.push('een ander maakt de volgende: ' + voor + ' > ' + await basisRonde(b) + ' ' + basisVerkeer(d) + ' ' + opDrive(d) + ' ' + await kopKlopt(V, d, b, 4) + ' ' + await basisVan(b));
    /* Werk dat wacht: geen basis. */
    await b.tik([nieuw('bzz')]); d.verzoeken.length = 0; uit.push('werk wacht: ' + await basisRonde(b) + ' ' + basisVerkeer(d)); }
  /* Een toestel dat de vorige basis niet nakeek en andere stukken heeft: het haalt wat anders is. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), c = await toestel(d, V, P3, 'c');
    await vul(a, 2, 'a'); await basisRonde(a); await a.stuur(); await vul(c, 1, 'c'); await c.ronde(); await c.ronde(); const voor = await basisVan(c); d.verzoeken.length = 0;
    uit.push('nakijken: ' + voor + ' > ' + await basisRonde(c) + ' ' + basisVerkeer(d) + ' ' + await kopKlopt(V, d, c, 2) + ' ' + await basisVan(c));
    /* Het stuk van de vorige basis staat er niet meer, of de vorige kop niet: geen nieuwe basis. */
    const d2 = drive(), a2 = await toestel(d2, V, P1, 'a'), c2 = await toestel(d2, V, P3, 'c');
    await vul(a2, 2, 'a'); await basisRonde(a2); await a2.stuur(); await vul(c2, 1, 'c'); await c2.ronde(); await c2.ronde();
    const stuk = Array.from(d2.bestanden.keys()).filter((p) => p.startsWith('basis/stuk/')), bewaard = stuk.map((p) => [p, d2.bestanden.get(p)]); for (const p of stuk) d2.bestanden.delete(p);
    const r1 = await basisRonde(c2); for (const [p, b] of bewaard) d2.bestanden.set(p, b); const kopB = d2.bestanden.get('basis/kop/000001.json'); d2.bestanden.delete('basis/kop/000001.json'); await c2.open();
    const r2 = await basisRonde(c2); d2.bestanden.set('basis/kop/000001.json', kopB); uit.push('vorige basis beschadigd: stuk weg ' + r1 + ' kop weg ' + r2 + ' weer heel ' + await basisRonde(c2)); }
  /* Twee toestellen tegelijk: één maakt de basis, de ander verliest en neemt haar aan. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b');
    await vul(a, 2, 'a'); await b.ronde(); await vul(b, 1, 'b'); // a las het bestand van b nog niet: de twee maken een andere kop
    const u = await Promise.all([basisRonde(a), basisRonde(b)]);
    /* Wie van de twee wint, hangt van het toeval af (de hash rekent buiten de klok van de test): de winnaar staat vooraan. Wint b, dan
       loopt a achter op zijn basis (lezen); wint a, dan niet (geen). */
    const eerst = u[0].indexOf('gemaakt') === 0 ? [a, b] : [b, a];
    uit.push('tegelijk: ' + u.slice().sort().join(' en ') + ' ' + opDrive(d) + ' a ' + await basisVan(eerst[0]) + ' b ' + (await basisVan(eerst[1])).replace(eerst[0] === b ? /^lezen/ : /^geen/, 'zoals het hoort') + ' zelfde anker ' + ((await a.v.lees()).staat.basisHash === (await b.v.lees()).staat.basisHash)); }
  /* Het antwoord op het aanmaken van de kop raakt zoek: teruglezen, en het is de eigen kop. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); d.regels = [(pad) => (pad.startsWith('PUT') && pad.indexOf('basis/kop') !== -1 ? 'verloren' : null)]; d.verzoeken.length = 0;
    const r1 = await basisRonde(a); d.regels = []; uit.push('antwoord zoek: ' + r1 + ' ' + basisVerkeer(d) + ' ' + opDrive(d) + ' ' + await basisVan(a)); }
  /* Afbreken: de kop komt niet aan; opnieuw beginnen stuurt geen stuk twee keer. Ook bij een stuk dat halverwege mislukt, en bij wachten. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); d.regels = [(pad) => (pad.startsWith('PUT') && pad.indexOf('basis/kop') !== -1 ? 'gooi' : null)]; d.verzoeken.length = 0;
    const r1 = await basisRonde(a), v1 = basisVerkeer(d); d.regels = []; uit.push('kop komt niet aan: ' + r1 + ' ' + v1 + ' ' + opDrive(d) + ' ' + await basisVan(a) + ' > ' + await basisRonde(a) + ' ' + basisVerkeer(d) + ' ' + opDrive(d)); }
  { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); let n = 0; d.regels = [(pad) => (pad.startsWith('PUT') && pad.indexOf('basis/stuk') !== -1 && ++n === 1 ? 'gooi' : null)]; d.verzoeken.length = 0;
    const r1 = await basisRonde(a), v1 = basisVerkeer(d); d.regels = [(pad) => (pad.indexOf('basis/stuk') !== -1 && pad.endsWith('?$select=id') ? d.antwoord(429, {}, { 'Retry-After': '5' }) : null)];
    const r2 = await basisRonde(a), v2 = basisVerkeer(d); d.regels = []; d.nu += 10000; uit.push('een stuk mislukt: ' + r1 + ' ' + v1 + ' ' + opDrive(d) + ' > wachten ' + r2 + ' ' + v2 + ' > ' + await basisRonde(a) + ' ' + basisVerkeer(d) + ' ' + opDrive(d) + ' ' + await kopKlopt(V, d, a, 1)); }
  /* Een bestand dat klaarstaat, een indeling die weigert, een stuk dat te groot is (in bytes, niet in tekens). */
  { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); await a.tik([nieuw('azz')]); await a.v.stelSamen(d.nu); const klaar = a.ST.toestelStaat(a.t()); const r1 = await basisRonde(a); await a.stuur();
    const echtIndeel = a.bespied.toestelIndeel; a.bespied.toestelIndeel = () => Object.freeze({ schrijf: null, stukken: 0, gezet: 0, reden: 'controle', bij: 'x' }); const r2 = await basisRonde(a); a.bespied.toestelIndeel = echtIndeel;
    const echtLees = a.venster.lees; let keer = 0; a.venster.lees = async () => { const i = await echtLees(); return ++keer === 2 ? Object.assign({}, i, { stukken: [['open-0', 'é'.repeat(1100000)]] }) : i; };
    const r3 = await basisRonde(a); a.venster.lees = echtLees; uit.push('klaarstaand: ' + klaar.wachtend + klaar.verzegeld + ' ' + r1 + ' | indelen weigert: ' + r2 + ' | te groot: ' + r3 + ' ' + opDrive(d) + ' > ' + await basisRonde(a)); }
  /* De vorige basis heeft iets wat dit toestel niet kent: geen nieuwe basis. Een stuk met een andere inhoud dan zijn naam zegt telt als weg. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), c = await toestel(d, V, P3, 'c'); await vul(a, 2, 'a'); await basisRonde(a); await a.stuur();
    const kopPad = 'basis/kop/000001.json', kop = JSON.parse((await V.verkeerOntleed(d.bestanden.get(kopPad).bytes.slice().buffer)).tekst), oudHash = kop.stukken[0][1];
    const tekst = (await V.verkeerOntleed(d.bestanden.get('basis/stuk/' + oudHash).bytes.slice().buffer)).tekst, vreemd = tekst.replace('"a000"', '"zzzz"');
    kop.stukken[0][1] = shaT(vreemd); kop.stukken[0][2] = Buffer.byteLength(vreemd); d.zet('basis/stuk/' + shaT(vreemd), await V.verkeerVorm(vreemd)); d.zet(kopPad, await V.verkeerVorm(JSON.stringify(kop)));
    await vul(c, 1, 'c'); await c.ronde(); await c.ronde(); const voor = await basisVan(c), r1 = await basisRonde(c);
    d.zet('basis/stuk/' + shaT(vreemd), await V.verkeerVorm('[]')); const r2 = await basisRonde(c);
    uit.push('de vorige basis heeft meer: ' + (vreemd !== tekst) + ' ' + voor + ' > ' + r1 + ' | stuk met andere inhoud: ' + r2 + ' ' + opDrive(d)); }
  /* Het toestel las nog niet alles wat een wijzer belooft: geen basis. Kijken dat mislukt: geen basis. Twee keer vragen: één ronde. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'); await vul(a, 3, 'a'); d.regels = [(pad) => (pad.indexOf('log/' + P1 + '/3.json') !== -1 ? 'gooi' : null)]; await b.ronde(); d.regels = [];
    const r1 = await basisRonde(b); await b.ronde(); d.regels = [(pad) => (pad.indexOf('basis/stuk') !== -1 && pad.endsWith('?$select=id') ? 'gooi' : null)]; const r2 = await basisRonde(b), na = opDrive(d); d.regels = [];
    const samen = await Promise.all([b.verkeer.basisRonde(), b.verkeer.basisRonde()]);
    uit.push('niet bij: ' + r1 + ' | kijken mislukt: ' + r2 + ' ' + na + ' | twee keer gevraagd: ' + (samen[0] === samen[1]) + ' ' + samen[0].uitkomst + ' ' + opDrive(d)); }
  return uit.join(' | ');
}, 'eerste: gemaakt nr 1 K1 S1 G0 k0 P1 stukken 1 koppen 1 klopt geen anker 1 staat in voor 1 afgewezen - anders - | de ander: geen anker 1 staat in voor 1 afgewezen - anders - | tweede: gemaakt nr 2 K1 S1 G0 k0 P1 stukken 2 koppen 1,2 klopt geen anker 2 staat in voor 2 afgewezen - anders - | meteen nog een: gemaakt nr 3 K1 S0 G0 k0 P1 stukken 2 koppen 1,2,3 | een ander maakt de volgende: geen anker 3 staat in voor 3 afgewezen - anders - > gemaakt nr 4 K1 S0 G0 k0 P1 stukken 2 koppen 1,2,3,4 klopt geen anker 4 staat in voor 4 afgewezen - anders - | werk wacht: niet(bezig) K0 S0 G0 k0 P0 | nakijken: geen anker 1 staat in voor - afgewezen - anders - > gemaakt nr 2 K1 S1 G1 k0 P1 klopt geen anker 2 staat in voor 2 afgewezen - anders - | vorige basis beschadigd: stuk weg gemaakt nr 2 kop weg gemaakt nr 3 weer heel gemaakt nr 4 | tegelijk: gemaakt nr 1 en verloren nr 1 stukken 2 koppen 1 a geen anker 1 staat in voor 1 afgewezen - anders - b zoals het hoort anker 1 staat in voor - afgewezen - anders - zelfde anker true | antwoord zoek: gemaakt(netwerk) nr 1 K1 S1 G0 k1 P1 stukken 1 koppen 1 geen anker 1 staat in voor 1 afgewezen - anders - | kop komt niet aan: mislukt(netwerk) K1 S1 G0 k0 P1 stukken 1 koppen  geen anker - staat in voor - afgewezen - anders - > gemaakt nr 1 K1 S0 G0 k0 P1 stukken 1 koppen 1 | een stuk mislukt: mislukt(netwerk) K1 S1 G0 k0 P0 stukken 0 koppen  > wachten wacht K1 S0 G0 k0 P0 > gemaakt nr 1 K1 S1 G0 k0 P1 stukken 1 koppen 1 klopt | klaarstaand: 0true niet(bezig) | indelen weigert: niet(controle) | te groot: niet(groot) stukken 0 koppen  > gemaakt nr 1 | de vorige basis heeft meer: true geen anker 1 staat in voor - afgewezen - anders - > niet(controle) | stuk met andere inhoud: gemaakt nr 2 stukken 3 koppen 1,2 | niet bij: niet(achter) | kijken mislukt: mislukt(netwerk) stukken 0 koppen  | twee keer gevraagd: true gemaakt stukken 1 koppen 1');


/* == Herstellen met een basis (BJ) == */
controle('herstellen met een basis (BJ): een toestel dat herstelt haalt eerst de laatste basis (de wijzers, de kop, de stukken) en begint daarmee: het leest daarna alleen de logbestanden van na de basis en toont hetzelfde als de anderen; zijn onverstuurde werk blijft; mislukt een verzoek bij het halen, dan wordt er niet hersteld en lukt het een ronde later; mist de kop of een stuk, of vindt het toestel de basis niet bruikbaar, dan herstelt het in dezelfde ronde zonder basis', async (V) => {
  const uit = [], PH = 'hhhhhhh8';
  const schade = async (h) => { const st = (await h.m.Syncschil.schilLees()).staat; await h.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['laag', 'zzz', 'kapot']], weg: [] }); await h.open(); await h.ronde(); };
  const opToestel = async (h) => { await h.venster.bewaard(); const i = await h.m.Syncschil.schilLees(); return (h.ST.toestelStaat(h.t()).profiel === PH ? 'oude id' : 'nieuwe id') + ' hersteld ' + (i.staat.hersteld || []).length + ' wacht ' + h.ST.toestelStaat(h.t()).wachtend + ' anker ' + (i.staat.basisNr || '-') + ' gelezen ' + JSON.stringify(i.gelezen.map((g) => [g[0].slice(0, 1), g[1].nr])); };
  const logs = (d) => { const n = d.verzoeken.filter((p) => p.startsWith('log/') && p.endsWith(':/download')).length; return n; };
  /* a maakt vier bestanden en een basis, en daarna nog twee bestanden; h las alles, verstuurde één item en heeft er één wachten. */
  const begin = async () => { const d = drive(), a = await toestel(d, V, P1, 'a'), h = await toestel(d, V, PH, 'h'); await vul(a, 4, 'a'); await basisRonde(a); await a.stuur(); await vul(a, 2, 'b');
    await h.ronde(); await h.ronde(); await h.tik([nieuw('haa')]); await h.verstuur(); await h.tik([nieuw('hab')]); await a.ronde(); d.nu += 1000000; return { d, a, h }; };
  const eind = async (x) => { x.d.verzoeken.length = 0; for (let n = 0; n < 3; n++) { await x.h.ronde(); await x.h.verstuur(); await x.a.ronde(); } return 'logbestanden gelezen ' + logs(x.d) + ' items ' + x.h.aantal() + ' zelfde ' + (x.h.zicht() === x.a.zicht()); };
  { const x = await begin(); await schade(x.h); x.d.verzoeken.length = 0; const u = await x.h.verstuur(), v = basisVerkeer(x.d);
    const kopTekst = (await V.verkeerOntleed(x.d.bestanden.get('basis/kop/000001.json').bytes.slice().buffer)).tekst, hashGoed = (await x.h.m.Syncschil.schilLees()).staat.basisHash === shaT(kopTekst);
    uit.push('met basis: ' + u + ' ' + v + ' ' + await opToestel(x.h) + ' hash ' + hashGoed + ' > ' + await eind(x) + ' ' + await basisVan(x.h));
    /* De module onthield de kop: maakt dit toestel nu zelf een basis, dan leest het de vorige kop niet opnieuw. */
    x.d.verzoeken.length = 0; uit.push('daarna zelf een basis: ' + await basisRonde(x.h) + ' ' + basisVerkeer(x.d)); }
  /* Het hoogste nr dat een wijzer noemt telt; een wijzer zonder geldig nr telt niet mee. */
  { const x = await begin(); await basisRonde(x.a); await x.a.stuur(); x.d.zet('wijzer/' + P3 + '.json', '{"nr":0,"t":1,"b":1,"c":0}'); x.d.zet('wijzer/' + P2 + '.json', '{"nr":"x","b":9}');
    await schade(x.h); x.d.verzoeken.length = 0; const u = await x.h.verstuur(); uit.push('twee bases: ' + u + ' ' + basisVerkeer(x.d) + ' ' + await opToestel(x.h)); }
  { const x = await begin(); x.d.bestanden.delete('basis/kop/000001.json'); await schade(x.h); x.d.verzoeken.length = 0; const u = await x.h.verstuur(), v = basisVerkeer(x.d);
    uit.push('de kop mist: ' + u + ' ' + v + ' ' + await opToestel(x.h) + ' > ' + await eind(x)); }
  { const x = await begin(); for (const p of Array.from(x.d.bestanden.keys())) if (p.startsWith('basis/stuk/')) x.d.bestanden.delete(p); await schade(x.h); x.d.verzoeken.length = 0; const u = await x.h.verstuur(), v = basisVerkeer(x.d);
    uit.push('een stuk mist: ' + u + ' ' + v + ' ' + await opToestel(x.h) + ' > ' + await eind(x)); }
  /* Het toestel vindt de basis niet bruikbaar (een leeg stuk erin): in dezelfde ronde zonder basis. */
  { const x = await begin(), kopPad = 'basis/kop/000001.json', kop = JSON.parse((await V.verkeerOntleed(x.d.bestanden.get(kopPad).bytes.slice().buffer)).tekst);
    kop.stukken.push(['open-zzz', shaT('[]'), 2]); kop.stukken.sort((p, q) => (p[0] < q[0] ? -1 : 1)); x.d.zet('basis/stuk/' + shaT('[]'), await V.verkeerVorm('[]')); x.d.zet(kopPad, await V.verkeerVorm(JSON.stringify(kop)));
    await schade(x.h); x.d.verzoeken.length = 0; const u = await x.h.verstuur(), v = basisVerkeer(x.d); uit.push('niet bruikbaar: ' + u + ' ' + v + ' ' + await opToestel(x.h) + ' > ' + await eind(x)); }
  /* Een verzoek mislukt bij het halen (een stuk, de kop, een wijzer): niet herstellen; een ronde later lukt het. */
  for (const [wat, raak] of [['stuk', (pad) => pad.indexOf('basis/stuk') !== -1 && pad.endsWith(':/download')], ['kop', (pad) => pad.indexOf('basis/kop') !== -1], ['wijzer', (pad) => pad.indexOf('wijzer/' + P1 + '.json:/content') !== -1 && !pad.startsWith('PUT')], ['lijst', (pad) => pad.indexOf('wijzer:/children') !== -1]]) {
    const x = await begin(); await schade(x.h); x.d.regels = [(pad) => (raak(pad) ? 'gooi' : null)]; const u1 = await x.h.verstuur(), s1 = await opToestel(x.h); x.d.regels = [];
    uit.push(wat + ' mislukt: ' + u1 + ' ' + s1.replace(/ gelezen.*/, '') + ' > ' + await x.h.verstuur() + ' ' + (await opToestel(x.h)).replace(/ gelezen.*/, '')); }
  /* Er is geen basis: zoals het was. Een wijzer met kapotte inhoud telt als gelezen. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), h = await toestel(d, V, PH, 'h'); await vul(a, 2, 'a'); await h.ronde(); await h.tik([nieuw('haa')]); d.zet('wijzer/' + P3 + '.json', '{"nr":'); d.nu += 1000000;
    await schade(h); d.verzoeken.length = 0; const u = await h.verstuur(); uit.push('geen basis: ' + u + ' ' + basisVerkeer(d) + ' ' + await opToestel(h)); }
  return uit.join(' | ');
}, 'met basis: ophalen K0 S0 G1 k1 P0 nieuwe id hersteld 1 wacht 1 anker 1 gelezen [["a",4]] hash true > logbestanden gelezen 4 items 8 zelfde true geen anker 1 staat in voor 0 afgewezen 0 anders 0 | daarna zelf een basis: gemaakt nr 2 K1 S1 G1 k0 P1 | twee bases: ophalen K0 S0 G1 k1 P0 nieuwe id hersteld 1 wacht 1 anker 2 gelezen [["a",6],["h",1]] | de kop mist: ophalen K0 S0 G0 k0 P0 nieuwe id hersteld 1 wacht 1 anker - gelezen [] > logbestanden gelezen 8 items 8 zelfde true | een stuk mist: ophalen K0 S0 G0 k1 P0 nieuwe id hersteld 1 wacht 1 anker - gelezen [] > logbestanden gelezen 8 items 8 zelfde true | niet bruikbaar: ophalen K0 S0 G2 k1 P0 nieuwe id hersteld 1 wacht 1 anker - gelezen [] > logbestanden gelezen 8 items 8 zelfde true | stuk mislukt: mislukt(netwerk) oude id hersteld 0 wacht 1 anker 1 > ophalen nieuwe id hersteld 1 wacht 1 anker 1 | kop mislukt: mislukt(netwerk) oude id hersteld 0 wacht 1 anker 1 > ophalen nieuwe id hersteld 1 wacht 1 anker 1 | wijzer mislukt: mislukt(netwerk) oude id hersteld 0 wacht 1 anker 1 > ophalen nieuwe id hersteld 1 wacht 1 anker 1 | lijst mislukt: mislukt(netwerk) oude id hersteld 0 wacht 1 anker 1 > ophalen nieuwe id hersteld 1 wacht 1 anker 1 | geen basis: ophalen K0 S0 G0 k0 P0 nieuwe id hersteld 1 wacht 1 anker - gelezen []');


/* == Een basis maken als het tijd is (BL) == */
const alsNodig = async (x, telefoon) => { const u = await x.verkeer.basisAlsNodig(telefoon === true); return u.uitkomst + (u.reden ? '(' + u.reden + ')' : '') + (u.nr ? ' nr ' + u.nr : '') + (Object.isFrozen(u) && typeof u.wachtTot === 'number' ? '' : ' VORM'); };
/* Wat het toestel van de pogingen onthoudt: de laatste poging (tellen voor nu), en of er een reeks mislukte loopt. */
const pogingVan = async (x) => { await x.venster.bewaard(); const st = (await x.m.Syncschil.schilLees()).staat; return 'poging ' + (st.basisPoging ? Math.round((x.d.nu - st.basisPoging) / 1000) : '-') + ' mis ' + (st.basisMis ? 'ja' : '-'); };
const DAG = 86400000;

controle('een basis als het tijd is, het verkeer (BL1): vóór de eerste ophaalronde niet; zegt het toestel dat het geen tijd is, dan gaat er geen verzoek uit; anders maakt het verkeer de basis en hoort het toestel hoe het afliep, ook als het mislukte of met een fout eindigde, zodat er hooguit één poging per dag komt (op een telefoon per drie dagen); wie verliest van een ander heeft ook een poging gedaan; niet de baas of wachten telt niet als poging; twee keer tegelijk gevraagd is één keer gedaan', async (V) => {
  const uit = [];
  { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); d.verzoeken.length = 0;
    uit.push('voor de ronde: ' + await alsNodig(a) + ' ' + d.verzoeken.length + ' ' + await pogingVan(a)); await a.ronde(); d.verzoeken.length = 0;
    uit.push('eerste: ' + await alsNodig(a) + ' ' + basisVerkeer(d) + ' ' + await pogingVan(a)); uit.push('meteen weer: ' + await alsNodig(a) + ' ' + d.verzoeken.length);
    await a.stuur(); await vul(a, 1, 'b'); d.nu += DAG - 5000; d.verzoeken.length = 0; uit.push('net geen dag: ' + await alsNodig(a) + ' ' + d.verzoeken.length); d.nu += 5000; uit.push('een dag: ' + await alsNodig(a) + ' ' + basisVerkeer(d));
    await a.stuur(); await vul(a, 1, 'c'); d.nu += DAG; d.verzoeken.length = 0; uit.push('telefoon na een dag: ' + await alsNodig(a, true) + ' ' + d.verzoeken.length); d.nu += 2 * DAG; uit.push('na drie: ' + await alsNodig(a, true) + ' ' + basisVerkeer(d));
    await a.stuur(); d.nu += 5 * DAG; await a.tik([nieuw('azz')]); d.verzoeken.length = 0; uit.push('werk wacht: ' + await alsNodig(a) + ' ' + d.verzoeken.length + ' ' + await pogingVan(a));
    let vorm; try { await a.verkeer.basisAlsNodig('ja'); vorm = 'geen fout'; } catch (e) { vorm = 'fout'; } uit.push('telefoon is geen ja of nee: ' + vorm + ' ' + d.verzoeken.length); }
  /* Mislukt: de poging telt, een dag lang geen nieuwe; daarna lukt het en is de reeks voorbij. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); await a.ronde(); d.regels = [(pad) => (pad.indexOf('basis/stuk') !== -1 && pad.startsWith('PUT') ? 'gooi' : null)];
    const r1 = await alsNodig(a), p1 = await pogingVan(a); d.regels = []; d.verzoeken.length = 0; const r2 = await alsNodig(a), n2 = d.verzoeken.length; d.nu += DAG;
    uit.push('mislukt: ' + r1 + ' ' + p1 + ' > ' + r2 + ' ' + n2 + ' > ' + await alsNodig(a) + ' ' + await pogingVan(a)); }
  /* Het maken eindigt met een fout: de poging is gemeld, de fout komt door. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); await a.ronde(); const echt = a.venster.lees; a.venster.lees = () => { throw new Error('stuk'); };
    let r1; try { r1 = await alsNodig(a); } catch (e) { r1 = 'gooit ' + e.message; } a.venster.lees = echt; d.verzoeken.length = 0;
    uit.push('lezen lukt niet: ' + r1 + ' ' + await pogingVan(a) + ' > ' + await alsNodig(a) + ' ' + d.verzoeken.length); }
  { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); await a.ronde(); const echt = a.bespied.toestelBasis; a.bespied.toestelBasis = () => { throw new Error('stuk'); };
    let r1; try { r1 = await alsNodig(a); } catch (e) { r1 = 'gooit ' + e.message; } a.bespied.toestelBasis = echt; d.verzoeken.length = 0;
    uit.push('een fout: ' + r1 + ' ' + await pogingVan(a) + ' > ' + await alsNodig(a) + ' ' + d.verzoeken.length + ' ' + a.verkeer.staat().bezig); }
  /* Een ander was eerder: verloren, en ook dat was een poging. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'); await vul(a, 2, 'a'); await a.ronde(); await b.ronde(); await b.ronde(); const rb = await alsNodig(b); await vul(a, 1, 'c'); d.verzoeken.length = 0;
    uit.push('verloren: ' + rb + ' > ' + await alsNodig(a) + ' ' + basisVerkeer(d) + ' ' + await pogingVan(a) + ' ' + await basisVan(a)); }
  /* Wachten en niet de baas: geen poging. Tegelijk gevraagd, ook samen met basisRonde: één keer gedaan. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); await a.ronde(); d.regels = [(pad) => (pad.indexOf('basis/stuk') !== -1 ? d.antwoord(429, {}, { 'Retry-After': '60' }) : null)];
    const u = await a.verkeer.basisAlsNodig(false), p1 = await pogingVan(a); d.regels = []; d.verzoeken.length = 0; const r2 = await alsNodig(a), n2 = d.verzoeken.length; d.nu += 60000;
    const drie = [a.verkeer.basisAlsNodig(false), a.verkeer.basisAlsNodig(true), a.verkeer.basisRonde()], bezig = a.verkeer.staat().bezig, us = await Promise.all(drie);
    uit.push('wacht: ' + u.uitkomst + ' ' + (u.wachtTot - d.nu + 60000) + ' ' + p1 + ' > ' + r2 + ' ' + n2 + ' | tegelijk: ' + bezig + ' ' + (us[0] === us[1] && us[1] === us[2]) + ' ' + us[0].uitkomst + ' ' + basisVerkeer(d) + ' ' + ('wachtTot' in await a.verkeer.basisRonde()));
    const b = await toestel(d, V, P2, 'b', true); await b.ronde(); await b.ronde(); await vul(b, 1, 'b'); d.nu += 5 * DAG; const over = b.m.Syncschil.schilVenster({ profiel: P2, straks: () => {} }); await over.naarVoren(); await rust(); await rust(); d.verzoeken.length = 0;
    uit.push('niet de baas: ' + b.v.staat().baas + ' ' + await alsNodig(b) + ' ' + d.verzoeken.length);
    /* OneDrive vroeg te wachten (bij het ophalen) op een toestel dat niets te doen heeft: wacht. */
    const c = await toestel(d, V, P3, 'c'); await c.ronde(); d.regels = [(pad) => (pad.indexOf('children') !== -1 ? d.antwoord(429, {}, { 'Retry-After': '60' }) : null)]; await c.ronde(); d.regels = []; uit.push('wachten met werk: ' + await alsNodig(c)); }
  /* Een toestel zonder iets te doen: ook dan wacht en baas, niet "geen tijd". */
  { const d = drive(), c = await toestel(d, V, P3, 'c', true); await c.ronde(); d.regels = [(pad) => (pad.indexOf('children') !== -1 ? d.antwoord(429, {}, { 'Retry-After': '60' }) : null)]; await c.ronde(); d.regels = [];
    const r1 = await alsNodig(c); d.nu += 60000; const r2 = await alsNodig(c), over = c.m.Syncschil.schilVenster({ profiel: P3, straks: () => {} }); await over.naarVoren(); await rust(); await rust();
    uit.push('niets te doen: ' + r1 + ' > ' + r2 + ' > ' + c.v.staat().baas + ' ' + await alsNodig(c)); }
  /* De eigen wijzer is vermist (AY): eerst ophalen. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), c = await toestel(d, V, P3, 'c'); await vul(c, 1, 'c'); await a.ronde(); await a.tik([nieuw('aaa')]); await a.verstuur(); await a.tik([nieuw('aab')]); d.bestanden.delete('wijzer/' + P1 + '.json');
    const v1 = await a.verstuur(), w = a.verkeer.staat().wijzer; d.verzoeken.length = 0; uit.push('wijzer vermist: ' + v1 + ' ' + w + ' ' + a.ST.toestelBasisNodig(a.t(), { klok: d.nu, telefoon: false }).nodig + ' ' + await alsNodig(a) + ' ' + d.verzoeken.length);
    for (const p of Array.from(d.bestanden.keys())) if (p.startsWith('log/' + P1 + '/')) d.bestanden.delete(p);
    await a.ronde(); const w2 = a.verkeer.staat().wijzer; d.verzoeken.length = 0; uit.push('wijzer weg: ' + w2 + ' ' + a.ST.toestelBasisNodig(a.t(), { klok: d.nu, telefoon: false }).nodig + ' ' + await alsNodig(a) + ' ' + d.verzoeken.length); }
  /* De ophaalronde zegt of er werk is (BL3): na de basis van een ander moet de wijzer bijgewerkt; na het versturen niet meer; bij verder nooit. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'); await vul(a, 2, 'a'); await b.ronde(); const w0 = (await b.verkeer.ophaalRonde()).werk; await a.ronde(); await alsNodig(a); await a.stuur();
    const w1 = (await b.verkeer.ophaalRonde()).werk, plan = b.ST.toestelVerstuurPlan(b.t(), { klok: d.nu, vers: true }).stap; await b.verstuur(); const w2 = (await b.verkeer.ophaalRonde()).werk;
    const e = await toestel(d, V, P3, 'e'); await vul(a, 250, 'b'); await e.tik([nieuw('eaa')]); const u1 = await e.verkeer.ophaalRonde(), u2 = await e.verkeer.ophaalRonde();
    uit.push('werk: ' + w0 + ' ' + w1 + ' ' + plan + ' ' + w2 + ' | ' + u1.uitkomst + ' ' + u1.werk + ' ' + u2.uitkomst + ' ' + u2.werk); }
  /* Het indelen vond iets (reden controle): het toestel telt dat mee. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); await a.ronde(); const echt = a.bespied.toestelIndeel; a.bespied.toestelIndeel = () => Object.freeze({ schrijf: null, stukken: 0, gezet: 0, reden: 'controle' });
    const r1 = await alsNodig(a); a.bespied.toestelIndeel = echt; await a.venster.bewaard(); uit.push('controle: ' + r1 + ' keer ' + ((await a.m.Syncschil.schilLees()).staat.basisControleKeer || 0) + ' ' + await pogingVan(a)); }
  return uit.join(' | ');
}, 'voor de ronde: niet(ophalen) 0 poging - mis - | eerste: gemaakt nr 1 K1 S1 G0 k0 P1 poging 0 mis - | meteen weer: niet(tijd) 0 | net geen dag: niet(tijd) 0 | een dag: gemaakt nr 2 K1 S1 G0 k0 P1 | telefoon na een dag: niet(tijd) 0 | na drie: gemaakt nr 3 K1 S1 G0 k0 P1 | werk wacht: niet(tijd) 0 poging 432001 mis - | telefoon is geen ja of nee: fout 0 | mislukt: mislukt(netwerk) poging 0 mis ja > niet(tijd) 0 > gemaakt nr 1 poging 0 mis - | lezen lukt niet: niet(lees) poging 0 mis ja > niet(tijd) 0 | een fout: gooit stuk poging 0 mis ja > niet(tijd) 0 false | verloren: gemaakt nr 1 > verloren nr 1 K1 S1 G0 k1 P1 poging 0 mis - geen anker 1 staat in voor - afgewezen - anders - | wacht: wacht 60000 poging - mis - > wacht 0 | tegelijk: true true gemaakt K1 S1 G0 k0 P1 true | niet de baas: false baas 0 | wachten met werk: wacht | niets te doen: wacht > niet(tijd) > false baas | wijzer vermist: ophalen vermist true niet(ophalen) 0 | wijzer weg: weg true niet(ophalen) 0 | werk: false true teller false | verder false verder false | controle: niet(controle) keer 1 poging 0 mis ja');

controle('een basis als het tijd is, het ritme (BL2, BL3): zegt een ophaalronde dat er werk is, dan volgt er een verstuurronde zonder wijziging; na een ophaalronde die klaar gaf vraagt het ritme of er een basis moet komen (met of het een telefoon is), niet na verder of een mislukte ronde en niet als er geen gewone ronde meer mag; is hij gemaakt, dan volgt meteen een verstuurronde; baas en toegang stoppen het ritme; wachten telt; al het andere, ook een fout, verandert niets en de schermen horen de uitkomst van de ophaalronde; een verkeer zonder de functie wordt geweigerd', async (V) => {
  const uit = [];
  const begin = async (mobiel) => { const x = ritmeMet(V); x.o.mobiel = mobiel === true; x.r.terug(); await x.loop(20); x.log(); return x; };
  let x = await begin(); x.zet('B', 'niet:tijd'); await x.loop(200); uit.push('gevraagd: ' + x.log() + ' ' + x.r.staat().uitkomst + ' ' + x.r.staat().wachtend);
  x = await begin(true); x.zet('B', 'niet:tijd'); await x.loop(320); uit.push('telefoon: ' + x.log());
  x = await begin(); x.zet('B', 'gemaakt'); await x.loop(200); uit.push('gemaakt: ' + x.log() + ' ' + x.r.staat().wachtend);
  x = await begin(); x.zet('O', 'verder', 'mislukt:netwerk', 'klaar'); x.zet('B', 'niet:tijd'); await x.loop(240); uit.push('verder en mislukt: ' + x.log());
  x = await begin(); x.zet('B', 'baas'); await x.loop(400); uit.push('baas: ' + x.log() + ' ' + x.r.staat().gestopt);
  x = await begin(); x.zet('B', 'mislukt:toegang'); await x.loop(400); uit.push('toegang: ' + x.log() + ' ' + x.r.staat().gestopt);
  x = await begin(); x.zet('B', 'mislukt:netwerk', 'gooi', 'verloren', 'niet:bezig'); await x.loop(760); uit.push('de rest: ' + x.log() + ' ' + x.r.staat().uitkomst + x.r.staat().reden + ' ' + x.r.staat().gestopt + x.r.staat().stil + ' ' + x.r.staat().wachtTot);
  x = await begin(); x.zet('B', { uitkomst: 'wacht', reden: '', wachtTot: x.d.nu + 500000 }); await x.loop(900); uit.push('wacht: ' + x.log());
  /* De ophaalronde zei baas, of er is herstel gevraagd: geen vraag om een basis. */
  x = await begin(); x.zet('O', 'baas'); x.zet('B', 'gemaakt'); await x.loop(400); uit.push('ophalen zei baas: ' + x.log());
  x = await begin(); x.zet('O', { uitkomst: 'klaar', reden: '', wachtTot: 0, straks: () => x.r.herstel() }); x.zet('B', 'gemaakt'); x.zet('H', 'hang'); await x.loop(200); uit.push('herstel gevraagd: ' + x.log());
  /* De ophaalronde zegt dat er werk is (BL3): een verstuurronde, zonder wijziging. */
  x = await begin(); x.zet('O', { uitkomst: 'klaar', werk: true }, { uitkomst: 'verder', werk: true }); await x.loop(200); uit.push('werk: ' + x.log() + ' ' + x.r.staat().wachtend);
  let zonder; try { ritmeMet(V, (k) => { k.verkeer = Object.assign({}, k.verkeer, { basisAlsNodig: undefined }); }); zonder = 'ok'; } catch (e) { zonder = 'geweigerd'; } uit.push('zonder de functie: ' + zonder);
  return uit.join(' | ');
}, 'gevraagd: O180 B180 klaar false | telefoon: O300 Bt300 | gemaakt: O180 B180 V180 false | verder en mislukt: O180 O182 O197 B197 | baas: O180 B180 baas | toegang: O180 B180 toegang | de rest: O180 B180 O360 B360 O540 B540 O720 B720 klaar  0 | wacht: O180 B180 O520 O700 O880 | ophalen zei baas: O180 | herstel gevraagd: O180 H180 | werk: O180 V182 false | zonder de functie: geweigerd');

/* == Beginnen vanaf de basis bij een grote achterstand (BM) == */
controle('beginnen vanaf de basis (BM): een toestel dat meer dan 300 bestanden achterloopt terwijl de basis dat tot 300 of minder terugbrengt, begint in zijn ophaalronde opnieuw vanaf die basis (een nieuwe id, de stukken in plaats van de bestanden) en leest daarna alleen wat na de basis kwam; het toont hetzelfde als een toestel dat alles las en zijn onverstuurde werk komt aan; bij 300 of minder achterstand, of als de basis te weinig scheelt, leest het gewoon; lukt het beginnen niet (geen bruikbare basis, de rem, een mislukt verzoek), dan leest het gewoon verder en probeert het niet opnieuw; bij wachten later opnieuw', async (V) => {
  const uit = [];
  /* a schrijft `voor` bestanden, maakt een basis, en schrijft er `na` bij; z las alles één voor één (ter vergelijking). */
  const begin = async (voor, na) => { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, voor, 'a'); await a.ronde(); await basisRonde(a); await a.stuur(); if (na) await vul(a, na, 'b'); return { d, a }; };
  const loop = async (x, h, max) => { const us = []; for (let i = 0; i < (max || 6); i++) { const u = await h.verkeer.ophaalRonde(); us.push(u.uitkomst + (u.reden ? '(' + u.reden + ')' : '')); if (u.uitkomst !== 'verder') break; } return us.join(); };
  const telling = (d) => { const v = d.verzoeken.splice(0), n = (f) => v.filter(f).length; return 'log ' + n((p) => p.indexOf('log/') !== -1 && p.endsWith(':/download')) + ' stuk ' + n((p) => p.indexOf('basis/stuk/') !== -1 && p.endsWith(':/download')); };
  const wie = (h, p) => (h.ST.toestelStaat(h.t()).profiel === p ? 'oude id' : 'nieuwe id');
  { const x = await begin(305, 3), h = await toestel(x.d, V, P2, 'h'), z = await toestel(x.d, V, P3, 'z'); await h.tik([nieuw('haa')]); x.d.verzoeken.length = 0;
    const r = await loop(x, h), t = telling(x.d); await h.verstuur(); await loop(x, z, 9); await loop(x, z); await loop(x, h);
    uit.push('305 achter: ' + r + ' ' + t + ' ' + wie(h, P2) + ' items ' + h.aantal() + ' zelfde ' + (h.ids() === z.ids()) + ' eigen werk ' + (z.ids().indexOf('haa') !== -1)); }
  { const x = await begin(299, 1), h = await toestel(x.d, V, P2, 'h'); x.d.verzoeken.length = 0; uit.push('300 achter: ' + await loop(x, h) + ' ' + telling(x.d) + ' ' + wie(h, P2) + ' items ' + h.aantal()); }
  { const x = await begin(2, 303), h = await toestel(x.d, V, P2, 'h'); x.d.verzoeken.length = 0; uit.push('de basis scheelt te weinig: ' + await loop(x, h) + ' ' + telling(x.d) + ' ' + wie(h, P2) + ' items ' + h.aantal()); }
  /* Geen bruikbare basis (een stuk mist): niet beginnen, gewoon lezen; ook de volgende ronde probeert het niet opnieuw. */
  { const x = await begin(505, 1), h = await toestel(x.d, V, P2, 'h'); const stukken = Array.from(x.d.bestanden.keys()).filter((p) => p.startsWith('basis/stuk/')), bewaard = stukken.map((p) => [p, x.d.bestanden.get(p)]); for (const p of stukken) x.d.bestanden.delete(p);
    x.d.verzoeken.length = 0; const u1 = await h.verkeer.ophaalRonde(), t1 = telling(x.d); for (const [p, b] of bewaard) x.d.bestanden.set(p, b); const r2 = await loop(x, h), t2 = telling(x.d);
    uit.push('een stuk mist: ' + u1.uitkomst + (u1.reden ? '(' + u1.reden + ')' : '') + ' ' + t1 + ' > ' + r2 + ' ' + t2 + ' ' + wie(h, P2) + ' items ' + h.aantal()); }
  /* De rem (twee keer hersteld in een dag): niet beginnen, en het versturen ligt er niet stil van. */
  { const x = await begin(305, 1), h = await toestel(x.d, V, P2, 'h'); h.v.doe((t) => ({ schrijf: null })); const st = (await h.m.Syncschil.schilLees()).staat;
    await h.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'hersteld', [x.d.nu - 1000, x.d.nu - 500]]], weg: [] }); await h.open(); x.d.verzoeken.length = 0;
    const r = await loop(x, h), t = telling(x.d); await h.tik([nieuw('hab')]); uit.push('de rem: ' + r + ' ' + t + ' ' + wie(h, P2) + ' items ' + h.aantal() + ' versturen ' + await h.verstuur()); }
  /* Een verzoek mislukt bij het halen van een stuk: gewoon lezen. OneDrive vraagt te wachten: later opnieuw, en dan lukt het. */
  { const x = await begin(305, 1), h = await toestel(x.d, V, P2, 'h'); x.d.regels = [(pad) => (pad.indexOf('basis/stuk') !== -1 ? 'gooi' : null)]; const u1 = await h.verkeer.ophaalRonde(); x.d.regels = [];
    uit.push('een stuk mislukt: ' + u1.uitkomst + (u1.reden ? '(' + u1.reden + ')' : '') + ' ' + wie(h, P2) + ' > ' + await loop(x, h) + ' ' + wie(h, P2) + ' items ' + h.aantal()); }
  { const x = await begin(305, 1), h = await toestel(x.d, V, P2, 'h'); x.d.regels = [(pad) => (pad.indexOf('basis/stuk') !== -1 ? x.d.antwoord(429, {}, { 'Retry-After': '30' }) : null)]; const u1 = await h.verkeer.ophaalRonde(); x.d.regels = []; x.d.nu += 30000; x.d.verzoeken.length = 0;
    uit.push('wachten: ' + u1.uitkomst + ' ' + wie(h, P2) + ' > ' + await loop(x, h) + ' ' + telling(x.d) + ' ' + wie(h, P2) + ' items ' + h.aantal()); }
  /* Een wijzer was deze ronde niet te lezen: niet beginnen (deze ronde). */
  { const x = await begin(505, 1), h = await toestel(x.d, V, P2, 'h'); x.d.zet('wijzer/' + P3 + '.json', '{"nr":0,"t":1,"b":0,"c":0}');
    x.d.regels = [(pad) => (pad.indexOf('wijzer/' + P3 + '.json:/content') !== -1 ? x.d.antwoord(500, {}) : null)]; const u1 = await h.verkeer.ophaalRonde(); x.d.regels = [];
    uit.push('een wijzer niet gelezen: ' + u1.uitkomst + ' ' + wie(h, P2) + ' > ' + await loop(x, h) + ' ' + wie(h, P2)); }
  /* Het toestel vindt de basis niet bruikbaar (een leeg stuk erin): niet beginnen, ook niet zonder basis. */
  { const x = await begin(305, 1), h = await toestel(x.d, V, P2, 'h'), kopPad = 'basis/kop/000001.json', kop = JSON.parse((await V.verkeerOntleed(x.d.bestanden.get(kopPad).bytes.slice().buffer)).tekst);
    kop.stukken.push(['open-zzz', shaT('[]'), 2]); kop.stukken.sort((p, q) => (p[0] < q[0] ? -1 : 1)); x.d.zet('basis/stuk/' + shaT('[]'), await V.verkeerVorm('[]')); x.d.zet(kopPad, await V.verkeerVorm(JSON.stringify(kop)));
    x.d.verzoeken.length = 0; uit.push('niet bruikbaar: ' + await loop(x, h) + ' ' + telling(x.d) + ' ' + wie(h, P2) + ' items ' + h.aantal()); }
  /* OneDrive blijft om wachten vragen bij een stuk: na drie pogingen leest het toestel gewoon. Eindigt de poging met een fout, dan komt die door en leest de volgende ronde gewoon. */
  { const x = await begin(305, 1), h = await toestel(x.d, V, P2, 'h'), us = []; x.d.regels = [(pad) => (pad.indexOf('basis/stuk') !== -1 ? x.d.antwoord(429, {}, { 'Retry-After': '30' }) : null)];
    for (let i = 0; i < 4; i++) { us.push((await h.verkeer.ophaalRonde()).uitkomst); x.d.nu += 30000; } x.d.regels = []; uit.push('blijft wachten: ' + us.join() + ' ' + wie(h, P2) + ' > ' + await loop(x, h) + ' ' + wie(h, P2) + ' items ' + h.aantal()); }
  { const x = await begin(305, 1), h = await toestel(x.d, V, P2, 'h'), echt = h.venster.herstel; h.venster.herstel = () => { throw new Error('stuk'); }; let r1; try { r1 = (await h.verkeer.ophaalRonde()).uitkomst; } catch (e) { r1 = 'gooit ' + e.message; }
    h.venster.herstel = echt; uit.push('een fout: ' + r1 + ' > ' + await loop(x, h) + ' ' + wie(h, P2) + ' items ' + h.aantal() + ' ' + h.verkeer.staat().bezig); }
  return uit.join(' | ');
}, '305 achter: verder,klaar log 3 stuk 1 nieuwe id items 309 zelfde true eigen werk true | 300 achter: verder,verder,klaar log 300 stuk 0 oude id items 300 | de basis scheelt te weinig: verder,verder,klaar log 305 stuk 0 oude id items 305 | een stuk mist: verder log 200 stuk 0 > verder,verder,klaar log 306 stuk 0 oude id items 506 | de rem: verder,verder,klaar log 306 stuk 1 oude id items 307 versturen klaar | een stuk mislukt: verder oude id > verder,klaar oude id items 306 | wachten: wacht oude id > verder,klaar log 1 stuk 1 nieuwe id items 306 | een wijzer niet gelezen: verder oude id > verder,klaar nieuwe id | niet bruikbaar: verder,verder,klaar log 306 stuk 2 oude id items 306 | blijft wachten: wacht,wacht,wacht,verder oude id > verder,klaar oude id items 306 | een fout: gooit stuk > verder,verder,klaar oude id items 306 false');

/* == Opruimen: het verkeer haalt de logbestanden weg (BP) == */
/* Een OneDrive waar opgeruimd mag worden: a (P1) schreef `n` bestanden en maakte basis 1, b (P2) vond die gelijk en zei dat in zijn wijzer; ruim een maand later maakte a basis 2. */
const ruimKlaar = async (V, n) => {
  const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'); await vul(a, n, 'a'); await a.ronde(); await b.ronde(); await b.ronde(); await b.ronde(); await b.tik([nieuw('bca')]); await b.stuur(); await a.ronde();
  await alsNodig(a); await a.stuur(); await b.ronde(); await b.ronde(); await b.stuur(); await a.ronde(); d.nu += 31 * DAG; await a.tik([nieuw('azz')]); await a.stuur(); await a.ronde(); await alsNodig(a); await a.stuur(); d.verzoeken.length = 0; d.weggehaald = [];
  return { d, a, b };
};
const ruim = async (x) => { const u = await x.verkeer.ruimAlsNodig(); return u.uitkomst + (u.reden ? '(' + u.reden + ')' : '') + ' weg ' + u.weg + (Object.isFrozen(u) && typeof u.wachtTot === 'number' ? '' : ' VORM'); };
const logs = (d, p) => Array.from(d.bestanden.keys()).filter((q) => q.startsWith('log/' + p + '/')).length;
const ruimVerkeer = (d) => { const v = d.verzoeken.splice(0), n = (f) => v.filter(f).length; return 'lijst ' + n((q) => q.startsWith('basis/kop:/children')) + ' kop ' + n((q) => /^basis\/kop\/\d+\.json$/.test(q)) + ' weghalen ' + n((q) => q.startsWith('DELETE ')) + ' anders ' + n((q) => !q.startsWith('basis/kop') && !q.startsWith('DELETE ')); };
const ruimStaat = async (x) => { await x.venster.bewaard(); const st = (await x.m.Syncschil.schilLees()).staat; return (st.ruimTot || '-').replace(/"/g, '').replace(/aaaaaaa1/g, 'a').replace(/bbbbbbb2/g, 'b') + (st.ruimTijd ? ' vandaag' : ' nooit'); };

controle('opruimen, het verkeer (BP): mag het volgens het toestel, dan haalt het verkeer de lijst van de koppen, leest de kop van de grens en haalt de logbestanden van het plan weg, in porties van vijftig en hooguit honderd echt weg per keer; wat er al niet stond telt niet mee voor de honderd; mislukt een bestand, dan stopt het na die portie en gaat het de volgende dag verder waar het was; elke poging telt, dus hooguit één per dag; er gaat nooit iets anders weg dan een logbestand uit het plan', async (V) => {
  const uit = [];
  { const d0 = drive(), n0 = await toestel(d0, V, P1, 'n'); uit.push('voor de eerste ronde: ' + await ruim(n0) + ' ' + d0.verzoeken.length); }
  { const x = await ruimKlaar(V, 5), nodig = x.a.ST.toestelRuimNodig(x.a.t(), { klok: x.d.nu }), voor = logs(x.d, P1) + '/' + logs(x.d, P2), o0 = x.a.opdrachten;
    uit.push('gewoon: nagekeken ' + nodig.nagekeken + ' ' + voor + ' > ' + await ruim(x.a) + ' ' + ruimVerkeer(x.d) + ' meldingen ' + (x.a.opdrachten - o0) + ' over ' + logs(x.d, P1) + '/' + logs(x.d, P2) + ' ' + await ruimStaat(x.a) + ' alleen logbestanden ' + x.d.weggehaald.every((q) => /^log\/(aaaaaaa1|bbbbbbb2)\/\d+\.json$/.test(q)));
    uit.push('dezelfde dag: ' + await ruim(x.a) + ' ' + x.d.verzoeken.length); x.d.nu += DAG; uit.push('de dag erna: ' + await ruim(x.a) + ' ' + ruimVerkeer(x.d));
    /* De ander ruimt hetzelfde op: alles stond er al niet. */
    x.d.verzoeken.length = 0; await x.b.ronde(); await x.b.ronde(); x.d.verzoeken.length = 0; uit.push('de ander: ' + await ruim(x.b) + ' ' + ruimVerkeer(x.d) + ' ' + await ruimStaat(x.b)); }
  { const x = await ruimKlaar(V, 60), o0 = x.a.opdrachten; uit.push('zestig: ' + await ruim(x.a) + ' ' + ruimVerkeer(x.d) + ' meldingen ' + (x.a.opdrachten - o0) + ' over ' + logs(x.d, P1)); }
  { const x = await ruimKlaar(V, 120), o0 = x.a.opdrachten; const r1 = await ruim(x.a), v1 = ruimVerkeer(x.d), m1 = x.a.opdrachten - o0, over1 = logs(x.d, P1), s1 = await ruimStaat(x.a); x.d.nu += DAG;
    uit.push('honderdtwintig: ' + r1 + ' ' + v1 + ' meldingen ' + m1 + ' over ' + over1 + ' ' + s1 + ' > de dag erna ' + await ruim(x.a) + ' ' + ruimVerkeer(x.d) + ' over ' + logs(x.d, P1)); }
  /* Dertig stonden er al niet: die tellen niet mee voor de honderd. */
  { const x = await ruimKlaar(V, 160); for (let n = 1; n <= 30; n++) x.d.bestanden.delete('log/' + P1 + '/' + n + '.json'); uit.push('al weg: ' + await ruim(x.a) + ' ' + ruimVerkeer(x.d) + ' over ' + logs(x.d, P1) + ' ' + await ruimStaat(x.a)); }
  /* Een bestand lukt niet (500): de rest van de portie wel, daarna stopt het; de volgende dag verder vanaf dat bestand. */
  { const x = await ruimKlaar(V, 70); x.d.regels = [(pad) => (pad.startsWith('DELETE ') && pad.indexOf('log/' + P1 + '/7.json') !== -1 ? x.d.antwoord(500, {}) : null)]; const r1 = await ruim(x.a), v1 = ruimVerkeer(x.d), s1 = await ruimStaat(x.a), over1 = logs(x.d, P1); x.d.regels = [];
    const r2 = await ruim(x.a); x.d.nu += DAG; uit.push('een mislukt: ' + r1 + ' ' + v1 + ' over ' + over1 + ' ' + s1 + ' > ' + r2 + ' > de dag erna ' + await ruim(x.a) + ' ' + ruimVerkeer(x.d) + ' over ' + logs(x.d, P1) + ' ' + await ruimStaat(x.a)); }
  /* OneDrive vraagt te wachten bij het weghalen; de lijst mislukt; geen netwerk; de toegang. */
  { const x = await ruimKlaar(V, 5); x.d.regels = [(pad) => (pad.startsWith('DELETE ') && pad.indexOf('log/' + P1 + '/2.json') !== -1 ? x.d.antwoord(429, {}, { 'Retry-After': '60' }) : null)]; const u = await x.a.verkeer.ruimAlsNodig(); x.d.regels = [];
    uit.push('wachten: ' + u.uitkomst + ' weg ' + u.weg + ' ' + (u.wachtTot - x.d.nu) + ' ' + await ruimStaat(x.a) + ' > ' + await ruim(x.a)); }
  for (const [wat, regel] of [['geen netwerk bij het weghalen', (pad) => (pad.startsWith('DELETE ') ? 'gooi' : null)], ['de lijst mislukt', (pad) => (pad.indexOf('basis/kop:/children') !== -1 ? 'gooi' : null)], ['de kop mislukt', (pad) => (/basis\/kop\/000001\.json/.test(pad) ? 'gooi' : null)], ['geen toegang', (pad) => (pad.startsWith('DELETE ') ? 'x401' : null)]]) {
    const x = await ruimKlaar(V, 5); x.d.regels = [(pad) => { const u = regel(pad); return u === 'x401' ? x.d.antwoord(401, {}) : u; }]; const r1 = await ruim(x.a), v1 = ruimVerkeer(x.d); x.d.regels = []; uit.push(wat + ': ' + r1 + ' ' + v1 + ' over ' + logs(x.d, P1) + ' ' + await ruimStaat(x.a) + ' > ' + await ruim(x.a)); }
  /* Geen kop is oud genoeg; de kop van de grens leest niet. */
  { const x = await ruimKlaar(V, 5); x.d.bestanden.get('basis/kop/000002.json').gemaakt = x.d.bestanden.get('basis/kop/000001.json').gemaakt + 29 * DAG; uit.push('geen kop oud genoeg: ' + await ruim(x.a) + ' ' + ruimVerkeer(x.d) + ' ' + await ruimStaat(x.a)); }
  { const x = await ruimKlaar(V, 5); x.d.bestanden.get('basis/kop/000001.json').bytes = tekstBytes('rommel'); uit.push('de kop leest niet: ' + await ruim(x.a) + ' ' + ruimVerkeer(x.d) + ' over ' + logs(x.d, P1)); }
  /* Een naam die geen zes cijfers heeft telt niet, ook niet als hij oud genoeg lijkt. */
  { const x = await ruimKlaar(V, 5), k1 = x.d.bestanden.get('basis/kop/000001.json'); x.d.bestanden.get('basis/kop/000002.json').gemaakt = k1.gemaakt + 29 * DAG; x.d.zet('basis/kop/00001.json', k1.bytes, k1.gemaakt - 100 * DAG); x.d.zet('basis/kop/0000001.json', k1.bytes, k1.gemaakt - 100 * DAG);
    uit.push('een naam van vijf of zeven cijfers: ' + await ruim(x.a) + ' ' + ruimVerkeer(x.d)); }
  /* Het toestel geeft een plan met iets vreemds erin: er gaat geen enkel verzoek om weg te halen uit. */
  for (const vreemd of [{ profiel: '../wijzer', nr: 1 }, { profiel: P1, nr: 0 }, { profiel: P1, nr: '1' }]) { const x = await ruimKlaar(V, 5), echt = x.a.bespied.toestelRuimPlan; x.a.bespied.toestelRuimPlan = (t, k) => ({ bestanden: echt(t, k).bestanden.concat([vreemd]) });
    uit.push('vreemd plan: ' + await ruim(x.a) + ' ' + ruimVerkeer(x.d) + ' over ' + logs(x.d, P1)); }
  { const x = await ruimKlaar(V, 5); x.d.zet('basis/kop/notitie.txt', 'x'); x.d.zet('basis/kop/000000.json', 'x'); x.d.bestanden.get('basis/kop/000002.json').gemaakt = 'ooit'; uit.push('vreemde namen en een datum die niet leest: ' + await ruim(x.a) + ' ' + ruimVerkeer(x.d)); }
  /* Twee keer tegelijk gevraagd is één keer gedaan; een venster dat de baas niet is doet niets. */
  { const x = await ruimKlaar(V, 5), twee = [x.a.verkeer.ruimAlsNodig(), x.a.verkeer.ruimAlsNodig()], bezig = x.a.verkeer.staat().bezig, us = await Promise.all(twee); uit.push('tegelijk: ' + bezig + ' ' + (us[0] === us[1]) + ' ' + us[0].uitkomst + ' ' + ruimVerkeer(x.d));
    const y = await ruimKlaar(V, 5), echt = y.a.venster.staat; y.a.venster.staat = () => Object.assign({}, echt(), { baas: false }); uit.push('niet de baas: ' + await ruim(y.a) + ' ' + y.d.verzoeken.length);
    /* De baas kwijt tussen twee porties: de eerste portie is weg, daarna niets meer. */
    const z = await ruimKlaar(V, 70), over = z.a.m.Syncschil.schilVenster({ profiel: P1, straks: () => {} }); z.d.regels = [async (pad) => { if (pad.startsWith('DELETE ') && pad.indexOf('/50.json') !== -1) await over.naarVoren(); return null; }];
    const rz = await ruim(z.a), vz = ruimVerkeer(z.d); z.d.regels = []; await z.a.open(); await z.a.ronde(); z.d.verzoeken.length = 0;
    /* Overgenomen zonder dat dit venster het al weet: de melding vooraf mislukt, er gaat geen verzoek uit. */
    { const w = await ruimKlaar(V, 5), ander = w.a.m.Syncschil.schilVenster({ profiel: P1, straks: () => {} }); await ander.naarVoren(); w.d.verzoeken.length = 0; uit.push('overgenomen: ' + w.a.v.staat().baas + ' ' + await ruim(w.a) + ' ' + w.d.verzoeken.length + ' over ' + logs(w.d, P1)); }
    uit.push('de baas kwijt: ' + rz + ' ' + vz + ' over ' + logs(z.d, P1) + ' > weer de baas, dezelfde dag: ' + await ruim(z.a) + ' ' + z.d.verzoeken.length); }
  return uit.join(' | ');
}, 'voor de eerste ronde: niet(ophalen) weg 0 0 | gewoon: nagekeken 1 6/1 > klaar weg 6 lijst 1 kop 1 weghalen 6 anders 0 meldingen 2 over 1/0 [[a,5],[b,1]] vandaag alleen logbestanden true | dezelfde dag: niet(tijd) weg 0 0 | de dag erna: niets weg 0 lijst 1 kop 1 weghalen 0 anders 0 | de ander: klaar weg 0 lijst 1 kop 1 weghalen 6 anders 0 [[a,5],[b,1]] vandaag | zestig: klaar weg 61 lijst 1 kop 1 weghalen 61 anders 0 meldingen 3 over 1 | honderdtwintig: klaar weg 100 lijst 1 kop 1 weghalen 100 anders 0 meldingen 3 over 21 [[a,100]] vandaag > de dag erna klaar weg 21 lijst 1 kop 1 weghalen 21 anders 0 over 1 | al weg: klaar weg 100 lijst 1 kop 1 weghalen 130 anders 0 over 31 [[a,130]] vandaag | een mislukt: mislukt(storing) weg 49 lijst 1 kop 1 weghalen 50 anders 0 over 22 [[a,6]] vandaag > niet(tijd) weg 0 > de dag erna klaar weg 22 lijst 1 kop 1 weghalen 65 anders 0 over 1 [[a,70],[b,1]] vandaag | wachten: wacht weg 5 60000 [[a,1],[b,1]] vandaag > wacht weg 0 | geen netwerk bij het weghalen: mislukt(netwerk) weg 0 lijst 1 kop 1 weghalen 6 anders 0 over 6 - vandaag > niet(tijd) weg 0 | de lijst mislukt: mislukt(netwerk) weg 0 lijst 1 kop 0 weghalen 0 anders 0 over 6 - vandaag > niet(tijd) weg 0 | de kop mislukt: mislukt(netwerk) weg 0 lijst 1 kop 1 weghalen 0 anders 0 over 6 - vandaag > niet(tijd) weg 0 | geen toegang: mislukt(toegang) weg 0 lijst 1 kop 1 weghalen 6 anders 0 over 6 - vandaag > niet(tijd) weg 0 | geen kop oud genoeg: niets weg 0 lijst 1 kop 0 weghalen 0 anders 0 - vandaag | de kop leest niet: niets weg 0 lijst 1 kop 1 weghalen 0 anders 0 over 6 | een naam van vijf of zeven cijfers: niets weg 0 lijst 1 kop 0 weghalen 0 anders 0 | vreemd plan: mislukt(toestel) weg 0 lijst 1 kop 1 weghalen 0 anders 0 over 6 | vreemd plan: mislukt(toestel) weg 0 lijst 1 kop 1 weghalen 0 anders 0 over 6 | vreemd plan: mislukt(toestel) weg 0 lijst 1 kop 1 weghalen 0 anders 0 over 6 | vreemde namen en een datum die niet leest: niets weg 0 lijst 1 kop 0 weghalen 0 anders 0 | tegelijk: true true klaar lijst 1 kop 1 weghalen 6 anders 0 | niet de baas: baas weg 0 0 | overgenomen: true baas weg 0 0 over 6 | de baas kwijt: baas weg 50 lijst 1 kop 1 weghalen 50 anders 0 over 21 > weer de baas, dezelfde dag: niet(tijd) weg 0 0');

controle('opruimen, het ritme (BP5): na een ophaalronde die klaar gaf vraagt het ritme, na de vraag om een basis, om op te ruimen; niet na verder of een mislukte ronde; wachten telt, baas en toegang stoppen het ritme, al het andere (ook een fout) verandert niets; een verkeer zonder de functie wordt geweigerd', async (V) => {
  const uit = [];
  const begin = async () => { const x = ritmeMet(V); x.r.terug(); await x.loop(20); x.log(); return x; };
  let x = await begin(); x.zet('B', 'niet:tijd'); x.zet('R', 'klaar'); await x.loop(200); uit.push('gevraagd: ' + x.log() + ' ' + x.r.staat().uitkomst + ' ' + x.r.staat().wachtend);
  x = await begin(); x.zet('O', 'verder', 'mislukt:netwerk', 'klaar'); x.zet('R', 'klaar'); await x.loop(240); uit.push('verder en mislukt: ' + x.log());
  x = await begin(); x.zet('R', 'baas'); await x.loop(400); uit.push('baas: ' + x.log() + ' ' + x.r.staat().gestopt);
  x = await begin(); x.zet('R', 'mislukt:toegang'); await x.loop(400); uit.push('toegang: ' + x.log() + ' ' + x.r.staat().gestopt);
  x = await begin(); x.zet('R', 'mislukt:netwerk', 'gooi', 'niets', 'niet:tijd'); await x.loop(760); uit.push('de rest: ' + x.log() + ' ' + x.r.staat().uitkomst + x.r.staat().reden + ' ' + x.r.staat().gestopt + x.r.staat().stil + ' ' + x.r.staat().wachtTot);
  x = await begin(); x.zet('R', { uitkomst: 'wacht', reden: '', wachtTot: x.d.nu + 500000 }); await x.loop(900); uit.push('wacht: ' + x.log());
  x = await begin(); x.zet('B', 'baas'); x.zet('R', 'klaar'); await x.loop(400); uit.push('de basis zei baas: ' + x.log());
  let zonder; try { ritmeMet(V, (k) => { k.verkeer = Object.assign({}, k.verkeer, { ruimAlsNodig: undefined }); }); zonder = 'ok'; } catch (e) { zonder = 'geweigerd'; } uit.push('zonder de functie: ' + zonder);
  return uit.join(' | ');
}, 'gevraagd: O180 B180 R180 klaar false | verder en mislukt: O180 O182 O197 R197 | baas: O180 R180 baas | toegang: O180 R180 toegang | de rest: O180 R180 O360 R360 O540 R540 O720 R720 klaar  0 | wacht: O180 R180 O520 O700 O880 | de basis zei baas: O180 B180 | zonder de functie: geweigerd');

/* == Een logbestand dat is opgeruimd (BQ) == */
controle('een opgeruimd logbestand, het verkeer (BQ): een nieuw toestel dat maar een paar bestanden achterloopt terwijl de oudste zijn opgeruimd, merkt dat het eerste bestand er niet staat en begint de ronde erna vanaf de basis; daarna toont het hetzelfde als de anderen; zonder basis die het bestand dekt blijft het dat ene bestand vragen', async (V) => {
  const uit = [];
  { const x = await ruimKlaar(V, 5); await ruim(x.a); const h = await toestel(x.d, V, P3, 'h'), us = []; x.d.verzoeken.length = 0;
    for (let i = 0; i < 5; i++) { const u = await h.verkeer.ophaalRonde(); us.push(u.uitkomst + (u.gemeld.length ? '[' + u.gemeld.map((g) => g.reden + g.nr).join() + ']' : '')); if (u.uitkomst === 'klaar' && i > 1) break; }
    const v = x.d.verzoeken.splice(0); await x.a.ronde();
    uit.push('opgeruimd: ' + us.join(' ') + ' stukken gehaald ' + v.filter((q) => q.indexOf('basis/stuk/') !== -1 && q.endsWith(':/download')).length + ' ' + (h.ST.toestelStaat(h.t()).profiel === P3 ? 'oude id' : 'nieuwe id') + ' zelfde ' + (h.ids() === x.a.ids()) + ' items ' + h.aantal()); }
  /* De basis is niet te halen (een stuk mist): één poging, daarna leest het toestel gewoon en zegt de ronde niet meer "verder". */
  { const x = await ruimKlaar(V, 5); await ruim(x.a); for (const q of Array.from(x.d.bestanden.keys())) if (q.startsWith('basis/stuk/')) x.d.bestanden.delete(q); const h = await toestel(x.d, V, P3, 'h'), us = [];
    for (let i = 0; i < 5; i++) us.push((await h.verkeer.ophaalRonde()).uitkomst); uit.push('de basis is er niet: ' + us.join(' ') + ' ' + (h.ST.toestelStaat(h.t()).profiel === P3 ? 'oude id' : 'nieuwe id')); }
  /* Een hapering: OneDrive zegt één keer dat het bestand er niet staat terwijl het er wel staat. Het verkeer kijkt nog eens en begint niet vanaf de basis. */
  { const x = await ruimKlaar(V, 5), h = await toestel(x.d, V, P3, 'h'), us = []; let keer = 0; x.d.regels = [(pad) => (pad.indexOf('log/' + P1 + '/1.json') !== -1 && !pad.startsWith('DELETE') && keer++ === 0 ? x.d.antwoord(404, {}) : null)];
    for (let i = 0; i < 4; i++) us.push((await h.verkeer.ophaalRonde()).uitkomst); x.d.regels = []; await x.a.ronde(); uit.push('een hapering: ' + us.join(' ') + ' ' + (h.ST.toestelStaat(h.t()).profiel === P3 ? 'oude id' : 'nieuwe id') + ' zelfde ' + (h.ids() === x.a.ids())); }
  /* Het nog eens kijken mislukt (geen netwerk): dat telt niet als gat; het toestel begint nu niet vanaf de basis. */
  { const x = await ruimKlaar(V, 5); await ruim(x.a); const h = await toestel(x.d, V, P3, 'h'), gezien = new Map(); x.d.regels = [(pad) => { if (!/log\/[a-z0-9]+\/1\.json/.test(pad)) return null; const n = (gezien.get(pad) || 0) + 1; gezien.set(pad, n); return n > 1 ? 'gooi' : null; }];
    const u1 = (await h.verkeer.ophaalRonde()).uitkomst; x.d.regels = []; uit.push('nog eens kijken mislukt: ' + u1 + ' ' + (await h.verkeer.ophaalRonde()).uitkomst + ' ' + (h.ST.toestelStaat(h.t()).profiel === P3 ? 'oude id' : 'nieuwe id')); }
  /* Review 41 B2: het nieuwe toestel vergeet het gat niet. De app gaat dicht na de eerste ronde; één verzoek mislukt bij het halen van de basis en de app gaat dicht; de kop geeft één keer ten onrechte 404. Na opnieuw openen begint het alsnog. */
  for (const [wat, regel, sluit] of [['dicht na de eerste ronde', () => null, 1], ['een stuk mislukt en dicht', (pad) => (pad.indexOf('basis/stuk') !== -1 ? 'gooi' : null), 2], ['de kop één keer 404', (() => { let n = 0; return (pad, d) => (/basis\/kop\/\d+\.json$/.test(pad) && n++ === 0 ? d.antwoord(404, {}) : null); })(), 0], ['de kop twee keer 404 en dicht', (() => { let n = 0; return (pad, d) => (/basis\/kop\/\d+\.json$/.test(pad) && n++ < 4 ? d.antwoord(404, {}) : null); })(), 2]]) {
    const x = await ruimKlaar(V, 5); await ruim(x.a); const h = await toestel(x.d, V, P3, 'h'), us = []; x.d.regels = [(pad) => regel(pad, x.d)];
    for (let i = 0; i < 6; i++) { if (sluit && i === sluit) { x.d.regels = []; await h.open(); us.push('OPEN'); } us.push((await h.verkeer.ophaalRonde()).uitkomst); } await x.a.ronde();
    uit.push(wat + ': ' + us.join(' ') + ' zelfde ' + (h.ids() === x.a.ids())); }
  /* Een bestand mist dat geen basis dekt: het toestel leest de kop één keer en daarna niet meer. */
  { const x = await ruimKlaar(V, 5), h = await toestel(x.d, V, P3, 'h'); await h.verkeer.ophaalRonde(); await h.verkeer.ophaalRonde(); await vul(x.a, 1, 'n'); const n = logs(x.d, P1); x.d.bestanden.delete('log/' + P1 + '/' + n + '.json'); await h.open(); const tel = [];
    for (let i = 0; i < 3; i++) { x.d.verzoeken.length = 0; await h.verkeer.ophaalRonde(); tel.push(x.d.verzoeken.filter((q) => q.indexOf('basis/') !== -1).length); } uit.push('verzoeken om de basis per ronde: ' + tel.join()); }
  /* Een bestand mist dat geen basis dekt (het nieuwste): geen begin vanaf de basis; het toestel vraagt alleen dat bestand opnieuw. */
  { const x = await ruimKlaar(V, 5); await vul(x.a, 1, 'n'); const n = logs(x.d, P1), h = await toestel(x.d, V, P3, 'h'), bewaard = x.d.bestanden.get('log/' + P1 + '/' + n + '.json'); x.d.bestanden.delete('log/' + P1 + '/' + n + '.json'); const us = [];
    for (let i = 0; i < 4; i++) us.push((await h.verkeer.ophaalRonde()).uitkomst); x.d.bestanden.set('log/' + P1 + '/' + n + '.json', bewaard); us.push((await h.verkeer.ophaalRonde()).uitkomst); await x.a.ronde();
    uit.push('niet gedekt: ' + us.join(' ') + ' ' + (h.ST.toestelStaat(h.t()).profiel === P3 ? 'oude id' : 'nieuwe id') + ' zelfde ' + (h.ids() === x.a.ids())); }
  return uit.join(' | ');
}, 'opgeruimd: verder[ontbreekt1,ontbreekt1] verder klaar stukken gehaald 1 nieuwe id zelfde true items 7 | de basis is er niet: verder klaar klaar klaar klaar oude id | een hapering: klaar verder klaar klaar oude id zelfde true | nog eens kijken mislukt: klaar verder oude id | dicht na de eerste ronde: verder OPEN verder verder klaar klaar klaar zelfde true | een stuk mislukt en dicht: verder klaar OPEN verder verder klaar klaar zelfde true | de kop één keer 404: verder verder klaar klaar klaar klaar zelfde true | de kop twee keer 404 en dicht: verder verder OPEN klaar klaar klaar klaar zelfde true | verzoeken om de basis per ronde: 2,0,0 | niet gedekt: verder klaar klaar klaar klaar oude id zelfde true');

/* == Een toestel dat achterblijft op de basis (BV) == */
controle('een toestel dat achterblijft op de basis (BV, review 41 K2): is de wijzer van een ander toestel weg en had dit toestel zijn laatste werk nog niet, dan begint het vanaf de basis waar dat in zit, ook na heropenen en ook als het dat toestel nooit zag; heeft het zelf iets dat dan nergens meer te lezen is, dan niet; een kop die net pas gelezen is telt nog niet; in rust kost het geen verzoek', async (V) => {
  const uit = [], wie = (h, p) => (h.ST.toestelStaat(h.t()).profiel === p ? 'oude id' : 'nieuwe id'), keer = (d, deel) => d.verzoeken.filter((q) => q.indexOf(deel) !== -1).length;
  const rondes = async (h, n) => { const us = []; for (let i = 0; i < n; i++) us.push((await h.verkeer.ophaalRonde()).uitkomst); return us.join(' '); };
  /* h las alles; daarna schrijft b nog iets, dat alleen a leest en in basis 3 zet; dan is de wijzer van b weg. */
  const begin = async (nooit) => { const x = await ruimKlaar(V, 3), h = await toestel(x.d, V, P3, 'h'); if (nooit) x.d.bestanden.delete('wijzer/' + P2 + '.json'); await rondes(h, 3); if (nooit) { await h.venster.bewaard(); } x.h = h;
    await x.b.tik([nieuw('bzz')]); if (nooit) { await x.b.verstuur(); await x.b.ronde(); } await x.b.verstuur(); await x.a.ronde(); x.d.nu += 2 * DAG; await x.a.ronde(); x.basis = async () => { x.u = await alsNodig(x.a); await x.a.verstuur(); }; return x; };
  for (const [wat, nooit, open] of [['open', false, 0], ['heropend', false, 1], ['nooit gezien', true, 0]]) { const x = await begin(nooit), h = x.h; await x.basis(); x.d.bestanden.delete('wijzer/' + P2 + '.json'); const us = [await rondes(h, 1)]; if (open) await h.open(); us.push(await rondes(h, 5)); uit.push(wat + ': ' + x.u + ' ' + us.join(' > ') + ' ' + wie(h, P3) + ' zelfde ' + (h.ids() === x.a.ids())); }
  /* h heeft iets van een vierde toestel dat verder niemand las en waarvan de wijzer ook weg is: dan blijft het zoals het is. */
  { const x = await begin(false), h = x.h, g = await toestel(x.d, V, P4, 'g'); await rondes(g, 3); await g.tik([nieuw('gzz')]); await g.verstuur(); const b = x.d.bestanden.get('wijzer/' + P2 + '.json'); x.d.bestanden.delete('wijzer/' + P2 + '.json'); await rondes(h, 1); x.d.bestanden.delete('wijzer/' + P4 + '.json'); x.d.bestanden.set('wijzer/' + P2 + '.json', b); const gw = x.d.bestanden.get('wijzer/' + P2 + '.json'); await x.basis(); x.d.bestanden.delete('wijzer/' + P2 + '.json');
    x.d.verzoeken.length = 0; uit.push('zelf meer: ' + x.u + ' ' + await rondes(h, 5) + ' ' + wie(h, P3) + ' gzz ' + (h.ids().indexOf('gzz') !== -1) + ' bzz ' + (h.ids().indexOf('bzz') !== -1) + ' stukken gevraagd ' + keer(x.d, 'basis/stuk')); }
  /* Een wijzer weg zonder achterstand: na heropenen wordt de kop één keer gelezen, daarna niet meer. Zonder iets weg: geen verzoek. */
  for (const weg of [false, true]) { const x = await ruimKlaar(V, 3), h = await toestel(x.d, V, P3, 'h'); await rondes(h, 4); if (weg) x.d.bestanden.delete('wijzer/' + P2 + '.json'); await h.open(); const n = []; for (let i = 0; i < 3; i++) { x.d.verzoeken.length = 0; await rondes(h, 1); n.push(keer(x.d, 'basis/')); } uit.push('in rust' + (weg ? ', een wijzer weg' : '') + ': ' + n.join()); }
  /* Mist ook de kop, dan wordt daar hooguit één keer naar gekeken. */
  { const x = await ruimKlaar(V, 3), h = await toestel(x.d, V, P3, 'h'); await rondes(h, 4); x.d.bestanden.delete('wijzer/' + P2 + '.json'); for (const q of Array.from(x.d.bestanden.keys())) if (q.startsWith('basis/kop/')) x.d.bestanden.delete(q); await h.open(); const n = []; for (let i = 0; i < 3; i++) { x.d.verzoeken.length = 0; await rondes(h, 1); n.push(keer(x.d, 'basis/')); } uit.push('kop ook weg: ' + n.join()); }
  /* De eigen wijzer weg en in de basis staat meer van dit profiel dan dit toestel weet (teruggezette opslag): niet hier. Wordt er iets gemeld, dan ook niet. */
  { const x = await ruimKlaar(V, 3), st = (await x.a.m.Syncschil.schilLees()).staat; await x.a.ronde(); await x.a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'bestandNr', 2], ['staat', 'wijzerNr', 2]], weg: [] }); await x.a.open(); x.d.bestanden.delete('wijzer/' + P1 + '.json'); const h = await toestel(x.d, V, P3, 'h'); await x.b.tik([nieuw('bqq')]); await x.b.verstuur(); await x.b.ronde(); x.d.nu += 2 * DAG; await x.b.ronde(); const u = await alsNodig(x.b); await x.b.verstuur(); uit.push('eigen profiel: ' + u + ' ' + await rondes(x.a, 4) + ' ' + wie(x.a, P1)); }
  { const x = await begin(false), h = x.h; await x.basis(); x.d.bestanden.delete('wijzer/' + P2 + '.json'); await rondes(h, 1); await x.a.tik([nieuw('azq')]); await x.a.verstuur(); const f = 'log/' + P1 + '/' + logs(x.d, P1) + '.json', goed = x.d.bestanden.get(f); x.d.zet(f, tekstBytes('rommel')); const een = await rondes(h, 2); x.d.bestanden.set(f, goed); uit.push('iets gemeld: ' + een + ' > ' + await rondes(h, 4) + ' zelfde ' + (h.ids() === x.a.ids())); }
  /* De kop die h onthield is daarna weg: de kop eronder brengt h niets, dus het begint niet; de volgende basis wel. */
  { const x = await begin(false), h = x.h; await x.basis(); x.d.bestanden.delete('wijzer/' + P2 + '.json'); await rondes(h, 1); x.d.bestanden.delete('basis/kop/000003.json'); x.d.verzoeken.length = 0; const een = await rondes(h, 3), n = keer(x.d, 'basis/stuk'), id = wie(h, P3); await x.a.tik([nieuw('azq')]); await x.a.verstuur(); x.d.nu += 2 * DAG; await x.a.ronde(); const u = await alsNodig(x.a); await x.a.verstuur(); await h.open(); uit.push('onthouden kop weg: ' + een + ' stukken gevraagd ' + n + ' ' + id + ' > ' + u + ' ' + await rondes(h, 5) + ' zelfde ' + (h.ids() === x.a.ids())); }
  /* Hetzelfde als h zelf ook in die kop eronder staat: het eigen werk telt niet als iets dat h mist. */
  { const x = await ruimKlaar(V, 3), h = await toestel(x.d, V, P3, 'h'); await rondes(h, 4); await h.tik([nieuw('hqq')]); await h.verstuur(); x.d.nu += 2 * DAG; await x.a.ronde(); const u = [await alsNodig(x.a)]; await x.a.verstuur(); await rondes(h, 3); await x.b.ronde(); await x.b.tik([nieuw('bzz')]); await x.b.verstuur(); x.d.nu += 2 * DAG; await x.a.ronde(); u.push(await alsNodig(x.a)); await x.a.verstuur();
    x.d.bestanden.delete('wijzer/' + P2 + '.json'); await rondes(h, 1); x.d.bestanden.delete('basis/kop/000004.json'); const id = h.ST.toestelStaat(h.t()).profiel; x.d.verzoeken.length = 0; uit.push('zelf in de kop eronder: ' + u.join() + ' ' + await rondes(h, 3) + ' stukken gevraagd ' + keer(x.d, 'basis/stuk') + ' zelfde id ' + (h.ST.toestelStaat(h.t()).profiel === id)); }
  /* h las van a meer dan de kop eronder dekt, en die bestanden en de laatste kop zijn weg: ook al noemt de wijzer van a ze nog, h begint niet en houdt ze. */
  { const x = await ruimKlaar(V, 3), h = await toestel(x.d, V, P3, 'h'); await x.a.tik([nieuw('ahh')]); await x.a.verstuur(); await rondes(h, 4); x.d.nu += 2 * DAG; await x.a.ronde(); const u = await alsNodig(x.a); await x.a.verstuur(); for (const n of [2, 3]) x.d.bestanden.delete('basis/kop/00000' + n + '.json'); for (const q of Array.from(x.d.bestanden.keys())) if (q.startsWith('log/')) x.d.bestanden.delete(q);
    const st = (await h.m.Syncschil.schilLees()), g = st.gelezen.find((q) => q[0] === P2); await h.m.Syncschil.schilVoer({ beurt: st.staat.beurt, venster: st.staat.venster, zet: [['gelezen', P2, Object.assign({}, g[1], { nr: 0 })]], weg: [] }); await h.open(); x.d.verzoeken.length = 0; uit.push('meer dan de kop eronder: ' + u + ' ' + await rondes(h, 4) + ' ' + wie(h, P3) + ' ahh ' + (h.ids().indexOf('ahh') !== -1) + ' stukken gevraagd ' + keer(x.d, 'basis/stuk')); }
  /* Is een wijzer deze ronde niet te lezen, dan nog niet. */
  { const x = await begin(false), h = x.h; await x.basis(); x.d.bestanden.delete('wijzer/' + P2 + '.json'); await rondes(h, 1); await x.a.tik([nieuw('azq')]); await x.a.verstuur(); x.d.regels = [(pad) => (pad.indexOf('wijzer/' + P1) !== -1 ? 'gooi' : null)]; const een = await rondes(h, 2); x.d.regels = []; uit.push('wijzer niet te lezen: ' + een + ' > ' + await rondes(h, 4) + ' zelfde ' + (h.ids() === x.a.ids())); }
  return uit.join(' | ');
}, 'open: gemaakt nr 3 klaar > verder verder klaar klaar klaar nieuwe id zelfde true | heropend: gemaakt nr 3 klaar > klaar verder verder klaar klaar nieuwe id zelfde true | nooit gezien: gemaakt nr 3 klaar > verder verder klaar klaar klaar nieuwe id zelfde true | zelf meer: gemaakt nr 3 klaar verder klaar klaar klaar oude id gzz true bzz false stukken gevraagd 0 | in rust: 0,0,0 | in rust, een wijzer weg: 2,0,0 | kop ook weg: 3,0,0 | eigen profiel: verloren nr 2 klaar klaar klaar klaar oude id | iets gemeld: klaar klaar > verder verder klaar klaar zelfde true | onthouden kop weg: verder klaar klaar stukken gevraagd 0 oude id > gemaakt nr 4 klaar verder verder klaar klaar zelfde true | zelf in de kop eronder: gemaakt nr 3,gemaakt nr 4 verder klaar klaar stukken gevraagd 0 zelfde id true | meer dan de kop eronder: gemaakt nr 3 verder klaar klaar klaar oude id ahh true stukken gevraagd 0 | wijzer niet te lezen: klaar klaar > verder verder klaar klaar zelfde true');

/* == Een basis die verdwijnt, komt terug (BU) == */
controle('een basis die verdwijnt, komt terug (BU, review 41 I1, I2 en I3): is de laatste kop weg, dan begint een nieuw toestel vanaf de kop eronder en maakt wie bij is gewoon de volgende; vond het toestel die basis anders, dan niet; een stuk dat verdween komt bij de volgende basis terug; is alleen de eigen wijzer weg en is alles van dit toestel opgeruimd, dan komt de wijzer terug, maar in een map die leeggehaald is niet; een module mag nog eens vanaf een nieuwere basis beginnen, nooit twee keer vanaf dezelfde', async (V) => {
  const uit = [], wie = (h, p) => (h.ST.toestelStaat(h.t()).profiel === p ? 'oude id' : 'nieuwe id'), log = (p, n) => 'log/' + p + '/' + n + '.json', kop = (n) => 'basis/kop/' + String(n).padStart(6, '0') + '.json';
  const koppen = (d) => Array.from(d.bestanden.keys()).filter((q) => q.startsWith('basis/kop/')).map((q) => +q.slice(10, 16)).sort().join(), keer = (d, deel) => d.verzoeken.filter((q) => q.indexOf(deel) !== -1).length;
  const rondes = async (h, n) => { const us = []; for (let i = 0; i < n; i++) us.push((await h.verkeer.ophaalRonde()).uitkomst); return us.join(' '); };
  const meer = async (x, n, dagen) => { for (let i = 0; i < n; i++) { await x.a.tik([nieuw('m' + x.d.nu % 1000 + i)]); await x.a.stuur(); } x.d.nu += dagen * DAG; await x.a.ronde(); };
  /* De laatste kop is weg (2); kop 1 staat er nog. Een nieuw toestel begint vanaf kop 1, en a maakt gewoon kop 3. */
  { const x = await ruimKlaar(V, 5); await ruim(x.a); x.d.bestanden.delete(kop(2)); const h = await toestel(x.d, V, P3, 'h'), us = await rondes(h, 4); uit.push('laatste kop weg, nieuw toestel: ' + us + ' ' + wie(h, P3) + ' zelfde ' + (h.ids() === x.a.ids()));
    await x.a.open(); await x.a.ronde(); await meer(x, 1, 2); const u = await alsNodig(x.a); await x.a.stuur(); await rondes(h, 3); await x.b.ronde(); await x.b.ronde(); const v = await toestel(x.d, V, P4, 'v'); await rondes(v, 4); uit.push('volgende basis: ' + u + ' koppen ' + koppen(x.d) + ' ' + await basisVan(x.b) + ' zelfde ' + (h.ids() === x.a.ids()) + (v.ids() === x.a.ids())); }
  /* Alle koppen weg: een nieuw toestel kan niets, tot de volgende basis er is. */
  { const x = await ruimKlaar(V, 5); await ruim(x.a); x.d.bestanden.delete(kop(1)); x.d.bestanden.delete(kop(2)); const h = await toestel(x.d, V, P3, 'h'), us = await rondes(h, 3); await x.a.open(); await x.a.ronde(); await meer(x, 1, 2); const u = await alsNodig(x.a); await x.a.stuur(); await h.open(); uit.push('alle koppen weg: ' + us + ' ' + h.aantal() + ' > ' + u + ' > ' + await rondes(h, 4) + ' zelfde ' + (h.ids() === x.a.ids())); }
  /* De kop eronder halen mislukt: niets beslissen. */
  { const x = await ruimKlaar(V, 5); await ruim(x.a); x.d.bestanden.delete(kop(2)); const h = await toestel(x.d, V, P3, 'h'); x.d.regels = [(pad) => (pad.indexOf('basis/kop:/children') !== -1 ? 'gooi' : null)]; const een = await rondes(h, 2); x.d.regels = [(pad) => (pad.indexOf(kop(1)) !== -1 ? 'gooi' : null)]; const twee = await rondes(h, 1); x.d.regels = []; uit.push('eronder mislukt: ' + een + ' ' + twee + ' > ' + await rondes(h, 3) + ' zelfde ' + (h.ids() === x.a.ids())); }
  /* Vond dit toestel de basis anders en is de kop weg, dan bouwt het er niet op door. */
  { const x = await ruimKlaar(V, 5), st = (await x.a.m.Syncschil.schilLees()).staat; await x.a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'basisAnders', 2]], weg: [] }); x.d.bestanden.delete(kop(2)); await x.a.open(); await meer(x, 1, 2); uit.push('anders en weg: ' + await alsNodig(x.a) + ' koppen ' + koppen(x.d)); }
  /* Er staat een andere kop met hetzelfde nr dan die dit toestel kent: eerst nakijken, en daarop doorbouwen. */
  { const x = await ruimKlaar(V, 5), oud = JSON.parse(JSON.stringify((await x.a.m.Syncschil.schilLees()).staat)); await x.a.m.Syncschil.schilVoer({ beurt: oud.beurt, venster: oud.venster, zet: [['staat', 'basisHash', 'a'.repeat(64)]], weg: [] }); for (const q of Array.from(x.d.bestanden.keys())) if (q.startsWith('basis/stuk/')) x.d.bestanden.delete(q); await x.a.open(); await x.a.tik([{ a: 'zet', id: 'bca', v: 'prio', w: 'hoog' }]); await x.a.stuur(); x.d.nu += 2 * DAG; await x.a.ronde(); uit.push('andere kop met dat nr: ' + await alsNodig(x.a)); }
  /* Een stuk dat niet veranderde is weg: de volgende basis zet het terug, en kijkt elk stuk na. */
  { const x = await ruimKlaar(V, 5); await x.a.tik([{ a: 'nieuw', id: 'mpq', s: 'map', v: { naam: 'Map' } }, { a: 'nieuw', id: 'lsq', s: 'lijst', v: { naam: 'Lijst', map: 'mpq' } }, { a: 'nieuw', id: 'mqa', s: 'item', v: { naam: 'Actie', lijst: 'lsq' } }]); await x.a.stuur(); x.d.nu += 2 * DAG; await x.a.ronde(); const eerst = await alsNodig(x.a); await x.a.stuur(); await ruim(x.a);
    const nu = () => Array.from(x.d.bestanden.keys()).filter((q) => q.startsWith('basis/stuk/')), voor = nu(), k = JSON.parse(new TextDecoder().decode(x.d.bestanden.get(kop(3)).bytes).split('\n')[0]).stukken, stil = k.find((e) => e[0] === 'boom')[1]; x.d.bestanden.delete('basis/stuk/' + stil); await meer(x, 1, 2); x.d.verzoeken.length = 0; const u = await alsNodig(x.a); await x.a.stuur(); const h = await toestel(x.d, V, P3, 'h');
    for (let i = 1; i <= logs(x.d, P1) + 6; i++) x.d.bestanden.delete(log(P1, i)); uit.push('een stuk weg: ' + eerst + ' ' + u + ' terug ' + (nu().indexOf('basis/stuk/' + stil) !== -1) + ' stukken ' + k.length + ' ' + voor.length + ' ' + await rondes(h, 3) + ' zelfde ' + (h.ids() === x.a.ids())); }
  { const x = await ruimKlaar(V, 5);
    await meer(x, 1, 2); x.d.verzoeken.length = 0; x.d.regels = [(pad) => (pad.indexOf('basis/stuk/') !== -1 ? 'gooi' : null)]; const v = await alsNodig(x.a); uit.push('nakijken mislukt: ' + v + ' koppen ' + koppen(x.d)); }
  /* De eigen wijzer weg terwijl alles van dit toestel is opgeruimd (I3), met de laatste kop en met de kop eronder; in een leeggehaalde map niet, ook niet als de kop onthouden was. */
  for (const [wat, doe] of [['wijzer weg', () => null], ['wijzer en laatste kop weg', (d) => d.bestanden.delete(kop(2))], ['map leeg', (d) => d.bestanden.clear()], ['kijken mislukt', (d) => { d.regels = [(pad) => (pad.indexOf('basis/kop') !== -1 ? 'gooi' : null)]; }]]) {
    const x = await ruimKlaar(V, 5); await ruim(x.a); await x.b.ronde(); await x.b.ronde(); x.d.bestanden.delete('wijzer/' + P2 + '.json'); const over = logs(x.d, P2); doe(x.d); await x.b.tik([nieuw('bnw')]); const us = []; for (let i = 0; i < 3; i++) { us.push(await x.b.verstuur()); us.push((await x.b.verkeer.ophaalRonde()).uitkomst); } const st = x.b.verkeer.staat().wijzer; x.d.regels = []; await x.a.ronde(); uit.push(wat + ' (' + over + '): ' + us.join(' ') + ' ' + (st || '-') + ' ander ' + (x.a.ids().indexOf('bnw') !== -1)); }
  /* Een toestel dat nog nooit iets verstuurde (I3): zijn wijzer komt altijd terug. Verstuurde het iets dat geen basis dekt en dat weg is, dan niet. */
  for (const [wat, eerst] of [['nog niets verstuurd', false], ['iets dat geen basis dekt', true]]) {
    const x = await ruimKlaar(V, 5), h = await toestel(x.d, V, P4, 'h'); await h.verkeer.ophaalRonde(); await h.verkeer.ophaalRonde(); await h.verstuur(); if (eerst) { await h.tik([nieuw('heen')]); await h.verstuur(); }
    for (const q of Array.from(x.d.bestanden.keys())) if (q.indexOf(P4) !== -1) x.d.bestanden.delete(q); await meer(x, 1, 2); const u = await alsNodig(x.a); await x.a.stuur(); await h.verkeer.ophaalRonde(); await h.tik([nieuw('hnw')]); const us = []; for (let i = 0; i < 3; i++) { us.push(await h.verstuur()); us.push((await h.verkeer.ophaalRonde()).uitkomst); } await x.a.ronde(); uit.push(wat + ': ' + u + ' ' + us.join(' ') + ' ' + (h.verkeer.staat().wijzer || '-') + ' ander ' + (x.a.ids().indexOf('hnw') !== -1)); }
  /* De basis die dit toestel net zelf maakte noemt nog niemand: hij telt wel mee. */
  { const x = await ruimKlaar(V, 5); await meer(x, 1, 2); const u = await alsNodig(x.a); for (const q of Array.from(x.d.bestanden.keys())) if (q.indexOf(P1) !== -1) x.d.bestanden.delete(q); const us = [await x.a.verstuur(), await x.a.ronde(), await x.a.verstuur()]; uit.push('zelf gemaakt: ' + u + ' ' + us.join(' ') + ' ' + (x.a.verkeer.staat().wijzer || '-')); }
  for (const deel of ['basis/kop:/children', kop(1)]) { const x = await ruimKlaar(V, 5); await ruim(x.a); await x.b.ronde(); await x.b.ronde(); x.d.bestanden.delete('wijzer/' + P2 + '.json'); x.d.bestanden.delete(kop(2)); x.d.regels = [(pad) => (pad.indexOf(deel) !== -1 ? 'gooi' : null)]; await x.b.tik([nieuw('bnw')]); const u = await x.b.verstuur(); await x.b.ronde(); const st = x.b.verkeer.staat().wijzer; x.d.regels = []; await x.b.ronde(); await x.b.verstuur(); await x.a.ronde(); uit.push('eronder niet te lezen: ' + u + ' ' + st + ' > ander ' + (x.a.ids().indexOf('bnw') !== -1)); }
  /* De kop eronder is de hoogste die er wel staat, ook als de laatste er staat maar niet leest; en per ronde wordt er één keer gekeken. */
  { const x = await ruimKlaar(V, 5); await meer(x, 1, 2); await alsNodig(x.a); await x.a.stuur(); x.d.zet(kop(3), tekstBytes('rommel')); for (let i = 1; i <= 6; i++) x.d.bestanden.delete(log(P1, i)); x.d.bestanden.delete(log(P2, 1)); const h = await toestel(x.d, V, P3, 'h'); x.d.verzoeken.length = 0; const een = await rondes(h, 1), n = keer(x.d, 'basis/kop:/children'); uit.push('de hoogste eronder: ' + een + ' lijsten ' + n + ' ' + await rondes(h, 3) + ' zelfde ' + (h.ids() === x.a.ids()));
    for (const q of Array.from(x.d.bestanden.keys())) if (q.startsWith('basis/kop/')) x.d.bestanden.delete(q); const g = await toestel(x.d, V, P4, 'g'); x.d.verzoeken.length = 0; await rondes(g, 1); uit.push('geen kop: lijsten ' + keer(x.d, 'basis/kop:/children')); }
  /* Een kop met hetzelfde nr maar een andere hash, die wel klopt: de volgende sluit daarop aan. */
  { const x = await ruimKlaar(V, 5), st = (await x.a.m.Syncschil.schilLees()).staat; await x.a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'basisHash', 'a'.repeat(64)]], weg: [] }); await x.a.open(); await meer(x, 1, 2); const u = await alsNodig(x.a), lees = (n) => new TextDecoder().decode(x.d.bestanden.get(kop(n)).bytes); uit.push('sluit aan: ' + u + ' ' + (JSON.parse(lees(3).split('\n')[0]).vorig === lees(2).split('\n')[1])); }
  /* Bij wegklikken kwam alleen de wijzer aan en de laatste kop is weg: volgens de kop eronder is het nr nog nieuw, dus gewoon aanmaken onder dezelfde id. */
  { const x = await ruimKlaar(V, 5); await x.a.ronde(); await x.a.verstuur(); await x.a.tik([nieuw('aab')]); await x.a.v.stelSamen(x.d.nu); await x.a.verkeer.klaarzetten(); x.d.bestanden.delete(kop(2)); x.d.regels = [(pad) => (pad.startsWith('PUT ') && pad.indexOf('log/') !== -1 ? 'gooi' : null)]; const u = (await x.a.verkeer.verstuurNu()).uitkomst; x.d.regels = []; const w = await x.a.verstuur(); await x.b.ronde(); await x.b.ronde(); uit.push('alleen de wijzer, kop weg: ' + u + ' ' + w + ' ' + wie(x.a, P1) + ' ander ' + (x.b.ids().indexOf('aab') !== -1)); }
  /* Hetzelfde zonder enige kop; en een teruggezette opslag waarvan de wijzer al verder was: dat nr is gebruikt en opgeruimd, dus een nieuwe id. */
  { const x = await ruimKlaar(V, 5); await x.a.ronde(); await x.a.verstuur(); await x.a.tik([nieuw('aab')]); await x.a.v.stelSamen(x.d.nu); await x.a.verkeer.klaarzetten(); for (const n of [1, 2]) x.d.bestanden.delete(kop(n)); x.d.regels = [(pad) => (pad.startsWith('PUT ') && pad.indexOf('log/') !== -1 ? 'gooi' : null)]; await x.a.verkeer.verstuurNu(); x.d.regels = []; const w = await x.a.verstuur(); await x.b.ronde(); await x.b.ronde(); uit.push('alleen de wijzer, geen kop: ' + w + ' ' + wie(x.a, P1) + ' ander ' + (x.b.ids().indexOf('aab') !== -1)); }
  for (const [wat, weg] of [['kop eronder', [2]], ['geen kop', [1, 2]]]) { const x = await ruimKlaar(V, 12); for (let i = 0; i < 3; i++) await x.b.ronde(); for (let i = 1; i <= 13; i++) x.d.bestanden.delete(log(P1, i)); const st = (await x.a.m.Syncschil.schilLees()).staat;
    await x.a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'bestandNr', 11], ['staat', 'wijzerNr', 11], ['staat', 'wijzerEtag', 'oud']], weg: [] }); await x.a.open(); await x.a.tik([nieuw('ank')]); await x.a.v.stelSamen(x.d.nu); for (const n of weg) x.d.bestanden.delete(kop(n)); await x.a.ronde(); for (let i = 0; i < 3; i++) { await x.a.verstuur(); await x.a.ronde(); } for (let i = 0; i < 3; i++) await x.b.ronde(); uit.push('teruggezet, ' + wat + ': ' + wie(x.a, P1) + ' ander ' + (x.b.ids().indexOf('ank') !== -1)); }
  /* Een stuk weg terwijl dit toestel de vorige basis nog niet nakeek: het maakt de volgende; vond het haar anders, dan niet. */
  for (const anders of [0, 2]) { const x = await ruimKlaar(V, 5), st = (await x.a.m.Syncschil.schilLees()).staat; await x.a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'basisBevestigd', 1], ['staat', 'basisAnders', anders]], weg: [] }); for (const q of Array.from(x.d.bestanden.keys())) if (q.startsWith('basis/stuk/')) x.d.bestanden.delete(q); await x.a.open(); await meer(x, 1, 2); uit.push('stuk weg, niet nagekeken' + (anders ? ', anders' : '') + ': ' + await alsNodig(x.a)); }
  /* Er staat een andere kop met dat nr, met een item dat dit toestel niet heeft: het bouwt er niet op door. Klopt het stuk zelf niet, dan valt er niets na te kijken. */
  for (const stukHash of [null, 'b'.repeat(64)]) { const x = await ruimKlaar(V, 5), lees = (pad) => new TextDecoder().decode(x.d.bestanden.get(pad).bytes).split('\n')[0], k = JSON.parse(lees(kop(2))), e = k.stukken.find((q) => q[0] !== 'boom'), stuk = JSON.parse(lees('basis/stuk/' + e[1])); stuk.push(JSON.parse(JSON.stringify(stuk[0]).split(stuk[0].id).join('zzz')));
    const tekst = JSON.stringify(stuk), h = stukHash || require('crypto').createHash('sha256').update(tekst).digest('hex'); e[1] = h; e[2] = tekstBytes(tekst).length; x.d.zet('basis/stuk/' + h, await V.verkeerVorm(tekst)); x.d.zet(kop(2), await V.verkeerVorm(JSON.stringify(k))); await x.a.open(); await meer(x, 1, 2); uit.push('een andere kop met meer' + (stukHash ? ', het stuk klopt niet' : '') + ': ' + await alsNodig(x.a)); }
  /* Geen enkele kop en nog nooit iets verstuurd: de wijzer komt terug. */
  { const x = await ruimKlaar(V, 5), h = await toestel(x.d, V, P4, 'h'); await h.verkeer.ophaalRonde(); await h.verkeer.ophaalRonde(); await h.verstuur(); await meer(x, 1, 2); await alsNodig(x.a); await x.a.stuur(); await h.verkeer.ophaalRonde(); x.d.bestanden.delete('wijzer/' + P4 + '.json'); for (const n of [1, 2, 3]) x.d.bestanden.delete(kop(n)); const us = [await h.verstuur(), await h.ronde(), await h.verstuur()]; uit.push('nog niets verstuurd, geen kop: ' + us.join(' ') + ' ' + (h.verkeer.staat().wijzer || '-')); }
  /* De laatste kop en de eigen wijzer weg: wat de kop eronder dekt is opgeruimd, dus een nieuwe id. */
  { const x = await ruimKlaar(V, 12); for (let i = 0; i < 3; i++) await x.b.ronde(); await x.b.verstuur(); const dek = JSON.parse(new TextDecoder().decode(x.d.bestanden.get(kop(1)).bytes).split('\n')[0]).snede.find((q) => q[0] === P1)[1]; for (let i = 1; i <= dek; i++) x.d.bestanden.delete(log(P1, i)); const st = (await x.a.m.Syncschil.schilLees()).staat;
    await x.a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'bestandNr', dek - 1], ['staat', 'wijzerNr', dek], ['staat', 'wijzerEtag', 'oud']], weg: [] }); await x.a.open(); await x.a.tik([nieuw('ank')]); await x.a.v.stelSamen(x.d.nu); x.d.bestanden.delete(kop(2)); x.d.bestanden.delete('wijzer/' + P1 + '.json'); await x.a.ronde(); const u = await x.a.verstuur(); uit.push('kop eronder dekt het: ' + u + ' ' + wie(x.a, P1)); }
  /* Een module die al eens vanaf een basis begon, begint opnieuw vanaf een nieuwere; vanaf dezelfde niet. */
  { const x = await ruimKlaar(V, 5); await ruim(x.a); const h = await toestel(x.d, V, P3, 'h'), een = await rondes(h, 4); await meer(x, 3, 31); await alsNodig(x.a); await x.a.stuur(); const n = 6 + 3; for (let i = 6; i < n; i++) x.d.bestanden.delete(log(P1, i)); const twee = await rondes(h, 4), ok = h.ids() === x.a.ids();
    await meer(x, 2, 0); x.d.bestanden.delete(log(P1, 10)); x.d.verzoeken.length = 0; uit.push('nog eens: ' + een + ' > ' + twee + ' zelfde ' + ok + ' > zonder nieuwere: ' + await rondes(h, 3) + ' stukken gevraagd ' + keer(x.d, 'basis/stuk')); }
  return uit.join(' | ');
}, 'laatste kop weg, nieuw toestel: verder verder klaar klaar nieuwe id zelfde true | volgende basis: gemaakt nr 3 koppen 1,3 geen anker 3 staat in voor 3 afgewezen - anders - zelfde truetrue | alle koppen weg: klaar klaar klaar 0 > gemaakt nr 3 > verder verder klaar klaar zelfde true | eronder mislukt: klaar klaar klaar > verder verder klaar zelfde true | anders en weg: niet(vorig) koppen 1 | andere kop met dat nr: gemaakt nr 3 | een stuk weg: gemaakt nr 3 gemaakt nr 4 terug true stukken 3 4 verder verder klaar zelfde true | nakijken mislukt: mislukt(netwerk) koppen 1,2 | wijzer weg (0): ophalen klaar klaar klaar klaar klaar - ander true | wijzer en laatste kop weg (0): ophalen klaar klaar klaar klaar klaar - ander true | map leeg (0): ophalen klaar mislukt(wijzer) klaar mislukt(wijzer) klaar weg ander false | kijken mislukt (0): ophalen klaar ophalen klaar ophalen klaar vermist ander false | nog niets verstuurd: gemaakt nr 3 ophalen klaar klaar klaar klaar klaar - ander true | iets dat geen basis dekt: gemaakt nr 3 ophalen klaar mislukt(wijzer) klaar mislukt(wijzer) klaar weg ander false | zelf gemaakt: gemaakt nr 3 ophalen klaar klaar - | eronder niet te lezen: ophalen vermist > ander true | eronder niet te lezen: ophalen vermist > ander true | de hoogste eronder: verder lijsten 1 verder klaar klaar zelfde true | geen kop: lijsten 1 | sluit aan: gemaakt nr 3 true | alleen de wijzer, kop weg: mislukt klaar oude id ander true | alleen de wijzer, geen kop: klaar oude id ander true | teruggezet, kop eronder: nieuwe id ander true | teruggezet, geen kop: nieuwe id ander true | stuk weg, niet nagekeken: gemaakt nr 3 | stuk weg, niet nagekeken, anders: niet(vorig) | een andere kop met meer: niet(controle) | een andere kop met meer, het stuk klopt niet: gemaakt nr 3 | nog niets verstuurd, geen kop: ophalen klaar klaar - | kop eronder dekt het: klaar nieuwe id | nog eens: verder verder klaar klaar > verder verder klaar klaar zelfde true > zonder nieuwere: klaar klaar klaar stukken gevraagd 0');

/* == Eerst kijken wat er op OneDrive staat (BS) == */
controle('een gat en een klaarstaand bestand hangen af van OneDrive (BS): een kop die mist of een bestand dat niet leest is geen gat, een later bestand wist het gat niet; een klaarstaand bestand waarvan het nr al genoemd en opgeruimd is wordt eerst gelezen: hetzelfde telt als verstuurd, iets anders of niets gaat onder een nieuwe id verder, een mislukt verzoek laat alles staan; wegklikken doet dan niets', async (V) => {
  const uit = [], wie = (h, p) => (h.ST.toestelStaat(h.t()).profiel === p ? 'oude id' : 'nieuwe id'), log = (p, n) => 'log/' + p + '/' + n + '.json';
  const keer = (d, deel) => d.verzoeken.filter((q) => q.indexOf(deel) !== -1).length;
  /* Het gat. */
  for (const [wat, doe] of [['een later bestand hapert', (d, b1) => { let n = 0; d.bestanden.set(log(P2, 1), b1); d.regels = [(pad) => (pad.indexOf(log(P2, 1)) !== -1 && n++ === 0 ? d.antwoord(404, {}) : null)]; }], ['de kop mist', (d) => { for (const q of Array.from(d.bestanden.keys())) if (q.startsWith('basis/kop/')) d.bestanden.delete(q); }]]) {
    const x = await ruimKlaar(V, 5), us = [], b1 = x.d.bestanden.get(log(P2, 1)); await ruim(x.a); doe(x.d, b1); const h = await toestel(x.d, V, P3, 'h'); for (let i = 0; i < 4; i++) us.push((await h.verkeer.ophaalRonde()).uitkomst); uit.push(wat + ': ' + us.join(' ') + ' ' + wie(h, P3) + ' items ' + h.aantal()); }
  { const x = await ruimKlaar(V, 5), us = []; x.d.bestanden.delete(log(P2, 1)); const h = await toestel(x.d, V, P3, 'h'); for (let i = 0; i < 4; i++) us.push((await h.verkeer.ophaalRonde()).uitkomst); uit.push('precies op de grens: ' + us.join(' ') + ' ' + wie(h, P3) + ' items ' + h.aantal()); }
  { const x = await ruimKlaar(V, 5), h = await toestel(x.d, V, P3, 'h'); x.d.zet(log(P1, 1), tekstBytes('rommel')); x.d.verzoeken.length = 0; const u = await h.verkeer.ophaalRonde(); uit.push('leest niet: ' + u.uitkomst + ' ' + u.gemeld.map((g) => g.reden + g.nr).join() + ' gevraagd ' + keer(x.d, log(P1, 1))); }
  /* Een toestel met teruggezette opslag: nr 12 is het laatste dat het kent, 13 staat klaar; een ander exemplaar schreef 13 al en de basis dekt het. */
  const klaar13 = async (extra) => { const x = await ruimKlaar(V, 12), a = x.a; for (let i = 0; i < 3; i++) await x.b.ronde(); const st = (await a.m.Syncschil.schilLees()).staat; for (let i = 1; i <= 12; i++) x.d.bestanden.delete(log(P1, i));
    await a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'bestandNr', 12], ['staat', 'wijzerNr', 12], ['staat', 'wijzerEtag', 'oud']].concat(extra || []), weg: [] }); await a.open(); await a.tik([nieuw('ank')]); await a.v.stelSamen(x.d.nu); x.tekst = a.ST.toestelVerstuurPlan(a.t(), { klok: x.d.nu, vers: true }).tekst; return x; };
  const zie = async (x) => { for (let i = 0; i < 3; i++) await x.b.ronde(); return wie(x.a, P1) + ' ander ' + (x.b.ids().split(',').indexOf('ank') !== -1 ? 'ja' : 'nee'); };
  const put = (d) => d.verzoeken.filter((q) => q.startsWith('PUT ') && q.indexOf(log(P1, 13)) !== -1).length;
  for (const [wat, zet] of [['een ander bestand', () => null], ['niets', (x) => x.d.bestanden.delete(log(P1, 13))], ['hetzelfde bestand', async (x) => x.d.zet(log(P1, 13), await V.verkeerVorm(x.tekst))]]) {
    const x = await klaar13(); await zet(x); await x.a.ronde(); await x.a.verkeer.klaarzetten(); x.d.verzoeken.length = 0; const nu = (await x.a.verkeer.verstuurNu()).uitkomst + x.d.verzoeken.length, u = await x.a.verstuur(); await x.a.verstuur(); uit.push('er staat ' + wat + ': wegklikken ' + nu + ' ' + u + ' aangemaakt ' + put(x.d) + ' ' + await zie(x)); }
  for (const [wat, deel, vroeg] of [['het bestand', log(P1, 13), false], ['de kop', 'basis/kop/', true]]) {
    const x = await klaar13(); x.d.bestanden.delete(log(P1, 13)); const stuk = [(pad) => (pad.indexOf(deel) !== -1 ? 'gooi' : null)]; if (vroeg) x.d.regels = stuk; await x.a.ronde(); x.d.regels = stuk; x.d.verzoeken.length = 0;
    const u = await x.a.verstuur(), p = put(x.d), id = wie(x.a, P1); x.d.regels = []; await x.a.ronde(); await x.a.verstuur(); await x.a.verstuur(); uit.push(wat + ' komt niet door: ' + u + ' aangemaakt ' + p + ' ' + id + ' > ' + await zie(x)); }
  /* Alleen de eigen wijzer noemt de basis nog: ook dan is het nr opgeruimd. */
  { const x = await klaar13([['staat', 'basisNr', 0], ['staat', 'basisGezien', 0], ['staat', 'basisBevestigd', 0]]); x.d.bestanden.delete(log(P1, 13)); const b = x.d.bestanden.get('wijzer/' + P2 + '.json'), w = JSON.parse(new TextDecoder().decode(b.bytes)); x.d.zet('wijzer/' + P2 + '.json', JSON.stringify({ nr: w.nr, t: w.t, b: 0, c: 0 })); await x.a.ronde(); const u = await x.a.verstuur(); await x.a.verstuur(); uit.push('alleen de eigen wijzer noemt de basis: ' + u + ' ' + await zie(x)); }
  /* Herstel terwijl de kop mist: nieuw werk dat klaarstaat onder een nr dat nog niemand noemde gaat gewoon weg, niet opzij. */
  { const x = await ruimKlaar(V, 3), a = x.a; await a.tik([nieuw('ank')]); await a.v.stelSamen(x.d.nu); for (const q of Array.from(x.d.bestanden.keys())) if (q.startsWith('basis/kop/')) x.d.bestanden.delete(q); const st = (await a.m.Syncschil.schilLees()).staat;
    await a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'bestandNr', 'x']], weg: [] }); await a.open(); const u = (await a.verkeer.herstelRonde()).uitkomst; uit.push('herstel, de kop mist: ' + u + ' opzij ' + (await a.m.Syncschil.schilLees()).opzij.length + ' ' + await zie(x)); }
  /* Een gat terwijl de wijzer van een derde niet te lezen is: beginnen kan nog niet, dus de ronde vraagt niet meteen om nog een; het gat blijft onthouden. */
  { const x = await ruimKlaar(V, 5), us = []; await ruim(x.a); x.d.zet('wijzer/' + P4 + '.json', '{"nr":0,"t":1,"b":0,"c":0}'); const h = await toestel(x.d, V, P3, 'h'); x.d.regels = [(pad) => (pad.indexOf('wijzer/' + P4) !== -1 ? 'gooi' : null)];
    for (let i = 0; i < 6; i++) { if (i === 3) x.d.regels = []; us.push((await h.verkeer.ophaalRonde()).uitkomst); } uit.push('een wijzer niet te lezen: ' + us.join(' ') + ' ' + wie(h, P3) + ' items ' + h.aantal()); }
  return uit.join(' | ');
}, 'een later bestand hapert: verder verder klaar klaar nieuwe id items 7 | de kop mist: klaar klaar klaar klaar oude id items 0 | precies op de grens: verder verder klaar klaar nieuwe id items 7 | leest niet: klaar hash1 gevraagd 2 | er staat een ander bestand: wegklikken niets0 klaar aangemaakt 0 nieuwe id ander ja | er staat niets: wegklikken niets0 klaar aangemaakt 0 nieuwe id ander ja | er staat hetzelfde bestand: wegklikken niets0 klaar aangemaakt 0 oude id ander nee | het bestand komt niet door: mislukt(netwerk) aangemaakt 0 oude id > nieuwe id ander ja | de kop komt niet door: mislukt(netwerk) aangemaakt 0 oude id > nieuwe id ander ja | alleen de eigen wijzer noemt de basis: klaar nieuwe id ander ja | herstel, de kop mist: klaar opzij 0 nieuwe id ander ja | een wijzer niet te lezen: klaar klaar klaar verder klaar klaar nieuwe id items 7');

/* == De oude wijzer na opruimen (BR, review 41 B1) == */
controle('de oude wijzer na opruimen (BR): een toestel dat opnieuw begint of een nieuwe id neemt, telt zijn oude bestanden vanaf wat de laatste basis dekt; zijn de oudste opgeruimd, dan blijft de wijzer staan op het laatste bestand dat er is en komt wat het net verstuurde bij iedereen aan, ook bij een toestel dat vers begint; ook als het opruimen halverwege bleef steken; is de kop niet te lezen, dan gaat de wijzer nooit omlaag; een echt gat na de basis telt nog wel', async (V) => {
  const uit = [], kapot = async (h) => { const st = (await h.m.Syncschil.schilLees()).staat; await h.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['laag', 'zzz', 'kapot']], weg: [] }); await h.open(); await h.ronde(); };
  const wijzer = (d) => new TextDecoder().decode(d.bestanden.get('wijzer/' + P1 + '.json').bytes).replace(/"t":\d+/, 't');
  const heeft = (x) => (x.ids().split(',').indexOf('anx') !== -1 ? 'ja' : 'nee');
  /* a schreef 12 bestanden vóór basis 1; daarna `anx` in het laatste bestand. `weg`: welke bestanden er niet meer staan. */
  const probeer = async (naam, weg, doe, erna) => { const x = await ruimKlaar(V, 12), d = x.d, a = x.a; await a.tik([nieuw('anx')]); await a.verstuur(); const n = logs(d, P1);
    for (let i = 1; i <= n; i++) if (weg(i, n)) d.bestanden.delete('log/' + P1 + '/' + i + '.json');
    await doe(x, n); d.regels = []; if (erna) erna(x); const w = wijzer(d); for (let i = 0; i < 5; i++) await x.b.ronde(); const vers = await toestel(d, V, P3, 'v'); for (let i = 0; i < 4; i++) await vers.verkeer.ophaalRonde(); for (let i = 0; i < 3; i++) await a.ronde();
    uit.push(naam + ': ' + n + ' bestanden, wijzer ' + w + ' zelf ' + heeft(a) + ' ander ' + heeft(x.b) + ' vers ' + heeft(vers)); };
  const herstel = async (x) => { await kapot(x.a); await x.a.verstuur(); };
  const wissel = async (x) => { const st = (await x.a.m.Syncschil.schilLees()).staat; await x.a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'bestandNr', 5], ['staat', 'wijzerNr', 5], ['staat', 'wijzerEtag', 'oud']], weg: [] }); await x.a.open(); await x.a.ronde(); await x.a.verstuur(); };
  await probeer('herstel, 1 tot en met 12 opgeruimd', (i) => i <= 12, herstel);
  await probeer('herstel, niets opgeruimd', () => false, herstel);
  await probeer('herstel, opruimen bleef steken op 7', (i) => i <= 12 && i !== 7, herstel);
  await probeer('herstel, een echt gat na de basis', (i) => i <= 12, async (x, n) => { await vul(x.a, 3, 'g'); x.d.bestanden.delete('log/' + P1 + '/' + (n + 2) + '.json'); await herstel(x); });
  await probeer('herstel, de kop is er niet', (i) => i <= 12, async (x) => { x.kop = new Map(); for (const q of Array.from(x.d.bestanden.keys())) if (q.startsWith('basis/kop/')) { x.kop.set(q, x.d.bestanden.get(q)); x.d.bestanden.delete(q); } await herstel(x); }, (x) => { for (const [q, b] of x.kop) x.d.bestanden.set(q, b); });
  /* Een teruggezette oude opslag: het toestel denkt dat het bij bestand 5 is, merkt aan zijn wijzer dat het achterloopt en neemt een nieuwe id. */
  await probeer('nieuwe id na een teruggezette opslag, 1 tot en met 12 opgeruimd', (i) => i <= 12, wissel);
  /* Een bestand dat klaarstaat onder een nr dat al is opgeruimd (teruggezette opslag, BR6): aanmaken lukt, maar niemand leest het daar. Bij een nieuwe id gaat het werk mee, bij herstel gaat het opzij. */
  const oudKlaar = async (x, laag) => { const st = (await x.a.m.Syncschil.schilLees()).staat; await x.a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'bestandNr', laag], ['staat', 'wijzerNr', laag], ['staat', 'wijzerEtag', 'oud']], weg: [] }); await x.a.open(); await x.a.tik([nieuw('ank')]); await x.a.v.stelSamen(x.d.nu); };
  const ank = (x) => (x.ids().split(',').indexOf('ank') !== -1 ? 'ja' : 'nee'), opzij = async (x) => (await x.m.Syncschil.schilLees()).opzij.length;
  for (const soort of ['nieuwe id', 'nieuwe id, antwoord zoek', 'precies even ver', 'herstel', 'herstel in twee keer']) { const her = soort.startsWith('herstel'); const x = await ruimKlaar(V, 12); for (let i = 0; i < 3; i++) await x.b.ronde(); for (let i = 1; i <= 13; i++) x.d.bestanden.delete('log/' + P1 + '/' + i + '.json'); await oudKlaar(x, soort.startsWith('nieuwe id') ? 5 : 12); if (her) { const st = (await x.a.m.Syncschil.schilLees()).staat; await x.a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'bestandNr', 'x']], weg: [] }); await x.a.open(); 
      if (soort === 'herstel in twee keer') { x.d.regels = [(pad) => (pad.indexOf('log/' + P1 + ':/children') !== -1 ? 'gooi' : null)]; uit.push('eerste keer: ' + (await x.a.verkeer.herstelRonde()).uitkomst); x.d.regels = []; }
      uit.push('niet te lezen: ' + (await x.a.verkeer.herstelRonde()).uitkomst); }
    await x.a.ronde();
    if (soort.endsWith('zoek')) { x.d.regels = [(pad) => (pad.startsWith('PUT ') && pad.indexOf('log/' + P1 + '/') !== -1 ? 'verloren' : null)]; await x.a.verstuur(); x.d.regels = []; }
    for (let i = 0; i < 4; i++) { await x.a.verstuur(); await x.a.ronde(); } for (let i = 0; i < 4; i++) await x.b.ronde(); uit.push('klaar onder een opgeruimd nr, ' + soort + ': wijzer ' + wijzer(x.d) + ' zelf ' + ank(x.a) + ' ander ' + ank(x.b) + ' opzij ' + await opzij(x.a)); }
  /* Gewoon gebruik: bij wegklikken komt alleen de wijzer aan, het bestand niet. De volgende keer gaat het bestand gewoon weg; geen nieuwe id. */
  { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'); await a.ronde(); await a.tik([nieuw('aaa')]); await a.verstuur(); await a.tik([nieuw('aab')]); await a.v.stelSamen(d.nu); await a.verkeer.klaarzetten();
    d.regels = [(pad) => (pad.startsWith('PUT ') && pad.indexOf('log/') !== -1 ? 'gooi' : null)]; const u = (await a.verkeer.verstuurNu()).uitkomst; d.regels = []; const w = wijzer(d), u2 = await a.verstuur(); await b.ronde(); await b.ronde();
    uit.push('alleen de wijzer kwam aan: ' + u + ' ' + w + ' > ' + u2 + ' ' + (a.ST.toestelStaat(a.t()).profiel === P1 ? 'oude id' : 'nieuwe id') + ' ander ' + b.ids()); }
  /* Mislukt het kijken naar de basis of het lezen van de oude wijzer, dan komt er nog geen nieuwe id; later wel. */
  for (const [wat, regel] of [['wachten', (d) => (pad) => (pad.indexOf('wijzer:/children') !== -1 ? d.antwoord(429, {}, { 'Retry-After': '30' }) : null)], ['oude wijzer de tweede keer', (d) => { let n = 0; return (pad) => (pad.indexOf('wijzer/' + P1 + '.json:/content') !== -1 && ++n > 1 ? 'gooi' : null); }]]) {
    const x = await ruimKlaar(V, 3), st = (await x.a.m.Syncschil.schilLees()).staat; await x.a.m.Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet: [['staat', 'bestandNr', 2], ['staat', 'wijzerNr', 2], ['staat', 'wijzerEtag', 'oud']], weg: [] }); await x.a.open(); await x.a.ronde();
    x.d.regels = [regel(x.d)]; const u = await x.a.verstuur(), id = x.a.ST.toestelStaat(x.a.t()).profiel; x.d.regels = []; x.d.nu += 40000; await x.a.verstuur(); uit.push(wat + ': ' + u + ' ' + (id === P1 ? 'oude id' : 'nieuwe id') + ' > ' + (x.a.ST.toestelStaat(x.a.t()).profiel === P1 ? 'oude id' : 'nieuwe id')); }
  return uit.join(' | ');
}, 'herstel, 1 tot en met 12 opgeruimd: 14 bestanden, wijzer {"nr":14,t,"b":2,"c":2} zelf ja ander ja vers ja | herstel, niets opgeruimd: 14 bestanden, wijzer {"nr":14,t,"b":2,"c":2} zelf ja ander ja vers ja | herstel, opruimen bleef steken op 7: 14 bestanden, wijzer {"nr":14,t,"b":2,"c":2} zelf ja ander ja vers ja | herstel, een echt gat na de basis: 14 bestanden, wijzer {"nr":15,t,"b":2,"c":2} zelf ja ander ja vers ja | herstel, de kop is er niet: 14 bestanden, wijzer {"nr":14,t,"b":2,"c":2} zelf ja ander ja vers ja | nieuwe id na een teruggezette opslag, 1 tot en met 12 opgeruimd: 14 bestanden, wijzer {"nr":14,t,"b":2,"c":2} zelf ja ander ja vers ja | klaar onder een opgeruimd nr, nieuwe id: wijzer {"nr":13,t,"b":2,"c":2} zelf ja ander ja opzij 0 | klaar onder een opgeruimd nr, nieuwe id, antwoord zoek: wijzer {"nr":13,t,"b":2,"c":2} zelf ja ander ja opzij 0 | klaar onder een opgeruimd nr, precies even ver: wijzer {"nr":13,t,"b":2,"c":2} zelf ja ander ja opzij 0 | niet te lezen: klaar | klaar onder een opgeruimd nr, herstel: wijzer {"nr":13,t,"b":2,"c":2} zelf nee ander nee opzij 1 | eerste keer: mislukt | niet te lezen: klaar | klaar onder een opgeruimd nr, herstel in twee keer: wijzer {"nr":13,t,"b":2,"c":2} zelf nee ander nee opzij 1 | alleen de wijzer kwam aan: mislukt {"nr":2,t,"b":0,"c":0} > klaar oude id ander aaa,aab | wachten: wacht oude id > nieuwe id | oude wijzer de tweede keer: mislukt(netwerk) oude id > nieuwe id');

/* ---------- het begin (CA) ---------- */
/* De records van een stand met deze items, zoals overzetten ze geeft: met sleutels van omzet. */
const beginRecords = (SK, ids, tekst) => { const hs = SK.handelingenLees([{ a: 'nieuw', id: 'map1', s: 'map', v: { naam: 'M' }, h: 1000 }, { a: 'nieuw', id: 'lsa1', s: 'lijst', v: { naam: 'L', map: 'map1' }, h: 1001 }].concat(ids.map((id, n) => ({ a: 'nieuw', id, s: 'item', v: Object.assign({ naam: (tekst || 'oud ') + id, lijst: 'lsa1' }, n % 2 ? { klaar: '20' + (10 + n % 15) + '-03-01T10:00' } : {}), h: 1002 + n }))), 'omzet').hs, s = SK.standNieuw(new Map()); SK.standBijwerken(s, SK.rondeVan(s, hs)); return Array.from(SK.momentopname(s).values()); };
const OUD = ['ouda', 'oudb', 'oudc', 'oudd', 'oude'];
const beginVan = async (x, records) => { const u = await x.verkeer.beginRonde(records); return u.uitkomst + (u.reden ? '(' + u.reden + ')' : ''); };
/* Ophalen tot het klaar is, zoals het ritme doet; geeft de uitkomsten. */
const haalAlles = async (x) => { const uit = []; for (let i = 0; i < 6; i++) { const r = await x.ronde(); uit.push(r); if (!r.startsWith('verder')) break; } return uit.join('>'); };
const staatErOp = (d) => Array.from(d.bestanden.keys()).map((p) => p.replace(/^basis\/stuk\/.*/, 'stuk')).sort().join(' ');
controle('het begin (CA1, CA3): de bestaande gegevens staan als basis 1 op OneDrive, onder de naam van een verzonnen toestel; elk toestel, ook wie begon, haalt ze langs de gewone weg op; daarna werken ze gewoon samen, ook na een nieuwe basis en opruimen', async (V) => {
  const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'), rec = beginRecords(a.SK, OUD, 'één '), uit = [];
  uit.push(await beginVan(a, rec) + ' ' + staatErOp(d) + ' wijzer ' + new TextDecoder().decode(d.bestanden.get('wijzer/omzetten.json').bytes).replace(/"t":\d+/, '"t"') + ' eigen stand leeg ' + (a.ids() === ''));
  const kop = (await V.verkeerOntleed(d.bestanden.get('basis/kop/000001.json').bytes)).bestand; let maten = true; for (const e of kop.stukken) if (tekstBytes((await V.verkeerOntleed(d.bestanden.get('basis/stuk/' + e[1]).bytes)).tekst).length !== e[2]) maten = false; uit.push('maten ' + maten + ' kop ' + kop.nr + ' ' + JSON.stringify(kop.snede) + ' ' + kop.stukken.length + ' ' + a.SK.basisBegin(rec).map((e) => e[0]).join());
  uit.push(await haalAlles(a) + ' | ' + await haalAlles(b)); uit.push(a.ids() + ' ' + (a.zicht() === b.zicht()) + ' ' + (a.zicht() === rec.map((r) => r.id + '{' + a.SK.veldNamen(r).map((n) => n + '=' + a.SK.veldWaarde(r, n)).join(',') + '}').sort().join(' ')));
  await a.tik([nieuw('aaa'), { a: 'zet', id: 'ouda', v: 'naam', w: 'van a' }]); uit.push(await a.verstuur()); uit.push(await haalAlles(b)); await b.tik([{ a: 'zet', id: 'oudb', v: 'klaar', w: '' }]); await b.verstuur(); await haalAlles(a); uit.push((a.zicht() === b.zicht()) + ' ' + a.ids() + ' ' + (a.zicht().indexOf('van a') > 0));
  /* Een maand verder: een nieuwe basis bovenop die van het begin, en opruimen loopt niet vast op het bestand dat er nooit was. */
  d.nu += 2 * 86400000; const bs = await a.verkeer.basisRonde(); await a.verstuur(); await haalAlles(b); await b.verstuur(); await haalAlles(a); d.nu += 31 * 86400000; await a.tik([nieuw('aab')]); await a.verstuur(); await haalAlles(b); await b.verkeer.basisRonde(); await b.verstuur(); await haalAlles(a); await a.verstuur(); await haalAlles(b); d.nu += 86400000; const ruim = await b.verkeer.ruimAlsNodig();
  uit.push('basis ' + bs.uitkomst + ' ' + bs.nr + ' opruimen ' + ruim.uitkomst + (ruim.reden ? '(' + ruim.reden + ')' : '') + ' ' + ruim.weg); const c = await toestel(d, V, P3, 'c'); uit.push('nieuw toestel: ' + await haalAlles(c) + ' ' + (c.zicht() === a.zicht()) + ' ' + staatErOp(d).replace(/stuk /g, '')); return uit.join('\n');
}, 'gemaakt basis/kop/000001.json stuk stuk stuk wijzer/omzetten.json wijzer {"nr":1,"t","b":1,"c":1} eigen stand leeg true\nmaten true kop 1 [["omzetten",1]] 3 archief-1970-01,boom,open-map1\nverder[o1ontbreekt]>verder>klaar | verder[o1ontbreekt]>verder>klaar\nlsa1,map1,ouda,oudb,oudc,oudd,oude true true\nklaar\nklaar\ntrue aaa,lsa1,map1,ouda,oudb,oudc,oudd,oude true\nbasis gemaakt 2 opruimen klaar 2\nnieuw toestel: verder[n1ontbreekt,n1ontbreekt,o1ontbreekt]>verder>klaar true basis/kop/000001.json basis/kop/000002.json basis/kop/000003.json log/nieuw001/2.json wijzer/nieuw001.json wijzer/nieuw002.json wijzer/omzetten.json', true);
controle('het begin, de uitkomsten (CA3): is er al begonnen, dan gaat er geen schrijfactie uit; zonder records, met een te groot stuk, als een ander venster de baas is of OneDrive om wachten vroeg ook niet; een kop die niet van het begin is en een stuk dat er niet staat zijn mislukt', async (V) => {
  const uit = [], put = (d) => d.verzoeken.splice(0).filter((p) => p.startsWith('PUT')).length, nieuwe = async (voor) => { const d = drive(); if (voor) voor(d); const a = await toestel(d, V, P1, 'a', true); return { d, a, rec: beginRecords(a.SK, OUD) }; };
  { const { d, a, rec } = await nieuwe(); uit.push('leeg: ' + await beginVan(a, []) + ' ' + put(d)); await beginVan(a, rec); put(d); uit.push('nog eens: ' + await beginVan(a, rec) + ' ' + put(d)); }
  { const { d, a, rec } = await nieuwe(); d.zet('wijzer/rommel.txt', 'x'); d.zet('wijzer/te-lang-1.json', 'x'); uit.push('rommel telt niet: ' + await beginVan(a, rec)); }
  { const { d, a, rec } = await nieuwe(); d.zet('wijzer/' + P2 + '.json', '{"nr":1}'); uit.push('een echte wijzer: ' + await beginVan(a, rec) + ' ' + put(d)); }
  { const { d, a } = await nieuwe(), hs = a.SK.handelingenLees(Array.from({ length: 26 }, (x, i) => ({ a: 'nieuw', id: 'gr' + (100 + i), s: 'item', v: { naam: 'n', lijst: '00000', notitie: 'x'.repeat(90000) }, h: 1000 + i })), 'omzet').hs, s = a.SK.standNieuw(new Map()); a.SK.standBijwerken(s, a.SK.rondeVan(s, hs)); const rec = Array.from(a.SK.momentopname(s).values());
    uit.push('groot: ' + rec.length + ' ' + await beginVan(a, rec) + ' ' + put(d)); uit.push('net niet te groot: ' + await beginVan(a, rec.slice(0, 20))); }
  { const { d, a, rec } = await nieuwe(); const over = a.m.Syncschil.schilVenster({ profiel: P1, straks: () => {} }); await over.naarVoren(); await rust(); uit.push('niet de baas: ' + await beginVan(a, rec) + ' ' + d.verzoeken.length); }
  { const { d, a, rec } = await nieuwe(); d.regels = [(pad) => (pad.indexOf('children') !== -1 ? d.antwoord(429, {}, { 'Retry-After': '60' }) : null)]; const r1 = await beginVan(a, rec); d.regels = []; d.verzoeken.length = 0; uit.push('wachten: ' + r1 + ' ' + await beginVan(a, rec) + ' ' + d.verzoeken.length); d.nu += 60000; uit.push(await beginVan(a, rec)); }
  { const { d, a, rec } = await nieuwe(); d.regels = [(pad) => (pad.startsWith('PUT') ? d.antwoord(403, {}) : null)]; uit.push('geen toegang: ' + await beginVan(a, rec) + ' ' + d.bestanden.size); }
  { const { d, a, rec } = await nieuwe(); d.zet('basis/kop/000001.json', await V.verkeerVorm('{"f":1}')); uit.push('rare kop: ' + await beginVan(a, rec) + ' ' + d.bestanden.has('wijzer/omzetten.json')); }
  { const { d, a, rec } = await nieuwe(); await beginVan(a, rec); d.bestanden.delete('wijzer/omzetten.json'); d.regels = [(pad) => (!pad.startsWith('PUT') && pad.indexOf('basis/kop/') !== -1 ? 'gooi' : null)]; const r1 = await beginVan(a, rec), w1 = d.bestanden.has('wijzer/omzetten.json'); d.regels = []; uit.push('kop niet te lezen: ' + r1 + ' ' + w1 + ' > ' + await beginVan(a, rec)); }
  { const { d, a, rec } = await nieuwe(), p1 = a.verkeer.beginRonde(rec), p2 = a.verkeer.beginRonde(rec), p3 = a.verkeer.ophaalRonde(); const u = await Promise.all([p1, p2, p3]); uit.push('samen: ' + (p1 === p2) + ' ' + u.map((e) => e.uitkomst).join() + ' ' + d.top); }
  { const { d, a, rec } = await nieuwe(), ander = a.SK.basisKopTekst({ f: 1, nr: 1, vorig: '', snede: [[P2, 3]], stukken: [['open-0', 'a'.repeat(64), 5]] }); d.zet('basis/kop/000001.json', await V.verkeerVorm(ander)); uit.push('kop van een ander soort: ' + await beginVan(a, rec) + ' ' + d.bestanden.has('wijzer/omzetten.json')); }
  { const { d, a, rec } = await nieuwe(); let n = 0; d.regels = [(pad) => (pad.startsWith('PUT') && pad.indexOf('stuk/') !== -1 && ++n === 1 ? d.antwoord(409, {}) : null)]; const r1 = await beginVan(a, rec), k1 = d.bestanden.has('basis/kop/000001.json'); uit.push('409 zonder bestand: ' + r1 + ' kop ' + k1 + ' > ' + await beginVan(a, rec)); }
  return uit.join('\n');
}, 'leeg: leeg 0\nnog eens: stond 0\nrommel telt niet: gemaakt\neen echte wijzer: stond 0\ngroot: 26 mislukt(groot) 0\nnet niet te groot: gemaakt\nniet de baas: baas 0\nwachten: wacht wacht 0\ngemaakt\ngeen toegang: mislukt(toegang) 0\nrare kop: mislukt(kop) false\nkop niet te lezen: mislukt(netwerk) false > stond\nsamen: true gemaakt,gemaakt,verder 3\nkop van een ander soort: mislukt(kop) false\n409 zonder bestand: mislukt(stuk) kop false > gemaakt', true);
controle('het begin onderbroken (CA4): valt een verzoek weg, of raakt alleen het antwoord zoek, op welke plek ook, dan ziet een ander nog niets of alles, en maakt de volgende poging het af met hetzelfde resultaat; ook als een ander toestel het afmaakt', async (V) => {
  const vlak = async (n, wat, zelf) => { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'), rec = beginRecords(a.SK, OUD); let t = 0; d.regels = [() => (++t === n ? wat : null)]; const r1 = await beginVan(a, rec); d.regels = []; const gedaan = t; if (t < n) return null;
    await haalAlles(b); const tussen = b.aantal(), r2 = await (zelf ? beginVan(a, rec) : beginVan(b, beginRecords(b.SK, OUD))); await haalAlles(a); await haalAlles(b); return [r1, tussen, r2, a.zicht() === b.zicht() && a.aantal() === 7, gedaan]; };
  const uit = []; for (const wat of ['gooi', 'verloren']) for (const zelf of [true, false]) { const soorten = new Map(); let n = 1; for (; ; n++) { const u = await vlak(n, wat, zelf); if (!u) break; const s = u.slice(0, 4).join(' '); soorten.set(s, (soorten.get(s) || 0) + 1); } uit.push(wat + ' ' + (zelf ? 'zelf' : 'ander') + ' ' + (n - 1 > 8) + ': ' + Array.from(soorten.keys()).sort().join(' / ')); }
  return uit.join('\n');
}, 'gooi zelf true: mislukt(netwerk) 0 gemaakt true / mislukt(netwerk) 0 stond true\ngooi ander true: mislukt(netwerk) 0 gemaakt true / mislukt(netwerk) 0 stond true\nverloren zelf true: mislukt(netwerk) 0 gemaakt true / mislukt(netwerk) 0 stond true / mislukt(netwerk) 7 stond true\nverloren ander true: mislukt(netwerk) 0 gemaakt true / mislukt(netwerk) 0 stond true / mislukt(netwerk) 7 stond true', true);
controle('twee toestellen beginnen tegelijk met verschillende gegevens (CA5): hoe hun verzoeken ook door elkaar lopen, er is één begin en beide hebben precies dat', async (V) => {
  const uit = new Map(); let mis = '';
  for (let z = 0; z < 40; z++) { const d = drive(), a = await toestel(d, V, P1, 'a'), b = await toestel(d, V, P2, 'b'), ra = beginRecords(a.SK, OUD), rb = beginRecords(b.SK, OUD.slice(0, 4).concat(['oudz'])); let r = z * 7919 + 1; d.regels = [async () => { r = (r * 16807) % 2147483647; for (let i = 0; i < r % 5; i++) await even(); return null; }];
    const [ua, ub] = await Promise.all([beginVan(a, ra), beginVan(b, rb)]); d.regels = []; await haalAlles(a); await haalAlles(b); const wie = a.ids().indexOf('oudz') === -1 ? 'a' : 'b', gemaakt = [ua, ub].filter((u) => u === 'gemaakt').length; if (a.zicht() !== b.zicht() || a.aantal() !== 7 || gemaakt !== 1 || (wie === 'a') !== (ua === 'gemaakt')) mis += z + ' ' + ua + ' ' + ub + ' ' + a.ids() + ' ' + b.ids() + '; '; uit.set(wie, 1); }
  return mis + Array.from(uit.keys()).sort().join();
}, 'a,b', true);
controle('een eigen plek (CA6): met map staat alles onder die map; een opslag met een eigen naam weet niets van de andere; een map die geen naam is geeft een fout', async (V) => {
  const d1 = drive(), d2 = drive(), paden = new Set(), a = await toestel(d1, V, P1, 'a'), uit = [], S2 = a.m.Syncschil, haal = (pad, init) => { const m = /\/gegevens\/([a-z0-9]+)\//.exec(pad); if (m) paden.add(m[1]); return m && m[1] === 'sync' ? d2.haal(pad.replace('/gegevens/sync/', '/gegevens/1/'), init) : d2.haal(pad, init); };
  await a.tik([nieuw('aaa')]); const eigen = a.m.schilMaak('doen-sync-eigen'), v2 = eigen.schilVenster({ profiel: P2, straks: () => {} }); await v2.naarVoren(); const vk = V.verkeerMaak({ haal, download: d2.download, wekker: d2.wekker, venster: v2, nu: () => d2.nu, loop: () => d2.nu, map: 'sync', profiel: () => 'nieuw001', kern: a.SK, toestel: a.ST });
  uit.push((await vk.beginRonde(beginRecords(a.SK, OUD))).uitkomst, (await vk.ophaalRonde()).uitkomst, (await vk.ophaalRonde()).uitkomst, (await vk.ophaalRonde()).uitkomst); v2.doe((t) => a.ST.toestelTik(t, { handelingen: [nieuw('bbb')], klok: d2.nu + 5 })); await v2.bewaard(); uit.push((await vk.verstuurRonde()).uitkomst, 'mappen ' + Array.from(paden).join());
  const b = a.ST.toestelBeeld(v2.staat().toestel); uit.push('kanalen ' + a.namen.join(), 'sync ' + Array.from(a.SK.momentopname(b.stand, b.laag).keys()).sort().join(), 'gewoon ' + a.ids(), 'opslag ' + ((await S2.schilLees()).wachtrij.length) + ' ' + ((await eigen.schilLees()).wachtrij.length)); for (const map of ['', 'A', '../x', 1, null]) { try { V.verkeerMaak({ haal, download: d2.download, venster: v2, map }); uit.push('geen fout'); } catch (e) { uit.push(e.message.slice(0, 16)); } } return uit.join(' | ');
}, 'gemaakt | verder | verder | klaar | klaar | mappen sync | kanalen doen-sync,doen-sync-eigen | sync bbb,lsa1,map1,ouda,oudb,oudc,oudd,oude | gewoon aaa | opslag 1 0 | syncverkeer: map | syncverkeer: map | syncverkeer: map | syncverkeer: map | syncverkeer: map', true);

(async () => {
  let goed = 0, fout = 0;
  if (!controles.length) { fout++; console.log('FOUT  geen enkele controle gedraaid (ALLEEN=' + process.env.ALLEEN + ')'); }
  for (const [naam, fn, verwacht, alleenEigen] of controles) {
    let melding = null;
    try {
      const eigen = await fn(laad({}, undefined, crypto, setTimeout).Syncverkeer);
      if (process.env.TOON === '1') console.log('    ' + eigen);
      if (eigen !== verwacht) melding = 'verwacht ' + JSON.stringify(verwacht) + ', kreeg ' + JSON.stringify(eigen);
      else if (REF && !alleenEigen) { const ander = await fn(REF.Syncverkeer); if (ander !== verwacht) melding = 'de referentie geeft iets anders: ' + JSON.stringify(ander); }
    } catch (e) { melding = e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : String(e); }
    if (melding === null) { goed++; console.log('ok    ' + naam.slice(0, 110)); } else { fout++; console.log('FOUT  ' + naam + ' — ' + melding); }
  }
  await rust();
  console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (verkeer, ' + path.relative(path.dirname(__dirname), APP) + ', ZAAD=' + (process.env.ZAAD || 20261225) + ')');
  afgemaakt = true;
  process.exit(fout ? 1 : 0);
})();
