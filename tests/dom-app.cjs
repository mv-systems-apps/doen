'use strict';
/* DOM-tests: Instellingen, logboek, laptopmodus, openen met en app-brede zaken. Draaien via doen-dom.cjs (DEEL=<nummer of woord> werkt zoals altijd). */
const { opslaanId, maakMap, html, vensters, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, kopMenu, kiesMapNaam, J, R, FORMAAT, archiefOpen, archiveer, zetKeuze , titelbalkVink , instStand, instKies, instOpties } = require('./hulp-dom.cjs');

module.exports = async () => {
  /* 5zG7. Vaste klok in de tests (18 dec, review punt 23): het venster en de tests zien dezelfde dag, om 12:00
     (met DATUM=jjjj-mm-dd een andere dag); zo valt middernacht nooit midden in een test. */
  if (deel('5zG7 vaste klok in de tests (18 dec)')) {
    const w = await start(onedrive('')); await rust(600);
    const u = w.eval('new Date().getHours()'), dag = w.eval('datumTekst(new Date())');
    controle('het venster staat op 12 uur (de tijd loopt door) en op dezelfde dag als de tests', u === 12 && dag === datumTekstT(0), u + ' ' + dag);
    if (process.env.DATUM) controle('… en op de gekozen dag', dag === process.env.DATUM, dag);
    w.close();
  }
  if (deel('5k Toestand bovenaan Instellingen en het logboek.')) {
    const odA = onedrive('actie;Schilder bellen\n');
    const wA = await start(odA);
    await slaap(900);
    const dA = wA.document;
    dA.getElementById('tab-instellingen').click(); await stil(50);
    controle('toestand: Bijgewerkt hh:mm (zonder om, 4 dec), knop Nu synchroniseren', dA.getElementById('syncWoord').textContent === 'Bijgewerkt' && /^\d{2}:\d{2}$/.test(dA.getElementById('syncSub').textContent) && dA.getElementById('btnSyncNu').textContent === 'Nu synchroniseren',
      dA.getElementById('syncWoord').textContent + ' / ' + dA.getElementById('syncSub').textContent);
    wA.eval("sync.offline = true; wachtrij.push({}, {}, {}); tekenWolk();"); await stil(50);
    controle('toestand: Offline in oranje met wachtende wijzigingen', dA.getElementById('syncWoord').textContent === 'Offline' && /^3 wijzigingen wachten · laatst bijgewerkt \d{2}:\d{2}$/.test(dA.getElementById('syncSub').textContent) && dA.getElementById('syncToestand').classList.contains('warn'),
      dA.getElementById('syncSub').textContent);
    wA.eval("wachtrij.length = 0; sync.offline = false; sync.aanmelden = true; tekenWolk();"); await stil(50);
    controle('toestand: opnieuw aanmelden wordt de knop', dA.getElementById('btnSyncNu').textContent === 'Opnieuw aanmelden');
    wA.eval("sync.aanmelden = false; tekenWolk();");
    await wA.eval("logboek(['Eerste regel', 'Tweede <b>regel</b>'])");
    dA.getElementById('tab-doen').click(); dA.getElementById('tab-instellingen').click(); await stil(50);
    controle('logboek: aantal bij de regel onder Gegevens', dA.getElementById('logboekAantal').textContent === '2');
    dA.getElementById('naarLogboek').click(); await stil(50);
    const regels = [...dA.querySelectorAll('#backupScherm .logregel')];
    controle('logboek: nieuwste eerst, met "vandaag hh:mm", als tekst', regels.length === 2 && /Tweede <b>regel<\/b>$/.test(regels[0].textContent) && !regels[0].querySelector('b') && /^vandaag \d{2}:\d{2}/.test(regels[0].querySelector('.tijd').textContent),
      regels.map((r) => r.textContent).join(' | '));
    dA.querySelector('#backupScherm .terug').click(); await stil(50);
  }

  /* 5z1e. Logboek: aantal regels (per telefoon) 25 (standaard), 50, 100; kop "Regels" met alleen het getal (review punt 8). */
  if (deel('5z1e logboek: aantal regels')) {
    const odG = onedrive('actie;Schilder bellen\n');
    const regels = Array.from({ length: 40 }, (_, i) => '2026-11-2' + (i % 7) + ' 10:' + String(i).padStart(2, '0') + ' · regel ' + i);
    const wG = await start(odG, { logboek: regels, logboekRegels: 50 }); await rust(800); const dG = wG.document;
    dG.getElementById('tab-instellingen').click(); await stil(30);
    const veld = () => dG.getElementById('logboekRegels').textContent;
    dG.getElementById('logboekRegels').click(); await stil(20);
    const opties = [...dG.querySelectorAll('#keuze .optie')].map((b) => b.textContent + (b.classList.contains('actief') ? '*' : '')).join();
    controle('logboek: keuzeveld "50 regels" (bewaard); paneel 25, 50, 100 regels', veld() === '50 regels' && opties === '25 regels,50 regels*,100 regels', veld() + ' | ' + opties);
    dG.querySelector('#keuze .optie').click(); await stil(30);
    const k = dG.getElementById('keuze');
    controle('logboek: minder dan er nu zijn: eerst vragen', !!k && /15 oudste regels uit het logboek verwijderen\?/.test(k.textContent), k && k.textContent);
    [...k.querySelectorAll('.knop')].find((b) => b.textContent === 'Verwijderen').click(); await stil(50);
    const over = (await wG.__doen.kvGet('logboek')) || [];
    controle('logboek: de oudste weg, 25 over; keuze bewaard per telefoon', over.length === 25 && over[0].endsWith('regel 15') && veld() === '25 regels' && (await wG.__doen.kvGet('logboekRegels')) === 25, over.length + ' ' + veld());
    wG.eval('logboekOpenen()'); await stil(50);
    const kop = dG.querySelector('#backupScherm .kopbalk');
    { const waar = [...dG.querySelectorAll('#scherm-instellingen .pertel')].map((x) => (x.closest('.kopbalk') ? 'kop:' + x.closest('.kopbalk').querySelector('h2').textContent : 'regel:' + x.closest('.label').textContent.trim())).join();
      controle('per telefoon: telefoontje bij Lijsten, Notities (13 dec), Weergave (3 dec), Menu\'s (16 dec), Vegen (6 dec), Lokale backup en beide Logboek-regels (met tekst voor de schermlezer)', waar === 'kop:Lijsten,kop:Notities,kop:Weergave,kop:Menu\'s,kop:Vegen,regel:Logboek,kop:Lokale backup,regel:Logboek' && [...dG.querySelectorAll('.pertel')].every((x) => x.getAttribute('aria-label') === 'geldt alleen op dit apparaat'), waar); }
    controle('logboek: kop "Regels" met alleen het getal', kop.querySelector('h3').textContent === 'Regels' && kop.querySelector('.tal').textContent === '25', kop.textContent);
    wG.close();
  }

  if (deel('5zB6 review 3 dec: twee logboekregels tegelijk: allebei bewaard')) {
    const od = onedrive('');
    const w = await start(od); await rust(800);
    await w.eval("Promise.all([logboek(['Regel een']), logboek(['Regel twee'])])"); await stil(50);
    const r = await w.__doen.kvGet('logboek').then((x) => (x || []).join('|'));
    controle('logboek: twee aanroepen tegelijk, beide regels staan erin', /Regel een/.test(r) && /Regel twee/.test(r), r);
    /* Archief-venster: de naam is een tekstvak dat meegroeit, zonder regeleinden. */
    await w.eval("handelen([{ actie: 'nieuw', soort: 'item', id: 'q0001', velden: { naam: 'Gieter', klaar: '2026-11-30T10:00' } }])"); archiveer(w, "acties.filter((a) => a.id === 'q0001')"); await stil(50);
    w.__doen.gedaanOpenen('archief'); await stil(50); await archiefOpen(w.document);
    [...w.document.querySelectorAll('#gedaanScherm .gedaanrij')].find((x) => /Gieter/.test(x.textContent)).click(); await stil(50);
    w.document.querySelector('#keuze .lsbewerk').click(); await stil(30); // gearchiveerd: eerst het leesvenster (8 dec)
    const n = w.document.getElementById('lzNaam'); n.value = 'Gieter\nvullen'; n.dispatchEvent(new w.Event('input')); await stil(10);
    controle('Archief-venster: de naam is een tekstvak; een regeleinde wordt een spatie', n.tagName === 'TEXTAREA' && n.value === 'Gieter vullen', n.tagName + ' ' + JSON.stringify(n.value));
    w.close();
  }

  if (deel('5z35 deelschermen: tabblad eronder en scrollpositie')) {
    const nu = new Date(); const tijd = datumTekstT(0) + 'T09:00';
    const odS = onedrive('actie;Afval;herhaal=week;datum=' + datumTekstT(3) + '\nactie;Bellen\n' +
      'archief;Bellen;tijd=' + tijd + '\n');
    const wS = await start(odS); await rust(1500); const dS = wS.document;
    const midden = dS.getElementById('midden');
    dS.getElementById('tab-doen').click(); await stil(30);
    (wS.__doen.lijstenStand.filter = 'alles', wS.__doen.tekenLijsten());
    midden.scrollTop = 150;
    const aid = wS.__doen.acties.find((a) => a.naam === 'Afval').id;
    [...dS.querySelectorAll('#doenLijst .actierij')].find((r) => r.textContent.includes('Afval')).querySelector('.nm').click(); await stil(30);
    controle('actie-editor open: in de laag, Doen verborgen, balk Opslaan', !dS.getElementById('actieScherm').hidden && midden.classList.contains('indeel') && dS.getElementById('balk-doen').hidden && !dS.getElementById('balk-actie').hidden && midden.scrollTop === 0);
    const lijstVoor = dS.getElementById('doenLijst').innerHTML;
    const j = JSON.parse(odS.bestanden['doen.json'].tekst); j.items.nwx01 = { naam: 'Ramen lappen' }; odS.zet('doen.json', JSON.stringify(j));
    wS.__doen.planSync(0); await rust(2500);
    controle('sync met de editor open: Doen eronder niet hertekend', wS.__doen.acties.some((a) => a.naam === 'Ramen lappen') && dS.getElementById('doenLijst').innerHTML === lijstVoor && !/Ramen lappen/.test(dS.getElementById('doenLijst').textContent));
    dS.getElementById('actieDicht').click(); await stil(30);
    controle('editor dicht: Doen bijgewerkt, zelfde scrollpositie, balk Doen terug', /Ramen lappen/.test(dS.getElementById('doenLijst').textContent) && midden.scrollTop === 150 &&
      !midden.classList.contains('indeel') && dS.getElementById('deel').hidden && !dS.getElementById('balk-doen').hidden && dS.getElementById('balk-actie').hidden, midden.scrollTop);
    /* Historie */
    midden.scrollTop = 120;
    dS.getElementById('tab-gedaan').click(); await stil(30); await archiefOpen(dS);
    controle('Archief (tabblad, 4 dec) open: balk zoeken, Doen-balk weg, bovenaan', !dS.getElementById('scherm-gedaan').hidden && !dS.getElementById('balk-gedaan').hidden && dS.getElementById('balk-doen').hidden && midden.scrollTop === 0);
    const doenVoor = dS.getElementById('doenLijst').innerHTML;
    const j2 = JSON.parse(odS.bestanden['doen.json'].tekst); j2.items.nwx02 = { naam: 'Gras maaien' }; odS.zet('doen.json', JSON.stringify(j2));
    wS.__doen.planSync(0); await rust(2500);
    controle('sync met het Archief open: Lijsten (verborgen) niet hertekend', wS.__doen.acties.some((a) => a.naam === 'Gras maaien') && dS.getElementById('doenLijst').innerHTML === doenVoor);
    dS.getElementById('tab-doen').click(); await stil(30);
    controle('naar Lijsten: bijgewerkt', /Gras maaien/.test(dS.getElementById('doenLijst').textContent));
    controle('naar Lijsten: balk Doen terug, zoekbalk weg, Archief leeg (zoals een ander tabblad: bovenaan)', !dS.getElementById('balk-doen').hidden && dS.getElementById('balk-gedaan').hidden && dS.getElementById('gedaanScherm').innerHTML === '');
    /* Historie open en dan een ander tabblad: alles dicht, nieuw tabblad bovenaan */
    dS.getElementById('tab-doen').click(); await stil(30);
    dS.getElementById('tab-gedaan').click(); await stil(30); await archiefOpen(dS);
    dS.getElementById('tab-instellingen').click(); await stil(30);
    controle('Historie open, ander tabblad: laag dicht, geen balk', dS.getElementById('deel').hidden && !midden.classList.contains('indeel') && !dS.getElementById('scherm-instellingen').hidden &&
      dS.getElementById('balk-gedaan').hidden && dS.getElementById('balk-doen').hidden && midden.scrollTop === 0);
    wS.close();
  }
  if (deel('5z75 app-brede review: focus terug, herladen, lege backup (review)')) {
    const od5 = onedrive('actie;Bellen\nactie;Mailen\n');
    const w5 = await start(od5); await rust(1500); const d5 = w5.document;
    d5.getElementById('tab-doen').click(); await stil(30);
    const rij = [...d5.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === 'Mailen');
    rij.querySelector('.tekstknop').focus(); rij.querySelector('.tekstknop').click(); await stil(30);
    d5.getElementById('actieDicht').click(); await stil(30);
    const f = d5.activeElement, fr = f && f.closest && f.closest('[data-id]');
    controle('bewerkscherm dicht: de focus terug op de regel (niet op body)', !!fr && fr.dataset.id === rij.dataset.id, f && f.tagName);
    w5.__doen.actieOpenen(w5.__doen.acties.find((a) => a.naam === 'Bellen').id); await stil(30);
    d5.getElementById('actieNaam').value = 'Bellen!'; d5.getElementById('actieNaam').dispatchEvent(new w5.Event('input')); await stil(10);
    let herladen = 0; w5.eval('herlaadMetWachtendeWorker = () => { window.__herladen = (window.__herladen || 0) + 1; }');
    await w5.eval('herlaadVoorUpdate()'); await stil(30); herladen = w5.eval('window.__herladen || 0');
    controle('herladen met een gewijzigd bewerkscherm: eerst opslaan of weggooien (niets weg)', herladen === 0 && /Sla eerst je wijziging op/.test((d5.getElementById('m-herladen') || {}).textContent || ''));
    w5.close();
    const od6 = onedrive(null);
    const w6 = await start(od6); await rust(800);
    w6.close();
    const od7 = onedrive('actie;Schilder bellen\n');
    const w7b = await start(od7); await rust(1500);
    od7.zet('doen.json', '{"versie": "FFFFFFFF-FFFF"}');
    const dl = () => od7.verzoeken.filter((v) => v.startsWith('GET https://download.test/')).length;
    w7b.__doen.planSync(0); await rust(1500); const n1 = dl();
    w7b.__doen.planSync(0); await rust(1500); w7b.__doen.planSync(0); await rust(1500);
    controle('nieuwer of onleesbaar bestand: niet elke ronde opnieuw downloaden; Nu synchroniseren wel (review)', n1 >= 1 && dl() === n1 && (w7b.document.getElementById('btnSyncNu').click(), true), n1 + '/' + dl());
    await rust(1500);
    controle('… na Nu synchroniseren één keer opnieuw', dl() === n1 + 1, n1 + '/' + dl());
    w7b.close();
    const w6b = await start(onedrive(null)); await rust(800);
    w6b.eval('lokaalMaken()'); await stil(30);
    controle('lokale backup van een lege lijst: niet gemaakt, met melding', /geen backup gemaakt/.test((w6b.document.getElementById('m-lokaal-klaar') || {}).textContent || '') && w6b.__doen.lokaal.laatst === 0);
    w6b.close();
  }

  /* 5z96. Review-besluiten 30 nov, UI: verplaatsmelding, mapscherm vers, alleen inlezen wat veranderde, Map?/Lijst?,
     rondje leisteen, mapregel met twee knoppen. */
  if (deel('5z96 review-besluiten 30 nov: UI')) {
    const od = onedrive('actie;Los\n');
    const echt = od.fetch; let uit = false;
    od.fetch = async (u, i) => { if (uit) throw new TypeError('Failed to fetch'); return echt(u, i); };
    const w = await start(od); await rust(1500); const d = w.document;
    const onLine = (x) => Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => x });
    const plus = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
    const bestand = (b) => JSON.parse(od.bestanden['doen_' + b + '.json'].tekst);
    const zetServer = (b, f) => { const j = bestand(b); f(j); od.zet('doen_' + b + '.json', JSON.stringify(j)); };
    const huis = await plus('Huis'), werk = await plus('Werk');
    w.__doen.kiesMap(werk); await rust(2000); w.__doen.kiesMap(huis); await rust(2000);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'k1111', velden: { naam: 'Kraan' } }], huis)); await rust(2500);
    /* Mapregel: het icoon en de naam zijn twee knoppen, de regel zelf niet. */
    d.getElementById('tab-mappen').click(); await stil(30);
    const rw = d.querySelector('#mapLijst .maprij[data-id="' + werk + '"]');
    controle('mapregel: naam (kiezen) en pijltje (openen) als twee knoppen (3 dec); de regel zelf geen knop; Map? grijs', !rw.getAttribute('role') && rw.querySelector('button.mapknop') && rw.querySelector('button.nm').getAttribute('aria-label') === 'Werk' && rw.querySelector('button.naar').getAttribute('aria-label') === 'Werk openen' && d.querySelector('#mapLijst .maprij.zonder button.nm').classList.contains('grijs') && d.querySelector('#mapLijst .maprij.zonder .nm').textContent === 'Map?');
    d.getElementById('tab-doen').click(); await stil(30);
    /* Punt 16: niets veranderd in Werk: zijn model wordt niet opnieuw ingelezen. */
    const voor = w.eval("(window.__m = modelVan('" + werk + "'), 1)");
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'h2222', velden: { naam: 'Lamp' } }], huis)); w.eval('bouwModel()');
    controle('punt 16: een wijziging in Huis leest Werk niet opnieuw in (zelfde model)', voor === 1 && w.eval("window.__m === modelVan('" + werk + "')") && w.__doen.modelVan(huis).items.has('h2222'));
    await rust(2500);
    /* Punt 13: verplaatst, maar in Werk bestond die naam intussen al: eigen melding, blijft in Huis. */
    uit = true; onLine(false);
    w.__doen.actieOpenen('k1111'); await stil(50); w.__doen.bewerkStand.map = werk; d.getElementById(opslaanId()).click(); await slaap(200);
    zetServer(werk, (j) => { j.items.z9999 = { naam: 'Kraan' }; });
    uit = false; onLine(true); w.__doen.planSync(0, true); await rust(4000); await rust(3000);
    controle('punt 13: "Kraan niet verplaatst: in Werk bestond die naam al. Hij staat nog in Huis."', /Kraan niet verplaatst: in Werk bestond die naam al\. Hij staat nog in Huis\./.test(d.getElementById('meldingen').textContent) && !!bestand(huis).items.k1111 && !/Niet doorgevoerd/.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    /* Punt 14: het mapscherm van een niet-gekozen map met een oude kopie haalt hem vers op. */
    zetServer(werk, (j) => { j.lijsten = (j.lijsten || []).concat([{ id: 'l7777', naam: 'Offertes' }]); });
    w.__doen.kopieen.get(werk).tijd = Date.now() - 5 * 60000;
    d.getElementById('tab-mappen').click(); await stil(30);
    w.__doen.mapOpenen(werk);
    const eerst = [...d.querySelectorAll('#mapScherm .maprij .nm')].map((x) => x.textContent).join();
    await rust(3000); await slaap(300);
    const daarna = [...d.querySelectorAll('#mapScherm .maprij .nm')].map((x) => x.textContent).join();
    controle('punt 14: mapscherm toont eerst de kopie, daarna vers (met Offertes)', !/Offertes/.test(eerst) && /Offertes/.test(daarna), eerst + ' → ' + daarna);
    w.__doen.mapSluiten();
    /* Punt 10: het afgevinkte rondje is leisteen. */
    controle('punt 10: afgevinkt rondje leisteen (#334E68)', /fill="#334E68"/.test(w.eval('RONDJE.vol')) && !/14B3BF/.test(w.eval('RONDJE.vol')));
    w.close(); vensters.length = 0;
  }

  /* 5z97. Openen met (30 nov, per apparaat): laatst gekozen, Map? of een vaste map. */
  if (deel('5z97 openen met')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    let w = await start(od, null, idb); await rust(1500); let d = w.document;
    const plus = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
    const huis = await plus('Huis'), werk = await plus('Werk');
    w.__doen.kiesMap(huis); await rust(2000);
    d.getElementById('tab-instellingen').click(); await stil(30);
    controle('Instellingen: "Openen met" staat op Laatste', d.querySelector('#openMet span').textContent === 'Laatste');
    d.getElementById('openMet').click(); await stil(30);
    const opties = [...d.querySelectorAll('#keuze .optie .nm')].map((x) => x.textContent).join();
    controle('keuzes: Laatste, dan de mappen; Map? alleen zolang er geen mappen zijn (8 dec)', opties === 'Laatste,Huis,Werk', opties);
    [...d.querySelectorAll('#keuze .optie')].find((b) => /Werk/.test(b.textContent)).click(); await stil(50);
    controle('gekozen: Werk in de regel', d.querySelector('#openMet span').textContent === 'Werk');
    w.close(); vensters.length = 0;
    w = await start(od, null, idb); await rust(2000); d = w.document;
    controle('opnieuw starten: opent met Werk (de laatst gekozen was Huis)', w.__doen.gekozen === werk && d.getElementById('kopNaam').textContent === 'Werk');
    w.__doen.kiesMap(huis); await rust(1500);
    await zetKeuze(w, 'openMet', '-'); await stil(50);
    w.close(); vensters.length = 0;
    w = await start(od, null, idb); await rust(2000); d = w.document;
    controle('Openen met Map? terwijl er mappen zijn (8 dec): vervalt, weer de laatst gekozen (Huis) en de instelling op Laatste', w.__doen.gekozen === huis && (await w.__doen.kvGet('openMet')) === '', [w.__doen.gekozen, await w.__doen.kvGet('openMet')]);
    w.__doen.kiesMap(huis); await stil(50); d.getElementById('tab-mappen').click(); await stil(30);
    d.getElementById('kopMap').click(); await stil(50);
    controle('tik op "Doen" (Mappen): naar Lijsten in de laatste map (niet de startmap; 30 nov avond)', !d.getElementById('scherm-doen').hidden && w.__doen.gekozen === huis);
    await zetKeuze(w, 'openMet', werk); await stil(50);
    await w.__doen.mapVerwijderen(werk); await stil(100);
    const ja = [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen'); if (ja) ja.click();
    await slaap(7600); await rust(4000); await rust(3000);
    w.__doen.kiesMap(huis); await rust(1500);
    w.close(); vensters.length = 0;
    w = await start(od, null, idb); await rust(2000); d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(30);
    controle('vaste map verwijderd: weer de laatst gekozen (Huis), instelling terug op Laatste', w.__doen.gekozen === huis && d.querySelector('#openMet span').textContent === 'Laatste' && w.eval('openMet') === '');
    w.close(); vensters.length = 0;
  }
  /* 5z9l. Weergave (4 dec; Laptopmodus opgesplitst): Tabbalk (standaard aan), Archief in de titelbalk, Knoppen zonder bijschrift,
     Bijschrift naast het icoon (grijs als Knoppen zonder bijschrift aan staat), Inzoomen; per apparaat bewaard. */
  if (deel('5z9l weergave: het keuzeveld Titelbalk met vinkjes, knoppen zonder bijschrift (18 dec)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const sw = (id) => d.getElementById(id), aan = (id) => sw(id).getAttribute('aria-checked') === 'true';
    const rijen = () => [...sw('swCompact').closest('.kaart').querySelectorAll('.rij .label')].map((x) => x.textContent).join('|');
    const tl = () => [...d.querySelectorAll('#titelbalkLijst .sleeprij')], stand = () => tl().map((r) => r.querySelector('.label').textContent + (r.querySelector('.schakel').getAttribute('aria-checked') === 'true' ? '*' : '')).join();
    controle('Weergave: Knoppen zonder bijschrift, Inzoomen, Donker; de Titelbalk staat er niet meer (19 dec: bij de Menu\'s); geen Tabbalk, Sorteren, Bijschrift naast of Rijen per keer', rijen() === 'Knoppen zonder bijschrift|Inzoomen|Donker' && !sw('titelbalkKeuze') && !sw('swTabbalk') && !sw('swNaast') && !sw('perKeer') && !sw('swTitelKlap'), rijen());
    d.getElementById('tab-instellingen').click(); await stil(30);
    controle('Menu\'s › Titelbalk (19 dec): bovenaan het blok, vóór Menu in Lijsten; per knop een icoon, een schakelaar en een greep; de standaardvolgorde, alles uit; Smal venster alleen waar het kan',
      d.getElementById('titelbalkLijst').closest('.blok').dataset.klap === 'menus' && !!(d.getElementById('titelbalkLijst').compareDocumentPosition(d.getElementById('menuIconenLijst')) & 4) && d.getElementById('titelbalkLijst').previousElementSibling.textContent === 'Titelbalk'
      && stand() === 'Licht / donker,Per lijst / Eén lijst,Inklappen,Gedaan' && tl().every((r) => !!r.querySelector('.mbic svg') && r.querySelector('.schakel').getAttribute('role') === 'switch' && r.querySelector('.schakel').getAttribute('aria-label') === r.querySelector('.label').textContent && !!r.querySelector('.greep'))
      && w.getComputedStyle(d.querySelector('nav')).display !== 'none' && !d.body.classList.contains('titelgedaan'), stand());
    await titelbalkVink(w, 'gedaan');
    controle('een schakelaar: aan; Gedaan staat in de titelbalk en is bewaard', stand() === 'Licht / donker,Per lijst / Eén lijst,Inklappen,Gedaan*' && d.body.classList.contains('titelgedaan') && (await w.__doen.kvGet('titelArchief')) === '1', stand());
    await titelbalkVink(w, 'donker');
    controle('Licht / donker aan: de knop staat in de titelbalk', /^Licht \/ donker\*/.test(stand()) && !d.getElementById('kopDonker').hidden && (await w.__doen.kvGet('titelDonker')) === '1', stand());
    await titelbalkVink(w, 'donker');
    controle('nog een tik: weer uit (en bewaard)', d.getElementById('kopDonker').hidden && (await w.__doen.kvGet('titelDonker')) === '' && stand() === 'Licht / donker,Per lijst / Eén lijst,Inklappen,Gedaan*', stand());
    w.eval('smalKan = () => true; weergaveToepassen()');
    controle('waar het kan (laptop, geïnstalleerd) ook Smal venster, op zijn plek', stand() === 'Licht / donker,Smal venster,Per lijst / Eén lijst,Inklappen,Gedaan*', stand());
    w.eval('smalKan = () => false; weergaveToepassen()');
    sw('swCompact').click(); await stil(30);
    controle('Knoppen zonder bijschrift aan', aan('swCompact') && d.body.classList.contains('compact'));
    w.close(); vensters.length = 0;
    const w2 = await start(od, { tabbalk: '0', naast: '1' }, idb); await rust(1500); const d2 = w2.document;
    controle('onthouden op dit apparaat (na opnieuw openen); oude standen van Tabbalk en Bijschrift naast tellen niet', d2.body.classList.contains('titelgedaan') && d2.body.classList.contains('compact') && !d2.body.classList.contains('naast') && w2.getComputedStyle(d2.querySelector('nav')).display !== 'none' && d2.querySelector('#titelbalkLijst .sleeprij[data-id="gedaan"] .schakel').getAttribute('aria-checked') === 'true');
  }
  if (deel('5zBC Instellingen: Weergave (laptopmodus, knoppen, inzoomen); toevoegen met 📥 of + en Ctrl+Enter')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(30);
    const blokVan = (id) => d.getElementById(id).closest('.blok').querySelector('h2').textContent;
    controle('kop Weergave met Knoppen zonder bijschrift en Inzoomen; de Titelbalk onder Menu\'s', blokVan('titelbalkLijst') === 'Menu\'s' && blokVan('swCompact') === 'Weergave' && blokVan('swZoom') === 'Weergave');
    const vp = () => d.querySelector('meta[name="viewport"]').getAttribute('content');
    controle('inzoomen standaard uit', d.getElementById('swZoom').getAttribute('aria-checked') === 'false' && /maximum-scale=1/.test(vp()), vp());
    d.getElementById('swZoom').click(); await stil(30);
    { const e = new w.WheelEvent('wheel', { ctrlKey: true, cancelable: true }); w.dispatchEvent(e);
      controle('inzoomen aan: ctrl+wiel en knijpen op het touchpad worden niet tegengehouden', !e.defaultPrevented && d.documentElement.classList.contains('zoom')); }
    controle('inzoomen aan: geen maximum meer, bewaard per apparaat', d.getElementById('swZoom').getAttribute('aria-checked') === 'true' && !/maximum-scale/.test(vp()) && w.eval('inzoomen') === true, vp());
    controle('geen instelling Nieuw item meer (direct of bewerken kies je met 📥 of +)', !d.getElementById('nieuwItem'));
    d.getElementById('tab-doen').click(); await stil(30);
    const vak = d.getElementById('doenTekst'), inbox = d.getElementById('doenInbox'), plus = d.getElementById('doenPlus'), uit = (k) => k.classList.contains('uit') && k.getAttribute('aria-disabled') === 'true';
    const typ = async (t) => { vak.value = t; vak.dispatchEvent(new w.Event('input')); await stil(40); };
    await typ('');
    controle('Lijsten: links van de + de knop 📥; met een leeg vak allebei gewoon aan (niet grijs)', plus.previousElementSibling === inbox && !!inbox.querySelector('svg') && !uit(inbox) && !uit(plus));
    for (const [t, grijs] of [['*', true], ['Brood', false], ['', false]]) { vak.value = t; vak.dispatchEvent(new w.Event('input')); await stil(10);
      controle('vak "' + t + '": 📥 en + ' + (grijs ? 'grijs (zoekteken, niets toe te voegen)' : 'gewoon aan'), uit(inbox) === grijs && uit(plus) === grijs); }
    inbox.click(); await stil(20);
    controle('leeg vak: een tik op 📥 zet de cursor in het vak en voegt niets toe', d.activeElement === vak && w.__doen.acties.length === 0);
    { const n0 = w.__doen.acties.length; plus.click(); await stil(60);
      controle('leeg vak: een tik op + voegt niets toe, opent niets en zet de cursor in het vak', w.__doen.acties.length === n0 && d.getElementById('actieScherm').hidden && d.activeElement === vak); }
    await typ('Dakgoot'); const aan = !uit(inbox) && !uit(plus); inbox.click(); await stil(80);
    controle('📥: meteen in Nieuw, geen bewerkscherm', aan && w.__doen.acties.some((a) => a.naam === 'Dakgoot' && a.inbox) && d.getElementById('actieScherm').hidden);
    await typ('Regenpijp'); plus.click(); await stil(80);
    controle('+: toegevoegd (in Nieuw) en meteen het bewerkscherm', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Regenpijp' && w.__doen.acties.some((a) => a.naam === 'Regenpijp' && a.inbox));
    d.getElementById('actieDicht').click(); await stil(30);
    controle('sluiten zonder opslaan: de actie blijft in Nieuw', w.__doen.acties.some((a) => a.naam === 'Regenpijp' && a.inbox) && d.getElementById('actieScherm').hidden);
    const toets = (o) => vak.dispatchEvent(new w.KeyboardEvent('keydown', Object.assign({ key: 'Enter', bubbles: true, cancelable: true }, o)));
    await typ('Schuur verven'); toets({}); await stil(80);
    controle('Enter, niets gevonden: toevoegen zoals 📥 (geen bewerkscherm)', w.__doen.acties.some((a) => a.naam === 'Schuur verven' && a.inbox) && d.getElementById('actieScherm').hidden);
    await typ('Hek schuren'); toets({ ctrlKey: true }); await stil(80);
    controle('Ctrl+Enter: toevoegen en bewerken zoals +', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Hek schuren');
    d.getElementById('actieDicht').click(); await stil(30);
    await typ('Dakgoot'); toets({ ctrlKey: true }); await stil(80);
    controle('Ctrl+Enter op een naam die al bestaat: die actie openen, geen tweede', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Dakgoot' && w.__doen.acties.filter((a) => a.naam === 'Dakgoot').length === 1);
    d.getElementById('actieDicht').click(); await stil(30);
    d.getElementById('kopMap').click(); await stil(30); const mv = d.getElementById('mapTekst'); mv.value = 'Huis'; mv.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    const huis = w.__doen.mapLijst().find((c) => c.naam === 'Huis').id;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }], huis)); await rust(2500);
    (w.__doen.toonScherm('mappen'), w.__doen.mapOpenen(huis), w.__doen.lijstOpenen('l1111')); await stil(50);
    mv.value = 'Snoeien'; mv.dispatchEvent(new w.Event('input')); await stil(30);
    mv.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true })); await stil(60);
    { const k = [...d.querySelectorAll('#tagLijst .tagoptie')].find((b) => b.dataset.soort === 'actie'); if (k) k.click(); await stil(80); }
    controle('lijstscherm: Ctrl+Enter voegt toe in Tuin en opent het bewerkscherm', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Snoeien' && [...w.__doen.modelVan(huis).items.values()].some((r) => r.naam === 'Snoeien' && r.lijst === 'l1111'));
    d.getElementById('actieDicht').click(); await stil(30);
    mv.value = 'Wieden'; mv.dispatchEvent(new w.Event('input')); await stil(30);
    mv.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true })); await stil(40);
    w.eval('tagLijst.hidden = true'); d.getElementById('mapPlus').dispatchEvent(new w.Event('pointerdown', { bubbles: true })); w.eval("mapHier('actie')"); await stil(80);
    controle('lijstscherm: Ctrl+Enter en daarna toch met de muis op +: direct, geen bewerkscherm', d.getElementById('actieScherm').hidden && [...w.__doen.modelVan(huis).items.values()].some((r) => r.naam === 'Wieden'));
    mv.value = 'Harken'; mv.dispatchEvent(new w.Event('input')); w.eval("mapHier('actie')"); await stil(80);
    controle('lijstscherm: de + voegt direct toe (geen bewerkscherm)', d.getElementById('actieScherm').hidden && [...w.__doen.modelVan(huis).items.values()].some((r) => r.naam === 'Harken'));
    w.__doen.toonScherm('doen'); await stil(40);
    await typ('@Huis Tuinslang'); plus.click(); await stil(120);
    controle('Lijsten: @Huis met +: toegevoegd in Huis en meteen het bewerkscherm', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Tuinslang' && [...w.__doen.modelVan(huis).items.values()].some((r) => r.naam === 'Tuinslang'));
    w.close();
  }
  if (deel('5zBF onverwachte fouten in het logboek, hooguit vijf (3 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800);
    for (let i = 1; i <= 7; i++) w.dispatchEvent(new w.ErrorEvent('error', { message: 'Testfout ' + i, lineno: 12 }));
    await stil(100);
    const r = await w.__doen.kvGet('logboek').then((x) => (x || []).filter((l) => /Onverwachte fout/.test(l)));
    controle('een onverwachte fout komt als regel in het logboek (met het regelnummer), hooguit vijf', r.length === 5 && /Onverwachte fout: Testfout 1 \(regel 12\)/.test(r[0]), JSON.stringify(r));
    w.close();
  }
  if (deel('5zBH zoekvelden onderin zijn zoekvelden (buiten automatisch invullen van Chrome) (3 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    controle('alle zoekvelden (Lijsten, Mappen, Archief, Welke lijst?; 7 dec): type search, zonder automatisch aanvullen', ['doenTekst', 'mapTekst', 'gedaanZoek'].every((id) => d.getElementById(id).type === 'search' && d.getElementById(id).getAttribute('autocomplete') === 'off') && /<input id="lzZoek" type="search"/.test(html));
    w.close();
  }
  /* 5zBI. Weergave: de schakelaars Knoppen zonder vlak, Filters zonder vlak en Velden zonder rand zijn weg; de keuze
     is vast (knoppen en filters zonder vlak, velden met rand). */
  if (deel('5zBI weergave: geen schakelaars voor vlak en rand meer, oude keuzes opgeruimd')) {
    const od = onedrive('');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    let w = await start(od, null, idb); await rust(800); let d = w.document;
    controle('geen schakelaars meer in Instellingen', !d.getElementById('swVlak') && !d.getElementById('swFilter') && !d.getElementById('swRand') && !/zonder vlak|zonder rand/i.test(d.getElementById('scherm-instellingen').textContent));
    /* Bewaarde waarden van toen werden tot 5 dec bij het starten opgeruimd; die opruiming is weg (review techniek punt 16). */
    w.close(); vensters.length = 0;
  }

  /* 5zBL. Een tijdelijke melding haalt na 6 s alleen zichzelf weg, niet een nieuwere met dezelfde naam (4 dec). */
  if (deel('5zBL tijdelijke melding haalt een nieuwere met dezelfde naam niet weg')) {
    const w = await start(onedrive('')); await rust(800); const d = w.document;
    const zes = w.eval('ONGEDAAN');
    w.eval("melding('m-lokaal', 'Backup opgeslagen.', [], 'info'); meldingTijdelijk('m-lokaal')");
    await slaap(zes / 2);
    w.eval("melding('m-lokaal', 'Backup mislukt.', [], 'fout')");
    await slaap(zes / 2 + 400);
    const el = d.getElementById('m-lokaal');
    controle('na 6 s staat de nieuwere (fout)melding er nog', !!el && /mislukt/.test(el.textContent));
    w.eval("meldingTijdelijk('m-lokaal')"); await slaap(zes + 400);
    controle('een tijdelijke melding zelf gaat na 6 s wel weg', !d.getElementById('m-lokaal'));
  }

  /* 5zBN. Alle korte en lange datumvormen (4 dec): exact gelijk aan wat de app vóór het opruimen van het knippen en de regex
     achteraf liet zien (tests/datumvormen.json, vastgelegd met de code van 071). SCHRIJF_DATUMVORMEN=1 legt opnieuw vast.
     12 dec (196) opnieuw vastgelegd: een dag heeft in het datumveld (wt) en in de regel (dr, nieuw) het aantal dagen ervoor;
     nagegaan dat verder niets veranderde. */
  if (deel('5zBN datumvormen: alle vormen ongewijzigd')) {
    const w = await start(onedrive('')); await rust(800);
    const uit = w.eval(`(() => {
      const r = {};
      for (const v of ['2026-12-04', '2026-12-28', '2027-01-02', '2026-03-30']) {
        relDagen = { tot: Infinity, m: new Map([[verschuif(v, -1, 'dag'), 'gisteren'], [v, 'vandaag'], [verschuif(v, 1, 'dag'), 'morgen']]) }; // gisteren/vandaag/morgen bij v, niet bij vandaag
        const j = +v.slice(0, 4), ds = [];
        for (let i = -9; i <= 9; i++) ds.push(verschuif(v, i, 'dag'));
        ds.push(verschuif(v, 40, 'dag'), verschuif(v, -40, 'dag'), (j + 1) + '-01-15', (j - 1) + '-06-30', (j + 1) + '-02-28');
        const wk = weekVan(v); for (let i = -2; i <= 6; i++) ds.push(verschuif(wk, i, 'week'));
        ds.push((j + 1) + '-W01', (j + 1) + '-W20', (j - 1) + '-W52', '2026-W53', '2026-W49', '2027-W05');
        const mnd = v.slice(0, 7); for (let i = -2; i <= 14; i++) ds.push(verschuif(mnd, i, 'maand'));
        for (let i = -1; i <= 5; i++) ds.push(verschuif(j + '-K' + (Math.floor((+v.slice(5, 7) - 1) / 3) + 1), i, 'kwartaal'));
        ds.push(String(j), String(j + 1), String(j - 1));
        for (const d of ds) {
          if (!periodeSoort(d)) continue;
          const x = { pk: periodeTekst(d, v), pl: periodeTekst(d, v, true), rk: periodeRegel(d, v), rl: periodeRegel(d, v, true), wt: wanneerTreden(d, v) };
          if (periodeSoort(d) === 'week') x.wb = weekBereik(d);
          if (periodeSoort(d) === 'dag') { x.dt = dagTekst(d + 'T10:00', periodeTekst(d, v)); x.dtl = dagTekst(d + 'T10:00', periodeTekst(d, v, true), true); x.dr = dagRegel(d, v); }
          r[v + ' ' + d] = x;
        }
      }
      relDagen = { tot: 0, m: new Map() };
      return JSON.stringify(r, null, 0);
    })()`);
    const pad = require('path').join(__dirname, 'datumvormen.json');
    if (process.env.SCHRIJF_DATUMVORMEN) require('fs').writeFileSync(pad, JSON.stringify(JSON.parse(uit), null, 1) + '\n');
    const vast = JSON.parse(require('fs').readFileSync(pad, 'utf8')), nu = JSON.parse(uit);
    const anders = Object.keys(vast).filter((k) => JSON.stringify(vast[k]) !== JSON.stringify(nu[k]));
    controle('alle datumvormen exact zoals vastgelegd (' + Object.keys(vast).length + ' gevallen)', Object.keys(vast).length > 200 && !anders.length && Object.keys(nu).length === Object.keys(vast).length, anders.slice(0, 3).map((k) => k + ': ' + JSON.stringify(nu[k])).join(' | '));
    w.close();
  }

  /* 5zBS. Terug op Lijsten (4 dec): eerst "Doen sluiten?" (Ja/Nee); nog eens terug of Nee: blijven. Andere tabbladen: terug naar
     Lijsten, zonder vraag. Laptopstand: het archiefdoosje in de titelbalk wisselt tussen Archief en Lijsten. */
  if (deel('5zBS terug op Lijsten vraagt Doen sluiten; archiefknop in de titelbalk')) {
    const w = await start(onedrive('actie;Bellen\n')); await rust(800); const d = w.document;
    const vraag = () => { const k = d.getElementById('keuze'); return k && /Doen afsluiten\?/.test(k.textContent) ? k : null; };
    controle('bij het starten: Lijsten, geen vraag', !d.getElementById('scherm-doen').hidden && !vraag());
    w.history.back(); await slaap(150);
    const k = vraag();
    controle('terug op Lijsten: titel "Doen" vet en "afsluiten?" (4 dec)', !!vraag() && vraag().querySelector('.kop h3 strong').textContent === 'Doen' && vraag().querySelector('.kop h3').textContent === 'Doen afsluiten?');
    /* 10 dec: de vraag staat op de eerste stap (geen onderste laag, geen eigen stap), zodat nog eens terug de app echt
       sluit (Android sluit alleen op de echte terugknop). Op de telefoon geen Ja; met een muis wel. */
    controle('terug op Lijsten: Doen afsluiten? met alleen Nee (gevuld, met de focus); geen Gedaan meer (18 dec), geen Ja op de telefoon', !!k && [...k.querySelectorAll('.bewerkknoppen .knop')].map((b) => b.textContent).join() === 'Nee' && !k.querySelector('.knop.rood')
      && !k.querySelector('.bewerkknoppen .knop').classList.contains('tweede') && d.activeElement === k.querySelector('.bewerkknoppen .knop'));
    controle('de vraag staat op de eerste stap: geen onderste laag, het venster zonder eigen stap, geen lagen (10 dec)', w.eval('basisLaag') === null && !k.laag && w.eval('lagen.size') === 0 && !(w.history.state && w.history.state.doenLaag));
    const lengte = w.history.length;
    w.history.back(); await slaap(150);
    controle('nog eens terug: de app doet zelf niets meer (de terugknop sluit hem); geen nieuwe stap (10 dec)', !!vraag() && w.eval('lagen.size') === 0 && w.history.length === lengte);
    vraag().querySelector('.bewerkknoppen .knop').click(); await stil(50);
    controle('Nee: blijven, de onderste laag terug; de vraag komt de volgende keer weer', !vraag() && !d.getElementById('scherm-doen').hidden && !!w.eval('basisLaag') && w.eval('lagen.size') === 1);
    w.history.back(); await slaap(150);
    vraag().querySelector('.kruis').click(); await stil(50);
    controle('het kruisje: blijven, de onderste laag terug', !vraag() && !!w.eval('basisLaag'));
    w.history.back(); await slaap(150);
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await stil(50);
    controle('Escape: de vraag dicht zonder stap terug (de app niet uit), de onderste laag terug', !vraag() && !!w.eval('basisLaag') && !d.getElementById('scherm-doen').hidden);
    d.getElementById('tab-gedaan').click(); await stil(30);
    w.history.back(); await slaap(150);
    controle('terug in Gedaan: naar Lijsten, zonder vraag', !d.getElementById('scherm-doen').hidden && !vraag());
    d.getElementById('tab-mappen').click(); await stil(30);
    w.history.back(); await slaap(150);
    controle('op Mappen: terug gaat naar Lijsten, zonder vraag', !d.getElementById('scherm-doen').hidden && !vraag());
    d.getElementById('tab-gedaan').click(); await stil(30); await archiefOpen(d);
    w.history.back(); await slaap(150);
    controle('in Archief: terug gaat naar Lijsten, zonder vraag', !d.getElementById('scherm-doen').hidden && !vraag());
    w.history.back(); await slaap(150);
    vraag().querySelector('.bewerkknoppen .knop').click(); await stil(50);
    w.eval('metMuis = () => true');
    w.history.back(); await slaap(150);
    const kj = vraag(), kn = [...kj.querySelectorAll('.bewerkknoppen .knop')];
    controle('met een muis (laptop): Nee (gevuld) | Ja (licht)', kn.map((b) => b.textContent).join() === 'Nee,Ja' && !kn[0].classList.contains('tweede') && kn[1].classList.contains('tweede'));
    kn[1].click(); await stil(50);
    controle('Ja: de vraag dicht en de onderste laag blijft weg (de app stapt verder terug, dus uit)', !vraag() && w.eval('basisLaag') === null && w.eval('lagen.size') === 0);
    w.close();
    const w2 = await start(onedrive('actie;Bellen\n')); await rust(800); const d2 = w2.document;
    controle('standaard: geen archiefknop in de titelbalk', w2.getComputedStyle(d2.getElementById('kopGedaan')).display === 'none');
    await zetKeuze(w2, 'titelArchief', '1');
    const ka = d2.getElementById('kopGedaan');
    controle('Gedaan in de titelbalk: het doosje in de titelbalk', w2.getComputedStyle(ka).display !== 'none' && ka.getAttribute('aria-label') === 'Gedaan' && ka.getAttribute('aria-pressed') === 'false');
    ka.click(); await stil(40);
    controle('tik: het Archief, de knop ingedrukt', !d2.getElementById('scherm-gedaan').hidden && ka.getAttribute('aria-pressed') === 'true');
    controle('leeg Gedaan: "Niets gedaan" (zonder nog, 4 dec)', (d2.querySelector('#gedaanScherm .leegregel') || {}).textContent === 'Niets gedaan');
    ka.click(); await stil(40);
    controle('nog een tik: terug naar Lijsten', !d2.getElementById('scherm-doen').hidden && ka.getAttribute('aria-pressed') === 'false');
    /* Mappen: het archiefdoosje rechts in de kop Huidig (4 dec; ook zonder map) */
    await zetKeuze(w2, 'titelArchief', ''); d2.getElementById('tab-mappen').click(); await stil(40);
    const hk = [...d2.querySelectorAll('#mapLijst .kopbalk')].find((k) => /Huidig/.test(k.textContent));
    controle('Mappen: in de kop Huidig rechts het doosje naar Gedaan', !!hk && !!hk.querySelector('.naararchief') && hk.lastElementChild.classList.contains('naararchief') && hk.querySelector('.naararchief').getAttribute('aria-label') === 'Gedaan');
    hk.querySelector('.naararchief').click(); await stil(40);
    controle('tik op het doosje: het tabblad Gedaan', !d2.getElementById('scherm-gedaan').hidden && d2.getElementById('tab-gedaan').getAttribute('aria-current') === 'page');
    w2.close();
  }

  /* 5zCO. Instellingen: elk blok klapt in en uit (6 dec), per apparaat onthouden, standaard dicht; in de kop van
     Synchroniseren alles in- of uitklappen. */
  if (deel('5zCO instellingen inklappen (6 dec)')) {
    const od = onedrive('actie;Los\n'), idb = new (require('fake-indexeddb').IDBFactory)();
    let w = await start(od, true, idb); await rust(800); let d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(40);
    const blokken = () => [...d.querySelectorAll('#scherm-instellingen .blok[data-klap]')];
    const open = () => blokken().filter((b) => !b.querySelector('.kaart').hidden).map((b) => b.dataset.klap).join();
    const ak = () => d.getElementById('instAllesKlappen');
    controle('standaard alles dicht (10 blokken, Synchroniseren ook; 13 dec: Notities erbij; 16 dec: Menu\'s); alles klappen in de kop van Synchroniseren', blokken().length === 10 && open() === '' && !!ak() && ak().closest('.blok').dataset.klap === 'sync' && ak().getAttribute('aria-label') === 'Alles openklappen', [blokken().length, open()]);
    const kop = (k) => d.querySelector('#scherm-instellingen .blok[data-klap="' + k + '"] > .kopbalk');
    kop('weergave').querySelector('h2').click(); await stil(30);
    const pijl = kop('weergave').querySelector('.klappijl');
    controle('tik op de kop: Weergave open, pijltje aria-expanded; bewaard', open() === 'weergave' && pijl.getAttribute('aria-expanded') === 'true' && JSON.stringify(await w.__doen.kvGet('instOpen')) === '["weergave"]', [open(), pijl.getAttribute('aria-expanded')]);
    pijl.click(); await stil(30);
    controle('tik op het pijltje: weer dicht', open() === '', open());
    ak().click(); await stil(30);
    const allesOpen = open(), lab = ak().getAttribute('aria-label');
    ak().click(); await stil(30);
    controle('alles klappen: alles open (dan "Alles dichtklappen"), nog eens: alles dicht', allesOpen === 'sync,lijsten,notities,weergave,menus,vegen,bewaren,lokaal,gegevens,app' && lab === 'Alles dichtklappen' && open() === '', [allesOpen, lab, open()]);
    kop('bewaren').click(); await stil(30); w.close();
    w = await start(od, true, idb); await rust(800); d = w.document;
    controle('per apparaat onthouden: na opnieuw starten staat Bewaren open', open() === 'bewaren', open());
    w.close();
  }
  /* 5zD6. Per lijst / Eén lijst in de titelbalk (7 dec; Weergave, per apparaat, standaard uit): links van het Gedaan-doosje,
     het icoon toont de huidige stand, een tik wisselt; alleen op Lijsten met een map. */
  if (deel('5zD6 Per lijst / Eén lijst in de titelbalk (7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    d.getElementById('tab-doen').click(); await stil(30);
    const k = d.getElementById('kopIndeling'), zien = () => !k.hidden && w.getComputedStyle(k).display !== 'none';
    controle('standaard uit: geen knop', !zien());
    d.getElementById('tab-instellingen').click(); await stil(30);
    await titelbalkVink(w, 'indeling'); await stil(30);
    controle('Titelbalk: Per lijst / Eén lijst aan (per apparaat bewaard); op Instellingen staat de knop er, grijs en niet te bedienen (19 dec)', (await w.__doen.kvGet('titelIndeling')) === '1' && zien() && k.disabled && !!k.querySelector('svg') && +w.getComputedStyle(k).opacity < 0.5, [zien(), k.disabled].join());
    d.getElementById('tab-doen').click(); await stil(30);
    const ic = () => k.querySelector('svg') ? k.querySelector('svg').outerHTML : '';
    const perLijst = ic();
    const ICL = w.eval("icoon('LIJST_IC', { kleur: KLEUR.wit })"), ICP = w.eval("icoon('PLAT_IC', { kleur: KLEUR.wit })");
    controle('Lijsten: de knop staat links van Inklappen (17 dec; 18 dec geen sorteerknop meer), is te bedienen en toont Per lijst (het icoon van Per lijst uit het sorteermenu)', k.innerHTML === ICL && zien() && !k.disabled && k.nextElementSibling === d.getElementById('kopKlap') && d.getElementById('kopKlap').nextElementSibling === d.getElementById('kopGedaan') && k.getAttribute('aria-pressed') === 'false' && !w.__doen.platLijst);
    k.click(); await stil(30);
    controle('een tik: Eén lijst, het icoon toont dat; bewaard (18 dec: de laatste keuze blijft)', k.innerHTML === ICP && w.__doen.platLijst && k.getAttribute('aria-pressed') === 'true' && ic() !== perLijst && (await w.__doen.kvGet('platLijst')) === '1');
    k.click(); await stil(30);
    controle('nog een tik: weer Per lijst', !w.__doen.platLijst && k.getAttribute('aria-pressed') === 'false' && ic() === perLijst);
    d.getElementById('tab-gedaan').click(); await stil(30);
    const p0 = w.__doen.platLijst; k.click(); await stil(30);
    controle('in Gedaan: de knop blijft staan, grijs; een tik doet niets', zien() && k.disabled && w.__doen.platLijst === p0);
    d.getElementById('tab-doen').click(); await stil(30);
    controle('terug op Lijsten: weer te bedienen', zien() && !k.disabled);
    w.__doen.kiesMap(''); await rust(300);
    controle('zonder map (Map?) niets te kiezen: grijs', zien() && k.disabled);
    w.close();
  }
  /* 5zD7. Licht/donker: een knop in de titelbalk (instelling) en Weergave in het menu zetten een tijdelijke stand
     (Licht, Donker, Volg instelling) over de instelling heen. */
  if (deel('5zD7 licht en donker wisselen (7 dec)')) {
    const od = onedrive('actie;Melk\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    const k = d.getElementById('kopDonker'), donker = () => d.documentElement.classList.contains('donker');
    controle('standaard geen knop in de titelbalk', k.hidden);
    await zetKeuze(w, 'titelDonker', '1'); await stil(20);
    const lab = () => k.getAttribute('aria-label');
    controle('instelling aan: de knop toont Volg instelling (de halve cirkel), links van Smal venster en Per lijst / Eén lijst', !k.hidden && lab() === 'Weergave: Volg instelling' && !!k.querySelector('circle') && !!k.querySelector('path[fill]') && k.nextElementSibling === d.getElementById('kopSmal') && d.getElementById('kopSmal').nextElementSibling === d.getElementById('kopIndeling') && !donker(), lab());
    const rond = []; for (let i = 0; i < 3; i++) { k.click(); await stil(30); rond.push(lab().replace('Weergave: ', '') + (donker() ? '/d' : '/l')); }
    controle('de knop gaat rond: eerst het andere uiterlijk (Donker), dan Licht, dan Volg instelling; de instelling blijft Uit', rond.join() === 'Donker/d,Licht/l,Volg instelling/l' && w.eval('donker.stand') === 'uit', rond.join());
    await kopMenu(w, d);
    const wr = d.querySelector('#sorteerMenu .weergaverij'), wk = (e) => wr && wr.querySelector('[data-wat="even:' + e + '"]');
    controle('menu: als laatste de regel Weergave (zonder zichtbare naam) met drie knopjes (Licht, Donker, Volg instelling), Volg instelling gekozen', !!wr && wr === d.getElementById('sorteerMenu').lastElementChild && wr.getAttribute('aria-label') === 'Weergave' && !wr.querySelector('.nm')
      && [...wr.querySelectorAll('button')].map((b) => b.getAttribute('aria-label')).join() === 'Licht,Donker,Volg instelling' && wk('').getAttribute('aria-checked') === 'true' && wk('donker').getAttribute('aria-checked') === 'false');
    wk('donker').click(); await stil(30);
    controle('Donker gekozen: donker, het menu blijft open, het kader op Donker, de knop in de titelbalk ook', donker() && !d.getElementById('sorteerMenu').hidden && wk('donker').getAttribute('aria-checked') === 'true' && wk('').getAttribute('aria-checked') === 'false' && lab() === 'Weergave: Donker');
    w.eval('titelMenuDicht()');
    controle('bewaard met de instelling (ook voor het kopscript)', (await w.__doen.kvGet('donker')).even === 'donker' && JSON.parse(w.localStorage.getItem('doen.donker')).e === 'donker');
    d.getElementById('tab-instellingen').click(); await stil(40);
    d.getElementById('donkerStand').click(); await stil(30);
    { const o = [...d.querySelectorAll('#keuze .optie')].find((b) => b.textContent.trim().startsWith('Aan')); if (o) o.click(); await stil(40); }
    controle('een stand kiezen in Instellingen: de tijdelijke stand vervalt (Aan, dus donker, Volg instelling)', w.eval('donker.stand') === 'aan' && w.eval('donker.even') === '' && donker() && lab() === 'Weergave: Volg instelling', w.eval('donker.stand') + ' ' + w.eval('donker.even'));
    k.click(); await stil(30);
    controle('met de instelling op Aan (donker): de eerste tik geeft Licht', !donker() && lab() === 'Weergave: Licht', lab());
    w.close();
  }
  /* 5zDF. Geen browsermenu bij de rechtermuisknop (8 dec): overal tegengehouden, behalve in een invoerveld en op een link. */
  if (deel('5zDF geen browsermenu bij de rechtermuisknop (8 dec)')) {
    const od = onedrive('actie;Melk\n');
    const w = await start(od); await rust(1200); const d = w.document;
    const rk = (el) => { const e = new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 }); el.dispatchEvent(e); return e.defaultPrevented; };
    d.getElementById('tab-instellingen').click(); await stil(40);
    const a = d.createElement('a'); a.href = 'https://example.org/'; a.textContent = 'x'; d.getElementById('midden').appendChild(a);
    const veld = d.getElementById('doenTekst');
    controle('rechtermuisknop op een telefoon (geen muis): tegengehouden op de pagina, een kaart in Instellingen, de tabbalk en een link; niet in het invoerveld (plakken, selecteren)',
      rk(d.body) && rk(d.querySelector('#scherm-instellingen .rij')) && rk(d.getElementById('tab-doen')) && rk(a) && !rk(veld), [rk(d.body), rk(a), rk(veld)].join());
    const mm = w.matchMedia; w.matchMedia = (q) => (/hover: hover/.test(q) ? { matches: true, addEventListener() {} } : mm.call(w, q));
    controle('met een muis (laptop): overal tegengehouden, ook in het invoerveld (8 dec: alleen de menu\'s van de app)', rk(d.body) && rk(a) && rk(veld), [rk(d.body), rk(a), rk(veld)].join());
    w.matchMedia = mm;
    /* De terugknop sluit eerst een open menu (8 dec): vergrootglas, titelbalk, regel; daarna pas het scherm eronder. */
    d.getElementById('tab-doen').click(); await stil(40);
    const terug = async () => { w.history.back(); await slaap(150); };
    d.getElementById('doenLinks').click(); await stil(40);
    const z1 = w.eval('!!zoekMenuOpen'); await terug();
    controle('terugknop met het vergrootglasmenu open: het menu dicht, Lijsten blijft voor, geen vraag', z1 && !w.eval('!!zoekMenuOpen') && !d.getElementById('scherm-doen').hidden && !d.getElementById('keuze'));
    d.querySelector('header').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 20 })); await stil(30);
    const t1 = !d.getElementById('sorteerMenu').hidden; await terug();
    controle('terugknop met het menu van de titelbalk open: het menu dicht', t1 && d.getElementById('sorteerMenu').hidden && !d.getElementById('keuze'));
    d.querySelector('.actierij .tekstknop').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 200 })); await stil(30);
    const r1 = !!d.querySelector('.rijmenu'); await terug();
    controle('terugknop met het menu van een regel open: het menu dicht', r1 && !d.querySelector('.rijmenu') && !d.getElementById('keuze'));
    d.getElementById('doenLinks').click(); await stil(40); d.getElementById('doenLinks').click(); await stil(40); d.getElementById('tab-mappen').click(); await stil(40); await terug();
    controle('menu met een tik gesloten, daarna terug: meteen het tabblad terug (geen dode stap die iets sluit)', !d.getElementById('scherm-doen').hidden, [...d.querySelectorAll('main > section')].filter((x) => !x.hidden).map((x) => x.id).join());
    await terug();
    controle('nog een keer terug: meteen de vraag Doen sluiten? (de stap van het gesloten menu wordt overgeslagen)', !!d.getElementById('keuze') && /sluiten/i.test(d.getElementById('keuze').textContent), (d.getElementById('keuze') || {}).textContent || 'geen venster');
    w.close();
  }
  /* 5zDG. Zonder map (8 dec): Map? staat in Mappen onderaan onder de kop "Zonder map", en alleen als er iets zonder map is
     (open, gedaan of gearchiveerd), er nog geen mappen zijn, of hij gekozen is (dan bovenaan onder Huidig). */
  if (deel('5zDG Zonder map: kop onderaan, alleen als er iets in staat (8 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    const blokken = () => [...d.querySelectorAll('#mapLijst .blok')].map((b) => (b.querySelector('h2') || b.querySelector('.kopnaam') || {}).textContent + (b.querySelector('.maprij.zonder') ? ':Map?' : '')).join();
    d.getElementById('tab-mappen').click(); await stil(40);
    const optiesMet = async () => { d.getElementById('tab-instellingen').click(); await stil(40); d.getElementById('openMet').click(); await stil(30); const o = [...d.querySelectorAll('#keuze .optie .nm')].map((x) => x.textContent).join(); w.__doen.sluitKeuze(); await stil(20); d.getElementById('tab-mappen').click(); await stil(40); return o; };
    controle('nog geen mappen: Map? is er (gekozen, onder Huidig) en Openen met biedt Map?', /Huidig:Map\?/.test(blokken()) && (await optiesMet()) === 'Laatste,Map?', blokken());
    const maak = (n) => maakMap(w, d, n);
    d.getElementById('tab-doen').click(); await stil(40);
    const huis = await maak('Huis'); d.getElementById('tab-mappen').click(); await stil(40);
    controle('een map gekozen en niets zonder map: geen Map? en geen kop', !d.querySelector('#mapLijst .maprij.zonder') && !/Zonder map/.test(blokken()) && w.__doen.zonderMapZichtbaar() === false, blokken());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'zm111', velden: { naam: 'Los ding' } }], '')); w.__doen.tekenMappen(); await stil(60);
    const b1 = blokken();
    controle('een open item zonder map: onderaan de kop Zonder map met Map?', b1.split(',').pop() === 'Zonder map:Map?' && !/Huidig:Map/.test(b1), b1);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'zm111', veld: 'klaar', oud: '', nieuw: '2026-12-01T10:00' }], '')); w.__doen.tekenMappen(); await stil(60);
    controle('alleen nog iets in Gedaan: Map? blijft (anders is het archief onbereikbaar)', blokken().split(',').pop() === 'Zonder map:Map?', blokken());
    d.querySelector('#mapLijst .maprij.zonder .nm').click(); await stil(60); d.getElementById('tab-mappen').click(); await stil(40);
    controle('Map? gekozen: bovenaan onder Huidig, geen kop Zonder map', /^Huidig:Map\?/.test(blokken()) && !/Zonder map/.test(blokken()), blokken());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'weg', soort: 'item', id: 'zm111' }], '')); w.__doen.tekenMappen(); await stil(60); w.__doen.tekenMappen(); await stil(20);
    controle('gekozen en leeg: blijft staan zolang je erin staat', /^Huidig:Map\?/.test(blokken()), blokken());
    w.__doen.kiesMap(huis); await stil(60); d.getElementById('tab-mappen').click(); await stil(40);
    controle('een andere map gekozen en niets meer zonder map: Map? weg', !d.querySelector('#mapLijst .maprij.zonder'), blokken());
    w.close();
  }
  /* 5zDJ. Smal venster (8 dec): alleen als geïnstalleerde app; menu van de titelbalk (met de sneltoets achter de naam), knop
     in de titelbalk (Weergave) en Alt+S; 80% van de schermhoogte en 360 px breed, nog een keer zet de vorige grootte terug.
     Alt+/ zet de focus in het zoekveld van het tabblad, de tekst geselecteerd. */
  if (deel('5zDJ smal venster en sneltoetsen Alt+S en Alt+/ (8 dec)')) {
    const od = onedrive('actie;Melk\n');
    const w = await start(od); await rust(1200); const d = w.document;
    const maten = []; w.resizeTo = (b, h) => { maten.push(b + 'x' + h); };
    Object.defineProperty(w, 'outerWidth', { configurable: true, value: 1016 }); Object.defineProperty(w, 'innerWidth', { configurable: true, value: 1000 }); Object.defineProperty(w, 'outerHeight', { configurable: true, value: 700 });
    Object.defineProperty(w.screen, 'availHeight', { configurable: true, value: 1000 });
    const menuNamen = async () => { d.querySelector('header').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 20 })); await stil(30); const n = [...d.querySelectorAll('#sorteerMenu .nm')].map((x) => x.textContent).join(); return n; };
    const alt = async (key, code) => { const e = new w.KeyboardEvent('keydown', { key, code, altKey: true, bubbles: true, cancelable: true }); d.dispatchEvent(e); await stil(30); return e.defaultPrevented; };
    const mm = w.matchMedia; let app = false, muis = true; w.matchMedia = (q) => (/display-mode|pointer: fine/.test(q) ? { matches: /pointer/.test(q) ? muis : app && /standalone/.test(q), addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm.call(w, q));
    const n0 = await menuNamen(); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); w.eval('titelMenuDicht()');
    await zetKeuze(w, 'titelSmal', '1'); await stil(30);
    const a0 = await alt('s', 'KeyS');
    controle('in de browser: geen menukeuze, geen knop, geen instelling, Alt+S doet niets', !/Smal venster/.test(n0) && d.getElementById('kopSmal').hidden && !w.eval("titelbalkKeuzes().some((t) => t.id === 'smal')") && !a0 && maten.length === 0, n0);
    { app = true; muis = false; w.eval('weergaveToepassen()'); await stil(30); const nt = await menuNamen(); w.eval('titelMenuDicht()'); const at = await alt('s', 'KeyS');
      controle('als app op een telefoon (geen muis): ook niets', !/Smal venster/.test(nt) && d.getElementById('kopSmal').hidden && !w.eval("titelbalkKeuzes().some((t) => t.id === 'smal')") && !at && maten.length === 0, nt); muis = true; }
    app = true;
    w.eval('weergaveToepassen()'); await stil(30);
    const n1 = await menuNamen();
    controle('als app: in het menu "Smal venster" (14 dec: zonder sneltoets); de knop in de titelbalk (ingesteld), niet ingedrukt', /Smal venster$/.test(n1) && !d.getElementById('kopSmal').hidden && w.eval("titelbalkKeuzes().some((t) => t.id === 'smal')") && d.getElementById('kopSmal').getAttribute('aria-pressed') === 'false' && d.getElementById('kopSmal').getAttribute('aria-label') === 'Smal venster: normaal', n1);
    const plek = []; w.moveTo = (x, y) => { plek.push(x + ',' + y); };
    Object.defineProperty(w.screen, 'availWidth', { configurable: true, value: 1600 }); Object.defineProperty(w.screen, 'availLeft', { configurable: true, value: 0 }); Object.defineProperty(w.screen, 'availTop', { configurable: true, value: 0 });
    Object.defineProperty(w, 'screenX', { configurable: true, value: 120 }); Object.defineProperty(w, 'screenY', { configurable: true, value: 80 });
    const ks = () => d.getElementById('kopSmal'), vorm = () => ks().getAttribute('aria-label') + '|' + ks().getAttribute('aria-pressed') + '|' + ks().querySelectorAll('path[fill]:not([fill="none"])').length + '|' + ((ks().querySelector('path[fill]:not([fill="none"])') || { getAttribute: () => '' }).getAttribute('d') || '').slice(0, 3);
    const begin = vorm();
    { const sm = [...d.querySelectorAll('#sorteerMenu button')].find((b) => b.dataset.wat === 'smal');
      controle('in het menu is Smal venster een opdracht (14 dec): geen vinkje, geen aan/uit voor de schermlezer', !!sm && sm.getAttribute('role') === 'menuitem' && !sm.hasAttribute('aria-checked') && !sm.querySelector('.vinkvak, svg + svg'), sm ? sm.outerHTML.slice(0, 160) : 'geen'); }
    [...d.querySelectorAll('#sorteerMenu button')].find((b) => b.dataset.wat === 'smal').click(); await stil(30);
    controle('menukeuze (13 dec, rondgang): eerst rechts: 360 px breed (plus de rand), de volle schermhoogte, tegen de rechterrand; het icoon met de rechterstrook gevuld', begin === 'Smal venster: normaal|false|0|' && maten.join() === '376x1000' && plek.join() === '1224,0' && vorm() === 'Smal venster: rechts|true|1|M15', maten.join() + ' ' + plek.join() + ' ' + vorm() + ' / ' + begin);
    ks().click(); await stil(30);
    controle('nog een keer (de knop): links, tegen de linkerrand; het icoon met de linkerstrook gevuld', maten.join() === '376x1000,376x1000' && plek.join() === '1224,0,0,0' && vorm() === 'Smal venster: links|true|1|M9 ', maten.join() + ' ' + plek.join() + ' ' + vorm());
    ks().click(); await stil(30);
    controle('en nog een keer: normaal, de plek en grootte van daarvoor terug; het icoon zonder gevulde strook', maten.join() === '376x1000,376x1000,1016x700' && plek.join() === '1224,0,0,0,120,80' && vorm() === 'Smal venster: normaal|false|0|', maten.join() + ' ' + plek.join() + ' ' + vorm());
    /* 16 dec: op een laptop met schaling werd het venster breder dan 360 (een minimale breedte van Windows); de app
       zette de stand dan meteen terug op normaal. Wat het eigen resizeTo opleverde, telt als smal. */
    { const zet = (k, v) => Object.defineProperty(w, k, { configurable: true, value: v });
      w.resizeTo = (b, h) => { maten.push(b + 'x' + h); zet('innerWidth', 520); zet('outerWidth', 536); w.dispatchEvent(new w.Event('resize')); };
      ks().click(); await slaap(300); const na = w.eval('smalStand');
      w.eval('smalTot = 0'); /* later: de eigen formaatwijziging is voorbij */ zet('innerWidth', 540); w.dispatchEvent(new w.Event('resize')); await slaap(300); const lichtBreder = w.eval('smalStand');
      zet('innerWidth', 900); w.dispatchEvent(new w.Event('resize')); await slaap(300);
      controle('kan het venster niet zo smal (520 i.p.v. 360): toch de stand rechts; iets breder gesleept ook; echt breed gemaakt: normaal', na === 'rechts' && lichtBreder === 'rechts' && w.eval('smalStand') === '', na + ' ' + lichtBreder + ' ' + w.eval('smalStand'));
      w.resizeTo = (b, h) => { maten.push(b + 'x' + h); }; zet('innerWidth', 1000); zet('outerWidth', 1016); }
    /* 16 dec: de scrollbalk heeft op de laptop vaste ruimte (scrollbar-gutter); het smalle venster wordt daar breder
       mee, zodat de inhoud even breed is als op een telefoon (360). */
    { const m = d.querySelector('main'); Object.defineProperty(m, 'offsetWidth', { configurable: true, value: 1000 }); Object.defineProperty(m, 'clientWidth', { configurable: true, value: 985 });
      w.eval("smalStand = ''; smalVorig = null; smalKnop()"); maten.length = 0; ks().click(); await stil(30);
      controle('smal met een scrollbalk van 15 px: 360 + 15 + de rand (16) = 391 breed', maten[0] === '391x1000', maten.join());
      delete m.offsetWidth; delete m.clientWidth; w.eval('smalTot = 0'); ks().click(); await stil(30); ks().click(); await stil(30); maten.length = 0; }
    /* Gemaximaliseerd kan een webapp het venster niet van grootte veranderen: de knop grijs, geen menukeuze, Alt+S niets. */
    { const zet = (k, v) => Object.defineProperty(w, k, { configurable: true, value: v });
      zet('outerWidth', 1616); zet('outerHeight', 1016); w.dispatchEvent(new w.Event('resize')); await slaap(300);
      const m = await menuNamen(); w.eval('titelMenuDicht()'); const voor = maten.length, as = await alt('s', 'KeyS');
      const gemax = !ks().hidden && ks().disabled && !/Smal venster/.test(m) && !as && maten.length === voor;
      zet('outerWidth', 1016); zet('outerHeight', 700); w.dispatchEvent(new w.Event('resize')); await slaap(300);
      controle('gemaximaliseerd: de knop blijft staan, grijs en niet te bedienen (20 dec); geen Smal venster in het menu, Alt+S doet niets; daarna niet meer: de knop weer te bedienen', gemax && !ks().hidden && !ks().disabled, String(gemax) + ' ' + m); }
    maten.length = 0; plek.length = 0;
    const a1 = await alt('s', 'KeyS');
    controle('Alt+S: gaat ook rond (weer rechts)', a1 && maten.join() === '376x1000' && plek.join() === '1224,0', maten.join() + ' ' + plek.join());
    /* Niet kleiner dan 300 x 340 (8 dec): kleiner gesleept, dan terug naar de grens (met de rand van het venster erbij). */
    { maten.length = 0; const zet = (k, v) => Object.defineProperty(w, k, { configurable: true, value: v });
      zet('innerWidth', 250); zet('outerWidth', 266); zet('innerHeight', 200); zet('outerHeight', 240); w.dispatchEvent(new w.Event('resize')); await slaap(300);
      const klein = maten.join();
      maten.length = 0; zet('innerWidth', 500); zet('outerWidth', 516); zet('innerHeight', 600); zet('outerHeight', 640); w.dispatchEvent(new w.Event('resize')); await slaap(300);
      controle('venster kleiner dan de grens: terug naar 300 x 340 binnenmaat; groot genoeg: niets', klein === '316x380' && maten.length === 0, klein + ' / ' + maten.join());
      app = false; zet('innerWidth', 250); zet('outerWidth', 266); zet('innerHeight', 200); zet('outerHeight', 240); w.dispatchEvent(new w.Event('resize')); await slaap(300); app = true;
      controle('in de browser (niet geïnstalleerd): een klein venster blijft zoals het is', maten.length === 0, maten.join());
      zet('innerWidth', 1000); zet('outerWidth', 1016); zet('outerHeight', 700); maten.length = 0; }
    await zetKeuze(w, 'titelSmal', ''); await stil(30);
    controle('Weergave uit: geen knop in de titelbalk (menu en sneltoets blijven)', d.getElementById('kopSmal').hidden && /Smal venster/.test(await menuNamen()));
    w.eval('titelMenuDicht()');
    d.getElementById('tab-doen').click(); await stil(40);
    const vak = d.getElementById('doenTekst'); vak.value = 'zoek'; vak.blur();
    Object.defineProperty(w.HTMLElement.prototype, 'offsetParent', { configurable: true, get() { return this.closest('[hidden]') ? null : this.parentNode; } });
    const a2 = await alt('/', 'Slash');
    controle('Alt+/ op Lijsten: de focus in het zoekveld, de tekst geselecteerd', a2 && d.activeElement === vak && vak.selectionStart === 0 && vak.selectionEnd === 4);
    d.getElementById('tab-gedaan').click(); await stil(50); await alt('/', 'Slash');
    controle('Alt+/ op Gedaan: het zoekveld van Gedaan', d.activeElement === d.getElementById('gedaanZoek'));
    w.close();
  }
  /* 5zDK. Sneltoetsen en het menu (8 dec): Alt+1 t/m 4 de tabbladen, Alt+D donker, Alt+L Per lijst / Eén lijst, Alt+O
     sorteren; op een laptop (muis) staan ze achter de namen in het menu, met Zoeken (Alt+/); op een telefoon niet. */
  if (deel('5zDK sneltoetsen Alt+1–4, D, L, O en in het menu (8 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    await maak('Huis'); d.getElementById('tab-doen').click(); await stil(40);
    Object.defineProperty(w.HTMLElement.prototype, 'offsetParent', { configurable: true, get() { return this.closest('[hidden]') ? null : this.parentNode; } });
    const alt = async (key, code) => { const e = new w.KeyboardEvent('keydown', { key, code, altKey: true, bubbles: true, cancelable: true }); d.dispatchEvent(e); await stil(40); return e.defaultPrevented; };
    const scherm = () => ['mappen', 'doen', 'gedaan', 'instellingen'].find((n) => !d.getElementById('scherm-' + n).hidden);
    const menuNamen = async () => { d.querySelector('header').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 20 })); await stil(30); const n = [...d.querySelectorAll('#sorteerMenu .nm')].map((x) => x.textContent).join(); return n; };
    const n0 = await menuNamen(); w.eval('titelMenuDicht()');
    controle('telefoon (geen muis): het menu zonder sneltoetsen en zonder Zoeken', n0 === 'Per lijst,Eén lijst,Acties,Notities,Selecteren…', n0);
    const mm = w.matchMedia; w.matchMedia = (q) => (/hover: hover/.test(q) ? { matches: true, addEventListener() {} } : mm.call(w, q));
    const n1 = await menuNamen();
    const zk = [...d.querySelectorAll('#sorteerMenu button')].find((b) => b.dataset.wat === 'zoek');
    controle('laptop: geen sneltoetsen achter de namen (14 dec: rustiger; ze staan in het overzicht), onderaan Zoeken en Sneltoetsen als gewone menukeuzes', n1 === 'Per lijst,Eén lijst,Acties,Notities,Selecteren…,Zoeken,Sneltoetsen' && zk.getAttribute('role') === 'menuitem' && !zk.hasAttribute('aria-checked'), n1);
    zk.click(); await stil(30);
    controle('Zoeken in het menu: de focus in het zoekveld, menu dicht', d.activeElement === d.getElementById('doenTekst') && d.getElementById('sorteerMenu').hidden);
    d.getElementById('doenTekst').blur();
    const t = []; for (const [k, c] of [['1', 'Digit1'], ['3', 'Digit3'], ['4', 'Digit4'], ['2', 'Digit2']]) { await alt(k, c); t.push(scherm()); }
    controle('Alt+1, 3, 4, 2: Mappen, Gedaan, Instellingen, Lijsten', t.join() === 'mappen,gedaan,instellingen,doen', t.join());
    const donker = () => d.documentElement.classList.contains('donker'), d0 = donker(); const ad = await alt('d', 'KeyD');
    controle('Alt+D: licht/donker gewisseld', ad && donker() !== d0); await alt('d', 'KeyD');
    const p0 = w.eval('platLijst'); await alt('l', 'KeyL'); const ao = await alt('o', 'KeyO');
    controle('Alt+L: indeling gewisseld; Alt+O doet niets meer (18 dec: geen sorteren)', w.eval('platLijst') !== p0 && !ao, String(w.eval('platLijst')));
    await alt('n', 'KeyN'); const tn = [w.eval('toonActies'), w.eval('toonNotities')].join(); await alt('a', 'KeyA'); const ta = [w.eval('toonActies'), w.eval('toonNotities')].join(); await alt('n', 'KeyN');
    controle('Alt+N: notities uit; Alt+A daarna: acties uit en dus notities weer aan (altijd iets te zien); bewaard', tn === 'true,false' && ta === 'false,true' && (await w.__doen.kvGet('toonActies')) !== undefined, tn + ' | ' + ta);
    await alt('a', 'KeyA');
    await alt('4', 'Digit4'); const voorA = w.eval('toonActies'); const aa = await alt('a', 'KeyA');
    controle('Alt+A op Instellingen: doet niets', !aa && w.eval('toonActies') === voorA);
    const al = await alt('l', 'KeyL');
    controle('Alt+L op Instellingen (geen indeling te kiezen): doet niets', !al && w.eval('platLijst') !== p0);
    w.close();
  }
  /* 5zDM. Proef toetsenbord (8 dec) is weer weg (10 dec: het hielp niet tegen het witte vlak): geen schakelaar, de
     pagina krimpt weer gewoon mee met het toetsenbord. */
  if (deel('5zDM proef toetsenbord is weg: geen schakelaar, resizes-content (10 dec)')) {
    const od = onedrive('actie;Melk\n');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(40);
    controle('geen schakelaar Proef toetsenbord, geen klasse; de pagina krimpt mee (resizes-content)', !d.getElementById('swProefTb') && !/Proef toetsenbord/.test(d.getElementById('scherm-instellingen').textContent) && !d.documentElement.classList.contains('proeftb') && /interactive-widget=resizes-content/.test(d.querySelector('meta[name="viewport"]').getAttribute('content')));
    w.close();
  }
  /* 5zDN. Sorteren (18 dec): altijd op datum; geen sorteerknop, geen schakelaar, niet in het menu van de titelbalk. */
  if (deel('5zDN geen sorteren meer: altijd op datum (18 dec)')) {
    const od = onedrive('actie;Melk\nactie;Brood\n');
    const w = await start(od, { sorteerDatum: '', titelSorteren: '1' }); await rust(1200); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(40);
    d.querySelector('header').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 20 })); await stil(30);
    const namen = [...d.querySelectorAll('#sorteerMenu .nm')].map((x) => x.textContent).join(); w.eval('titelMenuDicht()');
    controle('geen sorteerknop, geen schakelaar, niets over sorteren in het menu van de titelbalk', !d.getElementById('sorteren') && !d.getElementById('swTitelSorteren') && !/Op datum|A–Z/.test(namen) && !('sorteerDatum' in w.eval('KEUZES')), namen);
    w.close();
  }

  /* 5zEF. Stap 5 (12 dec): slepen met de muis. Op Lijsten een regel naar de kop van een lijst (ook Zonder lijst)
     slepen zet het item in die lijst, met Ongedaan maken; alleen met de muis; de eigen lijst is geen doel; Escape breekt af. */
  if (deel('5zEF slepen met de muis naar een lijst (12 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lv001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'lv002', velden: { naam: 'Schuur' } },
      { actie: 'nieuw', soort: 'item', id: 'iv100', velden: { naam: 'Aap', lijst: 'lv001' } }, { actie: 'nieuw', soort: 'item', id: 'iv101', velden: { naam: 'Beer', lijst: 'lv001' } }, { actie: 'nieuw', soort: 'item', id: 'iv102', velden: { naam: 'Cavia', lijst: 'lv002', inbox: '1' } }, { actie: 'nieuw', soort: 'item', id: 'iv103', velden: { naam: 'Das' } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(60); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(60);
    const rij = (id) => d.querySelector('#scherm-doen .actierij[data-id="' + id + '"]'), rec = (id) => w.__doen.modelVan(huis).items.get(id) || {};
    const kop = (id) => [...d.querySelectorAll('#scherm-doen .lijstkop')].find((k) => k.dataset.klap === 'lijst:' + id);
    const punt = (soort, el, x, y, type) => { el.dispatchEvent(Object.assign(new w.MouseEvent(soort, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }), { pointerType: type || 'mouse', pointerId: 7, isPrimary: true })); };
    const sleep = async (van, naar, type) => { punt('pointerdown', van, 100, 100, type); punt('pointermove', van, 103, 102, type); punt('pointermove', van, 120, 130, type); punt('pointermove', naar, 140, 300, type); await stil(20); };
    const los = async (el) => { punt('pointerup', el, 140, 300); await stil(80); };
    await sleep(rij('iv100').querySelector('.tekstknop'), kop('lv002').querySelector('.kopnaam') || kop('lv002'));
    controle('tijdens het slepen: de regel is licht, een kaartje met de naam volgt de muis, de kop onder de muis is het doel (en alleen die)', rij('iv100').classList.contains('gesleept') && !!d.querySelector('.sleepgeest') && d.querySelector('.sleepgeest').textContent === 'Aap' && d.querySelectorAll('.dropdoel').length === 1 && kop('lv002').classList.contains('dropdoel') && d.body.classList.contains('sleept'));
    await los(kop('lv002'));
    const meld = [...d.querySelectorAll('.melding')].map((x) => x.textContent).join(' ');
    controle('loslaten op de kop: het item staat in die lijst, met Ongedaan maken; kaartje en kader zijn weg', rec('iv100').lijst === 'lv002' && /Aap naar Schuur\./.test(meld) && /Ongedaan maken/.test(meld) && !d.querySelector('.sleepgeest') && !d.querySelector('.dropdoel') && !d.querySelector('.gesleept') && !d.body.classList.contains('sleept'), rec('iv100').lijst + ' ' + meld);
    { const k = [...d.querySelectorAll('.melding .knop')].find((x) => /Ongedaan/.test(x.textContent)); if (k) k.click(); await stil(80); }
    controle('Ongedaan maken: terug in de oude lijst', rec('iv100').lijst === 'lv001', rec('iv100').lijst);
    await sleep(rij('iv100').querySelector('.tekstknop'), kop('lv001')); const eigen = d.querySelectorAll('.dropdoel').length; await los(kop('lv001'));
    controle('de eigen lijst is geen doel: geen kader, er verandert niets en er komt geen melding bij', eigen === 0 && rec('iv100').lijst === 'lv001' && ![...d.querySelectorAll('.melding')].some((x) => /Aap naar Tuin/.test(x.textContent)));
    await sleep(rij('iv101').querySelector('.tekstknop'), kop('')); await los(kop(''));
    controle('naar Zonder lijst: de lijst is leeg', (rec('iv101').lijst || '') === '' && [...d.querySelectorAll('.melding')].some((x) => /Beer naar Zonder lijst\./.test(x.textContent)), JSON.stringify(rec('iv101')));
    await sleep(rij('iv102').querySelector('.tekstknop'), kop('lv001')); await los(kop('lv001'));
    controle('een item uit Nieuw (inbox) gaat daarbij uit de inbox, zoals bij Welke lijst?', rec('iv102').lijst === 'lv001' && !rec('iv102').inbox, JSON.stringify(rec('iv102')));
    { const k = [...d.querySelectorAll('.melding .knop')].filter((x) => /Ongedaan/.test(x.textContent)).pop(); if (k) k.click(); await stil(80); }
    controle('Ongedaan maken zet ook de inbox terug', rec('iv102').lijst === 'lv002' && rec('iv102').inbox === '1', JSON.stringify(rec('iv102')));
    await sleep(rij('iv100').querySelector('.tekstknop'), kop('lv002')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await stil(20); const naEsc = !d.querySelector('.sleepgeest') && !d.querySelector('.dropdoel'); await los(kop('lv002'));
    controle('Escape tijdens het slepen breekt af: loslaten doet niets meer', naEsc && rec('iv100').lijst === 'lv001', String(naEsc) + ' ' + rec('iv100').lijst);
    await sleep(rij('iv100').querySelector('.tekstknop'), rij('iv101').querySelector('.tekstknop')); punt('pointerup', rij('iv101'), 140, 300); rij('iv101').querySelector('.tekstknop').click(); await stil(80);
    controle('loslaten naast een kop: niets verandert, en de klik die erop volgt opent het bewerkscherm niet', rec('iv100').lijst === 'lv001' && d.getElementById('actieScherm').hidden);
    rij('iv101').querySelector('.tekstknop').click(); await stil(80); const laterKlik = !d.getElementById('actieScherm').hidden; w.__doen.actieDicht(); await stil(40);
    controle('een klik even later telt weer gewoon', laterKlik);
    await sleep(rij('iv100').querySelector('.tekstknop'), kop('lv002'), 'touch'); const metVinger = !!d.querySelector('.sleepgeest'); punt('pointerup', kop('lv002'), 140, 300, 'touch'); await stil(60);
    controle('met een vinger wordt er niet gesleept', !metVinger && rec('iv100').lijst === 'lv001');
    punt('pointerdown', rij('iv100').querySelector('.tekstknop'), 100, 100); punt('pointermove', rij('iv100').querySelector('.tekstknop'), 102, 103); const klein = !!d.querySelector('.sleepgeest'); await los(rij('iv100'));
    controle('een paar pixels bewegen is nog geen slepen (een gewone klik blijft een klik)', !klein);
    w.close();
  }

  /* 5zEE. Stap 4 (12 dec): knoppen bij de muis. Op de regel onder de muis (of met de focus) een rijtje: afronden en
     volgen, punaise, uitstellen, leesvenster; in Gedaan terugzetten, volgen, leesvenster. Alleen met een muis, en uit te
     zetten in Instellingen. */
  if (deel('5zEE knoppen bij de muis (12 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lu001', velden: { naam: 'Tuin' } }].concat(['Aap', 'Beer', 'Cavia'].map((naam, i) => ({ actie: 'nieuw', soort: 'item', id: 'iu10' + i, velden: i === 1 ? { naam, lijst: 'lu001', prio: 'hoog' } : { naam, lijst: 'lu001' } }))), huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(60); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(60);
    const rij = (id) => d.querySelector('.actierij[data-id="' + id + '"]'), rec = (id) => w.__doen.modelVan(huis).items.get(id) || {};
    const over = async (el) => { el.dispatchEvent(new w.MouseEvent('mouseover', { bubbles: true })); await stil(20); };
    const balk = () => d.querySelector('.muisbalk'), namen = () => [...d.querySelectorAll('.muisbalk .muisknop')].map((k) => k.title).join('|');
    await over(rij('iu100').querySelector('.tekstknop'));
    controle('zonder muis: geen knoppen op de regel', !balk());
    w.eval('metMuis = () => true');
    await over(d.getElementById('tab-doen')); await over(rij('iu100').querySelector('.tekstknop'));
    controle('met een muis op een regel: afronden en volgen, vandaag, morgen (17 dec), punaise, uitstellen, leesvenster; in de hint alleen de naam (geen toetsen meer op een regel)', !!balk() && balk().parentNode === rij('iu100') && namen() === 'Afronden en volgen|Vandaag|Morgen|Vastzetten|Uitstellen|Leesvenster' && balk().getAttribute('aria-hidden') === 'true', namen());
    await over(rij('iu101').querySelector('.tekstknop'));
    controle('naar een andere regel: de balk verhuist (er is er maar een), en staat na de prioriteit in de regel', d.querySelectorAll('.muisbalk').length === 1 && balk().parentNode === rij('iu101') && !!balk().previousElementSibling && balk().previousElementSibling.classList.contains('rijmerk') && !rij('iu100').classList.contains('metbalk'));
    await over(d.getElementById('tab-doen'));
    controle('de muis van de regel af: de balk is weg', !balk() && !d.querySelector('.metbalk'));
    await over(rij('iu100').querySelector('.tekstknop')); d.querySelectorAll('.muisbalk .muisknop')[3].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await stil(80);
    controle('klik op de punaise: vastgezet, en het bewerkscherm opent niet', rec('iu100').vast === '1' && d.getElementById('actieScherm').hidden, JSON.stringify(rec('iu100')));
    await over(d.getElementById('tab-doen')); await over(rij('iu100').querySelector('.tekstknop'));
    controle('op een vastgezette regel heet de punaise Losmaken', /\|Losmaken\|/.test(namen()), namen());
    d.querySelectorAll('.muisbalk .muisknop')[5].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await stil(80);
    const lees = d.getElementById('keuze');
    controle('klik op het oog: het leesvenster van die regel', !!lees && /Aap/.test(lees.textContent), lees ? lees.textContent.slice(0, 40) : 'geen venster'); w.__doen.sluitKeuze(); await stil(30);
    /* Vandaag (13 dec): links van de punaise; zet de datum op vandaag, groen als dat al zo is. */
    { const dag = w.eval('datumTekst(new Date())'), vk = () => d.querySelectorAll('.muisbalk .muisknop')[1], klikVk = async () => { vk().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await stil(80); await over(d.getElementById('tab-doen')); await over(rij('iu100').querySelector('.tekstknop')); };
      await over(d.getElementById('tab-doen')); await over(rij('iu100').querySelector('.tekstknop'));
      const grijs = !!vk().querySelector('.vandaagic.uit') && vk().querySelectorAll('circle').length === 2; await klikVk();
      controle('klik op Vandaag: de datum staat op vandaag, de knop is dan groen (eerst grijs); het bewerkscherm opent niet', grijs && rec('iu100').datum === dag && !!vk().querySelector('.vandaagic') && !vk().querySelector('.vandaagic.uit') && d.getElementById('actieScherm').hidden, grijs + ' ' + rec('iu100').datum);
      const md = () => d.getElementById('meldingen'), ongedaan = () => [...md().querySelectorAll('button')].filter((k) => /Ongedaan/.test(k.textContent)).pop();
      controle('na Vandaag: een melding met Ongedaan maken', /Aap staat op vandaag\./.test(md().textContent) && !!ongedaan(), md().textContent);
      ongedaan().click(); await stil(80);
      controle('Ongedaan maken: de datum is weer wat hij was (leeg)', !rec('iu100').datum, rec('iu100').datum);
      await over(d.getElementById('tab-doen')); await over(rij('iu100').querySelector('.tekstknop')); await klikVk(); await klikVk();
      controle('nog een klik op Vandaag: de datum blijft vandaag', rec('iu100').datum === dag, rec('iu100').datum);
      /* Uitgesteld: Vandaag haalt ook het uitstel weg; Ongedaan maken zet beide terug. Herhalend met een periode: geen knop. */
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iu110', velden: { naam: 'Dassen', lijst: 'lu001', datum: dag, uitgesteld: '1' } }, { actie: 'nieuw', soort: 'item', id: 'iu111', velden: { naam: 'Egel', lijst: 'lu001', datum: w.eval("weekVan(datumTekst(new Date()))"), herhaal: 'week' } }], huis)); await stil(80);
      const vdg = (id) => w.eval("(rijMenuKeuzes({ merk: { id: '" + id + "' } }).find((k) => k[0] === 'iconen') || [0, []])[1].find((k) => k[3] === 'vandaag')");
      const wasAan = vdg('iu110')[4]; w.eval("(rijMenuKeuzes({ merk: { id: 'iu110' } }).find((k) => k[0] === 'iconen'))[1].find((k) => k[3] === 'vandaag')[2]()"); await stil(80);
      controle('een uitgesteld item met de datum van vandaag: Vandaag staat nog niet aan (grijs)', wasAan === false, String(wasAan));
      controle('Vandaag op een uitgesteld item (de datum was al vandaag): het uitstel is weg', !rec('iu110').uitgesteld && rec('iu110').datum === dag, JSON.stringify(rec('iu110')));
      ongedaan().click(); await stil(80);
      controle('Ongedaan maken zet het uitstel terug', rec('iu110').uitgesteld === '1', JSON.stringify(rec('iu110')));
      { const m = w.eval("rijMenuKeuzes(veegActies(document.querySelector('.actierij[data-id=\"iu111\"]')))"), ic = (m.find((k) => k[0] === 'iconen') || [0, []])[1].map((k) => k[1]).join();
        controle('een herhalende actie met een periode (een week) heeft geen Vandaag; de punaise wel', !/Vandaag/.test(ic) && /Vastzetten/.test(ic), ic + ' ' + JSON.stringify(rec('iu111'))); }
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iu109', velden: { naam: 'Zomaar een notitie', soort: 'notitie', lijst: 'lu001' } }], huis)); await stil(80);
      await over(d.getElementById('tab-doen')); await over(rij('iu109').querySelector('.tekstknop'));
      controle('een notitie heeft geen Vandaag (geen datum)', !!balk() && !/Vandaag/.test(namen()) && /Vastzetten/.test(namen()), namen()); }
    await over(d.getElementById('tab-doen')); await over(rij('iu102').querySelector('.tekstknop')); d.querySelectorAll('.muisbalk .muisknop')[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await slaap(1900);
    controle('klik op de vlag: afgerond en gevolgd', !!rec('iu102').klaar && rec('iu102').volg === '1', JSON.stringify(rec('iu102')));
    d.getElementById('tab-gedaan').click(); await stil(120);
    const gr = d.querySelector('.gedaanrij[data-id="iu102"]'); if (gr) await over(gr);
    controle('Gedaan: terugzetten, leesvenster en volgen (hier: niet meer volgen) in de balk (geen icoon meer op de regel)', !!gr && !!balk() && balk().parentNode === gr && !gr.querySelector('.terugic') && /^Terugzetten\|Leesvenster\|Niet meer volgen$/.test(namen()), namen());
    const vul = () => { const k = d.querySelectorAll('.muisbalk .muisknop')[2]; return !!k && k.innerHTML.includes('fill="' + w.eval('KLEUR.filterNu') + '"'); }, vol1 = vul();
    if (balk()) d.querySelectorAll('.muisbalk .muisknop')[2].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await stil(80);
    controle('Gedaan: klik op de vlag zet volgen uit, het venster van de regel opent niet', !rec('iu102').volg && !d.getElementById('keuze') && !!rec('iu102').klaar, JSON.stringify(rec('iu102')));
    { await over(d.getElementById('tab-gedaan')); const g2 = d.querySelector('.gedaanrij[data-id="iu102"]'); if (g2) await over(g2); }
    controle('Gedaan: de vlag in het rijtje is gevuld bij een gevolgde regel, en open als hij niet gevolgd wordt', vol1 === true && !!balk() && vul() === false && /^Terugzetten\|Leesvenster\|Volgen$/.test(namen()), vol1 + ' ' + namen());
    d.getElementById('tab-instellingen').click(); await stil(80);
    controle('Instellingen (met een muis): Knoppen bij de muis, een schakelaar, aan (18 dec)', !d.getElementById('muisknoppenVeld').hidden && d.getElementById('muisknoppenKeuze').getAttribute('role') === 'switch' && instStand(d, 'muisknoppenKeuze') === 'Aan', instStand(d, 'muisknoppenKeuze'));
    await instKies(w, 'muisknoppenKeuze', 'Uit'); await stil(60);
    d.getElementById('tab-doen').click(); await stil(60); await over(d.getElementById('tab-doen')); await over(rij('iu100').querySelector('.tekstknop'));
    controle('uit: bewaard, en geen knoppen meer op de regel', w.eval('muisknoppen') === false && (await w.__doen.kvGet('muisknoppen')) === '0' && !balk());
    w.close();
    { const w2 = await start(od, { muisknoppen: '0' }); await rust(800); controle('de instelling is bij het starten gelezen', w2.eval('muisknoppen') === false); w2.close(); }
    /* Welke knoppen en in welke volgorde (13 dec): alle handelingen uit het rechtermuismenu, elk aan of uit, te verslepen. */
    { const w3 = await start(od); await rust(1000); const d3 = w3.document; w3.eval('metMuis = () => true');
      d3.getElementById('tab-instellingen').click(); await stil(100);
      const lijst = d3.getElementById('muisbalkLijst'), rijen = () => [...lijst.querySelectorAll('.sleeprij')], vorm = () => rijen().map((r) => r.querySelector('.label').textContent + (r.querySelector('.schakel').getAttribute('aria-checked') === 'true' ? '+' : '-')).join();
      controle('Instellingen: dertien knoppen met elk een icoon, een schakelaar en een greep; standaard de zes van eerst aan (17 dec: Morgen erbij), in die volgorde', !lijst.hidden && vorm() === 'Afronden en volgen+,Vandaag+,Morgen+,Vastzetten+,Uitstellen+,Leesvenster+,Afronden-,Welke lijst?-,Naar of uit inbox-,Volg link-,Belangrijk-,Onbelangrijk-,Verwijderen-' && rijen().every((r) => !!r.querySelector('.mbic svg') && !!r.querySelector('.greep')), vorm());
      const sw = (naam) => rijen().find((r) => r.querySelector('.label').textContent === naam).querySelector('.schakel');
      sw('Vandaag').click(); await stil(40); sw('Verwijderen').click(); await stil(40); sw('Volg link').click(); await stil(40);
      controle('schakelaars: Vandaag uit, Verwijderen en Volg link aan; bewaard op het apparaat', /Vandaag-/.test(vorm()) && /Verwijderen\+/.test(vorm()) && /^vinkvolg\+,vandaag-,morgen\+,vast1\+,uitgesteld\+,lezen\+,vink-,lijst-,inbox-,link\+,priohoog-,priolaag-,weg\+$/.test((await w3.__doen.kvGet('muisbalk')) || ''), String(await w3.__doen.kvGet('muisbalk')));
      /* Verslepen: Leesvenster (de vijfde) naar boven. */
      { const g = rijen()[5].querySelector('.greep'); g.dispatchEvent(new w3.MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientY: 300 })); w3.dispatchEvent(new w3.MouseEvent('pointermove', { bubbles: true, cancelable: true, clientY: 300 - 5 * 56 })); w3.dispatchEvent(new w3.MouseEvent('pointerup', { bubbles: true, clientY: 300 - 5 * 56 })); await stil(60); }
      controle('verslepen aan de greep: Leesvenster staat bovenaan, de rest schuift op; bewaard', /^Leesvenster\+,Afronden en volgen\+,Vandaag-,Morgen\+,Vastzetten\+/.test(vorm()) && /^lezen\+,vinkvolg\+/.test((await w3.__doen.kvGet('muisbalk')) || ''), vorm());
      w3.__doen.handelen(w3.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iu120', velden: { naam: 'Fazant' } }], w3.__doen.gekozen)); await stil(80);
      d3.getElementById('tab-doen').click(); await stil(80); (w3.__doen.lijstenStand.filter = 'alles', w3.__doen.tekenLijsten()); await stil(60);
      const r3 = d3.querySelector('.actierij[data-id="iu120"]');
      r3.querySelector('.tekstknop').dispatchEvent(new w3.MouseEvent('mouseover', { bubbles: true })); await stil(30);
      const n3 = [...d3.querySelectorAll('.muisbalk .muisknop')].map((k) => k.title).join('|');
      controle('de balk op een regel volgt de instelling: Leesvenster eerst, geen Vandaag (Morgen wel), Verwijderen erbij; Volg link niet (deze regel heeft geen link)', n3 === 'Leesvenster|Afronden en volgen|Morgen|Vastzetten|Uitstellen|Verwijderen', n3);
      controle('lezen van een bewaarde keuze: onbekende code vervalt, dubbele telt één keer, ontbrekende komen er uit achteraan bij, Morgen naast Vandaag in diens stand (17 dec); leeg is de standaard', w3.eval("muisbalkTekst(muisbalkLees('weg+,onzin+,vandaag-,weg-'))") === 'weg+,vandaag-,morgen-,vinkvolg-,vast1-,uitgesteld-,lezen-,vink-,lijst-,inbox-,link-,priohoog-,priolaag-' && w3.eval("muisbalkTekst(muisbalkLees(''))") === 'vinkvolg+,vandaag+,morgen+,vast1+,uitgesteld+,lezen+,vink-,lijst-,inbox-,link-,priohoog-,priolaag-,weg-', w3.eval("muisbalkTekst(muisbalkLees('weg+,onzin+,vandaag-,weg-'))"));
      d3.getElementById('tab-instellingen').click(); await stil(80);
      await instKies(w3, 'muisknoppenKeuze', 'Uit'); await stil(60);
      controle('Knoppen bij de muis op Uit: de lijst is weg', lijst.hidden === true);
      w3.eval('metMuis = () => false; muisknoppen = true; tekenInstellingen()'); await stil(60);
      controle('zonder muis (telefoon): geen lijst', lijst.hidden === true);
      w3.close();
      const w4 = await start(od, { muisbalk: 'lezen+,weg+' }); await rust(800); controle('de keuze is bij het starten gelezen', w4.eval('muisbalkTekst(muisbalk)').indexOf('lezen+,weg+,vinkvolg-') === 0, w4.eval('muisbalkTekst(muisbalk)')); w4.close(); }
  }

  /* 5zFQ. Knoppen bij de muis in Gedaan instelbaar (16 dec): een eigen rijtje In Gedaan (Terugzetten of Opnieuw,
     Volgen, Leesvenster, Verwijderen), standaard de drie van eerst aan; kopjes In Lijsten en In Gedaan. */
  if (deel('5zFQ knoppen bij de muis in Gedaan (16 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iq001', velden: { naam: 'Egel' } }, { actie: 'nieuw', soort: 'item', id: 'iq002', velden: { naam: 'Mol' } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(60); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(60);
    for (const id of ['iq001', 'iq002']) d.querySelector('.actierij[data-id="' + id + '"] .rondje').click(); await slaap(1900);
    w.eval('metMuis = () => true');
    d.getElementById('tab-instellingen').click(); await stil(100);
    const lijst = d.getElementById('muisbalkGedaanLijst'), rijen = () => [...lijst.querySelectorAll('.sleeprij')], vorm = () => rijen().map((r) => r.querySelector('.label').textContent + (r.querySelector('.schakel').getAttribute('aria-checked') === 'true' ? '+' : '-')).join();
    controle('Instellingen: kopjes In Lijsten en In Gedaan; In Gedaan vier knoppen, standaard Terugzetten, Leesvenster en Volgen aan (16 dec: de vlag na het leesvenster)', !lijst.hidden && !d.getElementById('muisLijstenKop').hidden && d.getElementById('muisGedaanKop').textContent === 'In Gedaan' && vorm() === 'Terugzetten of Opnieuw+,Leesvenster+,Volgen+,Verwijderen-', vorm());
    const sw = (naam) => rijen().find((r) => r.querySelector('.label').textContent === naam).querySelector('.schakel');
    sw('Verwijderen').click(); await stil(40); sw('Volgen').click(); await stil(40);
    controle('schakelaars: Volgen uit, Verwijderen aan; bewaard op het apparaat', vorm() === 'Terugzetten of Opnieuw+,Leesvenster+,Volgen-,Verwijderen+' && (await w.__doen.kvGet('muisbalkGedaan')) === 'terug+,lezen+,volg-,weg+', await w.__doen.kvGet('muisbalkGedaan'));
    d.getElementById('tab-gedaan').click(); await stil(120);
    const over = async (el) => { el.dispatchEvent(new w.MouseEvent('mouseover', { bubbles: true })); await stil(20); };
    const namen = () => [...d.querySelectorAll('.muisbalk .muisknop')].map((k) => k.title).join('|');
    const gr = d.querySelector('.gedaanrij[data-id="iq001"]'); if (gr) await over(gr);
    controle('de balk in Gedaan volgt de instelling: geen Volgen, wel Verwijderen', namen() === 'Terugzetten|Leesvenster|Verwijderen', namen());
    const ks = d.querySelectorAll('.muisbalk .muisknop'); if (ks[2]) ks[2].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await stil(120);
    controle('Verwijderen in de balk: de regel is weg', !w.__doen.modelVan(huis).items.get('iq001') && !!w.__doen.modelVan(huis).items.get('iq002'));
    w.eval('metMuis = () => false; tekenInstellingen()'); await stil(60);
    controle('zonder muis: geen kopjes en geen rijtjes', ['muisLijstenKop', 'muisGedaanKop', 'muisbalkLijst', 'muisbalkGedaanLijst'].every((id) => d.getElementById(id).hidden));
    w.close();
    const w2 = await start(od, { muisbalkGedaan: 'weg+,lezen+' }); await rust(800);
    controle('de keuze is bij het starten gelezen; ontbrekende komen er uit achteraan bij', w2.eval('muisbalkTekst(muisbalkGedaan)') === 'weg+,lezen+,terug-,volg-', w2.eval('muisbalkTekst(muisbalkGedaan)')); w2.close();
  }

  /* 5zED. Stap 3 (12 dec): het toetsenbord in de lijst: pijltjes, Home en End, Alt+J, pijl omlaag vanuit het zoekvak,
     spatie en Shift+spatie, pijl links en rechts op een kop, de toetsen op een regel, en typen dat naar het zoekvak gaat. */
  if (deel('5zED toetsenbord in de lijst (12 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    Object.defineProperty(w.HTMLElement.prototype, 'offsetParent', { configurable: true, get() { return this.closest('[hidden]') ? null : this.parentNode; } }); // jsdom kent geen opmaak: zichtbaar = niet verborgen
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lt001', velden: { naam: 'Tuin' } }].concat(['Aap', 'Beer', 'Cavia', 'Das', 'Egel'].map((naam, i) => ({ actie: 'nieuw', soort: 'item', id: 'it10' + i, velden: { naam, lijst: 'lt001' } }))), huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(60); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(60);
    const vak = d.getElementById('doenTekst'), rec = (id) => w.__doen.modelVan(huis).items.get(id) || {};
    const toets = async (key, o) => { (d.activeElement || d.body).dispatchEvent(new w.KeyboardEvent('keydown', Object.assign({ key, bubbles: true, cancelable: true }, o || {}))); await stil(40); };
    const waar = () => { const a = d.activeElement; if (!a) return ''; if (a === vak) return 'zoekvak'; const r = a.closest('.actierij'); return r ? r.querySelector('.nm').textContent : a.closest('.kopbalk') ? 'kop' : a.tagName; };
    vak.focus(); await toets('ArrowDown'); const s1 = waar(); await toets('ArrowDown'); const s2 = waar(); await toets('ArrowUp'); const s3 = waar(); await toets('End'); const s4 = waar(); await toets('Home'); const s5 = waar();
    controle('pijl omlaag in het zoekvak: de eerste regel; pijl omlaag en omhoog lopen door de regels; End de laatste, Home de eerste stop (de kop)', s1 === 'Aap' && s2 === 'Beer' && s3 === 'Aap' && s4 === 'Egel' && s5 === 'kop', [s1, s2, s3, s4, s5].join());
    await toets('ArrowLeft'); const dicht = d.querySelectorAll('#scherm-doen .actierij').length; const k1 = waar(); await toets('ArrowRight'); const open = d.querySelectorAll('#scherm-doen .actierij').length;
    controle('op een kop: pijl links klapt het blok dicht, pijl rechts weer open; de focus blijft op de kop', dicht === 0 && open === 5 && k1 === 'kop' && waar() === 'kop', [dicht, open, k1, waar()].join());
    await toets('ArrowLeft'); await toets('ArrowLeft'); const nogDicht = d.querySelectorAll('#scherm-doen .actierij').length; await toets('ArrowRight');
    controle('pijl links op een dicht blok doet niets (klapt niet weer open)', nogDicht === 0, String(nogDicht));
    d.dispatchEvent(new w.KeyboardEvent('keydown', { code: 'KeyJ', key: 'j', altKey: true, bubbles: true, cancelable: true })); await stil(40);
    controle('Alt+J: naar de eerste regel', waar() === 'Aap', waar());
    /* Op een regel doen toetsen niets met de regel (alleen navigeren); een letter gaat naar het zoekvak. */
    const op = (id) => d.querySelector('.actierij[data-id="' + id + '"] .tekstknop').focus();
    const alles = () => JSON.stringify(['it100', 'it101', 'it102', 'it103', 'it104'].map(rec)), voor = alles();
    /* Elke toets op een eigen regel waar dat telt (twee keer het rondje zou elkaar opheffen). */
    for (const [id, k, o] of [['it101', '^'], ['it101', '!'], ['it101', '-'], ['it101', 'r'], ['it101', 'i'], ['it101', 'u'], ['it101', 'l'], ['it102', ' '], ['it103', ' ', { shiftKey: true }], ['it104', 'Delete']]) { op(id); await toets(k, o); w.eval('sluitKeuze()'); w.eval('rijMenuDicht()'); await stil(20); }
    await slaap(1900);
    controle('op een regel doen ^ ! - R I U L, spatie, Shift+spatie en Delete niets met de regel (geen venster, geen afronden)', alles() === voor && !d.getElementById('keuze') && !w.eval("lijstenStand.vertrekt.size") && d.getElementById('actieScherm').hidden, alles() === voor);
    op('it103'); await toets('m');
    controle('een letter op een regel gaat naar het zoekvak', waar() === 'zoekvak', waar());
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); await stil(40);
    op('it103'); await toets('Enter'); d.activeElement.click(); await stil(60);
    controle('Enter op een regel opent hem (het bewerkscherm)', !d.getElementById('actieScherm').hidden, String(d.getElementById('actieScherm').hidden));
    w.eval('actieDicht()'); await stil(40);
    op('it101'); await toets('Escape');
    controle('Escape op een regel: terug naar het zoekvak', waar() === 'zoekvak', waar());
    await toets('ArrowDown'); await toets('Home'); const bov = waar(); await toets('ArrowUp');
    controle('Pijl omhoog op de bovenste stop: naar het zoekvak', bov !== 'zoekvak' && waar() === 'zoekvak', bov + ' > ' + waar());
    vak.blur(); d.getElementById('tab-doen').focus(); await toets('k');
    controle('nergens in de lijst en niet in een tekstvak: typen zet de focus in het zoekvak', waar() === 'zoekvak', waar());
    await toets('Alt', {}); d.dispatchEvent(new w.KeyboardEvent('keydown', { code: 'Slash', key: '?', altKey: true, shiftKey: true, bubbles: true, cancelable: true })); await stil(40);
    controle('het overzicht noemt de toetsen van de lijst, zonder afronden, verwijderen of letters op een regel', !!d.getElementById('keuze') && /In de lijst/.test(d.getElementById('keuze').textContent) && !/Shift\+Spatie|Delete|U  I  L  R/.test(d.getElementById('keuze').textContent));
    w.close();
  }

  /* 5zEC. Stap 2 (12 dec): sneltoetsen voor periodes en schakelaars, het overzicht (Alt+? en het menu), hints bij
     knoppen (alleen met een muis, uit te zetten). */
  if (deel('5zEC sneltoetsen voor filters, overzicht en hints (12 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ik101', velden: { naam: 'Vandaag', datum: vandaag } }, { actie: 'nieuw', soort: 'item', id: 'ik102', velden: { naam: 'Af', klaar: vandaag + 'T10:00', volg: '1' } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(80);
    const alt = async (code, key, shift) => { d.dispatchEvent(new w.KeyboardEvent('keydown', { code, key: key || '', altKey: true, shiftKey: !!shift, bubbles: true, cancelable: true })); await stil(80); };
    const per = () => w.eval('lijstenStand.filter'), her = () => w.eval('lijstenStand.herhaal');
    await alt('Digit6'); const a6 = per(); await alt('Digit8'); const a8 = per(); await alt('Digit5'); const a5 = per();
    controle('Lijsten: Alt+5 t/m 8 kiezen de vier periodes (Alles, Nu, Later, Ooit)', a6 === 'nu' && a8 === 'ooit' && a5 === 'alles', [a6, a8, a5].join());
    await alt('Comma'); const p0 = per(); await alt('Period'); const p3 = per(); await alt('Period'); const p1 = per(); await alt('Comma'); const p4 = per();
    controle('Alt+komma vorige (vanaf Alles rondom naar Ooit), Alt+punt volgende (terug naar Alles, dan Nu), Alt+komma weer terug', p0 === 'ooit' && p3 === 'alles' && p1 === 'nu' && p4 === 'alles', [p0, p3, p1, p4].join());
    await alt('KeyH'); const h1 = her(); await alt('KeyH');
    controle('Alt+H zet Herhaal aan en weer uit', h1 === true && her() === false);
    await alt('KeyV');
    controle('Alt+V doet op Lijsten niets', per() === 'alles' && her() === false);
    d.getElementById('tab-gedaan').click(); await stil(120);
    const gf = () => d.querySelector('#scherm-gedaan .gedaantijd .gedaanfilter[aria-checked="true"]').dataset.filter, vlag = () => d.querySelector('.gedaanvolg').getAttribute('aria-checked') === 'true', gh = () => d.querySelector('.gedaanherhaal').getAttribute('aria-checked') === 'true';
    await alt('Period'); const g1 = gf(); await alt('Period'); const g2 = gf(); await alt('Period'); const g0 = gf(); await alt('Digit7'); const g7 = gf(); await alt('KeyV'); await alt('Digit5'); const g5 = gf();
    controle('Gedaan: Alt+punt loopt van Alles naar de vlag, herhaal en rondom terug; Alt+7 doet niets, Alt+5 is het doosje', g1 === 'volg' && g2 === 'herhaal' && g0 === 'alles' && g7 === 'alles' && g5 === 'alles', [g1, g2, g0, g7, g5].join());
    await alt('KeyV'); const v1 = vlag(); await alt('KeyV'); await alt('KeyH'); const gh1 = gh(); await alt('KeyH');
    controle('Gedaan: Alt+V zet de vlag aan en uit, Alt+H Herhaal (ook nu een tik op de gekozen knop de indeling wisselt, 19 dec); de indeling blijft per periode', v1 === true && vlag() === false && gh1 === true && gh() === false && gf() === 'alles' && d.querySelector('.gedaanalles').dataset.indeling === 'periode');
    await alt('Digit5'); const i5 = d.querySelector('.gedaanalles').dataset.indeling; await alt('Digit5');
    controle('Gedaan: Alt+5 op het gekozen doosje wisselt de indeling (de tweede tik), nog eens: terug', i5 === 'lijst' && d.querySelector('.gedaanalles').dataset.indeling === 'periode', i5);
    await alt('Slash', '?', true);
    const k = d.getElementById('keuze');
    controle('Alt+?: het venster Sneltoetsen, met de groepen en Alt+5 … Alt+8 erin', !!k && k.getAttribute('aria-label') === 'Sneltoetsen' && [...k.querySelectorAll('h4')].map((x) => x.textContent).join() === 'Tabbladen,Zoeken en toevoegen,Zoekvak (tekens vooraan),Periodes en schakelaars,In de lijst,Weergave,Bewerkscherm,Selecteren in Gedaan,Notities (typen),Vensters' && /Alt\+5 … Alt\+8/.test(k.textContent) && /Alt\+H/.test(k.textContent), k ? k.textContent.slice(0, 80) : 'geen venster');
    w.eval('sluitKeuze()'); await stil(30);
    /* Hints: met een muis krijgt een knop zonder zichtbare tekst zijn naam en de toets; zonder muis of met de instelling uit niet. */
    d.getElementById('tab-doen').click(); await stil(80);
    const over = async (el) => { el.dispatchEvent(new w.MouseEvent('mouseover', { bubbles: true })); await stil(10); return el.getAttribute('title') || ''; };
    const nu = () => [...d.querySelectorAll('#doenFilters .filter')][1], hk = () => d.querySelector('#doenFilters .filter.aanuit');
    const zonderMuis = await over(nu());
    w.eval('metMuis = () => true');
    const t1 = await over(nu()), t2 = await over(hk()), t3 = await over(d.getElementById('tab-gedaan')), t4 = await over(d.getElementById('doenPlus'));
    controle('hints: zonder muis geen; met een muis wat de knop toont en de toets ("Nu: te laat en deze week (Alt+6)", "Herhaal: alleen wat herhaalt (Alt+H)", "Gedaan (Alt+3)")', zonderMuis === '' && t1 === 'Nu: te laat en deze week (Alt+6)' && t2 === 'Herhaal: alleen wat herhaalt (Alt+H)' && t3 === 'Gedaan (Alt+3)' && t4.length > 2, [zonderMuis, t1, t2, t3, t4].join(' | '));
    { const naam = d.querySelector('#scherm-doen .actierij .tekstknop'); const tn = await over(naam);
      controle('een knop met zichtbare tekst (de naam van een regel) krijgt geen hint', tn === '', tn); }
    { d.getElementById('tab-mappen').click(); await stil(80); const mn = d.querySelector('#mapLijst .maprij[data-id] button.nm'); const tm = await over(mn);
      controle('ook niet als die knop een eigen naam voor de schermlezer heeft (de naam van een map)', !!mn.getAttribute('aria-label') && tm === '', tm); d.getElementById('tab-doen').click(); await stil(80); }
    d.getElementById('kopMenuKnop').click(); await stil(40);
    { w.__doen.sluitKeuze(); await stil(30); d.getElementById('btnSneltoetsen').click(); await stil(60); const k2 = d.getElementById('keuze');
      controle('Instellingen › App: Sneltoetsen en zoektekens opent hetzelfde overzicht (ook op de telefoon), met de groep Zoekvak en de spatie (13 dec)', !!k2 && k2.getAttribute('aria-label') === 'Sneltoetsen' && [...k2.querySelectorAll('h4')].some((x) => /^Zoekvak/.test(x.textContent)) && /Spatie\s*Letterlijk: de tekens tellen niet/.test(k2.textContent.replace(/\s+/g, ' ')), k2 ? [...k2.querySelectorAll('h4')].map((x) => x.textContent).join() : 'geen venster');
      w.__doen.sluitKeuze(); await stil(30); }
    const mi = [...d.querySelectorAll('#sorteerMenu button')].find((b) => b.textContent.trim() === 'Sneltoetsen');
    controle('het menu van de titelbalk (met een muis): Sneltoetsen', !!mi); if (mi) { mi.click(); await stil(40); }
    controle('een tik daarop opent het overzicht', !!d.getElementById('keuze') && d.getElementById('keuze').getAttribute('aria-label') === 'Sneltoetsen'); w.eval('sluitKeuze()'); await stil(30);
    d.getElementById('tab-instellingen').click(); await stil(80);
    { const blok = d.querySelector('[data-klap="lijsten"]'); if (!blok.querySelector('.kaart') || blok.querySelector('.kaart').hidden) { const kb = blok.querySelector('.kopbalk'); (kb.querySelector('[aria-expanded]') || kb).click(); await stil(60); } }
    controle('Instellingen: geen keuze Hints bij knoppen meer (altijd aan met een muis)', !d.getElementById('hintsKeuze') && !('hints' in w.eval('KEUZES')));
    w.close();
    { const w2 = await start(od, { hints: '0' }); await rust(800); const d2 = w2.document; w2.eval('metMuis = () => true');
      const k2 = d2.getElementById('tab-doen'); k2.dispatchEvent(new w2.MouseEvent('mouseover', { bubbles: true })); await stil(20);
      controle('een oude bewaarde uit-stand telt niet: de hint staat er', !!k2.getAttribute('title'), k2.getAttribute('title')); w2.close(); }
  }

  /* 5zDZ. Per lijst of Eén lijst (18 dec): geen standaard in Instellingen meer; de laatste keuze blijft, ook na opnieuw openen. */
  if (deel('5zDZ Per lijst / Eén lijst: de laatste keuze blijft (18 dec)')) {
    const od = onedrive('');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1200); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(80);
    controle('Instellingen: geen Weergave (Per lijst, Eén lijst) en geen Sorteren meer', !d.getElementById('platStandaard') && !d.getElementById('sorteerStandaard'));
    w.eval("titelKeuze('plat')"); await stil(60);
    controle('Eén lijst in het menu: meteen bewaard', w.eval('platLijst') === true && (await w.__doen.kvGet('platLijst')) === '1');
    w.close(); vensters.length = 0;
    const w2 = await start(od, null, idb); await rust(1200);
    controle('opnieuw openen: weer Eén lijst', w2.eval('platLijst') === true);
    w2.eval("titelKeuze('lijst')"); await stil(60);
    controle('terug naar Per lijst: bewaard als leeg', w2.eval('platLijst') === false && !(await w2.__doen.kvGet('platLijst')));
    w2.close();
  }

  /* 5zEU. Slimmer schuiven in vensters met velden (13 dec): met het toetsenbord open de volle zichtbare hoogte, het veld
     met de cursor met ruimte in beeld, en het venster zelf blijft bovenaan staan. De maten zijn hier nagebootst (jsdom
     kent geen opmaak); de opmaaktest meet het in de browser. */
  if (deel('5zEU vensters met velden: volle hoogte bij typen, veld met ruimte in beeld (13 dec)')) {
    const od = onedrive('actie;Schilder\n');
    const w = await start(od); await rust(1000); const d = w.document;
    await maakMap(w, d, 'Huis');
    w.eval('mapBewerken(gekozen)'); await stil(120);
    const p = d.querySelector('#keuze .paneel'), tags = d.getElementById('mapTags');
    const hoogte = (h) => { Object.defineProperty(w, 'innerHeight', { value: h, configurable: true, writable: true }); if (w.visualViewport) Object.defineProperty(w.visualViewport, 'height', { value: h, configurable: true }); w.eval('vensterHoogte()'); };
    const vol = w.innerHeight;
    hoogte(Math.round(vol * 0.5));
    controle('kleiner scherm zonder cursor in een veld: het venster blijft zoals het is', !!p && !!tags && !p.classList.contains('typt') && p.style.maxHeight === '');
    hoogte(vol); tags.focus(); await stil(40); hoogte(Math.round(vol * 0.5));
    controle('cursor in een veld en het zichtbare deel veel kleiner (toetsenbord open): het venster mag de volle zichtbare hoogte gebruiken', p.classList.contains('typt') && p.style.maxHeight === (Math.round(vol * 0.5) - 8) + 'px', p.style.maxHeight);
    hoogte(Math.round(vol * 0.4));
    controle('het toetsenbord wordt hoger: de hoogte volgt', p.style.maxHeight === (Math.round(vol * 0.4) - 8) + 'px', p.style.maxHeight);
    hoogte(Math.round(vol * 0.9));
    controle('een beetje kleiner (geen toetsenbord): terug naar de gewone hoogte', !p.classList.contains('typt') && p.style.maxHeight === '');
    hoogte(Math.round(vol * 0.5)); tags.blur(); await stil(60);
    controle('de cursor uit het veld: terug naar de gewone hoogte', !p.classList.contains('typt') && p.style.maxHeight === '');
    /* Het venster zelf (overflow: hidden) verschuift niet: de browser deed dat om een veld te laten zien. */
    { let st = 40; Object.defineProperty(p, 'scrollTop', { get: () => st, set: (v) => { st = v; }, configurable: true }); p.dispatchEvent(new w.Event('scroll')); 
      controle('het venster zelf blijft bovenaan staan (een verschuiving door de browser wordt teruggezet)', st === 0, String(st)); }
    /* Het veld met de cursor in beeld, met ruimte voor het volgende veld. */
    hoogte(vol); tags.focus(); await stil(40);
    const s = d.querySelector('#keuze .bewerk'); let top = 100; Object.defineProperty(s, 'scrollTop', { get: () => top, set: (v) => { top = v; }, configurable: true });
    s.getBoundingClientRect = () => ({ top: 100, bottom: 300, left: 0, right: 360, width: 360, height: 200 });
    w.eval('scrollOuder = (el) => document.querySelector("#keuze .bewerk")');
    const veld = tags.closest('.veld') || tags, op = (a, b) => { veld.getBoundingClientRect = () => ({ top: a, bottom: b, left: 0, right: 360, width: 360, height: b - a }); top = 100; w.eval('veldInBeeld(document.getElementById("mapTags"))'); return top; };
    controle('het veld staat goed in beeld (ook met ruimte eronder): er schuift niets', op(120, 168) === 100, String(top));
    controle('het veld staat tegen de onderrand: omhoog tot er 60 px ruimte onder is', op(250, 298) === 166, String(top));
    controle('het veld staat (deels) boven de rand: omlaag tot het er net onder staat', op(60, 108) === 52, String(top));
    controle('ruimte maken schuift het veld zelf nooit boven de rand uit', op(110, 290) === 102, String(top));
    d.getElementById('mapNaam').focus(); await stil(20);
    controle('alleen het veld met de cursor telt', op(250, 298) === 100, String(top));
    w.close();
  }

  /* 5zEX. Pre-release review 14 dec, stap 2 (schermen): een tik in een gewone notitie zet de cursor op de plek van de tik;
     de focus blijft na opnieuw opbouwen; keuzegroepen zijn één Tab-stop met pijltjes; één bepaling van "toetsenbord
     open"; dubbeltik op Nu in Alleen morgen; taken bij een ander formaat ruimen zichzelf op. */
  if (deel('5zEX review stap 2: cursor in gewone notitie, focus houden, keuzegroepen, toetsenbord open (14 dec)')) {
    const od = onedrive('actie;Schilder\nactie;Melk\n');
    const w = await start(od); await rust(1000); const d = w.document;
    const act = (n) => w.__doen.acties.find((x) => x.naam === n);
    w.__doen.handelen([{ actie: 'zet', soort: 'item', id: act('Schilder').id, veld: 'notitie', oud: '', nieuw: 'gewone tekst zonder opmaak' }]); await stil(60);
    w.__doen.actieOpenen(act('Schilder').id); await stil(80);
    const nt = d.getElementById('actieNotitie'), lees = nt.parentNode.querySelector('.notlees');
    controle('gewone notitie in leesstand: de tekst kent zijn plek (van = 0)', nt.parentNode.classList.contains('leest') && lees.firstChild && lees.firstChild.nodeType === 3 && lees.firstChild.van === 0, String(lees.firstChild && lees.firstChild.van));
    d.caretPositionFromPoint = () => ({ offsetNode: lees.firstChild, offset: 7 });
    lees.dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: 50, clientY: 50 })); await stil(60);
    controle('een tik in een gewone notitie: de cursor staat op de plek van de tik, niet aan het eind', d.activeElement === nt && nt.selectionStart === 7 && nt.selectionEnd === 7, nt.selectionStart + ' ' + (d.activeElement && d.activeElement.id));
    delete d.caretPositionFromPoint;
    controle('het potlood is geen Tab-stop (het verdwijnt als het bewerken stopt)', nt.parentNode.querySelector('.notbewerk').tabIndex === -1);
    w.eval('actieDicht()'); await stil(60);
    /* Focus houden op de filterknoppen. */
    d.getElementById('tab-doen').click(); await stil(60); w.eval("lijstenStand.filter = 'alles'; tekenLijsten()"); await stil(40);
    const fk = (k) => d.querySelector('#doenFilters .filter[data-filter="' + k + '"]');
    fk('later').focus(); fk('later').click(); await stil(60);
    controle('filter gekozen met Enter of spatie: de focus staat op dezelfde (opnieuw opgebouwde) knop', d.activeElement === fk('later') && fk('later').getAttribute('aria-pressed') === 'true', d.activeElement && d.activeElement.className);
    { const h = d.querySelector('#doenFilters .filter[data-schakel="herhaal"]'); h.focus(); h.click(); await stil(60);
      controle('ook de schakelaar Herhaal houdt de focus', d.activeElement === d.querySelector('#doenFilters .filter[data-schakel="herhaal"]') && d.activeElement.getAttribute('aria-pressed') === 'true'); d.activeElement.click(); await stil(40); }
    { d.getElementById('doenTekst').focus(); w.eval('tekenLijsten()'); controle('staat de focus ergens anders, dan blijft hij daar', d.activeElement === d.getElementById('doenTekst')); d.getElementById('doenTekst').blur(); }
    /* Dubbeltik op Nu in Alleen morgen: de eerste tik wisselt, de dubbeltik zet terug wat er stond. */
    w.eval("filterGebaar.d = 'donker'; lijstenStand.filter = 'nu'; lijstenStand.tweede = 'morgen'; tekenLijsten()"); await stil(40);
    fk('nu').click(); fk('nu').click(); await stil(80);
    controle('dubbeltik op Nu in Alleen morgen: het blijft Alleen morgen (was: Alleen vandaag)', w.__doen.lijstenStand.tweede === 'morgen', String(w.__doen.lijstenStand.tweede));
    w.eval("lijstenStand.tweede = true; filterTik = { k: '', t: 0 }; tekenLijsten()"); fk('nu').click(); fk('nu').click(); await stil(80);
    controle('dubbeltik op Nu in Alleen vandaag: het blijft Alleen vandaag', w.__doen.lijstenStand.tweede === true, String(w.__doen.lijstenStand.tweede));
    w.eval("lijstenStand.tweede = false; lijstenStand.filter = 'alles'; filterTik = { k: '', t: 0 }; tekenLijsten()");
    /* Instellingen: keuzegroepen. */
    d.getElementById('tab-instellingen').click(); await stil(80);
    const gr = () => [...d.querySelectorAll('#doenStandaard [role="radio"]')], toets = (el, key, o) => { const e = new w.KeyboardEvent('keydown', Object.assign({ key, bubbles: true, cancelable: true }, o || {})); el.dispatchEvent(e); return e.defaultPrevented; };
    for (const bl of d.querySelectorAll('#scherm-instellingen .blok')) if (bl.querySelector('.kaart[hidden]')) bl.querySelector('.kopbalk').click();
    await stil(40);
    const uit0 = gr().find((b) => b.getAttribute('aria-checked') === 'false'); uit0.focus(); uit0.click(); await stil(60);
    controle('een keuze in Instellingen met Enter of spatie: de focus staat op de gekozen keuze', gr().includes(d.activeElement) && d.activeElement.getAttribute('aria-checked') === 'true' && d.activeElement.textContent === uit0.textContent, d.activeElement && d.activeElement.textContent);
    controle('de groep is één Tab-stop: alleen de keuze met de focus doet mee', gr().map((b) => b.tabIndex).filter((x) => x === 0).length === 1 && d.activeElement.tabIndex === 0, gr().map((b) => b.tabIndex).join());
    { const voor = d.activeElement.textContent, genomen = toets(d.activeElement, 'ArrowRight'); await stil(60);
      controle('pijl rechts: de volgende keuze is gekozen en heeft de focus', genomen && gr().includes(d.activeElement) && d.activeElement.textContent !== voor && d.activeElement.getAttribute('aria-checked') === 'true', d.activeElement && d.activeElement.textContent);
      toets(d.activeElement, 'ArrowLeft'); await stil(60);
      controle('pijl links: terug (rondom)', d.activeElement.textContent === voor && d.activeElement.getAttribute('aria-checked') === 'true');
      controle('met Alt of Ctrl doen de pijltjes hier niets', !toets(d.activeElement, 'ArrowRight', { altKey: true }) && !toets(d.activeElement, 'ArrowRight', { ctrlKey: true }) && d.activeElement.textContent === voor); }
    { /* met Tab binnenkomen op een niet-gekozen keuze: door naar de gekozen */
      gr().forEach((b) => { b.tabIndex = 0; }); d.getElementById('swCompact').focus(); toets(d.activeElement, 'Tab'); const niet = gr().find((b) => b.getAttribute('aria-checked') === 'false'); niet.focus(); await stil(20);
      controle('met Tab op een niet-gekozen keuze binnenkomen: de focus gaat naar de gekozen keuze', d.activeElement.getAttribute('aria-checked') === 'true' && gr().includes(d.activeElement), d.activeElement && d.activeElement.textContent);
      d.dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true })); d.getElementById('swCompact').focus(); niet.focus();
      controle('met een tik (geen Tab) blijft de focus op de aangetikte keuze', d.activeElement === niet); }
    /* Knoppen bij de muis: de schakelaar houdt de focus. */
    { const mm = w.matchMedia; w.matchMedia = (q) => (/hover: hover/.test(q) ? { matches: true, addEventListener() {} } : mm.call(w, q));
      w.eval('muisknoppen = true; tekenInstellingen()'); await stil(40);
      const sw = () => d.querySelector('#muisbalkLijst .sleeprij[data-id="weg"] .schakel'), was = sw().getAttribute('aria-checked'); sw().focus(); sw().click(); await stil(60);
      controle('schakelaar bij Knoppen bij de muis: de focus staat op dezelfde (opnieuw opgebouwde) schakelaar', d.activeElement === sw() && sw().getAttribute('aria-checked') !== was, d.activeElement && d.activeElement.className);
      /* Met een muis en zonder aanraakscherm is er geen toetsenbord op het scherm. */
      const hoogte = (h) => { Object.defineProperty(w, 'innerHeight', { value: h, configurable: true, writable: true }); if (w.visualViewport) Object.defineProperty(w.visualViewport, 'height', { value: h, configurable: true }); };
      const vol = w.innerHeight; d.getElementById('tab-doen').click(); await stil(40);
      d.getElementById('doenTekst').focus(); hoogte(Math.round(vol * 0.5)); w.eval('typenBijwerken()');
      controle('laptop (muis, geen aanraakscherm): een lager venster met de focus in het zoekvak is geen toetsenbord', !w.eval('toetsenbordOpen()') && !d.body.classList.contains('typen'));
      Object.defineProperty(w.navigator, 'maxTouchPoints', { value: 5, configurable: true }); w.eval('typenBijwerken()');
      controle('laptop met aanraakscherm: daar kan wel een toetsenbord op het scherm staan', w.eval('toetsenbordOpen()') && d.body.classList.contains('typen'));
      Object.defineProperty(w.navigator, 'maxTouchPoints', { value: 0, configurable: true }); w.matchMedia = mm;
      w.eval('typenBijwerken()');
      controle('telefoon: focus in het zoekvak en het zicht veel lager: toetsenbord open, tabbalk weg', d.body.classList.contains('typen'));
      d.getElementById('doenTekst').blur(); w.eval('typenBijwerken()');
      controle('zonder focus in een tekstveld is het toetsenbord niet open', !d.body.classList.contains('typen') && !w.eval('toetsenbordOpen()'));
      /* Een lager venster (Smal venster terug, telefoon gedraaid): bij de wissel van het formaat zonder focus in een veld
         is dat de nieuwe volle hoogte. */
      w.dispatchEvent(new w.Event('resize')); await stil(80);
      controle('ander formaat zonder focus in een tekstveld: dat is de nieuwe volle hoogte (ook lager)', w.eval('zicht.vol') === Math.round(vol * 0.5), String(w.eval('zicht.vol')));
      d.getElementById('doenTekst').focus(); w.eval('typenBijwerken()');
      controle('focus in het zoekvak in het lagere venster: geen toetsenbord, de tabbalk blijft (was: weg)', !d.body.classList.contains('typen'));
      hoogte(Math.round(vol * 0.2)); w.dispatchEvent(new w.Event('resize')); await stil(80);
      controle('wordt het zicht daarna met de focus in het veld veel lager, dan is het toetsenbord open; de volle hoogte blijft', d.body.classList.contains('typen') && w.eval('zicht.vol') === Math.round(vol * 0.5), String(w.eval('zicht.vol')));
      hoogte(vol); w.dispatchEvent(new w.Event('resize')); await stil(80);
      controle('hoger met de focus in het veld: de volle hoogte groeit mee', w.eval('zicht.vol') === vol && !d.body.classList.contains('typen'));
      d.getElementById('doenTekst').blur(); }
    /* Taken voor even ruimen zichzelf op. */
    { const n0 = w.eval('formaatTaken.length'); let liep = 0; w.__proef = () => { liep++; }; w.eval('bijFormaatEven(() => __proef(), 60)');
      const n1 = w.eval('formaatTaken.length'); w.dispatchEvent(new w.Event('resize')); await stil(40); const liep1 = liep; await stil(120);
      w.dispatchEvent(new w.Event('resize')); await stil(40);
      controle('een taak voor even loopt bij een ander formaat en ruimt zichzelf daarna op, ook zonder nieuwe wissel', n1 === n0 + 1 && liep1 === 1 && liep === 1 && w.eval('formaatTaken.length') === n0, n0 + ' ' + n1 + ' ' + liep1 + ' ' + liep + ' ' + w.eval('formaatTaken.length'));
      d.getElementById('tab-doen').click(); await stil(40);
      const open = async (n) => { w.__doen.actieOpenen(act(n).id); await stil(80); d.getElementById('actieNaam').focus(); await stil(20); d.getElementById('actieNotitie').focus(); await stil(20); d.getElementById('actieNaam').focus(); await slaap(1700); const t = w.eval('formaatTaken.length'); w.eval('actieDicht()'); await stil(40); return t; };
      const t1 = await open('Melk'), t2 = await open('Schilder'), t3 = await open('Melk');
      controle('het bewerkscherm drie keer openen en door de velden lopen: de taken stapelen niet op (was: drie per keer)', t1 <= n0 + 2 && t3 <= t1, n0 + ' ' + t1 + ' ' + t2 + ' ' + t3);
      w.__doen.actieOpenen(act('Melk').id); await stil(60);
      w.eval('actieDicht()'); await stil(40); }
    /* Sneltoetsen: het overzicht heeft de focus en is met het toetsenbord te schuiven. */
    w.eval('sneltoetsenTonen()'); await stil(60);
    { const t = d.querySelector('#keuze .toetsen');
      controle('Sneltoetsen: het overzicht heeft de focus (pijltjes, PageUp/Down, Home en End schuiven) en een naam', d.activeElement === t && t.tabIndex === 0 && t.getAttribute('role') === 'group' && !!t.getAttribute('aria-label'), d.activeElement && d.activeElement.className); }
    w.__doen.sluitKeuze(); await stil(20);
    /* Een tag kiezen met een toets in een zoekvak: de focus blijft in het vak. */
    w.__doen.handelen([{ actie: 'zet', soort: 'item', id: act('Melk').id, veld: 'notitie', oud: '', nieuw: '#winkel' }]); await stil(60);
    { const v = d.getElementById('doenTekst'); v.focus(); v.value = '#w'; v.dispatchEvent(new w.Event('input')); await stil(60);
      const open = !d.getElementById('tagLijst').hidden; toets(v, 'Tab'); await stil(60);
      controle('een tag kiezen met Tab in het zoekvak: de tag staat er en de focus blijft in het vak (was: weg)', open && v.value === '#winkel' && d.activeElement === v, v.value + ' ' + (d.activeElement && d.activeElement.id));
      v.value = '#w'; v.dispatchEvent(new w.Event('input')); await stil(60); d.querySelector('#tagLijst .tagoptie').click(); await stil(60);
      controle('met een tik gekozen: het vak verliest de focus (het toetsenbord sluit), zoals het was', v.value === '#winkel' && d.activeElement !== v);
      v.value = ''; v.dispatchEvent(new w.Event('input')); }
    w.close();
  }

  /* 5zFD. Smal venster onthouden (14 dec, keuze A): de stand en de vorige grootte en plek per apparaat. Opent de app smal,
     dan klopt de knop en gaat de volgende tik terug naar de oude grootte; opent hij breed (of maak je hem zelf groter),
     dan is de stand normaal. */
  /* 5zGK. De volgorde van de knoppen in de titelbalk (19 dec): Instellingen › Menu's › Titelbalk, verslepen aan de greep;
     de volgorde in de lijst is die in de balk; per apparaat bewaard; een knop die hier niet kan, houdt zijn plek. */
  if (deel('5zGK titelbalk: de volgorde van de knoppen (19 dec)')) {
    const od = onedrive('');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1200); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(60);
    const balk = (dd) => [...dd.querySelectorAll('header button')].map((b) => b.id).filter((x) => /^kop(Donker|Smal|Indeling|Klap|Gedaan)$/.test(x)).join();
    const lijst = () => [...d.querySelectorAll('#titelbalkLijst .sleeprij')].map((r) => r.dataset.id).join();
    const kopjes = [...d.querySelectorAll('header > *')].map((e) => e.id).join();
    controle('standaard: Licht/donker, Smal, Per lijst, Inklappen, Gedaan; niets bewaard', balk(d) === 'kopDonker,kopSmal,kopIndeling,kopKlap,kopGedaan' && lijst() === 'donker,indeling,klap,gedaan' && !(await w.__doen.kvGet('titelVolgorde')), [balk(d), lijst()].join(' / '));
    const sleep = async (nr, rijen) => { const g = d.querySelectorAll('#titelbalkLijst .sleeprij')[nr].querySelector('.greep'); g.dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientY: 500 }));
      w.dispatchEvent(new w.MouseEvent('pointermove', { bubbles: true, cancelable: true, clientY: 500 + rijen * 56 })); w.dispatchEvent(new w.MouseEvent('pointerup', { bubbles: true, cancelable: true, clientY: 500 + rijen * 56 })); await stil(60); };
    await sleep(3, -3);
    controle('Gedaan bovenaan gesleept: vooraan in de lijst en in de balk; Smal venster (hier niet te zien) houdt zijn plek; de rest van de kop staat er nog', lijst() === 'gedaan,donker,indeling,klap' && balk(d) === 'kopGedaan,kopDonker,kopSmal,kopIndeling,kopKlap' && (await w.__doen.kvGet('titelVolgorde')) === 'gedaan,donker,smal,indeling,klap'
      && [...d.querySelectorAll('header > *')].map((e) => e.id).slice(0, -5).join() === kopjes.split(',').slice(0, -5).join(), [lijst(), balk(d), await w.__doen.kvGet('titelVolgorde')].join(' / '));
    await titelbalkVink(w, 'klap');
    controle('een schakelaar omzetten laat de volgorde staan', lijst() === 'gedaan,donker,indeling,klap' && balk(d) === 'kopGedaan,kopDonker,kopSmal,kopIndeling,kopKlap' && (await w.__doen.kvGet('titelKlap')) === '1');
    w.close(); vensters.length = 0;
    const w2 = await start(od, null, idb); await rust(1200); const d2 = w2.document;
    controle('onthouden op dit apparaat (na opnieuw openen)', balk(d2) === 'kopGedaan,kopDonker,kopSmal,kopIndeling,kopKlap' && d2.querySelector('#titelbalkLijst .sleeprij').dataset.id === 'gedaan', balk(d2));
    w2.eval("KEUZES.titelVolgorde.lees('klap,klap,iets,donker'); weergaveToepassen()");
    controle('een bewaarde volgorde met een dubbele of onbekende naam: die vallen weg, de ontbrekende komen achteraan', balk(d2) === 'kopKlap,kopDonker,kopSmal,kopIndeling,kopGedaan' && w2.eval('titelVolgorde.join()') === 'klap,donker,smal,indeling,gedaan', [balk(d2), w2.eval('titelVolgorde.join()')].join(' / '));
    w2.eval("KEUZES.titelVolgorde.leeg(); weergaveToepassen()");
    controle('terug naar standaard: de standaardvolgorde, en er wordt niets bewaard', balk(d2) === 'kopDonker,kopSmal,kopIndeling,kopKlap,kopGedaan' && w2.eval('KEUZES.titelVolgorde.waarde()') === '', balk(d2));
    w2.close();
  }
  /* 5zFY. Inklappen in de titelbalk (17 dec, punt 10; Weergave, standaard uit): doet wat de knop in de bovenste kop doet,
     op Lijsten, in het mapscherm en in Gedaan; links van de sorteerknop (die blijft rechts); zonder zo'n knop weg. */
  /* 5zG3. Escape op een ander tabblad (17 dec): eerst maakt de browser het zoekveld leeg; daarna (leeg zoekveld, of geen
     focus) terug naar Lijsten, zoals de terugknop. Op een regel blijft Escape naar het zoekveld gaan. */
  if (deel('5zG3 Escape: zoekveld leeg, dan terug naar Lijsten (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const esc = (el) => { const e = new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); (el || d).dispatchEvent(e); return e; };
    const op = () => ['mappen', 'doen', 'gedaan', 'instellingen'].find((n) => !d.getElementById('scherm-' + n).hidden);
    d.getElementById('tab-mappen').click(); await stil(40);
    const v = d.getElementById('mapTekst'); v.focus(); v.value = 'ab';
    const e1 = esc(v); await stil(20);
    controle('Mappen, zoekveld met tekst: Escape blijft op Mappen (de browser maakt het veld leeg)', op() === 'mappen' && !e1.defaultPrevented, op());
    v.value = ''; esc(v); await stil(40);
    controle('… leeg zoekveld: Escape gaat terug naar Lijsten', op() === 'doen', op());
    d.getElementById('tab-gedaan').click(); await stil(40); d.activeElement && d.activeElement.blur && d.activeElement.blur(); esc(); await stil(40);
    controle('Gedaan zonder focus: Escape terug naar Lijsten', op() === 'doen', op());
    d.getElementById('tab-mappen').click(); await stil(40); const r = d.querySelector('#mapLijst .maprij[data-id] button'); if (r) { r.focus(); esc(r); await stil(40); }
    controle('Mappen, Escape op een regel: blijft op Mappen', !!r && op() === 'mappen', op());
    w.close();
  }
  /* 5zG4. Morgen in het menu van een regel en bij de muis (17 dec): naast Vandaag; zet de datum op morgen (uitstel weg),
     met Ongedaan maken; aan als het al morgen is. Een bewaarde keuze zonder Morgen krijgt hem naast Vandaag, in diens stand. */
  if (deel('5zG4 Morgen in het menu en bij de muis (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'mg001', velden: { naam: 'Kat', uitgesteld: '1' } }], huis)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40);
    const morgen = w.eval('verschuif(datumTekst(new Date()), 1, "dag")'), rec = () => w.__doen.modelVan(huis).items.get('mg001');
    const ic = () => (w.eval("rijMenuKeuzes({ merk: { id: 'mg001' } })").find((k) => k[0] === 'iconen') || [0, []])[1];
    const m0 = ic().map((k) => k[3]).join(), mg = ic().find((k) => k[3] === 'morgen');
    controle('de iconen: Vandaag, Morgen, Vastzetten, Belangrijk, Onbelangrijk; Morgen grijs (de ring met de pijl)', m0 === 'vandaag,morgen,vast1,priohoog,priolaag' && mg[4] === false && /morgenic uit/.test(mg[0]) && mg[0].indexOf('M10.25 8.5') !== -1, m0);
    mg[2](); await stil(80);
    controle('Morgen: de datum op morgen, het uitstel weg; melding met Ongedaan maken; daarna staat Morgen aan', rec().datum === morgen && !rec().uitgesteld && /Kat staat op morgen\./.test(d.getElementById('meldingen').textContent) && ic().find((k) => k[3] === 'morgen')[4] === true, JSON.stringify([rec().datum, rec().uitgesteld]));
    [...d.querySelectorAll('#meldingen button')].filter((k) => /Ongedaan/.test(k.textContent)).pop().click(); await stil(60);
    controle('Ongedaan maken: zonder datum en weer uitgesteld', !rec().datum && rec().uitgesteld === '1');
    controle('bij de muis: Morgen staat in de keuzes (naam en icoon)', w.eval("BALK_KNOP.morgen.naam") === 'Morgen' && /morgenic/.test(w.eval("BALK_KNOP.morgen.ic()")));
    controle('een bewaarde keuze zonder Morgen: naast Vandaag in diens stand; menu: aan', w.eval("muisbalkTekst(muisbalkLees('vandaag+,lezen+'))").indexOf('vandaag+,morgen+,lezen+') === 0 && w.eval("muisbalkTekst(muisbalkLees('vandaag-,lezen+'))").indexOf('vandaag-,morgen-,lezen+') === 0 && w.eval("muisbalkTekst(menuLees('lijsten', 'vandaag+,vast1+'))").indexOf('vandaag+,morgen+,vast1+') === 0, w.eval("muisbalkTekst(muisbalkLees('vandaag+,lezen+'))"));
    w.close();
  }
  if (deel('5zFY inklappen in de titelbalk (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lk001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'lk002', velden: { naam: 'Klussen' } },
      { actie: 'nieuw', soort: 'item', id: 'ik001', velden: { naam: 'Maaien', lijst: 'lk001' } }, { actie: 'nieuw', soort: 'item', id: 'ik002', velden: { naam: 'Lamp', lijst: 'lk002' } },
      { actie: 'nieuw', soort: 'item', id: 'ik003', velden: { naam: 'Oud gedaan', klaar: w.eval('verschuif(datumTekst(new Date()), -40, "dag")') + 'T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'ik004', velden: { naam: 'Ouder gedaan', klaar: w.eval('verschuif(datumTekst(new Date()), -80, "dag")') + 'T10:00' } }], w.__doen.gekozen)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(60);
    const k = d.getElementById('kopKlap'), boven = () => d.querySelector('#scherm-doen .alleskl');
    const zien = (e) => !!e && w.getComputedStyle(e).display !== 'none' && !e.hidden;
    controle('standaard uit: geen knop in de titelbalk; de knop in de kop is te zien', k.hidden && zien(boven()));
    d.getElementById('tab-instellingen').click(); await stil(30); await titelbalkVink(w, 'klap'); await stil(30);
    controle('Weergave › Titelbalk: Inklappen aangevinkt (bewaard); op Instellingen staat de knop er, grijs en niet te bedienen, met icoon en label', JSON.stringify(await w.__doen.kvGet('titelKlap')) === '"1"' && !k.hidden && k.disabled && !!k.querySelector('svg') && !!k.getAttribute('aria-label') && +w.getComputedStyle(k).opacity < 0.5, [k.hidden, k.disabled, k.getAttribute('aria-label')].join());
    d.getElementById('tab-doen').click(); await stil(60);
    const kn = [...d.querySelectorAll('header button')].map((b) => b.id);
    controle('op Lijsten: de knop in de titelbalk, te bedienen, met het label van de knop in de kop', !k.hidden && !k.disabled && kn.indexOf('kopKlap') !== -1 && k.getAttribute('aria-label') === boven().getAttribute('aria-label') && !!k.querySelector('svg'), [kn.join(), k.getAttribute('aria-label')].join(' / '));
    controle('… en de knop in de bovenste kop blijft daarnaast te zien (los van de titelbalk)', zien(boven()));
    const l0 = k.getAttribute('aria-label'); k.click(); await stil(60);
    controle('een tik doet wat de knop in de kop doet (alles dicht), het label volgt', l0 === 'Alles dichtklappen' && boven().getAttribute('aria-label') === 'Alles openklappen' && k.getAttribute('aria-label') === 'Alles openklappen' && d.querySelectorAll('#scherm-doen .actierij').length === 0, [l0, k.getAttribute('aria-label'), d.querySelectorAll('#scherm-doen .actierij').length].join());
    k.click(); await stil(60);
    controle('nog een tik: alles weer open; ook na opnieuw tekenen is de knop in de kop te zien', k.getAttribute('aria-label') === 'Alles dichtklappen' && d.querySelectorAll('#scherm-doen .actierij').length === 2 && zien(boven()));
    d.getElementById('tab-gedaan').click(); await stil(60);
    { const gb = () => d.querySelector('#scherm-gedaan .alleskl'), g0 = gb() && gb().getAttribute('aria-label');
      controle('in Gedaan: de knop in de eerste kop is ook te zien', zien(gb()));
      controle('in Gedaan (twee maanden): de knop, met het label van de knop in de kop', !!gb() && !k.hidden && k.getAttribute('aria-label') === g0, [!!gb(), k.hidden, g0, k.getAttribute('aria-label')].join());
      k.click(); await stil(60);
      controle('… een tik klapt Gedaan om, het label volgt', !!gb() && gb().getAttribute('aria-label') !== g0 && k.getAttribute('aria-label') === gb().getAttribute('aria-label'), [g0, gb() && gb().getAttribute('aria-label'), k.getAttribute('aria-label')].join()); }
    d.getElementById('tab-doen').click(); await stil(40); w.__doen.mapOpenen(w.__doen.gekozen); await stil(80);
    const ms = d.getElementById('mapScherm');
    controle('in het mapscherm: de knop blijft staan, grijs als er daar geen is', !ms.hidden && !k.hidden && k.disabled === !ms.querySelector('.alleskl'), [ms.hidden, k.hidden, k.disabled, !!ms.querySelector('.alleskl')].join());
    w.eval('deelDicht()'); await stil(30); d.getElementById('tab-doen').click(); await stil(60); d.getElementById('doenTekst').value = '? Maaien'; d.getElementById('doenTekst').dispatchEvent(new w.Event('input')); await stil(200);
    const zl = k.getAttribute('aria-label'); k.click(); await stil(40);
    controle('tijdens zoeken (niets in te klappen): de knop blijft staan, grijs; een tik doet niets', !boven() && !k.hidden && k.disabled && k.getAttribute('aria-label') === zl, [!!boven(), k.hidden, k.disabled].join());
    d.getElementById('doenTekst').value = ''; d.getElementById('doenTekst').dispatchEvent(new w.Event('input')); await stil(200);
    controle('zoeken leeg: de knop is weer te bedienen', !!boven() && !k.hidden && !k.disabled, [!!boven(), k.hidden, k.disabled].join());
    controle('… en de knop in de kop daar blijft te zien als hij ook in de titelbalk staat', !ms.querySelector('.alleskl') || zien(ms.querySelector('.alleskl')));
    w.eval('deelDicht()'); await stil(30); d.getElementById('tab-instellingen').click(); await stil(30); await titelbalkVink(w, 'klap'); await stil(30);
    d.getElementById('tab-doen').click(); await stil(60);
    controle('Inklappen weer uit de titelbalk: de knop in de eerste kop is terug', k.hidden && zien(boven()), [k.hidden, boven() && boven().className].join());
    w.close();
  }
  if (deel('5zFD smal venster: stand en vorige grootte onthouden na sluiten (14 dec)')) {
    const od = onedrive('actie;Melk\n'), idb = new (require('fake-indexeddb').IDBFactory)();
    const appMuis = (w) => { const mm = w.matchMedia; w.matchMedia = (q) => (/display-mode|pointer: fine|hover: hover/.test(q) ? { matches: true, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm.call(w, q)); };
    const zet = (w, k, v) => Object.defineProperty(w, k, { configurable: true, value: v });
    let w = await start(od, null, idb); await rust(1200); let d = w.document;
    Object.defineProperty(w.screen, 'availWidth', { configurable: true, value: w.outerWidth }); Object.defineProperty(w.screen, 'availHeight', { configurable: true, value: w.outerHeight });
    appMuis(w); await zetKeuze(w, 'titelSmal', '1'); w.eval('weergaveToepassen()'); await stil(30);
    const maten = [], plek = [];
    const mock = (w) => { w.resizeTo = (b, h) => { maten.push(b + 'x' + h); zet(w, 'outerWidth', b); zet(w, 'innerWidth', b - 16); zet(w, 'outerHeight', h); w.dispatchEvent(new w.Event('resize')); }; w.moveTo = (x, y) => { plek.push(x + ',' + y); zet(w, 'screenX', x); zet(w, 'screenY', y); }; };
    mock(w); zet(w, 'outerWidth', 1016); zet(w, 'innerWidth', 1000); zet(w, 'outerHeight', 700); zet(w, 'screenX', 120); zet(w, 'screenY', 80);
    for (const [k, v] of [['availWidth', 1600], ['availHeight', 1000], ['availLeft', 0], ['availTop', 0]]) Object.defineProperty(w.screen, k, { configurable: true, value: v });
    w.eval('smalKnop()'); // de knop kijkt opnieuw: het venster is niet gemaximaliseerd (anders is hij grijs en doet een tik niets)
    d.getElementById('kopSmal').click(); await stil(80);
    const bewaard = await w.eval("kvGet('smal')");
    controle('smal gezet: de stand blijft rechts (het venster is nu smal) en is met de vorige grootte en plek bewaard', w.eval('smalStand') === 'rechts' && JSON.stringify(bewaard) === JSON.stringify({ s: 'rechts', v: { b: 1016, h: 700, x: 120, y: 80 } }), w.eval('smalStand') + ' ' + JSON.stringify(bewaard));
    /* Opnieuw openen, en het venster is nog smal (zoals Edge het vaak teruggeeft). */
    w.eval("smalStand = ''; smalVorig = null"); zet(w, 'innerWidth', 360); w.eval("KEUZES.smal.lees(" + JSON.stringify(bewaard) + "); smalNakijken(); smalKnop()"); await stil(30);
    controle('opent smal: de knop zegt rechts (ingedrukt)', d.getElementById('kopSmal').getAttribute('aria-label') === 'Smal venster: rechts' && d.getElementById('kopSmal').getAttribute('aria-pressed') === 'true');
    maten.length = 0; plek.length = 0; d.getElementById('kopSmal').click(); await stil(30); d.getElementById('kopSmal').click(); await stil(80);
    controle('daarna links en dan normaal: terug naar de oude grootte en plek (die waren na sluiten kwijt)', maten.slice(-1)[0] === '1016x700' && plek.slice(-1)[0] === '120,80' && w.eval('smalStand') === '' && (await w.eval("kvGet('smal')")) === '', maten.join() + ' ' + plek.join());
    /* In een smal venster zelf groter gemaakt: normaal. */
    d.getElementById('kopSmal').click(); await stil(80); w.eval('smalTot = 0'); /* later dan het eigen formaat (16 dec) */ zet(w, 'innerWidth', 900); w.dispatchEvent(new w.Event('resize')); await stil(80);
    controle('het smalle venster zelf groter gemaakt: de stand is normaal en vergeten', w.eval('smalStand') === '' && (await w.eval("kvGet('smal')")) === '' && d.getElementById('kopSmal').getAttribute('aria-pressed') === 'false');
    w.close();
    /* Een echte herstart met een bewaarde stand, en Edge opent het venster breed: normaal. */
    w = await start(od, { smal: { s: 'links', v: { b: 1016, h: 700, x: 120, y: 80 } } }, idb); await rust(1200);
    controle('opnieuw starten met een bewaarde stand terwijl het venster breed is: normaal, de bewaarde stand vervalt', w.eval('smalStand') === '' && (await w.eval("kvGet('smal')")) === '', w.eval('smalStand'));
    controle('een rommelige bewaarde waarde wordt niet gebruikt', (w.eval("KEUZES.smal.lees({ s: 'rechts', v: { b: 'x' } }), smalStand")) === '');
    w.close();
  }

};
