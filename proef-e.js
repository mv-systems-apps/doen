/* Toets met een echt backupbestand (stap D1 deel 3): een losse, tijdelijke testpagina naast de app.
   Leest een gekozen backup, rekent hem om naar de nieuwe sync, leest hem terug en vergelijkt veld voor veld. De code daarvoor is die uit
   doen.html zelf (proef-maak-e.py). Op het scherm en in de kopie komen alleen aantallen, veldnamen en vormen (een cijfer wordt 9, een
   letter a; van teksten alleen de lengte), nooit een naam of een tekst. De pagina bewaart niets, raakt de opslag van de app niet aan en
   heeft door zijn CSP geen toegang tot het netwerk. Alles wat op het scherm komt, gaat via textContent. */
const $ = (id) => document.getElementById(id);
const TEKSTVELD = ['naam', 'notitie', 'link', 'tags', 'lijst', 'van'];
const REDEN = { mist: 'ontbreekt', extra: 'te veel' };
let kopie = '';
/* De vorm van een waarde, zonder de inhoud. */
function vorm(veld, v) {
  if (!v) return 'leeg';
  return TEKSTVELD.indexOf(veld) !== -1 || v.length > 40 ? v.length + ' tekens' : v.replace(/[0-9]/g, '9').replace(/[a-z]/gi, 'a');
}
/* Gelijke regels bij elkaar, de meeste bovenaan: [tekst, aantal]. */
function bijElkaar(rij) {
  const uit = new Map();
  for (const t of rij) uit.set(t, (uit.get(t) || 0) + 1);
  return Array.from(uit).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}
const ms = (t) => (t < 10 ? t.toFixed(1).replace('.', ',') : String(Math.round(t))) + ' ms';
const getal = (n) => n.toLocaleString('nl-NL');
/* De inhoud van het bestand → { centraal, mappen }, of { fout }. */
function backupLezen(tekst) {
  const l = lokaalLezen(tekst), mappen = new Map();
  if (!l) return { fout: 'Dit bestand is geen leesbare backup van Doen.' };
  let centraal = null;
  for (const [n, t] of Object.entries(l.bestanden)) {
    const g = leesBestand(t), b = n === bestandsnaam('') ? '' : n.slice(5, -5);
    if (!g.ok) return { fout: 'Dit bestand is geen leesbare backup van Doen (' + g.reden + ').' };
    if (b) mappen.set(b, g.model); else centraal = g.model;
  }
  if (!centraal) return { fout: 'In deze backup ontbreekt de mappenlijst.' };
  return { centraal, mappen };
}
/* Eén tik op een item, vijftien keer: de middelste en de langste tijd van het bijwerken. */
function tikMeten(lezer, stand, records) {
  const item = records.find((r) => Synckern.veldWaarde(r, 'soort') === 'item'), tijden = [];
  if (!item) return null;
  let laag = null;
  for (let i = 0; i < 15; i++) {
    const ruw = [{ a: 'zet', id: item.id, v: 'prio', w: i % 2 ? 'hoog' : 'laag', h: Date.now() + i }], van = performance.now();
    const hs = Synckern.handelingenLees(ruw, 'proef001').hs;
    laag = laag ? Synckern.wachtlaagErbij(stand, laag, hs) : Synckern.wachtlaagVan(stand, hs);
    lezer.lees(stand, laag);
    tijden.push(performance.now() - van);
  }
  tijden.sort((a, b) => a - b);
  return [tijden[7], tijden[14]];
}
/* De hele toets: { kop, goed, rijen: [[naam, waarde, soort]] }. */
function toets(tekst) {
  const t0 = performance.now(), w = backupLezen(tekst);
  if (w.fout) return { kop: w.fout, goed: false, rijen: [] };
  const t1 = performance.now(), u = Overzet.overzet({ centraal: w.centraal, mappen: w.mappen, moment: Date.now() });
  const t2 = performance.now(), stand = Synckern.standNieuw(new Map(u.records.map((r) => [r.id, r]))), lezer = Terug.terugMaak(), terug = lezer.lees(stand, null);
  const t3 = performance.now(), v = Overzet.vergelijk(w, terug, u.verslag), a = u.verslag.aantal, rijen = [];
  const oudRecord = (d) => {
    const m = d.b ? w.mappen.get(d.b) : w.centraal, deel = SOORT_DEEL[d.soort];
    return m && m[deel].get(d.id);
  };
  const nieuwRecord = (d) => {
    const naar = (soort, b, id) => { const x = u.verslag.hernoemd.find((y) => y.soort === soort && y.b === b && y.id === id); return x ? x.naar : id; };
    const m = d.b ? terug.mappen.get(naar('map', '', d.b)) : terug.centraal;
    return m && m[SOORT_DEEL[d.soort === 'archief' ? 'item' : d.soort]].get(naar(d.soort, d.b, d.id));
  };
  const zeg = (d) => {
    if (REDEN[d.veld]) return d.soort + ' ' + REDEN[d.veld];
    const oud = oudRecord(d) || {}, nieuw = nieuwRecord(d) || {}, veldOud = d.soort === 'archief' ? { klaar: 'tijd', soort: 'wat', herhaalde: 'herhaal' }[d.veld] || d.veld : d.veld;
    return d.soort + ' · ' + d.veld + ': ' + vorm(d.veld, oud[veldOud]) + ' → ' + vorm(d.veld, nieuw[d.veld]);
  };
  for (const [naam, n] of [['Mappen', a.mappen], ['Lijsten', a.lijsten], ['Items open', a.open], ['Items gedaan', a.gedaan], ['Regels in Archief', a.archief]]) rijen.push([naam, getal(n)]);
  rijen.push(['Vergeleken', getal(v.aantal)]);
  if (u.verslag.mist.length) rijen.push(['Mapbestanden niet in deze backup', getal(u.verslag.mist.length), 'anders']);
  for (const [naam, n] of [['Dubbel, de nieuwste telt', a.dubbel], ['Al bij een item gedaan', a.gekoppeld], ['Nieuw kenmerk gekregen', u.verslag.hernoemd.length]]) if (n) rijen.push([naam, getal(n)]);
  for (const [t, n] of bijElkaar(v.verschil.map(zeg))) rijen.push(['Verschil: ' + t, getal(n), 'anders']);
  for (const [t, n] of bijElkaar(u.verslag.niet.map((x) => [x.soort, x.veld, x.reden].filter(Boolean).join(' · ')))) rijen.push(['Gemeld: ' + t, getal(n), 'anders']);
  const tik = tikMeten(lezer, stand, u.records);
  rijen.push(['Bestand lezen', ms(t1 - t0)], ['Omrekenen', ms(t2 - t1)], ['Teruglezen, eerste keer', ms(t3 - t2)]);
  if (tik) rijen.push(['Na een tik', ms(tik[0]) + ', langste ' + ms(tik[1])]);
  const n = v.verschil.length, m = u.verslag.niet.length + u.verslag.mist.length;
  return { kop: (n ? getal(n) + (n === 1 ? ' verschil' : ' verschillen') : 'Geen verschillen') + (m ? ', wel ' + getal(m) + ' gemeld' : ''), goed: !n && !m, rijen };
}
function toon(r) {
  $('uitslag').textContent = r.kop; $('uitslag').className = r.goed ? 'goed' : 'anders';
  const tabel = $('rijen'); tabel.textContent = '';
  for (const [naam, waarde, soort] of r.rijen) {
    const tr = document.createElement('tr');
    for (const t of [naam, waarde]) { const td = document.createElement('td'); td.textContent = t; if (soort) td.className = soort; tr.appendChild(td); }
    tabel.appendChild(tr);
  }
  kopie = ['Toets @VERSIE@ · ' + (/Android/.test(navigator.userAgent) ? 'telefoon' : 'laptop'), r.kop].concat(r.rijen.map((x) => x[0] + ': ' + x[1])).join('\n');
  $('kopie').disabled = !r.rijen.length;
}
$('kies').addEventListener('click', () => { $('bestand').value = ''; $('bestand').click(); });
$('bestand').addEventListener('change', async () => {
  const f = $('bestand').files[0];
  if (!f) return;
  $('uitslag').className = ''; $('uitslag').textContent = 'Bezig…'; $('rijen').textContent = ''; $('kopie').disabled = true;
  await new Promise((r) => setTimeout(r, 50)); // eerst Bezig… tonen
  try { toon(toets(await f.text())); }
  catch (e) { toon({ kop: 'De toets liep vast: ' + (e instanceof Error ? e.name + ' ' + ((e.stack || '').match(/:\d+:\d+/) || [''])[0] : 'onbekend'), goed: false, rijen: [] }); }
});
$('kopie').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(kopie); $('kopie').textContent = 'Gekopieerd'; } catch (e) { $('kopie').textContent = 'Kopiëren lukte niet'; }
  setTimeout(() => { $('kopie').textContent = 'Kopiëren'; }, 2000);
});
