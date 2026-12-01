/* Hulp voor de rooktest (doen-dom.cjs): een korte regelschrijfwijze met namen
   (soort;naam;veld=waarde) voor testgegevens, omgezet naar en van doen.json met
   id's. Zo blijven de verwachtingen leesbaar. Alleen voor de tests.
     instelling;afgerond;bewaren=1m
     actie;Schilder bellen;datum=2026-12;herhaal=maand
     archief;Ramen lappen;tijd=2026-11-20T15:30
   Het deel heet sinds 51C (1 dec) archief, daarvoor gedaan; zo draaien de tests ook op de oude code. */
const FORMAAT = /const FORMAAT = '([^']+)'/.exec(require('fs').readFileSync(process.env.APP || require('path').join(__dirname, 'doen.html'), 'utf8'))[1];
const ARCH = FORMAAT >= '1352909-51C' ? 'archief' : 'gedaan';

function regelsNaarJson(tekst) {
  const d = { versie: FORMAAT, instellingen: {}, items: {}, [ARCH]: {} };
  let n = 0;
  const id = (p) => p + String(++n).padStart(4, '0');
  for (const regel of tekst.split(/\r?\n/)) {
    if (!regel.trim()) continue;
    const [soort, naam, ...rest] = regel.split(';');
    const v = {};
    for (const x of rest) { const i = x.indexOf('='); v[x.slice(0, i)] = x.slice(i + 1); }
    if (soort === 'instelling') { d.instellingen[naam === 'archief' || naam === 'gedaan' ? ARCH : naam] = v; continue; }
    const o = Object.assign({ naam }, v);
    if (soort === 'archief' || soort === 'gedaan') d[ARCH][id('h')] = o; else d.items[id('c')] = o;
  }
  if (!Object.keys(d[ARCH]).length) delete d[ARCH];
  return JSON.stringify(d);
}

function jsonNaarRegels(tekst) {
  const d = JSON.parse(tekst);
  const uit = [];
  for (const n of Object.keys(d.instellingen || {})) uit.push(['instelling', n === 'gedaan' ? 'archief' : n].concat(Object.keys(d.instellingen[n]).map((k) => k + '=' + d.instellingen[n][k])).join(';'));
  for (const [deel, soort] of [['items', 'actie'], [ARCH, 'archief']]) {
    for (const id of Object.keys(d[deel] || {})) {
      const o = d[deel][id];
      uit.push([soort, o.naam].concat(Object.keys(o).filter((k) => k !== 'naam').map((k) => k + '=' + o[k])).join(';'));
    }
  }
  return uit.join('\n') + (uit.length ? '\n' : '');
}

module.exports = { regelsNaarJson, jsonNaarRegels, FORMAAT };
