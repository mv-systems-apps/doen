'use strict';
/* DOM-tests: bestanden, formaten, backups en terugzetten. Draaien via doen-dom.cjs (DEEL=<nummer of woord> werkt zoals altijd). */
const { opslaanId, maakMap, html, vensters, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, kiesMapNaam, J, R, FORMAAT } = require('./hulp-dom.cjs');

module.exports = async () => {

  /* 5z9. L5: Leeg beginnen wist ook de wachtrij en toont meteen de lege lijst. */
  if (deel('5z9 L5: Leeg beginnen wist ook de wachtrij en toont meteen de lege lijst.')) {
    const odL5 = onedrive('actie;Melk\n');
    const wL5 = await start(odL5); await rust(800); const dL5 = wL5.document;
    delete odL5.bestanden['doen.json'];
    wL5.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'kaa01', velden: { naam: 'Kaas' } }]);
    await rust(2500);
    [...dL5.getElementById('m-weg').querySelectorAll('button')].find((b) => b.textContent === 'Leeg beginnen').click(); await stil(20);
    const vL5 = dL5.getElementById('keuze');
    controle('leeg beginnen: de vraag noemt de wachtende wijziging (L5)', !!vL5 && /maar 1 wijziging in Map\? die nog niet is opgeslagen, verdwijnt ook/.test(vL5.textContent), vL5 && vL5.textContent);
    [...vL5.querySelectorAll('.knop')].find((b) => b.textContent === 'Leeg beginnen').click(); await stil(100);
    controle('leeg beginnen: meteen een lege lijst, wachtrij leeg', wL5.__doen.acties.length === 0 && wL5.__doen.wachtrij.length === 0);
    await rust(2500);
    controle('leeg beginnen: nieuw leeg bestand, zonder Kaas', !!odL5.bestanden['doen.json'] && !/Kaas|Melk/.test(R(odL5.bestanden['doen.json'].tekst)), odL5.bestanden['doen.json'] ? R(odL5.bestanden['doen.json'].tekst) : 'geen bestand');
    wL5.close();
  }

  /* 5z13. H1 ronde 4: terugzetten met een verdachte klok weigert; backups blijven. */
  if (deel('5z13 H1 ronde 4: terugzetten met een verdachte klok weigert; backups blijven.')) {
    const odZ = onedrive('actie;Schilder bellen\n');
    odZ.zet('backups/doen_backup_20261101.json', odZ.bestanden['doen.json'].tekst);
    /* De klok van de telefoon loopt ruim een jaar voor: de server geeft steeds een tijd van 400 dagen eerder. */
    odZ.serverNu = new Date(Date.now() - 400 * 864e5).toISOString();
    odZ.zet('doen.json', odZ.bestanden['doen.json'].tekst);
    const wZ = await start(odZ); await rust(2500);
    const ok = await wZ.eval("terugzetten(" + JSON.stringify(odZ.bestanden['backups/doen_backup_20261101.json'].tekst) + ", true)");
    const mZ = wZ.document.getElementById('m-terug');
    controle('terugzetten met verdachte klok: geweigerd, backups blijven (H1 ronde 4)', ok === false && !!mZ && /datum van dit apparaat/.test(mZ.textContent) && !!odZ.bestanden['backups/doen_backup_20261101.json'] && !odZ.bestanden['doen_voor_terugzetten.json'], mZ ? mZ.textContent : '');
    wZ.close();
  }

  if (deel('5z21 M3 data: beschadigd bestand met een wachtende wijziging → Backups-knop, terugzet')) {
    const odB3 = onedrive('actie;Koffie\n');
    odB3.zet('backups/doen_backup_20261122.json', J('actie;Koffie\nactie;Thee\n'));
    const wB3 = await start(odB3); await slaap(1500);
    odB3.zet('doen.json', '{"versie": "kapot');
    wB3.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'brd01', velden: { naam: 'Brood' } }]); await rust(2500);
    const mB = wB3.document.getElementById('m-bestand');
    controle('beschadigd bestand: melding met Backups (M3 data)', !!mB && /Backups/.test(mB.textContent));
    const ok = await wB3.eval('terugzetten(' + JSON.stringify(odB3.bestanden['backups/doen_backup_20261122.json'].tekst) + ', true)');
    await rust(2500);
    const tB3 = R(odB3.bestanden['doen.json'].tekst);
    controle('beschadigd bestand: terugzetten lukt ondanks wachtende wijziging, die komt erbij', ok === true && /^actie;Thee$/m.test(tB3) && /^actie;Brood$/m.test(tB3) && wB3.__doen.wachtrij.length === 0, tB3);
    wB3.close();
  }

  /* 5x. 005: bestand weg = terugzetten vanaf deze telefoon (B2); aankopen bewaren verlagen vraagt eerst (K9). */
  if (deel('5x 005: bestand weg = terugzetten vanaf deze telefoon (B2)')) {
    const odB = onedrive('actie;Melk\nactie;Brood\n');
    const wB = await start(odB);
    await rust(800);
    const dB = wB.document;
    delete odB.bestanden['doen.json'];
    wB.__doen.handelen([{ actie: 'zet', soort: 'item', id: wB.__doen.acties[0].id, veld: 'notitie', oud: '', nieuw: 'x' }]);
    await rust(2500);
    const m = dB.getElementById('m-weg');
    const knoppen = m ? [...m.querySelectorAll('button')].map((b) => b.textContent).join() : '';
    controle('bestand weg: Terugzetten vanaf deze telefoon en Leeg beginnen (B2)', knoppen === 'Terugzetten vanaf dit apparaat,Leeg beginnen' && !odB.bestanden['doen.json'], knoppen);
    [...m.querySelectorAll('button')].find((b) => b.textContent === 'Leeg beginnen').click(); await stil(20);
    controle('leeg beginnen: eerst bevestigen', /Leeg beginnen\?/.test((dB.getElementById('keuze') || {}).textContent || ''));
    [...dB.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Annuleren').click(); await stil(20);
    [...dB.getElementById('m-weg').querySelectorAll('button')].find((b) => /Terugzetten/.test(b.textContent)).click();
    await slaap(3000);
    const tB = odB.bestanden['doen.json'] ? R(odB.bestanden['doen.json'].tekst) : '';
    controle('terugzetten vanaf deze telefoon: het bestand is terug met de hele lijst en de wachtende wijziging', /^actie;Brood;[^\n]*notitie=x/m.test(tB) && /^actie;Melk$/m.test(tB) && !dB.getElementById('m-weg'), tB);
  }

  if (deel('5z62 kapot record: overgeslagen, melding, blijft in het bestand (1.3)')) {
    const odK = onedrive(null);
    const fmt = /const FORMAAT = '([^']+)'/.exec(html)[1];
    odK.zet('doen.json', JSON.stringify({ versie: fmt, items: { mel01: { naam: 'Melk' }, kap01: { naam: 'Raar', notitie: 3 } } }));
    const wK = await start(odK); await rust(1500); const dK = wK.document;
    const m = dK.getElementById('m-kapot');
    controle('kapot record: de rest werkt (Melk), melding met uitleg', wK.__doen.acties.some((a) => a.naam === 'Melk') && !wK.__doen.acties.some((a) => a.naam === 'Raar') && !!m && /1 regel in doen\.json klopt niet en wordt overgeslagen/.test(m.textContent), m && m.textContent);
    [...m.querySelectorAll('button')].find((b) => /Sluiten/.test(b.textContent)).click(); await stil(20);
    wK.eval('bouwModel(); tekenAlles()'); await stil(20);
    controle('kapot: na Sluiten niet steeds opnieuw (review F)', !dK.getElementById('m-kapot'));
    wK.__doen.handelen([{ actie: 'zet', soort: 'item', id: 'mel01', veld: 'notitie', oud: '', nieuw: 'x' }]); await rust(2600);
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
      getFileHandle: async (n) => ({ getFile: async () => ({ text: async () => f.get(n).replace(/^\uFEFF/, '') }), createWritable: async () => { let buf = ''; return { write: async (t) => { buf += t; }, close: async () => { f.set(n, buf); } }; } }),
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
    dL.getElementById('tab-instellingen').click(); await stil(30);
    dL.querySelector('.blok[data-klap="lokaal"] > .kopbalk h2').click(); await stil(20); // Instellingen klapt sinds 6 dec in
    controle('geen schakelaar meer (1 dec, avond): de kaart staat open (na openklappen); Laatste "Nooit", map Downloads, Herinneren standaard Nooit (geen herinnering); Bewaren alleen bij een eigen map', !dL.getElementById('swLokaal') && !dL.getElementById('lokaalKaart').hidden && dL.getElementById('lokaalLaatst').textContent === 'Nooit'
      && dL.querySelector('#lokaalMap span').textContent === 'Downloads' && dL.querySelector('#lokaalHerinner span').textContent === 'Nooit' && dL.getElementById('lokaalBewaarRij').hidden && !dL.getElementById('lokaalMapRij').hidden && !dL.getElementById('m-lokaal'));
    dL.getElementById('lokaalHerinner').click(); await stil(20);
    [...dL.querySelectorAll('#keuze .optie')].find((b) => b.textContent.trim() === 'Elke week').click(); await stil(20);
    controle('Herinneren op Elke week gezet', dL.querySelector('#lokaalHerinner span').textContent === 'Elke week');
    dL.getElementById('btnLokaal').click(); await stil(80);
    const csv = dl[1] ? await dl[1].blob.text() : '';
    controle('downloaden (Downloads): .json en .csv met datum en tijd; CSV met namen; Laatste = Vandaag', dl.length === 2 && /^doen_lokaal_\d{8}_\d{4}\.json$/.test(dl[0].naam) && dl[1].naam === dl[0].naam.replace('.json', '.csv')
      && /\nMap\?;;Actie;Melk;;;;;\r/.test(csv) && dL.getElementById('lokaalLaatst').textContent === 'Vandaag' && /Downloads/.test(dL.getElementById('m-lokaal-klaar').textContent), JSON.stringify(dl.map((x) => x.naam)) + csv.slice(0, 200));
    dL.getElementById('lokaalMap').click(); await stil(20);
    [...dL.querySelectorAll('#keuze .optie')].find((b) => /Andere map/.test(b.textContent)).click(); await stil(50);
    controle('eigen map kiezen: naam in de regel, Bewaren zichtbaar (12 maanden)', dL.querySelector('#lokaalMap span').textContent === 'Backups' && !dL.getElementById('lokaalBewaarRij').hidden && dL.querySelector('#lokaalBewaar span').textContent === '12 maanden');
    dl.length = 0;
    dL.getElementById('btnLokaal').click(); await stil(100);
    const namen = [...map.f.keys()].sort();
    controle('in de map: nieuw json+csv, opgeruimd (deze week 2, oktober 2), eigen bestanden blijven; niets gedownload', dl.length === 0 && namen.length === 9 && namen.includes('eigen.txt')
      && !namen.some((n) => n.includes(oud1) || n.includes(okt[0])) && /Backups/.test(dL.getElementById('m-lokaal-klaar').textContent), namen.join());
    toest.nu = 'prompt'; toest.geef = 'denied';
    dL.getElementById('btnLokaal').click(); await stil(100);
    controle('geen toestemming voor de map: gevraagd, dan toch naar Downloads met een melding', toest.gevraagd === 1 && dl.length === 2 && /Geen toegang tot de backupmap/.test(dL.getElementById('m-lokaal-klaar').textContent));
    { const log = ((await wL.__doen.kvGet('logboek')) || []).join('|');
      controle('de reden staat in het logboek (13 dec)', /Lokale backup niet \(helemaal\) in de map Backups: geen toestemming \(denied\)/.test(log), log.slice(-200)); }
    /* De toestemming wordt gevraagd vóór het ophalen van de mappen (vlak na de tik), niet erna. */
    { toest.nu = 'prompt'; toest.geef = 'granted'; toest.gevraagd = 0; dl.length = 0; let bijVragen = null;
      const echtVraag = map.requestPermission; map.requestPermission = async () => { bijVragen = wL.eval('typeof __verzameld !== "undefined" && __verzameld'); return echtVraag(); };
      wL.eval('{ const echt = lokaalVerzamelen; window.__verzameld = false; lokaalVerzamelen = async () => { window.__verzameld = true; return echt(); }; }');
      dL.getElementById('btnLokaal').click(); await stil(150);
      controle('toestemming vragen gebeurt vóór het verzamelen van de mappen; daarna staat de backup in de map', bijVragen === false && toest.gevraagd === 1 && dl.length === 0 && /Backup opgeslagen in Backups/.test(dL.getElementById('m-lokaal-klaar').textContent), String(bijVragen) + ' ' + dL.getElementById('m-lokaal-klaar').textContent);
      map.requestPermission = echtVraag; }
    /* Het tweede bestand mislukt: het eerste staat in de map, alleen het tweede gaat naar Downloads, en de melding zegt dat. */
    { dl.length = 0; const echtHandle = map.getFileHandle; map.getFileHandle = async (n) => { if (/\.csv$/.test(n)) throw Object.assign(new Error('schijf vol'), { name: 'QuotaExceededError' }); return echtHandle(n); };
      const voorMap = [...map.f.keys()].length; dL.getElementById('btnLokaal').click(); await stil(150); map.getFileHandle = echtHandle;
      const tekst = dL.getElementById('m-lokaal-klaar').textContent, log = ((await wL.__doen.kvGet('logboek')) || []).join('|');
      controle('het csv-bestand mislukt: json in de map, alleen het csv naar Downloads, de melding zegt "deels" met de naam, de reden in het logboek', dl.length === 1 && /\.csv$/.test(dl[0].naam) && /Backup deels in Backups: doen_lokaal_\d{8}_\d{4}\.csv staat in Downloads\./.test(tekst) && !/Geen toegang/.test(tekst) && /schrijven van doen_lokaal_\d{8}_\d{4}\.csv: QuotaExceededError: schijf vol/.test(log), tekst + ' | ' + dl.map((x) => x.naam).join()); }
    toest.nu = 'prompt'; toest.geef = 'denied';
    wL.eval('lokaal.laatst = Date.now() - 9 * 864e5; lokaalHerinneren()'); await stil(20);
    const h = dL.getElementById('m-lokaal');
    controle('herinnering: oranje, "Lokale backup 9 dagen geleden", Downloaden met aftelbalkje en een kruisje', !!h && /^Lokale backup 9 dagen geleden/.test(h.textContent) && !h.classList.contains('info') && !!h.querySelector('.aftel') && !!h.querySelector('.kruisknop'));
    h.querySelector('.kruisknop').click(); await stil(20);
    controle('kruisje: weg', !dL.getElementById('m-lokaal'));
    wL.eval('lokaal.laatst = Date.now() - 3 * 864e5; lokaalHerinneren()'); await stil(20);
    controle('binnen de week: geen herinnering', !dL.getElementById('m-lokaal'));
    wL.eval('lokaal.laatst = 0; lokaalHerinneren()'); await stil(20);
    controle('nog nooit: "Nog geen lokale backup"', /Nog geen lokale backup/.test(dL.getElementById('m-lokaal').textContent));
    dL.getElementById('lokaalHerinner').click(); await stil(20);
    [...dL.querySelectorAll('#keuze .optie')].find((b) => b.textContent.trim() === 'Nooit').click(); await stil(20);
    controle('Herinneren op Nooit: herinnering weg, ook bij het starten niet', !dL.getElementById('m-lokaal') && (wL.eval('lokaalHerinneren()'), !dL.getElementById('m-lokaal')));
    controle('de keuze wordt gewoon gelezen; de schakelaar van vroeger (aan) telt niet meer (12 dec)', (wL.__doen.KEUZES.lokaal.lees({ aan: false, herinner: 'w' }), wL.__doen.lokaal.herinner === 'w') && (wL.__doen.KEUZES.lokaal.lees({ herinner: 'm' }), wL.__doen.lokaal.herinner === 'm') && (wL.__doen.KEUZES.lokaal.lees({ herinner: 'x' }), wL.__doen.lokaal.herinner === 'nooit'));
    wL.close();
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

  /* 5z94. Stap 12: backups per bestand, lokale backup van alle mappen, terugzetten (ook offline). */
  if (deel('5z94 stap 12: backups per bestand, lokale backup, terugzetten')) {
    const od = onedrive('actie;Los\n');
    const echt = od.fetch; let offline = false;
    od.fetch = async (u, i) => { if (offline) throw new TypeError('Failed to fetch'); return echt(u, i); };
    const w = await start(od); await rust(1500); const d = w.document;
    const onLine = (x) => Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => x });
    const plus = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
    const huis = await plus('Huis'), werk = await plus('Werk');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'h1111', velden: { naam: 'Gras', lijst: 'l1111' } }], huis));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'w1111', velden: { naam: 'Offerte' } }], werk)); await rust(2500);
    const huisOud = od.bestanden['doen_' + huis + '.json'].tekst;
    od.zet('backups/doen_' + huis + '_backup_20261120.json', huisOud);
    od.zet('backups/doen_backup_20261120.json', od.bestanden['doen.json'].tekst);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'h2222', velden: { naam: 'Lamp' } }], huis)); await rust(2500);
    /* 1. Backups: eerst de bestanden, dan de datums van Huis, bekijken en terugzetten met Ongedaan maken. */
    d.getElementById('tab-instellingen').click(); await stil(50);
    await w.eval('backupsOpenen()'); await slaap(200);
    const best = () => [...d.querySelectorAll('.backupbestand')].map((r) => r.querySelector('.nm').textContent + '=' + r.querySelector('.tal').textContent).join('|');
    controle('Backups: eerst de bestanden met het aantal (mappenlijst en Map?, dan de mappen; vandaag maakte de app er zelf ook)', /^Mappenlijst en Map\?=\d+\|Huis=\d+\|Werk=\d+$/.test(best()), best());
    d.querySelector('.backupbestand[data-b="' + huis + '"]').click(); await stil(50);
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
    w.eval('backupSluiten()'); await stil(30);
    /* 2. Lokale backup: alle bestanden, ook een map die hier nog niet stond. */
    const dl = [];
    w.URL.createObjectURL = (b) => { const u = 'blob:' + dl.length; w.__blobs = Object.assign(w.__blobs || {}, { [u]: b }); return u; }; w.URL.revokeObjectURL = () => {};
    w.HTMLAnchorElement.prototype.click = function () { dl.push({ naam: this.download, blob: w.__blobs[this.href] }); };
    (w.__doen.kopieen.delete(werk), w.__doen.modellen.delete(werk));
    await w.eval('lokaalMaken()'); await stil(100);
    const json = dl[0] ? JSON.parse(await dl[0].blob.text()) : {}, csv = dl[1] ? await dl[1].blob.text() : '';
    controle('lokale backup: één JSON met doen.json en beide mappen (Werk eerst opgehaald), niets ontbreekt', !!json.bestanden && Object.keys(json.bestanden).sort().join() === ['doen.json', 'doen_' + huis + '.json', 'doen_' + werk + '.json'].sort().join() && json.ontbreken.length === 0, JSON.stringify(Object.keys(json.bestanden || {})));
    controle('CSV: kolommen map en lijst, alle mappen', /\nMap\?;;Actie;Los;/.test(csv) && /\nHuis;Tuin;Actie;Gras;/.test(csv) && /\nHuis;Lijst\?;Actie;Lamp;/.test(csv) && /\nWerk;Lijst\?;Actie;Offerte;/.test(csv), csv.slice(0, 300));
    const backupTekst = await dl[0].blob.text();
    /* 3. Offline zonder kopie van Werk: wat er is, met de oranje melding; ook in het bestand. */
    dl.length = 0; onLine(false); offline = true;
    (w.__doen.kopieen.delete(werk), w.__doen.modellen.delete(werk));
    await w.eval('lokaalMaken()'); await stil(100);
    const json2 = dl[0] ? JSON.parse(await dl[0].blob.text()) : {};
    controle('offline: Werk ontbreekt, oranje melding en vermeld in het bestand', json2.ontbreken && json2.ontbreken.join() === 'Werk' && /1 map ontbreekt/.test((d.getElementById('m-lokaal-ontbreekt') || {}).textContent || '') && !(d.getElementById('m-lokaal-ontbreekt').className.includes('info')));
    onLine(true); offline = false; w.eval("meldingWeg('m-lokaal-ontbreekt')"); await w.eval('kopieHalen(\'' + werk + '\')'); await rust(1000);
    /* 4. Uit bestand terugzetten: Alles of één bestand. */
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'w2222', velden: { naam: 'Notulen' } }], werk)); await rust(2500);
    w.eval('window.__b = ' + JSON.stringify(backupTekst));
    w.eval("lokaalTerugVragen('doen_lokaal_20261130_0600.json', 0, window.__b)"); await stil(30);
    const opties = () => [...d.querySelectorAll('#keuze .optie .nm')].map((x) => x.firstChild.textContent).join('|');
    controle('keuze: Alles, de mappenlijst, Huis, Werk', opties() === 'Alles|Mappenlijst en Map?|Huis|Werk', opties());
    [...d.querySelectorAll('#keuze .optie')].find((b) => /Werk/.test(b.textContent)).click(); await stil(30);
    controle('dan bevestigen: "Werk terugzetten?"', /Werk terugzetten\?/.test(d.getElementById('keuze').textContent));
    [...d.querySelectorAll('#keuze .bewerkknoppen .knop')].pop().click(); await rust(2500);
    controle('Werk teruggezet (zonder Notulen); Huis ongemoeid', items(werk) === 'Offerte' && items(huis) === 'Gras,Lamp', items(werk) + ' / ' + items(huis));
    /* 5. Offline terugzetten: oranje bevestiging, meteen in beeld, bij verbinding naar OneDrive. */
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'h3333', velden: { naam: 'Dakgoot' } }], huis)); await rust(2500);
    onLine(false); offline = true;
    /* Offline al iets in Huis gezet (nog niet verstuurd): blijft, want de backup gaat vooraan. */
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'h4444', velden: { naam: 'Kraan' } }], huis)); await stil(50);
    w.eval("lokaalTerugVragen('doen_lokaal_20261130_0600.json', 0, window.__b)"); await stil(30);
    [...d.querySelectorAll('#keuze .optie')].find((b) => /Huis/.test(b.textContent)).click(); await stil(30);
    const kz = d.getElementById('keuze'), ja = [...kz.querySelectorAll('.bewerkknoppen .knop')].pop();
    controle('offline: oranje bevestiging met de gevolgen', /Je bent offline/.test(kz.textContent) && ja.classList.contains('oranje'));
    ja.click(); await stil(100);
    controle('meteen in beeld: Huis zoals in de backup (Dakgoot weg), met Kraan die hier nog wachtte; melding blijft staan', Array.from(w.__doen.modelVan(huis).items.values()).map((x) => x.naam).sort().join() === 'Gras,Kraan,Lamp' && !!d.getElementById('m-terug-wacht'), Array.from(w.__doen.modelVan(huis).items.values()).map((x) => x.naam).sort().join());
    onLine(true); offline = false; w.__doen.planSync(0, true); await rust(3000);
    controle('bij verbinding: in OneDrive vervangen (met Kraan), de stand ervoor bewaard, melding weg', items(huis) === 'Gras,Kraan,Lamp' && /Dakgoot/.test((od.bestanden['doen_' + huis + '_voor_terugzetten.json'] || {}).tekst || '') && !d.getElementById('m-terug-wacht'), items(huis));
    /* 6. Alles terugzetten brengt een verwijderde map terug; een nieuwere map blijft. */
    const nieuw = await plus('Club');
    controle('nieuwe map, niet gekozen: zijn bestand staat meteen in OneDrive (30 nov)', !!od.bestanden['doen_' + nieuw + '.json'] && w.__doen.gekozen !== nieuw);
    await w.__doen.mapVerwijderen(werk); await stil(100);
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click();
    await slaap(7600); await rust(4000); await rust(3000);
    controle('(Werk is verwijderd)', !od.bestanden['doen_' + werk + '.json'] && !w.__doen.model.mappen.has(werk));
    /* Alleen Werk: bestand en regel terug. */
    w.eval("lokaalTerugVragen('doen_lokaal_20261130_0600.json', 0, window.__b)"); await stil(30);
    [...d.querySelectorAll('#keuze .optie')].find((b) => /Werk/.test(b.textContent)).click(); await stil(30);
    [...d.querySelectorAll('#keuze .bewerkknoppen .knop')].pop().click(); await rust(3000); await rust(3000);
    controle('alleen Werk terugzetten: de verwijderde map is terug (bestand en in de lijst)', w.__doen.model.mappen.has(werk) && !!od.bestanden['doen_' + werk + '.json'] && JSON.parse(od.bestanden['doen.json'].tekst).mappen[werk].naam === 'Werk');
    w.eval("lokaalTerugVragen('doen_lokaal_20261130_0600.json', 0, window.__b)"); await stil(30);
    [...d.querySelectorAll('#keuze .optie')].find((b) => /Alles/.test(b.textContent)).click(); await stil(30);
    [...d.querySelectorAll('#keuze .bewerkknoppen .knop')].pop().click(); await rust(3000); await rust(3000);
    const mappen = w.__doen.mapLijst().map((c) => c.naam).sort().join();
    controle('Alles: Werk terug (bestand en in de lijst), Club (nieuwer dan de backup) blijft', mappen === 'Club,Huis,Werk' && !!od.bestanden['doen_' + werk + '.json'] && !!od.bestanden['doen_' + nieuw + '.json'], mappen);
    w.close(); vensters.length = 0;
  }

  /* 5z95. Review-besluiten 30 nov, punten 2–7: verplaatsen met wijziging elders, wijziging naar verplaatst item, dubbele
     mapnaam, terugzetten met mijn wijzigingen, Leeg beginnen, map verwijderen vers. */
  if (deel('5z95 review-besluiten 30 nov: gegevens')) {
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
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
      B.__doen.handelen(B.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'o1111', velden: { naam: 'Offerte sturen' } }], werkB)); await stil(50);
      net.uit = false;
      const werkA = await plus(A, 'Werk');
      Object.defineProperty(B.navigator, 'onLine', { configurable: true, get: () => true }); B.__doen.planSync(0, true); await rust(4000);
      const c = JSON.parse(od.bestanden['doen.json'].tekst).mappen;
      controle('punt 4: twee keer offline "Werk": de tweede heet "Werk 2", het item staat in zijn bestand', c[werkA].naam === 'Werk' && c[werkB] && c[werkB].naam === 'Werk 2' && !!bestand(od, werkB).items.o1111, JSON.stringify(c));
      A.close(); B.close(); vensters.length = 0;
    }
    /* Punt 3: een wijziging aan een item dat elders naar een andere map ging, komt daar terecht. */
    {
      const od = onedrive('actie;Los\n'), net = offlineFetch(od);
      const w = await start(od); await rust(1500); const d = w.document;
      const huis = await plus(w, 'Huis'), werk = await plus(w, 'Werk');
      w.__doen.kiesMap(werk); await rust(2000); w.__doen.kiesMap(huis); await rust(2000);
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'k1111', velden: { naam: 'Kraan' } }], huis)); await rust(2500);
      net.uit = true; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'k1111', veld: 'notitie', oud: '', nieuw: 'pakking 15 mm' }], huis)); await stil(50);
      /* Elders: Kraan van Huis naar Werk. */
      const rec = bestand(od, huis).items.k1111;
      zetServer(od, huis, (j) => { delete j.items.k1111; });
      zetServer(od, werk, (j) => { j.items.k1111 = Object.assign({}, rec, { ontv: '2026-11-30T05:00' }); });
      net.uit = false; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
      w.__doen.planSync(0, true); await rust(4000); await rust(4000);
      controle('punt 3: de notitie staat in Werk; melding "staat nu in Werk"', bestand(od, werk).items.k1111.notitie === 'pakking 15 mm' && /Kraan staat nu in Werk; je wijziging is daar doorgevoerd/.test(d.getElementById('meldingen').textContent), JSON.stringify(bestand(od, werk).items.k1111) + ' ' + d.getElementById('meldingen').textContent);
      w.close(); vensters.length = 0;
    }
    /* Punt 2: verplaatsen terwijl elders de bron gewijzigd werd: die wijziging gaat mee. */
    {
      const od = onedrive('actie;Los\n'), net = offlineFetch(od);
      const w = await start(od); await rust(1500); const d = w.document;
      const huis = await plus(w, 'Huis'), werk = await plus(w, 'Werk');
      w.__doen.kiesMap(werk); await rust(2000); w.__doen.kiesMap(huis); await rust(2000);
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'f1111', velden: { naam: 'Offerte', notitie: 'versie 1' } }], huis)); await rust(2500);
      net.uit = true; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
      w.__doen.actieOpenen('f1111'); await stil(50); w.__doen.bewerkStand.map = werk; d.getElementById(opslaanId()).click(); await slaap(200);
      zetServer(od, huis, (j) => { j.items.f1111.notitie = 'versie 1, aangevuld op de laptop'; });
      net.uit = false; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
      w.__doen.planSync(0, true); await rust(4000); await rust(4000);
      const f = bestand(od, werk).items.f1111;
      controle('punt 2: in Werk staat de aangevulde notitie; weg uit Huis', !!f && f.notitie === 'versie 1, aangevuld op de laptop' && !bestand(od, huis).items.f1111, JSON.stringify(f));
      w.close(); vensters.length = 0;
    }
    /* Punt 7: verwijderen met een oude kopie: eerst vers, dus een wijziging van elders aan een item gaat mee. */
    {
      const od = onedrive('actie;Los\n');
      const w = await start(od); await rust(1500); const d = w.document;
      const werk = await plus(w, 'Werk');
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'q1111', velden: { naam: 'Offerte', notitie: 'oud' } }], werk)); await rust(2500);
      zetServer(od, werk, (j) => { j.items.q1111.notitie = 'nieuw van elders'; });
      await w.__doen.mapVerwijderen(werk); await stil(100);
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
      w.__doen.handelen([{ actie: 'zet', soort: 'map', b: '', id: huis, veld: 'kleur', oud: '', nieuw: 'groen' }, { actie: 'zet', soort: 'map', b: '', id: huis, veld: 'fav', oud: '', nieuw: '1' }]);
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'g1111', velden: { naam: 'Gras' } }], huis)); await rust(2500);
      w.__doen.kiesMap(huis); await rust(2000);
      net.uit = true; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'g1111', veld: 'notitie', oud: '', nieuw: 'kort' }], huis)); await stil(50);
      /* Elders verwijderd: Gras naar doen.json (nieuwere ontv), regel en bestand weg. */
      const c = JSON.parse(od.bestanden['doen.json'].tekst); delete c.mappen[huis]; c.items.g1111 = { naam: 'Gras', ontv: '2026-11-30T05:00' };
      od.zet('doen.json', JSON.stringify(c)); delete od.bestanden['doen_' + huis + '.json'];
      net.uit = false; Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
      w.__doen.planSync(0, true); await rust(4000);
      const knop = [...d.querySelectorAll('#meldingen .knop')].find((b) => /Terugzetten met mijn wijzigingen/.test(b.textContent));
      if (knop) knop.click(); await rust(4000); await rust(4000);
      const c2 = JSON.parse(od.bestanden['doen.json'].tekst);
      controle('punt 5: map terug met kleur en favoriet; Gras met "kort" in Huis, niet meer in Map?', !!knop && c2.mappen[huis] && c2.mappen[huis].kleur === 'groen' && c2.mappen[huis].fav === '1' && !c2.items.g1111 && bestand(od, huis).items.g1111 && bestand(od, huis).items.g1111.notitie === 'kort', JSON.stringify(c2));
      /* Punt 7: offline een map verwijderen met een kopie van meer dan een dag oud: kan niet. */
      Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
      w.__doen.kopieen.get(huis).tijd = Date.now() - 2 * 864e5;
      await w.__doen.mapVerwijderen(huis); await stil(50);
      controle('punt 7: offline met een oude kopie: niet verwijderen, melding', !d.getElementById('keuze') && /kan zonder verbinding niet verwijderd worden/.test(d.getElementById('meldingen').textContent) && w.__doen.model.mappen.has(huis));
      Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
      /* Punt 6: Leeg beginnen leegt alleen Map?; Huis blijft (ook in een nieuwe doen.json). */
      delete od.bestanden['doen.json']; w.__doen.planSync(0, true); await rust(3000);
      const lb = [...d.querySelectorAll('#m-weg button')].find((b) => b.textContent === 'Leeg beginnen');
      if (lb) lb.click(); await stil(30);
      [...d.querySelectorAll('#keuze .knop')].pop().click(); await stil(100); await rust(3000);
      const c3 = od.bestanden['doen.json'] ? JSON.parse(od.bestanden['doen.json'].tekst) : {};
      controle('punt 6: Leeg beginnen: nieuwe doen.json zonder Los, met Huis; Huis zelf ongemoeid', !!lb && c3.mappen && !!c3.mappen[huis] && !Object.values(c3.items || {}).some((x) => x.naam === 'Los') && !!bestand(od, huis).items.g1111, JSON.stringify(c3));
      w.close(); vensters.length = 0;
    }
  }
  if (deel('5zA4 terugzetten met mijn wijzigingen terwijl een verplaatsing wacht (review 30 nov middag, punt 4)')) {
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
    const od = onedrive('actie;Los\n');
    const echt = od.fetch; const P = { uit: false };
    const odP = { fetch: async (u, i) => { if (P.uit) throw new TypeError('Failed to fetch'); return echt(u, i); } };
    const L = await start(od, null, new (require('fake-indexeddb').IDBFactory)()); await rust(2000);
    const huis = await plus(L, 'Huis'), werk = await plus(L, 'Werk');
    L.__doen.kiesMap(huis); await rust(2000);
    L.__doen.handelen(L.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'x1111', velden: { naam: 'Kraan', notitie: 'n1' } }, { actie: 'nieuw', soort: 'item', id: 'y2222', velden: { naam: 'Gras' } }], huis)); await rust(2500);
    const T = await start(odP, null, new (require('fake-indexeddb').IDBFactory)()); await rust(2000);
    T.__doen.kiesMap(werk); await rust(2000); T.__doen.kiesMap(huis); await rust(2000);
    P.uit = true; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => false });
    T.__doen.actieOpenen('x1111'); await stil(50); T.__doen.bewerkStand.map = werk; T.document.getElementById(opslaanId()).click(); await slaap(300);
    await slaap(61000); /* een andere minuut */
    L.__doen.mapVerwijderen(huis); await rust(3000); await slaap(200);
    [...L.document.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(7600); await rust(4000); await rust(4000);
    P.uit = false; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => true }); T.__doen.planSync(0,true); await rust(4000); await rust(4000);
    const knop = [...T.document.querySelectorAll('#meldingen button')].find((b) => /Terugzetten met/.test(b.textContent));
    if (knop) { knop.click(); await rust(4000); await rust(4000); T.__doen.planSync(0,true); await rust(4000); L.__doen.planSync(0,true); await rust(4000); }
    const overal = Object.keys(od.bestanden).filter((n) => !/backup|voor_/.test(n)).filter((n) => Object.values(JSON.parse(od.bestanden[n].tekst).items || {}).some((x) => x.naam === 'Kraan'));
    controle('na Terugzetten met mijn wijzigingen staat Kraan nog ergens (precies één keer); Gras terug in Huis', !!knop && overal.length === 1 && Object.values(JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).items).some((x) => x.naam === 'Gras'), overal.join());
  }
  if (deel('5zA5 map terugzetten met een bezette naam: als "Huis 2" (review 30 nov middag, punt 5)')) {
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
    const od = onedrive('actie;Los\n');
    const echt = od.fetch; const P = { uit: false };
    const odP = { fetch: async (u, i) => { if (P.uit) throw new TypeError('Failed to fetch'); return echt(u, i); } };
    const L = await start(od, null, new (require('fake-indexeddb').IDBFactory)()); await rust(2000);
    const huis = await plus(L, 'Huis');
    L.__doen.kiesMap(huis); await rust(2000);
    L.__doen.handelen(L.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'x1111', velden: { naam: 'Kraan' } }], huis)); await rust(2500);
    const T = await start(odP, null, new (require('fake-indexeddb').IDBFactory)()); await rust(2000);
    T.__doen.kiesMap(huis); await rust(2000);
    P.uit = true; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => false });
    T.__doen.handelen(T.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'x1111', veld: 'notitie', oud: '', nieuw: 'lekt' }], huis)); await slaap(300);
    L.__doen.mapVerwijderen(huis); await rust(3000); await slaap(200);
    [...L.document.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(7600); await rust(4000); await rust(4000);
    const nieuwHuis = await plus(L, 'Huis');
    P.uit = false; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => true }); T.__doen.planSync(0,true); await rust(4000); await rust(4000);
    const knop = [...T.document.querySelectorAll('#meldingen button')].find((b) => /Terugzetten met/.test(b.textContent));
    if (knop) { knop.click(); await rust(4000); await rust(4000); }
    const c = JSON.parse(od.bestanden['doen.json'].tekst);
    const mappen = Object.entries(c.mappen).map(([id, m]) => id + '=' + m.naam).sort().join();
    controle('teruggezet als Huis 2 (eigen id, met zijn bestand), het nieuwe Huis blijft; met een melding', !!knop && c.mappen[huis] && c.mappen[huis].naam === 'Huis 2' && c.mappen[nieuwHuis].naam === 'Huis' && !!od.bestanden['doen_' + huis + '.json']
      && /teruggezet als\s*Huis 2/.test(T.document.getElementById('meldingen').textContent), mappen);
    controle('… met de wijziging van dit apparaat erin', JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).items.x1111.notitie === 'lekt');
  }
  if (deel('5zA6 map verwijderen met een onleesbare regel: niet eindeloos (review 30 nov middag, punt 6)')) {
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const huis = await plus(w, 'Huis');
    w.__doen.kiesMap(huis); await rust(2000);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'g1111', velden: { naam: 'Gras' } }], huis)); await rust(2500);
    /* 1. Op dit apparaat al zichtbaar onleesbaar: niet verwijderen, meteen zeggen. */
    { const j = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst); j.items.k9999 = { naam: 123 }; od.zet('doen_' + huis + '.json', JSON.stringify(j)); }
    await w.__doen.mapVerwijderen(huis); await rust(3000); await slaap(200);
    controle('onleesbare regel in de kopie: niet verwijderen, melding met Backups, geen vraag', !d.getElementById('keuze') && /niet kan lezen/.test(d.getElementById('meldingen').textContent) && !w.__doen.wachtrij.some((h) => h.actie === 'bestandWeg') && w.__doen.model.mappen.has(huis));
    [...d.querySelectorAll('#meldingen .melding')].forEach((m) => { const k = [...m.querySelectorAll('.knop')].find((b) => b.textContent === 'Sluiten'); if (k) k.click(); });
    /* 2. Pas bij het weggooien onleesbaar (elders net een kapotte regel): één keer, dan klaar. */
    { const j = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst); delete j.items.k9999; od.zet('doen_' + huis + '.json', JSON.stringify(j)); }
    w.__doen.planSync(0, true); await rust(3000);
    await w.__doen.mapVerwijderen(huis); await rust(3000); await slaap(200);
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await slaap(300);
    { const j = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst); j.items.k9999 = { naam: 123 }; od.zet('doen_' + huis + '.json', JSON.stringify(j)); }
    await slaap(7600); await rust(4000); await rust(4000);
    const n0 = od.verzoeken.length;
    w.__doen.planSync(0, true); await rust(4000); w.__doen.planSync(0, true); await rust(4000);
    const naar = od.verzoeken.slice(n0).filter((x) => /download\.test\//.test(x)).length;
    controle('bij het weggooien onleesbaar: niet weggegooid, één melding, niets meer in de wachtrij, geen downloads meer elke ronde', !!od.bestanden['doen_' + huis + '.json'] && /niet kan lezen/.test(d.getElementById('meldingen').textContent)
      && w.__doen.wachtrij.length === 0 && naar === 0 && JSON.parse(od.bestanden['doen.json'].tekst).items.g1111, w.__doen.wachtrij.length + ' ' + naar);
  }
  if (deel('5zA8 herhalende op twee apparaten afgevinkt: één keer in Gedaan en Archief (review 30 nov middag, punt 8)')) {
    const v = w0dag();
    function w0dag() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
    const od = onedrive('actie;Filter vervangen;datum=' + v + ';herhaal=maand\nactie;Bel\n');
    const echt = od.fetch; const P = { uit: false };
    const odP = { fetch: async (u, i) => { if (P.uit) throw new TypeError('Failed to fetch'); return echt(u, i); } };
    const L = await start(od, null, new (require('fake-indexeddb').IDBFactory)()); const T = await start(odP, null, new (require('fake-indexeddb').IDBFactory)()); await rust(3000);
    P.uit = true; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => false });
    const tik = async (w, naam) => { const id = w.__doen.acties.find((a) => a.naam === naam && a.open).id; w.document.querySelector('.actierij[data-id="' + id + '"] .rondje').click(); await slaap(2000); };
    await tik(T, 'Filter vervangen');
    await tik(L, 'Filter vervangen'); await rust(3000);
    P.uit = false; Object.defineProperty(T.navigator, 'onLine', { configurable: true, get: () => true }); T.__doen.planSync(0,true); await rust(4000);
    L.__doen.planSync(0,true); await rust(3000);
    const tekst = R(od.bestanden['doen.json'].tekst);
    const kopie = tekst.split('\n').filter((x) => /^actie;Filter vervangen;.*van=/.test(x)).length, gedaan = tekst.split('\n').filter((x) => /^archief;Filter vervangen/.test(x)).length;
    controle('één kopie in Gedaan, nog niets in Archief (1 dec); de datum één keer door', kopie === 1 && gedaan === 0 && L.__doen.acties.filter((a) => !a.open).length === 1, kopie + ' ' + gedaan);
    controle('in het logboek van het tweede apparaat: al afgevinkt', /al afgevinkt op een ander apparaat/.test(JSON.stringify(await T.__doen.kvGet('logboek'))));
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
    ['verkeerde opbouw', '{"versie": "' + FORMAAT + '", "items": []}', 'opbouw'], ['te groot', '{"versie": "' + FORMAAT + '"}', 'te groot (meer dan 20 MB)']]) {
    od = onedrive(null);
    od.bestanden['doen.json'] = { tekst, eTag: '"x1"', id: 'id-doen.json' };
    if (naam === 'te groot') od.bestanden['doen.json'].grootte = 20000001; // groter dan 20 MB volgens OneDrive: niet downloaden (13 dec)
    w = await start(od);
    await rust(800);
    const m = w.document.getElementById('m-bestand');
    controle(naam + ': melding en geen schrijfactie', !!m && m.textContent.includes(woord) && od.puts === 0, 'puts=' + od.puts + ' ' + (m && m.textContent));
    if (naam === 'te groot') { const uit = await w.eval("kvGet('map').then((m) => OPSLAG.inhoud(m, 'id-doen.json')).then(() => 'gelukt', (e) => e.message)");
      controle('te groot: ook als backup niet op te halen (Backups)', /te groot/.test(uit) && !od.verzoeken.some((v) => /download\.test/.test(v)), uit); }
    if (naam === 'te groot') controle('te groot: de inhoud is niet opgehaald', !od.verzoeken.some((v) => /download\.test/.test(v)), JSON.stringify(od.verzoeken.slice(-3)));
    if (naam === 'verkeerde opbouw') {
      w.__doen.planSync(0); await rust(800);
      const log = (await w.__doen.kvGet('logboek')) || [];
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
  /* 5zCT. Lokale backup terugzetten als OneDrive niet bereikbaar is (6 dec): op dit apparaat, met alle mappen (ook op
     een nieuw apparaat), alleen een melding; gaat naar OneDrive zodra dat weer werkt. */
  if (deel('5zCT lokale backup terug zonder OneDrive (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    const huis = w.__doen.mapLijst().find((c) => c.naam === 'Huis').id;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'g1111', velden: { naam: 'Gras' } }], huis)); await rust(2500);
    const json = JSON.stringify({ soort: 'doen-lokaal', versie: 1, gemaakt: new Date().toISOString(), ontbreken: [], bestanden: { 'doen.json': od.bestanden['doen.json'].tekst, ['doen_' + huis + '.json']: od.bestanden['doen_' + huis + '.json'].tekst } });
    const terug = async (w2) => { const d2 = w2.document; w2.eval('lokaalTerugVragen("doen_lokaal_20261206_1600.json", Date.now(), ' + JSON.stringify(json) + ')'); await stil(40);
      [...d2.querySelectorAll('#keuze .optie')].find((o) => /Alles/.test(o.textContent)).click(); await stil(40);
      const vraag = d2.getElementById('keuze').textContent;
      [...d2.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Terugzetten').click(); await rust(3000); return vraag; };
    const inHuis = (w2) => w2.eval("(modelVan('" + huis + "') || bouwMapModel('" + huis + "')).items.size");
    /* Bestaand apparaat, OneDrive geeft 503: op dit apparaat, melding; daarna (OneDrive terug) naar OneDrive. */
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'g2222', velden: { naam: 'Heg' } }], huis)); await rust(2500);
    const echt = od.fetch; od.fetch = async (u, i) => (/graph\.microsoft/.test(u) ? { ok: false, status: 503, json: async () => ({}), headers: { get: () => null } } : echt(u, i));
    await terug(w);
    const m1 = d.getElementById('meldingen').textContent;
    controle('OneDrive 503: de backup op dit apparaat (Huis weer 1 item), alleen een melding', /OneDrive is niet bereikbaar/.test(m1) && inHuis(w) === 1 && w.__doen.wachtrij.some((h) => h.actie === 'vervang'), [m1.slice(0, 80), inHuis(w)]);
    od.fetch = echt; w.__doen.planSync(0, true); await rust(4000);
    controle('OneDrive weer bereikbaar: de backup gaat naar OneDrive', !/Heg/.test(R(od.bestanden['doen_' + huis + '.json'].tekst)) && /Gras/.test(R(od.bestanden['doen_' + huis + '.json'].tekst)) && !w.__doen.wachtrij.length, R(od.bestanden['doen_' + huis + '.json'].tekst).slice(0, 120));
    w.close();
    /* Nieuw apparaat, niet aangemeld; en nieuw apparaat offline: alle mappen terug. */
    const w3 = await start(onedrive(null), { auth: null, map: null }); await rust(800);
    const vr3 = await terug(w3);
    controle('nieuw apparaat, niet aangemeld: de vraag zegt dat er geen map gekoppeld is; alle mappen terug (Huis met 1 item)', /geen OneDrive-map gekoppeld/.test(vr3) && w3.__doen.mapLijst().map((c) => c.naam).join() === 'Huis' && inHuis(w3) === 1, [vr3.slice(0, 80), w3.__doen.mapLijst().map((c) => c.naam).join(), inHuis(w3)]);
    w3.close();
    const w4 = await start(onedrive(null), { auth: null, map: null }); await rust(800);
    Object.defineProperty(w4.navigator, 'onLine', { get: () => false });
    await terug(w4);
    controle('nieuw apparaat, offline: ook de map die het nog niet kende (Huis met 1 item)', inHuis(w4) === 1, inHuis(w4));
    w4.close();
  }
  /* 5zD1. Terugzetten, elke stap (review technische schuld punt 12, 6 dec): de backup hoort bij dit bestand; geen oudere
     backup over een nieuwer formaat; eerst wachtende wijzigingen versturen; gelukt: de backup erin, de dagbackup en de
     stand van ervoor bewaard, vandaag niet opruimen, onthouden voor een tweede poging; zonder bewaren en met een botsing:
     niets teruggezet. */
  if (deel('5zD1 terugzetten stap voor stap (review 12)')) {
    const vandaag = datumTekstT(0).replace(/-/g, '');
    const od = onedrive('actie;Melk\n');
    const w = await start(od); await rust(2000);
    const B = J('actie;Melk\nactie;Kaas\n'), B2 = J('actie;Melk\nactie;Brood\n');
    const terug = async (tekst, bewaren, b) => w.eval('terugzetten(' + JSON.stringify(tekst) + ', ' + bewaren + (b ? ', ' + JSON.stringify(b) : '') + ')');
    const melding = () => (w.document.getElementById('m-terug') || {}).textContent || '';
    const voor = () => (od.bestanden['doen_voor_terugzetten.json'] || {}).tekst;
    let ok = await terug(B, true, 'zzzzz');
    controle('een backup van doen.json op de plek van een map: geweigerd', ok === false && /hoort bij een ander bestand/.test(melding()) && !voor(), melding());
    const echt = od.bestanden['doen.json'].tekst;
    od.zet('doen.json', '{"versie": "FFFFFFFF-FFFF"}');
    ok = await terug(B, true);
    controle('het huidige bestand is van een nieuwere versie: geweigerd, niets bewaard of geschreven', ok === false && /nieuwere versie van de app/.test(melding()) && !voor() && od.bestanden['doen.json'].tekst === '{"versie": "FFFFFFFF-FFFF"}', melding());
    od.zet('doen.json', echt); await rust(1500);
    ok = await w.eval("(() => { wachtrij.push(metKenmerk([{ actie: 'nieuw', soort: 'item', id: 'wq001', velden: { naam: 'Ei' } }])[0]); return terugzetten(" + JSON.stringify(B) + ", true); })()");
    controle('wachtende wijzigingen: eerst versturen, niets teruggezet', ok === false && /nog wijzigingen klaar/.test(melding()) && !voor(), melding());
    await rust(2500);
    const voorTekst = od.bestanden['doen.json'].tekst;
    /* De dagbackup van vandaag is er al (de ronde van Ei): weg, zodat terugzetten hem zelf maakt. */
    delete od.bestanden['backups/doen_backup_' + vandaag + '.json']; await w.__doen.kvSet('backupDag', {});
    ok = await terug(B, true); await stil(50);
    const t1 = R(od.bestanden['doen.json'].tekst), inst = JSON.parse(od.bestanden['doen.json'].tekst).instellingen || {};
    controle('gelukt: de backup erin, de stand van ervoor bewaard, de dagbackup van vandaag, vandaag niet opruimen, onthouden',
      ok === true && /^actie;Kaas$/m.test(t1) && voor() === voorTekst && !!od.bestanden['backups/doen_backup_' + vandaag + '.json'] && inst.opruimen && inst.opruimen.tot === datumTekstT(0)
      && w.eval("terugzetten.vorige.has('')"), [ok, t1, !!voor(), inst.opruimen && inst.opruimen.tot]);
    ok = await terug(B2, true); await stil(50);
    controle('meteen nog een backup terug (niets zelf gewijzigd): de stand van vóór de eerste poging blijft bewaard', ok === true && /^actie;Brood$/m.test(R(od.bestanden['doen.json'].tekst)) && voor() === voorTekst);
    const voorBots = od.bestanden['doen.json'].tekst;
    od.botsBijVolgendePut = (t) => t.replace('Brood', 'Brood en kaas');
    ok = await terug(B, false); await stil(50);
    controle('intussen gewijzigd (If-Match): niets teruggezet, de wijziging van de ander blijft, melding', ok === false && /net gewijzigd/.test(melding()) && !/^actie;Kaas$/m.test(R(od.bestanden['doen.json'].tekst)) && /Brood en kaas/.test(R(od.bestanden['doen.json'].tekst)), melding());
    await rust(1500);
    /* Na de onafhankelijke review (6 dec): ook de overige weigeringen. */
    ok = await terug('{"versie": "kapot', true);
    controle('een backup die niet te lezen is: geweigerd', ok === false && /niet te lezen/.test(melding()), melding());
    ok = await w.eval("(() => { sync.bezig = true; const p = terugzetten(" + JSON.stringify(B) + ", true); sync.bezig = false; return p; })()");
    controle('tijdens een synchronisatie: even geduld, niets gedaan', ok === false && /Even geduld/.test(melding()), melding());
    w.eval('terugzetten.vorige.clear()');
    const rustig = async () => { for (let i = 0; i < 40 && w.eval('sync.bezig'); i++) await slaap(100); };
    await rust(1500); await rustig();
    let voorNu = od.bestanden['doen.json'].tekst;
    od.weigerPut = (n) => n === 'doen_voor_terugzetten.json';
    ok = await terug(B, true); await stil(50);
    controle('de stand van ervoor kan niet worden bewaard: niets teruggezet (niet geschreven)', ok === false && /kon niet worden bewaard/.test(melding()) && od.bestanden['doen.json'].tekst === voorNu, [ok, melding()]);
    od.weigerPut = (n) => n === 'doen.json';
    await rustig(); voorNu = od.bestanden['doen.json'].tekst;
    ok = await terug(B, false); await stil(50);
    controle('schrijven mislukt (serverfout): niet gelukt, met de code', ok === false && /^.*Terugzetten niet gelukt \(/.test(melding()) && od.bestanden['doen.json'].tekst === voorNu, melding());
    od.weigerPut = null;
    await rustig(); od.netwerkFout = 1;
    ok = await terug(B, false); await stil(50);
    controle('een fout onderweg: niet gelukt, en de app synchroniseert daarna weer (niet bezig)', ok === false && /niet gelukt|Geen toegang|verbinding/i.test(melding()) && !w.eval('sync.bezig'), melding());
    w.close();
  }
};
