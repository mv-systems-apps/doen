# De proef van stap D3-0: maakt uit doen.html een kopie waarin de schermen lezen en schrijven via de nieuwe sync, terwijl de oude sync de bestanden doet.
# Draaien vanuit de hoofdmap; daarna APP=proef-schermen.html ONDERWERP=.. DEEL=.. node doen-dom.cjs. De kopie hoort niet in git. Voor een echte browser moet de hash in de CSP nog mee.
import re
s=open('doen.html',encoding='utf-8').read()
def ver(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
ver("""  let m = modellen.get(b);
  if (m || !mapNodig(b)) return m || null;
  m = bouwMapModel(b);""","""  let m = modellen.get(b);
  if (m || !mapNodig(b)) return m || null;
  if (!P.oud) { m = P.M.get(b); if (!m) { proefGelijk(); m = P.M.get(b); } if (m) { modellen.set(b, m); return m; } }
  m = bouwMapModel(b);""")
ver("function dubbelNagaan() {\n","function dubbelNagaan() {\n  if (!P.oud) return;\n")
ver("function bouwModel() {\n","function bouwModel() { P.oud = true; try { bouwModelOud(); P.C = centraalModel; } finally { P.oud = false; } proefGelijk(); afgeleid(); }\nfunction bouwModelOud() {\n")
i=s.index("  wachtrij.push(...nieuw);\n  /* Per bestand op zijn eigen model"); j=s.index("  if (nieuw.some((h) => h.soort === 'map')) mapRegelsBij();",i)
s=s[:i]+"  proefHandelen(nieuw);\n"+s[j:]
ver("function metDoel(hs, b) {","""const P = { oud: false, C: null, M: new Map(), stand: null, lezer: null, h: 1e6, kid: new Map(), terug: new Map(), niet: [], mis: [], gelijk: [] };
function proefDoe(hs) {
  const SK = Synckern;
  for (let i = 0; i < hs.length; i += 200) {
    const deel = hs.slice(i, i + 200).map((h) => Object.assign({ h: ++P.h }, h)), l = SK.handelingenLees(deel, 'proefaa1');
    if (l.hs.length !== deel.length) P.mis.push('ongeldig ' + JSON.stringify(deel).slice(0, 300));
    SK.standBijwerken(P.stand, SK.rondeVan(P.stand, l.hs));
  }
}
function proefLees() {
  const u = P.lezer.lees(P.stand, null), C = P.C || leegModel();
  centraalModel = Object.assign({}, u.centraal, { instellingen: C.instellingen, extra: C.extra, opgelost: C.opgelost, kapot: C.kapot, nu: C.nu });
  P.M = new Map(Array.from(u.mappen, ([b, m]) => [b, Object.assign({}, m, { centraal: C.instellingen, nu: C.nu })]));
  for (const b of Array.from(modellen.keys())) if (P.M.has(b)) modellen.set(b, P.M.get(b)); else modellen.delete(b);
}
/* De oude gegevens (kopie en wachtrij) zijn opnieuw opgebouwd: de nieuwe stand daaraan gelijk maken, zoals het meelopen. */
function proefGelijk() {
  if (!P.C) return;
  if (!P.stand) { P.stand = Synckern.standNieuw(new Map()); P.lezer = Terug.terugMaak(); }
  const scherm = centraalModel, mappen = new Map();
  P.oud = true; centraalModel = P.C;
  try { for (const b of new Set(Array.from(kopieen.keys()).concat(Array.from(mapDoel.wacht)))) if (!mapDoel.weg.has(b)) mappen.set(b, bouwMapModel(b)); }
  finally { P.oud = false; centraalModel = scherm; }
  const u = Meeloop.vergelijk({ oud: { centraal: P.C, mappen }, stand: P.stand, laag: null, moment: tijdstipTekst(new Date()), tijd: Date.now(), eerder: () => true });
  P.gelijk.push(...u.verschil.filter((d) => d.veld !== 'mist').map((d) => d.soort + ' ' + d.id + ' ' + d.veld));
  proefDoe(u.handelingen);
  P.terug.clear();
  for (const [b, m] of [['', P.C]].concat(Array.from(mappen))) for (const r of m.items.values()) if (r.van && r.klaar) P.terug.set(b + '/' + r.van + '.' + r.datum, r.id);
  proefLees();
}
function proefHandelen(nieuw) {
  /* Een gedane keer heet in de nieuwe sync naar de actie en zijn datum; de schermen geven hem een eigen kenmerk. */
  for (const h of nieuw) if (h.actie === 'nieuw' && h.soort === 'item' && h.bij && h.velden.van) P.kid.set(h.id, h.velden.van + '.' + (h.velden.datum || ''));
  const naar = (h) => (P.kid.has(h.id) && !(h.actie === 'nieuw') && P.stand && Synckern.isLevend(Synckern.recordVan(P.stand, null, P.kid.get(h.id))) ? Object.assign({}, h, { id: P.kid.get(h.id) }) : h);
  const hs = nieuw.map(naar), oud = { centraal: centraalModel, mappen: { get: modelVan } }, SK = Synckern;
  if (P.stand) {
    const u = Vertaal.vertaal({ hs, stand: P.stand, laag: null, moment: tijdstipTekst(new Date()), oud, nieuwId: nieuweId });
    for (const n of u.niet) P.niet.push([n.actie, n.soort, n.veld, n.reden].join(' '));
    proefDoe(u.handelingen);
    for (const d of Vertaal.nagaan({ vertaald: u, stand: P.stand, laag: null, oud })) P.mis.push(d.soort + ' ' + d.id + ' ' + d.veld);
  }
  /* Terug naar het kenmerk dat de oude bestanden gebruiken. */
  wachtrij.push(...nieuw.map((h) => { const o = h.soort === 'item' && P.terug.get(doelVan(h) + '/' + h.id); return o ? Object.assign({}, h, { id: o }) : h; }));
  if (P.stand) proefLees();
  for (const b of new Set(nieuw.map(doelVan))) if (b && !modellen.has(b)) modellen.set(b, P.M.get(b) || leegModel());
}
function metDoel(hs, b) {""")
ver("  get gekozen() { return gekozen; },","  get proef() { return P; }, get gekozen() { return gekozen; },")
open('proef-schermen.html','w',encoding='utf-8').write(s)
