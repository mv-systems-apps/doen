'use strict';
/* DOM-tests: Gedaan en Archief. Draaien via doen-dom.cjs (DEEL=<nummer of woord> werkt zoals altijd). */
const { maakMap, html, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, kiesMapNaam, J, R, FORMAAT, archiefOpen, archiveer, zetKeuze } = require('./hulp-dom.cjs');

/* Maandkoppen (13 dec): oudere maanden staan dicht. De proeven van vóór die dag gaan over de dagen en de filters; daar staan
   alle maanden open: na elke keer tekenen worden dichte maandkoppen opengezet (startOud). De maandkoppen zelf: deel 5zEL. */
const startOud = async (...a) => {
  const w = await start(...a);
  w.eval("(() => { const echt = tekenLog; tekenLog = function () { echt.apply(this, arguments); const dicht = [...document.querySelectorAll('#scherm-gedaan .gedaanmaand')].filter((g) => g.querySelector('[aria-expanded=\"false\"]')); if (!dicht.length) return; const an = gedaanAnders(); for (const g of dicht) { const k = 'm:' + g.dataset.maand; if (an.has(k)) an.delete(k); else an.add(k); } echt.apply(this, arguments); }; })()");
  return w;
};
module.exports = async () => {

  if (deel('5zAE Archief en Gedaan: namen in Lijsten en Instellingen (1 dec; 2 dec zonder de oude wachtrij)')) {
    const odA = onedrive('actie;Schilder bellen\n');
    const wA = await startOud(odA);
    await rust(2500);
    wA.document.getElementById('tab-doen').click(); await stil(30);
    controle('Gedaan is het derde tabblad (7 dec; was Archief); de regel Gedaan onderaan Lijsten alleen zonder andere weg (6 dec): met de tabbalk niet', wA.document.querySelectorAll('nav button')[2].id === 'tab-gedaan' && wA.document.getElementById('tab-gedaan').getAttribute('aria-label') === 'Gedaan' && !wA.document.querySelector('#doenLijst .gedaanregel'));
    { const regel = () => !!wA.document.querySelector('#doenLijst .gedaanregel'), sw = (id) => { wA.document.getElementById('tab-instellingen').click(); wA.document.getElementById(id).click(); wA.document.getElementById('tab-doen').click(); };
      sw('swTabbalk'); await stil(30); const zonderTab = regel(); sw('swTitelGedaan'); await stil(30); const metDoosje = regel(); sw('swTitelGedaan'); sw('swTabbalk'); await stil(30);
      controle('tabbalk uit en geen doosje in de titelbalk: de regel staat er; met het doosje niet', zonderTab && !metDoosje && !regel(), [zonderTab, metDoosje]); }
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
    const za = sec && sec.querySelector('.zoekgedaanmap');
    controle('zoeken met /: in de map Club de open treffer en onderaan "In Gedaan 2"', !!sec && sec.querySelectorAll('.zoekrij').length === 1 && !!za && za.querySelector('.label').textContent === 'In Gedaan / Archief' && za.querySelector('.waarde').textContent === '2', sec ? sec.textContent : 'geen sectie');
    za.querySelector('button').click(); await stil(60);
    controle('tik: Gedaan van Club open, op Alles, met de zoektekst; beide regels zichtbaar', w.__doen.gekozen === club && w.eval('gedaanStand.open') === true && w.eval('gedaanStand.filter') === 'alles' && d.getElementById('gedaanZoek').value === 'kas' && d.querySelectorAll('#gedaanScherm .gedaanrij').length === 2);
    d.getElementById('tab-doen').click(); await stil(40); d.getElementById('tab-gedaan').click(); await stil(80);
    controle('daarna gewoon naar Gedaan: weer het filter uit Instellingen (Alles blijft niet hangen)', w.eval('gedaanStand.alles') !== true && w.eval("gedaanStand.filter === (['w', 'm', 'k'].find((f) => gedaanRegels().some((x) => x.tijd.slice(0, 10) >= gedaanFilterGrens(f, new Date()))) || 'alles')") === true, w.eval('gedaanStand.filter'));
    w.__doen.gedaanSluiten(); v.value = '/kaskraam'; v.dispatchEvent(new w.Event('input')); await rust(400);
    controle('alleen in Gedaan gevonden: de map met alleen de archiefregel, geen "Niets gevonden"', !!d.querySelector('#doenLijst [data-blok="zoek:' + club + '"] .zoekgedaanmap') && !/Niets gevonden/.test(d.getElementById('doenLijst').textContent));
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
    await zetKeuze(wH2, 'tabbalk', '0'); await stil(30); // de regel staat er alleen zonder tabbalk (6 dec)
    const kop = [...dH2.querySelectorAll('#doenLijst .gedaanregel')].find((k) => /Gedaan/.test(k.textContent));
    controle('historie: regel onderaan Lijsten met het aantal (zonder tabbalk)', !!kop && /2/.test(kop.textContent));
    kop.querySelector('button').click(); await stil(50); await archiefOpen(dH2);
    controle('de regel opent het tabblad Gedaan', !dH2.getElementById('scherm-gedaan').hidden && dH2.getElementById('tab-gedaan').getAttribute('aria-current') === 'page');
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
  if (deel('5zAJ Gedaan: dagen inklappen (1 dec, avond; 7 dec zonder archiefknop)')) {
    const od = onedrive('actie;Bellen\nactie;Schuur\narchief;Oud;tijd=2026-11-01T10:00\narchief;Ouder;tijd=2026-10-01T10:00\n');
    const w = await startOud(od, { gedaanStandaard: 'alles', gedaanOpen: 'recent' }); /* dit deel kiest zelf Alles met alleen de laatste dag open */ await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten());
    for (const nm of ['Bellen', 'Schuur']) w.__doen.actieAfvinken(w.__doen.acties.find((a) => a.naam === nm && a.open));
    await slaap(1700); await rust(2000);
    archiveer(w, "acties.filter((a) => a.naam === 'Bellen' && !a.open)"); await rust(2600);
    const t = R(od.bestanden['doen.json'].tekst);
    controle('voorwaarde: Bellen gearchiveerd, Schuur gedaan', /^archief;Bellen;/m.test(t) && !/^archief;Schuur/m.test(t) && /^actie;Schuur;/m.test(t), t);
    w.eval("const a = acties.find((x) => x.naam === 'Schuur'); actieHeropenen(a, true)"); await stil(30); await rust(2000);
    w.veegActies(d.querySelector('#doenLijst .actierij')).l.doe(); await stil(30);
    controle('leesvenster: geen archiefknop meer (7 dec)', !!d.getElementById('keuze') && !d.getElementById('eenNaarArchief'));
    w.__doen.sluitKeuze(); w.__doen.gedaanOpenen(); await stil(50);
    const hs = d.getElementById('gedaanScherm'), dagen = () => [...hs.querySelectorAll('.gedaangroep')].map((g) => g.dataset.dag + ':' + g.querySelectorAll('.gedaanrij').length).join();
    const voor = dagen(), vd = w.__doen.datumTekst(new Date());
    controle('Archief bij openen (4 dec): elke dag een inklapbare kop met pijltje, alleen de meest recente dag (vandaag) open', [...hs.querySelectorAll('.gedaangroep .kopbalk')].every((k) => !!k.querySelector('svg')) && hs.querySelectorAll('.gedaangroep').length === 3 && voor === vd + ':1,2026-11-01:0,2026-10-01:0'
      && hs.querySelectorAll('.gedaangroep')[1].querySelector('.tal').textContent === '1', voor);
    hs.querySelectorAll('.gedaangroep .kopbalk')[1].click(); await stil(30);
    controle('tik op een dichte dag: open; vandaag blijft open, de andere dicht', dagen() === vd + ':1,2026-11-01:1,2026-10-01:0', dagen());
    hs.querySelectorAll('.gedaangroep .kopbalk')[0].click(); await stil(30);
    controle('tik op vandaag: dicht (aantal blijft)', dagen() === vd + ':0,2026-11-01:1,2026-10-01:0' && hs.querySelectorAll('.gedaangroep')[0].querySelector('.tal').textContent === '1', dagen());
    /* Elk filter zijn eigen stand (8 dec): Afgelopen week begint met de meest recente dag open; terug op Alles staat vandaag nog dicht. */
    { d.querySelector('#gedaanScherm .gedaanfilter[data-filter="w"]').click(); await stil(30); const week = dagen();
      d.querySelector('#gedaanScherm .gedaanfilter[data-filter="alles"]').click(); await stil(30);
      controle('ander filter: weer alleen de meest recente dag open; terug: de eigen stand onthouden', week === vd + ':1' && dagen() === vd + ':0,2026-11-01:1,2026-10-01:0', week + ' | ' + dagen()); }
    d.getElementById('gedaanZoek').value = 'o'; d.getElementById('gedaanZoek').dispatchEvent(new w.Event('input')); await stil(30);
    controle('tijdens zoeken alles open', !/:0/.test(dagen()), dagen());
    d.getElementById('gedaanZoek').value = ''; d.getElementById('gedaanZoek').dispatchEvent(new w.Event('input')); await stil(30);
    w.__doen.gedaanSluiten(); w.__doen.gedaanOpenen(); await stil(50);
    controle('opnieuw openen: weer alleen vandaag open', dagen() === voor, dagen());
    w.eval("gedaanSluiten(); handelen(metDoel([{ actie: 'weg', soort: 'archief', id: [...huidigModel().archief.entries()].find(([, g]) => g.tijd.slice(0, 10) === datumTekst(new Date()))[0] }], gekozen))"); await rust(500);
    w.__doen.gedaanOpenen(); await stil(50);
    controle('niets van vandaag: de meest recente dag open, de rest dicht (4 dec)', dagen() === '2026-11-01:1,2026-10-01:0', dagen());
    w.close();
  }

  if (deel('5zAB Gedaan: gedane items en het archief samen, los van het filter van Lijsten (1 dec; 7 dec één logboek)')) {
    const n = new Date(), vd = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
    const od = onedrive('actie;Bellen;datum=' + vd + '\nactie;Schuur\nactie;Afval;datum=' + vd + ';herhaal=week\narchief;Oud;tijd=2026-11-01T10:00\n');
    const w = await startOud(od, { gedaanStandaard: 'alles', gedaanOpen: 'recent' }); /* dit deel kiest zelf Alles met alleen de laatste dag open */ await rust(800); const d = w.document;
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
    { const h = hs.querySelector('.gedaangroep .kopnaam').textContent, v = w.eval("(() => { const t = dagTekst(datumTekst(new Date()), periodeTekst(datumTekst(new Date()), datumTekst(new Date()))).lang; return t[0].toUpperCase() + t.slice(1); })()");
      controle('groepkop in Gedaan zoals in Lijsten ("Vandaag zo 6 dec"), zonder ·', !/·/.test(h) && (h === v || /^(Gisteren|Morgen) \d+ [a-z]+$|^[A-Z][a-z] \d+ [a-z]+( '\d\d)?$/.test(h)), h); }
    controle('vier tijdfilters, de Herhaal-knop en (11 dec) de knop Volgen rechts in de kop (2 dec), Alles gekozen, Herhaal uit', fl().map((b) => b.dataset.filter + (b.getAttribute('aria-checked') === 'true' ? '*' : '')).join() === 'alles*,w,m,k'
      && hs.querySelector('.gedaantijd').getAttribute('role') === 'radiogroup' && !!hk() && hk().getAttribute('aria-pressed') === 'false' && hs.querySelectorAll('.wdkop .gedaanfilter').length === 6 && !!hs.querySelector('.wdkop .gedaanvolg'));
    hk().click(); await stil(30);
    controle('Herhaal aan: alleen de gedane kopie van Afval (nog niet gearchiveerd); Lijsten houdt zijn filter', hs.querySelectorAll('.gedaanrij').length === 1 && /Afval/.test(hs.querySelector('.gedaanrij').textContent) && hk().getAttribute('aria-pressed') === 'true' && w.__doen.lijstenStand.filter === 'herhaal' && d.activeElement === hk());
    archiveer(w, "acties.filter((a) => !a.open && a.van)"); await rust(2600);
    const t = R(od.bestanden['doen.json'].tekst);
    controle('de kopie gearchiveerd: in Gedaan blijft hij bij Herhaal staan', (t.match(/^archief;Afval;/gm) || []).length === 1 && hs.querySelectorAll('.gedaanrij').length === 1 && tal() === '4', t);
    d.getElementById('tab-doen').click(); await stil(30);
    d.getElementById('tab-gedaan').click(); await stil(50); await archiefOpen(d);
    controle('opnieuw openen: weer Alles, Herhaal uit', d.querySelector('#gedaanScherm .wdkop .gedaanfilter.aan').dataset.filter === 'alles' && d.querySelector('#gedaanScherm .gedaanherhaal').getAttribute('aria-pressed') === 'false' && d.getElementById('gedaanScherm').querySelectorAll('.gedaanrij').length === 4);
    w.close();
  }
  if (deel('5zAM Archief: filters op wanneer gearchiveerd, en Herhaal (2 dec)')) {
    const dg = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    const od = onedrive('archief;Vandaag;tijd=' + dg(0) + 'T09:00;volledig=1\narchief;Week;tijd=' + dg(7) + 'T09:00;volledig=1;herhaal=week\narchief;Acht;tijd=' + dg(8) + 'T09:00;volledig=1\narchief;Veertig;tijd=' + dg(40) + 'T09:00;volledig=1;herhaal=maand\narchief;Oud;tijd=' + dg(120) + 'T09:00\n');
    const w = await startOud(od, { gedaanStandaard: 'alles', gedaanOpen: 'recent' }); /* dit deel kiest zelf Alles met alleen de laatste dag open */ await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    await zetKeuze(w, 'tabbalk', '0'); (w.__doen.lijstenStand.filter = 'nu', w.__doen.tekenLijsten()); await stil(20);
    const kop = [...d.querySelectorAll('#doenLijst .gedaanregel')].find((k) => /Gedaan/.test(k.textContent));
    controle('Gedaan in Lijsten (de regel) telt alles, ook bij Nu', !!kop && kop.querySelector('.waarde').textContent === '5', kop && kop.textContent);
    d.getElementById('tab-gedaan').click(); await stil(50); await archiefOpen(d);
    const hs = d.getElementById('gedaanScherm'), nm = () => [...hs.querySelectorAll('.gedaanrij .nm')].map((x) => x.textContent).join(',');
    const kies = async (f) => { hs.querySelector('.gedaantijd .gedaanfilter[data-filter="' + f + '"]').click(); await stil(30); await archiefOpen(d); }; // elk filter zijn eigen open dagen (8 dec)
    controle('Alles: vijf regels', nm() === 'Vandaag,Week,Acht,Veertig,Oud', nm());
    await kies('w');
    controle('Afgelopen week: t/m dezelfde dag vorige week', nm() === 'Vandaag,Week' && d.activeElement === hs.querySelector('.gedaantijd .aan'), nm());
    controle('rechts van het doosje het aantal regels in Archief (alle, los van het filter; 4 dec)', hs.querySelector('.wdkop .gedaanicoon').nextElementSibling.classList.contains('gedaantal') && hs.querySelector('.gedaantal').textContent === '5' && /5 regels in Gedaan/.test(hs.querySelector('.gedaantal').getAttribute('aria-label')), hs.querySelector('.gedaantal') && hs.querySelector('.gedaantal').textContent);
    await kies('m');
    controle('Afgelopen maand: zonder 40 dagen terug', nm() === 'Vandaag,Week,Acht', nm());
    await kies('k');
    controle('Afgelopen 3 maanden: zonder 120 dagen terug', nm() === 'Vandaag,Week,Acht,Veertig', nm());
    hs.querySelector('.gedaanherhaal').click(); await stil(30); await archiefOpen(d);
    controle('3 maanden + Herhaal: alleen de herhalende', nm() === 'Week,Veertig', nm());
    await kies('w');
    controle('week + Herhaal', nm() === 'Week' && hs.querySelector('.gedaanherhaal').getAttribute('aria-pressed') === 'true', nm());
    controle('een tijdfilter verandert Lijsten niet', w.__doen.lijstenStand.filter === 'nu');
    d.getElementById('tab-doen').click(); await stil(30);
    d.getElementById('tab-gedaan').click(); await stil(50); await archiefOpen(d);
    controle('opnieuw openen: Alles, Herhaal uit', hs.querySelector('.gedaantijd .aan').dataset.filter === 'alles' && hs.querySelector('.gedaanherhaal').getAttribute('aria-pressed') === 'false' && nm().split(',').length === 5, nm());
    await kies('w'); hs.querySelector('.gedaanherhaal').click(); await stil(30);
    d.getElementById('gedaanZoek').value = 'vee'; w.eval('tekenLog()'); await stil(20);
    controle('zoeken binnen het filter: niets gevonden', /Niets gevonden/.test(hs.querySelector('.gedaanlijst').textContent));
    await kies('alles');
    controle('zoeken + Alles + Herhaal: Veertig', nm() === 'Veertig', nm());
    const g = (s) => w.eval("gedaanFilterGrens('" + s.split('|')[0] + "', new Date(" + s.split('|')[1] + "))");
    controle('grens: 31 mrt een maand terug = 29 feb (schrikkeljaar), 31 mei 3 maanden = 28 feb, 3 jan week = 27 dec',
      g('m|2028, 2, 31') === '2028-02-29' && g('k|2027, 4, 31') === '2027-02-28' && g('w|2027, 0, 3') === '2026-12-27' && g('m|2027, 0, 15') === '2026-12-15' && g('alles|2027, 0, 15') === '', [g('m|2028, 2, 31'), g('k|2027, 4, 31'), g('w|2027, 0, 3')].join());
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
    d.getElementById('actieOpslaan').click(); await stil(60);
    controle('gedane notitie bewerkt en opgeslagen: blijft gedaan, de wijziging staat erin', rec('Recept') === '[["notitie","af","pasta met saus"]]', rec('Recept'));
    w.__doen.actieOpenen(id('Recept', true)); await stil(40);
    const nm2 = d.getElementById('actieNaam'); nm2.value = 'Lijstje'; nm2.dispatchEvent(new w.Event('input')); await stil(20);
    d.getElementById('actieOpslaan').click(); await stil(60);
    controle('gedane notitie hernoemd naar de naam van een open notitie: mag, zoals bij een gedane actie (geen "naam bezet")', d.getElementById('actieScherm').hidden && (rec('Lijstje').match(/"af"/g) || []).length === 2, rec('Lijstje'));
    w.__doen.actieOpenen(id('Oud af', true)); await stil(40);
    d.querySelector('#actieSoort [data-soort="notitie"], #soortNotitie') && d.querySelector('#actieSoort [data-soort="notitie"], #soortNotitie').click(); await stil(20);
    w.__doen.bewerkStand.soort = 'notitie'; d.getElementById('actieOpslaan').click(); await stil(60);
    controle('een gedane actie omgezet naar notitie: wel weer open', rec('Oud af') === '[["notitie","open",""]]', rec('Oud af'));
    w.close();
  }
  if (deel('5zAC Terugzetten kan: korter archiveert zonder vraag (1 dec; 7 dec)')) {
    const od = onedrive('actie;Kast;klaar=2026-10-01T10:00;notitie=Zolder\nactie;Los;klaar=' + new Date().toISOString().slice(0, 16) + '\n');
    const w = await startOud(od, { gedaanStandaard: 'alles', gedaanOpen: 'recent' }); /* dit deel kiest zelf Alles met alleen de laatste dag open */ await rust(800); const d = w.document;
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
    controle('Gedaan-scherm (tabblad, 4 dec): geen terug-pijl; links het doosje, dan de filters; de titel voor de schermlezer', !!h2 && h2.classList.contains('vh') && h2.textContent === 'Gedaan' && !d.querySelector('#gedaanScherm .terug') && !!d.querySelector('#gedaanScherm .wdkop > .gedaanicoon svg rect[fill="#334E68"]') && d.querySelector('#gedaanScherm .wdkop').lastElementChild.classList.contains('gedaanfilters'));
    [...d.querySelectorAll('#gedaanScherm .gedaanrij')].find((x) => /Heg knippen/.test(x.textContent)).click(); await stil(50);
    if (d.querySelector('#keuze .lsbewerk')) { d.querySelector('#keuze .lsbewerk').click(); await stil(30); } // gearchiveerd: eerst het leesvenster (8 dec)
    let k = d.getElementById('keuze');
    const info = k && k.querySelector('.archiefinfo');
    controle('Gedaan-venster: titel het doosje; de notitie in zijn eigen veld (7 dec); link, wanneer en herhaling (alleen lezen); lijst en map als keuzevelden (11 dec)', !!info && !!k.querySelector('.kop h3 .paneelic svg') && /Gedaan/.test(k.querySelector('.kop h3 .vh').textContent) && /Schaar uit de schuur/.test(k.querySelector('#lzNotitie').value) && !!info.querySelector('.nlink .link') && /Tuin/.test(k.querySelector('#lzLijst').textContent) && /Huis/.test(k.querySelector('#lzMap').textContent) && /deze week|week/.test(info.textContent) && /Elke week/.test(info.textContent) && !info.querySelector('input, textarea'), info ? info.textContent : 'geen info');
    controle('Archief-venster: het naamveld heet Actie', k.querySelector('label[for=lzNaam]').textContent === 'Actie');
    k.querySelector('.opnknop').click(); await stil(80);
    const terug = JSON.parse(JSON.stringify(w.__doen.acties.filter((a) => a.naam === 'Heg knippen' && a.open).map((a) => a.link)));
    controle('Opnieuw: de link komt terug', terug.join() === 'https://example.org/heg', JSON.stringify(terug));
    w.__doen.gedaanOpenen(); await stil(50); await archiefOpen(w.document);
    [...d.querySelectorAll('#gedaanScherm .gedaanrij')].find((x) => /Maten hek/.test(x.textContent)).click(); await stil(50);
    if (d.querySelector('#keuze .lsbewerk')) { d.querySelector('#keuze .lsbewerk').click(); await stil(30); } // gearchiveerd: eerst het leesvenster (8 dec)
    k = d.getElementById('keuze');
    controle('Archief-venster van een notitie: het naamveld heet Notitie, geen wanneer', k.querySelector('label[for=lzNaam]').textContent === 'Notitie' && /Breedte/.test(k.querySelector('#lzNotitie').value) && !/geen datum|week/.test(k.querySelector('.archiefinfo').textContent), k.querySelector('label[for=lzNaam]').textContent + ' | ' + k.querySelector('.archiefinfo').textContent);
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
    await zetKeuze(w, 'tabbalk', '0'); await stil(30);
    const gr = d.querySelector('#doenLijst .gedaanregel');
    controle('zonder tabbalk: de regel Gedaan telt gedane items en het archief (4)', !!gr && gr.querySelector('.label').textContent === 'Gedaan' && gr.querySelector('.waarde').textContent === '4', gr && gr.textContent);
    await zetKeuze(w, 'tabbalk', ''); await stil(30);
    w.__doen.toonScherm('mappen'); w.__doen.mapOpenen(huis); await stil(60);
    { const mv = d.getElementById('mapTekst'); mv.value = 'Band'; mv.dispatchEvent(new w.Event('input')); await stil(60);
      const mr = d.querySelector('#mapScherm .actierij[data-id="ig001"]'), ma = mr ? w.veegActies(mr) : {};
      controle('mapscherm: een gedaan item veegt als In Gedaan (rechts Terugzetten met lijst-plus, links het leesvenster)', !!ma.r && ma.r.w === 'terug' && ma.r.icoon === 'opn' && ma.r.naam === 'Terugzetten' && ma.l.w === 'lezen', mr ? JSON.stringify([ma.r && ma.r.icoon, ma.l && ma.l.w]) : 'geen regel');
      mv.value = ''; mv.dispatchEvent(new w.Event('input')); w.__doen.mapSluiten(); await stil(30); }
    d.getElementById('tab-doen').click(); await stil(40);
    const vak = d.getElementById('doenTekst'); vak.value = 'gamma'; vak.dispatchEvent(new w.Event('input')); await stil(60);
    { const zn = d.querySelector('#doenLijst .zoekgedaan');
      controle('zoeken op Lijsten vindt ook in de notitie van wat gedaan is: In Gedaan 1 (7 dec)', !!zn && zn.querySelector('.waarde').textContent === '1', zn && zn.textContent); }
    vak.value = 'pas'; vak.dispatchEvent(new w.Event('input')); await stil(60);
    const zg = d.querySelector('#doenLijst .zoekgedaan');
    controle('zoeken op Lijsten: onderaan In Gedaan 1', !!zg && zg.querySelector('.label').textContent === 'In Gedaan / Archief' && zg.querySelector('.waarde').textContent === '1', zg && zg.textContent);
    zg.querySelector('button').click(); await stil(60);
    const rijen = () => [...d.querySelectorAll('#gedaanScherm .gedaanrij')].map((r) => r.querySelector('.nm').textContent);
    await archiefOpen(d);
    controle('een tik: het tabblad Gedaan met de zoektekst ingevuld', !d.getElementById('scherm-gedaan').hidden && d.getElementById('gedaanZoek').value === 'pas' && rijen().join() === 'Paspoort verlengen', rijen());
    d.getElementById('gedaanZoek').value = 'gamma'; w.eval('tekenLog()'); await stil(30);
    controle('zoeken in Gedaan: ook in de notitie', rijen().join() === 'Tegels kopen', rijen());
    d.getElementById('gedaanZoek').value = ''; w.__doen.gedaanOpenen(); await stil(50); await archiefOpen(d);
    controle('Gedaan: gedane items en het archief samen, nieuwste eerst; totaal 4; titel Gedaan', rijen().slice(-1)[0] === 'Paspoort verlengen' && rijen().length === 4 && d.querySelector('#gedaanScherm .gedaantal').textContent === '4' && d.querySelector('#gedaanScherm h2.gedaantitel').textContent === 'Gedaan', rijen());
    const rij = (n) => [...d.querySelectorAll('#gedaanScherm .gedaanrij')].find((r) => r.querySelector('.nm').textContent === n);
    controle('het aantal voor de regel "Gedaan n" zonder de regels op te bouwen: gelijk aan het aantal regels (review 7 dec)', w.eval('gedaanAantal() === gedaanRegels().length && gedaanAantal() === 4'), w.eval('[gedaanAantal(), gedaanRegels().length].join()'));
    controle('nog terug te zetten: rechts het grijze Terugzetten-icoon (voor de schermlezer verborgen); gearchiveerd niet', !!rij('Kraan maken').querySelector('.terugic[aria-hidden="true"] svg') && !rij('Paspoort verlengen').querySelector('.terugic'));
    { const kl = (n) => w.getComputedStyle(rij(n).querySelector('.nm')).color, gr = (() => { const t = d.createElement('span'); t.style.color = 'var(--archief)'; d.getElementById('gedaanScherm').appendChild(t); const c = w.getComputedStyle(t).color; t.remove(); return c; })();
      controle('gearchiveerd: de naam in een eigen grijs (--archief, meer contrast); nog terug te zetten: gewone tekstkleur (7 dec)', kl('Paspoort verlengen') === gr && kl('Kraan maken') !== gr, [kl('Paspoort verlengen'), kl('Kraan maken'), gr]); }
    { const r = rij('Kraan maken'); r.classList.add('vegen'); r.style.setProperty('--dx', '-90px'); const tf = w.getComputedStyle(r.querySelector('.terugic')).transform; r.classList.remove('vegen'); r.style.removeProperty('--dx');
      controle('vegen: het grijze Terugzetten-icoon schuift mee met de rij (anders staat het over het veegicoon; 7 dec)', /-90px|--dx/.test(tf) && /-50%/.test(tf), tf); }
    rij('Kraan maken').querySelector('.terugic').click(); await rust(300);
    controle('tik op het icoon: meteen terug (open), geen venster, geen melding; je springt naar het item op Lijsten (7 dec)', !w.__doen.huidigModel().items.get('ig004').klaar && !d.getElementById('keuze') && !d.getElementById('scherm-doen').hidden && !!d.querySelector('#doenLijst .actierij[data-id="ig004"]') && !d.getElementById('m-opnieuw'));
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
        controle('bewerkvenster van Gedaan: de drie notitieknoppen links in de kop, alleen met de focus in de notitie (8 dec); Datum bovenaan zet de datum erin', nk === 'Datum bovenaan,Tag,Opsomming,Nummer,Vinklijst' && dicht && open && /^\d\d-\d\d /.test(nv.value), [nk, dicht, open, JSON.stringify(nv.value)].join(' | '));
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

  /* 5zE1. Gedaan openen (11 dec): standaard op de afgelopen week met alle dagen open; in Instellingen te kiezen met welk
     filter Gedaan opent en of alle dagen open staan of alleen de laatste; is er in de periode niets, dan opent het op Alles. */
  if (deel('5zE1 Gedaan opent op het filter uit Instellingen (standaard Week, alle dagen open) (11 dec)')) {
    const od = onedrive('');
    const w = await startOud(od, { gedaanStandaard: undefined, gedaanOpen: undefined }); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'if001', velden: { naam: 'Vandaag af', klaar: dagTerug(0) } }, { actie: 'nieuw', soort: 'item', id: 'if002', velden: { naam: 'Eergisteren af', klaar: dagTerug(2) } },
      { actie: 'nieuw', soort: 'item', id: 'if003', velden: { naam: 'Lang geleden af', klaar: dagTerug(20) } }], huis)); await stil(80);
    const gedaan = async () => { d.getElementById('tab-doen').click(); await stil(40); d.getElementById('tab-gedaan').click(); await stil(120); };
    const filter = () => { const b = d.querySelector('#scherm-gedaan .gedaantijd .gedaanfilter[aria-checked="true"]'); return b ? b.dataset.filter : ''; };
    const open = () => [...d.querySelectorAll('#scherm-gedaan .gedaangroep')].map((g) => (g.querySelector('.lijst') ? '1' : '0')).join('');
    const groep = (id) => [...d.querySelectorAll('#' + id + ' [role="radio"]')].map((b) => b.textContent + (b.getAttribute('aria-checked') === 'true' ? '*' : '')).join();
    const kies = async (id, naam) => { d.getElementById('tab-instellingen').click(); await stil(80); [...d.querySelectorAll('#' + id + ' [role="radio"]')].find((b) => b.textContent === naam).click(); await stil(60); };
    await gedaan();
    controle('zonder instelling: Gedaan opent op Week, met alle dagen van die week open (twee dagen)', filter() === 'w' && open() === '11', filter() + ' ' + open());
    d.getElementById('tab-instellingen').click(); await stil(80);
    controle('Gedaan openen met (12 dec): elke keuze met het icoon van het filter en de naam eronder, zoals Standaard tonen', [...d.querySelectorAll('#gedaanStandaard [role="radio"]')].every((b) => b.classList.contains('doenkeuze') && !!b.querySelector('svg') && b.lastElementChild.tagName === 'SPAN') && !d.querySelector('#gedaanOpen svg'));
    controle('het label zonder dubbele punt (12 dec): Gedaan open', d.getElementById('gedaanOpen').getAttribute('aria-label') === 'Gedaan open' && d.getElementById('gedaanOpen').previousElementSibling.textContent === 'Gedaan open');
    await kies('gedaanStandaard', 'Alles'); await kies('gedaanOpen', 'Laatste 2'); await gedaan();
    controle('Laatste twee (12 dec): bewaard; de twee laatste dagen waarop iets gedaan is open (vandaag en eergisteren), de derde dicht', (await w.__doen.kvGet('gedaanOpen')) === 'twee' && filter() === 'alles' && open() === '110', filter() + ' ' + open());
    await kies('gedaanStandaard', 'Week'); await kies('gedaanOpen', 'Alles'); d.getElementById('tab-instellingen').click(); await stil(80);
    controle('Instellingen: Gedaan openen met (Week gekozen) en Gedaan open (Alle dagen gekozen)', groep('gedaanStandaard') === 'Alles,Week*,Maand,3 mnd' && groep('gedaanOpen') === 'Alles*,Laatste 2,Laatste 1', groep('gedaanStandaard') + ' | ' + groep('gedaanOpen'));
    await kies('gedaanOpen', 'Laatste 1'); await gedaan();
    controle('Laatste dag: bewaard; Gedaan opent op Week met alleen de laatste dag open', (await w.__doen.kvGet('gedaanOpen')) === 'recent' && filter() === 'w' && open() === '10', filter() + ' ' + open());
    await kies('gedaanStandaard', 'Alles'); await gedaan();
    controle('Alles: bewaard; Gedaan opent op Alles (drie dagen), nog steeds alleen de laatste open', (await w.__doen.kvGet('gedaanStandaard')) === 'alles' && filter() === 'alles' && open() === '100', filter() + ' ' + open());
    await kies('gedaanOpen', 'Alles'); await gedaan();
    controle('Alle dagen bij Alles: alle drie open', filter() === 'alles' && open() === '111', filter() + ' ' + open());
    await kies('gedaanStandaard', 'Week');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'weg', soort: 'item', id: 'if001' }, { actie: 'weg', soort: 'item', id: 'if002' }], huis)); await stil(80); await gedaan();
    { const ruimer = ['m', 'k'].find((f) => w.eval("gedaanFilterGrens('" + f + "', new Date())") <= dagTerug(20).slice(0, 10));
      controle('Week gekozen maar deze week niets gedaan (12 dec): de eerstvolgende ruimere periode met iets erin, niet meteen Alles en niet leeg', !!ruimer && filter() === ruimer && open() === '1', filter() + ' ' + open() + ' ' + ruimer); }
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'weg', soort: 'item', id: 'if003' }, { actie: 'nieuw', soort: 'item', id: 'if004', velden: { naam: 'Ruim een jaar geleden af', klaar: dagTerug(400) } }], huis)); await stil(80); await gedaan();
    controle('ook de maand en de drie maanden leeg: dan pas Alles', filter() === 'alles' && open() === '1', filter() + ' ' + open());
    w.close();
  }

  /* 5zE5. Het vlagfilter (12 dec): aan = tijdfilter op Alles en alle dagen open; uit = terug naar het filter en de
     open dagen van daarvoor, tenzij je intussen zelf een tijdfilter koos. */
  if (deel('5zE5 vlagfilter: Alles en alles open, uit terug naar de vorige stand (12 dec)')) {
    const od = onedrive('');
    const w = await startOud(od, { gedaanStandaard: 'w', gedaanOpen: 'recent' }); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iv001', velden: { naam: 'Vandaag af', klaar: dagTerug(0), volg: '1' } }, { actie: 'nieuw', soort: 'item', id: 'iv002', velden: { naam: 'Eergisteren af', klaar: dagTerug(2) } },
      { actie: 'nieuw', soort: 'item', id: 'iv003', velden: { naam: 'Lang geleden af', klaar: dagTerug(20), volg: '1' } }, { actie: 'nieuw', soort: 'item', id: 'iv004', velden: { naam: 'Nog langer geleden af', klaar: dagTerug(21), volg: '1' } }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(120);
    const filter = () => { const b = d.querySelector('#scherm-gedaan .gedaantijd .gedaanfilter[aria-checked="true"]'); return b ? b.dataset.filter : ''; };
    const open = () => [...d.querySelectorAll('#scherm-gedaan .gedaangroep')].map((g) => (g.querySelector('.lijst') ? '1' : '0')).join('');
    const vb = () => d.querySelector('#scherm-gedaan .gedaanvolg'), tijd = (f) => d.querySelector('#scherm-gedaan .gedaantijd .gedaanfilter[data-filter="' + f + '"]');
    const namen = () => [...d.querySelectorAll('#scherm-gedaan .gedaanrij .nmt, #scherm-gedaan .gedaanrij .nm:not(.metvlag)')].map((n) => n.textContent).join();
    controle('vooraf: Week, alleen de laatste dag open (twee dagen)', filter() === 'w' && open() === '10', filter() + ' ' + open());
    vb().click(); await stil(100);
    controle('vlag aan: het tijdfilter op Alles, alle dagen open: alles wat je volgt in beeld, ook van weken geleden', vb().getAttribute('aria-pressed') === 'true' && vb().classList.contains('aanuit') && !vb().style.background && filter() === 'alles' && open() === '111' && namen() === 'Vandaag af,Lang geleden af,Nog langer geleden af', filter() + ' ' + open() + ' ' + namen());
    vb().click(); await stil(100);
    controle('vlag uit: terug naar Week met alleen de laatste dag open', vb().getAttribute('aria-pressed') === 'false' && filter() === 'w' && open() === '10', filter() + ' ' + open());
    d.querySelector('#scherm-gedaan .gedaangroep [aria-expanded]').click(); await stil(80);
    const dicht = open();
    vb().click(); await stil(100); d.querySelectorAll('#scherm-gedaan .gedaangroep [aria-expanded]')[1].click(); await stil(80); vb().click(); await stil(100);
    controle('zelf een dag dichtgeklapt vóór de vlag: na aan en uit staat het weer zo', dicht === '00' && filter() === 'w' && open() === '00', dicht + ' ' + open());
    vb().click(); await stil(100);
    controle('weer aan: opnieuw alles open (wat je met de vlag aan dichtklapte is niet onthouden)', filter() === 'alles' && open() === '111', filter() + ' ' + open());
    tijd('m').click(); await stil(100);
    controle('met de vlag aan zelf Maand kiezen mag: wat je volgt binnen de maand, alles open', vb().getAttribute('aria-pressed') === 'true' && filter() === 'm' && open() === '111'.slice(0, open().length) && open().length >= 1 && namen().indexOf('Eergisteren af') === -1, filter() + ' ' + open() + ' ' + namen());
    vb().click(); await stil(100);
    controle('vlag uit na een eigen keuze: Maand blijft staan (niet terug naar Week)', vb().getAttribute('aria-pressed') === 'false' && filter() === 'm', filter());
    w.close();
  }

  /* 5zEA. Zoektekens in Gedaan (12 dec): & herhaal en > volgen doen hetzelfde als de knoppen; het vergrootglas geeft
     een menu met volgen, herhaal en tag als één rij iconen. */
  if (deel('5zEA zoektekens en zoekmenu in Gedaan (12 dec)')) {
    const od = onedrive('');
    const w = await startOud(od, { gedaanStandaard: 'w', gedaanOpen: 'alles' }); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iy001', velden: { naam: 'Gewoon af', klaar: dagTerug(0) } }, 
      { actie: 'nieuw', soort: 'item', id: 'iy003', velden: { naam: 'Gevolgd lang geleden', klaar: dagTerug(30), volg: '1' } }], huis));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'archief', soort: 'archief', id: 'hy002', naam: 'Herhaalt af', tijd: dagTerug(1), herhaal: 'week' }, { actie: 'archief', soort: 'archief', id: 'hy004', naam: 'Herhaalt lang geleden', tijd: dagTerug(31), herhaal: 'maand' }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(120);
    const z = d.getElementById('gedaanZoek'), typ = async (x) => { z.value = x; z.dispatchEvent(new w.Event('input')); await stil(80); };
    const namen = () => [...d.querySelectorAll('#scherm-gedaan .gedaanrij .nmt, #scherm-gedaan .gedaanrij .nm:not(.metvlag)')].map((n) => n.textContent).join();
    const dicht = () => d.querySelectorAll('#scherm-gedaan .gedaangroep').length - d.querySelectorAll('#scherm-gedaan .gedaangroep .lijst').length;
    const filter = () => d.querySelector('#scherm-gedaan .gedaantijd .gedaanfilter[aria-checked="true"]').dataset.filter;
    await typ('&');
    controle('& in Gedaan: alleen wat herhaalt, binnen het tijdfilter (Week), zoals de knop Herhaal', filter() === 'w' && /Herhaalt af/.test(namen() + d.getElementById('scherm-gedaan').textContent) && !/Gewoon af|Herhaalt lang geleden/.test(d.getElementById('scherm-gedaan').textContent), filter() + ' | ' + namen() + ' | ' + JSON.stringify(w.eval('gedaanRegels().map((x) => [x.naam, x.herhaal || "", x.tijd.slice(0, 10)])')));
    const druk = (s) => d.querySelector('#scherm-gedaan ' + s).getAttribute('aria-pressed');
    controle('& in het vak: de knop Herhaal licht op, zijn eigen stand blijft uit (13 dec)', z.value === '&' && druk('.gedaanherhaal') === 'true' && w.eval('gedaanStand.herhaal') === false, z.value + ' ' + druk('.gedaanherhaal'));
    await typ('>');
    controle('> in het vak: de vlagknop licht op en Herhaal niet meer; de eigen stand van de vlag blijft uit', druk('.gedaanvolg') === 'true' && druk('.gedaanherhaal') === 'false' && w.eval('gedaanStand.volg') === false, druk('.gedaanvolg') + ' ' + druk('.gedaanherhaal'));
    controle('> in Gedaan: wat je volgt, uit alle periodes en met alles open, zoals de vlagknop; het tijdfilter zelf blijft staan', filter() === 'w' && namen() === 'Gevolgd lang geleden' && dicht() === 0, namen() + ' dicht ' + dicht());
    await typ('>gevolgd');
    controle('> met tekst erachter: zoeken binnen wat je volgt', namen() === 'Gevolgd lang geleden', namen());
    await typ('>gewoon');
    controle('> met tekst die niet gevolgd wordt: niets gevonden', namen() === '' && /Niets gevonden/.test(d.getElementById('scherm-gedaan').textContent));
    await typ('');
    controle('vak leeg: de knoppen tonen weer hun eigen stand (uit)', druk('.gedaanvolg') === 'false' && druk('.gedaanherhaal') === 'false');
    controle('vak leeg: terug naar Week, zonder het gevolgde van lang geleden', filter() === 'w' && /Gewoon af/.test(d.getElementById('scherm-gedaan').textContent) && !/Gevolgd lang geleden/.test(d.getElementById('scherm-gedaan').textContent));
    const knop = d.getElementById('gedaanLinks'), tl = d.getElementById('tagLijst');
    z.blur(); await stil(20); knop.click(); await stil(30);
    controle('het vergrootglas in Gedaan: een menu met één rij iconen: volgen (>), herhaal (&) en tag (#)', !tl.hidden && [...tl.querySelectorAll('.menuiconen .menuicoon')].map((b) => b.dataset.menu + ':' + b.querySelector('.nm').textContent).join() === '>:Volgen,&:Herhaal,#:Tag' && tl.querySelectorAll('.menuoptie').length === 0, tl.textContent);
    tl.querySelector('[data-menu=">"]').click(); await stil(80);
    controle('een tik op de vlag in het menu: > in het vak, de gevolgde regel in beeld', z.value === '>' && namen() === 'Gevolgd lang geleden', z.value + ' ' + namen());
    w.close();
  }

  /* 5zE9. Gedaan met vlagfilter (12 dec): een instelling; aan = openen met de vlag aan (Alles, alles open), vlag uit =
     naar de standaard; niet als je niets volgt en niet vanuit zoeken. */
  if (deel('5zE9 Gedaan met vlagfilter: instelling (12 dec)')) {
    const od = onedrive('');
    const w = await startOud(od, { gedaanStandaard: 'w', gedaanOpen: 'recent', gedaanVlag: '1' }); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ix001', velden: { naam: 'Vandaag af', klaar: dagTerug(0) } }, { actie: 'nieuw', soort: 'item', id: 'ix002', velden: { naam: 'Eergisteren af', klaar: dagTerug(2) } },
      { actie: 'nieuw', soort: 'item', id: 'ix003', velden: { naam: 'Lang geleden af', klaar: dagTerug(20) } }], huis)); await stil(80);
    const filter = () => { const b = d.querySelector('#scherm-gedaan .gedaantijd .gedaanfilter[aria-checked="true"]'); return b ? b.dataset.filter : ''; };
    const open = () => [...d.querySelectorAll('#scherm-gedaan .gedaangroep')].map((g) => (g.querySelector('.lijst') ? '1' : '0')).join('');
    const vb = () => d.querySelector('#scherm-gedaan .gedaanvolg'), aan = () => vb().getAttribute('aria-pressed') === 'true';
    const gedaan = async () => { d.getElementById('tab-doen').click(); await stil(40); d.getElementById('tab-gedaan').click(); await stil(120); };
    controle('de instelling is bij het starten gelezen', w.eval('gedaanVlag') === true);
    await gedaan();
    controle('je volgt niets: Gedaan opent met de vlag uit, op de standaard (Week, laatste dag open)', !aan() && filter() === 'w' && open() === '10', aan() + ' ' + filter() + ' ' + open());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'ix003', veld: 'volg', oud: '', nieuw: '1' }], huis)); await stil(60);
    await gedaan();
    controle('je volgt iets: Gedaan opent met de vlag aan, op Alles met alles open', aan() && filter() === 'alles' && open() === '1' && /Lang geleden af/.test(d.getElementById('scherm-gedaan').textContent), aan() + ' ' + filter() + ' ' + open());
    vb().click(); await stil(100);
    controle('vlag uit: naar de standaard uit Instellingen (Week, alleen de laatste dag open)', !aan() && filter() === 'w' && open() === '10', aan() + ' ' + filter() + ' ' + open());
    w.eval("gedaanStand.alles = true; gedaanOpenen()"); await stil(120);
    controle('vanuit zoeken (In Gedaan): op Alles, zonder vlag', !aan() && filter() === 'alles', aan() + ' ' + filter());
    d.getElementById('tab-instellingen').click(); await stil(80);
    { const blok = d.querySelector('[data-klap="lijsten"]'); if (!blok.querySelector('.kaart') || blok.querySelector('.kaart').hidden) { const kb = blok.querySelector('.kopbalk'); (kb.querySelector('[aria-expanded]') || kb).click(); await stil(60); } }
    const kn = () => [...d.querySelectorAll('#gedaanVlag [role="radio"]')];
    controle('Instellingen: Gedaan met vlagfilter, Uit en Aan, Aan gekozen', kn().map((b) => b.textContent + (b.getAttribute('aria-checked') === 'true' ? '*' : '')).join() === 'Uit,Aan*', kn().map((b) => b.textContent).join());
    kn()[0].click(); await stil(80);
    controle('Uit gekozen en bewaard; Gedaan opent weer met de vlag uit', w.eval('gedaanVlag') === false && !(await w.__doen.kvGet('gedaanVlag')), String(await w.__doen.kvGet('gedaanVlag')));
    await gedaan();
    controle('met de instelling uit: de vlag uit, ook al volg je iets', !aan() && filter() === 'w', aan() + ' ' + filter());
    w.close();
  }

  /* 5zE6. "Laatste twee" is een bewaarde instelling: na opnieuw starten staat hij er nog. */
  if (deel('5zE6 Gedaan open: Laatste twee blijft na opnieuw starten (12 dec)')) {
    const od = onedrive('');
    const w = await startOud(od, { gedaanStandaard: 'alles', gedaanOpen: 'twee' }); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([0, 3, 9].map((n, i) => ({ actie: 'nieuw', soort: 'item', id: 'iw00' + i, velden: { naam: 'Af ' + n, klaar: dagTerug(n) } })), huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(120);
    const open = [...d.querySelectorAll('#scherm-gedaan .gedaangroep')].map((g) => (g.querySelector('.lijst') ? '1' : '0')).join('');
    controle('bewaard als Laatste twee: bij het starten gelezen; de twee laatste dagen open, de derde dicht', w.eval('gedaanOpen') === 'twee' && open === '110', w.eval('gedaanOpen') + ' ' + open);
    w.close();
  }

  /* 5zE0. Gedaan (11 dec): de knop "alles in- of uitklappen" op de bovenste dagkop, zoals in Lijsten; niet tijdens zoeken.
     En de knop Volgen staat links van de tijdfilters, met het aantal vóór de vlag. */
  if (deel('5zE0 Gedaan: alles in- of uitklappen op de bovenste kop; Volgen links van de filters (11 dec)')) {
    const od = onedrive('');
    /* Dit deel gaat over de knop: het kiest zelf Alles met alleen de laatste dag open (de standaard van de app test 5zE1). */
    const w = await startOud(od, { gedaanStandaard: 'alles', gedaanOpen: 'recent' }); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ie001', velden: { naam: 'Vandaag af', klaar: dagTerug(0) } }, { actie: 'nieuw', soort: 'item', id: 'ie002', velden: { naam: 'Gisteren af', klaar: dagTerug(1) } },
      { actie: 'nieuw', soort: 'item', id: 'ie003', velden: { naam: 'Eerder af', klaar: dagTerug(3), volg: '1' } }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(120);
    const groepen = () => [...d.querySelectorAll('#scherm-gedaan .gedaangroep')], open = () => groepen().map((g) => (g.querySelector('.lijst') ? '1' : '0')).join(''), ak = () => d.querySelectorAll('#scherm-gedaan .alleskl');
    controle('drie dagen, alleen de meest recente open; één knop alles klappen, op de bovenste kop: Alles openklappen', open() === '100' && ak().length === 1 && groepen()[0].contains(ak()[0]) && ak()[0].getAttribute('aria-label') === 'Alles openklappen', open() + ' ' + ak().length);
    ak()[0].click(); await stil(80);
    controle('een tik: alle dagen open, de knop zegt nu Alles dichtklappen', open() === '111' && ak()[0].getAttribute('aria-label') === 'Alles dichtklappen', open());
    ak()[0].click(); await stil(80);
    controle('nog een tik: alles dicht (ook de meest recente dag); de dichte bovenste kop heeft zijn lijn', open() === '000' && ak()[0].getAttribute('aria-label') === 'Alles openklappen' && /solid/.test(groepen()[0].querySelector('.kopbalk').style.borderBottom), open());
    groepen()[1].querySelector('.kopbalk').click(); await stil(80);
    controle('één dag los open: de knop blijft Alles openklappen', open() === '010' && ak()[0].getAttribute('aria-label') === 'Alles openklappen', open());
    const zoek = d.querySelector('#scherm-gedaan input[type="search"], #gedaanZoek'); zoek.value = 'af'; zoek.dispatchEvent(new w.Event('input')); await stil(120);
    controle('tijdens zoeken: alles open en geen knop', open() === '111' && ak().length === 0, open() + ' ' + ak().length);
    zoek.value = ''; zoek.dispatchEvent(new w.Event('input')); await stil(120);
    const fl = [...d.querySelectorAll('#scherm-gedaan .wdkop .gedaanfilter')], vb = d.querySelector('#scherm-gedaan .gedaanvolg');
    controle('de knop Volgen (12 dec): direct rechts van het doosje met zijn aantal, niet bij de filters rechts; eerst de vlag, dan het aantal', fl[0] === vb && !vb.closest('.gedaanfilters') && vb.parentElement.previousElementSibling.classList.contains('gedaantal') && vb.lastElementChild.className === 'n' && vb.lastElementChild.textContent === '1' && !!vb.querySelector('svg + .n'), fl.map((b) => b.className).join('|'));
    w.close();
  }

  /* 5zDX. Volgen (11 dec): een gedaan item dat je nog in de gaten houdt. "Afronden en volgen" in het menu van een open
     regel; in Gedaan een vlag achter de naam, een filter met het aantal, aan/uit in het leesvenster en in het menu; weer
     open = niet meer volgen. */
  if (deel('5zDX volgen: afronden en volgen, vlag en filter in Gedaan (11 dec)')) {
    const od = onedrive('');
    const w = await startOud(od); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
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
    controle('filterknop Volgen: uit, met het aantal (2)', !!vb() && vb().getAttribute('aria-pressed') === 'false' && /, 2$/.test(vb().getAttribute('aria-label')) && vb().querySelector('.n').textContent === '2', vb() && vb().getAttribute('aria-label'));
    vb().click(); await stil(80);
    controle('filter aan: alleen wat je volgt', vb().getAttribute('aria-pressed') === 'true' && !!rij('ix001') && !rij('ix002') && !rij('ix004'));
    vb().click(); await stil(80);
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

  /* 5zEL. Maandkoppen in Gedaan (13 dec): bij Alles en 3 mnd, als er meer dan één maand staat, een kop per maand boven
     de dagen; de meest recente open, oudere dicht; met de vlag aan en bij zoeken alles open; het jaar erbij als het niet dit
     jaar is; alles klappen gaat ook over de maanden. */
  if (deel('5zEL maandkoppen in Gedaan (13 dec)')) {
    const od = onedrive('');
    const w = await start(od, { gedaanStandaard: 'alles', gedaanOpen: 'alles' }); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, nu = new Date(), p2 = (x) => String(x).padStart(2, '0');
    const op = (maandenTerug, dag) => { const x = new Date(nu.getFullYear(), nu.getMonth() - maandenTerug, dag); return x.getFullYear() + '-' + p2(x.getMonth() + 1) + '-' + p2(x.getDate()) + 'T10:00'; };
    const vandaagT = op(0, nu.getDate());
    w.__doen.handelen(w.__doen.metDoel([['im1', 'Af nu', vandaagT], ['im2', 'Af vorige a', op(1, 15)], ['im3', 'Af vorige b', op(1, 4)], ['im4', 'Af twee terug', op(2, 10)], ['im5', 'Af lang geleden', op(13, 10)]].map(([id, naam, klaar]) => ({ actie: 'nieuw', soort: 'item', id, velden: { naam, klaar } })), huis)); await stil(80);
    w.eval('archiefBewaren = "m12"');
    d.getElementById('tab-gedaan').click(); await stil(150);
    const vorm = () => [...d.querySelectorAll('#scherm-gedaan .gedaanlijst > section')].map((g) => (g.classList.contains('gedaanmaand') ? 'M' + (g.querySelector('.kopbalk').getAttribute('aria-expanded') === 'true' || (g.querySelector('[aria-expanded]') || { getAttribute: () => '' }).getAttribute('aria-expanded') === 'true' ? '+' : '-') + g.querySelector('.tal').textContent : 'D' + g.querySelectorAll('.gedaanrij').length)).join(' ');
    const koppen = () => [...d.querySelectorAll('#scherm-gedaan .gedaanmaand .kopnaam')].map((x) => x.textContent);
    const zet = async (f) => { w.eval('gedaanStand.filter = ' + JSON.stringify(f) + '; gedaanStand.volg = false; tekenLog()'); await stil(100); };
    const namen = () => [...d.querySelectorAll('#scherm-gedaan .gedaanrij .nm')].map((x) => x.textContent).join();
    await zet('alles');
    controle('Alles over vier maanden: een kop per maand met het aantal; de meest recente open (met zijn dag), de oudere dicht (geen regels)', vorm() === 'M+1 D1 M-2 M-1 M-1' && namen() === 'Af nu', vorm() + ' | ' + namen());
    controle('de maand voluit met een hoofdletter; het jaar erbij als het niet dit jaar is', koppen().length === 4 && koppen()[0].toLowerCase() === w.eval('MAANDEN_LANG[new Date().getMonth()]') && /^[A-Z][a-z]+$/.test(koppen()[0]) && /^[A-Z][a-z]+ '\d\d$/.test(koppen()[3]) && koppen().every((k) => /^[A-Z][a-z]+( '\d\d)?$/.test(k)), koppen().join(' | '));
    { const kop = d.querySelectorAll('#scherm-gedaan .gedaanmaand')[1]; (kop.querySelector('button[aria-expanded]') || kop.querySelector('.kopbalk')).click(); await stil(100); }
    controle('een tik op een dichte maand: open, met zijn dagen eronder (de andere maanden blijven zoals ze waren)', vorm() === 'M+1 D1 M+2 D1 D1 M-1 M-1' && namen() === 'Af nu,Af vorige a,Af vorige b', vorm() + ' | ' + namen());
    { const kop = d.querySelectorAll('#scherm-gedaan .gedaanmaand')[1]; (kop.querySelector('button[aria-expanded]') || kop.querySelector('.kopbalk')).click(); await stil(100); }
    controle('nog een tik: weer dicht', vorm() === 'M+1 D1 M-2 M-1 M-1', vorm());
    { const k = d.querySelector('#scherm-gedaan .gedaanmaand .alleskl'); const heeft = !!k && k.getAttribute('aria-label') === 'Alles openklappen'; if (k) k.click(); await stil(120);
      const open = vorm(); const k2 = d.querySelector('#scherm-gedaan .gedaanmaand .alleskl'); const lab2 = k2 ? k2.getAttribute('aria-label') : ''; if (k2) k2.click(); await stil(120);
      controle('alles klappen staat op de bovenste (maand)kop en gaat over maanden en dagen: alles open, en weer alles dicht', heeft && open === 'M+1 D1 M+2 D1 D1 M+1 D1 M+1 D1' && lab2 === 'Alles dichtklappen' && vorm() === 'M-1 M-2 M-1 M-1', open + ' / ' + vorm());
      w.eval('gedaanAnders().clear(); tekenLog()'); await stil(80); }
    await zet('k');
    controle('3 mnd: ook maandkoppen (drie maanden, de oudste regel valt buiten het filter)', /^M\+1 D1 M-2( M-1)?$/.test(vorm()), vorm());
    await zet('w');
    controle('Week: geen maandkoppen', !d.querySelector('#scherm-gedaan .gedaanmaand') && /^D1/.test(vorm()), vorm());
    await zet('m');
    controle('Maand: geen maandkoppen, ook al loopt die periode over twee kalendermaanden', !d.querySelector('#scherm-gedaan .gedaanmaand'), vorm());
    await zet('alles');
    { const vak = d.getElementById('gedaanZoek'); vak.value = 'af'; vak.dispatchEvent(new w.Event('input')); await stil(200);
      controle('zoeken: alle maanden open, alles gevonden', vorm() === 'M+1 D1 M+2 D1 D1 M+1 D1 M+1 D1', vorm());
      vak.value = ''; vak.dispatchEvent(new w.Event('input')); await stil(200); }
    w.__doen.handelen(w.__doen.metDoel(['im2', 'im4'].map((id) => ({ actie: 'zet', soort: 'item', id, veld: 'volg', oud: '', nieuw: '1' })), huis)); await stil(60);
    w.eval('gedaanStand.filter = "alles"; gedaanStand.volg = true; tekenLog()'); await stil(120);
    controle('met de vlag aan: alle maanden open (twee gevolgde regels in twee oudere maanden, allebei te zien)', vorm() === 'M+1 D1 M+1 D1' && namen() === 'Af vorige a,Af twee terug', vorm() + ' | ' + namen());
    w.eval('gedaanStand.volg = false; tekenLog()'); await stil(100);
    w.close();
    { const od1 = onedrive(''); const w1 = await start(od1, { gedaanStandaard: 'alles', gedaanOpen: 'alles' }); await rust(1200); const d1 = w1.document;
      d1.getElementById('kopMap').click(); await stil(30); { const v = d1.getElementById('mapTekst'); v.value = 'Werk'; v.dispatchEvent(new w1.Event('input')); d1.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w1, d1, 'Werk'); }
      w1.__doen.handelen(w1.__doen.metDoel([['in1', 'Een', vandaagT], ['in2', 'Twee', vandaagT]].map(([id, naam, klaar]) => ({ actie: 'nieuw', soort: 'item', id, velden: { naam, klaar } })), w1.__doen.gekozen)); await stil(80);
      d1.getElementById('tab-gedaan').click(); await stil(150);
      controle('alles in één maand: geen maandkop', !d1.querySelector('#scherm-gedaan .gedaanmaand') && d1.querySelectorAll('#scherm-gedaan .gedaanrij').length === 2);
      w1.close(); }
  }
  /* 5zEM. Archief opruimen (13 dec): een eenmalige actie in Instellingen voor de gekozen map: kiezen hoe oud, het
     aantal zien, bevestigen. Alleen gearchiveerde regels; een gedaan item (nog terug te zetten, of gevolgd) blijft. */
  if (deel('5zEM archief opruimen (13 dec)')) {
    const od = onedrive('');
    const w = await start(od, { gedaanStandaard: 'alles', gedaanOpen: 'alles' }); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, nu = new Date(), p2 = (x) => String(x).padStart(2, '0');
    const terug = (dagen) => { const x = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - dagen); return x.getFullYear() + '-' + p2(x.getMonth() + 1) + '-' + p2(x.getDate()) + 'T10:00'; };
    w.__doen.handelen(w.__doen.metDoel([['ra001', 'Tien dagen', 10], ['ra002', 'Twee maanden', 62], ['ra003', 'Zeven maanden', 215], ['ra004', 'Veertien maanden', 430]].map(([id, naam, dagen]) => ({ actie: 'archief', soort: 'archief', id, naam, tijd: terug(dagen) }))
      .concat([{ actie: 'nieuw', soort: 'item', id: 'ig001', velden: { naam: 'Gevolgd item', klaar: terug(250), volg: '1' } }]), huis)); await stil(80);
    const arch = () => Array.from(w.__doen.modelVan(huis).archief.values()).map((x) => x.naam).sort().join();
    d.getElementById('tab-instellingen').click(); await stil(100);
    const knop = d.getElementById('archiefOpruimen'), tal = () => d.getElementById('archiefStatus').textContent;
    controle('Instellingen: onder Gedaan bijhouden het aantal bijgehouden regels van de gekozen map met het maximum (het gedane item telt niet mee); Archief opruimen zonder getal', !!knop && knop.textContent.trim() === 'Archief opruimen' && tal() === 'Huis: 4 van ' + w.eval('archiefBewaren(centraalModel)') && d.getElementById('archiefStatus').closest('.rij').contains(d.getElementById('archiefBewaren')) && !knop.disabled, tal() + ' | ' + knop.textContent.trim());
    knop.click(); await stil(60);
    const opties = () => [...d.querySelectorAll('#keuze .opties button')].map((b) => b.textContent.trim());
    controle('het venster noemt de map en biedt de grenzen met het aantal dat weggaat', /Archief opruimen: Huis/.test(d.getElementById('keuze').getAttribute('aria-label') || d.getElementById('keuze').textContent) && opties().join('|') === 'Ouder dan 1 maand (3)|Ouder dan 3 maanden (2)|Ouder dan 6 maanden (2)|Ouder dan 1 jaar (1)|Alles (4)', opties().join('|'));
    [...d.querySelectorAll('#keuze .opties button')].find((b) => /6 maanden/.test(b.textContent)).click(); await stil(60);
    const vraag = (d.getElementById('keuze') || { getAttribute: () => '' }).getAttribute('aria-label') || '';
    controle('de bevestiging noemt de map, het aantal en de grens; er is nog niets weg', vraag === 'Archief van Huis: 2 regels ouder dan 6 maanden verwijderen?' && arch() === 'Tien dagen,Twee maanden,Veertien maanden,Zeven maanden', vraag);
    d.querySelector('#keuze .bewerkknoppen .knop:last-child').click(); await stil(100);
    controle('bevestigd: de twee oudste regels zijn weg, de rest staat er nog; het gedane, gevolgde item blijft; het getal is bijgewerkt en er blijft geen melding staan', arch() === 'Tien dagen,Twee maanden' && !!w.__doen.modelVan(huis).items.get('ig001') && /^Huis: 2 van /.test(tal()) && !d.getElementById('keuze') && !d.getElementById('m-klembord'), arch() + ' ' + tal());
    knop.click(); await stil(60);
    controle('opnieuw: alleen de grenzen die nog iets wegnemen', opties().join('|') === 'Ouder dan 1 maand (1)|Alles (2)', opties().join('|'));
    [...d.querySelectorAll('#keuze .opties button')].find((b) => /^Alles/.test(b.textContent.trim())).click(); await stil(60);
    { const v2 = d.getElementById('keuze').getAttribute('aria-label') || ''; [...d.querySelectorAll('#keuze .bewerkknoppen .knop')][0].click(); await stil(80);
      controle('Alles: "2 regels verwijderen?"; Nee laat alles staan', v2 === 'Archief van Huis: 2 regels verwijderen?' && arch() === 'Tien dagen,Twee maanden', v2); }
    knop.click(); await stil(60); [...d.querySelectorAll('#keuze .opties button')].find((b) => /^Alles/.test(b.textContent.trim())).click(); await stil(60); d.querySelector('#keuze .bewerkknoppen .knop:last-child').click(); await stil(100);
    controle('Alles bevestigd: het archief is leeg ("Huis: 0 van …"), de knop is uit', arch() === '' && /^Huis: 0 van /.test(tal()) && knop.disabled === true, arch() + '|' + tal());
    { const oud = w.eval("instelling(centraalModel, 'archief', 'bewaren')"); await w.__doen.handelen([{ actie: 'instelling', naam: 'archief', veld: 'bewaren', oud, nieuw: '0' }]); w.eval('tekenInstellingen()'); await stil(80);
      controle('Gedaan bijhouden op Uit: geen statusregel', tal() === '', tal());
      await w.__doen.handelen([{ actie: 'instelling', naam: 'archief', veld: 'bewaren', oud: '0', nieuw: oud }]); await stil(40); }
    await rust(2500);
    { const bestand = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst);
      controle('na synchroniseren staat het archief ook in OneDrive leeg, het item staat er nog', Object.keys(bestand.archief || {}).length === 0 && !!bestand.items.ig001, Object.keys(bestand.archief || {}).join()); }
    w.close();
  }

  /* 5zFA. Taglijstje, stap 3 van de review (14 dec): de instelling Taglijstje (bij de regel of onderaan), het vak wijst
     voor een schermlezer naar het lijstje, en het lijstje komt ook op met de pijltjes in een tag. De plek zelf meet de
     opmaaktest (jsdom kent geen opmaak). */
  if (deel('5zFA taglijstje: instelling, schermlezer, pijltjes in een tag (14 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'tf001', velden: { naam: 'Heg', notitie: 'iets #werk' } }, { actie: 'nieuw', soort: 'item', id: 'tf002', velden: { naam: 'Gras' } }], huis)); await stil(80);
    /* De instelling. */
    d.getElementById('tab-instellingen').click(); await stil(60);
    for (const bl of d.querySelectorAll('#scherm-instellingen .blok')) if (bl.querySelector('.kaart[hidden]')) bl.querySelector('.kopbalk').click();
    await stil(40);
    const keuzes = () => [...d.querySelectorAll('#tagStandKeuze [role="radio"]')].map((b) => b.textContent + (b.getAttribute('aria-checked') === 'true' ? '*' : ''));
    controle('Instellingen › Notities: Taglijstje, Bij de regel (standaard) of Onderaan', keuzes().join() === 'Bij de regel*,Onderaan' && !!d.getElementById('tagStandKeuze').closest('[data-klap="notities"]'), keuzes().join());
    [...d.querySelectorAll('#tagStandKeuze [role="radio"]')][1].click(); await stil(40);
    controle('Onderaan gekozen: de stand is de strook', w.eval('tagStrook') === true && keuzes().join() === 'Bij de regel,Onderaan*');
    controle('per apparaat bewaard (KEUZES)', w.eval('KEUZES.tagStand.waarde()') === 'strook');
    [...d.querySelectorAll('#tagStandKeuze [role="radio"]')][0].click(); await stil(40);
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

  /* 5zFG. Selecteren in Gedaan (14 dec): Selecteren in het menu, hokjes, een dag, Alles/Geen, Shift+klik, verwijderen als
     één wijziging met Ongedaan maken, en stoppen (kruisje, Escape, ander tabblad, andere map). */
  if (deel('5zFG selecteren in Gedaan: meer tegelijk verwijderen (14 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, nu = new Date(), t = (dg, u) => { const x = new Date(nu); x.setDate(x.getDate() - dg); x.setHours(u, 10, 0, 0); return w.__doen.tijdstipTekst(x); };
    w.__doen.handelen(w.__doen.metDoel([
      { actie: 'nieuw', soort: 'item', id: 'ks001', velden: { naam: 'Een', klaar: t(0, 11) } }, { actie: 'nieuw', soort: 'item', id: 'ks002', velden: { naam: 'Twee', klaar: t(0, 10) } },
      { actie: 'nieuw', soort: 'item', id: 'ks003', velden: { naam: 'Drie', klaar: t(0, 9) } }, { actie: 'nieuw', soort: 'item', id: 'ks004', velden: { naam: 'Vier', klaar: t(1, 9) } },
      { actie: 'nieuw', soort: 'item', id: 'ks005', velden: { naam: 'Vijf', klaar: t(1, 8) } },
      { actie: 'archief', soort: 'archief', id: 'kr001', naam: 'Oud een', tijd: '2026-03-05T10:00' }, { actie: 'archief', soort: 'archief', id: 'kr002', naam: 'Oud twee', tijd: '2026-03-04T10:00' }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(60); w.eval("gedaanStand.filter = 'alles'; gedaanStand.filters(); tekenLog()"); await stil(40);
    const rij = (id) => d.querySelector('#gedaanScherm .gedaanrij[data-id="' + id + '"]'), kop = () => d.querySelector('#gedaanScherm .wdkop'), sb = () => d.querySelector('#gedaanScherm .selbalk');
    const tal = () => sb().querySelector('.seltal').textContent, kies = () => [...(w.eval('gedaanStand.kies') || [])].map((k) => k.split(':')[1]).sort().join();
    const it = (id) => w.__doen.modelVan(huis).items.get(id), ar = (id) => w.__doen.modelVan(huis).archief.get(id);
    { const act = w.eval('veegActies')(rij('ks002')), ks = w.eval('rijMenuKeuzes')(act).map((k) => k[3]);
      controle('menu van een regel in Gedaan: Selecteren, vlak boven Verwijderen (dat blijft de laatste)', !!act.kies && act.kies.naam === 'Selecteren' && ks[ks.length - 1] === 'weg' && ks[ks.length - 2] === 'kies', ks.join());
      controle('buiten de selectiestand geen balk; de filters staan er', sb().hidden && !kop().classList.contains('kiest'));
      act.kies.doe(); await stil(30); }
    controle('Selecteren: de balk in de kop (kruisje, aantal, Alles, prullenbak), de regel van het menu gekozen; elke regel een hokje', !sb().hidden && kop().classList.contains('kiest') && tal() === '1 geselecteerd' && sb().querySelector('.selalles').textContent === 'Alles' && rij('ks002').getAttribute('aria-pressed') === 'true' && rij('ks001').getAttribute('aria-pressed') === 'false' && d.querySelectorAll('#gedaanScherm .gedaanrij .selhok svg').length === d.querySelectorAll('#gedaanScherm .gedaanrij').length && d.activeElement === sb().querySelector('.selstop'), tal());
    controle('tijdens selecteren: geen vegen, menu of knoppen bij de muis', Object.keys(w.eval('veegActies')(rij('ks001'))).length === 0);
    rij('ks003').click(); await stil(10); rij('ks002').click(); await stil(10);
    controle('een tik op een regel vinkt aan en weer uit (geen venster)', kies() === 'ks003' && !d.querySelector('#keuze'), kies());
    rij('ks005').dispatchEvent(new w.MouseEvent('click', { bubbles: true, shiftKey: true })); await stil(10);
    controle('Shift+klik: alles tussen de laatst aangevinkte en deze regel', kies() === 'ks003,ks004,ks005', kies());
    { const dk = (n) => d.querySelectorAll('#gedaanScherm .dagkies')[n];
      controle('de dagkop: half gekozen = een streepje (mixed), helemaal = aan', dk(0).getAttribute('aria-pressed') === 'mixed' && dk(1).getAttribute('aria-pressed') === 'true', dk(0).getAttribute('aria-pressed') + ' ' + dk(1).getAttribute('aria-pressed'));
      dk(0).click(); await stil(10); const a = kies(); dk(0).click(); await stil(10);
      controle('een tik op het hokje van een dag kiest de hele dag, nog een tik haalt hem eraf', a === 'ks001,ks002,ks003,ks004,ks005' && kies() === 'ks004,ks005', a + ' / ' + kies()); }
    sb().querySelector('.selalles').click(); await stil(10);
    controle('Alles: alles in het filter, ook wat dicht staat (het archief); de knop heet dan Geen', kies() === 'kr001,kr002,ks001,ks002,ks003,ks004,ks005' && sb().querySelector('.selalles').textContent === 'Geen' && tal() === '7 geselecteerd', kies());
    sb().querySelector('.selalles').click(); await stil(10);
    controle('Geen: niets gekozen, de prullenbak uit', kies() === '' && sb().querySelector('.selweg').disabled && tal() === '0 geselecteerd');
    sb().querySelector('.selalles').click(); { const z = d.getElementById('gedaanZoek'); z.value = 'oud'; z.dispatchEvent(new w.Event('input')); await stil(60); }
    controle('zoeken houdt alleen wat in beeld blijft (punt 6 A)', kies() === 'kr001,kr002' && tal() === '2 geselecteerd', kies());
    { const z = d.getElementById('gedaanZoek'); z.value = ''; z.dispatchEvent(new w.Event('input')); await stil(60); }
    rij('ks001').click(); await stil(10);
    sb().querySelector('.selweg').click(); await stil(60);
    const mld = [...d.querySelectorAll('#meldingen .melding, #meldingen')].map((m) => m.textContent).join(' ');
    controle('verwijderen: meteen (geen vraag), gedaan item en archiefregels samen; de selectiestand stopt; "3 items verwijderd."', !it('ks001') && !ar('kr001') && !ar('kr002') && !!it('ks002') && !w.eval('gedaanStand.kies') && sb().hidden && /3 items verwijderd\./.test(mld) && !d.querySelector('#keuze'), mld);
    { const o = [...d.querySelectorAll('#meldingen button')].find((b) => /Ongedaan/.test(b.textContent)); o.click(); await stil(60); }
    controle('Ongedaan maken zet alles in één keer terug', !!it('ks001') && !!ar('kr001') && !!ar('kr002') && !!it('ks001').klaar);
    const start2 = async () => { w.eval('veegActies')(rij('ks001')).kies.doe(); await stil(20); return !!w.eval('gedaanStand.kies'); };
    { const a = await start2(); sb().querySelector('.selstop').click(); await stil(20);
      const b = await start2(); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20); const na = !w.eval('gedaanStand.kies');
      controle('stoppen: het kruisje en Escape (de laag)', a && b && na && sb().hidden && !d.querySelector('#gedaanScherm .selhok'), [a, b, na].join()); }
    { await start2(); d.getElementById('tab-doen').click(); await stil(30); const laag = !w.eval('menuLaag.kies'); d.getElementById('tab-gedaan').click(); await stil(60);
      const tab = laag && !w.eval('gedaanStand.kies') && sb().hidden;
      await start2(); w.eval("gedaanStand.kiesB = 'anders'; tekenLog()"); await stil(20);
      controle('stoppen: een ander tabblad (ook de stap voor de terugknop is weg), en een andere map', tab && !w.eval('gedaanStand.kies') && sb().hidden && !kop().classList.contains('kiest'), String(tab)); }
    { /* 15 dec: Ctrl+A en Delete; vanaf 25 tegelijk blijft de melding staan (geen aftellen) tot een tik of toets elders. */
      w.__doen.handelen(Array.from({ length: 26 }, (_, i) => ({ actie: 'archief', soort: 'archief', id: 'kv' + String(i).padStart(3, '0'), naam: 'Veel ' + i, tijd: '2026-02-10T10:00' }))); await stil(60);
      w.eval("gedaanStand.filter = 'alles'; tekenLog()"); await stil(30); await start2();
      const toets = (key, o) => d.dispatchEvent(new w.KeyboardEvent('keydown', Object.assign({ key, bubbles: true, cancelable: true }, o || {})));
      toets('a', { ctrlKey: true }); await stil(10); const n = w.eval('gedaanStand.kies.size'), totaal = w.eval('gedaanStand.zicht.length');
      const z = d.getElementById('gedaanZoek'); z.focus(); toets('Delete'); await stil(20); const inVak = !!w.eval('gedaanStand.kies') && !!it('ks001'); z.blur();
      toets('Delete'); await stil(60);
      const mel = () => [...d.querySelectorAll('#meldingen > *')].find((m) => /items verwijderd/.test(m.textContent));
      const m0 = mel(), zonderAftel = !!m0 && !m0.querySelector('.aftel') && !!m0.querySelector('.vinkknop');
      m0.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); await stil(10); const blijft = !!mel();
      controle('Ctrl+A kiest alles, Delete verwijdert (niet vanuit een tekstveld); bij 25 of meer de melding zonder aftellen, met het vinkje; een tik in de melding houdt hem', n === totaal && n >= 25 && inVak && !it('ks001') && !ar('kv000') && zonderAftel && blijft, [n, totaal, inVak, zonderAftel, blijft].join());
      mel().querySelector('button').click(); await stil(60); const terug = !!it('ks001') && !!ar('kv025');
      await start2(); toets('a', { ctrlKey: true }); toets('Delete'); await stil(60); const m1 = !!mel();
      d.body.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); await stil(10);
      controle('Ongedaan maken zet alles terug; een tik elders haalt de blijvende melding weg', terug && m1 && !mel(), [terug, m1].join());
      w.__doen.handelen([]); }
    w.close();
  }

};
