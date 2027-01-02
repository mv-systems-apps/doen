'use strict';
/* DOM-tests: de Lijsten-tab, tweede helft (review 15 dec: in twee stukken, zodat de reeks in meer banen tegelijk kan): toevoegen, blokken, filters, sorteren, zoeken, vegen. Draaien via doen-dom.cjs (DEEL=<nummer of woord> werkt zoals altijd). */
const { opslaanId, maakMap, html, vensters, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, kopMenu, druk: vinger, veeg: veegRij, kiesMapNaam, J, R, FORMAAT, archiveer, archiefOpen, zetKeuze , titelbalkVink } = require('./hulp-dom.cjs');

module.exports = async () => {

  if (deel('5zB3 Nieuw: snel toegevoegd, nog niet bekeken (2 dec laat)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'b0001', velden: { naam: 'Bewust ooit' } }, { actie: 'nieuw', soort: 'item', id: 'b0002', velden: { naam: 'Oud nieuw', inbox: '1', op: '2026-11-01T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'b0003', velden: { naam: 'Ander nieuw', inbox: '1', op: '2026-11-20T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'b0004', velden: { naam: 'Appel', inbox: '1', op: '2026-11-25T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'b0005', velden: { naam: 'Zeef', inbox: '1', op: '2026-11-25T10:00' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const vak = d.getElementById('doenTekst');
    const voeg = async (n, soort) => { vak.value = n; vak.dispatchEvent(new w.Event('input')); w.__doen.actieToevoegen(soort || 'actie'); await stil(60); };
    await voeg('Fietsband');
    const kies = d.querySelector('[data-blok="lijst:l1111"] .lijstkies'); kies.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); kies.click(); await stil(20);
    await voeg('Dakgoot');
    await voeg('Idee', 'notitie');
    const blok = (k) => [...d.querySelectorAll('#doenLijst [data-blok="' + k + '"] .actierij .nm')].map((x) => x.firstChild.textContent).join();
    const rec = (n) => JSON.stringify([...w.__doen.modelVan(huis).items.values()].find((r) => r.naam === n) || null);
    controle('Alles: blok Nieuw bovenaan, nieuwste eerst (in dezelfde minuut: laatst toegevoegd eerst, Zeef na Appel); een actie in een gekozen lijst (Dakgoot) meteen in die lijst (10 dec); een notitie niet', d.querySelector('#doenLijst [data-blok]').dataset.blok === 'nieuw' && blok('nieuw') === 'Fietsband,Zeef,Appel,Ander nieuw,Oud nieuw' && !/Fietsband/.test(blok('lijst:')) && /Dakgoot/.test(blok('lijst:l1111')) && !JSON.parse(rec('Dakgoot')).inbox && !JSON.parse(rec('Idee')).inbox, blok('nieuw') + ' | ' + blok('lijst:'));
    /* 10 dec: met een gekozen lijst komt een nieuwe actie niet meer eerst in Nieuw (Dakgoot staat in Tuin); voor het vervolg alsnog in Nieuw gezet. */
    w.eval('actieMerk(' + JSON.stringify(JSON.parse(rec('Dakgoot')).id) + ', "inbox", "1")'); await stil(40);
    controle('Nieuw: de vooraf gekozen lijst staat in de regel; het gevulde bakje in de kop, zonder het woord (7 dec)', /Tuin/.test(d.querySelector('[data-blok="nieuw"] .actierij[data-id="' + JSON.parse(rec('Dakgoot')).id + '"]').textContent) && !!d.querySelector('[data-blok="nieuw"] .pinkop path[fill="#334E68"]') && d.querySelector('[data-blok="nieuw"] .pinkop .vh').textContent === 'Nieuw' && !d.querySelector('[data-blok="nieuw"] .pinkop > span:not(.vh)'));
    const tal = (k) => { const f = [...d.querySelectorAll('#doenFilters button')].find((b) => (b.getAttribute('aria-label') || '').startsWith(w.eval('FILTER_LANG')[k] + ',')); return f && f.textContent.trim(); };
    (w.__doen.lijstenStand.filter = 'ooit', w.__doen.tekenLijsten()); await stil(20);
    const namen = () => [...d.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.firstChild.textContent).sort().join();
    controle('Ooit: alleen wat bewust geen datum heeft (geen Nieuw, geen blok Nieuw); de teller ook', namen() === 'Bewust ooit,Idee' && !d.querySelector('[data-blok="nieuw"]') && tal('ooit') === '2', namen() + ' ' + tal('ooit'));
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const id = JSON.parse(rec('Fietsband')).id;
    w.__doen.actieMerk(id, 'vast', '1'); w.__doen.actieMerk(id, 'prio', 'hoog'); await stil(40);
    controle('vastzetten of belangrijk maken: blijft in Nieuw', /Fietsband/.test(blok('nieuw')) && !/Fietsband/.test(blok('vast')), blok('nieuw') + ' | ' + blok('vast'));
    w.__doen.actieOpenen(id); await stil(40); d.getElementById(opslaanId()).click(); await stil(60);
    controle('Opslaan zonder wijziging: blijft in Nieuw (3 dec)', /Fietsband/.test(blok('nieuw')) && JSON.parse(rec('Fietsband')).inbox === '1', rec('Fietsband'));
    w.__doen.actieOpenen(id); await stil(40); { const n = d.getElementById('actieNotitie'); n.value = 'Ventiel'; n.dispatchEvent(new w.Event('input')); } d.getElementById(opslaanId()).click(); await stil(60);
    controle('opgeslagen met alleen een andere notitie: blijft in Nieuw (11 dec: eruit alleen bij een andere lijst, datum of map)', /Fietsband/.test(blok('nieuw')) && JSON.parse(rec('Fietsband')).inbox === '1' && JSON.parse(rec('Fietsband')).notitie === 'Ventiel', rec('Fietsband'));
    w.__doen.actieOpenen(id); await stil(40); w.eval("bewerkStand.datum = datumTekst(new Date())"); d.getElementById(opslaanId()).click(); await stil(60);
    controle('opgeslagen met een andere datum: uit Nieuw, het veld weg', !/Fietsband/.test(blok('nieuw')) && !JSON.parse(rec('Fietsband')).inbox, rec('Fietsband'));
    const id2 = JSON.parse(rec('Dakgoot')).id;
    w.__doen.actieAfvinken(w.__doen.zoekItem(id2)); await slaap(1700);
    controle('afgevinkt: onder Gedaan, niet in Nieuw', !/Dakgoot/.test(blok('nieuw')) && !w.__doen.zoekItem(id2).open);
    w.eval("actieHeropenen(zoekItem('" + id2 + "'))"); await stil(60);
    controle('teruggehaald zonder bekeken: weer in Nieuw', /^Dakgoot,/.test(blok('nieuw')), blok('nieuw'));
    /* + vanuit Nu (2 dec laat): meteen een actie, geen keuze; naar Alles, Nieuw open, hij licht op. */
    w.eval("lijstenStand.filter = 'nu'; blokZet('nieuw', true); tekenLijsten()"); await stil(20);
    vak.value = 'Regenton'; vak.dispatchEvent(new w.Event('input')); d.getElementById('doenInbox').click(); await stil(80);
    const rij = () => { const r = JSON.parse(rec('Regenton') || 'null'); return r && d.querySelector('#doenLijst [data-blok="nieuw"] .actierij[data-id="' + r.id + '"]'); };
    controle('+ vanuit Nu: een actie, geen keuze; filter Alles, Nieuw open, de nieuwe licht op', d.getElementById('tagLijst').hidden && w.__doen.lijstenStand.filter === 'alles' && !!rij() && rij().classList.contains('oplicht') && /^Regenton,/.test(blok('nieuw')), w.__doen.lijstenStand.filter + ' ' + blok('nieuw') + ' ' + !!rij());
    w.close();
  }
  if (deel('5zAD zoekmenu en prioriteitsfilter in Lijsten (1 dec, 2 dec)')) {
    const od = onedrive('actie;Kast;prio=hoog\nactie;Bank;prio=laag\n');
    const w = await start(od); await rust(800); const d = w.document;
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'nt001', velden: { naam: 'Recept', soort: 'notitie', prio: 'hoog' } }, { actie: 'nieuw', soort: 'item', id: 'nt002', velden: { naam: 'Adres', soort: 'notitie' } }]); await stil(30);
    d.getElementById('tab-doen').click(); await stil(30);
    const knop = d.getElementById('doenLinks'), vak = d.getElementById('doenTekst'), tl = d.getElementById('tagLijst');
    const namen = () => [...d.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.textContent).sort().join();
    controle('vergrootglas: Zoeken met een menu', knop.getAttribute('aria-label') === 'Zoeken' && knop.getAttribute('aria-haspopup') === 'menu' && namen() === 'Adres,Bank,Kast,Recept', namen());
    knop.click(); await stil(20);
    const opties = () => [...tl.querySelectorAll('[role="menuitem"]')].map((b) => b.dataset.menu + ':' + b.querySelector('.nm').textContent).join('|');
    controle('tik: menu met / en * (favoriete mappen) bovenaan, dan @ en = (7 dec), ^ (vastgezet), !, - (onbelangrijk) en #', !tl.hidden && tl.getAttribute('role') === 'menu' && opties() === '/:Zoeken in alle mappen|*:In favoriete mappen|@:Map en lijst|=:Lijst in deze map|^:Vastgezet|!:Belangrijk|-:Onbelangrijk|>:Volgen|.:Vandaag|::Morgen|&:Herhaal|[:Open vinkvakjes|#:Tag' && knop.getAttribute('aria-expanded') === 'true', opties());
    knop.click(); await stil(20);
    controle('nog een tik: menu dicht', tl.hidden && knop.getAttribute('aria-expanded') === 'false');
    knop.click(); await stil(20);
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    controle('Escape: menu dicht', tl.hidden);
    knop.click(); await stil(20);
    tl.querySelector('[data-menu="/"]').click(); await stil(30);
    controle('/: het vak begint met / (zoeken in alle mappen), menu dicht', vak.value === '/' && tl.getAttribute('role') !== 'menu' && d.activeElement === vak, vak.value);
    controle('alleen een zoekteken in het vak (12 dec): het vak heeft de focus, dus links de terugpijl, geen menu', knop.getAttribute('aria-label') === 'Annuleren' && !knop.hasAttribute('aria-haspopup'));
    vak.blur(); await stil(20);
    controle('ook zonder focus: met alleen een zoekteken blijft het de terugpijl', knop.getAttribute('aria-label') === 'Annuleren');
    knop.click(); await stil(30);
    controle('de terugpijl: vak leeg, weer het vergrootglas met het menu', vak.value === '' && knop.getAttribute('aria-label') === 'Zoeken' && knop.getAttribute('aria-haspopup') === 'menu', vak.value);
    knop.click(); await stil(20); tl.querySelector('[data-menu="/"]').click(); await stil(30);
    d.querySelector('#balk-doen .wis').click(); await stil(30); vak.blur(); await stil(20);
    controle('het kruisje: vak weer leeg, het vergrootglas', vak.value === '' && knop.getAttribute('aria-label') === 'Zoeken');
    knop.click(); await stil(20);
    tl.querySelector('[data-menu="!"]').click(); await stil(30);
    const tal = () => [...d.querySelectorAll('#doenFilters button')][0].textContent.replace(/\D/g, '');
    controle('! (7 dec): ! vooraan in het vak, alleen wat belangrijk is (acties en notities); de teller volgt', vak.value === '!' && namen() === 'Kast,Recept' && tal() === '2', vak.value + ' ' + namen());
    vak.value = '!Ka'; vak.dispatchEvent(new w.Event('input')); await stil(20);
    controle('belangrijk en zoeken samen: !Ka', namen() === 'Kast', namen());
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await stil(20);
    controle('vak leeg: alles terug', namen() === 'Adres,Bank,Kast,Recept', namen());
    knop.click(); await stil(20); tl.querySelector('[data-menu="-"]').click(); await stil(30);
    controle('- (onbelangrijk): alleen Bank', vak.value === '-' && namen() === 'Bank', namen());
    knop.click(); await stil(30);
    w.close();
  }
  if (deel('5z98 koppen: open en dicht')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const lang = 'Verbouwing zolder en badkamer boven met een nieuwe dakkapel aan de achterkant';
    d.getElementById('kopMap').click(); await stil(30);
    const v = d.getElementById('mapTekst'); v.value = lang; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    const id = w.__doen.mapLijst()[0].id;
    w.__doen.mapOpenen(id); await stil(30);
    const kop = () => d.querySelector('#mapScherm .wdkop'), ic = () => kop().querySelector('button.kopicoon'), venster = () => (d.getElementById('keuze') ? d.querySelector('#keuze .leesnaam').textContent : '');
    controle('mapscherm (12 dec): icoon is een knop "Leesvenster", de naam in de kop ingekort', ic().getAttribute('aria-label') === 'Leesvenster' && ic().getAttribute('aria-haspopup') === 'dialog' && !ic().hasAttribute('aria-expanded') && kop().querySelector('h2').classList.contains('kort'));
    ic().click(); await stil(30);
    controle('tik op het icoon: het leesvenster met de hele naam', venster() === lang, venster());
    w.eval('sluitKeuze()'); await stil(20); kop().querySelector('h2').click(); await stil(30);
    controle('tik op de naam: hetzelfde leesvenster; de kop zelf klapt niet meer uit', venster() === lang && !kop().classList.contains('vol'), venster());
    w.eval('sluitKeuze()'); await stil(20);
    w.__doen.mapSluiten();
    /* Leesvenster: de naam zelf. */
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'n1111', velden: { naam: lang, notitie: 'x' } }]); await stil(50);
    (w.__doen.toonScherm('doen'), w.__doen.kiesMap('')); await stil(50);
    w.__doen.actieLezen(w.__doen.acties.find((a) => a.id === 'n1111')); await stil(50);
    const h = d.querySelector('#keuze .leesnaam');
    controle('leesvenster: de naam helemaal onder de knoppenrij, niet ingekort en geen knop (1 dec, avond)', !!h && h.textContent === '' + lang + '' && !h.classList.contains('kort') && !h.getAttribute('role') && !d.querySelector('#keuze .kop h3') && d.querySelector('#keuze .leesplek').textContent === '');
    w.close(); vensters.length = 0;
  }
  if (deel('5zBG lang indrukken op een inklapkop: alles in of uit; tril, ook bij een regel (3 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const tril = []; w.navigator.vibrate = (ms) => { tril.push(ms); return true; };
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Klussen' } }, { actie: 'nieuw', soort: 'item', id: 'i0001', velden: { naam: 'Gras maaien', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'i0002', velden: { naam: 'Lamp', lijst: 'l2222' } }, { actie: 'nieuw', soort: 'item', id: 'i0003', velden: { naam: 'Recept', soort: 'notitie', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'i0004', velden: { naam: 'Band plakken', lijst: 'l1111', klaar: w.__doen.tijdstipTekst(new Date()) } }], huis)); await rust(2500);
    /* Zoals een vinger: pointerdown, wachten, pointerup en de klik op wat er dan op die plek staat (opnieuw getekend: de nieuwe kop). */
    const druk = async (zoek, ms) => { const el = zoek(); const e = new w.Event('pointerdown', { bubbles: true }); Object.defineProperties(e, { pointerType: { value: 'touch' }, isPrimary: { value: true }, clientX: { value: 50 }, clientY: { value: 50 }, pointerId: { value: 1 } }); el.dispatchEvent(e); await slaap(ms); const u = new w.Event('pointerup', { bubbles: true }); Object.defineProperties(u, { pointerType: { value: 'touch' }, pointerId: { value: 1 } }); el.dispatchEvent(u); zoek().dispatchEvent(new w.MouseEvent('click', { bubbles: true })); await stil(30); };
    /* Lijsten: de klapknop */
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const open = (sl) => !w.eval("blokDicht('" + sl + "')");
    await druk(() => d.querySelector('[data-blok="lijst:l1111"] .kopbalk'), 600);
    controle('Lijsten: lang indrukken op een kop = de klapknop (alles dicht), met een tril; de klik erna klapt niet nog eens', !open('lijst:l1111') && !open('lijst:l2222') && tril.length === 1 && tril[0] === 25, JSON.stringify(tril));
    await druk(() => d.querySelector('[data-blok="lijst:l2222"] .kopbalk'), 600);
    controle('nog eens: alles weer open (zoals de klapknop)', open('lijst:l1111') && open('lijst:l2222'));
    await druk(() => d.querySelector('[data-blok="lijst:l2222"] .kopbalk'), 100);
    controle('kort tikken: alleen die ene kop', open('lijst:l1111') && !open('lijst:l2222'));
    /* een filterknop lang indrukken (4 dec): Per lijst <-> Eén lijst; het filter blijft */
    { const voor = w.__doen.platLijst, f = w.__doen.lijstenStand.filter;
      await druk(() => d.querySelector('#doenFilters button[aria-pressed="true"]'), 600); // 10 dec: alleen het gekozen filter
      controle('filterknop lang indrukken: wisselt tussen Per lijst en Eén lijst, het filter blijft', w.__doen.platLijst === !voor && w.__doen.lijstenStand.filter === f, w.__doen.platLijst + ' ' + w.__doen.lijstenStand.filter);
      await druk(() => d.querySelector('#doenFilters button[aria-pressed="true"]'), 600);
      controle('nog eens: terug', w.__doen.platLijst === voor);
      const g0 = w.__doen.gekozen; w.eval("gekozen = ''; afgeleid(); tekenLijsten()"); await stil(30);
      await druk(() => d.querySelectorAll('#doenFilters button')[0], 600);
      controle('Zonder map (geen lijsten): lang indrukken wisselt de indeling niet', w.__doen.platLijst === voor);
      w.eval("gekozen = '" + g0 + "'; afgeleid(); tekenLijsten()"); await stil(30); }
    /* lijstscherm: Acties en Notities */
    (w.__doen.toonScherm('mappen'), w.__doen.mapOpenen(huis), w.__doen.lijstOpenen('l1111')); await stil(50);
    const ms = () => [...d.querySelectorAll('#mapScherm button.kopbalk[aria-expanded]')].map((k) => k.getAttribute('aria-expanded')).join();
    controle('lijstscherm: twee koppen open', ms() === 'true,true', ms());
    await druk(() => d.querySelector('#mapScherm button.kopbalk[aria-expanded]'), 600);
    controle('lijstscherm: lang indrukken klapt alle koppen dicht', ms() === 'false,false', ms());
    await druk(() => d.querySelector('#mapScherm button.kopbalk[aria-expanded]'), 600);
    controle('en weer open', ms() === 'true,true', ms());
    /* Mappen: lang indrukken op Huidig (zelf geen klapkop) klapt de andere koppen */
    for (const n of ['Werk', 'Club']) { d.getElementById('kopMap').click(); await stil(30); const mv = d.getElementById('mapTekst'); mv.value = n; mv.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); }
    await kiesMapNaam(w, d, 'Huis'); w.eval("toonScherm('mappen'); tekenMappen()"); await stil(30);
    const mk = () => [...d.querySelectorAll('#mapLijst :is(button.kopbalk[aria-expanded], .kopbalk.klapbaar)')].map((k) => (k.hasAttribute('aria-expanded') ? k : k.querySelector('[aria-expanded]')).getAttribute('aria-expanded')).join();
    const voorM = mk();
    await druk(() => [...d.querySelectorAll('#mapLijst .kopbalk')].find((k) => /Huidig/.test(k.textContent)), 600);
    controle('Mappen: lang indrukken op Huidig klapt de koppen (dicht)', voorM.length > 0 && /true/.test(voorM) && !/true/.test(mk()), voorM + ' -> ' + mk());
    /* Instellingen: lang indrukken doet niets */
    { d.getElementById('tab-instellingen').click(); await stil(30); const n = tril.length;
      await druk(() => d.querySelector('#scherm-instellingen .kopbalk'), 600);
      controle('Instellingen: lang indrukken op een kop doet niets (geen tril)', tril.length === n); d.getElementById('tab-doen').click(); await stil(30); }
    /* een regel lang indrukken: ook de tril */
    const n = tril.length;
    (w.__doen.toonScherm('doen'), w.__doen.tekenLijsten()); await stil(30);
    const rij = d.querySelector('#doenLijst .actierij[data-id="i0001"]');
    const e = new w.Event('pointerdown', { bubbles: true }); Object.defineProperties(e, { pointerType: { value: 'touch' }, isPrimary: { value: true }, clientX: { value: 50 }, clientY: { value: 50 }, pointerId: { value: 2 } }); rij.dispatchEvent(e); await slaap(600);
    controle('een actie lang indrukken: ook een tril van 25 ms', tril.length === n + 1 && tril[n] === 25, JSON.stringify(tril));
    w.close();
  }
  /* 5zBJ. Nieuw-knop in het leesvenster (4 dec): een bestaande actie zelf in Nieuw, ook met een datum; nog een tik haalt hem eruit;
     niet bij een notitie. In Nieuw zetten haalt de datum eraf; met een datum nooit in Nieuw (4 dec). */
  if (deel('5zBJ Nieuw-knop in het leesvenster')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); } await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.mapLijst().find((c) => c.naam === 'Huis').id;
    const vandaag = w.__doen.datumTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'c0001', velden: { naam: 'Met datum', datum: vandaag } }, { actie: 'nieuw', soort: 'item', id: 'c0002', velden: { naam: 'Wekelijks', datum: vandaag, herhaal: 'week' } }, { actie: 'nieuw', soort: 'item', id: 'c0003', velden: { naam: 'Gedachte', soort: 'notitie' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const blok = (k) => [...d.querySelectorAll('#doenLijst [data-blok="' + k + '"] .actierij .nm')].map((x) => x.firstChild.textContent).join();
    /* Nieuw staat niet meer in de kop van het leesvenster (8 dec); de handeling zelf (actieMerk) blijft: menu, vegen en het bewerkscherm. */
    const lees = async (id) => { w.__doen.actieLezen(w.__doen.zoekItem(id)); await stil(40); return d.querySelector('#keuze .merk-nieuw'); };
    const nieuw = async (id) => { w.eval("actieMerk(" + JSON.stringify(id) + ", 'inbox', '1')"); await stil(60); };
    let k = await lees('c0001');
    controle('leesvenster vanuit de lijst: geen Nieuw-knop meer (8 dec); geen punaise, ! en ↓ meer (17 dec)', !k && [...d.querySelectorAll('#keuze .kop .merkknop')].map((x) => x.getAttribute('aria-label')).join() === '', [...d.querySelectorAll('#keuze .kop .merkknop')].map((x) => x.getAttribute('aria-label')).join());
    w.__doen.sluitKeuze(); await stil(20);
    await nieuw('c0001');
    controle('in Nieuw gezet: de datum blijft (11 dec); alleen in Nieuw, niet in een ander blok of in Zonder periode', /Met datum/.test(blok('nieuw')) && w.__doen.zoekItem('c0001').inbox === true && w.__doen.zoekItem('c0001').datum !== ''
      && [...d.querySelectorAll('#doenLijst .actierij[data-id="c0001"]')].length === 1, blok('nieuw'));
    (w.__doen.lijstenStand.filter = 'ooit', w.__doen.tekenLijsten()); await stil(20);
    controle('Zonder periode: niet daar', !d.querySelector('#doenLijst .actierij[data-id="c0001"]'));
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    await nieuw('c0001');
    controle('nog een keer: uit Nieuw, met zijn datum', !/Met datum/.test(blok('nieuw')) && w.__doen.zoekItem('c0001').inbox === false && w.__doen.zoekItem('c0001').datum !== '', blok('nieuw'));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'c0001', veld: 'inbox', oud: '', nieuw: '1' }, { actie: 'zet', soort: 'item', id: 'c0001', veld: 'datum', oud: w.__doen.zoekItem('c0001').datum, nieuw: w.__doen.datumTekst(new Date()) }], w.__doen.zoekItem('c0001').b)); await stil(60);
    controle('nieuw=1 mét een datum: in Nieuw (11 dec: een eigen status)', /Met datum/.test(blok('nieuw')) && w.__doen.zoekItem('c0001').inbox === true, blok('nieuw'));
    (w.__doen.lijstenStand.filter = 'nu', w.__doen.tekenLijsten()); await stil(20);
    { const rij = d.querySelector('#doenLijst .actierij[data-id="c0001"]');
      controle('in het filter Nu: op zijn datum, één keer, met het inbox-teken; geen blok Nieuw', !!rij && !!rij.querySelector('.innieuw') && !d.querySelector('#doenLijst [data-blok="nieuw"]') && d.querySelectorAll('#doenLijst .actierij[data-id="c0001"]').length === 1, JSON.stringify([!!rij, rij && rij.innerHTML.slice(0, 300), !!d.querySelector('#doenLijst [data-blok="nieuw"]')])); }
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    await nieuw('c0002');
    controle('herhalend in Nieuw: datum en herhalen blijven (11 dec)', /Wekelijks/.test(blok('nieuw')) && w.__doen.zoekItem('c0002').datum !== '' && w.__doen.zoekItem('c0002').herhaal !== '', blok('nieuw'));
  }

  /* 5zBK. Nieuw met een lijst (4 dec): in het lijstscherm zichtbaar met het Nieuw-teken achter de naam; een tik gaat naar het blok Nieuw. */
  if (deel('5zBK Nieuw-teken in het lijstscherm, tik naar Nieuw')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); } await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.mapLijst().find((c) => c.naam === 'Huis').id;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'd0001', velden: { naam: 'Snoeien', lijst: 'l2222', inbox: '1' } }, { actie: 'nieuw', soort: 'item', id: 'd0002', velden: { naam: 'Harken', lijst: 'l2222' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); w.eval("lijstenStand.filter = 'alles'; blokZet('nieuw', false); tekenLijsten()"); await stil(20);
    controle('in het blok Nieuw zelf geen teken; niet in een ander blok', !!d.querySelector('#doenLijst [data-blok="nieuw"] .actierij[data-id="d0001"]') && !d.querySelector('#doenLijst .innieuw') && d.querySelectorAll('#doenLijst .actierij[data-id="d0001"]').length === 1);
    w.eval("blokZet('nieuw', true); lijstenStand.filter = 'nu'; tekenLijsten()"); await stil(20);
    d.getElementById('tab-mappen').click(); await stil(30); w.__doen.mapOpenen(huis); await stil(60); w.__doen.lijstOpenen('l2222'); await stil(60);
    const r = d.querySelector('#mapScherm .actierij[data-id="d0001"]');
    controle('lijstscherm: zichtbaar met het Nieuw-teken achter de naam; een gewone actie zonder', !!r && !!r.querySelector('.nmrij .nm + .innieuw') && r.querySelector('.innieuw').getAttribute('aria-label') === 'in Nieuw' && !!d.querySelector('#mapScherm .actierij[data-id="d0002"]') && !d.querySelector('#mapScherm .actierij[data-id="d0002"] .innieuw'));
    r.querySelector('.innieuw').click(); await stil(80);
    controle('tik op het teken: Lijsten, Alles, blok Nieuw open met de actie', !d.getElementById('scherm-doen').hidden && d.getElementById('mapScherm').hidden && w.__doen.lijstenStand.filter === 'alles' && !!d.querySelector('#doenLijst [data-blok="nieuw"] .actierij[data-id="d0001"]') && d.getElementById('actieScherm').hidden);
  }

  /* 5zBP. Bij Alles: Vastgezet bovenaan, Nieuw er direct onder (4 dec). */
  if (deel('5zBP Vastgezet boven Nieuw')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); } await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.mapLijst().find((c) => c.naam === 'Huis').id;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'e0001', velden: { naam: 'Vast iets', vast: '1' } }, { actie: 'nieuw', soort: 'item', id: 'e0002', velden: { naam: 'Binnen', inbox: '1' } }, { actie: 'nieuw', soort: 'item', id: 'e0003', velden: { naam: 'Gewoon' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const volg = [...d.querySelectorAll('#doenLijst [data-blok]')].map((x) => x.dataset.blok).filter((x, i, a) => a.indexOf(x) === i);
    controle('volgorde: Vastgezet, dan Nieuw, dan de rest', volg[0] === 'vast' && volg[1] === 'nieuw', volg.join());
    controle('koppen Vastgezet en Nieuw: alleen het icoon, het woord voor de schermlezer (7 dec)', ['vast', 'nieuw'].every((b) => { const k = d.querySelector('[data-blok="' + b + '"] .pinkop'); return !!k && !!k.querySelector('svg') && !!k.querySelector('.vh') && !k.querySelector(':scope > span:not(.vh)'); }));
  }

  /* 5zCQ. Vegen instelbaar (6 dec): Instellingen › Vegen, per apparaat, drie groepen (acties en notities, Gedaan,
     Archief); standaard zoals voorheen. */
  if (deel('5zCQ vegen instelbaar (6 dec)')) {
    const od = onedrive('actie;Melk\nactie;Brood;klaar=2026-12-01T10:00\n'), idb = new (require('fake-indexeddb').IDBFactory)();
    let w = await start(od, true, idb); await rust(1500); let d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(40);
    const knop = (g, x) => d.getElementById('vegen-' + g + '-' + x), tekst = (g, x) => knop(g, x).querySelector('span').textContent;
    const kies = async (g, x, naam) => { knop(g, x).click(); await stil(30); const ops = [...d.querySelectorAll('#keuze .optie')].map((o) => o.textContent.trim()); [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === naam).click(); await stil(40); return ops; };
    const std = ['open-r', 'open-l', 'open-h', 'gedaan-r', 'gedaan-l', 'gedaan-h'].map((k) => tekst(...k.split('-'))).join();
    controle('blok Vegen (per apparaat): twee groepen (7 dec); In Gedaan rechts Terugzetten (16 dec), links Leesvenster, vasthouden Menu (7 dec)', !!d.querySelector('.blok[data-klap="vegen"] .pertel') && std === 'Afronden,Leesvenster,Menu,Terugzetten,Leesvenster,Menu' && d.querySelectorAll('#vegenKaart .vegenkop').length === 4 && [...d.querySelectorAll('#vegenKaart .vegenkop')].pop().textContent === 'Filterknoppen' && !knop('archief', 'r'), std);
    const o1 = await kies('open', 'r', 'Leesvenster'), o2 = await kies('gedaan', 'r', 'Leesvenster'), o3 = await kies('gedaan', 'l', 'Niets');
    controle('keuzes per groep; bewaard', o1.join() === 'Afronden,Leesvenster,Welke lijst?,Menu,Niets' && o2.join() === 'Terugzetten,Leesvenster,Verwijderen,Menu,Niets' && o3.join() === o2.join()
      && JSON.stringify(await w.__doen.kvGet('vegen')) === JSON.stringify({ v: 3, open: { r: 'lezen', l: 'lezen', h: 'menu', d: 'niets' }, gedaan: { r: 'lezen', l: 'niets', h: 'menu', d: 'niets' }, map: { r: 'fav', l: 'lezen', h: 'menu', d: 'niets' } }), [o1, o2, o3]);
    w.close(); w = await start(od, true, idb); await rust(1500); d = w.document; d.getElementById('tab-instellingen').click(); await stil(40);
    controle('na opnieuw starten (per apparaat): de gekozen handelingen', tekst('open', 'r') === 'Leesvenster' && tekst('gedaan', 'r') === 'Leesvenster' && tekst('gedaan', 'l') === 'Niets', [tekst('open', 'r'), tekst('gedaan', 'l')]);
    d.getElementById('tab-doen').click(); await stil(30); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(30);
    const rij = (n) => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.textContent.includes(n));
    const veeg = (r, dx) => veegRij(w, r, dx, 9);
    veeg(rij('Melk'), 160); await stil(250);
    const lees = d.getElementById('keuze') && d.querySelector('#keuze .leesnaam') ? d.querySelector('#keuze .leesnaam').textContent : '';
    controle('naar rechts op Leesvenster: het leesvenster, niet afgevinkt', lees === 'Melk' && w.__doen.zoekItem(rij('Melk').dataset.id).open, lees);
    w.__doen.sluitKeuze(); await stil(30);
    const act = (n) => w.eval('veegActies(document.querySelector(' + JSON.stringify('#doenLijst .actierij[data-id="' + rij(n).dataset.id + '"]') + '))');
    w.eval("gedaanOpenen()"); await stil(40); await archiefOpen(d);
    const ga = w.eval('veegActies(document.querySelector(\'#gedaanScherm .gedaanrij[data-bron="item"]\'))');
    controle('Gedaan naar rechts op Leesvenster: het oog; naar links op Niets: niet vegen; vasthouden het menu (7 dec)', ga.r.icoon === 'not' && typeof ga.r.doe === 'function' && !ga.l && ga.h.w === 'menu', [ga.r.icoon, !!ga.l]);
    ga.r.doe(); await stil(40);
    controle('… en opent het leesvenster', !!d.querySelector('#keuze .leesnaam') && d.querySelector('#keuze .leesnaam').textContent === 'Brood');
    w.__doen.sluitKeuze(); d.getElementById('tab-doen').click(); await stil(30);
    await kies2();
    async function kies2() { d.getElementById('tab-instellingen').click(); await stil(30); await kies('open', 'l', 'Niets'); await kies('open', 'h', 'Niets'); d.getElementById('tab-doen').click(); await stil(30); }
    const on = act('Melk');
    controle('Niets: geen handeling (naar links, vasthouden); de rechtermuisknop houdt Lezen', !on.l && !on.h && typeof on.lezen === 'function', [!!on.l, !!on.h]);
    { const r = rij('Melk'), ev = (t, x) => { const e = new w.MouseEvent(t, { bubbles: true, clientX: x, clientY: 200 }); Object.defineProperty(e, 'pointerId', { value: 10 }); Object.defineProperty(e, 'pointerType', { value: 'touch' }); Object.defineProperty(e, 'isPrimary', { value: true }); r.dispatchEvent(e); };
      ev('pointerdown', 300); ev('pointermove', 220); ev('pointermove', 140); const bezig = r.classList.contains('vegen'); ev('pointerup', 140); await stil(250);
      controle('naar links op Niets: de rij schuift niet en er opent niets', !bezig && !d.getElementById('keuze'), bezig); }
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'vq001', velden: { naam: 'Fiets', klaar: '2026-12-05T08:00' } }]); await stil(30);
    w.eval("gedaanOpenen()"); await stil(40); await archiefOpen(d);
    const lr = d.querySelector('#gedaanScherm .gedaanrij[data-id="vq001"]') || d.querySelector('#gedaanScherm .gedaanrij');
    const aa = lr ? w.eval('veegActies(document.querySelector("#gedaanScherm .gedaanrij[data-id=\'' + lr.dataset.id + '\']"))') : {};
    controle('gearchiveerd: dezelfde groep (rechts Leesvenster = het venster, links Niets, vasthouden Menu)', !!lr && !!aa.r && typeof aa.r.doe === 'function' && aa.r.icoon === 'not' && !aa.l && !!aa.h && aa.h.w === 'menu', lr ? [aa.r && aa.r.icoon, !!aa.l] : 'geen gedaanrij');
    w.close();
  }
  /* 5zCR. Rechtermuisknop (6 dec): eerst wat naar rechts en naar links vegen doen (Instellingen › Vegen), dan bij een
     open item vastzetten, belangrijk en onbelangrijk (de tekst zegt wat een klik doet); ook in Gedaan en Archief. */
  if (deel('5zCR rechtermuisknop volgt vegen, met pin, ! en pijl (6 dec)')) {
    const od = onedrive('actie;Melk\nactie;Kaas\nactie;Brood;klaar=2026-12-01T10:00\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(30);
    const rij = (n) => [...d.querySelectorAll('.actierij, .gedaanrij')].find((r) => r.textContent.includes(n));
    const menu = async (r) => { r.querySelector('.tekstknop, .nm, span').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 200 })); await stil(20);
      const m = d.querySelector('.rijmenu'); return m ? [...m.children].map((x) => x.classList.contains('menulijn') ? '|' : x.textContent).join(',') : ''; };
    const klik = async (naam) => { [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent === naam).click(); await stil(40); };
    const m1 = await menu(rij('Melk'));
    controle('open actie zonder map: Afronden (8 dec; was Afvinken), Leesvenster (geen Welke lijst?: zonder map niets te kiezen; 8 dec), lijn, Vastzetten, Belangrijk, Onbelangrijk', m1 === 'VandaagMorgenVastzettenBelangrijkOnbelangrijk,|,Afronden,Afronden en volgen,Leesvenster,Naar inbox,Uitstellen,|,Verwijderen', m1);
    await klik('Vastzetten'); await klik2();
    async function klik2() { await stil(30); }
    const m2 = await menu(rij('Melk'));
    controle('na Vastzetten: vast, en het menu zegt Losmaken', w.__doen.itemVan(w.__doen.zoekItem(rij('Melk').dataset.id)).vast === '1' && /Losmaken/.test(m2), m2);
    await klik('Belangrijk'); const m3 = await menu(rij('Melk'));
    { const mic = [...d.querySelectorAll('.rijmenu .menuiconen .mic')], vink = mic.map((b) => b.textContent + ':' + b.getAttribute('role') + ':' + b.getAttribute('aria-checked') + ':' + !!b.querySelector('.menuvink')).join();
      const kleur = (b) => b.querySelector('svg').getAttribute('stroke'), css = [...d.querySelectorAll('style')].map((x) => x.textContent).join('');
      controle('prioriteit in het rijmenu (13 dec): twee schakelaars naast de punaise, geen Neutraal; Belangrijk staat aan (aangevinkt, in zijn kleur), Onbelangrijk uit (grijs); geen kader en geen vinkje', vink === 'Vandaag:menuitemcheckbox:false:false,Morgen:menuitemcheckbox:false:false,Losmaken:menuitemcheckbox:true:false,Belangrijk:menuitemcheckbox:true:false,Onbelangrijk:menuitemcheckbox:false:false' && kleur(mic[3]) === w.eval('PRIO_KLEUR.hoog') && kleur(mic[4]) === w.eval('KLEUR.grijs') && !/\.menuiconen button\[aria-checked/.test(css) && w.__doen.itemVan(w.__doen.zoekItem(rij('Melk').dataset.id)).prio === 'hoog', vink + ' ' + kleur(mic[3]) + ' ' + kleur(mic[4])); }
    await klik('Leesvenster');
    controle('Belangrijk blijft Belangrijk heten (geen Niet belangrijk meer); Leesvenster opent het leesvenster', !/Niet belangrijk/.test(m3) && !!d.querySelector('#keuze .leesnaam') && d.querySelector('#keuze .leesnaam').textContent === 'Melk', m3);
    w.__doen.sluitKeuze(); await stil(30);
    { await menu(rij('Kaas')); await klik('Onbelangrijk'); const mk = await menu(rij('Kaas')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
      controle('Onbelangrijk gekozen: de iconen staan er nog (6 dec; 11 dec vast; 13 dec zonder Neutraal)', /VastzettenBelangrijkOnbelangrijk/.test(mk) && !/Neutraal/.test(mk) && w.__doen.itemVan(w.__doen.zoekItem(rij('Kaas').dataset.id)).prio === 'laag', mk);
      await menu(rij('Kaas')); await klik('Onbelangrijk');
      controle('nog een tik op de stand die aan staat zet hem uit: neutraal (13 dec)', !w.__doen.itemVan(w.__doen.zoekItem(rij('Kaas').dataset.id)).prio);
      await menu(rij('Kaas')); await klik('Belangrijk'); await menu(rij('Kaas')); await klik('Onbelangrijk');
      controle('Belangrijk en dan Onbelangrijk: de een vervangt de ander', w.__doen.itemVan(w.__doen.zoekItem(rij('Kaas').dataset.id)).prio === 'laag');
      await menu(rij('Kaas')); await klik('Onbelangrijk'); }
    /* Volg link (8 dec): in het menu van een open item met een link, direct onder Welke lijst?; opent de link; zonder link niet. */
    { w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'vl111', velden: { naam: 'Metlink', link: 'https://www.voorbeeld.nl/x' } }]); await stil(40);
      const geopend = []; w.open = (u, t, f) => { geopend.push([u, t, f].join('|')); return null; };
      const mm = await menu(rij('Metlink')), zonder = /Volg link/.test(m1);
      const kn = [...d.querySelectorAll('.rijmenu > *')].find((x) => x.textContent === 'Volg link'); if (kn) kn.click(); await stil(40);
      controle('Volg link: na Welke lijst?/Welke map? en Naar/Uit inbox (10 dec), boven Uitstellen (15 dec); opent de link in een nieuw tabblad; niet bij een item zonder link', /(Welke lijst\?|Welke map\?|Leesvenster),(Naar inbox|Uit inbox),Volg link,Uitstellen,\|/.test(mm) && geopend.join() === 'https://www.voorbeeld.nl/x|_blank|noopener,noreferrer' && !zonder && !d.querySelector('.rijmenu'), mm + ' ' + geopend.join());
      w.__doen.handelen([{ actie: 'weg', soort: 'item', id: 'vl111' }]); await stil(30); }
    /* Verwijderen onderaan het menu van een open item (8 dec): rood, met Ongedaan maken; niet bij een net afgevinkt item. */
    { w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'vw111', velden: { naam: 'Wegdoen' } }, { actie: 'nieuw', soort: 'item', id: 'vw222', velden: { naam: 'Krabbel', soort: 'notitie' } }]); await stil(40);
      const mn = await menu(rij('Krabbel')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
      await menu(rij('Wegdoen')); const kn = [...d.querySelectorAll('.rijmenu > *')].pop(), rood = kn.classList.contains('rood');
      kn.click(); await stil(40);
      const og = [...d.querySelectorAll('.melding')].find((x) => /Wegdoen verwijderd/.test(x.textContent));
      controle('Verwijderen: als laatste, rood, ook bij een notitie; het item is weg, melding met Ongedaan maken', rood && kn.textContent === 'Verwijderen' && /\|,Verwijderen$/.test(mn) && !rij('Wegdoen') && !!og, mn);
      [...og.querySelectorAll('button')].find((b) => /Ongedaan/.test(b.textContent)).click(); await stil(40);
      controle('Ongedaan maken: het item staat er weer', !!rij('Wegdoen')); }
    w.eval("gedaanOpenen()"); await stil(40); await archiefOpen(d);
    const m4 = await menu(rij('Brood')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    controle('in Gedaan: Terugzetten en Leesvenster (de gebaren)  en altijd Verwijderen (7 dec), geen Selecteren (15 dec), pin, ! of pijl', m4 === 'Terugzetten,Leesvenster,Volgen,Verwijderen', m4);
    d.getElementById('tab-doen').click(); await stil(30);
    rij('Kaas').querySelector('.rondje').click(); await stil(30);
    const m5 = await menu(rij('Kaas')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    controle('net afgevinkt: Terugzetten en Leesvenster (geen pin, ! of pijl, geen Welke lijst?)', m5 === 'Terugzetten,Leesvenster', m5);
    const zetVegen = (o) => zetKeuze(w, 'vegen', Object.assign({}, w.__doen.KEUZES.vegen.waarde(), { open: Object.assign({}, w.__doen.KEUZES.vegen.waarde().open, o) }));
    { await zetVegen({ h: 'niets', d: 'lijst' }); const m6 = await menu(rij('Melk')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
      await zetVegen({ d: 'lezen' }); const m7 = await menu(rij('Melk')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
      await zetVegen({ h: 'lijst', d: 'niets' });
      controle('het menu hangt niet meer af van vegen (16 dec: instelbaar in Menu\'s): met andere gebaren hetzelfde menu, elke keuze één keer', m6 === m7 && m6.split(',').filter((x) => x === 'Leesvenster').length === 1, m6 + ' / ' + m7); }
    await slaap(1800); await stil(30);
    await zetVegen({ r: 'lezen' }); const m6 = await menu(rij('Melk')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    controle('naar rechts en naar links allebei Leesvenster: één keer in het menu, en Afronden staat er gewoon (het menu volgt Menu\'s, niet vegen; 16 dec)', m6.split(',').filter((x) => x === 'Leesvenster').length === 1 && m6.split(',').indexOf('Afronden') !== -1, m6);
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'rm001', velden: { naam: 'Fiets', klaar: new Date(Date.now() - 864e5).toISOString().slice(0, 16) } }]); await stil(30);
    w.eval("gedaanOpenen()"); await stil(40); await archiefOpen(d);
    const m7 = await menu(rij('Fiets')), weg = [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent === 'Verwijderen');
    controle('in het Archief: Terugzetten, Leesvenster, Volgen en altijd Verwijderen (rood, 7 dec; geen Selecteren, 15 dec)', m7 === 'Terugzetten,Leesvenster,Volgen,Verwijderen' && !!weg && weg.classList.contains('rood'), m7);
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    w.close();
  }
  /* 5zCS. Welke lijst? (6 dec): geen ster achter de namen onder Favorieten; in de bovenste inklapkop alles in- of
     uitklappen (Favorieten, Lijsten, Overig). */
  if (deel('5zCS Welke lijst: geen ster onder Favorieten, alles klappen (6 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l5551', velden: { naam: 'Tuin', fav: '1' } }, { actie: 'nieuw', soort: 'lijst', id: 'l5552', velden: { naam: 'Boodschappen' } },
      { actie: 'nieuw', soort: 'lijst', id: 'l5553', velden: { naam: 'Zolder', prio: 'laag' } }, { actie: 'nieuw', soort: 'item', id: 'a5551', velden: { naam: 'Gras' } }], huis)); await rust(2500);
    w.eval("lijstWisselen(zoekItem('a5551'))"); await stil(40);
    const koppen = () => [...d.querySelectorAll('#keuze .uitklapper')].map((k) => k.querySelector('span').textContent + ':' + ((k.querySelector('[aria-expanded]') || k).getAttribute('aria-expanded'))).join();
    const fav = [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.includes('Tuin'));
    const ak = () => d.querySelector('#keuze .uitklapper .alleskl');
    controle('Favorieten: Tuin zonder ster; alles klappen in de bovenste kop (Favorieten)', !!fav && !fav.querySelector('.blokmerk') && !!ak() && ak().closest('.uitklapper').querySelector('span').textContent === 'Favorieten' && ak().getAttribute('aria-label') === 'Alles dichtklappen', koppen());
    ak().click(); await stil(30); controle('Welke lijst?: één tik klapt alles dicht', koppen() === 'Favorieten:false,Lijsten:false,Overig:false', koppen()); ak().click(); await stil(30);
    const k1 = koppen(), l1 = ak().getAttribute('aria-label');
    ak().click(); await stil(30);
    const k2 = koppen();
    controle('alles open (dan "Alles dichtklappen"), nog eens: alles dicht', k1 === 'Favorieten:true,Lijsten:true,Overig:true' && l1 === 'Alles dichtklappen' && k2 === 'Favorieten:false,Lijsten:false,Overig:false', [k1, k2]);
    d.querySelector('#keuze .uitklapper .uitklappijl').click(); await stil(30);
    const k3 = koppen(); d.querySelector('#keuze .uitklapper.klapbaar > span').click(); await stil(30);
    controle('het pijltje en een tik op de kop klappen alleen Favorieten', k3 === 'Favorieten:true,Lijsten:false,Overig:false' && koppen() === 'Favorieten:false,Lijsten:false,Overig:false', [k3, koppen()]);
    const zolder = [...d.querySelectorAll('#keuze .uitklapper')].find((k) => /Overig/.test(k.textContent)); zolder.click(); await stil(30);
    const z = [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.includes('Zolder'));
    controle('Overig: het pijltje (↓) achter de kop, niet achter Zolder (6 dec)', !!z && !z.querySelector('.blokmerk') && !!zolder.querySelector('.blokmerk'));
    w.close();
  }
  /* 5zCV. Zoeken na @map of @map lijst (6 dec): na een complete lijstnaam een zoekterm in die lijst; tekst waarmee geen
     lijst begint: zoeken in de hele map; "?" en daarna een zoekterm: in Lijst?; naam en notitie. */
  if (deel('5zCV zoeken na @map en @map lijst (6 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l7771', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l7772', velden: { naam: 'Tuin achter' } }, { actie: 'nieuw', soort: 'lijst', id: 'l7773', velden: { naam: 'Klussen' } },
      { actie: 'nieuw', soort: 'item', id: 'v7771', velden: { naam: 'Hek verven', notitie: 'blauwe verf', lijst: 'l7771' } }, { actie: 'nieuw', soort: 'item', id: 'v7772', velden: { naam: 'Gras maaien', lijst: 'l7771' } },
      { actie: 'nieuw', soort: 'item', id: 'v7773', velden: { naam: 'Hek repareren', lijst: 'l7772' } }, { actie: 'nieuw', soort: 'item', id: 'v7774', velden: { naam: 'Bel schilder', notitie: 'verf kopen', lijst: 'l7773' } },
      { actie: 'nieuw', soort: 'item', id: 'v7775', velden: { naam: 'Hek bestellen' } }, { actie: 'nieuw', soort: 'item', id: 'v7776', velden: { naam: 'Fiets plakken' } }, { actie: 'nieuw', soort: 'item', id: 'v7777', velden: { naam: 'Tuin sproeien' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30);
    const vak = d.getElementById('doenTekst');
    const blokken = () => [...d.querySelectorAll('#doenLijst .blok')].map((b) => b.querySelector('.kopnaam').textContent + ':' + [...b.querySelectorAll('.zoekrij .nm')].map((x) => [...x.childNodes].filter((n) => n.nodeType === 3 || n.nodeName === 'MARK').map((n) => n.textContent).join('')).join('+')).join(' | ');
    const typ = async (x) => { vak.focus(); vak.value = x; vak.dispatchEvent(new w.Event('input')); await stil(30); vak.blur(); await stil(20); };
    await typ('@Huis =Tuin hek');
    controle('"@Huis =Tuin hek": alleen in Tuin, alleen wat hek bevat', blokken() === 'Huis · Tuin:Hek verven', blokken());
    await typ('@Huis =Tuin achter hek');
    controle('"@Huis =Tuin achter hek": de langste lijstnaam (Tuin achter), dan de zoekterm', blokken() === 'Huis · Tuin achter:Hek repareren', blokken());
    await typ('@Huis verf');
    controle('"@Huis verf": geen lijst begint zo: zoeken in de hele map, ook in de notitie', blokken() === 'Huis · Klussen:Bel schilder | Huis · Tuin:Hek verven', blokken());
    await typ('@Huis =kl');
    controle('"@Huis =kl": een lijst begint zo: die lijst (nog aan het kiezen), geen zoekterm', blokken() === 'Huis · Klussen:Bel schilder', blokken());
    await typ('@Huis =? hek');
    controle('"@Huis =? hek": in Lijst?, met de zoekterm', blokken() === 'Huis · Lijst?:Hek bestellen', blokken());
    await typ('@Huis =Tuin');
    controle('"@Huis =Tuin" zonder zoekterm: Tuin (en niet Tuin achter, de hele naam)', blokken() === 'Huis · Tuin:Gras maaien+Hek verven', blokken());
    /* Eén regel (19 dec): "=" is altijd een lijst, een los woord altijd een zoekterm, ook als er een lijst zo heet. */
    await typ('@Huis Tuin');
    controle('"@Huis Tuin" (19 dec): een los woord is een zoekterm in de hele map, ook al heet een lijst zo', blokken() === 'Huis · Lijst?:Tuin sproeien', blokken());
    await typ('@Huis tu');
    controle('"@Huis tu": ook het begin van een lijstnaam is een zoekterm', blokken() === 'Huis · Lijst?:Tuin sproeien', blokken());
    await typ('@Huis ? hek');
    controle('"@Huis ? hek": de oude vorm voor Lijst? is weg (een zoekterm, hier zonder treffer)', !/Hek bestellen/.test(blokken()), blokken());
    await typ('@Huis = Tuin hek');
    controle('"@Huis = Tuin hek": een spatie na = mag', blokken() === 'Huis · Tuin:Hek verven', blokken());
    await kiesMapNaam(w, d, 'Huis'); d.getElementById('tab-doen').click(); await stil(30);
    await typ('=? hek');
    controle('"=? hek": Lijst? in deze map, met de zoekterm', /Lijst\?:Hek bestellen$/.test(blokken()) && blokken().indexOf('|') === -1, blokken());
    vak.focus(); vak.value = '@Huis Tuin opruimen'; vak.dispatchEvent(new w.Event('input')); await stil(30); w.eval('actieToevoegen()'); await rust(300);
    { const n1 = [...w.__doen.modelVan(huis).items.values()].find((r) => r.naam === 'Tuin opruimen');
      controle('toevoegen "@Huis Tuin opruimen": het item heet Tuin opruimen en staat zonder lijst (niet "opruimen" in Tuin)', !!n1 && !n1.lijst, JSON.stringify([...w.__doen.modelVan(huis).items.values()].map((r) => r.naam + ':' + (r.lijst || ''))).slice(-90)); }
    vak.focus(); vak.value = '@Huis = Tuin Heg knippen'; vak.dispatchEvent(new w.Event('input')); await stil(30); w.eval('actieToevoegen()'); await rust(300);
    { const n2 = [...w.__doen.modelVan(huis).items.values()].find((r) => r.naam === 'Heg knippen');
      controle('toevoegen "@Huis = Tuin Heg knippen": Heg knippen in de lijst Tuin (ook met een spatie na =)', !!n2 && n2.lijst === 'l7771', JSON.stringify([...w.__doen.modelVan(huis).items.values()].map((r) => r.naam + ':' + (r.lijst || ''))).slice(-90)); }
    w.close();
  }
  /* 5zCW. Een herhalende actie die al eens is afgevinkt (klaar staat erop) is open: punaise, ! en ↓ in de kop van het
     bewerkscherm (6 dec; die ontbraken, de toets keek naar klaar in plaats van gedaan). */
  if (deel('5zCW bewerkscherm van een afgevinkte herhalende actie: punaise, ! en pijl (6 dec)')) {
    const od = onedrive('actie;Afas bijwerken;datum=2026-12-07;herhaal=week;klaar=2026-12-01T10:00\nactie;Brood;klaar=2026-12-01T10:00\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const id = (n) => w.eval('[...centraalModel.items.values()].find((r) => r.naam === ' + JSON.stringify(n) + ').id');
    w.__doen.actieOpenen(id('Afas bijwerken')); await stil(40);
    const n1 = d.querySelectorAll('#actieScherm .wdkop .merkknop').length;
    d.getElementById('actieMeer').click(); await stil(40); controle('herhalend en al eens afgevinkt: het rondje en de vlag in het bewerkscherm, Vastzetten in het menu', n1 === 2 && /Vastzetten/.test(d.querySelector('.rijmenu').textContent), n1); d.getElementById('actieMeer').click(); await stil(40);
    d.getElementById('actieDicht').click(); await stil(30);
    w.__doen.actieOpenen(id('Brood')); await stil(40);
    d.getElementById('actieMeer').click(); await stil(40); controle('gedaan (niet herhalend): geen Vastzetten', !!d.querySelector('.rijmenu') && !/Vastzetten/.test(d.querySelector('.rijmenu').textContent));
    w.close();
  }
  /* 5zCY. Lijsten (6 dec): ster of ↓ achter de lijstnaam in de blokkop (Instellingen › Lijsten, standaard aan, per apparaat);
     uit = zoals eerder. Geen extra koppen, de volgorde blijft. */
  if (deel('5zCY ster en pijl achter de lijstnaam in Lijsten (6 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin', fav: '1' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Klussen' } }, { actie: 'nieuw', soort: 'lijst', id: 'l3333', velden: { naam: 'Afval', prio: 'laag' } }], w.__doen.gekozen)); await rust(1500);
    d.getElementById('tab-doen').click(); await stil(30); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(30);
    const merk = (id) => { const k = d.querySelector('[data-blok="lijst:' + id + '"] .kopbalk .lnm .blokmerk'); return !k ? '-' : k.querySelector('.vh') ? k.querySelector('.vh').textContent : '?'; };
    const volg = () => [...d.querySelectorAll('#doenLijst [data-blok^="lijst:"] .lnm')].map((x) => x.childNodes[0].textContent).join();
    const st = [merk('l1111'), merk('l2222'), merk('l3333')].join('|'), v1 = volg();
    controle('altijd: ster achter Tuin, niets achter Klussen, ↓ achter Afval; volgorde favoriet, op naam, ↓ laatst; geen schakelaar meer', st === ', favoriet|-|, Overig' && v1 === 'Tuin,Klussen,Afval' && !d.getElementById('swLijstMerk') && !('lijstMerk' in w.eval('KEUZES')), [st, v1]);
    w.close();
  }
  /* 5zCZ. Dubbelklik (6 dec): Instellingen › Vegen › Dubbelklik, standaard Niets (dan opent een klik meteen). Ingesteld:
     een klik wacht even (geen tweede klik: alsnog het bewerkscherm), een dubbelklik doet de handeling; Enter blijft direct. */
  if (deel('5zCZ dubbelklik instelbaar (6 dec)')) {
    const od = onedrive('actie;Melk\nactie;Kaas\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(40);
    const knop = d.getElementById('vegen-open-d');
    controle('Dubbeltik in elke groep, standaard Niets (8 dec; 16 dec: overal Dubbeltik)', !!knop && knop.querySelector('span').textContent === 'Niets' && d.getElementById('vegen-gedaan-d').querySelector('span').textContent === 'Niets' && /^Dubbeltik$/.test(d.getElementById('vegen-open-dLabel').textContent));
    d.getElementById('tab-doen').click(); await stil(30); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(30);
    const rij = (n) => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.textContent.includes(n));
    const klik = (n) => rij(n).querySelector('.tekstknop').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    const bewerk = () => !d.getElementById('actieScherm').hidden;
    klik('Melk'); await stil(20);
    controle('Dubbelklik op Niets: een klik opent meteen het bewerkscherm', bewerk());
    w.__doen.actieDicht(); await stil(30);
    d.getElementById('tab-instellingen').click(); await stil(30); knop.click(); await stil(30);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === 'Afronden').click(); await stil(40);
    controle('Dubbelklik op Afronden: bewaard', (await w.__doen.kvGet('vegen')).open.d === 'vink');
    d.getElementById('tab-doen').click(); await stil(30);
    klik('Melk'); await slaap(60); const meteen = bewerk(); await slaap(400);
    controle('een klik: eerst even niets, dan alsnog het bewerkscherm', !meteen && bewerk(), meteen);
    w.__doen.actieDicht(); await stil(30);
    const id = rij('Kaas').dataset.id;
    klik('Kaas'); await slaap(40); klik('Kaas'); await slaap(2000); // afvinken: 1,5 s grijs, dan Gedaan
    controle('dubbelklik: afgevinkt, geen bewerkscherm', !bewerk() && !w.__doen.zoekItem(id).open, [bewerk(), w.__doen.zoekItem(id).open]);
    rij('Melk').querySelector('.tekstknop').click(); await stil(20);
    controle('Enter of toetsenbord (klik zonder telling): meteen het bewerkscherm', bewerk());
    w.__doen.actieDicht(); await stil(30);
    w.close();
  }
  /* 5zFR. Dubbeltik en een tik op een icoontje (17 dec): de uitgestelde tik ging naar het icoon zelf (een svg, zonder
     click), dus het bewerkscherm opende niet ("doel.click is not a function"). Nu naar de knop eromheen. */
  if (deel('5zFR dubbeltik: tik op een icoon in de regel opent alsnog (17 dec)')) {
    const od = onedrive('actie;Melk\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const fouten = []; w.addEventListener('error', (e) => fouten.push(e.message));
    d.getElementById('tab-instellingen').click(); await stil(40);
    d.getElementById('vegen-open-d').click(); await stil(30);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === 'Afronden').click(); await stil(40);
    d.getElementById('tab-doen').click(); await stil(30);
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'dt001', velden: { naam: 'Brood', datum: w.datumTekst(new Date()) } }]); w.__doen.afgeleid();
    w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(40);
    const ic = d.querySelector('#doenLijst .actierij[data-id="dt001"] .tekstknop svg');
    controle('een regel met een icoontje (svg) in de tekstknop', !!ic);
    if (ic) ic.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    await slaap(450);
    controle('tik op het icoontje: na de wachttijd het bewerkscherm, geen fout', !d.getElementById('actieScherm').hidden && !fouten.length, fouten.join(' | '));
    w.close();
  }
  /* 5zFS. Zoeken op Lijsten ook in de notitie (17 dec): eerst alleen op de naam (anders dan / , Gedaan en het
     mapscherm). Gevonden in de notitie: dat stukje onder de naam; zoekvak leeg: weer de gewone regel. */
  if (deel('5zFS zoeken op Lijsten ook in de notitie, met het stukje (17 dec)')) {
    const od = onedrive('actie;Melk\n');
    const w = await start(od); await rust(1500); const d = w.document;
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'zn001', velden: { naam: 'Raam', notitie: 'Eerste regel\nmaat van het kozijn 120 bij 80' } },
      { actie: 'nieuw', soort: 'item', id: 'zn002', velden: { naam: 'Kozijn verven' } }]); w.__doen.afgeleid();
    d.getElementById('tab-doen').click(); await stil(30); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(30);
    const vak = d.getElementById('doenTekst'), typ = async (t) => { vak.value = t; vak.dispatchEvent(new w.Event('input', { bubbles: true })); await stil(80); };
    const rij = (id) => d.querySelector('#doenLijst .actierij[data-id="' + id + '"]'), not = (id) => { const n = rij(id) && rij(id).querySelector('.tekst > .notitie'); return n ? n.textContent : ''; };
    await typ('kozijn');
    controle('gevonden op de naam én in de notitie', !!rij('zn001') && !!rij('zn002') && !rij(w.__doen.acties.find((a) => a.naam === 'Melk').id));
    controle('gevonden in de notitie: het stukje rond de treffer onder de naam', /kozijn 120/.test(not('zn001')) && !!rij('zn001').querySelector('.notitie.stukje'), not('zn001'));
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'zn003', velden: { naam: 'Deur', notitie: 'Intro\n- hang bestellen bij leverancier' } }]); w.__doen.afgeleid();
    await typ('leverancier');
    controle('het stukje houdt de opmaak: een lijstregel met een bolletje, niet met "- " (17 dec, gemeld)', not('zn003').startsWith(w.eval('BOLLEN[0]')) && /hang bestellen/.test(not('zn003')), not('zn003'));
    await typ('');
    controle('zoekvak leeg: weer het begin van de notitie', not('zn001') === 'Eerste regel' || /^Eerste regel/.test(not('zn001')), not('zn001'));
    w.close();
  }
  /* 5zFW. Gevonden tekst markeren (17 dec, keuze A: geel): bij zoeken het gevonden stuk in een <mark>, in de naam en in
     het stukje notitie, zonder op hoofdletters of accenten te letten; zoekvak leeg: geen markering meer; # (tag) niet;
     ook in Gedaan. */
  /* 5zFX. De tweede tik op de gekozen periode (17 dec): Later → alleen morgen (de ring met de pijl), Alles → Eén lijst
     (de lijst zonder bolletjes), Ooit → alleen notities (het notitie-icoon); nog een tik terug; Herhaal heeft er geen. */
  if (deel('5zFX de tweede tik op Later, Alles en Ooit (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    { const E = w.Date, voor = ((3 - new Date().getDay() + 7) % 7) * 864e5; if (voor) { class D extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + voor); } static now() { return E.now() + voor; } } w.Date = D; } }
    const huis = w.__doen.gekozen, vandaag = w.eval('datumTekst(new Date())'), dag = (n) => w.eval('verschuif(' + JSON.stringify(vandaag) + ', ' + n + ', "dag")');
    w.__doen.handelen(w.__doen.metDoel([['tv1', 'Vandaag', vandaag], ['tv2', 'Morgen', dag(1)], ['tv3', 'Volgendeweek', dag(8)], ['tv4', 'Zonder', '']].map(([id, naam, datum]) => ({ actie: 'nieuw', soort: 'item', id, velden: datum ? { naam, datum } : { naam } }))
      .concat([{ actie: 'nieuw', soort: 'item', id: 'tv5', velden: { naam: 'Notje', soort: 'notitie' } }]), huis));
    w.eval('filterGebaar.d = "niets"');
    d.getElementById('tab-doen').click(); await stil(60);
    const knop = (k) => d.querySelector('#doenFilters .filter[data-filter="' + k + '"]'), namen = () => [...d.querySelectorAll('#scherm-doen .actierij .nm')].map((x) => x.textContent).sort().join();
    knop('later').click(); await stil(60); const later = namen();
    knop('later').click(); await stil(60);
    const pad = knop('later').querySelector('path'), ring = knop('later').querySelector('circle');
    controle('Later, nog een tik: alleen morgen (ook al valt morgen in deze week), de knop heet Morgen en telt 1, de ring met de pijl', later === 'Volgendeweek' && namen() === 'Morgen' && knop('later').getAttribute('aria-label') === 'Morgen, 1' && knop('later').dataset.tweede === 'morgen' && knop('later').dataset.uitleg === 'Morgen' && !!ring && !!pad && pad.getAttribute('d').indexOf('M10.25 8.5') === 0, later + ' / ' + namen() + ' ' + knop('later').getAttribute('aria-label'));
    knop('later').click(); await stil(60);
    controle('nog een tik: weer Later', namen() === 'Volgendeweek' && knop('later').getAttribute('aria-label') === 'Later, 1' && !knop('later').dataset.tweede, namen());
    /* Toetsenbord: Alt+7 op het gekozen Later is ook de tweede tik. */
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: '7', code: 'Digit7', altKey: true, bubbles: true, cancelable: true })); await stil(80);
    controle('Alt+7 op het gekozen Later: alleen morgen', namen() === 'Morgen' && w.__doen.lijstenStand.tweede === 'morgen', namen());
    knop('ooit').click(); await stil(60);
    controle('een ander filter kiezen zet de tweede tik uit: Ooit toont Zonder en Notje', namen() === 'Notje,Zonder' && !w.__doen.lijstenStand.tweede, namen());
    knop('ooit').click(); await stil(60);
    controle('Ooit, nog een tik: alleen notities, de knop heet "Alleen notities, 1" met het notitie-icoon', namen() === 'Notje' && knop('ooit').getAttribute('aria-label') === 'Alleen notities, 1' && knop('ooit').dataset.tweede === 'notities' && knop('ooit').querySelectorAll('path').length === 2 && !knop('ooit').querySelector('circle, rect'), namen() + ' ' + knop('ooit').getAttribute('aria-label'));
    knop('ooit').click(); await stil(60);
    controle('… en terug: Ooit', namen() === 'Notje,Zonder' && !knop('ooit').dataset.tweede, namen());
    knop('alles').click(); await stil(60); const plat0 = w.__doen.platLijst;
    knop('alles').click(); await stil(60);
    controle('Alles, nog een tik: Eén lijst (de lijst zonder bolletjes), de knop heet "Eén lijst"', w.__doen.platLijst === !plat0 && (plat0 || (knop('alles').dataset.tweede === 'een' && /^Eén lijst, /.test(knop('alles').getAttribute('aria-label')) && knop('alles').querySelectorAll('path').length === 1)), [plat0, w.__doen.platLijst, knop('alles').getAttribute('aria-label')].join());
    knop('alles').click(); await stil(60);
    controle('… en terug: Per lijst', w.__doen.platLijst === plat0 && (!!plat0 === !!knop('alles').dataset.tweede), String(w.__doen.platLijst));
    const h = d.querySelector('#doenFilters .filter.aanuit'); h.click(); await stil(60); h.click(); await stil(60);
    controle('Herhaal heeft geen tweede tik: aan en weer uit', !w.__doen.lijstenStand.herhaal && !w.__doen.lijstenStand.tweede);
    w.close();
  }
  /* 5zFZ. Selecteren op Lijsten (17 dec, punt 27, keuze B): Afronden in de balk, onder Meer de datum (Vandaag, Morgen,
     Volgende week, Kies periode…, Zonder datum), Welke lijst? en Welke map?; na een keuze stopt het selecteren; één
     melding met Ongedaan maken voor alles. */
  if (deel('5zFZ selecteren: afronden, datum, lijst, map (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Werk'); const werk = w.__doen.gekozen;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    const vandaag = w.eval('datumTekst(new Date())'), dag = (n) => w.eval('verschuif(' + JSON.stringify(vandaag) + ', ' + n + ', "dag")');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'sl001', velden: { naam: 'Tuin' } },
      { actie: 'nieuw', soort: 'item', id: 'si001', velden: { naam: 'Een', lijst: 'sl001', uitgesteld: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'si002', velden: { naam: 'Twee', datum: vandaag, herhaal: 'week' } },
      { actie: 'nieuw', soort: 'item', id: 'si003', velden: { naam: 'Notje', soort: 'notitie', inbox: '1' } }], huis)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40);
    w.eval("lijstenStand.filter = 'alles'; lijstenStand.dicht.clear(); gekoppeld = true"); w.__doen.tekenLijsten(); await stil(40);
    const sb = () => d.getElementById('lijstSelBalk'), rec = (id, b) => w.eval('modelVan(' + JSON.stringify(b || huis) + ')').items.get(id);
    /* Uitgesteld is standaard dicht: de sleutel zoals een tik hem zet (map:id). */
    const kies = async (...ids) => { w.eval('lijstenKiesStart()'); await stil(30); for (const id of ids) w.eval('lijstenStand').kies.add(huis + ':' + id); w.eval('lijstenKiesBij()'); await stil(10); };
    const meer = async (naam) => { sb().querySelector('.selmeer').click(); await stil(20); const k = [...d.querySelectorAll('.rijmenu [role="menuitem"]')].find((b) => b.textContent.trim() === naam); if (k) k.click(); await stil(40); return !!k; };
    const ongedaan = async () => { const b = [...d.querySelectorAll('.melding button')].find((x) => x.textContent.includes('Ongedaan')); if (b) b.click(); await stil(60); return !!b; };
    await kies();
    controle('de balk: kruisje, aantal, Meer (alles eronder); zonder keuze verstopt', [...sb().querySelector('.selrij').children].map((x) => x.classList[0]).join() === 'selstop,seltal,selmeer' && sb().querySelector('.selmeer').classList.contains('verstopt') && sb().querySelector('.selmeer').getAttribute('aria-haspopup') === 'menu');
    d.querySelector('#doenLijst .actierij[data-id="si003"]').click(); await stil(10); w.eval('lijstenStand').kies.add(huis + ':si001'); w.eval('lijstenKiesBij()');
    sb().querySelector('.selmeer').click(); await stil(20);
    const m1 = [...d.querySelectorAll('.rijmenu [role="menuitem"]')].map((b) => b.textContent.trim());
    controle('Meer: Afronden, Vandaag, Morgen, Volgende week, Kies periode…, Zonder datum, Welke lijst?, Welke map?, Bewaren als tekst', m1.join() === 'Afronden,Vandaag,Morgen,Volgende week,Kies periode…,Zonder datum,Welke lijst?,Welke map?,Bewaren als tekst', m1.join());
    [...d.querySelectorAll('.rijmenu [role="menuitem"]')].find((b) => b.textContent.trim() === 'Morgen').click(); await stil(60);
    controle('Morgen: de actie op morgen, niet meer uitgesteld; de notitie overgeslagen; selecteren gestopt; melding "1 item op morgen."', rec('si001').datum === dag(1) && !rec('si001').uitgesteld && !rec('si003').datum && !w.eval('lijstenStand.kies') && /1 item op morgen\./.test(d.querySelector('.melding').textContent), [rec('si001').datum, rec('si001').uitgesteld, d.querySelector('.melding') && d.querySelector('.melding').textContent].join());
    await ongedaan();
    controle('Ongedaan maken: weer zonder datum en uitgesteld', !rec('si001').datum && rec('si001').uitgesteld === '1');
    await kies('si001', 'si002'); await meer('Kies periode…');
    const kp = d.getElementById('keuze');
    controle('Kies periode: het venster met de periodeknoppen en de regel eronder zoals in het bewerkscherm, en Zetten', !!kp && !!kp.querySelector('.periodeblader.blader') && kp.querySelectorAll('.segment button').length === 5 && /Zetten/.test(kp.querySelector('.knop').textContent));
    [...kp.querySelectorAll('.segment button')].find((b) => b.textContent.includes('Mnd')).click(); await stil(20);
    d.getElementById('keuze').querySelector('.periodeblader button[aria-label="Later"]').click(); await stil(20);
    const maand = w.eval('verschuif(naarSoort(' + JSON.stringify(vandaag) + ', "maand", ' + JSON.stringify(vandaag) + '), 1, "maand")');
    d.getElementById('keuze').querySelector('.knop').click(); await stil(60);
    controle('Maand, één verder, Zetten: beide op volgende maand; de herhaling per week past niet bij een maand en wordt per maand', !d.getElementById('keuze') && rec('si001').datum === maand && rec('si002').datum === maand && rec('si002').herhaal === 'maand', [rec('si001').datum, rec('si002').datum, rec('si002').herhaal, maand].join());
    await ongedaan();
    controle('… en Ongedaan maken: alles terug, ook de herhaling', !rec('si001').datum && rec('si002').datum === vandaag && rec('si002').herhaal === 'week');
    await kies('si002', 'si003'); await meer('Welke lijst?');
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.includes('Tuin')).click(); await stil(60);
    controle('Welke lijst?: beide naar Tuin, de notitie uit Nieuw; melding "2 items naar Tuin."', rec('si002').lijst === 'sl001' && rec('si003').lijst === 'sl001' && !rec('si003').inbox && /2 items naar Tuin\./.test(d.querySelector('.melding').textContent));
    await ongedaan();
    controle('… en terug: zonder lijst, de notitie weer in Nieuw', !rec('si002').lijst && !rec('si003').lijst && rec('si003').inbox === '1');
    /* Eerst belangrijk, vastgezet en uitgesteld erop: Afronden haalt dat weg, Ongedaan maken zet het terug. */
    w.__doen.handelen(w.__doen.metDoel([['si001', 'prio', 'hoog'], ['si001', 'vast', '1'], ['si002', 'uitgesteld', '1']].map(([id, veld, nieuw]) => ({ actie: 'zet', soort: 'item', id, veld, oud: rec(id)[veld] || '', nieuw })), huis)); await stil(30);
    const alles = () => JSON.stringify(['si001', 'si002'].map((id) => w.eval('recordNaarJson("item", modelVan(' + JSON.stringify(huis) + ').items.get("' + id + '"))'))), voorAf = alles();
    await kies('si001'); w.eval('lijstenStand').kies.add(huis + ':si002'); w.eval('lijstenKiesBij()'); await meer('Afronden'); await stil(20);
    const kopie = [...w.eval('modelVan(' + JSON.stringify(huis) + ')').items.values()].find((x) => x.van === 'si002');
    controle('Afronden: de gewone is gedaan, de herhalende schuift door met een gedane kopie; melding "2 items afgerond."', !!rec('si001').klaar && rec('si002').datum === dag(7) && !!kopie && !!kopie.klaar && /2 items afgerond\./.test(d.querySelector('.melding').textContent), [rec('si001').klaar, rec('si002').datum, !!kopie].join());
    await ongedaan();
    const kopie2 = [...w.eval('modelVan(' + JSON.stringify(huis) + ')').items.values()].find((x) => x.van === 'si002');
    controle('… en Ongedaan maken: beide weer open, de herhalende weer op vandaag, de kopie weg', !rec('si001').klaar && !rec('si002').klaar && rec('si002').datum === vandaag && !kopie2, [rec('si001').klaar, rec('si002').datum, !!kopie2].join());
    controle('… en alles precies zoals ervoor, ook belangrijk, vastgezet en uitgesteld', alles() === voorAf && /prio/.test(voorAf) && /vast/.test(voorAf) && /uitgesteld/.test(voorAf), voorAf + ' / ' + alles());
    /* Is een van de twee intussen al weer open gezet, dan blijft die zoals hij is. */
    await kies('si001'); w.eval('lijstenStand').kies.add(huis + ':si002'); w.eval('lijstenKiesBij()'); await meer('Afronden'); await stil(20);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'si001', veld: 'klaar', oud: rec('si001').klaar, nieuw: '' }], huis)); await stil(20); await ongedaan();
    controle('… staat er een intussen al weer open, dan blijft die zoals hij is; de andere gaat terug', !rec('si001').klaar && !rec('si001').prio && !rec('si001').vast && !rec('si002').klaar && rec('si002').datum === vandaag, alles());
    w.__doen.handelen(w.__doen.metDoel([['si001', 'prio'], ['si001', 'vast'], ['si002', 'uitgesteld']].map(([id, veld]) => ({ actie: 'zet', soort: 'item', id, veld, oud: rec(id)[veld] || '', nieuw: '' })), huis)); await stil(30);
    await kies('si001', 'si003'); await meer('Welke map?');
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.includes('Werk')).click(); await stil(120);
    controle('Welke map?: beide naar Werk, zonder lijst; melding "2 items staan nu in Werk."', !rec('si001') && !!rec('si001', werk) && !rec('si001', werk).lijst && !!rec('si003', werk) && /2 items staan nu in Werk\./.test(d.querySelector('.melding').textContent), d.querySelector('.melding') && d.querySelector('.melding').textContent);
    await ongedaan(); await stil(60);
    controle('… en Ongedaan maken: terug in Huis, weer in Tuin', !!rec('si001') && rec('si001').lijst === 'sl001' && !!rec('si003') && !rec('si001', werk));
    await kies('si002'); await meer('Welke map?');
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.includes('Werk')).click(); await stil(120);
    controle('Welke map? met één item: "1 item staat nu in Werk." (18 dec, review punt 13)', /1 item staat nu in Werk\./.test(d.querySelector('.melding').textContent), d.querySelector('.melding').textContent);
    await ongedaan(); await stil(60);
    w.close();
  }
  /* 5zG0. De focus na een verdwenen regel (17 dec, keuze A): naar de volgende regel, bij de laatste de regel erboven;
     ook na het bewerkscherm. */
  if (deel('5zG0 focus naar de volgende regel na verwijderen (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    w.__doen.handelen(w.__doen.metDoel(['Aap', 'Beer', 'Cobra', 'Das'].map((naam, i) => ({ actie: 'nieuw', soort: 'item', id: 'fv00' + i, velden: { naam } })), w.__doen.gekozen)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40); w.eval("lijstenStand.filter = 'alles'"); w.__doen.tekenLijsten(); await stil(40);
    const knop = (naam) => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === naam).querySelector('.tekstknop');
    const op = () => { const r = d.activeElement && d.activeElement.closest('.actierij'); return r ? r.querySelector('.nm').textContent : '-'; };
    const weg = async (naam) => { knop(naam).focus(); w.eval('veegActies')(knop(naam).closest('.actierij')).wegOnder.doe(); await stil(60); };
    await weg('Beer');
    controle('verwijderen uit het menu: de focus op de volgende regel', op() === 'Cobra', op());
    await weg('Das');
    controle('de laatste regel: de focus op de regel erboven', op() === 'Cobra', op());
    knop('Aap').focus(); w.__doen.actieOpenen('fv000'); await stil(80); w.eval('actieVerwijderen()'); await stil(80);
    controle('verwijderen in het bewerkscherm: na sluiten de focus op de volgende regel', op() === 'Cobra', op());
    w.close();
  }
  /* 5zG1. Gevonden tekst ook geel als je het item opent (17 dec): het leesvenster (naam en notitie) en de notitie in de
     leesstand van het bewerkscherm, tot je hem verandert. Het naamveld (de laag erachter) meet de opmaaktest. */
  if (deel('5zG1 gevonden tekst geel in leesvenster en bewerkscherm (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'zl001', velden: { naam: 'Grasveld' } }, { actie: 'nieuw', soort: 'item', id: 'zg001', velden: { naam: 'Gras maaien', notitie: 'eerst het gras laten drogen', lijst: 'zl001' } }], w.__doen.gekozen)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40);
    const vak = d.getElementById('doenTekst'); vak.value = 'gras'; vak.dispatchEvent(new w.Event('input')); await stil(80);
    const a = () => w.__doen.acties.find((x) => x.id === 'zg001');
    w.eval('actieLezen')(a()); await stil(40);
    const k = d.getElementById('keuze'), mk = (el, sel) => [...el.querySelectorAll(sel + ' mark')].map((m) => m.textContent).join();
    controle('leesvenster: het gevonden stuk geel in de naam en in de notitie (niet in de regel met lijst en map)', mk(k, '.leesnaam') === 'Gras' && mk(k, '.notitievol') === 'gras', mk(k, '.leesnaam') + ' / ' + mk(k, '.notitievol'));
    w.eval('sluitKeuze()'); await stil(20);
    w.__doen.actieOpenen('zg001'); await stil(80);
    const nt = d.getElementById('actieNotitie'), lees = () => nt.parentNode.querySelector('.notlees');
    controle('bewerkscherm: de notitie in de leesstand met het gevonden stuk geel', !!lees() && mk(lees(), '') === 'gras', lees() && lees().innerHTML.slice(0, 120));
    nt.focus(); nt.value = 'eerst het gras laten drogen!'; nt.dispatchEvent(new w.Event('input')); nt.blur(); await stil(40);
    controle('… veranderd: de leesstand zonder geel', !!lees() && !lees().querySelector('mark'), lees() && lees().innerHTML.slice(0, 120));
    w.eval('actieDicht()'); await stil(40);
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); await stil(60); w.eval('actieLezen')(a()); await stil(40);
    controle('zonder zoeken: geen geel in het leesvenster', !d.getElementById('keuze').querySelector('mark'));
    w.close();
  }
  /* 5zG6. De tekens : (morgen) en [ (open vinkvakjes) (17 dec): : filtert op morgen en Later licht op met de ring met de
     pijl; . en : geven altijd een kader (ook als de knop gekozen is) en de knop doet dan niets; [ toont items met open
     vakjes, met het aantal in de regel, ook in het blok Gedaan / Archief en in Gedaan; het zoekmenu kent ze. */
  if (deel('5zG6 zoektekens : en [ en de rand bij . en : (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    const v = w.eval('datumTekst(new Date())'), dag = (n) => w.eval('verschuif(' + JSON.stringify(v) + ', ' + n + ', "dag")');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'tk001', velden: { naam: 'Vandaagje', datum: v } },
      { actie: 'nieuw', soort: 'item', id: 'tk002', velden: { naam: 'Morgentje', datum: dag(1), notitie: 'lijst\n[ ] a\n[x] b\n[ ] c' } },
      { actie: 'nieuw', soort: 'item', id: 'tk003', velden: { naam: 'Notitie met vak', soort: 'notitie', notitie: '[ ] een' } },
      { actie: 'nieuw', soort: 'item', id: 'tk004', velden: { naam: 'Alles af', notitie: '[x] klaar' } },
      { actie: 'nieuw', soort: 'item', id: 'tk005', velden: { naam: 'Gedaan met vak', klaar: v + 'T09:00', notitie: '[ ] nog' } },
      { actie: 'nieuw', soort: 'item', id: 'tk006', velden: { naam: 'Gedaan zonder vak', klaar: v + 'T08:00', notitie: '[x] af' } }], huis)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40); w.eval("lijstenStand.filter = 'alles'"); w.__doen.tekenLijsten(); await stil(30);
    const vak = d.getElementById('doenTekst'), typ = async (x) => { vak.value = x; vak.dispatchEvent(new w.Event('input')); await stil(60); };
    const namen = () => [...d.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.textContent).sort().join();
    const knop = (k) => d.querySelector('#doenFilters .filter[data-filter="' + k + '"]');
    await typ(':');
    controle(': alleen wat morgen speelt; Later licht op (ring met pijl, kader, doet niets)', namen() === 'Morgentje' && knop('later').classList.contains('licht') && knop('later').getAttribute('aria-disabled') === 'true' && knop('later').querySelector('path').getAttribute('d').indexOf('M10.25 8.5') === 0, namen());
    knop('later').click(); await stil(40);
    controle('… een tik op Later doet dan niets', w.eval('lijstenStand.filter') === 'alles' && vak.value === ':');
    await typ(''); knop('nu').click(); await stil(40); await typ('.');
    controle('. met Nu gekozen: een kader (geen vlak), de knop doet niets', knop('nu').classList.contains('licht') && !knop('nu').style.background && knop('nu').getAttribute('aria-disabled') === 'true' && namen() === 'Vandaagje', [knop('nu').style.background, namen()].join(' '));
    /* Het gekozen filter telt niet mee zolang . of : er staat (op zondag gaf : met Nu gekozen niets), en is er daarna weer. */
    const getal = (k) => knop(k).querySelector('.n').textContent, vlak = () => [...d.querySelectorAll('#doenFilters .filter[data-filter]')].filter((b) => b.style.background || b.getAttribute('aria-pressed') === 'true').length;
    for (const [gekozen, teken, wie, waar] of [['ooit', ':', 'Morgentje', 'later'], ['ooit', '.', 'Vandaagje', 'nu'], ['later', '.', 'Vandaagje', 'nu'], ['nu', ':', 'Morgentje', 'later'], ['ooit', ': morg', 'Morgentje', 'later']]) {
      await typ(''); knop(gekozen).click(); await stil(40); await typ(teken); controle(teken + ' met ' + gekozen + ' gekozen: toch alles van die dag, geen gekozen knop, en de knop die oplicht telt wat je ziet', namen() === wie && !vlak() && getal(waar) === '1' && knop(waar).classList.contains('licht'), [namen(), vlak(), getal(waar)].join(' '));
      knop('alles').click(); await stil(30); await typ(''); controle('… een tik op een andere knop doet dan niets, en leeg staat ' + gekozen + ' er weer', w.eval('lijstenStand.filter') === gekozen && knop(gekozen).getAttribute('aria-pressed') === 'true' && !d.querySelector('#doenFilters .licht, #doenFilters [aria-disabled]'), w.eval('lijstenStand.filter'));
    }
    await typ(''); knop('alles').click(); await stil(40); await typ('[');
    const tal = (id) => { const r = d.querySelector('#doenLijst [data-id="' + id + '"] .vaktal'); return r ? r.textContent.replace(/\D/g, '') : '-'; };
    const gblok = d.querySelector('#doenLijst [data-blok="zoekgedaan:rest"]');
    { const t2 = d.querySelector('#doenLijst [data-id="tk002"] .vaktal'), t3 = d.querySelector('#doenLijst [data-id="tk003"] .vaktal');
      controle('het aantal vooraan de datumregel; zonder datumregel een eigen regel onder de naam', !!t2 && t2.parentElement.classList.contains('wanneer') && t2.parentElement.firstElementChild === t2
        && !!t3 && t3.parentElement.classList.contains('vakregel') && !!t3.parentElement.previousElementSibling, (t2 && t2.parentElement.className) + ' / ' + (t3 && t3.parentElement.className)); }
    controle('[: alleen items met open vakjes, met het aantal in de regel; ook de gedane in het blok', namen() === 'Morgentje,Notitie met vak' && tal('tk002') === '2' && tal('tk003') === '1' && !!gblok && gblok.querySelectorAll('.gedaanrij').length === 1 && tal('tk005') === '1', namen() + ' ' + tal('tk002') + tal('tk003') + tal('tk005'));
    await typ('');
    controle('… zonder [: geen aantallen meer in de regels', !d.querySelector('#doenLijst .vaktal'));
    d.getElementById('doenLinks').click(); await stil(20);
    const menu = [...d.querySelectorAll('#tagLijst .menuicoon')].map((b) => b.dataset.menu).join('');
    controle('zoekmenu Lijsten: ook > : en [, in twee rijen', menu === '^!->.:&[#' && d.querySelectorAll('#tagLijst .menuiconen').length === 2, menu); w.eval('zoekMenuDicht()');
    d.getElementById('tab-gedaan').click(); await stil(60);
    const gz = d.getElementById('gedaanZoek'); gz.value = '['; gz.dispatchEvent(new w.Event('input')); w.eval('tekenLog()'); await stil(40);
    controle('Gedaan [: de gedane met open vakjes, met het aantal', [...d.querySelectorAll('#gedaanScherm .gedaanrij')].map((r) => r.dataset.id).join() === 'tk005' && !!d.querySelector('#gedaanScherm .gedaanrij .vaktal'));
    gz.value = ''; gz.dispatchEvent(new w.Event('input')); d.getElementById('gedaanLinks').click(); await stil(20);
    const gm = [...d.querySelectorAll('#tagLijst [data-menu]')].map((b) => b.dataset.menu).join('');
    controle('zoekmenu Gedaan: / * @ en = als regels, dan > & [ #', gm === '/*@=>&[#', gm); w.eval('zoekMenuDicht()');
    w.close();
  }
  /* 5zG8. Review 18 dec. Punt 1: toevoegen met . (vandaag) en : (morgen) vooraan, samen met ^ ! -; met een ander teken
     (zoals [) voegt + niets toe en is grijs; met een spatie vooraan is alles de naam. Punt 7: : of [ zonder treffers geeft
     "Niets gevonden" (Lijsten, Gedaan, mapscherm). Punt 9: [ zet het aantal open vakjes ook bij zoeken in alle mappen en
     in het map- en lijstscherm in de regel. */
  if (deel('5zG8 toevoegen met . en :, Niets gevonden, aantal vakjes overal (18 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Werk'); const werk = w.__doen.gekozen;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    const v = w.eval('datumTekst(new Date())'), dag = (n) => w.eval('verschuif(' + JSON.stringify(v) + ', ' + n + ', "dag")');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'tl001', velden: { naam: 'Klanten' } },
      { actie: 'nieuw', soort: 'item', id: 'tv001', velden: { naam: 'Bellen', lijst: 'tl001', notitie: '[ ] een\n[ ] twee' } }], werk)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40); w.eval("lijstenStand.filter = 'alles'"); w.__doen.tekenLijsten(); await stil(30);
    const vak = d.getElementById('doenTekst'), plus = d.getElementById('doenInbox');
    const typ = async (x) => { vak.value = x; vak.dispatchEvent(new w.Event('input')); await stil(60); };
    const item = (naam) => [...w.eval('modelVan(' + JSON.stringify(huis) + ')').items.values()].find((r) => r.naam === naam);
    await typ(': overleg'); const grijs1 = plus.classList.contains('uit'); plus.click(); await stil(80);
    controle(': overleg + plus: een actie "overleg" op morgen, niet in Nieuw; + was niet grijs', !grijs1 && !!item('overleg') && item('overleg').datum === dag(1) && !item('overleg').inbox, JSON.stringify(item('overleg')));
    w.__doen.sluitKeuze && w.__doen.sluitKeuze(); await stil(30); w.eval('typeof actieDicht === "function" && $("actieScherm") && actieDicht()'); await stil(30);
    await typ('!. bel'); plus.click(); await stil(80);
    controle('!. bel: vandaag en belangrijk', !!item('bel') && item('bel').datum === v && item('bel').prio === 'hoog', JSON.stringify(item('bel')));
    w.eval('typeof actieDicht === "function" && $("actieScherm") && actieDicht()'); await stil(30);
    await typ('[WIP] rapport');
    controle('[WIP] rapport: + grijs en uit', plus.classList.contains('uit') && plus.getAttribute('aria-disabled') === 'true');
    plus.click(); await stil(80);
    controle('… een tik voegt niets toe', !item('WIP] rapport') && !item('[WIP] rapport'));
    await typ(' [WIP] rapport'); plus.click(); await stil(80);
    controle('met een spatie vooraan: "[WIP] rapport" als naam', !!item('[WIP] rapport'));
    w.eval('typeof actieDicht === "function" && $("actieScherm") && actieDicht()'); await stil(30);
    await typ('.: x'); controle('. en : samen: + grijs', plus.classList.contains('uit'));
    await typ('& kast'); plus.click(); await stil(60); await typ('/ kast'); plus.click(); await stil(60); await typ('> kast'); plus.click(); await stil(60);
    controle('& / en > vooraan: een tik op + voegt niets toe', !item('kast'));
    await typ(': notje'); w.eval("actieToevoegen('notitie')"); await stil(60);
    controle('een notitie met : (een notitie heeft geen datum): niets toegevoegd', !item('notje'));
    await typ(':'); const leeg = d.getElementById('doenLijst').textContent;
    controle(': toont wat morgen speelt (overleg)', /overleg/.test(leeg));
    await typ('[');
    controle('[ zonder open vakjes in deze map: "Niets gevonden" (punt 7)', /Niets gevonden/.test(d.getElementById('doenLijst').textContent), d.getElementById('doenLijst').textContent.slice(0, 80));
    await typ('/['); await rust(300);
    const r1 = d.querySelector('#doenLijst .zoekrij[data-id="tv001"]');
    controle('/[: Bellen uit Werk met het aantal 2 in de regel (punt 9)', !!r1 && !!r1.querySelector('.vaktal') && r1.querySelector('.vaktal').textContent.replace(/\D/g, '') === '2');
    await typ('');
    d.getElementById('tab-gedaan').click(); await stil(60);
    const gz = d.getElementById('gedaanZoek'); gz.value = '['; gz.dispatchEvent(new w.Event('input')); w.eval('tekenLog()'); await stil(40);
    controle('Gedaan [ zonder treffers: "Niets gevonden" (punt 7)', /Niets gevonden/.test(d.querySelector('#gedaanScherm .gedaanlijst').textContent), d.querySelector('#gedaanScherm .gedaanlijst').textContent.slice(0, 80));
    gz.value = ''; gz.dispatchEvent(new w.Event('input')); w.eval('gedaanSluiten()'); await stil(30);
    w.eval('kiesMap(' + JSON.stringify(werk) + ')'); await stil(60);
    d.getElementById('tab-mappen').click(); await stil(40); w.eval('mapOpenen(' + JSON.stringify(werk) + ')'); await stil(80); w.eval("lijstOpenen('tl001')"); await stil(80);
    const mv = d.getElementById('mapTekst'); mv.value = '['; mv.dispatchEvent(new w.Event('input')); await stil(80);
    const r2 = d.querySelector('#mapScherm [data-id="tv001"]');
    controle('lijstscherm [: Bellen met het aantal 2 (punt 9)', !!r2 && !!r2.querySelector('.vaktal'), d.getElementById('mapScherm') ? d.getElementById('mapScherm').textContent.slice(0, 120) : 'geen mapscherm');
    mv.value = ':'; mv.dispatchEvent(new w.Event('input')); await stil(80);
    controle('lijstscherm : zonder treffers: "Niets gevonden" (punt 7)', /Niets gevonden/.test(d.getElementById('mapScherm').textContent), d.getElementById('mapScherm').textContent.slice(0, 120));
    w.close();
  }
  /* 5zG9. Review 18 dec. Punt 2: haal je de focus zelf van een regel (ernaast, het zoekvak), dan zet een volgende
     tekenbeurt (ook na een sync) hem er niet meer op; verdwijnt de regel, dan wel de volgende. Punt 11: Meer in de
     selectiebalk en de knop Menu van de titelbalk melden open en dicht (aria-expanded); na Escape de focus terug op Meer. */
  if (deel('5zG9 focus vergeten na weghalen, menuknoppen melden open (18 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel(['Aap', 'Beer', 'Cavia'].map((n, i) => ({ actie: 'nieuw', soort: 'item', id: 'fz00' + i, velden: { naam: n } })), huis)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40); w.eval("lijstenStand.filter = 'alles'"); w.__doen.tekenLijsten(); await stil(30);
    const knop = (id) => d.querySelector('#doenLijst .actierij[data-id="' + id + '"] .tekstknop');
    const opRij = () => { const a = d.activeElement; return a && a.closest && a.closest('.actierij') ? a.closest('.actierij').dataset.id : ''; };
    knop('fz000').focus(); await stil(10); knop('fz000').blur(); await stil(10);
    w.__doen.tekenLijsten(); await stil(40);
    controle('focus weggehaald, daarna tekenen (zoals na een sync): geen regel met de focus', opRij() === '', opRij());
    knop('fz001').focus(); await stil(10);
    d.getElementById('doenTekst').focus(); await stil(10); w.__doen.tekenLijsten(); await stil(40);
    controle('naar het zoekvak, daarna tekenen: de focus blijft in het zoekvak', d.activeElement === d.getElementById('doenTekst'));
    knop('fz001').focus(); await stil(10);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'weg', soort: 'item', id: 'fz001' }], huis)); w.__doen.tekenLijsten(); await stil(60);
    controle('de regel met de focus verdwijnt: de focus op de volgende (Cavia)', opRij() === 'fz002', opRij());
    /* Toetsen alleen bij een zichtbare focusrand: jsdom kent geen muis of toetsenbord, dus de rand nagebootst (zonder rand:
       :focus-visible past niet). Zonder rand doet Delete niets en gaat een letter naar het zoekvak. */
    const echt = w.Element.prototype.matches;
    w.Element.prototype.matches = function (sel) { return sel === ':focus-visible' ? false : echt.call(this, sel); };
    knop('fz002').focus(); await stil(10);
    knop('fz002').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Delete', bubbles: true })); await stil(60);
    const blijft = !!knop('fz002');
    knop('fz002').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'u', bubbles: true })); await stil(30);
    const nietUit = !w.eval('modelVan(' + JSON.stringify(huis) + ')').items.get('fz002').uitgesteld; // jsdom kent geen zichtbaar zoekvak (offsetParent)
    w.Element.prototype.matches = echt;
    knop('fz002').focus(); await stil(10);
    const voor = JSON.stringify(w.eval('modelVan(' + JSON.stringify(huis) + ')').items.get('fz002'));
    for (const key of ['Delete', ' ', 'u', 'i', 'l', 'r', '^', '!', '-']) {
      const el = knop('fz002'); if (!el) break; el.focus(); el.dispatchEvent(new w.KeyboardEvent('keydown', { key, shiftKey: key === ' ', bubbles: true, cancelable: true })); await stil(30);
      w.eval('sluitKeuze()'); w.eval('rijMenuDicht()'); }
    const na = JSON.stringify(w.eval('modelVan(' + JSON.stringify(huis) + ')').items.get('fz002'));
    controle('ook met zichtbare rand doen Delete, spatie, U, I, L, R, ^, ! en - niets met de regel (alleen navigeren)', blijft && nietUit && !!knop('fz002') && voor === na && !d.querySelector('.melding'), [blijft, nietUit, !!knop('fz002'), voor === na].join());
    { const b = [...d.querySelectorAll('.melding button')].find((x) => x.textContent.includes('Ongedaan')); if (b) b.click(); await stil(60); }
    w.eval('lijstenKiesStart()'); await stil(30); w.eval('lijstenStand').kies.add(huis + ':fz000'); w.eval('lijstenKiesBij()'); await stil(10);
    const meer = d.querySelector('#lijstSelBalk .selmeer');
    meer.focus(); meer.click(); await stil(30);
    const open = meer.getAttribute('aria-expanded');
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(30);
    controle('Meer: aria-expanded true als het menu open is; na Escape false en de focus terug op Meer', open === 'true' && meer.getAttribute('aria-expanded') === 'false' && !d.querySelector('.rijmenu') && d.activeElement === meer, [open, meer.getAttribute('aria-expanded'), d.activeElement && d.activeElement.className].join());
    w.eval('lijstenKiesStop()'); await stil(30);
    const km = d.getElementById('kopMenuKnop'); km.click(); await stil(30);
    const o2 = km.getAttribute('aria-expanded'); w.eval('titelMenuDicht()'); await stil(20);
    controle('de knop Menu van de titelbalk: aria-expanded true en daarna false', o2 === 'true' && km.getAttribute('aria-expanded') === 'false', o2 + ' ' + km.getAttribute('aria-expanded'));
    w.close();
  }
  /* 5zGA. Review 18 dec, punt 5 en 14: bij zoeken in alle mappen geldt het maximum (per keer) alleen voor de open treffers;
     de gedane treffers van latere mappen blijven, ingeklapt onder de kop van hun map. Een map met alleen gedane treffers:
     de kop zonder aantal. */
  if (deel('5zGA zoeken in alle mappen: gedaan na het maximum, kop zonder 0 (18 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Aaa'); const aaa = w.__doen.gekozen;
    await maakMap(w, d, 'Zzz'); const zzz = w.__doen.gekozen;
    const t = w.datumTekst(new Date()) + 'T09:00', max = w.eval('perKeer');
    w.__doen.handelen(w.__doen.metDoel(Array.from({ length: max }, (_, i) => ({ actie: 'nieuw', soort: 'item', id: 'za' + String(i).padStart(3, '0'), velden: { naam: 'Bel ' + i } })), aaa));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'zz001', velden: { naam: 'Bel gedaan', klaar: t } },
      { actie: 'nieuw', soort: 'item', id: 'zz9001', velden: { naam: 'Kast opruimen', klaar: t } }], zzz)); await stil(80); // in Archief, past niet bij bel
    w.eval('kiesMap(' + JSON.stringify(aaa) + ')'); await stil(60); // Aaa (met de open treffers) eerst
    d.getElementById('tab-doen').click(); await stil(40); w.eval("lijstenStand.filter = 'alles'"); w.__doen.tekenLijsten(); await stil(30);
    const vak = d.getElementById('doenTekst'); vak.value = '/bel'; vak.dispatchEvent(new w.Event('input')); await rust(400);
    const arch = () => d.querySelector('#doenLijst [data-blok="zoekgedaan:rest"]');
    const volgorde = [...d.querySelectorAll('#doenLijst [data-blok]')].map((x) => x.dataset.blok.split(':')[0]).join();
    controle('na ' + max + ' open treffers: daaronder het Archief van alle mappen samen, open, met de regel uit Zzz', volgorde === 'zoek,zoekgedaan' && !!arch() && arch().querySelector('.tal').textContent === '1' && !!arch().querySelector('.gedaanrij[data-id="zz001"]'), volgorde);
    controle('een map met alleen gedane treffers heeft geen eigen kop', !d.querySelector('#doenLijst [data-blok="zoek:' + zzz + '"]'));
    controle('… en in de regel staat uit welke map hij komt', arch().querySelector('.lijstlabel').textContent === 'Zzz', arch().textContent);
    w.close();
  }
  /* 5zGB. Review 18 dec, punt 10: Vandaag en Morgen in het menu doen wat het bewerkscherm doet (uit Nieuw, de onthouden
     dag van de maand vervalt), zoals selecteren. Punt 12: een net afgevinkte (grijze) regel doet niet mee met selecteren:
     een herhalende schuift één keer door (nagespeeld: dat ging al goed, de tweede afvinking doet niets; dit is
     een vangnet). */
  if (deel('5zGB datum uit het menu zoals selecteren, net afgevinkt niet nog eens (18 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    const v = w.eval('datumTekst(new Date())'), dag = (n) => w.eval('verschuif(' + JSON.stringify(v) + ', ' + n + ', "dag")');
    const ander = dag(3);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'dm001', velden: { naam: 'Huur', datum: ander, herhaal: 'maand', maanddag: '31', inbox: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'dm002', velden: { naam: 'Was', datum: v, herhaal: 'week' } },
      { actie: 'nieuw', soort: 'item', id: 'dm003', velden: { naam: 'Later', uitgesteld: '1' } }], huis)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40); w.eval("lijstenStand.filter = 'alles'"); w.__doen.tekenLijsten(); await stil(30);
    const rec = (id) => w.eval('modelVan(' + JSON.stringify(huis) + ')').items.get(id);
    w.eval("actieVandaag('dm001', " + JSON.stringify(v) + ")"); await stil(60);
    controle('Vandaag uit het menu: op vandaag, uit Nieuw, de onthouden dag vervalt (punt 10)', rec('dm001').datum === v && !rec('dm001').inbox && !rec('dm001').maanddag, JSON.stringify(rec('dm001')));
    { const b = [...d.querySelectorAll('.melding button')].find((x) => x.textContent.includes('Ongedaan')); if (b) b.click(); await stil(60); }
    w.eval("actieDag('dm003', " + JSON.stringify(dag(1)) + ", undefined, 'morgen')"); await stil(60);
    controle('Morgen uit het menu bij een uitgesteld item: op morgen en niet meer uitgesteld', rec('dm003').datum === dag(1) && !rec('dm003').uitgesteld, JSON.stringify(rec('dm003')));
    controle('… Ongedaan maken: alles terug', rec('dm001').datum === ander && rec('dm001').inbox === '1' && rec('dm001').maanddag === '31', JSON.stringify(rec('dm001')));
    d.querySelector('#doenLijst .actierij[data-id="dm002"] .rondje').click(); await stil(20);
    w.eval('lijstenKiesStart()'); await stil(20); w.eval('lijstenStand').kies.add(huis + ':dm002'); w.eval('lijstenKiesBij()'); await stil(10);
    w.eval('lijstenKiesAfronden()'); await slaap(1800); await stil(60);
    const kopieen = [...w.eval('modelVan(' + JSON.stringify(huis) + ')').items.values()].filter((x) => x.van === 'dm002').length;
    controle('net afgevinkt en ook via selecteren afgerond: één gedane kopie, één week verder (punt 12)', kopieen === 1 && rec('dm002').datum === dag(7), kopieen + ' ' + rec('dm002').datum);
    w.close();
  }
  /* 5zGC. Na het testen: Meer en de lijstknop wisselen (een tik op de open knop sluit, zonder meteen weer te openen);
     een wijziging in naam of notitie haalt al het geel weg; het leesvenster heeft een potlood; Escape in een leeg
     zoekveld haalt de focus weg. */
  if (deel('5zGC menuknop wisselt, geel weg in beide, potlood, Escape in leeg zoekveld')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'gc001', velden: { naam: 'Gras maaien', notitie: 'eerst het gras laten drogen' } },
      { actie: 'nieuw', soort: 'item', id: 'gc002', velden: { naam: 'Ander ding' } }], huis)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40); w.eval("lijstenStand.filter = 'alles'"); w.__doen.tekenLijsten(); await stil(30);
    { const rs = d.querySelector('#doenLijst .actierij[data-id="gc002"] .rondje'), sv = rs && rs.querySelector('svg');
      controle('het afvinkrondje 26 px in een tikvlak van 44 px', !!sv && sv.getAttribute('width') === '26' && sv.getAttribute('height') === '26', sv && sv.getAttribute('width')); }
    w.eval('lijstenKiesStart()'); await stil(20); w.eval('lijstenStand').kies.add(huis + ':gc002'); w.eval('lijstenKiesBij()'); await stil(10);
    const meer = d.querySelector('#lijstSelBalk .selmeer'), open = () => !!d.querySelector('.rijmenu');
    const tik = async (el) => { el.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); el.click(); await stil(30); };
    await tik(meer); const a1 = open(); await tik(meer); const a2 = open();
    controle('Meer: eerste tik open, tweede tik dicht (geen flikkeren: niet meteen weer open)', a1 && !a2, a1 + ' ' + a2);
    await tik(meer); d.body.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); await stil(10); meer.click(); await stil(30);
    controle('een tik ernaast sluit; een tik op Meer meteen daarna opent wel weer', open());
    w.eval('rijMenuDicht()'); await slaap(700); meer.click(); await stil(20); const k1 = open(); meer.click(); await stil(20);
    controle('met het toetsenbord (klik zonder pointerdown): Meer opent en een tweede keer sluit', k1 && !open(), k1 + ' ' + open());
    w.eval('rijMenuDicht()'); w.eval('lijstenKiesStop()'); await stil(30);
    const vak = d.getElementById('doenTekst'); vak.value = 'gras'; vak.dispatchEvent(new w.Event('input')); await stil(80);
    const nt = () => d.getElementById('actieNotitie'), nm = () => d.getElementById('actieNaam'), lees = () => nt().parentNode.querySelector('.notlees');
    w.__doen.actieOpenen('gc001'); await stil(80);
    const voor = !!lees() && !!lees().querySelector('mark');
    nm().value = 'Gras maaien!'; nm().dispatchEvent(new w.Event('input')); await stil(40);
    controle('de naam veranderd: ook het geel in de notitie weg', voor && !!lees() && !lees().querySelector('mark'), voor + ' ' + (lees() && lees().innerHTML.slice(0, 80)));
    w.eval('actieDicht()'); await stil(40);
    /* jsdom meet niet: het naamveld krijgt hier een breedte, anders komt er geen laag. */
    const ow = Object.getOwnPropertyDescriptor(w.HTMLElement.prototype, 'offsetWidth');
    Object.defineProperty(w.HTMLElement.prototype, 'offsetWidth', { configurable: true, get() { return 300; } });
    w.__doen.actieOpenen('gc001'); await stil(80);
    const laag = () => nm().classList.contains('opzoeklaag'), l0 = laag();
    nt().focus(); await stil(20);
    controle('de notitie gaan bewerken (nog zonder wijziging): meteen ook het geel in de naam weg', l0 && !laag(), l0 + ' ' + laag());
    nt().blur(); await stil(20);
    Object.defineProperty(w.HTMLElement.prototype, 'offsetWidth', ow);
    w.eval('actieDicht()'); await stil(40);
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); await stil(60);
    w.eval('actieLezen')(w.__doen.acties.find((x) => x.id === 'gc001')); await stil(40);
    const pot = d.querySelector('#keuze .lsbewerk');
    if (pot) { pot.click(); await stil(60); }
    controle('het leesvenster: een potlood dat het bewerkscherm opent', !!pot && w.eval('bewerkStand.id') === 'gc001' && !d.getElementById('keuze'), String(!!pot) + ' ' + w.eval('bewerkStand.id'));
    w.eval('actieDicht()'); await stil(40);
    vak.focus(); await stil(10);
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await stil(20);
    controle('Escape in het lege zoekveld: de focus eraf (het vergrootglas komt terug)', d.activeElement !== vak, d.activeElement && (d.activeElement.id || d.activeElement.tagName));
    w.close();
  }
  /* 5zGF. Het leesvenster: de link op een eigen regel met het linkicoon vooraan (kopiëren) en het pijltje erachter
     (volgen); de tags blijven bij de notitie. */
  if (deel('5zGF leesvenster: de link op een eigen regel')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis'); const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'lk001', velden: { naam: 'Met link', notitie: 'tekst #klus', link: 'https://voorbeeld.nl/pad' } },
      { actie: 'nieuw', soort: 'item', id: 'lk002', velden: { naam: 'Alleen link', link: 'https://voorbeeld.nl/' } }], huis)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40);
    const lees = async (id) => { w.eval('sluitKeuze()'); w.eval('actieLezen')(w.__doen.acties.find((x) => x.id === id)); await stil(40); return d.getElementById('keuze'); };
    let geopend = null; w.eval('linkOpenen = (l) => { window.__geopend = l; }');
    { const k = await lees('lk001'), rs = [...k.querySelectorAll('.notitievol > .nregel')], lr = k.querySelector('.nlinkregel');
      const noti = rs.find((r) => r.querySelector('.notitie')), kn = lr && lr.querySelector('.leeskopie');
      controle('notitie en link elk op een eigen regel; de link na de notitie, met het linkicoon vooraan (Link kopiëren) en het pijltje erachter; de tag bij de notitie',
        !!noti && !!lr && rs.indexOf(lr) === rs.indexOf(noti) + 1 && !!kn && kn.getAttribute('aria-label') === 'Link kopiëren' && lr.firstElementChild === kn && !!lr.querySelector('.link .lt') && !!lr.querySelector('.link svg') && !!noti.querySelector('.tag') && !noti.querySelector('.link'),
        rs.map((r) => r.className).join('|'));
      lr.querySelector('.link').click(); await stil(10); geopend = w.__geopend;
      controle('een tik op de link opent hem', geopend === 'https://voorbeeld.nl/pad', String(geopend)); }
    { const k = await lees('lk002');
      controle('alleen een link: geen notitieregel, wel de linkregel', !k.querySelector('.notitievol .notitie') && !!k.querySelector('.nlinkregel'), k.querySelector('.notitievol') && k.querySelector('.notitievol').innerHTML.slice(0, 80)); }
    w.close();
  }
  if (deel('5zFW gevonden tekst markeren (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'mk001', velden: { naam: 'Tegels uitzoeken' } },
      { actie: 'nieuw', soort: 'item', id: 'mk002', velden: { naam: 'Badkamer', notitie: 'Intro\n- crème tegel #klus' } },
      { actie: 'nieuw', soort: 'item', id: 'mk003', velden: { naam: 'Tegelzetter', klaar: w.datumTekst(new Date()) + 'T09:00' } }], w.__doen.gekozen)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(30); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(30);
    const vak = d.getElementById('doenTekst'), typ = async (v, t) => { v.value = t; v.dispatchEvent(new w.Event('input', { bubbles: true })); await stil(80); };
    const marks = (sel) => [...d.querySelectorAll(sel + ' mark')].map((m) => m.textContent).join('|');
    await typ(vak, 'TEGEL');
    controle('Lijsten: het gevonden stuk gemarkeerd in de naam (zoals getoond: Tegel) en in het stukje notitie', marks('#doenLijst .actierij[data-id="mk001"]') === 'Tegel' && marks('#doenLijst .actierij[data-id="mk002"]') === 'tegel', marks('#doenLijst'));
    await typ(vak, 'creme');
    controle('zonder accenten: "creme" markeert "crème"', marks('#doenLijst .actierij[data-id="mk002"]') === 'crème', marks('#doenLijst'));
    await typ(vak, '#klus');
    controle('zoeken op een tag: geen markering', marks('#doenLijst') === '');
    await typ(vak, '');
    controle('zoekvak leeg: geen markering meer', marks('#doenLijst') === '' && !!d.querySelector('#doenLijst .actierij[data-id="mk001"]'));
    d.getElementById('tab-gedaan').click(); await stil(80);
    await typ(d.getElementById('gedaanZoek'), 'zetter');
    controle('Gedaan: ook gemarkeerd', marks('#gedaanScherm .gedaanrij[data-id="mk003"]') === 'zetter', marks('#gedaanScherm'));
    w.close();
  }
  /* 5zD0. Linkteken (6 dec; 7 dec een keuze: Volgen · Leesvenster · Uit, standaard Uit; Instellingen › Lijsten, per
     apparaat): Volgen = de link zelf, Leesvenster = het leesvenster, Uit = wat een tik op de regel doet (het teken blijft). */
  if (deel('5zD0 linkteken: volgen, leesvenster of uit (6 en 7 dec)')) {
    const od = onedrive('actie;Fiets;link=https://voorbeeld.nl/fiets\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const open = []; w.open = (u) => { open.push(u); return null; };
    d.getElementById('tab-doen').click(); await stil(30); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(30);
    const teken = () => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.textContent.includes('Fiets')).querySelector('.heeftlink');
    const tik = async () => { teken().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })); await stil(40); };
    const kies = async (naam) => { d.getElementById('tab-instellingen').click(); await stil(30); d.getElementById('linkTeken').click(); await stil(20);
      const ops = [...d.querySelectorAll('#keuze .optie')].map((o) => o.textContent.trim()); [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === naam).click(); await stil(30);
      const veld = d.querySelector('#linkTeken span').textContent; d.getElementById('tab-doen').click(); await stil(30); return ops.join() + '|' + veld; };
    await tik();
    controle('standaard Uit: het teken staat er, een tik doet wat de regel doet (het bewerkscherm); geen link, geen leesvenster', !!teken() && !d.getElementById('actieScherm').hidden && !d.querySelector('#keuze .leesnaam') && !open.length);
    w.__doen.actieDicht(); await stil(30);
    const k1 = await kies('Leesvenster'); await tik();
    controle('Leesvenster: het leesvenster; de keuzes Volgen, Leesvenster, Uit', k1 === 'Volgen,Leesvenster,Uit|Leesvenster' && !!d.querySelector('#keuze .leesnaam') && !open.length, k1);
    w.__doen.sluitKeuze(); await stil(30);
    const k2 = await kies('Volgen'); await tik();
    controle('Volgen: de link opent, geen leesvenster, geen bewerkscherm; per apparaat bewaard', k2.endsWith('|Volgen') && open.join() === 'https://voorbeeld.nl/fiets' && !d.getElementById('keuze') && d.getElementById('actieScherm').hidden && (await w.__doen.kvGet('linkOpent')) === 'volgen', [open.join(), !!d.getElementById('keuze')]);
    const oud = w.eval("[KEUZES.linkOpent.lees('1'), linkTeken][1] + ',' + [KEUZES.linkOpent.lees(''), linkTeken][1] + ',' + [KEUZES.linkOpent.lees('lezen'), linkTeken][1]");
    controle('het linkteken lezen: een onbekende waarde (ook de 1 van vóór 7 dec) en niets zijn Uit (12 dec)', oud === 'uit,uit,lezen', oud);
    w.close();
  }
  /* 5zD2. Kleuren in de datumregel (6/7 dec): te laat de tekst rood (licht als de !, donker leesbaar rood; het icoon
     blijft), vandaag of de laatste dag van de periode groen, het stukje "⟳ wk" paars (zoals het filter Herhaal). */
  if (deel('5zD2 datumregel: rood, groen en paars (7 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500);
    const d0 = () => [...w.document.querySelectorAll('style')].map((x) => x.textContent).join('');
    const kl = (a, v, g) => w.eval('(() => { const e = wanneerRegel(' + JSON.stringify(Object.assign({ open: true, herhaal: '' }, a)) + ', ' + JSON.stringify(v) + ', ' + JSON.stringify(g) + '); return e.className + "|" + (e.querySelector(".herhaalt") ? e.querySelector(".herhaalt").textContent : "-"); })()');
    const r = [kl({ datum: '2026-12-07' }, '2026-12-07', ''), kl({ datum: '2026-W50' }, '2026-12-13', ''), kl({ datum: '2026-W50' }, '2026-12-09', ''), kl({ datum: '2026-12-05' }, '2026-12-07', 'laat'), kl({ datum: '2026-12-07', herhaal: 'week' }, '2026-12-07', ''), kl({ datum: '2026-12' }, '2026-12-31', '')];
    controle('vandaag groen; een week op zijn zondag ook, midden in de week niet; te laat rood (geen groen); herhaalt paars; een maand op zijn laatste dag groen',
      r.join(' ; ') === 'wanneer vandaag|- ; wanneer vandaag|- ; wanneer|- ; wanneer laat|- ; wanneer vandaag|wk ; wanneer vandaag|-', r.join(' ; '));
    /* Een _ in een tag blijft een _ (10 dec; was een spatie), en de labels staan één spatie uit elkaar (5 px, was 12). */
    const lab = w.eval('[...notitieRegel({ notitie: "tekst #werk_thuis #bellen", link: "" }).querySelectorAll(".ntags .tag")].map((x) => x.textContent).join("|")');
    controle('tag met _: het label toont #werk_thuis; de tagkeuze ook; 5 px tussen de labels (10 dec)', lab === '#werk_thuis|#bellen' && w.eval('tagsVan("#werk_thuis")[0].naam') === 'werk_thuis' && /\.notitie \.ntags\{display:flex;flex-wrap:wrap;column-gap:5px\}/.test(d0()), lab);
    /* Morgen (10 dec): de gewone tekstkleur in plaats van grijs; alleen een dag, niet een week die morgen begint, en niet als hij te laat heet. */
    const rm = [kl({ datum: '2026-12-08' }, '2026-12-07', ''), kl({ datum: '2026-12-09' }, '2026-12-07', ''), kl({ datum: '2026-W51' }, '2026-12-13', ''), kl({ datum: '2026-12-08' }, '2026-12-07', 'laat')];
    controle('morgen: klasse morgen (13 dec: het woord vet, de regel grijs), overmorgen niet, een week die morgen begint niet, te laat niet (10 dec)', rm.join(' ; ') === 'wanneer morgen|- ; wanneer|- ; wanneer|- ; wanneer laat|-' && /\.wanneer \.dw\{font-weight:700\}/.test(w.__doen ? d0() : '') && !/\.wanneer\.morgen \.pasblok/.test(d0()), rm.join(' ; '));
    const css = (sel, prop) => w.eval('getComputedStyle(document.documentElement).getPropertyValue(' + JSON.stringify(sel) + ').trim()');
    const licht = [css('--prio-hoog'), css('--laat-tekst'), css('--vandaag'), css('--filter-herhaal')];
    w.eval("donkerZetten({ stand: 'aan' })"); await stil(30);
    const donker = [css('--prio-hoog'), css('--rood'), css('--laat-tekst'), css('--vandaag'), css('--filter-herhaal')];
    controle('licht: te laat als de ! (#C62828), vandaag groen, herhaal paars; donker: ! als de prullenbak, te laat leesbaar rood (12 dec: lichter, #F97066)',
      licht.join() === '#C62828,#C62828,#2F7D32,#7B3FB0' && donker[0] === donker[1] && donker.slice(2).join() === '#F97066,#6CC070,#B794F6', [licht, donker]);
    w.close();
  }
  /* 5zD3. Zoektekens (7 dec): * favoriete mappen, ^ vastgezet, ! en - als teken vooraan, te combineren; het menu zet
     het teken erbij; toevoegen met ^ ! zet die eigenschappen; Mappen: * toont alleen de favoriete mappen. */
  if (deel('5zD3 zoektekens * ^ ! - (7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.__doen.mapLijst().find((c) => c.naam === n).id; };
    const werk = await maak('Werk'); const huis = await maak('Huis');
    w.__doen.handelen([{ actie: 'zet', soort: 'map', b: '', id: huis, veld: 'fav', oud: '', nieuw: '1' }]);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iz001', velden: { naam: 'Melk', vast: '1' } }, { actie: 'nieuw', soort: 'item', id: 'iz002', velden: { naam: 'Kaas', prio: 'hoog' } }, { actie: 'nieuw', soort: 'item', id: 'iz003', velden: { naam: 'Brood', vast: '1', prio: 'hoog' } }], huis));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iz101', velden: { naam: 'Melkpoeder', vast: '1' } }], werk));
    await rust(1500); await kiesMapNaam(w, d, 'Huis');
    d.getElementById('tab-doen').click(); await stil(40); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(30);
    const vak = d.getElementById('doenTekst'), knop = d.getElementById('doenLinks'), tl = d.getElementById('tagLijst');
    const typ = async (t) => { vak.focus(); vak.value = t; vak.dispatchEvent(new w.Event('input')); await stil(60); };
    const namen = () => [...new Set([...d.querySelectorAll('#doenLijst .actierij[data-id]')].map((r) => [...r.querySelector('.nm').childNodes].filter((n) => n.nodeType === 3 || n.nodeName === 'MARK').map((n) => n.textContent).join('')))].sort().join(); // de naam, ook met een markering (17 dec)
    await typ('^');
    controle('^: alleen vastgezet in de gekozen map', namen() === 'Brood,Melk', namen());
    await typ('^!');
    controle('^!: vastgezet en belangrijk', namen() === 'Brood', namen());
    await typ('!^'); const omgekeerd = namen();
    await typ('^ mel');
    controle('!^ werkt als ^!; ^ mel: vastgezet met "mel"', omgekeerd === 'Brood' && namen() === 'Melk', [omgekeerd, namen()]);
    await typ('/^');
    controle('/^: vastgezet in alle mappen', namen() === 'Brood,Melk,Melkpoeder', namen());
    await typ('*');
    controle('* alleen: alles open in de favoriete mappen (Huis), niet Werk', namen() === 'Brood,Kaas,Melk', namen());
    await typ('*mel');
    controle('*mel: zoeken in de favoriete mappen', namen() === 'Melk', namen());
    await typ('^!Bellen'); vak.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await rust(400);
    const nieuw = [...w.__doen.huidigModel().items.values()].find((r) => r.naam === 'Bellen');
    controle('toevoegen met ^!: het nieuwe item heet Bellen, vastgezet en belangrijk', !!nieuw && nieuw.vast === '1' && nieuw.prio === 'hoog', nieuw);
    await typ('*Iets'); vak.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await rust(300);
    controle('met * voeg je niets toe', ![...w.__doen.huidigModel().items.values()].some((r) => /Iets/.test(r.naam)));
    await typ(''); vak.blur();
    d.getElementById('tab-mappen').click(); await stil(40);
    const mv = d.getElementById('mapTekst'); mv.focus(); mv.value = '*'; mv.dispatchEvent(new w.Event('input')); await stil(40);
    const mappen = () => [...d.querySelectorAll('#mapLijst .maprij .nm')].map((x) => x.firstChild.textContent).join();
    controle('Mappen, *: alleen de favoriete mappen', mappen() === 'Huis', mappen());
    mv.value = '*w'; mv.dispatchEvent(new w.Event('input')); await stil(40);
    controle('Mappen, *w: niets (Werk is geen favoriet)', mappen() === '', mappen());
    w.close();
  }
  /* 5zD8. Filterknoppen instelbaar (7 dec; Instellingen › Vegen › Filterknoppen, per apparaat): dubbeltik en vasthouden,
     standaard Niets (18 dec: geen sorteren meer). */
  if (deel('5zD8 filterknoppen: dubbeltik en vasthouden instelbaar (7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    d.getElementById('tab-instellingen').click(); await stil(30);
    const tekst = (x) => d.querySelector('#filtergebaar-' + x + ' span').textContent;
    const regels = (x) => [...d.querySelectorAll('#filtergebaar-' + x + ' > span > span')].map((s) => s.textContent).join('|');
    controle('Vegen › Filterknoppen: Dubbeltik en Vasthouden standaard Niets (18 dec: geen sorteren meer)', tekst('d') === 'Niets' && tekst('h') === 'Niets', [tekst('d'), tekst('h')]);
    d.getElementById('filtergebaar-d').click(); await stil(20);
    const ops = [...d.querySelectorAll('#keuze .optie')].map((o) => o.textContent.trim());
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === 'Per lijst / Eén lijst').click(); await stil(30);
    controle('keuzes: Per lijst / Eén lijst, Licht / donker, Niets; bewaard', ops.join() === 'Per lijst / Eén lijst,Licht / donker,Niets' && JSON.stringify(await w.__doen.kvGet('filterGebaar')) === JSON.stringify({ d: 'indeling', h: 'niets' }), ops);
    d.getElementById('tab-doen').click(); await stil(30); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(20);
    const voor = w.__doen.platLijst;
    const f = () => d.querySelector('#doenFilters .filter[aria-pressed="true"]');
    f().click(); await slaap(40); f().click(); await stil(30);
    controle('dubbeltik op het gekozen filter: nu Per lijst / Eén lijst', w.__doen.platLijst !== voor);
    await zetKeuze(w, 'filterGebaar', { d: 'niets', h: 'indeling' });
    const p2 = w.__doen.platLijst; f().click(); await slaap(40); f().click(); await stil(30);
    controle('Niets: dubbeltikken doet niets', w.__doen.platLijst === p2);
    /* Vasthouden alleen op het gekozen filter (10 dec), zoals dubbeltik; op een ander filter gebeurt er niets. */
    { const ander = () => d.querySelector('#doenFilters .filter[aria-pressed="false"]'), p3 = w.__doen.platLijst, gekozenFilter = w.__doen.lijstenStand.filter;
      await vinger(w, ander()); await stil(30);
      const naAnder = w.__doen.platLijst;
      w.__doen.lijstenStand.filter = gekozenFilter; w.__doen.tekenLijsten(); await stil(20);
      await vinger(w, f()); await stil(30);
      controle('vasthouden op een ander filter doet niets; op het gekozen filter wisselt de indeling (10 dec)', naAnder === p3 && w.__doen.platLijst !== p3, [p3, naAnder, w.__doen.platLijst].join()); }
    w.close();
  }
  /* 5zD9. Vegen bij mappen en lijsten (7 dec; Instellingen › Vegen › Mappen en lijsten): Leesvenster · Bewerken ·
     Favoriet · Niets, standaard links het leesvenster en de rest niets. */
  if (deel('5zD9 vegen bij mappen en lijsten instelbaar (7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    d.getElementById('tab-instellingen').click(); await stil(30);
    const tekst = (x) => d.querySelector('#vegen-map-' + x + ' span').textContent;
    controle('Vegen › Mappen en lijsten: rechts Favoriet, links Leesvenster, vasthouden Menu (7 dec), dubbeltik Niets', ['r', 'l', 'h', 'd'].map(tekst).join() === 'Favoriet,Leesvenster,Menu,Niets', ['r', 'l', 'h', 'd'].map(tekst));
    d.getElementById('vegen-map-r').click(); await stil(20);
    const ops = [...d.querySelectorAll('#keuze .optie')].map((o) => o.textContent.trim());
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === 'Bewerken').click(); await stil(30);
    await zetKeuze(w, 'vegen', Object.assign({}, w.__doen.KEUZES.vegen.waarde(), { map: { r: 'bewerk', l: 'lezen', h: 'fav', d: 'niets' } }));
    controle('keuzes: Leesvenster, Bewerken, Favoriet, Menu, Niets', ops.join() === 'Leesvenster,Bewerken,Favoriet,Menu,Niets', ops);
    d.getElementById('tab-mappen').click(); await stil(40);
    const rij = () => d.querySelector('#mapLijst .maprij[data-id="' + huis + '"]');
    const act = w.veegActies(rij());
    controle('een map: rechts Bewerken (potlood), vasthouden Favoriet; in het menu "Leesvenster"', act.r.w === 'bewerk' && act.r.icoon === 'bewerk' && act.h.w === 'fav' && act.l.naam === 'Leesvenster');
    act.r.doe(); await stil(30);
    controle('Bewerken: map bewerken open', !!d.querySelector('#keuze #mapNaam'));
    w.__doen.sluitKeuze(); await stil(20);
    w.veegActies(rij()).h.doe(); await stil(40);
    controle('Favoriet: de map is nu favoriet', !!w.__doen.model.mappen.get(huis).fav);
    w.close();
  }
  /* 5zGJ. =lijst en @map lijst tonen met een zoekterm ook uit Gedaan en het archief alleen de regels van die lijst
     (19 dec), eerst wat je volgt; zonder zoekterm geen blok. */
  if (deel('5zGJ =lijst: ook uit Gedaan en het archief alleen de regels van die lijst (19 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const huis = await maakMap(w, d, 'Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lt001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'lk001', velden: { naam: 'Klussen' } },
      { actie: 'nieuw', soort: 'item', id: 'it001', velden: { naam: 'Heg knippen', lijst: 'lt001' } },
      { actie: 'nieuw', soort: 'item', id: 'ig001', velden: { naam: 'Gras gemaaid', lijst: 'lt001', klaar: '2026-12-10T09:00' } },
      { actie: 'nieuw', soort: 'item', id: 'ig002', velden: { naam: 'Snoeien', lijst: 'lt001', klaar: '2026-12-01T09:00', volg: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'ig003', velden: { naam: 'Lamp', lijst: 'lk001', klaar: '2026-12-11T09:00' } },
      { actie: 'nieuw', soort: 'item', id: 'ig004', velden: { naam: 'Los gras', klaar: '2026-12-12T09:00' } },
      { actie: 'nieuw', soort: 'item', id: 'ar001', velden: { naam: 'Mest', klaar: '2026-10-03T08:00', lijst: 'lt001' } },
      { actie: 'nieuw', soort: 'item', id: 'ar002', velden: { naam: 'Verf', klaar: '2026-10-04T08:00', lijst: 'lk001' } }], huis)); await rust(800);
    d.getElementById('tab-doen').click(); await stil(30);
    const vak = d.getElementById('doenTekst');
    const typ = async (t) => { vak.focus(); vak.value = t; vak.dispatchEvent(new w.Event('input')); await stil(80); };
    const blok = () => d.querySelector('#doenLijst .zoekgedaan'), ids = () => [...d.querySelectorAll('#doenLijst .zoekgedaan .gedaanrij')].map((r) => r.dataset.id).join();
    const blokken = () => [...d.querySelectorAll('#doenLijst .zoekgedaan')], tal = () => blokken().map((b) => b.querySelector('.tal').textContent).join('+') || '-';
    const klapAlle = async () => { for (let i = 0; i < blokken().length; i++) { blokken()[i].querySelector('.kopbalk').click(); await stil(40); } };
    await typ('=Tuin ');
    controle('=Tuin zonder zoekterm: het open item van Tuin, en het blok Gedaan / Archief ingeklapt met wat er van Tuin in zit (30 dec)', !!d.querySelector('#doenLijst .actierij[data-id="it001"]') && tal() === '1+2' && ids() === '', tal() + ids());
    await klapAlle(); controle('een tik klapt het open', ids() === 'ig002,ig001,ar001', ids()); await klapAlle();
    await typ('@Huis =Klussen ');
    controle('een lijst met alleen iets in het archief: het blok, niet Niets gevonden', tal() === '2' && ids() === '' && !d.querySelector('#doenLijst .leegregel'), tal());
    await typ('@Huis ');
    controle('@Huis zonder zoekterm: ook het blok, van de hele map', tal() === '1+5' && ids() === '', tal());
    await typ('=Tuin gras');
    controle('=Tuin gras: het blok, open, met alleen Gras gemaaid uit Tuin (niet Los gras)', ids() === 'ig001' && tal() === '1' && !d.querySelector('#doenLijst .leegregel'), ids());
    await typ('=Tuin e');
    controle('=Tuin e: eerst wat je volgt (Snoeien), dan de rest van Tuin (Gras gemaaid, Mest); niet Verf uit Klussen', ids() === 'ig002,ig001,ar001', ids());
    await typ('@Huis =Klussen e');
    controle('@Huis =Klussen e: alleen Verf', ids() === 'ar002', ids());
    await typ('@Huis =? gras');
    controle('@Huis =? gras: uit Lijst? alleen Los gras', ids() === 'ig004', ids());
    await typ('@Huis gras');
    controle('@Huis gras: uit de hele map, Los gras en Gras gemaaid', ids().split(',').sort().join() === 'ig001,ig004', ids());
    /* Het zoekwoord is geel, na @ en = en /, en ook in wat je dan opent (30 dec). */
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ge001', velden: { naam: 'Bank verven', lijst: 'lt001', notitie: 'eerst\nde bank schuren' } }], huis)); await stil(30);
    const geel = (q) => [...d.querySelectorAll(q + ' mark')].map((m) => m.textContent).join();
    for (const t of ['=Tuin bank', '@Huis =Tuin bank', '@Huis bank', '/bank']) { await typ(t); const rij = geel('#doenLijst .zoekrij'); w.eval("actieLezen(itemIn('" + huis + "', 'ge001'))"); await stil(40); const lees = geel('#keuze'); w.eval('sluitKeuze()'); await stil(30); controle(t + ': geel in de regel en in het leesvenster', rij === 'Bank,bank' && lees === 'Bank,bank', rij + '|' + lees); }
    await typ('=Tuin '); w.eval("actieLezen(itemIn('" + huis + "', 'ge001'))"); await stil(40); controle('alleen een plek: niets geel', !geel('#keuze') && !geel('#doenLijst')); w.eval('sluitKeuze()'); await stil(30);
    await typ('=Tuin zzz');
    controle('niets open en niets gedaan: Niets gevonden', !blok() && /Niets gevonden/.test(d.getElementById('doenLijst').textContent));
    w.close();
  }
  /* 5zDA. Zoeken met @ en = (7 dec): Tab vult aan met de bovenste keuze (map, dan lijst); Enter zonder treffer voegt toe in
     die map en lijst (je blijft waar je bent, het vak houdt "@Map Lijst "); = zoekt lijsten in alle mappen. */
  if (deel('5zDA zoeken met @ en =: Tab, Enter, = in deze map en /= in alle mappen (7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const werk = await maak('Werk');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lk001', velden: { naam: 'Kantoor' } }], werk));
    const huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lt001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'it001', velden: { naam: 'Heg knippen', lijst: 'lt001' } }], huis)); await rust(1500);
    d.getElementById('tab-doen').click(); await stil(30);
    const vak = d.getElementById('doenTekst'), tl = d.getElementById('tagLijst');
    const typ = async (t) => { vak.focus(); vak.value = t; vak.dispatchEvent(new w.Event('input')); await stil(60); };
    const toets = async (k) => { vak.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); await stil(60); };
    await typ('@We'); await toets('Tab');
    controle('@We + Tab: de bovenste map, met een spatie (@Werk )', vak.value === '@Werk ', vak.value);
    await typ('@We'); await toets('ArrowDown');
    controle('bij @ wijst een pijltje geen keuze aan (de toetsen van het taglijstje gelden alleen bij #)', !d.querySelector('#tagLijst .kies') && !d.getElementById('tagLijst').hidden);
    await typ('@Werk =Ka'); await toets('Tab');
    controle('@Werk =Ka + Tab: de bovenste lijst (@Werk =Kantoor )', vak.value === '@Werk =Kantoor ', vak.value);
    await typ('@Werk Ka');
    controle('@Werk Ka (19 dec): een zoekterm, dus geen keuzes boven de balk', tl.hidden || !tl.querySelector('.atoptie'));
    /* Spatie (8 dec): vult alleen aan bij precies één keuze; anders een gewone spatie. */
    { const spatie = async () => { const e = new w.InputEvent('beforeinput', { data: ' ', inputType: 'insertText', bubbles: true, cancelable: true }); vak.setSelectionRange(vak.value.length, vak.value.length); vak.dispatchEvent(e); if (!e.defaultPrevented) { vak.value += ' '; vak.dispatchEvent(new w.Event('input')); } await stil(60); return e.defaultPrevented; };
      await typ('@We'); const a1 = await spatie();
      controle('@We + spatie (één keuze): aangevuld tot @Werk ', a1 && vak.value === '@Werk ', vak.value);
      await typ('@Werk =Ka'); const a2 = await spatie();
      controle('@Werk =Ka + spatie (één lijst): @Werk =Kantoor ', a2 && vak.value === '@Werk =Kantoor ', vak.value);
      await typ('@Werk Ka'); const a2b = await spatie();
      controle('@Werk Ka + spatie: een gewone spatie (het blijft een zoekterm)', !a2b && vak.value === '@Werk Ka ', vak.value);
      await typ('@'); const n = tl.querySelectorAll('.atoptie').length; const a3 = await spatie();
      controle('@ + spatie met meer keuzes: een gewone spatie', n > 1 && !a3 && vak.value === '@ ', [n, vak.value]);
      await typ('Melk'); const a4 = await spatie();
      controle('gewone tekst + spatie: niets bijzonders', !a4 && vak.value === 'Melk ', vak.value); }
    await typ('@Werk =Kantoor Printer bijvullen'); await toets('Enter'); await rust(300);
    const nieuw = [...w.__doen.modelVan(werk).items.values()].find((r) => r.naam === 'Printer bijvullen');
    { const rij = d.querySelector('#doenLijst [data-blok="nieuw"] .actierij[data-id="' + (nieuw && nieuw.id) + '"]');
      controle('Enter zonder treffer: toegevoegd in Werk, lijst Kantoor; je springt ernaartoe (Werk, blok Nieuw, de regel licht op; 7 dec); het vak leeg; geen melding', !!nieuw && nieuw.lijst === 'lk001' && w.__doen.gekozen === werk && !!rij && rij.classList.contains('oplicht') && vak.value === '' && tl.hidden && !/staat in Werk/.test(d.getElementById('meldingen').textContent), [nieuw && nieuw.lijst, w.__doen.gekozen === werk, !!rij, vak.value]); }
    w.eval("kiesMap('" + huis + "')"); await stil(60);
    await typ('=Tuin Snoeien'); await toets('Enter'); await rust(300);
    { const sn = [...w.__doen.modelVan(huis).items.values()].find((r) => r.naam === 'Snoeien'), rij = sn && d.querySelector('#doenLijst .actierij[data-id="' + sn.id + '"]');
      controle('=Tuin Snoeien + Enter: in deze map in Tuin, en je springt ernaartoe', !!sn && sn.lijst === 'lt001' && w.__doen.gekozen === huis && !!rij && rij.classList.contains('oplicht') && vak.value === '', [!!sn, !!rij, vak.value]); }
    const opties = () => (tl.hidden ? '' : [...tl.querySelectorAll('.atoptie .nm')].map((x) => x.firstChild.textContent).join());
    await typ('=Ka');
    controle('=Ka: alleen de lijsten van de map waar je in zit (Kantoor staat in Werk: niets)', opties() === '', opties());
    await typ('=Tu');
    controle('=Tu: de lijst Tuin van deze map, zonder mapnaam', opties() === 'Tuin', opties());
    await toets('Tab');
    controle('= + Tab: wordt =Tuin ', vak.value === '=Tuin ', vak.value);
    w.eval("favorietWisselen('" + werk + "')"); await stil(40);
    await typ('*');
    controle('* : boven de balk de favoriete mappen (7 dec)', opties() === 'Werk', opties());
    await typ('*Hu');
    controle('*Hu : geen favoriete map die zo begint, niets boven de balk', opties() === '', opties());
    await typ('*We'); await toets('Tab');
    controle('*We + Tab: wordt @Werk ', vak.value === '@Werk ', vak.value);
    await typ('/=Ka');
    controle('/=Ka: de lijsten van alle mappen, met de map erachter', opties() === 'Kantoor · Werk', opties());
    await toets('Tab');
    controle('/= + Tab: wordt @Werk =Kantoor ', vak.value === '@Werk =Kantoor ', vak.value);
    await typ('=Tuin heg');
    controle('=Tuin heg: zoekt in de lijst Tuin', !!d.querySelector('#doenLijst .actierij[data-id="it001"]'));
    await toets('Enter'); await stil(60);
    controle('Enter met een treffer: het bovenste item open (bewerkscherm)', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Heg knippen');
    /* Spatie als aanvuller (10 dec): bij meer keuzes tot waar ze nog gelijk zijn; een hele naam is gekozen. Enter blijft. */
    { const spatie = async () => { const e = new w.InputEvent('beforeinput', { data: ' ', inputType: 'insertText', bubbles: true, cancelable: true }); vak.setSelectionRange(vak.value.length, vak.value.length); vak.dispatchEvent(e); if (!e.defaultPrevented) { vak.value += ' '; vak.dispatchEvent(new w.Event('input')); } await stil(60); return e.defaultPrevented; };
      await maak('Werk Thuis');
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lk101', velden: { naam: 'Kelderkast' } }, { actie: 'nieuw', soort: 'lijst', id: 'lk102', velden: { naam: 'Keldertrap' } }], huis)); await rust(800);
      await kiesMapNaam(w, d, 'Huis'); d.getElementById('tab-doen').click(); await stil(30);
      await typ('@w'); const b1 = await spatie();
      controle('@w + spatie met Werk en Werk Thuis: tot @Werk (een hele naam, dus met de spatie)', b1 && vak.value === '@Werk ', vak.value);
      await typ('@Werk t'); const b2 = await spatie();
      controle('@Werk t + spatie: alleen Werk Thuis past nog: @Werk Thuis ', b2 && vak.value === '@Werk Thuis ', vak.value);
      await typ('@Huis =ke'); const b3 = await spatie();
      controle('@Huis =ke + spatie met Kelderkast en Keldertrap: tot @Huis =Kelder, zonder spatie (verder typen)', b3 && vak.value === '@Huis =Kelder', vak.value);
      const b4 = await spatie();
      controle('nog een spatie, niets meer te winnen: een gewone spatie', !b4 && vak.value === '@Huis =Kelder ', vak.value);
      await typ('@Huis =Kelderk'); const b5 = await spatie();
      controle('@Huis =Kelderk + spatie: één lijst past: @Huis =Kelderkast ', b5 && vak.value === '@Huis =Kelderkast ', vak.value);
      await typ('=ke'); const b6 = await spatie();
      controle('=ke + spatie (lijsten van deze map): tot =Kelder', b6 && vak.value === '=Kelder', vak.value);
      await typ('@Werk Thuis Bellen'); await toets('Enter'); await rust(300);
      controle('Enter blijft: voegt toe (geen keuze bevestigen)', [...w.__doen.modellen.values()].some((m) => m.map && m.map.naam === 'Werk Thuis' && [...m.items.values()].some((r) => r.naam === 'Bellen')));
      await typ(''); }
    w.close();
  }

  /* 5zE3. Ronde van 11 dec (194): heropenen wist het uitstellen; tags filteren op elk deel (begin eerst); de puntjes bij
     "Bezig…". */
  if (deel('5zE3 heropenen wist uitstellen, tags op elk deel, puntjes bij bezig (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const werk = await maak('Werk'), huis = await maak('Huis'), nu = w.__doen.tijdstipTekst(new Date());
    const rec = (id) => w.__doen.itemVan(w.__doen.zoekItem(id));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iw001', velden: { naam: 'Elders uitgesteld', klaar: nu, uitgesteld: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'it001', velden: { naam: 'Een', notitie: '#budget' } }, { actie: 'nieuw', soort: 'item', id: 'it002', velden: { naam: 'Twee', notitie: '#jaarbudget #werk' } },
      { actie: 'nieuw', soort: 'item', id: 'it003', velden: { naam: 'Drie', notitie: '#budget2027' } }], huis));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'pw001', velden: { naam: 'Begroting', vast: '1' } }], werk)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(60);
    w.eval("actieHeropenen(zoekItem('iw001'))"); await stil(120);
    controle('heropenen van iets dat elders is uitgesteld: weer open en niet meer uitgesteld', !rec('iw001').klaar && !rec('iw001').uitgesteld, JSON.stringify(rec('iw001')));
    { const vak = d.getElementById('doenTekst'); vak.focus(); vak.value = '#bud'; vak.dispatchEvent(new w.Event('input')); await stil(40);
      const namen = () => [...d.querySelectorAll('#tagLijst .tagoptie .nm')].map((x) => x.textContent).join();
      controle('tags: "#bud" vindt ook jaarbudget (midden in de tag); wat ermee begint staat bovenaan', !d.getElementById('tagLijst').hidden && namen() === 'budget,budget2027,jaarbudget', namen());
      vak.value = '#'; vak.dispatchEvent(new w.Event('input')); await stil(40);
      controle('tags: alleen "#" geeft alle tags in de gewone volgorde', namen() === 'budget,budget2027,jaarbudget,werk', namen());
      vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await stil(40); }
    { const r = w.eval("(() => { const e = document.createElement('span'); metPuntjes(e, 'Bezig…'); const a = e.textContent + '|' + e.children.length + '|' + e.lastChild.className + '|' + e.lastChild.textContent; metPuntjes(e, 'Klaar'); const k = document.createElement('button'); k.textContent = 'Nu'; const terug = bezigKnop(k, 'Bezig…'); const b = k.textContent + '|' + !!k.querySelector('.draai') + '|' + !!k.querySelector('.puntjes'); terug(); return a + ' ' + e.textContent + '|' + e.children.length + ' ' + b + ' ' + k.textContent + '|' + k.children.length; })()");
      controle('puntjes: "Bezig…" houdt zijn tekst, de … staat in een eigen deel (.puntjes); zonder … niets extra; ook op een bezige knop, en na herstel weer weg', r === 'Bezig…|1|puntjes|… Klaar|0 Bezig…|true|true Nu|0', r); }
    w.close();
  }

  /* 5zDV. Openklappen schuift niet (14 dec, gemeld: het springen was niet fijn; tot dan schoof het blok in beeld), overal:
     Lijsten (lijst, Wacht) en Gedaan. */
  if (deel('5zDV openklappen schuift het scherm niet (14 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, nu = w.__doen.tijdstipTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lv001', velden: { naam: 'Klussen' } },
      { actie: 'nieuw', soort: 'item', id: 'iv001', velden: { naam: 'Verven', lijst: 'lv001' } }, { actie: 'nieuw', soort: 'item', id: 'iv002', velden: { naam: 'Wachten', uitgesteld: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'iv003', velden: { naam: 'Af', klaar: nu } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const gezien = []; w.__gezien = gezien; w.eval('inBeeld = (el) => { window.__gezien.push([el]); }'); // 11 dec: de app schuift zelf (geen scrollIntoView meer)
    const kop = (blok) => d.querySelector('#doenLijst [data-blok="' + blok + '"] [data-klapkop]');
    kop('uitgesteld').click(); await stil(40);
    controle('Wacht openklappen: het blok gaat open (de regel staat erin) en het scherm schuift niet', gezien.length === 0 && !!d.querySelector('#doenLijst [data-blok="uitgesteld"] .actierij[data-id="iv002"]'), String(gezien.length));
    kop('uitgesteld').click(); await stil(40);
    controle('dichtklappen schuift ook niet', gezien.length === 0 && !d.querySelector('#doenLijst .actierij[data-id="iv002"]'));
    kop('lijst:lv001').click(); await stil(40); const naDicht = gezien.length;
    kop('lijst:lv001').click(); await stil(40);
    controle('een lijst (de kop met het lijsticoon): dicht en open, het scherm schuift niet', naDicht === 0 && gezien.length === 0 && !!d.querySelector('#doenLijst [data-blok="lijst:lv001"] .actierij[data-id="iv001"]'));
    d.getElementById('tab-gedaan').click(); await stil(80);
    { const kg = () => [...d.querySelectorAll('[data-klapkop]')].filter((k) => k.offsetParent !== undefined && k.closest('#scherm-gedaan')); const voor = gezien.length;
      const aantal = kg().length;
      if (aantal) { kg()[0].click(); await stil(60); kg()[0].click(); await stil(60); }
      controle('Gedaan: een dagkop dicht en weer open schuift het scherm niet', aantal > 0 && gezien.length === voor, aantal + ' ' + (gezien.length - voor)); }
    w.close();
  }

  /* 5zDU. Wacht (11 dec): een eigen regel in het bewerkscherm (zandloper aan/uit, dag niet verplicht). Wat wacht staat in
     het blok Wacht onderaan bij Alles en Later (dicht tot je het opent); op de dag weer op zijn plek met de zandloper,
     tot je het opent of afvinkt. */
  if (deel('5zDU wacht: zandloper en dag in het bewerkscherm, blok Wacht, terug op de dag (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), over = (n) => w.__doen.verschuif(vandaag, n, 'dag'), nu = w.__doen.tijdstipTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lw001', velden: { naam: 'Klussen' } },
      { actie: 'nieuw', soort: 'item', id: 'iw001', velden: { naam: 'Contract', lijst: 'lw001', vast: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'iw002', velden: { naam: 'Reactie', lijst: 'lw001' } },
      { actie: 'nieuw', soort: 'item', id: 'iw003', velden: { naam: 'Terug vandaag', lijst: 'lw001', uitgesteld: vandaag } },
      { actie: 'nieuw', soort: 'item', id: 'iw004', velden: { naam: 'Deadline er', lijst: 'lw001', uitgesteld: '1', datum: vandaag } },
      { actie: 'nieuw', soort: 'item', id: 'iw005', velden: { naam: 'Vuilnis', lijst: 'lw001', uitgesteld: over(3), datum: over(20), herhaal: 'week' } },
      { actie: 'nieuw', soort: 'item', id: 'iw006', velden: { naam: 'Idee', soort: 'notitie', lijst: 'lw001' } },
      { actie: 'nieuw', soort: 'item', id: 'iw007', velden: { naam: 'Al klaar', klaar: nu } },
      { actie: 'nieuw', soort: 'item', id: 'iw008', velden: { naam: 'Lezen', lijst: 'lw001', uitgesteld: vandaag } },
      { actie: 'nieuw', soort: 'item', id: 'iw009', velden: { naam: 'Te laat en uitgesteld', lijst: 'lw001', uitgesteld: over(4), datum: over(-3) } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const rec = (id) => w.__doen.modelVan(huis).items.get(id), rij = (id) => d.querySelector('#doenLijst .actierij[data-id="' + id + '"]');
    const blokVan = (id) => { const r = rij(id); const b = r && r.closest('[data-blok]'); return b ? b.dataset.blok : ''; };
    const wachtBlok = () => d.querySelector('#doenLijst [data-blok="uitgesteld"]');
    const filter = async (f) => { w.eval("lijstenStand.filter = '" + f + "'; tekenLijsten()"); await stil(30); };
    controle('blok Wacht: onderaan (het laatste blok), dicht, met het aantal in de kop', !!wachtBlok() && [...d.querySelectorAll('#doenLijst [data-blok]')].pop() === wachtBlok() && !wachtBlok().querySelector('.actierij') && /3/.test(wachtBlok().textContent), wachtBlok() && wachtBlok().textContent);
    { const kn = wachtBlok().querySelector('.kopnaam');
      controle('de kop van het blok toont het icoon (de klok) in plaats van het woord; Uitgesteld alleen voor de schermlezer (11 dec)', !!kn && kn.classList.contains('pinkop') && !!kn.querySelector('svg') && !!kn.querySelector('.vh') && kn.querySelector('.vh').textContent === 'Uitgesteld' && [...kn.childNodes].every((n) => n.nodeType !== 3 || !n.textContent.trim())); }
    controle('het blok heet Uitgesteld (11 dec; heette eerst Wacht)', /Uitgesteld/.test(wachtBlok().textContent) && !/Wacht/.test(wachtBlok().textContent), wachtBlok().textContent);
    { w.eval('metMuis = () => true');
      const menu = async (id) => { rij(id).dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 50 })); await stil(60); const n = [...d.querySelectorAll('.rijmenu [role="menuitem"]')].map((b) => b.textContent.trim()); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(30); return n; };
      const m1 = await menu('iw002'), m2 = await menu('iw003');
      controle('menu: Uitstellen bij een gewoon item, Hervatten bij een item dat uitgesteld is (één woord, 11 dec)', m1.indexOf('Uitstellen') !== -1 && m1.indexOf('Hervatten') === -1 && m2.indexOf('Hervatten') !== -1 && m2.indexOf('Uitstellen') === -1, m1.join() + ' | ' + m2.join()); }
    controle('het teken heet uitgesteld voor de schermlezer', rij('iw003').querySelector('.uitgesteldteken').getAttribute('aria-label') === 'uitgesteld');
    controle('de dag is er (wacht = vandaag): op zijn plek in de lijst, met de zandloper', blokVan('iw003') === 'lijst:lw001' && !!rij('iw003').querySelector('.uitgesteldteken'), blokVan('iw003'));
    controle('de eigen datum is er (vandaag), uitgesteld zonder dag: uitstellen wint (11 dec), hij staat niet in zijn lijst', !rij('iw004') && rec('iw004').uitgesteld === '1');
    w.__doen.actieOpenen('iw002'); await stil(60);
    const kn = () => d.getElementById('uitgesteldKnop'), wd = () => d.getElementById('uitgesteldDatum');
    controle('bewerkscherm: de regel Wacht met de zandloper uit, geen dag, niets gewijzigd', !!kn() && kn().getAttribute('aria-pressed') === 'false' && wd().value === '' && d.getElementById('uitgesteldTekst').textContent === 'Uitstellen' && !w.__doen.bewerkGewijzigd());
    kn().click(); await stil(20);
    const aan = kn().getAttribute('aria-pressed') === 'true' && rec('iw002').uitgesteld === '1';
    kn().click(); await stil(20);
    controle('de zandloper zet het aan (meteen bewaard) en weer uit', aan && kn().getAttribute('aria-pressed') === 'false' && !rec('iw002').uitgesteld);
    kn().click(); d.getElementById(opslaanId()).click(); await stil(120);
    controle('aan zonder dag en Opslaan: wacht = 1; niet meer in zijn lijst', rec('iw002').uitgesteld === '1' && !rij('iw002'), JSON.stringify(rec('iw002')));
    w.eval("blokZet('uitgesteld', false); tekenLijsten()"); await stil(30);
    { const u = rij('iw002') && rij('iw002').querySelector('.uitgesteldtot');
      controle('blok Wacht open: daar staat hij, zonder het teken achter de naam en zonder datumregel; (14 dec) wel de uitstelregel: het klokje en "onbepaalde tijd"', blokVan('iw002') === 'uitgesteld' && !rij('iw002').querySelector('.uitgesteldteken') && !rij('iw002').querySelector('.wanneer') && !!u && u.textContent === 'onbepaalde tijd' && !!u.querySelector('.wicoon svg') && !u.classList.contains('laat'), u && u.textContent); }
    { const regels = (id) => { const k = rij(id).querySelector('.tekstknop'); const w = k.querySelector('.wanneer'), u = k.querySelector('.uitgesteldtot'); return { w, u, na: !!w && !!u && !!(w.compareDocumentPosition(u) & 4) && !w.contains(u) }; };
      const a = regels('iw009'), b = regels('iw005'), c = rij('iw004');
      const ic = (u) => { const g = u && u.querySelector('.wicoon svg'); return g ? g.getAttribute('stroke') : ''; };
      controle('in Uitgesteld (12 dec): eerst de eigen datum zoals in de lijst (ook te laat), daaronder op een eigen regel de uitstelregel; (14 dec) zonder "tot": het klokje en de dag zoals een datum ("+4d · …")', blokVan('iw009') === 'uitgesteld' && !!a.w && a.w.classList.contains('laat') && !b.w.classList.contains('laat') && a.na && /^\+4d · /.test(a.u.textContent) && !/tot/.test(a.u.textContent) && !a.u.querySelector('.totwoord') && !!a.u.querySelector('.wicoon svg'), a.w && a.w.textContent + ' | ' + (a.u && a.u.textContent));
      controle('uitgesteld tot na de eigen datum (14 dec): de uitstelregel en het klokje rood (hij komt te laat terug); ervoor: in de kleur van Later', a.u.classList.contains('laat') && ic(a.u) === w.eval('LAAT_KLEUR') && !b.u.classList.contains('laat') && ic(b.u) === w.eval('KLEUR.filterLater') && w.getComputedStyle(a.u).color !== w.getComputedStyle(b.u).color, ic(a.u) + ' / ' + ic(b.u));
      controle('ook met een eigen datum die nog niet te laat is: de datumregel en daaronder de uitstelregel; zonder dag (14 dec) "onbepaalde tijd", ook met een eigen datum', blokVan('iw005') === 'uitgesteld' && !!b.w && b.na && /^\+3d · /.test(b.u.textContent) && blokVan('iw004') === 'uitgesteld' && !!c.querySelector('.uitgesteldtot') && c.querySelector('.uitgesteldtot').textContent === 'onbepaalde tijd' && !!c.querySelector('.wanneer'), b.w && b.w.textContent + ' | ' + (b.u && b.u.textContent)); }
    controle('de volgorde in Uitgesteld: eerst wat een dag heeft', [...wachtBlok().querySelectorAll('.actierij')].map((r) => r.dataset.id).join() === 'iw005,iw009,iw004,iw002', [...wachtBlok().querySelectorAll('.actierij')].map((r) => r.dataset.id).join());
    w.__doen.actieOpenen('iw001'); await stil(60);
    wd().value = over(5); wd().dispatchEvent(new w.Event('change')); await stil(20);
    const ut = () => d.getElementById('uitgesteldTekst'), pl = () => d.getElementById('uitstelPijlen'), stap = (n) => pl().querySelector('[data-stap="' + n + '"]');
    controle('een dag kiezen zet Wacht aan; (14 dec) in het veld de dag zoals een datum ("+5d · …"), zonder "tot" en zonder tweede klokje (dat is de knop ervoor)', kn().getAttribute('aria-pressed') === 'true' && !d.querySelector('#uitgesteldTekst .totwoord') && /^\+5d · /.test(ut().textContent) && !ut().querySelector('svg'), ut().textContent);
    { stap(1).click(); await stil(10); const a = w.eval('bewerkStand.uitgesteld'); stap(-1).click(); stap(-1).click(); await stil(10); const b = w.eval('bewerkStand.uitgesteld');
      controle('de pijlen in het uitstelveld (14 dec): een dag later en eerder, zoals bij de datum; het veld volgt', !pl().hidden && a === over(6) && b === over(4) && /^\+4d · /.test(ut().textContent), a + ' ' + b + ' ' + ut().textContent);
      w.eval("bewerkStand.uitgesteld = verschuif(datumTekst(new Date()), 1, 'dag'); tekenUitgesteld()"); stap(-1).click(); await stil(10);
      const c = w.eval('bewerkStand.uitgesteld'), ct = ut().textContent, uitE = stap(-1).disabled; stap(1).click(); await stil(10); const e = w.eval('bewerkStand.uitgesteld');
      controle('eerder dan morgen is onbepaalde tijd (de pijl terug dan uit); later vanaf onbepaalde tijd is morgen', c === '1' && ct === 'onbepaalde tijd' && uitE && e === over(1) && !stap(-1).disabled, c + ' ' + ct + ' ' + uitE + ' ' + e);
      w.eval("bewerkStand.datum = verschuif(datumTekst(new Date()), 2, 'dag'); bewerkStand.uitgesteld = verschuif(datumTekst(new Date()), 5, 'dag'); tekenWanneer()"); await stil(10); const rood = ut().classList.contains('laat');
      w.eval("bewerkStand.datum = verschuif(datumTekst(new Date()), 9, 'dag'); tekenWanneer()"); await stil(10); const nietRood = !ut().classList.contains('laat');
      w.eval("bewerkStand.datum = verschuif(datumTekst(new Date()), 2, 'dag'); bewerkStand.soort = 'notitie'; tekenSoort()"); await stil(10); const notitie = !ut().classList.contains('laat');
      w.eval("bewerkStand.soort = 'actie'; bewerkStand.datum = ''; tekenSoort(); bewerkStand.uitgesteld = verschuif(datumTekst(new Date()), 5, 'dag'); tekenUitgesteld()"); await stil(10);
      controle('uitgesteld tot na de eigen datum (14 dec): in het veld rood; een latere eigen datum haalt het rood weg; een notitie heeft geen datum en is nooit rood', rood && nietRood && notitie && !ut().classList.contains('laat'), rood + ' ' + nietRood + ' ' + notitie);
      kn().click(); await stil(10); const weg = pl().hidden; kn().click(); await stil(10);
      controle('uitstellen uit: geen pijlen en grijs "Uitstellen"; weer aan: onbepaalde tijd met pijlen', weg && ut().textContent === 'onbepaalde tijd' && !pl().hidden, String(weg));
      wd().value = over(5); wd().dispatchEvent(new w.Event('change')); await stil(20); }
    d.getElementById(opslaanId()).click(); await stil(120);
    controle('Opslaan: de dag bewaard; een vastgezet item staat in Wacht en niet meer in Vastgezet', rec('iw001').uitgesteld === over(5) && blokVan('iw001') === 'uitgesteld' && d.querySelectorAll('#doenLijst .actierij[data-id="iw001"]').length === 1, blokVan('iw001'));
    w.__doen.actieOpenen('iw001'); await stil(60);
    wd().value = ''; wd().dispatchEvent(new w.Event('change')); await stil(20);
    const zonderDag = kn().getAttribute('aria-pressed') === 'true' && w.eval('bewerkStand.uitgesteld') === '1';
    kn().click(); d.getElementById(opslaanId()).click(); await stil(120);
    controle('de dag wissen laat Wacht aan (zonder dag); de zandloper uit en Opslaan: terug in Vastgezet', zonderDag && !rec('iw001').uitgesteld && blokVan('iw001') === 'vast', blokVan('iw001'));
    await filter('nu');
    controle('filter Nu: geen blok Uitgesteld; wat uitgesteld is staat er niet en telt niet mee, ook niet met een eigen datum van vandaag of te laat', !wachtBlok() && !rij('iw002') && !rij('iw004') && !rij('iw009') && /, 0$/.test(d.querySelector('#doenFilters button[aria-pressed="true"]').getAttribute('aria-label')), d.querySelector('#doenFilters button[aria-pressed="true"]').getAttribute('aria-label'));
    await filter('later');
    controle('filter Later: het blok Wacht staat er', !!wachtBlok());
    await filter('alles');
    w.__doen.actieOpenen('iw003'); await stil(60);
    controle('terug en geopend: wacht is weg, de zandloper in het veld uit en niets gewijzigd', !rec('iw003').uitgesteld && kn().getAttribute('aria-pressed') === 'false' && !w.__doen.bewerkGewijzigd(), JSON.stringify(rec('iw003')));
    w.__doen.actieDicht(); await stil(40);
    controle('en in de lijst geen zandloper meer', !rij('iw003').querySelector('.uitgesteldteken'));
    w.eval("actieLezen(zoekItem('iw008'))"); await stil(60);
    controle('terug en gelezen (leesvenster): wacht ook weg', !rec('iw008').uitgesteld, JSON.stringify(rec('iw008')));
    w.eval('sluitKeuze()'); await stil(30);
    w.eval("actieAfvinken(zoekItem('iw005'))"); await slaap(1700);
    controle('afgevinkt (herhalend, wachtte): wacht weg, de volgende keer staat gewoon in zijn lijst', !rec('iw005').uitgesteld && blokVan('iw005') === 'lijst:lw001', JSON.stringify(rec('iw005')));
    w.eval("blokZet('uitgesteld', true); tekenLijsten()"); await stil(20);
    w.eval("uitgesteldWissel(zoekItem('iw006')); naarNieuw(gekozen, 'iw006')"); await stil(120);
    controle('menu Wacht bij een notitie: wacht = 1, het blok Wacht open en de regel licht op', rec('iw006').uitgesteld === '1' && blokVan('iw006') === 'uitgesteld' && rij('iw006').classList.contains('oplicht'), blokVan('iw006'));
    w.eval("uitgesteldWissel(zoekItem('iw006'))"); await stil(80);
    controle('nog een keer: niet meer wachten, terug in zijn lijst', !rec('iw006').uitgesteld && blokVan('iw006') === 'lijst:lw001');
    const zoek = d.getElementById('doenTekst'); zoek.value = 'Reactie'; zoek.dispatchEvent(new w.Event('input')); await stil(60);
    controle('zoeken vindt wat wacht, met de zandloper', !!rij('iw002') && !!rij('iw002').querySelector('.uitgesteldteken'));
    zoek.value = ''; zoek.dispatchEvent(new w.Event('input')); await stil(40);
    w.__doen.actieOpenen('iw007'); await stil(60);
    controle('een item dat gedaan is: geen regel Wacht', !d.getElementById('uitgesteldVeld'));
    w.__doen.actieDicht(); await stil(40);
    /* Uitgesteld staat altijd dicht (11 dec): open alleen zolang je op Lijsten in hetzelfde filter blijft. */
    w.eval("blokZet('uitgesteld', false); tekenLijsten()"); await stil(30);
    const isOpen = () => !!wachtBlok() && !!wachtBlok().querySelector('.actierij');
    const open1 = isOpen();
    await filter('later'); const inLater = isOpen(); await filter('alles');
    controle('open gezet: open; in een ander filter (Later) staat hij dicht', open1 && !inLater && !!wachtBlok(), open1 + ' ' + inLater);
    w.eval("blokZet('uitgesteld', false); tekenLijsten()"); await stil(30);
    d.getElementById('tab-mappen').click(); await stil(60); d.getElementById('tab-doen').click(); await stil(80);
    controle('na een ander tabblad en terug: weer dicht', !!wachtBlok() && !isOpen());
    { const ak = d.getElementById('allesKlappen'); if (ak) { if (ak.getAttribute('aria-label') === 'Alles dichtklappen') { ak.click(); await stil(60); } d.getElementById('allesKlappen').click(); await stil(60); }
      controle('alles openklappen slaat Uitgesteld over: hij blijft dicht en heeft zelf geen knop alles klappen', !!ak && !!wachtBlok() && !isOpen() && !wachtBlok().querySelector('.alleskl') && !!d.querySelector('#doenLijst [data-blok="lijst:lw001"] .actierij')); }
    w.close();
  }

  /* 5zEJ. De datumregel (13 dec): de datum is grijs, het eerste woord draagt de nadruk (vet): te laat rood (het
     aantal of gisteren), vandaag groen (het woord, of de hele periode die vandaag afloopt) met het icoon van Events en een
     dun groen lijntje links van de regel, morgen alleen vet, later niets. */
  if (deel('5zEJ datumregel: nadruk op het eerste woord, icoon en lijntje bij vandaag (13 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dag = (n) => w.eval('verschuif(' + JSON.stringify(vandaag) + ', ' + n + ', "dag")'), week = w.eval('weekVan(' + JSON.stringify(vandaag) + ')');
    const zondag = w.eval('periodeGrenzen(' + JSON.stringify(week) + ').eind') === vandaag;
    w.__doen.handelen(w.__doen.metDoel([['id1', 'Eergisteren', dag(-2)], ['id2', 'Gisteren', dag(-1)], ['id3', 'Vandaag', vandaag], ['id4', 'Morgen', dag(1)], ['id5', 'Overdrie', dag(3)], ['id6', 'Dezeweek', week], ['id7', 'Zonder', '']].map(([id, naam, datum]) => ({ actie: 'nieuw', soort: 'item', id, velden: datum ? { naam, datum } : { naam } })), huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(60); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(80);
    const rij = (id) => d.querySelector('#scherm-doen .actierij[data-id="' + id + '"]'), wn = (id) => rij(id).querySelector('.wanneer');
    const vorm = (id) => { const p = wn(id).querySelector('.pasblok'); return [...p.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : '<' + n.className + ':' + n.textContent + '>')).join(''); };
    controle('te laat: het aantal dagen vet (het eerste woord), de datum erachter gewone tekst', /^<dw:−2d> · \S+ \d+ \S+( '\d\d)?$/.test(vorm('id1')) && wn('id1').classList.contains('laat'), vorm('id1'));
    controle('gisteren: het woord vet', /^<dw:gisteren> · \S+ \d+ \S+( '\d\d)?$/.test(vorm('id2')) && wn('id2').classList.contains('laat'), vorm('id2'));
    controle('vandaag: het woord vet, met het icoon van Events (stip in een ring, in de kleur van de regel) en de regel met een lijntje', /^<dw:vandaag> · \S+ \d+ \S+( '\d\d)?$/.test(vorm('id3')) && wn('id3').classList.contains('vandaag') && rij('id3').classList.contains('opvandaag') && wn('id3').querySelectorAll('.wicoon circle').length === 2 && wn('id3').querySelector('.wicoon svg').getAttribute('stroke') === 'currentColor', vorm('id3') + ' ' + rij('id3').className);
    { const mi = wn('id4').querySelector('.wicoon svg'), kl = w.getComputedStyle(wn('id4').querySelector('.dw')).color, ki = w.getComputedStyle(wn('id4').querySelector('.wicoon')).color;
      controle('morgen: het woord vet; geen lijntje; het eigen icoon van morgen (cirkel met pijltje) en de kleur van morgen voor woord en icoon', /^<dw:morgen> · \S+ \d+ \S+( '\d\d)?$/.test(vorm('id4')) && !rij('id4').classList.contains('opvandaag') && !!mi && mi.getAttribute('stroke') === 'currentColor' && wn('id4').querySelectorAll('.wicoon circle').length === 1 && wn('id4').classList.contains('morgen') && kl === ki && kl !== w.getComputedStyle(wn('id5')).color, vorm('id4') + ' ' + kl + ' ' + ki); }
    { const rk = w.getComputedStyle(wn('id4').querySelector('.dw')).color; w.__doen.actieOpenen('id4'); await stil(60);
      const bd = d.querySelector('#actieScherm .blader.morgen .dw'), bk = bd ? w.getComputedStyle(bd).color : '';
      controle('bewerkscherm: morgen in dezelfde kleur als in de lijst', !!bd && bk === rk, bk + ' ' + rk); w.eval('actieDicht()'); await stil(40); }
    controle('later: geen nadruk', /^\+3d · \S+ \d+ \S+( '\d\d)?$/.test(vorm('id5')) && !wn('id5').querySelector('.dw') && !rij('id5').classList.contains('opvandaag'), vorm('id5'));
    controle('deze week: alleen op zijn laatste dag (zondag) de hele periode vet met icoon en lijntje, anders gewoon', zondag ? /^<dw:[^>]+>$/.test(vorm('id6')) && rij('id6').classList.contains('opvandaag') : !wn('id6').querySelector('.dw') && !rij('id6').classList.contains('opvandaag'), vorm('id6') + ' zondag=' + zondag);
    { const e = w.eval('(() => { const e = wanneerRegel({ open: true, herhaal: "", datum: "2026-W50" }, "2026-12-13", ""); const p = e.querySelector(".pasblok"); return e.className + "|" + [...p.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : "<" + n.textContent + ">")).join("") + "|" + e.querySelectorAll(".wicoon circle").length; })()');
      controle('een week op zijn zondag: de periode zelf vet (er staat geen woord vandaag), met het icoon van vandaag', e === 'wanneer vandaag|<7–13 dec>|2', e); }
    const css = [...d.querySelectorAll('style')].map((x) => x.textContent).join('');
    controle('opmaak: de nadruk is vet; te laat rood en vandaag groen alleen op het woord (en het icoon); de regel zelf heeft geen eigen kleur meer; het lijntje is 2 px groen', /\.wanneer \.dw\{font-weight:700\}/.test(css) && /\.actierij \.wanneer\.laat \.dw,\.blader\.laat \.dw\{color:var\(--laat-tekst\)\}/.test(css) && /\.actierij \.wanneer\.vandaag \.dw,\.actierij \.wanneer\.vandaag \.wicoon\{color:var\(--vandaag\)\}/.test(css) && !/\.wanneer\.laat\{color/.test(css) && !/\.wanneer\.vandaag \.pasblok\{color/.test(css) && /\.actierij\.opvandaag\{box-shadow:inset 2px 0 0 var\(--vandaag\)\}/.test(css));
    w.close();
  }
  /* 5zEK. Filter op vandaag (13 dec): nog een tik op Nu toont alleen te laat en vandaag (de knop wordt de stip in de
     ring en telt alleen dat), nog een tik de hele week; het teken . in het zoekvak doet hetzelfde, met de regel Vandaag in
     het menu van het vergrootglas; met . voeg je niets toe. */
  if (deel('5zEK filter op vandaag: nog een tik op Nu en het teken punt (13 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    /* Op zondag is "deze week" hetzelfde als "vandaag": de klok van het venster gaat daarom (na het aanmaken van de map)
       naar de eerstvolgende woensdag. */
    { const E = w.Date, voor = ((3 - new Date().getDay() + 7) % 7) * 864e5; if (voor) { class D extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + voor); } static now() { return E.now() + voor; } } w.Date = D; } }
    const huis = w.__doen.gekozen, vandaag = w.eval('datumTekst(new Date())'), dag = (n) => w.eval('verschuif(' + JSON.stringify(vandaag) + ', ' + n + ', "dag")');
    const zondag = w.eval('zondagVan(' + JSON.stringify(vandaag) + ')'), inWeek = zondag !== vandaag;
    controle('de sync draait op een woensdag (zondag is niet vandaag)', inWeek && w.eval('new Date().getDay()') === 3, vandaag); // morgen valt alleen nog in deze week als het vandaag geen zondag is
    w.__doen.handelen(w.__doen.metDoel([['iv1', 'Telaat', dag(-3)], ['iv2', 'Vandaag', vandaag], ['iv3', 'Zondag', zondag], ['iv4', 'Volgendeweek', dag(8)], ['iv5', 'Zonder', '']].map(([id, naam, datum]) => ({ actie: 'nieuw', soort: 'item', id, velden: datum ? { naam, datum } : { naam } })), huis)); await stil(80);
    w.eval('filterGebaar.d = "niets"'); // de dubbeltik (sorteren) staat hier uit: het gaat om de enkele tik
    d.getElementById('tab-doen').click(); await stil(60);
    const knop = (i) => [...d.querySelectorAll('#doenFilters .filter:not(.aanuit)')][i], namen = () => [...d.querySelectorAll('#scherm-doen .actierij .nm')].map((x) => x.textContent).sort().join();
    const week = inWeek ? 'Telaat,Vandaag,Zondag' : 'Telaat,Vandaag,Zondag'; // op zondag is Zondag ook vandaag
    knop(1).click(); await stil(80);
    controle('een tik op Nu: te laat en deze week, het kalendericoon, "Nu, 3"', namen() === week && knop(1).getAttribute('aria-label') === 'Nu, 3' && !knop(1).dataset.dag && knop(1).querySelectorAll('circle').length === 0 && !w.__doen.lijstenStand.tweede, namen() + ' ' + knop(1).getAttribute('aria-label'));
    knop(1).click(); await stil(80);
    const alleenDag = inWeek ? 'Telaat,Vandaag' : 'Telaat,Vandaag,Zondag', tal = inWeek ? 2 : 3;
    controle('nog een tik op Nu: alleen te laat en vandaag; de knop is de stip in de ring, heet Vandaag en telt alleen dat; de hint zegt wat hij toont', namen() === alleenDag && knop(1).getAttribute('aria-label') === 'Vandaag, ' + tal && knop(1).dataset.dag === '1' && knop(1).querySelectorAll('circle').length === 2 && knop(1).getAttribute('aria-pressed') === 'true' && knop(1).dataset.uitleg === 'Vandaag: te laat en vandaag' && knop(1).querySelector('.n').textContent === String(tal), namen() + ' ' + knop(1).getAttribute('aria-label'));
    knop(1).click(); await stil(80);
    controle('nog een tik: weer de hele week', namen() === week && knop(1).getAttribute('aria-label') === 'Nu, 3' && !knop(1).dataset.dag, namen());
    knop(1).click(); await stil(60); knop(0).click(); await stil(60);
    controle('een ander filter kiezen zet vandaag uit: Alles toont alles', namen() === 'Telaat,Vandaag,Volgendeweek,Zondag,Zonder' && !w.__doen.lijstenStand.tweede, namen());
    knop(1).click(); await stil(60);
    controle('en terug op Nu staat de hele week er weer (vandaag blijft niet hangen)', namen() === week && !knop(1).dataset.dag, namen());
    knop(2).click(); await stil(60); knop(2).click(); await stil(60);
    controle('een tweede tik op Later (17 dec): alleen morgen (hier niets), de knop heet Morgen; nog een tik weer Later', namen() === '' && w.__doen.lijstenStand.tweede === 'morgen' && knop(2).getAttribute('aria-label') === 'Morgen, 0', namen() + ' ' + knop(2).getAttribute('aria-label'));
    knop(2).click(); await stil(60);
    controle('… en terug: Later met Volgendeweek', namen() === 'Volgendeweek' && !w.__doen.lijstenStand.tweede, namen());
    /* Alt+6 is de knop Nu: nog een keer is dus ook vandaag. */
    knop(0).click(); await stil(60);
    const alt6 = async () => { d.dispatchEvent(new w.KeyboardEvent('keydown', { key: '6', code: 'Digit6', altKey: true, bubbles: true, cancelable: true })); await stil(80); };
    await alt6(); const eenKeer = namen(), nogWeek = !w.__doen.lijstenStand.tweede; await alt6();
    controle('Alt+6 kiest Nu, nog een keer Alt+6 is vandaag', eenKeer === week && nogWeek && namen() === alleenDag && w.__doen.lijstenStand.tweede === true && knop(1).dataset.dag === '1', eenKeer + ' / ' + namen() + ' ' + w.__doen.lijstenStand.tweede);
    /* Rechtermuisknop op de knop Nu (met een muis): bovenaan de wissel naar alleen vandaag. */
    w.eval('metMuis = () => true'); knop(1).click(); await stil(60);
    const rechts = async () => { knop(1).dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 100, clientY: 60 })); await stil(40); return [...d.querySelectorAll('.rijmenu button')].map((b) => b.textContent); };
    const r1 = await rechts(); [...d.querySelectorAll('.rijmenu button')][0].click(); await stil(80);
    const r2 = await rechts(); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(40);
    controle('het menu van de knop Nu: bovenaan "Alleen vandaag"; gekozen: het filter staat op vandaag en het menu zegt "Hele week"', r1[0] === 'Alleen vandaag' && namen() === alleenDag && w.__doen.lijstenStand.tweede === true && r2[0] === 'Hele week', r1.join() + ' / ' + r2.join());
    /* Alleen morgen (13 dec): alleen in dit menu. Los van de week: ook als morgen in de volgende week valt. */
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iv6', velden: { naam: 'Morgen', datum: dag(1) } }], huis)); await stil(80);
    const kies = async (naam) => { await rechts(); [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent === naam).click(); await stil(80); };
    controle('het menu op vandaag: Hele week en Alleen morgen (niet Alleen vandaag); het menu op de week: Alleen vandaag en Alleen morgen', r2.slice(0, 2).join() === 'Hele week,Alleen morgen' && r1.slice(0, 2).join() === 'Alleen vandaag,Alleen morgen', r1.join() + ' / ' + r2.join());
    await kies('Alleen morgen');
    controle('Alleen morgen: alleen wat morgen speelt; de knop heet Morgen en telt 1', namen() === 'Morgen' && w.__doen.lijstenStand.tweede === 'morgen' && knop(1).dataset.dag === 'morgen' && knop(1).getAttribute('aria-label') === 'Morgen, 1' && knop(1).getAttribute('aria-pressed') === 'true', namen() + ' ' + knop(1).getAttribute('aria-label'));
    const r3 = await rechts(); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(40);
    controle('het menu op morgen: Hele week en Alleen vandaag', r3.slice(0, 2).join() === 'Hele week,Alleen vandaag', r3.join());
    knop(1).click(); await stil(80);
    controle('nog een tik op de knop: weer de hele week', w.__doen.lijstenStand.tweede === false && !knop(1).dataset.dag, String(w.__doen.lijstenStand.tweede));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'weg', soort: 'item', id: 'iv6' }], huis)); await stil(80);
    w.eval('metMuis = () => false');
    /* De dubbeltik (het gebaar, hier Licht / donker) op Nu: de wissel van de eerste tik wordt teruggezet. */
    w.eval('filterGebaar.d = "donker"'); await slaap(450); knop(1).click(); await stil(60); if (w.__doen.lijstenStand.tweede) { await slaap(450); knop(1).click(); await stil(60); }
    await slaap(450); { const dk = () => d.documentElement.classList.contains('donker'), s0 = dk(); knop(1).click(); await stil(10); knop(1).click(); await stil(80);
      controle('dubbeltik op Nu: het gebaar (licht / donker wisselt), en het filter blijft de hele week', dk() === !s0 && !w.__doen.lijstenStand.tweede && namen() === week, [dk(), w.__doen.lijstenStand.tweede, namen()].join(' ')); w.eval('donkerWissel()'); }
    w.eval('filterGebaar.d = "niets"'); await slaap(450);
    /* Tijdens zoeken geldt de wissel niet: een tik op Nu zoekt dan in de hele week. */
    knop(1).click(); await stil(60); { const vak0 = d.getElementById('doenTekst'); vak0.focus(); vak0.value = 'zon'; vak0.dispatchEvent(new w.Event('input')); await stil(120);
      const overal = namen(); knop(1).dispatchEvent(new w.MouseEvent('mousedown', { bubbles: true, cancelable: true })); knop(1).click(); await stil(100);
      controle('zoeken met vandaag aan: "zon" vindt Zondag en Zonder; een tik op Nu zoekt in de hele week (Zondag), niet alleen in vandaag', w.__doen.lijstenStand.tweede === true && overal === 'Zonder,Zondag'.split(',').sort().join() && namen() === 'Zondag', overal + ' / ' + namen());
      vak0.value = ''; vak0.dispatchEvent(new w.Event('input')); vak0.blur(); await stil(120); }
    /* Het teken . in het zoekvak. */
    knop(0).click(); await stil(60);
    const vak = d.getElementById('doenTekst'), typ = async (x) => { vak.focus(); vak.value = x; vak.dispatchEvent(new w.Event('input')); await stil(120); };
    await typ('.');
    controle('het teken . in het zoekvak: alleen te laat en vandaag (in Alles)', namen() === alleenDag, namen());
    { const st = w.__doen.lijstenStand, nu = () => d.querySelector('#doenFilters .filter[data-filter="nu"]'), groen = (b) => /47, ?125, ?50|2F7D32/i.test(b.style.background);
      controle('. in het vak: Nu licht op (de stip in de ring, een kader), Alles blijft gekozen; de eigen stand van Nu blijft de week (13 dec)', vak.value === '.' && nu().classList.contains('licht') && nu().querySelectorAll('circle').length === 2 && nu().getAttribute('aria-pressed') === 'false' && st.filter === 'alles' && st.tweede === false, vak.value + ' ' + nu().className + ' ' + st.filter);
      await typ('');
      controle('vak leeg: Nu toont weer de week (geen kader, geen stip)', !nu().classList.contains('licht') && nu().querySelectorAll('circle').length === 0, nu().className);
      st.filter = 'nu'; st.tweede = true; w.__doen.tekenLijsten(); await stil(60);
      controle('Nu op vandaag (de knop zelf): groen gevuld, niet oranje', nu().getAttribute('aria-pressed') === 'true' && groen(nu()) && !nu().classList.contains('licht'), nu().style.background);
      st.tweede = false; w.__doen.tekenLijsten(); await stil(60); await typ('.');
      controle('Nu gekozen (de week) met . in het vak: een kader met de stip, geen vlak (17 dec)', !groen(nu()) && nu().classList.contains('licht') && nu().querySelectorAll('circle').length === 2, nu().style.background);
      st.filter = 'alles'; w.__doen.tekenLijsten(); await stil(60); }
    await typ('. tel');
    controle('. met tekst: binnen vandaag gezocht', namen() === 'Telaat', namen());
    await typ('.!');
    controle('. met !: te combineren (hier niets belangrijks: Niets gevonden)', namen() === '' && /Niets gevonden/.test(d.getElementById('doenLijst').textContent), namen());
    await typ('. erbij'); const voor = w.__doen.acties.length; d.getElementById('doenInbox').click(); await stil(80);
    { const n = w.__doen.acties.find((x) => x.naam === 'erbij');
      controle('met . voeg je een actie voor vandaag toe (18 dec, review punt 1; was: niets)', w.__doen.acties.length === voor + 1 && !!n && n.datum === w.eval('datumTekst(new Date())'));
      if (n) w.__doen.handelen(w.__doen.metDoel([{ actie: 'weg', soort: 'item', id: n.id }], n.b)); await stil(60); }
    await typ(''); vak.blur(); await stil(60);
    d.getElementById('doenLinks').click(); await stil(60);
    const mi = [...d.querySelectorAll('#tagLijst .menuiconen .menuicoon')];
    controle('het menu van het vergrootglas: Vandaag vooraan in de rij van wanneer (na Volgen, voor Morgen), met de stip in de ring', mi.map((b) => b.dataset.menu).join('') === '^!->.:&[#' && mi[4].querySelector('.nm').textContent === 'Vandaag' && mi[4].querySelectorAll('circle').length === 2, mi.map((b) => b.dataset.menu).join(''));
    mi[4].click(); await stil(120);
    controle('de keuze zet de punt in het vak en filtert', vak.value === '.' && namen() === alleenDag, vak.value + ' ' + namen());
    w.close();
  }
};
