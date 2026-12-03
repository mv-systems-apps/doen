/* Rooktest van doen.html in jsdom, met een gesimuleerde OneDrive:
     NODE_PATH=<map met jsdom en fake-indexeddb> node doen-dom.cjs
   (npm i jsdom fake-indexeddb). Met APP=<pad> een andere versie controleren.
   Dit is géén echte browser: geen opmaak, geen service worker, geen aanmelden bij
   Microsoft. Het test de samenwerking van scherm, lokale kopie, wachtrij en de
   synchronisatie met OneDrive (lezen, If-Match, 412, dagbackup). Exitcode 1 bij een fout. */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const APP = process.env.APP || path.join(__dirname, 'doen.html');
const html = fs.readFileSync(APP, 'utf8');
/* Een nieuwe map kiezen na + (29 nov: + blijft in Mappen): tik op het mapicoon van de regel met die naam. */
/* De sorteerknop opent een menu (2 dec): kies daarin 'lijst', 'plat', 'datum' of 'az'. */
async function sorteerKies(w, d, wat) { d.getElementById('sorteren').click(); await new Promise((r) => setTimeout(r, 20)); d.querySelector('#sorteerMenu [data-wat="' + wat + '"]').click(); await new Promise((r) => setTimeout(r, 30)); }
async function kiesMapNaam(w, d, naam) { const id = w.eval('mapLijst()').find((c) => c.naam === naam).id; d.querySelector('#mapLijst .maprij[data-id="' + id + '"] .mapknop').click(); await new Promise((r) => setTimeout(r, 300)); }
const slaap = (ms) => new Promise((r) => setTimeout(r, ms));
/* Wachten tot elk geopend venster rustig is (geen geplande of lopende ronde), met een
   maximum: sneller dan een vaste tijd, en even betrouwbaar. */
const vensters = [];
/* Een fout in een klik- of timerafhandeling van de app (buiten de test om) telt als fout, niet als stil einde (review 30 nov). */
for (const ev of ['uncaughtException', 'unhandledRejection']) process.on(ev, (e) => { console.log('FOUT  onverwachte fout in de app — ' + (e && e.message || e)); process.exit(1); });
/* Alleen een deel draaien: DEEL=doen node doen-dom.cjs (of DEEL=5z3,backup). Een deel
   draait als zijn nummer precies klopt (5z1 niet 5z10) of als een woord in zijn titel staat
   (hoofdletters maken niet uit). Zonder DEEL: alles. Het begin (1–5e) hoort bij "basis". */
const DELEN = (process.env.DEEL || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
function deel(naam) {
  /* Een nummer (5z1) telt alleen als het precies klopt; een woord zoekt in de titel. */
  const nummer = naam.split(' ')[0].toLowerCase(), titel = naam.toLowerCase();
  const ja = !DELEN.length || DELEN.some((x) => (/^\d[0-9a-z]*$/.test(x) ? x === nummer : titel.includes(x)));
  if (ja) vensters.length = 0;
  return ja;
}
async function rust(max) {
  const eind = Date.now() + max;
  await slaap(20);
  while (Date.now() < eind) {
    if (vensters.every((w) => { try { return !w.__gepland && !w.__loopt && !w.eval('sync.bezig'); } catch (e) { return true; } })) return;
    await slaap(20);
  }
  if (process.env.RUSTLOG) console.log('rust: max', max, vensters.map((w) => { try { return (w.__gepland ? 'G' : '-') + (w.eval('sync.bezig') ? 'B' : '-'); } catch (e) { return 'x'; } }).join(' '));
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
  const od = { bestanden: {}, puts: 0, verzoeken: [], botsBijVolgendePut: null };
  let teller = 1;
  const zet = (naam, tekst) => { const id = od.bestanden[naam] ? od.bestanden[naam].id : 'id-' + naam + (od.nieuweIds ? '-' + teller : ''); od.bestanden[naam] = { tekst, eTag: '"e' + (teller++) + '"', id, gewijzigd: od.serverNu || new Date().toISOString() }; };
  if (begintekst !== null) zet('doen.json', J(begintekst));
  od.zet = zet;
  const antwoord = (status, body) => ({
    ok: status >= 200 && status < 300, status,
    json: async () => body,
    arrayBuffer: async () => (body instanceof Uint8Array ? body : new TextEncoder().encode(String(body))).buffer
  });
  /* Zoals de app-map: met $select geen downloadlink (gemeten in stap 1). */
  const metSelectie = (it, g) => { if (/\$select/.test(g)) delete it['@microsoft.graph.downloadUrl']; return it; };
  const item = (naam) => ({ id: od.bestanden[naam].id, name: naam, eTag: od.bestanden[naam].eTag, lastModifiedDateTime: od.bestanden[naam].gewijzigd, '@microsoft.graph.downloadUrl': 'https://download.test/' + naam });
  const naamVanId = (id) => Object.keys(od.bestanden).find((n) => od.bestanden[n].id === id);
  od.fetch = async (url, init) => {
    init = init || {};
    const methode = init.method || 'GET';
    od.verzoeken.push(methode + ' ' + url);
    if (url.startsWith('https://download.test/')) {
      /* od.hangDownload: de inhoud komt nooit (zwak bereik); alleen afbreken (de tijdsgrens) maakt er een einde aan. */
      if (od.hangDownload) { od.hangDownload = false; const sig = init && init.signal; return { ok: true, status: 200, arrayBuffer: () => new Promise((_, nee) => { if (sig) sig.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; nee(e); }); }) }; }
      const b = od.bestanden[decodeURIComponent(url.slice(22))];
      return b ? antwoord(200, b.bytes || b.tekst) : antwoord(404, {});
    }
    if (url.includes('/.well-known/openid-configuration')) return od.microsoftWeg ? Promise.reject(new TypeError('Failed to fetch')) : antwoord(200, {});
    if (url.includes('/oauth2/')) return antwoord(200, { access_token: 'a', refresh_token: 'r', expires_in: 3600 });
    const g = url.replace('https://graph.microsoft.com/v1.0', '');
    if (/^\/me(\?|$)/.test(g)) { od.meGevraagd = (od.meGevraagd || 0) + 1; return antwoord(403, {}); } // geen User.Read
    if (od.geenToegang) return antwoord(404, {});
    /* od.netwerkFout: zoveel keer geen verbinding (zwak bereik). */
    if (od.netwerkFout > 0) { od.netwerkFout--; throw new TypeError('Failed to fetch'); }
    /* od.token401: zoveel keer 401 (het toegangstoken geldt niet meer). */
    if (od.token401 > 0) { od.token401--; return antwoord(401, {}); }
    let m = /^\/me\/drive\/special\/approot:\/([^:?]+)(:\/content)?/.exec(g);
    if (m) {
      const naam = decodeURIComponent(m[1]);
      if (methode === 'GET') return od.bestanden[naam] ? antwoord(200, metSelectie(item(naam), g)) : antwoord(404, {});
      if (methode === 'DELETE') { if (!od.bestanden[naam]) return antwoord(404, {}); delete od.bestanden[naam]; od.gewist = (od.gewist || []).concat(naam); return antwoord(204, {}); }
      if (methode === 'PUT') {
        if (od.bestanden[naam] && /conflictBehavior=fail/.test(g)) return antwoord(409, {});
        zet(naam, String(init.body));
        return antwoord(201, item(naam));
      }
    }
    if (/^\/me\/drive\/special\/approot(\?|$)/.test(g)) return antwoord(200, { id: 'MAP', name: 'doen', folder: {} });
    if (/^\/me\/drive\/special\/approot\/children/.test(g)) return antwoord(200, { value: Object.keys(od.bestanden).map((n) => ({ id: od.bestanden[n].id, name: n, size: String(od.bestanden[n].tekst || '').length, lastModifiedDateTime: od.bestanden[n].gewijzigd })) });
    m = /^\/me\/drive\/items\/([^/?]+)(\/content)?/.exec(g);
    if (m) {
      const naam = naamVanId(m[1]);
      if (!naam) return antwoord(404, {});
      if (methode === 'DELETE') { delete od.bestanden[naam]; od.gewist = (od.gewist || []).concat(naam); return antwoord(204, {}); }
      if (methode === 'GET') return antwoord(200, metSelectie(item(naam), g));
      if (methode === 'PUT') {
        /* od.weigerPut(naam): schrijven naar dat bestand mislukt (serverfout). */
        if (od.weigerPut && od.weigerPut(naam)) return antwoord(500, {});
        od.puts++;
        if (od.botsBijVolgendePut) { const b = od.botsBijVolgendePut; od.botsBijVolgendePut = null; zet(naam, b(od.bestanden[naam].tekst)); }
        const h = init.headers || {};
        if (h['If-Match'] && h['If-Match'] !== od.bestanden[naam].eTag) return antwoord(412, {});
        zet(naam, String(init.body));
        /* od.verliesAntwoord: de upload lukt, maar het antwoord komt nooit aan (verbinding weg). */
        if (od.verliesAntwoord) { od.verliesAntwoord = false; throw new TypeError('Failed to fetch'); }
        return antwoord(200, item(naam));
      }
    }
    return antwoord(400, { error: { code: 'onbekend', message: g } });
  };
  return od;
}

/* ---------- app starten ---------- */
async function start(od, vooraf, gedeeld, adres) {
  const fakeIdb = require('fake-indexeddb');
  const idb = gedeeld || new fakeIdb.IDBFactory();
  // vooraf: aangemeld en een gekoppelde map
  await new Promise((resolve, reject) => {
    const req = idb.open('doen', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => {
      const t = req.result.transaction('kv', 'readwrite');
      t.objectStore('kv').put({ access: 'a', accessTot: Date.now() + 3600e3, refresh: 'r', aangemeldOp: Date.now() }, 'auth');
      t.objectStore('kv').put({ naam: 'Apps/doen' }, 'map');
      const kv = Object.assign({}, vooraf || {});
      for (const [k, v] of Object.entries(kv)) if (v !== undefined) t.objectStore('kv').put(v, k);
      t.oncomplete = () => { req.result.close(); resolve(); };
      t.onerror = () => reject(t.error);
    };
    req.onerror = () => reject(req.error);
  });
  const dom = new JSDOM(html, {
    url: adres || 'https://mv-systems-apps.github.io/doen/doen.html',
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.indexedDB = idb;
      w.fetch = (...a) => od.fetch(...a);
      w.TextDecoder = TextDecoder; w.TextEncoder = TextEncoder;
      w.matchMedia = () => ({ matches: true, addEventListener() {} });
      w.scrollTo = () => {};
      w.console.error = () => {};
      /* od.klokVoor (ms): de klok van dit apparaat loopt zoveel voor (review punt 10). */
      if (od.klokVoor) { const E = w.Date, voor = od.klokVoor; class D extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + voor); } static now() { return E.now() + voor; } } w.Date = D; }
    }
  });
  const w = dom.window;
  /* Bijhouden of er een ronde gepland staat (planSync) die nog niet begon (voor rust()). */
  /* __gepland: een ronde staat gepland; __loopt: synchroniseerNu loopt (van begin tot eind,
     dus ook de leesacties vóór sync.bezig). Samen dekken ze het hele traject. */
  w.eval("window.__gepland = false; window.__loopt = 0; { const plan = planSync, nu = synchroniseerNu; planSync = function () { window.__gepland = true; return plan.apply(this, arguments); }; synchroniseerNu = async function () { window.__gepland = false; window.__loopt++; try { return await nu.apply(this, arguments); } finally { window.__loopt--; } }; }");
  vensters.push(w);
  await slaap(600);
  return w;
}
function datumTekstT(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

const { regelsNaarJson: J, jsonNaarRegels: R, FORMAAT } = require('./test-hulp.cjs');

(async () => {
  if (deel('5k Toestand bovenaan Instellingen en het logboek.')) {
    const odA = onedrive('actie;Schilder bellen\n');
    const wA = await start(odA);
    await slaap(900);
    const dA = wA.document;
    dA.getElementById('tab-instellingen').click(); await slaap(50);
    controle('toestand: Bijgewerkt om hh:mm, knop Nu synchroniseren', dA.getElementById('syncWoord').textContent === 'Bijgewerkt' && /^om \d{2}:\d{2}$/.test(dA.getElementById('syncSub').textContent) && dA.getElementById('btnSyncNu').textContent === 'Nu synchroniseren',
      dA.getElementById('syncWoord').textContent + ' / ' + dA.getElementById('syncSub').textContent);
    wA.eval("sync.offline = true; wachtrij.push({}, {}, {}); tekenWolk();"); await slaap(50);
    controle('toestand: Offline in oranje met wachtende wijzigingen', dA.getElementById('syncWoord').textContent === 'Offline' && /^3 wijzigingen wachten · laatst bijgewerkt \d{2}:\d{2}$/.test(dA.getElementById('syncSub').textContent) && dA.getElementById('syncToestand').classList.contains('warn'),
      dA.getElementById('syncSub').textContent);
    wA.eval("wachtrij.length = 0; sync.offline = false; sync.aanmelden = true; tekenWolk();"); await slaap(50);
    controle('toestand: opnieuw aanmelden wordt de knop', dA.getElementById('btnSyncNu').textContent === 'Opnieuw aanmelden');
    wA.eval("sync.aanmelden = false; tekenWolk();");
    await wA.eval("logboek(['Eerste regel', 'Tweede <b>regel</b>'])");
    dA.getElementById('tab-doen').click(); dA.getElementById('tab-instellingen').click(); await slaap(50);
    controle('logboek: aantal bij de regel onder Gegevens', dA.getElementById('logboekAantal').textContent === '2');
    dA.getElementById('naarLogboek').click(); await slaap(50);
    const regels = [...dA.querySelectorAll('#backupScherm .logregel')];
    controle('logboek: nieuwste eerst, met "vandaag hh:mm", als tekst', regels.length === 2 && /Tweede <b>regel<\/b>$/.test(regels[0].textContent) && !regels[0].querySelector('b') && /^vandaag \d{2}:\d{2}/.test(regels[0].querySelector('.tijd').textContent),
      regels.map((r) => r.textContent).join(' | '));
    dA.querySelector('#backupScherm .terug').click(); await slaap(50);
  }

  if (deel('5m Doen: toevoegen, groepen, afvinken (herhalend schuift door), bewerken met period')) {
    const odC = onedrive('');
    const wC = await start(odC);
    await rust(800);
    const dC = wC.document;
    wC.eval("doen.filter = 'alles'");
    dC.getElementById('tab-doen').click(); await slaap(50);
    controle('doen: invoer onderaan "Actie of notitie", leeg scherm "Geen acties of notities"', !dC.getElementById('balk-doen').hidden && dC.getElementById('doenTekst').placeholder === 'Actie of notitie' && /Geen acties of notities/.test(dC.getElementById('doenLijst').textContent));
    for (const n of ['Vuilnis buiten zetten', 'Lamp vervangen']) { dC.getElementById('doenTekst').value = n; dC.defaultView.eval('actieToevoegen()'); await slaap(30); }
    const groepen = () => [...dC.querySelectorAll('#doenLijst .kopbalk')].map((k) => k.textContent.replace(/\s+/g, ' ').trim()).join('|');
    const rijC = (n) => [...dC.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === n);
    const laat = (n) => !!rijC(n) && !!rijC(n).querySelector('.wanneer.laat');
    controle('doen: nieuwe acties in Alles, in het blok Nieuw (2 dec laat) en zonder datum', groepen() === 'Nieuw2' && dC.querySelectorAll('#doenLijst .actierij').length === 2 && !rijC('Lamp vervangen').querySelector('.wanneer'), groepen());
    rijC('Vuilnis buiten zetten').querySelector('.tekst').click(); await slaap(30);
    controle('doen: bewerkscherm met Actie, Notitie, Link, Wanneer (niets gekozen, Herh. rechts en uit, 1 dec avond), geen Herhalen', !dC.getElementById('actieScherm').hidden && dC.getElementById('actieNaam').value === 'Vuilnis buiten zetten'
      && [...dC.querySelectorAll('#wanneerSoort button')].map((b) => b.textContent).join() === 'Dag,Wk,Mnd,Kw.,Jr,Herh.' && !dC.querySelector('#wanneerSoort [role="radio"][aria-checked="true"]') && dC.getElementById('herhaalAan').disabled && dC.getElementById('herhaalVeld').hidden);
    [...dC.querySelectorAll('#wanneerSoort button')][0].click(); await slaap(10);
    const vandaag = wC.eval('datumTekst(new Date())');
    controle('doen: Dag kiezen begint bij vandaag; Herhalen (uit) rechts op de regel van Vandaag (1 dec)', dC.getElementById('herhaalVeld').hidden && !dC.getElementById('herhaalAan').hidden && dC.getElementById('herhaalAan').getAttribute('aria-checked') === 'false'
      && dC.querySelector('.blader label').textContent === wC.eval("periodeRegel(datumTekst(new Date()), datumTekst(new Date())).lang") && /^vandaag \d+ \w+$/.test(dC.querySelector('.blader label').textContent), dC.querySelector('.blader label').textContent);
    dC.querySelector('.blader [aria-label="Eerder"]').click(); await slaap(10);
    dC.getElementById('herhaalAan').click(); await slaap(10);
    controle('Herhalen aan: meteen elke week; de knoppen Wk, Mnd, Kw., ½ jr, Jr (geen Nee), alle vijf te kiezen bij een dag', !dC.getElementById('herhaalVeld').hidden && dC.getElementById('herhaalAan').getAttribute('aria-checked') === 'true' && wC.eval('bd.herhaal') === 'week'
      && [...dC.querySelectorAll('#herhaalSoort button')].map((b) => b.textContent + (b.disabled ? '-' : '')).join() === 'Wk,Mnd,Kw.,½ jr,Jr', [...dC.querySelectorAll('#herhaalSoort button')].map((b) => b.textContent).join());
    dC.getElementById('actieOpslaan').click(); await slaap(50);
    const gisteren = wC.eval("verschuif(datumTekst(new Date()), -1, 'dag')");
    controle('doen: gisteren is te laat (rood; A–Z gewoon op naam, 2 dec), met herhaalteken', laat('Vuilnis buiten zetten') && /wk$/.test(rijC('Vuilnis buiten zetten').querySelector('.wanneer').textContent), groepen());
    const w0 = wC.eval('wachtrij.length'), h0 = wC.eval('model.archief.size');
    rijC('Vuilnis buiten zetten').querySelector('.rondje').click(); await slaap(50);
    const volgende = wC.eval("volgendeKeer('" + gisteren + "', 'week', datumTekst(new Date()))");
    controle('doen: herhalend afvinken: eerst 1,5 s grijs op zijn plek, geen melding, nog niets verstuurd', rijC('Vuilnis buiten zetten').classList.contains('vertrekt') && laat('Vuilnis buiten zetten') && !dC.querySelector('#meldingen .melding') && wC.eval('wachtrij.length') === w0, groepen());
    rijC('Vuilnis buiten zetten').querySelector('.rondje').click(); await slaap(30);
    controle('doen: terugtikken binnen 1,5 s: niets gebeurd (geen Archief-regel, niets in de wachtrij)', !rijC('Vuilnis buiten zetten').classList.contains('vertrekt') && laat('Vuilnis buiten zetten') && wC.eval('wachtrij.length') === w0 && wC.eval('model.archief.size') === h0);
    rijC('Vuilnis buiten zetten').querySelector('.rondje').click(); await slaap(1700);
    controle('doen: na 1,5 s schuift hij door naar de volgende keer; geen melding (30 nov avond: terughalen kan in Gedaan)', !!rijC('Vuilnis buiten zetten') && !rijC('Vuilnis buiten zetten').classList.contains('vertrekt') && !laat('Vuilnis buiten zetten') && !/gedaan\./.test(dC.getElementById('meldingen').textContent), groepen());
    await rust(2500);
    controle('doen: in het bestand de volgende keer en wanneer (niet wie)', new RegExp('^actie;Vuilnis buiten zetten;datum=' + volgende + ';herhaal=week;klaar=[^;]+(;op=[^;]+;opu=[^;]+)?$', 'm').test(R(odC.bestanden['doen.json'].tekst)), R(odC.bestanden['doen.json'].tekst));
    rijC('Lamp vervangen').querySelector('.rondje').click(); await slaap(30);
    controle('doen: gewoon afvinken blijft eerst grijs staan', rijC('Lamp vervangen').classList.contains('vertrekt'));
    await slaap(1700); await rust(1800);
    controle('doen: daarna onder "Gedaan" (ingeklapt; met de kopie van de herhalende: 2)', /Gedaan2$/.test(groepen()) && !rijC('Lamp vervangen'), groepen());
    dC.querySelector('#gedaan .kopbalk').click(); await slaap(20);
    controle('doen: Gedaan uitgeklapt toont wanneer, niet wie', /^gedaan (vandaag( \d+ [a-z]+)?|gisteren( \d+ [a-z]+)?|[a-z]{2} \d+ [a-z]+)$/.test(rijC('Lamp vervangen').querySelector('.wanneer').textContent), rijC('Lamp vervangen').textContent);
    rijC('Lamp vervangen').querySelector('.rondje').click(); await slaap(30);
    controle('doen: heropenen zet hem terug in de lijst (zonder datum)', !!rijC('Lamp vervangen') && !rijC('Lamp vervangen').classList.contains('gedaan') && /Gedaan1$/.test(groepen()), groepen());
    rijC('Lamp vervangen').querySelector('.tekst').click(); await slaap(20);
    dC.getElementById('actieLink').value = 'http://ah.nl'; dC.getElementById('actieLink').dispatchEvent(new wC.Event('input'));
    dC.getElementById('actieOpslaan').click(); await slaap(20);
    controle('doen: onveilige link geweigerd', !dC.getElementById('actieScherm').hidden && !!dC.getElementById('m-fout'));
    dC.getElementById('actieDicht').click(); await slaap(20);
    [...dC.getElementById('keuze').querySelectorAll('.knop')][0].click(); await slaap(20);
    controle('doen: sluiten met wijzigingen vraagt; Weggooien sluit', dC.getElementById('actieScherm').hidden);
    const links = dC.getElementById('doenLinks'), vak = dC.getElementById('doenTekst');
    controle('balk links: in rust een vergrootglas; tik = het zoekmenu (1 dec); in het vak tikken = typen', links.getAttribute('aria-label') === 'Zoeken' && (links.click(), !dC.getElementById('tagLijst').hidden) && (links.click(), vak.focus(), dC.activeElement === vak) && links.getAttribute('aria-label') === 'Annuleren');
    vak.value = 'lamp'; vak.dispatchEvent(new wC.Event('input')); await slaap(20);
    controle('balk links: typen filtert', [...dC.querySelectorAll('#doenLijst .actierij')].length === 1);
    links.click(); await slaap(20);
    controle('balk links: de pijl maakt leeg, sluit het toetsenbord en toont alles weer', vak.value === '' && dC.activeElement !== vak && links.getAttribute('aria-label') === 'Zoeken' && [...dC.querySelectorAll('#doenLijst .actierij:not(.gedaan)')].length === 2);
  }

  if (deel('5z H1: een kopie van een ouder formaat gaat weg, de wachtrij niet.')) {
    const odF = onedrive('actie;Schilder bellen\n');
    const wF = await start(odF, {
      kopie: { formaat: '1352901-000', tekst: '{}', eTag: '"oud"', fileId: 'id-doen.json' },
      wachtrij: [{ actie: 'nieuw', soort: 'item', id: 'pnd01', velden: { naam: 'Pakket ophalen' }, t: '2026-11-23T09:00', wie: 'Testspeler' },
                 { actie: 'zet', soort: 'item', id: 'bestaatniet', veld: 'notitie', oud: '', nieuw: 'x', t: '2026-11-23T09:00', wie: 'Testspeler' }]
    });
    await rust(2500);
    controle('formaatwissel: wachtrij blijft en wordt verstuurd (H1)', /Pakket ophalen/.test(R(odF.bestanden['doen.json'].tekst)), R(odF.bestanden['doen.json'].tekst));
    controle('formaatwissel: wat niet meer past, vervalt met een melding (30 nov: met de waarde)', [...wF.document.querySelectorAll('#meldingen .melding')].some((m) => /niet doorgevoerd/i.test(m.textContent)));
  }

  if (deel('5zAE Archief en Gedaan: namen in Lijsten en Instellingen (1 dec; 2 dec zonder de oude wachtrij)')) {
    const odA = onedrive('actie;Schilder bellen\n');
    const wA = await start(odA, { doenDicht: ['afgerond', 'lijst:x'] });
    await rust(2500);
    controle('open/dicht van een oudere versie: afgerond heet gedaan', wA.eval('doen.dicht.has("gedaan") && !doen.dicht.has("afgerond") && doen.dicht.has("lijst:x")'));
    wA.document.getElementById('tab-doen').click(); await slaap(30);
    controle('Lijsten: de regel heet Archief', [...wA.document.querySelectorAll('#doenLijst .naaraankopen')].some((k) => /^Archief/.test(k.textContent.trim())));
    wA.document.getElementById('tab-instellingen').click(); await slaap(30);
    controle('Instellingen: Archief bijhouden (1 dec) en Gedaan naar Archief na', wA.document.getElementById('archiefLabel').textContent === 'Archief bijhouden' && wA.document.getElementById('gedaanLabel').textContent === 'Gedaan naar Archief na');
  }


  if (deel('5zAF linkteken opent de link (1 dec)')) {
    const od = onedrive('actie;Fiets kopen;link=https://www.voorbeeld.nl/fiets\nactie;Bank\n');
    const w = await start(od); await rust(800); const d = w.document;
    const open = []; w.open = (u, doel, f) => { open.push(u + '|' + doel + '|' + f); return null; };
    d.getElementById('tab-doen').click(); await slaap(30);
    const rij = (n) => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').firstChild.textContent === n);
    rij('Fiets kopen').querySelector('.heeftlink').click(); await slaap(30);
    controle('lijst: tik op het linkteken opent de link (nieuw tabblad, noopener), niet het bewerkscherm', open.join() === 'https://www.voorbeeld.nl/fiets|_blank|noopener,noreferrer' && d.getElementById('actieScherm').hidden, open.join());
    rij('Fiets kopen').querySelector('.tekstknop').click(); await slaap(30);
    const knop = d.getElementById('actieLinkOpen');
    controle('tik op de naam: het bewerkscherm; het linkicoon is een knop "Link openen"', !d.getElementById('actieScherm').hidden && !!knop && knop.tagName === 'BUTTON' && knop.getAttribute('aria-label') === 'Link openen' && !knop.disabled);
    knop.click(); await slaap(20);
    controle('bewerkscherm: het linkicoon opent de link', open.length === 2 && open[1].startsWith('https://www.voorbeeld.nl/fiets|'), open.join(' '));
    const v = d.getElementById('actieLink'); v.value = ''; v.dispatchEvent(new w.Event('input')); await slaap(10);
    controle('leeg veld: het icoon doet niets (uit)', knop.disabled);
    v.value = 'lamp e27'; v.dispatchEvent(new w.Event('input')); await slaap(10); knop.click(); await slaap(10);
    controle('zoekwoorden: het icoon zoekt (zoals opslaan het zou maken)', !knop.disabled && /^https:\/\/www\.google\.com\/search\?q=lamp\+e27\|/.test(open[2] || ''), open.join(' '));
    v.value = 'http://voorbeeld.nl/fiets'; v.dispatchEvent(new w.Event('input')); await slaap(10);
    controle('geen https: uit', knop.disabled);
    d.getElementById('actieDicht').click(); await slaap(30);
    if (d.getElementById('keuze')) { [...d.querySelectorAll('#keuze .knop')][0].click(); await slaap(30); }
    /* Het bewerkscherm van een map (1 dec): het linkveld zoals bij een actie. */
    const mid = w.eval("(() => { handelen([{ actie: 'nieuw', soort: 'map', b: '', id: 'cl001', velden: { naam: 'Club', link: 'https://www.voorbeeld.nl/club' } }]); return 'cl001'; })()"); await slaap(30);
    w.eval("mapBewerken('" + mid + "')"); await slaap(30);
    const mk = d.getElementById('mapLinkOpen');
    controle('map bewerken: geen label Link erboven; het linkicoon is een knop die de link opent', !!mk && mk.tagName === 'BUTTON' && !mk.disabled && d.querySelector('label[for="mapLink"]').classList.contains('vh') && (mk.click(), open[open.length - 1].startsWith('https://www.voorbeeld.nl/club|')), open.join(' '));
    const ml = d.getElementById('mapLink'); ml.value = ''; ml.dispatchEvent(new w.Event('input')); await slaap(10);
    controle('map bewerken, leeg linkveld: het icoon uit', mk.disabled);
    w.close();
  }

  if (deel('5zAL zoeken met / telt ook Archief (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const club = await maak('Club');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'i8001', velden: { naam: 'Kas bijwerken' } }, { actie: 'nieuw', soort: 'item', id: 'i8002', velden: { naam: 'Kascontrole plannen', klaar: '2026-11-01T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'i8003', velden: { naam: 'Kaskraam', klaar: '2026-11-02T10:00' } }], '" + club + "')); afgeleid(); gedaanNaarArchief(acties.filter((a) => !a.open))"); await rust(2600);
    const huis = await maak('Huis');
    w.eval("doen.filter = 'nu'; tekenDoen()");
    const v = d.getElementById('doenTekst'); v.focus(); v.value = '/kas'; v.dispatchEvent(new w.Event('input')); await rust(800);
    const sec = d.querySelector('#doenLijst [data-blok="zoek:' + club + '"]');
    const za = sec && sec.querySelector('.zoekarchief');
    controle('zoeken met /: in de map Club de open treffer en onderaan "In Archief 2"', !!sec && sec.querySelectorAll('.zoekrij').length === 1 && !!za && za.querySelector('.label').textContent === 'In Archief' && za.querySelector('.waarde').textContent === '2', sec ? sec.textContent : 'geen sectie');
    za.querySelector('button').click(); await slaap(60);
    controle('tik: Archief van Club open, op Alles, met de zoektekst; beide regels zichtbaar', w.eval('gekozen') === club && w.eval('logStand.open') === 'archief' && w.eval('logStand.filter') === 'alles' && d.getElementById('logZoek').value === 'kas' && d.querySelectorAll('#archiefScherm .logrij').length === 2);
    w.eval('logSluiten()'); v.value = '/kaskraam'; v.dispatchEvent(new w.Event('input')); await rust(400);
    controle('alleen in Archief gevonden: de map met alleen de archiefregel, geen "Niets gevonden"', !!d.querySelector('#doenLijst [data-blok="zoek:' + club + '"] .zoekarchief') && !/Niets gevonden/.test(d.getElementById('doenLijst').textContent));
    w.close();
  }

  if (deel('5zAK bewerkscherm in een andere map toont na opslaan de nieuwe waarde (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const club = await maak('Club'); const huis = await maak('Huis');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l9001', velden: { naam: 'Bestuur' } }, { actie: 'nieuw', soort: 'item', id: 'i9001', velden: { naam: 'Oud', lijst: 'l9001' } }], '" + club + "'))"); await rust(2600);
    w.eval("toonScherm('mappen'); mapOpenen('" + club + "')"); await slaap(40); w.eval("lijstOpenen('l9001')"); await slaap(40);
    const rij = () => d.querySelector('#mapScherm .zoekrij[data-id="i9001"]');
    rij().querySelector('.tekstknop').click(); await slaap(40);
    controle('andere map dan gekozen: het bewerkscherm opent met de naam', w.eval('gekozen') === huis && d.getElementById('actieNaam').value === 'Oud');
    d.getElementById('actieNaam').value = 'Nieuw'; d.getElementById('actieNaam').dispatchEvent(new w.Event('input')); d.getElementById('actieOpslaan').click(); await slaap(40);
    rij().querySelector('.tekstknop').click(); await slaap(40);
    controle('na opslaan opnieuw openen: de nieuwe naam, ook in het bewerkscherm (niet de oude uit het geheugen)', rij().querySelector('.nm').textContent === 'Nieuw' && d.getElementById('actieNaam').value === 'Nieuw', d.getElementById('actieNaam').value);
    d.getElementById('actieDicht').click(); await slaap(30);
    w.close();
  }

  if (deel('5zAG sorteerknop A–Z of datum (1 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    const v = w.eval('datumTekst(new Date())'), wk = w.eval("weekVan(datumTekst(new Date()))"), later = w.eval("verschuif(weekVan(datumTekst(new Date())), 2, 'week')"), gisteren = w.eval("verschuif(datumTekst(new Date()), -1, 'dag')");
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 's0005', velden: { naam: 'Bank', datum: '" + wk + "' } }, { actie: 'nieuw', soort: 'item', id: 's0001', velden: { naam: 'Zaag', datum: '" + v + "' } }, { actie: 'nieuw', soort: 'item', id: 's0002', velden: { naam: 'Appel' } }, { actie: 'nieuw', soort: 'item', id: 's0003', velden: { naam: 'Kast', datum: '" + later + "' } }, { actie: 'nieuw', soort: 'item', id: 's0004', velden: { naam: 'Mest', datum: '" + gisteren + "' } }], '" + huis + "'))"); await slaap(20);
    w.eval("doen.filter = 'alles'"); d.getElementById('tab-doen').click(); await slaap(30);
    const volg = () => [...d.querySelectorAll('#doenLijst .actierij:not(.gedaan) .nm')].map((x) => x.firstChild.textContent).join();
    const k = () => d.getElementById('sorteren');
    controle('sorteerknop rechts in de titelbalk, na de wolk (1 dec, avond), niet meer in de lijstkop; standaard A–Z, ook te laat op naam (2 dec)', !!k() && !k().hidden && k().parentNode === d.querySelector('header') && k().previousElementSibling === d.getElementById('wolk') && !d.querySelector('#doenLijst #sorteren') && k().getAttribute('aria-label') === 'Per lijst, A–Z' && volg() === 'Appel,Bank,Kast,Mest,Zaag', volg());
    await sorteerKies(w, d, 'datum');
    controle('Op datum (menu, 2 dec): zonder datum achteraan; het icoon wisselt (kalendertje los van de pijl); bewaard', volg() === 'Mest,Zaag,Bank,Kast,Appel' && !!k().querySelector('rect[x="1.5"][width="9"]') && k().getAttribute('aria-label') === 'Per lijst, op datum' && (await w.eval("kvGet('sorteerDatum')")) === '1', volg());
    w.eval("doen.filter = 'later'; tekenDoen()"); await slaap(20);
    const later2 = volg();
    await sorteerKies(w, d, 'az');
    controle('ook in een filter (Later): datum en A–Z', later2.indexOf('Kast') !== -1 && volg().indexOf('Kast') !== -1, later2 + ' | ' + volg());
    w.eval("doen.filter = 'nu'; tekenDoen()"); await slaap(20);
    controle('Nu, A–Z: niet meer vast op datum', volg() === 'Bank,Mest,Zaag', volg());
    d.getElementById('tab-mappen').click(); await slaap(30);
    controle('sorteerknop alleen op Lijsten', k().hidden);
    d.getElementById('tab-doen').click(); await slaap(30);
    w.eval("actieOpenen('s0002')"); await slaap(30);
    controle('sorteerknop weg met de editor erover, terug na sluiten', k().hidden && (w.eval('actieDicht()'), !k().hidden));
    w.close();
  }

  if (deel('5zAH zoeken op map en lijst met @ (1 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const werkbv = await maak('Werk BV'); const werk = await maak('Werk'); const huis = await maak('Huis');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Klussen' } }, { actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Gras maaien', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Kraan', lijst: 'l2222' } }, { actie: 'nieuw', soort: 'item', id: 'i3333', velden: { naam: 'Los ding' } }, { actie: 'nieuw', soort: 'item', id: 'i4444', velden: { naam: 'Oud', lijst: 'l1111', klaar: '2026-11-01T10:00' } }], '" + huis + "'))");
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'w1111', velden: { naam: 'Offerte' } }], '" + werkbv + "'))"); await rust(2500);
    await kiesMapNaam(w, d, 'Werk'); await rust(1500);
    d.getElementById('tab-doen').click(); await slaap(30);
    const vak = d.getElementById('doenTekst'), tl = d.getElementById('tagLijst');
    const opties = () => tl.hidden ? '' : [...tl.querySelectorAll('.atoptie .nm')].map((x) => x.textContent).join();
    const blokken = () => [...d.querySelectorAll('#doenLijst .blok')].map((b) => b.querySelector('.kopnaam').textContent + ':' + [...b.querySelectorAll('.zoekrij .nm')].map((x) => x.firstChild.textContent).join('+')).join(' | ');
    const typ = async (x) => { vak.focus(); vak.value = x; vak.dispatchEvent(new w.Event('input')); await slaap(30); };
    d.getElementById('doenLinks').click(); await slaap(20);
    controle('menu: ! ↓ @ / # (2 dec; @ = Map en lijst)', [...tl.querySelectorAll('[role="menuitem"]')].map((b) => b.dataset.menu).join() === 'hoog,laag,@,/,#' && tl.querySelector('[data-menu="@"] .nm').textContent === 'Map en lijst');
    tl.querySelector('[data-menu="@"]').click(); await slaap(40);
    controle('@: de mappen en Map? boven de balk; + uit', vak.value === '@' && opties() === 'Huis,Werk,Werk BV,Map?' && d.getElementById('doenPlus').classList.contains('uit'), opties());
    await typ('@we');
    controle('typen filtert de mappen', opties() === 'Werk,Werk BV', opties());
    await typ('@');
    [...tl.querySelectorAll('.atoptie')].find((b) => b.textContent === 'Huis').click(); await slaap(40);
    controle('map gekozen: "@Huis ", de lijsten met Lijst? bovenaan; alles van Huis per lijst, zonder gedane', vak.value === '@Huis ' && opties() === 'Lijst?,Klussen,Tuin' && blokken() === 'Huis · Lijst?:Los ding | Huis · Klussen:Kraan | Huis · Tuin:Gras maaien' && d.getElementById('doenFilters').hidden, opties() + ' / ' + blokken());
    [...tl.querySelectorAll('.atoptie')].find((b) => b.textContent === 'Tuin').click(); await slaap(40);
    controle('lijst gekozen: "@Huis Tuin", toetsenbord dicht, alleen Tuin; de gekozen map blijft Werk', vak.value === '@Huis Tuin' && d.activeElement !== vak && tl.hidden && blokken() === 'Huis · Tuin:Gras maaien' && w.eval('gekozen') === werk, blokken());
    await typ('@Huis ?'); vak.blur(); await slaap(20);
    controle('"@Huis ?": alleen Lijst?', blokken() === 'Huis · Lijst?:Los ding', blokken());
    await typ('@Huis k');
    controle('"@Huis k": lijsten die zo beginnen (keuze en treffers)', opties() === 'Klussen' && blokken() === 'Huis · Klussen:Kraan', opties() + ' / ' + blokken());
    await typ('@Werk BV'); vak.blur(); await slaap(20);
    controle('"@Werk BV": de langste mapnaam wint (niet Werk met lijst bv)', blokken() === 'Map?:Offerte'.replace('Map?', 'Werk BV · Lijst?'), blokken());
    await typ('@Huis Tuin'); vak.blur(); await slaap(20);
    d.querySelector('#doenLijst .zoekrij[data-id="i1111"] .tekstknop').click(); await slaap(40);
    controle('tik: het bewerkscherm van Gras maaien (Huis); gekozen blijft Werk', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Gras maaien' && w.eval('bd.map') === huis && w.eval('gekozen') === werk);
    d.getElementById('actieDicht').click(); await slaap(40);
    d.querySelector('#doenLijst .zoekrij[data-id="i1111"] button.rondje').click(); await slaap(1800);
    controle('rondje: afgevinkt in Huis; weg uit de treffers; het zoeken blijft', !!w.eval("modelVan('" + huis + "').items.get('i1111').klaar") && !d.querySelector('#doenLijst .zoekrij[data-id="i1111"]') && vak.value === '@Huis Tuin');
    const n0 = w.eval("modelVan('" + werk + "').items.size");
    await typ('@Huis'); d.getElementById('doenPlus').click(); await slaap(30);
    controle('+ doet bij @ niets', w.eval("modelVan('" + werk + "').items.size") === n0 && vak.value === '@Huis');
    vak.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' })); await slaap(40);
    controle('Enter bij @ (2 dec): het bovenste resultaat in het bewerkscherm, niets toegevoegd', !d.getElementById('actieScherm').hidden && w.eval("modelVan('" + werk + "').items.size") === n0);
    d.getElementById('actieDicht').click(); await slaap(40);
    /* Een map die nog niet op dit apparaat staat: eerst Laden…, dan opgehaald. */
    w.eval("kopieen.delete('" + huis + "'); modellen.delete('" + huis + "')");
    await typ('x'); await typ('@Huis Klussen'); vak.blur();
    await rust(4000); await slaap(100);
    controle('map nog niet hier: opgehaald en getoond', !!w.eval("kopieVan('" + huis + "')") && blokken() === 'Huis · Klussen:Kraan', blokken());
    await typ('');
    controle('vak leeg: gewoon Lijsten, filters terug', !d.getElementById('doenFilters').hidden && !d.querySelector('#doenLijst .zoekrij'));
    w.close();
  }

  if (deel('5zAI zoekmenu in Mappen en het map- en lijstscherm (1 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const werk = await maak('Werk'); const huis = await maak('Huis');
    w.eval("handelen([{ actie: 'zet', soort: 'map', id: '" + huis + "', veld: 'notitie', oud: '', nieuw: 'Ons huis #thuis' }])");
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Klussen' } }, { actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Gras', lijst: 'l1111', prio: 'hoog', notitie: '#buiten' } }, { actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Kraan', lijst: 'l2222' } }, { actie: 'nieuw', soort: 'item', id: 'i3333', velden: { naam: 'Los', prio: 'hoog' } }, { actie: 'nieuw', soort: 'item', id: 'i5555', velden: { naam: 'Bel' } }, { actie: 'nieuw', soort: 'item', id: 'i4444', velden: { naam: 'Hek', lijst: 'l1111', notitie: '#buiten' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-mappen').click(); await slaap(30);
    const knop = d.getElementById('mapLinks'), vak = d.getElementById('mapTekst'), tl = d.getElementById('tagLijst');
    const menu = () => [...tl.querySelectorAll('[role="menuitem"]')].map((b) => b.dataset.menu).join();
    knop.click(); await slaap(20);
    controle('Mappen: het vergrootglas geeft een menu met alleen #', !tl.hidden && menu() === '#' && knop.getAttribute('aria-expanded') === 'true', menu());
    tl.querySelector('[data-menu="#"]').click(); await slaap(30);
    controle('Mappen, #: de tags uit de notities van de mappen', vak.value === '#' && [...tl.querySelectorAll('.tagoptie .nm')].map((x) => x.textContent).join() === 'thuis');
    vak.value = '#thu'; vak.dispatchEvent(new w.Event('input')); await slaap(30);
    const mappen = () => [...d.querySelectorAll('#mapLijst .maprij .nm')].map((x) => x.firstChild.textContent).join();
    controle('Mappen, #thu: alleen de map met die tag', mappen() === 'Huis', mappen());
    vak.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' })); await slaap(30);
    controle('Mappen, Enter bij #: geen nieuwe map en geen foutmelding', w.eval('mapLijst().length') === 2 && !d.querySelector('#meldingen .melding.fout'));
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await slaap(30);
    d.querySelector('#mapLijst .maprij[data-id="' + huis + '"] .nm').click(); await slaap(40);
    knop.click(); await slaap(20);
    controle('mapscherm: menu met !, ↓ en # (2 dec)', menu() === 'hoog,laag,#', menu());
    tl.querySelector('[data-menu="#"]').click(); await slaap(20);
    vak.value = '#buiten'; vak.dispatchEvent(new w.Event('input')); await slaap(30);
    const treffers = () => [...d.querySelectorAll('#mapTreffers .zoekrij .nm')].map((x) => x.firstChild.textContent).join();
    controle('mapscherm, #buiten: de acties met die tag', treffers() === 'Gras,Hek', treffers());
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await slaap(30);
    knop.click(); await slaap(20); tl.querySelector('[data-menu="hoog"]').click(); await slaap(40);
    const lijsten = () => [...d.querySelectorAll('#mapScherm .maprij .nm')].map((x) => x.textContent + ':' + (x.parentNode.querySelector('.lijsttal') || {}).textContent).join();
    d.querySelector('#mapLos .kopbalk').click(); await slaap(20);
    const los = () => [...d.querySelectorAll('#mapLos .zoekrij .nm')].map((x) => x.firstChild.textContent).join();
    controle('mapscherm, belangrijk: Lijst? alleen belangrijk, alleen lijsten met iets belangrijks (met dat aantal); ! op de knop', los() === 'Los' && lijsten() === 'Tuin:1' && knop.classList.contains('prio-hoog'), los() + ' / ' + lijsten());
    controle('belangrijk: één keuze, ook op Lijsten', w.eval('zoekPrio') === 'hoog' && d.getElementById('doenLinks').classList.contains('prio-hoog'));
    d.querySelector('#mapScherm .maprij[data-id="l1111"]').click(); await slaap(40);
    const items = () => [...d.querySelectorAll('#mapScherm .mapinhoud .zoekrij .nm')].map((x) => x.firstChild.textContent).join();
    controle('lijstscherm, belangrijk: alleen Gras', items() === 'Gras' && knop.classList.contains('prio-hoog'), items());
    knop.click(); await slaap(40);
    controle('tik op !: uit, Gras en Hek; het vergrootglas terug', items() === 'Gras,Hek' && !knop.classList.contains('prio-hoog') && !w.eval('zoekPrio'), items());
    knop.click(); await slaap(20); tl.querySelector('[data-menu="#"]').click(); await slaap(20);
    vak.value = '#buiten'; vak.dispatchEvent(new w.Event('input')); await slaap(30);
    controle('lijstscherm, #buiten: de acties van deze lijst met die tag', items() === 'Gras,Hek', items());
    w.close();
  }

  if (deel('5z1d botsingsmelding: leesbare waarden')) {
    const odB = onedrive('actie;Schilder bellen\n');
    const wB = await start(odB); await rust(800);
    const j = new Date().getFullYear();
    /* Een dag die nooit gisteren, vandaag of morgen is (anders heet hij zo). */
    const ver = new Date(); ver.setDate(ver.getDate() + 40);
    const verT = ver.getFullYear() + '-' + String(ver.getMonth() + 1).padStart(2, '0') + '-' + String(ver.getDate()).padStart(2, '0');
    const t = wB.eval(`[waardeTekst('notitie', ''), waardeTekst('notitie', 'Halfvol\\nbio'), waardeTekst('datum', '${verT}'), waardeTekst('datum', '${j + 1}-K1'),
      waardeTekst('link', 'https://www.voorbeeld.nl/melk'), waardeTekst('link', 'https://www.google.com/search?q=lamp+e27'), waardeTekst('herhaal', 'maand')].join('|')`);
    const dag = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'][ver.getDay()] + ' ' + ver.getDate() + ' ' + ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'][ver.getMonth()] + (ver.getFullYear() !== j ? " '" + String(ver.getFullYear()).slice(2) : ''); // ander jaar: "'27" (1 dec)
    controle('botsing: waarden zoals in de app (leeg, notitie op één regel, datum, kwartaal 1 met jaar, domein, zoekwoorden, elke maand)', t === 'leeg|"Halfvol bio"|' + dag + '|kwartaal 1 ' + (j + 1) + '|voorbeeld.nl|"lamp e27"|elke maand', t);
    wB.eval("meldResultaten([{ status: 'botsing', h: { actie: 'zet', soort: 'item', id: acties[0].id, veld: 'notitie', oud: '', nieuw: 'nieuw' }, vorige: 'eerst' }])");
    controle('botsing: de melding toont "de andere was: …"', /de andere was: "eerst"\./.test(wB.document.getElementById('m-botsing').textContent), wB.document.getElementById('m-botsing').textContent);
    wB.close();
  }

  /* 5z1e. Logboek: aantal regels (per telefoon) 25 (standaard), 50, 100; kop "Regels" met alleen het getal (review punt 8). */
  if (deel('5z1e logboek: aantal regels')) {
    const odG = onedrive('actie;Schilder bellen\n');
    const regels = Array.from({ length: 40 }, (_, i) => '2026-11-2' + (i % 7) + ' 10:' + String(i).padStart(2, '0') + ' · regel ' + i);
    const wG = await start(odG, { logboek: regels, logboekRegels: 50 }); await rust(800); const dG = wG.document;
    dG.getElementById('tab-instellingen').click(); await slaap(30);
    const veld = () => dG.getElementById('logboekRegels').textContent;
    dG.getElementById('logboekRegels').click(); await slaap(20);
    const opties = [...dG.querySelectorAll('#keuze .optie')].map((b) => b.textContent + (b.classList.contains('actief') ? '*' : '')).join();
    controle('logboek: keuzeveld "50 regels" (bewaard); paneel 25, 50, 100 regels', veld() === '50 regels' && opties === '25 regels,50 regels*,100 regels', veld() + ' | ' + opties);
    dG.querySelector('#keuze .optie').click(); await slaap(30);
    const k = dG.getElementById('keuze');
    controle('logboek: minder dan er nu zijn: eerst vragen', !!k && /15 oudste regels uit het logboek verwijderen\?/.test(k.textContent), k && k.textContent);
    [...k.querySelectorAll('.knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(50);
    const over = (await wG.eval("kvGet('logboek')")) || [];
    controle('logboek: de oudste weg, 25 over; keuze bewaard per telefoon', over.length === 25 && over[0].endsWith('regel 15') && veld() === '25 regels' && (await wG.eval("kvGet('logboekRegels')")) === 25, over.length + ' ' + veld());
    wG.eval('logboekOpenen()'); await slaap(50);
    const kop = dG.querySelector('#backupScherm .kopbalk');
    { const waar = [...dG.querySelectorAll('#scherm-instellingen .pertel')].map((x) => (x.closest('.kopbalk') ? 'kop:' + x.closest('.kopbalk').querySelector('h2').textContent : 'regel:' + x.closest('.label').textContent.trim())).join();
      controle('per telefoon: telefoontje bij Lijsten, Lokale backup en beide Logboek-regels (met tekst voor de schermlezer)', waar === 'kop:Lijsten,regel:Logboek,kop:Lokale backup,regel:Logboek' && [...dG.querySelectorAll('.pertel')].every((x) => x.getAttribute('aria-label') === 'geldt alleen op dit apparaat'), waar); }
    controle('logboek: kop "Regels" met alleen het getal', kop.querySelector('h3').textContent === 'Regels' && kop.querySelector('.tal').textContent === '25', kop.textContent);
    wG.close();
  }

  /* 5z1f. Escape (laptop): sluit een paneel of editor zoals het kruisje; met wijzigingen eerst de vraag (review punt 9). */
  if (deel('5z1f escape sluit paneel en editor')) {
    const odE = onedrive('actie;Schilder bellen;notitie=Halfvol\n');
    const wE = await start(odE); await rust(800); const dE = wE.document;
    const esc = async () => { dE.dispatchEvent(new wE.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await slaap(80); };
    wE.eval("{ const a = acties.find((x) => x.naam === 'Schilder bellen'); notitiePaneel(a, actieVol(a)); }"); await slaap(20);
    await esc();
    controle('Escape sluit een paneel', !dE.getElementById('keuze'));
    const id = wE.eval("acties.find((a) => a.naam === 'Schilder bellen').id");
    wE.eval("actieOpenen('" + id + "')"); await slaap(30);
    await esc();
    controle('Escape sluit de editor zonder wijzigingen', dE.getElementById('actieScherm').hidden);
    wE.eval("actieOpenen('" + id + "')"); await slaap(30);
    const nm = dE.getElementById('actieNaam'); nm.value = 'Schilder mailen'; nm.dispatchEvent(new wE.Event('input'));
    await esc();
    controle('Escape met wijzigingen: eerst de vraag', !dE.getElementById('actieScherm').hidden && !!dE.getElementById('keuze') && /Wijzigingen opslaan\?/.test(dE.getElementById('keuze').getAttribute('aria-label')));
    wE.close();
  }

  /* 5z2. M1: klok verdacht volgens de servertijd → wel schrijven, geen dagbackup (die ruimt op met de datum van de telefoon). */
  if (deel('5z2 M1: klok verdacht volgens de servertijd → wel schrijven, geen dagbackup (die rui')) {
    const odK = onedrive('actie;Schilder bellen\n');
    odK.serverNu = new Date(Date.now() - 90 * 864e5).toISOString();
    odK.zet('doen.json', odK.bestanden['doen.json'].tekst);
    odK.zet('doen_backup_20200101.json', '{}');
    const wK = await start(odK);
    await rust(800);
    wK.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa01', velden: { naam: 'Kaas' } }])");
    await rust(2500);
    const backups = Object.keys(odK.bestanden).filter((n) => /^doen_backup_/.test(n));
    controle('klok verdacht (servertijd): wijziging opgeslagen, geen dagbackup en niets opgeruimd (M1)', /Kaas/.test(R(odK.bestanden['doen.json'].tekst)) && backups.join() === 'doen_backup_20200101.json'
      && [...wK.document.querySelectorAll('#meldingen .melding')].some((m) => /datum van dit apparaat/.test(m.textContent)), backups.join());
  }

  /* 5z3. M3: twee vensters (PWA en browsertab) op dezelfde opslag: het venster dat in beeld komt, leest de wachtrij opnieuw. */
  if (deel('5z3 M3: twee vensters (PWA en browsertab) op dezelfde opslag: het venster dat in bee')) {
    const odV = onedrive('actie;Schilder bellen\n');
    const echt = odV.fetch; let offline = false;
    odV.fetch = async (u, i) => { if (offline) throw new TypeError('Failed to fetch'); return echt(u, i); };
    const idbV = new (require('fake-indexeddb').IDBFactory)();
    const voeg = async (w, n) => { const i = w.document.getElementById('doenTekst'); i.value = n; i.dispatchEvent(new w.Event('input')); w.document.defaultView.eval('actieToevoegen()'); await slaap(300); };
    const A = await start(odV, null, idbV); await slaap(600);
    offline = true;
    await voeg(A, 'Appels');
    const Bv = await start(odV, null, idbV); await slaap(600);
    await voeg(A, 'Peren');
    Bv.document.dispatchEvent(new Bv.Event('visibilitychange')); await slaap(300);
    await voeg(Bv, 'Kaas');
    await slaap(500);
    A.close(); Bv.close();
    offline = false;
    const Cv = await start(odV, null, idbV); await rust(2500);
    const namen = R(odV.bestanden['doen.json'].tekst).split('\n').filter((x) => x.startsWith('actie')).map((x) => x.split(';')[1]).sort().join();
    controle('twee vensters: niets kwijt als het andere venster in beeld komt (M3)', namen === 'Appels,Kaas,Peren,Schilder bellen', namen);
    Cv.close();
  }

  /* 5z4. M6: geen toegang meer tot de map is iets anders dan een verdwenen bestand. */
  if (deel('5z4 M6: geen toegang tot de app-map is iets anders dan een verdwenen bestand.')) {
    const odT = onedrive('actie;Schilder bellen\n');
    const wT = await start(odT); await rust(800);
    odT.geenToegang = true;
    wT.eval('planSync(0)'); await rust(800);
    const dT = wT.document;
    const mT = dT.getElementById('m-toegang');
    controle('geen toegang: eigen melding met Opnieuw aanmelden, geen Leeg beginnen; lijst blijft (M6)', !!mT && /Geen toegang tot de OneDrive-map Apps\/doen/.test(mT.textContent) && /Opnieuw aanmelden/.test(mT.textContent) && !dT.getElementById('m-weg') && wT.eval("acties.some((a) => a.naam === 'Schilder bellen')"), mT ? mT.textContent : 'geen melding');
    wT.close();
  }

  if (deel('5z8 L4: ?error= alleen bij een eigen aanmeldpoging met de juiste state.')) {
    const odE2 = onedrive('');
    const wE2 = await start(odE2, { pkce: { verifier: 'v', state: 'echt1', t: Date.now() } }, null, 'https://mv-systems-apps.github.io/doen/doen.html?error=Bel+0612345678&state=nep');
    await slaap(300);
    controle('aanmeldfout zonder juiste state: stil genegeerd (L4)', !wE2.document.getElementById('m-aanmelden'));
    wE2.close();
    const wE3 = await start(odE2, { pkce: { verifier: 'v', state: 'echt1', t: Date.now() } }, null, 'https://mv-systems-apps.github.io/doen/doen.html?error=server_error&state=echt1');
    await slaap(300);
    const mE3 = wE3.document.getElementById('m-aanmelden');
    controle('aanmeldfout van de eigen poging: melding met de foutcode', !!mE3 && /server_error/.test(mE3.textContent));
    wE3.close();
  }

  /* 5z9. L5: Leeg beginnen wist ook de wachtrij en toont meteen de lege lijst. */
  if (deel('5z9 L5: Leeg beginnen wist ook de wachtrij en toont meteen de lege lijst.')) {
    const odL5 = onedrive('actie;Melk\n');
    const wL5 = await start(odL5); await rust(800); const dL5 = wL5.document;
    delete odL5.bestanden['doen.json'];
    wL5.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa01', velden: { naam: 'Kaas' } }])");
    await rust(2500);
    [...dL5.getElementById('m-weg').querySelectorAll('button')].find((b) => b.textContent === 'Leeg beginnen').click(); await slaap(20);
    const vL5 = dL5.getElementById('keuze');
    controle('leeg beginnen: de vraag noemt de wachtende wijziging (L5)', !!vL5 && /maar 1 wijziging in Map\? die nog niet is opgeslagen, verdwijnt ook/.test(vL5.textContent), vL5 && vL5.textContent);
    [...vL5.querySelectorAll('.knop')].find((b) => b.textContent === 'Leeg beginnen').click(); await slaap(100);
    controle('leeg beginnen: meteen een lege lijst, wachtrij leeg', wL5.eval('acties.length') === 0 && wL5.eval('wachtrij.length') === 0);
    await rust(2500);
    controle('leeg beginnen: nieuw leeg bestand, zonder Kaas', !!odL5.bestanden['doen.json'] && !/Kaas|Melk/.test(R(odL5.bestanden['doen.json'].tekst)), odL5.bestanden['doen.json'] ? R(odL5.bestanden['doen.json'].tekst) : 'geen bestand');
    wL5.close();
  }

  /* 5z10. L8: een ronde zonder verandering rekent niets uit. */
  if (deel('5z10 L8: een ronde zonder verandering rekent niets uit.')) {
    const odR = onedrive('actie;Schilder bellen\n');
    const wR = await start(odR); await rust(800);
    wR.eval('planSync(0)'); await slaap(400);
    wR.eval('window.__rondes = 0; const echteSync = synchroniseer; synchroniseer = function () { window.__rondes++; return echteSync.apply(this, arguments); };');
    wR.eval('planSync(0)'); await slaap(400);
    const na1 = wR.eval('window.__rondes');
    const j = JSON.parse(odR.bestanden['doen.json'].tekst); j.items.brd01 = { naam: 'Brood' }; odR.zet('doen.json', JSON.stringify(j));
    wR.eval('planSync(0)'); await slaap(400);
    const na2 = wR.eval('window.__rondes');
    controle('ronde zonder verandering: overgeslagen; bij een gewijzigd bestand wel (L8)', na1 === 0 && na2 === 1 && wR.eval("acties.some((a) => a.naam === 'Brood')"), na1 + ' ' + na2);
    wR.close();
  }

  /* 5z11. Archief: afvinken komt in Archief; een regel weggooien vraagt eerst. */
  if (deel('5z11 Archief: afvinken komt in Archief; een regel weggooien vraagt eerst')) {
    const odH = onedrive('actie;Afval;datum=2026-11-28;herhaal=week\nactie;Bellen;notitie=Na tienen\n');
    const wH2 = await start(odH); await rust(800); const dH2 = wH2.document;
    dH2.getElementById('tab-doen').click(); await slaap(30);
    wH2.eval("doen.filter = 'alles'; tekenDoen()");
    const rondje = (n) => [...dH2.querySelectorAll('#doenLijst .actierij')].find((r) => r.textContent.includes(n)).querySelector('.rondje');
    rondje('Afval').click(); rondje('Bellen').click(); await slaap(1700); await rust(2600);
    const tA = R(odH.bestanden['doen.json'].tekst);
    controle('afvinken: nog niet in Archief (1 dec), wel in Gedaan', !/^archief;/m.test(tA) && /Gedaan\s*2/.test(dH2.getElementById('gedaan').textContent), tA);
    controle('Gedaan: archiefknop (geen prullenbak) met aria Gedaan naar Archief', dH2.getElementById('gedaanNaarArchief').getAttribute('aria-label') === 'Gedaan naar Archief' && !dH2.querySelector('#gedaanNaarArchief .prul'));
    dH2.getElementById('gedaanNaarArchief').click(); await slaap(30); await rust(2600);
    const tH = R(odH.bestanden['doen.json'].tekst);
    controle('historie: archiefknop zet gedaan (ook herhalend) in Archief, met datum, herhaal en notitie; acties weg', (tH.match(/^archief;(Afval|Bellen);tijd=\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/gm) || []).length === 2
      && /^archief;Afval;.*herhaal=week/m.test(tH) && /^archief;Bellen;.*notitie=Na tienen/m.test(tH) && !/^actie;Bellen/m.test(tH) && !dH2.getElementById('gedaan')
      && [...dH2.querySelectorAll('.melding')].some((m) => /2 acties naar Archief/.test(m.textContent)), tH);
    const kop = [...dH2.querySelectorAll('#doenLijst .naaraankopen')].find((k) => /Archief/.test(k.textContent));
    controle('historie: kop onderaan Doen met het aantal', !!kop && /2/.test(kop.textContent));
    kop.querySelector('button').click(); await slaap(50);
    const hs = dH2.getElementById('archiefScherm');
    controle('historie: zonder tijdstip', !dH2.querySelector('#archiefScherm .logrij .tijd'));
    controle('historie: scherm met de regels, zoekbalk onderaan, Doen-balk weg', !hs.hidden && hs.querySelectorAll('.logrij').length === 2 && !dH2.getElementById('balk-log').hidden && dH2.getElementById('balk-doen').hidden);
    [...hs.querySelectorAll('.logrij')].find((r) => /Bellen/.test(r.textContent)).click(); await slaap(20);
    const vH = dH2.getElementById('keuze');
    controle('historie: tik op een regel: velden Actie, Datum, Tijd (geen winkel); onderin prullenbak, Opnieuw (icoon), Opslaan (28 nov)', !!vH && vH.querySelector('#lzNaam').value === 'Bellen' && vH.querySelector('#lzDatum').value === wH2.eval('datumTekst(new Date())') && /^\d\d:\d\d$/.test(vH.querySelector('#lzTijd').value) && !vH.querySelector('#lzWinkel')
      && vH.querySelector('.bewerkknoppen').firstElementChild.classList.contains('prul') && vH.querySelector('.opnknop').getAttribute('aria-label') === 'Opnieuw' && vH.querySelector('#lzOpslaan').textContent === 'Opslaan', vH && vH.innerHTML.slice(0, 200));
    vH.querySelector('.bewerkknoppen .opnknop').click(); await slaap(30);
    const bellen = () => wH2.eval("acties.find((a) => a.naam === 'Bellen')");
    controle('historie: Opnieuw na archiveren: nieuwe actie met de notitie, zonder datum; de regel blijft; melding met Ongedaan maken', !!bellen() && bellen().open && bellen().datum === '' && wH2.eval("hm().items.get(acties.find((a) => a.naam === 'Bellen').id).notitie") === 'Na tienen'
      && hs.querySelectorAll('.logrij').length === 2 && [...dH2.querySelectorAll('.melding')].some((m) => /Bellen staat weer open/.test(m.textContent) && /Ongedaan maken/.test(m.textContent)));
    [...[...dH2.querySelectorAll('.melding')].find((m) => /staat weer open/.test(m.textContent)).querySelectorAll('button')].find((b) => /Ongedaan maken/.test(b.textContent)).click(); await slaap(30);
    controle('historie: Ongedaan maken: nieuwe actie weer weg', !bellen());
    wH2.eval("logOpnieuw('archief', Array.from(model.archief.values()).find((x) => x.naam === 'Afval').id)"); await slaap(20);
    controle('historie: Opnieuw bij een (herhalende) actie die al open staat: alleen zeggen', /Afval staat al open/.test((dH2.getElementById('m-opnieuw') || {}).textContent || ''));
    [...hs.querySelectorAll('.logrij')].find((r) => /Bellen/.test(r.textContent)).click(); await slaap(20);
    dH2.querySelector('#keuze .bewerkknoppen .prul').click(); await rust(2600);
    controle('historie: prullenbak: regel weg bij allebei, met Ongedaan maken', !/^archief;Bellen/m.test(R(odH.bestanden['doen.json'].tekst)) && /^archief;Afval/m.test(R(odH.bestanden['doen.json'].tekst)) && hs.querySelectorAll('.logrij').length === 1 && [...dH2.querySelectorAll('.melding')].some((m) => /Bellen verwijderd/.test(m.textContent)));
    hs.querySelector('.terug').click(); await slaap(30);
    controle('historie: terug naar Doen, balken goed', hs.hidden && !dH2.getElementById('balk-doen').hidden && dH2.getElementById('balk-log').hidden);
    wH2.close();
  }

  /* 5z12. L12: afmelden wist alles van deze telefoon. */
  if (deel('5z12 L12: afmelden wist alles van deze telefoon.')) {
    const odU = onedrive('actie;Melk\n');
    const wU = await start(odU, { doenStandaard: 'later', logboek: ['2026-11-23 10:00 · test'] });
    await rust(800);
    wU.eval('sync.bezig = true; afmelden()'); await slaap(50);
    controle('afmelden tijdens een sync: eerst even geduld, niets gewist (L2 ronde 4)', /Even geduld/.test((wU.document.getElementById('m-afmelden') || {}).textContent || '') && !!(await wU.eval("kvLees('auth')")));
    wU.eval('sync.bezig = false; afmelden()'); await slaap(300);
    const over = await wU.eval("(async () => { const uit = []; for (const k of ALLE_SLEUTELS) if (await kvLees(k) !== null) uit.push(k); return uit.join(); })()");
    controle('afmelden: alle sleutels weg, ook de keuzes en het logboek (L12)', over === '' && wU.eval('doen.standaard') === 'alles', over);
    wU.close();
  }

  /* 5z13. H1 ronde 4: terugzetten met een verdachte klok weigert; backups blijven. */
  if (deel('5z13 H1 ronde 4: terugzetten met een verdachte klok weigert; backups blijven.')) {
    const odZ = onedrive('actie;Schilder bellen\n');
    odZ.zet('doen_backup_20261101.json', odZ.bestanden['doen.json'].tekst);
    /* De klok van de telefoon loopt ruim een jaar voor: de server geeft steeds een tijd van 400 dagen eerder. */
    odZ.serverNu = new Date(Date.now() - 400 * 864e5).toISOString();
    odZ.zet('doen.json', odZ.bestanden['doen.json'].tekst);
    const wZ = await start(odZ); await rust(2500);
    const ok = await wZ.eval("terugzetten(" + JSON.stringify(odZ.bestanden['doen_backup_20261101.json'].tekst) + ", true)");
    const mZ = wZ.document.getElementById('m-terug');
    controle('terugzetten met verdachte klok: geweigerd, backups blijven (H1 ronde 4)', ok === false && !!mZ && /datum van dit apparaat/.test(mZ.textContent) && !!odZ.bestanden['doen_backup_20261101.json'] && !odZ.bestanden['doen_voor_terugzetten.json'], mZ ? mZ.textContent : '');
    wZ.close();
  }

  /* 5z14. M1 ronde 4: de actie-editor draait een wijziging van de ander niet terug. */
  if (deel('5z14 M1 ronde 4: actie-editor draait een wijziging van de ander niet terug')) {
    const d = (n) => datumTekstT(n);
    const odP = onedrive('actie;Filter;datum=' + d(-1) + ';herhaal=week\n');
    const wP = await start(odP); await rust(800); const dP = wP.document;
    const aid = wP.eval("acties.find((a) => a.naam === 'Filter').id");
    dP.getElementById('tab-doen').click(); await slaap(50);
    wP.eval("actieOpenen('" + aid + "')");
    const nt = dP.getElementById('actieNotitie');
    { const e = new wP.KeyboardEvent('keydown', { key: 'Enter', cancelable: true, bubbles: true }); nt.dispatchEvent(e);
      controle('actie-editor: Enter in Notitie = nieuwe regel, scherm blijft', !e.defaultPrevented && !dP.getElementById('actieScherm').hidden && nt.getAttribute('enterkeyhint') === 'enter'); }
    nt.value = 'grote maat'; nt.dispatchEvent(new wP.Event('input'));
    const j = JSON.parse(odP.bestanden['doen.json'].tekst); j.items[aid].datum = d(6); j.items[aid].klaar = d(0) + 'T09:00'; odP.zet('doen.json', JSON.stringify(j));
    wP.eval('planSync(0)'); await slaap(1200);
    dP.getElementById('actieOpslaan').click(); await rust(2500);
    const regel = R(odP.bestanden['doen.json'].tekst).split('\n').find((x) => x.startsWith('actie;Filter'));
    controle('actie-editor: alleen mijn notitie, de nieuwe datum van de ander blijft (M1 ronde 4)', regel.includes('datum=' + d(6)) && regel.includes('notitie=grote maat'), regel);
    wP.close();
  }

  /* 5z15. M2 ronde 4: bestand opnieuw aangemaakt met een nieuwe id → gewoon verder, geen "weg". */
  if (deel('5z15 M2 ronde 4: bestand opnieuw aangemaakt met een nieuwe id → gewoon verder, geen "')) {
    const odI = onedrive('actie;Schilder bellen\n');
    const wI = await start(odI); await rust(800);
    const tekstI = odI.bestanden['doen.json'].tekst;
    odI.nieuweIds = true; delete odI.bestanden['doen.json']; odI.zet('doen.json', (() => { const j = JSON.parse(tekstI); j.items.brd01 = { naam: 'Brood' }; return JSON.stringify(j); })());
    wI.eval('planSync(0)'); await slaap(1000);
    controle('nieuwe id: geen melding "weg", nieuwe inhoud binnen (M2 ronde 4)', !wI.document.getElementById('m-weg') && wI.eval("acties.some((a) => a.naam === 'Brood')") && wI.eval('kopie.fileId') === odI.bestanden['doen.json'].id, [!wI.document.getElementById('m-weg'), wI.eval("acties.some((a) => a.naam === 'Brood')"), wI.eval('kopie.fileId'), odI.bestanden['doen.json'].id].join());
    const mO = wI.document.getElementById('m-opnieuw');
    controle('nieuwe id: wel een melding "opnieuw aangemaakt" met Backups (M2 data)', !!mO && /opnieuw aangemaakt/.test(mO.textContent) && /Backups/.test(mO.textContent));
    wI.close();
  }

  /* 5z16. M3 ronde 4: na lang niet gebruiken één keer peilen; daarna gewoon (geen melding). */
  if (deel('5z16 M3 ronde 4: na lang niet gebruiken één keer peilen; daarna gewoon (geen melding,')) {
    const odV2 = onedrive('actie;Melk;klaar=' + datumTekstT(-40) + 'T10:00\n');
    odV2.serverNu = new Date(Date.now() - 40 * 864e5).toISOString();
    odV2.zet('doen.json', odV2.bestanden['doen.json'].tekst);
    odV2.serverNu = undefined;
    const wV2 = await start(odV2); await rust(2500);
    controle('lang niet gebruikt: na één peiling geen klokmelding (M3 ronde 4)', !wV2.document.getElementById('m-klok'), R(odV2.bestanden['doen.json'].tekst));
    wV2.close();
  }

  if (deel('5z18 M5 ronde 4: herhalen uitzetten bij een eerder gedane actie → blijft open.')) {
    const odH5 = onedrive('actie;Filter;datum=' + datumTekstT(7) + ';herhaal=week;klaar=' + datumTekstT(-1) + 'T09:00\n');
    const wH5 = await start(odH5); await rust(800);
    const aid = wH5.eval("acties[0].id");
    wH5.document.getElementById('tab-doen').click(); await slaap(30);
    wH5.eval("actieOpenen('" + aid + "')");
    wH5.document.getElementById('herhaalAan').click(); // Herhalen uit (1 dec: de schakelaar, geen knop Nee meer)
    wH5.document.getElementById('actieOpslaan').click(); await slaap(100);
    controle('herhalen uit bij een eerder gedane actie: blijft open (M5 ronde 4)', wH5.eval("acties[0].open") === true && !wH5.eval("acties[0].herhaal"));
    wH5.close();
  }

  /* 5z19. L3 ronde 4: venster op de achtergrond overschrijft de wachtrij van het andere niet. */
  if (deel('5z19 L3 ronde 4: venster op de achtergrond overschrijft de wachtrij van het andere ni')) {
    const odL3 = onedrive('actie;Schilder bellen\n');
    const idbL3 = new (require('fake-indexeddb').IDBFactory)();
    const voeg = (w, n) => { const i = w.document.getElementById('doenTekst'); i.value = n; i.dispatchEvent(new w.Event('input')); w.document.defaultView.eval('actieToevoegen()'); };
    const A = await start(odL3, null, idbL3); const Bw = await start(odL3, null, idbL3); await slaap(1500);
    voeg(A, 'Appels'); await slaap(100);
    Bw.document.dispatchEvent(new Bw.Event('visibilitychange')); await slaap(100);
    voeg(Bw, 'Kaas'); await slaap(1450);
    Bw.close(); A.close();
    const C = await start(odL3, null, idbL3); await rust(2500);
    const namen = R(odL3.bestanden['doen.json'].tekst).split('\n').filter((x) => x.startsWith('actie')).map((x) => x.split(';')[1]).sort().join();
    controle('twee vensters: de ronde van het achtergrondvenster laat de wachtrij van het andere staan (L3 ronde 4)', namen === 'Appels,Kaas,Schilder bellen', namen);
    C.close();
  }

  /* 5z20. Eerste start (stap 4): geen deellink; aanmelden is genoeg. */
  if (deel('5z20 eerste start: niet aangemeld, Aanmelden in Doen; daarna de app-map vanzelf, wachtrij gaat mee')) {
    const odK1 = onedrive('actie;Koffie\n');
    const wK1 = await start(odK1); await rust(800); const dK1 = wK1.document;
    await wK1.eval("kvDel('auth')"); await wK1.eval("kvDel('map')"); await wK1.eval('toonStatus()'); await slaap(30);
    controle('niet aangemeld: Doen toont "Niet aangemeld" met de knop, geen filters; geen deellinkvak in Instellingen', /Niet aangemeld/.test(dK1.getElementById('doenLijst').textContent) && !!dK1.getElementById('btnAanmeldenDoen') && dK1.getElementById('doenFilters').hidden && !dK1.getElementById('deellink'));
    wK1.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'brd01', velden: { naam: 'Brood' } }])"); await slaap(100);
    await wK1.eval("kvSet('auth', { access: 'a', accessTot: Date.now() + 3600e3, refresh: 'r', aangemeldOp: Date.now() })");
    await wK1.eval('toonStatus()'); wK1.eval('planSync(0)'); await rust(2500);
    controle('na aanmelden: de app-map vanzelf (geen koppelen), wat je al deed staat in het bestand', (await wK1.eval("kvGet('map')")).naam === 'Apps/doen' && /^actie;Brood$/m.test(R(odK1.bestanden['doen.json'].tekst)) && dK1.getElementById('appMapNaam').textContent === 'Apps/doen', R(odK1.bestanden['doen.json'].tekst));
    controle('de naam van de map uit OneDrive', (await wK1.eval('appMapNaamLezen().then(() => kvGet("map"))')).naam === 'Apps/doen');
    wK1.close();
  }

  if (deel('5z20b toch afmelden')) {
    const odT = onedrive('actie;Koffie\n');
    const echtT = odT.fetch; let offline = false;
    odT.fetch = async (url, init) => { if (offline) throw new TypeError('Failed to fetch'); return echtT(url, init); };
    const wT = await start(odT); await rust(800); const dT = wT.document;
    offline = true;
    wT.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa01', velden: { naam: 'Kaas' } }])"); await slaap(100);
    wT.eval('sync.bezig = false');
    await wT.eval('afmelden()'); await slaap(30);
    const mA = dT.getElementById('m-afmelden');
    controle('afmelden met een wachtende wijziging: eerst de vraag, nog aangemeld', !!mA && /1 wijziging staat nog niet in OneDrive en gaat verloren/.test(mA.textContent) && !!(await wT.eval("kvGet('auth')")), mA && mA.textContent);
    [...mA.querySelectorAll('button')].find((b) => b.textContent === 'Toch afmelden').click(); await slaap(300);
    const over = await wT.eval("(async () => { const uit = []; for (const k of ALLE_SLEUTELS) if (await kvLees(k) !== null) uit.push(k); return uit.join(); })()");
    controle('Toch afmelden: alles van deze telefoon weg, ook de wachtrij', over === '' && wT.eval('wachtrij.length') === 0, over);
    wT.close();
  }

  if (deel('5z21 M3 data: beschadigd bestand met een wachtende wijziging → Backups-knop, terugzet')) {
    const odB3 = onedrive('actie;Koffie\n');
    odB3.zet('doen_backup_20261122.json', J('actie;Koffie\nactie;Thee\n'));
    const wB3 = await start(odB3); await slaap(1500);
    odB3.zet('doen.json', '{"versie": "kapot');
    wB3.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'brd01', velden: { naam: 'Brood' } }])"); await rust(2500);
    const mB = wB3.document.getElementById('m-bestand');
    controle('beschadigd bestand: melding met Backups (M3 data)', !!mB && /Backups/.test(mB.textContent));
    const ok = await wB3.eval('terugzetten(' + JSON.stringify(odB3.bestanden['doen_backup_20261122.json'].tekst) + ', true)');
    await rust(2500);
    const tB3 = R(odB3.bestanden['doen.json'].tekst);
    controle('beschadigd bestand: terugzetten lukt ondanks wachtende wijziging, die komt erbij', ok === true && /^actie;Thee$/m.test(tB3) && /^actie;Brood$/m.test(tB3) && wB3.eval('wachtrij.length') === 0, tB3);
    wB3.close();
  }

  /* 5z22. L3 data: naar de achtergrond met iets in de wachtrij → meteen versturen. */
  if (deel('5z22 L3 data: naar de achtergrond met iets in de wachtrij → meteen versturen.')) {
    const odA3 = onedrive('');
    const wA3 = await start(odA3); await rust(800);
    wA3.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa01', velden: { naam: 'Kaas' } }])");
    Object.defineProperty(wA3.document, 'hidden', { configurable: true, get: () => true }); wA3.document.dispatchEvent(new wA3.Event('visibilitychange'));
    await slaap(400);
    controle('naar de achtergrond: wachtrij meteen verstuurd (L3 data)', /^actie;Kaas$/m.test(R(odA3.bestanden['doen.json'].tekst)));
    wA3.close();
  }

  /* 5z23. H3 performance: na een eigen tik zonder iets van buiten niet opnieuw inlezen en tekenen. */
  if (deel('5z23 H3 performance: na een eigen tik zonder iets van buiten niet opnieuw inlezen en ')) {
    const odP3 = onedrive('actie;Schilder bellen\n');
    const wP3 = await start(odP3); await slaap(1500);
    wP3.eval('kopie.scheef = 0'); // klokverschil al gemeten (anders meet de eerste tik het eerst: één keer per apparaat)
    wP3.eval('window.__bouw = 0; const echtBouw = bouwModel; bouwModel = function () { window.__bouw++; return echtBouw.apply(this, arguments); };');
    wP3.eval("handelen([{ actie: 'zet', soort: 'item', id: acties[0].id, veld: 'notitie', oud: '', nieuw: 'halfvol' }])"); await rust(2500);
    const n1 = wP3.eval('window.__bouw');
    const j = JSON.parse(odP3.bestanden['doen.json'].tekst); j.items.brd01 = { naam: 'Brood' }; odP3.zet('doen.json', JSON.stringify(j));
    wP3.eval("handelen([{ actie: 'zet', soort: 'item', id: acties[0].id, veld: 'notitie', oud: 'halfvol', nieuw: 'vol' }])"); await rust(2500);
    controle('eigen tik zonder iets van buiten: niet opnieuw ingelezen; met iets van de ander wel (H3 perf)', n1 === 0 && wP3.eval('window.__bouw') === 1 && wP3.eval("acties.some((a) => a.naam === 'Brood')"), n1 + ' ' + wP3.eval('window.__bouw'));
    wP3.close();
  }

  if (deel('5p 020: leeg bestand wint niet (B1); bij een fout niet blijven ophalen (B2); verval')) {
    const odL = onedrive('actie;Melk\n');
    const wL = await start(odL);
    await rust(800);
    const dL = wL.document;
    wL.eval("handelen([{ actie: 'zet', soort: 'item', id: 'zzz01', veld: 'notitie', oud: '', nieuw: 'x' }])");
    await rust(2500);
    controle('vervallen: melding ook als er verder niets verandert (B3; 30 nov: met de waarde, "notitie x")', !!dL.getElementById('m-nergens-zzz01') && /niet doorgevoerd: notitie "x"/.test(dL.getElementById('m-nergens-zzz01').textContent));
    odL.zet('doen.json', '');
    const downloads = () => odL.verzoeken.filter((v) => v.includes('download.test/doen.json')).length;
    const voor = downloads();
    wL.eval("handelen([{ actie: 'zet', soort: 'item', id: acties[0].id, veld: 'notitie', oud: '', nieuw: 'halfvol' }])");
    await slaap(6000);
    controle('leeg bestand: niet overschreven, melding "is leeg", wolkje "niet gelukt" (B1)', odL.bestanden['doen.json'].tekst === '' && /is leeg/.test((dL.getElementById('m-bestand') || {}).textContent || '') && dL.getElementById('wolkTekst').textContent === 'niet gelukt', dL.getElementById('wolkTekst').textContent);
    controle('fout in het bestand: niet elke 1,5 s opnieuw ophalen (B2)', downloads() - voor <= 1, String(downloads() - voor));
    controle('fout in het bestand: lokale lijst blijft (Melk, met de nieuwe notitie)', wL.eval("acties.map((a) => a.naam + ':' + a.notitie).join()") === 'Melk:halfvol');
  }

  if (deel('5s 023: editor van iets dat intussen weg is (K12); bestaand toevoegen licht op (K15')) {
    const odK = onedrive('actie;Kaars kopen\nactie;Huur;datum=2026-01-31;herhaal=maand\n');
    const wK = await start(odK);
    await rust(800);
    const dK = wK.document;
    dK.getElementById('tab-doen').click(); await slaap(30);
    const kid = wK.eval("acties.find((a) => a.naam === 'Kaars kopen').id");
    wK.eval("actieOpenen('" + kid + "')"); await slaap(30);
    dK.getElementById('actieNotitie').value = 'wit'; dK.getElementById('actieNotitie').dispatchEvent(new wK.Event('input'));
    wK.eval("handelen([{ actie: 'weg', soort: 'item', id: '" + kid + "' }])"); await slaap(50);
    const m = dK.getElementById('m-weg-' + kid);
    controle('editor: intussen verwijderd = melding met Terugzetten, niet stil (K12)', dK.getElementById('actieScherm').hidden && !!m && /Kaars kopen is intussen verwijderd/.test(m.textContent));
    [...m.querySelectorAll('button')].find((b) => /Terugzetten/.test(b.textContent)).click(); await slaap(50);
    controle('terugzetten met mijn wijzigingen: actie terug, met de nieuwe notitie', wK.eval("(acties.find((a) => a.naam === 'Kaars kopen') || {}).notitie") === 'wit');
    dK.getElementById('doenTekst').value = 'kaars KOPEN'; dK.getElementById('doenTekst').dispatchEvent(new wK.Event('input'));
    dK.defaultView.eval('actieToevoegen()'); await slaap(30);
    const rij = dK.querySelector('#doenLijst .actierij[data-id="' + kid + '"]');
    controle('toevoegen van iets dat er al staat: de regel licht op (K15)', !!rij && rij.classList.contains('oplicht'));
    /* K5 */
    dK.getElementById('tab-doen').click(); await slaap(30);
    wK.eval("actieAfvinken(actieLijst(model).find((a) => a.naam === 'Huur'))"); await slaap(30);
    const huur = wK.eval("JSON.stringify((({ datum, maanddag }) => ({ datum, maanddag }))(actieLijst(model).find((a) => a.naam === 'Huur')))");
    controle('maandelijks afvinken: datum verschuift, dag 31 onthouden waar de maand korter is (K5)', /"maanddag":(0|31)/.test(huur) && (/"maanddag":31/.test(huur) ? !/-31"/.test(huur) : /-31"/.test(huur)), huur);
  }

  /* 5t. 024: filters bij Doen (Week/Maand/Kw./Jaar/Alles), standaard per telefoon in Instellingen. */
  if (deel('5t 024: filters bij Doen (Week/Maand/Kw./Jaar/Alles), standaard per telefoon in Ins')) {
    const nu = new Date(), dt = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const gister = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - 1), vandaagD = dt(nu);
    /* Een maand over twee maanden: valt nooit in deze week (review 30 nov: "deze maand" eindigt soms deze week en telt dan bij Nu). */
    const over2 = new Date(nu.getFullYear(), nu.getMonth() + 2, 1), maand = dt(over2).slice(0, 7), jaar = vandaagD.slice(0, 4);
    const odF = onedrive('actie;Te laat;datum=' + dt(gister) + '\nactie;Vandaag;datum=' + vandaagD + '\nactie;Volgend jaar;datum=' + (+jaar + 1) + '\nactie;Zomaar\nactie;Later maand;datum=' + maand + '\n');
    const wF = await start(odF);
    await rust(800);
    const dF = wF.document;
    dF.getElementById('tab-doen').click(); await slaap(50);
    const knoppen = () => [...dF.querySelectorAll('#doenFilters .filter')].map((b) => b.getAttribute('aria-label').replace(', ', ':') + (b.getAttribute('aria-pressed') === 'true' ? '*' : '') + (b.querySelector('svg') && b.querySelector('.n').textContent === b.getAttribute('aria-label').split(', ')[1] ? '' : '!')).join(',');
    const koppen = () => [...dF.querySelectorAll('#doenLijst .kopbalk')].map((k) => k.firstChild.textContent).join(',');
    const namen = () => [...dF.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.textContent).join(',');
    const knop = (n) => [...dF.querySelectorAll('#doenFilters .filter')].find((b) => b.getAttribute('aria-label').startsWith(n + ','));
    controle('doen-filters: Alles (standaard, links), Nu, Later, Ooit, Herhalend; icoon en aantal', /^Alles:5\*,Nu:2,Later:2,Ooit:1,Herhalend:0$/.test(knoppen()) && koppen() === '', knoppen() + ' ' + koppen());
    controle('Alles: echt alles, zonder tussenkoppen; A–Z ook met te laat (rood) gewoon op naam (2 dec)', namen() === 'Later maand,Te laat,Vandaag,Volgend jaar,Zomaar' && !!dF.querySelector('#doenLijst .actierij .wanneer.laat'), namen());
    { const ic = (naam) => { const r = [...dF.querySelectorAll('#doenLijst .actierij')].find((x) => x.querySelector('.nm').textContent === naam); const s = r && r.querySelector('.wanneer .wicoon svg'); return s ? s.getAttribute('stroke') : '-'; };
      controle('rij: klein icoon van het filter in die kleur voor de datum (te laat: donkerrood, 2 dec); zonder periode geen icoon', ic('Te laat') === '#B42318' && ic('Volgend jaar') === '#0E6E8C' && ic('Zomaar') === '-', [ic('Te laat'), ic('Volgend jaar'), ic('Zomaar')].join()); }
    wF.eval("{ const a = acties.find((x) => x.naam === 'Zomaar'); handelen([{ actie: 'zet', soort: 'item', id: a.id, veld: 'prio', oud: '', nieuw: 'hoog' }]); }"); await slaap(30);
    controle('A–Z met belangrijk: die bovenaan, dan alles op naam (2 dec)', namen() === 'Zomaar,Later maand,Te laat,Vandaag,Volgend jaar', namen());
    wF.eval("{ const a = acties.find((x) => x.naam === 'Zomaar'); handelen([{ actie: 'zet', soort: 'item', id: a.id, veld: 'prio', oud: 'hoog', nieuw: '' }]); }"); await slaap(30);
    wF.eval("{ const a = acties.find((x) => x.naam === 'Later maand'); handelen([{ actie: 'zet', soort: 'item', id: a.id, veld: 'prio', oud: '', nieuw: 'laag' }]); }"); await slaap(30);
    controle('onbelangrijk: onderaan (2 dec)', namen() === 'Te laat,Vandaag,Volgend jaar,Zomaar,Later maand', namen());
    wF.eval('sorteerDatum = true; tekenDoen()'); await slaap(20);
    controle('op datum: onbelangrijk ook onderaan', namen().split(',').pop() === 'Later maand' && namen().split(',')[0] === 'Te laat', namen());
    wF.eval('sorteerDatum = false; tekenDoen()'); await slaap(20);
    wF.eval("{ const a = acties.find((x) => x.naam === 'Later maand'); handelen([{ actie: 'zet', soort: 'item', id: a.id, veld: 'prio', oud: 'laag', nieuw: '' }]); }"); await slaap(30);
    knop('Nu').click(); await slaap(20);
    controle('Nu: te laat en deze week (stap 8: geen tussenkoppen meer; te laat eerst)', koppen() === '' && /^Te laat/.test(namen()) && /Vandaag/.test(namen()) && !/Volgend jaar|Zomaar/.test(namen()), koppen() + ' ' + namen());
    knop('Later').click(); await slaap(20);
    controle('Later: na deze week (ook volgend jaar), niet zonder periode', /Volgend jaar/.test(namen()) && !/Zomaar|Vandaag|Te laat/.test(namen()), namen());
    knop('Ooit').click(); await slaap(20);
    controle('Ooit: alleen zonder periode', koppen() === '' && namen() === 'Zomaar', koppen() + ' ' + namen());
    wF.eval("handelen([{ actie: 'zet', soort: 'item', id: acties.find((a) => a.naam === 'Volgend jaar').id, veld: 'herhaal', oud: '', nieuw: 'jaar' }])"); await slaap(20);
    knop('Herhalend').click(); await slaap(20);
    controle('Herhalend: alle herhalende acties (helemaal rechts)', namen() === 'Volgend jaar' && koppen() === '' && /Herhalend:1\*$/.test(knoppen()), knoppen() + ' ' + namen());
    dF.getElementById('tab-instellingen').click(); await slaap(30);
    const st = [...dF.querySelectorAll('#doenStandaard button')];
    controle('instelling: Doen standaard, Alles gekozen; icoon met de kortste naam', st.map((b) => b.textContent).join() === 'Alles,Nu,Later,Ooit,Herhaal' && st.every((b) => !!b.querySelector('svg')) && st[0].getAttribute('aria-checked') === 'true');
    st[1].click(); await slaap(30);
    dF.getElementById('tab-doen').click(); await slaap(30);
    controle('instelling: Doen opent op Nu; bewaard per telefoon (niet in het bestand)', /Nu:\d\*/.test(knoppen()) && !/doenStandaard|standaard/.test(R(odF.bestanden['doen.json'].tekst)) && wF.eval('doen.standaard') === 'nu', knoppen());
  }

  /* 5v. 024: twee verzoeken tegelijk met een verlopen token = één vernieuwing (B8). */
  if (deel('5v 024: twee verzoeken tegelijk met een verlopen token = één vernieuwing (B8).')) {
    const odV = onedrive('');
    const wV = await start(odV);
    await rust(800);
    await wV.eval("(async () => { const a = await kvGet('auth'); a.accessTot = 0; await kvSet('auth', a); })()");
    const voor = odV.verzoeken.filter((v) => v.includes('/oauth2/')).length;
    await wV.eval('Promise.all([toegang(), toegang(), toegang()])');
    controle('aanmelding: gelijktijdige vernieuwing gebeurt één keer (B8)', odV.verzoeken.filter((v) => v.includes('/oauth2/')).length - voor === 1, String(odV.verzoeken.filter((v) => v.includes('/oauth2/')).length - voor));
  }

  if (deel('5zB6 review 3 dec: twee logboekregels tegelijk: allebei bewaard')) {
    const od = onedrive('');
    const w = await start(od); await rust(800);
    await w.eval("Promise.all([logboek(['Regel een']), logboek(['Regel twee'])])"); await slaap(50);
    const r = await w.eval("kvGet('logboek').then((x) => (x || []).join('|'))");
    controle('logboek: twee aanroepen tegelijk, beide regels staan erin', /Regel een/.test(r) && /Regel twee/.test(r), r);
    /* Archief-venster: de naam is een tekstvak dat meegroeit, zonder regeleinden. */
    await w.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'q0001', velden: { naam: 'Gieter', klaar: '2026-11-30T10:00' } }]); afgeleid(); gedaanNaarArchief(acties.filter((a) => a.id === 'q0001'))"); await slaap(50);
    w.eval("logOpenen('archief')"); await slaap(50);
    [...w.document.querySelectorAll('#archiefScherm .logrij')].find((x) => /Gieter/.test(x.textContent)).click(); await slaap(50);
    const n = w.document.getElementById('lzNaam'); n.value = 'Gieter\nvullen'; n.dispatchEvent(new w.Event('input')); await slaap(10);
    controle('Archief-venster: de naam is een tekstvak; een regeleinde wordt een spatie', n.tagName === 'TEXTAREA' && n.value === 'Gieter vullen', n.tagName + ' ' + JSON.stringify(n.value));
    w.close();
  }
  if (deel('5zB5 review 3 dec: token vernieuwen leest eerst de opgeslagen aanmelding (ander venster)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800);
    await w.eval("(async () => { await kvSet('auth', { access: 'vers', accessTot: Date.now() + 3600e3, refresh: 'r2', aangemeldOp: Date.now() }); KV_GEHEUGEN.set('auth', { access: '', accessTot: 0, refresh: 'oud', aangemeldOp: 1 }); })()");
    const voor = od.verzoeken.filter((v) => v.includes('/oauth2/')).length;
    const code = await w.eval('toegang()');
    const op = await w.eval("kvGet('auth').then((a) => a.aangemeldOp)");
    controle('ander venster meldde opnieuw aan: geen vernieuwing met de oude code, de nieuwe aanmelding blijft staan', code === 'vers' && od.verzoeken.filter((v) => v.includes('/oauth2/')).length === voor && op > 1, code + ' ' + op);
    w.close();
  }
  /* 5w. 024: hernoemen naar een naam met # vooraan wordt geweigerd (net als toevoegen). */
  if (deel('5w 024: hernoemen naar een naam met # vooraan wordt geweigerd (net als toevoegen).')) {
    const odH = onedrive('actie;Kaars kopen\n');
    const wH = await start(odH);
    await rust(800);
    const dH = wH.document;
    wH.eval("actieOpenen(acties[0].id)"); await slaap(30);
    dH.getElementById('actieNaam').value = '#kerst'; dH.getElementById('actieNaam').dispatchEvent(new wH.Event('input'));
    dH.getElementById('actieOpslaan').click(); await slaap(30);
    controle('hernoemen naar #… geweigerd: melding, editor blijft open', !dH.getElementById('actieScherm').hidden && /niet met # beginnen/.test((dH.getElementById('m-fout') || {}).textContent || '') && wH.eval("acties[0].naam") === 'Kaars kopen');
  }

  /* 5x. 005: bestand weg = terugzetten vanaf deze telefoon (B2); aankopen bewaren verlagen vraagt eerst (K9). */
  if (deel('5x 005: bestand weg = terugzetten vanaf deze telefoon (B2)')) {
    const odB = onedrive('actie;Melk\nactie;Brood\n');
    const wB = await start(odB);
    await rust(800);
    const dB = wB.document;
    delete odB.bestanden['doen.json'];
    wB.eval("handelen([{ actie: 'zet', soort: 'item', id: acties[0].id, veld: 'notitie', oud: '', nieuw: 'x' }])");
    await rust(2500);
    const m = dB.getElementById('m-weg');
    const knoppen = m ? [...m.querySelectorAll('button')].map((b) => b.textContent).join() : '';
    controle('bestand weg: Terugzetten vanaf deze telefoon en Leeg beginnen (B2)', knoppen === 'Terugzetten vanaf dit apparaat,Leeg beginnen' && !odB.bestanden['doen.json'], knoppen);
    [...m.querySelectorAll('button')].find((b) => b.textContent === 'Leeg beginnen').click(); await slaap(20);
    controle('leeg beginnen: eerst bevestigen', /Leeg beginnen\?/.test((dB.getElementById('keuze') || {}).textContent || ''));
    [...dB.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Annuleren').click(); await slaap(20);
    [...dB.getElementById('m-weg').querySelectorAll('button')].find((b) => /Terugzetten/.test(b.textContent)).click();
    await slaap(3000);
    const tB = odB.bestanden['doen.json'] ? R(odB.bestanden['doen.json'].tekst) : '';
    controle('terugzetten vanaf deze telefoon: het bestand is terug met de hele lijst en de wachtende wijziging', /^actie;Brood;[^\n]*notitie=x/m.test(tB) && /^actie;Melk$/m.test(tB) && !dB.getElementById('m-weg'), tB);
  }

  if (deel('5z31 netwerk: geen naam, zonder $select, aantal backups onthouden')) {
    const odN = onedrive('');
    const wN2 = await start(odN);
    await rust(1500);
    controle('geen naam meer opgevraagd (geen User.Read)', !odN.meGevraagd && !odN.verzoeken.some((v) => /\/me(\?|$)/.test(v)), odN.verzoeken.join(' | '));
    const voor = odN.verzoeken.length;
    wN2.document.getElementById('tab-instellingen').click(); await slaap(50);
    controle('ronde: het bestand in de app-map, zonder $select (anders geen downloadlink)', odN.verzoeken.some((v) => /^GET https:\/\/graph\.microsoft\.com\/v1\.0\/me\/drive\/(special\/approot:\/doen\.json|items\/[^/?]+)$/.test(v)) && !odN.verzoeken.some((v) => /^GET .*(doen\.json|items\/[^/?]+)\?\$select/.test(v)), odN.verzoeken.join(' | '));
    /* Korter bewaren ruimt meteen op de telefoon op, nog vóór de sync. */
    await wN2.eval("handelen([{ actie: 'archief', soort: 'archief', id: 'houd1', naam: 'Oud', tijd: '" + datumTekstT(-60) + "T10:00' }, { actie: 'nieuw', soort: 'item', id: 'aoud1', velden: { naam: 'Oud', klaar: '" + datumTekstT(-60) + "T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'anie1', velden: { naam: 'Nieuw', klaar: '" + datumTekstT(-2) + "T10:00' } }])");
    await wN2.eval("bewarenZetten('gedaan', '3m', '1m')");
    const namenN = () => wN2.eval("Array.from(model.items.values()).map((x) => x.naam).join() + '|' + Array.from(model.archief.values()).map((x) => x.naam).join()");
    controle('korter bewaren: gedane acties meteen naar Archief op de telefoon (1 dec), ook zonder sync; Archief blijft', namenN() === 'Nieuw|Oud,Oud' && wN2.eval("model.archief.has('gaoud1') && model.archief.get('gaoud1').volledig === '1'"), namenN());
    /* Bezig: een knop die even duurt, laat meteen zien dat hij werkt en kan niet dubbel. */
    wN2.eval("herlaadMetWachtendeWorker = () => {}; melding('m-versie', 'Nieuwe versie beschikbaar.', [{ tekst: 'Herladen', klasse: 'warn', actie: herlaadVoorUpdate }])");
    wN2.document.querySelector('#m-versie .knop').click(); await slaap(30);
    const hk = wN2.document.querySelector('#m-versie .knop');
    controle('herladen: knop meteen bezig (rondje, "Herladen…", uitgeschakeld)', hk.disabled && hk.classList.contains('bezig') && !!hk.querySelector('.draai') && hk.textContent === 'Herladen…');
    controle('Instellingen openen: geen netwerkvraag voor het aantal backups', odN.verzoeken.slice(voor).every((v) => !/children/.test(v)), odN.verzoeken.slice(voor).join(' | '));
  }

  if (deel('5z35 deelschermen: tabblad eronder en scrollpositie')) {
    const nu = new Date(); const tijd = datumTekstT(0) + 'T09:00';
    const odS = onedrive('actie;Afval;herhaal=week;datum=' + datumTekstT(3) + '\nactie;Bellen\n' +
      'archief;Bellen;tijd=' + tijd + '\n');
    const wS = await start(odS); await rust(1500); const dS = wS.document;
    const midden = dS.getElementById('midden');
    dS.getElementById('tab-doen').click(); await slaap(30);
    wS.eval("doen.filter = 'alles'; tekenDoen()");
    midden.scrollTop = 150;
    const aid = wS.eval("acties.find((a) => a.naam === 'Afval').id");
    [...dS.querySelectorAll('#doenLijst .actierij')].find((r) => r.textContent.includes('Afval')).querySelector('.nm').click(); await slaap(30);
    controle('actie-editor open: in de laag, Doen verborgen, balk Opslaan', !dS.getElementById('actieScherm').hidden && midden.classList.contains('indeel') && dS.getElementById('balk-doen').hidden && !dS.getElementById('balk-actie').hidden && midden.scrollTop === 0);
    const lijstVoor = dS.getElementById('doenLijst').innerHTML;
    const j = JSON.parse(odS.bestanden['doen.json'].tekst); j.items.nwx01 = { naam: 'Ramen lappen' }; odS.zet('doen.json', JSON.stringify(j));
    wS.eval('planSync(0)'); await rust(2500);
    controle('sync met de editor open: Doen eronder niet hertekend', wS.eval("acties.some((a) => a.naam === 'Ramen lappen')") && dS.getElementById('doenLijst').innerHTML === lijstVoor && !/Ramen lappen/.test(dS.getElementById('doenLijst').textContent));
    dS.getElementById('actieDicht').click(); await slaap(30);
    controle('editor dicht: Doen bijgewerkt, zelfde scrollpositie, balk Doen terug', /Ramen lappen/.test(dS.getElementById('doenLijst').textContent) && midden.scrollTop === 150 &&
      !midden.classList.contains('indeel') && dS.getElementById('deel').hidden && !dS.getElementById('balk-doen').hidden && dS.getElementById('balk-actie').hidden, midden.scrollTop);
    /* Historie */
    midden.scrollTop = 120;
    [...dS.querySelectorAll('#doenLijst .naaraankopen')].find((k) => /Archief/.test(k.textContent)).querySelector('button').click(); await slaap(30);
    controle('Historie open: balk zoeken, Doen-balk weg, bovenaan', !dS.getElementById('archiefScherm').hidden && !dS.getElementById('balk-log').hidden && dS.getElementById('balk-doen').hidden && midden.scrollTop === 0);
    const doenVoor = dS.getElementById('doenLijst').innerHTML;
    const j2 = JSON.parse(odS.bestanden['doen.json'].tekst); j2.items.nwx02 = { naam: 'Gras maaien' }; odS.zet('doen.json', JSON.stringify(j2));
    wS.eval('planSync(0)'); await rust(2500);
    controle('sync met Historie open: Doen eronder niet hertekend', wS.eval("acties.some((a) => a.naam === 'Gras maaien')") && dS.getElementById('doenLijst').innerHTML === doenVoor);
    dS.querySelector('#archiefScherm .terug').click(); await slaap(30);
    controle('Historie dicht: Doen bijgewerkt', /Gras maaien/.test(dS.getElementById('doenLijst').textContent));
    controle('Historie dicht: zelfde plek, balk Doen terug, zoekbalk weg', midden.scrollTop === 120 && !dS.getElementById('balk-doen').hidden && dS.getElementById('balk-log').hidden && dS.getElementById('archiefScherm').innerHTML === '');
    /* Historie open en dan een ander tabblad: alles dicht, nieuw tabblad bovenaan */
    dS.getElementById('tab-doen').click(); await slaap(30);
    [...dS.querySelectorAll('#doenLijst .naaraankopen')].find((k) => /Archief/.test(k.textContent)).querySelector('button').click(); await slaap(30);
    dS.getElementById('tab-instellingen').click(); await slaap(30);
    controle('Historie open, ander tabblad: laag dicht, geen balk', dS.getElementById('deel').hidden && !midden.classList.contains('indeel') && !dS.getElementById('scherm-instellingen').hidden &&
      dS.getElementById('balk-log').hidden && dS.getElementById('balk-doen').hidden && midden.scrollTop === 0);
    wS.close();
  }

  if (deel('5z48 gisteren, vandaag, morgen')) {
    const g = datumTekstT(-1), v = datumTekstT(0), m = datumTekstT(1);
    const odD = onedrive('actie;Fiets;datum=' + v + '\nactie;Band;datum=' + m + '\nactie;Lamp;klaar=' + g + 'T10:00\n');
    const wD = await start(odD); await rust(1200); const dD = wD.document;
    const kort = (d) => wD.eval("(() => { const x = dagVan('" + d + "'); return x.getDate() + ' ' + MAANDEN[x.getMonth()]; })()");
    controle('relDag: gisteren, vandaag, morgen, anders leeg', wD.eval("[relDag('" + g + "'), relDag('" + v + "T09:00'), relDag('" + m + "'), relDag('" + datumTekstT(-2) + "')].join()") === 'gisteren,vandaag,morgen,');
    controle('dagTekst: lang "gisteren 27 nov", kort "gisteren"; andere dag ongewijzigd', wD.eval("JSON.stringify(dagTekst('" + g + "', 'x'))") === JSON.stringify({ lang: 'gisteren ' + kort(g), kort: 'gisteren' }) && wD.eval("JSON.stringify(dagTekst('2020-01-01', 'x'))") === '{"lang":"x","kort":"x"}');
    wD.eval("Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return this.classList.contains('pas') ? 80 : 0; } }); Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get() { return this.classList.contains('pas') ? 200 : 0; } })");
    wD.eval('tekenDoen()');
    dD.getElementById('tab-doen').click(); await slaap(60);
    const wanneer = (n) => { const r = [...dD.querySelectorAll('#doenLijst .actierij')].find((x) => x.querySelector('.nm').textContent === n); return r && r.querySelector('.wanneer') ? r.querySelector('.wanneer').textContent : ''; };
    controle('Doen, past niet: "vandaag" en "morgen" zonder datum', wanneer('Fiets') === 'vandaag' && wanneer('Band') === 'morgen', wanneer('Fiets') + '|' + wanneer('Band'));
    wD.eval("delete HTMLElement.prototype.clientWidth; delete HTMLElement.prototype.scrollWidth"); wD.eval("Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return this.classList.contains('pas') ? 300 : 0; } }); Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get() { return this.classList.contains('pas') ? 200 : 0; } })");
    wD.eval('opnieuwMeten()'); await slaap(60); // andere breedte: opnieuw meten zonder opnieuw te tekenen (review stap 5)
    controle('andere breedte (opnieuwMeten), past nu wel: "vandaag 28 nov" en "morgen 29 nov"', wanneer('Fiets') === 'vandaag ' + kort(v) && wanneer('Band') === 'morgen ' + kort(m), wanneer('Fiets') + '|' + wanneer('Band'));
    controle('logboek: "gisteren 14:30"; kop Backups "Gisteren · …"', wD.eval("logTijd('" + g + " 14:30')") === 'gisteren 14:30' && /^Gisteren · /.test(wD.eval("datumLabel('" + g + "')")));
    wD.close();
  }

  /* 5z49. Deel 2: week als periode (10). */
  if (deel('5z49 week als periode')) {
    const odW = onedrive('actie;Ramen lappen\n');
    const wW = await start(odW); await rust(1200); const dW = wW.document;
    const nu = wW.eval('weekVan(datumTekst(new Date()))'), volgende = wW.eval("verschuif(weekVan(datumTekst(new Date())), 1, 'week')");
    /* Week bij een actie */
    wW.eval("doen.filter = 'alles'");
    dW.getElementById('tab-doen').click(); await slaap(30);
    [...dW.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === 'Ramen lappen').querySelector('.tekst').click(); await slaap(30);
    [...dW.querySelectorAll('#wanneerSoort button')].find((b) => b.textContent === 'Wk').click(); await slaap(10);
    const label = () => dW.querySelector('#wanneerBlader label') ? dW.querySelector('#wanneerBlader label').firstChild.textContent : '';
    controle('Week kiezen: deze week ("nu 30 nov–6 dec": zonder haakjes, 1 dec), met kalender (dag in die week); het kalendericoon "Deze week" staat uit', /^nu \d+ \w+–\d+ \w+$|^nu \d+–\d+ \w+$/.test(label()) && !!dW.querySelector('#wanneerBlader input[type="date"]') && dW.getElementById('wanneerNu').getAttribute('aria-label') === 'Deze week' && dW.getElementById('wanneerNu').disabled, label());
    dW.getElementById('herhaalAan').click(); await slaap(10);
    controle('Week: herhalen alleen Wk; de rest grijs (1 dec)', [...dW.querySelectorAll('#herhaalSoort button')].map((b) => b.textContent + (b.disabled ? '-' : '')).join() === 'Wk,Mnd-,Kw.-,½ jr-,Jr-');
    dW.getElementById('herhaalAan').click(); await slaap(10);
    dW.querySelector('#wanneerBlader [aria-label="Later"]').click(); await slaap(10);
    const pijlIn = (el) => !!el && el.querySelectorAll('svg.pijl').length === 1 && el.textContent.indexOf('\u2192') === -1;
    controle('Later: volgende week ("wk 7–13 dec" met een eigen pijl als icoon, 1 dec); het kalendericoon springt terug', /^wk \d/.test(label()) && pijlIn(dW.querySelector('#wanneerBlader label .pas')) && !dW.getElementById('wanneerNu').disabled, label());
    {
      const j = new Date().getFullYear(), jj = String(j + 1).slice(2);
      const pr = (x) => wW.eval("JSON.stringify(periodeRegel('" + x + "', datumTekst(new Date())))");
      controle('maand in de regel voluit, kort als het niet past (1 dec): "december", "januari \'' + jj + '"', pr(j + '-12') === JSON.stringify({ lang: 'december', kort: 'dec' }) && pr((j + 1) + '-01') === JSON.stringify({ lang: "januari '" + jj, kort: "jan '" + jj }), pr((j + 1) + '-01'));
      const wt = wW.eval("JSON.stringify(wanneerTreden('" + (j + 1) + "-01', datumTekst(new Date())))");
      controle('datumveld, maand: januari \'' + jj + ' → jan \'' + jj + ' → jan ' + jj + ' → jan', wt === JSON.stringify(["januari '" + jj, "jan '" + jj, 'jan ' + jj, 'jan']), wt);
    }
    {
      const vw = wW.eval("verschuif(weekVan(datumTekst(new Date())), 1, 'week')"), j = new Date().getFullYear();
      wW.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'ls001', velden: { naam: 'Lezen week', datum: '" + vw + "' } }, { actie: 'nieuw', soort: 'item', id: 'ls002', velden: { naam: 'Lezen maand', datum: '" + (j + 1) + "-01' } }])"); await slaap(20);
      const lees = (id) => { wW.eval("sluitKeuze(); actieLezen(acties.find((a) => a.id === '" + id + "'))"); const t = [...dW.querySelectorAll('#keuze .nregel.grijs')].map((x) => x.textContent).join('|'); wW.eval('sluitKeuze()'); return t; };
      const lw = lees('ls001'), lm = lees('ls002');
      controle('leesvenster: de datum voluit; een reeks met korte maanden (2 dec), een maand alleen voluit', /^volgende week \(\d+–\d+ [a-z]{3}\)$|^volgende week \(\d+ [a-z]{3} – \d+ [a-z]{3}\)$/.test(lw) && lm === 'januari ' + (j + 1), lw + ' / ' + lm);
    }
    {
      /* Kwartaal (1 dec): het kalendericoon in het datumveld toont het kwadrant van het gekozen kwartaal. */
      const j = new Date().getFullYear() + 1, kw = (q) => { wW.eval("bd.datum = '" + j + "-K" + q + "'; tekenWanneer()"); const p = dW.querySelector('#wanneerNu path[fill]'); return p ? p.getAttribute('d') : ''; };
      const terug = wW.eval('bd.datum'), k1 = kw(1), k3 = kw(3);
      wW.eval("bd.datum = '" + terug + "'; tekenWanneer()");
      controle('datumveld, kwartaal: het icoon volgt het gekozen kwartaal (K1 rechtsboven, K3 linksonder)', k1 === wW.eval('KWART[0]') && k3 === wW.eval('KWART[2]'), k1 + ' / ' + k3);
    }
    controle('lijstregel volgende week: "wk 7–13 dec" met de eigen pijl, zonder haakjes (2 dec), geen teken → (1 dec)', wW.eval("(() => { const s = document.createElement('span'); dagIn(s, '', periodeRegel('" + volgende + "', datumTekst(new Date()))); return /^wk \\d/.test(s.textContent) && !/[()]/.test(s.textContent) && s.querySelectorAll('svg.pijl').length === 1 && s.querySelector('svg.pijl').getAttribute('aria-label') === 'volgende'; })()"));
    const inp = dW.querySelector('#wanneerBlader input[type="date"]');
    const verder = wW.eval("verschuif(datumTekst(new Date()), 21, 'dag')");
    inp.value = verder; inp.dispatchEvent(new wW.Event('change')); await slaap(10);
    controle('kalender: een dag kiezen zet de week van die dag', wW.eval('bd.datum') === wW.eval("weekVan('" + verder + "')") && /^wk\d+ \d/.test(label()), wW.eval('bd.datum') + ' ' + label());
    dW.getElementById('wanneerNu').click(); await slaap(10);
    controle('tik op het kalendericoon: terug naar deze week', wW.eval('bd.datum') === nu);
    dW.getElementById('actieOpslaan') ? dW.getElementById('actieOpslaan').click() : dW.querySelector('#actieScherm .opslaan').click(); await slaap(40);
    controle('opgeslagen als ISO-week', wW.eval("acties.find((a) => a.naam === 'Ramen lappen').datum") === nu, wW.eval("acties.find((a) => a.naam === 'Ramen lappen').datum"));
    const wanneer = () => { const r = [...dW.querySelectorAll('#doenLijst .actierij')].find((x) => x.querySelector('.nm').textContent === 'Ramen lappen'); return r && r.querySelector('.wanneer') ? r.querySelector('.wanneer').textContent : ''; };
    controle('in de lijst: "nu 30 nov – 6 dec" zonder haakjes (2 dec) met het icoon van Week', /^nu \d/.test(wanneer()) && !/[()]/.test(wanneer()) && !!dW.querySelector('#doenLijst .actierij .wicoon'), wanneer());
    wW.eval("Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return this.classList.contains('pas') ? 80 : 0; } }); Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get() { return this.classList.contains('pas') ? 200 : 0; } })");
    wW.eval("handelen([{ actie: 'zet', soort: 'item', id: acties.find((a) => a.naam === 'Ramen lappen').id, veld: 'datum', oud: '" + nu + "', nieuw: '" + wW.eval("verschuif('" + nu + "', 3, 'week')") + "' }])"); await slaap(60);
    controle('past niet (gemeten): "wkN" (1 dec: zonder spatie)', /^wk\d+$/.test(wanneer()), wanneer());
    controle('datumveld, weektreden (1 dec): voluit, dan w en 27, dan zonder jaar, dan (over twee maanden) alleen de dagen, dan het woord',
      wW.eval("weekTreden('2027-W35', \"wk35 '27\").join('|')") === "wk35 30 aug–5 sep '27|w35 30 aug–5 sep 27|w35 30 aug–5 sep|30 aug–5 sep|wk35|w35"
      && wW.eval("weekTreden('2026-W51', 'wk51').join('|')") === 'wk51 14–20 dec|w51 14–20 dec|wk51|w51' && wW.eval("weekTreden('2026-W50', 'wk\u2192').join('|')") === 'wk\u2192 7–13 dec|w\u2192 7–13 dec|wk\u2192|w\u2192',
      wW.eval("weekTreden('2027-W35', \"wk35 '27\").join('|')") + ' / ' + wW.eval("weekTreden('2026-W51', 'wk51').join('|')"));
    controle('datumveld, dag in een ander jaar: \'27, dan 27, dan zonder jaar', wW.eval("wanneerTreden('2030-09-30', '2026-12-01').join('|')") === "ma 30 sep '30|ma 30 sep 30|ma 30 sep", wW.eval("wanneerTreden('2030-09-30', '2026-12-01').join('|')"));
    void volgende;
    wW.close();
  }

  if (deel('5z62 kapot record: overgeslagen, melding, blijft in het bestand (1.3)')) {
    const odK = onedrive(null);
    const fmt = /const FORMAAT = '([^']+)'/.exec(html)[1];
    odK.zet('doen.json', JSON.stringify({ versie: fmt, items: { mel01: { naam: 'Melk' }, kap01: { naam: 'Raar', notitie: 3 } } }));
    const wK = await start(odK); await rust(1500); const dK = wK.document;
    const m = dK.getElementById('m-kapot');
    controle('kapot record: de rest werkt (Melk), melding met uitleg', wK.eval("acties.some((a) => a.naam === 'Melk') && !acties.some((a) => a.naam === 'Raar')") && !!m && /1 regel in doen\.json klopt niet en wordt overgeslagen/.test(m.textContent), m && m.textContent);
    [...m.querySelectorAll('button')].find((b) => /Sluiten/.test(b.textContent)).click(); await slaap(20);
    wK.eval('bouwModel(); tekenAlles()'); await slaap(20);
    controle('kapot: na Sluiten niet steeds opnieuw (review F)', !dK.getElementById('m-kapot'));
    wK.eval("handelen([{ actie: 'zet', soort: 'item', id: 'mel01', veld: 'notitie', oud: '', nieuw: 'x' }])"); await rust(2600);
    const t = JSON.parse(odK.bestanden['doen.json'].tekst);
    controle('na schrijven: het kapotte record staat er ongewijzigd in', t.items && JSON.stringify(t.items.kap01) === '{"naam":"Raar","notitie":3}' && t.items.mel01.notitie === 'x', odK.bestanden['doen.json'].tekst.slice(0, 300));
    wK.close();
  }
  if (deel('5z69 lokale backup (28 nov)')) {
    const odL = onedrive('actie;Melk\n');
    const wL = await start(odL); await rust(1500); const dL = wL.document;
    /* Downloads vangen: elke <a download>-klik met de inhoud van de blob. */
    const dl = [];
    wL.URL.createObjectURL = (b) => { const u = 'blob:' + dl.length; wL.__blobs = Object.assign(wL.__blobs || {}, { [u]: b }); return u; }; wL.URL.revokeObjectURL = () => {};
    wL.HTMLAnchorElement.prototype.click = function () { dl.push({ naam: this.download, blob: wL.__blobs[this.href] }); };
    /* Een nagebootste map (File System Access). */
    const nep = (naam, toestemming) => { const f = new Map(); return { name: naam, kind: 'directory', f, toestemming,
      queryPermission: async () => toestemming.nu, requestPermission: async () => { toestemming.gevraagd = (toestemming.gevraagd || 0) + 1; return toestemming.nu = toestemming.geef; },
      getFileHandle: async (n) => ({ createWritable: async () => { let buf = ''; return { write: async (t) => { buf += t; }, close: async () => { f.set(n, buf); } }; } }),
      entries: async function* () { for (const n of [...f.keys()]) yield [n, { kind: 'file' }]; }, removeEntry: async (n) => { f.delete(n); } }; };
    const toest = { nu: 'granted', geef: 'granted' };
    const map = nep('Backups', toest);
    /* Relatief aan nu (review 30 nov: met vaste data faalde de test in een nieuwe week): twee van vandaag (vóór nu) en
       drie uit de maand van twee maanden terug. */
    const twee = (n) => String(n).padStart(2, '0'), nu0 = new Date(), dagS = (d) => d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate());
    const vandaagS = dagS(nu0), eerder = new Date(nu0.getFullYear(), nu0.getMonth() - 2, 1), oudS = (dag) => dagS(new Date(eerder.getFullYear(), eerder.getMonth(), dag));
    const oud1 = vandaagS + '_0000', oud2 = vandaagS + '_0001', okt = [oudS(1) + '_0800', oudS(2) + '_0800', oudS(3) + '_0800'];
    for (const x of [oud1, oud2].concat(okt)) { map.f.set('doen_lokaal_' + x + '.json', '{}'); map.f.set('doen_lokaal_' + x + '.csv', ''); }
    map.f.set('eigen.txt', 'x');
    wL.showDirectoryPicker = async () => map;
    dL.getElementById('tab-instellingen').click(); await slaap(30);
    controle('geen schakelaar meer (1 dec, avond): de kaart staat open; Laatste "Nooit", map Downloads, Herinneren standaard Nooit (geen herinnering); Bewaren alleen bij een eigen map', !dL.getElementById('swLokaal') && !dL.getElementById('lokaalKaart').hidden && dL.getElementById('lokaalLaatst').textContent === 'Nooit'
      && dL.querySelector('#lokaalMap span').textContent === 'Downloads' && dL.querySelector('#lokaalHerinner span').textContent === 'Nooit' && dL.getElementById('lokaalBewaarRij').hidden && !dL.getElementById('lokaalMapRij').hidden && !dL.getElementById('m-lokaal'));
    dL.getElementById('lokaalHerinner').click(); await slaap(20);
    [...dL.querySelectorAll('#keuze .optie')].find((b) => b.textContent.trim() === 'Elke week').click(); await slaap(20);
    controle('Herinneren op Elke week gezet', dL.querySelector('#lokaalHerinner span').textContent === 'Elke week');
    dL.getElementById('btnLokaal').click(); await slaap(80);
    const csv = dl[1] ? await dl[1].blob.text() : '';
    controle('downloaden (Downloads): .json en .csv met datum en tijd; CSV met namen; Laatste = Vandaag', dl.length === 2 && /^doen_lokaal_\d{8}_\d{4}\.json$/.test(dl[0].naam) && dl[1].naam === dl[0].naam.replace('.json', '.csv')
      && /\nMap\?;;Actie;Melk;;;;;\r/.test(csv) && dL.getElementById('lokaalLaatst').textContent === 'Vandaag' && /Downloads/.test(dL.getElementById('m-lokaal-klaar').textContent), JSON.stringify(dl.map((x) => x.naam)) + csv.slice(0, 200));
    dL.getElementById('lokaalMap').click(); await slaap(20);
    [...dL.querySelectorAll('#keuze .optie')].find((b) => /Andere map/.test(b.textContent)).click(); await slaap(50);
    controle('eigen map kiezen: naam in de regel, Bewaren zichtbaar (12 maanden)', dL.querySelector('#lokaalMap span').textContent === 'Backups' && !dL.getElementById('lokaalBewaarRij').hidden && dL.querySelector('#lokaalBewaar span').textContent === '12 maanden');
    dl.length = 0;
    dL.getElementById('btnLokaal').click(); await slaap(100);
    const namen = [...map.f.keys()].sort();
    controle('in de map: nieuw json+csv, opgeruimd (deze week 2, oktober 2), eigen bestanden blijven; niets gedownload', dl.length === 0 && namen.length === 9 && namen.includes('eigen.txt')
      && !namen.some((n) => n.includes(oud1) || n.includes(okt[0])) && /Backups/.test(dL.getElementById('m-lokaal-klaar').textContent), namen.join());
    toest.nu = 'prompt'; toest.geef = 'denied';
    dL.getElementById('btnLokaal').click(); await slaap(100);
    controle('geen toestemming voor de map: gevraagd, dan toch naar Downloads met een melding', toest.gevraagd === 1 && dl.length === 2 && /Geen toegang tot de backupmap/.test(dL.getElementById('m-lokaal-klaar').textContent));
    wL.eval('lokaal.laatst = Date.now() - 9 * 864e5; lokaalHerinneren()'); await slaap(20);
    const h = dL.getElementById('m-lokaal');
    controle('herinnering: oranje, "Lokale backup 9 dagen geleden", Downloaden met aftelbalkje en een kruisje', !!h && /^Lokale backup 9 dagen geleden/.test(h.textContent) && !h.classList.contains('info') && !!h.querySelector('.aftel') && !!h.querySelector('.kruisknop'));
    h.querySelector('.kruisknop').click(); await slaap(20);
    controle('kruisje: weg', !dL.getElementById('m-lokaal'));
    wL.eval('lokaal.laatst = Date.now() - 3 * 864e5; lokaalHerinneren()'); await slaap(20);
    controle('binnen de week: geen herinnering', !dL.getElementById('m-lokaal'));
    wL.eval('lokaal.laatst = 0; lokaalHerinneren()'); await slaap(20);
    controle('nog nooit: "Nog geen lokale backup"', /Nog geen lokale backup/.test(dL.getElementById('m-lokaal').textContent));
    dL.getElementById('lokaalHerinner').click(); await slaap(20);
    [...dL.querySelectorAll('#keuze .optie')].find((b) => b.textContent.trim() === 'Nooit').click(); await slaap(20);
    controle('Herinneren op Nooit: herinnering weg, ook bij het starten niet', !dL.getElementById('m-lokaal') && (wL.eval('lokaalHerinneren()'), !dL.getElementById('m-lokaal')));
    controle('oude keuze met de schakelaar uit wordt Nooit, aan blijft', (wL.eval("KEUZES.lokaal.lees({ aan: false, herinner: 'w' }), lokaal.herinner") === 'nooit') && (wL.eval("KEUZES.lokaal.lees({ aan: true, herinner: '2w' }), lokaal.herinner") === '2w') && (wL.eval("KEUZES.lokaal.lees({ herinner: 'm' }), lokaal.herinner") === 'm'));
    wL.close();
  }
  if (deel('5z73 acties vastzetten en ster (29 nov)')) {
    const nu = new Date(), dt = (x) => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
    const gister = dt(new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - 1)), volgJaar = String(nu.getFullYear() + 1);
    const odP = onedrive('actie;Belasting;datum=' + gister + '\nactie;APK;datum=' + volgJaar + '\nactie;Kerstkaarten;datum=' + volgJaar + '\nactie;Zomaar\n');
    const wP = await start(odP); await rust(1500); const dP = wP.document;
    dP.getElementById('tab-doen').click(); await slaap(30);
    const id = (n) => wP.eval("acties.find((a) => a.naam === " + JSON.stringify(n) + ").id");
    const namen = () => [...dP.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.textContent).join(',');
    const koppen = () => [...dP.querySelectorAll('#doenLijst .kopbalk')].map((k) => k.firstChild.textContent).join(',');
    /* Leesvenster: punaise en ster in de kop, meteen */
    wP.veegActies(dP.querySelector('.actierij[data-id="' + id('Kerstkaarten') + '"]')).links(); await slaap(20);
    const k = dP.getElementById('keuze');
    controle('leesvenster: punaise, ! en ↓ in de kop (2 dec), uit', !!k.querySelector('.kop .merk-vast') && k.querySelector('.kop .merk-vast').getAttribute('aria-pressed') === 'false' && k.querySelector('.kop .merk-vast').nextElementSibling === k.querySelector('.kop .merk-hoog') && k.querySelector('.kop .merk-hoog').nextElementSibling === k.querySelector('.kop .merk-laag') && k.querySelector('.kop .merk-laag').nextElementSibling.classList.contains('kruis') && k.querySelector('.kop .merk-hoog').getAttribute('aria-label') === 'Belangrijk');
    k.querySelector('.merk-laag').click(); await slaap(30); k.querySelector('.merk-hoog').click(); await slaap(30);
    controle('leesvenster: ↓ dan !: ! aan, ↓ weer uit (sluiten elkaar uit)', k.querySelector('.merk-hoog').getAttribute('aria-pressed') === 'true' && k.querySelector('.merk-laag').getAttribute('aria-pressed') === 'false' && wP.eval("model.items.get(" + JSON.stringify(id('Kerstkaarten')) + ").prio") === 'hoog');
    k.querySelector('.merk-hoog').click(); await slaap(30);
    k.querySelector('.merk-vast').focus(); k.querySelector('.merk-vast').click(); await slaap(30);
    controle('punaise: de focus blijft op de knop (review)', dP.activeElement === k.querySelector('.merk-vast'));
    controle('punaise: meteen vastgezet (zonder Opslaan), knop aan, in het bestand gaat het mee', k.querySelector('.merk-vast').getAttribute('aria-pressed') === 'true' && wP.eval("model.items.get(" + JSON.stringify(id('Kerstkaarten')) + ").vast") === '1');
    k.querySelector('.kruis').click(); await slaap(20);
    controle('lijst: blok Vastgezet bovenaan, niet nog eens eronder; de punaise in de kop en (1 dec, avond) ook rechts in de regel; de schermlezer hoort "vastgezet"', koppen() === 'Vastgezet' && namen().split(',')[0] === 'Kerstkaarten' && namen().split(',').filter((x) => x === 'Kerstkaarten').length === 1
      && !!dP.querySelector('[data-blok="vast"] .kopnaam.pinkop svg') && !!dP.querySelector('.actierij[data-id="' + id('Kerstkaarten') + '"] .rijmerk svg') && /vastgezet/.test(dP.querySelector('.actierij[data-id="' + id('Kerstkaarten') + '"] .vh').textContent), koppen() + ' ' + namen());
    for (const f of ['Nu', 'Ooit', 'Herhalend']) {
      [...dP.querySelectorAll('#doenFilters .filter')].find((b) => b.getAttribute('aria-label').startsWith(f + ',')).click(); await slaap(20);
      controle('vastgezet ook in ' + f, koppen().split(',')[0] === 'Vastgezet' && namen().split(',')[0] === 'Kerstkaarten', koppen() + ' ' + namen());
    }
    [...dP.querySelectorAll('#doenFilters .filter')][0].click(); await slaap(20);
    wP.eval("actieOpenen(" + JSON.stringify(id('APK')) + ")"); await slaap(30);
    const kop = dP.querySelector('#actieScherm .wdkop');
        const prio = () => wP.eval("model.items.get(" + JSON.stringify(id('APK')) + ").prio") || '';
    controle('bewerkscherm (2 dec, middag): geen punaise en prioriteit; links van het kruisje de leesknop (oog)', !kop.querySelector('.merkknop') && dP.getElementById('actieLees').nextElementSibling.id === 'actieDicht' && dP.getElementById('actieLees').getAttribute('aria-label') === 'Lezen');
    const an = dP.getElementById('actieNaam'); an.value = 'APK keuring'; an.dispatchEvent(new wP.Event('input'));
    dP.getElementById('actieLees').click(); await slaap(30);
    controle('leesknop met een wijziging: eerst de vraag', !dP.getElementById('actieScherm').hidden && !!dP.getElementById('keuze') && /Wijzigingen opslaan\?/.test(dP.getElementById('keuze').getAttribute('aria-label')));
    [...dP.querySelectorAll('#keuze .knop')].find((b) => /Niet opslaan|Weggooien|Nee/.test(b.textContent)).click(); await slaap(40);
    controle('niet opslaan: het bewerkscherm dicht, het leesvenster van APK open, naam ongewijzigd', dP.getElementById('actieScherm').hidden && !!dP.getElementById('keuze') && dP.querySelector('#keuze .leesnaam').textContent === 'APK');
    dP.querySelector('#keuze .merk-hoog').click(); await slaap(30);
    controle('belangrijk via het leesvenster: meteen', prio() === 'hoog' && dP.querySelector('#keuze .merk-hoog svg path').getAttribute('fill') === '#C62828');
    dP.querySelector('#keuze .kruis').click(); await slaap(30);
    wP.eval("actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'vast'); actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'prio', 'hoog')"); await slaap(30);
    controle('Vastgezet: belangrijk eerst; schermlezer hoort "vastgezet, belangrijk"', namen().split(',').slice(0, 2).join() === 'Zomaar,Kerstkaarten' && /, vastgezet, belangrijk/.test(dP.querySelector('.actierij[data-id="' + id('Zomaar') + '"] .tekstknop').textContent), namen());
    wP.eval("actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'vast'); actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'prio', 'hoog')"); await slaap(30);
    [...dP.querySelectorAll('#doenFilters .filter')].find((b) => b.getAttribute('aria-label').startsWith('Later,')).click(); await slaap(20);
    controle('Later: belangrijk bovenaan', namen().split(',').slice(1).join() === 'APK', namen());
    [...dP.querySelectorAll('#doenFilters .filter')][0].click(); await slaap(20);
    controle('Alles: vastgezet, dan belangrijk, dan de rest op alfabet (ook te laat, 2 dec); ! rechts', namen() === 'Kerstkaarten,APK,Belasting,Zomaar' && !!dP.querySelector('.actierij[data-id="' + id('APK') + '"] .rijmerk svg'), namen());
    const zoek = (t, f) => { dP.getElementById('doenTekst').value = t; wP.eval("doen.zoekIn = " + JSON.stringify(f) + "; tekenDoen()"); };
    zoek('kaart', 'nu'); await slaap(20);
    controle('zoeken binnen Nu: vastgezet Kerstkaarten (Later) niet erbij (29 nov)', !/Vastgezet/.test(koppen()) && !/Kerstkaarten/.test(namen()), koppen() + ' ' + namen());
    zoek('kaart', 'later'); await slaap(20);
    controle('zoeken binnen Later: wel erbij, bovenaan (1 dec, avond: zonder blok Vastgezet, met de punaise in de regel)', !/Vastgezet/.test(koppen()) && namen().split(',')[0] === 'Kerstkaarten' && !!dP.querySelector('.actierij[data-id="' + id('Kerstkaarten') + '"] .rijmerk svg'), koppen() + ' ' + namen());
    zoek('', ''); await slaap(20);
    wP.eval("actieMerk(" + JSON.stringify(id('Kerstkaarten')) + ", 'vast')"); await slaap(30);
    controle('punaise uit: blok weg, weer in de gewone volgorde', !/Vastgezet/.test(koppen()) && namen() === 'APK,Belasting,Kerstkaarten,Zomaar', koppen() + ' ' + namen());
    await rust(2500);
    controle('in het bestand: prio=hoog (gedeeld), vast weg', /^actie;APK;.*prio=hoog/m.test(R(odP.bestanden['doen.json'].tekst)) && !/vast=1/.test(R(odP.bestanden['doen.json'].tekst)), R(odP.bestanden['doen.json'].tekst));
    wP.eval("actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'vast'); actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'prio', 'hoog')"); await slaap(30);
    wP.eval("actieAfvinken(acties.find((a) => a.naam === 'Zomaar'))"); await slaap(1800);
    controle('afvinken (niet herhalend): punaise en prioriteit eraf (29 nov)', wP.eval("[model.items.get(" + JSON.stringify(id('Zomaar')) + ").vast, model.items.get(" + JSON.stringify(id('Zomaar')) + ").prio, !!model.items.get(" + JSON.stringify(id('Zomaar')) + ").klaar].join()") === ',,true', wP.eval("JSON.stringify(model.items.get(" + JSON.stringify(id('Zomaar')) + "))"));
    wP.close();
  }
  if (deel('5z74 401 van Graph: één keer een nieuw token en opnieuw (review)')) {
    const od4 = onedrive('actie;Schilder bellen\n');
    const w4 = await start(od4); await rust(1500);
    const oauth0 = od4.verzoeken.filter((v) => v.includes('/oauth2/')).length;
    od4.token401 = 1;
    w4.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'kaz01', velden: { naam: 'Kaas' } }])"); await rust(2500);
    controle('401: nieuw token gehaald, de ronde lukt toch (geen foutmelding)', od4.verzoeken.filter((v) => v.includes('/oauth2/')).length === oauth0 + 1 && /Kaas/.test(R(od4.bestanden['doen.json'].tekst)) && !w4.eval('sync.fout'), w4.eval('sync.fout'));
    od4.token401 = 5;
    w4.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'kaz02', velden: { naam: 'Brie' } }])"); await rust(2500);
    controle('401 blijft: maar één nieuwe poging per verzoek (geen lus)', !!w4.eval('sync.fout'), w4.eval('sync.fout'));
    od4.token401 = 0;
    w4.close();
  }
  if (deel('5z75 app-brede review: focus terug, herladen, lege backup (review)')) {
    const od5 = onedrive('actie;Bellen\nactie;Mailen\n');
    const w5 = await start(od5); await rust(1500); const d5 = w5.document;
    d5.getElementById('tab-doen').click(); await slaap(30);
    const rij = [...d5.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === 'Mailen');
    rij.querySelector('.tekstknop').focus(); rij.querySelector('.tekstknop').click(); await slaap(30);
    d5.getElementById('actieDicht').click(); await slaap(30);
    const f = d5.activeElement, fr = f && f.closest && f.closest('[data-id]');
    controle('bewerkscherm dicht: de focus terug op de regel (niet op body)', !!fr && fr.dataset.id === rij.dataset.id, f && f.tagName);
    w5.eval("actieOpenen(acties.find((a) => a.naam === 'Bellen').id)"); await slaap(30);
    d5.getElementById('actieNaam').value = 'Bellen!'; d5.getElementById('actieNaam').dispatchEvent(new w5.Event('input')); await slaap(10);
    let herladen = 0; w5.eval('herlaadMetWachtendeWorker = () => { window.__herladen = (window.__herladen || 0) + 1; }');
    await w5.eval('herlaadVoorUpdate()'); await slaap(30); herladen = w5.eval('window.__herladen || 0');
    controle('herladen met een gewijzigd bewerkscherm: eerst opslaan of weggooien (niets weg)', herladen === 0 && /Sla eerst je wijziging op/.test((d5.getElementById('m-herladen') || {}).textContent || ''));
    w5.close();
    const od6 = onedrive(null);
    const w6 = await start(od6); await rust(800);
    w6.close();
    const od7 = onedrive('actie;Schilder bellen\n');
    const w7b = await start(od7); await rust(1500);
    od7.zet('doen.json', '{"versie": "FFFFFFFF-FFFF"}');
    const dl = () => od7.verzoeken.filter((v) => v.startsWith('GET https://download.test/')).length;
    w7b.eval('planSync(0)'); await rust(1500); const n1 = dl();
    w7b.eval('planSync(0)'); await rust(1500); w7b.eval('planSync(0)'); await rust(1500);
    controle('nieuwer of onleesbaar bestand: niet elke ronde opnieuw downloaden; Nu synchroniseren wel (review)', n1 >= 1 && dl() === n1 && (w7b.document.getElementById('btnSyncNu').click(), true), n1 + '/' + dl());
    await rust(1500);
    controle('… na Nu synchroniseren één keer opnieuw', dl() === n1 + 1, n1 + '/' + dl());
    w7b.close();
    const w6b = await start(onedrive(null)); await rust(800);
    w6b.eval('lokaalMaken()'); await slaap(30);
    controle('lokale backup van een lege lijst: niet gemaakt, met melding', /geen backup gemaakt/.test((w6b.document.getElementById('m-lokaal-klaar') || {}).textContent || '') && w6b.eval('lokaal.laatst') === 0);
    w6b.close();
  }
  if (deel('5z76 vragen 29 nov: nieuwere handelingen, herladen, terugzetten uit bestand, wachten, Nee')) {
    const odV = onedrive('actie;Schilder bellen\n');
    const wV = await start(odV); await rust(1500); const dV = wV.document;
    wV.eval("handelen([{ actie: 'zet', soort: 'item', id: acties[0].id, veld: 'notitie', oud: '', nieuw: 'vol' }]); wachtrij.push({ actie: 'toekomst', soort: 'item', id: acties[0].id, t: tijdstipTekst(new Date()), hid: 'nieuwer' })");
    await rust(3000);
    controle('onbekende handeling (nieuwere versie): blijft in de wachtrij; wat ervoor stond is verstuurd', /notitie=vol/.test(R(odV.bestanden['doen.json'].tekst)) && wV.eval('wachtrij.length') === 1 && wV.eval('wachtrij[0].actie') === 'toekomst', wV.eval('JSON.stringify(wachtrij)'));
    const mn = dV.getElementById('m-nieuwer');
    controle('… met de melding "1 wijziging wacht op de nieuwste versie" en Werk de app bij', !!mn && /1 wijziging wacht op de nieuwste versie/.test(mn.textContent) && /Werk de app bij/.test(mn.querySelector('.knop').textContent));
    const n1 = odV.verzoeken.length; await slaap(2500);
    controle('… en de app blijft het niet steeds opnieuw proberen', odV.verzoeken.length - n1 <= 2, odV.verzoeken.slice(n1).join(' '));
    await wV.eval('afmelden()'); await slaap(30);
    controle('afmelden met een wachtende nieuwere wijziging: eerst de app bijwerken (eigen tekst)', /wacht een wijziging op de nieuwste versie; werk eerst de app bij\. Anders gaat 1 wijziging verloren bij afmelden\./.test((dV.getElementById('m-afmelden') || {}).textContent || ''), (dV.getElementById('m-afmelden') || {}).textContent);
    wV.eval('wachtrij = []'); wV.close();

    const odH = onedrive('actie;Bellen\n');
    const wH = await start(odH); await rust(1500); const dH = wH.document;
    wH.eval('herlaadMetWachtendeWorker = () => { window.__herladen = (window.__herladen || 0) + 1; }');
    wH.eval("actieOpenen(acties[0].id)"); await slaap(30);
    dH.getElementById('actieNaam').value = 'Bellen!'; dH.getElementById('actieNaam').dispatchEvent(new wH.Event('input')); await slaap(10);
    await wH.eval('herlaadVoorUpdate({ anderVenster: true })'); await slaap(30);
    const mh = dH.getElementById('m-herladen');
    controle('ander venster werkte bij, hier een gewijzigd bewerkscherm: niet herladen, melding met Herladen', !wH.eval('window.__herladen') && !!mh && /ander venster/.test(mh.textContent) && !!mh.querySelector('.knop'));
    dH.getElementById('actieDicht').click(); await slaap(20);
    const vraag = dH.getElementById('keuze'); if (vraag) [...vraag.querySelectorAll('.knop')][0].click(); await slaap(20);
    await wH.eval('herlaadVoorUpdate({ anderVenster: true })'); await rust(1500);
    controle('… zonder wijzigingen: herlaadt mee', wH.eval('window.__herladen') === 1);
    wH.close();

    const odT = onedrive('actie;Schilder bellen\n');
    const wT = await start(odT); await rust(1500); const dT = wT.document;
    controle('lokale backup: knop Uit bestand terugzetten', !!dT.getElementById('btnLokaalTerug') && dT.getElementById('lokaalBestand').accept === '.json,application/json');
    wT.eval('window.__tekst = ' + JSON.stringify(J('actie;Thee\nactie;Koffie\n')));
    wT.eval("lokaalTerugVragen('doen_lokaal_20261128_2010.json', 0, window.__tekst)"); await slaap(30);
    const kt = dT.getElementById('keuze');
    controle('terugzetten uit bestand: eerst datum, tijd en wat erin staat', !!kt && /28 nov 20:10 · 2 items\. De huidige stand wordt eerst bewaard\./.test(kt.textContent), kt && kt.textContent);
    [...kt.querySelectorAll('.bewerkknoppen .knop')].pop().click(); await rust(2500);
    controle('… na bevestigen: teruggezet, de huidige stand bewaard, met Ongedaan maken', wT.eval("acties.map((a) => a.naam).sort().join()") === 'Koffie,Thee' && !!odT.bestanden[wT.eval('VOOR_TERUGZETTEN')] && /Ongedaan maken/.test((dT.getElementById('m-terug') || {}).textContent || ''), wT.eval("acties.map((a) => a.naam).join()"));
    { const mt = dT.getElementById('m-terug');
      controle('… die melding zoals elke Ongedaan maken: aftelbalkje van 6 s en een vinkje', !!mt && !!mt.querySelector('.knop .aftel') && mt.querySelector('.aftel').style.animationDuration === '6000ms' && !!mt.querySelector('.vinkknop'));
      [...mt.querySelectorAll('.knop')].find((b) => /Ongedaan maken/.test(b.textContent)).click(); await rust(2500);
      controle('… Ongedaan maken: de oude lijst terug, melding "ongedaan gemaakt" (blijft staan)', wT.eval("acties.map((a) => a.naam).join()") === 'Schilder bellen' && !dT.getElementById('m-terug') && /Terugzetten ongedaan gemaakt/.test((dT.getElementById('m-terug-klaar') || {}).textContent || ''), wT.eval("acties.map((a) => a.naam).join()"));
      wT.eval("meldingWeg('m-terug-klaar'); teruggezetMelding('28 nov')"); await slaap(20);
      dT.querySelector('#m-terug .vinkknop').click(); await slaap(20);
      controle('… vinkje: melding weg', !dT.getElementById('m-terug')); }
    wT.eval("lokaalTerugVragen('iets.json', 0, 'geen backup')"); await slaap(20);
    controle('geen leesbare backup: melding, niets gevraagd', /geen leesbare backup/.test(dT.getElementById('m-terug').textContent) && !dT.getElementById('keuze'));
    wT.close();

    const odB = onedrive('actie;Schilder bellen\n');
    const wB = await start(odB); await rust(1500);
    odB.netwerkFout = 3;
    wB.eval("handelen([{ actie: 'zet', soort: 'item', id: acties[0].id, veld: 'notitie', oud: '', nieuw: 'a' }])"); await rust(2500);
    controle('mislukt: daarna wachten (10 s), niet meteen weer', wB.eval('sync.mislukt') >= 1 && wB.eval('terugWacht()') > 5000, wB.eval('sync.mislukt') + ' ' + wB.eval('terugWacht()'));
    const n2 = odB.verzoeken.length; wB.eval('planSync(0)'); await slaap(400);
    controle('… een gewone ronde wacht ook', odB.verzoeken.length === n2, odB.verzoeken.slice(n2).join(' '));
    wB.document.dispatchEvent(new wB.Event('visibilitychange')); await slaap(1000);
    controle('… terug in de app: meteen (29 nov)', odB.verzoeken.length > n2, odB.verzoeken.slice(n2).join(' '));
    odB.netwerkFout = 0;
    wB.document.getElementById('btnSyncNu').click(); await rust(2500);
    controle('… Nu synchroniseren: meteen, en gelukt (wachten weer op nul)', /notitie=a/.test(R(odB.bestanden['doen.json'].tekst)) && wB.eval('sync.mislukt') === 0, R(odB.bestanden['doen.json'].tekst));
    wB.eval('sync.mislukt = 2; sync.mislukOp = Date.now()');
    controle('… tweede keer mislukt: 30 s', wB.eval('terugWacht()') > 25000 && wB.eval('terugWacht()') <= 30000);
    wB.eval('sync.mislukt = 9; sync.mislukOp = Date.now()');
    controle('… hooguit 5 minuten', wB.eval('terugWacht()') > 290000 && wB.eval('terugWacht()') <= 300000);
    wB.eval('sync.mislukt = 0'); wB.close();

    const odN = onedrive('actie;Bellen;datum=2026-W50;herhaal=week\n');
    const wN = await start(odN); await rust(1500); const dN = wN.document;
    wN.eval("actieOpenen(acties[0].id)"); await slaap(30);
    const ha = dN.getElementById('herhaalAan');
    controle('Herhalen (1 dec): schakelaar aan bij een herhalende, geen knop Nee', ha.getAttribute('aria-checked') === 'true' && ha.getAttribute('role') === 'switch' && !dN.querySelector('#herhaalSoort [aria-label="Niet herhalen"]') && !dN.getElementById('herhaalVeld').hidden);
    ha.click(); await slaap(10);
    controle('Herhalen uit: geen herhaling, de knoppen weg', dN.getElementById('herhaalAan').getAttribute('aria-checked') === 'false' && wN.eval('bd.herhaal') === '' && dN.getElementById('herhaalVeld').hidden);
    dN.getElementById('herhaalAan').click(); await slaap(10);
    controle('weer aan: elke week (past bij een week)', wN.eval('bd.herhaal') === 'week');
    wN.close();
  }
  if (deel('5z66 stil opnieuw aanmelden (5.1)')) {
    const odS = onedrive('actie;Melk\n');
    const oud = { access: 'a', accessTot: Date.now() + 3600e3, refresh: 'r', aangemeldOp: Date.now() - 21 * 3600e3 };
    const idb1 = new (require('fake-indexeddb').IDBFactory)();
    const w1 = await start(odS, { auth: oud }, idb1); await slaap(400);
    const p1 = await w1.eval("kvGet('pkce')");
    controle('5.1: aanmelding ouder dan 20 uur: bij het starten stil naar Microsoft (prompt=none)', !!p1 && p1.stil === true, JSON.stringify(p1));
    w1.close();
    const w1b = await start(odS, { auth: oud }, idb1); await slaap(400);
    const p1b = await w1b.eval("kvGet('pkce')");
    controle('5.1: net geprobeerd (omleiding kwam niet terug): niet meteen opnieuw (review G)', !!p1b && p1b.state === p1.state, JSON.stringify(p1b));
    w1b.close();
    odS.microsoftWeg = true;
    const w1c = await start(odS, { auth: oud, stilGeprobeerd: 0 }); await slaap(400);
    controle('5.1: Microsoft niet bereikbaar (wifi met inlogpagina): blijft in de app (review G)', !(await w1c.eval("kvGet('pkce')")));
    w1c.close(); odS.microsoftWeg = false;
    const w2 = await start(odS, { auth: oud, stilGeprobeerd: 0, pkce: { verifier: 'v', state: 's1', t: Date.now(), stil: true } }, null, 'https://mv-systems-apps.github.io/doen/doen.html?error=login_required&state=s1');
    await slaap(400);
    const m2 = w2.document.getElementById('m-aanmelden');
    controle('5.1: stil niet gelukt: geen foutmelding, wel de gewone (verloopt over …), en niet meteen opnieuw', !!m2 && /verloopt over/.test(m2.textContent) && !/login_required/.test(m2.textContent) && !!(await w2.eval("kvGet('stilMislukt')")) && !(await w2.eval("kvGet('pkce')")), m2 && m2.textContent);
    w2.close();
    const w3 = await start(odS, { auth: Object.assign({}, oud, { aangemeldOp: Date.now() - 3600e3 }) }); await slaap(400);
    controle('5.1: jonger dan 20 uur: niets', !(await w3.eval("kvGet('pkce')")));
    w3.close();
  }
  if (deel('5z67 netwerkfouten: vastgelopen download, upload gelukt maar antwoord kwijt (3.4)')) {
    const odN = onedrive('actie;Schilder bellen\n');
    const wN = await start(odN); await rust(1500); const dN = wN.document;
    /* 1. De ander schreef iets; bij ons blijft de download hangen: binnen de tijdsgrens een fout, niets kapot. */
    { const j = JSON.parse(odN.bestanden['doen.json'].tekst); j.items.kaa01 = { naam: 'Kaas' }; odN.zet('doen.json', JSON.stringify(j)); }
    odN.hangDownload = true;
    wN.eval('planSync(0)'); await rust(11500);
    controle('vastgelopen download: na de tijdsgrens een fout (geen eeuwig "Bezig…"), lijst blijft staan', !wN.eval('sync.bezig') && !!wN.eval('sync.fout') && wN.eval("acties.some((a) => a.naam === 'Schilder bellen')"), wN.eval('sync.fout'));
    wN.eval('planSync(0, true)'); await rust(1500);
    controle('volgende ronde (direct; anders na de wachttijd): wel binnen (Kaas van de ander)', wN.eval("acties.some((a) => a.naam === 'Kaas')") && !wN.eval('sync.fout'), wN.eval('sync.fout'));
    /* 2. Afvinken; de upload lukt, het antwoord gaat verloren: de volgende ronde past de wachtrij nog eens toe, zonder dubbel. */
    odN.verliesAntwoord = true;
    wN.eval("(() => { const a = acties.find((x) => x.naam === 'Schilder bellen'); handelen(bouwAfvinken(a, model.items.get(a.id), tijdstipTekst(new Date()), datumTekst(new Date()), 'h7777')); })()");
    await rust(2600);
    controle('antwoord kwijt: fout, wachtrij blijft', !!wN.eval('sync.fout') && wN.eval('wachtrij.length') === 2, wN.eval('sync.fout') + ' ' + wN.eval('wachtrij.length'));
    wN.eval('planSync(0, true)'); await rust(2000);
    const tk = R(odN.bestanden['doen.json'].tekst);
    controle('volgende ronde: wachtrij leeg, één regel in Archief, gedaan, geen botsing', wN.eval('wachtrij.length') === 0 && (tk.match(/^archief;/gm) || []).length === 1 && /^actie;Schilder bellen;klaar=\d{4}-\d\d-\d\dT\d\d:\d\d$/m.test(tk) && !dN.getElementById('m-botsing'), tk);
    wN.close();
  }
  if (deel('5z59 starten en terugkomen: niet onnodig tekenen (2.6)')) {
    const odS = onedrive('actie;Melk\n');
    const wS = await start(odS, { auth: { access: 'a', accessTot: Date.now() + 3600e3, refresh: 'r', aangemeldOp: Date.now() } }); await rust(1500);
    wS.eval("window.__n = 0; const o = tekenDoen; tekenDoen = (...x) => { window.__n++; return o(...x); }");
    await wS.eval('toonStatus()'); await slaap(20);
    controle('toonStatus zonder verandering in koppelen: Doen niet opnieuw getekend (2.6)', wS.eval('window.__n') === 0, wS.eval('window.__n'));
    await wS.eval("kvDel('auth').then(() => toonStatus())"); await slaap(30);
    controle('aanmelding verandert: wel opnieuw getekend ("Niet aangemeld" met de knop Aanmelden)', wS.eval('window.__n') === 1 && /Niet aangemeld/.test(wS.document.getElementById('doenLijst').textContent) && !!wS.document.getElementById('btnAanmeldenDoen'), wS.eval('window.__n'));
    wS.close();
  }
  /* 5z80. Stap 6: meerdere bestanden (doen.json en per map doen_<id>.json). */
  if (deel('5z80 meerdere bestanden: per map een bestand, kopie en dagbackup; mislukt er één, de rest gaat door')) {
    const od = onedrive(null);
    const fmt = /const FORMAAT = '([^']+)'/.exec(html)[1];
    od.zet('doen.json', JSON.stringify({ versie: fmt, instellingen: {}, mappen: { k1111: { naam: 'Huis' }, k2222: { naam: 'Werk' } }, items: { a0001: { naam: 'Los' } } }));
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500);
    const centraalVoor = od.bestanden['doen.json'].tekst;
    w.eval("handelen([{ actie: 'nieuw', soort: 'item', b: 'k1111', id: 'h0001', velden: { naam: 'Kraan repareren' } }])"); await rust(2500);
    const mapStand = od.bestanden['doen_k1111.json'] && JSON.parse(od.bestanden['doen_k1111.json'].tekst);
    controle('een handeling voor een map: doen_<id>.json aangemaakt met de map bovenaan en het item; doen.json niet geschreven', !!mapStand && mapStand.map.id === 'k1111' && mapStand.map.naam === 'Huis' && !!mapStand.items.h0001 && od.bestanden['doen.json'].tekst === centraalVoor && w.eval('wachtrij.length') === 0, JSON.stringify(mapStand));
    controle('… met een eigen kopie op dit apparaat (kopie_k1111) en een eigen model', !!(await w.eval("kvLees('kopie_k1111')")) && w.eval("modelVan('k1111').items.has('h0001')") && !w.eval("model.items.has('h0001')"));
    controle('… en een dagbackup per bestand (doen_k1111_backup_…), onthouden per bestand', Object.keys(od.bestanden).some((n) => /^doen_k1111_backup_\d{8}\.json$/.test(n)) && typeof (await w.eval("kvLees('backupDag')")) === 'object', Object.keys(od.bestanden).join());
    w.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'h0002', velden: { naam: 'Centraal erbij' } }, { actie: 'zet', soort: 'item', b: 'k1111', id: 'h0001', veld: 'notitie', oud: '', nieuw: 'lekt' }])"); await rust(2500);
    controle('handelingen voor twee bestanden in één ronde: elk in zijn eigen bestand', !!JSON.parse(od.bestanden['doen.json'].tekst).items.h0002 && JSON.parse(od.bestanden['doen_k1111.json'].tekst).items.h0001.notitie === 'lekt' && !JSON.parse(od.bestanden['doen.json'].tekst).items.h0001);
    w.eval("handelen([{ actie: 'nieuw', soort: 'item', b: 'k9999', id: 'h0003', velden: { naam: 'Nergens' } }])"); await rust(2500);
    controle('een map die doen.json niet kent: geen bestand, niet doorgevoerd (melding), wachtrij leeg', !od.bestanden['doen_k9999.json'] && w.eval('wachtrij.length') === 0 && [...w.document.querySelectorAll('#meldingen .melding')].some((m) => /Niet doorgevoerd/.test(m.textContent)));
    /* Onleesbaar mapbestand: melding voor dat bestand; doen.json gaat gewoon door. */
    od.zet('doen_k1111.json', '{"versie": "kapot');
    w.eval("handelen([{ actie: 'zet', soort: 'item', b: 'k1111', id: 'h0001', veld: 'notitie', oud: 'lekt', nieuw: 'lekt erg' }, { actie: 'nieuw', soort: 'item', id: 'h0004', velden: { naam: 'Toch door' } }])"); await rust(2500);
    controle('onleesbaar mapbestand: eigen melding, de rest gaat door; de wijziging voor dat bestand blijft wachten', !!w.document.getElementById('m-bestand-k1111') && /doen_k1111\.json/.test(w.document.getElementById('m-bestand-k1111').textContent) && !!JSON.parse(od.bestanden['doen.json'].tekst).items.h0004 && w.eval('wachtrij.length') === 1 && w.eval("doelVan(wachtrij[0])") === 'k1111', w.eval('JSON.stringify(wachtrij)'));
    od.zet('doen_k1111.json', JSON.stringify({ versie: fmt, map: { id: 'k1111', naam: 'Huis' }, items: { h0001: { naam: 'Kraan repareren', notitie: 'lekt' } } }));
    w.eval('planSync(0, true)'); await rust(2500);
    controle('weer leesbaar: de wachtende wijziging alsnog erin, melding weg', JSON.parse(od.bestanden['doen_k1111.json'].tekst).items.h0001.notitie === 'lekt erg' && !w.document.getElementById('m-bestand-k1111') && w.eval('wachtrij.length') === 0);
    /* De gekozen map hoort altijd bij de ronde, ook zonder eigen wijzigingen; een andere map niet. */
    od.zet('doen_k2222.json', JSON.stringify({ versie: fmt, map: { id: 'k2222', naam: 'Werk' }, items: { w0001: { naam: 'Mail' } } }));
    const n0 = od.verzoeken.length;
    w.eval('planSync(0, true)'); await rust(1500);
    controle('een map die niet gekozen is en geen wijzigingen heeft: niet gelezen', !od.verzoeken.slice(n0).some((v) => /doen_k2222/.test(v)) && !w.eval("modelVan('k2222')"));
    w.eval("gekozen = 'k2222'; planSync(0, true)"); await rust(1500);
    controle('de gekozen map: wel gelezen, met een eigen kopie', w.eval("!!modelVan('k2222') && modelVan('k2222').items.has('w0001')") && !!(await w.eval("kvLees('kopie_k2222')")));
    const id2 = w.eval('nieuweId()');
    controle('een nieuwe id is uniek over alle bestanden', !['a0001', 'h0001', 'h0002', 'h0004', 'w0001'].includes(id2) && /^[a-z0-9]{5}$/.test(id2));
    w.close();
    /* Opnieuw openen, offline: de mapbestanden staan er meteen (uit de kopieën). */
    const echt = od.fetch; od.fetch = async () => { throw new TypeError('Failed to fetch'); };
    const w2 = await start(od, null, idb); await slaap(300);
    controle('opnieuw openen (offline): de kopieën van de mapbestanden zijn er meteen', w2.eval("!!modelVan('k1111') && modelVan('k1111').items.get('h0001').notitie === 'lekt erg' && !!modelVan('k2222')"));
    od.fetch = echt;
    await w2.eval('afmelden()'); await slaap(200);
    controle('afmelden: ook de kopieën van de mapbestanden weg', (await w2.eval("kvSleutels('kopie')")).length === 0, JSON.stringify(await w2.eval("kvSleutels('kopie')")));
    w2.close();
  }

  /* 5z81. Stap 7: Mappen — aanmaken, kiezen, wisselen (met en zonder kopie, offline), kleur, favorieten. */
  if (deel('5z81 mappen: aanmaken, kiezen, wisselen, kleur en favorieten')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    controle('zonder mappen: opent op Doen, kop "Doen"', !d.getElementById('scherm-doen').hidden && d.getElementById('kopNaam').textContent === 'Doen');
    d.getElementById('kopMap').click(); await slaap(30);
    controle('tik op de kop: Mappen, met "Geen mappen" en Zonder map (1)', !d.getElementById('scherm-mappen').hidden && /Geen mappen/.test(d.getElementById('mapLijst').textContent) && /Map\?\s*1/.test(d.getElementById('mapLijst').textContent), d.getElementById('mapLijst').textContent);
    const vak = d.getElementById('mapTekst');
    vak.value = 'Huis'; vak.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await slaap(50);
    const huis = w.eval("mapLijst().find((c) => c.naam === 'Huis').id");
    controle('+ blijft in Mappen, springt naar de nieuwe regel (oplichten), vak leeg, nog niet gekozen (29 nov)', !d.getElementById('scherm-mappen').hidden && !!d.querySelector('#mapLijst .maprij.oplicht[data-id="' + huis + '"]') && vak.value === '' && w.eval('gekozen') === '');
    d.querySelector('#mapLijst .maprij[data-id="' + huis + '"] .mapknop').click(); await slaap(40);
    controle('kiezen met het mapicoon: Doen, kop "Huis", leeg; meteen een kopie op dit apparaat', !d.getElementById('scherm-doen').hidden && d.getElementById('kopNaam').textContent === 'Huis' && w.eval('gekozen') === huis && !!(await w.eval("kvLees('kopie_" + huis + "')")) && !/Laden/.test(d.getElementById('doenLijst').textContent));
    await rust(2500);
    const puts = od.verzoeken.filter((v) => /^PUT /.test(v));
    const iBestand = puts.findIndex((v) => v.includes('doen_' + huis + '.json')), iCentraal = puts.findIndex((v) => /approot:\/doen\.json|items\/id-doen\.json/.test(v));
    controle('eerst het bestand van de map, dan de regel in doen.json (§4.6)', iBestand !== -1 && iCentraal !== -1 && iBestand < iCentraal && JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).map.naam === 'Huis' && JSON.parse(od.bestanden['doen.json'].tekst).mappen[huis].naam === 'Huis', puts.join(' | '));
    const dv = d.getElementById('doenTekst'); dv.value = 'Kraan repareren'; dv.dispatchEvent(new w.Event('input')); d.defaultView.eval('actieToevoegen()'); await rust(2500);
    controle('een nieuwe actie komt in de gekozen map (niet in doen.json)', !!Object.values(JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).items).find((x) => x.naam === 'Kraan repareren') && !Object.values(JSON.parse(od.bestanden['doen.json'].tekst).items).find((x) => x.naam === 'Kraan repareren'));
    { const blok = (b) => { const s = d.querySelector('#doenLijst [data-blok="' + b + '"]'); return s ? s.textContent : ''; };
      controle('Lijsten toont alleen de gekozen map; Zonder map niet (29 nov)', /Kraan repareren/.test(blok('lijst:') + blok('nieuw')) && !/Los/.test(d.getElementById('doenLijst').textContent) && !d.querySelector('#doenLijst [data-blok="zonder"]'), blok('lijst:'));
      d.getElementById('tab-mappen').click(); await slaap(30);
      d.querySelector('#mapLijst .maprij.zonder').click(); await slaap(40);
      controle('Zonder map kiezen (tik op de regel): kop "Zonder map", alleen Los, geen lijstblokken', w.eval('gekozen') === '' && d.getElementById('kopNaam').textContent === 'Map?' && /Los/.test(d.getElementById('doenLijst').textContent) && !/Kraan/.test(d.getElementById('doenLijst').textContent));
      d.getElementById('tab-mappen').click(); await slaap(30);
      controle('Mappen: vergrootglas links in de invoerbalk, zoals bij Lijsten', d.getElementById('mapLinks').getAttribute('aria-label') === 'Zoeken' && !!d.querySelector('#mapLinks svg'));
      controle('Mappen: Zonder map onder Huidig met een streep', !!d.querySelector('#mapLijst .maprij.zonder.huidig') && /^Huidig/.test(d.querySelector('#mapLijst .kopbalk').textContent));
      w.eval("kiesMap('" + huis + "')"); await slaap(40); }
    d.getElementById('tab-mappen').click(); await slaap(30);
    vak.value = 'Werk'; vak.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    await kiesMapNaam(w, d, 'Werk');
    const werk = w.eval('gekozen');
    d.getElementById('tab-mappen').click(); await slaap(30);
    const koppen = () => [...d.querySelectorAll('#mapLijst .kopbalk')].map((k) => k.textContent.trim()).join('|');
    controle('Huidig met een streep in zijn kleur, daaronder de rest (Mappen, 2 dec)', /^Huidig\|Mappen/.test(koppen()) && d.querySelector('#mapLijst .maprij.huidig .nm').textContent === 'Werk', koppen());
    [...d.querySelectorAll('#mapLijst .maprij')].find((r) => r.querySelector('.nm').textContent === 'Huis').querySelector('.mapknop').click(); await slaap(50);
    controle('tik op het bolletje van Huis (met kopie): meteen Doen met de items van Huis', w.eval('gekozen') === huis && /Kraan repareren/.test(d.getElementById('doenLijst').textContent) && d.getElementById('kopNaam').textContent === 'Huis');
    d.getElementById('tab-mappen').click(); await slaap(30);
    vak.value = 'hui'; vak.dispatchEvent(new w.Event('input')); await slaap(20);
    controle('typen filtert (Gevonden)', koppen() === 'Gevonden' && [...d.querySelectorAll('#mapLijst .maprij .nm')].map((x) => x.textContent).join() === 'Huis', koppen());
    vak.value = 'WERK'; vak.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await slaap(50);
    controle('+ met een naam die al bestaat: springt ernaar in Mappen (geen tweede)', !d.getElementById('scherm-mappen').hidden && !!d.querySelector('#mapLijst .maprij.oplicht[data-id="' + werk + '"]') && w.eval('mapLijst().length') === 2);
    await kiesMapNaam(w, d, 'Werk');
    /* Bewerken: kleur en naam. */
    d.getElementById('tab-mappen').click(); await slaap(30);
    d.querySelector('#mapLijst .maprij[data-id="' + werk + '"] .nm').click(); await slaap(30);
    controle('tik op de naam: het mapscherm (terug, naam, potlood; ster in het bewerkvenster, 2 dec; Lijsten)', !d.getElementById('mapScherm').hidden && d.querySelector('#mapScherm h2').textContent === 'Werk' && !!d.querySelector('#mapScherm .terug') && !d.querySelector('#mapScherm .wdkop .ster') && !!d.querySelector('#mapScherm .wdkop .bewerk')
      && /Lijsten/.test(d.querySelector('#mapScherm .kopbalk').textContent) && w.eval('gekozen') === werk);
    d.querySelector('#mapScherm .bewerk').click(); await slaap(30);
    const k = d.getElementById('keuze');
    controle('potlood: paneel met Naam, 8 kleuren (Leisteen gekozen), Notitie, Link en een ster', !!k && k.querySelectorAll('#mapKleur button').length === 8 && k.querySelector('#mapKleur [aria-checked="true"]').getAttribute('aria-label') === 'Leisteen' && !!k.querySelector('.ster') && !!k.querySelector('#mapNotitie'));
    [...k.querySelectorAll('#mapKleur button')].find((b) => b.getAttribute('aria-label') === 'Kobalt').click();
    k.querySelector('#mapNaam').value = 'Werk BV';
    k.querySelector('#mapOpslaan').click(); await rust(2500);
    controle('na opslaan: het mapscherm toont de nieuwe naam', d.querySelector('#mapScherm h2').textContent === 'Werk BV');
    d.querySelector('#mapScherm .terug').click(); await slaap(30);
    controle('terug: weer Mappen', d.getElementById('mapScherm').hidden && !d.getElementById('scherm-mappen').hidden);
    const cw = JSON.parse(od.bestanden['doen.json'].tekst).mappen[werk];
    controle('opslaan: naam en kleur in doen.json; de kop in de kleur van de map', !d.getElementById('keuze') && cw.naam === 'Werk BV' && cw.kleur === 'kobalt' && d.getElementById('kopNaam').textContent === 'Doen', JSON.stringify(cw));
    { const kop = () => [d.getElementById('kopNaam').textContent, !d.querySelector('#kopMap svg:not(.appic)') && !!d.querySelector('#kopMap .appic'), d.getElementById('kopMap').getAttribute('aria-label') === 'Naar Lijsten', w.document.documentElement.style.getPropertyValue('--kop') + (d.querySelector('meta[name="theme-color"]').getAttribute('content') === w.document.documentElement.style.getPropertyValue('--kop') ? '' : ' statusbalk anders')].join('|');
      const inMappen = kop();
      d.getElementById('tab-instellingen').click(); await slaap(30); const inInst = kop();
      d.getElementById('kopMap').click(); await slaap(30); const naarStart = !d.getElementById('scherm-doen').hidden && w.eval('gekozen') === werk;
      const inLijsten = kop();
      controle('kop: Mappen en Instellingen "Doen", zonder pijltje (1 dec, avond); tik: naar Lijsten in de laatste map (Werk BV); Lijsten de map met pijl in zijn kleur', inMappen === 'Doen|true|true|#334E68' && inInst === inMappen && naarStart && inLijsten === 'Werk BV|true|false|#2D69EB', inMappen + ' / ' + inInst + ' / ' + inLijsten);
      d.getElementById('tab-mappen').click(); await slaap(30); }
    /* Favorieten: ster, volgorde. */
    w.eval("favorietWisselen('" + werk + "')"); await slaap(20); w.eval("favorietWisselen('" + huis + "')"); await slaap(20);
    w.eval("kiesMap('" + huis + "')"); d.getElementById('tab-mappen').click(); await slaap(30);
    controle('favorieten: blok met eigen volgorde (Werk BV 1, Huis 2); de gekozen staat onder Huidig', /^Huidig\|Favorieten/.test(koppen()) && w.eval('favorieten().map((c) => c.naam + c.fav).join()') === 'Werk BV1,Huis2', koppen() + ' ' + w.eval('favorieten().map((c) => c.naam + c.fav).join()'));
    d.querySelector('#mapLijst .volgorde').click(); await slaap(20);
    controle('Volgorde: grepen bij alle favorieten (ook de gekozen)', d.querySelectorAll('#mapLijst .greep').length === 2);
    controle('Volgorde: de greep rechts in de regel (1 dec)', [...d.querySelectorAll('#mapLijst .greep')].every((g) => g.parentNode.lastElementChild === g && g.parentNode.firstElementChild !== g));
    w.eval("favVolgordeZetten(['" + huis + "', '" + werk + "'])"); await rust(2500);
    const cs = JSON.parse(od.bestanden['doen.json'].tekst).mappen;
    controle('verslepen: fav opnieuw genummerd in doen.json', cs[huis].fav === '1' && cs[werk].fav === '2', JSON.stringify(cs));
    w.eval("favorietWisselen('" + huis + "')"); await rust(2500);
    const cs2 = JSON.parse(od.bestanden['doen.json'].tekst).mappen;
    controle('ster eraf: de rest schuift op', !cs2[huis].fav && cs2[werk].fav === '1', JSON.stringify(cs2));
    /* Een map zonder kopie op dit apparaat: offline niet, online eerst Laden. */
    const j = JSON.parse(od.bestanden['doen.json'].tekst); j.mappen.k3333 = { naam: 'Club' }; od.zet('doen.json', JSON.stringify(j));
    const fmt = /const FORMAAT = '([^']+)'/.exec(html)[1];
    od.zet('doen_k3333.json', JSON.stringify({ versie: fmt, map: { id: 'k3333', naam: 'Club' }, items: { c0001: { naam: 'Contributie' } } }));
    w.eval('planSync(0, true)'); await rust(1500);
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
    w.eval("kiesMap('k3333')"); await slaap(30);
    controle('zonder kopie en offline: niet wisselen, melding "niet beschikbaar zonder verbinding"', w.eval('gekozen') === huis && /Club is niet beschikbaar zonder verbinding/.test((d.getElementById('m-map') || {}).textContent || ''));
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
    w.eval("kiesMap('k3333')");
    controle('zonder kopie, online: eerst "Laden…"', /Laden/.test(d.getElementById('doenLijst').textContent) && d.getElementById('kopNaam').textContent === 'Club');
    await rust(2500);
    controle('… daarna de items van die map', /Contributie/.test(d.getElementById('doenLijst').textContent) && !!(await w.eval("kvLees('kopie_k3333')")));
    /* Ophalen mislukt (verbinding weg tijdens het laden): terug naar de vorige map. */
    const j2 = JSON.parse(od.bestanden['doen.json'].tekst); j2.mappen.k4444 = { naam: 'Vakantie' }; od.zet('doen.json', JSON.stringify(j2));
    od.zet('doen_k4444.json', JSON.stringify({ versie: fmt, map: { id: 'k4444', naam: 'Vakantie' }, items: {} }));
    w.eval('planSync(0, true)'); await rust(1500);
    od.netwerkFout = 5;
    w.eval("kiesMap('k4444')"); await rust(2500);
    controle('ophalen mislukt: terug naar de vorige map, met de melding', w.eval('gekozen') === 'k3333' && /Vakantie is niet beschikbaar zonder verbinding/.test((d.getElementById('m-map') || {}).textContent || ''), w.eval('gekozen'));
    od.netwerkFout = 0; w.eval('sync.mislukt = 0');
    w.close();
    /* Opnieuw openen: de gekozen map is onthouden (per apparaat). */
    const w2 = await start(od, null, idb); await rust(800);
    controle('opnieuw openen: de gekozen map is onthouden, Doen open', w2.eval('gekozen') === 'k3333' && w2.document.getElementById('kopNaam').textContent === 'Club' && !w2.document.getElementById('scherm-doen').hidden);
    w2.close();
  }

  /* 5z82. Notitie: regel bovenaan en onderaan (als thuis 5z77), plus de datum bovenaan (29 nov). */
  if (deel('5z82 notitie: datum bovenaan, regel bovenaan en onderaan (29 nov)')) {
    const odR = onedrive('actie;Bellen;notitie=nummer\nactie;Kasten;notitie=#zolder\n');
    const wR = await start(odR); await rust(1500); const dR = wR.document;
    const knop = (doel, n) => doel.querySelector('.notknop[aria-label="' + n + '"]');
    const id = (n) => wR.eval("acties.find((a) => a.naam === '" + n + "').id");
    wR.eval("actieOpenen('" + id('Bellen') + "')"); await slaap(30);
    const sch = dR.getElementById('actieScherm'), va = dR.getElementById('actieNotitie');
    controle('actie: drie notitieknoppen in de kop, direct na de wisselknop (datum, bovenaan, onderaan), alleen iconen met een label; geen label Notitie (1 dec)', [...sch.querySelectorAll('.wdkop .notknop')].map((b) => b.getAttribute('aria-label') + (b.textContent.trim() ? '!' : '')).join() === 'Datum bovenaan,Regel bovenaan,Regel onderaan'
      && sch.querySelector('.wdkop .notknoppen').previousElementSibling.id === 'actieOmzetten' && !sch.querySelector('label[for="actieNotitie"]') && !sch.querySelector('.notkop'));
    const pd = new wR.MouseEvent('mousedown', { bubbles: true, cancelable: true }); knop(sch, 'Regel onderaan').dispatchEvent(pd);
    controle('de knoppen nemen de focus niet over (mousedown tegengehouden)', pd.defaultPrevented);
    knop(sch, 'Regel onderaan').click(); await slaap(20);
    controle('onderaan: lege regel erbij, cursor erop; een lege regel alleen telt niet als wijziging', va.value === 'nummer\n' && dR.activeElement === va && va.selectionStart === va.value.length && !wR.eval('bdGewijzigd()'), JSON.stringify(va.value) + ' ' + va.selectionStart + ' ' + wR.eval('bdGewijzigd()'));
    knop(sch, 'Regel onderaan').click(); await slaap(20);
    controle('nog eens onderaan: geen tweede lege regel', va.value === 'nummer\n');
    knop(sch, 'Regel bovenaan').click(); await slaap(20);
    controle('bovenaan: nieuwe eerste regel, cursor op plek 0', va.value === '\nnummer\n' && va.selectionStart === 0 && dR.activeElement === va);
    knop(sch, 'Regel bovenaan').click(); await slaap(20);
    controle('nog eens bovenaan: geen tweede lege regel', va.value === '\nnummer\n');
    const dk = wR.eval('datumKort(new Date())');
    knop(sch, 'Datum bovenaan').click(); await slaap(20);
    controle('datum: de lege eerste regel wordt "dd-mm ", cursor erachter; dat telt wel als wijziging', /^\d\d-\d\d $/.test(dk) && va.value === dk + '\nnummer\n' && va.selectionStart === dk.length && wR.eval('bdGewijzigd()'), JSON.stringify(va.value));
    knop(sch, 'Datum bovenaan').click(); await slaap(20);
    controle('nog eens datum (nog niets getypt): geen tweede datumregel', va.value === dk + '\nnummer\n');
    va.setSelectionRange(va.value.length, va.value.length); va.value = dk + 'gebeld\nnummer\n'; va.dispatchEvent(new wR.Event('input'));
    knop(sch, 'Datum bovenaan').click(); await slaap(20);
    controle('datum na een regel met tekst: een nieuwe datumregel erboven (logboek, nieuwste bovenaan)', va.value === dk + '\n' + dk + 'gebeld\nnummer\n' && va.selectionStart === dk.length);
    dR.getElementById('actieDicht').click(); await slaap(20); { const k = dR.getElementById('keuze'); if (k) [...k.querySelectorAll('.knop')][0].click(); } await slaap(20);
    wR.eval("actieOpenen('" + id('Bellen') + "')"); await slaap(30);
    knop(dR.getElementById('actieScherm'), 'Regel onderaan').click(); knop(dR.getElementById('actieScherm'), 'Regel bovenaan').click(); await slaap(20);
    dR.getElementById('actieDicht').click(); await slaap(20);
    controle('alleen lege regels toegevoegd: sluiten zonder vraag', dR.getElementById('actieScherm').hidden && !dR.getElementById('keuze'));
    wR.eval("actieOpenen('" + id('Kasten') + "')"); await slaap(30);
    const vk = dR.getElementById('actieNotitie');
    knop(dR.getElementById('actieScherm'), 'Regel bovenaan').click(); await slaap(30);
    controle('bovenaan bij een notitie met een tag: geen "#…"-lijstje open', vk.value === '\n#zolder' && vk.selectionStart === 0 && dR.getElementById('tagLijst').hidden);
    dR.getElementById('actieDicht').click(); await slaap(20);
    const mapId = wR.eval("(() => { const id = nieuweId(); handelen([{ actie: 'nieuw', soort: 'map', b: '', id, velden: { naam: 'Huis' } }]); return id; })()"); await slaap(20);
    wR.eval("mapBewerken('" + mapId + "')"); await slaap(30);
    const kp = dR.getElementById('keuze');
    controle('mappaneel (2 dec, middag): geen notitieknoppen; als titel het mapicoon (geen knop), "Map" voor de schermlezer', !!kp && !kp.querySelector('.notknop') && !!kp.querySelector('.kop h3 .paneelic svg.mapic') && kp.querySelector('.kop h3 .vh').textContent === 'Map' && !kp.querySelector('.kop h3 button'));
    wR.eval('sluitKeuze()'); wR.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lp001', velden: { naam: 'Tuin' } }], '" + mapId + "'))"); await slaap(20);
    { const m = wR.eval("modellen.has('" + mapId + "')"); if (m) { wR.eval("lijstBewerken('lp001', '" + mapId + "')"); await slaap(30);
      const kl = dR.getElementById('keuze'); controle('lijstpaneel: als titel het lijsticoon, "Lijst" voor de schermlezer', !!kl && !!kl.querySelector('.kop h3 .paneelic svg.lijstic') && kl.querySelector('.kop h3 .vh').textContent === 'Lijst'); } }
    wR.close();
  }

  /* 5z83. Stap 8: lijsten, notities, Zonder map, Gedaan, volgorde. */
  if (deel('5z83 lijsten: blokken, notities, Gedaan, volgorde (stap 8)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const mapStand = d.getElementById('mapTekst');
    d.getElementById('kopMap').click(); await slaap(30);
    mapStand.value = 'Huis'; mapStand.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const vak = d.getElementById('doenTekst');
    /* + voegt meteen een actie toe (2 dec laat); een notitie via actieToevoegen('notitie') (in de app: omzetten in het bewerkscherm). */
    const tik = async (tekst, soort) => { vak.focus(); vak.value = tekst; vak.dispatchEvent(new w.Event('input')); await slaap(10); if (soort === 'notitie') w.eval("actieToevoegen('notitie')"); else d.getElementById('doenPlus').click(); await slaap(30); return true; };
    vak.focus(); vak.value = 'Tuin'; vak.dispatchEvent(new w.Event('input')); await slaap(10);
    controle('Lijsten, typen: alleen zoeken, geen keuze boven de balk (1 dec, avond)', d.getElementById('tagLijst').hidden);
    /* Een lijst maken: in het mapscherm (Mappen, tik op de map). */
    const nieuweLijst = async (naam) => { d.getElementById('tab-mappen').click(); await slaap(20); w.eval('mapOpenen(gekozen)'); await slaap(20);
      const mv = d.getElementById('mapTekst'); mv.focus(); mv.value = naam; mv.dispatchEvent(new w.Event('input')); await slaap(10); d.getElementById('mapPlus').click(); await slaap(10);
      const o = [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'lijst'); o.click(); await slaap(30);
      d.getElementById('tab-doen').click(); await slaap(30); };
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur();
    await nieuweLijst('Tuin');
    w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    const blokken = () => [...d.querySelectorAll('#doenLijst .blok')].map((s) => s.dataset.blok + '=' + (s.querySelector('.kopnaam, .lijstnaam') ? s.querySelector('.kopnaam, .lijstnaam').textContent : '')).join('|');
    const lijstId = w.eval("Array.from(hm().lijsten.keys())[0]");
    controle('nieuwe lijst: leeg blok Tuin; Lijst? leeg niet (1 dec); Zonder map staat niet bij een gekozen map (29 nov)', blokken() === 'lijst:' + lijstId + '=Tuin' && !d.querySelector('[data-blok="zonder"]'), blokken());
    await tik('Maten schuur', 'notitie');
    vak.value = 'Gras maaien'; vak.dispatchEvent(new w.Event('input')); w.eval('actieToevoegen()'); await slaap(30);
    const rij = (n) => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === n);
    controle('notitie: blaadje in plaats van rondje, in Zonder lijst; + standaard = actie', !!rij('Maten schuur') && !!rij('Maten schuur').querySelector('.blaadje') && !rij('Maten schuur').querySelector('.rondje') && !!rij('Gras maaien').querySelector('.rondje')
      && !!d.querySelector('[data-blok="lijst:"] .actierij[data-id="' + rij('Maten schuur').dataset.id + '"]'), blokken());
    controle('alles klappen: in de standaardstand het icoon voor alles dicht (pijlen naar elkaar toe; 1 dec)', d.getElementById('allesKlappen').getAttribute('aria-label') === 'Alles dichtklappen' && !!d.querySelector('#allesKlappen path[d="M7 4l5 5 5-5M7 20l5-5 5 5"]'));
    controle('alles klappen: op de eerste kop, alleen daar', d.querySelectorAll('#allesKlappen').length === 1 && !!d.querySelector('#doenLijst .blok:first-of-type .kopbalk #allesKlappen'), [...d.querySelectorAll('#doenLijst > *')].map((x) => x.tagName + '.' + x.className + (x.querySelector('#allesKlappen') ? '*' : '')).join());
    rij('Maten schuur').querySelector('.blaadje').click(); await slaap(20);
    controle('tik op het blaadje: leesvenster', !!d.getElementById('keuze') && /Maten schuur/.test(d.getElementById('keuze').getAttribute('aria-label')));
    d.querySelector('#keuze .kruis').click(); await slaap(20);
    rij('Maten schuur').querySelector('.tekst').click(); await slaap(30);
    controle('tik op de naam: editor met kop Notitie, zonder Wanneer en Herhalen', d.querySelector('#actieScherm h2').textContent === 'Notitie' && d.getElementById('wanneerVeld').hidden && d.getElementById('herhaalVeld').hidden);
    d.getElementById('actieDicht').click(); await slaap(30);
    const gras = w.eval("acties.find((a) => a.naam === 'Gras maaien').id");
    w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: '" + gras + "', veld: 'lijst', oud: '', nieuw: '" + lijstId + "' }, { actie: 'zet', soort: 'item', id: '" + gras + "', veld: 'datum', oud: '', nieuw: datumTekst(new Date()) }, { actie: 'zet', soort: 'item', id: '" + gras + "', veld: 'herhaal', oud: '', nieuw: 'week' }], gekozen))"); await slaap(30);
    controle('item in een lijst: in dat blok, met het aantal in de kop', !!d.querySelector('[data-blok="lijst:' + lijstId + '"] .actierij[data-id="' + gras + '"]') && d.querySelector('[data-blok="lijst:' + lijstId + '"] .tal').textContent === '1');
    rij('Gras maaien').querySelector('.rondje').click(); await slaap(1700);
    const kopie = w.eval("acties.find((a) => a.naam === 'Gras maaien' && a.van) ? acties.find((a) => a.naam === 'Gras maaien' && a.van).id : ''");
    controle('herhalend afvinken: schuift door en laat een gedane kopie achter in Gedaan (dicht)', !!kopie && /Gedaan\s*1/.test(d.getElementById('gedaan').textContent) && !d.querySelector('#gedaan .actierij'), blokken());
    d.querySelector('#gedaan .kopbalk .klappijl').click(); await slaap(20);
    d.querySelector('#gedaan .actierij[data-id="' + kopie + '"] .rondje').click(); await slaap(30);
    controle('kopie terugtikken: herhalende weer op vandaag, kopie weg', !w.eval("hm().items.has('" + kopie + "')") && w.eval("hm().items.get('" + gras + "').datum") === w.eval('datumTekst(new Date())') && !d.getElementById('gedaan'));
    w.eval("actieAfvinken(acties.find((a) => a.naam === 'Gras maaien'))"); await slaap(1700);
    d.getElementById('gedaanNaarArchief').click(); await slaap(30);
    const laatste = () => [...d.querySelectorAll('#meldingen .melding')].pop();
    controle('Gedaan leegmaken: weg, met Ongedaan maken', !d.getElementById('gedaan') && !!laatste());
    [...laatste().querySelectorAll('.knop')].find((b) => b.textContent === 'Ongedaan maken').click(); await slaap(30);
    controle('Ongedaan maken: Gedaan weer terug', !!d.getElementById('gedaan'));
    await nieuweLijst('Klussen');
    controle('Lijsten: geen regel met aantallen en Volgorde meer (29 nov)', !d.querySelector('.doenregel') && !d.querySelector('#doenLijst #lijstVolgorde'));
    w.eval('mapOpenen(gekozen)'); await slaap(30);
    const vrijen = () => [...d.querySelectorAll('#mapScherm .maprij .nm')].map((x) => x.textContent).join();
    controle('mapscherm: elke lijst een knop met aantal en pijl (30 nov), op naam (1 dec), zonder grepen en zonder potlood; zonder favorieten geen Volgorde', vrijen() === 'Klussen,Tuin' && !d.querySelector('#mapScherm .greep') && !d.querySelector('#mapScherm .maprij .bewerk')
      && [...d.querySelectorAll('#mapScherm .maprij')].every((r) => r.tagName === 'BUTTON' && !!r.querySelector('.lijsttal') && !!r.querySelector('.naar')) && !d.getElementById('lijstVolgorde'), vrijen());
    const potlood = async () => { d.querySelector('#mapScherm .maprij[data-id="' + lijstId + '"]').click(); await slaap(20); d.querySelector('#mapScherm .wdkop .bewerk').click(); await slaap(20); };
    await potlood();
    const naam = d.getElementById('lijstNaam'); naam.value = 'Klussen'; d.getElementById('lijstOpslaan').click(); await slaap(20);
    controle('hernoemen naar een bestaande naam: geweigerd, fout in het paneel', !!d.querySelector('#keuze #m-paneelfout') && w.eval("hm().lijsten.get('" + lijstId + "').naam") === 'Tuin');
    naam.value = 'Tuin en erf'; d.getElementById('lijstOpslaan').click(); await slaap(20);
    controle('hernoemen: de kop van het lijstscherm volgt', d.querySelector('#mapScherm .wdkop h2 .nm').textContent === 'Tuin en erf');
    d.querySelector('#mapScherm .wdkop .terug').click(); await slaap(20);
    controle('hernoemen', vrijen() === 'Klussen,Tuin en erf', vrijen());
    await potlood();
    d.querySelector('#keuze .prul').click(); await slaap(30);
    controle('verwijderen: het lijstscherm sluit; lijst weg, Gras maaien zonder lijst, melding met Ongedaan maken', vrijen() === 'Klussen' && !w.eval("hm().items.get('" + gras + "').lijst") && /zonder lijst/.test(laatste().textContent), vrijen());
    [...laatste().querySelectorAll('.knop')].find((b) => b.textContent === 'Ongedaan maken').click(); await slaap(30);
    controle('Ongedaan maken: lijst op zijn plek terug en het item er weer in', vrijen() === 'Klussen,Tuin en erf' && w.eval("hm().items.get('" + gras + "').lijst") === lijstId, vrijen());
    w.eval('mapSluiten()'); await slaap(20);
    w.eval("const m = hm(); for (let i = 0; i < 60; i++) pasToe(m, { actie: 'nieuw', soort: 'item', id: 'x' + String(1000 + i), velden: { naam: 'Ding ' + (100 + i) } }); afgeleid(); tekenDoen()"); await slaap(30);
    const zl = d.querySelector('[data-blok="lijst:"]');
    controle('per 50: Toon meer (nog n)', zl.querySelectorAll('.actierij').length === 50 && /Toon meer \(nog \d+\)/.test(zl.querySelector('.meerb').textContent), zl.querySelectorAll('.actierij').length + '');
    w.eval("const m = hm(); pasToe(m, { actie: 'zet', soort: 'item', id: 'x1003', veld: 'prio', oud: '', nieuw: 'hoog' }); afgeleid(); tekenDoen()"); await slaap(30);
    const zicht = () => [...d.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.textContent).join();
    w.eval("actieAfvinken(acties.find((a) => a.naam === 'Ding 101'))"); await slaap(1700);
    const afDicht = () => w.eval("doen.dicht.has('gedaan')");
    w.eval("doen.dicht = new Set(['gedaan']); tekenDoen()"); await slaap(20);
    controle('standaard: Gedaan dicht, de rest open', afDicht() && !!d.querySelector('[data-blok="lijst:"] .actierij'), w.eval("JSON.stringify([...doen.dicht])") + ' ' + !!d.getElementById('gedaan'));
    d.getElementById('allesKlappen').click(); await slaap(20);
    controle('klapknop, eerste tik: alles dicht, ook Gedaan; geen halve stand (1 dec)', !d.querySelector('#doenLijst .actierij') && afDicht() && !w.eval("[...doen.dicht].some((k) => k.startsWith('ster:'))")
      && d.getElementById('allesKlappen').getAttribute('aria-label') === 'Alles openklappen' && !!d.querySelector('#allesKlappen path[d="M7 9l5-5 5 5M7 15l5 5 5-5"]'), w.eval("JSON.stringify([...doen.dicht])") + ' ' + d.querySelectorAll('#doenLijst .actierij').length);
    d.getElementById('allesKlappen').click(); await slaap(20);
    controle('klapknop, tweede tik: alles open behalve Gedaan; icoon weer alles dicht', !!d.querySelector('[data-blok="lijst:"] .actierij') && afDicht() && !d.querySelector('#gedaan .actierij') && d.getElementById('allesKlappen').getAttribute('aria-label') === 'Alles dichtklappen');
    d.querySelector('#gedaan .kopbalk .klappijl').click(); await slaap(20);
    controle('Gedaan met de hand open: geen standaardstand meer, de knop zet terug naar standaard', d.getElementById('allesKlappen').getAttribute('aria-label') === 'Alles openklappen');
    d.getElementById('allesKlappen').click(); await slaap(20);
    controle('klapknop: terug naar de standaard (Gedaan weer dicht)', afDicht() && !!d.querySelector('#doenLijst .actierij'));
    w.eval("doen.dicht.add('ster:lijst:'); keuzeBewaren('doenDicht')"); await slaap(50);
    w.eval("KEUZES.doenDicht.lees(['ster:lijst:', 'gedaan'])");
    controle('oude ster:-sleutels worden bij het lezen weggelaten', w.eval("JSON.stringify([...doen.dicht])") === '["gedaan"]', w.eval("JSON.stringify([...doen.dicht])"));
    w.eval("tekenDoen()"); await slaap(20);
    w.eval('mapBewerken(gekozen)'); await slaap(20);
    d.getElementById('mapNaam').value = '#Huis'; d.getElementById('mapOpslaan').click(); await slaap(20);
    controle('map bewerken: een foute naam geeft een fout in het paneel (stap 7 liep hier vast)', !!d.querySelector('#keuze #m-paneelfout') && !!d.getElementById('keuze'));
    w.close();
  }

  /* 5z84. Stap 9: Lijst-veld en omzetten in het bewerkscherm. */
  if (deel('5z84 bewerkscherm: Lijst-veld en omzetten (stap 9)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    d.getElementById('kopMap').click(); await slaap(30);
    const mapStand = d.getElementById('mapTekst'); mapStand.value = 'Huis'; mapStand.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const v = w.eval('datumTekst(new Date())');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Gras maaien', datum: '" + v + "', herhaal: 'week' } }," +
      "{ actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Lamp', klaar: '" + v + "T09:00' } }, { actie: 'nieuw', soort: 'item', id: 'i3333', velden: { naam: 'Maten', soort: 'notitie' } }], gekozen))"); await slaap(30);
    const rec = (id) => w.eval("JSON.stringify(recordNaarJson('item', hm().items.get('" + id + "')))");
    const huisId = w.eval('gekozen');
    w.eval("kiesMap('')"); await slaap(30);
    const losId = w.eval("acties.find((a) => a.naam === 'Los').id");
    w.eval("actieOpenen('" + losId + "')"); await slaap(30);
    controle('Zonder map: Map-veld "Geen", geen Lijst-veld (stap 10)', d.querySelector('#actieMap .nm').textContent === 'Map?' && d.getElementById('lijstVeld').hidden);
    d.getElementById('actieDicht').click(); await slaap(30);
    w.eval("kiesMap('" + huisId + "')"); await slaap(30);
    w.eval("actieOpenen('i1111')"); await slaap(30);
    const velden = [...d.querySelectorAll('#actieScherm .veld')].map((x) => { const l = x.querySelector(':scope > label, :scope > .label2, :scope > .vh'); return l ? l.textContent + (l.classList.contains('vh') ? '' : '!') : ''; }).join();
    controle('velden: geen zichtbare labels meer (1 dec); Wanneer, Herhalen, Link, Lijst en Map alleen voor de schermlezer; Lijst toont Geen (grijs)', velden === ',,,Wanneer,Herhalen,Link,Lijst,Map' && d.getElementById('actieNaam').getAttribute('aria-label') === 'Naam' && d.querySelector('#actieLijst .nm').textContent === 'Lijst?' && d.querySelector('#actieLijst .nm').classList.contains('grijs'), velden);
    controle('omzetknop naast de prullenbak: Omzetten naar notitie', d.getElementById('actieOmzetten').getAttribute('aria-label') === 'Omzetten naar notitie' && !d.getElementById('actieOmzetten').closest('[hidden]'));
    d.getElementById('actieLijst').click(); await slaap(20);
    const opts = () => [...d.querySelectorAll('#keuze .optie')].filter((o) => !o.hidden).map((o) => o.textContent).join();
    controle('paneel "Welke lijst?": Geen bovenaan, dan de lijsten; zoekvak onderaan', d.getElementById('keuze').getAttribute('aria-label') === 'Welke lijst?' && opts() === 'Lijst?,Tuin' && !!d.querySelector('#keuze .zoek input'), opts());
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent === 'Tuin').click(); await slaap(20);
    controle('kiezen: veld toont Tuin, telt als wijziging, nog niet opgeslagen', d.querySelector('#actieLijst .nm').textContent === 'Tuin' && w.eval('bdGewijzigd()') && !/lijst/.test(rec('i1111')));
    d.getElementById('actieOpslaan').click(); await slaap(30);
    controle('Opslaan: item in Tuin, in dat blok', JSON.parse(rec('i1111')).lijst === 'l1111' && !!d.querySelector('[data-blok="lijst:l1111"] .actierij[data-id="i1111"]'));
    w.eval("actieOpenen('i1111')"); await slaap(30);
    d.getElementById('actieLijst').click(); await slaap(20);
    const zi = d.querySelector('#keuze .zoek input'); zi.value = 'tu'; zi.dispatchEvent(new w.Event('input')); await slaap(10);
    controle('zoeken in het paneel filtert', opts() === 'Tuin', opts());
    zi.value = 'Schuur'; zi.dispatchEvent(new w.Event('input')); d.querySelector('#keuze .zoek .plusknop').click(); await slaap(30);
    const lijstNaam = (n) => w.eval("!!Array.from(hm().lijsten.values()).find((l) => l.naam === " + JSON.stringify(n) + ")");
    controle('nieuwe naam: gekozen in het veld, maar nog geen lijst (pas bij Opslaan)', d.querySelector('#actieLijst .nm').textContent === 'Schuur' && !d.getElementById('keuze') && !lijstNaam('Schuur'));
    d.getElementById('actieLijst').click(); await slaap(20);
    controle('paneel opnieuw: de nieuwe staat erbij en is gekozen', opts() === 'Lijst?,Tuin,Schuur' && /Schuur/.test(d.querySelector('#keuze .optie.actief').textContent), opts());
    const zi2 = d.querySelector('#keuze .zoek input'); zi2.value = 'tuin'; zi2.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' })); await slaap(20);
    controle('bestaande naam intypen kiest die (geen dubbele lijst)', d.querySelector('#actieLijst .nm').textContent === 'Tuin' && w.eval('hm().lijsten.size') === 1);
    d.getElementById('actieLijst').click(); await slaap(20);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent === 'Schuur').click(); await slaap(20);
    d.getElementById('actieDicht').click(); await slaap(20);
    [...d.getElementById('keuze').querySelectorAll('.knop')][0].click(); await slaap(30);
    controle('weggooien laat geen lege lijst achter', d.getElementById('actieScherm').hidden && !lijstNaam('Schuur') && w.eval('hm().lijsten.size') === 1);
    w.eval("actieOpenen('i1111')"); await slaap(30);
    d.getElementById('actieLijst').click(); await slaap(20);
    const zi3 = d.querySelector('#keuze .zoek input'); zi3.value = 'Schuur'; zi3.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' })); await slaap(20);
    d.getElementById('actieOpslaan').click(); await slaap(30);
    const schuur = w.eval("(Array.from(hm().lijsten.values()).find((l) => l.naam === 'Schuur') || {}).id || ''");
    controle('Opslaan: de lijst bestaat nu en het item staat erin', !!schuur && JSON.parse(rec('i1111')).lijst === schuur && !!d.querySelector('[data-blok="lijst:' + schuur + '"] .actierij[data-id="i1111"]'));
    w.eval("actieOpenen('i1111')"); await slaap(30);
    d.getElementById('actieLijst').click(); await slaap(20);
    const zi4 = d.querySelector('#keuze .zoek input'); zi4.value = 'Hok'; zi4.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' })); await slaap(20);
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l9999', velden: { naam: 'Hok' } }], gekozen))"); await slaap(20);
    d.getElementById('actieOpslaan').click(); await slaap(30);
    controle('intussen elders een lijst met die naam: die wordt gebruikt, geen tweede', JSON.parse(rec('i1111')).lijst === 'l9999' && w.eval("Array.from(hm().lijsten.values()).filter((l) => l.naam === 'Hok').length") === 1);
    w.eval("actieOpenen('i1111')"); await slaap(30);
    d.getElementById('actieLijst').click(); await slaap(20);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent === 'Tuin').click(); await slaap(20);
    d.getElementById('actieOmzetten').click(); await slaap(20);
    controle('omzetten: kop Notitie, Wanneer en Herhalen weg, knop wordt Omzetten naar actie', d.getElementById('actieKop').textContent === 'Notitie' && d.getElementById('wanneerVeld').hidden && d.getElementById('herhaalVeld').hidden && d.getElementById('actieOmzetten').getAttribute('aria-label') === 'Omzetten naar actie' && w.eval('bdGewijzigd()'));
    d.getElementById('actieOmzetten').click(); await slaap(20);
    controle('nog een keer: weer Actie met Wanneer en Herhalen zoals ze waren', d.getElementById('actieKop').textContent === 'Actie' && !d.getElementById('wanneerVeld').hidden && !d.getElementById('herhaalVeld').hidden && d.querySelector('#wanneerSoort [role="radio"][aria-checked="true"]').textContent === 'Dag');
    d.getElementById('actieOmzetten').click(); await slaap(20);
    d.getElementById('actieOpslaan').click(); await slaap(30);
    const r1 = JSON.parse(rec('i1111'));
    controle('Opslaan als notitie: soort notitie, datum en herhalen weg, melding met Ongedaan maken', r1.soort === 'notitie' && !r1.datum && !r1.herhaal && r1.lijst === 'l1111' && /is nu een notitie/.test(d.querySelector('#meldingen .melding').textContent)
      && !!d.querySelector('[data-blok="lijst:l1111"] .notitierij[data-id="i1111"]'), JSON.stringify(r1));
    [...d.querySelectorAll('#meldingen .melding .knop')].find((b) => b.textContent === 'Ongedaan maken').click(); await slaap(30);
    const r2 = JSON.parse(rec('i1111'));
    controle('Ongedaan maken: weer een actie met datum en herhalen', !r2.soort && r2.datum === v && r2.herhaal === 'week', JSON.stringify(r2));
    w.eval("actieOpenen('i2222')"); await slaap(30);
    d.getElementById('actieOmzetten').click(); d.getElementById('actieOpslaan').click(); await slaap(30);
    const r3 = JSON.parse(rec('i2222'));
    controle('gedane actie omzetten: notitie, niet meer gedaan, weer in de lijst', r3.soort === 'notitie' && !r3.klaar && !!d.querySelector('.notitierij[data-id="i2222"]') && /is nu een notitie/.test(d.getElementById('meldingen').textContent), JSON.stringify(r3) + !!d.querySelector('.notitierij[data-id="i2222"]') + d.getElementById('meldingen').textContent);
    w.eval("actieOpenen('i3333')"); await slaap(30);
    controle('notitie: knop Omzetten naar actie', d.getElementById('actieOmzetten').getAttribute('aria-label') === 'Omzetten naar actie' && d.getElementById('wanneerVeld').hidden);
    d.getElementById('actieOmzetten').click(); await slaap(20);
    controle('omzetten alleen: telt als wijziging (sluiten vraagt eerst)', (d.getElementById('actieDicht').click(), !!d.getElementById('keuze') && !d.getElementById('actieScherm').hidden));
    d.querySelector('#keuze .kruis').click(); await slaap(20);
    controle('notitie omzetten: Wanneer verschijnt zonder periode (geen n.v.t. meer)', !d.getElementById('wanneerVeld').hidden && !d.querySelector('#wanneerSoort [role="radio"][aria-checked="true"]'));
    d.getElementById('actieOpslaan').click(); await slaap(30);
    const r4 = JSON.parse(rec('i3333'));
    controle('Opslaan: open actie zonder datum, met rondje', !r4.soort && !r4.datum && !!d.querySelector('.actierij[data-id="i3333"] .rondje'), JSON.stringify(r4));
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'k1111', velden: { naam: 'Gras maaien', datum: '" + v + "', klaar: '" + v + "T10:00', van: 'i1111' } }], gekozen))"); await slaap(20);
    w.eval("actieOpenen('k1111')"); await slaap(30);
    d.getElementById('actieOmzetten').click(); d.getElementById('actieNaam').value = 'Gras notitie'; d.getElementById('actieNaam').dispatchEvent(new w.Event('input')); d.getElementById('actieOpslaan').click(); await slaap(30);
    const r5 = JSON.parse(rec('k1111'));
    controle('kopie van een herhalende omzetten: geen verwijzing meer, niet gedaan, geen datum', r5.soort === 'notitie' && !r5.van && !r5.klaar && !r5.datum, JSON.stringify(r5));
    /* Bewerkscherm open terwijl het item elders verandert: wat je niet aanraakte volgt, wat je wel veranderde blijft. */
    w.eval("actieOpenen('i1111')"); await slaap(30);
    const nv = d.getElementById('actieNotitie'); nv.value = 'mijn notitie'; nv.dispatchEvent(new w.Event('input'));
    w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'i1111', veld: 'naam', oud: 'Gras maaien', nieuw: 'Gazon maaien' }, { actie: 'zet', soort: 'item', id: 'i1111', veld: 'notitie', oud: '', nieuw: 'van elders' }," +
      "{ actie: 'zet', soort: 'item', id: 'i1111', veld: 'lijst', oud: 'l1111', nieuw: '' }], gekozen))"); await slaap(30);
    controle('intussen gewijzigd: naam en lijst volgen, je eigen notitie blijft', d.getElementById('actieNaam').value === 'Gazon maaien' && nv.value === 'mijn notitie' && d.querySelector('#actieLijst .nm').textContent === 'Lijst?',
      [d.getElementById('actieNaam').value, nv.value, d.querySelector('#actieLijst .nm').textContent].join('|'));
    d.getElementById('actieOpslaan').click(); await slaap(30);
    const r6 = JSON.parse(rec('i1111'));
    controle('daarna Opslaan: de naam van elders blijft, jouw notitie wint (geen terugdraaien)', r6.naam === 'Gazon maaien' && r6.notitie === 'mijn notitie' && !r6.lijst, JSON.stringify(r6));
    w.close();
  }

  /* 5z85. Stap 10: verplaatsen naar een andere map (§4.5). */
  if (deel('5z85 verplaatsen naar een andere map (stap 10)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis'), werk = await maak('Werk');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'w1111', velden: { naam: 'Bellen' } }], '" + werk + "'))");
    w.eval("kiesMap('" + huis + "')"); await slaap(30);
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Gras maaien', lijst: 'l1111', notitie: 'kort' } }," +
      "{ actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Lamp', klaar: '2026-11-28T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'i3333', velden: { naam: 'Bellen' } }], '" + huis + "'))");
    await rust(2500);
    const inBestand = (b, id) => { const f = od.bestanden[b ? 'doen_' + b + '.json' : 'doen.json']; return !!f && !!JSON.parse(f.tekst).items[id]; };
    const opts = () => [...d.querySelectorAll('#keuze .opties > *')].map((o) => (o.classList.contains('optie') ? '' : '#') + o.textContent.trim()).join();
    w.eval("actieOpenen('i1111')"); await slaap(30);
    controle('Map-veld: Huis met een gevuld mapicoon in de kleur', d.querySelector('#actieMap .nm').textContent === 'Huis' && !!d.querySelector('#actieMap .mapic') && d.querySelector('#actieMap .mapic').getAttribute('fill') === w.eval("kleurVan(model.mappen.get('" + huis + "'))"));
    d.getElementById('actieMap').click(); await slaap(20);
    controle('paneel "Welke map?": Geen bovenaan, dan de mappen', d.getElementById('keuze').getAttribute('aria-label') === 'Welke map?' && opts() === 'Map?,#Mappen,Huis,Werk', opts());
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === 'Werk').click(); await slaap(30);
    await w.eval("mapVeldZetten('" + huis + "')"); await slaap(20);
    controle('terug naar de eigen map: de eigen lijst weer (Tuin), geen wijziging', d.querySelector('#actieLijst .nm').textContent === 'Tuin' && !w.eval('bdGewijzigd()'));
    await w.eval("mapVeldZetten('" + werk + "')"); await slaap(20);
    controle('andere map: Lijst wordt Geen', d.querySelector('#actieMap .nm').textContent === 'Werk' && d.querySelector('#actieLijst .nm').textContent === 'Lijst?' && w.eval('bdGewijzigd()'));
    d.getElementById('actieOpslaan').click(); await slaap(30);
    controle('Opslaan: weg uit Huis, in Werk (zonder lijst, met notitie en ontv); melding met Ongedaan maken', !w.eval("modelVan('" + huis + "').items.has('i1111')") && w.eval("modelVan('" + werk + "').items.get('i1111').notitie") === 'kort'
      && !w.eval("modelVan('" + werk + "').items.get('i1111').lijst") && !!w.eval("modelVan('" + werk + "').items.get('i1111').ontv") && /Gras maaien staat nu in Werk/.test(d.getElementById('meldingen').textContent) && !d.querySelector('#doenLijst .actierij[data-id="i1111"]'));
    [...d.querySelectorAll('#meldingen .melding .knop')].find((b) => b.textContent === 'Ongedaan maken').click(); await slaap(30);
    controle('Ongedaan maken: terug in Huis, in Tuin', w.eval("modelVan('" + huis + "').items.get('i1111').lijst") === 'l1111' && !w.eval("modelVan('" + werk + "').items.has('i1111')") && !!d.querySelector('#doenLijst .actierij[data-id="i1111"]'));
    await rust(2500); await rust(2500);
    controle('in OneDrive: in Huis, niet in Werk; wachtrij leeg', inBestand(huis, 'i1111') && !inBestand(werk, 'i1111') && w.eval('wachtrij.length') === 0, w.eval('JSON.stringify(wachtrij)'));
    /* Dubbele naam in het doel: de herkomst erbij, "Bellen [Huis]" (besloten 29 nov). */
    w.eval("actieOpenen('i3333')"); await slaap(30);
    await w.eval("mapVeldZetten('" + werk + "')"); await slaap(20);
    d.getElementById('actieOpslaan').click(); await slaap(30);
    controle('dubbele naam in de andere map: verplaatst als "Bellen [Huis]", melding noemt het', d.getElementById('actieScherm').hidden && w.eval("modelVan('" + werk + "').items.get('i3333').naam") === 'Bellen [Huis]'
      && /Bellen staat nu in Werk als Bellen \[Huis\]/.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    [...d.querySelectorAll('#meldingen .melding .knop')].filter((b) => b.textContent === 'Ongedaan maken').pop().click(); await slaap(30);
    controle('Ongedaan maken: weer "Bellen" in Huis', w.eval("modelVan('" + huis + "').items.get('i3333').naam") === 'Bellen' && !w.eval("modelVan('" + werk + "').items.has('i3333')"));
    controle('vrije naam: [Huis 2] als [Huis] ook bezet is; uit Zonder map [Map?]', w.eval("vrijeNaam('Bellen', new Map([['x', { id: 'x', naam: 'Bellen' }], ['y', { id: 'y', naam: 'Bellen [Huis]' }]]), '', 'Huis') + '|' + vrijeNaam('Bellen', new Map([['x', { id: 'x', naam: 'Bellen' }]]), '', herkomstVan(''))") === 'Bellen [Huis 2]|Bellen [Map?]');
    await rust(2500); await rust(2500);
    /* Gedaan naar Geen (doen.json). */
    w.eval("actieOpenen('i2222')"); await slaap(30);
    await w.eval("mapVeldZetten('')"); await slaap(20);
    controle('Geen: Lijst-veld weg', d.getElementById('lijstVeld').hidden && d.querySelector('#actieMap .nm').textContent === 'Map?');
    d.getElementById('actieOpslaan').click(); await rust(2500);
    controle('gedane actie naar Zonder map: in doen.json, nog gedaan (A); weg uit Huis', inBestand('', 'i2222') && JSON.parse(od.bestanden['doen.json'].tekst).items.i2222.klaar === '2026-11-28T10:00' && !inBestand(huis, 'i2222'));
    /* Vertrek wacht op ontvang: Huis staat eerder in de wachtrij, het schrijven naar Werk mislukt. */
    w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'i3333', veld: 'notitie', oud: '', nieuw: 'eerst' }], '" + huis + "'))");
    od.weigerPut = (n) => n === 'doen_' + werk + '.json';
    w.eval("actieOpenen('i1111')"); await slaap(30);
    await w.eval("mapVeldZetten('" + werk + "')"); d.getElementById('actieOpslaan').click(); await rust(2500);
    controle('schrijven naar Werk mislukt: Huis is wel geschreven maar zonder vertrek; het item staat nog in Huis', inBestand(huis, 'i1111') && JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).items.i3333.notitie === 'eerst' && !inBestand(werk, 'i1111')
      && w.eval("wachtrij.map((h) => h.actie).join()") === 'ontvang,vertrek', w.eval("wachtrij.map((h) => h.actie).join()"));
    od.weigerPut = null;
    w.eval('planSync(0, true)'); await rust(3000);
    controle('daarna: eerst in Werk, dan weg uit Huis; wachtrij leeg', inBestand(werk, 'i1111') && !inBestand(huis, 'i1111') && w.eval('wachtrij.length') === 0, w.eval("wachtrij.map((h) => h.actie).join()"));
    /* Ontvang vervalt in OneDrive (intussen daar dezelfde naam): het vertrek vervalt ook, het item blijft. */
    w.eval("kiesMap('" + werk + "')"); await rust(2500);
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'w2222', velden: { naam: 'Kopiëren' } }], '" + werk + "'))"); await rust(2500);
    od.botsBijVolgendePut = null;
    const hz = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst); hz.items.h9999 = { naam: 'Kopiëren' }; od.zet('doen_' + huis + '.json', JSON.stringify(hz));
    w.eval("actieOpenen('w2222')"); await slaap(30);
    await w.eval("mapVeldZetten('" + huis + "')"); d.getElementById('actieOpslaan').click(); await rust(3500);
    controle('ontvang vervalt (naam intussen bezet in Huis): vertrek vervalt ook, het item blijft in Werk', inBestand(werk, 'w2222') && !inBestand(huis, 'w2222') && w.eval('wachtrij.length') === 0 && w.eval("modelVan('" + werk + "').items.has('w2222')"),
      w.eval("wachtrij.map((h) => h.actie).join()"));
    /* Geen kopie van het doel hier: offline niet; online eerst ophalen. */
    w.eval("kopieen.delete('" + huis + "'); modellen.delete('" + huis + "')");
    w.eval("actieOpenen('w1111')"); await slaap(30);
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
    await w.eval("mapVeldZetten('" + huis + "')"); await slaap(20);
    controle('zonder kopie en offline: niet te kiezen, melding', d.querySelector('#actieMap .nm').textContent === 'Werk' && /Huis is niet beschikbaar zonder verbinding/.test(d.getElementById('meldingen').textContent));
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
    await w.eval("mapVeldZetten('" + huis + "')"); await slaap(20);
    controle('zonder kopie en online: eerst opgehaald, dan gekozen', d.querySelector('#actieMap .nm').textContent === 'Huis' && !!w.eval("kopieVan('" + huis + "')"), [d.querySelector('#actieMap .nm').textContent, !!w.eval("kopieVan('" + huis + "')"), w.eval('sync.rondes'), w.eval('sync.offline'), w.eval('sync.fout'), d.getElementById('meldingen').textContent].join('|'));
    d.getElementById('actieDicht').click(); await slaap(20); [...d.getElementById('keuze').querySelectorAll('.knop')][0].click(); await slaap(20);
    /* Dubbele id (een ander apparaat bleef halverwege): de oudste weg, met een regel in het logboek. */
    const hz2 = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst); hz2.items.w1111 = { naam: 'Bellen oud' }; od.zet('doen_' + huis + '.json', JSON.stringify(hz2));
    const wz = JSON.parse(od.bestanden['doen_' + werk + '.json'].tekst); wz.items.w1111.ontv = '2026-11-29T16:00'; od.zet('doen_' + werk + '.json', JSON.stringify(wz));
    w.eval("kiesMap('" + huis + "')"); await rust(3000); w.eval("kiesMap('" + werk + "')"); await rust(3000); await rust(3000);
    controle('dubbele id: weg uit het bestand met de oudste (Huis), blijft in Werk; in het logboek', !inBestand(huis, 'w1111') && inBestand(werk, 'w1111') && /Bellen oud: stond in/.test(JSON.stringify(await w.eval("kvGet('logboek')"))),
      [inBestand(huis, 'w1111'), inBestand(werk, 'w1111')].join());
    w.close();
  }

  /* 5z86. Herhalen elk half jaar (29 nov, als thuis 1352909-005). */
  if (deel('5z86 herhalen elk half jaar')) {
    const od = onedrive('actie;Filter vervangen;datum=2027-03-05\nactie;Dakgoot;datum=2027-03\nactie;Week;datum=2027-W10\nactie;Jaar;datum=2027\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const id = (n) => w.eval("acties.find((a) => a.naam === '" + n + "').id");
    const knoppen = () => [...d.querySelectorAll('#herhaalSoort button')].map((b) => b.textContent + (b.disabled ? '-' : '')).join();
    const aan = async () => { d.getElementById('herhaalAan').click(); await slaap(10); };
    w.eval("actieOpenen('" + id('Filter vervangen') + "')"); await slaap(30);
    await aan();
    controle('dag: knoppen Wk, Mnd, Kw., ½ jr, Jr, alle te kiezen; de toelichting erboven (1 dec)', knoppen() === 'Wk,Mnd,Kw.,½ jr,Jr' && d.getElementById('herhaalUitleg').nextElementSibling === d.getElementById('herhaalSoort'), knoppen());
    const hj = [...d.querySelectorAll('#herhaalSoort button')].find((b) => b.textContent === '½ jr');
    controle('½ jr: aria-label "Half jaar", icoon een rondje met de rechterhelft gevuld', hj.getAttribute('aria-label') === 'Half jaar' && !!hj.querySelector('path[d="M12 3.5a8.5 8.5 0 0 1 0 17z"]') && !!hj.querySelector('circle[r="8.5"]'));
    hj.click(); await slaap(20);
    controle('gekozen: uitleg "Elk half jaar: 5 mrt en 5 sep"', d.getElementById('herhaalUitleg').textContent === 'Elk half jaar: 5 mrt en 5 sep', d.getElementById('herhaalUitleg').textContent);
    [...d.querySelectorAll('#wanneerSoort button')].find((b) => b.getAttribute('aria-label') === 'Week').click(); await slaap(10);
    controle('Wanneer naar Week terwijl ½ jr gekozen is: herhaling wordt elke week (past bij de nieuwe periode, 1 dec)', w.eval('bd.herhaal') === 'week' && d.getElementById('herhaalAan').getAttribute('aria-checked') === 'true', w.eval('bd.herhaal'));
    [...d.querySelectorAll('#wanneerSoort button')].find((b) => b.getAttribute('aria-label') === 'Dag').click(); await slaap(10);
    w.eval("bd.datum = '2027-03-05'; tekenWanneer()"); [...d.querySelectorAll('#herhaalSoort button')].find((b) => b.textContent === '½ jr').click(); await slaap(10);
    [...d.querySelectorAll('#wanneerSoort button')].find((b) => b.getAttribute('aria-label') === 'Dag').click(); await slaap(10);
    controle('nog een tik op de gekozen Dag: geen periode (1 dec); geen herhaling, geen datumveld, de herhaalknop grijs (1 dec, avond)', !d.querySelector('#wanneerSoort [role="radio"][aria-checked="true"]') && w.eval('bd.herhaal') === '' && d.getElementById('herhaalAan').disabled && d.getElementById('datumVeld').hidden && d.getElementById('herhaalVeld').hidden);
    [...d.querySelectorAll('#wanneerSoort button')].find((b) => b.getAttribute('aria-label') === 'Dag').click(); await slaap(10);
    w.eval("bd.datum = '2027-03-05'; tekenWanneer()"); await aan(); [...d.querySelectorAll('#herhaalSoort button')].find((b) => b.textContent === '½ jr').click(); await slaap(10);
    d.getElementById('actieOpslaan').click(); await slaap(40);
    const rij = [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === 'Filter vervangen');
    controle('in de lijst: "½ jr" achter het herhaalicoon (30 nov: kort; niet "halfjaar")', /½ jr$/.test(rij.querySelector('.wanneer').textContent) && !/halfjaar/.test(rij.textContent), rij.querySelector('.wanneer').textContent);
    await rust(2500);
    controle('in het bestand: herhaal=halfjaar', /^actie;Filter vervangen;datum=2027-03-05;herhaal=halfjaar/m.test(R(od.bestanden['doen.json'].tekst)), R(od.bestanden['doen.json'].tekst));
    w.eval("actieOpenen('" + id('Dakgoot') + "')"); await slaap(30);
    await aan();
    controle('maand: aan kiest elke maand; Wk grijs', knoppen() === 'Wk-,Mnd,Kw.,½ jr,Jr' && w.eval('bd.herhaal') === 'maand', knoppen());
    [...d.querySelectorAll('#herhaalSoort button')].find((b) => b.textContent === '½ jr').click(); await slaap(20);
    controle('maand: "Elk half jaar: mrt en sep" (1 dec, kort)', d.getElementById('herhaalUitleg').textContent === 'Elk half jaar: mrt en sep', d.getElementById('herhaalUitleg').textContent);
    d.getElementById('actieDicht').click(); await slaap(20); [...d.getElementById('keuze').querySelectorAll('.knop')][0].click(); await slaap(20);
    w.eval("actieOpenen('" + id('Week') + "')"); await slaap(30);
    await aan(); const wk = knoppen(); await aan(); d.getElementById('actieDicht').click(); await slaap(20);
    w.eval("actieOpenen('" + id('Jaar') + "')"); await slaap(30);
    await aan(); const jr = knoppen(); const jh = w.eval('bd.herhaal'); await aan(); d.getElementById('actieDicht').click(); await slaap(20);
    controle('week en jaar: alleen Wk of Jr te kiezen, de rest grijs; jaar aan = elk jaar', wk === 'Wk,Mnd-,Kw.-,½ jr-,Jr-' && jr === 'Wk-,Mnd-,Kw.-,½ jr-,Jr' && jh === 'jaar', wk + ' / ' + jr);
    controle('botsingsmelding: "elk kwartaal", "elk half jaar"', w.eval("waardeTekst('herhaal', 'kwartaal') + '|' + waardeTekst('herhaal', 'halfjaar')") === 'elk kwartaal|elk half jaar');
    w.close();
  }

  /* 5z87. Stap 10 deel 2: een map verwijderen (§4.6). */
  if (deel('5z87 map verwijderen (stap 10)')) {
    const od = onedrive('actie;Los\nactie;Bellen\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Bellen' } }," +
      "{ actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Gras', lijst: 'l1111', notitie: 'kort' } }, { actie: 'nieuw', soort: 'item', id: 'i3333', velden: { naam: 'Lamp', klaar: '2026-11-28T10:00' } }," +
      "{ actie: 'archief', soort: 'archief', id: 'h1111', naam: 'Lamp', tijd: '2026-11-28T10:00' }], '" + huis + "'))");
    await rust(2500);
    const centraal = () => JSON.parse(od.bestanden['doen.json'].tekst);
    w.eval("mapBewerken('" + huis + "')"); await slaap(30);
    const velden = [...d.querySelectorAll('#keuze .veld')].map((x) => (x.querySelector('label,.label2,.vh') || {}).textContent).join();
    controle('mappaneel: Naam, Notitie, Kleur, Link (alleen voor de schermlezer); prullenbak naast Opslaan', velden === 'Naam,Notitie,Kleur,Link' && !d.querySelector('#keuze .label2') && !!d.getElementById('mapWeg') && d.getElementById('mapWeg').nextElementSibling.id === 'mapOpslaan', velden);
    {
      const cr = (hx) => { const l = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; const [r, g, b] = [1, 3, 5].map((j) => parseInt(hx.slice(j, j + 2), 16)); const L = 0.2126 * l(r) + 0.7152 * l(g) + 0.0722 * l(b); return 1.05 / (L + 0.05); };
      const k = JSON.parse(w.eval('JSON.stringify(KLEUR_HEX)'));
      controle('mapkleuren (1 dec): leisteen blijft; de andere levendig: wit erop minstens 4,5, en lichter dan in 029 (contrast onder 5,5)', k.leisteen === '#334E68' && Object.values(k).every((x) => cr(x) >= 4.5) && Object.entries(k).every(([n, x]) => n === 'leisteen' || cr(x) < 5.5), Object.entries(k).map(([n, x]) => n + ' ' + cr(x).toFixed(1)).join(', '));
    }
    controle('kleur Okergeel #AF5B07 (in plaats van Oker)', !![...d.querySelectorAll('#mapKleur button')].find((b) => /Okergeel/.test(b.getAttribute('aria-label') || '')) && w.eval("KLEUR_HEX.oker") === '#AF5B07');
    d.getElementById('mapWeg').click(); await rust(1500); await slaap(300); // 30 nov: eerst vers ophalen
    controle('vraag: "Huis verwijderen?", "2 items gaan naar Zonder map."', d.getElementById('keuze').getAttribute('aria-label') === 'Huis verwijderen?' && /2 items gaan naar Map\?\./.test(d.getElementById('keuze').textContent));
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(60);
    const lokaal = () => w.eval("[model.mappen.has('" + huis + "'), gekozen, model.items.has('i1111') ? model.items.get('i1111').naam : '-', model.items.has('i2222') ? (model.items.get('i2222').lijst || '') + '/' + model.items.get('i2222').notitie : '-', model.items.has('i3333')].join('|')");
    controle('meteen hier: map weg, geen gekozen, items in Zonder map ("Bellen [Huis]", Gras zonder lijst), gedaan niet', lokaal() === 'false||Bellen [Huis]|/kort|false' && d.getElementById('kopNaam').textContent === 'Doen'
      && /Huis verwijderd; 2 items staan nu in Map\? \(1 naam met \[Huis\] erbij\)\./.test(d.getElementById('meldingen').textContent), lokaal() + ' / ' + d.getElementById('meldingen').textContent);
    await slaap(1500);
    controle('in OneDrive nog niets veranderd (wacht op de Ongedaan-tijd)', !!od.bestanden['doen_' + huis + '.json'] && !!centraal().mappen[huis] && !centraal().items.i1111);
    [...d.querySelectorAll('#meldingen .melding .knop')].find((b) => b.textContent === 'Ongedaan maken').click(); await slaap(60);
    controle('Ongedaan maken: alles terug zoals het was, wachtrij leeg', w.eval("[model.mappen.has('" + huis + "'), gekozen === '" + huis + "', modelVan('" + huis + "').items.get('i2222').lijst, model.items.has('i1111'), wachtrij.length].join('|')") === 'true|true|l1111|false|0'
      && d.getElementById('kopNaam').textContent === 'Huis');
    w.eval("mapBewerken('" + huis + "')"); await slaap(30); d.getElementById('mapWeg').click(); await rust(1500); await slaap(300); // 30 nov: eerst vers ophalen
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(30);
    await slaap(7500); await rust(4000); await rust(3000);
    const c = centraal();
    controle('na de Ongedaan-tijd: items in doen.json, map weg, bestand in de prullenbak; Gedaan en Archief mee met het bestand', !od.bestanden['doen_' + huis + '.json'] && (od.gewist || []).includes('doen_' + huis + '.json')
      && !(c.mappen || {})[huis] && c.items.i1111.naam === 'Bellen [Huis]' && !c.items.i2222.lijst && c.items.i2222.notitie === 'kort' && !c.items.i3333, JSON.stringify(c));
    controle('hier: geen kopie meer, wachtrij leeg; regel in het logboek', !w.eval("kopieen.has('" + huis + "')") && !(await w.eval("kvGet('kopie_" + huis + "')")) && w.eval('wachtrij.length') === 0
      && /verwijderd \(in de prullenbak van OneDrive\)/.test(JSON.stringify(await w.eval("kvGet('logboek')")))
      /* De gewone volgorde: eerst de items in doen.json, dan het bestand weg; het vangnet (review 30 nov) is niet nodig. */
      && !/van elders eerst naar Zonder map/.test(JSON.stringify(await w.eval("kvGet('logboek')"))));
    /* doen.json is (even) niet te lezen: de ronde gaat door met de andere bestanden, maar het mapbestand blijft staan
       tot de items in doen.json staan (nooit nergens). */
    const tuin = await maak('Tuin');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 't1111', velden: { naam: 'Snoeien' } }], '" + tuin + "'))"); await rust(3000);
    const goed = od.bestanden['doen.json'].tekst;
    w.eval("mapBewerken('" + tuin + "')"); await slaap(30); d.getElementById('mapWeg').click(); await rust(1500); await slaap(300); // 30 nov: eerst vers ophalen
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(30);
    od.zet('doen.json', '{ kapot');
    await slaap(7500); await rust(4000); await rust(3000);
    controle('doen.json onleesbaar: het mapbestand blijft staan (met het item)', !!od.bestanden['doen_' + tuin + '.json'] && !!JSON.parse(od.bestanden['doen_' + tuin + '.json'].tekst).items.t1111);
    od.zet('doen.json', goed); w.eval('planSync(0, true)'); await rust(4000); await rust(4000);
    controle('daarna: eerst het item in doen.json, dan het bestand weg', !od.bestanden['doen_' + tuin + '.json'] && !!centraal().items.t1111 && w.eval('wachtrij.length') === 0, w.eval("wachtrij.map((h) => h.actie).join()"));
    /* Een lege map: zonder vraag. */
    const leeg = await maak('Leeg');
    w.eval("mapBewerken('" + leeg + "')"); await slaap(30); d.getElementById('mapWeg').click(); await rust(1500); await slaap(300); // 30 nov: eerst vers ophalen
    controle('lege map: geen vraag, meteen weg met Ongedaan maken', !d.getElementById('keuze') && !w.eval("model.mappen.has('" + leeg + "')") && /Leeg verwijderd\./.test(d.getElementById('meldingen').textContent));
    await slaap(7500); await rust(4000);
    /* Op een ander apparaat verwijderd, met hier een wachtende wijziging: niets versturen, vragen; terugzetten. */
    const werk = await maak('Werk');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'w1111', velden: { naam: 'Mailen' } }], '" + werk + "'))"); await rust(3000);
    w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'w1111', veld: 'notitie', oud: '', nieuw: 'van hier' }], '" + werk + "'))");
    const c2 = centraal(); delete c2.mappen[werk]; od.zet('doen.json', JSON.stringify(c2)); delete od.bestanden['doen_' + werk + '.json'];
    await rust(4000);
    controle('elders verwijderd met een wachtende wijziging: niets verstuurd, melding met Terugzetten met mijn wijzigingen', !od.bestanden['doen_' + werk + '.json'] && w.eval('wachtrij.length') === 1
      && /Werk is op een ander apparaat verwijderd\. 1 wijziging staat nog op dit apparaat\./.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    [...d.querySelectorAll('#meldingen .melding .knop')].find((b) => b.textContent === 'Terugzetten met mijn wijzigingen').click();
    await slaap(300); await rust(4000); await rust(3000);
    const wb = od.bestanden['doen_' + werk + '.json'];
    controle('terugzetten: bestand en map terug, met de wijziging', !!wb && JSON.parse(wb.tekst).items.w1111.notitie === 'van hier' && centraal().mappen[werk].naam === 'Werk' && w.eval('wachtrij.length') === 0,
      [!!wb, wb && wb.tekst.slice(0, 200), JSON.stringify(centraal().mappen), w.eval('wachtrij.length')].join(' / '));
    /* Elders verwijderd zonder wachtende wijziging terwijl hij gekozen is: stil weg, melding, geen gekozen. */
    const c3 = centraal(); delete c3.mappen[werk]; od.zet('doen.json', JSON.stringify(c3)); delete od.bestanden['doen_' + werk + '.json'];
    w.eval('planSync(0, true)'); await rust(4000);
    controle('elders verwijderd, niets wachtend, gekozen: hier weg, melding, kop Doen', w.eval('gekozen') === '' && !w.eval("kopieen.has('" + werk + "')") && /Werk is op een ander apparaat verwijderd\./.test(d.getElementById('meldingen').textContent) && d.getElementById('kopNaam').textContent === 'Doen');
    w.close();
  }

  /* 5z88. Actieve lijst (29 nov): tik op de naam; nieuw komt daarin; per map onthouden. */
  if (deel('5z88 lijsten: geen actieve lijst, favorieten, Welke lijst? (1 dec)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    controle('na het starten (aangemeld): de invoerbalk van Lijsten staat er meteen, zonder van tabblad te wisselen', !d.getElementById('scherm-doen').hidden && !d.getElementById('balk-doen').hidden);
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Klussen' } }, { actie: 'nieuw', soort: 'lijst', id: 'l3333', velden: { naam: 'Afval' } }], '" + huis + "'))"); await slaap(30);
    w.eval("handelen([{ actie: 'zet', soort: 'map', id: '" + huis + "', veld: 'kleur', oud: '', nieuw: 'kobalt' }])"); await slaap(30);
    w.eval("KEUZES.actieveLijst.lees({ '" + huis + "': 'l1111' }); tekenDoen()"); await slaap(20);
    const kop = (id) => d.querySelector('[data-blok="lijst:' + id + '"] .kopbalk');
    const vak = d.getElementById('doenTekst'), lv = () => kop('');
    const volg = () => [...d.querySelectorAll('#doenLijst [data-blok^="lijst:"] .lnm')].map((x) => x.textContent).join();
    controle('geen actieve lijst meer (ook een oude keuze niet): geen balkje, invoer "Actie of notitie" (1 dec)', vak.placeholder === 'Actie of notitie' && !d.querySelector('.lijstkop.aan') && !d.querySelector('.lijstkop.keus') && !d.querySelector('.lijstkop [aria-pressed="true"]'));
    w.eval("doen.filter = 'nu'; tekenDoen()"); await slaap(20);
    const tint = (k) => [...d.querySelectorAll('#doenFilters button')].find((b) => b.dataset.filter === k || (b.getAttribute('aria-label') || '').startsWith(w.eval('DOEN_LANG')[k]));
    controle('filters (1 dec): Alles iets donkerder #D3DCE6, Ooit zijn eigen grijs #ECEEF1', !!tint('alles') && tint('alles').style.background === 'rgb(211, 220, 230)' && tint('ooit').style.background === 'rgb(236, 238, 241)', tint('alles') && tint('alles').style.background);
    w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    controle('Lijst? leeg: niet getoond (1 dec)', !lv() && volg() === 'Afval,Klussen,Tuin', volg());
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'z5555', velden: { naam: 'Losse klus' } }], '" + huis + "'))"); await slaap(30);
    controle('volgorde zonder favorieten: Lijst?, dan op naam', volg() === 'Lijst?,Afval,Klussen,Tuin', volg());
    controle('elke lijst: lijsticoon in de mapkleur; Lijst? gestippeld, met 1', ['l1111', 'l2222', ''].every((i) => kop(i).querySelector('.lijstkies svg.lijstic').getAttribute('stroke') === '#2D69EB')
      && lv().querySelector('svg.lijstic').hasAttribute('stroke-dasharray') && !kop('l1111').querySelector('svg.lijstic').hasAttribute('stroke-dasharray') && lv().querySelector('.tal').textContent === '1');
    controle('Vastgezet, Gedaan en Archief: geen lijsticoon', !d.querySelector('#gedaan svg.lijstic, [data-blok="vast"] svg.lijstic, .naaraankopen svg.lijstic'));
    kop('l1111').querySelector('.lijstnaam').click(); await slaap(20);
    controle('tik op de naam: klapt in (geen actieve lijst)', w.eval("doen.dicht.has('lijst:l1111')") && !d.querySelector('.lijstkop.aan'));
    kop('l1111').querySelector('.lijstnaam').click(); await slaap(20);
    vak.value = 'Gras maaien'; vak.dispatchEvent(new w.Event('input')); d.defaultView.eval('actieToevoegen()'); await slaap(40);
    const gras = w.eval("acties.find((a) => a.naam === 'Gras maaien').id");
    controle('+ voegt altijd toe in Lijst? (te zien in Nieuw, 2 dec laat)', w.eval("hm().items.get('" + gras + "').lijst || ''") === '' && !!d.querySelector('[data-blok="nieuw"] .actierij[data-id="' + gras + '"]'));
    /* Favorieten: de ster in de kop van het lijstscherm. */
    w.eval("mapOpenen('" + huis + "')"); await slaap(30);
    const msNamen = (sel) => [...d.querySelectorAll('#mapScherm ' + sel + ' .maprij .nm')].map((x) => x.textContent).join();
    controle('mapscherm zonder favorieten: één blok Lijsten op naam, lijsticoon in de mapkleur', !d.getElementById('lijstFav') && msNamen('#lijstRest') === 'Afval,Klussen,Tuin' && /Lijsten/.test(d.querySelector('#lijstRest .kopbalk').textContent)
      && d.querySelector('#lijstRest .maprij .lijstic svg').getAttribute('stroke') === '#2D69EB', msNamen('#lijstRest'));
    w.eval("lijstOpenen('l1111')"); await slaap(30);
    const ster = () => d.querySelector('#keuze .kop .ster'), bewerk = async (l) => { w.eval("lijstBewerken('" + l + "', '" + huis + "')"); await slaap(30); };
    controle('lijstscherm (2 dec): geen ster in de kop; lijsticoon in de mapkleur', !d.querySelector('#mapScherm .wdkop .ster') && d.querySelector('#mapScherm .wdkop .kopicoon svg').getAttribute('stroke') === '#2D69EB');
    await bewerk('l1111');
    controle('bewerkvenster van een lijst: ster en ↓ naast het kruisje (uit)', !!ster() && ster().getAttribute('aria-pressed') === 'false' && ster().nextElementSibling.classList.contains('opzij') && ster().nextElementSibling.nextElementSibling.classList.contains('kruis'));
    ster().click(); await slaap(30);
    controle('ster: Tuin favoriet (fav 1), meteen', ster().getAttribute('aria-pressed') === 'true' && w.eval("modelVan('" + huis + "').lijsten.get('l1111').fav") === '1');
    w.eval('sluitKeuze()'); await bewerk('l2222'); ster().click(); await slaap(30); w.eval('sluitKeuze()');
    w.eval('lijstSluiten()'); await slaap(30);
    controle('mapscherm: Favorieten (eigen volgorde) en Lijsten (op naam; 2 dec)', msNamen('#lijstFav') === 'Tuin,Klussen' && msNamen('#lijstRest') === 'Afval' && /Lijsten/.test(d.querySelector('#lijstRest .kopbalk').textContent), msNamen('#lijstFav') + '|' + msNamen('#lijstRest'));
    d.getElementById('lijstVolgorde').click(); await slaap(20);
    controle('Volgorde: alleen de favorieten met grepen', d.querySelectorAll('#lijstFav .greep').length === 2 && !d.querySelector('#lijstRest .greep'));
    controle('Volgorde: de greep rechts in de regel (1 dec)', [...d.querySelectorAll('#lijstFav .greep')].every((g) => g.parentNode.lastElementChild === g && g.parentNode.firstElementChild !== g));
    w.eval("lijstFavVolgordeZetten('" + huis + "', ['l2222', 'l1111'])"); await slaap(30);
    controle('favorieten verschuiven: nieuwe volgnummers', w.eval("[...modelVan('" + huis + "').lijsten.values()].map((l) => l.naam + (l.fav || '')).join()") === 'Tuin2,Klussen1,Afval', w.eval("[...modelVan('" + huis + "').lijsten.values()].map((l) => l.naam + (l.fav || '')).join()"));
    d.getElementById('lijstVolgorde').click(); await slaap(20);
    d.querySelector('#lijstRest .kopbalk').click(); await slaap(20);
    controle('Overige dichtklappen: onthouden per apparaat', !d.querySelector('#lijstRest .maprij') && w.eval("doen.dicht.has('m:rest')"));
    d.querySelector('#lijstRest .kopbalk').click(); await slaap(20);
    await bewerk('l2222'); ster().click(); await slaap(30); w.eval('sluitKeuze()');
    controle('ster uit: Klussen eraf, Tuin schuift naar 1', w.eval("[...modelVan('" + huis + "').lijsten.values()].map((l) => l.naam + (l.fav || '')).join()") === 'Tuin1,Klussen,Afval');
    w.eval('mapSluiten()'); await slaap(20); d.getElementById('tab-doen').click(); await slaap(20);
    controle('tab Lijsten: Lijst?, favorieten, dan op naam', volg() === 'Lijst?,Tuin,Afval,Klussen', volg());
    /* Lang indrukken: Welke lijst?; naar links vegen: het leesvenster (1 dec, omgedraaid). */
    const rij = () => d.querySelector('#doenLijst .actierij[data-id="' + gras + '"]');
    w.eval("veegActies(document.querySelector('#doenLijst .actierij[data-id=\"" + gras + "\"]')).links()"); await slaap(30);
    controle('vegen naar links: het leesvenster (niet Welke lijst?)', !!d.getElementById('keuze') && !/Welke lijst\?/.test(d.getElementById('keuze').textContent));
    w.eval('sluitKeuze()'); await slaap(20);
    /* Rechtermuisknop (laptop): een menuutje met Lezen en Welke lijst?. */
    rij().querySelector('.tekstknop').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 200 })); await slaap(20);
    const rm = () => d.querySelector('.rijmenu');
    controle('rechtermuisknop: een menu met Lezen en Welke lijst?, de focus op Lezen', !!rm() && rm().getAttribute('role') === 'menu' && [...rm().querySelectorAll('[role="menuitem"]')].map((b) => b.textContent).join() === 'Lezen,Welke lijst?' && d.activeElement === rm().querySelector('button'));
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await slaap(20);
    controle('Escape: menu dicht', !rm());
    rij().querySelector('.tekstknop').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 200 })); await slaap(20);
    rm().querySelectorAll('button')[0].click(); await slaap(30);
    controle('menu, Lezen: het leesvenster', !rm() && !!d.getElementById('keuze') && !/Welke lijst\?/.test(d.getElementById('keuze').textContent));
    w.eval('sluitKeuze()'); await slaap(20);
    rij().querySelector('.tekstknop').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 200 })); await slaap(20);
    rm().querySelectorAll('button')[1].click(); await slaap(30);
    const k = d.getElementById('keuze');
    const opt = () => [...d.getElementById('keuze').querySelectorAll('.opties > *')].map((o) => o.classList.contains('optie') ? o.querySelector('.nm').textContent + (o.classList.contains('actief') ? '*' : '') : '[' + o.textContent.replace(/\s+/g, ' ').trim() + ']').join(',');
    controle('Welke lijst?: Lijst? (actief, gestippeld), Favorieten open, Lijsten dicht; lijsticoon in de mapkleur', !!k && /Welke lijst\?/.test(k.textContent) && /^Lijst\?\*,\[Favorieten ?1\],Tuin(, favoriet)?,\[Lijsten ?2\]$/.test(opt())
      && k.querySelector('.optie .lijstic svg').hasAttribute('stroke-dasharray') && k.querySelectorAll('.optie .lijstic svg')[1].getAttribute('stroke') === '#2D69EB', opt());
    const zk = k.querySelector('.zoek input'); zk.value = 'klu'; zk.dispatchEvent(new w.Event('input')); await slaap(20);
    controle('zoeken: alles open, alleen wat past', [...k.querySelectorAll('.opties .optie:not([hidden]) .nm')].map((x) => x.textContent).join() === 'Klussen');
    controle('zoekveld (1 dec): zoals de andere zoekbalken, met links het vergrootglas of de pijl terug', !!k.querySelector('.zoek .invoerbalk .linksknop svg') && k.querySelector('.zoek input').placeholder === 'Lijst');
    [...k.querySelectorAll('.opties .optie')].find((o) => o.querySelector('.nm').textContent === 'Klussen').click(); await slaap(30);
    controle('kiezen: meteen verplaatst, zonder melding', w.eval("hm().items.get('" + gras + "').lijst") === 'l2222' && !d.getElementById('keuze') && ![...d.querySelectorAll('.melding')].some((m) => /Gras maaien/.test(m.textContent)));
    w.eval("veegActies(document.querySelector('#doenLijst .actierij[data-id=\"" + gras + "\"]')).lang()"); await slaap(30);
    controle('de huidige lijst in Lijsten: Lijsten staat open', /\[Lijsten ?2\],Afval,Klussen\*/.test(opt()), opt());
    { const z2 = d.querySelector('#keuze .zoek input'); z2.value = 'Schuur'; z2.dispatchEvent(new w.Event('input')); d.querySelector('#keuze .zoek .plusknop').click(); await slaap(30); }
    controle('een nieuwe naam: lijst meteen gemaakt en de actie erin', w.eval("(modelVan('" + huis + "').lijsten.get(hm().items.get('" + gras + "').lijst) || {}).naam") === 'Schuur');
    w.eval("veegActies(document.querySelector('#doenLijst .actierij[data-id=\"" + gras + "\"]')).lang()"); await slaap(30);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.querySelector('.nm').textContent === 'Lijst?').click(); await slaap(30);
    controle('Lijst? kiezen: weer zonder lijst', (w.eval("hm().items.get('" + gras + "').lijst") || '') === '');
    w.eval("const r = document.querySelector('#doenLijst .actierij[data-id=\"" + gras + "\"]'); veegActies(r).lang()"); await slaap(30);
    controle('lang indrukken: Welke lijst?', !!d.getElementById('keuze') && /Welke lijst\?/.test(d.getElementById('keuze').textContent));
    w.eval('sluitKeuze()'); await slaap(20);
    const werk = await maak('Werk');
    w.eval("mapOpenen('" + huis + "')"); await slaap(20); d.getElementById('tab-doen').click(); await slaap(20);
    controle('mapscherm open en dan tabblad Lijsten: het scherm sluit, invoerbalk staat er', d.getElementById('mapScherm').hidden && !d.getElementById('balk-doen').hidden && !d.getElementById('scherm-doen').hidden && w.eval('gekozen') === werk);
    w.eval("gekozen = ''; mapGewisseld(); toonScherm('doen')"); await slaap(40);
    controle('Zonder map gekozen: kop van de app "Zonder map", de items zonder blokkop; lang indrukken: het leesvenster (geen lijsten)', d.getElementById('kopNaam').textContent === 'Map?' && !d.querySelector('[data-blok="zonder"] .kopbalk')
      && w.eval("veegActies(document.querySelector('#doenLijst .actierij')).lijst") === false);
    w.close();
  }

  /* 5z89. Volgende week vanaf (29 nov, per apparaat). */
  if (deel('5z89 volgende week erbij vanaf')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const over7 = w.eval("verschuif(datumTekst(new Date()), 7, 'dag')");
    w.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'a1111', velden: { naam: 'Over een week', datum: '" + over7 + "' } }])"); await slaap(30);
    const nu = () => w.eval("inDoenFilter('" + over7 + "', 'nu', datumTekst(new Date()), '')");
    d.getElementById('tab-instellingen').click(); await slaap(30);
    const knop = d.getElementById('volgendeWeek');
    controle('Instellingen, blok Lijsten: "Volgende week vanaf" met n.v.t.', d.getElementById('volgendeWeekLabel').textContent === 'Volgende week vanaf' && knop.textContent.trim() === 'n.v.t.' && !nu());
    knop.click(); await slaap(20);
    const opties = [...d.querySelectorAll('#keuze .optie')].map((o) => o.textContent.trim()).join();
    controle('keuzepaneel: n.v.t. en maandag t/m zondag', opties === 'n.v.t.,Maandag,Dinsdag,Woensdag,Donderdag,Vrijdag,Zaterdag,Zondag', opties);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === 'Maandag').click(); await slaap(20);
    controle('Maandag: over een week staat nu in Nu; bewaard op dit apparaat', knop.textContent.trim() === 'Maandag' && nu() && (await w.eval("kvGet('volgendeWeek')")) === 1);
    d.getElementById('tab-doen').click(); await slaap(30);
    const nuKnop = [...d.querySelectorAll('#doenFilters .filter')].find((b) => /^Nu,/.test(b.getAttribute('aria-label')));
    nuKnop.click(); await slaap(20);
    controle('filter Nu toont de actie van volgende week', !![...d.querySelectorAll('#doenLijst .actierij .nm')].find((x) => x.textContent === 'Over een week'));
    w.close();
  }

  /* 5z90. Oude formaten (2 dec, stap 2): een bestand in 51A wordt niet meer gelezen; melding, het bestand blijft. */
  if (deel('5z90 oud formaat: niet gelezen, melding, bestand blijft')) {
    const od = onedrive(null);
    const oud = JSON.stringify({ versie: '1352909-51A', instellingen: {}, contexten: { c1111: { naam: 'Huis' } }, items: { a1111: { naam: 'Los' } } });
    od.zet('doen.json', oud);
    const w = await start(od); await rust(3000); const d = w.document;
    controle('51A: niet gelezen, een melding (oud formaat), het bestand ongewijzigd', od.bestanden['doen.json'].tekst === oud && /oud formaat/.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    w.close();
  }

  /* 5z91. Stap 11: zoeken met "/" in alle mappen. */
  if (deel('5z91 zoeken in alle mappen')) {
    const od = onedrive('actie;Bellen tandarts\nactie;Post\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'h1111', velden: { naam: 'Bellen schilder', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'h2222', velden: { naam: 'Bellen loodgieter', klaar: '2026-11-28T10:00' } }], '" + huis + "'))"); await rust(2500);
    const werk = await maak('Werk');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'w1111', velden: { naam: 'Bellen klant' } }, { actie: 'nieuw', soort: 'item', id: 'w2222', velden: { naam: 'Notulen', soort: 'notitie', notitie: 'bellen terug' } }], '" + werk + "'))"); await rust(2500);
    /* Werk heeft hier geen kopie meer: de eerste "/" haalt hem op. */
    w.eval("kiesMap('" + huis + "')"); await rust(2000);
    w.eval("kopieen.delete('" + werk + "'); modellen.delete('" + werk + "')");
    const vak = d.getElementById('doenTekst'); vak.focus();
    const typ = async (x) => { vak.value = x; vak.dispatchEvent(new w.Event('input')); await slaap(30); };
    await typ('/bel'); await rust(4000);
    const secties = () => [...d.querySelectorAll('#doenLijst .blok')].map((s) => s.querySelector('.kopnaam').textContent + ':' + [...s.querySelectorAll('.zoekrij .nm')].map((x) => x.textContent).join('+')).join(' | ');
    controle('"/bel": per map, huidige eerst, Zonder map laatst; open voor gedaan; ontbrekende map opgehaald', secties() === 'Huis:Bellen schilder+Bellen loodgieter | Werk:Bellen klant+Notulen | Map?:Bellen tandarts' && !!w.eval("kopieVan('" + werk + "')") && d.getElementById('doenFilters').hidden, secties());
    controle('grijs eronder de lijst en "gedaan"; in de notitie gevonden: een stukje ervan (30 nov)', [...d.querySelectorAll('.zoekrij')].map((r) => [...r.querySelectorAll('.wanneer')].map((x) => x.textContent).join('+')).join('|') === 'Tuin|gedaan||bellen terug|', [...d.querySelectorAll('.zoekrij')].map((r) => (r.querySelector('.wanneer') || {}).textContent || '').join('|'));
    controle('+ is uit met "/"', d.getElementById('doenPlus').classList.contains('uit') && !d.querySelector('#tagLijst .tagoptie.nieuw:not([hidden])'));
    d.getElementById('doenPlus').click(); await slaap(30);
    controle('+ doet met "/" niets', w.eval("Array.from(modelVan('" + huis + "').items.values()).length") === 2 && vak.value === '/bel');
    await typ('/#'); await slaap(10); await typ('/notu'); await slaap(10);
    controle('notities ook (naam), met blaadje', secties() === 'Werk:Notulen' && !!d.querySelector('.zoekrij .rondje svg'), secties());
    await typ('/bel');
    [...d.querySelectorAll('.zoekrij')].find((r) => r.querySelector('.nm').textContent === 'Bellen klant').querySelector('.tekstknop').click(); await slaap(60);
    controle('tik: meteen het bewerkscherm van Bellen klant (map Werk); de gekozen map en het zoeken blijven (1 dec)', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Bellen klant' && w.eval('bd.map') === werk && w.eval('gekozen') === huis && vak.value === '/bel', w.eval('gekozen') + ' ' + vak.value);
    w.history.back(); await slaap(150);
    controle('terug: weer het zoeken met "/bel"', vak.value === '/bel' && !!d.querySelector('.zoekrij'), vak.value);
    const zr = (n) => [...d.querySelectorAll('.zoekrij')].find((r) => r.querySelector('.nm').textContent === n);
    controle('zoeken in alle mappen: het rondje is een knop; een notitie niet (1 dec)', !!zr('Bellen klant').querySelector('button.rondje') && !zr('Notulen').querySelector('button.rondje'));
    zr('Bellen klant').querySelector('.rondje').click(); await slaap(30);
    controle('afvinken in een andere map: eerst grijs, nog niets verstuurd', zr('Bellen klant').classList.contains('vertrekt') && !w.eval("modelVan('" + werk + "').items.get('w1111').klaar"));
    await slaap(1800);
    controle('na 1,5 s: in Werk gedaan; de gekozen map en het zoeken blijven', !!w.eval("modelVan('" + werk + "').items.get('w1111').klaar") && w.eval('gekozen') === huis && vak.value === '/bel');
    w.eval("kiesMap('" + huis + "')"); await slaap(30);
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
    w.eval("kopieen.delete('" + werk + "'); modellen.delete('" + werk + "'); alleZoekKlaar()"); await typ('x'); await typ('/bel');
    controle('offline, zonder kopie: "1 map niet doorzocht"', /1 map niet doorzocht/.test(d.getElementById('doenLijst').textContent) && !/Bellen klant/.test(d.getElementById('doenLijst').textContent));
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
    await typ('');
    controle('weer gewoon typen: geen zoekregels, filters terug', !d.querySelector('.zoekrij') && !d.getElementById('doenFilters').hidden);
    w.close();
  }

  /* 5z93. Review 30 nov: map verwijderen en verplaatsen zonder verlies (A1, A2, A3, A6). */
  if (deel('5z93 review: map verwijderen en verplaatsen zonder verlies')) {
    const id = (w, n) => w.eval("mapLijst().find((c) => c.naam === '" + n + "').id");
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return id(w, n); };
    /* A1: verwijderen met een verouderde kopie; een ander apparaat zette intussen iets in de map. */
    {
      const od = onedrive('actie;Los\n');
      const idbA = new (require('fake-indexeddb').IDBFactory)(), idbB = new (require('fake-indexeddb').IDBFactory)();
      const wA = await start(od, null, idbA); await rust(1500); const dA = wA.document;
      const werk = await plus(wA, 'Werk');
      wA.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'a1111', velden: { naam: 'Oud item' } }], '" + werk + "'))"); await rust(2500);
      const wB = await start(od, null, idbB); await rust(2000);
      wB.eval("kiesMap('" + werk + "')"); await rust(3000);
      wB.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'b2222', velden: { naam: 'Nieuw van elders', notitie: 'belangrijk' } }], '" + werk + "'))"); await rust(3000);
      wB.close(); vensters.splice(vensters.indexOf(wB), 1);
      wA.eval('planSync(0, true)'); await rust(3000);
      await wA.eval("mapVerwijderen('" + werk + "')"); await slaap(100);
      const ja = [...dA.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen'); if (ja) ja.click();
      await slaap(7600); await rust(4000); await rust(4000); await rust(4000);
      const c = JSON.parse(od.bestanden['doen.json'].tekst);
      const namen = Object.values(c.items).map((x) => x.naam).sort().join();
      controle('A1: verwijderen met een oude kopie: ook het item van elders komt in Zonder map, daarna pas het bestand weg', namen === 'Los,Nieuw van elders,Oud item' && !od.bestanden['doen_' + werk + '.json'] && Object.values(c.items).find((x) => x.naam === 'Nieuw van elders').notitie === 'belangrijk', namen);
      wA.close(); vensters.length = 0;
    }
    /* A2: één ontvang vervalt (naam intussen bezet in Zonder map), een andere lukt: het bestand mag toch niet weg met dat item. */
    {
      const od = onedrive('actie;Los\n');
      const w = await start(od); await rust(1500); const d = w.document;
      const huis = await plus(w, 'Huis');
      w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Bellen', notitie: 'nummer 0612' } }, { actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Gras' } }], '" + huis + "'))"); await rust(2500);
      await w.eval("mapVerwijderen('" + huis + "')"); await slaap(100);
      [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(100);
      const c0 = JSON.parse(od.bestanden['doen.json'].tekst); c0.items.x9999 = { naam: 'Bellen' }; od.zet('doen.json', JSON.stringify(c0));
      await slaap(7600); await rust(4000); await rust(4000); await rust(4000);
      const c = JSON.parse(od.bestanden['doen.json'].tekst);
      controle('A2: het vervallen item komt alsnog in Zonder map (met [Huis]), met zijn notitie; daarna is het bestand weg', !!c.items.i1111 && c.items.i1111.naam === 'Bellen [Huis]' && c.items.i1111.notitie === 'nummer 0612' && !!c.items.i2222 && !od.bestanden['doen_' + huis + '.json'], JSON.stringify(c.items));
      w.close(); vensters.length = 0;
    }
    /* A3: binnen de Ongedaan-tijd van map verwijderen een nieuwe map maken en er iets in zetten. */
    {
      const od = onedrive('actie;Los\n');
      const w = await start(od); await rust(1500); const d = w.document;
      const oud = await plus(w, 'Oud'); await rust(3000);
      await w.eval("mapVerwijderen('" + oud + "')"); await slaap(100);
      const nieuw = await plus(w, 'Nieuw');
      w.eval("kiesMap('" + nieuw + "')"); await slaap(2500);
      d.getElementById('doenTekst').value = 'Belangrijke actie'; d.defaultView.eval('actieToevoegen()'); await slaap(2500);
      await slaap(6000); await rust(5000); await rust(5000);
      const f = od.bestanden['doen_' + nieuw + '.json'];
      controle('A3: de nieuwe map is niet "elders verwijderd"; de actie staat in zijn bestand', !!f && /Belangrijke actie/.test(f.tekst) && !/op een ander apparaat verwijderd/.test(d.getElementById('meldingen').textContent) && !od.bestanden['doen_' + oud + '.json']);
      w.close(); vensters.length = 0;
    }
    /* A6: verplaatst naar Werk (nog niet verstuurd), Werk elders verwijderd, Weggooien: het item blijft in de bron. */
    {
      const od = onedrive('actie;Los\n');
      const echt = od.fetch; let offline = false;
      const w = await start({ fetch: async (u, i) => { if (offline) throw new TypeError('Failed to fetch'); return echt(u, i); } }); await rust(1500); const d = w.document;
      const huis = await plus(w, 'Huis'), werk = await plus(w, 'Werk');
      w.eval("kiesMap('" + werk + "')"); await rust(2000); w.eval("kiesMap('" + huis + "')"); await rust(2000);
      w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'x1111', velden: { naam: 'Paspoort verlengen', notitie: 'voor 1 maart' } }], '" + huis + "'))"); await rust(2500);
      offline = true;
      w.eval("actieOpenen('x1111')"); await slaap(50); w.eval("bd.map = '" + werk + "'"); d.getElementById('actieOpslaan').click(); await slaap(200);
      const c = JSON.parse(od.bestanden['doen.json'].tekst); delete c.mappen[werk]; od.zet('doen.json', JSON.stringify(c)); delete od.bestanden['doen_' + werk + '.json'];
      offline = false; w.eval('planSync(0, true)'); await rust(4000);
      const knop = [...d.querySelectorAll('#meldingen .knop')].find((b) => b.textContent === 'Weggooien');
      if (knop) knop.click(); await slaap(200); w.eval('planSync(0, true)'); await rust(4000); await rust(3000);
      const hu = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).items;
      controle('A6: Weggooien bij een elders verwijderde doelmap: het verplaatste item blijft in Huis', !!knop && !!hu.x1111 && hu.x1111.notitie === 'voor 1 maart', JSON.stringify(hu));
      w.close(); vensters.length = 0;
    }
    /* A11: een backup bekijken (Backups → regel): het paneel telt de items en Terugzetten wordt bruikbaar. */
    {
      const od = onedrive('actie;Los\nactie;Melk\n');
      const w = await start(od); await rust(1500); const d = w.document;
      od.zet('doen_backup_20261120.json', od.bestanden['doen.json'].tekst);
      d.getElementById('tab-instellingen').click(); await slaap(50);
      await w.eval('backupsOpenen()'); await slaap(200);
      const best = d.querySelector('.backupbestand[data-b=""]'); if (best) best.click(); await slaap(50);
      const rij = d.querySelector('.backuprij'); if (rij) rij.click(); await slaap(300);
      const k = d.getElementById('keuze');
      controle('A11: backup bekijken: Items 2, Terugzetten aan', !!k && /Items\s*2/.test(k.textContent) && !k.querySelector('.knop').disabled, k ? k.textContent : 'geen paneel');
      w.close(); vensters.length = 0;
    }
    /* A8: bewerkscherm open, een ander venster kiest een andere map (dit venster volgt): niet "verwijderd" en niet dicht. */
    {
      const od = onedrive('actie;Los\n');
      const A = await start(od); await rust(1500); const dA = A.document;
      const huis = await plus(A, 'Huis'), werk = await plus(A, 'Werk');
      A.eval("kiesMap('" + huis + "')"); await rust(2000);
      A.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'x1111', velden: { naam: 'Kraan' } }], '" + huis + "'))"); await rust(2500);
      A.eval("actieOpenen('x1111')"); await slaap(50);
      const n = dA.getElementById('actieNotitie'); n.value = 'nog niet opgeslagen'; n.dispatchEvent(new A.Event('input'));
      A.eval("gekozen = '" + werk + "'; mapGewisseld();"); await slaap(300);
      A.eval('planSync(0, true)'); await rust(3000); A.eval('tekenAlles()'); await slaap(50);
      controle('A8: ander venster kiest een andere map: bewerkscherm blijft open met de tekst, geen "verwijderd"', !dA.getElementById('actieScherm').hidden && dA.getElementById('actieNotitie').value === 'nog niet opgeslagen' && !/verwijderd/.test(dA.getElementById('meldingen').textContent), dA.getElementById('meldingen').textContent);
      A.close(); vensters.length = 0;
    }
    /* A4: twee vensters tegelijk in beeld (geen visibilitychange), offline: het tweede mag de wachtrij van het eerste
       niet overschrijven. */
    {
      const od = onedrive('actie;Schilder bellen\n');
      const echt = od.fetch; let offline = false;
      od.fetch = async (u, i) => { if (offline) throw new TypeError('Failed to fetch'); return echt(u, i); };
      const idb = new (require('fake-indexeddb').IDBFactory)();
      const voeg = async (w, n) => { const i = w.document.getElementById('doenTekst'); i.value = n; i.dispatchEvent(new w.Event('input')); w.document.defaultView.eval('actieToevoegen()'); await slaap(300); };
      const A = await start(od, null, idb); const B = await start(od, null, idb); await rust(2000);
      offline = true;
      await voeg(A, 'Appels');
      await voeg(B, 'Kaas');
      await slaap(500);
      A.close(); B.close(); vensters.length = 0;
      offline = false;
      const C = await start(od, null, idb); await rust(3000);
      const namen = R(od.bestanden['doen.json'].tekst).split('\n').filter((x) => x.startsWith('actie')).map((x) => x.split(';')[1]).sort().join();
      controle('A4: twee vensters tegelijk: beide nieuwe acties komen aan (één keer)', namen === 'Appels,Kaas,Schilder bellen', namen);
      C.close(); vensters.length = 0;
    }
  }

  /* 5z94. Stap 12: backups per bestand, lokale backup van alle mappen, terugzetten (ook offline). */
  if (deel('5z94 stap 12: backups per bestand, lokale backup, terugzetten')) {
    const od = onedrive('actie;Los\n');
    const echt = od.fetch; let offline = false;
    od.fetch = async (u, i) => { if (offline) throw new TypeError('Failed to fetch'); return echt(u, i); };
    const w = await start(od); await rust(1500); const d = w.document;
    const onLine = (x) => Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => x });
    const plus = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.eval("mapLijst().find((c) => c.naam === '" + n + "').id"); };
    const huis = await plus('Huis'), werk = await plus('Werk');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'h1111', velden: { naam: 'Gras', lijst: 'l1111' } }], '" + huis + "'))");
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'w1111', velden: { naam: 'Offerte' } }], '" + werk + "'))"); await rust(2500);
    const huisOud = od.bestanden['doen_' + huis + '.json'].tekst;
    od.zet('doen_' + huis + '_backup_20261120.json', huisOud);
    od.zet('doen_backup_20261120.json', od.bestanden['doen.json'].tekst);
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'h2222', velden: { naam: 'Lamp' } }], '" + huis + "'))"); await rust(2500);
    /* 1. Backups: eerst de bestanden, dan de datums van Huis, bekijken en terugzetten met Ongedaan maken. */
    d.getElementById('tab-instellingen').click(); await slaap(50);
    await w.eval('backupsOpenen()'); await slaap(200);
    const best = () => [...d.querySelectorAll('.backupbestand')].map((r) => r.querySelector('.nm').textContent + '=' + r.querySelector('.tal').textContent).join('|');
    controle('Backups: eerst de bestanden met het aantal (mappenlijst en Map?, dan de mappen; vandaag maakte de app er zelf ook)', /^Mappenlijst en Map\?=\d+\|Huis=\d+\|Werk=\d+$/.test(best()), best());
    d.querySelector('.backupbestand[data-b="' + huis + '"]').click(); await slaap(50);
    const rijen = [...d.querySelectorAll('.backuprij')];
    controle('Huis: de datums van dat bestand', d.querySelector('#backupScherm h2').textContent === 'Huis' && rijen.length >= 1 && rijen.some((r) => /20 nov/.test(r.textContent)));
    rijen.find((r) => /20 nov/.test(r.textContent)).click(); await slaap(300);
    const k = d.getElementById('keuze');
    controle('bekijken: Lijsten 1, Items 1', !!k && /Lijsten\s*1/.test(k.textContent) && /Items\s*1/.test(k.textContent), k && k.textContent);
    k.querySelector('.knop').click(); await rust(2500);
    const items = (b) => Object.values(JSON.parse(od.bestanden['doen_' + b + '.json'].tekst).items).map((x) => x.naam).sort().join();
    controle('terugzetten: Huis zonder Lamp, de stand ervoor bewaard; Werk ongemoeid', items(huis) === 'Gras' && /Lamp/.test((od.bestanden['doen_' + huis + '_voor_terugzetten.json'] || {}).tekst || '') && items(werk) === 'Offerte' && /Ongedaan maken/.test(d.getElementById('m-terug').textContent), items(huis));
    [...d.querySelectorAll('#m-terug .knop')].find((b) => /Ongedaan/.test(b.textContent)).click(); await rust(2500);
    controle('Ongedaan maken: Lamp weer terug in Huis', items(huis) === 'Gras,Lamp', items(huis));
    w.eval('backupSluiten()'); await slaap(30);
    /* 2. Lokale backup: alle bestanden, ook een map die hier nog niet stond. */
    const dl = [];
    w.URL.createObjectURL = (b) => { const u = 'blob:' + dl.length; w.__blobs = Object.assign(w.__blobs || {}, { [u]: b }); return u; }; w.URL.revokeObjectURL = () => {};
    w.HTMLAnchorElement.prototype.click = function () { dl.push({ naam: this.download, blob: w.__blobs[this.href] }); };
    w.eval("kopieen.delete('" + werk + "'); modellen.delete('" + werk + "')");
    await w.eval('lokaalMaken()'); await slaap(100);
    const json = dl[0] ? JSON.parse(await dl[0].blob.text()) : {}, csv = dl[1] ? await dl[1].blob.text() : '';
    controle('lokale backup: één JSON met doen.json en beide mappen (Werk eerst opgehaald), niets ontbreekt', !!json.bestanden && Object.keys(json.bestanden).sort().join() === ['doen.json', 'doen_' + huis + '.json', 'doen_' + werk + '.json'].sort().join() && json.ontbreken.length === 0, JSON.stringify(Object.keys(json.bestanden || {})));
    controle('CSV: kolommen map en lijst, alle mappen', /\nMap\?;;Actie;Los;/.test(csv) && /\nHuis;Tuin;Actie;Gras;/.test(csv) && /\nHuis;Lijst\?;Actie;Lamp;/.test(csv) && /\nWerk;Lijst\?;Actie;Offerte;/.test(csv), csv.slice(0, 300));
    const backupTekst = await dl[0].blob.text();
    /* 3. Offline zonder kopie van Werk: wat er is, met de oranje melding; ook in het bestand. */
    dl.length = 0; onLine(false); offline = true;
    w.eval("kopieen.delete('" + werk + "'); modellen.delete('" + werk + "')");
    await w.eval('lokaalMaken()'); await slaap(100);
    const json2 = dl[0] ? JSON.parse(await dl[0].blob.text()) : {};
    controle('offline: Werk ontbreekt, oranje melding en vermeld in het bestand', json2.ontbreken && json2.ontbreken.join() === 'Werk' && /1 map ontbreekt/.test((d.getElementById('m-lokaal-ontbreekt') || {}).textContent || '') && !(d.getElementById('m-lokaal-ontbreekt').className.includes('info')));
    onLine(true); offline = false; w.eval("meldingWeg('m-lokaal-ontbreekt')"); await w.eval('kopieHalen(\'' + werk + '\')'); await rust(1000);
    /* 4. Uit bestand terugzetten: Alles of één bestand. */
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'w2222', velden: { naam: 'Notulen' } }], '" + werk + "'))"); await rust(2500);
    w.eval('window.__b = ' + JSON.stringify(backupTekst));
    w.eval("lokaalTerugVragen('doen_lokaal_20261130_0600.json', 0, window.__b)"); await slaap(30);
    const opties = () => [...d.querySelectorAll('#keuze .optie .nm')].map((x) => x.firstChild.textContent).join('|');
    controle('keuze: Alles, de mappenlijst, Huis, Werk', opties() === 'Alles|Mappenlijst en Map?|Huis|Werk', opties());
    [...d.querySelectorAll('#keuze .optie')].find((b) => /Werk/.test(b.textContent)).click(); await slaap(30);
    controle('dan bevestigen: "Werk terugzetten?"', /Werk terugzetten\?/.test(d.getElementById('keuze').textContent));
    [...d.querySelectorAll('#keuze .bewerkknoppen .knop')].pop().click(); await rust(2500);
    controle('Werk teruggezet (zonder Notulen); Huis ongemoeid', items(werk) === 'Offerte' && items(huis) === 'Gras,Lamp', items(werk) + ' / ' + items(huis));
    /* 5. Offline terugzetten: oranje bevestiging, meteen in beeld, bij verbinding naar OneDrive. */
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'h3333', velden: { naam: 'Dakgoot' } }], '" + huis + "'))"); await rust(2500);
    onLine(false); offline = true;
    /* Offline al iets in Huis gezet (nog niet verstuurd): blijft, want de backup gaat vooraan. */
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'h4444', velden: { naam: 'Kraan' } }], '" + huis + "'))"); await slaap(50);
    w.eval("lokaalTerugVragen('doen_lokaal_20261130_0600.json', 0, window.__b)"); await slaap(30);
    [...d.querySelectorAll('#keuze .optie')].find((b) => /Huis/.test(b.textContent)).click(); await slaap(30);
    const kz = d.getElementById('keuze'), ja = [...kz.querySelectorAll('.bewerkknoppen .knop')].pop();
    controle('offline: oranje bevestiging met de gevolgen', /Je bent offline/.test(kz.textContent) && ja.classList.contains('oranje'));
    ja.click(); await slaap(100);
    controle('meteen in beeld: Huis zoals in de backup (Dakgoot weg), met Kraan die hier nog wachtte; melding blijft staan', w.eval("Array.from(modelVan('" + huis + "').items.values()).map((x) => x.naam).sort().join()") === 'Gras,Kraan,Lamp' && !!d.getElementById('m-terug-wacht'), w.eval("Array.from(modelVan('" + huis + "').items.values()).map((x) => x.naam).sort().join()"));
    onLine(true); offline = false; w.eval('planSync(0, true)'); await rust(3000);
    controle('bij verbinding: in OneDrive vervangen (met Kraan), de stand ervoor bewaard, melding weg', items(huis) === 'Gras,Kraan,Lamp' && /Dakgoot/.test((od.bestanden['doen_' + huis + '_voor_terugzetten.json'] || {}).tekst || '') && !d.getElementById('m-terug-wacht'), items(huis));
    /* 6. Alles terugzetten brengt een verwijderde map terug; een nieuwere map blijft. */
    const nieuw = await plus('Club');
    controle('nieuwe map, niet gekozen: zijn bestand staat meteen in OneDrive (30 nov)', !!od.bestanden['doen_' + nieuw + '.json'] && w.eval('gekozen') !== nieuw);
    await w.eval("mapVerwijderen('" + werk + "')"); await slaap(100);
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click();
    await slaap(7600); await rust(4000); await rust(3000);
    controle('(Werk is verwijderd)', !od.bestanden['doen_' + werk + '.json'] && !w.eval("model.mappen.has('" + werk + "')"));
    /* Alleen Werk: bestand en regel terug. */
    w.eval("lokaalTerugVragen('doen_lokaal_20261130_0600.json', 0, window.__b)"); await slaap(30);
    [...d.querySelectorAll('#keuze .optie')].find((b) => /Werk/.test(b.textContent)).click(); await slaap(30);
    [...d.querySelectorAll('#keuze .bewerkknoppen .knop')].pop().click(); await rust(3000); await rust(3000);
    controle('alleen Werk terugzetten: de verwijderde map is terug (bestand en in de lijst)', w.eval("model.mappen.has('" + werk + "')") && !!od.bestanden['doen_' + werk + '.json'] && JSON.parse(od.bestanden['doen.json'].tekst).mappen[werk].naam === 'Werk');
    w.eval("lokaalTerugVragen('doen_lokaal_20261130_0600.json', 0, window.__b)"); await slaap(30);
    [...d.querySelectorAll('#keuze .optie')].find((b) => /Alles/.test(b.textContent)).click(); await slaap(30);
    [...d.querySelectorAll('#keuze .bewerkknoppen .knop')].pop().click(); await rust(3000); await rust(3000);
    const mappen = w.eval('mapLijst().map((c) => c.naam).sort().join()');
    controle('Alles: Werk terug (bestand en in de lijst), Club (nieuwer dan de backup) blijft', mappen === 'Club,Huis,Werk' && !!od.bestanden['doen_' + werk + '.json'] && !!od.bestanden['doen_' + nieuw + '.json'], mappen);
    w.close(); vensters.length = 0;
  }

  /* 5z95. Review-besluiten 30 nov, punten 2–7: verplaatsen met wijziging elders, wijziging naar verplaatst item, dubbele
     mapnaam, terugzetten met mijn wijzigingen, Leeg beginnen, map verwijderen vers. */
  if (deel('5z95 review-besluiten 30 nov: gegevens')) {
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.eval("mapLijst().find((c) => c.naam === '" + n + "').id"); };
    const offlineFetch = (od) => { const echt = od.fetch; const s = { uit: false }; od.fetch = async (u, i) => { if (s.uit) throw new TypeError('Failed to fetch'); return echt(u, i); }; return s; };
    const bestand = (od, b) => JSON.parse(od.bestanden['doen_' + b + '.json'].tekst);
    const zetServer = (od, b, f) => { const j = bestand(od, b); f(j); od.zet('doen_' + b + '.json', JSON.stringify(j)); };
    /* Punt 4: twee apparaten maken offline "Werk": de tweede heet "Werk 2", met zijn item bereikbaar. */
    {
      const od = onedrive('actie;Los\n'), net = offlineFetch(od);
      const idbA = new (require('fake-indexeddb').IDBFactory)(), idbB = new (require('fake-indexeddb').IDBFactory)();
      const A = await start(od, null, idbA); await rust(1500);
      const B = await start(od, null, idbB); await rust(1500);
      net.uit = true; Object.defineProperty(B.navigator, 'onLine', { configurable: true, get: () => false });
      const werkB = await plus(B, 'Werk');
      B.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'o1111', velden: { naam: 'Offerte sturen' } }], '" + werkB + "'))"); await slaap(50);
      net.uit = false;
      const werkA = await plus(A, 'Werk');
      Object.defineProperty(B.navigator, 'onLine', { configurable: true, get: () => true }); B.eval('planSync(0, true)'); await rust(4000);
      const c = JSON.parse(od.bestanden['doen.json'].tekst).mappen;
      controle('punt 4: twee keer offline "Werk": de tweede heet "Werk 2", het item staat in zijn bestand', c[werkA].naam === 'Werk' && c[werkB] && c[werkB].naam === 'Werk 2' && !!bestand(od, werkB).items.o1111, JSON.stringify(c));
      A.close(); B.close(); vensters.length = 0;
    }
    /* Punt 3: een wijziging aan een item dat elders naar een andere map ging, komt daar terecht. */
    {
      const od = onedrive('actie;Los\n'), net = offlineFetch(od);
      const w = await start(od); await rust(1500); const d = w.document;
      const huis = await plus(w, 'Huis'), werk = await plus(w, 'Werk');
      w.eval("kiesMap('" + werk + "')"); await rust(2000); w.eval("kiesMap('" + huis + "')"); await rust(2000);
      w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'k1111', velden: { naam: 'Kraan' } }], '" + huis + "'))"); await rust(2500);
      net.uit = true; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
      w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'k1111', veld: 'notitie', oud: '', nieuw: 'pakking 15 mm' }], '" + huis + "'))"); await slaap(50);
      /* Elders: Kraan van Huis naar Werk. */
      const rec = bestand(od, huis).items.k1111;
      zetServer(od, huis, (j) => { delete j.items.k1111; });
      zetServer(od, werk, (j) => { j.items.k1111 = Object.assign({}, rec, { ontv: '2026-11-30T05:00' }); });
      net.uit = false; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
      w.eval('planSync(0, true)'); await rust(4000); await rust(4000);
      controle('punt 3: de notitie staat in Werk; melding "staat nu in Werk"', bestand(od, werk).items.k1111.notitie === 'pakking 15 mm' && /Kraan staat nu in Werk; je wijziging is daar doorgevoerd/.test(d.getElementById('meldingen').textContent), JSON.stringify(bestand(od, werk).items.k1111) + ' ' + d.getElementById('meldingen').textContent);
      w.close(); vensters.length = 0;
    }
    /* Punt 2: verplaatsen terwijl elders de bron gewijzigd werd: die wijziging gaat mee. */
    {
      const od = onedrive('actie;Los\n'), net = offlineFetch(od);
      const w = await start(od); await rust(1500); const d = w.document;
      const huis = await plus(w, 'Huis'), werk = await plus(w, 'Werk');
      w.eval("kiesMap('" + werk + "')"); await rust(2000); w.eval("kiesMap('" + huis + "')"); await rust(2000);
      w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'f1111', velden: { naam: 'Offerte', notitie: 'versie 1' } }], '" + huis + "'))"); await rust(2500);
      net.uit = true; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
      w.eval("actieOpenen('f1111')"); await slaap(50); w.eval("bd.map = '" + werk + "'"); d.getElementById('actieOpslaan').click(); await slaap(200);
      zetServer(od, huis, (j) => { j.items.f1111.notitie = 'versie 1, aangevuld op de laptop'; });
      net.uit = false; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
      w.eval('planSync(0, true)'); await rust(4000); await rust(4000);
      const f = bestand(od, werk).items.f1111;
      controle('punt 2: in Werk staat de aangevulde notitie; weg uit Huis', !!f && f.notitie === 'versie 1, aangevuld op de laptop' && !bestand(od, huis).items.f1111, JSON.stringify(f));
      w.close(); vensters.length = 0;
    }
    /* Punt 7: verwijderen met een oude kopie: eerst vers, dus een wijziging van elders aan een item gaat mee. */
    {
      const od = onedrive('actie;Los\n');
      const w = await start(od); await rust(1500); const d = w.document;
      const werk = await plus(w, 'Werk');
      w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'q1111', velden: { naam: 'Offerte', notitie: 'oud' } }], '" + werk + "'))"); await rust(2500);
      zetServer(od, werk, (j) => { j.items.q1111.notitie = 'nieuw van elders'; });
      await w.eval("mapVerwijderen('" + werk + "')"); await slaap(100);
      [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click();
      await slaap(7600); await rust(4000); await rust(4000);
      const q = JSON.parse(od.bestanden['doen.json'].tekst).items.q1111;
      controle('punt 7: map verwijderen haalt eerst vers op: de notitie van elders gaat mee naar Map?', !!q && q.notitie === 'nieuw van elders', JSON.stringify(q));
      w.close(); vensters.length = 0;
    }
    /* Punt 5: elders verwijderd, Terugzetten met mijn wijzigingen: hele map terug, items uit Map? terug in de map. */
    {
      const od = onedrive('actie;Los\n'), net = offlineFetch(od);
      const w = await start(od); await rust(1500); const d = w.document;
      const huis = await plus(w, 'Huis');
      w.eval("handelen([{ actie: 'zet', soort: 'map', b: '', id: '" + huis + "', veld: 'kleur', oud: '', nieuw: 'groen' }, { actie: 'zet', soort: 'map', b: '', id: '" + huis + "', veld: 'fav', oud: '', nieuw: '1' }])");
      w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'g1111', velden: { naam: 'Gras' } }], '" + huis + "'))"); await rust(2500);
      w.eval("kiesMap('" + huis + "')"); await rust(2000);
      net.uit = true; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
      w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'g1111', veld: 'notitie', oud: '', nieuw: 'kort' }], '" + huis + "'))"); await slaap(50);
      /* Elders verwijderd: Gras naar doen.json (nieuwere ontv), regel en bestand weg. */
      const c = JSON.parse(od.bestanden['doen.json'].tekst); delete c.mappen[huis]; c.items.g1111 = { naam: 'Gras', ontv: '2026-11-30T05:00' };
      od.zet('doen.json', JSON.stringify(c)); delete od.bestanden['doen_' + huis + '.json'];
      net.uit = false; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
      w.eval('planSync(0, true)'); await rust(4000);
      const knop = [...d.querySelectorAll('#meldingen .knop')].find((b) => /Terugzetten met mijn wijzigingen/.test(b.textContent));
      if (knop) knop.click(); await rust(4000); await rust(4000);
      const c2 = JSON.parse(od.bestanden['doen.json'].tekst);
      controle('punt 5: map terug met kleur en favoriet; Gras met "kort" in Huis, niet meer in Map?', !!knop && c2.mappen[huis] && c2.mappen[huis].kleur === 'groen' && c2.mappen[huis].fav === '1' && !c2.items.g1111 && bestand(od, huis).items.g1111 && bestand(od, huis).items.g1111.notitie === 'kort', JSON.stringify(c2));
      /* Punt 7: offline een map verwijderen met een kopie van meer dan een dag oud: kan niet. */
      Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
      w.eval("kopieen.get('" + huis + "').tijd = Date.now() - 2 * 864e5");
      await w.eval("mapVerwijderen('" + huis + "')"); await slaap(50);
      controle('punt 7: offline met een oude kopie: niet verwijderen, melding', !d.getElementById('keuze') && /kan zonder verbinding niet verwijderd worden/.test(d.getElementById('meldingen').textContent) && w.eval("model.mappen.has('" + huis + "')"));
      Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
      /* Punt 6: Leeg beginnen leegt alleen Map?; Huis blijft (ook in een nieuwe doen.json). */
      delete od.bestanden['doen.json']; w.eval('planSync(0, true)'); await rust(3000);
      const lb = [...d.querySelectorAll('#m-weg button')].find((b) => b.textContent === 'Leeg beginnen');
      if (lb) lb.click(); await slaap(30);
      [...d.querySelectorAll('#keuze .knop')].pop().click(); await slaap(100); await rust(3000);
      const c3 = od.bestanden['doen.json'] ? JSON.parse(od.bestanden['doen.json'].tekst) : {};
      controle('punt 6: Leeg beginnen: nieuwe doen.json zonder Los, met Huis; Huis zelf ongemoeid', !!lb && c3.mappen && !!c3.mappen[huis] && !Object.values(c3.items || {}).some((x) => x.naam === 'Los') && !!bestand(od, huis).items.g1111, JSON.stringify(c3));
      w.close(); vensters.length = 0;
    }
  }

  /* 5z96. Review-besluiten 30 nov, UI: verplaatsmelding, mapscherm vers, alleen inlezen wat veranderde, Map?/Lijst?,
     rondje leisteen, mapregel met twee knoppen. */
  if (deel('5z96 review-besluiten 30 nov: UI')) {
    const od = onedrive('actie;Los\n');
    const echt = od.fetch; let uit = false;
    od.fetch = async (u, i) => { if (uit) throw new TypeError('Failed to fetch'); return echt(u, i); };
    const w = await start(od); await rust(1500); const d = w.document;
    const onLine = (x) => Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => x });
    const plus = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.eval("mapLijst().find((c) => c.naam === '" + n + "').id"); };
    const bestand = (b) => JSON.parse(od.bestanden['doen_' + b + '.json'].tekst);
    const zetServer = (b, f) => { const j = bestand(b); f(j); od.zet('doen_' + b + '.json', JSON.stringify(j)); };
    const huis = await plus('Huis'), werk = await plus('Werk');
    w.eval("kiesMap('" + werk + "')"); await rust(2000); w.eval("kiesMap('" + huis + "')"); await rust(2000);
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'k1111', velden: { naam: 'Kraan' } }], '" + huis + "'))"); await rust(2500);
    /* Mapregel: het icoon en de naam zijn twee knoppen, de regel zelf niet. */
    d.getElementById('tab-mappen').click(); await slaap(30);
    const rw = d.querySelector('#mapLijst .maprij[data-id="' + werk + '"]');
    controle('mapregel: icoon (kiezen) en naam (openen) als twee knoppen; de regel zelf geen knop; Map? grijs', !rw.getAttribute('role') && rw.querySelector('button.mapknop') && rw.querySelector('button.nm').getAttribute('aria-label') === 'Werk openen' && d.querySelector('#mapLijst .maprij.zonder button.nm').classList.contains('grijs') && d.querySelector('#mapLijst .maprij.zonder .nm').textContent === 'Map?');
    d.getElementById('tab-doen').click(); await slaap(30);
    /* Punt 16: niets veranderd in Werk: zijn model wordt niet opnieuw ingelezen. */
    const voor = w.eval("(window.__m = modelVan('" + werk + "'), 1)");
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'h2222', velden: { naam: 'Lamp' } }], '" + huis + "'))"); w.eval('bouwModel()');
    controle('punt 16: een wijziging in Huis leest Werk niet opnieuw in (zelfde model)', voor === 1 && w.eval("window.__m === modelVan('" + werk + "')") && w.eval("modelVan('" + huis + "').items.has('h2222')"));
    await rust(2500);
    /* Punt 13: verplaatst, maar in Werk bestond die naam intussen al: eigen melding, blijft in Huis. */
    uit = true; onLine(false);
    w.eval("actieOpenen('k1111')"); await slaap(50); w.eval("bd.map = '" + werk + "'"); d.getElementById('actieOpslaan').click(); await slaap(200);
    zetServer(werk, (j) => { j.items.z9999 = { naam: 'Kraan' }; });
    uit = false; onLine(true); w.eval('planSync(0, true)'); await rust(4000); await rust(3000);
    controle('punt 13: "Kraan niet verplaatst: in Werk bestond die naam al. Hij staat nog in Huis."', /Kraan niet verplaatst: in Werk bestond die naam al\. Hij staat nog in Huis\./.test(d.getElementById('meldingen').textContent) && !!bestand(huis).items.k1111 && !/Niet doorgevoerd/.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    /* Punt 14: het mapscherm van een niet-gekozen map met een oude kopie haalt hem vers op. */
    zetServer(werk, (j) => { j.lijsten = (j.lijsten || []).concat([{ id: 'l7777', naam: 'Offertes' }]); });
    w.eval("kopieen.get('" + werk + "').tijd = Date.now() - 5 * 60000");
    d.getElementById('tab-mappen').click(); await slaap(30);
    w.eval("mapOpenen('" + werk + "')");
    const eerst = [...d.querySelectorAll('#mapScherm .maprij .nm')].map((x) => x.textContent).join();
    await rust(3000); await slaap(300);
    const daarna = [...d.querySelectorAll('#mapScherm .maprij .nm')].map((x) => x.textContent).join();
    controle('punt 14: mapscherm toont eerst de kopie, daarna vers (met Offertes)', !/Offertes/.test(eerst) && /Offertes/.test(daarna), eerst + ' → ' + daarna);
    w.eval('mapSluiten()');
    /* Punt 10: het afgevinkte rondje is leisteen. */
    controle('punt 10: afgevinkt rondje leisteen (#334E68)', /fill="#334E68"/.test(w.eval('RONDJE.vol')) && !/14B3BF/.test(w.eval('RONDJE.vol')));
    w.close(); vensters.length = 0;
  }

  /* 5z97. Openen met (30 nov, per apparaat): laatst gekozen, Map? of een vaste map. */
  if (deel('5z97 openen met')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    let w = await start(od, null, idb); await rust(1500); let d = w.document;
    const plus = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.eval("mapLijst().find((c) => c.naam === '" + n + "').id"); };
    const huis = await plus('Huis'), werk = await plus('Werk');
    w.eval("kiesMap('" + huis + "')"); await rust(2000);
    d.getElementById('tab-instellingen').click(); await slaap(30);
    controle('Instellingen: "Openen met" staat op Laatste', d.querySelector('#openMet span').textContent === 'Laatste');
    d.getElementById('openMet').click(); await slaap(30);
    const opties = [...d.querySelectorAll('#keuze .optie .nm')].map((x) => x.textContent).join();
    controle('keuzes: Laatst gekozen, Map? (grijs), dan de mappen', opties === 'Laatste,Map?,Huis,Werk' && d.querySelectorAll('#keuze .optie .nm')[1].classList.contains('grijs'), opties);
    [...d.querySelectorAll('#keuze .optie')].find((b) => /Werk/.test(b.textContent)).click(); await slaap(50);
    controle('gekozen: Werk in de regel', d.querySelector('#openMet span').textContent === 'Werk');
    w.close(); vensters.length = 0;
    w = await start(od, null, idb); await rust(2000); d = w.document;
    controle('opnieuw starten: opent met Werk (de laatst gekozen was Huis)', w.eval('gekozen') === werk && d.getElementById('kopNaam').textContent === 'Werk');
    w.eval("kiesMap('" + huis + "')"); await rust(1500);
    w.eval("openMet = '-'; keuzeBewaren('openMet')"); await slaap(50);
    w.close(); vensters.length = 0;
    w = await start(od, null, idb); await rust(2000); d = w.document;
    controle('Openen met Map?: opent zonder map', w.eval('gekozen') === '' && d.getElementById('kopNaam').textContent === 'Map?');
    w.eval("kiesMap('" + huis + "')"); await slaap(50); d.getElementById('tab-mappen').click(); await slaap(30);
    d.getElementById('kopMap').click(); await slaap(50);
    controle('tik op "Doen" (Mappen): naar Lijsten in de laatste map (niet de startmap; 30 nov avond)', !d.getElementById('scherm-doen').hidden && w.eval('gekozen') === huis);
    w.eval("openMet = '" + werk + "'; keuzeBewaren('openMet')"); await slaap(50);
    await w.eval("mapVerwijderen('" + werk + "')"); await slaap(100);
    const ja = [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen'); if (ja) ja.click();
    await slaap(7600); await rust(4000); await rust(3000);
    w.eval("kiesMap('" + huis + "')"); await rust(1500);
    w.close(); vensters.length = 0;
    w = await start(od, null, idb); await rust(2000); d = w.document;
    d.getElementById('tab-instellingen').click(); await slaap(30);
    controle('vaste map verwijderd: weer de laatst gekozen (Huis), instelling terug op Laatste', w.eval('gekozen') === huis && d.querySelector('#openMet span').textContent === 'Laatste' && w.eval('openMet') === '');
    w.close(); vensters.length = 0;
  }

  /* 5z98. Koppen (30 nov, zoals thuis 1352909-00C): lange naam ingekort, open en dicht via icoon en naam. */
  if (deel('5z99 vastgezet: de punaise is de kop, de lijst staat in de regel')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('kopMap').click(); await slaap(30);
    const v = d.getElementById('mapTekst'); v.value = 'Werk'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    const b = w.eval("mapLijst()[0].id");
    await kiesMapNaam(w, d, 'Werk');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'NU' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Ooit, als er tijd over is na de jaarafsluiting en de begroting' } }," +
      "{ actie: 'nieuw', soort: 'item', id: 'v1111', velden: { naam: 'Begroting', lijst: 'l1111', datum: '2026-12-08', vast: '1' } }, { actie: 'nieuw', soort: 'item', id: 'v2222', velden: { naam: 'Offerte', lijst: 'l2222', vast: '1', prio: 'laag' } }," +
      "{ actie: 'nieuw', soort: 'item', id: 'v3333', velden: { naam: 'Los vast', vast: '1' } }, { actie: 'nieuw', soort: 'item', id: 'v4444', velden: { naam: 'Maten', soort: 'notitie', lijst: 'l1111', vast: '1' } }], '" + b + "'))");
    d.getElementById('tab-doen').click(); await slaap(40);
    const rij = (id) => d.querySelector('#doenLijst [data-blok="vast"] .actierij[data-id="' + id + '"]');
    const label = (id) => { const l = rij(id) && rij(id).querySelector('.lijstlabel'); return l ? l.textContent : ''; };
    controle('kop van Vastgezet: de punaise en het woord Vastgezet in beeld (1 dec)', !!d.querySelector('[data-blok="vast"] .kopnaam.pinkop svg') && d.querySelector('[data-blok="vast"] .kopnaam').textContent === 'Vastgezet' && !d.querySelector('[data-blok="vast"] .kopnaam .vh'));
    controle('in de regel de lijst (ook bij een notitie); zonder lijst niets', label('v1111') === 'NU' && label('v2222') === 'Ooit, als er tijd over is na de jaarafsluiting en de begroting' && label('v4444') === 'NU' && label('v3333') === '', [label('v1111'), label('v2222'), label('v3333'), label('v4444')].join('|'));
    controle('met datum: datum en lijst op één regel (datum eerst)', !!rij('v1111').querySelector('.metlijst > .wanneer + .lijstlabel'));
    const merk = (id) => { const m = rij(id) && rij(id).querySelector('.rijmerk'); return m ? [...m.children].map((x) => (/M15 4\.5/.test(x.outerHTML) ? 'pin' : /#1F63B8/.test(x.outerHTML) ? 'laag' : /#C62828/.test(x.outerHTML) ? 'hoog' : '?')).join('+') : ''; };
    controle('rechts in de regel de punaise (1 dec, avond), met de prioriteit eronder (↓ blauw, 2 dec); ook bij een notitie', merk('v1111') === 'pin' && merk('v2222') === 'pin+laag' && merk('v4444') === 'pin', [merk('v1111'), merk('v2222'), merk('v4444')].join('|'));
    controle('niet onder NU zelf', !d.querySelector('#doenLijst [data-blok="lijst:l1111"] .actierij[data-id="v1111"]'));
    w.eval("handelen(metDoel([{ actie: 'zet', soort: 'lijst', id: 'l1111', veld: 'naam', oud: 'NU', nieuw: 'Nu meteen' }], '" + b + "'))"); await slaap(30);
    controle('lijst hernoemd: de regel toont de nieuwe naam (niet uit het geheugen)', label('v1111') === 'Nu meteen' && label('v4444') === 'Nu meteen', label('v1111'));
    /* Zoeken (1 dec, avond): kleine filters met aantallen, geen lijstkoppen, één blok, vastgezet eerst, overal de lijst. */
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'z1111', velden: { naam: 'Ooievaar', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'z2222', velden: { naam: 'Offerte nakijken', lijst: 'l2222', datum: '2026-12-08' } }], '" + b + "'))");
    const zv = d.getElementById('doenTekst'); zv.focus(); zv.value = 'o'; zv.dispatchEvent(new w.Event('input')); await slaap(40);
    const zr = () => [...d.querySelectorAll('#doenLijst [data-blok="zoek"] .actierij')].map((r) => r.querySelector('.nm').textContent + ':' + ((r.querySelector('.lijstlabel') || {}).textContent || '')).join('|');
    controle('zoeken: één blok zonder kop, geen lijstkoppen en geen blok Vastgezet', !!d.querySelector('#doenLijst [data-blok="zoek"]') && !d.querySelector('#doenLijst [data-blok="zoek"] .kopbalk') && !d.querySelector('#doenLijst .lijstkop') && !d.querySelector('[data-blok="vast"]'), [...d.querySelectorAll('#doenLijst [data-blok]')].map((x) => x.dataset.blok).join());
    controle('zoeken: vastgezet eerst, daarna op naam; in elke regel de lijst', /^(Begroting|Offerte|Los vast|Maten):/.test(zr()) && zr().indexOf('Ooievaar:Nu meteen') > zr().indexOf('Offerte:') && zr().indexOf('Offerte nakijken:Ooit') !== -1, zr());
    controle('zoeken: dezelfde filterknoppen (2 dec: één versie), met aantallen', !d.getElementById('doenFilters').classList.contains('mini') && [...d.querySelectorAll('#doenFilters .filter .n')].length === 5);
    zv.value = ''; zv.dispatchEvent(new w.Event('input')); await slaap(40);
    controle('niet zoeken: weer lijstkoppen, geen lijst in een gewone regel', !!d.querySelector('#doenLijst .lijstkop') && !d.querySelector('#doenLijst [data-blok="lijst:l1111"] .actierij[data-id="z1111"] .lijstlabel'));
    w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'v1111', veld: 'vast', oud: '1', nieuw: '' }], '" + b + "'))"); await slaap(30);
    controle('punaise eraf: weer onder zijn lijst, zonder lijstlabel', !!d.querySelector('#doenLijst [data-blok="lijst:l1111"] .actierij[data-id="v1111"]') && !d.querySelector('#doenLijst .actierij[data-id="v1111"] .lijstlabel'));
  }
  if (deel('5z9l laptopmodus: geen tabbalk, de kop wisselt')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const sw = d.getElementById('swLaptop'), kop = d.getElementById('kopMap');
    controle('standaard uit, schakelaar uit', !d.body.classList.contains('laptop') && sw.getAttribute('aria-checked') === 'false');
    d.getElementById('tab-instellingen').click(); await slaap(30);
    sw.click(); await slaap(30);
    controle('aan: laptop', d.body.classList.contains('laptop') && sw.getAttribute('aria-checked') === 'true');
    kop.click(); await slaap(30);
    controle('kop op Instellingen: naar Lijsten', !d.getElementById('scherm-doen').hidden);
    kop.click(); await slaap(30);
    controle('kop op Lijsten: naar Mappen', !d.getElementById('scherm-mappen').hidden);
    kop.click(); await slaap(30);
    controle('kop op Mappen: naar Lijsten', !d.getElementById('scherm-doen').hidden);
    const w2 = await start(od, null, idb); await rust(1500); const d2 = w2.document;
    controle('onthouden op dit apparaat (na opnieuw openen nog aan)', d2.body.classList.contains('laptop'));
    d2.getElementById('tab-instellingen').click(); await slaap(30);
    d2.getElementById('swLaptop').click(); await slaap(30);
    controle('uit: weer zonder laptop', !d2.body.classList.contains('laptop') && d2.getElementById('swLaptop').getAttribute('aria-checked') === 'false');
  }
  if (deel('5z9s lijstscherm: een lijst openen zoals een afdeling in thuis')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('kopMap').click(); await slaap(30);
    const v = d.getElementById('mapTekst'); v.value = 'Werk'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    const b = w.eval("mapLijst()[0].id");
    await kiesMapNaam(w, d, 'Werk');
    const vandaag = w.eval('datumTekst(new Date())'), gisteren = w.eval("datumTekst(new Date(Date.now() - 86400000))");
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'NU' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Ooit' } }," +
      "{ actie: 'nieuw', soort: 'item', id: 'n1111', velden: { naam: 'Begroting', lijst: 'l1111', datum: '2099-12-08' } }, { actie: 'nieuw', soort: 'item', id: 'n2222', velden: { naam: 'Zakelijke achterstand', lijst: 'l1111', datum: '" + gisteren + "' } }," +
      "{ actie: 'nieuw', soort: 'item', id: 'n3333', velden: { naam: 'Aantekening', lijst: 'l1111', soort: 'notitie' } }, { actie: 'nieuw', soort: 'item', id: 'n4444', velden: { naam: 'Klaar ding', lijst: 'l1111', klaar: '2026-11-01T10:00' } }," +
      "{ actie: 'nieuw', soort: 'item', id: 'n5555', velden: { naam: 'Zonder lijst', datum: '" + vandaag + "' } }], '" + b + "'))");
    d.getElementById('tab-mappen').click(); await slaap(30);
    d.querySelector('#mapLijst .maprij[data-id="' + b + '"] .nm').click(); await slaap(30);
    const tal = (id) => d.querySelector('#mapScherm .maprij[data-id="' + id + '"] .lijsttal').textContent;
    controle('mapscherm: aantal open acties en notities per lijst (gedaan telt niet)', tal('l1111') === '3' && tal('l2222') === '0', tal('l1111') + ' ' + tal('l2222'));
    d.querySelector('#mapLos .kopbalk').click(); await slaap(20);
    const los = d.querySelector('#mapLos .zoekrij[data-id="n5555"]');
    controle('Lijst?: tweede regel met de datum, geen schuine pijl meer (1 dec)', !!los.querySelector('.wanneer .pasblok') && !los.querySelector('.spring'));
    v.focus(); v.value = 'begr'; v.dispatchEvent(new w.Event('input')); await slaap(20);
    const tr = d.querySelector('#mapTreffers .zoekrij[data-id="n1111"]');
    controle('zoeken: de treffer met datum, zonder lijstnaam en zonder schuine pijl', !!tr && !!tr.querySelector('.wanneer .pasblok') && !/NU/.test(tr.querySelector('.tekstknop').textContent) && !tr.querySelector('.spring'));
    v.value = ''; v.dispatchEvent(new w.Event('input')); await slaap(20);
    d.querySelector('#mapScherm .maprij[data-id="l1111"]').click(); await slaap(30);
    const namen = () => [...d.querySelectorAll('#mapScherm .mapinhoud .zoekrij .nm')].map((x) => x.textContent).join();
    controle('lijstscherm: kop NU met de map eronder, potlood; A–Z (ook te laat op naam, 2 dec), notities erna; geen gedane', d.querySelector('#mapScherm .wdkop h2 .nm').textContent === 'NU' && d.querySelector('#mapScherm .wdkop h2 .sub').textContent === 'Werk'
      && !!d.querySelector('#mapScherm .wdkop .bewerk') && namen() === 'Begroting,Zakelijke achterstand,Aantekening' && d.querySelector('#lijstItems .tal').textContent === '2' && d.querySelector('#lijstNotities .tal').textContent === '1' && d.querySelector('#lijstItems .kopnaam').textContent === 'Acties' && d.querySelector('#lijstNotities .kopnaam').textContent === 'Notities', namen());
    { const k = d.getElementById('sorteren');
      controle('lijstscherm: de sorteerknop in de titelbalk (1 dec, avond)', !k.hidden);
      w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'n6666', velden: { naam: 'Aanvraag', lijst: 'l1111', datum: '2099-01-05' } }], '" + b + "'))"); await slaap(30);
      await sorteerKies(w, d, 'az');
      controle('A–Z: alles op naam, ook te laat', namen() === 'Aanvraag,Begroting,Zakelijke achterstand,Aantekening', namen());
      await sorteerKies(w, d, 'datum');
      controle('tik: acties op datum (te laat eerst), notities blijven op naam', namen() === 'Zakelijke achterstand,Aanvraag,Begroting,Aantekening' || namen() === 'Zakelijke achterstand,Aanvraag,Begroting,Aantekening', namen());
      w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'n6666', veld: 'datum', oud: '2099-01-05', nieuw: '2099-12-20' }], '" + b + "'))"); await slaap(30);
      controle('op datum: Begroting (8 dec) voor Aanvraag (20 dec)', namen() === 'Zakelijke achterstand,Begroting,Aanvraag,Aantekening', namen());
      await sorteerKies(w, d, 'az');
      controle('terug naar A–Z: Aanvraag voor Begroting', namen() === 'Aanvraag,Begroting,Zakelijke achterstand,Aantekening', namen());
      d.querySelector('#lijstNotities .kopbalk').click(); await slaap(30);
      controle('Notities inklappen: dicht (aantal blijft), bewaard per apparaat', !d.querySelector('#lijstNotities .lijst') && d.querySelector('#lijstNotities .tal').textContent === '1' && w.eval("doen.dicht.has('ls:notities')"));
      d.querySelector('#lijstNotities .kopbalk').click(); await slaap(30);
      w.eval("handelen(metDoel([{ actie: 'weg', soort: 'item', id: 'n6666' }], '" + b + "'))"); await slaap(30);
      w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'n1111', veld: 'prio', oud: '', nieuw: 'hoog' }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'vast', oud: '', nieuw: '1' }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'link', oud: '', nieuw: 'https://voorbeeld.nl/" + 'x'.repeat(10) + "' }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'naam', oud: 'Begroting', nieuw: 'Begroting met een hele lange naam die nooit op een regel past' }], '" + b + "'))"); await slaap(30);
      const br = d.querySelector('#lijstItems .zoekrij[data-id="n1111"]');
      controle('lijstscherm: punaise en ster rechts in de regel, zoals op Lijsten; het linkje naast de naam, niet erin (review 2 dec)', br.querySelectorAll('.rijmerk svg').length === 2 && /vastgezet/.test(br.querySelector('.vh').textContent) && !!br.querySelector('.nmrij > .nm + .heeftlink') && !br.querySelector('.nm .heeftlink'));
      w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'n1111', veld: 'prio', oud: 'hoog', nieuw: '' }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'vast', oud: '1', nieuw: '' }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'link', oud: 'https://voorbeeld.nl/xxxxxxxxxx', nieuw: '' }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'naam', oud: 'Begroting met een hele lange naam die nooit op een regel past', nieuw: 'Begroting' }], '" + b + "'))"); await slaap(30); }
    controle('lijstscherm: de balk zegt "Actie of notitie"', v.placeholder === 'Actie of notitie');
    v.focus(); v.value = 'Rapport'; v.dispatchEvent(new w.Event('input')); await slaap(20);
    controle('lijstscherm, typen: geen keuze boven de balk (1 dec, avond)', d.getElementById('tagLijst').hidden);
    d.getElementById('mapPlus').click(); await slaap(20);
    controle('typen: filtert; + keuze alleen actie en notitie', namen() === '' && /Niets gevonden/.test(d.querySelector('#mapScherm .mapinhoud').textContent) && [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].map((x) => x.dataset.soort).join() === 'actie,notitie');
    w.eval('mapPlusDoen()'); await slaap(30);
    const rap = w.eval("JSON.stringify(Array.from(modelVan('" + b + "').items.values()).filter((x) => x.naam === 'Rapport').map((x) => x.lijst))");
    controle('lijstscherm: de +-knop heet Actie toevoegen (1 dec)', d.getElementById('mapPlus').getAttribute('aria-label') === 'Actie toevoegen');
    controle('toevoegen (+, standaard): in deze lijst, vak leeg, de regel licht op', rap === '["l1111"]' && v.value === '' && !!d.querySelector('#mapScherm .mapinhoud .zoekrij.oplicht'), rap);
    v.focus(); v.value = 'Losse aantekening'; v.dispatchEvent(new w.Event('input')); await slaap(20); d.getElementById('mapPlus').click(); await slaap(20);
    [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'notitie').click(); await slaap(40);
    { const nid = w.eval("(Array.from(modelVan('" + b + "').items.values()).find((x) => x.naam === 'Losse aantekening') || {}).id");
      controle('lijstscherm, + notitie: in Notities en die regel licht op (review 2 dec)', !!nid && !!d.querySelector('#lijstNotities .zoekrij.oplicht[data-id="' + nid + '"]'));
      w.eval("handelen(metDoel([{ actie: 'weg', soort: 'item', id: '" + nid + "' }], '" + b + "'))"); await slaap(30); }
    d.querySelector('#mapScherm .mapinhoud .zoekrij[data-id="n1111"] .tekstknop').click(); await slaap(40);
    controle('tik: het bewerkscherm over het lijstscherm, niet naar Lijsten (1 dec)', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Begroting' && d.getElementById('scherm-doen').hidden && !d.getElementById('scherm-mappen').hidden);
    w.history.back(); await slaap(150);
    controle('terug: weer het lijstscherm van NU', !d.getElementById('mapScherm').hidden && !!d.getElementById('lijstItems') && d.querySelector('#mapScherm .wdkop h2 .nm').textContent === 'NU', d.getElementById('mapScherm').hidden + ' ' + !!d.getElementById('lijstItems') + d.getElementById('actieScherm').hidden + ' ' + w.eval('deel.tab'));
    w.history.back(); await slaap(150);
    controle('nog eens terug: het mapscherm, NU licht op', !!d.querySelector('#mapScherm .maprij.oplicht[data-id="l1111"]') && !d.getElementById('lijstItems'));
    d.querySelector('#mapScherm .maprij[data-id="l2222"]').click(); await slaap(30);
    controle('lege lijst: "Geen acties of notities"', /Geen acties of notities/.test(d.querySelector('#mapScherm .mapinhoud').textContent));
    w.eval("handelen(metDoel([{ actie: 'weg', soort: 'lijst', id: 'l2222' }], '" + b + "'))"); await slaap(30);
    controle('lijst elders verwijderd: terug naar het mapscherm', !d.getElementById('lijstItems') && !!d.querySelector('#mapScherm .maprij'));
    d.querySelector('#mapScherm .terug').click(); await slaap(30);
    controle('terug uit het mapscherm: Mappen', !d.getElementById('scherm-mappen').hidden && d.getElementById('mapScherm').hidden);
  }
  if (deel('5z9g terugzetten uit Gedaan (Archief pas bij archiveren, 1 dec)')) {
    const od = onedrive('actie;Bellen\nactie;Mailen\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const rij = (n) => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === n);
    for (const n of ['Bellen', 'Mailen']) { rij(n).querySelector('.rondje').click(); await slaap(1700); }
    controle('twee keer afgevinkt: nog niets in Archief (pas bij archiveren, 1 dec)', w.eval('model.archief.size') === 0);
    w.eval("doen.dicht.delete('gedaan'); tekenDoen()"); await slaap(20);
    d.querySelector('#gedaan .actierij[data-id="' + w.eval("acties.find((a) => a.naam === 'Bellen').id") + '"] .rondje').click(); await slaap(30);
    controle('tik in Gedaan: Bellen weer open; Archief leeg', w.eval("acties.find((a) => a.naam === 'Bellen').open") && w.eval('model.archief.size') === 0);
    const v = d.getElementById('doenTekst'); v.value = 'Mailen'; v.dispatchEvent(new w.Event('input')); d.defaultView.eval('actieToevoegen()'); await slaap(30);
    controle('opnieuw intypen: een open Mailen', w.eval("acties.some((a) => a.naam === 'Mailen' && a.open)"));
    w.close();
    /* Een regel in Archief van vóór 1 dec (toen kwam afvinken meteen in Archief): terugzetten haalt hem weg. */
    const t = new Date(Date.now() - 864e5).toISOString().slice(0, 16);
    const od2 = onedrive('actie;Schuur;klaar=' + t + '\narchief;Schuur;tijd=' + t + '\n');
    const w2 = await start(od2); await rust(1500); const d2 = w2.document;
    w2.eval("doen.filter = 'alles'; doen.dicht.delete('gedaan'); tekenDoen()"); await slaap(20);
    d2.querySelector('#gedaan .actierij .rondje').click(); await slaap(30);
    controle('oude Archief-regel (van vóór 1 dec): terugzetten uit Gedaan haalt hem weg', w2.eval("acties.find((a) => a.naam === 'Schuur').open") && w2.eval('model.archief.size') === 0, w2.eval('model.archief.size') + '');
    w2.close();
  }
  if (deel('5z9c bewerkscherm: kop, datumveld, iconen in de velden; compacte modus alleen voor de onderschriften (1 dec)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    await (async () => { const w0 = await start(od, null, idb); await rust(1500); await w0.eval("kvSet('compact', '1')"); w0.close(); })();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    controle('compacte modus: een bewaarde keuze geldt (per apparaat), de schakelaar staat aan', d.body.classList.contains('compact') && d.getElementById('swCompact').getAttribute('aria-checked') === 'true');
    controle('instellingen: Volgende week vanaf staat boven Laptopmodus (1 dec)', !!(d.getElementById('volgendeWeek').compareDocumentPosition(d.getElementById('swLaptop')) & 4));
    d.getElementById('swCompact').click(); await slaap(20);
    controle('compact uit: weg van de body, bewaard', !d.body.classList.contains('compact') && (await w.eval("kvGet('compact')")) === '');
    controle('instellingen (2 dec): geen schakelaar Compacte filters meer; de filters altijd 40 px, icoon en aantal naast elkaar, gekozen in zijn kleur, de rest in zijn tint', !d.getElementById('swFiltersKlein') && d.getElementById('compactLabel').textContent === 'Knoppen zonder bijschrift');
    w.eval("toonScherm('doen')"); await slaap(20);
    { const fk = d.getElementById('doenFilters'), aan = [...fk.querySelectorAll('.filter')].find((b) => b.getAttribute('aria-pressed') === 'true');
      controle('filters: het gekozen in zijn kleur, de rest in zijn tint', !!aan && [...fk.querySelectorAll('.filter')].filter((b) => b !== aan).every((b) => /rgb|#/.test(b.style.background) && b.style.background !== aan.style.background) && [...fk.querySelectorAll('.filter svg')].every((s) => s.getAttribute('width') === '20')); }
    w.eval("actieOpenen(acties[0].id); tekenLijstVeld()"); await slaap(30);
    const iconen = () => [!!d.getElementById('actieNotitie').closest('.metic').querySelector('.vakic svg'), d.getElementById('actieNotitie').placeholder, !!d.getElementById('actieLink').closest('.metic').querySelector('.vakic svg'),
      d.getElementById('actieLijst').querySelector('.lijstplek svg') ? d.getElementById('actieLijst').querySelector('.lijstplek svg').getAttribute('stroke') : 'geen'].join();
    controle('iconen in de velden: notitie (placeholder Notitie) en link met icoon, lijst met icoon (grijs bij Lijst?)', iconen() === 'true,Notitie,true,#5A6472', iconen());
    const kop = d.querySelector('#actieScherm .wdkop'), knoppen = () => [...kop.querySelectorAll('button')].map((b) => b.id || b.getAttribute('aria-label')).join();
    controle('kop: wisselknop, de drie notitieknoppen, lezen, kruisje (2 dec, middag); de soort alleen voor de schermlezer', knoppen() === 'actieOmzetten,Datum bovenaan,Regel bovenaan,Regel onderaan,actieLees,actieDicht'
      && d.getElementById('actieKop').classList.contains('vh') && d.getElementById('actieKop').textContent === 'Actie' && [...kop.querySelectorAll('.notknop')].every((b) => b.classList.contains('icoonknop')), knoppen());
    const om = d.getElementById('actieOmzetten');
    controle('wisselknop bij een actie: het blaadje (waar hij heen gaat; 2 dec, middag zonder vouwlijn), Omzetten naar notitie; onderin geen omzetknop meer', om.getAttribute('aria-label') === 'Omzetten naar notitie' && om.querySelector('path[d="M5 3h10l4 4v14H5z"]') !== null && om.querySelector('path[d="M14.5 2.5v4h4"]') === null
      && !d.querySelector('#balk-actie #actieOmzetten') && [...d.querySelectorAll('#balk-actie .bewerkknoppen > *')].map((b) => b.id).join() === 'actieWeg,actieOpslaan');
    [...d.querySelectorAll('#wanneerSoort button')][0].click(); await slaap(20);
    const bl = d.getElementById('wanneerBlader');
    controle('datumveld (1 dec): direct onder de notitie; kalendericoon (knop Vandaag), de datum, de pijlen; de herhaalknop is de laatste knop van de wanneer-rij (Herh., 1 dec avond)', bl.parentNode.id === 'datumVeld' && bl.parentNode.previousElementSibling.id === 'notitieVeld' && bl.firstElementChild.id === 'wanneerNu' && !!bl.firstElementChild.querySelector('svg')
      && bl.children[1].tagName === 'LABEL' && [...bl.children].slice(2).map((b) => b.getAttribute('aria-label')).join() === 'Eerder,Later' && bl.firstElementChild.getAttribute('aria-label') === 'Vandaag'
      && d.querySelector('#wanneerSoort button:last-child').id === 'herhaalAan' && d.querySelector('#wanneerSoort button:last-child').getAttribute('role') === 'switch' && !d.querySelector('#wanneerSoort button:last-child').disabled && d.querySelector('#wanneerSoort button:last-child').textContent === 'Herh.', [...bl.children].map((x) => x.tagName + '.' + x.className).join());
    const voor = w.eval('bd.datum'); bl.querySelector('[aria-label="Later"]').click(); await slaap(20);
    controle('de pijlen werken', w.eval('bd.datum') === w.eval("verschuif('" + voor + "', 1, 'dag')"));
    [...d.querySelectorAll('#wanneerSoort button')][2].click(); await slaap(20);
    const zelfde = (s) => d.querySelector('#wanneerNu svg').innerHTML === d.querySelector('#wanneerSoort button[aria-label="' + s + '"] svg').innerHTML.replace(/#334E68|#FFFFFF/g, '#5A6472');
    controle('maand: het icoon van Mnd (grijs) is de knop Deze maand; tekst gewoon (1 dec)', d.getElementById('wanneerBlader').firstElementChild.getAttribute('aria-label') === 'Deze maand' && !!d.querySelector('#wanneerBlader span.pas') && zelfde('Maand'), d.getElementById('wanneerNu').innerHTML.slice(0, 160));
    om.click(); await slaap(20);
    controle('omgezet naar notitie: wisselknop toont het rondje met vinkje, Omzetten naar actie; kop Notitie voor de schermlezer', d.getElementById('actieOmzetten').getAttribute('aria-label') === 'Omzetten naar actie' && !!d.querySelector('#actieOmzetten circle') && !!d.querySelector('#actieOmzetten path[d="M8 12.5l3 3 5-6"]')
      && d.getElementById('actieKop').textContent === 'Notitie' && d.getElementById('datumVeld').hidden);
    { const nv = d.getElementById('actieNotitie'); nv.value = 'Punten'; nv.dispatchEvent(new w.Event('input')); }
    d.querySelector('#actieScherm .wdkop .notknop[aria-label="Regel onderaan"]').click(); await slaap(20);
    controle('notitieknop in de kop werkt nog (een regel onderaan, de cursor erin)', /^Punten\n$/.test(d.getElementById('actieNotitie').value) && d.activeElement === d.getElementById('actieNotitie'), JSON.stringify(d.getElementById('actieNotitie').value));
    w.eval('bd.oud = null; actieDicht()'); await slaap(20);
    w.close();
  }
  if (deel('5zA1 twee vensters: de opgeslagen wachtrij is de waarheid (review 30 nov middag, punt 1-3)')) {
    /* 1. Een venster verstuurt later niet zijn oude wachtrij opnieuw (een verwijderd item komt niet terug). */
    { const od = onedrive('actie;Schilder bellen\n');
      const idb = new (require('fake-indexeddb').IDBFactory)();
      let bUit = false;
      const odB = { fetch: async (u, i) => { if (bUit && !/download\.test|oauth|openid/.test(u)) throw new TypeError('Failed to fetch'); return od.fetch(u, i); } };
      const A = await start(od, null, idb); const B = await start(odB, null, idb); await rust(2500);
      const voeg = async (w, n) => { const i = w.document.getElementById('doenTekst'); i.value = n; i.dispatchEvent(new w.Event('input')); w.document.defaultView.eval('actieToevoegen()'); await slaap(300); };
      const namen = () => R(od.bestanden['doen.json'].tekst).split('\n').filter((x) => x.startsWith('actie')).map((x) => x.split(';')[1]).sort().join();
      bUit = true;
      await voeg(B, 'Kaas'); await slaap(2500); await rust(3000);
      bUit = false;
      await voeg(A, 'Appels'); await rust(4000);
      controle('A neemt de wijziging van B mee en verstuurt beide', namen() === 'Appels,Kaas,Schilder bellen', namen());
      const kaas = A.eval("(acties.find((x) => x.naam === 'Kaas') || {}).id");
      A.eval("handelen([{ actie: 'weg', soort: 'item', id: '" + kaas + "' }])"); await rust(4000);
      { B.eval("handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'v1111', velden: { naam: 'Iets in B' } }])"); await slaap(300);
        const op = await A.eval("kvLees('wachtrij')");
        controle('B slaat op met zijn oude geheugen: Kaas komt niet terug in de opgeslagen wachtrij', !op.some((h) => h.actie === 'nieuw' && h.velden && h.velden.naam === 'Kaas') && op.some((h) => h.id === 'v1111'), JSON.stringify(op.map((h) => h.actie + ':' + (h.velden ? h.velden.naam : h.id))));
      }
      B.eval('planSync(0, true)'); await rust(4000);
      controle('B verstuurt zijn oude wachtrij niet opnieuw: Kaas blijft weg', namen() === 'Appels,Iets in B,Schilder bellen' && B.eval('wachtrij.length') === 0, namen());
      /* 2. Wat een ander venster opsloeg, staat meteen in beeld bij de volgende opslag hier (review A2). */
      B.eval('planSync = () => {}'); A.eval('planSync = () => {}');
      A.eval("handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'v2222', velden: { naam: 'Van A' } }])"); await slaap(200);
      B.eval("handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'v3333', velden: { naam: 'Van B' } }])"); await slaap(300);
      controle('B neemt de wijziging van A over en toont hem meteen', B.eval("acties.some((x) => x.naam === 'Van A')") && !!B.document.querySelector('#doenLijst .actierij[data-id="v2222"]'));
      A.close(); B.close(); vensters.length = 0; }
    /* 3. De aanvulling van elders bij verplaatsen gaat niet verloren als een ander venster tijdens de ronde opslaat (A3). */
    { const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.eval("mapLijst().find((c) => c.naam === '" + n + "').id"); };
      const bestand = (od, b) => JSON.parse(od.bestanden['doen_' + b + '.json'].tekst);
      const zetServer = (od, b, f) => { const j = bestand(od, b); f(j); od.zet('doen_' + b + '.json', JSON.stringify(j)); };
      const od = onedrive('actie;Los\n');
      const echt = od.fetch; const net = { uit: false, haak: null };
      od.fetch = async (u, i) => { if (net.uit) throw new TypeError('Failed to fetch'); if (net.haak) net.haak(u, i || {}); return echt(u, i); };
      const idb = new (require('fake-indexeddb').IDBFactory)();
      const w = await start(od, null, idb); await rust(1500); const d = w.document;
      const huis = await plus(w, 'Huis'), werk = await plus(w, 'Werk');
      w.eval("kiesMap('" + werk + "')"); await rust(2000); w.eval("kiesMap('" + huis + "')"); await rust(2000);
      w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'f1111', velden: { naam: 'Offerte', notitie: 'versie 1' } }], '" + huis + "'))"); await rust(2500);
      const B = await start(od, null, idb); await rust(2000);
      net.uit = true; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
      w.eval("actieOpenen('f1111')"); await slaap(50); w.eval("bd.map = '" + werk + "'"); d.getElementById('actieOpslaan').click(); await slaap(200);
      zetServer(od, huis, (j) => { j.items.f1111.notitie = 'versie 1, aangevuld op de telefoon'; });
      const huisId = od.bestanden['doen_' + huis + '.json'].id;
      let gedaan = false;
      net.haak = (u, i) => { if (!gedaan && i.method === 'PUT' && u.indexOf(huisId) !== -1) { gedaan = true; B.eval("handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'z1111', velden: { naam: 'Iets in B' } }])"); } };
      net.uit = false; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
      w.eval('planSync(0, true)'); await rust(4000); await rust(4000); await rust(4000);
      const f = bestand(od, werk).items.f1111;
      controle('verplaatst terwijl een ander venster opslaat: de aanvulling van elders gaat mee naar Werk', gedaan && !!f && /telefoon/.test(f.notitie) && !bestand(od, huis).items.f1111, JSON.stringify(f));
      controle('… en de wijziging van het andere venster komt ook aan', !!JSON.parse(od.bestanden['doen.json'].tekst).items.z1111);
      w.close(); B.close(); vensters.length = 0; }
    /* 4. Ongedaan maken van map verwijderen geldt ook in het andere venster. */
    { const od = onedrive('actie;Los\n');
      const idb = new (require('fake-indexeddb').IDBFactory)();
      const A = await start(od, null, idb); await rust(1500); const d = A.document;
      d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new A.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
      const huis = A.eval("mapLijst().find((c) => c.naam === 'Huis').id");
      const B = await start(od, null, idb); await rust(2000);
      await A.eval("mapVerwijderen('" + huis + "')"); await rust(1500); await slaap(200);
      const ja = [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen'); if (ja) ja.click(); await slaap(200);
      B.eval("handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'y1111', velden: { naam: 'B leert de wachtrij' } }])"); await slaap(300);
      const knop = [...d.querySelectorAll('#meldingen .melding .knop')].find((b) => b.textContent === 'Ongedaan maken');
      if (knop) knop.click(); await slaap(200);
      await slaap(7000); B.eval('planSync(0, true)'); await rust(4000); A.eval('planSync(0, true)'); await rust(4000);
      controle('Ongedaan maken in A: B verwijdert de map later niet alsnog', !!knop && !!od.bestanden['doen_' + huis + '.json'] && !!JSON.parse(od.bestanden['doen.json'].tekst).mappen[huis] && !B.eval("wachtrij.some((h) => h.actie === 'bestandWeg')"));
      A.close(); B.close(); vensters.length = 0; }
  }
  if (deel('5zA4 terugzetten met mijn wijzigingen terwijl een verplaatsing wacht (review 30 nov middag, punt 4)')) {
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.eval("mapLijst().find((c) => c.naam === '" + n + "').id"); };
    const od = onedrive('actie;Los\n');
    const echt = od.fetch; const P = { uit: false };
    const odP = { fetch: async (u, i) => { if (P.uit) throw new TypeError('Failed to fetch'); return echt(u, i); } };
    const L = await start(od, null, new (require('fake-indexeddb').IDBFactory)()); await rust(2000);
    const huis = await plus(L, 'Huis'), werk = await plus(L, 'Werk');
    L.eval("kiesMap('" + huis + "')"); await rust(2000);
    L.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'x1111', velden: { naam: 'Kraan', notitie: 'n1' } }, { actie: 'nieuw', soort: 'item', id: 'y2222', velden: { naam: 'Gras' } }], '" + huis + "'))"); await rust(2500);
    const T = await start(odP, null, new (require('fake-indexeddb').IDBFactory)()); await rust(2000);
    T.eval("kiesMap('" + werk + "')"); await rust(2000); T.eval("kiesMap('" + huis + "')"); await rust(2000);
    P.uit = true; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => false });
    T.eval("actieOpenen('x1111')"); await slaap(50); T.eval("bd.map = '" + werk + "'"); T.document.getElementById('actieOpslaan').click(); await slaap(300);
    await slaap(61000); /* een andere minuut */
    L.eval("mapVerwijderen('" + huis + "')"); await rust(3000); await slaap(200);
    [...L.document.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(7600); await rust(4000); await rust(4000);
    P.uit = false; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => true }); T.eval('planSync(0,true)'); await rust(4000); await rust(4000);
    const knop = [...T.document.querySelectorAll('#meldingen button')].find((b) => /Terugzetten met/.test(b.textContent));
    if (knop) { knop.click(); await rust(4000); await rust(4000); T.eval('planSync(0,true)'); await rust(4000); L.eval('planSync(0,true)'); await rust(4000); }
    const overal = Object.keys(od.bestanden).filter((n) => !/backup|voor_/.test(n)).filter((n) => Object.values(JSON.parse(od.bestanden[n].tekst).items || {}).some((x) => x.naam === 'Kraan'));
    controle('na Terugzetten met mijn wijzigingen staat Kraan nog ergens (precies één keer); Gras terug in Huis', !!knop && overal.length === 1 && Object.values(JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).items).some((x) => x.naam === 'Gras'), overal.join());
  }
  if (deel('5zA5 map terugzetten met een bezette naam: als "Huis 2" (review 30 nov middag, punt 5)')) {
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.eval("mapLijst().find((c) => c.naam === '" + n + "').id"); };
    const od = onedrive('actie;Los\n');
    const echt = od.fetch; const P = { uit: false };
    const odP = { fetch: async (u, i) => { if (P.uit) throw new TypeError('Failed to fetch'); return echt(u, i); } };
    const L = await start(od, null, new (require('fake-indexeddb').IDBFactory)()); await rust(2000);
    const huis = await plus(L, 'Huis');
    L.eval("kiesMap('" + huis + "')"); await rust(2000);
    L.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'x1111', velden: { naam: 'Kraan' } }], '" + huis + "'))"); await rust(2500);
    const T = await start(odP, null, new (require('fake-indexeddb').IDBFactory)()); await rust(2000);
    T.eval("kiesMap('" + huis + "')"); await rust(2000);
    P.uit = true; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => false });
    T.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'x1111', veld: 'notitie', oud: '', nieuw: 'lekt' }], '" + huis + "'))"); await slaap(300);
    L.eval("mapVerwijderen('" + huis + "')"); await rust(3000); await slaap(200);
    [...L.document.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(7600); await rust(4000); await rust(4000);
    const nieuwHuis = await plus(L, 'Huis');
    P.uit = false; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => true }); T.eval('planSync(0,true)'); await rust(4000); await rust(4000);
    const knop = [...T.document.querySelectorAll('#meldingen button')].find((b) => /Terugzetten met/.test(b.textContent));
    if (knop) { knop.click(); await rust(4000); await rust(4000); }
    const c = JSON.parse(od.bestanden['doen.json'].tekst);
    const mappen = Object.entries(c.mappen).map(([id, m]) => id + '=' + m.naam).sort().join();
    controle('teruggezet als Huis 2 (eigen id, met zijn bestand), het nieuwe Huis blijft; met een melding', !!knop && c.mappen[huis] && c.mappen[huis].naam === 'Huis 2' && c.mappen[nieuwHuis].naam === 'Huis' && !!od.bestanden['doen_' + huis + '.json']
      && /teruggezet als\s*Huis 2/.test(T.document.getElementById('meldingen').textContent), mappen);
    controle('… met de wijziging van dit apparaat erin', JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).items.x1111.notitie === 'lekt');
  }
  if (deel('5zA6 map verwijderen met een onleesbare regel: niet eindeloos (review 30 nov middag, punt 6)')) {
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.eval("mapLijst().find((c) => c.naam === '" + n + "').id"); };
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const huis = await plus(w, 'Huis');
    w.eval("kiesMap('" + huis + "')"); await rust(2000);
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'g1111', velden: { naam: 'Gras' } }], '" + huis + "'))"); await rust(2500);
    /* 1. Op dit apparaat al zichtbaar onleesbaar: niet verwijderen, meteen zeggen. */
    { const j = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst); j.items.k9999 = { naam: 123 }; od.zet('doen_' + huis + '.json', JSON.stringify(j)); }
    await w.eval("mapVerwijderen('" + huis + "')"); await rust(3000); await slaap(200);
    controle('onleesbare regel in de kopie: niet verwijderen, melding met Backups, geen vraag', !d.getElementById('keuze') && /niet kan lezen/.test(d.getElementById('meldingen').textContent) && !w.eval("wachtrij.some((h) => h.actie === 'bestandWeg')") && w.eval("model.mappen.has('" + huis + "')"));
    [...d.querySelectorAll('#meldingen .melding')].forEach((m) => { const k = [...m.querySelectorAll('.knop')].find((b) => b.textContent === 'Sluiten'); if (k) k.click(); });
    /* 2. Pas bij het weggooien onleesbaar (elders net een kapotte regel): één keer, dan klaar. */
    { const j = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst); delete j.items.k9999; od.zet('doen_' + huis + '.json', JSON.stringify(j)); }
    w.eval('planSync(0, true)'); await rust(3000);
    await w.eval("mapVerwijderen('" + huis + "')"); await rust(3000); await slaap(200);
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(300);
    { const j = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst); j.items.k9999 = { naam: 123 }; od.zet('doen_' + huis + '.json', JSON.stringify(j)); }
    await slaap(7600); await rust(4000); await rust(4000);
    const n0 = od.verzoeken.length;
    w.eval('planSync(0, true)'); await rust(4000); w.eval('planSync(0, true)'); await rust(4000);
    const naar = od.verzoeken.slice(n0).filter((x) => /download/.test(x)).length;
    controle('bij het weggooien onleesbaar: niet weggegooid, één melding, niets meer in de wachtrij, geen downloads meer elke ronde', !!od.bestanden['doen_' + huis + '.json'] && /niet kan lezen/.test(d.getElementById('meldingen').textContent)
      && w.eval('wachtrij.length') === 0 && naar === 0 && JSON.parse(od.bestanden['doen.json'].tekst).items.g1111, w.eval('wachtrij.length') + ' ' + naar);
  }
  if (deel('5zA7 een map die lang niet gewijzigd is: geen klokmelding, geen extra schrijfactie (review 30 nov middag, punt 7)')) {
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.eval("mapLijst().find((c) => c.naam === '" + n + "').id"); };
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500);
    const oud = await plus(w, 'Oud');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'o1111', velden: { naam: 'Oude zaak' } }], '" + oud + "'))"); await rust(2500);
    w.close(); vensters.length = 0;
    od.bestanden['doen_' + oud + '.json'].gewijzigd = new Date(Date.now() - 40 * 864e5).toISOString();
    const w2 = await start(od); await rust(2000); const d2 = w2.document;
    const puts0 = od.verzoeken.filter((x) => /^PUT/.test(x) && x.indexOf(od.bestanden['doen_' + oud + '.json'].id) !== -1).length;
    w2.eval("kiesMap('" + oud + "')"); await rust(3000);
    const v = d2.getElementById('doenTekst'); v.value = '/oude'; v.dispatchEvent(new w2.Event('input')); await rust(3000);
    const puts = od.verzoeken.filter((x) => /^PUT/.test(x) && x.indexOf(od.bestanden['doen_' + oud + '.json'].id) !== -1).length - puts0;
    controle('oude map lezen (kiezen en /): geen klokmelding en geen schrijfactie in dat bestand', !d2.getElementById('m-klok') && puts === 0, (d2.getElementById('m-klok') ? 'melding ' : '') + puts);
  }
  if (deel('5zA8 herhalende op twee apparaten afgevinkt: één keer in Gedaan en Archief (review 30 nov middag, punt 8)')) {
    const v = w0dag();
    function w0dag() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
    const od = onedrive('actie;Filter vervangen;datum=' + v + ';herhaal=maand\nactie;Bel\n');
    const echt = od.fetch; const P = { uit: false };
    const odP = { fetch: async (u, i) => { if (P.uit) throw new TypeError('Failed to fetch'); return echt(u, i); } };
    const L = await start(od, null, new (require('fake-indexeddb').IDBFactory)()); const T = await start(odP, null, new (require('fake-indexeddb').IDBFactory)()); await rust(3000);
    P.uit = true; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => false });
    const tik = async (w, naam) => { const id = w.eval("acties.find((a) => a.naam === '" + naam + "' && a.open).id"); w.document.querySelector('.actierij[data-id="' + id + '"] .rondje').click(); await slaap(2000); };
    await tik(T, 'Filter vervangen');
    await tik(L, 'Filter vervangen'); await rust(3000);
    P.uit = false; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => true }); T.eval('planSync(0,true)'); await rust(4000);
    L.eval('planSync(0,true)'); await rust(3000);
    const tekst = R(od.bestanden['doen.json'].tekst);
    const kopie = tekst.split('\n').filter((x) => /^actie;Filter vervangen;.*van=/.test(x)).length, gedaan = tekst.split('\n').filter((x) => /^archief;Filter vervangen/.test(x)).length;
    controle('één kopie in Gedaan, nog niets in Archief (1 dec); de datum één keer door', kopie === 1 && gedaan === 0 && L.eval("acties.filter((a) => !a.open).length") === 1, kopie + ' ' + gedaan);
    controle('in het logboek van het tweede apparaat: al afgevinkt', /al afgevinkt op een ander apparaat/.test(JSON.stringify(await T.eval("kvGet('logboek')"))));
  }
  if (deel('5zA9 wachten op een ronde die ná het verzoek begint (review 30 nov middag, punt 9)')) {
    const od = onedrive('actie;Los\n');
    const echt = od.fetch; let traag = false;
    const lezen = []; // wanneer doen.json gelezen werd (bij het begin van het verzoek)
    od.fetch = async (u, i) => { if (/approot:\/doen\.json|items\/id-doen\.json/.test(u) && !(i && i.method)) { lezen.push(Date.now()); if (traag) await new Promise((r) => setTimeout(r, 1500)); } return echt(u, i); };
    const w = await start(od); await rust(2000);
    traag = true;
    w.eval('planSync(0, true)'); await slaap(400);
    const bezig = w.eval('sync.bezig');
    const t0 = Date.now();
    const klaar = await w.eval('wachtOpRonde(15000)');
    traag = false;
    const erna = lezen.filter((t) => t > t0);
    controle('liep er al een ronde: wachten tot een nieuwe ronde (die doen.json opnieuw leest) klaar is', bezig && klaar && erna.length >= 1, (bezig ? 'bezig ' : '') + erna.length);
  }
  if (deel('5zAA klokverschil: een terugverplaatsing blijft staan (review 30 nov middag, punt 10)')) {
    for (const eerstAnders of [false, true]) {
      const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.eval("mapLijst().find((c) => c.naam === '" + n + "').id"); };
      const od = onedrive('actie;Los\n');
      const L = await start(od, null, new (require('fake-indexeddb').IDBFactory)()); await rust(2000);
      const huis = await plus(L, 'Huis'), werk = await plus(L, 'Werk');
      L.eval("kiesMap('" + werk + "')"); await rust(2000); L.eval("kiesMap('" + huis + "')"); await rust(2000);
      L.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'x1111', velden: { naam: 'Kraan' } }], '" + huis + "'))"); await rust(2500);
      /* T: de klok loopt 5 minuten voor. */
      const T = await start({ fetch: (...a) => od.fetch(...a), klokVoor: 5 * 60000 }, null, new (require('fake-indexeddb').IDBFactory)());
      await rust(2000);
      T.eval("kiesMap('" + werk + "')"); await rust(2000); T.eval("kiesMap('" + huis + "')"); await rust(2500);
      /* Eerst iets anders (dan meet T zijn klokverschil); de verplaatsing daarna krijgt meteen de goede tijd. Of de
         verplaatsing is het eerste: dan meet de ronde eerst en corrigeert de tijd. */
      if (eerstAnders) {
        T.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'x1111', veld: 'notitie', oud: '', nieuw: 'lekt' }], '" + huis + "'))"); await rust(4000);
        controle('T heeft zijn klokverschil gemeten (ongeveer 5 minuten)', Math.abs(T.eval('scheefNu()') - 300000) < 20000, String(T.eval('scheefNu()')));
      }
      T.eval("actieOpenen('x1111')"); await slaap(50); T.eval("bd.map = '" + werk + "'"); T.document.getElementById('actieOpslaan').click(); await slaap(200); await rust(4000); await rust(4000);
      const waar = () => [huis, werk].filter((b) => JSON.parse(od.bestanden['doen_' + b + '.json'].tekst).items.x1111).map((b) => (b === huis ? 'Huis' : 'Werk')).join();
      const naHeen = waar();
      L.eval('planSync(0, true)'); await rust(3000); L.eval("kiesMap('" + werk + "')"); await rust(3000);
      L.eval("actieOpenen('x1111')"); await slaap(50); L.eval("bd.map = '" + huis + "'"); L.document.getElementById('actieOpslaan').click(); await slaap(200); await rust(4000); await rust(4000);
      T.eval('planSync(0, true)'); await rust(4000); L.eval('planSync(0, true)'); await rust(4000);
      controle('T (klok 5 min voor) verplaatst naar Werk' + (eerstAnders ? '' : ' (als eerste wijziging)') + ', L zet hem daarna terug: Kraan staat in Huis, één keer', naHeen === 'Werk' && waar() === 'Huis', naHeen + ' -> ' + waar());

      L.close(); T.close(); vensters.length = 0;
    }
  }
  if (deel('5zAJ Archief: dagen inklappen; één Gedaan-item naar Archief (1 dec, avond)')) {
    const od = onedrive('actie;Bellen\nactie;Schuur\narchief;Oud;tijd=2026-11-01T10:00\narchief;Ouder;tijd=2026-10-01T10:00\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await slaap(30);
    w.eval("doen.filter = 'alles'; tekenDoen()");
    for (const nm of ['Bellen', 'Schuur']) w.eval("actieAfvinken(acties.find((a) => a.naam === '" + nm + "' && a.open))");
    await slaap(1700); await rust(2000);
    w.eval("doen.dicht.delete('gedaan'); tekenDoen()"); await slaap(20);
    const bellen = () => d.querySelector('#gedaan .actierij[data-id="' + w.eval("acties.find((a) => a.naam === 'Bellen').id") + '"]');
    w.veegActies(bellen()).links(); await slaap(30);
    const kn = d.getElementById('eenNaarArchief');
    controle('leesvenster van een Gedaan-item: een archiefknop voor het kruisje, geen punaise en ster', !!kn && kn.nextElementSibling.classList.contains('kruis') && kn.getAttribute('aria-label') === 'Naar Archief' && !d.querySelector('#keuze .merk-vast'));
    kn.click(); await slaap(30); await rust(2600);
    const t = R(od.bestanden['doen.json'].tekst);
    controle('alleen Bellen naar Archief, Schuur blijft gedaan; melding met Ongedaan maken', /^archief;Bellen;/m.test(t) && !/^archief;Schuur/m.test(t) && /^actie;Schuur;/m.test(t) && !d.getElementById('keuze') && /1 actie naar Archief/.test(d.getElementById('meldingen').textContent), t);
    w.veegActies(d.querySelector('#gedaan .actierij')).links(); await slaap(30);
    w.eval('sluitKeuze()'); w.eval("const a = acties.find((x) => x.naam === 'Schuur'); actieHeropenen(a, true)"); await slaap(30); await rust(2000);
    w.veegActies(d.querySelector('#doenLijst .actierij')).links(); await slaap(30);
    controle('een open item: geen archiefknop', !d.getElementById('eenNaarArchief'));
    w.eval('sluitKeuze()'); w.eval("logOpenen('archief')"); await slaap(50);
    const hs = d.getElementById('archiefScherm'), dagen = () => [...hs.querySelectorAll('.loggroep')].map((g) => g.dataset.dag + ':' + g.querySelectorAll('.logrij').length).join();
    const voor = dagen();
    controle('Archief: elke dag een inklapbare kop met pijltje, open', [...hs.querySelectorAll('.loggroep .kopbalk')].every((k) => k.getAttribute('aria-expanded') === 'true' && !!k.querySelector('svg')) && hs.querySelectorAll('.loggroep').length === 3 && !/:0/.test(voor), voor);
    hs.querySelectorAll('.loggroep .kopbalk')[1].click(); await slaap(30);
    controle('tik op een dagkop: die dag dicht (aantal blijft), de rest open', /2026-11-01:0/.test(dagen()) && hs.querySelectorAll('.loggroep')[1].querySelector('.tal').textContent === '1' && !/2026-10-01:0/.test(dagen()), dagen());
    d.getElementById('logZoek').value = 'o'; d.getElementById('logZoek').dispatchEvent(new w.Event('input')); await slaap(30);
    controle('tijdens zoeken alles open', !/:0/.test(dagen()), dagen());
    d.getElementById('logZoek').value = ''; d.getElementById('logZoek').dispatchEvent(new w.Event('input')); await slaap(30);
    w.eval('logSluiten()'); w.eval("logOpenen('archief')"); await slaap(50);
    controle('opnieuw openen: alles weer open', !/:0/.test(dagen()), dagen());
    w.close();
  }

  if (deel('5zAB Gedaan volgt het filter, Archief telt alles; archiveren alleen wat zichtbaar is (1 dec)')) {
    const n = new Date(), vd = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
    const od = onedrive('actie;Bellen;datum=' + vd + '\nactie;Schuur\nactie;Afval;datum=' + vd + ';herhaal=week\narchief;Oud;tijd=2026-11-01T10:00\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await slaap(30);
    w.eval("doen.filter = 'alles'; tekenDoen()");
    for (const nm of ['Bellen', 'Schuur', 'Afval']) w.eval("actieAfvinken(acties.find((a) => a.naam === '" + nm + "' && a.open))");
    await slaap(1700); await rust(2000);
    const afTal = () => (d.querySelector('#gedaan .tal') || {}).textContent;
    const gdKop = () => [...d.querySelectorAll('#doenLijst .naaraankopen')].find((k) => /Archief/.test(k.textContent));
    const gdTal = () => gdKop() && gdKop().querySelector('.waarde').textContent;
    controle('Alles: Gedaan 3, Archief 1 (de oude regel)', afTal() === '3' && gdTal() === '1', afTal() + ' ' + gdTal());
    w.eval("doen.filter = 'herhaal'; tekenDoen()"); await slaap(20);
    controle('Herhalend: Gedaan toont de gedane kopie van de herhalende (1); Archief telt alles (1, 2 dec)', afTal() === '1' && gdTal() === '1', afTal() + ' ' + gdTal());
    d.getElementById('gedaanNaarArchief').click(); await slaap(30); await rust(2600);
    const t = R(od.bestanden['doen.json'].tekst);
    controle('archiveren in Herhalend: alleen de kopie van Afval naar Archief; Bellen en Schuur blijven gedaan', (t.match(/^archief;Afval;/gm) || []).length === 1 && !/^archief;(Bellen|Schuur)/m.test(t) && /^actie;Bellen;/m.test(t) && /^actie;Schuur;/m.test(t), t);
    controle('Herhalend: Archief telt nu 2', gdTal() === '2', gdTal());
    gdKop().querySelector('button').click(); await slaap(50);
    const hs = d.getElementById('archiefScherm');
    controle('Archief opent op Alles, los van het filter van Lijsten (2 dec): beide regels', hs.querySelectorAll('.logrij').length === 2 && !!hs.querySelector('.wdkop .logfilter.aan') && hs.querySelector('.wdkop .logfilter.aan').dataset.filter === 'alles', hs.innerHTML.slice(0, 300));
    const fl = () => [...hs.querySelectorAll('.wdkop .logtijd .logfilter')], hk = () => hs.querySelector('.wdkop .logherhaal');
    { const h = hs.querySelector('.loggroep .kopnaam').textContent, v = w.eval("(() => { const t = dagTekst(datumTekst(new Date()), periodeTekst(datumTekst(new Date()), datumTekst(new Date()))).lang; return t[0].toUpperCase() + t.slice(1); })()");
      controle('groepkop in Archief zoals in Lijsten ("Vandaag 1 dec"), zonder weekdag en ·', !/·/.test(h) && (h === v || /^(Gisteren|Morgen) \d+ [a-z]+$|^[A-Z][a-z] \d+ [a-z]+( '\d\d)?$/.test(h)), h); }
    controle('vier tijdfilters en de Herhaal-knop rechts in de kop (2 dec), Alles gekozen, Herhaal uit', fl().map((b) => b.dataset.filter + (b.getAttribute('aria-checked') === 'true' ? '*' : '')).join() === 'alles*,w,m,k'
      && hs.querySelector('.logtijd').getAttribute('role') === 'radiogroup' && !!hk() && hk().getAttribute('aria-pressed') === 'false' && hs.querySelectorAll('.wdkop .logfilter').length === 5);
    hk().click(); await slaap(30);
    controle('Herhaal aan: alleen Afval; Lijsten houdt zijn filter', hs.querySelectorAll('.logrij').length === 1 && hk().getAttribute('aria-pressed') === 'true' && w.eval('doen.filter') === 'herhaal' && d.activeElement === hk());
    hs.querySelector('.terug').click(); await slaap(30);
    gdKop().querySelector('button').click(); await slaap(50);
    controle('opnieuw openen: weer Alles, Herhaal uit', d.querySelector('#archiefScherm .wdkop .logfilter.aan').dataset.filter === 'alles' && d.querySelector('#archiefScherm .logherhaal').getAttribute('aria-pressed') === 'false' && d.getElementById('archiefScherm').querySelectorAll('.logrij').length === 2);
    d.querySelector('#archiefScherm .terug').click(); await slaap(30);
    w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    w.eval("doen.filter = 'ooit'; tekenDoen()"); await slaap(20);
    controle('Ooit: Archief telt alles (2)', gdTal() === '2', gdTal());
    w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    controle('Alles: Gedaan 2, Archief 2', afTal() === '2' && gdTal() === '2', afTal() + ' ' + gdTal());
    gdKop().querySelector('button').click(); await slaap(50);
    controle('Archief-scherm bij Alles: beide regels, Alles gekozen', hs.querySelectorAll('.logrij').length === 2 && hs.querySelector('.wdkop .logfilter.aan').dataset.filter === 'alles');
    hs.querySelector('.terug').click(); await slaap(30);
    w.close();
  }
  if (deel('5zAM Archief: filters op wanneer gearchiveerd, en Herhaal (2 dec)')) {
    const dg = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    const od = onedrive('archief;Vandaag;tijd=' + dg(0) + 'T09:00;volledig=1\narchief;Week;tijd=' + dg(7) + 'T09:00;volledig=1;herhaal=week\narchief;Acht;tijd=' + dg(8) + 'T09:00;volledig=1\narchief;Veertig;tijd=' + dg(40) + 'T09:00;volledig=1;herhaal=maand\narchief;Oud;tijd=' + dg(120) + 'T09:00\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await slaap(30);
    w.eval("doen.filter = 'nu'; tekenDoen()"); await slaap(20);
    const kop = [...d.querySelectorAll('#doenLijst .naaraankopen')].find((k) => /Archief/.test(k.textContent));
    controle('Archief in Lijsten telt alles, ook bij Nu', !!kop && kop.querySelector('.waarde').textContent === '5', kop && kop.textContent);
    kop.querySelector('button').click(); await slaap(50);
    const hs = d.getElementById('archiefScherm'), nm = () => [...hs.querySelectorAll('.logrij .nm')].map((x) => x.textContent).join(',');
    const kies = async (f) => { hs.querySelector('.logtijd .logfilter[data-filter="' + f + '"]').click(); await slaap(30); };
    controle('Alles: vijf regels', nm() === 'Vandaag,Week,Acht,Veertig,Oud', nm());
    await kies('w');
    controle('Afgelopen week: t/m dezelfde dag vorige week', nm() === 'Vandaag,Week' && d.activeElement === hs.querySelector('.logtijd .aan'), nm());
    await kies('m');
    controle('Afgelopen maand: zonder 40 dagen terug', nm() === 'Vandaag,Week,Acht', nm());
    await kies('k');
    controle('Afgelopen 3 maanden: zonder 120 dagen terug', nm() === 'Vandaag,Week,Acht,Veertig', nm());
    hs.querySelector('.logherhaal').click(); await slaap(30);
    controle('3 maanden + Herhaal: alleen de herhalende', nm() === 'Week,Veertig', nm());
    await kies('w');
    controle('week + Herhaal', nm() === 'Week' && hs.querySelector('.logherhaal').getAttribute('aria-pressed') === 'true', nm());
    controle('een tijdfilter verandert Lijsten niet', w.eval('doen.filter') === 'nu');
    hs.querySelector('.terug').click(); await slaap(30);
    kop.isConnected ? kop.querySelector('button').click() : [...d.querySelectorAll('#doenLijst .naaraankopen')].find((k) => /Archief/.test(k.textContent)).querySelector('button').click(); await slaap(50);
    controle('opnieuw openen: Alles, Herhaal uit', hs.querySelector('.logtijd .aan').dataset.filter === 'alles' && hs.querySelector('.logherhaal').getAttribute('aria-pressed') === 'false' && nm().split(',').length === 5, nm());
    await kies('w'); hs.querySelector('.logherhaal').click(); await slaap(30);
    d.getElementById('logZoek').value = 'vee'; w.eval('tekenLog()'); await slaap(20);
    controle('zoeken binnen het filter: niets gevonden', /Niets gevonden/.test(hs.querySelector('.loglijst').textContent));
    await kies('alles');
    controle('zoeken + Alles + Herhaal: Veertig', nm() === 'Veertig', nm());
    const g = (s) => w.eval("archiefGrens('" + s.split('|')[0] + "', new Date(" + s.split('|')[1] + "))");
    controle('grens: 31 mrt een maand terug = 29 feb (schrikkeljaar), 31 mei 3 maanden = 28 feb, 3 jan week = 27 dec',
      g('m|2028, 2, 31') === '2028-02-29' && g('k|2027, 4, 31') === '2027-02-28' && g('w|2027, 0, 3') === '2026-12-27' && g('m|2027, 0, 15') === '2026-12-15' && g('alles|2027, 0, 15') === '', [g('m|2028, 2, 31'), g('k|2027, 4, 31'), g('w|2027, 0, 3')].join());
    w.close();
  }
  if (deel('5zAN Archief bijhouden: Uit in de lijst, geen schakelaar (2 dec)')) {
    const od = onedrive('archief;Een;tijd=2026-11-01T10:00\narchief;Twee;tijd=2026-11-02T10:00\narchief;Drie;tijd=2026-11-03T10:00\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-instellingen').click(); await slaap(30);
    const veld = () => d.querySelector('#archiefBewaren span').textContent;
    const open = async () => { d.getElementById('archiefBewaren').click(); await slaap(20); return [...d.querySelectorAll('#keuze .optie')]; };
    const lijst = (o) => o.map((b) => b.textContent + (b.getAttribute('aria-current') === 'true' ? '*' : '') + (b.disabled ? '-' : '')).join();
    let o = await open();
    controle('venster: Uit en de aantallen in één lijst, geen schakelaar', lijst(o) === 'Uit,50 regels,100 regels,250 regels,500 regels*' && !d.querySelector('#keuze .schakel') && veld() === '500', lijst(o) + ' ' + veld());
    o[1].click(); await slaap(50);
    controle('50 kiezen (meer dan er zijn): meteen, zonder vraag', !d.getElementById('keuze') && veld() === '50' && w.eval('archiefBewaren(model)') === 50, veld());
    o = await open(); o[0].click(); await slaap(30);
    const k = d.getElementById('keuze');
    controle('Uit kiezen met regels: eerst de vraag', !!k && /Alle 3 regels uit Archief verwijderen\?/.test(k.textContent), k && k.textContent);
    [...k.querySelectorAll('.knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(50); await rust(2600);
    controle('Uit: veld "Uit", Archief leeg', veld() === 'Uit' && w.eval('archiefBewaren(model)') === 0 && w.eval('hm().archief.size') === 0, veld());
    o = await open();
    controle('bij Uit: Uit gekozen, de aantallen gewoon te kiezen', lijst(o) === 'Uit*,50 regels,100 regels,250 regels,500 regels', lijst(o));
    o[4].click(); await slaap(50);
    controle('weer aan: 500', veld() === '500' && w.eval('archiefBewaren(model)') === 500, veld());
    w.close();
  }
  if (deel('5zAO eens per apparaat alle mappen langs (2 dec)')) {
    const od = onedrive(null), F = /const FORMAAT = '([^']+)'/.exec(html)[1];
    od.zet('doen.json', JSON.stringify({ versie: F, instellingen: {}, mappen: { c1111: { naam: 'Huis' }, c2222: { naam: 'Werk' }, c3333: { naam: 'Weg' } }, items: {} }));
    od.zet('doen_c1111.json', JSON.stringify({ versie: F, instellingen: {}, map: { id: 'c1111', naam: 'Huis' }, lijsten: [], items: { a1111: { naam: 'Kraan' } }, archief: {} }));
    od.zet('doen_c2222.json', JSON.stringify({ versie: F, instellingen: {}, map: { id: 'c2222', naam: 'Werk' }, lijsten: [], items: { b1111: { naam: 'Mail' } }, archief: {} }));
    /* review 2 dec: een notitie met een oud klaar-moment (samenloop) wordt bij het langslopen open en weggeschreven. */
    od.zet('doen_c1111.json', JSON.stringify({ versie: F, instellingen: {}, map: { id: 'c1111', naam: 'Huis' }, lijsten: [], items: { a1111: { naam: 'Kraan' }, n1111: { naam: 'Maten', soort: 'notitie', klaar: '2025-05-01T10:00' } }, archief: {} }));
    const eWerk = od.bestanden['doen_c2222.json'].eTag;
    const w = await start(od); await rust(3000);
    controle('de eerste keer: ook de niet gekozen mappen opgehaald', od.verzoeken.some((x) => /doen_c1111/.test(x)) && od.verzoeken.some((x) => /doen_c2222/.test(x)) && !!w.eval("kopieVan('c2222')"));
    controle('een map in het huidige formaat: niet opnieuw geschreven', od.bestanden['doen_c2222.json'].eTag === eWerk);
    controle('onthouden per apparaat', (await w.eval("kvGet('formaatNagekeken')")) === w.eval('NAGEKEKEN'));
    controle('een map zonder bestand: bij het langslopen niet aangemaakt', !od.bestanden['doen_c3333.json']);
    controle('notitie met een oud klaar-moment: in OneDrive weer open (bestand herschreven)', !JSON.parse(od.bestanden['doen_c1111.json'].tekst).items.n1111.klaar && !!JSON.parse(od.bestanden['doen_c1111.json'].tekst).items.n1111, od.bestanden['doen_c1111.json'].tekst.slice(0, 300));
    od.verzoeken.length = 0; w.eval('planSync(0, true)'); await rust(2000);
    controle('daarna niet meer alle mappen langs', !od.verzoeken.some((x) => /doen_c(1111|2222)/.test(x)), od.verzoeken.join(' | '));
    /* Een apparaat dat vóór de notitieschoonmaak al langsliep (stempel = FORMAAT): nog één keer langs. */
    od.zet('doen_c1111.json', JSON.stringify({ versie: F, instellingen: {}, map: { id: 'c1111', naam: 'Huis' }, lijsten: [], items: { a1111: { naam: 'Kraan' }, n1111: { naam: 'Maten', soort: 'notitie', klaar: '2025-05-01T10:00' } }, archief: {} }));
    await w.eval("kvSet('formaatNagekeken', FORMAAT)"); w.eval('sync.omzetten = null'); w.eval('planSync(0, true)'); await rust(2500);
    controle('al eerder langsgelopen (stempel van vóór 2 dec avond): nog één keer, de notitie weer open', !JSON.parse(od.bestanden['doen_c1111.json'].tekst).items.n1111.klaar && (await w.eval("kvGet('formaatNagekeken')")) === w.eval('NAGEKEKEN'));
    w.close();
  }
  if (deel('5zAQ Enter in een zoekbalk: het bovenste resultaat in het bewerkscherm (2 dec)')) {
    const od = onedrive('actie;Bellen tandarts\nactie;Bellen schilder\nactie;Post\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await slaap(30);
    const vak = d.getElementById('doenTekst'), enter = (v) => v.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    vak.focus(); vak.value = 'bellen'; vak.dispatchEvent(new w.Event('input')); await slaap(20);
    const boven = d.querySelector('#doenLijst .actierij .nm').textContent;
    enter(vak); await slaap(40);
    controle('Lijsten, Enter: het bovenste resultaat in het bewerkscherm, niets toegevoegd', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === boven && w.eval('acties.length') === 3 && w.eval('wachtrij.length') === 0, boven + ' ' + d.getElementById('actieNaam').value);
    w.eval('actieDicht()'); await slaap(20);
    vak.value = 'xyz'; vak.dispatchEvent(new w.Event('input')); await slaap(20); enter(vak); await slaap(40);
    controle('niets gevonden: Enter doet niets (geen nieuwe actie)', d.getElementById('actieScherm').hidden && w.eval('acties.length') === 3 && w.eval('wachtrij.length') === 0);
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); enter(vak); await slaap(40);
    controle('leeg: Enter doet niets', d.getElementById('actieScherm').hidden);
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'h1111', velden: { naam: 'Kraan' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-doen').click(); await slaap(30);
    vak.focus(); vak.value = '/bellen'; vak.dispatchEvent(new w.Event('input')); await rust(1500); await slaap(30);
    enter(vak); await slaap(40);
    controle('/ (alle mappen), Enter: het bovenste resultaat in het bewerkscherm', !d.getElementById('actieScherm').hidden && /^Bellen/.test(d.getElementById('actieNaam').value), d.getElementById('actieNaam').value);
    w.eval('actieDicht()'); vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await slaap(30);
    d.getElementById('tab-mappen').click(); await slaap(30);
    const mv = d.getElementById('mapTekst');
    mv.focus(); mv.value = 'hu'; mv.dispatchEvent(new w.Event('input')); await slaap(20); enter(mv); await slaap(40);
    controle('Mappen, Enter: de bovenste map (het mapscherm), geen nieuwe map', !d.getElementById('mapScherm').hidden && d.querySelector('#mapScherm h2').textContent === 'Huis' && w.eval('mapLijst().length') === 1, d.querySelector('#mapScherm h2') && d.querySelector('#mapScherm h2').textContent);
    mv.focus(); mv.value = 'kra'; mv.dispatchEvent(new w.Event('input')); await slaap(20); enter(mv); await slaap(40);
    controle('mapscherm, Enter: het bovenste resultaat in het bewerkscherm', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Kraan', d.getElementById('actieNaam').value);
    w.close();
  }
  if (deel('5zAR Overig: mappen en lijsten met ↓ onderaan, standaard dicht (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const oud = await maak('Oud'); const huis = await maak('Huis');
    w.eval("handelen([{ actie: 'zet', soort: 'map', b: '', id: '" + oud + "', veld: 'fav', oud: '', nieuw: '1' }])"); await slaap(20);
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Zolder' } }, { actie: 'nieuw', soort: 'item', id: 'z1111', velden: { naam: 'Dozen', lijst: 'l2222' } }, { actie: 'nieuw', soort: 'item', id: 'z2222', velden: { naam: 'Gras', lijst: 'l1111' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-mappen').click(); await slaap(30);
    w.eval("mapOpenen('" + oud + "')"); await slaap(40);
    controle('mapscherm (2 dec, middag): geen ster en ↓ in de kop', !d.querySelector('#mapScherm .wdkop .ster') && !d.querySelector('#mapScherm .wdkop .opzij'));
    w.eval("mapBewerken('" + oud + "')"); await slaap(30);
    const o = () => d.querySelector('#keuze .kop .opzij');
    controle('bewerkvenster: naast de ster een ↓ (Naar Overig), uit', !!o() && o().previousElementSibling.classList.contains('ster') && o().getAttribute('aria-pressed') === 'false' && o().getAttribute('aria-label') === 'Naar Overig');
    o().click(); await slaap(30);
    const c = () => w.eval("JSON.stringify(model.mappen.get('" + oud + "'))");
    controle('↓ aan: prio laag, de ster (favoriet) eraf', JSON.parse(c()).prio === 'laag' && !JSON.parse(c()).fav && o().getAttribute('aria-pressed') === 'true', c());
    w.eval('sluitKeuze(); mapSluiten()'); await slaap(30);
    const koppen = () => [...d.querySelectorAll('#mapLijst .kopbalk')].map((k) => k.textContent.replace(/\s+/g, ' ').trim()).join('|');
    controle('Mappen: onderaan Overig, standaard dicht (geen regels)', /Overig ?1/.test(koppen()) && ![...d.querySelectorAll('#mapLijst .maprij .nm')].some((x) => x.textContent === 'Oud'), koppen());
    w.eval("mapOpenen('" + oud + "')"); await slaap(40);
    w.eval("mapBewerken('" + oud + "')"); await slaap(30);
    d.querySelector('#keuze .kop .ster').click(); await slaap(30);
    controle('ster aan: ↓ eraf (sluiten elkaar uit)', JSON.parse(c()).fav === '1' && !JSON.parse(c()).prio && o().getAttribute('aria-pressed') === 'false', c());
    const pk = d.querySelector('#keuze .kop');
    controle('bewerkvenster van een map: de ↓ direct naast de ster, voor het kruisje', !!pk.querySelector('.opzij') && pk.querySelector('.ster').nextElementSibling === pk.querySelector('.opzij') && pk.querySelector('.opzij').nextElementSibling.classList.contains('kruis'));
    pk.querySelector('.opzij').click(); await slaap(30);
    controle('bewerkvenster: ↓ aan, ster meteen uit', JSON.parse(c()).prio === 'laag' && !JSON.parse(c()).fav && pk.querySelector('.ster').getAttribute('aria-pressed') === 'false' && pk.querySelector('.opzij').getAttribute('aria-pressed') === 'true', c());
    pk.querySelector('.opzij').click(); await slaap(30);
    d.querySelector('#keuze .kruis').click(); await slaap(30);
    w.eval('mapSluiten()'); await slaap(20);
    w.eval("mapOpenen('" + huis + "')"); await slaap(40); w.eval("lijstOpenen('l2222')"); await slaap(40);
    w.eval("lijstBewerken('l2222', '" + huis + "')"); await slaap(30);
    o().click(); await slaap(30); w.eval('sluitKeuze()');
    controle('bewerkvenster van een lijst: ↓ zet de lijst in Overig', w.eval("modelVan('" + huis + "').lijsten.get('l2222').prio") === 'laag');
    w.eval('lijstSluiten()'); await slaap(30);
    controle('mapscherm: Lijsten en daaronder Overig, dicht', !!d.getElementById('lijstRest') && !!d.getElementById('lijstOverig') && !d.querySelector('#lijstOverig .maprij') && /Overig/.test(d.querySelector('#lijstOverig .kopbalk').textContent));
    d.querySelector('#lijstOverig .kopbalk').click(); await slaap(30);
    controle('Overig open tikken: Zolder zichtbaar, onthouden', !!d.querySelector('#lijstOverig .maprij[data-id="l2222"]') && w.eval("doen.dicht.has('open:m:overig')"));
    w.eval('mapSluiten()'); await slaap(20);
    d.getElementById('tab-doen').click(); await slaap(30); w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    const blokken = () => [...d.querySelectorAll('#doenLijst [data-blok^="lijst:"]')].map((b) => b.dataset.blok + (b.querySelector('.actierij') ? '' : '-')).join();
    controle('Lijsten: de lijst in Overig als laatste, standaard dicht', blokken() === 'lijst:l1111,lijst:l2222-', blokken());
    d.querySelector('[data-blok="lijst:l2222"] .kopbalk').click(); await slaap(20);
    controle('open tikken: open', blokken() === 'lijst:l1111,lijst:l2222', blokken());
    w.eval("actieOpenen('z2222')"); await slaap(30); d.getElementById('actieLijst').click(); await slaap(30);
    const opt = () => [...d.querySelectorAll('#keuze .optie, #keuze .uitklapper')].map((x) => x.classList.contains('uitklapper') ? '[' + x.textContent.replace(/\s+/g, '') + ']' : x.querySelector('.nm').textContent).join();
    controle('Welke lijst?: Overig onderaan, dicht', /\[Overig1\]$/.test(opt()), opt());
    w.close();
  }
  if (deel('5zAS lijst kiezen voor een nieuw item (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const ander = await maak('Werk'); const huis = await maak('Huis');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Zolder' } }, { actie: 'nieuw', soort: 'item', id: 'z1111', velden: { naam: 'Los' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-doen').click(); await slaap(30); w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    const vak = d.getElementById('doenTekst'), doel = d.getElementById('doenDoel');
    /* Een tik met de vinger: eerst pointerdown (zonder: toetsenbord of schermlezer, dan gaat de focus naar de balk). */
    const kies = (id) => { const k = d.querySelector('[data-blok="lijst:' + id + '"] .lijstkies'); if (!k) return k; const c = k.click.bind(k); return Object.assign(Object.create(k), { click: () => { k.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); c(); }, getAttribute: k.getAttribute.bind(k), querySelector: k.querySelector.bind(k), dispatchEvent: k.dispatchEvent.bind(k) }); };
    const kop = (id) => d.querySelector('[data-blok="lijst:' + id + '"] .kopbalk');
    controle('elke lijstkop (ook Lijst?) heeft een knop op het icoon, niet gekozen', !!kies('l1111') && !!kies('') && kies('l1111').getAttribute('aria-label') === 'Nieuw item in Tuin' && kies('l1111').getAttribute('aria-pressed') === 'false' && !!kies('l1111').querySelector('.lijstic') && !kop('l1111').querySelector('.lijstnaam .lijstic'));
    kies('l1111').click(); await slaap(30);
    controle('tik op het icoon: gekozen (balkje), klapt niet in', kies('l1111').getAttribute('aria-pressed') === 'true' && kop('l1111').classList.contains('keus') && !kop('l1111').classList.contains('keusvast') && !w.eval("blokDicht('lijst:l1111')"));
    controle('invoerbalk: geen tekst maar icoon en naam', vak.placeholder === '' && !doel.hidden && doel.querySelector('.lnm').textContent === 'Tuin' && !!doel.querySelector('.lijstic') && !doel.classList.contains('zonder'), vak.placeholder + '|' + doel.textContent);
    kies('l1111').click(); await slaap(30);
    controle('nog een tik: niet meer gekozen', kies('l1111').getAttribute('aria-pressed') === 'false' && !kop('l1111').classList.contains('keus') && vak.placeholder === 'Actie of notitie' && doel.hidden);
    kies('l1111').click(); await slaap(30);
    kies('l2222').click(); await slaap(30);
    controle('een andere kiezen: alleen die', kies('l2222').getAttribute('aria-pressed') === 'true' && kies('l1111').getAttribute('aria-pressed') === 'false' && doel.querySelector('.lnm').textContent === 'Zolder');
    await slaap(5300);
    controle('na 5 s vanzelf weg', w.eval('lijstKeus') === null && !d.querySelector('#doenLijst .kopbalk.keus') && vak.placeholder === 'Actie of notitie' && doel.hidden);
    kies('l1111').click(); await slaap(30);
    vak.focus(); await slaap(30);
    await slaap(5300);
    controle('in de invoerbalk getikt: de klok stopt, het balkje staat stil', kies('l1111').getAttribute('aria-pressed') === 'true' && kop('l1111').classList.contains('keusvast') && Number(kop('l1111').style.getPropertyValue('--keusrest')) > 0.5 && !doel.hidden, kop('l1111').getAttribute('style'));
    vak.value = 'Snoeien'; vak.dispatchEvent(new w.Event('input')); await slaap(30);
    controle('typen: het label in de balk weg', doel.hidden);
    d.getElementById('doenPlus').click(); await slaap(50); // + voegt meteen een actie toe (2 dec laat)
    const item = (n) => JSON.parse(w.eval("JSON.stringify(acties.concat(notities).filter((x) => x.naam === '" + n + "').map((x) => x.lijst || ''))"));
    controle('toegevoegd in Tuin; daarna niets meer gekozen', item('Snoeien').join() === 'l1111' && w.eval('lijstKeus') === null && !d.querySelector('#doenLijst .kopbalk.keus') && vak.placeholder === 'Actie of notitie', item('Snoeien').join());
    vak.value = 'Maaien'; vak.dispatchEvent(new w.Event('input')); d.getElementById('doenPlus').click(); await slaap(50);
    controle('het volgende item weer in Lijst?', item('Maaien').join() === '', item('Maaien').join());
    kies('l1111').click(); await slaap(30); vak.focus(); await slaap(20); vak.blur(); await slaap(30);
    controle('review: net na het verlaten nog even niet opnieuw getekend (de tik gaat niet verloren)', !!w.eval('lijstKeus'));
    await slaap(600);
    controle('de balk verlaten zonder toevoegen: keus weg', w.eval('lijstKeus') === null && !kop('l1111').classList.contains('keus'));
    kies('').click(); await slaap(30);
    controle('Lijst? kiezen kan ook: icoon en naam grijs schuin', !doel.hidden && doel.querySelector('.lnm').textContent === 'Lijst?' && doel.classList.contains('zonder') && kop('').classList.contains('keus'));
    d.getElementById('tab-mappen').click(); await slaap(30); await kiesMapNaam(w, d, 'Werk');
    controle('andere map gekozen: de keus geldt niet meer', !w.eval('lijstKeusGeldig()'));
    d.getElementById('tab-doen').click(); await slaap(30); w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    await kiesMapNaam(w, d, 'Huis'); d.getElementById('tab-doen').click(); await slaap(30);
    kies('l1111').click(); await slaap(20); vak.focus(); await slaap(20);
    vak.value = '/'; vak.dispatchEvent(new w.Event('input')); await slaap(30);
    controle('review: "/" getypt met een gekozen lijst: het label weg', doel.hidden, vak.placeholder + '|' + doel.textContent);
    vak.value = '@Huis'; vak.dispatchEvent(new w.Event('input')); await slaap(30);
    controle('review: "@" getypt: het label weg', doel.hidden);
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await slaap(600);
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await slaap(20);
    w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    d.querySelector('[data-blok="lijst:l1111"] .lijstkies').click(); await slaap(30);
    controle('review: kiezen met toetsenbord (geen aanraking): focus naar de invoerbalk, de keus staat vast', d.activeElement === vak && w.eval('lijstKeus && lijstKeus.vast && lijstKeus.id') === 'l1111');
    vak.blur(); await slaap(30);
    w.close();
  }
  if (deel('5zAT sorteermenu: per lijst of één lijst (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    const v = w.eval('datumTekst(new Date())');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Zolder' } }, { actie: 'nieuw', soort: 'item', id: 'p0001', velden: { naam: 'Zaag', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'p0002', velden: { naam: 'Bank', lijst: 'l2222', datum: '" + v + "' } }, { actie: 'nieuw', soort: 'item', id: 'p0003', velden: { naam: 'Mest', vast: '1', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'p0004', velden: { naam: 'Appel' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-doen').click(); await slaap(30); w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    const k = d.getElementById('sorteren'), m = d.getElementById('sorteerMenu');
    const blokken = () => [...d.querySelectorAll('#doenLijst [data-blok]')].map((b) => b.dataset.blok).join();
    const volg = () => [...d.querySelectorAll('#doenLijst .actierij:not(.gedaan) .nm')].map((x) => x.firstChild.textContent).join();
    controle('de knop is een menuknop; standaard Per lijst, A–Z', k.getAttribute('aria-haspopup') === 'menu' && k.getAttribute('aria-expanded') === 'false' && m.hidden && k.getAttribute('aria-label') === 'Per lijst, A–Z' && /lijst:l1111/.test(blokken()), k.getAttribute('aria-label'));
    k.click(); await slaap(20);
    const rij = () => [...m.querySelectorAll('button')].map((b) => b.dataset.wat + (b.getAttribute('aria-checked') === 'true' ? '*' : '') + (b.classList.contains('groep') ? '^' : '')).join();
    controle('tik: menu met Per lijst / Eén lijst en Op datum / A–Z, de huidige aangevinkt', !m.hidden && k.getAttribute('aria-expanded') === 'true' && m.getAttribute('role') === 'menu' && [...m.querySelectorAll('button')].every((b) => /^menuitem(radio|checkbox)$/.test(b.getAttribute('role'))) && rij() === 'lijst*,plat,datum^,az*,acties*^,notities*' && !!m.querySelector('[aria-checked="true"] .vink'), rij());
    k.click(); await slaap(20);
    controle('nog een tik: dicht', m.hidden && k.getAttribute('aria-expanded') === 'false');
    { const k2 = d.querySelector('[data-blok="lijst:l2222"] .lijstkies'); k2.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); k2.click(); } await slaap(20);
    await sorteerKies(w, d, 'plat');
    controle('Eén lijst: één blok zonder lijstkoppen, vastgezet bovenaan, dan A–Z; menu dicht; bewaard', blokken() === 'plat' && !d.querySelector('#doenLijst .lijstkop') && volg() === 'Mest,Appel,Bank,Zaag' && m.hidden && k.getAttribute('aria-label') === 'Eén lijst, A–Z' && (await w.eval("kvGet('platLijst')")) === '1', blokken() + ' | ' + volg());
    controle('Eén lijst: de lijst achter de datum; een gekozen lijst vervalt', /Tuin/.test(d.querySelector('#doenLijst .actierij[data-id="p0001"]').textContent) && w.eval('lijstKeus') === null);
    w.eval("doen.filter = 'nu'; tekenDoen()"); await slaap(20);
    controle('de filters werken gewoon', volg() === 'Mest,Bank', volg());
    w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    await sorteerKies(w, d, 'datum');
    controle('Eén lijst, op datum', k.getAttribute('aria-label') === 'Eén lijst, op datum' && volg() === 'Mest,Bank,Appel,Zaag', volg());
    k.click(); await slaap(20);
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await slaap(20);
    controle('Escape: dicht', m.hidden);
    k.click(); await slaap(20);
    d.querySelector('#doenFilters button').dispatchEvent(new w.Event('pointerdown', { bubbles: true })); await slaap(20);
    controle('ernaast tikken: dicht', m.hidden);
    await sorteerKies(w, d, 'lijst'); await sorteerKies(w, d, 'az');
    controle('Per lijst: de lijstkoppen terug', /lijst:l1111/.test(blokken()) && !/plat/.test(blokken()) && k.getAttribute('aria-label') === 'Per lijst, A–Z', blokken());
    await sorteerKies(w, d, 'plat');
    d.getElementById('tab-mappen').click(); await slaap(30);
    w.eval("mapOpenen('" + huis + "')"); await slaap(40); w.eval("lijstOpenen('l1111')"); await slaap(40);
    k.click(); await slaap(20);
    controle('lijstscherm: alleen Op datum en A–Z', rij() === 'datum,az*' && k.getAttribute('aria-label') === 'A–Z', rij());
    k.click(); await slaap(20);
    w.eval('lijstSluiten()'); await slaap(30);
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'p0005', velden: { naam: 'Kast', datum: '" + v + "' } }, { actie: 'nieuw', soort: 'item', id: 'p0006', velden: { naam: 'Hek', prio: 'laag' } }, { actie: 'nieuw', soort: 'item', id: 'p0007', velden: { naam: 'Zeep', prio: 'hoog' } }], '" + huis + "'))"); await slaap(30);
    if (!w.eval('cs.losOpen')) { d.querySelector('#mapLos .kopbalk').click(); await slaap(30); }
    const los = () => [...d.querySelectorAll('#mapLos .zoekrij .nm')].map((x) => x.firstChild.textContent).join();
    controle('mapscherm: de sorteerknop staat er, met alleen de volgorde (2 dec, middag)', !k.hidden && (k.click(), rij() === 'datum,az*'), rij());
    k.click(); await slaap(20);
    controle('mapscherm, A–Z: Lijst? op naam, belangrijk boven, onbelangrijk onder', los() === 'Zeep,Appel,Kast,Hek', los());
    await sorteerKies(w, d, 'datum');
    controle('mapscherm, op datum: Lijst? met datum eerst', los() === 'Zeep,Kast,Appel,Hek', los());
    await sorteerKies(w, d, 'az');
    w.eval('mapSluiten()'); await slaap(30);
    w.eval("gekozen = ''; afgeleid(); toonScherm('doen'); tekenDoen()"); await slaap(30);
    k.click(); await slaap(20);
    controle('Zonder map: alleen de volgorde (en Acties/Notities); geen plat blok', rij() === 'datum,az*,acties*^,notities*' && !/plat/.test(blokken()), rij() + ' | ' + blokken());
    w.close();
  }
  if (deel('5zAU dubbeltik op het actieve filter; Nu licht oranje, te laat rood (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    const v = w.eval('datumTekst(new Date())'), gisteren = w.eval("verschuif(datumTekst(new Date()), -1, 'dag')");
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'u0001', velden: { naam: 'Vandaag', lijst: 'l1111', datum: '" + v + "' } }, { actie: 'nieuw', soort: 'item', id: 'u0002', velden: { naam: 'Gisteren', datum: '" + gisteren + "' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-doen').click(); await slaap(30); w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    const f = (k) => [...d.querySelectorAll('#doenFilters button')].find((b) => (b.getAttribute('aria-label') || '').startsWith(w.eval('DOEN_LANG')[k] + ','));
    const rgb = (h) => 'rgb(' + [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ') + ')';
    controle('Nu licht: oranje vlak #FFEDD5, icoon en cijfer #C2410C; Herhalend licht #E8F4E9', f('nu').style.background === rgb('#FFEDD5') && f('nu').style.color === rgb('#C2410C') && f('herhaal').style.background === rgb('#E8F4E9'), f('nu').style.background + ' ' + f('nu').style.color);
    const wann = (id) => d.querySelector('#doenLijst .actierij[data-id="' + id + '"] .wanneer');
    controle('te laat: datum en icoon warm rood; vandaag: icoon in de kleur van Nu, gewone tekst', wann('u0002').classList.contains('laat') && w.getComputedStyle(wann('u0002')).color === rgb('#B42318') && wann('u0002').querySelector('.wicoon svg').getAttribute('stroke') === '#B42318' && wann('u0001').querySelector('.wicoon svg').getAttribute('stroke') === '#C2410C' && !wann('u0001').classList.contains('laat'));
    const blokken = () => [...d.querySelectorAll('#doenLijst [data-blok]')].map((b) => b.dataset.blok).join();
    f('alles').click(); await slaap(10); f('alles').click(); await slaap(30);
    controle('dubbeltik op het actieve filter: Eén lijst', w.eval('platLijst') && /^plat/.test(blokken()) && w.eval("doen.filter") === 'alles', blokken());
    f('alles').click(); await slaap(10); f('alles').click(); await slaap(30);
    controle('nog een dubbeltik: Per lijst', !w.eval('platLijst') && /lijst:l1111/.test(blokken()), blokken());
    f('nu').click(); await slaap(10); f('nu').click(); await slaap(30);
    controle('dubbeltik op een ander filter: alleen dat filter, de indeling blijft', w.eval("doen.filter") === 'nu' && !w.eval('platLijst'), blokken());
    await slaap(450);
    f('nu').click(); await slaap(450); f('nu').click(); await slaap(30);
    controle('twee tikken met een pauze: geen wissel', !w.eval('platLijst'));
    f('nu').click(); await slaap(10); f('nu').click(); await slaap(30);
    controle('en daarna snel: wel', w.eval('platLijst'));
    w.eval("gekozen = ''; afgeleid(); tekenDoen()"); await slaap(450);
    f('alles').click(); await slaap(10); f('alles').click(); await slaap(10); f('alles').click(); await slaap(10); f('alles').click(); await slaap(30);
    controle('Zonder map: een dubbeltik doet niets', w.eval('platLijst'));
    w.close();
  }
  if (deel('5zAV vegen: notitie naar Gedaan, Gedaan naar Archief, ook in het map- en lijstscherm (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'v0001', velden: { naam: 'Recept', soort: 'notitie', notitie: 'Pasta' } }, { actie: 'nieuw', soort: 'item', id: 'v0002', velden: { naam: 'Gras', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'v0003', velden: { naam: 'Losse actie' } }, { actie: 'nieuw', soort: 'item', id: 'v0004', velden: { naam: 'Zaadjes', soort: 'notitie', lijst: 'l1111' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-doen').click(); await slaap(30); w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    const rij = (id, waar) => d.querySelector((waar || '#doenLijst') + ' .actierij[data-id="' + id + '"]');
    const rec = (id) => w.eval("JSON.stringify(modelVan('" + huis + "').items.get('" + id + "') || null)");
    const va = w.veegActies(rij('v0001'));
    controle('notitie: naar rechts kan nu (niet meer alleen links)', typeof va.rechts === 'function' && !va.archief);
    w.eval("blokOpen('gedaan'); tekenDoen()"); await slaap(20);
    va.rechts(); await slaap(30);
    controle('naar rechts: de notitie vertrekt (doorgestreept)', rij('v0001').classList.contains('vertrekt') && rij('v0001').classList.contains('gedaan'));
    await slaap(1700);
    const gr = () => d.querySelector('#gedaan .actierij[data-id="v0001"]');
    controle('na 1,5 s: de notitie onder Gedaan, met een klaar-moment, "gedaan" in de regel; het blaadje heropent', !!gr() && !!JSON.parse(rec('v0001')).klaar && /gedaan/.test(gr().textContent) && /heropenen$/.test(gr().querySelector('.blaadje').getAttribute('aria-label')) && !d.querySelector('[data-blok="lijst:"] .actierij[data-id="v0001"]'), rec('v0001'));
    gr().querySelector('.blaadje').click(); await slaap(50);
    controle('tik op het blaadje in Gedaan: weer open', !JSON.parse(rec('v0001')).klaar && !gr(), rec('v0001'));
    w.veegActies(rij('v0001')).rechts(); await slaap(1700);
    const vg = w.veegActies(gr());
    controle('in Gedaan: naar rechts = naar Archief', vg.archief === true, JSON.stringify(Object.keys(vg)));
    vg.rechts(); await slaap(50);
    const arch = () => w.eval("JSON.stringify([...modelVan('" + huis + "').archief.values()].map((r) => r.naam + ':' + (r.wat || '')))");
    controle('naar Archief: weg uit Gedaan, in Archief als notitie; melding "1 notitie naar Archief."', rec('v0001') === 'null' && /Recept:notitie/.test(arch()) && /1 notitie naar Archief\./.test(d.getElementById('meldingen').textContent), arch());
    w.veegActies(rij('v0003')).rechts(); await slaap(1700);
    w.veegActies(d.querySelector('#gedaan .actierij[data-id="v0003"]')).rechts(); await slaap(50);
    controle('een gedane actie naar rechts: ook naar Archief', rec('v0003') === 'null' && /Losse actie:"|Losse actie:\]|Losse actie:,|"Losse actie:"/.test(arch()), arch());
    const aid = w.eval("[...modelVan('" + huis + "').archief.values()].find((r) => r.naam === 'Recept').id");
    w.eval("logStand.open = 'archief'"); w.eval("logOpnieuw('archief', '" + aid + "')"); await slaap(50);
    controle('Opnieuw uit Archief: weer een notitie', w.eval("notities.some((n) => n.naam === 'Recept' && n.open)"));
    d.getElementById('tab-mappen').click(); await slaap(30);
    w.eval("mapOpenen('" + huis + "')"); await slaap(40);
    if (!w.eval('cs.losOpen')) { d.querySelector('#mapLos .kopbalk').click(); await slaap(30); }
    const mr = (id) => rij(id, '#mapScherm');
    const vm = w.veegActies(mr('v0004') ? mr('v0004') : mr('v0002') || d.querySelector('#mapScherm .zoekrij'));
    controle('mapscherm: regels in Lijst? kun je vegen (rechts, links, lang)', !!mr(w.eval("notities.find((n) => n.naam === 'Recept').id")) && ['rechts', 'links', 'lang'].every((k) => typeof w.veegActies(mr(w.eval("notities.find((n) => n.naam === 'Recept').id")))[k] === 'function'));
    w.veegActies(mr(w.eval("notities.find((n) => n.naam === 'Recept').id"))).links(); await slaap(40);
    controle('mapscherm: naar links = het leesvenster', !!d.getElementById('keuze') && /Pasta/.test(d.getElementById('keuze').textContent));
    w.eval('sluitKeuze()'); await slaap(20);
    w.eval("lijstOpenen('l1111')"); await slaap(40);
    w.veegActies(mr('v0002')).rechts(); await slaap(1700);
    controle('lijstscherm: naar rechts vinkt af', !!JSON.parse(rec('v0002')).klaar, rec('v0002'));
    w.veegActies(mr('v0004')).rechts(); await slaap(1700);
    controle('lijstscherm: een notitie naar rechts gaat naar Gedaan', !!JSON.parse(rec('v0004')).klaar, rec('v0004'));
    w.eval('lijstSluiten(); mapSluiten()'); await slaap(30);
    d.getElementById('tab-doen').click(); await slaap(30); d.getElementById('doenTekst').value = '/Gras'; d.getElementById('doenTekst').dispatchEvent(new w.Event('input')); await slaap(60);
    const zr = d.querySelector('#doenLijst .zoekrij');
    controle('zoeken in alle mappen: geen vegen', !!zr && Object.keys(w.veegActies(zr)).length === 0);
    w.close();
  }
  if (deel('5zAX Archief: datumregel en notitie op één regel (2 dec)')) {
    const v0 = new Date(); const vandaagT = v0.getFullYear() + '-' + String(v0.getMonth() + 1).padStart(2, '0') + '-' + String(v0.getDate()).padStart(2, '0');
    const od = onedrive('actie;Kast;datum=' + vandaagT + ';notitie=Eerste regel #zolder https://voorbeeld.nl/x;klaar=' + new Date().toISOString().slice(0, 16) + '\nactie;Los;klaar=' + new Date().toISOString().slice(0, 16) + '\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await slaap(30);
    w.eval("gedaanNaarArchief(acties.filter((a) => !a.open)); logOpenen('archief')"); await slaap(60);
    const rij = (n) => [...d.querySelectorAll('#archiefScherm .logrij')].find((r) => r.querySelector('.nm').textContent === n);
    const k = rij('Kast'), l = rij('Los');
    const wa = k && k.querySelector('.wanneer');
    controle('datumregel: de periode van toen, zonder "vandaag", grijs icoon', !!wa && !/vandaag|nu /.test(wa.textContent) && /\d/.test(wa.textContent) && wa.querySelector('svg').getAttribute('stroke') === '#5A6472', wa && wa.textContent);
    controle('volgorde: naam, datum, notitie; van de notitie alleen de tekst (geen tags, geen link)', !!k && k.children[1] === wa && k.children[2].classList.contains('notitie') && w.getComputedStyle(k.querySelector('.notitie .ntekst')).display !== 'none' && [...k.querySelector('.notitie').children].filter((x) => !x.classList.contains('ntekst')).every((x) => w.getComputedStyle(x).display === 'none'));
    controle('zonder datum en notitie: alleen de naam', !!l && l.children.length === 1 && !l.classList.contains('metnotitie'));
    w.close();
  }
  if (deel('5zAY ster en ↓ achter Favorieten, Overig en de naam (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const oud = await maak('Oud'); const werk = await maak('Werk'); const huis = await maak('Huis');
    w.eval("handelen([{ actie: 'zet', soort: 'map', b: '', id: '" + huis + "', veld: 'fav', oud: '', nieuw: '1' }, { actie: 'zet', soort: 'map', b: '', id: '" + werk + "', veld: 'fav', oud: '', nieuw: '2' }, { actie: 'zet', soort: 'map', b: '', id: '" + oud + "', veld: 'prio', oud: '', nieuw: 'laag' }])");
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin', fav: '1' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Zolder', prio: 'laag' } }, { actie: 'nieuw', soort: 'lijst', id: 'l3333', velden: { naam: 'Gewoon' } }, { actie: 'nieuw', soort: 'item', id: 'y0001', velden: { naam: 'Gras', lijst: 'l1111' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-mappen').click(); await slaap(40);
    const merk = (k) => { const m = k && k.querySelector('.blokmerk'); return !m ? '-' : m.querySelector('path[d^=\"M12 3\"], polygon, [fill=\"#E0A458\"]') ? 'ster' : 'pijl'; };
    const kopVan = (doel, t) => [...d.querySelectorAll(doel + ' .kopbalk')].find((k) => k.textContent.indexOf(t) === 0);
    w.eval('mapStand.dicht.overig = false; tekenMappen()'); await slaap(30);
    const mr = (n) => [...d.querySelectorAll('#mapLijst .maprij .nm')].find((x) => x.textContent.indexOf(n) === 0);
    controle('Mappen (2 dec laat): geen icoon achter de blokkoppen; ster achter Werk, ↓ achter Oud, niets bij een gewone map', merk(kopVan('#mapLijst', 'Favorieten')) === '-' && merk(kopVan('#mapLijst', 'Overig')) === '-' && merk(mr('Werk')) === 'ster' && merk(mr('Oud')) === 'pijl', [merk(kopVan('#mapLijst', 'Favorieten')), merk(kopVan('#mapLijst', 'Overig')), merk(kopVan('#mapLijst', 'Mappen'))].join());
    w.eval("mapOpenen('" + huis + "')"); await slaap(40);
    const h2 = d.querySelector('#mapScherm .wdkop h2');
    controle('geopende map (favoriet): de ster achter de naam, met "favoriet" voor de schermlezer; geen knop', merk(h2) === 'ster' && /, favoriet$/.test(h2.textContent) && !h2.querySelector('button'), h2.textContent);
    { const o = kopVan('#mapScherm', 'Overig'); if (o && !d.querySelector('#mapScherm .maprij[data-id="l2222"]')) { o.click(); await slaap(30); } }
    const lr = (n) => [...d.querySelectorAll('#mapScherm .maprij')].find((x) => x.querySelector('.nm').textContent.indexOf(n) === 0);
    controle('mapscherm: ster achter Tuin, ↓ achter Zolder, niets bij Gewoon of de blokkoppen; ook voor de schermlezer', merk(kopVan('#mapScherm', 'Favorieten')) === '-' && merk(kopVan('#mapScherm', 'Overig')) === '-' && merk(lr('Tuin')) === 'ster' && merk(lr('Zolder')) === 'pijl' && merk(lr('Gewoon')) === '-' && /^Tuin, favoriet, /.test(lr('Tuin').getAttribute('aria-label')));
    w.eval("lijstOpenen('l1111')"); await slaap(40);
    controle('geopende lijst (favoriet): de ster achter de naam', merk(d.querySelector('#mapScherm .wdkop h2 .nm')) === 'ster');
    w.eval("lijstSluiten()"); await slaap(30); w.eval("lijstOpenen('l3333')"); await slaap(40);
    controle('gewone lijst: geen icoon achter de naam', merk(d.querySelector('#mapScherm .wdkop h2 .nm')) === '-');
    w.eval("lijstSluiten(); mapSluiten()"); await slaap(30);
    w.eval("mapOpenen('" + oud + "')"); await slaap(40);
    controle('geopende map in Overig: ↓ achter de naam', merk(d.querySelector('#mapScherm .wdkop h2')) === 'pijl');
    w.eval('mapSluiten()'); await slaap(20);
    d.getElementById('tab-doen').click(); await slaap(30);
    w.eval("actieOpenen('y0001')"); await slaap(30); d.getElementById('actieLijst').click(); await slaap(30);
    const uk = (t) => [...d.querySelectorAll('#keuze .uitklapper')].find((x) => x.textContent.indexOf(t) === 0);
    controle('Welke lijst?: geen icoon achter Overig', merk(uk('Overig')) === '-');
    { const o = uk('Overig'); if (o.getAttribute('aria-expanded') === 'false') { o.click(); await slaap(30); } }
    const ko = (n) => [...d.querySelectorAll('#keuze .optie')].find((x) => x.textContent.indexOf(n) === 0);
    controle('Welke lijst?: ster achter Tuin, ↓ achter Zolder; de pijl van Overig draait', merk(ko('Tuin')) === 'ster' && merk(ko('Zolder')) === 'pijl' && /, Overig/.test(ko('Zolder').textContent) && /rotate\(90deg\)/.test(uk('Overig').querySelector(':scope > svg').style.transform));
    d.getElementById('tab-mappen').click(); await slaap(30);
    const hr = d.querySelector('#mapLijst .maprij.huidig .nm');
    controle('review: Huidig (favoriet): de ster achter de naam; ook voor de schermlezer', merk(hr) === 'ster' && /, favoriet, openen$/.test(hr.getAttribute('aria-label')), hr && hr.getAttribute('aria-label'));
    const mv = d.getElementById('mapTekst'); mv.value = 'oud'; mv.dispatchEvent(new w.Event('input')); await slaap(30);
    const gv = [...d.querySelectorAll('#mapLijst .maprij .nm')].find((x) => x.textContent.indexOf('Oud') === 0);
    controle('review: Gevonden (Overig): de ↓ achter de naam', merk(gv) === 'pijl');
    mv.value = ''; mv.dispatchEvent(new w.Event('input')); await slaap(20);
    w.close();
  }
  if (deel('5zAZ alles klappen: ook de lijsten in Overig, die onderaan blijven (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Afval', prio: 'laag' } }, { actie: 'nieuw', soort: 'item', id: 'z0001', velden: { naam: 'Gras', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'z0002', velden: { naam: 'Glas', lijst: 'l2222' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-doen').click(); await slaap(30); w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    const blokken = () => [...d.querySelectorAll('#doenLijst [data-blok^="lijst:"]')].map((b) => b.dataset.blok + (b.querySelector('.actierij') ? '' : '-')).join();
    const k = () => d.getElementById('allesKlappen');
    controle('beginstand: Overig dicht en onderaan; de knop klapt alles open', blokken() === 'lijst:l1111,lijst:l2222-' && k().getAttribute('aria-label') === 'Alles openklappen', blokken());
    k().click(); await slaap(30);
    controle('alles open: ook de lijst in Overig, nog steeds onderaan', blokken() === 'lijst:l1111,lijst:l2222' && k().getAttribute('aria-label') === 'Alles dichtklappen', blokken());
    k().click(); await slaap(30);
    controle('alles dicht: ook Overig', blokken() === 'lijst:l1111-,lijst:l2222-', blokken());
    k().click(); await slaap(30);
    controle('weer alles open', blokken() === 'lijst:l1111,lijst:l2222', blokken());
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'z0003', velden: { naam: 'Af', klaar: tijdstipTekst(new Date()) } }], '" + huis + "'))"); await slaap(50);
    w.eval("platLijst = true; tekenDoen()"); await slaap(30);
    controle('review: Eén lijst (alleen Gedaan inklapbaar): geen knop Alles klappen', !d.getElementById('allesKlappen'));
    w.eval("platLijst = false; tekenDoen()"); await slaap(30);
    controle('Per lijst: de knop weer terug', !!d.getElementById('allesKlappen'));
    w.close();
  }
  if (deel('5zB0 een gedane notitie bewerken blijft gedaan (review 2 dec)')) {
    const k = new Date().toISOString().slice(0, 16);
    const od = onedrive('actie;Recept;soort=notitie;notitie=pasta;klaar=' + k + '\nactie;Lijstje;soort=notitie;klaar=' + k + '\nactie;Lijstje;soort=notitie\nactie;Oud af;klaar=' + k + '\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await slaap(30);
    const rec = (n) => w.eval("JSON.stringify([...model.items.values()].filter((r) => r.naam === '" + n + "').map((r) => [r.soort || '', r.klaar ? 'af' : 'open', r.notitie || '']))");
    const id = (n, af) => w.eval("[...model.items.values()].find((r) => r.naam === '" + n + "' && !!r.klaar === " + af + ").id");
    w.eval("actieOpenen('" + id('Recept', true) + "')"); await slaap(40);
    const nt = d.getElementById('actieNotitie'); nt.value = 'pasta met saus'; nt.dispatchEvent(new w.Event('input')); await slaap(20);
    d.getElementById('actieOpslaan').click(); await slaap(60);
    controle('gedane notitie bewerkt en opgeslagen: blijft gedaan, de wijziging staat erin', rec('Recept') === '[["notitie","af","pasta met saus"]]', rec('Recept'));
    w.eval("actieOpenen('" + id('Recept', true) + "')"); await slaap(40);
    const nm2 = d.getElementById('actieNaam'); nm2.value = 'Lijstje'; nm2.dispatchEvent(new w.Event('input')); await slaap(20);
    d.getElementById('actieOpslaan').click(); await slaap(60);
    controle('gedane notitie hernoemd naar de naam van een open notitie: mag, zoals bij een gedane actie (geen "naam bezet")', d.getElementById('actieScherm').hidden && (rec('Lijstje').match(/"af"/g) || []).length === 2, rec('Lijstje'));
    w.eval("actieOpenen('" + id('Oud af', true) + "')"); await slaap(40);
    d.querySelector('#actieSoort [data-soort="notitie"], #soortNotitie') && d.querySelector('#actieSoort [data-soort="notitie"], #soortNotitie').click(); await slaap(20);
    w.eval("bd.soort = 'notitie'"); d.getElementById('actieOpslaan').click(); await slaap(60);
    controle('een gedane actie omgezet naar notitie: wel weer open', rec('Oud af') === '[["notitie","open",""]]', rec('Oud af'));
    w.close();
  }
  if (deel('5zB1 review 2 dec: kleine punten')) {
    const k = new Date().toISOString().slice(0, 16);
    const od = onedrive('actie;Losse notitie;soort=notitie;klaar=' + k + '\nactie;Open;soort=notitie\nactie;Bellen\n');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    d.getElementById('tab-mappen').click(); await slaap(30);
    const mz = [...d.querySelectorAll('#mapLijst .maprij')].find((r) => /Map\?/.test(r.textContent));
    controle('Map?: de teller telt een gedane notitie niet mee', !mz || !/\b3\b/.test(mz.textContent), mz && mz.textContent);
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'q0001', velden: { naam: 'Gras', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'q0002', velden: { naam: 'Recept', soort: 'notitie', klaar: '" + k + "' } }, { actie: 'nieuw', soort: 'item', id: 'q0003', velden: { naam: 'Kast', klaar: '" + k + "' } }, { actie: 'nieuw', soort: 'item', id: 'q0004', velden: { naam: 'Recept' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-doen').click(); await slaap(30); w.eval("doen.filter = 'alles'; blokOpen('gedaan'); tekenDoen()"); await slaap(20);
    const h2 = d.querySelector('[data-blok="lijst:l1111"] h2');
    controle('de kop van een lijst heet de lijst (niet "Nieuw item in …")', !!h2 && h2.getAttribute('aria-label') === 'Tuin');
    d.querySelector('[data-blok="lijst:l1111"] .lijstkies').dispatchEvent(new w.Event('pointerdown', { bubbles: true })); d.querySelector('[data-blok="lijst:l1111"] .lijstkies').click(); await slaap(20);
    const dd = d.getElementById('doenDoel');
    controle('label in de invoerbalk: voor de schermlezer "Nieuw item in Tuin"; donkerder grijs; duur uit KEUS_MS', dd.textContent === 'Nieuw item in Tuin' && d.querySelector('#doenDoel .vh').textContent === 'Nieuw item in ' && d.querySelector('[data-blok="lijst:l1111"] .kopbalk').style.getPropertyValue('--keusduur') === '5000ms', dd.textContent);
    const kk = (id) => { const x = d.querySelector('[data-blok="lijst:' + id + '"] .lijstkies'); x.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); x.click(); };
    d.getElementById('doenTekst').focus(); await slaap(20); d.getElementById('doenTekst').blur(); await slaap(10);
    kk(''); await slaap(700);
    controle('balk verlaten en meteen een andere lijst gekozen: die nieuwe keus blijft staan', w.eval('lijstKeus && lijstKeus.id') === '', w.eval('JSON.stringify(lijstKeus)'));
    w.eval('lijstKeusWeg()'); await slaap(20);
    w.eval("gedaanNaarArchief([zoekItem('q0002'), zoekItem('q0003')])"); await slaap(40);
    controle('melding bij een gemengde selectie: "2 items naar Archief."', /2 items naar Archief\./.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    const aid = w.eval("[...modelVan('" + huis + "').archief.values()].find((r) => r.naam === 'Recept').id");
    w.eval("logOpnieuw('archief', '" + aid + "')"); await slaap(40);
    controle('Opnieuw van de notitie Recept terwijl er een open actie Recept is: "staat al open", geen samenvoeging', /Recept staat al open\./.test(d.getElementById('meldingen').textContent) && w.eval("notities.filter((n) => n.naam === 'Recept').length") === 0);
    const s = d.getElementById('sorteren'), m = d.getElementById('sorteerMenu');
    s.dispatchEvent(new w.MouseEvent('click', { bubbles: true, detail: 1 })); await slaap(20); // met de muis: geen focus in het menu
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })); await slaap(10);
    controle('sorteermenu: pijl omhoog zonder focus in het menu: de laatste keuze', d.activeElement === [...m.querySelectorAll('button')].pop());
    d.activeElement.click(); await slaap(30);
    controle('sorteermenu: na een keuze met het toetsenbord terug op de knop', d.activeElement === s && m.hidden);
    s.click(); await slaap(20);
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); await slaap(10);
    controle('sorteermenu: Tab sluit', m.hidden);
    w.close();
  }
  if (deel('5zB2 Acties en Notities tonen via het sorteermenu (2 dec avond)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    const v = w.eval('datumTekst(new Date())');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 't0001', velden: { naam: 'Gras', lijst: 'l1111', datum: '" + v + "' } }, { actie: 'nieuw', soort: 'item', id: 't0002', velden: { naam: 'Ooitje' } }, { actie: 'nieuw', soort: 'item', id: 't0003', velden: { naam: 'Recept', soort: 'notitie' } }, { actie: 'nieuw', soort: 'item', id: 't0004', velden: { naam: 'Maten', soort: 'notitie', lijst: 'l1111' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-doen').click(); await slaap(30); w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    const namen = () => [...d.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.firstChild.textContent).sort().join();
    const tal = (k) => { const f = [...d.querySelectorAll('#doenFilters button')].find((b) => (b.getAttribute('aria-label') || '').startsWith(w.eval('DOEN_LANG')[k] + ',')); return f && f.textContent.trim(); };
    const k = d.getElementById('sorteren'), m = d.getElementById('sorteerMenu');
    k.click(); await slaap(20);
    const r = (x) => m.querySelector('[data-wat="' + x + '"]');
    controle('sorteermenu op Lijsten: Acties en Notities als vinkjes, standaard aan', !!r('acties') && r('acties').getAttribute('role') === 'menuitemcheckbox' && r('acties').getAttribute('aria-checked') === 'true' && r('notities').getAttribute('aria-checked') === 'true');
    k.click(); await slaap(20);
    controle('Alles: acties en notities; teller Alles 4, Ooit 3 (notities tellen mee)', namen() === 'Gras,Maten,Ooitje,Recept' && tal('alles') === '4' && tal('ooit') === '3', namen() + ' ' + tal('alles') + '/' + tal('ooit'));
    w.eval("doen.filter = 'ooit'; tekenDoen()"); await slaap(20);
    controle('Ooit: ook de notities', namen() === 'Maten,Ooitje,Recept', namen());
    w.eval("doen.filter = 'nu'; tekenDoen()"); await slaap(20);
    controle('Nu: geen notities', namen() === 'Gras', namen());
    w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    await sorteerKies(w, d, 'acties');
    controle('Acties uit: alleen notities; teller Alles 2; bewaard', namen() === 'Maten,Recept' && tal('alles') === '2' && (await w.eval("kvGet('toonActies')")) === '0', namen());
    await sorteerKies(w, d, 'notities');
    controle('de laatste uit: de andere gaat aan (nooit een leeg scherm)', w.eval('toonActies') && !w.eval('toonNotities') && namen() === 'Gras,Ooitje', namen());
    await sorteerKies(w, d, 'notities');
    w.eval("lijstOpenen && mapOpenen('" + huis + "')"); await slaap(40); w.eval("lijstOpenen('l1111')"); await slaap(40);
    k.click(); await slaap(20);
    controle('lijstscherm: geen Acties/Notities in het menu', !r('acties'));
    k.click(); await slaap(20);
    w.close();
  }
  if (deel('5zB3 Nieuw: snel toegevoegd, nog niet bekeken (2 dec laat)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'b0001', velden: { naam: 'Bewust ooit' } }, { actie: 'nieuw', soort: 'item', id: 'b0002', velden: { naam: 'Oud nieuw', nieuw: '1', op: '2026-11-01T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'b0003', velden: { naam: 'Ander nieuw', nieuw: '1', op: '2026-11-20T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'b0004', velden: { naam: 'Appel', nieuw: '1', op: '2026-11-25T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'b0005', velden: { naam: 'Zeef', nieuw: '1', op: '2026-11-25T10:00' } }], '" + huis + "'))"); await rust(2500);
    d.getElementById('tab-doen').click(); await slaap(30); w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    const vak = d.getElementById('doenTekst');
    const voeg = async (n, soort) => { vak.value = n; vak.dispatchEvent(new w.Event('input')); w.eval("actieToevoegen('" + (soort || 'actie') + "')"); await slaap(60); };
    await voeg('Fietsband');
    const kies = d.querySelector('[data-blok="lijst:l1111"] .lijstkies'); kies.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); kies.click(); await slaap(20);
    await voeg('Dakgoot');
    await voeg('Idee', 'notitie');
    const blok = (k) => [...d.querySelectorAll('#doenLijst [data-blok="' + k + '"] .actierij .nm')].map((x) => x.firstChild.textContent).join();
    const rec = (n) => w.eval("JSON.stringify([...modelVan('" + huis + "').items.values()].find((r) => r.naam === '" + n + "') || null)");
    controle('Alles: blok Nieuw bovenaan, nieuwste eerst (in dezelfde minuut: laatst toegevoegd eerst, Zeef na Appel); niet nog eens in Lijst? of Tuin; een notitie niet', d.querySelector('#doenLijst [data-blok]').dataset.blok === 'nieuw' && blok('nieuw') === 'Dakgoot,Fietsband,Zeef,Appel,Ander nieuw,Oud nieuw' && !/Fietsband/.test(blok('lijst:')) && !/Dakgoot/.test(blok('lijst:l1111')) && JSON.parse(rec('Dakgoot')).nieuw === '1' && !JSON.parse(rec('Idee')).nieuw, blok('nieuw') + ' | ' + blok('lijst:'));
    controle('Nieuw: de vooraf gekozen lijst staat in de regel; het inbox-icoon in de kop', /Tuin/.test(d.querySelector('[data-blok="nieuw"] .actierij[data-id="' + JSON.parse(rec('Dakgoot')).id + '"]').textContent) && !!d.querySelector('[data-blok="nieuw"] .pinkop path[d="M3 13l3-8h12l3 8v6H3z"]'));
    const tal = (k) => { const f = [...d.querySelectorAll('#doenFilters button')].find((b) => (b.getAttribute('aria-label') || '').startsWith(w.eval('DOEN_LANG')[k] + ',')); return f && f.textContent.trim(); };
    w.eval("doen.filter = 'ooit'; tekenDoen()"); await slaap(20);
    const namen = () => [...d.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.firstChild.textContent).sort().join();
    controle('Ooit: alleen wat bewust geen datum heeft (geen Nieuw, geen blok Nieuw); de teller ook', namen() === 'Bewust ooit,Idee' && !d.querySelector('[data-blok="nieuw"]') && tal('ooit') === '2', namen() + ' ' + tal('ooit'));
    w.eval("doen.filter = 'alles'; tekenDoen()"); await slaap(20);
    const id = JSON.parse(rec('Fietsband')).id;
    w.eval("actieMerk('" + id + "', 'vast', '1')"); w.eval("actieMerk('" + id + "', 'prio', 'hoog')"); await slaap(40);
    controle('vastzetten of belangrijk maken: blijft in Nieuw', /Fietsband/.test(blok('nieuw')) && !/Fietsband/.test(blok('vast')), blok('nieuw') + ' | ' + blok('vast'));
    w.eval("actieOpenen('" + id + "')"); await slaap(40); d.getElementById('actieOpslaan').click(); await slaap(60);
    controle('één keer opgeslagen in het bewerkscherm: uit Nieuw, het veld weg', !/Fietsband/.test(blok('nieuw')) && !JSON.parse(rec('Fietsband')).nieuw, rec('Fietsband'));
    const id2 = JSON.parse(rec('Dakgoot')).id;
    w.eval("actieAfvinken(zoekItem('" + id2 + "'))"); await slaap(1700);
    controle('afgevinkt: onder Gedaan, niet in Nieuw', !/Dakgoot/.test(blok('nieuw')) && w.eval("!zoekItem('" + id2 + "').open"));
    w.eval("actieHeropenen(zoekItem('" + id2 + "'), true)"); await slaap(60);
    controle('teruggehaald zonder bekeken: weer in Nieuw', /^Dakgoot,/.test(blok('nieuw')), blok('nieuw'));
    /* + vanuit Nu (2 dec laat): meteen een actie, geen keuze; naar Alles, Nieuw open, hij licht op. */
    w.eval("doen.filter = 'nu'; blokZet('nieuw', true); tekenDoen()"); await slaap(20);
    vak.value = 'Regenton'; vak.dispatchEvent(new w.Event('input')); d.getElementById('doenPlus').click(); await slaap(80);
    const rij = () => { const r = JSON.parse(rec('Regenton') || 'null'); return r && d.querySelector('#doenLijst [data-blok="nieuw"] .actierij[data-id="' + r.id + '"]'); };
    controle('+ vanuit Nu: een actie, geen keuze; filter Alles, Nieuw open, de nieuwe licht op', d.getElementById('tagLijst').hidden && w.eval('doen.filter') === 'alles' && !!rij() && rij().classList.contains('oplicht') && /^Regenton,/.test(blok('nieuw')), w.eval('doen.filter') + ' ' + blok('nieuw') + ' ' + !!rij());
    w.close();
  }
  if (deel('5zB4 review 3 dec: herladen na een update overschrijft de wachtrij van een ander venster niet')) {
    const od = onedrive('actie;Schilder bellen\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const A = await start(od, null, idb); const B = await start(od, null, idb); await slaap(1500);
    const i = A.document.getElementById('doenTekst'); i.value = 'Appels'; i.dispatchEvent(new A.Event('input')); A.eval('actieToevoegen()'); await slaap(100);
    B.eval('herlaadMetWachtendeWorker = () => {}'); await B.eval('herlaadVoorUpdate({ anderVenster: true })'); await slaap(100);
    A.close(); B.close(); // A herlaadde ook, vóór zijn ronde: zijn geheugen is weg
    const C = await start(od, null, idb); await rust(2500);
    const namen = R(od.bestanden['doen.json'].tekst).split('\n').filter((x) => x.startsWith('actie')).map((x) => x.split(';')[1]).sort().join();
    controle('herladen in venster B bewaart de wachtrij samengevoegd: Appels uit venster A gaat niet verloren', namen === 'Appels,Schilder bellen', namen);
    C.close();
  }
  if (deel('5zAC bewaartijd Gedaan: naar Archief (1 dec)')) {
    const od = onedrive('actie;Kast;klaar=2026-10-01T10:00;notitie=Zolder\nactie;Los;klaar=' + new Date().toISOString().slice(0, 16) + '\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-instellingen').click(); await slaap(30);
    controle('instelling heet Gedaan naar Archief na', d.getElementById('gedaanLabel').textContent === 'Gedaan naar Archief na');
    d.getElementById('gedaanBewaren').click(); await slaap(20);
    [...d.querySelectorAll('#keuze .optie')].find((b) => /1 maand/.test(b.textContent)).click(); await slaap(30);
    const k = d.getElementById('keuze');
    controle('korter: vraagt "naar Archief?" met knop Naar Archief (niet rood)', !!k && /1 gedane actie naar Archief\?/.test(k.textContent) && !!k.querySelector('.knop:not(.rood)') && [...k.querySelectorAll('.knop')].some((b) => b.textContent === 'Naar Archief' && !b.classList.contains('rood')), k && k.textContent);
    [...k.querySelectorAll('.knop')].find((b) => b.textContent === 'Naar Archief').click(); await slaap(50); await rust(2600);
    const t = R(od.bestanden['doen.json'].tekst);
    controle('daarna: Kast in Archief met notitie, de actie weg; Los blijft', /^archief;Kast;.*notitie=Zolder/m.test(t) && !/^actie;Kast/m.test(t) && /^actie;Los/m.test(t), t);
    d.getElementById('tab-doen').click(); await slaap(30);
    [...d.querySelectorAll('#doenLijst .naaraankopen')].find((x) => /Archief/.test(x.textContent)).querySelector('button').click(); await slaap(50);
    const rij = d.querySelector('#archiefScherm .logrij');
    controle('Archief: de notitie als tweede regel', !!rij && rij.classList.contains('metnotitie') && /Zolder/.test(rij.textContent), rij && rij.outerHTML.slice(0, 200));
    w.close();
  }
  if (deel('5zAD zoekmenu en prioriteitsfilter in Lijsten (1 dec, 2 dec)')) {
    const od = onedrive('actie;Kast;prio=hoog\nactie;Bank;prio=laag\n');
    const w = await start(od); await rust(800); const d = w.document;
    w.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'nt001', velden: { naam: 'Recept', soort: 'notitie', prio: 'hoog' } }, { actie: 'nieuw', soort: 'item', id: 'nt002', velden: { naam: 'Adres', soort: 'notitie' } }])"); await slaap(30);
    d.getElementById('tab-doen').click(); await slaap(30);
    const knop = d.getElementById('doenLinks'), vak = d.getElementById('doenTekst'), tl = d.getElementById('tagLijst');
    const namen = () => [...d.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.textContent).sort().join();
    controle('vergrootglas: Zoeken met een menu', knop.getAttribute('aria-label') === 'Zoeken' && knop.getAttribute('aria-haspopup') === 'menu' && namen() === 'Adres,Bank,Kast,Recept', namen());
    knop.click(); await slaap(20);
    const opties = () => [...tl.querySelectorAll('[role="menuitem"]')].map((b) => b.dataset.menu + ':' + b.querySelector('.nm').textContent).join('|');
    controle('tik: menu met belangrijk, onbelangrijk, @ (map en lijst), / (alle mappen) en # (tag) (2 dec)', !tl.hidden && tl.getAttribute('role') === 'menu' && opties() === 'hoog:Belangrijk|laag:Onbelangrijk|@:Map en lijst|/:Zoeken in alle mappen|#:Tag' && knop.getAttribute('aria-expanded') === 'true', opties());
    knop.click(); await slaap(20);
    controle('nog een tik: menu dicht', tl.hidden && knop.getAttribute('aria-expanded') === 'false');
    knop.click(); await slaap(20);
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await slaap(20);
    controle('Escape: menu dicht', tl.hidden);
    knop.click(); await slaap(20);
    tl.querySelector('[data-menu="/"]').click(); await slaap(30);
    controle('/: het vak begint met / (zoeken in alle mappen), menu dicht', vak.value === '/' && tl.getAttribute('role') !== 'menu' && d.activeElement === vak, vak.value);
    knop.click(); await slaap(30);
    controle('pijl terug: vak weer leeg, het vergrootglas terug', vak.value === '' && knop.getAttribute('aria-label') === 'Zoeken');
    knop.click(); await slaap(20);
    tl.querySelector('[data-menu="hoog"]').click(); await slaap(30);
    const tal = () => [...d.querySelectorAll('#doenFilters button')][0].textContent.replace(/\D/g, '');
    controle('belangrijk: alleen wat belangrijk is (acties en notities); de teller volgt (Alles telt notities mee, 2 dec avond); ! op de plek van het vergrootglas', namen() === 'Kast,Recept' && tal() === '2' && knop.classList.contains('prio-hoog') && knop.getAttribute('aria-label') === 'Alleen belangrijk, uitzetten' && !knop.hasAttribute('aria-haspopup') && tl.hidden, namen() + ' ' + tal());
    await slaap(50);
    controle('belangrijk: bewaard op dit apparaat', (await w.eval("kvGet('zoekPrio')")) === 'hoog');
    vak.value = 'Ka'; vak.dispatchEvent(new w.Event('input')); await slaap(20);
    controle('belangrijk en zoeken samen', namen() === 'Kast', namen());
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await slaap(20);
    knop.click(); await slaap(30);
    controle('tik op !: uit, alles terug, het vergrootglas terug (geen menu)', namen() === 'Adres,Bank,Kast,Recept' && !knop.classList.contains('prio-hoog') && knop.getAttribute('aria-label') === 'Zoeken' && tl.hidden && w.eval("KEUZES.zoekPrio.waarde()") === '', namen());
    knop.click(); await slaap(20); tl.querySelector('[data-menu="laag"]').click(); await slaap(30);
    controle('onbelangrijk: alleen Bank, ↓ op de knop (lichtblauw)', namen() === 'Bank' && knop.classList.contains('prio-laag') && knop.getAttribute('aria-label') === 'Alleen onbelangrijk, uitzetten', namen());
    knop.click(); await slaap(30);
    w.close();
  }
  if (deel('5z98 koppen: open en dicht')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const lang = 'Verbouwing zolder en badkamer boven met een nieuwe dakkapel aan de achterkant';
    d.getElementById('kopMap').click(); await slaap(30);
    const v = d.getElementById('mapTekst'); v.value = lang; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    const id = w.eval("mapLijst()[0].id");
    w.eval("mapOpenen('" + id + "')"); await slaap(30);
    const kop = () => d.querySelector('#mapScherm .wdkop'), ic = () => kop().querySelector('button.kopicoon');
    const stand = () => [kop().classList.contains('vol'), ic().getAttribute('aria-expanded'), ic().getAttribute('aria-label'), kop().querySelector('h2').classList.contains('kort')].join('|');
    controle('mapscherm: icoon is een knop, naam ingekort', stand() === 'false|false|Hele naam tonen|true', stand());
    ic().click(); await slaap(20);
    controle('tik op het icoon: hele naam', stand() === 'true|true|Naam inkorten|true', stand());
    w.eval('tekenMapScherm()'); await slaap(20);
    controle('opnieuw getekend: blijft open', stand() === 'true|true|Naam inkorten|true', stand());
    kop().querySelector('h2').click(); await slaap(20);
    controle('tik op de naam: weer ingekort', stand() === 'false|false|Hele naam tonen|true', stand());
    kop().querySelector('h2').click(); await slaap(20);
    w.eval('mapSluiten()'); w.eval("mapOpenen('" + id + "')"); await slaap(30);
    controle('terug en opnieuw open: weer ingekort', stand() === 'false|false|Hele naam tonen|true', stand());
    w.eval('mapSluiten()');
    /* Leesvenster: de naam zelf. */
    w.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'n1111', velden: { naam: '" + lang + "', notitie: 'x' } }])"); await slaap(50);
    w.eval("toonScherm('doen'); kiesMap('')"); await slaap(50);
    w.eval("actieLezen(acties.find((a) => a.id === 'n1111'))"); await slaap(50);
    const h = d.querySelector('#keuze .leesnaam');
    controle('leesvenster: de naam helemaal onder de knoppenrij, niet ingekort en geen knop (1 dec, avond)', !!h && h.textContent === '' + lang + '' && !h.classList.contains('kort') && !h.getAttribute('role') && !d.querySelector('#keuze .kop h3') && d.querySelector('#keuze .leesplek').textContent === '');
    w.close(); vensters.length = 0;
  }

  /* 5z92. Het mapscherm met invoerbalk (29 nov, zoals een winkel in thuis); kop "Doen"; linkteken. */
  if (deel('5z92 mapscherm: zoeken en toevoegen, kop, link')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await slaap(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.eval('gekozen'); };
    const huis = await maak('Huis');
    const werk = await maak('Werk');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Klussen' } }, { actie: 'nieuw', soort: 'item', id: 'h1111', velden: { naam: 'Kraan', lijst: 'l2222', link: 'https://example.org' } }, { actie: 'nieuw', soort: 'item', id: 'h2222', velden: { naam: 'Kruiden', soort: 'notitie', lijst: 'l1111' } }], '" + huis + "'))");
    w.eval("handelen([{ actie: 'zet', soort: 'map', b: '', id: '" + huis + "', veld: 'link', oud: '', nieuw: 'https://example.org/huis' }, { actie: 'zet', soort: 'map', b: '', id: '" + huis + "', veld: 'notitie', oud: '', nieuw: 'Sleutel bij buren' }])"); await rust(2500);
    const v = d.getElementById('mapTekst');
    d.getElementById('tab-mappen').click(); await slaap(30);
    controle('Mappen: placeholder Map; linkteken achter de naam van Huis', v.placeholder === 'Map' && !!d.querySelector('#mapLijst .maprij[data-id="' + huis + '"] .nm .heeftlink') && !d.querySelector('#mapLijst .maprij[data-id="' + werk + '"] .heeftlink'));
    d.querySelector('#mapLijst .maprij[data-id="' + huis + '"] .nm').click(); await slaap(30);
    controle('mapscherm (Huis, niet gekozen): balk blijft, placeholder "Lijst, actie of notitie"; notitie en link onder de kop', !d.getElementById('balk-mappen').hidden && v.placeholder === 'Lijst, actie of notitie' && w.eval('gekozen') === werk
      && /Sleutel bij buren/.test(d.querySelector('#mapScherm .kopnotitie').textContent) && !!d.querySelector('#mapScherm .kopnotitie .link'));
    const typ = async (x) => { v.focus(); v.value = x; v.dispatchEvent(new w.Event('input')); await slaap(20); };
    const lijsten = () => [...d.querySelectorAll('#mapScherm .maprij .nm')].map((x) => x.textContent).join();
    const treffers = () => [...d.querySelectorAll('#mapTreffers .zoekrij .nm')].map((x) => x.textContent).join();
    await typ('kr');
    controle('typen: lijsten zonder treffer weg, daaronder "Acties en notities" (naam), met linkteken', !/Lijsten/.test(d.getElementById('mapScherm').textContent.replace('Lijst, actie', '')) && treffers() === 'Kraan,Kruiden' && !!d.querySelector('#mapTreffers .zoekrij[data-id="h1111"] .heeftlink'), lijsten() + ' / ' + treffers());
    await typ('tu');
    controle('typen: passende lijst blijft (geen grepen), geen treffers', lijsten() === 'Tuin' && !d.getElementById('mapTreffers') && !d.getElementById('lijstVolgorde'), lijsten());
    controle('tabel Lijsten: een lijsticoon voor elke naam', d.querySelectorAll('#mapScherm .maprij').length > 0 && [...d.querySelectorAll('#mapScherm .maprij')].every((r) => !!r.querySelector('.lijstic svg') && r.querySelector('.lijstic').nextElementSibling.classList.contains('nm')));
    await typ('xyz');
    controle('niets: "Niets gevonden"', /Niets gevonden/.test(d.getElementById('mapScherm').textContent));
    await typ('Schuur');
    controle('mapscherm, typen: geen keuze boven de balk (1 dec, avond)', d.getElementById('tagLijst').hidden);
    d.getElementById('mapPlus').click(); await slaap(20);
    controle('+ keuze: Lijst, actie en notitie (lijst eerst, 30 nov avond); overal alleen de naam achter het icoon (geen "Lijst:"), de schermlezer hoort "Nieuwe lijst: Schuur"', [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].map((b) => b.dataset.soort).join() === 'lijst,actie,notitie'
      && [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].every((b) => b.textContent.trim() === '+Schuur' && !!b.querySelector('svg'))
      && d.querySelector('#tagLijst .tagoptie.nieuw[data-soort="lijst"]').getAttribute('aria-label') === 'Nieuwe lijst: Schuur', [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].map((b) => b.textContent).join('|'));
    [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'lijst').click(); await slaap(30);
    controle('Lijst: in Huis (niet in de gekozen map), vak leeg, de lijst licht op', w.eval("Array.from(modelVan('" + huis + "').lijsten.values()).map((l) => l.naam).join()") === 'Tuin,Klussen,Schuur' && !w.eval("Array.from(modelVan('" + werk + "').lijsten.values()).length") && v.value === '' && !!d.querySelector('#mapScherm .maprij.oplicht'));
    await typ('Lamp vervangen'); d.getElementById('mapPlus').click(); await slaap(20);
    [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'actie').click(); await slaap(30);
    const lamp = w.eval("JSON.stringify(Array.from(modelVan('" + huis + "').items.values()).filter((x) => x.naam === 'Lamp vervangen').map((x) => [x.soort || 'actie', x.lijst]))");
    controle('+ Actie: in Huis, in Lijst? (geen actieve lijst meer, 1 dec); het vak is leeg, Lijst? gaat open en de regel licht op', lamp === '[["actie",""]]' && v.value === '' && /Tuin/.test(lijsten()) && !!d.querySelector('#mapLos .zoekrij.oplicht'), lamp);
    const lijstNamen = () => w.eval("Array.from(modelVan('" + huis + "').lijsten.values()).map((l) => l.naam).join()");
    controle('mapscherm: de +-knop heet Lijst toevoegen (1 dec)', d.getElementById('mapPlus').getAttribute('aria-label') === 'Lijst toevoegen');
    await typ('Gereedschap');
    w.eval('mapPlusDoen()'); await slaap(30);
    const gid = w.eval("(Array.from(modelVan('" + huis + "').lijsten.values()).find((l) => l.naam === 'Gereedschap') || {}).id");
    controle('mapscherm, + standaard: een lijst (de bovenste keuze, 1 dec), geen actie; vak leeg, de lijst licht op', /Gereedschap$/.test(lijstNamen()) && !w.eval("Array.from(modelVan('" + huis + "').items.values()).some((x) => x.naam === 'Gereedschap')")
      && v.value === '' && !!d.querySelector('#mapScherm .maprij.oplicht[data-id="' + gid + '"]'), lijstNamen());
    await typ('gereedschap');
    d.getElementById('mapPlus').click(); await slaap(30);
    controle('mapscherm, + met een bestaande lijstnaam: de keuze zonder Lijst (actie, notitie); nog eens + = dicht', [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].map((b) => b.dataset.soort).join() === 'actie,notitie' && !d.getElementById('tagLijst').hidden
      && (d.getElementById('mapPlus').click(), d.getElementById('tagLijst').hidden));
    d.getElementById('mapPlus').click(); await slaap(10); v.dispatchEvent(new w.Event('input')); await slaap(10);
    controle('mapscherm: verder typen sluit de keuze', d.getElementById('tagLijst').hidden);
    v.value = ''; v.dispatchEvent(new w.Event('input')); v.blur(); d.getElementById('mapPlus').click(); await slaap(10);
    controle('mapscherm, + met een leeg vak: geen keuze, de cursor in het vak', d.getElementById('tagLijst').hidden && d.activeElement === v);
    await typ('gereedschap');
    w.eval('mapPlusDoen()'); await slaap(30);
    controle('mapscherm, + standaard met een bestaande lijstnaam: geen tweede lijst, die lijst licht op, vak leeg', (lijstNamen().match(/Gereedschap/gi) || []).length === 1 && v.value === '' && !!d.querySelector('#mapScherm .maprij.oplicht[data-id="' + gid + '"]'), lijstNamen());
    await typ('Maten'); d.getElementById('mapPlus').click(); await slaap(20);
    [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'notitie').click(); await slaap(30);
    controle('notitie: in Huis', w.eval("Array.from(modelVan('" + huis + "').items.values()).some((x) => x.naam === 'Maten' && x.soort === 'notitie')"));
    /* Lijst? in het mapscherm (30 nov): grijs, bovenaan, bij openen dicht; zonder actieve lijst gaat het open en licht de nieuwe regel op. */
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'n7777', velden: { naam: 'Aantekening', soort: 'notitie' } }, { actie: 'nieuw', soort: 'item', id: 'a7777', velden: { naam: 'Afvoer' } }, { actie: 'nieuw', soort: 'item', id: 'w7777', velden: { naam: 'Weesje', lijst: 'l9999' } }], '" + huis + "'))");
    await typ('Zolder opruimen'); d.getElementById('mapPlus').click(); await slaap(20);
    [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'actie').click(); await slaap(30);
    const los = () => [...d.querySelectorAll('#mapLos .zoekrij .nm')].map((x) => x.textContent).join();
    const blokken = () => [...d.querySelectorAll('#mapScherm .mapinhoud > section')].map((x) => x.id || 'lijsten').join();
    controle('zonder actieve lijst: Lijst? gaat open, bovenaan, grijs; de nieuwe regel licht op; vak leeg', blokken() === 'mapLos,lijstRest' && !!d.querySelector('#mapLos .kopbalk.zonderlijst') && /Zolder opruimen/.test(los())
      && d.querySelector('#mapLos .zoekrij.oplicht').dataset.id === w.eval("Array.from(modelVan('" + huis + "').items.values()).find((x) => x.naam === 'Zolder opruimen').id") && v.value === '', blokken() + ' ' + los());
    controle('Lijst?: alleen open zonder (bestaande) lijst, acties eerst, dan notities, elk op naam', los() === 'Afvoer,Lamp vervangen,Weesje,Zolder opruimen,Aantekening,Maten', los());
    controle('mapscherm, Lijst?: het gestippelde lijsticoon (1 dec)', !!d.querySelector('#mapLos .kopbalk svg.lijstic[stroke-dasharray]'));
    controle('Lijst?: de teller is het aantal regels', d.querySelector('#mapLos .tal').textContent === String(d.querySelectorAll('#mapLos .zoekrij').length));
    await typ('zold');
    controle('tijdens zoeken geen Lijst? (de treffers staan er)', !d.getElementById('mapLos') && /Zolder opruimen/.test(treffers()));
    await typ('');
    d.querySelector('#mapLos .kopbalk').click(); await slaap(20);
    controle('Lijst? dichtklappen: geen regels, wel de teller', !d.querySelector('#mapLos .zoekrij') && !!d.querySelector('#mapLos .tal'));
    d.querySelector('#mapLos .kopbalk').click(); await slaap(20);
    const zid = [...d.querySelectorAll('#mapLos .zoekrij')].find((r) => r.querySelector('.nm').textContent === 'Afvoer').dataset.id;
    const kozen = w.eval('gekozen');
    d.querySelector('#mapLos .zoekrij[data-id="' + zid + '"] .tekstknop').click(); await slaap(40);
    controle('tik in Lijst? (Huis is niet de gekozen map): het bewerkscherm met Afvoer, map Huis; de gekozen map blijft (1 dec)', kozen !== huis && !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Afvoer'
      && w.eval('bd.map') === huis && w.eval('gekozen') === kozen && d.getElementById('scherm-doen').hidden, kozen + ' ' + w.eval('bd.map'));
    controle('bewerkscherm van een andere map: de leesknop, geen punaise en prioriteit (2 dec)', !!d.getElementById('actieLees') && !d.querySelector('#actieScherm .merkknop'));
    d.getElementById('actieLees').click(); await slaap(40);
    controle('leesknop: het leesvenster van Afvoer (Huis), met punaise, ! en ↓', !!d.getElementById('keuze') && d.querySelector('#keuze .leesnaam').textContent === 'Afvoer' && !!d.querySelector('#keuze .merk-hoog') && d.getElementById('actieScherm').hidden, [!!d.getElementById('keuze'), d.getElementById('keuze') && d.getElementById('keuze').innerHTML.slice(0, 300), d.getElementById('actieScherm').hidden].join(' | '));
    d.querySelector('#keuze .merk-hoog').click(); await slaap(30);
    controle('belangrijk in een andere map: meteen in het bestand van Huis', w.eval("modelVan('" + huis + "').items.get('" + zid + "').prio") === 'hoog');
    d.querySelector('#keuze .kruis').click(); await slaap(30);
    d.querySelector('#mapLos .zoekrij[data-id="' + zid + '"] .tekstknop').click(); await slaap(40);
    const an = d.getElementById('actieNaam'); an.value = 'Lamp vervangen'; an.dispatchEvent(new w.Event('input'));
    d.getElementById('actieOpslaan').click(); await slaap(40);
    controle('opslaan met een naam die in Huis al bestaat: geweigerd', !d.getElementById('actieScherm').hidden && w.eval("modelVan('" + huis + "').items.get('" + zid + "').naam") === 'Afvoer');
    an.value = 'Afvoer ontstoppen'; an.dispatchEvent(new w.Event('input'));
    d.getElementById('actieOpslaan').click(); await slaap(60);
    controle('opslaan: in Huis gewijzigd, terug in het mapscherm met Lijst? open en de nieuwe naam; gekozen map ongewijzigd', d.getElementById('actieScherm').hidden && w.eval("modelVan('" + huis + "').items.get('" + zid + "').naam") === 'Afvoer ontstoppen'
      && !d.getElementById('mapScherm').hidden && /Afvoer ontstoppen/.test(los()) && w.eval('gekozen') === kozen, los());
    const rlos = (id) => d.querySelector('#mapLos .zoekrij[data-id="' + id + '"]');
    controle('mapscherm: het rondje is een knop (afvinken); een notitie heeft geen knop (1 dec)', !!rlos(zid).querySelector('button.rondje') && rlos(zid).querySelector('button.rondje').getAttribute('aria-label') === 'Afvoer ontstoppen gedaan'
      && !d.querySelector('#mapLos .zoekrij[data-id="n7777"] button.rondje'));
    rlos(zid).querySelector('.rondje').click(); await slaap(30);
    controle('afvinken in een andere map: eerst grijs (1,5 s), nog niets verstuurd; geen bewerkscherm', rlos(zid).classList.contains('vertrekt') && !w.eval("modelVan('" + huis + "').items.get('" + zid + "').klaar") && d.getElementById('actieScherm').hidden);
    rlos(zid).querySelector('.rondje').click(); await slaap(30);
    controle('terugtikken binnen 1,5 s: niets gebeurd', !rlos(zid).classList.contains('vertrekt') && !w.eval("modelVan('" + huis + "').items.get('" + zid + "').klaar"));
    rlos(zid).querySelector('.rondje').click(); await slaap(1800);
    controle('na 1,5 s: gedaan in Huis, weg uit Lijst?; de gekozen map blijft', !!w.eval("modelVan('" + huis + "').items.get('" + zid + "').klaar") && !rlos(zid) && w.eval('gekozen') === kozen && !d.getElementById('mapScherm').hidden);
    d.querySelector('#mapScherm .terug').click(); await slaap(30);
    d.querySelector('#mapLijst .maprij[data-id="' + huis + '"] .nm').click(); await slaap(30);
    controle('opnieuw openen: Lijst? dicht', !!d.getElementById('mapLos') && !d.querySelector('#mapLos .zoekrij'));
    await typ('kraan');
    d.querySelector('#mapTreffers .zoekrij[data-id="h1111"] .tekstknop').click(); await slaap(40);
    controle('tik op een treffer: het bewerkscherm met Kraan (1 dec)', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Kraan' && w.eval('gekozen') === kozen);
    w.history.back(); await slaap(150);
    controle('terug: weer het mapscherm met "kraan"', !d.getElementById('mapScherm').hidden && v.value === 'kraan' && treffers() === 'Kraan');
    d.querySelector('#mapScherm .terug').click(); await slaap(30);
    controle('terug uit het mapscherm: Mappen, placeholder Map, vak leeg', !d.getElementById('scherm-mappen').hidden && d.getElementById('mapScherm').hidden && v.placeholder === 'Map' && v.value === '');
    await typ('Werk');
    d.getElementById('mapPlus').click(); await slaap(30);
    controle('Mappen + bestaande naam: blijft in Mappen, regel licht op (niet kiezen)', !d.getElementById('scherm-mappen').hidden && !!d.querySelector('#mapLijst .maprij.oplicht[data-id="' + werk + '"]'));
    w.close();
  }

  if (deel('bestand: geen UTF-8, kapot, nieuwer formaat, nog geen bestand')) {
  let od, w;
  /* 6. Een bestand dat geen UTF-8 is: melding, niets geschreven. */
  od = onedrive(null);
  od.bestanden['doen.json'] = { bytes: new Uint8Array([0x7B, 0x7D, 0xFF, 0x0A]), eTag: '"x1"', id: 'id-doen.json' };
  w = await start(od);
  await rust(800);
  controle('geen UTF-8: melding en geen schrijfactie', !!w.document.getElementById('m-bestand') && od.puts === 0,
    'puts=' + od.puts + ' melding=' + !!w.document.getElementById('m-bestand'));

  /* 6b. Kapotte JSON en een nieuwer formaat: melding, niets geschreven. */
  for (const [naam, tekst, woord] of [['kapot', '{"versie": "' + FORMAAT + '", "items": {', 'beschadigd'], ['nieuwer', '{"versie": "FFFFFFFF-FFFF"}', 'nieuwere versie'],
    ['verkeerde opbouw', '{"versie": "' + FORMAAT + '", "items": []}', 'opbouw']]) {
    od = onedrive(null);
    od.bestanden['doen.json'] = { tekst, eTag: '"x1"', id: 'id-doen.json' };
    w = await start(od);
    await rust(800);
    const m = w.document.getElementById('m-bestand');
    controle(naam + ': melding en geen schrijfactie', !!m && m.textContent.includes(woord) && od.puts === 0, 'puts=' + od.puts + ' ' + (m && m.textContent));
    if (naam === 'verkeerde opbouw') {
      w.eval('planSync(0)'); await rust(800);
      const log = (await w.eval("kvGet('logboek')")) || [];
      const regels = log.filter((r) => /doen\.json niet te lezen: items/.test(r));
      controle('verkeerde opbouw: de precieze reden in het logboek, één keer (niet bij elke ronde)', regels.length === 1, JSON.stringify(log));
    }
  }

  /* 7. Nog geen doen.json: de app maakt hem aan met de standaardinstelling. */
  od = onedrive(null);
  w = await start(od);
  await rust(800);
  controle('nieuwe map: doen.json aangemaakt, zonder wekelijks moment (R2)', !!od.bestanden['doen.json'] && !/instelling;wekelijks/.test(R(od.bestanden['doen.json'].tekst)),
    JSON.stringify(Object.keys(od.bestanden)));

  }
  /* Met DEEL en niets gedraaid (tikfout, onbekend nummer): niet stil "OK". */
  if (DELEN.length && goed + fout === 0) { console.log('FOUT: geen enkel deel gevonden voor DEEL=' + DELEN.join(',')); process.exit(1); }
  console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (' + path.basename(path.dirname(APP)) + '/' + path.basename(APP) + ')');
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.log('FOUT  test kon niet draaien — ' + e.message + (process.env.STACK ? e.stack : '')); process.exit(1); });
