'use strict';
// Referentie voor de hoofdstukken AT en AU van de regeltabel (versie 6.62): het verkeer met OneDrive, stap 5b-1.
// Gebouwd uit alleen de tekst van AT. De module kent zelf geen netwerk, geen opslag en geen klok: alles komt via
// `keuze`. Gebruikt alleen wat Node zelf heeft. Waar de tekst liet raden staat RAAD met een nummer (zie verslag.md).

const B = '/me/drive/special/approot:/v2/1/';
const LIJST = B + 'wijzer:/children?$select=name,eTag&$top=200';
const SNEL_MS = 10000, VERS_MS = 900000, SPRONG_MS = 2000, MAX_STAPPEN = 12, NIET_BESTAAN = '?@microsoft.graph.conflictBehavior=fail';
const SELECT = '?$select=createdDateTime,size,@microsoft.graph.downloadUrl', WEKKER_MS = 300000;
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
  for (const n of ['staat', 'doe', 'bewaard', 'stelSamen']) if (!heeft(keuze.venster) || !isF(keuze.venster[n])) mis('keuze.venster.' + n);
  for (const n of ['toestelOphaalPlan', 'toestelOpgehaald', 'toestelVerstuurPlan', 'toestelVerstuurd', 'toestelStaat']) if (!heeft(keuze.toestel) || !isF(keuze.toestel[n])) mis('keuze.toestel.' + n);
  // nu en wekker mogen ontbreken (RAAD 328: ontbreken is undefined; null of iets anders dat geen functie is, gooit)
  if (keuze.nu !== undefined && !isF(keuze.nu)) mis('keuze.nu');
  if (keuze.wekker !== undefined && !isF(keuze.wekker)) mis('keuze.wekker');
  if (keuze.loop !== undefined && !isF(keuze.loop)) mis('keuze.loop');
  const loop = keuze.loop !== undefined ? keuze.loop : () => performance.now(); // AU1: een klok die niet verspringt
  const { haal, download, venster, toestel } = keuze;
  const nu = keuze.nu !== undefined ? keuze.nu : () => Date.now();
  const wekker = keuze.wekker !== undefined ? keuze.wekker : (f, ms) => { const t = setTimeout(f, ms); return () => clearTimeout(t); };
  let wachtTot = 0, allesGelezen = false, zonderSelect = false;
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
  async function verzoekMet(begin, lees, vanDownload, schrijven) {
    const gelukt = st => st === 200 || (schrijven && st === 201);
    const gelezen = await metWekker(async () => {
      const a = await begin();
      if (a !== null && typeof a === 'object' && gelukt(a.status)) return { a, lijf: await a[lees]() };
      return { a };
    });
    if (gelezen === MISLUKT) { meld('netwerk'); return MISLUKT; } // geen antwoord (mislukt, gegooid, de wekker) of niet te lezen (AT11)
    const antwoord = gelezen.a;
    if (antwoord !== null && typeof antwoord === 'object' && gelukt(antwoord.status)) return { status: 200, lijf: gelezen.lijf };
    // RAAD 308: een antwoord dat geen object met een status is, telt als mislukt
    if (antwoord === null || typeof antwoord !== 'object') { meld('netwerk'); return MISLUKT; } // RAAD 326: iets dat geen antwoord is, telt als "er kwam geen antwoord"
    if (antwoord.status === 404 && !vanDownload && !schrijven) return { status: 404 };
    if (schrijven && (antwoord.status === 409 || antwoord.status === 412)) return { status: antwoord.status };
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
    const lijst = []; let pad = LIJST;
    for (let pagina = 1; ; pagina++) {
      const antwoord = await verzoek(pad, 'json');
      if (antwoord === MISLUKT) return MISLUKT;
      if (antwoord.status === 404) return pagina === 1 ? lijst : MISLUKT;
      const p = antwoord.lijf;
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
    const kenmerken = async metSelect => {
      const antwoord = await verzoek(pad + (metSelect ? SELECT : ''), 'json');
      if (antwoord === MISLUKT) return MISLUKT;
      if (antwoord.status === 404) return erNiet;
      return antwoord.lijf || {};
    };
    const adresVan = j => { const u = j['@microsoft.graph.downloadUrl']; return isTekst(u) && u !== '' ? u : null; };
    const metSelect = !zonderSelect; // of het verzoek met S ging, ligt vast op het moment dat het verstuurd wordt
    let j = await kenmerken(metSelect);
    if (j === MISLUKT) return MISLUKT;
    if (j === erNiet) return erNiet;
    if (metSelect && adresVan(j) === null) { // voortaan zonder $select, en de kenmerken van dit bestand nog één keer met alleen P
      zonderSelect = true;
      j = await kenmerken(false);
      if (j === MISLUKT) return MISLUKT;
      if (j === erNiet) return erNiet;
    }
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

  // ---- AU: versturen en meten
  // AU4 (herzien in 6.58): direct vóór haal onthoudt de module nu() en loop(); als het antwoord verwerkt wordt (na het
  // lezen van het lijf) zijn duurKlok en duurLoop bekend. Het antwoord draagt die twee mee in `duur`.
  const schrijf = async (pad, headers, body) => {
    let voor = null;
    const a = await verzoekMet(() => { voor = { klok: nu(), loop: loop() }; return haal(pad, { method: 'PUT', headers, body }); }, 'json', false, true);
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
  // AU2: een logbestand maken; geeft de uitkomst met haar velden
  async function maakBestand(p, plan) {
    const a = await schrijf(B + 'log/' + p + '/' + plan.nr + '.json:/content' + NIET_BESTAAN, { 'Content-Type': 'application/octet-stream' }, await verkeerVorm(plan.tekst));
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
  async function schrijfWijzer(p, plan) {
    traagNu = false; wijzerWeg = false;
    const W = B + 'wijzer/' + p + '.json:/content', headers = { 'Content-Type': 'application/json' };
    const metEtag = isTekst(plan.etag) && plan.etag !== '';
    if (metEtag) headers['If-Match'] = plan.etag;
    const a = await schrijf(metEtag ? W : W + NIET_BESTAAN, headers, plan.tekst);
    if (a === MISLUKT) return { uitkomst: 'mislukt' };
    const gelukt = a.status === 200, j = gelukt && a.lijf !== null && a.lijf !== undefined ? a.lijf : {};
    const mt = gelukt ? metingUit(a) : { velden: {}, traag: false }, m = mt.velden;
    traagNu = mt.traag; // alleen voor AU5; gaat niet mee naar het toestel
    if (gelukt && isTekst(j.eTag)) return Object.assign({ uitkomst: 'gezet', nr: plan.nr, etag: j.eTag }, m);
    // 409, 412, of gelukt zonder eTag: de eigen wijzer lezen: eerst zijn eTag, dan de wijzer zelf zoals AT4 met die eTag
    const k = await verzoek(B + 'wijzer/' + p + '.json?$select=eTag', 'json');
    // versie 6.61: geeft het opvragen van de eTag 404, dan is de eigen wijzer van OneDrive verdwenen: mislukt, en de
    // verstuurronde eindigt met reden wijzer
    if (k !== MISLUKT && k.status === 404) { wijzerWeg = true; return { uitkomst: 'mislukt' }; }
    if (k === MISLUKT || k.lijf === null || k.lijf === undefined || !isTekst(k.lijf.eTag)) return { uitkomst: 'mislukt' };
    const w = await leesWijzer(p, [{ naam: p + '.json', etag: k.lijf.eTag }]);
    if (w === MISLUKT) return { uitkomst: 'mislukt' };
    if (gelukt && isObject(w.ruw) && w.ruw.nr === plan.nr) return Object.assign({ uitkomst: 'gezet', nr: plan.nr, etag: w.etag }, m);
    return { uitkomst: 'gewijzigd', etag: w.etag, ruw: w.ruw };
  }
  // AU5: één verstuurronde
  async function stuurRonde() {
    reden = '';
    const eind = uitkomst => Object.freeze({ uitkomst, reden, wachtTot });
    const baas = () => { try { return venster.staat().baas === true; } catch (e) { return false; } };
    const wachten = () => nu() < wachtTot;
    if (!baas()) return eind('baas');
    if (wachten()) return eind('wacht');
    if (!allesGelezen) return eind('ophalen'); // ben ik nog mezelf komt eerst
    let klokFout = false, bestandAangekomen = false;
    for (let stap = 0; stap < MAX_STAPPEN; stap++) {
      let bewaard = false; try { bewaard = (await venster.bewaard()) === true; } catch (e) { bewaard = false; }
      if (!bewaard || !baas()) return eind('baas');
      const t = venster.staat().toestel, plan = toestel.toestelVerstuurPlan(t, { klok: nu(), vers: isVers() }), p = toestel.toestelStaat(t).profiel;
      if (!isObject(plan)) return eind('mislukt'); // RAAD 331: geen plan (een fout van het toestel) of een stap die de module niet kent: mislukt
      if (plan.stap === 'niets') return eind('klaar');
      if (plan.stap === 'nieuweId' || plan.stap === 'herstel') return eind(plan.stap);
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
      const uit = plan.stap === 'bestand' ? await maakBestand(p, plan) : await schrijfWijzer(p, plan);
      const antwoord = Object.assign(plan.stap === 'bestand' ? { soort: 'bestand', profiel: p, nr: plan.nr } : { soort: 'teller', profiel: p }, uit);
      try { await venster.doe(tt => toestel.toestelVerstuurd(tt, antwoord)); } catch (e) { if (!baas()) return eind('baas'); throw e; }
      if (plan.stap === 'bestand' && (uit.uitkomst === 'gemaakt' || uit.uitkomst === 'gelijk')) bestandAangekomen = true;
      if (uit.uitkomst === 'mislukt') { if (plan.stap === 'teller' && wijzerWeg) reden = 'wijzer'; /* de reden vervangt wat er stond, zoals klok */ return eind(wachten() ? 'wacht' : 'mislukt'); }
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
    const eind = uitkomst => vries({ uitkomst, reden, gemeld: gemeld.slice(), wachtTot });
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
  // AU6: één ding tegelijk: ophaalrondes en verstuurrondes gaan in de volgorde waarin ze gevraagd zijn; wie een ronde
  // vraagt van een soort die al loopt of wacht, krijgt de belofte van die ronde; een ronde die met een fout eindigt
  // houdt de volgende niet tegen
  let staart = Promise.resolve(); const lopend = { ophaal: null, verstuur: null };
  const vraag = (soort, f) => {
    if (lopend[soort] === null) {
      const p = staart.then(f); lopend[soort] = p;
      const klaar = () => { if (lopend[soort] === p) lopend[soort] = null; };
      staart = p.then(klaar, klaar);
    }
    return lopend[soort];
  };
  const ophaalRonde = () => vraag('ophaal', ronde);
  const verstuurRonde = () => vraag('verstuur', stuurRonde);
  const nietVers = () => { meting = null; };
  const staat = () => Object.freeze({ bezig: lopend.ophaal !== null || lopend.verstuur !== null, wachtTot, vers: isVers() });
  return Object.freeze({ ophaalRonde, verstuurRonde, nietVers, staat });
}

const Syncverkeer = Object.freeze({ verkeerMaak, verkeerVorm, verkeerOntleed });
module.exports = { Syncverkeer };
