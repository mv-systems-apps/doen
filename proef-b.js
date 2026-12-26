
/* == De proef, deel B (onedrive-proef2.md hoofdstuk 3): de code hierboven is de echte code van de nieuwe sync uit doen.html
   (versie @VERSIE@), met alleen de map op OneDrive (proef2/) en de naam van de opslag op het toestel (doen-proef2, of met
   ?kopie achter het adres de kopie daarvan) vervangen.
   Hieronder staat alleen wat de app er straks omheen zet: de aanmelding lenen, de verzoeken doen en tellen, en de knoppen. == */
const GRAPH = 'https://graph.microsoft.com/v1.0', MAP = '/me/drive/special/approot:/proef2', KOPIE = location.search === '?kopie';
const $ = (id) => document.getElementById(id);
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
const LETTERS = 'abcdefghijklmnopqrstuvwxyz123456789';
const willekeurig = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => LETTERS[b % LETTERS.length]).join('');

/* == De aanmelding van de app, alleen-lezen; telkens opnieuw gelezen als ze ouder is dan een minuut. == */
function aanmeldingLezen() {
  return new Promise((klaar) => {
    let req;
    try { req = indexedDB.open('doen'); } catch (e) { klaar(null); return; }
    req.onerror = () => klaar(null);
    req.onupgradeneeded = () => { try { req.transaction.abort(); } catch (e) { /* de app heeft hier nog niets bewaard */ } };
    req.onsuccess = () => {
      const d = req.result;
      try {
        const r = d.transaction('kv').objectStore('kv').get('auth');
        r.onsuccess = () => { d.close(); klaar(r.result || null); };
        r.onerror = () => { d.close(); klaar(null); };
      } catch (e) { d.close(); klaar(null); }
    };
  });
}
const aan = { token: '', tot: 0, gelezen: 0 };
async function token() {
  if (Date.now() - aan.gelezen > 60000) { const a = await aanmeldingLezen(); aan.gelezen = Date.now(); if (a && a.access) { aan.token = a.access; aan.tot = a.accessTot || 0; } }
  return aan.token;
}

/* == De verzoeken: wat de module vraagt, gaat zo de deur uit; geteld wordt het aantal en de bytes heen en terug. == */
const tel = { verzoeken: 0, heen: 0, terug: 0, sinds: Date.now() };
const lengte = (lijf) => (lijf === undefined || lijf === null ? 0 : typeof lijf === 'string' ? new TextEncoder().encode(lijf).length : lijf.byteLength || lijf.length || 0);
/* De grootte van een antwoord staat niet in een kop die de pagina mag lezen: een kopie van het antwoord wordt uitgelezen
   en geteld (uitgepakt). `open` zijn de tellingen die nog lopen. */
const open = new Set();
const geteld = (res) => {
  let kopie = null;
  try { kopie = res.clone(); } catch (e) { return res; }
  const p = kopie.arrayBuffer().then((b) => { tel.terug += b.byteLength; }, () => {}).then(() => { open.delete(p); });
  open.add(p); return res;
};
/* De noodrem van de proefpagina zelf: na veertig geweigerde of mislukte verzoeken op rij gaat er niets meer de deur uit tot
   de pagina opnieuw geladen is. De sync heeft zijn eigen rem (het ritme); dit is voor wat de pagina er zelf omheen doet. */
const rem = { opRij: 0, dicht: false };
function gewogen(status) {
  if (status === 401 || status === 429 || status >= 500 || status === 0) rem.opRij++; else rem.opRij = 0;
  if (rem.opRij >= 40 && !rem.dicht) { rem.dicht = true; log('NOODREM: veertig geweigerde verzoeken op rij; de pagina vraagt niets meer. Laad hem opnieuw (open eerst de app als de aanmelding verlopen is).'); }
}
async function haal(pad, init) {
  if (rem.dicht) throw new Error('noodrem van de proefpagina');
  const kop = Object.assign({ Authorization: 'Bearer ' + (aan.token || await token()) }, init.headers || {});
  token();
  tel.verzoeken++; tel.heen += lengte(init.body);
  const vraag = { method: init.method, headers: kop, cache: 'no-store' };
  if (init.body !== undefined) vraag.body = init.body;
  if (init.keepalive === true) vraag.keepalive = true;
  let res;
  try { res = await fetch(pad.indexOf('https://') === 0 ? pad : GRAPH + pad, vraag); } catch (e) { gewogen(0); throw e; }
  gewogen(res.status);
  return geteld(res);
}
async function download(adres, grootte) {
  if (rem.dicht) throw new Error('noodrem van de proefpagina');
  tel.verzoeken++;
  return geteld(await fetch(adres, { cache: 'no-store', signal: AbortSignal.timeout(10000 + Math.round((grootte || 0) / 20)) }));
}

/* == Het logboek op het scherm == */
const regels = [];
const tijd = () => new Date().toISOString().slice(11, 19);
function log(tekst) { regels.push(tijd() + ' ' + tekst); if (regels.length > 400) regels.splice(0, regels.length - 400); $('log').textContent = regels.slice().reverse().join('\n'); }

/* == Het proeftoestel == */
let venster = null, verkeer = null, ritme = null, afdruk = '', bezig = false;
const staatNu = () => venster.staat();
function zicht() {
  const b = Synctoestel.toestelBeeld(staatNu().toestel), ids = Array.from(Synckern.momentopname(b.stand, b.laag).keys()).sort();
  return { aantal: ids.length, tekst: ids.map((id) => { const r = Synckern.recordVan(b.stand, b.laag, id); return id + '{' + Synckern.veldNamen(r).map((n) => n + '=' + Synckern.veldWaarde(r, n)).join(',') + '}'; }).join(' ') };
}
async function toon() {
  const st = staatNu(), uit = [];
  if (st.nietTeLezen || !st.toestel) uit.push('de opslag van dit proeftoestel is niet te lezen (baas: ' + st.baas + ')');
  else {
    const t = Synctoestel.toestelStaat(st.toestel), z = zicht();
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(z.tekst)));
    afdruk = Array.from(h.slice(0, 4), (x) => x.toString(16).padStart(2, '0')).join('');
    uit.push('id ' + t.profiel + ' · ' + z.aantal + ' items · vingerafdruk ' + afdruk);
    uit.push('baas ' + st.baas + ' · wacht ' + t.wachtend + ' · verzegeld ' + t.verzegeld + ' · gestopt ' + t.gestopt + ' · apart ' + JSON.stringify(t.apart) + ' · opzij ' + JSON.stringify(t.opzij));
  }
  const v = verkeer.staat(), r = ritme.staat(), min = (Date.now() - tel.sinds) / 60000;
  uit.push('verkeer: wijzer "' + v.wijzer + '" vers ' + v.vers + ' · ritme: ' + (r.uitkomst || '-') + (r.reden ? '(' + r.reden + ')' : '') + ' gestopt "' + r.gestopt + '" stil "' + r.stil + '" werk ' + r.wachtend);
  uit.push('sinds nul: ' + tel.verzoeken + ' verzoeken, ' + tel.heen + ' bytes heen, ' + tel.terug + ' terug (uitgepakt), in ' + Math.round(min * 10) / 10 + ' min · aanmelding nog ' + Math.max(0, Math.floor((aan.tot - Date.now()) / 60000)) + ' min');
  $('stand').textContent = uit.join('\n');
}
/* Elke ronde in het logboek: de uitkomst, de verzoeken en de bytes. */
const gelogd = (naam, f) => (...a) => {
  const v0 = tel.verzoeken, h0 = tel.heen, t0 = tel.terug, begin = Date.now(), belofte = f(...a);
  return Promise.resolve(belofte).then(async (u) => {
    await Promise.all(Array.from(open));
    const stil = naam === 'wegklikken' && (u.uitkomst === 'niets' || u.uitkomst === 'ophalen' || u.uitkomst === 'bezig');
    if (!stil) log(naam + ': ' + u.uitkomst + (u.reden ? '(' + u.reden + ')' : '') + (u.gemeld && u.gemeld.length ? ' gemeld ' + u.gemeld.map((g) => g.profiel + '/' + g.nr + ' ' + g.reden).join(', ') : '') +
      ' · ' + (tel.verzoeken - v0) + ' verzoeken, ' + (tel.heen - h0) + ' heen, ' + (tel.terug - t0) + ' terug, ' + (Date.now() - begin) + ' ms');
    toon(); return u;
  });
};
function tik(aantal) {
  const hs = [];
  for (let i = 0; i < aantal; i++) { const id = willekeurig(8); hs.push({ a: 'nieuw', id, s: 'item', v: { naam: 'Proef ' + id, lijst: 'lsa' } }); }
  venster.doe((t) => Synctoestel.toestelTik(t, { handelingen: hs, klok: Date.now() }));
}
/* Rechtstreeks in de opslag van het proeftoestel schrijven (voor B4 en B5), daarna de pagina opnieuw laden. */
async function inOpslag(zet) {
  await venster.bewaard();
  const st = (await venster.lees()).staat;
  await Syncschil.schilVoer({ beurt: st.beurt, venster: st.venster, zet, weg: [] });
  location.reload();
}
const KNOPPEN = ['tik', 'nul', 'kenmerk', 'b7', 'b6', 'b5', 'herstel', 'toch', 'b4', 'kopie', 'ruim'];
/* Kopiëren blijft werken terwijl er iets loopt. */
const knoppen = (aan2) => { for (const id of KNOPPEN) $(id).disabled = !aan2 && id !== 'kopie'; };
const doe = (werk) => async () => {
  if (bezig) return;
  bezig = true; knoppen(false);
  try { await werk(); } catch (e) { log('FOUT: ' + String(e && e.message || e)); }
  bezig = false; knoppen(true); toon();
};
$('tik').addEventListener('click', () => { try { tik(1); ritme.gewijzigd(); log('tik'); } catch (e) { log('FOUT bij tik: ' + String(e && e.message || e)); } toon(); });
$('nul').addEventListener('click', () => { tel.verzoeken = 0; tel.heen = 0; tel.terug = 0; tel.sinds = Date.now(); log('teller op nul'); toon(); });
$('kenmerk').addEventListener('click', doe(async () => {
  const p = Synctoestel.toestelStaat(staatNu().toestel).profiel, pad = MAP + '/v2/1/log/' + p + '/1.json', uit = [];
  for (const [wat, vraag] of [['zonder $select', ''], ['alleen de link', '?$select=@microsoft.graph.downloadUrl'], ['tijd en grootte', '?$select=createdDateTime,size']]) {
    const r = await haal(pad + vraag, { method: 'GET' }), t = await r.text(); uit.push(wat + ': ' + r.status + ', ' + lengte(t) + ' bytes');
  }
  log('kenmerken van het eigen bestand 1 · ' + uit.join(' · '));
}));
/* B7: veel bestanden na elkaar. Elke ronde die niet 'klaar' is telt als mislukt, ook een ophaalronde; na twintig op rij,
   of bij geweigerde toegang, stopt het. Tussen twee pogingen zit altijd minstens twee tellen. */
const B7_AANTAL = /^#b7=\d+$/.test(location.hash || '') ? +location.hash.slice(4) : 300;
$('b7').addEventListener('click', doe(async () => {
  if (aan.tot - Date.now() < 600000) { log('B7 niet begonnen: de aanmelding is korter dan tien minuten geldig. Open eerst de app en laad deze pagina opnieuw.'); return; }
  const begin = Date.now(), v0 = tel.verzoeken; let mis = 0, klaar = 0, waarom = '';
  while (klaar < B7_AANTAL && !waarom) {
    tik(1);
    for (;;) {
      let u = await verkeer.verstuurRonde();
      if (u.uitkomst === 'klaar') { mis = 0; klaar++; break; }
      if (u.uitkomst === 'ophalen') u = await verkeer.ophaalRonde();
      if (u.reden === 'toegang') { waarom = 'de toegang is geweigerd (de aanmelding is verlopen)'; break; }
      if (++mis >= 20) { waarom = 'twintig rondes op rij mislukten (laatste: ' + u.uitkomst + (u.reden ? ', ' + u.reden : '') + ')'; break; }
      await wacht(Math.max(2000, Math.min(60000, (u.wachtTot || 0) - Date.now())));
    }
    if (klaar % 25 === 0 && !waarom) { log('B7: ' + klaar + ' van ' + B7_AANTAL + ', ' + (tel.verzoeken - v0) + ' verzoeken, ' + Math.round((Date.now() - begin) / 1000) + ' s'); toon(); }
  }
  log('B7 ' + (waarom ? 'GESTOPT na ' + klaar + ' bestanden: ' + waarom : 'klaar: ' + klaar + ' bestanden') + ', ' + (tel.verzoeken - v0) + ' verzoeken, ' + Math.round((Date.now() - begin) / 1000) + ' s');
}));
$('b6').addEventListener('click', doe(async () => {
  const p = Synctoestel.toestelStaat(staatNu().toestel).profiel, r = await haal(MAP + '/v2/1/wijzer/' + p + '.json', { method: 'DELETE' });
  log('B6: het eigen briefje weggegooid, status ' + r.status + ' · tik nu en kijk wat de rondes doen');
}));
$('b5').addEventListener('click', doe(async () => { log('B5: de opslag wordt beschadigd'); await inOpslag([['staat', 'profiel', 5]]); }));
$('herstel').addEventListener('click', () => { log('herstel gevraagd'); ritme.herstel(false); });
$('toch').addEventListener('click', () => { log('toch herstellen gevraagd'); ritme.herstel(true); });
/* B4: een volledige kopie van de opslag van dit proeftoestel, zoals na het terugzetten van een back-up. Een tweede tabblad
   met ?kopie achter het adres werkt op die kopie: twee toestellen met precies dezelfde opslag, dus dezelfde id. */
const aanvraag = (q) => new Promise((klaar, mis) => { q.onsuccess = () => klaar(q.result); q.onerror = () => mis(q.error); });
async function kopieerOpslag(van, naar) {
  const bron = await aanvraag(indexedDB.open(van)), vakken = Array.from(bron.objectStoreNames), inhoud = [];
  for (const naam of vakken) {
    const vak = bron.transaction(naam).objectStore(naam);
    inhoud.push({ naam, pad: vak.keyPath, telt: vak.autoIncrement, sleutels: await aanvraag(vak.getAllKeys()), waarden: await aanvraag(bron.transaction(naam).objectStore(naam).getAll()) });
  }
  const versie = bron.version; bron.close();
  await new Promise((klaar) => { const q = indexedDB.deleteDatabase(naar); q.onsuccess = q.onerror = q.onblocked = () => klaar(); });
  const q = indexedDB.open(naar, versie);
  q.onupgradeneeded = () => { for (const v of inhoud) q.result.createObjectStore(v.naam, v.pad === null ? { autoIncrement: v.telt } : { keyPath: v.pad, autoIncrement: v.telt }); };
  const doel = await aanvraag(q);
  for (const v of inhoud) {
    const t = doel.transaction(v.naam, 'readwrite'), vak = t.objectStore(v.naam);
    v.waarden.forEach((w, i) => { if (v.pad === null) vak.put(w, v.sleutels[i]); else vak.put(w); });
    await new Promise((klaar, mis) => { t.oncomplete = () => klaar(); t.onerror = t.onabort = () => mis(t.error); });
  }
  doel.close();
  return inhoud.map((v) => v.naam + ' ' + v.waarden.length).join(', ');
}
$('b4').addEventListener('click', doe(async () => {
  if (KOPIE) { log('B4: dit tabblad werkt zelf al op de kopie; maak de kopie in het gewone tabblad'); return; }
  await venster.bewaard();
  log('B4: kopie van de opslag gemaakt (' + await kopieerOpslag('doen-proef2', 'doen-proef2-kopie') + ') · open nu dit adres met ?kopie erachter in een tweede tabblad');
}));
$('kopie').addEventListener('click', async () => {
  const tekst = 'OneDrive-proef 2B' + (KOPIE ? ' DE KOPIE' : '') + ' (@VERSIE@) ' + new Date().toISOString().slice(0, 16) + ' · ' + navigator.userAgent + '\n' + $('stand').textContent + '\n' + regels.join('\n');
  try { await navigator.clipboard.writeText(tekst); $('status').textContent = 'Gekopieerd.'; } catch (e) { $('status').textContent = 'Kopiëren lukte niet.'; }
});
$('ruim').addEventListener('click', doe(async () => {
  ritme.sluit(); venster.sluit();
  const r = await haal(MAP, { method: 'DELETE' });
  for (const naam of ['doen-proef2', 'doen-proef2-kopie']) await new Promise((klaar) => { const q = indexedDB.deleteDatabase(naam); q.onsuccess = q.onerror = q.onblocked = () => klaar(); });
  $('status').textContent = 'Opgeruimd (OneDrive: ' + r.status + '). Laad de pagina opnieuw om opnieuw te beginnen.';
  KNOPPEN.length = 0;
}));

/* == Start == */
(async () => {
  await token();
  if (!aan.token) { $('status').textContent = 'Niet aangemeld op dit apparaat: open eerst de app en laad deze pagina daarna opnieuw.'; return; }
  venster = Syncschil.schilVenster({ profiel: willekeurig(8), meld: (wat) => { log('opslag meldt: ' + wat); if (verkeer && ritme) toon(); }, zichtbaar: () => document.visibilityState === 'visible' });
  await venster.naarVoren();
  const echt = Syncverkeer.verkeerMaak({ haal, download, venster, toestel: Synctoestel });
  verkeer = Object.freeze(Object.assign({}, echt, { ophaalRonde: gelogd('ophalen', echt.ophaalRonde), verstuurRonde: gelogd('versturen', echt.verstuurRonde),
    herstelRonde: gelogd('herstel', echt.herstelRonde), verstuurNu: gelogd('wegklikken', echt.verstuurNu) }));
  ritme = Syncverkeer.verkeerRitme({ verkeer, zichtbaar: () => document.visibilityState === 'visible', online: () => navigator.onLine,
    mobiel: () => /Android|iPhone|iPad/.test(navigator.userAgent), meld: () => { toon(); } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { log('verborgen'); ritme.verborgen(); } else { log('terug'); ritme.terug(); } });
  window.addEventListener('online', () => ritme.verbonden());
  $('status').textContent = (KOPIE ? 'DE KOPIE: proeftoestel op de kopie van de opslag.' : 'Proeftoestel klaar.') + ' Schrijft alleen in de map proef2/ en in een eigen opslag.';
  knoppen(true); await toon(); ritme.terug();
  setInterval(toon, 15000);
})().catch((e) => { $('status').textContent = 'Starten lukte niet: ' + String(e && e.message || e); });
