'use strict';
/* De grote toets van het meelopen (stap D2b deel 4, regeltabel CD). Draaien:
     NODE_PATH=<map met fake-indexeddb> node samen-tests.cjs
   Omgeving: APP (een andere doen.html), ALLEEN (een deel van de naam), ZAAD (andere dagen), REEKSEN en DAGEN (langer).
   Twee toestellen (telefoon t, laptop l) met de oude en de nieuwe sync naast elkaar, dagenlang willekeurig gebruik: maken,
   wijzigen, afronden, terugtikken, verplaatsen, weggooien, mappen verwijderen, Archief. Met een netwerk dat wegvalt, antwoorden die
   zoek raken, wegklikken, afgebroken worden, en meelopen dat uit en weer aan gaat.
   - Om de beurt: er is nooit tegelijk iets gewijzigd. Dan mag er geen enkel verschil zijn.
   - Door elkaar: beide wijzigen zonder elkaar te zien. Dan mag er alleen een verschil zijn bij wat op beide gewijzigd is.
   - Altijd: geen fouten, en aan het eind staan de oude en de nieuwe gegevens op beide toestellen gelijk. */
const { controle, gelijk, klaar, wereld, toestel, vooruit, rust, zet, doeOud, wereldVan, tekstVan, K0, MIN, UUR, DAG, ZAAD } = require('./tests/meeloper-hulp.cjs');
const REEKSEN = +process.env.REEKSEN || 8, DAGEN = +process.env.DAGEN || 12;
/* De oude app ruimt pas na weken op; hier al na een paar dagen, zodat Archief ook voorkomt. */
const OPRUIM = (() => { const m = (klaar) => ({ items: new Map([['x', { id: 'x', naam: 'n', klaar }]]), archief: null, instellingen: {} }); let d = 0; while (d < 400 && !K0.opruimen(m('2026-12-24T10:00'), new Date(Date.UTC(2026, 11, 28 + d)))) d++; return d * DAG; })();
function toeval(z) { let s = z >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const metB = (hs, b) => hs.map((h) => Object.assign({ b }, h));
const status = (n) => ({ ok: false, status: n, headers: { get: () => null }, json: async () => ({}), text: async () => '', arrayBuffer: async () => new ArrayBuffer(0) });

/* Eén willekeurige tik op toestel x, zoals de schermen hem maken; geeft de handelingen ([]: kon hier niet). */
function tik(x, r, nr, teTerug) {
  const w = x.w, kies = (l) => l[Math.floor(r() * l.length)], bs = [''].concat(Array.from(w.mappen.keys())), b = kies(bs), m = b ? w.mappen.get(b) : w.centraal, mod = (c) => (c ? w.mappen.get(c) : w.centraal);
  const id = kies(Array.from(m.items.keys())), i = id && m.items.get(id), nu = x.omgeving.tijdstip(), dag = nu.slice(0, 10), nieuwId = (s) => x.naam + s + nr, af = i && i.klaar && !i.herhaal, doel = kies(bs.filter((c) => c !== b)), naam = (s) => s + ' ' + x.naam + nr;
  const wat = kies(['nieuw', 'nieuw', 'af', 'af', 'af', 'los', 'mee', 'weg', 'terug', 'naam', 'notitie', 'vink', 'vink', 'veld', 'veld', 'veld', 'stop', 'lijst', 'lijstveld', 'map', 'mapveld', 'mapweg', 'regel']);
  const hs = (() => {
    if (wat === 'nieuw') return metB([{ actie: 'nieuw', soort: 'item', id: nieuwId('i'), velden: Object.assign({ naam: naam('item') }, b && m.lijsten.size && r() < 0.6 ? { lijst: kies(Array.from(m.lijsten.keys())) } : {}, r() < 0.4 ? { datum: dag, herhaal: kies(['', 'week', 'maand']) } : {}, r() < 0.3 ? { notitie: '[ ] een\n[ ] twee' } : {}) }], b);
    if (wat === 'lijst' && b && m.lijsten.size < 5) return metB([{ actie: 'nieuw', soort: 'lijst', id: nieuwId('l'), velden: { naam: naam('lijst') } }], b);
    if (wat === 'map' && w.mappen.size < 4 && r() < 0.5) { const n = nieuwId('m'); return [{ actie: 'nieuw', soort: 'map', b: '', id: n, velden: { naam: naam('map') } }]; }
    if (wat === 'mapveld' && b) { const c = w.centraal.mappen.get(b), veld = kies(['notitie', 'prio']); return [Object.assign(zet('', b, veld, c[veld] || '', veld === 'prio' ? kies(['laag', '']) : naam('nt')), { soort: 'map' })]; }
    if (wat === 'lijstveld' && b && m.lijsten.size) { const l = kies(Array.from(m.lijsten.values())), veld = kies(['naam', 'prio']); return [Object.assign(zet(b, l.id, veld, l[veld] || '', veld === 'prio' ? kies(['laag', '']) : naam('lnm')), { soort: 'lijst' })]; }
    if (wat === 'mapweg' && b && w.mappen.size > 2 && r() < 0.3) { const open = Array.from(m.items.values()).filter((y) => !(y.klaar && !y.herhaal)), p = 'q' + nr;
      return open.map((y) => { const rec = K0.recordNaarJson('item', y); delete rec.lijst; delete rec.ontv; return { actie: 'ontvang', soort: 'item', b: '', id: y.id, record: rec, paar: p }; }).concat([{ actie: 'weg', soort: 'map', b: '', id: b }, { actie: 'bestandWeg', soort: 'bestand', b, paar: p }]); }
    if (wat === 'regel' && b && m.archief.size) { const q = kies(Array.from(m.archief.values())); return metB([r() < 0.7 ? { actie: 'logZet', soort: 'archief', id: q.id, naam: naam('rg') } : { actie: 'weg', soort: 'archief', id: q.id }], b); }
    if (wat === 'terug' && teTerug.length) { const q = teTerug.pop(); return mod(q[0]) && !mod(q[0]).items.has(q[1]) && (!q[2].lijst || mod(q[0]).lijsten.has(q[2].lijst)) && w.elders(q[1]) === undefined ? metB([{ actie: 'terug', soort: 'item', id: q[1], record: q[2] }], q[0]) : []; }
    if (!i) return [];
    if (wat === 'af' && !af) return x.afvink(b, id, i.herhaal ? nieuwId('k') : '');
    if (wat === 'los' && af) return metB(K0.bouwTerugGedaan(K0.actieVan(i, m), i, i.van ? m.items.get(i.van) || null : null, m.archief), b);
    if (wat === 'mee') { const rec = K0.recordNaarJson('item', i); delete rec.ontv; delete rec.lijst; if (doel && mod(doel).lijsten.size && r() < 0.5) rec.lijst = kies(Array.from(mod(doel).lijsten.keys())); if (r() < 0.3) rec.naam = naam('mee'); const p = 'p' + nr; return [{ actie: 'ontvang', soort: 'item', b: doel, id, record: rec, paar: p }, { actie: 'vertrek', soort: 'item', b, id, paar: p }]; }
    if (wat === 'weg' && !i.herhaal && r() < 0.6) { teTerug.push([b, id, K0.recordNaarJson('item', i)]); return metB([{ actie: 'weg', soort: 'item', id }], b); }
    if (wat === 'naam') return [zet(b, id, 'naam', i.naam, naam('nm'))];
    if (wat === 'notitie') return [zet(b, id, 'notitie', i.notitie || '', kies(['[ ] een\n[ ] twee', naam('tekst'), '']))];
    if (wat === 'vink' && /^\[.\]/.test(i.notitie || '')) { const v = i.notitie.split('\n'), n = Math.floor(r() * v.length); v[n] = v[n].replace(/^\[(.)\]/, (_, c) => (c === 'x' ? '[ ]' : '[x]')); return [zet(b, id, 'notitie', i.notitie, v.join('\n'))]; }
    if (wat === 'veld' && !af) { const veld = kies(['prio', 'datum', 'vast', 'volg', 'link']); return [zet(b, id, veld, i[veld] || '', veld === 'prio' ? kies(['hoog', 'laag', '']) : veld === 'datum' ? new Date(Date.parse(dag) + Math.floor(r() * 9) * DAG).toISOString().slice(0, 10) : i[veld] ? '' : veld === 'link' ? 'https://voorbeeld.nl/' + nr : '1')]; }
    if (wat === 'stop' && i.herhaal && r() < 0.4) return [zet(b, id, 'herhaal', i.herhaal, '')].concat(i.klaar ? [zet(b, id, 'klaar', i.klaar, '')] : []);
    return [];
  })();
  return [wat, hs];
}
/* Een reeks dagen met twee toestellen. samen: beide wijzigen ook zonder elkaar te zien. */
async function reeks(z, soort) {
  const samen = soort === 'door', gewoon = soort === 'gewoon';
  const r = toeval(ZAAD + z * 97 + ({ door: 5000, gewoon: 9000 }[soort] || 0)), W = wereld(), kies = (l) => l[Math.floor(r() * l.length)], u = { per: {}, stappen: 0, botst: new Set(), laat: new Set(), uit: new Set(), verwacht: new Set(), van: new Map(), vooruit: new Map(), aan: 0, af: 0, mis: [] }, raakt = []; let nr = 1000, slecht = 0;
  const nu = () => new Date(W.d.nu).toISOString().slice(5, 19), spoor = (x, t) => { if (process.env.SPOOR && z === +process.env.SPOOR) console.log('   ', nu(), x.naam, t, x.m ? 'mee ' + JSON.stringify(x.m.stand()).slice(8, 18) + ' w' + ((x.logNu().nu || {}).wachtend) + ' gemist ' + x.logNu().gemist + ' laatst ' + new Date(x.logNu().laatst).toISOString().slice(5, 16) + ' gev ' + (x.logNu().gevonden || 0) + ' kan ' + x.logNu().kandidaten.length + ' R ' + JSON.stringify(x.logNu().ritme || {}) : '-'); }, T = ['t', 'l'].map((n) => { const x = toestel(W, n); x.teTerug = []; x.gezien = 0; x.uitval = false; x.aan = false; return x; });
  if (process.env.SPOOR) console.log('\n    REEKS ' + z);
  /* Alles wat bij het record van een verschil hoort: het zelf, de herhalende waar het een keer van is, en andersom. */
  u.bij = (d) => { const b = d.id.replace(/^g/, '').split('.')[0], v = u.van.get(b); return [d.id, b, 'g' + b].concat(v ? [v] : [], b === d.id ? [] : [...u.van].filter((p) => p[1] === b).map((p) => p[0])); };
  const mappenBij = (w) => { for (const [id, c] of w.centraal.mappen) if (!w.mappen.has(id)) w.mappen.set(id, K0.leesBestand(JSON.stringify({ versie: K0.FORMAAT, map: { id, naam: c.naam } })).model); };
  /* De tijd erbij zoals de app (handelen), de gewone sync met de echte opruimregels, en onthouden wat er tegelijk gewijzigd is. */
  for (const x of T) {
    const haal = x.omgeving.haal, laden = x.omgeving.download; x.omgeving.haal = (p, i) => (x.uitval ? Promise.reject(new TypeError('netwerk')) : haal(p, i)); x.omgeving.download = (a, g) => (x.uitval ? Promise.reject(new TypeError('netwerk')) : laden(a, g));
    x.omgeving.online = () => x.online; x.omgeving.rustig = () => !x.wacht.length && x.online;
    /* onv: wat hier gewijzigd is en waarvan de nieuwe sync van het andere toestel nog niets kan weten (hij staat uit, miste het, of kreeg het
       nog niet verstuurd). Ziet het andere toestel daar een verschil, dan klopt dat: laat. */
    x.ids = new Set(); x.onv = new Set(); x.bij = () => { if (!x.m || x.net === W.d.nu) return; const l = x.logNu(); if (l.nu && !l.gemist && !l.nu.wachtend && !l.nu.verzegeld && l.ritme && !l.ritme.wachtend) x.onv.clear(); };
    const bewaar = x.omgeving.bewaar; x.omgeving.bewaar = async (l) => { if (l.laatst !== x.vorigL) { x.vorigL = l.laatst; spoor(x, 'VERGELEKEN'); } const y = T.find((q) => q !== x); y.bij(); for (const d of l.verschil) if (!d.gezien) { d.gezien = 1; if (u.bij(d).some((q) => y.onv.has(q) || y.wacht.some((h) => h.id === q))) u.laat.add(x.naam + d.t + d.id); } return bewaar(l); };
    x.ronde = () => {
      if (!x.online) return false;
      for (const q of raakt.slice(x.gezien)) if (q.door !== x.naam && x.ids.has(q.id)) u.botst.add(q.id);
      for (const id of x.ids) raakt.push({ id, door: x.naam });
      /* Eerst doen.json (daar komt een nieuwe map in), dan de mapbestanden. */
      for (const b of new Set([''].concat(x.wacht.map((h) => h.b)))) { let m = b ? W.server.mappen.get(b) : W.server.centraal; const hs = x.wacht.filter((h) => h.b === b); if (!m) { for (const h of hs) u.botst.add(h.id); continue; } K0.pasAllesToe(m, hs); if (!b) mappenBij(W.server); }
      /* Een map weg: wat er intussen van elders in kwam, gaat eerst naar Zonder map (zoals bestandWegDoen). */
      for (const h of x.wacht) if (h.actie === 'bestandWeg' && W.server.mappen.has(h.b)) {
        for (const y of W.server.mappen.get(h.b).items.values()) if (!(y.klaar && !y.herhaal) && !x.wacht.some((q) => q.actie === 'weg' && q.id === y.id) && !W.server.centraal.items.has(y.id) && !Array.from(W.server.mappen).some(([b, m]) => b !== h.b && m.items.has(y.id))) { const rec = K0.recordNaarJson('item', y); delete rec.lijst; delete rec.ontv; const hs = [{ actie: 'ontvang', soort: 'item', b: '', id: y.id, record: rec, paar: 'z' + y.id }]; K0.pasAllesToe(W.server.centraal, hs); if (x.m) x.m.wijziging(hs.concat([{ actie: 'bestandWeg', soort: 'bestand', b: h.b, paar: 'z' + y.id }])); }
        W.server.mappen.delete(h.b);
      }
      for (const m of [W.server.centraal, ...W.server.mappen.values()]) K0.opruimen(m, new Date(W.d.nu + OPRUIM));
      x.wacht = []; x.ids = new Set(); x.gezien = raakt.length; x.w = wereldVan(tekstVan(W.server)); if (x.m) x.m.naRonde(); return true;
    };
    x.tik = () => {
      x.w.elders = (id) => [x.w.centraal, ...x.w.mappen.values()].find((m) => m.items.has(id));
      const [wat, hs0] = tik(x, r, ++nr, x.teTerug); if (!hs0.length) return;
      const t = x.omgeving.tijdstip(), hs = hs0.map((h) => Object.assign({ t, tu: t }, h)); u.per[wat] = (u.per[wat] || 0) + 1; u.stappen++;
      for (const h of hs) { x.ids.add(h.id || h.b); for (const y of [h.van, h.bij, h.velden && h.velden.van, h.record && h.record.van]) if (y) x.ids.add(y); if (h.actie === 'bestandWeg') for (const y of [...x.w.mappen.get(h.b).items.keys(), ...x.w.mappen.get(h.b).lijsten.keys()]) x.ids.add(y); }
      spoor(x, 'tik ' + wat + ' ' + hs.map((h) => h.actie + ' ' + h.id + ' ' + (h.veld || '') + '=' + (h.nieuw || '')).join(' | ')); for (const h of hs) if (h.velden && h.velden.van) u.van.set(h.id, h.velden.van);
      x.net = W.d.nu; x.doe(hs); if (x.m) for (const id of Object.keys(x.logNu().verwacht)) u.verwacht.add(id.split(' ')[0]); { const y = T.find((q) => q !== x); y.bij(); for (const id of x.ids) { x.onv.add(id); if (!x.m) u.uit.add(id); if (y.onv.has(id)) u.vooruit.set(id, W.d.nu); } } for (const h of hs) if (h.actie === 'bestandWeg') x.w.mappen.delete(h.b);
      mappenBij(x.w);
    };
    x.open = async (opnieuw) => { spoor(x, 'open ' + opnieuw + (x.uitval ? ' UITVAL' : '')); x.zichtbaar = true; if (x.m && !opnieuw) await x.m.terug(); else if (x.aan) await x.maak().start(opnieuw === 'aan'); };
    x.dicht = async (hard) => { spoor(x, 'dicht ' + hard); x.zichtbaar = false; if (!x.m) return; if (!hard) x.m.verborgen(); await rust(); if (hard || r() < 0.3) { await vooruit(W, 20); x.bij(); x.m.stop(); x.m = null; } };
  }
  W.d.regels = [(p) => (r() < slecht ? kies(['gooi', 'verloren', status(503), status(500)]) : null)];
  for (let dag = 0; dag < DAGEN; dag++) for (let deel = 0; deel < 4; deel++) {
    slecht = gewoon ? 0 : r() < 0.3 ? 0.25 : 0.02; const x = kies(T), y = T.find((q) => q !== x), wie = samen && r() < 0.5 ? [x, y] : [x];
    for (const q of wie) {
      if (!samen) for (const p of T) { p.online = true; p.ronde(); }
      q.online = samen ? r() < 0.8 : true; q.uitval = !gewoon && r() < 0.1; q.ronde(); await q.open();
      if (!q.aan && dag >= 1) { q.aan = true; u.aan++; await q.open('aan'); } else if (q.aan && !gewoon && r() < 0.06) { q.aan = false; u.af++; if (q.m) q.m.stop(); q.m = null; }
      await vooruit(W, kies([1, 20, 90]) * 1000);
    }
    for (let i = 0; i < 6; i++) { const q = kies(wie); q.tik(); if (r() < 0.6) await vooruit(W, kies([1, 5, 40, 200]) * 1000); if (r() < 0.6) q.ronde(); }
    for (const q of wie) { if (!samen || r() < 0.8) { q.online = true; q.ronde(); } if (r() < 0.7) await vooruit(W, kies([1, 60, 1500]) * 1000); q.uitval = false; if (r() < 0.75) await q.dicht(!gewoon && r() < 0.3); }
    await vooruit(W, Math.round((3 + r() * 6) * 60) * MIN);
  }
  /* Tot rust: allebei open en online, een paar dagen niets doen. */
  slecht = 0; for (const x of T) { x.online = true; x.uitval = false; x.ronde(); const uit = !x.aan; x.aan = true; await x.open(uit ? 'aan' : undefined); }
  const gevonden = () => T.map((x) => x.logNu().gevonden || 0).join(); for (let i = 0; i < 3; i++) { await vooruit(W, 22 * UUR); for (const x of T) x.ronde(); } u.voor = gevonden(); await vooruit(W, 22 * UUR); for (const x of T) x.ronde(); await vooruit(W, 22 * UUR); u.na = gevonden();
  u.logs = T.map((x) => x.logNu()); for (const x of T) x.m.stop(); await rust(); u.T = T;
  return u;
}
const NAAM = { gewoon: 'gewoon gebruik (om de beurt, het netwerk doet het, de app wordt weggeklikt of gesloten): geen verschil, behalve na het terugtikken of nog eens doen van een keer',
  beurt: 'om de beurt, met uitval, afbreken en uit- en aanzetten: geen verschil zonder verklaring', door: 'door elkaar: beide toestellen wijzigen zonder elkaar te zien; geen verschil zonder verklaring' };
for (const soort of ['gewoon', 'beurt', 'door']) controle(NAAM[soort], async () => {
  const samen = soort === 'door', mis = [], per = {}, som = { stappen: 0, verschil: 0, botst: 0, wijzigingen: 0, niet: 0, bedoeld: 0, laat: 0, verwacht: 0, vooruit: 0, tegelijk: 0, ander: 0, nasleep: 0, uit: 0 };
  for (let z = 0; z < REEKSEN; z++) {
    const u = await reeks(z, soort), zeg = (t) => mis.push('reeks ' + z + ': ' + t); som.stappen += u.stappen; som.botst += u.botst.size; for (const k of Object.keys(u.per)) per[k] = (per[k] || 0) + u.per[k];
    u.logs.forEach((l, i) => {
      const wie = u.T[i].naam; som.verschil += l.gevonden || 0; som.wijzigingen += l.wijzigingen; som.verwacht += l.bedoeld.verwacht || 0; som.bedoeld += Object.values(l.bedoeld).reduce((a, b) => a + b, 0); for (const k of Object.keys(l.niet)) { som.niet += l.niet[k]; }
      for (const f of l.fouten) zeg(wie + ' FOUT ' + f.waar + ' ' + f.tekst); if (l.uit || u.T[i].uit.length) zeg(wie + ' uit ' + l.uit);
      const raakt = { laat: (d) => u.laat.has(wie + d.t + d.id), vooruit: (d) => u.bij(d).some((q) => d.t - (u.vooruit.get(q) || 0) < 3 * DAG), /* Tegelijk naar een andere plek verplaatst: de oude houdt er twee over, de tweede heet bij het overzetten met een 2 erachter. */
        tegelijk: (d) => u.bij(d).some((q) => u.botst.has(q)) || (samen && u.botst.has(d.id.replace(/2$/, ''))), ander: (d) => u.bij(d).some((q) => u.verwacht.has(q)), nasleep: (d) => u.logs[1 - i].verschil.some((e) => e.id === d.id && e.t < d.t), uit: (d) => u.bij(d).some((q) => u.uit.has(q)) };
      for (const d of l.verschil) { const w = (soort === 'gewoon' ? ['ander'] : Object.keys(raakt)).find((k) => raakt[k](d)); if (w) som[w]++; else zeg(wie + ' verschil ' + d.soort + ' ' + d.id + ' ' + d.veld + ' op ' + new Date(d.t).toISOString().slice(0, 16)); }
      if (l.kandidaten.length || !l.laatst || l.gemist) zeg(wie + ' niet tot rust ' + l.kandidaten.join(' ') + ' ' + l.laatst + ' ' + l.gemist); if (l.nu.wachtend) zeg(wie + ' nog te versturen');
      if (process.env.TOON) console.log('  reeks', z, wie, JSON.stringify({ niet: l.niet, gevonden: l.gevonden, bedoeld: l.bedoeld, aantal: l.aantal }));
    });
    if (u.voor !== u.na) zeg('blijft verschillen vinden: ' + u.voor + ' > ' + u.na); if (u.logs[0].aantal !== u.logs[1].aantal) zeg('niet evenveel: ' + u.logs.map((l) => l.aantal).join());
  }
  console.log('  ' + JSON.stringify(som) + ' ' + JSON.stringify(per)); /* Kwam alles wel voor? Anders zegt nul verschillen niets. */
  if (Object.keys(per).length < 17 || som.stappen < REEKSEN * DAGEN * 8 || som.wijzigingen < som.stappen / 3) mis.push('te weinig gebeurd');
  return gelijk(mis.length + ' ' + mis.slice(0, 12).join('\n'), '0 ');
});
klaar('samen');
