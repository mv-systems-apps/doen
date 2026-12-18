'use strict';
/* DOM-tests: Mappen, het map- en lijstscherm, verplaatsen en verwijderen. Draaien via doen-dom.cjs (DEEL=<nummer of woord> werkt zoals altijd). */
const { maakMap, html, vensters, slaap, stil, rust, deel, controle, onedrive, start, datumTekstT, sorteerKies, veeg: veegRij, kiesMapNaam, J, R, FORMAAT, zetKeuze } = require('./hulp-dom.cjs');

module.exports = async () => {

  /* 5z81. Stap 7: Mappen — aanmaken, kiezen, wisselen (met en zonder kopie, offline), kleur, favorieten. */
  /* 5zBX. Map? voor de schermlezer: eerst wat je ziet, dan wat het betekent (review 5 dec, punt 10; WCAG 2.5.3). */
  if (deel('5zBX Map? voor de schermlezer: "Map?, zonder map, kiezen" (5 dec)')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(800); const d = w.document;
    w.eval("gekozen = 'x0000'"); d.getElementById('tab-mappen').click(); await stil(40);
    const r = d.querySelector('#mapLijst .maprij.zonder');
    controle('Map? niet gekozen: "Map?, zonder map, kiezen" (knop en naam)', !!r && r.querySelector('.nm').getAttribute('aria-label') === 'Map?, zonder map, kiezen' && r.querySelector('.mapknop').getAttribute('aria-label') === 'Map?, zonder map, kiezen', r && r.querySelector('.nm').getAttribute('aria-label'));
    r.querySelector('.nm').click(); await stil(40); d.getElementById('tab-mappen').click(); await stil(40);
    const r2 = d.querySelector('#mapLijst .maprij.zonder');
    controle('Map? gekozen: "Map?, zonder map, gekozen"', !!r2 && r2.querySelector('.nm').getAttribute('aria-label') === 'Map?, zonder map, gekozen', r2 && r2.querySelector('.nm').getAttribute('aria-label'));
    w.close();
  }
  if (deel('5z81 mappen: aanmaken, kiezen, wisselen, kleur en favorieten')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    controle('zonder mappen: opent op Doen, kop "Doen"', !d.getElementById('scherm-doen').hidden && d.getElementById('kopNaam').textContent === 'Doen');
    d.getElementById('kopMap').click(); await stil(30);
    controle('tik op de kop: Mappen, met "Geen mappen" en Zonder map (1)', !d.getElementById('scherm-mappen').hidden && /Geen mappen/.test(d.getElementById('mapLijst').textContent) && /Map\?\s*1/.test(d.getElementById('mapLijst').textContent), d.getElementById('mapLijst').textContent);
    const vak = d.getElementById('mapTekst');
    vak.value = 'Huis'; vak.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await stil(50);
    const huis = w.__doen.mapLijst().find((c) => c.naam === 'Huis').id;
    controle('+ blijft in Mappen, springt naar de nieuwe regel (oplichten), vak leeg, nog niet gekozen (29 nov)', !d.getElementById('scherm-mappen').hidden && !!d.querySelector('#mapLijst .maprij.oplicht[data-id="' + huis + '"]') && vak.value === '' && w.__doen.gekozen === '');
    d.querySelector('#mapLijst .maprij[data-id="' + huis + '"] .mapknop').click(); await stil(40);
    controle('kiezen met het mapicoon: Doen, kop "Huis", leeg; meteen een kopie op dit apparaat', !d.getElementById('scherm-doen').hidden && d.getElementById('kopNaam').textContent === 'Huis' && w.__doen.gekozen === huis && !!(await w.__doen.kvLees('kopie_' + huis)) && !/Laden/.test(d.getElementById('doenLijst').textContent));
    await rust(2500);
    const puts = od.verzoeken.filter((v) => /^PUT /.test(v));
    const iBestand = puts.findIndex((v) => v.includes('doen_' + huis + '.json')), iCentraal = puts.findIndex((v) => /approot:\/doen\.json|items\/id-doen\.json/.test(v));
    controle('eerst het bestand van de map, dan de regel in doen.json (§4.6)', iBestand !== -1 && iCentraal !== -1 && iBestand < iCentraal && JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).map.naam === 'Huis' && JSON.parse(od.bestanden['doen.json'].tekst).mappen[huis].naam === 'Huis', puts.join(' | '));
    const dv = d.getElementById('doenTekst'); dv.value = 'Kraan repareren'; dv.dispatchEvent(new w.Event('input')); d.defaultView.__doen.actieToevoegen(); await rust(2500);
    controle('een nieuwe actie komt in de gekozen map (niet in doen.json)', !!Object.values(JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).items).find((x) => x.naam === 'Kraan repareren') && !Object.values(JSON.parse(od.bestanden['doen.json'].tekst).items).find((x) => x.naam === 'Kraan repareren'));
    { const blok = (b) => { const s = d.querySelector('#doenLijst [data-blok="' + b + '"]'); return s ? s.textContent : ''; };
      controle('Lijsten toont alleen de gekozen map; Zonder map niet (29 nov)', /Kraan repareren/.test(blok('lijst:') + blok('nieuw')) && !/Los/.test(d.getElementById('doenLijst').textContent) && !d.querySelector('#doenLijst [data-blok="zonder"]'), blok('lijst:'));
      d.getElementById('tab-mappen').click(); await stil(30);
      d.querySelector('#mapLijst .maprij.zonder').click(); await stil(40);
      controle('Zonder map kiezen (tik op de regel): kop "Zonder map", alleen Los, geen lijstblokken', w.__doen.gekozen === '' && d.getElementById('kopNaam').textContent === 'Zonder map' && !!d.querySelector('#kopNaam svg[stroke-dasharray]') && d.querySelector('#kopNaam .vh').textContent === 'Zonder map' && /Los/.test(d.getElementById('doenLijst').textContent) && !/Kraan/.test(d.getElementById('doenLijst').textContent));
      d.getElementById('tab-mappen').click(); await stil(30);
      controle('Mappen: vergrootglas links in de invoerbalk, zoals bij Lijsten', d.getElementById('mapLinks').getAttribute('aria-label') === 'Zoeken' && !!d.querySelector('#mapLinks svg'));
      controle('Mappen: Zonder map onder Huidig met een streep', !!d.querySelector('#mapLijst .maprij.zonder.huidig') && /^Huidig/.test(d.querySelector('#mapLijst .kopbalk').textContent));
      w.__doen.kiesMap(huis); await stil(40); }
    d.getElementById('tab-mappen').click(); await stil(30);
    vak.value = 'Werk'; vak.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    await kiesMapNaam(w, d, 'Werk');
    const werk = w.__doen.gekozen;
    d.getElementById('tab-mappen').click(); await stil(30);
    const koppen = () => [...d.querySelectorAll('#mapLijst .kopbalk')].map((k) => k.textContent.trim()).join('|');
    controle('Huidig met een streep in zijn kleur, daaronder de rest (Mappen, 2 dec)', /^Huidig\|Mappen/.test(koppen()) && d.querySelector('#mapLijst .maprij.huidig .nm').textContent === 'Werk', koppen());
    [...d.querySelectorAll('#mapLijst .maprij')].find((r) => r.querySelector('.nm').textContent === 'Huis').querySelector('.mapknop').click(); await stil(50);
    controle('tik op het bolletje van Huis (met kopie): meteen Doen met de items van Huis', w.__doen.gekozen === huis && /Kraan repareren/.test(d.getElementById('doenLijst').textContent) && d.getElementById('kopNaam').textContent === 'Huis');
    d.getElementById('tab-mappen').click(); await stil(30);
    vak.value = 'hui'; vak.dispatchEvent(new w.Event('input')); await stil(20);
    controle('typen filtert (Gevonden)', koppen() === 'Gevonden' && [...d.querySelectorAll('#mapLijst .maprij .nm')].map((x) => x.textContent).join() === 'Huis', koppen());
    vak.value = 'WERK'; vak.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await stil(50);
    controle('+ met een naam die al bestaat: springt ernaar in Mappen (geen tweede)', !d.getElementById('scherm-mappen').hidden && !!d.querySelector('#mapLijst .maprij.oplicht[data-id="' + werk + '"]') && w.__doen.mapLijst().length === 2);
    await kiesMapNaam(w, d, 'Werk');
    /* Bewerken: kleur en naam. */
    d.getElementById('tab-mappen').click(); await stil(30);
    d.querySelector('#mapLijst .maprij[data-id="' + werk + '"] .naar').click(); await stil(30);
    controle('tik op de naam: het mapscherm (terug, naam, potlood; ster in het bewerkvenster, 2 dec; Lijsten)', !d.getElementById('mapScherm').hidden && d.querySelector('#mapScherm h2').textContent === 'Werk' && !!d.querySelector('#mapScherm .terug') && !d.querySelector('#mapScherm .wdkop .ster') && !!d.querySelector('#mapScherm .wdkop .bewerk')
      && /Lijsten/.test(d.querySelector('#mapScherm .kopbalk').textContent) && w.__doen.gekozen === werk);
    d.querySelector('#mapScherm .bewerk').click(); await stil(30);
    const k = d.getElementById('keuze');
    controle('potlood: paneel met Naam, 8 kleuren (Leisteen gekozen), Notitie, Link en een ster', !!k && k.querySelectorAll('#mapKleur button').length === 8 && k.querySelector('#mapKleur [aria-checked="true"]').getAttribute('aria-label') === 'Leisteen' && !!k.querySelector('.ster') && !!k.querySelector('#mapNotitie'));
    [...k.querySelectorAll('#mapKleur button')].find((b) => b.getAttribute('aria-label') === 'Kobalt').click();
    k.querySelector('#mapNaam').value = 'Werk BV';
    k.querySelector('#mapOpslaan').click(); await rust(2500);
    controle('na opslaan: het mapscherm toont de nieuwe naam', d.querySelector('#mapScherm h2').textContent === 'Werk BV');
    d.querySelector('#mapScherm .terug').click(); await stil(30);
    controle('terug: weer Mappen', d.getElementById('mapScherm').hidden && !d.getElementById('scherm-mappen').hidden);
    const cw = JSON.parse(od.bestanden['doen.json'].tekst).mappen[werk];
    controle('opslaan: naam en kleur in doen.json; de kop in de kleur van de map', !d.getElementById('keuze') && cw.naam === 'Werk BV' && cw.kleur === 'kobalt' && d.getElementById('kopNaam').textContent === 'Doen', JSON.stringify(cw));
    { const kop = () => [d.getElementById('kopNaam').textContent, !d.querySelector('#kopMap svg:not(.appic)') && !!d.querySelector('#kopMap .appic'), /, naar Lijsten$/.test(d.getElementById('kopMap').getAttribute('aria-label')), w.document.documentElement.style.getPropertyValue('--kop') + (d.querySelector('meta[name="theme-color"]').getAttribute('content') === w.document.documentElement.style.getPropertyValue('--kop') ? '' : ' statusbalk anders')].join('|');
      const inMappen = kop();
      d.getElementById('tab-instellingen').click(); await stil(30); const inInst = kop();
      d.getElementById('kopMap').click(); await stil(30); const naarStart = !d.getElementById('scherm-doen').hidden && w.__doen.gekozen === werk;
      const inLijsten = kop();
      controle('kop: Mappen en Instellingen "Doen", zonder pijltje (1 dec, avond); tik: naar Lijsten in de laatste map (Werk BV); Lijsten de map met pijl in zijn kleur', inMappen === 'Doen|true|true|#334E68' && inInst === inMappen && naarStart && inLijsten === 'Werk BV|true|false|#2D69EB', inMappen + ' / ' + inInst + ' / ' + inLijsten);
      d.getElementById('tab-mappen').click(); await stil(30); }
    /* Favorieten: ster, volgorde. */
    w.eval("favorietWisselen('" + werk + "')"); await stil(20); w.eval("favorietWisselen('" + huis + "')"); await stil(20);
    w.__doen.kiesMap(huis); d.getElementById('tab-mappen').click(); await stil(30);
    controle('favorieten: blok met eigen volgorde (Werk BV 1, Huis 2); de gekozen staat onder Huidig', /^Huidig\|Favorieten/.test(koppen()) && w.eval('favorieten().map((c) => c.naam + c.fav).join()') === 'Werk BV1,Huis2', koppen() + ' ' + w.eval('favorieten().map((c) => c.naam + c.fav).join()'));
    d.querySelector('#mapLijst .volgorde').click(); await stil(20);
    controle('Volgorde: grepen bij alle favorieten (ook de gekozen)', d.querySelectorAll('#mapLijst .greep').length === 2);
    controle('Volgorde: de greep rechts in de regel (1 dec)', [...d.querySelectorAll('#mapLijst .greep')].every((g) => g.parentNode.lastElementChild === g && g.parentNode.firstElementChild !== g));
    w.eval("favVolgordeZetten(['" + huis + "', '" + werk + "'])"); await rust(2500);
    const cs = JSON.parse(od.bestanden['doen.json'].tekst).mappen;
    controle('verslepen: fav opnieuw genummerd in doen.json', cs[huis].fav === '1' && cs[werk].fav === '2', JSON.stringify(cs));
    w.eval("favorietWisselen('" + huis + "')"); await rust(2500);
    const cs2 = JSON.parse(od.bestanden['doen.json'].tekst).mappen;
    controle('ster eraf: de rest schuift op', !cs2[huis].fav && cs2[werk].fav === '1', JSON.stringify(cs2));
    /* Een map zonder kopie op dit apparaat: offline niet, online eerst Laden. */
    const j = JSON.parse(od.bestanden['doen.json'].tekst); j.mappen.k3333 = { naam: 'Club' }; od.zet('doen.json', JSON.stringify(j));
    const fmt = /const FORMAAT = '([^']+)'/.exec(html)[1];
    od.zet('doen_k3333.json', JSON.stringify({ versie: fmt, map: { id: 'k3333', naam: 'Club' }, items: { c0001: { naam: 'Contributie' } } }));
    w.__doen.planSync(0, true); await rust(1500);
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
    w.__doen.kiesMap('k3333'); await stil(30);
    controle('zonder kopie en offline: niet wisselen, melding "niet beschikbaar zonder verbinding"', w.__doen.gekozen === huis && /Club is niet beschikbaar zonder verbinding/.test((d.getElementById('m-map') || {}).textContent || ''));
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
    w.__doen.kiesMap('k3333');
    controle('zonder kopie, online: eerst "Laden…"', /Laden/.test(d.getElementById('doenLijst').textContent) && d.getElementById('kopNaam').textContent === 'Club');
    await rust(2500);
    controle('… daarna de items van die map', /Contributie/.test(d.getElementById('doenLijst').textContent) && !!(await w.__doen.kvLees('kopie_k3333')));
    /* Ophalen mislukt (verbinding weg tijdens het laden): terug naar de vorige map. */
    const j2 = JSON.parse(od.bestanden['doen.json'].tekst); j2.mappen.k4444 = { naam: 'Vakantie' }; od.zet('doen.json', JSON.stringify(j2));
    od.zet('doen_k4444.json', JSON.stringify({ versie: fmt, map: { id: 'k4444', naam: 'Vakantie' }, items: {} }));
    w.__doen.planSync(0, true); await rust(1500);
    od.netwerkFout = 5;
    w.__doen.kiesMap('k4444'); await rust(2500);
    controle('ophalen mislukt: terug naar de vorige map, met de melding', w.__doen.gekozen === 'k3333' && /Vakantie is niet beschikbaar zonder verbinding/.test((d.getElementById('m-map') || {}).textContent || ''), w.__doen.gekozen);
    od.netwerkFout = 0; w.__doen.sync.mislukt = 0;
    w.close();
    /* Opnieuw openen: de gekozen map is onthouden (per apparaat). */
    const w2 = await start(od, null, idb); await rust(800);
    controle('opnieuw openen: de gekozen map is onthouden, Doen open', w2.__doen.gekozen === 'k3333' && w2.document.getElementById('kopNaam').textContent === 'Club' && !w2.document.getElementById('scherm-doen').hidden);
    w2.close();
  }

  /* 5z85. Stap 10: verplaatsen naar een andere map (§4.5). */
  if (deel('5z85 verplaatsen naar een andere map (stap 10)')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis'), werk = await maak('Werk');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'w1111', velden: { naam: 'Bellen' } }], werk));
    w.__doen.kiesMap(huis); await stil(30);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Gras maaien', lijst: 'l1111', notitie: 'kort' } },{ actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Lamp', klaar: '2026-11-28T10:00' } }, { actie: 'nieuw', soort: 'item', id: 'i3333', velden: { naam: 'Bellen' } }], huis));
    await rust(2500);
    const inBestand = (b, id) => { const f = od.bestanden[b ? 'doen_' + b + '.json' : 'doen.json']; return !!f && !!JSON.parse(f.tekst).items[id]; };
    const opts = () => [...d.querySelectorAll('#keuze .opties > *')].map((o) => (o.classList.contains('optie') ? '' : '#') + o.textContent.trim()).join();
    w.__doen.actieOpenen('i1111'); await stil(30);
    controle('Map-veld: Huis met een gevuld mapicoon in de kleur', d.querySelector('#actieMap .nm').textContent === 'Huis' && !!d.querySelector('#actieMap .mapic') && d.querySelector('#actieMap .mapic').getAttribute('fill') === w.eval("kleurVan(centraalModel.mappen.get('" + huis + "'))"));
    d.getElementById('actieMap').click(); await stil(20);
    controle('paneel "Welke map?": Geen bovenaan, dan de mappen', d.getElementById('keuze').getAttribute('aria-label') === 'Welke map?' && opts() === 'Map?,#Mappen,Huis,Werk', opts());
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === 'Werk').click(); await stil(30);
    await w.__doen.mapVeldZetten(huis); await stil(20);
    controle('terug naar de eigen map: de eigen lijst weer (Tuin), geen wijziging', d.querySelector('#actieLijst .nm').textContent === 'Tuin' && !w.__doen.bewerkGewijzigd());
    await w.__doen.mapVeldZetten(werk); await stil(20);
    controle('andere map: Lijst wordt Geen', d.querySelector('#actieMap .nm').textContent === 'Werk' && d.querySelector('#actieLijst .nm').textContent === '?Zonder lijst' && w.__doen.bewerkGewijzigd());
    d.getElementById('actieOpslaan').click(); await stil(30);
    controle('Opslaan: weg uit Huis, in Werk (zonder lijst, met notitie en ontv); melding met Ongedaan maken', !w.__doen.modelVan(huis).items.has('i1111') && w.__doen.modelVan(werk).items.get('i1111').notitie === 'kort'
      && !w.__doen.modelVan(werk).items.get('i1111').lijst && !!w.__doen.modelVan(werk).items.get('i1111').ontv && /Gras maaien staat nu in Werk/.test(d.getElementById('meldingen').textContent) && !d.querySelector('#doenLijst .actierij[data-id="i1111"]'));
    [...d.querySelectorAll('#meldingen .melding .knop')].find((b) => b.textContent === 'Ongedaan maken').click(); await stil(30);
    controle('Ongedaan maken: terug in Huis, in Tuin', w.__doen.modelVan(huis).items.get('i1111').lijst === 'l1111' && !w.__doen.modelVan(werk).items.has('i1111') && !!d.querySelector('#doenLijst .actierij[data-id="i1111"]'));
    await rust(2500); await rust(2500);
    controle('in OneDrive: in Huis, niet in Werk; wachtrij leeg', inBestand(huis, 'i1111') && !inBestand(werk, 'i1111') && w.__doen.wachtrij.length === 0, JSON.stringify(w.__doen.wachtrij));
    /* Dubbele naam in het doel: de herkomst erbij, "Bellen [Huis]" (besloten 29 nov). */
    w.__doen.actieOpenen('i3333'); await stil(30);
    await w.__doen.mapVeldZetten(werk); await stil(20);
    d.getElementById('actieOpslaan').click(); await stil(30);
    controle('dubbele naam in de andere map: verplaatst als "Bellen [Huis]", melding noemt het', d.getElementById('actieScherm').hidden && w.__doen.modelVan(werk).items.get('i3333').naam === 'Bellen [Huis]'
      && /Bellen staat nu in Werk als Bellen \[Huis\]/.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    [...d.querySelectorAll('#meldingen .melding .knop')].filter((b) => b.textContent === 'Ongedaan maken').pop().click(); await stil(30);
    controle('Ongedaan maken: weer "Bellen" in Huis', w.__doen.modelVan(huis).items.get('i3333').naam === 'Bellen' && !w.__doen.modelVan(werk).items.has('i3333'));
    controle('vrije naam: [Huis 2] als [Huis] ook bezet is; uit Zonder map [Map?]', w.eval("vrijeNaam('Bellen', new Map([['x', { id: 'x', naam: 'Bellen' }], ['y', { id: 'y', naam: 'Bellen [Huis]' }]]), '', 'Huis') + '|' + vrijeNaam('Bellen', new Map([['x', { id: 'x', naam: 'Bellen' }]]), '', herkomstVan(''))") === 'Bellen [Huis 2]|Bellen [Map?]');
    await rust(2500); await rust(2500);
    /* Gedaan naar Geen (doen.json). */
    w.__doen.actieOpenen('i2222'); await stil(30);
    await w.__doen.mapVeldZetten(''); await stil(20);
    controle('Geen: Lijst-veld weg; in het Map-veld een ? (8 dec, zoals bij Lijst)', d.getElementById('lijstVeld').hidden && d.querySelector('#actieMap .nm').textContent === '?Zonder map' && !d.querySelector('#actieMap .nm').classList.contains('vh') && d.querySelector('#actieMap .nm .vh').textContent === 'Zonder map' && !!d.querySelector('#actieMap .mapplek svg[stroke-dasharray]'));
    d.getElementById('actieOpslaan').click(); await rust(2500);
    controle('gedane actie naar Zonder map: in doen.json, nog gedaan (A); weg uit Huis', inBestand('', 'i2222') && JSON.parse(od.bestanden['doen.json'].tekst).items.i2222.klaar === '2026-11-28T10:00' && !inBestand(huis, 'i2222'));
    /* Vertrek wacht op ontvang: Huis staat eerder in de wachtrij, het schrijven naar Werk mislukt. */
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'i3333', veld: 'notitie', oud: '', nieuw: 'eerst' }], huis));
    od.weigerPut = (n) => n === 'doen_' + werk + '.json';
    w.__doen.actieOpenen('i1111'); await stil(30);
    await w.__doen.mapVeldZetten(werk); d.getElementById('actieOpslaan').click(); await rust(2500);
    controle('schrijven naar Werk mislukt: Huis is wel geschreven maar zonder vertrek; het item staat nog in Huis', inBestand(huis, 'i1111') && JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).items.i3333.notitie === 'eerst' && !inBestand(werk, 'i1111')
      && w.__doen.wachtrij.map((h) => h.actie).join() === 'ontvang,vertrek', w.__doen.wachtrij.map((h) => h.actie).join());
    od.weigerPut = null;
    w.__doen.planSync(0, true); await rust(3000);
    controle('daarna: eerst in Werk, dan weg uit Huis; wachtrij leeg', inBestand(werk, 'i1111') && !inBestand(huis, 'i1111') && w.__doen.wachtrij.length === 0, w.__doen.wachtrij.map((h) => h.actie).join());
    /* Ontvang vervalt in OneDrive (intussen daar dezelfde naam): het vertrek vervalt ook, het item blijft. */
    w.__doen.kiesMap(werk); await rust(2500);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'w2222', velden: { naam: 'Kopiëren' } }], werk)); await rust(2500);
    od.botsBijVolgendePut = null;
    const hz = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst); hz.items.h9999 = { naam: 'Kopiëren' }; od.zet('doen_' + huis + '.json', JSON.stringify(hz));
    w.__doen.actieOpenen('w2222'); await stil(30);
    await w.__doen.mapVeldZetten(huis); d.getElementById('actieOpslaan').click(); await rust(3500);
    controle('ontvang vervalt (naam intussen bezet in Huis): vertrek vervalt ook, het item blijft in Werk', inBestand(werk, 'w2222') && !inBestand(huis, 'w2222') && w.__doen.wachtrij.length === 0 && w.__doen.modelVan(werk).items.has('w2222'),
      w.__doen.wachtrij.map((h) => h.actie).join());
    /* Geen kopie van het doel hier: offline niet; online eerst ophalen. */
    (w.__doen.kopieen.delete(huis), w.__doen.modellen.delete(huis));
    w.__doen.actieOpenen('w1111'); await stil(30);
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
    await w.__doen.mapVeldZetten(huis); await stil(20);
    controle('zonder kopie en offline: niet te kiezen, melding', d.querySelector('#actieMap .nm').textContent === 'Werk' && /Huis is niet beschikbaar zonder verbinding/.test(d.getElementById('meldingen').textContent));
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
    await w.__doen.mapVeldZetten(huis); await stil(20);
    controle('zonder kopie en online: eerst opgehaald, dan gekozen', d.querySelector('#actieMap .nm').textContent === 'Huis' && !!w.__doen.kopieVan(huis), [d.querySelector('#actieMap .nm').textContent, !!w.__doen.kopieVan(huis), w.__doen.sync.rondes, w.__doen.sync.offline, w.__doen.sync.fout, d.getElementById('meldingen').textContent].join('|'));
    d.getElementById('actieDicht').click(); await stil(20); [...d.getElementById('keuze').querySelectorAll('.knop')][0].click(); await stil(20);
    /* Dubbele id (een ander apparaat bleef halverwege): de oudste weg, met een regel in het logboek. */
    const hz2 = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst); hz2.items.w1111 = { naam: 'Bellen oud' }; od.zet('doen_' + huis + '.json', JSON.stringify(hz2));
    const wz = JSON.parse(od.bestanden['doen_' + werk + '.json'].tekst); wz.items.w1111.ontv = '2026-11-29T16:00'; od.zet('doen_' + werk + '.json', JSON.stringify(wz));
    w.__doen.kiesMap(huis); await rust(3000); w.__doen.kiesMap(werk); await rust(3000); await rust(3000);
    controle('dubbele id: weg uit het bestand met de oudste (Huis), blijft in Werk; in het logboek', !inBestand(huis, 'w1111') && inBestand(werk, 'w1111') && /Bellen oud: stond in/.test(JSON.stringify(await w.__doen.kvGet('logboek'))),
      [inBestand(huis, 'w1111'), inBestand(werk, 'w1111')].join());
    w.close();
  }

  /* 5z87. Stap 10 deel 2: een map verwijderen (§4.6). */
  if (deel('5z87 map verwijderen (stap 10)')) {
    const od = onedrive('actie;Los\nactie;Bellen\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Bellen' } },{ actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Gras', lijst: 'l1111', notitie: 'kort' } }, { actie: 'nieuw', soort: 'item', id: 'i3333', velden: { naam: 'Lamp', klaar: '2026-11-28T10:00' } },{ actie: 'archief', soort: 'archief', id: 'h1111', naam: 'Lamp', tijd: '2026-11-28T10:00' }], huis));
    await rust(2500);
    const centraal = () => JSON.parse(od.bestanden['doen.json'].tekst);
    w.__doen.mapBewerken(huis); await stil(30);
    const velden = [...d.querySelectorAll('#keuze .veld')].map((x) => (x.querySelector('label,.label2,.vh') || {}).textContent).join();
    controle('mappaneel: Naam, Notitie, Kleur, Link, Tags (11 dec) (alleen voor de schermlezer); prullenbak naast Opslaan', velden === 'Naam,Notitie,Kleur,Link,Tags' && !d.querySelector('#keuze .label2') && !!d.getElementById('mapWeg') && d.getElementById('mapWeg').nextElementSibling.id === 'mapOpslaan', velden);
    {
      const cr = (hx) => { const l = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; const [r, g, b] = [1, 3, 5].map((j) => parseInt(hx.slice(j, j + 2), 16)); const L = 0.2126 * l(r) + 0.7152 * l(g) + 0.0722 * l(b); return 1.05 / (L + 0.05); };
      const k = JSON.parse(w.eval('JSON.stringify(KLEUR_HEX)'));
      controle('mapkleuren (1 dec): leisteen blijft; de andere levendig: wit erop minstens 4,5, en lichter dan in 029 (contrast onder 5,5)', k.leisteen === '#334E68' && Object.values(k).every((x) => cr(x) >= 4.5) && Object.entries(k).every(([n, x]) => n === 'leisteen' || cr(x) < 5.5), Object.entries(k).map(([n, x]) => n + ' ' + cr(x).toFixed(1)).join(', '));
    }
    controle('kleur Okergeel #AF5B07 (in plaats van Oker)', !![...d.querySelectorAll('#mapKleur button')].find((b) => /Okergeel/.test(b.getAttribute('aria-label') || '')) && w.eval("KLEUR_HEX.oker") === '#AF5B07');
    d.getElementById('mapWeg').click(); await rust(1500); await slaap(300); // 30 nov: eerst vers ophalen
    controle('vraag: "Huis verwijderen?", "2 items gaan naar Zonder map."', d.getElementById('keuze').getAttribute('aria-label') === 'Huis verwijderen?' && /2 items gaan naar Map\?\./.test(d.getElementById('keuze').textContent));
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await stil(60);
    const lokaal = () => [w.__doen.model.mappen.has(huis), w.__doen.gekozen, w.__doen.model.items.has('i1111') ? w.__doen.model.items.get('i1111').naam : '-', w.__doen.model.items.has('i2222') ? (w.__doen.model.items.get('i2222').lijst || '') + '/' + w.__doen.model.items.get('i2222').notitie : '-', w.__doen.model.items.has('i3333')].join('|');
    controle('meteen hier: map weg, geen gekozen, items in Zonder map ("Bellen [Huis]", Gras zonder lijst), gedaan niet', lokaal() === 'false||Bellen [Huis]|/kort|false' && d.getElementById('kopNaam').textContent === 'Doen'
      && /Huis verwijderd; 2 items staan nu in Map\? \(1 naam met \[Huis\] erbij\)\./.test(d.getElementById('meldingen').textContent), lokaal() + ' / ' + d.getElementById('meldingen').textContent);
    await slaap(1500);
    controle('in OneDrive nog niets veranderd (wacht op de Ongedaan-tijd)', !!od.bestanden['doen_' + huis + '.json'] && !!centraal().mappen[huis] && !centraal().items.i1111);
    [...d.querySelectorAll('#meldingen .melding .knop')].find((b) => b.textContent === 'Ongedaan maken').click(); await stil(60);
    controle('Ongedaan maken: alles terug zoals het was, wachtrij leeg', [w.__doen.model.mappen.has(huis), w.__doen.gekozen === huis, w.__doen.modelVan(huis).items.get('i2222').lijst, w.__doen.model.items.has('i1111'), w.__doen.wachtrij.length].join('|') === 'true|true|l1111|false|0'
      && d.getElementById('kopNaam').textContent === 'Huis');
    w.__doen.mapBewerken(huis); await stil(30); d.getElementById('mapWeg').click(); await rust(1500); await slaap(300); // 30 nov: eerst vers ophalen
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await stil(30);
    await slaap(7500); await rust(4000); await rust(3000);
    const c = centraal();
    controle('na de Ongedaan-tijd: items in doen.json, map weg, bestand in de prullenbak; Gedaan en Archief mee met het bestand', !od.bestanden['doen_' + huis + '.json'] && (od.gewist || []).includes('doen_' + huis + '.json')
      && !(c.mappen || {})[huis] && c.items.i1111.naam === 'Bellen [Huis]' && !c.items.i2222.lijst && c.items.i2222.notitie === 'kort' && !c.items.i3333, JSON.stringify(c));
    controle('hier: geen kopie meer, wachtrij leeg; regel in het logboek', !w.__doen.kopieen.has(huis) && !(await w.__doen.kvGet('kopie_' + huis)) && w.__doen.wachtrij.length === 0
      && /verwijderd \(in de prullenbak van OneDrive\)/.test(JSON.stringify(await w.__doen.kvGet('logboek')))
      /* De gewone volgorde: eerst de items in doen.json, dan het bestand weg; het vangnet (review 30 nov) is niet nodig. */
      && !/van elders eerst naar (Zonder map|Map\?)/.test(JSON.stringify(await w.__doen.kvGet('logboek'))));
    /* doen.json is (even) niet te lezen: de ronde gaat door met de andere bestanden, maar het mapbestand blijft staan
       tot de items in doen.json staan (nooit nergens). */
    const tuin = await maak('Tuin');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 't1111', velden: { naam: 'Snoeien' } }], tuin)); await rust(3000);
    const goed = od.bestanden['doen.json'].tekst;
    w.__doen.mapBewerken(tuin); await stil(30); d.getElementById('mapWeg').click(); await rust(1500); await slaap(300); // 30 nov: eerst vers ophalen
    [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await stil(30);
    od.zet('doen.json', '{ kapot');
    await slaap(7500); await rust(4000); await rust(3000);
    controle('doen.json onleesbaar: het mapbestand blijft staan (met het item)', !!od.bestanden['doen_' + tuin + '.json'] && !!JSON.parse(od.bestanden['doen_' + tuin + '.json'].tekst).items.t1111);
    od.zet('doen.json', goed); w.__doen.planSync(0, true); await rust(4000); await rust(4000);
    controle('daarna: eerst het item in doen.json, dan het bestand weg', !od.bestanden['doen_' + tuin + '.json'] && !!centraal().items.t1111 && w.__doen.wachtrij.length === 0, w.__doen.wachtrij.map((h) => h.actie).join());
    /* Een lege map: zonder vraag. */
    const leeg = await maak('Leeg');
    w.__doen.mapBewerken(leeg); await stil(30); d.getElementById('mapWeg').click(); await rust(1500); await slaap(300); // 30 nov: eerst vers ophalen
    controle('lege map: geen vraag, meteen weg met Ongedaan maken', !d.getElementById('keuze') && !w.__doen.model.mappen.has(leeg) && /Leeg verwijderd\./.test(d.getElementById('meldingen').textContent));
    await slaap(7500); await rust(4000);
    /* Op een ander apparaat verwijderd, met hier een wachtende wijziging: niets versturen, vragen; terugzetten. */
    const werk = await maak('Werk');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'w1111', velden: { naam: 'Mailen' } }], werk)); await rust(3000);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'w1111', veld: 'notitie', oud: '', nieuw: 'van hier' }], werk));
    const c2 = centraal(); delete c2.mappen[werk]; od.zet('doen.json', JSON.stringify(c2)); delete od.bestanden['doen_' + werk + '.json'];
    await rust(4000);
    controle('elders verwijderd met een wachtende wijziging: niets verstuurd, melding met Terugzetten met mijn wijzigingen', !od.bestanden['doen_' + werk + '.json'] && w.__doen.wachtrij.length === 1
      && /Werk is op een ander apparaat verwijderd\. 1 wijziging staat nog op dit apparaat\./.test(d.getElementById('meldingen').textContent), d.getElementById('meldingen').textContent);
    [...d.querySelectorAll('#meldingen .melding .knop')].find((b) => b.textContent === 'Terugzetten met mijn wijzigingen').click();
    await slaap(300); await rust(4000); await rust(3000);
    const wb = od.bestanden['doen_' + werk + '.json'];
    controle('terugzetten: bestand en map terug, met de wijziging', !!wb && JSON.parse(wb.tekst).items.w1111.notitie === 'van hier' && centraal().mappen[werk].naam === 'Werk' && w.__doen.wachtrij.length === 0,
      [!!wb, wb && wb.tekst.slice(0, 200), JSON.stringify(centraal().mappen), w.__doen.wachtrij.length].join(' / '));
    /* Elders verwijderd zonder wachtende wijziging terwijl hij gekozen is: stil weg, melding, geen gekozen. */
    const c3 = centraal(); delete c3.mappen[werk]; od.zet('doen.json', JSON.stringify(c3)); delete od.bestanden['doen_' + werk + '.json'];
    w.__doen.planSync(0, true); await rust(4000);
    controle('elders verwijderd, niets wachtend, gekozen: hier weg, melding, kop Doen', w.__doen.gekozen === '' && !w.__doen.kopieen.has(werk) && /Werk is op een ander apparaat verwijderd\./.test(d.getElementById('meldingen').textContent) && d.getElementById('kopNaam').textContent === 'Doen');
    w.close();
  }

  /* 5z91. Stap 11: zoeken met "/" in alle mappen. */
  if (deel('5z91 zoeken in alle mappen')) {
    const od = onedrive('actie;Bellen tandarts\nactie;Post\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'h1111', velden: { naam: 'Bellen schilder', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'h2222', velden: { naam: 'Bellen loodgieter', klaar: '2026-11-28T10:00' } }], huis)); await rust(2500);
    const werk = await maak('Werk');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'w1111', velden: { naam: 'Bellen klant' } }, { actie: 'nieuw', soort: 'item', id: 'w2222', velden: { naam: 'Notulen', soort: 'notitie', notitie: 'bellen terug' } }], werk)); await rust(2500);
    /* Werk heeft hier geen kopie meer: de eerste "/" haalt hem op. */
    w.__doen.kiesMap(huis); await rust(2000);
    (w.__doen.kopieen.delete(werk), w.__doen.modellen.delete(werk));
    const vak = d.getElementById('doenTekst'); vak.focus();
    const typ = async (x) => { vak.value = x; vak.dispatchEvent(new w.Event('input')); await stil(30); };
    await typ('/bel'); await rust(4000);
    const secties = () => [...d.querySelectorAll('#doenLijst .blok:not(.zoekgedaan)')].map((s) => s.querySelector('.kopnaam').textContent + ':' + [...s.querySelectorAll('.zoekrij .nm')].map((x) => x.textContent).join('+')).join(' | ');
    const ig = d.querySelector('#doenLijst [data-blok="zoekgedaan:' + huis + '"]');
    controle('"/bel": per map, huidige eerst, Zonder map laatst; wat gedaan is in het blok Gedaan / Archief onder die map (17 dec); ontbrekende map opgehaald', secties() === 'Huis:Bellen schilder | Werk:Bellen klant+Notulen | Zonder map:Bellen tandarts' && !!ig && ig.querySelectorAll('.gedaanrij').length === 1 && ig.previousElementSibling && ig.previousElementSibling.dataset.blok === 'zoek:' + huis && !!w.__doen.kopieVan(werk) && d.getElementById('doenFilters').hidden, secties());
    /* 3 dec: dezelfde regel als op Lijsten: de lijst als label, gedaan in de wanneer-regel, het stukje op de plek van de notitie. */
    const regels = () => [...d.querySelectorAll('.zoekrij')].map((r) => [(r.querySelector('.lijstlabel') || {}).textContent || '', /^gedaan/.test((r.querySelector('.wanneer') || {}).textContent || '') ? 'gedaan' : '', (r.querySelector('.notitie.stukje') || {}).textContent || ''].join('/')).join('|');
    controle('grijs eronder de lijst; in de notitie gevonden: een stukje ervan (30 nov; 3 dec als op Lijsten)', regels() === 'Tuin//|//|//bellen terug|//', regels());
    controle('+ is uit met "/"', d.getElementById('doenInbox').classList.contains('uit') && !d.querySelector('#tagLijst .tagoptie.nieuw:not([hidden])'));
    d.getElementById('doenInbox').click(); await stil(30);
    controle('+ doet met "/" niets', Array.from(w.__doen.modelVan(huis).items.values()).length === 2 && vak.value === '/bel');
    await typ('/#'); await stil(10); await typ('/notu'); await stil(10);
    controle('notities ook (naam), met blaadje', secties() === 'Werk:Notulen' && !!d.querySelector('.zoekrij .blaadje svg'), secties());
    await typ('/bel');
    [...d.querySelectorAll('.zoekrij')].find((r) => r.querySelector('.nm').textContent === 'Bellen klant').querySelector('.tekstknop').click(); await stil(60);
    controle('tik: meteen het bewerkscherm van Bellen klant (map Werk); de gekozen map en het zoeken blijven (1 dec)', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Bellen klant' && w.__doen.bewerkStand.map === werk && w.__doen.gekozen === huis && vak.value === '/bel', w.__doen.gekozen + ' ' + vak.value);
    w.history.back(); await slaap(150);
    controle('terug: weer het zoeken met "/bel"', vak.value === '/bel' && !!d.querySelector('.zoekrij'), vak.value);
    const zr = (n) => [...d.querySelectorAll('.zoekrij')].find((r) => r.querySelector('.nm').textContent === n);
    controle('zoeken in alle mappen: het rondje is een knop; een notitie niet (1 dec)', !!zr('Bellen klant').querySelector('button.rondje') && !zr('Notulen').querySelector('button.rondje'));
    zr('Bellen klant').querySelector('.rondje').click(); await stil(30);
    controle('afvinken in een andere map: eerst grijs, nog niets verstuurd', zr('Bellen klant').classList.contains('vertrekt') && !w.__doen.modelVan(werk).items.get('w1111').klaar);
    await slaap(1800);
    controle('na 1,5 s: in Werk gedaan; de gekozen map en het zoeken blijven', !!w.__doen.modelVan(werk).items.get('w1111').klaar && w.__doen.gekozen === huis && vak.value === '/bel');
    w.__doen.kiesMap(huis); await stil(30);
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
    w.eval("kopieen.delete('" + werk + "'); modellen.delete('" + werk + "'); alleZoekKlaar()"); await typ('x'); await typ('/bel');
    controle('offline, zonder kopie: "1 map niet doorzocht"', /1 map niet doorzocht/.test(d.getElementById('doenLijst').textContent) && !/Bellen klant/.test(d.getElementById('doenLijst').textContent));
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
    await typ('');
    controle('weer gewoon typen: geen zoekregels, filters terug', !d.querySelector('.zoekrij') && !d.getElementById('doenFilters').hidden);
    w.close();
  }

  /* 5z93. Review 30 nov: map verwijderen en verplaatsen zonder verlies (A1, A2, A3, A6). */
  if (deel('5z93 review: map verwijderen en verplaatsen zonder verlies')) {
    const id = (w, n) => w.__doen.mapLijst().find((c) => c.naam === n).id;
    const plus = async (w, n) => { const d = w.document; d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); return id(w, n); };
    /* A1: verwijderen met een verouderde kopie; een ander apparaat zette intussen iets in de map. */
    {
      const od = onedrive('actie;Los\n');
      const idbA = new (require('fake-indexeddb').IDBFactory)(), idbB = new (require('fake-indexeddb').IDBFactory)();
      const wA = await start(od, null, idbA); await rust(1500); const dA = wA.document;
      const werk = await plus(wA, 'Werk');
      wA.__doen.handelen(wA.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'a1111', velden: { naam: 'Oud item' } }], werk)); await rust(2500);
      const wB = await start(od, null, idbB); await rust(2000);
      wB.__doen.kiesMap(werk); await rust(3000);
      wB.__doen.handelen(wB.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'b2222', velden: { naam: 'Nieuw van elders', notitie: 'belangrijk' } }], werk)); await rust(3000);
      wB.close(); vensters.splice(vensters.indexOf(wB), 1);
      wA.__doen.planSync(0, true); await rust(3000);
      await wA.__doen.mapVerwijderen(werk); await stil(100);
      const ja = [...dA.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen'); if (ja) ja.click();
      await slaap(7600); await rust(4000); await rust(4000); await rust(4000);
      const c = JSON.parse(od.bestanden['doen.json'].tekst);
      const namen = Object.values(c.items).map((x) => x.naam).sort().join();
      controle('A1: verwijderen met een oude kopie: ook het item van elders komt in Zonder map, daarna pas het bestand weg', namen === 'Los,Nieuw van elders,Oud item' && !od.bestanden['doen_' + werk + '.json'] && Object.values(c.items).find((x) => x.naam === 'Nieuw van elders').notitie === 'belangrijk', namen);
      wA.close(); vensters.length = 0;
    }
    /* A2: één ontvang vervalt (naam intussen bezet in Zonder map), een andere lukt: het bestand mag toch niet weg met dat item. */
    {
      const od = onedrive('actie;Los\n');
      const w = await start(od); await rust(1500); const d = w.document;
      const huis = await plus(w, 'Huis');
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'i1111', velden: { naam: 'Bellen', notitie: 'nummer 0612' } }, { actie: 'nieuw', soort: 'item', id: 'i2222', velden: { naam: 'Gras' } }], huis)); await rust(2500);
      await w.__doen.mapVerwijderen(huis); await stil(100);
      [...d.querySelectorAll('#keuze .knop')].find((b) => b.textContent === 'Verwijderen').click(); await stil(100);
      const c0 = JSON.parse(od.bestanden['doen.json'].tekst); c0.items.x9999 = { naam: 'Bellen' }; od.zet('doen.json', JSON.stringify(c0));
      await slaap(7600); await rust(4000); await rust(4000); await rust(4000);
      const c = JSON.parse(od.bestanden['doen.json'].tekst);
      controle('A2: het vervallen item komt alsnog in Zonder map (met [Huis]), met zijn notitie; daarna is het bestand weg', !!c.items.i1111 && c.items.i1111.naam === 'Bellen [Huis]' && c.items.i1111.notitie === 'nummer 0612' && !!c.items.i2222 && !od.bestanden['doen_' + huis + '.json'], JSON.stringify(c.items));
      w.close(); vensters.length = 0;
    }
    /* A3: binnen de Ongedaan-tijd van map verwijderen een nieuwe map maken en er iets in zetten. */
    {
      const od = onedrive('actie;Los\n');
      const w = await start(od); await rust(1500); const d = w.document;
      const oud = await plus(w, 'Oud'); await rust(3000);
      await w.__doen.mapVerwijderen(oud); await stil(100);
      const nieuw = await plus(w, 'Nieuw');
      w.__doen.kiesMap(nieuw); await slaap(2500);
      d.getElementById('doenTekst').value = 'Belangrijke actie'; d.defaultView.__doen.actieToevoegen(); await slaap(2500);
      await slaap(6000); await rust(5000); await rust(5000);
      const f = od.bestanden['doen_' + nieuw + '.json'];
      controle('A3: de nieuwe map is niet "elders verwijderd"; de actie staat in zijn bestand', !!f && /Belangrijke actie/.test(f.tekst) && !/op een ander apparaat verwijderd/.test(d.getElementById('meldingen').textContent) && !od.bestanden['doen_' + oud + '.json']);
      w.close(); vensters.length = 0;
    }
    /* A6: verplaatst naar Werk (nog niet verstuurd), Werk elders verwijderd, Weggooien: het item blijft in de bron. */
    {
      const od = onedrive('actie;Los\n');
      const echt = od.fetch; let offline = false;
      const w = await start({ fetch: async (u, i) => { if (offline) throw new TypeError('Failed to fetch'); return echt(u, i); } }); await rust(1500); const d = w.document;
      const huis = await plus(w, 'Huis'), werk = await plus(w, 'Werk');
      w.__doen.kiesMap(werk); await rust(2000); w.__doen.kiesMap(huis); await rust(2000);
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'x1111', velden: { naam: 'Paspoort verlengen', notitie: 'voor 1 maart' } }], huis)); await rust(2500);
      offline = true;
      w.__doen.actieOpenen('x1111'); await stil(50); w.__doen.bewerkStand.map = werk; d.getElementById('actieOpslaan').click(); await slaap(200);
      const c = JSON.parse(od.bestanden['doen.json'].tekst); delete c.mappen[werk]; od.zet('doen.json', JSON.stringify(c)); delete od.bestanden['doen_' + werk + '.json'];
      offline = false; w.__doen.planSync(0, true); await rust(4000);
      const knop = [...d.querySelectorAll('#meldingen .knop')].find((b) => b.textContent === 'Weggooien');
      if (knop) knop.click(); await slaap(200); w.__doen.planSync(0, true); await rust(4000); await rust(3000);
      const hu = JSON.parse(od.bestanden['doen_' + huis + '.json'].tekst).items;
      controle('A6: Weggooien bij een elders verwijderde doelmap: het verplaatste item blijft in Huis', !!knop && !!hu.x1111 && hu.x1111.notitie === 'voor 1 maart', JSON.stringify(hu));
      w.close(); vensters.length = 0;
    }
    /* A11: een backup bekijken (Backups → regel): het paneel telt de items en Terugzetten wordt bruikbaar. */
    {
      const od = onedrive('actie;Los\nactie;Melk\n');
      const w = await start(od); await rust(1500); const d = w.document;
      od.zet('backups/doen_backup_20261120.json', od.bestanden['doen.json'].tekst);
      d.getElementById('tab-instellingen').click(); await stil(50);
      await w.eval('backupsOpenen()'); await slaap(200);
      const best = d.querySelector('.backupbestand[data-b=""]'); if (best) best.click(); await stil(50);
      const rij = d.querySelector('.backuprij'); if (rij) rij.click(); await slaap(300);
      const k = d.getElementById('keuze');
      controle('A11: backup bekijken: Items 2, Terugzetten aan', !!k && /Items\s*2/.test(k.textContent) && !k.querySelector('.knop').disabled, k ? k.textContent : 'geen paneel');
      w.close(); vensters.length = 0;
    }
    /* A8: bewerkscherm open, een ander venster kiest een andere map (dit venster volgt): niet "verwijderd" en niet dicht. */
    {
      const od = onedrive('actie;Los\n');
      const A = await start(od); await rust(1500); const dA = A.document;
      const huis = await plus(A, 'Huis'), werk = await plus(A, 'Werk');
      A.__doen.kiesMap(huis); await rust(2000);
      A.__doen.handelen(A.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'x1111', velden: { naam: 'Kraan' } }], huis)); await rust(2500);
      A.__doen.actieOpenen('x1111'); await stil(50);
      const n = dA.getElementById('actieNotitie'); n.value = 'nog niet opgeslagen'; n.dispatchEvent(new A.Event('input'));
      A.eval("gekozen = '" + werk + "'; mapGewisseld();"); await slaap(300);
      A.__doen.planSync(0, true); await rust(3000); A.eval('tekenAlles()'); await stil(50);
      controle('A8: ander venster kiest een andere map: bewerkscherm blijft open met de tekst, geen "verwijderd"', !dA.getElementById('actieScherm').hidden && dA.getElementById('actieNotitie').value === 'nog niet opgeslagen' && !/verwijderd/.test(dA.getElementById('meldingen').textContent), dA.getElementById('meldingen').textContent);
      A.close(); vensters.length = 0;
    }
    /* A4: twee vensters tegelijk in beeld (geen visibilitychange), offline: het tweede mag de wachtrij van het eerste
       niet overschrijven. */
    {
      const od = onedrive('actie;Schilder bellen\n');
      const echt = od.fetch; let offline = false;
      od.fetch = async (u, i) => { if (offline) throw new TypeError('Failed to fetch'); return echt(u, i); };
      const idb = new (require('fake-indexeddb').IDBFactory)();
      const voeg = async (w, n) => { const i = w.document.getElementById('doenTekst'); i.value = n; i.dispatchEvent(new w.Event('input')); w.document.defaultView.__doen.actieToevoegen(); await slaap(300); };
      const A = await start(od, null, idb); const B = await start(od, null, idb); await rust(2000);
      offline = true;
      await voeg(A, 'Appels');
      await voeg(B, 'Kaas');
      await slaap(500);
      A.close(); B.close(); vensters.length = 0;
      offline = false;
      const C = await start(od, null, idb); await rust(3000);
      const namen = R(od.bestanden['doen.json'].tekst).split('\n').filter((x) => x.startsWith('actie')).map((x) => x.split(';')[1]).sort().join();
      controle('A4: twee vensters tegelijk: beide nieuwe acties komen aan (één keer)', namen === 'Appels,Kaas,Schilder bellen', namen);
      C.close(); vensters.length = 0;
    }
  }
  if (deel('5z9s lijstscherm: een lijst openen zoals een afdeling in thuis')) {
    const od = onedrive('actie;Los\n');
    const w = await start(od); await rust(1500); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30);
    const v = d.getElementById('mapTekst'); v.value = 'Werk'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500);
    const b = w.__doen.mapLijst()[0].id;
    await kiesMapNaam(w, d, 'Werk');
    const vandaag = w.__doen.datumTekst(new Date()), gisteren = w.__doen.datumTekst(new Date(Date.now() - 86400000));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'NU' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Ooit' } },{ actie: 'nieuw', soort: 'item', id: 'n1111', velden: { naam: 'Begroting', lijst: 'l1111', datum: '2099-12-08' } }, { actie: 'nieuw', soort: 'item', id: 'n2222', velden: { naam: 'Zakelijke achterstand', lijst: 'l1111', datum: gisteren } },{ actie: 'nieuw', soort: 'item', id: 'n3333', velden: { naam: 'Aantekening', lijst: 'l1111', soort: 'notitie' } }, { actie: 'nieuw', soort: 'item', id: 'n4444', velden: { naam: 'Klaar ding', lijst: 'l1111', klaar: '2026-11-01T10:00' } },{ actie: 'nieuw', soort: 'item', id: 'n5555', velden: { naam: 'Zonder lijst', datum: vandaag } }], b));
    d.getElementById('tab-mappen').click(); await stil(30);
    d.querySelector('#mapLijst .maprij[data-id="' + b + '"] .naar').click(); await stil(30);
    const tal = (id) => d.querySelector('#mapScherm .maprij[data-id="' + id + '"] .lijsttal').textContent;
    controle('mapscherm: aantal open acties en notities per lijst (gedaan telt niet)', tal('l1111') === '3' && tal('l2222') === '0', tal('l1111') + ' ' + tal('l2222'));
    d.querySelector('#mapLos .kopbalk').click(); await stil(20);
    const los = d.querySelector('#mapLos .zoekrij[data-id="n5555"]');
    controle('Lijst?: tweede regel met de datum, geen schuine pijl meer (1 dec)', !!los.querySelector('.wanneer .pasblok') && !los.querySelector('.spring'));
    v.focus(); v.value = 'begr'; v.dispatchEvent(new w.Event('input')); await stil(20);
    const tr = d.querySelector('#mapTreffers .zoekrij[data-id="n1111"]');
    controle('zoeken: de treffer met datum, zonder lijstnaam en zonder schuine pijl', !!tr && !!tr.querySelector('.wanneer .pasblok') && !/NU/.test(tr.querySelector('.tekstknop').textContent) && !tr.querySelector('.spring'));
    v.value = ''; v.dispatchEvent(new w.Event('input')); await stil(20);
    d.querySelector('#mapScherm .maprij[data-id="l1111"]').click(); await stil(30);
    const namen = () => [...d.querySelectorAll('#mapScherm .mapinhoud .zoekrij .nm')].map((x) => x.textContent).join();
    controle('lijstscherm: kop NU met de map eronder, potlood; A–Z (ook te laat op naam, 2 dec), notities erna; geen gedane', d.querySelector('#mapScherm .wdkop h2 .nm').textContent === 'NU' && d.querySelector('#mapScherm .wdkop h2 .sub').textContent === 'Werk'
      && !!d.querySelector('#mapScherm .wdkop .bewerk') && namen() === 'Begroting,Zakelijke achterstand,Aantekening' && d.querySelector('#lijstItems .tal').textContent === '2' && d.querySelector('#lijstNotities .tal').textContent === '1' && d.querySelector('#lijstItems .kopnaam').textContent === 'Acties' && d.querySelector('#lijstNotities .kopnaam').textContent === 'Notities', namen());
    { const k = d.getElementById('sorteren');
      controle('lijstscherm: de sorteerknop in de titelbalk (1 dec, avond)', !k.hidden);
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'n6666', velden: { naam: 'Aanvraag', lijst: 'l1111', datum: '2099-01-05' } }], b)); await stil(30);
      await sorteerKies(w, d, 'az');
      controle('A–Z: alles op naam, ook te laat', namen() === 'Aanvraag,Begroting,Zakelijke achterstand,Aantekening', namen());
      await sorteerKies(w, d, 'datum');
      controle('tik: acties op datum (te laat eerst), notities blijven op naam', namen() === 'Zakelijke achterstand,Aanvraag,Begroting,Aantekening' || namen() === 'Zakelijke achterstand,Aanvraag,Begroting,Aantekening', namen());
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'n6666', veld: 'datum', oud: '2099-01-05', nieuw: '2099-12-20' }], b)); await stil(30);
      controle('op datum: Begroting (8 dec) voor Aanvraag (20 dec)', namen() === 'Zakelijke achterstand,Begroting,Aanvraag,Aantekening', namen());
      await sorteerKies(w, d, 'az');
      controle('terug naar A–Z: Aanvraag voor Begroting', namen() === 'Aanvraag,Begroting,Zakelijke achterstand,Aantekening', namen());
      d.querySelector('#lijstNotities .kopbalk').click(); await stil(30);
      controle('Notities inklappen: dicht (aantal blijft), bewaard per apparaat', !d.querySelector('#lijstNotities .lijst') && d.querySelector('#lijstNotities .tal').textContent === '1' && w.__doen.lijstenStand.dicht.has('ls:notities'));
      d.querySelector('#lijstNotities .kopbalk').click(); await stil(30);
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'weg', soort: 'item', id: 'n6666' }], b)); await stil(30);
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'n1111', veld: 'prio', oud: '', nieuw: 'hoog' }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'vast', oud: '', nieuw: '1' }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'link', oud: '', nieuw: 'https://voorbeeld.nl/' + 'x'.repeat(10) }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'naam', oud: 'Begroting', nieuw: 'Begroting met een hele lange naam die nooit op een regel past' }], b)); await stil(30);
      const br = d.querySelector('#lijstItems .zoekrij[data-id="n1111"]');
      controle('lijstscherm: punaise en ster rechts in de regel, zoals op Lijsten; het linkje naast de naam, niet erin (review 2 dec)', br.querySelectorAll('.rijmerk svg').length === 2 && /vastgezet/.test(br.querySelector('.vh').textContent) && !!br.querySelector('.nmrij > .nm + .heeftlink') && !br.querySelector('.nm .heeftlink'));
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'zet', soort: 'item', id: 'n1111', veld: 'prio', oud: 'hoog', nieuw: '' }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'vast', oud: '1', nieuw: '' }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'link', oud: 'https://voorbeeld.nl/xxxxxxxxxx', nieuw: '' }, { actie: 'zet', soort: 'item', id: 'n1111', veld: 'naam', oud: 'Begroting met een hele lange naam die nooit op een regel past', nieuw: 'Begroting' }], b)); await stil(30); }
    controle('lijstscherm: de balk zegt "Actie of notitie"', v.placeholder === 'Actie of notitie');
    v.focus(); v.value = 'Rapport'; v.dispatchEvent(new w.Event('input')); await stil(20);
    controle('lijstscherm, typen: geen keuze boven de balk (1 dec, avond)', d.getElementById('tagLijst').hidden);
    d.getElementById('mapPlus').click(); await stil(20);
    controle('typen: filtert; + keuze alleen actie en notitie', namen() === '' && /Niets gevonden/.test(d.querySelector('#mapScherm .mapinhoud').textContent) && [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].map((x) => x.dataset.soort).join() === 'actie,notitie');
    w.eval('mapPlusDoen()'); await stil(30);
    const rap = JSON.stringify(Array.from(w.__doen.modelVan(b).items.values()).filter((x) => x.naam === 'Rapport').map((x) => x.lijst));
    controle('lijstscherm: de +-knop heet Actie toevoegen (1 dec)', d.getElementById('mapPlus').getAttribute('aria-label') === 'Actie toevoegen');
    controle('toevoegen (+, standaard): in deze lijst, vak leeg, de regel licht op', rap === '["l1111"]' && v.value === '' && !!d.querySelector('#mapScherm .mapinhoud .zoekrij.oplicht'), rap);
    v.focus(); v.value = 'Losse aantekening'; v.dispatchEvent(new w.Event('input')); await stil(20); d.getElementById('mapPlus').click(); await stil(20);
    [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'notitie').click(); await stil(40);
    { const nid = (Array.from(w.__doen.modelVan(b).items.values()).find((x) => x.naam === 'Losse aantekening') || {}).id;
      controle('lijstscherm, + notitie: in Notities en die regel licht op (review 2 dec)', !!nid && !!d.querySelector('#lijstNotities .zoekrij.oplicht[data-id="' + nid + '"]'));
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'weg', soort: 'item', id: nid }], b)); await stil(30); }
    d.querySelector('#mapScherm .mapinhoud .zoekrij[data-id="n1111"] .tekstknop').click(); await stil(40);
    controle('tik: het bewerkscherm over het lijstscherm, niet naar Lijsten (1 dec)', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Begroting' && d.getElementById('scherm-doen').hidden && !d.getElementById('scherm-mappen').hidden);
    w.history.back(); await slaap(150);
    controle('terug: weer het lijstscherm van NU', !d.getElementById('mapScherm').hidden && !!d.getElementById('lijstItems') && d.querySelector('#mapScherm .wdkop h2 .nm').textContent === 'NU', d.getElementById('mapScherm').hidden + ' ' + !!d.getElementById('lijstItems') + d.getElementById('actieScherm').hidden + ' ' + w.eval('deel.tab'));
    w.history.back(); await slaap(150);
    controle('nog eens terug: het mapscherm, NU licht op', !!d.querySelector('#mapScherm .maprij.oplicht[data-id="l1111"]') && !d.getElementById('lijstItems'));
    d.querySelector('#mapScherm .maprij[data-id="l2222"]').click(); await stil(30);
    controle('lege lijst: "Geen acties of notities"', /Geen acties of notities/.test(d.querySelector('#mapScherm .mapinhoud').textContent));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'weg', soort: 'lijst', id: 'l2222' }], b)); await stil(30);
    controle('lijst elders verwijderd: terug naar het mapscherm', !d.getElementById('lijstItems') && !!d.querySelector('#mapScherm .maprij'));
    d.querySelector('#mapScherm .terug').click(); await stil(30);
    controle('terug uit het mapscherm: Mappen', !d.getElementById('scherm-mappen').hidden && d.getElementById('mapScherm').hidden);
  }

  /* 5z92. Het mapscherm met invoerbalk (29 nov, zoals een winkel in thuis); kop "Doen"; linkteken. */
  if (deel('5z92 mapscherm: zoeken en toevoegen, kop, link')) {
    const od = onedrive('actie;Los\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis');
    const werk = await maak('Werk');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Klussen' } }, { actie: 'nieuw', soort: 'item', id: 'h1111', velden: { naam: 'Kraan', lijst: 'l2222', link: 'https://example.org' } }, { actie: 'nieuw', soort: 'item', id: 'h2222', velden: { naam: 'Kruiden', soort: 'notitie', lijst: 'l1111' } }], huis));
    w.__doen.handelen([{ actie: 'zet', soort: 'map', b: '', id: huis, veld: 'link', oud: '', nieuw: 'https://example.org/huis' }, { actie: 'zet', soort: 'map', b: '', id: huis, veld: 'notitie', oud: '', nieuw: 'Sleutel bij buren' }]); await rust(2500);
    const v = d.getElementById('mapTekst');
    d.getElementById('tab-mappen').click(); await stil(30);
    controle('Mappen: placeholder Map; linkteken achter de naam van Huis', v.placeholder === 'Map' && !!d.querySelector('#mapLijst .maprij[data-id="' + huis + '"] .nm .heeftlink') && !d.querySelector('#mapLijst .maprij[data-id="' + werk + '"] .heeftlink'));
    d.querySelector('#mapLijst .maprij[data-id="' + huis + '"] .naar').click(); await stil(30);
    controle('mapscherm (Huis, niet gekozen): balk blijft, placeholder "Lijst, actie of notitie"; geen notitie of link meer onder de kop (12 dec)', !d.getElementById('balk-mappen').hidden && v.placeholder === 'Lijst, actie of notitie' && w.__doen.gekozen === werk
      && !d.querySelector('#mapScherm .kopnotitie') && !/Sleutel bij buren/.test(d.getElementById('mapScherm').textContent));
    d.querySelector('#mapScherm .wdkop h2').click(); await stil(40);
    controle('een tik op de naam in de kop: het leesvenster van de map, met notitie en link', !!d.getElementById('keuze') && d.querySelector('#keuze .leesnaam').textContent === 'Huis' && /Sleutel bij buren/.test(d.getElementById('keuze').textContent) && !!d.querySelector('#keuze .link'), d.getElementById('keuze') ? d.getElementById('keuze').textContent.slice(0, 80) : 'geen venster');
    w.eval('sluitKeuze()'); await stil(20);
    const typ = async (x) => { v.focus(); v.value = x; v.dispatchEvent(new w.Event('input')); await stil(20); };
    const lijsten = () => [...d.querySelectorAll('#mapScherm .maprij .nm')].map((x) => x.textContent).join();
    const treffers = () => [...d.querySelectorAll('#mapTreffers .zoekrij .nm')].map((x) => x.textContent).join();
    await typ('kr');
    controle('typen: lijsten zonder treffer weg, daaronder "Acties en notities" (naam), met linkteken', !/Lijsten/.test(d.getElementById('mapScherm').textContent.replace('Lijst, actie', '')) && treffers() === 'Kraan,Kruiden' && !!d.querySelector('#mapTreffers .zoekrij[data-id="h1111"] .heeftlink'), lijsten() + ' / ' + treffers());
    await typ('tu');
    controle('typen: passende lijst blijft (geen grepen), geen treffers', lijsten() === 'Tuin' && !d.getElementById('mapTreffers') && !d.getElementById('lijstVolgorde'), lijsten());
    controle('tabel Lijsten: een lijsticoon voor elke naam', d.querySelectorAll('#mapScherm .maprij').length > 0 && [...d.querySelectorAll('#mapScherm .maprij')].every((r) => !!r.querySelector('.lijstic svg') && r.querySelector('.lijstic').nextElementSibling.classList.contains('nm')));
    await typ('xyz');
    controle('niets: "Niets gevonden"', /Niets gevonden/.test(d.getElementById('mapScherm').textContent));
    await typ('Schuur');
    controle('mapscherm, typen: geen keuze boven de balk (1 dec, avond)', d.getElementById('tagLijst').hidden);
    d.getElementById('mapPlus').click(); await stil(20);
    controle('+ keuze: Lijst, actie en notitie (lijst eerst, 30 nov avond); overal alleen de naam achter het icoon (geen "Lijst:"), de schermlezer hoort "Nieuwe lijst: Schuur"', [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].map((b) => b.dataset.soort).join() === 'lijst,actie,notitie'
      && [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].every((b) => b.textContent.trim() === '+Schuur' && !!b.querySelector('svg'))
      && d.querySelector('#tagLijst .tagoptie.nieuw[data-soort="lijst"]').getAttribute('aria-label') === 'Nieuwe lijst: Schuur', [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].map((b) => b.textContent).join('|'));
    [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'lijst').click(); await stil(30);
    controle('Lijst: in Huis (niet in de gekozen map), vak leeg, de lijst licht op', Array.from(w.__doen.modelVan(huis).lijsten.values()).map((l) => l.naam).join() === 'Tuin,Klussen,Schuur' && !Array.from(w.__doen.modelVan(werk).lijsten.values()).length && v.value === '' && !!d.querySelector('#mapScherm .maprij.oplicht'));
    await typ('Lamp vervangen'); d.getElementById('mapPlus').click(); await stil(20);
    [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'actie').click(); await stil(30);
    const lamp = JSON.stringify(Array.from(w.__doen.modelVan(huis).items.values()).filter((x) => x.naam === 'Lamp vervangen').map((x) => [x.soort || 'actie', x.lijst]));
    controle('+ Actie: in Huis, in Lijst? (geen actieve lijst meer, 1 dec); het vak is leeg, Lijst? gaat open en de regel licht op', lamp === '[["actie",""]]' && v.value === '' && /Tuin/.test(lijsten()) && !!d.querySelector('#mapLos .zoekrij.oplicht'), lamp);
    const lijstNamen = () => Array.from(w.__doen.modelVan(huis).lijsten.values()).map((l) => l.naam).join();
    controle('mapscherm: de +-knop heet Lijst toevoegen (1 dec)', d.getElementById('mapPlus').getAttribute('aria-label') === 'Lijst toevoegen');
    await typ('Gereedschap');
    w.eval('mapPlusDoen()'); await stil(30);
    const gid = (Array.from(w.__doen.modelVan(huis).lijsten.values()).find((l) => l.naam === 'Gereedschap') || {}).id;
    controle('mapscherm, + standaard: een lijst (de bovenste keuze, 1 dec), geen actie; vak leeg, de lijst licht op', /Gereedschap$/.test(lijstNamen()) && !Array.from(w.__doen.modelVan(huis).items.values()).some((x) => x.naam === 'Gereedschap')
      && v.value === '' && !!d.querySelector('#mapScherm .maprij.oplicht[data-id="' + gid + '"]'), lijstNamen());
    await typ('gereedschap');
    d.getElementById('mapPlus').click(); await stil(30);
    controle('mapscherm, + met een bestaande lijstnaam: de keuze zonder Lijst (actie, notitie); nog eens + = dicht', [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].map((b) => b.dataset.soort).join() === 'actie,notitie' && !d.getElementById('tagLijst').hidden
      && (d.getElementById('mapPlus').click(), d.getElementById('tagLijst').hidden));
    d.getElementById('mapPlus').click(); await stil(10); v.dispatchEvent(new w.Event('input')); await stil(10);
    controle('mapscherm: verder typen sluit de keuze', d.getElementById('tagLijst').hidden);
    v.value = ''; v.dispatchEvent(new w.Event('input')); v.blur(); d.getElementById('mapPlus').click(); await stil(10);
    controle('mapscherm, + met een leeg vak: geen keuze, de cursor in het vak', d.getElementById('tagLijst').hidden && d.activeElement === v);
    await typ('gereedschap');
    w.eval('mapPlusDoen()'); await stil(30);
    controle('mapscherm, + standaard met een bestaande lijstnaam: geen tweede lijst, die lijst licht op, vak leeg', (lijstNamen().match(/Gereedschap/gi) || []).length === 1 && v.value === '' && !!d.querySelector('#mapScherm .maprij.oplicht[data-id="' + gid + '"]'), lijstNamen());
    await typ('Maten'); d.getElementById('mapPlus').click(); await stil(20);
    [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'notitie').click(); await stil(30);
    controle('notitie: in Huis', Array.from(w.__doen.modelVan(huis).items.values()).some((x) => x.naam === 'Maten' && x.soort === 'notitie'));
    /* Lijst? in het mapscherm (30 nov): grijs, bovenaan, bij openen dicht; zonder actieve lijst gaat het open en licht de nieuwe regel op. */
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'n7777', velden: { naam: 'Aantekening', soort: 'notitie' } }, { actie: 'nieuw', soort: 'item', id: 'a7777', velden: { naam: 'Afvoer' } }, { actie: 'nieuw', soort: 'item', id: 'w7777', velden: { naam: 'Weesje', lijst: 'l9999' } }], huis));
    await typ('Zolder opruimen'); d.getElementById('mapPlus').click(); await stil(20);
    [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((b) => b.dataset.soort === 'actie').click(); await stil(30);
    const los = () => [...d.querySelectorAll('#mapLos .zoekrij .nm')].map((x) => x.textContent).join();
    const blokken = () => [...d.querySelectorAll('#mapScherm .mapinhoud > section')].map((x) => x.id || 'lijsten').join();
    controle('zonder actieve lijst: Lijst? gaat open, bovenaan, grijs; de nieuwe regel licht op; vak leeg', blokken() === 'mapLos,lijstRest' && !!d.querySelector('#mapLos .kopbalk.zonderlijst') && /Zolder opruimen/.test(los())
      && d.querySelector('#mapLos .zoekrij.oplicht').dataset.id === Array.from(w.__doen.modelVan(huis).items.values()).find((x) => x.naam === 'Zolder opruimen').id && v.value === '', blokken() + ' ' + los());
    controle('Lijst?: alleen open zonder (bestaande) lijst, acties eerst, dan notities, elk op naam', los() === 'Afvoer,Lamp vervangen,Weesje,Zolder opruimen,Aantekening,Maten', los());
    { const kn = d.querySelector('#mapLos .kopnaam');
      controle('mapscherm, zonder lijst: alleen het gestippelde lijsticoon, "Zonder lijst" voor de schermlezer (1 dec; 7 dec geen tekst)', !!d.querySelector('#mapLos .kopbalk svg.lijstic[stroke-dasharray]') && !!kn && kn.classList.contains('vh') && kn.textContent === 'Zonder lijst' && !/Lijst\?/.test(d.querySelector('#mapLos .kopbalk').textContent), kn && kn.outerHTML); }
    controle('Lijst?: de teller is het aantal regels', d.querySelector('#mapLos .tal').textContent === String(d.querySelectorAll('#mapLos .zoekrij').length));
    await typ('zold');
    controle('tijdens zoeken geen Lijst? (de treffers staan er)', !d.getElementById('mapLos') && /Zolder opruimen/.test(treffers()));
    await typ('');
    d.querySelector('#mapLos .kopbalk').click(); await stil(20);
    controle('Lijst? dichtklappen: geen regels, wel de teller', !d.querySelector('#mapLos .zoekrij') && !!d.querySelector('#mapLos .tal'));
    d.querySelector('#mapLos .kopbalk').click(); await stil(20);
    const zid = [...d.querySelectorAll('#mapLos .zoekrij')].find((r) => r.querySelector('.nm').textContent === 'Afvoer').dataset.id;
    const kozen = w.__doen.gekozen;
    d.querySelector('#mapLos .zoekrij[data-id="' + zid + '"] .tekstknop').click(); await stil(40);
    controle('tik in Lijst? (Huis is niet de gekozen map): het bewerkscherm met Afvoer, map Huis; de gekozen map blijft (1 dec)', kozen !== huis && !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Afvoer'
      && w.__doen.bewerkStand.map === huis && w.__doen.gekozen === kozen && d.getElementById('scherm-doen').hidden, kozen + ' ' + w.__doen.bewerkStand.map);
    controle('bewerkscherm van een andere map: rondje, vlag, punaise en prioriteit in de kop (11 dec); geen oog (8 dec)', !d.getElementById('actieLees') && d.querySelectorAll('#actieScherm .wdkop .merkknop').length === 4);
    d.getElementById('actiePrio').click(); await stil(30); d.querySelector('.rijmenu button').click(); await stil(30);
    controle('belangrijk in een andere map (kop van het bewerkscherm, via het prioriteitsmenu; 11 dec): meteen in het bestand van Huis', w.__doen.modelVan(huis).items.get(zid).prio === 'hoog');
    d.getElementById('actieDicht').click(); await stil(30);
    d.querySelector('#mapLos .zoekrij[data-id="' + zid + '"] .tekstknop').click(); await stil(40);
    const an = d.getElementById('actieNaam'); an.value = 'Lamp vervangen'; an.dispatchEvent(new w.Event('input'));
    d.getElementById('actieOpslaan').click(); await stil(40);
    controle('opslaan met een naam die in Huis al bestaat: geweigerd', !d.getElementById('actieScherm').hidden && w.__doen.modelVan(huis).items.get(zid).naam === 'Afvoer');
    an.value = 'Afvoer ontstoppen'; an.dispatchEvent(new w.Event('input'));
    d.getElementById('actieOpslaan').click(); await stil(60);
    controle('opslaan: in Huis gewijzigd, terug in het mapscherm met Lijst? open en de nieuwe naam; gekozen map ongewijzigd', d.getElementById('actieScherm').hidden && w.__doen.modelVan(huis).items.get(zid).naam === 'Afvoer ontstoppen'
      && !d.getElementById('mapScherm').hidden && /Afvoer ontstoppen/.test(los()) && w.__doen.gekozen === kozen, los());
    const rlos = (id) => d.querySelector('#mapLos .zoekrij[data-id="' + id + '"]');
    controle('mapscherm: het rondje is een knop (afvinken); een notitie heeft geen knop (1 dec)', !!rlos(zid).querySelector('button.rondje') && rlos(zid).querySelector('button.rondje').getAttribute('aria-label') === 'Afvoer ontstoppen gedaan'
      && !d.querySelector('#mapLos .zoekrij[data-id="n7777"] button.rondje'));
    rlos(zid).querySelector('.rondje').click(); await stil(30);
    controle('afvinken in een andere map: eerst grijs (1,5 s), nog niets verstuurd; geen bewerkscherm', rlos(zid).classList.contains('vertrekt') && !w.__doen.modelVan(huis).items.get(zid).klaar && d.getElementById('actieScherm').hidden);
    rlos(zid).querySelector('.rondje').click(); await stil(30);
    controle('terugtikken binnen 1,5 s: niets gebeurd', !rlos(zid).classList.contains('vertrekt') && !w.__doen.modelVan(huis).items.get(zid).klaar);
    rlos(zid).querySelector('.rondje').click(); await slaap(1800);
    controle('na 1,5 s: gedaan in Huis, weg uit Lijst?; de gekozen map blijft', !!w.__doen.modelVan(huis).items.get(zid).klaar && !rlos(zid) && w.__doen.gekozen === kozen && !d.getElementById('mapScherm').hidden);
    d.querySelector('#mapScherm .terug').click(); await stil(30);
    d.querySelector('#mapLijst .maprij[data-id="' + huis + '"] .naar').click(); await stil(30);
    controle('opnieuw openen: Lijst? dicht', !!d.getElementById('mapLos') && !d.querySelector('#mapLos .zoekrij'));
    await typ('kraan');
    d.querySelector('#mapTreffers .zoekrij[data-id="h1111"] .tekstknop').click(); await stil(40);
    controle('tik op een treffer: het bewerkscherm met Kraan (1 dec)', !d.getElementById('actieScherm').hidden && d.getElementById('actieNaam').value === 'Kraan' && w.__doen.gekozen === kozen);
    w.history.back(); await slaap(150);
    controle('terug: weer het mapscherm met "kraan"', !d.getElementById('mapScherm').hidden && v.value === 'kraan' && treffers() === 'Kraan');
    d.querySelector('#mapScherm .terug').click(); await stil(30);
    controle('terug uit het mapscherm: Mappen, placeholder Map, vak leeg', !d.getElementById('scherm-mappen').hidden && d.getElementById('mapScherm').hidden && v.placeholder === 'Map' && v.value === '');
    await typ('Werk');
    d.getElementById('mapPlus').click(); await stil(30);
    controle('Mappen + bestaande naam: blijft in Mappen, regel licht op (niet kiezen)', !d.getElementById('scherm-mappen').hidden && !!d.querySelector('#mapLijst .maprij.oplicht[data-id="' + werk + '"]'));
    w.close();
  }
  /* 5zC1. Zoeken in een lijstscherm: daaronder ook wat elders in de map past (5 dec). */
  if (deel('5zC1 lijstscherm: zoeken toont ook Elders in de map (5 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Myrthe' } }, { actie: 'nieuw', soort: 'lijst', id: 'l2222', velden: { naam: 'Auto' } },
      { actie: 'nieuw', soort: 'item', id: 'i0001', velden: { naam: 'Slipcursus Myrthe', lijst: 'l1111', vast: '1' } },
      { actie: 'nieuw', soort: 'item', id: 'i0002', velden: { naam: 'Zorgverzekering Myrthe' } },
      { actie: 'nieuw', soort: 'item', id: 'i0003', velden: { naam: 'Banden Myrthe', lijst: 'l2222' } },
      { actie: 'nieuw', soort: 'item', id: 'i0004', velden: { naam: 'Myrthe adres', soort: 'notitie' } },
      { actie: 'nieuw', soort: 'item', id: 'i0005', velden: { naam: 'Gedaan Myrthe', klaar: w.__doen.tijdstipTekst(new Date()) } }], huis)); await stil(50);
    (w.__doen.toonScherm('mappen'), w.__doen.mapOpenen(huis), w.__doen.lijstOpenen('l1111')); await stil(50);
    controle('zonder zoeken: geen Elders', !d.getElementById('lijstElders'));
    controle('in de eigen lijst geen lijstnaam achter de datum (ook niet vastgezet)', !!d.querySelector('#lijstItems .zoekrij[data-id="i0001"]') && !d.querySelector('#lijstItems .lijstlabel'));
    const vak = d.getElementById('mapTekst'); vak.value = 'Myr'; vak.dispatchEvent(new w.Event('input')); await stil(50);
    const el = d.getElementById('lijstElders'), ids = () => [...d.querySelectorAll('#lijstElders .zoekrij')].map((r) => r.dataset.id).join();
    controle('zoeken: in de lijst Slipcursus; Elders in Huis met de rest (acties op naam, dan notities; niet gedaan)', [...d.querySelectorAll('#lijstItems .zoekrij')].map((r) => r.dataset.id).join() === 'i0001' && !!el && /Elders in Huis/.test(el.querySelector('.kopnaam').textContent) && ids() === 'i0003,i0002,i0004', ids());
    const lab = (id) => { const l = d.querySelector('#lijstElders .zoekrij[data-id="' + id + '"] .lijstlabel'); return l ? l.textContent + (l.classList.contains('zonder') ? '/zonder' : '') : '-'; };
    controle('in de regel de lijst: Auto; zonder lijst alleen het gestippelde icoon ("zonder lijst" voor de schermlezer; review 7 dec)', lab('i0003') === 'Auto' && lab('i0002') === 'zonder lijst/zonder' && lab('i0004') === 'zonder lijst/zonder' && !!d.querySelector('#lijstElders .zoekrij[data-id="i0002"] .lijstlabel .vh') && !!d.querySelector('#lijstElders .zoekrij[data-id="i0002"] .lijstlabel svg[stroke-dasharray]'), [lab('i0003'), lab('i0002'), lab('i0004')].join());
    d.querySelector('#lijstElders .zoekrij[data-id="i0002"] .tekstknop').click(); await stil(50);
    controle('een tik opent het bewerkscherm; het lijstscherm blijft eronder', !d.getElementById('actieScherm').hidden && w.__doen.bewerkStand.id === 'i0002' && w.__doen.mapSchermStand.lijst === 'l1111');
    w.__doen.actieDicht(); await stil(50);
    d.querySelector('#lijstElders .kopbalk').click(); await stil(30);
    controle('Elders inklappen: kop blijft, regels weg', !!d.getElementById('lijstElders') && !d.querySelector('#lijstElders .zoekrij'));
    d.querySelector('#lijstElders .kopbalk').click(); await stil(30);
    vak.value = 'Myrthe bellen'; vak.dispatchEvent(new w.Event('input')); await stil(20); d.getElementById('mapPlus').click(); await stil(20);
    [...d.querySelectorAll('#tagLijst .tagoptie.nieuw')].find((x) => x.dataset.soort === 'actie').click(); await stil(60);
    const nieuw = w.__doen.huidigModel() && [...w.__doen.modelVan(huis).items.values()].find((r) => r.naam === 'Myrthe bellen');
    controle('+ (actie) voegt nog steeds toe in deze lijst', !!nieuw && nieuw.lijst === 'l1111', nieuw && nieuw.lijst);
    vak.value = 'xyzzy'; vak.dispatchEvent(new w.Event('input')); await stil(50);
    controle('niets in de lijst en niets elders: Niets gevonden', !d.getElementById('lijstElders') && /Niets gevonden/.test(d.getElementById('mapScherm').textContent));
    vak.value = 'Zorg'; vak.dispatchEvent(new w.Event('input')); await stil(50);
    controle('alleen elders iets: Elders, geen "Niets gevonden"', !!d.getElementById('lijstElders') && !/Niets gevonden/.test(d.getElementById('mapScherm').textContent));
    w.close();
  }
  /* 5zC2. Toon meer (review techniek punt 7): elk blok een eigen teller, de focus op de knop van dat blok. */
  if (deel('5zC2 Toon meer: eigen teller per blok, focus op de eigen knop (5 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen, h = [{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Zolder' } }];
    const nr = (i) => String(1000 + i);
    for (let i = 0; i < 120; i++) h.push({ actie: 'nieuw', soort: 'item', id: 'a' + nr(i), velden: { naam: 'Doos ' + nr(i), lijst: 'l1111' } });
    for (let i = 0; i < 60; i++) h.push({ actie: 'nieuw', soort: 'item', id: 'n' + nr(i), velden: { naam: 'Briefje ' + nr(i), lijst: 'l1111', soort: 'notitie' } });
    for (let i = 0; i < 60; i++) h.push({ actie: 'nieuw', soort: 'item', id: 'e' + nr(i), velden: { naam: 'Doos los ' + nr(i) } });
    w.__doen.handelen(w.__doen.metDoel(h, huis)); await stil(80);
    (w.__doen.toonScherm('mappen'), w.__doen.mapOpenen(huis), w.__doen.lijstOpenen('l1111')); await stil(80);
    const tel = (id) => d.querySelectorAll('#' + id + ' .zoekrij').length, knop = (id) => d.querySelector('#' + id + ' .meerb');
    controle('lijstscherm: Acties en Notities elk 50, elk een eigen Toon meer', tel('lijstItems') === 50 && tel('lijstNotities') === 50 && /nog 70/.test(knop('lijstItems').textContent) && /nog 10/.test(knop('lijstNotities').textContent),
      tel('lijstItems') + ' ' + tel('lijstNotities'));
    knop('lijstNotities').click(); await stil(60);
    controle('Toon meer onder Notities: Notities alle 60, Acties blijft 50; de focus springt niet naar de knop van Acties', tel('lijstNotities') === 60 && tel('lijstItems') === 50 && !knop('lijstNotities') && d.activeElement !== knop('lijstItems'), tel('lijstItems') + ' ' + tel('lijstNotities'));
    knop('lijstItems').click(); await stil(60);
    controle('Toon meer onder Acties: 100, Notities blijft 60; de focus op de knop van Acties', tel('lijstItems') === 100 && tel('lijstNotities') === 60 && d.activeElement === knop('lijstItems'), tel('lijstItems') + ' ' + tel('lijstNotities') + ' ' + (d.activeElement && d.activeElement.className));
    (w.__doen.lijstOpenen('l1111')); await stil(60);
    controle('het lijstscherm opnieuw openen: weer 50 en 50', tel('lijstItems') === 50 && tel('lijstNotities') === 50);
    const vak = d.getElementById('mapTekst'); vak.value = 'Doos'; vak.dispatchEvent(new w.Event('input')); await stil(80);
    controle('zoeken: Elders 50 met een eigen Toon meer', tel('lijstElders') === 50 && !!knop('lijstElders') && tel('lijstItems') === 50, tel('lijstElders') + ' ' + tel('lijstItems'));
    knop('lijstElders').click(); await stil(60);
    controle('Toon meer onder Elders: Elders 60, de lijst blijft 50; de focus springt niet naar de knop van Acties', tel('lijstElders') === 60 && tel('lijstItems') === 50 && d.activeElement !== knop('lijstItems'),
      tel('lijstElders') + ' ' + tel('lijstItems'));
    vak.value = 'Doos 1'; vak.dispatchEvent(new w.Event('input')); await stil(60); vak.value = 'Doos'; vak.dispatchEvent(new w.Event('input')); await stil(60);
    controle('andere zoektekst: Elders weer 50', tel('lijstElders') === 50, String(tel('lijstElders')));
    w.close();
  }
  /* 5zC3. Rijen per keer (Instellingen, Weergave; per apparaat): 25, 50, 100, 150, 250. */
  if (deel('5zC3 Rijen per keer: instelling per apparaat (5 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen, h = [];
    for (let i = 0; i < 160; i++) h.push({ actie: 'nieuw', soort: 'item', id: 'a' + (1000 + i), velden: { naam: 'Klus ' + (1000 + i) } });
    w.__doen.handelen(w.__doen.metDoel(h, huis)); await stil(80);
    const naarLijsten = async () => { d.getElementById('tab-doen').click(); await stil(40); };
    const tel = () => d.querySelectorAll('[data-blok="lijst:"] .actierij').length, meer = () => (d.querySelector('[data-blok="lijst:"] .meerb') || {}).textContent || '';
    await naarLijsten();
    controle('standaard 50 per keer', tel() === 50 && /nog 110/.test(meer()), tel() + ' ' + meer());
    d.querySelector('[data-blok="lijst:"] .meerb').click(); await stil(40);
    controle('Toon meer: 100', tel() === 100, String(tel()));
    d.getElementById('tab-instellingen').click(); await stil(40);
    const knop = d.getElementById('perKeer');
    controle('Weergave: Rijen per keer met 50, als keuzeveld met label', !!knop && knop.querySelector('span').textContent === '50' && knop.closest('.kaart') === d.getElementById('swZoom').closest('.kaart')
      && knop.getAttribute('aria-labelledby') === 'perKeerLabel perKeer' && d.getElementById('perKeerLabel').textContent === 'Rijen per keer');
    knop.click(); await stil(40);
    const opties = [...d.querySelectorAll('#keuze .optie')];
    controle('keuzevenster: 25, 50, 100, 150, 250; 50 gekozen', opties.map((o) => o.textContent.trim()).join() === '25,50,100,150,250' && opties[1].classList.contains('actief'), opties.map((o) => o.textContent.trim()).join());
    opties[0].click(); await stil(60);
    controle('25 gekozen: het veld toont 25 en het is bewaard op dit apparaat', knop.querySelector('span').textContent === '25' && (await w.__doen.kvGet('perKeer')) === 25);
    await naarLijsten();
    controle('Lijsten: 25 per keer; wat al verder openstond begint opnieuw', tel() === 25 && /nog 135/.test(meer()), tel() + ' ' + meer());
    d.querySelector('[data-blok="lijst:"] .meerb').click(); await stil(40);
    controle('Toon meer: er komen er 25 bij', tel() === 50, String(tel()));
    w.__doen.KEUZES.perKeer.lees(250); w.__doen.tekenLijsten(); await stil(40);
    controle('ingelezen 250: 160 (alles), geen Toon meer', tel() === 160 && !meer(), String(tel()));
    w.__doen.KEUZES.perKeer.lees(999); w.__doen.tekenLijsten(); await stil(40);
    controle('onbekende waarde: terug naar 50', tel() === 50, String(tel()));
    w.close();
  }
  /* 5zC6. Donkere modus (Instellingen, Weergave; per apparaat): Uit, Aan, Systeem, Op tijd, Zon. */
  if (deel('5zC6 donkere modus: instelling en toepassen (5 dec)')) {
    const od = onedrive('actie;Melk\n');
    let w = await start(od); await rust(800); let d = w.document;
    const html = () => d.documentElement.classList.contains('donker'), veld = () => d.querySelector('#donkerStand span').textContent;
    const kies = async (naam) => { d.getElementById('donkerStand').click(); await stil(30); [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === naam).click(); await stil(40); };
    d.getElementById('tab-instellingen').click(); await stil(40);
    const opties = async () => { d.getElementById('donkerStand').click(); await stil(30); const t = [...d.querySelectorAll('#keuze .optie')].map((o) => o.textContent.trim()).join(); w.__doen.sluitKeuze(); await stil(20); return t; };
    controle('Weergave: Donker staat op Uit; licht; vijf keuzes', veld() === 'Uit' && !html() && (await opties()) === 'Uit,Aan,Systeem,Op tijd,Zon' && d.getElementById('donkerStand').closest('.kaart') === d.getElementById('swZoom').closest('.kaart'));
    await kies('Aan');
    controle('Aan: meteen donker, bewaard op dit apparaat, geen extra regels', html() && veld() === 'Aan' && (await w.__doen.kvGet('donker')).stand === 'aan' && !d.querySelector('.donkerrij'));
    await kies('Op tijd');
    const tijd = (id) => d.querySelector('#' + id + ' span').textContent;
    const lijst = async (id) => { d.getElementById(id).click(); await stil(30); const t = [...d.querySelectorAll('#keuze .optie')].map((o) => o.textContent.trim()); return t; };
    const kiesTijd = async (id, t) => { const ops = await lijst(id); const o = [...d.querySelectorAll('#keuze .optie')].find((x) => x.textContent.trim() === t); if (o) o.click(); else w.__doen.sluitKeuze(); await stil(40); return ops; };
    controle('Op tijd: twee regels met een keuzelijst (6 dec, zoals Thuis), 21:00 en 07:00; donker volgens de klok', d.getElementById('donkerVan').tagName === 'BUTTON' && tijd('donkerVan') === '21:00' && tijd('donkerTot') === '07:00'
      && d.querySelector('#donkerVanLabel').textContent === 'Donker vanaf' && d.querySelector('#donkerTotLabel').textContent === 'Licht vanaf' && html() === w.__doen.donkerNu().donker);
    const halfLijst = await lijst('donkerVan'); const act = d.querySelector('#keuze .optie.actief'); w.__doen.sluitKeuze(); await stil(30);
    controle('Donker vanaf: per half uur (47: zonder 07:00, de tijd van Licht vanaf), 21:00 gekozen', halfLijst.length === 47 && halfLijst[0] === '00:00' && halfLijst.includes('21:30') && !halfLijst.includes('07:00') && !!act && act.textContent.trim() === '21:00', [halfLijst.length, halfLijst.slice(0, 3)]);
    const uur = new Date().getHours(), uu = (h) => String(h).padStart(2, '0') + ':00';
    /* van nu-1 tot nu+2 uur: nu donker (eerst de regel die niet botst met de andere tijd) */
    const nv = uu((uur + 23) % 24), b = uu((uur + 2) % 24);
    if (nv === tijd('donkerTot')) { await kiesTijd('donkerTot', b); await kiesTijd('donkerVan', nv); } else { await kiesTijd('donkerVan', nv); await kiesTijd('donkerTot', b); }
    controle('tijden gewijzigd: bewaard, en donker als nu binnen van–tot valt', html() && (await w.__doen.kvGet('donker')).tot === b && (await w.__doen.kvGet('donker')).van === nv && tijd('donkerTot') === b);
    await kiesTijd('donkerVan', uu((uur + 1) % 24));
    controle('nu buiten van–tot: licht', !html());
    w.eval("donkerZetten({ van: '21:15' })"); await stil(40);
    const o2 = await lijst('donkerVan'); w.__doen.sluitKeuze(); await stil(30);
    controle('een eerder gekozen tijd tussen de halve uren (21:15): blijft staan en staat in de lijst', tijd('donkerVan') === '21:15' && o2.includes('21:15') && o2.length === 48 && o2.join() === o2.slice().sort().join(), [tijd('donkerVan'), o2.length]);
    /* Systeem: volgt het apparaat */
    w.matchMedia = () => ({ matches: true, addEventListener() {} });
    await kies('Systeem');
    controle('Systeem: volgt het apparaat (donker); de regels van Op tijd weg', html() && !d.querySelector('.donkerrij'));
    /* Zon: zonder bekende tijdzone kan het niet; met Amsterdam twee keuzes en de plaats */
    const tzOud = process.env.TZ;
    process.env.TZ = 'Nergens/Onbekend'; await kies('Zon');
    controle('Zon met een onbekende tijdzone: melding, de keuze blijft Systeem', veld() === 'Systeem' && /tijdzone/.test(d.getElementById('meldingen').textContent));
    process.env.TZ = 'Europe/Amsterdam'; await kies('Zon');
    const zv = d.getElementById('donkerZonVan');
    controle('Zon (Amsterdam): Donker vanaf, Licht vanaf (Precies) en Plaats Amsterdam', veld() === 'Zon' && !!zv && zv.querySelector('span').textContent === 'Precies' && d.querySelector('#donkerZonTot span').textContent === 'Precies'
      && /Amsterdam/.test(d.querySelector('#donkerPlaatsLabel').parentNode.textContent));
    zv.click(); await stil(30);
    const zo = [...d.querySelectorAll('#keuze .optie')];
    controle('Donker vanaf: vijf keuzes rond zonsondergang', zo.map((o) => o.textContent.trim()).join() === '1 uur voor zonsondergang,30 min voor zonsondergang,Zonsondergang,30 min na zonsondergang,1 uur na zonsondergang');
    zo[1].click(); await stil(40);
    controle('30 min ervoor: bewaard en in het veld', (await w.__doen.kvGet('donker')).zonVan === -30 && d.querySelector('#donkerZonVan span').textContent === '30 min ervoor' && html() === w.__doen.donkerNu().donker);
    if (tzOud === undefined) delete process.env.TZ; else process.env.TZ = tzOud;
    w.close(); vensters.length = 0;
    /* Starten met Aan: meteen donker */
    const idb = new (require('fake-indexeddb').IDBFactory)();
    w = await start(onedrive(''), { donker: { stand: 'aan', van: '21:00', tot: '07:00', zonVan: 0, zonTot: 0 } }, idb); await stil(50); d = w.document;
    controle('starten met Aan: donker', d.documentElement.classList.contains('donker'));
    w.close(); vensters.length = 0;
  }
  /* 5zC8. Opstarten in donker (6 dec): het kopscript in <head> zet donker vóór de eerste tekening, uit de kopie in
     localStorage. Hier: wat de volgende start zou tonen (het kopscript uit document.head opnieuw uitvoeren). */
  if (deel('5zC8 opstarten in donker: wat de volgende start toont (6 dec)')) {
    const od = onedrive('actie;Melk\n');
    let w = await start(od); await rust(800); let d = w.document;
    const kop = d.head.querySelector('script');
    const volgende = () => { d.documentElement.classList.remove('donker'); w.eval(kop.textContent); const r = d.documentElement.classList.contains('donker'); w.__doen.donkerNu().donker ? d.documentElement.classList.add('donker') : d.documentElement.classList.remove('donker'); return r; };
    const tijd = (h) => String((h + 24) % 24).padStart(2, '0') + ':00', uur = new Date().getHours();
    controle('klaar gezet; het kopscript staat in <head>; standaard Uit: licht bij de volgende start', d.documentElement.classList.contains('klaar') && !!kop && kop.parentNode === d.head && !volgende());
    w.donkerZetten({ stand: 'aan' }); await stil(30);
    controle('Aan: de volgende start is meteen donker; de kopie staat onder doen.donker', volgende() === true && JSON.parse(w.localStorage.getItem('doen.donker')).s === 'aan');
    w.donkerZetten({ stand: 'tijd', van: tijd(uur - 1), tot: tijd(uur + 2) }); await stil(30); const binnen = volgende();
    w.donkerZetten({ stand: 'tijd', van: tijd(uur + 1), tot: tijd(uur + 2) }); await stil(30); const buiten = volgende();
    controle('Op tijd: donker binnen van–tot, licht erbuiten', binnen === true && buiten === false, [binnen, buiten]);
    w.donkerZetten({ stand: 'zon', zonVan: -30, zonTot: 30 }); await stil(30);
    controle('Zon: de volgende start is gelijk aan nu', volgende() === w.__doen.donkerNu().donker);
    w.donkerZetten({ stand: 'systeem' }); await stil(30);
    const sysD = volgende(); w.matchMedia = () => ({ matches: false, addEventListener() {} }); const sysL = volgende();
    controle('Systeem: volgt de systeeminstelling (donker en licht)', sysD === true && sysL === false, [sysD, sysL]);
    w.donkerZetten({ stand: 'uit' }); await stil(30);
    controle('weer Uit: licht bij de volgende start', volgende() === false && JSON.parse(w.localStorage.getItem('doen.donker')).s === 'uit');
    w.close();
  }
  /* 5zC7. Het greepje bovenaan elk venster (5 dec): in elk venster; slepen omlaag sluit, een tik (zonder bewegen) niet. */
  if (deel('5zC7 greepje in elk venster: slepen sluit (5 dec)')) {
    const od = onedrive('actie;Melk;notitie=Twee liter\n');
    const w = await start(od); await rust(800); const d = w.document;
    const ptr = (el, type, y) => { const e = new w.MouseEvent(type, { bubbles: true, clientX: 10, clientY: y, button: 0 }); Object.defineProperty(e, 'pointerId', { value: 1 }); el.dispatchEvent(e); };
    const vensters = [
      ['leesvenster', () => w.__doen.actieLezen(w.__doen.acties.find((a) => a.naam === 'Melk'))],
      ['keuzelijst', () => { w.__doen.toonScherm('instellingen'); d.getElementById('perKeer').click(); }],
      ['bevestigvraag', () => w.eval("bevestigPaneel({ titel: 'Proef?', opJa: () => {} })")],
    ];
    for (const [naam, open] of vensters) {
      open(); await stil(40);
      const g = d.querySelector('#keuze .paneel > .greepje');
      controle(naam + ': greepje bovenaan het venster (zonder knop als er niets te vergroten is)', !!g && g === d.querySelector('#keuze .paneel').firstElementChild && g.getAttribute('aria-hidden') === 'true');
      ptr(g, 'pointerdown', 100); ptr(g, 'pointermove', 102); ptr(g, 'pointerup', 102); await slaap(250); // een tik trilt een paar px
      controle(naam + ': tik zonder bewegen: blijft open', !!d.getElementById('keuze'));
      ptr(g, 'pointerdown', 100); ptr(g, 'pointermove', 140); ptr(g, 'pointermove', 180); ptr(g, 'pointerup', 180); await slaap(300);
      controle(naam + ': omlaag slepen: dicht', !d.getElementById('keuze'));
    }
    w.close();
  }
  if (deel('5zB7 lijstscherm: dezelfde regel als op Lijsten (notitieregel, link naast de naam) (3 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'i0001', velden: { naam: 'Rooster maken', lijst: 'l1111', notitie: 'Uitnodiging en zaal', link: 'https://example.org' } }], huis)); await rust(2500);
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(20);
    const lijstenRij = d.querySelector('#doenLijst .actierij[data-id="i0001"]');
    (w.__doen.toonScherm('mappen'), w.__doen.mapOpenen(huis), w.__doen.lijstOpenen('l1111')); await stil(50);
    const rij = d.querySelector('#mapScherm .zoekrij[data-id="i0001"]');
    const notitie = (r) => ((r && r.querySelector('.tekst > .notitie')) || {}).textContent || '';
    controle('lijstscherm: de notitieregel onder de actie, zoals op Lijsten', !!rij && /Uitnodiging en zaal/.test(notitie(rij)) && notitie(rij) === notitie(lijstenRij), notitie(rij) + ' | ' + notitie(lijstenRij));
    controle('link naast de naam (niet erin), op Lijsten en in het lijstscherm', [lijstenRij, rij].every((r) => !!r && !!r.querySelector('.nmrij > .heeftlink') && !r.querySelector('.nm .heeftlink')));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'i0002', velden: { naam: 'Maten hek', soort: 'notitie', lijst: 'l1111', notitie: 'Breedte 3,20 m' } }], huis)); await stil(50);
    w.eval('tekenMapScherm()'); await stil(20);
    d.querySelector('#mapScherm .zoekrij[data-id="i0002"] .blaadje').click(); await stil(50);
    const k = d.getElementById('keuze');
    controle('lijstscherm: een tik op het blaadje opent het leesvenster, zoals op Lijsten', !!k && (k.querySelector('.leesnaam') || {}).textContent === 'Maten hek' && d.getElementById('actieScherm').hidden, k ? k.textContent.slice(0, 60) : 'geen venster');
    w.close();
  }
  if (deel('5zBD Mappen: de hele regel kiest de map, het pijltje opent het mapscherm (3 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    for (const n of ['Huis', 'Werk']) { d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = n; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); }
    const id = (n) => w.__doen.mapLijst().find((c) => c.naam === n).id;
    w.eval("toonScherm('mappen'); tekenMappen()"); await stil(30);
    const rij = (n) => d.querySelector('#mapLijst .maprij[data-id="' + id(n) + '"]');
    w.__doen.lijstenStand.filter = 'nu'; rij('Werk').querySelector('.nm').click(); await stil(50);
    controle('tik op de naam: die map gekozen, naar Lijsten op Alles (ook als Nu aan stond)', w.__doen.gekozen === id('Werk') && !d.getElementById('scherm-doen').hidden && w.__doen.lijstenStand.filter === 'alles', w.__doen.lijstenStand.filter);
    w.eval("toonScherm('mappen'); tekenMappen()"); await stil(30);
    rij('Huis').click(); await stil(50);
    controle('tik ergens op de regel (naast de naam): ook kiezen', w.__doen.gekozen === id('Huis'));
    w.eval("toonScherm('mappen'); tekenMappen()"); await stil(30);
    const naar = rij('Werk').querySelector('button.naar');
    controle('het pijltje is een knop "Werk openen"; de naam heet "Werk"; het icoon is niet apart bereikbaar', !!naar && naar.getAttribute('aria-label') === 'Werk openen' && rij('Werk').querySelector('.nm').getAttribute('aria-label') === 'Werk' && rij('Werk').querySelector('.mapknop').getAttribute('tabindex') === '-1');
    naar.click(); await stil(50);
    controle('tik op het pijltje: het mapscherm van Werk; de gekozen map blijft', !d.getElementById('mapScherm').hidden && w.__doen.mapSchermStand.id === id('Werk') && w.__doen.gekozen === id('Huis'));
    w.close();
  }
  if (deel('5zBE lijst: notitie en link, zoals bij een map (3 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin' } }], huis)); await rust(2500);
    (w.__doen.toonScherm('mappen'), w.__doen.mapOpenen(huis), w.__doen.lijstOpenen('l1111')); await stil(50);
    d.querySelector('#mapScherm .wdkop .bewerk').click(); await stil(30);
    const k = d.getElementById('keuze');
    controle('lijst bewerken: velden Notitie en Link (geen labels in beeld)', !!k.querySelector('#lijstNotitie') && !!k.querySelector('#lijstLink') && !!k.querySelector('#lijstLinkOpen'));
    k.querySelector('#lijstNotitie').value = 'Bonnetjes in de la'; k.querySelector('#lijstLink').value = 'example.org/tuin';
    k.querySelector('#lijstOpslaan').click(); await stil(80);
    const l = JSON.parse(w.eval("JSON.stringify(recordNaarJson('lijst', modelVan('" + huis + "').lijsten.get('l1111')))"));
    controle('opgeslagen in de lijst (link met https://)', l.notitie === 'Bonnetjes in de la' && l.link === 'https://example.org/tuin', JSON.stringify(l));
    w.eval('tekenMapScherm()'); await stil(30);
    controle('lijstscherm (12 dec): geen notitie of link onder de kop; het icoon is een knop "Leesvenster"', !d.querySelector('#mapScherm .kopnotitie') && !/Bonnetjes in de la/.test(d.getElementById('mapScherm').textContent) && !!d.querySelector('#mapScherm .wdkop button.kopicoon[aria-label="Leesvenster"]'));
    d.querySelector('#mapScherm .wdkop button.kopicoon').click(); await stil(40);
    controle('een tik op het icoon: het leesvenster van de lijst, met notitie en link', !!d.getElementById('keuze') && /Bonnetjes in de la/.test(d.getElementById('keuze').textContent) && !!d.querySelector('#keuze .link'), d.getElementById('keuze') ? d.getElementById('keuze').textContent.slice(0, 80) : 'geen venster');
    w.eval('sluitKeuze()'); await stil(20);
    w.__doen.lijstSluiten(); await stil(30);
    controle('mapscherm: linkteken achter de lijstnaam', !!d.querySelector('#mapScherm .maprij[data-id="l1111"] .nm .heeftlink'));
    const mv = d.getElementById('mapTekst'); mv.value = 'bonnetjes'; mv.dispatchEvent(new w.Event('input')); await stil(30);
    controle('zoeken in het mapscherm vindt de lijst ook op zijn notitie', !!d.querySelector('#mapScherm .maprij[data-id="l1111"]'));
    mv.value = ''; mv.dispatchEvent(new w.Event('input'));
    d.getElementById('tab-doen').click(); await stil(30); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(30);
    controle('Lijsten: linkteken in de lijstkop', !!d.querySelector('[data-blok="lijst:l1111"] .lijstnaam .heeftlink'));
    w.close();
  }
  /* 5zCL. Rechtermuisknop op een map of lijst (6 dec): het menu met alleen Lezen, zoals naar links vegen op de telefoon;
     ook zonder link. */
  if (deel('5zCL rechtermuisknop op een map of lijst: Lezen (6 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Werk'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Werk');
    const werk = w.__doen.gekozen;
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l3333', velden: { naam: 'Kantoor' } }], werk)); await rust(2500);
    const lees = () => { const k = d.getElementById('keuze'); return k && k.querySelector('.leesnaam') ? k.querySelector('.leesnaam').textContent : ''; };
    const rechts = (r) => r.dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 200 }));
    const menu = () => [...d.querySelectorAll('.rijmenu button')].map((b) => b.textContent).join();
    w.__doen.toonScherm('mappen'); await stil(40);
    rechts(d.querySelector('#mapLijst .maprij[data-id="' + werk + '"]')); await stil(20);
    const m1 = menu(); const b1 = [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent === 'Leesvenster'); if (b1) b1.click(); await stil(40);
    controle('Mappen: rechtermuisknop op een map zonder link: Favoriet (naar rechts, 7 dec), Lezen en Bewerken (12 dec); Lezen opent het leesvenster', m1 === 'Favoriet,Leesvenster,Bewerken' && lees() === 'Werk', [m1, lees()]);
    w.__doen.sluitKeuze(); await stil(30);
    w.__doen.mapOpenen(werk); await stil(50);
    rechts(d.querySelector('#mapScherm .maprij[data-id="l3333"]')); await stil(20);
    const m2 = menu(); const b2 = [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent === 'Leesvenster'); if (b2) b2.click(); await stil(40);
    controle('mapscherm: rechtermuisknop op een lijst: Favoriet, Lezen en Bewerken; Lezen opent het leesvenster van de lijst', m2 === 'Favoriet,Leesvenster,Bewerken' && lees() === 'Kantoor', [m2, lees()]);
    w.close();
  }
  /* 5zCF. Leesvenster van een map en een lijst (6 dec): een tik op het linkteken of naar links vegen opent het (nooit
     meteen de link); lang indrukken niet. Ster en potloodje werken; de aantallen tellen alleen open items. */
  if (deel('5zCF leesvenster van een map en een lijst (6 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(800); const d = w.document;
    const open = []; w.open = (u) => { open.push(u); return null; };
    d.getElementById('kopMap').click(); await stil(30); const v = d.getElementById('mapTekst'); v.value = 'Huis'; v.dispatchEvent(new w.Event('input')); d.getElementById('mapPlus').click(); await rust(2500); await kiesMapNaam(w, d, 'Huis');
    const huis = w.__doen.gekozen;
    w.__doen.handelen([{ actie: 'zet', soort: 'map', b: '', id: huis, veld: 'notitie', oud: '', nieuw: 'Sleutels bij de buren' }, { actie: 'zet', soort: 'map', b: '', id: huis, veld: 'link', oud: '', nieuw: 'https://example.org/huis' }]);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'l1111', velden: { naam: 'Tuin', link: 'https://example.org/tuin' } },
      { actie: 'nieuw', soort: 'item', id: 'a1111', velden: { naam: 'Gras', lijst: 'l1111' } }, { actie: 'nieuw', soort: 'item', id: 'a2222', velden: { naam: 'Heg', lijst: 'l1111', klaar: '2026-12-01T10:00' } },
      { actie: 'nieuw', soort: 'item', id: 'n1111', velden: { naam: 'Recept', soort: 'notitie' } }], huis)); await rust(2500);
    const lees = () => { const k = d.getElementById('keuze'); return k && k.querySelector('.leesnaam') ? [k.querySelector('.leesnaam').textContent, (k.querySelector('.notitievol') || {}).textContent || ''].join('|') : ''; };
    const veeg = (r, dx) => veegRij(w, r, dx, 7);
    await zetKeuze(w, 'linkOpent', 'lezen'); // Instellingen › Lijsten › Linkteken: Leesvenster (sinds 7 dec standaard Uit)
    w.__doen.toonScherm('mappen'); await stil(40);
    const mrij = () => d.querySelector('#mapLijst .maprij[data-id="' + huis + '"]');
    mrij().querySelector('.heeftlink').click(); await stil(40);
    const m1 = lees(), knoppen = d.getElementById('keuze') ? [...d.querySelectorAll('#keuze .kop button')].map((b) => b.getAttribute('aria-label')).join() : '';
    controle('Mappen: tik op het linkteken: het leesvenster van de map (naam, notitie, link, 1 lijst · 1 actie · 1 notitie, de bestandsnaam doen_<code>.json, 6 dec), niet de link; knoppen Favoriet, Bewerken, Sluiten',
      new RegExp('^Huis\\|Sleutels bij de buren.*example\\.org.*1 lijst · 1 actie · 1 notitiedoen_' + huis + '\\.json · \\d+ k?B$').test(m1) && !!d.querySelector('#keuze .nregel .kopieer') && open.length === 0 && knoppen === 'Favoriet,Bewerken,Sluiten' && w.__doen.gekozen === huis, m1 + ' / ' + knoppen + ' / ' + open.join());
    d.querySelector('#keuze .lsster').click(); await stil(30);
    const fav = w.eval("centraalModel.mappen.get(" + JSON.stringify(huis) + ").fav || ''");
    controle('ster: favoriet aan, knop aan', !!fav && d.querySelector('#keuze .lsster').getAttribute('aria-pressed') === 'true', fav);
    d.querySelector('#keuze .lsbewerk').click(); await stil(40);
    controle('potloodje: het bewerkvenster van de map', !!d.getElementById('mapNaam') && d.getElementById('mapNaam').value === 'Huis');
    w.__doen.sluitKeuze(); await stil(30);
    veeg(mrij(), -160); await stil(250);
    controle('Mappen: naar links vegen opent het leesvenster van de map (niet kiezen of openen)', lees().startsWith('Huis|') && d.getElementById('mapScherm').hidden, lees());
    w.__doen.sluitKeuze(); await stil(30);
    { const r = mrij(), ev = (t) => { const e = new w.MouseEvent(t, { bubbles: true, clientX: 300, clientY: 200 }); Object.defineProperty(e, 'pointerId', { value: 8 }); Object.defineProperty(e, 'pointerType', { value: 'touch' }); Object.defineProperty(e, 'isPrimary', { value: true }); r.dispatchEvent(e); };
      ev('pointerdown'); await slaap(650); ev('pointerup'); await stil(30); }
    controle('Mappen: lang indrukken opent geen leesvenster maar het menu van de map (7 dec: Menu bij vasthouden)', !d.getElementById('keuze') && /^Favoriet,Leesvenster,Bewerken(,Volg link)?$/.test([...d.querySelectorAll('.rijmenu button')].map((b) => b.textContent).join()), [...d.querySelectorAll('.rijmenu button')].map((b) => b.textContent).join());
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await slaap(450);
    w.__doen.mapOpenen(huis); await stil(50);
    const lrij = () => d.querySelector('#mapScherm .maprij[data-id="l1111"]');
    lrij().querySelector('.heeftlink').click(); await stil(40);
    controle('mapscherm: tik op het linkteken van een lijst: het leesvenster van de lijst (Huis · 1 actie; gedaan telt niet)', /^Tuin\|example\.org.*Huis · 1 actie$/.test(lees()) && !d.querySelector('#keuze .nregel .kopieer') && open.length === 0 && w.__doen.mapSchermStand.lijst !== 'l1111', lees());
    w.__doen.sluitKeuze(); await stil(30);
    veeg(lrij(), -160); await stil(250);
    controle('mapscherm: naar links vegen op een lijst: het leesvenster van de lijst', lees().startsWith('Tuin|'), lees());
    w.__doen.sluitKeuze(); await stil(30);
    w.__doen.mapSluiten(); w.__doen.toonScherm('doen'); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(40);
    d.querySelector('[data-blok="lijst:l1111"] .lijstnaam .heeftlink').click(); await stil(40);
    controle('Lijsten: tik op het linkteken in de lijstkop: het leesvenster van de lijst (de kop klapt niet)', lees().startsWith('Tuin|') && !!d.querySelector('[data-blok="lijst:l1111"] .lijst'), lees());
    w.__doen.sluitKeuze(); await stil(30);
    controle('nergens is de link zelf geopend', open.length === 0, open.join());
    w.close();
  }
  /* 5zDE. Welke map? in het menu van een item zonder map (8 dec: B): kiezen verplaatst meteen, zonder
     bewerkscherm; niet meer Nieuw; Ongedaan maken zet hem terug. Een item in een map: Welke lijst?, geen Welke map?. */
  if (deel('5zDE Welke map? in het menu van een item zonder map (8 dec)')) {
    const od = onedrive('actie;Los;inbox=1\n');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const huis = await maak('Huis'), werk = await maak('Werk');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'h1111', velden: { naam: 'Gras' } }], huis));
    await rust(1500);
    const menu = async (n) => { const r = [...d.querySelectorAll('.actierij')].find((x) => x.textContent.includes(n));
      r.querySelector('.tekstknop, .nm, span').dispatchEvent(new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 200 })); await stil(20);
      const m = d.querySelector('.rijmenu'); return m ? [...m.children].map((x) => x.classList.contains('menulijn') ? '|' : x.textContent).join(',') : ''; };
    const esc = async () => { d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await stil(20); };
    const inBestand = (b, naam) => { const m = w.__doen.modelVan(b); return !!m && Array.from(m.items.values()).some((x) => x.naam === naam); };
    w.__doen.kiesMap(huis); await stil(40); d.getElementById('tab-doen').click(); await stil(30); w.__doen.lijstenStand.filter = 'alles'; w.__doen.tekenLijsten(); await stil(30);
    const mh = await menu('Gras'); await esc();
    controle('item in een map: Welke lijst?, geen Welke map?', /Welke lijst\?/.test(mh) && !/Welke map\?/.test(mh), mh);
    w.__doen.kiesMap(''); await stil(40); w.__doen.tekenLijsten(); await stil(30);
    const ml = await menu('Los');
    controle('item zonder map: Welke map? (op de plek van Welke lijst?)', ml === 'VandaagMorgenVastzettenBelangrijkOnbelangrijk,|,Afronden,Afronden en volgen,Leesvenster,Welke map?,Uit inbox,Uitstellen,|,Verwijderen', ml);
    [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent === 'Welke map?').click(); await stil(30);
    controle('Welke map? opent de keuzelijst, geen bewerkscherm', d.getElementById('keuze') && d.getElementById('keuze').getAttribute('aria-label') === 'Welke map?' && !d.querySelector('#actieScherm #actieNaam'));
    [...d.querySelectorAll('#keuze .optie')].find((o) => o.textContent.trim() === 'Werk').click(); await rust(2500);
    controle('meteen verplaatst naar Werk, weg uit Map?', inBestand(werk, 'Los') && !inBestand('', 'Los'));
    controle('in Werk niet meer Nieuw', w.eval("Array.from(modelVan(" + JSON.stringify(werk) + ").items.values()).some((x) => x.naam === 'Los' && !x.nieuw)"));
    const knop = [...d.querySelectorAll('.melding button')].find((b) => /Ongedaan/.test(b.textContent));
    controle('melding met Ongedaan maken', !!knop && /staat nu in Werk/.test(d.querySelector('.melding').textContent));
    if (knop) { knop.click(); await rust(2500); }
    controle('Ongedaan maken: weer in Map?', inBestand('', 'Los') && !inBestand(werk, 'Los'));
    /* Doel zonder kopie hier: offline een melding; online een melding met draaiend rondje zolang hij ophaalt (8 dec). */
    (w.__doen.kopieen.delete(huis), w.__doen.modellen.delete(huis));
    const los = () => Array.from(w.__doen.modelVan('').items.values()).find((x) => x.naam === 'Los');
    const mm = () => (d.getElementById('m-map') || {}).textContent || '';
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => false });
    await w.__doen.mapVerhuizen(w.__doen.zoekItem(los().id), huis); await stil(20);
    controle('zonder kopie en offline: melding, blijft in Map?', /Huis is niet beschikbaar zonder verbinding/.test(mm()) && inBestand('', 'Los'), mm());
    Object.defineProperty(w.navigator, 'onLine', { configurable: true, get: () => true });
    const bezig = w.__doen.mapVerhuizen(w.__doen.zoekItem(los().id), huis); await stil(10);
    controle('zonder kopie, online: "Huis laden…" met draaiend rondje', /Huis laden…/.test(mm()) && !!d.querySelector('#m-map .draai'), mm());
    await bezig; await stil(20);
    controle('… daarna verplaatst naar Huis, de laadmelding weg', inBestand(huis, 'Los') && !inBestand('', 'Los') && !/laden…/.test(mm()), mm());
    w.close();
  }
  /* 5zDH. Lijst en Map in het bewerkvenster van een gedaan item (8 dec, stap 2): een andere lijst zet de lijst; een andere
     map verplaatst het item, dat gedaan blijft (zelfde tijdstip) en daar terug te zetten is; wat je al invulde blijft. */
  if (deel('5zDH Gedaan bewerken: lijst en map van een gedaan item (8 dec)')) {
    const od = onedrive('');
    const idb = new (require('fake-indexeddb').IDBFactory)();
    const w = await start(od, null, idb); await rust(1500); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const werk = await maak('Werk'), huis = await maak('Huis');
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lt001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'item', id: 'gd001', velden: { naam: 'Heg', klaar: '2026-12-07T09:00' } }], huis)); await rust(1200);
    w.eval("gedaanBewerken('gd001', 'item')"); await stil(40);
    const kz = () => d.getElementById('keuze'), kiesOptie = async (naam) => { [...kz().querySelectorAll('.optie')].find((o) => o.textContent.trim() === naam).click(); await stil(60); };
    controle('gedaan item: velden Lijst (zonder lijst: ?) en Map (Huis)', !!d.getElementById('lzLijst') && d.querySelector('#lzMap .nm').textContent === 'Huis' && /\?/.test(d.querySelector('#lzLijst .nm').textContent));
    d.getElementById('lzNaam').value = 'Heg knippen'; d.getElementById('lzLijst').click(); await stil(40);
    controle('tik op Lijst: Welke lijst?', kz().getAttribute('aria-label') === 'Welke lijst?');
    await kiesOptie('Tuin');
    controle('na kiezen: het bewerkvenster terug met de lijst en wat je al typte', d.querySelector('#lzLijst .nm').textContent === 'Tuin' && d.getElementById('lzNaam').value === 'Heg knippen' && d.querySelectorAll('#keuze').length === 1);
    d.getElementById('lzLijst').click(); await stil(40); kz().querySelector('.kruis').click(); await stil(60);
    controle('keuzevenster gesloten zonder keuze: het bewerkvenster komt terug, ongewijzigd', d.querySelector('#lzLijst .nm').textContent === 'Tuin' && d.getElementById('lzNaam').value === 'Heg knippen');
    d.getElementById('lzOpslaan').click(); await stil(60);
    { const r = w.__doen.modelVan(huis).items.get('gd001');
      controle('Opslaan: naam en lijst gezet, nog gedaan', r.naam === 'Heg knippen' && r.lijst === 'lt001' && r.klaar === '2026-12-07T09:00', JSON.stringify(r)); }
    w.eval("gedaanBewerken('gd001', 'item')"); await stil(40);
    d.getElementById('lzMap').click(); await stil(40);
    controle('tik op Map: Welke map?', kz().getAttribute('aria-label') === 'Welke map?');
    await kiesOptie('Werk');
    controle('andere map gekozen: Map toont Werk, Lijst wordt zonder lijst', d.querySelector('#lzMap .nm').textContent === 'Werk' && /\?/.test(d.querySelector('#lzLijst .nm').textContent) && d.querySelectorAll('#keuze').length === 1);
    d.getElementById('lzOpslaan').click(); await stil(80);
    { const r = w.__doen.modelVan(werk).items.get('gd001');
      controle('Opslaan: verplaatst naar Werk, zonder lijst, nog gedaan op hetzelfde tijdstip; weg uit Huis; melding met Ongedaan maken', !!r && !r.lijst && r.klaar === '2026-12-07T09:00' && !w.__doen.modelVan(huis).items.has('gd001') && /Heg knippen staat nu in Werk/.test(d.getElementById('meldingen').textContent) && !d.getElementById('keuze'), JSON.stringify(r)); }
    w.close();
  }

  /* 5zEB. Zoektekens in Mappen, het mapscherm en op Lijsten (12 dec): - in Mappen = de mappen onder Overig; in het
     mapscherm * = favoriete lijsten, - = ook de lijsten onder Overig, & = wat herhaalt; op Lijsten & = wat herhaalt. */
  if (deel('5zEB zoektekens -, * en & in Mappen, mapscherm en Lijsten (12 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    const opzij = await maakMap(w, d, 'Opzij'); await maakMap(w, d, 'Gewoon'); const nu = await maakMap(w, d, 'Nu');
    w.eval("opzijWisselen('map', '', '" + opzij + "')"); await stil(60);
    const vandaag = w.__doen.datumTekst(new Date());
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lz001', velden: { naam: 'Favlijst', fav: '1' } }, { actie: 'nieuw', soort: 'lijst', id: 'lz002', velden: { naam: 'Gewone lijst' } }, { actie: 'nieuw', soort: 'lijst', id: 'lz003', velden: { naam: 'Opzijlijst' } },
      { actie: 'nieuw', soort: 'item', id: 'iz001', velden: { naam: 'Herhaalt', lijst: 'lz002', datum: vandaag, herhaal: 'week' } }, { actie: 'nieuw', soort: 'item', id: 'iz002', velden: { naam: 'Eenmalig', lijst: 'lz002' } }, { actie: 'nieuw', soort: 'item', id: 'iz003', velden: { naam: 'Los ding' } }], nu)); await stil(80);
    w.eval("opzijWisselen('lijst', '" + nu + "', 'lz003')"); await stil(60);
    d.getElementById('tab-mappen').click(); await stil(80);
    const mv = d.getElementById('mapTekst'), typ = async (x) => { mv.value = x; mv.dispatchEvent(new w.Event('input')); await stil(80); };
    const mappen = () => [...d.querySelectorAll('#mapLijst .maprij[data-id] .nm')].map((n) => n.textContent.trim()).join();
    await typ('-');
    controle('Mappen, -: alleen de mappen onder Overig, onder de kop Overig', mappen() === 'Opzij' && /Overig/.test(d.querySelector('#mapLijst .kopnaam, #mapLijst .kopbalk').textContent), mappen());
    await typ('');
    w.eval("mapOpenen('" + nu + "')"); await stil(100);
    const lijsten = () => [...d.querySelectorAll('#mapScherm .maprij[data-id] .nm')].map((n) => n.textContent.trim()).join();
    await typ('*');
    controle('mapscherm, *: alleen de favoriete lijsten; geen Zonder lijst en geen gewone lijsten', lijsten() === 'Favlijst' && !d.getElementById('mapLos'), lijsten());
    await typ('-');
    controle('mapscherm, -: ook de lijsten onder Overig', /Opzijlijst/.test(lijsten()) && !/Favlijst|Gewone lijst/.test(lijsten()), lijsten());
    await typ('&');
    controle('mapscherm, &: alleen lijsten met iets dat herhaalt', lijsten() === 'Gewone lijst', lijsten());
    await typ(''); w.eval('mapSluiten()'); d.getElementById('tab-doen').click(); await stil(60); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(60);
    const dv = d.getElementById('doenTekst'), rijen = () => [...d.querySelectorAll('#scherm-doen .actierij .nm')].map((n) => n.textContent.trim()).join();
    dv.value = '&'; dv.dispatchEvent(new w.Event('input')); await stil(100);
    controle('Lijsten, &: alleen wat herhaalt', rijen() === 'Herhaalt', rijen());
    { const hk = () => d.querySelector('#doenFilters .filter.aanuit').getAttribute('aria-pressed'), aan = hk();
      controle('& in het vak: de knop Herhaal licht op, zijn eigen stand blijft uit; het teken blijft staan (13 dec)', dv.value === '&' && aan === 'true' && w.__doen.lijstenStand.herhaal === false, dv.value + ' ' + aan);
      dv.value = ''; dv.dispatchEvent(new w.Event('input')); await stil(60);
      controle('vak leeg: de knop Herhaal toont weer zijn eigen stand (uit) en alles staat er weer', hk() === 'false' && /Eenmalig/.test(rijen()), hk() + ' ' + rijen()); }
    { dv.value = ''; dv.dispatchEvent(new w.Event('input')); await stil(60);
      w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'iz009', velden: { naam: 'Een notitie', soort: 'notitie' } }], nu)); await stil(60);
      const alles = () => [...d.querySelectorAll('#scherm-doen .actierij')].map((r) => r.textContent).join('|');
      const voor = /Een notitie/.test(alles()); w.eval('lijstenStand.herhaal = true; tekenLijsten()'); await stil(80);
      controle('de schakelaar Herhaal aan: notities staan er niet (een notitie herhaalt niet), alleen wat herhaalt', voor && !/Een notitie/.test(alles()) && /Herhaalt/.test(alles()) && !/Eenmalig/.test(alles()), alles());
      w.eval('lijstenStand.herhaal = false; tekenLijsten()'); await stil(60); }
    /* Een spatie vooraan (13 dec): de tekens tellen niet; zo maak je een naam die met een teken begint. */
    { const voeg = async (tekst) => { dv.value = tekst; dv.dispatchEvent(new w.Event('input')); await stil(60); d.getElementById('doenInbox').click(); await stil(100); }, laatste = () => { const a = w.__doen.acties[w.__doen.acties.length - 1]; return a.naam + '|' + (a.prio || '') + '|' + (a.vast || ''); };
      const namen = []; for (const t of [' - melk halen', ' .NET cursus', ' & anderen bellen', ' @thuis bellen']) { await voeg(t); namen.push([...w.__doen.acties].map((a) => a.naam + '|' + (a.prio || '')).filter((x) => x.indexOf(t.trim()) === 0).join()); }
      controle('spatie vooraan: "- melk halen", ".NET cursus", "& anderen bellen" en "@thuis bellen" worden letterlijk de naam, zonder prioriteit', namen.join('~') === '- melk halen|~.NET cursus|~& anderen bellen|~@thuis bellen|', namen.join('~'));
      dv.value = ''; dv.dispatchEvent(new w.Event('input')); await stil(60); }
    dv.value = '>'; dv.dispatchEvent(new w.Event('input')); await stil(100);
    controle('Lijsten, >: een open item heeft geen vlag, dus niets gevonden', rijen() === '' && /Niets gevonden/.test(d.getElementById('scherm-doen').textContent), rijen());
    dv.value = '&nieuw ding'; dv.dispatchEvent(new w.Event('input')); await stil(60); const voor = w.__doen.modelVan(nu).items.size; d.getElementById('doenInbox').click(); await stil(80);
    controle('met & voeg je niets toe (het is een zoekteken)', w.__doen.modelVan(nu).items.size === voor);
    w.close();
  }

  /* 5zE8. Vegen en menu bij mappen en lijsten (12 dec): het leesvenster zonder dat het tabblad wisselt; het menu
     met Favoriet, Lezen, Bewerken en (als er een link is) Volg link; de kop van een lijst op Lijsten doet mee. */
  if (deel('5zE8 lezen en menu bij mappen en lijsten (12 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    const huis = await maakMap(w, d, 'Huis'), werk = await maakMap(w, d, 'Werk');
    w.__doen.handelen([{ actie: 'zet', soort: 'map', b: '', id: huis, veld: 'link', oud: '', nieuw: 'https://example.org/huis' }]);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lq001', velden: { naam: 'Tuin', link: 'https://example.org/tuin', notitie: 'Schuurtje' } }, { actie: 'nieuw', soort: 'lijst', id: 'lq002', velden: { naam: 'Zolder' } },
      { actie: 'nieuw', soort: 'item', id: 'iq001', velden: { naam: 'Snoeien', lijst: 'lq001' } }, { actie: 'nieuw', soort: 'item', id: 'iq002', velden: { naam: 'Opruimen', lijst: 'lq002' } }], werk)); await stil(80);
    const tik = (el, soort, x) => { const e = new w.Event(soort, { bubbles: true }); const p = [{ clientX: x, clientY: 300 }]; e.touches = soort === 'touchend' ? [] : p; e.changedTouches = p; el.dispatchEvent(e); };
    const tab = () => ['mappen', 'doen', 'gedaan', 'instellingen'].find((n) => !d.getElementById('scherm-' + n).hidden);
    const menu = (r) => { w.eval('rijMenuDicht()'); w.__veegRij = r; w.eval('rijMenuBij(window.__veegRij)'); const m = d.querySelector('.rijmenu'); return m ? [...m.querySelectorAll('button')].map((b) => b.textContent.trim()).join('/') : 'geen'; };
    d.getElementById('tab-mappen').click(); await stil(80);
    const rijHuis = () => d.querySelector('#mapLijst .maprij[data-id="' + huis + '"]');
    tik(rijHuis(), 'touchstart', 400); tik(rijHuis(), 'touchend', 150); await stil(40);
    controle('naar links vegen op een map: het tabblad wisselt niet mee (was: naar Lijsten)', tab() === 'mappen', tab());
    tik(d.getElementById('mapLijst'), 'touchstart', 400); tik(d.getElementById('mapLijst'), 'touchend', 150); await stil(40);
    controle('naast de regels vegen wisselt nog wel van tabblad', tab() === 'doen', tab());
    d.getElementById('tab-mappen').click(); await stil(80);
    { w.__veegRij = rijHuis(); w.eval('veegActies(window.__veegRij).lezen()'); await stil(40); const kz = d.getElementById('keuze'), gr = kz && kz.querySelector('.bestandgrootte');
      controle('leesvenster van een map (12 dec): achter de bestandsnaam de grootte van het bestand ("· n kB")', !!gr && /^ · \d+ kB$/.test(gr.textContent) && !gr.classList.contains('kopieer') && w.eval('[grootteTekst(300), grootteTekst(51200), grootteTekst(1363149)].join()') === '1 kB,50 kB,1,3 MB', gr ? gr.textContent : 'geen'); w.eval('sluitKeuze()'); await stil(20); }
    controle('menu van een map met link: Favoriet, Lezen, Bewerken, Volg link', menu(rijHuis()) === 'Favoriet/Leesvenster/Bewerken/Volg link', menu(rijHuis()));
    controle('menu van een map zonder link: zonder Volg link', menu(d.querySelector('#mapLijst .maprij[data-id="' + werk + '"]')) === 'Favoriet/Leesvenster/Bewerken', menu(d.querySelector('#mapLijst .maprij[data-id="' + werk + '"]')));
    { const open = []; w.open = (u) => { open.push(u); return null; }; menu(rijHuis()); [...d.querySelectorAll('.rijmenu button')].find((b) => b.textContent.trim() === 'Volg link').click(); await stil(30);
      controle('Volg link opent de link van de map', open.join() === 'https://example.org/huis', open.join()); }
    w.eval('rijMenuDicht()'); w.__doen.mapOpenen(werk); await stil(80);
    const rijTuin = () => d.querySelector('#mapScherm .maprij[data-id="lq001"]');
    tik(rijTuin(), 'touchstart', 400); tik(rijTuin(), 'touchend', 150); await stil(40);
    controle('naar links vegen op een lijst in het mapscherm: het tabblad wisselt niet', tab() === 'mappen' && !!rijTuin(), tab());
    controle('menu van een lijst: met en zonder Volg link', menu(rijTuin()) === 'Favoriet/Leesvenster/Bewerken/Volg link' && menu(d.querySelector('#mapScherm .maprij[data-id="lq002"]')) === 'Favoriet/Leesvenster/Bewerken', menu(rijTuin()));
    w.eval('rijMenuDicht()'); w.__doen.mapSluiten(); d.getElementById('tab-doen').click(); await stil(60); (w.__doen.lijstenStand.filter = 'alles', w.__doen.tekenLijsten()); await stil(60);
    const kopTuin = () => d.querySelector('#scherm-doen .lijstkop[data-lijst="lq001"]');
    controle('Lijsten: de kop van een lijst is veegbaar (de kop Zonder lijst niet)', !!kopTuin() && kopTuin().matches(w.eval('VEEG_RIJ')) && !d.querySelector('#scherm-doen .lijstkop.zonderlijst[data-lijst]'));
    controle('menu op de kop van een lijst: hetzelfde als bij de regel in het mapscherm', menu(kopTuin()) === 'Favoriet/Leesvenster/Bewerken/Volg link', menu(kopTuin()));
    w.eval('rijMenuDicht()'); w.__veegRij = kopTuin(); w.eval('veegActies(window.__veegRij).l.doe()'); await stil(40);
    controle('naar links vegen op de kop van een lijst: het leesvenster van die lijst (in de gekozen map)', !!d.getElementById('keuze') && d.querySelector('#keuze .leesnaam').textContent === 'Tuin' && /Schuurtje/.test(d.getElementById('keuze').textContent), d.getElementById('keuze') ? d.getElementById('keuze').textContent.slice(0, 60) : 'geen venster');
    w.eval('sluitKeuze()'); w.close();
  }

  /* 5zE7. Alles in- of uitklappen op de bovenste inklapkop van Mappen en van het mapscherm (12 dec). */
  if (deel('5zE7 alles klappen in Mappen en het mapscherm (12 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    const fa = await maakMap(w, d, 'Favo'), ov = await maakMap(w, d, 'Opzij'); await maakMap(w, d, 'Gewoon'); await maakMap(w, d, 'Nu');
    w.eval("opzijWisselen('map', '', '" + ov + "')");
    w.__doen.handelen([{ actie: 'zet', soort: 'map', b: '', id: fa, veld: 'fav', oud: '', nieuw: '1' }]); await stil(80);
    d.getElementById('tab-doen').click(); await stil(40); d.getElementById('tab-mappen').click(); await stil(100);
    const sm = d.getElementById('scherm-mappen'), ak = (el) => [...el.querySelectorAll('.alleskl')];
    const koppen = (el) => [...el.querySelectorAll('.kopbalk')].filter((k) => k.querySelector('[aria-expanded]') || k.hasAttribute('aria-expanded'));
    const open = (el) => koppen(el).map((k) => ((k.querySelector('[aria-expanded]') || k).getAttribute('aria-expanded') === 'true' ? '1' : '0')).join('');
    controle('Mappen: één knop alles klappen, op de bovenste inklapkop, direct vóór het pijltje (na de volgordeknop); Overig is dicht, dus "Alles openklappen"', ak(sm).length === 1 && koppen(sm)[0].contains(ak(sm)[0]) && koppen(sm).length >= 2 && open(sm).slice(-1) === '0' && ak(sm)[0].getAttribute('aria-label') === 'Alles openklappen' && (!koppen(sm)[0].querySelector('.volgorde') || koppen(sm)[0].querySelector('.volgorde').nextElementSibling === ak(sm)[0]), ak(sm).length + ' ' + open(sm));
    ak(sm)[0].click(); await stil(80);
    controle('een tik: alle blokken open, de knop wordt "Alles dichtklappen"', open(sm).indexOf('0') === -1 && ak(sm)[0].getAttribute('aria-label') === 'Alles dichtklappen', open(sm));
    ak(sm)[0].click(); await stil(80);
    controle('nog een tik: alle blokken dicht', open(sm).indexOf('1') === -1 && ak(sm).length === 1, open(sm));
    ak(sm)[0].click(); await stil(80);
    { const v = d.getElementById('mapTekst'); v.value = 'o'; v.dispatchEvent(new w.Event('input')); await stil(80);
      controle('tijdens zoeken: geen knop', ak(sm).length === 0); v.value = ''; v.dispatchEvent(new w.Event('input')); await stil(80); }
    const nu = w.__doen.gekozen;
    w.eval("mapOpenen('" + nu + "')"); await stil(120);
    controle('mapscherm met maar één inklapbaar blok: geen knop (het pijltje doet hetzelfde)', d.querySelectorAll('#mapScherm .kopbalk').length === 1 && d.querySelectorAll('#mapScherm .alleskl').length === 0, d.querySelectorAll('#mapScherm .kopbalk').length + ' ' + d.querySelectorAll('#mapScherm .alleskl').length);
    w.eval("mapSluiten()"); await stil(60);
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'lijst', id: 'lk001', velden: { naam: 'Tuin' } }, { actie: 'nieuw', soort: 'lijst', id: 'lk002', velden: { naam: 'Zolder' } }, { actie: 'nieuw', soort: 'item', id: 'ik001', velden: { naam: 'Los ding' } }], nu)); await stil(80);
    w.eval("opzijWisselen('lijst', '" + nu + "', 'lk002')"); await stil(60);
    w.eval("mapOpenen('" + nu + "')"); await stil(120);
    const ms = d.getElementById('mapScherm'), los = () => d.getElementById('mapLos');
    controle('mapscherm: de knop op de bovenste kop (Zonder lijst), één keer; Zonder lijst en Overig dicht', ak(ms).length === 1 && !!los() && los().contains(ak(ms)[0]) && !los().querySelector('.actierij, .maprij') && ak(ms)[0].getAttribute('aria-label') === 'Alles openklappen' && los().querySelector('.tal').textContent === '1', ak(ms).length + ' ' + open(ms));
    ak(ms)[0].click(); await stil(100);
    controle('een tik: alles open, ook Zonder lijst (het losse item staat er) en Overig', w.eval('mapSchermStand.losOpen') === true && /Los ding/.test(los().textContent) && open(ms).indexOf('0') === -1 && /Zolder/.test(ms.textContent), open(ms));
    ak(ms)[0].click(); await stil(100);
    controle('nog een tik: alles dicht', w.eval('mapSchermStand.losOpen') === false && open(ms).indexOf('1') === -1 && !/Los ding/.test(los().textContent), open(ms));
    los().querySelector('.klappijl, [aria-expanded]').click(); await stil(80);
    controle('het pijltje van Zonder lijst klapt alleen dat blok', w.eval('mapSchermStand.losOpen') === true && open(ms).slice(1).indexOf('1') === -1, open(ms));
    w.close();
  }

  /* 5zE2. Universal pin (12 dec): het hoofdbestand houdt per map één veld bij (vast): leeg, "1" (nu iets vastgezet in
     beeld) of de eerste dag waarop een uitgesteld vastgezet item terugkomt. Alleen gezet na een goede ronde voor die map,
     zonder iets in de wachtrij. Het signaal in de kop Vastgezet telt de andere mappen; een tik opent Mappen, waar de
     punaise bij die mappen staat. Geen venster, geen index per apparaat. */
  if (deel('5zE2 universal pin: veld per map in het hoofdbestand, signaal in Vastgezet, punaise in Mappen (12 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    const maak = (n) => maakMap(w, d, n);
    const werk = await maak('Werk'), golf = await maak('Golf'), huis = await maak('Huis'), nu = w.__doen.tijdstipTekst(new Date());
    const dag = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return w.__doen.datumTekst(x); };
    const veld = (b) => w.eval("(centraalModel.mappen.get('" + b + "') || {}).vast || ''");
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'pw001', velden: { naam: 'Begroting', vast: '1' } }, { actie: 'nieuw', soort: 'item', id: 'pw004', velden: { naam: 'Uitgesteld', vast: '1', uitgesteld: '1' } }], werk));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'pg005', velden: { naam: 'Later terug', vast: '1', uitgesteld: dag(5) } }, { actie: 'nieuw', soort: 'item', id: 'pg001', velden: { naam: 'Morgen terug', vast: '1', uitgesteld: dag(1) } },
      { actie: 'nieuw', soort: 'item', id: 'pg003', velden: { naam: 'Al af', vast: '1', klaar: nu } }], golf));
    w.__doen.handelen(w.__doen.metDoel([{ actie: 'nieuw', soort: 'item', id: 'ph001', velden: { naam: 'Gewoon' } }, { actie: 'nieuw', soort: 'item', id: 'ph002', velden: { naam: 'Voor onbepaalde tijd', vast: '1', uitgesteld: '1' } }], huis)); await rust(4000);
    controle('na de rondes staat het veld in het hoofdbestand: Werk "1" (nu), Golf de eerste terugkomdag (morgen; gedaan telt niet), Huis leeg (voor onbepaalde tijd uitgesteld telt niet)', veld(werk) === '1' && veld(golf) === dag(1) && veld(huis) === '', [veld(werk), veld(golf), veld(huis)].join(' | '));
    controle('en het staat zo in OneDrive (doen.json)', (() => { const j = JSON.parse(od.bestanden['doen.json'].tekst); return j.mappen[werk].vast === '1' && j.mappen[golf].vast === dag(1) && j.mappen[huis].vast === undefined; })());
    d.getElementById('tab-doen').click(); await stil(60);
    const sig = () => d.getElementById('pinElders'), vast = () => d.querySelector('#doenLijst [data-blok="vast"]');
    controle('in Huis (zelf niets vast): toch de kop Vastgezet, bovenaan, zonder regels; het seintje "+1" direct rechts van de punaise in de kop (12 dec), zonder eigen punaise: de andere mappen waar nu iets vast staat (Werk; Golf pas morgen)', !!vast() && d.querySelector('#doenLijst [data-blok]') === vast() && !vast().querySelector('.actierij') && !!sig() && sig().textContent === '+1' && !sig().querySelector('svg') && sig().parentElement.classList.contains('kopnaam') && sig().previousElementSibling && sig().getAttribute('aria-label') === 'Vastgezet in 1 andere map' && !sig().hasAttribute('aria-haspopup'), sig() && sig().getAttribute('aria-label'));
    controle('de lege kop Vastgezet toont zijn aantal: 0 (13 dec)', [...vast().querySelectorAll('.kopbalk *')].some((e) => !e.children.length && e.textContent.trim() === '0'), vast().querySelector('.kopbalk').textContent);
    controle('de dag: Golf telt vanaf zijn terugkomdag (morgen wel, vandaag niet)', w.eval("pinActief('" + golf + "', '" + dag(1) + "')") === true && w.eval("pinActief('" + golf + "', '" + dag(0) + "')") === false);
    { const zoek = d.getElementById('doenTekst'); zoek.value = 'Gewoon'; zoek.dispatchEvent(new w.Event('input')); await stil(60);
      controle('tijdens zoeken: geen signaal', !sig());
      zoek.value = ''; zoek.dispatchEvent(new w.Event('input')); await stil(60); }
    /* Een map die hier in het geheugen staat: zelf tellen (je eigen wijziging klopt meteen); anders het veld. */
    { const r = w.eval("(() => { const c = centraalModel.mappen.get('" + werk + "'), was = c.vast; c.vast = ''; const live = pinActief('" + werk + "', '" + dag(0) + "'); c.vast = was; const m = modellen.get('" + werk + "'); modellen.delete('" + werk + "'); const uitVeld = pinActief('" + werk + "', '" + dag(0) + "'); c.vast = ''; const leeg = pinActief('" + werk + "', '" + dag(0) + "'); c.vast = was; modellen.set('" + werk + "', m); return [!!m, live, uitVeld, leeg].join(); })()");
      controle('een ingelezen map telt zelf (ook als het veld nog anders zegt); een niet ingelezen map volgt het veld', r === 'true,true,true,false', r); }
    /* Een kopie waarvoor nog iets in de wachtrij staat, zet het veld niet; daarna wel. */
    { const tel = () => w.eval("wachtrij.filter((h) => h.soort === 'map' && h.veld === 'vast').length");
      w.eval("centraalModel.mappen.get('" + werk + "').vast = ''; wachtrij.push({ hid: 'proef1', fv: FORMAAT, actie: 'zet', soort: 'item', id: 'pw001', veld: 'notitie', oud: '', nieuw: 'x', b: '" + werk + "' }); pinVeldBij(['" + werk + "'])");
      const metWacht = tel();
      w.eval("wachtrij.splice(wachtrij.findIndex((h) => h.hid === 'proef1'), 1); pinVeldBij([])"); const nietInRonde = tel();
      w.eval("pinVeldBij(['" + werk + "'])"); await stil(80);
      controle('het veld zetten: niet zolang er voor die map iets in de wachtrij staat, niet voor een map buiten de ronde, wel direct na een goede ronde', metWacht === 0 && nietInRonde === 0 && (tel() === 1 || veld(werk) === '1'), [metWacht, nietInRonde, tel(), veld(werk)].join());
      await rust(3000); }
    { const open0 = !!vast().querySelector('.lijst') || vast().querySelector('[aria-expanded]') && vast().querySelector('[aria-expanded]').getAttribute('aria-expanded'); sig().click(); await stil(80);
      controle('een tik op het seintje klapt het blok Vastgezet niet in of uit', w.eval("blokDicht('vast')") === false, String(open0)); }
    const pin = (id) => { const r = d.querySelector('#scherm-mappen .maprij[data-id="' + id + '"]'); const p = r && r.querySelector('.mappin'); return p ? (p.textContent === '' ? 'pin' : 'pin+' + p.textContent) : ''; };
    { const mv = d.getElementById('mapTekst'), ml = d.getElementById('mapLinks'), rijen = () => [...d.querySelectorAll('#scherm-mappen .maprij')].map((r) => r.dataset.id);
      controle('een tik op het seintje (12 dec): geen venster, het tabblad Mappen met ^ in het zoekvak: alleen Werk (met punaise), niet Golf en Huis', !d.getElementById('keuze') && !d.getElementById('scherm-mappen').hidden && mv.value === '^' && rijen().join() === werk && pin(werk) === 'pin', [mv.value, rijen().join(), pin(werk)].join(' ; '));
      controle('het zoekvak zonder focus (geen toetsenbord), links de terugpijl, het kruisje zichtbaar', d.activeElement !== mv && ml.getAttribute('aria-label') === 'Annuleren' && !d.querySelector('#balk-mappen .wis').hidden, ml.getAttribute('aria-label'));
      ml.click(); await stil(60);
      controle('de terugpijl: vak leeg, alle mappen terug; een punaise bij Werk, niet bij Golf en Huis', mv.value === '' && rijen().length >= 3 && pin(werk) === 'pin' && pin(golf) === '' && pin(huis) === '', [mv.value, rijen().length, pin(werk), pin(golf), pin(huis)].join(' ; ')); }
    await kiesMapNaam(w, d, 'Werk'); await rust(1500); d.getElementById('tab-doen').click(); await stil(60);
    controle('in Werk: het blok Vastgezet met zijn eigen regel; de eigen map telt niet mee, dus geen signaal', vast().querySelectorAll('.actierij').length === 1 && !sig(), sig() && sig().textContent);
    /* Losmaken in Werk: hier meteen weg (zelf geteld), en na de rondes ook in het hoofdbestand. */
    w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'pw001', veld: 'vast', oud: '1', nieuw: '' }], '" + werk + "'))"); await rust(4000);
    controle('de laatste pin in Werk los: na de rondes is het veld leeg, ook in OneDrive', veld(werk) === '' && JSON.parse(od.bestanden['doen.json'].tekst).mappen[werk].vast === undefined, veld(werk));
    w.eval("handelen(metDoel([{ actie: 'zet', soort: 'item', id: 'pw001', veld: 'vast', oud: '', nieuw: '1' }], '" + werk + "'))"); await rust(4000);
    w.close();
    /* Een ander apparaat (lege opslag, alleen het hoofdbestand en Zonder map opgehaald): het signaal staat er, zonder dat
       Werk is opgehaald of ingelezen. */
    { const w2 = await start(od); await rust(2000); const d2 = w2.document; d2.getElementById('tab-doen').click(); await stil(60);
      const s2 = d2.getElementById('pinElders');
      controle('een ander apparaat: het signaal uit het hoofdbestand (1), zonder de map op te halen of in te lezen', !!s2 && s2.textContent === '+1' && !w2.__doen.modellen.has(werk), s2 && s2.textContent);
      w2.close(); }
  }

  /* 5zEO. Tags in het tabblad Mappen per map (13 dec): bij # een kopje per map met daaronder de tags van die map
     (notitie en standaardtags), uit het al geladen overzicht; bij doortypen vallen mappen zonder passende tag weg. */
  if (deel('5zEO tags in Mappen per map (13 dec)')) {
    const od = onedrive('');
    const w = await start(od); await rust(1200); const d = w.document;
    w.__doen.handelen([['Huis', '#tuin #klussen', ''], ['Werk', '#overleg', 'Zie ook #klussen'], ['Leeg', '', '']].map(([naam, tags, notitie]) => ({ actie: 'nieuw', soort: 'map', b: '', id: w.eval('nieuweId()'), velden: { naam, tags, notitie } }))); await rust(1500);
    d.getElementById('tab-mappen').click(); await stil(80);
    const v = d.getElementById('mapTekst'), tl = d.getElementById('tagLijst'), typ = async (x) => { v.focus(); v.value = x; v.dispatchEvent(new w.Event('input')); await stil(100); };
    const groepen = () => [...tl.querySelectorAll('.taggroep')].map((g) => g.getAttribute('aria-label') + ':' + [...g.querySelectorAll('.tagoptie .nm')].map((n) => n.textContent).join()).join('|');
    const voor = od.verzoeken.length; await typ('#');
    controle('# in Mappen: een kopje per map (icoon en naam) met daaronder zijn tags, uit notitie en standaardtags; een map zonder tags staat er niet; geen aantallen', !tl.hidden && groepen() === 'Huis:klussen,tuin|Werk:klussen,overleg' && [...tl.querySelectorAll('.tagkop')].map((k) => k.textContent + (k.querySelector('svg') ? '' : '?')).join() === 'Huis,Werk' && [...tl.querySelectorAll('.tagoptie .n')].every((n) => n.textContent === '') && tl.querySelectorAll('.taggroep[role="group"] > .tagoptie[role="option"]').length === 4, groepen());
    /* Doortypen (13 dec): één rij zonder kopjes, links de tag, rechts de map (met zijn icoon). */
    const rij = () => [...tl.children].map((b) => (b.classList.contains('tagoptie') ? b.querySelector('.nm').textContent + '>' + b.querySelector('.n').textContent + (b.querySelector('.n.bron svg') ? '' : '?') : 'groep')).join('|');
    await typ('#tu');
    controle('doortypen (#tu): geen kopjes meer; tuin met rechts de map Huis; Werk valt weg', rij() === 'tuin>Huis', rij());
    await typ('#kl');
    controle('#kl: dezelfde tag in twee mappen is twee regels, elk met zijn map', rij() === 'klussen>Huis|klussen>Werk', rij());
    await typ('#zzz');
    controle('niets dat past: het lijstje is weg', tl.hidden);
    await typ('#kl'); tl.querySelectorAll('.tagoptie')[1].click(); await stil(100);
    const platGoed = !!d.getElementById('mapNaam') && d.getElementById('mapNaam').value === 'Werk'; w.eval('sluitKeuze()'); await stil(60);
    controle('een tik op de regel van Werk in de platte rij: het bewerkscherm van Werk', platGoed);
    await typ('#'); tl.querySelectorAll('.taggroep')[1].querySelector('.tagoptie').click(); await stil(100);
    const mn = d.getElementById('mapNaam'), werkId = w.__doen.mapLijst().find((c) => c.naam === 'Werk').id;
    controle('een tik op een tag onder Werk: het bewerkscherm van die map (naam en tags ingevuld), het lijstje weg; de map zelf is niet geladen en er is niets opgehaald', !!mn && mn.value === 'Werk' && /overleg/.test(d.getElementById('mapTags').value) && tl.hidden && !w.__doen.modellen.has(werkId) && od.verzoeken.length === voor, (mn ? mn.value : 'geen bewerkscherm') + ' ' + w.__doen.modellen.has(werkId) + ' ' + (od.verzoeken.length - voor));
    w.close();
  }

};
