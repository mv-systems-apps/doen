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
const { toestelLaad, toestelTik, toestelSamenstel, toestelBevestigd, toestelVerstuurPlan, toestelNieuweId, toestelOphaalPlan, toestelOpgehaald, toestelStaat, toestelBeeld, toestelIndeel, toestelSnede, toestelBasis, toestelBasisDekt, toestelBasisGemaakt, toestelBasisStand, toestelBasisKop, toestelBasisUitkomst, toestelBasisPoging, toestelBasisNodig, toestelBasisFeiten, toestelRuimNodig, toestelRuimGrens, toestelRuimPlan, toestelRuimGedaan } = ST;
const foutSoort = (f) => { try { f(); return 'geen fout'; } catch (e) { return e.soort || 'fout zonder soort'; } };
/* Een antwoord draagt de id waaronder het verzoek ging. Waar een test die niet noemt, is het de id van het toestel
   (een lezer of iets dat geen toestel is krijgt het antwoord zoals het is). */
function toestelVerstuurd(toestel, antwoord) {
  let profiel; try { profiel = toestelStaat(toestel).profiel; } catch (e) { return ST.toestelVerstuurd(toestel, antwoord); }
  return ST.toestelVerstuurd(toestel, antwoord !== null && typeof antwoord === 'object' && !Array.isArray(antwoord) && !('profiel' in antwoord) ? Object.assign({ profiel }, antwoord) : antwoord);
}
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
const TB = '{"b":0,"c":0}'; // wat een gezette teller over de basis zei (BF4)
const P1 = 'aaaaaaa1', P2 = 'bbbbbbb2', P3 = 'ccccccc3', KT = 1767312000000, VB = { venster: 'vb' }, VAKKEN = ['stukken', 'laag', 'wachtrij', 'verzegeld', 'gelezen', 'apart', 'opzij'];
const ZONDER_REF = process.env.ZONDER_REF === '1'; // de vergelijking met de referentie uit: om te zien wat de tests zelf vangen
const kopie = (x) => JSON.parse(JSON.stringify(x));
const soort = (g) => { try { g(); return 'geen fout'; } catch (e) { return e.soort || 'fout zonder soort: ' + e.message; } };

/* == De nagebootste opslag ==
   Eén winkel is de opslag van één browserprofiel; twee vensters delen hem. voer() doet een schrijfopdracht in één
   keer of niet (AR2): niet als de beurt op het toestel anders is dan die van de opdracht, of (buiten het
   overnemen) het venster op het toestel een ander is. Alles wordt als kopie
   bewaard en teruggegeven: wat het geheugen later verandert, verandert de winkel niet. */
/* Een nagebootste OneDrive: per profiel de logbestanden (nr 1 vooraan) en de wijzer met zijn eTag. publiceer zet
   een bestand neer en werkt de wijzer bij; lijst, wijzer en bestand zijn de drie soorten lezingen van een ronde.
   Een bestand kan er (nog) niet zijn (null), kapot zijn, of een hash hebben die niet klopt. */
function drive() {
  const d = { logs: new Map(), wijzers: new Map(), kapot: new Set(), teller: 0 };
  d.publiceer = (p, hs, meer) => { if (!d.logs.has(p)) d.logs.set(p, []); const rij = d.logs.get(p), nr = rij.length + 1; rij.push(Object.assign({ f: 1, rv: 1, p, nr, hs }, meer)); d.wijzers.set(p, { etag: 'e' + (++d.teller), ruw: { nr } }); return nr; };
  d.lijst = () => Array.from(d.wijzers, ([p, w]) => ({ naam: p + '.json', etag: w.etag }));
  d.wijzer = (p) => ({ profiel: p, etag: d.wijzers.get(p).etag, ruw: kopie(d.wijzers.get(p).ruw) });
  d.bestand = (p, nr) => { const b = (d.logs.get(p) || [])[nr - 1]; return { profiel: p, nr, bestand: b ? kopie(b) : null, hashKlopt: !d.kapot.has(p + '/' + nr), gemaakt: b ? (b.hs || []).reduce((m, h) => Math.max(m, h.h || 0), KT) : 0 }; };
  /* Schrijven: een logbestand alleen aanmaken (de tekst zoals hij aankwam blijft staan), en de eigen wijzer. */
  d.teksten = new Map();
  d.maak = (p, nr, tekst) => { const sleutel = p + '/' + nr; if (d.teksten.has(sleutel)) return d.teksten.get(sleutel) === tekst ? 'gelijk' : 'anders';
    d.teksten.set(sleutel, tekst); if (!d.logs.has(p)) d.logs.set(p, []); d.logs.get(p)[nr - 1] = JSON.parse(tekst); return 'gemaakt'; };
  /* De wijzer schrijven met een voorwaarde: alleen als hij nog de eTag heeft die de schrijver kent ('' = hij bestaat
     nog niet). Anders krijgt de schrijver terug wat er staat. */
  d.zetTeller = (p, tekst, kent) => { const nu = d.wijzers.get(p); if ((nu ? nu.etag : '') !== kent) return { gewijzigd: true, etag: nu.etag, ruw: kopie(nu.ruw) };
    const etag = 'e' + (++d.teller); d.wijzers.set(p, { etag, ruw: JSON.parse(tekst) }); return { etag }; };
  return d;
}
function winkel() {
  const w = { staat: new Map(), stukken: new Map(), laag: new Map(), wachtrij: new Map(), verzegeld: new Map(), gelezen: new Map(), apart: new Map(), opzij: new Map(), geschreven: 0, geweigerd: 0 };
  w.drive = drive();
  w.beurt = () => { const b = w.staat.get('beurt'); return Number.isSafeInteger(b) && b >= 0 ? b : 0; }; // een beurt die niet kan telt als 0 (AR17)
  w.voer = (opdracht) => {
    if (opdracht === null) return true;
    if (opdracht.beurt !== w.beurt() || (opdracht.venster !== null && opdracht.venster !== w.staat.get('venster'))) { w.geweigerd++; return false; }
    for (const z of opdracht.zet) w[z[0]].set(z[1], kopie(z[2]));
    for (const g of opdracht.weg) w[g[0]].delete(g[1]);
    w.geschreven++; return true;
  };
  w.inhoud = () => kopie({ staat: w.staat.size ? Object.fromEntries(w.staat) : null, stukken: Array.from(w.stukken), laag: Array.from(w.laag), wachtrij: Array.from(w.wachtrij),
    verzegeld: w.verzegeld.has('bestand') ? w.verzegeld.get('bestand') : null, gelezen: Array.from(w.gelezen), apart: Array.from(w.apart.keys()),
    opzij: Array.from(w.opzij.keys()), apartVol: Array.from(w.apart) });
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
  const r = ZONDER_REF ? null : ref(), plat = (x) => JSON.stringify(x, (k, v) => (k === 'toestel' ? undefined : v));
  if (fout) { if (!ZONDER_REF && (!r || r.fout !== fout.soort)) throw new Error('kern en referentie verschillen bij ' + wat + ': de kern geeft de fout ' + fout.soort + ', de referentie ' + plat(r).slice(0, 200)); throw fout; }
  if (ZONDER_REF) return u;
  if (plat(u) !== plat(r)) throw new Error('kern en referentie verschillen bij ' + wat + ': ' + plat(u).slice(0, 400) + ' / ' + plat(r).slice(0, 400));
  const kt = kernToestel(u), rt = refToestel(r);
  if (kt && (kernZicht(kt) !== JSON.stringify(REF.toestelZicht(rt)) || JSON.stringify(toestelStaat(kt)) !== JSON.stringify(REF.toestelStaat(rt)))) throw new Error('kern en referentie tonen iets anders na ' + wat + ': ' + kernZicht(kt) + ' ' + JSON.stringify(toestelStaat(kt)) + ' / ' + JSON.stringify(REF.toestelZicht(rt)) + ' ' + JSON.stringify(REF.toestelStaat(rt)));
  tel2.vergeleken++;
  return u;
}
/* Een venster: laadt uit de winkel en neemt over; elke handeling geeft terug of zijn opdracht geschreven is. Elke
   aanroep gaat ook naar de referentie (v.r is zijn toestel). */
let vensterNr = 0, nieuweIds = 0;
function venster(w, keuze) {
  const v = { w, klok: KT, naam: 'v' + (++vensterNr) }, zelf = () => v.t, zijn = () => v.r;
  v.open = (lezen) => { const k = Object.assign({ profiel: P1, venster: v.naam }, keuze, lezen ? { lezen: true } : {}), i = w.inhoud();
    const u = beide('laden', () => toestelLaad(i, k), () => { const r = REF.toestelLaad(kopie(i), k); v.r = r.toestel; return r; }, (x) => x.toestel, (x) => x.toestel);
    v.t = u.toestel; v.laatste = u; return lezen ? true : w.voer(u.schrijf); };
  v.tik = (handelingen) => { const verzoek = { handelingen, klok: (v.klok += 1000) }; v.opdracht = beide('een tik', () => toestelTik(v.t, verzoek), () => REF.toestelTik(v.r, kopie(verzoek)), zelf, zijn).schrijf; return w.voer(v.opdracht); };
  v.stel = () => { const tijd = v.klok + 60000, u = beide('samenstellen', () => toestelSamenstel(v.t, tijd), () => REF.toestelSamenstel(v.r, tijd), zelf, zijn); v.laatste = u; return w.voer(u.schrijf); };
  v.indeel = () => { const u = beide('indelen', () => toestelIndeel(v.t, Array.from(w.stukken)), () => REF.toestelIndeel(v.r, kopie(Array.from(w.stukken))), zelf, zijn); v.laatste = u; v.opdracht = u.schrijf; return w.voer(u.schrijf); };
  v.bevestig = () => w.voer(beide('bevestigen', () => toestelBevestigd(v.t), () => REF.toestelBevestigd(v.r), zelf, zijn).schrijf);
  /* Eén ronde ophalen tegen de nagebootste OneDrive van de winkel: de lijst, het plan, de wijzers, het plan opnieuw,
     de bestanden, toepassen. Elke stap gaat ook naar de referentie. */
  v.ronde = () => { const d = w.drive, lijst = d.lijst(), geen = () => null;
    const p1 = beide('het ophaalplan', () => toestelOphaalPlan(v.t, lijst, []), () => REF.toestelOphaalPlan(v.r, kopie(lijst), []), geen, geen), wijzers = p1.wijzers.map(d.wijzer);
    const p2 = beide('het ophaalplan met wijzers', () => toestelOphaalPlan(v.t, lijst, wijzers), () => REF.toestelOphaalPlan(v.r, kopie(lijst), kopie(wijzers)), geen, geen);
    const binnen = { wijzers, bestanden: p2.bestanden.map((b) => d.bestand(b.profiel, b.nr)) };
    const u = beide('ophalen', () => toestelOpgehaald(v.t, binnen), () => REF.toestelOpgehaald(v.r, kopie(binnen)), zelf, zijn); v.laatste = u; v.plan = p2; return w.voer(u.schrijf); };
  /* Eén stap van het versturen tegen de nagebootste OneDrive: het plan vragen en doen wat het zegt. lot zegt hoe
     het verzoek afloopt: 'goed', 'weg' (niet aangekomen) of 'zoek' (aangekomen, het antwoord raakt zoek); v.scheef
     is hoeveel de klok van het apparaat voorloopt op die van OneDrive. */
  v.stuur = (lot) => { const l = lot || {}, nu = { klok: (v.klok += 1000), vers: l.vers !== false }, d = w.drive, eigen = toestelStaat(v.t).profiel, geen = () => null;
    const p = beide('het verstuurplan', () => toestelVerstuurPlan(v.t, nu), () => REF.toestelVerstuurPlan(v.r, kopie(nu)), geen, geen); v.stap = p;
    if (p.stap === 'samenstel') { const u = beide('samenstellen', () => toestelSamenstel(v.t, p.tijdOneDrive), () => REF.toestelSamenstel(v.r, p.tijdOneDrive), zelf, zijn); v.laatste = u; return w.voer(u.schrijf); }
    /* Een nieuwe id nemen (alleen als v.metId aan staat): de lijst van logbestanden van de oude id geeft het hoogste nr. */
    if (p.stap === 'nieuweId' && v.metId) { const rij = d.logs.get(p.oud) || []; let wz = d.wijzers.get(p.oud);
      /* Zoals de schil: loopt de oude wijzer achter op het laatste bestand dat er staat, dan eerst bijschrijven. */
      if (rij.length && (!wz || wz.ruw.nr < rij.length)) { d.zetTeller(p.oud, JSON.stringify({ nr: rij.length }), wz ? wz.etag : ''); wz = d.wijzers.get(p.oud); }
      const k = { profiel: 'n' + String(++nieuweIds).padStart(7, '0'), hoogste: rij.length, etag: wz ? wz.etag : '' };
      const u = beide('een nieuwe id', () => toestelNieuweId(v.t, k), () => REF.toestelNieuweId(v.r, kopie(k)), zelf, zijn); v.opdracht = u.schrijf; return w.voer(u.schrijf); }
    if (p.stap === 'herstel' && v.metId) return v.herstel(eigen);
    if (p.stap !== 'bestand' && p.stap !== 'teller') return true;
    const hoe = l[p.stap] || 'goed', meting = { tijdOneDrive: v.klok - (v.scheef || 0), klok: v.klok }; let a = { soort: p.stap, nr: p.nr, uitkomst: 'mislukt' };
    if (hoe !== 'weg') { const uit = p.stap === 'bestand' ? d.maak(eigen, p.nr, p.tekst) : d.zetTeller(eigen, p.tekst, p.etag);
      if (hoe !== 'zoek') a = p.stap === 'bestand' ? Object.assign({ soort: 'bestand', nr: p.nr, uitkomst: uit }, uit === 'gemaakt' ? meting : {})
        : uit.gewijzigd ? { soort: 'teller', uitkomst: 'gewijzigd', etag: uit.etag, ruw: uit.ruw } : Object.assign({ soort: 'teller', nr: p.nr, uitkomst: 'gezet', etag: uit.etag, tekst: p.tekst }, meting); }
    a.profiel = eigen; v.antwoord = a; const u = beide('een antwoord', () => toestelVerstuurd(v.t, a), () => REF.toestelVerstuurd(v.r, kopie(a)), zelf, zijn); v.opdracht = u.schrijf; return w.voer(u.schrijf); };
  /* Herstel zoals de schil het doet (AR17): de wijzer van de oude id op het hoogste aaneengesloten nr dat er staat
     (ook omlaag), een nieuwe id, en laden met herstel. oud: de id van voor het herstel (of niets als die niet te
     lezen is). */
  v.herstel = (oud, basis) => { const d = w.drive, rij = oud ? d.logs.get(oud) || [] : []; let n = 0; while (rij[n]) n++;
    const wz = oud ? d.wijzers.get(oud) : null; if (oud && (wz ? wz.ruw.nr !== n : n > 0)) d.zetTeller(oud, JSON.stringify({ nr: n }), wz ? wz.etag : '');
    const k = { profiel: 'h' + String(++nieuweIds).padStart(7, '0'), venster: v.naam + 'h' + nieuweIds, herstel: true, klok: (v.klok += 1000) }, i = w.inhoud();
    if (basis) k.basis = basis;
    const u = beide('herstel', () => toestelLaad(i, k), () => { const r = REF.toestelLaad(kopie(i), k); v.r = r.toestel; return r; }, (x) => x.toestel, (x) => x.toestel);
    v.t = u.toestel; v.laatste = u; return w.voer(u.schrijf); };
  /* Bestanden van andere profielen neerzetten en ophalen. */
  v.haal = (bestanden) => { for (const b of bestanden) w.drive.publiceer(b.p, b.hs); return v.ronde(); };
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
  const f2 = Object.assign(bestandVan(P2, [Object.assign(nieuw('abd'), { h: KT + 500 }), Object.assign(zet('abc', 'fav', '1'), { h: KT + 600 })]), { nr: 1 });
  const binnen = { wijzers: [{ profiel: P2, etag: 'e1', ruw: { nr: 1 } }, { profiel: P1, etag: 'e2', ruw: { nr: 1 } }, { profiel: P3, etag: 'e3', ruw: 'kapot' }],
    bestanden: [{ profiel: P2, nr: 1, bestand: f2, hashKlopt: true, gemaakt: KT + 9e9 }, { profiel: P1, nr: 1, bestand: Object.assign(bestandVan(P1, [Object.assign(nieuw('abe'), { h: 5 })]), { nr: 1 }), hashKlopt: true, gemaakt: KT + 9e9 }] };
  const o = toestelOpgehaald(v.t, binnen);
  stap('opgehaald ' + opdrachtTekst(o.schrijf) + ' gemeld ' + o.gemeld.map((g) => g.profiel === P3 && g.nr + g.reden).join(), w.voer(o.schrijf));
  const bestand = JSON.parse(s1.bestand.tekst);
  return gelijk(log.join('\n') + '\n' + [s1.bestand.nr, bestand.hs.map((h) => h.a + ' ' + h.id + (h.v && h.a === 'zet' ? '.' + h.v : '')).join(), s2.bestand === s1.bestand, s2.schrijf, s1.bestand.sleutels.length, [s1, s1.bestand, s1.bestand.sleutels, b, o, o.overgeslagen, t1].every(Object.isFrozen), zicht(v.t)].join(' // '), 'open:true:true:0,false,0,aaaaaaa1\ntik 1 zet staat.volgend,wachtrij.1,wachtrij.2 weg :true:true:2,false,0,aaaaaaa1\ntik 1 zet staat.volgend,wachtrij.3 weg :true:true:3,false,0,aaaaaaa1\nstel 1 zet staat.laatsteEigen,staat.bestandNr,verzegeld.bestand weg wachtrij.1,wachtrij.2,wachtrij.3:true:true:0,true,0,aaaaaaa1\ntik 1 zet staat.volgend,wachtrij.4 weg :true:true:1,true,0,aaaaaaa1\nbevestigd 1 zet laag.abc weg verzegeld.bestand:true:true:1,false,0,aaaaaaa1\nopgehaald 1 zet staat.gezien,staat.wijzerNr,staat.wijzerEtag,laag.abc,laag.abd,gelezen.bbbbbbb2 weg  gemeld 0wijzer:true:true:1,false,0,aaaaaaa1\n1 // nieuw abc,zet abc.prio,zet abc.prio // true //  // 3 // true // abc{fav="1",kleur="groen",lijst="lsa",naam="Actie abc",prio="",soort="item"}\nabd{lijst="lsa",naam="Actie abd",soort="item"}');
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

/* == De indeling in stukken (BA) == */
const boomHs = () => [{ a: 'nieuw', id: 'cxa', s: 'context', v: { naam: 'C' } }, { a: 'nieuw', id: 'mpa', s: 'map', v: { naam: 'A', context: 'cxa' } }, { a: 'nieuw', id: 'mpb', s: 'map', v: { naam: 'B', context: 'cxa' } },
  { a: 'nieuw', id: 'lsa', s: 'lijst', v: { naam: 'La', map: 'mpa' } }, { a: 'nieuw', id: 'lsb', s: 'lijst', v: { naam: 'Lb', map: 'mpb' } }];
/* Wat er in de winkel aan stukken staat: per stuk de ids. */
const stukkenTekst = (w) => Array.from(w.stukken).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([naam, tekst]) => naam + '[' + JSON.parse(tekst).map((x) => x.id).join() + ']').join(' ');
/* Klopt de winkel met de indeling van het toestel? Elk stuk canoniek, elk record in precies één stuk, de namen die van stukkenVan, en een lege laag. */
function winkelKlopt(w, toestel) {
  const b = toestelBeeld(toestel), hoort = SK.stukkenVan(b.stand), gezien = new Set();
  if (w.laag.size) return 'de laag is niet leeg: ' + Array.from(w.laag.keys()).join();
  if (hoort.map((x) => x[0]).join() !== Array.from(w.stukken.keys()).sort().join()) return 'de namen van de stukken: ' + Array.from(w.stukken.keys()).sort().join() + ', hoort ' + hoort.map((x) => x[0]).join();
  for (const [naam, records] of hoort) { const tekst = w.stukken.get(naam), u = SK.stukLees(tekst);
    if (u.reden || u.kapot.length || SK.stukTekst(u.records) !== tekst) return 'het stuk ' + naam + ' is niet canoniek';
    if (tekst !== SK.stukTekst(records)) return 'het stuk ' + naam + ' is niet dat van de stand';
    for (const r of records) { if (gezien.has(r.id)) return r.id + ' staat in twee stukken'; gezien.add(r.id); } }
  return '';
}
controle('indelen (BA4): de stand gaat in stukken (de boom, per map wat open staat, per maand wat gedaan is, notities per maand waarin ze gemaakt zijn) en de laag wordt leeg, in één opdracht; opnieuw laden toont hetzelfde; nog eens indelen schrijft niets; na een wijziging aan één item wordt alleen zijn stuk opnieuw geschreven; verhuist een lijst naar een andere map, dan verhuizen zijn open acties mee van stuk en blijven zijn notities en gedane items waar ze waren; een actie die notitie wordt verhuist, en terug ook; een stuk dat leeg raakt gaat weg; een venster dat alleen leest mag niet indelen', () => {
  const w = winkel(), v = venster(w), uit = [], rond = (hs) => { v.tik(hs); v.stuur(); v.stuur(); v.stuur(); };
  const na = (wat) => { const o = v.opdracht, l = venster(w); l.open(true); uit.push(wat + ': ' + (o ? 'zet ' + o.zet.map((z) => z[1]).join() + ' weg ' + o.weg.map((g) => g[0] + '.' + g[1]).join() : 'niets') + ' ' + [v.laatste.stukken, v.laatste.gezet].join('/') + ' ' + (zicht(l.t) === zicht(v.t)) + ' ' + (winkelKlopt(w, v.t) || 'klopt')); };
  v.open();
  rond(boomHs().concat([nieuw('aca'), nieuw('acb'), nieuw('acc', { lijst: 'lsb' }), nieuw('nta', { aard: 'notitie' }), nieuw('gda', { klaar: '2026-12-21T09:00' })]));
  const voorLaag = w.laag.size; v.indeel(); na('eerste keer (' + voorLaag + ' in de laag)');
  uit.push(stukkenTekst(w).replace(/\d{4}-\d{2}/g, 'JJJJ-MM'));
  v.indeel(); na('nog eens');
  rond([zet('acc', 'prio', 'hoog')]); v.indeel(); na('één item gewijzigd');
  rond([zet('lsa', 'map', 'mpb')]); v.indeel(); na('de lijst verhuist');
  uit.push(stukkenTekst(w).replace(/\d{4}-\d{2}/g, 'JJJJ-MM'));
  rond([zet('aca', 'aard', 'notitie')]); v.indeel(); na('een actie wordt notitie');
  rond([zet('aca', 'aard', 'actie'), zet('nta', 'klaar', '2026-12-21T09:05')]); v.indeel(); na('terug, en de notitie afgerond');
  rond([zet('aca', 'klaar', '2026-12-21T09:05'), zet('acb', 'klaar', '2026-12-21T09:05'), zet('acc', 'klaar', '2026-12-21T09:05')]); v.indeel(); na('alles gedaan');
  const l = venster(w); l.open(true);
  return gelijk(uit.join(' | ') + ' | ' + foutSoort(() => toestelIndeel(l.t, [])) + ' ' + foutSoort(() => toestelIndeel(v.t)) + ' ' + foutSoort(() => toestelIndeel(v.t, [[5, 'x']])) + ' ' + foutSoort(() => toestelIndeel(v.t, [['a']])) + ' ' + Object.isFrozen(v.laatste), 'eerste keer (10 in de laag): zet archief-2026-01,boom,notities-2026-01,open-mpa,open-mpb weg laag.aca,laag.acb,laag.acc,laag.cxa,laag.gda,laag.lsa,laag.lsb,laag.mpa,laag.mpb,laag.nta 5/5 true klopt | archief-JJJJ-MM[gda] boom[cxa,lsa,lsb,mpa,mpb] notities-JJJJ-MM[nta] open-mpa[aca,acb] open-mpb[acc] | nog eens: niets 5/0 true klopt | één item gewijzigd: zet open-mpb weg laag.acc 5/1 true klopt | de lijst verhuist: zet boom,open-mpb weg stukken.open-mpa,laag.lsa 4/2 true klopt | archief-JJJJ-MM[gda] boom[cxa,lsa,lsb,mpa,mpb] notities-JJJJ-MM[nta] open-mpb[aca,acb,acc] | een actie wordt notitie: zet notities-2026-01,open-mpb weg laag.aca 4/2 true klopt | terug, en de notitie afgerond: zet archief-2026-01,open-mpb weg stukken.notities-2026-01,laag.aca,laag.nta 3/2 true klopt | alles gedaan: zet archief-2026-01 weg stukken.open-mpb,laag.aca,laag.acb,laag.acc 2/1 true klopt | gebruik gebruik gebruik geen fout true');
});

controle('indelen bij een id in twee stukken en bij schade (BA3, BA4): staat een record ook in een later stuk (een oude versie), dan haalt indelen dat stuk weg of schrijft het opnieuw, zodat opnieuw laden de versie van de stand toont en niet de oude; een toestel waar iets apart staat deelt niet in en schrijft niets, ook niet als de laag vol staat; na herstel is de schade weg', () => {
  const uit = [], rond = (v, hs) => { v.tik(hs); v.stuur(); v.stuur(); v.stuur(); };
  /* Een oude kopie van het stuk van map A onder een latere naam, zoals na schade of een oudere indeling. */
  { const w = winkel(); let v = venster(w); v.open(); rond(v, boomHs().concat([nieuw('aca'), nieuw('acb')])); v.indeel();
    w.stukken.set('open-mpa2', w.stukken.get('open-mpa'));
    v = venster(w); v.open(); rond(v, [zet('aca', 'prio', 'hoog'), zet('lsa', 'map', 'mpb')]); v.indeel();
    const o = v.opdracht, l = venster(w); l.open(true);
    uit.push('dubbel: zet ' + o.zet.map((z) => z[1]).join() + ' weg ' + o.weg.map((g) => g[0] + '.' + g[1]).join() + ' ' + (zicht(l.t) === zicht(v.t)) + ' ' + /aca\{[^}]*prio="hoog"/.test(zicht(l.t)) + ' ' + (winkelKlopt(w, v.t) || 'klopt')); }
  /* Een dubbel stuk dat nog records heeft die er nu horen: het wordt opnieuw geschreven, zonder de oude versie. */
  { const w = winkel(); let v = venster(w); v.open(); rond(v, boomHs().concat([nieuw('aca'), nieuw('acc', { lijst: 'lsb' })])); v.indeel();
    const a = JSON.parse(w.stukken.get('open-mpa')), b = JSON.parse(w.stukken.get('open-mpb')); w.stukken.set('open-mpb', JSON.stringify(a.concat(b)));
    v = venster(w); v.open(); rond(v, [zet('aca', 'prio', 'hoog')]); v.indeel();
    const o = v.opdracht, l = venster(w); l.open(true);
    uit.push('dubbel met eigen records: zet ' + o.zet.map((z) => z[1]).join() + ' ' + (zicht(l.t) === zicht(v.t)) + ' ' + /aca\{[^}]*prio="hoog"/.test(zicht(l.t)) + ' ' + (winkelKlopt(w, v.t) || 'klopt')); }
  /* Schade: een paar in de laag is niet te lezen. */
  { const w = winkel(); let v = venster(w); v.open(); rond(v, boomHs().concat([nieuw('aca'), nieuw('acb')])); v.indeel(); rond(v, [zet('aca', 'prio', 'hoog'), zet('acb', 'prio', 'hoog')]);
    w.laag.set('aca', { kapot: true }); const voor = w.tekst();
    v = venster(w); v.open(); const na = w.tekst(); v.indeel();
    uit.push('schade: apart ' + toestelStaat(v.t).apart + ' ' + JSON.stringify([v.laatste.schrijf, v.laatste.gezet, v.laatste.stukken, v.laatste.reden, v.laatste.bij]) + ' ' + (w.tekst() === na) + ' ' + w.laag.has('acb') + ' ' + /aca/.test(w.stukken.get('open-mpa')) + ' ' + Object.isFrozen(v.laatste));
    v.herstel(P1); v.indeel(); uit.push('na herstel: ' + JSON.stringify([v.laatste.schrijf, v.laatste.gezet, v.laatste.stukken]) + ' apart ' + toestelStaat(v.t).apart); void voor; }
  return gelijk(uit.join(' | '), 'dubbel: zet boom,open-mpb weg stukken.open-mpa,stukken.open-mpa2,laag.aca,laag.lsa true true klopt | dubbel met eigen records: zet open-mpa,open-mpb true true klopt | schade: apart 1 [null,0,2,"schade",""] true true true true | na herstel: [null,0,0] apart 0');
});


controle('indelen met uitval en door elkaar (BA5): bij willekeurige tikken, afronden, terugzetten, acties die notitie worden en terug, lijsten die van map wisselen, items die van lijst wisselen, werk van een ander toestel en indelen op willekeurige momenten toont opnieuw laden altijd wat het geheugen toont; valt de opdracht van het indelen uit, dan toont opnieuw laden hetzelfde als ervoor; na elke geslaagde indeling klopt de winkel met de stand (elk stuk canoniek, elk record in precies één stuk, een lege laag) en schrijft nog eens indelen niets', () => {
  const r = toeval(ZAAD + 31), tel = { stappen: 0, indeel: 0, uitval: 0, gezet: 0, niets: 0, verhuisd: 0 };
  for (let sessie = 0; sessie < 40; sessie++) {
    const w = winkel(), echt = w.voer; let v = venster(w), ids = [], n = 0; v.open(); v.tik(boomHs()); v.stuur(); v.stuur(); v.stuur();
    for (let stap = 0; stap < 50; stap++) {
      const k = r.tot(12), id = ids.length ? r.uit(ids) : null; let hs = null; tel.stappen++;
      if (k < 3 || !id) { const nw = 'i' + String(++n).padStart(3, '0'); ids.push(nw); hs = [nieuw(nw, Object.assign({ lijst: r.uit(['lsa', 'lsb']) }, r() < 0.3 ? { aard: 'notitie' } : {}))]; }
      else if (k === 3) hs = [zet(id, 'klaar', r() < 0.7 ? '2026-12-21T09:00' : '')];
      else if (k === 4) hs = [zet(id, 'aard', r.uit(['notitie', 'actie', '']))];
      else if (k === 5) { hs = [zet(r.uit(['lsa', 'lsb']), 'map', r.uit(['mpa', 'mpb']))]; tel.verhuisd++; }
      else if (k === 6) hs = [zet(id, 'lijst', r.uit(['lsa', 'lsb']))];
      else if (k === 7) hs = [zet(id, 'prio', r.uit(['', 'hoog']))];
      else if (k === 8) { const ander = 'y' + String(++n).padStart(3, '0'), h = KT - 400000 + n; ids.push(ander); v.haal([bestandVan(P2, [Object.assign(nieuw(ander), { h })])]); }
      if (hs) { v.tik(hs); if (r() < 0.7) { v.stuur(); v.stuur(); v.stuur(); } }
      if (k >= 9) {
        const voor = zicht(v.t), valtUit = r() < 0.2; tel.indeel++;
        w.voer = valtUit ? (o) => o === null : echt; const ok = v.indeel(), schreef = v.laatste.schrijf !== null; w.voer = echt;
        if (schreef) tel.gezet++; else tel.niets++;
        if (valtUit && !ok) { tel.uitval++; const klok = v.klok; v = venster(w); v.klok = klok; if (!v.open()) return 'overnemen na uitval is geweigerd'; if (zicht(v.t) !== voor) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': na uitval van het indelen toont laden iets anders'; continue; }
        const staat = toestelStaat(v.t);
        if (v.laatste.reden !== (staat.apart ? 'schade' : '')) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': indelen gaf de reden ' + v.laatste.reden + ' bij ' + v.laatste.bij;
        if (!staat.apart) { const fout = winkelKlopt(w, v.t); if (fout) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': ' + fout; }
        if (zicht(v.t) !== voor) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': indelen veranderde het beeld';
        v.indeel(); if (v.laatste.schrijf !== null) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': nog eens indelen schreef iets';
      }
      if (r() < 0.25) { const l = venster(w); l.open(true); if (zicht(l.t) !== zicht(v.t)) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': opnieuw laden toont iets anders dan het geheugen'; }
      if (r() < 0.05) { const klok = v.klok, voor = zicht(v.t); v = venster(w); v.klok = klok; v.open(); if (zicht(v.t) !== voor) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': overnemen toont iets anders'; }
    }
  }
  if (process.env.METING) console.log('      meting: indelen ' + JSON.stringify(tel));
  return tel.indeel > 300 && tel.uitval > 50 && tel.gezet > 150 && tel.verhuisd > 100 ? true : 'te weinig gevallen: ' + JSON.stringify(tel);
});

controle('indelen controleert wat er stond (BB2, BB3): staat in een later stuk een nieuwere versie van een record dan in het stuk waar het uit geladen is, dan weigert indelen in plaats van die versie weg te halen; is een geraakt stuk in de opslag veranderd na het laden (een record erbij dat het toestel niet kent, een veld met een hogere sleutel), niet te lezen, of weg, dan weigert indelen; bij weigeren wordt er niets geschreven en verandert er niets aan wat het toestel onthoudt (dezelfde vraag geeft hetzelfde antwoord, en met de goede stukken deelt het daarna gewoon in); een stuk dat niet geraakt is wordt niet gelezen', () => {
  const uit = [], rond = (v, hs) => { v.tik(hs); v.stuur(); v.stuur(); v.stuur(); };
  const begin = () => { const w = winkel(), v = venster(w); v.open(); rond(v, boomHs().concat([nieuw('aca'), nieuw('acb'), nieuw('acc', { lijst: 'lsb' })])); v.indeel(); return { w, v }; };
  const vraag = (v, staan) => { const u = toestelIndeel(v.t, staan); return [u.reden, u.bij, u.schrijf === null ? 'niets' : 'zet ' + u.schrijf.zet.map((z) => z[1]).join(), u.gezet, Object.isFrozen(u)].join('/'); };
  /* De nieuwere versie staat in een later stuk: het toestel laadt de oude uit open-mpa. */
  { const x = begin(), oud = x.w.stukken.get('open-mpa'); rond(x.v, [zet('aca', 'prio', 'hoog')]); x.v.indeel(); x.w.stukken.set('open-mpa2', x.w.stukken.get('open-mpa')); x.w.stukken.set('open-mpa', oud);
    const v = venster(x.w); v.open(); const voor = x.w.tekst(), een = vraag(v, Array.from(x.w.stukken));
    uit.push('nieuwer in een later stuk: ' + een + ' ' + (vraag(v, Array.from(x.w.stukken)) === een) + ' ' + (x.w.tekst() === voor)); }
  /* Het stuk is in de opslag veranderd na het laden. */
  { const x = begin(); rond(x.v, [zet('aca', 'prio', 'hoog')]); const goed = Array.from(x.w.stukken), a = JSON.parse(x.w.stukken.get('open-mpa'));
    const erbij = JSON.parse(JSON.stringify(a)); erbij.push(Object.assign(JSON.parse(JSON.stringify(a[0])), { id: 'zzz' }));
    const hoger = JSON.parse(JSON.stringify(a)); hoger[1].v.lijst = ['lsb', hoger[1].v.lijst[1] + 5, hoger[1].v.lijst[2]];
    const lager = JSON.parse(JSON.stringify(a)); lager[1].v.lijst = ['lsb', lager[1].v.lijst[1] - 5, lager[1].v.lijst[2]];
    const met = (tekst) => goed.map((p) => (p[0] === 'open-mpa' ? [p[0], tekst] : p));
    uit.push('een record erbij: ' + vraag(x.v, met(JSON.stringify(erbij))), 'een hogere sleutel: ' + vraag(x.v, met(JSON.stringify(hoger))), 'niet te lezen: ' + vraag(x.v, met('{')), 'een kapot record: ' + vraag(x.v, met(JSON.stringify(a.concat([{ id: 'zzy' }])))),
      'weg: ' + vraag(x.v, goed.filter((p) => p[0] !== 'open-mpa')), 'twee keer, het eerste telt: ' + vraag(x.v, met(JSON.stringify(hoger)).concat([['open-mpa', JSON.stringify(a)]])),
      'twee stukken fout, de laagste naam wordt genoemd: ' + (() => { const y = begin(); rond(y.v, [zet('aca', 'prio', 'hoog'), zet('acc', 'prio', 'hoog')]); return vraag(y.v, Array.from(y.w.stukken).map((p) => (p[0].startsWith('open-') ? [p[0], '{'] : p)).reverse()); })(),
      'een tekst die geen tekst is: ' + vraag(x.v, met(5)),
      'een ander stuk is rommel: ' + vraag(x.v, goed.map((p) => (p[0] === 'open-mpb' ? [p[0], '{'] : p)).concat([['vreemd', '{']])));
    uit.push('een lagere sleutel mag (dat is een oudere versie): ' + (() => { const y = begin(); rond(y.v, [zet('aca', 'prio', 'hoog')]); return vraag(y.v, Array.from(y.w.stukken).map((p) => (p[0] === 'open-mpa' ? [p[0], JSON.stringify(lager)] : p))); })()); }
  return gelijk(uit.join(' | '), 'nieuwer in een later stuk: controle/aca/niets/0/true true true | een record erbij: controle/zzz/niets/0/true | een hogere sleutel: controle/acb/niets/0/true | niet te lezen: controle/open-mpa/niets/0/true | een kapot record: controle/open-mpa/niets/0/true | weg: controle/open-mpa/niets/0/true | twee keer, het eerste telt: controle/acb/niets/0/true | twee stukken fout, de laagste naam wordt genoemd: controle/open-mpa/niets/0/true | een tekst die geen tekst is: controle/open-mpa/niets/0/true | een ander stuk is rommel: //zet open-mpa/1/true | een lagere sleutel mag (dat is een oudere versie): //zet open-mpa/1/true');
});

/* == De snede en de basis (BC) == */
const sha = (tekst) => require('crypto').createHash('sha256').update(tekst, 'utf8').digest('hex');
const metHash = (w) => Array.from(w.stukken).map(([naam, tekst]) => [naam, sha(tekst), Buffer.byteLength(tekst, 'utf8')]);
/* Twee toestellen op één nagebootste OneDrive, elk met een eigen opslag. */
const tweeOpEenDrive = () => { const wa = winkel(), wb = winkel(); wb.drive = wa.drive; const a = venster(wa), b = venster(wb, { profiel: P2 }); a.open(); b.open(); return { a, b, wa, wb }; };
const stuurAlles = (v) => { for (let i = 0; i < 4; i++) v.stuur(); };
const basisVan = (v, vorig) => beide('een basis', () => toestelBasis(v.t, { stukken: metHash(v.w), vorig }), () => REF.toestelBasis(v.r, kopie({ stukken: metHash(v.w), vorig })), () => null, () => null);
const snedeVan = (v) => beide('de snede', () => toestelSnede(v.t), () => REF.toestelSnede(v.r), () => null, () => null);
controle('de snede en een basis samenstellen (BC1, BC5): de snede noemt van elk ander profiel tot waar gelezen is en van het eigen profiel het hoogste nr dat OneDrive zeker heeft, oplopend op profiel; een bestand dat nog klaarstaat telt niet mee; een basis vraagt eerst indelen; de kop draagt het volgende nr, de hash van de vorige kop, de snede en de stukken op naam, en nieuw noemt alleen de stukken die niet al zo in de vorige kop staan; een toestel met schade, stukken die niet die van het toestel zijn, een lege stand en een venster dat alleen leest geven elk hun antwoord; er verandert niets aan het toestel', () => {
  const x = tweeOpEenDrive(), a = x.a, b = x.b, uit = [], H = (c) => c.repeat(64);
  uit.push('leeg: ' + JSON.stringify(snedeVan(a)) + ' ' + basisVan(a, null).reden);
  a.tik(boomHs().concat([nieuw('aca'), nieuw('acb')])); stuurAlles(a); b.ronde(); b.tik([nieuw('bca', { lijst: 'lsb' })]); stuurAlles(b); a.ronde();
  a.tik([zet('aca', 'prio', 'hoog')]); a.stuur(); // samengesteld, nog niet verstuurd: telt niet mee in de snede
  uit.push('a: ' + JSON.stringify(snedeVan(a)) + ' b: ' + JSON.stringify(snedeVan(b)) + ' ' + Object.isFrozen(toestelSnede(a.t)) + Object.isFrozen(toestelSnede(a.t)[0]));
  uit.push('zonder indelen: ' + basisVan(a, null).reden); a.indeel();
  const voor = x.wa.tekst(), b1 = basisVan(a, null), k1 = SK.basisKopLees(b1.kop).kop;
  uit.push('eerste: nr ' + b1.nr + ' vorig "' + k1.vorig + '" snede ' + JSON.stringify(k1.snede) + ' stukken ' + k1.stukken.map((e) => e[0]).join() + ' nieuw ' + b1.nieuw.join() + ' ' + (k1.stukken.every((e) => e[1] === sha(x.wa.stukken.get(e[0])) && e[2] === Buffer.byteLength(x.wa.stukken.get(e[0])))) + ' ' + [b1, b1.nieuw].every(Object.isFrozen) + ' ' + (x.wa.tekst() === voor));
  stuurAlles(a); a.indeel(); const vorig = { nr: 1, hash: sha(b1.kop), stukken: k1.stukken.map((e) => e.slice()) }, b2 = basisVan(a, vorig), k2 = SK.basisKopLees(b2.kop).kop;
  uit.push('tweede: nr ' + b2.nr + ' vorig klopt ' + (k2.vorig === sha(b1.kop)) + ' snede ' + JSON.stringify(k2.snede) + ' nieuw ' + b2.nieuw.join());
  uit.push('zelfde nog eens: nieuw ' + basisVan(a, { nr: 2, hash: sha(b2.kop), stukken: k2.stukken.map((e) => e.slice()) }).nieuw.join() + '.');
  const anders = (f) => { const s = metHash(x.wa); f(s); return toestelBasis(a.t, { stukken: s, vorig: null }).reden; };
  uit.push('andere stukken: ' + [anders((s) => { s.pop(); }), anders((s) => { s.push(['open-zzz', H('a'), 5]); }), anders((s) => { s[0] = ['open-zzz', H('a'), 5]; }), anders((s) => { s.push(s[0].slice()); }), anders((s) => { s[0][0] = 'vreemd'; })].join());
  uit.push('gebruik: ' + [() => toestelBasis(a.t), () => toestelBasis(a.t, { stukken: 5, vorig: null }), () => toestelBasis(a.t, { stukken: [['boom', 'x', 5]], vorig: null }), () => toestelBasis(a.t, { stukken: [['boom', H('a'), 1]], vorig: null }), () => toestelBasis(a.t, { stukken: [] }),
    () => toestelBasis(a.t, { stukken: [], vorig: { nr: 0, hash: H('a'), stukken: [] } }), () => toestelBasis(a.t, { stukken: [], vorig: { nr: 1, hash: 'x', stukken: [] } }), () => toestelBasis(a.t, { stukken: [], vorig: { nr: 1, hash: H('a'), stukken: 5 } })].map(foutSoort).join());
  const l = venster(x.wa); l.open(true); uit.push('alleen lezen: ' + foutSoort(() => toestelBasis(l.t, { stukken: metHash(x.wa), vorig: null })) + ' snede ' + JSON.stringify(toestelSnede(l.t)));
  /* Een stuk dat ook onder een latere naam staat, en een stuk onder een naam waar zijn records niet horen: eerst indelen. */
  const tekstA = x.wa.stukken.get('open-mpa'); x.wa.stukken.set('open-mpa2', tekstA); const dub = venster(x.wa); dub.open(); uit.push('dubbel: ' + toestelBasis(dub.t, { stukken: metHash(x.wa), vorig: null }).reden);
  x.wa.stukken.delete('open-mpa2'); x.wa.stukken.delete('open-mpa'); x.wa.stukken.set('open-mpz', tekstA); const mis = venster(x.wa); mis.open(); uit.push('verkeerd stuk: ' + toestelBasis(mis.t, { stukken: metHash(x.wa), vorig: null }).reden);
  x.wa.stukken.delete('open-mpz'); x.wa.stukken.set('open-mpa', tekstA);
  /* Van een ander profiel telt wat gelezen is, niet wat zijn wijzer belooft; een profiel waarvan nog niets gelezen is staat er niet in. */
  x.wa.gelezen.set(P2, Object.assign({}, x.wa.gelezen.get(P2), { tot: 5 })); x.wa.gelezen.set(P3, { nr: 0, tot: 2, etag: 'e' }); const ver = venster(x.wa); ver.open(true); uit.push('wijzer verder: ' + JSON.stringify(snedeVan(ver)));
  /* Een toestel dat nog niet alles las wat een wijzer belooft maakt geen basis; schade en indelen gaan voor. */
  const nb = venster(x.wa); nb.open(); uit.push('niet bij: ' + toestelBasis(nb.t, { stukken: metHash(x.wa), vorig: null }).reden + toestelBasis(nb.t, { stukken: [], vorig: null }).reden);
  x.wa.stukken.set('open-mpa2', tekstA); const nb2 = venster(x.wa); nb2.open(); uit.push('niet bij en dubbel: ' + toestelBasis(nb2.t, { stukken: metHash(x.wa), vorig: null }).reden); x.wa.stukken.delete('open-mpa2'); x.wa.gelezen.delete(P3); x.wa.gelezen.set(P2, Object.assign({}, x.wa.gelezen.get(P2), { tot: x.wa.gelezen.get(P2).nr }));
  x.wa.laag.set('aca', { kapot: true }); const s = venster(x.wa); s.open(); uit.push('schade: ' + toestelBasis(s.t, { stukken: metHash(x.wa), vorig: null }).reden);
  return gelijk(uit.join(' | ').replace(/"/g, ''), 'leeg: [] leeg | a: [[aaaaaaa1,1],[bbbbbbb2,1]] b: [[aaaaaaa1,1],[bbbbbbb2,1]] truetrue | zonder indelen: indelen | eerste: nr 1 vorig  snede [[aaaaaaa1,1],[bbbbbbb2,1]] stukken boom,open-mpa,open-mpb nieuw boom,open-mpa,open-mpb true true true | tweede: nr 2 vorig klopt true snede [[aaaaaaa1,2],[bbbbbbb2,1]] nieuw open-mpa | zelfde nog eens: nieuw . | andere stukken: controle,controle,controle,controle,controle | gebruik: gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik | alleen lezen: gebruik snede [[aaaaaaa1,2],[bbbbbbb2,1]] | dubbel: indelen | verkeerd stuk: indelen | wijzer verder: [[aaaaaaa1,2],[bbbbbbb2,1]] | niet bij: achterachter | niet bij en dubbel: indelen | schade: schade');
});

controle('twee toestellen zeggen hetzelfde (BC4, BC6): twee toestellen die dezelfde logbestanden lezen, in andere porties en met indelen op andere momenten, geven bij een gelijke snede voor elk stuk dezelfde hash: vergelijken met de kop van de ander is gelijk; is het ene toestel verder dan het andere, dan is het overslaan; wordt bij één toestel één veld van één record in de opslag anders, dan is het anders bij het stuk van dat record; de snede van een toestel is na elke stap wat er op OneDrive van elk profiel bevestigd of gelezen is', () => {
  const r = toeval(ZAAD + 41), tel = { gelijk: 0, overslaan: 0, anders: 0, stappen: 0, indeel: 0 };
  for (let sessie = 0; sessie < 50; sessie++) {
    const x = tweeOpEenDrive(), ids = []; let n = 0;
    x.a.tik(boomHs()); stuurAlles(x.a); x.b.ronde();
    for (let stap = 0; stap < 40; stap++) {
      const v = r() < 0.5 ? x.a : x.b, k = r.tot(10), id = ids.length ? r.uit(ids) : null; tel.stappen++;
      if (k < 3 || !id) { const nw = (v === x.a ? 'a' : 'b') + String(++n).padStart(3, '0'); ids.push(nw); v.tik([nieuw(nw, Object.assign({ lijst: r.uit(['lsa', 'lsb']) }, r() < 0.3 ? { aard: 'notitie' } : {}))]); }
      else if (k === 3) v.tik([zet(id, 'klaar', r() < 0.7 ? '2026-12-21T09:00' : '')]);
      else if (k === 4) v.tik([zet(r.uit(['lsa', 'lsb']), 'map', r.uit(['mpa', 'mpb']))]);
      else if (k === 5) v.tik([zet(id, 'prio', r.uit(['', 'hoog']))]);
      else if (k === 6) stuurAlles(v);
      else if (k === 7) v.ronde();
      else if (k === 8) { v.indeel(); tel.indeel++; }
      else {
        /* Vergelijken: de een maakt een kop, de ander legt zijn stukken ernaast. */
        const m = v, o = v === x.a ? x.b : x.a; m.indeel(); o.indeel();
        const bm = basisVan(m, null); if (bm.reden) { if (bm.reden !== 'leeg') return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': een basis na indelen gaf ' + bm.reden; continue; }
        const kop = SK.basisKopLees(bm.kop).kop, u = SK.basisVergelijk(kop, snedeVan(o), metHash(o.w).map((e) => [e[0], e[1]])), even = JSON.stringify(snedeVan(o)) === JSON.stringify(snedeVan(m));
        tel[u.uitkomst]++;
        if (u.uitkomst !== (even ? 'gelijk' : 'overslaan')) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': ' + u.uitkomst + ' bij ' + u.bij + ', de snedes zijn ' + (even ? 'gelijk' : 'ongelijk');
        if (even && zicht(m.t).replace(/\n[^\n]*\?\{[^\n]*/g, '') !== zicht(o.t).replace(/\n[^\n]*\?\{[^\n]*/g, '') && !toestelStaat(m.t).wachtend && !toestelStaat(o.t).wachtend && !toestelStaat(m.t).verzegeld && !toestelStaat(o.t).verzegeld) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': gelijk, maar de toestellen tonen iets anders';
        if (even && ids.length) {
          /* Eén veld van één record in de opslag van de ander anders: het stuk van dat record verschilt. */
          const naam = r.uit(Array.from(o.w.stukken.keys())), rij = JSON.parse(o.w.stukken.get(naam)), rec = r.uit(rij), veld = Object.keys(rec.v)[0];
          rec.v[veld] = [rec.v[veld][0], rec.v[veld][1] + 1, rec.v[veld][2]];
          const hashes = metHash(o.w).map((e) => (e[0] === naam ? [naam, sha(JSON.stringify(rij))] : [e[0], e[1]])), u2 = SK.basisVergelijk(kop, snedeVan(o), hashes);
          if (u2.uitkomst !== 'anders' || u2.bij !== naam) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': een veld anders in ' + naam + ' gaf ' + u2.uitkomst + ' bij ' + u2.bij;
          tel.anders++;
        }
      }
      /* De snede klopt met OneDrive: het eigen nr is wat er van dit profiel bevestigd staat, van de ander wat gelezen is. */
      for (const t of [x.a, x.b]) { const s = new Map(snedeVan(t)), p = toestelStaat(t.t).profiel, staan = (x.wa.drive.logs.get(p) || []).filter(Boolean).length, zegt = s.get(p) || 0;
        if (zegt > staan || zegt < staan - 1) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': de snede zegt ' + zegt + ' eigen bestanden, er staan er ' + staan; }
    }
  }
  if (process.env.METING) console.log('      meting: vergelijken ' + JSON.stringify(tel));
  return tel.gelijk > 40 && tel.overslaan > 40 && tel.anders > 30 ? true : 'te weinig gevallen: ' + JSON.stringify(tel);
});

/* == Dekt dit toestel de vorige basis (BD) == */
const eigenHash = (w) => metHash(w).map((e) => [e[0], e[1]]);
const dektVan = (v, kop, teksten) => beide('dekt de basis', () => toestelBasisDekt(v.t, { kop, stukken: eigenHash(v.w), teksten }), () => REF.toestelBasisDekt(v.r, kopie({ kop, stukken: eigenHash(v.w), teksten })), () => null, () => null);
const dektTekst = (u) => (u.reden || 'dekt') + (u.bij ? ':' + u.bij : '') + (u.nodig.length ? ' nodig ' + u.nodig.join() : '');
controle('dekt dit toestel de vorige basis (BD1, BD2): een toestel met precies de stukken van de kop dekt zonder iets op te halen; is er bij het toestel een stuk anders, dan is eerst dat stuk nodig en dekt het daarna; een toestel dat nog niet alles las is achter, bij het laagste profiel; een stuk van de basis dat niet leest, een record dat het toestel niet kent en een veld dat in de basis later is dan bij het toestel zijn controle, bij de naam of het id; schade, niet ingedeeld, andere stukken dan de eigen, een venster dat alleen leest en een keuze die niet klopt geven elk hun antwoord; er verandert niets', () => {
  const x = tweeOpEenDrive(), a = x.a, b = x.b, uit = [], H = (c) => c.repeat(64);
  a.tik(boomHs().concat([nieuw('aca'), nieuw('acb'), nieuw('bcb', { lijst: 'lsb' })])); stuurAlles(a); a.indeel();
  const kop = SK.basisKopLees(basisVan(a, null).kop).kop, basis = new Map(x.wa.stukken), alle = () => Array.from(basis);
  uit.push('achter: ' + dektTekst(dektVan(b, kop, [])) + ' ' + Object.isFrozen(toestelBasisDekt(b.t, { kop, stukken: eigenHash(b.w), teksten: [] }).nodig));
  b.ronde(); uit.push('niet ingedeeld: ' + dektTekst(dektVan(b, kop, []))); b.indeel();
  uit.push('zelfde stukken: ' + dektTekst(dektVan(b, kop, [])));
  b.tik([zet('aca', 'prio', 'hoog'), nieuw('bca', { lijst: 'lsb' })]); stuurAlles(b); b.indeel(); const voor = x.wb.tekst();
  uit.push('verder: ' + dektTekst(dektVan(b, kop, [])) + ' | half: ' + dektTekst(dektVan(b, kop, [['open-mpa', basis.get('open-mpa')]])) + ' | met: ' + dektTekst(dektVan(b, kop, alle())) + ' | dubbel, de eerste telt: ' + dektTekst(dektVan(b, kop, alle().concat([['open-mpa', 'x']]))));
  /* De basis heeft iets wat dit toestel mist of ouder heeft. */
  const met = (naam, f) => { const rij = JSON.parse(basis.get(naam)); f(rij); return alle().map((e) => (e[0] === naam ? [naam, JSON.stringify(rij)] : e)); };
  const later = (r) => { const veld = Object.keys(r.v).find((n) => n !== 'soort'); r.v[veld] = [r.v[veld][0], r.v[veld][1] + 1, r.v[veld][2]]; };
  uit.push('later in de basis: ' + dektTekst(dektVan(b, kop, met('open-mpb', (rij) => later(rij.find((r) => r.id === 'bcb'))))) + ' | onbekend record: ' + dektTekst(dektVan(b, kop, met('open-mpb', (rij) => { rij.find((r) => r.id === 'bcb').id = 'zzz'; })))
    + ' | leest niet: ' + dektTekst(dektVan(b, kop, alle().map((e) => (e[0] === 'open-mpb' ? [e[0], '{'] : e)))) + ' | geen tekst: ' + dektTekst(dektVan(b, kop, alle().map((e) => (e[0] === 'open-mpa' ? [e[0], 5] : e)))) + ' | twee mis, de laagste naam: ' + dektTekst(dektVan(b, kop, alle().map((e) => (e[0].startsWith('open-') ? [e[0], '{'] : e)))));
  /* Een stuk dat niet nodig is wordt niet bekeken, ook niet als het niet leest. */
  uit.push('niet nodig: ' + dektTekst(dektVan(b, kop, alle().map((e) => (e[0] === 'boom' ? [e[0], '{'] : e)))));
  const anders = (f) => { const s = eigenHash(x.wb); f(s); return dektTekst(toestelBasisDekt(b.t, { kop, stukken: s, teksten: alle() })); };
  uit.push('andere stukken: ' + [anders((s) => { s.pop(); }), anders((s) => { s.push(['open-zzz', H('a')]); }), anders((s) => { s.push(s[0].slice()); }), anders((s) => { s[0][0] = 'vreemd'; })].join());
  const k2 = Object.assign({}, kop, { snede: [[P1, kop.snede[0][1]], [P3, 1]] }); uit.push('profiel dat het toestel niet las: ' + dektTekst(dektVan(b, k2, alle())) + ' | eigen profiel verder: ' + dektTekst(dektVan(b, Object.assign({}, kop, { snede: [[P1, 1], [P2, 9]] }), alle())));
  uit.push('gebruik: ' + [() => toestelBasisDekt(b.t), () => toestelBasisDekt(b.t, { kop: {}, stukken: [], teksten: [] }), () => toestelBasisDekt(b.t, { kop, stukken: 5, teksten: [] }), () => toestelBasisDekt(b.t, { kop, stukken: [['boom', 'x']], teksten: [] }), () => toestelBasisDekt(b.t, { kop, stukken: [[5, H('a')]], teksten: [] }),
    () => toestelBasisDekt(b.t, { kop, stukken: [], teksten: 5 }), () => toestelBasisDekt(b.t, { kop, stukken: [], teksten: [[5, 'x']] }), () => toestelBasisDekt(b.t, { kop, stukken: [], teksten: [['boom']] }), () => toestelBasisDekt(b.t, { kop, stukken: [] })].map(foutSoort).join() + ' ' + (x.wb.tekst() !== voor));
  const l = venster(x.wb, { profiel: P2 }); l.open(true); uit.push('alleen lezen: ' + foutSoort(() => toestelBasisDekt(l.t, { kop, stukken: eigenHash(x.wb), teksten: alle() })));
  x.wb.laag.set('aca', { kapot: true }); const s = venster(x.wb, { profiel: P2 }); s.open(); uit.push('schade: ' + dektTekst(toestelBasisDekt(s.t, { kop, stukken: eigenHash(x.wb), teksten: alle() })));
  return gelijk(uit.join(' | ').replace(/"/g, ''), 'achter: achter:aaaaaaa1 true | niet ingedeeld: indelen | zelfde stukken: dekt | verder: ophalen nodig open-mpa,open-mpb | half: ophalen nodig open-mpa,open-mpb | met: dekt | dubbel, de eerste telt: dekt | later in de basis: controle:bcb | onbekend record: controle:zzz | leest niet: controle:open-mpb | geen tekst: controle:open-mpa | twee mis, de laagste naam: controle:open-mpa | niet nodig: dekt | andere stukken: controle,controle,controle,controle | profiel dat het toestel niet las: achter:ccccccc3 | eigen profiel verder: achter:bbbbbbb2 | gebruik: gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik false | alleen lezen: gebruik | schade: schade');
});

controle('een toestel dat alles las dekt de basis van een ander (BD3): maakt het ene toestel een basis en heeft het andere alle logbestanden tot en met die snede gelezen en ingedeeld, dan dekt het andere die basis met de stukken van de maker, wat het daarna ook nog las of zelf deed; is het nog niet zover, dan is het achter; wordt in een stuk van de basis één veld later dan het toestel het heeft, dan is het controle bij dat record', () => {
  const r = toeval(ZAAD + 43), tel = { dekt: 0, achter: 0, controle: 0, opgehaald: 0 };
  for (let sessie = 0; sessie < 80; sessie++) {
    const x = tweeOpEenDrive(), ids = []; let n = 0, basis = null;
    x.a.tik(boomHs()); stuurAlles(x.a); x.b.ronde();
    for (let stap = 0; stap < 40; stap++) {
      const v = r() < 0.5 ? x.a : x.b, k = r.tot(10), id = ids.length ? r.uit(ids) : null, waar = 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': ';
      if (k < 3 || !id) { const nw = (v === x.a ? 'a' : 'b') + String(++n).padStart(3, '0'); ids.push(nw); v.tik([nieuw(nw, Object.assign({ lijst: r.uit(['lsa', 'lsb']) }, r() < 0.3 ? { aard: 'notitie' } : {}))]); }
      else if (k === 3) v.tik([zet(id, 'klaar', r() < 0.7 ? '2026-12-21T09:00' : '')]);
      else if (k === 4) v.tik([zet(r.uit(['lsa', 'lsb']), 'map', r.uit(['mpa', 'mpb']))]);
      else if (k === 5) v.tik([zet(id, 'prio', r.uit(['', 'hoog']))]);
      else if (k === 6) stuurAlles(v);
      else if (k === 7) v.ronde();
      else if (k === 8) { v.indeel(); const bm = basisVan(v, null); if (!bm.reden) basis = { kop: SK.basisKopLees(bm.kop).kop, teksten: Array.from(v.w.stukken), maker: v }; }
      else if (basis) {
        /* De ander (of de maker zelf, later) kijkt of hij de bewaarde basis dekt. */
        const o = r() < 0.8 ? (basis.maker === x.a ? x.b : x.a) : basis.maker; o.indeel();
        const snede = new Map(snedeVan(o)), zover = basis.kop.snede.every((e) => snede.get(e[0]) >= e[1]), eerst = dektVan(o, basis.kop, []);
        if (!zover) { if (eerst.reden !== 'achter') return waar + 'niet zover, maar ' + dektTekst(eerst); tel.achter++; continue; }
        if (eerst.reden !== '' && eerst.reden !== 'ophalen') return waar + 'zonder teksten: ' + dektTekst(eerst);
        const u = dektVan(o, basis.kop, basis.teksten.filter((e) => eerst.nodig.includes(e[0])));
        if (u.reden) return waar + 'het toestel las alles, maar ' + dektTekst(u);
        tel.dekt++; tel.opgehaald += eerst.nodig.length;
        if (eerst.nodig.length) {
          const naam = r.uit(eerst.nodig), rij = JSON.parse(new Map(basis.teksten).get(naam)), rec = r.uit(rij), velden = Object.keys(rec.v).filter((nm) => nm !== 'soort'), veld = velden.length ? r.uit(velden) : '';
          if (!veld) continue;
          rec.v[veld] = [rec.v[veld][0], rec.v[veld][1] + 1e9, rec.v[veld][2]]; // later dan alles wat het toestel kan hebben
          const u2 = dektVan(o, basis.kop, basis.teksten.map((e) => (e[0] === naam ? [naam, JSON.stringify(rij)] : e)));
          /* Een eerder nodig stuk kan niet misgaan (het dekte net), dus het is dit record. */
          if (u2.reden !== 'controle' || u2.bij !== rec.id) return waar + 'een veld later in ' + naam + ' (' + rec.id + '.' + veld + ') gaf ' + dektTekst(u2);
          tel.controle++;
        }
      }
    }
  }
  if (process.env.METING) console.log('      meting: dekken ' + JSON.stringify(tel));
  return tel.dekt > 40 && tel.achter > 20 && tel.controle > 30 ? true : 'te weinig gevallen: ' + JSON.stringify(tel);
});

/* == Starten vanaf een basis (BE) == */
const derde = (x, profiel) => { const w = winkel(); w.drive = x.wa.drive; const v = venster(w, { profiel }); v.open(); return v; };
const basisNu = (v) => { v.indeel(); const b = basisVan(v, null); return b.reden ? null : { kop: SK.basisKopLees(b.kop).kop, teksten: Array.from(v.w.stukken), hash: sha(b.kop), tijd: 1000 }; };
const leesAlles = (v) => { for (let i = 0; i < 6; i++) v.ronde(); };
const kaal = (t) => zicht(t).replace(/\n[^\n]*\?\{[^\n]*/g, '');
controle('starten vanaf een basis (BE2, BE3, BE4): herstel met een basis zet de stukken en de snede van de basis in de opslag, haalt alleen weg wat daar niet in staat, en geeft een toestel met de stand van de basis, zonder laag; gezien is minstens de hoogste hlc van de basis; het onverstuurde werk ligt erbovenop en wordt daarna verstuurd; een basis met het nieuwe profiel in de snede, een stuk dat niet leest, een id in twee stukken of een record in het verkeerde stuk is niet bruikbaar (reden basis, geen toestel, geen opdracht); een basis die de vorm niet heeft of een stuk mist is gebruik; zonder basis is het het gewone herstel', () => {
  const x = tweeOpEenDrive(), a = x.a, b = x.b, uit = [];
  a.tik(boomHs().concat([nieuw('aca'), nieuw('acb')])); stuurAlles(a); b.ronde(); b.tik([nieuw('bca', { lijst: 'lsb' })]); stuurAlles(b); a.ronde();
  const basis = basisNu(a); a.tik([zet('aca', 'prio', 'hoog')]); stuurAlles(a); // na de basis komt er nog een bestand bij
  const c = derde(x, P3); c.tik([nieuw('cca')]); c.w.stukken.set('open-mpz', '[]'); c.w.stukken.set('boom', '[]'); c.w.gelezen.set(P1, { nr: 9, tot: 9, etag: 'e' }); c.w.gelezen.set('ddddddd4', { nr: 1, tot: 1, etag: 'e' });
  c.herstel(P3, basis); const o = c.laatste.schrijf, st = toestelStaat(c.t), hoogste = Math.max(...Array.from(a.w.stukken.values()).map((t) => Math.max(...(t.match(/\d{13,16}/g) || ['0']).map(Number))));
  uit.push('opdracht: zet ' + o.zet.filter((z) => z[0] === 'stukken' || z[0] === 'gelezen').map((z) => z[0] + '.' + z[1] + (z[0] === 'gelezen' ? JSON.stringify(z[2]) : '')).join() + ' weg ' + o.weg.filter((g) => g[0] !== 'wachtrij').map((g) => g[0] + '.' + g[1]).join());
  uit.push('stukken letterlijk: ' + basis.teksten.every((e) => o.zet.some((z) => z[0] === 'stukken' && z[1] === e[0] && z[2] === e[1])) + ' snede ' + JSON.stringify(snedeVan(c)) + ' gezien ' + (c.w.staat.get('gezien') >= hoogste && hoogste > 0));
  uit.push('beeld: ' + ['aca{', 'acb{', 'bca{', 'cca{'].map((id) => zicht(c.t).indexOf(id) !== -1).join() + ' prio nog niet ' + !/aca\{[^}]*prio="hoog"/.test(zicht(c.t)) + ' wacht ' + st.wachtend);
  c.indeel(); uit.push('na indelen: ' + JSON.stringify(c.laatste.schrijf) + ' dekt ' + dektTekst(dektVan(c, basis.kop, [])) + ' vergelijk ' + SK.basisVergelijk(basis.kop, snedeVan(c), eigenHash(c.w)).uitkomst);
  leesAlles(c); stuurAlles(c); a.ronde(); uit.push('daarna: prio ' + /aca\{[^}]*prio="hoog"/.test(zicht(c.t)) + ' eigen werk bij a ' + (zicht(a.t).indexOf('cca{') !== -1) + ' gelijk ' + (kaal(a.t) === kaal(c.t)));
  /* Niet bruikbaar. */
  const probeer = (f) => { const t2 = basis.teksten.map((e) => e.slice()), k2 = JSON.parse(JSON.stringify(basis.kop)), bs = { kop: k2, teksten: t2, hash: basis.hash, tijd: 1000 }, d = derde(x, 'eeeeeee5'); f(bs, d); d.tik([nieuw('dda')]);
    const i = d.w.inhoud(), k = { profiel: 'fffffff6', venster: 'vf', herstel: true, klok: 5000, basis: bs }, u = toestelLaad(i, k); return u.reden + (u.toestel === null && u.schrijf === null ? '' : ' TOCH'); };
  const tekstVan = (bs, naam) => bs.teksten.find((e) => e[0] === naam);
  uit.push('niet bruikbaar: ' + [probeer((bs) => { bs.kop.snede.push(['fffffff6', 1]); }), probeer((bs) => { tekstVan(bs, 'open-mpa')[1] = '{'; }), probeer((bs) => { tekstVan(bs, 'open-mpa')[1] = 5; }), probeer((bs) => { tekstVan(bs, 'open-mpb')[1] = tekstVan(bs, 'open-mpa')[1]; }),
    probeer((bs) => { const p = tekstVan(bs, 'open-mpa'), q = tekstVan(bs, 'open-mpb'), h = p[1]; p[1] = q[1]; q[1] = h; }), probeer((bs) => { bs.teksten.unshift(['open-mpa', '{']); }),
    probeer((bs) => { bs.kop.stukken.push(['open-mpz', 'a'.repeat(64), 2]); bs.teksten.push(['open-mpz', '[]']); })].join());
  uit.push('bruikbaar: ' + [probeer(() => {}), probeer((bs) => { bs.teksten.push(['open-mpa', '{'], ['vreemd', 5]); }), probeer((bs) => { bs.kop.snede = []; })].map((r) => r === ' TOCH').join());
  const fout = (bs) => foutSoort(() => toestelLaad(derde(x, 'ggggggg7').w.inhoud(), { profiel: 'hhhhhhh8', venster: 'vh', herstel: true, klok: 5000, basis: bs }));
  uit.push('gebruik: ' + [fout(5), fout({ kop: basis.kop, hash: basis.hash, tijd: 1000 }), fout({ kop: {}, teksten: basis.teksten, hash: basis.hash, tijd: 1000 }), fout({ kop: basis.kop, teksten: basis.teksten.slice(1), hash: basis.hash, tijd: 1000 }), fout({ kop: basis.kop, teksten: [[5, 'x']], hash: basis.hash, tijd: 1000 }), fout({ kop: basis.kop, teksten: [['boom']], hash: basis.hash, tijd: 1000 }),
    fout({ kop: basis.kop, teksten: basis.teksten.concat([[5, 'x']]), hash: basis.hash, tijd: 1000 }), fout({ kop: basis.kop, teksten: basis.teksten.concat([['boom']]), hash: basis.hash, tijd: 1000 }),
    fout({ kop: Object.assign({}, basis.kop, { x: 1 }), teksten: basis.teksten, hash: basis.hash, tijd: 1000 }), fout({ kop: basis.kop, teksten: basis.teksten }), fout({ kop: basis.kop, teksten: basis.teksten, hash: 'x', tijd: 1000 }), fout({ kop: basis.kop, teksten: basis.teksten, hash: basis.hash }), fout({ kop: basis.kop, teksten: basis.teksten, hash: basis.hash, tijd: -1 })].join()
    + ' zonder: ' + [undefined, null].map((bs) => { const u = toestelLaad(derde(x, 'iiiiiii9').w.inhoud(), { profiel: 'jjjjjjj0', venster: 'vj', herstel: true, klok: 5000, basis: bs }); return u.reden === '' && toestelSnede(u.toestel).length === 0; }).join());
  return gelijk(uit.join(' | ').replace(/"/g, ''), 'opdracht: zet stukken.boom,stukken.open-mpa,stukken.open-mpb,gelezen.aaaaaaa1{nr:1,tot:1,etag:},gelezen.bbbbbbb2{nr:1,tot:1,etag:} weg stukken.open-mpz,gelezen.ddddddd4 | stukken letterlijk: true snede [[aaaaaaa1,1],[bbbbbbb2,1]] gezien true | beeld: true,true,true,true prio nog niet true wacht 1 | na indelen: null dekt dekt vergelijk gelijk | daarna: prio true eigen werk bij a true gelijk true | niet bruikbaar: basis,basis,basis,basis,basis,basis,basis | bruikbaar: true,true,true | gebruik: gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik zonder: true,true');
});

controle('met of zonder basis komt het op hetzelfde uit (BE5): twee toestellen werken en een van beide maakt onderweg een basis; een nieuw toestel dat vanaf die basis start en een nieuw toestel dat zonder basis herstelt hebben, als ze alles gelezen en ingedeeld hebben, dezelfde stukken en hetzelfde beeld als de twee die doorwerkten; eigen werk van voor het herstel komt aan', () => {
  const r = toeval(ZAAD + 47), tel = { sessies: 0, eigenWerk: 0 };
  for (let sessie = 0; sessie < 30; sessie++) {
    const x = tweeOpEenDrive(), ids = []; let n = 0, basis = null;
    x.a.tik(boomHs()); stuurAlles(x.a); x.b.ronde();
    for (let stap = 0; stap < 40; stap++) {
      const v = r() < 0.5 ? x.a : x.b, k = r.tot(10), id = ids.length ? r.uit(ids) : null;
      if (k < 3 || !id) { const nw = (v === x.a ? 'a' : 'b') + String(++n).padStart(3, '0'); ids.push(nw); v.tik([nieuw(nw, Object.assign({ lijst: r.uit(['lsa', 'lsb']) }, r() < 0.3 ? { aard: 'notitie' } : {}))]); }
      else if (k === 3) v.tik([zet(id, 'klaar', r() < 0.7 ? '2026-12-21T09:00' : '')]);
      else if (k === 4) v.tik([zet(r.uit(['lsa', 'lsb']), 'map', r.uit(['mpa', 'mpb']))]);
      else if (k === 5) v.tik([zet(id, 'prio', r.uit(['', 'hoog']))]);
      else if (k === 6) stuurAlles(v);
      else if (k === 7) v.ronde();
      else if (k === 8 && (!basis || r() < 0.3)) { v.ronde(); basis = basisNu(v) || basis; }
    }
    if (!basis) continue;
    const waar = 'ZAAD=' + ZAAD + ' sessie ' + sessie + ': ', met = derde(x, P3), zonder = derde(x, 'ddddddd4'), eigen = r() < 0.5;
    if (eigen) { met.tik([nieuw('m001')]); tel.eigenWerk++; }
    met.herstel(P3, basis); if (met.laatste.reden) return waar + 'de basis is niet bruikbaar: ' + met.laatste.reden;
    zonder.herstel('ddddddd4');
    for (const v of [x.a, x.b, met, zonder]) stuurAlles(v);
    for (let i = 0; i < 3; i++) for (const v of [x.a, x.b, met, zonder]) { leesAlles(v); stuurAlles(v); }
    for (const v of [x.a, x.b, met, zonder]) { leesAlles(v); v.indeel(); if (v.laatste.reden) return waar + 'indelen gaf ' + v.laatste.reden + ' bij ' + v.laatste.bij; }
    const stuk = (v) => JSON.stringify(Array.from(v.w.stukken).sort()), ref = stuk(x.a);
    for (const [naam, v] of [['b', x.b], ['met basis', met], ['zonder basis', zonder]]) {
      if (stuk(v) !== ref) return waar + naam + ' heeft andere stukken dan a';
      if (kaal(v.t) !== kaal(x.a.t)) return waar + naam + ' toont iets anders dan a';
    }
    if (eigen && zicht(x.a.t).indexOf('m001{') === -1) return waar + 'het eigen werk van het toestel met de basis kwam niet aan';
    tel.sessies++;
  }
  if (process.env.METING) console.log('      meting: starten vanaf een basis ' + JSON.stringify(tel));
  return tel.sessies > 20 && tel.eigenWerk > 5 ? true : 'te weinig gevallen: ' + JSON.stringify(tel);
});

/* == De basis in de staat en in de wijzer (BF) == */
const BF_NAMEN = ['basisNr', 'basisBevestigd', 'wijzerB', 'wijzerC', 'basisGezien', 'basisAnderC'];
const basisStaat = (w) => BF_NAMEN.map((n) => (w.staat.has(n) ? w.staat.get(n) : '-')).join('') + (w.staat.get('basisHash') ? 'h' : '');
controle('de basis in de staat en in de wijzer (BF): de eigen wijzer noemt de basis die het toestel kent en waar het voor instaat; maakt het toestel een basis, dan verschuift het anker, staat het ervoor in en gaat de wijzer opnieuw, ook zonder nieuw bestand; een gezette teller onthoudt precies wat er geschreven is; een ander toestel onthoudt het hoogste dat het in een wijzer las; de eigen wijzer teruggelezen geeft wat er staat, en wat niet kan telt als 0; een lager nr of een andere hash bij hetzelfde nr is oud; herstel begint op nul of op het anker van zijn basis; een nieuwe id vergeet wat de oude wijzer zei; een staat met een waarde die niet kan is ongeldig', () => {
  const x = tweeOpEenDrive(), a = x.a, b = x.b, d = x.wa.drive, uit = [], H = (c) => c.repeat(64), geen = () => null;
  const gemaakt = (v, k0) => { const k = Object.assign({ klok: 5000 }, k0), u = beide('een basis gemaakt', () => toestelBasisGemaakt(v.t, k), () => REF.toestelBasisGemaakt(v.r, kopie(k)), () => v.t, () => v.r); v.w.voer(u.schrijf); return (u.reden || 'ja') + (u.schrijf ? '' : '(niets)') + (Object.isFrozen(u) ? '' : ' los'); };
  const wijzer = (p) => JSON.stringify(d.wijzers.get(p).ruw).replace(/"t":\d+/, 't');
  const plan = (v) => { const nu = { klok: v.klok, vers: true }, p = beide('het verstuurplan', () => toestelVerstuurPlan(v.t, nu), () => REF.toestelVerstuurPlan(v.r, kopie(nu)), geen, geen); return p.stap; };
  a.tik(boomHs().concat([nieuw('aca')])); stuurAlles(a); b.ronde();
  uit.push('begin: ' + wijzer(P1) + ' a ' + basisStaat(x.wa) + ' b ' + basisStaat(x.wb));
  a.indeel(); const k1 = basisVan(a, null).kop, h1 = sha(k1);
  uit.push('gemaakt: ' + gemaakt(a, { nr: 1, hash: h1 }) + ' ' + basisStaat(x.wa) + ' ' + (x.wa.staat.get('basisHash') === h1) + ' plan ' + plan(a)); a.stuur();
  uit.push('wijzer: ' + wijzer(P1) + ' ' + basisStaat(x.wa) + ' plan ' + plan(a)); b.ronde();
  uit.push('de ander: ' + basisStaat(x.wb));
  uit.push('nog eens: ' + [gemaakt(a, { nr: 1, hash: h1 }), gemaakt(a, { nr: 1, hash: H('a') }), gemaakt(a, { nr: 3, hash: H('b') }), gemaakt(a, { nr: 2, hash: H('c') })].join() + ' ' + basisStaat(x.wa) + ' ' + (x.wa.staat.get('basisHash') === H('b')));
  uit.push('gebruik: ' + [() => toestelBasisGemaakt(a.t), () => toestelBasisGemaakt(a.t, { nr: 0, hash: h1, klok: 5 }), () => toestelBasisGemaakt(a.t, { nr: 1.5, hash: h1, klok: 5 }), () => toestelBasisGemaakt(a.t, { nr: 1, hash: 'x', klok: 5 }), () => toestelBasisGemaakt(a.t, { nr: 1, klok: 5 }),
    () => { const l = venster(x.wa); l.open(true); return toestelBasisGemaakt(l.t, { nr: 9, hash: h1, klok: 5 }); }].map(foutSoort).join());
  /* De eigen wijzer teruggelezen: wat er staat telt, ook als het lager is; daarna loopt hij achter en gaat hij opnieuw. */
  a.stuur(); const zetWijzer = (ruw) => d.zetTeller(P1, JSON.stringify(ruw), d.wijzers.get(P1).etag);
  zetWijzer({ nr: 1, t: 5, b: 9, c: 8 }); a.ronde(); uit.push('eigen wijzer hoger: ' + basisStaat(x.wa) + ' plan ' + plan(a));
  zetWijzer({ nr: 1, t: 5, b: 'x', c: -1 }); a.ronde(); uit.push('kan niet: ' + basisStaat(x.wa) + ' plan ' + plan(a)); a.stuur(); uit.push('opnieuw gezet: ' + wijzer(P1) + ' ' + basisStaat(x.wa));
  zetWijzer({ nr: 1, t: 5, b: 3 }); a.ronde(); uit.push('c ontbreekt: ' + basisStaat(x.wa) + ' plan ' + plan(a)); a.stuur();
  /* De ander onthoudt het hoogste, ook als een wijzer daarna minder zegt; een wijzer die niet klopt telt niet. */
  b.ronde(); uit.push('de ander hoogste: ' + basisStaat(x.wb)); zetWijzer({ nr: 1, t: 5, b: 1, c: 1 }); b.ronde(); uit.push('daarna lager: ' + basisStaat(x.wb));
  d.zetTeller(P1, JSON.stringify({ nr: 'x', b: 50, c: 50 }), d.wijzers.get(P1).etag); b.ronde(); uit.push('wijzer klopt niet: ' + basisStaat(x.wb)); zetWijzer({ nr: 1, t: 5, b: 3, c: 3 }); a.ronde();
  /* De eigen wijzer met een nr dat niet klopt: alleen de eTag gaat mee, wat hij over de basis zegt niet. */
  d.zetTeller(P1, JSON.stringify({ nr: 'x', b: 50, c: 50 }), d.wijzers.get(P1).etag); a.ronde(); uit.push('eigen wijzer klopt niet: ' + basisStaat(x.wa)); zetWijzer({ nr: 1, t: 5, b: 3, c: 3 }); a.ronde();
  /* Een gezette teller: de tekst moet erbij en zegt b en c. */
  const antw = (tekst) => foutSoort(() => toestelVerstuurd(a.t, { soort: 'teller', uitkomst: 'gezet', nr: 1, etag: 'e', profiel: P1, tekst }));
  uit.push('gezet zonder: ' + [antw(undefined), antw('{'), antw('5'), antw('{"b":1}'), antw('{"c":1}'), antw('{"b":-1,"c":1}'), antw('{"b":1,"c":1.5}'), antw(5)].join());
  /* Een gezette teller die minder zegt dan het toestel dacht: wat er staat telt, en hij gaat daarna opnieuw. */
  { const g = { soort: 'teller', uitkomst: 'gezet', nr: 1, etag: d.wijzers.get(P1).etag, profiel: P1, tekst: '{"b":1,"c":3}' }, u = beide('een antwoord', () => toestelVerstuurd(a.t, g), () => REF.toestelVerstuurd(a.r, kopie(g)), () => a.t, () => a.r);
    x.wa.voer(u.schrijf); uit.push('gezet lager: ' + basisStaat(x.wa) + ' plan ' + plan(a)); a.stuur(); }
  /* Herstel: op nul, of op het anker van de basis. */
  const basis = basisNu(a), c1 = derde(x, P3), c2 = derde(x, 'ddddddd4'); c1.w.staat.set('basisBevestigd', 4); c1.w.staat.set('wijzerC', 4); c1.w.staat.set('basisAnderC', 4); c1.herstel(P3, basis); c2.w.staat.set('basisNr', 4); c2.w.staat.set('basisHash', H('d')); c2.herstel('ddddddd4');
  uit.push('herstel met basis: ' + basisStaat(c1.w) + ' ' + (c1.w.staat.get('basisHash') === basis.hash && basis.kop.nr === c1.w.staat.get('basisNr')) + ' zonder: ' + basisStaat(c2.w) + ' ' + JSON.stringify(c2.w.staat.get('basisHash')) + ' plan ' + plan(c1) + plan(c2));
  /* Een nieuwe id: wat de oude wijzer zei vervalt, het anker blijft. */
  a.metId = true; zetWijzer({ nr: 99, t: 5, b: 3, c: 3 }); a.ronde(); const voor = basisStaat(x.wa); a.stuur(); uit.push('nieuwe id: ' + voor + ' > ' + basisStaat(x.wa) + ' ' + (toestelStaat(a.t).profiel !== P1));
  /* Een staat met een waarde die niet kan. */
  const laad = (naam, waarde) => { const i = x.wb.inhoud(); i.staat[naam] = waarde; return toestelLaad(i, { profiel: P2, venster: 'vz' }).reden || 'goed'; };
  uit.push('staat: ' + [laad('basisNr', -1), laad('basisNr', 1.5), laad('basisHash', 'x'), laad('basisHash', 5), laad('basisBevestigd', 'x'), laad('wijzerB', -1), laad('wijzerC', null), laad('basisGezien', -1), laad('basisAnderC', 0.5), laad('basisHash', ''), laad('basisHash', H('a')), laad('basisNr', 7)].join());
  return gelijk(uit.join(' | ').replace(/"/g, ''), 'begin: {nr:1,t,b:0,c:0} a ------ b ------ | gemaakt: ja 11----h true plan teller | wijzer: {nr:1,t,b:1,c:1} 1111--h plan niets | de ander: ----11 | nog eens: ja(niets),oud(niets),ja,oud(niets) 3311--h true | gebruik: gebruik,gebruik,gebruik,gebruik,gebruik,gebruik | eigen wijzer hoger: 3398--h plan niets | kan niet: 3300--h plan teller | opnieuw gezet: {nr:1,t,b:3,c:3} 3333--h | c ontbreekt: 3330--h plan teller | de ander hoogste: ----33 | daarna lager: ----33 | wijzer klopt niet: ----33 | eigen wijzer klopt niet: 3333--h | gezet zonder: gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik | gezet lager: 3313--h plan teller | herstel met basis: 100000h true zonder: 000000  plan tellerniets | nieuwe id: 3333--h > 3300--h true | staat: staat,staat,staat,staat,staat,staat,staat,staat,staat,goed,goed,goed');
});

/* == De basis van een ander: aannemen, de tussenstop en de uitkomst (BG) == */
const BG_NAMEN = ['basisNr', 'basisBevestigd', 'basisAfgewezen', 'basisAnders'];
const bgStaat = (w) => BG_NAMEN.map((n) => (w.staat.has(n) ? w.staat.get(n) : '-')).join('') + (w.staat.get('basisSnede') ? 'open' : '');
const standVan = (v) => { const u = beide('de stand van de basis', () => toestelBasisStand(v.t), () => REF.toestelBasisStand(v.r), () => null, () => null); return u.stand + u.nr; };
const kopVan = (v, k0) => { const k = k0.mist ? k0 : Object.assign({ tijd: 1000 }, k0), u = beide('een kop van een ander', () => toestelBasisKop(v.t, k), () => REF.toestelBasisKop(v.r, kopie(k)), () => v.t, () => v.r); v.w.voer(u.schrijf); return u; };
const uitkomstVan = (v, k) => { const u = beide('een uitkomst', () => toestelBasisUitkomst(v.t, k), () => REF.toestelBasisUitkomst(v.r, kopie(k)), () => v.t, () => v.r); v.w.voer(u.schrijf); return u; };
/* Wat de schil doet als het toestel op de snede staat: indelen, vergelijken, de uitkomst melden. */
const vergelijkHier = (v, kop) => { v.indeel(); const u = v.laatste.reden ? 'overslaan' : SK.basisVergelijk(kop, snedeVan(v), eigenHash(v.w)).uitkomst; uitkomstVan(v, { nr: kop.nr, uitkomst: u }); return u; };
controle('de basis van een ander (BG): het ophaalplan noemt de kop die een ander in zijn wijzer noemt; een aangenomen kop verschuift het anker en zet een vergelijking open; het plan leest dan niet verder dan de snede, het toestel komt op de plek hier, en na de uitkomst leest het door; gelijk bevestigt, anders wordt onthouden, overslaan doet geen van beide; een kop die niet op het anker volgt wordt afgewezen en niet opnieuw gevraagd; wie al voorbij de snede is krijgt geen open vergelijking; een ronde zonder uitkomst of zonder vordering laat de vergelijking vervallen', () => {
  const x = tweeOpEenDrive(), a = x.a, b = x.b, uit = [], H = (c) => c.repeat(64);
  a.tik(boomHs().concat([nieuw('aca'), nieuw('acb')])); stuurAlles(a); b.ronde();
  /* a werkt door en maakt een basis op bestand 2; daarna komt bestand 3. b loopt achter op bestand 1. */
  a.tik([nieuw('acc')]); stuurAlles(a); a.indeel(); const t1 = basisVan(a, null).kop, k1 = SK.basisKopLees(t1).kop, h1 = sha(t1);
  x.wa.voer(beide('een basis gemaakt', () => toestelBasisGemaakt(a.t, { nr: 1, hash: h1, klok: 5000 }), () => REF.toestelBasisGemaakt(a.r, { nr: 1, hash: h1, klok: 5000 }), () => a.t, () => a.r).schrijf); a.stuur();
  a.tik([zet('aca', 'prio', 'hoog')]); stuurAlles(a);
  const d = x.wa.drive, lijst = () => d.lijst(), planVan = (v, wijzers) => beide('het ophaalplan', () => toestelOphaalPlan(v.t, lijst(), wijzers), () => REF.toestelOphaalPlan(v.r, kopie(lijst()), kopie(wijzers)), () => null, () => null);
  const p1 = planVan(b, []), wz = p1.wijzers.map(d.wijzer), p2 = planVan(b, wz);
  uit.push('plan: kop ' + p1.kop + ' met wijzers kop ' + p2.kop + ' bestanden ' + p2.bestanden.map((e) => e.nr).join() + ' stand ' + standVan(b));
  const u1 = kopVan(b, { kop: k1, hash: h1 }), p3 = planVan(b, wz);
  uit.push('aangenomen: ' + (u1.reden || 'ja') + ' ' + u1.stand + ' ' + Object.isFrozen(u1) + ' ' + bgStaat(x.wb) + ' snede ' + x.wb.staat.get('basisSnede') + ' stand ' + standVan(b) + ' plan kop ' + p3.kop + ' bestanden ' + p3.bestanden.map((e) => e.nr).join());
  const binnen = { wijzers: wz, bestanden: p3.bestanden.map((e) => d.bestand(e.profiel, e.nr)) };
  x.wb.voer(beide('ophalen', () => toestelOpgehaald(b.t, binnen), () => REF.toestelOpgehaald(b.r, kopie(binnen)), () => b.t, () => b.r).schrijf);
  /* Op de snede leest het plan gewoon door, ook als er eerst nog een wijzer te lezen is. */
  a.tik([nieuw('acx')]); stuurAlles(a); const ph = planVan(b, []);
  uit.push('gelezen tot de snede: ' + standVan(b) + ' ' + JSON.stringify(snedeVan(b)) + ' plan wijzers ' + ph.wijzers.length + ' bestanden ' + ph.bestanden.map((e) => e.nr).join() + ' te vroeg ' + uitkomstVan(b, { nr: 2, uitkomst: 'gelijk' }).reden);
  uit.push('vergeleken: ' + vergelijkHier(b, k1) + ' ' + bgStaat(x.wb) + ' stand ' + standVan(b) + ' bevestigd ' + toestelBasisStand(b.t).bevestigd + toestelBasisStand(a.t).bevestigd + ' plan ' + planVan(b, []).bestanden.map((e) => e.nr).join()); b.ronde();
  uit.push('doorgelezen: ' + JSON.stringify(snedeVan(b)) + ' ' + /aca\{[^}]*prio="hoog"/.test(zicht(b.t)) + ' nog eens ' + uitkomstVan(b, { nr: 1, uitkomst: 'gelijk' }).reden + ' dezelfde kop ' + kopVan(b, { kop: k1, hash: h1 }).reden);
  /* Kop 2 volgt niet op het anker: afgewezen en niet opnieuw gevraagd. Een kop met een gat wordt wel aangenomen. */
  const kopMet = (nr, vorig, snede) => ({ f: 1, nr, vorig, snede, stukken: k1.stukken });
  const fout = kopVan(b, { kop: kopMet(2, H('f'), k1.snede), hash: H('2') }); x.wb.staat.set('basisGezien', 2); b.open();
  uit.push('volgt niet: ' + fout.reden + ' ' + bgStaat(x.wb) + ' plan kop ' + planVan(b, []).kop + ' zelfde nr andere hash ' + kopVan(b, { kop: k1, hash: H('9') }).reden + ' ' + bgStaat(x.wb));
  /* Wie al voorbij de snede is: aangenomen, geen open vergelijking. */
  const voorbij = kopVan(b, { kop: kopMet(4, H('e'), k1.snede), hash: H('4') });
  uit.push('met een gat en voorbij: ' + (voorbij.reden || 'ja') + ' ' + voorbij.stand + ' ' + bgStaat(x.wb) + ' stand ' + standVan(b));
  /* De goede opvolger, op precies de huidige snede: hier; anders wordt onthouden; daarna gelijk wist dat weer. */
  const nu = snedeVan(b).map((e) => e.slice()), op = (nr, vorig) => kopVan(b, { kop: kopMet(nr, vorig, nu), hash: H(String(nr)) });
  uit.push('op de snede: ' + op(5, H('4')).stand + ' ' + bgStaat(x.wb) + ' anders ' + (uitkomstVan(b, { nr: 5, uitkomst: 'anders' }).reden || 'ja') + ' ' + bgStaat(x.wb) + ' | ' + op(6, H('5')).stand + ' overslaan ' + (uitkomstVan(b, { nr: 6, uitkomst: 'overslaan' }).reden || 'ja') + ' ' + bgStaat(x.wb)
    + ' | ' + op(7, H('6')).stand + ' gelijk ' + (uitkomstVan(b, { nr: 7, uitkomst: 'gelijk' }).reden || 'ja') + ' ' + bgStaat(x.wb));
  /* Niets loopt vast: op de snede zonder uitkomst vervalt een ronde later; lezen zonder vordering vervalt ook. */
  op(8, H('7')); const s8 = standVan(b); b.ronde(); uit.push('geen uitkomst: ' + s8 + ' > ' + standVan(b) + ' ' + bgStaat(x.wb));
  kopVan(b, { kop: kopMet(9, H('8'), nu.map((e) => (e[0] === P1 ? [P1, e[1] + 5] : e))), hash: H('9') }); const s9 = standVan(b); b.ronde(); uit.push('geen vordering: ' + s9 + ' > ' + standVan(b) + ' ' + bgStaat(x.wb));
  /* Met vordering blijft de vergelijking open tot de snede gehaald is. */
  a.tik([nieuw('acd')]); stuurAlles(a); a.tik([nieuw('ace')]); stuurAlles(a); const ver = nu.map((e) => (e[0] === P1 ? [P1, e[1] + 2] : e));
  kopVan(b, { kop: kopMet(10, H('9'), ver), hash: H('a') }); const s10 = standVan(b); b.ronde(); uit.push('met vordering: ' + s10 + ' > ' + standVan(b) + ' ' + JSON.stringify(snedeVan(b)) + ' ' + bgStaat(x.wb));
  /* Een eigen bestand erbij: voorbij; een uitkomst gelijk telt dan niet, overslaan wel. */
  b.tik([nieuw('bcz', { lijst: 'lsb' })]); stuurAlles(b); uit.push('eigen bestand: ' + standVan(b) + ' gelijk ' + uitkomstVan(b, { nr: 10, uitkomst: 'gelijk' }).reden + ' overslaan ' + (uitkomstVan(b, { nr: 10, uitkomst: 'overslaan' }).reden || 'ja') + ' ' + bgStaat(x.wb)
    + ' een lagere kop ' + kopVan(b, { kop: kopMet(3, H('2'), []), hash: H('3') }).reden + ' ' + bgStaat(x.wb));
  /* Een eigen bestand dat klaarstaat maar nog niet bevestigd is telt niet mee: het toestel staat nog op de snede. Maakt
     het toestel daarna zelf een basis, dan staat er niets meer open. */
  { const nu2 = snedeVan(b).map((e) => e.slice()); b.tik([nieuw('bcy', { lijst: 'lsb' })]); b.stel(); const u = kopVan(b, { kop: kopMet(11, H('a'), nu2), hash: H('b') }), gm = { nr: 12, hash: H('c'), klok: 5000 };
    uit.push('klaarstaand: ' + toestelStaat(b.t).verzegeld + ' ' + u.stand + ' ' + bgStaat(x.wb));
    x.wb.voer(beide('een basis gemaakt', () => toestelBasisGemaakt(b.t, gm), () => REF.toestelBasisGemaakt(b.r, kopie(gm)), () => b.t, () => b.r).schrijf); uit.push('zelf gemaakt: ' + standVan(b) + ' ' + bgStaat(x.wb)); stuurAlles(b); }
  /* Een derde toestel staat niet in de snede: tijdens de tussenstop worden zijn bestanden niet gelezen. Komt het
     toestel dichterbij maar nog niet op de snede, dan blijft de vergelijking open; valt er daarna naar de snede toe
     niets meer te halen, dan geldt het plan zonder tussenstop. */
  { const c = derde(x, P3); c.tik([nieuw('cca')]); stuurAlles(c); c.tik([nieuw('ccb')]); stuurAlles(c); a.tik([nieuw('acf')]); stuurAlles(a);
    x.wb.gelezen.set(P3, { nr: 0, tot: 2, etag: 'oud' }); b.open(); // b weet al dat het derde toestel twee bestanden heeft
    const nu3 = snedeVan(b).map((e) => (e[0] === P1 ? [P1, e[1] + 2] : e.slice())), u = kopVan(b, { kop: kopMet(13, H('c'), nu3), hash: H('d') });
    const q1 = planVan(b, []), wz3 = q1.wijzers.map(d.wijzer), q2 = planVan(b, wz3), binnen3 = { wijzers: wz3, bestanden: q2.bestanden.map((e) => d.bestand(e.profiel, e.nr)) };
    x.wb.voer(beide('ophalen', () => toestelOpgehaald(b.t, binnen3), () => REF.toestelOpgehaald(b.r, kopie(binnen3)), () => b.t, () => b.r).schrijf);
    const q3 = planVan(b, []);
    uit.push('derde toestel: ' + u.stand + ' eerst wijzers ' + q1.wijzers.length + ' bestanden ' + q1.bestanden.length + ' dan ' + q2.bestanden.map((e) => e.profiel.slice(0, 1) + e.nr).join() + ' > ' + standVan(b) + ' ' + bgStaat(x.wb) + ' dan zonder tussenstop ' + q3.bestanden.map((e) => e.profiel.slice(0, 1) + e.nr).join());
    b.ronde(); uit.push('doorgelezen: ' + standVan(b) + ' ' + (zicht(b.t).indexOf('ccb{') !== -1)); b.ronde(); uit.push('opgeruimd: ' + standVan(b) + ' ' + bgStaat(x.wb)); }
  /* Wat een ander eerder noemde blijft het plan aanbieden, tot de kop gelezen is of blijkt te missen. */
  { x.wb.staat.set('basisGezien', 99); b.open(); const voor = planVan(b, []).kop, m = kopVan(b, { nr: 99, mist: true }), lager = kopVan(b, { nr: 50, mist: true });
    uit.push('eerder genoemd: kop ' + voor + ' mist ' + m.reden + ' ' + (m.schrijf ? 'geschreven' : 'niets') + ' ' + bgStaat(x.wb) + ' plan kop ' + planVan(b, []).kop + ' lager mist ' + lager.reden + ' ' + bgStaat(x.wb) + ' ' + foutSoort(() => toestelBasisKop(b.t, { mist: true })) + foutSoort(() => toestelBasisKop(b.t, { nr: 0, mist: true })) + foutSoort(() => toestelBasisKop(b.t, { nr: 5, mist: 1 }))); }
  uit.push('gebruik: ' + [() => toestelBasisKop(b.t), () => toestelBasisKop(b.t, { kop: k1, tijd: 5 }), () => toestelBasisKop(b.t, { kop: k1, hash: 'x', tijd: 5 }), () => toestelBasisKop(b.t, { kop: {}, hash: h1, tijd: 5 }), () => toestelBasisKop(b.t, { kop: Object.assign({}, k1, { x: 1 }), hash: h1, tijd: 5 }),
    () => toestelBasisUitkomst(b.t), () => toestelBasisUitkomst(b.t, { nr: 0, uitkomst: 'gelijk' }), () => toestelBasisUitkomst(b.t, { nr: 1, uitkomst: 'goed' }), () => toestelBasisUitkomst(b.t, { nr: 1.5, uitkomst: 'gelijk' }),
    () => { const l = venster(x.wb, { profiel: P2 }); l.open(true); toestelBasisStand(l.t); return toestelBasisKop(l.t, { kop: k1, hash: h1, tijd: 5 }); }, () => { const l = venster(x.wb, { profiel: P2 }); l.open(true); return toestelBasisUitkomst(l.t, { nr: 1, uitkomst: 'overslaan' }); }].map(foutSoort).join());
  /* Een staat met een waarde die niet kan, en een snede die niet leest. */
  const laad = (naam, waarde) => { const i = x.wb.inhoud(); i.staat[naam] = waarde; const u = toestelLaad(i, { profiel: P2, venster: 'vz', lezen: true }); return u.reden || toestelBasisStand(u.toestel).stand; };
  uit.push('staat: ' + [laad('basisSnede', 5), laad('basisAfgewezen', -1), laad('basisAnders', 'x'), laad('basisSnede', '{'), laad('basisSnede', '[["x",1]]'), laad('basisSnede', JSON.stringify(snedeVan(b))), laad('basisSnede', '')].join());
  return gelijk(uit.join(' | ').replace(/"/g, ''), 'plan: kop 0 met wijzers kop 1 bestanden 2,3 stand geen0 | aangenomen: ja lezen true 1---open snede [[aaaaaaa1,2]] stand lezen1 plan kop 0 bestanden 2 | gelezen tot de snede: hier1 [[aaaaaaa1,2]] plan wijzers 1 bestanden 3 te vroeg oud | vergeleken: gelijk 11-- stand geen1 bevestigd 11 plan 3 | doorgelezen: [[aaaaaaa1,4]] true nog eens oud dezelfde kop oud | volgt niet: keten 112- plan kop 0 zelfde nr andere hash keten 112- | met een gat en voorbij: ja voorbij 412- stand geen4 | op de snede: hier 512-open anders ja 5125 | hier overslaan ja 6125 | hier gelijk ja 7720 | geen uitkomst: hier8 > geen8 8720 | geen vordering: lezen9 > geen9 9720 | met vordering: lezen10 > hier10 [[aaaaaaa1,6]] 10720open | eigen bestand: voorbij10 gelijk plek overslaan ja 10720 een lagere kop oud 10720 | klaarstaand: true hier 11720open | zelf gemaakt: geen12 121220 | derde toestel: lezen eerst wijzers 2 bestanden 0 dan a7 > lezen13 131220open dan zonder tussenstop c1,c2 | doorgelezen: voorbij13 true | opgeruimd: geen13 131220 | eerder genoemd: kop 99 mist mist geschreven 1312990 plan kop 0 lager mist mist 1312990 gebruikgebruikgebruik | gebruik: gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik | staat: staat,staat,staat,geen,geen,hier,geen');
});

controle('de tussenstop brengt een toestel op de snede (BG10): het ene toestel maakt een basis en werkt door; het andere, dat achterliep, ziet de kop in het plan, neemt hem aan, leest tot de snede en vergelijkt daar gelijk; dat lukt precies dan als het zelf niet al verder was dan de snede; daarna leest het door en loopt er niets vast', () => {
  const r = toeval(ZAAD + 53), tel = { gelijk: 0, overslaan: 0, anders: 0, sessies: 0 };
  for (let sessie = 0; sessie < 60; sessie++) {
    const x = tweeOpEenDrive(), ids = [], d = x.wa.drive, waar = 'ZAAD=' + ZAAD + ' sessie ' + sessie + ': '; let n = 0;
    x.a.tik(boomHs()); stuurAlles(x.a); x.b.ronde();
    const werk = (v, keer) => { for (let i = 0; i < keer; i++) { const k = r.tot(6), id = ids.length ? r.uit(ids) : null;
      if (k < 2 || !id) { const nw = (v === x.a ? 'a' : 'b') + String(++n).padStart(3, '0'); ids.push(nw); v.tik([nieuw(nw, Object.assign({ lijst: r.uit(['lsa', 'lsb']) }, r() < 0.3 ? { aard: 'notitie' } : {}))]); }
      else if (k === 2) v.tik([zet(id, 'klaar', r() < 0.7 ? '2026-12-21T09:00' : '')]);
      else if (k === 3) v.tik([zet(r.uit(['lsa', 'lsb']), 'map', r.uit(['mpa', 'mpb']))]);
      else if (k === 4) v.tik([zet(id, 'prio', r.uit(['', 'hoog']))]);
      else stuurAlles(v); } };
    werk(x.a, 4 + r.tot(8)); werk(x.b, r.tot(6)); if (r() < 0.7) stuurAlles(x.b);
    /* a leest alles, maakt de basis en zegt het in zijn wijzer; daarna werkt a door. */
    stuurAlles(x.a); leesAlles(x.a); x.a.indeel(); const bs = basisVan(x.a, null); if (bs.reden) continue;
    const kop = SK.basisKopLees(bs.kop).kop, hash = sha(bs.kop), gm = { nr: 1, hash, klok: 5000 };
    x.wa.voer(beide('een basis gemaakt', () => toestelBasisGemaakt(x.a.t, gm), () => REF.toestelBasisGemaakt(x.a.r, kopie(gm)), () => x.a.t, () => x.a.r).schrijf); x.a.stuur();
    werk(x.a, r.tot(8)); stuurAlles(x.a);
    /* b: soms intussen een eigen bestand (dan is het voorbij), anders alleen lezen. */
    if (r() < 0.25) { x.b.tik([nieuw('bx' + sessie, { lijst: 'lsb' })]); stuurAlles(x.b); }
    /* b kan zelf al verder zijn dan a van b las (de wijzer van b liep achter op zijn laatste bestand): dan is het voorbij. */
    const eigenNr = new Map(snedeVan(x.b)).get(P2) || 0, verder = eigenNr > (new Map(kop.snede).get(P2) || 0);
    let klaar = '';
    for (let ronde = 0; ronde < 8 && !klaar; ronde++) {
      const lijst = d.lijst(), plan = (wz) => beide('het ophaalplan', () => toestelOphaalPlan(x.b.t, lijst, wz), () => REF.toestelOphaalPlan(x.b.r, kopie(lijst), kopie(wz)), () => null, () => null);
      const p1 = plan([]), wz = p1.wijzers.map(d.wijzer); let p2 = plan(wz);
      if (p2.kop) { if (p2.kop !== 1) return waar + 'het plan vraagt kop ' + p2.kop; const u = kopVan(x.b, { kop, hash }); if (u.reden) return waar + 'de kop werd niet aangenomen: ' + u.reden; if (u.stand === 'voorbij') klaar = 'overslaan'; p2 = plan(wz); }
      if (!klaar && toestelBasisStand(x.b.t).stand === 'hier') klaar = vergelijkHier(x.b, kop);
      const binnen = { wijzers: wz, bestanden: p2.bestanden.map((e) => d.bestand(e.profiel, e.nr)) };
      x.wb.voer(beide('ophalen', () => toestelOpgehaald(x.b.t, binnen), () => REF.toestelOpgehaald(x.b.r, kopie(binnen)), () => x.b.t, () => x.b.r).schrijf);
      if (!klaar && toestelBasisStand(x.b.t).stand === 'hier') klaar = vergelijkHier(x.b, kop);
    }
    if (!klaar) return waar + 'na acht rondes geen uitkomst; stand ' + standVan(x.b) + ' kop ' + JSON.stringify(kop.snede) + ' b ' + JSON.stringify(snedeVan(x.b)) + ' ' + JSON.stringify(toestelStaat(x.b.t)) + ' gelezen ' + JSON.stringify(Array.from(x.wb.gelezen));
    if (klaar === 'anders') return waar + 'op de snede, maar anders';
    if (verder !== (klaar === 'overslaan')) return waar + (verder ? 'b was verder, maar ' : 'b was niet verder, maar ') + klaar;
    tel[klaar]++; tel.sessies++;
    /* Daarna leest b door tot het bij is, en staat er niets meer open. */
    leesAlles(x.b); leesAlles(x.a);
    if (standVan(x.b).indexOf('geen') !== 0) return waar + 'er staat nog een vergelijking open: ' + standVan(x.b);
    if (toestelOphaalPlan(x.b.t, d.lijst(), []).bestanden.length) return waar + 'b is niet bij na doorlezen';
    if (klaar === 'gelijk' && x.wb.staat.get('basisBevestigd') !== 1) return waar + 'gelijk, maar niet bevestigd';
  }
  if (process.env.METING) console.log('      meting: de tussenstop ' + JSON.stringify(tel));
  return tel.gelijk > 25 && tel.overslaan > 3 ? true : 'te weinig gevallen: ' + JSON.stringify(tel);
});

/* == Wanneer een basis: het toestel houdt de klok bij (BK) == */
const BK_NAMEN = ['basisTijd', 'basisSom', 'basisPoging', 'basisMis', 'basisAndersKeer', 'basisControleKeer'];
const bkStaat = (w) => BK_NAMEN.map((n) => (w.staat.has(n) ? w.staat.get(n) : '-')).join('/');
controle('wanneer een basis (BK): een toestel dat bij is en niets te doen heeft vindt een basis nodig als er sinds de laatste iets bij kwam en de laatste basis en de eigen laatste poging oud genoeg zijn (een dag, op een telefoon drie), of als er meer dan 300 bestanden bij kwamen en de laatste poging een dag oud is; zonder basis meteen; een poging telt ook als hij mislukt, behalve als er nog werk wachtte; het toestel onthoudt sinds wanneer het mislukt en hoe vaak achter elkaar de controle iets vond of een basis anders was', () => {
  const x = tweeOpEenDrive(), a = x.a, b = x.b, uit = [], H = (c) => c.repeat(64), DAG = 86400000, K0 = 1000000000;
  const nodig = (v, klok, telefoon) => { const k = { klok, telefoon: telefoon === true }, u = beide('is een basis nodig', () => toestelBasisNodig(v.t, k), () => REF.toestelBasisNodig(v.r, kopie(k)), () => null, () => null); return (u.nodig ? 'ja' : 'nee') + u.erbij + (Object.isFrozen(u) ? '' : 'LOS'); };
  const poging = (v, klok, uitkomst, reden) => { const k = { klok, uitkomst, reden: reden || '' }, u = beide('een poging', () => toestelBasisPoging(v.t, k), () => REF.toestelBasisPoging(v.r, kopie(k)), () => v.t, () => v.r); v.w.voer(u.schrijf); return u.schrijf ? bkStaat(v.w) : 'niets'; };
  const gemaaktOp = (v, nr, klok) => { const k = { nr, hash: H(String(nr % 10)), klok }, u = beide('een basis gemaakt', () => toestelBasisGemaakt(v.t, k), () => REF.toestelBasisGemaakt(v.r, kopie(k)), () => v.t, () => v.r); v.w.voer(u.schrijf); return bkStaat(v.w); };
  uit.push('leeg: ' + nodig(a, K0)); a.tik(boomHs().concat([nieuw('aca')]));
  uit.push('werk wacht: ' + nodig(a, K0)); a.stel(); uit.push('klaarstaand: ' + nodig(a, K0)); stuurAlles(a);
  uit.push('zonder basis: ' + nodig(a, K0) + ' ' + nodig(a, K0, true) + ' ' + nodig(a, 0) + ' ' + bkStaat(x.wa));
  { const l = venster(x.wa); l.open(true); uit.push('alleen lezen: ' + toestelBasisNodig(l.t, { klok: K0, telefoon: false }).nodig); }
  /* Een basis gemaakt op K0: daarna is er niets bij; komt er iets bij, dan na een dag (telefoon: drie). */
  uit.push('gemaakt: ' + gemaaktOp(a, 1, K0) + ' ' + nodig(a, K0 + 9 * DAG)); a.tik([nieuw('acb')]); stuurAlles(a);
  uit.push('erbij: ' + [nodig(a, K0 + DAG - 1), nodig(a, K0 + DAG), nodig(a, K0 + DAG, true), nodig(a, K0 + 3 * DAG - 1, true), nodig(a, K0 + 3 * DAG, true), nodig(a, K0 - 5)].join());
  a.tik([nieuw('acw')]); const w1 = nodig(a, K0 + 9 * DAG); a.stel(); uit.push('erbij, maar werk wacht: ' + w1 + ' klaarstaand ' + nodig(a, K0 + 9 * DAG)); stuurAlles(a);
  /* Een poging die mislukt telt: een dag later opnieuw; het toestel onthoudt sinds wanneer het mislukt. */
  const K1 = K0 + DAG, K2 = K1 + DAG;
  uit.push('mislukt: ' + poging(a, K1, 'mislukt') + ' ' + [nodig(a, K1 + DAG - 1), nodig(a, K2)].join() + ' | nog eens: ' + poging(a, K2, 'niet', 'achter') + ' | bezig: ' + poging(a, K2 + 5, 'niet', 'bezig')
    + ' | controle: ' + poging(a, K2 + 10, 'niet', 'controle') + ' ' + poging(a, K2 + 20, 'mislukt', 'controle') + ' | verloren: ' + poging(a, K2 + 30, 'verloren') + ' | weer mis: ' + poging(a, K2 + 40, 'niet', 'controle') + ' | gemaakt: ' + gemaaktOp(a, 2, K2 + 50));
  /* Veel erbij: ook de telefoon wacht dan maar een dag na de laatste poging, niet drie na de basis. */
  const K3 = K2 + 50; x.wa.gelezen.set(P3, { nr: 300, tot: 300, etag: 'e' }); a.open();
  uit.push('300 erbij: ' + nodig(a, K3 + DAG, true)); x.wa.gelezen.set(P3, { nr: 301, tot: 301, etag: 'e' }); a.open();
  uit.push('301 erbij: ' + [nodig(a, K3 + DAG - 1, true), nodig(a, K3 + DAG, true), nodig(a, K3 + DAG - 1)].join());
  /* Niet bij (een wijzer belooft meer), of een vergelijking open: geen basis. De klok van OneDrive telt (de correctie). */
  x.wa.gelezen.set(P3, { nr: 301, tot: 302, etag: 'e' }); a.open(); uit.push('niet bij: ' + nodig(a, K3 + 9 * DAG)); x.wa.gelezen.set(P3, { nr: 301, tot: 301, etag: 'e' });
  x.wa.staat.set('correctie', 1000); a.open(); uit.push('correctie: ' + [nodig(a, K3 + DAG - 1001), nodig(a, K3 + DAG - 1000)].join() + ' poging ' + poging(a, K3 + DAG, 'mislukt') + ' gemaakt ' + gemaaktOp(a, 3, K3 + 2 * DAG)); x.wa.staat.set('correctie', 0); a.open();
  /* De klok liep terug (de onthouden tijden liggen in de toekomst): dat houdt een basis niet tegen. Een klok die met de correctie onder nul komt, wordt 0. */
  a.tik([nieuw('acv')]); stuurAlles(a); uit.push('klok terug: ' + [nodig(a, 5000), nodig(a, x.wa.staat.get('basisTijd') - 2000), nodig(a, x.wa.staat.get('basisTijd') - 86400000), nodig(a, x.wa.staat.get('basisTijd') + 5)].join()); x.wa.staat.set('correctie', -9000); a.open(); uit.push('onder nul: ' + poging(a, 5000, 'mislukt')); x.wa.staat.set('correctie', 0); a.open();
  /* Een kop van een ander: zijn tijd en het aantal bestanden in zijn snede; wat mislukte is voorbij. Anders telt op, gelijk begint opnieuw, overslaan telt niet. */
  stuurAlles(a); b.ronde(); const nuB = snedeVan(b).map((e) => e.slice()), som = nuB.reduce((s, e) => s + e[1], 0), kopMet = (nr, vorig) => ({ f: 1, nr, vorig, snede: nuB, stukken: [['boom', H('a'), 5]] });
  x.wb.staat.set('basisMis', 55); b.open(); const u1 = kopVan(b, { kop: kopMet(1, ''), hash: H('1'), tijd: 777 });
  uit.push('kop van een ander: ' + u1.stand + ' ' + bkStaat(x.wb) + ' som ' + (x.wb.staat.get('basisSom') === som) + ' open ' + nodig(b, K3 + 99 * DAG));
  const keer = (nr, uitkomst) => { kopVan(b, { kop: kopMet(nr, H(String(nr - 1))), hash: H(String(nr)), tijd: 777 + nr }); uitkomstVan(b, { nr, uitkomst }); return x.wb.staat.get('basisAndersKeer'); };
  uit.push('anders: ' + [uitkomstVan(b, { nr: 1, uitkomst: 'anders' }).reden + x.wb.staat.get('basisAndersKeer'), keer(2, 'overslaan'), keer(3, 'anders'), keer(4, 'overslaan'), keer(5, 'gelijk'), keer(6, 'anders')].join());
  /* De basis van een ander is vers, de eigen laatste poging lang geleden: toch wachten tot de basis een dag oud is. */
  b.tik([nieuw('bcw', { lijst: 'lsb' })]); stuurAlles(b); const tijdB = x.wb.staat.get('basisTijd'); uit.push('verse basis van een ander: ' + [nodig(b, tijdB + DAG - 1), nodig(b, tijdB + DAG)].join() + ' ' + bkStaat(x.wb));
  /* Herstel: met een basis haar tijd en haar som, zonder alles op nul. */
  a.indeel(); const basis = basisNu(a), c1 = derde(x, 'eeeeeee5'), c2 = derde(x, 'fffffff6'); for (const c of [c1, c2]) for (const n of BK_NAMEN) c.w.staat.set(n, 9);
  c1.herstel('eeeeeee5', Object.assign({}, basis, { tijd: 4242 })); c2.herstel('fffffff6');
  uit.push('herstel met basis: ' + bkStaat(c1.w) + ' som ' + (c1.w.staat.get('basisSom') === basis.kop.snede.reduce((s, e) => s + e[1], 0)) + ' zonder: ' + bkStaat(c2.w));
  uit.push('gebruik: ' + [() => toestelBasisNodig(a.t), () => toestelBasisNodig(a.t, { klok: -1, telefoon: false }), () => toestelBasisNodig(a.t, { klok: 1.5, telefoon: false }), () => toestelBasisNodig(a.t, { klok: 5 }), () => toestelBasisNodig(a.t, { klok: 5, telefoon: 1 }),
    () => toestelBasisPoging(a.t), () => toestelBasisPoging(a.t, { klok: 5, uitkomst: 'baas', reden: '' }), () => toestelBasisPoging(a.t, { klok: 5, uitkomst: 'niet' }), () => toestelBasisPoging(a.t, { klok: -1, uitkomst: 'niet', reden: '' }),
    () => { const l = venster(x.wa); l.open(true); return toestelBasisPoging(l.t, { klok: 5, uitkomst: 'niet', reden: '' }); }, () => toestelBasisGemaakt(a.t, { nr: 9, hash: H('9') }), () => toestelBasisGemaakt(a.t, { nr: 9, hash: H('9'), klok: -1 }),
    () => toestelBasisKop(b.t, { kop: kopMet(9, H('8')), hash: H('9') }), () => toestelBasisKop(b.t, { kop: kopMet(9, H('8')), hash: H('9'), tijd: 1.5 })].map(foutSoort).join());
  const laad = (naam, waarde) => { const i = x.wb.inhoud(); i.staat[naam] = waarde; return toestelLaad(i, { profiel: P2, venster: 'vz' }).reden || 'goed'; };
  uit.push('staat: ' + BK_NAMEN.map((n) => laad(n, -1) + laad(n, 'x')).join() + ' ' + laad('basisTijd', 5));
  return gelijk(uit.join(' | ').replace(/"/g, ''), 'leeg: nee0 | werk wacht: nee0 | klaarstaand: nee0 | zonder basis: ja1 ja1 ja1 -/-/-/-/-/- | alleen lezen: false | gemaakt: 1000000000/1/1000000000/-/-/- nee0 | erbij: nee1,ja1,nee1,nee1,ja1,nee1 | erbij, maar werk wacht: nee1 klaarstaand nee1 | mislukt: 1000000000/1/1086400000/1086400000/-/- nee2,ja2 | nog eens: 1000000000/1/1172800000/1086400000/-/- | bezig: niets | controle: 1000000000/1/1172800010/1086400000/-/1 1000000000/1/1172800020/1086400000/-/2 | verloren: 1000000000/1/1172800030/0/-/0 | weer mis: 1000000000/1/1172800040/1172800040/-/1 | gemaakt: 1172800050/3/1172800050/0/-/0 | 300 erbij: nee300 | 301 erbij: nee301,ja301,nee301 | niet bij: nee301 | correctie: nee301,ja301 poging 1172800050/3/1259201050/1259201050/-/0 gemaakt 1345601050/304/1345601050/0/-/0 | klok terug: ja1,nee1,ja1,nee1 | onder nul: 1345601050/304/0/0/-/0 | kop van een ander: hier 777/4/-/0/-/- som true open nee0 | anders: 1,1,2,2,0,1 | verse basis van een ander: nee1,ja1 783/4/-/0/1/- | herstel met basis: 4242/305/0/0/0/0 som true zonder: 0/0/0/0/0/0 | gebruik: gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik | staat: staatstaat,staatstaat,staatstaat,staatstaat,staatstaat,staatstaat goed');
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
    soort(() => toestelTik(l.t, { handelingen: [nieuw('abd')], klok: KT })), soort(() => toestelSamenstel(l.t, KT)), soort(() => toestelBevestigd(l.t)), soort(() => toestelOpgehaald(l.t, { wijzers: [], bestanden: [] }))].join(' '), ' laag:zzz false 1 1 1 true true gebruik gebruik gebruik gebruik');
});

/* == Kapotte inhoud == */
controle('de staat klopt niet (AR3): elke afwijking geeft geen toestel, de reden `staat` en geen opdracht', () => {
  const goedeStaat = { beurt: 3, venster: 'va', profiel: P1, laatsteEigen: 10, correctie: 0, gezien: 5, volgend: 1, bestandNr: 0 }, met = (x) => Object.assign({}, goedeStaat, x), zonder = (n) => { const s = met({}); delete s[n]; return s; };
  const gevallen = [met({}), met({ beurt: -1 }), met({ beurt: 1.5 }), met({ beurt: '3' }), met({ profiel: 'X' }), met({ laatsteEigen: -1 }), met({ laatsteEigen: 4102444800001 }), met({ gezien: 1.5 }), met({ gezien: 4102444800001 }),
    met({ correctie: 0.5 }), met({ correctie: -5000 }), met({ volgend: 0 }), met({ bestandNr: -1 }), met({ extra: 1 }), met({ wijzerNr: -1 }), met({ wijzerNr: 1.5 }), met({ gestopt: 'x' }), met({ gestopt: -1 }), met({ wijzerEtag: 5 }), met({ gestoptReden: 5 }), met({ gestopt: 1, gestoptReden: 'teller' }), met({ wijzerNr: 3, wijzerEtag: 'e', gestopt: 0 }), zonder('gezien'), zonder('beurt'), met({ venster: 5 }), zonder('venster'), met({ beurt: 2 ** 53 }), met({ volgend: 2 ** 53 }), met({ bestandNr: 2 ** 53 }), met({ correctie: 2 ** 53 }), met({ venster: '' }), [], 'tekst', 5, met({ laatsteEigen: 4102444800000, gezien: 4102444800000 })];
  return gelijk(gevallen.map((staat) => { const u = toestelLaad({ staat, stukken: [], laag: [], wachtrij: [], verzegeld: null, apart: [] }, { profiel: P1, venster: 'vb' }); return (u.toestel ? 'laadt' : u.reden) + (u.schrijf ? '' : '-') + u.apart.length; }).join(' '), 'laadt0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 laadt0 staat-0 staat-0 laadt0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 laadt0 laadt0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 staat-0 laadt0 staat-0 staat-0 staat-0 laadt0');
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

/* == Ophalen (AR8, AR12) == */
const uur = (n) => KT + n * 3600000;
const ander = (id, h) => [Object.assign(nieuw(id), { h })];
controle('ophalen in aaneengesloten volgorde (AR8, AR12): een toestel dat bij 0 staat haalt 1 tot en met het nr van de wijzer; ontbreekt bestand 3, dan worden 1 en 2 toegepast en geteld, 3 gemeld als `ontbreekt` en 4 niet toegepast; de volgende ronde leest de wijzer niet opnieuw (zelfde eTag) en vraagt alleen 3 weer (het profiel zit vast); na opnieuw laden vraagt het 3 en 4; is 3 er dan, dan gaan 3 en 4 erin; een ronde zonder nieuws vraagt niets en schrijft niets; na opnieuw laden gaat het verder waar het was', () => {
  const w = winkel(), v = venster(w), d = w.drive, log = []; v.open();
  for (let n = 1; n <= 4; n++) d.publiceer(P2, ander('p2' + n, uur(n)));
  const derde = d.logs.get(P2)[2]; d.logs.get(P2)[2] = null;
  const ok1 = v.ronde(); log.push(JSON.stringify(v.plan), opdrachtTekst(v.laatste.schrijf), JSON.stringify(v.laatste.gemeld), JSON.stringify(w.gelezen.get(P2)), ok1);
  v.ronde(); log.push(JSON.stringify(v.plan), String(v.laatste.schrijf), JSON.stringify(v.laatste.gemeld));
  d.logs.get(P2)[2] = derde; const l = venster(w); l.open(); l.ronde(); log.push(JSON.stringify(l.plan), opdrachtTekst(l.laatste.schrijf), JSON.stringify(l.laatste.gemeld), JSON.stringify(w.gelezen.get(P2)));
  l.ronde(); log.push(JSON.stringify(l.plan), String(l.laatste.schrijf), zicht(l.t).match(/\bp2\d\{/g).join(''));
  return gelijk(log.join(' // '), '{"wijzers":[],"bestanden":[{"profiel":"bbbbbbb2","nr":1},{"profiel":"bbbbbbb2","nr":2},{"profiel":"bbbbbbb2","nr":3},{"profiel":"bbbbbbb2","nr":4}],"kop":0,"achter":4,"start":false} // 1 zet staat.gezien,laag.p21,laag.p22,gelezen.bbbbbbb2 weg  // [{"profiel":"bbbbbbb2","nr":3,"reden":"ontbreekt"}] // {"nr":2,"tot":4,"etag":"e4"} // true // {"wijzers":[],"bestanden":[{"profiel":"bbbbbbb2","nr":3}],"kop":0,"achter":2,"start":false} // null // [{"profiel":"bbbbbbb2","nr":3,"reden":"ontbreekt"}] // {"wijzers":[],"bestanden":[{"profiel":"bbbbbbb2","nr":3},{"profiel":"bbbbbbb2","nr":4}],"kop":0,"achter":2,"start":false} // 2 zet staat.gezien,laag.p23,laag.p24,gelezen.bbbbbbb2 weg  // [] // {"nr":4,"tot":4,"etag":"e4"} // {"wijzers":[],"bestanden":[],"kop":0,"achter":0,"start":false} // null // p21{p22{p23{p24{');
});
controle('een bestand dat niet toegepast kan worden (AR8): elke reden stopt dat profiel bij dat nr, meldt het, en telt het niet; de redenen in de vaste volgorde als er meer dan één geldt; het andere profiel gaat gewoon door; een bestand met een vervallen veld of niet-oplopende hlc wordt wel toegepast; zonder maakmoment (geen eindig getal) is de reden klok (besluit 20); de klokregel kijkt naar elke handeling; alleen precies true telt als een hash die klopt', () => {
  const goed = (nr, x) => Object.assign({ f: 1, rv: 1, p: P2, nr, hs: ander('gg' + nr, uur(nr)) }, x), b = (bestand, x) => Object.assign({ profiel: P2, nr: 1, bestand, hashKlopt: true, gemaakt: KT + 9e9 }, x);
  const gevallen = [['goed', b(goed(1))], ['ontbreekt', b(null)], ['hash', b(goed(1), { hashKlopt: false })], ['hash als er geen staat', b(goed(1), { hashKlopt: undefined })], ['vorm', b({ f: 1, rv: 1, p: P2, nr: 1, hs: 'x' })], ['vorm: geen object', b('tekst')],
    ['bijwerken: formaat', b(goed(1, { f: 2 }))], ['bijwerken: regelversie', b(goed(1, { rv: 2 }))], ['bijwerken: actie', b(goed(1, { hs: [{ a: 'toekomst', h: 5 }] }))], ['profiel', b(goed(1, { p: P3 }))], ['nr', b(goed(1, { nr: 2 }))], ['nr ontbreekt', b((() => { const g = goed(1); delete g.nr; return g; })())],
    ['klok', b(goed(1), { gemaakt: uur(1) - 86400001 })], ['klok net goed', b(goed(1), { gemaakt: uur(1) - 86400000 })], ['klok: geen maakmoment', b(goed(1), { gemaakt: null })], ['klok: maakmoment als tekst', b(goed(1), { gemaakt: String(uur(1)) })], ['klok: maakmoment geen getal', b(goed(1), { gemaakt: NaN })], ['klok: oneindig', b(goed(1), { gemaakt: Infinity })],
    ['klok middenin', b(goed(1, { hs: [Object.assign(nieuw('gga'), { h: uur(1) }), Object.assign(nieuw('ggb'), { h: uur(60) }), Object.assign(nieuw('ggc'), { h: uur(2) })] }), { gemaakt: uur(2) })], ['hash: 1 is niet waar', b(goed(1), { hashKlopt: 1 })], ['hash voor vorm', b({ f: 1 }, { hashKlopt: false })], ['vorm voor profiel', b({ f: 1, rv: 1, p: 'X', nr: 1, hs: [] })], ['bijwerken voor profiel', b(goed(1, { f: 2, p: P3 }))],
    ['profiel voor nr', b(goed(1, { p: P3, nr: 7 }))], ['nr voor klok', b(goed(1, { nr: 7 }), { gemaakt: 5 })], ['vervallen veld', b(goed(1, { hs: [Object.assign(nieuw('ggv', { kleur: 'geen kleur' }), { h: uur(1) })] }))],
    ['niet oplopend', b(goed(1, { hs: [Object.assign(nieuw('gga'), { h: uur(2) }), Object.assign(nieuw('ggb'), { h: uur(1) })] }))]];
  return gelijk(gevallen.map(([naam, geval]) => { const w = winkel(), v = venster(w); v.open();
    const u = toestelOpgehaald(v.t, { wijzers: [], bestanden: [geval, { profiel: P3, nr: 1, bestand: { f: 1, rv: 1, p: P3, nr: 1, hs: ander('qq1', uur(9)) }, hashKlopt: true, gemaakt: KT + 9e9 }] }); w.voer(u.schrijf);
    return naam + '=' + (u.gemeld.map((g) => g.profiel === P2 && g.nr + g.reden).join() || 'toegepast') + ':' + (w.gelezen.has(P2) ? w.gelezen.get(P2).nr + '/' + w.gelezen.get(P2).tot : 0) + (w.gelezen.get(P3).nr === 1 && zicht(v.t).indexOf('qq1{') !== -1 ? '' : ' P3 MIST'); }).join(' | '), 'goed=toegepast:1/1 | ontbreekt=1ontbreekt:0 | hash=1hash:0 | hash als er geen staat=1hash:0 | vorm=1vorm:0 | vorm: geen object=1vorm:0 | bijwerken: formaat=1bijwerken:0 | bijwerken: regelversie=1bijwerken:0 | bijwerken: actie=1bijwerken:0 | profiel=1profiel:0 | nr=1nr:0 | nr ontbreekt=1nr:0 | klok=1klok:0 | klok net goed=toegepast:1/1 | klok: geen maakmoment=1klok:0 | klok: maakmoment als tekst=1klok:0 | klok: maakmoment geen getal=1klok:0 | klok: oneindig=1klok:0 | klok middenin=1klok:0 | hash: 1 is niet waar=1hash:0 | hash voor vorm=1hash:0 | vorm voor profiel=1vorm:0 | bijwerken voor profiel=1bijwerken:0 | profiel voor nr=1profiel:0 | nr voor klok=1nr:0 | vervallen veld=toegepast:1/1 | niet oplopend=toegepast:1/1');
});
controle('de wijzers (AR8, AR12): een wijzer die niet klopt wordt gemeld en de volgende ronde opnieuw gelezen; een wijzer met een lager nr dan gelezen zet niets terug; een ongeldige naam en een tweede keer hetzelfde profiel in de lijst tellen niet; de eigen wijzer wordt gelezen zolang zijn eTag anders is dan het toestel hem kent, zonder bestanden; een lager nr in de bestanden wordt overgeslagen; een nr dat geen geheel getal is telt niet; een wijzer die niets verandert schrijft niets; een wijzer met een nr onder nul, een nr dat geen geheel getal is of een eTag die geen tekst is klopt niet; van twee wijzers van hetzelfde profiel geldt de laatste, van twee bestanden met hetzelfde nr de eerste; wat gemeld wordt staat op profiel', () => {
  const w = winkel(), v = venster(w), d = w.drive; v.open();
  for (let n = 1; n <= 3; n++) d.publiceer(P2, ander('p2' + n, uur(n)));
  v.ronde(); const lijst = [{ naam: P2 + '.json', etag: 'nieuw' }, { naam: P2 + '.json', etag: 'dubbel' }, { naam: P1 + '.json', etag: 'eigen' }, { naam: 'X.json', etag: 'x' }, { naam: P3 + '.txt', etag: 'x' }, { naam: P3 + '.json', etag: 'drie' }, { naam: 5 }, null, { naam: 'ddddddd4.json' }];
  const p1 = toestelOphaalPlan(v.t, lijst, []), kapot = [{ profiel: P2, etag: 'nieuw', ruw: { nr: 1 } }, { profiel: P3, etag: 'drie', ruw: { nr: '4' } }, { profiel: P1, etag: 'eigen', ruw: { nr: 0 } }, { profiel: 'X', etag: 'x', ruw: { nr: 9 } }, null];
  const p2 = toestelOphaalPlan(v.t, lijst, kapot), u = toestelOpgehaald(v.t, { wijzers: kapot, bestanden: [{ profiel: P2, nr: 2, bestand: { f: 9 }, hashKlopt: true, gemaakt: KT + 9e9 }, { profiel: P2, nr: 1.5, bestand: null }, { profiel: 'X', nr: 1, bestand: null }, null] }); w.voer(u.schrijf);
  const zelfde = toestelOpgehaald(v.t, { wijzers: [{ profiel: P2, etag: 'nieuw', ruw: { nr: 2 } }], bestanden: [{ profiel: P2, nr: 99.5, bestand: null }] });
  const meer = toestelOpgehaald(v.t, { wijzers: [{ profiel: P3, etag: 'a', ruw: { nr: -1 } }, { profiel: 'ddddddd4', etag: 'b', ruw: { nr: 1.5 } }, { profiel: 'eeeeeee5', etag: 5, ruw: { nr: 1 } }, { profiel: 'fffffff6', etag: 'een', ruw: { nr: 1 } }, { profiel: 'fffffff6', etag: 'twee', ruw: { nr: 7 } }],
    bestanden: [{ profiel: P2, nr: 4, bestand: { f: 1, rv: 1, p: P2, nr: 4, hs: ander('p24', uur(4)) }, hashKlopt: true, gemaakt: KT + 9e9 }, { profiel: P2, nr: 4, bestand: null }, { profiel: P2, nr: 5, bestand: { f: 1 }, hashKlopt: false }] }); w.voer(meer.schrijf);
  const dubbel = toestelOphaalPlan(v.t, [{ naam: 'ggggggg7.json', etag: 'x' }], [{ profiel: 'ggggggg7', etag: 'x', ruw: { nr: 1 } }, { profiel: 'ggggggg7', etag: 'x', ruw: { nr: 2 } }]);
  const p3 = toestelOphaalPlan(v.t, lijst, []), andereEtag = toestelOphaalPlan(v.t, lijst, [{ profiel: P3, etag: 'oud', ruw: { nr: 2 } }]);
  return gelijk([JSON.stringify(p1), JSON.stringify(p2), opdrachtTekst(u.schrijf), JSON.stringify(u.gemeld), JSON.stringify(w.gelezen.get(P2)), w.gelezen.has(P3), JSON.stringify(p3), JSON.stringify(andereEtag), [p1, p1.wijzers, p1.bestanden, u, u.gemeld].every(Object.isFrozen),
    String(zelfde.schrijf) + JSON.stringify(zelfde.gemeld), opdrachtTekst(meer.schrijf), JSON.stringify(meer.gemeld), JSON.stringify([w.gelezen.get(P2), w.gelezen.get('fffffff6')]), dubbel.bestanden.length].join(' // '), '{"wijzers":["aaaaaaa1","bbbbbbb2","ccccccc3"],"bestanden":[],"kop":0,"achter":0,"start":false} // {"wijzers":[],"bestanden":[],"kop":0,"achter":0,"start":false} // 1 zet staat.wijzerEtag,gelezen.bbbbbbb2 weg  // [{"profiel":"ccccccc3","nr":0,"reden":"wijzer"}] // {"nr":4,"tot":4,"etag":"nieuw"} // false // {"wijzers":["ccccccc3"],"bestanden":[],"kop":0,"achter":0,"start":false} // {"wijzers":["ccccccc3"],"bestanden":[{"profiel":"ccccccc3","nr":1},{"profiel":"ccccccc3","nr":2}],"kop":0,"achter":2,"start":false} // true // null[] // 1 zet staat.gezien,laag.p24,gelezen.bbbbbbb2,gelezen.fffffff6 weg  // [{"profiel":"bbbbbbb2","nr":5,"reden":"hash"},{"profiel":"ccccccc3","nr":0,"reden":"wijzer"},{"profiel":"ddddddd4","nr":0,"reden":"wijzer"},{"profiel":"eeeeeee5","nr":0,"reden":"wijzer"}] // [{"nr":4,"tot":4,"etag":"nieuw"},{"nr":0,"tot":7,"etag":"twee"}] // 2');
});
controle('veel bestanden (AR12): een ronde vraagt er hooguit 200, verdeeld in de volgorde van de profielen; de volgende ronde gaat verder; na drie rondes is alles gelezen', () => {
  const w = winkel(), v = venster(w), d = w.drive, log = []; v.open();
  for (let n = 1; n <= 150; n++) d.publiceer(P2, ander('b' + String(n).padStart(3, '0'), uur(1) + n));
  for (let n = 1; n <= 260; n++) d.publiceer(P3, ander('c' + String(n).padStart(3, '0'), uur(2) + n));
  for (let r = 0; r < 4; r++) { v.ronde(); const p = v.plan.bestanden; log.push(p.length + ':' + p.filter((b) => b.profiel === P2).length + ':' + (p.length ? p[0].profiel.slice(0, 1) + p[0].nr + '-' + p[p.length - 1].profiel.slice(0, 1) + p[p.length - 1].nr : '') + ':' + (w.gelezen.get(P2) || {}).nr + ':' + (w.gelezen.get(P3) || {}).nr); }
  return gelijk(log.join(' | '), '200:150:b1-c50:150:50 | 200:0:c51-c250:150:250 | 10:0:c251-c260:150:260 | 0:0::150:260');
});
controle('gelezen op het toestel (AR3): een paar dat niet klopt (een ongeldig of het eigen profiel, een nr of tot dat geen geheel getal is, tot lager dan nr, geen eTag, een eigenschap te veel) wordt weggehaald en telt als afwezig, zonder dat er iets apart gaat; opnieuw lezen vanaf 1 geeft hetzelfde beeld', () => {
  const w = winkel(), v = venster(w), d = w.drive; v.open(); for (let n = 1; n <= 2; n++) d.publiceer(P2, ander('p2' + n, uur(n))); v.ronde(); const voor = zicht(v.t), g = w.gelezen.get(P2);
  const gevallen = [['goed', P2, g], ['ongeldig profiel', 'X', g], ['eigen profiel', P1, g], ['nr breuk', P2, Object.assign({}, g, { nr: 1.5 })], ['nr onder nul', P2, Object.assign({}, g, { nr: -1 })], ['tot lager', P2, Object.assign({}, g, { tot: g.nr - 1 })], ['tot breuk', P2, Object.assign({}, g, { tot: 2.5 })],
    ['geen etag', P2, { nr: g.nr, tot: g.tot }], ['etag getal', P2, Object.assign({}, g, { etag: 5 })], ['nr te groot', P2, { nr: 2 ** 53, tot: 2 ** 53, etag: 'e' }], ['tot te groot', P2, Object.assign({}, g, { tot: 2 ** 53 })], ['te veel', P2, Object.assign({ x: 1 }, g)], ['geen object', P2, 'x'], ['rij', P2, [1, 2, 'e']]];
  return gelijk(gevallen.map(([naam, sleutel, waarde]) => { w.gelezen.clear(); w.gelezen.set(sleutel, kopie(waarde)); const u = toestelLaad(w.inhoud(), { lezen: true }), nw = toestelLaad(w.inhoud(), VB);
    const plan = toestelOphaalPlan(nw.toestel, d.lijst(), []); return naam + '=' + plan.wijzers.length + ':' + plan.bestanden.length + ':' + opdrachtTekst(nw.schrijf).replace(/^\d+ neemt over zet staat.beurt,staat.venster/, '') + ':' + u.apart.length + ':' + (zicht(u.toestel) === voor); }).join(' | '), 'goed=0:0: weg :0:true | ongeldig profiel=1:0: weg gelezen.X:0:true | eigen profiel=1:0: weg gelezen.aaaaaaa1:0:true | nr breuk=1:0: weg gelezen.bbbbbbb2:0:true | nr onder nul=1:0: weg gelezen.bbbbbbb2:0:true | tot lager=1:0: weg gelezen.bbbbbbb2:0:true | tot breuk=1:0: weg gelezen.bbbbbbb2:0:true | geen etag=1:0: weg gelezen.bbbbbbb2:0:true | etag getal=1:0: weg gelezen.bbbbbbb2:0:true | nr te groot=1:0: weg gelezen.bbbbbbb2:0:true | tot te groot=1:0: weg gelezen.bbbbbbb2:0:true | te veel=1:0: weg gelezen.bbbbbbb2:0:true | geen object=1:0: weg gelezen.bbbbbbb2:0:true | rij=1:0: weg gelezen.bbbbbbb2:0:true');
});
controle('ophalen met een nagebootste OneDrive (AR10 bij AR8): drie andere profielen schrijven door elkaar; bestanden zijn er soms nog niet, zijn een ronde kapot, of komen later; schrijfopdrachten vallen uit en het toestel wordt opnieuw geladen; na elke ronde is elk toegepast bestand precies één keer geteld en is er geen nr overgeslagen; als alles er uiteindelijk is, toont het toestel hetzelfde als een toestel dat alles in één keer las', () => {
  const r = toeval(ZAAD + 3), tel = { rondes: 0, uitval: 0, ontbreekt: 0, kapot: 0, bestanden: 0, herladen: 0 }, anderen = [P2, P3, 'ddddddd4'];
  for (let sessie = 0; sessie < 40; sessie++) {
    const w = winkel(), d = w.drive, echt = w.voer, weg = new Map(); let v = venster(w), id = 0; v.open(); v.tik([nieuw('abc')]);
    for (let stap = 0; stap < 60; stap++) {
      const k = r.tot(10), p = r.uit(anderen);
      if (k < 4) { const hs = [Object.assign(nieuw('z' + String(++id).padStart(4, '0')), { h: KT + stap * 1000 + r.tot(900) })]; if (r() < 0.4) hs.push(Object.assign(zet('abc', r.uit(['prio', 'fav']), r.uit(['', 'hoog', '1']).replace(/^(hoog|1)$/, (x) => x)), { h: KT + stap * 1000 + 950 }));
        const schoon = hs.filter((h) => h.a !== 'zet' || (h.v === 'prio' ? ['', 'hoog'] : ['', '1']).indexOf(h.w) !== -1); const nr = d.publiceer(p, schoon); tel.bestanden++;
        if (r() < 0.2) { tel.ontbreekt++; weg.set(p + '/' + nr, d.logs.get(p)[nr - 1]); d.logs.get(p)[nr - 1] = null; } else if (r() < 0.15) { tel.kapot++; d.kapot.add(p + '/' + nr); } continue; }
      if (k === 4 && weg.size) { const sleutel = r.uit(Array.from(weg.keys())), [wp, wnr] = sleutel.split('/'); d.logs.get(wp)[wnr - 1] = weg.get(sleutel); weg.delete(sleutel); continue; }
      if (k === 5 && d.kapot.size) { d.kapot.delete(r.uit(Array.from(d.kapot))); continue; }
      if (k === 6) { v.tik([zet('abc', 'kleur', r.uit(['', 'groen']))]); continue; }
      const voor = zicht(v.t), valtUit = r() < 0.2; w.voer = valtUit ? (o) => o === null : echt; const ok = v.ronde(); w.voer = echt; tel.rondes++;
      if (valtUit && !ok) { tel.uitval++; v = venster(w); if (!v.open()) return 'overnemen geweigerd'; if (zicht(v.t) !== voor) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': na uitval is het beeld anders dan voor de ronde'; }
      else if (r() < 0.2) { tel.herladen++; const l = venster(w); l.open(true); if (zicht(l.t) !== zicht(v.t)) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': opnieuw laden toont iets anders'; }
      for (const q of anderen) { const g = w.gelezen.get(q), rij = d.logs.get(q) || []; if (!g) continue;
        for (let n = 1; n <= g.nr; n++) if (!rij[n - 1] || d.kapot.has(q + '/' + n)) { /* later weer stukgemaakt kan niet: alleen nieuwe bestanden worden weggehaald of kapot */ return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': ' + q + ' is geteld tot ' + g.nr + ' maar ' + n + ' was niet te lezen'; }
        const ids = rij.slice(0, g.nr).map((b) => b.hs[0].id), beeld = zicht(v.t); for (const x of ids) if (beeld.indexOf(x + '{') === -1) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': ' + x + ' is geteld maar staat niet in het beeld';
        const verder = rij.slice(g.nr).filter(Boolean).map((b) => b.hs[0].id); for (const x of verder) if (beeld.indexOf(x + '{') !== -1) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + stap + ': ' + x + ' staat in het beeld maar is niet geteld'; }
    }
    for (const [sleutel, b] of weg) { const [wp, wnr] = sleutel.split('/'); d.logs.get(wp)[wnr - 1] = b; } d.kapot.clear();
    for (let n = 0; n < 6; n++) v.ronde();
    const vers = winkel(); vers.drive = d; const nw = venster(vers); nw.open(); for (let n = 0; n < 6; n++) nw.ronde();
    const zonderEigen = (z) => z.split('\n').filter((x) => !x.startsWith('abc')).join('\n');
    if (zonderEigen(zicht(v.t)) !== zonderEigen(zicht(nw.t))) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ': aan het eind toont het toestel iets anders dan een toestel dat alles in één keer las';
    for (const q of anderen) if ((w.gelezen.get(q) || { nr: 0 }).nr !== (d.logs.get(q) || []).length) return 'ZAAD=' + ZAAD + ' sessie ' + sessie + ': ' + q + ' is aan het eind niet helemaal gelezen';
  }
  if (process.env.METING) console.log('      meting: ophalen ' + JSON.stringify(tel));
  return tel.rondes > 400 && tel.uitval > 60 && tel.ontbreekt > 80 && tel.kapot > 40 && tel.herladen > 50 ? true : 'te weinig gevallen: ' + JSON.stringify(tel);
});

controle('een profiel dat vastzit (AR12; gevonden door de referentie): kan het volgende bestand van een profiel niet toegepast worden, dan vraagt het plan voor dat profiel de volgende ronde alleen dat ene bestand, zodat een ander profiel binnen de grens van 200 aan de beurt komt; lukt het bestand daarna, dan gaat het profiel weer gewoon verder; na opnieuw laden is het vergeten', () => {
  const w = winkel(), v = venster(w), d = w.drive, log = []; v.open();
  for (let n = 1; n <= 300; n++) d.publiceer(P2, ander('b' + String(n).padStart(3, '0'), uur(1) + n));
  d.publiceer(P3, ander('ccc', uur(5))); d.kapot.add(P2 + '/1');
  const tel = () => { const p = v.plan.bestanden; return p.filter((b) => b.profiel === P2).length + '+' + p.filter((b) => b.profiel === P3).length + ':' + JSON.stringify(v.laatste.gemeld.map((g) => g.nr + g.reden)) + ':' + (w.gelezen.get(P2) || { nr: 0 }).nr + '/' + (w.gelezen.get(P3) || { nr: 0 }).nr; };
  v.ronde(); log.push(tel()); v.ronde(); log.push(tel()); v.ronde(); log.push(tel());
  const l = venster(w); l.open(); l.ronde(); log.push(l.plan.bestanden.length);
  d.kapot.clear(); v.open(); v.ronde(); log.push(tel()); v.ronde(); log.push(tel()); v.ronde(); log.push(tel()); v.ronde(); log.push(tel());
  return gelijk(log.join(' | '), '200+0:["1hash"]:0/0 | 1+1:["1hash"]:0/1 | 1+0:["1hash"]:0/1 | 200 | 200+0:[]:200/1 | 100+0:[]:300/1 | 0+0:[]:300/1 | 0+0:[]:300/1');
});

controle('de laatste wijzer telt (AR8, AR12; besluit 20): een wijzer die te hoog was geeft `ontbreekt`, en na een verbeterde wijzer houdt dat op; tot zakt met de wijzer mee maar nooit onder gelezen, en gaat mee als de bestanden verder komen; het plan neemt de wijzer die het krijgt (ook als die lager is dan tot), tenzij die niet klopt (een eTag die geen tekst is, een nr dat geërfd is); meer wijzers van een profiel gaan in volgorde (een kapotte na een goede wordt gemeld, de goede blijft); een profiel dat vastzit vraagt niets boven het doel en komt pas los als gelezen vooruitgaat', () => {
  const w = winkel(), l = toestelLaad(w.inhoud(), { profiel: P1, venster: 'vb' }), t = l.toestel, log = []; w.voer(l.schrijf);
  const f = (nr) => ({ profiel: P2, nr, bestand: { f: 1, rv: 1, p: P2, nr, hs: ander('wz' + nr, uur(nr)) }, hashKlopt: true, gemaakt: uur(nr) }), wz = (etag, nr) => ({ profiel: P2, etag, ruw: { nr } });
  const doe = (wijzers, bestanden) => { const u = toestelOpgehaald(t, { wijzers, bestanden }); w.voer(u.schrijf); const g = w.gelezen.get(P2); log.push(u.gemeld.map((m) => m.nr + m.reden).join() + '>' + g.nr + '/' + g.tot + g.etag); };
  const plan = (etag, wijzers) => { const p = toestelOphaalPlan(t, [{ naam: P2 + '.json', etag }], wijzers); log.push(p.wijzers.length + ':' + p.bestanden.map((b) => b.nr).join()); };
  plan('a', [wz('a', 5)]); doe([wz('a', 5)], [f(1), f(2), { profiel: P2, nr: 3, bestand: null }]); plan('a', []);
  plan('b', [wz('b', 2)]); doe([wz('b', 2)], []); plan('b', []);
  doe([wz('c', 1)], []); plan('d', [wz('d', 1)]); doe([wz('d', 4)], []); plan('d', []); doe([], [f(3)]); plan('d', []);
  plan('e', [wz('e', 3)]); plan('e', [{ profiel: P2, etag: 5, ruw: { nr: 9 } }]); plan('e', [{ profiel: P2, etag: 'e', ruw: Object.create({ nr: 9 }) }]);
  doe([wz('f', 6), { profiel: P2, etag: 'g', ruw: 'x' }], []); doe([wz('h', 9), wz('i', 5)], []); doe([wz('j', 3)], [f(4)]);
  doe([wz('k', 9)], [f(6)]); doe([], [f(2)]); plan('k', []); doe([], [f(5)]); plan('k', []);
  return gelijk(log.join(' | '), '0:1,2,3,4,5 | 3ontbreekt>2/5a | 0:3 | 0: | >2/2b | 0: | >2/2c | 0: | >2/4d | 0:3 | >3/4d | 0:4 | 0: | 1:4 | 0:4 | 0wijzer>3/6f | >3/5i | >4/4j | 5ontbreekt>4/9k | >4/9k | 0:5 | >5/9k | 0:6,7,8,9');
});
controle('het plan (AR12): de wijzers en de bestanden staan op profiel, niet in de volgorde van de lijst; een naam zonder `.json` telt niet; het plan mag ook op een toestel dat de baas niet is; `gezien` telt alleen handelingen van bestanden die zijn toegepast', () => {
  const w = winkel(), l = toestelLaad(w.inhoud(), { profiel: P1, venster: 'vb' }), t = l.toestel; w.voer(l.schrijf);
  const lijst = [{ naam: P3 + '.json', etag: 'x' }, { naam: 'hhhhhhh8', etag: 'z' }, { naam: P2 + '.json', etag: 'y' }], wijzers = [{ profiel: P3, etag: 'x', ruw: { nr: 2 } }, { profiel: P2, etag: 'y', ruw: { nr: 1 } }];
  const p1 = toestelOphaalPlan(t, lijst, []), p2 = toestelOphaalPlan(t, lijst, wijzers), lezer = toestelLaad(w.inhoud(), { lezen: true }).toestel, p3 = toestelOphaalPlan(lezer, lijst, wijzers);
  const laat = { profiel: P2, nr: 1, bestand: { f: 1, rv: 1, p: P2, nr: 1, hs: ander('gz1', uur(900)) }, hashKlopt: true, gemaakt: uur(1) }, goed = { profiel: P3, nr: 1, bestand: { f: 1, rv: 1, p: P3, nr: 1, hs: ander('gz2', uur(3)) }, hashKlopt: true, gemaakt: uur(3) };
  const u = toestelOpgehaald(t, { wijzers, bestanden: [laat, goed] }); w.voer(u.schrijf);
  return gelijk([JSON.stringify(p1), JSON.stringify(p2), JSON.stringify(p3) === JSON.stringify(p2), u.gemeld.map((m) => m.nr + m.reden).join(), w.staat.get('gezien') - uur(3)].join(' // '), '{"wijzers":["bbbbbbb2","ccccccc3"],"bestanden":[],"kop":0,"achter":0,"start":false} // {"wijzers":[],"bestanden":[{"profiel":"bbbbbbb2","nr":1},{"profiel":"ccccccc3","nr":1},{"profiel":"ccccccc3","nr":2}],"kop":0,"achter":3,"start":false} // true // 1klok // 0');
});

controle('versturen, een gewone ronde (AR13, AR14): met een verse meting is het plan samenstellen, het bestand, de teller en dan niets; het bestand draagt zijn eigen nr en de teller noemt het bevestigde nr; zonder verse meting gaat eerst de teller (voor de tijd van OneDrive); de meting zet de correctie; het plan verandert zelf niets', () => {
  const w = winkel(), v = venster(w), log = [], stap = (lot) => { const voor = w.tekst(), ok = v.stuur(lot), p = v.stap; log.push(p.stap + (p.nr === undefined ? '' : p.nr) + (p.tekst && p.stap === 'teller' ? p.tekst : '') + (p.teller || '') + (p.tijdOneDrive ? '@' + (p.tijdOneDrive - KT) : '') + '>' + (p.stap === 'samenstel' ? 'stel' : opdrachtTekst(v.opdracht === undefined ? null : v.opdracht)) + (ok ? '' : ' GEWEIGERD')); v.opdracht = undefined; return voor; };
  v.open(); v.scheef = 7000; stap(); v.tik([nieuw('abc')]); const voor = w.tekst(); toestelVerstuurPlan(v.t, { klok: KT, vers: true }); const zelfde = w.tekst() === voor;
  stap({ vers: false }); stap(); stap(); const tekst = v.stap.tekst, bevroren = Object.isFrozen(v.stap); stap(); stap(); v.tik([zet('abc', 'prio', 'hoog')]); stap(); stap(); stap(); stap();
  return gelijk([log.join(' | '), zelfde, bevroren, JSON.stringify(Object.keys(JSON.parse(tekst))), JSON.parse(tekst).nr, w.staat.get('correctie'), w.staat.get('wijzerNr'), typeof w.staat.get('wijzerEtag'), Array.from(w.drive.teksten.keys()).join(), JSON.stringify(w.drive.wijzers.get(P1).ruw)].join(' // '), 'niets>niets | teller0{"nr":0,"t":1767312003000,"b":0,"c":0}>1 zet staat.correctie,staat.wijzerEtag weg  | samenstel@-3000>stel | bestand1{"nr":1,"t":1767312005000,"b":0,"c":0}>1 zet laag.abc weg verzegeld.bestand | teller1{"nr":1,"t":1767312006000,"b":0,"c":0}>1 zet staat.wijzerNr,staat.wijzerEtag weg  | niets>niets | samenstel@2000>stel | bestand2{"nr":2,"t":1767312010000,"b":0,"c":0}>1 zet laag.abc weg verzegeld.bestand | teller2{"nr":2,"t":1767312011000,"b":0,"c":0}>1 zet staat.wijzerNr,staat.wijzerEtag weg  | niets>niets // true // true // ["f","rv","p","nr","hs"] // 1 // -7000 // 2 // string // aaaaaaa1/1,aaaaaaa1/2 // {"nr":2,"t":1767312011000,"b":0,"c":0}');
});
controle('versturen, de antwoorden (AR14): mislukt verandert niets en het plan noemt daarna dezelfde tekst; een zoekgeraakt antwoord wordt bij de volgende poging `gelijk` en bevestigt; `anders` zet gestopt, ook na opnieuw laden, en dan gaat er niets meer; een laat of dubbel antwoord verandert niets; een teller die mislukt wordt weer genoemd; `gelijk` meet niet; verkeerd gebruik geeft een fout en verandert niets', () => {
  const w = winkel(), v = venster(w), log = []; v.open(); v.tik([nieuw('abc')]); v.stuur();
  v.stuur({ bestand: 'weg' }); const t1 = v.stap.tekst; log.push(String(v.opdracht)); v.stuur({ bestand: 'zoek' }); log.push(String(v.opdracht) + (v.stap.tekst === t1)); v.stuur(); log.push(v.antwoord.uitkomst + ':' + opdrachtTekst(v.opdracht) + ':' + (v.stap.tekst === t1));
  const dubbel = toestelVerstuurd(v.t, { soort: 'bestand', nr: 1, uitkomst: 'gemaakt', tijdOneDrive: KT + 5, klok: KT }), ander = toestelVerstuurd(v.t, { soort: 'bestand', nr: 7, uitkomst: 'anders' }); log.push(String(dubbel.schrijf) + String(ander.schrijf) + Object.isFrozen(dubbel));
  v.stuur({ teller: 'weg' }); log.push(v.stap.stap + String(v.opdracht)); v.stuur({ teller: 'zoek' }); log.push(v.stap.stap + String(v.opdracht)); v.stuur(); log.push(v.stap.stap + opdrachtTekst(v.opdracht)); v.stuur(); log.push(v.stap.stap);
  const voor = w.tekst(), fouten = [() => toestelVerstuurd(v.t, null), () => toestelVerstuurd(v.t, { soort: 'x', uitkomst: 'gezet' }), () => toestelVerstuurd(v.t, { soort: 'x', uitkomst: 'mislukt' }), () => toestelVerstuurd(v.t, { uitkomst: 'mislukt' }), () => toestelVerstuurd(v.t, { soort: 'bestand', nr: 1, uitkomst: 'gezet' }), () => toestelVerstuurd(v.t, { soort: 'bestand', nr: '1', uitkomst: 'gemaakt' }), () => toestelVerstuurd(v.t, { soort: 'teller', uitkomst: 'gemaakt' }),
    () => toestelVerstuurd(v.t, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 2, etag: 'e' }), () => toestelVerstuurd(v.t, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: -1, etag: 'e' }), () => toestelVerstuurd(v.t, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 1, etag: 5 }), () => toestelVerstuurd(v.t, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 0.5, etag: 'e' }),
    () => toestelVerstuurPlan(v.t, null), () => toestelVerstuurPlan(v.t, { klok: -1, vers: true }), () => toestelVerstuurPlan(v.t, { klok: 1.5 }), () => toestelVerstuurPlan({}, { klok: 1 })].map((f) => { try { f(); return 'geen fout'; } catch (e) { return e.soort; } }).join();
  const lezer = toestelLaad(w.inhoud(), { lezen: true }).toestel, alsLezer = [() => toestelVerstuurPlan(lezer, { klok: KT }), () => toestelVerstuurd(lezer, { soort: 'teller', uitkomst: 'mislukt' })].map((f) => { try { f(); return 'mag'; } catch (e) { return e.soort; } }).join(), stil = voor === w.tekst();
  const terug = toestelVerstuurd(v.t, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 1, etag: 'ee', tijdOneDrive: 'x', klok: KT }); w.voer(terug.schrijf); log.push(opdrachtTekst(terug.schrijf));
  v.tik([zet('abc', 'prio', 'hoog')]); const r = toestelVerstuurPlan(v.t, { klok: KT + 9, vers: true }); const s = toestelSamenstel(v.t, r.tijdOneDrive); w.voer(s.schrijf);
  w.drive.maak(P1, 2, '{"iets":"anders"}'); const gelijkMeet = toestelVerstuurd(v.t, { soort: 'bestand', nr: 2, uitkomst: 'mislukt', tijdOneDrive: KT + 99, klok: KT }).schrijf;
  const a = toestelVerstuurd(v.t, { soort: 'bestand', nr: 2, uitkomst: 'anders', tijdOneDrive: KT + 99, klok: KT }); w.voer(a.schrijf); log.push(opdrachtTekst(a.schrijf) + ':' + toestelStaat(v.t).gestopt + ':' + JSON.stringify(toestelVerstuurPlan(v.t, { klok: KT, vers: true })));
  const nw = toestelLaad(w.inhoud(), { profiel: P1, venster: 'vz' }); w.voer(nw.schrijf); log.push(toestelStaat(nw.toestel).gestopt + ':' + toestelVerstuurPlan(nw.toestel, { klok: KT, vers: true }).stap + ':' + toestelStaat(nw.toestel).verzegeld);
  return gelijk([log.join(' | '), stil || 'veranderd', fouten, alsLezer, String(gelijkMeet)].join(' // '), 'null | nulltrue | gelijk:1 zet laag.abc weg verzegeld.bestand:true | nullnulltrue | tellernull | tellernull | teller1 zet staat.wijzerNr,staat.wijzerEtag weg  | niets | 1 zet staat.wijzerEtag weg  | 1 zet staat.gestopt,staat.gestoptReden weg :true:{"stap":"nieuweId","reden":"ander","nr":2,"oud":"aaaaaaa1","vanaf":2} | true:nieuweId:true // true // gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik // gebruik,gebruik // null');
});
controle('versturen, de volgorde van het plan (AR13) en `gelijk` zonder meting: een bestand dat klaarstaat gaat voor alles behalve gestopt, ook als er iets apart staat; een teller die achterloopt gaat voor nieuw werk; staat er iets apart en geen bestand klaar, dan is het plan herstel (AR17); wachtSinds is 0 als er niets wacht, de klok van de eerste regel plus de correctie zolang het wacht, en de eerste hlc van het bestand dat klaarstaat', () => {
  const w = winkel(), v = venster(w), log = [], plan = (t) => { const p = toestelVerstuurPlan(t, { klok: KT + 5000, vers: true }); return p.stap + (p.reden || '') + (p.nr === undefined ? '' : p.nr); }, sinds = () => { const x = toestelStaat(v.t).wachtSinds; return x ? x - KT : 0; };
  v.open(); v.scheef = -3000; log.push(plan(v.t) + sinds()); v.tik([nieuw('abc')]); log.push(plan(v.t) + ':' + sinds()); v.stuur({ vers: false }); log.push('gemeten:' + w.staat.get('correctie') + ':' + sinds()); v.tik([nieuw('abd')]);
  v.stuur(); log.push(v.stap.stap + ':' + (sinds() === JSON.parse(w.verzegeld.get('bestand').tekst).hs[0].h - KT)); v.tik([nieuw('abe')]); v.stuur({ bestand: 'zoek' }); v.stuur(); log.push(v.antwoord.uitkomst + ':' + ('tijdOneDrive' in v.antwoord) + ':' + sinds() + ':' + plan(v.t)); const tussen = venster(w); tussen.open(true); log.push('herladen:' + (toestelStaat(tussen.t).wachtSinds - KT));
  w.laag.set('abc', 'kapot'); const k = toestelLaad(w.inhoud(), { profiel: P1, venster: 'vk' }); w.voer(k.schrijf); log.push(plan(k.toestel) + ':' + toestelStaat(k.toestel).apart);
  const g = toestelVerstuurd(k.toestel, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 1, etag: 'e' }); w.voer(g.schrijf); log.push(plan(k.toestel));
  const w2 = winkel(), v2 = venster(w2); v2.open(); v2.tik([nieuw('abc')]); v2.stuur(); v2.tik([nieuw('abd')]); w2.laag.set('zzz', 'kapot'); const k2 = toestelLaad(w2.inhoud(), { profiel: P1, venster: 'vk' }); w2.voer(k2.schrijf); log.push(plan(k2.toestel) + ':' + toestelStaat(k2.toestel).apart);
  return gelijk(log.join(' | '), 'niets0 | samenstel:1000 | gemeten:3000:4000 | samenstel:true | gelijk:false:8000:teller1 | herladen:8000 | herstel:1 | herstel | bestand1:1');
});
controle('de staat kan groeien en het verzegelde bestand draagt zijn nr (AR1, AR3, AR6): een toestel van voor het versturen (zonder wijzerNr, wijzerEtag en gestopt) laadt en begint op 0, leeg en niet gestopt; een naam die deze versie niet kent blijft staan en stoort niet; een verzegeld bestand waarvan het nr in de tekst niet klopt of ontbreekt, of dat niet het nr van de staat heeft, gaat apart', () => {
  const w = winkel(), v = venster(w); v.open(); v.tik([nieuw('abc')]); v.stuur(); const heeft = ['wijzerNr', 'wijzerEtag', 'gestopt'].map((n) => w.staat.has(n)).join(); w.staat.set('vanLater', { x: 1 });
  const l = toestelLaad(w.inhoud(), { profiel: P1, venster: 'vl' }); w.voer(l.schrijf); const p = toestelVerstuurPlan(l.toestel, { klok: KT, vers: true });
  const u = toestelVerstuurd(l.toestel, { soort: 'bestand', nr: 1, uitkomst: 'gemaakt' }); w.voer(u.schrijf); const tl = toestelVerstuurd(l.toestel, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 1, etag: 'e9' }); w.voer(tl.schrijf);
  const fout = (maak) => { const x = winkel(), y = venster(x); y.open(); y.tik([nieuw('abc')]); y.stuur(); const b = kopie(x.verzegeld.get('bestand')), ruw = JSON.parse(b.tekst); maak(ruw, b); x.verzegeld.set('bestand', Object.assign({}, b, { tekst: JSON.stringify(ruw) })); const z = toestelLaad(x.inhoud(), { profiel: P1, venster: 'vf' }); return z.apart.map((a) => a[0]).join() + ':' + toestelStaat(z.toestel).verzegeld; };
  return gelijk([heeft, l.reden + ':' + p.stap + p.nr, JSON.stringify(w.staat.get('vanLater')), opdrachtTekst(tl.schrijf), w.staat.get('wijzerNr') + w.staat.get('wijzerEtag'), fout((r) => { r.nr = 2; }), fout((r) => { delete r.nr; }), fout((r, b) => { r.nr = 5; b.nr = 5; }), fout(() => {})].join(' // '), 'false,false,false // :bestand1 // {"x":1} // 2 zet staat.wijzerNr,staat.wijzerEtag weg  // 1e9 // verzegeld:1:false // verzegeld:1:false // verzegeld:1:false // :true');
});
controle('de meting en wachtSinds (AR9, AR14): `gemaakt` en `gezet` meten, `gelijk` en `anders` niet; een tijd of klok die geen veilig geheel getal vanaf 0 is of boven de hoogste hlc ligt telt niet (het antwoord zelf wel); een nieuwe correctie verschuift de sleutels van wat wacht; een antwoord voor een ander nr dan het bestand dat klaarstaat verandert niets; alleen precies `vers: true` geeft samenstellen; wachtSinds is de eerste regel die wacht, ook na opnieuw laden, en 0 als alles verstuurd is', () => {
  const w = winkel(), l = toestelLaad(w.inhoud(), { profiel: P1, venster: 'vm' }), t = l.toestel, log = []; w.voer(l.schrijf);
  const doe = (a) => { const u = toestelVerstuurd(t, a); w.voer(u.schrijf); log.push(opdrachtTekst(u.schrijf) + '=' + w.staat.get('correctie')); }, sinds = (x) => { const s = toestelStaat(x || t).wachtSinds; return s ? s - KT : 0; };
  const tik = (id, klok) => w.voer(toestelTik(t, { handelingen: [nieuw(id)], klok }).schrijf), stel = () => w.voer(toestelSamenstel(t, KT + 60000).schrijf);
  tik('abc', KT + 1000); tik('abd', KT + 5000); const herladen = toestelLaad(w.inhoud(), { lezen: true }).toestel; log.push(sinds() + ':' + sinds(herladen));
  log.push([1, 'ja', undefined, true].map((vers) => toestelVerstuurPlan(t, { klok: KT, vers }).stap).join());
  doe({ soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 0, etag: 'a', tijdOneDrive: KT + 9000, klok: KT + 2000 }); log.push(sinds());
  for (const m of [{ tijdOneDrive: 4102444800001, klok: KT }, { tijdOneDrive: KT, klok: 4102444800001 }, { tijdOneDrive: -1, klok: KT }, { tijdOneDrive: KT, klok: 1.5 }, { tijdOneDrive: KT }, { klok: KT }]) doe(Object.assign({ soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 0, etag: 'b' }, m));
  stel(); log.push(sinds() === JSON.parse(w.verzegeld.get('bestand').tekst).hs[0].h - KT);
  doe({ soort: 'bestand', nr: 2, uitkomst: 'gemaakt', tijdOneDrive: KT, klok: KT }); doe({ soort: 'bestand', nr: 0, uitkomst: 'gelijk' });
  doe({ soort: 'bestand', nr: 1, uitkomst: 'gelijk', tijdOneDrive: KT, klok: KT }); log.push(sinds() + ':' + toestelVerstuurPlan(t, { klok: KT, vers: true }).stap);
  tik('abe', KT + 8000); stel(); doe({ soort: 'bestand', nr: 2, uitkomst: 'gemaakt', tijdOneDrive: KT + 100, klok: KT + 600 }); tik('abf', KT + 9000); const h1 = toestelBeeld(t).klokstand.correctie;
  doe({ soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 2, etag: 'c', tijdOneDrive: KT + 50000, klok: KT }); log.push(h1 + ':' + sinds()); stel();
  doe({ soort: 'bestand', nr: 3, uitkomst: 'anders', tijdOneDrive: KT, klok: KT });
  return gelijk(log.join(' | '), '1000:1000 | teller,teller,teller,samenstel | 1 zet staat.correctie,staat.wijzerEtag,wachtrij.2 weg =7000 | 8000 | 1 zet staat.wijzerEtag weg =7000 | niets=7000 | niets=7000 | niets=7000 | niets=7000 | niets=7000 | true | niets=7000 | niets=7000 | 1 zet laag.abc,laag.abd weg verzegeld.bestand=7000 | 0:teller | 1 zet staat.correctie,laag.abe weg verzegeld.bestand=-500 | 1 zet staat.correctie,staat.wijzerNr,staat.wijzerEtag,wachtrij.4 weg =50000 | -500:50000 | 1 zet staat.gestopt,staat.gestoptReden weg =50000');
});

controle('de teller draagt de klok (AR13, review 38): de tekst van de eigen wijzer is het nr en de klok van het plan, zodat hij bij elke schrijfactie anders is en OneDrive er een nieuw tijdstip bij zet; ook de teller die bij verbergen met het bestand meegaat; een lezer kijkt alleen naar het nr', () => {
  const w = winkel(), l = toestelLaad(w.inhoud(), { profiel: P1, venster: 'vk' }); w.voer(l.schrijf); const t = l.toestel, uit = [];
  w.voer(toestelTik(t, { handelingen: [nieuw('abc')], klok: KT + 1000 }).schrijf);
  const p1 = toestelVerstuurPlan(t, { klok: KT + 2000, vers: false }), p2 = toestelVerstuurPlan(t, { klok: KT + 9000, vers: false }); uit.push(p1.stap, p1.tekst, p2.tekst, p1.tekst !== p2.tekst, JSON.parse(p2.tekst).t === KT + 9000);
  w.voer(toestelSamenstel(t, KT + 60000).schrijf); const b = toestelVerstuurPlan(t, { klok: KT + 3000, vers: true }); uit.push(b.stap, b.teller);
  const lezer = winkel(), ll = toestelLaad(lezer.inhoud(), { profiel: P2, venster: 'vl' }); lezer.voer(ll.schrijf);
  const u = ST.toestelOpgehaald(ll.toestel, { wijzers: [{ profiel: P1, etag: 'e1', ruw: JSON.parse(p2.tekst) }], bestanden: [] }); lezer.voer(u.schrijf); uit.push(u.gemeld.length, JSON.stringify(lezer.gelezen.get(P1)));
  return gelijk(uit.join(' '), 'teller {"nr":0,"t":1767312002000,"b":0,"c":0} {"nr":0,"t":1767312009000,"b":0,"c":0} true true bestand {"nr":1,"t":1767312003000,"b":0,"c":0} 0 {"nr":0,"tot":0,"etag":"e1"}');
});
controle('versturen na review 33 (AR9, AR13, AR14): een regel met een klok uit de verre toekomst krijgt bij de meting de klok van nu (AR18), zodat de meting telt en het antwoord zonder fout verwerkt wordt; een verzegeld bestand dat apart ging geeft het plan herstel, ook na nog eens laden; een laat antwoord op de teller zet het nr niet terug maar wel de eTag; wachtSinds is minstens 1 zolang er iets wacht en is de eerste hlc van het bestand dat klaarstaat, ook als er daarna nog iets wacht', () => {
  const log = [], begin = () => { const w = winkel(), l = toestelLaad(w.inhoud(), { profiel: P1, venster: 'vr' }); w.voer(l.schrijf); return { w, t: l.toestel }; };
  const tik = (o, id, klok) => o.w.voer(toestelTik(o.t, { handelingen: [nieuw(id)], klok }).schrijf), stel = (o, tijd) => o.w.voer(toestelSamenstel(o.t, tijd).schrijf);
  const doe = (o, a) => { let u; try { u = toestelVerstuurd(o.t, a); } catch (e) { return 'GOOIT ' + (e.soort || e.message); } o.w.voer(u.schrijf); return opdrachtTekst(u.schrijf); }, plan = (t, vers) => { const p = toestelVerstuurPlan(t, { klok: KT, vers: vers !== false }); return p.stap + (p.reden || '') + (p.nr === undefined ? '' : p.nr); };
  const a = begin(); tik(a, 'abc', KT + 1000); stel(a, KT + 60000); tik(a, 'abd', 4102444800000 - 5000);
  log.push(doe(a, { soort: 'bestand', nr: 1, uitkomst: 'gemaakt', tijdOneDrive: KT + 86400000, klok: KT }) + ':' + a.w.staat.get('correctie') + ':' + toestelStaat(a.t).verzegeld + ':' + (zicht(a.t) === zicht(toestelLaad(a.w.inhoud(), { lezen: true }).toestel)));
  log.push(doe(a, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 1, etag: 'e1', tijdOneDrive: KT + 86400000, klok: KT }) + ':' + a.w.staat.get('correctie'));
  const b = begin(); tik(b, 'abc', KT + 1000); stel(b, KT + 60000); doe(b, { soort: 'bestand', nr: 1, uitkomst: 'gemaakt' }); doe(b, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 1, etag: 'e1' }); tik(b, 'abd', KT + 2000); stel(b, KT + 60000);
  b.w.verzegeld.set('bestand', { nr: 2, tekst: 'kapot', sleutels: [] }); const b2 = toestelLaad(b.w.inhoud(), { profiel: P1, venster: 'vs' }); b.w.voer(b2.schrijf); log.push(b2.apart.map((x) => x[0]).join() + ':' + plan(b2.toestel) + ':' + plan(b2.toestel, false));
  const b3 = toestelLaad(b.w.inhoud(), { profiel: P1, venster: 'vt' }); b.w.voer(b3.schrijf); b.w.voer(toestelTik(b3.toestel, { handelingen: [nieuw('abe')], klok: KT + 3000 }).schrijf); log.push(plan(b3.toestel) + ':' + plan(b3.toestel, false));
  const c = begin(); tik(c, 'abc', KT + 1000); stel(c, KT + 60000); c.w.verzegeld.set('bestand', { nr: 1, tekst: 'kapot', sleutels: [] }); const c2 = toestelLaad(c.w.inhoud(), { profiel: P1, venster: 'vu' }); c.w.voer(c2.schrijf); log.push(plan(c2.toestel) + ':' + toestelStaat(c2.toestel).apart);
  const d = begin(); tik(d, 'abc', KT + 1000); stel(d, KT + 60000); doe(d, { soort: 'bestand', nr: 1, uitkomst: 'gemaakt' }); tik(d, 'abd', KT + 2000); stel(d, KT + 60000); doe(d, { soort: 'bestand', nr: 2, uitkomst: 'gemaakt' });
  log.push(doe(d, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 2, etag: 'nieuw' }) + ':' + doe(d, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 1, etag: 'laat' }) + ':' + d.w.staat.get('wijzerNr') + d.w.staat.get('wijzerEtag') + ':' + plan(d.t));
  const e = begin(); doe(e, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 0, etag: 'x', tijdOneDrive: 0, klok: KT + 2000 }); tik(e, 'abc', KT + 1000); log.push(toestelStaat(e.t).wachtSinds);
  const f = begin(); tik(f, 'abc', KT + 1000); stel(f, KT + 60000); tik(f, 'abd', KT + 500); const h = JSON.parse(f.w.verzegeld.get('bestand').tekst).hs[0].h; log.push(toestelStaat(f.t).wachtSinds === h && h !== KT + 500);
  /* De sleutel van een wachtend item volgt een nieuwe correctie meteen (het beeld wordt opnieuw opgebouwd). */
  const sleutel = (o, id) => { const b = toestelBeeld(o.t); return SK.veldSleutel(SK.recordVan(b.stand, b.laag, id), 'soort')[0] - KT; };
  const g = begin(); tik(g, 'abc', KT + 1000); const s1 = sleutel(g, 'abc'); doe(g, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 0, etag: 'x', tijdOneDrive: KT + 32000, klok: KT + 2000 }); log.push(s1 + '>' + sleutel(g, 'abc'));
  /* Alleen de klok terug (dezelfde correctie): ook dan volgt de sleutel meteen, en staat de regel in de opdracht. */
  tik(g, 'abd', KT + 9000); const s2 = sleutel(g, 'abd'); log.push(doe(g, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 0, etag: 'y', tijdOneDrive: KT + 35000, klok: KT + 5000 }) + ':' + s2 + '>' + sleutel(g, 'abd') + ':' + (toestelStaat(g.t).wachtSinds - KT) + ':' + JSON.stringify(Array.from(g.w.wachtrij.values()).map((r) => r.klok - KT)));
  /* Blijft er na samenstellen iets wachten (meer dan 2.000 handelingen), dan telt wachtSinds na bevestigen vanaf de regel die bleef. */
  const k = begin(), veel = []; for (let n = 0; n < 2001; n++) veel.push(nieuw('q' + String.fromCharCode(97 + Math.floor(n / 26 / 26) % 26, 97 + Math.floor(n / 26) % 26, 97 + n % 26)));
  k.w.voer(toestelTik(k.t, { handelingen: veel, klok: KT + 1000 }).schrijf); tik(k, 'abd', KT + 7000); stel(k, KT + 60000); doe(k, { soort: 'bestand', nr: 1, uitkomst: 'gemaakt' }); log.push(toestelStaat(k.t).wachtend + ':' + (toestelStaat(k.t).wachtSinds - KT));
  /* Regels die dezelfde klok krijgen, krijgen opvolgende sleutels: komt de tweede zo boven de hoogste hlc, dan telt de meting niet (en het toestel maakt zijn beeld nog). */
  for (const top of [4102444800000, 4102444800000 - 1]) { const g = begin(); tik(g, 'abc', KT + 1000); tik(g, 'abd', KT + 2000); const voor = JSON.stringify(Array.from(g.w.wachtrij.values()).map((r) => r.klok));
    let beeld = 'beeld'; const uit = doe(g, { soort: 'teller', uitkomst: 'gezet', tekst: TB, nr: 0, etag: 'x', tijdOneDrive: top, klok: 0 }); try { toestelBeeld(g.t); zicht(g.t); } catch (e2) { beeld = 'GEEN BEELD ' + e2.soort; }
    log.push('top:' + uit + ':' + g.w.staat.get('correctie') + ':' + (JSON.stringify(Array.from(g.w.wachtrij.values()).map((r) => r.klok)) === voor) + ':' + beeld); }
  return gelijk(log.join(' | '), '1 zet staat.correctie,laag.abc,wachtrij.2 weg verzegeld.bestand:86400000:false:true | 1 zet staat.wijzerNr,staat.wijzerEtag weg :86400000 | verzegeld:2:herstel:herstel | herstel:herstel | herstel:1 | 1 zet staat.wijzerNr,staat.wijzerEtag weg :1 zet staat.wijzerEtag weg :2laat:niets | 1 | true | 1000>31000 | 1 zet staat.wijzerEtag,wachtrij.2 weg :39000>35000:31000:[1000,5000] | 1:7000 | top:1 zet staat.wijzerEtag weg :0:true:beeld | top:1 zet staat.correctie,staat.wijzerEtag,wachtrij.1,wachtrij.2 weg :4102444799999:false:beeld');
});

/* Een kopie van een winkel (een gekloonde of teruggezette opslag), op dezelfde nagebootste OneDrive. */
function kloon(w) { const k = winkel(); k.drive = w.drive; for (const vak of ['staat'].concat(VAKKEN)) for (const [sleutel, waarde] of w[vak]) k[vak].set(sleutel, kopie(waarde)); return k; }
controle('ben ik nog mezelf (AR15): de teller gaat met de eTag die het toestel kent (leeg: hij mag nog niet bestaan); raakte het antwoord zoek, dan volgt `gewijzigd`, neemt het toestel de eTag en het nr over en gaat het door; een eigen wijzer met een andere eTag wordt bij het ophalen gelezen en overgenomen, een met dezelfde niet; een eigen wijzer die niet klopt wordt gemeld en bij `gewijzigd` overschreven; `gewijzigd` meet niet en vraagt een eTag', () => {
  const w = winkel(), v = venster(w), log = [], d = w.drive, stap = (lot) => { v.stuur(lot); const p = v.stap, a = v.antwoord || {}; log.push(p.stap + (p.nr === undefined ? '' : p.nr) + ('etag' in p ? '[' + p.etag + ']' : '') + (a.uitkomst ? '>' + a.uitkomst : '') + '=' + (w.staat.get('wijzerNr') || 0) + (w.staat.get('wijzerEtag') || '-')); v.antwoord = undefined; };
  v.open(); v.tik([nieuw('abc')]); stap({ vers: false, teller: 'zoek' }); stap({ vers: false }); stap({ vers: false }); stap(); stap(); stap({ teller: 'zoek' }); stap(); stap();
  const etag = d.wijzers.get(P1).etag, lijst = () => d.lijst(), p0 = toestelOphaalPlan(v.t, lijst(), []); d.wijzers.set(P1, { etag: 'vreemd', ruw: { nr: 1 } });
  const p1 = toestelOphaalPlan(v.t, lijst(), []), p2 = toestelOphaalPlan(v.t, lijst(), [d.wijzer(P1)]), lezer = toestelLaad(w.inhoud(), { lezen: true }).toestel, p3 = toestelOphaalPlan(lezer, lijst(), []);
  v.ronde(); log.push('ronde:' + opdrachtTekst(v.laatste.schrijf) + ':' + w.staat.get('wijzerEtag') + ':' + JSON.stringify(v.laatste.gemeld));
  d.wijzers.set(P1, { etag: 'kapot', ruw: 'rommel' }); v.ronde(); log.push('kapot:' + String(v.laatste.schrijf) + ':' + JSON.stringify(v.laatste.gemeld.map((g) => g.nr + g.reden)) + ':' + v.plan.wijzers.join());
  v.tik([nieuw('abd')]); stap({ vers: false }); stap({ vers: false }); stap(); stap(); stap();
  const voor = w.staat.get('correctie'), m = toestelVerstuurd(v.t, { soort: 'teller', uitkomst: 'gewijzigd', etag: 'zz', ruw: { nr: 2 }, tijdOneDrive: KT + 99000, klok: KT }); w.voer(m.schrijf);
  const fouten = [{ soort: 'teller', uitkomst: 'gewijzigd', ruw: { nr: 1 } }, { soort: 'teller', uitkomst: 'gewijzigd', etag: 5, ruw: { nr: 1 } }, { soort: 'bestand', nr: 1, uitkomst: 'gewijzigd' }].map((a) => { try { toestelVerstuurd(v.t, a); return 'geen fout'; } catch (e) { return e.soort; } }).join();
  return gelijk([log.join(' | '), etag, JSON.stringify([p0.wijzers, p1, p2.wijzers, p3.wijzers]), opdrachtTekst(m.schrijf) + ':' + (w.staat.get('correctie') === voor), fouten, JSON.stringify(d.wijzers.get(P1).ruw)].join(' // '), 'teller0[]>mislukt=0- | teller0[]>gewijzigd=0e1 | teller0[e1]>gezet=0e2 | samenstel=0e2 | bestand1[e2]>gemaakt=0e2 | teller1[e2]>mislukt=0e2 | teller1[e2]>gewijzigd=1e3 | niets=1e3 | ronde:1 zet staat.wijzerEtag weg :vreemd:[] | kapot:null:["0wijzer"]: | teller1[vreemd]>gewijzigd=1kapot | teller1[kapot]>gezet=1e4 | samenstel=1e4 | bestand2[e4]>gemaakt=1e4 | teller2[e4]>gezet=2e5 // e3 // [[],{"wijzers":["aaaaaaa1"],"bestanden":[],"kop":0,"achter":0,"start":false},[],["aaaaaaa1"]] // 1 zet staat.wijzerEtag weg :true // gebruik,gebruik,gebruik // {"nr":2,"t":1767312015000,"b":0,"c":0}');
});
controle('een kloon en een teruggezette opslag (AR15): schrijft de kloon nr N eerst, dan krijgt het andere toestel voor zijn eigen nr N `anders` en stopt (reden ander); een toestel dat niets te versturen heeft, ziet bij het ophalen dat zijn eigen wijzer meer noemt dan het heeft en stopt (reden teller, gemeld); een teruggezet toestel dat zijn wijzer wil schrijven krijgt `gewijzigd` met een hoger nr en stopt, en de wijzer op OneDrive is niet verlaagd; een leeg toestel met een profiel waarvan al een wijzer bestaat stopt ook; wie stopt houdt zijn werk en blijft gestopt na opnieuw laden; tikken gaat door', () => {
  const log = [], klaar = (v) => { for (let n = 0; n < 6; n++) v.stuur(); return v.stap.stap + (v.stap.reden || '') + (v.stap.nr === undefined ? '' : v.stap.nr); }, staat = (w) => { const l = venster(w); l.open(true); const s = toestelStaat(l.t); return s.gestopt + ':' + s.wachtend + ':' + s.verzegeld; };
  const w = winkel(), a = venster(w), d = w.drive; a.open(); a.tik([nieuw('abc')]); klaar(a);
  const wk = kloon(w), wt = kloon(w), wi = kloon(w), b = venster(wk), idle = venster(wi); b.open(); idle.open();
  a.tik([nieuw('aaa')]); b.tik([nieuw('bbb')]); log.push('a:' + klaar(a)); log.push('b:' + klaar(b) + ':' + staat(wk) + ':' + (zicht(b.t).indexOf('bbb{') !== -1)); b.tik([nieuw('bbc')]); log.push('b tikt door:' + staat(wk) + ':' + (wk.staat.get('gestopt')));
  idle.ronde(); log.push('idle:' + JSON.stringify(idle.laatste.gemeld) + ':' + opdrachtTekst(idle.laatste.schrijf) + ':' + klaar(idle)); idle.ronde(); log.push('idle nog eens:' + String(idle.laatste.schrijf) + JSON.stringify(idle.laatste.gemeld.map((g) => g.reden)));
  a.tik([nieuw('aab')]); klaar(a); const hoog = JSON.stringify(d.wijzers.get(P1).ruw), t = venster(wt); t.open(); t.tik([nieuw('ttt')]); t.stuur({ vers: false }); log.push('teruggezet:' + t.stap.stap + '>' + t.antwoord.uitkomst + ':' + klaar(t) + ':' + staat(wt) + ':' + (JSON.stringify(d.wijzers.get(P1).ruw) === hoog));
  const leeg = winkel(); leeg.drive = d; const l = venster(leeg); l.open(); l.tik([nieuw('lll')]); l.stuur({ vers: false }); log.push('leeg:' + l.stap.etag + '>' + l.antwoord.uitkomst + ':' + klaar(l));
  log.push('a gaat door:' + klaar(a) + ':' + Array.from(d.teksten.keys()).join());
  return gelijk(log.join(' | '), 'a:niets | b:nieuweIdander2:true:0:true:true | b tikt door:true:1:true:2 | idle:[{"profiel":"aaaaaaa1","nr":2,"reden":"teller"}]:2 zet staat.gestopt,staat.gestoptReden weg :nieuweIdteller2 | idle nog eens:null["teller"] | teruggezet:teller>gewijzigd:nieuweIdteller3:true:1:false:true | leeg:>gewijzigd:nieuweIdteller3 | a gaat door:niets:aaaaaaa1/1,aaaaaaa1/2,aaaaaaa1/3');
});
controle('gestopt na review 34 (AR6, AR13, AR15): wie gestopt is stelt niets meer samen (reden gestopt), ook niet het bestand dat al klaarstond; de reden staat op het toestel en hangt niet af van de nrs (teller blijft teller, een onbekende of lege reden is ander); de stap bestand geeft de eTag voor de teller mee; een laat `anders` voor het bestand dat klaarstaat telt ook na een eerdere stop (het is dan zeker niet gepubliceerd) en een laat `gemaakt` bevestigt gewoon; een gelezen eigen wijzer met een lager nr zet het nr van de teller terug, zodat het plan hem opnieuw schrijft', () => {
  const log = [], staat0 = { beurt: 3, venster: 'va', profiel: P1, laatsteEigen: 0, correctie: 0, gezien: 0, volgend: 1, bestandNr: 3 }, laad = (erbij) => toestelLaad({ staat: Object.assign({}, staat0, erbij), stukken: [], laag: [], wachtrij: [], verzegeld: null, gelezen: [], apart: [] }, { profiel: P1, venster: 'vb' }).toestel;
  log.push([{ gestopt: 1, gestoptReden: 'teller' }, { gestopt: 9, gestoptReden: 'ander' }, { gestopt: 9 }, { gestopt: 2, gestoptReden: 'iets' }].map((e) => { const p = toestelVerstuurPlan(laad(e), { klok: KT, vers: true }); return p.reden + p.nr; }).join());
  const wv = winkel(), vv = venster(wv); vv.open(); vv.tik([nieuw('abc')]); vv.stuur(); vv.stuur(); vv.tik([nieuw('abd')]); wv.voer(toestelSamenstel(vv.t, KT + 60000).schrijf); log.push('achter:' + wv.staat.get('bestandNr') + (wv.staat.get('wijzerNr') || 0) + toestelVerstuurPlan(vv.t, { klok: KT, vers: true }).stap);
  const wq = winkel(), vq = venster(wq); vq.open(); vq.tik([nieuw('abc')]); vq.stuur(); wq.verzegeld.set('bestand', { nr: 1, tekst: 'kapot', sleutels: [] }); const q1 = venster(wq); q1.open(); wq.staat.set('gestopt', 4); wq.staat.set('gestoptReden', 'ander');
  const q2 = toestelLaad(wq.inhoud(), { profiel: P1, venster: 'vq' }); log.push('eerder apart:' + wq.staat.get('bestandNr') + q2.apart.length + toestelVerstuurPlan(q2.toestel, { klok: KT, vers: true }).vanaf);
  const nul = toestelLaad({ staat: Object.assign({}, staat0, { bestandNr: 0, gestopt: 1 }), stukken: [], laag: [], wachtrij: [], verzegeld: null, gelezen: [], apart: ['verzegeld:0'] }, { profiel: P1, venster: 'vb' }).toestel; log.push('vanaf' + toestelVerstuurPlan(nul, { klok: KT, vers: true }).vanaf);
  const w = winkel(), v = venster(w), d = w.drive; v.open(); v.tik([nieuw('abc')]); v.stuur(); log.push(v.stap.stap); v.stuur({ bestand: 'weg' }); log.push(v.stap.stap + '[' + v.stap.etag + ']'); v.tik([nieuw('abd')]);
  const g = toestelOpgehaald(v.t, { wijzers: [{ profiel: P1, etag: 'x', ruw: { nr: 5 } }], bestanden: [] }); w.voer(g.schrijf);
  const s1 = toestelSamenstel(v.t, KT + 60000); log.push(String(s1.bestand) + ':' + s1.reden + ':' + String(s1.schrijf) + ':' + Object.isFrozen(s1) + ':' + toestelStaat(v.t).verzegeld + ':' + toestelStaat(v.t).wachtend + ':' + w.staat.get('gestoptReden'));
  /* Een laat antwoord op een toestel dat al gestopt is: anders laat het eerste nr en de eerste reden staan; gemaakt bevestigt gewoon. */
  const laat = toestelVerstuurd(v.t, { soort: 'bestand', nr: 1, uitkomst: 'anders' }), p5 = toestelVerstuurPlan(v.t, { klok: KT, vers: true }), toch = toestelVerstuurd(v.t, { soort: 'bestand', nr: 1, uitkomst: 'gemaakt' }); w.voer(toch.schrijf);
  log.push(String(laat.schrijf) + ':' + p5.reden + p5.nr + ':' + opdrachtTekst(toch.schrijf) + ':' + toestelStaat(v.t).gestopt + toestelStaat(v.t).verzegeld);
  const w2 = winkel(), v2 = venster(w2); v2.open(); v2.tik([nieuw('abc')]); for (let n = 0; n < 4; n++) v2.stuur(); const e1 = w2.staat.get('wijzerEtag'); w2.drive.wijzers.set(P1, { etag: 'terug', ruw: { nr: 0 } }); v2.ronde();
  log.push(w2.staat.get('wijzerNr') + w2.staat.get('wijzerEtag') + ':' + (e1 !== 'terug')); v2.stuur(); log.push(v2.stap.stap + v2.stap.nr + '[' + v2.stap.etag + ']>' + v2.antwoord.uitkomst + ':' + JSON.stringify(w2.drive.wijzers.get(P1).ruw));
  return gelijk(log.join(' | '), 'teller1,ander9,ander9,ander2 | achter:20bestand | eerder apart:101 | vanaf1 | samenstel | bestand[] | null:gestopt:null:true:true:1:teller | [object Object]:ander1:1 zet laag.abc weg verzegeld.bestand:truefalse | 0terug:true | teller1[terug]>gezet:{"nr":1,"t":1767312006000,"b":0,"c":0}');
});

/* Een tekst typen zoals een scherm het doet: voortbouwen op wat het toestel nu toont. */
function typ(v, id, tekst) { const b = toestelBeeld(v.t), vt = SK.wachtrijVoort(b.wachtrij, b.klokstand, SK.voortBijOpenen(SK.recordVan(b.stand, b.laag, id), 'naam')); return v.tik([{ a: 'zet', id, v: 'naam', w: tekst, vt }]); }
const versies = (toestel, id) => { const b = toestelBeeld(toestel), r = SK.recordVan(b.stand, b.laag, id); return SK.veldWaarde(r, 'naam') + '+' + SK.andereVersies(r, 'naam').length; };
controle('een nieuwe id (AR16, AS): een kloon waarvan het bestand een ander bestand tegenkwam gaat verder onder een nieuwe id: het bestand dat klaarstond wordt bestand 1 van de nieuwe id met dezelfde hlc\'s, de wachtrij gaat mee, de oude id komt in gelezen en wordt verder gelezen; tekst waaraan is doorgetypt terwijl het bestand klaarstond verwijst daarna naar de sleutel met de nieuwe id, zodat er geen andere versie ontstaat; het toestel toont na het wisselen hetzelfde als ervoor en na opnieuw laden ook; een derde toestel toont daarna hetzelfde als beide', () => {
  const log = [], w = winkel(), a = venster(w), d = w.drive; a.open(); a.tik([nieuw('abc')]); for (let n = 0; n < 4; n++) a.stuur();
  const wk = kloon(w), b = venster(wk); b.open(); b.klok += 500; b.metId = true;
  a.tik([nieuw('aaa')]); for (let n = 0; n < 4; n++) a.stuur();
  b.tik([nieuw('bbb')]); typ(b, 'bbb', 'Eerst'); b.stuur(); log.push(b.stap.stap); typ(b, 'bbb', 'Verder getypt'); typ(b, 'abc', 'Abc anders'); b.stuur(); log.push(b.stap.stap + '>' + b.antwoord.uitkomst);
  const voor = zicht(b.t), hOud = JSON.parse(wk.verzegeld.get('bestand').tekst).hs.map((h) => h.h), vtVoor = JSON.stringify(Array.from(wk.wachtrij.values()).map((r) => r.h.vt)).replace(/\d{13}/g, 'H'); b.stuur();
  const vz = wk.verzegeld.get('bestand'), ruw = JSON.parse(vz.tekst), nw = wk.staat.get('profiel');
  log.push(b.stap.stap + b.stap.reden + b.stap.nr + '/' + b.stap.vanaf + ':' + opdrachtTekst(b.opdracht).replace(nw, 'NIEUW'));
  log.push([nw !== P1, ruw.p === nw, ruw.nr, vz.nr, JSON.stringify(ruw.hs.map((h) => h.h)) === JSON.stringify(hOud), vz.sleutels.every((x) => x.sleutel.endsWith('.' + nw)), JSON.stringify(wk.gelezen.get(P1)).replace(/"e\d+"/, 'ETAG')].join());
  log.push(vtVoor + '>' + JSON.stringify(Array.from(wk.wachtrij.values()).map((r) => r.h.vt)).replace(/\d{13}/g, 'H').split(nw).join('NIEUW'));
  const oudAntwoord = toestelVerstuurd(b.t, { soort: 'bestand', nr: 1, uitkomst: 'anders', profiel: P1 }), zonder = toestelStaat(b.t).gestopt, planNa = toestelOphaalPlan(b.t, d.lijst(), []);
  log.push('laat antwoord:' + String(oudAntwoord.schrijf) + zonder + ' plan:' + JSON.stringify(planNa).split(nw).join('NIEUW') + ':' + versies(b.t, 'bbb'));
  const l = venster(wk); l.open(true); log.push([zicht(b.t) === voor, zicht(l.t) === voor, ['wijzerNr', 'wijzerEtag', 'gestopt', 'gestoptReden', 'bestandNr'].map((n) => JSON.stringify(wk.staat.get(n))).join('')].join());
  for (let n = 0; n < 8; n++) { b.stuur(); b.ronde(); } for (let n = 0; n < 3; n++) a.ronde();
  const w3 = winkel(); w3.drive = d; const z = venster(w3, { profiel: P3 }); z.open(); for (let n = 0; n < 3; n++) z.ronde();
  log.push([b.stap.stap, zicht(a.t) === zicht(b.t), zicht(z.t) === zicht(b.t), versies(z.t, 'bbb'), versies(z.t, 'abc'), versies(a.t, 'bbb'), Array.from(d.teksten.keys()).map((k) => k.replace(nw, 'NIEUW')).join(), JSON.stringify(z.laatste.gemeld)].join());
  return gelijk(log.join(' | '), 'samenstel | bestand>anders | nieuweIdander2/2:2 zet staat.profiel,staat.gezien,staat.bestandNr,staat.wijzerNr,staat.wijzerEtag,staat.gestopt,staat.gestoptReden,staat.eigenOud,wachtrij.4,wachtrij.5,verzegeld.bestand,gelezen.aaaaaaa1 weg  | true,true,1,1,true,true,{"nr":1,"tot":2,"etag":ETAG} | [["H.aaaaaaa1"],["H.aaaaaaa1"]]>[["H.NIEUW"],["H.aaaaaaa1"]] | laat antwoord:nullfalse plan:{"wijzers":[],"bestanden":[{"profiel":"aaaaaaa1","nr":2}],"kop":0,"achter":1,"start":false}:Verder getypt+0 | true,true,0""0""1 | niets,true,true,Verder getypt+0,Abc anders+0,Verder getypt+0,aaaaaaa1/1,aaaaaaa1/2,NIEUW/1,NIEUW/2,[]');
});
controle('een nieuwe id na de reden teller (AR13 stap 1, AR16): staat er een bestand klaar, dan gaat dat eerst zonder wijzer onder de oude id; staat het er al (gelijk) of wordt het gemaakt, dan is het bevestigd en volgt de nieuwe id zonder bestand; staat er een ander, dan wordt de reden ander en gaat het bestand mee; een teruggezet toestel leest daarna van zijn oude id ook het bestand dat de wijzer nog niet noemde, en heeft het werk van na de backup terug; verkeerd gebruik geeft een fout en verandert niets', () => {
  const log = [], maak = () => { const w = winkel(), a = venster(w); a.open(); a.tik([nieuw('abc')]); for (let n = 0; n < 4; n++) a.stuur(); return { w, a, d: w.drive }; };
  /* 1. teruggezet met een bestand dat klaarstaat en er al staat: gelijk. */
  const x = maak(); x.a.tik([nieuw('abd')]); x.a.stuur(); const terug = kloon(x.w); for (let n = 0; n < 4; n++) x.a.stuur(); x.a.tik([nieuw('abe')]); for (let n = 0; n < 4; n++) x.a.stuur();
  const t = venster(terug); t.open(); t.metId = true; t.ronde(); t.stuur(); log.push('gelijk:' + JSON.stringify(Object.keys(t.stap)) + '>' + t.antwoord.uitkomst + ':' + toestelStaat(t.t).verzegeld); t.stuur();
  log.push(t.stap.stap + t.stap.reden + ':' + opdrachtTekst(t.opdracht).replace(terug.staat.get('profiel'), 'NIEUW') + ':' + JSON.stringify(terug.gelezen.get(P1)).replace(/"e\d+"/, 'ETAG')); for (let n = 0; n < 3; n++) t.ronde(); log.push(zicht(t.t) === zicht(x.a.t));
  /* 2. een bestand dat klaarstaat en een ander tegenkomt: de reden wordt ander en het gaat mee. */
  const y = maak(), ky = kloon(y.w); for (const id of ['aaa', 'aab']) { y.a.tik([nieuw(id)]); for (let n = 0; n < 4; n++) y.a.stuur(); } const u = venster(ky); u.open(); u.metId = true; u.tik([nieuw('uuu')]); u.stuur(); u.ronde();
  log.push('anders:' + JSON.stringify(Object.keys(toestelVerstuurPlan(u.t, { klok: KT, vers: true }))) + ky.staat.get('gestoptReden') + ky.staat.get('gestopt')); u.stuur(); log.push(u.antwoord.uitkomst + ky.staat.get('gestoptReden') + ky.staat.get('gestopt')); u.stuur(); log.push(u.stap.stap + u.stap.reden + ':' + toestelStaat(u.t).verzegeld + ky.staat.get('bestandNr'));
  /* 3. de wijzer liep achter (Bekend 1 van AR15): bestand 2 staat er, de wijzer zegt 1, de opslag van voor bestand 2 komt terug. */
  const q = maak(), kq = kloon(q.w); q.a.tik([nieuw('qqq')]); q.a.stuur(); q.a.stuur(); const wz = JSON.stringify(q.d.wijzers.get(P1).ruw), r = venster(kq); r.open(); r.metId = true; r.ronde(); log.push('achter:' + wz + toestelVerstuurPlan(r.t, { klok: KT, vers: true }).stap);
  r.tik([nieuw('rrr')]); for (let n = 0; n < 6; n++) { r.stuur(); r.ronde(); } log.push(r.stap.stap + ':' + (zicht(r.t).indexOf('qqq{') !== -1) + (zicht(r.t).indexOf('rrr{') !== -1) + ':' + JSON.stringify(kq.gelezen.get(P1)).replace(/"e\d+"/, 'ETAG'));
  const w3 = winkel(); w3.drive = q.d; const derde = venster(w3, { profiel: P3 }); derde.open(); for (let n = 0; n < 3; n++) derde.ronde(); log.push('derde:' + (zicht(derde.t) === zicht(r.t)) + JSON.stringify(q.d.wijzers.get(P1).ruw));
  const oudAntwoord = toestelVerstuurd(r.t, { soort: 'bestand', nr: 1, uitkomst: 'anders', profiel: P1 }), eigenAntwoord = toestelVerstuurd(r.t, { soort: 'teller', uitkomst: 'mislukt', profiel: toestelStaat(r.t).profiel }); log.push('laat:' + String(oudAntwoord.schrijf) + toestelStaat(r.t).gestopt + String(eigenAntwoord.schrijf));
  /* 4. verkeerd gebruik. */
  const g = maak(), kg = kloon(g.w); for (const id of ['aaa', 'aab']) { g.a.tik([nieuw(id)]); for (let n = 0; n < 4; n++) g.a.stuur(); } const s = venster(kg); s.open(); const goed = { profiel: 'nnnnnnn9', hoogste: 2, etag: 'e' }, probeer = (toestel, k) => { try { toestelNieuweId(toestel, k); return 'geen fout'; } catch (e) { return e.soort; } };
  const nietGestopt = probeer(s.t, goed); s.tik([nieuw('sss')]); s.stuur(); s.ronde(); const stil = kg.tekst(), metBestand = probeer(s.t, goed) + (kg.staat.get('gestoptReden') === 'teller' && toestelStaat(s.t).verzegeld && stil === kg.tekst()); s.stuur(); const lezer = toestelLaad(kg.inhoud(), { lezen: true }).toestel; kg.gelezen.set(P2, { nr: 0, tot: 0, etag: '' }); const s2 = venster(kg); s2.open();
  const fouten = [null, {}, Object.assign({}, goed, { profiel: 'X' }), Object.assign({}, goed, { profiel: P1 }), Object.assign({}, goed, { profiel: P2 }), Object.assign({}, goed, { hoogste: -1 }), Object.assign({}, goed, { hoogste: 1.5 }), Object.assign({}, goed, { etag: 5 }), { profiel: goed.profiel, hoogste: 2 }].map((k) => probeer(s2.t, k)).join();
  const voorG = kg.tekst(), z0 = zicht(s2.t); const laag = toestelNieuweId(s2.t, Object.assign({}, goed, { hoogste: 0 }));
  log.push('gebruik:' + nietGestopt + ',' + metBestand + ',' + probeer(lezer, goed) + ',' + fouten + ':' + (voorG === kg.tekst()) + (zicht(s2.t) === z0) + ':' + JSON.stringify(laag.schrijf.zet.filter((z) => z[0] === 'gelezen').map((z) => z[2])) + ':' + toestelStaat(s2.t).profiel);
  return gelijk(log.join(' | '), 'gelijk:["stap","nr","tekst"]>gelijk:false | nieuweIdteller:2 zet staat.profiel,staat.gezien,staat.bestandNr,staat.wijzerNr,staat.wijzerEtag,staat.gestopt,staat.gestoptReden,staat.eigenOud,gelezen.aaaaaaa1 weg :{"nr":2,"tot":3,"etag":ETAG} | true | anders:["stap","nr","tekst"]teller3 | andersander2 | nieuweIdander:true1 | achter:{"nr":1,"t":1767312004000,"b":0,"c":0}niets | niets:truetrue:{"nr":2,"tot":2,"etag":ETAG} | derde:true{"nr":2} | laat:nullfalsenull | gebruik:gebruik,gebruiktrue,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik:truetrue:[{"nr":1,"tot":1,"etag":"e"}]:nnnnnnn9');
});
controle('de nieuwe id na review 35 (AR14, AR16): een antwoord zonder profiel is een fout; toestelNieuweId zegt wat verhuisd is (van, naar, de hlc\'s van het hernoemde bestand; bevroren); een noem en een nieuw met een voort naar het bestand dat klaarstond verhuizen mee; stond er een verzegeld bestand apart, dan zegt het plan na het wisselen hetzelfde als na opnieuw laden; bekend (besluit 22): ontstaat de kloon terwijl er tekst wacht, dan tonen alle toestellen daarna dezelfde tekst met één andere versie die gelijk is', () => {
  const log = [], probeer = (f) => { try { f(); return 'geen fout'; } catch (e) { return e.soort; } };
  const w = winkel(), a = venster(w), d = w.drive; a.open(); a.tik([nieuw('abc')]); for (let n = 0; n < 4; n++) a.stuur();
  log.push([{ soort: 'teller', uitkomst: 'mislukt' }, { soort: 'teller', uitkomst: 'mislukt', profiel: 5 }, { soort: 'bestand', nr: 1, uitkomst: 'mislukt' }].map((x) => probeer(() => ST.toestelVerstuurd(a.t, x))).join() + ':' + probeer(() => ST.toestelVerstuurd(a.t, { soort: 'teller', uitkomst: 'mislukt', profiel: P1 })));
  const wk = kloon(w), b = venster(wk); b.open(); b.klok += 500; a.tik([nieuw('aaa')]); for (let n = 0; n < 4; n++) a.stuur();
  b.tik([nieuw('bbb')]); b.stuur(); const beeld = toestelBeeld(b.t), vt = SK.wachtrijVoort(beeld.wachtrij, beeld.klokstand, SK.voortBijOpenen(SK.recordVan(beeld.stand, beeld.laag, 'bbb'), 'naam'));
  b.tik([{ a: 'noem', id: 'bbb', v: 'naam', vt }]); b.tik([{ a: 'nieuw', id: 'bbb', s: 'item', v: { naam: 'Opnieuw' }, vt: { naam: vt } }]); b.stuur();
  const kn = { profiel: 'nnnnnnn8', hoogste: 2, etag: d.wijzers.get(P1).etag }, u = toestelNieuweId(b.t, kn); wk.voer(u.schrijf); if (b.r) REF.toestelNieuweId(b.r, kopie(kn)); const hs = JSON.parse(wk.verzegeld.get('bestand').tekst).hs.map((h) => h.h);
  log.push(JSON.stringify(u.verhuisd).replace(/\d{13}/g, 'H') + ':' + (JSON.stringify(u.verhuisd.hlcs) === JSON.stringify(hs)) + [u, u.verhuisd, u.verhuisd.hlcs].every(Object.isFrozen) + ':' + JSON.stringify(Array.from(wk.wachtrij.values()).map((r) => r.h.vt)).replace(/\d{13}/g, 'H'));
  b.metId = true; for (let n = 0; n < 6; n++) { b.stuur(); b.ronde(); } for (let n = 0; n < 3; n++) a.ronde(); log.push(b.stap.stap + ':' + (zicht(a.t) === zicht(b.t)) + ':' + versies(a.t, 'bbb') + '=' + versies(b.t, 'bbb'));
  /* Een verzegeld bestand dat apart ging, over het wisselen heen. */
  const wa = winkel(), c = venster(wa); c.open(); c.tik([nieuw('abc')]); c.stuur(); wa.verzegeld.set('bestand', { nr: 1, tekst: 'kapot', sleutels: [] }); const c2 = toestelLaad(wa.inhoud(), { profiel: P1, venster: 'vc' }); wa.voer(c2.schrijf);
  const g = toestelOpgehaald(c2.toestel, { wijzers: [{ profiel: P1, etag: 'x', ruw: { nr: 5 } }], bestanden: [] }); wa.voer(g.schrijf); const n2 = toestelNieuweId(c2.toestel, { profiel: 'nnnnnnn7', hoogste: 5, etag: 'x' }); wa.voer(n2.schrijf);
  const na = JSON.stringify(toestelVerstuurPlan(c2.toestel, { klok: KT, vers: true })), her = toestelLaad(wa.inhoud(), { profiel: P1, venster: 'vd' }); wa.voer(her.schrijf);
  log.push('apart:' + na + (na === JSON.stringify(toestelVerstuurPlan(her.toestel, { klok: KT, vers: true }))) + JSON.stringify(wa.gelezen.get(P1)) + JSON.stringify(n2.verhuisd));
  /* Bekend: de kloon ontstaat terwijl er tekst wacht. */
  const wb = winkel(), e = venster(wb); e.open(); e.tik([nieuw('abc')]); for (let n = 0; n < 4; n++) e.stuur(); typ(e, 'abc', 'Eerste versie');
  const wf = kloon(wb), f = venster(wf); f.open(); f.klok += 700; f.metId = true; for (let n = 0; n < 4; n++) e.stuur(); f.tik([nieuw('fff')]); for (let n = 0; n < 8; n++) { f.stuur(); f.ronde(); } for (let n = 0; n < 3; n++) e.ronde();
  const wz = winkel(); wz.drive = wb.drive; const z = venster(wz, { profiel: P3 }); z.open(); for (let n = 0; n < 3; n++) z.ronde();
  log.push('bekend:' + [e, f, z].map((v) => versies(v.t, 'abc')).join(' / ') + ':' + (zicht(e.t) === zicht(f.t) && zicht(f.t) === zicht(z.t)));
  return gelijk(log.join(' | '), 'gebruik,gebruik,gebruik:geen fout | {"van":"aaaaaaa1","naar":"nnnnnnn8","hlcs":[H]}:truetrue:[["H.nnnnnnn8"],{"naam":["H.nnnnnnn8"]}] | niets:true:Opnieuw+0=Opnieuw+0 | apart:{"stap":"herstel"}true{"nr":0,"tot":5,"etag":"x"}{"van":"aaaaaaa1","naar":"nnnnnnn7","hlcs":[]} | bekend:Eerste versie+1 / Eerste versie+1 / Eerste versie+1:true');
});

controle('twee klonen tot het eind (AR16, eigenschap i): met tikken, typen aan dezelfde tekst, mislukte en zoekgeraakte antwoorden; wie stopt neemt een nieuwe id en gaat door; de tekst van een bestand op OneDrive verandert nooit en geen wijzer wijst voorbij een bestand; aan het eind zijn beide klaar, tonen beide en een derde toestel hetzelfde, staat elk getikt item er, en telt elk toestel per tekst evenveel andere versies (de klonen ontstaan hier met een lege wachtrij; met tekst die wacht geldt besluit 22)', () => {
  const r = toeval(ZAAD + 9), tel = { ids: 0, typ: 0, stappen: 0, metBestand: 0 };
  for (let sessie = 0; sessie < 40; sessie++) {
    const w = winkel(), d = w.drive, eerste = venster(w); eerste.open(); eerste.tik([nieuw('abc'), nieuw('abd')]); for (let k = 0; k < 4; k++) eerste.stuur();
    const winkels = [w, kloon(w)], vs = winkels.map((x, i) => { const v = venster(x); v.klok = KT + 100000 + i * 333; v.open(); v.metId = true; return v; }), getikt = ['abc', 'abd'], waar = () => 'ZAAD=' + ZAAD + ' sessie ' + sessie + ': ', teksten = new Map();
    for (let stap = 0; stap < 60; stap++) {
      const i = r.tot(2), v = vs[i], k = r.tot(12); tel.stappen++;
      if (k < 2) { const id = 'k' + String(stap).padStart(2, '0') + 'ab'[i]; getikt.push(id); v.tik([nieuw(id)]); }
      else if (k < 5) { const id = r.uit(getikt.filter((x) => zicht(v.t).indexOf(x + '{') !== -1)); typ(v, id, 'Tekst ' + stap + 'ab'[i]); tel.typ++; }
      else if (k < 10) { v.stuur({ vers: r() > 0.2, bestand: r.uit(['goed', 'goed', 'zoek', 'weg']), teller: r.uit(['goed', 'goed', 'zoek', 'weg']) }); if (v.stap.stap === 'nieuweId') { tel.ids++; if (toestelStaat(v.t).verzegeld) tel.metBestand++; } }
      else v.ronde();
      v.antwoord = undefined;
      for (const [sleutel, tekst] of d.teksten) { if (teksten.has(sleutel) && teksten.get(sleutel) !== tekst) return waar() + 'de tekst van ' + sleutel + ' is veranderd'; teksten.set(sleutel, tekst); }
      for (const [p, wz] of d.wijzers) if (wz.ruw.nr > (d.logs.get(p) || []).length) return waar() + 'de wijzer van ' + p + ' wijst voorbij';
    }
    for (let n = 0; n < 12; n++) for (const v of vs) { v.stuur(); v.ronde(); }
    for (const v of vs) if (v.stap.stap !== 'niets') return waar() + 'aan het eind niet klaar: ' + v.stap.stap;
    const derde = winkel(); derde.drive = d; const z = venster(derde, { profiel: P3 }); z.open(); for (let n = 0; n < 4; n++) z.ronde();
    const [a, b, c] = [vs[0], vs[1], z].map((v) => zicht(v.t)); if (a !== b) return waar() + 'de twee klonen tonen iets anders'; if (a !== c) return waar() + 'het derde toestel toont iets anders';
    for (const id of getikt) { if (a.indexOf(id + '{') === -1) return waar() + id + ' is nergens te zien'; const n = [vs[0], vs[1], z].map((v) => versies(v.t, id)).join(' / '); if (new Set(n.split(' / ')).size !== 1) return waar() + 'de versies van ' + id + ' verschillen: ' + n; }
    if (z.laatste.gemeld.length) return waar() + 'het derde toestel meldt ' + JSON.stringify(z.laatste.gemeld);
  }
  if (process.env.METING) console.log('      meting: nieuwe id ' + JSON.stringify(tel));
  return tel.ids > 25 && tel.typ > 300 && tel.metBestand > 5 ? true : 'te weinig gevallen: ' + JSON.stringify(tel);
});

controle('twee klonen die allebei doorwerken (AR15, eigenschap h): de tekst van een bestand op OneDrive verandert nooit; de wijzer wijst nooit voorbij een bestand; hooguit één van de twee blijft versturen; wie stopt blijft gestopt en houdt alles wat hij tikte; een derde toestel dat alles ophaalt toont precies wat de bestanden op OneDrive zeggen', () => {
  const r = toeval(ZAAD + 7), tel = { klonen: 0, ander: 0, teller: 0, beide: 0, stappen: 0 };
  for (let sessie = 0; sessie < 40; sessie++) {
    const w = winkel(), d = w.drive, eerste = venster(w); eerste.open(); for (let n = 0; n < r.tot(3); n++) { eerste.tik([nieuw('s' + n + 'x')]); for (let k = 0; k < 4; k++) eerste.stuur(); }
    const winkels = [w, kloon(w)], vs = winkels.map((x, i) => { const v = venster(x); v.klok = KT + 100000 + i * 333; v.open(); return v; }), getikt = [[], []], waar = () => 'ZAAD=' + ZAAD + ' sessie ' + sessie + ': '; tel.klonen++;
    const teksten = new Map();
    for (let stap = 0; stap < 50; stap++) {
      const i = r.tot(2), v = vs[i], k = r.tot(10); tel.stappen++;
      if (k < 3) { const id = 'k' + String(stap).padStart(2, '0') + 'ab'[i]; getikt[i].push(id); v.tik([nieuw(id)]); }
      else if (k < 8) v.stuur({ vers: r() > 0.2, bestand: r.uit(['goed', 'goed', 'zoek', 'weg']), teller: r.uit(['goed', 'goed', 'zoek', 'weg']) });
      else v.ronde();
      v.antwoord = undefined;
      for (const [sleutel, tekst] of d.teksten) { if (teksten.has(sleutel) && teksten.get(sleutel) !== tekst) return waar() + 'de tekst van ' + sleutel + ' is veranderd'; teksten.set(sleutel, tekst); }
      const wz = d.wijzers.get(P1), rij = d.logs.get(P1) || []; if (wz && wz.ruw.nr > rij.length) return waar() + 'de wijzer wijst naar ' + wz.ruw.nr + ' maar er staan ' + rij.length + ' bestanden';
    }
    for (let n = 0; n < 10; n++) for (const v of vs) { v.stuur(); v.ronde(); }
    const gestopt = winkels.map((x) => (x.staat.get('gestopt') || 0) > 0), bezig = vs.filter((v, i) => !gestopt[i] && v.stap.stap !== 'niets');
    if (bezig.length) return waar() + 'een toestel dat niet gestopt is, is aan het eind niet klaar: ' + bezig[0].stap.stap;
    if (!gestopt[0] && !gestopt[1] && getikt[0].length && getikt[1].length) return waar() + 'beide klonen tikten en geen van beide is gestopt';
    if (gestopt[0] && gestopt[1]) tel.beide++;
    for (let i = 0; i < 2; i++) { if (gestopt[i]) { tel[vs[i].stap.reden]++; const l = venster(winkels[i]); l.open(true); if (!toestelStaat(l.t).gestopt) return waar() + 'na opnieuw laden niet meer gestopt'; }
      const beeld = zicht(vs[i].t); for (const id of getikt[i]) if (beeld.indexOf(id + '{') === -1) return waar() + id + ' is weg op het toestel dat hem tikte'; }
    const derde = winkel(); derde.drive = d; const z = venster(derde, { profiel: P2 }); z.open(); for (let n = 0; n < 4; n++) z.ronde();
    const ids = new Set(); for (const b of d.logs.get(P1) || []) for (const h of b.hs) ids.add(h.id);
    const zz = zicht(z.t); for (const id of ids) if (zz.indexOf(id + '{') === -1) return waar() + id + ' staat op OneDrive maar het derde toestel toont hem niet';
    if (zz.split('\n').filter(Boolean).length !== ids.size) return waar() + 'het derde toestel toont iets dat niet op OneDrive staat';
    if (z.laatste.gemeld.length) return waar() + 'het derde toestel meldt ' + JSON.stringify(z.laatste.gemeld);
  }
  if (process.env.METING) console.log('      meting: klonen ' + JSON.stringify(tel));
  return tel.ander > 5 && tel.teller > 2 && tel.beide === 0 ? true : 'te weinig of verkeerde gevallen: ' + JSON.stringify(tel);
});

controle('versturen en ophalen tussen twee toestellen (AR10g): antwoorden mislukken of raken zoek, schrijfopdrachten vallen uit en het toestel wordt opnieuw geladen, de meting is soms niet vers; de tekst van een bestand op OneDrive verandert nooit, de teller wijst nooit voorbij een bestand dat er staat, er komt geen `anders`; aan het eind tonen beide toestellen hetzelfde en staat elk item er', () => {
  const r = toeval(ZAAD + 5), tel = { stappen: 0, weg: 0, zoek: 0, uitval: 0, bestanden: 0, gelijk: 0, oud: 0, rondes: 0 };
  for (let sessie = 0; sessie < 30; sessie++) {
    const d = drive(), maak = (profiel, scheef) => { const w = winkel(); w.drive = d; const o = { w, profiel, scheef, klok: KT + (profiel === P1 ? 0 : 500), v: null }; o.open = () => { o.v = venster(w, { profiel }); o.v.klok = o.klok; o.v.scheef = scheef; return o.v.open(); }; o.open(); return o; };
    const toestellen = [maak(P1, 0), maak(P2, 40000)], ids = []; let id = 0;
    const waar = () => 'ZAAD=' + ZAAD + ' sessie ' + sessie + ' stap ' + tel.stappen + ': ';
    for (let stap = 0; stap < 70; stap++) {
      const o = r.uit(toestellen), k = r.tot(10), echt = o.w.voer, valtUit = r() < 0.12; tel.stappen++;
      if (k < 3) { const nw = 'x' + String(++id).padStart(3, '0') + (o.profiel === P1 ? 'a' : 'b'); ids.push(nw); const hs = [nieuw(nw)]; if (ids.length > 3 && r() < 0.5) hs.push(r() < 0.5 ? zet(r.uit(ids), 'prio', r.uit(['', 'hoog'])) : zet(r.uit(ids), 'fav', r.uit(['', '1']))); o.v.tik(hs); o.klok = o.v.klok; continue; }
      o.w.voer = valtUit ? (x) => x === null : echt; let ok;
      if (k < 8) { const lot = { vers: r() > 0.15, bestand: r.uit(['goed', 'goed', 'weg', 'zoek']), teller: r.uit(['goed', 'goed', 'weg', 'zoek']) }; ok = o.v.stuur(lot); const p = o.v.stap, a = o.v.antwoord || {};
        if (p.stap === 'gestopt') return waar() + 'het plan is gestopt: ' + JSON.stringify(p);
        if (p.stap === 'bestand') { tel.bestanden++; if (lot.bestand === 'weg') tel.weg++; if (lot.bestand === 'zoek') tel.zoek++; if (a.uitkomst === 'gelijk') tel.gelijk++; if (a.uitkomst === 'anders') return waar() + 'OneDrive had een ander bestand onder nr ' + p.nr; }
        if (lot.vers === false) tel.oud++; o.v.antwoord = undefined; }
      else { ok = o.v.ronde(); tel.rondes++; }
      o.w.voer = echt; o.klok = o.v.klok;
      if (!ok) { tel.uitval++; if (!o.open()) return waar() + 'overnemen geweigerd'; }
      for (const q of toestellen) { const wz = d.wijzers.get(q.profiel), rij = d.logs.get(q.profiel) || []; if (wz && wz.ruw.nr > rij.length) return waar() + 'de teller van ' + q.profiel + ' wijst naar ' + wz.ruw.nr + ' maar er staan ' + rij.length + ' bestanden';
        for (let n = 0; n < rij.length; n++) if (!rij[n] || rij[n].nr !== n + 1 || rij[n].p !== q.profiel) return waar() + 'bestand ' + (n + 1) + ' van ' + q.profiel + ' klopt niet'; }
    }
    for (let n = 0; n < 8; n++) for (const o of toestellen) { o.v.stuur(); if (o.v.stap.stap === 'gestopt') return waar() + 'aan het eind gestopt'; }
    for (const o of toestellen) if (o.v.stap.stap !== 'niets') return waar() + 'aan het eind is ' + o.profiel + ' niet klaar: ' + o.v.stap.stap;
    for (let n = 0; n < 3; n++) for (const o of toestellen) o.v.ronde();
    const [a, b] = toestellen.map((o) => zicht(o.v.t)); if (a !== b) return waar() + 'de twee toestellen tonen iets anders';
    for (const x of ids) if (a.indexOf(x + '{') === -1) return waar() + x + ' is nergens te zien';
    for (const o of toestellen) { const l = venster(o.w, { profiel: o.profiel }); l.open(true); if (zicht(l.t) !== a) return waar() + 'opnieuw laden van ' + o.profiel + ' toont iets anders'; }
  }
  if (process.env.METING) console.log('      meting: versturen ' + JSON.stringify(tel));
  return tel.weg > 40 && tel.zoek > 40 && tel.uitval > 40 && tel.gelijk > 20 && tel.oud > 60 && tel.rondes > 200 ? true : 'te weinig gevallen: ' + JSON.stringify(tel);
});

/* Twee toestellen met elk wat gepubliceerd werk; a heeft ook werk dat wacht. Voor de tests van het herstel. */
function tweeToestellen() {
  const w = winkel(), d = w.drive, a = venster(w), wb = winkel(); wb.drive = d; const b = venster(wb, { profiel: P2 }); a.open(); b.open(); b.klok += 300;
  a.tik([nieuw('aaa'), nieuw('aab')]); for (let n = 0; n < 4; n++) a.stuur(); b.tik([nieuw('bbb')]); for (let n = 0; n < 4; n++) b.stuur(); a.ronde(); b.ronde();
  a.tik([nieuw('aac')]); for (let n = 0; n < 4; n++) a.stuur(); a.tik([nieuw('wa1')]); a.tik([zet('aaa', 'prio', 'hoog')]); a.tik([nieuw('wa2')]);
  return { w, d, a, wb, b };
}
controle('herstel (AR17): na schade aan het toestel begint het opnieuw onder een nieuwe id; de kopie van de items en gelezen worden leeggemaakt en alles wordt opnieuw opgehaald; werk dat wacht en leest gaat mee en komt bij het andere toestel aan; wat niet leest staat letterlijk opzij en houdt niets tegen; apart is leeg; elk soort schade: een record in de laag, een stuk, een regel van de wachtrij, het verzegelde bestand, de staat', () => {
  const uit = [], schade = {
    laag: (x) => x.w.laag.set('aab', 'kapot'),
    stuk: (x) => x.w.stukken.set('h1', 'rommel'),
    wachtrij: (x) => { const nrs = Array.from(x.w.wachtrij.keys()).sort((p, q) => p - q); x.w.wachtrij.set(nrs[1], { nr: nrs[1], rommel: true }); },
    verzegeld: (x) => { x.a.stuur(); x.w.verzegeld.set('bestand', { nr: 9, tekst: 'kapot', sleutels: [] }); },
    staat: (x) => x.w.staat.set('gezien', 'geen getal'),
    'staat weg': (x) => { x.w.staat.clear(); x.w.staat.set('profiel', 5); },
    'staat, bestand, stuk en regel': (x) => { x.a.tik([nieuw('wa3')]); const nrs = Array.from(x.w.wachtrij.keys()).sort((p, q) => p - q); x.w.wachtrij.set(nrs[2], { nr: nrs[2], rommel: true });
      x.w.verzegeld.set('bestand', { nr: 1, tekst: 'zomaar', sleutels: [] }); x.w.stukken.set('h1', 'rommel'); x.w.staat.set('gezien', 'geen getal'); } };
  for (const soort of Object.keys(schade)) {
    const x = tweeToestellen(), wacht = toestelStaat(x.a.t).wachtend; schade[soort](x);
    const v = venster(x.w), l = toestelLaad(x.w.inhoud(), { profiel: P1, venster: 'vx' }), voor = x.w.tekst(); if (l.toestel) { x.w.voer(l.schrijf); v.t = l.toestel; }
    const plan = l.toestel ? toestelVerstuurPlan(l.toestel, { klok: KT, vers: true }).stap : 'geen toestel:' + l.reden;
    v.klok = x.a.klok; if (v.r === undefined && !ZONDER_REF) v.r = REF.toestelLaad(kopie(x.w.inhoud()), { profiel: P1, venster: 'vx' }).toestel;
    const ok = v.herstel(l.toestel ? P1 : (x.d.logs.has(P1) ? P1 : null)), h = v.laatste, s = toestelStaat(v.t), nw = s.profiel;
    const opzij = Array.from(x.w.opzij.keys()).join() + (JSON.stringify(h.opzij) === JSON.stringify(Array.from(x.w.opzij).sort((p, q) => (p[0] < q[0] ? -1 : 1))) ? '' : ' ANDERS') + (soort.indexOf('regel') !== -1 ? JSON.stringify(Array.from(x.w.opzij.values())) : ''), leeg = [x.w.laag.size, x.w.stukken.size, x.w.gelezen.size, x.w.apart.size, x.w.verzegeld.size].join("") + ':' + x.w.wachtrij.size;
    v.metId = true; for (let n = 0; n < 8; n++) { v.stuur(); v.ronde(); } for (let n = 0; n < 3; n++) x.b.ronde();
    const her = venster(x.w); her.open(true);
    uit.push(soort + ': ' + [plan, ok, s.apart, s.opzij, opzij.replace(/^\d+:/, 'B:').replace(/,\d+:/g, ',B:'), leeg, wacht + '>' + s.wachtend, v.stap.stap, zicht(v.t) === zicht(x.b.t), zicht(her.t) === zicht(v.t), toestelStaat(her.t).opzij,
      ['aaa', 'aab', 'aac', 'bbb', 'wa1', 'wa2'].filter((id) => zicht(x.b.t).indexOf(id + '{') !== -1).join(''), JSON.stringify(x.b.laatste.gemeld), nw !== P1 && x.w.staat.get('bestandNr')].join(' '));
  }
  /* Wat de oude staat meegeeft, en de regels: een regel die voortbouwt op eigen gepubliceerde tekst leest onder de
     nieuwe id alleen als gezien meegaat tot de oude laatsteEigen; een klok na nu wordt de klok van nu. */
  const y = tweeToestellen(); typ(y.a, 'aaa', 'Verder'); y.a.klok += 900000; y.a.tik([nieuw('wa9')]); y.w.staat.set('correctie', 4321); y.w.laag.set('aab', 'kapot');
  const oud = ['laatsteEigen', 'gezien', 'correctie', 'volgend', 'beurt'].map((n) => y.w.staat.get(n)), vy = venster(y.w); vy.open(); vy.klok = KT + 50000; const okY = vy.herstel(P1), sy = toestelStaat(vy.t);
  const nwS = ['laatsteEigen', 'gezien', 'correctie', 'volgend', 'beurt'].map((n) => y.w.staat.get(n));
  uit.push('staat: ' + [okY, sy.wachtend, sy.opzij, nwS[0] === oud[0], nwS[1] === Math.max(oud[1], oud[0]) && nwS[1] > oud[1], nwS[2], nwS[3] === oud[3], nwS[4] - oud[4], opdrachtTekst(vy.laatste.schrijf).replace(/laag\.\w+,?/g, '').replace(/wachtrij\.\d+,?/g, 'W,'),
    JSON.stringify(Array.from(y.w.wachtrij.values()).map((r) => [r.klok <= vy.klok, r.gezien === oud[0]])), ST.toestelVakken.join()].join(' '));
  /* Had het toestel al meer gezien dan zijn eigen laatste sleutel, dan blijft dat zo. */
  const z = tweeToestellen(); typ(z.b, 'bbb', 'Later'); for (let n = 0; n < 4; n++) z.b.stuur(); z.a.ronde(); const zg = z.w.staat.get('gezien'), ze = z.w.staat.get('laatsteEigen'); z.w.laag.set('aab', 'kapot');
  const vz = venster(z.w); vz.open(); vz.klok = z.a.klok; uit.push('gezien: ' + [vz.herstel(P1), zg > ze, z.w.staat.get('gezien') === zg].join(' '));
  /* Een toestel dat gestopt was (een ander gebruikte zijn id) is na herstel niet meer gestopt: het is een nieuw toestel en verstuurt zijn werk (review 36, K1). */
  const g = tweeToestellen(); g.w.staat.set('gestopt', 1); g.w.staat.set('gestoptReden', 'ander'); g.w.laag.set('aab', 'kapot'); const vg = venster(g.w); vg.open(); vg.klok = g.a.klok; const wasG = toestelStaat(vg.t).gestopt;
  const okG = vg.herstel(P1), directG = [g.w.staat.get('gestopt'), JSON.stringify(g.w.staat.get('gestoptReden')), toestelStaat(vg.t).gestopt, toestelVerstuurPlan(vg.t, { klok: vg.klok, vers: true }).stap].join(); vg.metId = true; for (let n = 0; n < 8; n++) { vg.stuur(); vg.ronde(); } for (let n = 0; n < 3; n++) g.b.ronde();
  uit.push('gestopt: ' + [wasG, okG, directG, toestelStaat(vg.t).wachtend, zicht(vg.t) === zicht(g.b.t)].join(' '));
  /* Een correctie die niet kan (review 36, I1): het toestel gaat verder op de eigen klok (correctie 0), bij laden als er iets wacht en anders bij de eerste tik;
     er gaat niets apart en een bestand dat klaarstaat blijft staan; staat de klok zelf te ver, dan blijft de fout en verandert er niets; bij herstel gaat zo'n correctie niet mee. */
  const TEVER = 4102444800001, cor = (x) => x.w.staat.get('correctie'), plan = (v) => toestelVerstuurPlan(v.t, { klok: v.klok, vers: true }).stap, pro = (f) => { try { return f(); } catch (e) { return 'GOOIT ' + e.soort; } };
  const q1 = tweeToestellen(); q1.w.staat.set('correctie', TEVER); const lz = pro(() => { const l = toestelLaad(q1.w.inhoud(), { lezen: true }); return (l.toestel ? 'toestel' : 'geen:' + l.reden) + (l.schrijf === null); });
  const v1 = venster(q1.w); const o1 = pro(() => { v1.open(); return [cor(q1), toestelStaat(v1.t).wachtend, toestelStaat(v1.t).apart, plan(v1) !== 'herstel'].join(); });
  const q2 = tweeToestellen(); for (let n = 0; n < 4; n++) q2.a.stuur(); q2.w.staat.set('correctie', TEVER); const v2 = venster(q2.w);
  const o2 = pro(() => { v2.open(); v2.klok = q2.a.klok; const na = cor(q2), ver = pro(() => { v2.klok = TEVER; v2.tik([nieuw('wb0')]); return 'tik'; }) + cor(q2) + toestelStaat(v2.t).wachtend; v2.klok = q2.a.klok; v2.tik([nieuw('wb1')]);
    const her = venster(q2.w); her.open(true); return [toestelStaat(v2.t).wachtend + '>' + na, ver, cor(q2), toestelStaat(v2.t).wachtend, zicht(her.t) === zicht(v2.t)].join(); });
  const q3 = tweeToestellen(); q3.a.stuur(); q3.a.tik([nieuw('wb2')]); q3.w.staat.set('correctie', TEVER); const v3 = venster(q3.w); const o3 = pro(() => { v3.open(); return [cor(q3), plan(v3), toestelStaat(v3.t).wachtend].join(); });
  const q4 = tweeToestellen(); q4.w.staat.set('correctie', TEVER); q4.w.laag.set('aab', 'kapot'); q4.w.staat.set('gezien', 'geen getal'); const v4 = venster(q4.w); v4.klok = q4.a.klok;
  const o4 = pro(() => v4.herstel(P1) + ':' + cor(q4) + ':' + toestelStaat(v4.t).wachtend + ':' + toestelStaat(v4.t).opzij);
  /* Er wacht al iets en pas de volgende tik komt voorbij de noodrem: ook de sleutels van wat al wachtte veranderen, dus het beeld wordt opnieuw opgebouwd. */
  const q5 = tweeToestellen(), v5 = venster(q5.w); q5.w.staat.set('correctie', 4102444800000 - q5.a.klok - 500);
  const o5 = pro(() => { v5.open(); v5.klok = q5.a.klok; const na = cor(q5) !== 0; v5.tik([nieuw('wb5')]); const her = venster(q5.w); her.open(true);
    return [na, cor(q5), toestelStaat(v5.t).wachtend, JSON.stringify(toestelBeeld(v5.t).laag) === JSON.stringify(toestelBeeld(her.t).laag), zicht(her.t) === zicht(v5.t)].join(); });
  /* Het toestel zegt het erbij als het zijn correctie zelf op 0 zette (review 36b): de schil telt zijn meting dan als niet vers. */
  const q6 = tweeToestellen(); for (let n = 0; n < 4; n++) q6.a.stuur(); q6.w.staat.set('correctie', TEVER); const l6 = toestelLaad(q6.w.inhoud(), { profiel: P1, venster: 'v6' }); q6.w.voer(l6.schrijf);
  const t6 = ST.toestelTik(l6.toestel, { handelingen: [nieuw('wb6')], klok: q6.a.klok + 1000 }), t7 = ST.toestelTik(l6.toestel, { handelingen: [nieuw('wb7')], klok: q6.a.klok + 2000 });
  const q7 = tweeToestellen(); q7.w.staat.set('correctie', TEVER); const l7 = toestelLaad(q7.w.inhoud(), { profiel: P1, venster: 'v7' });
  const om = [toestelLaad(q7.w.inhoud(), { lezen: true }).correctieOm, l7.correctieOm, toestelLaad(q6.w.inhoud(), { lezen: true }).correctieOm, l6.correctieOm, t6.correctieOm, t7.correctieOm, v4.laatste.correctieOm, vy.laatste.correctieOm,
    toestelLaad({ staat: { profiel: 5 } }, { profiel: P1, venster: 'v8' }).correctieOm].join();
  /* Kan het ook met correctie 0 niet (de eigen sleutels staan al tegen de noodrem), dan gooit het laden niet: geen toestel, reden staat (review 36b, K1). */
  const q8 = tweeToestellen(); q8.w.staat.set('laatsteEigen', 4102444800000 - 1); q8.w.staat.set('gezien', 4102444800000 - 1); q8.w.staat.set('correctie', 77);
  const o8 = pro(() => { const l = toestelLaad(q8.w.inhoud(), { profiel: P1, venster: 'v8' }); return (l.toestel ? 'toestel' + l.apart.length : 'geen') + ':' + l.reden + ':' + (l.schrijf === null) + ':' + l.correctieOm; });
  uit.push('correctie: ' + [lz, o1, o2, o3, o4, o5, om, o8].join(' | '));
  return gelijk(uit.join('\n'), 'laag: herstel true 0 0  00000:3 3>3 niets true true 0 aaaaabaacbbbwa1wa2 [] 1\nstuk: herstel true 0 0  00000:3 3>3 niets true true 0 aaaaabaacbbbwa1wa2 [] 1\nwachtrij: herstel true 0 1 B:wachtrij:5 00000:1 3>1 niets true true 1 aaaaabaacbbbwa1 [] 1\nverzegeld: herstel true 0 1 B:verzegeld:3 00000:0 3>0 niets true true 1 aaaaabaacbbb [] 0\nstaat: geen toestel:staat true 0 0  00000:3 3>3 niets true true 0 aaaaabaacbbbwa1wa2 [] 1\nstaat weg: geen toestel:staat true 0 0  00000:3 3>3 niets true true 0 aaaaabaacbbbwa1wa2 [] 1\nstaat, bestand, stuk en regel: geen toestel:staat true 0 2 B:verzegeld,B:wachtrij:6[{"nr":1,"tekst":"zomaar","sleutels":[]},{"reden":"vorm","ruw":[{"nr":6,"rommel":true},{"nr":7,"blok":"b7","aantal":1,"klok":1767312014000,"gezien":1767312001300,"h":{"a":"nieuw","id":"wa3","s":"item","v":{"naam":"Actie wa3","lijst":"lsa"}}}]}] 00000:2 3>2 niets true true 2 aaaaabaacbbbwa1 [] 1\nstaat: true 5 0 true true 4321 true 2 2 neemt over zet staat.beurt,staat.venster,staat.profiel,staat.laatsteEigen,staat.correctie,staat.gezien,staat.volgend,staat.bestandNr,staat.wijzerNr,staat.wijzerEtag,staat.gestopt,staat.gestoptReden,staat.basisNr,staat.basisHash,staat.basisBevestigd,staat.wijzerB,staat.wijzerC,staat.basisGezien,staat.basisAnderC,staat.basisSnede,staat.basisAfgewezen,staat.basisAnders,staat.basisTijd,staat.basisSom,staat.basisPoging,staat.basisMis,staat.basisAndersKeer,staat.basisControleKeer,staat.eigenOud,staat.ruimTot,staat.ruimTijd,W,W,W,W,W, weg gelezen.bbbbbbb2,apart.laag:aab [[true,true],[true,true],[true,true],[true,true],[true,true]] staat,stukken,laag,wachtrij,verzegeld,gelezen,apart,opzij\ngezien: true true true\ngestopt: true true 0,"",false,samenstel 0 true\ncorrectie: toesteltrue | 0,3,0,true | 1>4102444800001,GOOIT noodrem41024448000010,0,1,true | 0,bestand,1 | true:0:3:0 | true,0,4,true,true | true,true,false,false,true,false,true,false,false | geen:staat:true:false');
});
controle('herstel, de grenzen (AR17): staat er een verzegeld bestand dat klopt, dan eerst versturen (reden verzegeld); het plan zegt pas herstel als er niets klaarstaat en het toestel niet gestopt is; zonder geldige nieuwe id of met de eigen id is er geen toestel; verkeerd gebruik is een fout; een uitval tijdens het herstel laat het toestel zoals het was en het herstel kan opnieuw; onverstuurd werk dat al apart stond gaat met zijn waarde opzij, en zonder die waarde weigert het herstel; de wijzer van de oude id gaat terug naar het laatste bestand dat er staat, zodat een lezer niet blijft wachten; opzij telt mee in toestelStaat, ook na opnieuw laden, en bij een tweede herstel blijven de sleutels uniek', () => {
  const log = [], K = (meer) => Object.assign({ profiel: 'hhhhhhh9', venster: 'vh', herstel: true, klok: KT + 99000 }, meer), probeer = (f) => { try { const u = f(); return u.toestel ? 'toestel' : 'geen:' + u.reden; } catch (e) { return e.soort; } };
  const x = tweeToestellen(); x.a.stuur(); x.w.laag.set('aab', 'kapot'); const i0 = kopie(x.w.inhoud()), l = toestelLaad(x.w.inhoud(), { profiel: P1, venster: 'v1' }); x.w.voer(l.schrijf);
  log.push('klaar:' + toestelVerstuurPlan(l.toestel, { klok: KT, vers: true }).stap + ':' + probeer(() => toestelLaad(x.w.inhoud(), K())) + ':' + toestelSamenstel(l.toestel, KT + 60000).reden);
  const i = x.w.inhoud(); log.push([K({ profiel: 'X' }), K({ profiel: P1 }), K({ lezen: true }), K({ venster: '' }), K({ klok: -1 }), K({ klok: 1.5 }), { profiel: 'hhhhhhh9', venster: 'vh', herstel: true }].map((k) => probeer(() => toestelLaad(i, k))).join());
  /* Het bestand gaat eerst weg; dan zegt het plan herstel. Een uitval: niets veranderd. */
  const v = venster(x.w); v.t = l.toestel; v.klok = x.a.klok; if (!ZONDER_REF) v.r = REF.toestelLaad(i0, { profiel: P1, venster: 'v1' }).toestel; v.stuur(); v.stuur(); log.push('daarna:' + v.stap.stap);
  x.w.apart.set('wachtrij:77', { reden: 'x', ruw: ['oud werk'] }); x.w.apart.set('verzegeld:3', { nr: 3, tekst: 'oud' }); const zonder = Object.assign(x.w.inhoud(), { apartVol: [] }); log.push('zonder waarde:' + probeer(() => toestelLaad(zonder, K())));
  x.d.wijzers.set(P1, { etag: 'hoog', ruw: { nr: 9 } }); const voor = x.w.tekst(), echt = x.w.voer; x.w.voer = (o) => o === null; const mis = v.herstel(P1); x.w.voer = echt; log.push('uitval:' + mis + (x.w.tekst() === voor) + JSON.stringify(x.d.wijzers.get(P1).ruw));
  const v2 = venster(x.w); v2.open(); v2.klok = v.klok; const ok = v2.herstel(P1), s = toestelStaat(v2.t); log.push('opnieuw:' + ok + s.apart + s.opzij + ':' + Array.from(x.w.opzij).map((p) => p[0].replace(/^\d+/, 'B') + '=' + JSON.stringify(p[1])).join(';'));
  for (let n = 0; n < 3; n++) x.b.ronde(); log.push('lezer:' + JSON.stringify(x.b.laatste.gemeld) + JSON.stringify(x.wb.gelezen.get(P1)).replace(/"e\d+"/, 'ETAG'));
  const her = venster(x.w); her.open(); her.klok = v2.klok; x.w.laag.set('zzz', 'kapot'); x.w.wachtrij.set(500, 'rommel'); const her2 = venster(x.w); her2.open(); her2.klok = her.klok; her2.herstel(toestelStaat(her2.t).profiel);
  const sleutels = Array.from(x.w.opzij.keys()); log.push('tweede:' + toestelStaat(her2.t).opzij + ':' + (new Set(sleutels).size === sleutels.length) + ':' + sleutels.map((k) => k.replace(/^\d+/, 'B')).join());
  return gelijk(log.join(' | '), 'klaar:bestand:geen:verzegeld: | geen:staat,geen:staat,gebruik,gebruik,gebruik,gebruik,gebruik | daarna:herstel | zonder waarde:gebruik | uitval:falsetrue{"nr":3} | opnieuw:true02:B:verzegeld:3={"nr":3,"tekst":"oud"};B:wachtrij:77={"reden":"x","ruw":["oud werk"]} | lezer:[]{"nr":3,"tot":3,"etag":ETAG} | tweede:3:true:B:verzegeld:3,B:wachtrij:77,B:wachtrij:500');
});
controle('herstel na willekeurige schade (AR17, eigenschap j): twee toestellen werken, de opslag van een van beide raakt op een willekeurige plek beschadigd en wordt hersteld, soms met een uitval ertussen; daarna tonen beide hetzelfde; elk item dat getikt is en waarvan de regel las staat er; wat opzij staat is letterlijk wat er in de opslag stond', () => {
  const r = toeval(ZAAD + 11), tel = { herstel: 0, opzij: 0, uitval: 0, stappen: 0, zonderToestel: 0 };
  for (let sessie = 0; sessie < 40; sessie++) {
    const d = drive(), maak = (profiel) => { const w = winkel(); w.drive = d; const o = { w, profiel, v: null, klok: KT + (profiel === P1 ? 0 : 400) }; o.v = venster(w, { profiel }); o.v.klok = o.klok; o.v.metId = true; o.v.open(); return o; };
    const ts = [maak(P1), maak(P2)], getikt = [], waar = () => 'ZAAD=' + ZAAD + ' sessie ' + sessie + ': '; let id = 0;
    const laad = (o) => { const klok = o.v.klok, k = { profiel: o.w.staat.get('profiel'), venster: 'vl' + (++vensterNr) }, i = o.w.inhoud(), u = toestelLaad(i, typeof k.profiel === 'string' ? k : Object.assign(k, { profiel: o.profiel }));
      const v = venster(o.w, { profiel: k.profiel }); v.klok = klok; v.metId = true; if (!ZONDER_REF) v.r = REF.toestelLaad(kopie(i), k).toestel; if (u.toestel) { o.w.voer(u.schrijf); v.t = u.toestel; } o.v = v; return !!u.toestel; };
    for (let stap = 0; stap < 60; stap++) {
      const o = r.uit(ts), k = r.tot(14); tel.stappen++;
      if (k < 3) { const nw = 'y' + String(++id).padStart(3, '0'); getikt.push(nw); o.v.tik([nieuw(nw)]); }
      else if (k < 8) o.v.stuur();
      else if (k < 12) o.v.ronde();
      else if (stap > 10 && stap < 50) {
        /* Schade: een record in de laag, een regel van de wachtrij, het verzegelde bestand of de staat. */
        const soort = r.uit(['laag', 'wachtrij', 'verzegeld', 'staat']), w = o.w, oudeId = w.staat.get('profiel');
        if (soort === 'laag' && w.laag.size) w.laag.set(r.uit(Array.from(w.laag.keys())), 'kapot');
        else if (soort === 'wachtrij' && w.wachtrij.size) { const nrs = Array.from(w.wachtrij.keys()).sort((p, q) => p - q), n = r.tot(nrs.length), was = w.wachtrij.get(nrs[n]); w.wachtrij.set(nrs[n], { kapot: was }); }
        else if (soort === 'verzegeld' && w.verzegeld.size) w.verzegeld.set('bestand', { kapot: w.verzegeld.get('bestand') });
        else if (soort === 'staat') w.staat.set(r.uit(['gezien', 'volgend', 'laatsteEigen']), 'x');
        else continue;
        const heeft = laad(o); if (!heeft) tel.zonderToestel++;
        for (let poging = 0; poging < 12; poging++) {
          const p = heeft || poging ? (o.v.t ? toestelVerstuurPlan(o.v.t, { klok: o.v.klok, vers: true }).stap : 'herstel') : 'herstel';
          if (p !== 'herstel' && p !== 'bestand' && p !== 'nieuweId') break;
          if (p !== 'herstel') { o.v.stuur(); continue; }
          const echt = w.voer, valt = r() < 0.25; w.voer = valt ? (x) => x === null : echt; const ok = o.v.herstel(typeof oudeId === 'string' ? oudeId : null); w.voer = echt;
          if (!ok) { tel.uitval++; laad(o); continue; }
          tel.herstel++; break;
        }
      }
      o.klok = o.v.klok;
    }
    for (let n = 0; n < 14; n++) for (const o of ts) { if (!o.v.t) return waar() + 'een toestel zonder toestel aan het eind'; o.v.stuur(); o.v.ronde(); }
    for (const o of ts) if (o.v.stap.stap !== 'niets') return waar() + 'aan het eind niet klaar: ' + o.v.stap.stap;
    const [a, b] = ts.map((o) => zicht(o.v.t)); if (a !== b) return waar() + 'de twee toestellen tonen iets anders';
    /* Elk getikt item staat er, of staat letterlijk opzij (in een regel of een bestand dat niet las). */
    const opzij = ts.map((o) => JSON.stringify(Array.from(o.w.opzij.values()))).join().replace(/\\+"/g, '"');
    for (const x of getikt) if (a.indexOf(x + '{') === -1 && opzij.indexOf('"id":"' + x + '"') === -1) return waar() + x + ' is nergens te zien en staat niet opzij';
    for (const o of ts) { tel.opzij += o.w.opzij.size; if (o.w.apart.size) return waar() + 'er staat nog iets apart'; }
  }
  if (process.env.METING) console.log('      meting: herstel ' + JSON.stringify(tel));
  return tel.herstel > 40 && tel.uitval > 5 && tel.opzij > 10 && tel.zonderToestel > 5 ? true : 'te weinig gevallen: ' + JSON.stringify(tel);
});

/* == Fouten en grenzen == */
controle('verkeerd gebruik (AR4, AR7): iets dat geen toestel is, een tik zonder verzoek, ophalen zonder rij en bevestigen zonder verzegeld bestand zijn `gebruik`; overnemen zonder kenmerk van het venster ook; een fout van de kern in een tik gaat door en laat het toestel zoals het was', () => {
  const w = winkel(), v = venster(w); v.open(); v.tik([nieuw('abc')]);
  const voor = zicht(v.t), voorW = w.tekst(), fouten = [soort(() => toestelTik({}, { handelingen: [nieuw('abd')], klok: KT })), soort(() => toestelStaat(null)), soort(() => toestelBeeld(5)), soort(() => toestelTik(v.t, null)), soort(() => toestelOpgehaald(v.t, 'x')),
    soort(() => toestelBevestigd(v.t)), soort(() => toestelTik(v.t, { handelingen: [{ a: 'zet', id: 'abc', v: 'kleur', w: 'geen kleur' }], klok: KT })), soort(() => toestelTik(v.t, { handelingen: [], klok: KT })), soort(() => toestelSamenstel(v.t, null)), soort(() => toestelOphaalPlan(v.t, null, [])), soort(() => toestelOphaalPlan(v.t, [], null)), soort(() => toestelOpgehaald(v.t, { wijzers: [] })), soort(() => toestelOpgehaald(v.t, { bestanden: [] })), soort(() => toestelOpgehaald(v.t, null)), soort(() => toestelLaad(null, VB)), soort(() => toestelLaad([], { profiel: P1, venster: 'vb' })), soort(() => toestelLaad(w.inhoud(), {})), soort(() => toestelLaad(w.inhoud(), { venster: '' })), soort(() => toestelLaad(w.inhoud(), { venster: 5 }))];
  return gelijk([fouten.join(), zicht(v.t) === voor, w.tekst() === voorW, v.tik([nieuw('abd')]), toestelStaat(v.t).wachtend].join(' '), 'gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik true true true 2');
});
/* == Beginnen vanaf de basis bij een grote achterstand (BM1) == */
controle('het plan zegt hoe ver het toestel achterloopt en of beginnen vanaf de basis loont (BM1): achter is wat er in totaal nog komt (de wijzer van deze ronde telt, anders wat onthouden is), los van de grens per ronde en de tussenstop; start alleen als er een vergelijking openstaat waar het toestel naartoe leest, achter boven de 300 is en er na de basis 300 of minder overblijft; een profiel buiten de snede telt heel mee in wat overblijft', () => {
  const uit = [], proef = (naam, weten, snede, metWijzer) => {
    const x = tweeOpEenDrive(), a = x.a, b = x.b, d = x.wa.drive; a.tik([nieuw('aca')]); stuurAlles(a); a.indeel(); const k1 = SK.basisKopLees(basisVan(a, null).kop).kop;
    const c = derde(x, P3); c.tik([nieuw('cca')]); stuurAlles(c);
    for (const [profiel, nr, tot] of weten) x.wb.gelezen.set(profiel, { nr, tot, etag: 'oud' });
    b.open();
    const u = snede ? kopVan(b, { kop: Object.assign({}, k1, { snede }), hash: 'c'.repeat(64) }) : { stand: { stand: '-' } };
    const wijzers = metWijzer ? [Object.assign(d.wijzer(P1), { ruw: Object.assign(d.wijzer(P1).ruw, { nr: metWijzer }) })] : [];
    const p = beide('het ophaalplan', () => toestelOphaalPlan(b.t, d.lijst(), wijzers), () => REF.toestelOphaalPlan(b.r, kopie(d.lijst()), kopie(wijzers)), () => null, () => null);
    uit.push(naam + ': ' + (u.stand.stand || u.stand) + ' achter ' + p.achter + ' start ' + p.start + ' haalt ' + p.bestanden.length + (Object.isFrozen(p) ? '' : ' LOS')); };
  proef('geen basis', [[P1, 0, 500]], null);
  proef('301 achter, 300 over', [[P1, 0, 301]], [[P1, 1]]);
  proef('300 achter', [[P1, 0, 300]], [[P1, 1]]);
  proef('301 over', [[P1, 0, 602]], [[P1, 301]]);
  proef('300 over', [[P1, 0, 602]], [[P1, 302]]);
  proef('al een eind gelezen', [[P1, 250, 602]], [[P1, 302]]);
  proef('derde buiten de snede, 301', [[P1, 0, 301], [P3, 0, 301]], [[P1, 301]]);
  proef('derde buiten de snede, 300', [[P1, 0, 301], [P3, 0, 300]], [[P1, 301]]);
  proef('derde in de snede', [[P1, 0, 301], [P3, 0, 301]], [[P1, 301], [P3, 200]]);
  proef('de snede belooft meer dan de wijzer', [[P1, 0, 700], [P3, 0, 0]], [[P1, 100], [P3, 400]]);
  proef('op de snede', [[P1, 5, 500]], [[P1, 5]]);
  proef('voorbij de snede', [[P1, 9, 500]], [[P1, 5]]);
  proef('de wijzer van deze ronde telt', [[P1, 0, 10]], [[P1, 150]], 400);
  proef('de wijzer van deze ronde, lager', [[P1, 0, 400]], [[P1, 5]], 200);
  return gelijk(uit.join(' | '), 'geen basis: - achter 500 start false haalt 200 | 301 achter, 300 over: lezen achter 301 start true haalt 1 | 300 achter: lezen achter 300 start false haalt 1 | 301 over: lezen achter 602 start false haalt 200 | 300 over: lezen achter 602 start true haalt 200 | al een eind gelezen: lezen achter 352 start true haalt 52 | derde buiten de snede, 301: lezen achter 602 start false haalt 200 | derde buiten de snede, 300: lezen achter 601 start true haalt 200 | derde in de snede: lezen achter 602 start true haalt 200 | de snede belooft meer dan de wijzer: lezen achter 700 start false haalt 100 | op de snede: hier achter 495 start false haalt 200 | voorbij de snede: voorbij achter 491 start false haalt 200 | de wijzer van deze ronde telt: lezen achter 400 start true haalt 150 | de wijzer van deze ronde, lager: lezen achter 200 start false haalt 5');
});

/* == Een logbestand dat is opgeruimd (BQ) == */
controle('een opgeruimd logbestand (BQ): kan een bestand niet terwijl de basis waar het toestel naartoe leest het dekt, dan zegt het antwoord van het ophalen dat er een gat is; ligt het bestand voorbij de snede, staat er geen vergelijking open of mist er niets, dan niet', () => {
  const uit = [], proef = (naam, mist, snede) => {
    const x = tweeOpEenDrive(), a = x.a, b = x.b, d = x.wa.drive; for (let i = 1; i <= 4; i++) { a.tik([nieuw('ac' + i)]); stuurAlles(a); } a.indeel(); const k1 = SK.basisKopLees(basisVan(a, null).kop).kop;
    const c = derde(x, P3); c.tik([nieuw('cca')]); stuurAlles(c); x.wb.gelezen.set(P3, { nr: 1, tot: 1, etag: 'e' }); b.open();
    if (mist > 0) d.logs.get(P1)[mist - 1] = null; else if (mist < 0) d.kapot.add(P1 + '/' + (-mist));
    const u = snede ? kopVan(b, { kop: Object.assign({}, k1, { snede }), hash: 'c'.repeat(64) }) : { stand: '-' };
    b.ronde(); const eerste = b.laatste; b.ronde();
    uit.push(naam + ': ' + u.stand + ' gelezen ' + (x.wb.gelezen.get(P1) || { nr: 0 }).nr + ' gat ' + eerste.gat.map((g) => g.profiel.slice(0, 1) + g.nr).join() + ' gemeld ' + eerste.gemeld.map((g) => g.reden + g.nr).join() + ' daarna ' + standVan(b) + ' gat ' + b.laatste.gat.map((g) => g.profiel.slice(0, 1) + g.nr).join() + (Object.isFrozen(eerste) && Object.isFrozen(eerste.gat) ? '' : ' LOS')); };
  proef('bestand 2 mist, de snede dekt het precies', 2, [[P1, 2], [P3, 1]]);
  proef('bestand 2 mist, de snede dekt meer', 2, [[P1, 4], [P3, 1]]);
  proef('bestand 1 mist: geen vordering, de vergelijking vervalt', 1, [[P1, 4], [P3, 1]]);
  proef('bestand 3 mist, voorbij de snede terwijl het toestel leest', 3, [[P1, 2], [P3, 5]]);
  proef('bestand 2 mist, geen basis', 2, null);
  proef('bestand 1 mist, de snede noemt het profiel niet', 1, [[P3, 5]]);
  proef('niets mist', 0, [[P1, 4], [P3, 1]]);
  /* Een bestand dat er staat maar niet leest (de hash klopt niet) is geen gat. */
  proef('bestand 2 is kapot', -2, [[P1, 4], [P3, 1]]);
  return gelijk(uit.join(' | '), 'bestand 2 mist, de snede dekt het precies: lezen gelezen 1 gat a2 gemeld ontbreekt2 daarna geen1 gat a2 | bestand 2 mist, de snede dekt meer: lezen gelezen 1 gat a2 gemeld ontbreekt2 daarna geen1 gat a2 | bestand 1 mist: geen vordering, de vergelijking vervalt: lezen gelezen 0 gat a1 gemeld ontbreekt1 daarna geen1 gat  | bestand 3 mist, voorbij de snede terwijl het toestel leest: lezen gelezen 2 gat  gemeld  daarna geen1 gat  | bestand 2 mist, geen basis: - gelezen 1 gat  gemeld ontbreekt2 daarna geen0 gat  | bestand 1 mist, de snede noemt het profiel niet: lezen gelezen 0 gat  gemeld ontbreekt1 daarna geen1 gat  | niets mist: lezen gelezen 4 gat  gemeld  daarna geen1 gat  | bestand 2 is kapot: lezen gelezen 1 gat  gemeld hash2 daarna geen1 gat ');
});

/* == Twee feiten voor het scherm (BN) == */
controle('de twee feiten voor het scherm (BN): de toestellen verschillen als twee bases achter elkaar anders waren of de controle twee pogingen achter elkaar iets vond; één keer is geen melding en gelijk wist beide tellers; een basis maken lukt niet als er een reeks mislukte pogingen loopt waarvan de laatste zeven dagen of meer na de eerste was; één mislukking en dan een week dicht is geen melding', () => {
  const x = tweeOpEenDrive(), a = x.a, uit = [], D7 = 7 * 86400000, T0 = 1767312000000;
  const feiten = (v) => { const u = beide('de feiten van de basis', () => toestelBasisFeiten(v.t), () => REF.toestelBasisFeiten(v.r), () => null, () => null); return (u.verschil ? 'verschil' : '-') + '/' + (u.luktNiet ? 'luktNiet' : '-') + (Object.isFrozen(u) ? '' : 'LOS'); };
  const met = (namen) => { for (const n of ['basisAndersKeer', 'basisControleKeer', 'basisMis', 'basisPoging']) x.wa.staat.delete(n); for (const [n, w] of namen) x.wa.staat.set(n, w); a.open(); return feiten(a); };
  uit.push('niets: ' + met([]), 'anders 1: ' + met([['basisAndersKeer', 1]]), 'anders 2: ' + met([['basisAndersKeer', 2]]), 'anders 5: ' + met([['basisAndersKeer', 5]]));
  uit.push('controle 1: ' + met([['basisControleKeer', 1]]), 'controle 2: ' + met([['basisControleKeer', 2]]), 'elk 1: ' + met([['basisAndersKeer', 1], ['basisControleKeer', 1]]));
  uit.push('reeks van net geen 7 dagen: ' + met([['basisMis', T0], ['basisPoging', T0 + D7 - 1]]), 'precies 7: ' + met([['basisMis', T0], ['basisPoging', T0 + D7]]), 'één mislukking: ' + met([['basisMis', T0], ['basisPoging', T0]]));
  uit.push('geen reeks, oude poging: ' + met([['basisPoging', T0 + 9 * D7]]), 'poging voor het begin: ' + met([['basisMis', T0 + 9 * D7], ['basisPoging', T0]]), 'alle twee: ' + met([['basisMis', 5], ['basisPoging', T0], ['basisAndersKeer', 2]]));
  { const l = venster(x.wa); l.open(true); uit.push('alleen lezen: ' + (toestelBasisFeiten(l.t).verschil ? 'verschil' : '-')); }
  uit.push('gebruik: ' + [() => toestelBasisFeiten(), () => toestelBasisFeiten({})].map((f) => { try { f(); return 'ok'; } catch (e) { return e.soort || 'fout'; } }).join());
  /* De echte weg: één mislukte poging en dan een week dicht is geen melding; mislukt de volgende poging ook, dan wel. */
  { const z = tweeOpEenDrive(), v = z.a, poging = (klok) => { const k = { klok, uitkomst: 'mislukt', reden: 'netwerk' }; v.w.voer(beide('een poging', () => toestelBasisPoging(v.t, k), () => REF.toestelBasisPoging(v.r, kopie(k)), () => v.t, () => v.r).schrijf); };
    poging(T0); const na1 = feiten(v); v.open(); const naWeek = feiten(v); poging(T0 + D7 + 5); uit.push('de echte weg: ' + na1 + ' ' + naWeek + ' ' + feiten(v)); }
  /* Gelijk wist beide tellers; anders alleen de zijne niet. */
  { const y = tweeOpEenDrive(); y.a.tik([nieuw('aca')]); stuurAlles(y.a); y.b.ronde(); y.a.indeel(); const t1 = basisVan(y.a, null).kop, k1 = SK.basisKopLees(t1).kop;
    const tellers = () => (y.wb.staat.get('basisAndersKeer') || 0) + '/' + (y.wb.staat.get('basisControleKeer') || 0);
    y.wb.staat.set('basisControleKeer', 2); y.wb.staat.set('basisAndersKeer', 1); y.b.open(); kopVan(y.b, { kop: k1, hash: sha(t1) }); uitkomstVan(y.b, { nr: 1, uitkomst: 'overslaan' }); const na1 = tellers();
    const k2 = Object.assign({}, k1, { nr: 2, vorig: sha(t1) }); kopVan(y.b, { kop: k2, hash: 'd'.repeat(64) }); uitkomstVan(y.b, { nr: 2, uitkomst: 'anders' }); const na2 = tellers();
    const k3 = Object.assign({}, k1, { nr: 3, vorig: 'd'.repeat(64) }); kopVan(y.b, { kop: k3, hash: 'e'.repeat(64) }); uitkomstVan(y.b, { nr: 3, uitkomst: 'gelijk' });
    uit.push('tellers: overslaan ' + na1 + ' anders ' + na2 + ' gelijk ' + tellers()); }
  return gelijk(uit.join(' | '), 'niets: -/- | anders 1: -/- | anders 2: verschil/- | anders 5: verschil/- | controle 1: -/- | controle 2: verschil/- | elk 1: -/- | reeks van net geen 7 dagen: -/- | precies 7: -/luktNiet | één mislukking: -/- | geen reeks, oude poging: -/- | poging voor het begin: -/- | alle twee: verschil/luktNiet | alleen lezen: verschil | gebruik: gebruik,gebruik | de echte weg: -/- -/- -/luktNiet | tellers: overslaan 1/2 anders 2/2 gelijk 0/0');
});

/* == Opruimen: het toestel rekent uit wat weg mag (BO) == */
controle('opruimen, het rekenwerk (BO): er mag alleen opgeruimd worden als twee toestellen voor een basis instaan en dit toestel sindsdien niets anders vond, hooguit één keer per dag; de grens is de jongste nagekeken kop van minstens dertig dagen oud; het plan noemt per id de logbestanden vanaf waar het was tot de snede, nooit verder dan het toestel zelf verwerkte en hooguit 300; wat weg is schuift de grens aaneengesloten op; na herstel hoort de oude id bij de eigen vroegere ids en telt zijn wijzer niet als een ander', () => {
  const x = tweeOpEenDrive(), a = x.a, b = x.b, uit = [], D = 86400000, T0 = 1767312000000;
  for (let i = 0; i < 5; i++) { a.tik([nieuw('ac' + i)]); stuurAlles(a); } b.ronde(); b.tik([nieuw('bca')]); stuurAlles(b); b.tik([nieuw('bcb')]); stuurAlles(b); a.ronde();
  const met = (namen) => { for (const n of ['basisNr', 'basisBevestigd', 'basisAnderC', 'basisAnders', 'ruimTijd', 'ruimTot', 'gestopt']) x.wa.staat.delete(n); for (const [n, w] of namen) x.wa.staat.set(n, w); a.open(); };
  const nodig = (klok) => { const k = { klok }, u = beide('is opruimen nodig', () => toestelRuimNodig(a.t, k), () => REF.toestelRuimNodig(a.r, kopie(k)), () => null, () => null); return (u.nodig ? 'ja' : 'nee') + u.nagekeken + (Object.isFrozen(u) ? '' : 'LOS'); };
  const grens = (koppen) => { const k = { koppen }, u = beide('de grens van het opruimen', () => toestelRuimGrens(a.t, k), () => REF.toestelRuimGrens(a.r, kopie(k)), () => null, () => null); return u.nr + (Object.isFrozen(u) ? '' : 'LOS'); };
  /* De lijst van de koppen: nr 2 is de jongste nagekeken kop van dertig dagen oud (nagekeken is 2 of 3), nr 9 de jongste. */
  const KOPPEN = [{ nr: 1, tijd: T0 - 50 * D }, { nr: 2, tijd: T0 - 30 * D }, { nr: 9, tijd: T0 }];
  const plan = (snede, nr, koppen) => { const k = { koppen: koppen || KOPPEN, kop: { nr: nr === undefined ? 2 : nr, snede } }, u = beide('het plan van het opruimen', () => toestelRuimPlan(a.t, k), () => REF.toestelRuimPlan(a.r, kopie(k)), () => null, () => null); return u; };
  const kort = (u) => u.bestanden.map((e) => e.profiel.slice(0, 1) + e.nr).join() + (Object.isFrozen(u) && Object.isFrozen(u.bestanden) ? '' : ' LOS');
  const gedaan = (klok, weg) => { const k = { klok, weg }, u = beide('opgeruimd', () => toestelRuimGedaan(a.t, k), () => REF.toestelRuimGedaan(a.r, kopie(k)), () => a.t, () => a.r); x.wa.voer(u.schrijf); return (x.wa.staat.get('ruimTot') || '-') + '@' + (x.wa.staat.get('ruimTijd') - T0); };
  /* Nodig: twee toestellen staan ervoor in; anders gevonden: nee; één keer per dag. */
  met([]); uit.push('geen basis: ' + nodig(T0));
  met([['basisNr', 3], ['basisBevestigd', 3]]); uit.push('alleen zelf: ' + nodig(T0)); met([['basisNr', 3], ['basisAnderC', 3]]); uit.push('alleen een ander: ' + nodig(T0));
  met([['basisNr', 3], ['basisBevestigd', 3], ['basisAnderC', 2]]); uit.push('beide: ' + nodig(T0)); met([['basisNr', 3], ['basisBevestigd', 2], ['basisAnderC', 7]]); uit.push('ander hoger: ' + nodig(T0));
  met([['basisNr', 3], ['basisBevestigd', 3], ['basisAnderC', 3], ['basisAnders', 3]]); uit.push('anders gevonden: ' + nodig(T0));
  met([['basisNr', 3], ['basisBevestigd', 3], ['basisAnderC', 3], ['ruimTijd', T0 - D + 1]]); uit.push('net geen dag: ' + nodig(T0) + ' een dag: ' + nodig(T0 + 1) + ' klok terug: ' + nodig(T0 - 5 * D));
  met([['basisNr', 3], ['basisBevestigd', 3], ['basisAnderC', 3], ['gestopt', 2]]); uit.push('gestopt: ' + nodig(T0));
  met([['basisNr', 3], ['basisBevestigd', 3], ['basisAnderC', 3], ['ruimTijd', T0 - D + 5000], ['correctie', 4999]]); const c1 = nodig(T0); x.wa.staat.set('correctie', 5000); a.open(); uit.push('met de correctie: ' + c1 + ' ' + nodig(T0)); x.wa.staat.set('correctie', 0);
  { const y = tweeOpEenDrive(); y.wa.staat.set('basisNr', 3); y.wa.staat.set('basisBevestigd', 3); y.wa.staat.set('basisAnderC', 3); y.a.open(); const voor = toestelRuimNodig(y.a.t, { klok: T0 }).nodig; y.wa.laag.set('aca', { kapot: true }); y.a.open();
    uit.push('iets apart: ' + voor + ' ' + toestelStaat(y.a.t).apart + ' ' + toestelRuimNodig(y.a.t, { klok: T0 }).nodig); }
  met([['basisNr', 3], ['basisBevestigd', 3], ['basisAnderC', 2]]);
  { const l = venster(x.wa); l.open(true); uit.push('alleen lezen: ' + toestelRuimNodig(l.t, { klok: T0 }).nodig + ' ' + foutSoort(() => toestelRuimPlan(l.t, { koppen: [], kop: { nr: 1, snede: [] } })) + ' ' + foutSoort(() => toestelRuimGedaan(l.t, { klok: T0, weg: [] })) + ' grens ' + toestelRuimGrens(l.t, { koppen: [{ nr: 1, tijd: 5 }, { nr: 8, tijd: T0 }] }).nr); }
  /* De grens: nagekeken is hier 2. Dertig dagen is dertig dagen ouder dan de jongste kop van de lijst. */
  const J = { nr: 9, tijd: T0 };
  uit.push('grens: ' + [grens([]), grens([J, { nr: 1, tijd: T0 - 31 * D }]), grens([{ nr: 1, tijd: T0 - 31 * D }, J, { nr: 2, tijd: T0 - 30 * D }]), grens([J, { nr: 2, tijd: T0 - 30 * D + 1 }, { nr: 1, tijd: T0 - 40 * D }]),
    grens([J, { nr: 3, tijd: T0 - 90 * D }]), grens([{ nr: 2, tijd: T0 - 40 * D }]), grens([{ nr: 2, tijd: T0 - 40 * D }, { nr: 1, tijd: T0 - 80 * D }]), grens([J, { nr: 2, tijd: T0 - 40 * D }, null, 'x', { nr: 0, tijd: 1 }, { nr: 1.5, tijd: 1 }, { nr: 1, tijd: -1 }]),
    grens([{ nr: 2, tijd: 0 }, { nr: 5, tijd: 30 * D }]), grens([{ nr: 2, tijd: 1 }, { nr: 5, tijd: 30 * D }]), grens([J, { nr: '2', tijd: 1 }]), grens([J, { nr: 2, tijd: '1' }]), grens([{ nr: 2, tijd: 5 }, { nr: 'x', tijd: T0 * 9 }])].join());
  /* Het plan: a is P1 (5 eigen bestanden bevestigd) en las er 2 van P2. */
  uit.push('plan: ' + kort(plan([[P1, 4], [P2, 9]])) + ' | leeg: ' + kort(plan([])) + ' | onbekende id: ' + kort(plan([[P3, 4]])) + ' | voorbij eigen: ' + kort(plan([[P1, 99]]))
    + ' | niet de kop van de grens: ' + [kort(plan([[P1, 4]], 1)), kort(plan([[P1, 4]], 9)), kort(plan([[P1, 4]], 0)), kort(plan([[P1, 4]], 2, [])), kort(plan([[P1, 4]], 2, [{ nr: 2, tijd: T0 - 5 * D }, { nr: 9, tijd: T0 }]))].join('/'));
  uit.push('gedaan: ' + gedaan(T0, [{ profiel: P1, nr: 1 }, { profiel: P1, nr: 2 }, { profiel: P1, nr: 4 }, { profiel: P2, nr: 1 }]) + ' > plan ' + kort(plan([[P1, 4], [P2, 9]])) + ' > ' + gedaan(T0 + 5, [{ profiel: P1, nr: 3 }])
    + ' > ' + gedaan(T0 + 9, []) + ' > met de correctie ' + (() => { x.wa.staat.set('correctie', 700); a.open(); const u = gedaan(T0 + 9, []); x.wa.staat.set('correctie', 0); a.open(); return u; })() + ' > ' + gedaan(T0 + 10, [{ profiel: P1, nr: 4 }, { profiel: P1, nr: 4 }, { profiel: P3, nr: 2 }, { profiel: P2, nr: 2 }, { profiel: P2, nr: 3 }, { profiel: P3, nr: 1 }]) + ' > plan ' + kort(plan([[P1, 5], [P2, 9]])) + ' nodig ' + nodig(T0 + 10));
  x.wa.gelezen.set(P2, { nr: 400, tot: 400, etag: 'e' }); x.wa.staat.delete('ruimTot'); a.open(); { const u = plan([[P1, 5], [P2, 400]]); uit.push('veel: ' + u.bestanden.length + ' ' + u.bestanden[0].profiel.slice(0, 1) + u.bestanden[0].nr + ' ' + u.bestanden[5].profiel.slice(0, 1) + u.bestanden[5].nr + ' ' + u.bestanden[299].nr); }
  x.wa.staat.set('ruimTot', 'rommel'); a.open(); uit.push('ruimTot leest niet: ' + kort(plan([[P1, 2]]))); x.wa.staat.set('ruimTot', '[["' + P1 + '",0]]'); a.open(); uit.push('ruimTot met nr 0: ' + kort(plan([[P1, 2]])));
  uit.push('gebruik: ' + [() => toestelRuimNodig(a.t), () => toestelRuimNodig(a.t, { klok: -1 }), () => toestelRuimGrens(a.t), () => toestelRuimGrens(a.t, { koppen: 5 }), () => toestelRuimPlan(a.t), () => toestelRuimPlan(a.t, { koppen: [], kop: { nr: 2, snede: [[P1, 0]] } }), () => toestelRuimPlan(a.t, { koppen: [], kop: { nr: 2, snede: [[P2, 1], [P1, 1]] } }),
    () => toestelRuimPlan(a.t, { kop: { nr: 2, snede: [] } }), () => toestelRuimPlan(a.t, { koppen: [], kop: { nr: 1.5, snede: [] } }), () => toestelRuimPlan(a.t, { koppen: [] }),
    () => toestelRuimGedaan(a.t, { klok: 5 }), () => toestelRuimGedaan(a.t, { weg: [] }), () => toestelRuimGedaan(a.t, { klok: 5, weg: [{ profiel: P1, nr: 0 }] }), () => toestelRuimGedaan(a.t, { klok: 5, weg: [{ profiel: 'x', nr: 1 }] }), () => toestelRuimGedaan(a.t, { klok: 5, weg: [null] })].map(foutSoort).join());
  /* Herstel: de oude id hoort bij de eigen vroegere ids, tot waar er opgeruimd is blijft, de tijd begint opnieuw; de wijzer van de oude id telt niet als een ander, die van een echt ander wel. */
  { const y = tweeOpEenDrive(), d = y.wa.drive; y.a.tik([nieuw('aca')]); stuurAlles(y.a); y.b.tik([nieuw('bca')]); stuurAlles(y.b); y.b.ronde(); y.wb.staat.set('ruimTot', '[["' + P1 + '",1]]'); y.wb.staat.set('ruimTijd', 77); y.b.open();
    y.b.herstel(P2); const na1 = [y.wb.staat.get('eigenOud'), y.wb.staat.get('ruimTot'), y.wb.staat.get('ruimTijd')].join(' '), id1 = toestelStaat(y.b.t).profiel; y.b.herstel(id1); const na2 = y.wb.staat.get('eigenOud');
    d.wijzers.set(P2, { etag: 'x1', ruw: { nr: 1, t: 1, b: 8, c: 7 } }); d.wijzers.set(P1, { etag: 'x2', ruw: { nr: 1, t: 1, b: 4, c: 3 } }); y.b.ronde();
    const zei1 = y.wb.staat.get('basisGezien') + '/' + (y.wb.staat.get('basisAnderC') || 0); d.wijzers.set(P2, { etag: 'x1b', ruw: { nr: 1, t: 1, b: 8, c: 7 } }); d.wijzers.set(P1, { etag: 'x2b', ruw: { nr: 1, t: 1, b: 4, c: 3 } }); y.b.ronde();
    uit.push('herstel: ' + na1 + ' > ' + na2 + ' > een ander zei de eerste keer ' + zei1 + ' en na een verandering ' + y.wb.staat.get('basisGezien') + '/' + y.wb.staat.get('basisAnderC'));
    /* Een wijzer die niet veranderde (bij openen leest het verkeer ze allemaal opnieuw) telt niet, ook niet met een andere inhoud; en na een begin vanaf een basis (eTag leeg) telt de eerste keer niet. */
    { const zelfde = { wijzers: [{ profiel: P1, etag: 'x2b', ruw: { nr: 1, t: 1, b: 4, c: 6 } }], bestanden: [] }; y.wb.voer(beide('ophalen', () => toestelOpgehaald(y.b.t, zelfde), () => REF.toestelOpgehaald(y.b.r, kopie(zelfde)), () => y.b.t, () => y.b.r).schrijf); const na = y.wb.staat.get('basisAnderC');
      y.wb.gelezen.set(P1, { nr: 1, tot: 1, etag: '' }); y.b.open(); d.wijzers.set(P1, { etag: 'x2c', ruw: { nr: 1, t: 1, b: 4, c: 8 } }); y.b.ronde(); const leeg = y.wb.staat.get('basisAnderC'); d.wijzers.set(P1, { etag: 'x2d', ruw: { nr: 1, t: 1, b: 4, c: 8 } }); y.b.ronde();
      uit.push('zelfde eTag: ' + na + ' lege eTag: ' + leeg + ' daarna: ' + y.wb.staat.get('basisAnderC')); }
    { const z = tweeOpEenDrive(); z.wa.staat.set('eigenOud', 'rommel'); z.a.open(); z.a.herstel(P1); const r1 = z.wa.staat.get('eigenOud'); z.wa.staat.set('eigenOud', JSON.stringify(Array.from({ length: 50 }, (q, n) => 'q' + String(n).padStart(7, '0')))); z.a.open(); const id = toestelStaat(z.a.t).profiel; z.a.herstel(id);
      const r2 = z.wa.staat.get('eigenOud'); z.wa.staat.set('eigenOud', JSON.stringify(Array.from({ length: 49 }, (q, n) => 'q' + String(n).padStart(7, '0')))); z.a.open(); const id2 = toestelStaat(z.a.t).profiel; z.a.herstel(id2); const r3 = JSON.parse(z.wa.staat.get('eigenOud'));
      z.a.herstel(); uit.push('niet meer te zeggen: leest niet ' + r1 + ' te veel ' + r2 + ' vijftig mag ' + r3.length + (r3[49] === id2) + ' en dan weer te veel ' + z.wa.staat.get('eigenOud'));
      const q = tweeOpEenDrive(); q.wa.staat.set('profiel', 'x'); q.a.herstel(); uit.push('de oude id klopt niet: ' + q.wa.staat.get('eigenOud')); }
    /* Een nieuwe id (AR16): ook dan hoort de oude id bij de eigen vroegere ids. */
    { const z = tweeOpEenDrive(), dz = z.wa.drive; z.a.tik([nieuw('aca')]); stuurAlles(z.a); z.wa.staat.set('gestopt', 1); z.wa.staat.set('gestoptReden', 'bestand'); z.a.open(); const k = { profiel: 'nnnnnnn9', hoogste: 1, etag: dz.wijzers.get(P1).etag };
      z.wa.voer(beide('een nieuwe id', () => toestelNieuweId(z.a.t, k), () => REF.toestelNieuweId(z.a.r, kopie(k)), () => z.a.t, () => z.a.r).schrijf); dz.wijzers.set(P1, { etag: 'y1', ruw: { nr: 1, t: 1, b: 6, c: 5 } }); z.a.ronde();
      uit.push('nieuwe id: ' + z.wa.staat.get('eigenOud') + ' een ander zei ' + (z.wa.staat.get('basisGezien') || 0) + '/' + (z.wa.staat.get('basisAnderC') || 0)); }
    y.wb.staat.set('eigenOud', 'rommel'); y.b.open(); d.wijzers.set(P1, { etag: 'x3', ruw: { nr: 1, t: 1, b: 8, c: 7 } }); y.b.ronde(); uit.push('eigenOud leest niet: ' + y.wb.staat.get('basisAnderC'));
    y.wb.staat.set('eigenOud', 5); y.wb.staat.set('ruimTot', 7); y.b.open(); d.wijzers.set(P1, { etag: 'x4', ruw: { nr: 1, t: 1, b: 9, c: 9 } }); y.b.ronde();
    uit.push('geen tekst: geladen ' + (toestelStaat(y.b.t).profiel !== '') + ' een ander zei ' + y.wb.staat.get('basisGezien') + '/' + y.wb.staat.get('basisAnderC') + ' plan ' + foutSoort(() => toestelRuimPlan(y.b.t, { koppen: [], kop: { nr: 1, snede: [[P1, 1]] } }))); }
  return gelijk(uit.join(' | '), 'geen basis: nee0 | alleen zelf: nee0 | alleen een ander: nee0 | beide: ja2 | ander hoger: ja2 | anders gevonden: nee0 | net geen dag: nee3 een dag: ja3 klok terug: ja3 | gestopt: nee3 | met de correctie: nee3 ja3 | iets apart: true 1 false | alleen lezen: false gebruik gebruik grens 1 | grens: 0,1,2,1,0,0,1,2,2,0,0,0,0 | plan: a1,a2,a3,a4,b1,b2 | leeg:  | onbekende id:  | voorbij eigen: a1,a2,a3,a4,a5 | niet de kop van de grens: //// | gedaan: [["aaaaaaa1",2],["bbbbbbb2",1]]@0 > plan a3,a4,b2 > [["aaaaaaa1",3],["bbbbbbb2",1]]@5 > [["aaaaaaa1",3],["bbbbbbb2",1]]@9 > met de correctie [["aaaaaaa1",3],["bbbbbbb2",1]]@709 > [["aaaaaaa1",4],["bbbbbbb2",2]]@10 > plan a5 nodig nee2 | veel: 300 a1 b1 295 | ruimTot leest niet: a1,a2 | ruimTot met nr 0: a1,a2 | gebruik: gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik,gebruik | herstel: ["bbbbbbb2"] [["aaaaaaa1",1]] 0 > ["bbbbbbb2","h0000289"] > een ander zei de eerste keer 4/0 en na een verandering 4/3 | zelfde eTag: 3 lege eTag: 3 daarna: 8 | niet meer te zeggen: leest niet ? te veel ? vijftig mag 50true en dan weer te veel ? | de oude id klopt niet: ? | nieuwe id: ["aaaaaaa1"] een ander zei 0/0 | eigenOud leest niet: 8 | geen tekst: geladen true een ander zei 9/8 plan geen fout');
});

controle('veel wachtend (AR9, besluit bij opslag deel 4): bij 1.999 wachtende regels is `veel` onwaar, bij 2.000 waar; een tik bij 2.000 wachtende regels schrijft nog steeds alleen zijn eigen regel', () => {
  const w = winkel(), v = venster(w); v.open();
  for (let i = 1; i <= 1999; i++) w.wachtrij.set(i, { nr: i, blok: 'b' + i, aantal: 1, klok: KT + i, gezien: 0, h: nieuw('m' + String(i).padStart(4, '0')) });
  w.staat.set('volgend', 2000);
  const l = venster(w); l.open(); const voor = toestelStaat(l.t), t = toestelTik(l.t, { handelingen: [nieuw('abc')], klok: KT + 5000 }), na = toestelStaat(l.t);
  return gelijk([voor.wachtend, voor.veel, na.wachtend, na.veel, opdrachtTekst(t.schrijf)].join(' '), '1999 false 2000 true 2 zet staat.volgend,wachtrij.2000 weg ');
});
controle('de vaste volgorde van een opdracht (AR2): staat in de volgorde van de staat, de laag op id, de wachtrij op nr als getal (10 na 9), apart op sleutel; gelezen op profiel; verandert er niets (niets opgehaald, een ronde zonder nieuws, of alleen een wijzer van een ongeldig profiel), dan is er geen opdracht', () => {
  const w = winkel(), v = venster(w); v.open();
  for (let i = 0; i < 9; i++) v.tik([nieuw('ab' + i)]);
  const tik = { handelingen: [nieuw('zzz'), nieuw('aaa'), nieuw('mmm')], klok: KT + 50000 }, t = toestelTik(v.t, tik); w.voer(t.schrijf);
  const s = toestelSamenstel(v.t, KT + 90000); w.voer(s.schrijf); const b = toestelBevestigd(v.t); w.voer(b.schrijf);
  if (v.r) { REF.toestelTik(v.r, kopie(tik)); REF.toestelSamenstel(v.r, KT + 90000); REF.toestelBevestigd(v.r); }
  v.haal([bestandVan(P2, [Object.assign(zet('zzz', 'fav', '1'), { h: KT + 5 }), Object.assign(zet('aaa', 'fav', '1'), { h: KT + 6 })]), bestandVan(P3, [Object.assign(zet('zzz', 'kleur', 'groen'), { h: KT + 7 })])]); const o = v.laatste;
  const leeg = { wijzers: [], bestanden: [] }, niets = [toestelOpgehaald(v.t, leeg).schrijf, (v.ronde(), v.laatste.schrijf), toestelOpgehaald(v.t, { wijzers: [{ profiel: 'X', etag: 'x', ruw: { nr: 4 } }], bestanden: [] }).schrijf].map(String).join();
  return gelijk([opdrachtTekst(t.schrijf), opdrachtTekst(s.schrijf), opdrachtTekst(b.schrijf), opdrachtTekst(o.schrijf), niets].join(' // '), '1 zet staat.volgend,wachtrij.10,wachtrij.11,wachtrij.12 weg  // 1 zet staat.laatsteEigen,staat.bestandNr,verzegeld.bestand weg wachtrij.1,wachtrij.2,wachtrij.3,wachtrij.4,wachtrij.5,wachtrij.6,wachtrij.7,wachtrij.8,wachtrij.9,wachtrij.10,wachtrij.11,wachtrij.12 // 1 zet laag.aaa,laag.ab0,laag.ab1,laag.ab2,laag.ab3,laag.ab4,laag.ab5,laag.ab6,laag.ab7,laag.ab8,laag.mmm,laag.zzz weg verzegeld.bestand // 1 zet staat.gezien,laag.aaa,laag.zzz,gelezen.bbbbbbb2,gelezen.ccccccc3 weg  // null,null,null');
});
controle('het blok Synctoestel is zuiver en gebruikt van de kern alleen wat die naar buiten geeft: geen DOM, opslag, klok, toeval of wachten; elke `SK.<naam>` staat onder "Geeft" van de Synckern; de lijst "Geeft" van het blok klopt met wat het teruggeeft', () => {
  const code = blok('Synctoestel').replace(/\/\*[\s\S]*?\*\//g, ''), geeftKern = ((/Geeft: ([\s\S]*?)\.\n/.exec(/\/\* == blok Synckern ==\n([\s\S]*?)\*\//.exec(html)[1]) || ['', ''])[1]).split(/[\s,]+/).filter(Boolean);
  const gebruikt = Array.from(new Set(Array.from(code.matchAll(/\bSK\.(\w+)/g)).map((m) => m[1]))), vreemd = gebruikt.filter((n) => geeftKern.indexOf(n) === -1);
  const verboden = code.match(/\b(document|window|indexedDB|localStorage|Date|Math\.random|fetch|await|async|setTimeout|crypto|navigator)\b/g) || [];
  const geeft = ((/Geeft: ([\s\S]*?)\.\n/.exec(/\/\* == blok Synctoestel ==\n([\s\S]*?)\*\//.exec(html)[1]) || ['', ''])[1]).split(/[\s,]+/).filter(Boolean);
  return gelijk([vreemd.join(), verboden.join(), geeft.join() === Object.keys(ST).join(), Object.isFrozen(ST), gebruikt.length > 10].join(' '), '  true true true');
});

controle('kern en onafhankelijke referentie zijn bij elke aanroep van een venster vergeleken (de opdracht letter voor letter, het beeld en de staat)', () => (tel2.vergeleken > 5000 || process.env.ALLEEN || ZONDER_REF ? true : 'te weinig vergeleken: ' + tel2.vergeleken));

if (!goed && !fout) { fout++; console.log('FOUT  geen enkele controle gedraaid (ALLEEN=' + process.env.ALLEEN + ')'); }
console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (opslag, ' + path.basename(path.dirname(APP)) + '/' + path.basename(APP) + ', ZAAD=' + ZAAD + ')');
process.exit(fout ? 1 : 0);
