'use strict';
/* Tests voor de module OneDrive van de nieuwe sync (Syncverkeer; regeltabel AT). Draaien:
     NODE_PATH=<map met fake-indexeddb> node verkeer-tests.cjs
   Omgeving: APP (een andere doen.html), ALLEEN (een deel van de naam), ZAAD (de wilde proef), ZONDER_REF=1 (niet
   vergelijken met tests/verkeer-referentie.cjs), MUTATIE=1 (alleen de eigen module; voor de mutatieproef).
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
const laad = new Function('indexedDB', 'BroadcastChannel', 'crypto', 'setTimeout', "'use strict';" + CODE + '; return { Synckern, Synctoestel, Syncschil, Syncverkeer };');
const ZONDER_REF = process.env.ZONDER_REF === '1' || process.env.MUTATIE === '1';
const REF = ZONDER_REF ? null : require('./tests/verkeer-referentie.cjs');

const controles = [];
/* fn(V) rekent de uitkomst uit met de module V (de eigen of de referentie). */
function controle(naam, fn, verwacht) { if (!process.env.ALLEEN || naam.indexOf(process.env.ALLEEN) !== -1) controles.push([naam, fn, verwacht]); }
const P1 = 'aaaaaaa1', P2 = 'bbbbbbb2', P3 = 'ccccccc3', KT = 1767312000000;
const BASIS = '/me/drive/special/approot:/v2/1/';
const even = () => new Promise((r) => setImmediate(r));
const rust = async () => { for (let i = 0; i < 40; i++) await even(); };
const tekstBytes = (t) => new TextEncoder().encode(t);

/* De nagebootste OneDrive. d.regels: functies (pad) => antwoord, 'gooi' of niets; de eerste die iets geeft telt. */
function drive() {
  const d = { bestanden: new Map(), verzoeken: [], regels: [], vlucht: 0, top: 0, pagina: 200, teller: 0, nu: KT, eindeloos: false };
  const antwoord = (status, lijf, kop) => ({ status, ok: status >= 200 && status < 300, json: async () => { if (lijf === undefined) throw new Error('geen json'); return JSON.parse(JSON.stringify(lijf)); },
    arrayBuffer: async () => { const b = lijf instanceof Uint8Array ? lijf : tekstBytes(JSON.stringify(lijf)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); },
    headers: { get: (n) => (kop && Object.prototype.hasOwnProperty.call(kop, n) ? kop[n] : null) } });
  d.antwoord = antwoord;
  d.zet = (pad, inhoud, gemaakt) => { const e = 'e' + (++d.teller); d.bestanden.set(pad, { bytes: typeof inhoud === 'string' ? tekstBytes(inhoud) : inhoud, etag: e, gemaakt: gemaakt === undefined ? d.nu : gemaakt }); return e; };
  const lijst = (vanaf) => {
    const alle = Array.from(d.bestanden.keys()).filter((p) => p.startsWith('wijzer/')).sort();
    if (!alle.length && !d.eindeloos) return antwoord(404, { error: {} });
    const deel = alle.slice(vanaf, vanaf + d.pagina), j = { value: deel.map((p) => ({ name: p.slice(7), eTag: d.bestanden.get(p).etag })) };
    if (vanaf + d.pagina < alle.length || d.eindeloos) j['@odata.nextLink'] = 'https://volgende/' + (vanaf + d.pagina);
    return antwoord(200, j);
  };
  const echt = (pad) => {
    if (pad.startsWith('https://volgende/')) return lijst(+pad.slice(17));
    if (!pad.startsWith(BASIS)) return antwoord(400, {});
    const rest = pad.slice(BASIS.length);
    if (rest.startsWith('wijzer:/children')) return lijst(0);
    if (rest.endsWith(':/content')) { const b = d.bestanden.get(rest.slice(0, -9)); return b ? antwoord(200, b.bytes) : antwoord(404, {}); }
    if (rest.endsWith('?$select=createdDateTime')) { const b = d.bestanden.get(rest.slice(0, -24)); return b ? antwoord(200, { createdDateTime: typeof b.gemaakt === 'number' ? new Date(b.gemaakt).toISOString() : b.gemaakt }) : antwoord(404, {}); }
    return antwoord(400, {});
  };
  d.haal = async (pad, init) => {
    d.verzoeken.push(pad.replace(BASIS, '')); d.methodes = (d.methodes || new Set()).add(init && init.method + ' ' + init.cache + ' ' + Object.keys(init).length);
    d.vlucht++; d.top = Math.max(d.top, d.vlucht);
    try {
      await even();
      for (const r of d.regels) { const u = await r(pad); if (u === 'gooi') throw new Error('geen netwerk'); if (u) return u; }
      return echt(pad);
    } finally { d.vlucht--; }
  };
  /* Tel de verzoeken sinds de vorige keer, per soort. */
  d.geteld = () => { const v = d.verzoeken.splice(0), n = (f) => v.filter(f).length;
    return 'L' + n((p) => p.startsWith('wijzer:/children') || p.startsWith('https://')) + ' W' + n((p) => p.startsWith('wijzer/')) + ' K' + n((p) => p.endsWith('?$select=createdDateTime')) + ' I' + n((p) => p.startsWith('log/') && p.endsWith(':/content')) +
      (n((p) => p.startsWith('log') && p.indexOf('children') !== -1) ? ' LOGMAP GELIJST' : ''); };
  return d;
}
/* Eén toestel: een eigen opslag, één venster dat de baas is, en de module V op de nagebootste OneDrive. */
async function toestel(d, V, profiel, naam, metKanaal) {
  const fabriek = new IDBFactory(), kanalen = new Set();
  /* Zonder kanaal merkt een venster pas bij het schrijven dat het is overgenomen; met kanaal krijgt het een seintje. */
  class Kanaal { constructor() { kanalen.add(this); this.onmessage = null; } close() { kanalen.delete(this); }
    postMessage(data) { if (metKanaal) for (const k of kanalen) if (k !== this) setImmediate(() => { if (k.onmessage && kanalen.has(k)) k.onmessage({ data }); }); } }
  let nr = 0;
  const m = laad({ open: (n, v) => fabriek.open(n, v) }, Kanaal, { randomUUID: () => naam + '-' + (++nr), subtle: crypto.subtle }, setTimeout);
  const x = { m, d, profiel, ST: m.Synctoestel, SK: m.Synckern, opdrachten: 0, meldingen: [], plannen: [], binnen: [] };
  /* Wat de module aan het toestel geeft, wordt bijgehouden: de lijst en de wijzers bij elk plan, en de aantallen bij elk toepassen. */
  const bespied = Object.assign({}, m.Synctoestel, { toestelOphaalPlan: (t, lijst, wijzers) => { x.plannen.push(JSON.stringify(lijst) + '/' + wijzers.length); return m.Synctoestel.toestelOphaalPlan(t, lijst, wijzers); },
    toestelOpgehaald: (t, binnen) => { x.binnen.push(binnen.wijzers.length + ':' + binnen.bestanden.length); return m.Synctoestel.toestelOpgehaald(t, binnen); } });
  x.open = async () => { x.v = m.Syncschil.schilVenster({ profiel, meld: (w) => x.meldingen.push(w), straks: () => {} }); await x.v.naarVoren();
    const doe = x.v.doe; x.venster = Object.assign({}, x.v, { doe: (f) => { x.opdrachten++; return doe(f); } });
    x.verkeer = V.verkeerMaak({ haal: d.haal, venster: x.venster, nu: () => d.nu, toestel: bespied }); };
  await x.open();
  x.t = () => x.v.staat().toestel;
  x.tik = async (hs) => { d.nu += 1000; x.v.doe((t) => x.ST.toestelTik(t, { handelingen: hs, klok: d.nu })); await x.v.bewaard(); };
  /* Versturen zonder de module (stap 5b-2): het plan volgen en rechtstreeks in de nagebootste OneDrive schrijven. */
  x.stuur = async (keuze) => {
    for (let i = 0; i < 12; i++) {
      const plan = x.ST.toestelVerstuurPlan(x.t(), { klok: d.nu, vers: true });
      if (plan.stap === 'niets') return;
      if (plan.stap === 'samenstel') { await x.v.stelSamen(plan.tijdOneDrive); continue; }
      if (plan.stap === 'bestand') { const vorm = await m.Syncverkeer.verkeerVorm(plan.tekst); d.zet('log/' + profiel + '/' + plan.nr + '.json', keuze && keuze.kapot === plan.nr ? vorm.slice(0, vorm.length - 3) : vorm);
        x.v.doe((t) => x.ST.toestelVerstuurd(t, { soort: 'bestand', nr: plan.nr, uitkomst: 'gemaakt', profiel })); await x.v.bewaard(); if (keuze && keuze.zonderWijzer) return; continue; }
      if (plan.stap === 'teller') { const etag = d.zet('wijzer/' + profiel + '.json', plan.tekst);
        x.v.doe((t) => x.ST.toestelVerstuurd(t, { soort: 'teller', uitkomst: 'gezet', nr: plan.nr, etag, profiel })); await x.v.bewaard(); continue; }
      throw new Error('onverwachte stap ' + plan.stap);
    }
  };
  x.zicht = () => { const b = x.ST.toestelBeeld(x.t()); return Array.from(x.SK.momentopname(b.stand, b.laag).keys()).sort().map((id) => { const r = x.SK.recordVan(b.stand, b.laag, id);
    return id + '{' + x.SK.veldNamen(r).map((n) => n + '=' + x.SK.veldWaarde(r, n)).join(',') + '}'; }).join(' '); };
  x.aantal = () => x.ids().split(',').filter((i) => i).length;
  x.ids = () => { const b = x.ST.toestelBeeld(x.t()); return Array.from(x.SK.momentopname(b.stand, b.laag).keys()).sort().join(); };
  x.ronde = async () => { const u = await x.verkeer.ophaalRonde(); return u.uitkomst + (u.gemeld.length ? '[' + u.gemeld.map((g) => g.profiel.slice(0, 1) + g.nr + g.reden).join() + ']' : ''); };
  return x;
}
const nieuw = (id) => ({ a: 'nieuw', id, s: 'item', v: { naam: 'Actie ' + id, lijst: 'lsa' } });
/* a maakt `aantal` bestanden, elk met één nieuw item. */
async function vul(a, aantal, letter, keuze) { for (let n = 0; n < aantal; n++) { await a.tik([nieuw(letter + String(n).padStart(3, '0'))]); await a.stuur(keuze); } }
const status = (d, code, kop) => () => d.antwoord(code, {}, kop);

controle('de vorm op OneDrive (AT1): de tekst, een regeleinde en de sha256; een klein bestand blijft leesbare tekst, een groot wordt ingepakt; ontleden geeft het bestand terug en rekent de hash na; een gewijzigd teken, een ontbrekende hash, een afgekapt of onleesbaar bestand klopt niet maar is er wel', async (V) => {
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
}, 'klaar L1 W0 K0 I0 0 | klaar L1 W1 K1 I1 1 true aaa | klaar L1 W0 K0 I0 1 | klaar L1 W1 K2 I2 2 aaa,aab,aac | klaar L1 W2 K1 I1 true GET no-store 2 | klaar L1 W0 K0 I0 {"bezig":false,"wachtTot":0} | klaar L1 W1 K0 I0 1:0 > klaar L1 W0 K0 I0 | wijzer:/children?$select=name,eTag&$top=200');

controle('de lijst (AT3): meer pagina\'s worden allemaal gelezen; mislukt een pagina, is hij geen json, geen rij, komt er een 404 na de eerste pagina, is de verwijzing naar de volgende geen tekst of houdt het na vijftig pagina\'s niet op, dan is de uitkomst lijst en verandert er niets; een regel zonder naam of eTag telt niet', async (V) => {
  const d = drive(), uit = [], schrijvers = [];
  for (const p of [P1, P2, P3]) { const s = await toestel(d, V, p, p); await s.tik([nieuw(p.slice(0, 2) + 'x')]); await s.stuur(); schrijvers.push(s); }
  const lezer = async () => toestel(d, V, 'ddddddd4', 'd'), tweede = (wat) => (pad) => (pad.startsWith('https://volgende/') ? wat(pad) : null);
  d.pagina = 1; d.geteld(); const l1 = await lezer(); uit.push(await l1.ronde() + ' ' + d.geteld() + ' ' + l1.ids());
  const proef = async (regel) => { const l = await lezer(); d.geteld(); d.regels = [regel]; const u = await l.ronde() + ' ' + d.geteld() + ' ' + l.opdrachten + ' [' + l.ids() + ']'; d.regels = []; return u + ' ' + await l.ronde() + ' ' + l.aantal(); };
  uit.push(await proef(tweede(status(d, 500))), await proef(tweede(() => 'gooi')), await proef(tweede(status(d, 404))), await proef(tweede(() => d.antwoord(200))), await proef(tweede(() => d.antwoord(200, { value: 'nee' }))));
  uit.push(await proef(tweede(() => d.antwoord(200, null))), await proef((pad) => (pad.indexOf('children') !== -1 ? d.antwoord(200, { value: [], '@odata.nextLink': 5 }) : null)), await proef((pad) => (pad.indexOf('children') !== -1 ? d.antwoord(200, { value: [], '@odata.nextLink': '' }) : null)));
  uit.push(await proef(status(d, 403)), await proef((pad) => (pad.indexOf('children') !== -1 ? d.antwoord(200, { value: [{ eTag: 'x' }, { name: P1 + '.json' }, null, { name: 5, eTag: 'y' }] }) : null)));
  const l3 = await lezer(); d.regels = [(pad) => (pad.indexOf('children') !== -1 ? d.antwoord(200, { value: [{ eTag: 'x' }, { name: P1 + '.json' }, null, { name: 5, eTag: 'y' }, { name: 'q.json', eTag: 'z' }] }) : null)]; await l3.ronde(); d.regels = []; uit.push(l3.plannen.join(';'));
  d.eindeloos = true; d.pagina = 0; const l2 = await lezer(); d.geteld(); uit.push(await l2.ronde() + ' ' + d.geteld()); d.eindeloos = false;
  return uit.join(' | ');
}, 'klaar L3 W3 K3 I3 aax,bbx,ccx | lijst L2 W0 K0 I0 0 [] klaar 3 | lijst L2 W0 K0 I0 0 [] klaar 3 | lijst L2 W0 K0 I0 0 [] klaar 3 | lijst L2 W0 K0 I0 0 [] klaar 3 | lijst L2 W0 K0 I0 0 [] klaar 3 | lijst L2 W0 K0 I0 0 [] klaar 3 | lijst L1 W0 K0 I0 0 [] klaar 3 | lijst L1 W0 K0 I0 0 [] klaar 3 | lijst L1 W0 K0 I0 0 [] klaar 3 | klaar L1 W0 K0 I0 0 [] klaar 3 | [{"naam":"q.json","etag":"alles z"}]/0;[{"naam":"q.json","etag":"z"}]/0 | lijst L50 W0 K0 I0');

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
}, 'klaar L1 W2 K1 I1 ccc 1:1 > klaar L1 W2 K1 I1 aaa,ccc | klaar L1 W2 K1 I1 ccc 1:1 > klaar L1 W2 K1 I1 aaa,ccc | klaar L1 W2 K1 I1 ccc 1:1 > klaar L1 W2 K1 I1 aaa,ccc | klaar[a0wijzer] L1 W2 K1 I1 ccc | klaar L1 W1 K1 I1 aaa,ccc | a1true,c1true | klaar L1 W1 K0 I0 2 > klaar L1 W0 K0 I0 2 > klaar L1 W2 K1 I1 3 > klaar L1 W2 K0 I0 > klaar L1 W0 K0 I0 | afgebroken 1 > klaar[a0wijzer] 25 1:20,0:4');

controle('een logbestand (AT5): is het er niet (404 bij de kenmerken), dan wordt de inhoud niet gevraagd en meldt het toestel ontbreekt; een 404 bij de inhoud is hetzelfde; een verkeerde hash en een tijdstip dat niet te lezen is worden gemeld; mislukt het lezen (5xx, geen antwoord, kenmerken of inhoud die niet te lezen zijn), dan is de ronde afgebroken, telt wat ervoor kwam en gaat de volgende ronde verder', async (V) => {
  const uit = [], logVan = (nr, einde, wat) => (pad) => (pad.indexOf('log/' + P1 + '/' + nr + '.json' + einde) !== -1 ? wat() : null);
  const proef = async (regel, keuze) => { const d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 2, 'a'); await vul(a, 1, 'b', keuze); await vul(a, 1, 'c'); const b = await toestel(d, V, P2, 'b'); d.geteld();
    if (regel) d.regels = [regel(d)]; const u = await b.ronde() + ' ' + d.geteld() + ' ' + b.aantal(); d.regels = []; return u + ' > ' + await b.ronde() + ' ' + d.geteld() + ' ' + b.aantal(); };
  uit.push(await proef((d) => logVan(3, '?', status(d, 404))), await proef((d) => logVan(3, ':/content', status(d, 404))), await proef(null, { kapot: 3 }));
  uit.push(await proef((d) => logVan(3, '?', () => d.antwoord(200, { createdDateTime: 'ooit' }))), await proef((d) => logVan(3, '?', () => d.antwoord(200, {}))));
  uit.push(await proef((d) => logVan(3, '?', status(d, 500))), await proef((d) => logVan(3, ':/content', status(d, 502))), await proef((d) => logVan(3, '?', () => 'gooi')), await proef((d) => logVan(3, ':/content', () => 'gooi')));
  uit.push(await proef((d) => logVan(3, '?', () => d.antwoord(200))), await proef((d) => logVan(3, ':/content', () => Object.assign(d.antwoord(200, {}), { arrayBuffer: async () => { throw new Error('afgebroken'); } }))), await proef((d) => logVan(1, '?', status(d, 500))));
  return uit.join(' | ');
}, 'klaar[a3ontbreekt] L1 W1 K4 I3 2 > klaar L1 W0 K1 I1 3 | klaar[a3ontbreekt] L1 W1 K4 I4 2 > klaar L1 W0 K1 I1 3 | klaar[a3hash] L1 W1 K4 I4 2 > klaar[a3hash] L1 W0 K1 I1 2 | klaar[a3klok] L1 W1 K4 I4 2 > klaar L1 W0 K1 I1 3 | klaar[a3klok] L1 W1 K4 I4 2 > klaar L1 W0 K1 I1 3 | afgebroken L1 W1 K4 I3 2 > klaar L1 W0 K2 I2 4 | afgebroken L1 W1 K4 I4 2 > klaar L1 W0 K2 I2 4 | afgebroken L1 W1 K4 I3 2 > klaar L1 W0 K2 I2 4 | afgebroken L1 W1 K4 I4 2 > klaar L1 W0 K2 I2 4 | afgebroken L1 W1 K4 I3 2 > klaar L1 W0 K2 I2 4 | afgebroken L1 W1 K4 I4 2 > klaar L1 W0 K2 I2 4 | afgebroken L1 W1 K4 I3 0 > klaar L1 W0 K4 I4 4');

controle('wachten (AT6): bij 429 of 503 stopt de ronde met de uitkomst wacht en begint er geen nieuwe tot het zover is (zonder één verzoek); Retry-After in seconden of als datum, hooguit tien minuten, en zonder kop een halve minuut; bij een bestand telt wat ervoor kwam; bij een wijzer wordt er niets toegepast; de langste wachttijd telt', async (V) => {
  const uit = [], d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 3, 'a');
  const proef = async (waar, code, kop, stap) => { const b = await toestel(d, V, P2, 'b'); d.nu = KT + 5000000; d.geteld(); d.regels = [(pad) => (pad.indexOf(waar) !== -1 ? d.antwoord(code, {}, kop) : null)];
    const u = [await b.ronde(), d.geteld(), b.verkeer.staat().wachtTot - d.nu, b.aantal()]; d.regels = []; d.nu += stap - 1; u.push(await b.ronde(), d.geteld()); d.nu += 1; u.push(await b.ronde(), b.aantal()); return u.join(' '); };
  uit.push(await proef('children', 429, { 'Retry-After': '120' }, 120000), await proef('children', 503, undefined, 30000), await proef('children', 429, { 'Retry-After': ' 7 ' }, 7000), await proef('children', 429, { 'Retry-After': '99999' }, 600000));
  uit.push(await proef('children', 503, { 'Retry-After': new Date(KT + 5000000 + 45000).toUTCString() }, 45000), await proef('children', 429, { 'Retry-After': 'straks' }, 30000), await proef('children', 429, { 'Retry-After': '0' }, 30000));
  uit.push(await proef('log/' + P1 + '/2.json?', 429, { 'Retry-After': '60' }, 60000), await proef('log/' + P1 + '/2.json:', 503, { 'Retry-After': '60' }, 60000), await proef('wijzer/' + P1, 429, { 'Retry-After': '60' }, 60000));
  const b = await toestel(d, V, P2, 'b'); d.nu += 1000000; d.regels = [(pad) => (/log\/.*\/1\.json\?/.test(pad) ? d.antwoord(429, {}, { 'Retry-After': '300' }) : /log\/.*\/2\.json\?/.test(pad) ? d.antwoord(429, {}, { 'Retry-After': '20' }) : null)];
  uit.push(await b.ronde() + ' ' + (b.verkeer.staat().wachtTot - d.nu)); d.regels = [];
  return uit.join(' | ');
}, 'wacht L1 W0 K0 I0 120000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 30000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 7000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 600000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 45000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 30000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W0 K0 I0 30000 0 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W1 K3 I2 60000 1 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W1 K3 I3 60000 1 wacht L0 W0 K0 I0 klaar 3 | wacht L1 W1 K0 I0 60000 0 wacht L0 W0 K0 I0 klaar 3 | wacht 300000');

controle('porties (AT7): de bestanden worden in porties van twintig gelezen en toegepast, elke portie een eigen opdracht, hooguit zes verzoeken tegelijk; mislukt er een bestand, dan telt wat ervoor kwam (ook in dezelfde portie) en gaat de volgende ronde verder; stopt een profiel in een portie op een bestand, dan wordt de rest van dat profiel deze ronde niet meer gevraagd en niet nog eens gemeld', async (V) => {
  const uit = [], d = drive(), a = await toestel(d, V, P1, 'a'); await vul(a, 45, 'a');
  const b = await toestel(d, V, P2, 'b'); d.geteld(); d.top = 0; uit.push(await b.ronde() + ' ' + d.geteld() + ' ' + b.opdrachten + ' ' + d.top + ' ' + b.aantal() + ' ' + (b.zicht() === a.zicht()) + ' ' + b.binnen.join());
  const c = await toestel(d, V, P3, 'c'); d.geteld(); d.regels = [(pad) => (pad.indexOf('/31.json:') !== -1 ? d.antwoord(500, {}) : null)]; uit.push(await c.ronde() + ' ' + d.geteld() + ' ' + c.opdrachten + ' ' + c.aantal());
  d.regels = []; uit.push(await c.ronde() + ' ' + d.geteld() + ' ' + c.opdrachten + ' ' + c.aantal());
  const e = await toestel(d, V, 'eeeeeee5', 'e'); d.geteld(); d.regels = [(pad) => (pad.indexOf('/21.json:') !== -1 ? d.antwoord(500, {}) : null)]; uit.push(await e.ronde() + ' ' + d.geteld() + ' ' + e.opdrachten + ' ' + e.aantal() + ' ' + e.binnen.join()); d.regels = [];
  const d2 = drive(), a2 = await toestel(d2, V, P1, 'a'); await vul(a2, 4, 'a'); await vul(a2, 1, 'b', { kapot: 5 }); await vul(a2, 20, 'c'); const c2 = await toestel(d2, V, P3, 'c'); await vul(c2, 22, 'd');
  const b2 = await toestel(d2, V, P2, 'b'); d2.geteld(); uit.push(await b2.ronde() + ' ' + d2.geteld() + ' ' + b2.opdrachten + ' ' + b2.aantal());
  return uit.join(' | ');
}, 'klaar L1 W1 K45 I45 3 6 45 true 1:20,0:20,0:5 | afgebroken L1 W1 K40 I40 2 30 | klaar L1 W0 K15 I15 3 45 | afgebroken L1 W1 K40 I40 1 20 1:20 | klaar[a5hash] L1 W2 K42 I42 3 26');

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

controle('drie toestellen, wild (AT, eigenschap): ze tikken en schrijven door elkaar, de verzoeken mislukken willekeurig (geen antwoord, 5xx, wachten, 404), en aan het eind, als alles weer werkt, tonen ze alle drie hetzelfde en is er niets dubbel of verloren', async (V) => {
  let zaad = +(process.env.ZAAD || 20261225); const kans = () => { zaad = (zaad * 1103515245 + 12345) % 2147483648; return zaad / 2147483648; };
  const uit = [];
  for (let proef = 0; proef < 6; proef++) {
    const d = drive(), ts = [await toestel(d, V, P1, 'a'), await toestel(d, V, P2, 'b'), await toestel(d, V, P3, 'c')]; let gemaakt = 0;
    d.regels = [() => { const k = kans(); return k < 0.06 ? 'gooi' : k < 0.12 ? d.antwoord(500, {}) : k < 0.15 ? d.antwoord(429, {}, { 'Retry-After': '5' }) : k < 0.17 ? d.antwoord(404, {}) : null; }];
    for (let stap = 0; stap < 60; stap++) { const x = ts[Math.floor(kans() * 3)], wat = kans(); d.nu += 3000;
      if (wat < 0.4) { await x.tik([nieuw('p' + proef + 'n' + String(gemaakt++).padStart(3, '0'))]); if (kans() < 0.7) await x.stuur(); } else if (wat < 0.5) await x.stuur(); else await x.ronde(); }
    d.regels = []; for (const x of ts) await x.stuur(); d.nu += 700000;
    for (let n = 0; n < 4; n++) for (const x of ts) await x.ronde();
    const z = ts.map((x) => x.zicht()); uit.push((z[0] === z[1] && z[1] === z[2]) + ':' + (ts[0].ids().split(',').length === gemaakt) + ':' + (gemaakt > 5));
  }
  return uit.join(' ');
}, 'true:true:true true:true:true true:true:true true:true:true true:true:true true:true:true');

(async () => {
  let goed = 0, fout = 0;
  for (const [naam, fn, verwacht] of controles) {
    let melding = null;
    try {
      const eigen = await fn(laad({}, undefined, crypto, setTimeout).Syncverkeer);
      if (process.env.TOON === '1') console.log('    ' + eigen);
      if (eigen !== verwacht) melding = 'verwacht ' + JSON.stringify(verwacht) + ', kreeg ' + JSON.stringify(eigen);
      else if (REF) { const ander = await fn(REF.Syncverkeer); if (ander !== verwacht) melding = 'de referentie geeft iets anders: ' + JSON.stringify(ander); }
    } catch (e) { melding = e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : String(e); }
    if (melding === null) { goed++; console.log('ok    ' + naam.slice(0, 110)); } else { fout++; console.log('FOUT  ' + naam + ' — ' + melding); }
  }
  await rust();
  console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (verkeer, ' + path.relative(path.dirname(__dirname), APP) + ', ZAAD=' + (process.env.ZAAD || 20261225) + ')');
  process.exit(fout ? 1 : 0);
})();
