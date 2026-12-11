'use strict';
/* DOM-tests: bewerkscherm en leesvenster. Draaien via doen-dom.cjs (DEEL=<nummer of woord> werkt zoals altijd). */
const { html, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, kiesMapNaam, J, R, FORMAAT, zetKeuze } = require('./hulp-dom.cjs');

module.exports = async () => {


  /* 5zBY. Een eigen melding per oorzaak (review 5 dec, punt 11): lege naam, te lange zoekwoorden, adres zonder https. */
  if (deel('5zBY bewerkscherm: melding bij lege naam en te lange zoekwoorden (5 dec)')) {
    const od = onedrive('actie;Fiets kopen\n');
    const w = await start(od); await rust(800); const d = w.document;
    w.__doen.actieOpenen(w.__doen.acties[0].id); await stil(30);
    const typ = (id, t) => { const el = d.getElementById(id); el.value = t; el.dispatchEvent(new w.Event('input')); };
    const tekst = () => [...d.querySelectorAll('.melding')].map((m) => m.textContent).join(' / ');
    typ('actieNaam', '   '); d.getElementById('actieOpslaan').click(); await stil(30);
    controle('lege naam: melding "Geef een naam." en de cursor in het naamveld; niet opgeslagen', /Geef een naam\./.test(tekst()) && d.activeElement === d.getElementById('actieNaam') && !d.getElementById('actieScherm').hidden);
    typ('actieNaam', 'Fiets kopen'); typ('actieLink', 'woord '.repeat(40)); d.getElementById('actieOpslaan').click(); await stil(30);
    controle('zoekwoorden langer dan 200 tekens: "Zoekwoorden hooguit 200 tekens.", niet de https-melding', /Zoekwoorden hooguit 200 tekens\./.test(tekst()) && !/zijn toegestaan/.test(tekst()) && !d.getElementById('actieScherm').hidden, [...d.querySelectorAll('.melding')].map((m) => m.textContent).join(' / ') + ' | ' + d.getElementById('actieLink').value.length);
    typ('actieLink', 'http://www.voorbeeld.nl/fiets'); d.getElementById('actieOpslaan').click(); await stil(30);
    controle('adres zonder https: de https-melding', /Alleen links met https:\/\/ zijn toegestaan\./.test(tekst()) && !d.getElementById('actieScherm').hidden);
    controle('linkFout: ook voor map en lijst (zelfde regel)', w.eval("linkFout('x'.repeat(201))") === 'Zoekwoorden hooguit 200 tekens.' && Array.isArray(w.eval("linkFout('http://a.nl')")));
    w.close();
  }
  if (deel('5zAF linkteken opent het leesvenster (6 dec; was de link)')) {
    const od = onedrive('actie;Fiets kopen;link=https://www.voorbeeld.nl/fiets\nactie;Bank\n');
    const w = await start(od); await rust(800); const d = w.document;
    const open = []; w.open = (u, doel, f) => { open.push(u + '|' + doel + '|' + f); return null; };
    d.getElementById('tab-doen').click(); await stil(30);
    const rij = (n) => [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').firstChild.textContent === n);
    await zetKeuze(w, 'linkOpent', 'lezen'); // Instellingen › Lijsten › Linkteken: Leesvenster (sinds 7 dec standaard Uit)
    rij('Fiets kopen').querySelector('.heeftlink').click(); await stil(30);
    /* 6 dec: het linkteken opent nooit meer de link zelf (te vaak per ongeluk), maar het leesvenster; daar staat de link. */
    const lv = d.getElementById('keuze');
    controle('lijst: tik op het linkteken opent het leesvenster (met de link), niet de link en niet het bewerkscherm', open.length === 0 && !!lv && !!lv.querySelector('.leesnaam') && lv.querySelector('.leesnaam').textContent === 'Fiets kopen' && !!lv.querySelector('.link') && d.getElementById('actieScherm').hidden, open.join());
    lv.querySelector('.link').click(); await stil(20);
    controle('in het leesvenster opent de link (nieuw tabblad, noopener)', open.join() === 'https://www.voorbeeld.nl/fiets|_blank|noopener,noreferrer', open.join());
    w.__doen.sluitKeuze(); open.length = 0; await stil(20);
    rij('Fiets kopen').querySelector('.tekstknop').click(); await stil(30);
    const knop = d.getElementById('actieLinkOpen');
    controle('tik op de naam: het bewerkscherm; het linkicoon is een knop "Link kopiëren" (8 dec; was openen)', !d.getElementById('actieScherm').hidden && !!knop && knop.tagName === 'BUTTON' && knop.getAttribute('aria-label') === 'Link kopiëren' && !knop.disabled);
    const klem = []; Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { klem.push(t); return Promise.resolve(); } } });
    knop.click(); await stil(30);
    controle('bewerkscherm: het linkicoon kopieert de link (opent niets); melding "Link gekopieerd." in de blauwe tint', open.length === 0 && klem.join() === 'https://www.voorbeeld.nl/fiets' && d.getElementById('m-klembord').textContent.includes('Link gekopieerd.') && d.getElementById('m-klembord').classList.contains('info'), klem.join() + open.join(' '));
    const v = d.getElementById('actieLink'); v.value = ''; v.dispatchEvent(new w.Event('input')); await stil(10);
    controle('leeg veld: het icoon doet niets (uit)', knop.disabled);
    v.value = 'lamp e27'; v.dispatchEvent(new w.Event('input')); await stil(10); knop.click(); await stil(10);
    controle('zoekwoorden: het icoon kopieert wat er staat', !knop.disabled && klem[klem.length - 1] === 'lamp e27' && open.length === 0, klem.join('|'));
    d.getElementById('actieDicht').click(); await stil(30);
    if (d.getElementById('keuze')) { [...d.querySelectorAll('#keuze .knop')][0].click(); await stil(30); }
    /* Het bewerkscherm van een map (1 dec): het linkveld zoals bij een actie. */
    const mid = (() => { w.__doen.handelen([{ actie: 'nieuw', soort: 'map', b: '', id: 'cl001', velden: { naam: 'Club', link: 'https://www.voorbeeld.nl/club' } }]); return 'cl001'; })(); await stil(30);
    w.__doen.mapBewerken(mid); await stil(30);
    const mk = d.getElementById('mapLinkOpen');
    mk.click(); await stil(20);
    controle('map bewerken: geen label Link erboven; het linkicoon is een knop die de link kopieert', !!mk && mk.tagName === 'BUTTON' && !mk.disabled && d.querySelector('label[for="mapLink"]').classList.contains('vh') && klem[klem.length - 1] === 'https://www.voorbeeld.nl/club', klem.join('|'));
    const ml = d.getElementById('mapLink'); ml.value = ''; ml.dispatchEvent(new w.Event('input')); await stil(10);
    controle('map bewerken, leeg linkveld: het icoon uit', mk.disabled);
    w.close();
  }

  if (deel('5zAK bewerkscherm in een andere map toont na opslaan de nieuwe waarde (2 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.__doen.gekozen; };
    const club = await maak('Club'); const huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l9001', velden: { naam: 'Bestuur' } }, { actie: 'nieuw', soort: 'item', id: 'i9001', velden: { naam: 'Oud', lijst: 'l9001' } }], club)); await rust(2600);
    (w.__doen.toonScherm('mappen'), w.__doen.mapOpenen(club)); await stil(40); w.__doen.lijstOpenen('l9001'); await stil(40);
    const rij = () => d.querySelector('#mapScherm .zoekrij[data-id="i9001"]');
    rij().querySelector('.tekstknop').click(); await stil(40);
    controle('andere map dan gekozen: het bewerkscherm opent met de naam', w.__doen.gekozen === huis && d.getElementById('actieNaam').value === 'Oud');
    d.getElementById('actieNaam').value = 'Nieuw'; d.getElementById('actieNaam').dispatchEvent(new w.Event('input')); d.getElementById('actieOpslaan').click(); await stil(40);
    rij().querySelector('.tekstknop').click(); await stil(40);
    controle('na opslaan opnieuw openen: de nieuwe naam, ook in het bewerkscherm (niet de oude uit het geheugen)', rij().querySelector('.nm').textContent === 'Nieuw' && d.getElementById('actieNaam').value === 'Nieuw', d.getElementById('actieNaam').value);
    d.getElementById('actieDicht').click(); await stil(30);
    w.close();
  }

  /* 5z1f. Escape (laptop): sluit een paneel of editor zoals het kruisje; met wijzigingen eerst de vraag (review punt 9). */
  if (deel('5z1f escape sluit paneel en editor')) {
    const odE = onedrive('actie;Schilder bellen;notitie=Halfvol\n');
    const wE = await start(odE); await rust(800); const dE = wE.document;
    const esc = async () => { dE.dispatchEvent(new wE.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await stil(80); };
    wE.eval("{ const a = acties.find((x) => x.naam === 'Schilder bellen'); notitiePaneel(a, actieVol(a)); }"); await stil(20);
    await esc();
    controle('Escape sluit een paneel', !dE.getElementById('keuze'));
    const id = wE.__doen.acties.find((a) => a.naam === 'Schilder bellen').id;
    wE.__doen.actieOpenen(id); await stil(30);
    await esc();
    controle('Escape sluit de editor zonder wijzigingen', dE.getElementById('actieScherm').hidden);
    wE.__doen.actieOpenen(id); await stil(30);
    const nm = dE.getElementById('actieNaam'); nm.value = 'Schilder mailen'; nm.dispatchEvent(new wE.Event('input'));
    await esc();
    controle('Escape met wijzigingen: eerst de vraag', !dE.getElementById('actieScherm').hidden && !!dE.getElementById('keuze') && /Wijzigingen opslaan\?/.test(dE.getElementById('keuze').getAttribute('aria-label')));
    wE.close();
  }

  if (deel('5s 023: editor van iets dat intussen weg is (K12); bestaand toevoegen licht op (K15')) {
    const odK = onedrive('actie;Kaars kopen\nactie;Huur;datum=2026-01-31;herhaal=maand\n');
    const wK = await start(odK);
    await rust(800);
    const dK = wK.document;
    dK.getElementById('tab-doen').click(); await stil(30);
    const kid = wK.__doen.acties.find((a) => a.naam === 'Kaars kopen').id;
    wK.__doen.actieOpenen(kid); await stil(30);
    dK.getElementById('actieNotitie').value = 'wit'; dK.getElementById('actieNotitie').dispatchEvent(new wK.Event('input'));
    wK.__doen.handelen([{ actie: 'weg', soort: 'item', id: kid }]); await stil(50);
    const m = dK.getElementById('m-weg-' + kid);
    controle('editor: intussen verwijderd = melding met Terugzetten, niet stil (K12)', dK.getElementById('actieScherm').hidden && !!m && /Kaars kopen is intussen verwijderd/.test(m.textContent));
    [...m.querySelectorAll('button')].find((b) => /Terugzetten/.test(b.textContent)).click(); await stil(50);
    controle('terugzetten met mijn wijzigingen: actie terug, met de nieuwe notitie', (wK.__doen.acties.find((a) => a.naam === 'Kaars kopen') || {}).notitie === 'wit');
    dK.getElementById('doenTekst').value = 'kaars KOPEN'; dK.getElementById('doenTekst').dispatchEvent(new wK.Event('input'));
    dK.defaultView.__doen.actieToevoegen(); await stil(30);
    const rij = dK.querySelector('#doenLijst .actierij[data-id="' + kid + '"]');
    controle('toevoegen van iets dat er al staat: de regel licht op (K15)', !!rij && rij.classList.contains('oplicht'));
    /* K5 */
    dK.getElementById('tab-doen').click(); await stil(30);
    wK.eval("actieAfvinken(actieLijst(centraalModel).find((a) => a.naam === 'Huur'))"); await stil(30);
    const huur = wK.eval("JSON.stringify((({ datum, maanddag }) => ({ datum, maanddag }))(actieLijst(centraalModel).find((a) => a.naam === 'Huur')))");
    controle('maandelijks afvinken: datum verschuift, dag 31 onthouden waar de maand korter is (K5)', /"maanddag":(0|31)/.test(huur) && (/"maanddag":31/.test(huur) ? !/-31"/.test(huur) : /-31"/.test(huur)), huur);
  }
  /* 5w. 024: hernoemen naar een naam met # vooraan wordt geweigerd (net als toevoegen). */
  if (deel('5w 024: hernoemen naar een naam met # vooraan wordt geweigerd (net als toevoegen).')) {
    const odH = onedrive('actie;Kaars kopen\n');
    const wH = await start(odH);
    await rust(800);
    const dH = wH.document;
    wH.__doen.actieOpenen(wH.__doen.acties[0].id); await stil(30);
    dH.getElementById('actieNaam').value = '#kerst'; dH.getElementById('actieNaam').dispatchEvent(new wH.Event('input'));
    dH.getElementById('actieOpslaan').click(); await stil(30);
    controle('hernoemen naar #… geweigerd: melding, editor blijft open', !dH.getElementById('actieScherm').hidden && /niet met # beginnen/.test((dH.getElementById('m-fout') || {}).textContent || '') && wH.__doen.acties[0].naam === 'Kaars kopen');
  }

  /* 5z82. Notitie: regel bovenaan en onderaan (als thuis 5z77), plus de datum bovenaan (29 nov). */
  if (deel('5z82 notitie: datum bovenaan, regel bovenaan en onderaan (29 nov)')) {
    const odR = onedrive('actie;Bellen;notitie=nummer\nactie;Kasten;notitie=#zolder\n');
    const wR = await start(odR); await rust(1500); const dR = wR.document;
    const knop = (doel, n) => doel.querySelector('.notknop[aria-label="' + n + '"]');
    const id = (n) => wR.__doen.acties.find((a) => a.naam === n).id;
    wR.__doen.actieOpenen(id('Bellen')); await stil(30);
    const sch = dR.getElementById('actieScherm'), va = dR.getElementById('actieNotitie');
    controle('actie: twee notitieknoppen in de kop, na de wisselknop (10 dec: log en tag; regel boven en onder zijn weg), alleen iconen met een label; geen label Notitie (1 dec)', [...sch.querySelectorAll('.wdkop .notknop')].map((b) => b.getAttribute('aria-label') + (b.textContent.trim() ? '!' : '')).join() === 'Datum bovenaan,Tag'
      && sch.querySelector('.wdkop .notknoppen').previousElementSibling.id === 'actieOmzetten' && !dR.getElementById('actieLees') && !sch.querySelector('label[for="actieNotitie"]') && !sch.querySelector('.notkop'));
    const pd = new wR.MouseEvent('mousedown', { bubbles: true, cancelable: true }); knop(sch, 'Datum bovenaan').dispatchEvent(pd);
    controle('de knoppen nemen de focus niet over (mousedown tegengehouden)', pd.defaultPrevented);
    const dk = wR.eval('datumKort(new Date())');
    knop(sch, 'Datum bovenaan').click(); await stil(20);
    controle('datum: een nieuwe eerste regel "dd-mm ", cursor erachter, de focus in de notitie; dat telt als wijziging', /^\d\d-\d\d $/.test(dk) && va.value === dk + '\nnummer' && va.selectionStart === dk.length && dR.activeElement === va && wR.__doen.bewerkGewijzigd(), JSON.stringify(va.value));
    knop(sch, 'Datum bovenaan').click(); await stil(20);
    controle('nog eens datum (nog niets getypt): geen tweede datumregel', va.value === dk + '\nnummer');
    va.setSelectionRange(va.value.length, va.value.length); va.value = dk + 'gebeld\nnummer'; va.dispatchEvent(new wR.Event('input'));
    knop(sch, 'Datum bovenaan').click(); await stil(20);
    controle('datum na een regel met tekst: een nieuwe datumregel erboven (logboek, nieuwste bovenaan)', va.value === dk + '\n' + dk + 'gebeld\nnummer' && va.selectionStart === dk.length);
    dR.getElementById('actieDicht').click(); await stil(20); { const k = dR.getElementById('keuze'); if (k) [...k.querySelectorAll('.knop')][0].click(); } await stil(20);
    wR.__doen.actieOpenen(id('Kasten')); await stil(30);
    const vk = dR.getElementById('actieNotitie');
    knop(dR.getElementById('actieScherm'), 'Datum bovenaan').click(); await stil(30);
    controle('datum bij een notitie met een tag: geen "#…"-lijstje open', vk.value === dk + '\n#zolder' && vk.selectionStart === dk.length && dR.getElementById('tagLijst').hidden, JSON.stringify(vk.value));
    dR.getElementById('actieDicht').click(); await stil(20);
    const mapId = wR.eval("(() => { const id = nieuweId(); handelen([{ actie: 'nieuw', soort: 'map', b: '', id, velden: { naam: 'Huis' } }]); return id; })()"); await stil(20);
    wR.__doen.mapBewerken(mapId); await stil(30);
    const kp = dR.getElementById('keuze');
    controle('mappaneel (2 dec, middag): geen notitieknoppen; als titel het mapicoon (geen knop), "Map" voor de schermlezer', !!kp && !kp.querySelector('.notknop') && !!kp.querySelector('.kop h3 .paneelic svg.mapic') && kp.querySelector('.kop h3 .vh').textContent === 'Map' && !kp.querySelector('.kop h3 button'));
    wR.__doen.sluitKeuze(); wR.__doen.handelen(wR.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lp001', velden: { naam: 'Tuin' } }], mapId)); await stil(20);
    { const m = wR.__doen.modellen.has(mapId); if (m) { wR.eval("lijstBewerken('lp001', '" + mapId + "')"); await stil(30);
      const kl = dR.getElementById('keuze'); controle('lijstpaneel: als titel het gevulde lijsticoon (4 dec), "Lijst" voor de schermlezer', !!kl && !!kl.querySelector('.kop h3 .paneelic svg.lijstvol') && kl.querySelector('.kop h3 .vh').textContent === 'Lijst'); } }
    wR.close();
  }

  /* 5z84. Stap 9: Lijst-veld en omzetten in het bewerkscherm. */
  if (deel('5z84 bewerkscherm: Lijst-veld en omzetten (stap 9)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30);
    const mapStand = d.getElementById('mapTekst'); mapStand.value = 'Huis'; mapStand.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const v = w.__doen.datumTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Gras maaien', datum: v, herhaal: 'week' } },{ actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Lamp', klaar: v + 'T09:00' } }, { actie: 'nieuw', soort: 'item', id: 'i3333', velden: { naam: 'Maten', soort: 'notitie' } }], w.__doen.gekozen)); await stil(30);
    const rec = (id) => w.eval("JSON.stringify(recordNaarJson('item', huidigModel().items.get('" + id + "')))");
    const huisId = w.__doen.gekozen;
    w.__doen.kiesMap(''); await stil(30);
    const losId = w.__doen.acties.find((a) => a.naam === 'Los').id;
    w.__doen.actieOpenen(losId); await stil(30);
    controle('Zonder map: Map-veld het mapje met stippellijn en een ? (8 dec, zoals bij Lijst; "Zonder map" voor de schermlezer), geen Lijst-veld', d.querySelector('#actieMap .nm > span[aria-hidden]').textContent === '?' && d.querySelector('#actieMap .nm .vh').textContent === 'Zonder map' && !d.querySelector('#actieMap .nm').classList.contains('vh') && d.getElementById('lijstVeld').hidden);
    d.getElementById('actieDicht').click(); await stil(30);
    w.__doen.kiesMap(huisId); await stil(30);
    w.__doen.actieOpenen('i1111'); await stil(30);
    const velden = [...d.querySelectorAll('#actieScherm .veld')].map((x) => { const l = x.querySelector(':scope > label, :scope > .label2, :scope > .vh'); return l ? l.textContent + (l.classList.contains('vh') ? '' : '!') : ''; }).join();
    controle('velden: geen zichtbare labels meer (1 dec); Wanneer, Herhalen, Link, Lijst en Map alleen voor de schermlezer; Lijst toont zonder lijst een grijs, rechtop vraagteken (7 dec), "Zonder lijst" voor de schermlezer', velden === ',,,Wanneer,Herhalen,Link,Lijst,Map,' && d.getElementById('actieNaam').getAttribute('aria-label') === 'Naam' && d.querySelector('#actieLijst .nm [aria-hidden]').textContent === '?' && d.querySelector('#actieLijst .nm .vh').textContent === 'Zonder lijst' && d.querySelector('#actieLijst .nm').classList.contains('grijs') && w.getComputedStyle(d.querySelector('#actieLijst .nm')).fontStyle !== 'italic', velden);
    controle('omzetknop naast de prullenbak: Omzetten naar notitie', d.getElementById('actieOmzetten').getAttribute('aria-label') === 'Omzetten naar notitie' && !d.getElementById('actieOmzetten').closest('[hidden]'));
    d.getElementById('actieLijst').click(); await stil(20);
    const opts = () => [...d.querySelectorAll('#keuze .optie')].filter((o) => !o.hidden).map((o) => o.textContent).join();
    controle('paneel "Welke lijst?": Geen bovenaan, dan de lijsten; zoekvak onderaan', d.getElementById('keuze').getAttribute('aria-label') === 'Welke lijst?' && opts() === '?,Tuin' && d.querySelector('#keuze .optie').getAttribute('aria-label') === 'Zonder lijst' && w.getComputedStyle(d.querySelector('#keuze .optie .nm')).fontStyle !== 'italic' && !!d.querySelector('#keuze .zoek input'), opts());
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent === 'Tuin').click(); await stil(20);
    controle('kiezen: veld toont Tuin, telt als wijziging, nog niet opgeslagen', d.querySelector('#actieLijst .nm').textContent === 'Tuin' && w.__doen.bewerkGewijzigd() && !/lijst/.test(rec('i1111')));
    d.getElementById('actieOpslaan').click(); await stil(30);
    controle('Opslaan: item in Tuin, in dat blok', JSON.parse(rec('i1111')).lijst === 'l1111' && !!d.querySelector('[data-blok="lijst:l1111"] .actierij[data-id="i1111"]'));
    w.__doen.actieOpenen('i1111'); await stil(30);
    d.getElementById('actieLijst').click(); await stil(20);
    const zi = d.querySelector('#keuze .zoek input'); zi.value = 'tu'; zi.dispatchEvent(new w.Event('input')); await stil(10);
    controle('zoeken in het paneel filtert', opts() === 'Tuin', opts());
    zi.value = 'Schuur'; zi.dispatchEvent(new w.Event('input')); d.querySelector('#keuze .zoek .plusknop').click(); await stil(30);
    const lijstNaam = (n) => w.eval("!!Array.from(huidigModel().lijsten.values()).find((l) => l.naam === " + JSON.stringify(n) + ")");
    controle('nieuwe naam: gekozen in het veld, maar nog geen lijst (pas bij Opslaan)', d.querySelector('#actieLijst .nm').textContent === 'Schuur' && !d.getElementById('keuze') && !lijstNaam('Schuur'));
    d.getElementById('actieLijst').click(); await stil(20);
    controle('paneel opnieuw: de nieuwe staat erbij en is gekozen', opts() === '?,Tuin,Schuur' && /Schuur/.test(d.querySelector('#keuze .optie.actief').textContent), opts());
    const zi2 = d.querySelector('#keuze .zoek input'); zi2.value = 'tuin'; zi2.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' })); await stil(20);
    controle('bestaande naam intypen kiest die (geen dubbele lijst)', d.querySelector('#actieLijst .nm').textContent === 'Tuin' && w.__doen.huidigModel().lijsten.size === 1);
    d.getElementById('actieLijst').click(); await stil(20);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent === 'Schuur').click(); await stil(20);
    d.getElementById('actieDicht').click(); await stil(20);
    [...d.getElementById('keuze').querySelectorAll('.knop')][0].click(); await stil(30);
    controle('weggooien laat geen lege lijst achter', d.getElementById('actieScherm').hidden && !lijstNaam('Schuur') && w.__doen.huidigModel().lijsten.size === 1);
    w.__doen.actieOpenen('i1111'); await stil(30);
    d.getElementById('actieLijst').click(); await stil(20);
    const zi3 = d.querySelector('#keuze .zoek input'); zi3.value = 'Schuur'; zi3.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' })); await stil(20);
    d.getElementById('actieOpslaan').click(); await stil(30);
    const schuur = (Array.from(w.__doen.huidigModel().lijsten.values()).find((l) => l.naam === 'Schuur') || {}).id || '';
    controle('Opslaan: de lijst bestaat nu en het item staat erin', !!schuur && JSON.parse(rec('i1111')).lijst === schuur && !!d.querySelector('[data-blok="lijst:' + schuur + '"] .actierij[data-id="i1111"]'));
    w.__doen.actieOpenen('i1111'); await stil(30);
    d.getElementById('actieLijst').click(); await stil(20);
    const zi4 = d.querySelector('#keuze .zoek input'); zi4.value = 'Hok'; zi4.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' })); await stil(20);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l9999', velden: { naam: 'Hok' } }], w.__doen.gekozen)); await stil(20);
    d.getElementById('actieOpslaan').click(); await stil(30);
    controle('intussen elders een lijst met die naam: die wordt gebruikt, geen tweede', JSON.parse(rec('i1111')).lijst === 'l9999' && Array.from(w.__doen.huidigModel().lijsten.values()).filter((l) => l.naam === 'Hok').length === 1);
    w.__doen.actieOpenen('i1111'); await stil(30);
    d.getElementById('actieLijst').click(); await stil(20);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent === 'Tuin').click(); await stil(20);
    d.getElementById('actieOmzetten').click(); await stil(20);
    controle('omzetten: kop Notitie, Wanneer en Herhalen weg, knop wordt Omzetten naar actie', d.getElementById('actieKop').textContent === 'Notitie' && d.getElementById('wanneerVeld').hidden && d.getElementById('herhaalVeld').hidden && d.getElementById('actieOmzetten').getAttribute('aria-label') === 'Omzetten naar actie' && w.__doen.bewerkGewijzigd());
    d.getElementById('actieOmzetten').click(); await stil(20);
    controle('nog een keer: weer Actie met Wanneer en Herhalen zoals ze waren', d.getElementById('actieKop').textContent === 'Actie' && !d.getElementById('wanneerVeld').hidden && !d.getElementById('herhaalVeld').hidden && d.querySelector('#wanneerSoort [role="radio"][aria-checked="true"]').textContent === 'Dag');
    d.getElementById('actieOmzetten').click(); await stil(20);
    d.getElementById('actieOpslaan').click(); await stil(30);
    const r1 = JSON.parse(rec('i1111'));
    controle('Opslaan als notitie: soort notitie, datum en herhalen weg, melding met Ongedaan maken', r1.soort === 'notitie' && !r1.datum && !r1.herhaal && r1.lijst === 'l1111' && /is nu een notitie/.test(d.querySelector('#meldingen .melding').textContent)
      && !!d.querySelector('[data-blok="lijst:l1111"] .notitierij[data-id="i1111"]'), JSON.stringify(r1));
    [...d.querySelectorAll('#meldingen .melding .knop')].find((b) => b.textContent === 'Ongedaan maken').click(); await stil(30);
    const r2 = JSON.parse(rec('i1111'));
    controle('Ongedaan maken: weer een actie met datum en herhalen', !r2.soort && r2.datum === v && r2.herhaal === 'week', JSON.stringify(r2));
    w.__doen.actieOpenen('i2222'); await stil(30);
    d.getElementById('actieOmzetten').click(); d.getElementById('actieOpslaan').click(); await stil(30);
    const r3 = JSON.parse(rec('i2222'));
    controle('gedane actie omzetten: notitie, niet meer gedaan, weer in de lijst', r3.soort === 'notitie' && !r3.klaar && !!d.querySelector('.notitierij[data-id="i2222"]') && /is nu een notitie/.test(d.getElementById('meldingen').textContent), JSON.stringify(r3) + !!d.querySelector('.notitierij[data-id="i2222"]') + d.getElementById('meldingen').textContent);
    w.__doen.actieOpenen('i3333'); await stil(30);
    controle('notitie: knop Omzetten naar actie', d.getElementById('actieOmzetten').getAttribute('aria-label') === 'Omzetten naar actie' && d.getElementById('wanneerVeld').hidden);
    d.getElementById('actieOmzetten').click(); await stil(20);
    controle('omzetten alleen: telt als wijziging (sluiten vraagt eerst)', (d.getElementById('actieDicht').click(), !!d.getElementById('keuze') && !d.getElementById('actieScherm').hidden));
    d.querySelector('#keuze .kruis').click(); await stil(20);
    controle('notitie omzetten: Wanneer verschijnt zonder periode (geen n.v.t. meer)', !d.getElementById('wanneerVeld').hidden && !d.querySelector('#wanneerSoort [role="radio"][aria-checked="true"]'));
    d.getElementById('actieOpslaan').click(); await stil(30);
    const r4 = JSON.parse(rec('i3333'));
    controle('Opslaan: open actie zonder datum, met rondje', !r4.soort && !r4.datum && !!d.querySelector('.actierij[data-id="i3333"] .rondje'), JSON.stringify(r4));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'k1111', velden: { naam: 'Gras maaien', datum: v, klaar: v + 'T10:00', van: 'i1111' } }], w.__doen.gekozen)); await stil(20);
    w.__doen.actieOpenen('k1111'); await stil(30);
    d.getElementById('actieOmzetten').click(); d.getElementById('actieNaam').value = 'Gras notitie'; d.getElementById('actieNaam').dispatchEvent(new w.Event('input')); d.getElementById('actieOpslaan').click(); await stil(30);
    const r5 = JSON.parse(rec('k1111'));
    controle('kopie van een herhalende omzetten: geen verwijzing meer, niet gedaan, geen datum', r5.soort === 'notitie' && !r5.van && !r5.klaar && !r5.datum, JSON.stringify(r5));
    /* Bewerkscherm open terwijl het item elders verandert: wat je niet aanraakte volgt, wat je wel veranderde blijft. */
    w.__doen.actieOpenen('i1111'); await stil(30);
    const nv = d.getElementById('actieNotitie'); nv.value = 'mijn notitie'; nv.dispatchEvent(new w.Event('input'));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'i1111', veld: 'naam', oud: 'Gras maaien', nieuw: 'Gazon maaien' }, { actie: 'zet', soort: 'item', id: 'i1111', veld: 'notitie', oud: '', nieuw: 'van elders' },{ actie: 'zet', soort: 'item', id: 'i1111', veld: 'lijst', oud: 'l1111', nieuw: '' }], w.__doen.gekozen)); await stil(30);
    controle('intussen gewijzigd: naam en lijst volgen, je eigen notitie blijft', d.getElementById('actieNaam').value === 'Gazon maaien' && nv.value === 'mijn notitie' && d.querySelector('#actieLijst .nm').textContent === '?Zonder lijst',
      [d.getElementById('actieNaam').value, nv.value, d.querySelector('#actieLijst .nm').textContent].join('|'));
    d.getElementById('actieOpslaan').click(); await stil(30);
    const r6 = JSON.parse(rec('i1111'));
    controle('daarna Opslaan: de naam van elders blijft, jouw notitie wint (geen terugdraaien)', r6.naam === 'Gazon maaien' && r6.notitie === 'mijn notitie' && !r6.lijst, JSON.stringify(r6));
    w.close();
  }

  /* 5z86. Herhalen elk half jaar (29 nov, als thuis 1352909-005). */
  if (deel('5z86 herhalen elk half jaar')) {
    const od = onedrive('actie;Filter vervangen;datum=2027-03-05\nactie;Dakgoot;datum=2027-03\nactie;Week;datum=2027-W10\nactie;Jaar;datum=2027\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const id = (n) => w.__doen.acties.find((a) => a.naam === n).id;
    const knoppen = () => [...d.querySelectorAll('#herhaalSoort button')].map((b) => b.textContent + (b.disabled ? '-' : '')).join();
    const aan = async () => { d.getElementById('herhaalAan').click(); await stil(10); };
    w.__doen.actieOpenen(id('Filter vervangen')); await stil(30);
    await aan();
    controle('dag: knoppen Wk, Mnd, Kw., ½ jr, Jr, alle te kiezen; de toelichting erboven (1 dec)', knoppen() === 'Wk,Mnd,Kw.,½ jr,Jr' && d.getElementById('herhaalUitleg').nextElementSibling === d.getElementById('herhaalSoort'), knoppen());
    const hj = [...d.querySelectorAll('#herhaalSoort button')].find((b) => b.textContent === '½ jr');
    controle('½ jr: aria-label "Half jaar", icoon een rondje met de rechterhelft gevuld', hj.getAttribute('aria-label') === 'Half jaar' && !!hj.querySelector('path[d="M12 3.5a8.5 8.5 0 0 1 0 17z"]') && !!hj.querySelector('circle[r="8.5"]'));
    hj.click(); await stil(20);
    controle('gekozen: uitleg "Elk half jaar: 5 mrt en 5 sep"', d.getElementById('herhaalUitleg').textContent === 'Elk half jaar: 5 mrt en 5 sep', d.getElementById('herhaalUitleg').textContent);
    [...d.querySelectorAll('#wanneerSoort button')].find((b) => b.getAttribute('aria-label') === 'Week').click(); await stil(10);
    controle('Wanneer naar Week terwijl ½ jr gekozen is: herhaling wordt elke week (past bij de nieuwe periode, 1 dec)', w.__doen.bewerkStand.herhaal === 'week' && d.getElementById('herhaalAan').getAttribute('aria-checked') === 'true', w.__doen.bewerkStand.herhaal);
    [...d.querySelectorAll('#wanneerSoort button')].find((b) => b.getAttribute('aria-label') === 'Dag').click(); await stil(10);
    w.eval("bewerkStand.datum = '2027-03-05'; tekenWanneer()"); [...d.querySelectorAll('#herhaalSoort button')].find((b) => b.textContent === '½ jr').click(); await stil(10);
    [...d.querySelectorAll('#wanneerSoort button')].find((b) => b.getAttribute('aria-label') === 'Dag').click(); await stil(10);
    controle('nog een tik op de gekozen Dag: geen periode (1 dec); geen herhaling, geen datumveld, de herhaalknop grijs (1 dec, avond)', !d.querySelector('#wanneerSoort [role="radio"][aria-checked="true"]') && w.__doen.bewerkStand.herhaal === '' && d.getElementById('herhaalAan').disabled && d.getElementById('datumVeld').hidden && d.getElementById('herhaalVeld').hidden);
    [...d.querySelectorAll('#wanneerSoort button')].find((b) => b.getAttribute('aria-label') === 'Dag').click(); await stil(10);
    w.eval("bewerkStand.datum = '2027-03-05'; tekenWanneer()"); await aan(); [...d.querySelectorAll('#herhaalSoort button')].find((b) => b.textContent === '½ jr').click(); await stil(10);
    d.getElementById('actieOpslaan').click(); await stil(40);
    const rij = [...d.querySelectorAll('#doenLijst .actierij')].find((r) => r.querySelector('.nm').textContent === 'Filter vervangen');
    controle('in de lijst: "½ jr" achter het herhaalicoon (30 nov: kort; niet "halfjaar")', /½ jr$/.test(rij.querySelector('.wanneer').textContent) && !/halfjaar/.test(rij.textContent), rij.querySelector('.wanneer').textContent);
    await rust(2500);
    controle('in het bestand: herhaal=halfjaar', /^actie;Filter vervangen;datum=2027-03-05;herhaal=halfjaar/m.test(R(od.bestanden['doen.json'].tekst)), R(od.bestanden['doen.json'].tekst));
    w.__doen.actieOpenen(id('Dakgoot')); await stil(30);
    await aan();
    controle('maand: aan kiest elke maand; Wk grijs', knoppen() === 'Wk-,Mnd,Kw.,½ jr,Jr' && w.__doen.bewerkStand.herhaal === 'maand', knoppen());
    [...d.querySelectorAll('#herhaalSoort button')].find((b) => b.textContent === '½ jr').click(); await stil(20);
    controle('maand: "Elk half jaar: mrt en sep" (1 dec, kort)', d.getElementById('herhaalUitleg').textContent === 'Elk half jaar: mrt en sep', d.getElementById('herhaalUitleg').textContent);
    d.getElementById('actieDicht').click(); await stil(20); [...d.getElementById('keuze').querySelectorAll('.knop')][0].click(); await stil(20);
    w.__doen.actieOpenen(id('Week')); await stil(30);
    await aan(); const wk = knoppen(); await aan(); d.getElementById('actieDicht').click(); await stil(20);
    w.__doen.actieOpenen(id('Jaar')); await stil(30);
    await aan(); const jr = knoppen(); const jh = w.__doen.bewerkStand.herhaal; await aan(); d.getElementById('actieDicht').click(); await stil(20);
    controle('week en jaar: alleen Wk of Jr te kiezen, de rest grijs; jaar aan = elk jaar', wk === 'Wk,Mnd-,Kw.-,½ jr-,Jr-' && jr === 'Wk-,Mnd-,Kw.-,½ jr-,Jr' && jh === 'jaar', wk + ' / ' + jr);
    controle('botsingsmelding: "elk kwartaal", "elk half jaar"', w.eval("waardeTekst('herhaal', 'kwartaal') + '|' + waardeTekst('herhaal', 'halfjaar')") === 'elk kwartaal|elk half jaar');
    w.close();
  }
  if (deel('5z9c bewerkscherm: kop, datumveld, iconen in de velden; compacte modus alleen voor de onderschriften (1 dec)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    await (async () => { const w0 = await start(od, null, idb); await rust(1500); await w0.__doen.kvSet('compact', '1'); w0.close(); })();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    controle('compacte modus: een bewaarde keuze geldt (per apparaat), de schakelaar staat aan', d.body.classList.contains('compact') && d.getElementById('swCompact').getAttribute('aria-checked') === 'true');
    controle('instellingen: Volgende week vanaf staat boven de Weergave (Tabbalk, 4 dec)', !!(d.getElementById('volgendeWeek').compareDocumentPosition(d.getElementById('swTabbalk')) & 4));
    d.getElementById('swCompact').click(); await stil(20);
    controle('compact uit: weg van de body, bewaard', !d.body.classList.contains('compact') && (await w.__doen.kvGet('compact')) === '');
    controle('instellingen (2 dec): geen schakelaar Compacte filters meer; de filters altijd 40 px, icoon en aantal naast elkaar, gekozen in zijn kleur, de rest zonder vlak', !d.getElementById('swFiltersKlein') && d.getElementById('compactLabel').textContent === 'Knoppen zonder bijschrift');
    w.__doen.toonScherm('doen'); await stil(20);
    { const fk = d.getElementById('doenFilters'), aan = [...fk.querySelectorAll('.filter')].find((b) => b.getAttribute('aria-pressed') === 'true');
      controle('filters (4 dec): het gekozen in zijn kleur, de rest zonder vlak', !!aan && /rgb|#/.test(aan.style.background) && [...fk.querySelectorAll('.filter')].filter((b) => b !== aan).every((b) => b.style.background === '') && [...fk.querySelectorAll('.filter svg')].every((s) => s.getAttribute('width') === '20')); }
    w.eval("actieOpenen(acties[0].id); tekenLijstVeld()"); await stil(30);
    const iconen = () => [!!d.getElementById('actieNotitie').closest('.metic').querySelector('.vakic svg'), d.getElementById('actieNotitie').placeholder, !!d.getElementById('actieLink').closest('.metic').querySelector('.vakic svg'),
      d.getElementById('actieLijst').querySelector('.lijstplek svg') ? d.getElementById('actieLijst').querySelector('.lijstplek svg').getAttribute('stroke') : 'geen'].join();
    controle('iconen in de velden: notitie (placeholder Notitie) en link met icoon, lijst met icoon (grijs bij Lijst?)', iconen() === 'true,Notitie,true,#5A6472', iconen());
    const kop = d.querySelector('#actieScherm .wdkop'), knoppen = () => [...kop.querySelectorAll('button')].map((b) => b.id || b.getAttribute('aria-label')).join();
    controle('kop: wisselknop, lezen (6 dec: links), de notitieknoppen, het rondje (11 dec), punaise, !, ↓ (4 dec; wisselen met de notitieknoppen), kruisje; de soort alleen voor de schermlezer', knoppen() === 'actieOmzetten,Datum bovenaan,Tag,actieAfronden,actieVolg,Vastzetten,actiePrio,actieDicht'
      && d.getElementById('actieKop').classList.contains('vh') && d.getElementById('actieKop').textContent === 'Actie' && [...kop.querySelectorAll('.notknop')].every((b) => b.classList.contains('icoonknop')), knoppen());
    const om = d.getElementById('actieOmzetten');
    controle('wisselknop bij een actie: gevuld rondje met vinkje (wat het is; 4 dec), Omzetten naar notitie; onderin geen omzetknop meer', om.getAttribute('aria-label') === 'Omzetten naar notitie' && !!om.querySelector('circle[fill="#334E68"]') && !!om.querySelector('path[d="M7.6 12.4l3.2 3.2 5.6-6.4"][stroke="#FFFFFF"]') && !om.querySelector('path[d="M4 2h11l5 5v15H4z"]')
      && !d.querySelector('#balk-actie #actieOmzetten') && [...d.querySelectorAll('#balk-actie .bewerkknoppen > *')].map((b) => b.id).join() === 'actieWeg,actieNieuw,actieOpslaan');
    [...d.querySelectorAll('#wanneerSoort button')][0].click(); await stil(20);
    const bl = d.getElementById('wanneerBlader');
    controle('datumveld (1 dec): direct onder de notitie; kalendericoon (knop Vandaag), de datum, de pijlen; de herhaalknop is de laatste knop van de wanneer-rij (Herh., 1 dec avond)', bl.parentNode.id === 'datumVeld' && bl.parentNode.previousElementSibling.id === 'notitieVeld' && bl.firstElementChild.id === 'wanneerNu' && !!bl.firstElementChild.querySelector('svg')
      && bl.children[1].tagName === 'LABEL' && [...bl.children].slice(2).map((b) => b.getAttribute('aria-label')).join() === 'Eerder,Later' && bl.firstElementChild.getAttribute('aria-label') === 'Vandaag'
      && d.querySelector('#wanneerSoort button:last-child').id === 'herhaalAan' && d.querySelector('#wanneerSoort button:last-child').getAttribute('role') === 'switch' && !d.querySelector('#wanneerSoort button:last-child').disabled && d.querySelector('#wanneerSoort button:last-child').textContent === 'Herh.', [...bl.children].map((x) => x.tagName + '.' + x.className).join());
    const voor = w.__doen.bewerkStand.datum; bl.querySelector('[aria-label="Later"]').click(); await stil(20);
    controle('de pijlen werken', w.__doen.bewerkStand.datum === w.__doen.verschuif(voor, 1, 'dag'));
    [...d.querySelectorAll('#wanneerSoort button')][2].click(); await stil(20);
    const zelfde = (s) => d.querySelector('#wanneerNu svg').innerHTML === d.querySelector('#wanneerSoort button[aria-label="' + s + '"] svg').innerHTML.replace(/#334E68|#FFFFFF/g, '#5A6472');
    controle('maand: het icoon van Mnd (grijs) is de knop Deze maand; tekst gewoon (1 dec)', d.getElementById('wanneerBlader').firstElementChild.getAttribute('aria-label') === 'Deze maand' && !!d.querySelector('#wanneerBlader span.pas') && zelfde('Maand'), d.getElementById('wanneerNu').innerHTML.slice(0, 160));
    om.click(); await stil(20);
    controle('omgezet naar notitie: wisselknop toont het gevulde blaadje (4 dec), Omzetten naar actie; kop Notitie voor de schermlezer', d.getElementById('actieOmzetten').getAttribute('aria-label') === 'Omzetten naar actie' && !!d.querySelector('#actieOmzetten path[d="M3.6 1.4h11.4l5.4 5.4v15.8H3.6z"][fill="#334E68"]') && !d.querySelector('#actieOmzetten circle')
      && d.getElementById('actieKop').textContent === 'Notitie' && d.getElementById('datumVeld').hidden);
    { const nv = d.getElementById('actieNotitie'); nv.value = 'Punten'; nv.dispatchEvent(new w.Event('input')); }
    d.querySelector('#actieScherm .wdkop .notknop[aria-label="Tag"]').click(); await stil(20);
    controle('notitieknop in de kop werkt nog (Tag: een # op een nieuwe regel, de cursor erin)', /^Punten\n#$/.test(d.getElementById('actieNotitie').value) && d.activeElement === d.getElementById('actieNotitie'), JSON.stringify(d.getElementById('actieNotitie').value));
    (w.__doen.bewerkStand.oud = null, w.__doen.actieDicht()); await stil(20);
    w.close();
  }
  /* 5zBT. Klad (review 5 dec, punt 1): Android sluit een app op de achtergrond zonder beforeunload. Een niet-opgeslagen
     wijziging gaat bij naar-de-achtergrond naar de opslag en het bewerkscherm gaat er bij de volgende start weer mee open. */
  if (deel('5zBT klad: niet-opgeslagen wijziging overleeft het afsluiten op de achtergrond (5 dec)')) {
    const fakeIdb = require('fake-indexeddb'); const idb = new fakeIdb.IDBFactory();
    const od = onedrive('actie;Fiets kopen;link=https://www.voorbeeld.nl/fiets\nactie;Bank\n');
    const naarAchter = async (w) => { Object.defineProperty(w.document, 'hidden', { configurable: true, get: () => true }); w.document.dispatchEvent(new w.Event('visibilitychange')); await stil(80); };
    const klad = (w) => w.__doen.kvGet('klad');
    const id = (w, n) => w.__doen.acties.find((a) => a.naam === n).id;
    const w = await start(od, undefined, idb); await rust(1500); const d = w.document;
    w.__doen.actieOpenen(id(w, 'Bank')); await stil(30);
    await naarAchter(w);
    controle('klad: zonder wijziging naar de achtergrond: niets bewaard', (await klad(w)) == null);
    Object.defineProperty(w.document, 'hidden', { configurable: true, get: () => false });
    d.getElementById('actieDicht').click(); await stil(30);
    w.__doen.actieOpenen(id(w, 'Fiets kopen')); await stil(30);
    const typ = (el, t) => { el.value = t; el.dispatchEvent(new w.Event('input')); };
    typ(d.getElementById('actieNaam'), 'Fiets kopen bij de buurman'); typ(d.getElementById('actieNotitie'), 'Eerst bellen\ntweede regel');
    await naarAchter(w);
    const k = await klad(w);
    controle('klad: met wijziging naar de achtergrond: bewaard', !!k && k.velden.naam === 'Fiets kopen bij de buurman' && k.velden.notitie === 'Eerst bellen\ntweede regel', JSON.stringify(k));
    /* Alleen wat je veranderde gaat terug: een veld dat je niet aanraakte (hier link) volgt de stand van het item. */
    await w.eval("(async () => { const k = await kvGet('klad'); k.basis.link = k.velden.link = 'https://www.voorbeeld.nl/oud'; await kvSet('klad', k); })()");
    w.close();
    const w2 = await start(od, undefined, idb); await rust(1500); const d2 = w2.document;
    controle('klad: volgende start: het bewerkscherm staat open met de wijziging, als niet opgeslagen',
      !d2.getElementById('actieScherm').hidden && d2.getElementById('actieNaam').value === 'Fiets kopen bij de buurman' && d2.getElementById('actieNotitie').value === 'Eerst bellen\ntweede regel' && w2.__doen.bewerkGewijzigd(),
      d2.getElementById('actieNaam').value);
    controle('klad: een veld dat je niet veranderde volgt het item', d2.getElementById('actieLink').value === 'https://www.voorbeeld.nl/fiets', d2.getElementById('actieLink').value);
    d2.getElementById('actieOpslaan').click(); await stil(60);
    controle('klad: Opslaan legt het vast en wist de klad', w2.__doen.acties.some((a) => a.naam === 'Fiets kopen bij de buurman') && d2.getElementById('actieScherm').hidden && (await klad(w2)) == null);
    /* Het item is er niet meer: niet stil kwijt, maar in het logboek. */
    await w2.__doen.kvSet('klad', { id: 'weg01', b: '', basis: { naam: 'Oud', notitie: '', link: '', datum: '', herhaal: '', soort: 'actie', lijst: '', map: '', nieuweLijst: null }, velden: { naam: 'Verdwenen ding', notitie: 'met tekst', link: '', datum: '', herhaal: '', soort: 'actie', lijst: '', map: '', nieuweLijst: null } });
    w2.close();
    const w3 = await start(od, undefined, idb); await rust(1500);
    const log = (await w3.__doen.kvGet('logboek')) || [];
    controle('klad: item niet meer gevonden: bewerkscherm dicht, klad weg, tekst in het logboek',
      w3.document.getElementById('actieScherm').hidden && (await klad(w3)) == null && log.some((r) => /vervallen.*Verdwenen ding — met tekst/.test(JSON.stringify(r))), JSON.stringify(log).slice(0, 300));
    w3.close();
  }
  if (deel('5zBA sluiten met een niet-opgeslagen wijziging: de browser vraagt het eerst (3 dec)')) {
    const od = onedrive('actie;Bellen\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const vraag = () => { const e = new w.Event('beforeunload', { cancelable: true }); w.dispatchEvent(e); return e.defaultPrevented; };
    controle('zonder bewerkscherm: geen vraag', !vraag());
    w.__doen.actieOpenen(w.__doen.acties[0].id); await stil(30);
    controle('bewerkscherm zonder wijziging: geen vraag', !vraag());
    d.getElementById('actieNaam').value = 'Bellen!'; d.getElementById('actieNaam').dispatchEvent(new w.Event('input')); await stil(10);
    controle('bewerkscherm met een wijziging: de browser vraagt het', vraag());
    w.close();
  }


  /* 5zCE. Knoppen bovenin (6 dec): rechts in het leesvenster en het bewerkscherm dezelfde volgorde (punaise, belangrijk,
     onbelangrijk, kruisje); links het eigen icoon met Nieuw (leesvenster) of Lezen (bewerkscherm) ernaast. */
  if (deel('5zCE knoppen bovenin: zelfde volgorde in leesvenster en bewerkscherm (6 dec)')) {
    const od = onedrive('actie;Melk\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const id = w.__doen.acties.find((a) => a.naam === 'Melk').id;
    const soort = (el) => el.classList.contains('kruis') || el.id === 'actieDicht' ? 'x' : el.id === 'actieLees' ? 'oog' : el.id === 'actieOmzetten' ? 'omzet'
      : el.classList.contains('leesplek') ? 'oogicoon' : (/merk-(\w+)/.exec(el.className) || [])[1] || (el.classList.contains('notknoppen') ? 'not' : el.tagName.toLowerCase());
    w.eval('actieLezen(zoekItem(' + JSON.stringify(id) + '))'); await stil(60);
    const kopL = d.querySelector('#keuze .kop');
    const lees = [...kopL.children].filter((x) => !x.hidden).map(soort).join(), inLinks = !!kopL.querySelector('.leesplek .merk-nieuw');
    w.__doen.sluitKeuze(); await stil(30);
    w.eval('actieOpenen(' + JSON.stringify(id) + ')'); await stil(80);
    /* Met de (verborgen) notitieknoppen: die horen links, ná lezen (bij het notitieveld staan ze daar). */
    const bew = [...d.querySelectorAll('#actieScherm .wdkop > :not(h2)')].filter((x) => !x.hidden).map(soort).join();
    const staart = (t) => t.split(',').slice(-2).join();
    controle('leesvenster: links alleen het oog; rechts punaise, belangrijk, onbelangrijk, kruisje; geen Nieuw meer (8 dec)', lees === 'oogicoon,vast,hoog,laag,x' && !inLinks, lees + ' nieuw links: ' + inLinks);
    controle('bewerkscherm: omzetten links, dan de merkknoppen, kruisje rechts (zelfde staart als het leesvenster); geen oog meer (8 dec); het rondje voor de punaise (11 dec)', /^omzet,not,klaar,volg,vast/.test(bew) && bew.split(',').pop() === 'x' && !/(^|,)oog/.test(bew), bew);
    w.close();
  }
  /* 5zD5. Ctrl+Enter (Cmd+Enter) = Opslaan (7 dec): in het bewerkscherm (ook vanuit de notitie), het Gedaan-venster en
     map of lijst bewerken; niet in een vraag, niet zonder Ctrl. */
  if (deel('5zD5 Ctrl+Enter is Opslaan (7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l5555', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'c0001', velden: { naam: 'Gras' } },
      { actie: 'archief', soort: 'archief', id: 'hc001', naam: 'Fiets', tijd: datumTekstT(-1) + 'T08:00' }], huis)); await rust(1500);
    const toets = (el, o) => { const e = new w.KeyboardEvent('keydown', Object.assign({ key: 'Enter', bubbles: true, cancelable: true }, o)); el.dispatchEvent(e); return e.defaultPrevented; };
    const item = () => w.__doen.huidigModel().items.get('c0001');
    w.__doen.actieOpenen('c0001'); await stil(40);
    const nt = d.getElementById('actieNotitie'); nt.value = 'Achter het huis'; nt.dispatchEvent(new w.Event('input')); nt.focus();
    const zonder = toets(nt, {}); await stil(30);
    controle('Enter zonder Ctrl in de notitie: niet opslaan (een nieuwe regel)', !zonder && !d.getElementById('actieScherm').hidden && (item().notitie || '') === '');
    const met = toets(nt, { ctrlKey: true }); await stil(60);
    controle('Ctrl+Enter in de notitie: opgeslagen, het bewerkscherm dicht', met && d.getElementById('actieScherm').hidden && item().notitie === 'Achter het huis', item().notitie);
    w.__doen.actieOpenen('c0001'); await stil(40);
    const nm = d.getElementById('actieNaam'); nm.value = 'Gras maaien'; nm.dispatchEvent(new w.Event('input'));
    toets(nm, { metaKey: true }); await stil(60);
    controle('Cmd+Enter (Mac) in de naam: opgeslagen', d.getElementById('actieScherm').hidden && item().naam === 'Gras maaien', item().naam);
    w.eval("gedaanBewerken('hc001')"); await stil(30);
    const lz = d.getElementById('lzNaam'); lz.value = 'Fiets ophalen'; lz.dispatchEvent(new w.Event('input')); toets(lz, { ctrlKey: true }); await stil(40);
    controle('Gedaan-venster: Ctrl+Enter slaat op en sluit', !d.getElementById('keuze') && w.__doen.huidigModel().archief.get('hc001').naam === 'Fiets ophalen');
    w.eval("lijstBewerken('l5555', '" + huis + "')"); await stil(30);
    const ln = d.getElementById('lijstNaam'); ln.value = 'Tuin en erf'; ln.dispatchEvent(new w.Event('input')); toets(ln, { ctrlKey: true }); await stil(40);
    controle('lijst bewerken: Ctrl+Enter slaat op', !d.getElementById('keuze') && w.__doen.huidigModel().lijsten.get('l5555').naam === 'Tuin en erf');
    w.__doen.mapBewerken(huis); await stil(30);
    const mn = d.querySelector('#keuze #mapNaam'); mn.value = 'Thuis'; mn.dispatchEvent(new w.Event('input')); toets(mn, { ctrlKey: true }); await stil(40);
    controle('map bewerken: Ctrl+Enter slaat op', !d.getElementById('keuze') && w.__doen.model.mappen.get(huis).naam === 'Thuis');
    w.eval("bevestigPaneel({ titel: 'Proef verwijderen?', opJa: () => { window.__ja = 1; } })"); await stil(20);
    const vraag = toets(d.getElementById('keuze'), { ctrlKey: true }); await stil(20);
    controle('in een vraag doet Ctrl+Enter niets', !vraag && !w.__ja && !!d.getElementById('keuze'));
    w.close();
  }
  if (deel('5zDB Naam en Link: een tekstvak op één regel, zonder balk met suggesties (7 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l5555', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'c0001', velden: { naam: 'Gras' } }], huis)); await rust(1500);
    const invoer = (el, t) => { el.value = t; el.dispatchEvent(new w.Event('input')); };
    const LANG = 'https://www.example.org/een/heel/lang/pad/dat/niet/op/een/regel/past/en/dus/horizontaal/scrollt?zoek=gras';
    const link = (el) => el.tagName === 'TEXTAREA' && el.getAttribute('wrap') === 'off' && el.getAttribute('rows') === '1';
    const eenRegel = (el) => { invoer(el, 'a\nb'); return el.value === 'a b'; };
    w.__doen.actieOpenen('c0001'); await stil(40);
    { const l = d.getElementById('actieLink'); l.style.height = ''; invoer(l, LANG); await stil(20); const cs = w.getComputedStyle(l);
      controle('bewerkscherm: Link is een tekstvak op één regel; een lange link groeit niet maar scrollt opzij', link(l) && l.style.height === '' && cs.whiteSpace === 'pre' && cs.overflowX === 'auto' && cs.height === '48px', [l.tagName, l.style.height, cs.whiteSpace, cs.overflowX, cs.height]);
      controle('bewerkscherm: een geplakte regelovergang in de link wordt een spatie', eenRegel(l)); }
    d.getElementById('actieDicht').click(); await stil(30); if (d.getElementById('keuze')) { const wg = [...d.querySelectorAll('#keuze button')].find((b) => /Weggooien/.test(b.textContent)); if (wg) wg.click(); await stil(30); }
    w.eval("lijstBewerken('l5555', '" + huis + "')"); await stil(30);
    { const n = d.getElementById('lijstNaam'), l = d.getElementById('lijstLink'); n.style.height = '';
      invoer(n, 'Een heel lange naam voor de tuin die zeker niet op één regel past'); await stil(20);
      controle('lijst bewerken: de naam is een tekstvak dat meegroeit; de link op één regel', n.tagName === 'TEXTAREA' && n.style.height !== '' && link(l), [n.tagName, n.style.height]);
      controle('lijst bewerken: geen regelovergangen in naam en link', eenRegel(n) && eenRegel(l)); }
    w.__doen.sluitKeuze(); await stil(20);
    w.__doen.mapBewerken(huis); await stil(30);
    { const n = d.querySelector('#keuze #mapNaam'), l = d.querySelector('#keuze #mapLink'); n.style.height = '';
      invoer(n, 'Een heel lange naam voor het huis die zeker niet op één regel past'); await stil(20);
      controle('map bewerken: de naam is een tekstvak dat meegroeit; de link op één regel', n.tagName === 'TEXTAREA' && n.style.height !== '' && link(l), [n.tagName, n.style.height]);
      controle('map bewerken: geen regelovergangen in naam en link', eenRegel(n) && eenRegel(l)); }
    w.close();
  }
  /* 5zDS. Afronden in het bewerkscherm (11 dec): het rondje van de lijst links van de punaise, aan of uit; bij Opslaan gaat
     het item naar Gedaan (een herhalende schuift door). Niet bij een item dat al gedaan is. */
  if (deel('5zDS bewerkscherm: afronden met het rondje in de kop (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), nu = w.__doen.tijdstipTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'is001', velden: { naam: 'Bellen' } }, { actie: 'nieuw', soort: 'item', id: 'is002', velden: { naam: 'Vuilnis', datum: vandaag, herhaal: 'week' } },
      { actie: 'nieuw', soort: 'item', id: 'is003', velden: { naam: 'Idee', soort: 'notitie' } }, { actie: 'nieuw', soort: 'item', id: 'is004', velden: { naam: 'Al klaar', klaar: nu } }, { actie: 'nieuw', soort: 'item', id: 'is005', velden: { naam: 'Mailen' } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const rec = (id) => w.__doen.modelVan(huis).items.get(id), kn = () => d.getElementById('actieAfronden');
    w.__doen.actieOpenen('is001'); await stil(60);
    const merk = [...d.querySelectorAll('#actieScherm .wdkop .merkknop')].map((b) => b.getAttribute('aria-label')).join();
    controle('open actie: het rondje Afronden links van de punaise, uit', merk === 'Afronden,Afronden en volgen,Vastzetten,Prioriteit' && kn().getAttribute('aria-pressed') === 'false' && !!kn().querySelector('svg') && !w.__doen.bewerkGewijzigd(), merk);
    kn().click(); await stil(20);
    const aan = kn().getAttribute('aria-pressed') === 'true' && w.__doen.bewerkGewijzigd() && !rec('is001').klaar;
    kn().click(); await stil(20);
    controle('een tik zet het aan (telt als wijziging, nog niets bewaard); nog een tik zet het uit', aan && kn().getAttribute('aria-pressed') === 'false' && !w.__doen.bewerkGewijzigd());
    kn().click(); d.getElementById('actieOpslaan').click(); await stil(120);
    const direct = d.getElementById('actieScherm').hidden && w.eval("lijstenStand.vertrekt.has('is001')") && !rec('is001').klaar;
    await slaap(1700);
    controle('aan en Opslaan: het scherm dicht en de regel aangevinkt zoals na een tik in de lijst (1,5 s terug te tikken); daarna gedaan en uit de lijst', direct && !!rec('is001').klaar && !d.querySelector('#doenLijst .actierij[data-id="is001"]'), String(direct));
    w.__doen.actieOpenen('is005'); await stil(60);
    controle('een volgend item: het rondje staat weer uit', kn().getAttribute('aria-pressed') === 'false');
    { const nv = d.getElementById('actieNaam'); nv.value = 'Mailen en bellen'; nv.dispatchEvent(new w.Event('input')); }
    kn().click(); d.getElementById('actieOpslaan').click(); await slaap(1700);
    controle('met een andere wijziging erbij: beide bewaard (naam en gedaan)', rec('is005').naam === 'Mailen en bellen' && !!rec('is005').klaar, JSON.stringify([rec('is005').naam, rec('is005').klaar]));
    w.__doen.actieOpenen('is002'); await stil(60);
    kn().click(); d.getElementById('actieOpslaan').click(); await slaap(1700);
    controle('herhalende actie: schuift door naar de volgende week en blijft open (zoals het rondje in de lijst)', rec('is002').datum === w.__doen.verschuif(vandaag, 1, 'week') && w.__doen.acties.find((a) => a.id === 'is002').open, rec('is002').datum);
    w.__doen.actieOpenen('is003'); await stil(60);
    controle('notitie: ook een rondje', !!kn());
    kn().click(); d.getElementById('actieOpslaan').click(); await slaap(1700);
    controle('notitie afronden: gedaan', !!rec('is003').klaar);
    w.eval("gedaanBewerken('is004', 'item')"); await stil(60);
    const inGedaan = !d.querySelector('#keuze #actieAfronden') && !d.getElementById('actieAfronden');
    w.eval('sluitKeuze()'); w.__doen.actieOpenen('is004'); await stil(60);
    controle('een item dat al gedaan is: geen rondje, niet in het bewerkvenster van Gedaan en niet in het bewerkscherm', inGedaan && !kn());
    w.close();
  }

  /* 5zDT. In de inbox is een eigen status (11 dec): erin zetten laat datum en herhalen staan; de knop in het bewerkscherm
     slaat op zonder vraag, zet om, sluit en springt; Opslaan haalt hem er alleen uit bij een andere lijst, datum of map. */
  if (deel('5zDT inbox als eigen status: datum blijft, de knop slaat op zonder vraag (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), later = w.__doen.verschuif(vandaag, 9, 'dag');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lt001', velden: { naam: 'Klussen' } },
      { actie: 'nieuw', soort: 'item', id: 'it001', velden: { naam: 'Vuilnis', datum: vandaag, herhaal: 'week', lijst: 'lt001' } },
      { actie: 'nieuw', soort: 'item', id: 'it002', velden: { naam: 'Bellen', nieuw: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'it003', velden: { naam: 'Schilderen', nieuw: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'it004', velden: { naam: 'Dakgoot', nieuw: '1', datum: later } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const rec = (id) => w.__doen.modelVan(huis).items.get(id), kn = () => d.getElementById('actieNieuw');
    const blokVan = (id) => { const r = d.querySelector('#doenLijst .actierij[data-id="' + id + '"]'); const b = r && r.closest('[data-blok]'); return b ? b.dataset.blok : ''; };
    const naam = (t) => { const nv = d.getElementById('actieNaam'); nv.value = t; nv.dispatchEvent(new w.Event('input')); };
    controle('een item met een datum kan in de inbox staan: in het blok Nieuw, met zijn datum in de regel', blokVan('it004') === 'nieuw' && !!d.querySelector('#doenLijst .actierij[data-id="it004"] .wanneer'), blokVan('it004'));
    w.__doen.actieOpenen('it001'); await stil(60);
    controle('knop bij een item buiten de inbox: Naar inbox, uit', kn().getAttribute('aria-label') === 'Naar inbox' && kn().getAttribute('aria-pressed') === 'false', kn().getAttribute('aria-label'));
    naam('Vuilnis buiten'); w.eval("lijstenStand.filter = 'nu'");
    kn().click(); await stil(60);
    const vraag1 = !!d.getElementById('keuze') && /Wijzigingen opslaan/.test(d.getElementById('keuze').textContent) && !rec('it001').nieuw && rec('it001').naam === 'Vuilnis';
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Opslaan').click(); await stil(120);
    const r1 = rec('it001');
    controle('en je springt naar het item: vanuit het filter Nu naar Alles, waar Nieuw staat', w.eval('lijstenStand.filter') === 'alles', w.eval('lijstenStand.filter'));
    controle('Naar inbox met een wijziging in het scherm: eerst de vraag; Opslaan: opgeslagen, scherm dicht, in de inbox, geen melding Ongedaan maken; datum, herhalen en lijst blijven', vraag1 && d.getElementById('actieScherm').hidden && !d.getElementById('keuze') && !d.querySelector('#meldingen button') && r1.naam === 'Vuilnis buiten' && r1.nieuw === '1' && r1.datum === vandaag && r1.herhaal === 'week' && r1.lijst === 'lt001', JSON.stringify(r1));
    controle('en hij staat in het blok Nieuw', blokVan('it001') === 'nieuw', blokVan('it001'));
    w.__doen.actieOpenen('it001'); await stil(60);
    controle('knop bij een item in de inbox: Uit inbox, aan', kn().getAttribute('aria-label') === 'Uit inbox' && kn().getAttribute('aria-pressed') === 'true');
    kn().click(); await stil(120);
    controle('Uit inbox: één tik, terug in zijn lijst met alles zoals het was', !rec('it001').nieuw && rec('it001').datum === vandaag && rec('it001').herhaal === 'week' && blokVan('it001') === 'lijst:lt001', blokVan('it001'));
    w.__doen.actieOpenen('it002'); await stil(60);
    kn().click(); await stil(120);
    controle('Uit inbox zonder lijst: direct, zonder tussenvraag, in Lijst?', !rec('it002').nieuw && d.getElementById('actieScherm').hidden && blokVan('it002') === 'lijst:', blokVan('it002'));
    w.__doen.actieOpenen('it003'); await stil(60);
    naam('Schilderen kozijn'); d.getElementById('actieOpslaan').click(); await stil(120);
    controle('Opslaan met alleen een andere naam: blijft in de inbox', rec('it003').naam === 'Schilderen kozijn' && rec('it003').nieuw === '1', JSON.stringify(rec('it003')));
    w.__doen.actieOpenen('it003'); await stil(60);
    w.eval("bewerkStand.datum = '" + later + "'"); d.getElementById('actieOpslaan').click(); await stil(120);
    controle('Opslaan met een andere datum: uit de inbox', rec('it003').datum === later && !rec('it003').nieuw, JSON.stringify(rec('it003')));
    w.__doen.actieOpenen('it004'); await stil(60);
    w.eval("bewerkStand.lijst = 'lt001'"); d.getElementById('actieOpslaan').click(); await stil(120);
    controle('Opslaan met een andere lijst: uit de inbox, de datum blijft', rec('it004').lijst === 'lt001' && !rec('it004').nieuw && rec('it004').datum === later, JSON.stringify(rec('it004')));
    w.__doen.actieOpenen('it004'); await stil(60);
    naam(''); kn().click(); await stil(60); [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Opslaan').click(); await stil(120);
    controle('een fout in het scherm (lege naam), na Opslaan in de vraag: niets gedaan en het scherm blijft open', !d.getElementById('actieScherm').hidden && !rec('it004').nieuw && rec('it004').naam === 'Dakgoot');
    naam('Dakgoot'); d.getElementById('actieOpslaan').click(); await stil(120);
    controle('daarna gewoon Opslaan: niet alsnog in de inbox', !rec('it004').nieuw, JSON.stringify(rec('it004')));
    w.__doen.actieOpenen('it004'); await stil(60);
    naam('Dakgoot schoon'); kn().click(); await stil(60);
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Weggooien').click(); await stil(120);
    controle('met een wijziging en Weggooien: de naam niet bewaard, wel in de inbox, het scherm dicht en de regel in Nieuw', rec('it004').naam === 'Dakgoot' && rec('it004').nieuw === '1' && d.getElementById('actieScherm').hidden && blokVan('it004') === 'nieuw', JSON.stringify(rec('it004')));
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
      { actie: 'nieuw', soort: 'item', id: 'iw003', velden: { naam: 'Terug vandaag', lijst: 'lw001', wacht: vandaag } },
      { actie: 'nieuw', soort: 'item', id: 'iw004', velden: { naam: 'Deadline er', lijst: 'lw001', wacht: '1', datum: vandaag } },
      { actie: 'nieuw', soort: 'item', id: 'iw005', velden: { naam: 'Vuilnis', lijst: 'lw001', wacht: over(3), datum: over(20), herhaal: 'week' } },
      { actie: 'nieuw', soort: 'item', id: 'iw006', velden: { naam: 'Idee', soort: 'notitie', lijst: 'lw001' } },
      { actie: 'nieuw', soort: 'item', id: 'iw007', velden: { naam: 'Al klaar', klaar: nu } },
      { actie: 'nieuw', soort: 'item', id: 'iw008', velden: { naam: 'Lezen', lijst: 'lw001', wacht: vandaag } },
      { actie: 'nieuw', soort: 'item', id: 'iw009', velden: { naam: 'Te laat en uitgesteld', lijst: 'lw001', wacht: over(4), datum: over(-3) } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const rec = (id) => w.__doen.modelVan(huis).items.get(id), rij = (id) => d.querySelector('#doenLijst .actierij[data-id="' + id + '"]');
    const blokVan = (id) => { const r = rij(id); const b = r && r.closest('[data-blok]'); return b ? b.dataset.blok : ''; };
    const wachtBlok = () => d.querySelector('#doenLijst [data-blok="wacht"]');
    const filter = async (f) => { w.eval("lijstenStand.filter = '" + f + "'; tekenLijsten()"); await stil(30); };
    controle('blok Wacht: onderaan (het laatste blok), dicht, met het aantal in de kop', !!wachtBlok() && [...d.querySelectorAll('#doenLijst [data-blok]')].pop() === wachtBlok() && !wachtBlok().querySelector('.actierij') && /3/.test(wachtBlok().textContent), wachtBlok() && wachtBlok().textContent);
    { const kn = wachtBlok().querySelector('.kopnaam');
      controle('de kop van het blok toont het icoon (de klok) in plaats van het woord; Uitgesteld alleen voor de schermlezer (11 dec)', !!kn && kn.classList.contains('pinkop') && !!kn.querySelector('svg') && !!kn.querySelector('.vh') && kn.querySelector('.vh').textContent === 'Uitgesteld' && [...kn.childNodes].every((n) => n.nodeType !== 3 || !n.textContent.trim())); }
    controle('het blok heet Uitgesteld (11 dec; heette eerst Wacht)', /Uitgesteld/.test(wachtBlok().textContent) && !/Wacht/.test(wachtBlok().textContent), wachtBlok().textContent);
    { w.eval('metMuis = () => true');
      const menu = async (id) => { rij(id).dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 50 })); await stil(60); const n = [...d.querySelectorAll('.rijmenu [role="menuitem"]')].map((b) => b.textContent.trim()); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(30); return n; };
      const m1 = await menu('iw002'), m2 = await menu('iw003');
      controle('menu: Uitstellen bij een gewoon item, Hervatten bij een item dat uitgesteld is (één woord, 11 dec)', m1.indexOf('Uitstellen') !== -1 && m1.indexOf('Hervatten') === -1 && m2.indexOf('Hervatten') !== -1 && m2.indexOf('Uitstellen') === -1, m1.join() + ' | ' + m2.join()); }
    controle('het teken heet uitgesteld voor de schermlezer', rij('iw003').querySelector('.wachtteken').getAttribute('aria-label') === 'uitgesteld');
    controle('de dag is er (wacht = vandaag): op zijn plek in de lijst, met de zandloper', blokVan('iw003') === 'lijst:lw001' && !!rij('iw003').querySelector('.wachtteken'), blokVan('iw003'));
    controle('de eigen datum is er (vandaag), uitgesteld zonder dag: uitstellen wint (11 dec), hij staat niet in zijn lijst', !rij('iw004') && rec('iw004').wacht === '1');
    w.__doen.actieOpenen('iw002'); await stil(60);
    const kn = () => d.getElementById('wachtKnop'), wd = () => d.getElementById('wachtDatum');
    controle('bewerkscherm: de regel Wacht met de zandloper uit, geen dag, niets gewijzigd', !!kn() && kn().getAttribute('aria-pressed') === 'false' && wd().value === '' && d.getElementById('wachtTekst').textContent === 'Uitstellen' && !w.__doen.bewerkGewijzigd());
    kn().click(); await stil(20);
    const aan = kn().getAttribute('aria-pressed') === 'true' && w.__doen.bewerkGewijzigd() && !rec('iw002').wacht;
    kn().click(); await stil(20);
    controle('de zandloper zet het aan (een wijziging, nog niets bewaard) en weer uit', aan && kn().getAttribute('aria-pressed') === 'false' && !w.__doen.bewerkGewijzigd());
    kn().click(); d.getElementById('actieOpslaan').click(); await stil(120);
    controle('aan zonder dag en Opslaan: wacht = 1; niet meer in zijn lijst', rec('iw002').wacht === '1' && !rij('iw002'), JSON.stringify(rec('iw002')));
    w.eval("blokZet('wacht', false); tekenLijsten()"); await stil(30);
    controle('blok Wacht open: daar staat hij, zonder zandloper en zonder "tot"', blokVan('iw002') === 'wacht' && !rij('iw002').querySelector('.wachtteken') && !rij('iw002').querySelector('.wanneer'));
    controle('een te late eigen datum staat er in Uitgesteld bij (zoals in de lijst), met "· tot …" erachter; zonder dag alleen de te late datum of niets', blokVan('iw009') === 'wacht' && / · tot /.test(rij('iw009').querySelector('.wanneer').textContent) && !/^tot/.test(rij('iw009').querySelector('.wanneer').textContent) && blokVan('iw004') === 'wacht' && !rij('iw004').querySelector('.wachttot'), rij('iw009') && rij('iw009').querySelector('.wanneer').textContent);
    controle('met een dag: "tot …" op de plek van de datum (niet de eigen datum); eerst wat een dag heeft', blokVan('iw005') === 'wacht' && /^tot /.test(rij('iw005').querySelector('.wanneer').textContent) && [...wachtBlok().querySelectorAll('.actierij')].map((r) => r.dataset.id).join() === 'iw005,iw009,iw004,iw002', [...wachtBlok().querySelectorAll('.actierij')].map((r) => r.dataset.id).join());
    w.__doen.actieOpenen('iw001'); await stil(60);
    wd().value = over(5); wd().dispatchEvent(new w.Event('change')); await stil(20);
    controle('een dag kiezen zet Wacht aan: "tot …" in het veld', kn().getAttribute('aria-pressed') === 'true' && /^tot /.test(d.getElementById('wachtTekst').textContent), d.getElementById('wachtTekst').textContent);
    d.getElementById('actieOpslaan').click(); await stil(120);
    controle('Opslaan: de dag bewaard; een vastgezet item staat in Wacht en niet meer in Vastgezet', rec('iw001').wacht === over(5) && blokVan('iw001') === 'wacht' && d.querySelectorAll('#doenLijst .actierij[data-id="iw001"]').length === 1, blokVan('iw001'));
    w.__doen.actieOpenen('iw001'); await stil(60);
    wd().value = ''; wd().dispatchEvent(new w.Event('change')); await stil(20);
    const zonderDag = kn().getAttribute('aria-pressed') === 'true' && w.eval('bewerkStand.wacht') === '1';
    kn().click(); d.getElementById('actieOpslaan').click(); await stil(120);
    controle('de dag wissen laat Wacht aan (zonder dag); de zandloper uit en Opslaan: terug in Vastgezet', zonderDag && !rec('iw001').wacht && blokVan('iw001') === 'vast', blokVan('iw001'));
    await filter('nu');
    controle('filter Nu: geen blok Uitgesteld; wat uitgesteld is staat er niet en telt niet mee, ook niet met een eigen datum van vandaag of te laat', !wachtBlok() && !rij('iw002') && !rij('iw004') && !rij('iw009') && /, 0$/.test(d.querySelector('#doenFilters button[aria-pressed="true"]').getAttribute('aria-label')), d.querySelector('#doenFilters button[aria-pressed="true"]').getAttribute('aria-label'));
    await filter('later');
    controle('filter Later: het blok Wacht staat er', !!wachtBlok());
    await filter('alles');
    w.__doen.actieOpenen('iw003'); await stil(60);
    controle('terug en geopend: wacht is weg, de zandloper in het veld uit en niets gewijzigd', !rec('iw003').wacht && kn().getAttribute('aria-pressed') === 'false' && !w.__doen.bewerkGewijzigd(), JSON.stringify(rec('iw003')));
    w.__doen.actieDicht(); await stil(40);
    controle('en in de lijst geen zandloper meer', !rij('iw003').querySelector('.wachtteken'));
    w.eval("actieLezen(zoekItem('iw008'))"); await stil(60);
    controle('terug en gelezen (leesvenster): wacht ook weg', !rec('iw008').wacht, JSON.stringify(rec('iw008')));
    w.eval('sluitKeuze()'); await stil(30);
    w.eval("actieAfvinken(zoekItem('iw005'))"); await slaap(1700);
    controle('afgevinkt (herhalend, wachtte): wacht weg, de volgende keer staat gewoon in zijn lijst', !rec('iw005').wacht && blokVan('iw005') === 'lijst:lw001', JSON.stringify(rec('iw005')));
    w.eval("blokZet('wacht', true); tekenLijsten()"); await stil(20);
    w.eval("wachtWissel(zoekItem('iw006')); naarNieuw(gekozen, 'iw006')"); await stil(120);
    controle('menu Wacht bij een notitie: wacht = 1, het blok Wacht open en de regel licht op', rec('iw006').wacht === '1' && blokVan('iw006') === 'wacht' && rij('iw006').classList.contains('oplicht'), blokVan('iw006'));
    w.eval("wachtWissel(zoekItem('iw006'))"); await stil(80);
    controle('nog een keer: niet meer wachten, terug in zijn lijst', !rec('iw006').wacht && blokVan('iw006') === 'lijst:lw001');
    const zoek = d.getElementById('doenTekst'); zoek.value = 'Reactie'; zoek.dispatchEvent(new w.Event('input')); await stil(60);
    controle('zoeken vindt wat wacht, met de zandloper', !!rij('iw002') && !!rij('iw002').querySelector('.wachtteken'));
    zoek.value = ''; zoek.dispatchEvent(new w.Event('input')); await stil(40);
    w.__doen.actieOpenen('iw007'); await stil(60);
    controle('een item dat gedaan is: geen regel Wacht', !d.getElementById('wachtVeld'));
    w.__doen.actieDicht(); await stil(40);
    /* Uitgesteld staat altijd dicht (11 dec): open alleen zolang je op Lijsten in hetzelfde filter blijft. */
    w.eval("blokZet('wacht', false); tekenLijsten()"); await stil(30);
    const isOpen = () => !!wachtBlok() && !!wachtBlok().querySelector('.actierij');
    const open1 = isOpen();
    await filter('later'); const inLater = isOpen(); await filter('alles');
    controle('open gezet: open; in een ander filter (Later) staat hij dicht', open1 && !inLater && !!wachtBlok(), open1 + ' ' + inLater);
    w.eval("blokZet('wacht', false); tekenLijsten()"); await stil(30);
    d.getElementById('tab-mappen').click(); await stil(60); d.getElementById('tab-doen').click(); await stil(80);
    controle('na een ander tabblad en terug: weer dicht', !!wachtBlok() && !isOpen());
    { const ak = d.getElementById('allesKlappen'); if (ak) { if (ak.getAttribute('aria-label') === 'Alles dichtklappen') { ak.click(); await stil(60); } d.getElementById('allesKlappen').click(); await stil(60); }
      controle('alles openklappen slaat Uitgesteld over: hij blijft dicht en heeft zelf geen knop alles klappen', !!ak && !!wachtBlok() && !isOpen() && !wachtBlok().querySelector('.alleskl') && !!d.querySelector('#doenLijst [data-blok="lijst:lw001"] .actierij')); }
    w.close();
  }

  /* 5zDV. Een kop die openklapt schuift zijn blok in beeld (11 dec), overal: Lijsten (lijst, Wacht), Gedaan en Mappen.
     Dichtklappen schuift niet. */
  if (deel('5zDV openklappen schuift het blok in beeld (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, nu = w.__doen.tijdstipTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lv001', velden: { naam: 'Klussen' } },
      { actie: 'nieuw', soort: 'item', id: 'iv001', velden: { naam: 'Verven', lijst: 'lv001' } }, { actie: 'nieuw', soort: 'item', id: 'iv002', velden: { naam: 'Wachten', wacht: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'iv003', velden: { naam: 'Af', klaar: nu } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const gezien = []; w.__gezien = gezien; w.eval('inBeeld = (el) => { window.__gezien.push([el]); }'); // 11 dec: de app schuift zelf (geen scrollIntoView meer)
    const kop = (blok) => d.querySelector('#doenLijst [data-blok="' + blok + '"] [data-klapkop]');
    kop('wacht').click(); await stil(40);
    controle('Wacht openklappen: het blok Wacht schuift in beeld (één keer), de regel staat erin', gezien.length === 1 && gezien[0][0] === d.querySelector('#doenLijst [data-blok="wacht"]') && !!gezien[0][0].querySelector('.actierij[data-id="iv002"]'), String(gezien.length));
    kop('wacht').click(); await stil(40);
    controle('dichtklappen schuift niet', gezien.length === 1 && !d.querySelector('#doenLijst .actierij[data-id="iv002"]'));
    kop('lijst:lv001').click(); await stil(40); const naDicht = gezien.length;
    kop('lijst:lv001').click(); await stil(40);
    controle('een lijst (de kop met het lijsticoon): dicht niet, open wel, en dan dat blok', naDicht === 1 && gezien.length === 2 && gezien[1][0] === d.querySelector('#doenLijst [data-blok="lijst:lv001"]'));
    d.getElementById('tab-gedaan').click(); await stil(80);
    { const kg = () => [...d.querySelectorAll('[data-klapkop]')].filter((k) => k.offsetParent !== undefined && k.closest('#scherm-gedaan')); const voor = gezien.length;
      const aantal = kg().length;
      if (aantal) { kg()[0].click(); await stil(60); kg()[0].click(); await stil(60); }
      controle('Gedaan: een dagkop dicht en weer open schuift één keer (dezelfde kop als op Lijsten)', aantal > 0 && gezien.length === voor + 1, aantal + ' ' + (gezien.length - voor)); }
    w.close();
  }

  /* 5zDW. Zonder map stap 3 (11 dec): een gearchiveerde regel krijgt Lijst en Map (niet zolang zijn item nog in Gedaan
     staat); een andere map verplaatst de regel naar dat archief (ontvang/vertrek, met Ongedaan maken); een gedaan item dat
     verhuist neemt zijn regel mee; een vol archief in het doel weigert een regel die er meteen buiten zou vallen. */
  if (deel('5zDW archiefregel: Lijst en Map, naar het archief van een andere map (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.__doen.gekozen; };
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
    /* Via het venster zelf: Welke map? kiezen en Opslaan (de rest hieronder roept logOpslaan rechtstreeks aan). */
    w.eval("gedaanBewerken('gr004', '')"); await stil(60);
    d.querySelector('#keuze #lzMap').click(); await stil(60);
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim().startsWith('Werk')).click(); await stil(120);
    const venster = !!d.querySelector('#keuze #lzMap') && /Werk/.test(d.querySelector('#keuze #lzMap').textContent);
    d.querySelector('#keuze #lzOpslaan').click(); await rust(3000);
    controle('in het venster: Welke map? kiezen, het venster komt terug met die map, Opslaan verplaatst de regel', venster && !!reg(werk, 'gr004') && !reg(huis, 'gr004'), String(venster));
    ongedaan().click(); await rust(3000);
    const ok1 = w.eval("logOpslaan('gr001', " + st(reg(huis, 'gr001'), { lijst: 'la001' }) + ", '')"); await stil(80);
    controle('een andere lijst in dezelfde map: de regel krijgt die lijst', ok1 === true && reg(huis, 'gr001').lijst === 'la001', JSON.stringify(reg(huis, 'gr001')));
    const ok2 = w.eval("logOpslaan('gr001', " + st(reg(huis, 'gr001'), { map: werk, lijst: 'lb001', naam: 'Oud klusje (werk)' }) + ", '')"); await rust(3000);
    const r2 = reg(werk, 'gr001');
    controle('een andere map: de regel staat in het archief van die map (met naam, tijd, notitie, de gekozen lijst en ontv) en niet meer in de oude', ok2 === true && !reg(huis, 'gr001') && !!r2 && r2.naam === 'Oud klusje (werk)' && r2.tijd === '2026-03-05T10:00' && r2.notitie === 'met #tag' && r2.lijst === 'lb001' && !!r2.ontv, JSON.stringify(r2 || null));
    controle('melding "staat nu in Werk" met Ongedaan maken', !!ongedaan() && /staat nu in Werk/.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    ongedaan().click(); await rust(3000);
    controle('Ongedaan maken: terug in het archief van de oude map, zoals hij was (naam, lijst)', !reg(werk, 'gr001') && !!reg(huis, 'gr001') && reg(huis, 'gr001').naam === 'Oud klusje' && reg(huis, 'gr001').lijst === 'la001', JSON.stringify(reg(huis, 'gr001') || null));
    w.eval('var archiefBewarenOud = archiefBewaren; archiefBewaren = () => 1');
    const ok3 = w.eval("logOpslaan('gr004', " + st(reg(huis, 'gr004'), { map: werk, lijst: '' }) + ", '')"); await rust(1500);
    controle('het archief van het doel is vol en de regel is ouder dan wat daar blijft: geweigerd met een melding, de regel blijft staan', ok3 === false && !!reg(huis, 'gr004') && !reg(werk, 'gr004') && /archief van Werk is vol/.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    w.eval('archiefBewaren = archiefBewarenOud'); w.eval("meldingWeg(M.fout)");
    const ok4 = w.eval("logOpslaan('ia002', " + st({ naam: 'Hoort bij item', tijd: '2026-12-01T09:00' }, { map: werk, lijst: '' }) + ", 'item')"); await rust(3000);
    controle('een gedaan item naar een andere map: zijn regel in Archief gaat mee', ok4 === true && !!it(werk, 'ia002') && !it(huis, 'ia002') && !!reg(werk, 'gr002') && !reg(huis, 'gr002') && it(werk, 'ia002').archief === 'gr002', JSON.stringify([!!it(werk, 'ia002'), !!reg(werk, 'gr002'), !!reg(huis, 'gr002')]));
    ongedaan().click(); await rust(3000);
    controle('Ongedaan maken: het item én zijn regel terug in de oude map', !!it(huis, 'ia002') && !!reg(huis, 'gr002') && !reg(werk, 'gr002') && !it(werk, 'ia002'), JSON.stringify([!!it(huis, 'ia002'), !!reg(huis, 'gr002'), !!reg(werk, 'gr002')]));
    w.close();
  }

  /* 5zDX. Volgen (11 dec): een gedaan item dat je nog in de gaten houdt. "Afronden en volgen" in het menu van een open
     regel; in Gedaan een vlag achter de naam, een filter met het aantal, aan/uit in het leesvenster en in het menu; weer
     open = niet meer volgen. */
  if (deel('5zDX volgen: afronden en volgen, vlag en filter in Gedaan (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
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
    const rij = (id) => d.querySelector('#scherm-gedaan .logrij[data-id="' + id + '"]'), vb = () => d.querySelector('#scherm-gedaan .logvolg');
    controle('de vlag staat buiten het afgekapte deel van de naam (11 dec): ook bij een lange naam zichtbaar', (() => { const nm = rij('ix001').querySelector('.nm'); return nm.classList.contains('metvlag') && nm.children.length === 2 && nm.firstChild.className === 'nmt' && nm.lastChild.className === 'volgteken' && nm.textContent === rec('ix001').naam; })());
    controle('Gedaan: een vlag achter de naam van wat je volgt, niet bij de rest', !!rij('ix001') && !!rij('ix001').querySelector('.volgteken') && !!rij('ix002') && !rij('ix002').querySelector('.volgteken'));
    controle('filterknop Volgen: uit, met het aantal (2)', !!vb() && vb().getAttribute('aria-pressed') === 'false' && /, 2$/.test(vb().getAttribute('aria-label')) && vb().querySelector('.n').textContent === '2', vb() && vb().getAttribute('aria-label'));
    vb().click(); await stil(80);
    controle('filter aan: alleen wat je volgt', vb().getAttribute('aria-pressed') === 'true' && !!rij('ix001') && !rij('ix002') && !rij('ix004'));
    vb().click(); await stil(80);
    ks = await menu('#scherm-gedaan .logrij[data-id="ix002"]');
    controle('menu van een gedaan item: Volgen', ks.some((b) => b.textContent.trim() === 'Volgen'), ks.map((b) => b.textContent.trim()).join('|'));
    ks.find((b) => b.textContent.trim() === 'Volgen').click(); await stil(100);
    controle('Volgen in het menu: aan, de vlag erbij en de teller 3', rec('ix002').volg === '1' && !!rij('ix002').querySelector('.volgteken') && vb().querySelector('.n').textContent === '3', vb().querySelector('.n').textContent);
    ks = await menu('#scherm-gedaan .logrij[data-id="ix002"]');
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

  /* 5zDY. De kop van het bewerkscherm (11 dec): rondje, vlag (afronden en volgen), de punaise en één knop met een menu
     voor de prioriteit (Belangrijk, Neutraal, Onbelangrijk), in plaats van ! en ↓ los. De vlag zet het rondje mee aan.
     In het bewerkvenster van een gedaan item: de vlagknop Volgen. */
  if (deel('5zDY kop bewerkscherm: vlag naast het rondje, punaise los, prioriteit met een menu (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, nu = w.__doen.tijdstipTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iy001', velden: { naam: 'Offerte' } }, { actie: 'nieuw', soort: 'item', id: 'iy002', velden: { naam: 'Bellen' } },
      { actie: 'nieuw', soort: 'item', id: 'iy003', velden: { naam: 'Af', klaar: nu } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const rec = (id) => w.__doen.modelVan(huis).items.get(id), g = (id) => d.getElementById(id), aan = (id) => g(id).getAttribute('aria-pressed');
    w.__doen.actieOpenen('iy001'); await stil(60);
    const kop = [...d.querySelectorAll('#actieScherm .wdkop .merkknop')].map((k) => k.id || k.getAttribute('aria-label')).join();
    controle('kop: rondje, vlag, punaise en de prioriteitsknop (in die volgorde); geen losse ! en ↓ meer', kop === 'actieAfronden,actieVolg,Vastzetten,actiePrio' && !d.querySelector('#actieScherm .wdkop .merk-hoog, #actieScherm .wdkop .merk-laag'), kop);
    controle('de vlag heet Afronden en volgen en staat uit; de prioriteitsknop heeft een menu en toont neutraal (grijs)', g('actieVolg').getAttribute('aria-label') === 'Afronden en volgen' && aan('actieVolg') === 'false' && g('actiePrio').getAttribute('aria-haspopup') === 'menu' && g('actiePrio').dataset.aan === '' && !!g('actiePrio').querySelector('.merkuit'));
    g('actieVolg').click(); await stil(20);
    controle('de vlag aan zet het rondje mee aan (een wijziging, nog niets bewaard)', aan('actieVolg') === 'true' && aan('actieAfronden') === 'true' && w.__doen.bewerkGewijzigd() && !rec('iy001').klaar);
    g('actieAfronden').click(); await stil(20);
    controle('het rondje uit zet de vlag ook uit', aan('actieVolg') === 'false' && aan('actieAfronden') === 'false' && !w.__doen.bewerkGewijzigd());
    g('actieAfronden').click(); await stil(20);
    controle('alleen het rondje aan: de vlag blijft uit', aan('actieAfronden') === 'true' && aan('actieVolg') === 'false');
    g('actieVolg').click(); await stil(20); g('actieVolg').click(); await stil(20);
    controle('de vlag weer uit laat het rondje aan', aan('actieAfronden') === 'true' && aan('actieVolg') === 'false');
    g('actieVolg').click(); d.getElementById('actieOpslaan').click(); await slaap(1700);
    controle('Opslaan met de vlag aan: afgerond en gevolgd', !!rec('iy001').klaar && rec('iy001').volg === '1', JSON.stringify(rec('iy001')));
    w.__doen.actieOpenen('iy002'); await stil(60);
    controle('een volgend item: rondje en vlag staan weer uit', aan('actieAfronden') === 'false' && aan('actieVolg') === 'false');
    const menu = () => d.querySelector('.rijmenu'), items = () => [...menu().querySelectorAll('button')].map((b) => b.textContent.trim() + (b.getAttribute('aria-checked') === 'true' ? '*' : '') + (b.querySelector('.menuvink') ? 'v' : '')).join();
    d.querySelector('#actieScherm .wdkop .merk-vast').click(); await stil(40);
    controle('de punaise: één tik, direct bewaard, geen menu', rec('iy002').vast === '1' && !menu() && d.querySelector('#actieScherm .wdkop .merk-vast').getAttribute('aria-pressed') === 'true');
    g('actiePrio').click(); await stil(40);
    controle('de prioriteitsknop opent een menu met drie vaste regels; Neutraal staat aan (vinkje)', !!menu() && items() === 'Belangrijk,Neutraal*v,Onbelangrijk' && menu().querySelector('button').getAttribute('role') === 'menuitemradio', menu() && items());
    menu().querySelector('button').click(); await stil(60);
    controle('Belangrijk: direct bewaard, het menu sluit, de knop toont het', rec('iy002').prio === 'hoog' && !menu() && g('actiePrio').dataset.aan === 'hoog' && !g('actiePrio').querySelector('.merkuit') && !d.getElementById('actieScherm').hidden, g('actiePrio').dataset.aan);
    g('actiePrio').click(); await stil(40);
    const na1 = items();
    menu().querySelectorAll('button')[2].click(); await stil(60);
    controle('opnieuw open: het vinkje bij Belangrijk; Onbelangrijk vervangt het', na1 === 'Belangrijk*v,Neutraal,Onbelangrijk' && rec('iy002').prio === 'laag' && g('actiePrio').dataset.aan === 'laag', na1);
    g('actiePrio').click(); await stil(40); menu().querySelectorAll('button')[2].click(); await stil(60);
    controle('de regel die al aan staat: er verandert niets', rec('iy002').prio === 'laag' && g('actiePrio').dataset.aan === 'laag');
    g('actiePrio').click(); await stil(40); menu().querySelectorAll('button')[1].click(); await stil(60);
    controle('Neutraal: de prioriteit weg, de knop weer grijs; de punaise staat er nog', !rec('iy002').prio && g('actiePrio').dataset.aan === '' && !!g('actiePrio').querySelector('.merkuit') && rec('iy002').vast === '1');
    g('actiePrio').click(); await stil(40);
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(40);
    controle('Escape sluit het menu; het bewerkscherm blijft open en er is niets te bewaren', !menu() && !d.getElementById('actieScherm').hidden && !w.__doen.bewerkGewijzigd());
    w.__doen.actieDicht(); await stil(40);
    w.eval("gedaanBewerken('iy003', 'item')"); await stil(60);
    const vk = d.querySelector('#keuze .kop .lsvolg');
    controle('bewerkvenster van een gedaan item: de vlagknop Volgen in de kop, uit', !!vk && vk.getAttribute('aria-pressed') === 'false' && vk.getAttribute('aria-label') === 'Volgen');
    vk.click(); await stil(60);
    controle('een tik: gevolgd, het venster blijft open', rec('iy003').volg === '1' && vk.getAttribute('aria-pressed') === 'true' && !!d.querySelector('#keuze #lzNaam'));
    w.close();
  }

  /* 5zDZ. Weergave en Sorteren als standaard in Instellingen (11 dec), zoals Standaard tonen: daarmee opent de app; wisselen
     in het menu van de titelbalk geldt tot je de app opnieuw opent. */
  if (deel('5zDZ instellingen: Weergave en Sorteren als standaard; het menu wisselt tijdelijk (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('tab-instellingen').click(); await stil(80);
    const groep = (id) => [...d.querySelectorAll('#' + id + ' [role="radio"]')].map((b) => b.textContent + (b.getAttribute('aria-checked') === 'true' ? '*' : '')).join();
    const kies = async (id, naam) => { [...d.querySelectorAll('#' + id + ' [role="radio"]')].find((b) => b.textContent === naam).click(); await stil(60); };
    controle('Instellingen, Lijsten: Weergave (Per lijst, Eén lijst) en Sorteren (Op datum, A–Z), onder Standaard tonen; Per lijst en A–Z gekozen', groep('platStandaard') === 'Per lijst*,Eén lijst' && groep('sorteerStandaard') === 'Op datum,A–Z*' && d.getElementById('doenStandaard').closest('.veld').nextElementSibling.contains(d.getElementById('platStandaard')), groep('platStandaard') + ' | ' + groep('sorteerStandaard'));
    await kies('platStandaard', 'Eén lijst'); await kies('sorteerStandaard', 'Op datum');
    controle('kiezen: gekozen, meteen de stand van nu, en bewaard', groep('platStandaard') === 'Per lijst,Eén lijst*' && groep('sorteerStandaard') === 'Op datum*,A–Z' && w.eval('platLijst') === true && w.eval('sorteerDatum') === true && (await w.__doen.kvGet('platLijst')) === '1' && (await w.__doen.kvGet('sorteerDatum')) === '1');
    w.eval("sorteerKiezen('lijst'); sorteerKiezen('az')"); await stil(60);
    controle('wisselen in het menu: de stand van nu wisselt, de standaard niet (niet bewaard, Instellingen toont nog de standaard)', w.eval('platLijst') === false && w.eval('sorteerDatum') === false && (await w.__doen.kvGet('platLijst')) === '1' && (await w.__doen.kvGet('sorteerDatum')) === '1' && w.eval('platStandaard') === true && w.eval('sorteerStandaard') === true);
    w.eval("KEUZES.platLijst.lees('1'); KEUZES.sorteerDatum.lees('1')");
    controle('de app opnieuw openen (de bewaarde keuze lezen): weer de standaard', w.eval('platLijst') === true && w.eval('sorteerDatum') === true);
    await kies('platStandaard', 'Per lijst'); await kies('sorteerStandaard', 'A–Z');
    controle('terug naar Per lijst en A–Z: bewaard als leeg', w.eval('platLijst') === false && w.eval('sorteerDatum') === false && !(await w.__doen.kvGet('platLijst')) && !(await w.__doen.kvGet('sorteerDatum')));
    w.close();
  }

  /* 5zE0. Gedaan (11 dec): de knop "alles in- of uitklappen" op de bovenste dagkop, zoals in Lijsten; niet tijdens zoeken.
     En de knop Volgen staat links van de tijdfilters, met het aantal vóór de vlag. */
  if (deel('5zE0 Gedaan: alles in- of uitklappen op de bovenste kop; Volgen links van de filters (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ie001', velden: { naam: 'Vandaag af', klaar: dagTerug(0) } }, { actie: 'nieuw', soort: 'item', id: 'ie002', velden: { naam: 'Gisteren af', klaar: dagTerug(1) } },
      { actie: 'nieuw', soort: 'item', id: 'ie003', velden: { naam: 'Eerder af', klaar: dagTerug(3), volg: '1' } }], huis)); await stil(80);
    d.getElementById('tab-gedaan').click(); await stil(120);
    const groepen = () => [...d.querySelectorAll('#scherm-gedaan .loggroep')], open = () => groepen().map((g) => (g.querySelector('.lijst') ? '1' : '0')).join(''), ak = () => d.querySelectorAll('#scherm-gedaan .alleskl');
    controle('drie dagen, alleen de meest recente open; één knop alles klappen, op de bovenste kop: Alles openklappen', open() === '100' && ak().length === 1 && groepen()[0].contains(ak()[0]) && ak()[0].getAttribute('aria-label') === 'Alles openklappen', open() + ' ' + ak().length);
    ak()[0].click(); await stil(80);
    controle('een tik: alle dagen open, de knop zegt nu Alles dichtklappen', open() === '111' && ak()[0].getAttribute('aria-label') === 'Alles dichtklappen', open());
    ak()[0].click(); await stil(80);
    controle('nog een tik: alles dicht (ook de meest recente dag); de dichte bovenste kop heeft zijn lijn', open() === '000' && ak()[0].getAttribute('aria-label') === 'Alles openklappen' && /solid/.test(groepen()[0].querySelector('.kopbalk').style.borderBottom), open());
    groepen()[1].querySelector('.kopbalk').click(); await stil(80);
    controle('één dag los open: de knop blijft Alles openklappen', open() === '010' && ak()[0].getAttribute('aria-label') === 'Alles openklappen', open());
    const zoek = d.querySelector('#scherm-gedaan input[type="search"], #logZoek'); zoek.value = 'af'; zoek.dispatchEvent(new w.Event('input')); await stil(120);
    controle('tijdens zoeken: alles open en geen knop', open() === '111' && ak().length === 0, open() + ' ' + ak().length);
    zoek.value = ''; zoek.dispatchEvent(new w.Event('input')); await stil(120);
    const fl = [...d.querySelectorAll('#scherm-gedaan .wdkop .logfilter')], vb = d.querySelector('#scherm-gedaan .logvolg');
    controle('de knop Volgen: de eerste (links van de tijdfilters), het aantal vóór de vlag', fl[0] === vb && vb.firstElementChild.className === 'n' && vb.firstElementChild.textContent === '1' && !!vb.querySelector('.n + svg'), fl.map((b) => b.className).join('|'));
    w.close();
  }

  /* 5zE1. Gedaan openen (11 dec): standaard op de afgelopen week met alle dagen open; in Instellingen te kiezen met welk
     filter Gedaan opent en of alle dagen open staan of alleen de laatste; is er in de periode niets, dan opent het op Alles. */
  if (deel('5zE1 Gedaan opent op het filter uit Instellingen (standaard Week, alle dagen open) (11 dec)')) {
    const od = onedrive('');
    const w = await start(od, { gedaanStandaard: undefined, gedaanOpen: undefined }); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), dagTerug = (n) => w.__doen.verschuif(vandaag, -n, 'dag') + 'T10:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'if001', velden: { naam: 'Vandaag af', klaar: dagTerug(0) } }, { actie: 'nieuw', soort: 'item', id: 'if002', velden: { naam: 'Eergisteren af', klaar: dagTerug(2) } },
      { actie: 'nieuw', soort: 'item', id: 'if003', velden: { naam: 'Lang geleden af', klaar: dagTerug(20) } }], huis)); await stil(80);
    const gedaan = async () => { d.getElementById('tab-doen').click(); await stil(40); d.getElementById('tab-gedaan').click(); await stil(120); };
    const filter = () => { const b = d.querySelector('#scherm-gedaan .logtijd .logfilter[aria-checked="true"]'); return b ? b.dataset.filter : ''; };
    const open = () => [...d.querySelectorAll('#scherm-gedaan .loggroep')].map((g) => (g.querySelector('.lijst') ? '1' : '0')).join('');
    const groep = (id) => [...d.querySelectorAll('#' + id + ' [role="radio"]')].map((b) => b.textContent + (b.getAttribute('aria-checked') === 'true' ? '*' : '')).join();
    const kies = async (id, naam) => { d.getElementById('tab-instellingen').click(); await stil(80); [...d.querySelectorAll('#' + id + ' [role="radio"]')].find((b) => b.textContent === naam).click(); await stil(60); };
    await gedaan();
    controle('zonder instelling: Gedaan opent op Week, met alle dagen van die week open (twee dagen)', filter() === 'w' && open() === '11', filter() + ' ' + open());
    d.getElementById('tab-instellingen').click(); await stil(80);
    controle('Instellingen: Gedaan openen met (Week gekozen) en Gedaan: open (Alle dagen gekozen)', groep('gedaanStandaard') === 'Alles,Week*,Maand,3 mnd' && groep('gedaanOpen') === 'Alle dagen*,Laatste dag', groep('gedaanStandaard') + ' | ' + groep('gedaanOpen'));
    await kies('gedaanOpen', 'Laatste dag'); await gedaan();
    controle('Laatste dag: bewaard; Gedaan opent op Week met alleen de laatste dag open', (await w.__doen.kvGet('gedaanOpen')) === 'recent' && filter() === 'w' && open() === '10', filter() + ' ' + open());
    await kies('gedaanStandaard', 'Alles'); await gedaan();
    controle('Alles: bewaard; Gedaan opent op Alles (drie dagen), nog steeds alleen de laatste open', (await w.__doen.kvGet('gedaanStandaard')) === 'alles' && filter() === 'alles' && open() === '100', filter() + ' ' + open());
    await kies('gedaanOpen', 'Alle dagen'); await gedaan();
    controle('Alle dagen bij Alles: alle drie open', filter() === 'alles' && open() === '111', filter() + ' ' + open());
    await kies('gedaanStandaard', 'Week');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'weg', soort: 'item', id: 'if001' }, { actie: 'weg', soort: 'item', id: 'if002' }], huis)); await stil(80); await gedaan();
    controle('Week gekozen maar deze week niets gedaan: Gedaan opent op Alles in plaats van leeg', filter() === 'alles' && open() === '1', filter() + ' ' + open());
    w.close();
  }

  /* 5zE2. Universal pin (11 dec): een signaal in de kop Vastgezet dat er in een andere map iets vastgezet is (punaise met
     aantal), een venster met die items per map (een tik springt erheen), en in Mappen een punaise met het aantal per map.
     Alleen uit de kopieën op het apparaat; wat gedaan of uitgesteld is telt niet. */
  if (deel('5zE2 universal pin: signaal in Vastgezet, venster per map, punaise in Mappen (11 dec)')) {
    const od = onedrive(''), idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, undefined, idb); await rust(1200); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.__doen.gekozen; };
    const werk = await maak('Werk'), golf = await maak('Golf'), huis = await maak('Huis'), nu = w.__doen.tijdstipTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'pw001', velden: { naam: 'Begroting', vast: '1' } }, { actie: 'nieuw', soort: 'item', id: 'pw002', velden: { naam: 'Aantekening', soort: 'notitie', vast: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'pw003', velden: { naam: 'Al af', vast: '1', klaar: nu } }, { actie: 'nieuw', soort: 'item', id: 'pw004', velden: { naam: 'Uitgesteld', vast: '1', wacht: '1' } }], werk));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'pg001', velden: { naam: 'Baan boeken', vast: '1' } }], golf));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ph001', velden: { naam: 'Gewoon' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(60);
    const sig = () => d.getElementById('pinElders'), vast = () => d.querySelector('#doenLijst [data-blok="vast"]');
    controle('de eigen map (Huis) heeft niets vast: toch de kop Vastgezet, bovenaan, zonder regels en zonder aantal, met het signaal 3 (gedaan en uitgesteld tellen niet)', !!vast() && d.querySelector('#doenLijst [data-blok]') === vast() && !vast().querySelector('.actierij') && !!sig() && sig().textContent === '3' && /andere mappen, 3$/.test(sig().getAttribute('aria-label')) && !vast().querySelector('.alleskl'), sig() && sig().textContent);
    sig().click(); await stil(80);
    const k = d.getElementById('keuze');
    controle('een tik op het signaal: het venster met de items per map (Golf, Werk op naam), de kop klapt niet', !!k && [...k.querySelectorAll('.pinmap, .pinitem')].map((e) => (e.classList.contains('pinmap') ? '[' + e.textContent + ']' : e.textContent)).join() === '[Golf],Baan boeken,[Werk],Aantekening,Begroting', k && k.textContent);
    [...k.querySelectorAll('.pinitem')].find((b) => b.textContent === 'Begroting').click(); await rust(1500);
    controle('een tik op een item: het venster dicht, naar die map en dat item', !d.getElementById('keuze') && w.__doen.gekozen === werk && !!d.querySelector('#doenLijst .actierij[data-id="pw001"]'), w.__doen.gekozen === werk);
    controle('in Werk: het blok Vastgezet met zijn eigen twee, en het signaal telt nu alleen Golf (1)', vast().querySelectorAll('.actierij').length === 2 && !!sig() && sig().textContent === '1', sig() && sig().textContent);
    sig().click(); await stil(80);
    controle('een tik op het signaal klapt het blok Vastgezet niet dicht', !!d.getElementById('keuze') && vast().querySelectorAll('.actierij').length === 2);
    d.querySelector('#keuze .kruis').click(); await stil(60);
    const zoek = d.getElementById('doenTekst'); zoek.value = 'Begro'; zoek.dispatchEvent(new w.Event('input')); await stil(60);
    controle('tijdens zoeken: geen signaal', !sig());
    zoek.value = ''; zoek.dispatchEvent(new w.Event('input')); await stil(60);
    w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'pg001', veld: 'vast', oud: '1', nieuw: '' }], " + JSON.stringify(golf) + "))"); await stil(80);
    controle('nergens anders meer iets vast: het signaal weg', !sig() && !!vast());
    d.getElementById('tab-mappen').click(); await stil(80);
    const pin = (id) => { const r = d.querySelector('#scherm-mappen .maprij[data-id="' + id + '"]'); const p = r && r.querySelector('.mappin'); return p ? p.textContent + '|' + p.getAttribute('aria-label') : ''; };
    controle('Mappen: achter Werk een punaise met 2, bij Golf en Huis niets', pin(werk) === '2|2 vastgezet' && pin(golf) === '' && pin(huis) === '', [pin(werk), pin(golf), pin(huis)].join(' ; '));
    { await kiesMapNaam(w, d, 'Huis'); await rust(1500); w.close(); const w2 = await start(od, undefined, idb); await rust(1500); const d2 = w2.document; d2.getElementById('tab-doen').click(); await stil(60);
      const s2 = d2.getElementById('pinElders');
      controle('na opnieuw starten: het signaal staat er (2, Werk) zonder dat een andere map ingelezen is', w2.__doen.gekozen === huis && !!s2 && s2.textContent === '2' && Array.from(w2.__doen.modellen.keys()).join() === huis, Array.from(w2.__doen.modellen.keys()).join());
      w2.close(); }
  }

  /* 5zE3. Ronde van 11 dec (194): heropenen wist het uitstellen; tags filteren op elk deel (begin eerst); de puntjes bij
     "Bezig…"; de pin-index eenmalig vullen en opruimen als een map hier weggaat. */
  if (deel('5zE3 heropenen wist uitstellen, tags op elk deel, puntjes bij bezig, pin-index vullen en opruimen (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    const maak = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.__doen.gekozen; };
    const werk = await maak('Werk'), huis = await maak('Huis'), nu = w.__doen.tijdstipTekst(new Date());
    const rec = (id) => w.__doen.itemVan(w.__doen.zoekItem(id));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iw001', velden: { naam: 'Elders uitgesteld', klaar: nu, wacht: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'it001', velden: { naam: 'Een', notitie: '#budget' } }, { actie: 'nieuw', soort: 'item', id: 'it002', velden: { naam: 'Twee', notitie: '#jaarbudget #werk' } },
      { actie: 'nieuw', soort: 'item', id: 'it003', velden: { naam: 'Drie', notitie: '#budget2027' } }], huis));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'pw001', velden: { naam: 'Begroting', vast: '1' } }], werk)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(60);
    w.eval("actieHeropenen(zoekItem('iw001'), true)"); await stil(120);
    controle('heropenen van iets dat elders is uitgesteld: weer open en niet meer uitgesteld', !rec('iw001').klaar && !rec('iw001').wacht, JSON.stringify(rec('iw001')));
    { const vak = d.getElementById('doenTekst'); vak.focus(); vak.value = '#bud'; vak.dispatchEvent(new w.Event('input')); await stil(40);
      const namen = () => [...d.querySelectorAll('#tagLijst .tagoptie .nm')].map((x) => x.textContent).join();
      controle('tags: "#bud" vindt ook jaarbudget (midden in de tag); wat ermee begint staat bovenaan', !d.getElementById('tagLijst').hidden && namen() === 'budget,budget2027,jaarbudget', namen());
      vak.value = '#'; vak.dispatchEvent(new w.Event('input')); await stil(40);
      controle('tags: alleen "#" geeft alle tags in de gewone volgorde', namen() === 'budget,budget2027,jaarbudget,werk', namen());
      vak.value = ''; vak.dispatchEvent(new w.Event('input')); vak.blur(); await stil(40); }
    { const r = w.eval("(() => { const e = document.createElement('span'); metPuntjes(e, 'Bezig…'); const a = e.textContent + '|' + e.children.length + '|' + e.lastChild.className + '|' + e.lastChild.textContent; metPuntjes(e, 'Klaar'); const k = document.createElement('button'); k.textContent = 'Nu'; const terug = bezigKnop(k, 'Bezig…'); const b = k.textContent + '|' + !!k.querySelector('.draai') + '|' + !!k.querySelector('.puntjes'); terug(); return a + ' ' + e.textContent + '|' + e.children.length + ' ' + b + ' ' + k.textContent + '|' + k.children.length; })()");
      controle('puntjes: "Bezig…" houdt zijn tekst, de … staat in een eigen deel (.puntjes); zonder … niets extra; ook op een bezige knop, en na herstel weer weg', r === 'Bezig…|1|puntjes|… Klaar|0 Bezig…|true|true Nu|0', r); }
    { const r = w.eval("(() => { KEUZES.vastIndex.lees(null); const a = vastIndexNieuw + ':' + Object.keys(vastIndex).length; pinIndexVullen(); const b = JSON.stringify(vastIndex['" + werk + "'] || null) + ':' + vastIndexNieuw + ':' + Array.from(modellen.keys()).join(); const voor = JSON.stringify(vastIndex); vastIndex = {}; pinIndexVullen(); const c = JSON.stringify(vastIndex); KEUZES.vastIndex.lees(JSON.parse(voor)); return a + ' ' + b + ' ' + c + ' ' + vastIndexNieuw; })()");
      controle('pin-index: nooit bewaard = één keer vullen uit de kopieën (Werk erbij, alleen de gekozen map blijft ingelezen); daarna niet nog eens', r === 'true:0 [["pw001","Begroting",""]]:false:' + huis + ' {} false', r); }
    await stil(200);
    { const kv = await w.__doen.kvGet('vastIndex');
      controle('pin-index: bewaard op het apparaat', !!kv && JSON.stringify(kv[werk]) === '[["pw001","Begroting",""]]', JSON.stringify(kv)); }
    { const r = w.eval("(() => { mapHierWeg('" + werk + "'); return JSON.stringify(vastIndex['" + werk + "'] || null); })()"); await stil(200);
      const kv = await w.__doen.kvGet('vastIndex');
      controle('pin-index: gaat een map hier weg, dan ook zijn regels (in het geheugen en bewaard)', r === 'null' && !(kv && kv[werk]), r + ' ' + JSON.stringify(kv)); }
    w.close();
  }

  /* 5zDQ. Rechtermuisknop op een filterknop (10 dec): een menu met de acties van vasthouden en dubbeltik (Instellingen ›
     Vegen › Filterknoppen), vasthouden eerst; alleen met een muis. */
  if (deel('5zDQ rechtermuisknop op een filter: menu met vasthouden en dubbeltik (10 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iq001', velden: { naam: 'Bellen', datum: w.__doen.datumTekst(new Date()) } }], w.__doen.gekozen)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40);
    const rechts = async (welk) => { const e = new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 60 }); d.querySelector('#doenFilters button[aria-pressed="' + (welk || 'true') + '"]').dispatchEvent(e); await stil(60); return [...d.querySelectorAll('.rijmenu [role="menuitem"]')].map((b) => b.textContent.trim()); };
    controle('zonder muis (telefoon): geen menu op een filterknop', (await rechts()).length === 0);
    w.eval('metMuis = () => true');
    controle('met een muis op een ander filter dan het gekozen: geen menu (10 dec)', (await rechts('false')).length === 0);
    const m1 = await rechts();
    controle('met een muis: het menu met eerst vasthouden (Per lijst / Eén lijst), dan dubbeltik (Op datum / A–Z)', m1.join('|') === 'Per lijst / Eén lijst|Op datum / A–Z', m1.join('|'));
    const plat0 = w.eval('platLijst');
    d.querySelector('.rijmenu [role="menuitem"]').click(); await stil(60);
    controle('een keuze doet wat vasthouden doet (de indeling wisselt) en het menu is weg', w.eval('platLijst') !== plat0 && !d.querySelector('.rijmenu'));
    w.eval("filterGebaar = { h: 'sort', d: 'sort' }"); const m2 = await rechts(); w.eval('rijMenuDicht()');
    w.eval("filterGebaar = { h: 'niets', d: 'donker' }"); const m3 = await rechts(); w.eval('rijMenuDicht()');
    w.eval("filterGebaar = { h: 'niets', d: 'niets' }"); const m4 = await rechts();
    controle('twee keer hetzelfde staat er één keer; Niets staat er niet in; alles Niets: geen menu', m2.join('|') === 'Op datum / A–Z' && m3.join('|') === 'Licht / donker' && m4.length === 0, [m2.join('|'), m3.join('|'), m4.length].join(' ; '));
    w.close();
  }

  /* 5zDP. De inbox (10 dec): ook een notitie kan in Nieuw (knop in het bewerkscherm); in het menu van een regel staat
     Naar inbox of Uit inbox, onder Welke lijst?; erin én eruit spring je naar het item. */
  if (deel('5zDP inbox: notitie in Nieuw, Naar/Uit inbox in het menu, springen (10 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); { const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis'); }
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lp001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'ip001', velden: { naam: 'Idee', soort: 'notitie', lijst: 'lp001' } }, { actie: 'nieuw', soort: 'item', id: 'ip002', velden: { naam: 'Snoeien', lijst: 'lp001', datum: vandaag } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40); w.eval("lijstenStand.filter = 'alles'; tekenLijsten()"); await stil(40);
    const blokVan = (id) => { const r = d.querySelector('#doenLijst .actierij[data-id="' + id + '"]'); return r ? r.closest('[data-blok]').dataset.blok : ''; };
    const rec = (id) => w.__doen.modelVan(huis).items.get(id);
    controle('begin: de notitie in zijn lijst', blokVan('ip001') === 'lijst:lp001' && !rec('ip001').nieuw);
    w.__doen.actieOpenen('ip001'); await stil(60);
    const kn = d.getElementById('actieNieuw');
    controle('bewerkscherm van een notitie: de inbox-knop staat er', !kn.hidden && kn.getAttribute('aria-pressed') === 'false');
    kn.click(); await stil(120);
    const r1 = d.querySelector('#doenLijst .actierij[data-id="ip001"]');
    controle('notitie naar de inbox: in het blok Nieuw en niet meer in zijn lijst; het scherm dicht en de regel licht op', rec('ip001').nieuw === '1' && blokVan('ip001') === 'nieuw' && d.querySelectorAll('#doenLijst .actierij[data-id="ip001"]').length === 1 && d.getElementById('actieScherm').hidden && !!r1 && r1.classList.contains('oplicht'), blokVan('ip001'));
    { const teken = (sel) => !!d.querySelector(sel + ' .actierij[data-id="ip001"] .innieuw');
      const inBlok = teken('#doenLijst [data-blok="nieuw"]');
      const vak = d.getElementById('doenTekst'); vak.value = 'Idee'; vak.dispatchEvent(new w.Event('input')); await stil(80);
      const bijZoeken = teken('#doenLijst');
      vak.value = ''; vak.dispatchEvent(new w.Event('input')); await stil(60);
      controle('notitie in Nieuw: het inbox-teken achter de naam bij zoeken, niet in het blok Nieuw zelf (10 dec)', !inBlok && bijZoeken, [inBlok, bijZoeken].join()); }
    w.eval("lijstenStand.filter = 'ooit'; tekenLijsten()"); await stil(40);
    controle('een notitie in Nieuw staat niet bij Ooit (zoals een actie)', !d.querySelector('#doenLijst .actierij[data-id="ip001"]'));
    w.eval("lijstenStand.filter = 'alles'; tekenLijsten()"); await stil(40);
    const menu = async (id) => { const r = d.querySelector('#doenLijst .actierij[data-id="' + id + '"]'); r.dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 50 })); await stil(60); return [...d.querySelectorAll('.rijmenu button, #rijMenu button, [role="menu"] [role="menuitem"]')]; };
    let ks = await menu('ip001');
    const namen = () => ks.map((b) => b.textContent.trim());
    controle('menu van een notitie in Nieuw: Uit inbox, direct onder Welke lijst?', namen().indexOf('Uit inbox') === namen().indexOf('Welke lijst?') + 1 && namen().indexOf('Welke lijst?') !== -1, namen().join('|'));
    ks.find((b) => b.textContent.trim() === 'Uit inbox').click(); await stil(120);
    const r2 = d.querySelector('#doenLijst .actierij[data-id="ip001"]');
    controle('Uit inbox: terug in zijn lijst, en je springt erheen (de regel licht op)', !rec('ip001').nieuw && blokVan('ip001') === 'lijst:lp001' && !!r2 && r2.classList.contains('oplicht'), blokVan('ip001'));
    ks = await menu('ip002');
    controle('menu van een actie buiten Nieuw: Naar inbox', namen().indexOf('Naar inbox') === namen().indexOf('Welke lijst?') + 1, namen().join('|'));
    ks.find((b) => b.textContent.trim() === 'Naar inbox').click(); await stil(120);
    const r3 = d.querySelector('#doenLijst .actierij[data-id="ip002"]');
    controle('Naar inbox (actie met een datum): in Nieuw, de datum blijft (11 dec), de regel licht op', rec('ip002').nieuw === '1' && !!rec('ip002').datum && blokVan('ip002') === 'nieuw' && !!r3 && r3.classList.contains('oplicht'));
    w.__doen.actieOpenen('ip002'); await stil(60);
    controle('bewerkscherm: de knop ingedrukt (staat in Nieuw)', d.getElementById('actieNieuw').getAttribute('aria-pressed') === 'true');
    d.getElementById('actieNieuw').click(); await stil(120);
    const r4 = d.querySelector('#doenLijst .actierij[data-id="ip002"]');
    controle('bewerkscherm, uit de inbox: terug in zijn lijst en je springt erheen (10 dec; sprong eerst alleen bij erin)', !rec('ip002').nieuw && blokVan('ip002') === 'lijst:lp001' && !!r4 && r4.classList.contains('oplicht'), blokVan('ip002'));
    /* Springen naar een item voorbij "Toon meer" (10 dec): het blok breidt uit tot het item erin staat. */
    { const hs = []; for (let i = 0; i < 70; i++) hs.push({ actie: 'nieuw', soort: 'item', id: 'ix' + String(100 + i), velden: { naam: 'Aaa ' + String(100 + i), lijst: 'lp001' } });
      w.__doen.handelen(w.__doen.metDoel(hs, huis)); await stil(80); w.eval('tekenLijsten()'); await stil(40);
      const voor = !!d.querySelector('#doenLijst .actierij[data-id="ip002"]'), meer = !!d.querySelector('#doenLijst [data-blok="lijst:lp001"] .meerb');
      w.eval("naarItem(gekozen, 'ip002')"); await stil(80);
      const rr = d.querySelector('#doenLijst [data-blok="lijst:lp001"] .actierij[data-id="ip002"]');
      controle('item voorbij Toon meer: eerst niet getekend; na het springen wel, en het licht op', !voor && meer && !!rr && rr.classList.contains('oplicht'), [voor, meer, !!rr].join()); }
    { w.eval('meerTerug(); platLijst = true; tekenLijsten()'); await stil(60);
      const voor = !!d.querySelector('#doenLijst .actierij[data-id="ip002"]');
      w.eval("naarItem(gekozen, 'ip002')"); await stil(80);
      const rr = d.querySelector('#doenLijst .actierij[data-id="ip002"]');
      controle('ook in Eén lijst (het blok heet daar anders): voorbij Toon meer toch gevonden', !voor && !!rr && rr.classList.contains('oplicht'), [voor, !!rr].join()); w.eval('platLijst = false'); }
    w.close();
  }

  /* 5zDO. 10 dec: het notitie-icoon in het leesvenster kopieert de notitie (zonder notitie de link); na een
     notitieknop volgt de cursor het toetsenbord (het scherm wordt daarna pas kleiner); de notitieknoppen in een venster
     zijn zonder focus echt weg; het icoon Smal venster is gevuld als het aan staat. */
  if (deel('5zDO leesvenster kopieert; cursor volgt het toetsenbord; knoppen weg zonder focus (10 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'bo001', velden: { naam: 'Bellen', notitie: 'nummer 123 #werk', link: 'https://voorbeeld.nl/a' } }, { actie: 'nieuw', soort: 'item', id: 'bo002', velden: { naam: 'Site', link: 'https://voorbeeld.nl/b' } }]); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40);
    let gekopieerd = null; Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: (x) => { gekopieerd = x; return Promise.resolve(); } } });
    const lees = async (id) => { w.__doen.sluitKeuze(); w.__doen.actieLezen(w.__doen.acties.find((a) => a.id === id)); await stil(40); return d.querySelector('#keuze .nregel > button.leeskopie'); };
    const l1 = await lees('bo001'); if (l1) l1.click(); await stil(40);
    controle('leesvenster: het notitie-icoon is een knop en kopieert de hele notitie, met de tags', !!l1 && l1.getAttribute('aria-label') === 'Notitie kopiëren' && !!l1.querySelector('svg') && gekopieerd === 'nummer 123 #werk' && [...d.querySelectorAll('.melding')].some((m) => /Notitie gekopieerd/.test(m.textContent)), String(gekopieerd));
    const l2 = await lees('bo002'); if (l2) l2.click(); await stil(40);
    controle('leesvenster zonder notitie: het icoon kopieert de link', !!l2 && l2.getAttribute('aria-label') === 'Link kopiëren' && gekopieerd === 'https://voorbeeld.nl/b', String(gekopieerd));
    w.__doen.sluitKeuze();
    w.__doen.actieOpenen('bo001'); await stil(60);
    w.eval('window.__cur = 0; cursorInBeeld = () => { window.__cur++; }');
    const knop = [...d.querySelectorAll('#actieScherm .wdkop .notknop')].find((b) => b.getAttribute('aria-label') === 'Datum bovenaan');
    knop.click(); await stil(30);
    const n0 = w.__cur; w.dispatchEvent(new w.Event('resize')); await stil(80);
    const n1 = w.__cur; d.getElementById('actieNotitie').blur(); w.dispatchEvent(new w.Event('resize')); await stil(80); w.dispatchEvent(new w.Event('resize')); await stil(80);
    controle('na een notitieknop: komt het toetsenbord (ander formaat), dan de cursor opnieuw in beeld; niet meer als de notitie de focus kwijt is', n0 >= 1 && n1 > n0 && w.__cur === n1, [n0, n1, w.__cur].join());
    const css = [...d.querySelectorAll('style')].map((x) => x.textContent).join('');
    controle('opmaak: de notitieknoppen in een venster zijn zonder focus weg; Smal venster gevuld als het aan staat', /#keuze \.kop \.notknoppen\.verstopt[^{]*\{display:none\}/.test(css) && /#kopSmal\[aria-pressed="true"\] rect\{fill:var\(--wit\)\}/.test(css));
    w.__doen.actieDicht && w.eval('bewerkStand.oud = null');
    d.getElementById('tab-instellingen').click(); await stil(40);
    const fg = [...d.querySelectorAll('[id^="filtergebaar-"]')].map((x) => x.id.slice(13));
    controle('Instellingen, filterknoppen: eerst Vasthouden, dan Dubbeltik', fg.join() === 'hLabel,h,dLabel,d', fg.join());
    w.close();
  }

  /* 5zDL. Bewerkscherm (8 dec): de inbox-knop rechts van de prullenbak zet een open actie meteen in Nieuw (de datum eraf), sluit
     het scherm en springt naar Nieuw; staat hij er al, dan gaat hij eruit. Het notitie-icoon kopieert de notitie, met een
     korte melding. */
  if (deel('5zDL bewerkscherm: inbox-knop en notitie kopiëren (8 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    const vandaag = w.__doen.datumTekst(new Date());
    w.__doen.handelen([{ actie: 'nieuw', soort: 'item', id: 'bn001', velden: { naam: 'Bellen', datum: vandaag, notitie: 'nummer 123' } }, { actie: 'nieuw', soort: 'item', id: 'bn002', velden: { naam: 'Gedachte', soort: 'notitie' } }]); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40);
    const rec = (id) => w.__doen.huidigModel().items.get(id), kn = () => d.getElementById('actieNieuw');
    w.__doen.actieOpenen('bn002'); await stil(60);
    controle('notitie: ook een inbox-knop (10 dec), niet ingedrukt', !kn().hidden && kn().getAttribute('aria-pressed') === 'false'); w.__doen.actieDicht(); await stil(30);
    w.__doen.actieOpenen('bn001'); await stil(60);
    controle('open actie: inbox-knop direct rechts van de prullenbak, niet ingedrukt', !kn().hidden && d.getElementById('actieWeg').nextElementSibling === kn() && kn().getAttribute('aria-pressed') === 'false' && kn().getAttribute('aria-label') === 'Naar inbox');
    let gekopieerd = null; Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { gekopieerd = t; return Promise.resolve(); } } });
    d.querySelector('#notitieVeld button.notkopie').click(); await stil(40);
    controle('notitie-icoon: de notitie op het klembord, melding "Notitie gekopieerd." in de blauwe tint (info)', gekopieerd === 'nummer 123' && d.getElementById('m-klembord').classList.contains('info') && /Notitie gekopieerd\./.test((d.getElementById('m-klembord') || {}).textContent || '') && !d.querySelector('#m-klembord button'));
    { const nv = d.getElementById('actieNotitie'), tagKnop = d.querySelector('#actieScherm .wdkop .notknop[aria-label="Tag"]'), was = nv.value;
      nv.focus(); tagKnop.click(); await stil(30);
      const een = nv.value, c1 = nv.selectionStart; tagKnop.click(); await stil(30);
      controle('notitieknop Tag (8 dec; 10 dec: de tweede, na de logregel): een nieuwe regel aan het eind met een #, de cursor erachter; nog een keer voegt niets toe', een === was + '\n#' && c1 === een.length && nv.value === een && [...d.querySelectorAll('#actieScherm .wdkop .notknop')][1] === tagKnop, JSON.stringify([een, nv.value]));
      nv.value = ''; nv.dispatchEvent(new w.Event('input')); tagKnop.click(); await stil(30);
      controle('Tag in een lege notitie: alleen de #', nv.value === '#', JSON.stringify(nv.value));
      nv.value = was; nv.dispatchEvent(new w.Event('input')); nv.blur(); await stil(30); }
    kn().click(); await stil(80);
    controle('inbox-knop: in Nieuw, de datum blijft (11 dec), het scherm dicht, je springt naar de regel in het blok Nieuw (licht op)', rec('bn001').nieuw === '1' && !!rec('bn001').datum && d.getElementById('actieScherm').hidden !== false && !!d.querySelector('#doenLijst [data-blok="nieuw"] .actierij[data-id="bn001"]') && d.querySelector('#doenLijst .actierij[data-id="bn001"]').classList.contains('oplicht'), JSON.stringify(rec('bn001')));
    w.__doen.actieOpenen('bn001'); await stil(60);
    controle('opnieuw geopend, staat in Nieuw: de knop ingedrukt (aan/uit; de stijl hangt aan aria-pressed), niet uitgeschakeld (8 dec)', kn().getAttribute('aria-pressed') === 'true' && !kn().disabled && /#actieNieuw\[aria-pressed="true"\]\{border-color:var\(--nieuw\);background:var\(--nieuw-vlak\)\}/.test(d.querySelector('style').textContent));
    kn().click(); await stil(80);
    controle('een tik haalt hem uit Nieuw; het scherm dicht', !rec('bn001').nieuw && !w.__doen.bewerkStand.id, JSON.stringify(rec('bn001')));
    w.__doen.handelen([{ actie: 'zet', soort: 'item', id: 'bn001', veld: 'nieuw', oud: '', nieuw: '1' }]); await stil(40);
    w.__doen.actieOpenen('bn001'); await stil(60);
    d.getElementById('actieNaam').value = 'Bellen met Jan'; d.getElementById('actieNaam').dispatchEvent(new w.Event('input')); await stil(20);
    kn().click(); await stil(80);
    controle('met wijzigingen: eerst de vraag Wijzigingen opslaan? (11 dec: weer terug)', !!d.getElementById('keuze') && /Wijzigingen opslaan/.test(d.getElementById('keuze').textContent) && rec('bn001').nieuw === '1');
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Opslaan').click(); await stil(80);
    controle('Opslaan: de naam bewaard en uit Nieuw', rec('bn001').naam === 'Bellen met Jan' && !rec('bn001').nieuw, JSON.stringify(rec('bn001')));
    /* Uit Nieuw door een bewuste keuze van de lijst (8 dec): Welke lijst? in het menu (ook Zonder lijst, ook dezelfde), en in
       het bewerkscherm een lijst kiezen en Opslaan, ook zonder dat er iets verandert. Het kruisje vraagt dan eerst. */
    { const maak = async (n) => { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, n); return w.__doen.gekozen; };
      const huis = await maak('Huis'); d.getElementById('tab-doen').click(); await stil(40);
      w.__doen.handelen([{ actie: 'nieuw', soort: 'lijst', id: 'ln001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'un001', velden: { naam: 'Een', nieuw: '1' } }, { actie: 'nieuw', soort: 'item', id: 'un002', velden: { naam: 'Twee', nieuw: '1' } }, { actie: 'nieuw', soort: 'item', id: 'un003', velden: { naam: 'Drie', nieuw: '1' } }, { actie: 'nieuw', soort: 'item', id: 'un004', velden: { naam: 'Vier', nieuw: '1' } }]); await stil(60);
      const r = (id) => w.__doen.modelVan(huis).items.get(id), kiesIn = async (naam) => { [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim().startsWith(naam)).click(); await stil(60); };
      const zonder = () => d.querySelector('#keuze .optie').textContent.trim();
      w.eval("lijstWisselen(acties.find((a) => a.id === 'un001'))"); await stil(40); await kiesIn('Tuin');
      controle('Welke lijst? (menu, vegen, dubbeltik) een lijst gekozen: lijst gezet en uit Nieuw', r('un001').lijst === 'ln001' && !r('un001').nieuw, JSON.stringify(r('un001')));
      w.eval("lijstWisselen(acties.find((a) => a.id === 'un002'))"); await stil(40); d.querySelector('#keuze .optie').click(); await stil(60);
      controle('Welke lijst?: bewust Zonder lijst gekozen (was al zonder lijst): ook uit Nieuw', !r('un002').lijst && !r('un002').nieuw, JSON.stringify(r('un002')));
      w.eval("lijstWisselen(acties.find((a) => a.id === 'un003'))"); await stil(40); w.__doen.sluitKeuze(); await stil(40);
      controle('Welke lijst? gesloten zonder keuze: blijft in Nieuw', r('un003').nieuw === '1');
      w.__doen.actieOpenen('un003'); await stil(60); d.getElementById('actieLijst').click(); await stil(40); d.querySelector('#keuze .optie').click(); await stil(60);
      d.getElementById('actieDicht').click(); await stil(40);
      const vraag = !!d.getElementById('keuze') && /Wijzigingen opslaan/.test(d.getElementById('keuze').textContent);
      [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Opslaan').click(); await stil(80);
      controle('bewerkscherm: Zonder lijst gekozen (niets veranderd): het kruisje vraagt eerst; Opslaan haalt hem uit Nieuw', vraag && !r('un003').nieuw && !r('un003').lijst, vraag + JSON.stringify(r('un003')));
      w.__doen.actieOpenen('un004'); await stil(60); d.getElementById('actieOpslaan').click(); await stil(80);
      controle('bewerkscherm: Opslaan zonder iets te kiezen: blijft in Nieuw', r('un004').nieuw === '1'); }
    w.close();
  }
};
