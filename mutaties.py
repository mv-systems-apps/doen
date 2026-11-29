"""Mutatieloop over doen-tests.cjs: sloopt de kern op bekende plekken en laat zien
welke controles rood worden. Faalt (exitcode 1) als een mutatie niet meer aangrijpt
of door geen enkele controle wordt gevangen.   python3 mutaties.py"""
import subprocess, os, shutil, sys, tempfile
MUTATIES = [
  ("verwijderd artikel weer aanmaken", "  return r ? regel.doe(model, h, verz, r) : VERVALLEN;", "  return r ? regel.doe(model, h, verz, r) : { status: 'ok' };"),
  ("geen UTF-8-controle", "new TextDecoder('utf-8', { fatal: true })", "new TextDecoder('utf-8')"),
  ("nieuwer formaat toch lezen", "if (v > formaatGetal(FORMAAT)) return { ok: false, reden: 'nieuwer-formaat' };", ""),
  ("verkeerde opbouw stil overslaan", "    if (!isObject(deel)) throw new Error(k + ' is geen object');", "    if (!isObject(deel)) continue;"),
  ("dubbele naam niet samenvoegen", "const zelfde = verz.get(h.id) || (isAfgerond(v) ? null : zoekOpNaam(verz, v.naam));", "const zelfde = verz.get(h.id);"),
  ("melding met Sluiten verdwijnt vanzelf", "function sluitMelding(id, tekst, soort) { melding(", "function sluitMelding(id, tekst, soort) { setTimeout(() => meldingWeg(id), 9000); melding("),
  ("vervanging niet doorgeven", "    const h = vervangIds(h0, alias);", "    const h = h0;"),
  ("link: http toegestaan", "  if (u.protocol !== 'https:' || u.username || u.password) return null;", "  if (u.username || u.password) return null;"),
  ("herhalen slaat voorbije niet over", "  for (let i = 0; i < 1000 && voorbij(x); i++) x = verschuif(x, 1, herhaal, dagWens);", ""),
  ("te laat afgerond komt op vandaag", "periodeSoort(x) === 'dag' ? x <= vandaag :", "periodeSoort(x) === 'dag' ? x < vandaag :"),
  ("deze week t/m zondag vergeten", "  return g.eind <= zondag ? 'week' : 'later';", "  return g.eind <= vandaag ? 'week' : 'later';"),
  ("tag zoekt ook in de naam", "    return (naam, notitie) => tagsVan(notitie).some((g) => g.sleutel.indexOf(k) === 0);", "    return (naam, notitie) => tagsVan(notitie + ' ' + naam).some((g) => g.sleutel.indexOf(k) === 0);"),
  ("leeg bestand weer geldig", "  if (tekst.trim() === '') return { ok: false, reden: 'leeg' };", "  if (tekst.trim() === '') return { ok: true, model };"),
  ("pauze na terugzetten genegeerd", "  if (pauze && vandaag <= pauze) return 0;", ""),
  ("instelling: standaard bij ongeldige waarde kwijt", "  return isTekst(v) && spec.geldig(v) ? v : (spec.standaard || '');", "  return v || (spec.standaard || '');"),
  ("constructor-veld kwijt", "if (!Object.prototype.hasOwnProperty.call(o, k)) Object.defineProperty(", "if (!(k in o)) Object.defineProperty("),
  ("afgeronde acties: vaste termijn in plaats van de instelling", "  const ag = afgerondGrens(model, nu);", "  const ag = grens(92);"),
  ("Gedaan toch opgeruimd", "  /* Gedaan niet op tijd; het aantal begrenst logBeperken (instelling gedaan, standaard 500). */\n", "  for (const r of Array.from(model.gedaan.values())) if (r.tijd.slice(0, 10) < afgerondGrens(model, nu)) { model.gedaan.delete(r.id); n++; }\n"),
  ("maand vergeet de dag", "Math.min(dagWens || x.getDate(), laatste)", "Math.min(x.getDate(), laatste)"),
  ("K6: alle <woord> weg", ".replace(/<\\/?(?:a|abbr|", ".replace(/<\\/?(?:[a-z]+|abbr|"),
  ("losse < weer weg", "    .replace(/<!--(?:[^-]|-(?!->))*-->/g, ' ')", "    .replace(/<!--(?:[^-]|-(?!->))*-->/g, ' ').replace(/[<>]/g, '')"),
  ("onzichtbare tekens blijven", "\\u180E\\u200B-\\u200F", "\\u180E\\u200C"),
  ("alle backups weg", "return lijstB.filter((b) => !(b.d >= grensDag || (b.maand >= grensMaand && eersteVanMaand.has(b.n)))).map((b) => b.n);", "return lijstB.map((b) => b.n);"),
  ("link: schema wordt zoekopdracht", "  if (/^[a-z][a-z0-9+.-]*:\\/\\//i.test(t)) return veiligeLink(t);", ""),
  ("link: elke punt is een adres", "ADRES_EXTENSIE.test(host)", "/\\./.test(host)"),
  ("notitie: meer lege regels achter elkaar", "if (r || (uit.length && uit[uit.length - 1])) uit.push(r);", "if (r || uit.length) uit.push(r);"),
  ("notitie: lege regels aan het eind blijven", "  while (uit.length && !uit[uit.length - 1]) uit.pop();\n", ""),
  ("notitie: regels samengevoegd", "split('\\n').map(schoonTekst);", "split('\\u0000').map(schoonTekst);"),
  ("herhaaltekst: korte-maand-zin ook bij de 28e", "(dag > 28 ? ', in een kortere maand", "(dag > 27 ? ', in een kortere maand"),
  ("week 53 altijd geldig", "if (k === 'week' && !(+d.slice(6) >= 1 && weekVan(datumTekst(weekMaandag(d))) === d)) return '';", "if (k === 'week' && !(+d.slice(6) >= 1 && +d.slice(6) <= 53)) return '';"),
  ("weeknummer niet ISO (zondag)", "+ 3 - (x.getDay() + 6) % 7);", "+ 3 - x.getDay());"),
  ("week: grenzen een dag te kort", "m.getDate() + 6)) }; }", "m.getDate() + 5)) }; }"),
  ("actie in meer filters", "function inDoenFilter(d, filter, vandaag, herhaal) { return filter === 'alles' || (filter === 'herhaal' ? !!herhaal : doenBand(d, vandaag) === filter); }", "function inDoenFilter(d, filter, vandaag, herhaal) { return filter === 'alles' || (filter === 'herhaal' ? !!herhaal : filter !== 'ooit' || doenBand(d, vandaag) === filter); }"),
  ("herhaal toont alles", "(filter === 'herhaal' ? !!herhaal :", "(filter === 'herhaal' ? true :"),
  ("Nu tot en met zaterdag", "v.getDate() + (7 - v.getDay()) % 7));", "v.getDate() + (6 - v.getDay()) % 7));"),
  ("ster: elke waarde", "    ster: { type: 'tekst', zet: true, geldig: OOK_LEEG((v) => v === '1') }", "    ster: { type: 'tekst', zet: true }"),
  ("klok: oude meting telt altijd", "    if (!dag) return false;\n    const voor", "    if (dag) return false;\n    const voor"),
  ("zonder periode bij Nu", "  if (!periodeSoort(d)) return 'ooit';", "  if (!periodeSoort(d)) return 'nu';"),
  ("soortwissel week: maandag i.p.v. donderdag", "s === 'week' ? verschuif(periodeGrenzen(d).begin, 3, 'dag') : periodeGrenzen(d).begin;", "periodeGrenzen(d).begin;"),
  ("herhalen per maand bij een week", "week: ['week'], maand:", "week: ['week', 'maand'], maand:"),
  ("naar dag: altijd de eerste dag", "return g.begin <= vandaag && vandaag <= g.eind ? vandaag : g.begin;", "return g.begin;"),
  ("einde van de periode ontbreekt", "eind: datum ? periodeGrenzen(datum).eind : '',", "eind: '',"),
  ("zoeken: vooraf berekende vorm genegeerd bij wijziging", "(zoek !== undefined ? zoek : zoekVorm(naam)).indexOf(z) !== -1", "zoek.indexOf(z) !== -1"),
  ("gewijzigd: alleen tekstvergelijking (opruimen vergeten in meerDanWachtrij)", "const meerDanWachtrij = opgeruimd > 0 || rechtgezet > 0", "const meerDanWachtrij = rechtgezet > 0"),
  ("heen-en-weer: schrijven zonder wachtrij bij andere opmaak", "gewijzigd: opgeruimd > 0 || rechtgezet > 0 || (wachtrij.length > 0 && (tekst !== voor || !!gelezen.omgezet)) };", "gewijzigd: opgeruimd > 0 || rechtgezet > 0 || tekst !== voor };"),
  ("herhaaltekst: onthouden dag genegeerd", "const x = dagVan(d), dag = maanddag || x.getDate();", "const x = dagVan(d), dag = x.getDate();"),
  ("bewaren 6 maanden telt als een jaar", "'6m': 183,", "'6m': 365,"),
  ("Gedaan niet begrensd", "logBeperken(model.gedaan, gedaanBewaren(model))", "0"),
  ("kapot record niet teruggeschreven", "    for (const x of kapot) regels.push(", "    for (const x of []) regels.push("),
  ("kapot record maakt bestand weer onleesbaar", "      catch (e) {\n        if (id === '__proto__') throw e;", "      catch (e) {\n        throw e;"),
  ("3.1 afronden: dag van de maand vergeten", "    const md = wens && +volgende.slice(8, 10) !== wens ? String(wens) : '';\n    if (md !== (record.maanddag || ''))", "    const md = '';\n    if (md !== (record.maanddag || ''))"),
  ("3.1 afronden: Gedaan ook zonder id", "  if (gedaanId) hs.push({ actie: 'gedaan'", "  hs.push({ actie: 'gedaan'"),
  ("afronden: punaise en ster blijven", "    for (const veld of ['vast', 'ster']) if (record[veld]) hs.push(", "    for (const veld of []) if (record[veld]) hs.push("),
  ("logZet: oudere wijziging wint toch", "  if (t && r.gewijzigd && t < r.gewijzigd) return { status: 'vervallen', reden: 'later-gewijzigd' };", ""),
  ("logZet: gewijzigd niet bijgehouden", "  if (t) o.gewijzigd = t;", ""),
  ("afgerond: elke waarde", "klaar: { type: 'tekst', zet: true, samen: 'nieuwste', geldig: ALS_TIJD },", "klaar: { type: 'tekst', zet: true, samen: 'nieuwste' },"),
  ("soort: elke waarde", "    soort: { type: 'tekst', streng: true, zet: true, geldig: OOK_LEEG((v) => v === 'actie' || v === 'notitie') },", "    soort: { type: 'tekst', streng: true, zet: true, geldig: () => true },"),
  ("streng niet bij het lezen", "    if (schema[k].streng && r[k] && !schema[k].geldig(r[k])) fout(k + ' klopt niet');", ""),
  ("kleur: elke waarde", "geldig: OOK_LEEG((v) => KLEUREN.indexOf(v) !== -1) }", "geldig: () => true }"),
  ("lijsten op naam in plaats van in volgorde", "      const regels = Array.from(verz.values(), (r) =>", "      const regels = opNaam(verz).map((r) =>"),
  ("lijsten: dubbele id overschrijft", "      if (verz.has(id)) throw new Error('dubbele id');", ""),
  ("kapot element in een reeks kwijt", "x.deel === deel && (reeks || !verz.has(x.id))", "x.deel === deel && !verz.has(x.id)"),
  ("lege delen toch geschreven", "    if (WEG_ALS_LEEG.indexOf(deel) !== -1 && !verz.size && !kapot.length) continue; // leeg: weglaten", ""),
  ("context-kop niet gecontroleerd", "      if (!CONTEXT_KOP(deel)) throw new Error('context klopt niet');", ""),
  ("notities bij de acties", "opNaam(model.items).filter((r) => r.soort !== 'notitie')", "opNaam(model.items).filter(() => true)"),
  ("id niet uniek over contexten en lijsten", "  for (const deel of Object.keys(DEEL)) if (model[deel].has(id)) return true;", "  if (model.items.has(id) || model.gedaan.has(id)) return true;"),
  ("doel: b genegeerd", "function doelVan(h) { return h && isTekst(h.b) && h.b ? h.b : ''; }", "function doelVan(h) { return ''; }"),
  ("backups: alle bestanden door elkaar", "  const lijstB = [], patroon = backupPatroon(b || '');", "  const lijstB = [], patroon = /^doen_(?:[a-z0-9]+_)?backup_(\\d{4})(\\d{2})(\\d{2})\\.json$/;"),
  ("doel: elk pad toegestaan", "const GELDIG_DOEL = (b) => b === '' || ID_PATROON.test(b);", "const GELDIG_DOEL = () => true;"),
  ("contextbestand: centrale instellingen genegeerd", "  const bron = model.centraal || model.instellingen;", "  const bron = model.instellingen;"),
  ("contextbestand: leeg instellingen-deel", "  if (!(model.context && !inst.length)) delen.push(", "  if (true) delen.push("),
  ("notitie: onderaan altijd een extra regel", "  else { if (t && !t.endsWith('\\n')) vak.value = t + '\\n'; pos = vak.value.length; }", "  else { vak.value = t + '\\n'; pos = vak.value.length; }"),
  ("notitie: bovenaan cursor achteraan", "if (t && !t.startsWith('\\n')) vak.value = '\\n' + t; pos = 0; }", "if (t && !t.startsWith('\\n')) vak.value = '\\n' + t; pos = vak.value.length; }"),
  ("notitie: datum twee keer", "    if (eerste.trim() === dk.trim()) { if (eerste !== dk) vak.value = dk + t.slice(eerste.length); }\n    else {", "    if (false) { }\n    else {"),
  ("notitie: lege eerste regel niet hergebruikt", "      const rest = eerste === '' ? t.slice(1) : t;", "      const rest = t;"),
  ("notitie: geen input-event", "  vak.dispatchEvent(new Event('input', { bubbles: true }));\n  vak.scrollTop", "  vak.scrollTop"),
  ("stap 8: herhalend zonder kopie", "    if (kopieId) {", "    if (false) {"),
  ("stap 8: terugtikken kopie zet datum niet terug", "    if (herhalend.datum !== record.datum) hs.push(", "    if (false) hs.push("),
  ("stap 8: oudere kopie houdt van", "  if (record.van) hs.push({ actie: 'zet', soort: 'item', id: a.id, veld: 'van', oud: record.van, nieuw: '' });", ""),
  ("stap 8: afgeronde naam telt als bestaand", "isAfgerond(v) ? null : zoekOpNaam(", "false ? null : zoekOpNaam("),
  ("stap 8: volgorde vergeet de rest", "  for (const id of nu) if (nieuw.indexOf(id) === -1) nieuw.push(id);", ""),
  ("stap 8: notitieLijst geeft ook acties", "opNaam(model.items).filter((r) => r.soort === 'notitie')", "opNaam(model.items).filter(() => true)"),
  ("stap 8: notitie met verdwenen lijst houdt die", "lijst: r.lijst && model.lijsten.has(r.lijst) ? r.lijst : '', vast: r.vast === '1', ster: r.ster === '1', open: true", "lijst: r.lijst || '', vast: r.vast === '1', ster: r.ster === '1', open: true"),
  ("dubbele functienaam", "function handelingTijd(h) {", "function leegModel() {}\nfunction handelingTijd(h) {"),
]
hier = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(hier, 'doen.html'), encoding='utf-8').read()
map_ = tempfile.mkdtemp(prefix='doen-mut-'); shutil.copy(os.path.join(hier, 'sw-doen.js'), map_)
slecht = 0
for naam, van, naar in MUTATIES:
    if van not in t:
        print(f'{naam}: grijpt niet meer aan (tekst niet gevonden)'); slecht += 1; continue
    open(os.path.join(map_, 'doen.html'), 'w', encoding='utf-8').write(t.replace(van, naar, 1))
    r = subprocess.run(['node', os.path.join(hier, 'doen-tests.cjs')], env=dict(os.environ, APP=os.path.join(map_, 'doen.html')), capture_output=True, text=True)
    rood = [l.split(' — ')[0][6:] for l in r.stdout.splitlines() if l.startswith('FOUT ')]
    print(f"{naam}: {len(rood)} rood" + (' — ' + '; '.join(rood[:2]) if rood else ''))
    if not rood: slecht += 1
shutil.rmtree(map_)
sys.exit(1 if slecht else 0)
