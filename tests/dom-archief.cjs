'use strict';
/* DOM-tests: Gedaan en Archief. Draaien via doen-dom.cjs (DEEL=<nummer of woord> werkt zoals altijd). */
const { opslaanId, maakMap, html, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, kiesMapNaam, J, R, FORMAAT, archiefOpen, archiveer, zetKeuze , titelbalkVink , instStand, instKies, instOpties } = require('./hulp-dom.cjs');

/* De tijdlijn: alleen deze week staat per dag; oudere koppen (week, maand, jaar) staan dicht. De proeven over de regels
   en de filters zetten na elke keer tekenen alle dichte koppen open (startOud); de koppen zelf: delen 5zAJ en 5zFH. */
const startOud = async (...a) => {
  const w = await start(...a);
  w.eval("(() => { const echt = tekenLog; tekenLog = function () { for (let i = 0; i < 3; i++) { echt.apply(this, arguments); const dicht = [...document.querySelectorAll('#scherm-gedaan .gedaanlijst section')].filter((g) => g.querySelector(':scope > .klapkop [aria-expanded=\"false\"], :scope > [aria-expanded=\"false\"]')); if (!dicht.length) return; const an = gedaanStand.anders; for (const g of dicht) { const k = g.dataset.groep; if (an.has(k)) an.delete(k); else an.add(k); } } }; })()");
  return w;
};
module.exports = async () => {

  if (deel('5zAE Archief en Gedaan: namen in Lijsten en Instellingen (1 dec; 2 dec zonder de oude wachtrij)')) {
    const odA = onedrive('actie;Schilder bellen\n');
    const wA = await startOud(odA);
    await rust(2500);
    wA.document.getElementById('tab-doen').click(); await stil(30);
    controle('Gedaan is het derde tabblad (7 dec; was Archief); geen regel Gedaan onderaan Lijsten (18 dec: de tabbalk staat er altijd)', wA.document.querySelectorAll('nav button')[2].id === 'tab-gedaan' && wA.document.getElementById('tab-gedaan').getAttribute('aria-label') === 'Gedaan' && !wA.document.querySelector('#doenLijst .gedaanregel'));
    wA.document.getElementById('tab-instellingen').click(); await stil(30);
    controle('Instellingen: Gedaan bijhouden en Terugzetten kan (7 dec)', wA.document.getElementById('archiefLabel').textContent === 'Gedaan bijhouden' && wA.document.getElementById('gedaanLabel').textContent === 'Terugzetten kan');
  }

  if (deel('5zAL zoeken met / telt ook Archief (2 dec)')) {
    const od = onedrive('');
    const w = await startOud(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const club = await maak('Club');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'i8001', velden: { naam: 'Kas bijwerken' } }, { actie: 'nieuw', soort: 'item', id: 'i8002', velden: { naam: 'Kascontrole plannen', klaar: '2026-11-01T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'i8003', velden: { naam: 'Kaskraam', klaar: '2026-11-02T10:00' } }], '" + club + "'))"); archiveer(w, "acties.filter((a) => !a.open)"); await rust(2600);
    const huis = await maak('Huis');
    (w.__doen.lijstenStand.filter = 'nu', w.__doen.tekenLijsten());
    const v = d.getElementById('doenTekst'); v.focus(); v.value = '/kas'; v.dispatchEvent(new w.Event('input')); await rust(800);
    const sec = d.querySelector('#doenLijst [data-blok="zoek:' + club + '"]');
    const za = d.querySelector('#doenLijst [data-blok="zoekgedaan:' + club + '"]');
    controle('zoeken met /: in de map Club de open treffer, eronder het blok Gedaan / Archief met 2 regels (17 dec)', !!sec && sec.querySelectorAll('.zoekrij').length === 1 && !!za && za.querySelector('.kopnaam').textContent === 'Gedaan / Archief' && za.querySelectorAll('.gedaanrij').length === 2 && za.querySelectorAll('mark').length >= 2, sec ? sec.textContent : 'geen sectie');
    za.querySelector('.gedaanrij').click(); await stil(80);
    controle('tik op een regel uit Club: het venster van die regel, zonder van map te wisselen (18 dec, review punt 4); geen sprong naar het tabblad Gedaan', w.__doen.gekozen !== club && !!d.getElementById('keuze') && /Kaskraam|Kascontrole/.test(d.getElementById('keuze').textContent) && !w.eval('gedaanStand.alles'), [w.__doen.gekozen === club, !!d.getElementById('keuze')].join());
    w.__doen.sluitKeuze(); await stil(30);
    d.getElementById('tab-doen').click(); await stil(40); d.getElementById('tab-gedaan').click(); await stil(80);
    controle('daarna gewoon naar Gedaan: op Alles, het zoekvak leeg (de zoekstand blijft niet hangen)', w.eval('gedaanStand.alles') !== true && w.eval('gedaanStand.filter') === 'alles' && d.getElementById('gedaanZoek').value === '', w.eval('gedaanStand.filter'));
    w.__doen.gedaanSluiten(); v.value = '/kaskraam'; v.dispatchEvent(new w.Event('input')); await rust(400);
    controle('alleen in Gedaan gevonden: het blok Gedaan / Archief van Club, geen "Niets gevonden"', !!d.querySelector('#doenLijst [data-blok="zoekgedaan:' + club + '"] .gedaanrij') && !/Niets gevonden/.test(d.getElementById('doenLijst').textContent));
    w.close();
  }

  /* 5zC5. Review techniek punt 10: de vaste koppen (vasteKop) hebben icoon, naam en aantal. */
  if (deel('5zC5 vaste koppen: icoon, naam en aantal (5 dec)')) {
    const od = onedrive('');
    const w = await startOud(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const club = await maak('Club');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l5001', velden: { naam: 'Kas' } },
      { actie: 'nieuw', soort: 'item', id: 'i5001', velden: { naam: 'Kas bijwerken', lijst: 'l5001' } }, { actie: 'nieuw', soort: 'item', id: 'i5002', velden: { naam: 'Kasboek printen', lijst: 'l5001' } },
      { actie: 'nieuw', soort: 'item', id: 'i5003', velden: { naam: 'Kascommissie' } }], club)); await stil(60);
    const kop = (sel) => { const k = d.querySelector(sel); return k ? [k.querySelector('svg') ? 'icoon' : '-', (k.querySelector('.kopnaam') || {}).textContent, (k.querySelector('.tal') || {}).textContent, k.className].join('|') : 'geen'; };
    d.getElementById('tab-doen').click(); await stil(30);
    const v = d.getElementById('doenTekst'); v.focus(); v.value = '/kas'; v.dispatchEvent(new w.Event('input')); await rust(800);
    controle('zoeken met /: kop van de map met mapicoon, naam en aantal (3)', kop('#doenLijst [data-blok="zoek:' + club + '"] .kopbalk') === 'icoon|Club|3|kopbalk grijs', kop('#doenLijst [data-blok="zoek:' + club + '"] .kopbalk'));
    v.value = '@Club'; v.dispatchEvent(new w.Event('input')); await rust(800);
    controle('zoeken met @: kop per lijst met lijsticoon, "map · lijst" en aantal; Map? zonder lijst apart', kop('#doenLijst [data-blok="at:' + club + ':l5001"] .kopbalk') === 'icoon|Club · Kas|2|kopbalk lijstkop'
      && kop('#doenLijst [data-blok="at:' + club + ':"] .kopbalk') === 'icoon|Club · Lijst?|1|kopbalk lijstkop zonderlijst', kop('#doenLijst [data-blok="at:' + club + ':l5001"] .kopbalk') + ' / ' + kop('#doenLijst [data-blok="at:' + club + ':"] .kopbalk'));
    v.value = ''; v.dispatchEvent(new w.Event('input')); v.blur(); await stil(40);
    (w.__doen.toonScherm('mappen'), w.__doen.mapOpenen(club)); await stil(60);
    const mv = d.getElementById('mapTekst'); mv.value = 'kas'; mv.dispatchEvent(new w.Event('input')); await stil(60);
    controle('mapscherm, typen: kop "Acties en notities" met het aantal (3)', kop('#mapTreffers .kopbalk') === '-|Acties en notities|3|kopbalk', kop('#mapTreffers .kopbalk'));
    /* Filterknoppen (filterKleuren): gekozen een vlak met een wit icoon, de rest geen vlak en het icoon in de filterkleur. */
    const lijn = (b) => (b.querySelector('svg [stroke]') || b.querySelector('svg') || { getAttribute: () => '' }).getAttribute('stroke');
    const wit = (b) => /^#FFFFFF$/i.test(lijn(b));
    w.__doen.toonScherm('doen'); w.__doen.lijstenStand.filter = 'nu'; w.__doen.tekenLijsten(); await stil(40);
    const fl = [...d.querySelectorAll('#doenFilters .filter')], gek = fl.find((b) => b.getAttribute('aria-pressed') === 'true');
    controle('Lijsten: het gekozen filter wit op een vlak, de andere in hun kleur zonder vlak', !!gek && wit(gek) && !!gek.style.background && fl.filter((b) => b !== gek).every((b) => !wit(b) && b.style.background === ''), fl.map((b) => lijn(b) + '/' + b.style.background).join(' '));
    d.getElementById('tab-gedaan').click(); await stil(60);
    const lf = [...d.querySelectorAll('.gedaanfilter')], lgek = lf.find((b) => b.getAttribute('aria-checked') === 'true');
    controle('Archief: het gekozen filter wit op een vlak, de andere in hun kleur zonder vlak (ook zonder vlak vanuit de knop zelf)', !!lgek && wit(lgek) && !!lgek.style.background && lf.filter((b) => b !== lgek).every((b) => !wit(b) && w.getComputedStyle(b).backgroundColor.replace(/\s/g, '') in { 'rgba(0,0,0,0)': 1, transparent: 1 }),
      lf.map((b) => lijn(b) + '/' + w.getComputedStyle(b).backgroundColor).join(' '));
    d.getElementById('tab-instellingen').click(); await stil(60);
    const sk = [...d.querySelectorAll('#doenStandaard .doenkeuze')], sgek = sk.find((b) => b.getAttribute('aria-checked') === 'true');
    controle('Standaard tonen: het gekozen wit op een vlak, de andere in hun kleur', !!sgek && wit(sgek) && sk.filter((b) => b !== sgek).every((b) => !wit(b)), sk.map(lijn).join(' '));
    w.close();
  }
  /* 5z11. Archief: afvinken komt in Archief; een regel weggooien vraagt eerst. */
  if (deel('5z11 Archief: afvinken komt in Archief; een regel weggooien vraagt eerst')) {
    const odH = onedrive('actie;Afval;datum=2026-11-28;herhaal=week\nactie;Bellen;notitie=Na tienen\n');
    const wH2 = await startOud(odH); await rust(800); const dH2 = wH2.document;
    dH2.getElementById('tab-doen').click(); await stil(30);
    (wH2.__doen.lijstenStand.filter = 'alles', wH2.__doen.tekenLijsten());
    const rondje = (n) => [...dH2.querySelectorAll('#doenLijst .actierij')].find((r) => r.textContent.includes(n)).querySelector('.rondje');
    rondje('Afval').click(); rondje('Bellen').click(); await slaap(1700); await rust(2600);
    const tA = R(odH.bestanden['doen.json'].tekst);
    controle('afvinken: nog niet in het archief (1 dec), wel in Gedaan (7 dec: het tabblad)', !/^archief;/m.test(tA) && wH2.eval('gedaanRegels().length') === 2, tA);
    archiveer(wH2, "acties.filter((a) => !a.open)"); await stil(30); await rust(2600);
    const tH = R(odH.bestanden['doen.json'].tekst);
    controle('historie: archiefknop zet gedaan (ook herhalend) in Archief, met datum, herhaal en notitie; acties weg', (tH.match(/^archief;(Afval|Bellen);tijd=\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/gm) || []).length === 2
      && /^archief;Afval;.*herhaal=week/m.test(tH) && /^archief;Bellen;.*notitie=Na tienen/m.test(tH) && !/^actie;Bellen/m.test(tH), tH);
    dH2.getElementById('tab-gedaan').click(); await stil(50); await archiefOpen(dH2);
    controle('het tabblad Gedaan', !dH2.getElementById('scherm-gedaan').hidden && dH2.getElementById('tab-gedaan').getAttribute('aria-current') === 'page');
    const hs = dH2.getElementById('gedaanScherm');
    controle('historie: zonder tijdstip', !dH2.querySelector('#gedaanScherm .gedaanrij .tijd'));
    controle('historie: scherm met de regels, zoekbalk onderaan, Doen-balk weg', !hs.hidden && hs.querySelectorAll('.gedaanrij').length === 2 && !dH2.getElementById('balk-gedaan').hidden && dH2.getElementById('balk-doen').hidden);
    [...hs.querySelectorAll('.gedaanrij')].find((r) => /Bellen/.test(r.textContent)).click(); await stil(20);
    { const k = dH2.getElementById('keuze');
      controle('tik op een gearchiveerde regel: eerst het leesvenster (8 dec), met het potlood; geen inbox-knop (Opnieuw staat in het bewerkvenster)', !!k && !!k.querySelector('.leesnaam') && k.querySelector('.leesnaam').textContent === 'Bellen' && !k.querySelector('#lzNaam') && !!k.querySelector('.lsbewerk') && !k.querySelector('.lsterug'));
      k.querySelector('.lsbewerk').click(); await stil(20); }
    const vH = dH2.getElementById('keuze');
    controle('historie: tik op een regel: velden Actie, Datum, Tijd (geen winkel); onderin prullenbak, Opnieuw (icoon), Opslaan (28 nov)', !!vH && vH.querySelector('#lzNaam').value === 'Bellen' && vH.querySelector('#lzDatum').value === wH2.__doen.datumTekst(new Date()) && /^\d\d:\d\d$/.test(vH.querySelector('#lzTijd').value) && !vH.querySelector('#lzWinkel')
      && vH.querySelector('.bewerkknoppen').firstElementChild.classList.contains('prul') && vH.querySelector('.opnknop').getAttribute('aria-label') === 'Opnieuw' && vH.querySelector('#lzOpslaan').textContent === 'Opslaan', vH && vH.innerHTML.slice(0, 200));
    vH.querySelector('.bewerkknoppen .opnknop').click(); await stil(30);
    const bellen = () => wH2.__doen.acties.find((a) => a.naam === 'Bellen');
    controle('historie: Opnieuw na archiveren (6 dec): nieuwe actie in Nieuw met de notitie, zonder datum; erheen gesprongen (Lijsten, blok Nieuw); de regel blijft; melding met Ongedaan maken', !!bellen() && bellen().open && bellen().datum === '' && wH2.__doen.huidigModel().items.get(bellen().id).notitie === 'Na tienen' && wH2.__doen.huidigModel().items.get(bellen().id).inbox === '1'
      && !dH2.getElementById('scherm-doen').hidden && !!dH2.querySelector('#doenLijst [data-blok="nieuw"] .actierij[data-id="' + bellen().id + '"]')
      && wH2.__doen.huidigModel().archief.size === 2 && [...dH2.querySelectorAll('.melding')].some((m) => /Bellen staat weer in Nieuw/.test(m.textContent) && /Ongedaan maken/.test(m.textContent)), [!!dH2.querySelector('#doenLijst [data-blok="nieuw"] .actierij[data-id="' + (bellen() || {}).id + '"]'), wH2.__doen.huidigModel().archief.size]);
    [...[...dH2.querySelectorAll('.melding')].find((m) => /staat weer in Nieuw/.test(m.textContent)).querySelectorAll('button')].find((b) => /Ongedaan maken/.test(b.textContent)).click(); await stil(30);
    controle('historie: Ongedaan maken: nieuwe actie weer weg', !bellen());
    wH2.eval("gedaanOpnieuw(Array.from(centraalModel.archief.values()).find((x) => x.naam === 'Afval').id)"); await stil(20);
    controle('historie: Opnieuw bij een (herhalende) actie die al open staat: alleen zeggen', /Afval staat al open/.test((dH2.getElementById('m-alopen') || {}).textContent || '') && !dH2.getElementById('m-opnieuw')); // eigen melding-id (review 7 dec)
    dH2.getElementById('tab-gedaan').click(); await stil(50); await archiefOpen(dH2); // Opnieuw sprong naar Lijsten (6 dec)
    [...hs.querySelectorAll('.gedaanrij')].find((r) => /Bellen/.test(r.textContent)).click(); await stil(20);
    dH2.querySelector('#keuze .lsbewerk').click(); await stil(20);
    dH2.querySelector('#keuze .bewerkknoppen .prul').click(); await rust(2600);
    controle('historie: prullenbak: regel weg bij allebei, met Ongedaan maken', !/^archief;Bellen/m.test(R(odH.bestanden['doen.json'].tekst)) && /^archief;Afval/m.test(R(odH.bestanden['doen.json'].tekst)) && hs.querySelectorAll('.gedaanrij').length === 1 && [...dH2.querySelectorAll('.melding')].some((m) => /Bellen verwijderd/.test(m.textContent)));
    dH2.getElementById('tab-doen').click(); await stil(30);
    controle('historie: naar Lijsten, balken goed', dH2.getElementById('scherm-gedaan').hidden && !dH2.getElementById('balk-doen').hidden && dH2.getElementById('balk-gedaan').hidden);
    wH2.close();
  }
  if (deel('5z9g terugzetten uit Gedaan (Archief pas bij archiveren, 1 dec)')) {
    const od = onedrive('actie;Bellen\nactie;Mailen\n');
    const w = await startOud(od); await rust(1500); const d = w.document;
    const rij = (n) => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === n);
    for (const n of ['Bellen', 'Mailen']) { rij(n).querySelector('.rondje').click(); await slaap(1700); }
    controle('twee keer afgevinkt: nog niets in Archief (pas bij archiveren, 1 dec)', w.__doen.model.archief.size === 0);
    w.eval("gedaanTerug(acties.find((a) => a.naam === 'Bellen').id, 'item')"); await stil(30);
    controle('Terugzetten in Gedaan: Bellen weer open; Archief leeg', w.__doen.acties.find((a) => a.naam === 'Bellen').open && w.__doen.model.archief.size === 0);
    const v = d.getElementById('doenTekst'); v.value = 'Mailen'; v.dispatchEvent(new w.Event('input')); d.defaultView.__doen.actieToevoegen(); await stil(30);
    controle('opnieuw intypen: een open Mailen', w.__doen.acties.some((a) => a.naam === 'Mailen' && a.open));
    w.close();
    /* Een regel in Archief van vóór 1 dec (toen kwam afvinken meteen in Archief): terugzetten haalt hem weg. */
    const t = new Date(Date.now() - 864e5).toISOString().slice(0, 16);
    const od2 = onedrive('actie;Schuur;klaar=' + t + '\narchief;Schuur;tijd=' + t + '\n');
    const w2 = await startOud(od2); await rust(1500); const d2 = w2.document;
    w2.eval("gedaanTerug(acties.find((a) => a.naam === 'Schuur').id, 'item')"); await stil(30);
    controle('oude Archief-regel (van vóór 1 dec): terugzetten uit Gedaan haalt hem weg', w2.__doen.acties.find((a) => a.naam === 'Schuur').open && w2.__doen.model.archief.size === 0, w2.__doen.model.archief.size + '');
    w2.close();
  }
  /* 5zAJ. De tijdlijn: deze week per dag, daarvoor per week binnen de maand, eerder dit jaar per maand, vorige jaren per
     jaar met de maanden erin. Vanzelf open: vandaag en gisteren; de rest staat dicht; zelf klappen blijft. */
  if (deel('5zAJ Gedaan: de tijdlijn en wat open staat (15 dec)')) {
    const od = onedrive('archief;A;tijd=2026-12-15T09:00\narchief;B;tijd=2026-12-14T09:00\narchief;C;tijd=2026-12-13T09:00\narchief;D;tijd=2026-12-07T09:00\narchief;E;tijd=2026-12-06T09:00\narchief;F;tijd=2026-12-01T09:00\narchief;G;tijd=2026-11-30T09:00\narchief;H;tijd=2026-11-02T09:00\narchief;I;tijd=2026-01-05T09:00\narchief;J;tijd=2025-12-31T09:00\narchief;K;tijd=2025-03-01T09:00\narchief;L;tijd=2024-07-07T09:00\n');
    od.klokVoor = new Date(2026, 11, 15, 12, 0).getTime() - Date.now(); // dinsdag 15 dec 2026
    const w = await start(od, { gedaanOpen: 'recent' }); /* een oude bewaarde stand telt niet meer (18 dec) */ await rust(800); const d = w.document;
    const ind = (vd) => w.eval("gedaanIndeling(gedaanRegels(), '" + vd + "')").map((g) => g.sleutel + '=' + g.titel + '=' + g.regels.map((x) => x.naam).join('') + (g.kinderen ? '[' + g.kinderen.map((k) => k.titel + '=' + k.regels.map((x) => x.naam).join('')).join(';') + ']' : '')).join(' | ');
    controle('indeling op di 15 dec: dagen, Vorige week, de rest van de maand, maanden, jaren met maanden',
      ind('2026-12-15') === "2026-12-15=Vandaag · di 15 dec=A | 2026-12-14=Gisteren · ma 14 dec=B | w:2026-12-07=Vorige week · 7 – 13 dec=CD | w:2026-11-30=1 – 6 dec=EF | m:2026-11=November=GH | m:2026-01=Januari=I | j:2025=2025=JK[December=J;Maart=K] | j:2024=2024=L[Juli=L]", ind('2026-12-15'));
    controle('op di 8 dec: de vorige week loopt over de maandgrens en blijft één kop (30 nov – 6 dec); daarvoor november', ind('2026-12-08').includes('w:2026-11-30=Vorige week · 30 nov – 6 dec=EFG | m:2026-11=November=H'), ind('2026-12-08'));
    controle('op wo 2 dec: 30 nov en 1 dec zijn deze week (dagen), geen weekkoppen', ind('2026-12-02').includes('2026-12-01=Di 1 dec=F | 2026-11-30=Ma 30 nov=G | m:2026-11=November=H') && !/w:/.test(ind('2026-12-02')), ind('2026-12-02'));
    controle('op di 10 mrt: de week van 23 feb heeft in maart één dag: "1 mrt"', w.eval("gedaanIndeling([{ naam: 'X', tijd: '2026-03-01T09:00' }], '2026-03-10')[0].titel") === '1 mrt');
    d.getElementById('tab-gedaan').click(); await stil(60);
    const hs = d.getElementById('gedaanScherm');
    const stand = () => [...hs.querySelectorAll('.gedaanlijst section')].map((g) => g.dataset.groep + (g.querySelector('.klapkop [aria-expanded]').getAttribute('aria-expanded') === 'true' ? '+' : '') + g.querySelectorAll(':scope > .lijst > .gedaanrij').length).join();
    controle('Gedaan opent altijd met vandaag en gisteren open (18 dec), de rest dicht en leeg; geen instelling meer', !('gedaanOpen' in w.eval('KEUZES')) && stand() === '2026-12-15+1,2026-12-14+1,w:2026-12-070,w:2026-11-300,m:2026-110,m:2026-010,j:20250,j:20240', stand());
    controle('koppen: maand in de accentkleur (maandkop), jaar (jaarkop), week en dag gewoon; elke kop met het aantal', hs.querySelector('[data-groep="m:2026-11"] .kopbalk').classList.contains('maandkop') && hs.querySelector('[data-groep="j:2025"] .kopbalk').classList.contains('jaarkop') && !hs.querySelector('[data-groep="w:2026-12-07"] .maandkop') && hs.querySelector('[data-groep="j:2025"] .tal').textContent === '2');
    { d.querySelector('[data-groep="j:2025"] .kopbalk').click(); await stil(30);
      controle('een jaar open: zijn maanden als koppen, dicht', /j:2025\+0,m:2025-120,m:2025-030/.test(stand()) && !!hs.querySelector('[data-groep="j:2025"] .jaarinhoud'), stand());
      d.querySelector('[data-groep="m:2025-03"] .kopbalk').click(); await stil(30);
      const r = hs.querySelector('[data-groep="m:2025-03"] .gedaanrij');
      controle('een maand open: de regels met de dag klein rechts, zonder jaar; in een dag geen datum', !!r && r.querySelector('.wdat').textContent === 'za 1 mrt' && !hs.querySelector('[data-groep="2026-12-15"] .wdat'), r && r.textContent);
      controle('de datum staat naast de naam (de naam kapt af, nooit eroverheen), en zonder vandaag of gisteren', r.querySelector('.nmrij > .nm + .wdat') !== null && w.eval("gedaanRegelKnop({ id: 'x', naam: 'X', tijd: datumTekst(new Date()) + 'T09:00' }, datumTekst(new Date()), false, true).querySelector('.wdat').textContent") === 'di 15 dec');
      controle('tik op vandaag: dicht; gisteren blijft open', (hs.querySelector('[data-groep="2026-12-15"] .kopbalk').click(), await stil(30), /2026-12-150,2026-12-14\+1/.test(stand())), stand());
      d.getElementById('tab-doen').click(); await stil(30); d.getElementById('tab-gedaan').click(); await stil(40);
      controle('ander tabblad en terug: weer vandaag en gisteren open (zelf klappen geldt zolang je op het tabblad bent)', stand().startsWith('2026-12-15+1,2026-12-14+1,w:2026-12-070') && !/j:2025\+/.test(stand()), stand()); }
    d.getElementById('gedaanZoek').value = 'k'; d.getElementById('gedaanZoek').dispatchEvent(new w.Event('input')); await stil(30);
    controle('tijdens zoeken alles open: het jaar en zijn maand met de treffer', stand() === 'j:2025+0,m:2025-03+1' && [...hs.querySelectorAll('.gedaanlijst .klapkop [aria-expanded]')].every((k) => k.getAttribute('aria-expanded') === 'true'), stand());
    w.close();
  }

  /* 5zFH. De tijdlijn op lastige dagen (15 dec, review punt 1 en 13): maandag (gisteren is zondag, in de vorige
     week), zondag, de 1e van de maand en het begin van het jaar. Gisteren is altijd een dag; de vorige week altijd één
     kop, ook over de maand- of jaargrens. Met een klok ver vooruit (de testaanmelding volgt die klok). */
  if (deel('5zFH Gedaan: tijdlijn op maandag, zondag, de 1e en 2 januari (15 dec)')) {
    const data = 'archief;A;tijd=2026-12-15T09:00\narchief;B;tijd=2026-12-14T09:00\narchief;C;tijd=2026-12-13T09:00\narchief;D;tijd=2026-12-07T09:00\narchief;E;tijd=2026-12-06T09:00\narchief;F;tijd=2026-12-01T09:00\narchief;G;tijd=2026-11-30T09:00\narchief;H;tijd=2026-11-02T09:00\n';
    const open = async (klok, keuzes, extra) => {
      const od = onedrive(data + (extra || '')); od.klokVoor = klok.getTime() - Date.now();
      const w = await start(od, keuzes); await rust(800); w.document.getElementById('tab-gedaan').click(); await stil(60);
      const stand = () => [...w.document.querySelectorAll('#gedaanScherm .gedaanlijst section')].map((g) => g.dataset.groep + (g.querySelector('.klapkop [aria-expanded]').getAttribute('aria-expanded') === 'true' ? '+' : '') + '=' + g.querySelector('.kopnaam').textContent).join(' | ');
      return { w, stand };
    };
    { const { w, stand } = await open(new Date(2026, 11, 14, 12, 0), {}); // maandag, standaard En gisteren
      controle('maandag 14 dec (standaard): vandaag en gisteren (zondag) als dag en open; de vorige week zonder zondag, dicht', stand().startsWith('2026-12-15=Morgen · di 15 dec | 2026-12-14+=Vandaag · ma 14 dec | 2026-12-13+=Gisteren · zo 13 dec | w:2026-12-07=Vorige week · 7 – 12 dec | w:2026-11-30=1 – 6 dec | m:2026-11=November'), stand());
      w.close(); }
    { const { w, stand } = await open(new Date(2026, 11, 13, 12, 0), { gedaanOpen: 'vorige' }); // zondag; een oude stand telt niet
      controle('zondag 13 dec: de week (7 – 13) per dag, alleen vandaag open (gisteren leeg); de vorige week (30 nov – 6 dec, over de maandgrens) één kop, dicht', /2026-12-13\+=Vandaag · zo 13 dec \| 2026-12-07=Ma 7 dec \| w:2026-11-30=Vorige week · 30 nov – 6 dec \| m:2026-11=November$/.test(stand()), stand());
      w.close(); }
    { const { w, stand } = await open(new Date(2026, 11, 3, 12, 0), {}); // donderdag 3 dec
      controle('do 3 dec: 30 nov en 1 dec zijn dagen (deze week, dicht), de vorige week bestaat (23 – 29 nov) maar heeft niets; november dicht', /2026-12-01=Di 1 dec \| 2026-11-30=Ma 30 nov \| m:2026-11=November$/.test(stand()), stand());
      w.close(); }
    { const { w, stand } = await open(new Date(2027, 0, 2, 12, 0), {}, 'archief;M;tijd=2026-12-27T09:00\narchief;N;tijd=2026-12-20T09:00\narchief;O;tijd=2027-01-01T09:00\n'); // zaterdag 2 jan
      controle('za 2 jan 2027: gisteren (1 jan) een dag, open; de vorige week (21 – 27 dec, vorig jaar) één kop, dicht; de rest van 2026 in de jaarkop, dicht', /^2027-01-01\+=Gisteren · vr 1 jan \| w:2026-12-21=Vorige week · 21 – 27 dec \| j:2026=2026$/.test(stand()), stand());
      w.close(); }
  }

  if (deel('5zAB Gedaan: gedane items en het archief samen, los van het filter van Lijsten (1 dec; 7 dec één logboek)')) {
    const n = new Date(), vd = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
    const od = onedrive('actie;Bellen;datum=' + vd + '\nactie;Schuur\nactie;Afval;datum=' + vd + ';herhaal=week\narchief;Oud;tijd=2026-11-01T10:00\n');
    const w = await startOud(od, { gedaanOpen: 'recent' }); /* alleen vandaag open; startOud klapt de rest open */ await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten());
    for (const nm of ['Bellen', 'Schuur', 'Afval']) w.__doen.actieAfvinken(w.__doen.acties.find((a) => a.naam === nm && a.open));
    await slaap(1700); await rust(2000);
    const tal = () => String(w.eval('gedaanRegels().length'));
    controle('Gedaan: 3 gedaan en 1 gearchiveerd = 4', tal() === '4', tal());
    (w.__doen.lijstenStand.filter = 'herhaal', w.__doen.tekenLijsten()); await stil(20);
    d.getElementById('tab-gedaan').click(); await stil(50); await archiefOpen(d);
    const hs = d.getElementById('gedaanScherm');
    controle('Gedaan opent op Alles, los van het filter van Lijsten (2 dec): alle vier', hs.querySelectorAll('.gedaanrij').length === 4 && !!hs.querySelector('.wdkop .gedaanfilter.aan') && hs.querySelector('.wdkop .gedaanfilter.aan').dataset.filter === 'alles', hs.innerHTML.slice(0, 300));
    const fl = () => [...hs.querySelectorAll('.wdkop .gedaantijd .gedaanfilter')], hk = () => hs.querySelector('.wdkop .gedaanherhaal');
    { const h = hs.querySelector('.gedaangroep .kopnaam').textContent, v = w.eval("(() => { const d = datumTekst(new Date()), x = new Date(); return 'Vandaag · ' + WEEKDAGEN[x.getDay()] + ' ' + x.getDate() + ' ' + MAANDEN[x.getMonth()]; })()");
      controle('dagkop in Gedaan zoals in Lijsten: een punt na vandaag ("Vandaag · di 15 dec")', h === v, h + ' / ' + v); }
    controle('de filterbalk zoals op Lijsten: links het doosje, de vlag en herhaal, rechts het lege hokje Selecteren (19 dec: geen aparte indelingsknop meer); één gekozen (Alles); elk met zijn aantal', fl().map((b) => b.dataset.filter + (b.getAttribute('aria-checked') === 'true' ? '*' : '') + b.querySelector('.n').textContent).join() === 'alles*4,volg0,herhaal1'
      && hs.querySelector('.gedaanfilters > [role="radiogroup"]').getAttribute('aria-owns').split(' ').length === 3 && !!hk() && [...hs.querySelector('.gedaantijd').children].map((x) => x.dataset.filter || x.className).join() === 'alles,volg,herhaal,gedaanruimte,gedaankiesknop' && hk().getAttribute('aria-label') === 'Alleen herhalend, 1', fl().map((b) => b.dataset.filter + b.textContent).join());
    hk().click(); await stil(30);
    controle('Herhaal aan: alleen de gedane kopie van Afval (nog niet gearchiveerd); Lijsten houdt zijn filter', hs.querySelectorAll('.gedaanrij').length === 1 && /Afval/.test(hs.querySelector('.gedaanrij').textContent) && hk().getAttribute('aria-checked') === 'true' && w.__doen.lijstenStand.filter === 'herhaal' && d.activeElement === hk());
    archiveer(w, "acties.filter((a) => !a.open && a.van)"); await rust(2600);
    const t = R(od.bestanden['doen.json'].tekst);
    controle('de kopie gearchiveerd: in Gedaan blijft hij bij Herhaal staan', (t.match(/^archief;Afval;/gm) || []).length === 1 && hs.querySelectorAll('.gedaanrij').length === 1 && tal() === '4', t);
    d.getElementById('tab-doen').click(); await stil(30);
    d.getElementById('tab-gedaan').click(); await stil(50); await archiefOpen(d);
    controle('opnieuw openen: weer Alles, Herhaal uit', d.querySelector('#gedaanScherm .wdkop .gedaanfilter.aan').dataset.filter === 'alles' && d.querySelector('#gedaanScherm .gedaanherhaal').getAttribute('aria-checked') === 'false' && d.getElementById('gedaanScherm').querySelectorAll('.gedaanrij').length === 4);
    w.close();
  }
  if (deel('5zAM Gedaan: de filters alles, vlag en herhaal, één tegelijk (2 dec; 15 dec zonder tijdfilters)')) {
    const dg = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    const od = onedrive('archief;Vandaag;tijd=' + dg(0) + 'T09:00;volledig=1\narchief;Week;tijd=' + dg(7) + 'T09:00;volledig=1;herhaal=week\narchief;Acht;tijd=' + dg(8) + 'T09:00;volledig=1\narchief;Veertig;tijd=' + dg(40) + 'T09:00;volledig=1;herhaal=maand\narchief;Oud;tijd=' + dg(120) + 'T09:00\n');
    const w = await startOud(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    (w.__doen.lijstenStand.filter = 'nu', w.__doen.tekenLijsten()); await stil(20);
    d.getElementById('tab-gedaan').click(); await stil(50); await archiefOpen(d);
    const hs = d.getElementById('gedaanScherm'), nm = () => [...hs.querySelectorAll('.gedaanrij .nm')].map((x) => x.textContent).join(',');
    const kies = async (f) => { hs.querySelector('.gedaantijd .gedaanfilter[data-filter="' + f + '"]').click(); await stil(30); await archiefOpen(d); };
    controle('Alles: vijf regels', nm() === 'Vandaag,Week,Acht,Veertig,Oud', nm());
    await kies('herhaal');
    controle('Herhaal: alleen de herhalende, de knop gekozen en met focus', nm() === 'Week,Veertig' && d.activeElement === hs.querySelector('.gedaantijd .aan') && hs.querySelector('.gedaantijd .aan').dataset.filter === 'herhaal', nm());
    controle('het doosje houdt het totaal (5), los van het filter', hs.querySelector('.gedaanalles .n').textContent === '5');
    await kies('herhaal');
    controle('nog een tik op Herhaal: het filter blijft, de indeling wisselt naar per lijst (19 dec; was terug naar Alles)', nm().split(',').length === 2 && hs.querySelector('.gedaantijd .aan').dataset.filter === 'herhaal' && !!hs.querySelector('.gedaanlijstkop') && hs.querySelector('.gedaanalles').dataset.indeling === 'lijst', nm());
    hs.querySelector('.gedaantijd .gedaanfilter[data-filter="alles"]').click(); await stil(30); await archiefOpen(d);
    controle('een tik op het doosje: terug naar Alles (de indeling blijft per lijst)', nm().split(',').length === 5 && hs.querySelector('.gedaantijd .aan').dataset.filter === 'alles' && !!hs.querySelector('.gedaanlijstkop'));
    await kies('alles');
    controle('nog een tik op het doosje: weer per periode', !hs.querySelector('.gedaanlijstkop') && hs.querySelector('.gedaanalles').dataset.indeling === 'periode');
    await kies('herhaal');
    controle('een filter verandert Lijsten niet', w.__doen.lijstenStand.filter === 'nu');
    d.getElementById('tab-doen').click(); await stil(30);
    d.getElementById('tab-gedaan').click(); await stil(50); await archiefOpen(d);
    controle('opnieuw openen: Alles', hs.querySelector('.gedaantijd .aan').dataset.filter === 'alles' && nm().split(',').length === 5, nm());
    await kies('herhaal');
    d.getElementById('gedaanZoek').value = 'acht'; w.eval('tekenLog()'); await stil(20);
    controle('zoeken binnen het filter: niets gevonden', /Niets gevonden/.test(hs.querySelector('.gedaanlijst').textContent));
    await kies('alles');
    controle('zoeken + Alles: Acht', nm() === 'Acht', nm());
    controle('sneltoetsen in Gedaan: Alt+5 is het doosje, Alt+6 doet niets', w.eval("filterToets({ n: 0 })") === true && w.eval("filterToets({ n: 1 })") === false);
    w.close();
  }
  if (deel('5zAN Archief bijhouden: Uit in de lijst, geen schakelaar (2 dec)')) {
    const od = onedrive('archief;Een;tijd=2026-11-01T10:00\narchief;Twee;tijd=2026-11-02T10:00\narchief;Drie;tijd=2026-11-03T10:00\n');
    const w = await startOud(od); await rust(800); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(30);
    const veld = () => d.querySelector('#archiefBewaren span').textContent;
    const open = async () => { d.getElementById('archiefBewaren').click(); await stil(20); return [...d.querySelectorAll('#keuze .optie')]; };
    const lijst = (o) => o.map((b) => b.textContent + (b.getAttribute('aria-current') === 'true' ? '*' : '') + (b.disabled ? '-' : '')).join();
    let o = await open();
    controle('venster: Uit en de aantallen in één lijst, geen schakelaar', lijst(o) === 'Uit,50 regels,100 regels,250 regels,500 regels*,1000 regels,2500 regels,5000 regels' && !d.querySelector('#keuze .schakel') && veld() === '500', lijst(o) + ' ' + veld());
    o[1].click(); await stil(50);
    controle('50 kiezen (meer dan er zijn): meteen, zonder vraag', !d.getElementById('keuze') && veld() === '50' && w.__doen.archiefBewaren(w.__doen.model) === 50, veld());
    o = await open(); o[0].click(); await stil(30);
    const k = d.getElementById('keuze');
    controle('Uit kiezen met regels: eerst de vraag', !!k && /Alle 3 gearchiveerde regels uit Gedaan verwijderen\?/.test(k.textContent), k && k.textContent);
    [...k.querySelectorAll('.knop')].find((b) => b.textContent === 'Verwijderen').click(); await stil(50); await rust(2600);
    controle('Uit: veld "Uit", Archief leeg', veld() === 'Uit' && w.__doen.archiefBewaren(w.__doen.model) === 0 && w.__doen.huidigModel().archief.size === 0, veld());
    o = await open();
    controle('bij Uit: Uit gekozen, de aantallen gewoon te kiezen', lijst(o) === 'Uit*,50 regels,100 regels,250 regels,500 regels,1000 regels,2500 regels,5000 regels', lijst(o));
    o[4].click(); await stil(50);
    controle('weer aan: 500', veld() === '500' && w.__doen.archiefBewaren(w.__doen.model) === 500, veld());
    w.close();
  }
  /* 5zBZ. Een kortere bewaartijd of Archief kleiner: de vraag telt over alle mappen (review 5 dec, punt 12). Online eerst
     alle mappen ophalen; offline wat er is, met "Minstens". */
  if (deel('5zBZ bewaartijd en Archief: de vraag telt alle mappen (5 dec)')) {
    const fmt = /const FORMAAT = '([^']+)'/.exec(html)[1];
    const oud = new Date(Date.now() - 20 * 864e5).toISOString().slice(0, 16);
    const od = onedrive(null);
    od.zet('doen.json', JSON.stringify({ versie: fmt, instellingen: {}, mappen: { k1111: { naam: 'Huis' }, k2222: { naam: 'Werk' }, k3333: { naam: 'Club' } }, items: {} }));
    od.zet('doen_k1111.json', JSON.stringify({ versie: fmt, map: { id: 'k1111', naam: 'Huis' }, items: { h0001: { naam: 'Kraan', klaar: oud } }, archief: { ah001: { naam: 'Oud 1', tijd: oud }, ah002: { naam: 'Oud 2', tijd: oud } } }));
    od.zet('doen_k2222.json', JSON.stringify({ versie: fmt, map: { id: 'k2222', naam: 'Werk' }, items: { w0001: { naam: 'Mail', klaar: oud } }, archief: { aw001: { naam: 'Oud 3', tijd: oud } } }));
    od.zet('doen_k3333.json', JSON.stringify({ versie: fmt, map: { id: 'k3333', naam: 'Club' }, items: { c0001: { naam: 'Contributie', klaar: oud } } }));
    /* Zonder de eenmalige ronde over alle mappen (formaatNagekeken), zodat alleen de gekozen map hier staat. */
    const w = await startOud(od, { formaatNagekeken: fmt + '+notities', gekozen: 'k1111' }); await rust(1500); const d = w.document;
    w.__doen.planSync(0, true); await rust(2000);
    controle('voorwaarde: alleen Huis hier', w.__doen.kopieen.has('k1111') && !w.__doen.kopieen.has('k2222') && !w.__doen.kopieen.has('k3333'), w.__doen.gekozen + ' ' + Array.from(w.__doen.kopieen.keys()).join() + ' ' + JSON.stringify(w.__doen.KEUZES.gekozen ? 1 : 0));
    d.getElementById('tab-instellingen').click(); await stil(30);
    const kies = async (knop, tekst) => { d.getElementById(knop).click(); await stil(30); [...d.querySelectorAll('#keuze .optie')].find((b) => b.textContent.trim().startsWith(tekst)).click(); await rust(3000); await slaap(600); };
    await kies('archiefBewaren', 'Uit');
    let k = d.getElementById('keuze');
    controle('Gedaan bijhouden Uit: eerst alle mappen opgehaald, alle regels van alle mappen geteld ("Alle 3 gearchiveerde regels uit Gedaan verwijderen?")', !!k && /Alle 3 gearchiveerde regels uit Gedaan verwijderen\?/.test(k.textContent) && w.__doen.kopieen.has('k2222') && w.__doen.kopieen.has('k3333'), k && k.textContent);
    [...k.querySelectorAll('.knop')][0].click(); await stil(30);
    /* Zonder archief: een kortere bewaartijd verwijdert, dus de vraag (met archief blijft het in Gedaan: geen vraag, zie onder). */
    w.__doen.handelen([{ actie: 'instelling', naam: 'archief', veld: 'bewaren', oud: '', nieuw: '0' }]); await rust(1500);
    await kies('gedaanBewaren', '1 week');
    k = d.getElementById('keuze');
    controle('zonder archief, Terugzetten kan 1 week: precies "3 gedane acties verwijderen?"', !!k && /^3 gedane acties verwijderen\?/.test(k.getAttribute('aria-label') || k.textContent.trim()), (k && (k.getAttribute('aria-label') || k.textContent)) + ' | ' + w.eval("Array.from(kopieen.keys()).join() + ' ' + instelling(centraalModel, 'gedaan', 'bewaren')"));
    [...k.querySelectorAll('.knop')][0].click(); await stil(30);
    /* Offline met een map zonder kopie: "Minstens", ook als hier niets te tellen is. */
    w.eval("kopieen.delete('k3333'); modellen.delete('k3333'); bouwModel()");
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
    await kies('gedaanBewaren', '1 week');
    k = d.getElementById('keuze');
    controle('offline, niet alle mappen hier: "Minstens 2 gedane acties verwijderen?"', !!k && /Minstens 2 gedane acties verwijderen\?/.test(k.getAttribute('aria-label') || k.textContent), k && (k.getAttribute('aria-label') || k.textContent));
    [...k.querySelectorAll('.knop')][0].click(); await stil(30);
    await kies('gedaanBewaren', '6 maanden');
    controle('langer bewaren: geen vraag, meteen; het veld toont de nieuwe waarde (na "Bezig…")', !d.getElementById('keuze') && w.eval("instelling(centraalModel, 'gedaan', 'bewaren')") === '6m' && !!d.querySelector('#gedaanBewaren span') && d.querySelector('#archiefBewaren span') && /6 maanden/.test(d.getElementById('gedaanBewaren').textContent), w.eval("instelling(centraalModel, 'gedaan', 'bewaren')"));
    /* Hier niets te tellen, maar niet alle mappen hier: toch de vraag. */
    w.__doen.handelen([{ actie: 'weg', soort: 'item', b: 'k1111', id: 'h0001' }]); await stil(60); w.eval("kopieen.delete('k2222'); bouwModel()");
    await kies('gedaanBewaren', '1 week');
    k = d.getElementById('keuze');
    controle('hier niets, wel mappen zonder kopie: toch de vraag ("Gedane acties in andere mappen verwijderen?")', !!k && /Gedane acties in andere mappen verwijderen\?/.test(k.getAttribute('aria-label') || k.textContent), k && (k.getAttribute('aria-label') || k.textContent));
    [...k.querySelectorAll('.knop')][0].click(); await stil(30);
    w.__doen.handelen([{ actie: 'instelling', naam: 'archief', veld: 'bewaren', oud: '0', nieuw: '500' }]); await rust(1500);
    await kies('gedaanBewaren', '1 week');
    controle('met archief (Gedaan bijhouden aan): korter zonder vraag, meteen (het blijft in Gedaan)', !d.getElementById('keuze') && w.eval("instelling(centraalModel, 'gedaan', 'bewaren')") === '1w', w.eval("instelling(centraalModel, 'gedaan', 'bewaren')"));
    w.close();
  }
  /* 5zC0. Archief hoort bij de gekozen map: de kop toont die map in zijn kleur, zoals op Lijsten (5 dec). */
  if (deel('5zC0 Archief: de kop toont de gekozen map in zijn kleur (5 dec)')) {
    const fmt = /const FORMAAT = '([^']+)'/.exec(html)[1];
    const od = onedrive(null);
    od.zet('doen.json', JSON.stringify({ versie: fmt, instellingen: {}, mappen: { k1111: { naam: 'Huis', kleur: 'groen' } }, items: {} }));
    od.zet('doen_k1111.json', JSON.stringify({ versie: fmt, map: { id: 'k1111', naam: 'Huis' }, items: {} }));
    const w = await startOud(od, { gekozen: 'k1111' }); await rust(1500); const d = w.document;
    const kop = () => [d.getElementById('kopNaam').textContent, w.document.documentElement.style.getPropertyValue('--kop'), d.querySelector('meta[name="theme-color"]').getAttribute('content')].join('|');
    const groen = w.eval('KLEUR_HEX.groen'), leisteen = w.eval('KLEUR_HEX.leisteen');
    d.getElementById('tab-doen').click(); await stil(30);
    const lijsten = kop();
    d.getElementById('tab-gedaan').click(); await stil(30);
    controle('Archief: kop "Huis" in groen, ook de statusbalk (zoals Lijsten)', kop() === 'Huis|' + groen + '|' + groen && kop() === lijsten, kop());
    controle('Archief: de kop zegt "Huis, map kiezen"', d.getElementById('kopMap').getAttribute('aria-label') === 'Huis, map kiezen');
    d.getElementById('kopMap').click(); await stil(30);
    controle('Archief: tik op de kop gaat naar Mappen', !d.getElementById('scherm-mappen').hidden && kop() === 'Doen|' + leisteen + '|' + leisteen, kop());
    d.getElementById('tab-instellingen').click(); await stil(30);
    controle('Instellingen: "Doen" in leisteen', kop() === 'Doen|' + leisteen + '|' + leisteen, kop());
    d.getElementById('kopMap').click(); await stil(30);
    controle('Instellingen: tik op de kop gaat naar Lijsten', !d.getElementById('scherm-doen').hidden);
    w.close();
  }
  if (deel('5zAX Archief: datumregel en notitie op één regel (2 dec)')) {
    const v0 = new Date(); const vandaagT = v0.getFullYear() + '-' + String(v0.getMonth() + 1).padStart(2, '0') + '-' + String(v0.getDate()).padStart(2, '0');
    const od = onedrive('actie;Kast;datum=' + vandaagT + ';notitie=Eerste regel #zolder https://voorbeeld.nl/x;klaar=' + new Date().toISOString().slice(0, 16) + '\nactie;Los;klaar=' + new Date().toISOString().slice(0, 16) + '\n');
    const w = await startOud(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    archiveer(w, "acties.filter((a) => !a.open)"); await stil(60); w.__doen.gedaanOpenen(); await stil(60); await archiefOpen(w.document);
    const rij = (n) => [...d.querySelectorAll('#gedaanScherm .gedaanrij')].find((r) => r.querySelector('.nm').textContent === n);
    const k = rij('Kast'), l = rij('Los');
    const wa = k && k.querySelector('.wanneer');
    controle('datumregel: de periode van toen, zonder "vandaag", grijs icoon', !!wa && !/vandaag|nu /.test(wa.textContent) && /\d/.test(wa.textContent) && wa.querySelector('svg').getAttribute('stroke') === '#5A6472', wa && wa.textContent);
    controle('volgorde: naam, datum, notitie; van de notitie alleen de tekst (geen tags, geen link)', !!k && k.children[1] === wa && k.children[2].classList.contains('notitie') && w.getComputedStyle(k.querySelector('.notitie .ntekst')).display !== 'none' && [...k.querySelector('.notitie').children].filter((x) => !x.classList.contains('ntekst')).every((x) => w.getComputedStyle(x).display === 'none'));
    controle('zonder datum en notitie: alleen de naam (plus de tekst voor de schermlezer)', !!l && [...l.children].filter((c) => !c.classList.contains('vh')).length === 1 && !l.classList.contains('metnotitie'));
    w.close();
  }
  if (deel('5zB0 een gedane notitie bewerken blijft gedaan (review 2 dec)')) {
    const k = new Date().toISOString().slice(0, 16);
    const od = onedrive('actie;Recept;soort=notitie;notitie=pasta;klaar=' + k + '\nactie;Lijstje;soort=notitie;klaar=' + k + '\nactie;Lijstje;soort=notitie\nactie;Oud af;klaar=' + k + '\n');
    const w = await startOud(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    const rec = (n) => JSON.stringify([...w.__doen.model.items.values()].filter((r) => r.naam === n).map((r) => [r.soort || '', r.klaar ? 'af' : 'open', r.notitie || '']));
    const id = (n, af) => w.eval("[...centraalModel.items.values()].find((r) => r.naam === '" + n + "' && !!r.klaar === " + af + ").id");
    w.__doen.actieOpenen(id('Recept', true)); await stil(40);
    const nt = d.getElementById('actieNotitie'); nt.value = 'pasta met saus'; nt.dispatchEvent(new w.Event('input')); await stil(20);
    d.getElementById(opslaanId()).click(); await stil(60);
    controle('gedane notitie bewerkt en opgeslagen: blijft gedaan, de wijziging staat erin', rec('Recept') === '[["notitie","af","pasta met saus"]]', rec('Recept'));
    w.__doen.actieOpenen(id('Recept', true)); await stil(40);
    const nm2 = d.getElementById('actieNaam'); nm2.value = 'Lijstje'; nm2.dispatchEvent(new w.Event('input')); await stil(20);
    d.getElementById(opslaanId()).click(); await stil(60);
    controle('gedane notitie hernoemd naar de naam van een open notitie: mag, zoals bij een gedane actie (geen "naam bezet")', d.getElementById('actieScherm').hidden && (rec('Lijstje').match(/"af"/g) || []).length === 2, rec('Lijstje'));
    w.__doen.actieOpenen(id('Oud af', true)); await stil(40);
    d.querySelector('#actieSoort [data-soort="notitie"], #soortNotitie') && d.querySelector('#actieSoort [data-soort="notitie"], #soortNotitie').click(); await stil(20);
    w.__doen.bewerkStand.soort = 'notitie'; d.getElementById(opslaanId()).click(); await stil(60);
    controle('een gedane actie omgezet naar notitie: wel weer open', rec('Oud af') === '[["notitie","open",""]]', rec('Oud af'));
    w.close();
  }
  if (deel('5zAC Terugzetten kan: korter archiveert zonder vraag (1 dec; 7 dec)')) {
    const od = onedrive('actie;Kast;klaar=2026-10-01T10:00;notitie=Zolder\nactie;Los;klaar=' + new Date().toISOString().slice(0, 16) + '\n');
    const w = await startOud(od, { gedaanOpen: 'recent' }); /* alleen vandaag open; startOud klapt de rest open */ await rust(800); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(30);
    controle('instelling heet Terugzetten kan', d.getElementById('gedaanLabel').textContent === 'Terugzetten kan');
    d.getElementById('gedaanBewaren').click(); await stil(20);
    [...d.querySelectorAll('#keuze .optie')].find((b) => /1 maand/.test(b.textContent)).click(); await stil(30);
    controle('korter met archief: geen vraag', !d.getElementById('keuze'));
    await rust(2600);
    const t = R(od.bestanden['doen.json'].tekst);
    controle('daarna: Kast in Archief met notitie, de actie weg; Los blijft', /^archief;Kast;.*notitie=Zolder/m.test(t) && !/^actie;Kast/m.test(t) && /^actie;Los/m.test(t), t);
    d.getElementById('tab-doen').click(); await stil(30);
    d.getElementById('tab-gedaan').click(); await stil(50); await archiefOpen(d);
    const rij = [...d.querySelectorAll('#gedaanScherm .gedaanrij')].find((x) => x.querySelector('.nm').textContent === 'Kast');
    controle('Gedaan: Kast (gearchiveerd) met de notitie als tweede regel; Los staat er ook (gedaan)', !!rij && !rij.dataset.bron && !!d.querySelector('#gedaanScherm .gedaanrij[data-bron="item"]') && rij.classList.contains('metnotitie') && /Zolder/.test(rij.textContent), rij && rij.outerHTML.slice(0, 200));
    w.close();
  }
  if (deel('5zB8 Archief-venster: notitie, link, lijst en wanneer; de link gaat mee; titels als icoon (3 dec)')) {
    const od = onedrive('');
    const w = await startOud(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'i0001', velden: { naam: 'Heg knippen', lijst: 'l1111', datum: w.__doen.weekVan(w.__doen.datumTekst(new Date())), herhaal: 'week', notitie: 'Schaar uit de schuur', link: 'https://example.org/heg', klaar: w.__doen.tijdstipTekst(new Date()) } }, { actie: 'nieuw', soort: 'item', id: 'i0002', velden: { naam: 'Maten hek', soort: 'notitie', notitie: 'Breedte 3,20 m', klaar: w.__doen.tijdstipTekst(new Date()) } }], huis)); await rust(2500);
    archiveer(w, "acties.concat(notities).filter((a) => a.id === 'i0001' || a.id === 'i0002')"); await rust(2500);
    const g = JSON.parse(w.eval("JSON.stringify(recordNaarJson('archief', modelVan('" + huis + "').archief.get('gi0001')))"));
    controle('archiveren: de link gaat mee naar Archief', g.link === 'https://example.org/heg', JSON.stringify(g));
    w.__doen.gedaanOpenen(); await stil(50); await archiefOpen(w.document);
    const h2 = d.querySelector('#gedaanScherm h2.gedaantitel');
    controle('Gedaan-scherm (tabblad, 4 dec): geen terug-pijl; de filterbalk met links het doosje; de titel voor de schermlezer', !!h2 && h2.classList.contains('vh') && h2.textContent === 'Gedaan' && !d.querySelector('#gedaanScherm .terug') && d.querySelector('#gedaanScherm .wdkop').lastElementChild.classList.contains('gedaanfilters') && d.querySelector('#gedaanScherm .gedaantijd').firstElementChild.classList.contains('gedaanalles'));
    [...d.querySelectorAll('#gedaanScherm .gedaanrij')].find((x) => /Heg knippen/.test(x.textContent)).click(); await stil(50);
    if (d.querySelector('#keuze .lsbewerk')) { d.querySelector('#keuze .lsbewerk').click(); await stil(30); } // gearchiveerd: eerst het leesvenster (8 dec)
    let k = d.getElementById('keuze');
    const info = k && k.querySelector('.archiefinfo');
    controle('Gedaan-venster: titel het doosje; de notitie in zijn eigen veld (7 dec); de link in een eigen veld om te bewerken; wanneer en herhaling (alleen lezen); lijst en map als keuzevelden', !!info && !!k.querySelector('.kop h3 .paneelic svg') && /Gedaan/.test(k.querySelector('.kop h3 .vh').textContent) && /Schaar uit de schuur/.test(k.querySelector('#lzNotitie').value) && !info.querySelector('.link') && k.querySelector('#lzLink').value === 'https://example.org/heg' && /Tuin/.test(k.querySelector('#lzLijst').textContent) && /Huis/.test(k.querySelector('#lzMap').textContent) && /deze week|week/.test(info.textContent) && /Elke week/.test(info.textContent) && !info.querySelector('input, textarea'), info ? info.textContent : 'geen info');
    controle('Archief-venster: het naamveld heet Actie', k.querySelector('label[for=lzNaam]').textContent === 'Actie');
    k.querySelector('.opnknop').click(); await stil(80);
    const terug = JSON.parse(JSON.stringify(w.__doen.acties.filter((a) => a.naam === 'Heg knippen' && a.open).map((a) => a.link)));
    controle('Opnieuw: de link komt terug', terug.join() === 'https://example.org/heg', JSON.stringify(terug));
    w.__doen.gedaanOpenen(); await stil(50); await archiefOpen(w.document);
    [...d.querySelectorAll('#gedaanScherm .gedaanrij')].find((x) => /Maten hek/.test(x.textContent)).click(); await stil(50);
    if (d.querySelector('#keuze .lsbewerk')) { d.querySelector('#keuze .lsbewerk').click(); await stil(30); } // gearchiveerd: eerst het leesvenster (8 dec)
    k = d.getElementById('keuze');
    controle('Archief-venster van een notitie: het naamveld heet Notitie, geen wanneer', k.querySelector('label[for=lzNaam]').textContent === 'Notitie' && /Breedte/.test(k.querySelector('#lzNotitie').value) && !/geen datum|week/.test((k.querySelector('.archiefinfo') || {}).textContent || ''), k.querySelector('label[for=lzNaam]').textContent + ' | ' + ((k.querySelector('.archiefinfo') || {}).textContent || ''));
    w.close();
  }
  /* 5zCM. Tijd altijd 24 uur (6 dec, keuze B): de tijd zelf als uu:mm, met het tijdveld van de browser onzichtbaar erover
     (een tik opent de klok van het toestel), in het Archief-venster en bij Donker op tijd. */
  if (deel('5zCM tijd altijd uu:mm, met de klok van het toestel (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await startOud(od); await rust(800); const d = w.document;
    const dag = datumTekstT(-1);
    w.__doen.handelen([{ actie: 'archief', soort: 'archief', id: 'ht001', naam: 'Fiets ophalen', tijd: dag + 'T08:00' }]); await stil(30);
    w.eval("gedaanBewerken('ht001')"); await stil(30);
    const t = d.getElementById('lzTijd'), veld = t && t.closest('.datumveld'), tekst = () => veld.querySelector('span').textContent;
    controle('Archief: de tijd als 08:00; het tijdveld van de browser onzichtbaar erover; een klokje', !!veld && t.type === 'time' && tekst() === '08:00' && w.getComputedStyle(t).opacity === '0' && !!veld.querySelector('svg circle'), veld && [t.type, tekst()]);
    t.value = '21:15'; t.dispatchEvent(new w.Event('change')); const na = tekst();
    d.getElementById('lzOpslaan').click(); await stil(30);
    controle('een andere tijd op de klok: 21:15 en zo opgeslagen', na === '21:15' && w.__doen.model.archief.get('ht001').tijd === dag + 'T21:15', [na, w.__doen.model.archief.get('ht001').tijd]);
    w.close();
  }
  /* 5zCN. Datum in het Archief-venster altijd dd-mm-jjjj (6 dec): het datumveld van de browser (taal van het toestel)
     onzichtbaar over de eigen tekst; een tik opent nog steeds de kalender. */
  if (deel('5zCN datum altijd dd-mm-jjjj (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await startOud(od); await rust(800); const d = w.document;
    w.__doen.handelen([{ actie: 'archief', soort: 'archief', id: 'hd001', naam: 'Fiets ophalen', tijd: '2026-12-05T08:00' }]); await stil(30);
    w.eval("gedaanBewerken('hd001')"); await stil(30);
    const inp = d.getElementById('lzDatum'), veld = inp && inp.closest('.datumveld'), tekst = () => veld.querySelector('span').textContent;
    controle('Archief: de datum als 05-12-2026; het datumveld van de browser onzichtbaar erover', !!veld && tekst() === '05-12-2026' && inp.type === 'date' && w.getComputedStyle(inp).opacity === '0' && !!veld.querySelector('svg'), veld && [tekst(), w.getComputedStyle(inp).opacity]);
    inp.value = '2026-11-28'; inp.dispatchEvent(new w.Event('change')); const na = tekst();
    d.getElementById('lzOpslaan').click(); await stil(30);
    controle('een andere dag in de kalender: 28-11-2026 en zo opgeslagen', na === '28-11-2026' && w.__doen.model.archief.get('hd001').tijd === '2026-11-28T08:00', [na, w.__doen.model.archief.get('hd001').tijd]);
    w.close();
  }

  /* 5zDR. Tags overal (10 dec): een veld Tags bij map en lijst (standaardtags, alleen met #); het lijstje bij # in elk
     notitieveld van een item, ook gedaan en gearchiveerd: eerst de standaardtags van map en lijst, dan wat in de map
     gebruikt is (open, Gedaan, archief), alleen van de eigen map; # in het zoekveld van Gedaan en van Mappen. */
  if (deel('5zDR tags overal: standaardtags bij map en lijst, lijstje in elk notitieveld, # in Gedaan en Mappen (10 dec)')) {
    const od = onedrive('');
    const w = await startOud(od); await rust(800); const d = w.document;
    const maak = async (naam) => { d.getElementById('tab-mappen').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = naam; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, naam); return w.__doen.gekozen; };
    const werk = await maak('Werk');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iw001', velden: { naam: 'Overleg', notitie: '#kantoor #zolder' } }], werk)); await stil(60);
    const huis = await maak('Huis'), nu = w.__doen.tijdstipTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lt001', velden: { naam: 'Tuin' } },
      { actie: 'nieuw', soort: 'item', id: 'it001', velden: { naam: 'Snoeien', lijst: 'lt001', notitie: 'heg #buiten' } },
      { actie: 'nieuw', soort: 'item', id: 'it002', velden: { naam: 'Zolder opruimen', notitie: '#zolder #buiten', klaar: nu } },
      { actie: 'nieuw', soort: 'item', id: 'it003', velden: { naam: 'Los', notitie: 'nog #bellen' } },
      { actie: 'archief', soort: 'archief', id: 'ht001', naam: 'Dakgoot', notitie: 'klaar #ladder', tijd: datumTekstT(-3) + 'T11:20' }], huis)); await rust(1200);
    /* het veld Tags van de map */
    w.eval('mapBewerken(' + JSON.stringify(huis) + ')'); await stil(60);
    const mt = d.getElementById('mapTags');
    controle('bewerkscherm van een map: een veld Tags (één regel), leeg', !!mt && mt.value === '' && mt.getAttribute('aria-label') === 'Tags' && mt.classList.contains('eenregel'));
    { mt.style.height = ''; mt.value = 'werk bellen'; mt.dispatchEvent(new w.Event('input')); const h1 = mt.style.height; mt.value = '';
      controle('het veld Tags groeit mee (12 dec): geen wrap="off" meer, en bij invoer wordt de hoogte gezet, zoals bij de naam', !mt.hasAttribute('wrap') && mt.classList.contains('groeit') && /px$/.test(h1), h1); }
    mt.value = 'werk  bellen, #werk'; d.getElementById('mapOpslaan').click(); await stil(80);
    controle('opslaan: zonder # ingevoerd (11 dec; spatie of komma ertussen, met # mag ook), elk één keer, bewaard als "#werk #bellen"', w.eval('centraalModel.mappen.get(' + JSON.stringify(huis) + ').tags') === '#werk #bellen', JSON.stringify(w.eval('centraalModel.mappen.get(' + JSON.stringify(huis) + ').tags')));
    w.eval('mapBewerken(' + JSON.stringify(huis) + ')'); await stil(60);
    controle('opnieuw openen: het veld toont de bewaarde tags zonder #', d.getElementById('mapTags').value === 'werk bellen' && d.getElementById('mapTags').getAttribute('placeholder') === 'Tags'); w.eval('sluitKeuze()');
    /* het veld Tags van de lijst */
    w.eval('lijstBewerken("lt001", ' + JSON.stringify(huis) + ')'); await stil(60);
    const lt = d.getElementById('lijstTags');
    { const v0 = lt.value; lt.style.height = ''; lt.value = v0 + ' x'; lt.dispatchEvent(new w.Event('input')); const h1 = lt.style.height; lt.value = v0;
      controle('ook het veld Tags van een lijst groeit mee', !lt.hasAttribute('wrap') && lt.classList.contains('groeit') && /px$/.test(h1), h1); }
    controle('bewerkscherm van een lijst: ook een veld Tags', !!lt && lt.value === '');
    lt.value = 'tuin'; d.getElementById('lijstOpslaan').click(); await stil(80);
    controle('lijst: de tags bewaard (zonder # ingevoerd)', w.eval('modelVan(' + JSON.stringify(huis) + ').lijsten.get("lt001").tags') === '#tuin');
    /* het lijstje in het bewerkscherm */
    /* een groepje als "kopje> tag tag", groepjes gescheiden door " | "; zonder groepjes "tag:aantal" */
    const lijstje = () => (d.getElementById('tagLijst').hidden ? '' : [...d.getElementById('tagLijst').children].map((k) => (k.classList.contains('taggroep') ? k.querySelector('.tagkop').textContent + '> ' + [...k.querySelectorAll('.tagoptie')].map((b) => b.querySelector('.nm').textContent + (b.querySelector('.n').textContent ? ':' + b.querySelector('.n').textContent : '')).join(' ') : k.querySelector('.nm').textContent + ':' + k.querySelector('.n').textContent)).join(' | '));
    const typ = async (vak, tekst) => { vak.focus(); vak.value = tekst; vak.setSelectionRange(tekst.length, tekst.length); vak.dispatchEvent(new w.Event('input')); await stil(60); };
    d.getElementById('tab-doen').click(); await stil(30);
    w.eval('actieOpenen')('it001'); await stil(60);
    await typ(d.getElementById('actieNotitie'), 'heg #');
    controle('item in lijst Tuin: drie groepjes met een kopje (13 dec): de standaardtags van de lijst, die van de map, en Overig (gebruikt in de map: open, Gedaan én archief); elke tag één keer, niets uit een andere map', lijstje() === 'Tuin> tuin | Huis> werk bellen | Overig> buiten ladder zolder', lijstje());
    await typ(d.getElementById('actieNotitie'), 'heg #b');
    controle('verder typen (13 dec): één rij zonder kopjes; "#b" geeft bellen met rechts de map (icoon en naam) en buiten met zijn aantal', lijstje() === 'bellen:Huis | buiten:2' && !!d.querySelector('#tagLijst .tagoptie .n.bron svg') && !d.querySelector('#tagLijst .tagkop'), lijstje());
    d.querySelector('#tagLijst .tagoptie').click(); await stil(40);
    controle('een standaardtag kiezen: afgemaakt met een spatie', d.getElementById('actieNotitie').value === 'heg #bellen ');
    /* Toetsen bij het lijstje (13 dec): Tab de bovenste, pijltjes met Enter; de spatie en een Enter zonder keuze niet. */
    { const nt = d.getElementById('actieNotitie'), toets = (key, o) => { const e = new w.KeyboardEvent('keydown', Object.assign({ key, bubbles: true, cancelable: true }, o || {})); nt.dispatchEvent(e); return e.defaultPrevented; }, gekozen = () => [...d.querySelectorAll('#tagLijst .tagoptie')].filter((b) => b.classList.contains('kies')).map((b) => b.querySelector('.nm').textContent).join();
      await typ(nt, 'heg #');
      const tab = toets('Tab'); await stil(40);
      controle('Tab: vult de bovenste tag aan (de standaardtag van de lijst), de focus blijft in de notitie, het lijstje is dicht', tab === true && nt.value === 'heg #tuin ' && d.activeElement === nt && d.getElementById('tagLijst').hidden, nt.value);
      await typ(nt, 'heg #');
      const geenEnter = toets('Enter'), geenSpatie = toets(' ');
      controle('Enter zonder aangewezen tag en de spatie: het lijstje neemt ze niet', geenEnter === false && geenSpatie === false && nt.value === 'heg #');
      toets('ArrowDown'); const een = gekozen(); toets('ArrowDown'); const twee = gekozen(); toets('ArrowDown'); toets('ArrowUp'); const terug = gekozen(); toets('ArrowUp'); toets('ArrowUp'); const rond = gekozen();
      controle('pijl omlaag en omhoog lopen door het lijstje, over de groepjes heen en rond', een === 'tuin' && twee === 'werk' && terug === 'werk' && rond === 'zolder', [een, twee, terug, rond].join(' '));
      toets('ArrowDown'); toets('ArrowDown');
      const ent = toets('Enter'); await stil(40);
      controle('Enter op de aangewezen tag: gekozen, zonder nieuwe regel', ent === true && nt.value === 'heg #werk ' && d.getElementById('tagLijst').hidden, nt.value);
      await typ(nt, 'heg #'); toets('ArrowDown'); toets('ArrowDown'); toets('Tab'); await stil(40);
      controle('Tab met een aangewezen tag: die, niet de bovenste', nt.value === 'heg #werk ', nt.value);
      await typ(nt, 'heg #'); toets('ArrowDown'); const st = toets('Tab', { shiftKey: true });
      controle('Shift+Tab blijft van de browser', st === false && nt.value === 'heg #');
      /* Schuiven sluit het lijstje in een notitie niet (13 dec, gemeld: het kwam niet altijd op): de app schuift daar
         zelf. Pas als de typregel uit beeld is, gaat het dicht. */
      await typ(nt, 'heg #'); const tl = d.getElementById('tagLijst'), mid = d.getElementById('midden');
      w.eval('window.__so = scrollOuder; window.__co = cursorOnder; cursorOnder = () => 200; scrollOuder = () => ({ getBoundingClientRect: () => ({ top: 100, bottom: 500 }) })');
      mid.dispatchEvent(new w.Event('scroll')); await stil(20);
      controle('het scherm schuift terwijl het lijstje open staat (de typregel blijft in beeld): het lijstje blijft', tl.hidden === false);
      w.eval('cursorOnder = () => 60'); mid.dispatchEvent(new w.Event('scroll')); await stil(20);
      controle('de typregel schuift uit beeld: het lijstje gaat dicht', tl.hidden === true);
      w.eval('scrollOuder = window.__so; cursorOnder = window.__co');
      await typ(nt, 'heg #bellen '); }
    w.eval('bewerkStand.oud = null; actieDicht()'); await stil(40); w.eval('sluitKeuze()');
    w.eval('actieOpenen')('it003'); await stil(60);
    await typ(d.getElementById('actieNotitie'), 'nog #bellen #');
    controle('item zonder lijst: de standaardtags van de map, niet die van de lijst', lijstje() === 'Huis> werk bellen | Overig> buiten ladder zolder', lijstje());
    w.eval('bewerkStand.oud = null; actieDicht()'); await stil(40); w.eval('sluitKeuze()');
    /* het bewerkvenster in Gedaan: een gedaan item en een archiefregel */
    w.eval('gedaanBewerken("it002", "item")'); await stil(60);
    await typ(d.getElementById('lzNotitie'), '#zolder #');
    controle('bewerkvenster van een gedaan item: het lijstje bij #', lijstje() === 'Huis> werk bellen | Overig> buiten ladder zolder', lijstje());
    w.eval('sluitKeuze()'); await stil(30);
    w.eval('gedaanBewerken("ht001", "")'); await stil(60);
    await typ(d.getElementById('lzNotitie'), 'klaar #l');
    controle('bewerkvenster van een archiefregel: ook; "#l" vindt ook bellen en zolder, en wat met l begint staat bovenaan, over de groepjes heen', lijstje() === 'ladder:1 | bellen:Huis | zolder:1', lijstje());
    w.eval('sluitKeuze()'); await stil(30);
    /* zoeken in Gedaan */
    d.getElementById('tab-gedaan').click(); await stil(60);
    const zoek = async (t) => { const v = d.getElementById('gedaanZoek'); v.focus(); v.value = t; v.dispatchEvent(new w.Event('input')); await stil(80); return [...d.querySelectorAll('#gedaanScherm .gedaanrij .nm, #gedaanScherm .gedaanrij .nm, #gedaanScherm .gedaanlijst .nm')].map((x) => x.textContent).join('|'); };
    const z1 = await zoek('#zol'), l1 = lijstje(), z2 = await zoek('zol'), z3 = await zoek('#lad'), z4 = await zoek('#opruimen'), z5 = await zoek('# lad');
    controle('Gedaan zoeken met #: op tag (begint met), met het lijstje; zonder # op tekst; een woord uit de naam is geen tag', z1 === 'Zolder opruimen' && /zolder/.test(l1) && z2 === 'Zolder opruimen' && z3 === 'Dakgoot' && z4 === '' && z5 === 'Dakgoot', [z1, l1, z2, z3, z4, z5].join(' ; '));
    await zoek('');
    /* zoeken in Mappen */
    d.getElementById('tab-mappen').click(); await stil(60);
    const mz = async (t) => { const v = d.getElementById('mapTekst'); v.focus(); v.value = t; v.dispatchEvent(new w.Event('input')); await stil(80); return [...d.querySelectorAll('#scherm-mappen .maprij .nm, #mappenLijst .nm')].map((x) => x.textContent).join('|'); };
    const m1 = await mz('#bel'), ml = lijstje(), m2 = await mz('#kantoor');
    controle('Mappen zoeken met #: vindt de map op zijn standaardtags; het lijstje toont ze; een tag in een item telt hier niet', /Huis/.test(m1) && !/Werk/.test(m1) && /bellen/.test(ml) && !/Werk|Huis/.test(m2), [m1, ml, m2].join(' ; '));
    w.close();
  }

  /* 5zD4. Gedaan als één logboek (7 dec): het tabblad Gedaan (was Archief) toont gedane items en gearchiveerde regels
     samen; Lijsten zonder blok Gedaan, met "In Gedaan n" bij zoeken; het venster Terugzetten of Opnieuw; vegen één groep
     In Gedaan (rechts Terug, links Verwijderen); oude veeginstellingen omgezet. */
  if (deel('5zD4 Gedaan als één logboek (7 dec)')) {
    const od = onedrive('');
    const w = await startOud(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen, nu = w.__doen.tijdstipTekst(new Date()), week = w.__doen.weekVan(w.__doen.datumTekst(new Date()));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ig001', velden: { naam: 'Band oppompen', datum: week, klaar: nu } },
      { actie: 'nieuw', soort: 'item', id: 'ig002', velden: { naam: 'Lamp vervangen' } },
      { actie: 'nieuw', soort: 'item', id: 'ig003', velden: { naam: 'Tegels kopen', notitie: 'Bij de Gamma', klaar: nu } },
      { actie: 'nieuw', soort: 'item', id: 'ig004', velden: { naam: 'Kraan maken', klaar: nu } },
      { actie: 'archief', soort: 'archief', id: 'hg001', naam: 'Paspoort verlengen', tijd: datumTekstT(-3) + 'T11:20' }], huis)); await rust(1500);
    d.getElementById('tab-doen').click(); await stil(40);
    controle('tabblad heet Gedaan; Lijsten heeft geen blok Gedaan en toont geen gedane', d.getElementById('tab-gedaan').getAttribute('aria-label') === 'Gedaan' && !d.getElementById('gedaan') && ![...d.querySelectorAll('#doenLijst .actierij')].some((r) => /Band oppompen/.test(r.textContent)));
    w.__doen.toonScherm('mappen'); w.__doen.mapOpenen(huis); await stil(60);
    { const mv = d.getElementById('mapTekst'); mv.value = 'Band'; mv.dispatchEvent(new w.Event('input')); await stil(60);
      const mr = d.querySelector('#mapScherm .actierij[data-id="ig001"]'), ma = mr ? w.veegActies(mr) : {};
      controle('mapscherm: een gedaan item veegt als In Gedaan (rechts Terugzetten met lijst-plus, links het leesvenster)', !!ma.r && ma.r.w === 'terug' && ma.r.icoon === 'opn' && ma.r.naam === 'Terugzetten' && ma.l.w === 'lezen', mr ? JSON.stringify([ma.r && ma.r.icoon, ma.l && ma.l.w]) : 'geen regel');
      mv.value = ''; mv.dispatchEvent(new w.Event('input')); w.__doen.mapSluiten(); await stil(30); }
    d.getElementById('tab-doen').click(); await stil(40);
    const vak = d.getElementById('doenTekst'); vak.value = 'gamma'; vak.dispatchEvent(new w.Event('input')); await stil(60);
    { const zn = d.querySelector('#doenLijst .zoekgedaan');
      controle('zoeken op Lijsten vindt ook in de notitie van wat gedaan is: het blok Gedaan / Archief met 1 regel (17 dec)', !!zn && zn.querySelector('.tal').textContent === '1' && zn.querySelectorAll('.gedaanrij').length === 1, zn && zn.textContent); }
    vak.value = 'pas'; vak.dispatchEvent(new w.Event('input')); await stil(60);
    const zg = d.querySelector('#doenLijst .zoekgedaan');
    controle('zoeken op Lijsten: onderaan het blok Gedaan / Archief met de regel, het woord geel', !!zg && zg.querySelector('.kopnaam').textContent === 'Gedaan / Archief' && [...zg.querySelectorAll('.gedaanrij .nm')].map((x) => x.textContent).join() === 'Paspoort verlengen' && !!zg.querySelector('mark'), zg && zg.textContent);
    zg.querySelector('.gedaanrij').click(); await stil(60);
    controle('een tik op de regel: het venster van die regel, op Lijsten (geen sprong naar Gedaan)', !!d.getElementById('keuze') && d.getElementById('scherm-gedaan').hidden);
    w.__doen.sluitKeuze(); await stil(30);
    const rijen = () => [...d.querySelectorAll('#gedaanScherm .gedaanrij')].map((r) => r.querySelector('.nm').textContent);
    w.__doen.gedaanOpenen(); await stil(50); await archiefOpen(d);
    d.getElementById('gedaanZoek').value = 'gamma'; w.eval('tekenLog()'); await stil(30);
    controle('zoeken in Gedaan: ook in de notitie', rijen().join() === 'Tegels kopen', rijen());
    d.getElementById('gedaanZoek').value = ''; w.__doen.gedaanOpenen(); await stil(50); await archiefOpen(d);
    controle('Gedaan: gedane items en het archief samen, nieuwste eerst; totaal 4; titel Gedaan', rijen().slice(-1)[0] === 'Paspoort verlengen' && rijen().length === 4 && d.querySelector('#gedaanScherm .gedaanalles .n').textContent === '4' && d.querySelector('#gedaanScherm h2.gedaantitel').textContent === 'Gedaan', rijen());
    const rij = (n) => [...d.querySelectorAll('#gedaanScherm .gedaanrij')].find((r) => r.querySelector('.nm').textContent === n);
    controle('geen Terugzetten-icoon meer op de regels (15 dec): wat terug kan herken je aan de gewone tekstkleur', !d.querySelector('#gedaanScherm .terugic'));
    { const kl = (n) => w.getComputedStyle(rij(n).querySelector('.nm')).color, gr = (() => { const t = d.createElement('span'); t.style.color = 'var(--archief)'; d.getElementById('gedaanScherm').appendChild(t); const c = w.getComputedStyle(t).color; t.remove(); return c; })();
      controle('gearchiveerd: de naam in een eigen grijs (--archief, meer contrast); nog terug te zetten: gewone tekstkleur (7 dec)', kl('Paspoort verlengen') === gr && kl('Kraan maken') !== gr, [kl('Paspoort verlengen'), kl('Kraan maken'), gr]); }
    w.eval('veegActies')(rij('Kraan maken')).terug.doe(); await rust(300);
    controle('terugzetten via het menu van de regel: meteen terug (open); je springt naar het item op Lijsten (7 dec)', !w.__doen.huidigModel().items.get('ig004').klaar && !d.getElementById('scherm-doen').hidden && !!d.querySelector('#doenLijst .actierij[data-id="ig004"]'));
    w.__doen.gedaanOpenen(); await stil(50); await archiefOpen(d);
    const act = (n) => w.eval('(() => { const a = veegActies(document.querySelector(\'#gedaanScherm .gedaanrij[data-id="' + rij(n).dataset.id + '"]\')); return JSON.stringify({ r: a.r && a.r.w, rn: a.r && a.r.naam, l: a.l && a.l.w, h: !!a.h, d: !!a.d }); })()');
    controle('vegen: rechts Terug (Terugzetten), links het leesvenster, vasthouden het menu (7 dec); dubbelklik niets', act('Band oppompen') === JSON.stringify({ r: 'terug', rn: 'Terugzetten', l: 'lezen', h: true, d: false }), act('Band oppompen'));
    controle('vegen op een gearchiveerde regel: Terug heet Opnieuw', JSON.parse(act('Paspoort verlengen')).rn === 'Opnieuw', act('Paspoort verlengen'));
    { const ic = (n) => w.eval('veegActies(document.querySelector(\'#gedaanScherm .gedaanrij[data-id="' + rij(n).dataset.id + '"]\')).r.icoon');
      controle('vegen: Terugzetten met lijst-plus, Opnieuw met de inbox (7 dec)', ic('Band oppompen') === 'opn' && ic('Paspoort verlengen') === 'inb' && w.eval('VEEG_ICOON.inb').includes('M3 13l3-8h12l3 8v6H3z'), [ic('Band oppompen'), ic('Paspoort verlengen')]); }
    const INB = 'M3 13l3-8h12l3 8v6H3z', LPLUS = 'M18 14v6';
    w.eval('veegActies(document.querySelector(\'#gedaanScherm .gedaanrij[data-id="' + rij('Paspoort verlengen').dataset.id + '"]\')).l.doe()'); await stil(50);
    { const k = d.getElementById('keuze'), t = k && k.querySelector('.lsterug'), plek = k && k.querySelector('.leesplekregel');
      controle('naar links vegen: het leesvenster (geen bewerkvelden), naam voluit; geen inbox-knop (8 dec); zonder lijst alleen het gestippelde icoon (7 dec)', !!k && !k.querySelector('#lzNaam') && k.querySelector('.leesnaam').textContent === 'Paspoort verlengen' && !t && !!plek && !plek.textContent.includes('Lijst?') && plek.querySelector('.vh').textContent === 'Zonder lijst, ' && /gedaan .* · \d\d:\d\d$/.test([...k.querySelectorAll('.nregel.grijs')].map((x) => x.textContent).join('|')), k && k.innerHTML.slice(0, 200));
      k.querySelector('.lsbewerk').click(); await stil(50);
      controle('leesvenster: het potloodje opent het bewerkvenster', !!d.getElementById('lzNaam') && d.getElementById('lzNaam').value === 'Paspoort verlengen');
      { const nk = [...d.querySelectorAll('#keuze .kop .notknop')].map((b) => b.getAttribute('aria-label')).join(), nv = d.getElementById('lzNotitie'), was = nv.value;
        const rij = d.querySelector('#keuze .kop .notknoppen'), dicht = rij.classList.contains('verstopt');
        nv.focus(); await stil(20); const open = !rij.classList.contains('verstopt') && rij.previousElementSibling.tagName === 'H3';
        d.querySelector('#keuze .kop .notknop[aria-label="Datum bovenaan"]').click(); await stil(20);
        controle('bewerkvenster van Gedaan: de notitieknoppen (17 dec: met Vet en de lijstknop) links in de kop, alleen met de focus in de notitie (8 dec); Datum bovenaan zet de datum erin', nk === 'Datum bovenaan,Tag,Vet,Lijstje' && dicht && open && /^\d\d-\d\d /.test(nv.value), [nk, dicht, open, JSON.stringify(nv.value)].join(' | '));
        nv.value = was; }
      w.__doen.sluitKeuze(); await stil(20); }
    w.eval('veegActies(document.querySelector(\'#gedaanScherm .gedaanrij[data-id="' + rij('Band oppompen').dataset.id + '"]\')).l.doe()'); await stil(50);
    { const t = d.querySelector('#keuze .lsterug');
      controle('leesvenster van een gedaan item: hetzelfde venster, Terugzetten met lijst-plus', !!t && t.getAttribute('aria-label') === 'Terugzetten' && t.innerHTML.includes(LPLUS) && !!d.querySelector('#keuze .leesplek svg'));
      w.__doen.sluitKeuze(); await stil(20); }
    /* Terugzetten in het leesvenster van een gedaan item (8 dec): ook aan/uit, het venster blijft, geen sprong. */
    { w.eval('veegActies(document.querySelector(\'#gedaanScherm .gedaanrij[data-id="' + rij('Band oppompen').dataset.id + '"]\')).l.doe()'); await stil(50);
      const kn = d.querySelector('#keuze .lsterug'), it = () => w.__doen.acties.find((a) => a.naam === 'Band oppompen'), klaar0 = w.__doen.itemVan(it()).klaar;
      kn.click(); await stil(40);
      controle('Terugzetten aan: weer open; het leesvenster blijft, Gedaan blijft voor; de knop staat aan', it().open && !!d.querySelector('#keuze .leesnaam') && !d.getElementById('scherm-gedaan').hidden && kn.getAttribute('aria-pressed') === 'true', [it().open, kn.getAttribute('aria-pressed')]);
      kn.click(); await stil(40);
      controle('Terugzetten uit: weer gedaan op hetzelfde tijdstip; de regel staat weer in Gedaan', !it().open && w.__doen.itemVan(it()).klaar === klaar0 && !!rij('Band oppompen') && kn.getAttribute('aria-pressed') === 'false');
      w.__doen.sluitKeuze(); await stil(20); }
    rij('Paspoort verlengen').click(); await stil(50); d.querySelector('#keuze .lsbewerk').click(); await stil(30); // gearchiveerd: eerst het leesvenster (8 dec)
    controle('bewerkvenster van een gearchiveerde regel: de knop Opnieuw met de inbox', d.querySelector('#keuze .opnknop').innerHTML.includes(INB));
    controle('venster van een gearchiveerde regel: Opnieuw; titel Gedaan met het gevulde doosje', d.querySelector('#keuze .opnknop').getAttribute('aria-label') === 'Opnieuw' && d.querySelector('#keuze .kop h3 .vh').textContent === 'Gedaan' && !!d.querySelector('#keuze .kop h3 .paneelic svg rect[fill="#334E68"]'));
    w.__doen.sluitKeuze(); await stil(20);
    rij('Tegels kopen').click(); await stil(50); if (d.querySelector('#keuze .lsbewerk')) { d.querySelector('#keuze .lsbewerk').click(); await stil(30); }
    const nv = d.getElementById('lzNaam'); nv.value = 'Tegels kopen bij de bouwmarkt'; d.getElementById('lzNotitie').value = 'Grijze, 30x30'; d.getElementById('lzOpslaan').click(); await rust(300);
    controle('venster van een gedaan item: opslaan zet de naam en de notitie van het item (7 dec)', w.__doen.huidigModel().items.get('ig003').naam === 'Tegels kopen bij de bouwmarkt' && w.__doen.huidigModel().items.get('ig003').notitie === 'Grijze, 30x30' && !!w.__doen.huidigModel().items.get('ig003').klaar);
    rij('Paspoort verlengen').click(); await stil(50); if (d.querySelector('#keuze .lsbewerk')) { d.querySelector('#keuze .lsbewerk').click(); await stil(30); }
    d.getElementById('lzNotitie').value = 'Bij de gemeente'; d.getElementById('lzOpslaan').click(); await rust(300);
    { const ar = [...w.__doen.huidigModel().archief.values()].find((x) => x.naam === 'Paspoort verlengen');
      controle('venster van een gearchiveerde regel: de notitie is te bewerken (7 dec)', !!ar && ar.notitie === 'Bij de gemeente', ar && ar.notitie); }
    { const nt = rij('Paspoort verlengen').querySelector('.notitie');
      controle('Gedaan na alleen een andere notitie: de rij toont de nieuwe notitie (review 7 dec)', !!nt && /Bij de gemeente/.test(nt.textContent), nt && nt.textContent); }
    rij('Band oppompen').click(); await stil(50); if (d.querySelector('#keuze .lsbewerk')) { d.querySelector('#keuze .lsbewerk').click(); await stil(30); }
    const opn = d.querySelector('#keuze .opnknop');
    controle('venster van een gedaan item: Terugzetten', !!opn && opn.getAttribute('aria-label') === 'Terugzetten');
    opn.click(); await rust(300);
    const b = w.__doen.huidigModel().items.get('ig001');
    controle('Terugzetten: weer open met zijn datum (niet naar Nieuw); naar Lijsten, daar staat hij', !!b && !b.klaar && b.datum === week && b.inbox !== '1' && !d.getElementById('scherm-doen').hidden && !!d.querySelector('#doenLijst .actierij[data-id="ig001"]'), b && [b.klaar, b.datum, b.nieuw]);
    w.eval("gedaanWeg('ig003', 'item')"); await rust(300);
    controle('Verwijderen van een gedaan item: weg uit het bestand', !w.__doen.huidigModel().items.has('ig003'));
    const oud = w.eval("JSON.stringify(vegenLezen({ gedaan: { r: 'archief', l: 'lezen', h: 'lijst', d: 'niets' }, archief: {} }).gedaan)");
    const eigen = w.eval("JSON.stringify(vegenLezen({ v: 3, gedaan: { r: 'weg', l: 'lezen', h: 'onzin', d: 'niets' } }).gedaan)");
    controle('veeginstelling (12 dec): een instelling van een oudere versie (geen v: 3) wordt de standaard; de eigen keuzes van nu blijven, een onbekende waarde wordt de standaard', oud === JSON.stringify({ r: 'terug', l: 'lezen', h: 'menu', d: 'niets' }) && eigen === JSON.stringify({ r: 'weg', l: 'lezen', h: 'menu', d: 'niets' }), [oud, eigen]);
    w.close();
  }

  /* 5zE1. Gedaan opent met (18 dec: geen instelling meer): altijd vandaag en gisteren open; oude bewaarde standen tellen niet. */
  if (deel('5zE1 Gedaan opent met: geen instelling meer (18 dec)')) {
    const od = onedrive('');
    const w = await start(od, { gedaanOpen: 'vorige', gedaanStandaard: 'w' }); await rust(1200); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(80);
    controle('geen instelling meer voor welke koppen open staan (de oude Gedaan open en Gedaan openen met); Gedaan opent met gaat sinds 20 dec over het filter', !d.getElementById('gedaanOpen') && !('gedaanOpen' in w.eval('KEUZES')) && !w.__doen.KEUZES.gedaanStandaard && !d.getElementById('gedaanStandaard'));
    { const oud = await w.__doen.kvGet('gedaanStandaard'); controle('de oude instelling Gedaan openen met is uit de opslag gehaald', oud == null, String(oud)); }
    controle('Archief opruimen staat niet meer in Instellingen (opruimen: selecteren in Gedaan)', !d.getElementById('archiefOpruimen') && !/Archief opruimen/.test(d.getElementById('scherm-instellingen').textContent));
    w.close();
  }

  /* 5zE5. Het vlagfilter: alleen wat je volgt, uit alle tijd en met alles open; nog een tik (of het doosje) = terug naar
     Alles met de koppen zoals ze stonden. */
  if (deel('5zE5 vlagfilter: alleen wat je volgt, alles open; uit terug naar Alles (12 dec; 15 dec)')) {
    const od = onedrive('');
    od.klokVoor = new Date(2026, 11, 15, 12, 0).getTime() - Date.now();
    const w = await start(od, { gedaanOpen: 'vandaag' }); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date(Date.now() + od.klokVoor)) /* de klok van de app (16 dec: met de echte datum faalde dit na 15 dec) */, dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iv001', velden: { naam: 'Vandaag af', klaar: dagTerug(0), volg: '1' } }, { actie: 'nieuw', soort: 'item', id: 'iv002', velden: { naam: 'Eergisteren af', klaar: dagTerug(2) } },
      { actie: 'nieuw', soort: 'item', id: 'iv003', velden: { naam: 'Lang geleden af', klaar: dagTerug(20), volg: '1' } }, { actie: 'nieuw', soort: 'item', id: 'iv004', velden: { naam: 'Nog langer geleden af', klaar: dagTerug(60), volg: '1' } }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(120);
    const filter = () => { const b = d.querySelector('#scherm-gedaan .gedaantijd .gedaanfilter[aria-checked="true"]'); return b ? b.dataset.filter : ''; };
    const open = () => [...d.querySelectorAll('#scherm-gedaan .gedaanlijst section')].map((g) => (g.querySelector('.lijst') ? '1' : '0')).join('');
    const vb = () => d.querySelector('#scherm-gedaan .gedaanvolg');
    const namen = () => [...d.querySelectorAll('#scherm-gedaan .gedaanrij .nmt, #scherm-gedaan .gedaanrij .nm:not(.metvlag)')].map((n) => n.textContent).join();
    controle('vooraf: Alles, alleen vandaag open (vandaag, vorige week, november, oktober)', filter() === 'alles' && open() === '1000', filter() + ' ' + open());
    vb().click(); await stil(100);
    controle('vlag: alleen wat je volgt, alles open, de vlag gevuld (een filter zoals op Lijsten) met het aantal', filter() === 'volg' && vb().classList.contains('aan') && !!vb().style.background && vb().querySelector('.n').textContent === '3' && open() === '111' && namen() === 'Vandaag af,Lang geleden af,Nog langer geleden af', filter() + ' ' + open() + ' ' + namen());
    { const knop = () => d.querySelector('#scherm-gedaan .alleskl'), kop = (i) => d.querySelectorAll('#scherm-gedaan .gedaanlijst section')[i].querySelector('.kopbalk');
      controle('ook met de vlag een knop alles klappen', !!knop() && knop().getAttribute('aria-label') === 'Alles dichtklappen'); kop(1).click(); await stil(60); controle('een tik op een kop klapt alleen die dicht', open() === '101', open()); kop(1).click(); await stil(60);
      knop().click(); await stil(60); controle('alles dicht met de vlag', open() === '000', open()); vb().click(); await stil(60); vb().click(); await stil(60); knop().click(); await stil(60); controle('en weer open', open() === '111', open()); }
    vb().click(); await stil(100);
    controle('nog een tik op de vlag: het filter blijft, de indeling wisselt naar per lijst (19 dec)', filter() === 'volg' && !!d.querySelector('#scherm-gedaan .gedaanlijstkop'), filter());
    vb().click(); await stil(100);
    d.querySelector('#scherm-gedaan .gedaanalles').click(); await stil(100);
    controle('weer per periode en een tik op het doosje: terug naar Alles, alleen vandaag open', filter() === 'alles' && open() === '1000', filter() + ' ' + open());
    w.close();
  }

  /* 5zEA. Zoektekens in Gedaan (12 dec): & herhaal en > volgen doen hetzelfde als de knoppen (de knop licht op); het
     vergrootglas geeft een menu met volgen, herhaal en tag als één rij iconen. */
  if (deel('5zEA zoektekens en zoekmenu in Gedaan (12 dec)')) {
    const od = onedrive('');
    const w = await start(od, { gedaanOpen: 'vandaag' }); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iy001', velden: { naam: 'Gewoon af', klaar: dagTerug(0) } },
      { actie: 'nieuw', soort: 'item', id: 'iy003', velden: { naam: 'Gevolgd lang geleden', klaar: dagTerug(30), volg: '1' } }], huis));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'archief', soort: 'archief', id: 'hy002', naam: 'Herhaalt af', tijd: dagTerug(0), herhaal: 'week' }, { actie: 'archief', soort: 'archief', id: 'hy004', naam: 'Herhaalt lang geleden', tijd: dagTerug(31), herhaal: 'maand' }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(120);
    const z = d.getElementById('gedaanZoek'), typ = async (x) => { z.value = x; z.dispatchEvent(new w.Event('input')); await stil(80); };
    const namen = () => [...d.querySelectorAll('#scherm-gedaan .gedaanrij .nmt, #scherm-gedaan .gedaanrij .nm:not(.metvlag)')].map((n) => n.textContent).join();
    const dicht = () => [...d.querySelectorAll('#scherm-gedaan .gedaanlijst .klapkop [aria-expanded="false"]')].length;
    const filter = () => d.querySelector('#scherm-gedaan .gedaantijd .gedaanfilter[aria-checked="true"]').dataset.filter;
    const licht = (s) => d.querySelector('#scherm-gedaan ' + s).classList.contains('licht');
    await typ('&');
    controle('& in Gedaan: alleen wat herhaalt, uit alle tijd en alles open, zoals de knop Herhaal; het filter zelf blijft Alles', filter() === 'alles' && namen() === 'Herhaalt af,Herhaalt lang geleden' && dicht() === 0, filter() + ' | ' + namen());
    controle('& in het vak: de knop Herhaal licht op, zijn eigen stand blijft uit', z.value === '&' && licht('.gedaanherhaal') && w.eval('gedaanStand.filter') === 'alles' && d.querySelector('#scherm-gedaan .gedaanherhaal').getAttribute('aria-checked') === 'false');
    await typ('>');
    controle('> in het vak: de vlag licht op en Herhaal niet meer; de eigen stand van de vlag blijft uit', licht('.gedaanvolg') && !licht('.gedaanherhaal') && w.eval('gedaanStand.filter') === 'alles');
    controle('> in Gedaan: wat je volgt, met alles open', namen() === 'Gevolgd lang geleden' && dicht() === 0, namen() + ' dicht ' + dicht());
    await typ('>gevolgd');
    controle('> met tekst erachter: zoeken binnen wat je volgt', namen() === 'Gevolgd lang geleden', namen());
    await typ('>gewoon');
    controle('> met tekst die niet gevolgd wordt: niets gevonden', namen() === '' && /Niets gevonden/.test(d.getElementById('scherm-gedaan').textContent));
    await typ('');
    controle('vak leeg: de knoppen lichten niet meer op; oudere koppen weer dicht', !licht('.gedaanvolg') && !licht('.gedaanherhaal') && filter() === 'alles' && /Gewoon af/.test(namen()) && dicht() > 0, namen());
    const knop = d.getElementById('gedaanLinks'), tl = d.getElementById('tagLijst');
    z.blur(); await stil(20); knop.click(); await stil(30);
    controle('het vergrootglas in Gedaan: een menu met twee rijen iconen: volgen (>); herhaal (&), open vinkvakjes ([) en tag (#)', !tl.hidden && tl.querySelectorAll('.menuiconen').length === 2 && [...tl.querySelectorAll('.menuiconen .menuicoon')].map((b) => b.dataset.menu + ':' + b.querySelector('.nm').textContent).join() === '>:Volgen,&:Herhaal,[:Open vinkvakjes,#:Tag');
    tl.querySelector('[data-menu=">"]').click(); await stil(80);
    controle('een tik op de vlag in het menu: > in het vak, de gevolgde regel in beeld', z.value === '>' && namen() === 'Gevolgd lang geleden', z.value + ' ' + namen());
    w.close();
  }

  /* 5zE9. Gedaan met vlagfilter (12 dec): een instelling; aan = openen op de vlag; niet als je niets volgt en niet
     vanuit zoeken. */
  if (deel('5zE9 Gedaan opent met: instelling (12 dec; 20 dec keuzeveld met Herhaal)')) {
    const od = onedrive('');
    const w = await start(od, { gedaanOpen: 'vandaag', gedaanVlag: '1' }); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ix001', velden: { naam: 'Vandaag af', klaar: dagTerug(0) } }, { actie: 'nieuw', soort: 'item', id: 'ix002', velden: { naam: 'Eergisteren af', klaar: dagTerug(2) } },
      { actie: 'nieuw', soort: 'item', id: 'ix003', velden: { naam: 'Lang geleden af', klaar: dagTerug(40) } }], huis)); await stil(80);
    const filter = () => { const b = d.querySelector('#scherm-gedaan .gedaantijd .gedaanfilter[aria-checked="true"]'); return b ? b.dataset.filter : ''; };
    const vb = () => d.querySelector('#scherm-gedaan .gedaanvolg');
    const gedaan = async () => { d.getElementById('tab-doen').click(); await stil(40); d.getElementById('tab-gedaan').click(); await stil(120); };
    controle('de instelling is bij het starten gelezen (een eerder bewaarde "1" is Volgen)', w.eval('gedaanOpent') === 'volg');
    await gedaan();
    controle('je volgt niets: Gedaan opent op Alles', filter() === 'alles', filter());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'ix003', veld: 'volg', oud: '', nieuw: '1' }], huis)); await stil(60);
    await gedaan();
    controle('je volgt iets: Gedaan opent op de vlag, alles open', filter() === 'volg' && /Lang geleden af/.test(d.getElementById('scherm-gedaan').textContent) && !/Vandaag af/.test(d.getElementById('scherm-gedaan').textContent), filter());
    d.querySelector('#scherm-gedaan .gedaanalles').click(); await stil(100);
    controle('een tik op het doosje: Alles', filter() === 'alles', filter());
    w.eval("gedaanStand.alles = true; gedaanOpenen()"); await stil(120);
    controle('vanuit zoeken (In Gedaan): op Alles, zonder vlag', filter() === 'alles', filter());
    d.getElementById('tab-instellingen').click(); await stil(80);
    { const blok = d.querySelector('[data-klap="lijsten"]'); if (!blok.querySelector('.kaart') || blok.querySelector('.kaart').hidden) { const kb = blok.querySelector('.kopbalk'); (kb.querySelector('[aria-expanded]') || kb).click(); await stil(60); } }
    controle('Instellingen: Gedaan opent met, een keuzeveld, op Volgen', d.getElementById('gedaanOpentKeuze').classList.contains('mveld') && instStand(d, 'gedaanOpentKeuze') === 'Volgen' && !d.getElementById('gedaanVlag'), instStand(d, 'gedaanOpentKeuze'));
    await instKies(w, 'gedaanOpentKeuze', 'Herhaal'); await stil(80);
    controle('Herhaal gekozen en bewaard', w.eval('gedaanOpent') === 'herhaal' && (await w.__doen.kvGet('gedaanVlag')) === 'herhaal', String(await w.__doen.kvGet('gedaanVlag')));
    await gedaan();
    controle('Herhaal gekozen maar er herhaalt niets: op Alles', filter() === 'alles', filter());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'archief', soort: 'archief', id: 'hx004', naam: 'Elke week', tijd: dagTerug(1), herhaal: 'week' }], huis)); await stil(60);
    await gedaan();
    controle('er herhaalt iets: Gedaan opent op Herhaal', w.eval('gedaanStand.filter') === 'herhaal' && w.eval('gedaanStand.tal.herhaal') > 0, w.eval('gedaanStand.filter') + ' ' + w.eval('gedaanStand.tal.herhaal'));
    d.getElementById('tab-instellingen').click(); await stil(80);
    await instKies(w, 'gedaanOpentKeuze', 'Alles'); await stil(80);
    controle('Alles gekozen en bewaard (niets)', w.eval('gedaanOpent') === '' && !(await w.__doen.kvGet('gedaanVlag')), String(await w.__doen.kvGet('gedaanVlag')));
    await gedaan();
    controle('met de instelling uit: op Alles, ook al volg je iets', filter() === 'alles', filter());
    w.close();
  }


  /* 5zE0. Gedaan (11 dec): de knop "alles in- of uitklappen" op de bovenste kop, zoals in Lijsten; niet tijdens zoeken. */
  if (deel('5zE0 Gedaan: alles in- of uitklappen op de bovenste kop (11 dec)')) {
    const od = onedrive('');
    od.klokVoor = new Date(2026, 11, 15, 12, 0).getTime() - Date.now();
    const w = await start(od, { gedaanOpen: 'vandaag' }); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date(Date.now() + od.klokVoor)) /* de klok van de app (16 dec: met de echte datum faalde dit na 15 dec) */, dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ie001', velden: { naam: 'Vandaag af', klaar: dagTerug(0) } }, { actie: 'nieuw', soort: 'item', id: 'ie002', velden: { naam: 'Gisteren af', klaar: dagTerug(1) } },
      { actie: 'nieuw', soort: 'item', id: 'ie003', velden: { naam: 'Eerder af', klaar: dagTerug(3), volg: '1' } }, { actie: 'nieuw', soort: 'item', id: 'ie004', velden: { naam: 'Vorig jaar af', klaar: dagTerug(400) } }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(120);
    const groepen = () => [...d.querySelectorAll('#scherm-gedaan .gedaanlijst section')], open = () => groepen().map((g) => (g.querySelector(':scope > .lijst, :scope > .jaarinhoud') ? '1' : '0')).join(''), ak = () => d.querySelectorAll('#scherm-gedaan .alleskl');
    controle('vandaag, gisteren, vorige week en een jaar; vandaag en gisteren open; één knop alles klappen, op de bovenste kop: er staat iets open, dus Alles dichtklappen', open() === '1100' && ak().length === 1 && groepen()[0].contains(ak()[0]) && ak()[0].getAttribute('aria-label') === 'Alles dichtklappen', open() + ' ' + ak().length);
    ak()[0].click(); await stil(80);
    controle('één tik: alles dicht', open() === '0000' && ak()[0].getAttribute('aria-label') === 'Alles openklappen', open()); ak()[0].click(); await stil(80);
    controle('nog een tik: alle koppen open, ook de maanden in het jaar; de knop zegt weer Alles dichtklappen', open() === '11111' && ak()[0].getAttribute('aria-label') === 'Alles dichtklappen', open());
    for (const i of [0, 1, 2, 3]) { groepen()[i].querySelector('.kopbalk').click(); await stil(40); } controle('zelf alles dicht, met een open maand in het dichte jaar: de knop klapt open', open() === '0000' && ak()[0].getAttribute('aria-label') === 'Alles openklappen', open()); ak()[0].click(); await stil(40);
    ak()[0].click(); await stil(80);
    controle('en weer: alles dicht (ook vandaag); de dichte bovenste kop heeft zijn lijn', open() === '0000' && ak()[0].getAttribute('aria-label') === 'Alles openklappen' && /solid/.test(groepen()[0].querySelector('.kopbalk').style.borderBottom), open());
    groepen()[1].querySelector('.kopbalk').click(); await stil(80);
    controle('één kop los open: de knop wordt Alles dichtklappen', open() === '0100' && ak()[0].getAttribute('aria-label') === 'Alles dichtklappen', open());
    const zoek = d.getElementById('gedaanZoek'); zoek.value = 'af'; zoek.dispatchEvent(new w.Event('input')); await stil(120);
    controle('tijdens zoeken: alles open, met de knop', !open().includes('0') && ak().length === 1 && ak()[0].getAttribute('aria-label') === 'Alles dichtklappen', open() + ' ' + ak().length);
    ak()[0].click(); await stil(60); controle('alles dicht tijdens zoeken', !open().includes('1'), open()); groepen()[0].querySelector('.kopbalk').click(); await stil(60); controle('en één kop open', open() === '1000', open());
    zoek.value = 'a'; zoek.dispatchEvent(new w.Event('input')); await stil(80); controle('iets anders zoeken: alles weer open', !open().includes('0'), open()); zoek.value = ''; zoek.dispatchEvent(new w.Event('input')); await stil(80); controle('klaar met zoeken: de koppen zoals je ze had', open() === '0100', open());
    /* De knop in de titelbalk volgt: zonder koppen om te klappen staat hij uit. */
    w.eval("titelKlap = true; titelKnoppen()"); await stil(30); const kk = d.getElementById('kopKlap'); controle('de knop in de titelbalk werkt hier', !kk.disabled && kk.getAttribute('aria-label') === 'Alles dichtklappen'); zoek.value = 'vandaag af'; zoek.dispatchEvent(new w.Event('input')); await stil(80); controle('met maar één kop staat hij uit', kk.disabled && ak().length === 0, kk.disabled + ' ' + ak().length);
    w.close();
  }

  /* 5zDX. Volgen (11 dec): een gedaan item dat je nog in de gaten houdt. "Afronden en volgen" in het menu van een open
     regel; in Gedaan een vlag achter de naam, een filter met het aantal, aan/uit in het leesvenster en in het menu; weer
     open = niet meer volgen. */
  if (deel('5zDX volgen: afronden en volgen, vlag en filter in Gedaan (11 dec)')) {
    const od = onedrive('');
    const w = await startOud(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, nu = w.__doen.tijdstipTekst(new Date()), vandaag = w.__doen.datumTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ix001', velden: { naam: 'Offerte' } }, { actie: 'nieuw', soort: 'item', id: 'ix002', velden: { naam: 'Al af', klaar: nu } },
      { actie: 'nieuw', soort: 'item', id: 'ix003', velden: { naam: 'Vuilnis', datum: vandaag, herhaal: 'week' } }, { actie: 'nieuw', soort: 'item', id: 'ix004', velden: { naam: 'Ook af', klaar: nu } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const rec = (id) => w.__doen.modelVan(huis).items.get(id);
    const menu = async (sel) => { const r = d.querySelector(sel); r.dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 50 })); await stil(60); return [...d.querySelectorAll('.rijmenu button, #rijMenu button, [role="menu"] [role="menuitem"]')]; };
    w.eval('metMuis = () => true');
    let ks = await menu('#doenLijst .actierij[data-id="ix001"]'); const nm = ks.map((b) => b.textContent.trim());
    controle('menu van een open regel: Afronden en volgen direct onder Afronden', nm.indexOf('Afronden en volgen') === nm.indexOf('Afronden') + 1 && nm.indexOf('Afronden') !== -1, nm.join('|'));
    ks.find((b) => b.textContent.trim() === 'Afronden en volgen').click(); await slaap(1700);
    controle('Afronden en volgen: gedaan en gevolgd', !!rec('ix001').klaar && rec('ix001').volg === '1', JSON.stringify(rec('ix001')));
    w.eval("actieAfvinken(zoekItem('ix003'), true)"); await slaap(1700);
    const kopie = [...w.__doen.modelVan(huis).items.values()].find((r) => r.van === 'ix003');
    controle('herhalend: de gedane keer wordt gevolgd, de actie zelf loopt door zonder volgen', !!kopie && kopie.volg === '1' && !rec('ix003').volg && rec('ix003').datum > vandaag, JSON.stringify(kopie || null));
    d.getElementById('tab-gedaan').click(); await stil(120);
    const rij = (id) => d.querySelector('#scherm-gedaan .gedaanrij[data-id="' + id + '"]'), vb = () => d.querySelector('#scherm-gedaan .gedaanvolg');
    controle('de vlag staat vooraan de naam (12 dec), buiten het afgekapte deel: ook bij een lange naam zichtbaar', (() => { const nm = rij('ix001').querySelector('.nm'); return nm.classList.contains('metvlag') && nm.children.length === 2 && nm.firstChild.className === 'volgteken' && nm.lastChild.className === 'nmt' && nm.textContent === rec('ix001').naam; })());
    controle('Gedaan: een vlag bij de naam van wat je volgt, niet bij de rest', !!rij('ix001') && !!rij('ix001').querySelector('.volgteken') && !!rij('ix002') && !rij('ix002').querySelector('.volgteken'));
    controle('filterknop Volgen: uit, met het aantal (2)', !!vb() && vb().getAttribute('aria-checked') === 'false' && /, 2$/.test(vb().getAttribute('aria-label')) && vb().querySelector('.n').textContent === '2', vb() && vb().getAttribute('aria-label'));
    vb().click(); await stil(80);
    controle('filter aan: alleen wat je volgt', vb().getAttribute('aria-checked') === 'true' && !!rij('ix001') && !rij('ix002') && !rij('ix004'));
    d.querySelector('#scherm-gedaan .gedaanalles').click(); await stil(80);
    ks = await menu('#scherm-gedaan .gedaanrij[data-id="ix002"]');
    controle('menu van een gedaan item: Volgen', ks.some((b) => b.textContent.trim() === 'Volgen'), ks.map((b) => b.textContent.trim()).join('|'));
    ks.find((b) => b.textContent.trim() === 'Volgen').click(); await stil(100);
    controle('Volgen in het menu: aan, de vlag erbij en de teller 3', rec('ix002').volg === '1' && !!rij('ix002').querySelector('.volgteken') && vb().querySelector('.n').textContent === '3', vb().querySelector('.n').textContent);
    ks = await menu('#scherm-gedaan .gedaanrij[data-id="ix002"]');
    ks.find((b) => b.textContent.trim() === 'Niet meer volgen').click(); await stil(100);
    controle('Niet meer volgen: uit, teller 2', !rec('ix002').volg && vb().querySelector('.n').textContent === '2');
    w.eval("gedaanLezen('ix004', 'item')"); await stil(60);
    const lk = () => d.querySelector('#keuze .lsvolg');
    const was = !!lk() && lk().getAttribute('aria-pressed') === 'false';
    lk().click(); await stil(80);
    controle('leesvenster van een gedaan item: de vlagknop zet Volgen aan (het venster blijft open)', was && rec('ix004').volg === '1' && !!d.getElementById('keuze') && lk().getAttribute('aria-pressed') === 'true');
    lk().click(); await stil(80);
    controle('en weer uit', !rec('ix004').volg && lk().getAttribute('aria-pressed') === 'false');
    w.eval('sluitKeuze()'); await stil(30);
    w.eval("actieHeropenen(zoekItem('ix001'), true)"); await stil(120);
    controle('een gevolgd item terugzetten: weer open en niet meer gevolgd', !rec('ix001').klaar && !rec('ix001').volg, JSON.stringify(rec('ix001')));
    w.close();
  }

  /* 5zDW. Zonder map stap 3 (11 dec): een gearchiveerde regel krijgt Lijst en Map (niet zolang zijn item nog in Gedaan
     staat); een andere map verplaatst de regel naar dat archief (ontvang/vertrek, met Ongedaan maken); een gedaan item dat
     verhuist neemt zijn regel mee; een vol archief in het doel weigert een regel die er meteen buiten zou vallen. */
  if (deel('5zDW archiefregel: Lijst en Map, naar het archief van een andere map (11 dec)')) {
    const od = onedrive('');
    const w = await startOud(od); await rust(1200); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const werk = await maak('Werk'), huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'la001', velden: { naam: 'Klussen' } },
      { actie: 'archief', soort: 'archief', id: 'gr001', naam: 'Oud klusje', tijd: '2026-03-05T10:00', notitie: 'met #tag' },
      { actie: 'archief', soort: 'archief', id: 'gr002', naam: 'Hoort bij item', tijd: '2026-12-01T09:00' },
      { actie: 'nieuw', soort: 'item', id: 'ia002', velden: { naam: 'Hoort bij item', klaar: '2026-12-01T09:00', archief: 'gr002' } },
      { actie: 'archief', soort: 'archief', id: 'gr004', naam: 'Heel oud', tijd: '2025-01-05T10:00' }], huis));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lb001', velden: { naam: 'Projecten' } }, { actie: 'archief', soort: 'archief', id: 'gw001', naam: 'Al in Werk', tijd: '2026-06-01T10:00' }], werk)); await rust(2500);
    const reg = (b, id) => { const m = w.__doen.modelVan(b); return m && m.archief.get(id); }, it = (b, id) => { const m = w.__doen.modelVan(b); return m && m.items.get(id); };
    const st = (x, extra) => JSON.stringify(Object.assign({ naam: x.naam, notitie: x.notitie || '', datum: x.tijd.slice(0, 10), tijd: x.tijd.slice(11, 16), lijst: x.lijst || '', map: huis, nieuweLijst: null }, extra));
    const ongedaan = () => [...d.querySelectorAll('#meldingen button')].find((b) => /Ongedaan/.test(b.textContent));
    w.eval("gedaanBewerken('gr001', '')"); await stil(60);
    controle('gearchiveerde regel zonder item in Gedaan: de velden Lijst en Map in het venster', !!d.querySelector('#keuze #lzLijst') && !!d.querySelector('#keuze #lzMap') && /Huis/.test(d.querySelector('#keuze #lzMap').textContent));
    w.eval('sluitKeuze()'); await stil(30);
    w.eval("gedaanBewerken('gr002', '')"); await stil(60);
    controle('regel waarvan het item nog in Gedaan staat: geen velden Lijst en Map (je verplaatst het item)', !d.querySelector('#keuze #lzLijst') && !d.querySelector('#keuze #lzMap') && !!d.querySelector('#keuze #lzNaam'));
    w.eval('sluitKeuze()'); await stil(30);
    /* Via het venster zelf: Welke map? kiezen en Opslaan (de rest hieronder roept gedaanOpslaan rechtstreeks aan). */
    w.eval("gedaanBewerken('gr004', '')"); await stil(60);
    d.querySelector('#keuze #lzMap').click(); await stil(60);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim().startsWith('Werk')).click(); await stil(120);
    const venster = !!d.querySelector('#keuze #lzMap') && /Werk/.test(d.querySelector('#keuze #lzMap').textContent);
    d.querySelector('#keuze #lzOpslaan').click(); await rust(3000);
    controle('in het venster: Welke map? kiezen, het venster komt terug met die map, Opslaan verplaatst de regel', venster && !!reg(werk, 'gr004') && !reg(huis, 'gr004'), String(venster));
    ongedaan().click(); await rust(3000);
    const ok1 = w.eval("gedaanOpslaan('gr001', " + st(reg(huis, 'gr001'), { lijst: 'la001' }) + ", '')"); await stil(80);
    controle('een andere lijst in dezelfde map: de regel krijgt die lijst', ok1 === true && reg(huis, 'gr001').lijst === 'la001', JSON.stringify(reg(huis, 'gr001')));
    const ok2 = w.eval("gedaanOpslaan('gr001', " + st(reg(huis, 'gr001'), { map: werk, lijst: 'lb001', naam: 'Oud klusje (werk)' }) + ", '')"); await rust(3000);
    const r2 = reg(werk, 'gr001');
    controle('een andere map: de regel staat in het archief van die map (met naam, tijd, notitie, de gekozen lijst en ontv) en niet meer in de oude', ok2 === true && !reg(huis, 'gr001') && !!r2 && r2.naam === 'Oud klusje (werk)' && r2.tijd === '2026-03-05T10:00' && r2.notitie === 'met #tag' && r2.lijst === 'lb001' && !!r2.ontv, JSON.stringify(r2 || null));
    controle('melding "staat nu in Werk" met Ongedaan maken', !!ongedaan() && /staat nu in Werk/.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    ongedaan().click(); await rust(3000);
    controle('Ongedaan maken: terug in het archief van de oude map, zoals hij was (naam, lijst)', !reg(werk, 'gr001') && !!reg(huis, 'gr001') && reg(huis, 'gr001').naam === 'Oud klusje' && reg(huis, 'gr001').lijst === 'la001', JSON.stringify(reg(huis, 'gr001') || null));
    w.eval('var archiefBewarenOud = archiefBewaren; archiefBewaren = () => 1');
    const ok3 = w.eval("gedaanOpslaan('gr004', " + st(reg(huis, 'gr004'), { map: werk, lijst: '' }) + ", '')"); await rust(1500);
    controle('het archief van het doel is vol en de regel is ouder dan wat daar blijft: geweigerd met een melding, de regel blijft staan', ok3 === false && !!reg(huis, 'gr004') && !reg(werk, 'gr004') && /archief van Werk is vol/.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    w.eval('archiefBewaren = archiefBewarenOud'); w.eval("meldingWeg(M.fout)");
    const ok4 = w.eval("gedaanOpslaan('ia002', " + st({ naam: 'Hoort bij item', tijd: '2026-12-01T09:00' }, { map: werk, lijst: '' }) + ", 'item')"); await rust(3000);
    controle('een gedaan item naar een andere map: zijn regel in Archief gaat mee', ok4 === true && !!it(werk, 'ia002') && !it(huis, 'ia002') && !!reg(werk, 'gr002') && !reg(huis, 'gr002') && it(werk, 'ia002').archief === 'gr002', JSON.stringify([!!it(werk, 'ia002'), !!reg(werk, 'gr002'), !!reg(huis, 'gr002')]));
    ongedaan().click(); await rust(3000);
    controle('Ongedaan maken: het item én zijn regel terug in de oude map', !!it(huis, 'ia002') && !!reg(huis, 'gr002') && !reg(werk, 'gr002') && !it(werk, 'ia002'), JSON.stringify([!!it(huis, 'ia002'), !!reg(huis, 'gr002'), !!reg(werk, 'gr002')]));
    w.close();
  }

  /* 5zFA. Taglijstje, stap 3 van de review (14 dec): de instelling Taglijstje (bij de regel of onderaan), het vak wijst
     voor een schermlezer naar het lijstje, en het lijstje komt ook op met de pijltjes in een tag. De plek zelf meet de
     opmaaktest (jsdom kent geen opmaak). */
  if (deel('5zFA taglijstje: instelling, schermlezer, pijltjes in een tag (14 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'tf001', velden: { naam: 'Heg', notitie: 'iets #werk' } }, { actie: 'nieuw', soort: 'item', id: 'tf002', velden: { naam: 'Gras' } }], huis)); await stil(80);
    /* De instelling. */
    d.getElementById('tab-instellingen').click(); await stil(60);
    for (const bl of d.querySelectorAll('#scherm-instellingen .blok')) if (bl.querySelector('.kaart[hidden]')) bl.querySelector('.kopbalk').click();
    await stil(40);
    { const k0 = await instOpties(w, 'tagStandKeuze');
      controle('Instellingen › Notities: Taglijstje, een keuzeveld (18 dec): Bij de regel (standaard) of Onderaan', k0 === 'Bij de regel*,Onderaan' && instStand(d, 'tagStandKeuze') === 'Bij de regel' && !!d.getElementById('tagStandKeuze').closest('[data-klap="notities"]'), k0); }
    await instKies(w, 'tagStandKeuze', 'Onderaan'); await stil(40);
    controle('Onderaan gekozen: de stand is de strook, het veld zegt Onderaan, het venster dicht', w.eval('tagStrook') === true && instStand(d, 'tagStandKeuze') === 'Onderaan' && !d.getElementById('keuze'));
    controle('per apparaat bewaard (KEUZES)', w.eval('KEUZES.tagStand.waarde()') === 'strook');
    await instKies(w, 'tagStandKeuze', 'Bij de regel'); await stil(40);
    /* Schermlezer en pijltjes. */
    d.getElementById('tab-doen').click(); await stil(30);
    w.eval('actieOpenen')('tf002'); await stil(60);
    const nt = d.getElementById('actieNotitie'), lijst = d.getElementById('tagLijst');
    const typ = async (tekst, plek) => { nt.focus(); nt.value = tekst; const p = plek === undefined ? tekst.length : plek; nt.setSelectionRange(p, p); nt.dispatchEvent(new w.Event('input')); await stil(60); };
    const toets = (key, soort) => { const e = new w.KeyboardEvent(soort || 'keydown', { key, bubbles: true, cancelable: true }); nt.dispatchEvent(e); return e.defaultPrevented; };
    await typ('heg #');
    controle('het lijstje open: het vak zegt dat (aria-expanded, aria-controls, aria-autocomplete)', !lijst.hidden && nt.getAttribute('aria-expanded') === 'true' && nt.getAttribute('aria-controls') === 'tagLijst' && nt.getAttribute('aria-autocomplete') === 'list');
    toets('ArrowDown'); await stil(20);
    { const k = lijst.querySelector('.tagoptie.kies');
      controle('pijl omlaag: het vak wijst naar de aangewezen tag (aria-activedescendant)', !!k && !!k.id && nt.getAttribute('aria-activedescendant') === k.id && !!d.getElementById(k.id), nt.getAttribute('aria-activedescendant')); }
    await typ('heg en meer', 11);
    controle('het lijstje dicht: aria-expanded uit, niets aangewezen', lijst.hidden && nt.getAttribute('aria-expanded') === 'false' && !nt.hasAttribute('aria-activedescendant'));
    /* Met de pijltjes in een tag gaan (15i). */
    await typ('heg #wer en meer', 16);
    controle('cursor achteraan, niet in een tag: geen lijstje', lijst.hidden);
    nt.setSelectionRange(7, 7); toets('ArrowLeft', 'keyup'); await stil(60);
    controle('pijl naar links in een tag: het lijstje komt op', !lijst.hidden && /werk/.test(lijst.textContent), lijst.textContent);
    nt.setSelectionRange(16, 16); toets('ArrowRight', 'keyup'); await stil(60);
    controle('pijl naar rechts uit de tag: het lijstje gaat dicht', lijst.hidden);
    nt.setSelectionRange(6, 6); toets('End', 'keyup'); await stil(60);
    controle('ook met Home en End', !lijst.hidden);
    toets('ArrowDown'); await stil(20); const kies = lijst.querySelector('.tagoptie.kies'); toets('ArrowDown', 'keyup'); await stil(40);
    controle('pijl omlaag met het lijstje open: van het lijstje (de keuze blijft staan, niet opnieuw opgebouwd)', !lijst.hidden && !!kies && kies.isConnected && kies.classList.contains('kies'));
    nt.blur(); await stil(40);
    w.close();
  }

  /* 5zFG. Selecteren in Gedaan (14 dec; 15 dec op de tijdlijn): het hokje in de filterbalk of Selecteren in het menu,
     hokjes op regels en koppen (dag, week, maand, jaar), de schakelaar Archief / + Gedaan, Ouder dan, nooit een gevolgd
     item, Shift+klik, verwijderen als één wijziging met Ongedaan maken, en stoppen (kruisje, Escape, tabblad, map). */
  if (deel('5zFG selecteren in Gedaan: meer tegelijk verwijderen (14 dec; 15 dec)')) {
    const od = onedrive('');
    od.klokVoor = new Date(2026, 11, 15, 12, 0).getTime() - Date.now(); // dinsdag 15 dec 2026
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([
      { actie: 'nieuw', soort: 'item', id: 'ks001', velden: { naam: 'Een', klaar: '2026-12-15T11:10' } }, { actie: 'nieuw', soort: 'item', id: 'ks002', velden: { naam: 'Twee', klaar: '2026-12-15T10:10' } },
      { actie: 'nieuw', soort: 'item', id: 'ks003', velden: { naam: 'Drie', klaar: '2026-12-15T09:10' } }, { actie: 'nieuw', soort: 'item', id: 'ks004', velden: { naam: 'Vier', klaar: '2026-12-14T09:10' } },
      { actie: 'nieuw', soort: 'item', id: 'ks005', velden: { naam: 'Vijf', klaar: '2026-12-14T08:10' } }, { actie: 'nieuw', soort: 'item', id: 'ks006', velden: { naam: 'Zes', klaar: '2026-12-14T07:10', volg: '1' } }, { actie: 'nieuw', soort: 'item', id: 'ks007', velden: { naam: 'Oud gedaan', klaar: '2026-02-01T07:10' } },
      { actie: 'archief', soort: 'archief', id: 'kr004', naam: 'Gisteren archief', tijd: '2026-12-14T06:10' },
      { actie: 'archief', soort: 'archief', id: 'kr001', naam: 'Oud een', tijd: '2026-03-05T10:00' }, { actie: 'archief', soort: 'archief', id: 'kr002', naam: 'Oud twee', tijd: '2026-03-04T10:00' },
      { actie: 'archief', soort: 'archief', id: 'kr003', naam: 'Heel oud', tijd: '2025-06-01T10:00' }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(60);
    const rij = (id) => d.querySelector('#gedaanScherm .gedaanrij[data-id="' + id + '"]'), kop = () => d.querySelector('#gedaanScherm .wdkop'), sb = () => d.querySelector('#gedaanScherm .selbalk');
    const tal = () => sb().querySelector('.seltal').textContent, kies = () => [...(w.eval('gedaanStand.kies') || [])].map((k) => k.split(':')[1]).sort().join();
    const kk = (g) => d.querySelector('#gedaanScherm .kopkies[data-groep="' + g + '"]');
    const it = (id) => w.__doen.modelVan(huis).items.get(id), ar = (id) => w.__doen.modelVan(huis).archief.get(id);
    { const act = w.eval('veegActies')(rij('ks002')), ks = w.eval('rijMenuKeuzes')(act).map((k) => k[3]);
      controle('menu van een regel in Gedaan: geen Selecteren meer (15 dec: dat doet het hokje in de titelbalk); Verwijderen de laatste', !act.kies && !ks.includes('kies') && ks[ks.length - 1] === 'weg', ks.join());
      controle('buiten de selectiestand geen balk; de filterbalk met het lege hokje', sb().hidden && !kop().classList.contains('kiest') && !!kop().querySelector('.gedaankiesknop svg')); }
    kop().querySelector('.gedaankiesknop').click(); await stil(30);
    const meerKies = async (balk, naam) => { balk.querySelector('.selmeer').click(); await stil(20); const k = [...d.querySelectorAll('.rijmenu [role="menuitem"]')].find((b) => b.textContent.trim() === naam); if (k) k.click(); else w.eval('rijMenuDicht()'); await stil(40); return !!k; };
    const menuNu = async () => { sb().querySelector('.selmeer').click(); await stil(20); const n = [...d.querySelectorAll('.rijmenu [role="menuitem"]')].map((b) => b.textContent.trim()); w.eval('rijMenuDicht()'); await stil(10); return n.join(); };
    const fokus0 = d.activeElement === sb().querySelector('.selstop'), leeg = await menuNu();
    controle('Selecteren: één balk (kruisje, aantal, Meer; geen schakelaar), niets gekozen; in Meer dan alleen Ouder dan; elke regel een hokje, behalve wat je volgt', !sb().hidden && kop().classList.contains('kiest') && tal() === '0 geselecteerd' && leeg === 'Ouder dan …' && !sb().querySelector('.selmeer').disabled && !sb().querySelector('.selalles') && !sb().querySelector('.selreik') && [...sb().querySelector('.selrij').children].map((x) => x.classList[0]).join() === 'selstop,seltal,selmeer'
      && rij('ks002').getAttribute('aria-pressed') === 'false' && !!rij('ks001').querySelector('.selhok svg') && !rij('ks006').querySelector('.selhok svg') && !rij('ks006').hasAttribute('aria-pressed') && fokus0, tal() + ' ' + leeg);
    rij('ks002').click(); await stil(10);
    { const n = await menuNu(); controle('één gedaan item gekozen: Meer met Terugzetten, Volgen, Ouder dan, Bewaren als tekst, Verwijderen (rood, onderaan)', tal() === '1 geselecteerd' && n === 'Terugzetten,Volgen,Ouder dan …,Bewaren als tekst,Verwijderen', n); }
    controle('tijdens selecteren: geen vegen, menu of knoppen bij de muis', Object.keys(w.eval('veegActies')(rij('ks001'))).length === 0);
    rij('ks003').click(); await stil(10); rij('ks002').click(); await stil(10); rij('ks006').click(); await stil(10);
    controle('een tik op een regel vinkt aan en weer uit (geen venster); een gevolgd item niet', kies() === 'ks003' && !d.querySelector('#keuze'), kies());
    rij('kr004').dispatchEvent(new w.MouseEvent('click', { bubbles: true, shiftKey: true })); await stil(10);
    controle('Shift+klik: alles tussen de laatst aangevinkte en deze regel, zonder het gevolgde item', kies() === 'kr004,ks003,ks004,ks005', kies());
    controle('kophokjes: vandaag half gekozen (streepje), gisteren helemaal (het gevolgde telt niet mee)', !kk('2026-12-15').hidden && kk('2026-12-15').getAttribute('aria-pressed') === 'mixed' && kk('2026-12-14').getAttribute('aria-pressed') === 'true', kk('2026-12-15').getAttribute('aria-pressed'));
    kk('2026-12-15').click(); await stil(10); const a = kies(); kk('2026-12-15').click(); await stil(10);
    controle('het hokje van een kop kiest alles eronder, nog een tik haalt het eraf', a === 'kr004,ks001,ks002,ks003,ks004,ks005' && kies() === 'kr004,ks004,ks005', a + ' / ' + kies());
    kk('m:2026-03').click(); kk('j:2025').click(); await stil(10);
    controle('een dichte maand en een dicht jaar: hun regels gekozen, ook al staan ze niet in beeld', kies() === 'kr001,kr002,kr003,kr004,ks004,ks005' && !rij('kr001') && kk('m:2026-03').getAttribute('aria-pressed') === 'true', kies());
    sb().querySelector('.selstop').click(); await stil(20);
    kop().querySelector('.gedaankiesknop').click(); await stil(20);
    controle('het lege hokje in de filterbalk: selecteren, niets gekozen', !!w.eval('gedaanStand.kies') && kies() === '' && tal() === '0 geselecteerd');
    await meerKies(sb(), 'Ouder dan …'); await stil(10);
    { const opties = [...d.querySelectorAll('#keuze .opties button')].map((b) => b.textContent);
      controle('Ouder dan: de grenzen met het aantal (archief en afgevinkte acties samen, zonder gevolgde), zonder grens die niets neemt', opties.join('|') === 'Ouder dan 3 maanden · 4|Ouder dan 6 maanden · 4|Ouder dan 1 jaar · 1', opties.join('|'));
      [...d.querySelectorAll('#keuze .opties button')].find((b) => /1 jaar/.test(b.textContent)).click(); await stil(30); }
    controle('Ouder dan 1 jaar: die regels gekozen, de selectie blijft aan', kies() === 'kr003' && !!w.eval('gedaanStand.kies') && !d.getElementById('keuze'), kies());
    { const toets = (key, o) => d.dispatchEvent(new w.KeyboardEvent('keydown', Object.assign({ key, bubbles: true, cancelable: true }, o || {})));
      toets('a', { ctrlKey: true }); await stil(10);
      controle('Ctrl+A: alles in beeld, nooit het gevolgde item', kies() === 'kr001,kr002,kr003,kr004,ks001,ks002,ks003,ks004,ks005,ks007', kies()); }
    { const z = d.getElementById('gedaanZoek'); z.value = 'oud'; z.dispatchEvent(new w.Event('input')); await stil(60); }
    controle('zoeken houdt alleen wat in beeld blijft', kies() === 'kr001,kr002,kr003,ks007' && tal() === '4 geselecteerd', kies());
    { const st = sb().querySelector('.seltal'), zicht = st.firstChild && st.firstChild.nodeType === 3 ? st.firstChild.textContent : '';
      controle('het aantal: in beeld alleen het getal, "geselecteerd" alleen voor de schermlezer (15 dec)', zicht === '4' && !!st.querySelector('.vh') && st.querySelector('.vh').textContent === ' geselecteerd', st.innerHTML); }
    { const z = d.getElementById('gedaanZoek'); z.value = ''; z.dispatchEvent(new w.Event('input')); await stil(60); }
    rij('ks001').click(); await stil(10);
    await meerKies(sb(), 'Verwijderen'); await stil(20);
    const mld = [...d.querySelectorAll('#meldingen .melding, #meldingen')].map((m) => m.textContent).join(' ');
    controle('verwijderen: meteen (geen vraag), gedaan item en archiefregels samen; de selectiestand stopt; "5 items verwijderd."', !it('ks001') && !ar('kr001') && !ar('kr003') && !!it('ks002') && !!it('ks006') && !w.eval('gedaanStand.kies') && sb().hidden && /5 items verwijderd\./.test(mld) && !d.querySelector('#keuze'), mld);
    { const o = [...d.querySelectorAll('#meldingen button')].find((b) => /Ongedaan/.test(b.textContent)); o.click(); await stil(60); }
    controle('Ongedaan maken zet alles in één keer terug', !!it('ks001') && !!ar('kr001') && !!ar('kr003') && !!it('ks001').klaar);
    const start2 = async () => { w.eval('gedaanKiesStart()'); await stil(20); return !!w.eval('gedaanStand.kies'); };
    { const a = await start2(); sb().querySelector('.selstop').click(); await stil(20);
      const b = await start2(); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20); const na = !w.eval('gedaanStand.kies');
      controle('stoppen: het kruisje en Escape (de laag)', a && b && na && sb().hidden && !d.querySelector('#gedaanScherm .selhok'), [a, b, na].join()); }
    { await start2(); d.getElementById('tab-doen').click(); await stil(30); const laag = !w.eval('menuLaag.kies'); d.getElementById('tab-gedaan').click(); await stil(60);
      const tab = laag && !w.eval('gedaanStand.kies') && sb().hidden;
      await start2(); w.eval("gedaanStand.kiesB = 'anders'; tekenLog()"); await stil(20);
      controle('stoppen: een ander tabblad (ook de stap voor de terugknop is weg), en een andere map', tab && !w.eval('gedaanStand.kies') && sb().hidden && !kop().classList.contains('kiest'), String(tab)); }
    { /* Ctrl+A, en verwijderen via Meer (Delete doet niets meer); vanaf 25 tegelijk blijft de melding staan (geen aftellen) tot een tik of toets elders. */
      w.__doen.handelen(Array.from({ length: 26 }, (_, i) => ({ actie: 'archief', soort: 'archief', id: 'kv' + String(i).padStart(3, '0'), naam: 'Veel ' + i, tijd: '2026-02-10T10:00' }))); await stil(60);
      await start2();
      const toets = (key, o) => d.dispatchEvent(new w.KeyboardEvent('keydown', Object.assign({ key, bubbles: true, cancelable: true }, o || {})));
      toets('a', { ctrlKey: true }); await stil(10); const n = w.eval('gedaanStand.kies.size');
      toets('Delete'); await stil(30); const inVak = !!w.eval('gedaanStand.kies') && !!ar('kv000');
      w.eval('gedaanKiesWeg()'); await stil(60);
      const mel = () => [...d.querySelectorAll('#meldingen > *')].find((m) => /items verwijderd/.test(m.textContent));
      const m0 = mel(), zonderAftel = !!m0 && !m0.querySelector('.aftel') && !!m0.querySelector('.vinkknop');
      m0.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); await stil(10); const blijft = !!mel();
      controle('Ctrl+A kiest alles; Delete doet niets (alleen navigeren), Verwijderen in Meer wel; bij 25 of meer de melding zonder aftellen, met het vinkje; een tik in de melding houdt hem', n === 36 && inVak && !ar('kv000') && !it('ks002') && !!it('ks006') && zonderAftel && blijft, [n, inVak, zonderAftel, blijft].join());
      mel().querySelector('button').click(); await stil(60); const terug = !!ar('kv000') && !!ar('kv025');
      await start2(); toets('a', { ctrlKey: true }); w.eval('gedaanKiesWeg()'); await stil(60); const m1 = !!mel();
      d.body.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); await stil(10);
      controle('Ongedaan maken zet alles terug; een tik elders haalt de blijvende melding weg', terug && m1 && !mel(), [terug, m1].join());
      w.__doen.handelen([]); }
    w.close();
  }

  /* 5zFI. Selecteren na de review (15 dec, punten 3, 4, 6, 7, 9, 14): één selectiebalk; een item dat intussen gevolgd
     wordt valt uit de keuze en de prullenbak slaat het over; Shift+klik alleen over regels in beeld; Toon meer houdt de
     focus in zijn eigen kop; Spatie, pijltjes, voorleestekst en de radiogroep; filtertoetsen en vegen doen niets
     tijdens selecteren; de melding noemt de regel die echt weg is. */
  if (deel('5zFI selecteren: review stap 2 (15 dec)')) {
    const od = onedrive('');
    od.klokVoor = new Date(2026, 11, 15, 12, 0).getTime() - Date.now(); // dinsdag 15 dec 2026
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([
      { actie: 'nieuw', soort: 'item', id: 'ki001', velden: { naam: 'Een', klaar: '2026-12-15T11:10' } }, { actie: 'nieuw', soort: 'item', id: 'ki002', velden: { naam: 'Twee', klaar: '2026-12-15T10:10' } }, { actie: 'nieuw', soort: 'item', id: 'ki003', velden: { naam: 'Drie', klaar: '2026-12-15T09:10' } },
      { actie: 'archief', soort: 'archief', id: 'kj001', naam: 'Vorige', tijd: '2026-12-09T10:00' },
      { actie: 'archief', soort: 'archief', id: 'kj002', naam: 'Begin', tijd: '2026-12-03T10:00' }, { actie: 'archief', soort: 'archief', id: 'kj003', naam: 'Begin twee', tijd: '2026-12-02T10:00' }, { actie: 'archief', soort: 'archief', id: 'kj005', naam: 'Begin drie', tijd: '2026-12-01T10:00' },
      { actie: 'archief', soort: 'archief', id: 'kj004', naam: 'Gisteren', tijd: '2026-12-14T10:00' }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(60);
    const hs = d.getElementById('gedaanScherm'), rij = (id) => hs.querySelector('.gedaanrij[data-id="' + id + '"]'), kies = () => [...(w.eval('gedaanStand.kies') || [])].map((k) => k.split(':')[1]).sort().join();
    const filter = () => hs.querySelector('.gedaantijd .gedaanfilter[aria-checked="true"]').dataset.filter;
    controle('één filterbalk en één selectiebalk (de kop één keer opgebouwd)', hs.querySelectorAll('.selbalk').length === 1 && hs.querySelectorAll('.gedaanfilters').length === 1 && hs.querySelectorAll('.gedaanalles').length === 1);
    { const g = hs.querySelector('.gedaanfilters > [role="radiogroup"]');
      controle('de radiogroep (schermlezer) bevat alleen de drie filters, niet het hokje', !!g && g.getAttribute('aria-owns') === 'gedaanF-alles gedaanF-volg gedaanF-herhaal' && !hs.querySelector('.gedaantijd').getAttribute('role') && g.getAttribute('aria-owns').split(' ').every((id) => d.getElementById(id) && d.getElementById(id).getAttribute('role') === 'radio')); }
    w.eval('gedaanKiesStart()'); await stil(20);
    rij('ki001').click(); await stil(10);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'ki001', veld: 'volg', oud: '', nieuw: '1' }], huis)); await stil(60);
    controle('een item dat intussen gevolgd wordt (zoals na een sync): uit de keuze, als niet te kiezen gemeld', kies() === '' && rij('ki001').getAttribute('aria-disabled') === 'true' && /niet te selecteren/.test(rij('ki001').querySelector('.vh').textContent), kies());
    controle('tijdens selecteren zegt de voorleestekst "selecteren"', rij('ki002').querySelector('.vh').textContent === ', selecteren');
    w.eval("gedaanStand.kies.add('item:ki001'); gedaanStand.kies.add('item:ki002'); gedaanKiesWeg()"); await stil(60);
    controle('de prullenbak slaat een gevolgd item over (vangnet); de melding noemt de regel die weg is', !!w.__doen.modelVan(huis).items.get('ki001') && !w.__doen.modelVan(huis).items.get('ki002') && /Twee verwijderd/.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    w.eval("wegMetOngedaan([null, archiefWegStap('kj004')])"); await stil(30);
    controle('bij meer regels waarvan de eerste er niet meer is: de melding noemt de regel die weg is', /Gisteren verwijderd/.test(d.getElementById('meldingen').textContent) && !w.__doen.modelVan(huis).archief.get('kj004'));
    w.eval('gedaanKiesStart()'); await stil(20);
    hs.querySelector('[data-groep="w:2026-11-30"] .kopbalk').click(); await stil(30); // "1 – 6 dec" open, Vorige week dicht
    rij('kj002').click(); await stil(10);
    const r1 = hs.querySelector('.gedaanrij:not([data-volg])');
    r1.dispatchEvent(new w.MouseEvent('click', { bubbles: true, shiftKey: true })); await stil(10);
    controle('Shift+klik over een dichte kop heen: alleen de regels in beeld (de dichte Vorige week niet)', !/kj001/.test(kies()) && /kj002/.test(kies()) && kies().split(',').length === 1 + [...hs.querySelectorAll('.gedaanrij:not([data-volg])')].filter((x) => x.compareDocumentPosition(rij('kj002')) & 4).length, kies());
    w.eval('gedaanKiesStop()'); await stil(10);
    { w.eval('gedaanKiesStart()'); await stil(20); const kk = hs.querySelector('.kopkies:not([hidden])');
      controle('de kophokjes zitten in de volgorde van de pijltjes', w.eval('lijstStops()').includes(kk));
      const r = hs.querySelector('.gedaanrij:not([data-volg])'); r.focus(); const v = r.getAttribute('aria-pressed');
      r.dispatchEvent(new w.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })); await stil(10);
      controle('Spatie op een regel wisselt de keuze, zoals Enter', r.getAttribute('aria-pressed') !== v && v !== null, v + ' > ' + r.getAttribute('aria-pressed'));
      const f0 = filter(), alt = w.eval('filterToets({ schakel: "vlag" })'), veeg = w.eval('gedaanFilterVegen(1)');
      controle('tijdens selecteren: filtertoetsen en vegen veranderen het filter niet', filter() === f0 && alt === true && veeg === false && !!w.eval('gedaanStand.kies'), [f0, filter(), alt, veeg].join());
      w.eval('gedaanKiesStop()'); await stil(10); }
    { w.eval('perKeer = 1; gedaanSluiten(); gedaanOpenen()'); await stil(40);
      hs.querySelector('[data-groep="w:2026-11-30"] .kopbalk').click(); await stil(30);
      const m = hs.querySelector('[data-groep="w:2026-11-30"] .meerb'); m.click(); await stil(30);
      controle('Toon meer: de focus blijft op Toon meer in die kop, ook als een kop erboven er ook een heeft (elke kop een eigen sleutel)', !!hs.querySelector('[data-groep="2026-12-15"] .meerb') && !!d.activeElement && d.activeElement.classList.contains('meerb') && !!d.activeElement.closest('[data-groep="w:2026-11-30"]'), d.activeElement && d.activeElement.outerHTML.slice(0, 80));
      w.eval('perKeer = 50; tekenLog()'); await stil(30); }
    { /* Review punt 5: de aantallen bij vlag en herhaal volgen een wijziging van elders (zonder de knop). */
      const voor = hs.querySelector('.gedaanvolg .n').textContent, vh = hs.querySelector('.gedaanherhaal .n').textContent;
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'ki003', veld: 'volg', oud: '', nieuw: '1' }], huis));
      await stil(60);
      controle('het aantal bij de vlag loopt mee met een wijziging van elders, ook als het totaal gelijk blijft', +hs.querySelector('.gedaanvolg .n').textContent === +voor + 1 && hs.querySelector('.gedaanherhaal .n').textContent === vh, voor + '>' + hs.querySelector('.gedaanvolg .n').textContent); }
    w.close();
  }
  /* 5zFK. Bewaren als tekst (15 dec): een knop in de kop van het leesvenster (actie, notitie, Gedaan); zonder notitie
     uitgeschakeld; het bestand "JJJJMMDD Naam.txt" (de dag van aanmaken) met naam, lege regel en notitie; op een
     aanraakscherm het deelvenster, anders een download. */
  if (deel('5zFK bewaren als tekst vanuit het leesvenster (15 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'kt001', velden: { naam: 'Cloud beleid: RvB / ETZ?', notitie: '- punt een\n[ ] nog doen\n*vet*', op: '2026-11-03T09:00' } },
      { actie: 'nieuw', soort: 'item', id: 'kt002', velden: { naam: 'Zonder notitie', op: '2026-11-04T09:00' } },
      { actie: 'archief', soort: 'archief', id: 'kt003', naam: 'Oud verslag', tijd: '2026-10-01T10:00', notitie: 'Tekst' }], huis)); await stil(60);
    const naam = w.eval("tekstBestandNaam('  Wat nu?  a/b:c  ', '2026-11-03')");
    controle('de bestandsnaam: de dag zonder streepjes, verboden tekens een spatie, één spatie, niets aan het eind', naam === '20261103 Wat nu a b c.txt' && w.eval("tekstBestandNaam('x'.repeat(200), '2026-01-02')").length === 9 + 80 + 4 && w.eval("tekstBestandNaam('...', '2026-01-02')") === '20260102 Notitie.txt', naam);
    let gedeeld = null, gedownload = null;
    w.matchMedia = (q) => ({ matches: /coarse/.test(q) && w.__aanraak === true, addEventListener() {}, removeListener() {}, addListener() {} });
    Object.defineProperty(w.navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(w.navigator, 'share', { configurable: true, value: (o) => { gedeeld = o.files[0]; return Promise.resolve(); } });
    w.URL.createObjectURL = (f) => { gedownload = f; return 'blob:test'; }; w.URL.revokeObjectURL = () => {};
    const leesOpen = async (id) => { w.eval("actieLezen(acties.concat(notities).find((a) => a.id === '" + id + "'))"); await stil(40); return d.querySelector('#keuze .kop .lstekst'); };
    const kn = await leesOpen('kt001');
    controle('het leesvenster van een actie: de knop Bewaren als tekst in de kop, links van het potlood (dan het kruisje), aan', !!kn && !kn.disabled && kn.nextElementSibling === d.querySelector('#keuze .kop .lsbewerk') && d.querySelector('#keuze .kop .lsbewerk').nextElementSibling === d.querySelector('#keuze .kop .kruis') && kn.getAttribute('aria-label') === 'Bewaren als tekst');
    kn.click(); await stil(20);
    const inhoud = gedownload && await gedownload.text();
    controle('op de laptop (geen aanraakscherm): een download met naam, lege regel en de notitie zoals in Doen', !!gedownload && gedownload.name === '20261103 Cloud beleid RvB ETZ.txt' && inhoud === 'Cloud beleid: RvB / ETZ?\n\n- punt een\n[ ] nog doen\n*vet*' && !gedeeld, gedownload && gedownload.name + ' | ' + inhoud);
    w.__aanraak = true; gedownload = null; (await leesOpen('kt001')).click(); await stil(20);
    controle('op een aanraakscherm (Android): het deelvenster met het bestand, geen download', !!gedeeld && gedeeld.name === '20261103 Cloud beleid RvB ETZ.txt' && !gedownload);
    const k2 = await leesOpen('kt002');
    controle('zonder notitie: de knop staat er wel, maar uitgeschakeld', !!k2 && k2.disabled === true);
    w.eval("gedaanLezen('kt003', '')"); await stil(40);
    const k3 = d.querySelector('#keuze .kop .lstekst'); gedeeld = null; k3.click(); await stil(20);
    controle('ook in het leesvenster van Gedaan; een archiefregel zonder aanmaakdag krijgt de dag van afronden', !!gedeeld && gedeeld.name === '20261001 Oud verslag.txt', gedeeld && gedeeld.name);
    w.close();
  }
  /* 5zFL. Verwijderen altijd als laatste in het menu van een regel (15 dec), ook als vegen, vasthouden of dubbelklik
     op Verwijderen staat; bij een open item met een lijn erboven. */
  if (deel('5zFL verwijderen altijd als laatste in het menu (15 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'vl001', velden: { naam: 'Open' } },
      { actie: 'nieuw', soort: 'item', id: 'vl002', velden: { naam: 'Klaar', klaar: w.datumTekst(new Date()) + 'T09:00' } }], huis)); await stil(60); // vandaag: de dag staat open in Gedaan (een vaste datum raakte na een paar dagen dichtgeklapt)
    const ks = (rij) => w.eval('rijMenuKeuzes')(w.eval('veegActies')(rij)).map((k) => (k === '-' ? '-' : k[0] === 'iconen' ? 'iconen' : k[3]));
    const open = () => d.querySelector('.actierij[data-id="vl001"]');
    for (const [g, k] of [['r', 'weg'], ['l', 'weg'], ['h', 'weg'], ['d', 'weg']]) {
      w.eval("vegen.open." + g + " = '" + k + "'"); const a = ks(open()); w.eval('vegen = vegenLezen(null)');
      controle('open item, ' + g + ' op Verwijderen: Verwijderen één keer, als laatste, met een lijn erboven', a[a.length - 1] === 'weg' && a[a.length - 2] === '-' && a.filter((x) => x === 'weg').length === 1, a.join());
    }
    d.getElementById('tab-gedaan').click(); await stil(80);
    const gr = () => d.querySelector('#gedaanScherm .gedaanrij[data-id="vl002"]');
    for (const g of ['r', 'l', 'h', 'd']) {
      w.eval("vegen.gedaan." + g + " = 'weg'"); const a = ks(gr()); w.eval('vegen = vegenLezen(null)');
      controle('Gedaan, ' + g + ' op Verwijderen: Verwijderen één keer, als laatste', a[a.length - 1] === 'weg' && a.filter((x) => x === 'weg').length === 1, a.join());
    }
    { const g = w.eval('gedaanRegels()').find((x) => x.id === 'vl002'); w.eval('gedaanBewerken')(g.id, g.bron); await stil(40);
      const k = d.getElementById('keuze');
      controle('bewerkvenster in Gedaan zonder datum, herhaling of link: geen regel "geen datum" tussen notitie en datum (16 dec)', !!k && !!k.querySelector('#lzNaam') && !k.querySelector('.archiefinfo'), k && [...k.querySelectorAll('.archiefinfo')].map((e) => JSON.stringify(e.textContent) + e.innerHTML.slice(0, 200)).join());
      w.eval('sluitKeuze()'); await stil(20); }
    { const ic = w.eval('MENU_IC.link()'), acc = w.eval('ACCENT');
      controle('Volg link in het menu en bij de muis: het icoon in de accentkleur, zoals de andere (15 dec)', ic.includes('stroke="' + acc + '"') && !ic.includes('currentColor'), ic.slice(0, 160)); }
    w.close();
  }
  /* 5zFM. Meer tegelijk bewaren als tekst (15 dec): in Lijsten via Selecteren… in het menu van de titelbalk (hokjes
     in elke regel, de balk met kruisje, aantal en tekstbestand, geen prullenbak); in Gedaan het tekstbestand tussen
     Ouder dan en de prullenbak. Alleen wat een notitie heeft; op een aanraakscherm het deelvenster, anders één zip.
     En: in het menu van een regel Volg link boven Uitstellen. */
  /* 5zGD. Selecteren in Gedaan: alles onder Meer. Terugzetten (gedaan item weer open, archiefregel opnieuw in Nieuw)
     in één keer met één Ongedaan maken; Volgen en Niet meer volgen; Meer uit als er niets te doen is. */
  if (deel('5zGD selecteren in Gedaan: Terugzetten, Volgen, Meer uit')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    const v = w.eval('datumTekst(new Date())');
    w.__doen.handelen(w.__doen.metDoel([
      { actie: 'nieuw', soort: 'item', id: 'tz001', velden: { naam: 'Gedaan een', klaar: v + 'T09:00' } },
      { actie: 'nieuw', soort: 'item', id: 'tz002', velden: { naam: 'Gedaan twee', klaar: v + 'T08:00' } },
      { actie: 'archief', soort: 'archief', id: 'tr001', naam: 'Uit het archief', tijd: v + 'T07:00' }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(60);
    const sb = () => d.querySelector('#gedaanScherm .selbalk'), rij = (id) => d.querySelector('#gedaanScherm .gedaanrij[data-id="' + id + '"]');
    const it = (id) => w.__doen.modelVan(huis).items.get(id), m = () => w.__doen.modelVan(huis);
    const meerKies = async (naam) => { sb().querySelector('.selmeer').click(); await stil(20); const k = [...d.querySelectorAll('.rijmenu [role="menuitem"]')].find((b) => b.textContent.trim() === naam); if (k) k.click(); else w.eval('rijMenuDicht()'); await stil(60); return !!k; };
    const ongedaan = async () => { const b = [...d.querySelectorAll('.melding button')].filter((x) => x.textContent.includes('Ongedaan')).pop(); if (b) b.click(); await stil(60); return !!b; };
    w.eval('gedaanKiesStart()'); await stil(20);
    controle('niets gekozen en niets ouder: Meer uit', !!sb().querySelector('.selmeer') && sb().querySelector('.selmeer').disabled);
    rij('tz001').click(); rij('tz002').click(); await stil(10);
    const vg = await meerKies('Volgen');
    controle('Volgen: beide gevolgd, de selectie stopt', vg && it('tz001').volg === '1' && it('tz002').volg === '1' && !w.eval('gedaanStand.kies'), it('tz001').volg + it('tz002').volg);
    w.eval('gedaanStand.kies = null'); d.querySelector('#scherm-gedaan .gedaanvolg').click(); await stil(80);
    w.eval('gedaanKiesStart()'); await stil(20); rij('tz001').click(); rij('tz002').click(); await stil(10);
    const nv = await meerKies('Niet meer volgen');
    controle('alles gevolgd: Niet meer volgen; beide niet meer gevolgd, met Ongedaan maken', nv && !it('tz001').volg && !it('tz002').volg, nv + ' ' + it('tz001').volg);
    await ongedaan();
    controle('… Ongedaan maken: weer gevolgd', it('tz001').volg === '1' && it('tz002').volg === '1');
    await ongedaan(); d.querySelector('#scherm-gedaan .gedaanalles').click(); await stil(80);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'tz001', veld: 'volg', oud: '1', nieuw: '' }, { actie: 'zet', soort: 'item', id: 'tz002', veld: 'volg', oud: '1', nieuw: '' }], huis)); await stil(60);
    w.eval('gedaanKiesStart()'); await stil(20); rij('tz001').click(); rij('tr001').click(); await stil(10);
    const tz = await meerKies('Terugzetten');
    const nieuw = [...m().items.values()].filter((x) => x.naam === 'Uit het archief' && !x.klaar);
    controle('Terugzetten: het gedane item weer open, de archiefregel opnieuw in Nieuw (de regel in het archief blijft); de selectie stopt; "2 items teruggezet."',
      tz && !it('tz001').klaar && !!it('tz002').klaar && nieuw.length === 1 && nieuw[0].inbox === '1' && !!m().archief.get('tr001') && !w.eval('gedaanStand.kies') && /2 items teruggezet\./.test(d.querySelector('.melding') ? d.querySelector('.melding').textContent : ''), [tz, it('tz001').klaar, nieuw.length].join());
    await ongedaan();
    controle('… Ongedaan maken: alles in één keer terug', !!it('tz001').klaar && ![...m().items.values()].some((x) => x.naam === 'Uit het archief'));
    w.eval("gedaanLezen('tr001', 'archief', " + JSON.stringify(huis) + ")"); await stil(40);
    { const kop = [...d.querySelectorAll('#keuze .kop > button')].map((b) => b.classList.contains('lstekst') ? 'tekst' : b.classList.contains('lsbewerk') ? 'potlood' : b.classList.contains('kruis') ? 'x' : '?').join();
      controle('het leesvenster in Gedaan: rechts Bewaren als tekst, het potlood en het kruisje (zoals elk leesvenster)', /tekst,potlood,x$/.test(kop), kop); }
    w.eval('sluitKeuze()');
    w.close();
  }
  /* 5zGE. Zoeken op Lijsten: in het blok Gedaan / Archief eerst wat je volgt, dan de rest (in de volgorde van Gedaan). */
  if (deel('5zGE zoekblok: gevolgde eerst')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    const v = w.eval('datumTekst(new Date())');
    w.__doen.handelen(w.__doen.metDoel([
      { actie: 'nieuw', soort: 'item', id: 'gv001', velden: { naam: 'Zoek nieuw', klaar: v + 'T09:00' } },
      { actie: 'nieuw', soort: 'item', id: 'gv002', velden: { naam: 'Zoek gevolgd', klaar: v + 'T08:00', volg: '1' } },
      { actie: 'archief', soort: 'archief', id: 'gr001', naam: 'Zoek archief', tijd: v + 'T10:00' }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const vak = d.getElementById('doenTekst'); vak.value = 'zoek'; vak.dispatchEvent(new w.Event('input')); await stil(80);
    const ids = [...d.querySelectorAll('#doenLijst [data-blok^="zoekgedaan"] .gedaanrij')].map((r) => r.dataset.id).join();
    controle('het blok Gedaan / Archief: eerst het gevolgde item, dan de rest zoals in Gedaan', ids === 'gv002,gr001,gv001', ids);
    d.querySelector('#doenLijst [data-blok^="zoekgedaan"] .gedaanrij[data-id="gr001"]').click(); await stil(60);
    { const k = d.getElementById('keuze'), mk = k ? [...k.querySelectorAll('.leesnaam mark')].map((m) => m.textContent).join() : '';
      controle('een archiefregel uit het zoekblok: in het leesvenster het gevonden stuk geel in de naam', mk === 'Zoek', mk); }
    w.eval('sluitKeuze()'); await stil(20);
    w.close();
  }
  /* 5zGG. Het Gedaan-venster: de link te bewerken, bij een gedaan item en een archiefregel (ook toevoegen of weghalen);
     zoals in het bewerkscherm (zoekwoorden worden een zoeklink, een onveilige link niet). */
  if (deel('5zGG Gedaan-venster: link bewerken')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    const v = w.eval('datumTekst(new Date())');
    w.__doen.handelen(w.__doen.metDoel([
      { actie: 'nieuw', soort: 'item', id: 'gl001', velden: { naam: 'Gedaan zonder link', klaar: v + 'T09:00' } },
      { actie: 'archief', soort: 'archief', id: 'gk001', naam: 'Archief met link', tijd: v + 'T08:00', link: 'https://voorbeeld.nl/oud' }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(60);
    const m = () => w.__doen.modelVan(huis), veld = () => d.querySelector('#keuze #lzLink'), opslaan = async () => { d.querySelector('#keuze #lzOpslaan').click(); await stil(60); };
    const zet = (t) => { veld().value = t; veld().dispatchEvent(new w.Event('input')); };
    w.eval("gedaanBewerken('gl001', 'item', null, " + JSON.stringify(huis) + ")"); await stil(40);
    controle('gedaan item zonder link: een leeg linkveld', !!veld() && veld().value === '' && veld().placeholder === 'Link of zoekwoorden');
    zet('https://voorbeeld.nl/nieuw'); await opslaan();
    controle('… een link toevoegen en opslaan: bewaard bij het item', m().items.get('gl001').link === 'https://voorbeeld.nl/nieuw' && !d.getElementById('keuze'), m().items.get('gl001').link);
    w.eval("gedaanBewerken('gk001', '', null, " + JSON.stringify(huis) + ")"); await stil(40);
    controle('archiefregel: de link staat in het veld', !!veld() && veld().value === 'https://voorbeeld.nl/oud', veld() && veld().value);
    zet('ftp://voorbeeld.nl/bestand'); await opslaan();
    controle('… een onveilige link: niet opgeslagen, het venster blijft open', !!d.getElementById('keuze') && m().archief.get('gk001').link === 'https://voorbeeld.nl/oud');
    zet('https://voorbeeld.nl/beter'); await opslaan();
    controle('… een andere link: bewaard in het archief', m().archief.get('gk001').link === 'https://voorbeeld.nl/beter' && !d.getElementById('keuze'), String(m().archief.get('gk001').link));
    w.eval("gedaanBewerken('gk001', '', null, " + JSON.stringify(huis) + ")"); await stil(40);
    zet(''); await opslaan();
    controle('… leeg: de link is weg', !m().archief.get('gk001').link, String(m().archief.get('gk001').link));
    w.eval("gedaanBewerken('gk001', '', null, " + JSON.stringify(huis) + ")"); await stil(40);
    zet('https://voorbeeld.nl/later'); d.querySelector('#keuze .kruis').click(); await stil(40);
    controle('alleen de link veranderd en dan sluiten: eerst de vraag Wijzigingen opslaan?', /Wijzigingen opslaan\?/.test((d.getElementById('keuze') || {}).textContent || ''));
    w.close();
  }
  /* 5zGH. Gedaan: per periode of per lijst met de wisselknop links van het hokje (onthouden); per periode boven de dagen van
     deze week het totaal. */
  if (deel('5zGH Gedaan per lijst via de tweede tik, zonder weektotaal')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    const v = w.eval('datumTekst(new Date())'), gist = w.eval('verschuif(' + JSON.stringify(v) + ', -1, "dag")'), wb = w.eval('periodeGrenzen(weekVan(' + JSON.stringify(v) + ')).begin');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'pl001', velden: { naam: 'Klussen' } }, { actie: 'nieuw', soort: 'lijst', id: 'pl002', velden: { naam: 'Boodschappen' } },
      { actie: 'nieuw', soort: 'item', id: 'pg001', velden: { naam: 'Melk', lijst: 'pl002', klaar: v + 'T09:00' } },
      { actie: 'nieuw', soort: 'item', id: 'pg002', velden: { naam: 'Garage', lijst: 'pl001', klaar: v + 'T08:00' } },
      { actie: 'nieuw', soort: 'item', id: 'pg003', velden: { naam: 'Los', klaar: gist + 'T08:00' } },
      { actie: 'archief', soort: 'archief', id: 'pr001', naam: 'Kaas', tijd: '2026-10-03T08:00', lijst: 'pl002' }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(60);
    const alles = () => d.querySelector('#gedaanScherm .gedaanalles'), kies = d.querySelector('#gedaanScherm .gedaankiesknop');
    controle('per periode: geen aparte wisselknop meer (19 dec); het doosje toont de kalender en zegt per periode; geen regel met het weektotaal', !d.querySelector('#gedaanScherm .gedaanindeling') && kies.previousElementSibling.classList.contains('gedaanruimte')
      && alles().dataset.indeling === 'periode' && /per periode$/.test(alles().getAttribute('aria-label')) && !!alles().querySelector('svg rect')
      && !d.querySelector('#gedaanScherm .weektotaal') && !/Deze week/.test(d.querySelector('#gedaanScherm .gedaanlijst').textContent) && d.querySelector('#gedaanScherm .gedaanlijst').firstElementChild.classList.contains('gedaangroep'), alles().getAttribute('aria-label'));
    alles().click(); await stil(60);
    const koppen = [...d.querySelectorAll('#gedaanScherm .gedaanlijstkop')].map((g) => g.querySelector('.kopnaam').textContent + ':' + [...g.querySelectorAll('.gedaanrij')].map((r) => r.dataset.id).join('+'));
    controle('Per lijst: 12 px tussen de kaarten, zoals per periode (18 dec: miste)', [...d.querySelectorAll('#gedaanScherm .gedaanlijstkop')].every((g) => w.getComputedStyle(g).marginBottom === '12px'));
    controle('de tweede tik op het gekozen doosje: per lijst, een kop per lijst op naam, Zonder lijst onderaan; de archiefregel onder zijn lijst; het doosje toont de lijst en zegt per lijst; het blijft gekozen met de focus', koppen.join('|') === 'Boodschappen:pg001+pr001|Klussen:pg002|Zonder lijst:pg003'
      && alles().dataset.indeling === 'lijst' && /per lijst$/.test(alles().getAttribute('aria-label')) && !alles().querySelector('svg rect') && alles().classList.contains('aan') && d.activeElement === alles(), koppen.join('|'));
    controle('… onthouden op dit apparaat', (await w.__doen.kvGet('gedaanLijst')) === '1');
    d.querySelector('#gedaanScherm .gedaanvolg').click(); await stil(60);
    controle('een ander filter kiezen wisselt de indeling niet; het doosje toont hem nog', !!d.querySelector('#gedaanScherm .gedaanvolg.aan') && alles().dataset.indeling === 'lijst');
    alles().click(); await stil(60); alles().click(); await stil(60);
    controle('terug op Alles en nog een tik: weer per periode', !d.querySelector('#gedaanScherm .gedaanlijstkop') && !!d.querySelector('#gedaanScherm .gedaangroep') && alles().dataset.indeling === 'periode');
    w.close();
  }
  /* 5zG5. Eén zoekfunctie (17 dec, keuze A): op Lijsten onderaan het blok Gedaan / Archief (geen sprong); > alleen wat je
     volgt (ook zonder tekst); ! ^ - laten daar niets over; inklapbaar. In Gedaan dezelfde zoekfunctie: # op tags, tekens
     die er niets betekenen tellen niet, / zoekt in Gedaan van alle mappen. */
  if (deel('5zG5 een zoekfunctie: blok Gedaan op Lijsten, > en / in Gedaan (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Werk'); const werk = w.__doen.gekozen;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    const t = w.datumTekst(new Date()) + 'T09:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'zf001', velden: { naam: 'Offerte open' } },
      { actie: 'nieuw', soort: 'item', id: 'zf002', velden: { naam: 'Offerte schilder', klaar: t, volg: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'zf003', velden: { naam: 'Offerte dak', klaar: t, notitie: 'zie #dak' } }], huis));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'zf101', velden: { naam: 'Offerte werk', klaar: t } }], werk)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40); w.eval("lijstenStand.filter = 'alles'"); w.__doen.tekenLijsten(); await stil(30);
    const vak = d.getElementById('doenTekst'), typ = async (x) => { vak.value = x; vak.dispatchEvent(new w.Event('input')); await stil(60); };
    const blok = () => d.querySelector('#doenLijst [data-blok="zoekgedaan"]'), gnamen = () => (blok() ? [...blok().querySelectorAll('.gedaanrij .nmt, .gedaanrij .nm')].map((x) => x.textContent).filter((x, i, a) => a.indexOf(x) === i).sort().join() : '-');
    await typ('offerte');
    controle('Lijsten "offerte": de open regel boven, onderaan het blok Gedaan / Archief met de twee gedane', !!d.querySelector('#doenLijst .actierij[data-id="zf001"]') && !!blok() && blok().querySelectorAll('.gedaanrij').length === 2, gnamen());
    await typ('>');
    controle('Lijsten ">" zonder tekst: alleen het blok met wat je volgt; geen open regels', blok() && blok().querySelectorAll('.gedaanrij').length === 1 && blok().querySelector('.gedaanrij').dataset.id === 'zf002' && !d.querySelector('#doenLijst .actierij'), gnamen());
    await typ('! offerte');
    controle('Lijsten "! offerte": geen gedane regels (prioriteit betekent bij gedaan niets)', !blok());
    await typ('offerte'); blok().querySelector('.kopbalk').click(); await stil(40);
    controle('het blok is inklapbaar (dicht: geen regels, wel het aantal)', !!blok() && !blok().querySelector('.gedaanrij') && blok().querySelector('.tal').textContent === '2');
    blok().querySelector('.kopbalk').click(); await stil(40);
    await typ('');
    d.getElementById('tab-gedaan').click(); await stil(80);
    const gz = d.getElementById('gedaanZoek'), gtyp = async (x) => { gz.value = x; gz.dispatchEvent(new w.Event('input')); w.eval('tekenLog()'); await stil(60); };
    const grijen = () => [...d.querySelectorAll('#gedaanScherm .gedaanrij')].map((r) => r.dataset.id).sort().join();
    await gtyp('#dak');
    controle('Gedaan "#dak": op de tag, zoals op Lijsten', grijen() === 'zf003', grijen());
    await gtyp('. offerte');
    controle('Gedaan ". offerte": de punt telt hier niet, beide gedane regels', grijen() === 'zf002,zf003', grijen());
    await gtyp('/offerte'); await rust(400);
    const secs = [...d.querySelectorAll('#gedaanScherm .blok')].map((x) => x.dataset.blok);
    controle('Gedaan "/offerte": per map een kop, ook de regel uit Werk', grijen() === 'zf002,zf003,zf101' && secs.indexOf('gzoek:' + werk) !== -1 && secs.indexOf('gzoek:' + huis) !== -1, grijen() + ' ' + secs.join());
    controle('Gedaan "/offerte": de aantallen op de filterknoppen tellen alle mappen (3, waarvan 1 gevolgd; review punt 6)', d.querySelector('#gedaanScherm .filter[data-filter="alles"] .tal, #gedaanScherm [data-filter="alles"] .tal') ? /3/.test(d.querySelector('#gedaanScherm [data-filter="alles"] .tal').textContent) : w.eval('gedaanStand.tal.alles') === 3, JSON.stringify(w.eval('gedaanStand.tal')));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'zf101', veld: 'naam', oud: 'Offerte werk', nieuw: 'Offerte werk twee' }], werk)); await stil(80);
    controle('een wijziging in Werk (zoals na een sync): Gedaan van alle mappen tekent meteen opnieuw (review punt 6)', /Offerte werk twee/.test(d.querySelector('#gedaanScherm .gedaanrij[data-id="zf101"]').textContent));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'zf101', veld: 'naam', oud: 'Offerte werk twee', nieuw: 'Offerte werk' }], werk)); await stil(80);
    d.querySelector('#gedaanScherm .gedaanrij[data-id="zf101"]').click(); await stil(80);
    controle('een tik op de regel uit Werk: het venster van die regel, Huis blijft gekozen, je blijft in Gedaan met je zoekopdracht (review punt 4)', w.__doen.gekozen === huis && !!d.getElementById('keuze') && /Offerte werk/.test(d.getElementById('lzNaam') ? d.getElementById('lzNaam').value : d.getElementById('keuze').textContent) && !d.getElementById('scherm-gedaan').hidden && gz.value === '/offerte', [w.__doen.gekozen === huis, !!d.getElementById('keuze'), d.getElementById('scherm-gedaan').hidden, gz.value].join());
    w.__doen.sluitKeuze(); await stil(40);
    /* Punt 3: het menu op de regel uit Werk: Verwijderen werkt (in Werk), met Ongedaan maken. */
    const rec = (id, b) => w.eval('modelVan(' + JSON.stringify(b) + ')').items.get(id);
    const rij101 = () => d.querySelector('#gedaanScherm .gedaanrij[data-id="zf101"]');
    rij101().dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 200 })); await stil(40);
    const weg = [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent === 'Verwijderen');
    if (weg) weg.click(); await stil(80);
    controle('menu op de regel uit Werk: Verwijderen haalt hem weg uit Werk (review punt 3)', !!weg && !rec('zf101', werk) && !rij101(), [!!weg, !!rec('zf101', werk)].join());
    { const b = [...d.querySelectorAll('.melding button')].find((x) => x.textContent.includes('Ongedaan')); if (b) b.click(); await stil(80); }
    w.eval('tekenLog()'); await stil(40);
    controle('… en Ongedaan maken: weer terug in Werk', !!rec('zf101', werk) && !!rij101());
    /* Punt 3 en 22: selecteren over mappen heen, Verwijderen en Ongedaan maken. */
    w.eval('gedaanKiesStart()'); await stil(30);
    for (const id of ['zf003', 'zf101']) { const x = d.querySelector('#gedaanScherm .gedaanrij[data-id="' + id + '"]'); x.click(); await stil(10); }
    const n = w.eval('gedaanStand.kies.size');
    w.eval('gedaanKiesWeg()'); await stil(80);
    controle('selecteren in Gedaan van alle mappen: een regel uit Huis en een uit Werk, Verwijderen haalt beide weg (review punt 3 en 22)', n === 2 && !rec('zf003', huis) && !rec('zf101', werk), [n, !!rec('zf003', huis), !!rec('zf101', werk)].join());
    { const b = [...d.querySelectorAll('.melding button')].find((x) => x.textContent.includes('Ongedaan')); if (b) b.click(); await stil(80); }
    controle('… en Ongedaan maken zet beide terug, elk in zijn eigen map', !!rec('zf003', huis) && !!rec('zf101', werk));
    w.close();
  }
  if (deel('5zFM meer tegelijk bewaren als tekst (15 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([
      { actie: 'nieuw', soort: 'item', id: 'mt001', velden: { naam: 'Verslag', notitie: 'eerste', op: '2026-11-03T09:00' } },
      { actie: 'nieuw', soort: 'item', id: 'mt002', velden: { naam: 'Verslag?', soort: 'notitie', notitie: 'tweede', op: '2026-11-03T10:00' } },
      { actie: 'nieuw', soort: 'item', id: 'mt003', velden: { naam: 'Melk', op: '2026-11-04T09:00' } },
      { actie: 'nieuw', soort: 'item', id: 'mt004', velden: { naam: 'Link', link: 'https://example.org', op: '2026-11-04T09:00' } },
      { actie: 'nieuw', soort: 'item', id: 'mt005', velden: { naam: 'Klaar', notitie: 'af', klaar: w.datumTekst(new Date()) + 'T09:00', op: '2026-12-01T09:00' } },
      { actie: 'nieuw', soort: 'item', id: 'mt006', velden: { naam: 'Ook klaar', klaar: w.datumTekst(new Date()) + 'T09:10', op: '2026-12-01T09:00' } }], huis)); await stil(60);
    let gedeeld = null, gedownload = null;
    w.matchMedia = (q) => ({ matches: /coarse/.test(q) && w.__aanraak === true, addEventListener() {}, removeListener() {}, addListener() {} });
    Object.defineProperty(w.navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(w.navigator, 'share', { configurable: true, value: (o) => { gedeeld = o.files; return Promise.resolve(); } });
    w.URL.createObjectURL = (f) => { gedownload = f; return 'blob:test'; }; w.URL.revokeObjectURL = () => {};
    w.__doen.toonScherm('doen'); w.eval("lijstenStand.filter = 'alles'; lijstenStand.dicht.clear(); tekenLijsten()");
    const rij = (id) => d.querySelector('#doenLijst .actierij[data-id="' + id + '"]'), sb = () => d.getElementById('lijstSelBalk');
    const mk = (r) => [...w.eval('rijMenuKeuzes')(w.eval('veegActies')(r))].filter((k) => k !== '-' && k[0] !== 'iconen').map((k) => k[3]);
    { const m = mk(rij('mt004')); controle('menu van een regel: Volg link boven Uitstellen (15 dec)', m.indexOf('link') !== -1 && m.indexOf('link') < m.indexOf('uitgesteld'), m.join()); }
    w.eval('titelMenu(false)'); await stil(10);
    const kiesKnop = d.querySelector('#sorteerMenu button[data-wat="kies"]');
    controle('Lijsten: Selecteren… in het menu van de titelbalk; geen hokje in de filterbalk', !!kiesKnop && kiesKnop.textContent.includes('Selecteren…') && !d.querySelector('#doenFilters .gedaankiesknop'));
    kiesKnop.click(); await stil(30);
    controle('selecteren: de balk in plaats van de filters (kruisje, aantal, Meer; geen prullenbak), Meer pas bij een keuze; een hokje in elke regel, ook zonder notitie; geen rondje',
      !!w.eval('lijstenStand.kies') && !sb().hidden && w.getComputedStyle(d.getElementById('doenFilters')).display === 'none' && [...sb().querySelector('.selrij').children].map((x) => x.classList[0]).join() === 'selstop,seltal,selmeer'
      && sb().querySelector('.selmeer').classList.contains('verstopt') && !!rij('mt003').querySelector('.selhok svg') && !!rij('mt002').querySelector('.selhok svg') && w.getComputedStyle(rij('mt001').querySelector('.rondje')).display === 'none' && sb().querySelector('.seltal').firstChild.textContent === '0' && d.activeElement === sb().querySelector('.selstop'));
    controle('selecteren: geen vegen of menu', Object.keys(w.eval('veegActies')(rij('mt001'))).length === 0);
    w.eval("titelMenu(false)"); await stil(10);
    controle('tijdens selecteren geen Selecteren… in het menu', !d.querySelector('#sorteerMenu button[data-wat="kies"]')); w.eval('titelMenuDicht()');
    rij('mt001').querySelector('.tekst').click(); rij('mt002').click(); rij('mt003').click(); rij('mt004').click(); rij('mt004').click(); await stil(20);
    controle('een tik vinkt aan of uit (geen bewerkscherm); het getal 3; Meer te zien', sb().querySelector('.seltal').firstChild.textContent === '3' && rij('mt001').getAttribute('aria-pressed') === 'true' && rij('mt004').getAttribute('aria-pressed') === 'false' && !sb().querySelector('.selmeer').classList.contains('verstopt') && w.eval('!bewerkStand.id'));
    const meerKies = async (balk, naam) => { balk.querySelector('.selmeer').click(); await stil(20); const k = [...d.querySelectorAll('.rijmenu [role="menuitem"]')].find((b) => b.textContent.trim() === naam); if (k) k.click(); else w.eval('rijMenuDicht()'); await stil(40); return !!k; };
    await meerKies(sb(), 'Bewaren als tekst'); await stil(20);
    const mld = () => (d.getElementById('m-tekst') || {}).textContent || '';
    let zipNamen = [], zipGoed = false;
    if (gedownload) { const b = Buffer.from(await gedownload.arrayBuffer()), zlib = require('zlib'); const eind = b.length - 22, n = b.readUInt16LE(eind + 10), cd = b.readUInt32LE(eind + 16); let p = cd; zipGoed = b.readUInt32LE(eind) === 0x06054b50 && n === 2;
      for (let i = 0; i < n; i++) { const ln = b.readUInt16LE(p + 28), off = b.readUInt32LE(p + 42), crc = b.readUInt32LE(p + 16), sz = b.readUInt32LE(p + 20), naam = b.slice(p + 46, p + 46 + ln).toString('utf8'); zipNamen.push(naam);
        const dl = b.readUInt16LE(off + 26), inh = b.slice(off + 30 + dl, off + 30 + dl + sz); zipGoed = zipGoed && b.readUInt32LE(off) === 0x04034b50 && zlib.crc32(inh) === crc && b.readUInt32LE(off + 14) === crc && (b.readUInt16LE(p + 8) & 0x0800) !== 0; if (i === 0) zipGoed = zipGoed && inh.toString('utf8') === 'Verslag\n\neerste'; p += 46 + ln; } }
    controle('op de laptop: één zip met een .txt per notitie (namen die gelijk uitkomen krijgen (2)), geldig (crc, UTF-8-namen); zonder notitie overgeslagen, met melding; selecteren stopt', zipGoed && zipNamen.join('|') === '20261103 Verslag.txt|20261103 Verslag (2).txt' && /2 bestanden; 1 zonder notitie overgeslagen\./.test(mld()) && !w.eval('lijstenStand.kies') && sb().hidden, zipNamen.join('|') + ' ' + zipGoed + ' ' + mld());
    w.__aanraak = true; gedownload = null;
    w.eval('lijstenKiesStart()'); await stil(20); rij('mt001').click(); rij('mt002').click(); await stil(10); await meerKies(sb(), 'Bewaren als tekst');
    controle('op een aanraakscherm: het deelvenster met alle bestanden, geen zip', !!gedeeld && gedeeld.length === 2 && !gedownload);
    w.eval('lijstenKiesStart()'); await stil(20); rij('mt003').click(); await stil(10); gedeeld = null; await meerKies(sb(), 'Bewaren als tekst');
    controle('alleen regels zonder notitie: niets bewaard, wel een melding', !gedeeld && /Geen notitie om te bewaren\./.test(mld()), mld());
    w.eval('lijstenKiesStart()'); await stil(20); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    const naEsc = !w.eval('lijstenStand.kies'); w.eval('lijstenKiesStart()'); await stil(20); w.__doen.toonScherm('gedaan'); await stil(40);
    w.__doen.toonScherm('doen'); await stil(40); w.eval('lijstenKiesStart()'); await stil(20); rij('mt001').click(); await stil(10); sb().querySelector('.selstop').click(); await stil(30);
    controle('na stoppen: geen hokje meer in een regel, niets meer gekozen of gekleurd (16 dec: de hokjes bleven staan)', !d.querySelector('#doenLijst .selhok') && !d.querySelector('#doenLijst .actierij[aria-pressed]') && !d.querySelector('#doenLijst .actierij.gekozen'), d.querySelectorAll('#doenLijst .selhok').length);
    w.eval('lijstenKiesStart()'); await stil(20); w.__doen.toonScherm('gedaan'); await stil(40);
    controle('Escape stopt; een ander tabblad stopt', naEsc && !w.eval('lijstenStand.kies'));
    const gsb = () => d.querySelector('#gedaanScherm .selbalk'), grij = (id) => d.querySelector('#gedaanScherm .gedaanrij[data-id="' + id + '"]');
    d.querySelector('#gedaanScherm .gedaankiesknop').click(); await stil(30);
    controle('Gedaan: de balk kruisje, aantal, Meer', [...gsb().querySelector('.selrij').children].map((x) => x.classList[0]).join() === 'selstop,seltal,selmeer');
    grij('mt005').click(); grij('mt006').click(); await stil(10); gedeeld = null; await meerKies(gsb(), 'Bewaren als tekst');
    controle('Gedaan: alleen wat een notitie heeft; één bestand gaat zoals vanuit het leesvenster; selecteren stopt', !!gedeeld && gedeeld.length === 1 && gedeeld[0].name === '20261201 Klaar.txt' && /1 bestand; 1 zonder notitie overgeslagen\./.test(mld()) && !w.eval('gedaanStand.kies'), mld());
    w.close();
  }
  /* 5zFN. Instelbare menu's (16 dec): Instellingen › Menu's met Menu in Lijsten (iconen en regels apart) en Menu in
     Gedaan; aan/uit en verslepen; per apparaat bewaard; vegen bepaalt het menu niet meer; de sneltoetsen en de knoppen
     bij de muis werken ook voor wat uit het menu is gehaald. */
  if (deel("5zFN instelbare menu's (16 dec)")) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'mn001', velden: { naam: 'Met link', link: 'https://example.org' } },
      { actie: 'nieuw', soort: 'item', id: 'mn002', velden: { naam: 'Klaar ding', klaar: w.datumTekst(new Date()) + 'T09:00' } }], huis)); await stil(60);
    d.getElementById('tab-instellingen').click(); await stil(100);
    const blok = d.querySelector('#scherm-instellingen .blok[data-klap="menus"]');
    const vorm = (id) => [...d.getElementById(id).querySelectorAll('.sleeprij')].map((r) => r.dataset.id + (r.querySelector('.schakel').getAttribute('aria-checked') === 'true' ? '+' : '-')).join();
    controle("Instellingen: een eigen groep Menu's met de iconen, de regels van Lijsten en het menu van Gedaan; de knoppen bij de muis staan er ook", !!blok && /Menu's/.test(blok.querySelector('h2').textContent)
      && vorm('menuIconenLijst') === 'vandaag+,morgen+,vast1+,priohoog+,priolaag+' && vorm('menuLijstenLijst') === 'vink+,vinkvolg+,lezen+,lijst+,inbox+,link+,uitgesteld+,weg+' && vorm('menuGedaanLijst') === 'terug+,lezen+,volg+,weg+'
      && !!blok.querySelector('#muisbalkLijst') && !!blok.querySelector('#muisknoppenVeld'), vorm('menuLijstenLijst'));
    const sw = (lijst, c) => d.querySelector('#' + lijst + ' .sleeprij[data-id="' + c + '"] .schakel');
    sw('menuLijstenLijst', 'link').click(); await stil(30); sw('menuIconenLijst', 'vandaag').click(); await stil(30); sw('menuGedaanLijst', 'volg').click(); await stil(30);
    { const g = d.querySelectorAll('#menuLijstenLijst .sleeprij')[7].querySelector('.greep'); g.dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientY: 500 })); w.dispatchEvent(new w.MouseEvent('pointermove', { bubbles: true, cancelable: true, clientY: 500 - 7 * 56 })); w.dispatchEvent(new w.MouseEvent('pointerup', { bubbles: true, cancelable: true, clientY: 500 - 7 * 56 })); await stil(60); }
    controle('aan/uit en verslepen (Verwijderen bovenaan gezet): bewaard per apparaat', /^weg\+,vink\+/.test(vorm('menuLijstenLijst')) && /link-/.test(vorm('menuLijstenLijst'))
      && /priolaag\+,weg\+,vink\+.*link-/.test((await w.__doen.kvGet('menuLijsten')) || '') && /vandaag-/.test((await w.__doen.kvGet('menuLijsten')) || '') && /volg-/.test((await w.__doen.kvGet('menuGedaan')) || ''), vorm('menuLijstenLijst') + ' | ' + await w.__doen.kvGet('menuLijsten'));
    w.eval("vegen.open.r = 'weg'; vegen.open.l = 'lijst'");
    d.getElementById('tab-doen').click(); await stil(60); w.eval("lijstenStand.filter = 'alles'; tekenLijsten()"); await stil(40);
    const rij = (id) => d.querySelector('.actierij[data-id="' + id + '"]');
    const mk = (r) => w.eval('rijMenuKeuzes')(w.eval('veegActies')(r)).map((k) => (k === '-' ? '-' : k[0] === 'iconen' ? 'iconen:' + k[1].map((x) => x[3]).join('/') : k[3]));
    const m1 = mk(rij('mn001'));
    controle('het menu volgt de instelling, niet het vegen: Verwijderen eerst, geen Volg link, geen Vandaag in de iconen', m1.join() === 'iconen:morgen/vast1/priohoog/priolaag,-,weg,vink,vinkvolg,lezen,lijst,inbox,uitgesteld', m1.join());
    controle('de knoppen bij de muis kennen ook wat uit het menu is (Volg link)', !!w.eval('BALK_KNOP').link.maak(rij('mn001'), w.eval('veegActies')(rij('mn001'))));
    w.eval('vegen = vegenLezen(null)');
    d.getElementById('tab-gedaan').click(); await stil(80);
    const g2 = d.querySelector('#gedaanScherm .gedaanrij[data-id="mn002"]'), m2 = g2 ? mk(g2) : [];
    controle('Gedaan: het eigen menu, zonder Volgen (uitgezet)', m2.join() === 'terug,lezen,weg', m2.join());
    w.close();
  }
  /* 5zFO. Selecteren met het vlagfilter (16 dec): dan zijn de gevolgde items wel te kiezen, maar alleen om als tekst te
     bewaren; geen prullenbak en geen Ouder dan. Zonder vlagfilter blijven gevolgde items niet te kiezen. */
  if (deel('5zFO selecteren met het vlagfilter: alleen bewaren als tekst (16 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'vf001', velden: { naam: 'Gevolgd', notitie: 'tekst', klaar: w.datumTekst(new Date()) + 'T09:00', volg: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'vf002', velden: { naam: 'Gewoon', klaar: w.datumTekst(new Date()) + 'T09:10' } }], huis)); await stil(60);
    let gedeeld = null;
    w.matchMedia = (q) => ({ matches: /coarse/.test(q), addEventListener() {}, removeListener() {}, addListener() {} });
    Object.defineProperty(w.navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(w.navigator, 'share', { configurable: true, value: (o) => { gedeeld = o.files; return Promise.resolve(); } });
    d.getElementById('tab-gedaan').click(); await stil(100);
    const sb = () => d.querySelector('#gedaanScherm .selbalk'), grij = (id) => d.querySelector('#gedaanScherm .gedaanrij[data-id="' + id + '"]');
    d.querySelector('#gedaanScherm .gedaankiesknop').click(); await stil(30); grij('vf001').click(); await stil(20);
    const zonder = w.eval('gedaanStand.kies.size'); w.eval('gedaanKiesStop()'); await stil(30);
    d.querySelector('#scherm-gedaan .gedaanvolg').click(); await stil(80);
    d.querySelector('#gedaanScherm .gedaankiesknop').click(); await stil(30); grij('vf001').click(); await stil(20);
    const vm = w.eval('gedaanKiesKeuzes()').filter((k) => k !== '-').map((k) => k[1]).join();
    controle('zonder vlagfilter: een gevolgd item niet te kiezen; met vlagfilter wel, en dan in Meer geen Verwijderen en geen Ouder dan, wel Terugzetten, Niet meer volgen en Bewaren als tekst', zonder === 0 && w.eval('gedaanStand.kies.size') === 1
      && vm === 'Terugzetten,Niet meer volgen,Bewaren als tekst' && !grij('vf001').hasAttribute('aria-disabled'), zonder + ' ' + w.eval('gedaanStand.kies.size') + ' ' + vm);
    w.eval('gedaanKiesWeg()'); await stil(30);
    const nogDaar = !!w.__doen.modelVan(huis).items.get('vf001');
    w.eval('gedaanKiesStart()'); await stil(20); grij('vf001').click(); await stil(10); w.eval('gedaanKiesTekst()'); await stil(40);
    controle('verwijderen kan niet (ook niet via de functie); bewaren als tekst wel', nogDaar && !!gedeeld && gedeeld.length === 1 && gedeeld[0].name.endsWith('Gevolgd.txt'), String(nogDaar) + ' ' + (gedeeld && gedeeld[0] && gedeeld[0].name));
    w.close();
  }
  /* 5zFP. Straktrekken (UI-review 16 dec): in Vegen heet terugzetten "Terugzetten" (zoals in het menu) en het gebaar
     overal Dubbeltik; de kopjes in Menu's zoals die in Vegen. */
  if (deel('5zFP straktrekken: Terugzetten, Dubbeltik, kopjes Menu\'s (16 dec)')) {
    const od = onedrive('actie;Melk\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(40);
    const tek = (id) => d.getElementById(id).textContent.trim();
    controle('Vegen › In Gedaan: "Terugzetten", niet "Terug"', tek('vegen-gedaan-r') === 'Terugzetten', tek('vegen-gedaan-r'));
    controle('Vegen: overal Dubbeltik, geen Dubbelklik', ['open', 'gedaan', 'map'].every((g) => tek('vegen-' + g + '-dLabel') === 'Dubbeltik') && tek('filtergebaar-dLabel') === 'Dubbeltik');
    const kl = (e) => e.className, vk = d.querySelector('#vegenKaart .vegenkop');
    controle('Menu\'s: de kopjes met dezelfde opmaak als in Vegen', [d.getElementById('menuLijstenLabel').parentElement, d.getElementById('menuGedaanLijst').previousElementSibling].every((e) => kl(e) === kl(vk)), kl(vk));
    w.close();
  }
};
