/* Alleen voor de tests: hoe de bestanden van de oude app gelezen werden en hoe daar records van gemaakt zijn. De gegevens van de tests staan in
   die vorm; metOud (test-hulp.cjs) plakt dit achter in de kern. */
/* De losse regel in Archief van het oude formaat (een eigen soort, met een eigen deel in het bestand) en het veld waarmee een
   gedaan item naar zijn regel wees. De app kent ze niet meer; de oude gegevens van de tests wel. */
VELDTYPEN.tijdstip = {
  lees: (v, k, fout) => { if (!isTekst(v) || !TIJDSTIP.test(v) || periodeSoort(v.slice(0, 10)) !== 'dag' || +v.slice(11, 13) > 23 || +v.slice(14) > 59) fout('ongeldige tijd'); return v; }, // ook een dag en tijd die bestaan
  schrijf: (v) => v
};
SCHEMA.archief = { tijd: { type: 'tijdstip' }, gewijzigd: { type: 'tekst', geldig: ALS_TIJD },
  ontv: { type: 'tekst', streng: true, geldig: ALS_TIJD },
  datum: { type: 'tekst', geldig: OOK_LEEG((v) => !!periodeSoort(v)) },
  herhaal: { type: 'tekst', geldig: OOK_LEEG((v) => HERHAAL_BIJ.dag.indexOf(v) !== -1) },
  notitie: { type: 'tekst' },
  lijst: { type: 'tekst', streng: true, geldig: ALS_ID },
  link: { type: 'tekst', geldig: OOK_LEEG((v) => veiligeLink(v) === v) },
  wat: { type: 'tekst', streng: true, geldig: OOK_LEEG((v) => v === 'notitie') } };
/* Het veld archief staat in het bestand vóór op: de volgorde van de velden is de volgorde bij het schrijven. */
SCHEMA.item = Object.fromEntries(Object.entries(SCHEMA.item).flatMap((e) => (e[0] === 'op' ? [['archief', { type: 'tekst', streng: true, zet: true, geldig: ALS_ID, samen: 'stil' }], e] : [e])));
for (const soort of ['item', 'archief']) VELDEN[soort] = ['naam'].concat(Object.keys(SCHEMA[soort]));
/* De delen van een oud bestand: die van de app en het archief. De tabellen van de app zelf blijven zoals ze zijn, want de app loopt ze
   ook af voor modellen die geen archief hebben. */
const OUD_DEEL = Object.assign({}, DEEL, { archief: 'archief' });
const verzOud = (model, soort) => (soort === 'archief' ? model.archief || null : verzameling(model, soort));
const leegOud = () => Object.assign(leegModel(), { archief: new Map() });
/* De instellingen die in het oude bestand stonden (bewaartijden); de app zelf leest ze niet meer. */
/* Archief: logboek (wat, wanneer). Hoeveel er blijven: 0 t/m 1000, standaard 500. */
const LOG_BEWAREN = /^(0|[1-9]\d{0,2}|[1-4]\d{3}|5000)$/;
const LOG_STANDAARD = 500;
/* Bewaartijden (gedane acties), in dagen. */
/* Terugzetten kan (Gedaan bewaren): weken (w) of maanden (m), van kort naar lang (die volgorde telt bij korter of langer). */
const BEWAREN = { '1w': { w: 1 }, '1m': { m: 1 }, '3m': { m: 3 }, '6m': { m: 6 }, '1j': { m: 12 } };
const IN_BEWAREN = (v) => Object.prototype.hasOwnProperty.call(BEWAREN, v);
/* De gedeelde instellingen (in het bestand, op alle apparaten gelijk): per instelling de velden
   met hun controle, of ze met een handeling mogen veranderen (zet) en de standaard.
   Lezen, wijzigen en de schermen gebruiken deze tabel; een nieuwe instelling = één
   regel hier. Laatste wint. */
const INSTELLINGEN = {
  /* Archief (het logboek): hoeveel regels blijven (0 = uit). */
  archief: { velden: { bewaren: { geldig: (v) => LOG_BEWAREN.test(v), zet: true, standaard: String(LOG_STANDAARD) } } },
  /* Gedaan: gedane acties (niet herhalend) ouder dan de ingestelde tijd gaan weg. Archief zelf wordt alleen op
     aantal begrensd (instelling archief). */
  gedaan: { velden: { bewaren: { geldig: IN_BEWAREN, zet: true, standaard: '3m' } } },
  /* Na het terugzetten van een backup: tot en met die dag niet opruimen. */
  opruimen: { velden: { tot: { geldig: (v) => DATUM.test(v) } } }
};
/* De waarde van een instelling, of de standaard als hij ontbreekt of niet klopt. */
function instelling(model, naam, veld) {
  const spec = INSTELLINGEN[naam].velden[veld];
  /* Een mapbestand heeft geen eigen instellingen: dan gelden die van doen.json (centraal). */
  const bron = model.centraal || model.instellingen;
  const v = bron[naam] && bron[naam][veld];
  return isTekst(v) && spec.geldig(v) ? v : (spec.standaard || '');
}
/* Alleen de nieuwste regels van Archief bewaren (instelling, standaard 500). */
function archiefBewaren(model) {
  return +instelling(model, 'archief', 'bewaren');
}
const GEW_DAGEN = 30;
/* In de oude app was een naam uniek binnen een deel, behalve voor gedane acties. */
function zoekOpNaam(verz, naam, behalve) {
  const n = normNaam(naam);
  for (const r of verz.values()) if (r.id !== behalve && !isGedaan(r) && normNaam(r.naam) === n) return r;
  return null;
}
/* gew lezen en bijwerken (zie SCHEMA.item.gew). Alleen later dan wat er staat. */
function gewLees(r) { const m = new Map(); if (r && r.gew) for (const d of String(r.gew).split(' ')) { const i = d.indexOf('='); if (i > 0) m.set(d.slice(0, i), d.slice(i + 1)); } return m; }
function gewSchrijf(r, m) { const t = Array.from(m.keys()).sort().map((k) => k + '=' + m.get(k)).join(' '); if (t) r.gew = t; else delete r.gew; }
function gewZet(r, veld, t) { if (!t) return; const m = gewLees(r); if ((m.get(veld) || '') >= t) return; m.set(veld, t); gewSchrijf(r, m); }
// 1000 erbij; 2500 en 5000 met een nieuw formaat: een oudere versie keurt zo'n waarde af
/* Het mapbestand zegt zelf bij welke map het hoort (vangnet als doen.json weg is). */
const MAP_KOP = (v) => isObject(v) && isTekst(v.id) && ID_PATROON.test(v.id) && isTekst(v.naam) && !!schoonTekst(v.naam);
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/* Kopie van een onbekende waarde, zonder prototype-trucs. */
function kloon(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }
/* Velden die niet meer bestaan: bij het lezen weg, niet als onbekend veld bewaard; bij de volgende keer schrijven
   zijn ze uit het bestand. Een regel zonder dit veld kon de app altijd al lezen: geen nieuw formaat. */
const VELDEN_WEG = { archief: ['volledig'] };
function extraVan(obj, bekend) {
  const e = Object.create(null);
  for (const k of Object.keys(obj)) if (bekend.indexOf(k) === -1) e[k] = kloon(obj[k]);
  return e;
}
/* Eén record uit JSON → model. Gooit een Error met de reden als de opbouw niet
   klopt; dan schrijft de app niets (liever niets dan stil iets kwijt). */
function recordUitJson(soort, id, o) {
  const fout = (t) => { throw new Error(soort + ' ' + id + ': ' + t); };
  if (!ID_PATROON.test(id)) fout('ongeldige id');
  if (!isObject(o)) fout('geen object');
  if (!isTekst(o.naam) || !schoonTekst(o.naam)) fout('geen naam');
  /* De naam opgeschoond zoals bij typen: onzichtbare tekens en richtingstekens eruit, ook als het bestand buiten
     de app is bewerkt. Een schone naam blijft wat hij was (geen extra schrijfronde). */
  const r = { id, naam: schoonTekst(o.naam), extra: extraVan(o, VELDEN[soort].concat(VELDEN_WEG[soort] || [])) };
  const schema = SCHEMA[soort];
  for (const k of Object.keys(schema)) {
    r[k] = VELDTYPEN[schema[k].type].lees(o[k], k, fout);
    /* streng: ook bij het lezen moet de waarde kloppen (een verwijzing, een tijdstip, een keuze uit een vaste reeks). */
    if (schema[k].streng && r[k] && !schema[k].geldig(r[k])) fout(k + ' klopt niet');
  }
  return r;
}
/* Omzettingen van oude formaten, in volgorde: { van, naar, doe(data) }. doe past
   het geparste JSON-object aan (alleen de opbouw; de gewone controle volgt daarna).
   Regel: een optioneel veld erbij is géén nieuw formaat (onbekende velden blijven
   bewaard); FORMAAT gaat alleen omhoog bij een andere opbouw, en dan komt hier
   een omzetting bij (ook als er niets om te zetten valt: dan alleen het nummer). */
/* Formaten ouder dan OUDSTE_FORMAAT leest de app niet meer. */
const OUDSTE_FORMAAT = '1352909-51E';
/* Formaat 135295C-276: twee velden van een item kregen de naam van het scherm. Ook in gew (de tijd per veld) en in
   handelingen die nog van vóór de omzetting in de wachtrij staan (handelingNaarNu). */
const VELD_NIEUWE_NAAM = { wacht: 'uitgesteld', nieuw: 'inbox' };
function veldenHernoemen(r) {
  if (!r || typeof r !== 'object') return;
  for (const oud of Object.keys(VELD_NIEUWE_NAAM)) if (Object.prototype.hasOwnProperty.call(r, oud)) { const nw = VELD_NIEUWE_NAAM[oud]; if (!Object.prototype.hasOwnProperty.call(r, nw)) r[nw] = r[oud]; delete r[oud]; }
  if (typeof r.gew === 'string' && r.gew) r.gew = r.gew.split(' ').map((d) => { const i = d.indexOf('='), k = d.slice(0, i); return i > 0 && Object.prototype.hasOwnProperty.call(VELD_NIEUWE_NAAM, k) ? VELD_NIEUWE_NAAM[k] + d.slice(i) : d; }).sort().join(' ');
}
const MIGRATIES = [
  { van: '1352909-51E', naar: '135295C-276', doe: (data) => { if (data.items && typeof data.items === 'object') for (const r of Object.values(data.items)) veldenHernoemen(r); } },
  /* Gedaan bijhouden mag tot 5000 regels. Er valt niets om te zetten; het nummer gaat omhoog zodat
     een oudere versie het bestand niet afkeurt op die waarde maar meldt dat de app bijgewerkt moet worden. */
  { van: '135295C-276', naar: '135295D-225', doe: () => {} }
];
/* Zet data om naar FORMAAT; true als dat lukt. tabel alleen voor de tests. */
function migreren(data, tabel) {
  const lijst = tabel || MIGRATIES;
  const doel = tabel ? lijst[lijst.length - 1].naar : FORMAAT;
  for (let i = 0; i < lijst.length && data.versie !== doel; i++) {
    const m = lijst.find((x) => x.van === data.versie);
    if (!m) return false;
    m.doe(data);
    data.versie = m.naar;
  }
  return data.versie === doel;
}
/* bytes (Uint8Array) of tekst → { ok, reden?, detail?, model } */
function leesBestand(invoer) {
  let tekst = invoer;
  if (typeof invoer !== 'string') {
    try { tekst = new TextDecoder('utf-8', { fatal: true }).decode(invoer); }
    catch (e) { return { ok: false, reden: 'geen-utf8' }; }
  }
  const model = leegOud();
  /* Een BOM wordt genegeerd (RFC 8259) en nooit geschreven; hij verdwijnt bij de
     volgende wijziging, net als in de andere apps. */
  if (tekst.charCodeAt(0) === 0xFEFF) tekst = tekst.slice(1);
  /* Leeg is geen geldige lijst (mislukte upload, half weggeschreven): niets
     schrijven. Een nieuw bestand maakt de app zelf, met een geldig leeg document. */
  if (tekst.trim() === '') return { ok: false, reden: 'leeg' };
  let data;
  try { data = JSON.parse(tekst); } catch (e) { return { ok: false, reden: 'geen-json' }; }
  if (!isObject(data)) return { ok: false, reden: 'geen-json' };
  const v = formaatGetal(data.versie);
  if (v === null) return { ok: false, reden: 'onbekend-formaat' };
  if (v > formaatGetal(FORMAAT)) return { ok: false, reden: 'nieuwer-formaat' };
  if (v < formaatGetal(OUDSTE_FORMAAT)) return { ok: false, reden: 'te-oud-formaat' };
  /* Ouder formaat: stap voor stap omzetten naar het huidige (ook voor backups). */
  const omgezet = v < formaatGetal(FORMAAT);
  if (omgezet && !migreren(data)) return { ok: false, reden: 'onbekend-formaat' };
  try { leesDelen(data, model); } catch (e) { return { ok: false, reden: 'onjuiste-opbouw', detail: e.message }; }
  rechtzetten(model);
  return { ok: true, model, omgezet: omgezet || !!model.rechtgezet };
}
/* De delen van het bestand → model. Gooit bij een opbouw die niet klopt. */
function leesDelen(data, model) {
  for (const k of Object.keys(data)) {
    const deel = data[k];
    if (k === 'versie') continue;
    if (k === 'instellingen') {
      if (!isObject(deel)) throw new Error('instellingen is geen object');
      for (const n of Object.keys(deel)) {
        if (!isObject(deel[n])) throw new Error('instelling ' + n + ' is geen object');
        model.instellingen[n] = kloon(deel[n]);
      }
      continue;
    }
    if (k === 'map') {
      if (!MAP_KOP(deel)) throw new Error('map klopt niet');
      model.map = kloon(deel);
      continue;
    }
    const soort = eigen(OUD_DEEL, k);
    if (!soort) { model.extra[k] = kloon(deel); continue; }
    const verz = verzOud(model, soort);
    if (REEKS.indexOf(k) !== -1) { leesReeks(model, k, soort, deel, verz); continue; }
    if (!isObject(deel)) throw new Error(k + ' is geen object');
    for (const id of Object.keys(deel)) {
      /* Eén record dat niet klopt maakt het hele bestand niet onleesbaar. Het wordt overgeslagen
         (niet in de app) en ongewijzigd bewaard: bij het schrijven gaat het mee terug (kapot), zodat niets verloren
         gaat (bv. een veld in een nieuwere vorm van een nieuwere app). */
      try { verz.set(id, recordUitJson(soort, id, deel[id])); }
      catch (e) {
        if (id === '__proto__') throw e; // nooit als losse sleutel bewaren
        model.kapot.push({ deel: k, id, raw: kloon(deel[id]), fout: String(e && e.message || e) });
        const naam = isObject(deel[id]) && isTekst(deel[id].naam) ? deel[id].naam : id;
        model.opgelost.push('doen.json: ' + soort + ' "' + naam + '" klopt niet (' + String(e && e.message || e) + '); overgeslagen en ongewijzigd bewaard');
      }
    }
  }
  /* Bekende instellingen: elk bekend veld dat er staat, moet kloppen (volgens INSTELLINGEN). */
  for (const naam of Object.keys(INSTELLINGEN)) {
    const inst = model.instellingen[naam];
    if (!inst) continue;
    for (const veld of Object.keys(INSTELLINGEN[naam].velden)) {
      if (inst[veld] !== undefined && (!isTekst(inst[veld]) || !INSTELLINGEN[naam].velden[veld].geldig(inst[veld]))) throw new Error('instelling ' + naam + ' klopt niet');
    }
  }
}
/* Een reeks ([{ id, naam, … }]): de volgorde van het bestand blijft (een Map houdt de volgorde). Een element dat niet
   klopt: overgeslagen en ongewijzigd bewaard, zoals een los record (1.3). */
function leesReeks(model, k, soort, deel, verz) {
  if (!Array.isArray(deel)) throw new Error(k + ' is geen reeks');
  for (const x of deel) {
    const id = isObject(x) && isTekst(x.id) ? x.id : '';
    try {
      if (id === '__proto__') throw new Error('ongeldige id');
      if (verz.has(id)) throw new Error('dubbele id');
      const o = Object.assign({}, x); delete o.id;
      verz.set(id, recordUitJson(soort, id, o));
    } catch (e) {
      model.kapot.push({ deel: k, id, raw: kloon(x), fout: String(e && e.message || e) });
      model.opgelost.push('doen.json: ' + soort + ' "' + (isObject(x) && isTekst(x.naam) ? x.naam : id) + '" klopt niet (' + String(e && e.message || e) + '); overgeslagen en ongewijzigd bewaard');
    }
  }
}
/* Onschuldige afwijkingen melden of rechtzetten (een onbekende datum: getoond zonder periode). */
/* Een notitie kan pas gedaan zijn vanaf NOTITIE_GEDAAN_VANAF. Een klaar-moment van daarvoor komt uit een samenloop (afgevinkt op het
   ene apparaat, omgezet op het andere) en betekende toen niets: weg, zodat zo'n notitie open blijft.
   Telt als omgezet, zodat het bestand meteen goed in OneDrive komt. */
const NOTITIE_GEDAAN_VANAF = '2026-12-02';
function rechtzetten(model) {
  for (const r of model.items.values()) {
    if (r.datum && !periodeSoort(r.datum)) model.opgelost.push(r.naam + ': onbekende datum "' + r.datum + '", getoond zonder periode');
    if (r.soort === 'notitie' && r.klaar && r.klaar < NOTITIE_GEDAAN_VANAF) { delete r.klaar; model.rechtgezet = (model.rechtgezet || 0) + 1; }
  }
}
function formaatGetal(v) {
  const m = /^([0-9A-F]{1,8})-([0-9A-F]{1,4})$/i.exec(String(v || ''));
  return m ? parseInt(m[1], 16) * 100000 + parseInt(m[2], 16) : null;
}
/* ---------- kern: handelingen (HANDELINGEN) ---------- */
/* Past één handeling toe. Geeft { status,... }: ok, al (er gebeurde al
   hetzelfde), samengevoegd (bestond al onder deze naam; id = de bestaande),
   botsing (toegepast; vorige waarde erbij), vervallen (bestaat niet meer, of
   de naam is al bezet). Per handeling een eigen functie in HANDELINGEN; voor
   de meeste moet het record bestaan en van de juiste soort zijn. */
const VERVALLEN = { status: 'vervallen' };
/* Alle soorten handelingen. ids: de velden met een id, die na samenvoegen naar de bestaande id moeten wijzen
   (vervangIds). nieuweId: welke id een "samengevoegd"-resultaat vervangt (standaard h.id). Een nieuwe handeling:
   hier een regel, met zijn ids. */
const HANDELINGEN = {
  nieuw: { soort: null, bestaand: false, doe: handelNieuw, ids: ['id'] },
  terug: { soort: null, bestaand: false, doe: handelTerug, ids: ['id'] },
  weg: { soort: null, bestaand: false, doe: handelWeg, ids: ['id'] },
  zet: { soort: null, bestaand: true, doe: handelZet, ids: ['id'] },
  instelling: { soort: null, bestaand: false, doe: handelInstelling, ids: [] },
  archief: { soort: 'archief', bestaand: false, doe: handelLog, ids: ['id'] },
  /* De volgorde van de lijsten: de genoemde id's in deze volgorde, wat er verder is (bv. intussen op een ander
     apparaat toegevoegd) achteraan. */
  volgorde: { soort: 'lijst', bestaand: false, doe: handelVolgorde, ids: ['volgorde'] },
  /* Een regel in Archief wijzigen: naam, tijd. */
  logZet: { soort: null, bestaand: true, doe: handelLogZet, ids: ['id'] },
  /* Verplaatsen naar een ander bestand: een paar met hetzelfde kenmerk (paar). ontvang zet het hele
     item in het doel; vertrek haalt het pas weg als ontvang geschreven is (de ronde houdt vertrek tot dan vast). */
  /* Ook voor een regel in Archief (soort archief): naar het archief van een andere map. */
  ontvang: { soort: null, bestaand: false, doe: handelOntvang, ids: ['id'] },
  vertrek: { soort: null, bestaand: false, doe: handelVertrek, ids: ['id'] },
  /* Een map verwijderen: het mapbestand gaat naar de prullenbak van OneDrive. Doet niets in een
     model; de ronde haalt het bestand weg zodra de items (ontvang, zelfde paar) in doen.json staan. */
  bestandWeg: { soort: 'bestand', bestaand: false, doe: () => ({ status: 'ok' }), ids: [] },
  /* Offline terugzetten: de hele inhoud van het bestand wordt die van de backup; wat erna in de
     wachtrij staat, gaat er gewoon overheen. De ronde bewaart eerst de stand van daarvoor (_voor_terugzetten). */
  vervang: { soort: 'bestand', bestaand: false, doe: handelVervang, ids: [] }
};
function handelVervang(model, h) {
  const g = leesBestand(String(h.tekst || ''));
  if (!g.ok) return { status: 'vervallen', reden: 'onbekend' };
  const oudeMappen = model.mappen;
  for (const k of ['instellingen', 'map', 'mappen', 'lijsten', 'items', 'archief', 'extra', 'kapot']) model[k] = g.model[k];
  /* Mappen die nu bestaan maar niet in de backup staan, blijven. */
  for (const [id, r] of oudeMappen) if (!model.mappen.has(id)) model.mappen.set(id, r);
  /* Zoals terugzetten met verbinding (terugLezen): tot en met de dag van terugzetten niet opruimen, anders is wat je
     terugzette meteen weer weg (zonder verbinding werd dit niet gezet). */
  { const dag = String(model.nu || h.t || '').slice(0, 10); if (/^\d{4}-\d{2}-\d{2}$/.test(dag)) model.instellingen.opruimen = { tot: dag }; }
  return { status: 'ok' };
}
function pasToe(model, h) {
  const regel = eigen(HANDELINGEN, h.actie);
  if (!regel || (regel.soort && regel.soort !== h.soort)) return { status: 'vervallen', reden: 'onbekend' };
  /* De regel in Archief en de gedane kopie van een herhalende (bij: de herhalende, voorKlaar: zijn afvinkmoment vóór dit
     afvinken): is hij intussen ergens anders afgevinkt (klaar veranderd), dan niet nog eens. Een met de hand
     verschoven datum telt niet als gedaan. */
  if (h.bij && typeof h.voorKlaar === 'string') { const r = model.items.get(h.bij); if (r && r.herhaal && (r.klaar || '') !== h.voorKlaar) return { status: 'al', reden: 'al-gedaan' }; }
  return pasToeIn(model, h, regel, verzOud(model, h.soort));
}
function pasToeIn(model, h, regel, verz) {
  if (!regel.bestaand) return regel.doe(model, h, verz);
  const r = verz && verz.get(h.id);
  return r ? regel.doe(model, h, verz, r) : VERVALLEN;
}
/* Wereldtijd (UTC) van een handeling: tu, of '' (een oudere app stuurt hem niet). Alleen om te vergelijken. */
function handelingTijd(h) { return TIJDSTIP.test(String(h.tu || '')) ? String(h.tu) : ''; }
function handelNieuw(model, h, verz) {
  if (!verz) return { status: 'vervallen', reden: 'onbekend' };
  const v = h.velden || {};
  const zelfde = verz.get(h.id) || (isGedaan(v) ? null : zoekOpNaam(verz, v.naam));
  if (zelfde && zelfde.id === h.id) return { status: 'al' };
  /* Een map of lijst met een naam die al bestaat (twee apparaten maakten offline "Werk"): niet samenvoegen, want dan
     blijft het tweede bestand (of de items van de tweede lijst) los staan; de tweede heet "Werk 2". */
  if (zelfde && (h.soort === 'map' || h.soort === 'lijst')) {
    let i = 2;
    while (zoekOpNaam(verz, v.naam + ' ' + i) && i < 1000) i++;
    try { verz.set(h.id, recordUitJson(h.soort, h.id, Object.assign({}, v, { naam: v.naam + ' ' + i }))); } catch (e) { return { status: 'vervallen', reden: 'ongeldig' }; }
    return { status: 'ok' };
  }
  /* Twee apparaten maakten hetzelfde item aan (zelfde naam): samenvoegen. */
  if (zelfde) return { status: 'samengevoegd', id: zelfde.id };
  try { verz.set(h.id, recordUitJson(h.soort, h.id, Object.assign({}, v))); } catch (e) { return { status: 'vervallen', reden: 'ongeldig' }; }
  return { status: 'ok' };
}
/* Ongedaan maken van verwijderen: hetzelfde record met dezelfde id terug. */
/* Een map waarvan de naam intussen bezet is, komt terug als één geheel met een nummer erachter ("Huis 2"): anders bleef zijn bestand los in de OneDrive-map staan, zonder map in de app. */
function handelTerug(model, h, verz) {
  if (!verz || !h.record) return { status: 'vervallen', reden: 'onbekend' };
  if (verz.has(h.id)) return { status: 'al' };
  let rec = h.record, hernoemd = '';
  if (!isGedaan(rec) && zoekOpNaam(verz, rec.naam)) {
    if (h.soort !== 'map') return { status: 'vervallen', reden: 'naam-bezet' };
    hernoemd = vrijNummer(verz, rec.naam);
    rec = Object.assign({}, rec, { naam: hernoemd });
  }
  try { verz.set(h.id, recordUitJson(h.soort, h.id, rec)); } catch (e) { return { status: 'vervallen', reden: 'ongeldig' }; }
  return hernoemd ? { status: 'ok', hernoemd } : { status: 'ok' };
}
function vrijNummer(verz, naam) {
  for (let n = 2; ; n++) { const x = naam + ' ' + n; if (!zoekOpNaam(verz, x)) return x; }
}
/* Ontvangen: het item met dezelfde id. Staat hij er al (een eerdere poging), dan niets. Een open item met dezelfde
   naam: vervalt (dan blijft hij in de bron; de ronde schrapt het vertrek). Een lijst die hier niet bestaat: geen lijst. */
function handelOntvang(model, h, verz) {
  if ((h.soort !== 'item' && h.soort !== 'archief') || !verz || !h.record || typeof h.record !== 'object' || Array.isArray(h.record)) return { status: 'vervallen', reden: 'onbekend' };
  if (verz.has(h.id)) return { status: 'al' };
  const rec = Object.assign({}, h.record);
  if (h.soort === 'item' && !isGedaan(rec) && zoekOpNaam(verz, rec.naam)) return { status: 'vervallen', reden: 'naam-bezet' };
  if (rec.lijst && !model.lijsten.has(rec.lijst)) delete rec.lijst;
  const t = handelingTijd(h);
  if (t) rec.ontv = t; else delete rec.ontv;
  try { verz.set(h.id, recordUitJson(h.soort, h.id, rec)); } catch (e) { return { status: 'vervallen', reden: 'ongeldig' }; }
  return { status: 'ok' };
}
/* Vertrekken: weg, tenzij hij hier intussen later opnieuw is ontvangen (een ander apparaat zette hem terug). */
function handelVertrek(model, h, verz) {
  if ((h.soort !== 'item' && h.soort !== 'archief') || !verz) return { status: 'vervallen', reden: 'onbekend' };
  const r = verz.get(h.id);
  if (!r) return { status: 'al' };
  const t = handelingTijd(h);
  if (r.ontv && t && r.ontv > t) return { status: 'vervallen', reden: 'later-ontvangen' };
  /* Intussen elders gewijzigd: wat anders is dan de stand waarmee dit apparaat verplaatste, gaat als
     zet mee naar het doel (oud = die stand), zodat het daar gewoon wordt doorgevoerd, of als botsing gemeld. */
  const na = [];
  if (h.soort === 'item' && h.basis && typeof h.basis === 'object' && typeof h.naar === 'string') {
    const nu = recordNaarJson('item', r);
    for (const veld of VELDEN.item) {
      if (veld === 'ontv' || veld === 'op' || veld === 'opu' || veld === 'lijst') continue;
      const a = h.basis[veld] || '', b = nu[veld] || '';
      if (a !== b) na.push({ actie: 'zet', soort: 'item', b: h.naar, id: h.id, veld, oud: a, nieuw: b });
    }
  }
  verz.delete(h.id);
  return na.length ? { status: 'ok', na } : { status: 'ok' };
}
/* Dezelfde id in meer bestanden (een verplaatsing die halverwege bleef steken): welke weg moeten. Wint de nieuwste
   ontv; zonder verschil (bv. geen van beide ontv) niets doen: liever dubbel dan kwijt. modellen: [[b, model], …]. */
function dubbeleIds(modellenLijst) {
  const per = new Map();
  for (const [b, m] of modellenLijst) for (const r of m.items.values()) { if (!per.has(r.id)) per.set(r.id, []); per.get(r.id).push([b, r.ontv || '']); }
  const weg = [];
  for (const [id, waar] of per) {
    if (waar.length < 2) continue;
    const max = waar.reduce((x, y) => (y[1] > x ? y[1] : x), '');
    const winnaars = waar.filter((w) => w[1] === max);
    if (winnaars.length !== 1) continue;
    for (const [b] of waar) if (b !== winnaars[0][0]) weg.push({ b, id, naar: winnaars[0][0] });
  }
  return weg;
}
function handelWeg(model, h, verz) {
  if (!verz) return { status: 'vervallen', reden: 'onbekend' };
  if (!verz.has(h.id)) return { status: 'al' };
  verz.delete(h.id);
  return { status: 'ok' };
}
function handelZet(model, h, verz, r) {
  if (h.veld === 'naam') return zetNaam(verz, h, r);
  const spec = eigen(SCHEMA, h.soort) && eigen(SCHEMA[h.soort], h.veld);
  if (!spec || !spec.zet) return { status: 'vervallen', reden: 'onbekend' };
  /* Alleen tekst, en geldig volgens het schema: iets anders maakt het bestand onleesbaar. */
  if (h.nieuw !== undefined && !isTekst(h.nieuw)) return { status: 'vervallen', reden: 'ongeldig' };
  if (spec.geldig && !spec.geldig(h.nieuw || '')) return { status: 'vervallen', reden: 'ongeldig' };
  const cur = r[h.veld] || '';
  const oud = h.oud || '', nieuw = h.nieuw || '';
  /* Alleen velden met een botsingsregel (geen stille of technische velden zoals klaar en archief). */
  const t = eigen(SCHEMA[h.soort], 'gew') && !spec.samen ? handelingTijd(h) : '';
  const zet = () => { r[h.veld] = nieuw; gewZet(r, h.veld, t); };
  if (cur === nieuw) { gewZet(r, h.veld, t); return { status: 'al' }; }
  if (cur === oud) { zet(); return { status: 'ok' }; }
  /* Technische velden (gedaan, dag van de maand): geen
     botsingsmelding; bij twee datums wint stil de nieuwste. */
  /* Het tijdstip van iets gedaans wijzigen (Gedaan) terwijl het intussen weer open is: niet stil opnieuw gedaan maken. */
  if (h.veld === 'klaar' && oud !== '' && nieuw !== '' && cur === '') return { status: 'vervallen', reden: 'heropend' };
  if (spec.samen === 'nieuwste' || spec.samen === 'stil') {
    if (spec.samen === 'nieuwste' && cur !== '' && nieuw !== '' && cur > nieuw) return { status: 'al' };
    zet();
    return { status: 'ok' };
  }
  /* Beide gewijzigd: de wijziging die echt het laatst is gedaan wint. Zonder tijden (oud item, oudere app): deze wijziging wint, met een botsingsmelding. */
  const g = gewLees(r).get(h.veld);
  if (t && g && t < g) return { status: 'vervallen', reden: 'later-gewijzigd', vorige: cur };
  zet();
  return { status: 'botsing', vorige: cur };
}
function zetNaam(verz, h, r) {
  const nieuw = schoonTekst(h.nieuw || '');
  if (!nieuw) return { status: 'vervallen', reden: 'ongeldig' };
  if (r.naam === nieuw) return { status: 'al' };
  if (!isGedaan(r) && zoekOpNaam(verz, nieuw, r.id)) return { status: 'vervallen', reden: 'naam-bezet' };
  const vorige = r.naam, t = eigen(SCHEMA[h.soort], 'gew') ? handelingTijd(h) : '';
  if (vorige !== (h.oud || '')) { const g = gewLees(r).get('naam'); if (t && g && t < g) return { status: 'vervallen', reden: 'later-gewijzigd', vorige }; }
  r.naam = nieuw;
  gewZet(r, 'naam', t);
  return vorige === (h.oud || '') ? { status: 'ok' } : { status: 'botsing', vorige };
}
function handelVolgorde(model, h, verz) {
  if (!Array.isArray(h.volgorde) || !h.volgorde.every(isTekst)) return { status: 'vervallen', reden: 'ongeldig' };
  const nu = Array.from(verz.keys());
  const nieuw = h.volgorde.filter((id, i) => verz.has(id) && h.volgorde.indexOf(id) === i);
  for (const id of nu) if (nieuw.indexOf(id) === -1) nieuw.push(id);
  if (nieuw.join() === nu.join()) return { status: 'al' };
  const rij = nieuw.map((id) => verz.get(id));
  verz.clear();
  for (const r of rij) verz.set(r.id, r);
  return { status: 'ok' };
}
/* Een regel in het logboek Archief; dezelfde id twee keer = één keer. */
function handelLog(model, h, verz) {
  if (verz.has(h.id)) return { status: 'al' };
  const v = { naam: h.naam, tijd: h.tijd };
  for (const k of ['datum', 'herhaal', 'notitie', 'lijst', 'link', 'wat']) if (typeof h[k] === 'string' && h[k]) v[k] = h[k];
  try { verz.set(h.id, recordUitJson(h.soort, h.id, v)); } catch (e) { return { status: 'vervallen', reden: 'ongeldig' }; }
  return { status: 'ok' };
}
/* Archiveren: een gedane actie naar Archief, met datum, herhaling (herhaalde: hoe een gedaan item herhaalde; anders
   die van de herhalende als het een gedane kopie is), notitie en lijst. De id volgt uit die van de actie ("g" + id): twee apparaten die hetzelfde archiveren,
   maken dezelfde regel (de tweede is "al"). */
function archiefId(id) { return 'g' + id; }
/* Velden die in h staan, worden gezet; niet genoemd = blijft. Tegelijk gewijzigd: de wijziging die echt
   het laatst is gedaan wint (wereldtijd van de handeling tegen "gewijzigd" van de regel, ook in wereldtijd), niet wie
   het laatst synchroniseert. */
function handelLogZet(model, h, verz, r) {
  if (h.soort !== 'archief') return { status: 'vervallen', reden: 'onbekend' };
  const t = handelingTijd(h);
  if (t && r.gewijzigd && t < r.gewijzigd) return { status: 'vervallen', reden: 'later-gewijzigd' };
  const o = recordNaarJson(h.soort, r);
  let anders = false;
  /* Naam, tijd, de notitie, de lijst en de link; een lege notitie, lijst of link haalt hem weg, een lege naam of
     tijd mag niet; een link alleen als veilige https-link. */
  for (const k of ['naam', 'tijd', 'notitie', 'lijst', 'link']) {
    if (h[k] === undefined) continue;
    if (!isTekst(h[k])) return { status: 'vervallen', reden: 'ongeldig' };
    if (k === 'tijd' && !TIJDSTIP.test(h[k])) return { status: 'vervallen', reden: 'ongeldig' };
    if (k === 'lijst' && !ALS_ID(h[k])) return { status: 'vervallen', reden: 'ongeldig' };
    if (k === 'link' && h[k] !== '' && veiligeLink(h[k]) !== h[k]) return { status: 'vervallen', reden: 'ongeldig' };
    const v = k === 'naam' ? schoonTekst(h[k]) : k === 'notitie' ? schoonNotitie(h[k]) : h[k];
    if (v === '' && (k === 'naam' || k === 'tijd')) return { status: 'vervallen', reden: 'ongeldig' };
    if ((o[k] || '') === v) continue;
    anders = true;
    if (v === '') delete o[k]; else o[k] = v;
  }
  if (!anders) return { status: 'al' };
  if (t) o.gewijzigd = t;
  try { verz.set(h.id, recordUitJson(h.soort, h.id, o)); } catch (e) { return { status: 'vervallen', reden: 'ongeldig' }; }
  return { status: 'ok' };
}
function handelInstelling(model, h) {
  const inst0 = eigen(INSTELLINGEN, h.naam);
  const spec = inst0 && eigen(inst0.velden, h.veld);
  if (!spec || !spec.zet || !isTekst(h.nieuw) || !spec.geldig(h.nieuw)) return { status: 'vervallen', reden: 'ongeldig' };
  const inst = model.instellingen[h.naam] || (model.instellingen[h.naam] = {});
  if (inst[h.veld] === h.nieuw) return { status: 'al' };
  inst[h.veld] = h.nieuw;
  return { status: 'ok' };
}
/* Alle id's in een handeling, via de vervangingen (samengevoegd) die eerder in
   dezelfde reeks ontstonden. */
function vervangIds(h, alias) {
  if (!alias.size) return h;
  const a = (id) => (typeof id === 'string' && alias.has(id) ? alias.get(id) : id);
  const regel = eigen(HANDELINGEN, h.actie);
  const n = Object.assign({}, h);
  for (const veld of regel ? regel.ids : ['id']) {
    if (Array.isArray(h[veld])) n[veld] = h[veld].map(a);
    else if (veld in h) n[veld] = a(h[veld]);
  }
  return n;
}
/* Een reeks handelingen toepassen. Geeft de resultaten en de vervangingen:
   een id die samenviel met een bestaande (bv. twee keer dezelfde actie offline). */
function pasAllesToe(model, reeks) {
  const alias = new Map();
  const resultaten = reeks.map((h0) => {
    const h = vervangIds(h0, alias);
    /* Een handeling met een onverwachte vorm vervalt; de rest gaat door. */
    let res;
    try { res = pasToe(model, h); } catch (e) { res = { status: 'vervallen', reden: 'ongeldig' }; }
    if (res.status === 'samengevoegd') { const regel = eigen(HANDELINGEN, h.actie); alias.set(regel && regel.nieuweId ? regel.nieuweId(h) : h.id, res.id); }
    return Object.assign({ h }, res);
  });
  return { resultaten, alias };
}
/* Opruimen: gedane acties zonder herhaling na de ingestelde tijd (standaard 3 maanden). Archief niet
   op tijd: alleen op aantal (instelling archief, logBeperken). */
function opruimen(model, nu) {
  const vandaag = datumTekst(nu);
  /* Niet op de dag van een teruggezette backup. */
  const pauze = model.instellingen.opruimen && model.instellingen.opruimen.tot;
  if (pauze && vandaag <= pauze) return 0;
  let n = 0;
  const ag = gedaanGrens(model, nu), archief = !!model.archief && archiefBewaren(model) > 0;
  for (const r of Array.from(model.items.values())) {
    if (!(isGedaan(r) && r.klaar.slice(0, 10) < ag) || r.volg === '1') continue; // wat je volgt blijft in Gedaan tot je het uitzet
    /* Na de bewaartijd naar Archief, zoals de archiefknop; Archief uit: alleen weg. */
    if (archief && !model.archief.has(archiefId(r.id))) { try { model.archief.set(archiefId(r.id), recordUitJson('archief', archiefId(r.id), archiefVelden(model, r))); } catch (e) { /* liever niets dan half */ } }
    model.items.delete(r.id); n++;
  }
  /* Tijden in gew ouder dan GEW_DAGEN: weg (alleen nodig zolang een ander apparaat nog iets kan sturen). */
  const gg = new Date(nu.getTime() - GEW_DAGEN * 864e5).toISOString().slice(0, 16); // wereldtijd, zoals tu
  for (const r of model.items.values()) {
    if (!r.gew) continue;
    const m = gewLees(r); let weg = false;
    for (const [k, t] of Array.from(m)) if (t < gg) { m.delete(k); weg = true; }
    if (weg) { gewSchrijf(r, m); n++; }
  }
  /* Archief niet op tijd; het aantal begrenst logBeperken (instelling archief, standaard 500). */
  return n;
}
/* Gedane acties (groep Gedaan in Lijsten) gaan weg na de ingestelde tijd (1 week t/m 1 jaar, standaard
   3 maanden). Archief zelf ruimt de app niet op (alleen op aantal). */
function gedaanBewaren(model) {
  return instelling(model, 'gedaan', 'bewaren');
}
/* Terugzetten kan tot het begin van de week (maandag) of de maand waarin de termijn begint: 1 week op
   "ma 7 dec" = vanaf "ma 30 nov", 1 maand = vanaf "1 nov", 3 maanden = vanaf "1 sep", 1 jaar = vanaf "1 dec" vorig jaar. */
function gedaanGrens(model, nu, b) {
  const t = BEWAREN[b || gedaanBewaren(model)] || BEWAREN[INSTELLINGEN.gedaan.velden.bewaren.standaard];
  if (t.w) { const d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - 7 * t.w); return datumTekst(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7)); }
  return datumTekst(new Date(nu.getFullYear(), nu.getMonth() - t.m, 1));
}
/* Bestanden (ontwerp §3): doen.json (b = '') en per map doen_<id>.json (b = de id van de map). Elke handeling
   zegt in b voor welk bestand hij is (zonder b: doen.json). */
const BESTAND = 'doen.json';
function bestandsnaam(b) { return b ? 'doen_' + b + '.json' : BESTAND; }
const Overzet = (() => {
const OVER_SK = Synckern, OVER_OUD = Date.UTC(2020, 0, 1), OVER_P = 'omzet', OVER_LINK = 'link.oud1', OVER_MAX_ID = 12;
const OVER_ZONDER_CONTEXT = '000', OVER_ZONDER_MAP = '00000'; // Context?, en de Lijst? van de Map? daarvan (C4)
/* Per soort de velden die blijven zoals ze zijn; de andere staan bij recordVelden, of vervallen (OVER_WEG). */
const OVER_GELIJK = { map: ['naam', 'notitie', 'kleur', 'prio', 'tags'], lijst: ['naam', 'notitie', 'prio', 'tags'],
  item: ['naam', 'notitie', 'datum', 'herhaalNa', 'maanddag', 'vast', 'prio', 'inbox', 'uitgesteld', 'volg'], archief: ['naam', 'notitie', 'datum'] };
/* Een tijd uit de oude gegevens als getal; een plaatselijke tijd telt als wereldtijd (BW5). 0: er is er geen. */
function overTijd(t) { const n = typeof t === 'string' && t.length === 16 ? Date.parse(t + ':00Z') : NaN; return Number.isFinite(n) && n > 0 ? n : 0; }
/* Elk kenmerk één keer (BW6): geeft het kenmerk zelf, of het eerste dat vrij is, en onthoudt het. */
function overVrij(bezet, id) {
  const basis = id[0] === '0' ? ('a' + id).slice(0, OVER_MAX_ID) : id;
  let vrij = basis;
  for (let n = 2; bezet.has(vrij); n++) vrij = basis.slice(0, OVER_MAX_ID - String(n).length) + n;
  bezet.add(vrij);
  return vrij;
}
/* Alle records van een soort in een model, op kenmerk: zo hangt niets af van de volgorde in het bestand. */
function overRij(verz) { return Array.from(verz.values()).sort((a, b) => (a.id < b.id ? -1 : 1)); }
/* De velden van één oud record als [veld, waarde, tijd]. t(veld) is de tijd van dat veld (0: die van het record). */
function recordVelden(soort, r, w) {
  const uit = [], t = soort === 'item' ? overGew(r) : () => 0;
  const zet = (veld, waarde, tijd) => { if (waarde) uit.push([veld, waarde, tijd]); };
  zet('soort', soort === 'archief' ? 'item' : soort, 0);
  for (const veld of OVER_GELIJK[soort]) zet(veld, r[veld], t(veld));
  zet(OVER_LINK, r.link, t('link'));
  if (soort === 'map') zet('context', OVER_ZONDER_CONTEXT, 0);
  if (soort === 'lijst') zet('map', w.map, 0);
  if (soort === 'map' || soort === 'lijst') {
    if (r.fav) { zet('fav', '1', 0); zet('volgorde', (w.map || OVER_ZONDER_CONTEXT) + ' ' + r.fav, 0); }
    return uit;
  }
  zet('lijst', w.lijst, t('lijst'));
  if (soort === 'archief') {
    zet('aard', r.wat, 0); zet('klaar', r.tijd, overTijd(r.tijd)); zet('herhaalde', r.herhaal, 0);
    return uit;
  }
  zet('aard', r.soort, t('soort'));
  zet('gemaakt', r.op, 0);
  zet('van', w.van, t('van'));
  zet('herhaal', r.herhaal, t('herhaal'));
  zet('herhaalde', w.herhaalde, 0);
  zet('klaar', w.klaar, overTijd(r.klaar));
  return uit;
}
function overGew(r) { const m = gewLees(r); return (veld) => overTijd(m.get(veld)); }
/* Het laatste vinkje van een herhalende actie: alleen als hij ook in de nieuwe regels herhaalt (E1, BW4). */
function overHerhaalt(r) {
  const past = eigen(HERHAAL_BIJ, periodeSoort(r.datum || '') || '');
  return r.soort !== 'notitie' && !!past && past.indexOf(r.herhaal) !== -1;
}
/* De keuze: { centraal, mappen, moment } (BW1). Geeft { records, verslag }. */
function overzet(keuze) {
  const { centraal, mappen, moment } = keuze || {};
  if (!centraal || !(mappen instanceof Map) || !OVER_SK.hlcGeldig(moment)) throw new Error('overzet: vraagt { centraal, mappen, moment }');
  const telling = { mappen: 0, lijsten: 0, open: 0, gedaan: 0, archief: 0, gekoppeld: 0, dubbel: 0 };
  const verslag = { aantal: telling, hernoemd: [], niet: [], mist: [] }, bezet = new Set(), records = [];
  const niet = (b, soort, id, veld, reden) => { verslag.niet.push({ b, soort, id, veld, reden }); };
  /* De mappen: die van doen.json, en een mapbestand zonder map uit zijn eigen kop (BW8). */
  const mapRijen = overRij(centraal.mappen), bestanden = Array.from(mappen.keys()).sort();
  for (const m of mapRijen) if (!mappen.has(m.id)) verslag.mist.push(m.id);
  for (const b of bestanden) {
    const kop = mappen.get(b).map;
    if (centraal.mappen.has(b)) continue;
    niet(b, 'map', b, '', kop ? 'uit-kop' : 'geen-map');
    if (kop) mapRijen.push({ id: b, naam: kop.naam, extra: {} });
  }
  const delen = [['', centraal]].concat(bestanden.map((b) => [b, mappen.get(b)]));
  /* Eerst elk kenmerk zijn plek, dan pas de records: een verwijzing kan naar iets wijzen dat later komt. */
  const nieuw = { map: new Map(), lijst: new Map(), item: new Map(), archief: new Map() }, sleutel = (b, id) => b + '/' + id;
  const plaats = (soort, b, id) => {
    const vrij = overVrij(bezet, id);
    nieuw[soort].set(sleutel(b, id), vrij);
    if (vrij !== id) verslag.hernoemd.push({ b, soort, id, naar: vrij });
  };
  const dubbel = new Set(dubbeleIds(delen).map((d) => sleutel(d.b, d.id))), rijen = [];
  for (const m of mapRijen) { plaats('map', '', m.id); rijen.push(['map', '', m]); }
  for (const [b, model] of delen) for (const l of overRij(model.lijsten)) { plaats('lijst', b, l.id); rijen.push(['lijst', b, l]); }
  const ergens = new Map(); // een item op kenmerk, voor een verwijzing uit een ander bestand
  for (const [b, model] of delen) {
    for (const r of overRij(model.items)) {
      if (dubbel.has(sleutel(b, r.id))) { telling.dubbel++; continue; }
      plaats('item', b, r.id); rijen.push(['item', b, r]);
      if (!ergens.has(r.id)) ergens.set(r.id, sleutel(b, r.id));
    }
  }
  for (const [b, model] of delen) {
    const gekoppeld = new Set();
    for (const r of model.items.values()) if (r.archief && isGedaan(r) && !dubbel.has(sleutel(b, r.id))) gekoppeld.add(r.archief);
    for (const r of overRij(model.archief)) {
      if (gekoppeld.has(r.id)) { telling.gekoppeld++; continue; }
      plaats('archief', b, r.id); rijen.push(['archief', b, r]);
    }
  }
  const bestand = new Map(delen);
  for (const [soort, b, r] of rijen) {
    const model = bestand.get(b), map = nieuw.map.get(sleutel('', b)) || '', w = {};
    if (soort === 'lijst') w.map = map || '0' + OVER_ZONDER_CONTEXT;
    if (soort === 'item' || soort === 'archief') w.lijst = nieuw.lijst.get(sleutel(b, r.lijst)) || (map ? '0' + map : OVER_ZONDER_MAP);
    if (soort === 'item') {
      const bron = r.van ? model.items.get(r.van) : null, naar = nieuw.item.get(sleutel(b, r.van)) || nieuw.item.get(ergens.get(r.van));
      w.van = naar || r.van;
      w.klaar = r.klaar && r.herhaal && !overHerhaalt(r) ? '' : r.klaar;
      w.herhaalde = isGedaan(r) && bron ? bron.herhaal : '';
    }
    /* De tijd van het record, voor elk veld zonder eigen tijd. */
    const basis = (soort === 'archief' ? overTijd(r.tijd) : soort === 'item' ? overTijd(r.opu) || overTijd(r.op) : 0) || OVER_OUD;
    const ruw = { id: nieuw[soort].get(sleutel(soort === 'map' ? '' : b, r.id)), v: {} }, tekst = {};
    for (const [veld, waarde, tijd] of recordVelden(soort, r, w).sort((x, y) => (x[0] < y[0] ? -1 : 1))) {
      if (!OVER_SK.waardeGeldig(veld, waarde)) { niet(b, soort, r.id, veld, 'waarde'); continue; }
      const drie = [waarde, Math.min(tijd || basis, moment), OVER_P];
      if (OVER_SK.isTekstveld(veld)) tekst[veld] = { o: [drie], g: [] }; else ruw.v[veld] = drie;
    }
    if (Object.keys(tekst).length) ruw.t = tekst;
    for (const veld of Object.keys(r.extra || {})) niet(b, soort, r.id, veld, 'onbekend');
    const u = OVER_SK.recordMaak(ruw);
    if (!u.record) { niet(b, soort, r.id, '', u.reden); continue; }
    records.push(u.record);
    if (soort === 'map') telling.mappen++; else if (soort === 'lijst') telling.lijsten++; else if (soort === 'archief') telling.archief++;
    else if (isGedaan(r)) telling.gedaan++; else telling.open++;
  }
  /* Wat de app zelf al niet kon lezen, en onbekende delen van een bestand. Het deel verwerkt is boekhouding van de oude sync: vervalt. */
  for (const [b, model] of delen) {
    for (const x of model.kapot || []) niet(b, OUD_DEEL[x.deel], x.id, '', 'kapot');
    for (const deel of Object.keys(model.extra || {})) if (deel !== 'verwerkt') niet(b, '', '', deel, 'onbekend');
  }
  return { records: records.sort((x, y) => (x.id < y.id ? -1 : 1)), verslag };
}
/* Heen en terug vergelijken (BX6): oud en nieuw zijn elk { centraal, mappen }, nieuw zoals de lezer (Teruglezen) het geeft; verslag is
   dat van overzet. Geeft { verschil, aantal }. */
const OVER_VERGELIJK = { map: ['naam', 'notitie', 'link', 'kleur', 'fav', 'prio', 'tags'], lijst: ['naam', 'notitie', 'link', 'fav', 'prio', 'tags'],
  item: ['naam', 'notitie', 'link', 'datum', 'herhaal', 'herhaalNa', 'maanddag', 'vast', 'prio', 'inbox', 'uitgesteld', 'volg', 'op'],
  archief: ['naam', 'notitie', 'link', 'datum'] };
function vergelijk(oud, nieuw, verslag) {
  const verschil = [], naar = new Map(verslag.hernoemd.map((x) => [x.soort + ':' + x.b + '/' + x.id, x.naar])), gezien = new Set();
  const wordt = (soort, b, id) => naar.get(soort + ':' + b + '/' + id) || id, delen = [['', oud.centraal]].concat(Array.from(oud.mappen));
  const dubbel = new Set(dubbeleIds(delen).map((d) => d.b + '/' + d.id));
  const kijk = (b, soort, r, deel, eigenVelden) => {
    const id = wordt(soort, b, r.id), model = b ? nieuw.mappen.get(wordt('map', '', b)) : nieuw.centraal, n = model && model[deel].get(id);
    if (!n) { verschil.push({ b, soort, id: r.id, veld: 'mist' }); return; }
    gezien.add(id);
    for (const veld of OVER_VERGELIJK[soort]) if ((r[veld] || '') !== (n[veld] || '')) verschil.push({ b, soort, id: r.id, veld });
    for (const veld of Object.keys(eigenVelden)) if ((eigenVelden[veld] || '') !== (n[veld] || '')) verschil.push({ b, soort, id: r.id, veld });
  };
  for (const m of oud.centraal.mappen.values()) kijk('', 'map', m, 'mappen', {});
  for (const [b, model] of delen) {
    const lijst = (r) => (r.lijst && model.lijsten.has(r.lijst) ? wordt('lijst', b, r.lijst) : ''), gekoppeld = new Set();
    for (const l of model.lijsten.values()) kijk(b, 'lijst', l, 'lijsten', {});
    for (const r of model.items.values()) {
      if (dubbel.has(b + '/' + r.id)) continue;
      if (isGedaan(r) && r.archief) gekoppeld.add(r.archief);
      const zelfde = model.items.has(r.van) && !dubbel.has(b + '/' + r.van) ? b : null;
      const elders = delen.map((d) => d[0]).sort().find((c) => (c ? oud.mappen.get(c) : oud.centraal).items.has(r.van) && !dubbel.has(c + '/' + r.van));
      const bron = zelfde === null ? elders : zelfde;
      kijk(b, 'item', r, 'items', { soort: r.soort, lijst: lijst(r), van: r.van && (bron === undefined ? r.van : wordt('item', bron, r.van)),
        klaar: r.herhaal && !overHerhaalt(r) ? '' : r.klaar });
    }
    for (const r of model.archief.values()) {
      if (!gekoppeld.has(r.id)) kijk(b, 'archief', r, 'items', { soort: r.wat, klaar: r.tijd, herhaalde: r.herhaal, lijst: lijst(r) });
    }
  }
  for (const [b, model] of [['', nieuw.centraal]].concat(Array.from(nieuw.mappen))) {
    for (const deel of ['mappen', 'lijsten', 'items']) {
      for (const id of model[deel].keys()) if (!gezien.has(id)) verschil.push({ b, soort: OUD_DEEL[deel], id, veld: 'extra' });
    }
  }
  return { verschil, aantal: gezien.size };
}
return Object.freeze({ overzet, vergelijk, recordVelden, herhaalt: overHerhaalt });
})();
