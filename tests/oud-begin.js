/* Alleen voor de tests: de gegevens van de oude app als begin van de nieuwe sync (hulp-dom.cjs plakt dit in de app). */
/* De gewone gegevens zoals de app ze toont: de kopieën met de wachtende wijzigingen erin. Een map die nooit op dit apparaat kwam, wordt
   nu gehaald; lukt dat niet, dan een fout: het begin wacht dan en probeert het later nog eens. */
async function proefBegin() {
  const alle = await proefGewoneOpslag(), kopie = alle && alle.get('kopie');
  if (!kopie) return null;
  let rij = metKenmerk(alle.get('wachtrij') || []), lijst = null;
  const doe = (model, b) => {
    const { alias } = pasAllesToe(model, rij.filter((h) => doelVan(h) === b));
    if (alias.size) rij = rij.map((h) => vervangIds(h, alias));
    return model;
  };
  const haal = async (b) => {
    const nietTeHalen = (reden) => Object.assign(new Error('een map komt niet'), { reden }), weg = (e) => { throw e && e.meeNet ? nietTeHalen('netwerk') : e; };
    lijst = lijst || await meeLijst().catch(weg);
    if (!lijst) throw nietTeHalen('storing');
    if (!lijst.has(bestandsnaam(b))) return ''; // een nieuwe map krijgt pas een bestand als er iets in komt
    const tekst = await meeBestand(lijst, b).catch(weg);
    if (tekst === null) throw nietTeHalen('storing');
    return tekst;
  };
  /* De kopie van dit apparaat; is die er niet of niet te lezen, dan het bestand van OneDrive. Alleen een map zonder bestand is leeg (null). Is
     ook het bestand niet te lezen, dan niet beginnen: anders was die map straks op elk apparaat leeg. */
  const lees = async (b, k) => {
    const goed = (g) => (g.ok && (!b || g.model.map) ? g.model : null), hier = k && goed(leesBestand(k.tekst));
    if (hier) return hier;
    const tekst = await haal(b), daar = tekst && goed(leesBestand(tekst));
    if (tekst && !daar) throw Object.assign(new Error('een bestand is niet te lezen'), { reden: 'onleesbaar' });
    return daar || null;
  };
  const hoofd = await lees('', kopie), mappen = new Map();
  if (!hoofd) return null;
  const centraal = doe(hoofd, '');
  for (const [b, c] of centraal.mappen) mappen.set(b, doe(await lees(b, alle.get('kopie_' + b)) || Object.assign(leegModel(), { map: { id: b, naam: c.naam } }), b));
  /* Niets is geen begin (dan wacht de app op een ander apparaat): één item, dat start() meteen weer weggooit. */
  if (![centraal, ...mappen.values()].some((m) => m.items.size + m.lijsten.size + m.archief.size) && !centraal.mappen.size) centraal.items.set('zaad0', { id: 'zaad0', naam: 'Begin' });
  return { centraal, mappen };
}
