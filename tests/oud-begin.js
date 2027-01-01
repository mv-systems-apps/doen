/* Alleen voor de tests: het begin op OneDrive uit de gegevens die de test in de vorm van de oude app klaarzette (hulp-dom.cjs zet ze in de
   opslag en plakt dit in de app). Geeft { centraal, mappen }, of null. */
function syncGewoneOpslag() {
  return db().then((d) => new Promise((ja, nee) => {
    const st = d.transaction('kv').objectStore('kv'), namen = st.getAllKeys(), waarden = st.getAll();
    waarden.onsuccess = () => ja(new Map(namen.result.map((k, i) => [k, waarden.result[i]])));
    waarden.onerror = () => nee(waarden.error);
  }));
}
async function syncBegin() {
  const alle = await syncGewoneOpslag(), kopie = alle && alle.get('kopie');
  if (!kopie) return null;
  let rij = (alle.get('wachtrij') || []).map((h) => Object.assign({ hid: willekeurig(6) }, h));
  const doe = (model, b) => {
    const { alias } = pasAllesToe(model, rij.filter((h) => doelVan(h) === b));
    if (alias.size) rij = rij.map((h) => vervangIds(h, alias));
    return model;
  };
  const lees = (k) => {
    if (!k) return null;
    const g = leesBestand(k.tekst);
    if (!g.ok) throw Object.assign(new Error('een bestand is niet te lezen'), { reden: 'onleesbaar' });
    return g.model;
  };
  const hoofd = lees(kopie), mappen = new Map();
  if (!hoofd) return null;
  const centraal = doe(hoofd, '');
  for (const [b, c] of centraal.mappen) mappen.set(b, doe(lees(alle.get('kopie_' + b)) || Object.assign(leegModel(), { map: { id: b, naam: c.naam } }), b));
  /* Niets is geen begin (dan wacht de app op een ander apparaat): één item, dat start() meteen weer weggooit. */
  if (![centraal, ...mappen.values()].some((m) => m.items.size + m.lijsten.size + m.archief.size) && !centraal.mappen.size) centraal.items.set('zaad0', { id: 'zaad0', naam: 'Begin' });
  return { centraal, mappen };
}
const syncEerste = async () => { const b = await syncBegin(); return b ? Overzet.overzet({ centraal: b.centraal, mappen: b.mappen, moment: Date.now() }).records : []; };
