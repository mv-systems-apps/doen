'use strict';
// Referentie voor hoofdstuk AT van de regeltabel (versie 6.50): het verkeer met OneDrive, stap 5b-1.
// Gebouwd uit alleen de tekst van AT. De module kent zelf geen netwerk, geen opslag en geen klok: alles komt via
// `keuze`. Gebruikt alleen wat Node zelf heeft. Waar de tekst liet raden staat RAAD met een nummer (zie verslag.md).

const B = '/me/drive/special/approot:/v2/1/';
const LIJST = B + 'wijzer:/children?$select=name,eTag&$top=200';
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
    try { bytes = await doorStroom(bytes, new DecompressionStream('gzip')); } catch (e) { return { bestand: '', hashKlopt: false }; }
  }
  // RAAD 306: bytes die geen geldige UTF-8 zijn worden het vervangteken (geen fout); RAAD 307: een BOM blijft staan
  const inhoud = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
  const plek = inhoud.lastIndexOf('\n');
  const tekst = plek < 0 ? inhoud : inhoud.slice(0, plek);
  const hashKlopt = plek >= 0 && inhoud.slice(plek + 1) === await sha256Hex(new TextEncoder().encode(tekst));
  let bestand; try { bestand = JSON.parse(tekst); } catch (e) { bestand = tekst; }
  if (bestand === null) bestand = '';
  return { bestand, hashKlopt };
}

// hooguit `n` taken tegelijk; de uitkomsten houden de volgorde van `taken`
async function tegelijk(taken, n) {
  const uit = new Array(taken.length); let volgende = 0;
  const werker = async () => { while (volgende < taken.length) { const i = volgende++; uit[i] = await taken[i](); } };
  await Promise.all(Array.from({ length: Math.min(n, taken.length) }, werker));
  return uit;
}

// AT2: verkeerMaak
function verkeerMaak(keuze) {
  const { haal, venster, nu, toestel } = keuze;
  let wachtTot = 0, lopend = null, allesGelezen = false; // allesGelezen: de eerste ronde die alle wijzers las is geweest (AT7 stap 4, per verkeerMaak)
  const MISLUKT = Symbol('mislukt');

  // AT3: één verzoek: het antwoord bij 200 of 404, anders MISLUKT
  async function verzoek(pad) {
    let antwoord;
    try { antwoord = await haal(pad, { method: 'GET', cache: 'no-store' }); /* versie 6.50: een GET dat om verse inhoud vraagt */ } catch (e) { return MISLUKT; }
    // RAAD 308: een antwoord dat geen object met een status is, telt als mislukt
    if (antwoord === null || typeof antwoord !== 'object') return MISLUKT;
    if (antwoord.status === 200 || antwoord.status === 404) return antwoord;
    if (antwoord.status === 429 || antwoord.status === 503) {
      let kop = null;
      try { kop = antwoord.headers.get('Retry-After'); } catch (e) { kop = null; } // RAAD 309: geen headers of een get die gooit: de kop ontbreekt
      let wacht = NaN;
      if (isTekst(kop)) { const k = kop.trim(); wacht = /^[0-9]+$/.test(k) ? Number(k) * 1000 : Date.parse(k) - nu(); } // RAAD 310: de witruimte eromheen gaat eraf, voor cijfers en voor een datum
      if (!(Number.isFinite(wacht) && wacht > 0)) wacht = WACHT_GEWOON;
      if (wacht > WACHT_MAX) wacht = WACHT_MAX;
      wachtTot = Math.max(wachtTot, nu() + wacht);
    }
    return MISLUKT;
  }

  // AT4: de lijst van wijzers; geeft de rij of MISLUKT (niet compleet)
  async function leesLijst() {
    const lijst = []; let pad = LIJST;
    for (let pagina = 1; ; pagina++) {
      const antwoord = await verzoek(pad);
      if (antwoord === MISLUKT) return MISLUKT;
      if (antwoord.status === 404) return pagina === 1 ? lijst : MISLUKT;
      let p; try { p = await antwoord.json(); } catch (e) { return MISLUKT; }
      if (!isObject(p) || !Array.isArray(p.value)) return MISLUKT;
      for (const r of p.value) if (r !== null && typeof r === 'object' && isTekst(r.name) && isTekst(r.eTag)) lijst.push({ naam: r.name, etag: r.eTag });
      const verder = p['@odata.nextLink'];
      if (verder === undefined || verder === null) return lijst;
      if (!isTekst(verder) || verder === '') return MISLUKT;
      if (pagina >= MAX_PAGINAS) return MISLUKT;
      pad = verder;
    }
  }
  // AT4: een wijzer lezen; geeft { profiel, etag, ruw } of MISLUKT (dan is hij er deze ronde niet bij)
  async function leesWijzer(profiel, lijst) {
    const antwoord = await verzoek(B + 'wijzer/' + profiel + '.json:/content');
    if (antwoord === MISLUKT || antwoord.status === 404) return MISLUKT;
    let regel; for (const e of lijst) if (e.naam === profiel + '.json') regel = e; // AT9: staat een profiel twee keer in de lijst, dan telt de laatste regel
    let ruw; try { ruw = JSON.parse(new TextDecoder('utf-8', { ignoreBOM: true }).decode(await antwoord.arrayBuffer())); } catch (e) { ruw = null; } // RAAD 312: mislukt arrayBuffer(), dan ook ruw null
    return { profiel, etag: regel ? regel.etag : undefined, ruw };
  }
  // AT5: een logbestand lezen
  async function leesBestand(b) {
    const pad = B + 'log/' + b.profiel + '/' + b.nr + '.json';
    const kenmerken = await verzoek(pad + '?$select=createdDateTime');
    if (kenmerken === MISLUKT) return MISLUKT;
    const erNiet = { profiel: b.profiel, nr: b.nr, bestand: null, hashKlopt: false };
    if (kenmerken.status === 404) return erNiet;
    let gemaakt;
    try { const j = await kenmerken.json(); gemaakt = Date.parse(j === null || j === undefined ? undefined : j.createdDateTime); } catch (e) { return MISLUKT; } // RAAD 313: json() geeft iets zonder createdDateTime: gemaakt is geen getal (het toestel meldt klok), niet mislukt
    const inhoud = await verzoek(pad + ':/content');
    if (inhoud === MISLUKT) return MISLUKT;
    if (inhoud.status === 404) return erNiet;
    let buffer; try { buffer = await inhoud.arrayBuffer(); } catch (e) { return MISLUKT; }
    const o = await verkeerOntleed(buffer);
    return { profiel: b.profiel, nr: b.nr, gemaakt, bestand: o.bestand, hashKlopt: o.hashKlopt };
  }

  // AT7: één ronde
  async function ronde() {
    const gemeld = [];
    const eind = uitkomst => vries({ uitkomst, gemeld: gemeld.slice(), wachtTot });
    const baas = () => { try { return venster.staat().baas === true; } catch (e) { return false; } }; // RAAD 314: een staat() die gooit telt als "de baas niet"
    const wachten = () => nu() < wachtTot;
    if (!baas()) return eind('baas');
    if (wachten()) return eind('wacht');
    const lijst = await leesLijst();
    if (lijst === MISLUKT) return eind(wachten() ? 'wacht' : 'lijst');
    if (!baas()) return eind('baas');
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
    const gestopt = new Set(); let eerste = true;
    const pasToe = async bestanden => { // geeft false als de ronde met baas eindigt
      const w = eerste ? wijzers : [];
      if (w.length === 0 && bestanden.length === 0) return true;
      eerste = false;
      let u;
      try { u = await venster.doe(t => toestel.toestelOpgehaald(t, { wijzers: w, bestanden })); } catch (e) { return false; }
      let ok = false; try { ok = (await venster.bewaard()) === true; } catch (e) { ok = false; } // RAAD 316: een bewaard() die mislukt telt als onwaar
      if (!ok) return false;
      if (isObject(u) && Array.isArray(u.gemeld)) for (const g of u.gemeld) { gemeld.push(g); if (g && g.reden !== 'wijzer' && g.reden !== 'teller') gestopt.add(g.profiel); }
      return true;
    };
    if (plan2.bestanden.length === 0) { if (!(await pasToe([]))) return eind('baas'); return eind('klaar'); }
    for (let i = 0; i < plan2.bestanden.length; i += PORTIE) {
      const portie = plan2.bestanden.slice(i, i + PORTIE).filter(b => !gestopt.has(b.profiel));
      const gelezen = await tegelijk(portie.map(b => () => leesBestand(b)), TEGELIJK);
      const mis = gelezen.indexOf(MISLUKT);
      if (!(await pasToe(mis < 0 ? gelezen : gelezen.slice(0, mis)))) return eind('baas');
      if (mis >= 0) return eind(wachten() ? 'wacht' : 'afgebroken');
    }
    return eind('klaar');
  }
  function ophaalRonde() {
    if (lopend === null) { lopend = ronde(); const klaar = () => { lopend = null; }; lopend.then(klaar, klaar); }
    return lopend;
  }
  const staat = () => Object.freeze({ bezig: lopend !== null, wachtTot });
  return Object.freeze({ ophaalRonde, staat });
}

const Syncverkeer = Object.freeze({ verkeerMaak, verkeerVorm, verkeerOntleed });
module.exports = { Syncverkeer };
