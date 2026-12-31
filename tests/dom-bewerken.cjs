'use strict';
/* DOM-tests: bewerkscherm en leesvenster. Draaien via doen-dom.cjs (DEEL=<nummer of woord> werkt zoals altijd). */
const { maakMap, html, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, kiesMapNaam, J, R, FORMAAT, zetKeuze , titelbalkVink } = require('./hulp-dom.cjs');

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
    const maak = (n) => maakMap(w, d, n);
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
    /* Alleen een tik op de knop Tag (12 dec): er staat een losse # onderaan, maar dat is geen wijziging. */
    wE.__doen.actieOpenen(id); await stil(30);
    { const nt = dE.getElementById('actieNotitie'), voor = nt.value; nt.focus(); [...dE.querySelectorAll('#actieScherm .notknop')].find((b) => b.getAttribute('aria-label') === 'Tag').click(); await stil(30);
      const metHek = /(^|\n)#$/.test(nt.value) && nt.value !== voor;
      await esc(); await esc(); // de eerste Escape stopt het bewerken (15 dec: focus in de notitie, zoals in de browser), de tweede sluit
      controle('alleen de knop Tag getikt: een # op de laatste regel, maar wegtikken vraagt niets en bewaart niets', metHek && dE.getElementById('actieScherm').hidden && !dE.getElementById('keuze') && (wE.__doen.acties.find((a) => a.id === id).notitie || '') === wE.eval('schoonNotitie(' + JSON.stringify(voor) + ')'), JSON.stringify(nt.value)); }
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
    { const h = wK.__doen.wachtrij.filter((x) => x.actie === 'terug').pop(); controle('… en de handeling zegt wat er getypt was, en wat er eerst stond', !!h && JSON.stringify(h.zelf) === '{"notitie":""}', JSON.stringify(h)); }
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
    controle('actie: drie notitieknoppen in de kop, na de wisselknop (10 dec: log en tag; 13 dec: opsomming; regel boven en onder zijn weg), alleen iconen met een label; geen label Notitie (1 dec)', [...sch.querySelectorAll('.wdkop .notknop')].map((b) => b.getAttribute('aria-label') + (b.textContent.trim() ? '!' : '')).join() === 'Datum bovenaan,Tag,Vet,Lijstje'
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
    controle('dag: knoppen Wk, Mnd, Kw., ½ jr, Jr, alle te kiezen; de toelichting erboven (1 dec)', knoppen() === 'Wk,Mnd,Kw.,½ jr,Jr,Na afr.' && d.getElementById('herhaalUitleg').nextElementSibling === d.getElementById('herhaalSoort'), knoppen());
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
    controle('maand: aan kiest elke maand; Wk grijs', knoppen() === 'Wk-,Mnd,Kw.,½ jr,Jr,Na afr.' && w.__doen.bewerkStand.herhaal === 'maand', knoppen());
    [...d.querySelectorAll('#herhaalSoort button')].find((b) => b.textContent === '½ jr').click(); await stil(20);
    controle('maand: "Elk half jaar: mrt en sep" (1 dec, kort)', d.getElementById('herhaalUitleg').textContent === 'Elk half jaar: mrt en sep', d.getElementById('herhaalUitleg').textContent);
    d.getElementById('actieDicht').click(); await stil(20); [...d.getElementById('keuze').querySelectorAll('.knop')][0].click(); await stil(20);
    w.__doen.actieOpenen(id('Week')); await stil(30);
    await aan(); const wk = knoppen(); await aan(); d.getElementById('actieDicht').click(); await stil(20);
    w.__doen.actieOpenen(id('Jaar')); await stil(30);
    await aan(); const jr = knoppen(); const jh = w.__doen.bewerkStand.herhaal; await aan(); d.getElementById('actieDicht').click(); await stil(20);
    controle('week en jaar: alleen Wk of Jr te kiezen, de rest grijs; jaar aan = elk jaar', wk === 'Wk,Mnd-,Kw.-,½ jr-,Jr-,Na afr.' && jr === 'Wk-,Mnd-,Kw.-,½ jr-,Jr,Na afr.' && jh === 'jaar', wk + ' / ' + jr);
    controle('botsingsmelding: "elk kwartaal", "elk half jaar"', w.eval("waardeTekst('herhaal', 'kwartaal') + '|' + waardeTekst('herhaal', 'halfjaar')") === 'elk kwartaal|elk half jaar');
    w.close();
  }
  if (deel('5z9c bewerkscherm: kop, datumveld, iconen in de velden; compacte modus alleen voor de onderschriften (1 dec)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    await (async () => { const w0 = await start(od, null, idb); await rust(1500); await w0.__doen.kvSet('compact', '1'); w0.close(); })();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    controle('compacte modus: een bewaarde keuze geldt (per apparaat), de schakelaar staat aan', d.body.classList.contains('compact') && d.getElementById('swCompact').getAttribute('aria-checked') === 'true');
    controle('instellingen: Volgende week vanaf staat boven de Weergave (4 dec)', !!(d.getElementById('volgendeWeek').compareDocumentPosition(d.getElementById('swCompact')) & 4));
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
    controle('kop: wisselknop, lezen (6 dec: links), de notitieknoppen, het rondje (11 dec), punaise, !, ↓ (4 dec; wisselen met de notitieknoppen), kruisje; de soort alleen voor de schermlezer', knoppen() === 'actieOmzetten,Datum bovenaan,Tag,Vet,Lijstje,actieAfronden,actieVolg,Vastzetten,actiePrio,actieDicht'
      && d.getElementById('actieKop').classList.contains('vh') && d.getElementById('actieKop').textContent === 'Actie' && [...kop.querySelectorAll('.notknop')].every((b) => b.classList.contains('icoonknop')), knoppen());
    const om = d.getElementById('actieOmzetten');
    controle('wisselknop bij een actie: gevuld rondje met vinkje (wat het is; 4 dec), Omzetten naar notitie; onderin geen omzetknop meer', om.getAttribute('aria-label') === 'Omzetten naar notitie' && !!om.querySelector('circle[fill="#334E68"]') && !!om.querySelector('path[d="M7.6 12.4l3.2 3.2 5.6-6.4"][stroke="#FFFFFF"]') && !om.querySelector('path[d="M4 2h11l5 5v15H4z"]')
      && !d.querySelector('#balk-actie #actieOmzetten') && [...d.querySelectorAll('#balk-actie .bewerkknoppen > :not([hidden])')].map((b) => b.id).join() === 'actieWeg,actieNieuw,actieOpslaan' && !d.getElementById('actieTerug'));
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


  /* 5zGI. Herhalen: Vast schema of Na afronden (bij een dag en bij een periode); opgeslagen in herhaalNa; afvinken telt
     dan vanaf vandaag. */
  if (deel('5zGI herhalen na afronden in het bewerkscherm')) {
    const od = onedrive('actie;Filter vervangen;datum=2027-03-05\nactie;Week;datum=2027-W10\n');
    const w = await start(od); await rust(1500); const d = w.document;
    const a = (n) => w.__doen.acties.find((x) => x.naam === n), rec = (n) => w.eval('itemVan')(a(n));
    const na = () => d.getElementById('herhaalNaAan'), aan = () => na().getAttribute('aria-checked') === 'true', regel = (naam) => { const e = [...d.querySelectorAll('#doenLijst .actierij')].find((x) => x.textContent.includes(naam)).querySelector('.herhaalt'); return e.textContent + (e.innerHTML.includes('M12 9v6M9 12h6') ? ' plus' : ''); };
    w.__doen.actieOpenen(a('Filter vervangen').id); await stil(30);
    d.getElementById('herhaalAan').click(); await stil(20);
    [...d.querySelectorAll('#herhaalSoort button')].find((b) => b.textContent === 'Kw.').click(); await stil(20);
    controle('dag met herhalen: de zesde knop, onder Herh., is Na afr. en staat uit', !!na() && na() === d.getElementById('herhaalSoort').lastElementChild && d.getElementById('herhaalSoort').children.length === d.getElementById('wanneerSoort').children.length && !aan());
    na().click(); await stil(20);
    controle('Na afronden gekozen: de toelichting zegt het', aan() && /^Elk kwartaal na afronden/.test(d.getElementById('herhaalUitleg').textContent), d.getElementById('herhaalUitleg').textContent);
    d.getElementById('actieOpslaan').click(); await stil(60);
    controle('opgeslagen: herhaalNa staat aan', rec('Filter vervangen').herhaalNa === '1' && rec('Filter vervangen').herhaal === 'kwartaal'); controle('in de lijst het herhaalicoon met een plusje', / plus$/.test(regel('Filter vervangen')), regel('Filter vervangen'));
    w.__doen.actieLezen(a('Filter vervangen')); await stil(40); controle('ook in het leesvenster staat het erbij', /Elk kwartaal na afronden/.test(d.getElementById('keuze').textContent), d.getElementById('keuze').textContent); w.eval('sluitKeuze()'); await stil(30);
    w.__doen.actieOpenen(a('Filter vervangen').id); await stil(30);
    controle('weer openen: Na afronden staat gekozen; niets gewijzigd', aan() && !w.eval('bewerkGewijzigd()'));
    na().click(); await stil(20);
    controle('alleen Na afr. uitzetten telt als wijziging', w.eval('bewerkGewijzigd()'));
    w.eval('actieDicht()'); await stil(30); if (d.getElementById('keuze')) { const n = [...d.querySelectorAll('#keuze button')].find((b) => /Weggooien/.test(b.textContent)); if (n) n.click(); await stil(30); }
    w.__doen.actieOpenen(a('Week').id); await stil(30);
    d.getElementById('herhaalAan').click(); await stil(20);
    controle('een week (geen dag): ook daar de knop (19 dec), en hij staat uit', !!na() && !aan() && !/na afronden/.test(d.getElementById('herhaalUitleg').textContent));
    na().click(); await stil(20);
    controle('… Na afronden gekozen: de toelichting zegt het', /na afronden/.test(d.getElementById('herhaalUitleg').textContent), d.getElementById('herhaalUitleg').textContent);
    d.getElementById('actieOpslaan').click(); await stil(60);
    controle('… opgeslagen: herhaalNa staat aan bij de week', rec('Week').herhaalNa === '1' && rec('Week').herhaal === 'week' && rec('Week').datum === '2027-W10');
    w.__doen.actieOpenen(a('Week').id); await stil(30); na().click(); await stil(20); d.getElementById('actieOpslaan').click(); await stil(60); controle('een vast schema: het gewone herhaalicoon', !rec('Week').herhaalNa && !/ plus$/.test(regel('Week')), regel('Week'));
    /* Terwijl het openstaat zet een ander apparaat het aan. */
    w.__doen.actieOpenen(a('Week').id); await stil(30); w.eval("handelen([{ actie: 'zet', soort: 'item', b: '', id: bewerkStand.id, veld: 'herhaalNa', oud: '', nieuw: '1' }]); afgeleid(); actieBijwerken()"); await stil(40); controle('van een ander apparaat: het scherm volgt', aan() && !w.eval('bewerkGewijzigd()')); w.eval('actieDicht()'); await stil(30);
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
    controle('leesvenster: links alleen het oog; rechts Bewaren als tekst, het potlood en het kruisje; geen Nieuw, geen punaise of prioriteit', lees === 'oogicoon,button,button,x' && !inLinks, lees + ' nieuw links: ' + inLinks);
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
    await maakMap(w, d, 'Huis');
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
    { const vl = () => d.querySelector('#keuze .kop .lsvolg'), nk = () => d.querySelector('#keuze .kop .notknoppen'), ne = d.getElementById('lzNotitie');
      const rust0 = !!vl() && !vl().hidden; ne.focus(); await stil(20); const typ = vl().hidden && !nk().classList.contains('verstopt') && !!d.querySelector('#keuze .kop .kruis');
      ne.blur(); await stil(20);
      controle('Gedaan-venster (14 dec): tijdens het typen in de notitie maakt de vlag plaats voor de notitieknoppen (zoals de knoppen in het bewerkscherm); het kruisje blijft; daarna is de vlag terug', rust0 && typ && !vl().hidden && nk().classList.contains('verstopt'), [rust0, typ, vl().hidden].join()); }
    w.eval('sluitKeuze()'); w.__doen.actieOpenen('is004'); await stil(60);
    controle('een item dat al gedaan is: geen rondje, niet in het bewerkvenster van Gedaan en niet in het bewerkscherm', inGedaan && !kn());
    w.close();
  }

  /* 5zDT. In de inbox is een eigen status (11 dec): erin zetten laat datum en herhalen staan; de knop in het bewerkscherm
     slaat op zonder vraag, zet om, sluit en springt; Opslaan haalt hem er alleen uit bij een andere lijst, datum of map. */
  if (deel('5zDT inbox als eigen status: datum blijft, de knop slaat op zonder vraag (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date()), later = w.__doen.verschuif(vandaag, 9, 'dag');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lt001', velden: { naam: 'Klussen' } },
      { actie: 'nieuw', soort: 'item', id: 'it001', velden: { naam: 'Vuilnis', datum: vandaag, herhaal: 'week', lijst: 'lt001' } },
      { actie: 'nieuw', soort: 'item', id: 'it002', velden: { naam: 'Bellen', inbox: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'it003', velden: { naam: 'Schilderen', inbox: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'it004', velden: { naam: 'Dakgoot', inbox: '1', datum: later } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const rec = (id) => w.__doen.modelVan(huis).items.get(id), kn = () => d.getElementById('actieNieuw');
    const blokVan = (id) => { const r = d.querySelector('#doenLijst .actierij[data-id="' + id + '"]'); const b = r && r.closest('[data-blok]'); return b ? b.dataset.blok : ''; };
    const naam = (t) => { const nv = d.getElementById('actieNaam'); nv.value = t; nv.dispatchEvent(new w.Event('input')); };
    controle('een item met een datum kan in de inbox staan: in het blok Nieuw, met zijn datum in de regel', blokVan('it004') === 'nieuw' && !!d.querySelector('#doenLijst .actierij[data-id="it004"] .wanneer'), blokVan('it004'));
    w.__doen.actieOpenen('it001'); await stil(60);
    controle('knop bij een item buiten de inbox: Naar inbox, uit', kn().getAttribute('aria-label') === 'Naar inbox' && kn().getAttribute('aria-pressed') === 'false', kn().getAttribute('aria-label'));
    naam('Vuilnis buiten'); w.eval("lijstenStand.filter = 'nu'");
    kn().click(); await stil(60);
    const vraag1 = !!d.getElementById('keuze') && /Wijzigingen opslaan/.test(d.getElementById('keuze').textContent) && !rec('it001').inbox && rec('it001').naam === 'Vuilnis';
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Opslaan').click(); await stil(120);
    const r1 = rec('it001');
    controle('en je springt naar het item: vanuit het filter Nu naar Alles, waar Nieuw staat', w.eval('lijstenStand.filter') === 'alles', w.eval('lijstenStand.filter'));
    controle('Naar inbox met een wijziging in het scherm: eerst de vraag; Opslaan: opgeslagen, scherm dicht, in de inbox, geen melding Ongedaan maken; datum, herhalen en lijst blijven', vraag1 && d.getElementById('actieScherm').hidden && !d.getElementById('keuze') && !d.querySelector('#meldingen button') && r1.naam === 'Vuilnis buiten' && r1.inbox === '1' && r1.datum === vandaag && r1.herhaal === 'week' && r1.lijst === 'lt001', JSON.stringify(r1));
    controle('en hij staat in het blok Nieuw', blokVan('it001') === 'nieuw', blokVan('it001'));
    w.__doen.actieOpenen('it001'); await stil(60);
    controle('knop bij een item in de inbox: Uit inbox, aan', kn().getAttribute('aria-label') === 'Uit inbox' && kn().getAttribute('aria-pressed') === 'true');
    kn().click(); await stil(120);
    controle('Uit inbox: één tik, terug in zijn lijst met alles zoals het was', !rec('it001').inbox && rec('it001').datum === vandaag && rec('it001').herhaal === 'week' && blokVan('it001') === 'lijst:lt001', blokVan('it001'));
    w.__doen.actieOpenen('it002'); await stil(60);
    kn().click(); await stil(120);
    controle('Uit inbox zonder lijst: direct, zonder tussenvraag, in Lijst?', !rec('it002').inbox && d.getElementById('actieScherm').hidden && blokVan('it002') === 'lijst:', blokVan('it002'));
    w.__doen.actieOpenen('it003'); await stil(60);
    naam('Schilderen kozijn'); d.getElementById('actieOpslaan').click(); await stil(120);
    controle('Opslaan met alleen een andere naam: blijft in de inbox', rec('it003').naam === 'Schilderen kozijn' && rec('it003').inbox === '1', JSON.stringify(rec('it003')));
    w.__doen.actieOpenen('it003'); await stil(60);
    w.eval("bewerkStand.datum = '" + later + "'"); d.getElementById('actieOpslaan').click(); await stil(120);
    controle('Opslaan met een andere datum: uit de inbox', rec('it003').datum === later && !rec('it003').inbox, JSON.stringify(rec('it003')));
    w.__doen.actieOpenen('it004'); await stil(60);
    w.eval("bewerkStand.lijst = 'lt001'"); d.getElementById('actieOpslaan').click(); await stil(120);
    controle('Opslaan met een andere lijst: uit de inbox, de datum blijft', rec('it004').lijst === 'lt001' && !rec('it004').inbox && rec('it004').datum === later, JSON.stringify(rec('it004')));
    w.__doen.actieOpenen('it004'); await stil(60);
    naam(''); kn().click(); await stil(60); [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Opslaan').click(); await stil(120);
    controle('een fout in het scherm (lege naam), na Opslaan in de vraag: niets gedaan en het scherm blijft open', !d.getElementById('actieScherm').hidden && !rec('it004').inbox && rec('it004').naam === 'Dakgoot');
    naam('Dakgoot'); d.getElementById('actieOpslaan').click(); await stil(120);
    controle('daarna gewoon Opslaan: niet alsnog in de inbox', !rec('it004').inbox, JSON.stringify(rec('it004')));
    w.__doen.actieOpenen('it004'); await stil(60);
    naam('Dakgoot schoon'); kn().click(); await stil(60);
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Weggooien').click(); await stil(120);
    controle('met een wijziging en Weggooien: de naam niet bewaard, wel in de inbox, het scherm dicht en de regel in Nieuw', rec('it004').naam === 'Dakgoot' && rec('it004').inbox === '1' && d.getElementById('actieScherm').hidden && blokVan('it004') === 'nieuw', JSON.stringify(rec('it004')));
    w.close();
  }

  /* 5zDY. De kop van het bewerkscherm (11 dec): rondje, vlag (afronden en volgen), de punaise en één knop met een menu
     voor de prioriteit (Belangrijk, Neutraal, Onbelangrijk), in plaats van ! en ↓ los. De vlag zet het rondje mee aan.
     In het bewerkvenster van een gedaan item: de vlagknop Volgen. */
  if (deel('5zDY kop bewerkscherm: vlag naast het rondje, punaise los, prioriteit met een menu (11 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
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

  /* 5zDQ. Rechtermuisknop op een filterknop (10 dec): een menu met de acties van vasthouden en dubbeltik (Instellingen ›
     Vegen › Filterknoppen), vasthouden eerst; alleen met een muis. */
  if (deel('5zDQ rechtermuisknop op een filter: menu met vasthouden en dubbeltik (10 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iq001', velden: { naam: 'Bellen', datum: w.__doen.datumTekst(new Date()) } }], w.__doen.gekozen)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40);
    const rechts = async (welk) => { const e = new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 60 }); d.querySelector('#doenFilters button[aria-pressed="' + (welk || 'true') + '"]').dispatchEvent(e); await stil(60); return [...d.querySelectorAll('.rijmenu [role="menuitem"]')].map((b) => b.textContent.trim()); };
    controle('zonder muis (telefoon): geen menu op een filterknop', (await rechts()).length === 0);
    w.eval('metMuis = () => true');
    controle('met een muis op een ander filter dan het gekozen: geen menu (10 dec)', (await rechts('false')).length === 0);
    w.eval("filterGebaar = { h: 'indeling', d: 'donker' }"); // 17 dec: vasthouden staat standaard op Niets
    const m1 = await rechts();
    controle('met een muis: het menu met eerst vasthouden (Per lijst / Eén lijst), dan dubbeltik (Licht / donker)', m1.join('|') === 'Per lijst / Eén lijst|Licht / donker', m1.join('|'));
    const plat0 = w.eval('platLijst');
    d.querySelector('.rijmenu [role="menuitem"]').click(); await stil(60);
    controle('een keuze doet wat vasthouden doet (de indeling wisselt) en het menu is weg', w.eval('platLijst') !== plat0 && !d.querySelector('.rijmenu'));
    w.eval("filterGebaar = { h: 'indeling', d: 'indeling' }"); const m2 = await rechts(); w.eval('rijMenuDicht()');
    w.eval("filterGebaar = { h: 'niets', d: 'donker' }"); const m3 = await rechts(); w.eval('rijMenuDicht()');
    w.eval("filterGebaar = { h: 'niets', d: 'niets' }"); const m4 = await rechts();
    controle('twee keer hetzelfde staat er één keer; Niets staat er niet in; alles Niets: geen menu', m2.join('|') === 'Per lijst / Eén lijst' && m3.join('|') === 'Licht / donker' && m4.length === 0, [m2.join('|'), m3.join('|'), m4.length].join(' ; '));
    w.close();
  }

  /* 5zDP. De inbox (10 dec): ook een notitie kan in Nieuw (knop in het bewerkscherm); in het menu van een regel staat
     Naar inbox of Uit inbox, onder Welke lijst?; erin én eruit spring je naar het item. */
  if (deel('5zDP inbox: notitie in Nieuw, Naar/Uit inbox in het menu, springen (10 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, vandaag = w.__doen.datumTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lp001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'ip001', velden: { naam: 'Idee', soort: 'notitie', lijst: 'lp001' } }, { actie: 'nieuw', soort: 'item', id: 'ip002', velden: { naam: 'Snoeien', lijst: 'lp001', datum: vandaag } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40); w.eval("lijstenStand.filter = 'alles'; tekenLijsten()"); await stil(40);
    const blokVan = (id) => { const r = d.querySelector('#doenLijst .actierij[data-id="' + id + '"]'); return r ? r.closest('[data-blok]').dataset.blok : ''; };
    const rec = (id) => w.__doen.modelVan(huis).items.get(id);
    controle('begin: de notitie in zijn lijst', blokVan('ip001') === 'lijst:lp001' && !rec('ip001').inbox);
    w.__doen.actieOpenen('ip001'); await stil(60);
    const kn = d.getElementById('actieNieuw');
    controle('bewerkscherm van een notitie: de inbox-knop staat er', !kn.hidden && kn.getAttribute('aria-pressed') === 'false');
    kn.click(); await stil(120);
    const r1 = d.querySelector('#doenLijst .actierij[data-id="ip001"]');
    controle('notitie naar de inbox: in het blok Nieuw en niet meer in zijn lijst; het scherm dicht en de regel licht op', rec('ip001').inbox === '1' && blokVan('ip001') === 'nieuw' && d.querySelectorAll('#doenLijst .actierij[data-id="ip001"]').length === 1 && d.getElementById('actieScherm').hidden && !!r1 && r1.classList.contains('oplicht'), blokVan('ip001'));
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
    controle('Uit inbox: terug in zijn lijst, en je springt erheen (de regel licht op)', !rec('ip001').inbox && blokVan('ip001') === 'lijst:lp001' && !!r2 && r2.classList.contains('oplicht'), blokVan('ip001'));
    ks = await menu('ip002');
    controle('menu van een actie buiten Nieuw: Naar inbox', namen().indexOf('Naar inbox') === namen().indexOf('Welke lijst?') + 1, namen().join('|'));
    ks.find((b) => b.textContent.trim() === 'Naar inbox').click(); await stil(120);
    const r3 = d.querySelector('#doenLijst .actierij[data-id="ip002"]');
    controle('Naar inbox (actie met een datum): in Nieuw, de datum blijft (11 dec), de regel licht op', rec('ip002').inbox === '1' && !!rec('ip002').datum && blokVan('ip002') === 'nieuw' && !!r3 && r3.classList.contains('oplicht'));
    w.__doen.actieOpenen('ip002'); await stil(60);
    controle('bewerkscherm: de knop ingedrukt (staat in Nieuw)', d.getElementById('actieNieuw').getAttribute('aria-pressed') === 'true');
    d.getElementById('actieNieuw').click(); await stil(120);
    const r4 = d.querySelector('#doenLijst .actierij[data-id="ip002"]');
    controle('bewerkscherm, uit de inbox: terug in zijn lijst en je springt erheen (10 dec; sprong eerst alleen bij erin)', !rec('ip002').inbox && blokVan('ip002') === 'lijst:lp001' && !!r4 && r4.classList.contains('oplicht'), blokVan('ip002'));
    /* Springen naar een item voorbij "Toon meer" (10 dec): het blok breidt uit tot het item erin staat. */
    { const hs = []; for (let i = 0; i < 70; i++) hs.push({ actie: 'nieuw', soort: 'item', id: 'ix' + String(100 + i), velden: { naam: 'Aaa ' + String(100 + i), lijst: 'lp001', datum: '2020-01-06' } }); // te laat: vóór ip002 (18 dec: altijd op datum)
      w.__doen.handelen(w.__doen.metDoel(hs, huis)); await stil(80); w.eval('tekenLijsten()'); await stil(40);
      const voor = !!d.querySelector('#doenLijst .actierij[data-id="ip002"]'), meer = !!d.querySelector('#doenLijst [data-blok="lijst:lp001"] .meerb');
      w.eval("naarItem(gekozen, 'ip002')"); await stil(80);
      const rr = d.querySelector('#doenLijst [data-blok="lijst:lp001"] .actierij[data-id="ip002"]');
      controle('item voorbij Toon meer: eerst niet getekend; na het springen wel, en het licht op', !voor && meer && !!rr && rr.classList.contains('oplicht'), [voor, meer, !!rr].join()); }
    { w.eval('lijstenStand.max.clear(); platLijst = true; tekenLijsten()'); await stil(60);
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
    controle('opmaak: de notitieknoppen in een venster zijn zonder focus weg; (Smal venster heeft sinds 13 dec een eigen icoon per stand)', /#keuze \.kop \.notknoppen\.verstopt[^{]*\{display:none\}/.test(css));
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
    controle('inbox-knop: in Nieuw, de datum blijft (11 dec), het scherm dicht, je springt naar de regel in het blok Nieuw (licht op)', rec('bn001').inbox === '1' && !!rec('bn001').datum && d.getElementById('actieScherm').hidden !== false && !!d.querySelector('#doenLijst [data-blok="nieuw"] .actierij[data-id="bn001"]') && d.querySelector('#doenLijst .actierij[data-id="bn001"]').classList.contains('oplicht'), JSON.stringify(rec('bn001')));
    w.__doen.actieOpenen('bn001'); await stil(60);
    controle('opnieuw geopend, staat in Nieuw: de knop ingedrukt (aan/uit; de stijl hangt aan aria-pressed), niet uitgeschakeld (8 dec)', kn().getAttribute('aria-pressed') === 'true' && !kn().disabled); // 16 dec: geen vlak meer, het icoon zelf is gevuld (zie hieronder)
    { const nieuw = w.eval('KLEUR.nieuw'), svg = kn().querySelector('svg');
      controle('staat in Nieuw: het icoon gevuld in de kleur van Nieuw, zoals in de lijst; geen vlak achter de knop (16 dec)', !!svg && svg.querySelector('path').getAttribute('fill') === nieuw && !/actieNieuw\[aria-pressed="true"\]\{[^}]*background/.test(d.querySelector('style').textContent), kn().innerHTML.slice(0, 200)); }
    kn().click(); await stil(80);
    controle('een tik haalt hem uit Nieuw; het scherm dicht', !rec('bn001').inbox && !w.__doen.bewerkStand.id, JSON.stringify(rec('bn001')));
    w.__doen.handelen([{ actie: 'zet', soort: 'item', id: 'bn001', veld: 'inbox', oud: '', nieuw: '1' }]); await stil(40);
    w.__doen.actieOpenen('bn001'); await stil(60);
    d.getElementById('actieNaam').value = 'Bellen met Jan'; d.getElementById('actieNaam').dispatchEvent(new w.Event('input')); await stil(20);
    kn().click(); await stil(80);
    controle('met wijzigingen: eerst de vraag Wijzigingen opslaan? (11 dec: weer terug)', !!d.getElementById('keuze') && /Wijzigingen opslaan/.test(d.getElementById('keuze').textContent) && rec('bn001').inbox === '1');
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Opslaan').click(); await stil(80);
    controle('Opslaan: de naam bewaard en uit Nieuw', rec('bn001').naam === 'Bellen met Jan' && !rec('bn001').inbox, JSON.stringify(rec('bn001')));
    /* Uit Nieuw door een bewuste keuze van de lijst (8 dec): Welke lijst? in het menu (ook Zonder lijst, ook dezelfde), en in
       het bewerkscherm een lijst kiezen en Opslaan, ook zonder dat er iets verandert. Het kruisje vraagt dan eerst. */
    { const maak = (n) => maakMap(w, d, n);
      const huis = await maak('Huis'); d.getElementById('tab-doen').click(); await stil(40);
      w.__doen.handelen([{ actie: 'nieuw', soort: 'lijst', id: 'ln001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'un001', velden: { naam: 'Een', inbox: '1' } }, { actie: 'nieuw', soort: 'item', id: 'un002', velden: { naam: 'Twee', inbox: '1' } }, { actie: 'nieuw', soort: 'item', id: 'un003', velden: { naam: 'Drie', inbox: '1' } }, { actie: 'nieuw', soort: 'item', id: 'un004', velden: { naam: 'Vier', inbox: '1' } }]); await stil(60);
      const r = (id) => w.__doen.modelVan(huis).items.get(id), kiesIn = async (naam) => { [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim().startsWith(naam)).click(); await stil(60); };
      const zonder = () => d.querySelector('#keuze .optie').textContent.trim();
      w.eval("lijstWisselen(acties.find((a) => a.id === 'un001'))"); await stil(40); await kiesIn('Tuin');
      controle('Welke lijst? (menu, vegen, dubbeltik) een lijst gekozen: lijst gezet en uit Nieuw', r('un001').lijst === 'ln001' && !r('un001').inbox, JSON.stringify(r('un001')));
      w.eval("lijstWisselen(acties.find((a) => a.id === 'un002'))"); await stil(40); d.querySelector('#keuze .optie').click(); await stil(60);
      controle('Welke lijst?: bewust Zonder lijst gekozen (was al zonder lijst): ook uit Nieuw', !r('un002').lijst && !r('un002').inbox, JSON.stringify(r('un002')));
      w.eval("lijstWisselen(acties.find((a) => a.id === 'un003'))"); await stil(40); w.__doen.sluitKeuze(); await stil(40);
      controle('Welke lijst? gesloten zonder keuze: blijft in Nieuw', r('un003').inbox === '1');
      w.__doen.actieOpenen('un003'); await stil(60); d.getElementById('actieLijst').click(); await stil(40); d.querySelector('#keuze .optie').click(); await stil(60);
      d.getElementById('actieDicht').click(); await stil(40);
      const vraag = !!d.getElementById('keuze') && /Wijzigingen opslaan/.test(d.getElementById('keuze').textContent);
      [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Opslaan').click(); await stil(80);
      controle('bewerkscherm: Zonder lijst gekozen (niets veranderd): het kruisje vraagt eerst; Opslaan haalt hem uit Nieuw', vraag && !r('un003').inbox && !r('un003').lijst, vraag + JSON.stringify(r('un003')));
      w.__doen.actieOpenen('un004'); await stil(60); d.getElementById('actieOpslaan').click(); await stil(80);
      controle('bewerkscherm: Opslaan zonder iets te kiezen: blijft in Nieuw', r('un004').inbox === '1'); }
    w.close();
  }
  /* 5zEG. Opsommingen in een notitie (13 dec): een regel met streepje en spatie krijgt in beeld een bolletje (het
     bestand blijft gewone tekst); een derde notitieknop Opsomming; Enter gaat door met een streepje. */
  if (deel('5zEG opsommingen in een notitie (13 dec)')) {
    const od = onedrive('actie;Boodschappen;notitie=x\nactie;Gewoon;notitie=y\n');
    const w = await start(od); await rust(800); const d = w.document;
    const act = (naam) => w.__doen.acties.find((a) => a.naam === naam), BOL = '• ';
    w.__doen.handelen([{ actie: 'zet', soort: 'item', id: act('Boodschappen').id, veld: 'notitie', oud: 'x', nieuw: 'Voor zaterdag:\n- melk\n- kaas en brood\nBon bewaren' }, { actie: 'zet', soort: 'item', id: act('Gewoon').id, veld: 'notitie', oud: 'y', nieuw: 'Een regel\ntwee - geen opsomming' }]); await stil(60);
    d.getElementById('tab-doen').click(); await stil(60); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(60);
    const rij = (naam) => d.querySelector('#scherm-doen .actierij[data-id="' + act(naam).id + '"]');
    const rt = rij('Boodschappen').querySelector('.ntekst');
    controle('in de lijst: gewone tekst met een bolletje voor elke opsommingsregel (geen blokken: de regel is één regel hoog)', rt.textContent === 'Voor zaterdag:\n' + BOL + 'melk\n' + BOL + 'kaas en brood\nBon bewaren' && rt.children.length === 0, JSON.stringify(rt.textContent));
    controle('het bestand blijft gewone tekst: de notitie zelf houdt het streepje', act('Boodschappen').notitie === 'Voor zaterdag:\n- melk\n- kaas en brood\nBon bewaren', JSON.stringify(act('Boodschappen').notitie));
    w.eval("actieLezen(acties.find((x) => x.naam === 'Boodschappen'))"); await stil(40);
    const lt = d.querySelector('#keuze .ntekst');
    controle('leesvenster: elke opsommingsregel een eigen blok met een bolletje, de gewone regels ervoor en erna als tekst', !!lt && [...lt.children].map((c) => c.className + ':' + c.textContent).join('|') === 'nrun:Voor zaterdag:|nbol:' + BOL + 'melk|nbol:' + BOL + 'kaas en brood|nrun:Bon bewaren', lt ? [...lt.children].map((c) => c.className + ':' + c.textContent).join('|') : 'geen');
    w.__doen.sluitKeuze(); await stil(20);
    w.eval("actieLezen(acties.find((x) => x.naam === 'Gewoon'))"); await stil(40);
    const lg = d.querySelector('#keuze .ntekst');
    controle('zonder opsomming verandert er niets: één stuk tekst, een streepje midden in een regel blijft een streepje', !!lg && lg.children.length === 0 && lg.textContent === 'Een regel\ntwee - geen opsomming', lg ? lg.textContent : 'geen');
    w.__doen.sluitKeuze(); await stil(20);
    w.__doen.actieOpenen(act('Gewoon').id); await stil(40);
    const lijstSoort = (naam) => ({ click: () => { d.querySelector('#actieScherm .notlijst').click(); const it = [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent.trim() === naam); if (it) it.click(); }, querySelector: (q) => d.querySelector('#actieScherm .notlijst').querySelector(q), textContent: '' }); // 17 dec: de lijstsoorten in het menuutje van de lijstknop
    const nt = d.getElementById('actieNotitie'), knop = (naam) => (['Opsomming', 'Nummer', 'Vinklijst'].includes(naam) ? lijstSoort(naam) : [...d.querySelectorAll('#actieScherm .notknop')].find((b) => b.getAttribute('aria-label') === naam));
    controle('bewerkscherm: drie notitieknoppen, de derde Opsomming (icoon met label); het tekstvak toont het streepje', [...d.querySelectorAll('#actieScherm .notknop')].map((b) => b.getAttribute('aria-label')).join() === 'Datum bovenaan,Tag,Vet,Lijstje' && !!knop('Opsomming').querySelector('svg') && knop('Opsomming').textContent === '');
    nt.focus(); nt.setSelectionRange(14, 14); knop('Opsomming').click(); await stil(30);
    controle('Opsomming: een streepje voor de regel met de cursor, de cursor schuift mee', nt.value === 'Een regel\n- twee - geen opsomming' && nt.selectionStart === 16 && d.activeElement === nt, JSON.stringify(nt.value) + ' ' + nt.selectionStart);
    knop('Opsomming').click(); await stil(30);
    controle('nog een keer: het streepje is weer weg', nt.value === 'Een regel\ntwee - geen opsomming' && nt.selectionStart === 14, JSON.stringify(nt.value) + ' ' + nt.selectionStart);
    const enter = () => { const e = new w.InputEvent('beforeinput', { inputType: 'insertLineBreak', bubbles: true, cancelable: true }); nt.dispatchEvent(e); return e.defaultPrevented; };
    nt.setSelectionRange(9, 9); const gewoon = enter();
    controle('Enter op een gewone regel: gewoon Enter (niets tegengehouden, niets veranderd)', gewoon === false && nt.value === 'Een regel\ntwee - geen opsomming');
    nt.value = '- melk'; nt.dispatchEvent(new w.Event('input', { bubbles: true })); nt.setSelectionRange(6, 6); const e1 = enter(); await stil(20);
    controle('Enter op een opsommingsregel: de nieuwe regel begint met een streepje, de cursor erachter', e1 === true && nt.value === '- melk\n- ' && nt.selectionStart === 9, JSON.stringify(nt.value) + ' ' + nt.selectionStart);
    const e2 = enter(); await stil(20);
    controle('Enter op een lege opsommingsregel: het streepje gaat weg (einde van de opsomming)', e2 === true && nt.value === '- melk\n' && nt.selectionStart === 7, JSON.stringify(nt.value) + ' ' + nt.selectionStart);
    d.getElementById('actieOpslaan').click(); await stil(80);
    controle('opslaan: de notitie is "- melk"', act('Gewoon').notitie === '- melk', JSON.stringify(act('Gewoon').notitie));
    /* Alleen de knop Opsomming getikt en weer weg: geen wijziging, geen vraag (zoals de knop Tag). */
    w.__doen.actieOpenen(act('Boodschappen').id); await stil(40);
    { const n2 = d.getElementById('actieNotitie'); n2.focus(); n2.setSelectionRange(n2.value.length, n2.value.length); n2.setRangeText('\n', n2.value.length, n2.value.length, 'end'); knop('Opsomming').click(); await stil(30);
      const metStreep = /\n- $/.test(n2.value);
      for (let i = 0; i < 2; i++) { d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await stil(80); } // eerst stopt het bewerken
      controle('een los streepje onderaan is geen wijziging: wegtikken vraagt niets', metStreep && d.getElementById('actieScherm').hidden && !d.getElementById('keuze'), JSON.stringify(n2.value)); }
    /* Het venster van een Gedaan-regel heeft dezelfde knoppen. */
    w.close();
  }
  /* 5zEH. Genummerde lijstjes en de schakelaar Lijstjes (13 dec): "1. tekst" is een genummerde regel; Enter telt
     door en schuift de regels eronder op; een vierde notitieknop Nummer; Instellingen › Notities › Lijstjes. */
  if (deel('5zEH genummerde lijstjes en de schakelaar Lijstjes (13 dec)')) {
    const od = onedrive('actie;Stappen;notitie=x\nactie;Leeg\n');
    const w = await start(od); await rust(800); const d = w.document;
    const act = (naam) => w.__doen.acties.find((a) => a.naam === naam), BOL = '• ';
    w.__doen.handelen([{ actie: 'zet', soort: 'item', id: act('Stappen').id, veld: 'notitie', oud: 'x', nieuw: 'Zo:\n1. open de kraan\n2. wacht\n- los' }]); await stil(60);
    d.getElementById('tab-doen').click(); await stil(60); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(60);
    const rijTekst = () => d.querySelector('#scherm-doen .actierij[data-id="' + act('Stappen').id + '"] .ntekst').textContent;
    controle('in de lijst: het nummer zoals getypt, het streepje als bolletje', rijTekst() === 'Zo:\n1. open de kraan\n2. wacht\n' + BOL + 'los', JSON.stringify(rijTekst()));
    const lees = async () => { w.eval("actieLezen(acties.find((x) => x.naam === 'Stappen'))"); await stil(40); const lt = d.querySelector('#keuze .ntekst'), uit = lt ? [...lt.children].map((c) => c.className + ':' + [...c.children].map((k) => k.className + '=' + k.textContent).join('+') + ':' + c.textContent).join('|') : 'geen:' + (d.querySelector('#keuze .ntekst') || {}).textContent; const plat = lt ? lt.children.length === 0 && lt.textContent : ''; w.__doen.sluitKeuze(); await stil(20); return [uit, plat]; };
    const l1 = await lees();
    controle('leesvenster: een genummerde regel is een eigen blok, het nummer in een eigen vak (de tekst springt eronder in)', l1[0] === 'nrun::Zo:|nnum:nr=1. +=open de kraan:1. open de kraan|nnum:nr=2. +=wacht:2. wacht|nbol:nr=' + BOL + '+=los:' + BOL + 'los', l1[0]);
    w.__doen.actieOpenen(act('Leeg').id); await stil(40);
    const lijstSoort = (naam) => ({ click: () => { d.querySelector('#actieScherm .notlijst').click(); const it = [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent.trim() === naam); if (it) it.click(); }, querySelector: (q) => d.querySelector('#actieScherm .notlijst').querySelector(q), textContent: '' }); // 17 dec: de lijstsoorten in het menuutje van de lijstknop
    let nt = d.getElementById('actieNotitie'); const knop = (naam) => (['Opsomming', 'Nummer', 'Vinklijst'].includes(naam) ? lijstSoort(naam) : [...d.querySelectorAll('#actieScherm .notknop')].find((b) => b.getAttribute('aria-label') === naam));
    const enter = () => { const e = new w.InputEvent('beforeinput', { inputType: 'insertLineBreak', bubbles: true, cancelable: true }); nt.dispatchEvent(e); return e.defaultPrevented; };
    const zet = (tekst, pos) => { nt.value = tekst; nt.dispatchEvent(new w.Event('input', { bubbles: true })); nt.focus(); nt.setSelectionRange(pos, pos); };
    controle('vierde notitieknop Nummer (icoon met label)', !!knop('Nummer') && !!knop('Nummer').querySelector('svg') && knop('Nummer').textContent === '');
    zet('kraan', 3); knop('Nummer').click(); await stil(30);
    controle('Nummer op een gewone regel: "1. " ervoor, de cursor schuift mee', nt.value === '1. kraan' && nt.selectionStart === 6, JSON.stringify(nt.value) + ' ' + nt.selectionStart);
    knop('Nummer').click(); await stil(30);
    controle('nog een keer: het nummer is weg', nt.value === 'kraan' && nt.selectionStart === 3, JSON.stringify(nt.value) + ' ' + nt.selectionStart);
    zet('4. a\nb', 6); knop('Nummer').click(); await stil(30);
    controle('Nummer onder een genummerde regel: telt door (5)', nt.value === '4. a\n5. b', JSON.stringify(nt.value));
    zet('- melk', 6); knop('Nummer').click(); await stil(30); const naNum = nt.value; knop('Opsomming').click(); await stil(30);
    controle('Nummer op een opsommingsregel vervangt het streepje, en Opsomming op een genummerde regel het nummer', naNum === '1. melk' && nt.value === '- melk', naNum + ' / ' + nt.value);
    zet('1. a\n2. b\n3. c\nslot', 4); const e1 = enter(); await stil(20);
    controle('Enter in een genummerd lijstje: de nieuwe regel krijgt 2, de regels eronder schuiven op, de cursor staat achter het nieuwe nummer', e1 === true && nt.value === '1. a\n2. \n3. b\n4. c\nslot' && nt.selectionStart === 8, JSON.stringify(nt.value) + ' ' + nt.selectionStart);
    const e2 = enter(); await stil(20);
    controle('Enter op die lege genummerde regel: het nummer gaat weg, de rest blijft staan (geen hernummeren)', e2 === true && nt.value === '1. a\n\n3. b\n4. c\nslot' && nt.selectionStart === 5, JSON.stringify(nt.value) + ' ' + nt.selectionStart);
    d.getElementById('actieDicht').click(); await stil(60); { const nee = [...d.querySelectorAll('#keuze button')].find((b) => /Niet opslaan|Weggooien|Nee/.test(b.textContent)); if (nee) nee.click(); await stil(60); }
    /* Lijstjes is geen instelling meer: altijd aan, ook als er nog een oude uit-stand bewaard is. */
    controle('geen keuze Lijstjes meer in Instellingen', !d.getElementById('lijstjesKeuze') && !('lijstjes' in w.eval('KEUZES')));
    w.close();
    { const w2 = await start(od, { lijstjes: '0' }); await rust(800); w2.__doen.actieOpenen(w2.__doen.acties.find((x) => x.naam === 'Leeg').id); await stil(40); const n2 = w2.document.getElementById('actieNotitie');
      n2.focus(); n2.value = '- melk'; n2.selectionStart = n2.selectionEnd = 6; const e = new w2.InputEvent('beforeinput', { inputType: 'insertLineBreak', bubbles: true, cancelable: true }); n2.dispatchEvent(e);
      controle('een oude bewaarde uit-stand telt niet: Enter in een opsomming zet weer een streepje', e.defaultPrevented && n2.value === '- melk\n- ', JSON.stringify(n2.value)); w2.close(); }
  }
  /* 5zEI. Vet, de leesstand in het bewerkscherm en kopiëren met opmaak (13 dec). */
  if (deel('5zEI vet, leesstand in het bewerkscherm, kopiëren met opmaak (13 dec)')) {
    const od = onedrive('actie;Schilder;notitie=x\nactie;Kaal;notitie=gewoon\nactie;Leeg\n');
    const w = await start(od); await rust(800); const d = w.document;
    const act = (naam) => w.__doen.acties.find((a) => a.naam === naam), BOL = '• ';
    const NOOT = '*Let op:* na vijf uur\n- verf *wit*\n5 * 3';
    w.__doen.handelen([{ actie: 'zet', soort: 'item', id: act('Schilder').id, veld: 'notitie', oud: 'x', nieuw: NOOT }]); await stil(60);
    d.getElementById('tab-doen').click(); await stil(60); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(60);
    const rijN = () => d.querySelector('#scherm-doen .actierij[data-id="' + act('Schilder').id + '"] .ntekst');
    const vorm = (el) => [...el.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : n.tagName === 'B' ? '<' + n.textContent + '>' : '{' + n.className + ':' + [...n.childNodes].map((k) => (k.nodeType === 3 ? k.textContent : k.tagName === 'B' ? '<' + k.textContent + '>' : '(' + [...k.childNodes].map((q) => (q.tagName === 'B' ? '<' + q.textContent + '>' : q.textContent)).join('') + ')')).join('') + '}')).join('');
    controle('in de lijst: vet is vet (b), de sterretjes zijn weg; een rekensom blijft staan; het bolletje staat ervoor', vorm(rijN()) === '<Let op:> na vijf uur\n' + BOL + 'verf <wit>\n5 * 3', vorm(rijN()));
    w.eval("actieLezen(acties.find((x) => x.naam === 'Schilder'))"); await stil(40);
    controle('leesvenster: vet in een gewone regel en in een opsommingsregel', vorm(d.querySelector('#keuze .ntekst')) === '{nrun:<Let op:> na vijf uur}{nbol:(' + BOL + ')(verf <wit>)}{nrun:5 * 3}', vorm(d.querySelector('#keuze .ntekst')));
    w.__doen.sluitKeuze(); await stil(20);
    controle('het bestand blijft gewone tekst (sterretjes en streepje)', act('Schilder').notitie === NOOT);
    /* Leesstand in het bewerkscherm. */
    w.__doen.actieOpenen(act('Schilder').id); await stil(60);
    let nt = d.getElementById('actieNotitie'); const lees = () => nt.parentNode.querySelector('.notlees'), leest = () => nt.parentNode.classList.contains('leest');
    controle('bewerkscherm: de notitie staat in leesstand (opgemaakt, het tekstvak verborgen), als alleen-lezen tekstvak "Notitie, Enter om te bewerken"', leest() && vorm(lees()) === '{nrun:<Let op:> na vijf uur}{nbol:(' + BOL + ')(verf <wit>)}{nrun:5 * 3}' && lees().getAttribute('role') === 'textbox' && lees().getAttribute('aria-readonly') === 'true' && lees().getAttribute('aria-label') === 'Notitie, Enter om te bewerken' && lees().tabIndex === 0, leest() + ' ' + (lees() ? vorm(lees()) : 'geen'));
    /* De tik: het stukje tekst onder de tik kent zijn plek ("wit" begint op plek 29 van de getypte tekst). */
    { const b = [...lees().querySelectorAll('b')].find((x) => x.textContent === 'wit'), knoop = b.firstChild;
      /* Met de muis zit er tijd tussen indrukken en loslaten; in die tijd mag de tekst niet opnieuw opgebouwd worden, anders
         is het aangeklikte stukje weg en komt de klik niet aan (13 dec, gemeld door de gebruiker). */
      b.dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true })); await stil(40);
      controle('na het indrukken van de muis op de opgemaakte notitie staat hetzelfde stukje tekst er nog (de klik komt aan)', lees().contains(knoop) && b.isConnected);
      d.caretPositionFromPoint = () => ({ offsetNode: knoop, offset: 2 });
      lees().dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: 10, clientY: 10 })); await stil(30);
      controle('een tik op de notitie: het tekstvak met de focus, de cursor op de plek van de tik (in "wit", na de i)', !leest() && d.activeElement === nt && nt.selectionStart === NOOT.indexOf('wit') + 2 && nt.value === NOOT, [leest(), d.activeElement && d.activeElement.id, nt.selectionStart].join(' '));
      delete d.caretPositionFromPoint; }
    nt.blur(); await stil(40);
    controle('het veld verlaten: weer leesstand', leest());
    lees().dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await stil(30);
    controle('Enter op de leesstand: het tekstvak, de cursor aan het eind', !leest() && d.activeElement === nt && nt.selectionStart === NOOT.length);
    nt.value = NOOT + '\n1. erbij'; nt.dispatchEvent(new w.Event('input', { bubbles: true })); nt.blur(); await stil(40);
    controle('na een wijziging toont de leesstand de nieuwe tekst', leest() && /\{nnum:\(1\. \)\(erbij\)\}$/.test(vorm(lees())), vorm(lees()));
    { nt.setSelectionRange(0, 0); d.querySelector('#actieScherm .notlijst').click(); await stil(20); [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent.trim() === 'Opsomming').click(); await stil(40); // 17 dec: via het menuutje van de lijstknop
      controle('een notitieknop vanuit de leesstand: eerst het tekstvak, dan het teken', !leest() && /^- \*Let op:\*/.test(nt.value), nt.value.slice(0, 20)); }
    d.getElementById('actieDicht').click(); await stil(60); { const nee = [...d.querySelectorAll('#keuze button')].find((b) => /Niet opslaan|Weggooien|Nee/.test(b.textContent)); if (nee) nee.click(); await stil(60); }
    w.__doen.actieOpenen(act('Leeg').id); await stil(60); nt = d.getElementById('actieNotitie');
    { w.__doen.actieOpenen(act('Schilder').id); await stil(60); nt = d.getElementById('actieNotitie'); const was = leest(); nt.focus(); await stil(20);
      controle('de app geeft het tekstvak zelf de focus (een verborgen vak kan dat niet krijgen): eerst uit de leesstand', was && !leest() && d.activeElement === nt, [was, leest(), d.activeElement && d.activeElement.id].join(' '));
      d.getElementById('actieDicht').click(); await stil(60); w.__doen.actieOpenen(act('Leeg').id); await stil(60); nt = d.getElementById('actieNotitie'); }
    controle('een lege notitie: meteen het tekstvak (er valt niets te lezen)', !leest());
    d.getElementById('actieDicht').click(); await stil(60);
    /* Het venster van een Gedaan-regel volgt dezelfde instelling. */
    /* Kopiëren: altijd de gewone tekst zoals in Doen (14 dec; de opgemaakte versie ernaast is weg). */
    const klem = []; Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: (x) => { klem.push(['tekst', x]); return Promise.resolve(); }, write: (items) => { klem.push(['beide', items[0]]); return Promise.resolve(); } } });
    w.ClipboardItem = function (delen) { this.delen = delen; }; w.eval('var ClipboardItem = window.ClipboardItem');
    w.__doen.actieOpenen(act('Schilder').id); await stil(60);
    d.querySelector('#actieScherm .notkopie').click(); await stil(60);
    { const k = klem.pop(); controle('notitie met opmaak kopiëren: alleen de gewone tekst, met de tekens zoals in Doen (- , *vet*), geen opgemaakte versie', !!k && k[0] === 'tekst' && k[1] === NOOT && !klem.some((x) => x[0] === 'beide') && /Notitie gekopieerd\./.test((d.getElementById('m-klembord') || {}).textContent || ''), JSON.stringify(k)); }
    d.getElementById('actieDicht').click(); await stil(60);
    /* Instellingen › Notities: alleen Taglijstje; eerst lezen, lijstjes en vet altijd. */
    d.getElementById('tab-instellingen').click(); await stil(80);
    controle('Instellingen › Notities: alleen Taglijstje (Notitie in bewerkscherm, Lijstjes en Vet zijn weg)', [...d.querySelectorAll('[data-klap="notities"] .label, [data-klap="notities"] .label2')].map((x) => x.textContent).join() === 'Taglijstje' && !('vet' in w.eval('KEUZES')) && !('notitieLezen' in w.eval('KEUZES')));
    /* Het tweede venster leest van OneDrive: eerst moet de notitie daar staan (op een snelle machine was dit venster al dicht vóór het versturen). */
    for (let i = 0; i < 200 && !Object.values(od.bestanden).some((b) => String(b.tekst || '').includes(JSON.stringify(NOOT).slice(1, -1))); i++) await slaap(30);
    controle('de notitie staat op OneDrive', Object.values(od.bestanden).some((b) => String(b.tekst || '').includes(JSON.stringify(NOOT).slice(1, -1))));
    w.close();
    { const w2 = await start(od, { vet: '0', notitieLezen: '0' }); await rust(800); const d2 = w2.document; w2.__doen.tekenLijsten(); await stil(60);
      const r2 = d2.querySelector('#scherm-doen .actierij[data-id="' + w2.__doen.acties.find((x) => x.naam === 'Schilder').id + '"] .ntekst');
      w2.__doen.actieOpenen(w2.__doen.acties.find((x) => x.naam === 'Schilder').id); await stil(60);
      controle('oude bewaarde standen tellen niet: vet blijft vet en de notitie opent in de leesstand', !!r2 && !!r2.querySelector('b') && d2.getElementById('actieNotitie').parentNode.classList.contains('leest'), [!!r2, r2 && r2.innerHTML.slice(0, 80)].join()); w2.close(); }
  }

  /* 5zES. Bewerken van een notitie aan en uit (13 dec): het potlood onder het notitie-icoon, het rechtermuismenu in de
     notitie en Escape in twee stappen; het automatisch aangaan bij een tik blijft (5zEI). */
  if (deel('5zES notitie: potlood, rechtermuismenu en Escape in twee stappen (13 dec)')) {
    const od = onedrive('actie;Leeg\nactie;Kort;notitie=een regel\n');
    const w = await start(od); await rust(800); const d = w.document;
    const act = (naam) => w.__doen.acties.find((a) => a.naam === naam);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'sch01', velden: { naam: 'Schilder', notitie: '*Let op:* bellen\n- verf' } }], w.__doen.gekozen)); await stil(80);
    w.__doen.actieOpenen(act('Leeg').id); await stil(80);
    let nt = d.getElementById('actieNotitie'); const pot = () => nt.parentNode.querySelector('.notbewerk'), leest = () => nt.parentNode.classList.contains('leest');
    const kl = (k) => nt.parentNode.classList.contains(k), ic = () => nt.parentNode.querySelector('.notkopie');
    controle('een lege notitie: geen potlood, het notitie-icoon blijft', !!pot() && pot().hidden === true && !kl('bewerkt'));
    nt.focus(); await stil(60);
    controle('ook niet als de cursor in de lege notitie staat', d.activeElement === nt && pot().hidden === true && !kl('bewerkt')); nt.blur(); await stil(40);
    w.__doen.actieDicht(); await stil(60);
    /* Altijd één icoon (13 dec): in rust het notitie-icoon, tijdens het bewerken het potlood op dezelfde plek. */
    for (const naam of ['Kort', 'Schilder']) {
      w.__doen.actieOpenen(act(naam).id); await stil(80); nt = d.getElementById('actieNotitie'); nt.blur(); await stil(40);
      controle(naam + ' in rust (leesstand): alleen het notitie-icoon, geen potlood', leest() && pot().hidden === true && !kl('bewerkt') && !!ic() && pot().getAttribute('aria-label') === 'Bewerken stoppen' && !!pot().querySelector('svg') && !pot().hasAttribute('aria-pressed'));
      nt.parentNode.querySelector('.notlees').click(); await stil(60);
      controle(naam + ' bewerken aan (tik in de tekst): het potlood staat er, het notitie-icoon maakt plaats', d.activeElement === nt && pot().hidden === false && kl('bewerkt') && ic().compareDocumentPosition(pot()) === 4);
      pot().click(); await stil(60);
      controle(naam + ': een tik op het potlood stopt het bewerken, het notitie-icoon is terug', leest() && d.activeElement !== nt && pot().hidden === true && !kl('bewerkt'));
      if (naam === 'Kort') { w.__doen.actieDicht(); await stil(60); }
    }
    /* Escape in twee stappen. */
    nt.parentNode.querySelector('.notlees').click(); await stil(60);
    nt.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await stil(80);
    controle('Escape tijdens het bewerken: het bewerken stopt (leesstand), het scherm blijft open', leest() && d.activeElement !== nt && !d.getElementById('actieScherm').hidden && pot().hidden === true);
    d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await stil(120);
    controle('de volgende Escape sluit het scherm', d.getElementById('actieScherm').hidden || !d.getElementById('actieNotitie'), String(d.getElementById('actieScherm').hidden));
    /* Het rechtermuismenu. */
    w.__doen.actieOpenen(act('Schilder').id); await stil(80); nt = d.getElementById('actieNotitie'); nt.blur(); await stil(40);
    const lees = () => nt.parentNode.querySelector('.notlees'), menu = () => d.querySelector('.rijmenu'), items = () => [...menu().querySelectorAll('button')].map((b) => b.textContent.trim() + (b.getAttribute('aria-checked') === 'true' ? '*' : '')).join();
    const rechts = (el, o) => el.dispatchEvent(new w.MouseEvent('contextmenu', Object.assign({ bubbles: true, cancelable: true, clientX: 60, clientY: 200 }, o || {})));
    rechts(lees()); await stil(40);
    controle('zonder muis (telefoon): geen eigen menu in de notitie', !menu());
    w.eval('metMuis = () => true');
    rechts(lees(), { shiftKey: true }); await stil(40);
    controle('Shift met de rechtermuisknop: geen eigen menu', !menu());
    rechts(lees()); await stil(40);
    controle('rechtermuisknop in de leesstand: Bewerken (zonder vinkje), datum en tijd bij elkaar, Tag apart, dan de lijstjes, met lijnen ertussen (zonder sneltoets, 14 dec)', !!menu() && items() === 'Bewerken,Datum bovenaan,Datum invoegen,Tijd invoegen,Tag,Vet,Opsomming,Nummer,Vinklijst' && menu().querySelectorAll('.menulijn').length === 3 && !!menu().querySelector('.menulijn + button') && [...menu().children].map((x) => (x.classList.contains('menulijn') ? '|' : x.textContent.trim())).join(',') === 'Bewerken,|,Datum bovenaan,Datum invoegen,Tijd invoegen,|,Tag,|,Vet,Opsomming,Nummer,Vinklijst', menu() ? items() : 'geen menu');
    [...menu().querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('Opsomming')).click(); await stil(80);
    controle('Opsomming uit het menu vanuit de leesstand: bewerken gaat aan en de regel met de cursor (de laatste, al een opsomming) wisselt zijn streepje', !leest() && d.activeElement === nt && nt.value === '*Let op:* bellen\nverf', JSON.stringify(nt.value));
    rechts(nt); await stil(40);
    controle('rechtermuisknop tijdens het bewerken: Bewerken met een vinkje', !!menu() && /^Bewerken\*,/.test(items()), menu() ? items() : 'geen menu');
    menu().querySelector('button').click(); await stil(80);
    controle('Bewerken uit het menu: terug in de leesstand', leest() && d.activeElement !== nt);
    w.close();
  }

  /* 5zEZ. Gedaan-venster (14 dec, gemeld): iets wijzigen en dan Terugzetten of Opnieuw liet de wijzigingen verdwijnen.
     Nu, zoals het bewerkscherm: eerst Wijzigingen opslaan? (Opslaan of Weggooien, daarna gaat het door; het kruisje van de
     vraag = verder bewerken). Ook bij het kruisje, naast het venster tikken en Escape. De prullenbak vraagt niets. */
  if (deel('5zEZ Gedaan-venster: Wijzigingen opslaan? bij Terugzetten, Opnieuw en sluiten (14 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, nu = w.__doen.tijdstipTekst(new Date(Date.now() - 3600000)), gisteren = w.__doen.verschuif(w.__doen.datumTekst(new Date()), -1, 'dag') + 'T08:00';
    w.__doen.handelen(w.__doen.metDoel(['gz001', 'gz002', 'gz003', 'gz004', 'gz005', 'gz006', 'gz007'].map((id, i) => ({ actie: 'nieuw', soort: 'item', id, velden: { naam: 'Klaar ' + (i + 1), klaar: nu } }))
      .concat([{ actie: 'archief', soort: 'archief', id: 'hz001', naam: 'Fiets', tijd: gisteren }]), huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const rec = (id) => w.__doen.modelVan(huis).items.get(id), keuze = () => d.getElementById('keuze');
    const isVraag = () => !!keuze() && /Wijzigingen opslaan/.test(keuze().textContent), knop = (t) => [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === t);
    const open = async (id, bron) => { w.eval('sluitKeuze()'); w.eval("gedaanBewerken('" + id + "'" + (bron ? ", 'item'" : '') + ')'); await stil(60); };
    const zet = (sel, t) => { const v = d.querySelector(sel); v.value = t; v.dispatchEvent(new w.Event('input')); };
    const terugKnop = () => d.querySelector('#keuze .opnknop');
    await open('gz001', true); zet('#lzNaam', 'Klaar een nieuw'); terugKnop().click(); await stil(60);
    controle('Terugzetten met een gewijzigde naam: eerst de vraag; het item is nog gedaan, met de oude naam', isVraag() && !!rec('gz001').klaar && rec('gz001').naam === 'Klaar 1', keuze() && keuze().textContent);
    knop('Opslaan').click(); await stil(120);
    controle('Opslaan: de nieuwe naam bewaard en het item teruggezet (open)', !rec('gz001').klaar && rec('gz001').naam === 'Klaar een nieuw' && !isVraag(), JSON.stringify([rec('gz001').naam, rec('gz001').klaar]));
    d.getElementById('tab-doen').click(); await stil(40);
    await open('gz002', true); zet('#lzNotitie', 'achteraf aangevuld'); terugKnop().click(); await stil(60); knop('Weggooien').click(); await stil(120);
    controle('Weggooien: teruggezet zonder de wijziging', !rec('gz002').klaar && (rec('gz002').notitie || '') === '', JSON.stringify(rec('gz002')));
    d.getElementById('tab-doen').click(); await stil(40);
    await open('gz003', true); zet('#lzNaam', 'Nog bezig'); terugKnop().click(); await stil(60); d.querySelector('#keuze .kop .kruis').click(); await stil(80);
    controle('het kruisje van de vraag: verder bewerken; het venster terug met wat je typte, niets veranderd', !!d.getElementById('lzNaam') && d.getElementById('lzNaam').value === 'Nog bezig' && !!rec('gz003').klaar && rec('gz003').naam === 'Klaar 3', d.getElementById('lzNaam') && d.getElementById('lzNaam').value);
    zet('#lzNaam', ''); terugKnop().click(); await stil(60); knop('Opslaan').click(); await stil(120);
    controle('Opslaan met een fout (lege naam): niet teruggezet, het venster blijft (terug) met de melding', !!d.getElementById('lzNaam') && !!rec('gz003').klaar && /Geef een naam/.test(d.getElementById('meldingen').textContent));
    await open('gz004', true); terugKnop().click(); await stil(80);
    controle('Terugzetten zonder wijziging: geen vraag, meteen teruggezet', !isVraag() && !rec('gz004').klaar);
    d.getElementById('tab-doen').click(); await stil(40);
    await open('gz005', true); zet('#lzNaam', 'Anders'); d.querySelector('#keuze .kop .kruis').click(); await stil(60);
    const v1 = isVraag(); knop('Weggooien').click(); await stil(80);
    controle('het kruisje met een wijziging: eerst de vraag; Weggooien: dicht, niets veranderd', v1 && !keuze() && rec('gz005').naam === 'Klaar 5' && !!rec('gz005').klaar);
    await open('gz005', true); zet('#lzNaam', 'Anders'); keuze().dispatchEvent(new w.MouseEvent('click', { bubbles: true })); await stil(60);
    const v2 = isVraag(); knop('Opslaan').click(); await stil(80);
    controle('naast het venster tikken met een wijziging: de vraag; Opslaan: bewaard, nog gedaan, dicht', v2 && !keuze() && rec('gz005').naam === 'Anders' && !!rec('gz005').klaar);
    await open('gz006', true); zet('#lzNaam', 'Via Escape'); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await slaap(200); await stil(60);
    const v3 = isVraag(); if (v3) knop('Weggooien').click(); await stil(80);
    controle('Escape (en de terugknop) met een wijziging: de vraag', v3 && rec('gz006').naam === 'Klaar 6');
    await open('gz006', true); d.querySelector('#keuze .kop .kruis').click(); await stil(60);
    controle('het kruisje zonder wijziging: gewoon dicht', !keuze());
    await open('gz007', true); zet('#lzNaam', 'Weg ermee'); d.querySelector('#keuze .prul').click(); await stil(80);
    controle('de prullenbak vraagt niets (verwijdert toch)', !isVraag() && !rec('gz007'));
    w.eval('sluitKeuze()'); d.querySelectorAll('#meldingen .melding').forEach((m) => m.remove());
    await open('hz001', false); zet('#lzNaam', 'Fiets plakken'); terugKnop().click(); await stil(60);
    const v4 = isVraag(); knop('Opslaan').click(); await stil(150);
    const nieuwItem = w.__doen.acties.find((a) => a.b === huis && a.naam === 'Fiets plakken' && a.open);
    controle('Opnieuw (archief) met een gewijzigde naam: de vraag; Opslaan: de regel heet anders en het nieuwe item ook', v4 && w.__doen.modelVan(huis).archief.get('hz001').naam === 'Fiets plakken' && !!nieuwItem, JSON.stringify([v4, w.__doen.modelVan(huis).archief.get('hz001').naam, !!nieuwItem]));
    w.close();
  }

  /* 5zFB. Sneltoetsen in het bewerkscherm en het Gedaan-venster (14 dec): Alt+N naar de notitie; Alt+L, T, O, G doen wat
     de notitieknoppen doen, ook vanuit een ander veld. Op Lijsten blijven Alt+L, N, O van de weergave. */
  if (deel('5zFB sneltoetsen voor de notitie: Alt+N, L, T, O, G (14 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen, gisteren = w.__doen.verschuif(w.__doen.datumTekst(new Date()), -1, 'dag') + 'T08:00';
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'sn001', velden: { naam: 'Verven', notitie: 'eerst schuren\nwit' } },
      { actie: 'archief', soort: 'archief', id: 'sh001', naam: 'Fiets', tijd: gisteren }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const alt = (code) => { const e = new w.KeyboardEvent('keydown', { key: code.slice(-1).toLowerCase(), code, altKey: true, bubbles: true, cancelable: true }); (d.activeElement || d.body).dispatchEvent(e); return e.defaultPrevented; };
    const indeling0 = w.eval('platLijst'), sort0 = w.eval('JSON.stringify(lijstenStand.sorteer || null)');
    w.__doen.actieOpenen('sn001'); await stil(80);
    const nt = d.getElementById('actieNotitie'), naam = d.getElementById('actieNaam');
    naam.focus(); await stil(20);
    const genomen = alt('KeyN'); await stil(40);
    controle('Alt+N vanuit de naam: naar de notitie, bewerken aan, de cursor aan het eind', genomen && d.activeElement === nt && nt.selectionStart === nt.value.length && !nt.parentNode.classList.contains('leest'), (d.activeElement && d.activeElement.id) + ' ' + nt.selectionStart);
    naam.focus(); await stil(20); alt('KeyO'); await stil(40);
    controle('Alt+O, Alt+G en (in de notitie) geen tag meer met Alt+T: Opsomming en Nummer hebben geen toets meer (zelf typen)', d.activeElement === naam && nt.value === 'eerst schuren\nwit', JSON.stringify(nt.value));
    nt.focus(); nt.setSelectionRange(nt.value.length, nt.value.length); alt('KeyG'); await stil(40);
    controle('Alt+G doet in de notitie niets', nt.value === 'eerst schuren\nwit');
    alt('KeyL'); await stil(40);
    controle('Alt+L: de datum bovenaan (de log)', nt.value.startsWith(w.eval('datumKort(new Date())')), JSON.stringify(nt.value));
    { nt.value = 'bel om uur'; nt.setSelectionRange(4, 4); nt.dispatchEvent(new w.Event('input')); alt('KeyD'); await stil(40); const dk = w.eval('datumKort(new Date())');
      controle('Alt+D: alleen de datum, zoals bij de log (dd-mm en een spatie), op de plek van de cursor', nt.value === 'bel ' + dk + 'om uur' && nt.selectionStart === 4 + dk.length, JSON.stringify(nt.value)); }
    controle('Alt+D in het bewerkscherm: niet licht/donker', !d.documentElement.classList.contains('donker'));
    { nt.value = 'gebeld'; nt.setSelectionRange(0, 0); nt.dispatchEvent(new w.Event('input')); alt('KeyT'); await stil(40); const n = new Date(), t = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0') + ' ';
      controle('Alt+T: de tijd (uu:mm en een spatie) op de plek van de cursor', nt.value === t + 'gebeld' && !nt.value.includes('#'), JSON.stringify(nt.value)); }
    controle('de weergave van Lijsten (Alt+L, Alt+O) is niet veranderd', w.eval('platLijst') === indeling0 && w.eval('JSON.stringify(lijstenStand.sorteer || null)') === sort0);
    w.eval('actieDicht()'); await stil(60);
    { const v = d.getElementById('keuze'); if (v) [...v.querySelectorAll('.knop')].find((b) => b.textContent === 'Weggooien').click(); await stil(60); }
    controle('op Lijsten (geen bewerkscherm): de toetsen zijn niet van de notitie', w.eval('notitieVanNu()') === null && d.getElementById('actieScherm').hidden);
    /* Datum en tijd invoegen ook uit het rechtermuismenu (14 dec). */
    { w.__doen.actieOpenen('sn001'); await stil(80); const v = d.getElementById('actieNotitie'); v.focus(); v.value = 'bel om'; v.setSelectionRange(4, 4); v.dispatchEvent(new w.Event('input'));
      w.eval('metMuis = () => true'); v.dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 200 })); await stil(40);
      [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent.trim() === 'Tijd invoegen').click(); await stil(40);
      const n = new Date(), t = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0') + ' ';
      controle('rechtermuismenu, Tijd invoegen: de tijd op de plek van de cursor', v.value === 'bel ' + t + 'om', JSON.stringify(v.value));
      v.setSelectionRange(0, 0); v.dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 200 })); await stil(40);
      [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent.trim() === 'Datum invoegen').click(); await stil(40);
      controle('rechtermuismenu, Datum invoegen: de datum op de plek van de cursor', v.value.startsWith(w.eval('datumKort(new Date())') + 'bel '), JSON.stringify(v.value));
      w.eval('actieDicht()'); await stil(40); const k = d.getElementById('keuze'); if (k) { const wg = [...k.querySelectorAll('.knop')].find((b) => b.textContent === 'Weggooien'); if (wg) wg.click(); } await stil(40); }
    /* 5zFT (17 dec, gemeld): rechtsklikken tijdens het bewerken zette de notitie in de leesstand (het menu kreeg de
       focus). Nu blijft hij in de bewerkstand; Escape: de cursor terug op zijn plek; Bewerken stoppen: wel de leesstand. */
    { w.__doen.actieOpenen('sn001'); await stil(80); const v = d.getElementById('actieNotitie'), leest = () => v.parentNode.classList.contains('leest');
      v.focus(); v.value = 'regel een\nregel twee'; v.dispatchEvent(new w.Event('input')); v.setSelectionRange(6, 6);
      w.eval('metMuis = () => true'); v.dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 200 })); await stil(20);
      const knop = d.querySelector('.rijmenu button'); if (knop) knop.focus(); v.dispatchEvent(new w.FocusEvent('blur')); await stil(40);
      controle('5zFT rechtsklik tijdens het bewerken: de notitie blijft in de bewerkstand zolang het menu open is', !!d.querySelector('.rijmenu') && !leest());
      w.eval('rijMenuDicht()'); await stil(40);
      controle('5zFT menu dicht zonder keuze: weer bewerken, de cursor op zijn plek', d.activeElement === v && !leest() && v.selectionStart === 6, [d.activeElement && d.activeElement.id, leest(), v.selectionStart]);
      v.dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 200 })); await stil(20);
      [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent.trim() === 'Bewerken').click(); await stil(60);
      controle('5zFT Bewerken stoppen uit het menu: de leesstand', leest() && d.activeElement !== v);
      w.eval('actieDicht()'); await stil(40); const k = d.getElementById('keuze'); if (k) { const wg = [...k.querySelectorAll('.knop')].find((b) => b.textContent === 'Weggooien'); if (wg) wg.click(); } await stil(40); }
    /* Gedaan-venster. */
    w.eval("gedaanBewerken('sh001')"); await stil(60);
    d.getElementById('lzNaam').focus(); alt('KeyL'); await stil(40);
    controle('Gedaan-venster: Alt+L zet de datum bovenaan in zijn notitie', d.activeElement === d.getElementById('lzNotitie') && d.getElementById('lzNotitie').value.startsWith(w.eval('datumKort(new Date())')), JSON.stringify(d.getElementById('lzNotitie').value));
    w.eval('sluitKeuze()'); await stil(40);
    /* Een ander venster boven het bewerkscherm: de toetsen doen daar niets met de notitie. */
    w.__doen.actieOpenen('sn001'); await stil(80); w.eval('sneltoetsenTonen()'); await stil(40);
    const voor = d.getElementById('actieNotitie').value, g2 = alt('KeyO'); await stil(40);
    controle('met een ander venster erboven (Sneltoetsen): niets met de notitie', !g2 && d.getElementById('actieNotitie').value === voor);
    controle('het overzicht Sneltoetsen heeft een groep Bewerkscherm', /Bewerkscherm/.test(d.querySelector('#keuze .toetsen').textContent) && /Alt\+N/.test(d.querySelector('#keuze .toetsen').textContent));
    { const t = d.querySelector('#keuze .toetsen').textContent;
      controle('het overzicht noemt ook de toetsen die niet meer in de menu\'s staan (en een kopje Notities met -, 1., #, *vet*): menutoets, pijltjes in een menu en een groep keuzes, Escape en Enter in de notitie', /Menutoets/.test(t) && /Door een menu/.test(t) && /Door een groep keuzes/.test(t) && /bewerken stoppen/.test(t) && /Op de notitie: bewerken/.test(t) && /Notities \(typen\)/.test(t) && /Opsomming/.test(t) && /Genummerd/.test(t) && /\*tekst\*/.test(t) && /Datum bovenaan \(log\)/.test(t)); }
    w.eval('sluitKeuze()');
    /* Hints (14 dec, nagelopen): ook sluiten, bewerken stoppen, het rondje en het mapicoon. */
    { const h = (el) => (el ? w.eval('hintVan')(el) : 'geen element');
      w.__doen.actieOpenen('sn001'); await stil(60); d.getElementById('actieNotitie').focus(); await stil(20);
      controle('hint: Sluiten (Escape) in het bewerkscherm en Bewerken stoppen (Escape) bij de notitie', h(d.getElementById('actieDicht')) === 'Sluiten (Escape)' && h(d.querySelector('#actieScherm .notbewerk')) === 'Bewerken stoppen (Escape)', h(d.getElementById('actieDicht')) + ' | ' + h(d.querySelector('#actieScherm .notbewerk')));
      controle('hint: Datum bovenaan en Vet met hun toets; Tag en de lijstknop zonder (17 dec)', [...d.querySelectorAll('#actieScherm .notknop')].map(h).join() === 'Datum bovenaan (Alt+L),Tag,Vet (Ctrl+B),Lijstje', [...d.querySelectorAll('#actieScherm .notknop')].map(h).join());
      w.eval('actieDicht()'); await stil(40); w.eval("actieLezen(acties.find((x) => x.id === 'sn001'))"); await stil(40);
      controle('hint: het kruisje van een venster (Escape)', h(d.querySelector('#keuze .kruis')) === 'Sluiten (Escape)', h(d.querySelector('#keuze .kruis')));
      w.eval('sluitKeuze()'); w.eval("lijstenStand.filter = 'alles'; tekenLijsten()"); await stil(40);
      controle('hint: het rondje in de lijst zonder toets (spatie rondt niet meer af)', / gedaan$/.test(h(d.querySelector('#doenLijst .actierij .rondje'))), h(d.querySelector('#doenLijst .actierij .rondje')));
      d.getElementById('tab-mappen').click(); await stil(60);
      controle('hint: het mapicoon in Mappen (had er geen)', h(d.querySelector('#mapLijst .maprij .mapknop')) === 'Huis kiezen', h(d.querySelector('#mapLijst .maprij .mapknop')));
      controle('hint: Donker en Smal venster in de titelbalk met hun toets', w.eval("HINT_TOETS.kopDonker === 'Alt+D' && HINT_TOETS.kopSmal === 'Alt+S'")); }
    w.close();
  }

  /* 5zFC. Tijdelijke melding zonder knop zweeft (14 dec, gemeld: kopiëren in het leesvenster liet het scherm flikkeren,
     de lijst sprong omlaag en na 6 s terug). Meldingen met een knop en fouten blijven in de rij bovenaan. */
  if (deel('5zFC tijdelijke melding zweeft: gekopieerd verschuift niets (14 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'zm001', velden: { naam: 'Heg', notitie: 'schaar uit de schuur' } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const klem = []; Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { klem.push(t); return Promise.resolve(); } } });
    w.eval("actieLezen(acties.find((x) => x.id === 'zm001'))"); await stil(60);
    d.querySelector('#keuze .leeskopie').click(); await stil(60);
    const m = d.getElementById(w.eval('M.klembord'));
    controle('kopiëren in het leesvenster: de melding staat in de zwevende laag, niet in de rij bovenaan (die verschuift niets)', klem[0] === 'schaar uit de schuur' && !!m && m.parentNode.id === 'zwevend' && d.getElementById('meldingen').children.length === 0, m ? m.parentNode.id : 'geen');
    controle('direct onder de titelbalk, en een tik gaat erdoorheen', /px$/.test(d.getElementById('zwevend').style.top) && w.getComputedStyle(d.getElementById('zwevend')).pointerEvents === 'none');
    d.querySelector('#keuze .leeskopie').click(); await stil(60);
    controle('nog eens kopiëren: dezelfde melding, nog steeds zwevend (één)', d.querySelectorAll('#zwevend .melding').length === 1 && d.getElementById(w.eval('M.klembord')).parentNode.id === 'zwevend');
    w.eval('sluitKeuze()');
    /* Met een knop of een fout: in de rij bovenaan. */
    w.eval("melding('m_proefknop', 'Iets gedaan.', [{ tekst: 'Ongedaan maken', actie: () => {} }], 'info'); meldingTijdelijk('m_proefknop')");
    w.eval("melding('m_prooffout', 'Mis.', null, 'fout'); meldingTijdelijk('m_prooffout')");
    controle('een tijdelijke melding met een knop (Ongedaan maken) en een fout blijven in de rij bovenaan', d.getElementById('m_proefknop').parentNode.id === 'meldingen' && d.getElementById('m_prooffout').parentNode.id === 'meldingen');
    await slaap(6300);
    controle('na 6 s weg, ook de zwevende', !d.getElementById(w.eval('M.klembord')) && !d.getElementById('m_proefknop') && d.getElementById('zwevend').children.length === 0);
    w.close();
  }

  /* 5zFF. Vinklijstje in een notitie (14 dec, keuze A): de knop Vinklijst, Enter, een tik op het hokje in de leesstand
     (tekstvak, opslaan zoals altijd) en in het leesvenster (meteen opgeslagen). */
  if (deel('5zFF vinklijstje: knop, Enter, afvinken met een tik in leesstand en leesvenster (14 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'vf001', velden: { naam: 'Inpakken', notitie: 'Weekend\n[x] Tent\n[ ] Slaapzak' } }, { actie: 'nieuw', soort: 'item', id: 'vf002', velden: { naam: 'Leeg' } }], huis)); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40);
    const rec = (id) => w.__doen.modelVan(huis).items.get(id);
    /* De knop. */
    w.__doen.actieOpenen('vf002'); await stil(80);
    const nt = d.getElementById('actieNotitie'), knop = () => ({ click: () => { d.querySelector('#actieScherm .notlijst').click(); [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent.trim() === 'Vinklijst').click(); } }); // 17 dec: in het menuutje van de lijstknop
    controle('Vinklijst in het menuutje van de lijstknop', !!d.querySelector('#actieScherm .notlijst') && d.querySelectorAll('#actieScherm .notknop').length === 4);
    nt.focus(); nt.value = 'melk'; nt.setSelectionRange(2, 2); nt.dispatchEvent(new w.Event('input')); knop().click(); await stil(30);
    controle('Vinklijst: de regel met de cursor krijgt een open hokje', nt.value === '[ ] melk', JSON.stringify(nt.value));
    knop().click(); await stil(30);
    controle('nog eens: weer gewone tekst', nt.value === 'melk', JSON.stringify(nt.value));
    nt.value = '- melk'; nt.setSelectionRange(6, 6); nt.dispatchEvent(new w.Event('input')); knop().click(); await stil(30);
    controle('een opsommingsregel wordt een vinkregel (het streepje vervangen)', nt.value === '[ ] melk', JSON.stringify(nt.value));
    w.eval('actieDicht()'); await stil(40); { const k = d.getElementById('keuze'); if (k) [...k.querySelectorAll('.knop')].find((b) => b.textContent === 'Weggooien').click(); await stil(40); }
    /* Leesstand: een tik op het hokje. */
    w.__doen.actieOpenen('vf001'); await stil(80);
    const nt2 = d.getElementById('actieNotitie'), lees = nt2.parentNode.querySelector('.notlees');
    const hokjes = () => [...nt2.parentNode.querySelectorAll('.notlees .hokje')];
    controle('leesstand: twee hokjes, het eerste afgevinkt (ook voor de schermlezer) en de tekst doorgestreept', hokjes().length === 2 && hokjes()[0].getAttribute('aria-checked') === 'true' && hokjes()[1].getAttribute('aria-checked') === 'false' && hokjes()[0].closest('.nvink').classList.contains('af'));
    hokjes()[1].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await stil(40);
    controle('een tik op het tweede hokje: afgevinkt in het tekstvak; bewerken gaat niet aan; nog niet opgeslagen', nt2.value === 'Weekend\n[x] Tent\n[x] Slaapzak' && nt2.parentNode.classList.contains('leest') && d.activeElement !== nt2 && rec('vf001').notitie === 'Weekend\n[x] Tent\n[ ] Slaapzak', JSON.stringify(nt2.value));
    d.getElementById('actieOpslaan').click(); await stil(80);
    controle('Opslaan: bewaard', rec('vf001').notitie === 'Weekend\n[x] Tent\n[x] Slaapzak');
    /* Leesvenster: meteen opgeslagen. */
    w.eval("actieLezen(acties.find((x) => x.id === 'vf001'))"); await stil(60);
    const lh = () => [...d.querySelectorAll('#keuze .hokje')];
    lh()[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await stil(60);
    controle('leesvenster: een tik op een hokje wijzigt de notitie meteen (open), het venster blijft open', rec('vf001').notitie === 'Weekend\n[ ] Tent\n[x] Slaapzak' && !!d.getElementById('keuze') && lh()[0].getAttribute('aria-checked') === 'false', JSON.stringify(rec('vf001').notitie));
    w.eval('sluitKeuze()'); await stil(30);
    /* Enter in een vinkregel. */
    w.__doen.actieOpenen('vf002'); await stil(80);
    { const v = d.getElementById('actieNotitie'); v.focus(); v.value = '[ ] melk'; v.setSelectionRange(8, 8); v.dispatchEvent(new w.Event('input'));
      const e = new w.InputEvent('beforeinput', { inputType: 'insertLineBreak', bubbles: true, cancelable: true }); v.dispatchEvent(e); await stil(30);
      controle('Enter na een vinkregel: een nieuwe regel met een open hokje', v.value === '[ ] melk\n[ ] ', JSON.stringify(v.value)); }
    w.close();
  }

  /* 5zFU. Vet en de lijstknop (17 dec, keuze B): in de knoppenrij datum, tag, vet en één lijstknop met een pijltje; die
     opent een menuutje (opsomming, nummer, vinklijst) en toont daarna het icoon van de gekozen soort; de notitie blijft
     bewerkbaar. Vet: selectie of woord bij de cursor, ook Ctrl+B en in het rechtermuismenu. */
  /* 5zG2. Het datumveld in de kleuren van de datumregel (17 dec, punt 37, keuze A): het eerste woord te laat rood,
     vandaag groen, morgen vet; later gewoon. */
  if (deel('5zG2 datumveld in de kleuren van de datumregel (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    const v = w.eval('datumTekst(new Date())'), dag = (n) => w.eval('verschuif(' + JSON.stringify(v) + ', ' + n + ', "dag")');
    w.__doen.handelen(w.__doen.metDoel([['dk1', -2], ['dk2', 0], ['dk3', 1], ['dk4', 9]].map(([id, n]) => ({ actie: 'nieuw', soort: 'item', id, velden: { naam: id, datum: dag(n) } })), w.__doen.gekozen)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40);
    const uit = [];
    for (const id of ['dk1', 'dk2', 'dk3', 'dk4']) { w.__doen.actieOpenen(id); await stil(60); const bl = d.getElementById('wanneerBlader'), b = bl.querySelector('.dw');
      uit.push(['laat', 'vandaag', 'morgen'].filter((k) => bl.classList.contains(k)).join('') + ':' + (b ? b.textContent : '')); w.eval('actieDicht()'); await stil(30); }
    controle('te laat, vandaag en morgen: de klasse en het eerste woord apart (vet); later gewoon', uit[0].indexOf('laat:') === 0 && uit[0].length > 5 && uit[1] === 'vandaag:vandaag' && uit[2] === 'morgen:morgen' && uit[3] === ':', uit.join(' | '));
    w.close();
  }
  if (deel('5zFU vet en de lijstknop met menuutje (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'vk001', velden: { naam: 'Overleg', notitie: '' } }], w.__doen.gekozen)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40); w.__doen.actieOpenen('vk001'); await stil(80);
    const v = d.getElementById('actieNotitie'), leest = () => v.parentNode.classList.contains('leest'), knoppen = () => [...d.querySelectorAll('#actieScherm .notknoppen .notknop')].map((b) => b.getAttribute('aria-label'));
    v.focus(); v.value = 'bel de klant'; v.dispatchEvent(new w.Event('input')); v.setSelectionRange(5, 5);
    controle('knoppenrij: Datum bovenaan, Tag, Vet en één lijstknop met menu', knoppen().join() === 'Datum bovenaan,Tag,Vet,Lijstje' && d.querySelector('#actieScherm .notlijst').getAttribute('aria-haspopup') === 'menu', knoppen().join());
    d.querySelector('#actieScherm .notknop[aria-label="Vet"]').click(); await stil(20);
    controle('Vet zonder selectie: het woord bij de cursor', v.value === 'bel *de* klant', v.value);
    d.querySelector('#actieScherm .notknop[aria-label="Vet"]').click(); await stil(20);
    controle('Vet nog eens: weer gewoon', v.value === 'bel de klant', v.value);
    v.setSelectionRange(7, 12); v.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'b', ctrlKey: true, bubbles: true, cancelable: true })); await stil(20);
    controle('Ctrl+B: de selectie vet', v.value === 'bel de *klant*', v.value);
    v.setSelectionRange(0, 0);
    const lk = d.querySelector('#actieScherm .notlijst'); lk.click(); await stil(30);
    const items = [...d.querySelectorAll('.rijmenu button')].map((b) => b.textContent.trim());
    controle('de lijstknop: een menuutje met Opsomming, Nummer, Vinklijst (en sinds 17 dec Inspringen en Terug); de notitie blijft bewerkbaar', items.join() === 'Opsomming,Nummer,Vinklijst,Inspringen,Terug' && !leest(), items.join());
    [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent.trim() === 'Vinklijst').click(); await stil(40);
    controle('Vinklijst gekozen: de regel wordt een vinkregel, de cursor weer in de notitie, op de knop nu het vinklijst-icoon', v.value.startsWith('[ ] bel') && d.activeElement === v && lk.innerHTML.startsWith(w.eval('REGEL_VINK')), v.value);
    /* 17 dec: aangetikt terwijl je typt (telefoon) blijft de focus in de notitie, ook bij een tik op een keuze: anders ging
       het toetsenbord dicht en sloot het menu meteen weer (resize). */
    { w.eval('metToetsen = false'); v.focus(); v.setSelectionRange(0, 0); lk.click(); await stil(30);
      const it = [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent.trim() === 'Opsomming'), pd = new w.Event('pointerdown', { bubbles: true, cancelable: true }); it.dispatchEvent(pd);
      controle('de lijstknop aangetikt tijdens het typen: het menu opent, de focus blijft in de notitie; een tik op een keuze neemt hem niet over', !!it && d.activeElement === v && pd.defaultPrevented, [!!it, d.activeElement && (d.activeElement.id || d.activeElement.tagName), pd.defaultPrevented].join());
      it.click(); await stil(40);
      controle('… en de keuze werkt: Opsomming, de focus nog in de notitie', v.value.startsWith('- ') && d.activeElement === v && !d.querySelector('.rijmenu'), JSON.stringify(v.value)); }
    /* 17 dec avond: met het toetsenbord open (de focus in de notitie) gaat het menu niet aan en uit door resize of scroll
       (het zichtbare deel verschuift op de telefoon); een gewoon menu sluit daar wel. */
    { v.focus(); lk.click(); await stil(30); w.dispatchEvent(new w.Event('resize')); w.dispatchEvent(new w.Event('scroll')); await stil(20);
      const blijft = !!d.querySelector('.rijmenu'); w.eval('rijMenuDicht()'); await stil(20);
      w.eval('metMuis = () => true'); v.focus(); lk.click(); await stil(30);
      const rijZicht = !d.querySelector('#actieScherm .notknoppen').classList.contains('verstopt'), focusMenu = !!(d.activeElement && d.activeElement.closest('.rijmenu'));
      controle('het lijstmenu met de notitie in focus blijft open bij resize en scroll (telefoon)', blijft);
      controle('met de muis: de focus in het menu, en de rij notitieknoppen blijft staan zolang het menu open is', focusMenu && rijZicht, [focusMenu, rijZicht].join());
      w.dispatchEvent(new w.Event('resize')); await stil(20);
      controle('… dat menu sluit wel bij resize (zoals elk menu)', !d.querySelector('.rijmenu'));
      await stil(40);
      controle('… en daarna de focus terug in de notitie, de rij nog zichtbaar', d.activeElement === v && !d.querySelector('#actieScherm .notknoppen').classList.contains('verstopt'), d.activeElement && (d.activeElement.id || d.activeElement.className));
      w.eval('metMuis = () => false'); }
    w.eval('metMuis = () => true'); v.dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 200 })); await stil(30);
    const rm = [...d.querySelectorAll('.rijmenu button')].map((b) => b.textContent.trim());
    controle('rechtermuismenu: Vet erbij, voor de lijstjes', rm.indexOf('Vet') !== -1 && rm.indexOf('Vet') < rm.indexOf('Opsomming'), rm.join());
    w.eval('rijMenuDicht()'); w.close();
  }
  /* 5zFV. Drie niveaus in lijstjes (17 dec, keuze C): Tab en Shift+Tab op een lijstregel springen in en terug (tussen 1
     en 3), elders doet Tab niets bijzonders; Inspringen en Terug in het menuutje van de lijstknop; de leesstand toont
     het niveau (data-niveau) en het bolletje per niveau. */
  if (deel('5zFV drie niveaus in lijstjes (17 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    await maakMap(w, d, 'Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'nv001', velden: { naam: 'Overleg', notitie: '' } }], w.__doen.gekozen)); await stil(60);
    d.getElementById('tab-doen').click(); await stil(40); w.__doen.actieOpenen('nv001'); await stil(80);
    const v = d.getElementById('actieNotitie'), tab = (shift) => { const e = new w.KeyboardEvent('keydown', { key: 'Tab', shiftKey: !!shift, bubbles: true, cancelable: true }); v.dispatchEvent(e); return e.defaultPrevented; };
    v.focus(); v.value = 'kop\n- a\n- b'; v.dispatchEvent(new w.Event('input')); v.setSelectionRange(11, 11);
    const t1 = tab();
    controle('Tab op een lijstregel: twee spaties ervoor (niveau 2), de cursor schuift mee', t1 && v.value === 'kop\n- a\n  - b' && v.selectionStart === 13, JSON.stringify(v.value) + ' ' + v.selectionStart);
    tab(); tab();
    controle('Tab tot niveau 3, niet verder', v.value === 'kop\n- a\n    - b', JSON.stringify(v.value));
    tab(true);
    controle('Shift+Tab: een niveau terug', v.value === 'kop\n- a\n  - b', JSON.stringify(v.value));
    v.setSelectionRange(1, 1);
    controle('Tab op een gewone regel: niets bijzonders (geen inspringing, Tab gaat door)', !tab() && v.value === 'kop\n- a\n  - b');
    v.setSelectionRange(6, 6); d.querySelector('#actieScherm .notlijst').click(); await stil(30);
    const it = [...d.querySelectorAll('.rijmenu button')].map((b) => b.textContent.trim());
    controle('het menuutje van de lijstknop: ook Inspringen en Terug', it.join() === 'Opsomming,Nummer,Vinklijst,Inspringen,Terug', it.join());
    [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent.trim() === 'Inspringen').click(); await stil(30);
    controle('Inspringen uit het menuutje: de regel met de cursor een niveau dieper', v.value === 'kop\n  - a\n  - b' && d.activeElement === v, JSON.stringify(v.value));
    v.value = 'kop\n- a\n  - b\n    - c\n  1. d\n  [ ] e'; v.dispatchEvent(new w.Event('input')); v.blur(); await stil(60);
    const lees = d.querySelector('#actieScherm .notlees'), blk = [...lees.querySelectorAll('.nbol, .nnum, .nvink')].map((k) => (k.dataset.niveau || '1') + ':' + k.querySelector('.nr').textContent.trim().slice(0, 2));
    controle('leesstand: niveau per blok en het bolletje per niveau (• ◦ ▪)', blk.join() === '1:\u2022,2:\u25E6,3:\u25AA,2:1.,2:' , blk.join());
    w.close();
  }
};
