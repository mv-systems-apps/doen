/* De bron van de nieuwe sync met OneDrive eronder (de module "Bron van de nieuwe sync" in doen.html, bronNet). Draaien:
     NODE_PATH=<map met fake-indexeddb> node bronnet-tests.cjs
   Omgeving: APP (een andere doen.html), ALLEEN (een deel van de naam), ZAAD (ander toeval), REEKSEN (meer reeksen).
   Twee apparaten (telefoon t en laptop l) met de echte kern, toestelopslag en het echte verkeer op de nagebootste OneDrive, met een klok
   die de test vooruit zet (tests/toestel-hulp.cjs). */
'use strict';
const { nepFout, controle, gelijk, klaar, wereld, toestel, vooruit, rust, zet, nieuwH, wereldVan, MIN, UUR, DAG, ZAAD, K0 } = require('./tests/toestel-hulp.cjs');
const REEKSEN = +process.env.REEKSEN || 6;
/* Een venster van een apparaat met een bron. eigen: de gewone gegevens van dit apparaat (null: geen). */
function venster(W, x, meer) {
  const o = x.omgeving, v = { x, zichtbaar: true, online: true, vers: 0, seintjes: 0, anders: [], meld: [], niet: [] };
  v.bron = x.K.bronMaak(Object.assign({ schil: Object.assign({}, o.schil, { schilVenster: (k) => { const u = o.schil.schilVenster(k); return Object.assign({}, u, { doe: (f) => { const g = v.voor; v.voor = null; if (g) g(); return u.doe(f); } }); } }), profiel: o.profiel, nu: o.nu, tijdstip: o.tijdstip, nieuwId: o.nieuwId, zichtbaar: () => v.zichtbaar, straks: (f, ms) => { x.wekker(f, ms); },
    eerste: async () => { v.vers++; const w = x.eigen === undefined ? wereldVan(x.tekst || beginTekst()) : x.eigen; return w ? x.K.Overzet.overzet(Object.assign({ moment: o.nu() }, w)).records : []; }, veranderd: (a) => v.anders.push(a.size), meld: (w) => v.meld.push(w), niet: (r) => v.niet.push(...r.map((d) => [d.soort, d.veld, d.reden].join('/'))),
    net: { haal: (p, i) => { v.vraagt = (v.vraagt || 0) + 1; if (v.stilNa && v.stilNa()) return new Promise(() => {}); return (x.uitval ? Promise.reject(new TypeError('netwerk')) : o.haal(p, i)); }, download: (a, g) => (x.uitval ? Promise.reject(new TypeError('netwerk')) : o.download(a, g)), loop: o.loop, wekker: x.wekker, online: () => v.online, mobiel: () => false, map: async () => { v.mapVraag = (v.mapVraag || 0) + 1; return v.geenMap ? { reden: v.geenMap } : { map: 'sync' }; }, sync: () => { v.seintjes++; const s = v.bron && v.bron.sync(); if (s && !s.compleet) v.half = true; } } }, meer));
  return v;
}
const beginTekst = () => [JSON.stringify({ versie: K0.FORMAAT, mappen: { map01: { naam: 'A' }, map02: { naam: 'B' } }, items: { los01: { naam: 'los' } } }),
  [['map01', JSON.stringify({ versie: K0.FORMAAT, map: { id: 'map01', naam: 'A' }, lijsten: [{ id: 'lst01', naam: 'L' }], items: { itm01: { naam: 'melk', lijst: 'lst01', notitie: '[ ] een\n[x] twee' }, wek01: { naam: 'vuilnis', datum: '2026-12-28', herhaal: 'week' } } })],
    ['map02', JSON.stringify({ versie: K0.FORMAAT, map: { id: 'map02', naam: 'B' }, items: { itm02: { naam: 'i2' }, af001: { naam: 'af', klaar: '2026-12-01T10:00' } } })]]];
const zicht = (v) => { const u = v.bron.modellen(), toon = (m) => Array.from(m.items.values()).map((r) => r.id + '=' + r.naam + (r.notitie ? '(' + r.notitie.replace(/\n/g, '/') + ')' : '') + (r.prio ? '!' + r.prio : '') + (r.klaar ? '*' : '') + (r.datum ? ' ' + r.datum : '')).sort().join(', '); return [['', u.centraal]].concat(Array.from(u.mappen).sort()).map(([b, m]) => b + ': ' + toon(m)).join(' | '); };
const ALLES = ': los01=los | map01: itm01=melk([ ] een/[x] twee), wek01=vuilnis 2026-12-28 | map02: af001=af*, itm02=i2';
const staat = (v) => { const s = v.bron.sync(); return (s.compleet ? 'compleet' : 'niet compleet') + ' wacht ' + s.wacht + (s.laatst ? '' : ' nooit') + [s.gestopt, s.stil, s.reden].map((x) => (x ? ' ' + x : '')).join(''); };
const puts = (W) => W.d.verzoeken.splice(0).filter((p) => p.startsWith('PUT')).length;
/* Twee apparaten, allebei open en compleet. */
async function twee(W) { const t = venster(W, toestel(W, 't')), l = venster(W, toestel(W, 'l')); await t.bron.open(); await vooruit(W, 5000); await l.bron.open(); await vooruit(W, 5000); return [t, l]; }

controle('beginnen en meedoen: het eerste apparaat zet zijn gegevens neer; het tweede krijgt die, ook als het zelf iets anders heeft of niets', async () => {
  const W = wereld(), t = venster(W, toestel(W, 't')), uit = [await t.bron.open(), staat(t)]; await vooruit(W, 5000); uit.push(staat(t), zicht(t) === ALLES);
  const lx = toestel(W, 'l'); lx.tekst = [JSON.stringify({ versie: K0.FORMAAT, items: { and01: { naam: 'iets anders' } } }), []]; const l = venster(W, lx); await l.bron.open(); await vooruit(W, 5000); uit.push(staat(l), zicht(l) === ALLES);
  const px = toestel(W, 'p'); px.eigen = null; const p = venster(W, px); await p.bron.open(); await vooruit(W, 5000); uit.push(staat(p), zicht(p) === ALLES, 'niet ' + [t, l, p].map((v) => v.niet.length).join(), 'gelezen ' + [t, l, p].map((v) => v.vers).join());
  return gelijk(uit.join('\n'), '\nniet compleet wacht 0 nooit\ncompleet wacht 0\ntrue\ncompleet wacht 0\ntrue\ncompleet wacht 0\ntrue\nniet 0,0,0\ngelezen 1,0,0');
});
controle('het begin gooit een fout: dat heet een fout van de app en komt in het logboek, ook als de fout zelf een reden noemt', async () => {
  const W = wereld(), x = toestel(W, 't'); Object.defineProperty(x, 'eigen', { get() { throw Object.assign(new Error('begin stuk'), { reden: 'onleesbaar' }); } });
  const t = venster(W, x), open = await t.bron.open(); await vooruit(W, 5000);
  return gelijk([open, t.bron.sync().reden, t.niet.length > 0].join(), ',fout,true');
});
controle('de map op OneDrive: tot hij bekend is geen verzoek en de reden erbij, daarna gaat het verder; hij wordt één keer gevraagd', async () => {
  const W = wereld(), t = venster(W, toestel(W, 't')), uit = []; t.geenMap = 'storing'; await t.bron.open(); await vooruit(W, 5000); uit.push(staat(t), 'verzoeken ' + W.d.verzoeken.length); t.geenMap = ''; await vooruit(W, MIN); uit.push(staat(t)); const n = t.mapVraag; t.bron.handelen([zet('', 'los01', 'naam', 'los', 'x')]); await vooruit(W, 10 * MIN); uit.push(staat(t), t.mapVraag - n);
  const lx = toestel(W, 'l'), l = venster(W, lx); lx.uitval = true; await l.bron.open(); await vooruit(W, 5 * MIN); uit.push(staat(l), 'gevraagd ' + l.mapVraag); lx.uitval = false; await vooruit(W, 6 * MIN); uit.push(staat(l), 'gevraagd ' + l.mapVraag);
  return gelijk(uit.join('\n'), 'niet compleet wacht 0 nooit storing\nverzoeken 0\ncompleet wacht 0\ncompleet wacht 0\n0\nniet compleet wacht 0 nooit netwerk\ngevraagd 1\ncompleet wacht 0\ngevraagd 1');
});
controle('een wijziging komt op het andere apparaat, heen en terug; wat op beide tegelijk gebeurt gaat samen', async () => {
  const W = wereld(), [t, l] = await twee(W), uit = []; t.bron.handelen([zet('map01', 'itm01', 'naam', 'melk', 'karnemelk')]); uit.push(staat(t)); await vooruit(W, 4 * MIN); uit.push(staat(t), /karnemelk/.test(zicht(l)), 'anders ' + (l.anders.length > 0));
  l.bron.handelen([nieuwH('', 'vanl1', 'van l') && { actie: 'nieuw', soort: 'item', b: '', id: 'vanl1', velden: { naam: 'van l' } }]); await vooruit(W, 4 * MIN); uit.push(/vanl1=van l/.test(zicht(t)));
  t.online = l.online = false; t.bron.handelen([zet('map01', 'itm01', 'prio', '', 'hoog')]); l.bron.handelen([zet('map01', 'itm01', 'notitie', '[ ] een\n[x] twee', '[x] een\n[x] twee')]); t.bron.handelen([zet('map02', 'itm02', 'naam', 'i2', 'twee')]); await vooruit(W, 10 * MIN); uit.push('zonder net: ' + staat(t) + ' / ' + staat(l));
  t.online = l.online = true; t.bron.verbonden(); l.bron.verbonden(); await vooruit(W, 8 * MIN); uit.push(zicht(t) === zicht(l), zicht(t).split(' | ')[1]);
  return gelijk(uit.join('\n'), 'compleet wacht 1\ncompleet wacht 0\ntrue\nanders true\ntrue\nzonder net: compleet wacht 2 / compleet wacht 1\ntrue\nmap01: itm01=karnemelk([x] een/[x] twee)!hoog, wek01=vuilnis 2026-12-28');
});
controle('de backup: alles erin, ook de prullenbak en wat nog niet verstuurd is, en precies zo weer te lezen; wat niet klopt geeft niets', async () => {
  const W = wereld(), [t] = await twee(W), K = t.x.K, uit = []; t.bron.handelen([{ actie: 'weg', soort: 'item', b: 'map02', id: 'itm02' }]); await vooruit(W, MIN);
  t.online = false; t.bron.handelen([zet('map01', 'itm01', 'naam', 'melk', 'nog niet weg'), nieuwH('', 'nwe01', { naam: 'brood "1;2" ü', notitie: 'een\ntwee' })]); await t.bron.bewaard();
  const schrijf = (rs) => rs.map((r) => JSON.stringify(K.Synckern.recordSchrijf(r))).sort().join('\n'), rs = t.bron.records(), tekst = await K.bronBackup(rs, '2026-12-30T12:00:00.000Z'), lees = async (x) => { const u = await K.bronBackupLees(x); return (u.reden || 'goed') + ' ' + u.records.length; };
  const u = await K.bronBackupLees(tekst); uit.push(staat(t), u.reden + '|' + u.gemaakt, schrijf(u.records) === schrijf(rs), rs.length > 6, /nog niet weg/.test(tekst) && /"itm02"/.test(tekst) && rs.some((r) => r.id === 'itm02' && !K.Synckern.isLevend(r)));
  const j = JSON.parse(tekst), met = (f) => { const k = JSON.parse(tekst); f(k); return JSON.stringify(k); }; j.aantal++;
  for (const x of [tekst.replace('nog niet weg', 'nog niet wég'), tekst.slice(0, -20), met((k) => { k.versie = 2; }), met((k) => { k.soort = 'doen-lokaal'; }), JSON.stringify(j), 'null', '']) uit.push(await lees(x));
  const kapot = met((k) => { k.stukken[0][1][0].id = '!'; }), k2 = JSON.parse(kapot); k2.hash = require('crypto').createHash('sha256').update(JSON.stringify(k2.stukken)).digest('hex'); uit.push(await lees(JSON.stringify(k2)));
  return gelijk(uit.join('\n'), 'compleet wacht 2\n|2026-12-30T12:00:00.000Z\ntrue\ntrue\ntrue\nbeschadigd 0\nvorm 0\nnieuwer 0\nvorm 0\nbeschadigd 0\nvorm 0\nvorm 0\nbeschadigd 0');
});
controle('een ronde die een fout gooit staat in het logboek, dezelfde één keer, en het wachtende gaat alsnog weg zodra het weer kan', async () => {
  const W = wereld(), [t, l] = await twee(W), uit = [], lang = Array.from({ length: 900 }, (x, i) => 'w' + (i * 7919 % 9973)).join(' ');
  nepFout.inpak = true;
  try { t.bron.handelen([zet('', 'los01', 'notitie', '', lang)]); await vooruit(W, 10 * MIN); uit.push(staat(t), t.niet.join()); } finally { nepFout.inpak = false; }
  await vooruit(W, 10 * MIN); uit.push(staat(t), t.niet.length, zicht(l) === zicht(t), zicht(l).includes(lang));
  return gelijk(uit.join('\n'), 'compleet wacht 1\n//fout: inpakken kan niet\ncompleet wacht 0\n1\ntrue\ntrue');
});
controle('tijdens het bewerken (rustig) wacht het versturen, wel bewaard; daarna gaat het in één keer weg, en anders mee met de ophaalronde', async () => {
  const W = wereld(), [t] = await twee(W), uit = []; await vooruit(W, MIN); puts(W); t.bron.rustig(true); let was = 'melk';
  for (let i = 0; i < 5; i++) { t.bron.handelen([zet('map01', 'itm01', 'naam', was, 'melk ' + i)]); was = 'melk ' + i; await vooruit(W, 10000); } uit.push('puts ' + puts(W), staat(t)); t.bron.rustig(false); await vooruit(W, MIN); uit.push('puts ' + (puts(W) > 0), staat(t));
  puts(W); t.bron.rustig(true); t.bron.rustig(false); await vooruit(W, MIN); uit.push('niets ' + puts(W));
  t.bron.rustig(true); t.bron.handelen([zet('map01', 'itm01', 'naam', was, 'lang')]); await vooruit(W, 6 * MIN); uit.push('mee met ophalen ' + (puts(W) > 0), staat(t));
  return gelijk(uit.join('\n'), 'puts 0\ncompleet wacht 1\nputs true\ncompleet wacht 0\nniets 0\nmee met ophalen true\ncompleet wacht 0');
});
controle('openen zonder verbinding: niet compleet, toevoegen kan al; met verbinding komt alles, en wat er toegevoegd was gaat mee naar het andere apparaat', async () => {
  const W = wereld(), t = venster(W, toestel(W, 't')); await t.bron.open(); await vooruit(W, 5000); const l = venster(W, toestel(W, 'l')); l.online = false; const uit = [await l.bron.open()]; await vooruit(W, MIN); uit.push(staat(l), zicht(l) + '.');
  l.bron.handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'vroeg', velden: { naam: 'vroeg' } }]); await l.bron.bewaard(); uit.push(zicht(l), 'verzoeken ' + (l.vraagt || 0)); l.bron.sluit();
  /* Tussendoor gesloten: ook dan nog niet compleet, en het item staat er nog. */
  const m = venster(W, l.x); m.online = false; await m.bron.open(); uit.push(staat(m), zicht(m)); m.online = true; m.bron.verbonden(); await vooruit(W, 5 * MIN); uit.push(staat(m), zicht(m) === zicht(t), /vroeg/.test(zicht(t)));
  return gelijk(uit.join('\n'), '\nniet compleet wacht 0 nooit\n: .\n: vroeg=vroeg\nverzoeken 0\nniet compleet wacht 1 nooit\n: vroeg=vroeg\ncompleet wacht 0\ntrue\ntrue');
});
controle('het begin valt telkens ergens weg, of het antwoord raakt zoek: het lukt later vanzelf, met precies dezelfde gegevens en één begin', async () => {
  const mis = [];
  for (const soort of ['gooi', 'verloren']) for (let n = 0; n < 14; n++) {
    const W = wereld(), t = venster(W, toestel(W, 't')); let i = 0; W.d.regels = [() => (i++ === n ? soort : null)]; await t.bron.open(); await vooruit(W, 3 * MIN); const l = venster(W, toestel(W, 'l')); await l.bron.open(); await vooruit(W, MIN);
    if (zicht(t) !== ALLES || zicht(l) !== ALLES || !t.bron.sync().compleet) mis.push(soort + n + ' ' + staat(t) + ' ' + zicht(t) + ' / ' + zicht(l));
  }
  return gelijk(mis.join('\n'), '');
});
controle('opnieuw openen: niet nog eens beginnen; wat nog wachtte gaat alsnog weg; zonder verbinding staat alles er gewoon', async () => {
  const W = wereld(), [t, l] = await twee(W), uit = []; t.online = false; t.bron.handelen([zet('', 'los01', 'naam', 'los', 'vast')]); await t.bron.bewaard(); t.bron.sluit(); const a = venster(W, t.x); a.online = false; puts(W); await a.bron.open(); await vooruit(W, MIN); uit.push(staat(a), zicht(a).split(' | ')[0], 'verstuurd ' + puts(W), 'gelezen ' + a.vers);
  a.online = true; a.bron.verbonden(); await vooruit(W, 4 * MIN); uit.push(staat(a), /vast/.test(zicht(l)), 'gelezen ' + a.vers); return gelijk(uit.join('\n'), 'compleet wacht 1 nooit\n: los01=vast\nverstuurd 0\ngelezen 0\ncompleet wacht 0\ntrue\ngelezen 0');
});
controle('blijft een antwoord uit vlak na het begin, dan staat alles er al; valt de verbinding weg tijdens het ophalen, dan is het nog niet compleet; na sluiten gaat er niets meer uit', async () => {
  const uit = []; { const W = wereld(), t = venster(W, toestel(W, 't')); t.stilNa = () => t.bron.sync().compleet; await t.bron.open(); await vooruit(W, 5000); uit.push(zicht(t) === ALLES, 'gemeld ' + (t.seintjes > 2)); }
  /* Meedoen als er na het begin al iets veranderd is: ook dat staat er meteen. */
  { const W = wereld(), t = venster(W, toestel(W, 't')); await t.bron.open(); await vooruit(W, 5000); t.bron.handelen([zet('', 'los01', 'naam', 'los', 'later')]); await vooruit(W, MIN); const l = venster(W, toestel(W, 'l')); l.stilNa = () => l.bron.sync().laatst > 0; await l.bron.open(); await vooruit(W, 5000); uit.push(/later/.test(zicht(l))); }
  { const W = wereld(), t = venster(W, toestel(W, 't')); let klaar = false, dicht = true; W.d.regels = [(p) => { if (klaar && dicht) return 'gooi'; if (/^PUT .*wijzer\/omzetten/.test(p)) klaar = true; return null; }]; await t.bron.open(); await vooruit(W, 5000); uit.push(staat(t)); dicht = false; await vooruit(W, MIN); uit.push(staat(t));
    t.bron.handelen([zet('', 'los01', 'naam', 'los', 'x')]); await t.bron.bewaard(); t.bron.sluit(); W.d.verzoeken.length = 0; await vooruit(W, UUR); uit.push('na sluiten ' + W.d.verzoeken.length); }
  { const W = wereld(), t = venster(W, toestel(W, 't')); W.d.regels = [() => 'gooi']; await t.bron.open(); await vooruit(W, 5000); t.bron.sluit(); W.d.verzoeken.length = 0; await vooruit(W, UUR); uit.push('na sluiten tijdens het begin ' + W.d.verzoeken.length); }
  return gelijk(uit.join('\n'), 'true\ngemeld true\ntrue\nniet compleet wacht 0 nooit netwerk\ncompleet wacht 0\nna sluiten 0\nna sluiten tijdens het begin 0');
});
controle('waar het begin of het meedoen ook afbreekt, en dan opnieuw geopend zonder verbinding: staat er compleet, dan is alles er ook', async () => {
  const mis = []; let wel = 0, niet = 0;
  for (const wie of ['begin', 'mee']) for (let n = 0; n < 36; n++) {
    const W = wereld(); if (wie === 'mee') { const a = venster(W, toestel(W, 'a')); await a.bron.open(); await vooruit(W, 5000); a.bron.sluit(); }
    const x = toestel(W, 't'), t = venster(W, x); let i = 0; W.d.regels = [() => (i++ >= n ? 'gooi' : null)]; await t.bron.open(); await vooruit(W, 3000); if (t.bron.sync().compleet && zicht(t) !== ALLES) mis.push(wie + n + ' open ' + zicht(t)); t.bron.sluit(); await rust(); const u = venster(W, x); u.online = false; await u.bron.open(); await rust();
    if (u.bron.sync().compleet) { wel++; if (zicht(u) !== ALLES) mis.push(wie + n + ' ' + zicht(u)); } else niet++; u.bron.sluit();
  }
  return gelijk(mis.join('\n') + ' ' + (wel > 3) + ' ' + (niet > 10), ' true true');
});
controle('wat wacht wordt goed geteld: per item, een afgevinkte herhalende is één, en ook wat al in een bestand zit dat niet weg kan', async () => {
  const W = wereld(), [t] = await twee(W), uit = [], m = () => t.bron.modellen().mappen.get('map01'); t.online = false; t.bron.handelen([zet('map01', 'itm01', 'naam', 'melk', 'a'), zet('map01', 'itm01', 'prio', '', 'hoog')]); uit.push(t.bron.sync().wacht);
  const rec = m().items.get('wek01'); t.bron.handelen(K0.bouwAfvinken(K0.actieVan(rec, m()), rec, '2026-12-28T10:00', '2026-12-28', 'kid01', false).map((h) => Object.assign({ b: 'map01' }, h))); uit.push(t.bron.sync().wacht); const sinds = t.bron.sync().sinds; uit.push(sinds > 0 && sinds <= W.d.nu);
  let dicht = true; W.d.regels = [(p) => (dicht && p.startsWith('PUT') ? 'gooi' : null)]; t.online = true; t.bron.verbonden(); await vooruit(W, 2 * MIN); uit.push(t.bron.sync().wacht); dicht = false; await vooruit(W, 10 * MIN); uit.push(t.bron.sync().wacht, t.bron.sync().sinds); return gelijk(uit.join(), '1,2,true,2,0,0');
});
controle('geen gewone gegevens en nog niemand begonnen: niet compleet; begint een ander, dan doet dit apparaat vanzelf mee', async () => {
  const W = wereld(), lx = toestel(W, 'l'); lx.eigen = null; const l = venster(W, lx), uit = []; await l.bron.open(); await vooruit(W, MIN); uit.push(staat(l), 'verstuurd ' + puts(W)); const t = venster(W, toestel(W, 't')); await t.bron.open(); await vooruit(W, 6 * MIN); uit.push(staat(l), zicht(l) === ALLES); return gelijk(uit.join('\n'), 'niet compleet wacht 0 nooit leeg\nverstuurd 0\ncompleet wacht 0\ntrue');
});
controle('de aanmelding is verlopen, bij het begin en later: het zegt toegang en blijft niet proberen; na aanmelden gaat alles verder', async () => {
  const W = wereld(), nee = { ok: false, status: 401, headers: { get: () => null }, json: async () => ({}), arrayBuffer: async () => new ArrayBuffer(0) }, uit = []; let dicht = true; W.d.regels = [() => (dicht ? nee : null)]; const t = venster(W, toestel(W, 't')); await t.bron.open(); await vooruit(W, 10 * MIN); uit.push(staat(t), 'verzoeken ' + W.d.verzoeken.splice(0).length);
  dicht = false; t.bron.aangemeld(); await vooruit(W, MIN); uit.push(staat(t)); dicht = true; W.d.verzoeken.length = 0; t.bron.handelen([zet('', 'los01', 'naam', 'los', 'x')]); await vooruit(W, 10 * MIN); uit.push(staat(t), 'verzoeken ' + (W.d.verzoeken.splice(0).length < 4)); dicht = false; t.bron.aangemeld(); await vooruit(W, MIN); uit.push(staat(t));
  return gelijk(uit.join('\n'), 'niet compleet wacht 0 nooit toegang toegang\nverzoeken 1\ncompleet wacht 0\ncompleet wacht 1 toegang toegang\nverzoeken true\ncompleet wacht 0');
});
controle('twee vensters op één apparaat: alleen de baas doet het verkeer; wie overneemt gaat verder, en het andere ziet het', async () => {
  const W = wereld(), x = toestel(W, 't'), a = venster(W, x), x2 = toestel(W, 't', null, { fabriek: x.fabriek, schijf: x.schijf }), b = venster(W, x2), uit = []; await a.bron.open(); await vooruit(W, 5000); await b.bron.open(); await vooruit(W, 5000); uit.push(a.bron.staat().baas + ' ' + b.bron.staat().baas, staat(b), 'gelezen ' + a.vers + b.vers);
  W.d.verzoeken.length = 0; a.bron.handelen([zet('', 'los01', 'naam', 'los', 'uit a')]); await vooruit(W, MIN); uit.push(a.bron.staat().baas + ' ' + b.bron.staat().baas, /uit a/.test(zicht(b)), staat(a)); const l = venster(W, toestel(W, 'l')); await l.bron.open(); await vooruit(W, MIN); uit.push(/uit a/.test(zicht(l))); l.bron.handelen([zet('', 'los01', 'naam', 'uit a', 'uit l')]); await vooruit(W, 5 * MIN); uit.push(/uit l/.test(zicht(a)) + ' ' + /uit l/.test(zicht(b)));
  return gelijk(uit.join('\n'), 'false true\ncompleet wacht 0\ngelezen 10\ntrue false\ntrue\ncompleet wacht 0\ntrue\ntrue true');
});
/* De opslag van een toestel buiten de bron om veranderen: f(vak) krijgt een transactie. */
const opslag = (x, f) => new Promise((ja, nee) => { const q = x.fabriek.open('doen-sync-eigen'); q.onerror = nee; q.onsuccess = () => { const t = q.result.transaction(['staat', 'laag', 'stukken'], 'readwrite'); f((n) => t.objectStore(n)); t.oncomplete = () => { q.result.close(); ja(); }; }; });
const kapot = (x) => opslag(x, (vak) => vak('staat').put('kapot', 'profiel'));
controle('herstellen op verzoek: een toestel dat stil afwijkt is daarna gelijk aan het andere, met wat het nog niet verstuurd had; tot alles gelezen is heet het niet compleet', async () => {
  const W = wereld(), [t, l] = await twee(W), uit = []; t.bron.handelen([zet('map01', 'itm01', 'naam', 'melk', 'karnemelk')]); await vooruit(W, 4 * MIN); await l.bron.bewaard(); l.bron.sluit();
  await opslag(l.x, (vak) => { for (const n of ['laag', 'stukken']) { const c = vak(n).openCursor(); c.onsuccess = () => { const p = c.result; if (!p) return; const s = JSON.stringify(p.value); if (/karnemelk|melk/.test(s)) p.update(JSON.parse(s.replace(/karnemelk|melk/g, 'afwijkt'))); p.continue(); }; } });
  const m = venster(W, l.x); await m.bron.open(); await vooruit(W, 4 * MIN); uit.push('wijkt af ' + /afwijkt/.test(zicht(m)) + ' ' + staat(m)); m.online = false; m.bron.handelen([nieuwH('map02', 'nogn1', 'x') && { actie: 'nieuw', soort: 'item', b: 'map02', id: 'nogn1', velden: { naam: 'nog niet weg' } }]); await m.bron.bewaard();
  await m.bron.herstel(); await vooruit(W, 5 * MIN); uit.push('zonder verbinding: ' + /afwijkt/.test(zicht(m)) + ' ' + staat(m)); m.half = false; m.online = true; m.bron.verbonden(); await vooruit(W, 8 * MIN); uit.push('onderweg niet compleet ' + m.half);
  uit.push(staat(m), zicht(m) === zicht(t), zicht(t).split(' | ')[1].slice(0, 22) + ' ' + /nog niet weg/.test(zicht(t)), 'niet ' + m.niet.join()); return gelijk(uit.join('\n'), 'wijkt af true compleet wacht 0\nzonder verbinding: true compleet wacht 1\nonderweg niet compleet true\ncompleet wacht 0\ntrue\nmap01: itm01=karnemelk true\nniet ');
});
controle('herstellen terwijl er op OneDrive niets staat: het toestel blijft zoals het is, met de reden erbij', async () => {
  const W = wereld(), [t] = await twee(W); W.d.bestanden.clear(); await t.bron.herstel(); await vooruit(W, 10000); return gelijk([zicht(t) === ALLES, staat(t)].join(' '), 'true compleet wacht 0 leeg');
});
controle('een toestel dat niet te lezen is herstelt vanzelf bij het openen; wat er intussen bij kwam wacht en komt erin; te vaak op een dag en het stopt, tot de gebruiker toch wil', async () => {
  const W = wereld(), [t, l] = await twee(W), uit = []; let v = l; const opnieuw = async () => { await v.bron.bewaard(); v.bron.sluit(); await rust(); await kapot(v.x); v = venster(W, v.x); return v.bron.open(); };
  const reden = await (async () => { await v.bron.bewaard(); v.bron.sluit(); await rust(); await kapot(v.x); v = venster(W, v.x); v.online = false; return v.bron.open(); })(); uit.push('open "' + reden + '" klaar ' + v.bron.staat().klaar + ' ' + staat(v)); uit.push(v.bron.handelen([{ actie: 'nieuw', soort: 'item', b: '', id: 'tussn', velden: { naam: 'intussen' } }])); await vooruit(W, MIN); uit.push('klaar ' + v.bron.staat().klaar); v.online = true; v.bron.verbonden(); await vooruit(W, 5 * MIN);
  uit.push('klaar ' + v.bron.staat().klaar + ' ' + staat(v), zicht(v) === zicht(t), /intussen/.test(zicht(t)), 'beeld ' + (v.anders.length > 0)); await opnieuw(); await vooruit(W, 5 * MIN); uit.push('nog eens: klaar ' + v.bron.staat().klaar + ' ' + staat(v)); await v.bron.herstel(); await vooruit(W, 5 * MIN); uit.push('toch: ' + staat(v), zicht(v) === zicht(t));
  return gelijk(uit.join('\n'), 'open "" klaar false niet compleet wacht 0 nooit\n\nklaar false\nklaar true compleet wacht 0\ntrue\ntrue\nbeeld true\nnog eens: klaar false niet compleet wacht 0 nooit baas rem\ntoch: compleet wacht 0\ntrue');
});
controle('meedoen terwijl de basis een tijd niet te halen is, en de rest wel: het lukt vanzelf zodra het kan, zonder opnieuw openen', async () => {
  const uit = []; for (const deel of ['basis/', 'basis/stuk', 'basis/kop']) for (const wat of ['gooi', 'fout']) { const W = wereld(), t = venster(W, toestel(W, 't')); await t.bron.open(); await vooruit(W, 5000); let stuk = true; W.d.regels = [(p) => (stuk && p.includes(deel) ? (wat === 'gooi' ? 'gooi' : W.d.antwoord(500, {})) : null)]; const l = venster(W, toestel(W, 'l')); await l.bron.open(); await vooruit(W, 20 * MIN); const toen = l.bron.sync().compleet; stuk = false; await vooruit(W, 6 * MIN); uit.push(toen + ' ' + staat(l) + ' ' + (zicht(l) === ALLES)); }
  return gelijk(Array.from(new Set(uit)).join('\n'), 'false compleet wacht 0 true');
});
controle('een ronde die met een fout van de app zelf eindigt: dat is te zien', async () => {
  const W = wereld(), [t] = await twee(W), echt = t.x.omgeving.nu; let scheef = false; await t.bron.bewaard(); t.bron.sluit(); const v = venster(W, t.x, { nu: () => echt() + (scheef ? 0.5 : 0) }); await v.bron.open(); await vooruit(W, 5000); v.bron.handelen([zet('', 'los01', 'naam', 'los', 'x')]); await vooruit(W, 10); scheef = true; await vooruit(W, MIN); const toen = v.bron.sync(); return gelijk([toen.reden, toen.wacht].join(' '), 'fout 1');
});
controle('herstellen voor er begonnen is: dan begint het gewoon, en iets toevoegen gaat mee; een tweede apparaat doet mee', async () => {
  const uit = []; for (const hoe of ['offline', 'storing', 'onleesbaar']) {
    const W = wereld(), x = toestel(W, 't'); let t = venster(W, x), stuk = true; if (hoe === 'storing') W.d.regels = [() => (stuk ? 'gooi' : null)]; else t.online = false; await t.bron.open(); await vooruit(W, 1000);
    if (hoe === 'onleesbaar') { await t.bron.bewaard(); t.bron.sluit(); await rust(); await kapot(x); t = venster(W, x); t.online = false; await t.bron.open(); await vooruit(W, 1000); }
    await t.bron.herstel(); await vooruit(W, 2000); t.online = true; stuk = false; t.bron.verbonden(); t.bron.handelen([nieuwH('', 'nw001', { naam: 'getypt' })]); await vooruit(W, 10 * MIN); const l = venster(W, toestel(W, 'l')); await l.bron.open(); await vooruit(W, 5 * MIN); uit.push(hoe + ' ' + staat(t) + ' ' + (zicht(t) === ALLES.replace('los01=los', 'los01=los, nw001=getypt')) + ' / ' + staat(l) + ' ' + (zicht(l) === zicht(t))); }
  return gelijk(uit.join('\n'), ['offline', 'storing', 'onleesbaar'].map((h) => h + ' compleet wacht 0 true / compleet wacht 0 true').join('\n'));
});
controle('twee vensters: valt een overname net in het wegschrijven van een ophaalronde, dan gaat een oude, al bewaarde wijziging niet opnieuw', async () => {
  const W = wereld(), x = toestel(W, 't'), a = venster(W, x), b = venster(W, toestel(W, 't', null, { fabriek: x.fabriek, schijf: x.schijf })); await a.bron.open(); await vooruit(W, 5000); await b.bron.open(); await vooruit(W, 5000); await a.bron.naarVoren(); await vooruit(W, MIN); a.bron.handelen([zet('', 'los01', 'naam', 'los', 'van a')]); await vooruit(W, MIN);
  await b.bron.naarVoren(); await vooruit(W, 2000); b.bron.handelen([zet('', 'los01', 'naam', 'van a', 'van b, nieuwer')]); await vooruit(W, 5 * MIN); const l = venster(W, toestel(W, 'l')); await l.bron.open(); await vooruit(W, MIN); l.bron.handelen([zet('map02', 'itm02', 'naam', 'i2', 'van l')]); await vooruit(W, 20000);
  let over = false; a.voor = () => { over = true; b.bron.naarVoren(); }; await a.bron.naarVoren(); await vooruit(W, 5 * MIN); return gelijk([over, zicht(a).split(' | ')[0], zicht(b).split(' | ')[0], /van l/.test(zicht(b))].join(' '), 'true : los01=van b, nieuwer : los01=van b, nieuwer true');
});
controle('een tweede venster dat de verbinding niet had: na meelezen zegt het hetzelfde als de baas', async () => {
  const W = wereld(), x = toestel(W, 't'), a = venster(W, x); let stuk = true; W.d.regels = [() => (stuk ? 'gooi' : null)]; await a.bron.open(); await vooruit(W, 1000); const toen = a.bron.sync().reden, b = venster(W, toestel(W, 't', null, { fabriek: x.fabriek, schijf: x.schijf })); await b.bron.open(); await vooruit(W, 1000); stuk = false; b.bron.nu(); await vooruit(W, 2 * MIN); return gelijk([toen, a.bron.staat().baas, staat(a), staat(b)].join(' / '), 'netwerk / false / compleet wacht 0 / compleet wacht 0');
});
controle('naar de achtergrond terwijl het bewerkscherm open is (rustig aan): wat stil klaarstond wordt toch verstuurd, ook als het scherm rustig niet eerst uitzet (de sync hangt niet aan de volgorde waarin schermen opruimen)', async () => {
  const W = wereld(), [t, l] = await twee(W); await vooruit(W, 4 * MIN); W.d.verzoeken.length = 0;
  t.bron.rustig(true); t.bron.handelen([zet('map01', 'itm01', 'naam', 'melk', 'getypt')]); await t.bron.bewaard();
  t.zichtbaar = false; t.bron.verborgen(); await vooruit(W, 30 * MIN);
  return gelijk((W.d.verzoeken.filter((p) => p.startsWith('PUT')).length > 0) + ' ' + zicht(l).includes('getypt'), 'true true');
});
controle('wegklikken vlak na een wijziging: die gaat meteen weg; niet in beeld komt er verder niets; terug in beeld haalt meteen op', async () => {
  const W = wereld(), [t, l] = await twee(W), uit = []; await vooruit(W, MIN); t.bron.handelen([zet('', 'los01', 'naam', 'los', 'snel')]); t.zichtbaar = false; t.bron.verborgen(); await vooruit(W, 500); uit.push(staat(t)); W.d.verzoeken.length = 0; l.zichtbaar = false; l.bron.verborgen(); await vooruit(W, UUR); uit.push('verzoeken ' + W.d.verzoeken.length); l.zichtbaar = true; await l.bron.naarVoren(); await vooruit(W, 3000); uit.push(/snel/.test(zicht(l)));
  return gelijk(uit.join('\n'), 'compleet wacht 0\nverzoeken 0\ntrue');
});
/* Dagen willekeurig gebruik op twee apparaten, met een netwerk dat wegvalt, sluiten en opnieuw openen. Aan het eind zijn ze gelijk. */
controle('willekeurig gebruik, dagen achter elkaar, met uitval, sluiten en opnieuw openen: geen fouten, niets kwijt, en aan het eind zijn beide apparaten gelijk', async () => {
  const mis = []; let stappen = 0, gemaakt = 0;
  for (let z = 0; z < REEKSEN; z++) {
    let s = (ZAAD + z * 7919) >>> 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, kies = (l) => l[Math.floor(r() * l.length)];
    const W = wereld(), v = await twee(W), blijft = new Map(), niet = []; let slecht = 0; W.d.regels = [() => (r() < slecht ? kies(['gooi', 'verloren']) : null)];
    for (let i = 0; i < 80; i++) {
      const k = r() < 0.5 ? 0 : 1, a = v[k], u = a.bron.modellen(), b = kies([''].concat(Array.from(u.mappen.keys()))), m = b ? u.mappen.get(b) : u.centraal, id = kies(Array.from(m.items.keys())), it = id && m.items.get(id), wat = kies(['nieuw', 'nieuw', 'naam', 'prio', 'vink', 'weg', 'af', 'net', 'dicht', 'tijd', 'tijd', 'weg uit beeld']); let hs = [];
      if (wat === 'nieuw') { const nid = 'n' + z + 'x' + i, naam = 'nieuw ' + i; hs = [{ actie: 'nieuw', soort: 'item', b, id: nid, velden: { naam } }]; blijft.set(nid, naam); gemaakt++; }
      if (it && wat === 'naam') { hs = [zet(b, id, 'naam', it.naam, 'naam ' + i)]; if (blijft.has(id)) blijft.set(id, null); }
      if (it && wat === 'prio') hs = [zet(b, id, 'prio', it.prio || '', kies(['hoog', 'laag', '']))];
      if (it && wat === 'vink' && /\[.\]/.test(it.notitie || '')) hs = [zet(b, id, 'notitie', it.notitie, it.notitie.replace(/\[ \]/, '[x]'))];
      if (it && wat === 'weg' && r() < 0.4) { hs = [{ actie: 'weg', soort: 'item', b, id }]; blijft.delete(id); }
      if (it && wat === 'af' && !it.herhaal && !it.klaar) hs = [zet(b, id, 'klaar', '', '2026-12-29T10:00')];
      if (wat === 'net') { slecht = kies([0, 0, 0.3]); a.online = r() < 0.7; if (a.online) a.bron.verbonden(); }
      if (wat === 'dicht') { await a.bron.bewaard(); if (r() < 0.5) a.bron.verborgen(); a.bron.sluit(); await rust(); niet.push(...a.niet); v[k] = venster(W, a.x); v[k].online = a.online; const reden = await v[k].bron.open(); if (reden) mis.push(z + ' open ' + reden); }
      if (wat === 'weg uit beeld') { a.zichtbaar = false; a.bron.verborgen(); await vooruit(W, Math.floor(r() * 5) * UUR); a.zichtbaar = true; await a.bron.naarVoren(); }
      if (hs.length) { stappen++; a.bron.handelen(hs); }
      if (wat === 'tijd') await vooruit(W, Math.floor(r() * 600) * 1000);
    }
    slecht = 0; for (const a of v) { a.online = true; a.zichtbaar = true; await a.bron.naarVoren(); a.bron.verbonden(); } await vooruit(W, 30 * MIN); for (const a of v) niet.push(...a.niet);
    const kwijt = Array.from(blijft).filter(([id, naam]) => { const n = [v[0].bron.modellen().centraal, ...v[0].bron.modellen().mappen.values()].map((q) => q.items.get(id)).find(Boolean); return !n || (naam && n.naam !== naam); });
    if (zicht(v[0]) !== zicht(v[1])) mis.push(z + ' ongelijk\n' + zicht(v[0]) + '\n' + zicht(v[1])); if (kwijt.length) mis.push(z + ' kwijt ' + JSON.stringify(kwijt)); if (niet.length) mis.push(z + ' niet ' + niet.join()); for (const a of v) if (staat(a) !== 'compleet wacht 0') mis.push(z + ' ' + staat(a));
  }
  return gelijk(mis.slice(0, 4).join('\n') + (stappen > REEKSEN * 25 && gemaakt > REEKSEN * 5), 'true');
});
klaar('bron met net');
