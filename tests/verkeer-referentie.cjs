'use strict';
// Referentie voor de hoofdstukken AT tot en met AZ van de regeltabel (versie 6.82): het verkeer met OneDrive en het ritme.
// Gebouwd uit alleen de tekst van AT. De module kent zelf geen netwerk, geen opslag en geen klok: alles komt via
// `keuze`. Gebruikt alleen wat Node zelf heeft. Waar de tekst liet raden staat RAAD met een nummer (zie verslag.md).

const B = '/me/drive/special/approot:/gegevens/1/';
const LIJST = B + 'wijzer:/children?$select=name,eTag,id&$top=200'; // AZ2 (6.82): met id
const KEEPALIVE_MAX = 60000, SNEL_MS = 10000, VERS_MS = 900000, SPRONG_MS = 2000, MAX_STAPPEN = 12, NIET_BESTAAN = '?@microsoft.graph.conflictBehavior=fail';
const WEKKER_MS = 300000; // AZ1 (6.82): S vervalt: de kenmerken altijd zonder $select
const MAX_PAGINAS = 50, TEGELIJK = 6, PORTIE = 20, WACHT_GEWOON = 30000, WACHT_MAX = 600000, GZIP_BOVEN = 4096;

const isTekst = x => typeof x === 'string';
const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
function vries(x) { if (x !== null && typeof x === 'object' && !Object.isFrozen(x) && !(x instanceof ArrayBuffer) && !ArrayBuffer.isView(x)) { Object.freeze(x); for (const k of Object.keys(x)) vries(x[k]); } return x; }

async function sha256Hex(bytes) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  let uit = ''; for (const b of h) uit += b.toString(16).padStart(2, '0');
  return uit;
}
async function doorStroom(bytes, stroom) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stroom)).arrayBuffer());
}

// AT1: de vorm van een logbestand op OneDrive
async function verkeerVorm(tekst) {
  const t = new TextEncoder().encode(tekst), hash = new TextEncoder().encode('\n' + await sha256Hex(t));
  const alles = new Uint8Array(t.length + hash.length); alles.set(t, 0); alles.set(hash, t.length);
  return alles.length > GZIP_BOVEN ? doorStroom(alles, new CompressionStream('gzip')) : alles;
}
async function verkeerOntleed(buffer) {
  let bytes = new Uint8Array(buffer);
  if (bytes.length > 1 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    try { bytes = await doorStroom(bytes, new DecompressionStream('gzip')); } catch (e) { return { bestand: '', hashKlopt: false, tekst: '' }; }
  }
  // RAAD 306: bytes die geen geldige UTF-8 zijn worden het vervangteken (geen fout); RAAD 307: een BOM blijft staan
  const inhoud = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
  const plek = inhoud.lastIndexOf('\n');
  const tekst = plek < 0 ? inhoud : inhoud.slice(0, plek);
  const hashKlopt = plek >= 0 && inhoud.slice(plek + 1) === await sha256Hex(new TextEncoder().encode(tekst));
  let bestand; try { bestand = JSON.parse(tekst); } catch (e) { bestand = tekst; }
  if (bestand === null) bestand = '';
  return { bestand, hashKlopt, tekst }; // AU1: tekst is wat er vóór het laatste regeleinde stond
}

// hooguit `n` taken tegelijk; de uitkomsten houden de volgorde van `taken`
async function tegelijk(taken, n) {
  const uit = new Array(taken.length); let volgende = 0, stuk = false;
  // gooit een taak (AT13: de wekker gaf geen functie), dan beginnen de andere werkers geen nieuwe taak meer
  const werker = async () => { while (!stuk && volgende < taken.length) { const i = volgende++; try { uit[i] = await taken[i](); } catch (e) { stuk = true; throw e; } } };
  await Promise.all(Array.from({ length: Math.min(n, taken.length) }, werker));
  return uit;
}

// AT2: verkeerMaak
function verkeerMaak(keuze) {
  // AT13 (versie 6.55): een keuze die niet klopt: meteen een Error waarvan de tekst begint met 'syncverkeer: '
  const isF = x => typeof x === 'function', heeft = x => x !== null && x !== undefined;
  const mis = wat => { throw new Error('syncverkeer: ' + wat + ' is geen functie'); };
  if (!heeft(keuze)) throw new Error('syncverkeer: geen keuze');
  if (!isF(keuze.haal)) mis('keuze.haal');
  if (!isF(keuze.download)) mis('keuze.download');
  for (const n of ['staat', 'doe', 'bewaard', 'stelSamen', 'herstel', 'lees', 'ververs']) if (!heeft(keuze.venster) || !isF(keuze.venster[n])) mis('keuze.venster.' + n);
  for (const n of ['toestelOphaalPlan', 'toestelOpgehaald', 'toestelVerstuurPlan', 'toestelVerstuurd', 'toestelStaat', 'toestelNieuweId', 'toestelBasisKop', 'toestelBasisStand', 'toestelBasisUitkomst', 'toestelIndeel', 'toestelSnede', 'toestelBasis', 'toestelBasisDekt', 'toestelBasisGemaakt', 'toestelRuimNodig', 'toestelRuimGrens', 'toestelRuimPlan', 'toestelRuimGedaan', 'toestelBasisNodig', 'toestelBasisPoging']) if (!heeft(keuze.toestel) || !isF(keuze.toestel[n])) mis('keuze.toestel.' + n);
  // nu en wekker mogen ontbreken (RAAD 328: ontbreken is undefined; null of iets anders dat geen functie is, gooit)
  if (keuze.nu !== undefined && !isF(keuze.nu)) mis('keuze.nu');
  if (keuze.wekker !== undefined && !isF(keuze.wekker)) mis('keuze.wekker');
  if (keuze.loop !== undefined && !isF(keuze.loop)) mis('keuze.loop');
  if (keuze.profiel !== undefined && !isF(keuze.profiel)) mis('keuze.profiel');
  // AW1: een nieuwe id: de functie van de keuze, of zelf een uit de toevalsbron (acht tekens uit a tot z en 0 tot 9, het eerste geen 0)
  const nieuwProfiel = keuze.profiel !== undefined ? keuze.profiel : () => { const T = '123456789abcdefghijklmnopqrstuvwxyz'; let s = ''; while (s.length < 8) { const b = crypto.getRandomValues(new Uint8Array(16)); for (const x of b) { if (x >= 245) continue; /* 245 = 7 x 35: zonder scheefheid */ if (s.length < 8) s += T[x % 35]; } } return s; }; // 6.72: zonder de nul
  const loop = keuze.loop !== undefined ? keuze.loop : () => performance.now(); // AU1: een klok die niet verspringt
  const { haal, download, venster, toestel } = keuze;
  // BH1 (6.95): kern met basisKopLees en basisVergelijk; zonder is het de Synckern (RAAD 426: hier de globale Synckern als
  // die er is, anders de referentie van de kern in dezelfde map; een kern zonder die twee functies gooit bij het maken)
  let kern = keuze.kern;
  if (kern === undefined) kern = typeof globalThis.Synckern === 'object' && globalThis.Synckern !== null ? globalThis.Synckern : require('./sync-referentie.cjs');
  for (const n of ['basisKopLees', 'basisVergelijk']) if (!heeft(kern) || !isF(kern[n])) mis('keuze.kern.' + n);
  // BH4: de module onthoudt precies één kop: de laatste die ze las, maakte of bij herstel kreeg (alleen in het geheugen)
  const koppen = new Map(), onthoudKop = (nr, k) => { koppen.clear(); koppen.set(nr, k); };
  const nu = keuze.nu !== undefined ? keuze.nu : () => Date.now();
  const wekker = keuze.wekker !== undefined ? keuze.wekker : (f, ms) => { const t = setTimeout(f, ms); return () => clearTimeout(t); };
  let wachtTot = 0, allesGelezen = false;
  const nummers = new Map(); // AZ2 (6.82): per profiel hooguit één onthouden nummer (id) van zijn wijzer
  const zetNummer = (p, id) => { if (isTekst(id) && id !== '') nummers.set(p, id); else nummers.delete(p); };
  // AU4: de onthouden meting { klok, loop } of null; vers als nu() - klok minstens 0 en minder dan 900000 is en de klok
  // van het apparaat niet versprong (het verschil met de loopklok is in absolute waarde kleiner dan 2000)
  let meting = null;
  const isVers = () => { if (meting === null) return false; const sinds = nu() - meting.klok; return sinds >= 0 && sinds < VERS_MS && Math.abs(sinds - (loop() - meting.loop)) < SPRONG_MS; };
  // AT12 (versie 6.53): de reden van deze ronde: de zwaarste van wat er mislukte (toegang, dan storing, dan netwerk)
  let reden = ''; const ZWAARTE = { '': 0, netwerk: 1, storing: 2, toegang: 3 };
  const meld = r => { if (ZWAARTE[r] > ZWAARTE[reden]) reden = r; }; // allesGelezen: de eerste ronde die alle wijzers las is geweest (AT7 stap 4, per verkeerMaak)
  const MISLUKT = Symbol('mislukt');

  // AT10: het vangnet: bij elk verzoek een wekker van 300000 ms; eindigt het verzoek (antwoord of fout), dan wordt hij
  // afgezegd; gaat hij eerst af, dan telt het verzoek als mislukt en telt een antwoord dat daarna nog komt niet meer.
  // Gooit haal of download meteen (zonder belofte), dan is dat ook mislukt.
  function metWekker(begin) {
    return new Promise((klaar, afgewezen) => {
      let af = false;
      // AT13: geeft wekker(f, ms) iets anders dan een functie terug, dan eindigt de ronde met een afgewezen belofte
      // (RAAD 329: ook als wekker zelf gooit; het verzoek wordt dan niet meer gedaan)
      let zegAf; try { zegAf = wekker(() => { if (af) return; af = true; klaar(MISLUKT); }, WEKKER_MS); } catch (e) { zegAf = undefined; }
      if (typeof zegAf !== 'function') { af = true; afgewezen(new Error('syncverkeer: de wekker gaf geen functie terug')); return; }
      const eind = uitkomst => { if (af) return; af = true; try { zegAf(); } catch (e) { /* RAAD 322: een afzeggen dat gooit telt niet */ } klaar(uitkomst); };
      let belofte; try { belofte = begin(); } catch (e) { eind(MISLUKT); return; }
      Promise.resolve(belofte).then(antwoord => eind(antwoord), () => eind(MISLUKT));
    });
  }
  // AT3: één verzoek: { status, lijf } bij 200 of 404, anders MISLUKT.
  // AT11 (versie 6.52): het lezen van het antwoord hoort bij het verzoek, binnen dezelfde wekker: bij status 200 wordt
  // het lijf meteen gelezen (`lees` is 'json' of 'arrayBuffer'); mislukt dat of gaat de wekker eerst af, dan is het hele
  // verzoek mislukt. Bij een andere status wordt het lijf niet gelezen.
  const verzoek = (pad, lees) => verzoekMet(() => haal(pad, { method: 'GET', cache: 'no-store' }), lees);
  // AT14 (versie 6.56): voor een antwoord van download (`vanDownload`) is elke status behalve 200, 429 en 503 (ook 401, 403
  // en 404) mislukt met reden storing: het adres is verlopen, de volgende ronde vraagt een nieuw
  // AU1: bij een schrijfverzoek (`schrijven`) zijn 200 en 201 allebei gelukt (het lijf wordt gelezen met json()); 409 en
  // 412 zijn een eigen uitkomst (zonder reden, het lijf wordt niet gelezen); 404 is mislukt met reden storing
  // BP1 (7.17): bij weghalen is alleen 204 gelukt (er is geen lijf); 404 is een antwoord
  async function verzoekMet(begin, lees, vanDownload, schrijven, weghalen) {
    const gelukt = st => (weghalen ? st === 204 : st === 200 || (schrijven && st === 201));
    const gelezen = await metWekker(async () => {
      const a = await begin();
      if (a !== null && typeof a === 'object' && gelukt(a.status)) return { a, lijf: weghalen ? null : await a[lees]() };
      return { a };
    });
    if (gelezen === MISLUKT) { meld('netwerk'); return MISLUKT; } // geen antwoord (mislukt, gegooid, de wekker) of niet te lezen (AT11)
    const antwoord = gelezen.a;
    if (antwoord !== null && typeof antwoord === 'object' && gelukt(antwoord.status)) return { status: 200, lijf: gelezen.lijf };
    // RAAD 308: een antwoord dat geen object met een status is, telt als mislukt
    if (antwoord === null || typeof antwoord !== 'object') { meld('netwerk'); return MISLUKT; } // RAAD 326: iets dat geen antwoord is, telt als "er kwam geen antwoord"
    if (antwoord.status === 404 && !vanDownload && !schrijven) return { status: 404 };
    if (schrijven && (antwoord.status === 409 || antwoord.status === 412)) return { status: antwoord.status };
    if (schrijven === 'wijzer' && antwoord.status === 404) return { status: 404 }; // AZ3 (6.82): geen reden en niet mislukt: een antwoord
    if (antwoord.status === 429 || antwoord.status === 503) {
      let kop = null;
      try { kop = antwoord.headers.get('Retry-After'); } catch (e) { kop = null; } // RAAD 309: geen headers of een get die gooit: de kop ontbreekt
      let wacht = NaN;
      if (isTekst(kop)) { const k = kop.trim(); wacht = /^[0-9]+$/.test(k) ? Number(k) * 1000 : Date.parse(k) - nu(); } // RAAD 310: de witruimte eromheen gaat eraf, voor cijfers en voor een datum
      if (!(Number.isFinite(wacht) && wacht > 0)) wacht = WACHT_GEWOON;
      if (wacht > WACHT_MAX) wacht = WACHT_MAX;
      wachtTot = Math.max(wachtTot, nu() + wacht);
      return MISLUKT; // een 429 of 503 geeft geen reden
    }
    meld(!vanDownload && (antwoord.status === 401 || antwoord.status === 403) ? 'toegang' : 'storing');
    return MISLUKT;
  }

  // AT4: de lijst van wijzers; geeft de rij of MISLUKT (niet compleet)
  async function leesLijst() {
    const lijst = [], gezien = []; let pad = LIJST;
    // AZ2: na een complete lijst onthoudt de module precies de nummers uit die lijst (van twee regels met dezelfde naam de laatste)
    const compleet = () => { nummers.clear(); for (const r of gezien) if (r.name.endsWith('.json') && isTekst(r.id) && r.id !== '') nummers.set(r.name.slice(0, -5), r.id); else if (r.name.endsWith('.json')) nummers.delete(r.name.slice(0, -5)); return lijst; };
    for (let pagina = 1; ; pagina++) {
      const antwoord = await verzoek(pad, 'json');
      if (antwoord === MISLUKT) return MISLUKT;
      if (antwoord.status === 404) return pagina === 1 ? compleet() : MISLUKT;
      const p = antwoord.lijf;
      if (!isObject(p) || !Array.isArray(p.value)) return MISLUKT;
      for (const r of p.value) if (r !== null && typeof r === 'object' && isTekst(r.name) && isTekst(r.eTag)) { lijst.push({ naam: r.name, etag: r.eTag }); gezien.push(r); }
      const verder = p['@odata.nextLink'];
      if (verder === undefined || verder === null) return compleet();
      if (!isTekst(verder) || verder === '') return MISLUKT;
      if (pagina >= MAX_PAGINAS) return MISLUKT;
      pad = verder;
    }
  }
  // AT4: een wijzer lezen; geeft { profiel, etag, ruw } of MISLUKT (dan is hij er deze ronde niet bij)
  async function leesWijzer(profiel, lijst) {
    const antwoord = await verzoek(B + 'wijzer/' + profiel + '.json:/content', 'arrayBuffer');
    if (antwoord === MISLUKT || antwoord.status === 404) return MISLUKT;
    let regel; for (const e of lijst) if (e.naam === profiel + '.json') regel = e; // AT9: staat een profiel twee keer in de lijst, dan telt de laatste regel
    let ruw; try { ruw = JSON.parse(new TextDecoder('utf-8', { ignoreBOM: true }).decode(antwoord.lijf)); } catch (e) { ruw = null; } // AT11: ruw is alleen null als de gelezen bytes geen JSON zijn
    return { profiel, etag: regel ? regel.etag : undefined, ruw };
  }
  // AT5 (versie 6.51): een logbestand lezen: één verzoek aan Graph om de kenmerken, dan de inhoud van het downloadadres
  async function leesBestand(b, metTekst) {
    const pad = B + 'log/' + b.profiel + '/' + b.nr + '.json';
    const erNiet = { profiel: b.profiel, nr: b.nr, bestand: null, hashKlopt: false };
    // de kenmerken; geeft j, MISLUKT of erNiet
    // AZ1 (6.82): altijd één verzoek naar P zonder iets erachter; de module onthoudt niets over $select en vraagt nooit een tweede keer
    const antwoordK = await verzoek(pad, 'json');
    if (antwoordK === MISLUKT) return MISLUKT;
    if (antwoordK.status === 404) return erNiet;
    const j = antwoordK.lijf || {};
    const adresVan = jj => { const u = jj['@microsoft.graph.downloadUrl']; return isTekst(u) && u !== '' ? u : null; };
    // versie 6.54, het tijdstip: is gemaakt geen eindig getal, dan is het lezen mislukt met reden storing; de inhoud wordt
    // dan niet gevraagd (nagekeken na het eventuele tweede verzoek om de kenmerken)
    const gemaakt = Date.parse(j.createdDateTime);
    if (!Number.isFinite(gemaakt)) { meld('storing'); return MISLUKT; }
    const adres = adresVan(j), grootte = Number.isSafeInteger(j.size) && j.size > 0 ? j.size : 0;
    const inhoud = adres !== null ? await verzoekMet(() => download(adres, grootte), 'arrayBuffer', true) : await verzoek(pad + ':/content', 'arrayBuffer');
    if (inhoud === MISLUKT || inhoud.status !== 200) return MISLUKT;
    const o = await verkeerOntleed(inhoud.lijf);
    const uit = { profiel: b.profiel, nr: b.nr, gemaakt, bestand: o.bestand, hashKlopt: o.hashKlopt };
    if (metTekst) uit.tekst = o.tekst; // alleen voor AU2 (vergelijken na een 409); het toestel krijgt de vijf namen van AT5
    return uit;
  }

  // BH2, BH3 (6.95): een kop lezen: basis/kop/<nr met zes cijfers>.json, als een logbestand. Geeft MISLUKT, MIST of { kop, hash }.
  // RAAD 425: de inhoud die niet 200 geeft (ook 404) is mislukt, zoals bij een logbestand; alleen de kenmerken met 404 is mist.
  const MIST = Symbol('mist');
  // een bestand van de basis lezen als een logbestand: de kenmerken, dan de inhoud. Geeft MISLUKT, MIST of de tekst
  // BK (6.99), metTijd: de createdDateTime van de kenmerken moet als tijdstip lezen, anders is het lezen mislukt (reden storing,
  // zoals bij een logbestand) en wordt de inhoud niet gevraagd; de uitkomst is dan { tekst, tijd }
  // BS4 (7.29): geven de kenmerken 404, dan wordt dat ene verzoek direct nog één keer gedaan; pas de tweede 404 telt als weg
  async function leesBasisBestand(pad, metTijd) {
    let antwoordK = await verzoek(pad, 'json'); if (antwoordK !== MISLUKT && antwoordK.status === 404) antwoordK = await verzoek(pad, 'json');
    if (antwoordK === MISLUKT) return MISLUKT;
    if (antwoordK.status === 404) return MIST;
    const tijd = metTijd ? Date.parse(isObject(antwoordK.lijf) ? antwoordK.lijf.createdDateTime : undefined) : 0;
    if (metTijd && !(Number.isSafeInteger(tijd) && tijd >= 0)) { meld('storing'); return MISLUKT; }
    const j = isObject(antwoordK.lijf) ? antwoordK.lijf : {}, u = j['@microsoft.graph.downloadUrl'], adres = isTekst(u) && u !== '' ? u : null, grootte = Number.isSafeInteger(j.size) && j.size > 0 ? j.size : 0;
    const inhoud = adres !== null ? await verzoekMet(() => download(adres, grootte), 'arrayBuffer', true) : await verzoek(pad + ':/content', 'arrayBuffer');
    if (inhoud === MISLUKT || inhoud.status !== 200) return MISLUKT;
    const o = await verkeerOntleed(inhoud.lijf);
    if (!o.hashKlopt) return MIST;
    return metTijd ? { tekst: o.tekst, tijd } : o.tekst;
  }
  const hashVan = async tekst => sha256Hex(new TextEncoder().encode(tekst));
  const kopPad = nr => B + 'basis/kop/' + String(nr).padStart(6, '0') + '.json';
  async function leesKop(nr) {
    const gelezen = await leesBasisBestand(kopPad(nr), true);
    if (gelezen === MISLUKT || gelezen === MIST) return gelezen;
    const tekst = gelezen.tekst;
    let l; try { l = kern.basisKopLees(tekst); } catch (e) { return MIST; }
    if (!isObject(l) || l.reden !== '' || !isObject(l.kop) || l.kop.nr !== nr) return MIST;
    return { kop: l.kop, hash: await hashVan(tekst), tijd: gelezen.tijd }; // BK3: tijd is de createdDateTime van de kenmerken
  }
  // BU2 (7.31): de kop eronder: mist de kop van nr, dan de lijst van de koppen en de kop met het hoogste nr daaronder (alleen die
  // ene). Geeft MISLUKT, null (er is er geen, of hij leest niet) of de kop. Hij wordt nooit onthouden
  async function kopEronder(nr) {
    const lijst = await leesKoppenLijst(); if (lijst === MISLUKT) return MISLUKT;
    let onder = 0; for (const e of lijst) if (e.nr < nr && e.nr > onder) onder = e.nr;
    const k = onder > 0 ? await leesKop(onder) : null; return k === MIST ? null : k;
  }
  // BS2 (7.29): de gezien kop, met BU2: MISLUKT of { kop, onder }: kop is null (geen basis), MIST of de kop; onder is de kop eronder
  // (alleen als de kop mist) of null. De onthouden kop van precies dat nr kost niets; een gelezen kop wordt onthouden
  async function gezienKop() {
    const st = toestel.toestelBasisStand(venster.staat().toestel), nr = isObject(st) && Number.isSafeInteger(st.gezien) ? st.gezien : 0;
    if (nr < 1) return { kop: null, onder: null };
    if (koppen.has(nr)) return { kop: koppen.get(nr), onder: null };
    const k = await leesKop(nr); if (k === MISLUKT) return MISLUKT;
    if (k !== MIST) { onthoudKop(nr, k); return { kop: k, onder: null }; }
    const onder = await kopEronder(nr); return onder === MISLUKT ? MISLUKT : { kop: MIST, onder };
  }
  // de kop, of anders de kop eronder, of null
  const kopOfOnder = u => (u.kop !== null && u.kop !== MIST ? u.kop : u.onder);
  // tot welk nr een kop een profiel dekt: 0 als het niet in de snede staat
  const inSnede = (k, p) => { for (const [q, nr] of k.kop.snede) if (q === p) return nr; return 0; };
  // BS6 met BU2 (7.31): gedekt, met de uitkomst van laatsteKop: een kop: het nr in de snede; een kop die mist: het hoogste van het nr in
  // de snede van de kop eronder en één minder dan het nr dat de wijzer van dat profiel noemt (elk 0 als het er niet is); geen basis: 0
  // BV1 (7.32): de profielen buiten het eigen met hun nr in toestelSnede (RAAD 486: geen snede van het toestel: null, dan geldt BV niet)
  const andereSnede = () => { const t = venster.staat().toestel, sn = toestel.toestelSnede(t), eigen = toestel.toestelStaat(t).profiel; return Array.isArray(sn) ? { eigen, nrs: new Map(sn.filter(e => e[0] !== eigen)) } : null; };
  const isAchterOp = (k, lijst) => { const a = andereSnede(); return a !== null && k.kop.snede.some(([q, nr]) => q !== a.eigen && !lijst.some(e => e.naam === q + '.json') && nr > (a.nrs.get(q) || 0)); };
  const kopGevraagd = new Set(); // BV2b: de nrs van gezien waarvoor deze module de kop al eens haalde (RAAD 487: ook als dat mislukte)
  const gedektDoor = (l, p) => (l.kop === null ? 0 : l.kop !== MIST ? inSnede(l.kop, p) : Math.max(l.onder !== null ? inSnede(l.onder, p) : 0, (l.nrs.get(p) || 0) - 1));
  // BS6: kijken: gelijk, anders (er staat iets anders), weg (404) of mislukt
  async function kijkBestand(p, plan) {
    const b = await leesBestand({ profiel: p, nr: plan.nr }, true);
    return b === MISLUKT ? 'mislukt' : b.gemaakt === undefined ? 'weg' : b.hashKlopt === true && b.tekst === plan.tekst ? 'gelijk' : 'anders';
  }
  // BI2 (6.97): een stuk van een basis lezen: basis/stuk/<hash>; mist ook als de tekst niet de hash van zijn naam heeft
  async function leesStuk(hash) {
    const tekst = await leesBasisBestand(B + 'basis/stuk/' + hash);
    if (tekst === MISLUKT || tekst === MIST) return tekst;
    return (await hashVan(tekst)) === hash ? { tekst } : MIST;
  }

  // ---- AU: versturen en meten
  // AU4 (herzien in 6.58): direct vóór haal onthoudt de module nu() en loop(); als het antwoord verwerkt wordt (na het
  // lezen van het lijf) zijn duurKlok en duurLoop bekend. Het antwoord draagt die twee mee in `duur`.
  // AV1: een schrijfverzoek kan met keepalive gaan: dan heeft init ook keepalive: true (anders ontbreekt de naam)
  const schrijf = async (pad, headers, body, keepalive, soort) => {
    let voor = null; const init = { method: 'PUT', headers, body }; if (keepalive === true) init.keepalive = true;
    const a = await verzoekMet(() => { voor = { klok: nu(), loop: loop() }; return haal(pad, init); }, 'json', false, soort === 'wijzer' ? 'wijzer' : true);
    if (a !== MISLUKT && voor !== null) a.duur = { voor: voor.klok, klok: nu() - voor.klok, loop: loop() - voor.loop };
    return a;
  };
  // de meting uit een gelukt schrijfverzoek: { velden, traag }. velden is { tijdOneDrive, klok } of {} (geen meting).
  // Snel: duurKlok minstens 0 en minder dan 10000, en duurLoop minder dan 10000. Geen eindig tijdstip: geen meting (en
  // niet traag: RAAD 338, de volgorde van de tekst). Niet snel: geen meting, en het antwoord heet traag. Anders is klok
  // het midden van het verzoek, en onthoudt de module { klok: nu(), loop: loop() } van het moment van verwerken.
  const metingUit = a => {
    const j = a.lijf, tijd = Date.parse(j === null || j === undefined ? undefined : j.lastModifiedDateTime); // RAAD 330: een lijf dat geen object is, heeft geen tijd
    if (!Number.isFinite(tijd)) return { velden: {}, traag: false };
    const snel = a.duur.klok >= 0 && a.duur.klok < SNEL_MS && a.duur.loop < SNEL_MS;
    if (!snel) return { velden: {}, traag: true };
    meting = { klok: nu(), loop: loop() };
    return { velden: { tijdOneDrive: tijd, klok: a.duur.voor + Math.round(a.duur.klok / 2) }, traag: false };
  };
  // AV1: de vorm klaarleggen: van het laatste bestand waarvoor de vorm gemaakt is onthoudt de module { nr, tekst, bytes }
  let vorm = null;
  const heeftVorm = plan => vorm !== null && vorm.nr === plan.nr && vorm.tekst === plan.tekst;
  const maakVorm = async plan => { const bytes = await verkeerVorm(plan.tekst); vorm = { nr: plan.nr, tekst: plan.tekst, bytes }; return vorm; };
  // AU2: een logbestand maken; geeft (als belofte) de uitkomst met haar velden. Ligt de vorm klaar, dan begint het
  // verzoek in deze aanroep zelf (nodig voor verstuurNu); anders wordt de vorm eerst gemaakt en onthouden. De klok van
  // AU4 wordt pas daarna onthouden (in schrijf, direct vóór haal).
  function maakBestand(p, plan, keepalive) {
    const pad = B + 'log/' + p + '/' + plan.nr + '.json:/content' + NIET_BESTAAN, koppen = { 'Content-Type': 'application/octet-stream' };
    const verzonden = heeftVorm(plan) ? schrijf(pad, koppen, vorm.bytes, keepalive) : maakVorm(plan).then(v => schrijf(pad, koppen, v.bytes, keepalive));
    return verzonden.then(a => naBestand(p, plan, a));
  }
  async function naBestand(p, plan, a) {
    if (a === MISLUKT || a.status === 412) return { uitkomst: 'mislukt' };
    if (a.status === 409) {
      const b = await leesBestand({ profiel: p, nr: plan.nr }, true);
      if (b === MISLUKT || b.bestand === null) return { uitkomst: 'mislukt' };
      return { uitkomst: b.hashKlopt === true && b.tekst === plan.tekst ? 'gelijk' : 'anders' };
    }
    return Object.assign({ uitkomst: 'gemaakt' }, metingUit(a).velden);
  }
  // AU3: de eigen wijzer schrijven
  let traagNu = false, wijzerWeg = false;
  let wijzerStand = ''; // AY1: leeg, vermist, aanmaken of weg
  // AZ3: de eTag lezen: geeft { etag } of null (mislukt); houdt het onthouden nummer bij; zet wijzerWeg bij 404 als de etag van de stap niet leeg was
  let laatsteId = null;
  async function eTagLezen(p, metEtag) {
    laatsteId = null;
    const k = await verzoek(B + 'wijzer/' + p + '.json?$select=id,eTag', 'json');
    if (k === MISLUKT) return null; // geen antwoord of een andere status dan 200 en 404: het onthouden nummer blijft
    if (k.status === 404) { nummers.delete(p); if (metEtag) wijzerWeg = true; return null; }
    const j = k.lijf !== null && k.lijf !== undefined ? k.lijf : {};
    zetNummer(p, j.id);
    laatsteId = isTekst(j.id) ? j.id : null; // voor "OneDrive spreekt zichzelf tegen"
    return isTekst(j.eTag) ? { etag: j.eTag } : null;
  }
  // AZ3 (6.82; vervangt AU3): een wijzer schrijven, de eigen of (AW3 stap 3) die van een oude id
  async function schrijfWijzer(p, plan, keepalive) {
    traagNu = false; wijzerWeg = false;
    const headers = { 'Content-Type': 'application/json' };
    const metEtag = isTekst(plan.etag) && plan.etag !== '';
    let pad = B + 'wijzer/' + p + '.json:/content' + NIET_BESTAAN, opNummer = null; // etag leeg: op naam, alleen aanmaken
    if (metEtag) { // op nummer
      if (!nummers.has(p)) { await eTagLezen(p, true); if (!nummers.has(p)) return { uitkomst: 'mislukt' }; } // AZ3: onthoudt de module na het lezen nog geen nummer: geen schrijfverzoek, mislukt (bij 404: de wijzer is verdwenen)
      headers['If-Match'] = plan.etag;
      opNummer = nummers.get(p);
      pad = '/me/drive/items/' + encodeURIComponent(opNummer) + '/content';
    }
    const a = await schrijf(pad, headers, plan.tekst, keepalive, 'wijzer');
    if (a === MISLUKT) return { uitkomst: 'mislukt' };
    const gelukt = a.status === 200, j = gelukt && a.lijf !== null && a.lijf !== undefined ? a.lijf : {};
    const mt = gelukt ? metingUit(a) : { velden: {}, traag: false }, m = mt.velden;
    traagNu = mt.traag; // alleen voor AU5; gaat niet mee naar het toestel
    const metId = () => { if (gelukt && isTekst(j.id) && j.id !== '') nummers.set(p, j.id); }; // AZ2: gezet terwijl het schrijfverzoek zelf gelukt was
    if (gelukt && isTekst(j.eTag)) { metId(); return Object.assign({ uitkomst: 'gezet', nr: plan.nr, etag: j.eTag, tekst: plan.tekst }, m); } // BF4 (6.91): de tekst die geschreven is gaat mee
    // 404, 409, 412, of gelukt zonder eTag: de eTag lezen, en dan de wijzer zelf zoals AT4 met die eTag
    const e = await eTagLezen(p, metEtag);
    // AZ3: OneDrive spreekt zichzelf tegen: 404 op het schrijfverzoek op nummer, en de eTag lezen geeft 200 met precies dat nummer: mislukt met reden storing; de wijzer wordt niet gelezen
    if (a.status === 404 && opNummer !== null && e !== null && laatsteId === opNummer) { meld('storing'); return { uitkomst: 'mislukt' }; } // 6.83: alleen als het lezen een eTag gaf (200 met een eTag die tekst is)
    if (e === null) return { uitkomst: 'mislukt' };
    const w = await leesWijzer(p, [{ naam: p + '.json', etag: e.etag }]);
    if (w === MISLUKT) return { uitkomst: 'mislukt' };
    if (gelukt && isObject(w.ruw) && w.ruw.nr === plan.nr) { metId(); return Object.assign({ uitkomst: 'gezet', nr: plan.nr, etag: w.etag, tekst: plan.tekst }, m); }
    return { uitkomst: 'gewijzigd', etag: w.etag, ruw: w.ruw };
  }
  // AW2: de lijst van een logmap; geeft de verzameling nrs of MISLUKT (de lijst is er niet)
  async function leesLogmap(p) {
    const nrs = new Set(); let pad = B + 'log/' + p + ':/children?$select=name&$top=200';
    for (let pagina = 1; ; pagina++) {
      const antwoord = await verzoek(pad, 'json');
      if (antwoord === MISLUKT) return MISLUKT;
      if (antwoord.status === 404) return pagina === 1 ? nrs : MISLUKT;
      const j = antwoord.lijf;
      if (!isObject(j) || !Array.isArray(j.value)) return MISLUKT;
      for (const r of j.value) if (r !== null && typeof r === 'object' && isTekst(r.name) && /^[1-9][0-9]*\.json$/.test(r.name)) { const nr = Number(r.name.slice(0, -5)); if (Number.isSafeInteger(nr)) nrs.add(nr); }
      const verder = j['@odata.nextLink'];
      if (verder === undefined || verder === null) return nrs;
      if (!isTekst(verder) || verder === '') return MISLUKT;
      if (pagina >= MAX_PAGINAS) return MISLUKT;
      pad = verder;
    }
  }
  // AW2 (6.77): de lijst voor een besluit: komt hij leeg uit, dan één keer opnieuw vragen; de tweede uitkomst geldt
  async function leesLogmapBesluit(p) { const nrs = await leesLogmap(p); return nrs !== MISLUKT && nrs.size === 0 ? leesLogmap(p) : nrs; }
  // BR1 (7.25): de laatste kop: de lijst van wijzers, elke wijzer, het hoogste geldige b, en de kop van dat nr. Geeft MISLUKT
  // of { kop, nrs }: kop is null (geen basis: geen wijzer noemt er een), MIST (genoemd, maar hij is er niet of leest niet) of de
  // kop { kop, hash, tijd }; nrs is per profiel het nr van zijn wijzer (alleen een veilig geheel getal van 0 of hoger).
  // RAAD 437: een wijzer uit de lijst die bij het lezen 404 geeft telt als een verzoek dat mislukt.
  // RAAD 476: de kop wordt altijd gelezen (de onthouden kop van BH4 telt hier niet) en wordt hier ook niet onthouden.
  // BU2 (7.31): mist de kop, dan ook de kop eronder (onder)
  async function laatsteKop() {
    const lijst = await leesLijst(); if (lijst === MISLUKT) return MISLUKT;
    const profielen = []; for (const e of lijst) if (isTekst(e.naam) && e.naam.endsWith('.json')) { const p = e.naam.slice(0, -5); if (ID_GELDIG.test(p) && !profielen.includes(p)) profielen.push(p); }
    const gelezen = await tegelijk(profielen.map(p => () => leesWijzer(p, lijst)), TEGELIJK); if (gelezen.includes(MISLUKT)) return MISLUKT;
    let nr = 0; for (const w of gelezen) if (isObject(w.ruw) && Number.isSafeInteger(w.ruw.nr) && w.ruw.nr >= 0 && Number.isSafeInteger(w.ruw.b) && w.ruw.b > nr) nr = w.ruw.b;
    const nrs = new Map(); for (const w of gelezen) if (isObject(w.ruw) && Number.isSafeInteger(w.ruw.nr) && w.ruw.nr >= 0) nrs.set(w.profiel, w.ruw.nr);
    const k = nr > 0 ? await leesKop(nr) : null; if (k === MISLUKT) return MISLUKT;
    const onder = k === MIST ? await kopEronder(nr) : null; return onder === MISLUKT ? MISLUKT : { kop: k, onder, nrs };
  }
  // AW3 stap 1 tot 3: de wijzer van de oude id goedzetten; geeft de naam van het einde, of { aaneen, hoogste, etag }.
  // BR4, BR5 (7.25): laatste is de uitkomst van laatsteKop (null, MIST of de kop): wat de basis dekt is na opruimen geen gat
  async function wijzerGoed(oud, vanaf, einde, laatste) {
    // 1. de wijzer van de oude id
    let etag = '', wijzerNr = null, erIs = false, b = 0, c = 0;
    const getal = x => (Number.isSafeInteger(x) && x >= 0 ? x : 0);
    const k = await verzoek(B + 'wijzer/' + oud + '.json?$select=id,eTag', 'json'); // AZ5 (6.82)
    if (k === MISLUKT) return einde();
    if (k.status === 404) nummers.delete(oud);
    else zetNummer(oud, isObject(k.lijf) ? k.lijf.id : undefined);
    if (k.status !== 404) {
      if (k.status !== 200 || !isObject(k.lijf) || !isTekst(k.lijf.eTag)) return einde();
      const w = await leesWijzer(oud, [{ naam: oud + '.json', etag: k.lijf.eTag }]);
      if (w === MISLUKT) return einde();
      erIs = true; etag = k.lijf.eTag;
      if (isObject(w.ruw)) { b = getal(w.ruw.b); c = getal(w.ruw.c); } // BR5: b en c blijven staan zoals ze waren
      if (w.ruw !== null && w.ruw !== undefined) wijzerNr = w.ruw.nr; // 6.72: wat daar ook staat; alles wat niet precies het getal aaneen is, telt als niet gelijk; onbekend als de inhoud geen json is
    }
    // 2. de lijst van de logmap van de oude id
    const nrs = await leesLogmapBesluit(oud);
    if (nrs === MISLUKT) return einde();
    // BR4: gedekt: met een kop het nr van de oude id in zijn snede; mist de kop, dan het nr van de oude wijzer (nooit omlaag); anders 0
    let gedekt = 0;
    if (laatste === MIST) gedekt = getal(wijzerNr);
    else if (laatste !== null) gedekt = inSnede(laatste, oud);
    let aaneen = Math.max(vanaf - 1, gedekt); while (nrs.has(aaneen + 1)) aaneen++;
    let hoogste = 0; for (const nr of nrs) if (nr > hoogste) hoogste = nr;
    // 3. de wijzer van de oude id goedzetten; dit antwoord gaat niet naar het toestel en telt niet als meting
    // 6.74: bij een lege lijst gaat de wijzer niet omlaag (een lege lijst kan ook een storing zijn)
    const leegEnOmlaag = nrs.size === 0 && typeof wijzerNr === 'number' && wijzerNr > aaneen;
    if (!(typeof wijzerNr === 'number' && wijzerNr === aaneen) && (erIs || aaneen > 0) && !leegEnOmlaag) {
      const metingWas = meting;
      const uit = await schrijfWijzer(oud, { nr: aaneen, tekst: JSON.stringify({ nr: aaneen, t: nu(), b, c }), etag });
      meting = metingWas; traagNu = false; wijzerWeg = false;
      if (uit.uitkomst !== 'gezet') return einde();
      etag = uit.etag;
    }
    return { aaneen, hoogste, etag };
  }
  // AW3: de wissel; geeft null (gelukt: de ronde gaat door) of de naam van de uitkomst waarmee de ronde eindigt
  async function wissel(plan, baas, wachten) {
    const einde = () => wachten() ? 'wacht' : 'mislukt';
    const oud = plan.oud, vanaf = plan.vanaf;
    if (!isTekst(oud) || !Number.isSafeInteger(vanaf)) return 'mislukt'; // RAAD 362: een plan zonder bruikbare oud of vanaf: mislukt, zonder verzoek
    const l = await laatsteKop(); if (l === MISLUKT) return einde(); // BR3: vóór stap 1, zonder de stukken
    const g = await wijzerGoed(oud, vanaf, einde, l.kop);
    if (isTekst(g)) return g;
    const { hoogste, etag } = g;
    // 4. het toestel wisselt
    if (!baas()) return 'baas';
    let u;
    try { u = await venster.doe(t => toestel.toestelNieuweId(t, { profiel: nieuwProfiel(), hoogste, etag })); }
    catch (e) { if (!baas()) return 'baas'; if (e && e.soort === 'gebruik') return 'mislukt'; throw e; }
    if (isObject(u) && u.fout === 'gebruik') return 'mislukt'; // RAAD 361: ook een uitkomst { fout: 'gebruik' } telt zo
    return null;
  }
  // AX3: de herstelstap; geeft null (gelukt) of de naam van de uitkomst waarmee de ronde eindigt
  const ID_GELDIG = /^[a-z1-9][a-z0-9]{7}$/;
  let tochOnthouden = false;
  let startMislukt = false; // BM2 (7.06): deze module probeerde het begin vanaf de basis al eens zonder succes
  let gatOnthouden = false; // BQ2 (7.21): een antwoord van toestelOpgehaald zei gat; geldt in een volgende ophaalronde als start
  let startWacht = 0; // BM2 (7.09): het aantal pogingen dat op wachten eindigde; na de derde probeert de module het niet meer
  // BM2: met alleenBasis wordt er niet hersteld als er geen basis is ('geenbasis') of als het toestel basis zegt ('basis')
  async function herstelstap(toch, wachten, alleenBasis) {
    const einde = () => wachten() ? 'wacht' : 'mislukt';
    // 1. de inhoud van het toestel
    let inhoud; try { inhoud = await venster.lees(); } catch (e) { reden = 'opslag'; return 'mislukt'; }
    // BR2 (7.25): de laatste kop en de stukken van de basis (BJ2), vóór het klaarstaande bestand en de oude wijzer. Een begin vanaf
    // de basis zonder bruikbare basis eindigt hier: er is dan niets op OneDrive veranderd
    const l = await laatsteKop(); if (l === MISLUKT) return einde();
    const laatste = kopOfOnder(l); let basis = null; // BU2: is de laatste kop weg, dan telt de kop eronder
    // BV3 (7.32): alleen als het helpt, vóór er een stuk gehaald wordt: er is een kop, het toestel mist er iets van, en het heeft niets
    // dat daarna nergens meer te lezen is (bij de kop eronder telt de wijzer als 0)
    if (alleenBasis === true) { if (laatste === null) return 'geen'; const a = andereSnede();
      if (a !== null) { if (!laatste.kop.snede.some(([q, nr]) => q !== a.eigen && nr > (a.nrs.get(q) || 0))) return 'geen';
        const wijzerNr = q => (laatste === l.kop ? l.nrs.get(q) || 0 : 0); for (const [q, nr] of a.nrs) if (nr > inSnede(laatste, q) && nr > wijzerNr(q)) return 'geen'; } }
    if (laatste !== null) { const teksten = []; let compleet = true;
      for (const s of laatste.kop.stukken) { const t = await leesStuk(s[1]); if (t === MISLUKT) return einde(); if (t === MIST) { compleet = false; break; } teksten.push([s[0], t.tekst]); }
      if (compleet) basis = { kop: laatste.kop, teksten, hash: laatste.hash, tijd: laatste.tijd }; } // BK5: met tijd
    if (alleenBasis === true && basis === null) return 'geenbasis';
    // 2. de oude id
    const st = isObject(inhoud) ? inhoud.staat : null;
    let oud = isObject(st) && isTekst(st.profiel) && ID_GELDIG.test(st.profiel) ? st.profiel : null;
    // 3. het bestand dat klaarstond
    let staatEr = false, nrBestand = 0, tekstBestand = '';
    const vz = isObject(inhoud) ? inhoud.verzegeld : null;
    if (isObject(vz) && isTekst(vz.tekst) && Number.isSafeInteger(vz.nr) && vz.nr >= 1) {
      let b = null; try { b = JSON.parse(vz.tekst); } catch (e) { b = null; }
      if (isObject(b) && isTekst(b.p) && ID_GELDIG.test(b.p) && b.nr === vz.nr && (oud === null || b.p === oud)) {
        const metingWas = meting;
        // BS6 (7.29): hoger dan gedekt: direct aanmaken; anders kijken, en staat er niets, dan is het anders
        const k = vz.nr <= gedektDoor(l, b.p) ? await kijkBestand(b.p, vz) : null, uit = k === null ? await maakBestand(b.p, { nr: vz.nr, tekst: vz.tekst }) : { uitkomst: k === 'weg' ? 'anders' : k };
        meting = metingWas; // RAAD 369: dit antwoord gaat niet naar het toestel en telt niet als meting (als in AW3 stap 3)
        if (uit.uitkomst === 'mislukt') return einde();
        staatEr = uit.uitkomst === 'gemaakt' || uit.uitkomst === 'gelijk'; nrBestand = vz.nr; tekstBestand = vz.tekst;
        oud = b.p;
      }
    }
    // 4. de wijzer van de oude id goedzetten (AW3 stap 1 tot 3 met vanaf 1)
    if (oud !== null) {
      const g = await wijzerGoed(oud, 1, einde, l.kop); // BU2: hier telt de kop eronder niet
      if (isTekst(g)) return g;
      if (staatEr && g.hoogste < nrBestand) return einde(); // 6.75: de lijst noemt het bestand niet, dus de lijst klopt niet: later een nieuwe poging
      if (staatEr && nrBestand > g.aaneen) staatEr = false; // het staat er, maar niet aaneen: telt als staat er niet
    }
    // 5. het venster herstelt (BJ3: met de basis; zegt het venster basis, dan meteen nog een keer zonder)
    const keuzeH = { profiel: nieuwProfiel(), klok: nu(), toch: toch === true, zonderVerzegeld: staatEr ? { nr: nrBestand, tekst: tekstBestand } : null, gezien: { beurt: isObject(st) ? st.beurt : undefined, venster: isObject(st) ? st.venster : undefined } };
    let u = await venster.herstel(Object.assign({}, keuzeH, { basis }));
    if (alleenBasis === true && isObject(u) && u.toestel !== true && u.reden === 'basis') return 'basis';
    if (basis !== null && isObject(u) && u.toestel !== true && u.reden === 'basis') { basis = null; u = await venster.herstel(Object.assign({}, keuzeH, { basis: null })); } // 6.79: gezien uit de staat van stap 1 // 6.78: { nr, tekst } van het bestand als het er staat, anders null
    if (!isObject(u) || u.toestel !== true) {
      if (isObject(u) && u.reden === 'rem') return 'rem';
      reden = isObject(u) && (u.reden === 'opslag' || u.reden === 'bezig') ? 'opslag' : 'toestel';
      return 'mislukt';
    }
    // 6. gelukt: de module begint opnieuw
    if (basis !== null && laatste === l.kop) onthoudKop(basis.kop.nr, { kop: basis.kop, hash: basis.hash }); // BU2: de kop eronder wordt niet onthouden
    // BJ3: de kop onthouden
    allesGelezen = false; vorm = null; meting = null; tochOnthouden = false; wijzerStand = ''; // 6.74: een onthouden toch is vergeten; AY1: wijzer is leeg
    return null;
  }
  // AX2: de herstelronde
  async function herstelRondeKern(toch) {
    reden = '';
    const eind = uitkomst => Object.freeze({ uitkomst, reden, wachtTot });
    const baas = () => { try { return venster.staat().baas === true; } catch (e) { return false; } };
    const wachten = () => nu() < wachtTot;
    if (wachten()) return eind('wacht');
    const nietTeLezen = () => { try { return venster.staat().nietTeLezen === true; } catch (e) { return false; } };
    // 6.81: een venster dat niet te lezen is kijkt eerst opnieuw met ververs(), zonder de beurt te nemen (een ander venster kan het toestel al hersteld hebben)
    const was = nietTeLezen();
    if (was) await venster.ververs();
    const onleesbaar = nietTeLezen();
    // was het niet te lezen en nu wel, terwijl dit venster de baas niet is: hier valt niets te herstellen; het andere venster blijft de baas
    if (was && !onleesbaar && !baas()) return eind('niets');
    if (!onleesbaar) {
      if (!baas()) return eind('baas');
      let bewaard = false; try { bewaard = (await venster.bewaard()) === true; } catch (e) { bewaard = false; }
      if (!bewaard || !baas()) return eind('baas');
      const plan = toestel.toestelVerstuurPlan(venster.staat().toestel, { klok: nu(), vers: isVers() });
      if (!isObject(plan) || plan.stap !== 'herstel') {
        // 6.74: eerst moet er nog een bestand weg; de verstuurronde herstelt daarna, met de onthouden toch
        if (toch === true) { let apart = 0; try { apart = toestel.toestelStaat(venster.staat().toestel).apart; } catch (e) { apart = 0; } if (typeof apart === 'number' ? apart > 0 : apart === true) tochOnthouden = true; }
        return eind('niets');
      }
    }
    const e = await herstelstap(toch, wachten);
    return eind(e !== null ? e : 'klaar');
  }
  // AU5: één verstuurronde
  async function stuurRonde() {
    reden = '';
    const eind = uitkomst => Object.freeze({ uitkomst, reden, wachtTot });
    const baas = () => { try { return venster.staat().baas === true; } catch (e) { return false; } };
    const wachten = () => nu() < wachtTot;
    if (!baas()) return eind('baas');
    if (wachten()) return eind('wacht');
    if (!allesGelezen || wijzerStand === 'vermist') return eind('ophalen'); // ben ik nog mezelf komt eerst; AY4: eerst kijkt een ophaalronde
    if (wijzerStand === 'weg') { reden = 'wijzer'; return eind('mislukt'); } // AY4: de map is opgeruimd; zonder verzoek
    let klokFout = false, bestandAangekomen = false;
    for (let stap = 0; stap < MAX_STAPPEN; stap++) {
      let bewaard = false; try { bewaard = (await venster.bewaard()) === true; } catch (e) { bewaard = false; }
      if (!bewaard || !baas()) return eind('baas');
      const t = venster.staat().toestel, plan = toestel.toestelVerstuurPlan(t, { klok: nu(), vers: isVers() }), p = toestel.toestelStaat(t).profiel;
      if (!isObject(plan)) return eind('mislukt'); // RAAD 331: geen plan (een fout van het toestel) of een stap die de module niet kent: mislukt
      if (plan.stap === 'niets') return eind('klaar');
      if (plan.stap === 'herstel') { const h = await herstelstap(tochOnthouden, wachten); return eind(h !== null ? h : 'ophalen'); } // AX (6.73): de herstelstap zonder toch; gelukt: ophalen
      if (plan.stap === 'nieuweId') { const w = await wissel(plan, baas, wachten); if (w !== null) return eind(w); continue; } // AW (6.71): de wissel telt als één van de twaalf stappen
      if (plan.stap === 'samenstel') {
        // RAAD 332: "een fout met soort tijd of noodrem": een gegooide fout met die soort, of een uitkomst { fout } met die naam
        let u, soort = null;
        try { u = await venster.stelSamen(plan.tijdOneDrive); } catch (e) { if (e && (e.soort === 'tijd' || e.soort === 'noodrem')) soort = e.soort; else throw e; }
        if (soort === null && isObject(u) && (u.fout === 'tijd' || u.fout === 'noodrem')) soort = u.fout;
        if (soort !== null) {
          if (klokFout) { reden = 'klok'; return eind('mislukt'); } // de tweede keer in deze ronde
          klokFout = true; meting = null; continue; // de eerste keer: de meting weg; het plan vraagt dan eerst de teller
        }
        if (!isObject(u) || u.bestand === null || u.bestand === undefined) return eind(isObject(u) && u.reden === 'overgenomen' ? 'baas' : 'mislukt');
        continue;
      }
      if (plan.stap !== 'bestand' && plan.stap !== 'teller') return eind('mislukt');
      // AY4: bij aanmaken gaat de teller met een lege eTag (alleen aanmaken) in plaats van die van het plan
      const aanmaken = plan.stap === 'teller' && wijzerStand === 'aanmaken';
      // BS6 (7.29): noemt de wijzer dit nr al, dan eerst kijken; staat er niets, dan pas de laatste kop: gedekt is anders, en
      // daarboven wordt het alsnog aangemaakt
      let kijk = null;
      if (plan.stap === 'bestand' && plan.noemt === true) { const k = await kijkBestand(p, plan); if (k !== 'weg') kijk = { uitkomst: k }; else { const l = await laatsteKop(); if (l === MISLUKT) kijk = { uitkomst: 'mislukt' }; else if (plan.nr <= gedektDoor(l, p)) kijk = { uitkomst: 'anders' }; } }
      const uit = kijk !== null ? kijk : plan.stap === 'bestand' ? await maakBestand(p, plan) : await schrijfWijzer(p, aanmaken ? Object.assign({}, plan, { etag: '' }) : plan);
      if (aanmaken && uit.uitkomst !== 'mislukt') wijzerStand = '';
      const antwoord = Object.assign(plan.stap === 'bestand' ? { soort: 'bestand', profiel: p, nr: plan.nr } : { soort: 'teller', profiel: p }, uit);
      try { await venster.doe(tt => toestel.toestelVerstuurd(tt, antwoord)); } catch (e) { if (!baas()) return eind('baas'); throw e; }
      if (plan.stap === 'bestand' && (uit.uitkomst === 'gemaakt' || uit.uitkomst === 'gelijk')) bestandAangekomen = true;
      if (uit.uitkomst === 'mislukt') { if (plan.stap === 'teller' && wijzerWeg) { wijzerStand = 'vermist'; return eind('ophalen'); } /* AY2: vermist: eerst kijkt een ophaalronde */ return eind(wachten() ? 'wacht' : 'mislukt'); }
      // een teller met uitkomst gezet waarna de meting niet vers is: mislukt, met reden netwerk als het antwoord traag was
      // en anders storing (OneDrive gaf geen tijd; niet blijven schrijven)
      if (plan.stap === 'teller' && uit.uitkomst === 'gezet' && !isVers()) { meld(traagNu ? 'netwerk' : 'storing'); return eind('mislukt'); }
    }
    // versie 6.62: na twaalf keer: verder als er in deze ronde minstens één bestand is aangekomen (een stap bestand met
    // uitkomst gemaakt of gelijk: er kwam steeds werk bij; de aanroeper vraagt meteen een volgende); anders mislukt (de
    // ronde schoot niets op; de reden is wat hij dan is)
    return eind(bestandAangekomen ? 'verder' : 'mislukt');
  }


  // AT7: één ronde
  async function ronde() {
    const gemeld = []; reden = ''; // elke ronde begint zonder reden
    // BL3 (7.04): werk is true alleen bij klaar, als toestelVerstuurPlan van dat moment een andere stap geeft dan niets.
    // RAAD 451: een plan dat geen object met een tekst stap is (ook een fout-uitkomst) telt als geen werk; een plan dat gooit laat de belofte afwijzen.
    const heeftWerk = () => { const plan = toestel.toestelVerstuurPlan(venster.staat().toestel, { klok: nu(), vers: isVers() }); return isObject(plan) && isTekst(plan.stap) && plan.stap !== 'niets'; };
    const eind = uitkomst => vries({ uitkomst, reden, gemeld: gemeld.slice(), wachtTot, werk: uitkomst === 'klaar' ? heeftWerk() : false });
    const baas = () => { try { return venster.staat().baas === true; } catch (e) { return false; } }; // RAAD 314: een staat() die gooit telt als "de baas niet"
    const wachten = () => nu() < wachtTot;
    if (!baas()) return eind('baas');
    if (wachten()) return eind('wacht');
    const kopVooraf = new Set(koppen.keys()); // BV2a: welke kop de module al onthield vóór de lijst van deze ronde
    const lijst = await leesLijst();
    if (lijst === MISLUKT) return eind(wachten() ? 'wacht' : 'lijst');
    if (!baas()) return eind('baas');
    // AY3: de ophaalronde kijkt: staat de eigen wijzer in de lijst, dan was het een hapering; anders zegt de eigen logmap aanmaken of weg
    if (wijzerStand !== '') {
      const eigen = toestel.toestelStaat(venster.staat().toestel).profiel;
      if (lijst.some(e => e.naam === eigen + '.json')) wijzerStand = '';
      else { const nrs = await leesLogmapBesluit(eigen); if (nrs !== MISLUKT && nrs.size > 0) wijzerStand = 'aanmaken';
        // BU6 (7.31): geen eigen logbestanden: is gedekt (de gezien kop, opnieuw gelezen, of die eronder) niet lager dan verstuurd
        // (de eigen snede), dan mist er niets
        else if (nrs !== MISLUKT) { koppen.clear(); const g = await gezienKop(); if (g !== MISLUKT) { const sn = toestel.toestelSnede(venster.staat().toestel), eigenNr = Array.isArray(sn) ? inSnede({ kop: { snede: sn } }, eigen) : 0; wijzerStand = (kopOfOnder(g) !== null ? inSnede(kopOfOnder(g), eigen) : 0) >= eigenNr ? 'aanmaken' : 'weg'; } } }
    }
    // stap 4: de wijzers
    // versie 6.50: de eerste ronde leest alle wijzers: zolang dat nog niet gedaan is, is de vraaglijst de lijst met voor
    // elke regel etag = 'alles ' + zijn eTag (een eTag die het toestel niet kent); daarna de lijst zelf
    const vraaglijst = allesGelezen ? lijst : lijst.map(e => ({ naam: e.naam, etag: 'alles ' + e.etag }));
    const plan1 = toestel.toestelOphaalPlan(venster.staat().toestel, vraaglijst, []);
    if (!isObject(plan1) || !Array.isArray(plan1.wijzers)) return eind('afgebroken'); // RAAD 315: geeft het toestel een fout in plaats van een plan, dan eindigt de ronde met afgebroken
    const gelezenWijzers = await tegelijk(plan1.wijzers.map(p => () => leesWijzer(p, lijst)), TEGELIJK); // de eTag die meegaat is de echte uit de lijst
    const wijzers = gelezenWijzers.filter(w => w !== MISLUKT);
    if (wachten()) return eind('wacht');
    if (!baas()) return eind('baas');
    // gedaan na een ronde waarin elke gevraagde wijzer gelezen is en die niet op deze stap eindigde met wacht of baas
    // (RAAD 320: ook als er geen enkele wijzer gevraagd werd)
    if (wijzers.length === gelezenWijzers.length) allesGelezen = true;
    // stap 5: de bestanden, in porties
    const plan2 = toestel.toestelOphaalPlan(venster.staat().toestel, lijst, wijzers);
    if (!isObject(plan2) || !Array.isArray(plan2.bestanden)) return eind('afgebroken');
    // ---- BH (6.95): de kop van het plan lezen en melden, en vergelijken op de plek hier
    const plekNu = () => { try { const s = toestel.toestelBasisStand(venster.staat().toestel); return isObject(s) && isTekst(s.stand) ? s : { stand: 'geen', nr: 0 }; } catch (e) { return { stand: 'geen', nr: 0 }; } };
    const doeBewaard = async f => { let u; try { u = await venster.doe(f); } catch (e) { return MISLUKT; } let ok = false; try { ok = (await venster.bewaard()) === true; } catch (e) { ok = false; } return ok ? u : MISLUKT; };
    // BH5: vergelijken; geeft '' (verder), 'baas' of 'wacht'
    const vergelijk = async () => {
      const st = plekNu(); if (st.stand !== 'hier') return '';
      const nr = st.nr; let k = koppen.get(nr);
      if (k === undefined) { k = await leesKop(nr); if (wachten()) return 'wacht'; if (!baas()) return 'baas'; if (k === MISLUKT) return ''; } // mislukt: niet vergelijken en niets melden
      let uitkomst = 'overslaan';
      if (k !== MIST) {
        let inhoud = null; try { inhoud = await venster.lees(); } catch (e) { inhoud = null; }
        if (isObject(inhoud) && Array.isArray(inhoud.stukken)) {
          const u = await doeBewaard(t => toestel.toestelIndeel(t, inhoud.stukken)); if (u === MISLUKT) return 'baas';
          if (isObject(u) && u.reden === '') {
            try { const na = await venster.lees(), paren = []; for (const [naam, tekst] of na.stukken) { if (!isTekst(tekst)) throw new Error('geen tekst'); paren.push([naam, await sha256Hex(new TextEncoder().encode(tekst))]); }
              const v = kern.basisVergelijk(k.kop, toestel.toestelSnede(venster.staat().toestel), paren); if (!isObject(v) || !['gelijk', 'anders', 'overslaan'].includes(v.uitkomst)) throw new Error('geen uitkomst'); uitkomst = v.uitkomst;
            } catch (e) { uitkomst = 'overslaan'; }
          }
        }
      }
      if (!baas()) return 'baas';
      const st2 = plekNu(); if (st2.stand !== 'hier' || st2.nr !== nr) return ''; // staat het toestel niet meer op hier met hetzelfde nr: niets melden
      if ((await doeBewaard(t => toestel.toestelBasisUitkomst(t, { nr, uitkomst }))) === MISLUKT) return 'baas';
      return '';
    };
    let plan = plan2;
    // BH4: noemt het tweede plan een kop boven 0: lezen en melden vóór er een bestand gehaald wordt
    if (Number.isSafeInteger(plan2.kop) && plan2.kop > 0) {
      const k = await leesKop(plan2.kop);
      if (wachten()) return eind('wacht');
      if (!baas()) return eind('baas');
      if (k !== MISLUKT) { // mislukt: verder met het plan zoals het is
        const melding = k === MIST ? { nr: plan2.kop, mist: true } : { kop: k.kop, hash: k.hash, tijd: k.tijd };
        if ((await doeBewaard(t => toestel.toestelBasisKop(t, melding))) === MISLUKT) return eind('baas');
        if (k !== MIST) onthoudKop(k.kop.nr, k);
      }
    }
    // 6.96: na de stap van de kop (of er een kop was of niet) vergelijken als het toestel op hier staat, ook als het dat bij
    // het begin van de ronde al deed; daarna het plan altijd opnieuw vragen
    { const e = await vergelijk(); if (e !== '') return eind(e); }
    plan = toestel.toestelOphaalPlan(venster.staat().toestel, lijst, wijzers);
    if (!isObject(plan) || !Array.isArray(plan.bestanden)) return eind('afgebroken');
    // BM2 (7.06): het plan waarmee de bestanden gehaald worden zegt start, elke gevraagde wijzer is deze ronde gelezen en deze
    // module probeerde het nog niet zonder succes: de herstelstap met toch onwaar, alleen met een basis.
    // RAAD 455: na een mislukte poging
    // gaat de ronde verder met het plan dat ze al had (op het toestel is niets veranderd). 7.09: gooit de stap een fout,
    // dan probeert de module het niet meer en gaat de fout door (de ronde wordt afgewezen; de volgende ronde leest gewoon).
    // BQ2 (7.23): een onthouden gat geldt hier als start van het plan; het blijft staan (de teller van BM2 houdt het bij drie pogingen).
    if ((plan.start === true || gatOnthouden) && wijzers.length === gelezenWijzers.length && !startMislukt) {
      let e; try { e = await herstelstap(false, wachten, true); } catch (f) { startMislukt = true; throw f; }
      if (e === null) { startMislukt = false; startWacht = 0; gatOnthouden = false; return eind('verder'); } // BU3 (7.31): de pogingen op 0 en het gat gewist
      if (wachten()) { startWacht++; if (startWacht >= 3) startMislukt = true; return eind('wacht'); } // 7.09: hooguit drie pogingen per module
      startMislukt = true; reden = ''; // 7.09: ook als dit venster de baas niet meer is; dat merkt de ronde daarna vanzelf
    }
    // BH7: een wijzer was deze ronde niet te lezen terwijl het toestel op lezen staat: overslaan melden en het plan opnieuw
    // (RAAD 427: bekeken na de stap van de kop, met de plek van dat moment)
    if (wijzers.length !== gelezenWijzers.length) { const st = plekNu();
      if (st.stand === 'lezen' && plan.bestanden.length === 0) { /* 6.96: alleen als het plan van dat moment geen enkel bestand noemt */ if ((await doeBewaard(t => toestel.toestelBasisUitkomst(t, { nr: st.nr, uitkomst: 'overslaan' }))) === MISLUKT) return eind('baas');
        plan = toestel.toestelOphaalPlan(venster.staat().toestel, lijst, wijzers); if (!isObject(plan) || !Array.isArray(plan.bestanden)) return eind('afgebroken'); } }
    // BV2 (7.32): de ronde zou met klaar of (er is nog meer te halen) verder eindigen, dat is `anders`: is dit toestel achter op de gezien kop, dan verder met een onthouden gat
    const slot = async anders => {
      if (gemeld.length > 0 || gatNu || startMislukt || wijzers.length !== gelezenWijzers.length) return eind(anders);
      const st = toestel.toestelBasisStand(venster.staat().toestel), nr = isObject(st) && Number.isSafeInteger(st.gezien) ? st.gezien : 0; if (nr < 1) return eind(anders);
      if (koppen.has(nr)) { if (kopVooraf.has(nr) && isAchterOp(koppen.get(nr), lijst)) { gatOnthouden = true; return eind('verder'); } return eind(anders); }
      const a = andereSnede(); if (a === null || kopGevraagd.has(nr) || ![...a.nrs.keys()].some(q => !lijst.some(e => e.naam === q + '.json'))) return eind(anders);
      kopGevraagd.add(nr); const was = reden; await gezienKop(); reden = was; return eind(anders); // RAAD 488: mislukt het, dan eindigt de ronde zoals ze zou eindigen, zonder reden
    };
    const gestopt = new Set(); let eerste = true, gatNu = false, gezienNu; /* BS3: de gezien kop van deze ronde; undefined: nog niet gevraagd (of het verzoek mislukte) */
    const pasToe = async bestanden => { // geeft false als de ronde met baas eindigt
      const w = eerste ? wijzers : [];
      if (w.length === 0 && bestanden.length === 0) return true;
      eerste = false;
      let u;
      try { u = await venster.doe(t => toestel.toestelOpgehaald(t, { wijzers: w, bestanden })); } catch (e) { return false; }
      let ok = false; try { ok = (await venster.bewaard()) === true; } catch (e) { ok = false; } // RAAD 316: een bewaard() die mislukt telt als onwaar
      if (!ok) return false;
      // BS3 (7.29): voor elk gemeld bestand met reden ontbreekt, in volgorde, zolang er deze ronde nog geen gat is en de module
      // nog mag beginnen: dekt de gezien kop het, dan het bestand nog één keer lezen; alleen een 404 maakt het een gat.
      // RAAD 473: het gat is onthouden vanaf hier, ook als de ronde daarna eerder eindigt
      if (isObject(u) && Array.isArray(u.gemeld)) for (const g of u.gemeld) {
        if (gatNu || startMislukt) break;
        if (!isObject(g) || g.reden !== 'ontbreekt' || !isTekst(g.profiel) || !Number.isSafeInteger(g.nr)) continue;
        if (gezienNu === undefined) { const g2 = await gezienKop(); if (g2 !== MISLUKT) gezienNu = g2; }
        const k = gezienNu === undefined ? null : kopOfOnder(gezienNu); if (k === null || g.nr > inSnede(k, g.profiel)) continue; // BU2: de kop, of die eronder
        const b = await leesBestand({ profiel: g.profiel, nr: g.nr }); if (b !== MISLUKT && b.bestand === null && b.gemaakt === undefined) { gatNu = true; gatOnthouden = true; }
      }
      if (isObject(u) && Array.isArray(u.gemeld)) for (const g of u.gemeld) { gemeld.push(g); if (g && g.reden !== 'wijzer' && g.reden !== 'teller') gestopt.add(g.profiel); }
      return true;
    };
    if (plan.bestanden.length === 0) { if (!(await pasToe([]))) return eind('baas'); { const e = await vergelijk(); if (e !== '') return eind(e); } return slot('klaar'); }
    for (let i = 0; i < plan.bestanden.length; i += PORTIE) {
      const portie = plan.bestanden.slice(i, i + PORTIE).filter(b => !gestopt.has(b.profiel));
      const gelezen = await tegelijk(portie.map(b => () => leesBestand(b)), TEGELIJK);
      const mis = gelezen.indexOf(MISLUKT);
      if (!(await pasToe(mis < 0 ? gelezen : gelezen.slice(0, mis)))) return eind('baas');
      { const e = await vergelijk(); if (e !== '') return eind(e); } // BH6: na elke toegepaste portie, vóór de volgende
      if (mis >= 0) return eind(wachten() ? 'wacht' : 'afgebroken');
    }
    // BS3 (7.29): er is een gat en de module mag nog beginnen: na alle porties verder (ook als er iets gemeld is)
    // is er deze ronde een gevraagde wijzer niet gelezen, dan blijft het gat onthouden maar eindigt de ronde zoals zonder gat
    if (gatNu && !startMislukt && wijzers.length === gelezenWijzers.length) return eind('verder');
    // stap 6 (6.68): er waren bestanden, er is niets gemeld en het toestel vraagt er nu nog meer: verder
    if (gemeld.length === 0) {
      const plan3 = toestel.toestelOphaalPlan(venster.staat().toestel, lijst, []);
      if (isObject(plan3) && Array.isArray(plan3.bestanden) && plan3.bestanden.length > 0) return slot('verder'); // RAAD 356: geeft het toestel hier geen plan, dan klaar
    }
    return slot('klaar');
  }
  // AU6: één ding tegelijk: ophaalrondes en verstuurrondes gaan in de volgorde waarin ze gevraagd zijn; wie een ronde
  // vraagt van een soort die al loopt of wacht, krijgt de belofte van die ronde; een ronde die met een fout eindigt
  // houdt de volgende niet tegen
  let staart = Promise.resolve(); const lopend = { ophaal: null, verstuur: null, herstel: null, basis: null, ruim: null };
  const vraag = (soort, f) => {
    if (lopend[soort] === null) {
      const p = staart.then(f); lopend[soort] = p;
      const klaar = () => { if (lopend[soort] === p) lopend[soort] = null; };
      staart = p.then(klaar, klaar);
    }
    return lopend[soort];
  };
  // ---- BI (6.97): een basis maken en wegschrijven. Geeft bevroren { uitkomst, reden, nr }; uitkomst is baas, wacht, niet,
  // mislukt, gemaakt of verloren.
  const STUK_MAX = 2097152;
  async function basisRondeKern() {
    reden = '';
    const eind = (uitkomst, nr) => Object.freeze({ uitkomst, reden, nr: nr || 0, wachtTot }), niet = r => Object.freeze({ uitkomst: 'niet', reden: isTekst(r) && r !== '' ? r : 'gebruik', nr: 0, wachtTot }); // BL1 (7.02): ook wachtTot
    const wachten = () => nu() < wachtTot, tt = () => venster.staat().toestel;
    const doeBewaard = async f => { let u; try { u = await venster.doe(f); } catch (e) { return MISLUKT; } let ok = false; try { ok = (await venster.bewaard()) === true; } catch (e) { ok = false; } return ok ? u : MISLUKT; };
    const redenVan = u => (isObject(u) ? (isTekst(u.fout) ? u.fout : u.reden) : 'gebruik'); // RAAD 432: een fout van het toestel telt als reden
    // a
    if (!isBaas()) return eind('baas');
    if (wachten()) return eind('wacht');
    let ts; try { ts = toestel.toestelStaat(tt()); } catch (e) { ts = null; }
    if (!isObject(ts) || ts.wachtend > 0 || ts.verzegeld === true || ts.apart > 0 || ts.gestopt === true) return niet('bezig');
    // b
    let inhoud; try { inhoud = await venster.lees(); } catch (e) { return niet('lees'); }
    if (!isObject(inhoud) || !Array.isArray(inhoud.stukken)) return niet('lees');
    const ui = await doeBewaard(t => toestel.toestelIndeel(t, inhoud.stukken)); if (ui === MISLUKT) return eind('baas');
    if (redenVan(ui) !== '') return niet(redenVan(ui));
    // c
    let na; try { na = await venster.lees(); } catch (e) { return niet('lees'); }
    if (!isObject(na) || !Array.isArray(na.stukken)) return niet('lees');
    const stukken = [], tekstVan = new Map();
    for (const paar of na.stukken) { if (!Array.isArray(paar) || !isTekst(paar[0]) || !isTekst(paar[1])) return niet('lees'); const bytes = new TextEncoder().encode(paar[1]); if (bytes.length > STUK_MAX) return niet('groot'); stukken.push([paar[0], await sha256Hex(bytes), bytes.length]); tekstVan.set(paar[0], paar[1]); }
    // d
    let st; try { st = toestel.toestelBasisStand(tt()); } catch (e) { st = null; }
    if (!isObject(st) || !Number.isSafeInteger(st.nr)) return niet('gebruik');
    let vorig = null, kopV = null;
    if (st.nr > 0) {
      let k = koppen.get(st.nr);
      if (k === undefined) { k = await leesKop(st.nr); if (wachten()) return eind('wacht'); if (!isBaas()) return eind('baas'); if (k === MISLUKT) return eind('mislukt'); }
      // BU4 (7.31): is de vorige kop weg, dan verder op wat het toestel onthield (niet als het hem anders vond); het nakijken vervalt
      if (k === MIST && (st.anders === true || !isTekst(st.hash) || st.hash === '')) return niet('vorig');
      kopV = k === MIST ? null : k.kop; vorig = { nr: st.nr, hash: k === MIST ? st.hash : k.hash };
      // e
      if (kopV !== null && (!(st.bevestigd >= st.nr) || vorig.hash !== st.hash)) { // BU4: ook als er een andere kop met dit nr staat
        const paren = stukken.map(s => [s[0], s[1]]); let d1 = toestel.toestelBasisDekt(tt(), { kop: kopV, stukken: paren, teksten: [] });
        if (isObject(d1) && d1.reden === 'ophalen') { const hashIn = new Map(kopV.stukken.map(s => [s[0], s[1]])), teksten = []; let mist = false; // BU4 (7.31): mist er een stuk, dan valt er niets na te kijken (bij anders: niet, reden vorig)
          for (const naam of d1.nodig) { const s = await leesStuk(hashIn.get(naam)); if (wachten()) return eind('wacht'); if (!isBaas()) return eind('baas'); if (s === MISLUKT) return eind('mislukt'); if (s === MIST) { if (st.anders === true) return niet('vorig'); mist = true; break; } teksten.push([naam, s.tekst]); }
          d1 = mist ? { reden: '' } : toestel.toestelBasisDekt(tt(), { kop: kopV, stukken: paren, teksten }); }
        if (redenVan(d1) !== '') return niet(redenVan(d1));
      }
    }
    // f
    const tb = toestel.toestelBasis(tt(), { stukken, vorig });
    if (redenVan(tb) !== '' || !isTekst(tb.kop)) return niet(redenVan(tb));
    // g (BU5, 7.31): van elk stuk kijken of het er staat, hooguit zes tegelijk; daarna wat 404 gaf één voor één aanmaken
    const kijk = await tegelijk(stukken.map(s => () => verzoek(B + 'basis/stuk/' + s[1] + '?$select=id', 'json')), TEGELIJK); if (wachten()) return eind('wacht'); if (!isBaas()) return eind('baas'); if (kijk.includes(MISLUKT)) return eind('mislukt');
    for (let i = 0; i < stukken.length; i++) { if (kijk[i].status === 200) continue;
      const a2 = await schrijf(B + 'basis/stuk/' + stukken[i][1] + ':/content' + NIET_BESTAAN, { 'Content-Type': 'application/octet-stream' }, await verkeerVorm(tekstVan.get(stukken[i][0]))); if (wachten()) return eind('wacht'); if (!isBaas()) return eind('baas');
      if (a2 === MISLUKT || (a2.status !== 200 && a2.status !== 409)) return eind('mislukt'); }
    // h: de kop
    const nr = tb.nr, hashKop = await hashVan(tb.kop);
    const gemaakt = async () => { if ((await doeBewaard(t => toestel.toestelBasisGemaakt(t, { nr, hash: hashKop, klok: nu() }))) === MISLUKT) return eind('baas'); let l = null; try { l = kern.basisKopLees(tb.kop); } catch (e) { l = null; } if (isObject(l) && isObject(l.kop)) onthoudKop(nr, { kop: l.kop, hash: hashKop }); return eind('gemaakt', nr); };
    const a3 = await schrijf(kopPad(nr) + ':/content' + NIET_BESTAAN, { 'Content-Type': 'application/octet-stream' }, await verkeerVorm(tb.kop));
    if (wachten()) return eind('wacht'); if (!isBaas()) return eind('baas');
    if (a3 !== MISLUKT && a3.status === 200) return gemaakt();
    if (a3 !== MISLUKT && a3.status !== 409) return eind('mislukt');
    // 409 of geen antwoord (RAAD 433: elk verzoek dat mislukt telt hier als "geen antwoord"): de kop met dat nr lezen
    const k = await leesKop(nr); if (wachten()) return eind('wacht'); if (!isBaas()) return eind('baas');
    if (k === MISLUKT || k === MIST) return eind('mislukt');
    if (k.hash === hashKop) return gemaakt();
    if ((await doeBewaard(t => toestel.toestelBasisKop(t, { kop: k.kop, hash: k.hash, tijd: k.tijd }))) === MISLUKT) return eind('baas');
    onthoudKop(nr, k); return eind('verloren', nr);
  }
  const basisRonde = () => vraag('basis', basisRondeKern);
  // BL1 (7.02): een basis maken als het tijd is. Dezelfde soort in de rij als basisRonde. Geeft bevroren { uitkomst, reden, nr, wachtTot }.
  // 7.04: telefoon gaat ongewijzigd naar toestelBasisNodig; zegt die gebruik (of een andere fout), dan wordt de belofte afgewezen. RAAD 450: een toestelfunctie of venster dat gooit laat de belofte
  // afwijzen, zoals bij de andere rondes (behalve venster.doe en bewaard bij het melden: dat is baas, als in BI).
  async function basisAlsNodigKern(telefoon) {
    reden = '';
    const uit = (uitkomst, r, nr) => Object.freeze({ uitkomst, reden: r, nr: nr || 0, wachtTot });
    if (!isBaas()) return uit('baas', '');
    if (nu() < wachtTot) return uit('wacht', '');
    if (!allesGelezen || wijzerStand === 'vermist' || wijzerStand === 'weg') return uit('niet', 'ophalen');
    const n = toestel.toestelBasisNodig(venster.staat().toestel, { klok: nu(), telefoon });
    if (isObject(n) && isTekst(n.fout)) throw new Error('syncverkeer: toestelBasisNodig gaf ' + n.fout);
    if (!isObject(n) || n.nodig !== true) return uit('niet', 'tijd');
    const meld = async (uitkomst, r) => { const melding = { klok: nu(), uitkomst, reden: r }; try { await venster.doe(t => toestel.toestelBasisPoging(t, melding)); return (await venster.bewaard()) === true; } catch (e) { return false; } };
    let u; try { u = await basisRondeKern(); } catch (e) { await meld('mislukt', 'fout'); throw e; } // 7.04: eerst een poging mislukt met reden fout, dan de fout door
    if (!['verloren', 'niet', 'mislukt'].includes(u.uitkomst)) return u; // baas en wacht: niets melden; gemaakt ook niet (7.04: het toestel weet het al, BK4)
    const gemeld = await meld(u.uitkomst, isTekst(u.reden) ? u.reden : '');
    if (!gemeld || !isBaas()) return uit('baas', '');
    return uit(u.uitkomst, u.reden, u.nr);
  }
  const basisAlsNodig = telefoon => vraag('basis', () => basisAlsNodigKern(telefoon));
  // ---- BP (7.17): opruimen: het verkeer haalt de logbestanden van het plan van het toestel weg
  const RUIM_PORTIE = 50, RUIM_MEEST = 100;
  // BP1: één logbestand weghalen: 'weg' (204), 'was' (404) of MISLUKT. Het pad is dat van het aanmaken (AU2) zonder :/content
  async function haalWeg(b) {
    const a = await verzoekMet(() => haal(B + 'log/' + b.profiel + '/' + b.nr + '.json', { method: 'DELETE' }), null, false, false, true);
    return a === MISLUKT ? MISLUKT : a.status === 404 ? 'was' : 'weg';
  }
  // BP2: de lijst van de koppen: [{ nr, tijd }] of MISLUKT; bestaat de map niet: leeg. RAAD 465: met $top=200 als de andere lijsten
  async function leesKoppenLijst() {
    const uit = []; let pad = B + 'basis/kop:/children?$select=name,createdDateTime&$top=200';
    for (let pagina = 1; ; pagina++) {
      const antwoord = await verzoek(pad, 'json');
      if (antwoord === MISLUKT) return MISLUKT;
      if (antwoord.status === 404) return pagina === 1 ? uit : MISLUKT;
      const j = antwoord.lijf;
      if (!isObject(j) || !Array.isArray(j.value)) return MISLUKT;
      for (const r of j.value) if (r !== null && typeof r === 'object' && isTekst(r.name) && /^[0-9]{6}\.json$/.test(r.name)) uit.push({ nr: Number(r.name.slice(0, 6)), tijd: Date.parse(r.createdDateTime) }); // 7.18: elke naam van zes cijfers, ook nr 0 of een datum die niet leest (tijd is dan geen getal); het toestel kijkt de vorm na
      const verder = j['@odata.nextLink'];
      if (verder === undefined || verder === null) return uit;
      if (!isTekst(verder) || verder === '') return MISLUKT;
      if (pagina >= MAX_PAGINAS) return MISLUKT;
      pad = verder;
    }
  }
  // BP3: ruimAlsNodig(). Geeft bevroren { uitkomst, reden, weg, wachtTot }.
  // RAAD 466: geeft een toestelfunctie een fout in plaats van een antwoord, of gooit er iets, dan wordt de belofte afgewezen
  // (na stap c2 is de poging dan al geteld). 7.18: een plan met iets anders dan een geldige id (AX3) en een nr dat een veilig
  // geheel getal van 1 of hoger is wordt niet uitgevoerd: mislukt met reden toestel.
  async function ruimAlsNodigKern() {
    reden = '';
    let echt = 0;
    const uit = (uitkomst, r) => Object.freeze({ uitkomst, reden: r, weg: echt, wachtTot }), wachten = () => nu() < wachtTot, tt = () => venster.staat().toestel;
    const eis = (u, wat) => { if (!isObject(u) || isTekst(u.fout)) throw new Error('syncverkeer: ' + wat + ' gaf geen antwoord' + (isObject(u) ? ' (' + u.fout + ')' : '')); return u; };
    if (!isBaas()) return uit('baas', '');
    if (wachten()) return uit('wacht', '');
    if (!allesGelezen || wijzerStand === 'vermist' || wijzerStand === 'weg') return uit('niet', 'ophalen');
    const n = eis(toestel.toestelRuimNodig(tt(), { klok: nu() }), 'toestelRuimNodig');
    if (n.nodig !== true) return uit('niet', 'tijd');
    // melden: false als dit venster de baas niet (meer) is
    const meldGedaan = async weg => { let u; try { u = await venster.doe(t => toestel.toestelRuimGedaan(t, { klok: nu(), weg })); } catch (e) { return false; } let ok = false; try { ok = (await venster.bewaard()) === true; } catch (e) { ok = false; } if (!ok) return false; eis(u, 'toestelRuimGedaan'); return true; };
    // BP4: het einde: de genoemde uitkomst, anders wacht als er gewacht moet worden, anders mislukt met de reden van het verzoek
    const einde = naam => (naam ? uit(naam, '') : wachten() ? uit('wacht', '') : uit('mislukt', reden));
    // c2 (7.18): de poging telt vanaf hier, voor de lijst en voor elk weghalen
    if (!(await meldGedaan([]))) return uit('baas', '');
    {
      const lijstK = await leesKoppenLijst(); if (lijstK === MISLUKT) return einde();
      const grens = eis(toestel.toestelRuimGrens(tt(), { koppen: lijstK }), 'toestelRuimGrens').nr;
      if (!(Number.isSafeInteger(grens) && grens >= 1)) return einde('niets');
      let k = koppen.get(grens);
      if (k === undefined) { k = await leesKop(grens); if (k === MISLUKT) return einde(); if (k === MIST) return einde('niets'); }
      const plan = eis(toestel.toestelRuimPlan(tt(), { koppen: lijstK, kop: { nr: grens, snede: k.kop.snede } }), 'toestelRuimPlan').bestanden;
      if (!Array.isArray(plan) || !plan.every(b => isObject(b) && isTekst(b.profiel) && ID_GELDIG.test(b.profiel) && Number.isSafeInteger(b.nr) && b.nr >= 1)) return uit('mislukt', 'toestel');
      if (plan.length === 0) return einde('niets');
      for (let i = 0; i < plan.length;) {
        if (!isBaas()) return uit('baas', ''); // geen verzoek van een venster dat de baas niet meer is
        const portie = plan.slice(i, i + Math.min(RUIM_PORTIE, RUIM_MEEST - echt)); i += portie.length;
        const af = await tegelijk(portie.map(b => () => haalWeg(b)), TEGELIJK);
        echt += af.filter(a => a === 'weg').length;
        if (!(await meldGedaan(portie.filter((b, j) => af[j] !== MISLUKT).map(b => ({ profiel: b.profiel, nr: b.nr }))))) return uit('baas', '');
        if (af.includes(MISLUKT) || wachten()) return einde();
        if (echt >= RUIM_MEEST) break;
      }
      return einde('klaar');
    }
  }
  const ruimAlsNodig = () => vraag('ruim', ruimAlsNodigKern);
  const ophaalRonde = () => vraag('ophaal', ronde);
  const verstuurRonde = () => vraag('verstuur', stuurRonde);
  const herstelRonde = toch => vraag('herstel', () => herstelRondeKern(toch)); // RAAD 367: loopt of wacht er al een herstelronde, dan krijgt de aanroeper die belofte (met de toch van toen)
  const nietVers = () => { meting = null; };
  const isBezig = () => lopend.ophaal !== null || lopend.verstuur !== null || lopend.herstel !== null || lopend.basis !== null || lopend.ruim !== null; // RAAD 468: ook het opruimen telt als bezig
  const staat = () => Object.freeze({ bezig: isBezig(), wachtTot, vers: isVers(), wijzer: wijzerStand });
  const isBaas = () => { try { return venster.staat().baas === true; } catch (e) { return false; } };
  // AV1: klaarzetten: is het venster de baas en zegt het plan de stap bestand, dan de vorm maken en onthouden: true
  async function klaarzetten() {
    if (!isBaas()) return false;
    const plan = toestel.toestelVerstuurPlan(venster.staat().toestel, { klok: nu(), vers: isVers() });
    if (!isObject(plan) || plan.stap !== 'bestand') return false;
    if (!heeftVorm(plan)) await maakVorm(plan);
    return true;
  }
  // AV2: verstuurNu (bij wegklikken): de toetsen en het begin van de twee verzoeken gebeuren in deze aanroep zelf
  function verstuurNu() {
    const zonder = uitkomst => Promise.resolve(Object.freeze({ uitkomst, reden: '', wachtTot }));
    if (!isBaas()) return zonder('baas');
    if (isBezig()) return zonder('bezig');
    if (nu() < wachtTot) return zonder('wacht');
    if (!allesGelezen) return zonder('ophalen');
    if (wijzerStand !== '') return zonder('niets'); // AY4
    const t = venster.staat().toestel, plan = toestel.toestelVerstuurPlan(t, { klok: nu(), vers: isVers() });
    if (!isObject(plan) || plan.stap !== 'bestand' || !isTekst(plan.teller) || plan.noemt === true) return zonder('niets'); // BS7 (7.29): bij noemt is er geen tijd om te kijken
    const p = toestel.toestelStaat(t).profiel;
    if (isTekst(plan.etag) && plan.etag !== '' && !nummers.has(p)) return zonder('niets'); // AZ4 (6.82): bij wegklikken kan niet eerst iets gevraagd worden
    if (!heeftVorm(plan)) return zonder('niets');
    // allebei met keepalive als de bytes van het bestand plus de UTF-8-bytes van de tekst van de wijzer samen hooguit 60000 zijn
    const keepalive = vorm.bytes.length + new TextEncoder().encode(plan.teller).length <= KEEPALIVE_MAX;
    reden = '';
    const pb = maakBestand(p, plan, keepalive), pw = schrijfWijzer(p, { nr: plan.nr, tekst: plan.teller, etag: plan.etag }, keepalive);
    const verwerk = async () => {
      const [ub, uw] = await Promise.all([pb, pw]);
      const eind = uitkomst => Object.freeze({ uitkomst, reden, wachtTot }), wachten = () => nu() < wachtTot;
      // eerst het bestand; eindigt dat met baas, dan is de uitkomst baas en wordt de wijzer niet verwerkt
      try { await venster.doe(tt => toestel.toestelVerstuurd(tt, Object.assign({ soort: 'bestand', profiel: p, nr: plan.nr }, ub))); } catch (e) { if (!isBaas()) return eind('baas'); throw e; }
      const eindBestand = ub.uitkomst === 'mislukt' ? (wachten() ? 'wacht' : 'mislukt') : null;
      let eindWijzer = null;
      try { await venster.doe(tt => toestel.toestelVerstuurd(tt, Object.assign({ soort: 'teller', profiel: p }, uw))); } catch (e) { if (!isBaas()) eindWijzer = 'baas'; else throw e; }
      if (eindWijzer === null) {
        if (uw.uitkomst === 'mislukt') { if (wijzerWeg) { wijzerStand = 'vermist'; eindWijzer = 'ophalen'; } /* AY2 */ else eindWijzer = wachten() ? 'wacht' : 'mislukt'; }
        else if (uw.uitkomst === 'gezet' && !isVers()) { meld(traagNu ? 'netwerk' : 'storing'); eindWijzer = 'mislukt'; }
      }
      return eind(eindBestand || eindWijzer || 'klaar');
    };
    // dit telt als een lopende verstuurronde (AU6)
    const belofte = verwerk(); lopend.verstuur = belofte;
    const klaar = () => { if (lopend.verstuur === belofte) lopend.verstuur = null; };
    staart = Promise.all([staart, belofte.then(klaar, klaar)]);
    return belofte;
  }
  return Object.freeze({ ophaalRonde, verstuurRonde, verstuurNu, klaarzetten, herstelRonde, basisRonde, basisAlsNodig, ruimAlsNodig, nietVers, staat });
}

// ---- AV3 tot AV8: het ritme
const RITME_OPHAAL = 180000, RITME_OPHAAL_MOBIEL = 300000, RITME_WERK = 2000, RITME_VERSTUUR = 15000, RITME_TERUG = 15000, RITME_TUSSEN = 2000, RITME_KLOK_TERUG = 60000;
const RITME_WACHT = [15000, 30000, 60000, 120000, 240000, 300000], NOOIT = Infinity, NOG_NOOIT = -Infinity;
function verkeerRitme(keuze) {
  const isF = x => typeof x === 'function';
  const mis = wat => { throw new Error('syncverkeer: ' + wat + ' is geen functie'); };
  if (keuze === null || keuze === undefined) throw new Error('syncverkeer: geen keuze');
  const verkeer = keuze.verkeer;
  for (const n of ['ophaalRonde', 'verstuurRonde', 'verstuurNu', 'klaarzetten', 'herstelRonde', 'basisAlsNodig', 'ruimAlsNodig']) if (verkeer === null || verkeer === undefined || !isF(verkeer[n])) mis('keuze.verkeer.' + n);
  for (const n of ['nu', 'wekker', 'zichtbaar', 'online', 'mobiel', 'meld']) if (keuze[n] !== undefined && !isF(keuze[n])) mis('keuze.' + n);
  const nu = keuze.nu !== undefined ? keuze.nu : () => Date.now();
  const wekker = keuze.wekker !== undefined ? keuze.wekker : (f, ms) => { const t = setTimeout(f, ms); return () => clearTimeout(t); };
  const ja = () => true, nee = () => false;
  const zichtbaar = keuze.zichtbaar !== undefined ? keuze.zichtbaar : ja, online = keuze.online !== undefined ? keuze.online : ja, mobiel = keuze.mobiel !== undefined ? keuze.mobiel : nee;
  // AV4: wat het ritme onthoudt. Het begin van een ronde die er nog nooit was, rekent als min oneindig (AV4, 6.64).
  let gesloten = false, werk = false, werkSinds = 0, tikken = 0, wilOphalen = false, verder = false, eerstOphalen = false, weerOphalen = 0, gezien = NOG_NOOIT;
  const keer = { ophaal: 0, verstuur: 0 }, tot = { ophaal: 0, verstuur: 0 }, begin = { ophaal: NOG_NOOIT, verstuur: NOG_NOOIT, herstel: NOG_NOOIT };
  let herstel = ''; // AX5: leeg, ja of toch
  let wachtTot = 0, gestopt = '', stil = '', uitkomst = '', reden = '', inBeurt = false, zegAf = null;
  const staat = () => Object.freeze({ bezig: inBeurt, uitkomst, reden, wachtTot: Math.max(wachtTot, tot.ophaal, tot.verstuur), gestopt, stil, wachtend: werk });
  const meld = () => { if (keuze.meld !== undefined) { try { keuze.meld(staat()); } catch (e) { /* een meld die gooit, verandert niets */ } } };
  // AV5: wanneer is iets aan de beurt (een tijdstip, of NOOIT)
  const mag = () => !gesloten && gestopt === '' && zichtbaar() === true && online() === true;
  const tijdHerstel = () => herstel !== '' && mag() ? Math.max(wachtTot, tot.ophaal, begin.herstel + RITME_TUSSEN) : NOOIT; // AX5
  const tijdOphaal = () => mag() && herstel === '' ? Math.max(wachtTot, tot.ophaal, wilOphalen || keer.ophaal > 0 ? 0 : begin.ophaal + (mobiel() === true ? RITME_OPHAAL_MOBIEL : RITME_OPHAAL), begin.ophaal + RITME_TUSSEN) : NOOIT; // 6.66: nooit voor het begin van de laatste ophaalronde plus 2000
  const tijdVerstuur = () => !mag() || herstel !== '' || stil !== '' || !werk || eerstOphalen ? NOOIT : Math.max(wachtTot, tot.verstuur, verder ? 0 : Math.max(werkSinds + RITME_WERK, begin.verstuur + RITME_VERSTUUR), begin.verstuur + RITME_TUSSEN); // 6.66: ook niet als verder waar is
  // AV7: een uitkomst verwerken
  const verwerk = (soort, u, tikkenToen) => {
    const o = u !== null && typeof u === 'object' && isTekst(u.uitkomst) ? u : { uitkomst: 'fout', reden: '' }; // AV6 (6.64): iets dat geen object met een tekst uitkomst is, telt als fout
    uitkomst = o.uitkomst; reden = isTekst(o.reden) ? o.reden : '';
    if (typeof o.wachtTot === 'number' && Number.isFinite(o.wachtTot)) wachtTot = Math.max(wachtTot, o.wachtTot);
    if (soort === 'verstuur') { verder = false; if (uitkomst !== 'ophalen') weerOphalen = 0; } // AV7 (6.66): elke andere uitkomst van een verstuurronde of verstuurNu zet weerOphalen op 0
    if (soort === 'ophaal' && o.werk === true && !werk) { werk = true; werkSinds = nu(); } // BL3 (7.04): werk zonder wijziging; de tel van de wijzigingen blijft. RAAD 452: bij elke uitkomst, alleen bij precies true
    const nul = () => { keer[soort] = 0; tot[soort] = 0; };
    if (uitkomst === 'klaar') { nul(); if (soort === 'verstuur') { if (tikken === tikkenToen) werk = false; } else if (eerstOphalen) { eerstOphalen = false; verder = true; } }
    else if (uitkomst === 'verder') { nul(); if (soort === 'verstuur') verder = true; else { wilOphalen = true; if (eerstOphalen) { eerstOphalen = false; verder = true; } } } // 6.68: na een ophaalronde is er meer op te halen
    else if (uitkomst === 'ophalen') { wilOphalen = true; eerstOphalen = true;
      // AV7 (6.66): de n-de keer achter elkaar (n minstens 2) dat het versturen om ophalen vraagt: het ophalen wacht; RAAD 352: een ophaalronde die ophalen geeft telt niet mee
      if (soort === 'verstuur') { weerOphalen++; if (weerOphalen >= 2) tot.ophaal = nu() + RITME_WACHT[Math.min(weerOphalen - 2, RITME_WACHT.length - 1)]; } }
    else if (uitkomst === 'baas') gestopt = 'baas';
    else if (uitkomst === 'nieuweId' || uitkomst === 'herstel') { nul(); stil = uitkomst; }
    else if (uitkomst === 'rem' && soort === 'verstuur') stil = 'rem'; // AX5: na een verstuurronde of verstuurNu met uitkomst rem
    else if (uitkomst === 'wacht') { if (soort === 'ophaal') wilOphalen = true; } // 6.69: opnieuw zodra het wachten om is
    else if (uitkomst === 'bezig' || uitkomst === 'niets') { /* verder niets */ }
    else if (reden === 'toegang') gestopt = 'toegang';
    else if (reden === 'wijzer') stil = 'wijzer';
    else { tot[soort] = nu() + RITME_WACHT[Math.min(keer[soort], RITME_WACHT.length - 1)]; keer[soort]++; }
  };
  const fout = { uitkomst: 'fout', reden: '' };
  const wacht = async f => { try { return await f(); } catch (e) { return fout; } }; // een ronde die met een fout eindigt telt als de uitkomst fout
  // AV8 (6.65): mag er na een verstuurNu die niets gaf meteen een beurt beginnen waarin het versturen aan de beurt is
  const magDwingen = () => !gesloten && herstel === '' && gestopt === '' && stil === '' && online() === true && werk && !eerstOphalen && nu() >= Math.max(wachtTot, tot.verstuur);
  // AV6: de wekker en een beurt
  function zetWekker() {
    if (zegAf !== null) { const z = zegAf; zegAf = null; try { z(); } catch (e) { /* een afzeggen dat gooit telt niet */ } }
    // 6.69: de klok nakijken: ging hij meer dan 60000 terug, dan beginnen de tijdstippen opnieuw (keer blijft)
    const t0 = nu();
    if (t0 < gezien - RITME_KLOK_TERUG) { begin.ophaal = NOG_NOOIT; begin.verstuur = NOG_NOOIT; begin.herstel = NOG_NOOIT; /* 6.74: ook het begin van de laatste herstelronde */ werkSinds = t0; tot.ophaal = 0; tot.verstuur = 0; wachtTot = 0; }
    gezien = t0;
    if (inBeurt || gesloten) return;
    const t = Math.min(tijdHerstel(), tijdOphaal(), tijdVerstuur());
    if (t === NOOIT) return;
    let dit = null;
    dit = wekker(() => { if (zegAf === dit) zegAf = null; beurt(); }, Math.max(0, t - nu()));
    zegAf = isF(dit) ? dit : null; // RAAD 345: geeft de wekker geen functie terug, dan valt er niets af te zeggen
  }
  async function beurt(dwing) { // dwing (AV8, 6.65): het versturen is in deze beurt aan de beurt, wat AV5 ook zegt
    if (inBeurt || gesloten) return;
    inBeurt = true;
    try {
      // AX5: de herstelronde komt voor het ophalen
      if (tijdHerstel() <= nu()) {
        begin.herstel = nu(); meld();
        const u = await wacht(() => verkeer.herstelRonde(herstel === 'toch'));
        const o = u !== null && typeof u === 'object' && isTekst(u.uitkomst) ? u : { uitkomst: 'fout', reden: '' };
        uitkomst = o.uitkomst; reden = isTekst(o.reden) ? o.reden : '';
        if (typeof o.wachtTot === 'number' && Number.isFinite(o.wachtTot)) wachtTot = Math.max(wachtTot, o.wachtTot);
        if (uitkomst === 'klaar' || uitkomst === 'niets') { keer.ophaal = 0; tot.ophaal = 0; herstel = ''; wilOphalen = true; if (!werk) { werk = true; werkSinds = nu(); } if (stil === 'rem') stil = ''; }
        else if (uitkomst === 'rem') { herstel = ''; stil = 'rem'; }
        else if (uitkomst === 'baas') gestopt = 'baas';
        else if (uitkomst === 'wacht') { /* verder niets */ }
        else if (reden === 'toegang') gestopt = 'toegang';
        else { tot.ophaal = nu() + RITME_WACHT[Math.min(keer.ophaal, RITME_WACHT.length - 1)]; keer.ophaal++; }
      }
      if (tijdOphaal() <= nu()) {
        wilOphalen = false; begin.ophaal = nu(); meld();
        verwerk('ophaal', await wacht(() => verkeer.ophaalRonde()));
        // BL2 (7.02): direct na een ophaalronde die klaar gaf, als er daarna nog een gewone ronde mag: een basis als het tijd is.
        // De uitkomst en reden die het ritme meldt blijven die van de ophaalronde; de wachttijden na een mislukte ronde ook.
        if (uitkomst === 'klaar' && mag() && herstel === '') {
          const ub = await wacht(() => verkeer.basisAlsNodig(mobiel() === true)), b = ub !== null && typeof ub === 'object' && isTekst(ub.uitkomst) ? ub : fout;
          if (typeof b.wachtTot === 'number' && Number.isFinite(b.wachtTot)) wachtTot = Math.max(wachtTot, b.wachtTot);
          if (b.uitkomst === 'gemaakt') { if (!werk) { werk = true; werkSinds = nu(); } verder = true; } // er is werk (de tel van de wijzigingen blijft) en de verstuurronde komt meteen
          else if (b.uitkomst === 'baas') gestopt = 'baas';
          else if (b.uitkomst === 'mislukt' && b.reden === 'toegang') gestopt = 'toegang';
        }
        // BP5 (7.17): direct na basisAlsNodig, onder dezelfde voorwaarde (opnieuw getoetst: na baas of toegang mag er geen ronde meer)
        if (uitkomst === 'klaar' && mag() && herstel === '') {
          const ur = await wacht(() => verkeer.ruimAlsNodig()), r = ur !== null && typeof ur === 'object' && isTekst(ur.uitkomst) ? ur : fout;
          if (typeof r.wachtTot === 'number' && Number.isFinite(r.wachtTot)) wachtTot = Math.max(wachtTot, r.wachtTot);
          if (r.uitkomst === 'baas') gestopt = 'baas';
          else if (r.uitkomst === 'mislukt' && r.reden === 'toegang') gestopt = 'toegang';
        }
        await wacht(() => verkeer.klaarzetten()); // een fout daarvan telt niet
      }
      // RAAD 350: na een ophaalronde in dezelfde beurt gelden de voorwaarden van 6.65 opnieuw (behalve dat de uitkomst niets was)
      if (dwing === true ? magDwingen() : tijdVerstuur() <= nu()) {
        const toen = tikken; begin.verstuur = nu(); meld();
        verwerk('verstuur', await wacht(() => verkeer.verstuurRonde()), toen);
        await wacht(() => verkeer.klaarzetten());
      }
    } finally { inBeurt = false; }
    meld(); zetWekker();
  }
  // AV8: de seintjes; elk eindigt met de wekker zetten
  const gewijzigd = () => { if (!werk) { werk = true; werkSinds = nu(); } tikken++; zetWekker(); };
  const terug = () => { if (gestopt === 'baas') gestopt = ''; if (stil === 'wijzer') stil = ''; /* AY5: dan kijkt het verkeer opnieuw */ if (nu() - begin.ophaal >= RITME_TERUG) wilOphalen = true; if (!werk) { werk = true; werkSinds = nu(); } zetWekker(); }; // 6.67: er kan werk wachten van een vorige keer (tikken verandert niet)
  const verborgen = () => {
    if (!gesloten && gestopt === '' && stil === '' && online() === true) {
      let p; try { p = Promise.resolve(verkeer.verstuurNu()); } catch (e) { p = Promise.resolve(fout); }
      p.then(u => u, () => fout).then(u => {
        const naam = u !== null && typeof u === 'object' && isTekst(u.uitkomst) ? u.uitkomst : 'fout';
        if (naam !== 'niets' && naam !== 'bezig') verwerk('verstuur', u, NaN); // een tikken dat nooit gelijk is: er wacht daarna nog werk
        meld();
        if (naam === 'niets' && !inBeurt && magDwingen()) { beurt(true); zetWekker(); } // RAAD 349: de beurt is begonnen; een wekker die nog stond (de app is alweer te zien) wordt afgezegd
        else zetWekker();
      });
    }
    zetWekker();
  };
  const verbonden = () => { keer.ophaal = keer.verstuur = 0; tot.ophaal = tot.verstuur = 0; wilOphalen = true; zetWekker(); };
  const aangemeld = () => { if (gestopt === 'toegang') gestopt = ''; verbonden(); };
  const sluit = () => { gesloten = true; zetWekker(); };
  // AX5: het seintje herstel(toch)
  const herstelSein = toch => { if (toch === true) { herstel = 'toch'; if (stil === 'rem') stil = ''; } else if (herstel === '') herstel = 'ja'; if (gestopt === 'baas') gestopt = ''; zetWekker(); };
  return Object.freeze({ gewijzigd, terug, verborgen, verbonden, aangemeld, herstel: herstelSein, sluit, staat });
}

const Syncverkeer = Object.freeze({ verkeerMaak, verkeerVorm, verkeerOntleed, verkeerRitme });
module.exports = { Syncverkeer };
