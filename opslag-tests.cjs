/* Tests voor de toestelopslag van de nieuwe sync (het blok Synctoestel in doen.html, regeltabel AR), met node:
     node opslag-tests.cjs
   Met APP=<pad> een andere versie controleren; ZAAD=<getal> speelt een andere reeks willekeurige handelingen;
   ALLEEN=<stuk van de naam> draait alleen die controles. Exitcode 1 bij een fout.

   Opzet: de blokken Synckern en Synctoestel worden los geladen, zonder de rest van de app. Daarachter zit een
   nagebootste opslag (de winkel): die voert een schrijfopdracht in één keer uit of niet, kijkt de beurt na, en kan
   na elke opdracht uitvallen. De eigenschappen van AR10 worden getoetst met willekeurige handelingen, uitval op elk
   punt en twee vensters; de onafhankelijke referentie (tests/sync-referentie.cjs) krijgt elke aanroep van een
   venster ook en moet letter voor letter dezelfde schrijfopdracht geven en hetzelfde tonen. */
'use strict';
const fs = require('fs');
const path = require('path');

const APP = process.env.APP || path.join(__dirname, 'doen.html');
const html = fs.readFileSync(APP, 'utf8');
const blok = (naam) => (new RegExp('/\\* == blok ' + naam + ' ==\\n[\\s\\S]*?\\*/\\n([\\s\\S]*?)/\\* == einde ' + naam + ' == \\*/').exec(html) || ['', ''])[1];
const geladen = new Function("'use strict';" + blok('Synckern') + blok('Synctoestel') + '; return { Synckern, Synctoestel };')();
const SK = geladen.Synckern, ST = geladen.Synctoestel;
const { toestelLaad, toestelTik, toestelSamenstel, toestelBevestigd, toestelOpgehaald, toestelStaat, toestelBeeld } = ST;
const REF = require('./tests/sync-referentie.cjs');

let goed = 0, fout = 0;
function controle(naam, fn) {
  if (process.env.ALLEEN && naam.indexOf(process.env.ALLEEN) === -1) return;
  try {
    const r = fn();
    if (r === true) { goed++; return; }
    fout++; console.log('FOUT  ' + naam + (r === false || r === undefined ? '' : ' — ' + r));
  } catch (e) {
    fout++; console.log('FOUT  ' + naam + ' — ' + e.message);
  }
}
function gelijk(a, b) { return a === b ? true : 'verwacht ' + JSON.stringify(b) + ', kreeg ' + JSON.stringify(a); }
function toeval(zaad) {
  let a = zaad >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.tot = (n) => Math.floor(r() * n); r.uit = (rij) => rij[r.tot(rij.length)];
  return r;
}
const ZAAD = process.env.ZAAD ? +process.env.ZAAD : 20261224;
const P1 = 'aaaaaaa1', P2 = 'bbbbbbb2', KT = 1767312000000, VB = { venster: 'vb' }, VAKKEN = ['stukken', 'laag', 'wachtrij', 'verzegeld', 'apart'];
const kopie = (x) => JSON.parse(JSON.stringify(x));
const soort = (g) => { try { g(); return 'geen fout'; } catch (e) { return e.soort || 'fout zonder soort: ' + e.message; } };

/* == De nagebootste opslag ==
   Eén winkel is de opslag van één browserprofiel; twee vensters delen hem. voer() doet een schrijfopdracht in één
   keer of niet (AR2): niet als de beurt op het toestel anders is dan die van de opdracht, of (buiten het
   overnemen) het venster op het toestel een ander is. Alles wordt als kopie
   bewaard en teruggegeven: wat het geheugen later verandert, verandert de winkel niet. */
function winkel() {
  const w = { staat: new Map(), stukken: new Map(), laag: new Map(), wachtrij: new Map(), verzegeld: new Map(), apart: new Map(), geschreven: 0, geweigerd: 0 };
  w.beurt = () => (w.staat.has('beurt') ? w.staat.get('beurt') : 0);
  w.voer = (opdracht) => {
    if (opdracht === null) return true;
    if (opdracht.beurt !== w.beurt() || (opdracht.venster !== null && opdracht.venster !== w.staat.get('venster'))) { w.geweigerd++; return false; }
    for (const z of opdracht.zet) w[z[0]].set(z[1], kopie(z[2]));
    for (const g of opdracht.weg) w[g[0]].delete(g[1]);
    w.geschreven++; return true;
  };
  w.inhoud = () => kopie({ staat: w.staat.size ? Object.fromEntries(w.staat) : null, stukken: Array.from(w.stukken), laag: Array.from(w.laag), wachtrij: Array.from(w.wachtrij),
    verzegeld: w.verzegeld.has('bestand') ? w.verzegeld.get('bestand') : null, apart: Array.from(w.apart.keys()) });
  w.tekst = () => JSON.stringify([Array.from(w.staat)].concat(VAKKEN.map((v) => Array.from(w[v]).sort((a, b) => (String(a[0]) < String(b[0]) ? -1 : 1)))));
  return w;
}
/* Wat de gebruiker ziet: van elk record elk veld met zijn waarde (zonder sleutels). */
const zicht = (toestel) => { const b = toestelBeeld(toestel); return Array.from(SK.momentopname(b.stand, b.laag).keys()).sort().map((id) => { const r = SK.recordVan(b.stand, b.laag, id);
  return id + (SK.isVolledig(r) ? '' : '?') + '{' + SK.veldNamen(r).map((v) => v + '=' + JSON.stringify(v === 'notitie' ? SK.tekstMetGetoond(r) : SK.veldWaarde(r, v))).join(',') + '}'; }).join('\n'); };
const staatTekst = (toestel) => { const s = toestelStaat(toestel); return [s.wachtend, s.verzegeld, s.apart, s.profiel].join(); };
/* Een venster: laadt uit de winkel en neemt over; elke handeling geeft terug of zijn opdracht geschreven is. */
/* Wat de kern toont in de vorm van de onafhankelijke referentie: per id de velden met hun waarde. */
const kernZicht = (toestel) => { const b = toestelBeeld(toestel), uit = {}; for (const id of Array.from(SK.momentopname(b.stand, b.laag).keys()).sort()) { const r = SK.recordVan(b.stand, b.laag, id), o = uit[id] = {};
  for (const v of SK.veldNamen(r).slice().sort()) o[v] = SK.veldWaarde(r, v); } return JSON.stringify(uit); };
/* Kern en referentie naast elkaar: dezelfde aanroep op allebei; de uitkomst (zonder het toestel zelf) en het beeld
   moeten letter voor letter gelijk zijn, en een fout van de een is een fout van de ander. Geeft de uitkomst van de
   kern, of gooit zijn fout door. */
const tel2 = { vergeleken: 0 };
function beide(wat, kern, ref, kernToestel, refToestel) {
  let u = null, fout = null;
  try { u = kern(); } catch (e) { fout = e; }
  const r = ref(), plat = (x) => JSON.stringify(x, (k, v) => (k === 'toestel' ? undefined : v));
  if (fout) { if (!r || r.fout !== fout.soort) throw new Error('kern en referentie verschillen bij ' + wat + ': de kern geeft de fout ' + fout.soort + ', de referentie ' + plat(r).slice(0, 200)); throw fout; }
  if (plat(u) !== plat(r)) throw new Error('kern en referentie verschillen bij ' + wat + ': ' + plat(u).slice(0, 400) + ' / ' + plat(r).slice(0, 400));
  const kt = kernToestel(u), rt = refToestel(r);
  if (kt && (kernZicht(kt) !== JSON.stringify(REF.toestelZicht(rt)) || JSON.stringify(toestelStaat(kt)) !== JSON.stringify(REF.toestelStaat(rt)))) throw new Error('kern en referentie tonen iets anders na ' + wat + ': ' + kernZicht(kt) + ' ' + JSON.stringify(toestelStaat(kt)) + ' / ' + JSON.stringify(REF.toestelZicht(rt)) + ' ' + JSON.stringify(REF.toestelStaat(rt)));
  tel2.vergeleken++;
  return u;
}
/* Een venster: laadt uit de winkel en neemt over; elke handeling geeft terug of zijn opdracht geschreven is. Elke
   aanroep gaat ook naar de referentie (v.r is zijn toestel). */
let vensterNr = 0;
function venster(w, keuze) {
  const v = { w, klok: KT, naam: 'v' + (++vensterNr) }, zelf = () => v.t, zijn = () => v.r;
  v.open = (lezen) => { const k = Object.assign({ profiel: P1, venster: v.naam }, keuze, lezen ? { lezen: true } : {}), i = w.inhoud();
    const u = beide('laden', () => toestelLaad(i, k), () => { const r = REF.toestelLaad(kopie(i), k); v.r = r.toestel; return r; }, (x) => x.toestel, (x) => x.toestel);
    v.t = u.toestel; v.laatste = u; return lezen ? true : w.voer(u.schrijf); };
  v.tik = (handelingen) => { const verzoek = { handelingen, klok: (v.klok += 1000) }; v.opdracht = beide('een tik', () => toestelTik(v.t, verzoek), () => REF.toestelTik(v.r, kopie(verzoek)), zelf, zijn).schrijf; return w.voer(v.opdracht); };
  v.stel = () => { const tijd = v.klok + 60000, u = beide('samenstellen', () => toestelSamenstel(v.t, tijd), () => REF.toestelSamenstel(v.r, tijd), zelf, zijn); v.laatste = u; return w.voer(u.schrijf); };
  v.bevestig = () => w.voer(beide('bevestigen', () => toestelBevestigd(v.t), () => REF.toestelBevestigd(v.r), zelf, zijn).schrijf);
  v.haal = (bestanden) => { const u = beide('ophalen', () => toestelOpgehaald(v.t, bestanden), () => REF.toestelOpgehaald(v.r, kopie(bestanden)), zelf, zijn); v.laatste = u; return w.voer(u.schrijf); };
  return v;
}
const nieuw = (id, v) => ({ a: 'nieuw', id, s: 'item', v: Object.assign({ naam: 'Actie ' + id, lijst: 'lsa' }, v) });
const zet = (id, veld, waarde) => ({ a: 'zet', id, v: veld, w: waarde });
const bestandVan = (p, hs) => ({ f: 1, rv: 1, p, hs });
const opdrachtTekst = (o) => (o === null ? 'niets' : o.beurt + (o.venster === null ? ' neemt over' : '') + ' zet ' + o.zet.map((z) => z[0] + '.' + z[1]).join(',') + ' weg ' + o.weg.map((g) => g[0] + '.' + g[1]).join(','));

/* == Vaste voorbeelden == */
controle('een leeg toestel (AR3): laden met een profiel geeft een baas met beurt 1 en een opdracht die de hele staat zet, in de vaste volgorde, met beurt 0; zonder geldig profiel is de reden `staat`; de opdracht is bevroren', () => {
  const w = winkel(), u = toestelLaad(w.inhoud(), { profiel: P1, venster: 'va' }), s = toestelStaat(u.toestel), geen = toestelLaad(w.inhoud(), { venster: 'va' }), fout2 = toestelLaad(w.inhoud(), { profiel: 'X', venster: 'va' });
  return gelijk([opdrachtTekst(u.schrijf), JSON.stringify(u.schrijf.zet.map((z) => z[2])), s.baas, s.beurt, s.wachtend, s.veel, s.verzegeld, s.apart, u.reden, u.apart.length,
    [u, u.schrijf, u.schrijf.zet, u.schrijf.zet[0], u.schrijf.weg, u.apart, s].every(Object.isFrozen), geen.toestel, geen.reden, geen.schrijf, fout2.reden].join(' // '),
  '0 neemt over zet staat.beurt,staat.venster,staat.profiel,staat.laatsteEigen,staat.correctie,staat.gezien,staat.volgend,staat.bestandNr weg  // [1,"va","aaaaaaa1",0,0,0,1,0] // true // 1 // 0 // false // false // 0 //  // 0 // true //  // staat //  // staat');
});
controle('het pad van een tik tot in de laag (AR5 tot AR8): een tik schrijft alleen zijn eigen regels en volgend; samenstellen schrijft in één opdracht het verzegelde bestand, laatsteEigen, bestandNr en haalt de verstuurde regels weg; opnieuw samenstellen geeft hetzelfde bestand zonder te schrijven; bevestigen zet de records in de laag en haalt het bestand weg; ophalen zet de geraakte records en gezien; het beeld blijft bij elke stap wat de gebruiker deed, en opnieuw laden toont hetzelfde', () => {
  const w = winkel(), v = venster(w), log = [], stap = (wat, ok) => { const r = venster(w); r.open(true); log.push(wat + ':' + ok + ':' + (zicht(r.t) === zicht(v.t)) + ':' + staatTekst(v.t)); };
  v.open(); stap('open', true);
  const t1 = toestelTik(v.t, { handelingen: [nieuw('abc'), zet('abc', 'prio', 'hoog')], klok: KT + 1000 }); stap('tik ' + opdrachtTekst(t1.schrijf), w.voer(t1.schrijf));
  const t2 = toestelTik(v.t, { handelingen: [zet('abc', 'prio', '')], klok: KT + 2000 }); stap('tik ' + opdrachtTekst(t2.schrijf), w.voer(t2.schrijf));
  const s1 = toestelSamenstel(v.t, KT + 60000); stap('stel ' + opdrachtTekst(s1.schrijf), w.voer(s1.schrijf));
  const s2 = toestelSamenstel(v.t, KT + 90000), t3 = toestelTik(v.t, { handelingen: [zet('abc', 'kleur', 'groen')], klok: KT + 3000 }); stap('tik ' + opdrachtTekst(t3.schrijf), w.voer(t3.schrijf));
  const b = toestelBevestigd(v.t); stap('bevestigd ' + opdrachtTekst(b.schrijf), w.voer(b.schrijf));
  const o = toestelOpgehaald(v.t, [bestandVan(P2, [Object.assign(nieuw('abd'), { h: KT + 500 }), Object.assign(zet('abc', 'fav', '1'), { h: KT + 600 })]), bestandVan(P1, [Object.assign(nieuw('abe'), { h: 5 })]), { f: 9 }]);
  stap('opgehaald ' + opdrachtTekst(o.schrijf) + ' over ' + o.overgeslagen.join(), w.voer(o.schrijf));
  const bestand = JSON.parse(s1.bestand.tekst);
  return gelijk(log.join('\n') + '\n' + [s1.bestand.nr, bestand.hs.map((h) => h.a + ' ' + h.id + (h.v && h.a === 'zet' ? '.' + h.v : '')).join(), s2.bestand === s1.bestand, s2.schrijf, s1.bestand.sleutels.length, [s1, s1.bestand, s1.bestand.sleutels, b, o, o.overgeslagen, t1].every(Object.isFrozen), zicht(v.t)].join(' // '), 'open:true:true:0,false,0,aaaaaaa1\ntik 1 zet staat.volgend,wachtrij.1,wachtrij.2 weg :true:true:2,false,0,aaaaaaa1\ntik 1 zet staat.volgend,wachtrij.3 weg :true:true:3,false,0,aaaaaaa1\nstel 1 zet staat.laatsteEigen,staat.bestandNr,verzegeld.bestand weg wachtrij.1,wachtrij.2,wachtrij.3:true:true:0,true,0,aaaaaaa1\ntik 1 zet staat.volgend,wachtrij.4 weg :true:true:1,true,0,aaaaaaa1\nbevestigd 1 zet laag.abc weg verzegeld.bestand:true:true:1,false,0,aaaaaaa1\nopgehaald 1 zet staat.gezien,laag.abc,laag.abd weg  over 1,2:true:true:1,false,0,aaaaaaa1\n1 // nieuw abc,zet abc.prio,zet abc.prio // true //  // 3 // true // abc{fav="1",kleur="groen",lijst="lsa",naam="Actie abc",prio="",soort="item"}\nabd{lijst="lsa",naam="Actie abd",soort="item"}');
});

/* == Willekeurige handelingen, met uitval == */
/* Eén willekeurige handeling op een venster. Geeft wat er gebeurde: { soort, ok, ids } (ids: de nieuwe items van
   een tik), of null als de handeling nu niet kan. */
function willekeurig(v, r, tel) {
  const k = r.tot(10), ids = v.ids;
  if (k < 5 || !ids.length) {
    const id = 'x' + String(++tel.id).padStart(4, '0'), hs = r() < 0.6 ? [nieuw(id)] : [nieuw(id), zet(id, 'prio', 'hoog')];
    if (ids.length && r() < 0.5) hs.push(zet(r.uit(ids), r.uit(['prio', 'fav', 'kleur']), r.uit(['', '1', 'groen', 'hoog']).replace(/^(1|groen|hoog)$/, (x) => x)));
    const schoon = hs.filter((h) => h.a !== 'zet' || (h.v === 'prio' ? ['', 'hoog'] : h.v === 'fav' ? ['', '1'] : ['', 'groen']).indexOf(h.w) !== -1);
    return { soort: 'tik', ok: v.tik(schoon), ids: [id] };
  }
  if (k === 5) return { soort: 'tik', ok: v.tik([{ a: 'zet', id: r.uit(ids), v: 'notitie', w: r.uit(['een', 'twee', 'drie ' + tel.id]), vt: [] }]), ids: [] };
  if (k === 6 || k === 7) { const had = toestelStaat(v.t).verzegeld, ok = v.stel(); return { soort: 'stel', ok, ids: [], niets: had || !v.laatste.schrijf }; }
  if (k === 8) { if (!toestelStaat(v.t).verzegeld) return null; return { soort: 'bevestig', ok: v.bevestig(), ids: [] }; }
  const ander = 'y' + String(++tel.id).padStart(4, '0'), h = KT - 500000 + (tel.ander += 7);
  return { soort: 'haal', ok: v.haal([bestandVan(P2, [Object.assign(nieuw(ander), { h }), Object.assign(zet(ander, 'kleur', 'groen'), { h: h + 1 })])]), ids: [], ander };
}
/* Hoe vaak een id in de winkel staat als eigen werk: in de laag, in het verzegelde bestand of in de wachtrij. */
const plekken = (w, id) => { const v = w.verzegeld.get('bestand'), inV = v ? JSON.parse(v.tekst).hs.filter((h) => h.a === 'nieuw' && h.id === id).length : 0;
  return (w.laag.has(id) ? 1 : 0) + inV + Array.from(w.wachtrij.values()).filter((x) => x.h.a === 'nieuw' && x.h.id === id).length; };
controle('uitval op elk punt (AR10 a, b, d): na elke schrijfopdracht die niet geschreven wordt en opnieuw laden toont het toestel precies wat het vóór die handeling toonde; zonder uitval toont opnieuw laden hetzelfde als het geheugen; elke geschreven tik staat precies één keer in de laag, het verzegelde bestand of de wachtrij, en een tik die niet geschreven is nergens', () => {
  const r = toeval(ZAAD + 1), tel = { id: 0, ander: 0, uitval: 0, stappen: 0, tik: 0, stel: 0, bevestig: 0, haal: 0, herladen: 0 };
  for (let sessie = 0; sessie < 60; sessie++) {
    const w = winkel(), echt = w.voer, geschreven = [], verloren = [];
    let v = venster(w); v.ids = []; v.open();
    for (let stap = 0; stap < 60; stap++) {
      const voor = zicht(v.t), voorStaat = staatTekst(v.t), valtUit = r() < 0.15;
      w.voer = valtUit ? (o) => o === null : echt;
      const u = willekeurig(v, r, tel);
      w.voer = echt;
      if (!u) continue;
      tel.stappen++; tel[u.soort]++;
      if (valtUit && !u.ok) {
        tel.uitval++; verloren.push(...u.ids);
        const ids = v.ids, klok = v.klok; v = venster(w); v.ids = ids; v.klok = klok;
        if (!v.open()) return 'sessie ' + sessie + ': overnemen na uitval is geweigerd';
        if (zicht(v.t) !== voor || staatTekst(v.t) !== voorStaat) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ' (' + u.soort + '): na uitval en laden is het beeld anders dan ervoor';
      } else {
        if (!u.ok) return 'sessie ' + sessie + ' stap ' + stap + ': een opdracht van de baas is geweigerd';
        geschreven.push(...u.ids); v.ids = v.ids.concat(u.ids).concat(u.ander ? [u.ander] : []);
        if (r() < 0.2) { tel.herladen++; const l = venster(w); l.open(true); if (zicht(l.t) !== zicht(v.t) || staatTekst(l.t) !== staatTekst(v.t)) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ' (' + u.soort + '): opnieuw laden toont iets anders dan het geheugen'; }
      }
      for (const id of geschreven) if (plekken(w, id) !== 1) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': de geschreven tik ' + id + ' staat ' + plekken(w, id) + ' keer in de winkel';
      for (const id of verloren) if (plekken(w, id) !== 0) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': de niet geschreven tik ' + id + ' staat toch in de winkel';
    }
  }
  if (process.env.METING) console.log('      meting: uitval ' + JSON.stringify(tel));
  return tel.uitval > 300 && tel.tik > 1000 && tel.stel > 300 && tel.bevestig > 100 && tel.haal > 150 && tel.herladen > 300 ? true : 'te weinig gevallen: ' + JSON.stringify(tel);
});

/* == Twee vensters == */
controle('twee vensters (AR4, AR10 c): het venster dat naar voren komt neemt over en ziet al het werk van het andere; het venster met de oude beurt schrijft daarna niets, wat het ook doet (tik, samenstellen, bevestigen, ophalen), en de winkel blijft letter voor letter gelijk; laden twee vensters tegelijk, dan wint de eerste en wordt de tweede geweigerd, ook bij alles wat hij daarna nog doet (hij heeft dezelfde beurt, maar een ander kenmerk)', () => {
  const w = winkel(), a = venster(w), b = venster(w), log = [];
  a.open(); a.tik([nieuw('abc')]); a.tik([nieuw('abd')]); a.stel();
  b.open(); log.push(zicht(b.t) === zicht(a.t), toestelStaat(b.t).beurt, toestelStaat(a.t).beurt, toestelStaat(b.t).verzegeld);
  const voor = w.tekst(), slaap = [a.tik([nieuw('abe')]), a.bevestig(), a.haal([bestandVan(P2, [Object.assign(nieuw('abf'), { h: 5 })])]), a.tik([zet('abc', 'prio', 'hoog')]), a.stel()];
  log.push(slaap.join(), w.tekst() === voor, w.geweigerd);
  b.tik([nieuw('abg')]); b.bevestig();
  a.open(); log.push(zicht(a.t) === zicht(b.t), toestelStaat(a.t).beurt, b.tik([nieuw('abh')]), w.tekst().indexOf('abh') === -1);
  const i = w.inhoud(), eerste = toestelLaad(i, { venster: 'een' }), tweede = toestelLaad(i, { venster: 'twee' });
  log.push(w.voer(eerste.schrijf), w.voer(tweede.schrijf), eerste.schrijf.beurt === tweede.schrijf.beurt, toestelStaat(tweede.toestel).beurt === toestelStaat(eerste.toestel).beurt,
    w.voer(toestelTik(tweede.toestel, { handelingen: [nieuw('abi')], klok: KT + 99000 }).schrijf), w.voer(toestelTik(eerste.toestel, { handelingen: [nieuw('abj')], klok: KT + 99000 }).schrijf), w.tekst().indexOf('abi') === -1);
  return gelijk(log.join(' '), 'true 2 1 true false,false,false,false,false true 5 true 3 false true true false true true false true true');
});
controle('twee vensters door elkaar (AR10 c): bij willekeurig wisselen schrijft alleen de baas; elk venster dat overneemt toont precies wat de vorige baas als laatste geschreven kreeg, en geen geschreven tik raakt zoek of komt dubbel', () => {
  const r = toeval(ZAAD + 2), tel = { id: 0, ander: 0, wissels: 0, geweigerd: 0, stappen: 0 };
  for (let sessie = 0; sessie < 40; sessie++) {
    const w = winkel(), vs = [venster(w), venster(w)], geschreven = [];
    let baas = 0, ids = [], laatste = '';
    vs[0].ids = []; vs[1].ids = []; vs[0].open(); vs[1].t = null; laatste = zicht(vs[0].t);
    for (let stap = 0; stap < 70; stap++) {
      if (r() < 0.2) { baas = 1 - baas; tel.wissels++; vs[baas].klok = Math.max(vs[0].klok, vs[1].klok); if (!vs[baas].open()) return 'overnemen geweigerd'; vs[baas].ids = ids;
        if (zicht(vs[baas].t) !== laatste) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': na overnemen is het beeld anders dan wat de vorige baas schreef'; }
      const wie = vs[1 - baas].t && r() < 0.3 ? 1 - baas : baas, v = vs[wie], voor = w.tekst(), u = willekeurig(v, r, tel);
      if (!u) continue;
      tel.stappen++;
      if (wie !== baas) { tel.geweigerd++; if (u.ok && !(u.soort === 'stel' && u.niets) && !(u.soort === 'haal' && !v.laatste.schrijf) || w.tekst() !== voor) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': een venster met een oude beurt heeft geschreven (' + u.soort + ')'; continue; }
      if (!u.ok) return 'de baas is geweigerd';
      geschreven.push(...u.ids); ids = v.ids = v.ids.concat(u.ids).concat(u.ander ? [u.ander] : []); laatste = zicht(v.t);
      for (const id of geschreven) if (plekken(w, id) !== 1) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': tik ' + id + ' staat ' + plekken(w, id) + ' keer in de winkel';
    }
  }
  return tel.wissels > 300 && tel.geweigerd > 200 ? true : 'te weinig gevallen: ' + JSON.stringify(tel);
});
controle('meeverversen (AR3, AR4): een venster dat alleen leest krijgt geen opdracht, toont hetzelfde als de baas, hoogt de beurt niet op, en elke handeling erop is `gebruik`; ook wat bij het lezen apart zou gaan wordt niet geschreven', () => {
  const w = winkel(), a = venster(w), l = venster(w);
  a.open(); a.tik([nieuw('abc')]); a.stel(); a.tik([zet('abc', 'prio', 'hoog')]);
  w.laag.set('zzz', { id: 'zzz' }); const voor = w.tekst(); l.open(true); const s = toestelStaat(l.t);
  return gelijk([l.laatste.schrijf, l.laatste.apart.map((x) => x[0]).join(), s.baas, s.beurt, toestelStaat(a.t).beurt, s.apart, zicht(l.t) === zicht(a.t), w.tekst() === voor,
    soort(() => toestelTik(l.t, { handelingen: [nieuw('abd')], klok: KT })), soort(() => toestelSamenstel(l.t, KT)), soort(() => toestelBevestigd(l.t)), soort(() => toestelOpgehaald(l.t, []))].join(' '), ' laag:zzz false 1 1 1 true true gebruik gebruik gebruik gebruik');
});

/* == Kapotte inhoud == */
controle('de staat klopt niet (AR3): elke afwijking geeft geen toestel, de reden `staat` en geen opdracht', () => {
  const goedeStaat = { beurt: 3, venster: 'va', profiel: P1, laatsteEigen: 10, correctie: 0, gezien: 5, volgend: 1, bestandNr: 0 }, met = (x) => Object.assign({}, goedeStaat, x), zonder = (n) => { const s = met({}); delete s[n]; return s; };
  const gevallen = [met({}), met({ beurt: -1 }), met({ beurt: 1.5 }), met({ beurt: '3' }), met({ profiel: 'X' }), met({ laatsteEigen: -1 }), met({ laatsteEigen: 4102444800001 }), met({ gezien: 1.5 }), met({ gezien: 4102444800001 }),
    met({ correctie: 0.5 }), met({ correctie: -5000 }), met({ volgend: 0 }), met({ bestandNr: -1 }), met({ extra: 1 }), zonder('gezien'), zonder('beurt'), met({ venster: 5 }), zonder('venster'), met({ beurt: 2 ** 53 }), met({ volgend: 2 ** 53 }), met({ bestandNr: 2 ** 53 }), met({ correctie: 2 ** 53 }), met({ venster: '' }), [], 'tekst', 5, met({ laatsteEigen: 4102444800000, gezien: 4102444800000 })];
  return gelijk(gevallen.map((staat) => { const u = toestelLaad({ staat, stukken: [], laag: [], wachtrij: [], verzegeld: null, apart: [] }, { profiel: P1, venster: 'vb' }); return (u.toestel ? 'laadt' : u.reden) + (u.schrijf ? '' : '-') + u.apart.length; }).join(' '), 'laadt0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 laadt0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 laadt0 staat-0 staat-0 staat-0 laadt0');
});
controle('kapotte inhoud gaat apart en de rest laadt (AR3, besluit 25-3): een stuk dat niet leest gaat apart en weg; een kapot record in een stuk gaat apart en het stuk blijft; een kapot record in de laag en een record onder de verkeerde sleutel gaan apart en weg, en dat id is ook uit de stand weg; een kapotte regel in de wachtrij gaat met alles erna apart en weg; een verzegeld bestand dat niet klopt gaat apart en weg; daarna stelt het toestel niets samen (reden `apart`), ook na opnieuw laden', () => {
  const w = winkel(), v = venster(w);
  v.open(); v.tik([nieuw('abc')]); v.tik([nieuw('abd')]); v.tik([nieuw('abe')]); v.stel(); v.bevestig(); v.tik([zet('abc', 'prio', 'hoog')]); v.tik([zet('abd', 'prio', 'hoog')]); v.tik([zet('abe', 'prio', 'hoog')]);
  const b = toestelBeeld(v.t), stuk = SK.stukTekst(['abc', 'abd', 'abe'].map((id) => SK.recordVan(b.stand, null, id)));
  w.stukken.set('h1', stuk); w.stukken.set('h2', 'geen json'); w.stukken.set('h3', '[{"id":"abf","v":{}},5]'); w.laag.delete('abc');
  w.laag.set('abd', { id: 'abd', v: 'kapot' }); w.laag.set('zzz', kopie(w.laag.get('abe'))); w.laag.delete('abe');
  const tweede = Array.from(w.wachtrij.keys()).sort((x, y) => x - y)[1]; w.wachtrij.get(tweede).klok = 'tekst';
  w.verzegeld.set('bestand', { nr: 7, tekst: '{}', sleutels: [] });
  const l = venster(w); const ok = l.open(), u = l.laatste, s = toestelStaat(l.t), stel = toestelSamenstel(l.t, KT + 900000), her = venster(w); her.open();
  return gelijk([ok, u.apart.map((x) => x[0] + '=' + (x[1].reden || 'ruw') + (x[1].kapot ? '/' + x[1].kapot.length : '')).join(), opdrachtTekst(u.schrijf), s.apart, s.wachtend, s.verzegeld, zicht(l.t).replace(/\n/g, ' | '),
    stel.reden, stel.bestand, stel.schrijf, toestelStaat(her.t).apart, toestelSamenstel(her.t, KT + 900000).reden, her.laatste.apart.map((x) => x[0]).join(), opdrachtTekst(her.laatste.schrijf), zicht(her.t) === zicht(l.t), zicht(her.t).replace(/\n/g, ' | ')].join(' // '), 'true // laag:abd=vorm,laag:zzz=sleutel,stuk:h2=vorm,stuk:h3=records/2,verzegeld:1=ruw,wachtrij:5=klok // 1 neemt over zet staat.beurt,staat.venster,apart.laag:abd,apart.laag:zzz,apart.stuk:h2,apart.stuk:h3,apart.verzegeld:1,apart.wachtrij:5 weg stukken.h2,wachtrij.5,wachtrij.6,verzegeld.bestand // 6 // 1 // false // abc{lijst="lsa",naam="Actie abc",prio="hoog",soort="item"} | abe{lijst="lsa",naam="Actie abe",soort="item"} // apart //  //  // 6 // apart // laag:abd,laag:zzz,stuk:h3 // 2 neemt over zet staat.beurt,staat.venster weg  // true // abc{lijst="lsa",naam="Actie abc",prio="hoog",soort="item"} | abe{lijst="lsa",naam="Actie abe",soort="item"}');
});
controle('het verzegelde bestand wordt nagekeken (AR3): een ander nr, geen tekst, geen JSON, een ander profiel, geen handelingen, een laatste hlc die niet de laatsteEigen is, een vervallen veld, een overgeslagen sleutel, of sleutels die geen rij van { nr, sleutel } zijn: apart en weg; het goede bestand laadt en telt mee in het beeld', () => {
  const w = winkel(), v = venster(w); v.open(); v.tik([nieuw('abc')]); v.stel();
  const goedV = w.verzegeld.get('bestand'), b = JSON.parse(goedV.tekst), met = (x) => Object.assign({}, goedV, x), tekst = (f) => { const k = kopie(b); f(k); return JSON.stringify(k); };
  const gevallen = [goedV, met({ nr: 2 }), met({ tekst: 5 }), met({ tekst: '{' }), met({ tekst: tekst((k) => { k.p = P2; }) }), met({ tekst: tekst((k) => { k.hs = []; }) }), met({ tekst: tekst((k) => { k.hs[0].h += 1; }) }),
    met({ tekst: tekst((k) => { k.f = 9; }) }), met({ sleutels: 'x' }), 'tekst', met({ tekst: tekst((k) => { k.hs.push(kopie(k.hs[0])); }) }),
    met({ tekst: tekst((k) => { k.hs[0].v.kleur = 'geen kleur'; }) }), met({ tekst: tekst((k) => { k.hs[0].vt = { naam: [(k.hs[0].h + 5) + '.' + P1] }; }) }), met({ sleutels: [5] }), met({ sleutels: [{ nr: 1.5, sleutel: 'x' }] }), met({ sleutels: [{ nr: 1 }] }), met({ sleutels: [] })];
  return gelijk(gevallen.map((g) => { w.verzegeld.set('bestand', kopie(g)); const u = toestelLaad(w.inhoud(), { lezen: true }); return (toestelStaat(u.toestel).verzegeld ? 'laadt' : 'apart') + ':' + u.apart.map((x) => x[0]).join() + ':' + (zicht(u.toestel).indexOf('abc') !== -1); }).join(' '), 'laadt::true apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false apart:verzegeld:1:false laadt::true');
});

controle('stukken en laag samen (AR3): de records van de stukken laden, een record in de laag vervangt dat van het stuk, en een id dat in twee stukken staat telt alleen de eerste keer (de stukken op hash, hoe de opslag ze ook aanlevert); een regel met een nr dat niet kan gaat met alles erna apart; een wachtrij die als geheel niet leest (meer dan een miljoen regels) gaat helemaal apart en is daarna leeg, en een tik werkt dan gewoon; een sleutel in de wachtrij die geen getal is komt achteraan, en regels die door elkaar uit de opslag komen laden op nr; een regel die niet onder zijn eigen nr staat gaat met alles erna apart (reden `sleutel`)', () => {
  const w = winkel(), v = venster(w); v.open(); v.tik([nieuw('abc'), nieuw('abd')]); v.stel(); v.bevestig(); v.tik([zet('abc', 'prio', 'hoog')]); v.stel(); v.bevestig();
  const b = toestelBeeld(v.t), oud = winkel(), ov = venster(oud); ov.open(); ov.tik([nieuw('abc', { naam: 'Oud' }), nieuw('abd', { naam: 'Ouder' }), nieuw('abe')]); ov.stel(); ov.bevestig();
  const ob = toestelBeeld(ov.t), s1 = SK.stukTekst(['abc', 'abd', 'abe'].map((id) => SK.recordVan(ob.stand, null, id))), s2 = SK.stukTekst([SK.recordVan(b.stand, null, 'abd')]);
  const laag = [['abc', kopie(w.laag.get('abc'))]], staat = Object.fromEntries(w.staat), inh = (x) => Object.assign({ staat, stukken: [['h2', s2], ['h1', s1]], laag, wachtrij: [], verzegeld: null, apart: [] }, x);
  const u = toestelLaad(inh({}), { lezen: true }), regel = (nr) => ({ nr, blok: 'b' + nr, aantal: 1, klok: KT, gezien: 0, h: zet('abc', 'fav', '1') });
  const vorm = toestelLaad(inh({ wachtrij: [[staat.volgend + 5, regel(staat.volgend + 5)]] }), VB), los = toestelLaad(inh({ wachtrij: [['x', 5], [staat.volgend - 1, regel(staat.volgend - 1)]] }), VB);
  const door = toestelLaad(inh({ wachtrij: [[staat.volgend - 1, regel(staat.volgend - 1)], [staat.volgend - 2, regel(staat.volgend - 2)]] }), VB);
  const scheef = toestelLaad(inh({ wachtrij: [[staat.volgend - 2, regel(staat.volgend - 2)], [staat.volgend - 1, regel(staat.volgend - 2)]] }), VB);
  const groot = toestelLaad(inh({ wachtrij: Array.from({ length: 1000001 }, (x, n) => [n + 1, { nr: n + 1 }]) }), VB), gs = toestelStaat(groot.toestel);
  return gelijk([zicht(u.toestel).replace(/\n/g, ' | '), u.apart.length, vorm.apart.map((x) => x[0] + '=' + x[1].reden).join(), opdrachtTekst(vorm.schrijf), toestelStaat(vorm.toestel).wachtend,
    groot.apart.map((x) => x[0] + '=' + x[1].reden + '/' + x[1].ruw.length).join(), groot.schrijf.weg.length, gs.wachtend, gs.apart, soort(() => toestelTik(groot.toestel, { handelingen: [nieuw('abf')], klok: KT })),
    los.apart.map((x) => x[0] + '=' + x[1].reden + '/' + x[1].ruw.length).join(), opdrachtTekst(los.schrijf), toestelStaat(los.toestel).wachtend, door.apart.length, toestelStaat(door.toestel).wachtend, scheef.apart.map((x) => x[0] + '=' + x[1].reden).join(), opdrachtTekst(scheef.schrijf), toestelStaat(scheef.toestel).wachtend].join(' // '), 'abc{lijst="lsa",naam="Actie abc",prio="hoog",soort="item"} | abd{lijst="lsa",naam="Ouder",soort="item"} | abe{lijst="lsa",naam="Actie abe",soort="item"} // 0 // wachtrij:9=nr // 1 neemt over zet staat.beurt,staat.venster,apart.wachtrij:9 weg wachtrij.9 // 0 // wachtrij:1=vorm/1000001 // 1000001 // 0 // 1 // geen fout // wachtrij:x=sleutel/1 // 1 neemt over zet staat.beurt,staat.venster,apart.wachtrij:x weg wachtrij.x // 1 // 0 // 2 // wachtrij:3=sleutel // 1 neemt over zet staat.beurt,staat.venster,apart.wachtrij:3 weg wachtrij.3 // 1');
});
controle('samenstellen met een rest (AR6): van 2.003 handelingen gaan er 2.000 in het bestand; de opdracht haalt de verstuurde regels weg en zet alleen de regels van de rest die anders zijn geworden (hun verwijzing naar een verstuurde regel is een sleutel geworden); na laden is het beeld gelijk, en de tweede keer gaat de rest mee', () => {
  const w = winkel(), v = venster(w); v.open(); v.tik([nieuw('abc', { notitie: 'eerst' })]); v.stel(); v.bevestig();
  v.tik([{ a: 'zet', id: 'abc', v: 'notitie', w: 'een', vt: [] }]);
  const eerste = Array.from(w.wachtrij.keys())[0], regel = (nr, h) => ({ nr, blok: 'b' + nr, aantal: 1, klok: KT + nr, gezien: 0, h });
  for (let i = 1; i <= 1999; i++) w.wachtrij.set(eerste + i, regel(eerste + i, nieuw('m' + String(i).padStart(4, '0'))));
  w.wachtrij.set(eerste + 2000, regel(eerste + 2000, { a: 'zet', id: 'abc', v: 'notitie', w: 'twee', vt: ['#' + eerste] })); w.wachtrij.set(eerste + 2001, regel(eerste + 2001, { a: 'zet', id: 'abc', v: 'notitie', w: 'drie', vt: ['#' + eerste] }));
  w.wachtrij.set(eerste + 2002, regel(eerste + 2002, nieuw('zzz')));
  w.staat.set('volgend', eerste + 2003);
  const l = venster(w); l.open(); l.klok = KT + 900000; const voor = zicht(l.t), ok = l.stel(), s = l.laatste, na = venster(w); na.open(true);
  const rest = Array.from(w.wachtrij.values()), sleutel = s.bestand.sleutels[0].sleutel; l.bevestig(); const ok2 = l.stel(), s2 = l.laatste;
  return gelijk([JSON.parse(s.bestand.tekst).hs.length, s.schrijf.weg.length, s.schrijf.zet.map((z) => z[0] + '.' + (z[0] === 'wachtrij' ? z[1] - eerste : z[1])).join(), ok, zicht(na.t) === voor, zicht(l.t) === voor,
    rest.map((x) => (x.h.vt ? JSON.stringify(x.h.vt) === JSON.stringify([sleutel]) : 'geen')).join(), JSON.parse(s2.bestand.tekst).hs.length, ok2, w.wachtrij.size].join(' '), '2000 2000 staat.laatsteEigen,staat.bestandNr,wachtrij.2000,wachtrij.2001,verzegeld.bestand true true true true,true,geen 3 true 0');
});
controle('een tik die een eerdere regel laat opgaan (AR5): het beeld klopt ook dan, de opdracht zet nog steeds alleen de nieuwe regel, en na laden is het beeld gelijk; na ophalen blijft wat hier wacht zichtbaar boven wat binnenkwam, en een tik na het ophalen wint van wat er net binnenkwam, ook als dat een latere klok had; het beeld geeft de schermen ook de wachtrij en zijn klokstand, waarmee een tik op wachtende tekst kan voortbouwen', () => {
  const w = winkel(), v = venster(w); v.open(); v.tik([nieuw('abc')]); v.stel(); v.bevestig();
  v.tik([zet('abc', 'prio', 'hoog')]); v.tik([zet('abc', 'prio', '')]); const t = { schrijf: v.opdracht };
  const direct = zicht(v.t), d = venster(w); d.open(true); const directGelijk = zicht(d.t) === direct;
  v.haal([bestandVan(P2, [Object.assign(zet('abc', 'prio', 'hoog'), { h: KT + 100 }), Object.assign(zet('abc', 'kleur', 'groen'), { h: KT + 50000000 })])]);
  v.klok = KT + 20000; v.tik([zet('abc', 'kleur', '')]);
  const l = venster(w); l.open(true);
  const b = toestelBeeld(v.t); v.tik([{ a: 'zet', id: 'abc', v: 'notitie', w: 'een', vt: [] }]); const b2 = toestelBeeld(v.t), voort = SK.wachtrijVoort(b2.wachtrij, b2.klokstand, SK.voortBijOpenen(SK.recordVan(b2.stand, b2.laag, 'abc'), 'notitie'));
  const beeld = [Object.keys(b).join(), Object.isFrozen(b) && Object.isFrozen(b.klokstand), SK.wachtrijAantal(b.wachtrij), JSON.stringify(voort), v.tik([{ a: 'zet', id: 'abc', v: 'notitie', w: 'een twee', vt: voort }]), SK.tekstMetGetoond(SK.recordVan(toestelBeeld(v.t).stand, toestelBeeld(v.t).laag, 'abc'))].join(' ');
  return gelijk([opdrachtTekst(t.schrijf), direct, directGelijk, zicht(l.t).replace(/\n/g, ' | '), toestelStaat(l.t).wachtend, beeld].join(' // '), '1 zet staat.volgend,wachtrij.3 weg  // abc{lijst="lsa",naam="Actie abc",prio="",soort="item"} // true // abc{kleur="",lijst="lsa",naam="Actie abc",prio="",soort="item"} // 3 // stand,laag,wachtrij,klokstand true 3 ["#5"] true een twee');
});

controle('randen die review 31 zonder test vond: wat uit de wachtrij weg moet staat op nr en daarna op tekst; het profiel van het toestel gaat voor dat van de keuze; een venster dat alleen leest telt ook wat er al apart stond; het geladen verzegelde bestand is bevroren; een bestand dat al klaarstond wordt nog gegeven als er daarna iets apart ging (keuze na review 31, I7)', () => {
  const w = winkel(), v = venster(w); v.open(); v.tik([nieuw('abc')]); v.tik([nieuw('abd')]); v.stel();
  const nr = (n) => ({ nr: n, blok: 'b' + n, aantal: 1, klok: KT, gezien: 0, h: zet('abc', 'fav', '1') }), volgend = w.staat.get('volgend');
  w.wachtrij.set(volgend, nr(volgend + 9)); w.wachtrij.set('b', nr(1)); w.wachtrij.set('#a', nr(2)); w.staat.set('volgend', volgend + 1);
  const u = toestelLaad(w.inhoud(), { profiel: P2, venster: 'vb' }), s = toestelSamenstel(u.toestel, KT + 900000), eerder = w.inhoud(); eerder.apart = ['laag:zzz', 'stuk:h9']; eerder.wachtrij = [];
  const lezer = toestelLaad(eerder, { lezen: true });
  const st = toestelStaat(u.toestel), klaarstaand = [st.apart, st.verzegeld, s.bestand && s.bestand.nr, s.schrijf].join();
  return gelijk([opdrachtTekst(u.schrijf), toestelStaat(u.toestel).profiel === P1, s.reden, klaarstaand, toestelStaat(lezer.toestel).apart, Object.isFrozen(toestelSamenstel(toestelLaad(eerder, VB).toestel, KT).bestand)].join(' // '), '1 neemt over zet staat.beurt,staat.venster,apart.wachtrij:3 weg wachtrij.3,wachtrij.#a,wachtrij.b // true //  // 1,true,1, // 2 // true');
});
controle('de correctie van de klok telt mee (review 31): met een correctie op het toestel krijgt een tik een sleutel van de klok plus de correctie, in het beeld en in het bestand', () => {
  const w = winkel(), v = venster(w); v.open(); w.staat.set('correctie', 5000000);
  const l = venster(w); l.open(); l.klok = KT + 100000; l.tik([nieuw('abc')]); const b = toestelBeeld(l.t), inBeeld = SK.veldSleutel(SK.recordVan(b.stand, b.laag, 'abc'), 'lijst');
  l.klok = KT + 6000000; l.stel(); const inBestand = JSON.parse(l.laatste.bestand.tekst).hs[0].h;
  return gelijk([JSON.stringify(inBeeld), inBestand - KT, b.klokstand.correctie].join(' // '), '[1767317101000,"aaaaaaa1"] // 5101000 // 5000000');
});
controle('samenstellen met een klok die voorloopt op OneDrive (review 31, T20): het bestand krijgt lagere sleutels dan het scherm toonde; het beeld wordt daarna opnieuw opgebouwd, zodat doortypen in dezelfde notitie voortbouwt op de sleutel uit het bestand en geen fout geeft', () => {
  const w = winkel(), v = venster(w); v.open(); v.tik([nieuw('abc')]); v.stel(); v.bevestig();
  v.klok = KT + 9000000; v.tik([{ a: 'zet', id: 'abc', v: 'notitie', w: 'een', vt: [] }]);
  const voor = SK.voortBijOpenen(SK.recordVan(toestelBeeld(v.t).stand, toestelBeeld(v.t).laag, 'abc'), 'notitie');
  const u = beide('samenstellen', () => toestelSamenstel(v.t, KT + 1000000), () => REF.toestelSamenstel(v.r, KT + 1000000), () => v.t, () => v.r); w.voer(u.schrijf);
  const b = toestelBeeld(v.t), na = SK.voortBijOpenen(SK.recordVan(b.stand, b.laag, 'abc'), 'notitie'), ok = v.tik([{ a: 'zet', id: 'abc', v: 'notitie', w: 'een twee', vt: SK.wachtrijVoort(b.wachtrij, b.klokstand, na) }]);
  const l = venster(w); l.open(true);
  return gelijk([JSON.stringify(voor) !== JSON.stringify(na), JSON.stringify(na) === JSON.stringify([u.bestand.sleutels[0].sleutel]), ok, SK.tekstMetGetoond(SK.recordVan(toestelBeeld(v.t).stand, toestelBeeld(v.t).laag, 'abc')), zicht(l.t) === zicht(v.t)].join(' // '), 'true // true // true // een twee // true');
});

/* == Fouten en grenzen == */
controle('verkeerd gebruik (AR4, AR7): iets dat geen toestel is, een tik zonder verzoek, ophalen zonder rij en bevestigen zonder verzegeld bestand zijn `gebruik`; overnemen zonder kenmerk van het venster ook; een fout van de kern in een tik gaat door en laat het toestel zoals het was', () => {
  const w = winkel(), v = venster(w); v.open(); v.tik([nieuw('abc')]);
  const voor = zicht(v.t), voorW = w.tekst(), fouten = [soort(() => toestelTik({}, { handelingen: [nieuw('abd')], klok: KT })), soort(() => toestelStaat(null)), soort(() => toestelBeeld(5)), soort(() => toestelTik(v.t, null)), soort(() => toestelOpgehaald(v.t, 'x')),
    soort(() => toestelBevestigd(v.t)), soort(() => toestelTik(v.t, { handelingen: [{ a: 'zet', id: 'abc', v: 'kleur', w: 'geen kleur' }], klok: KT })), soort(() => toestelTik(v.t, { handelingen: [], klok: KT })), soort(() => toestelSamenstel(v.t, null)), soort(() => toestelLaad(null, VB)), soort(() => toestelLaad([], { profiel: P1, venster: 'vb' })), soort(() => toestelLaad(w.inhoud(), {})), soort(() => toestelLaad(w.inhoud(), { venster: '' })), soort(() => toestelLaad(w.inhoud(), { venster: 5 }))];
  return gelijk([fouten.join(), zicht(v.t) === voor, w.tekst() === voorW, v.tik([nieuw('abd')]), toestelStaat(v.t).wachtend].join(' '), 'gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik true true true 2');
});
controle('veel wachtend (AR9, besluit bij opslag deel 4): bij 1.999 wachtende regels is `veel` onwaar, bij 2.000 waar; een tik bij 2.000 wachtende regels schrijft nog steeds alleen zijn eigen regel', () => {
  const w = winkel(), v = venster(w); v.open();
  for (let i = 1; i <= 1999; i++) w.wachtrij.set(i, { nr: i, blok: 'b' + i, aantal: 1, klok: KT + i, gezien: 0, h: nieuw('m' + String(i).padStart(4, '0')) });
  w.staat.set('volgend', 2000);
  const l = venster(w); l.open(); const voor = toestelStaat(l.t), t = toestelTik(l.t, { handelingen: [nieuw('abc')], klok: KT + 5000 }), na = toestelStaat(l.t);
  return gelijk([voor.wachtend, voor.veel, na.wachtend, na.veel, opdrachtTekst(t.schrijf)].join(' '), '1999 false 2000 true 2 zet staat.volgend,wachtrij.2000 weg ');
});
controle('de vaste volgorde van een opdracht (AR2): staat in de volgorde van de staat, de laag op id, de wachtrij op nr als getal (10 na 9), apart op sleutel; verandert er niets (niets opgehaald, alleen een eigen bestand, of iets dat er al stond), dan is er geen opdracht', () => {
  const w = winkel(), v = venster(w); v.open();
  for (let i = 0; i < 9; i++) v.tik([nieuw('ab' + i)]);
  const t = toestelTik(v.t, { handelingen: [nieuw('zzz'), nieuw('aaa'), nieuw('mmm')], klok: KT + 50000 }); w.voer(t.schrijf);
  const s = toestelSamenstel(v.t, KT + 90000); w.voer(s.schrijf); const b = toestelBevestigd(v.t); w.voer(b.schrijf);
  const o = toestelOpgehaald(v.t, [bestandVan(P2, [Object.assign(zet('zzz', 'fav', '1'), { h: KT + 5 }), Object.assign(zet('aaa', 'fav', '1'), { h: KT + 6 })])]);
  const niets = [toestelOpgehaald(v.t, []).schrijf, toestelOpgehaald(v.t, [bestandVan(P1, [])]).schrijf, toestelOpgehaald(v.t, [bestandVan(P2, [Object.assign(zet('zzz', 'fav', '1'), { h: KT + 5 })])]).schrijf].map(String).join();
  return gelijk([opdrachtTekst(t.schrijf), opdrachtTekst(s.schrijf), opdrachtTekst(b.schrijf), opdrachtTekst(o.schrijf), niets].join(' // '), '1 zet staat.volgend,wachtrij.10,wachtrij.11,wachtrij.12 weg  // 1 zet staat.laatsteEigen,staat.bestandNr,verzegeld.bestand weg wachtrij.1,wachtrij.2,wachtrij.3,wachtrij.4,wachtrij.5,wachtrij.6,wachtrij.7,wachtrij.8,wachtrij.9,wachtrij.10,wachtrij.11,wachtrij.12 // 1 zet laag.aaa,laag.ab0,laag.ab1,laag.ab2,laag.ab3,laag.ab4,laag.ab5,laag.ab6,laag.ab7,laag.ab8,laag.mmm,laag.zzz weg verzegeld.bestand // 1 zet staat.gezien,laag.aaa,laag.zzz weg  // null,null,null');
});
controle('het blok Synctoestel is zuiver en gebruikt van de kern alleen wat die naar buiten geeft: geen DOM, opslag, klok, toeval of wachten; elke `SK.<naam>` staat onder "Geeft" van de Synckern; de lijst "Geeft" van het blok klopt met wat het teruggeeft', () => {
  const code = blok('Synctoestel').replace(/\/\*[\s\S]*?\*\//g, ''), geeftKern = ((/Geeft: ([\s\S]*?)\.\n/.exec(/\/\* == blok Synckern ==\n([\s\S]*?)\*\//.exec(html)[1]) || ['', ''])[1]).split(/[\s,]+/).filter(Boolean);
  const gebruikt = Array.from(new Set(Array.from(code.matchAll(/\bSK\.(\w+)/g)).map((m) => m[1]))), vreemd = gebruikt.filter((n) => geeftKern.indexOf(n) === -1);
  const verboden = code.match(/\b(document|window|indexedDB|localStorage|Date|Math\.random|fetch|await|async|setTimeout|crypto|navigator)\b/g) || [];
  const geeft = ((/Geeft: ([\s\S]*?)\.\n/.exec(/\/\* == blok Synctoestel ==\n([\s\S]*?)\*\//.exec(html)[1]) || ['', ''])[1]).split(/[\s,]+/).filter(Boolean);
  return gelijk([vreemd.join(), verboden.join(), geeft.join() === Object.keys(ST).join(), Object.isFrozen(ST), gebruikt.length > 10].join(' '), '  true true true');
});

controle('kern en onafhankelijke referentie zijn bij elke aanroep van een venster vergeleken (de opdracht letter voor letter, het beeld en de staat)', () => (tel2.vergeleken > 5000 || process.env.ALLEEN ? true : 'te weinig vergeleken: ' + tel2.vergeleken));

if (!goed && !fout) { fout++; console.log('FOUT  geen enkele controle gedraaid (ALLEEN=' + process.env.ALLEEN + ')'); }
console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (opslag, ' + path.basename(path.dirname(APP)) + '/' + path.basename(APP) + ', ZAAD=' + ZAAD + ')');
process.exit(fout ? 1 : 0);
