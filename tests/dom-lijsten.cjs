'use strict';
/* DOM-tests: de Lijsten-tab: toevoegen, blokken, filters, sorteren, zoeken, vegen. Draaien via doen-dom.cjs (DEEL=<nummer of woord> werkt zoals altijd). */
const { maakMap, html, vensters, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, kopMenu, druk: vinger, veeg: veegRij, kiesMapNaam, J, R, FORMAAT, archiveer, archiefOpen, zetKeuze } = require('./hulp-dom.cjs');

module.exports = async () => {

  if (deel('5m Doen: toevoegen, groepen, afvinken (herhalend schuift door), bewerken met period')) {
    const odC = onedrive('');
    const wC = await start(odC);
    await rust(800);
    const dC = wC.document;
    wC.__doen.lijstenStand.filter = 'alles';
    dC.getElementById('tab-doen').click(); await stil(50);
    controle('doen: invoer onderaan "Actie of notitie", leeg scherm "Geen acties of notities"', !dC.getElementById('balk-doen').hidden && dC.getElementById('doenTekst').placeholder === 'Actie of notitie' && /Geen acties of notities/.test(dC.getElementById('doenLijst').textContent));
    for (const n of ['Vuilnis buiten zetten', 'Lamp vervangen']) { dC.getElementById('doenTekst').value = n; dC.defaultView.__doen.actieToevoegen(); await stil(30); }
    const groepen = () => [...dC.querySelectorAll('#doenLijst .kopbalk')].map((k) => k.textContent.replace(/\s+/g, ' ').trim()).join('|');
    const rijC = (n) => [...dC.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === n);
    const laat = (n) => !!rijC(n) && !!rijC(n).querySelector('.wanneer.laat');
    controle('doen: nieuwe acties in Alles, in het blok Nieuw (2 dec laat) en zonder datum', groepen() === 'Nieuw2' && dC.querySelectorAll('#doenLijst .actierij').length === 2 && !rijC('Lamp vervangen').querySelector('.wanneer'), groepen());
    rijC('Vuilnis buiten zetten').querySelector('.tekst').click(); await stil(30);
    controle('doen: bewerkscherm met Actie, Notitie, Link, Wanneer (niets gekozen, Herh. rechts en uit, 1 dec avond), geen Herhalen', !dC.getElementById('actieScherm').hidden && dC.getElementById('actieNaam').value === 'Vuilnis buiten zetten'
      && [...dC.querySelectorAll('#wanneerSoort button')].map((b) => b.textContent).join() === 'Dag,Wk,Mnd,Kw.,Jr,Herh.' && !dC.querySelector('#wanneerSoort [role="radio"][aria-checked="true"]') && dC.getElementById('herhaalAan').disabled && dC.getElementById('herhaalVeld').hidden);
    [...dC.querySelectorAll('#wanneerSoort button')][0].click(); await stil(10);
    const vandaag = wC.__doen.datumTekst(new Date());
    controle('doen: Dag kiezen begint bij vandaag; Herhalen (uit) rechts op de regel van Vandaag (1 dec)', dC.getElementById('herhaalVeld').hidden && !dC.getElementById('herhaalAan').hidden && dC.getElementById('herhaalAan').getAttribute('aria-checked') === 'false'
      && dC.querySelector('.blader label').textContent === wC.eval("dagRegel(datumTekst(new Date()), datumTekst(new Date())).lang") && /^vandaag · [a-z]{2} \d+ \w+$/.test(dC.querySelector('.blader label').textContent), dC.querySelector('.blader label').textContent);
    dC.querySelector('.blader [aria-label="Eerder"]').click(); await stil(10);
    dC.getElementById('herhaalAan').click(); await stil(10);
    controle('Herhalen aan: meteen elke week; de knoppen Wk, Mnd, Kw., ½ jr, Jr (geen Nee), alle vijf te kiezen bij een dag', !dC.getElementById('herhaalVeld').hidden && dC.getElementById('herhaalAan').getAttribute('aria-checked') === 'true' && wC.__doen.bewerkStand.herhaal === 'week'
      && [...dC.querySelectorAll('#herhaalSoort button')].map((b) => b.textContent + (b.disabled ? '-' : '')).join() === 'Wk,Mnd,Kw.,½ jr,Jr', [...dC.querySelectorAll('#herhaalSoort button')].map((b) => b.textContent).join());
    dC.getElementById('actieOpslaan').click(); await stil(50);
    const gisteren = wC.__doen.verschuif(wC.__doen.datumTekst(new Date()), -1, 'dag');
    controle('doen: gisteren is te laat (rood; A–Z gewoon op naam, 2 dec), met herhaalteken', laat('Vuilnis buiten zetten') && /wk$/.test(rijC('Vuilnis buiten zetten').querySelector('.wanneer').textContent), groepen());
    const w0 = wC.__doen.wachtrij.length, h0 = wC.__doen.model.archief.size;
    rijC('Vuilnis buiten zetten').querySelector('.rondje').click(); await stil(50);
    const volgende = wC.eval("volgendeKeer('" + gisteren + "', 'week', datumTekst(new Date()))");
    controle('doen: herhalend afvinken: eerst 1,5 s grijs op zijn plek, geen melding, nog niets verstuurd', rijC('Vuilnis buiten zetten').classList.contains('vertrekt') && laat('Vuilnis buiten zetten') && !dC.querySelector('#meldingen .melding') && wC.__doen.wachtrij.length === w0, groepen());
    rijC('Vuilnis buiten zetten').querySelector('.rondje').click(); await stil(30);
    controle('doen: terugtikken binnen 1,5 s: niets gebeurd (geen Archief-regel, niets in de wachtrij)', !rijC('Vuilnis buiten zetten').classList.contains('vertrekt') && laat('Vuilnis buiten zetten') && wC.__doen.wachtrij.length === w0 && wC.__doen.model.archief.size === h0);
    rijC('Vuilnis buiten zetten').querySelector('.rondje').click(); await slaap(1700);
    controle('doen: na 1,5 s schuift hij door naar de volgende keer; geen melding (30 nov avond: terughalen kan in Gedaan)', !!rijC('Vuilnis buiten zetten') && !rijC('Vuilnis buiten zetten').classList.contains('vertrekt') && !laat('Vuilnis buiten zetten') && !/gedaan\./.test(dC.getElementById('meldingen').textContent), groepen());
    await rust(2500);
    controle('doen: in het bestand de volgende keer en wanneer (niet wie)', new RegExp('^actie;Vuilnis buiten zetten;datum=' + volgende + ';herhaal=week;klaar=[^;]+(;op=[^;]+;opu=[^;]+)?(;gew=[^;]+)?$', 'm').test(R(odC.bestanden['doen.json'].tekst)), R(odC.bestanden['doen.json'].tekst));
    rijC('Lamp vervangen').querySelector('.rondje').click(); await stil(30);
    controle('doen: gewoon afvinken blijft eerst grijs staan', rijC('Lamp vervangen').classList.contains('vertrekt'));
    await slaap(1700); await rust(1800);
    controle('doen: daarna weg van Lijsten, in het tabblad Gedaan (met de kopie van de herhalende: 2; 7 dec)', !/Gedaan/.test(groepen()) && !rijC('Lamp vervangen') && wC.eval('gedaanRegels().length') === 2, groepen());
    wC.eval("gedaanTerug(acties.find((a) => a.naam === 'Lamp vervangen').id, 'item')"); await stil(30);
    controle('doen: terugzetten zet hem terug in de lijst (zonder datum)', !!rijC('Lamp vervangen') && !rijC('Lamp vervangen').classList.contains('gedaan') && wC.eval('gedaanRegels().length') === 1, groepen());
    rijC('Lamp vervangen').querySelector('.tekst').click(); await stil(20);
    dC.getElementById('actieLink').value = 'http://ah.nl'; dC.getElementById('actieLink').dispatchEvent(new wC.Event('input'));
    dC.getElementById('actieOpslaan').click(); await stil(20);
    controle('doen: onveilige link geweigerd', !dC.getElementById('actieScherm').hidden && !!dC.getElementById('m-fout'));
    dC.getElementById('actieDicht').click(); await stil(20);
    [...dC.getElementById('keuze').querySelectorAll('.knop')][0].click(); await stil(20);
    controle('doen: sluiten met wijzigingen vraagt; Weggooien sluit', dC.getElementById('actieScherm').hidden);
    const links = dC.getElementById('doenLinks'), vak = dC.getElementById('doenTekst');
    controle('balk links: in rust een vergrootglas; tik = het zoekmenu (1 dec); in het vak tikken = typen', links.getAttribute('aria-label') === 'Zoeken' && (links.click(), !dC.getElementById('tagLijst').hidden) && (links.click(), vak.focus(), dC.activeElement === vak) && links.getAttribute('aria-label') === 'Annuleren');
    vak.value = 'lamp'; vak.dispatchEvent(new wC.Event('input')); await stil(20);
    controle('balk links: typen filtert', [...dC.querySelectorAll('#doenLijst .actierij')].length === 1);
    links.click(); await stil(20);
    controle('balk links: de pijl maakt leeg, sluit het toetsenbord en toont alles weer', vak.value === '' && dC.activeElement !== vak && links.getAttribute('aria-label') === 'Zoeken' && [...dC.querySelectorAll('#doenLijst .actierij:not(.gedaan)')].length === 2);
  }

  if (deel('5zAG sorteerknop A–Z of datum (1 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    const v = w.__doen.datumTekst(new Date()), wk = w.__doen.weekVan(w.__doen.datumTekst(new Date())), later = w.__doen.verschuif(w.__doen.weekVan(w.__doen.datumTekst(new Date())), 2, 'week'), gisteren = w.__doen.verschuif(w.__doen.datumTekst(new Date()), -1, 'dag');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 's0005', velden: { naam: 'Bank', datum: wk } }, { actie: 'nieuw', soort: 'item', id: 's0001', velden: { naam: 'Zaag', datum: v } }, { actie: 'nieuw', soort: 'item', id: 's0002', velden: { naam: 'Appel' } }, { actie: 'nieuw', soort: 'item', id: 's0003', velden: { naam: 'Kast', datum: later } }, { actie: 'nieuw', soort: 'item', id: 's0004', velden: { naam: 'Mest', datum: gisteren } }], huis)); await stil(20);
    w.__doen.lijstenStand.filter = 'alles'; d.getElementById('tab-doen').click(); await stil(30);
    const volg = () => [...d.querySelectorAll('#doenLijst .actierij:not(.gedaan) .nm')].map((x) => x.firstChild.textContent).join();
    const k = () => d.getElementById('sorteren');
    controle('titelbalk van rechts naar links: Gedaan-doosje, sorteerknop, Per lijst / Eén lijst, Smal venster, licht/donker (8 dec: links van Smal venster), wolk; het Gedaan-doosje van de laptopstand (die helemaal rechts, 4 dec), niet meer in de lijstkop; standaard A–Z, ook te laat op naam (2 dec)', !!k() && !k().hidden && k().parentNode === d.querySelector('header') && d.getElementById('wolk').nextElementSibling === d.getElementById('kopDonker') && d.getElementById('kopDonker').nextElementSibling === d.getElementById('kopSmal') && d.getElementById('kopSmal').nextElementSibling === d.getElementById('kopIndeling') && d.getElementById('kopIndeling').nextElementSibling === k() && k().nextElementSibling === d.getElementById('kopGedaan') && !d.querySelector('#doenLijst #sorteren') && k().getAttribute('aria-label') === 'Sorteren: A–Z' && volg() === 'Appel,Bank,Kast,Mest,Zaag', volg());
    await sorteerKies(w, d, 'datum');
    /* Deze week telt tot en met zondag: op zondag valt Bank samen met Zaag (vandaag) en gaat de naam voor (6 dec). */
    controle('Op datum (menu, 2 dec): zonder datum achteraan; het icoon wisselt (kalendertje los van de pijl); bewaard', volg() === (new Date().getDay() === 0 ? 'Mest,Bank,Zaag' : 'Mest,Zaag,Bank') + ',Kast,Appel' && !!k().querySelector('rect[x="1.5"][width="9"]') && k().getAttribute('aria-label') === 'Sorteren: op datum' && (await w.__doen.kvGet('sorteerDatum')) !== '1', volg());
    (w.__doen.lijstenStand.filter = 'later', w.__doen.tekenLijsten()); await stil(20);
    const later2 = volg();
    await sorteerKies(w, d, 'az');
    controle('ook in een filter (Later): datum en A–Z', later2.indexOf('Kast') !== -1 && volg().indexOf('Kast') !== -1, later2 + ' | ' + volg());
    (w.__doen.lijstenStand.filter = 'nu', w.__doen.tekenLijsten()); await stil(20);
    controle('Nu, A–Z: niet meer vast op datum', volg() === 'Bank,Mest,Zaag', volg());
    d.getElementById('tab-mappen').click(); await stil(30);
    controle('sorteerknop alleen op Lijsten', k().hidden);
    d.getElementById('tab-doen').click(); await stil(30);
    w.__doen.actieOpenen('s0002'); await stil(30);
    controle('sorteerknop weg met de editor erover, terug na sluiten', k().hidden && (w.__doen.actieDicht(), !k().hidden));
    w.close();
  }

  if (deel('5zAH zoeken op map en lijst met @ (1 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const werkbv = await maak('Werk BV'); const werk = await maak('Werk'); const huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Klussen' } }, { actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Gras maaien', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Kraan', lijst: 'l2222' } }, { actie: 'nieuw', soort: 'item', id: 'i3333', velden: { naam: 'Los ding' } }, { actie: 'nieuw', soort: 'item', id: 'i4444', velden: { naam: 'Oud', lijst: 'l1111', klaar: '2026-11-01T10:00' } }], huis));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'w1111', velden: { naam: 'Offerte' } }], werkbv)); await rust(2500);
    await kiesMapNaam(w, d, 'Werk'); await rust(1500);
    d.getElementById('tab-doen').click(); await stil(30);
    const vak = d.getElementById('doenTekst'), tl = d.getElementById('tagLijst');
    const opties = () => tl.hidden ? '' : [...tl.querySelectorAll('.atoptie .nm')].map((x) => x.textContent).join();
    const blokken = () => [...d.querySelectorAll('#doenLijst .blok')].map((b) => b.querySelector('.kopnaam').textContent + ':' + [...b.querySelectorAll('.zoekrij .nm')].map((x) => x.firstChild.textContent).join('+')).join(' | ');
    const typ = async (x) => { vak.focus(); vak.value = x; vak.dispatchEvent(new w.Event('input')); await stil(30); };
    d.getElementById('doenLinks').click(); await stil(20);
    controle('menu (12 dec, compact): regels / * @ = (waar), dan één rij iconen ^ ! - & . # (wat en tag; 13 dec: . vandaag); @ = Map en lijst', [...tl.querySelectorAll('.menuoptie')].map((b) => b.dataset.menu).join() === '/,*,@,=' && [...tl.querySelectorAll('.menuiconen .menuicoon')].map((b) => b.dataset.menu).join() === '^,!,-,&,.,#' && tl.lastElementChild.classList.contains('menuiconen') && [...tl.querySelectorAll('.menuicoon')].every((b) => b.querySelector('.nm.vh').textContent.length > 2) && tl.querySelector('[data-menu="@"] .nm').textContent === 'Map en lijst');
    tl.querySelector('[data-menu="@"]').click(); await stil(40);
    controle('@: Map? bovenaan (6 dec), dan de mappen, boven de balk; + uit', vak.value === '@' && opties() === 'Map?,Huis,Werk,Werk BV' && d.getElementById('doenPlus').classList.contains('uit'), opties());
    await typ('@we');
    controle('typen filtert de mappen', opties() === 'Werk,Werk BV', opties());
    await typ('@bv');
    controle('ook een woord in de naam (6 dec): @bv vindt Werk BV', opties() === 'Werk BV', opties());
    await typ('@Werk B');
    controle('"@Werk B": nog de map Werk BV (niet de lijsten van Werk)', /Werk BV/.test(opties()), opties());
    await typ('@s');
    controle('ook ergens in de naam: @s vindt Huis', opties() === 'Huis', opties());
    await typ('@');
    [...tl.querySelectorAll('.atoptie')].find((b) => b.textContent === 'Map?').click(); await stil(40);
    controle('Map? gekozen (6 dec): "@Map? ", toetsenbord blijft open om door te typen', vak.value === '@Map? ' && d.activeElement === vak, vak.value);
    await typ('@');
    [...tl.querySelectorAll('.atoptie')].find((b) => b.textContent === 'Huis').click(); await stil(40);
    controle('map gekozen: "@Huis ", de lijsten met Lijst? bovenaan; alles van Huis per lijst, zonder gedane', vak.value === '@Huis ' && opties() === 'Lijst?,Klussen,Tuin' && blokken() === 'Huis · Lijst?:Los ding | Huis · Klussen:Kraan | Huis · Tuin:Gras maaien' && d.getElementById('doenFilters').hidden, opties() + ' / ' + blokken());
    [...tl.querySelectorAll('.atoptie')].find((b) => b.textContent === 'Tuin').click(); await stil(40);
    controle('lijst gekozen (6 dec): "@Huis Tuin " met een spatie, toetsenbord blijft open om door te typen, alleen Tuin; de gekozen map blijft Werk', vak.value === '@Huis Tuin ' && d.activeElement === vak && tl.hidden && blokken() === 'Huis · Tuin:Gras maaien' && w.__doen.gekozen === werk, blokken());
    await typ('@Huis ?'); vak.blur(); await stil(20);
    controle('"@Huis ?": alleen Lijst?', blokken() === 'Huis · Lijst?:Los ding', blokken());
    await typ('@Huis k');
    controle('"@Huis k": lijsten die zo beginnen (keuze en treffers)', opties() === 'Klussen' && blokken() === 'Huis · Klussen:Kraan', opties() + ' / ' + blokken());
    await typ('@Huis u');
    controle('lijsten: ook ergens in de naam (6 dec): "@Huis u" toont Klussen en Tuin', opties() === 'Klussen,Tuin', opties());
    await typ('@Werk BV'); vak.blur(); await stil(20);
    controle('"@Werk BV": de langste mapnaam wint (niet Werk met lijst bv)', blokken() === 'Map?:Offerte'.replace('Map?', 'Werk BV · Lijst?'), blokken());
    await typ('@Huis Tuin'); vak.blur(); await stil(20);
    d.querySelector('#doenLijst .zoekrij[data-id="i1111"] .tekstknop').click(); await stil(40);
    controle('tik: het bewerkscherm van Gras maaien (Huis); gekozen blijft Werk', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Gras maaien' && w.__doen.bewerkStand.map === huis && w.__doen.gekozen === werk);
    d.getElementById('actieDicht').click(); await stil(40);
    d.querySelector('#doenLijst .zoekrij[data-id="i1111"] button.rondje').click(); await slaap(1800);
    controle('rondje: afgevinkt in Huis; weg uit de treffers; het zoeken blijft', !!w.__doen.modelVan(huis).items.get('i1111').klaar && !d.querySelector('#doenLijst .zoekrij[data-id="i1111"]') && vak.value === '@Huis Tuin');
    const n0 = w.__doen.modelVan(werk).items.size;
    await typ('@Huis'); d.getElementById('doenPlus').click(); await stil(30);
    controle('+ doet bij @ niets', w.__doen.modelVan(werk).items.size === n0 && vak.value === '@Huis');
    vak.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' })); await stil(40);
    controle('Enter bij @ (2 dec): het bovenste resultaat in het bewerkscherm, niets toegevoegd', !d.getElementById('actieScherm').hidden && w.__doen.modelVan(werk).items.size === n0);
    d.getElementById('actieDicht').click(); await stil(40);
    /* Een map die nog niet op dit apparaat staat: eerst Laden…, dan opgehaald. */
    (w.__doen.kopieen.delete(huis), w.__doen.modellen.delete(huis));
    await typ('x'); await typ('@Huis Klussen'); vak.blur();
    await rust(4000); await stil(100);
    controle('map nog niet hier: opgehaald en getoond', !!w.__doen.kopieVan(huis) && blokken() === 'Huis · Klussen:Kraan', blokken());
    await typ('');
    controle('vak leeg: gewoon Lijsten, filters terug', !d.getElementById('doenFilters').hidden && !d.querySelector('#doenLijst .zoekrij'));
    w.close();
  }

  if (deel('5zAI zoekmenu in Mappen en het map- en lijstscherm (1 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const werk = await maak('Werk'); const huis = await maak('Huis');
    w.__doen.handelen([{ actie: 'zet', soort: 'map', id: huis, veld: 'notitie', oud: '', nieuw: 'Ons huis #thuis' }]);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Klussen' } }, { actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Gras', lijst: 'l1111', prio: 'hoog', notitie: '#buiten' } }, { actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Kraan', lijst: 'l2222' } }, { actie: 'nieuw', soort: 'item', id: 'i3333', velden: { naam: 'Los', prio: 'hoog' } }, { actie: 'nieuw', soort: 'item', id: 'i5555', velden: { naam: 'Bel' } }, { actie: 'nieuw', soort: 'item', id: 'i4444', velden: { naam: 'Hek', lijst: 'l1111', notitie: '#buiten' } }], huis)); await rust(2500);
    d.getElementById('tab-mappen').click(); await stil(30);
    const knop = d.getElementById('mapLinks'), vak = d.getElementById('mapTekst'), tl = d.getElementById('tagLijst');
    const menu = () => [...tl.querySelectorAll('[role="menuitem"]')].map((b) => b.dataset.menu).join();
    knop.click(); await stil(20);
    controle('Mappen: het vergrootglas geeft een menu met * (favoriete mappen, 7 dec), dan ^ (12 dec: Mappen met een pin), - (Overige mappen) en #, als één rij iconen', !tl.hidden && menu() === '*,^,-,#' && tl.querySelectorAll('.menuoptie').length === 0 && tl.querySelector('[data-menu="-"] .nm').textContent === 'Overige mappen' && tl.querySelector('[data-menu="^"] .nm').textContent === 'Mappen met een pin' && knop.getAttribute('aria-expanded') === 'true', menu());
    { /* ^ in Mappen: alleen de mappen waar iets vastgezet in beeld staat (universal pin). */
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ip111', velden: { naam: 'Vastgezet in Werk', vast: '1' } }], werk)); await rust(2500);
      tl.querySelector('[data-menu="^"]').click(); await stil(40);
      const rijen = () => [...d.querySelectorAll('#mapLijst .maprij .nm')].map((x) => x.textContent.trim()).join(), kop = () => (d.querySelector('#mapLijst .kopnaam, #mapLijst h3, #mapLijst .koptitel') || { textContent: '' }).textContent;
      controle('Mappen, ^: het teken in het vak, alleen de map met een pin (Werk), onder de kop Vastgezet', vak.value === '^' && rijen() === 'Werk' && /Vastgezet/.test(d.getElementById('mapLijst').textContent), vak.value + ' | ' + rijen());
      vak.value = '^hui'; vak.dispatchEvent(new w.Event('input')); await stil(30);
      controle('Mappen, ^ met zoektekst: binnen de mappen met een pin', rijen() === '', rijen());
      vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await stil(30); knop.click(); await stil(20); if (!tl.querySelector('[data-menu="#"]')) { knop.click(); await stil(20); } }
    tl.querySelector('[data-menu="#"]').click(); await stil(30);
    controle('Mappen, #: de tags uit de notities van de mappen', vak.value === '#' && [...tl.querySelectorAll('.tagoptie .nm')].map((x) => x.textContent).join() === 'thuis');
    vak.value = '#thu'; vak.dispatchEvent(new w.Event('input')); await stil(30);
    const mappen = () => [...d.querySelectorAll('#mapLijst .maprij .nm')].map((x) => x.firstChild.textContent).join();
    controle('Mappen, #thu: alleen de map met die tag', mappen() === 'Huis', mappen());
    vak.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' })); await stil(30);
    controle('Mappen, Enter bij #: geen nieuwe map en geen foutmelding', w.__doen.mapLijst().length === 2 && !d.querySelector('#meldingen .melding.fout'));
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await stil(30);
    d.querySelector('#mapLijst .maprij[data-id="' + huis + '"] .naar').click(); await stil(40);
    knop.click(); await stil(20);
    controle('mapscherm: menu met * (Favoriete lijsten, 12 dec), ^, !, -, & (herhaal), . (vandaag, 13 dec) en #', menu() === '*,^,!,-,&,.,#' && tl.querySelector('[data-menu="*"] .nm').textContent === 'Favoriete lijsten', menu());
    tl.querySelector('[data-menu="#"]').click(); await stil(20);
    vak.value = '#buiten'; vak.dispatchEvent(new w.Event('input')); await stil(30);
    const treffers = () => [...d.querySelectorAll('#mapTreffers .zoekrij .nm')].map((x) => x.firstChild.textContent).join();
    controle('mapscherm, #buiten: de acties met die tag', treffers() === 'Gras,Hek', treffers());
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await stil(30);
    knop.click(); await stil(20); tl.querySelector('[data-menu="!"]').click(); await stil(40);
    const lijsten = () => [...d.querySelectorAll('#mapScherm .maprij .nm')].map((x) => x.textContent + ':' + (x.parentNode.querySelector('.lijsttal') || {}).textContent).join();
    d.querySelector('#mapLos .kopbalk').click(); await stil(20);
    const los = () => [...d.querySelectorAll('#mapLos .zoekrij .nm')].map((x) => x.firstChild.textContent).join();
    controle('mapscherm, ! in het vak (7 dec): Lijst? alleen belangrijk, alleen lijsten met iets belangrijks (met dat aantal)', vak.value === '!' && los() === 'Los' && lijsten() === 'Tuin:1', vak.value + ' ' + los() + ' / ' + lijsten());
    controle('! hoort bij dit vak: Lijsten filtert niet mee', w.eval("zoekTekens(document.getElementById('doenTekst').value).prio") === '');
    d.querySelector('#mapScherm .maprij[data-id="l1111"]').click(); await stil(40);
    if (vak.value !== '!') { vak.value = '!'; vak.dispatchEvent(new w.Event('input')); await stil(40); }
    const items = () => [...d.querySelectorAll('#mapScherm .mapinhoud .zoekrij .nm')].map((x) => x.firstChild.textContent).join();
    controle('lijstscherm, !: alleen Gras', items() === 'Gras', items());
    vak.value = '^'; vak.dispatchEvent(new w.Event('input')); await stil(40);
    controle('lijstscherm, ^: alleen wat vastgezet is (niets)', items() === '', items());
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await stil(40);
    controle('vak leeg: Gras en Hek', items() === 'Gras,Hek', items());
    knop.click(); await stil(20); tl.querySelector('[data-menu="#"]').click(); await stil(20);
    vak.value = '#buiten'; vak.dispatchEvent(new w.Event('input')); await stil(30);
    controle('lijstscherm, #buiten: de acties van deze lijst met die tag', items() === 'Gras,Hek', items());
    w.close();
  }

  if (deel('5z18 M5 ronde 4: herhalen uitzetten bij een eerder gedane actie → blijft open.')) {
    const odH5 = onedrive('actie;Filter;datum=' + datumTekstT(7) + ';herhaal=week;klaar=' + datumTekstT(-1) + 'T09:00\n');
    const wH5 = await start(odH5); await rust(800);
    const aid = wH5.__doen.acties[0].id;
    wH5.document.getElementById('tab-doen').click(); await stil(30);
    wH5.__doen.actieOpenen(aid);
    wH5.document.getElementById('herhaalAan').click(); // Herhalen uit (1 dec: de schakelaar, geen knop Nee meer)
    wH5.document.getElementById('actieOpslaan').click(); await stil(100);
    controle('herhalen uit bij een eerder gedane actie: blijft open (M5 ronde 4)', wH5.__doen.acties[0].open === true && !wH5.__doen.acties[0].herhaal);
    wH5.close();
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
    dF.getElementById('tab-doen').click(); await stil(50);
    const knoppen = () => [...dF.querySelectorAll('#doenFilters .filter')].map((b) => b.getAttribute('aria-label').replace(', ', ':') + (b.getAttribute('aria-pressed') === 'true' ? '*' : '') + (b.querySelector('svg') && b.querySelector('.n').textContent === b.getAttribute('aria-label').split(', ')[1] ? '' : '!')).join(',');
    const koppen = () => [...dF.querySelectorAll('#doenLijst .kopbalk')].map((k) => k.firstChild.textContent).join(',');
    const namen = () => [...dF.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.textContent).join(',');
    const knop = (n) => [...dF.querySelectorAll('#doenFilters .filter')].find((b) => b.getAttribute('aria-label').startsWith(n + ','));
    controle('doen-filters: Alles (standaard, links), Nu, Later, Ooit, Herhalend; icoon en aantal', /^Alles:5\*,Nu:2,Later:2,Ooit:1,Herhalend:0$/.test(knoppen()) && koppen() === '', knoppen() + ' ' + koppen());
    controle('Alles: echt alles, zonder tussenkoppen; A–Z ook met te laat (rood) gewoon op naam (2 dec)', namen() === 'Later maand,Te laat,Vandaag,Volgend jaar,Zomaar' && !!dF.querySelector('#doenLijst .actierij .wanneer.laat'), namen());
    { const ic = (naam) => { const r = [...dF.querySelectorAll('#doenLijst .actierij')].find((x) => x.querySelector('.nm').textContent === naam); const s = r && r.querySelector('.wanneer .wicoon svg'); return s ? s.getAttribute('stroke') : '-'; };
      controle('rij: klein icoon van het filter in die kleur voor de datum (te laat: donkerrood, 2 dec); zonder periode geen icoon', ic('Te laat') === '#B42318' && ic('Volgend jaar') === '#0E6E8C' && ic('Zomaar') === '-', [ic('Te laat'), ic('Volgend jaar'), ic('Zomaar')].join()); }
    wF.eval("{ const a = acties.find((x) => x.naam === 'Zomaar'); handelen([{ actie: 'zet', soort: 'item', id: a.id, veld: 'prio', oud: '', nieuw: 'hoog' }]); }"); await stil(30);
    controle('A–Z met belangrijk: die bovenaan, dan alles op naam (2 dec)', namen() === 'Zomaar,Later maand,Te laat,Vandaag,Volgend jaar', namen());
    wF.eval("{ const a = acties.find((x) => x.naam === 'Zomaar'); handelen([{ actie: 'zet', soort: 'item', id: a.id, veld: 'prio', oud: 'hoog', nieuw: '' }]); }"); await stil(30);
    wF.eval("{ const a = acties.find((x) => x.naam === 'Later maand'); handelen([{ actie: 'zet', soort: 'item', id: a.id, veld: 'prio', oud: '', nieuw: 'laag' }]); }"); await stil(30);
    controle('onbelangrijk: onderaan (2 dec)', namen() === 'Te laat,Vandaag,Volgend jaar,Zomaar,Later maand', namen());
    await zetKeuze(wF, 'sorteerDatum', '1'); await stil(20);
    controle('op datum: onbelangrijk ook onderaan', namen().split(',').pop() === 'Later maand' && namen().split(',')[0] === 'Te laat', namen());
    await zetKeuze(wF, 'sorteerDatum', ''); await stil(20);
    wF.eval("{ const a = acties.find((x) => x.naam === 'Later maand'); handelen([{ actie: 'zet', soort: 'item', id: a.id, veld: 'prio', oud: 'laag', nieuw: '' }]); }"); await stil(30);
    knop('Nu').click(); await stil(20);
    controle('Nu: te laat en deze week (stap 8: geen tussenkoppen meer; te laat eerst)', koppen() === '' && /^Te laat/.test(namen()) && /Vandaag/.test(namen()) && !/Volgend jaar|Zomaar/.test(namen()), koppen() + ' ' + namen());
    knop('Later').click(); await stil(20);
    controle('Later: na deze week (ook volgend jaar), niet zonder periode', /Volgend jaar/.test(namen()) && !/Zomaar|Vandaag|Te laat/.test(namen()), namen());
    knop('Ooit').click(); await stil(20);
    controle('Ooit: alleen zonder periode', koppen() === '' && namen() === 'Zomaar', koppen() + ' ' + namen());
    wF.__doen.handelen([{ actie: 'zet', soort: 'item', id: wF.__doen.acties.find((a) => a.naam === 'Volgend jaar').id, veld: 'herhaal', oud: '', nieuw: 'jaar' }]); await stil(20);
    /* Herhaal is een schakelaar (12 dec): binnen de gekozen periode; de periode blijft gekozen. */
    knop('Herhalend').click(); await stil(20);
    controle('Herhaal aan binnen Ooit: niets (wat herhaalt heeft een datum); Ooit blijft gekozen, Herhaal aan met een kader (geen vol vlak)', namen() === '' && /Ooit:0\*,Herhalend:0\*$/.test(knoppen()) && knop('Herhalend').classList.contains('aanuit') && !knop('Herhalend').style.background, knoppen() + ' ' + namen());
    knop('Alles').click(); await stil(20);
    controle('Alles met Herhaal aan: alle herhalende acties; de periodes tellen alleen wat herhaalt', namen() === 'Volgend jaar' && koppen() === '' && knoppen() === 'Alles:1*,Nu:0,Later:1,Ooit:0,Herhalend:1*', knoppen() + ' ' + namen());
    knop('Nu').click(); await stil(20);
    controle('Nu met Herhaal aan: niets van wat nu speelt herhaalt', namen() === '' && /Nu:0\*/.test(knoppen()) && /Herhalend:0\*$/.test(knoppen()), knoppen() + ' ' + namen());
    knop('Herhalend').click(); await stil(20);
    controle('Herhaal uit: weer alles van Nu; het aantal bij Herhaal is wat er in Nu herhaalt', /Herhalend:0$/.test(knoppen()) && /Nu:2\*/.test(knoppen()) && namen().split(',').length === 2, knoppen() + ' ' + namen());
    wF.eval('herhaalAlles()'); await stil(20);
    controle('vasthouden of rechtsklik op Herhaal (herhaalAlles): Alles gekozen en Herhaal aan, zoals de knop eerst deed', namen() === 'Volgend jaar' && /^Alles:1\*/.test(knoppen()) && /Herhalend:1\*$/.test(knoppen()), knoppen() + ' ' + namen());
    wF.eval('metMuis = () => true'); knop('Herhalend').dispatchEvent(new wF.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 100, clientY: 100 })); await stil(20);
    controle('rechtsklik op Herhaal: een eigen menu (Herhaal uit, Alles wat herhaalt)', [...dF.querySelectorAll('.rijmenu button')].map((b) => b.textContent.trim()).join() === 'Herhaal uit,Alles wat herhaalt', [...dF.querySelectorAll('.rijmenu button')].map((b) => b.textContent.trim()).join());
    [...dF.querySelectorAll('.rijmenu button')][0].click(); await stil(20);
    controle('Herhaal uit via het menu: Alles zonder schakelaar', /^Alles:5\*/.test(knoppen()) && /Herhalend:1$/.test(knoppen()), knoppen());
    dF.getElementById('tab-instellingen').click(); await stil(30);
    const st = [...dF.querySelectorAll('#doenStandaard button')];
    controle('instelling: Doen standaard, Alles gekozen; icoon met de kortste naam', st.map((b) => b.textContent).join() === 'Alles,Nu,Later,Ooit' && st.every((b) => !!b.querySelector('svg')) && st[0].getAttribute('aria-checked') === 'true');
    st[1].click(); await stil(30);
    dF.getElementById('tab-doen').click(); await stil(30);
    controle('instelling: Doen opent op Nu; bewaard per telefoon (niet in het bestand)', /Nu:\d\*/.test(knoppen()) && !/doenStandaard|standaard/.test(R(odF.bestanden['doen.json'].tekst)) && wF.__doen.lijstenStand.standaard === 'nu', knoppen());
  }

  if (deel('5z48 gisteren, vandaag, morgen')) {
    const g = datumTekstT(-1), v = datumTekstT(0), m = datumTekstT(1);
    const odD = onedrive('actie;Fiets;datum=' + v + '\nactie;Band;datum=' + m + '\nactie;Lamp;klaar=' + g + 'T10:00\n');
    const wD = await start(odD); await rust(1200); const dD = wD.document;
    const kort = (d) => wD.eval("(() => { const x = dagVan('" + d + "'); return WEEKDAGEN[x.getDay()] + ' ' + x.getDate() + ' ' + MAANDEN[x.getMonth()]; })()"); // met de weekdag (6 dec)
    controle('relDag: gisteren, vandaag, morgen, anders leeg', wD.eval("[relDag('" + g + "'), relDag('" + v + "T09:00'), relDag('" + m + "'), relDag('" + datumTekstT(-2) + "')].join()") === 'gisteren,vandaag,morgen,');
    controle('dagTekst: lang "gisteren za 27 nov" (met de weekdag, 6 dec), kort "gisteren"; andere dag ongewijzigd', wD.eval("JSON.stringify(dagTekst('" + g + "', 'x'))") === JSON.stringify({ lang: 'gisteren ' + kort(g), kort: 'gisteren' }) && wD.eval("JSON.stringify(dagTekst('2020-01-01', 'x'))") === '{"lang":"x","kort":"x"}');
    wD.eval("Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return this.classList.contains('pas') ? 80 : 0; } }); Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get() { return this.classList.contains('pas') ? 200 : 0; } })");
    wD.__doen.tekenLijsten();
    dD.getElementById('tab-doen').click(); await stil(60);
    const wanneer = (n) => { const r = [...dD.querySelectorAll('#doenLijst .actierij')].find((x) => x.querySelector('.nm').textContent === n); return r && r.querySelector('.wanneer') ? r.querySelector('.wanneer').textContent : ''; };
    controle('Doen, past niet: "vandaag" en "morgen" zonder datum', wanneer('Fiets') === 'vandaag' && wanneer('Band') === 'morgen', wanneer('Fiets') + '|' + wanneer('Band'));
    wD.eval("delete HTMLElement.prototype.clientWidth; delete HTMLElement.prototype.scrollWidth"); wD.eval("Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return this.classList.contains('pas') ? 300 : 0; } }); Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get() { return this.classList.contains('pas') ? 200 : 0; } })");
    wD.eval('opnieuwMeten()'); await stil(60); // andere breedte: opnieuw meten zonder opnieuw te tekenen (review stap 5)
    controle('andere breedte (opnieuwMeten), past nu wel: "vandaag · zo 28 nov" en "morgen · ma 29 nov" (13 dec: met een punt)', wanneer('Fiets') === 'vandaag · ' + kort(v) && wanneer('Band') === 'morgen · ' + kort(m), wanneer('Fiets') + '|' + wanneer('Band'));
    controle('logboek: "gisteren 14:30"; kop Backups "Gisteren · …"', wD.eval("logTijd('" + g + " 14:30')") === 'gisteren 14:30' && /^Gisteren · /.test(wD.eval("datumLabel('" + g + "')")));
    wD.close();
  }

  /* 5z49. Deel 2: week als periode (10). */
  if (deel('5z49 week als periode')) {
    const odW = onedrive('actie;Ramen lappen\n');
    const wW = await start(odW); await rust(1200); const dW = wW.document;
    const nu = wW.__doen.weekVan(wW.__doen.datumTekst(new Date())), volgende = wW.__doen.verschuif(wW.__doen.weekVan(wW.__doen.datumTekst(new Date())), 1, 'week');
    /* Week bij een actie */
    wW.__doen.lijstenStand.filter = 'alles';
    dW.getElementById('tab-doen').click(); await stil(30);
    [...dW.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === 'Ramen lappen').querySelector('.tekst').click(); await stil(30);
    [...dW.querySelectorAll('#wanneerSoort button')].find((b) => b.textContent === 'Wk').click(); await stil(10);
    const label = () => dW.querySelector('#wanneerBlader label') ? dW.querySelector('#wanneerBlader label').firstChild.textContent : '';
    controle('Week kiezen: deze week ("7–13 dec · wk50": de dagen en het weeknummer, 11 dec), met kalender (dag in die week); het kalendericoon "Deze week" staat uit', /^\d+( \w+ – |–)\d+ \w+ · wk\d+$/.test(label()) && !!dW.querySelector('#wanneerBlader input[type="date"]') && dW.getElementById('wanneerNu').getAttribute('aria-label') === 'Deze week' && dW.getElementById('wanneerNu').disabled, label());
    dW.getElementById('herhaalAan').click(); await stil(10);
    controle('Week: herhalen alleen Wk; de rest grijs (1 dec)', [...dW.querySelectorAll('#herhaalSoort button')].map((b) => b.textContent + (b.disabled ? '-' : '')).join() === 'Wk,Mnd-,Kw.-,½ jr-,Jr-');
    dW.getElementById('herhaalAan').click(); await stil(10);
    dW.querySelector('#wanneerBlader [aria-label="Later"]').click(); await stil(10);
    const pijlIn = (el) => !!el && el.querySelectorAll('svg.pijl').length === 1 && el.textContent.indexOf('\u2192') === -1;
    controle('Later: volgende week ("+1w · 14–20 dec · wk51", 11 dec: zoals de regel, zonder pijl); het kalendericoon springt terug', /^\+1w · \d.* · wk\d+$/.test(label()) && !pijlIn(dW.querySelector('#wanneerBlader label .pas')) && !dW.getElementById('wanneerNu').disabled, label());
    {
      const j = new Date().getFullYear(), jj = String(j + 1).slice(2);
      const pr = (x) => wW.eval("JSON.stringify(periodeRegel('" + x + "', datumTekst(new Date())))");
      controle('maand in de regel voluit, kort als het niet past (1 dec): "december", "januari \'' + jj + '"', pr(j + '-12') === JSON.stringify({ lang: 'december', kort: 'dec' }) && pr((j + 1) + '-01') === JSON.stringify({ lang: "januari '" + jj, kort: "jan '" + jj }), pr((j + 1) + '-01'));
      const wt = wW.eval("JSON.stringify(wanneerTreden('" + (j + 1) + "-01', datumTekst(new Date())))");
      controle('datumveld, maand: januari \'' + jj + ' → jan \'' + jj + ' → jan ' + jj + ' → jan', wt === JSON.stringify(["januari '" + jj, "jan '" + jj, 'jan ' + jj, 'jan']), wt);
    }
    {
      const vw = wW.__doen.verschuif(wW.__doen.weekVan(wW.__doen.datumTekst(new Date())), 1, 'week'), j = new Date().getFullYear();
      wW.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'ls001', velden: { naam: 'Lezen week', datum: vw } }, { actie: 'nieuw', soort: 'item', id: 'ls002', velden: { naam: 'Lezen maand', datum: j + 1 + '-01' } }]); await stil(20);
      const lees = (id) => { (wW.__doen.sluitKeuze(), wW.__doen.actieLezen(wW.__doen.acties.find((a) => a.id === id))); const t = [...dW.querySelectorAll('#keuze .nregel.grijs')].map((x) => x.textContent).join('|'); wW.__doen.sluitKeuze(); return t; };
      const lw = lees('ls001'), lm = lees('ls002');
      controle('leesvenster: de datum voluit; een week met het weeknummer (10 dec), een maand alleen voluit', /^week \d+( \d{4})? \(\d+–\d+ [a-z]{3}\)$|^week \d+( \d{4})? \(\d+ [a-z]{3} – \d+ [a-z]{3}\)$/.test(lw) && lm === 'januari ' + (j + 1), lw + ' / ' + lm);
    }
    {
      /* Kwartaal (1 dec): het kalendericoon in het datumveld toont het kwadrant van het gekozen kwartaal. */
      const j = new Date().getFullYear() + 1, kw = (q) => { wW.eval("bewerkStand.datum = '" + j + "-K" + q + "'; tekenWanneer()"); const p = dW.querySelector('#wanneerNu path[fill]'); return p ? p.getAttribute('d') : ''; };
      const terug = wW.__doen.bewerkStand.datum, k1 = kw(1), k3 = kw(3);
      wW.eval("bewerkStand.datum = '" + terug + "'; tekenWanneer()");
      controle('datumveld, kwartaal: het icoon volgt het gekozen kwartaal (K1 rechtsboven, K3 linksonder)', k1 === wW.eval('KWART[0]') && k3 === wW.eval('KWART[2]'), k1 + ' / ' + k3);
    }
    controle('lijstregel volgende week: "wk 7–13 dec" met de eigen pijl, zonder haakjes (2 dec), geen teken → (1 dec)', wW.eval("(() => { const s = document.createElement('span'); dagIn(s, '', periodeRegel('" + volgende + "', datumTekst(new Date()))); return /^wk \\d/.test(s.textContent) && !/[()]/.test(s.textContent) && s.querySelectorAll('svg.pijl').length === 1 && s.querySelector('svg.pijl').getAttribute('aria-label') === 'volgende'; })()"));
    const inp = dW.querySelector('#wanneerBlader input[type="date"]');
    const verder = wW.__doen.verschuif(wW.__doen.datumTekst(new Date()), 21, 'dag');
    inp.value = verder; inp.dispatchEvent(new wW.Event('change')); await stil(10);
    controle('kalender: een dag kiezen zet de week van die dag', wW.__doen.bewerkStand.datum === wW.__doen.weekVan(verder) && /^\+3w · \d.* · wk\d+$/.test(label()), wW.__doen.bewerkStand.datum + ' ' + label());
    dW.getElementById('wanneerNu').click(); await stil(10);
    controle('tik op het kalendericoon: terug naar deze week', wW.__doen.bewerkStand.datum === nu);
    dW.getElementById('actieOpslaan') ? dW.getElementById('actieOpslaan').click() : dW.querySelector('#actieScherm .opslaan').click(); await stil(40);
    controle('opgeslagen als ISO-week', wW.__doen.acties.find((a) => a.naam === 'Ramen lappen').datum === nu, wW.__doen.acties.find((a) => a.naam === 'Ramen lappen').datum);
    const wanneer = () => { const r = [...dW.querySelectorAll('#doenLijst .actierij')].find((x) => x.querySelector('.nm').textContent === 'Ramen lappen'); return r && r.querySelector('.wanneer') ? r.querySelector('.wanneer').textContent : ''; };
    controle('in de lijst: deze week alleen de dagen ("30 nov – 6 dec"; 10 dec: geen "nu", geen weeknummer) met het icoon van Week', /^\d+(–| [a-z]{3} – )\d+ [a-z]{3}$/.test(wanneer()) && !/[()]|nu|wk/.test(wanneer()) && !!dW.querySelector('#doenLijst .actierij .wicoon'), wanneer());
    wW.eval("Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return this.classList.contains('pas') ? 80 : 0; } }); Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get() { return this.classList.contains('pas') ? 200 : 0; } })");
    wW.__doen.handelen([{ actie: 'zet', soort: 'item', id: wW.__doen.acties.find((a) => a.naam === 'Ramen lappen').id, veld: 'datum', oud: nu, nieuw: wW.__doen.verschuif(nu, 3, 'week') }]); await stil(60);
    controle('past niet (gemeten): "+3 wk" (10 dec; was "wkN")', wanneer() === '+3 wk', wanneer());
    { const R = (d, v) => { const r = wW.eval('weekRegel(' + JSON.stringify(d) + ', ' + JSON.stringify(v) + ')'); return r.lang + '|' + r.kort; };
      const r = [R('2026-W50', '2026-12-09'), R('2026-W51', '2026-12-09'), R('2026-W52', '2026-12-13'), R('2026-W48', '2026-12-09'), R('2027-W02', '2026-12-09'), R('2026-W49', '2026-12-09')];
      controle('week in de regel (10 dec): deze week de dagen; +1, +2; te laat −2; een ander jaar met \'27; een week over twee maanden', r.join(' ; ') === "7–13 dec|deze wk ; +1w · 14–20 dec|+1 wk ; +2w · 21–27 dec|+2 wk ; −2w · 23–29 nov|−2 wk ; +5w · 11–17 jan '27|+5 wk ; −1w · 30 nov – 6 dec|−1 wk", r.join(' ; ')); }
    { const T = (d) => wW.eval("weekTreden('" + d + "', '2026-12-04').join('|')"), r = [T('2026-W49'), T('2026-W50'), T('2026-W51'), T('2026-W47'), T('2027-W35'), T('2027-W02')];
      controle('datumveld, weektreden (11 dec): zoals de regel met het weeknummer erachter; te smal zonder het nummer, dan de korte vorm',
        r.join(' / ') === "30 nov – 6 dec · wk49|30 nov – 6 dec|deze wk / +1w · 7–13 dec · wk50|+1w · 7–13 dec|+1 wk / +2w · 14–20 dec · wk51|+2w · 14–20 dec|+2 wk / −2w · 16–22 nov · wk47|−2w · 16–22 nov|−2 wk / +9m · 30 aug – 5 sep '27 · wk35|+9m · 30 aug – 5 sep '27|+9m / +6w · 11–17 jan '27 · wk2|+6w · 11–17 jan '27|+6 wk", r.join(' / ')); }
    controle('datumveld, dag in een ander jaar: \'27, dan 27, dan zonder jaar; (12 dec) eerst met het aantal dagen ervoor, te smal zonder', wW.eval("wanneerTreden('2030-09-30', '2026-12-01').join('|')") === "+3j · ma 30 sep '30|+3j · ma 30 sep 30|+3j · ma 30 sep|ma 30 sep '30|ma 30 sep 30|ma 30 sep" && /^morgen · \S+ \d+ \S+\|morgen$/.test(wW.eval("wanneerTreden(verschuif(datumTekst(new Date()), 1, 'dag'), datumTekst(new Date())).join('|')")), wW.eval("wanneerTreden('2030-09-30', '2026-12-01').join('|')") + ' / ' + wW.eval("wanneerTreden(verschuif(datumTekst(new Date()), 1, 'dag'), datumTekst(new Date())).join('|')"));
    { const D = (d, v) => { const r = wW.eval('dagRegel(' + JSON.stringify(d) + ', ' + JSON.stringify(v) + ')'); return r.lang + '|' + r.kort; };
      { const nu0 = wW.__doen.datumTekst(new Date()), ov = (n) => wW.__doen.verschuif(nu0, n, 'dag'), kop = (x) => x.split(' · ')[0];
        const H = (d) => wW.eval("afstandHoe('2026-12-14', '" + d + "', true)"), sch = ['2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04', '2027-02-13', '2027-02-14', '2027-12-13', '2027-12-14', '2029-06-01', '2026-12-01', '2026-11-24', '2026-10-14'].map(H).join();
        const wk = ['2027-W06', '2027-W08', '2028-W01', '2026-W48'].map((d) => wW.eval("weekRegel('" + d + "', '2026-12-14')")).map((r) => r.lang.split(' · ')[0] + '|' + r.kort).join();
        controle('schaal (14 dec): tot twee weken dagen, tot twee maanden weken, tot een jaar maanden, dan jaren; naar beneden afgerond, maanden op de kalender; te laat met een min; ook bij weken (kort zonder "wk" bij maanden)', sch === '+13d,+2w,+2w,+3w,+8w,+2m,+11m,+1j,+2j,−13d,−2w,−2m' && wk === '+8w|+8 wk,+2m|+2m,+1j|+1j,−3w|−3 wk', sch + ' / ' + wk); }
      const nu = wW.__doen.datumTekst(new Date()), over = (n) => wW.__doen.verschuif(nu, n, 'dag'), r = [D(over(3), nu), D(over(2), nu), D(over(-2), nu), D(over(-9), nu)].map((x) => x.split(' · ')[0]).join();
      const rel = [D(over(0), nu), D(over(1), nu), D(over(-1), nu)].map((x) => x.split(' ')[0] + '|' + x.split('|')[1]).join();
      controle('dag in de regel (12 dec): vanaf twee dagen het aantal dagen ervoor (+3d, +2d; te laat −2d, −9d); vandaag, morgen en gisteren blijven het woord; te smal alleen de dag', r === '+3d,+2d,−2d,−9d' && rel === 'vandaag|vandaag,morgen|morgen,gisteren|gisteren' && D(over(3), nu).split('|')[1].indexOf('·') === -1 && D(over(3), nu).split(' · ')[1].split('|')[0] === D(over(3), nu).split('|')[1], r + ' / ' + rel + ' / ' + D(over(3), nu)); }
    { const nu = wW.__doen.datumTekst(new Date());
      wW.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'dg0001', velden: { naam: 'Over drie dagen', datum: wW.__doen.verschuif(nu, 3, 'dag') } }]); await stil(80);
      wW.eval("lijstenStand.filter = 'alles'; toonScherm('doen'); tekenLijsten()"); await stil(60);
      const pb = wW.document.querySelector('.actierij[data-id="dg0001"] .wanneer .pasblok');
      /* In deze testomgeving past niets (geen echte breedtes), dus staat de korte vorm er; de lange vorm van de regel zelf opvragen. */
      const kort = pb && pb.textContent; if (pb && pb.langMaken) pb.langMaken();
      controle('en zo staat het in de lijst: de datumregel van de actie heeft "+3d · …" als lange vorm en alleen de dag als korte', !!pb && /^\+3d · /.test(pb.textContent) && pb.textContent.split(' · ')[1] === kort, pb && pb.textContent + ' | ' + kort); }
    void volgende;
    wW.close();
  }
  if (deel('5z73 acties vastzetten en ster (29 nov)')) {
    const nu = new Date(), dt = (x) => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
    const gister = dt(new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - 1)), volgJaar = String(nu.getFullYear() + 1);
    const odP = onedrive('actie;Belasting;datum=' + gister + '\nactie;APK;datum=' + volgJaar + '\nactie;Kerstkaarten;datum=' + volgJaar + '\nactie;Zomaar\n');
    const wP = await start(odP); await rust(1500); const dP = wP.document;
    dP.getElementById('tab-doen').click(); await stil(30);
    const id = (n) => wP.eval("acties.find((a) => a.naam === " + JSON.stringify(n) + ").id");
    const namen = () => [...dP.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.textContent).join(',');
    const koppen = () => [...dP.querySelectorAll('#doenLijst .kopbalk')].map((k) => k.firstChild.textContent).join(',');
    /* Leesvenster: punaise en ster in de kop, meteen. Sinds 4 dec alleen wat niet in de kop van het bewerkscherm past:
       een smal scherm, dan staan ze allemaal hier. */
    Object.defineProperty(wP, 'innerWidth', { configurable: true, value: 200 });
    wP.veegActies(dP.querySelector('.actierij[data-id="' + id('Kerstkaarten') + '"]')).l.doe(); await stil(20);
    const k = dP.getElementById('keuze');
    controle('leesvenster: punaise, ! en ↓ in de kop (2 dec), uit', !!k.querySelector('.kop .merk-vast') && k.querySelector('.kop .merk-vast').getAttribute('aria-pressed') === 'false' && k.querySelector('.kop .merk-vast').nextElementSibling === k.querySelector('.kop .merk-hoog') && k.querySelector('.kop .merk-hoog').nextElementSibling === k.querySelector('.kop .merk-laag') && k.querySelector('.kop .merk-laag').nextElementSibling.classList.contains('kruis') && k.querySelector('.kop .merk-hoog').getAttribute('aria-label') === 'Belangrijk');
    k.querySelector('.merk-laag').click(); await stil(30); k.querySelector('.merk-hoog').click(); await stil(30);
    controle('leesvenster: ↓ dan !: ! aan, ↓ weer uit (sluiten elkaar uit)', k.querySelector('.merk-hoog').getAttribute('aria-pressed') === 'true' && k.querySelector('.merk-laag').getAttribute('aria-pressed') === 'false' && wP.eval("centraalModel.items.get(" + JSON.stringify(id('Kerstkaarten')) + ").prio") === 'hoog');
    k.querySelector('.merk-hoog').click(); await stil(30);
    k.querySelector('.merk-vast').focus(); k.querySelector('.merk-vast').click(); await stil(30);
    controle('punaise: de focus blijft op de knop (review)', dP.activeElement === k.querySelector('.merk-vast'));
    controle('punaise: meteen vastgezet (zonder Opslaan), knop aan, in het bestand gaat het mee', k.querySelector('.merk-vast').getAttribute('aria-pressed') === 'true' && wP.eval("centraalModel.items.get(" + JSON.stringify(id('Kerstkaarten')) + ").vast") === '1');
    k.querySelector('.kruis').click(); await stil(20);
    controle('lijst: blok Vastgezet bovenaan, niet nog eens eronder; de punaise in de kop, niet in de regel (6 dec); de schermlezer hoort "vastgezet"', koppen() === 'Vastgezet' && namen().split(',')[0] === 'Kerstkaarten' && namen().split(',').filter((x) => x === 'Kerstkaarten').length === 1
      && !!dP.querySelector('[data-blok="vast"] .kopnaam.pinkop svg') && !dP.querySelector('.actierij[data-id="' + id('Kerstkaarten') + '"] .rijmerk') && /vastgezet/.test(dP.querySelector('.actierij[data-id="' + id('Kerstkaarten') + '"] .vh').textContent), koppen() + ' ' + namen());
    for (const f of ['Nu', 'Ooit']) {
      [...dP.querySelectorAll('#doenFilters .filter')].find((b) => b.getAttribute('aria-label').startsWith(f + ',')).click(); await stil(20);
      controle('vastgezet ook in ' + f, koppen().split(',')[0] === 'Vastgezet' && namen().split(',')[0] === 'Kerstkaarten', koppen() + ' ' + namen());
    }
    { const hk = () => [...dP.querySelectorAll('#doenFilters .filter')].find((b) => b.getAttribute('aria-label').startsWith('Herhalend,'));
      hk().click(); await stil(20);
      controle('Herhaal aan (12 dec): alleen wat herhaalt, dus een vastgezet item dat niet herhaalt staat er niet', namen().indexOf('Kerstkaarten') === -1, koppen() + ' ' + namen());
      hk().click(); await stil(20); }
    [...dP.querySelectorAll('#doenFilters .filter')][0].click(); await stil(20);
    Object.defineProperty(wP, 'innerWidth', { configurable: true, value: 1024 });
    wP.__doen.actieOpenen(id('APK')); await stil(30);
    const kop = dP.querySelector('#actieScherm .wdkop');
        const prio = () => wP.eval("centraalModel.items.get(" + JSON.stringify(id('APK')) + ").prio") || '';
    controle('bewerkscherm: rondje, vlag, punaise en prioriteit in de kop (11 dec; geen Nieuw); geen oog meer (8 dec), links alleen het omzetten', kop.querySelectorAll('.merkknop').length === 4 && !kop.querySelector('.merk-nieuw') && !dP.getElementById('actieLees') && kop.querySelector('.merkknop').previousElementSibling !== null);
    dP.getElementById('actiePrio').click(); await stil(30); dP.querySelector('.rijmenu button').click(); await stil(30);
    controle('belangrijk via de kop van het bewerkscherm (het prioriteitsmenu, 11 dec): meteen, de knop toont het rode uitroepteken', prio() === 'hoog' && dP.getElementById('actiePrio').querySelector('svg path').getAttribute('fill') === '#C62828');
    wP.__doen.actieDicht(); await stil(30);
    wP.eval("actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'vast'); actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'prio', 'hoog')"); await stil(30);
    controle('Vastgezet: belangrijk eerst; schermlezer hoort "vastgezet, belangrijk"', namen().split(',').slice(0, 2).join() === 'Zomaar,Kerstkaarten' && /, vastgezet, belangrijk/.test(dP.querySelector('.actierij[data-id="' + id('Zomaar') + '"] .tekstknop').textContent), namen());
    wP.eval("actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'vast'); actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'prio', 'hoog')"); await stil(30);
    [...dP.querySelectorAll('#doenFilters .filter')].find((b) => b.getAttribute('aria-label').startsWith('Later,')).click(); await stil(20);
    controle('Later: belangrijk bovenaan', namen().split(',').slice(1).join() === 'APK', namen());
    [...dP.querySelectorAll('#doenFilters .filter')][0].click(); await stil(20);
    controle('Alles: vastgezet, dan belangrijk, dan de rest op alfabet (ook te laat, 2 dec); ! rechts', namen() === 'Kerstkaarten,APK,Belasting,Zomaar' && !!dP.querySelector('.actierij[data-id="' + id('APK') + '"] .rijmerk svg'), namen());
    const zoek = (t, f) => { dP.getElementById('doenTekst').value = t; wP.eval("lijstenStand.zoekIn = " + JSON.stringify(f) + "; tekenLijsten()"); };
    zoek('kaart', 'nu'); await stil(20);
    controle('zoeken binnen Nu: vastgezet Kerstkaarten (Later) niet erbij (29 nov)', !/Vastgezet/.test(koppen()) && !/Kerstkaarten/.test(namen()), koppen() + ' ' + namen());
    zoek('kaart', 'later'); await stil(20);
    controle('zoeken binnen Later: wel erbij, bovenaan (1 dec, avond: zonder blok Vastgezet, met de punaise in de regel)', !/Vastgezet/.test(koppen()) && namen().split(',')[0] === 'Kerstkaarten' && !!dP.querySelector('.actierij[data-id="' + id('Kerstkaarten') + '"] .rijmerk svg'), koppen() + ' ' + namen());
    zoek('', ''); await stil(20);
    wP.eval("actieMerk(" + JSON.stringify(id('Kerstkaarten')) + ", 'vast')"); await stil(30);
    controle('punaise uit: blok weg, weer in de gewone volgorde', !/Vastgezet/.test(koppen()) && namen() === 'APK,Belasting,Kerstkaarten,Zomaar', koppen() + ' ' + namen());
    await rust(2500);
    controle('in het bestand: prio=hoog (gedeeld), vast weg', /^actie;APK;.*prio=hoog/m.test(R(odP.bestanden['doen.json'].tekst)) && !/vast=1/.test(R(odP.bestanden['doen.json'].tekst)), R(odP.bestanden['doen.json'].tekst));
    wP.eval("actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'vast'); actieMerk(" + JSON.stringify(id('Zomaar')) + ", 'prio', 'hoog')"); await stil(30);
    wP.__doen.actieAfvinken(wP.__doen.acties.find((a) => a.naam === 'Zomaar')); await slaap(1800);
    controle('afvinken (niet herhalend): punaise en prioriteit eraf (29 nov)', wP.eval("[centraalModel.items.get(" + JSON.stringify(id('Zomaar')) + ").vast, centraalModel.items.get(" + JSON.stringify(id('Zomaar')) + ").prio, !!centraalModel.items.get(" + JSON.stringify(id('Zomaar')) + ").klaar].join()") === ',,true', wP.eval("JSON.stringify(centraalModel.items.get(" + JSON.stringify(id('Zomaar')) + "))"));
    wP.close();
  }

  /* 5z83. Stap 8: lijsten, notities, Zonder map, Gedaan, volgorde. */
  if (deel('5z83 lijsten: blokken, notities, Gedaan, volgorde (stap 8)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const mapStand = d.getElementById('mapTekst');
    d.getElementById('kopMap').click(); await stil(30);
    mapStand.value = 'Huis'; mapStand.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const vak = d.getElementById('doenTekst');
    /* + voegt meteen een actie toe (2 dec laat); een notitie via actieToevoegen('notitie') (in de app: omzetten in het bewerkscherm). */
    const tik = async (tekst, soort) => { vak.focus(); vak.value = tekst; vak.dispatchEvent(new w.Event('input')); await stil(10); if (soort === 'notitie') w.__doen.actieToevoegen('notitie'); else d.getElementById('doenPlus').click(); await stil(30); return true; };
    vak.focus(); vak.value = 'Tuin'; vak.dispatchEvent(new w.Event('input')); await stil(10);
    controle('Lijsten, typen: alleen zoeken, geen keuze boven de balk (1 dec, avond)', d.getElementById('tagLijst').hidden);
    /* Een lijst maken: in het mapscherm (Mappen, tik op de map). */
    const nieuweLijst = async (naam) => { d.getElementById('tab-mappen').click(); await stil(20); w.__doen.mapOpenen(w.__doen.gekozen); await stil(20);
      const mv = d.getElementById('mapTekst'); mv.focus(); mv.value = naam; mv.dispatchEvent(new w.Event('input')); await stil(10); d.getElementById('mapPlus').click(); await stil(10);
      const o = [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'lijst'); o.click(); await stil(30);
      d.getElementById('tab-doen').click(); await stil(30); };
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur();
    await nieuweLijst('Tuin');
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const blokken = () => [...d.querySelectorAll('#doenLijst .blok')].map((s) => s.dataset.blok + '=' + (s.querySelector('.kopnaam, .lijstnaam') ? s.querySelector('.kopnaam, .lijstnaam').textContent : '')).join('|');
    const lijstId = Array.from(w.__doen.huidigModel().lijsten.keys())[0];
    controle('nieuwe lijst: leeg blok Tuin; Lijst? leeg niet (1 dec); Zonder map staat niet bij een gekozen map (29 nov)', blokken() === 'lijst:' + lijstId + '=Tuin' && !d.querySelector('[data-blok="zonder"]'), blokken());
    await tik('Maten schuur', 'notitie');
    vak.value = 'Gras maaien'; vak.dispatchEvent(new w.Event('input')); w.__doen.actieToevoegen(); await stil(30);
    const rij = (n) => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === n);
    controle('notitie: blaadje in plaats van rondje, in Zonder lijst; + standaard = actie', !!rij('Maten schuur') && !!rij('Maten schuur').querySelector('.blaadje') && !rij('Maten schuur').querySelector('.rondje') && !!rij('Gras maaien').querySelector('.rondje')
      && !!d.querySelector('[data-blok="lijst:"] .actierij[data-id="' + rij('Maten schuur').dataset.id + '"]'), blokken());
    controle('alles klappen: in de standaardstand het icoon voor alles dicht (pijlen naar elkaar toe; 1 dec)', d.getElementById('allesKlappen').getAttribute('aria-label') === 'Alles dichtklappen' && !!d.querySelector('#allesKlappen path[d="M7 4l5 5 5-5M7 20l5-5 5 5"]'));
    controle('alles klappen: op de eerste kop, alleen daar', d.querySelectorAll('#allesKlappen').length === 1 && !!d.querySelector('#doenLijst .blok:first-of-type .kopbalk #allesKlappen'), [...d.querySelectorAll('#doenLijst > *')].map((x) => x.tagName + '.' + x.className + (x.querySelector('#allesKlappen') ? '*' : '')).join());
    rij('Maten schuur').querySelector('.blaadje').click(); await stil(20);
    controle('tik op het blaadje: leesvenster', !!d.getElementById('keuze') && /Maten schuur/.test(d.getElementById('keuze').getAttribute('aria-label')));
    d.querySelector('#keuze .kruis').click(); await stil(20);
    rij('Maten schuur').querySelector('.tekst').click(); await stil(30);
    controle('tik op de naam: editor met kop Notitie, zonder Wanneer en Herhalen', d.querySelector('#actieScherm h2').textContent === 'Notitie' && d.getElementById('wanneerVeld').hidden && d.getElementById('herhaalVeld').hidden);
    d.getElementById('actieDicht').click(); await stil(30);
    const gras = w.__doen.acties.find((a) => a.naam === 'Gras maaien').id;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: gras, veld: 'lijst', oud: '', nieuw: lijstId }, { actie: 'zet', soort: 'item', id: gras, veld: 'datum', oud: '', nieuw: w.__doen.datumTekst(new Date()) }, { actie: 'zet', soort: 'item', id: gras, veld: 'herhaal', oud: '', nieuw: 'week' }], w.__doen.gekozen)); await stil(30);
    /* Sinds 4 dec telt een datum niet meer als verwerkt: zoals na opslaan in het bewerkscherm ook uit Nieuw. */
    if (w.__doen.zoekItem(gras).inbox) { w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: gras, veld: 'inbox', oud: '1', nieuw: '' }], w.__doen.gekozen)); await stil(40); }
    controle('item in een lijst: in dat blok, met het aantal in de kop', !!d.querySelector('[data-blok="lijst:' + lijstId + '"] .actierij[data-id="' + gras + '"]') && d.querySelector('[data-blok="lijst:' + lijstId + '"] .tal').textContent === '1');
    rij('Gras maaien').querySelector('.rondje').click(); await slaap(1700);
    const kopie = w.__doen.acties.find((a) => a.naam === 'Gras maaien' && a.van) ? w.__doen.acties.find((a) => a.naam === 'Gras maaien' && a.van).id : '';
    controle('herhalend afvinken: schuift door en laat een gedane kopie achter in Gedaan (het tabblad, 7 dec)', !!kopie && !d.getElementById('gedaan') && w.eval('gedaanRegels().map((x) => x.id).join()') === kopie, blokken());
    w.eval("gedaanTerug('" + kopie + "', 'item')"); await stil(30);
    controle('kopie terugzetten: herhalende weer op vandaag, kopie weg', !w.__doen.huidigModel().items.has(kopie) && w.__doen.huidigModel().items.get(gras).datum === w.__doen.datumTekst(new Date()));
    w.__doen.actieAfvinken(w.__doen.acties.find((a) => a.naam === 'Gras maaien')); await slaap(1700);
    const kopie2 = w.__doen.acties.find((a) => a.naam === 'Gras maaien' && a.van).id;
    w.eval("gedaanWeg('" + kopie2 + "', 'item')"); await stil(30);
    const laatste = () => [...d.querySelectorAll('#meldingen .melding')].pop();
    controle('Verwijderen in Gedaan: weg, met Ongedaan maken', !w.__doen.huidigModel().items.has(kopie2) && !!laatste() && /verwijderd/.test(laatste().textContent));
    [...laatste().querySelectorAll('.knop')].find((b) => b.textContent === 'Ongedaan maken').click(); await stil(30);
    controle('Ongedaan maken: weer in Gedaan', w.__doen.huidigModel().items.has(kopie2) && w.eval('gedaanRegels().length') === 1);
    await nieuweLijst('Klussen');
    controle('Lijsten: geen regel met aantallen en Volgorde meer (29 nov)', !d.querySelector('.doenregel') && !d.querySelector('#doenLijst #lijstVolgorde'));
    w.__doen.mapOpenen(w.__doen.gekozen); await stil(30);
    const vrijen = () => [...d.querySelectorAll('#mapScherm .maprij .nm')].map((x) => x.textContent).join();
    controle('mapscherm: elke lijst een knop met aantal en pijl (30 nov), op naam (1 dec), zonder grepen en zonder potlood; zonder favorieten geen Volgorde', vrijen() === 'Klussen,Tuin' && !d.querySelector('#mapScherm .greep') && !d.querySelector('#mapScherm .maprij .bewerk')
      && [...d.querySelectorAll('#mapScherm .maprij')].every((r) => r.tagName === 'BUTTON' && !!r.querySelector('.lijsttal') && !!r.querySelector('.naar')) && !d.getElementById('lijstVolgorde'), vrijen());
    const potlood = async () => { d.querySelector('#mapScherm .maprij[data-id="' + lijstId + '"]').click(); await stil(20); d.querySelector('#mapScherm .wdkop .bewerk').click(); await stil(20); };
    await potlood();
    const naam = d.getElementById('lijstNaam'); naam.value = 'Klussen'; d.getElementById('lijstOpslaan').click(); await stil(20);
    controle('hernoemen naar een bestaande naam: geweigerd, fout in het paneel', !!d.querySelector('#keuze #m-paneelfout') && w.__doen.huidigModel().lijsten.get(lijstId).naam === 'Tuin');
    naam.value = 'Tuin en erf'; d.getElementById('lijstOpslaan').click(); await stil(20);
    controle('hernoemen: de kop van het lijstscherm volgt', d.querySelector('#mapScherm .wdkop h2 .nm').textContent === 'Tuin en erf');
    d.querySelector('#mapScherm .wdkop .terug').click(); await stil(20);
    controle('hernoemen', vrijen() === 'Klussen,Tuin en erf', vrijen());
    await potlood();
    d.querySelector('#keuze .prul').click(); await stil(30);
    controle('verwijderen: het lijstscherm sluit; lijst weg, Gras maaien zonder lijst, melding met Ongedaan maken', vrijen() === 'Klussen' && !w.__doen.huidigModel().items.get(gras).lijst && /zonder lijst/.test(laatste().textContent), vrijen());
    [...laatste().querySelectorAll('.knop')].find((b) => b.textContent === 'Ongedaan maken').click(); await stil(30);
    controle('Ongedaan maken: lijst op zijn plek terug en het item er weer in', vrijen() === 'Klussen,Tuin en erf' && w.__doen.huidigModel().items.get(gras).lijst === lijstId, vrijen());
    w.__doen.mapSluiten(); await stil(20);
    w.eval("const m = huidigModel(); for (let i = 0; i < 60; i++) pasToe(m, { actie: 'nieuw', soort: 'item', id: 'x' + String(1000 + i), velden: { naam: 'Ding ' + (100 + i) } }); afgeleid(); tekenLijsten()"); await stil(30);
    const zl = d.querySelector('[data-blok="lijst:"]');
    controle('per 50: Toon meer (nog n)', zl.querySelectorAll('.actierij').length === 50 && /Toon meer \(nog \d+\)/.test(zl.querySelector('.meerb').textContent), zl.querySelectorAll('.actierij').length + '');
    w.eval("const m = huidigModel(); pasToe(m, { actie: 'zet', soort: 'item', id: 'x1003', veld: 'prio', oud: '', nieuw: 'hoog' }); afgeleid(); tekenLijsten()"); await stil(30);
    const zicht = () => [...d.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.textContent).join();
    w.__doen.actieAfvinken(w.__doen.acties.find((a) => a.naam === 'Ding 101')); await slaap(1700);
    (w.__doen.lijstenStand.dicht = new Set(), w.__doen.tekenLijsten()); await stil(20);
    controle('standaard: alles open, geen blok Gedaan (7 dec)', !!d.querySelector('[data-blok="lijst:"] .actierij') && !d.getElementById('gedaan'), JSON.stringify([...w.__doen.lijstenStand.dicht]));
    d.getElementById('allesKlappen').click(); await stil(20);
    controle('klapknop, eerste tik: alles dicht; geen halve stand (1 dec)', !d.querySelector('#doenLijst .actierij') && ![...w.__doen.lijstenStand.dicht].some((k) => k.startsWith('ster:'))
      && d.getElementById('allesKlappen').getAttribute('aria-label') === 'Alles openklappen' && !!d.querySelector('#allesKlappen path[d="M7 9l5-5 5 5M7 15l5 5 5-5"]'), JSON.stringify([...w.__doen.lijstenStand.dicht]) + ' ' + d.querySelectorAll('#doenLijst .actierij').length);
    d.getElementById('allesKlappen').click(); await stil(20);
    controle('klapknop, tweede tik: alles open; icoon weer alles dicht', !!d.querySelector('[data-blok="lijst:"] .actierij') && d.getElementById('allesKlappen').getAttribute('aria-label') === 'Alles dichtklappen');
    w.__doen.tekenLijsten(); await stil(20);
    w.__doen.mapBewerken(w.__doen.gekozen); await stil(20);
    d.getElementById('mapNaam').value = '#Huis'; d.getElementById('mapOpslaan').click(); await stil(20);
    controle('map bewerken: een foute naam geeft een fout in het paneel (stap 7 liep hier vast)', !!d.querySelector('#keuze #m-paneelfout') && !!d.getElementById('keuze'));
    w.close();
  }

  /* 5z88. Actieve lijst (29 nov): tik op de naam; nieuw komt daarin; per map onthouden. */
  if (deel('5z88 lijsten: geen actieve lijst, favorieten, Welke lijst? (1 dec)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    controle('na het starten (aangemeld): de invoerbalk van Lijsten staat er meteen, zonder van tabblad te wisselen', !d.getElementById('scherm-doen').hidden && !d.getElementById('balk-doen').hidden);
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Klussen' } }, { actie: 'nieuw', soort: 'lijst', id: 'l3333', velden: { naam: 'Afval' } }], huis)); await stil(30);
    w.__doen.handelen([{ actie: 'zet', soort: 'map', id: huis, veld: 'kleur', oud: '', nieuw: 'kobalt' }]); await stil(30);
    const kop = (id) => d.querySelector('[data-blok="lijst:' + id + '"] .kopbalk');
    const vak = d.getElementById('doenTekst'), lv = () => kop('');
    const volg = () => [...d.querySelectorAll('#doenLijst [data-blok^="lijst:"] .lnm')].map((x) => x.childNodes[0].textContent).join(); // zonder ster of ↓ (6 dec)
    controle('geen actieve lijst meer (ook een oude keuze niet): geen balkje, invoer "Actie of notitie" (1 dec)', vak.placeholder === 'Actie of notitie' && !d.querySelector('.lijstkop.aan') && !d.querySelector('.lijstkop.keus') && !d.querySelector('.lijstkop [aria-pressed="true"]'));
    (w.__doen.lijstenStand.filter = 'nu', w.__doen.tekenLijsten()); await stil(20);
    const tint = (k) => [...d.querySelectorAll('#doenFilters button')].find((b) => b.dataset.filter === k || (b.getAttribute('aria-label') || '').startsWith(w.eval('FILTER_LANG')[k]));
    controle('filters (4 dec): alleen het gekozen filter (Nu) een vlak in zijn kleur; Alles en Ooit zonder vlak', !!tint('alles') && tint('nu').style.background === 'rgb(194, 65, 12)' && tint('alles').style.background === '' && tint('ooit').style.background === '', tint('alles') && tint('alles').style.background);
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    controle('Lijst? leeg: niet getoond (1 dec)', !lv() && volg() === 'Afval,Klussen,Tuin', volg());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'z5555', velden: { naam: 'Losse klus' } }], huis)); await stil(30);
    controle('volgorde zonder favorieten: Lijst?, dan op naam', volg() === 'Zonder lijst,Afval,Klussen,Tuin', volg());
    controle('elke lijst: lijsticoon in de mapkleur; Lijst? gestippeld, met 1', ['l1111', 'l2222', ''].every((i) => kop(i).querySelector('.lijstkies svg.lijstic').getAttribute('stroke') === '#2D69EB')
      && lv().querySelector('svg.lijstic').hasAttribute('stroke-dasharray') && !kop('l1111').querySelector('svg.lijstic').hasAttribute('stroke-dasharray') && lv().querySelector('.tal').textContent === '1');
    controle('Vastgezet en de regel naar Gedaan: geen lijsticoon', !d.querySelector('[data-blok="vast"] svg.lijstic, .gedaanregel svg.lijstic'));
    kop('l1111').querySelector('.lijstnaam').click(); await stil(20);
    controle('tik op de naam: klapt in (geen actieve lijst)', w.__doen.lijstenStand.dicht.has('f:' + w.__doen.lijstenStand.filter + ':lijst:l1111') && !d.querySelector('.lijstkop.aan'));
    kop('l1111').querySelector('.lijstnaam').click(); await stil(20);
    vak.value = 'Gras maaien'; vak.dispatchEvent(new w.Event('input')); d.defaultView.__doen.actieToevoegen(); await stil(40);
    const gras = w.__doen.acties.find((a) => a.naam === 'Gras maaien').id;
    controle('+ voegt altijd toe in Lijst? (te zien in Nieuw, 2 dec laat)', w.__doen.huidigModel().items.get(gras).lijst || '' === '' && !!d.querySelector('[data-blok="nieuw"] .actierij[data-id="' + gras + '"]'));
    /* Favorieten: de ster in de kop van het lijstscherm. */
    w.__doen.mapOpenen(huis); await stil(30);
    const msNamen = (sel) => [...d.querySelectorAll('#mapScherm ' + sel + ' .maprij .nm')].map((x) => x.textContent).join();
    controle('mapscherm zonder favorieten: één blok Lijsten op naam, lijsticoon in de mapkleur', !d.getElementById('lijstFav') && msNamen('#lijstRest') === 'Afval,Klussen,Tuin' && /Lijsten/.test(d.querySelector('#lijstRest .kopbalk').textContent)
      && d.querySelector('#lijstRest .maprij .lijstic svg').getAttribute('stroke') === '#2D69EB', msNamen('#lijstRest'));
    w.__doen.lijstOpenen('l1111'); await stil(30);
    const ster = () => d.querySelector('#keuze .kop .ster'), bewerk = async (l) => { w.eval("lijstBewerken('" + l + "', '" + huis + "')"); await stil(30); };
    controle('lijstscherm (2 dec): geen ster in de kop; lijsticoon gevuld in de mapkleur (4 dec)', !d.querySelector('#mapScherm .wdkop .ster') && d.querySelector('#mapScherm .wdkop .kopicoon svg').getAttribute('fill') === '#2D69EB' && d.querySelector('#mapScherm .wdkop .kopicoon svg').classList.contains('lijstvol'));
    await bewerk('l1111');
    controle('bewerkvenster van een lijst: ster en ↓ naast het kruisje (uit)', !!ster() && ster().getAttribute('aria-pressed') === 'false' && ster().nextElementSibling.classList.contains('opzij') && ster().nextElementSibling.nextElementSibling.classList.contains('kruis'));
    ster().click(); await stil(30);
    controle('ster: Tuin favoriet (fav 1), meteen', ster().getAttribute('aria-pressed') === 'true' && w.__doen.modelVan(huis).lijsten.get('l1111').fav === '1');
    w.__doen.sluitKeuze(); await bewerk('l2222'); ster().click(); await stil(30); w.__doen.sluitKeuze();
    w.__doen.lijstSluiten(); await stil(30);
    controle('mapscherm: Favorieten (eigen volgorde) en Lijsten (op naam; 2 dec)', msNamen('#lijstFav') === 'Tuin,Klussen' && msNamen('#lijstRest') === 'Afval' && /Lijsten/.test(d.querySelector('#lijstRest .kopbalk').textContent), msNamen('#lijstFav') + '|' + msNamen('#lijstRest'));
    d.getElementById('lijstVolgorde').click(); await stil(20);
    controle('Volgorde: alleen de favorieten met grepen', d.querySelectorAll('#lijstFav .greep').length === 2 && !d.querySelector('#lijstRest .greep'));
    controle('Volgorde: de greep rechts in de regel (1 dec)', [...d.querySelectorAll('#lijstFav .greep')].every((g) => g.parentNode.lastElementChild === g && g.parentNode.firstElementChild !== g));
    w.eval("lijstFavVolgordeZetten('" + huis + "', ['l2222', 'l1111'])"); await stil(30);
    controle('favorieten verschuiven: nieuwe volgnummers', [...w.__doen.modelVan(huis).lijsten.values()].map((l) => l.naam + (l.fav || '')).join() === 'Tuin2,Klussen1,Afval', [...w.__doen.modelVan(huis).lijsten.values()].map((l) => l.naam + (l.fav || '')).join());
    d.getElementById('lijstVolgorde').click(); await stil(20);
    d.querySelector('#lijstRest .kopbalk').click(); await stil(20);
    controle('Overige dichtklappen: onthouden per apparaat', !d.querySelector('#lijstRest .maprij') && w.__doen.lijstenStand.dicht.has('m:rest'));
    d.querySelector('#lijstRest .kopbalk').click(); await stil(20);
    await bewerk('l2222'); ster().click(); await stil(30); w.__doen.sluitKeuze();
    controle('ster uit: Klussen eraf, Tuin schuift naar 1', [...w.__doen.modelVan(huis).lijsten.values()].map((l) => l.naam + (l.fav || '')).join() === 'Tuin1,Klussen,Afval');
    w.__doen.mapSluiten(); await stil(20); d.getElementById('tab-doen').click(); await stil(20);
    controle('tab Lijsten: Lijst?, favorieten, dan op naam', volg() === 'Zonder lijst,Tuin,Afval,Klussen', volg());
    /* Lang indrukken: Welke lijst?; naar links vegen: het leesvenster (1 dec, omgedraaid). */
    const rij = () => d.querySelector('#doenLijst .actierij[data-id="' + gras + '"]');
    w.eval("veegActies(document.querySelector('#doenLijst .actierij[data-id=\"" + gras + "\"]')).l.doe()"); await stil(30);
    controle('vegen naar links: het leesvenster (niet Welke lijst?)', !!d.getElementById('keuze') && !/Welke lijst\?/.test(d.getElementById('keuze').textContent));
    w.__doen.sluitKeuze(); await stil(20);
    /* Rechtermuisknop (laptop): sinds 6 dec wat vegen en vasthouden doen (standaard Afvinken, Leesvenster, Welke lijst?), dan pin, ! en pijl. */
    rij().querySelector('.tekstknop').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 200 })); await stil(20);
    const rm = () => d.querySelector('.rijmenu');
    controle('rechtermuisknop: een menu met wat vegen en vasthouden doen (6 dec) ; bovenaan (12 dec) een rij iconen voor punaise en de prioriteit (13 dec: twee schakelaars); de focus op de eerste regel', !!rm() && rm().getAttribute('role') === 'menu' && [...rm().querySelectorAll('button')].map((b) => b.textContent).join() === 'Vandaag,Vastzetten,Belangrijk,Onbelangrijk,Afronden,Afronden en volgen,Leesvenster,Welke lijst?,Uit inbox,Uitstellen,Verwijderen' && rm().firstElementChild.className === 'menuiconen' && [...rm().querySelectorAll('.menuiconen .mic')].map((b) => b.getAttribute('role') + (b.querySelector('svg') ? '' : '?')).join() === 'menuitemcheckbox,menuitemcheckbox,menuitemcheckbox,menuitemcheckbox' && d.activeElement === rm().querySelector('button:not(.mic)') && d.activeElement.textContent === 'Afronden', [...rm().querySelectorAll('[role="menuitem"]')].map((b) => b.textContent).join());
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    controle('Escape: menu dicht', !rm());
    rij().querySelector('.tekstknop').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 200 })); await stil(20);
    rm().querySelectorAll('button:not(.mic)')[2].click(); await stil(30);
    controle('menu, Leesvenster: het leesvenster', !rm() && !!d.getElementById('keuze') && !/Welke lijst\?/.test(d.getElementById('keuze').textContent));
    w.__doen.sluitKeuze(); await stil(20);
    w.eval("vegen.open.d = 'lijst'"); // Welke lijst? via dubbeltik (zelf ingesteld; standaard Niets sinds 8 dec)
    w.eval("veegActies(document.querySelector('#doenLijst .actierij[data-id=\"" + gras + "\"]')).d.doe()"); await stil(30);
    const k = d.getElementById('keuze');
    const opt = () => [...d.getElementById('keuze').querySelectorAll('.opties > *')].map((o) => o.classList.contains('optie') ? o.querySelector('.nm').textContent + (o.classList.contains('actief') ? '*' : '') : '[' + o.textContent.replace(/\s+/g, ' ').trim() + ']').join(',');
    controle('Welke lijst?: ? (zonder lijst, actief, gestippeld; 7 dec), Favorieten open, Lijsten dicht; lijsticoon in de mapkleur', !!k && /Welke lijst\?/.test(k.textContent) && /^\?\*,\[Favorieten ?1\],Tuin(, favoriet)?,\[Lijsten ?2\]$/.test(opt())
      && k.querySelector('.optie .lijstic svg').hasAttribute('stroke-dasharray') && k.querySelectorAll('.optie .lijstic svg')[1].getAttribute('stroke') === '#2D69EB', opt());
    const zk = k.querySelector('.zoek input'); zk.value = 'klu'; zk.dispatchEvent(new w.Event('input')); await stil(20);
    controle('zoeken: alles open, alleen wat past', [...k.querySelectorAll('.opties .optie:not([hidden]) .nm')].map((x) => x.textContent).join() === 'Klussen');
    controle('zoekveld (1 dec): zoals de andere zoekbalken, met links het vergrootglas of de pijl terug', !!k.querySelector('.zoek .invoerbalk .linksknop svg') && k.querySelector('.zoek input').placeholder === 'Lijst');
    [...k.querySelectorAll('.opties .optie')].find((o) => o.querySelector('.nm').textContent === 'Klussen').click(); await stil(30);
    controle('kiezen: meteen verplaatst, zonder melding', w.__doen.huidigModel().items.get(gras).lijst === 'l2222' && !d.getElementById('keuze') && ![...d.querySelectorAll('.melding')].some((m) => /Gras maaien/.test(m.textContent)));
    w.eval("veegActies(document.querySelector('#doenLijst .actierij[data-id=\"" + gras + "\"]')).d.doe()"); await stil(30);
    controle('de huidige lijst in Lijsten: Lijsten staat open', /\[Lijsten ?2\],Afval,Klussen\*/.test(opt()), opt());
    { const z2 = d.querySelector('#keuze .zoek input'); z2.value = 'Schuur'; z2.dispatchEvent(new w.Event('input')); d.querySelector('#keuze .zoek .plusknop').click(); await stil(30); }
    controle('een nieuwe naam: lijst meteen gemaakt en de actie erin', (w.__doen.modelVan(huis).lijsten.get(w.__doen.huidigModel().items.get(gras).lijst) || {}).naam === 'Schuur');
    w.eval("veegActies(document.querySelector('#doenLijst .actierij[data-id=\"" + gras + "\"]')).d.doe()"); await stil(30);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.querySelector('.nm').textContent === '?').click(); await stil(30);
    controle('Lijst? kiezen: weer zonder lijst', (w.__doen.huidigModel().items.get(gras).lijst || '') === '');
    w.eval("const r = document.querySelector('#doenLijst .actierij[data-id=\"" + gras + "\"]'); veegActies(r).d.doe()"); await stil(30);
    controle('dubbeltik (7 dec; was lang indrukken): Welke lijst?', !!d.getElementById('keuze') && /Welke lijst\?/.test(d.getElementById('keuze').textContent));
    w.__doen.sluitKeuze(); await stil(20);
    const werk = await maak('Werk');
    w.__doen.mapOpenen(huis); await stil(20); d.getElementById('tab-doen').click(); await stil(20);
    controle('mapscherm open en dan tabblad Lijsten: het scherm sluit, invoerbalk staat er', d.getElementById('mapScherm').hidden && !d.getElementById('balk-doen').hidden && !d.getElementById('scherm-doen').hidden && w.__doen.gekozen === werk);
    w.eval("gekozen = ''; mapGewisseld(); toonScherm('doen')"); await stil(40);
    controle('Zonder map gekozen: kop van de app alleen het mapje met stippellijn ("Zonder map" voor de schermlezer), de items zonder blokkop; lang indrukken: het leesvenster (geen lijsten)', d.getElementById('kopNaam').textContent === 'Zonder map' && !!d.querySelector('#kopNaam svg[stroke-dasharray]') && !d.querySelector('[data-blok="zonder"] .kopbalk')
      && w.eval("veegActies(document.querySelector('#doenLijst .actierij')).l.icoon") === 'not');
    w.close();
  }

  /* 5z89. Volgende week vanaf (29 nov, per apparaat). */
  if (deel('5z89 volgende week erbij vanaf')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const over7 = w.__doen.verschuif(w.__doen.datumTekst(new Date()), 7, 'dag');
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'a1111', velden: { naam: 'Over een week', datum: over7 } }]); await stil(30);
    const nu = () => w.eval("inFilter('" + over7 + "', 'nu', datumTekst(new Date()), '')");
    d.getElementById('tab-instellingen').click(); await stil(30);
    const knop = d.getElementById('volgendeWeek');
    controle('Instellingen, blok Lijsten: "Volgende week vanaf" met n.v.t.', d.getElementById('volgendeWeekLabel').textContent === 'Volgende week vanaf' && knop.textContent.trim() === 'n.v.t.' && !nu());
    knop.click(); await stil(20);
    const opties = [...d.querySelectorAll('#keuze .optie')].map((o) => o.textContent.trim()).join();
    controle('keuzepaneel: n.v.t. en maandag t/m zondag', opties === 'n.v.t.,Maandag,Dinsdag,Woensdag,Donderdag,Vrijdag,Zaterdag,Zondag', opties);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === 'Maandag').click(); await stil(20);
    controle('Maandag: over een week staat nu in Nu; bewaard op dit apparaat', knop.textContent.trim() === 'Maandag' && nu() && (await w.__doen.kvGet('volgendeWeek')) === 1);
    d.getElementById('tab-doen').click(); await stil(30);
    const nuKnop = [...d.querySelectorAll('#doenFilters .filter')].find((b) => /^Nu,/.test(b.getAttribute('aria-label')));
    nuKnop.click(); await stil(20);
    controle('filter Nu toont de actie van volgende week', !![...d.querySelectorAll('#doenLijst .actierij .nm')].find((x) => x.textContent === 'Over een week'));
    w.close();
  }

  /* 5z98. Koppen (30 nov, zoals thuis 1352909-00C): lange naam ingekort, open en dicht via icoon en naam. */
  if (deel('5z99 vastgezet: de punaise is de kop, de lijst staat in de regel')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30);
    const v = d.getElementById('mapTekst'); v.value = 'Werk'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    const b = w.__doen.mapLijst()[0].id;
    await kiesMapNaam(w, d, 'Werk');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'NU' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Ooit, als er tijd over is na de jaarafsluiting en de begroting' } },{ actie: 'nieuw', soort: 'item', id: 'v1111', velden: { naam: 'Begroting', lijst: 'l1111', datum: '2026-12-08', vast: '1' } }, { actie: 'nieuw', soort: 'item', id: 'v2222', velden: { naam: 'Offerte', lijst: 'l2222', vast: '1', prio: 'laag' } },{ actie: 'nieuw', soort: 'item', id: 'v3333', velden: { naam: 'Los vast', vast: '1' } }, { actie: 'nieuw', soort: 'item', id: 'v4444', velden: { naam: 'Maten', soort: 'notitie', lijst: 'l1111', vast: '1' } }], b));
    d.getElementById('tab-doen').click(); await stil(40);
    const rij = (id) => d.querySelector('#doenLijst [data-blok="vast"] .actierij[data-id="' + id + '"]');
    const label = (id) => { const l = rij(id) && rij(id).querySelector('.lijstlabel'); return l ? l.textContent : ''; };
    controle('kop van Vastgezet: alleen de punaise in beeld, het woord Vastgezet voor de schermlezer (6 dec)', !!d.querySelector('[data-blok="vast"] .kopnaam.pinkop svg') && d.querySelector('[data-blok="vast"] .kopnaam').textContent === 'Vastgezet' && !!d.querySelector('[data-blok="vast"] .kopnaam .vh'));
    controle('in de regel de lijst (ook bij een notitie); zonder lijst niets', label('v1111') === 'NU' && label('v2222') === 'Ooit, als er tijd over is na de jaarafsluiting en de begroting' && label('v4444') === 'NU' && label('v3333') === '', [label('v1111'), label('v2222'), label('v3333'), label('v4444')].join('|'));
    controle('met datum: datum en lijst op één regel (datum eerst)', !!rij('v1111').querySelector('.metlijst > .wanneer + .lijstlabel'));
    const merk = (id) => { const m = rij(id) && rij(id).querySelector('.rijmerk'); return m ? [...m.children].map((x) => (/M15 4\.5/.test(x.outerHTML) ? 'pin' : /#1F63B8/.test(x.outerHTML) ? 'laag' : /#C62828/.test(x.outerHTML) ? 'hoog' : '?')).join('+') : ''; };
    controle('in Vastgezet geen punaise in de regel (6 dec), wel de prioriteit (↓ blauw, 2 dec); ook bij een notitie', merk('v1111') === '' && merk('v2222') === 'laag' && merk('v4444') === '', [merk('v1111'), merk('v2222'), merk('v4444')].join('|'));
    controle('niet onder NU zelf', !d.querySelector('#doenLijst [data-blok="lijst:l1111"] .actierij[data-id="v1111"]'));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'lijst', id: 'l1111', veld: 'naam', oud: 'NU', nieuw: 'Nu meteen' }], b)); await stil(30);
    controle('lijst hernoemd: de regel toont de nieuwe naam (niet uit het geheugen)', label('v1111') === 'Nu meteen' && label('v4444') === 'Nu meteen', label('v1111'));
    /* Zoeken (1 dec, avond): kleine filters met aantallen, geen lijstkoppen, één blok, vastgezet eerst, overal de lijst. */
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'z1111', velden: { naam: 'Ooievaar', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'z2222', velden: { naam: 'Offerte nakijken', lijst: 'l2222', datum: '2026-12-08' } }], b));
    const zv = d.getElementById('doenTekst'); zv.focus(); zv.value = 'o'; zv.dispatchEvent(new w.Event('input')); await stil(40);
    const zr = () => [...d.querySelectorAll('#doenLijst [data-blok="zoek"] .actierij')].map((r) => r.querySelector('.nm').textContent + ':' + ((r.querySelector('.lijstlabel') || {}).textContent || '')).join('|');
    controle('zoeken: één blok zonder kop, geen lijstkoppen en geen blok Vastgezet', !!d.querySelector('#doenLijst [data-blok="zoek"]') && !d.querySelector('#doenLijst [data-blok="zoek"] .kopbalk') && !d.querySelector('#doenLijst .lijstkop') && !d.querySelector('[data-blok="vast"]'), [...d.querySelectorAll('#doenLijst [data-blok]')].map((x) => x.dataset.blok).join());
    controle('zoeken: vastgezet eerst, daarna op naam; in elke regel de lijst', /^(Begroting|Offerte|Los vast|Maten):/.test(zr()) && zr().indexOf('Ooievaar:Nu meteen') > zr().indexOf('Offerte:') && zr().indexOf('Offerte nakijken:Ooit') !== -1, zr());
    controle('zoeken: dezelfde filterknoppen (2 dec: één versie), met aantallen', !d.getElementById('doenFilters').classList.contains('mini') && [...d.querySelectorAll('#doenFilters .filter .n')].length === 5);
    zv.value = ''; zv.dispatchEvent(new w.Event('input')); await stil(40);
    controle('niet zoeken: weer lijstkoppen, geen lijst in een gewone regel', !!d.querySelector('#doenLijst .lijstkop') && !d.querySelector('#doenLijst [data-blok="lijst:l1111"] .actierij[data-id="z1111"] .lijstlabel'));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'v1111', veld: 'vast', oud: '1', nieuw: '' }], b)); await stil(30);
    controle('punaise eraf: weer onder zijn lijst, zonder lijstlabel', !!d.querySelector('#doenLijst [data-blok="lijst:l1111"] .actierij[data-id="v1111"]') && !d.querySelector('#doenLijst .actierij[data-id="v1111"] .lijstlabel'));
  }
  if (deel('5zAQ Enter in een zoekbalk: het bovenste resultaat in het bewerkscherm (2 dec)')) {
    const od = onedrive('actie;Bellen tandarts\nactie;Bellen schilder\nactie;Post\n');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('tab-doen').click(); await stil(30);
    const vak = d.getElementById('doenTekst'), enter = (v) => v.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    vak.focus(); vak.value = 'bellen'; vak.dispatchEvent(new w.Event('input')); await stil(20);
    const boven = d.querySelector('#doenLijst .actierij .nm').textContent;
    enter(vak); await stil(40);
    controle('Lijsten, Enter: het bovenste resultaat in het bewerkscherm, niets toegevoegd', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === boven && w.__doen.acties.length === 3 && w.__doen.wachtrij.length === 0, boven + ' ' + d.getElementById('actieNaam').value);
    w.__doen.actieDicht(); await stil(20);
    vak.value = 'xyz'; vak.dispatchEvent(new w.Event('input')); await stil(20); enter(vak); await stil(40);
    controle('niets gevonden: Enter voegt toe, alsof je op de plus tikt (6 dec)', d.getElementById('actieScherm').hidden && w.__doen.acties.length === 4 && w.__doen.acties.some((a) => a.naam === 'xyz'), w.__doen.acties.map((a) => a.naam).join());
    vak.value = '#nergens'; vak.dispatchEvent(new w.Event('input')); await stil(20); enter(vak); await stil(40);
    controle('niets gevonden met een zoekteken (#): niets toegevoegd', w.__doen.acties.length === 4, w.__doen.acties.length);
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); enter(vak); await stil(40);
    controle('leeg: Enter doet niets', d.getElementById('actieScherm').hidden);
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'h1111', velden: { naam: 'Kraan' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30);
    vak.focus(); vak.value = '/bellen'; vak.dispatchEvent(new w.Event('input')); await rust(1500); await stil(30);
    enter(vak); await stil(40);
    controle('/ (alle mappen), Enter: het bovenste resultaat in het bewerkscherm', !d.getElementById('actieScherm').hidden && /^Bellen/.test(d.getElementById('actieNaam').value), d.getElementById('actieNaam').value);
    w.__doen.actieDicht(); vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await stil(30);
    d.getElementById('tab-mappen').click(); await stil(30);
    const mv = d.getElementById('mapTekst');
    mv.focus(); mv.value = 'hu'; mv.dispatchEvent(new w.Event('input')); await stil(20); enter(mv); await stil(40);
    controle('Mappen, Enter: de bovenste map (het mapscherm), geen nieuwe map', !d.getElementById('mapScherm').hidden && d.querySelector('#mapScherm h2').textContent === 'Huis' && w.__doen.mapLijst().length === 1, d.querySelector('#mapScherm h2') && d.querySelector('#mapScherm h2').textContent);
    mv.focus(); mv.value = 'kra'; mv.dispatchEvent(new w.Event('input')); await stil(20); enter(mv); await stil(40);
    controle('mapscherm, Enter: het bovenste resultaat in het bewerkscherm', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Kraan', d.getElementById('actieNaam').value);
    w.close();
  }
  if (deel('5zAR Overig: mappen en lijsten met ↓ onderaan, standaard dicht (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const oud = await maak('Oud'); const huis = await maak('Huis');
    w.__doen.handelen([{ actie: 'zet', soort: 'map', b: '', id: oud, veld: 'fav', oud: '', nieuw: '1' }]); await stil(20);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Zolder' } }, { actie: 'nieuw', soort: 'item', id: 'z1111', velden: { naam: 'Dozen', lijst: 'l2222' } }, { actie: 'nieuw', soort: 'item', id: 'z2222', velden: { naam: 'Gras', lijst: 'l1111' } }], huis)); await rust(2500);
    d.getElementById('tab-mappen').click(); await stil(30);
    w.__doen.mapOpenen(oud); await stil(40);
    controle('mapscherm (2 dec, middag): geen ster en ↓ in de kop', !d.querySelector('#mapScherm .wdkop .ster') && !d.querySelector('#mapScherm .wdkop .opzij'));
    w.__doen.mapBewerken(oud); await stil(30);
    const o = () => d.querySelector('#keuze .kop .opzij');
    controle('bewerkvenster: naast de ster een ↓ (Naar Overig), uit', !!o() && o().previousElementSibling.classList.contains('ster') && o().getAttribute('aria-pressed') === 'false' && o().getAttribute('aria-label') === 'Naar Overig');
    o().click(); await stil(30);
    const c = () => JSON.stringify(w.__doen.model.mappen.get(oud));
    controle('↓ aan: prio laag, de ster (favoriet) eraf', JSON.parse(c()).prio === 'laag' && !JSON.parse(c()).fav && o().getAttribute('aria-pressed') === 'true', c());
    (w.__doen.sluitKeuze(), w.__doen.mapSluiten()); await stil(30);
    const koppen = () => [...d.querySelectorAll('#mapLijst .kopbalk')].map((k) => k.textContent.replace(/\s+/g, ' ').trim()).join('|');
    controle('Mappen: onderaan Overig, standaard dicht (geen regels)', /Overig ?1/.test(koppen()) && ![...d.querySelectorAll('#mapLijst .maprij .nm')].some((x) => x.textContent === 'Oud'), koppen());
    w.__doen.mapOpenen(oud); await stil(40);
    w.__doen.mapBewerken(oud); await stil(30);
    d.querySelector('#keuze .kop .ster').click(); await stil(30);
    controle('ster aan: ↓ eraf (sluiten elkaar uit)', JSON.parse(c()).fav === '1' && !JSON.parse(c()).prio && o().getAttribute('aria-pressed') === 'false', c());
    const pk = d.querySelector('#keuze .kop');
    controle('bewerkvenster van een map: de ↓ direct naast de ster, voor het kruisje', !!pk.querySelector('.opzij') && pk.querySelector('.ster').nextElementSibling === pk.querySelector('.opzij') && pk.querySelector('.opzij').nextElementSibling.classList.contains('kruis'));
    pk.querySelector('.opzij').click(); await stil(30);
    controle('bewerkvenster: ↓ aan, ster meteen uit', JSON.parse(c()).prio === 'laag' && !JSON.parse(c()).fav && pk.querySelector('.ster').getAttribute('aria-pressed') === 'false' && pk.querySelector('.opzij').getAttribute('aria-pressed') === 'true', c());
    pk.querySelector('.opzij').click(); await stil(30);
    d.querySelector('#keuze .kruis').click(); await stil(30);
    w.__doen.mapSluiten(); await stil(20);
    w.__doen.mapOpenen(huis); await stil(40); w.__doen.lijstOpenen('l2222'); await stil(40);
    w.eval("lijstBewerken('l2222', '" + huis + "')"); await stil(30);
    o().click(); await stil(30); w.__doen.sluitKeuze();
    controle('bewerkvenster van een lijst: ↓ zet de lijst in Overig', w.__doen.modelVan(huis).lijsten.get('l2222').prio === 'laag');
    w.__doen.lijstSluiten(); await stil(30);
    controle('mapscherm: Lijsten en daaronder Overig, dicht', !!d.getElementById('lijstRest') && !!d.getElementById('lijstOverig') && !d.querySelector('#lijstOverig .maprij') && /Overig/.test(d.querySelector('#lijstOverig .kopbalk').textContent));
    d.querySelector('#lijstOverig .kopbalk').click(); await stil(30);
    controle('Overig open tikken: Zolder zichtbaar, onthouden', !!d.querySelector('#lijstOverig .maprij[data-id="l2222"]') && w.__doen.lijstenStand.dicht.has('open:m:overig'));
    w.__doen.mapSluiten(); await stil(20);
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const blokken = () => [...d.querySelectorAll('#doenLijst [data-blok^="lijst:"]')].map((b) => b.dataset.blok + (b.querySelector('.actierij') ? '' : '-')).join();
    controle('Lijsten: de lijst in Overig als laatste, standaard dicht', blokken() === 'lijst:l1111,lijst:l2222-', blokken());
    d.querySelector('[data-blok="lijst:l2222"] .kopbalk').click(); await stil(20);
    controle('open tikken: open', blokken() === 'lijst:l1111,lijst:l2222', blokken());
    w.__doen.actieOpenen('z2222'); await stil(30); d.getElementById('actieLijst').click(); await stil(30);
    const opt = () => [...d.querySelectorAll('#keuze .optie, #keuze .uitklapper')].map((x) => x.classList.contains('uitklapper') ? '[' + x.textContent.replace(/\s+/g, '') + ']' : x.querySelector('.nm').textContent).join();
    controle('Welke lijst?: Overig onderaan, dicht', /\[Overig1\]$/.test(opt()), opt());
    w.close();
  }
  if (deel('5zAS lijst kiezen voor een nieuw item (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const ander = await maak('Werk'); const huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Zolder' } }, { actie: 'nieuw', soort: 'item', id: 'z1111', velden: { naam: 'Los' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const vak = d.getElementById('doenTekst'), doel = d.getElementById('doenDoel');
    /* Een tik met de vinger: eerst pointerdown (zonder: toetsenbord of schermlezer, dan gaat de focus naar de balk). */
    const kies = (id) => { const k = d.querySelector('[data-blok="lijst:' + id + '"] .lijstkies'); if (!k) return k; const c = k.click.bind(k); return Object.assign(Object.create(k), { click: () => { k.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); c(); }, getAttribute: k.getAttribute.bind(k), querySelector: k.querySelector.bind(k), dispatchEvent: k.dispatchEvent.bind(k) }); };
    const kop = (id) => d.querySelector('[data-blok="lijst:' + id + '"] .kopbalk');
    controle('elke lijstkop (ook Lijst?) heeft een knop op het icoon, niet gekozen', !!kies('l1111') && !!kies('') && kies('l1111').getAttribute('aria-label') === 'Nieuw item in Tuin' && kies('l1111').getAttribute('aria-pressed') === 'false' && !!kies('l1111').querySelector('.lijstic') && !kop('l1111').querySelector('.lijstnaam .lijstic'));
    kies('l1111').click(); await stil(30);
    controle('tik op het icoon: gekozen (balkje), klapt niet in', kies('l1111').getAttribute('aria-pressed') === 'true' && kop('l1111').classList.contains('keus') && !kop('l1111').classList.contains('keusvast') && !w.eval("blokDicht('lijst:l1111')"));
    controle('invoerbalk: geen tekst maar icoon en naam', vak.placeholder === '' && !doel.hidden && doel.querySelector('.lnm').textContent === 'Tuin' && !!doel.querySelector('.lijstic') && !doel.classList.contains('zonder'), vak.placeholder + '|' + doel.textContent);
    kies('l1111').click(); await stil(30);
    controle('nog een tik: niet meer gekozen', kies('l1111').getAttribute('aria-pressed') === 'false' && !kop('l1111').classList.contains('keus') && vak.placeholder === 'Actie of notitie' && doel.hidden);
    kies('l1111').click(); await stil(30);
    kies('l2222').click(); await stil(30);
    controle('een andere kiezen: alleen die', kies('l2222').getAttribute('aria-pressed') === 'true' && kies('l1111').getAttribute('aria-pressed') === 'false' && doel.querySelector('.lnm').textContent === 'Zolder');
    await slaap(5300);
    controle('na 5 s vanzelf weg', w.__doen.lijstKeus === null && !d.querySelector('#doenLijst .kopbalk.keus') && vak.placeholder === 'Actie of notitie' && doel.hidden);
    kies('l1111').click(); await stil(30);
    vak.focus(); await stil(30);
    await slaap(5300);
    controle('in de invoerbalk getikt: de klok stopt, het balkje staat stil', kies('l1111').getAttribute('aria-pressed') === 'true' && kop('l1111').classList.contains('keusvast') && Number(kop('l1111').style.getPropertyValue('--keusrest')) > 0.5 && !doel.hidden, kop('l1111').getAttribute('style'));
    vak.value = 'Snoeien'; vak.dispatchEvent(new w.Event('input')); await stil(30);
    controle('typen: het label in de balk weg', doel.hidden);
    d.getElementById('doenPlus').click(); await stil(50); // + voegt meteen een actie toe (2 dec laat)
    const item = (n) => JSON.parse(JSON.stringify(w.__doen.acties.concat(w.__doen.notities).filter((x) => x.naam === n).map((x) => x.lijst || '')));
    controle('toegevoegd in Tuin; daarna niets meer gekozen', item('Snoeien').join() === 'l1111' && w.__doen.lijstKeus === null && !d.querySelector('#doenLijst .kopbalk.keus') && vak.placeholder === 'Actie of notitie', item('Snoeien').join());
    { const sn = w.__doen.acties.find((x) => x.naam === 'Snoeien'), rij = d.querySelector('#doenLijst .actierij[data-id="' + sn.id + '"]');
      controle('in een gekozen lijst toegevoegd: meteen in die lijst, niet eerst in Nieuw (10 dec)', !sn.inbox && !sn.rec.inbox && !!rij && rij.closest('[data-blok]').dataset.blok === 'lijst:l1111', String(sn.rec.inbox) + ' ' + (rij ? rij.closest('[data-blok]').dataset.blok : '-')); }
    vak.value = 'Maaien'; vak.dispatchEvent(new w.Event('input')); d.getElementById('doenPlus').click(); await stil(50);
    { const ma = w.__doen.acties.find((x) => x.naam === 'Maaien'); controle('zonder gekozen lijst toegevoegd: gewoon in Nieuw', !!ma && ma.rec.inbox === '1'); }
    controle('het volgende item weer in Lijst?', item('Maaien').join() === '', item('Maaien').join());
    kies('l1111').click(); await stil(30); vak.focus(); await stil(20); vak.blur(); await stil(30);
    controle('review: net na het verlaten nog even niet opnieuw getekend (de tik gaat niet verloren)', !!w.__doen.lijstKeus);
    await slaap(600);
    controle('de balk verlaten zonder toevoegen: keus weg', w.__doen.lijstKeus === null && !kop('l1111').classList.contains('keus'));
    kies('').click(); await stil(30);
    controle('zonder lijst kiezen kan ook: alleen het icoon met stippellijn (de naam voor de schermlezer, 7 dec)', !doel.hidden && doel.querySelector('.lnm').textContent === 'zonder lijst' && doel.querySelector('.lnm').classList.contains('vh') && !!doel.querySelector('svg[stroke-dasharray]') && doel.classList.contains('zonder') && kop('').classList.contains('keus'));
    d.getElementById('tab-mappen').click(); await stil(30); await kiesMapNaam(w, d, 'Werk');
    controle('andere map gekozen: de keus geldt niet meer', !w.eval('lijstKeusGeldig()'));
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    await kiesMapNaam(w, d, 'Huis'); d.getElementById('tab-doen').click(); await stil(30);
    kies('l1111').click(); await stil(20); vak.focus(); await stil(20);
    vak.value = '/'; vak.dispatchEvent(new w.Event('input')); await stil(30);
    controle('review: "/" getypt met een gekozen lijst: het label weg', doel.hidden, vak.placeholder + '|' + doel.textContent);
    vak.value = '@Huis'; vak.dispatchEvent(new w.Event('input')); await stil(30);
    controle('review: "@" getypt: het label weg', doel.hidden);
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await slaap(600);
    vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await stil(20);
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    d.querySelector('[data-blok="lijst:l1111"] .lijstkies').click(); await stil(30);
    controle('review: kiezen met toetsenbord (geen aanraking): focus naar de invoerbalk, de keus staat vast', d.activeElement === vak && w.__doen.lijstKeus && w.__doen.lijstKeus.vast && w.__doen.lijstKeus.id === 'l1111');
    vak.blur(); await stil(30);
    w.close();
  }
  if (deel('5zAT sorteermenu: per lijst of één lijst (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    const v = w.__doen.datumTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Zolder' } }, { actie: 'nieuw', soort: 'item', id: 'p0001', velden: { naam: 'Zaag', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'p0002', velden: { naam: 'Bank', lijst: 'l2222', datum: v } }, { actie: 'nieuw', soort: 'item', id: 'p0003', velden: { naam: 'Mest', vast: '1', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'p0004', velden: { naam: 'Appel' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const k = d.getElementById('sorteren'), m = d.getElementById('sorteerMenu');
    const blokken = () => [...d.querySelectorAll('#doenLijst [data-blok]')].map((b) => b.dataset.blok).join();
    const volg = () => [...d.querySelectorAll('#doenLijst .actierij:not(.gedaan) .nm')].map((x) => x.firstChild.textContent).join();
    controle('de sorteerknop is een wisselknop (geen menu meer, 7 dec); standaard Per lijst, A–Z', !k.hasAttribute('aria-haspopup') && m.hidden && k.getAttribute('aria-label') === 'Sorteren: A–Z' && /lijst:l1111/.test(blokken()), k.getAttribute('aria-label'));
    await kopMenu(w, d);
    const rij = () => [...m.querySelectorAll('button')].map((b) => b.dataset.wat + (b.getAttribute('aria-checked') === 'true' ? '*' : '') + (b.classList.contains('groep') ? '^' : '')).join();
    controle('tik: menu met Op datum / A–Z en (6 dec: daaronder) Per lijst / Eén lijst, de huidige aangevinkt', !m.hidden && m.getAttribute('role') === 'menu' && [...m.querySelectorAll('button')].every((b) => /^menuitem(radio|checkbox)$/.test(b.getAttribute('role'))) && rij() === 'datum,az*,lijst*^,plat,acties*^,notities*,donker^' && !!m.querySelector('[aria-checked="true"] .vink'), rij());
    await kopMenu(w, d);
    controle('nog eens: dicht', m.hidden);
    { const k2 = d.querySelector('[data-blok="lijst:l2222"] .lijstkies'); k2.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); k2.click(); } await stil(20);
    await sorteerKies(w, d, 'plat');
    controle('Eén lijst: één blok zonder lijstkoppen, vastgezet bovenaan, dan A–Z; menu dicht; niet bewaard (11 dec)', blokken() === 'plat' && !d.querySelector('#doenLijst .lijstkop') && volg() === 'Mest,Appel,Bank,Zaag' && m.hidden && k.getAttribute('aria-label') === 'Sorteren: A–Z' && (await w.__doen.kvGet('platLijst')) !== '1', blokken() + ' | ' + volg());
    controle('Eén lijst: de lijst achter de datum; een gekozen lijst vervalt', /Tuin/.test(d.querySelector('#doenLijst .actierij[data-id="p0001"]').textContent) && w.__doen.lijstKeus === null);
    (w.__doen.lijstenStand.filter = 'nu', w.__doen.tekenLijsten()); await stil(20);
    controle('de filters werken gewoon', volg() === 'Mest,Bank', volg());
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    await sorteerKies(w, d, 'datum');
    controle('Eén lijst, op datum', k.getAttribute('aria-label') === 'Sorteren: op datum' && volg() === 'Mest,Bank,Appel,Zaag', volg());
    await kopMenu(w, d);
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    controle('Escape: dicht', m.hidden);
    { /* 15 dec (Escape via de lagen): met het toetsenbord geopend gaat de focus na Escape terug; zonder iets open doet Escape niets (geen "Doen afsluiten?"). */
      const kb = d.getElementById('doenTekst'); kb.focus(); w.eval('titelMenu(true)'); await stil(10);
      const open = !m.hidden; d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await stil(20);
      const terug = d.activeElement === kb;
      d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await stil(40);
      controle('Escape via de laag: dicht en de focus terug waar hij was; daarna (niets open) doet Escape niets', open && m.hidden && terug && !d.getElementById('keuze'), [open, terug, !!d.getElementById('keuze')].join()); }
    await kopMenu(w, d);
    d.querySelector('#doenFilters button').dispatchEvent(new w.Event('pointerdown', { bubbles: true })); await stil(20);
    controle('ernaast tikken: dicht', m.hidden);
    await sorteerKies(w, d, 'lijst'); await sorteerKies(w, d, 'az');
    controle('Per lijst: de lijstkoppen terug', /lijst:l1111/.test(blokken()) && !/plat/.test(blokken()) && k.getAttribute('aria-label') === 'Sorteren: A–Z', blokken());
    await sorteerKies(w, d, 'plat');
    d.getElementById('tab-mappen').click(); await stil(30);
    w.__doen.mapOpenen(huis); await stil(40); w.__doen.lijstOpenen('l1111'); await stil(40);
    await kopMenu(w, d);
    controle('lijstscherm: alleen Op datum en A–Z', rij() === 'datum,az*,donker^' && k.getAttribute('aria-label') === 'Sorteren: A–Z', rij());
    await kopMenu(w, d);
    w.__doen.lijstSluiten(); await stil(30);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'p0005', velden: { naam: 'Kast', datum: v } }, { actie: 'nieuw', soort: 'item', id: 'p0006', velden: { naam: 'Hek', prio: 'laag' } }, { actie: 'nieuw', soort: 'item', id: 'p0007', velden: { naam: 'Zeep', prio: 'hoog' } }], huis)); await stil(30);
    if (!w.__doen.mapSchermStand.losOpen) { d.querySelector('#mapLos .kopbalk').click(); await stil(30); }
    const los = () => [...d.querySelectorAll('#mapLos .zoekrij .nm')].map((x) => x.firstChild.textContent).join();
    await kopMenu(w, d);
    controle('mapscherm: de sorteerknop staat er; het menu met alleen de volgorde (2 dec, middag)', !k.hidden && rij() === 'datum,az*,donker^', rij());
    await kopMenu(w, d);
    controle('mapscherm, A–Z: Lijst? op naam, belangrijk boven, onbelangrijk onder', los() === 'Zeep,Appel,Kast,Hek', los());
    await sorteerKies(w, d, 'datum');
    controle('mapscherm, op datum: Lijst? met datum eerst', los() === 'Zeep,Kast,Appel,Hek', los());
    await sorteerKies(w, d, 'az');
    w.__doen.mapSluiten(); await stil(30);
    w.eval("gekozen = ''; afgeleid(); toonScherm('doen'); tekenLijsten()"); await stil(30);
    await kopMenu(w, d);
    controle('Zonder map: alleen de volgorde (en Acties/Notities); geen plat blok', rij() === 'datum,az*,acties*^,notities*,donker^' && !/plat/.test(blokken()), rij() + ' | ' + blokken());
    w.close();
  }
  if (deel('5zDC titelbalk: menu met lang indrukken of rechtsklikken, op elk scherm; de sorteerknop wisselt (7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const tril = []; w.navigator.vibrate = (ms) => { tril.push(ms); return true; };
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    d.getElementById('tab-doen').click(); await stil(30);
    const m = d.getElementById('sorteerMenu'), k = d.getElementById('sorteren');
    const rij = () => [...m.querySelectorAll('button')].map((b) => b.dataset.wat).join();
    const tegen = await kopMenu(w, d, 120);
    controle('rechtsklik op de titelbalk: het menu (geen menu van de browser), onder de muis; op Lijsten alles', !m.hidden && tegen && rij() === 'datum,az,lijst,plat,acties,notities,donker' && /^\d+px$/.test(m.style.left), rij() + ' ' + m.style.left);
    await kopMenu(w, d);
    const voor = k.getAttribute('aria-label'); k.click(); await stil(30);
    controle('een tik op de sorteerknop: wisselt A–Z en op datum, geen menu', m.hidden && voor === 'Sorteren: A–Z' && k.getAttribute('aria-label') === 'Sorteren: op datum' && w.eval('sorteerDatum'), k.getAttribute('aria-label'));
    k.click(); await stil(30);
    controle('nog een tik: weer A–Z', k.getAttribute('aria-label') === 'Sorteren: A–Z' && !w.eval('sorteerDatum'));
    /* Lang indrukken met de vinger op de mapnaam: het menu, een tril; de klik erna gaat niet naar Mappen. */
    const nm = d.getElementById('kopNaam');
    { const e = new w.Event('pointerdown', { bubbles: true }); Object.defineProperties(e, { pointerType: { value: 'touch' }, isPrimary: { value: true }, clientX: { value: 60 }, clientY: { value: 30 }, pointerId: { value: 1 } }); nm.dispatchEvent(e); }
    await slaap(600);
    { const u = new w.Event('pointerup', { bubbles: true }); Object.defineProperties(u, { pointerType: { value: 'touch' }, pointerId: { value: 1 } }); nm.dispatchEvent(u); nm.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); } await stil(30);
    controle('lang indrukken op de titelbalk: het menu met een tril; de klik erna doet niets (niet naar Mappen)', !m.hidden && tril.length === 1 && !d.getElementById('scherm-doen').hidden && d.getElementById('scherm-mappen').hidden, [m.hidden, tril.length]);
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    d.getElementById('tab-mappen').click(); await stil(30);
    await kopMenu(w, d);
    controle('Mappen: het menu met alleen Donker', !m.hidden && rij() === 'donker', rij());
    m.querySelector('button').click(); await stil(30);
    controle('Donker vanuit het menu op Mappen: aan', d.documentElement.classList.contains('donker'));
    await kopMenu(w, d); m.querySelector('button').click(); await stil(30);
    w.__doen.gedaanOpenen(); await stil(30);
    await kopMenu(w, d);
    controle('Gedaan: het menu met alleen Donker', !m.hidden && rij() === 'donker', rij());
    { d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
      const mk = d.getElementById('kopMenuKnop'); mk.focus(); mk.dispatchEvent(new w.MouseEvent('click', { bubbles: true, detail: 0 })); await stil(30);
      controle('toetsenbord en schermlezer: de knop Menu (aria-haspopup) opent het menu, de focus erin (review 7 dec)', mk.getAttribute('aria-haspopup') === 'menu' && !m.hidden && m.contains(d.activeElement));
      d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
      controle('Escape: dicht, de focus terug op Menu', m.hidden && d.activeElement === mk);
      await kopMenu(w, d); }
    w.eval('tekenAlles()'); await stil(30);
    controle('hertekenen (zoals na een synchronisatie) sluit het menu niet (review 7 dec)', !m.hidden);
    d.getElementById('tab-mappen').click(); await stil(30);
    controle('een andere tab: het menu dicht', m.hidden);
    w.close();
  }
  if (deel('5zDD vegen: Menu als keuze, standaard bij vasthouden; dubbeltik op een actie Welke lijst? (7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    w.navigator.vibrate = () => true;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lm001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'im001', velden: { naam: 'Gras maaien', lijst: 'lm001' } },
      { actie: 'nieuw', soort: 'item', id: 'im002', velden: { naam: 'Heg', klaar: datumTekstT(0) + 'T08:00' } }], huis)); await rust(1500);
    const std = w.eval('JSON.stringify(vegenLezen(null))');
    controle('standaard: vasthouden Menu in alle drie de groepen; dubbeltik overal Niets (8 dec)', std === JSON.stringify({ open: { r: 'vink', l: 'lezen', h: 'menu', d: 'niets' }, gedaan: { r: 'terug', l: 'lezen', h: 'menu', d: 'niets' }, map: { r: 'fav', l: 'lezen', h: 'menu', d: 'niets' } }), std);
    const oud = w.eval("JSON.stringify(vegenLezen({ v: 2, open: { r: 'vink', l: 'lezen', h: 'lijst', d: 'lijst' }, gedaan: { r: 'terug', l: 'weg', h: 'niets', d: 'niets' } }))");
    const nieuw = w.eval("JSON.stringify(vegenLezen({ v: 3, open: { r: 'vink', l: 'lezen', h: 'lijst', d: 'lijst' } }).open)");
    controle('een bewaarde instelling van een oudere versie (geen v 3) wordt de standaard (12 dec); v 3 blijft zoals hij is', oud === std && nieuw === JSON.stringify({ r: 'vink', l: 'lezen', h: 'lijst', d: 'lijst' }), [oud, nieuw]);
    d.getElementById('tab-instellingen').click(); await stil(30);
    for (const g of ['open', 'gedaan', 'map']) { d.getElementById('vegen-' + g + '-h').click(); await stil(20); const ops = [...d.querySelectorAll('#keuze .optie')].map((o) => o.textContent.trim()); w.__doen.sluitKeuze(); await stil(10);
      controle('Vegen › ' + g + ': Menu is een keuze (vóór Niets)', ops.slice(-2).join() === 'Menu,Niets', ops); }
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const druk = (el) => vinger(w, el);
    const menu = () => [...d.querySelectorAll('.rijmenu button')].map((b) => b.textContent).join();
    await druk(d.querySelector('#doenLijst .actierij[data-id="im001"] .tekstknop'));
    controle('lang indrukken op een actie: het menu van de regel (zonder Menu zelf), met vastzetten en prioriteit; geen bewerkscherm', /^Vandaag,Vastzetten,Belangrijk,Onbelangrijk,Afronden,Afronden en volgen,Leesvenster,Welke lijst\?,Naar inbox,Uitstellen/.test(menu()) && !/Menu/.test(menu()) && d.getElementById('actieScherm').hidden, menu());
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    w.eval("vegen.open.d = 'lijst'"); // dubbeltik ingesteld op Welke lijst? (standaard Niets sinds 8 dec)
    const tk = d.querySelector('#doenLijst .actierij[data-id="im001"] .tekstknop');
    tk.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })); await slaap(60); tk.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, detail: 2 })); await stil(40);
    controle('dubbeltik op een actie (ingesteld op Welke lijst?): Welke lijst?', !!d.getElementById('keuze') && /Welke lijst\?/.test(d.getElementById('keuze').textContent), d.getElementById('keuze') && d.getElementById('keuze').textContent.slice(0, 40));
    w.__doen.sluitKeuze(); await stil(20);
    w.__doen.gedaanOpenen(); await stil(40); await archiefOpen(d);
    await druk(d.querySelector('#gedaanScherm .gedaanrij[data-id="im002"]'));
    controle('lang indrukken in Gedaan: het menu (Terugzetten, Leesvenster, Volgen, Selecteren, Verwijderen); geen bewerkvenster', menu() === 'Terugzetten,Leesvenster,Volgen,Selecteren,Verwijderen' && !d.getElementById('lzNaam'), menu());
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    d.getElementById('tab-mappen').click(); await stil(40);
    await druk(d.querySelector('#mapLijst .maprij[data-id="' + huis + '"]'));
    controle('lang indrukken op een map: het menu (Favoriet, Leesvenster, Bewerken)', menu() === 'Favoriet,Leesvenster,Bewerken', menu());
    w.close();
  }
  if (deel('5zDE in- en uitklappen per filter (7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lp001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'lp002', velden: { naam: 'Werk' } },
      { actie: 'nieuw', soort: 'item', id: 'ip001', velden: { naam: 'Gras', lijst: 'lp001', datum: vandaag } }, { actie: 'nieuw', soort: 'item', id: 'ip002', velden: { naam: 'Mail', lijst: 'lp002', datum: vandaag } }], huis)); await rust(1500);
    d.getElementById('tab-doen').click(); await stil(30);
    const filter = async (f) => { w.__doen.lijstenStand.filter = f; w.__doen.tekenLijsten(); await stil(20); };
    const open = (l) => !!d.querySelector('#doenLijst [data-blok="lijst:' + l + '"] .actierij');
    await filter('nu'); d.getElementById('allesKlappen').click(); await stil(30);
    controle('Nu: alles dichtklappen', !open('lp001') && !open('lp002'));
    await filter('alles');
    controle('Alles: daar staat nog alles open (per filter)', open('lp001') && open('lp002'));
    d.querySelector('#doenLijst [data-blok="lijst:lp002"] .lijstnaam').click(); await stil(30);
    controle('Alles: één blok dichtklappen raakt alleen Alles', !open('lp002') && open('lp001'));
    await filter('nu');
    controle('Nu: nog steeds alles dicht', !open('lp001') && !open('lp002'));
    const opgeslagen = await w.__doen.kvGet('doenDicht');
    controle('per apparaat bewaard, met het filter erbij', opgeslagen.includes('f:nu:lijst:lp001') && opgeslagen.includes('f:alles:lijst:lp002') && !opgeslagen.includes('f:alles:lijst:lp001'), opgeslagen);
    const oud = w.eval("[...dichtPerFilter(['lijst:lp001', 'm:rest', 'open:m:overig', 'ls:elders'])].sort().join()");
    controle('een stand van vóór 7 dec: elk filter begint ermee; het mapscherm blijft één stand', oud === 'f:alles:lijst:lp001,f:herhaal:lijst:lp001,f:later:lijst:lp001,f:nu:lijst:lp001,f:ooit:lijst:lp001,ls:elders,m:rest,open:m:overig', oud);
    w.eval("itemTonen(zoekItem('ip001'), 'ip001')"); await stil(30);
    controle('naar een item springen (Nu): het blok gaat open in het filter waar je dan staat', w.__doen.lijstenStand.filter === 'nu' && open('lp001') && !open('lp002'));
    w.close();
  }
  if (deel('5zAU dubbeltik op het actieve filter; Nu licht oranje, te laat rood (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    const v = w.__doen.datumTekst(new Date()), gisteren = w.__doen.verschuif(w.__doen.datumTekst(new Date()), -1, 'dag');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'u0001', velden: { naam: 'Vandaag', lijst: 'l1111', datum: v } }, { actie: 'nieuw', soort: 'item', id: 'u0002', velden: { naam: 'Gisteren', datum: gisteren } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const f = (k) => [...d.querySelectorAll('#doenFilters button')].find((b) => b.dataset.filter === k || b.dataset.schakel === k); // op het filter zelf: Nu heet Vandaag na nog een tik (13 dec)
    const rgb = (h) => 'rgb(' + [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ') + ')';
    controle('Nu niet gekozen: geen vlak, icoon en cijfer in de kleur van Nu (als variabele, zodat de donkere modus hem kan zetten); Herhalend ook zonder vlak', f('nu').style.background === '' && f('nu').style.color === 'var(--filter-nu)' && f('herhaal').style.background === '', f('nu').style.background + ' ' + f('nu').style.color);
    const wann = (id) => d.querySelector('#doenLijst .actierij[data-id="' + id + '"] .wanneer');
    controle('te laat: het eerste woord in de kleur van de ! (7 dec; 13 dec: alleen het woord, vet), icoon warm rood zoals voorheen; vandaag: het icoon van vandaag in de kleur van de regel, het woord groen (klasse vandaag)', wann('u0002').classList.contains('laat') && w.getComputedStyle(wann('u0002').querySelector('.dw')).color === rgb('#C62828') && w.getComputedStyle(wann('u0002')).color !== rgb('#C62828') && wann('u0002').querySelector('.wicoon svg').getAttribute('stroke') === '#B42318' && wann('u0001').querySelector('.wicoon svg').getAttribute('stroke') === 'currentColor' && !wann('u0001').classList.contains('laat') && wann('u0001').classList.contains('vandaag') && !!wann('u0001').querySelector('.dw'), w.getComputedStyle(wann('u0002').querySelector('.dw')).color);
    const blokken = () => [...d.querySelectorAll('#doenLijst [data-blok]')].map((b) => b.dataset.blok).join();
    const sd = () => w.__doen.sorteerDatum, sd0 = sd();
    f('alles').click(); await stil(10); f('alles').click(); await stil(30);
    controle('dubbeltik op het actieve filter (4 dec): wisselt op datum / A–Z; de indeling en het filter blijven', sd() === !sd0 && !w.__doen.platLijst && w.__doen.lijstenStand.filter === 'alles', String(sd()));
    f('alles').click(); await stil(10); f('alles').click(); await stil(30);
    controle('nog een dubbeltik: terug', sd() === sd0);
    f('nu').click(); await stil(10); f('nu').click(); await stil(30);
    controle('dubbeltik op een ander filter: alleen dat filter, de sortering blijft', w.__doen.lijstenStand.filter === 'nu' && sd() === sd0);
    await slaap(450);
    f('nu').click(); await slaap(450); f('nu').click(); await stil(30);
    controle('twee tikken met een pauze: geen wissel', sd() === sd0);
    f('nu').click(); await stil(10); f('nu').click(); await stil(30);
    controle('en daarna snel: wel', sd() === !sd0);
    w.close();
  }
  if (deel('5zAV vegen: notitie naar Gedaan; in Gedaan Terug en Verwijderen; ook in het map- en lijstscherm (2 dec; 7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'v0001', velden: { naam: 'Recept', soort: 'notitie', notitie: 'Pasta' } }, { actie: 'nieuw', soort: 'item', id: 'v0002', velden: { naam: 'Gras', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'v0003', velden: { naam: 'Losse actie' } }, { actie: 'nieuw', soort: 'item', id: 'v0004', velden: { naam: 'Zaadjes', soort: 'notitie', lijst: 'l1111' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const rij = (id, waar) => d.querySelector((waar || '#doenLijst') + ' .actierij[data-id="' + id + '"]');
    const rec = (id) => JSON.stringify(w.__doen.modelVan(huis).items.get(id) || null);
    const va = w.veegActies(rij('v0001'));
    controle('notitie: naar rechts kan nu (niet meer alleen links)', typeof va.r.doe === 'function' && va.r.w === 'vink');
    va.r.doe(); await stil(30);
    controle('naar rechts: de notitie vertrekt (doorgestreept)', rij('v0001').classList.contains('vertrekt') && rij('v0001').classList.contains('gedaan'));
    await slaap(1700);
    const inGedaan = (id) => w.eval('gedaanRegels().some((x) => x.id === "' + id + '")');
    controle('na 1,5 s: de notitie weg van Lijsten, in Gedaan (het tabblad) als notitie, met een klaar-moment', inGedaan('v0001') && w.eval('gedaanRegels().find((x) => x.id === "v0001").wat') === 'notitie' && !!JSON.parse(rec('v0001')).klaar && !rij('v0001'), rec('v0001'));
    w.__doen.gedaanOpenen(); await stil(50);
    const lr = (id) => d.querySelector('#gedaanScherm .gedaanrij[data-id="' + id + '"]');
    const vg = w.veegActies(lr('v0001'));
    controle('in Gedaan: naar rechts = Terug (Terugzetten), icoon lijst-plus; naar links = het leesvenster (7 dec)', vg.r.w === 'terug' && vg.r.icoon === 'opn' && vg.r.naam === 'Terugzetten' && vg.l.w === 'lezen' && vg.l.icoon === 'not', JSON.stringify([vg.r.w, vg.r.icoon, vg.l.w]));
    vg.r.doe(); await stil(50);
    controle('Terug: de notitie weer open, uit Gedaan', !JSON.parse(rec('v0001')).klaar && !inGedaan('v0001') && !lr('v0001'), rec('v0001'));
    d.getElementById('tab-doen').click(); await stil(30);
    w.veegActies(rij('v0001')).r.doe(); w.veegActies(rij('v0003')).r.doe(); await slaap(1700);
    w.__doen.gedaanOpenen(); await stil(50);
    w.eval("vegen.gedaan.l = 'weg'"); w.veegActies(lr('v0003')).l.doe(); await stil(50); w.eval("vegen.gedaan.l = 'lezen'");
    controle('een gedane actie naar links (ingesteld op Verwijderen): verwijderd, met Ongedaan maken', rec('v0003') === 'null' && /Losse actie verwijderd/.test(d.getElementById('meldingen').textContent), rec('v0003'));
    archiveer(w, "notities.filter((a) => a.id === 'v0001')"); await rust(300);
    const arch = () => JSON.stringify([...w.__doen.modelVan(huis).archief.values()].map((r) => r.naam + ':' + (r.wat || '')));
    w.__doen.gedaanOpenen(); await stil(50);
    const aid = [...w.__doen.modelVan(huis).archief.values()].find((r) => r.naam === 'Recept').id;
    const va2 = w.veegActies(lr(aid));
    controle('gearchiveerd: in Gedaan als notitie; Terug heet Opnieuw', /Recept:notitie/.test(arch()) && va2.r.naam === 'Opnieuw', arch());
    va2.r.doe(); await stil(50);
    controle('Opnieuw uit Gedaan: weer een notitie', w.__doen.notities.some((n) => n.naam === 'Recept' && n.open));
    d.getElementById('tab-mappen').click(); await stil(30);
    w.__doen.mapOpenen(huis); await stil(40);
    if (!w.__doen.mapSchermStand.losOpen) { d.querySelector('#mapLos .kopbalk').click(); await stil(30); }
    const mr = (id) => rij(id, '#mapScherm');
    const vm = w.veegActies(mr('v0004') ? mr('v0004') : mr('v0002') || d.querySelector('#mapScherm .zoekrij'));
    controle('mapscherm: regels in Lijst? kun je vegen (rechts, links, lang)', !!mr(w.__doen.notities.find((n) => n.naam === 'Recept').id) && (((x) => !!x.r && !!x.l && !!x.h && typeof x.h.doe === 'function')(w.veegActies(mr(w.__doen.notities.find((n) => n.naam === 'Recept').id)))));
    w.veegActies(mr(w.__doen.notities.find((n) => n.naam === 'Recept').id)).l.doe(); await stil(40);
    controle('mapscherm: naar links = het leesvenster', !!d.getElementById('keuze') && /Pasta/.test(d.getElementById('keuze').textContent));
    w.__doen.sluitKeuze(); await stil(20);
    w.__doen.lijstOpenen('l1111'); await stil(40);
    w.veegActies(mr('v0002')).r.doe(); await slaap(1700);
    controle('lijstscherm: naar rechts vinkt af', !!JSON.parse(rec('v0002')).klaar, rec('v0002'));
    w.veegActies(mr('v0004')).r.doe(); await slaap(1700);
    controle('lijstscherm: een notitie naar rechts gaat naar Gedaan', !!JSON.parse(rec('v0004')).klaar, rec('v0004'));
    (w.__doen.lijstSluiten(), w.__doen.mapSluiten()); await stil(30);
    d.getElementById('tab-doen').click(); await stil(30); d.getElementById('doenTekst').value = '/Recept'; d.getElementById('doenTekst').dispatchEvent(new w.Event('input')); await stil(60);
    const zr = d.querySelector('#doenLijst .zoekrij');
    controle('zoeken in alle mappen: geen vegen', !!zr && Object.keys(w.veegActies(zr)).length === 0);
    w.close();
  }
  if (deel('5zAY ster en ↓ achter Favorieten, Overig en de naam (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const oud = await maak('Oud'); const werk = await maak('Werk'); const huis = await maak('Huis');
    w.__doen.handelen([{ actie: 'zet', soort: 'map', b: '', id: huis, veld: 'fav', oud: '', nieuw: '1' }, { actie: 'zet', soort: 'map', b: '', id: werk, veld: 'fav', oud: '', nieuw: '2' }, { actie: 'zet', soort: 'map', b: '', id: oud, veld: 'prio', oud: '', nieuw: 'laag' }]);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin', fav: '1' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Zolder', prio: 'laag' } }, { actie: 'nieuw', soort: 'lijst', id: 'l3333', velden: { naam: 'Gewoon' } }, { actie: 'nieuw', soort: 'item', id: 'y0001', velden: { naam: 'Gras', lijst: 'l1111' } }], huis)); await rust(2500);
    d.getElementById('tab-mappen').click(); await stil(40);
    const merk = (k) => { const m = k && k.querySelector('.blokmerk'); return !m ? '-' : m.querySelector('path[d^=\"M12 3\"], polygon, [fill=\"#E0A458\"]') ? 'ster' : 'pijl'; };
    const kopVan = (doel, t) => [...d.querySelectorAll(doel + ' .kopbalk')].find((k) => k.textContent.indexOf(t) === 0);
    w.eval('mapStand.dicht.overig = false; tekenMappen()'); await stil(30);
    const mr = (n) => [...d.querySelectorAll('#mapLijst .maprij .nm')].find((x) => x.textContent.indexOf(n) === 0);
    controle('Mappen (6 dec): de ster achter de kop Favorieten, ↓ achter de kop Overig; de regels eronder zonder (Werk, Oud)', merk(kopVan('#mapLijst', 'Favorieten')) === 'ster' && merk(kopVan('#mapLijst', 'Overig')) === 'pijl' && merk(kopVan('#mapLijst', 'Mappen')) === '-' && merk(mr('Werk')) === '-' && merk(mr('Oud')) === '-', [merk(kopVan('#mapLijst', 'Favorieten')), merk(kopVan('#mapLijst', 'Overig')), merk(kopVan('#mapLijst', 'Mappen'))].join());
    w.__doen.mapOpenen(huis); await stil(40);
    const h2 = d.querySelector('#mapScherm .wdkop h2');
    controle('geopende map (favoriet): de ster achter de naam, met "favoriet" voor de schermlezer; geen knop', merk(h2) === 'ster' && /, favoriet$/.test(h2.textContent) && !h2.querySelector('button'), h2.textContent);
    { const o = kopVan('#mapScherm', 'Overig'); if (o && !d.querySelector('#mapScherm .maprij[data-id="l2222"]')) { o.click(); await stil(30); } }
    const lr = (n) => [...d.querySelectorAll('#mapScherm .maprij')].find((x) => x.querySelector('.nm').textContent.indexOf(n) === 0);
    controle('mapscherm (6 dec): de ster achter de kop Favorieten, ↓ achter de kop Overig; geen teken bij Tuin, Zolder (de schermlezer hoort nog favoriet) of Gewoon', merk(kopVan('#mapScherm', 'Favorieten')) === 'ster' && merk(kopVan('#mapScherm', 'Overig')) === 'pijl' && merk(lr('Tuin')) === '-' && merk(lr('Zolder')) === '-' && merk(lr('Gewoon')) === '-' && /, favoriet, openen$/.test(lr('Tuin').querySelector(':scope > .vh').textContent) && !lr('Tuin').hasAttribute('aria-label'));
    w.__doen.lijstOpenen('l1111'); await stil(40);
    controle('geopende lijst (favoriet): de ster achter de naam', merk(d.querySelector('#mapScherm .wdkop h2 .nm')) === 'ster');
    w.__doen.lijstSluiten(); await stil(30); w.__doen.lijstOpenen('l3333'); await stil(40);
    controle('gewone lijst: geen icoon achter de naam', merk(d.querySelector('#mapScherm .wdkop h2 .nm')) === '-');
    (w.__doen.lijstSluiten(), w.__doen.mapSluiten()); await stil(30);
    w.__doen.mapOpenen(oud); await stil(40);
    controle('geopende map in Overig: ↓ achter de naam', merk(d.querySelector('#mapScherm .wdkop h2')) === 'pijl');
    w.__doen.mapSluiten(); await stil(20);
    d.getElementById('tab-doen').click(); await stil(30);
    w.__doen.actieOpenen('y0001'); await stil(30); d.getElementById('actieLijst').click(); await stil(30);
    const uk = (t) => [...d.querySelectorAll('#keuze .uitklapper')].find((x) => x.textContent.indexOf(t) === 0);
    controle('Welke lijst? (6 dec): ↓ achter de kop Overig, de ster achter Favorieten', merk(uk('Overig')) === 'pijl' && merk(uk('Favorieten')) === 'ster');
    { const o = uk('Overig'); if (o.querySelector('.uitklappijl').getAttribute('aria-expanded') === 'false') { o.click(); await stil(30); } }
    const ko = (n) => [...d.querySelectorAll('#keuze .optie')].find((x) => x.textContent.indexOf(n) === 0);
    controle('Welke lijst?: geen ster achter Tuin onder Favorieten, geen ↓ achter Zolder onder Overig (6 dec); de pijl van Overig draait', merk(ko('Tuin')) === '-' && merk(ko('Zolder')) === '-' && /rotate\(90deg\)/.test(uk('Overig').querySelector('.uitklappijl > svg').style.transform));
    w.__doen.sluitKeuze(); await stil(20); w.eval('mapVeldKiezen()'); await stil(30);
    { const o2 = uk('Overig'); if (o2 && o2.querySelector('.uitklappijl').getAttribute('aria-expanded') === 'false') { o2.click(); await stil(30); } }
    controle('Welke map? (6 dec): ster achter Favorieten, ↓ achter Overig; Werk en Oud zonder teken', merk(uk('Favorieten')) === 'ster' && merk(uk('Overig')) === 'pijl' && merk(ko('Werk')) === '-' && merk(ko('Oud')) === '-', [merk(uk('Favorieten')), merk(uk('Overig')), merk(ko('Werk')), merk(ko('Oud'))].join());
    w.__doen.sluitKeuze(); await stil(20);
    d.getElementById('tab-mappen').click(); await stil(30);
    const hr = d.querySelector('#mapLijst .maprij.huidig .nm');
    controle('review: Huidig (favoriet): de ster achter de naam; ook voor de schermlezer', merk(hr) === 'ster' && /, favoriet( \(gekozen\))?$/.test(hr.getAttribute('aria-label')), hr && hr.getAttribute('aria-label'));
    const mv = d.getElementById('mapTekst'); mv.value = 'oud'; mv.dispatchEvent(new w.Event('input')); await stil(30);
    const gv = [...d.querySelectorAll('#mapLijst .maprij .nm')].find((x) => x.textContent.indexOf('Oud') === 0);
    controle('review: Gevonden (Overig): de ↓ achter de naam', merk(gv) === 'pijl');
    mv.value = ''; mv.dispatchEvent(new w.Event('input')); await stil(20);
    w.close();
  }
  if (deel('5zAZ alles klappen: ook de lijsten in Overig, die onderaan blijven (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Afval', prio: 'laag' } }, { actie: 'nieuw', soort: 'item', id: 'z0001', velden: { naam: 'Gras', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'z0002', velden: { naam: 'Glas', lijst: 'l2222' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const blokken = () => [...d.querySelectorAll('#doenLijst [data-blok^="lijst:"]')].map((b) => b.dataset.blok + (b.querySelector('.actierij') ? '' : '-')).join();
    const k = () => d.getElementById('allesKlappen');
    controle('beginstand: Overig dicht en onderaan; de knop klapt alles open', blokken() === 'lijst:l1111,lijst:l2222-' && k().getAttribute('aria-label') === 'Alles openklappen', blokken());
    k().click(); await stil(30);
    controle('alles open: ook de lijst in Overig, nog steeds onderaan', blokken() === 'lijst:l1111,lijst:l2222' && k().getAttribute('aria-label') === 'Alles dichtklappen', blokken());
    k().click(); await stil(30);
    controle('alles dicht: ook Overig', blokken() === 'lijst:l1111-,lijst:l2222-', blokken());
    k().click(); await stil(30);
    controle('weer alles open', blokken() === 'lijst:l1111,lijst:l2222', blokken());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'z0003', velden: { naam: 'Af', klaar: w.__doen.tijdstipTekst(new Date()) } }], huis)); await stil(50);
    await zetKeuze(w, 'platLijst', '1'); await stil(30);
    controle('review: Eén lijst (alleen Gedaan inklapbaar): geen knop Alles klappen', !d.getElementById('allesKlappen'));
    await zetKeuze(w, 'platLijst', ''); await stil(30);
    controle('Per lijst: de knop weer terug', !!d.getElementById('allesKlappen'));
    w.close();
  }
  if (deel('5zB1 review 2 dec: kleine punten')) {
    const k = new Date().toISOString().slice(0, 16);
    const od = onedrive('actie;Losse notitie;soort=notitie;klaar=' + k + '\nactie;Open;soort=notitie\nactie;Bellen\n');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    d.getElementById('tab-mappen').click(); await stil(30);
    const mz = [...d.querySelectorAll('#mapLijst .maprij')].find((r) => /Map\?/.test(r.textContent));
    controle('Map?: de teller telt een gedane notitie niet mee', !mz || !/\b3\b/.test(mz.textContent), mz && mz.textContent);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'q0001', velden: { naam: 'Gras', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'q0002', velden: { naam: 'Recept', soort: 'notitie', klaar: k } }, { actie: 'nieuw', soort: 'item', id: 'q0003', velden: { naam: 'Kast', klaar: k } }, { actie: 'nieuw', soort: 'item', id: 'q0004', velden: { naam: 'Recept' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); w.eval("lijstenStand.filter = 'alles'; tekenLijsten()"); await stil(20);
    const h2 = d.querySelector('[data-blok="lijst:l1111"] h2');
    controle('de kop van een lijst heet de lijst (niet "Nieuw item in …")', !!h2 && h2.getAttribute('aria-label') === 'Tuin');
    d.querySelector('[data-blok="lijst:l1111"] .lijstkies').dispatchEvent(new w.Event('pointerdown', { bubbles: true })); d.querySelector('[data-blok="lijst:l1111"] .lijstkies').click(); await stil(20);
    const dd = d.getElementById('doenDoel');
    controle('label in de invoerbalk: voor de schermlezer "Nieuw item in Tuin"; donkerder grijs; duur uit KEUS_MS', dd.textContent === 'Nieuw item in Tuin' && d.querySelector('#doenDoel .vh').textContent === 'Nieuw item in ' && d.querySelector('[data-blok="lijst:l1111"] .kopbalk').style.getPropertyValue('--keusduur') === '5000ms', dd.textContent);
    const kk = (id) => { const x = d.querySelector('[data-blok="lijst:' + id + '"] .lijstkies'); x.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); x.click(); };
    d.getElementById('doenTekst').focus(); await stil(20); d.getElementById('doenTekst').blur(); await stil(10);
    kk(''); await slaap(700);
    controle('balk verlaten en meteen een andere lijst gekozen: die nieuwe keus blijft staan', w.__doen.lijstKeus && w.__doen.lijstKeus.id === '', JSON.stringify(w.__doen.lijstKeus));
    w.eval('lijstKeusWeg()'); await stil(20);
    archiveer(w, "[zoekItem('q0002'), zoekItem('q0003')]"); await stil(40);
    const aid = [...w.__doen.modelVan(huis).archief.values()].find((r) => r.naam === 'Recept').id;
    w.eval("gedaanOpnieuw('" + aid + "')"); await stil(40);
    controle('Opnieuw van de notitie Recept terwijl er een open actie Recept is: "staat al open", geen samenvoeging', /Recept staat al open\./.test(d.getElementById('meldingen').textContent) && w.__doen.notities.filter((n) => n.naam === 'Recept').length === 0);
    const s = d.getElementById('sorteren'), m = d.getElementById('sorteerMenu');
    await kopMenu(w, d); // met de muis: geen focus in het menu
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })); await stil(10);
    controle('sorteermenu: pijl omhoog zonder focus in het menu: de laatste keuze', d.activeElement === [...m.querySelectorAll('button')].pop());
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    s.focus(); await kopMenu(w, d, 0, true);
    controle('sorteermenu met het toetsenbord (menutoets op de sorteerknop): de focus in het menu', !m.hidden && m.contains(d.activeElement));
    d.activeElement.click(); await stil(30);
    controle('sorteermenu: na een keuze met het toetsenbord terug op de knop', d.activeElement === s && m.hidden);
    await kopMenu(w, d);
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); await stil(10);
    controle('sorteermenu: Tab sluit', m.hidden);
    w.close();
  }
  if (deel('5zB2 Acties en Notities tonen via het sorteermenu (2 dec avond)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    const v = w.__doen.datumTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 't0001', velden: { naam: 'Gras', lijst: 'l1111', datum: v } }, { actie: 'nieuw', soort: 'item', id: 't0002', velden: { naam: 'Ooitje' } }, { actie: 'nieuw', soort: 'item', id: 't0003', velden: { naam: 'Recept', soort: 'notitie' } }, { actie: 'nieuw', soort: 'item', id: 't0004', velden: { naam: 'Maten', soort: 'notitie', lijst: 'l1111' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const namen = () => [...d.querySelectorAll('#doenLijst .actierij .nm')].map((x) => x.firstChild.textContent).sort().join();
    const tal = (k) => { const f = [...d.querySelectorAll('#doenFilters button')].find((b) => (b.getAttribute('aria-label') || '').startsWith(w.eval('FILTER_LANG')[k] + ',')); return f && f.textContent.trim(); };
    const m = d.getElementById('sorteerMenu');
    await kopMenu(w, d);
    const r = (x) => m.querySelector('[data-wat="' + x + '"]');
    controle('sorteermenu op Lijsten: Acties en Notities als vinkjes, standaard aan', !!r('acties') && r('acties').getAttribute('role') === 'menuitemcheckbox' && r('acties').getAttribute('aria-checked') === 'true' && r('notities').getAttribute('aria-checked') === 'true');
    const volg = [...m.querySelectorAll('button')].map((b) => b.dataset.wat + (b.classList.contains('groep') ? '|' : '')).join();
    controle('sorteermenu (6 dec): eerst Op datum en A–Z, dan (lijn) Per lijst en Eén lijst, dan (lijn) Acties en Notities', volg === 'datum,az,lijst|,plat,acties|,notities,donker|', volg);
    await kopMenu(w, d);
    controle('Alles: acties en notities; teller Alles 4, Ooit 3 (notities tellen mee)', namen() === 'Gras,Maten,Ooitje,Recept' && tal('alles') === '4' && tal('ooit') === '3', namen() + ' ' + tal('alles') + '/' + tal('ooit'));
    (w.__doen.lijstenStand.filter = 'ooit', w.__doen.tekenLijsten()); await stil(20);
    controle('Ooit: ook de notities', namen() === 'Maten,Ooitje,Recept', namen());
    (w.__doen.lijstenStand.filter = 'nu', w.__doen.tekenLijsten()); await stil(20);
    controle('Nu: geen notities', namen() === 'Gras', namen());
    (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    await sorteerKies(w, d, 'acties');
    controle('Acties uit: alleen notities; teller Alles 2; bewaard', namen() === 'Maten,Recept' && tal('alles') === '2' && (await w.__doen.kvGet('toonActies')) === '0', namen());
    await sorteerKies(w, d, 'notities');
    controle('de laatste uit: de andere gaat aan (nooit een leeg scherm)', w.eval('toonActies') && !w.eval('toonNotities') && namen() === 'Gras,Ooitje', namen());
    await sorteerKies(w, d, 'notities');
    w.__doen.lijstOpenen && w.__doen.mapOpenen(huis); await stil(40); w.__doen.lijstOpenen('l1111'); await stil(40);
    await kopMenu(w, d);
    controle('lijstscherm: geen Acties/Notities in het menu', !r('acties'));
    await kopMenu(w, d);
    w.close();
  }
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
    w.__doen.actieOpenen(id); await stil(40); d.getElementById('actieOpslaan').click(); await stil(60);
    controle('Opslaan zonder wijziging: blijft in Nieuw (3 dec)', /Fietsband/.test(blok('nieuw')) && JSON.parse(rec('Fietsband')).inbox === '1', rec('Fietsband'));
    w.__doen.actieOpenen(id); await stil(40); { const n = d.getElementById('actieNotitie'); n.value = 'Ventiel'; n.dispatchEvent(new w.Event('input')); } d.getElementById('actieOpslaan').click(); await stil(60);
    controle('opgeslagen met alleen een andere notitie: blijft in Nieuw (11 dec: eruit alleen bij een andere lijst, datum of map)', /Fietsband/.test(blok('nieuw')) && JSON.parse(rec('Fietsband')).inbox === '1' && JSON.parse(rec('Fietsband')).notitie === 'Ventiel', rec('Fietsband'));
    w.__doen.actieOpenen(id); await stil(40); w.eval("bewerkStand.datum = datumTekst(new Date())"); d.getElementById('actieOpslaan').click(); await stil(60);
    controle('opgeslagen met een andere datum: uit Nieuw, het veld weg', !/Fietsband/.test(blok('nieuw')) && !JSON.parse(rec('Fietsband')).inbox, rec('Fietsband'));
    const id2 = JSON.parse(rec('Dakgoot')).id;
    w.__doen.actieAfvinken(w.__doen.zoekItem(id2)); await slaap(1700);
    controle('afgevinkt: onder Gedaan, niet in Nieuw', !/Dakgoot/.test(blok('nieuw')) && !w.__doen.zoekItem(id2).open);
    w.eval("actieHeropenen(zoekItem('" + id2 + "'), true)"); await stil(60);
    controle('teruggehaald zonder bekeken: weer in Nieuw', /^Dakgoot,/.test(blok('nieuw')), blok('nieuw'));
    /* + vanuit Nu (2 dec laat): meteen een actie, geen keuze; naar Alles, Nieuw open, hij licht op. */
    w.eval("lijstenStand.filter = 'nu'; blokZet('nieuw', true); tekenLijsten()"); await stil(20);
    vak.value = 'Regenton'; vak.dispatchEvent(new w.Event('input')); d.getElementById('doenPlus').click(); await stil(80);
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
    controle('tik: menu met / en * (favoriete mappen) bovenaan, dan @ en = (7 dec), ^ (vastgezet), !, - (onbelangrijk) en #', !tl.hidden && tl.getAttribute('role') === 'menu' && opties() === '/:Zoeken in alle mappen|*:In favoriete mappen|@:Map en lijst|=:Lijst in deze map|^:Vastgezet|!:Belangrijk|-:Onbelangrijk|&:Herhaal|.:Vandaag|#:Tag' && knop.getAttribute('aria-expanded') === 'true', opties());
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
    /* een filterknop lang indrukken (4 dec): Per lijst <-> Eén lijst; het filter en de sortering blijven */
    { const voor = w.__doen.platLijst, f = w.__doen.lijstenStand.filter, sd = w.__doen.sorteerDatum;
      await druk(() => d.querySelector('#doenFilters button[aria-pressed="true"]'), 600); // 10 dec: alleen het gekozen filter
      controle('filterknop lang indrukken: wisselt tussen Per lijst en Eén lijst, het filter en de sortering blijven', w.__doen.platLijst === !voor && w.__doen.lijstenStand.filter === f && w.__doen.sorteerDatum === sd, w.__doen.platLijst + ' ' + w.__doen.lijstenStand.filter);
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
    /* Lijsten: lang indrukken op de regel naar Archief klapt ook (en opent Archief niet); Instellingen: niets */
    await zetKeuze(w, 'tabbalk', '0'); // de regel naar Gedaan staat er alleen zonder tabbalk (6 dec)
    (w.__doen.toonScherm('doen'), w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(30);
    { const st = () => [open('lijst:l1111'), open('lijst:l2222')].join(), voorL = st(), knop = d.querySelector('#doenLijst .gedaanregel > button');
      await druk(() => d.querySelector('#doenLijst .gedaanregel > button'), 600);
      controle('Lijsten: lang indrukken op de regel naar Archief klapt de koppen (als de klapknop), Archief opent niet', !!knop && st() !== voorL && (st() === 'true,true' || st() === 'false,false') && d.getElementById('scherm-gedaan').hidden, voorL + ' -> ' + st() + ' ' + !!knop); }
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
    controle('leesvenster vanuit de lijst: geen Nieuw-knop meer (8 dec); punaise, ! en ↓, ook op een breed scherm', !k && [...d.querySelectorAll('#keuze .kop .merkknop')].map((x) => x.getAttribute('aria-label')).join() === 'Vastzetten,Belangrijk,Onbelangrijk', [...d.querySelectorAll('#keuze .kop .merkknop')].map((x) => x.getAttribute('aria-label')).join());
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
    controle('blok Vegen (per apparaat): twee groepen (7 dec); In Gedaan rechts Terug, links Leesvenster, vasthouden Menu (7 dec)', !!d.querySelector('.blok[data-klap="vegen"] .pertel') && std === 'Afronden,Leesvenster,Menu,Terug,Leesvenster,Menu' && d.querySelectorAll('#vegenKaart .vegenkop').length === 4 && [...d.querySelectorAll('#vegenKaart .vegenkop')].pop().textContent === 'Filterknoppen' && !knop('archief', 'r'), std);
    const o1 = await kies('open', 'r', 'Leesvenster'), o2 = await kies('gedaan', 'r', 'Leesvenster'), o3 = await kies('gedaan', 'l', 'Niets');
    controle('keuzes per groep; bewaard', o1.join() === 'Afronden,Leesvenster,Welke lijst?,Menu,Niets' && o2.join() === 'Terug,Leesvenster,Verwijderen,Menu,Niets' && o3.join() === o2.join()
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
    w.eval("gedaanOpenen()"); await stil(40);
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
    w.__doen.handelen([{ actie: 'archief', soort: 'archief', id: 'vq001', naam: 'Fiets', tijd: '2026-12-05T08:00' }]); await stil(30);
    w.eval("gedaanOpenen()"); await stil(40); await w.eval('window.__alleDagenOpen ? window.__alleDagenOpen() : 0');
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
    controle('open actie zonder map: Afronden (8 dec; was Afvinken), Leesvenster (geen Welke lijst?: zonder map niets te kiezen; 8 dec), lijn, Vastzetten, Belangrijk, Onbelangrijk', m1 === 'VandaagVastzettenBelangrijkOnbelangrijk,|,Afronden,Afronden en volgen,Leesvenster,Naar inbox,Uitstellen,|,Verwijderen', m1);
    await klik('Vastzetten'); await klik2();
    async function klik2() { await stil(30); }
    const m2 = await menu(rij('Melk'));
    controle('na Vastzetten: vast, en het menu zegt Losmaken', w.__doen.itemVan(w.__doen.zoekItem(rij('Melk').dataset.id)).vast === '1' && /Losmaken/.test(m2), m2);
    await klik('Belangrijk'); const m3 = await menu(rij('Melk'));
    { const mic = [...d.querySelectorAll('.rijmenu .menuiconen .mic')], vink = mic.map((b) => b.textContent + ':' + b.getAttribute('role') + ':' + b.getAttribute('aria-checked') + ':' + !!b.querySelector('.menuvink')).join();
      const kleur = (b) => b.querySelector('svg').getAttribute('stroke'), css = [...d.querySelectorAll('style')].map((x) => x.textContent).join('');
      controle('prioriteit in het rijmenu (13 dec): twee schakelaars naast de punaise, geen Neutraal; Belangrijk staat aan (aangevinkt, in zijn kleur), Onbelangrijk uit (grijs); geen kader en geen vinkje', vink === 'Vandaag:menuitemcheckbox:false:false,Losmaken:menuitemcheckbox:true:false,Belangrijk:menuitemcheckbox:true:false,Onbelangrijk:menuitemcheckbox:false:false' && kleur(mic[2]) === w.eval('PRIO_KLEUR.hoog') && kleur(mic[3]) === w.eval('KLEUR.grijs') && !/\.menuiconen button\[aria-checked/.test(css) && w.__doen.itemVan(w.__doen.zoekItem(rij('Melk').dataset.id)).prio === 'hoog', vink + ' ' + kleur(mic[2]) + ' ' + kleur(mic[3])); }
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
      controle('Volg link: na Welke lijst?/Welke map? en Naar/Uit inbox (10 dec), voor de lijn; opent de link in een nieuw tabblad; niet bij een item zonder link', /(Welke lijst\?|Welke map\?|Leesvenster),(Naar inbox|Uit inbox),Uitstellen,Volg link,\|/.test(mm) && geopend.join() === 'https://www.voorbeeld.nl/x|_blank|noopener,noreferrer' && !zonder && !d.querySelector('.rijmenu'), mm + ' ' + geopend.join());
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
    w.eval("gedaanOpenen()"); await stil(40);
    const m4 = await menu(rij('Brood')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    controle('in Gedaan: Terugzetten en Leesvenster (de gebaren) , Selecteren (14 dec) en altijd Verwijderen (7 dec), geen pin, ! of pijl', m4 === 'Terugzetten,Leesvenster,Volgen,Selecteren,Verwijderen', m4);
    d.getElementById('tab-doen').click(); await stil(30);
    rij('Kaas').querySelector('.rondje').click(); await stil(30);
    const m5 = await menu(rij('Kaas')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    controle('net afgevinkt: Terugzetten en Leesvenster (geen pin, ! of pijl, geen Welke lijst?)', m5 === 'Terugzetten,Leesvenster', m5);
    const zetVegen = (o) => zetKeuze(w, 'vegen', Object.assign({}, w.__doen.KEUZES.vegen.waarde(), { open: Object.assign({}, w.__doen.KEUZES.vegen.waarde().open, o) }));
    { await zetVegen({ h: 'niets', d: 'lijst' }); const m6 = await menu(rij('Melk')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
      await zetVegen({ d: 'lezen' }); const m7 = await menu(rij('Melk')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
      await zetVegen({ h: 'lijst', d: 'niets' });
      controle('vasthouden op Niets, dubbelklik op Welke lijst?: die in het menu; dubbel (al via vegen) maar één keer (6 dec)', /^\w+BelangrijkOnbelangrijk,\|,Afronden,Afronden en volgen,Leesvenster,Welke lijst\?,Naar inbox,Uitstellen,\|/.test(m6) && /^\w+BelangrijkOnbelangrijk,\|,Afronden,Afronden en volgen,Leesvenster,Naar inbox,Uitstellen,\|/.test(m7), [m6, m7]); }
    await slaap(1800); await stil(30);
    await zetVegen({ r: 'lezen' }); const m6 = await menu(rij('Melk')); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20);
    controle('naar rechts en naar links allebei Leesvenster: één keer', m6.split(',').filter((x) => x === 'Leesvenster').length === 1 && m6.split(',').indexOf('Afronden') === -1, m6);
    w.__doen.handelen([{ actie: 'archief', soort: 'archief', id: 'rm001', naam: 'Fiets', tijd: new Date(Date.now() - 864e5).toISOString().slice(0, 16) }]); await stil(30);
    w.eval("gedaanOpenen()"); await stil(40); await archiefOpen(d);
    const m7 = await menu(rij('Fiets')), weg = [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent === 'Verwijderen');
    controle('gearchiveerd in Gedaan: Opnieuw, Leesvenster, Selecteren en altijd Verwijderen (rood, 7 dec)', m7 === 'Opnieuw,Leesvenster,Selecteren,Verwijderen' && !!weg && weg.classList.contains('rood'), m7);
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
    controle('Favorieten: Tuin zonder ster; alles klappen in de bovenste kop (Favorieten)', !!fav && !fav.querySelector('.blokmerk') && !!ak() && ak().closest('.uitklapper').querySelector('span').textContent === 'Favorieten' && ak().getAttribute('aria-label') === 'Alles openklappen', koppen());
    ak().click(); await stil(30);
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
      { actie: 'nieuw', soort: 'item', id: 'v7775', velden: { naam: 'Hek bestellen' } }, { actie: 'nieuw', soort: 'item', id: 'v7776', velden: { naam: 'Fiets plakken' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30);
    const vak = d.getElementById('doenTekst');
    const blokken = () => [...d.querySelectorAll('#doenLijst .blok')].map((b) => b.querySelector('.kopnaam').textContent + ':' + [...b.querySelectorAll('.zoekrij .nm')].map((x) => x.firstChild.textContent).join('+')).join(' | ');
    const typ = async (x) => { vak.focus(); vak.value = x; vak.dispatchEvent(new w.Event('input')); await stil(30); vak.blur(); await stil(20); };
    await typ('@Huis Tuin hek');
    controle('"@Huis Tuin hek": alleen in Tuin, alleen wat hek bevat', blokken() === 'Huis · Tuin:Hek verven', blokken());
    await typ('@Huis Tuin achter hek');
    controle('"@Huis Tuin achter hek": de langste lijstnaam (Tuin achter), dan de zoekterm', blokken() === 'Huis · Tuin achter:Hek repareren', blokken());
    await typ('@Huis verf');
    controle('"@Huis verf": geen lijst begint zo: zoeken in de hele map, ook in de notitie', blokken() === 'Huis · Klussen:Bel schilder | Huis · Tuin:Hek verven', blokken());
    await typ('@Huis kl');
    controle('"@Huis kl": een lijst begint zo: die lijst (nog aan het kiezen), geen zoekterm', blokken() === 'Huis · Klussen:Bel schilder', blokken());
    await typ('@Huis ? hek');
    controle('"@Huis ? hek": in Lijst?, met de zoekterm', blokken() === 'Huis · Lijst?:Hek bestellen', blokken());
    await typ('@Huis Tuin');
    controle('"@Huis Tuin" zonder zoekterm: Tuin (en niet Tuin achter, de hele naam)', blokken() === 'Huis · Tuin:Gras maaien+Hek verven', blokken());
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
    controle('herhalend en al eens afgevinkt: het rondje (11 dec), punaise, ! en ↓ in het bewerkscherm', n1 === 4, n1);
    d.getElementById('actieDicht').click(); await stil(30);
    w.__doen.actieOpenen(id('Brood')); await stil(40);
    controle('gedaan (niet herhalend): geen punaise, ! en ↓', d.querySelectorAll('#actieScherm .wdkop .merkknop').length === 0);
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
    controle('standaard aan: ster achter Tuin, niets achter Klussen, ↓ achter Afval; volgorde favoriet, op naam, ↓ laatst', st === ', favoriet|-|, Overig' && v1 === 'Tuin,Klussen,Afval' && d.getElementById('swLijstMerk').getAttribute('aria-checked') === 'true', [st, v1]);
    d.getElementById('swLijstMerk').click(); await stil(30); w.__doen.tekenLijsten(); await stil(30);
    controle('uit: geen ster en geen ↓, zelfde volgorde; per apparaat bewaard', !d.querySelector('#doenLijst [data-blok^="lijst:"] .blokmerk') && volg() === v1 && (await w.__doen.kvGet('lijstMerk')) === '0' && d.getElementById('swLijstMerk').getAttribute('aria-checked') === 'false', [volg(), await w.__doen.kvGet('lijstMerk')]);
    w.close();
  }
  /* 5zCZ. Dubbelklik (6 dec): Instellingen › Vegen › Dubbelklik, standaard Niets (dan opent een klik meteen). Ingesteld:
     een klik wacht even (geen tweede klik: alsnog het bewerkscherm), een dubbelklik doet de handeling; Enter blijft direct. */
  if (deel('5zCZ dubbelklik instelbaar (6 dec)')) {
    const od = onedrive('actie;Melk\nactie;Kaas\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(40);
    const knop = d.getElementById('vegen-open-d');
    controle('Dubbelklik in elke groep, standaard Niets (8 dec)', !!knop && knop.querySelector('span').textContent === 'Niets' && d.getElementById('vegen-gedaan-d').querySelector('span').textContent === 'Niets' && /Dubbelklik/.test(d.getElementById('vegen-open-dLabel').textContent));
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
    const namen = () => [...new Set([...d.querySelectorAll('#doenLijst .actierij[data-id]')].map((r) => r.querySelector('.nm').firstChild.textContent))].sort().join();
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
     standaard Op datum / A–Z en Per lijst / Eén lijst. */
  if (deel('5zD8 filterknoppen: dubbeltik en vasthouden instelbaar (7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    d.getElementById('tab-instellingen').click(); await stil(30);
    const tekst = (x) => d.querySelector('#filtergebaar-' + x + ' span').textContent;
    const regels = (x) => [...d.querySelectorAll('#filtergebaar-' + x + ' > span > span')].map((s) => s.textContent).join('|');
    controle('Vegen › Filterknoppen: Dubbeltik Op datum / A–Z, Vasthouden Per lijst / Eén lijst (zoals het was)', tekst('d') === 'Op datum /A–Z' && tekst('h') === 'Per lijst /Eén lijst', [tekst('d'), tekst('h')]);
    controle('in het keuzeveld het deel na / op een eigen regel (7 dec)', regels('d') === 'Op datum /|A–Z' && regels('h') === 'Per lijst /|Eén lijst' && d.getElementById('filtergebaar-d').classList.contains('twee'), [regels('d'), regels('h')]);
    d.getElementById('filtergebaar-d').click(); await stil(20);
    const ops = [...d.querySelectorAll('#keuze .optie')].map((o) => o.textContent.trim());
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === 'Per lijst / Eén lijst').click(); await stil(30);
    controle('keuzes: Op datum / A–Z, Per lijst / Eén lijst, Licht / donker, Niets; bewaard', ops.join() === 'Op datum / A–Z,Per lijst / Eén lijst,Licht / donker,Niets' && JSON.stringify(await w.__doen.kvGet('filterGebaar')) === JSON.stringify({ d: 'indeling', h: 'indeling' }), ops);
    d.getElementById('tab-doen').click(); await stil(30); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(20);
    const voor = w.__doen.platLijst, sd = w.__doen.sorteerDatum;
    const f = () => d.querySelector('#doenFilters .filter[aria-pressed="true"]');
    f().click(); await slaap(40); f().click(); await stil(30);
    controle('dubbeltik op het gekozen filter: nu Per lijst / Eén lijst, de sortering blijft', w.__doen.platLijst !== voor && w.__doen.sorteerDatum === sd);
    await zetKeuze(w, 'filterGebaar', { d: 'niets', h: 'indeling' });
    const p2 = w.__doen.platLijst; f().click(); await slaap(40); f().click(); await stil(30);
    controle('Niets: dubbeltikken doet niets', w.__doen.platLijst === p2 && w.__doen.sorteerDatum === sd);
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
    await typ('@Werk Ka'); await toets('Tab');
    controle('@Werk Ka + Tab: de bovenste lijst (@Werk Kantoor )', vak.value === '@Werk Kantoor ', vak.value);
    /* Spatie (8 dec): vult alleen aan bij precies één keuze; anders een gewone spatie. */
    { const spatie = async () => { const e = new w.InputEvent('beforeinput', { data: ' ', inputType: 'insertText', bubbles: true, cancelable: true }); vak.setSelectionRange(vak.value.length, vak.value.length); vak.dispatchEvent(e); if (!e.defaultPrevented) { vak.value += ' '; vak.dispatchEvent(new w.Event('input')); } await stil(60); return e.defaultPrevented; };
      await typ('@We'); const a1 = await spatie();
      controle('@We + spatie (één keuze): aangevuld tot @Werk ', a1 && vak.value === '@Werk ', vak.value);
      await typ('@Werk Ka'); const a2 = await spatie();
      controle('@Werk Ka + spatie (één lijst): @Werk Kantoor ', a2 && vak.value === '@Werk Kantoor ', vak.value);
      await typ('@'); const n = tl.querySelectorAll('.atoptie').length; const a3 = await spatie();
      controle('@ + spatie met meer keuzes: een gewone spatie', n > 1 && !a3 && vak.value === '@ ', [n, vak.value]);
      await typ('Melk'); const a4 = await spatie();
      controle('gewone tekst + spatie: niets bijzonders', !a4 && vak.value === 'Melk ', vak.value); }
    await typ('@Werk Kantoor Printer bijvullen'); await toets('Enter'); await rust(300);
    const nieuw = [...w.__doen.modelVan(werk).items.values()].find((r) => r.naam === 'Printer bijvullen');
    { const rij = d.querySelector('#doenLijst [data-blok="nieuw"] .actierij[data-id="' + (nieuw && nieuw.id) + '"]');
      controle('Enter zonder treffer: toegevoegd in Werk, lijst Kantoor; je springt ernaartoe (Werk, blok Nieuw, de regel licht op; 7 dec); het vak leeg; geen melding', !!nieuw && nieuw.lijst === 'lk001' && w.__doen.gekozen === werk && !!rij && rij.classList.contains('oplicht') && vak.value === '' && tl.hidden && !/staat in Werk/.test(d.getElementById('meldingen').textContent), [nieuw && nieuw.lijst, w.__doen.gekozen === werk, !!rij, vak.value]); }
    w.eval("kiesMap('" + huis + "')"); await stil(60);
    await typ('=Tuin Snoeien'); await toets('Enter'); await rust(300);
    { const sn = [...w.__doen.modelVan(huis).items.values()].find((r) => r.naam === 'Snoeien'), rij = sn && d.querySelector('#doenLijst .actierij[data-id="' + sn.id + '"]');
      controle('=Tuin Snoeien + Enter: in deze map in Tuin, en je springt ernaartoe', !!sn && sn.lijst === 'lt001' && w.__doen.gekozen === huis && !!rij && rij.classList.contains('oplicht') && vak.value === '', [!!sn, !!rij, vak.value]); }
    const opties = () => (tl.hidden ? '' : [...tl.querySelectorAll('.atoptie .nm')].map((x) => x.textContent).join());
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
    controle('/= + Tab: wordt @Werk Kantoor ', vak.value === '@Werk Kantoor ', vak.value);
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
      await typ('@Huis ke'); const b3 = await spatie();
      controle('@Huis ke + spatie met Kelderkast en Keldertrap: tot @Huis Kelder, zonder spatie (verder typen)', b3 && vak.value === '@Huis Kelder', vak.value);
      const b4 = await spatie();
      controle('nog een spatie, niets meer te winnen: een gewone spatie', !b4 && vak.value === '@Huis Kelder ', vak.value);
      await typ('@Huis Kelderk'); const b5 = await spatie();
      controle('@Huis Kelderk + spatie: één lijst past: @Huis Kelderkast ', b5 && vak.value === '@Huis Kelderkast ', vak.value);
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
    w.eval("actieHeropenen(zoekItem('iw001'), true)"); await stil(120);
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
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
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
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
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
    const aan = kn().getAttribute('aria-pressed') === 'true' && w.__doen.bewerkGewijzigd() && !rec('iw002').uitgesteld;
    kn().click(); await stil(20);
    controle('de zandloper zet het aan (een wijziging, nog niets bewaard) en weer uit', aan && kn().getAttribute('aria-pressed') === 'false' && !w.__doen.bewerkGewijzigd());
    kn().click(); d.getElementById('actieOpslaan').click(); await stil(120);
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
    d.getElementById('actieOpslaan').click(); await stil(120);
    controle('Opslaan: de dag bewaard; een vastgezet item staat in Wacht en niet meer in Vastgezet', rec('iw001').uitgesteld === over(5) && blokVan('iw001') === 'uitgesteld' && d.querySelectorAll('#doenLijst .actierij[data-id="iw001"]').length === 1, blokVan('iw001'));
    w.__doen.actieOpenen('iw001'); await stil(60);
    wd().value = ''; wd().dispatchEvent(new w.Event('change')); await stil(20);
    const zonderDag = kn().getAttribute('aria-pressed') === 'true' && w.eval('bewerkStand.uitgesteld') === '1';
    kn().click(); d.getElementById('actieOpslaan').click(); await stil(120);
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
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dag = (n) => w.eval('verschuif(' + JSON.stringify(vandaag) + ', ' + n + ', "dag")'), week = w.eval('weekVan(' + JSON.stringify(vandaag) + ')');
    const zondag = w.eval('periodeGrenzen(' + JSON.stringify(week) + ').eind') === vandaag;
    w.__doen.handelen(w.__doen.metDoel([['id1', 'Eergisteren', dag(-2)], ['id2', 'Gisteren', dag(-1)], ['id3', 'Vandaag', vandaag], ['id4', 'Morgen', dag(1)], ['id5', 'Overdrie', dag(3)], ['id6', 'Dezeweek', week], ['id7', 'Zonder', '']].map(([id, naam, datum]) => ({ actie: 'nieuw', soort: 'item', id, velden: datum ? { naam, datum } : { naam } })), huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(60); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(80);
    const rij = (id) => d.querySelector('#scherm-doen .actierij[data-id="' + id + '"]'), wn = (id) => rij(id).querySelector('.wanneer');
    const vorm = (id) => { const p = wn(id).querySelector('.pasblok'); return [...p.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : '<' + n.className + ':' + n.textContent + '>')).join(''); };
    controle('te laat: het aantal dagen vet (het eerste woord), de datum erachter gewone tekst', /^<dw:−2d> · \S+ \d+ \S+$/.test(vorm('id1')) && wn('id1').classList.contains('laat'), vorm('id1'));
    controle('gisteren: het woord vet', /^<dw:gisteren> · \S+ \d+ \S+$/.test(vorm('id2')) && wn('id2').classList.contains('laat'), vorm('id2'));
    controle('vandaag: het woord vet, met het icoon van Events (stip in een ring, in de kleur van de regel) en de regel met een lijntje', /^<dw:vandaag> · \S+ \d+ \S+$/.test(vorm('id3')) && wn('id3').classList.contains('vandaag') && rij('id3').classList.contains('opvandaag') && wn('id3').querySelectorAll('.wicoon circle').length === 2 && wn('id3').querySelector('.wicoon svg').getAttribute('stroke') === 'currentColor', vorm('id3') + ' ' + rij('id3').className);
    controle('morgen: het woord vet; geen lijntje, het gewone kalendericoon', /^<dw:morgen> · \S+ \d+ \S+$/.test(vorm('id4')) && !rij('id4').classList.contains('opvandaag') && wn('id4').querySelectorAll('.wicoon circle').length === 0, vorm('id4'));
    controle('later: geen nadruk', /^\+3d · \S+ \d+ \S+$/.test(vorm('id5')) && !wn('id5').querySelector('.dw') && !rij('id5').classList.contains('opvandaag'), vorm('id5'));
    controle('deze week: alleen op zijn laatste dag (zondag) de hele periode vet met icoon en lijntje, anders gewoon', zondag ? /^<dw:[^>]+>$/.test(vorm('id6')) && rij('id6').classList.contains('opvandaag') : !wn('id6').querySelector('.dw') && !rij('id6').classList.contains('opvandaag'), vorm('id6') + ' zondag=' + zondag);
    { const e = w.eval('(() => { const e = wanneerRegel({ open: true, herhaal: "", datum: "2026-W50" }, "2026-12-13", ""); const p = e.querySelector(".pasblok"); return e.className + "|" + [...p.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : "<" + n.textContent + ">")).join("") + "|" + e.querySelectorAll(".wicoon circle").length; })()');
      controle('een week op zijn zondag: de periode zelf vet (er staat geen woord vandaag), met het icoon van vandaag', e === 'wanneer vandaag|<7–13 dec>|2', e); }
    const css = [...d.querySelectorAll('style')].map((x) => x.textContent).join('');
    controle('opmaak: de nadruk is vet; te laat rood en vandaag groen alleen op het woord (en het icoon); de regel zelf heeft geen eigen kleur meer; het lijntje is 2 px groen', /\.wanneer \.dw\{font-weight:700\}/.test(css) && /\.actierij \.wanneer\.laat \.dw\{color:var\(--laat-tekst\)\}/.test(css) && /\.actierij \.wanneer\.vandaag \.dw,\.actierij \.wanneer\.vandaag \.wicoon\{color:var\(--vandaag\)\}/.test(css) && !/\.wanneer\.laat\{color/.test(css) && !/\.wanneer\.vandaag \.pasblok\{color/.test(css) && /\.actierij\.opvandaag\{box-shadow:inset 2px 0 0 var\(--vandaag\)\}/.test(css));
    w.close();
  }
  /* 5zEK. Filter op vandaag (13 dec): nog een tik op Nu toont alleen te laat en vandaag (de knop wordt de stip in de
     ring en telt alleen dat), nog een tik de hele week; het teken . in het zoekvak doet hetzelfde, met de regel Vandaag in
     het menu van het vergrootglas; met . voeg je niets toe. */
  if (deel('5zEK filter op vandaag: nog een tik op Nu en het teken punt (13 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    /* Op zondag is "deze week" hetzelfde als "vandaag": de klok van het venster gaat daarom (na het aanmaken van de map)
       naar de eerstvolgende woensdag. */
    { const E = w.Date, voor = ((3 - new Date().getDay() + 7) % 7) * 864e5; if (voor) { class D extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + voor); } static now() { return E.now() + voor; } } w.Date = D; } }
    const huis = w.__doen.gekozen, vandaag = w.eval('datumTekst(new Date())'), dag = (n) => w.eval('verschuif(' + JSON.stringify(vandaag) + ', ' + n + ', "dag")');
    const zondag = w.eval('zondagVan(' + JSON.stringify(vandaag) + ')'), inWeek = zondag !== vandaag;
    controle('de proef draait op een woensdag (zondag is niet vandaag)', inWeek && w.eval('new Date().getDay()') === 3, vandaag); // morgen valt alleen nog in deze week als het vandaag geen zondag is
    w.__doen.handelen(w.__doen.metDoel([['iv1', 'Telaat', dag(-3)], ['iv2', 'Vandaag', vandaag], ['iv3', 'Zondag', zondag], ['iv4', 'Volgendeweek', dag(8)], ['iv5', 'Zonder', '']].map(([id, naam, datum]) => ({ actie: 'nieuw', soort: 'item', id, velden: datum ? { naam, datum } : { naam } })), huis)); await stil(80);
    w.eval('filterGebaar.d = "niets"'); // de dubbeltik (sorteren) staat hier uit: het gaat om de enkele tik
    d.getElementById('tab-doen').click(); await stil(60);
    const knop = (i) => [...d.querySelectorAll('#doenFilters .filter:not(.aanuit)')][i], namen = () => [...d.querySelectorAll('#scherm-doen .actierij .nm')].map((x) => x.textContent).sort().join();
    const week = inWeek ? 'Telaat,Vandaag,Zondag' : 'Telaat,Vandaag,Zondag'; // op zondag is Zondag ook vandaag
    knop(1).click(); await stil(80);
    controle('een tik op Nu: te laat en deze week, het kalendericoon, "Nu, 3"', namen() === week && knop(1).getAttribute('aria-label') === 'Nu, 3' && !knop(1).dataset.dag && knop(1).querySelectorAll('circle').length === 0 && !w.__doen.lijstenStand.vandaag, namen() + ' ' + knop(1).getAttribute('aria-label'));
    knop(1).click(); await stil(80);
    const alleenDag = inWeek ? 'Telaat,Vandaag' : 'Telaat,Vandaag,Zondag', tal = inWeek ? 2 : 3;
    controle('nog een tik op Nu: alleen te laat en vandaag; de knop is de stip in de ring, heet Vandaag en telt alleen dat; de hint zegt wat hij toont', namen() === alleenDag && knop(1).getAttribute('aria-label') === 'Vandaag, ' + tal && knop(1).dataset.dag === '1' && knop(1).querySelectorAll('circle').length === 2 && knop(1).getAttribute('aria-pressed') === 'true' && knop(1).dataset.uitleg === 'Vandaag: te laat en vandaag' && knop(1).querySelector('.n').textContent === String(tal), namen() + ' ' + knop(1).getAttribute('aria-label'));
    knop(1).click(); await stil(80);
    controle('nog een tik: weer de hele week', namen() === week && knop(1).getAttribute('aria-label') === 'Nu, 3' && !knop(1).dataset.dag, namen());
    knop(1).click(); await stil(60); knop(0).click(); await stil(60);
    controle('een ander filter kiezen zet vandaag uit: Alles toont alles', namen() === 'Telaat,Vandaag,Volgendeweek,Zondag,Zonder' && !w.__doen.lijstenStand.vandaag, namen());
    knop(1).click(); await stil(60);
    controle('en terug op Nu staat de hele week er weer (vandaag blijft niet hangen)', namen() === week && !knop(1).dataset.dag, namen());
    knop(2).click(); await stil(60); knop(2).click(); await stil(60);
    controle('een tweede tik op een ander filter (Later) wisselt niets', namen() === 'Volgendeweek' && !w.__doen.lijstenStand.vandaag, namen());
    /* Alt+6 is de knop Nu: nog een keer is dus ook vandaag. */
    knop(0).click(); await stil(60);
    const alt6 = async () => { d.dispatchEvent(new w.KeyboardEvent('keydown', { key: '6', code: 'Digit6', altKey: true, bubbles: true, cancelable: true })); await stil(80); };
    await alt6(); const eenKeer = namen(), nogWeek = !w.__doen.lijstenStand.vandaag; await alt6();
    controle('Alt+6 kiest Nu, nog een keer Alt+6 is vandaag', eenKeer === week && nogWeek && namen() === alleenDag && w.__doen.lijstenStand.vandaag === true && knop(1).dataset.dag === '1', eenKeer + ' / ' + namen() + ' ' + w.__doen.lijstenStand.vandaag);
    /* Rechtermuisknop op de knop Nu (met een muis): bovenaan de wissel naar alleen vandaag. */
    w.eval('metMuis = () => true'); knop(1).click(); await stil(60);
    const rechts = async () => { knop(1).dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 100, clientY: 60 })); await stil(40); return [...d.querySelectorAll('.rijmenu button')].map((b) => b.textContent); };
    const r1 = await rechts(); [...d.querySelectorAll('.rijmenu button')][0].click(); await stil(80);
    const r2 = await rechts(); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(40);
    controle('het menu van de knop Nu: bovenaan "Alleen vandaag"; gekozen: het filter staat op vandaag en het menu zegt "Hele week"', r1[0] === 'Alleen vandaag' && namen() === alleenDag && w.__doen.lijstenStand.vandaag === true && r2[0] === 'Hele week', r1.join() + ' / ' + r2.join());
    /* Alleen morgen (13 dec): alleen in dit menu. Los van de week: ook als morgen in de volgende week valt. */
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iv6', velden: { naam: 'Morgen', datum: dag(1) } }], huis)); await stil(80);
    const kies = async (naam) => { await rechts(); [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent === naam).click(); await stil(80); };
    controle('het menu op vandaag: Hele week en Alleen morgen (niet Alleen vandaag); het menu op de week: Alleen vandaag en Alleen morgen', r2.slice(0, 2).join() === 'Hele week,Alleen morgen' && r1.slice(0, 2).join() === 'Alleen vandaag,Alleen morgen', r1.join() + ' / ' + r2.join());
    await kies('Alleen morgen');
    controle('Alleen morgen: alleen wat morgen speelt; de knop heet Morgen en telt 1', namen() === 'Morgen' && w.__doen.lijstenStand.vandaag === 'morgen' && knop(1).dataset.dag === 'morgen' && knop(1).getAttribute('aria-label') === 'Morgen, 1' && knop(1).getAttribute('aria-pressed') === 'true', namen() + ' ' + knop(1).getAttribute('aria-label'));
    const r3 = await rechts(); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(40);
    controle('het menu op morgen: Hele week en Alleen vandaag', r3.slice(0, 2).join() === 'Hele week,Alleen vandaag', r3.join());
    knop(1).click(); await stil(80);
    controle('nog een tik op de knop: weer de hele week', w.__doen.lijstenStand.vandaag === false && !knop(1).dataset.dag, String(w.__doen.lijstenStand.vandaag));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'weg', soort: 'item', id: 'iv6' }], huis)); await stil(80);
    w.eval('metMuis = () => false');
    /* De dubbeltik (het gebaar, hier sorteren) op Nu: de wissel van de eerste tik wordt teruggezet. */
    w.eval('filterGebaar.d = "sort"'); await slaap(450); knop(1).click(); await stil(60); if (w.__doen.lijstenStand.vandaag) { await slaap(450); knop(1).click(); await stil(60); }
    await slaap(450); { const s0 = w.eval('sorteerDatum'); knop(1).click(); await stil(10); knop(1).click(); await stil(80);
      controle('dubbeltik op Nu: het gebaar (sorteren wisselt), en het filter blijft de hele week', w.eval('sorteerDatum') === !s0 && !w.__doen.lijstenStand.vandaag && namen() === week, [w.eval('sorteerDatum'), w.__doen.lijstenStand.vandaag, namen()].join(' ')); }
    w.eval('filterGebaar.d = "niets"'); await slaap(450);
    /* Tijdens zoeken geldt de wissel niet: een tik op Nu zoekt dan in de hele week. */
    knop(1).click(); await stil(60); { const vak0 = d.getElementById('doenTekst'); vak0.focus(); vak0.value = 'zon'; vak0.dispatchEvent(new w.Event('input')); await stil(120);
      const overal = namen(); knop(1).dispatchEvent(new w.MouseEvent('mousedown', { bubbles: true, cancelable: true })); knop(1).click(); await stil(100);
      controle('zoeken met vandaag aan: "zon" vindt Zondag en Zonder; een tik op Nu zoekt in de hele week (Zondag), niet alleen in vandaag', w.__doen.lijstenStand.vandaag === true && overal === 'Zonder,Zondag'.split(',').sort().join() && namen() === 'Zondag', overal + ' / ' + namen());
      vak0.value = ''; vak0.dispatchEvent(new w.Event('input')); vak0.blur(); await stil(120); }
    /* Het teken . in het zoekvak. */
    knop(0).click(); await stil(60);
    const vak = d.getElementById('doenTekst'), typ = async (x) => { vak.focus(); vak.value = x; vak.dispatchEvent(new w.Event('input')); await stil(120); };
    await typ('.');
    controle('het teken . in het zoekvak: alleen te laat en vandaag (in Alles)', namen() === alleenDag, namen());
    { const st = w.__doen.lijstenStand, nu = () => d.querySelector('#doenFilters .filter[data-filter="nu"]'), groen = (b) => /47, ?125, ?50|2F7D32/i.test(b.style.background);
      controle('. in het vak: Nu licht op (de stip in de ring, een kader), Alles blijft gekozen; de eigen stand van Nu blijft de week (13 dec)', vak.value === '.' && nu().classList.contains('licht') && nu().querySelectorAll('circle').length === 2 && nu().getAttribute('aria-pressed') === 'false' && st.filter === 'alles' && st.vandaag === false, vak.value + ' ' + nu().className + ' ' + st.filter);
      await typ('');
      controle('vak leeg: Nu toont weer de week (geen kader, geen stip)', !nu().classList.contains('licht') && nu().querySelectorAll('circle').length === 0, nu().className);
      st.filter = 'nu'; st.vandaag = true; w.__doen.tekenLijsten(); await stil(60);
      controle('Nu op vandaag (de knop zelf): groen gevuld, niet oranje', nu().getAttribute('aria-pressed') === 'true' && groen(nu()) && !nu().classList.contains('licht'), nu().style.background);
      st.vandaag = false; w.__doen.tekenLijsten(); await stil(60); await typ('.');
      controle('Nu gekozen (de week) met . in het vak: groen gevuld met de stip', groen(nu()) && nu().querySelectorAll('circle').length === 2, nu().style.background);
      st.filter = 'alles'; w.__doen.tekenLijsten(); await stil(60); }
    await typ('. tel');
    controle('. met tekst: binnen vandaag gezocht', namen() === 'Telaat', namen());
    await typ('.!');
    controle('. met !: te combineren (hier niets belangrijks: Niets gevonden)', namen() === '' && /Niets gevonden/.test(d.getElementById('doenLijst').textContent), namen());
    await typ('. erbij'); const voor = w.__doen.acties.length; d.getElementById('doenPlus').click(); await stil(80);
    controle('met . voeg je niets toe (zoals & en >)', w.__doen.acties.length === voor);
    await typ(''); vak.blur(); await stil(60);
    d.getElementById('doenLinks').click(); await stil(60);
    const mi = [...d.querySelectorAll('#tagLijst .menuiconen .menuicoon')];
    controle('het menu van het vergrootglas: Vandaag in de rij iconen (na Herhaal, voor de tag), met de stip in de ring', mi.map((b) => b.dataset.menu).join('') === '^!-&.#' && mi[4].querySelector('.nm').textContent === 'Vandaag' && mi[4].querySelectorAll('circle').length === 2, mi.map((b) => b.dataset.menu).join(''));
    mi[4].click(); await stil(120);
    controle('de keuze zet de punt in het vak en filtert', vak.value === '.' && namen() === alleenDag, vak.value + ' ' + namen());
    w.close();
  }
};
