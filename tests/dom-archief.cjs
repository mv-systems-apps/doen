'use strict';
/* DOM-tests: Gedaan en Archief. Draaien via doen-dom.cjs (DEEL=<nummer of woord> werkt zoals altijd). */
const { html, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, kiesMapNaam, J, R, FORMAAT, archiefOpen } = require('./hulp-dom.cjs');

module.exports = async () => {

  if (deel('5zAE Archief en Gedaan: namen in Lijsten en Instellingen (1 dec; 2 dec zonder de oude wachtrij)')) {
    const odA = onedrive('actie;Schilder bellen\n');
    const wA = await start(odA);
    await rust(2500);
    wA.document.getElementById('tab-doen').click(); await stil(30);
    controle('Archief is het derde tabblad (4 dec); de regel Archief onderaan Lijsten blijft ook', wA.document.querySelectorAll('nav button')[2].id === 'tab-archief' && wA.document.getElementById('tab-archief').getAttribute('aria-label') === 'Archief' && [...wA.document.querySelectorAll('#doenLijst .archiefregel')].some((k) => /^Archief/.test(k.textContent.trim())));
    wA.document.getElementById('tab-instellingen').click(); await stil(30);
    controle('Instellingen: Archief bijhouden (1 dec) en Gedaan naar Archief na', wA.document.getElementById('archiefLabel').textContent === 'Archief bijhouden' && wA.document.getElementById('gedaanLabel').textContent === 'Gedaan naar Archief na');
  }

  if (deel('5zAL zoeken met / telt ook Archief (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.__doen.gekozen; };
    const club = await maak('Club');
    w.eval("handelen(metDoel([{ actie: 'nieuw', soort: 'item', id: 'i8001', velden: { naam: 'Kas bijwerken' } }, { actie: 'nieuw', soort: 'item', id: 'i8002', velden: { naam: 'Kascontrole plannen', klaar: '2026-11-01T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'i8003', velden: { naam: 'Kaskraam', klaar: '2026-11-02T10:00' } }], '" + club + "')); afgeleid(); gedaanNaarArchief(acties.filter((a) => !a.open))"); await rust(2600);
    const huis = await maak('Huis');
    (w.__doen.lijstenStand.filter = 'nu', w.__doen.tekenLijsten());
    const v = d.getElementById('doenTekst'); v.focus(); v.value = '/kas'; v.dispatchEvent(new w.Event('input')); await rust(800);
    const sec = d.querySelector('#doenLijst [data-blok="zoek:' + club + '"]');
    const za = sec && sec.querySelector('.zoekarchief');
    controle('zoeken met /: in de map Club de open treffer en onderaan "In Archief 2"', !!sec && sec.querySelectorAll('.zoekrij').length === 1 && !!za && za.querySelector('.label').textContent === 'In Archief' && za.querySelector('.waarde').textContent === '2', sec ? sec.textContent : 'geen sectie');
    za.querySelector('button').click(); await stil(60);
    controle('tik: Archief van Club open, op Alles, met de zoektekst; beide regels zichtbaar', w.__doen.gekozen === club && w.eval('logStand.open') === 'archief' && w.eval('logStand.filter') === 'alles' && d.getElementById('logZoek').value === 'kas' && d.querySelectorAll('#archiefScherm .logrij').length === 2);
    w.__doen.logSluiten(); v.value = '/kaskraam'; v.dispatchEvent(new w.Event('input')); await rust(400);
    controle('alleen in Archief gevonden: de map met alleen de archiefregel, geen "Niets gevonden"', !!d.querySelector('#doenLijst [data-blok="zoek:' + club + '"] .zoekarchief') && !/Niets gevonden/.test(d.getElementById('doenLijst').textContent));
    w.close();
  }

  /* 5zC5. Review techniek punt 10: de vaste koppen (vasteKop) hebben icoon, naam en aantal. */
  if (deel('5zC5 vaste koppen: icoon, naam en aantal (5 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.__doen.gekozen; };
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
    d.getElementById('tab-archief').click(); await stil(60);
    const lf = [...d.querySelectorAll('.logfilter')], lgek = lf.find((b) => b.getAttribute('aria-checked') === 'true');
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
    const wH2 = await start(odH); await rust(800); const dH2 = wH2.document;
    dH2.getElementById('tab-doen').click(); await stil(30);
    (wH2.__doen.lijstenStand.filter = 'alles', wH2.__doen.tekenLijsten());
    const rondje = (n) => [...dH2.querySelectorAll('#doenLijst .actierij')].find((r) => r.textContent.includes(n)).querySelector('.rondje');
    rondje('Afval').click(); rondje('Bellen').click(); await slaap(1700); await rust(2600);
    const tA = R(odH.bestanden['doen.json'].tekst);
    controle('afvinken: nog niet in Archief (1 dec), wel in Gedaan', !/^archief;/m.test(tA) && /Gedaan\s*2/.test(dH2.getElementById('gedaan').textContent), tA);
    controle('Gedaan: archiefknop (geen prullenbak) met aria Gedaan naar Archief', dH2.getElementById('gedaanNaarArchief').getAttribute('aria-label') === 'Gedaan naar Archief' && !dH2.querySelector('#gedaanNaarArchief .prul'));
    dH2.getElementById('gedaanNaarArchief').click(); await stil(30); await rust(2600);
    const tH = R(odH.bestanden['doen.json'].tekst);
    controle('historie: archiefknop zet gedaan (ook herhalend) in Archief, met datum, herhaal en notitie; acties weg', (tH.match(/^archief;(Afval|Bellen);tijd=\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/gm) || []).length === 2
      && /^archief;Afval;.*herhaal=week/m.test(tH) && /^archief;Bellen;.*notitie=Na tienen/m.test(tH) && !/^actie;Bellen/m.test(tH) && !dH2.getElementById('gedaan')
      && [...dH2.querySelectorAll('.melding')].some((m) => /2 acties naar Archief/.test(m.textContent)), tH);
    const kop = [...dH2.querySelectorAll('#doenLijst .archiefregel')].find((k) => /Archief/.test(k.textContent));
    controle('historie: regel onderaan Lijsten met het aantal (naast het tabblad)', !!kop && /2/.test(kop.textContent));
    kop.querySelector('button').click(); await stil(50); await archiefOpen(dH2);
    controle('de regel opent het tabblad Archief', !dH2.getElementById('scherm-archief').hidden && dH2.getElementById('tab-archief').getAttribute('aria-current') === 'page');
    const hs = dH2.getElementById('archiefScherm');
    controle('historie: zonder tijdstip', !dH2.querySelector('#archiefScherm .logrij .tijd'));
    controle('historie: scherm met de regels, zoekbalk onderaan, Doen-balk weg', !hs.hidden && hs.querySelectorAll('.logrij').length === 2 && !dH2.getElementById('balk-log').hidden && dH2.getElementById('balk-doen').hidden);
    [...hs.querySelectorAll('.logrij')].find((r) => /Bellen/.test(r.textContent)).click(); await stil(20);
    const vH = dH2.getElementById('keuze');
    controle('historie: tik op een regel: velden Actie, Datum, Tijd (geen winkel); onderin prullenbak, Opnieuw (icoon), Opslaan (28 nov)', !!vH && vH.querySelector('#lzNaam').value === 'Bellen' && vH.querySelector('#lzDatum').value === wH2.__doen.datumTekst(new Date()) && /^\d\d:\d\d$/.test(vH.querySelector('#lzTijd').value) && !vH.querySelector('#lzWinkel')
      && vH.querySelector('.bewerkknoppen').firstElementChild.classList.contains('prul') && vH.querySelector('.opnknop').getAttribute('aria-label') === 'Opnieuw' && vH.querySelector('#lzOpslaan').textContent === 'Opslaan', vH && vH.innerHTML.slice(0, 200));
    vH.querySelector('.bewerkknoppen .opnknop').click(); await stil(30);
    const bellen = () => wH2.__doen.acties.find((a) => a.naam === 'Bellen');
    controle('historie: Opnieuw na archiveren: nieuwe actie met de notitie, zonder datum; de regel blijft; melding met Ongedaan maken', !!bellen() && bellen().open && bellen().datum === '' && wH2.__doen.huidigModel().items.get(wH2.__doen.acties.find((a) => a.naam === 'Bellen').id).notitie === 'Na tienen'
      && hs.querySelectorAll('.logrij').length === 2 && [...dH2.querySelectorAll('.melding')].some((m) => /Bellen staat weer open/.test(m.textContent) && /Ongedaan maken/.test(m.textContent)));
    [...[...dH2.querySelectorAll('.melding')].find((m) => /staat weer open/.test(m.textContent)).querySelectorAll('button')].find((b) => /Ongedaan maken/.test(b.textContent)).click(); await stil(30);
    controle('historie: Ongedaan maken: nieuwe actie weer weg', !bellen());
    wH2.eval("logOpnieuw('archief', Array.from(centraalModel.archief.values()).find((x) => x.naam === 'Afval').id)"); await stil(20);
    controle('historie: Opnieuw bij een (herhalende) actie die al open staat: alleen zeggen', /Afval staat al open/.test((dH2.getElementById('m-opnieuw') || {}).textContent || ''));
    [...hs.querySelectorAll('.logrij')].find((r) => /Bellen/.test(r.textContent)).click(); await stil(20);
    dH2.querySelector('#keuze .bewerkknoppen .prul').click(); await rust(2600);
    controle('historie: prullenbak: regel weg bij allebei, met Ongedaan maken', !/^archief;Bellen/m.test(R(odH.bestanden['doen.json'].tekst)) && /^archief;Afval/m.test(R(odH.bestanden['doen.json'].tekst)) && hs.querySelectorAll('.logrij').length === 1 && [...dH2.querySelectorAll('.melding')].some((m) => /Bellen verwijderd/.test(m.textContent)));
    dH2.getElementById('tab-doen').click(); await stil(30);
    controle('historie: naar Lijsten, balken goed', dH2.getElementById('scherm-archief').hidden && !dH2.getElementById('balk-doen').hidden && dH2.getElementById('balk-log').hidden);
    wH2.close();
  }
  if (deel('5z9g terugzetten uit Gedaan (Archief pas bij archiveren, 1 dec)')) {
    const od = onedrive('actie;Bellen\nactie;Mailen\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const rij = (n) => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === n);
    for (const n of ['Bellen', 'Mailen']) { rij(n).querySelector('.rondje').click(); await slaap(1700); }
    controle('twee keer afgevinkt: nog niets in Archief (pas bij archiveren, 1 dec)', w.__doen.model.archief.size === 0);
    (w.__doen.lijstenStand.dicht.delete('gedaan'), w.__doen.tekenLijsten()); await stil(20);
    d.querySelector('#gedaan .actierij[data-id="' + w.__doen.acties.find((a) => a.naam === 'Bellen').id + '"] .rondje').click(); await stil(30);
    controle('tik in Gedaan: Bellen weer open; Archief leeg', w.__doen.acties.find((a) => a.naam === 'Bellen').open && w.__doen.model.archief.size === 0);
    const v = d.getElementById('doenTekst'); v.value = 'Mailen'; v.dispatchEvent(new w.Event('input')); d.defaultView.__doen.actieToevoegen(); await stil(30);
    controle('opnieuw intypen: een open Mailen', w.__doen.acties.some((a) => a.naam === 'Mailen' && a.open));
    w.close();
    /* Een regel in Archief van vóór 1 dec (toen kwam afvinken meteen in Archief): terugzetten haalt hem weg. */
    const t = new Date(Date.now() - 864e5).toISOString().slice(0, 16);
    const od2 = onedrive('actie;Schuur;klaar=' + t + '\narchief;Schuur;tijd=' + t + '\n');
    const w2 = await start(od2); await rust(1500); const d2 = w2.document;
    (w2.__doen.lijstenStand.filter = 'alles', w2.__doen.lijstenStand.dicht.delete('gedaan'), w2.__doen.tekenLijsten()); await stil(20);
    d2.querySelector('#gedaan .actierij .rondje').click(); await stil(30);
    controle('oude Archief-regel (van vóór 1 dec): terugzetten uit Gedaan haalt hem weg', w2.__doen.acties.find((a) => a.naam === 'Schuur').open && w2.__doen.model.archief.size === 0, w2.__doen.model.archief.size + '');
    w2.close();
  }
  if (deel('5zAJ Archief: dagen inklappen; één Gedaan-item naar Archief (1 dec, avond)')) {
    const od = onedrive('actie;Bellen\nactie;Schuur\narchief;Oud;tijd=2026-11-01T10:00\narchief;Ouder;tijd=2026-10-01T10:00\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten());
    for (const nm of ['Bellen', 'Schuur']) w.__doen.actieAfvinken(w.__doen.acties.find((a) => a.naam === nm && a.open));
    await slaap(1700); await rust(2000);
    (w.__doen.lijstenStand.dicht.delete('gedaan'), w.__doen.tekenLijsten()); await stil(20);
    const bellen = () => d.querySelector('#gedaan .actierij[data-id="' + w.__doen.acties.find((a) => a.naam === 'Bellen').id + '"]');
    w.veegActies(bellen()).links(); await stil(30);
    const kn = d.getElementById('eenNaarArchief');
    controle('leesvenster van een Gedaan-item: een archiefknop voor het kruisje, geen punaise en ster', !!kn && kn.nextElementSibling.classList.contains('kruis') && kn.getAttribute('aria-label') === 'Naar Archief' && !d.querySelector('#keuze .merk-vast'));
    kn.click(); await stil(30); await rust(2600);
    const t = R(od.bestanden['doen.json'].tekst);
    controle('alleen Bellen naar Archief, Schuur blijft gedaan; melding met Ongedaan maken', /^archief;Bellen;/m.test(t) && !/^archief;Schuur/m.test(t) && /^actie;Schuur;/m.test(t) && !d.getElementById('keuze') && /1 actie naar Archief/.test(d.getElementById('meldingen').textContent), t);
    w.veegActies(d.querySelector('#gedaan .actierij')).links(); await stil(30);
    w.__doen.sluitKeuze(); w.eval("const a = acties.find((x) => x.naam === 'Schuur'); actieHeropenen(a, true)"); await stil(30); await rust(2000);
    w.veegActies(d.querySelector('#doenLijst .actierij')).links(); await stil(30);
    controle('een open item: geen archiefknop', !d.getElementById('eenNaarArchief'));
    w.__doen.sluitKeuze(); w.__doen.logOpenen('archief'); await stil(50);
    const hs = d.getElementById('archiefScherm'), dagen = () => [...hs.querySelectorAll('.loggroep')].map((g) => g.dataset.dag + ':' + g.querySelectorAll('.logrij').length).join();
    const voor = dagen(), vd = w.__doen.datumTekst(new Date());
    controle('Archief bij openen (4 dec): elke dag een inklapbare kop met pijltje, alleen de meest recente dag (vandaag) open', [...hs.querySelectorAll('.loggroep .kopbalk')].every((k) => !!k.querySelector('svg')) && hs.querySelectorAll('.loggroep').length === 3 && voor === vd + ':1,2026-11-01:0,2026-10-01:0'
      && hs.querySelectorAll('.loggroep')[1].querySelector('.tal').textContent === '1', voor);
    hs.querySelectorAll('.loggroep .kopbalk')[1].click(); await stil(30);
    controle('tik op een dichte dag: open; vandaag blijft open, de andere dicht', dagen() === vd + ':1,2026-11-01:1,2026-10-01:0', dagen());
    hs.querySelectorAll('.loggroep .kopbalk')[0].click(); await stil(30);
    controle('tik op vandaag: dicht (aantal blijft)', dagen() === vd + ':0,2026-11-01:1,2026-10-01:0' && hs.querySelectorAll('.loggroep')[0].querySelector('.tal').textContent === '1', dagen());
    d.getElementById('logZoek').value = 'o'; d.getElementById('logZoek').dispatchEvent(new w.Event('input')); await stil(30);
    controle('tijdens zoeken alles open', !/:0/.test(dagen()), dagen());
    d.getElementById('logZoek').value = ''; d.getElementById('logZoek').dispatchEvent(new w.Event('input')); await stil(30);
    w.__doen.logSluiten(); w.__doen.logOpenen('archief'); await stil(50);
    controle('opnieuw openen: weer alleen vandaag open', dagen() === voor, dagen());
    w.eval("logSluiten(); handelen(metDoel([{ actie: 'weg', soort: 'archief', id: [...huidigModel().archief.entries()].find(([, g]) => g.tijd.slice(0, 10) === datumTekst(new Date()))[0] }], gekozen))"); await rust(500);
    w.__doen.logOpenen('archief'); await stil(50);
    controle('niets van vandaag: de meest recente dag open, de rest dicht (4 dec)', dagen() === '2026-11-01:1,2026-10-01:0', dagen());
    w.close();
  }

  if (deel('5zAB Gedaan volgt het filter, Archief telt alles; archiveren alleen wat zichtbaar is (1 dec)')) {
    const n = new Date(), vd = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
    const od = onedrive('actie;Bellen;datum=' + vd + '\nactie;Schuur\nactie;Afval;datum=' + vd + ';herhaal=week\narchief;Oud;tijd=2026-11-01T10:00\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten());
    for (const nm of ['Bellen', 'Schuur', 'Afval']) w.__doen.actieAfvinken(w.__doen.acties.find((a) => a.naam === nm && a.open));
    await slaap(1700); await rust(2000);
    const afTal = () => (d.querySelector('#gedaan .tal') || {}).textContent;
    const gdTal = () => String(w.eval("verzameling(huidigModel(), 'archief').size")); // geen regel meer onder Lijsten (4 dec): het aantal in Archief
    controle('Alles: Gedaan 3, Archief 1 (de oude regel)', afTal() === '3' && gdTal() === '1', afTal() + ' ' + gdTal());
    (w.__doen.lijstenStand.filter = 'herhaal', w.__doen.tekenLijsten()); await stil(20);
    controle('Herhalend: Gedaan toont de gedane kopie van de herhalende (1); Archief telt alles (1, 2 dec)', afTal() === '1' && gdTal() === '1', afTal() + ' ' + gdTal());
    d.getElementById('gedaanNaarArchief').click(); await stil(30); await rust(2600);
    const t = R(od.bestanden['doen.json'].tekst);
    controle('archiveren in Herhalend: alleen de kopie van Afval naar Archief; Bellen en Schuur blijven gedaan', (t.match(/^archief;Afval;/gm) || []).length === 1 && !/^archief;(Bellen|Schuur)/m.test(t) && /^actie;Bellen;/m.test(t) && /^actie;Schuur;/m.test(t), t);
    controle('Herhalend: Archief telt nu 2', gdTal() === '2', gdTal());
    d.getElementById('tab-archief').click(); await stil(50); await archiefOpen(d);
    const hs = d.getElementById('archiefScherm');
    controle('Archief opent op Alles, los van het filter van Lijsten (2 dec): beide regels', hs.querySelectorAll('.logrij').length === 2 && !!hs.querySelector('.wdkop .logfilter.aan') && hs.querySelector('.wdkop .logfilter.aan').dataset.filter === 'alles', hs.innerHTML.slice(0, 300));
    const fl = () => [...hs.querySelectorAll('.wdkop .logtijd .logfilter')], hk = () => hs.querySelector('.wdkop .logherhaal');
    { const h = hs.querySelector('.loggroep .kopnaam').textContent, v = w.eval("(() => { const t = dagTekst(datumTekst(new Date()), periodeTekst(datumTekst(new Date()), datumTekst(new Date()))).lang; return t[0].toUpperCase() + t.slice(1); })()");
      controle('groepkop in Archief zoals in Lijsten ("Vandaag 1 dec"), zonder weekdag en ·', !/·/.test(h) && (h === v || /^(Gisteren|Morgen) \d+ [a-z]+$|^[A-Z][a-z] \d+ [a-z]+( '\d\d)?$/.test(h)), h); }
    controle('vier tijdfilters en de Herhaal-knop rechts in de kop (2 dec), Alles gekozen, Herhaal uit', fl().map((b) => b.dataset.filter + (b.getAttribute('aria-checked') === 'true' ? '*' : '')).join() === 'alles*,w,m,k'
      && hs.querySelector('.logtijd').getAttribute('role') === 'radiogroup' && !!hk() && hk().getAttribute('aria-pressed') === 'false' && hs.querySelectorAll('.wdkop .logfilter').length === 5);
    hk().click(); await stil(30);
    controle('Herhaal aan: alleen Afval; Lijsten houdt zijn filter', hs.querySelectorAll('.logrij').length === 1 && hk().getAttribute('aria-pressed') === 'true' && w.__doen.lijstenStand.filter === 'herhaal' && d.activeElement === hk());
    d.getElementById('tab-doen').click(); await stil(30);
    d.getElementById('tab-archief').click(); await stil(50); await archiefOpen(d);
    controle('opnieuw openen: weer Alles, Herhaal uit', d.querySelector('#archiefScherm .wdkop .logfilter.aan').dataset.filter === 'alles' && d.querySelector('#archiefScherm .logherhaal').getAttribute('aria-pressed') === 'false' && d.getElementById('archiefScherm').querySelectorAll('.logrij').length === 2);
    d.getElementById('tab-doen').click(); await stil(30);
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    (w.__doen.lijstenStand.filter = 'ooit', w.__doen.tekenLijsten()); await stil(20);
    controle('Ooit: Archief telt alles (2)', gdTal() === '2', gdTal());
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    controle('Alles: Gedaan 2, Archief 2', afTal() === '2' && gdTal() === '2', afTal() + ' ' + gdTal());
    d.getElementById('tab-archief').click(); await stil(50); await archiefOpen(d);
    controle('Archief-scherm bij Alles: beide regels, Alles gekozen', hs.querySelectorAll('.logrij').length === 2 && hs.querySelector('.wdkop .logfilter.aan').dataset.filter === 'alles');
    d.getElementById('tab-doen').click(); await stil(30);
    w.close();
  }
  if (deel('5zAM Archief: filters op wanneer gearchiveerd, en Herhaal (2 dec)')) {
    const dg = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    const od = onedrive('archief;Vandaag;tijd=' + dg(0) + 'T09:00;volledig=1\narchief;Week;tijd=' + dg(7) + 'T09:00;volledig=1;herhaal=week\narchief;Acht;tijd=' + dg(8) + 'T09:00;volledig=1\narchief;Veertig;tijd=' + dg(40) + 'T09:00;volledig=1;herhaal=maand\narchief;Oud;tijd=' + dg(120) + 'T09:00\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    (w.__doen.lijstenStand.filter = 'nu', w.__doen.tekenLijsten()); await stil(20);
    const kop = [...d.querySelectorAll('#doenLijst .archiefregel')].find((k) => /Archief/.test(k.textContent));
    controle('Archief in Lijsten (de regel) telt alles, ook bij Nu', !!kop && kop.querySelector('.waarde').textContent === '5', kop && kop.textContent);
    d.getElementById('tab-archief').click(); await stil(50); await archiefOpen(d);
    const hs = d.getElementById('archiefScherm'), nm = () => [...hs.querySelectorAll('.logrij .nm')].map((x) => x.textContent).join(',');
    const kies = async (f) => { hs.querySelector('.logtijd .logfilter[data-filter="' + f + '"]').click(); await stil(30); };
    controle('Alles: vijf regels', nm() === 'Vandaag,Week,Acht,Veertig,Oud', nm());
    await kies('w');
    controle('Afgelopen week: t/m dezelfde dag vorige week', nm() === 'Vandaag,Week' && d.activeElement === hs.querySelector('.logtijd .aan'), nm());
    controle('rechts van het doosje het aantal regels in Archief (alle, los van het filter; 4 dec)', hs.querySelector('.wdkop .logicoon').nextElementSibling.classList.contains('logtal') && hs.querySelector('.logtal').textContent === '5' && /5 regels in Archief/.test(hs.querySelector('.logtal').getAttribute('aria-label')), hs.querySelector('.logtal') && hs.querySelector('.logtal').textContent);
    await kies('m');
    controle('Afgelopen maand: zonder 40 dagen terug', nm() === 'Vandaag,Week,Acht', nm());
    await kies('k');
    controle('Afgelopen 3 maanden: zonder 120 dagen terug', nm() === 'Vandaag,Week,Acht,Veertig', nm());
    hs.querySelector('.logherhaal').click(); await stil(30);
    controle('3 maanden + Herhaal: alleen de herhalende', nm() === 'Week,Veertig', nm());
    await kies('w');
    controle('week + Herhaal', nm() === 'Week' && hs.querySelector('.logherhaal').getAttribute('aria-pressed') === 'true', nm());
    controle('een tijdfilter verandert Lijsten niet', w.__doen.lijstenStand.filter === 'nu');
    d.getElementById('tab-doen').click(); await stil(30);
    d.getElementById('tab-archief').click(); await stil(50); await archiefOpen(d);
    controle('opnieuw openen: Alles, Herhaal uit', hs.querySelector('.logtijd .aan').dataset.filter === 'alles' && hs.querySelector('.logherhaal').getAttribute('aria-pressed') === 'false' && nm().split(',').length === 5, nm());
    await kies('w'); hs.querySelector('.logherhaal').click(); await stil(30);
    d.getElementById('logZoek').value = 'vee'; w.eval('tekenLog()'); await stil(20);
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
    d.getElementById('tab-instellingen').click(); await stil(30);
    const veld = () => d.querySelector('#archiefBewaren span').textContent;
    const open = async () => { d.getElementById('archiefBewaren').click(); await stil(20); return [...d.querySelectorAll('#keuze .optie')]; };
    const lijst = (o) => o.map((b) => b.textContent + (b.getAttribute('aria-current') === 'true' ? '*' : '') + (b.disabled ? '-' : '')).join();
    let o = await open();
    controle('venster: Uit en de aantallen in één lijst, geen schakelaar', lijst(o) === 'Uit,50 regels,100 regels,250 regels,500 regels*' && !d.querySelector('#keuze .schakel') && veld() === '500', lijst(o) + ' ' + veld());
    o[1].click(); await stil(50);
    controle('50 kiezen (meer dan er zijn): meteen, zonder vraag', !d.getElementById('keuze') && veld() === '50' && w.__doen.archiefBewaren(w.__doen.model) === 50, veld());
    o = await open(); o[0].click(); await stil(30);
    const k = d.getElementById('keuze');
    controle('Uit kiezen met regels: eerst de vraag', !!k && /Alle 3 regels uit Archief verwijderen\?/.test(k.textContent), k && k.textContent);
    [...k.querySelectorAll('.knop')].find((b) => b.textContent === 'Verwijderen').click(); await stil(50); await rust(2600);
    controle('Uit: veld "Uit", Archief leeg', veld() === 'Uit' && w.__doen.archiefBewaren(w.__doen.model) === 0 && w.__doen.huidigModel().archief.size === 0, veld());
    o = await open();
    controle('bij Uit: Uit gekozen, de aantallen gewoon te kiezen', lijst(o) === 'Uit*,50 regels,100 regels,250 regels,500 regels', lijst(o));
    o[4].click(); await stil(50);
    controle('weer aan: 500', veld() === '500' && w.__doen.archiefBewaren(w.__doen.model) === 500, veld());
    w.close();
  }
  /* 5zBW. Gedaan naar Archief met Archief op Uit (review 5 dec, punt 9): dan is het verwijderen, dus eerst de vraag. */
  if (deel('5zBW Gedaan naar Archief bij Archief Uit: eerst de vraag (5 dec)')) {
    const k0 = new Date().toISOString().slice(0, 16);
    const od = onedrive('actie;Band plakken;klaar=' + k0 + '\nactie;Lamp vervangen;klaar=' + k0 + '\nactie;Open ding\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    d.getElementById('gedaanNaarArchief').click(); await stil(40);
    controle('Archief aan: geen vraag, meteen naar Archief', !d.getElementById('keuze') && w.__doen.huidigModel().archief.size === 2, w.__doen.huidigModel().archief.size);
    const od2 = onedrive('actie;Band plakken;klaar=' + k0 + '\nactie;Lamp vervangen;klaar=' + k0 + '\nactie;Open ding\n');
    w.close();
    const w2 = await start(od2); await rust(800); const d2 = w2.document;
    w2.__doen.handelen([{ actie: 'instelling', naam: 'archief', veld: 'bewaren', oud: '', nieuw: '0' }]); await rust(1500);
    d2.getElementById('tab-doen').click(); await stil(30);
    const gedaan = () => w2.__doen.acties.filter((a) => !a.open).length;
    controle('Archief uit (voorwaarde)', w2.__doen.archiefBewaren(w2.__doen.model) === 0 && gedaan() === 2, w2.__doen.archiefBewaren(w2.__doen.model));
    d2.getElementById('gedaanNaarArchief').click(); await stil(40);
    let k = d2.getElementById('keuze');
    controle('Archief uit: eerst "2 acties verwijderen?" met "Archief staat uit.", Annuleren en Verwijderen; nog niets weg',
      !!k && /2 acties verwijderen\?/.test(k.textContent) && /Archief staat uit\./.test(k.textContent) && [...k.querySelectorAll('.knop')].map((b) => b.textContent).join('|') === 'Annuleren|Verwijderen' && gedaan() === 2, k && k.textContent);
    [...k.querySelectorAll('.knop')][0].click(); await stil(40);
    controle('Annuleren: niets weg', !d2.getElementById('keuze') && gedaan() === 2);
    d2.getElementById('gedaanNaarArchief').click(); await stil(40); k = d2.getElementById('keuze');
    [...k.querySelectorAll('.knop')][1].click(); await stil(60);
    controle('Verwijderen: weg (met Ongedaan maken)', gedaan() === 0 && /verwijderd/.test(d2.getElementById('meldingen').textContent), d2.getElementById('meldingen').textContent);
    w2.close();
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
    const w = await start(od, { formaatNagekeken: fmt + '+notities', gekozen: 'k1111' }); await rust(1500); const d = w.document;
    w.__doen.planSync(0, true); await rust(2000);
    controle('voorwaarde: alleen Huis hier', w.__doen.kopieen.has('k1111') && !w.__doen.kopieen.has('k2222') && !w.__doen.kopieen.has('k3333'), w.__doen.gekozen + ' ' + Array.from(w.__doen.kopieen.keys()).join() + ' ' + JSON.stringify(w.__doen.KEUZES.gekozen ? 1 : 0));
    d.getElementById('tab-instellingen').click(); await stil(30);
    const kies = async (knop, tekst) => { d.getElementById(knop).click(); await stil(30); [...d.querySelectorAll('#keuze .optie')].find((b) => b.textContent.trim().startsWith(tekst)).click(); await rust(3000); await slaap(600); };
    await kies('gedaanBewaren', '1 week');
    let k = d.getElementById('keuze');
    controle('online, Gedaan naar Archief na 1 week: eerst alle mappen opgehaald, dan precies "3 gedane acties naar Archief?"', !!k && /^3 gedane acties naar Archief\?/.test(k.getAttribute('aria-label') || k.textContent.trim()) && w.__doen.kopieen.has('k2222') && w.__doen.kopieen.has('k3333'), (k && (k.getAttribute('aria-label') || k.textContent)) + ' | ' + w.eval("Array.from(kopieen.keys()).join() + ' ' + instelling(centraalModel, 'gedaan', 'bewaren')"));
    [...k.querySelectorAll('.knop')][0].click(); await stil(30);
    await kies('archiefBewaren', 'Uit');
    k = d.getElementById('keuze');
    controle('Archief Uit: alle regels van alle mappen geteld ("Alle 3 regels uit Archief verwijderen?")', !!k && /Alle 3 regels uit Archief verwijderen\?/.test(k.textContent), k && k.textContent);
    [...k.querySelectorAll('.knop')][0].click(); await stil(30);
    /* Offline met een map zonder kopie: "Minstens", ook als hier niets te tellen is. */
    w.eval("kopieen.delete('k3333'); modellen.delete('k3333'); bouwModel()");
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
    await kies('gedaanBewaren', '1 week');
    k = d.getElementById('keuze');
    controle('offline, niet alle mappen hier: "Minstens 2 gedane acties naar Archief?"', !!k && /Minstens 2 gedane acties naar Archief\?/.test(k.getAttribute('aria-label') || k.textContent), k && (k.getAttribute('aria-label') || k.textContent));
    [...k.querySelectorAll('.knop')][0].click(); await stil(30);
    await kies('gedaanBewaren', '6 maanden');
    controle('langer bewaren: geen vraag, meteen; het veld toont de nieuwe waarde (na "Bezig…")', !d.getElementById('keuze') && w.eval("instelling(centraalModel, 'gedaan', 'bewaren')") === '6m' && !!d.querySelector('#gedaanBewaren span') && d.querySelector('#archiefBewaren span') && /6 maanden/.test(d.getElementById('gedaanBewaren').textContent), w.eval("instelling(centraalModel, 'gedaan', 'bewaren')"));
    /* Hier niets te tellen, maar niet alle mappen hier: toch de vraag. */
    w.__doen.handelen([{ actie: 'weg', soort: 'item', b: 'k1111', id: 'h0001' }]); await stil(60); w.eval("kopieen.delete('k2222'); bouwModel()");
    await kies('gedaanBewaren', '1 week');
    k = d.getElementById('keuze');
    controle('hier niets, wel mappen zonder kopie: toch de vraag ("Gedane acties in andere mappen naar Archief?")', !!k && /Gedane acties in andere mappen naar Archief\?/.test(k.getAttribute('aria-label') || k.textContent), k && (k.getAttribute('aria-label') || k.textContent));
    w.close();
  }
  /* 5zC0. Archief hoort bij de gekozen map: de kop toont die map in zijn kleur, zoals op Lijsten (5 dec). */
  if (deel('5zC0 Archief: de kop toont de gekozen map in zijn kleur (5 dec)')) {
    const fmt = /const FORMAAT = '([^']+)'/.exec(html)[1];
    const od = onedrive(null);
    od.zet('doen.json', JSON.stringify({ versie: fmt, instellingen: {}, mappen: { k1111: { naam: 'Huis', kleur: 'groen' } }, items: {} }));
    od.zet('doen_k1111.json', JSON.stringify({ versie: fmt, map: { id: 'k1111', naam: 'Huis' }, items: {} }));
    const w = await start(od, { gekozen: 'k1111' }); await rust(1500); const d = w.document;
    const kop = () => [d.getElementById('kopNaam').textContent, w.document.documentElement.style.getPropertyValue('--kop'), d.querySelector('meta[name="theme-color"]').getAttribute('content')].join('|');
    const groen = w.eval('KLEUR_HEX.groen'), leisteen = w.eval('KLEUR_HEX.leisteen');
    d.getElementById('tab-doen').click(); await stil(30);
    const lijsten = kop();
    d.getElementById('tab-archief').click(); await stil(30);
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
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    w.eval("gedaanNaarArchief(acties.filter((a) => !a.open)); logOpenen('archief')"); await stil(60); await archiefOpen(w.document);
    const rij = (n) => [...d.querySelectorAll('#archiefScherm .logrij')].find((r) => r.querySelector('.nm').textContent === n);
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
    const w = await start(od); await rust(800); const d = w.document;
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
  if (deel('5zAC bewaartijd Gedaan: naar Archief (1 dec)')) {
    const od = onedrive('actie;Kast;klaar=2026-10-01T10:00;notitie=Zolder\nactie;Los;klaar=' + new Date().toISOString().slice(0, 16) + '\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(30);
    controle('instelling heet Gedaan naar Archief na', d.getElementById('gedaanLabel').textContent === 'Gedaan naar Archief na');
    d.getElementById('gedaanBewaren').click(); await stil(20);
    [...d.querySelectorAll('#keuze .optie')].find((b) => /1 maand/.test(b.textContent)).click(); await stil(30);
    const k = d.getElementById('keuze');
    controle('korter: vraagt "naar Archief?" met knop Naar Archief (niet rood)', !!k && /1 gedane actie naar Archief\?/.test(k.textContent) && !!k.querySelector('.knop:not(.rood)') && [...k.querySelectorAll('.knop')].some((b) => b.textContent === 'Naar Archief' && !b.classList.contains('rood')), k && k.textContent);
    [...k.querySelectorAll('.knop')].find((b) => b.textContent === 'Naar Archief').click(); await stil(50); await rust(2600);
    const t = R(od.bestanden['doen.json'].tekst);
    controle('daarna: Kast in Archief met notitie, de actie weg; Los blijft', /^archief;Kast;.*notitie=Zolder/m.test(t) && !/^actie;Kast/m.test(t) && /^actie;Los/m.test(t), t);
    d.getElementById('tab-doen').click(); await stil(30);
    d.getElementById('tab-archief').click(); await stil(50); await archiefOpen(d);
    const rij = d.querySelector('#archiefScherm .logrij');
    controle('Archief: de notitie als tweede regel', !!rij && rij.classList.contains('metnotitie') && /Zolder/.test(rij.textContent), rij && rij.outerHTML.slice(0, 200));
    w.close();
  }
  if (deel('5zB8 Archief-venster: notitie, link, lijst en wanneer; de link gaat mee; titels als icoon (3 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'i0001', velden: { naam: 'Heg knippen', lijst: 'l1111', datum: w.__doen.weekVan(w.__doen.datumTekst(new Date())), herhaal: 'week', notitie: 'Schaar uit de schuur', link: 'https://example.org/heg', klaar: w.__doen.tijdstipTekst(new Date()) } }, { actie: 'nieuw', soort: 'item', id: 'i0002', velden: { naam: 'Maten hek', soort: 'notitie', notitie: 'Breedte 3,20 m', klaar: w.__doen.tijdstipTekst(new Date()) } }], huis)); await rust(2500);
    w.eval("afgeleid(); gedaanNaarArchief(acties.concat(notities).filter((a) => a.id === 'i0001' || a.id === 'i0002'))"); await rust(2500);
    const g = JSON.parse(w.eval("JSON.stringify(recordNaarJson('archief', modelVan('" + huis + "').archief.get('gi0001')))"));
    controle('archiveren: de link gaat mee naar Archief', g.link === 'https://example.org/heg', JSON.stringify(g));
    w.__doen.logOpenen('archief'); await stil(50); await archiefOpen(w.document);
    const h2 = d.querySelector('#archiefScherm h2.logtitel');
    controle('Archief-scherm (tabblad, 4 dec): geen terug-pijl; links het doosje, dan de filters; de titel voor de schermlezer', !!h2 && h2.classList.contains('vh') && h2.textContent === 'Archief' && !d.querySelector('#archiefScherm .terug') && !!d.querySelector('#archiefScherm .wdkop > .logicoon svg rect[fill="#334E68"]') && d.querySelector('#archiefScherm .wdkop').lastElementChild.classList.contains('logfilters'));
    [...d.querySelectorAll('#archiefScherm .logrij')].find((x) => /Heg knippen/.test(x.textContent)).click(); await stil(50);
    let k = d.getElementById('keuze');
    const info = k && k.querySelector('.archiefinfo');
    controle('Archief-venster: titel het archiefdoosje; notitie, link, lijst en map, wanneer en herhaling (alleen lezen)', !!info && !!k.querySelector('.kop h3 .paneelic svg') && /Archief/.test(k.querySelector('.kop h3 .vh').textContent) && /Schaar uit de schuur/.test(info.textContent) && !!info.querySelector('.nlink .link') && /Tuin · Huis/.test(info.textContent) && /deze week|week/.test(info.textContent) && /Elke week/.test(info.textContent) && !info.querySelector('input, textarea'), info ? info.textContent : 'geen info');
    controle('Archief-venster: het naamveld heet Actie', k.querySelector('label[for=lzNaam]').textContent === 'Actie');
    k.querySelector('.opnknop').click(); await stil(80);
    const terug = JSON.parse(JSON.stringify(w.__doen.acties.filter((a) => a.naam === 'Heg knippen' && a.open).map((a) => a.link)));
    controle('Opnieuw: de link komt terug', terug.join() === 'https://example.org/heg', JSON.stringify(terug));
    w.__doen.logOpenen('archief'); await stil(50); await archiefOpen(w.document);
    [...d.querySelectorAll('#archiefScherm .logrij')].find((x) => /Maten hek/.test(x.textContent)).click(); await stil(50);
    k = d.getElementById('keuze');
    controle('Archief-venster van een notitie: het naamveld heet Notitie, geen wanneer', k.querySelector('label[for=lzNaam]').textContent === 'Notitie' && /Breedte/.test(k.querySelector('.archiefinfo').textContent) && !/geen datum|week/.test(k.querySelector('.archiefinfo').textContent), k.querySelector('label[for=lzNaam]').textContent + ' | ' + k.querySelector('.archiefinfo').textContent);
    w.close();
  }
  /* 5zCM. Eigen tijdveld, altijd 24 uur (6 dec): het tijdveld van de browser volgt de taal van het toestel ("08:00 AM").
     Cijfertoetsenbord, na vier cijfers de dubbele punt; een foute tijd rood en niet opgeslagen. Ook bij Donker op tijd. */
  if (deel('5zCM eigen tijdveld, altijd 24 uur (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(800); const d = w.document;
    const dag = datumTekstT(-1);
    w.__doen.handelen([{ actie: 'archief', soort: 'archief', id: 'ht001', naam: 'Fiets ophalen', tijd: dag + 'T08:00' }]); await stil(30);
    w.eval("logRegelWeg('archief', 'ht001')"); await stil(30);
    const t = d.getElementById('lzTijd'), typ = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('input')); };
    controle('Archief: een tekstveld (geen type=time) met cijfertoetsenbord, 08:00', !!t && t.type === 'text' && t.inputMode === 'numeric' && t.value === '08:00' && t.maxLength === 5, t && [t.type, t.inputMode, t.value]);
    typ(t, '0930'); const auto = t.value;
    typ(t, '7.3'); typ(t, '7.30'); t.dispatchEvent(new w.Event('blur')); const netjes = t.value;
    controle('vier cijfers: de dubbele punt vanzelf (09:30); bij verlaten netjes (7.30 → 07:30)', auto === '09:30' && netjes === '07:30', [auto, netjes]);
    typ(t, '25:70'); t.dispatchEvent(new w.Event('blur')); const rood = t.getAttribute('aria-invalid');
    d.getElementById('lzOpslaan').click(); await stil(30);
    controle('25:70: rood en niet opgeslagen (venster blijft open)', rood === 'true' && !!d.getElementById('lzTijd') && w.__doen.model.archief.get('ht001').tijd === dag + 'T08:00', [rood, w.__doen.model.archief.get('ht001').tijd]);
    typ(d.getElementById('lzTijd'), '2115'); d.getElementById('lzOpslaan').click(); await stil(30);
    controle('2115: opgeslagen als 21:15', w.__doen.model.archief.get('ht001').tijd === dag + 'T21:15' && !d.getElementById('lzTijd'), w.__doen.model.archief.get('ht001').tijd);
    w.eval("donkerZetten({ stand: 'tijd' })"); await stil(30); d.getElementById('tab-instellingen').click(); await stil(40);
    const van = d.getElementById('donkerVan');
    controle('Donker op tijd: ook een eigen tijdveld (21:00)', !!van && van.type === 'text' && van.inputMode === 'numeric' && van.value === '21:00', van && [van.type, van.value]);
    van.value = '2230'; van.dispatchEvent(new w.Event('change')); await stil(40);
    const na1 = (await w.__doen.kvGet('donker')).van;
    const van2 = d.getElementById('donkerVan'); van2.value = '99:99'; van2.dispatchEvent(new w.Event('change')); await stil(40);
    controle('Donker: 2230 bewaard als 22:30; 99:99 niet, de oude tijd blijft staan', na1 === '22:30' && (await w.__doen.kvGet('donker')).van === '22:30' && d.getElementById('donkerVan').value === '22:30', [na1, d.getElementById('donkerVan').value]);
    w.close();
  }
  /* 5zCN. Datum in het Archief-venster altijd dd-mm-jjjj (6 dec): het datumveld van de browser (taal van het toestel)
     onzichtbaar over de eigen tekst; een tik opent nog steeds de kalender. */
  if (deel('5zCN datum altijd dd-mm-jjjj (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(800); const d = w.document;
    w.__doen.handelen([{ actie: 'archief', soort: 'archief', id: 'hd001', naam: 'Fiets ophalen', tijd: '2026-12-05T08:00' }]); await stil(30);
    w.eval("logRegelWeg('archief', 'hd001')"); await stil(30);
    const inp = d.getElementById('lzDatum'), veld = inp && inp.closest('.datumveld'), tekst = () => veld.querySelector('span').textContent;
    controle('Archief: de datum als 05-12-2026; het datumveld van de browser onzichtbaar erover', !!veld && tekst() === '05-12-2026' && inp.type === 'date' && w.getComputedStyle(inp).opacity === '0' && !!veld.querySelector('svg'), veld && [tekst(), w.getComputedStyle(inp).opacity]);
    inp.value = '2026-11-28'; inp.dispatchEvent(new w.Event('change')); const na = tekst();
    d.getElementById('lzOpslaan').click(); await stil(30);
    controle('een andere dag in de kalender: 28-11-2026 en zo opgeslagen', na === '28-11-2026' && w.__doen.model.archief.get('hd001').tijd === '2026-11-28T08:00', [na, w.__doen.model.archief.get('hd001').tijd]);
    w.close();
  }
};
