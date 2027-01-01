'use strict';
/* DOM-tests: synchroniseren met OneDrive, wachtrij, vensters, aanmelden en netwerk. Draaien via doen-dom.cjs (DEEL=<nummer of woord> werkt zoals altijd). */
const { willekeurigeTik, metProef, maakMap, html, vensters, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, kiesMapNaam, J, R, FORMAAT , instStand, instKies, instOpties } = require('./hulp-dom.cjs');

module.exports = async () => {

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
    const mb = wB.document.getElementById('m-botsing-' + wB.__doen.acties[0].id + '-notitie'); // per item en veld (5 dec)
    controle('botsing: de melding toont "de andere was: …"', !!mb && /de andere was: "eerst"\./.test(mb.textContent), mb && mb.textContent);
    wB.close();
  }

  /* 5z2. M1: klok verdacht volgens de servertijd → wel schrijven, geen dagbackup (die ruimt op met de datum van de telefoon). */
  if (deel('5z2 M1: klok verdacht volgens de servertijd → wel schrijven, geen dagbackup (die rui')) {
    const odK = onedrive('actie;Schilder bellen\n');
    odK.serverNu = new Date(Date.now() - 90 * 864e5).toISOString();
    odK.zet('doen.json', odK.bestanden['doen.json'].tekst);
    odK.zet('backups/doen_backup_20200101.json', '{}');
    const wK = await start(odK);
    await rust(800);
    wK.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa01', velden: { naam: 'Kaas' } }]);
    await rust(2500);
    const backups = Object.keys(odK.bestanden).filter((n) => /doen_backup_/.test(n));
    controle('klok verdacht (servertijd): wijziging opgeslagen, geen dagbackup en niets opgeruimd (M1)', /Kaas/.test(R(odK.bestanden['doen.json'].tekst)) && backups.join() === 'backups/doen_backup_20200101.json'
      && [...wK.document.querySelectorAll('#meldingen .melding')].some((m) => /datum van dit apparaat/.test(m.textContent)), backups.join());
  }

  /* 5z3. M3: twee vensters (PWA en browsertab) op dezelfde opslag: het venster dat in beeld komt, leest de wachtrij opnieuw. */
  if (deel('5z3 M3: twee vensters (PWA en browsertab) op dezelfde opslag: het venster dat in bee')) {
    const odV = onedrive('actie;Schilder bellen\n');
    const echt = odV.fetch; let offline = false;
    odV.fetch = async (u, i) => { if (offline) throw new TypeError('Failed to fetch'); return echt(u, i); };
    const idbV = new (require('fake-indexeddb').IDBFactory)();
    const voeg = async (w, n) => { const i = w.document.getElementById('doenTekst'); i.value = n; i.dispatchEvent(new w.Event('input')); w.document.defaultView.__doen.actieToevoegen(); await slaap(300); };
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
    wT.__doen.planSync(0); await rust(800);
    const dT = wT.document;
    const mT = dT.getElementById('m-toegang');
    controle('geen toegang: eigen melding met Opnieuw aanmelden, geen Leeg beginnen; lijst blijft (M6)', !!mT && /Geen toegang tot de OneDrive-map Apps\/doen/.test(mT.textContent) && /Opnieuw aanmelden/.test(mT.textContent) && !dT.getElementById('m-weg') && wT.__doen.acties.some((a) => a.naam === 'Schilder bellen'), mT ? mT.textContent : 'geen melding');
    wT.close();
  }

  if (deel('5z8 L4: ?error= alleen bij een eigen aanmeldpoging met de juiste state.')) {
    const odE2 = onedrive('');
    const wE2 = await start(odE2, { pkce: { verifier: 'v', state: 'echt1', t: Date.now() } }, null, 'https://mv-systems-apps.github.io/doen/doen.html?oud&error=Bel+0612345678&state=nep');
    await slaap(300);
    controle('aanmeldfout zonder juiste state: stil genegeerd (L4)', !wE2.document.getElementById('m-aanmelden'));
    wE2.close();
    const wE3 = await start(odE2, { pkce: { verifier: 'v', state: 'echt1', t: Date.now() } }, null, 'https://mv-systems-apps.github.io/doen/doen.html?oud&error=server_error&state=echt1');
    await slaap(300);
    const mE3 = wE3.document.getElementById('m-aanmelden');
    controle('aanmeldfout van de eigen poging: melding met de foutcode', !!mE3 && /server_error/.test(mE3.textContent));
    wE3.close();
  }

  /* 5z10. L8: een ronde zonder verandering rekent niets uit. */
  if (deel('5z10 L8: een ronde zonder verandering rekent niets uit.')) {
    const odR = onedrive('actie;Schilder bellen\n');
    const wR = await start(odR); await rust(800);
    wR.__doen.planSync(0); await slaap(400);
    wR.eval('window.__rondes = 0; const echteSync = synchroniseer; synchroniseer = function () { window.__rondes++; return echteSync.apply(this, arguments); };');
    wR.__doen.planSync(0); await slaap(400);
    const na1 = wR.eval('window.__rondes');
    const j = JSON.parse(odR.bestanden['doen.json'].tekst); j.items.brd01 = { naam: 'Brood' }; odR.zet('doen.json', JSON.stringify(j));
    wR.__doen.planSync(0); await slaap(400);
    const na2 = wR.eval('window.__rondes');
    controle('ronde zonder verandering: overgeslagen; bij een gewijzigd bestand wel (L8)', na1 === 0 && na2 === 1 && wR.__doen.acties.some((a) => a.naam === 'Brood'), na1 + ' ' + na2);
    wR.close();
  }

  /* 5z12. L12: afmelden wist alles van deze telefoon. */
  if (deel('5z12 L12: afmelden wist alles van deze telefoon.')) {
    const odU = onedrive('actie;Melk\n');
    const wU = await start(odU, { doenStandaard: 'later', logboek: ['2026-11-23 10:00 · test'] });
    await rust(800);
    /* Eerst een wijziging versturen: dan staat er ook een lijst met verstuurde kenmerken (wegHids, review techniek punt 13). */
    wU.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa09', velden: { naam: 'Brood' } }]); await rust(2500);
    controle('vooraf: de wijziging is verstuurd en wegHids staat in de opslag', /Brood/.test(R(odU.bestanden['doen.json'].tekst)) && (await wU.eval("kvSleutels('')")).includes('wegHids'), (await wU.eval("kvSleutels('')")).join());
    wU.eval('sync.bezig = true; afmelden()'); await stil(50);
    controle('afmelden tijdens een sync: eerst even geduld, niets gewist (L2 ronde 4)', /Even geduld/.test((wU.document.getElementById('m-afmelden') || {}).textContent || '') && !!(await wU.__doen.kvLees('auth')));
    wU.eval('sync.bezig = false; afmelden()'); await slaap(300);
    const over = await wU.eval("(async () => (await kvSleutels('')).join())()");
    controle('afmelden: de opslag van deze telefoon helemaal leeg, ook de keuzes en het logboek (L12; alles wat er staat, niet alleen ALLE_SLEUTELS)', over === '' && wU.__doen.lijstenStand.standaard === 'alles', over);
    wU.close();
  }

  /* 5z14. M1 ronde 4: de actie-editor draait een wijziging van de ander niet terug. */
  if (deel('5z14 M1 ronde 4: actie-editor draait een wijziging van de ander niet terug')) {
    const d = (n) => datumTekstT(n);
    const odP = onedrive('actie;Filter;datum=' + d(-1) + ';herhaal=week\n');
    const wP = await start(odP); await rust(800); const dP = wP.document;
    const aid = wP.__doen.acties.find((a) => a.naam === 'Filter').id;
    dP.getElementById('tab-doen').click(); await stil(50);
    wP.__doen.actieOpenen(aid);
    const nt = dP.getElementById('actieNotitie');
    { const e = new wP.KeyboardEvent('keydown', { key: 'Enter', cancelable: true, bubbles: true }); nt.dispatchEvent(e);
      controle('actie-editor: Enter in Notitie = nieuwe regel, scherm blijft', !e.defaultPrevented && !dP.getElementById('actieScherm').hidden && nt.getAttribute('enterkeyhint') === 'enter'); }
    nt.value = 'grote maat'; nt.dispatchEvent(new wP.Event('input'));
    const j = JSON.parse(odP.bestanden['doen.json'].tekst); j.items[aid].datum = d(6); j.items[aid].klaar = d(0) + 'T09:00'; odP.zet('doen.json', JSON.stringify(j));
    wP.__doen.planSync(0); await slaap(1200);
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
    wI.__doen.planSync(0); await slaap(1000);
    controle('nieuwe id: geen melding "weg", nieuwe inhoud binnen (M2 ronde 4)', !wI.document.getElementById('m-weg') && wI.__doen.acties.some((a) => a.naam === 'Brood') && wI.eval('centraalKopie.fileId') === odI.bestanden['doen.json'].id, [!wI.document.getElementById('m-weg'), wI.__doen.acties.some((a) => a.naam === 'Brood'), wI.eval('centraalKopie.fileId'), odI.bestanden['doen.json'].id].join());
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

  /* 5z19. L3 ronde 4: venster op de achtergrond overschrijft de wachtrij van het andere niet. */
  if (deel('5z19 L3 ronde 4: venster op de achtergrond overschrijft de wachtrij van het andere ni')) {
    const odL3 = onedrive('actie;Schilder bellen\n');
    const idbL3 = new (require('fake-indexeddb').IDBFactory)();
    const voeg = (w, n) => { const i = w.document.getElementById('doenTekst'); i.value = n; i.dispatchEvent(new w.Event('input')); w.document.defaultView.__doen.actieToevoegen(); };
    const A = await start(odL3, null, idbL3); const Bw = await start(odL3, null, idbL3); await slaap(1500);
    voeg(A, 'Appels'); await stil(100);
    Bw.document.dispatchEvent(new Bw.Event('visibilitychange')); await stil(100);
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
    await wK1.eval("kvDel('auth')"); await wK1.eval("kvDel('map')"); await wK1.eval('toonStatus()'); await stil(30);
    controle('niet aangemeld: Doen toont "Niet aangemeld" met de knop, geen filters; geen deellinkvak in Instellingen', /Niet aangemeld/.test(dK1.getElementById('doenLijst').textContent) && !!dK1.getElementById('btnAanmeldenDoen') && dK1.getElementById('doenFilters').hidden && !dK1.getElementById('deellink'));
    wK1.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'brd01', velden: { naam: 'Brood' } }]); await stil(100);
    await wK1.__doen.kvSet('auth', { access: 'a', accessTot: Date.now() + 3600e3, refresh: 'r', aangemeldOp: Date.now() });
    await wK1.eval('toonStatus()'); wK1.__doen.planSync(0); await rust(2500);
    controle('na aanmelden: de app-map vanzelf (geen koppelen), wat je al deed staat in het bestand', (await wK1.__doen.kvGet('map')).naam === 'Apps/doen' && /^actie;Brood$/m.test(R(odK1.bestanden['doen.json'].tekst)) && dK1.getElementById('appMapNaam').textContent === 'Apps/doen', R(odK1.bestanden['doen.json'].tekst));
    controle('de naam van de map uit OneDrive', (await wK1.eval('appMapNaamLezen().then(() => kvGet("map"))')).naam === 'Apps/doen');
    wK1.close();
  }

  if (deel('5z20b toch afmelden')) {
    const odT = onedrive('actie;Koffie\n');
    const echtT = odT.fetch; let offline = false;
    odT.fetch = async (url, init) => { if (offline) throw new TypeError('Failed to fetch'); return echtT(url, init); };
    const wT = await start(odT); await rust(800); const dT = wT.document;
    offline = true;
    wT.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa01', velden: { naam: 'Kaas' } }]); await stil(100);
    wT.__doen.sync.bezig = false;
    await wT.eval('afmelden()'); await stil(30);
    const mA = dT.getElementById('m-afmelden');
    controle('afmelden met een wachtende wijziging: eerst de vraag, nog aangemeld', !!mA && /1 wijziging staat nog niet in OneDrive en gaat verloren/.test(mA.textContent) && !!(await wT.__doen.kvGet('auth')), mA && mA.textContent);
    [...mA.querySelectorAll('button')].find((b) => b.textContent === 'Toch afmelden').click(); await slaap(300);
    const over = await wT.eval("(async () => (await kvSleutels('')).join())()");
    controle('Toch afmelden: de opslag helemaal leeg, ook de wachtrij (alles wat er staat)', over === '' && wT.__doen.wachtrij.length === 0, over);
    wT.close();
  }

  /* 5z22. L3 data: naar de achtergrond met iets in de wachtrij → meteen versturen. */
  if (deel('5z22 L3 data: naar de achtergrond met iets in de wachtrij → meteen versturen.')) {
    const odA3 = onedrive('');
    const wA3 = await start(odA3); await rust(800);
    wA3.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa01', velden: { naam: 'Kaas' } }]);
    Object.defineProperty(wA3.document, 'hidden', { configurable: true, get: () => true }); wA3.document.dispatchEvent(new wA3.Event('visibilitychange'));
    await slaap(400);
    controle('naar de achtergrond: wachtrij meteen verstuurd (L3 data)', /^actie;Kaas$/m.test(R(odA3.bestanden['doen.json'].tekst)));
    wA3.close();
  }

  /* 5z23. H3 performance: na een eigen tik zonder iets van buiten niet opnieuw inlezen en tekenen. */
  if (deel('5z23 H3 performance: na een eigen tik zonder iets van buiten niet opnieuw inlezen en ')) {
    const odP3 = onedrive('actie;Schilder bellen\n');
    const wP3 = await start(odP3); await slaap(1500);
    wP3.eval('centraalKopie.scheef = 0'); // klokverschil al gemeten (anders meet de eerste tik het eerst: één keer per apparaat)
    wP3.eval('window.__bouw = 0; const echtBouw = bouwModel; bouwModel = function () { window.__bouw++; return echtBouw.apply(this, arguments); };');
    wP3.__doen.handelen([{ actie: 'zet', soort: 'item', id: wP3.__doen.acties[0].id, veld: 'notitie', oud: '', nieuw: 'halfvol' }]); await rust(2500);
    const n1 = wP3.eval('window.__bouw');
    const j = JSON.parse(odP3.bestanden['doen.json'].tekst); j.items.brd01 = { naam: 'Brood' }; odP3.zet('doen.json', JSON.stringify(j));
    wP3.__doen.handelen([{ actie: 'zet', soort: 'item', id: wP3.__doen.acties[0].id, veld: 'notitie', oud: 'halfvol', nieuw: 'vol' }]); await rust(2500);
    controle('eigen tik zonder iets van buiten: niet opnieuw ingelezen; met iets van de ander wel (H3 perf)', n1 === 0 && wP3.eval('window.__bouw') === 1 && wP3.__doen.acties.some((a) => a.naam === 'Brood'), n1 + ' ' + wP3.eval('window.__bouw'));
    wP3.close();
  }

  if (deel('5p 020: leeg bestand wint niet (B1); bij een fout niet blijven ophalen (B2); verval')) {
    const odL = onedrive('actie;Melk\n');
    const wL = await start(odL);
    await rust(800);
    const dL = wL.document;
    wL.__doen.handelen([{ actie: 'zet', soort: 'item', id: 'zzz01', veld: 'notitie', oud: '', nieuw: 'x' }]);
    await rust(2500);
    controle('vervallen: melding ook als er verder niets verandert (B3; 30 nov: met de waarde, "notitie x")', !!dL.getElementById('m-nergens-zzz01') && /niet doorgevoerd: notitie "x"/.test(dL.getElementById('m-nergens-zzz01').textContent));
    odL.zet('doen.json', '');
    const downloads = () => odL.verzoeken.filter((v) => v.includes('download.test/doen.json')).length;
    const voor = downloads();
    wL.__doen.handelen([{ actie: 'zet', soort: 'item', id: wL.__doen.acties[0].id, veld: 'notitie', oud: '', nieuw: 'halfvol' }]);
    await slaap(6000);
    controle('leeg bestand: niet overschreven, melding "is leeg", wolkje "niet gelukt" (B1)', odL.bestanden['doen.json'].tekst === '' && /is leeg/.test((dL.getElementById('m-bestand') || {}).textContent || '') && dL.getElementById('wolkTekst').textContent === 'niet gelukt', dL.getElementById('wolkTekst').textContent);
    controle('fout in het bestand: niet elke 1,5 s opnieuw ophalen (B2)', downloads() - voor <= 1, String(downloads() - voor));
    controle('fout in het bestand: lokale lijst blijft (Melk, met de nieuwe notitie)', wL.__doen.acties.map((a) => a.naam + ':' + a.notitie).join() === 'Melk:halfvol');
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
  if (deel('5zB5 review 3 dec: token vernieuwen leest eerst de opgeslagen aanmelding (ander venster)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800);
    await w.eval("(async () => { await kvSet('auth', { access: 'vers', accessTot: Date.now() + 3600e3, refresh: 'r2', aangemeldOp: Date.now() }); KV_GEHEUGEN.set('auth', { access: '', accessTot: 0, refresh: 'oud', aangemeldOp: 1 }); })()");
    const voor = od.verzoeken.filter((v) => v.includes('/oauth2/')).length;
    const code = await w.eval('toegang()');
    const op = await w.__doen.kvGet('auth').then((a) => a.aangemeldOp);
    controle('ander venster meldde opnieuw aan: geen vernieuwing met de oude code, de nieuwe aanmelding blijft staan', code === 'vers' && od.verzoeken.filter((v) => v.includes('/oauth2/')).length === voor && op > 1, code + ' ' + op);
    w.close();
  }

  if (deel('5z31 netwerk: geen naam, $select met downloadlink, aantal backups onthouden')) {
    const odN = onedrive('');
    const wN2 = await start(odN);
    await rust(1500);
    controle('geen naam meer opgevraagd (geen User.Read)', !odN.meGevraagd && !odN.verzoeken.some((v) => /\/me(\?|$)/.test(v)), odN.verzoeken.join(' | '));
    const voor = odN.verzoeken.length;
    wN2.document.getElementById('tab-instellingen').click(); await stil(50);
    controle('ronde: het bestand in de app-map, met $select en de downloadlink expliciet erbij (6 dec)', odN.verzoeken.some((v) => /^GET https:\/\/graph\.microsoft\.com\/v1\.0\/me\/drive\/(special\/approot:\/doen\.json|items\/[^/?]+)\?\$select=id,eTag,size,lastModifiedDateTime,@microsoft\.graph\.downloadUrl$/.test(v)) && !odN.verzoeken.some((v) => /^GET .*\/me\/drive\/(special\/approot:\/doen\.json|items\/[^/?]+)$/.test(v)), odN.verzoeken.join(' | '));
    /* Korter bewaren ruimt meteen op de telefoon op, nog vóór de sync. */
    await wN2.__doen.handelen([{ actie: 'archief', soort: 'archief', id: 'houd1', naam: 'Oud', tijd: datumTekstT(-75) + 'T10:00' }, { actie: 'nieuw', soort: 'item', id: 'aoud1', velden: { naam: 'Oud', klaar: datumTekstT(-75) + 'T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'anie1', velden: { naam: 'Nieuw', klaar: datumTekstT(-2) + 'T10:00' } }]);
    await wN2.eval("bewarenZetten('gedaan', '3m', '1m')");
    const namenN = () => Array.from(wN2.__doen.model.items.values()).map((x) => x.naam).join() + '|' + Array.from(wN2.__doen.model.archief.values()).map((x) => x.naam).join();
    controle('korter bewaren: gedane acties meteen naar Archief op de telefoon (1 dec), ook zonder sync; Archief blijft', namenN() === 'Nieuw|Oud,Oud' && wN2.__doen.model.archief.has('gaoud1') && wN2.__doen.model.archief.get('gaoud1').tijd === datumTekstT(-75) + 'T10:00' && wN2.__doen.model.archief.get('gaoud1').volledig === undefined, namenN());
    /* Bezig: een knop die even duurt, laat meteen zien dat hij werkt en kan niet dubbel. */
    wN2.eval("herlaadMetWachtendeWorker = () => {}; melding('m-versie', 'Nieuwe versie beschikbaar.', [{ tekst: 'Herladen', klasse: 'warn', actie: herlaadVoorUpdate }])");
    wN2.document.querySelector('#m-versie .knop').click(); await stil(30);
    const hk = wN2.document.querySelector('#m-versie .knop');
    controle('herladen: knop meteen bezig (rondje, "Herladen…", uitgeschakeld)', hk.disabled && hk.classList.contains('bezig') && !!hk.querySelector('.draai') && hk.textContent === 'Herladen…');
    controle('Instellingen openen: geen netwerkvraag voor het aantal backups', odN.verzoeken.slice(voor).every((v) => !/children/.test(v)), odN.verzoeken.slice(voor).join(' | '));
  }
  if (deel('5z74 401 van Graph: één keer een nieuw token en opnieuw (review)')) {
    const od4 = onedrive('actie;Schilder bellen\n');
    const w4 = await start(od4); await rust(1500);
    const oauth0 = od4.verzoeken.filter((v) => v.includes('/oauth2/')).length;
    od4.token401 = 1;
    w4.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kaz01', velden: { naam: 'Kaas' } }]); await rust(2500);
    controle('401: nieuw token gehaald, de ronde lukt toch (geen foutmelding)', od4.verzoeken.filter((v) => v.includes('/oauth2/')).length === oauth0 + 1 && /Kaas/.test(R(od4.bestanden['doen.json'].tekst)) && !w4.__doen.sync.fout, w4.__doen.sync.fout);
    od4.token401 = 5;
    w4.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kaz02', velden: { naam: 'Brie' } }]); await rust(2500);
    controle('401 blijft: maar één nieuwe poging per verzoek (geen lus)', !!w4.__doen.sync.fout, w4.__doen.sync.fout);
    od4.token401 = 0;
    w4.close();
  }
  if (deel('5z76 vragen 29 nov: nieuwere handelingen, herladen, terugzetten uit bestand, wachten, Nee')) {
    const odV = onedrive('actie;Schilder bellen\n');
    const wV = await start(odV); await rust(1500); const dV = wV.document;
    (wV.__doen.handelen([{ actie: 'zet', soort: 'item', id: wV.__doen.acties[0].id, veld: 'notitie', oud: '', nieuw: 'vol' }]), wV.__doen.wachtrij.push({ actie: 'toekomst', soort: 'item', id: wV.__doen.acties[0].id, t: wV.__doen.tijdstipTekst(new Date()), hid: 'nieuwer' }));
    await rust(3000);
    controle('onbekende handeling (nieuwere versie): blijft in de wachtrij; wat ervoor stond is verstuurd', /notitie=vol/.test(R(odV.bestanden['doen.json'].tekst)) && wV.__doen.wachtrij.length === 1 && wV.__doen.wachtrij[0].actie === 'toekomst', JSON.stringify(wV.__doen.wachtrij));
    const mn = dV.getElementById('m-nieuwer');
    controle('… met de melding "1 wijziging wacht op de nieuwste versie" en Werk de app bij', !!mn && /1 wijziging wacht op de nieuwste versie/.test(mn.textContent) && /Werk de app bij/.test(mn.querySelector('.knop').textContent));
    const n1 = odV.verzoeken.length; await slaap(2500);
    controle('… en de app blijft het niet steeds opnieuw proberen', odV.verzoeken.length - n1 <= 2, odV.verzoeken.slice(n1).join(' '));
    await wV.eval('afmelden()'); await stil(30);
    controle('afmelden met een wachtende nieuwere wijziging: eerst de app bijwerken (eigen tekst)', /wacht een wijziging op de nieuwste versie; werk eerst de app bij\. Anders gaat 1 wijziging verloren bij afmelden\./.test((dV.getElementById('m-afmelden') || {}).textContent || ''), (dV.getElementById('m-afmelden') || {}).textContent);
    wV.eval('wachtrij = []'); wV.close();

    const odH = onedrive('actie;Bellen\n');
    const wH = await start(odH); await rust(1500); const dH = wH.document;
    wH.eval('herlaadMetWachtendeWorker = () => { window.__herladen = (window.__herladen || 0) + 1; }');
    wH.__doen.actieOpenen(wH.__doen.acties[0].id); await stil(30);
    dH.getElementById('actieNaam').value = 'Bellen!'; dH.getElementById('actieNaam').dispatchEvent(new wH.Event('input')); await stil(10);
    await wH.eval('herlaadVoorUpdate({ anderVenster: true })'); await stil(30);
    const mh = dH.getElementById('m-herladen');
    controle('ander venster werkte bij, hier een gewijzigd bewerkscherm: niet herladen, melding met Herladen', !wH.eval('window.__herladen') && !!mh && /ander venster/.test(mh.textContent) && !!mh.querySelector('.knop'));
    dH.getElementById('actieDicht').click(); await stil(20);
    const vraag = dH.getElementById('keuze'); if (vraag) [...vraag.querySelectorAll('.knop')][0].click(); await stil(20);
    await wH.eval('herlaadVoorUpdate({ anderVenster: true })'); await rust(1500);
    controle('… zonder wijzigingen: herlaadt mee', wH.eval('window.__herladen') === 1);
    wH.close();

    const odT = onedrive('actie;Schilder bellen\n');
    const wT = await start(odT); await rust(1500); const dT = wT.document;
    controle('lokale backup: knop Uit bestand terugzetten', !!dT.getElementById('btnLokaalTerug') && dT.getElementById('lokaalBestand').accept === '.json,application/json');
    wT.eval('window.__tekst = ' + JSON.stringify(J('actie;Thee\nactie;Koffie\n')));
    wT.eval("lokaalTerugVragen('doen_lokaal_20261128_2010.json', 0, window.__tekst)"); await stil(30);
    const kt = dT.getElementById('keuze');
    controle('terugzetten uit bestand: eerst datum, tijd en wat erin staat', !!kt && /28 nov( 2026)? 20:10 · 2 items\. De huidige stand wordt eerst bewaard\./.test(kt.textContent), kt && kt.textContent);
    [...kt.querySelectorAll('.bewerkknoppen .knop')].pop().click(); await rust(2500);
    controle('… na bevestigen: teruggezet, de huidige stand bewaard, met Ongedaan maken', wT.__doen.acties.map((a) => a.naam).sort().join() === 'Koffie,Thee' && !!odT.bestanden[wT.eval('VOOR_TERUGZETTEN')] && /Ongedaan maken/.test((dT.getElementById('m-terug') || {}).textContent || ''), wT.__doen.acties.map((a) => a.naam).join());
    { const mt = dT.getElementById('m-terug');
      controle('… die melding zoals elke Ongedaan maken: aftelbalkje van 6 s en een vinkje', !!mt && !!mt.querySelector('.knop .aftel') && mt.querySelector('.aftel').style.animationDuration === '6000ms' && !!mt.querySelector('.vinkknop'));
      [...mt.querySelectorAll('.knop')].find((b) => /Ongedaan maken/.test(b.textContent)).click(); await rust(2500);
      controle('… Ongedaan maken: de oude lijst terug, melding "ongedaan gemaakt" (blijft staan)', wT.__doen.acties.map((a) => a.naam).join() === 'Schilder bellen' && !dT.getElementById('m-terug') && /Terugzetten ongedaan gemaakt/.test((dT.getElementById('m-terug-klaar') || {}).textContent || ''), wT.__doen.acties.map((a) => a.naam).join());
      wT.eval("meldingWeg('m-terug-klaar'); teruggezetMelding('28 nov')"); await stil(20);
      dT.querySelector('#m-terug .vinkknop').click(); await stil(20);
      controle('… vinkje: melding weg', !dT.getElementById('m-terug')); }
    wT.eval("lokaalTerugVragen('iets.json', 0, 'geen backup')"); await stil(20);
    controle('geen leesbare backup: melding, niets gevraagd', /geen leesbare backup/.test(dT.getElementById('m-terug').textContent) && !dT.getElementById('keuze'));
    wT.close();

    const odB = onedrive('actie;Schilder bellen\n');
    const wB = await start(odB); await rust(1500);
    odB.netwerkFout = 3;
    wB.__doen.handelen([{ actie: 'zet', soort: 'item', id: wB.__doen.acties[0].id, veld: 'notitie', oud: '', nieuw: 'a' }]); await rust(2500);
    controle('mislukt: daarna wachten (10 s), niet meteen weer', wB.__doen.sync.mislukt >= 1 && wB.eval('terugWacht()') > 5000, wB.__doen.sync.mislukt + ' ' + wB.eval('terugWacht()'));
    const n2 = odB.verzoeken.length; wB.__doen.planSync(0); await slaap(400);
    controle('… een gewone ronde wacht ook', odB.verzoeken.length === n2, odB.verzoeken.slice(n2).join(' '));
    wB.document.dispatchEvent(new wB.Event('visibilitychange')); await slaap(1000);
    controle('… terug in de app: meteen (29 nov)', odB.verzoeken.length > n2, odB.verzoeken.slice(n2).join(' '));
    odB.netwerkFout = 0;
    wB.document.getElementById('btnSyncNu').click(); await rust(2500);
    controle('… Nu synchroniseren: meteen, en gelukt (wachten weer op nul)', /notitie=a/.test(R(odB.bestanden['doen.json'].tekst)) && wB.__doen.sync.mislukt === 0, R(odB.bestanden['doen.json'].tekst));
    (wB.__doen.sync.mislukt = 2, wB.__doen.sync.mislukOp = Date.now());
    controle('… tweede keer mislukt: 30 s', wB.eval('terugWacht()') > 25000 && wB.eval('terugWacht()') <= 30000);
    (wB.__doen.sync.mislukt = 9, wB.__doen.sync.mislukOp = Date.now());
    controle('… hooguit 5 minuten', wB.eval('terugWacht()') > 290000 && wB.eval('terugWacht()') <= 300000);
    wB.__doen.sync.mislukt = 0; wB.close();

    const odN = onedrive('actie;Bellen;datum=2026-W50;herhaal=week\n');
    const wN = await start(odN); await rust(1500); const dN = wN.document;
    wN.__doen.actieOpenen(wN.__doen.acties[0].id); await stil(30);
    const ha = dN.getElementById('herhaalAan');
    controle('Herhalen (1 dec): schakelaar aan bij een herhalende, geen knop Nee', ha.getAttribute('aria-checked') === 'true' && ha.getAttribute('role') === 'switch' && !dN.querySelector('#herhaalSoort [aria-label="Niet herhalen"]') && !dN.getElementById('herhaalVeld').hidden);
    ha.click(); await stil(10);
    controle('Herhalen uit: geen herhaling, de knoppen weg', dN.getElementById('herhaalAan').getAttribute('aria-checked') === 'false' && wN.__doen.bewerkStand.herhaal === '' && dN.getElementById('herhaalVeld').hidden);
    dN.getElementById('herhaalAan').click(); await stil(10);
    controle('weer aan: elke week (past bij een week)', wN.__doen.bewerkStand.herhaal === 'week');
    wN.close();
  }
  if (deel('5z66 stil opnieuw aanmelden (5.1)')) {
    const odS = onedrive('actie;Melk\n');
    const oud = { access: 'a', accessTot: Date.now() + 3600e3, refresh: 'r', aangemeldOp: Date.now() - 21 * 3600e3 };
    const idb1 = new (require('fake-indexeddb').IDBFactory)();
    const w1 = await start(odS, { auth: oud }, idb1); await slaap(400);
    const p1 = await w1.__doen.kvGet('pkce');
    controle('5.1: aanmelding ouder dan 20 uur: bij het starten stil naar Microsoft (prompt=none)', !!p1 && p1.stil === true, JSON.stringify(p1));
    w1.close();
    const w1b = await start(odS, { auth: oud }, idb1); await slaap(400);
    const p1b = await w1b.__doen.kvGet('pkce');
    controle('5.1: net geprobeerd (omleiding kwam niet terug): niet meteen opnieuw (review G)', !!p1b && p1b.state === p1.state, JSON.stringify(p1b));
    w1b.close();
    odS.microsoftWeg = true;
    const w1c = await start(odS, { auth: oud, stilGeprobeerd: 0 }); await slaap(400);
    controle('5.1: Microsoft niet bereikbaar (wifi met inlogpagina): blijft in de app (review G)', !(await w1c.__doen.kvGet('pkce')));
    w1c.close(); odS.microsoftWeg = false;
    const w2 = await start(odS, { auth: oud, stilGeprobeerd: 0, pkce: { verifier: 'v', state: 's1', t: Date.now(), stil: true } }, null, 'https://mv-systems-apps.github.io/doen/doen.html?oud&error=login_required&state=s1');
    await slaap(400);
    const m2 = w2.document.getElementById('m-aanmelden');
    controle('5.1: stil niet gelukt: geen foutmelding, wel de gewone (verloopt over …), en niet meteen opnieuw', !!m2 && /verloopt over/.test(m2.textContent) && !/login_required/.test(m2.textContent) && !!(await w2.__doen.kvGet('stilMislukt')) && !(await w2.__doen.kvGet('pkce')), m2 && m2.textContent);
    w2.close();
    const w3 = await start(odS, { auth: Object.assign({}, oud, { aangemeldOp: Date.now() - 3600e3 }) }); await slaap(400);
    controle('5.1: jonger dan 20 uur: niets', !(await w3.__doen.kvGet('pkce')));
    w3.close();
    /* 6 dec (zoals Thuis): terugkomen na minstens een uur op de achtergrond telt als starten; korter niet. */
    const w4 = await start(odS, { auth: Object.assign({}, oud, { aangemeldOp: Date.now() - 3600e3 }), stilGeprobeerd: 0 }); await slaap(400);
    const d4 = w4.document, zicht = (v) => { Object.defineProperty(d4, 'visibilityState', { configurable: true, get: () => (v ? 'visible' : 'hidden') }); Object.defineProperty(d4, 'hidden', { configurable: true, get: () => !v }); d4.dispatchEvent(new w4.Event('visibilitychange')); };
    await w4.eval("(async () => { const a = Object.assign({}, await kvGet('auth'), { aangemeldOp: Date.now() - 21 * 3600e3 }); await kvSet('auth', a); })()");
    zicht(false); w4.eval('verborgenSinds = Date.now() - 10 * 60 * 1000'); zicht(true); await slaap(400);
    const kort = await w4.__doen.kvGet('pkce');
    zicht(false); w4.eval('verborgenSinds = Date.now() - 3600 * 1000 - 1000'); zicht(true); await slaap(400);
    const lang = await w4.__doen.kvGet('pkce');
    controle('terugkomen na 10 min: niet stil aanmelden; na meer dan een uur weg: wel (prompt=none)', !kort && !!lang && lang.stil === true, JSON.stringify([kort, lang]));
    w4.close();
  }
  if (deel('5z67 netwerkfouten: vastgelopen download, upload gelukt maar antwoord kwijt (3.4)')) {
    const odN = onedrive('actie;Schilder bellen\n');
    const wN = await start(odN); await rust(1500); const dN = wN.document;
    /* 1. De ander schreef iets; bij ons blijft de download hangen: binnen de tijdsgrens een fout, niets kapot. */
    { const j = JSON.parse(odN.bestanden['doen.json'].tekst); j.items.kaa01 = { naam: 'Kaas' }; odN.zet('doen.json', JSON.stringify(j)); }
    odN.hangDownload = true;
    wN.__doen.planSync(0); await rust(11500);
    controle('vastgelopen download: na de tijdsgrens een fout (geen eeuwig "Bezig…"), lijst blijft staan', !wN.__doen.sync.bezig && !!wN.__doen.sync.fout && wN.__doen.acties.some((a) => a.naam === 'Schilder bellen'), wN.__doen.sync.fout);
    wN.__doen.planSync(0, true); await rust(1500);
    controle('volgende ronde (direct; anders na de wachttijd): wel binnen (Kaas van de ander)', wN.__doen.acties.some((a) => a.naam === 'Kaas') && !wN.__doen.sync.fout, wN.__doen.sync.fout);
    /* 2. Afvinken; de upload lukt, het antwoord gaat verloren: de volgende ronde past de wachtrij nog eens toe, zonder dubbel. */
    odN.verliesAntwoord = true;
    wN.eval("(() => { const a = acties.find((x) => x.naam === 'Schilder bellen'); handelen(bouwAfvinken(a, centraalModel.items.get(a.id), tijdstipTekst(new Date()), datumTekst(new Date()), 'h7777')); })()");
    await rust(2600);
    controle('antwoord kwijt: fout, wachtrij blijft (klaar, Archief, en sinds 4 dec de id van de regel)', !!wN.__doen.sync.fout && wN.__doen.wachtrij.length === 3, wN.__doen.sync.fout + ' ' + wN.__doen.wachtrij.length);
    wN.__doen.planSync(0, true); await rust(2000);
    const tk = R(odN.bestanden['doen.json'].tekst);
    controle('volgende ronde: wachtrij leeg, één regel in Archief, gedaan, geen botsing', wN.__doen.wachtrij.length === 0 && (tk.match(/^archief;/gm) || []).length === 1 && /^actie;Schilder bellen;klaar=\d{4}-\d\d-\d\dT\d\d:\d\d;archief=h7777$/m.test(tk) && !dN.querySelector('#meldingen [id^="m-botsing"]'), tk);
    wN.close();
  }
  if (deel('5z59 starten en terugkomen: niet onnodig tekenen (2.6)')) {
    const odS = onedrive('actie;Melk\n');
    const wS = await start(odS, { auth: { access: 'a', accessTot: Date.now() + 3600e3, refresh: 'r', aangemeldOp: Date.now() } }); await rust(1500);
    wS.eval("window.__n = 0; const o = tekenLijsten; tekenLijsten = (...x) => { window.__n++; return o(...x); }");
    await wS.eval('toonStatus()'); await stil(20);
    controle('toonStatus zonder verandering in koppelen: Doen niet opnieuw getekend (2.6)', wS.eval('window.__n') === 0, wS.eval('window.__n'));
    await wS.eval("kvDel('auth').then(() => toonStatus())"); await stil(30);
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
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: 'k1111', id: 'h0001', velden: { naam: 'Kraan repareren' } }]); await rust(2500);
    const mapStand = od.bestanden['doen_k1111.json'] && JSON.parse(od.bestanden['doen_k1111.json'].tekst);
    controle('een handeling voor een map: doen_<id>.json aangemaakt met de map bovenaan en het item; doen.json niet geschreven', !!mapStand && mapStand.map.id === 'k1111' && mapStand.map.naam === 'Huis' && !!mapStand.items.h0001 && od.bestanden['doen.json'].tekst === centraalVoor && w.__doen.wachtrij.length === 0, JSON.stringify(mapStand));
    controle('… met een eigen kopie op dit apparaat (kopie_k1111) en een eigen model', !!(await w.__doen.kvLees('kopie_k1111')) && w.__doen.modelVan('k1111').items.has('h0001') && !w.__doen.model.items.has('h0001'));
    controle('… en een dagbackup per bestand (backups/doen_k1111_backup_…), onthouden per bestand', Object.keys(od.bestanden).some((n) => /^backups\/doen_k1111_backup_\d{8}\.json$/.test(n)) && typeof (await w.__doen.kvLees('backupDag')) === 'object', Object.keys(od.bestanden).join());
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'h0002', velden: { naam: 'Centraal erbij' } }, { actie: 'zet', soort: 'item', b: 'k1111', id: 'h0001', veld: 'notitie', oud: '', nieuw: 'lekt' }]); await rust(2500);
    controle('handelingen voor twee bestanden in één ronde: elk in zijn eigen bestand', !!JSON.parse(od.bestanden['doen.json'].tekst).items.h0002 && JSON.parse(od.bestanden['doen_k1111.json'].tekst).items.h0001.notitie === 'lekt' && !JSON.parse(od.bestanden['doen.json'].tekst).items.h0001);
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: 'k9999', id: 'h0003', velden: { naam: 'Nergens' } }]); await rust(2500);
    controle('een map die doen.json niet kent: geen bestand, niet doorgevoerd (melding), wachtrij leeg', !od.bestanden['doen_k9999.json'] && w.__doen.wachtrij.length === 0 && [...w.document.querySelectorAll('#meldingen .melding')].some((m) => /Niet doorgevoerd/.test(m.textContent)));
    /* Onleesbaar mapbestand: melding voor dat bestand; doen.json gaat gewoon door. */
    od.zet('doen_k1111.json', '{"versie": "kapot');
    w.__doen.handelen([{ actie: 'zet', soort: 'item', b: 'k1111', id: 'h0001', veld: 'notitie', oud: 'lekt', nieuw: 'lekt erg' }, { actie: 'nieuw', soort: 'item', id: 'h0004', velden: { naam: 'Toch door' } }]); await rust(2500);
    controle('onleesbaar mapbestand: eigen melding, de rest gaat door; de wijziging voor dat bestand blijft wachten', !!w.document.getElementById('m-bestand-k1111') && /doen_k1111\.json/.test(w.document.getElementById('m-bestand-k1111').textContent) && !!JSON.parse(od.bestanden['doen.json'].tekst).items.h0004 && w.__doen.wachtrij.length === 1 && w.eval("doelVan(wachtrij[0])") === 'k1111', JSON.stringify(w.__doen.wachtrij));
    od.zet('doen_k1111.json', JSON.stringify({ versie: fmt, map: { id: 'k1111', naam: 'Huis' }, items: { h0001: { naam: 'Kraan repareren', notitie: 'lekt' } } }));
    w.__doen.planSync(0, true); await rust(2500);
    controle('weer leesbaar: de wachtende wijziging alsnog erin, melding weg', JSON.parse(od.bestanden['doen_k1111.json'].tekst).items.h0001.notitie === 'lekt erg' && !w.document.getElementById('m-bestand-k1111') && w.__doen.wachtrij.length === 0);
    /* De gekozen map hoort altijd bij de ronde, ook zonder eigen wijzigingen; een andere map niet. */
    od.zet('doen_k2222.json', JSON.stringify({ versie: fmt, map: { id: 'k2222', naam: 'Werk' }, items: { w0001: { naam: 'Mail' } } }));
    const n0 = od.verzoeken.length;
    w.__doen.planSync(0, true); await rust(1500);
    controle('een map die niet gekozen is en geen wijzigingen heeft: niet gelezen', !od.verzoeken.slice(n0).some((v) => /doen_k2222/.test(v)) && !w.__doen.modelVan('k2222'));
    w.eval("gekozen = 'k2222'; planSync(0, true)"); await rust(1500);
    controle('de gekozen map: wel gelezen, met een eigen kopie', !!w.__doen.modelVan('k2222') && w.__doen.modelVan('k2222').items.has('w0001') && !!(await w.__doen.kvLees('kopie_k2222')));
    const id2 = w.eval('nieuweId()');
    controle('een nieuwe id is uniek over alle bestanden', !['a0001', 'h0001', 'h0002', 'h0004', 'w0001'].includes(id2) && /^[a-z0-9]{5}$/.test(id2));
    w.close();
    /* Opnieuw openen, offline: de mapbestanden staan er meteen (uit de kopieën). */
    const echt = od.fetch; od.fetch = async () => { throw new TypeError('Failed to fetch'); };
    const w2 = await start(od, null, idb); await slaap(300);
    controle('opnieuw openen (offline): de kopieën van de mapbestanden zijn er meteen', !!w2.__doen.modelVan('k1111') && w2.__doen.modelVan('k1111').items.get('h0001').notitie === 'lekt erg' && !!w2.__doen.modelVan('k2222'));
    od.fetch = echt;
    await w2.eval('afmelden()'); await slaap(200);
    controle('afmelden: ook de kopieën van de mapbestanden weg', (await w2.eval("kvSleutels('kopie')")).length === 0, JSON.stringify(await w2.eval("kvSleutels('kopie')")));
    w2.close();
  }
  if (deel('5zA1 twee vensters: de opgeslagen wachtrij is de waarheid (review 30 nov middag, punt 1-3)')) {
    /* 1. Een venster verstuurt later niet zijn oude wachtrij opnieuw (een verwijderd item komt niet terug). */
    { const od = onedrive('actie;Schilder bellen\n');
      const idb = new (require('fake-indexeddb').IDBFactory)();
      let bUit = false;
      const odB = { fetch: async (u, i) => { if (bUit && !/download\.test|oauth|openid/.test(u)) throw new TypeError('Failed to fetch'); return od.fetch(u, i); } };
      const A = await start(od, null, idb); const B = await start(odB, null, idb); await rust(2500);
      const voeg = async (w, n) => { const i = w.document.getElementById('doenTekst'); i.value = n; i.dispatchEvent(new w.Event('input')); w.document.defaultView.__doen.actieToevoegen(); await slaap(300); };
      const namen = () => R(od.bestanden['doen.json'].tekst).split('\n').filter((x) => x.startsWith('actie')).map((x) => x.split(';')[1]).sort().join();
      bUit = true;
      await voeg(B, 'Kaas'); await slaap(2500); await rust(3000);
      bUit = false;
      await voeg(A, 'Appels'); await rust(4000);
      controle('A neemt de wijziging van B mee en verstuurt beide', namen() === 'Appels,Kaas,Schilder bellen', namen());
      const kaas = (A.__doen.acties.find((x) => x.naam === 'Kaas') || {}).id;
      A.__doen.handelen([{ actie: 'weg', soort: 'item', id: kaas }]); await rust(4000);
      { B.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'v1111', velden: { naam: 'Iets in B' } }]); await slaap(300);
        const op = await A.__doen.kvLees('wachtrij');
        controle('B slaat op met zijn oude geheugen: Kaas komt niet terug in de opgeslagen wachtrij', !op.some((h) => h.actie === 'nieuw' && h.velden && h.velden.naam === 'Kaas') && op.some((h) => h.id === 'v1111'), JSON.stringify(op.map((h) => h.actie + ':' + (h.velden ? h.velden.naam : h.id))));
      }
      B.__doen.planSync(0, true); await rust(4000);
      controle('B verstuurt zijn oude wachtrij niet opnieuw: Kaas blijft weg', namen() === 'Appels,Iets in B,Schilder bellen' && B.__doen.wachtrij.length === 0, namen());
      /* 2. Wat een ander venster opsloeg, staat meteen in beeld bij de volgende opslag hier (review A2). */
      B.eval('planSync = () => {}'); A.eval('planSync = () => {}');
      A.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'v2222', velden: { naam: 'Van A' } }]); await slaap(200);
      B.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'v3333', velden: { naam: 'Van B' } }]); await slaap(300);
      controle('B neemt de wijziging van A over en toont hem meteen', B.__doen.acties.some((x) => x.naam === 'Van A') && !!B.document.querySelector('#doenLijst .actierij[data-id="v2222"]'));
      A.close(); B.close(); vensters.length = 0; }
    /* 3. De aanvulling van elders bij verplaatsen gaat niet verloren als een ander venster tijdens de ronde opslaat (A3). */
    { const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
      const bestand = (od, b) => JSON.parse(od.bestanden['doen_' + b + '.json'].tekst);
      const zetServer = (od, b, f) => { const j = bestand(od, b); f(j); od.zet('doen_' + b + '.json', JSON.stringify(j)); };
      const od = onedrive('actie;Los\n');
      const echt = od.fetch; const net = { uit: false, haak: null };
      od.fetch = async (u, i) => { if (net.uit) throw new TypeError('Failed to fetch'); if (net.haak) net.haak(u, i || {}); return echt(u, i); };
      const idb = new (require('fake-indexeddb').IDBFactory)();
      const w = await start(od, null, idb); await rust(1500); const d = w.document;
      const huis = await plus(w, 'Huis'), werk = await plus(w, 'Werk');
      w.__doen.kiesMap(werk); await rust(2000); w.__doen.kiesMap(huis); await rust(2000);
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'f1111', velden: { naam: 'Offerte', notitie: 'versie 1' } }], huis)); await rust(2500);
      const B = await start(od, null, idb); await rust(2000);
      net.uit = true; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
      w.__doen.actieOpenen('f1111'); await stil(50); w.__doen.bewerkStand.map = werk; d.getElementById('actieOpslaan').click(); await slaap(200);
      zetServer(od, huis, (j) => { j.items.f1111.notitie = 'versie 1, aangevuld op de telefoon'; });
      const huisId = od.bestanden['doen_' + huis + '.json'].id;
      let gedaan = false;
      net.haak = (u, i) => { if (!gedaan && i.method === 'PUT' && u.indexOf(huisId) !== -1) { gedaan = true; B.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'z1111', velden: { naam: 'Iets in B' } }]); } };
      net.uit = false; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
      w.__doen.planSync(0, true); await rust(4000); await rust(4000); await rust(4000);
      const f = bestand(od, werk).items.f1111;
      controle('verplaatst terwijl een ander venster opslaat: de aanvulling van elders gaat mee naar Werk', gedaan && !!f && /telefoon/.test(f.notitie) && !bestand(od, huis).items.f1111, JSON.stringify(f));
      controle('… en de wijziging van het andere venster komt ook aan', !!JSON.parse(od.bestanden['doen.json'].tekst).items.z1111);
      w.close(); B.close(); vensters.length = 0; }
    /* 4. Ongedaan maken van map verwijderen geldt ook in het andere venster. */
    { const od = onedrive('actie;Los\n');
      const idb = new (require('fake-indexeddb').IDBFactory)();
      const A = await start(od, null, idb); await rust(1500); const d = A.document;
      d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new A.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
      const huis = A.__doen.mapLijst().find((c) => c.naam === 'Huis').id;
      const B = await start(od, null, idb); await rust(2000);
      await A.__doen.mapVerwijderen(huis); await rust(1500); await slaap(200);
      const ja = [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen'); if (ja) ja.click(); await slaap(200);
      B.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'y1111', velden: { naam: 'B leert de wachtrij' } }]); await slaap(300);
      const knop = [...d.querySelectorAll('#meldingen .melding .knop')].find((b) => b.textContent === 'Ongedaan maken');
      if (knop) knop.click(); await slaap(200);
      await slaap(7000); B.__doen.planSync(0, true); await rust(4000); A.__doen.planSync(0, true); await rust(4000);
      controle('Ongedaan maken in A: B verwijdert de map later niet alsnog', !!knop && !!od.bestanden['doen_' + huis + '.json'] && !!JSON.parse(od.bestanden['doen.json'].tekst).mappen[huis] && !B.__doen.wachtrij.some((h) => h.actie === 'bestandWeg'));
      A.close(); B.close(); vensters.length = 0; }
  }
  if (deel('5zA7 een map die lang niet gewijzigd is: geen klokmelding, geen extra schrijfactie (review 30 nov middag, punt 7)')) {
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500);
    const oud = await plus(w, 'Oud');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'o1111', velden: { naam: 'Oude zaak' } }], oud)); await rust(2500);
    w.close(); vensters.length = 0;
    od.bestanden['doen_' + oud + '.json'].gewijzigd = new Date(Date.now() - 40 * 864e5).toISOString();
    const w2 = await start(od); await rust(2000); const d2 = w2.document;
    const puts0 = od.verzoeken.filter((x) => /^PUT/.test(x) && x.indexOf(od.bestanden['doen_' + oud + '.json'].id) !== -1).length;
    w2.__doen.kiesMap(oud); await rust(3000);
    const v = d2.getElementById('doenTekst'); v.value = '/oude'; v.dispatchEvent(new w2.Event('input')); await rust(3000);
    const puts = od.verzoeken.filter((x) => /^PUT/.test(x) && x.indexOf(od.bestanden['doen_' + oud + '.json'].id) !== -1).length - puts0;
    controle('oude map lezen (kiezen en /): geen klokmelding en geen schrijfactie in dat bestand', !d2.getElementById('m-klok') && puts === 0, (d2.getElementById('m-klok') ? 'melding ' : '') + puts);
  }
  if (deel('5zA9 wachten op een ronde die ná het verzoek begint (review 30 nov middag, punt 9)')) {
    const od = onedrive('actie;Los\n');
    const echt = od.fetch; let traag = false;
    const lezen = []; // wanneer doen.json gelezen werd (bij het begin van het verzoek)
    od.fetch = async (u, i) => { if (/approot:\/doen\.json|items\/id-doen\.json/.test(u) && !(i && i.method)) { lezen.push(Date.now()); if (traag) await new Promise((r) => setTimeout(r, 1500)); } return echt(u, i); };
    const w = await start(od); await rust(2000);
    traag = true;
    w.__doen.planSync(0, true); await slaap(400);
    const bezig = w.__doen.sync.bezig;
    const t0 = Date.now();
    const klaar = await w.eval('wachtOpRonde(15000)');
    traag = false;
    const erna = lezen.filter((t) => t > t0);
    controle('liep er al een ronde: wachten tot een nieuwe ronde (die doen.json opnieuw leest) klaar is', bezig && klaar && erna.length >= 1, (bezig ? 'bezig ' : '') + erna.length);
  }
  if (deel('5zAA klokverschil: een terugverplaatsing blijft staan (review 30 nov middag, punt 10)')) {
    for (const eerstAnders of [false, true]) {
      const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
      const od = onedrive('actie;Los\n');
      const L = await start(od, null, new (require('fake-indexeddb').IDBFactory)()); await rust(2000);
      const huis = await plus(L, 'Huis'), werk = await plus(L, 'Werk');
      L.__doen.kiesMap(werk); await rust(2000); L.__doen.kiesMap(huis); await rust(2000);
      L.__doen.handelen(L.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'x1111', velden: { naam: 'Kraan' } }], huis)); await rust(2500);
      /* T: de klok loopt 5 minuten voor. */
      const T = await start({ fetch: (...a) => od.fetch(...a), klokVoor: 5 * 60000 }, null, new (require('fake-indexeddb').IDBFactory)());
      await rust(2000);
      T.__doen.kiesMap(werk); await rust(2000); T.__doen.kiesMap(huis); await rust(2500);
      /* Eerst iets anders (dan meet T zijn klokverschil); de verplaatsing daarna krijgt meteen de goede tijd. Of de
         verplaatsing is het eerste: dan meet de ronde eerst en corrigeert de tijd. */
      if (eerstAnders) {
        T.__doen.handelen(T.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'x1111', veld: 'notitie', oud: '', nieuw: 'lekt' }], huis)); await rust(4000);
        controle('T heeft zijn klokverschil gemeten (ongeveer 5 minuten)', Math.abs(T.eval('scheefNu()') - 300000) < 20000, String(T.eval('scheefNu()')));
      }
      T.__doen.actieOpenen('x1111'); await stil(50); T.__doen.bewerkStand.map = werk; T.document.getElementById('actieOpslaan').click(); await slaap(200); await rust(4000); await rust(4000);
      const waar = () => [huis, werk].filter((b) => JSON.parse(od.bestanden['doen_' + b + '.json'].tekst).items.x1111).map((b) => (b === huis ? 'Huis' : 'Werk')).join();
      const naHeen = waar();
      L.__doen.planSync(0, true); await rust(3000); L.__doen.kiesMap(werk); await rust(3000);
      L.__doen.actieOpenen('x1111'); await stil(50); L.__doen.bewerkStand.map = huis; L.document.getElementById('actieOpslaan').click(); await slaap(200); await rust(4000); await rust(4000);
      T.__doen.planSync(0, true); await rust(4000); L.__doen.planSync(0, true); await rust(4000);
      controle('T (klok 5 min voor) verplaatst naar Werk' + (eerstAnders ? '' : ' (als eerste wijziging)') + ', L zet hem daarna terug: Kraan staat in Huis, één keer', naHeen === 'Werk' && waar() === 'Huis', naHeen + ' -> ' + waar());

      L.close(); T.close(); vensters.length = 0;
    }
  }
  /* 5zC4. Review techniek punt 9: na de klokmeting (eerste wijziging op een apparaat zonder gemeten klokverschil)
     wordt opnieuw opgehaald: één meting en één echte schrijfactie, geen botsing, en de tijd gecorrigeerd. */
  if (deel('5zC4 klokmeting: daarna opnieuw ophalen, geen botsing (5 dec)')) {
    const od = onedrive('actie;Los\n');
    const T = await start({ fetch: (...a) => od.fetch(...a), klokVoor: 5 * 60000 }, null, new (require('fake-indexeddb').IDBFactory)());
    await rust(2500);
    const los = T.__doen.acties.find((a) => a.naam === 'Los');
    controle('nieuw apparaat: nog geen klokverschil gemeten', !!los && T.eval('scheefNu()') === null, String(T.eval('scheefNu()')));
    const puts0 = od.puts, verzoeken0 = od.verzoeken.length;
    T.__doen.handelen([{ actie: 'zet', soort: 'item', id: los.id, veld: 'notitie', oud: '', nieuw: 'om tien uur' }]); await rust(4000);
    const puts = od.puts - puts0, json = JSON.parse(od.bestanden['doen.json'].tekst), it = Object.values(json.items).find((x) => x.naam === 'Los');
    const gew = it && /notitie=(\d{4}-\d\d-\d\dT\d\d:\d\d)/.exec(it.gew || ''), afwijking = gew ? Math.abs(Date.parse(gew[1] + 'Z') - Date.now()) : null;
    const klokPuts = od.verzoeken.slice(verzoeken0).filter((v) => /^PUT .*approot:\/doen-klok\.json/.test(v)).length;
    /* Sinds 6 dec meet de app met een eigen klein bestand (doen-klok.json), niet door doen.json nog eens te schrijven. */
    controle('eerste wijziging: één meting (doen-klok.json) en één echte schrijfactie in doen.json, geen botsing', puts === 1 && klokPuts === 1 && it.notitie === 'om tien uur', 'puts=' + puts + ' ' + od.verzoeken.slice(verzoeken0).join(' | '));
    controle('klokverschil gemeten (ongeveer 5 min) en de tijd van de wijziging gecorrigeerd (niet 5 min vooruit)', Math.abs(T.eval('scheefNu()') - 300000) < 20000 && afwijking !== null && afwijking < 120000, String(T.eval('scheefNu()')) + ' gew=' + (it && it.gew) + ' afwijking=' + afwijking);
    T.close(); vensters.length = 0;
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
    controle('de eerste keer: ook de niet gekozen mappen opgehaald', od.verzoeken.some((x) => /doen_c1111/.test(x)) && od.verzoeken.some((x) => /doen_c2222/.test(x)) && !!w.__doen.kopieVan('c2222'));
    controle('een map in het huidige formaat: niet opnieuw geschreven', od.bestanden['doen_c2222.json'].eTag === eWerk);
    controle('onthouden per apparaat', (await w.__doen.kvGet('formaatNagekeken')) === w.eval('NAGEKEKEN'));
    controle('een map zonder bestand: bij het langslopen niet aangemaakt', !od.bestanden['doen_c3333.json']);
    controle('notitie met een oud klaar-moment: in OneDrive weer open (bestand herschreven)', !JSON.parse(od.bestanden['doen_c1111.json'].tekst).items.n1111.klaar && !!JSON.parse(od.bestanden['doen_c1111.json'].tekst).items.n1111, od.bestanden['doen_c1111.json'].tekst.slice(0, 300));
    od.verzoeken.length = 0; w.__doen.planSync(0, true); await rust(2000);
    controle('daarna niet meer alle mappen langs', !od.verzoeken.some((x) => /doen_c(1111|2222)/.test(x)), od.verzoeken.join(' | '));
    /* Een apparaat dat vóór de notitieschoonmaak al langsliep (stempel = FORMAAT): nog één keer langs. */
    od.zet('doen_c1111.json', JSON.stringify({ versie: F, instellingen: {}, map: { id: 'c1111', naam: 'Huis' }, lijsten: [], items: { a1111: { naam: 'Kraan' }, n1111: { naam: 'Maten', soort: 'notitie', klaar: '2025-05-01T10:00' } }, archief: {} }));
    await w.eval("kvSet('formaatNagekeken', FORMAAT)"); w.__doen.sync.omzetten = null; w.__doen.planSync(0, true); await rust(2500);
    controle('al eerder langsgelopen (stempel van vóór 2 dec avond): nog één keer, de notitie weer open', !JSON.parse(od.bestanden['doen_c1111.json'].tekst).items.n1111.klaar && (await w.__doen.kvGet('formaatNagekeken')) === w.eval('NAGEKEKEN'));
    w.close();
  }
  if (deel('5zB4 review 3 dec: herladen na een update overschrijft de wachtrij van een ander venster niet')) {
    const od = onedrive('actie;Schilder bellen\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const A = await start(od, null, idb); const B = await start(od, null, idb); await slaap(1500);
    const i = A.document.getElementById('doenTekst'); i.value = 'Appels'; i.dispatchEvent(new A.Event('input')); A.__doen.actieToevoegen(); await stil(100);
    B.eval('herlaadMetWachtendeWorker = () => {}'); await B.eval('herlaadVoorUpdate({ anderVenster: true })'); await stil(100);
    A.close(); B.close(); // A herlaadde ook, vóór zijn ronde: zijn geheugen is weg
    const C = await start(od, null, idb); await rust(2500);
    const namen = R(od.bestanden['doen.json'].tekst).split('\n').filter((x) => x.startsWith('actie')).map((x) => x.split(';')[1]).sort().join();
    controle('herladen in venster B bewaart de wachtrij samengevoegd: Appels uit venster A gaat niet verloren', namen === 'Appels,Schilder bellen', namen);
    C.close();
  }
  /* Vensters geven elkaar een seintje na elke opslag (5zB9). Mist een venster dat (bijvoorbeeld omdat het sliep), dan mag er nog steeds niets
     verloren gaan of terugkomen: dat bewaakt de opgeslagen wachtrij zelf. Hier luistert geen van beide naar het seintje. */
  if (deel('5zGP twee vensters die het seintje missen: niets verloren, niets terug, en meteen in beeld')) {
    const od = onedrive('actie;Schilder bellen\n'), idb = new (require('fake-indexeddb').IDBFactory)(), A = await start(od, null, idb), B = await start(od, null, idb); await rust(2500);
    for (const w of [A, B]) w.eval('window.__plan = planSync; planSync = () => {}; standNagaan = async () => false; herlaadMetWachtendeWorker = () => {};');
    const nieuw = (w, id, naam) => w.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id, velden: { naam } }]), op = async () => (await A.__doen.kvLees('wachtrij')).map((h) => h.id).sort().join(), inB = (id) => !!B.document.querySelector('#doenLijst .actierij[data-id="' + id + '"]');
    await nieuw(A, 'v0001', 'Van A'); controle('vooraf: B weet nog van niets', !B.__doen.wachtrij.length && !inB('v0001'));
    controle('elke nieuwe wijziging draagt het formaat van de gegevens', A.__doen.wachtrij.length === 1 && A.__doen.wachtrij[0].fv === FORMAAT, JSON.stringify(A.__doen.wachtrij));
    await nieuw(B, 'v0002', 'Van B'); controle('B bewaart: wat A bewaarde blijft staan', await op() === 'v0001,v0002', await op()); controle('en B toont het meteen', inB('v0001'));
    await A.eval("uitWachtrij((h) => h.id === 'v0001'); bewaar('wachtrij', wachtrij)"); await nieuw(B, 'v0003', 'Nog een van B'); controle('A haalde een wijziging eruit: B bewaart hem niet opnieuw', !/v0001/.test(await op()) && /v0003/.test(await op()), await op());
    await nieuw(A, 'v0004', 'Vlak voor herladen'); await B.eval('herlaadVoorUpdate({ anderVenster: true })'); controle('B herlaadt na een update: wat A net bewaarde blijft staan', /v0004/.test(await op()), await op());
    await nieuw(A, 'v0005', 'Vlak voor de ronde'); controle('vooraf: B kent de laatste van A niet', !B.__doen.wachtrij.some((h) => h.id === 'v0005')); await B.eval('syncRonde()'); await rust(1500);
    controle('B synchroniseert: wat A bewaarde gaat mee, en staat in beeld', /Vlak voor de ronde/.test(od.bestanden['doen.json'].tekst) && inB('v0005'), od.bestanden['doen.json'].tekst.slice(0, 200)); A.close(); B.close(); vensters.length = 0;
  }
  if (deel('5zB9 twee vensters in beeld: een opslag in het ene venster staat meteen in het andere (3 dec)')) {
    const od = onedrive('actie;Schilder bellen\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const A = await start(od, null, idb); const B = await start(od, null, idb); await rust(2500);
    const i = A.document.getElementById('doenTekst'); i.value = 'Appels'; i.dispatchEvent(new A.Event('input')); A.__doen.actieToevoegen(); await slaap(500);
    const inB = () => B.__doen.acties.some((a) => a.naam === 'Appels') && !![...B.document.querySelectorAll('#doenLijst .actierij .nm')].find((x) => x.firstChild.textContent === 'Appels');
    controle('venster B toont Appels binnen een halve seconde, zonder eerst uit beeld te gaan', inB());
    A.close(); B.close();
  }
  if (deel('5zBB terug in de app binnen 30 s na een geslaagde ronde: geen nieuwe ronde (3 dec)')) {
    const od = onedrive('actie;Bellen\n');
    const w = await start(od); await rust(2500);
    const n0 = od.verzoeken.length;
    w.document.dispatchEvent(new w.Event('visibilitychange')); await slaap(800);
    controle('net gesynchroniseerd en niets klaar: terugkomen haalt niets op', od.verzoeken.length === n0, od.verzoeken.slice(n0).join(' '));
    { const n = od.verzoeken.length; w.dispatchEvent(new w.Event('online')); await slaap(800);
      controle('net gesynchroniseerd: "weer online" (na de achtergrond vaak meteen) haalt ook niets op', od.verzoeken.length === n, od.verzoeken.slice(n).join(' ')); }
    { const n = od.verzoeken.length; w.eval('vasteRonde()'); await slaap(800);
      controle('net gesynchroniseerd: de vaste ronde (na de achtergrond vaak meteen achterstallig) haalt ook niets op', od.verzoeken.length === n); }
    { w.__doen.sync.offline = true; const n = od.verzoeken.length; w.dispatchEvent(new w.Event('online')); await rust(2500);
      controle('was echt offline: weer online synchroniseert wel', od.verzoeken.length > n); }
    w.__doen.sync.laatst = Date.now() - 31000; const n1 = od.verzoeken.length;
    w.document.dispatchEvent(new w.Event('visibilitychange')); await rust(2500);
    controle('langer dan 30 s geleden: terugkomen synchroniseert wel', od.verzoeken.length > n1);
    w.close();
  }
  /* 5zBM. Verloren antwoord met een wijziging van een ander apparaat ertussen (4 dec): die blijft staan, geen botsing. */
  /* 5zBU. Botsingsmeldingen (review 5 dec, punt 2): één per item en veld, bewaard tot je tikt (ook na afsluiten); verloor
     jouw oudere tekst van een latere wijziging, dan "Toch mijn versie"; andere velden stil; het logboek met regeleindes. */
  if (deel('5zBU botsingsmeldingen per item en veld, bewaard na afsluiten (5 dec)')) {
    const fakeIdb = require('fake-indexeddb'); const idb = new fakeIdb.IDBFactory();
    const od = onedrive('actie;Fiets kopen\n');
    const w = await start(od, undefined, idb); await rust(1500); const d = w.document;
    const id = w.__doen.acties.find((a) => a.naam === 'Fiets kopen').id;
    /* Zoals na een ronde: de latere versie (van het andere apparaat) staat in het bestand. */
    w.__doen.handelen([{ actie: 'zet', soort: 'item', id, veld: 'notitie', oud: '', nieuw: 'Blauw model' }]); await rust(1500);
    const res = JSON.stringify([
      { status: 'vervallen', reden: 'later-gewijzigd', vorige: 'Blauw model', h: { actie: 'zet', soort: 'item', id, veld: 'notitie', oud: '', nieuw: 'Rood\nmodel', b: '' } },
      { status: 'vervallen', reden: 'later-gewijzigd', vorige: '2026-12-10', h: { actie: 'zet', soort: 'item', id, veld: 'datum', oud: '', nieuw: '2026-12-09', b: '' } },
      { status: 'botsing', vorige: 'Fiets', h: { actie: 'zet', soort: 'item', id, veld: 'naam', oud: 'Fiets', nieuw: 'Fiets kopen', b: '' } },
      { status: 'botsing', vorige: '1', h: { actie: 'zet', soort: 'item', id, veld: 'uitgesteld', oud: '', nieuw: '2026-12-20', b: '' } }]);
    w.eval('meldResultaten(' + res + ')'); await stil(80);
    const ids = (dd) => [...dd.querySelectorAll('#meldingen .melding')].map((m) => m.id).sort().join(' ');
    const knoppen = (dd, m) => [...dd.getElementById(m).querySelectorAll('.knop')].map((b) => b.textContent).join('|');
    const mn = 'm-botsing-' + id + '-notitie', ma = 'm-botsing-' + id + '-naam';
    controle('botsing: een melding per item en veld (tekst), geen voor de datum en geen algemene "later gewijzigd"', ids(d) === [ma, mn].sort().join(' '), ids(d));
    controle('botsing: jouw oudere tekst verloor: "is later op een ander apparaat gewijzigd" met Toch mijn versie',
      /is later op een ander apparaat gewijzigd\. Jouw versie is niet doorgevoerd: "Rood model"\./.test(d.getElementById(mn).textContent) && knoppen(d, mn) === 'Toch mijn versie|Sluiten', d.getElementById(mn).textContent);
    controle('botsing: jouw versie won: Andere terugzetten (zoals altijd)', /Jouw versie staat erin; de andere was: "Fiets"\./.test(d.getElementById(ma).textContent) && knoppen(d, ma) === 'Andere terugzetten|Sluiten');
    const log = ((await w.__doen.kvGet('logboek')) || []).join('\n');
    controle('botsing (11 dec): jouw markering won (uitstellen): geen melding, wel een regel in het logboek', !d.getElementById('m-botsing-' + id + '-wacht') && /was intussen ook gewijzigd; de andere versie was: /.test(log), log.slice(-300));
    controle('botsing: het logboek met regeleindes; de datum stil, alleen in het logboek', log.includes('"Rood\nmodel"') && /jouw datum is niet doorgevoerd/.test(log), log.slice(-400));
    w.close();
    const w2 = await start(od, undefined, idb); await rust(1500); const d2 = w2.document;
    controle('botsing: na afsluiten en opnieuw starten staan de meldingen er nog', ids(d2) === [ma, mn].sort().join(' '), ids(d2));
    [...d2.getElementById(mn).querySelectorAll('.knop')][0].click(); await rust(1500);
    controle('botsing: Toch mijn versie zet jouw tekst (in de juiste map) en de melding blijft weg',
      w2.__doen.acties.find((a) => a.id === id).notitie === 'Rood\nmodel' && !d2.getElementById(mn) && ((await w2.__doen.kvGet('botsingen')) || []).map((e) => e.id).join() === ma, JSON.stringify(w2.__doen.acties.find((a) => a.id === id).notitie) + ' ' + !!d2.getElementById(mn) + ' ' + JSON.stringify(await w2.__doen.kvGet('botsingen')));
    [...d2.getElementById(ma).querySelectorAll('.knop')][1].click(); await stil(60);
    controle('botsing: Sluiten haalt hem ook uit de opslag', !d2.getElementById(ma) && ((await w2.__doen.kvGet('botsingen')) || []).length === 0, !!d2.getElementById(ma) + ' ' + JSON.stringify(await w2.__doen.kvGet('botsingen')));
    w2.close();
  }
  /* 5zBV. Mapmodellen pas bij gebruik (ontwerp §7, review 5 dec punt 3): bij de start alleen de gekozen map; zoeken met /
     leest alles in en laat het daarna weer los; een opslag in een ander venster leest een ongewijzigde map niet opnieuw in. */
  if (deel('5zBV mapmodellen pas bij gebruik; na zoeken met / weer los (5 dec)')) {
    const od = onedrive(null);
    const fmt = /const FORMAAT = '([^']+)'/.exec(html)[1];
    od.zet('doen.json', JSON.stringify({ versie: fmt, instellingen: {}, mappen: { k1111: { naam: 'Huis' }, k2222: { naam: 'Werk' }, k3333: { naam: 'Club' } }, items: { a0001: { naam: 'Los' } } }));
    for (const [b, n, it] of [['k1111', 'Huis', { h1111: { naam: 'Kraan repareren' } }], ['k2222', 'Werk', { w2222: { naam: 'Kraan bestellen' } }], ['k3333', 'Club', { c3333: { naam: 'Contributie' } }]])
      od.zet('doen_' + b + '.json', JSON.stringify({ versie: fmt, map: { id: b, naam: n }, items: it }));
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500);
    for (const b of ['k1111', 'k2222', 'k3333']) { w.eval("gekozen = '" + b + "'; keuzeBewaren('gekozen'); planSync(0, true)"); await rust(1500); }
    w.close();
    const w2 = await start(od, null, idb); await rust(1500); const d2 = w2.document;
    const geladen = () => Array.from(w2.__doen.modellen.keys()).sort().join();
    controle('start: drie kopieën op dit apparaat, alleen de gekozen map ingelezen', w2.__doen.gekozen === 'k3333' && w2.__doen.kopieen.size === 3 && geladen() === 'k3333', w2.__doen.gekozen + ' ' + geladen());
    controle('een item zoeken op id leest alleen de map waarin de id staat', w2.eval("mappenMet('h1111').join()") === 'k1111' && geladen() === 'k1111,k3333', geladen());
    controle('een nieuwe id botst ook niet met een map die nog tekst is', w2.eval("(() => { const echt = crypto.getRandomValues; let n = 0; crypto.getRandomValues = (a) => { n++; return n === 1 ? a.map((x, i) => [119, 50, 50, 50, 50][i] % 256) : echt.call(crypto, a); }; const id = nieuweId(); crypto.getRandomValues = echt; return id !== 'w2222'; })()"));
    d2.getElementById('tab-doen').click(); await stil(30);
    const vak = d2.getElementById('doenTekst'); vak.value = '/kraan'; vak.dispatchEvent(new w2.Event('input')); await rust(1500);
    controle('zoeken met /: alle mappen ingelezen, treffers uit Huis en Werk', geladen() === 'k1111,k2222,k3333' && /Kraan repareren/.test(d2.getElementById('doenLijst').textContent) && /Kraan bestellen/.test(d2.getElementById('doenLijst').textContent), geladen());
    vak.value = ''; vak.dispatchEvent(new w2.Event('input')); await stil(60);
    controle('zoeken klaar: weer alleen de gekozen map', geladen() === 'k3333', geladen());
        const zelfde = await w2.eval("(async () => { const a = modelVan('k3333'); await kvSet('stand', 'ander' + Date.now()); const r = await standNagaan(); return r && a === modelVan('k3333'); })()");
    controle('een opslag in een ander venster: een ongewijzigde map niet opnieuw ingelezen (hetzelfde model)', zelfde === true, zelfde);
    w2.close();
  }
  if (deel('5zBM verloren antwoord, ander apparaat ertussen: niets terug, geen botsing')) {
    const od = onedrive('actie;Bellen\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const id = w.__doen.acties.find((a) => a.naam === 'Bellen').id;
    /* Eerst één gewone ronde (de klok is dan gemeten), zodat de verloren upload de echte is. */
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa01', velden: { naam: 'Kaas' } }]); await rust(2600);
    od.verliesAntwoord = true;
    w.__doen.handelen([{ actie: 'zet', soort: 'item', id: id, veld: 'notitie', oud: '', nieuw: 'om 3 uur' }]); await rust(2600);
    controle('antwoord kwijt: fout, wachtrij blijft; het bestand heeft "verwerkt" met het kenmerk van dit apparaat', !!w.__doen.sync.fout && w.__doen.wachtrij.length === 1 && !!JSON.parse(od.bestanden['doen.json'].tekst).verwerkt && !!JSON.parse(od.bestanden['doen.json'].tekst).verwerkt[w.eval('apparaat')]);
    { const j = JSON.parse(od.bestanden['doen.json'].tekst); j.items[id].notitie = 'om 4 uur'; od.zet('doen.json', JSON.stringify(j)); }
    w.__doen.planSync(0, true); await rust(2000);
    const j = JSON.parse(od.bestanden['doen.json'].tekst);
    controle('volgende ronde: de wijziging van de ander blijft staan, wachtrij leeg, geen botsingsmelding', j.items[id].notitie === 'om 4 uur' && w.__doen.wachtrij.length === 0 && !d.querySelector('#meldingen [id^="m-botsing"]') && !/botsing|tegelijk/i.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent + ' ' + j.items[id].notitie);
    w.close();
  }

  /* 5zBQ. Opnieuw proberen (review 4 dec): een klokmeting gebruikt geen poging van de botsingen; de meetvlaggen gaan terug. */
  if (deel('5zBQ opnieuw proberen: botsingen apart geteld, meetvlaggen terug')) {
    const od = onedrive('actie;Schilder bellen\n');
    const w = await start(od); await rust(1500); const d = w.document;
    // Pas nu klopt de klok niet meer (servertijd 90 dagen terug): de volgende ronde meet eerst.
    od.serverNu = new Date(Date.now() - 90 * 864e5).toISOString();
    od.zet('doen.json', od.bestanden['doen.json'].tekst);
    const fouten = () => [...d.querySelectorAll('#meldingen .melding')].map((m) => m.textContent).join(' | ') + ' ' + String(w.__doen.sync.fout);
    od.botsAantal = 3; const puts0 = od.puts, v0 = od.verzoeken.length; // drie keer een echte botsing (de klokmeting gaat naar doen-klok.json)
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa01', velden: { naam: 'Kaas' } }]);
    await rust(2500);
    controle('verdachte klok + 3 botsingen: toch opgeslagen, geen "steeds tegelijk gewijzigd"', /Kaas/.test(R(od.bestanden['doen.json'].tekst)) && !/steeds tegelijk/.test(fouten()), fouten() + ' botsAantal=' + od.botsAantal);
    const klokPuts = od.verzoeken.slice(v0).filter((v) => /^PUT .*approot:\/doen-klok\.json/.test(v)).length;
    controle('klok verdacht: één meting (doen-klok.json) en drie botsingen, de vierde keer geschreven', od.puts - puts0 === 4 && klokPuts === 1, 'puts=' + (od.puts - puts0) + ' klok=' + klokPuts);
    controle('klokverschil gemeten en de handelingen verwerkt: meetvlag terug (nieuwe handelingen zonder meting worden weer gemeten)', w.__doen.sync.scheefGepeild === false, String(w.__doen.sync.scheefGepeild));
    w.close();
    // Vijf botsingen achter elkaar: wel de melding (het maximum blijft 4).
    const od2 = onedrive('actie;Melk\n');
    const w2 = await start(od2); await rust(1500);
    od2.botsAantal = 50; const p2 = od2.puts;
    w2.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa03', velden: { naam: 'Eieren' } }]); await rust(2500);
    controle('steeds botsingen: na vier botsingen de fout (de klokmeting gaat apart), geen valse "Bijgewerkt"', od2.puts - p2 === 4 && /steeds tegelijk/.test([...w2.document.querySelectorAll('#meldingen .melding')].map((m) => m.textContent).join(' ') + ' ' + String(w2.__doen.sync.fout)) && !/Eieren/.test(R(od2.bestanden['doen.json'].tekst)), String(w2.__doen.sync.fout) + ' puts=' + (od2.puts - p2) + ' ' + [...w2.document.querySelectorAll('#meldingen .melding')].map((m) => m.textContent).join('|'));
    w2.close();
    // Verdachte klok bij het starten (gemeten), daarna klopt hij weer: de vlag gaat terug.
    const od3 = onedrive('actie;Kaas\n');
    od3.serverNu = new Date(Date.now() - 90 * 864e5).toISOString(); od3.zet('doen.json', od3.bestanden['doen.json'].tekst);
    const w3 = await start(od3); await rust(1500);
    const voor = w3.__doen.sync.gepeild;
    od3.serverNu = null; od3.zet('doen.json', od3.bestanden['doen.json'].tekst);
    w3.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa04', velden: { naam: 'Brood' } }]); await rust(2500);
    od3.zet('doen.json', od3.bestanden['doen.json'].tekst); w3.__doen.planSync(0); await rust(1500); // een volgende ronde (bestand elders bijgewerkt): het gemeten verschil is nu klein
    controle('verdachte klok gemeten; klok weer goed: meetvlag terug (een volgende keer verdacht wordt weer gemeten)', voor === true && /Brood/.test(R(od3.bestanden['doen.json'].tekst)) && w3.__doen.sync.gepeild === false, voor + ' ' + w3.__doen.sync.gepeild);
    w3.close();
    // Nog geen bestand (nieuw apparaat) en na aanmaken meteen weer weg: één keer aanmaken per ronde, dan de melding (niet vier keer).
    const od4 = onedrive(null); od4.verdwijntNaMaken = 10;
    const w4 = await start(od4); await rust(1500);
    const gemaakt = od4.verzoeken.filter((v) => /^PUT .*approot:\/doen\.json/.test(v)).length;
    controle('bestand verdwijnt steeds: één keer aangemaakt in de eerste ronde', gemaakt === 1, 'aangemaakt ' + gemaakt + ' keer');
    w4.close();
  }
  /* 5zC9. Microsoft te druk (429 met Retry-After, 6 dec): geen nieuwe ronde voor die tijd om, ook niet na een eigen
     wijziging; het wolkje zegt "even wachten"; daarna vanzelf één ronde. */
  if (deel('5zC9 te druk (429): Retry-After aangehouden (6 dec)')) {
    const od = onedrive('actie;Melk\n');
    const w = await start(od); await rust(1500); const d = w.document;
    /* Zonder iets te versturen: na de wachttijd toch vanzelf één ronde. */
    od.druk = { keer: 1, na: '2' }; w.__doen.planSync(0, true); await rust(400);
    const w0 = d.getElementById('wolkTekst').textContent, m0 = od.verzoeken.length; await rust(2400);
    controle('429 zonder wachtrij: na de wachttijd vanzelf een ronde (wolkje weer een tijd)', w0 === 'even wachten' && od.verzoeken.length > m0 && /^\d\d:\d\d$/.test(d.getElementById('wolkTekst').textContent), [w0, od.verzoeken.length - m0, d.getElementById('wolkTekst').textContent]);
    od.druk = { keer: 1, na: '3' };
    w.__doen.planSync(0, true); await rust(400);
    const n0 = od.verzoeken.length, wolk1 = d.getElementById('wolkTekst').textContent;
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kdr01', velden: { naam: 'Brood' } }]); await rust(2000);
    const tussendoor = od.verzoeken.length - n0;
    await rust(1800);
    controle('429 met Retry-After 3 s: "even wachten", geen verzoek ervoor (ook niet na een eigen wijziging), daarna vanzelf verstuurd',
      wolk1 === 'even wachten' && tussendoor === 0 && /Brood/.test(R(od.bestanden['doen.json'].tekst)) && d.getElementById('wolkTekst').textContent !== 'even wachten', [wolk1, tussendoor, d.getElementById('wolkTekst').textContent]);
    /* Zonder Retry-After: de gewone wachttijd (een eigen wijziging gaat meteen). */
    od.druk = { keer: 1, na: '' }; w.__doen.planSync(0, true); await rust(400);
    const wolk2 = d.getElementById('wolkTekst').textContent, n1 = od.verzoeken.length;
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kdr02', velden: { naam: 'Kaas' } }]); await rust(2500);
    controle('429 zonder Retry-After: "niet gelukt", een eigen wijziging gaat meteen', wolk2 === 'niet gelukt' && od.verzoeken.length > n1 && /Kaas/.test(R(od.bestanden['doen.json'].tekst)), [wolk2]);
    w.close();
  }
  /* 5zCA. Een mapbestand dat weg is (6 dec): na de melding niet elke ronde opnieuw (3 verzoeken), wel na een andere
     doen.json, "Nu synchroniseren" of terugkomen in de app; het wolkje blijft "niet gelukt". */
  if (deel('5zCA verdwenen mapbestand: niet elke ronde opnieuw (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    const huis = w.__doen.mapLijst().find((c) => c.naam === 'Huis').id, naam = 'doen_' + huis + '.json';
    w.__doen.kiesMap(huis); await rust(2000);
    const id = od.bestanden[naam].id; delete od.bestanden[naam];
    const voorHuis = () => od.verzoeken.filter((x) => x.indexOf(naam) !== -1 || x.indexOf(id) !== -1).length;
    w.__doen.planSync(0, true); await rust(1500);
    const eerste = voorHuis(), melding = /staat niet meer/.test(d.getElementById('meldingen').textContent);
    w.__doen.planSync(0, true); await rust(1500); w.__doen.planSync(0, true); await rust(1500);
    const daarna = voorHuis() - eerste, wolk = d.getElementById('wolkTekst').textContent;
    controle('weg: eerst gezocht en gemeld; de volgende rondes niet opnieuw; wolkje "niet gelukt"', eerste >= 2 && melding && daarna === 0 && wolk === 'niet gelukt', [eerste, melding, daarna, wolk]);
    od.zet('doen.json', od.bestanden['doen.json'].tekst); const n1 = voorHuis();
    w.__doen.planSync(0, true); await rust(1500);
    const naDoen = voorHuis() - n1, n2 = voorHuis();
    d.getElementById('btnSyncNu').click(); await rust(1500);
    const naKnop = voorHuis() - n2, n3 = voorHuis();
    Object.defineProperty(d, 'visibilityState', { configurable: true, get: () => 'visible' }); d.dispatchEvent(new w.Event('visibilitychange')); await rust(1500);
    const naTerug = voorHuis() - n3;
    controle('weer geprobeerd na een andere doen.json, na Nu synchroniseren en na terugkomen in de app', naDoen > 0 && naKnop > 0 && naTerug > 0, [naDoen, naKnop, naTerug]);
    w.close();
  }
  /* 5zCB. Geen toegang meer halverwege een ronde (6 dec): wat al geschreven was, staat ook op het apparaat
     (kopie en wachtrij), zodat het niet nog een keer over de lijn gaat. */
  if (deel('5zCB geen toegang halverwege: al geschreven blijft bewaard (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    const huis = w.__doen.mapLijst().find((c) => c.naam === 'Huis').id;
    const echt = od.fetch;
    od.fetch = async (u, i) => { const r = await echt(u, i); if (i && i.method === 'PUT' && /id-doen\.json/.test(u) && r.ok) od.geenToegang = true; return r; };
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kgt01', velden: { naam: 'Brood' } }]);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'kgt02', velden: { naam: 'Gras' } }], huis)); await rust(3000);
    const kopie = await w.__doen.kvGet('kopie'), rij = await w.__doen.kvGet('wachtrij');
    const opServer = /Brood/.test(R(od.bestanden['doen.json'].tekst));
    controle('doen.json geschreven, daarna geen toegang: kopie op het apparaat gelijk aan OneDrive, Brood uit de wachtrij, Gras er nog in',
      opServer && kopie && kopie.eTag === od.bestanden['doen.json'].eTag && !rij.some((h) => h.id === 'kgt01') && rij.some((h) => h.id === 'kgt02') && /Geen toegang/.test(d.getElementById('meldingen').textContent),
      [opServer, kopie && kopie.eTag, od.bestanden['doen.json'].eTag, rij.map((h) => h.id).join()]);
    w.close();
  }
  /* 5zCC. Dagbackups in de submap backups (6 dec, zoals Thuis): de app maakt de submap zelf (POST; 409 = bestond al);
     opruimen en het aantal alleen in de submap en alleen het backuppatroon; Backups toont alleen de submap; wat in de
     app-map staat (oud) blijft liggen; lange lijsten in pagina's (nextLink). */
  if (deel('5zCC dagbackups in de submap backups (6 dec)')) {
    const kort = (x) => x.getFullYear() + String(x.getMonth() + 1).padStart(2, '0') + String(x.getDate()).padStart(2, '0');
    const kv = kort(new Date());
    let dg = 17; while (new Date(Date.now() - dg * 864e5).getMonth() !== new Date(Date.now() - (dg + 1) * 864e5).getMonth()) dg++;
    const k = kort(new Date(Date.now() - dg * 864e5)), k1 = kort(new Date(Date.now() - (dg + 1) * 864e5));
    /* 1. Nog geen submap: de eerste schrijfronde van de dag maakt hem en zet de backup erin; niets nieuws in de app-map. */
    {
      const od = onedrive('actie;Los\n');
      const w = await start(od); await rust(1500);
      let leeg; try { leeg = (await w.backupLijst()).length; } catch (e) { leeg = 'fout: ' + e.message; }
      controle('nog geen submap: Backups is leeg, geen fout', leeg === 0, String(leeg));
      const wortel0 = Object.keys(od.bestanden).filter((n) => n.indexOf('/') === -1).sort().join();
      await w.__doen.kvSet('backupDag', {}); od.mappen.delete('backups'); for (const n of Object.keys(od.bestanden)) if (n.indexOf('backups/') === 0) delete od.bestanden[n];
      w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kbs01', velden: { naam: 'Brood' } }]); await rust(3000);
      const wortel1 = Object.keys(od.bestanden).filter((n) => n.indexOf('/') === -1 && n !== 'doen-klok.json').sort().join();
      controle('eerste schrijfronde: submap gemaakt, backups/doen_backup_<vandaag>.json, niets nieuws in de app-map',
        od.mappen.has('backups') && !!od.bestanden['backups/doen_backup_' + kv + '.json'] && wortel1 === wortel0.split(',').filter((n) => n !== 'doen-klok.json').join() && (od.mapGemaakt || 0) >= 1, [od.mapGemaakt, wortel0, wortel1]);
      w.close();
    }
    /* 2. De submap bestond al (een ander apparaat maakte hem net: eerst 404, dan 409): de backup komt er gewoon in. */
    {
      const od = onedrive('actie;Los\n');
      const w = await start(od); await rust(1500);
      await w.__doen.kvSet('backupDag', {}); od.mappen.add('backups'); od.putGeenMap = 1; od.mapGemaakt = 0;
      w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kbs02', velden: { naam: 'Kaas' } }]); await rust(3000);
      controle('submap bestond al (409): de backup staat erin, geen melding', od.mapGemaakt === 1 && !!od.bestanden['backups/doen_backup_' + kv + '.json'] && !/Dagbackup/.test(String(w.__doen.sync.fout)), [od.mapGemaakt, Object.keys(od.bestanden).join()]);
      w.close();
    }
    /* 2b. Een ander apparaat maakte de backup van vandaag al (13 dec): eerst kijken, niets uploaden. */
    {
      const od = onedrive('actie;Los\n');
      const w = await start(od); await rust(1500);
      od.mappen.add('backups'); od.bestanden['backups/doen_backup_' + kv + '.json'] = { tekst: 'van het andere apparaat', eTag: '"b1"', id: 'id-backup-vandaag' };
      await w.__doen.kvSet('backupDag', {}); const voor = od.verzoeken.length;
      w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kbs03', velden: { naam: 'Boter' } }]); await rust(3000);
      const naar = od.verzoeken.slice(voor).filter((v) => /backups\/doen_backup_/.test(decodeURIComponent(v)));
      controle('de backup van vandaag is er al: gekeken (GET), niets geüpload (geen PUT), de backup van het andere apparaat blijft; het apparaat onthoudt de dag',
        naar.length > 0 && naar.every((v) => /^GET /.test(v)) && od.bestanden['backups/doen_backup_' + kv + '.json'].tekst === 'van het andere apparaat' && JSON.stringify((await w.__doen.kvGet('backupDag')) || {}).includes(kv), JSON.stringify(naar) + ' ' + JSON.stringify(await w.__doen.kvGet('backupDag')));
      w.close();
    }
    /* 3. Opruimen alleen in de submap, alleen het backuppatroon; een mapbackup gaat ook naar de submap; Backups toont alleen de submap. */
    {
      const od = onedrive('actie;Los\n');
      const w = await start(od); await rust(1500); const d = w.document;
      d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
      const huis = w.__doen.mapLijst().find((c) => c.naam === 'Huis').id;
      for (const x of [k, k1]) { od.zet('backups/doen_backup_' + x + '.json', '{}'); od.zet('backups/doen_' + huis + '_backup_' + x + '.json', '{}'); }
      od.zet('doen_backup_' + k + '.json', '{}'); // oud, in de app-map: blijft liggen
      od.zet('backups/notities.txt', 'iets anders'); // geen backup: blijft staan
      await w.__doen.kvSet('backupDag', {});
      w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kbs03', velden: { naam: 'Brood' } }]);
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'kbs04', velden: { naam: 'Gras' } }], huis)); await rust(3500);
      const n = Object.keys(od.bestanden);
      controle('mapbackup ook in de submap (backups/doen_<id>_backup_<vandaag>.json)', n.indexOf('backups/doen_' + huis + '_backup_' + kv + '.json') !== -1 && n.indexOf('doen_' + huis + '_backup_' + kv + '.json') === -1);
      controle('opruimen: oude backups in de submap weg (de eerste van de maand blijft); dezelfde naam in de app-map en een ander bestand in de submap blijven',
        n.indexOf('backups/doen_backup_' + k + '.json') === -1 && n.indexOf('backups/doen_' + huis + '_backup_' + k + '.json') === -1 && n.indexOf('backups/doen_backup_' + k1 + '.json') !== -1
        && n.indexOf('doen_backup_' + k + '.json') !== -1 && n.indexOf('backups/notities.txt') !== -1, n.join());
      const lijst = await w.backupLijst();
      controle('Backups: alleen wat in de submap staat (4 backups; niet de oude in de app-map, niet notities.txt)', lijst.length === 4 && lijst.every((x) => x.naam !== 'notities.txt'), lijst.map((x) => x.naam).join());
      /* Lange lijst: 2 per pagina, toch alles. */
      od.pagina = 2; const lang = await w.backupLijst(); od.pagina = 0;
      controle('lange lijst in pagina\'s (nextLink): toch alle backups', lang.length === 4, String(lang.length));
      /* Voorwaarden (6 dec): alleen een vervolg bij Microsoft; een mislukte vervolgpagina of te veel pagina's: de hele lijst mislukt. */
      const fout = async () => { try { await w.backupLijst(); return 'geen fout'; } catch (e) { return e.message; } };
      const elders = (od.pagina = 2, od.vervolgElders = true, await fout()); od.vervolgElders = false;
      const kapot = (od.paginaFout = true, await fout()); od.paginaFout = false;
      for (let i = 0; i < 25; i++) od.zet('backups/los' + i + '.txt', 'x');
      const telang = (od.pagina = 1, await fout()); od.pagina = 0;
      controle('vervolg naar een ander adres, een mislukte vervolgpagina en meer dan 20 pagina\'s: de hele lijst mislukt (geen halve lijst)',
        /onverwacht vervolg/.test(elders) && /niet bereikbaar \(500\)/.test(kapot) && /te lang/.test(telang) && !od.verzoeken.some((x) => /elders\.test/.test(x)), [elders, kapot, telang]);
      w.close();
    }
  }
  /* 5zCD. Zoeken in alle mappen (/) stopt als je Lijsten verlaat (6 dec): geen extra verzoeken per map op andere
     tabbladen; terug op Lijsten met de tekst nog in het veld: weer aan. */
  if (deel('5zCD zoeken met / stopt buiten Lijsten (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const plus = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
    const huis = await plus('Huis'), werk = await plus('Werk');
    w.__doen.toonScherm('doen'); await stil(30);
    const veld = d.getElementById('doenTekst'); veld.value = '/gras'; veld.dispatchEvent(new w.Event('input')); await rust(1500);
    const aan = w.__doen.sync.zoek.size;
    w.__doen.toonScherm('instellingen'); await stil(30);
    const uit = w.__doen.sync.zoek.size, v0 = od.verzoeken.length;
    w.__doen.planSync(0, true); await rust(1500);
    const mapVerzoeken = od.verzoeken.slice(v0).filter((x) => x.indexOf(huis) !== -1 || x.indexOf(werk) !== -1).length;
    w.__doen.toonScherm('doen'); await stil(30);
    controle('/ in Lijsten: alle mappen erbij; ander tabblad: uit en geen verzoeken voor de mappen; terug: weer aan, tekst staat er nog',
      aan >= 2 && uit === 0 && mapVerzoeken === 0 && w.__doen.sync.zoek.size >= 2 && veld.value === '/gras', [aan, uit, mapVerzoeken, w.__doen.sync.zoek.size, veld.value]);
    w.close();
  }
  /* 5zCG. Dagbackup ná het schrijven (6 dec, zoals Thuis): tussen lezen en schrijven geen upload; de backup is de tekst
     van vóór het schrijven. */
  if (deel('5zCG dagbackup na het schrijven (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500);
    await w.__doen.kvSet('backupDag', {});
    const voor = od.bestanden['doen.json'].tekst, v0 = od.verzoeken.length;
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kna01', velden: { naam: 'Brood' } }]); await rust(3000);
    const rij = od.verzoeken.slice(v0), schrijf = rij.findIndex((x) => /^PUT .*items\/id-doen\.json/.test(x)), backup = rij.findIndex((x) => /^PUT .*approot:\/backups\/doen_backup_/.test(x));
    const b = Object.keys(od.bestanden).find((n) => /^backups\/doen_backup_\d{8}\.json$/.test(n));
    controle('eerst doen.json geschreven, dan de dagbackup; de backup is de stand van ervoor', schrijf !== -1 && backup > schrijf && !!b && od.bestanden[b].tekst === voor && /Brood/.test(R(od.bestanden['doen.json'].tekst)), [schrijf, backup, b].join());
    w.close();
  }
  /* 5zCH. Mislukte dagbackup (6 dec, zoals Thuis): een uur niet opnieuw (geen extra upload per schrijfronde), daarna
     met de tekst van de eerste poging van die dag. */
  if (deel('5zCH mislukte dagbackup: een uur niet opnieuw (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500);
    await w.__doen.kvSet('backupDag', {});
    const eerst = od.bestanden['doen.json'].tekst;
    od.backupFout = 1;
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kbw01', velden: { naam: 'Brood' } }]); await rust(2600);
    const p1 = od.backupPogingen || 0, v0 = od.verzoeken.length;
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kbw02', velden: { naam: 'Kaas' } }]); await rust(2600);
    const tweede = od.verzoeken.slice(v0).filter((x) => /^PUT .*approot:\/backups\//.test(x)).length;
    controle('mislukt: in het logboek; de volgende schrijfronde binnen het uur probeert het niet opnieuw', p1 === 1 && tweede === 0 && /Kaas/.test(R(od.bestanden['doen.json'].tekst)), [p1, tweede]);
    w.eval("backupWacht.get('').mislukt -= 3600 * 1000 + 1");
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kbw03', velden: { naam: 'Melk' } }]); await rust(2600);
    const b = Object.keys(od.bestanden).find((n) => /^backups\/doen_backup_\d{8}\.json$/.test(n));
    controle('na een uur opnieuw, met de tekst van de eerste poging (de stand van vóór het eerste schrijven)', !!b && od.bestanden[b].tekst === eerst, b + ' ' + (b && od.bestanden[b].tekst === eerst));
    w.close();
  }
  /* 5zCI. Foutcodes in gewone woorden (6 dec, zoals Thuis): "OneDrive is vol (507)" in plaats van "code 507". */
  if (deel('5zCI foutcodes in gewone woorden (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500);
    const echt = od.fetch; let code = 507;
    od.fetch = async (u, i) => (i && i.method === 'PUT' && /items\/id-doen\.json/.test(u) && code ? { ok: false, status: code, json: async () => ({}), headers: { get: () => null } } : echt(u, i));
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kfc01', velden: { naam: 'Brood' } }]); await rust(2500);
    const f1 = String(w.__doen.sync.fout);
    code = 418; w.__doen.planSync(0, true); await rust(2500);
    const f2 = String(w.__doen.sync.fout);
    controle('507: "OneDrive is vol (507)"; een onbekende code blijft "code 418"', /OneDrive is vol \(507\)/.test(f1) && !/code 507/.test(f1) && /code 418/.test(f2), [f1, f2]);
    code = 0; w.close();
  }
  /* 5zCK. Retry-After hooguit 10 minuten (6 dec, zoals Thuis): een overdreven wachttijd houdt de sync niet een uur stil. */
  if (deel('5zCK Retry-After hooguit 10 minuten (6 dec)')) {
    const od = onedrive('actie;Melk\n');
    const w = await start(od); await rust(1500);
    od.druk = { keer: 1, na: '7200' }; w.__doen.planSync(0, true); await rust(600);
    const rest = w.__doen.sync.drukTot - Date.now();
    controle('Retry-After 2 uur: hooguit 10 minuten wachten', rest > 590000 && rest <= 600000, rest);
    w.__doen.sync.drukTot = 0; w.close();
  }
  /* 5zCP. De titel Synchroniseren als hint (6 dec): rood bij een probleem (niet gelukt, geen toegang, opnieuw aanmelden),
     oranje bij offline met wachtende wijzigingen; niet bij "even wachten". */
  if (deel('5zCP titel Synchroniseren rood of oranje (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const kl = () => d.querySelector('#scherm-instellingen .blok[data-klap="sync"] h2').className;
    const k0 = kl();
    const echt = od.fetch; let code = 507;
    od.fetch = async (u, i) => (i && i.method === 'PUT' && /items\/id-doen\.json/.test(u) && code ? { ok: false, status: code, json: async () => ({}), headers: { get: () => null } } : echt(u, i));
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kti01', velden: { naam: 'Brood' } }]); await rust(2500);
    const k1 = kl();
    code = 0; w.__doen.planSync(0, true); await rust(2500);
    const k2 = kl();
    controle('gewoon: geen kleur; OneDrive vol (507): rood; daarna gelukt: weer gewoon', k0 === '' && k1 === 'rood' && k2 === '', [k0, k1, k2]);
    od.druk = { keer: 1, na: '3' }; w.__doen.planSync(0, true); await rust(500);
    const k3 = kl(), wolk = d.getElementById('wolkTekst').textContent; await rust(3500);
    controle('even wachten (429): geen kleur', wolk === 'even wachten' && k3 === '', [wolk, k3]);
    od.netwerkFout = 50; w.__doen.planSync(0, true); await rust(2500);
    const k5 = kl(), off0 = w.__doen.sync.offline;
    controle('offline zonder wachtende wijzigingen: geen kleur', off0 && k5 === '', [off0, k5]);
    { const tk = d.getElementById('wolkTeken').getAttribute('d');
      controle('offline (12 dec): het wolkje in de titelbalk is doorgestreept (de streep in plaats van het vinkje)', /^offline/.test(d.getElementById('wolkTekst').textContent) && tk === 'M4 4l16 16' && d.getElementById('wolk').classList.contains('offline'), tk); }
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kti02', velden: { naam: 'Kaas' } }]); await rust(2500);
    const k4 = kl(), off = w.__doen.sync.offline;
    controle('offline met een wijziging die wacht: oranje', off && k4 === 'oranje', [off, k4]);
    od.netwerkFout = 0; w.__doen.planSync(0, true); await rust(2500);
    controle('weer verbonden: het vinkje terug, de streep weg', d.getElementById('wolkTeken').getAttribute('d') === 'M9.5 13.5l2 2 3.5-3.5' && !d.getElementById('wolk').classList.contains('offline'), d.getElementById('wolkTeken').getAttribute('d') + ' ' + d.getElementById('wolkTekst').textContent);
    w.eval("geenToegangMelden({ naam: 'doen' }); tekenWolk()"); await rust(200);
    controle('geen toegang tot de map: rood', kl() === 'rood', kl());
    w.close();
  }
  /* 5zCJ. Kleinere antwoorden (6 dec, zoals Thuis): de kenmerken met $select, de downloadlink expliciet erbij; komt de
     link toch niet mee, dan één keer zonder $select en de rest van de sessie zonder. */
  if (deel('5zCJ kenmerken met $select, terugval zonder (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500);
    let v0 = od.verzoeken.length;
    od.zet('doen.json', J('actie;Los\nactie;Extern\n')); w.__doen.planSync(0, true); await rust(2500);
    let nieuw = od.verzoeken.slice(v0).filter((x) => /^GET .*doen\.json/.test(x) && !/download\.test/.test(x));
    const namen = () => Array.from(w.__doen.model.items.values()).map((x) => x.naam).join();
    controle('kenmerken met $select (met de downloadlink); één verzoek, daarna de inhoud', nieuw.length === 1 && /\$select=[^ ]*downloadUrl/.test(decodeURIComponent(nieuw[0])) && /Extern/.test(namen()), [nieuw, namen()]);
    od.selectZonderLink = true;
    v0 = od.verzoeken.length;
    od.zet('doen.json', J('actie;Los\nactie;Extern\nactie;Tweede\n')); w.__doen.planSync(0, true); await rust(2500);
    nieuw = od.verzoeken.slice(v0).filter((x) => /^GET .*doen\.json/.test(x) && !/download\.test/.test(x));
    controle('geen link met $select: één keer zonder, en de inhoud komt toch binnen', nieuw.length === 2 && /\$select/.test(nieuw[0]) && !/\$select/.test(nieuw[1]) && /Tweede/.test(namen()), [nieuw, namen()]);
    v0 = od.verzoeken.length;
    od.zet('doen.json', J('actie;Los\nactie;Derde\n')); w.__doen.planSync(0, true); await rust(2500);
    nieuw = od.verzoeken.slice(v0).filter((x) => /^GET .*doen\.json/.test(x) && !/download\.test/.test(x));
    controle('daarna de rest van de sessie zonder $select: weer één verzoek', nieuw.length === 1 && !/\$select/.test(nieuw[0]) && /Derde/.test(namen()), [nieuw, namen()]);
    w.close();
  }

  /* 5zCX. Bestanden van verwijderde mappen (6 dec): bij de dagbackup van het hoofdbestand gaan hun oude backups weg (zelfde
     regel), en _voor_terugzetten als er geen backup van die map meer over is; met een melding in het logboek. */
  if (deel('5zCX dagbackup ruimt bestanden van verwijderde mappen op (6 dec)')) {
    const kort = (x) => x.getFullYear() + String(x.getMonth() + 1).padStart(2, '0') + String(x.getDate()).padStart(2, '0');
    const dag = (n) => kort(new Date(Date.now() - n * 864e5));
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500);
    od.mappen.add('backups');
    od.zet('backups/doen_backup_' + dag(1) + '.json', '{}');
    od.zet('backups/doen_wees1_backup_' + dag(400) + '.json', '{}'); od.zet('backups/doen_wees1_backup_' + dag(2) + '.json', '{}'); od.zet('doen_wees1_voor_terugzetten.json', '{}');
    od.zet('backups/doen_wees2_backup_' + dag(400) + '.json', '{}'); od.zet('doen_wees2_voor_terugzetten.json', '{}');
    await w.__doen.kvSet('backupDag', {});
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kwz01', velden: { naam: 'Brood' } }]); await rust(3000);
    const er = (n) => !!od.bestanden[n];
    controle('oude backups van verwijderde mappen weg, recente blijven; _voor_terugzetten alleen weg als er geen backup meer is',
      !er('backups/doen_wees1_backup_' + dag(400) + '.json') && er('backups/doen_wees1_backup_' + dag(2) + '.json') && er('doen_wees1_voor_terugzetten.json')
      && !er('backups/doen_wees2_backup_' + dag(400) + '.json') && !er('doen_wees2_voor_terugzetten.json') && er('backups/doen_backup_' + dag(1) + '.json'), Object.keys(od.bestanden).join());
    controle('in het logboek: opgeruimd van verwijderde mappen', /verwijderde mappen: 3 bestanden/.test(JSON.stringify(await w.__doen.kvGet('logboek'))), JSON.stringify(await w.__doen.kvGet('logboek')).slice(-200));
    w.close();
  }

  /* 5zE4. Formaat 135295C-276 (12 dec): de velden wacht en nieuw van een item heten uitgesteld en inbox. Een bestand in
     het oude formaat wordt bij het lezen omgezet en in het nieuwe formaat teruggeschreven; een wijziging die nog van vóór
     de update in de wachtrij stond, gaat met de nieuwe veldnaam mee. */
  if (deel('5zE4 formaat 135295C-276: oud bestand en oude wachtrij worden omgezet (12 dec)')) {
    const od = onedrive('');
    const straks = datumTekstT(20);
    od.bestanden['doen.json'].tekst = JSON.stringify({ versie: '1352909-51E', items: { ab0001: { naam: 'Oud in inbox', nieuw: '1' }, ab0002: { naam: 'Oud uitgesteld', wacht: straks, gew: 'wacht=2026-12-11T10:00' }, ab0003: { naam: 'Wordt uitgesteld' } } });
    const w = await start(od, { wachtrij: [{ actie: 'zet', soort: 'item', id: 'ab0003', veld: 'wacht', oud: '', nieuw: '1', t: '2026-12-12T05:00', fv: '1352909-51E' }] }); await rust(3000); const d = w.document;
    const veld = (id, v) => w.eval("(centraalModel.items.get('" + id + "') || {})['" + v + "'] || ''");
    controle('het oude bestand is gelezen: inbox en uitgesteld onder de nieuwe naam, de oude namen weg', veld('ab0001', 'inbox') === '1' && veld('ab0001', 'nieuw') === '' && veld('ab0002', 'uitgesteld') === straks && veld('ab0002', 'wacht') === '', [veld('ab0001', 'inbox'), veld('ab0002', 'uitgesteld')].join());
    controle('de wijziging van vóór de update (veld wacht) is toegepast als uitgesteld', veld('ab0003', 'uitgesteld') === '1' && w.eval('wachtrij.length') === 0, veld('ab0003', 'uitgesteld') + ' ' + w.eval('wachtrij.length'));
    const j = JSON.parse(od.bestanden['doen.json'].tekst);
    controle('OneDrive: het bestand staat nu in het nieuwe formaat, met de nieuwe veldnamen (ook in gew) en zonder de oude', j.versie === FORMAAT && j.items.ab0001.inbox === '1' && !('nieuw' in j.items.ab0001) && j.items.ab0002.uitgesteld === straks && !('wacht' in j.items.ab0002) && /(^| )uitgesteld=2026-12-11T10:00/.test(j.items.ab0002.gew) && !/wacht=/.test(j.items.ab0002.gew) && j.items.ab0003.uitgesteld === '1', JSON.stringify(j).slice(0, 400));
    d.getElementById('tab-doen').click(); await stil(80);
    controle('op het scherm: het ene item in het blok Nieuw, de andere twee in Uitgesteld', !!d.querySelector('#doenLijst [data-blok="nieuw"] .actierij[data-id="ab0001"]') && !!d.querySelector('#doenLijst [data-blok="uitgesteld"]') && w.eval("lijstenBlokken ? true : false") === true && w.eval("acties.filter((a) => uitgesteldStand(a, datumTekst(new Date())) === 'uitgesteld').map((a) => a.id).sort().join()") === 'ab0002,ab0003', d.getElementById('doenLijst').textContent.slice(0, 200));
    w.close();
  }

  /* 5zEN. Alleen op wifi (13 dec; Instellingen › Synchroniseren, per apparaat, standaard uit): meldt de browser een
     mobiel netwerk, dan wacht de vaste ronde (niets ophalen, niets versturen); "Nu synchroniseren" gaat één keer toch;
     terug op wifi vanzelf verder. Meldt de browser het soort verbinding niet, dan is de instelling niet te zien. */
  if (deel('5zEN alleen synchroniseren op wifi (13 dec)')) {
    const od = onedrive('actie;Melk\n');
    const w = await start(od, { syncPauzeMobiel: '1500' }); /* dit deel gaat over Alleen op wifi: op mobiel even snel als op wifi */ await rust(1500); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(80);
    controle('de browser meldt het soort verbinding niet: de instelling is niet te zien, en er wacht niets', d.getElementById('alleenWifiVeld').hidden === true && w.eval('wifiWacht()') === false);
    const verbinding = { type: 'cellular' };
    Object.defineProperty(w.navigator, 'connection', { configurable: true, value: verbinding });
    d.getElementById('tab-doen').click(); await stil(40); d.getElementById('tab-instellingen').click(); await stil(80);
    const stand = () => instStand(d, 'alleenWifiKeuze');
    controle('de browser meldt een mobiel netwerk: Alleen op wifi (een schakelaar, 18 dec) staat in Synchroniseren, standaard uit', d.getElementById('alleenWifiVeld').hidden === false && !!d.getElementById('alleenWifiVeld').closest('[data-klap="sync"]') && stand() === 'Uit' && w.eval('alleenWifi') === false, stand());
    const wolk = () => d.getElementById('wolkTekst').textContent, nieuw = (id, naam) => w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id, velden: { naam } }]);
    { const p0 = od.puts; nieuw('iw001', 'Een'); await rust(2500);
      controle('uit: op mobiel netwerk gaat een wijziging gewoon naar OneDrive', od.puts > p0 && w.__doen.wachtrij.length === 0, od.puts - p0 + ' ' + w.__doen.wachtrij.length); }
    await instKies(w, 'alleenWifiKeuze', 'Aan'); await stil(80);
    controle('aan gezet: bewaard op dit apparaat', w.eval('alleenWifi') === true && (await w.__doen.kvGet('alleenWifi')) === '1');
    /* Niet een vaste tijd wachten (16 dec: soms nog vóór de syncronde, dan stond er nog de tijd): tot het wolkje
       "wacht op wifi" toont, hooguit 6 s, en daarna nog even voor wat er mis zou kunnen gaan. */
    const p1 = od.puts, v1 = od.verzoeken.length; nieuw('iw002', 'Twee');
    for (let t = 0; t < 60 && wolk() !== 'wacht op wifi · 1'; t++) await rust(100);
    await rust(500);
    controle('aan, op mobiel netwerk: niets verstuurd en niets opgehaald; de wijziging wacht op het apparaat; het wolkje zegt "wacht op wifi · 1"', od.puts === p1 && od.verzoeken.length === v1 && w.__doen.wachtrij.length === 1 && wolk() === 'wacht op wifi · 1' && w.__doen.acties.some((a) => a.naam === 'Twee'), [od.puts - p1, od.verzoeken.length - v1, w.__doen.wachtrij.length, wolk()].join(' '));
    d.getElementById('btnSyncNu').click(); await rust(2500);
    controle('Nu synchroniseren: één keer toch (de wijziging staat in OneDrive, het wolkje toont weer een tijd)', od.puts > p1 && w.__doen.wachtrij.length === 0 && /Twee/.test(od.bestanden['doen.json'].tekst) && /^\d\d:\d\d$/.test(wolk()), [od.puts - p1, w.__doen.wachtrij.length, wolk()].join(' '));
    const p2 = od.puts; nieuw('iw003', 'Drie'); await rust(2500);
    controle('daarna wacht de volgende wijziging weer', od.puts === p2 && w.__doen.wachtrij.length === 1 && /^wacht op wifi/.test(wolk()), [od.puts - p2, w.__doen.wachtrij.length, wolk()].join(' '));
    verbinding.type = 'wifi'; w.eval('verbindingGewijzigd()'); await rust(2500);
    controle('terug op wifi: vanzelf verder', od.puts > p2 && w.__doen.wachtrij.length === 0 && /Drie/.test(od.bestanden['doen.json'].tekst) && !/wifi/.test(wolk()), [od.puts - p2, w.__doen.wachtrij.length, wolk()].join(' '));
    verbinding.type = 'cellular'; const p3 = od.puts; nieuw('iw004', 'Vier'); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(40); d.getElementById('tab-instellingen').click(); await stil(80); await instKies(w, 'alleenWifiKeuze', 'Uit'); await rust(2500);
    controle('weer mobiel en dan de instelling uit: wat wachtte gaat meteen weg', od.puts > p3 && w.__doen.wachtrij.length === 0 && /Vier/.test(od.bestanden['doen.json'].tekst), [od.puts - p3, w.__doen.wachtrij.length].join(' '));
    w.close();
    { const w2 = await start(od, { alleenWifi: '1' }); await rust(800); controle('de instelling is bij het starten gelezen', w2.eval('alleenWifi') === true); w2.close(); }
  }

  /* 5zEP. Afmelden met twee vensters (13 dec, uit de vergelijking met Thuis): het andere venster wordt ook leeg, een
     lopende ronde zet niets terug op het apparaat, en elke ronde leest de aanmelding vers. */
  if (deel('5zEP afmelden met twee vensters (13 dec)')) {
    const od = onedrive('actie;Schilder bellen\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const A = await start(od, null, idb); await rust(1200);
    const B = await start(od, null, idb); await rust(1200);
    const rijen = (w) => w.document.querySelectorAll('#scherm-doen .actierij').length, sleutels = async (w) => (await w.eval("kvSleutels('')")).join();
    const voor = rijen(B) > 0 && B.eval('gekoppeld') === true;
    /* 1. Een ronde in B onderweg (een ander apparaat schreef iets; het downloaden wacht), dan afmelden in A. */
    const echt = od.fetch; let los; const wacht = new Promise((r) => { los = r; });
    od.zet('doen.json', od.bestanden['doen.json'].tekst.replace('Schilder bellen', 'Schilder gebeld'));
    od.fetch = async (u, i) => { if (/download\.test/.test(String(u))) await wacht; return echt(u, i); };
    B.__doen.planSync(0); await slaap(400);
    const bezig = B.__doen.sync.bezig === true;
    await A.eval('afmelden()'); await slaap(300);
    controle('afmelden in venster A: venster B is ook afgemeld en leeg (bericht tussen de vensters)', voor && B.eval('gekoppeld') === false && rijen(B) === 0 && !B.document.getElementById('btnAanmelden').hidden && B.__doen.wachtrij.length === 0, [voor, B.eval('gekoppeld'), rijen(B)].join(' '));
    los(); await rust(2500); od.fetch = echt;
    const na = await sleutels(A);
    controle('de ronde die in B onderweg was, zet na het afmelden geen kopie of wachtrij terug op het apparaat', bezig && !/kopie|wachtrij|auth/.test(na), bezig + ' ' + na);
    A.close(); B.close();
    /* 2. Zonder bericht (de aanmelding verdwijnt van het apparaat): de volgende ronde leest vers en stopt. */
    { const idb2 = new (require('fake-indexeddb').IDBFactory)(), od2 = onedrive('actie;Schilder bellen\n');
      const C = await start(od2, null, idb2); await rust(1200);
      const D = await start(od2, null, idb2); await rust(1200);
      await C.eval("kvDel('auth')"); const n0 = od2.verzoeken.length;
      D.__doen.planSync(0); await rust(1500);
      controle('de aanmelding is van het apparaat verdwenen (geen bericht): de volgende ronde van het andere venster leest dat vers, vraagt niets meer op en is afgemeld', D.eval('gekoppeld') === false && rijen(D) === 0 && od2.verzoeken.length === n0, [D.eval('gekoppeld'), rijen(D), od2.verzoeken.length - n0].join(' '));
      C.close(); D.close(); }
    /* 3. Het verse lezen valt samen met het wegschrijven van een nieuwe aanmelding (het leest nog niets): daarna geldt
          toch wat op het apparaat staat, niet het gemiste moment. */
    { const od3 = onedrive('actie;Schilder bellen\n'); const E = await start(od3); await rust(1200);
      const uit = await E.eval("(async () => { KV_GEHEUGEN.delete('auth'); const echt = kvLees; kvLees = async (s) => (s === 'auth' ? null : echt(s)); await aanmeldingVers(); kvLees = echt; const a = await kvGet('auth'); return !!(a && a.refresh); })()");
      controle('vers lezen dat de nieuwe aanmelding net mist: het venster onthoudt dat niet en is daarna gewoon aangemeld', uit === true && E.eval('gekoppeld') === true, String(uit));
      E.close(); }
  }

  /* 5zEQ. Archief opruimen met meer regels dan het geheugen van verstuurde wijzigingen (WEG_MAX 2000) terwijl een tweede
     venster open staat (review 13 dec): het tweede venster verstuurt niets opnieuw en meldt niets. */
  if (deel('5zEQ archief opruimen met 3000 regels en een tweede venster (13 dec)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const A = await start(od, null, idb); await rust(1200);
    await A.__doen.handelen([{ actie: 'instelling', naam: 'archief', veld: 'bewaren', oud: A.eval("instelling(centraalModel, 'archief', 'bewaren')"), nieuw: '5000' }]);
    const regels = []; for (let k = 0; k < 3000; k++) regels.push({ actie: 'archief', soort: 'archief', id: 'hq' + String(k).padStart(4, '0'), naam: 'Oud ' + k, tijd: '2026-0' + (1 + k % 9) + '-1' + (k % 9) + 'T10:' + String(k % 60).padStart(2, '0') });
    await A.__doen.handelen(regels); await rust(5000);
    const inBestand = () => Object.keys(JSON.parse(od.bestanden['doen.json'].tekst).archief || {}).length;
    const begin = inBestand();
    const B = await start(od, null, idb); await rust(1500);
    const p0 = od.puts;
    await A.__doen.handelen(regels.map((r) => ({ actie: 'weg', soort: 'archief', id: r.id }))); await slaap(300);
    const kendeB = B.__doen.wachtrij.length;
    await rust(6000); B.__doen.planSync(0, true); await rust(4000); A.__doen.planSync(0, true); await rust(3000);
    const opgeslagen = ((await A.__doen.kvGet('wachtrij')) || []).length, meld = (w) => w.document.getElementById('meldingen').textContent;
    controle('3000 regels opgeruimd met een tweede venster open: alles weg in OneDrive, één schrijfronde, beide wachtrijen leeg, geen melding in het tweede venster',
      begin === 3000 && kendeB === 3000 && inBestand() === 0 && od.puts - p0 === 1 && A.__doen.wachtrij.length === 0 && B.__doen.wachtrij.length === 0 && opgeslagen === 0 && !/niet|fout|bestond/i.test(meld(B)),
      JSON.stringify({ begin, kendeB, over: inBestand(), puts: od.puts - p0, A: A.__doen.wachtrij.length, B: B.__doen.wachtrij.length, opgeslagen, meldB: meld(B).slice(0, 120), meldA: meld(A).slice(0, 120) }));
    A.close(); B.close();
  }

  /* 5zER. Zwak bereik (13 dec): eigen, traag deel (wacht echt 40 s); in de nachtreeks alleen voor zijn eigen mutaties. */
  if (deel('5zER trage download: de tijdsgrens per stuk en de toestand traag (13 dec)')) {
    const odN = onedrive('actie;Schilder bellen\n');
    const wN = await start(odN); await rust(1500); const dN = wN.document;
    /* De grens geldt per stuk. Een trage maar levende download (vier stukken met elk 4 s
       ertussen, samen langer dan de oude grens over het geheel) komt binnen; een download die na één stuk stilvalt,
       wordt afgebroken en heet "trage verbinding", niet offline, en de app probeert het vanzelf opnieuw. */
    { const j = JSON.parse(odN.bestanden['doen.json'].tekst); j.items.bro01 = { naam: 'Brood' }; odN.zet('doen.json', JSON.stringify(j)); }
    odN.traagDownload = { stukken: 4, pauze: 4000 };
    wN.__doen.planSync(0, true); await rust(18500);
    controle('trage maar levende download (16 s in vier stukken): komt binnen, geen fout', wN.__doen.acties.some((a) => a.naam === 'Brood') && !wN.__doen.sync.fout && !wN.__doen.sync.traag, wN.__doen.sync.fout);
    { const j = JSON.parse(odN.bestanden['doen.json'].tekst); j.items.ei001 = { naam: 'Eieren' }; odN.zet('doen.json', JSON.stringify(j)); }
    odN.traagDownload = { stukken: 4, pauze: 300, hangNa: 1 };
    wN.__doen.planSync(0, true); await rust(11800);
    const wolk = dN.getElementById('wolkTekst').textContent, woord = dN.getElementById('syncWoord').textContent;
    controle('download valt stil na een stuk: afgebroken na de grens; "trage verbinding" (niet offline), in het wolkje en in Instellingen', !wN.__doen.sync.bezig && wN.__doen.sync.traag === true && wN.__doen.sync.offline === false && wolk === 'trage verbinding' && /Trage verbinding/.test(woord) && !wN.__doen.acties.some((a) => a.naam === 'Eieren'), [wN.__doen.sync.traag, wN.__doen.sync.offline, woord].join(' '));
    await rust(12500);
    controle('daarna vanzelf opnieuw (zonder iets in de wachtrij): binnen, en de toestand traag is weg', wN.__doen.acties.some((a) => a.naam === 'Eieren') && wN.__doen.sync.traag === false && !wN.__doen.sync.fout, [wN.__doen.sync.traag, wN.__doen.sync.fout].join(' '));
    wN.close();
  }
  /* 5zEV. Versturen na (13 dec): hoe lang na de laatste wijziging de app wacht met versturen; per apparaat. */
  if (deel('5zEV versturen na: instelbare wachttijd, per apparaat (13 dec)')) {
    const od = onedrive('actie;Schilder\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(100);
    const stand = () => instOpties(w, 'syncPauzeKeuze');
    controle('Instellingen › Synchroniseren: Versturen na, een keuzeveld (18 dec) met vijf keuzes, standaard 1,5 s', (await stand()) === '1,5 s*,10 s,30 s,1 min,2 min' && instStand(d, 'syncPauzeKeuze') === '1,5 s' && d.getElementById('syncPauzeVeld').hidden === false && w.eval('syncPauze') === 1500, await stand());
    const puts = () => od.verzoeken.filter((v) => /^PUT .*doen\.json/.test(v)).length;
    let p0 = puts();
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'vn001', velden: { naam: 'Kaas' } }]); await rust(2600);
    controle('standaard: een wijziging is na ruim 1,5 s verstuurd', puts() === p0 + 1, String(puts() - p0));
    await instKies(w, 'syncPauzeKeuze', '10 s'); await stil(60);
    controle('10 s gekozen: bewaard op het apparaat', (await stand()) === '1,5 s,10 s*,30 s,1 min,2 min' && instStand(d, 'syncPauzeKeuze') === '10 s' && w.eval('syncPauze') === 10000 && (await w.__doen.kvGet('syncPauze')) === '10000', await stand());
    p0 = puts();
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'vn002', velden: { naam: 'Brood' } }]); await rust(3200);
    controle('met 10 s: na 3 s is er nog niets verstuurd; de wijziging wacht op het apparaat', puts() === p0 && w.__doen.wachtrij.length === 1, puts() - p0 + ' ' + w.__doen.wachtrij.length);
    w.eval('planSync(0, true)'); await rust(1500);
    controle('Nu synchroniseren (of de vaste ronde, of de app verlaten) verstuurt meteen', puts() === p0 + 1 && w.__doen.wachtrij.length === 0, puts() - p0 + ' ' + w.__doen.wachtrij.length);
    p0 = puts();
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'vn003', velden: { naam: 'Melk' } }]); await rust(1200);
    await instKies(w, 'syncPauzeKeuze', '1,5 s'); await rust(2600);
    controle('terug naar 1,5 s terwijl er iets wacht: het wordt met de nieuwe wachttijd verstuurd; de standaard wordt als leeg bewaard', puts() === p0 + 1 && !(await w.__doen.kvGet('syncPauze')), puts() - p0 + ' ' + (await w.__doen.kvGet('syncPauze')));
    w.close();
    { const w2 = await start(od, { syncPauze: '30000' }); await rust(800); controle('de keuze is bij het starten gelezen', w2.eval('syncPauze') === 30000); w2.close(); }
    { const w3 = await start(od, { syncPauze: '999' }); await rust(800); controle('een onbekende waarde: de standaard', w3.eval('syncPauze') === 1500); w3.close(); }
  }

  /* 5zFJ. Versturen na per netwerk en Comprimeren (15 dec): op het mobiele netwerk een eigen wachttijd (standaard 10 s),
     op wifi of onbekend die van wifi; onder elk een advies op grond van de grootte; Comprimeren (standaard uit) schrijft
     ingepakt (gzip), lezen kan altijd beide; een beschadigd ingepakt bestand geldt als niet te lezen en wordt niet
     overschreven. */
  if (deel('5zFJ versturen per netwerk, advies en comprimeren (15 dec)')) {
    const od = onedrive('actie;Schilder\n');
    const w = await start(od); await rust(1500); const d = w.document;
    await maakMap(w, d, 'Huis'); await rust(2600);
    const b = w.__doen.gekozen, naam = 'doen_' + b + '.json';
    d.getElementById('tab-instellingen').click(); await stil(100);
    controle('zonder melding van het soort verbinding (laptop): alleen Versturen na · wifi, met advies; het veld voor mobiel verborgen; geen keuze Comprimeren meer', !d.getElementById('inpakkenKeuze') && !('inpakken' in w.eval('KEUZES')) && !d.getElementById('syncPauzeVeld').hidden && d.getElementById('syncPauzeMobielVeld').hidden && /^Huis: \d+ kB · advies 1,5 s$/.test(d.getElementById('syncPauzeStatus').textContent), d.getElementById('syncPauzeStatus').textContent);
    const verbinding = { type: 'cellular', addEventListener() {} };
    Object.defineProperty(w.navigator, 'connection', { value: verbinding, configurable: true });
    d.getElementById('tab-doen').click(); await stil(30); d.getElementById('tab-instellingen').click(); await stil(100);
    controle('op een telefoon: ook Versturen na · mobiel, standaard 10 s, met een eigen advies', !d.getElementById('syncPauzeMobielVeld').hidden && instStand(d, 'syncPauzeMobielKeuze') === '10 s' && instStand(d, 'syncPauzeKeuze') === '1,5 s' && /^Huis: \d+ kB · advies 1,5 s$/.test(d.getElementById('syncPauzeMobielStatus').textContent), instStand(d, 'syncPauzeMobielKeuze'));
    controle('het advies: tot 100 kB 1,5 s; tot 500 kB 10 s (wifi 1,5 s); tot 1 MB 30 s; daarboven 1 min (wifi 10 s)', w.eval("[[50e3, 1], [50e3, 0], [300e3, 1], [300e3, 0], [800e3, 1], [800e3, 0], [2e6, 1], [2e6, 0]].map(([n, m]) => pauzeAdvies(n, !!m)).join()") === '1500,1500,10000,1500,30000,1500,60000,10000');
    const puts = () => od.verzoeken.filter((v) => /^PUT /.test(v) && !/klok|backups/.test(v)).length; // alleen de bestanden met gegevens
    let p0 = puts();
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'vm001', velden: { naam: 'Kaas' } }], b)); await rust(3200);
    controle('op mobiel: na 3 s nog niets verstuurd (wacht 10 s)', puts() === p0 && w.__doen.wachtrij.length === 1, String(puts() - p0));
    w.eval('planSync(0, true)'); await rust(1500);
    verbinding.type = 'wifi'; p0 = puts();
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'vm002', velden: { naam: 'Brood' } }], b)); await rust(2600);
    controle('op wifi: na ruim 1,5 s verstuurd', puts() === p0 + 1, String(puts() - p0));
    await instKies(w, 'syncPauzeMobielKeuze', '30 s'); await stil(60);
    controle('Versturen na · mobiel 30 s: bewaard, wifi blijft 1,5 s', w.eval('syncPauzeMobiel') === 30000 && w.eval('syncPauze') === 1500 && (await w.__doen.kvGet('syncPauzeMobiel')) === '30000');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'vm009', velden: { naam: 'Lang', notitie: 'een regel tekst '.repeat(600).trim() } }], b)); await rust(2600); await w.eval('syncAdvies()');
    { const kb = Math.round(new TextEncoder().encode(w.eval('kopieVan(gekozen).tekst')).length / 1000), m = /: (\d+) kB/.exec(d.getElementById('syncPauzeStatus').textContent);
      controle('het advies noemt de ingepakte grootte (kleiner dan de tekst)', !!m && +m[1] * 3 <= kb, d.getElementById('syncPauzeStatus').textContent + ' / ' + kb); }
    p0 = puts();
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'vm003', velden: { naam: 'Melk' } }], b)); await rust(2600);
    controle('altijd comprimeren: het bestand gaat ingepakt naar OneDrive (gzip), de inhoud klopt', puts() === p0 + 1 && od.bestanden[naam].ingepakt === true && /Melk/.test(od.bestanden[naam].tekst) && od.bestanden[naam].bytes.length < od.bestanden[naam].tekst.length, String(od.bestanden[naam].ingepakt));
    w.close();
    { const w2 = await start(od, { map: undefined, inpakken: '' }); await rust(1500);
      w2.eval("kiesMap('" + b + "')"); await rust(2500);
      controle('een ander apparaat leest het ingepakte bestand gewoon', w2.__doen.acties.some((a) => a.naam === 'Melk'), w2.__doen.acties.map((a) => a.naam).join());
      const p1 = puts(); w2.__doen.handelen(w2.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'vm004', velden: { naam: 'Eieren' } }], b)); await rust(2600);
      controle('en schrijft zelf ook ingepakt terug, ook met een oude bewaarde uit-stand', puts() === p1 + 1 && od.bestanden[naam].ingepakt === true && /Eieren/.test(od.bestanden[naam].tekst), [puts() - p1, od.bestanden[naam].ingepakt, /Eieren/.test(od.bestanden[naam].tekst), od.verzoeken.slice(-6).join(' ; ')].join(' / '));
      /* Beschadigd: de eerste helft van een ingepakt bestand. */
      const heel = require('zlib').gzipSync(Buffer.from(od.bestanden[naam].tekst + ' '.repeat(2000)));
      od.bestanden[naam] = Object.assign({}, od.bestanden[naam], { bytes: new Uint8Array(heel.subarray(0, heel.length >> 1)), eTag: '"kapot1"', grootte: heel.length >> 1 });
      const p2 = puts(); w2.eval('planSync(0, true)'); await rust(2500);
      controle('een beschadigd ingepakt bestand: als niet te lezen gemeld, niet overschreven; de lijst blijft', puts() === p2 && /ingepakt maar beschadigd/.test(w2.document.getElementById('meldingen').textContent) && w2.__doen.acties.some((a) => a.naam === 'Eieren'), (w2.document.getElementById('meldingen') || w2.document.body).textContent.slice(0, 200));
      w2.close(); }
  }

  /* 5zEW. Pre-release review 14 dec: de ronde rekent met het hoofdbestand van NU, bewaart wat hij schreef ook als hij
     afbreekt, en een afgebroken bewaring is een fout. */
  if (deel('5zEW ronde: instellingen uit het verse hoofdbestand, volgorde, afgebroken ronde, afgebroken bewaring (14 dec)')) {
    const fakeIdb = require('fake-indexeddb');
    const lees = (idb, sl) => new Promise((ok) => { const r = idb.open('doen', 1); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get(sl); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; });
    const p2 = (n) => String(n).padStart(2, '0'), tijd = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T10:00';
    const huis = (items, archief) => JSON.stringify(Object.assign({ versie: FORMAAT, map: { id: 'k1111', naam: 'Huis' }, items }, archief ? { archief } : {}));
    const hoofd = (inst) => JSON.stringify({ versie: FORMAAT, instellingen: inst || {}, mappen: { k1111: { naam: 'Huis' } }, items: {} });
    const tel = (od) => { const j = JSON.parse(od.bestanden['doen_k1111.json'].tekst); return Object.keys(j.archief || {}).length + '/' + Object.keys(j.items).join(); };
    /* 1. Een nieuw apparaat (geen kopie): OneDrive heeft Archief 1000 en Gedaan 1 jaar. De eerste ronde kortte het
          archief in naar de standaard (500) en ruimde een item van 5 maanden op. */
    { const od = onedrive(null), nu = new Date(), archief = {};
      for (let i = 0; i < 800; i++) archief['a' + String(i).padStart(4, '0')] = { naam: 'Regel ' + i, tijd: tijd(new Date(nu.getTime() - (i + 1) * 3600e3)) };
      od.zet('doen.json', hoofd({ archief: { bewaren: '1000' }, gedaan: { bewaren: '1j' } }));
      od.zet('doen_k1111.json', huis({ h0001: { naam: 'Kraan gerepareerd', klaar: tijd(new Date(nu.getFullYear(), nu.getMonth() - 5, 10)) }, h0002: { naam: 'Open actie' } }, archief));
      const voor = od.bestanden['doen_k1111.json'].eTag;
      const w = await start(od, {}); await rust(8000); await slaap(300);
      controle('nieuw apparaat, instelling boven de standaard: de eerste ronde laat het archief (800) en het gedane item van 5 maanden staan en schrijft het mapbestand niet', tel(od) === '800/h0001,h0002' && od.bestanden['doen_k1111.json'].eTag === voor && w.eval('sync.fout') === '', tel(od));
      /* Wel inkorten als de instelling dat zegt: verlagen naar 500 op dit apparaat. */
      w.eval("kiesMap('k1111')"); await rust(6000);
      await w.eval("handelen([{ actie: 'instelling', naam: 'archief', veld: 'bewaren', oud: '1000', nieuw: '500' }])"); await slaap(2200); await rust(8000);
      /* Het mapbestand wordt pas weer uitgerekend als er iets voor is (of de volgende dag): een wijziging in de map. */
      await w.eval("handelen([{ actie: 'nieuw', soort: 'item', b: 'k1111', id: 'zz777', velden: { naam: 'Nieuw' } }])"); await slaap(2200); await rust(8000);
      controle('de instelling op dit apparaat verlaagd naar 500: bij de eerstvolgende ronde voor de map is het archief 500 (de verse instelling telt, ook naar beneden)', tel(od).indexOf('500/') === 0 && /"bewaren":"500"/.test(od.bestanden['doen.json'].tekst), tel(od) + ' ' + w.eval('sync.fout'));
      w.close(); }
    /* 1b. De kern: instellingen onbekend (false) ruimt niet op en kort niet in; met instellingen wel. */
    { const od = onedrive(null), nu = new Date(), archief = {};
      for (let i = 0; i < 600; i++) archief['a' + String(i).padStart(4, '0')] = { naam: 'Regel ' + i, tijd: tijd(new Date(nu.getTime() - (i + 1) * 3600e3)) };
      const tekst = huis({ h0001: { naam: 'Oud', klaar: tijd(new Date(nu.getFullYear(), nu.getMonth() - 5, 10)) } }, archief);
      const w = await start(od, {}); await rust(1500);
      const uit = (inst) => { const r = w.eval('synchroniseer')(tekst, [], new Date(), undefined, inst, ''); const j = JSON.parse(r.tekst || tekst); return [r.ok, !!r.gewijzigd, Object.keys(j.archief || {}).length, Object.keys(j.items).length].join(); };
      controle('kern: zonder bekende instellingen (false) niets opruimen en niets inkorten; met de standaard (leeg object) wel: 500 regels en het oude item naar het archief of weg', uit(false) === 'true,false,600,1' && /^true,true,500,0$/.test(uit({})), uit(false) + ' | ' + uit({}));
      w.close(); }
    /* 2. Geen kopie van het hoofdbestand en van de map, wel een wachtende wijziging voor die map: hij kwam vóór
          doen.json aan de beurt, telde als onbekend en verviel. */
    { const od = onedrive(null);
      od.zet('doen.json', hoofd()); od.zet('doen_k1111.json', huis({ h0001: { naam: 'Kraan' } }));
      const w = await start(od, { gekozen: 'k1111', wachtrij: [{ actie: 'nieuw', soort: 'item', b: 'k1111', id: 'zz999', velden: { naam: 'Offline toegevoegd' }, hid: 'abc123', t: '2026-12-13T10:00', tu: '2026-12-13T09:00', fv: FORMAAT }] });
      await rust(8000); await slaap(400);
      const eersteRonde = [/Offline toegevoegd/.test(od.bestanden['doen_k1111.json'].tekst), w.eval('wachtrij.length'), w.eval('acties.map((a) => a.naam).sort().join()'), w.document.querySelectorAll('.melding').length].join('|');
      controle('wachtende wijziging voor een map zonder kopie: in de eerste ronde verstuurd (na het hoofdbestand), niets vervallen, geen melding; de gekozen map staat meteen in beeld', eersteRonde === 'true|0|Kraan,Offline toegevoegd|0', eersteRonde);
      { const put = od.verzoeken.findIndex((x) => /^PUT .*doen_k1111/.test(x)), hoofdVoor = od.verzoeken.slice(0, put).filter((x) => /^GET .*approot:\/doen\.json\?/.test(x)).length;
        controle('in één ronde: het hoofdbestand is één keer opgevraagd voordat de map wordt geschreven (de map wacht niet op een tweede ronde)', put !== -1 && hoofdVoor === 1, put + ' ' + hoofdVoor + ' ' + od.verzoeken.slice(0, 8).join(' | ')); }
      controle('de volgorde van de verzoeken: eerst doen.json, dan de map', (() => { const v = od.verzoeken.filter((x) => /^GET .*(doen\.json|doen_k1111\.json)/.test(x)).map((x) => (/doen_k1111/.test(x) ? 'map' : 'hoofd')); return v.indexOf('hoofd') < v.indexOf('map') && v.indexOf('map') !== -1; })(), od.verzoeken.slice(0, 6).join(' | '));
      w.close(); }
    /* 2b. Het hoofdbestand is niet te lezen: een map zonder kopie wacht (niets vervalt). */
    { const od = onedrive(null);
      od.zet('doen.json', 'geen json'); od.zet('doen_k1111.json', huis({ h0001: { naam: 'Kraan' } }));
      const w = await start(od, { gekozen: 'k1111', wachtrij: [{ actie: 'nieuw', soort: 'item', b: 'k1111', id: 'zz998', velden: { naam: 'Wacht' }, hid: 'abc124', t: '2026-12-13T10:00', tu: '2026-12-13T09:00', fv: FORMAAT }] });
      await rust(8000); await slaap(400);
      controle('de volgorde van een ronde: het hoofdbestand vóór een map die dit apparaat alleen nog niet heeft opgehaald', w.eval('rondeBestanden().join("|")') === '|k1111', w.eval('rondeBestanden().join("|")'));
      controle('hoofdbestand onleesbaar: de wijziging voor de map blijft in de wachtrij (niet "map bestaat niet meer")', w.eval('wachtrij.length') === 1 && !/bestaat niet/.test(JSON.stringify((await w.__doen.kvGet('logboek')) || [])), w.eval('wachtrij.length') + ' ' + JSON.stringify((await w.__doen.kvGet('logboek')) || []).slice(0, 200));
      w.close(); }
    /* 3. Een ronde schrijft doen.json en breekt af bij het mapbestand: de kopie van doen.json werd nooit bewaard. */
    { const idb = new fakeIdb.IDBFactory(), od = onedrive(null);
      od.zet('doen.json', hoofd()); od.zet('doen_k1111.json', huis({ h0001: { naam: 'Kraan' } }));
      const w = await start(od, {}, idb); await rust(8000); w.eval("kiesMap('k1111')"); await rust(8000); await slaap(300);
      const echt = od.fetch; let stuk = true;
      od.fetch = async (url, init) => { if (stuk && /doen_k1111|id-doen_k1111/.test(url)) throw new TypeError('Failed to fetch'); return echt(url, init); };
      await w.eval("handelen([{ actie: 'zet', soort: 'map', b: '', id: 'k1111', veld: 'naam', oud: 'Huis', nieuw: 'Thuis' }, { actie: 'nieuw', soort: 'item', b: 'k1111', id: 'zz999', velden: { naam: 'Melk' } }])");
      await slaap(2500); await rust(6000);
      const k1 = await lees(idb, 'kopie'), q1 = await lees(idb, 'wachtrij');
      controle('afgebroken ronde: wat al geschreven was (doen.json) staat als kopie op het apparaat, met de eTag van OneDrive; alleen de wijziging voor de map wacht nog', /Thuis/.test(od.bestanden['doen.json'].tekst) && /Thuis/.test(k1.tekst) && k1.eTag === od.bestanden['doen.json'].eTag && q1.length === 1 && q1[0].velden.naam === 'Melk' && w.eval('sync.fout') !== '', [k1.eTag, od.bestanden['doen.json'].eTag, q1.length, w.eval('sync.fout')].join(' '));
      stuk = false; w.eval('planSync(0, true)'); await slaap(500); await rust(8000); await slaap(300);
      controle('de volgende ronde lukt: Melk in OneDrive, wachtrij leeg', /Melk/.test(od.bestanden['doen_k1111.json'].tekst) && (await lees(idb, 'wachtrij')).length === 0 && w.eval('sync.fout') === '');
      w.close();
      const od2 = onedrive(null); od2.fetch = async () => { throw new TypeError('Failed to fetch'); };
      const w2 = await start(od2, {}, idb); Object.defineProperty(w2.navigator, 'onLine', { value: false, configurable: true }); await slaap(1500);
      controle('zonder verbinding opnieuw geopend: de eigen wijziging staat er (de map heet Thuis)', w2.eval("centraalModel.mappen.get('k1111').naam") === 'Thuis' && w2.eval('acties.map((a) => a.naam).sort().join()') === 'Kraan,Melk', w2.eval("centraalModel.mappen.get('k1111').naam"));
      w2.close(); }
    /* 5. Alleen op wifi, op mobiel netwerk: een map zonder kopie wordt niet opgehaald, maar zegt dat hij wacht, met een knop. */
    { const od = onedrive(null);
      od.zet('doen.json', JSON.stringify({ versie: FORMAAT, instellingen: {}, mappen: { k1111: { naam: 'Huis' }, k2222: { naam: 'Werk' } }, items: {} }));
      od.zet('doen_k1111.json', huis({ h0001: { naam: 'Kraan' } }));
      od.zet('doen_k2222.json', JSON.stringify({ versie: FORMAAT, map: { id: 'k2222', naam: 'Werk' }, items: { w0001: { naam: 'Mail' } } }));
      const w = await start(od, { formaatNagekeken: FORMAAT + '+notities' }), d = w.document;
      await rust(8000); w.eval("kiesMap('k1111')"); await slaap(300); await rust(8000);
      Object.defineProperty(w.navigator, 'connection', { value: { type: 'cellular', addEventListener() {} }, configurable: true });
      w.eval("alleenWifi = true; keuzeBewaren('alleenWifi')"); await stil(60);
      const v1 = od.verzoeken.length;
      w.eval("kiesMap('k2222')"); await slaap(1000); await rust(4000); await slaap(300);
      const regel = () => d.querySelector('#doenLijst .leegregel'), knop = () => d.getElementById('wifiNuOphalen');
      controle('Werk gekozen op mobiel netwerk: geen verzoeken, en in de lijst staat "Wacht op wifi" met de knop Nu ophalen', od.verzoeken.length === v1 && w.eval('wifiWacht()') === true && !!regel() && /^Wacht op wifi/.test(regel().textContent) && !!knop() && knop().textContent === 'Nu ophalen', (regel() ? regel().textContent : 'geen regel') + ' ' + (od.verzoeken.length - v1));
      knop().click(); await slaap(600); await rust(6000); await slaap(300);
      controle('Nu ophalen: de map wordt opgehaald (alleen deze keer) en staat in beeld; de regel is weg', w.eval('acties.map((a) => a.naam).join()') === 'Mail' && !knop() && w.eval('!!kopieVan("k2222")'), w.eval('acties.map((a) => a.naam).join()') + ' ' + w.eval('sync.fout'));
      w.close(); }
    /* 6. Terugzetten van een hoofdbestand met lagere bewaarinstellingen: het staat erbij vóór je bevestigt. */
    { const od = onedrive(null);
      od.zet('doen.json', hoofd({ archief: { bewaren: '1000' }, gedaan: { bewaren: '1j' } })); od.zet('doen_k1111.json', huis({ h0001: { naam: 'Kraan' } }));
      const w = await start(od, {}); await rust(8000);
      const lager = (inst, map) => w.eval('bewaarLager')(w.eval('leesBestand')(JSON.stringify(Object.assign({ versie: FORMAAT, instellingen: inst, items: {} }, map ? { map: { id: 'k1111', naam: 'Huis' } } : { mappen: {} }))).model);
      controle('bewaarLager: lager aantal en kortere tijd worden genoemd; gelijk of hoger niets; een mapbestand niets', lager({ archief: { bewaren: '500' }, gedaan: { bewaren: '3m' } }) === 'Gedaan bijhouden gaat van 1000 naar 500; Terugzetten kan gaat van 1 jaar naar 3 maanden. Wat daarbuiten valt, verdwijnt.' && lager({ archief: { bewaren: '0' }, gedaan: { bewaren: '1j' } }) === 'Gedaan bijhouden gaat van 1000 naar uit. Wat daarbuiten valt, verdwijnt.' && lager({ archief: { bewaren: '1000' }, gedaan: { bewaren: '1j' } }) === '' && lager({ archief: { bewaren: '5000' } }) === 'Terugzetten kan gaat van 1 jaar naar 3 maanden. Wat daarbuiten valt, verdwijnt.' && lager({ archief: { bewaren: '500' } }, true) === '', lager({ archief: { bewaren: '500' }, gedaan: { bewaren: '3m' } }) + ' | ' + lager({ archief: { bewaren: '5000' } }));
      od.zet('backups/doen_backup_20261120.json', hoofd({ archief: { bewaren: '500' }, gedaan: { bewaren: '1j' } }));
      const d = w.document; d.getElementById('tab-instellingen').click(); await stil(50); await w.eval('backupsOpenen()'); await slaap(300);
      d.querySelector('.backupbestand[data-b=""]').click(); await stil(80);
      [...d.querySelectorAll('.backuprij')].find((r) => /20 nov/.test(r.textContent)).click(); await slaap(400);
      const k = d.getElementById('keuze');
      controle('venster Backups, een hoofdbestand met een lagere instelling: "Let op" met wat er verandert, vóór de knop Terugzetten', !!k && /Let op/.test(k.textContent) && /Gedaan bijhouden gaat van 1000 naar 500/.test(k.textContent) && !!k.querySelector('.rij.letop'), k && k.textContent.slice(0, 300));
      w.eval('sluitKeuze(); backupSluiten()'); await stil(40);
      w.close(); }
    /* 7. Afgemeld in een ander venster terwijl hier een ronde loopt: geen backupdag en geen logregel meer. */
    { const od = onedrive('actie;Brood\n'), w = await start(od, {}); await rust(4000);
      const voor = JSON.stringify([await w.__doen.kvGet('backupDag'), ((await w.__doen.kvGet('logboek')) || []).length]);
      await w.eval("(async () => { sync.bezig = true; await kvDel('auth'); await backupDagZetten('', '20990101'); await logboek(['proefregel na afmelden']); sync.bezig = false; })()"); await slaap(300);
      const na = JSON.stringify([await w.__doen.kvGet('backupDag'), ((await w.__doen.kvGet('logboek')) || []).length]);
      controle('afgemeld tijdens een ronde: de dag van de backup en het logboek blijven zoals ze waren', voor === na, voor + ' -> ' + na);
      await w.eval("(async () => { await backupDagZetten('', '20990102'); await logboek(['proefregel zonder ronde']); })()"); await slaap(300);
      controle('buiten een ronde (niet aangemeld gebruiken) schrijven ze gewoon', JSON.stringify(await w.__doen.kvGet('backupDag')).indexOf('20990102') !== -1 && /proefregel zonder ronde/.test(JSON.stringify(await w.__doen.kvGet('logboek'))));
      w.close(); }
    /* 4. De browser breekt het vastleggen af (alleen abort op de transactie, zoals bij een volle opslag). */
    { const idb = new fakeIdb.IDBFactory(); let breek = false;
      await new Promise((ok) => { const r = idb.open('proef', 1); r.onupgradeneeded = () => r.result.createObjectStore('x'); r.onsuccess = () => {
        const t = r.result.transaction('x', 'readwrite'), st = t.objectStore('x'), P = Object.getPrototypeOf(st), put = P.put;
        P.put = function (...a) { const req = put.apply(this, a), tx = this.transaction; tx.__laatste = req; req.addEventListener('success', () => { if (breek && tx.__laatste === req) { try { tx.abort(); } catch (e) { /* al afgelopen */ } } }); return req; };
        t.oncomplete = () => { r.result.close(); ok(); }; }; });
      const od = onedrive('actie;Brood\n'), w = await start(od, {}, idb); await rust(5000);
      Object.defineProperty(w.navigator, 'onLine', { value: false, configurable: true });
      breek = true; let klaar = 'hangt';
      w.eval("window.__p = handelen([{ actie: 'nieuw', soort: 'item', id: 'zz999', velden: { naam: 'Melk' } }])"); w.__p.then(() => { klaar = 'opgelost'; }, () => { klaar = 'afgewezen'; });
      await slaap(1500);
      controle('afgebroken bewaring: de app blijft niet wachten en toont "Opslaan niet gelukt"', klaar !== 'hangt' && w.eval('!!$(M.opslag)') === true, klaar + ' ' + w.eval('!!$(M.opslag)'));
      Object.defineProperty(w.navigator, 'onLine', { value: true, configurable: true }); w.eval('planSync(0, true)'); await slaap(4000);
      controle('en het synchroniseren blijft niet hangen (de ronde loopt af; de wijziging gaat alsnog naar OneDrive)', w.eval('sync.bezig') === false && /Melk/.test(od.bestanden['doen.json'].tekst), String(w.eval('sync.bezig')));
      breek = false; w.close(); }
  }

  /* 5zEY. Klokafronding (14 dec): een tijd zonder gemeten klokverschil is al op de minuut afgekapt; na de correctie mag hij
     niet nog eens naar beneden vallen. De wijziging viel dan een minuut te vroeg (gevonden doordat 5zC4 soms faalde). */
  if (deel('5zEY klokcorrectie: een afgekapte tijd valt na de correctie niet een minuut te vroeg (14 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(2500);
    const proef = async (sch, tu) => { w.eval('centraalKopie').scheef = sch; const h = { tuRuw: true, tu }; w.__proefH = h; await w.eval('klokTijdenCorrigeren(null, "", null, "", [__proefH])'); return h.tu + (h.tuRuw ? ' ruw' : ''); };
    controle('klok 5 min voor, gemeten met 40 ms netwerktijd: 06:30 wordt 06:25 (was 06:24)', await proef(300040, '2026-12-14T06:30') === '2026-12-14T06:25', await proef(300040, '2026-12-14T06:30'));
    controle('klok 5 min voor, precies gemeten: 06:25', await proef(300000, '2026-12-14T06:30') === '2026-12-14T06:25');
    controle('klok 5 min achter: 06:20 wordt 06:25', await proef(-300040, '2026-12-14T06:20') === '2026-12-14T06:25', await proef(-300040, '2026-12-14T06:20'));
    controle('klok 3 min 20 s voor: binnen de minuut die er het dichtst bij ligt', await proef(200000, '2026-12-14T06:30') === '2026-12-14T06:27', await proef(200000, '2026-12-14T06:30'));
    controle('verschil onder de grens (20 s): de tijd blijft zoals hij was', await proef(20000, '2026-12-14T06:30') === '2026-12-14T06:30');
    w.close();
  }

  /* 5zGM. Meelopen (stap D2b): de nieuwe sync loopt onzichtbaar mee. De regels staan in meeloper-tests.cjs; hier de aansluiting
     op de app: de schakelaar, de regel, kopiëren, afmelden, en dat er met de schakelaar uit niets verandert. */
  if (deel('5zGM meelopen: de nieuwe sync loopt onzichtbaar mee')) {
    const od = onedrive('actie;Schilder bellen\nactie;Melk\n'), { mee, stand, venster } = metProef(od);
    const idb = new (require('fake-indexeddb').IDBFactory)(), open = [], echtOpen = idb.open.bind(idb); idb.open = (n, v) => { open.push(n); return echtOpen(n, v); };
    const w = await start(od, null, idb), d = w.document; venster(w);
    let klembord = ''; Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async (t) => { klembord = t; } }, configurable: true });
    await rust(2500); d.getElementById('tab-instellingen').click(); await stil(60);
    const log = async () => (await w.__doen.kvGet('meeloopLog')) || null, regel = () => (d.getElementById('meelopenRegel').hidden ? '' : d.getElementById('meelopenStatus').textContent);
    const tot = async (f, ms) => { for (let t = 0; t < (ms || 8000) && !(await f()); t += 50) await slaap(50); };
    const naam = async (nieuw) => { const a = w.eval("acties.find((x) => /^Melk/.test(x.naam))"); w.__doen.handelen([{ actie: 'zet', soort: 'item', id: a.id, veld: 'naam', oud: a.naam, nieuw }]); await stil(60); };
    await naam('Melk 1'); await rust(2500);
    controle('uit (standaard): geen opslag, geen logboek, geen verzoek en geen regel', instStand(d, 'meelopen') === 'Uit' && !open.includes('doen-sync-proef') && !(await log()) && !mee.length && regel() === '', [open.join(), mee.length, regel()].join(' / '));
    d.getElementById('meelopen').click(); await stil(20);
    controle('de naam van het toestel is altijd een geldige (2.000 keer)', w.eval('Array.from({ length: 2000 }, meeProfiel).every(Synckern.profielGeldig)'));
    controle('aan: meteen bezig, en onthouden', instStand(d, 'meelopen') === 'Aan' && /^(Bezig|Gelijk)/.test(regel()) && (await w.__doen.kvGet('meelopen')) === '1', regel());
    await tot(() => /^Gelijk/.test(regel())); const l1 = await log();
    controle('de gegevens staan klaar in de eigen map, en de regel zegt Gelijk met de tijd', /^Gelijk · \d\d:\d\d$/.test(regel()) && l1.begonnen && l1.aantal === 2 && mee.length > 5 && mee.every((x) => x.indexOf('/v2/proef') !== -1 || x.indexOf('https://download/') !== -1 || x.indexOf('/items/') !== -1), regel() + ' ' + JSON.stringify(l1) + ' ' + mee.length);
    const n1 = mee.filter((x) => x.startsWith('PUT')).length; await naam('Melk 2'); await rust(2500); await tot(() => mee.filter((x) => x.startsWith('PUT')).length > n1);
    controle('een wijziging in de app gaat ook met de nieuwe sync mee; de gewone sync werkt als altijd', mee.filter((x) => x.startsWith('PUT')).length > n1 && w.eval('meeloper.kopie()').includes('"wijzigingen":1') && /Melk 2/.test(R(od.bestanden['doen.json'].tekst)));
    d.getElementById('meelopenKopie').click(); await stil(40);
    controle('Kopiëren: het logboek zonder namen of teksten, met het verbruik van de app en de meeloper', /^Meelopen \{/.test(klembord) && !/Melk|Schilder/.test(klembord) && /"app":\[\d+,\d+,\d+\]/.test(klembord) && /"mee":\[\d+,\d+,\d+\]/.test(klembord) && regel() === 'Gekopieerd', klembord.slice(0, 300) + ' ' + regel());
    stand.weiger = 401; const v = w.eval('meeloper'); await w.eval("meeHaal('/me/drive/special/approot:/v2/proef/wijzer:/children', {})"); await naam('Melk 3'); await rust(2500);
    controle('OneDrive weigert de meeloper: de app merkt er niets van', !w.eval('sync.fout') && w.eval('sync.aanmelden') === false && /Melk 3/.test(R(od.bestanden['doen.json'].tekst)) && !d.querySelector('#meldingen .melding') && w.eval('meeloper') === v, w.eval('JSON.stringify([sync.fout, sync.aanmelden])'));
    stand.weiger = 0; w.close(); vensters.length = 0; const start2 = open.length;
    const w2 = await start(od, null, idb), d2 = w2.document; venster(w2); await rust(2500);
    const regel2 = () => (d2.getElementById('meelopenRegel').hidden ? '' : d2.getElementById('meelopenStatus').textContent); d2.getElementById('tab-instellingen').click(); await stil(60);
    controle('na opnieuw openen gaat hij vanzelf verder, zonder opnieuw te beginnen', instStand(d2, 'meelopen') === 'Aan' && open.slice(start2).includes('doen-sync-proef') && JSON.parse(w2.eval('meeloper.kopie()')).begonnen && !!JSON.parse(w2.eval('meeloper.kopie()')).ritme, regel2());
    /* Drie fouten: hij gaat zelf uit, de app werkt door. */
    w2.eval('meeloper.stop(); { const o = meeOmgeving(); o.live = () => { throw new Error("kapot"); }; meeloper = meeloperMaak(o); meeloper.start(); }');
    await tot(() => w2.eval('!!JSON.parse(meeloper.kopie()).ritme'));
    const naam2 = async (nieuw) => { const a = w2.eval("acties.find((x) => /^Melk/.test(x.naam))"); w2.__doen.handelen([{ actie: 'zet', soort: 'item', id: a.id, veld: 'naam', oud: a.naam, nieuw }]); await stil(40); };
    await naam2('Melk 4'); await naam2('Melk 5'); await naam2('Melk 6'); await rust(2500);
    controle('drie fouten: hij zet zichzelf uit en zegt dat; de app werkt gewoon door', instStand(d2, 'meelopen') === 'Uit' && /^Uit door een fout · /.test(regel2()) && w2.eval('meeloper') === null && typeof (await w2.__doen.kvGet('meelopen')) === 'number' && /Melk 6/.test(R(od.bestanden['doen.json'].tekst)), instStand(d2, 'meelopen') + ' ' + regel2());
    d2.getElementById('meelopen').click(); await tot(() => /^Gelijk/.test(regel2())); controle('weer aan: hij sluit weer aan', /^Gelijk/.test(regel2()) && JSON.parse(w2.eval('meeloper.kopie()')).bedoeld.verwacht >= 1, regel2());
    const weg = []; const echtWeg = idb.deleteDatabase.bind(idb); idb.deleteDatabase = (n) => { weg.push(n); return echtWeg(n); };
    /* Weggeklikt terwijl er gewist wordt: het logboek mag er dan niet weer in komen. */
    w2.eval("kvDel = ((echt) => async (k) => { await echt(k); if (k === 'meeloopLog' && meeloper) meeloper.verborgen(); })(kvDel)");
    await w2.eval('afmelden()'); await stil(100); await slaap(300);
    controle('afgemeld: de meeloper stopt, zijn opslag en logboek zijn weg en de schakelaar staat uit', weg.includes('doen-sync-proef') && w2.eval('meeloper') === null && !(await w2.__doen.kvGet('meeloopLog')) && w2.eval('meeAan') === false && !(await idb.databases()).some((x) => x.name === 'doen-sync-proef'), weg.join() + ' ' + JSON.stringify(await w2.__doen.kvGet('meeloopLog')));
    w2.close();
  }

  /* 5zGO. Meelopen raakt de gewone gegevens niet, en hoort alles wat de app doet (review van D2b). */
  if (deel('5zGO meelopen: alleen lezen, en niets missen')) {
    /* Al nagekeken: anders haalt de app bij de eerste start zelf alle mappen op. */
    const NAGEKEKEN = new Function('FORMAAT', 'return ' + /const NAGEKEKEN = ([^;]+);/.exec(html)[1])(FORMAAT);
    const map = (id, naam, items) => JSON.stringify({ versie: FORMAAT, map: { id, naam }, items: items || {} }), doen = (mappen, items) => JSON.stringify({ versie: FORMAAT, mappen, items: items || { los1: { naam: 'Los' } } });
    const maak = async (bestanden) => { const od = onedrive(null), p = metProef(od), idb = new (require('fake-indexeddb').IDBFactory)(); for (const [n, t] of Object.entries(bestanden)) od.zet(n, t); const w = await start(od, { formaatNagekeken: NAGEKEKEN }, idb); p.venster(w); await rust(2500); await stil(60); return Object.assign({ w, d: w.document, od, idb }, p); };
    const tot = async (f, ms) => { for (let t = 0; t < (ms || 8000) && !(await f()); t += 50) await slaap(50); }, soort = (w) => w.eval('meeloper ? meeloper.stand().soort : ""'), log = (w) => JSON.parse(w.eval('meeloper.kopie()')), meld = (d) => [...d.querySelectorAll('#meldingen .melding')].map((x) => x.textContent.slice(0, 60)).join(' | ');
    const schreef = (x) => x.od.verzoeken.filter((v) => /^(PUT|DELETE|POST|PATCH)/.test(v)).length;
    for (const [naam, stuk] of [['een mapbestand ontbreekt', null], ['een mapbestand is beschadigd', '{kapot']]) {
      const x = await maak({ 'doen.json': doen({ mapa: { naam: 'A' }, mapb: { naam: 'B' } }), 'doen_mapa.json': map('mapa', 'A'), 'doen_mapb.json': stuk || map('mapb', 'B', { itb1: { naam: 'y' } }) }); if (!stuk) { x.w.eval("kiesMap('mapb')"); await rust(2500); x.w.eval("kiesMap('')"); await rust(2500); delete x.od.bestanden['doen_mapb.json']; }
      const voor = JSON.stringify(Object.keys(x.od.bestanden)), eerst = meld(x.d); const n0 = schreef(x);
      x.w.eval('meeZet(true)'); await tot(() => log(x.w).vers, 4000); await slaap(300);
      controle(naam + ': de app schrijft niets, meldt niets en houdt geen fout over; het logboek zegt waarom er niet begonnen is', schreef(x) === n0 && JSON.stringify(Object.keys(x.od.bestanden)) === voor && meld(x.d) === eerst && !x.w.eval('sync.fout') && log(x.w).vers === 'doen_mapb.json' && !log(x.w).begonnen, [schreef(x) - n0, meld(x.d), x.w.eval('sync.fout'), JSON.stringify(log(x.w))].join(' / ')); x.w.close(); }
    { const x = await maak({ 'doen.json': doen({ mapa: { naam: 'A' } }), 'doen_mapa.json': map('mapa', 'A', { ita1: { naam: 'oud', klaar: '2025-01-02T10:00' }, ita2: { naam: 'open' } }) }), n = schreef(x), tekst = x.od.bestanden['doen_mapa.json'].tekst;
      x.w.eval('meeZet(true)'); await tot(() => soort(x.w) === 'gelijk'); const l = log(x.w), zoek = x.w.eval('sync.zoek.size + " " + modellen.has("mapa") + " " + kopieen.has("mapa")');
      controle('een map die niet open is: wel meegenomen, maar niet geschreven, geen backup en niet ingelezen in de app', l.aantal === 4 && schreef(x) === n && x.od.bestanden['doen_mapa.json'].tekst === tekst && zoek === '0 false false', [l.aantal, schreef(x) - n, zoek].join(' / '));
      const gelezen = x.od.verzoeken.length; await x.w.eval('meeVers()'); controle('niets veranderd: één verzoek (de lijst), en geen enkel bestand opnieuw', x.od.verzoeken.length === gelezen + 1, x.od.verzoeken.slice(gelezen).join(' | '));
      await x.w.eval('meeGelezen.clear(); meeVers()'); controle('wat de app zelf al opgehaald had, haalt de meeloper niet nog eens', x.w.eval('[...meeGelezen.keys()].join()') === 'doen_mapa.json', x.w.eval('[...meeGelezen.keys()].join()'));
      /* Een map verwijderen en dat ongedaan maken. */
      x.w.__doen.handelen([{ actie: 'zet', soort: 'item', b: '', id: 'los1', veld: 'naam', oud: 'Los', nieuw: 'Los 2' }]); await rust(3000);
      const wijz = log(x.w).wijzigingen; x.w.eval("mapVerwijderen('mapa')"); await tot(() => [...x.d.querySelectorAll('button')].some((b) => b.textContent === 'Verwijderen'), 5000); [...x.d.querySelectorAll('button')].filter((b) => b.textContent === 'Verwijderen').pop().click(); await stil(100);
      const weg = x.w.eval("centraalModel.mappen.has('mapa')"); [...x.d.querySelectorAll('#meldingen button')].find((b) => /Ongedaan/.test(b.textContent)).click(); await stil(100); await rust(3000); await slaap(200); const v = await x.verschil(x.w);
      controle('map verwijderd en ongedaan gemaakt: de meeloper hoort allebei, en er is geen verschil', !weg && x.w.eval("centraalModel.mappen.has('mapa')") && log(x.w).wijzigingen === wijz + 2 && v === '4  {}', [weg, log(x.w).wijzigingen - wijz, v].join(' / '));
      /* Een backup terugzetten. */
      const gelukt = await x.w.eval('terugzetten(' + JSON.stringify(doen({ mapa: { naam: 'A' } }, { los1: { naam: 'uit de backup' }, los3: { naam: 'erbij' } })) + ')'); const na = log(x.w);
      controle('een backup teruggezet: alles kan anders zijn, dus niets daarvan telt als fout', gelukt === true && na.gemist && na.alles && /backup/.test(Object.keys(na.niet).join()), JSON.stringify([gelukt, na.gemist, na.alles, na.niet]));
      /* Een map die elders verwijderd is: wat hier nog wachtte, vervalt. */
      Object.defineProperty(x.w.navigator, 'onLine', { value: false, configurable: true }); x.w.__doen.handelen([{ actie: 'zet', soort: 'item', b: 'mapa', id: 'ita2', veld: 'naam', oud: 'open', nieuw: 'vervalt' }]); await stil(60); x.w.eval("mapHierWeg('mapa')"); controle('vervallen met een map die elders weg is: de meeloper weet welke', 'ita2 naam' in log(x.w).zelf, JSON.stringify(log(x.w).zelf)); x.w.close(); }
    /* Zwak bereik: alleen de verzoeken van de meeloper mislukken; dat is geen fout van hem. */
    { const x = await maak({ 'doen.json': doen({ mapa: { naam: 'A' } }), 'doen_mapa.json': map('mapa', 'A', { ita1: { naam: 'x' } }) }); x.w.eval('meeZet(true)'); await tot(() => soort(x.w) === 'gelijk'); x.w.eval('Object.assign(MEELOOP, { minuut: 100, rustig: 50, dag: 200, opnieuw: [100, 100, 100, 100] })');
      for (const [naam, soortFout] of [['geen antwoord', () => Promise.reject(new TypeError('Failed to fetch'))], ['te traag', () => { const e = new Error('aborted'); e.name = 'AbortError'; return Promise.reject(e); }], ['antwoord breekt af', () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => { throw new SyntaxError('half'); } })]]) {
        let n = 0; x.stand.vang = (u) => (/approot\/children/.test(u) ? (n++, soortFout()) : null); for (let i = 0; i < 80 && n < 5; i++) { x.w.eval('meeNaRonde()'); await slaap(50); } x.stand.vang = null; const l = x.w.eval('!!meeloper') ? log(x.w) : null;
        controle('zwak bereik (' + naam + '): vijf keer mislukt en hij blijft aan, zonder fout, met de reden in het logboek', !!l && n >= 5 && !l.fouten.length && /^lezen: /.test(l.vers), [n, l && l.vers, JSON.stringify(l && l.fouten)].join(' / ')); if (!l) break; }
      await tot(() => { if (x.w.eval('!!meeloper')) x.w.eval('meeNaRonde()'); return x.w.eval('!!meeloper') && !log(x.w).vers; }, 4000); controle('en is het bereik er weer, dan vergelijkt hij gewoon', x.w.eval('!!meeloper') && !log(x.w).vers && soort(x.w) === 'gelijk');
      /* Uit en afmelden: niets van de gegevens blijft in het geheugen. */
      const vol = x.w.eval('meeGelezen.size'); x.w.eval('meeZet(false)'); const na = x.w.eval('meeGelezen.size'); await x.w.eval('meeVers()'); const weer = x.w.eval('meeGelezen.size'); await x.w.eval('afmelden()'); controle('uitzetten en afmelden: de gelezen bestanden zijn ook uit het geheugen', vol > 0 && na === 0 && weer > 0 && x.w.eval('meeGelezen.size') === 0, [vol, na, weer, x.w.eval('meeGelezen.size')].join()); x.w.close(); }
    /* Wat er gelezen wordt: een lijst in stukken, een ander bestand dan de kopie, een map zonder bestand, een half ingepakt bestand; en de bewaartijd. */
    { const dag = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10) + 'T10:00';
      const x = await maak({ 'doen.json': JSON.stringify({ versie: FORMAAT, instellingen: { gedaan: { bewaren: '1w' }, archief: { bewaren: '0' } }, mappen: { mapa: { naam: 'A' }, mapb: { naam: 'B' }, mapc: { naam: 'Nog leeg' } }, items: { los1: { naam: 'Los' } } }), 'doen_mapa.json': map('mapa', 'A', { ita1: { naam: 'x' }, ita2: { naam: 'gedaan', klaar: dag(25) } }), 'doen_mapb.json': map('mapb', 'B', { itb1: { naam: 'y' } }) });
      await tot(() => x.w.eval('!sync.bezig && !!sync.laatst && !wachtrij.length')); x.od.pagina = 1; x.w.eval('meeZet(true)'); await tot(() => soort(x.w) === 'gelijk'); const l = log(x.w); controle('een lijst in stukken en een nieuwe map zonder bestand: alles gelezen, en begonnen', l.begonnen && l.aantal === 7 && !l.vers, JSON.stringify([l.begonnen, l.aantal, l.vers])); x.od.pagina = 0;
      x.w.eval("kiesMap('mapa')"); await tot(() => !/gedaan/.test(x.od.bestanden['doen_mapa.json'].tekst.split('"items"')[1] || ''), 8000); await rust(1500); const op = !/ita2/.test(x.od.bestanden['doen_mapa.json'].tekst), v = await x.verschil(x.w); controle('de app ruimt een gedane actie op na een week, zoals ingesteld: geen verschil', op && / {2}\{\}$/.test(v), op + ' ' + v);
      x.w.eval("kiesMap('')"); await rust(1500); const kopie = x.w.eval("!!kopieVan('mapa')"); x.od.zet('doen_mapa.json', map('mapa', 'A', { ita1: { naam: 'elders gewijzigd' } })); const naam = await x.w.eval("meeVers().then((g) => g.mappen.get('mapa').items.get('ita1').naam)"); controle('elders gewijzigd: het nieuwe bestand telt, niet de kopie die de app nog heeft', kopie && naam === 'elders gewijzigd', kopie + ' ' + naam);
      const heel = require('zlib').gzipSync(Buffer.from(map('mapb', 'B') + ' '.repeat(2000))); Object.assign(x.od.bestanden['doen_mapb.json'], { bytes: new Uint8Array(heel.subarray(0, heel.length >> 1)), eTag: '"half"' }); const half = await x.w.eval('meeVers()'); controle('een half ingepakt bestand: niet vergelijken, met de naam', half === 'doen_mapb.json', JSON.stringify(half)); x.w.close(); }
    /* Een item dat in twee mappen staat: de app haalt er zelf één weg, het item blijft. En een regel in Archief wijzigen, met de naam van een soort. */
    { const regel = JSON.stringify({ versie: FORMAAT, mappen: { mapa: { naam: 'A' }, mapb: { naam: 'B' } }, items: { los1: { naam: 'Los' } }, archief: { greg01: { naam: 'notitie', tijd: '2026-12-02T10:00' } } });
      const x = await maak({ 'doen.json': regel, 'doen_mapa.json': map('mapa', 'A', { ita1: { naam: 'Bellen' } }), 'doen_mapb.json': map('mapb', 'B') }); x.w.eval('meeZet(true)'); await tot(() => soort(x.w) === 'gelijk');
      x.w.eval("handelen([{ actie: 'logZet', soort: 'archief', b: '', id: 'greg01', notitie: 'erbij' }])"); await tot(() => x.w.eval('!wachtrij.length && !sync.bezig'), 8000); const v1 = await x.verschil(x.w); controle('een regel in Archief wijzigen: alleen dat, ook als hij heet als een soort', / {2}\{\}$/.test(v1) && !Object.keys(log(x.w).niet).length, v1 + ' ' + JSON.stringify(log(x.w).niet));
      x.od.zet('doen_mapa.json', map('mapa', 'A', { ita1: { naam: 'Bellen', ontv: '2026-12-20T10:00' } })); x.od.zet('doen_mapb.json', map('mapb', 'B', { ita1: { naam: 'Bellen' } })); const in2 = (n) => /ita1/.test(x.od.bestanden[n].tekst);
      x.w.eval("kiesMap('mapa')"); await rust(2500); x.w.eval("kiesMap('mapb')"); await tot(() => in2('doen_mapa.json') !== in2('doen_mapb.json'), 8000); await rust(1500); const v2 = await x.verschil(x.w); controle('een item in twee mappen: de app haalt het dubbele weg, en in de nieuwe sync blijft het item bestaan', in2('doen_mapa.json') !== in2('doen_mapb.json') && / {2}\{\}$/.test(v2), [in2('doen_mapa.json'), in2('doen_mapb.json'), v2].join(' '));
      x.w.eval('meeGelezen.clear(); window.__echt = leesBestand; leesBestand = () => { throw new TypeError("kapot"); }'); const fout = await x.w.eval("meeVers().then(() => 'niets', (e) => e.message)"); x.w.eval('leesBestand = window.__echt'); controle('een fout in de code zelf blijft een fout: die telt voor de noodrem', fout === 'kapot', fout); x.w.close(); }
    /* Verstuurd, maar het antwoord kwam niet aan: het staat er wel, dus niets gemist. */
    { const x = await maak({ 'doen.json': doen({}) }); x.w.eval('meeZet(true)'); await tot(() => soort(x.w) === 'gelijk'); let keer = 0; x.stand.vang = (u, i) => { if (!i || i.method !== 'PUT' || !/doen\.json|\/items\/id-/.test(u) || keer) return null; keer++; return x.od.fetch(u, i).then(() => { throw new TypeError('Failed to fetch'); }); };
      x.w.__doen.handelen([{ actie: 'zet', soort: 'item', b: '', id: 'los1', veld: 'naam', oud: 'Los', nieuw: 'verstuurd' }]); await tot(() => keer && x.w.eval('!sync.bezig'), 8000); x.w.eval('planSync(0, true)'); await tot(() => x.w.eval('!wachtrij.length && !sync.bezig'), 10000); await slaap(200); const l = log(x.w); controle('het antwoord op het versturen ging verloren: al verwerkt is niet gemist', keer === 1 && !x.w.eval('wachtrij.length') && !Object.keys(l.zelf).length && !l.gemist, [keer, JSON.stringify(l.zelf), l.gemist].join(' ')); x.w.close(); }
    /* Een map terug uit een backup terwijl zijn bestand weg is, en Leeg beginnen. */
    { const x = await maak({ 'doen.json': doen({ mapa: { naam: 'A' } }), 'doen_mapa.json': map('mapa', 'A', { ita1: { naam: 'x' } }) }); x.w.eval('meeZet(true)'); await tot(() => soort(x.w) === 'gelijk'); delete x.od.bestanden['doen_mapa.json'];
      const ok = await x.w.eval('terugzetten(' + JSON.stringify(map('mapa', 'A', { ita1: { naam: 'uit de backup' } })) + ", false, 'mapa')"), l = log(x.w); controle('een map opnieuw gemaakt uit een backup: alles kan anders zijn', ok === true && l.gemist && l.alles, JSON.stringify([ok, l.gemist, l.alles])); x.w.close(); }
    { const x = await maak({ 'doen.json': doen({}) }); x.w.eval('meeZet(true)'); await tot(() => soort(x.w) === 'gelijk'); Object.defineProperty(x.w.navigator, 'onLine', { value: false, configurable: true }); x.w.__doen.handelen([{ actie: 'zet', soort: 'item', b: '', id: 'los1', veld: 'naam', oud: 'Los', nieuw: 'nooit verstuurd' }]); await stil(60);
      x.w.eval('leegBeginnenVraag()'); await stil(20); [...x.d.querySelectorAll('#keuze button')].find((b) => b.textContent === 'Leeg beginnen').click(); await tot(() => x.w.eval('!wachtrij.length'), 4000); controle('leeg beginnen: wat nog wachtte is hier vervallen, en de meeloper weet welke', 'los1 naam' in log(x.w).zelf, JSON.stringify(log(x.w).zelf)); x.w.close(); }
    /* Gewijzigd en weggegooid op een scherm dat achterliep: het andere apparaat had beide al weggegooid. */
    { const x = await maak({ 'doen.json': doen({}, { los1: { naam: 'Los' }, los2: { naam: 'Twee' }, los3: { naam: 'Drie' } }) }); x.w.eval('meeZet(true)'); await tot(() => soort(x.w) === 'gelijk'); x.od.zet('doen.json', doen({}, { los3: { naam: 'Drie' } }));
      x.w.__doen.handelen([{ actie: 'zet', soort: 'item', b: '', id: 'los1', veld: 'naam', oud: 'Los', nieuw: 'te laat' }, { actie: 'weg', soort: 'item', b: '', id: 'los2' }, { actie: 'zet', soort: 'item', b: '', id: 'los3', veld: 'naam', oud: 'Drie', nieuw: 'gewoon' }]); await tot(() => x.w.eval('!wachtrij.length && !sync.bezig'), 10000); await slaap(200); const l = Object.keys(log(x.w).zelf).sort().join();
      controle('al weg op het andere apparaat: de meeloper weet dat het hier niets deed, en alleen daarvan', l === 'los1 naam,los2', l); x.w.close(); }
    { const x = await maak({ 'doen.json': doen({}) }); x.w.eval('meeZet(true)'); await tot(() => soort(x.w) === 'gelijk'); x.w.eval("meeloper.verborgen()"); await slaap(100); x.w.eval("meeloper.stop(); meeloper = null; handelen([{ actie: 'zet', soort: 'item', b: '', id: 'los1', veld: 'naam', oud: 'Los', nieuw: 'vroeg' }]); meeStart()"); await tot(() => x.w.eval('!!JSON.parse(meeloper.kopie()).ritme')); const l = log(x.w);
      controle('gewijzigd vlak na het openen, voor de meeloper er was: hij weet welke', l.gemist && 'los1 naam' in l.zelf, JSON.stringify([l.gemist, l.zelf])); x.w.eval('uitWachtrij(() => true); clearTimeout(sync.klok)');
      /* Afmelden terwijl de aanmelding net vernieuwd wordt. */
      const a = await x.w.__doen.kvGet('auth'); await x.w.__doen.kvSet('auth', Object.assign({}, a, { accessTot: 0 })); let los, keer = 0; const slot = new Promise((r) => { los = r; });
      x.stand.vang = (u) => (u.includes('/oauth2/v2.0/token') ? (keer++, slot.then(() => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ access_token: 'n', refresh_token: 'n', expires_in: 3600 }) }))) : null); x.w.eval("meeHaal('/me/drive/special/approot:/v2/proef/wijzer:/children', {}).catch(() => {})"); await tot(() => keer, 3000);
      await x.w.eval('afmelden()'); los(); await slaap(300); controle('afgemeld terwijl de aanmelding vernieuwd werd: het antwoord dat daarna komt telt niet, je blijft afgemeld', keer === 1 && !(await x.w.__doen.kvLees('auth')), keer + ' ' + JSON.stringify(await x.w.__doen.kvLees('auth'))); x.w.close(); }
    { const x = await maak({ 'doen.json': doen({}) }); await x.w.__doen.kvSet('auth', Object.assign({}, await x.w.__doen.kvGet('auth'), { accessTot: 0 })); x.stand.vang = (u) => (u.includes('/oauth2/v2.0/token') ? { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ access_token: 'nieuw', refresh_token: 'nieuw', expires_in: 3600 }) } : null); await x.w.eval('toegang()'); controle('vernieuwen zonder af te melden werkt zoals altijd', (await x.w.__doen.kvLees('auth')).access === 'nieuw'); x.w.close(); }
  }

  /* 5zGN. Meelopen op twee keer de echte app (stap D2b, na de review): dagen achter elkaar openen, werken en sluiten op een telefoon en een
     laptop, met de echte oude sync. De klok springt tussen de sessies vooruit. ZAAD en DAGEN: andere en meer dagen. */
  if (deel('5zGQ de proef: de schermen op de nieuwe sync, los van de gewone gegevens')) {
    const od = onedrive('actie;Los\nactie;Kaars;prio=hoog\n'), { mee, nep, neps } = metProef(od, 'proefnr'), leegDrive = () => { for (const n of neps.values()) n.bestanden.clear(); }, idb = new (require('fake-indexeddb').IDBFactory)(), ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef';
    /* Alles wat er in de gewone opslag staat, als tekst. */
    const gewoon = () => new Promise((ja, nee) => { const q = idb.open('doen'); q.onerror = () => nee(q.error); q.onsuccess = () => { const d = q.result, st = d.transaction('kv').objectStore('kv'), k = st.getAllKeys(), v = st.getAll(); v.onsuccess = () => { d.close(); ja(JSON.stringify(k.result.map((x, i) => [x, v.result[i]]))); }; }; });
    let w = await start(od, null, idb); await rust(1500); let d = w.document; const huis = await maakMap(w, d, 'Huis'), vandaag = w.__doen.datumTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'pl001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'pi001', velden: { naam: 'Gras', lijst: 'pl001', datum: vandaag, herhaal: 'week' } }, { actie: 'nieuw', soort: 'item', id: 'pi002', velden: { naam: 'Snoeien', notitie: '[ ] een\n[ ] twee' } }], huis)); await rust(3000);
    w.__doen.kiesMap(huis); w.eval("platLijst = true; keuzeBewaren('platLijst')"); await rust(1500);
    /* Eén wijziging die nog niet verstuurd is: die hoort ook in de proef. */
    od.offline = true; w.eval('planSync = () => {}'); w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'pi003', velden: { naam: 'Nog niet verstuurd' } }], huis)); await stil(60); await slaap(200); w.close(); od.offline = false;
    const voor = await gewoon(), bestanden = JSON.stringify(Object.entries(od.bestanden).map(([n, b]) => [n, b.eTag, b.tekst])), verzoeken = od.verzoeken.length;
    const proef = async () => { const x = await start(od, 'geen', idb, ADRES); await rust(300); for (let i = 0; i < 100 && !x.eval('proefNet.compleet'); i++) await slaap(30); await stil(60); return x; };
    w = await proef(); d = w.document; const namen = () => [...d.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.textContent).sort().join();
    controle('de proef toont de gegevens van de gewone app, ook wat nog niet verstuurd was, met de keuzes van dit apparaat', namen() === 'Gras,Nog niet verstuurd,Snoeien' && w.__doen.gekozen === huis && w.__doen.platLijst === true && d.getElementById('kopNaam').textContent === 'Huis', namen() + ' ' + w.__doen.gekozen);
    controle('in de titelbalk staat alleen het wolkje', d.getElementById('wolkTekst').textContent === '' && !d.getElementById('wolk').hidden);
    const rij = (n) => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === n), item = (id, b) => w.__doen.modelVan(b === undefined ? huis : b).items.get(id);
    /* Gewoon gebruik, via het scherm. */
    const vak = d.getElementById('doenTekst'); vak.focus(); vak.value = 'Uit de proef'; vak.dispatchEvent(new w.Event('input')); await stil(10); d.getElementById('doenInbox').click(); await stil(40); controle('toevoegen', !!rij('Uit de proef'), namen());
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await stil(20);
    rij('Gras').querySelector('.rondje').click(); await slaap(1700); await stil(30); controle('een herhalende afvinken: hij schuift door en de gedane keer staat in Gedaan', item('pi001').datum === w.eval("verschuif('" + vandaag + "', 7, 'dag')") && [...w.__doen.modelVan(huis).items.values()].some((x) => x.van === 'pi001' && x.klaar), JSON.stringify(item('pi001')));
    w.__doen.actieOpenen('pi002'); await stil(40); { const v = d.getElementById('actieNotitie'); v.value = '[x] een\n[ ] twee\n[ ] drie'; v.dispatchEvent(new w.Event('input')); d.getElementById('actieOpslaan').click(); await stil(40); } controle('bewerken: de notitie met vakjes', item('pi002').notitie === '[x] een\n[ ] twee\n[ ] drie', item('pi002').notitie);
    const erbij = await maakMap(w, d, 'Schuur'); await stil(40); controle('een map maken: meteen te kiezen, zonder Laden…', !!erbij && w.__doen.modelVan(erbij) !== null && w.__doen.mapLijst().some((c) => c.naam === 'Schuur'));
    w.__doen.kiesMap(erbij); await stil(40); controle('de nieuwe map is leeg, niet aan het laden', !/Laden|Niet beschikbaar/.test(d.getElementById('doenLijst').textContent) && w.__doen.gekozen === erbij, d.getElementById('doenLijst').textContent);
    w.__doen.kiesMap(huis); await stil(40);
    /* Een map verwijderen: de items staan zonder map, met hun eigen naam; Ongedaan maken zet alles terug. */
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'pi009', velden: { naam: 'Snoeien' } }]); await stil(20);
    w.__doen.mapVerwijderen(huis); await stil(60); { const kn = [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen'); if (kn) kn.click(); await stil(60); }
    const melding = d.getElementById('meldingen').textContent; controle('een map verwijderen: de items staan bij Map?, met hun eigen naam', !w.__doen.model.mappen.has(huis) && !!item('pi002', '') && item('pi002', '').naam === 'Snoeien' && /Huis verwijderd; \d items staan nu in Map\?\./.test(melding), melding);
    [...d.querySelectorAll('#meldingen .knop')].find((b) => b.textContent === 'Ongedaan maken').click(); await stil(60); controle('Ongedaan maken: de map met alles erin terug, en weer gekozen', w.__doen.gekozen === huis && !!item('pi002') && item('pi001').lijst === 'pl001' && !w.__doen.model.items.has('pi002'), w.__doen.gekozen);
    d.getElementById('tab-instellingen').click(); await stil(60);
    { /* Een blok kan ingeklapt zijn: hier telt of de rij en het blok er zijn. */
      const erIs = (id) => { const e = d.getElementById(id), blok = e.closest('.blok'), rij = e.closest('.rij'); return !(rij && rij.hidden) && !blok.hidden && w.getComputedStyle(blok).display !== 'none'; };
      const weg = ['meelopen', 'archiefBewaren', 'gedaanBewaren', 'appToken'], kaal = ['syncPauzeVeld', 'syncPauzeMobielVeld'], er = ['btnLokaal', 'naarBackups', 'donkerStand', 'openMet', 'naarLogboek', 'logboekRegels'].filter((id) => d.getElementById(id));
      controle('Instellingen: geen Versturen na en Meelopen; de rest wel, ook Afmelden', !weg.some(erIs) && !d.getElementById('btnAfmelden').hidden && !d.getElementById('btnAfmelden').parentNode.hidden && d.getElementById('btnAanmelden').hidden && kaal.every((id) => w.getComputedStyle(d.getElementById(id)).display === 'none') && er.length >= 3 && er.every(erIs), weg.filter(erIs).join() + '/' + er.filter((x) => !erIs(x)).join()); }
    { let fout = ''; try { await w.eval("metGrens('https://graph.microsoft.com/v1.0/me')"); } catch (e) { fout = e.message; } controle('een verzoek dat toch gedaan wordt, gaat niet weg', fout === 'geen verbinding', fout); }
    w.eval("donker.stand = 'aan'; keuzeBewaren('donker'); donkerToepassen()"); w.__doen.planSync(0, true); await rust(600); await slaap(300);
    const log = JSON.stringify(await w.__doen.kvGet('logboek')); controle('niets bleef liggen in de vertaling, en geen onverwachte fout', !/Sync:|Onverwachte fout/.test(log), log);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'weet1', veld: 'prio', oud: '', nieuw: 'hoog' }], huis)); await slaap(100); controle('wat niet over kan komen, staat in het logboek', /Sync: item prio geen-record/.test(JSON.stringify(await w.__doen.kvGet('logboek'))));
    const stand = () => JSON.stringify([...w.__doen.modelVan(huis).items.values()].map((x) => [x.id, x.naam, x.notitie, x.datum, x.klaar]).sort()), was = stand(); w.close();
    controle('de gewone opslag is letter voor letter gelijk gebleven', await gewoon() === voor); controle('de gewone bestanden op OneDrive zijn niet gelezen en niet veranderd; alleen in de map van de proef gebeurde iets', mee.length > 5 && mee.every((u) => /\/v2\/proefnr1\/|\/items\/N\d|download\/|children/.test(u)) && od.verzoeken.slice(verzoeken).every((v) => /^GET .*approot\?\$select=name$/.test(v)) && JSON.stringify(Object.entries(od.bestanden).map(([n, b]) => [n, b.eTag, b.tekst])) === bestanden, od.verzoeken.slice(verzoeken).join());
    w = await proef(); d = w.document; controle('de proef opnieuw geopend: verder waar je was, niet opnieuw begonnen', stand() === was && w.__doen.model.mappen.has(erbij), stand() + ' / ' + was); w.close();
    w = await start(od, 'geen', idb); await rust(2500); await slaap(200); d = w.document; controle('de gewone app daarna: alles zoals het was, niets uit de proef, en de wachtende wijziging gaat gewoon weg', w.__doen.modelVan(huis).items.get('pi001').datum === vandaag && ![...w.__doen.modelVan(huis).items.values()].some((x) => x.naam === 'Uit de proef') && !w.__doen.wachtrij.length && /Nog niet verstuurd/.test(od.bestanden['doen_' + huis + '.json'].tekst) );
    w.close(); vensters.length = 0;
    /* Een backup terugzetten, met een tweede venster open; de gewone opslag blijft. */
    { const X = await proef(), G = await start(od, 'geen', idb), knop = (x) => { x.eval('proefNaar = (a) => { window.__naar = a; }'); const k = x.document.getElementById('proefWissel'); k.click(); return k.textContent.trim() + ' ' + x.__naar + ' ' + !k.hidden; }; const uit = [knop(G), knop(X)].join(' | '); X.close(); G.close(); controle('de oude app heeft een knop naar de nieuwe; andersom niet', uit === 'Nieuwe app openen /doen/doen.html true | Nieuwe app openen /doen/doen.html false', uit); }
    {
      const A = await proef(), B = await proef(), basis = await gewoon(), heeft = (x, naam) => [...x.__doen.modelVan(huis).items.values()].some((y) => y.naam === naam); for (const x of [A, B]) x.eval('window.__her = 0; proefHerladen = () => { window.__her++; }');
      controle('vooraf: de proef is nog die van eerder', heeft(A, 'Uit de proef') && heeft(B, 'Uit de proef')); controle('er is geen knop om alles weg te gooien', ![A, B].some((x) => [...x.document.querySelectorAll('button')].some((b) => /Opnieuw beginnen/.test(b.textContent))));
      A.eval('window.__bak = proefBron.records().filter((x) => x.id !== "pi002")'); await A.eval('proefTerugzetten(__bak)'); for (let t = 0; t < 40 && B.eval('!!proefBron'); t++) await slaap(5); B.__doen.handelen(B.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'pi077', velden: { naam: 'Nog net van B' } }], huis)); await slaap(100);
      controle('de proef herlaadt meteen, het andere venster iets later', A.__her === 1 && B.__her === 0, A.__her + ' ' + B.__her); A.close(); const C = await proef(); await slaap(1600); controle('het andere venster is ook herladen', B.__her === 1); B.close();
      controle('precies wat in de backup zat, en wat er daarna in het andere venster nog bij kwam', heeft(C, 'Uit de proef') && !C.__doen.modelVan(huis).items.has('pi002') && heeft(C, 'Nog net van B'), JSON.stringify([...C.__doen.modelVan(huis).items.values()].map((y) => y.naam))); C.close(); controle('en de gewone opslag bleef gelijk', await gewoon() === basis); vensters.length = 0; leegDrive(); }
    /* Een map die niet op dit apparaat staat, wordt bij het begin gehaald. */
    { const nieuw = new (require('fake-indexeddb').IDBFactory)(), g = await start(od, null, nieuw); await rust(2500); await g.eval("kvDel('kopie_" + huis + "')"); g.close(); leegDrive(); const echt = od.fetch, uit = []; for (const hoe of ['net', 'storing']) { od.fetch = async (u, i) => { if (/approot\/children/.test(String(u))) { if (hoe === 'net') throw new TypeError('geen net'); return { ok: false, status: 500, headers: { get: () => null }, json: async () => ({}), text: async () => '' }; } return echt(u, i); }; const x = await start(od, 'geen', nieuw, ADRES); for (let i = 0; i < 60 && !x.eval('proefBron && proefBron.sync().reden'); i++) await slaap(20); uit.push(x.document.getElementById('syncWoord').textContent, /Sync:/.test(JSON.stringify(await x.__doen.kvGet('logboek')))); x.close(); } od.fetch = echt; controle('is die map dan niet te halen: Geen verbinding of een fout van OneDrive, niet een fout van de app', uit.join() === 'Geen verbinding,false,OneDrive geeft een fout,false', uit.join()); vensters.length = 0; }
    { const nieuw = new (require('fake-indexeddb').IDBFactory)(), g = await start(od, null, nieuw); await rust(2500); await g.eval("kvDel('kopie_" + huis + "')"); g.close(); leegDrive(); const van = od.verzoeken.length, x = await start(od, 'geen', nieuw, ADRES); for (let i = 0; i < 100 && !x.eval('proefNet.compleet'); i++) await slaap(30);
      controle('een map die niet op dit apparaat staat, wordt gehaald (alleen lezen) en staat er compleet', !!x.__doen.modelVan(huis) && x.__doen.modelVan(huis).items.size >= 3 && od.verzoeken.slice(van).length > 0 && od.verzoeken.slice(van).every((v) => v.startsWith('GET ')), od.verzoeken.slice(van).join()); x.close(); vensters.length = 0; }
    /* Zonder gewone gegevens: zeggen, en geen gewone opslag maken. */
    { const leeg = new (require('fake-indexeddb').IDBFactory)(), x = await start(od, 'geen', leeg, ADRES); await rust(300); await slaap(150); const dbs = (await leeg.databases()).map((q) => q.name); controle('zonder oude app: Niet aangemeld met de rode stip, en de opslag voor de aanmelding is er', x.document.getElementById('syncWoord').textContent === 'Niet aangemeld' && !x.document.getElementById('wolkStip').hidden && dbs.includes('doen') && !!x.document.getElementById('btnAanmeldenDoen'), dbs.join() + ' ' + x.document.getElementById('syncWoord').textContent); x.close(); vensters.length = 0; }
  }
  if (deel('5zGR de proef: twee vensters, bewaren dat mislukt, terugkomen, een nieuwe dag en een open item')) {
    const od = onedrive('actie;Los\nactie;Kaars\n'), _drive = metProef(od, 'proefnr'), fake = require('fake-indexeddb'), idb = new fake.IDBFactory(), ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef';
    /* Het schrijven naar de opslag van de proef laten mislukken. */
    let vol = false; const DB = fake.IDBDatabase.prototype, echt = DB.transaction; DB.transaction = function (vakken, soort, k) { if (vol && soort === 'readwrite' && this.name === 'doen-proefapp-sync') throw new Error('de opslag is vol'); return echt.call(this, vakken, soort, k); };
    try {
      let g = await start(od, null, idb); await rust(1500); const huis = await maakMap(g, g.document, 'Huis'), vandaag = g.__doen.datumTekst(new Date()), morgen = g.eval("verschuif('" + vandaag + "', 1, 'dag')");
      g.__doen.handelen(g.__doen.metDoel([['ta001', 'Gras'], ['ta002', 'Heg', 'eerst'], ['ta003', 'Lamp']].map(([id, naam, notitie]) => ({ actie: 'nieuw', soort: 'item', id, velden: Object.assign({ naam }, notitie ? { notitie } : {}, id === 'ta003' ? { datum: morgen } : {}) })), huis)); g.__doen.kiesMap(huis); await rust(3000); g.close();
      const open = async () => { const x = await start(od, 'geen', idb, ADRES); await rust(300); for (let i = 0; i < 100 && !x.eval('proefNet.compleet'); i++) await slaap(30); await stil(40); return x; }, namen = (x) => [...x.document.querySelectorAll('#doenLijst .actierij .nm')].map((e) => e.textContent).sort().join(), item = (x, id, b) => { const m = x.__doen.modelVan(b === undefined ? huis : b); return m && m.items.get(id); };
      const zet = (x, id, veld, oud, nieuw) => x.__doen.handelen(x.__doen.metDoel([{ actie: 'zet', soort: 'item', id, veld, oud, nieuw }], huis)), baas = (x) => x.eval('proefBron.staat().baas'), raak = (x) => x.document.body.dispatchEvent(new x.Event('pointerdown', { bubbles: true }));
      const wachtTot = async (f, ms = 4000) => { const tot = Date.now() + ms; while (Date.now() < tot) { if (f()) return true; await slaap(30); } return false; }, meldt = (x) => x.document.getElementById('meldingen').textContent;
      let A = await open(), B = await open(); controle('vooraf: twee vensters in de proef, het laatste is de baas', !baas(A) && baas(B) && namen(A) === namen(B) && namen(A) === 'Gras,Heg,Lamp', namen(A) + ' / ' + namen(B));
      zet(B, 'ta001', 'naam', 'Gras', 'Gras maaien'); controle('wat het ene venster doet, komt vanzelf in het andere', await wachtTot(() => /Gras maaien/.test(namen(A))), namen(A));
      raak(A); controle('een venster dat je aanraakt neemt over', await wachtTot(() => baas(A) && !baas(B))); zet(A, 'ta002', 'prio', '', 'hoog'); controle('en een wijziging daar is meteen te zien', item(A, 'ta002').prio === 'hoog');
      /* Zonder aanraken (een melding of een klok): de wijziging komt even later, en er gaat niets stuk. */
      { const vak = B.document.getElementById('doenTekst'); vak.value = 'Zonder aanraken'; vak.dispatchEvent(new B.Event('input')); B.__doen.actieToevoegen(); controle('een wijziging in het venster dat de baas niet is komt er ook, in beide', await wachtTot(() => /Zonder aanraken/.test(namen(B)) && /Zonder aanraken/.test(namen(A))), namen(B) + ' / ' + namen(A)); vak.blur(); }
      /* De opslag is even vol. */
      raak(A); await wachtTot(() => baas(A)); await slaap(100); vol = true; zet(A, 'ta002', 'naam', 'Heg', 'Heg snoeien'); controle('bewaren mislukt: het scherm klopt en er is een melding', await wachtTot(() => /Opslaan niet gelukt/.test(meldt(A))) && /Heg snoeien/.test(namen(A)), meldt(A));
      vol = false; controle('zodra het weer kan is de melding weg', await wachtTot(() => !/Opslaan niet gelukt/.test(meldt(A)), 6000), meldt(A)); controle('en heeft het andere venster het ook', await wachtTot(() => /Heg snoeien/.test(namen(B))), namen(B));
      /* Het bewerkscherm staat open in A, B wijzigt hetzelfde item. */
      A.__doen.actieOpenen('ta002'); await stil(40); const veld = (id, t) => { const v = A.document.getElementById(id); v.value = t; v.dispatchEvent(new A.Event('input')); }; veld('actieNotitie', 'van A');
      raak(B); await wachtTot(() => baas(B)); zet(B, 'ta002', 'naam', 'Heg snoeien', 'Heg knippen'); controle('een open item: wat je niet aanraakte volgt, wat je typte blijft', await wachtTot(() => A.document.getElementById('actieNaam').value === 'Heg knippen') && A.document.getElementById('actieNotitie').value === 'van A', A.document.getElementById('actieNaam').value);
      raak(A); await wachtTot(() => baas(A)); A.document.getElementById('actieOpslaan').click(); controle('opslaan: beide wijzigingen staan er, in beide vensters', await wachtTot(() => item(B, 'ta002').notitie === 'van A') && item(B, 'ta002').naam === 'Heg knippen' && item(A, 'ta002').notitie === 'van A', JSON.stringify(item(B, 'ta002')));
      /* Het item wordt weggegooid terwijl het open staat. */
      A.__doen.actieOpenen('ta002'); await stil(40); veld('actieNotitie', 'net getypt'); raak(B); await wachtTot(() => baas(B)); B.__doen.handelen(B.__doen.metDoel([{ actie: 'weg', soort: 'item', id: 'ta002' }], huis));
      controle('een open item dat weg gaat: het scherm sluit met een melding', await wachtTot(() => /Heg knippen is intussen verwijderd/.test(meldt(A))) && A.document.getElementById('actieScherm').hidden, meldt(A)); raak(A); await wachtTot(() => baas(A));
      [...A.document.querySelectorAll('#meldingen .knop')].find((b) => b.textContent === 'Terugzetten').click(); controle('Terugzetten: met wat er getypt was, en de rest zoals het was', !!item(A, 'ta002') && item(A, 'ta002').notitie === 'net getypt' && item(A, 'ta002').prio === 'hoog', JSON.stringify(item(A, 'ta002')));
      /* Op de achtergrond: niets doen; bij terugkomen meteen bij. */
      let weg = true; Object.defineProperty(A.document, 'hidden', { configurable: true, get: () => weg }); Object.defineProperty(A.document, 'visibilityState', { configurable: true, get: () => (weg ? 'hidden' : 'visible') }); A.document.dispatchEvent(new A.Event('visibilitychange'));
      raak(B); await wachtTot(() => baas(B)); zet(B, 'ta001', 'naam', 'Gras maaien', 'Gras harken'); raak(A); await slaap(1300); const stil1 = namen(A), bleef = !baas(A) && baas(B); weg = false; A.document.dispatchEvent(new A.Event('visibilitychange'));
      controle('op de achtergrond blijft een venster stil en neemt het niets over; terug in beeld is het meteen bij', bleef && !/Gras harken/.test(stil1) && await wachtTot(() => /Gras harken/.test(namen(A)) && baas(A)), stil1 + ' / ' + namen(A));
      /* Een nieuwe dag: Lamp was morgen en is dan vandaag. */
      { const rij = () => [...A.document.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === 'Lamp').textContent, was = rij(); const E = A.Date; class D extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + 864e5); } static now() { return E.now() + 864e5; } } A.Date = D; A.eval('vasteRonde()'); await stil(40);
        controle('na middernacht klopt de dag vanzelf', /morgen/.test(was) && /vandaag/.test(rij()), was + ' / ' + rij()); A.Date = E; A.eval('bouwModel(); tekenAlles()'); }
      /* De gekozen map wordt in het andere venster verwijderd. */
      raak(B); await wachtTot(() => baas(B)); B.eval("mapWegUitvoeren('" + huis + "', centraalModel.mappen.get('" + huis + "'), [])"); controle('de gekozen map is elders verwijderd: Zonder map, met een melding, en de items staan daar', await wachtTot(() => A.__doen.gekozen === '' && /Huis is in een ander venster verwijderd/.test(meldt(A))) && /Gras harken/.test(namen(A)), A.__doen.gekozen + ' ' + meldt(A) + ' ' + namen(A));
      await slaap(150); const eind = JSON.stringify([...B.__doen.model.items.values()].map((x) => [x.id, x.naam, x.notitie]).sort()), log = JSON.stringify(await A.__doen.kvGet('logboek')); A.close(); B.close(); A = await open(); controle('alles staat er na opnieuw openen nog, zonder fouten in het logboek', JSON.stringify([...A.__doen.model.items.values()].map((x) => [x.id, x.naam, x.notitie]).sort()) === eind && !/Sync:|Onverwachte fout/.test(log), log + eind); A.close();
      /* De opslag gaat bij het openen niet: zeggen, met een knop. */
      const open0 = idb.open; idb.open = function (n, v) { if (n === 'doen-proefapp-sync') throw new Error('dicht'); return open0.call(this, n, v); }; A = await start(od, 'geen', idb, ADRES); await slaap(400); idb.open = open0; controle('gaat de opslag niet open, dan een melding met Opnieuw proberen', /opslag van de app ging niet open/.test(meldt(A)) && [...A.document.querySelectorAll('#meldingen .knop')].some((b) => b.textContent === 'Opnieuw proberen'), meldt(A)); A.close();
    } finally { DB.transaction = echt; vensters.length = 0; }
  }
  if (deel('5zGT de proef: een backup terugzetten geldt voor alle apparaten')) {
    const od = onedrive('actie;Los\nactie;Kaars\n'), { neps, mee, stand } = metProef(od, 'proefnr'), IDB = require('fake-indexeddb').IDBFactory, tel = new IDB(), lap = new IDB(), ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef';
    const tot = async (f, ms = 6000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (f()) return true; await slaap(30); } return false; }, namen = (w) => [...w.__doen.model.items.values()].map((x) => x.naam).sort().join(), er = () => [...neps].filter(([, n]) => n.bestanden.size).map(([naam]) => naam).join();
    const open = async (idb) => { const w = await start(od, 'geen', idb, ADRES); w.eval('window.__her = 0; proefHerladen = () => { window.__her++; }'); return w; }, compleet = (w) => tot(() => w.eval('proefNet.compleet')), erbij = (w, id, naam) => w.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id, velden: { naam } }]), weg = (w) => tot(() => w.eval('proefBron.sync().wacht === 0 && !proefBron.sync().bezig'), 20000);
    let bak = ''; const $ = (w, id) => w.document.getElementById(id), kies = async (w, tekst) => { w.eval("meldingWeg('m-terug')"); const v = $(w, 'lokaalBestand'); Object.defineProperty(v, 'files', { configurable: true, value: [{ name: 'doen_alles_20261230_1200.json', arrayBuffer: async () => new TextEncoder().encode(tekst).buffer }] }); v.dispatchEvent(new w.Event('change')); await tot(() => $(w, 'keuze') || $(w, 'm-terug'), 1500); return $(w, 'keuze'); }, ja = (w) => [...$(w, 'keuze').querySelectorAll('.knop')].find((x) => x.textContent === 'Terugzetten').click(), zegt = (w) => ($(w, 'm-terug') || { textContent: '' }).textContent;
    const opnieuw = async (w) => { await kies(w, bak); ja(w); await tot(() => w.__her === 1); w.close(); };
    const net = (w, aan) => { Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => aan }); w.dispatchEvent(new w.Event(aan ? 'online' : 'offline')); }, inBeeld = (w) => { w.eval('proefNet.nagegaan = 0'); w.document.dispatchEvent(new w.Event('visibilitychange')); };
    for (const idb of [tel, lap]) { const g = await start(od, null, idb); await rust(2500); g.close(); }
    let P = await open(tel); await compleet(P); const L = await open(lap); await compleet(L); bak = await P.eval("bronBackup(proefBron.records(), '2026-12-30T11:00:00.000Z')"); erbij(P, 'uit1', 'Uit de eerste'); await weg(P); P.eval("donkerEven('donker')"); await stil(30); const G = 'Kaars,Los'; controle('twee apparaten in de eerste proef', er() === 'proefnr1' && namen(P) === 'Kaars,Los,Uit de eerste', er() + ' ' + namen(P));
    { const k = await kies(P, bak); controle('eerst een vraag: van wanneer, hoeveel erin zit, en dat het voor alle apparaten is', !!k && /Backup terugzetten\?/.test(k.textContent) && /Van 30 dec[^:]* \d\d:00: 0 mappen, 2 open, 0 gedaan\. Wat je daarna deed, vervalt op al je apparaten\./.test(k.textContent), k && k.textContent); [...k.querySelectorAll('.knop')].find((x) => x.textContent === 'Annuleren').click(); await slaap(100); controle('Annuleren doet niets', P.__her === 0 && er() === 'proefnr1' && /Uit de eerste/.test(namen(P)));
      const uit = []; for (const x of ['geen json', bak.replace('Kaars', 'Kaers'), bak.replace('"versie":1', '"versie":9'), '{"soort":"doen-lokaal"}']) { P.eval("meldingWeg('m-terug')"); await kies(P, x); uit.push(zegt(P).replace('Sluiten', '')); } controle('een bestand dat niet deugt: gezegd waarom, geen vraag', uit.join('|') === 'Dit bestand is geen backup van de nieuwe app.|Deze backup is beschadigd.|Deze backup is van een nieuwere versie van de app. Werk de app eerst bij.|Dit bestand is geen backup van de nieuwe app.' && !$(P, 'keuze'), uit.join('|')); P.eval("meldingWeg('m-terug')"); }
    await opnieuw(P); P = await open(tel); await compleet(P); controle('teruggezet: precies wat in de backup zat, in een nieuwe map', namen(P) === G && er().includes('proefnr2'), namen(P) + ' ' + er());
    controle('de keuzes van dit apparaat blijven', P.eval('donker.even') === 'donker', P.eval('donker.even')); controle('wat er stond is bewaard en terug te zetten', !$(P, 'proefTerugRij').hidden && /Uit de eerste/.test((await P.eval("kvLees('proefTerug')")).tekst)); const weggehaald = () => mee.filter((v) => v.startsWith('DELETE')).map((v) => v.split('/v2/')[1]).join(); controle('de oude map op OneDrive wordt weggehaald, en alleen die', await tot(() => weggehaald() === 'proefnr1'), weggehaald());
    /* Het andere apparaat staat nog in de oude proef, met iets erbij. */
    L.eval('proefNet.nagegaan = Date.now()'); // op een trage machine is er hier al een minuut voorbij
    erbij(L, 'verf1', 'Verf kopen'); L.document.dispatchEvent(new L.Event('visibilitychange')); await slaap(200); controle('net nog gekeken: niet nog een verzoek, en gewoon verder', L.__her === 0 && /Verf kopen/.test(namen(L)));
    L.eval("bewerkGewijzigd = () => true; bewerkStand.id = 'verf1'"); inBeeld(L); await slaap(300); controle('getypte tekst open: niet weg', L.__her === 0); L.eval("bewerkStand.id = ''"); inBeeld(L); controle('het andere apparaat merkt het en gaat vanzelf mee', await tot(() => L.__her === 1), L.__her); L.close(); erbij(P, 'uit2', 'Uit de tweede'); await weg(P);
    let M = await open(lap); await compleet(M); controle('daar staat nu hetzelfde: het oude is weg, het nieuwe is er', namen(M) === namen(P) && namen(M) === 'Kaars,Los,Uit de tweede', namen(M) + ' / ' + namen(P));
    P.eval('proefNet.nagegaan = 0; proefSync()'); controle('wat het nog in de oude map schreef, is ook opgeruimd', await tot(() => er() === 'proefnr2'), er());
    controle('ook op het andere apparaat is bewaard wat er stond, met wat nog niet verstuurd was', /Verf kopen/.test((await M.eval("kvLees('proefTerug')")).tekst));
    /* Zonder verbinding of halverwege weggevallen: er is niets veranderd, en niemand stapt over naar een half begin. */
    const voor = namen(P); for (const hoe of ['net', 'half', 'half en opruimen lukt ook niet']) { let k = 0; stand.vang = (u, i) => { if (hoe === 'net' || (i && i.method === 'PUT' && ++k > 1) || (hoe !== 'half' && i && i.method === 'DELETE')) throw new TypeError('geen net'); return null; }; P.eval("meldingWeg('m-terug')"); await kies(P, bak); ja(P); await tot(() => zegt(P) && !/…/.test(zegt(P)), 15000); const z = zegt(P); stand.vang = null; P.eval('proefNet.nagegaan = 0; proefSync()'); inBeeld(M); await slaap(400);
      controle('terugzetten lukt niet (' + hoe + '): gezegd, en overal alles nog zoals het was', (hoe === 'half en opruimen lukt ook niet' ? /^Niet zeker of het terugzetten gelukt is\./ : /^Terugzetten (kan alleen met verbinding|lukte niet)\./).test(z) && P.__her === 0 && M.__her === 0 && namen(P) === voor && namen(M) === voor && er().startsWith('proefnr2') && (hoe !== 'half' || er() === 'proefnr2'), [z, P.__her, M.__her, namen(P), er()].join(' / ')); }
    { const N = new IDB(), g = await start(od, null, N); await rust(2500); g.close(); const w = await open(N); controle('een nieuw apparaat doet mee met de laatste map die af is, niet met een half begin', await compleet(w) && namen(w) === voor, namen(w)); w.close(); }
    /* Terug naar wat er stond, met de knop op het apparaat zelf. */
    await opnieuw(P); P = await open(tel); await compleet(P); inBeeld(M); await tot(() => M.__her === 1); M.close(); M = await open(lap); await compleet(M); controle('nog eens de backup terug, op allebei', namen(P) === G && namen(M) === G, namen(P) + ' / ' + namen(M));
    $(P, 'proefTerug').click(); await tot(() => $(P, 'keuze')); ja(P); await tot(() => P.__her === 1); P.close(); P = await open(tel); await compleet(P); controle('Van vóór het terugzetten: alles is terug', namen(P) === voor, namen(P)); inBeeld(M); await tot(() => M.__her === 1); M.close(); M = await open(lap); controle('ook op het andere apparaat', await compleet(M) && namen(M) === voor, namen(M));
    /* Een hapering bij de laatste schrijfactie (de wijzer): het antwoord raakt zoek terwijl alles er staat, of hij valt één keer weg. Nog een poging maakt het af: geen "lukte niet" terwijl de stand er staat. */
    for (const hoe of ['het antwoord raakt zoek', 'valt een keer weg']) { let eens = false; stand.vang = (u, i) => { if (eens || !(i && i.method === 'PUT' && /wijzer\/omzetten/.test(u))) return null; eens = true; if (hoe === 'valt een keer weg') throw new TypeError('geen net'); return P.fetch(u, i).then(() => { throw new TypeError('antwoord zoek'); }); };
      P.eval("meldingWeg('m-terug')"); await kies(P, bak); ja(P); const gelukt = await tot(() => P.__her === 1, 15000), z = zegt(P); stand.vang = null; controle('terugzetten, de laatste schrijfactie ' + hoe + ': toch gelukt, geen "lukte niet"', gelukt && eens && !/lukte niet|Niet zeker|ander apparaat/.test(z), z + ' / ' + er());
      P.close(); P = await open(tel); await compleet(P); controle('en dit apparaat staat in de teruggezette stand (' + hoe + ')', namen(P) === G, namen(P)); }
    controle('geen onverwachte fouten', !/Sync:|Onverwachte fout/.test(JSON.stringify(await M.__doen.kvGet('logboek')) + JSON.stringify(await P.__doen.kvGet('logboek')))); P.close(); M.close(); vensters.length = 0;
  }
  if (deel('5zGU de proef: herstellen')) {
    /* Op een apparaat waar eerder de losse testpagina's van de sync draaiden, staan nog opslagen met die namen en een andere indeling. */
    { const od = onedrive('actie;Los\n'); metProef(od, 'proefnr'); const idb = new (require('fake-indexeddb').IDBFactory)(), g = await start(od, null, idb); await rust(2500); g.close(); for (const naam of ['doen-proef', 'doen-proef2', 'doen-proef-sync']) await new Promise((ja) => { const q = idb.open(naam, 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); q.onsuccess = () => { q.result.close(); ja(); }; });
      const x = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); for (let i = 0; i < 100 && !x.eval('proefNet.compleet'); i++) await slaap(30); const over = (await idb.databases()).map((q) => q.name).sort().join(); controle('restjes van de oude testpagina\'s: de proef opent gewoon en ruimt ze op', x.eval('proefNet.compleet') && x.__doen.model.items.size === 1 && !/kon zijn gegevens/.test(x.document.getElementById('meldingen').textContent) && over === 'doen,doen-proefapp,doen-proefapp-sync', [over, x.eval('proefNet.compleet'), [...x.__doen.model.items.keys()], x.document.getElementById('meldingen').textContent].join(' / ')); x.close(); vensters.length = 0; }
    const od = onedrive('actie;Los\nactie;Kaars\n'), { neps } = metProef(od, 'proefnr'), IDB = require('fake-indexeddb').IDBFactory, tel = new IDB(), lap = new IDB(), ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef';
    const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (f()) return true; await slaap(30); } return false; }, $ = (w, id) => w.document.getElementById(id), namen = (w) => [...w.document.querySelectorAll('#doenLijst .actierij .nm')].map((e) => e.textContent).sort().join();
    const net = (w, aan) => { Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => aan }); w.dispatchEvent(new w.Event(aan ? 'online' : 'offline')); }, inst = (w) => $(w, 'syncWoord').textContent + '|' + ($(w, 'btnSyncNu').hidden ? '-' : $(w, 'btnSyncNu').textContent) + '|' + ($(w, 'wolkStip').hidden ? '' : 'STIP') + '|' + ($(w, 'proefGegevens').hidden ? '' : 'kopiëren');
    let huis = ''; { const g = await start(od, null, tel); await rust(1500); huis = await maakMap(g, g.document, 'Huis'); g.__doen.handelen(g.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ma001', velden: { naam: 'Gras' } }], huis)); g.__doen.kiesMap(huis); await rust(3000); controle('Herstellen staat alleen in de proef', $(g, 'proefHerstel').hidden && $(g, 'proefVoorRij').hidden && $(g, 'proefGegevens').hidden); g.close(); const l = await start(od, null, lap); await rust(2500); l.close(); }
    const P = await start(od, 'geen', tel, ADRES), L = await start(od, 'geen', lap, ADRES); await tot(() => P.eval('proefNet.compleet') && L.eval('proefNet.compleet')); let bord = ''; Object.defineProperty(P.navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { bord = t; } } });
    controle('vooraf: de knop staat er, er is nog niets van vóór een herstel', !$(P, 'proefHerstel').hidden && $(P, 'proefHerstel').textContent.trim() === 'Herstel dit apparaat' && $(P, 'proefVoorRij').hidden && namen(P) === 'Gras', namen(P));
    net(P, false); P.__doen.handelen(P.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ma002', velden: { naam: 'Nog niet weg' } }], huis)); await stil(30); const puts = () => neps.get('proefnr1').verzoeken.filter((v) => v.startsWith('PUT log/')).length, n0 = puts(); $(P, 'proefHerstel').click(); $(P, 'proefHerstel').click(); await tot(() => !$(P, 'proefVoorRij').hidden); await slaap(200);
    controle('zonder verbinding: wat er stond is bewaard, en de lijst blijft gewoon staan', /\d\d:\d\d/.test($(P, 'proefVoorTijd').textContent) && namen(P) === 'Gras,Nog niet weg', $(P, 'proefVoorTijd').textContent + ' ' + namen(P)); $(P, 'proefVoor').click(); await tot(() => bord); controle('Kopiëren geeft alles, ook wat nog niet verstuurd was', /Nog niet weg/.test(bord) && /Gras/.test(bord) && /Kaars/.test(bord), bord.slice(0, 200));
    let half = false, melding = ''; const kijk = setInterval(() => { if (!P.eval('proefNet.compleet')) half = true; melding += $(P, 'meldingen').textContent; }, 1); const id0 = P.eval("proefNet.herstelt"); net(P, true); controle('met verbinding: hersteld, met de map die je open had en wat er nog wachtte', await tot(() => half && P.eval('proefNet.compleet') && P.eval('proefBron.sync().wacht') === 0, 20000) && P.__doen.gekozen === huis && namen(P) === 'Gras,Nog niet weg', [half, P.__doen.gekozen === huis, namen(P)].join()); clearInterval(kijk);
    controle('zonder melding dat de map weg is', id0 && !P.eval('proefNet.herstelt') && !/verwijderd/.test(melding), melding.slice(0, 200)); await tot(() => P.eval('!proefBron.sync().bezig')); $(L, 'btnSyncNu').click(); controle('het andere apparaat krijgt het ook, één keer', await tot(() => L.__doen.modelVan(huis).items.get('ma002')) && L.__doen.modelVan(huis).items.size === 2 && puts() > n0, L.__doen.modelVan(huis).items.size);
    /* Wat het blok zegt en de knop doet, per toestand. */
    P.eval("window.__echt = proefBron; window.__zet = (x) => { proefBron = Object.assign({}, __echt, { sync: () => Object.assign({}, __echt.sync(), x), herstel: async () => { window.__her = (window.__her || 0) + 1; } }); proefSync(); }"); const toon = (x) => { P.__zet(x); return inst(P); };
    const uit = [toon({ anders: true }), toon({ stil: 'rem' }), toon({ stil: 'leeg' }), toon({ stil: 'wijzer' }), toon({})]; controle('wat er te zien is bij een verschil, na te vaak herstellen en als OneDrive leeg is', uit.join('\n') === 'Niet gelijk aan ander apparaat|Herstel dit apparaat|STIP|kopiëren\nHerstellen lukte niet|Herstel dit apparaat|STIP|\nGegevens op OneDrive ontbreken|Terugzetten|STIP|\nGegevens op OneDrive ontbreken|Terugzetten|STIP|\n' + uit[4] && /^Bijgewerkt [\d:]+\|Nu synchroniseren\|\|$/.test(uit[4]), uit.join('\n'));
    toon({ anders: true }); bord = ''; $(P, 'proefGegevens').click(); await tot(() => bord); controle('Gegevens kopiëren: hoe het ervoor staat en alles wat er is', /"anders":true/.test(bord) && /Gras/.test(bord), bord.slice(0, 200)); $(P, 'btnSyncNu').click(); await tot(() => P.__her); const h1 = P.__her; toon({ stil: 'rem' }); $(P, 'btnSyncNu').click(); await tot(() => P.__her > h1); controle('de knop herstelt; ook na te vaak', h1 === 1 && P.__her === 2, h1 + ' ' + P.__her);
    toon({ stil: 'leeg' }); $(P, 'btnSyncNu').click(); await tot(() => $(P, 'keuze')); controle('en op een lege OneDrive: terugzetten wat er op dit apparaat staat', /Backup terugzetten\?/.test($(P, 'keuze').textContent) && /1 map, \d open/.test($(P, 'keuze').textContent), $(P, 'keuze') && $(P, 'keuze').textContent); P.eval('sluitKeuze(); proefBron = __echt');
    /* Een map van na het begin: die staat niet in de basis en komt pas terug als alles gelezen is. */
    const tuin = await maakMap(P, P.document, 'Tuin'); P.__doen.handelen(P.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'tu001', velden: { naam: 'Heg' } }], tuin)); P.__doen.kiesMap(tuin); await tot(() => P.eval('proefBron.sync().wacht === 0 && !proefBron.sync().bezig'), 20000); melding = ''; half = false; const kijk2 = setInterval(() => { if (!P.eval('proefNet.compleet')) half = true; melding += $(P, 'meldingen').textContent; }, 1);
    $(P, 'proefHerstel').click(); controle('een map van na het begin die je open had: hij komt terug, zonder melding dat hij weg is', await tot(() => half && P.eval('proefNet.compleet'), 20000) && P.__doen.gekozen === tuin && namen(P) === 'Heg' && !/verwijderd/.test(melding), [half, P.__doen.gekozen === tuin, namen(P), melding.slice(0, 100)].join()); clearInterval(kijk2);
    controle('geen onverwachte fouten', !/Sync:|Onverwachte fout/.test(JSON.stringify(await P.__doen.kvGet('logboek')))); P.close(); L.close(); vensters.length = 0;
  }
  if (deel('5zGV de proef: OneDrive vol of met een storing, terug na aanmelden, afmelden, en twee vensters met verkeer')) {
    const od = onedrive('actie;Los\nactie;Kaars\n'), { neps, stand } = metProef(od, 'proefnr'), IDB = require('fake-indexeddb').IDBFactory, tel = new IDB(), APPADRES = 'https://mv-systems-apps.github.io/doen/doen.html', ADRES = APPADRES + '?proef';
    const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; }, $ = (w, id) => w.document.getElementById(id), erbij = (w, id, naam) => w.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id, velden: { naam } }]), nee = (status) => ({ ok: false, status, headers: { get: () => null }, json: async () => ({}), text: async () => '' });
    const inst = (w) => $(w, 'syncWoord').textContent.replace(/\d\d:\d\d/, 'uu:mm') + '|' + $(w, 'syncSub').textContent.replace(/ sinds.*/, '') + '|' + ($(w, 'btnSyncNu').hidden ? '-' : $(w, 'btnSyncNu').textContent) + '|' + ($(w, 'wolkStip').hidden ? '' : 'STIP'), later = (w, ms, f) => { const E = w.Date; class D extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + ms); } static now() { return E.now() + ms; } } w.Date = D; w.eval('proefTekenen()'); const u = f(); w.Date = E; w.eval('proefTekenen()'); return u; };
    { const g = await start(od, null, tel); await rust(2500); g.close(); }
    /* Al bij de eerste keer een storing: zeggen wat er is, niet eindeloos Ophalen…. */
    stand.vang = (u) => (/\/v2/.test(u) ? nee(500) : null); let P = await start(od, 'geen', tel, ADRES); controle('de eerste keer openen met een storing: dat staat er, met een knop en zonder stip', await tot(() => inst(P) === 'OneDrive geeft een fout||Nu synchroniseren|') && /OneDrive geeft een fout/.test($(P, 'doenLijst').textContent), inst(P) + ' ' + $(P, 'doenLijst').textContent); stand.vang = null; $(P, 'btnSyncNu').click(); controle('daarna komt alles gewoon', await tot(() => P.eval('proefNet.compleet')) && !/OneDrive geeft/.test($(P, 'doenLijst').textContent), inst(P)); await tot(() => /^Bijgewerkt/.test(inst(P)));
    /* Vol: schrijven gaat niet, lezen wel. */
    stand.vang = (u, i) => (i && i.method === 'PUT' ? nee(507) : null); erbij(P, 'vol1', 'Past niet meer'); controle('OneDrive is vol: de stip, wat er wacht, en opnieuw proberen', await tot(() => inst(P) === 'OneDrive is vol|1 wijziging wacht|Nu synchroniseren|STIP', 20000), inst(P)); $(P, 'btnSyncNu').click(); await slaap(400); controle('ook na een gelukte ronde ophalen blijft dat staan', inst(P).startsWith('OneDrive is vol'), inst(P)); controle('de wijziging staat er gewoon', [...P.__doen.model.items.keys()].includes('vol1'));
    stand.vang = null; $(P, 'btnSyncNu').click(); controle('ruimte gemaakt: het gaat alsnog weg en de stip is weg', await tot(() => inst(P) === 'Bijgewerkt uu:mm||Nu synchroniseren|', 20000), inst(P));
    /* Een storing bij het versturen: pas na een dag een stip. */
    stand.vang = (u, i) => (i && i.method === 'PUT' ? nee(500) : null); erbij(P, 'sto1', 'Wacht op de storing'); controle('een storing: geen stip', await tot(() => inst(P) === 'OneDrive geeft een fout|1 wijziging wacht|Nu synchroniseren|', 20000), inst(P)); const dag = later(P, 9e7, () => inst(P)); controle('na een dag wel', dag === 'OneDrive geeft een fout|1 wijziging wacht|Nu synchroniseren|STIP', dag); stand.vang = null; $(P, 'btnSyncNu').click(); await tot(() => P.eval('proefBron.sync().wacht === 0 && !proefBron.sync().bezig'), 20000);
    /* Twee vensters: van wie er steeds één verstuurt. */
    const Q = await start(od, 'geen', tel, ADRES); await tot(() => Q.eval('proefNet.compleet')); await tot(() => Q.eval('proefBron.staat().baas') && !P.eval('proefBron.staat().baas')); const nep = neps.get('proefnr1'), logs = () => nep.verzoeken.filter((v) => v.startsWith('PUT log/')).length, n0 = logs(); erbij(P, 'pp001', 'uit P'); await tot(() => P.eval('proefBron.staat().baas && proefBron.sync().wacht === 0'), 20000); erbij(Q, 'qq001', 'uit Q'); await tot(() => Q.eval('proefBron.staat().baas && proefBron.sync().wacht === 0'), 20000);
    controle('twee vensters: om de beurt de baas, elke wijziging één keer verstuurd, en beide zien alles', logs() - n0 === 2 && await tot(() => [P, Q].every((w) => ['pp001', 'qq001'].every((id) => w.__doen.model.items.has(id)))) && P.eval('proefBron.staat().baas') !== Q.eval('proefBron.staat().baas'), [logs() - n0, P.eval('proefBron.staat().baas'), Q.eval('proefBron.staat().baas')].join()); Q.close();
    /* Aanmelden: Microsoft kent alleen het adres van de nieuwe app; begon het in de oude, dan daarna daarheen. */
    const gewoon = (wat) => new Promise((ja) => { const q = tel.open('doen'); q.onsuccess = () => { const d = q.result, t = d.transaction('kv', 'readwrite'), r = wat(t.objectStore('kv')); t.oncomplete = () => { d.close(); ja(r && r.result); }; }; });
    await P.eval('naarMicrosoft(false)'); const nieuwe = await gewoon((k) => k.get('pkce')); P.close(); const O = await start(od, 'geen', tel); await O.eval('naarMicrosoft(false)'); const pkce = await gewoon((k) => k.get('pkce')); O.close(); controle('aanmelden in de oude app: dat wordt onthouden, in de nieuwe niet', !!pkce && pkce.oud === true && !!pkce.state && !!nieuwe && !nieuwe.oud, JSON.stringify([pkce, nieuwe]));
    const terug = async (meer) => { let los = null; const vast = new Promise((r) => { los = r; }); await gewoon((k) => k.put(Object.assign({}, pkce, meer), 'pkce')); stand.vang = (u) => (/oauth2\/v2\.0\/token/.test(u) ? vast.then(() => od.fetch0(u)) : null); od.fetch0 = async () => (meer.mis ? nee(400) : { ok: true, status: 200, json: async () => ({ access_token: 'n', refresh_token: 'n', expires_in: 3600 }) }); const w = await start(od, 'geen', tel, APPADRES + '?code=c&state=' + pkce.state); w.eval("window.__naar = ''; proefNaar = (a) => { window.__naar = a; }"); los(); await slaap(500); stand.vang = null; const u = w.__naar + '|' + (w.eval('$(M.aanmelden)') ? 'melding' : ''); w.close(); return u; };
    const u1 = await terug({}), u2 = await terug({ oud: undefined }), u3 = await terug({ mis: true }); controle('na het aanmelden terug in de oude app; begonnen in de nieuwe: daar blijven; mislukt: de melding', u1 === '/doen/doen.html?oud|' && u2 === '|' && u3 === '|melding', [u1, u2, u3].join(' '));
    /* Afmelden in de gewone app terwijl de proef openstaat; en als dit venster het seintje miste. */
    const naar = (w) => w.eval("window.__naar = ''; proefNaar = (a) => { window.__naar = a; }"), R = await start(od, 'geen', tel, ADRES); await tot(() => R.eval('proefNet.compleet')); naar(R); const G = await start(od, 'geen', tel); await rust(2000); await G.eval('afmelden()'); controle('afmelden in de gewone app: de open proef gaat dicht, met niets meer in beeld of geheugen', await tot(() => R.__naar === '/doen/doen.html') && !R.eval('!!proefBron') && R.__doen.model.items.size === 0, R.__naar + ' ' + R.__doen.model.items.size); R.close(); G.close();
    const lap = new IDB(), g2 = await start(od, null, lap); await rust(2500); g2.close(); const S = await start(od, 'geen', lap, ADRES); await tot(() => S.eval('proefNet.compleet')); naar(S); await new Promise((ja) => { const q = lap.open('doen'); q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'); t.objectStore('kv').delete('auth'); t.oncomplete = () => { q.result.close(); ja(); }; }; }); S.document.dispatchEvent(new S.Event('visibilitychange')); controle('het seintje gemist: bij terugkomen alsnog', await tot(() => S.__naar === '/doen/doen.html'), S.__naar); S.close(); vensters.length = 0;
  }
  /* 5zGW. De proef op twee keer de echte app: dagen willekeurig gebruik, vaak allebei tegelijk open, met uitval. De klok van de apps loopt SNEL keer
     zo hard; ZAAD en DAGEN voor een andere of langere reeks. */
  if (deel('5zGW de proef: twee keer de echte app (APPARATEN=3: drie), dagen willekeurig gebruik met uitval')) {
    const ZAAD = +process.env.ZAAD || 20261229, DAGEN = +process.env.DAGEN || 6, SNEL = 40; let z = ZAAD >>> 0; const r = () => { z = (z + 0x6D2B79F5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, kies = (l) => l[Math.floor(r() * l.length)];
    const od = onedrive(null), { neps, stand } = metProef(od, 'proefnr'), map = (id, naam, items, meer) => JSON.stringify(Object.assign({ versie: FORMAAT, map: { id, naam }, items }, meer)), ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef';
    od.zet('doen.json', JSON.stringify({ versie: FORMAAT, mappen: { mapa: { naam: 'Werk' }, mapb: { naam: 'Huis' } }, items: { los1: { naam: 'los' }, los2: { naam: 'los twee', prio: 'hoog' } } }));
    od.zet('doen_mapa.json', map('mapa', 'Werk', { ita1: { naam: 'melk', lijst: 'lsta', notitie: '[ ] een\n[x] twee' }, ita2: { naam: 'week', datum: '2026-12-28', herhaal: 'week' }, ita3: { naam: 'gedaan', klaar: '2026-12-20T10:00' }, typ01: { naam: 'Samen typen', notitie: 'begin' } }, { lijsten: [{ id: 'lsta', naam: 'Lijst' }] })); od.zet('doen_mapb.json', map('mapb', 'Huis', { itb1: { naam: 'huur', datum: '2027-01', herhaal: 'maand' }, itb2: { naam: 'verf' } }));
    const T = ['telefoon', 'laptop', 'profiel'].slice(0, +process.env.APPARATEN || 2).map((naam) => ({ naam, idb: new (require('fake-indexeddb').IDBFactory)(), w: null, net: true, slecht: 0 })), tot = async (f, ms = 8000) => { const eind = performance.now() + ms; while (performance.now() < eind) { if (await f()) return true; await slaap(20); } return false; };
    for (const x of T) { const g = await start(od, null, x.idb); await rust(2500); g.eval("kiesMap('mapa')"); await rust(1500); g.eval("kiesMap('mapb')"); await rust(1500); g.close(); }
    /* De versnelde klok, voor beide apps en OneDrive dezelfde. */
    const nul = Date.now(), loop0 = performance.now(); let sprong = 0; const loopt = () => (performance.now() - loop0) * SNEL, klok = () => nul + loopt() + sprong; Object.defineProperty(od, 'klokVoor', { configurable: true, get: () => Math.floor(klok()) - Date.now() }); // hele milliseconden, zoals een echte klok
    let binnen = false; stand.vang = (u, i) => { if (binnen || !/\/v2|\/items\/N|download\//.test(u)) return null; const x = T.find((q) => q.haalt); if (!x) return null; if (!x.net) return Promise.reject(new TypeError('geen net')); if (r() >= x.slecht) return null; const wat = kies(['weg', 'verloren', 'storing', 'druk']); uitval[wat] = (uitval[wat] || 0) + 1;
      if (wat === 'weg') return Promise.reject(new TypeError('weg')); if (wat === 'verloren') { binnen = true; const p = od.fetch(u, i); binnen = false; return p.then(() => { throw new TypeError('antwoord zoek'); }); } const status = wat === 'druk' ? 503 : 500; return { ok: false, status, headers: { get: (n) => (n === 'Retry-After' ? '20' : null) }, json: async () => ({}), text: async () => '' }; };
    const uitval = {}, gedaan = {}, fouten = [], spoor = [], blijft = new Map(), bak = new Set(), geteld = { open: 0, dicht: 0, midden: 0, herstel: 0, terug: 0, terugkeer: 0, samen: 0 }; let toen = null, nr = 0, bewaakt = 0, bezig = '';
    const net = (x, aan) => { x.net = aan; if (!x.w) return; Object.defineProperty(x.w.navigator, 'onLine', { configurable: true, get: () => aan }); x.w.dispatchEvent(new x.w.Event(aan ? 'online' : 'offline')); };
    const open = async (x) => {
      geteld.open++; const w = await start(od, 'geen', x.idb, ADRES), E = Date; x.w = w; w.fetch = (...a) => { x.haalt = true; try { return od.fetch(...a); } finally { x.haalt = false; } };
      class D extends E { constructor(...a) { if (a.length) super(...a); else super(klok()); } static now() { return Math.floor(klok()); } } w.Date = D; Object.defineProperty(w.performance, 'now', { configurable: true, value: () => loopt() }); const st = w.setTimeout; w.setTimeout = (f, ms, ...a) => st(f, ms > 60 ? ms / SNEL : ms, ...a);
      w.eval('window.__her = 0; proefHerladen = () => { window.__her++; }'); if (!x.net) net(x, false); await tot(() => w.eval('!!proefBron && !!centraalModel'), 5000); await slaap(60); return w;
    };
    const dicht = async (x, netjes) => { if (!x.w) return; const w = x.w; x.w = null; geteld.dicht++; for (const f of await w.__doen.kvGet('logboek') || []) { const t = JSON.stringify(f); if (/Sync:|Onverwachte fout/.test(t) && !fouten.includes(t)) fouten.push(t.slice(0, 300)); } if (netjes) { w.eval('proefBron && proefBron.verborgen()'); await slaap(60); } else geteld.midden++; w.eval('proefLos()'); w.close(); vensters.splice(vensters.indexOf(w), 1); };
    const beurt = async (x) => { if (x.w && x.w.__her) { spoor.push('herladen ' + x.naam); await dicht(x, false); await open(x); } };
    /* Alles wat er te zien is; en of een record in de sync zelf nog leeft (een item in een verwijderde map is niet te zien). */
    const beeld = (w) => w.eval(`JSON.stringify([centraalModel, ...[...modellen.keys()].sort().map((b) => modellen.get(b))].map((m) => ['mappen', 'lijsten', 'items', 'archief'].map((d) => [...(m[d] || new Map()).entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([id, q]) => [id, q.naam, q.notitie || '', q.datum || '', q.prio || '', q.herhaal || '', q.lijst || '', q.klaar || '', (q.versies || []).map((v) => [v.veld, v.tekst, v.sleutel])]))))`);
    const leeft = async (w, ids) => { await w.eval(`(async () => { const t = Synctoestel.toestelLaad(await schilMaak(PROEF_OPSLAG).schilLees(), { profiel: 'aaaaaaaa', lezen: true }).toestel, b = Synctoestel.toestelBeeld(t); window.__l = ${JSON.stringify(ids)}.filter((id) => { const q = Synckern.recordVan(b.stand, b.laag, id); return !q || !Synckern.isLevend(q); }); })()`); return w.eval('JSON.stringify(__l)'); };
    const zichtbaar = (w) => new Set(w.eval("[centraalModel, ...modellen.values()].flatMap((m) => [...m.items.keys(), ...(m.archief ? m.archief.keys() : [])])"));
    const doe = async (x) => {
      const w = x.w; if (!w.eval('!!proefBron && proefNet.compleet')) return; const voor = zichtbaar(w), u = await willekeurigeTik(w, w.document, { r, kies, tot, nr: () => ++nr, proef: true }); await stil(30); if (!u.ok) return; gedaan[u.wat] = (gedaan[u.wat] || 0) + 1; spoor.push(x.naam + ' ' + u.wat + ' ' + (u.heeft ? w.eval('__q.b + "/" + __q.x.id') : '') + ' ' + u.n + (u.id ? ' ' + u.id + (u.terug ? ' terug' : '') : ''));
      /* Wat uit de prullenbak terugkwam, blijft; wat weggegooid is, staat in de prullenbak of leeft weer. */
      if (u.wat === 'prul') { if (u.terug) blijft.set(u.id, 'prul'); else blijft.delete(u.id); }
      if (u.wat === 'weg') bak.add(w.eval('__q.x.id')); if (u.wat === 'archiefweg') bak.add(u.id);
      /* Een gedane keer die weer open gaat, wordt een losse actie; de keer zelf is dan niet weggegooid. */
      if (u.wat === 'open' || u.wat === 'archief') { const na = zichtbaar(w); for (const id of voor) if (!na.has(id) && /\./.test(id)) { blijft.delete(id); bak.delete(id); } }
      if (u.wat === 'nieuw') { const id = w.eval(`(() => { for (const m of [centraalModel, ...modellen.values()]) for (const q of m.items.values()) if (q.naam === 'item ${u.n}' && !q.herhaal) return q.id; return ''; })()`); if (id) { blijft.set(id, u.n); bewaakt++; } } if (u.wat === 'weg' || u.wat === 'archiefweg' || u.wat === 'mapwegterug') { const na = zichtbaar(w); for (const id of voor) if (!na.has(id)) blijft.delete(id); }
    };
    /* Twee apparaten typen in hetzelfde item. Elk woord dat bewaard is, staat daarna nog ergens: in de tekst of in een andere versie; alleen wat iemand
       zelf weggooide niet. */
    const woorden = new Set(), typTel = { typ: 0, onder: 0, weg: 0, botsing: 0 }, uitTekst = (t) => new Set(String(t).match(/w\d+x/g) || []);
    const typItem = (w) => JSON.parse(w.eval("(() => { const m = modelVan('mapa'), q = m && m.items.get('typ01'); return JSON.stringify(q ? { t: q.notitie || '', v: q.versies || [] } : null); })()"));
    const typ = async (x) => {
      const w = x.w, d = w.document; if (!w.eval('!!proefBron && proefNet.compleet') || !typItem(w)) return;
      if (w.eval('bewerkStand.id') !== 'typ01') { w.eval("sluitKeuze(); actieDicht(); kiesMap('mapa'); toonScherm('doen'); actieOpenen('typ01', 'mapa')"); await stil(20); }
      const n = d.getElementById('actieNotitie'); if (!n) return; const balk = n.closest('.veld').querySelector('.versiebalk');
      if (balk) { typTel.botsing++; if (r() < 0.6) { const weg = r() < 0.3; balk.click(); await stil(20); const v = JSON.parse(w.eval("JSON.stringify(versiesVan('notitie')[0] || null)")); const k = [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === (weg ? 'Weggooien' : 'Onder mijn tekst zetten')); if (k && v) { if (weg) { for (const t of uitTekst(v.tekst)) if (!uitTekst(n.value).has(t)) woorden.delete(t); typTel.weg++; } else typTel.onder++; k.click(); await stil(20); } else w.eval('sluitKeuze()'); } }
      const t = 'w' + (++nr) + 'x', erin = () => { const q = typItem(w); if (q && uitTekst(q.t).has(t)) woorden.add(t); }; n.focus(); n.value = r() < 0.5 ? n.value + ' ' + t : t + ' ' + n.value; n.dispatchEvent(new w.Event('input', { bubbles: true })); typTel.typ++;
      if (r() < 0.5) await slaap(60); if (r() < 0.5) { w.eval('actieDicht()'); await stil(10); } await w.eval('proefBron.bewaard()'); erin(); spoor.push(x.naam + ' typ ' + t + (woorden.has(t) ? '' : ' (nog niet bewaard)'));
    };
    const samen = async (waar) => {
      for (const x of T) if (x.w) x.w.eval('sluitKeuze(); actieDicht()');
      stand.stil = true; for (const x of T) { x.slecht = 0; if (!x.w) await open(x); net(x, true); } let gelijk = false; for (let i = 0; i < 60 && !gelijk; i++) { for (const x of T) { await beurt(x); if (i % 6 === 0) { x.w.document.dispatchEvent(new x.w.Event('visibilitychange')); x.w.eval('proefBron && proefBron.nu()'); } } await slaap(150); gelijk = T.every((x) => x.w.eval('!!proefBron && proefNet.compleet && proefBron.sync().wacht === 0 && !proefBron.sync().bezig')) && T.every((x) => beeld(x.w) === beeld(T[0].w)) && new Set(T.map((x) => x.w.eval('JSON.stringify(proefBron.weggegooid())'))).size === 1; }
      if (gelijk) for (const x of T) { const q = typItem(x.w); if (!q) continue; const staat = uitTekst([q.t, ...q.v.map((v) => v.tekst)].join(' ')), kw = [...woorden].filter((t) => !staat.has(t)); if (kw.length) fouten.push(waar + ' ' + x.naam + ' getypte woorden kwijt: ' + kw.join() + ' van ' + woorden.size + ' | tekst: ' + JSON.stringify(q.t).slice(0, 400) + ' | versies: ' + JSON.stringify(q.v.map((v) => v.tekst)).slice(0, 600)); }
      Object.assign(geteld, { getypt: typTel, woorden: woorden.size }); geteld.samen++; const a = beeld(T[0].w), b = beeld((T.find((x) => beeld(x.w) !== beeld(T[0].w)) || T[1]).w); if (!gelijk) { let k = 0; while (a[k] === b[k] && k < a.length) k++; fouten.push(waar + ' ongelijk: ' + T.map((x) => x.w.eval('JSON.stringify([proefNet.compleet, window.__her, proefBron && proefBron.sync(), proefBron && proefBron.staat(), document.visibilityState, navigator.onLine])')).join(' ') + '\n     ' + a.slice(Math.max(0, k - 120), k + 120) + '\n     ' + b.slice(Math.max(0, k - 120), k + 120)); }
      const prul = T.map((x) => x.w.eval('JSON.stringify(proefBron.weggegooid())')); if (gelijk && prul.some((q) => q !== prul[0])) fouten.push(waar + ' prullenbak ongelijk ' + prul.map((q) => q.slice(0, 300)).join(' / ')); geteld.prul = JSON.parse(prul[0]).length;
      for (const x of T) { const kwijt = await leeft(x.w, [...blijft.keys()]); if (kwijt !== '[]') fouten.push(waar + ' ' + x.naam + ' kwijt ' + kwijt);
        const in1 = new Set(JSON.parse(x.w.eval('JSON.stringify(proefBron.weggegooid())')).map((q) => q.id)), nergens = JSON.parse(await leeft(x.w, [...bak])).filter((id) => !in1.has(id)); if (nergens.length) fouten.push(waar + ' ' + x.naam + ' weg maar niet in de prullenbak ' + nergens.join()); }
    };
    for (let dag = 0; dag < DAGEN && !fouten.length; dag++) {
      /* Elke dag zeker één nieuw item om in de gaten te houden: het toeval maakt er soms te weinig. */
      { const x = T[dag % T.length], id = 'dag' + dag + 'x'; await beurt(x); if (!x.w) await open(x); if (await tot(() => x.w.eval('!!proefBron && proefNet.compleet'))) { x.w.eval(`handelen([{ actie: 'nieuw', soort: 'item', b: '', id: '${id}', velden: { naam: 'item van dag ${dag}' } }])`); blijft.set(id, 'dag'); bewaakt++; spoor.push(x.naam + ' dag ' + id); } }
      for (let stap = 0; stap < 30; stap++) {
        const x = kies(T); bezig = dag + '.' + stap; await beurt(x); const wat = kies(['typ', 'typ', 'typ', 'typ', 'doe', 'doe', 'doe', 'doe', 'doe', 'doe', 'doe', 'doe', 'open', 'dicht', 'midden', 'net', 'tijd', 'nu']); if (!x.w) { x.slecht = kies([0, 0, 0.1, 0.3]); await open(x); await tot(() => x.w.eval('proefNet.compleet'), x.net ? 1500 : 0); } if (wat === 'open') await slaap(10); else if (wat === 'typ') await typ(x);
        else if (wat === 'doe') { for (let i = 1 + Math.floor(r() * 3); i > 0; i--) await doe(x); } else if (wat === 'dicht') await dicht(x, true); else if (wat === 'midden') await dicht(x, false);
        else if (wat === 'net') { net(x, r() < 0.6); x.slecht = kies([0, 0, 0.15, 0.4]); } else if (wat === 'tijd') { sprong += Math.floor(r() * 4) * 3600e3; await slaap(80); if (x.w) x.w.document.dispatchEvent(new x.w.Event('visibilitychange')); } else x.w.eval('proefBron && proefBron.nu()');
        await slaap(r() < 0.3 ? 250 : 20);
      }
      if (dag % 2 === 1) { const x = T.find((q) => q.w && q.net); if (x) { await beurt(x); if (x.w.eval('proefNet.compleet')) { geteld.herstel++; x.w.eval('proefHerstellen()'); await slaap(300); } } }
      sprong += 12 * 3600e3; if (dag % 2 === 1 || dag === DAGEN - 1) await samen('dag ' + dag);
      /* Een backup van de dag ervoor terugzetten, met uitval, op één apparaat; het andere gaat mee. Daarna is alles precies zoals bij de backup. */
      const half = Math.floor(DAGEN / 2);
      if (dag === half - 1) { await samen('voor de backup'); toen = { tekst: await T[1].w.eval("bronBackup(proefBron.records(), '2026-12-30T11:00:00.000Z')"), beeld: beeld(T[1].w), prul: T[1].w.eval('JSON.stringify(proefBron.weggegooid())'), blijft: new Map(blijft), bak: new Set(bak), woorden: new Set(woorden) }; }
      if (dag === half && !fouten.length) {
        await samen('voor terugzetten'); geteld.terug++; const x = T[0]; x.w.__bak = toen.tekst; x.slecht = 0.15; let hoe = 'niet';
        for (let i = 0; i < 20 && hoe; i++) { if (i > 12) x.slecht = 0; if (i < 3) await doe(T[1]); hoe = await x.w.eval('bronBackupLees(__bak).then((u) => proefTerugzetten(u.records))'); geteld.terugkeer++; }
        x.slecht = 0; if (hoe) fouten.push('terugzetten lukt niet: ' + hoe); await beurt(x); await tot(() => x.w.eval('proefNet.compleet')); for (const q of T.slice(1)) { if (!q.w) await open(q); q.w.eval('proefNet.nagegaan = 0; proefNagaan(0)'); await tot(() => q.w.__her, 15000); }
        woorden.clear(); for (const q of toen.woorden) woorden.add(q); blijft.clear(); bak.clear(); for (const [a, b] of toen.blijft) blijft.set(a, b); for (const a of toen.bak) bak.add(a); await samen('na terugzetten');
        if (T.some((q) => beeld(q.w) !== toen.beeld || q.w.eval('JSON.stringify(proefBron.weggegooid())') !== toen.prul)) fouten.push('na terugzetten is het niet precies wat in de backup zat');
      }
    }
    for (const x of T) await dicht(x, true); if (process.env.SPOOR) require('fs').writeFileSync(process.env.SPOOR, spoor.join('\n'));
    const cijfers = JSON.stringify({ gedaan, uitval, geteld, bewaakt, verzoeken: [...neps.values()].reduce((n, q) => n + q.verzoeken.length, 0) }); if (process.env.CIJFERS) console.log(cijfers);
    controle('dagen willekeurig gebruik met uitval, sluiten, herstellen en een backup terugzetten: steeds weer gelijk, niets kwijt, geen fouten', !fouten.length && geteld.samen >= 3 && geteld.terug === 1 && bewaakt > 3 && Object.keys(gedaan).length > 8 && gedaan.prul > 0 && gedaan.archief > 0, 'ZAAD ' + ZAAD + ' bij ' + bezig + '\n   ' + fouten.slice(0, 5).join('\n   ') + '\n   ' + cijfers + (fouten.length ? '\n   SPOOR (de laatste 250 stappen): ' + spoor.slice(-250).join(' | ') : '')); vensters.length = 0;
  }
  if (deel('5zGX de proef: wat de review van 30 december vond')) {
    const IDB = require('fake-indexeddb').IDBFactory, ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef', tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; }, $ = (w, id) => w.document.getElementById(id);
    const open = async (od, idb) => { const w = await start(od, 'geen', idb, ADRES); w.eval('window.__her = 0; proefHerladen = () => { window.__her++; }'); return w; }, compleet = (w) => tot(() => w.eval('proefNet.compleet')), gewoon = async (od, idb) => { const g = await start(od, null, idb); await rust(2500); g.close(); }, inBeeld = (w) => { w.eval('proefNet.nagegaan = 0'); w.document.dispatchEvent(new w.Event('visibilitychange')); };
    const kv = (idb, naam, f) => new Promise((ja) => { const q = idb.open(naam); q.onsuccess = () => { const d = q.result, t = d.transaction('kv', 'readwrite'), r = f(t.objectStore('kv')); t.oncomplete = () => { d.close(); ja(r && r.result); }; }; }), nee = (status) => ({ ok: false, status, headers: { get: () => null }, json: async () => ({}), text: async () => '' });
    const opnieuw = async (w, od, idb) => { await w.eval('proefTerugzetten(proefBron.records())'); await tot(() => w.__her); w.close(); const n = await open(od, idb); await compleet(n); return n; }, er = (neps) => [...neps].filter(([, q]) => q.bestanden.size).map(([naam]) => naam).join();
    /* Een leeggehaalde OneDrive: het nieuwe begin krijgt toch een hoger nummer, en een achterblijver haalt nooit een map weg die hij niet kent. */
    { const od = onedrive('actie;Los\n'), { neps, mee } = metProef(od, 'proefnr'), tel = new IDB(), lap = new IDB(); await gewoon(od, tel); await gewoon(od, lap); let P = await open(od, tel); await compleet(P); P = await opnieuw(P, od, tel); const L = await open(od, lap); await compleet(L); for (const n of neps.values()) n.bestanden.clear(); P = await opnieuw(P, od, tel);
      controle('na een leeggehaalde OneDrive begint een nieuwe proef boven het oude nummer', er(neps).split(',').includes('proefnr3'), er(neps)); inBeeld(L); controle('en het andere apparaat gaat mee', await tot(() => L.__her === 1)); L.close(); P.close();
      const M = new IDB(); await gewoon(od, M); let Q = await open(od, M); await compleet(Q); neps.get('proefnr1') && neps.get('proefnr1').zet('wijzer/omzetten.json', '{}'); mee.length = 0; inBeeld(Q); await tot(() => mee.some((v) => /v2:\/children/.test(v))); await slaap(200); controle('een map met een lager nummer die er bij het begin niet was, blijft staan', !mee.some((v) => v.startsWith('DELETE')) && er(neps).includes('proefnr1'), mee.filter((v) => v.startsWith('DELETE')).join() + ' ' + er(neps)); Q.close(); vensters.length = 0; }
    /* Een apparaat dat in beeld blijft terwijl elders opnieuw begonnen wordt. */
    { const od = onedrive('actie;Los\n'), { neps } = metProef(od, 'proefnr'), tel = new IDB(), lap = new IDB(); await gewoon(od, tel); await gewoon(od, lap); let P = await open(od, tel); await compleet(P); const L = await open(od, lap); await compleet(L); await slaap(2500); P = await opnieuw(P, od, tel); await tot(() => !neps.get('proefnr1').bestanden.size); L.eval('proefNet.nagegaan = Date.now() - 10000; proefBron.nu()'); controle('in beeld gebleven terwijl de oude map weg is: bij de eerste ronde al mee, niet pas na een kwartier', await tot(() => L.__her === 1, 5000), L.__her);
      const v = $(P, 'doenTekst'); P.eval("proefLeeg = async () => { window.__her += 10; }"); v.value = 'half getypt'; const n9 = require('./nep-drive.cjs')(Date.now(), 'proefnr9'); neps.set('proefnr9', n9); n9.zet('wijzer/omzetten.json', '{}'); inBeeld(P); await slaap(400); const met = P.__her; v.value = ''; inBeeld(P); controle('een half getypte regel in het toevoegvak houdt het meegaan tegen', met === 0 && await tot(() => P.__her === 10), met + ' ' + P.__her); P.close(); L.close(); vensters.length = 0; }
    /* Een kopie op het apparaat die niet te lezen is. */
    { const od = onedrive('actie;Los\n'), { neps } = metProef(od, 'proefnr'), tel = new IDB(), g = await start(od, null, tel); await rust(1500); const huis = await maakMap(g, g.document, 'Huis'); g.__doen.handelen(g.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ma001', velden: { naam: 'Gras' } }], huis)); await rust(3000); g.close(); const naam = 'kopie_' + huis, k = await kv(tel, 'doen', (s) => s.get(naam)); await kv(tel, 'doen', (s) => s.put(Object.assign({}, k, { tekst: k.tekst.slice(0, 40) }), naam));
      const best = Object.keys(od.bestanden).find((q) => q.includes(huis)), heel = od.bestanden[best].tekst; od.zet(best, heel.slice(0, 40)); let P = await open(od, tel); controle('ook het bestand op OneDrive is niet te lezen: niet beginnen, en dat zeggen', await tot(() => $(P, 'syncWoord').textContent === 'Een bestand op OneDrive is niet te lezen') && !neps.get('proefnr1').bestanden.size, $(P, 'syncWoord').textContent); controle('Herstellen staat er pas als alles er is', $(P, 'proefHerstel').hidden); od.zet(best, heel); $(P, 'btnSyncNu').click(); controle('een onleesbare kopie op het apparaat: het goede bestand van OneDrive telt', await compleet(P) && P.__doen.modelVan(huis).items.size === 1 && !$(P, 'proefHerstel').hidden, P.__doen.modelVan(huis) && P.__doen.modelVan(huis).items.size);
      /* Herstellen: eerst lukt het bewaren niet; dan drie keer achter elkaar. */
      await tot(() => P.eval('!proefBron.sync().bezig')); P.eval("window.__kv = kvSet; kvSet = async (a, b) => { if (a === 'proefVoor') throw new Error('vol'); return __kv(a, b); }"); $(P, 'proefHerstel').click(); controle('bewaren lukt niet: gezegd, en er is niets gebeurd', await tot(() => /Herstellen lukte niet/.test($(P, 'meldingen').textContent)) && !P.eval('proefNet.herstelt')); P.eval('kvSet = __kv'); const n = async () => ((await kv(tel, 'doen-proefapp', (s) => s.get('proefVoor'))) || []); for (let i = 1; i <= 2; i++) { $(P, 'proefHerstel').click(); await tot(async () => (await n()).length === i); await tot(() => !P.eval('proefNet.herstelt') && P.eval('proefNet.compleet'), 15000); await slaap(100); if (i === 1) P.__doen.handelen([{ actie: 'weg', soort: 'item', b: '', id: [...P.__doen.model.items.keys()][0] }]); }
      const rij = await n(); controle('nog eens herstellen: de kopie van de eerste keer is er nog', rij.length === 2 && /Los/.test(rij[1].tekst) && !/Los/.test(rij[0].tekst) && $(P, 'proefVoorTijd').textContent.split(' · ').length === 2, rij.length + ' ' + $(P, 'proefVoorTijd').textContent);
      /* Een handeling die stukloopt. */
      let bord = ''; Object.defineProperty(P.navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { bord = t; } } }); P.eval("proefNiet([bronFout(new Error('stuk'))], [{ actie: 'nieuw', soort: 'item', b: '', id: 'x', velden: { naam: 'Mijn tekst' } }])"); const m = $(P, 'm-nietverwerkt'); [...m.querySelectorAll('button')].find((b) => b.textContent === 'Kopiëren').click(); await stil(30); controle('een wijziging die verloren ging: een melding, met wat er getypt was', /niet verwerkt/.test(m.textContent) && bord === 'Mijn tekst', bord); P.close();
      /* Een ander venster houdt de opslag vast. */
      const Z = await open(od, tel); await compleet(Z); const vast = await new Promise((ja) => { const q = tel.open('doen-proefapp-sync'); q.onsuccess = () => ja(q.result); }); Z.eval('proefTerugzetten(proefBron.records())'); await tot(() => Z.__her); Z.close(); let Y = null; start(od, 'geen', tel, ADRES).then((w) => { Y = w; }); await tot(() => vensters.length && /Sluit de app in andere vensters/.test(vensters[vensters.length - 1].document.getElementById('meldingen').textContent)); const w = vensters[vensters.length - 1], zei = $(w, 'meldingen').textContent; vast.close(); controle('de opslag zit vast in een ander venster: dat staat er, en daarna gaat het vanzelf verder', /Sluit de app/.test(zei) && await compleet(w) && !/Sluit de app/.test($(w, 'meldingen').textContent), zei); w.close(); vensters.length = 0; }
    /* Een geweigerd bewijs terwijl er in de gewone app opnieuw is aangemeld, of afgemeld. */
    { const od = onedrive('actie;Los\n'), { stand } = metProef(od, 'proefnr'), tel = new IDB(); await gewoon(od, tel); const P = await open(od, tel); await compleet(P); await slaap(2500); const oud = await kv(tel, 'doen', (k) => k.get('auth')), na = async (nieuw) => { await P.eval("kvGet('auth')"); await kv(tel, 'doen', (k) => (nieuw ? k.put(nieuw, 'auth') : k.delete('auth'))); let n = 0; stand.vang = (u) => (/v2/.test(u) && n++ === 0 ? nee(401) : /oauth2/.test(u) ? nee(500) : null); await P.eval("proefHaal('/me/drive/special/approot:/v2:/children?$select=name&$top=200')").catch((e) => e); stand.vang = null; return kv(tel, 'doen', (k) => k.get('auth')); };
      const een = await na(Object.assign({}, oud, { refresh: 'NIEUW', access: 'NIEUW' })), twee = await na(null); controle('een geweigerd bewijs: een nieuwere aanmelding blijft staan, en na afmelden komt er geen terug', een.refresh === 'NIEUW' && een.access === 'NIEUW' && !twee, JSON.stringify([een, twee])); P.close(); vensters.length = 0; }
  }
  if (deel('5zGY het Archief in de proef: alles compleet en terug te zetten, een tik leest, en het heet Archief')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; }, $ = (w, id) => w.document.getElementById(id), ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef';
    od.zet('doen.json', JSON.stringify({ versie: FORMAAT, items: { op001: { naam: 'Open' }, ged01: { naam: 'Net gedaan', klaar: '2026-12-20T10:00', notitie: 'lang\nverhaal', datum: '2026-12-19', prio: 'hoog' }, her01: { naam: 'Vuilnis', datum: '2027-01-04', herhaal: 'week' }, her02: { naam: 'Vuilnis', van: 'her01', klaar: '2026-12-28T09:00', datum: '2026-12-28', herhaalde: 'week' } }, archief: { ar001: { naam: 'Oud ding', tijd: '2025-03-02T11:00', notitie: 'van toen' } } }));
    const idb = new (require('fake-indexeddb').IDBFactory)(), g = await start(od, null, idb); await rust(2500); const regels = (w) => [...w.document.querySelectorAll('#gedaanScherm .gedaanrij .nm')].map((e) => e.textContent), tik = async (w, naam) => { [...w.document.querySelectorAll('#gedaanScherm .gedaanrij')].find((r) => r.textContent.includes(naam)).click(); await stil(40); return $(w, 'keuze'); }, scherm = async (w) => { w.eval("toonScherm('gedaan')"); await stil(40); w.eval("gedaanPerLijst = true; gedaanStand.sleutel = ''; tekenLog()"); await stil(40); };
    await scherm(g); { const k = await tik(g, 'Net gedaan'); controle('de gewone app: nog Gedaan, en een tik op een gedaan item opent het bewerkvenster', $(g, 'tab-gedaan').getAttribute('aria-label') === 'Gedaan' && !!k.querySelector('#lzNaam') && $(g, 'gedaanOpentKeuzeLabel').textContent === 'Gedaan opent met'); } g.eval('sluitKeuze()'); g.close();
    const P = await start(od, 'geen', idb, ADRES); await tot(() => P.eval('proefNet.compleet')); await scherm(P); const d = P.document;
    controle('alles staat er, ook wat al ingekort was', ['Net gedaan', 'Vuilnis', 'Oud ding'].every((n) => regels(P).some((x) => x.includes(n))) && d.querySelectorAll('#gedaanScherm .gedaanrij:not(.terugbaar)').length === 0, regels(P).join());
    const woorden = [$(P, 'tab-gedaan').getAttribute('aria-label'), $(P, 'kopGedaan').getAttribute('aria-label'), $(P, 'gedaanOpentKeuzeLabel').textContent, $(P, 'menuGedaanLijst').getAttribute('aria-label'), d.querySelector('#gedaanScherm .gedaantitel').textContent, $(P, 'gedaanZoek').getAttribute('aria-label')]; controle('het heet overal Archief', woorden.join() === 'Archief,Archief,Archief opent met,Menu in Archief,Archief,Archief zoeken', woorden.join());
    P.eval("toonScherm('instellingen')"); await stil(40); controle('in Instellingen ook geen Gedaan of Opnieuw meer, en de twee instellingen zijn weg', [...d.querySelectorAll('#scherm-instellingen .label, #scherm-instellingen .label2, #scherm-instellingen button')].filter((e) => !e.closest('[hidden]')).every((e) => !/Gedaan|of Opnieuw/.test(e.textContent + (e.getAttribute('aria-label') || ''))) && $(P, 'archiefBewaren').closest('.rij').hidden && $(P, 'gedaanBewaren').closest('.rij').hidden, [...d.querySelectorAll('#scherm-instellingen .label, #scherm-instellingen .label2')].map((e) => e.textContent).filter((t) => /Gedaan|Opnieuw/.test(t)).join());
    /* Een tik leest, ook wat al ingekort was; terugzetten, en dan het potlood. */
    await scherm(P); let k = await tik(P, 'Oud ding'); controle('een tik op iets van lang geleden: het leesvenster, met Terugzetten en het potlood', k.getAttribute('aria-label') === 'Archief: Oud ding' && !k.querySelector('#lzNaam') && !!k.querySelector('.lsterug') && /van toen/.test(k.textContent)); k.querySelector('.lsterug').click(); await stil(40); const oud = [...P.__doen.model.items.values()].find((x) => x.naam === 'Oud ding'); controle('terugzetten: weer open, compleet', !oud.klaar && oud.notitie === 'van toen'); k.querySelector('.lsbewerk').click(); await stil(60); controle('daarna het potlood: het gewone bewerkscherm van dat item', P.eval('bewerkStand.id') === oud.id, P.eval('bewerkStand.id')); P.eval('actieDicht()'); await stil(40);
    await scherm(P); k = await tik(P, 'Net gedaan'); controle('ook een tik op iets van kort geleden leest eerst', !!k.querySelector('.leesnaam') && !k.querySelector('#lzNaam')); k.querySelector('.lsbewerk').click(); await stil(40); controle('het potlood opent nog het venster van Gedaan', !!$(P, 'lzNaam') && $(P, 'keuze').querySelector('h3 .vh').textContent === 'Archief'); P.eval('sluitKeuze()');
    /* Een keer van een herhalende: het potlood gaat na terugzetten naar de herhalende. */
    await scherm(P); k = await tik(P, 'Vuilnis'); k.querySelector('.lsterug').click(); await stil(40); k.querySelector('.lsbewerk').click(); await stil(60); controle('een keer van een herhalende die teruggaat: het potlood opent iets dat er is', !!P.eval('bewerkStand.id') && !!P.__doen.model.items.get(P.eval('bewerkStand.id')), P.eval('bewerkStand.id')); P.eval('actieDicht()');
    controle('geen onverwachte fouten', !/Sync:|Onverwachte fout/.test(JSON.stringify(await P.__doen.kvGet('logboek'))), JSON.stringify(await P.__doen.kvGet('logboek')).slice(0, 300)); P.close(); vensters.length = 0;
  }
  if (deel('5zGZ het Archief in de proef: zoeken met @map en =lijst')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; }, ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef';
    const idb = new (require('fake-indexeddb').IDBFactory)(), g = await start(od, null, idb); await rust(1500);
    const huis = await maakMap(g, g.document, 'Huis'), werk = await maakMap(g, g.document, 'Werk'), items = (b, xs) => g.__doen.handelen(g.__doen.metDoel(xs.map(([id, naam, klaar, x]) => ({ actie: 'nieuw', soort: 'item', id, velden: Object.assign({ naam }, klaar ? { klaar } : {}, x) })), b)), lijst = (b, id, naam) => g.__doen.handelen(g.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id, velden: { naam } }], b));
    lijst(huis, 'lt001', 'Tuin'); lijst(huis, 'lt002', 'Tuinhuis'); lijst(werk, 'lw001', 'Offertes'); const NU = g.eval('datumTekst(new Date())') + 'T00:05', OUD = '2025-03-02T11:00';
    items(huis, [['hu001', 'Heg knippen', NU, { lijst: 'lt001', volg: '1' }], ['hu002', 'Dak nakijken', NU, { lijst: 'lt002' }], ['hu003', 'Lamp', NU], ['hu004', 'Gras zaaien', OUD, { lijst: 'lt001' }], ['hu005', 'Heg water geven', '', { lijst: 'lt001' }]]);
    items(werk, [['we001', 'Offerte dak', NU, { lijst: 'lw001' }], ['we002', 'Bellen', NU, { notitie: 'over de offerte #klant' }], ['we003', 'Kast', OUD]]);
    g.__doen.kiesMap(huis); await rust(2500);
    { const v = g.document.getElementById('gedaanZoek'); g.eval("toonScherm('gedaan')"); await stil(40); v.focus(); v.value = '@Werk'; v.dispatchEvent(new g.Event('input')); await stil(40); controle('de gewone app: Gedaan zoekt niet op map (geen keuzes, niets gevonden)', !g.document.querySelector('.atoptie') && !g.document.querySelector('#gedaanScherm .gedaanrij')); g.document.getElementById('gedaanLinks').click(); }
    g.close();
    const P = await start(od, 'geen', idb, ADRES); await tot(() => P.eval('proefNet.compleet')); P.__doen.kiesMap(huis); await stil(60); P.eval("toonScherm('gedaan')"); await stil(40);
    const d = P.document, vak = d.getElementById('gedaanZoek'), typ = async (t) => { vak.focus(); vak.value = t; vak.dispatchEvent(new P.Event('input')); await stil(40); }, rijen = () => [...d.querySelectorAll('#gedaanScherm .gedaanrij')], namen = () => rijen().map((r) => r.querySelector('.nm').textContent).sort().join(), koppen = () => [...d.querySelectorAll('#gedaanScherm .kopnaam')].map((e) => e.textContent).join(), lijstIn = () => rijen().filter((r) => r.querySelector('.lijstlabel')).map((r) => r.querySelector('.nm').textContent + ':' + r.querySelector('.lijstlabel').textContent).sort().join(), keuzes = () => (d.getElementById('tagLijst').hidden ? '' : [...d.querySelectorAll('.atoptie .nm')].map((e) => e.textContent).join()), leeg = () => (d.querySelector('#gedaanScherm .leegregel') || {}).textContent || '';
    const perLijst = async (aan) => { P.eval('gedaanPerLijst = ' + aan + "; gedaanStand.sleutel = ''; tekenLog()"); await stil(30); }; await perLijst(false);
    controle('zonder zoeken: alleen de gekozen map', namen() === 'Dak nakijken,Heg knippen,Lamp' && !rijen().some((r) => 'b' in r.dataset), namen());
    await typ('@'); controle('@ : de mappen boven de balk, de lijst is nog leeg zonder melding', /Huis/.test(keuzes()) && /Werk/.test(keuzes()) && !rijen().length && !leeg(), keuzes() + '|' + leeg());
    await typ('@We'); d.querySelector('.atoptie').click(); await stil(40); controle('een tik op de map vult aan, en dan staat er wat daar gedaan is, per periode (oud nog dicht)', vak.value === '@Werk ' && namen() === 'Bellen,Offerte dak' && /Vandaag/.test(koppen()) && /2025/.test(koppen()), vak.value + '|' + namen() + '|' + koppen());
    controle('en boven de balk staan de lijsten van die map', keuzes() === 'Lijst?,Offertes', keuzes()); controle('de aantallen bij de filters zijn van die map', d.querySelector('#gedaanF-alles .n').textContent === '3', d.querySelector('#gedaanF-alles .n').textContent);
    await perLijst(true); controle('per lijst: de lijsten van die map als kop', koppen() === 'Offertes,Zonder lijst' && namen() === 'Bellen,Kast,Offerte dak', koppen() + '|' + namen());
    await typ('@Werk offerte'); controle('met een zoekterm erbij, ook in de notitie, en het gevonden stuk is geel', namen() === 'Bellen,Offerte dak' && d.querySelectorAll('#gedaanScherm mark').length === 2, namen()); controle('zoeken gaat niet per lijst: de lijst in de regel, zonder lijst niets', koppen() === 'Archief' && lijstIn() === 'Offerte dak:Offertes', koppen() + lijstIn()); await perLijst(false); controle('ook met de perioden aan', koppen() === 'Archief' && lijstIn() === 'Offerte dak:Offertes', koppen() + '|' + lijstIn());
    await typ('heg'); controle('ook in de gekozen map', lijstIn() === 'Heg knippen:Tuin' && namen() === 'Heg knippen', lijstIn()); await typ('/a'); controle('en in alle mappen: samen, met de map en de lijst in de regel', koppen() === 'Open,Archief' && rijen().every((r) => r.dataset.b) && lijstIn() === 'Bellen:Werk,Dak nakijken:Huis · Tuinhuis,Gras zaaien:Huis · Tuin,Kast:Werk,Lamp:Huis,Offerte dak:Werk · Offertes', koppen() + '|' + lijstIn());
    await typ(''); controle('zonder zoeken staat de lijst niet in de regel', rijen().length === 3 && !lijstIn(), lijstIn());
    P.__doen.handelen(P.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'hu001', veld: 'datum', oud: '', nieuw: '2025-03-01' }, { actie: 'zet', soort: 'item', id: 'hu001', veld: 'notitie', oud: '', nieuw: 'met mos' }], huis)); await stil(40); await typ('knippen'); controle('achter de datum, boven de notitie', [...rijen()[0].children].map((e) => e.className).join() === 'nmrij,metlijst,notitie,vh' && [...rijen()[0].querySelector('.metlijst').children].map((e) => e.className).join() === 'wanneer,lijstlabel', rijen()[0].innerHTML.replace(/<svg.*?<\/svg>/g, ''));
    { P.eval("toonScherm('doen')"); await stil(40); const v = d.getElementById('doenTekst'); for (const [t, wil] of [['gras', 'Tuin'], ['/gras', 'Huis · Tuin'], ['@Huis gras', 'Tuin']]) { v.focus(); v.value = t; v.dispatchEvent(new P.Event('input')); await stil(300); const r = d.querySelector('#doenLijst .zoekgedaan .gedaanrij'); if (!r) { const k = d.querySelector('#doenLijst .zoekgedaan .kopbalk'); if (k) { k.click(); await stil(40); } } const q = d.querySelector('#doenLijst .zoekgedaan .gedaanrij .lijstlabel'); controle(t + ' op Lijsten: in het Archief ook de lijst', !!q && q.textContent === wil, d.getElementById('doenLijst').textContent); } v.value = ''; v.dispatchEvent(new P.Event('input')); P.eval("toonScherm('gedaan')"); await stil(40); }
    await perLijst(true);
    await typ('@Werk #klant'); controle('en op een tag', namen() === 'Bellen', namen()); await typ('@Werk =Offertes '); controle('@map =lijst', namen() === 'Offerte dak', namen()); await typ('@Werk =?'); controle('@map =? : zonder lijst', namen() === 'Bellen,Kast', namen());
    await typ('=Tuin'); controle('=lijst: van de gekozen map, precies die lijst (niet Tuinhuis), en alleen wat gedaan is', namen() === 'Gras zaaien,Heg knippen' && /Tuinhuis/.test(keuzes()) === false, namen() + '|' + keuzes()); await typ('=Tu'); controle('=begin: de lijsten boven de balk', keuzes() === 'Tuin,Tuinhuis', keuzes()); await typ('=Tuin gras'); controle('=lijst met een zoekterm', namen() === 'Gras zaaien', namen());
    await typ('/=Offertes'); controle('/=lijst: ook in een andere map', namen() === 'Offerte dak', namen()); await typ('@Werk zzz'); controle('niets gevonden', leeg() === 'Niets gevonden' && !rijen().length, leeg());
    await typ(' @Werk'); controle('met een spatie vooraan is het gewone tekst', leeg() === 'Niets gevonden', leeg());
    { await typ('=Tuin'); d.querySelector('#gedaanF-volg').click(); await stil(40); controle('samen met het filter van de vlag', namen() === 'Heg knippen', namen()); d.querySelector('#gedaanF-alles').click(); await stil(40); }
    /* Tab en spatie vullen aan, zoals op Lijsten. */
    await typ('@Wer'); { const e = new P.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }); vak.dispatchEvent(e); await stil(30); controle('Tab vult aan', e.defaultPrevented && vak.value === '@Werk ', vak.value); }
    await typ('@Wer'); { vak.setSelectionRange(4, 4); const e = new P.InputEvent('beforeinput', { data: ' ', inputType: 'insertText', bubbles: true, cancelable: true }); vak.dispatchEvent(e); await stil(30); controle('een spatie ook, als er één keuze is', e.defaultPrevented && vak.value === '@Werk ', vak.value); }
    /* Een regel van een andere map: lezen, terugzetten en selecteren raken die map, en je blijft waar je bent. */
    const open = (b, naam) => [...P.eval('modelVan')(b).items.values()].some((r) => r.naam === naam && !r.klaar);
    rijen().find((r) => r.textContent.includes('Offerte dak')).click(); await stil(40); d.querySelector('#keuze .lsterug').click(); await stil(60); controle('lezen en terugzetten uit een andere map: daar weer open, en de gekozen map blijft', open(werk, 'Offerte dak') && P.eval('gekozen') === huis); P.eval('sluitKeuze()'); await stil(40);
    await typ('@Werk '); controle('het is meteen weg uit het Archief', namen() === 'Bellen,Kast', namen());
    P.eval('gedaanKiesStart()'); await stil(30); d.querySelector('#gedaanScherm .kopkies').click(); await stil(30); controle('selecteren op een kop', d.querySelector('#gedaanScherm .seltal').firstChild.textContent === '2' && d.querySelectorAll('#gedaanScherm .gedaanrij.gekozen').length === 2); P.eval('gedaanKiesTerug()'); await stil(60); controle('en alles daarvan terugzetten, in die map', open(werk, 'Bellen') && open(werk, 'Kast') && !rijen().length && leeg() === 'Niets gevonden', namen() + leeg());
    vak.blur(); await typ(''); vak.blur(); await stil(30); d.getElementById('gedaanLinks').click(); await stil(30); controle('het zoekmenu heeft @ en =', ['/', '*', '@', '='].every((k) => d.querySelector('#tagLijst [data-menu="' + k + '"]'))); P.eval('zoekMenuDicht()');
    controle('leeg zoekvak: weer de gekozen map', namen() === 'Dak nakijken,Gras zaaien,Heg knippen,Lamp', namen());
    controle('geen onverwachte fouten', !/Sync:|Onverwachte fout/.test(JSON.stringify(await P.__doen.kvGet('logboek'))), JSON.stringify(await P.__doen.kvGet('logboek')).slice(0, 300)); P.close(); vensters.length = 0;
  }
  if (deel('5zH1 de prullenbak in de proef: alles wat weg is, lezen en terugzetten')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const idb = new (require('fake-indexeddb').IDBFactory)(), g = await start(od, null, idb); await rust(1500); const huis = await maakMap(g, g.document, 'Huis'); g.__doen.kiesMap(huis); await rust(2500);
    controle('de gewone app heeft geen prullenbak', g.document.getElementById('naarPrullenbak').hidden); g.close();
    const P = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); await tot(() => P.eval('proefNet.compleet')); const d = P.document, $ = (id) => d.getElementById(id), stap = (b, hs) => { P.__doen.handelen(P.__doen.metDoel(hs, b)); }, inst = async () => { P.eval("toonScherm('instellingen')"); await stil(40); }, open = async () => { await inst(); $('naarPrullenbak').click(); await stil(40); };
    const rijen = () => [...d.querySelectorAll('#backupScherm .prulrij')], namen = () => rijen().map((r) => r.querySelector('.prulnaam').textContent).join(), tik = async (naam) => { rijen().find((r) => r.textContent.includes(naam)).click(); await stil(40); return $('keuze'); }, model = (b) => P.eval('modelVan')(b), vind = (b, naam) => [...model(b).items.values()].find((r) => r.naam === naam);
    await open(); controle('leeg: Niets weggegooid, en geen getal in Instellingen', /Niets weggegooid/.test($('backupScherm').textContent) && !rijen().length && $('prulAantal').textContent === '' && !$('naarPrullenbak').hidden); P.eval('backupSluiten()');
    const GISTEREN = P.eval("verschuif(datumTekst(new Date()), -1, 'dag')");
    stap(huis, [{ actie: 'nieuw', soort: 'lijst', id: 'lt001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'lt002', velden: { naam: 'Zolder' } }]);
    stap(huis, [['pa001', 'Gras', { lijst: 'lt001', notitie: 'zaaien\n1 < 2', datum: '2026-12-31', prio: 'hoog' }], ['pa002', 'Dak', { lijst: 'lt002' }], ['pa003', 'Klaar ding', { klaar: GISTEREN + 'T10:00' }], ['pa004', 'Blijft', {}], ['pa005', 'Heel oud', {}], ['pa006', 'Afval', { datum: '2027-01-04', herhaal: 'week' }]].map(([id, naam, x]) => ({ actie: 'nieuw', soort: 'item', id, velden: Object.assign({ naam }, x) })));
    stap('', [{ actie: 'nieuw', soort: 'item', id: 'pb001', velden: { naam: 'Los' } }]); await stil(60);
    const weg = (b, id) => stap(b, [{ actie: 'weg', soort: 'item', id }]);
    P.eval("var echteTijd = tijdstipTekst; tijdstipTekst = () => '2026-08-01T10:00'"); weg(huis, 'pa005'); P.eval('tijdstipTekst = echteTijd');
    for (const [b, id] of [[huis, 'pa001'], ['', 'pb001'], [huis, 'pa002'], [huis, 'pa003']]) weg(b, id); await stil(60);
    await inst(); controle('in Instellingen het aantal van de laatste 90 dagen', $('prulAantal').textContent === '4', $('prulAantal').textContent);
    await open(); controle('alle mappen bij elkaar, het laatst weggegooide bovenaan, zonder wat ouder is', namen() === 'Klaar ding,Dak,Los,Gras', namen()); controle('bij elke regel de map en wanneer', rijen().map((r) => r.querySelector('.sub').textContent).every((t, i) => new RegExp('^' + (i === 2 ? 'Map\\?' : 'Huis') + ' · vandaag \\d\\d:\\d\\d$').test(t)), rijen().map((r) => r.querySelector('.sub').textContent).join('|'));
    controle('onderaan Ouder tonen, met het aantal', $('prulOuder').textContent === 'Ouder tonen (1)'); $('prulOuder').click(); await stil(30); controle('en dan staat het eronder', namen() === 'Klaar ding,Dak,Los,Gras,Heel oud' && [...d.querySelectorAll('#backupScherm h3')].map((e) => e.textContent).join() === 'Laatste 90 dagen,Ouder' && !$('prulOuder'), namen());
    /* Lezen en terugzetten. */
    let k = await tik('Gras'); controle('een tik leest: de notitie als tekst, de plek en de datum van toen', k.querySelector('.leesnaam').textContent === 'Gras' && /zaaien\s1 < 2/.test(k.textContent) && /Tuin · Huis/.test(k.textContent) && /weggegooid vandaag/.test(k.textContent) && !k.querySelector('.lsbewerk'), k.textContent.slice(0, 200));
    $('prulTerug').click(); await stil(60); { const r = vind(huis, 'Gras'); controle('Terugzetten: weer in zijn lijst, met alles erop, en uit de prullenbak', !!r && r.lijst === 'lt001' && r.datum === '2026-12-31' && r.prio === 'hoog' && /zaaien/.test(r.notitie) && !r.klaar && namen() === 'Klaar ding,Dak,Los,Heel oud' && !$('keuze'), namen() + JSON.stringify(r)); }
    { const m = [...d.querySelectorAll('#meldingen > *')].find((e) => /Gras teruggezet/.test(e.textContent)); controle('met Ongedaan maken', !!m); [...m.querySelectorAll('button')].find((b) => /Ongedaan/.test(b.textContent)).click(); await stil(60); controle('dan is het weer weg, bovenaan', !vind(huis, 'Gras') && namen() === 'Gras,Klaar ding,Dak,Los,Heel oud', namen()); }
    k = await tik('Klaar ding'); controle('bij iets dat gedaan was staat dat erbij', /gedaan gisteren 10:00/.test(k.textContent), k.textContent.slice(0, 160)); $('prulTerug').click(); await stil(60); controle('en het komt gedaan terug', (vind(huis, 'Klaar ding') || {}).klaar === GISTEREN + 'T10:00');
    /* De lijst en de map zijn er niet meer. */
    stap(huis, [{ actie: 'weg', soort: 'lijst', id: 'lt002' }]); await stil(60); await tik('Dak'); $('prulTerug').click(); await stil(60); controle('de lijst is weg: terug zonder lijst in dezelfde map', !!vind(huis, 'Dak') && vind(huis, 'Dak').lijst === '');
    /* Een keer van een herhalende die weer open gaat, is niet weggegooid; daarna echt weggooien wel. */
    const aantal = () => rijen().length, voor = aantal(); { const af = P.eval('actieAfvinken'); const n = P.eval('gekozen'); if (n !== huis) P.__doen.kiesMap(huis); await stil(40); af(P.eval('acties').find((a) => a.naam === 'Afval' && a.open)); await stil(20); for (const v of [...P.eval('lijstenStand.vertrekt').values()]) v.verstuur(); await stil(60); }
    P.eval('actieHeropenen')(P.eval('acties').find((a) => a.naam === 'Afval' && !a.open)); await stil(60); await open(); controle('een herhalende keer terugtikken komt niet in de prullenbak', !/Afval/.test(namen()), namen() + voor);
    { const los = [...model(huis).items.values()].find((r) => r.naam === 'Afval' && !r.herhaal); weg(huis, los.id); await stil(60); controle('de losse actie daarna weggooien wel, één keer', namen().split(',').filter((n) => n === 'Afval').length === 1, namen()); }
    weg(huis, 'pa006'); await stil(60); await tik('Afval'); controle('een open scherm loopt mee; een herhalende: de herhaling staat erbij', /Elke maandag/.test($('keuze').textContent) && !/gedaan/.test($('keuze').textContent), $('keuze').textContent.slice(0, 160)); $('prulTerug').click(); await stil(60); controle('en komt herhalend terug', [...model(huis).items.values()].some((r) => r.naam === 'Afval' && r.herhaal === 'week' && !r.klaar || r.id === 'pa006'));
    P.__doen.kiesMap(''); stap('', [{ actie: 'weg', soort: 'map', id: huis }]); await stil(80); await open(); controle('de map is weg: de regel zegt Map?', rijen().filter((r) => /Gras/.test(r.textContent)).every((r) => /^Map\? · /.test(r.querySelector('.sub').textContent)), rijen().map((r) => r.textContent).join('|')); await tik('Gras'); $('prulTerug').click(); await stil(60); controle('en het komt terug in Map?', !!vind('', 'Gras') && /zaaien/.test(vind('', 'Gras').notitie));
    /* Veel: per keer een deel; terug sluit het scherm. */
    stap('', ['pc001', 'pc002', 'pc003'].map((id) => ({ actie: 'nieuw', soort: 'item', id, velden: { naam: id } }))); for (const id of ['pc001', 'pc002', 'pc003']) weg('', id); P.eval('perKeer = 2'); await open(); controle('lange lijst: per keer een deel, met Toon meer', aantal() === 2 && !!d.querySelector('#backupScherm .meerb[data-meer="prul0"]'), aantal()); { const t = +d.querySelector('#backupScherm .tal').textContent; d.querySelector('#backupScherm .meerb[data-meer="prul0"]').click(); await stil(30); controle('Toon meer', aantal() === Math.min(4, t), aantal() + '/' + t); }
    d.querySelector('#backupScherm .terug').click(); await stil(40); controle('terug: Instellingen, met het goede aantal', $('backupScherm').hidden && $('prulAantal').textContent === String(P.eval('prulDelen()')[0].length));
    await tot(() => P.eval('proefBron.sync().wacht === 0 && !proefBron.sync().bezig'), 20000); const id2 = new (require('fake-indexeddb').IDBFactory)(), n2 = await start(od, null, id2); await rust(1500); n2.close(); const Q = await start(od, 'geen', id2, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); await tot(() => Q.eval('proefNet.compleet')); const lijst = (w) => w.eval('JSON.stringify(proefBron.weggegooid())'); await tot(() => lijst(Q) === lijst(P)); controle('een ander apparaat heeft dezelfde prullenbak', Q.eval('JSON.stringify(proefBron.weggegooid())') === P.eval('JSON.stringify(proefBron.weggegooid())') && Q.eval('proefBron.weggegooid()').length > 2, Q.eval('JSON.stringify(proefBron.weggegooid())')); Q.close();
    controle('geen onverwachte fouten', !/Sync:|Onverwachte fout/.test(JSON.stringify(await P.__doen.kvGet('logboek'))), JSON.stringify(await P.__doen.kvGet('logboek')).slice(0, 400)); P.close(); vensters.length = 0;
  }
  if (deel('5zH3 de backup in de proef: alles in één bestand, en een CSV met wat nog speelt')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const idb = new (require('fake-indexeddb').IDBFactory)(), g = await start(od, null, idb); await rust(1500); const huis = await maakMap(g, g.document, 'Huis'); g.__doen.kiesMap(huis); await rust(2500); g.close();
    const P = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'), d = P.document, $ = (id) => d.getElementById(id), blobs = {}, dl = []; await tot(() => P.eval('proefNet.compleet'));
    P.URL.createObjectURL = (b) => { const u = 'blob:' + Object.keys(blobs).length; blobs[u] = b; return u; }; P.URL.revokeObjectURL = () => {}; P.HTMLAnchorElement.prototype.click = function () { dl.push({ naam: this.download, blob: blobs[this.href] }); };
    const stap = (b, hs) => { P.__doen.handelen(P.__doen.metDoel(hs, b)); }, zegt = () => ($('m-lokaal-klaar') || { textContent: '' }).textContent, maak = async () => { dl.length = 0; P.eval("meldingWeg('m-lokaal-klaar')"); $('btnLokaal').click(); await tot(zegt); await stil(20); return Promise.all(dl.map((x) => x.blob.text())); };
    P.eval("toonScherm('instellingen')"); await stil(40);
    controle('in Instellingen: Backup downloaden en Uit bestand terugzetten', !$('btnLokaal').hidden && P.getComputedStyle($('btnLokaal').closest('.blok')).display !== 'none' && !$('btnLokaalTerug').hidden && $('proefTerugRij').hidden && $('lokaalLaatst').textContent === 'Nooit');
    stap(huis, [{ actie: 'nieuw', soort: 'lijst', id: 'lt001', velden: { naam: 'Tuin' } }]);
    stap(huis, [['ba001', 'Open ding', { lijst: 'lt001', datum: '2026-12-31' }], ['ba002', 'Een notitie', { soort: 'notitie', notitie: 'tekst; met "teken"' }], ['ba007', 'Vaste notitie', { soort: 'notitie', vast: '1' }], ['ba003', 'Klaar gewoon', { klaar: '2026-12-29T10:00' }], ['ba004', 'Klaar gevolgd', { klaar: '2026-12-29T11:00', volg: '1' }], ['ba005', 'Weggegooid', {}]].map(([id, naam, x]) => ({ actie: 'nieuw', soort: 'item', id, velden: Object.assign({ naam }, x) })));
    stap('', [{ actie: 'nieuw', soort: 'item', id: 'ba006', velden: { naam: 'Los ding' } }]); stap(huis, [{ actie: 'weg', soort: 'item', id: 'ba005' }]);
    const [json, csv] = await maak(), terug = await P.eval('bronBackupLees')(json), regels = csv.split('\r\n').slice(1).filter(Boolean);
    controle('twee bestanden met een eigen naam, datum en tijd; de melding en Laatste kloppen', dl.length === 2 && /^doen_alles_\d{8}_\d{4}\.json$/.test(dl[0].naam) && dl[1].naam === dl[0].naam.replace('.json', '.csv') && /^Backup opgeslagen in Downloads/.test(zegt()) && $('lokaalLaatst').textContent === 'Vandaag', dl.map((x) => x.naam).join() + zegt());
    controle('in het bestand staat alles, ook gedaan, weggegooid en net getypt, en het is terug te lezen', terug.reden === '' && ['ba001', 'ba002', 'ba003', 'ba004', 'ba005', 'ba006', 'lt001', huis].every((id) => terug.records.some((r) => r.id === id)), terug.reden + ' ' + terug.records.map((r) => r.id).join());
    controle('in de CSV alleen wat nog speelt: open en gevolgde acties, en van de notities alleen wat vastgezet is', regels.length === 4 && ['Open ding', 'Vaste notitie', 'Klaar gevolgd', 'Los ding'].every((n) => regels.some((r) => r.includes(n))) && regels.some((r) => /^Huis;Tuin;Actie;Open ding;/.test(r)), csv);
    /* Een eigen map: elk bestand teruggelezen; opruimen laat de backups van de gewone app staan. */
    const f = new Map(); let half = false; const map = { name: 'Backups', kind: 'directory', queryPermission: async () => 'granted', getFileHandle: async (n) => ({ getFile: async () => ({ text: async () => f.get(n).replace(/^\uFEFF/, '') }), createWritable: async () => { let b = ''; return { write: async (t) => { b += t; }, close: async () => { f.set(n, half ? b.slice(0, 50) : b); } }; } }), entries: async function* () { for (const n of [...f.keys()]) yield [n, { kind: 'file' }]; }, removeEntry: async (n) => { f.delete(n); } };
    const dag = P.__doen.datumTekst(new Date()).replace(/-/g, ''); for (const x of ['lokaal', 'alles']) for (const t of ['0000', '0001']) f.set('doen_' + x + '_' + dag + '_' + t + '.json', '{}'); P.__map = map; P.eval("lokaalMapH = __map; lokaal.backupMapNaam = 'Backups'");
    await maak(); const over = [...f.keys()].sort().join(); controle('in de eigen map: opgeslagen, en alleen de oudste van deze soort weg', !dl.length && /^Backup opgeslagen in Backups/.test(zegt()) && f.size === 5 && !f.has('doen_alles_' + dag + '_0000.json') && f.has('doen_lokaal_' + dag + '_0000.json') && f.has('doen_lokaal_' + dag + '_0001.json'), over);
    half = true; await maak(); half = false; controle('kwam er maar de helft op de schijf, dan staat de backup in Downloads', dl.length === 2 && /Geen toegang tot de backupmap Backups: de backup staat in Downloads/.test(zegt()) && /teruggelezen is het anders/.test(JSON.stringify(await P.__doen.kvGet('logboek'))), zegt()); P.eval("lokaalMapH = null; lokaal.backupMapNaam = ''");
    /* Wat niet mag: een halve backup, of een die niet terug te lezen is. */
    P.eval("window.__echt = proefBron; window.__lees = bronBackupLees; proefBron = Object.assign({}, __echt, { sync: () => Object.assign({}, __echt.sync(), { compleet: false }) })"); await maak(); controle('nog niet alles opgehaald: geen backup, en dat staat er', !dl.length && /Nog niet alles is opgehaald: geen backup gemaakt\./.test(zegt()), zegt());
    P.eval("proefBron = __echt; bronBackupLees = async () => ({ reden: 'beschadigd', records: [] })"); await maak(); controle('niet terug te lezen: niets opgeslagen, een melding en een regel in het logboek', !dl.length && /De backup is niet gelukt\./.test(zegt()) && /Lokale backup mislukt: de backup is niet terug te lezen: beschadigd/.test(JSON.stringify(await P.__doen.kvGet('logboek'))), zegt());
    P.eval("bronBackupLees = __lees; lokaal.laatst = Date.now() - 9 * 864e5; lokaal.herinner = 'w'; keuzeBewaren('lokaal')"); await stil(60); P.close();
    const Q = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); controle('Herinneren werkt ook hier', await tot(() => Q.document.getElementById('m-lokaal')) && /^Lokale backup 9 dagen geleden/.test(Q.document.getElementById('m-lokaal').textContent)); Q.close(); vensters.length = 0;
  }
  if (deel('5zI1 de schermen en de sync: een fout in een scherm raakt de sync niet')) {
    const IDB = require('fake-indexeddb').IDBFactory, ADRES = 'https://mv-systems-apps.github.io/doen/doen.html', tot = async (f, ms = 9000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const od = onedrive('actie;Los\n'), { stand } = metProef(od, 'proefnr'), a = new IDB(), b = new IDB(); for (const i of [a, b]) { const g = await start(od, null, i); await rust(2500); g.close(); }
    const open = async (i) => { const w = await start(od, 'geen', i, ADRES + '?proef'); await tot(() => w.eval('proefNet.compleet')); await tot(() => !w.eval('proefBron.sync().bezig')); return w; }, voeg = (w, id, naam) => w.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id, velden: { naam } }]), log = async (w) => JSON.stringify((await w.__doen.kvGet('logboek')) || []);
    const heeft = (w, id) => { const nu = Date.now(); if (!(w.__nu > nu - 1500)) { w.__nu = nu; w.eval('proefBron.nu()'); } return w.eval("proefBron.records().some((r) => r.id === '" + id + "')"); };
    const A = await open(a), B = await open(b); A.eval("tekenAlles = () => { throw new Error('scherm stuk'); }"); voeg(B, 'vb001', 'van B'); controle('een kapot scherm: wat een ander deed komt toch binnen', await tot(() => heeft(A, 'vb001'), 40000)); controle('en de fout staat in het logboek', await tot(async () => /Onverwachte fout: scherm stuk/.test(await log(A))), await log(A));
    /* Elke weg van de sync naar de schermen. */
    const gooit = A.eval("(() => { const uit = []; for (const f of [proefScherm(() => { throw new Error('x'); }), proefScherm(() => { throw null; })]) { try { f(); uit.push('ok'); } catch (e) { uit.push('gooit'); } } return uit.join(); })()"); controle('de afscherming laat niets door, ook niet als er niets gegooid wordt', gooit === 'ok,ok', gooit);
    /* Een record is alleen te lezen. */
    const r = B.eval("(() => { 'use strict'; try { centraalModel.items.get('vb001').naam = 'anders'; return 'veranderd'; } catch (e) { return e.name; } })()"); controle('een scherm kan een item niet zelf veranderen', r === 'TypeError' && B.eval("centraalModel.items.get('vb001').naam") === 'van B', r);
    /* Stil aanmelden niet terwijl er in een ander tekstvak getypt wordt. */
    stand.vang = (u) => (/openid-configuration/.test(u) ? { ok: true, status: 200, json: async () => ({}) } : null); const kv = await B.__doen.kvGet('auth'); await B.__doen.kvSet('auth', Object.assign({}, kv, { aangemeldOp: Date.now() - 21 * 3600e3 })); const v = B.document.createElement('input'); B.document.body.appendChild(v); v.value = 'Mapnaam'; v.focus();
    await B.eval('stilMag = true; aanmeldingOpTijd()'); controle('niet weg terwijl je in een ander vak typt', !(await B.__doen.kvGet('stilGeprobeerd'))); v.value = ''; await B.eval('stilMag = true; aanmeldingOpTijd()'); controle('een leeg vak houdt het niet tegen', !!(await B.__doen.kvGet('stilGeprobeerd'))); stand.vang = null; A.close(); B.close(); vensters.length = 0;
  }
  if (deel('5zHA zoeken geeft op Lijsten en in het Archief hetzelfde resultaat, onder koppen die klappen')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const idb = new (require('fake-indexeddb').IDBFactory)(); (await start(od, null, idb)).close(); const P = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); await tot(() => P.eval('proefNet.compleet')); const d = P.document;
    const huis = 'mh001', werk = 'mw001', stap = (b, hs) => P.__doen.handelen(P.__doen.metDoel(hs, b)), NU = P.eval('datumTekst(new Date())') + 'T00:05', item = (id, naam, x) => ({ actie: 'nieuw', soort: 'item', id, velden: Object.assign({ naam }, x) });
    stap('', [[huis, 'Huis'], [werk, 'Werk']].map(([id, naam]) => ({ actie: 'nieuw', soort: 'map', id, velden: { naam } }))); stap(huis, [{ actie: 'nieuw', soort: 'lijst', id: 'lt001', velden: { naam: 'Tuin' } }]);
    stap(huis, [item('zo001', 'Heg open', { lijst: 'lt001', notitie: 'met mos' }), item('zo002', 'Heg los'), item('zv001', 'Heg gevolgd', { klaar: NU, volg: '1', lijst: 'lt001' }), item('zk001', 'Heg klaar', { klaar: NU, lijst: 'lt001' }), item('zw001', 'Heg weg', { lijst: 'lt001', notitie: 'oud' }), item('zx001', 'Schuur', {})]);
    stap(werk, [item('wo001', 'Heg werk', { prio: 'hoog' }), item('wk001', 'Heg werk klaar', { klaar: NU }), item('ww001', 'Heg werk oud', {})]); stap(werk, [{ actie: 'weg', soort: 'item', id: 'ww001' }]); stap(huis, [item('zw002', 'Heg weg los', {})]); stap(huis, ['zw001', 'zw002'].map((id) => ({ actie: 'weg', soort: 'item', id })));
    P.__doen.kiesMap(huis); await stil(60);
    /* Wat er staat: "kop aantal(+ of -):regels", per kop. */
    const beeld = (plek) => [...d.querySelectorAll(plek + ' section.blok')].filter((x) => x.querySelector('.kopnaam, .lijstnaam')).map((x) => x.querySelector('.kopnaam, .lijstnaam').textContent.trim() + ' ' + (x.querySelector('.tal') || {}).textContent + (x.querySelector('[aria-expanded]').getAttribute('aria-expanded') === 'true' ? '+' : '-') + [...x.querySelectorAll('[data-id]')].filter((r) => /rij/.test(r.className)).map((r) => r.dataset.id).join()).join(' | ');
    const zoek = (id, naar) => async (t) => { const v = d.getElementById(id); if (d.getElementById(naar).hidden) { P.eval("toonScherm('" + naar.slice(7) + "')"); await stil(40); } v.focus(); v.value = t; v.dispatchEvent(new P.Event('input')); await stil(60); };
    const opL = zoek('doenTekst', 'scherm-doen'), inA = zoek('gedaanZoek', 'scherm-gedaan'), L = () => beeld('#doenLijst'), A = () => beeld('#gedaanScherm'), knoppen = (plek) => [...d.querySelectorAll(plek + ' .alleskl')], kop = (plek, naam) => [...d.querySelectorAll(plek + ' section.blok')].find((x) => x.textContent.startsWith(naam)).querySelector('.kopbalk');
    await opL('=Tuin heg'); controle('Lijsten: wat open is, Volgen, Overig', L() === 'Huis · Tuin 1+zo001 | Volgen 1+zv001 | Overig 1+zk001 | Prullenbak 1-', L());
    controle('alles klappen op de bovenste kop, en alleen daar', knoppen('#doenLijst').length === 1 && !!d.querySelector('#doenLijst section.blok:first-child .alleskl') && knoppen('#doenLijst')[0].getAttribute('aria-label') === 'Alles dichtklappen');
    controle('de koppen hebben hun icoon', [...d.querySelectorAll('#doenLijst .kopbalk')].every((k) => k.firstElementChild.tagName.toLowerCase() === 'svg'));
    controle('geen lijst in de regel als je in één lijst zoekt; de vlag staat er ook onder Volgen', !d.querySelector('#doenLijst .zoekgedaan .lijstlabel') && d.querySelectorAll('#doenLijst .zoekgedaan .volgteken').length === 1 && !!d.querySelector('#doenLijst [data-blok="zoekgedaan:volg"] .volgteken') && d.querySelectorAll('#doenLijst .zoekgedaan mark').length === 2);
    kop('#doenLijst', 'Huis').click(); await stil(40); controle('de bovenste kop klapt ook', L() === 'Huis · Tuin 1- | Volgen 1+zv001 | Overig 1+zk001 | Prullenbak 1-' && !d.querySelector('#doenLijst .meerb'), L());
    knoppen('#doenLijst')[0].click(); await stil(40); controle('alles dicht', L() === 'Huis · Tuin 1- | Volgen 1- | Overig 1- | Prullenbak 1-', L()); knoppen('#doenLijst')[0].click(); await stil(40); controle('alles open', L() === 'Huis · Tuin 1+zo001 | Volgen 1+zv001 | Overig 1+zk001 | Prullenbak 1+zw001', L());
    d.querySelector('#doenLijst [data-id="zw001"]').click(); await stil(60); controle('een tik in de prullenbak leest, met Terugzetten', !!d.getElementById('prulTerug')); P.eval('sluitKeuze()'); await stil(40);
    kop('#doenLijst', 'Overig').click(); await stil(40); await opL('=Tuin he'); controle('iets anders zoeken: weer alles open, de prullenbak dicht', /Overig 1\+zk001 \| Prullenbak 1-$/.test(L()), L());
    await opL('heg'); controle('zonder teken: dezelfde koppen', L() === 'Open 2+zo002,zo001 | Volgen 1+zv001 | Overig 1+zk001 | Prullenbak 2-', L());
    { const eerste = d.querySelector('#doenLijst section.blok .kopbalk'), dichtNu = () => P.eval("JSON.stringify([...lijstenStand.dicht || []])"), voor = P.eval('typeof lijstenStand.dicht') === 'undefined' ? '' : dichtNu(); (eerste.matches('[aria-expanded]') ? eerste : eerste.querySelector('[aria-expanded]')).click(); await stil(40); controle('ook een kop met open items klapt', / \d-/.test(L().split(' | ')[0]), L()); await opL(''); controle('en dat blijft niet hangen als het zoekvak leeg is', !d.querySelector('#doenLijst .zoekgedaan') && [...d.querySelectorAll('#doenLijst [data-id="zo001"], #doenLijst [data-id="zo002"]')].length === 2 && (voor === '' || dichtNu() === voor), L()); }
    await opL('weg'); controle('alleen in de prullenbak gevonden: dat staat er, geen Niets gevonden', L() === 'Prullenbak 2-' && !d.querySelector('#doenLijst .leegregel'), L()); await opL('klaar'); controle('niets gevolgds gevonden: de kop heet Archief', L() === 'Archief 1+zk001', L());
    await opL('/heg'); controle('alle mappen: open per map, dan Volgen en Overig van alles samen', L() === 'Huis 2+zo002,zo001 | Werk 1+wo001 | Volgen 1+zv001 | Overig 2+wk001,zk001 | Prullenbak 3-', L());
    controle('met de map erbij in de regel', [...d.querySelectorAll('#doenLijst .zoekgedaan .lijstlabel')].map((e) => e.textContent).join() === 'Huis · Tuin,Werk,Huis · Tuin');
    await opL('/!heg'); controle('/! : alleen belangrijk, en niets uit het Archief', L() === 'Werk 1+wo001', L());
    await opL('/werk klaar'); controle('alleen in het Archief gevonden: geen Niets gevonden', L() === 'Archief 1+wk001' && !d.querySelector('#doenLijst .leegregel'), L());
    await opL('');
    /* Het Archief: eerst wat gedaan is, daaronder dicht wat weg is en wat open staat. */
    await inA('=Tuin heg'); controle('Archief: dezelfde volgorde als Lijsten, met Open en Prullenbak dicht', A() === 'Open 1- | Volgen 1+zv001 | Overig 1+zk001 | Prullenbak 1-', A()); controle('ook hier geen lijst in de regel, wel de vlag en het woord geel', d.querySelectorAll('#gedaanScherm .gedaanrij mark').length === 2 && !d.querySelector('#gedaanScherm .gedaanlijst .lijstlabel') && d.querySelectorAll('#gedaanScherm .gedaanlijst .volgteken').length === 1);
    kop('#gedaanScherm', 'Prullenbak').click(); await stil(40); controle('Prullenbak open', /Prullenbak 1\+zw001/.test(A()), A()); d.querySelector('#gedaanScherm [data-id="zw001"]').click(); await stil(60); controle('een tik leest wat weg is, met Terugzetten', !!d.getElementById('prulTerug') && /Heg weg/.test(d.getElementById('keuze').textContent)); controle('en geen menu met wat daar niet kan', P.eval("Object.keys(veegActies(document.querySelector('#gedaanScherm [data-id=\"zw001\"]'))).length") === 0);
    d.getElementById('prulTerug').click(); await stil(80); controle('teruggezet: de prullenbak is weg uit het resultaat, en hij staat bij Open', A() === 'Open 2- | Volgen 1+zv001 | Overig 1+zk001', A());
    kop('#gedaanScherm', 'Open').click(); await stil(40); controle('Open klapt open', /Open 2\+zo001,/.test(A()), A()); d.querySelector('#gedaanScherm [data-id="zo001"] button.rondje').click(); await stil(40); controle('het rondje werkt ook hier', P.eval("lijstenStand.vertrekt.has('zo001')")); d.querySelector('#gedaanScherm [data-id="zo001"] button.rondje').click(); await stil(40); controle('en terugtikken ook', !P.eval("lijstenStand.vertrekt.has('zo001')"));
    d.querySelector('#gedaanScherm [data-id="zo001"] .tekstknop, #gedaanScherm [data-id="zo001"] .tekst').click(); await stil(60); controle('een tik bewerkt', d.getElementById('bwNaam') ? d.getElementById('bwNaam').value === 'Heg open' : /Heg open/.test(d.body.innerHTML) && !!P.eval('deel.el'), P.eval('deel.el && deel.el.id')); P.eval('history.back()'); await stil(120);
    await inA('heg'); controle('iets anders zoeken: Open weer dicht, ook in de hele map', A() === 'Open 3- | Volgen 1+zv001 | Overig 1+zk001 | Prullenbak 1-', A());
    await inA('/heg'); controle('alle mappen samen', A() === 'Open 4- | Volgen 1+zv001 | Overig 2+wk001,zk001 | Prullenbak 2-', A()); kop('#gedaanScherm', 'Open').click(); await stil(40); controle('met de map bij de lijst', d.querySelector('#gedaanScherm [data-id="zo001"] .lijstlabel').textContent === 'Huis · Tuin' && d.querySelector('#gedaanScherm [data-id="wo001"] .lijstlabel').textContent === 'Werk', d.querySelector('#gedaanScherm [data-id="zo001"]').textContent);
    await inA('schuur'); controle('alleen open gevonden: dat staat er, dicht, geen Niets gevonden', A() === 'Open 1-' && !d.querySelector('#gedaanScherm .leegregel'), A()); await inA('zzzz'); controle('niets: Niets gevonden', /Niets gevonden/.test(d.getElementById('gedaanScherm').textContent));
    await inA('heg'); controle('de filterbalk blijft staan bij zoeken, met het hokje', P.getComputedStyle(d.querySelector('#gedaanScherm .wdkop')).display !== 'none' && !!d.querySelector('#gedaanScherm .wdkop .gedaankiesknop') && !d.querySelector('#gedaanScherm .gedaanlijst .gedaankiesknop')); d.querySelector('#gedaanF-volg').click(); await stil(40); controle('en de filters werken op het resultaat', A() === 'Volgen 1+zv001', A()); d.querySelector('#gedaanF-alles').click(); await stil(40); P.eval('gedaanKiesStart()'); await stil(40);
    controle('bij selecteren alleen wat te selecteren is', A() === 'Volgen 1+zv001 | Overig 1+zk001', A()); P.eval('gedaanKiesStop()'); await stil(40);
    /* Bij zoeken is er geen indeling per periode of per lijst: de tweede tik op het doosje doet dan niets. */
    { const doos = () => d.getElementById('gedaanF-alles'), stand = () => doos().dataset.indeling + '|' + P.eval('gedaanPerLijst'); await inA('heg'); const voor = stand(), beeld0 = A(); doos().click(); await stil(40);
      controle('zoeken: een tik op het gekozen doosje wisselt de indeling niet', stand() === voor && A() === beeld0, stand()); await inA(''); doos().click(); await stil(40); controle('zonder zoeken wel', stand() !== voor, stand()); doos().click(); await stil(40); }
    /* Wat je zocht gaat mee van Lijsten naar het Archief en terug. */
    { const lv = d.getElementById('doenTekst'), av = d.getElementById('gedaanZoek'); await inA(''); await opL('=Tuin heg'); d.getElementById('tab-gedaan').click(); await stil(80);
      controle('van Lijsten naar het Archief: de zoekterm gaat mee, met het resultaat', av.value === '=Tuin heg' && lv.value === '' && /^Open \d+- \| Volgen 1\+zv001/.test(A()), av.value + '|' + A());
      await inA('klaar'); d.getElementById('tab-doen').click(); await stil(80); controle('en terug: wat je daar zocht staat op Lijsten', lv.value === 'klaar' && L() === 'Archief 1+zk001' && av.value === '', lv.value + '|' + L());
      d.getElementById('tab-gedaan').click(); await stil(80); await inA(''); d.getElementById('tab-doen').click(); await stil(80); controle('leeggemaakt in het Archief: ook leeg op Lijsten', lv.value === '' && !d.querySelector('#doenLijst .zoekgedaan'), lv.value);
      await opL('heg'); d.getElementById('tab-mappen').click(); await stil(60); d.getElementById('tab-gedaan').click(); await stil(80); controle('via een ander tabblad gaat er niets mee', av.value === '', av.value); await opL(''); d.getElementById('tab-gedaan').click(); await stil(80); }
    await inA(''); controle('zonder zoeken het Archief zoals het was', /Vandaag.* 2\+/.test(A()) && !/Prullenbak|Open/.test(A()), A());
    /* Gevonden in de notitie van iets uit het Archief: het stukje met de treffer, niet de eerste regel van de notitie. */
    stap(huis, [item('zn001', 'Dakgoot', { klaar: NU, notitie: 'eerste regel\n- ladder lenen bij de buren' }), item('zn002', 'Regenpijp', { klaar: NU, notitie: 'eerste regel' })]); await stil(40);
    { const st = (plek, id) => d.querySelector(plek + ' .gedaanrij[data-id="' + id + '"] > .notitie'), vorm = (e) => !!e && e.classList.contains('stukje') && /ladder lenen bij de buren/.test(e.textContent) && !/eerste regel/.test(e.textContent) && e.querySelector('mark').textContent === 'ladder' && e.nextElementSibling.classList.contains('vh');
      await opL('ladder'); controle('Lijsten, een regel uit het Archief: het stukje notitie met de treffer, geel, onder de naam', vorm(st('#doenLijst', 'zn001')), d.querySelector('#doenLijst').textContent);
      await opL('regenp'); controle('gevonden in de naam: de notitie blijft zoals hij was', !!st('#doenLijst', 'zn002') && !st('#doenLijst', 'zn002').classList.contains('stukje'));
      await opL(''); await inA('ladder'); controle('Archief: hetzelfde stukje', vorm(st('#gedaanScherm', 'zn001')), d.querySelector('#gedaanScherm .gedaanlijst').textContent); await inA(''); }
    P.close(); vensters.length = 0;
  }
  if (deel('5zHB alles opnieuw ophalen: de gekozen map komt terug')) {
    const IDB = require('fake-indexeddb').IDBFactory, ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef', od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const lap = new IDB(), tel = new IDB(), g = await start(od, null, lap); await rust(1500); const huis = await maakMap(g, g.document, 'Huis'); await rust(2500); g.close();
    const L = await start(od, 'geen', lap, ADRES); await tot(() => L.eval('proefNet.compleet && proefBron.sync().wacht === 0'), 20000); L.close();
    (await start(od, null, tel)).close(); const T = await start(od, 'geen', tel, ADRES); await tot(() => T.eval('proefNet.compleet')); T.__doen.kiesMap(huis); await stil(300); T.close();
    /* Alleen de aanmelding en de gekozen map blijven op het apparaat; de gegevens moeten opnieuw komen. */
    for (const { name } of await tel.databases()) if (/-sync$/.test(name)) await new Promise((ja) => { const q = tel.deleteDatabase(name); q.onsuccess = q.onerror = q.onblocked = ja; });
    const P = await start(od, 'geen', tel, ADRES); await tot(() => P.eval('proefNet.compleet && modellen.size > 0')); await stil(60);
    controle('alles is er weer, en de map die gekozen was ook', P.eval('gekozen') === huis, P.eval('gekozen + "|" + [...modellen.keys()].join()'));
    P.close(); vensters.length = 0;
  }
  if (deel('5zHC dezelfde naam mag vaker: Enter met de hele naam, inbox en +, en een teken in de regel')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const idb = new (require('fake-indexeddb').IDBFactory)(); (await start(od, null, idb)).close(); const P = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); await tot(() => P.eval('proefNet.compleet')); const d = P.document;
    const huis = 'mh001', stap = (b, hs) => P.__doen.handelen(P.__doen.metDoel(hs, b)), item = (id, naam, x) => ({ actie: 'nieuw', soort: 'item', id, velden: Object.assign({ naam }, x) });
    stap('', [{ actie: 'nieuw', soort: 'map', id: huis, velden: { naam: 'Huis' } }]); stap(huis, [item('ov001', 'Overleg', { op: '2026-01-12T09:00' }), item('lo001', 'Los ding', { op: '2026-01-12T09:00' }), item('lo002', 'Los ding', { op: '2026-01-05T09:00', klaar: '2026-01-06T09:00' })]); P.__doen.kiesMap(huis); await stil(60);
    const vak = d.getElementById('doenTekst'), typ = async (t) => { vak.focus(); vak.value = t; vak.dispatchEvent(new P.Event('input')); await stil(60); }, enter = async (ctrl) => { vak.dispatchEvent(new P.KeyboardEvent('keydown', { key: 'Enter', ctrlKey: !!ctrl, bubbles: true, cancelable: true })); await stil(80); };
    const met = (naam) => [...P.eval('modelVan')(huis).items.values()].filter((r) => r.naam === naam && !r.klaar), dagen = () => [...d.querySelectorAll('#doenLijst .actierij')].map((r) => r.querySelector('.nm').textContent + ':' + (r.querySelector('.tekstknop > .naamdag, .tekstknop > .metlijst > .naamdag') ? 'x' : '')).sort().join('|');
    controle('unieke namen: geen teken in de regel (wat gedaan is telt niet mee)', dagen() === 'Los ding:|Overleg:', dagen());
    await typ('over'); await enter(); controle('Enter met een deel van de naam: het bewerkscherm van wat er staat', P.eval('bewerkStand.id') === 'ov001' && met('Overleg').length === 1); P.eval('actieDicht()'); await stil(60);
    await typ('overleg'); await enter(); controle('Enter met de hele naam: nog een, het vak leeg, zonder bewerkscherm', met('overleg').length + met('Overleg').length === 2 && vak.value === '' && d.getElementById('actieScherm').hidden, JSON.stringify([...P.eval('modelVan')(huis).items.values()].map((r) => r.naam)));
    const meld = () => [...d.querySelectorAll('#meldingen > *')].find((e) => /overleg toegevoegd/.test(e.textContent)); controle('met een melding en Ongedaan maken', !!meld());
    [...meld().querySelectorAll('button')].find((b) => /Ongedaan/.test(b.textContent)).click(); await stil(80); controle('Ongedaan maken: weer één', met('overleg').length === 0 && met('Overleg').length === 1);
    await typ('Overleg'); d.getElementById('doenInbox').click(); await stil(80); controle('de inboxknop maakt altijd een nieuwe', met('Overleg').length === 2, met('Overleg').length);
    await typ('Overleg'); d.getElementById('doenPlus').click(); await stil(80); { const nieuw = met('Overleg').map((r) => r.id).filter((id) => id !== 'ov001'); controle('+ ook, en opent die nieuwe', met('Overleg').length === 3 && nieuw.includes(P.eval('bewerkStand.id')), P.eval('bewerkStand.id')); } P.eval('actieDicht()'); await stil(60);
    P.eval("lijstenStand.filter = 'alles'; tekenLijsten()"); await stil(40);
    controle('gelijke namen: in elke regel het teken; de andere regels niet', dagen() === 'Los ding:|Overleg:x|Overleg:x|Overleg:x', dagen());
    controle('onder de naam, het teken van de twee blaadjes, zonder datum', [...d.querySelectorAll('#doenLijst .naamdag')].every((e) => !e.closest('.nmrij') && !!e.querySelector('.wicoon svg rect') && e.textContent === '') && d.querySelectorAll('#doenLijst .naamdag').length === 3);
    { const een = met('Overleg').find((r) => r.id !== 'ov001'); stap(huis, [{ actie: 'zet', soort: 'item', id: een.id, veld: 'datum', oud: '', nieuw: '2027-01-04' }]); await stil(60); controle('een eigen datum: daar staat het teken niet meer, bij de andere nog wel', d.querySelectorAll('#doenLijst .naamdag').length === 2 && !d.querySelector('#doenLijst .actierij[data-id="' + een.id + '"] .naamdag') && !!d.querySelector('#doenLijst .actierij[data-id="' + een.id + '"] .wanneer'), dagen()); stap(huis, [{ actie: 'zet', soort: 'item', id: een.id, veld: 'datum', oud: '2027-01-04', nieuw: '' }]); await stil(60); }
    for (const r of met('Overleg').filter((r) => r.id !== 'ov001').slice(1)) stap(huis, [{ actie: 'weg', soort: 'item', id: r.id }]); await stil(60); controle('twee over: nog steeds met het teken', dagen().split('|').filter((x) => x === 'Overleg:x').length === 2, dagen());
    stap(huis, [{ actie: 'weg', soort: 'item', id: met('Overleg').find((r) => r.id !== 'ov001').id }]); await stil(60); controle('weer uniek: het teken is weg', dagen() === 'Los ding:|Overleg:', dagen());
    /* Hernoemen naar een naam die er al is. */
    P.__doen.actieOpenen('lo001'); await stil(60); { const n = d.getElementById('actieNaam'); n.value = 'Overleg'; n.dispatchEvent(new P.Event('input')); P.eval('bewaarNu()'); await stil(80); controle('hernoemen naar een naam die er al is mag', met('Overleg').length === 2 && !d.querySelector('#actieScherm .veldfout:not([hidden])'), met('Overleg').length); P.eval('actieDicht()'); await stil(60); }
    /* Verplaatsen naar een map waar de naam al staat: de naam blijft. */
    stap('', [item('zm001', 'Overleg', { op: '2026-01-13T09:00' })]); await stil(60); P.eval("verplaatsen")(Object.assign({}, P.eval('centraalModel').items.get('zm001'), { b: '' }), P.eval('centraalModel').items.get('zm001'), [], [], huis, P.eval('vrijeNaam')('Overleg', P.eval('modelVan')(huis).items, 'zm001', 'Map?')); await stil(80); controle('verplaatsen naar een map waar de naam al staat: zonder herkomst erachter', met('Overleg').length === 3 && !met('Overleg [Map?]').length && !P.eval('centraalModel').items.has('zm001'), JSON.stringify([...P.eval('modelVan')(huis).items.values()].map((r) => r.naam)));
    await typ('! Overleg'); await enter(); controle('ook met een teken ervoor: nog een, belangrijk', met('Overleg').length === 4 && met('Overleg').some((r) => r.prio === 'hoog'), met('Overleg').length);
    P.close(); vensters.length = 0;
  }
  /* 5zHD. Een venster met een knop Opslaan (gedaan item, map, lijst) stuurt alleen wat je daar zelf veranderde: wat intussen van
     een ander apparaat binnenkwam op een veld dat je niet aanraakte, blijft staan. */
  if (deel('5zHD Opslaan in een venster: alleen wat je zelf veranderde, de rest blijft zoals het intussen werd')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const idb = new (require('fake-indexeddb').IDBFactory)(); (await start(od, null, idb)).close(); const P = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); await tot(() => P.eval('proefNet.compleet')); const d = P.document;
    const huis = 'mh001', stap = (b, hs) => P.__doen.handelen(P.__doen.metDoel(hs, b)), zet = (soort, id, veld, oud, nieuw, b) => stap(b, [{ actie: 'zet', soort, id, veld, oud, nieuw }]);
    stap('', [{ actie: 'nieuw', soort: 'map', id: huis, velden: { naam: 'Huis', notitie: 'sleutel bij de buren' } }]);
    stap(huis, [{ actie: 'nieuw', soort: 'lijst', id: 'ls001', velden: { naam: 'Klussen', notitie: 'eerst de schuur' } }, { actie: 'nieuw', soort: 'item', id: 'gd001', velden: { naam: 'Offerte dak', klaar: '2026-12-30T10:00', notitie: 'gebeld op 30-12' } }]); P.__doen.kiesMap(huis); await stil(60);
    const it = () => P.eval('modelVan')(huis).items.get('gd001'), typ = (id, t) => { const v = d.getElementById(id); v.value = t; v.dispatchEvent(new P.Event('input', { bubbles: true })); };
    P.__doen.toonScherm('gedaan'); await stil(60); P.eval("gedaanBewerken('gd001', 'item')"); await stil(60);
    zet('item', 'gd001', 'notitie', 'gebeld op 30-12', 'gebeld op 30-12\nofferte binnen', huis); await stil(60);
    typ('lzNaam', 'Offerte dak (akkoord)'); d.getElementById('lzOpslaan').click(); await stil(80);
    controle('gedaan item: alleen de naam veranderd; de notitie die intussen van elders kwam, blijft', it().naam === 'Offerte dak (akkoord)' && it().notitie === 'gebeld op 30-12\nofferte binnen', JSON.stringify([it().naam, it().notitie]));
    /* Hetzelfde veld aan beide kanten: de eigen tekst wint en die van elders blijft als andere versie. */
    P.eval("gedaanBewerken('gd001', 'item')"); await stil(60); zet('item', 'gd001', 'naam', 'Offerte dak (akkoord)', 'Offerte dak, van elders', huis); await stil(60);
    typ('lzNaam', 'Offerte dak, van hier'); d.getElementById('lzOpslaan').click(); await stil(80);
    { const vs = JSON.stringify((it().versies || []).map((v) => v.tekst)); controle('hetzelfde veld aan beide kanten: de eigen naam staat er, die van elders is een andere versie', it().naam === 'Offerte dak, van hier' && /van elders/.test(vs), it().naam + ' ' + vs); }
    /* Een map: de notitie komt van elders, hier alleen de naam. */
    const map = () => P.eval('centraalModel').mappen.get(huis);
    P.__doen.toonScherm('mappen'); await stil(40); P.eval("mapBewerken('" + huis + "')"); await stil(60); zet('map', huis, 'notitie', 'sleutel bij de buren', 'sleutel onder de mat', ''); await stil(60);
    typ('mapNaam', 'Thuis'); d.getElementById('mapOpslaan').click(); await stil(80);
    controle('map: alleen de naam veranderd; de notitie van elders blijft', map().naam === 'Thuis' && map().notitie === 'sleutel onder de mat', JSON.stringify([map().naam, map().notitie]));
    /* Een lijst. */
    const lijst = () => P.eval('modelVan')(huis).lijsten.get('ls001');
    P.eval("lijstBewerken('ls001', '" + huis + "')"); await stil(60); zet('lijst', 'ls001', 'notitie', 'eerst de schuur', 'eerst het dak', huis); await stil(60);
    typ('lijstNaam', 'Klussen buiten'); d.getElementById('lijstOpslaan').click(); await stil(80);
    controle('lijst: alleen de naam veranderd; de notitie van elders blijft', lijst().naam === 'Klussen buiten' && lijst().notitie === 'eerst het dak', JSON.stringify([lijst().naam, lijst().notitie]));
    P.close(); vensters.length = 0;
  }
  /* 5zHE. Vijf kleine fouten uit de diepe review: het mapscherm onder een venster, afvinken en dan weggooien, de teller van Ooit,
     en de vraag bij een map verwijderen. */
  if (deel('5zHE kleine fouten uit de review: mapscherm onder een venster, afvinken en weggooien, teller Ooit, vraag bij map weg')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const idb = new (require('fake-indexeddb').IDBFactory)(); (await start(od, null, idb)).close(); const P = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); await tot(() => P.eval('proefNet.compleet')); const d = P.document;
    const huis = 'mh001', stap = (b, hs) => P.__doen.handelen(P.__doen.metDoel(hs, b)), item = (id, naam, x) => ({ actie: 'nieuw', soort: 'item', id, velden: Object.assign({ naam }, x) });
    stap('', [{ actie: 'nieuw', soort: 'map', id: huis, velden: { naam: 'Huis' } }]);
    stap(huis, [item('ms001', 'Oude naam'), item('ms002', 'Wordt elders weggegooid'), item('nt001', 'Gewone notitie', { soort: 'notitie' }), item('nt002', 'Notitie in Nieuw', { soort: 'notitie', inbox: '1' }),
      item('cc001', 'Wekelijks', { datum: '2026-12-30', herhaal: 'week' }), item('gd001', 'Al gedaan', { klaar: '2026-12-30T10:00' }), item('gd002', 'Ook gedaan', { klaar: '2026-12-30T11:00' })]); P.__doen.kiesMap(huis); await stil(60);
    /* De teller van Ooit en van Alleen notities: zonder de notitie die in Nieuw staat, zoals de regels eronder. */
    P.__doen.toonScherm('doen'); await stil(40);
    { const klik = async () => { d.querySelector('#doenFilters [data-filter="ooit"]').click(); await stil(450); }, tal = () => +d.querySelector('#doenFilters [data-filter="ooit"]').getAttribute('aria-label').replace(/^.*, /, ''), rijen = () => d.querySelectorAll('#doenLijst .actierij').length;
      await klik(); controle('Ooit: het getal is het aantal regels eronder (de notitie in Nieuw telt niet mee)', tal() === rijen() && rijen() === 3, tal() + ' ' + rijen());
      await klik(); controle('tweede tik, Alleen notities: ook daar', tal() === rijen() && rijen() === 1, tal() + ' ' + rijen()); d.querySelector('#doenFilters [data-filter="alles"]').click(); await stil(450); }
    /* Afvinken en binnen anderhalve tel weggooien: er wordt niets afgevinkt. */
    P.eval("actieAfvinken(zoekItem('cc001'))"); await stil(30); P.eval("itemWegMetOngedaan(zoekItem('cc001'))"); await slaap(1800);
    { const ms = [...P.eval('modelVan')(huis).items.values()], weg = P.eval('proefBron.weggegooid()').find((x) => x.id === 'cc001');
      controle('afvinken en meteen weggooien van een herhalende actie: hij ligt in de prullenbak en er staat geen gedane keer in het Archief', !ms.some((r) => r.naam === 'Wekelijks') && !!weg, JSON.stringify([ms.map((r) => r.naam + ':' + (r.klaar || '')), weg])); }
    /* Het mapscherm met een leesvenster erboven: wat intussen binnenkomt staat er na het sluiten. */
    P.__doen.toonScherm('mappen'); await stil(40); P.eval("mapOpenen('" + huis + "')"); await stil(80); P.eval('mapSchermStand.losOpen = true; tekenMapScherm()'); await stil(40);
    { const namen = () => [...d.querySelectorAll('#mapScherm [data-id] .nm')].map((x) => x.textContent).join();
      P.eval("actieLezen(itemIn('" + huis + "', 'ms001'))"); await stil(40); stap(huis, [{ actie: 'zet', soort: 'item', id: 'ms001', veld: 'naam', oud: 'Oude naam', nieuw: 'Nieuwe naam' }, { actie: 'weg', soort: 'item', id: 'ms002' }]); await stil(60);
      P.eval('sluitKeuze()'); await stil(100); controle('mapscherm onder een venster: na het sluiten de nieuwe naam, en wat weg is staat er niet meer', /Nieuwe naam/.test(namen()) && !/Oude naam|elders weggegooid/.test(namen()), namen()); }
    /* Map verwijderen: de vraag noemt ook wat uit het Archief meegaat. */
    P.eval("mapVerwijderen('" + huis + "')"); await tot(() => !!d.querySelector('.bevestig, #keuze')); await stil(60);
    { const t = (d.querySelector('#keuze') || d.body).textContent; controle('map verwijderen: de vraag telt open items en wat uit het Archief meegaat', /3 open items en 2 uit het Archief gaan naar Map\?/.test(t), t.slice(0, 200)); }
    P.close(); vensters.length = 0;
  }
  /* 5zHF. Het tabblad sluiten vlak na typen of een tik: zolang het wegschrijven naar het toestel loopt, vraagt de browser of je
     de pagina wilt verlaten; staat alles er, dan niet. */
  if (deel('5zHF tabblad sluiten terwijl er nog iets naar het toestel onderweg is: de vraag van de browser')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const idb = new (require('fake-indexeddb').IDBFactory)(); (await start(od, null, idb)).close(); const P = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); await tot(() => P.eval('proefNet.compleet')); const d = P.document;
    const huis = 'mh001', stap = (b, hs) => P.__doen.handelen(P.__doen.metDoel(hs, b));
    stap('', [{ actie: 'nieuw', soort: 'map', id: huis, velden: { naam: 'Huis' } }]); stap(huis, [{ actie: 'nieuw', soort: 'item', id: 'ts001', velden: { naam: 'Notulen', notitie: 'begin' } }]); P.__doen.kiesMap(huis); await stil(60);
    const vraagt = () => { const e = new P.Event('beforeunload', { cancelable: true }); P.dispatchEvent(e); return e.defaultPrevented; }, it = () => P.eval('modelVan')(huis).items.get('ts001');
    await P.eval('proefBron.bewaard()'); await stil(30); controle('alles staat op het toestel: sluiten vraagt niets', !vraagt());
    P.eval("actieOpenen('ts001', '')"); await stil(60); await P.eval('proefBron.bewaard()'); await stil(30);
    { const v = d.getElementById('actieNotitie'); v.focus(); v.value = 'begin\nnet getypt'; v.dispatchEvent(new P.Event('input', { bubbles: true })); }
    controle('net getypt en meteen sluiten: het getypte wordt aangeboden en de browser vraagt of je weg wilt', vraagt() && it().notitie === 'begin\nnet getypt', String(it().notitie));
    await P.eval('proefBron.bewaard()'); await stil(30); controle('even later staat het op het toestel: sluiten vraagt niets meer', !vraagt());
    /* De telling gaat over deze wijziging zelf, niet over wat er daarvoor al bewaard was: een paar tellen van de rekenmachine later loopt het wegschrijven nog. */
    stap(huis, [{ actie: 'zet', soort: 'item', id: 'ts001', veld: 'naam', oud: 'Notulen', nieuw: 'Notulen 2' }]); for (let i = 0; i < 5; i++) await Promise.resolve();
    controle('direct na een wijziging, nog voor het wegschrijven klaar kan zijn: de vraag staat er nog', vraagt()); await P.eval('proefBron.bewaard()'); await stil(30); controle('en is weg als het bewaard is', !vraagt());
    /* De sync sloeg iets van een ander apparaat over omdat deze versie het niet kent: niet stil, maar een melding met Werk de app bij. */
    P.eval("proefNiet([{ soort: '', veld: '1', reden: 'vervallen' }])"); await stil(30);
    { const m = d.getElementById('m-nieuwer'); controle('iets van een ander apparaat is hier niet te lezen: een melding met de knop Werk de app bij, en een regel in het logboek', !!m && /ander apparaat is hier niet te lezen/.test(m.textContent) && [...m.querySelectorAll('button')].some((b) => b.textContent === 'Werk de app bij') && /vervallen/.test(JSON.stringify(await P.__doen.kvGet('logboek'))), m && m.textContent); }
    P.close(); vensters.length = 0;
  }
  /* 5zHG. De sync beschermd tegen schermwijzigingen: starten met een ontbrekend schermdeel, een open invoervenster telt als typen,
     een fout in een scherm houdt nagaan en de dagbackup niet tegen, en wat de sync niet kent wordt onthouden voor de tests. */
  if (deel('5zHG de sync beschermd tegen schermwijzigingen')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const idb = new (require('fake-indexeddb').IDBFactory)(); (await start(od, null, idb)).close(); const P = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); await tot(() => P.eval('proefNet.compleet')); const d = P.document;
    const huis = 'mh001', stap = (b, hs) => P.__doen.handelen(P.__doen.metDoel(hs, b));
    stap('', [{ actie: 'nieuw', soort: 'map', id: huis, velden: { naam: 'Huis' } }]); stap(huis, [{ actie: 'nieuw', soort: 'item', id: 'bs001', velden: { naam: 'Gras' } }]); P.__doen.kiesMap(huis); await stil(60);
    /* Een schermdeel dat er niet meer is: de rest wordt gewoon klaargezet. */
    d.getElementById('meelopen').closest('.rij').remove(); d.getElementById('appToken').remove(); d.getElementById('naarPrullenbak').hidden = true; d.getElementById('actieOpslaan').hidden = false;
    { let fout = ''; try { P.eval('proefSchermKlaar()'); } catch (e) { fout = e.message; } controle('een schermdeel ontbreekt: klaarzetten struikelt niet en doet de rest', !fout && !d.getElementById('naarPrullenbak').hidden && d.getElementById('actieOpslaan').hidden, fout); }
    /* Een open invoervenster telt als typen, ook zonder focus: dan stapt het apparaat niet midden in het werk over. */
    P.__doen.toonScherm('mappen'); await stil(40); controle('niets open: er wordt niet getypt', !P.eval('proefTypt()'));
    P.eval("mapBewerken('" + huis + "')"); await stil(60); if (d.activeElement && d.activeElement.blur) d.activeElement.blur();
    controle('een venster met invoervelden open, zonder focus: telt als typen', P.eval('proefTypt()') === true); P.eval('sluitKeuze()'); await stil(40); controle('venster dicht: weer niet', !P.eval('proefTypt()'));
    /* Een fout in het tekenen: nagaan en de dagbackup gaan toch door. */
    P.eval("window.__t = { n: 0, b: 0 }; window.__oud = [proefNagaan, proefDagBackup, proefModel]; proefNagaan = () => { __t.n++; }; proefDagBackup = () => { __t.b++; }; proefModel = () => { throw new Error('scherm stuk'); }; proefNet.compleet = false;");
    { let gooit = false; try { P.eval('proefSync()'); } catch (e) { gooit = true; } controle('het tekenen struikelt: nagaan en de dagbackup zijn toch aangeroepen', gooit && P.__t.n === 1 && P.__t.b === 1, JSON.stringify(P.__t)); }
    P.eval('[proefNagaan, proefDagBackup, proefModel] = __oud; proefNet.compleet = false; proefSync()'); await stil(40);
    /* Een veld dat de sync niet kent: onthouden, zodat de testreeks het ziet (en hier weer leeg, want dit is expres). */
    stap(huis, [{ actie: 'zet', soort: 'item', id: 'bs001', veld: 'bestaatniet', oud: '', nieuw: 'x' }]); await stil(40);
    controle('een veld dat de sync niet kent: onthouden voor de tests en in het logboek', P.__doen.onbekend.join() === 'item bestaatniet' && /bestaatniet onbekend/.test(JSON.stringify(await P.__doen.kvGet('logboek'))), P.__doen.onbekend.join()); P.__doen.onbekend.length = 0;
    P.close(); vensters.length = 0;
  }
  if (deel('5zH9 de overstap: de app opent met de nieuwe sync, begint nooit met de oude gegevens, en afmelden')) {
    const IDB = require('fake-indexeddb').IDBFactory, APPADRES = 'https://mv-systems-apps.github.io/doen/doen.html', tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; }, $ = (w, id) => w.document.getElementById(id);
    const compleet = (w) => tot(() => w.eval('proefNet.compleet')), namen = (w) => [...w.__doen.model.items.values()].map((x) => x.naam).sort().join(), meld = (w) => $(w, 'meldingen').textContent, naar = (w) => w.eval("window.__naar = ''; proefNaar = (a) => { window.__naar = a; }"), voeg = (w, id, naam) => w.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id, velden: { naam } }]), net = (w, aan) => Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => aan });
    /* Alle sleutels in een opslag. */
    const inhoud = (idb, naam) => new Promise((ja) => { const q = idb.open(naam); q.onsuccess = () => { const d = q.result; if (![...d.objectStoreNames].includes('kv')) { d.close(); ja([]); return; } const k = d.transaction('kv').objectStore('kv').getAllKeys(); k.onsuccess = () => { d.close(); ja(k.result.slice()); }; }; });
    const od = onedrive('actie;Los\n'), { neps, stand } = metProef(od, 'proefnr'), tel = new IDB(), nep = () => neps.get('proefnr1'), knop = (w, t) => [...w.document.querySelectorAll('#meldingen .knop')].find((b) => b.textContent === t);
    { const g = await start(od, null, tel); await rust(2500); controle('met ?oud: de oude app', !g.eval('PROEF') && namen(g) === 'Los'); g.close(); }
    /* De oude gegevens staan op het apparaat, en op OneDrive staat nog niets van de nieuwe sync. */
    od.puur = true; { const P = await start(od, 'geen', tel, APPADRES); await tot(() => $(P, 'syncWoord').textContent === 'Nog geen gegevens'); controle('OneDrive is leeg: de oude gegevens worden niet het begin', P.eval('PROEF') && $(P, 'syncWoord').textContent === 'Nog geen gegevens' && namen(P) === '' && !nep().bestanden.size, $(P, 'syncWoord').textContent + ' ' + namen(P) + ' ' + nep().bestanden.size); P.close(); }
    od.puur = false; { const P = await start(od, 'geen', tel, APPADRES + '?proef'); await compleet(P); voeg(P, 'nw001', 'Nieuw'); await tot(() => P.eval('proefBron.sync().wacht') === 0, 20000); P.close(); } od.puur = true;
    /* Een apparaat waar de app nog nooit was: aanmelden, en alles komt van OneDrive. */
    let vraag = 0; const lap = new IDB(); { const L = await start(od, 'geen', lap, APPADRES); await slaap(200); controle('een nieuw apparaat: alleen de knop om aan te melden', !!$(L, 'btnAanmeldenDoen') && $(L, 'balk-doen').hidden && $(L, 'btnAfmelden').hidden); await L.eval('naarMicrosoft(false)'); const k = await L.__doen.kvGet('pkce'); L.close();
      stand.vang = (u) => (/oauth2\/v2\.0\/token/.test(u) ? { ok: true, status: 200, json: async () => ({ access_token: 'n', refresh_token: 'n', expires_in: 3600 }) } : /approot\?\$select=name$/.test(u) && ++vraag ? { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ name: 'doen 1' }) } : null); const M = await start(od, 'geen', lap, APPADRES + '?code=c&state=' + (k || {}).state); controle('na het aanmelden: alles is er', await compleet(M) && namen(M) === 'Los,Nieuw' && !$(M, 'btnAanmeldenDoen') && !$(M, 'btnAfmelden').hidden, namen(M)); controle('Instellingen noemt de map op OneDrive, zoals Microsoft hem noemde', await tot(() => $(M, 'appMapNaam').textContent === 'Apps/doen 1') && !$(M, 'rijAppMap').hidden && M.getComputedStyle($(M, 'rijAppMap')).display !== 'none', $(M, 'appMapNaam').textContent); await M.eval('proefStatus()'); await slaap(60); controle('dat wordt één keer gevraagd', vraag === 1, String(vraag)); stand.vang = null; M.close(); }
    /* Afmelden: wat wacht gaat eerst nog weg. Het andere apparaat krijgt ruim de tijd: op een drukke machine duurt zijn ronde langer. */
    { const L = await start(od, 'geen', lap, APPADRES), T = await start(od, 'geen', lap, APPADRES); await compleet(L); await compleet(T); [L, T].forEach(naar); voeg(L, 'nw002', 'Net voor het afmelden'); $(L, 'btnAfmelden').click(); controle('afmelden: eerst versturen, dan zonder vraag weg, ook in het andere venster', await tot(() => L.__naar === '/doen/doen.html' && T.__naar === '/doen/doen.html', 12000) && !meld(L) && namen(L) === '' && namen(T) === '', JSON.stringify([L.__naar, T.__naar, meld(L)])); const over = await inhoud(lap, 'doen'), hier = await inhoud(lap, 'doen-proefapp'); controle('van het apparaat is alles weg, op de opdracht om de gegevens weg te halen na', !over.length && hier.join() === 'proefMap', over.join() + '|' + hier.join()); L.close(); T.close();
      const N = await start(od, 'geen', lap, APPADRES); await slaap(300); controle('daarna opent hij leeg, met de knop om aan te melden', !!$(N, 'btnAanmeldenDoen') && namen(N) === '' && !N.eval('proefBron.records().length')); N.close(); const P = await start(od, 'geen', tel, APPADRES); await compleet(P); controle('en het andere apparaat heeft wat net nog verstuurd is', await tot(() => /Net voor het afmelden/.test(namen(P)), 25000), namen(P)); P.close(); }
    { const P = await start(od, 'geen', tel, APPADRES); await compleet(P); naar(P); await tot(() => P.eval('!proefBron.sync().bezig')); net(P, false); voeg(P, 'nw003', 'Blijft hier'); await stil(30); $(P, 'btnAfmelden').click(); await tot(() => meld(P)); controle('zonder verbinding: hoeveel er nog niet verstuurd is, met de keuze', /^1 wijziging is nog niet verstuurd en gaat verloren als je nu afmeldt\./.test(meld(P)) && !P.__naar, meld(P)); knop(P, 'Wachten').click(); await stil(30); controle('wachten: alles blijft', !meld(P) && !P.__naar && /Blijft hier/.test(namen(P)) && !$(P, 'btnAfmelden').disabled);
      $(P, 'btnAfmelden').click(); await tot(() => meld(P)); knop(P, 'Toch afmelden').click(); controle('toch afmelden: dan is het weg, ook de aanmelding uit het geheugen', await tot(() => P.__naar === '/doen/doen.html') && !P.eval("KV_GEHEUGEN.has('auth')") && namen(P) === '' && !(await inhoud(tel, 'doen')).length, P.__naar); P.close(); }
    vensters.length = 0;
  }
  if (deel('5zH8 de proef: wat niet meteen bewaard kan worden')) {
    const IDB = require('fake-indexeddb').IDBFactory, ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef', tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const begin = async (od, i) => { const g = await start(od, null, i); await rust(2500); g.close(); }, compleet = (w) => tot(() => w.eval('proefNet.compleet')), open = async (od, i, wacht = true) => { const w = await start(od, 'geen', i, ADRES); w.eval('window.__her = 0; proefHerladen = () => { window.__her++; }'); if (wacht) await compleet(w); return w; };
    const voeg = async (w, t) => { const v = w.document.getElementById('doenTekst'); v.focus(); v.value = t; v.dispatchEvent(new w.Event('input')); w.eval('actieToevoegen()'); await stil(60); }, namen = (w) => w.eval("[centraalModel, ...modellen.values()].flatMap((m) => [...m.items.values()].map((x) => x.naam)).join()"), meld = (w) => w.document.getElementById('meldingen').textContent;
    const od = onedrive('actie;Los\n'); metProef(od, 'proefnr'); const idb = new IDB(); await begin(od, idb);
    /* Dit venster is al los, omdat het andere een backup terugzet; en wat er tijdens het openen gebeurt. */
    { const P = await open(od, idb); P.eval('proefLos()'); await voeg(P, 'Tijdens herladen'); await slaap(200); P.close(); const Q = await open(od, idb); await tot(() => /Tijdens herladen/.test(namen(Q))); controle('toevoegen terwijl het venster gaat herladen: na het herladen is het er', /Tijdens herladen/.test(namen(Q)), namen(Q)); await Q.eval('proefBron.bewaard()'); await slaap(200); controle('één keer, en van de tweede plek af', namen(Q).split('Tijdens herladen').length === 2 && !(await Q.__doen.kvLees('proefWacht'))); Q.close(); }
    { const P = await open(od, idb); P.eval("window.__bron = proefBron; proefBron = null; proefVroeg = []"); await voeg(P, 'Tijdens openen'); const voor = /Tijdens openen/.test(namen(P)); P.eval('proefBron = window.__bron; proefVroegDoen()'); await stil(60); controle('toevoegen tijdens het openen: daarna alsnog', !voor && /Tijdens openen/.test(namen(P)), namen(P)); P.close(); }
    /* Mee met een teruggezette backup, terwijl de kopie niet te maken is. */
    { const P = await open(od, idb); await slaap(300); P.eval('bronBackup = async () => { throw new Error("kan niet"); }'); Object.defineProperty(P.navigator, 'onLine', { configurable: true, get: () => false }); await voeg(P, 'Nog niet verstuurd'); await P.eval('proefBron.bewaard()'); P.eval('window.__pt = schrijfBestand; schrijfBestand = () => { throw new Error("ook niet"); }'); let gooit = ''; await P.eval('proefLeeg(1, [])').catch((e) => { gooit = e.message; }); controle('geen enkele kopie te maken: dan niet mee', gooit === 'ook niet' && !P.__her && P.eval('!!proefBron'), gooit); P.eval('schrijfBestand = window.__pt'); await voeg(P, 'x'); await P.__doen.kvSet('proefWacht', [{ id: 'zz1', hs: [] }]); await P.eval('proefLeeg(1, [])'); const kv = JSON.stringify(await P.__doen.kvLees('proefVoor')); controle('geen backup te maken: de leesbare tekst blijft, met wat nog niet verstuurd was', P.__her === 1 && /Nog niet verstuurd/.test(kv), kv.slice(0, 300)); controle('en wat op de tweede plek staat blijft staan', ((await P.__doen.kvLees('proefWacht')) || []).length === 1); P.close(); }
    /* Op twee apparaten tegelijk een backup terugzetten. */
    { const od2 = onedrive('actie;Los\n'), { neps } = metProef(od2, 'proefnr'), a = new IDB(), b = new IDB(); await begin(od2, a); await begin(od2, b); const A = await open(od2, a), B = await open(od2, b); await slaap(1200);
      const uit = await Promise.all([A, B].map((w) => w.eval('proefTerugzetten(proefBron.records())'))); await slaap(300); const er = [...neps].filter(([, q]) => q.bestanden.size).map(([naam]) => naam); controle('tegelijk terugzetten: één wint, en zijn map blijft staan', uit.slice().sort().join() === ',stond' && er.some((x) => /proefnr2/.test(x)), JSON.stringify([uit, er]));
      const V = uit[0] === 'stond' ? A : B; controle('de ander gaat daarna mee', await tot(async () => { await V.eval('proefNagaan(0)'); return V.__her === 1; }) && (await V.__doen.kvLees('proefMap')).nr === 2, JSON.stringify(await V.__doen.kvLees('proefMap'))); A.close(); B.close(); }
    /* Te lang om te bewaren. */
    { const od3 = onedrive('actie;Los\n'), c = new IDB(); metProef(od3, 'proefnr'); await begin(od3, c); const P = await open(od3, c), d = P.document, id = P.eval('[...centraalModel.items.keys()][0]'), it = () => P.eval('centraalModel').items.get(id), fout = (vak) => { const e = d.getElementById(vak).closest('.veld').querySelector('.veldfout'); return e ? e.textContent : ''; }, was = it().naam;
      const typ = async (vak, w) => { const v = d.getElementById(vak); v.focus(); v.value = w; v.dispatchEvent(new P.Event('input', { bubbles: true })); await slaap(950); }, LANG = 'lange regel tekst '.repeat(6000).trim();
      P.eval("actieOpenen('" + id + "', '')"); await stil(40); await typ('actieNotitie', LANG); controle('een te lange notitie: de fout eronder', fout('actieNotitie') === 'Te lang om te bewaren.' && !it().notitie, fout('actieNotitie')); await typ('actieNotitie', 'kort'); controle('weer kort: de fout weg en bewaard', !fout('actieNotitie') && it().notitie === 'kort');
      await typ('actieNaam', 'n'.repeat(1100)); await typ('actieLink', 'https://voorbeeld.nl/' + 'a'.repeat(2100)); controle('ook een naam en een link', fout('actieNaam') === 'Te lang om te bewaren.' && fout('actieLink') === 'Te lang om te bewaren.' && it().naam === was, fout('actieNaam') + '|' + fout('actieLink')); await typ('actieNaam', was); await typ('actieLink', ''); controle('nog geen melding zolang het item openstaat', !/te lang/.test(meld(P)), meld(P));
      await typ('actieNotitie', LANG); P.eval('naarKlembord = (t) => { window.__kopie = t; }; actieDicht()'); await stil(60); controle('gesloten met een te lange notitie: dat wordt gezegd, en de vorige blijft', /te lang en is niet bewaard/.test(meld(P)) && it().notitie === 'kort', meld(P)); [...d.querySelectorAll('#meldingen button')].find((b) => b.textContent === 'Kopiëren').click(); controle('met de hele tekst om te kopiëren', P.__kopie === LANG, String(P.__kopie).length);
      P.eval('meldingWeg(M.nietVerwerkt)'); await voeg(P, 'm'.repeat(1100)); controle('ook bij toevoegen, en er komt geen item zonder naam', /te lang en is niet bewaard/.test(meld(P)) && !P.eval('[...centraalModel.items.values()]').some((x) => !x.naam), meld(P));
      /* Een link zonder https of een naam met #, en sluiten voor de fout onder het veld er staat: gezegd, met de tekst om te kopiëren. */
      { const snel = (vak, w) => { const v = d.getElementById(vak); v.focus(); v.value = w; v.dispatchEvent(new P.Event('input', { bubbles: true })); }, kopieer = () => { P.__kopie = ''; [...d.querySelectorAll('#meldingen button')].find((b) => b.textContent === 'Kopiëren').click(); return P.__kopie; };
        P.eval('meldingWeg(M.nietVerwerkt)'); P.eval("actieOpenen('" + id + "', '')"); await stil(40); snel('actieLink', 'http://intranet.voorbeeld/pagina'); P.eval('actieDicht()'); await stil(60);
        controle('een link zonder https en meteen sluiten: gezegd dat hij niet bewaard is, met de tekst om te kopiëren; de link van eerst blijft', /naam of link kan zo niet/.test(meld(P)) && kopieer() === 'http://intranet.voorbeeld/pagina' && !it().link, meld(P) + '|' + P.__kopie);
        P.eval('meldingWeg(M.nietVerwerkt)'); P.eval("actieOpenen('" + id + "', '')"); await stil(40); snel('actieNaam', '#fout begin'); P.eval('actieDicht()'); await stil(60);
        controle('een naam met # en meteen sluiten: ook gezegd; de naam van eerst blijft', /naam of link kan zo niet/.test(meld(P)) && kopieer() === '#fout begin' && it().naam === was, meld(P));
        P.eval('meldingWeg(M.nietVerwerkt)'); P.eval("actieOpenen('" + id + "', '')"); await stil(40); snel('actieNaam', ''); P.eval('actieDicht()'); await stil(60);
        controle('een lege naam en sluiten: geen melding, de naam van eerst blijft', !/niet bewaard/.test(meld(P)) && it().naam === was, meld(P)); }
      P.close(); }
    vensters.length = 0;
  }
  if (deel('5zH7 de proef: de kop van het bewerkscherm, de datum en een notitie')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    const idb = new (require('fake-indexeddb').IDBFactory)(), g = await start(od, null, idb); await rust(1500); const huis = await maakMap(g, g.document, 'Huis'), nieuw = (id, naam, x) => ({ actie: 'nieuw', soort: 'item', b: huis, id, velden: Object.assign({ naam }, x) }), NU = g.eval('datumTekst(new Date())');
    g.__doen.handelen([nieuw('ac001', 'Actie', { datum: '2027-01-15' }), nieuw('ac002', 'Uitgesteld', { uitgesteld: '1' }), nieuw('no001', 'Notitie', { soort: 'notitie', notitie: 'tekst' }), nieuw('no002', 'Oude notitie', { soort: 'notitie', uitgesteld: '1' }), nieuw('ga001', 'Gedaan', { klaar: NU + 'T00:05' }), nieuw('gn001', 'Oud blaadje', { soort: 'notitie', notitie: '[ ] een\n[ ] twee', klaar: NU + 'T00:04' }), nieuw('gn002', 'Gevolgd blaadje', { soort: 'notitie', klaar: NU + 'T00:03', volg: '1' })]); g.__doen.kiesMap(huis); await rust(2500); g.close();
    const P = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); await tot(() => P.eval('proefNet.compleet')); const d = P.document, $ = (id) => d.getElementById(id), it = (id) => P.eval('modelVan')(huis).items.get(id) || {}; P.__doen.kiesMap(huis); await stil(40);
    const open = async (id) => { P.__doen.toonScherm('doen'); P.__doen.actieOpenen(id); await stil(60); }, klik = async (id) => { $(id).click(); await stil(60); }, keuzes = () => [...d.querySelectorAll('.rijmenu button')].map((b) => b.children[1].textContent + (b.getAttribute('aria-checked') === 'true' ? '*' : '')).join(), kies = async (naam) => { [...d.querySelectorAll('.rijmenu button')].find((b) => b.children[1].textContent === naam).click(); await stil(60); };
    const kop = () => [...d.querySelectorAll('#actieScherm .wdkop > button')].filter((b) => !b.hidden).map((b) => b.getAttribute('aria-label')).join(), regel = () => $('wanneerBlader').textContent;
    await open('ac001'); controle('de kop van een actie, zonder onderbalk', kop() === 'Terug,Ongedaan maken,Afronden en volgen,Afronden,Meer' && $('balk-actie').hidden && $('actieTerug').disabled, kop());
    await klik('actieMeer'); controle('het menu, elke keuze met een icoon', keuzes() === 'Vastzetten,Belangrijk,Onbelangrijk,Naar inbox,Maak notitie,Weggooien' && [...d.querySelectorAll('.rijmenu button')].every((b) => b.querySelector('.ric svg')), keuzes());
    await kies('Belangrijk'); controle('belangrijk: meteen, het scherm blijft staan', it('ac001').prio === 'hoog' && P.eval('bewerkStand.id') === 'ac001' && !$('actieTerug').disabled); const teken = () => [...d.querySelectorAll('#actieScherm .naamprio')].map((e) => e.getAttribute('aria-label')).join(); controle('en het teken staat in het naamveld', teken() === 'belangrijk' && !!d.querySelector('.naamprio ~ #actieNaam'), teken()); await klik('actieMeer'); await kies('Vastzetten'); controle('vastzetten ook, uit het menu, met de punaise in het naamveld', it('ac001').vast === '1' && teken() === 'vastgezet, belangrijk' && !$('actiePin') && d.querySelectorAll('#actieScherm .naamprio.twee svg').length === 2, teken());
    await klik('actieTerug'); controle('ongedaan maken neemt de pin en de prioriteit mee', !teken() && !it('ac001').prio && !it('ac001').vast, JSON.stringify(it('ac001'))); await klik('actieTerug'); controle('opnieuw: weer aan', teken() === 'vastgezet, belangrijk' && it('ac001').prio === 'hoog' && it('ac001').vast === '1', teken());
    await klik('actieMeer'); controle('een vinkje bij wat aan staat', /^Vastzetten\*,Belangrijk\*,Onbelangrijk,/.test(keuzes()), keuzes()); { const m = P.document.querySelector('.rijmenu'), v = m && [...m.children].find((e) => /Vastzetten/.test(e.textContent)); controle('een lijntje onder Vastzetten', !!v && !!v.nextElementSibling && v.nextElementSibling.classList.contains('menulijn')); } await kies('Belangrijk'); await klik('actieMeer'); await kies('Vastzetten'); controle('nog eens tikken is uit, en dan valt er niets terug te draaien', !teken() && !it('ac001').prio && !it('ac001').vast && $('actieTerug').disabled); await klik('actieMeer'); await kies('Onbelangrijk'); await open('ac002'); controle('een ander item: geen teken', !teken()); await open('ac001'); controle('bij het openen staat het er al', teken() === 'onbelangrijk', teken()); await klik('actieMeer'); await kies('Onbelangrijk');
    /* De datum: de knoppenbalk van de periode met herhalen, meteen bewaard. */
    const per = async (naam) => { [...$('wanneerSoort').querySelectorAll('button')].find((b) => b.textContent.includes(naam)).click(); await stil(60); };
    controle('de knoppenbalk van de periode, met herhalen erin', !$('wanneerVeld').hidden && $('wanneerSoort').textContent.includes('Wk') && $('herhaalAan') === $('wanneerSoort').lastElementChild, $('wanneerSoort').textContent);
    await per('Wk'); controle('een week: meteen bewaard', it('ac001').datum === '2027-W02', it('ac001').datum); await klik('herhaalAan'); controle('herhalen: de regel eronder zegt hoe', it('ac001').herhaal === 'week' && !$('herhaalVeld').hidden && /^Elke week/.test($('herhaalUitleg').textContent), $('herhaalUitleg').textContent);
    await klik('herhaalAan'); await per('Wk'); controle('nog eens de periode: geen datum', !it('ac001').datum && $('datumVeld').hidden && $('herhaalAan').disabled);
    /* Een hokje aantikken in de leesstand wordt ook vanzelf bewaard. */
    { const v = $('actieNotitie'); v.focus(); v.value = '[ ] een'; v.dispatchEvent(new P.Event('input', { bubbles: true })); await slaap(950); v.blur(); await stil(400); const was = it('ac001').notitie, h = d.querySelector('#actieScherm .notlees .hokje'); if (h) h.click(); await slaap(950); controle('een hokje aangetikt: vanzelf bewaard', was === '[ ] een' && it('ac001').notitie === '[x] een' && !!P.eval('bewerkStand.id'), was + '|' + it('ac001').notitie + '|' + !!h); }
    /* Een notitie. */
    await klik('actieMeer'); await kies('Maak notitie'); controle('een notitie: naar het Archief in plaats van volgen en gedaan, geen datum en uitstellen', kop() === 'Terug,Ongedaan maken,Naar Archief,Meer' && $('datumVeld').hidden && $('wanneerVeld').hidden && $('uitgesteldVeld').hidden && it('ac001').soort === 'notitie', kop());
    { const v = $('actieNotitie'); v.focus(); v.dispatchEvent(new P.Event('focus')); await stil(60); const typt = kop(); v.blur(); await stil(400); controle('typen en weer stoppen haalt volgen niet terug; ongedaan maken blijft', /Ongedaan maken/.test(typt) && !/volgen/.test(typt + kop()) && /Naar Archief/.test(kop()), typt + ' | ' + kop()); }
    await klik('actieMeer'); controle('en terug kan ook', /Maak actie/.test(keuzes()), keuzes()); await kies('Maak actie'); await klik('actieDicht');
    await open('ac002'); await klik('actieMeer'); await kies('Maak notitie'); controle('een uitgestelde actie wordt een notitie: niet meer uitgesteld', it('ac002').soort === 'notitie' && !it('ac002').uitgesteld, JSON.stringify(it('ac002'))); await klik('actieTerug'); controle('ongedaan maken: weer uitgesteld', it('ac002').uitgesteld === '1' && it('ac002').soort !== 'notitie'); await klik('actieDicht');
    await open('no002'); controle('een notitie die nog op uitgesteld staat: dat kan eraf', !$('uitgesteldVeld').hidden); await klik('uitgesteldKnop'); controle('en dan is het veld weg', !it('no002').uitgesteld && $('uitgesteldVeld').hidden); await klik('actieDicht');
    /* De lijst: vegen, het menu en de knoppen bij de muis. */
    { const act = (id) => P.eval('veegActies')(d.querySelector('#doenLijst .actierij[data-id="' + id + '"]')), n = act('no001'), a = act('ac001'); controle('in de lijst: een notitie gaat naar het Archief, zonder volgen en uitstellen', n.af.naam === 'Naar Archief' && n.af.icoon === 'arch' && !n.vinkVolg && !n.uitgesteld && !!n.wegOnder && a.af.icoon === 'r' && !!a.vinkVolg && !!a.uitgesteld, JSON.stringify([n, a])); }
    await open('no001'); await klik('actieAfronden'); for (const v of [...P.eval('lijstenStand.vertrekt').values()]) v.verstuur(); await stil(40); controle('naar het Archief', !!it('no001').klaar && !it('no001').volg && !P.eval('bewerkStand.id'));
    P.eval("toonScherm('gedaan')"); await stil(60); { const act = (id) => P.eval('veegActies')(d.querySelector('#gedaanScherm .gedaanrij[data-id="' + id + '"]')); controle('in het Archief: een notitie volg je niet, een vlag die er nog op staat kan eraf', !!act('ga001').volg && !act('gn001').volg && act('gn002').volg.naam === 'Niet meer volgen'); }
    d.querySelector('#gedaanScherm .gedaanrij[data-id="gn001"]').click(); await stil(40); controle('ook niet in het leesvenster', d.querySelector('#keuze .lsvolg').hidden);
    { const h = () => [...d.querySelectorAll('#keuze .hokje')], was = it('gn001').klaar; h()[1].click(); await stil(40); controle('een hokje in het leesvenster van het Archief: meteen bewaard, en het blijft gedaan', it('gn001').notitie === '[ ] een\n[x] twee' && it('gn001').klaar === was && h()[1].getAttribute('aria-checked') === 'true' && !!$('keuze'), JSON.stringify(it('gn001'))); h()[1].click(); await stil(40); controle('en weer uit', it('gn001').notitie === '[ ] een\n[ ] twee'); } P.eval('sluitKeuze()'); await stil(40);
    controle('geen onverwachte fouten', !/Sync:|Onverwachte fout/.test(JSON.stringify(await P.__doen.kvGet('logboek'))), JSON.stringify(await P.__doen.kvGet('logboek')).slice(0, 400)); P.close(); vensters.length = 0;
  }
  if (deel('5zH6 de proef: de andere versie van een tekst')) {
    const od = onedrive(null); metProef(od, 'proefnr'); const tot = async (f, ms = 15000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; }, IDB = require('fake-indexeddb').IDBFactory, tel = new IDB(), lap = new IDB(), $ = (w, id) => w.document.getElementById(id);
    let huis = ''; { const g = await start(od, null, tel); await rust(1500); huis = await maakMap(g, g.document, 'Huis'); g.__doen.handelen(g.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ov001', velden: { naam: 'Overleg', notitie: 'Aanwezig: Anna' } }, { actie: 'nieuw', soort: 'item', id: 'an001', velden: { naam: 'Ander' } }], huis)); g.__doen.kiesMap(huis); await rust(3000); g.close(); }
    { const g = await start(od, null, lap); await rust(1500); g.__doen.kiesMap(huis); await rust(2500); g.close(); }
    const T = new Map(); const echt = od.fetch; let wie = null;
    const open = async (idb) => { const w = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); const f = w.fetch; T.set(w, true); w.fetch = (...x) => (T.get(w) ? f(...x) : Promise.reject(new TypeError('geen net'))); await tot(() => w.eval('proefNet.compleet')); w.__doen.kiesMap(huis); return w; };
    const net = (w, aan) => { T.set(w, aan); Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => aan }); w.dispatchEvent(new w.Event(aan ? 'online' : 'offline')); }, rec = (w, id = 'ov001') => w.__doen.modelVan(huis).items.get(id), klaar = (w) => tot(() => { w.eval('proefBron.nu()'); return w.eval('proefBron.sync().wacht === 0 && !proefBron.sync().bezig'); });
    const typ = async (w, veld, tekst) => { w.eval("actieOpenen('ov001')"); await stil(40); const v = $(w, veld); v.focus(); v.value = tekst; v.dispatchEvent(new w.Event('input', { bubbles: true })); w.eval('actieDicht()'); await stil(60); }, gelijk = (P, L, f) => tot(async () => { await klaar(P); await klaar(L); return f(P) && f(L); });
    const balk = (w, id = 'actieNotitie') => { const b = $(w, id).closest('.veld').querySelector('.versiebalk'); return b ? b.textContent : ''; }, kies = async (w, naam, id = 'actieNotitie') => { $(w, id).closest('.veld').querySelector('.versiebalk').click(); await stil(40); const k = [...w.document.querySelectorAll('#keuze .knop')].find((x) => x.textContent === naam); k.click(); await stil(60); }, teken = (w) => [...w.document.querySelectorAll('#doenLijst .versieteken')].map((x) => x.closest('.actierij').dataset.id).join(), sluit = async (w) => { w.eval('actieDicht()'); await stil(60); };
    /* Elk apparaat typt zonder van de ander te weten; de telefoon het laatst. */
    const botsing = async (P, L, veld, a, b) => { net(P, false); net(L, false); await typ(L, veld, a); await slaap(30); await typ(P, veld, b); net(L, true); await klaar(L); net(P, true); await gelijk(P, L, (w) => (rec(w).versies || []).length > 0); };
    const P = await open(tel), L = await open(lap); controle('vooraf: geen teken en geen balk', !teken(P) && !rec(P).versies);
    await botsing(P, L, 'actieNotitie', 'Aanwezig: Anna, Chris\nbudget bespreken', 'Aanwezig: Anna, Bram\nofferte nakijken');
    controle('de laatst getypte tekst geldt, op allebei, met de andere als andere versie', [P, L].every((w) => rec(w).notitie === 'Aanwezig: Anna, Bram\nofferte nakijken' && rec(w).versies.length === 1 && rec(w).versies[0].tekst === 'Aanwezig: Anna, Chris\nbudget bespreken'), JSON.stringify([rec(P), rec(L)]));
    controle('in de lijst een teken, alleen bij dat item', [P, L].every((w) => teken(w) === 'ov001'), teken(P) + '/' + teken(L));
    P.eval("actieOpenen('ov001')"); await stil(40); controle('in het item een balk onder de notitie, met wanneer', /^Andere versie · \d\d:\d\d$/.test(balk(P)) && !balk(P, 'actieNaam'), balk(P));
    $(P, 'actieNotitie').closest('.veld').querySelector('.versiebalk').click(); await stil(40); { const k = $(P, 'keuze'); controle('het venster: de andere tekst, geel wat er anders is, en drie keuzes', k.querySelector('.versietekst').textContent === 'Aanwezig: Anna, Chris\nbudget bespreken' && [...k.querySelectorAll('mark')].map((x) => x.textContent).join('|') === 'Chris|budget bespreken' && [...k.querySelectorAll('.knop')].map((x) => x.textContent).join() === 'Onder mijn tekst zetten,Deze gebruiken,Weggooien', k.innerHTML.slice(-700)); } P.eval('sluitKeuze()'); await stil(40);
    await sluit(P); controle('niets gekozen: hij blijft', rec(P).versies.length === 1);
    /* Kiezen, ongedaan maken, opnieuw. */
    P.eval("actieOpenen('ov001')"); await stil(40); await kies(P, 'Deze gebruiken'); controle('Deze gebruiken: in het veld en bewaard, de balk is weg', rec(P).notitie === 'Aanwezig: Anna, Chris\nbudget bespreken' && $(P, 'actieNotitie').value === rec(P).notitie && !balk(P), rec(P).notitie);
    $(P, 'actieTerug').click(); await stil(40); controle('Ongedaan maken: de eigen tekst terug, en de andere versie is er weer', rec(P).notitie === 'Aanwezig: Anna, Bram\nofferte nakijken' && !!balk(P), rec(P).notitie + balk(P));
    await kies(P, 'Weggooien'); controle('Weggooien: de balk is weg, de tekst blijft, en ook dat kan terug', !balk(P) && rec(P).notitie === 'Aanwezig: Anna, Bram\nofferte nakijken' && !$(P, 'actieTerug').disabled); $(P, 'actieTerug').click(); await stil(40); controle('teruggehaald', !!balk(P)); $(P, 'actieTerug').click(); await stil(40); controle('Opnieuw: weer weg', !balk(P)); $(P, 'actieTerug').click(); await stil(40);
    await kies(P, 'Onder mijn tekst zetten'); await sluit(P); const SAMEN = 'Aanwezig: Anna, Bram\nofferte nakijken\n\nAanwezig: Anna, Chris\nbudget bespreken';
    controle('Onder mijn tekst zetten: allebei onder elkaar, en na het sluiten is het overal opgelost', await gelijk(P, L, (w) => rec(w).notitie === SAMEN && !rec(w).versies && !teken(w)), JSON.stringify([rec(P), rec(L)]));
    /* De naam: alleen gebruiken of weggooien; en kiezen op het andere apparaat. */
    await botsing(P, L, 'actieNaam', 'Overleg team', 'Overleg planning'); L.eval("actieOpenen('ov001')"); await stil(40); $(L, 'actieNaam').closest('.veld').querySelector('.versiebalk').click(); await stil(40); controle('bij de naam twee keuzes', [...L.document.querySelectorAll('#keuze .knop')].map((x) => x.textContent).join() === 'Deze gebruiken,Weggooien'); L.eval('sluitKeuze()'); await stil(40);
    await kies(L, 'Weggooien', 'actieNaam'); await sluit(L); controle('weggegooid op het ene apparaat: ook op het andere weg', await gelijk(P, L, (w) => rec(w).naam === 'Overleg planning' && !rec(w).versies), JSON.stringify([rec(P).versies, rec(L).versies]));
    /* Komt de andere versie binnen terwijl het item openstaat, dan verschijnt de balk vanzelf. */
    net(P, false); net(L, false); await typ(L, 'actieLink', 'https://een.nl/'); await slaap(30); await typ(P, 'actieLink', 'https://twee.nl/'); P.eval("actieOpenen('ov001')"); await stil(40); net(L, true); await klaar(L); net(P, true); controle('binnengekomen terwijl het item openstaat: de balk komt vanzelf', await tot(() => { P.eval('proefBron.nu()'); return !!balk(P, 'actieLink'); }), JSON.stringify(rec(P)));
    await kies(P, 'Deze gebruiken', 'actieLink'); await sluit(P); controle('ook een link', await gelijk(P, L, (w) => rec(w).link === 'https://een.nl/' && !rec(w).versies), JSON.stringify([rec(P), rec(L)]));
    /* Wat er anders is, per woord; en een heel lange tekst. */
    const v = (a, b) => P.eval('(a, b) => versieVerschil(a, b)')(a, b).map(([t, x]) => (x ? '[' + t + ']' : t)).join(''); controle('verschil', [v('a b c', 'a x c'), v('', 'nieuw'), v('zelfde', 'zelfde'), v('een drie', 'een twee drie vier'), v('b a', 'a b')].join('|') === 'a [x] c|[nieuw]|zelfde|een [twee ]drie[ vier]|a[ b]', [v('a b c', 'a x c'), v('', 'nieuw'), v('zelfde', 'zelfde'), v('een drie', 'een twee drie vier'), v('b a', 'a b')].join('|'));
    { const lang = (x) => Array.from({ length: 4000 }, (y, i) => x + i).join(' '), t0 = performance.now(), u = P.eval('(a, b) => versieVerschil(a, b)')('begin ' + lang('a'), 'begin ' + lang('b')); controle('heel lang: alles behalve het gelijke begin, zonder te hangen', u.length === 2 && u[0][0] === 'begin ' && u[1][1] === true && performance.now() - t0 < 1000, u.length); }
    controle('geen onverwachte fouten', !/Sync:|Onverwachte fout/.test(JSON.stringify(await P.__doen.kvGet('logboek')) + JSON.stringify(await L.__doen.kvGet('logboek'))), JSON.stringify(await P.__doen.kvGet('logboek')) + JSON.stringify(await L.__doen.kvGet('logboek'))); P.close(); L.close(); vensters.length = 0;
  }
  if (deel('5zH5 de proef: toevoegen terwijl de opslag niet te lezen is')) {
    const od = onedrive('actie;Los\n'); metProef(od, 'proefnr'); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; }, idb = new (require('fake-indexeddb').IDBFactory)(), $ = (w, id) => w.document.getElementById(id);
    const g = await start(od, null, idb); await rust(2500); g.close(); let weg = false; const echt = od.fetch; od.fetch = async (u, i) => { if (weg) throw new TypeError('geen net'); return echt(u, i); };
    const open = async () => { const w = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => !weg }); w.dispatchEvent(new w.Event(weg ? 'offline' : 'online')); await tot(() => w.eval(weg ? '!!proefBron' : 'proefNet.compleet')); await slaap(100); return w; };
    const stuk = () => new Promise((ja) => { const q = idb.open('doen-proefapp-sync'); q.onsuccess = () => { const t = q.result.transaction(['staat'], 'readwrite'); t.objectStore('staat').put('kapot', 'profiel'); t.oncomplete = () => { q.result.close(); ja(); }; }; });
    const erbij = async (w, naam) => { const v = $(w, 'doenTekst'); v.focus(); v.value = naam; v.dispatchEvent(new w.Event('input')); v.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await slaap(60); }, namen = (w) => [...w.__doen.model.items.values()].map((x) => x.naam).sort().join(), wacht = (w) => w.eval("kvLees('proefWacht')").then((r) => (r || []).length), boven = (w) => (w.document.querySelector('#doenLijst .proefophalen') || {}).textContent;
    let P = await open(); await tot(() => P.eval('!proefBron.sync().bezig')); P.close(); await stuk(); weg = true; P = await open();
    controle('niet te lezen en geen verbinding: dat staat er, zonder te zeggen dat er niets is', boven(P) === 'Geen verbinding' && !/Geen acties/.test($(P, 'doenLijst').textContent), $(P, 'doenLijst').textContent);
    await erbij(P, 'Kaas'); await erbij(P, 'Melk'); controle('wat je toevoegt wacht, en dat zie je boven de lijst en bij Synchroniseren', boven(P) === 'Geen verbinding · 2 wijzigingen wachten' && $(P, 'syncSub').textContent === '2 wijzigingen wachten' && await wacht(P) === 2, boven(P) + ' ' + await wacht(P)); P.close();
    P = await open(); controle('de app gesloten en weer open, nog zonder verbinding: het wacht er nog', boven(P) === 'Geen verbinding · 2 wijzigingen wachten', boven(P)); await erbij(P, 'Brood');
    /* Een tweede venster, dat hetzelfde ziet wachten. */
    const Q = await open(); weg = false; for (const w of [P, Q]) w.dispatchEvent(new w.Event('online')); controle('met verbinding: alles staat er, in beide vensters', await tot(() => namen(P) === 'Brood,Kaas,Los,Melk' && namen(Q) === namen(P), 15000), namen(P) + ' / ' + namen(Q)); await Q.eval('proefBron.naarVoren()'); await slaap(300); controle('ook als het andere venster overneemt niets dubbel', namen(Q) === 'Brood,Kaas,Los,Melk' && Q.eval('proefBron.staat().wacht') === 0, namen(Q)); await P.eval('proefBron.naarVoren()');
    controle('en van de tweede plek is het weg', await tot(async () => await wacht(P) === 0) && namen(P) === 'Brood,Kaas,Los,Melk', await wacht(P) + namen(P)); Q.close(); await tot(() => P.eval('proefBron.sync().wacht === 0 && !proefBron.sync().bezig')); P.close();
    /* Het stond al op het toestel toen de app dichtging, maar nog op de tweede plek: niet nog eens, ook niet na een wijziging. */
    P = await open(); const kaas = [...P.__doen.model.items.values()].find((x) => x.naam === 'Kaas').id; P.__doen.handelen([{ actie: 'zet', soort: 'item', b: '', id: kaas, veld: 'naam', oud: 'Kaas', nieuw: 'Kaas oud' }]); await P.eval("kvSet('proefWacht', [{ id: 'xx001', hs: [{ actie: 'nieuw', soort: 'item', b: '', id: '" + kaas + "', velden: { naam: 'Kaas' } }] }])"); await tot(() => P.eval('proefBron.sync().wacht === 0')); P.close(); P = await open(); controle('wat er al was komt er niet nog eens in', await tot(async () => await wacht(P) === 0) && namen(P) === 'Brood,Kaas oud,Los,Melk', namen(P)); controle('geen onverwachte fouten', !/Sync:/.test(JSON.stringify(await P.__doen.kvGet('logboek'))), JSON.stringify(await P.__doen.kvGet('logboek'))); P.close();
    /* Ook de tweede plek doet het niet. */
    await stuk(); weg = true; P = await open(); P.eval("proefOpzij = async () => { throw new Error('vol'); }"); await erbij(P, 'Kwijt'); const m = $(P, 'm-nietverwerkt'); controle('lukt ook dat bewaren niet: een melding, met Kopiëren', !!m && /niet verwerkt/.test(m.textContent) && /Kopiëren/.test(m.textContent), m && m.textContent); P.close(); vensters.length = 0;
  }
  if (deel('5zH4 de proef: elke dag vanzelf een backup op OneDrive')) {
    const od = onedrive('actie;Los\nactie;Kaars\n'), { bak, mee, stand } = metProef(od, 'proefnr'), IDB = require('fake-indexeddb').IDBFactory, tel = new IDB(), lap = new IDB(); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; };
    for (const idb of [tel, lap]) { const g = await start(od, null, idb); await rust(2500); g.close(); }
    const open = async (idb) => { const w = await start(od, 'geen', idb, 'https://mv-systems-apps.github.io/doen/doen.html?proef'); w.eval('window.__her = 0; proefHerladen = () => { window.__her++; }'); await tot(() => w.eval('proefNet.compleet')); await tot(() => w.eval('!proefBron.sync().bezig')); return w; }, $ = (w, id) => w.document.getElementById(id), log = async (w) => JSON.stringify(await w.__doen.kvGet('logboek')), vraagt = () => mee.filter((v) => /\/v2\/backups/.test(v)).map((v) => v.split(' ')[0]).join();
    const later = (w) => { const p = w.performance.now.bind(w.performance); Object.defineProperty(w.performance, 'now', { configurable: true, value: () => p() + 60000 }); }, doe = (w) => w.eval('proefDagBackup()'), dag = (n) => { const d = new Date(); return P.__doen.datumTekst(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n)); }, naam = (n) => 'doen_alles_' + dag(n).replace(/-/g, '') + '.json';
    const P = await open(tel); await doe(P); controle('vlak na het openen nog niet', !vraagt()); later(P);
    P.eval('window.__dn = Date.now; Date.now = () => __dn() + 900000'); await doe(P); controle('de laatste ophaalronde is te lang geleden (de app stond open zonder net): nog geen backup, eerst ophalen', !vraagt()); P.eval('Date.now = __dn');
    for (const n of [1, 13, 14, 15, 16, 17, 18, 19, 20, 21]) bak.set(naam(n), new Uint8Array(2)); await doe(P); await doe(P);
    const b = bak.get(naam(0)), zelfde = b && await P.eval('(b) => Syncverkeer.verkeerOntleed(b).then((o) => bronBackupLees(o.tekst))')(b); controle('daarna vanzelf: alles erin, en terug te lezen', !!zelfde && zelfde.reden === '' && zelfde.records.length === 2, zelfde && zelfde.reden);
    controle('één keer per dag, en opgeruimd: van twee weken terug nog één of twee per week', vraagt().split(',').filter((x) => x === 'PUT').length === 1 && bak.has(naam(13)) && bak.size >= 5 && bak.size <= 7, vraagt() + ' ' + [...bak.keys()].join());
    P.eval("window.__n = 0; window.__kl = kvLees; kvLees = (k) => { if (k === 'proefBak') window.__n++; return __kl(k); }"); await doe(P); controle('is hij er, dan kost het niets meer, ook geen kijkje in de opslag', P.__n === 0); P.eval('kvLees = __kl');
    P.eval("toonScherm('instellingen')"); await stil(40); controle('in Instellingen het aantal', !$(P, 'naarBackups').closest('.rij').hidden && $(P, 'backupAantal').textContent === String(bak.size), $(P, 'backupAantal').textContent);
    mee.length = 0; const L = await open(lap); later(L); await doe(L); controle('het andere apparaat ziet dat hij er is en stuurt niets', vraagt() === 'GET', vraagt()); L.close();
    /* De lijst, en terugzetten. */
    P.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'na001', velden: { naam: 'Van erna' } }]); await tot(() => P.eval('proefBron.sync().wacht === 0')); $(P, 'naarBackups').click(); await tot(() => $(P, 'keuze')); const opties = [...P.document.querySelectorAll('#keuze .optie')]; controle('Backups: de dagen, nieuwste eerst', opties.length === bak.size && /^Vandaag/.test(opties[0].textContent.trim()) && /^Gisteren/.test(opties[1].textContent.trim()), opties.map((o) => o.textContent.trim()).join('|'));
    opties[0].click(); await tot(() => /Backup terugzetten/.test(($(P, 'keuze') || {}).textContent)); controle('een tik haalt hem op en vraagt of hij terug moet', /0 mappen, 2 open, 0 gedaan/.test($(P, 'keuze').textContent), $(P, 'keuze') && $(P, 'keuze').textContent); [...P.document.querySelectorAll('#keuze .knop')].find((x) => x.textContent === 'Terugzetten').click(); await tot(() => P.__her === 1); P.close();
    const Q = await open(tel); later(Q); controle('teruggezet, en vandaag geen tweede backup', !Q.__doen.model.items.has('na001') && Q.__doen.model.items.size === 2); mee.length = 0; await doe(Q); controle('zonder verzoek', !vraagt(), vraagt());
    /* Het lukt niet: een uur wachten, één regel in het logboek, en na een week een melding. */
    const opnieuw = (w, t) => w.eval(`kvSet('proefBak', { dag: '', t: ${t} }).then(() => { Object.assign(proefNet.bak, { dag: '', na: 0 }); return proefDagBackup(); })`); bak.delete(naam(0)); stand.half = true; mee.length = 0; await opnieuw(Q, Date.now()); controle('niet heel aangekomen: weer weg, en in het logboek', !bak.has(naam(0)) && await tot(async () => /Backup op OneDrive niet gelukt: niet heel aangekomen/.test(await log(Q))) && !$(Q, 'm-lokaal'), vraagt()); stand.half = false;
    mee.length = 0; await doe(Q); controle('niet meteen opnieuw', !vraagt()); stand.vang = (u) => { if (/\/v2\/backups/.test(u)) throw new TypeError('geen net'); return null; }; await opnieuw(Q, Date.now() - 8 * 864e5); controle('een week lang niet gelukt: een melding waar je iets mee kunt', /Al een week geen backup op OneDrive/.test($(Q, 'm-lokaal').textContent) && /Downloaden/.test($(Q, 'm-lokaal').textContent)); stand.vang = null;
    await opnieuw(Q, Date.now()); controle('daarna lukt het weer', bak.has(naam(0)) && Q.eval('proefNet.bak.dag') === dag(0)); Q.close(); vensters.length = 0;
  }
  if (deel('5zH2 het bewerkscherm in de proef: vanzelf bewaren en ongedaan maken')) {
    const od = onedrive(null), { neps } = metProef(od, 'proefnr'), puts = () => [...neps.values()].reduce((n, q) => n + q.verzoeken.filter((v) => /^PUT/.test(v)).length, 0); const tot = async (f, ms = 8000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (await f()) return true; await slaap(30); } return false; }, ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef';
    const idb = new (require('fake-indexeddb').IDBFactory)(), g = await start(od, null, idb); await rust(1500); const huis = await maakMap(g, g.document, 'Huis'), werk = await maakMap(g, g.document, 'Werk');
    const nieuw = (b, id, naam, x) => ({ actie: 'nieuw', soort: 'item', b, id, velden: Object.assign({ naam }, x) });
    g.__doen.handelen([{ actie: 'nieuw', soort: 'lijst', b: huis, id: 'lt001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', b: huis, id: 'lt002', velden: { naam: 'Zolder' } }, nieuw(huis, 'ov001', 'Overleg', { lijst: 'lt001', notitie: 'een\ntwee', datum: '2026-12-31', link: 'https://voorbeeld.nl/', inbox: '1' }), nieuw(huis, 'we001', 'Weekding', { datum: '2027-01-04', herhaal: 'week' }), nieuw(huis, 'af001', 'Afvinken'), nieuw(huis, 'af002', 'Volgen'), nieuw(huis, 'in001', 'Inbox'), nieuw(huis, 'wg001', 'Weggooien')]);
    g.__doen.kiesMap(huis); await rust(2500); g.__doen.actieOpenen('ov001'); await stil(40); controle('de gewone app: Opslaan staat er nog, ongedaan maken niet', !g.document.getElementById('actieOpslaan').hidden && !g.document.getElementById('balk-actie').hidden && !g.document.getElementById('actieTerug')); g.__doen.actieDicht(); g.close();
    let P = await start(od, 'geen', idb, ADRES); await tot(() => P.eval('proefNet.compleet')); let d = P.document; const $ = (id) => d.getElementById(id), it = (id, b = huis) => P.eval('modelVan')(b).items.get(id) || {}, open = async (id) => { P.__doen.kiesMap(huis); P.__doen.toonScherm('doen'); P.__doen.actieOpenen(id); await stil(40); }, typ = (id, t) => { const v = $(id); v.focus(); v.value = t; v.dispatchEvent(new P.Event('input', { bubbles: true })); }, terug = async () => { $('actieTerug').click(); await stil(40); }, knop = () => $('actieTerug').getAttribute('aria-label') + ($('actieTerug').disabled ? ' uit' : ''), dicht = async () => { $('actieDicht').click(); await stil(40); }, meer = async (naam) => { $('actieMeer').click(); await stil(30); [...d.querySelectorAll('.rijmenu button')].find((b) => b.lastChild.textContent === naam || b.children[1].textContent === naam).click(); await stil(60); };
    P.__doen.kiesMap(huis); await stil(40); P.__doen.handelen([{ actie: 'zet', soort: 'item', b: huis, id: 'af001', veld: 'prio', oud: '', nieuw: 'laag' }]); await tot(() => P.eval('proefBron.sync()').wacht === 0, 25000); P.eval("window.__rust = []; { const echt = proefBron; proefBron = Object.assign({}, echt, { rustig: (aan) => { __rust.push(aan); echt.rustig(aan); } }); }"); const rust1 = () => P.eval('__rust.splice(0).join()'); await open('ov001'); const p0 = puts(); controle('Opslaan is weg; ongedaan maken staat er, nog uit', $('actieOpslaan').hidden && knop() === 'Ongedaan maken uit', knop());
    /* Typen: na even stoppen bewaard, het veld blijft zoals het is. */
    typ('actieNotitie', 'een\ntwee\ndrie '); controle('meteen na een toets: nog niet bewaard, de knop is al aan', it('ov001').notitie === 'een\ntwee' && knop() === 'Ongedaan maken', knop()); await slaap(950);
    controle('even gestopt: bewaard, en in het veld staat nog precies wat je typte', it('ov001').notitie === 'een\ntwee\ndrie' && $('actieNotitie').value === 'een\ntwee\ndrie ', JSON.stringify([it('ov001').notitie, $('actieNotitie').value]));
    { let tussen = false; for (let i = 0; i < 14; i++) { typ('actieNotitie', 'een\ntwee\ndrie ' + 'x'.repeat(i + 1)); await slaap(300); if (/x/.test(it('ov001').notitie)) tussen = true; } controle('aan één stuk door typen: ook tussendoor bewaard', tussen); await slaap(900); }
    const w0 = P.eval('proefBron.sync()').wacht; controle('versturen wacht tot het scherm dicht is, zonder getal bij het wolkje', p0 > 0 && puts() === p0 && rust1() === 'true' && w0 === 1 && !/\d/.test($('wolkTekst').textContent), [w0, $('wolkTekst').textContent, p0, puts()].join());
    await terug(); controle('ongedaan maken: zoals bij het openen, ook in de leesstand; de knop is nu Opnieuw', it('ov001').notitie === 'een\ntwee' && $('actieNotitie').value === 'een\ntwee' && knop() === 'Opnieuw', JSON.stringify([it('ov001').notitie, knop()])); await terug(); controle('opnieuw: de wijziging is er weer', /drie xxx/.test(it('ov001').notitie) && /drie xxx/.test($('actieNotitie').value) && knop() === 'Ongedaan maken', knop()); await terug();
    /* Een tik wordt meteen bewaard; alles samen terug, ook de inbox die er vanzelf af ging. */
    typ('actieNaam', 'Overleg nieuw'); d.querySelector('#wanneerBlader [aria-label="Later"]').click(); await stil(60); controle('een tik op de datum: meteen bewaard, met de naam erbij, en verwerkt dus uit de inbox', it('ov001').datum === '2027-01-01' && it('ov001').naam === 'Overleg nieuw' && !it('ov001').inbox, JSON.stringify(it('ov001')));
    $('uitgesteldKnop').click(); await stil(40); controle('uitstellen ook', it('ov001').uitgesteld === '1'); await terug(); controle('alles in één keer terug', it('ov001').datum === '2026-12-31' && it('ov001').naam === 'Overleg' && it('ov001').inbox === '1' && !it('ov001').uitgesteld && $('actieNaam').value === 'Overleg' && /31 dec/.test($('wanneerBlader').textContent), JSON.stringify(it('ov001')) + $('wanneerBlader').textContent);
    typ('actieNaam', 'Overleg x'); await slaap(900); typ('actieNaam', 'Overleg'); await slaap(900); controle('zelf weer teruggetypt: niets meer ongedaan te maken', knop() === 'Ongedaan maken uit', knop());
    /* Wat niet kan. */
    typ('actieNaam', ''); await slaap(900); controle('naam leeg: de oude blijft', it('ov001').naam === 'Overleg'); typ('actieNaam', '#tag'); typ('actieLink', 'http://onveilig.nl'); await slaap(900); controle('een naam met # en een link zonder https: de fout onder het veld, bewaard blijft wat er was', it('ov001').naam === 'Overleg' && it('ov001').link === 'https://voorbeeld.nl/' && /#/.test($('actieNaam').closest('.veld').querySelector('.veldfout').textContent) && /https/.test($('actieLink').closest('.veld').querySelector('.veldfout').textContent) && !$('meldingen').textContent.includes('https'));
    typ('actieNaam', 'Overleg'); typ('actieLink', 'gamma.nl/verf'); await slaap(900); controle('goed getypt: bewaard, de fout is weg en het veld blijft zoals getypt', it('ov001').link === 'https://gamma.nl/verf' && $('actieLink').value === 'gamma.nl/verf' && !d.querySelector('.veldfout'), it('ov001').link); await terug(); controle('de link ook terug', it('ov001').link === 'https://voorbeeld.nl/' && $('actieLink').value === 'https://voorbeeld.nl/');
    /* Een andere lijst en een andere map. */
    P.eval('lijstKiezen()'); [...d.querySelectorAll('#keuze .optie')].find((o) => /Zolder/.test(o.textContent)).click(); await stil(60); controle('een andere lijst', it('ov001').lijst === 'lt002'); await terug(); controle('en terug', it('ov001').lijst === 'lt001' && /Tuin/.test($('actieLijst').textContent));
    typ('actieNotitie', 'mee'); P.eval("mapVeldZetten('" + werk + "')"); await stil(60); controle('een andere map: meteen verhuisd met wat je typte, het scherm blijft open', it('ov001', werk).notitie === 'mee' && !it('ov001').id && P.eval('bewerkStand.id') === 'ov001' && /Werk/.test($('actieMap').textContent), JSON.stringify(it('ov001', werk))); typ('actieNaam', 'In werk'); await slaap(900); controle('verder typen gaat gewoon door', it('ov001', werk).naam === 'In werk');
    await terug(); controle('ongedaan maken: terug in zijn map en lijst, met alles van eerst', it('ov001').lijst === 'lt001' && it('ov001').naam === 'Overleg' && it('ov001').notitie === 'een\ntwee' && !it('ov001', werk).id && /Huis/.test($('actieMap').textContent) && /Tuin/.test($('actieLijst').textContent), JSON.stringify(it('ov001'))); await terug(); controle('opnieuw: weer verhuisd', it('ov001', werk).naam === 'In werk'); await terug();
    P.eval("lijstKiezen()"); $('lzZoek').value = 'Kelder'; d.querySelector('#keuze .plusknop').click(); await stil(60); { const l = [...P.eval('modelVan')(huis).lijsten.values()].find((x) => x.naam === 'Kelder'); controle('een nieuwe lijst: meteen gemaakt en gekozen', !!l && it('ov001').lijst === l.id); typ('actieNaam', 'Overleg k'); await slaap(900); controle('en maar één keer', [...P.eval('modelVan')(huis).lijsten.values()].filter((x) => x.naam === 'Kelder').length === 1); } await terug();
    /* Omzetten heen en terug houdt de datum. */
    await meer('Maak notitie'); controle('omgezet naar een notitie: meteen, zonder datum', it('ov001').soort === 'notitie' && !it('ov001').datum && !/is nu een notitie/.test($('meldingen').textContent)); await terug(); controle('terug: weer een actie met zijn datum', it('ov001').soort !== 'notitie' && it('ov001').datum === '2026-12-31' && !$('datumVeld').hidden, JSON.stringify(it('ov001')));
    /* Iets van buiten terwijl je bezig bent. */
    P.__doen.handelen([{ actie: 'zet', soort: 'item', b: huis, id: 'ov001', veld: 'prio', oud: '', nieuw: 'hoog' }]); typ('actieNotitie', 'een\ntwee '); P.__doen.handelen([{ actie: 'zet', soort: 'item', b: huis, id: 'ov001', veld: 'notitie', oud: 'een\ntwee', nieuw: 'van de ander' }]); await stil(40); controle('alleen een spatie getypt: de tekst van het andere apparaat komt gewoon binnen', $('actieNotitie').value === 'van de ander', $('actieNotitie').value);
    typ('actieNotitie', 'van mij'); P.__doen.handelen([{ actie: 'zet', soort: 'item', b: huis, id: 'ov001', veld: 'notitie', oud: 'van de ander', nieuw: 'tegelijk van de ander' }]); await slaap(950); await P.eval('proefBron.bewaard()');
    const versies = await P.eval("(async () => { const t = Synctoestel.toestelLaad(await schilMaak(PROEF_OPSLAG).schilLees(), { profiel: 'aaaaaaaa', lezen: true }).toestel, b = Synctoestel.toestelBeeld(t), r = Synckern.recordVan(b.stand, b.laag, 'ov001'); return JSON.stringify([Synckern.veldWaarde(r, 'notitie'), Synckern.getoondeVersies(r, 'notitie').map((e) => e[0])]); })()"); controle('allebei tegelijk getypt: jouw tekst staat er, die van de ander blijft als andere versie bestaan', $('actieNotitie').value === 'van mij' && versies === '["van mij",["tegelijk van de ander"]]', versies);
    /* Sluiten, weggeklikt, en zomaar weg. */
    rust1(); typ('actieNotitie', 'laatste woord'); await dicht(); controle('sluiten vlak na een toets: bewaard, zonder vraag', it('ov001').notitie === 'laatste woord' && rust1() === 'false' && !P.eval('bewerkStand.id') && !$('keuze')); controle('en dan gaat het weg', await tot(() => P.eval('proefBron.sync()').wacht === 0, 25000));
    await open('ov001'); typ('actieNotitie', 'midden in een zi'); Object.defineProperty(d, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(d, 'hidden', { configurable: true, get: () => true }); rust1(); d.dispatchEvent(new P.Event('visibilitychange')); controle('weggeklikt: het versturen wacht niet meer', rust1() === 'false'); await P.eval('proefBron.bewaard()'); P.close(); vensters.splice(vensters.indexOf(P), 1);
    P = await start(od, 'geen', idb, ADRES); await tot(() => P.eval('proefNet.compleet')); d = P.document; controle('weggeklikt midden in een zin en daarna afgesloten: het staat er', it('ov001').notitie === 'midden in een zi', it('ov001').notitie); P.__doen.kiesMap(huis); await stil(40);
    await open('ov001'); typ('actieNaam', 'Tabblad'); P.__doen.toonScherm('mappen'); await stil(40); controle('een ander tabblad: ook bewaard, zonder vraag', it('ov001').naam === 'Tabblad' && !$('keuze') && !$('scherm-mappen').hidden);
    await open('ov001'); typ('actieNaam', 'Ctrl'); $('actieNaam').dispatchEvent(new P.KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true })); await stil(40); controle('Ctrl+Enter sluit', it('ov001').naam === 'Ctrl' && !P.eval('bewerkStand.id'));
    /* Een herhalende: ook Na afronden komt terug, en een tik daarna zet hem niet opnieuw. */
    await open('we001'); $('herhaalNaAan').click(); await stil(40); controle('na afronden: meteen', it('we001').herhaalNa === '1'); await terug(); $('actieKop').click(); await stil(40); controle('en terug', !it('we001').herhaalNa && it('we001').herhaal === 'week', JSON.stringify(it('we001'))); await dicht();
    /* De knoppen die sluiten. */
    await open('af001'); typ('actieNotitie', 'erbij'); $('actieAfronden').click(); await stil(40); controle('het rondje: terug naar de lijst, aangevinkt', !P.eval('bewerkStand.id') && P.eval('lijstenStand.vertrekt').has('af001') && it('af001').notitie === 'erbij'); for (const v of [...P.eval('lijstenStand.vertrekt').values()]) v.verstuur(); await stil(40); controle('en dan gedaan', !!it('af001').klaar);
    await open('af002'); typ('actieNaam', 'Offerte vragen'); $('actieVolg').click(); await stil(40); const kop = () => $('actieVolg').getAttribute('aria-label') + '|' + $('actieAfronden').getAttribute('aria-label') + '|' + !d.querySelector('#actieScherm .naamprio') + '|' + $('uitgesteldVeld').hidden, gevuld = () => $('actieVolg').innerHTML === P.eval('VLAG_KNOP(true)'), staat = () => [!!it('af002').klaar, it('af002').volg === '1', P.eval('bewerkStand.id') === 'af002'].join();
    controle('de vlag: meteen gedaan en gevolgd, met wat je typte, en het scherm blijft open', staat() === 'true,true,true' && it('af002').naam === 'Offerte vragen' && !P.eval('lijstenStand.vertrekt').size, staat()); controle('de vlag en het rondje zijn gevuld; geen pin en uitstellen meer', kop() === 'Volgen|Terugzetten|true|true' && gevuld() && $('actieAfronden').innerHTML === P.eval('RONDJE.vol'), kop());
    typ('actieNotitie', 'wacht op antwoord'); $('actieNotitie').blur(); await slaap(900); controle('daarna een notitie erbij: bewaard, en het blijft gedaan', it('af002').notitie === 'wacht op antwoord' && staat() === 'true,true,true', staat()); $('actieVolg').click(); await stil(40); controle('nog een tik op de vlag: niet meer volgen, wel gedaan', staat() === 'true,false,true' && !gevuld(), staat()); $('actieAfronden').click(); await stil(40); controle('een tik op het rondje: weer open, en het scherm blijft', staat() === 'false,false,true' && kop() === 'Afronden en volgen|Afronden|true|false', staat() + kop());
    $('actieVolg').click(); await stil(40); $('actieTerug').click(); await stil(40); controle('Ongedaan maken neemt ook het afronden mee', !it('af002').klaar && !it('af002').volg && !it('af002').notitie && P.eval('bewerkStand.id') === 'af002', JSON.stringify(it('af002'))); await dicht();
    await open('we001'); $('actieVolg').click(); await stil(40); for (const v of [...P.eval('lijstenStand.vertrekt').values()]) v.verstuur(); await stil(40); controle('een herhalende: terug naar de lijst, en de gedane keer wordt gevolgd', !P.eval('bewerkStand.id') && [...P.eval('modelVan')(huis).items.values()].some((x) => x.van === 'we001' && x.volg === '1' && x.klaar));
    await open('in001'); typ('actieNaam', 'Inbox 2'); await meer('Naar inbox'); controle('inbox: bewaard, in de inbox en terug, zonder vraag', it('in001').inbox === '1' && it('in001').naam === 'Inbox 2' && !P.eval('bewerkStand.id') && !$('keuze'));
    await open('wg001'); typ('actieNotitie', 'nog snel'); typ('actieNaam', 'Weg 2'); await meer('Weggooien'); controle('weggooien: in de prullenbak met wat je het laatst typte', !it('wg001').id && P.eval('proefBron').weggegooidItem('wg001').item.notitie === 'nog snel' && /Weg 2 verwijderd/.test($('meldingen').textContent), $('meldingen').textContent);
    controle('geen onverwachte fouten', !/Sync:|Onverwachte fout/.test(JSON.stringify(await P.__doen.kvGet('logboek'))), JSON.stringify(await P.__doen.kvGet('logboek')).slice(0, 400)); P.close(); vensters.length = 0;
  }
  if (deel('5zGS de proef met OneDrive: het wolkje, Instellingen, twee apparaten, aanmelden en alleen op wifi')) {
    const od = onedrive('actie;Los\nactie;Kaars\n'), { nep, stand } = metProef(od, 'proefnr'), IDB = require('fake-indexeddb').IDBFactory, tel = new IDB(), lap = new IDB(), ADRES = 'https://mv-systems-apps.github.io/doen/doen.html?proef';
    const tot = async (f, ms = 6000) => { const eind = Date.now() + ms; while (Date.now() < eind) { if (f()) return true; await slaap(30); } return false; }, $ = (w, id) => w.document.getElementById(id), namen = (w) => [...w.document.querySelectorAll('#doenLijst .actierij .nm')].map((e) => e.textContent).sort().join();
    /* Wat er te zien is: het teken, de tekst, de stip; en in Instellingen het woord, de regel en de knop. */
    const wolk = (w) => ({ 'M9.5 13.5l2 2 3.5-3.5': 'vink', 'M4 4l16 16': 'streep', '': 'leeg' })[$(w, 'wolkTeken').getAttribute('d')] + ($(w, 'wolkTekst').textContent ? ' ' + $(w, 'wolkTekst').textContent : '') + ($(w, 'wolkStip').hidden ? '' : ' STIP') + ($(w, 'wolk').classList.contains('oranje') ? ' oranje' : ''), inst = (w) => $(w, 'syncWoord').textContent.replace(/\d\d:\d\d/g, 'uu:mm') + '|' + $(w, 'syncSub').textContent.replace(/\d\d:\d\d/g, 'uu:mm') + '|' + ($(w, 'btnSyncNu').hidden ? '-' : $(w, 'btnSyncNu').textContent);
    const net = (w, aan) => { Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => aan }); w.dispatchEvent(new w.Event(aan ? 'online' : 'offline')); }, zet = (w, id, veld, oud, nieuw) => w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id, veld, oud, nieuw }], huis));
    let huis = ''; { const g = await start(od, null, tel); await rust(1500); huis = await maakMap(g, g.document, 'Huis'); g.__doen.handelen(g.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ma001', velden: { naam: 'Gras' } }, { actie: 'nieuw', soort: 'item', id: 'ma002', velden: { naam: 'Heg' } }], huis)); g.__doen.kiesMap(huis); await rust(3000); g.close(); const l = await start(od, null, lap); await rust(2500); l.close(); }
    /* De eerste keer, met een OneDrive die even niets zegt. */
    let los = null; const vast = new Promise((r) => { los = r; }); stand.vang = (u, i) => (/v2\/proefnr/.test(u) ? vast.then(() => { stand.vang = null; return od.fetch(u, i); }) : null);
    const P = await start(od, 'geen', tel, ADRES); await slaap(300); controle('nog niet alles er: Ophalen… boven de lijst, het wolkje leeg, en toevoegen kan', /Ophalen…/.test($(P, 'doenLijst').textContent) && wolk(P) === 'leeg' && inst(P) === 'Ophalen…||-' && !$(P, 'balk-doen').hidden, wolk(P) + ' ' + inst(P) + ' ' + $(P, 'doenLijst').textContent);
    P.__doen.handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'vroeg', velden: { naam: 'Vroeg erbij' } }]); await stil(30); controle('wat je toevoegt staat er meteen', /Vroeg erbij/.test(namen(P)), namen(P)); los();
    controle('alles er: de gekozen map met zijn items, een vinkje, Bijgewerkt met de tijd', await tot(() => P.__doen.gekozen === huis && namen(P) === 'Gras,Heg' && wolk(P) === 'vink' && inst(P) === 'Bijgewerkt uu:mm||Nu synchroniseren'), P.__doen.gekozen + ' ' + namen(P) + ' ' + wolk(P) + ' ' + inst(P)); controle('Ophalen… is weg, ook in Mappen', !P.document.querySelector('.proefophalen'));
    const L = await start(od, 'geen', lap, ADRES); controle('het tweede apparaat doet mee: dezelfde gegevens, ook wat op het eerste vroeg erbij kwam', await tot(() => L.eval('proefNet.compleet')) && await tot(() => !!L.__doen.model.items.get('vroeg') && !!L.__doen.modelVan(huis).items.get('ma001')), JSON.stringify([...L.__doen.model.items.keys()]));
    zet(P, 'ma001', 'naam', 'Gras', 'Gras maaien'); controle('net gewijzigd: het vinkje blijft', wolk(P) === 'vink', wolk(P)); const weg = await tot(() => P.eval('proefBron.sync().wacht === 0 && !proefBron.sync().bezig'), 20000), vanaf = nep.verzoeken.length; $(L, 'btnSyncNu').click(); controle('Nu synchroniseren haalt het meteen op', weg && await tot(() => L.__doen.modelVan(huis).items.get('ma001').naam === 'Gras maaien'), weg + ' ' + JSON.stringify([P.eval('proefBron.sync()'), L.eval('proefBron.sync()')]) + ' ' + nep.verzoeken.slice(vanaf - 6).join(' ; '));
    /* Zonder verbinding. */
    net(P, false); await stil(30); controle('geen verbinding: een streep, geen knop', wolk(P) === 'streep' && inst(P) === 'Geen verbinding||-', wolk(P) + ' ' + inst(P)); zet(P, 'ma002', 'prio', '', 'hoog'); await stil(40); controle('en wat wacht staat er meteen als getal bij, met sinds wanneer', wolk(P) === 'streep 1' && inst(P) === 'Geen verbinding|1 wijziging wacht sinds uu:mm|-', wolk(P) + ' ' + inst(P));
    { const E = P.Date; class D extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + 9e7); } static now() { return E.now() + 9e7; } } P.Date = D; P.eval('proefTekenen()'); controle('langer dan een dag: oranje, met de dag erbij', wolk(P) === 'streep 1 oranje' && /sinds \d+ \w+/.test($(P, 'syncSub').textContent), wolk(P) + ' ' + inst(P)); P.Date = E; P.eval('proefTekenen()'); }
    net(P, true); controle('weer verbinding: het gaat vanzelf weg en het vinkje is terug', await tot(() => wolk(P) === 'vink' && P.eval('proefBron.sync().wacht') === 0, 20000), wolk(P) + ' ' + inst(P));
    /* Het versturen blijft hangen: na een halve minuut een getal zonder streep. */
    stand.vang = (u, i) => (i && i.method === 'PUT' && /proefnr|items/.test(u) ? new Promise(() => {}) : null); zet(P, 'ma002', 'prio', 'hoog', ''); await stil(30); { const E = P.Date; class D extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + 31000); } static now() { return E.now() + 31000; } } const eerst = wolk(P); P.Date = D; P.eval('proefTekenen()'); controle('na een halve minuut nog niet weg: het getal, zonder streep', eerst === 'vink' && wolk(P) === 'leeg 1', eerst + ' / ' + wolk(P)); P.Date = E; } stand.vang = null; P.close();
    /* De aanmelding: een nieuw bewijs komt ook in de gewone opslag; helpt dat niet, dan een stip met Aanmelden. */
    const auth = (f) => new Promise((ja) => { const q = f.open('doen'); q.onsuccess = () => { const d = q.result, r = d.transaction('kv').objectStore('kv').get('auth'); r.onsuccess = () => { d.close(); ja(r.result); }; }; }), oud = await auth(lap); let keer = 0;
    stand.vang = (u) => (/proefnr/.test(u) && keer++ < 1 ? { ok: false, status: 401, headers: { get: () => null }, json: async () => ({}), text: async () => '' } : null); $(L, 'btnSyncNu').click(); controle('één keer geweigerd: een nieuw bewijs, ook voor de gewone app, en de proef gaat door', await tot(() => keer > 1) && (await slaap(300), (await auth(lap)).accessTot !== oud.accessTot) && !!(await auth(lap)).access && wolk(L) === 'vink', JSON.stringify(await auth(lap)) + wolk(L));
    stand.vang = null; stand.weiger = 401; $(L, 'btnSyncNu').click(); controle('blijft geweigerd: de rode stip, Opnieuw aanmelden met de knop Aanmelden, en de titel rood', await tot(() => wolk(L) === 'streep STIP') && inst(L) === 'Opnieuw aanmelden||Aanmelden' && L.document.querySelector('.blok[data-klap="sync"] h2').className === 'rood', wolk(L) + ' ' + inst(L));
    $(L, 'wolk').click(); await stil(40); controle('een tik op het wolkje: Instellingen, met Synchroniseren open', !$(L, 'scherm-instellingen').hidden && !$(L, 'syncToestand').closest('.kaart').hidden); $(L, 'tab-doen').click(); await stil(30);
    stand.weiger = 0; await new Promise((ja) => { const q = lap.open('doen'); q.onsuccess = () => { const d = q.result, t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put({ access: 'nieuw', accessTot: Date.now() + 3600e3, refresh: 'r2', aangemeldOp: Date.now() + 5 }, 'auth'); t.oncomplete = () => { d.close(); ja(); }; }; }); L.document.dispatchEvent(new L.Event('visibilitychange')); controle('opnieuw aangemeld in de gewone app: bij terugkomen gaat de proef verder', await tot(() => wolk(L) === 'vink' && /^Bijgewerkt/.test(inst(L))), wolk(L) + ' ' + inst(L));
    /* De aanmelding zelf is verlopen (geen nieuw bewijs meer te krijgen); en na 20 uur gaat de app bij het openen zelf even naar Microsoft. */
    const zetAuth = (meer) => auth(lap).then((was) => new Promise((ja) => { const q = lap.open('doen'); q.onsuccess = () => { const d = q.result, t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(Object.assign({}, was, meer), 'auth'); t.oncomplete = () => { d.close(); ja(); }; }; }));
    stand.vang = (u) => (/\/oauth2\/v2\.0\/token/.test(u) ? { ok: false, status: 400, headers: { get: () => null }, json: async () => ({ error: 'invalid_grant' }), text: async () => '' } : null);
    await zetAuth({ access: '', accessTot: 0 }); L.eval("kvVergeet('auth')"); $(L, 'btnSyncNu').click(); controle('de aanmelding is verlopen: Opnieuw aanmelden, niet Geen verbinding', await tot(() => inst(L) === 'Opnieuw aanmelden||Aanmelden') && wolk(L) === 'streep STIP', wolk(L) + ' ' + inst(L));
    stand.vang = (u) => (/openid-configuration/.test(u) ? { ok: true, status: 200, json: async () => ({}) } : null); await zetAuth({ access: 'nieuw', accessTot: Date.now() + 3600e3, aangemeldOp: Date.now() - 21 * 3600e3 }); L.eval("kvVergeet('auth')"); await L.eval('stilMag = true; aanmeldingOpTijd()');
    { const k = await L.__doen.kvGet('pkce'); controle('bijna een dag aangemeld: stil opnieuw aanmelden, zonder melding', !!(await L.__doen.kvGet('stilGeprobeerd')) && !!k && k.stil === true && !L.eval('$(M.aanmelden)'), JSON.stringify(k)); await L.eval("kvDel('pkce')"); }
    { const v = $(L, 'doenTekst'); v.value = 'half'; await L.eval("kvDel('stilGeprobeerd').then(() => { stilMag = true; return aanmeldingOpTijd(); })"); controle('niet terwijl er tekst in het vak staat', !(await L.__doen.kvGet('stilGeprobeerd'))); v.value = ''; L.eval('meldingWeg(M.aanmelden)'); } stand.vang = null;
    await zetAuth({ aangemeldOp: Date.now() + 9 }); L.document.dispatchEvent(new L.Event('visibilitychange')); controle('en daarna weer verder', await tot(() => wolk(L) === 'vink'), wolk(L) + ' ' + inst(L));
    const bewijs = await auth(lap), terugInBeeld = () => L.document.dispatchEvent(new L.Event('visibilitychange')); await zetAuth({ refresh: '', access: '', accessTot: 0 }); terugInBeeld(); controle('afgemeld in de gewone app: Niet aangemeld, met een stip en de knop Aanmelden', await tot(() => inst(L) === 'Niet aangemeld||Aanmelden') && wolk(L) === 'streep STIP', wolk(L) + ' ' + inst(L));
    await zetAuth(Object.assign({}, bewijs, { aangemeldOp: Date.now() + 12 })); terugInBeeld(); controle('weer aangemeld: het vinkje', await tot(() => wolk(L) === 'vink'), wolk(L) + ' ' + inst(L));
    /* Alleen op wifi. */
    Object.defineProperty(L.navigator, 'connection', { configurable: true, value: { type: 'cellular' } }); L.eval('alleenWifi = true; proefNet.nuTot = 0; verbindingGewijzigd()'); await stil(30); controle('alleen op wifi, op het mobiele netwerk: wacht, met de knop om het nu toch te doen', wolk(L) === 'streep' && inst(L) === 'Wacht op wifi||Nu synchroniseren', wolk(L) + ' ' + inst(L)); const voor = nep.verzoeken.length; zet(L, 'ma001', 'prio', '', 'hoog'); await slaap(3000); controle('er gaat dan niets uit', nep.verzoeken.length === voor, nep.verzoeken.slice(voor).join()); $(L, 'btnSyncNu').click(); controle('Nu synchroniseren: het gaat toch', await tot(() => L.eval('proefBron.sync().wacht') === 0, 20000), inst(L));
    L.eval('alleenWifi = false; verbindingGewijzigd()'); controle('een fout van OneDrive: gezegd, zonder stip', (stand.weiger = 500, $(L, 'btnSyncNu').click(), await tot(() => inst(L) === 'OneDrive geeft een fout||Nu synchroniseren')) && !/STIP/.test(wolk(L)), wolk(L) + ' ' + inst(L)); stand.weiger = 0;
    controle('geen onverwachte fouten', !/Sync:|Onverwachte fout/.test(JSON.stringify(await L.__doen.kvGet('logboek')))); L.close(); vensters.length = 0;
  }
  if (deel('5zGN meelopen: twee keer de echte app, dagen achter elkaar')) {
    const ZAAD = +process.env.ZAAD || 20261228, DAGEN = +process.env.DAGEN || 7; let z = ZAAD >>> 0; const r = () => { z = (z + 0x6D2B79F5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, kies = (l) => l[Math.floor(r() * l.length)];
    const od = onedrive(null), { mee, venster, verschil } = metProef(od), map = (id, naam, items, meer) => JSON.stringify(Object.assign({ versie: FORMAAT, map: { id, naam }, items }, meer));
    od.zet('doen.json', JSON.stringify({ versie: FORMAAT, mappen: { mapa: { naam: 'Werk' }, mapb: { naam: 'Huis' } }, items: { los1: { naam: 'los' }, los2: { naam: 'los twee', prio: 'hoog' } } }));
    od.zet('doen_mapa.json', map('mapa', 'Werk', { ita1: { naam: 'melk', lijst: 'lsta', notitie: '[ ] een\n[x] twee' }, ita2: { naam: 'week', datum: '2026-12-28', herhaal: 'week' }, ita3: { naam: 'gedaan', klaar: '2026-12-20T10:00' } }, { lijsten: [{ id: 'lsta', naam: 'Lijst' }] })); od.zet('doen_mapb.json', map('mapb', 'Huis', { itb1: { naam: 'huur', datum: '2027-01', herhaal: 'maand' }, itb2: { naam: 'verf' } }));
    const T = ['telefoon', 'laptop'].map((naam) => ({ naam, idb: new (require('fake-indexeddb').IDBFactory)(), aan: false })), gedaan = {}, mis = [], fouten = [], spoor = []; let waar = '', uren = 0, nr = 0, gelijk = 0; const achter = [], laat = [], direct = { n: 0, velden: new Set() };
    const tot = async (f, ms) => { for (let t = 0; t < (ms || 8000) && !(await f()); t += 25) await slaap(25); };
    /* Een gewijzigd veld: staat het nu net zo in de nieuwe sync? Wat die nog niet kent (elders gemaakt en nog onderweg) telt niet mee. */
    const zelfde = async (w, veld) => {
      if (!w.eval('!!meeloper && !!JSON.parse(meeloper.kopie()).begonnen')) return;
      const kijk = async () => { await w.eval(`(async () => { const t = Synctoestel.toestelLaad(await schilMaak(MEE_OPSLAG).schilLees(), { profiel: 'aaaaaaaa', lezen: true }).toestel, b = Synctoestel.toestelBeeld(t), q = modelVan(__q.b).items.get(__q.x.id), r = Synckern.recordVan(b.stand, b.laag, __q.x.id);
        const app = q ? q.${veld} || '' : '', nu = r ? ('${veld}' === 'notitie' ? Synckern.tekstMetGetoond(r) : Synckern.veldWaarde(r, '${veld}')) : '';
        window.__z = !q || !r || !Synckern.isLevend(r) || ('${veld}' === 'notitie' && !nu) ? 'onbekend' : nu === app ? 'gelijk' : app + ' / ' + nu; })()`); return w.eval('window.__z'); };
      let z = ''; for (let i = 0; i < 20 && z !== 'gelijk' && z !== 'onbekend'; i++) { await slaap(25); z = await kijk(); }
      if (z === 'gelijk') { direct.n++; direct.velden.add(veld); } else if (z !== 'onbekend') achter.push(waar + ' ' + w.eval('__q.x.id') + '.' + veld + ' ' + z);
    };
    const tik = async (w, d) => {
      const e = (c) => w.eval(c), { wat, ok, heeft } = await willekeurigeTik(w, d, { r, kies, tot, nr: () => ++nr });
      if (ok) gedaan[wat] = (gedaan[wat] || 0) + 1; await stil(40); if (ok && heeft && { naam: 1, prio: 1, vink: 1 }[wat]) await zelfde(w, wat === 'vink' ? 'notitie' : wat);
      const nw = e('meeloper ? JSON.parse(meeloper.kopie()) : null'); spoor.push([waar, wat, heeft ? e('__q.b + "/" + __q.x.id') : '', nw ? 'w' + (nw.nu || {}).wachtend + ' ' + Object.keys(nw.niet).join() + (nw.gemist ? ' gemist ' + Object.keys(nw.zelf).join() : '') : '-'].join(' '));
    };
    /* Na de dagen nog drie keer om de beurt alleen openen: wat na een dag gelijkgetrokken wordt, is dan ook klaar. */
    const DRUK = DAGEN * 2;
    for (let sessie = 0; sessie < DRUK + 6; sessie++) {
      const rustig = sessie >= DRUK, x = rustig ? T[sessie % 2] : kies(T); uren += rustig ? 12 : 5 + Math.floor(r() * 14); od.klokVoor = uren * 3600e3; od.serverNu = new Date(Date.now() + od.klokVoor).toISOString();
      waar = sessie + ' ' + x.naam;
      const w = await start(od, x.idb.__al ? { auth: undefined } : null, x.idb), d = w.document; x.idb.__al = true; venster(w); w.eval('Object.assign(MEELOOP, { minuut: 150, rustig: 60 })'); await rust(2500);
      if (!x.aan && sessie > 1) { x.aan = true; w.eval('meeZet(true)'); await tot(() => w.eval('meeloper.stand().tijd') > 0); }
      if (x.aan) { await tot(() => { const l = JSON.parse(w.eval('meeloper.kopie()')); return l.laatst && !w.eval('meeloper.stand().soort === "bezig"') && Date.now() + od.klokVoor - l.laatst < 72e6; }, 5000); }
      for (let i = 0; i < (rustig ? 0 : 5); i++) { await tik(w, d); if (r() < 0.5) await rust(2000); }
      w.eval("for (const h of wachtrij) if (h.wacht) h.wacht = 1; planSync(0, true)"); await rust(4000); await tot(() => w.eval('wachtrij.length') === 0, 6000); if (x.aan) { w.eval('meeloper.verborgen()'); await tot(() => { const l = JSON.parse(w.eval('meeloper.kopie()')); return l.nu && !l.nu.wachtend && !l.nu.verzegeld && l.ritme && !l.ritme.wachtend && !l.ritme.bezig; }, 4000); await slaap(100); const l = JSON.parse(w.eval('meeloper.kopie()')); if (l.nu && (l.nu.wachtend || l.nu.verzegeld)) laat.push(waar + ' ' + JSON.stringify([l.nu.wachtend, l.nu.verzegeld, l.ritme])); }
      if (w.eval('sync.fout')) fouten.push(sessie + ' ' + w.eval('sync.fout'));
      if (x.aan) { const l = JSON.parse(w.eval('meeloper.kopie()')); x.log = l; for (const f of l.fouten) if (!fouten.includes(f.waar + ' ' + f.tekst)) fouten.push(f.waar + ' ' + f.tekst); if (l.uit) fouten.push('uit ' + l.uit); if (T.every((q) => q.aan)) { const v = await verschil(w); if (/^\d+  /.test(v)) gelijk++; else if (sessie >= DRUK + 4) mis.push(sessie + ' ' + x.naam + ' ' + v + ' verwacht ' + Object.keys(l.verwacht).join()); } }
      for (const t of w.eval('window.__T || []')) spoor.push(waar + ' ' + t); // alleen met een versie die een spoor bijhoudt
      w.document.defaultView.eval('if (meeloper) meeloper.verborgen()'); await slaap(60); if (x.aan) w.eval('meeloper.stop()'); w.close();
    }
    const noemt = T.map((x) => (x.log ? x.naam + ' ' + (x.log.gevonden || 0) + ' ' + x.log.verschil.map((q) => q.soort + '/' + q.id + '/' + q.veld).join() + ' ' + JSON.stringify(x.log.bedoeld) + ' niet ' + JSON.stringify(x.log.niet) : x.naam + ' -'));
    controle('aan het eind is de nieuwe sync op allebei gelijk aan wat de app op OneDrive heeft, en onderweg meestal ook; geen fouten', !fouten.length && !mis.length && gelijk > DAGEN, [JSON.stringify(gedaan), gelijk, fouten.join(' | '), mis.slice(0, 6).join(' || '), noemt.join(' || ')].join('\n   '));
    controle('na elke wijziging heeft de nieuwe sync op dat apparaat meteen dezelfde waarde als de app', !achter.length && direct.n > 2, direct.n + ' ' + Array.from(direct.velden).join() + ' ' + achter.slice(0, 12).join(' | '));
    if (process.env.SPOOR) require('fs').writeFileSync(process.env.SPOOR, spoor.join('\n'));
    controle('de meeloper zelf vond op geen van beide een verschil', T.every((x) => x.log && !x.log.gevonden), noemt.join(' || ') + '\n   niet verstuurd: ' + laat.join(' | ') + '\n   ' + spoor.filter((t) => T.some((x) => x.log && x.log.verschil.some((q) => t.includes(q.id)))).slice(-60).join('\n   '));
  }
};
