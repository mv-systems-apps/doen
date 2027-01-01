/* Gedeelde hulp voor de DOM-tests (tests/dom-*.cjs): de gesimuleerde OneDrive, de app starten in jsdom, controle
   en de keuze welke delen draaien (DEEL). Zie doen-dom.cjs voor hoe je ze draait. */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

/* Vaste klok: de tests draaien alsof het 12:00 is (vandaag, of DATUM=jjjj-mm-dd), en de tijd loopt vanaf daar door.
   Zo maakt het niet uit wanneer de reeks draait (ook niet over middernacht), en kun je een lastige dag kiezen
   (DATUM=2026-12-28 voor een maandag, 2026-12-31 voor de jaarwisseling). Geldt voor de tests en voor elk venster. */
const KLOK_VOOR = (() => {
  if (global.Date.__vast) return global.Date.__vast;
  const doel = process.env.DATUM ? new Date(process.env.DATUM + 'T12:00:00') : new Date();
  if (!process.env.DATUM) doel.setHours(12, 0, 0, 0);
  const voor = doel.getTime() - Date.now(), E = global.Date;
  class D extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + voor); } static now() { return E.now() + voor; } }
  D.__vast = voor; global.Date = D;
  return voor;
})();
const APP = process.env.APP || path.join(__dirname, '..', 'doen.html');
const html = fs.readFileSync(APP, 'utf8');
/* Een nieuwe map kiezen na + (29 nov: + blijft in Mappen): tik op het mapicoon van de regel met die naam. */
/* Het menu van de titelbalk (7 dec: rechtsklikken of lang indrukken; was de sorteerknop): x = waar de muis is; toets: met het toetsenbord (0, 0). */
async function kopMenu(w, d, x, toets) { const e = new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: toets ? 0 : x == null ? 300 : x, clientY: toets ? 0 : 30 }); (toets ? d.activeElement : d.querySelector('body > header')).dispatchEvent(e); await new Promise((r) => setTimeout(r, 20)); return e.defaultPrevented; }
/* Kies in dat menu 'lijst', 'plat', 'acties', 'notities' of 'donker'. */
async function sorteerKies(w, d, wat) { await kopMenu(w, d); d.querySelector('#sorteerMenu [data-wat="' + wat + '"]').click(); await new Promise((r) => setTimeout(r, 30)); }
/* Zoals een vinger (review 7 dec: één plek): lang indrukken (pointerdown, ms wachten, pointerup en de klik erna), en vegen
   (pointerdown, twee keer bewegen, pointerup). */
async function druk(w, el, ms = 600, x = 80, y = 200) {
  const e = new w.Event('pointerdown', { bubbles: true }); Object.defineProperties(e, { pointerType: { value: 'touch' }, isPrimary: { value: true }, clientX: { value: x }, clientY: { value: y }, pointerId: { value: 7 } }); el.dispatchEvent(e);
  await new Promise((r) => setTimeout(r, ms));
  const u = new w.Event('pointerup', { bubbles: true }); Object.defineProperties(u, { pointerType: { value: 'touch' }, pointerId: { value: 7 } }); el.dispatchEvent(u);
  el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, detail: 1 })); await new Promise((r) => setTimeout(r, 30));
}
/* Een rij vegen met de vinger (pointer, touch): dx > 0 naar rechts, < 0 naar links (review 8 dec: één plek). */
function veeg(w, r, dx, id = 7) {
  const ev = (t, x) => { const e = new w.MouseEvent(t, { bubbles: true, clientX: x, clientY: 200 }); Object.defineProperties(e, { pointerId: { value: id }, pointerType: { value: 'touch' }, isPrimary: { value: true } }); r.dispatchEvent(e); };
  ev('pointerdown', 300); ev('pointermove', 300 + dx / 2); ev('pointermove', 300 + dx); ev('pointerup', 300 + dx);
}
async function kiesMapNaam(w, d, naam) { const id = w.__doen.mapLijst().find((c) => c.naam === naam).id; d.querySelector('#mapLijst .maprij[data-id="' + id + '"] .mapknop').click(); await new Promise((r) => setTimeout(r, 300)); }
const slaap = (ms) => new Promise((r) => setTimeout(r, ms));
/* Wachten tot het scherm klaar is, in plaats van een vaste korte tijd: minstens min ms (zoals vroeger slaap), daarna tot
   geen venster nog een korte timer of animatieframe heeft staan (drie keer achter elkaar), hooguit max ms. Onder
   belasting wacht het dus langer en is een test niet meer afhankelijk van het toeval. Voor bewuste wachttijden (1,5 s
   afvinken, lang indrukken, aftellen) blijft slaap. */
async function stil(min = 20, max = 2000) {
  await slaap(min);
  const eind = Date.now() + max;
  let rustig = 0;
  while (Date.now() < eind) {
    const open = vensters.reduce((n, w) => { try { return n + (w.__kortOpen ? w.__kortOpen() : 0); } catch (e) { return n; } }, 0);
    if (open === 0 && ++rustig >= 3) return;
    if (open) rustig = 0;
    await slaap(4);
  }
  if (process.env.STILLOG) console.log('stil: max', max);
}
/* Wachten tot elk geopend venster rustig is (geen geplande of lopende ronde), met een
   maximum: sneller dan een vaste tijd, en even betrouwbaar. */
const vensters = [];
/* Wat een scherm naar de sync stuurde dat de sync niet kent (een veld of handeling buiten het schema): verzameld over alle vensters
   van de reeks (testhaak onbekend). Een deel dat het expres doet, maakt de lijst van zijn venster zelf leeg. */
const alleVensters = [], onbekend = [];
function onbekendVan(w) { try { const rij = w.__doen.onbekend; onbekend.push(...rij); rij.length = 0; } catch (e) { void e; } }
function onbekendGezien() { for (const w of alleVensters.splice(0)) onbekendVan(w); return onbekend.splice(0); }
/* Een fout in een klik- of timerafhandeling van de app (buiten de test om) telt als fout, niet als stil einde (review 30 nov). */
for (const ev of ['uncaughtException', 'unhandledRejection']) process.on(ev, (e) => { console.log('FOUT  onverwachte fout in de app — ' + (e && e.message || e)); process.exit(1); });
/* Alleen een deel draaien: DEEL=doen node doen-dom.cjs (of DEEL=5z3,backup). Een deel
   draait als zijn nummer precies klopt (5z1 niet 5z10) of als een woord in zijn titel staat
   (hoofdletters maken niet uit). Zonder DEEL: alles. Het begin (1–5e) hoort bij "basis". */
const DELEN = (process.env.DEEL || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
/* Welke app een deel gebruikt: de nieuwe, behalve de delen in oude-delen.cjs (die gaan over de oude sync, of zijn nog niet omgezet).
   APPMODUS=nieuw of oud dwingt één van beide af. */
const OUDE_DELEN = new Set(require('./oude-delen.cjs'));
let nieuweApp = false;
function deel(naam) {
  /* Een nummer (5z1) telt alleen als het precies klopt; een woord zoekt in de titel. */
  const nummer = naam.split(' ')[0].toLowerCase(), titel = naam.toLowerCase();
  const ja = !DELEN.length || DELEN.some((x) => (/^\d[0-9a-z]*$/.test(x) ? x === nummer : titel.includes(x)));
  if (ja) { vensters.length = 0; nieuweApp = process.env.APPMODUS ? process.env.APPMODUS === 'nieuw' : !OUDE_DELEN.has(nummer); }
  if (ja && process.env.VOLG) console.log('DEEL ' + naam); // VOLG=1: laat zien welk deel draait (bij vastlopen)
  return ja;
}
async function rust(max) {
  const eind = Date.now() + max;
  await slaap(20);
  while (Date.now() < eind) {
    if (vensters.every((w) => { try { const h = w.__doen; return !h.rondeGepland && !h.rondeLoopt && !h.sync.bezig; } catch (e) { return true; } })) return;
    await slaap(20);
  }
  if (process.env.RUSTLOG) console.log('rust: max', max, vensters.map((w) => { try { return (w.__doen.rondeGepland ? 'G' : '-') + (w.__doen.sync.bezig ? 'B' : '-'); } catch (e) { return 'x'; } }).join(' '));
}

let goed = 0, fout = 0;
function controle(naam, ok, extra) {
  if (ok) { goed++; return; }
  fout++; console.log('FOUT  ' + naam + (extra ? ' — ' + extra : ''));
  /* Mutatietests (STOP=1): de eerste fout is genoeg; meteen stoppen scheelt uren. */
  if (process.env.STOP) process.exit(1);
}

/* ---------- gesimuleerde OneDrive ---------- */
function onedrive(begintekst) {
  const od = { bestanden: {}, puts: 0, verzoeken: [], botsBijVolgendePut: null, mappen: new Set() };
  let teller = 1;
  const zet = (naam, tekst) => { if (naam.indexOf('/') !== -1) od.mappen.add(naam.slice(0, naam.lastIndexOf('/'))); const id = od.bestanden[naam] ? od.bestanden[naam].id : 'id-' + naam.replace(/\//g, '~') + (od.nieuweIds ? '-' + teller : ''); od.bestanden[naam] = { tekst, eTag: '"e' + (teller++) + '"', id, gewijzigd: od.serverNu || new Date().toISOString() }; };
  /* Wat een PUT meestuurt: tekst, of bytes (ingepakt: gzip). Bytes blijven als bytes bewaard (zo komen ze terug bij
     downloaden); tekst is dan de uitgepakte inhoud, zodat tests de inhoud kunnen lezen. */
  const zetInhoud = (naam, body) => {
    if (!ArrayBuffer.isView(body)) { zet(naam, String(body)); return; } // ook bytes uit het venster (een andere realm)
    const bytes = new Uint8Array(body), ingepakt = bytes[0] === 0x1f && bytes[1] === 0x8b;
    zet(naam, ingepakt ? require('zlib').gunzipSync(bytes).toString('utf8') : Buffer.from(bytes).toString('utf8'));
    Object.assign(od.bestanden[naam], { bytes, grootte: bytes.length, ingepakt });
  };
  if (begintekst !== null) zet('doen.json', J(begintekst));
  od.zet = zet;
  const antwoord = (status, body, kop) => ({
    ok: status >= 200 && status < 300, status, headers: { get: (k) => (kop && kop[k]) || null },
    json: async () => body,
    arrayBuffer: async () => (body instanceof Uint8Array ? body : new TextEncoder().encode(String(body))).buffer
  });
  /* Met $select alleen een downloadlink als hij er expliciet in staat; od.selectZonderLink: ook dan niet (zoals in
     stap 1 gemeten bij de app-map). */
  const metSelectie = (it, g) => { if (/\$select/.test(g) && (od.selectZonderLink || !/\$select=[^&]*@microsoft\.graph\.downloadUrl/.test(decodeURIComponent(g)))) delete it['@microsoft.graph.downloadUrl']; return it; };
  const item = (naam) => ({ id: od.bestanden[naam].id, name: naam.split('/').pop(), eTag: od.bestanden[naam].eTag, size: od.bestanden[naam].grootte || String(od.bestanden[naam].tekst || '').length, lastModifiedDateTime: od.bestanden[naam].gewijzigd, '@microsoft.graph.downloadUrl': 'https://download.test/' + naam });
  const naamVanId = (id) => Object.keys(od.bestanden).find((n) => od.bestanden[n].id === id);
  od.fetch = async (url, init) => {
    init = init || {};
    const methode = init.method || 'GET';
    od.verzoeken.push(methode + ' ' + url);
    if (url.startsWith('https://download.test/')) {
      /* od.hangDownload: de inhoud komt nooit (zwak bereik); alleen afbreken (de tijdsgrens) maakt er een einde aan. */
      if (od.hangDownload) { od.hangDownload = false; const sig = init && init.signal; return { ok: true, status: 200, arrayBuffer: () => new Promise((_, nee) => { if (sig) sig.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; nee(e); }); }) }; }
      const b = od.bestanden[decodeURIComponent(url.slice(22))];
      /* od.traagDownload { stukken, pauze, hangNa }: de inhoud komt in stukken met een pauze ertussen (zwak bereik);
         hangNa: na zoveel stukken komt er niets meer (alleen afbreken maakt er een einde aan). Eén keer. */
      if (od.traagDownload && b) {
        const t = od.traagDownload; od.traagDownload = null; const sig = init && init.signal, alles = Buffer.from(b.bytes || b.tekst), per = Math.ceil(alles.length / t.stukken); let i = 0;
        const read = () => new Promise((ja, nee) => {
          const af = () => { const e = new Error('aborted'); e.name = 'AbortError'; nee(e); };
          if (sig && sig.aborted) return af();
          if (sig) sig.addEventListener('abort', af);
          if (i * per >= alles.length) return ja({ done: true });
          if (t.hangNa !== undefined && i >= t.hangNa) return;
          setTimeout(() => { const stuk = new Uint8Array(alles.subarray(i * per, (i + 1) * per)); i++; ja({ done: false, value: stuk }); }, t.pauze);
        });
        return { ok: true, status: 200, body: { getReader: () => ({ read }) }, arrayBuffer: () => new Promise(() => {}) };
      }
      return b ? antwoord(200, b.bytes || b.tekst) : antwoord(404, {});
    }
    if (url.includes('/.well-known/openid-configuration')) return od.microsoftWeg ? Promise.reject(new TypeError('Failed to fetch')) : antwoord(200, {});
    if (url.includes('/oauth2/')) return antwoord(200, { access_token: 'a', refresh_token: 'r', expires_in: 3600 });
    const g = url.replace('https://graph.microsoft.com/v1.0', '');
    if (/^\/me(\?|$)/.test(g)) { od.meGevraagd = (od.meGevraagd || 0) + 1; return antwoord(403, {}); } // geen User.Read
    if (od.geenToegang) return antwoord(404, {});
    /* od.netwerkFout: zoveel keer geen verbinding (zwak bereik). */
    if (od.netwerkFout > 0) { od.netwerkFout--; throw new TypeError('Failed to fetch'); }
    /* od.druk: { keer, na }: zoveel keer 429 (Microsoft te druk), met Retry-After na (seconden). */
    if (od.druk && od.druk.keer > 0) { od.druk.keer--; return antwoord(429, {}, { 'Retry-After': od.druk.na }); }
    /* od.token401: zoveel keer 401 (het toegangstoken geldt niet meer). */
    if (od.token401 > 0) { od.token401--; return antwoord(401, {}); }
    /* Submappen (backups): od.mappen kent de submappen die er zijn (zet() met een pad maakt hem ook, voor het klaarzetten
       in een test). POST children maakt er een (409 als hij er al is); PUT in een submap die er niet is: 404; de lijst
       van een submap die er niet is: 404. od.pagina: zoveel per pagina, met @odata.nextLink. */
    const kinderen = (pad) => {
      const pre = pad ? pad + '/' : '', uit = [];
      for (const n of Object.keys(od.bestanden)) {
        if (n.indexOf(pre) !== 0) continue;
        const rest = n.slice(pre.length);
        if (rest.indexOf('/') === -1) uit.push({ id: od.bestanden[n].id, name: rest, eTag: od.bestanden[n].eTag, size: String(od.bestanden[n].tekst || '').length, lastModifiedDateTime: od.bestanden[n].gewijzigd });
      }
      if (!pad) for (const mp of od.mappen) if (mp.indexOf('/') === -1) uit.push({ id: 'map-' + mp, name: mp, folder: { childCount: 1 } });
      return uit;
    };
    const pagina = (lijst, g) => {
      const n = od.pagina || 999, van = +((/skip=(\d+)/.exec(g) || [])[1] || 0), deel = lijst.slice(van, van + n), uit = { value: deel };
      if (van + n < lijst.length) uit['@odata.nextLink'] = (od.vervolgElders ? 'https://elders.test/v1.0' : 'https://graph.microsoft.com/v1.0') + g.replace(/&skip=\d+/, '') + '&skip=' + (van + n);
      return uit;
    };
    if (/^\/me\/drive\/special\/approot\/children/.test(g) && methode === 'POST') {
      const b = JSON.parse(init.body); od.mapGemaakt = (od.mapGemaakt || 0) + 1;
      if (od.mappen.has(b.name)) return antwoord(409, {});
      od.mappen.add(b.name); return antwoord(201, { id: 'map-' + b.name, name: b.name, folder: {} });
    }
    if (/^\/me\/drive\/special\/approot\/children/.test(g)) return antwoord(200, pagina(kinderen(''), g));
    const pk = /^\/me\/drive\/special\/approot:\/([^:?]+):\/children/.exec(g);
    if (pk && od.paginaFout && /skip=/.test(g)) return antwoord(500, {});
    if (pk) { const pad = decodeURIComponent(pk[1]); od.lijstVan = (od.lijstVan || []).concat(pad); return od.mappen.has(pad) ? antwoord(200, pagina(kinderen(pad), g)) : antwoord(404, {}); }
    /* od.weigerPut(naam): schrijven naar dat bestand mislukt (serverfout), op naam en op id; één controle voor beide
       (review 7 dec, punt 8). */
    if (methode === 'PUT' && od.weigerPut) {
      const pn = /^\/me\/drive\/special\/approot:\/([^:?]+)/.exec(g), pi = /^\/me\/drive\/items\/([^/?]+)/.exec(g);
      const pnaam = pn ? decodeURIComponent(pn[1]) : pi ? naamVanId(pi[1]) : '';
      if (pnaam && od.weigerPut(pnaam)) return antwoord(500, {});
    }
    let m = /^\/me\/drive\/special\/approot:\/([^:?]+)(:\/content)?/.exec(g);
    if (m) {
      const naam = decodeURIComponent(m[1]);
      if (methode === 'GET') return od.bestanden[naam] ? antwoord(200, metSelectie(item(naam), g)) : antwoord(404, {});
      if (methode === 'DELETE') { if (!od.bestanden[naam]) return antwoord(404, {}); delete od.bestanden[naam]; od.gewist = (od.gewist || []).concat(naam); return antwoord(204, {}); }
      if (methode === 'PUT') {
        /* od.backupFout: zoveel keer mislukt een backup (serverfout, bv. OneDrive vol). */
        if (od.backupFout > 0 && /^backups\//.test(naam)) { od.backupFout--; od.backupPogingen = (od.backupPogingen || 0) + 1; return antwoord(507, {}); }
        /* In een submap die er niet is (of od.putGeenMap: zoveel keer alsof): 404. */
        if (naam.indexOf('/') !== -1 && (!od.mappen.has(naam.slice(0, naam.lastIndexOf('/'))) || od.putGeenMap > 0)) { if (od.putGeenMap > 0) od.putGeenMap--; return antwoord(404, {}); }
        if (od.bestanden[naam] && /conflictBehavior=fail/.test(g)) return antwoord(409, {});
        zetInhoud(naam, init.body);
        const nieuw = item(naam);
        /* od.verdwijntNaMaken: zoveel keer is een net aangemaakt bestand meteen weer weg (elders verwijderd). */
        if (od.verdwijntNaMaken > 0) { od.verdwijntNaMaken--; delete od.bestanden[naam]; }
        return antwoord(201, nieuw);
      }
    }
    if (/^\/me\/drive\/special\/approot(\?|$)/.test(g)) return antwoord(200, { id: 'MAP', name: 'doen', folder: {} });
    m = /^\/me\/drive\/items\/([^/?]+)(\/content)?/.exec(g);
    if (m) {
      const naam = naamVanId(m[1]);
      if (!naam) return antwoord(404, {});
      if (methode === 'DELETE') { delete od.bestanden[naam]; od.gewist = (od.gewist || []).concat(naam); return antwoord(204, {}); }
      if (methode === 'GET') return antwoord(200, metSelectie(item(naam), g));
      if (methode === 'PUT') {
        od.puts++;
        /* od.botsAantal: zoveel keer achter elkaar "intussen gewijzigd" (412). */
        if (od.botsAantal > 0) { od.botsAantal--; return antwoord(412, {}); }
        if (od.botsBijVolgendePut) { const b = od.botsBijVolgendePut; od.botsBijVolgendePut = null; zet(naam, b(od.bestanden[naam].tekst)); }
        const h = init.headers || {};
        if (h['If-Match'] && h['If-Match'] !== od.bestanden[naam].eTag) return antwoord(412, {});
        zetInhoud(naam, init.body);
        /* od.verliesAntwoord: de upload lukt, maar het antwoord komt nooit aan (verbinding weg). */
        if (od.verliesAntwoord) { od.verliesAntwoord = false; throw new TypeError('Failed to fetch'); }
        return antwoord(200, item(naam));
      }
    }
    return antwoord(400, { error: { code: 'onbekend', message: g } });
  };
  return od;
}

/* Een eenvoudig BroadcastChannel per opslag: een bericht gaat (later, zoals in de browser) naar de andere kanalen met
   dezelfde naam, niet naar zichzelf. */
const kanalen = new Map();
function kanaalVoor(idb) {
  if (!kanalen.has(idb)) kanalen.set(idb, []);
  const alle = kanalen.get(idb);
  return class {
    constructor(naam) { this.naam = naam; this.luisteraars = []; this.dicht = false; alle.push(this); }
    addEventListener(soort, f) { if (soort === 'message') this.luisteraars.push(f); }
    postMessage(data) { for (const k of alle) if (k !== this && k.naam === this.naam && !k.dicht) setTimeout(() => { if (k.dicht) return; for (const f of k.luisteraars) f({ data }); if (k.onmessage) k.onmessage({ data }); }, 0); }
    close() { this.dicht = true; }
  };
}

/* ---------- app starten ---------- */
/* Een deel dat de nieuwe app gebruikt: eerst haalt de oude app het begin op (zo staan de gegevens van de test op OneDrive), dan opent de
   nieuwe op dezelfde opslag. Een deel dat zelf een adres geeft regelt dat zelf. */
async function start(od, vooraf, gedeeld, adres) {
  if (adres || !nieuweApp) return startEcht(od, vooraf, gedeeld, adres);
  if (!od.metNieuw) { od.metNieuw = metProef(od, 'proefnr'); }
  const idb = gedeeld || new (require('fake-indexeddb').IDBFactory)();
  if (!(await idb.databases()).some((x) => x.name === 'doen-proefapp-sync')) {
    const w = await startEcht(od, vooraf, idb); await rust(3000); await slaap(120); w.close(); vensters.splice(vensters.indexOf(w), 1);
  }
  const x = await startEcht(od, 'geen', idb, ADRES_NIEUW); for (let i = 0; i < 100 && !x.eval('proefNet.compleet'); i++) await slaap(30);
  await slaap(150);
  if (x.eval("centraalModel.items.has('zaad0')")) { x.eval("handelen([{ actie: 'weg', soort: 'item', b: '', id: 'zaad0' }])"); await stil(40); }
  alsBestanden(od, x); return x;
}
const ADRES_NIEUW = 'https://mv-systems-apps.github.io/doen/doen.html';
/* In de nieuwe app staan de gegevens niet meer als doen.json en doen_<map>.json op OneDrive. Tests die daarin kijken, krijgen onder die
   naam wat de app nu heeft, in dezelfde vorm. */
function alsBestanden(od, w) {
  if (od.venster) { od.venster = w; return; }
  od.venster = w;
  const echt = od.bestanden || {}, naamB = (n) => (n === 'doen.json' ? '' : (/^doen_([a-z0-9]{5})\.json$/.exec(n) || [])[1]);
  od.bestanden = new Proxy(echt, { get: (o, n) => {
    const b = typeof n === 'string' ? naamB(n) : undefined; if (b === undefined) return o[n];
    const tekst = od.venster.eval('(' + String((x) => {
      const m = modelVan(x); if (!m || (x && !centraalModel.mappen.has(x))) return '';
      const vol = Object.assign({}, m, { kapot: [], instellingen: m.instellingen || {} });
      if (x) vol.map = { id: x, naam: centraalModel.mappen.get(x).naam };
      return schrijfBestand(vol);
    }) + ')(' + JSON.stringify(b) + ')');
    return tekst ? { tekst } : undefined;
  } });
}
/* De knop die het bewerkscherm bewaart en sluit: in de nieuwe app bewaart het vanzelf en is er alleen Terug. */
/* Een keuze uit het menu van het bewerkscherm (nieuwe app); geeft de namen als er geen keuze gevraagd is. */
async function bewerkKies(w, naam) {
  const d = w.document; d.getElementById('actieMeer').click(); await stil(30);
  const ks = [...d.querySelectorAll('.rijmenu [role^="menuitem"]')], namen = ks.map((b) => b.textContent.trim()).join();
  const k = naam && ks.find((b) => b.textContent.trim() === naam);
  if (naam && !k) throw new Error('geen keuze ' + naam + ' in: ' + namen);
  if (k) k.click(); else w.eval('rijMenuDicht()');
  await stil(40); return namen;
}
const opslaanId = () => (nieuweApp ? 'actieDicht' : 'actieOpslaan');
/* De app begint nooit met de gegevens van de oude app. Voor de tests is dat wel de weg om een begin op OneDrive te zetten: hier komt die
   functie erbij (oud-begin.js). od.puur: de app zoals hij is. */
const htmlBegin = html.replace('nieuwId: nieuweId, vers: async () => null,', 'nieuwId: nieuweId, vers: proefBegin,').replace('let proefBron = null;\n', () => 'let proefBron = null;\n' + fs.readFileSync(path.join(__dirname, 'oud-begin.js'), 'utf8'));
async function startEcht(od, vooraf, gedeeld, adres) {
  const fakeIdb = require('fake-indexeddb');
  const idb = gedeeld || new fakeIdb.IDBFactory();
  // vooraf: aangemeld en een gekoppelde map; 'geen': de opslag blijft zoals hij is (bv. een tweede keer openen)
  if (vooraf !== 'geen') await new Promise((resolve, reject) => {
    const req = idb.open('doen', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => {
      const t = req.result.transaction('kv', 'readwrite');
      /* Aangemeld op de klok van het apparaat (ook met od.klokVoor), anders telt een klok ver vooruit als verlopen en meldt de app opnieuw aan. */
      const nu = Date.now() + ((od && od.klokVoor) || 0);
      t.objectStore('kv').put({ access: 'a', accessTot: nu + 3600e3, refresh: 'r', aangemeldOp: nu }, 'auth');
      t.objectStore('kv').put({ naam: 'Apps/doen' }, 'map');
      const kv = vooraf || {};
      for (const [k, v] of Object.entries(kv)) if (v !== undefined) t.objectStore('kv').put(v, k);
      t.oncomplete = () => { req.result.close(); resolve(); };
      t.onerror = () => reject(t.error);
    };
    req.onerror = () => reject(req.error);
  });
  const dom = new JSDOM(od && od.puur ? html : htmlBegin, {
    url: adres || 'https://mv-systems-apps.github.io/doen/doen.html?oud',
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      /* Korte timers en animatieframes van de app bijhouden (voor stil()): wat de app binnen 60 ms nog wil doen
         (tekenen, meten, een korte vertraging). Langere timers (1,5 s afvinken, 5 s aftellen) tellen niet. */
      const kort = new Set(), st = w.setTimeout.bind(w), ct = w.clearTimeout.bind(w);
      w.setTimeout = (f, ms, ...a) => {
        if (!(+ms <= 60)) return st(f, ms, ...a);
        const id = st(() => { kort.delete(id); if (typeof f === 'function') f(...a); }, ms); kort.add(id); return id;
      };
      w.clearTimeout = (id) => { kort.delete(id); ct(id); };
      if (w.requestAnimationFrame) {
        const raf = w.requestAnimationFrame.bind(w), caf = w.cancelAnimationFrame.bind(w), frames = new Set();
        w.requestAnimationFrame = (f) => { const id = raf((t) => { frames.delete(id); f(t); }); frames.add(id); return id; };
        w.cancelAnimationFrame = (id) => { frames.delete(id); caf(id); };
        w.__kortOpen = () => kort.size + frames.size;
      } else w.__kortOpen = () => kort.size;
      w.indexedDB = idb;
      if (od && od.metSubtle) Object.defineProperty(w.crypto, 'subtle', { value: require('crypto').webcrypto.subtle, configurable: true });
      /* Vensters op dezelfde opslag (gedeeld): ook een BroadcastChannel tussen die vensters, zoals in een browser
         (jsdom heeft er geen). Per opslag, zodat vensters uit andere delen elkaar niet horen. */
      if (gedeeld) w.BroadcastChannel = kanaalVoor(gedeeld);
      w.fetch = (...a) => od.fetch(...a);
      w.TextDecoder = TextDecoder; w.TextEncoder = TextEncoder;
      w.ReadableStream = ReadableStream; w.CompressionStream = CompressionStream; w.DecompressionStream = DecompressionStream; // inpakken (gzip) zoals in de browser
      w.Response = Response; w.Blob.prototype.stream = function () { const b = this; return new ReadableStream({ async start(c) { c.enqueue(new Uint8Array(await b.arrayBuffer())); c.close(); } }); };
      w.matchMedia = (q) => ({ matches: !/display-mode|hover: hover/.test(q || ''), addEventListener() {} }); // niet als geïnstalleerde app (smal venster, 8 dec)
      w.scrollTo = () => {};
      w.console.error = () => {};
      /* od.klokVoor (ms): de klok van dit apparaat loopt zoveel voor (review punt 10). */
      { const E = w.Date, voor = KLOK_VOOR + (od.klokVoor || 0); class D extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + voor); } static now() { return E.now() + voor; } } w.Date = D; }
    }
  });
  const w = dom.window;
  /* Of er een ronde gepland staat of loopt (rust()): de app houdt dat zelf bij (testhaak rondeGepland, rondeLoopt). */
  /* Een gesloten venster telt niet meer mee voor stil(). */
  { const sluit = w.close.bind(w); w.close = () => { w.__kortOpen = () => 0; onbekendVan(w); sluit(); }; }
  vensters.push(w); alleVensters.push(w);
  await slaap(600);
  return w;
}
function datumTekstT(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

const { regelsNaarJson: J, jsonNaarRegels: R, FORMAAT } = require('../test-hulp.cjs');

/* Gedaan opent met alleen de nieuwste dagen open (de tijdlijn); tests die regels tellen klappen eerst alle koppen open
   (dag, week, maand en jaar; een jaar toont daarna zijn maanden, die ook dicht staan). */
async function archiefOpen(doc) {
  for (let i = 0; i < 200; i++) { const k = doc.querySelector('#gedaanScherm .gedaanlijst .kopbalk[aria-expanded="false"], #gedaanScherm .gedaanlijst .kopbalk [aria-expanded="false"]'); if (!k) return; k.click(); await slaap(5); } // de bovenste kop heeft sinds 11 dec de knop alles klappen: daar zit aria-expanded op de klapknop erin
}
/* Archiveren zoals de app het na de bewaartijd doet (7 dec: geen archiefknop meer): de gedane items die expr geeft
   (een uitdrukking in de app, bv. "acties.filter((a) => !a.open)") naar het archief, het item weg. */
function archiveer(w, expr) {
  w.eval("afgeleid(); handelen((" + expr + ").flatMap((a) => { const r = itemVan(a), m = modelVan(a.b || ''); return [Object.assign({ actie: 'archief', soort: 'archief', b: a.b, id: archiefId(r.id) }, archiefVelden(m, r)), { actie: 'weg', soort: 'item', b: a.b, id: a.id }]; }))");
}
/* Een instelling zetten zoals de app hem bij het starten leest (KEUZES: de bewaarde vorm, bv. tabbalk '0', linkOpent
   'lezen'), bewaren en het scherm bijwerken; zo breekt een test niet stil als een variabele een andere naam krijgt
   (review 7 dec, punt 7). */
async function zetKeuze(w, naam, waarde) {
  const K = w.__doen.KEUZES;
  if (!K[naam]) throw new Error('onbekende instelling: ' + naam);
  K[naam].lees(waarde);
  await w.eval('keuzeBewaren(' + JSON.stringify(naam) + ')');
  w.eval('weergaveToepassen(); tekenAlles()');
}
/* Een map maken via de kop (naam typen, +), wachten tot hij er is, hem kiezen; geeft zijn id. Stond 32 keer in de
   testdelen (12 dec). */
async function maakMap(w, d, n) {
  d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.__doen.gekozen;
}
/* Instellingen › Weergave › Titelbalk: één vinkje wisselen (klap, indeling, donker, smal, gedaan) via het keuzeveld. */
async function titelbalkVink(w, id) {
  w.document.querySelector('#titelbalkLijst .sleeprij[data-id="' + id + '"] .schakel').click(); await new Promise((r) => setTimeout(r, 30));
}
/* Instellingen (18 dec): een schakelaar of keuzeveld uit INST_KEUZES. instStand: 'Aan'/'Uit' of de tekst in het veld;
   instKies: zet de schakelaar op 'Aan'/'Uit', of kiest in het keuzeveld de optie met die naam. */
function instStand(d, id) { const k = d.getElementById(id); return k.classList.contains('schakel') ? (k.getAttribute('aria-checked') === 'true' ? 'Aan' : 'Uit') : k.querySelector('span').textContent; }
async function instKies(w, id, naam) {
  const d = w.document, k = d.getElementById(id), p = () => new Promise((r) => setTimeout(r, 30));
  if (k.classList.contains('schakel')) { if (instStand(d, id) !== naam) k.click(); await p(); return; }
  k.click(); await p(); const o = [...d.querySelectorAll('#keuze .optie')].find((b) => b.querySelector('.nm').textContent === naam); o.click(); await p();
}
/* De namen in het keuzeveld, de huidige met een *. */
async function instOpties(w, id) {
  const d = w.document; d.getElementById(id).click(); await new Promise((r) => setTimeout(r, 30));
  const n = [...d.querySelectorAll('#keuze .optie')].map((b) => b.querySelector('.nm').textContent + (b.getAttribute('aria-current') === 'true' ? '*' : '')).join(); w.eval('sluitKeuze()'); return n;
}
/* Meelopen in de echte app: alles in de map van de nieuwe sync gaat naar de nagebootste OneDrive daarvan (nep-drive.cjs), de rest naar od.
   mee: die verzoeken; stand.weiger: een status waarmee ze geweigerd worden; venster(w): de hash die jsdom mist. */
/* map: proef (het meelopen) of proefnr (de proef: een map per nummer, elk met een eigen nagebootste OneDrive in neps; nep is die van nummer 1).
   Bij de proef krijgt elk venster meteen een echte hash (subtle). */
function metProef(od, map = 'proef') {
  od.metSubtle = map !== 'proef';
  const G = 'https://graph.microsoft.com/v1.0', proefnr = map === 'proefnr', neps = new Map(), van = (naam) => { if (!neps.has(naam)) { const n = require('./nep-drive.cjs')(Date.now(), naam); n.teller = neps.size * 1e6; neps.set(naam, n); } return neps.get(naam); }, nep = van(proefnr ? 'proefnr1' : map), mee = [], stand = { weiger: 0, vang: null }, echt = od.fetch;
  /* De map met dagbackups van de proef: naam naar bytes. */
  const bak = new Map(), bakFetch = (u, i, antw) => {
    const naam = (/\/v2\/backups\/([^:?]+)/.exec(u) || [])[1], er = naam && bak.get(naam), wat = (i && i.method) || 'GET';
    if (!naam) return bak.size ? antw(200, { value: [...bak.keys()].map((name) => ({ name })) }) : antw(404, {});
    if (wat === 'PUT') { if (er) return antw(409, {}); bak.set(naam, stand.half ? i.body.slice(0, 9) : i.body); return antw(201, { size: bak.get(naam).length }); }
    if (!er) return antw(404, {}); if (wat === 'DELETE') { bak.delete(naam); return antw(204, {}); }
    return antw(200, { id: naam, size: er.length, '@microsoft.graph.downloadUrl': 'https://download/backups/' + naam });
  };
  od.fetch = async (u, i) => {
    u = String(u); const vast = stand.vang && stand.vang(u, i); if (vast) return vast;
    const antw = (status, j) => ({ ok: status < 300, status, headers: { get: () => null }, json: async () => j, text: async () => '' });
    if (i && i.body && ArrayBuffer.isView(i.body)) i = Object.assign({}, i, { body: Uint8Array.from(i.body) }); // ingepakt in het venster: van een andere wereld
    if (proefnr && /\/v2\/backups[/:]/.test(u)) { mee.push(((i && i.method) || 'GET') + ' ' + u); return bakFetch(u, i, antw); }
    if (u.startsWith('https://download/backups/')) { const b = bak.get(u.slice(25)); return { ok: !!b, status: b ? 200 : 404, headers: { get: () => null }, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; }
    const wortel = proefnr && /\/v2(:\/children|\/(proefnr\d+)$)/.exec(u);
    const eigen = !!wortel || (proefnr ? /\/v2\/proefnr\d+\// : new RegExp('/v2/' + map + '/')).test(u) || u.startsWith('https://download/') || (u.indexOf('/items/') !== -1 && u.indexOf('/items/id-') === -1);
    if (!eigen) return echt(u, i);
    for (const n of neps.values()) n.nu = Date.now() + (od.klokVoor || 0); mee.push(((i && i.method) || 'GET') + ' ' + u);
    if (stand.weiger) return { ok: false, status: stand.weiger, headers: { get: () => null }, json: async () => ({}), text: async () => '' };
    /* De nummers die er staan, en een hele map weg. */
    if (wortel && !wortel[2]) { const er = [...neps].filter(([, n]) => n.bestanden.size).map(([naam]) => ({ name: naam })); return er.length ? antw(200, { value: er.concat([{ name: 'proef' }]) }) : antw(404, {}); }
    if (wortel) { const er = neps.has(wortel[2]) && neps.get(wortel[2]).bestanden.size; if (er) neps.get(wortel[2]).bestanden.clear(); return antw(er ? 204 : 404); }
    const m = /\/v2\/(proefnr\d+)\//.exec(u), alle = [...neps.values()].reverse(), pad = u.replace('https://download/', ''), id = (/\/items\/([^/:?]+)/.exec(u) || [])[1];
    const n = !proefnr ? nep : m ? van(m[1]) : (u.startsWith('https://download/') ? alle.find((x) => x.bestanden.has(pad)) : alle.find((x) => x.nummers.has(decodeURIComponent(id || '')))) || nep;
    return u.startsWith('https://download/') ? n.download(u) : n.haal(u.slice(G.length), i);
  };
  const venster = (w) => Object.defineProperty(w.crypto, 'subtle', { value: require('crypto').webcrypto.subtle, configurable: true });
  /* Wat er verschilt tussen de app (wat er op OneDrive staat) en de nieuwe sync: de tekst van elk verschil, bedoelde met hun soort. */
  const verschil = async (w) => { await w.eval(`(async () => { const oud = await meeVers(); if (typeof oud === 'string') { window.__v = oud; return; } const t = Synctoestel.toestelLaad(await schilMaak(MEE_OPSLAG).schilLees(), { profiel: 'aaaaaaaa', lezen: true }).toestel, b = Synctoestel.toestelBeeld(t);
    const u = Meeloop.vergelijk({ oud, stand: b.stand, laag: b.laag, moment: tijdstipTekst(new Date()), tijd: Date.now(), alles: true }); window.__v = u.aantal + ' ' + u.verschil.map((d) => d.soort + '/' + d.id + '/' + d.veld).join() + ' ' + JSON.stringify(u.bedoeld); })()`); return w.eval('window.__v'); };
  return { nep, neps, mee, stand, bak, venster, verschil };
}
/* Eén willekeurige tik, met de functies die de schermen gebruiken. o: { r, kies, tot, nr }: het toeval, wachten tot iets waar is, en een volgnummer voor de
   namen; met proef ook wat alleen daar kan: uit het Archief en uit de prullenbak. Geeft { wat, ok, heeft, n, id, terug }; heeft: er was een open item
   (window.__q); id: het item uit Archief of prullenbak; terug: het is teruggezet en dat is niet ongedaan gemaakt. */
async function willekeurigeTik(w, d, o) {
  const { r, kies, tot } = o;
  const e = (c) => w.eval(c), n = o.nr(), wat = kies(['nieuw', 'nieuw', 'af', 'af', 'af', 'open', 'naam', 'vink', 'prio', 'weg', 'wegterug', 'mee', 'map', 'mapwegterug', 'kies', 'lijst'].concat(o.proef ? ['archief', 'archief', 'archiefweg', 'prul', 'prul', 'prul'] : [])); let ok = true, id = '', terug = false;
  e(`window.__r = [${Array.from({ length: 4 }, r).join()}]; window.__kies = (l, i) => l[Math.floor(__r[i || 0] * l.length)]; window.__alle = () => { const u = []; for (const b of ['', gekozen]) { const m = modelVan(b); if (m) for (const x of m.items.values()) if (x.id !== 'typ01') u.push({ b, x }); } return u; }; window.__open = __alle().filter((q) => !isGedaan(q.x)); window.__q = __kies(__open, 1);`);
  const zet = (veld, nieuw) => e(`handelen([{ actie: 'zet', soort: 'item', b: __q.b, id: __q.x.id, veld: '${veld}', oud: __q.x.${veld} || '', nieuw: ${nieuw} }])`), heeft = e('!!__q');
  if (wat === 'nieuw') e(`handelen([{ actie: 'nieuw', soort: 'item', b: __kies(['', gekozen], 0), id: nieuweId(), velden: { naam: 'item ${n}'${r() < 0.4 ? ", datum: datumTekst(new Date()), herhaal: 'week'" : ''} } }])`);
  else if (wat === 'lijst' && e('!!gekozen')) e(`handelen([{ actie: 'nieuw', soort: 'lijst', b: gekozen, id: nieuweId(), velden: { naam: 'lijst ${n}' } }])`);
  else if (wat === 'kies') e(`kiesMap(__kies(['', ...centraalModel.mappen.keys()], 0))`);
  else if (wat === 'map') e(`centraalModel.mappen.size < 4 && handelen([{ actie: 'nieuw', soort: 'map', b: '', id: nieuweId(), velden: { naam: 'map ${n}' } }])`);
  else if (wat === 'open') ok = e(`(() => { const q = __kies(__alle().filter((y) => isGedaan(y.x)), 2); if (!q) return false; actieHeropenen(Object.assign({}, q.x, { b: q.b }), true); return true; })()`);
  else if (wat === 'archief' || wat === 'archiefweg') {
    /* Een gedaan item: in het leesvenster Terugzetten (soms nog eens: toch niet), of weggooien. */
    id = e(`(() => { window.__g = __kies(__alle().filter((y) => isGedaan(y.x)), 2); return __g ? __g.x.id : ''; })()`); if (!id) return { wat, ok: false, heeft, n };
    if (wat === 'archiefweg') e(`gedaanWeg(__g.x.id, 'item', __g.b)`);
    else { e(`gedaanLezen(__g.x.id, 'item', __g.b)`); const knop = d.querySelector('#keuze .lsterug'); knop.click(); terug = true; if (r() < 0.3) { if (r() < 0.5) await rust(800); knop.click(); terug = false; } e('sluitKeuze()'); }
  } else if (wat === 'prul') {
    /* Een regel uit de prullenbak: lezen, Terugzetten, en soms Ongedaan maken. */
    e(`toonScherm('instellingen'); prullenbakOpenen()`); await stil(20); const rij = kies([...d.querySelectorAll('#backupScherm .prulrij')]); if (rij) { id = rij.dataset.id; rij.click(); await stil(20); const knop = d.getElementById('prulTerug'); if (knop) { knop.click(); terug = true; await stil(20); if (r() < 0.25) { const m = [...d.querySelectorAll('#meldingen > *')].reverse().find((q) => / teruggezet/.test(q.textContent)), b = m && [...m.querySelectorAll('button')].find((q) => /Ongedaan/.test(q.textContent)); if (b) { b.click(); terug = false; } } } }
    e(`backupSluiten(); toonScherm('doen')`); ok = !!id;
  }
  else if (!heeft) ok = false;
  else if (wat === 'af') { e(`actieAfvinken(Object.assign({}, __q.x, { b: __q.b }), false); for (const v of Array.from(lijstenStand.vertrekt.values())) v.verstuur();`); }
  else if (wat === 'naam') zet('naam', `'naam ${n}'`); else if (wat === 'prio') zet('prio', `__q.x.prio ? '' : 'hoog'`); else if (wat === 'vink') zet('notitie', `(__q.x.notitie || '[ ] een').replace(/^\\[( |x)\\]/, (_, c) => (c === 'x' ? '[ ]' : '[x]'))`);
  else if (wat === 'weg' || wat === 'wegterug') { e(`window.__rec = recordNaarJson('item', __q.x); handelen([{ actie: 'weg', soort: 'item', b: __q.b, id: __q.x.id }])`); if (wat === 'wegterug') { if (r() < 0.5) { await rust(1500); } e(`handelen([{ actie: 'terug', soort: 'item', b: __q.b, id: __q.x.id, record: __rec }])`); } }
  else if (wat === 'mee') ok = e(`(() => { const doel = __kies(['', ...centraalModel.mappen.keys()].filter((b) => b !== __q.b && modelVan(b)), 3); if (doel === undefined) return false; const rec = recordNaarJson('item', __q.x), paar = willekeurig(8); delete rec.lijst; delete rec.ontv; handelen([{ actie: 'ontvang', soort: 'item', b: doel, id: __q.x.id, record: rec, paar }, { actie: 'vertrek', soort: 'item', b: __q.b, id: __q.x.id, paar }]); return true; })()`);
  else if (wat === 'mapwegterug') { const id = e(`__kies([...centraalModel.mappen.keys()], 0) || ''`); if (!id) return { wat, ok: false, heeft, n }; e(`mapVerwijderen('${id}')`); const knop = () => [...d.querySelectorAll('#keuze button')].find((b) => b.textContent === 'Verwijderen'), terug = () => [...d.querySelectorAll('#meldingen button')].find((b) => /Ongedaan/.test(b.textContent)); await tot(() => knop() || terug(), 3000); if (knop()) { knop().click(); await stil(60); } await tot(terug, 1500); if (terug() && r() < 0.8) terug().click(); }
  return { wat, ok, heeft, n, id, terug };
}
module.exports = { onbekendGezien, controle, bewerkKies, opslaanId, isNieuw: () => nieuweApp, willekeurigeTik, metProef, instStand, instKies, instOpties, titelbalkVink, APP, maakMap, html, vensters, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, kopMenu, druk, veeg, kiesMapNaam, J, R, FORMAAT, DELEN, archiefOpen, archiveer, zetKeuze,
  telling: () => ({ goed, fout }) };
