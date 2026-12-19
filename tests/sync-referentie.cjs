'use strict';
/* Referentie voor de synckern: een tweede, onafhankelijke uitwerking van de regeltabel, geschreven door een reviewer
   die de code van de kern niet kende. Bewust simpel en traag. sync-tests.cjs vergelijkt de kern hiermee, vanaf de
   ruwe handelingen. Plekken waar de regeltabel bij het schrijven liet raden staan als "RAAD n" gemarkeerd; die zijn
   daarna in de regeltabel vastgelegd. Na het schrijven aangepast, alleen aan besluiten die de regels zelf veranderden:
   de kleurenlijst staat hier uitgeschreven, een poort is hooguit 65535, en een bestand met iets wat nog niet gebouwd
   is, is niet toepasbaar. Verandert een regel, dan wordt dit bestand met de hand en los van de kern bijgewerkt. */

const HLC_MAX = 4102444800000;

// ---- hulpjes
function isTekst(x) { return typeof x === 'string'; }
function welgevormd(s) {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDBFF) {
      const d = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
      if (d >= 0xDC00 && d <= 0xDFFF) { i++; continue; }
      return false;
    }
    if (c >= 0xDC00 && c <= 0xDFFF) return false;
  }
  return true;
}
function bytes(s) { // alleen voor welgevormde tekst
  let n = 0;
  for (const ch of s) { const c = ch.codePointAt(0); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; }
  return n;
}
function cps(s) { const r = []; for (let i = 0; i < s.length; i++) { const c = s.codePointAt(i); r.push(c); if (c > 0xFFFF) i++; } return r; }
function cmpCodepunt(a, b) { // -1, 0, 1 in codepunt-volgorde
  const x = cps(a), y = cps(b);
  for (let i = 0; i < x.length && i < y.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return x.length === y.length ? 0 : x.length < y.length ? -1 : 1;
}

// ---- sleutel
function hlcGeldig(h) { return typeof h === 'number' && Number.isInteger(h) && h > 0 && h <= HLC_MAX; }
function profielGeldig(p) { return isTekst(p) && (p === 'omzet' || /^[a-z1-9][a-z0-9]{7}$/.test(p)) && !/\n/.test(p); }
function sleutelUitTekst(t) { // RAAD 12: alleen canoniek decimaal, geen voorloopnul, geen teken
  if (!isTekst(t)) return null;
  const k = t.indexOf('.');
  if (k < 0) return null;
  const a = t.slice(0, k), p = t.slice(k + 1);
  if (!/^[1-9][0-9]*$/.test(a) || /\n/.test(a) || a.length > 13) return null;
  const h = Number(a);
  if (!hlcGeldig(h) || !profielGeldig(p)) return null;
  return [h, p];
}
function sleutelCmp(h1, p1, h2, p2) { return h1 !== h2 ? (h1 < h2 ? -1 : 1) : cmpCodepunt(p1, p2); }

// ---- kalender (met Date in UTC, alleen als rekenhulp)
function jaarOk(j) { return j >= 1 && j <= 9999; }
function dagBestaat(j, m, d) {
  if (!jaarOk(j) || m < 1 || m > 12 || d < 1) return false;
  const schrikkel = (j % 4 === 0 && j % 100 !== 0) || j % 400 === 0;
  const len = [31, schrikkel ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  return d <= len;
}
function weekdagJan1(j) { const d = new Date(Date.UTC(2000, 0, 1)); d.setUTCFullYear(j, 0, 1); return d.getUTCDay(); }
function weken53(j) {
  const w = weekdagJan1(j), schrikkel = (j % 4 === 0 && j % 100 !== 0) || j % 400 === 0;
  return w === 4 || (schrikkel && w === 3);
}
function isDag(s) { const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(s); return !!m && !/\n/.test(s) && dagBestaat(+m[1], +m[2], +m[3]); }
function isWeek(s) {
  const m = /^([0-9]{4})-W([0-9]{2})$/.exec(s); if (!m || /\n/.test(s)) return false;
  const j = +m[1], w = +m[2];
  return jaarOk(j) && w >= 1 && (w <= 52 || (w === 53 && weken53(j)));
}
function isMaand(s) { const m = /^([0-9]{4})-([0-9]{2})$/.exec(s); return !!m && !/\n/.test(s) && jaarOk(+m[1]) && +m[2] >= 1 && +m[2] <= 12; }
function isKwartaal(s) { const m = /^([0-9]{4})-K([1-4])$/.exec(s); return !!m && !/\n/.test(s) && jaarOk(+m[1]); }
function isJaar(s) { return /^[0-9]{4}$/.test(s) && !/\n/.test(s) && jaarOk(+s); }
function isPeriode(s) { return isTekst(s) && (isDag(s) || isWeek(s) || isMaand(s) || isKwartaal(s) || isJaar(s)); }
function isTijdstip(s) {
  if (!isTekst(s) || s.length !== 16 || s[10] !== 'T' || s[13] !== ':') return false;
  const u = s.slice(11, 13), m = s.slice(14, 16);
  if (!/^[0-9]{2}$/.test(u) || !/^[0-9]{2}$/.test(m)) return false;
  return isDag(s.slice(0, 10)) && +u <= 23 && +m <= 59;
}

// ---- id
function isId(s) {
  if (!isTekst(s) || s.length > 45) return false;
  const d = s.split('.');
  if (d.length > 4) return false;
  if (!/^[a-z1-9][a-z0-9]{2,11}$/.test(d[0]) || /\n/.test(d[0])) return false;
  for (let i = 1; i < d.length; i++) if (!isPeriode(d[i])) return false;
  return true;
}
function isVraagId(s) { // RAAD 4: de grens van 45 tekens geldt voor het id-deel, niet voor de nullen ervoor
  if (!isTekst(s)) return false;
  if (s === '000' || s === '0000' || s === '00000') return true;
  if (s[0] !== '0') return false;
  if (isId(s.slice(1))) return true;
  return s[1] === '0' && isId(s.slice(2));
}
function isVeldnaam(s) {
  if (!(isTekst(s) && /^[a-zA-Z][a-zA-Z0-9.]{0,39}$/.test(s) && !/\n/.test(s))) return false;
  if (s.startsWith('vink.')) { // G: regel = 8 hex-tekens (RAAD: kleine letters), volgnr 1..999 zonder voorloopnul
    const d = s.split('.'); return d.length === 3 && /^[0-9a-f]{8}$/.test(d[1]) && /^[1-9][0-9]{0,2}$/.test(d[2]);
  }
  if (s.startsWith('link.')) return /^[a-z0-9]{4}$/.test(s.slice(5));
  return true;
}

// ---- waarden
const VERBODEN = c => c <= 0x1F || (c >= 0x7F && c <= 0x9F) || c === 0x2028 || c === 0x2029;
function isNaam(s) { return isTekst(s) && welgevormd(s) && bytes(s) <= 1000 && !cps(s).some(VERBODEN); }
function isTags(s) {
  if (!isTekst(s) || !welgevormd(s)) return false;
  if (s === '') return true;
  if (bytes(s) > 1000) return false;
  for (const t of s.split(' ')) {
    const c = cps(t);
    if (c[0] !== 0x23) return false;
    const rest = c.slice(1);
    if (rest.length < 1 || rest.length > 50) return false;
    if (rest.some(x => x === 0x23 || x === 0x20 || VERBODEN(x))) return false;
  }
  return true;
}
function isLink(s) {
  if (!isTekst(s) || s.length > 2000) return false;
  if (!s.startsWith('https://')) return false;
  let r = s.slice(8);
  // host tot aan eerste : / ? #
  let k = 0; while (k < r.length && !':/?#'.includes(r[k])) k++;
  const host = r.slice(0, k); r = r.slice(k);
  const labels = host.split('.');
  if (labels.length < 2) return false;
  for (const l of labels) {
    if (l.length < 1 || l.length > 63) return false;
    for (const ch of l) if (!'abcdefghijklmnopqrstuvwxyz0123456789-'.includes(ch)) return false;
    if (l[0] === '-' || l[l.length - 1] === '-') return false;
  }
  const top = labels[labels.length - 1];
  if (!'abcdefghijklmnopqrstuvwxyz'.includes(top[0])) return false;
  if (r[0] === ':') {
    let n = 1; while (n < r.length && '0123456789'.includes(r[n])) n++;
    if (n - 1 < 1 || n - 1 > 5) return false;
    if (Number(r.slice(1, n)) > 65535) return false;
    r = r.slice(n);
  }
  if (r === '') return true;
  if (!'/?#'.includes(r[0])) return false;
  const MAG = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~:/?#[]@!$&'()*+,;=%{}|^";
  for (let i = 0; i < r.length; i++) if (!MAG.includes(r[i])) return false;
  return true;
}
function isLinkvolgorde(s) {
  if (s === '') return true;
  const d = s.split(' ');
  return d.length <= 9 && d.every(x => /^[a-z0-9]{4}$/.test(x) && !/\n/.test(x));
}
const KLEUREN = ['leisteen', 'kobalt', 'paars', 'framboos', 'steenrood', 'oker', 'groen', 'groenblauw']; // uit de regeltabel, hoofdstuk M
const HERHAAL = ['week', 'maand', 'kwartaal', 'halfjaar', 'jaar'];
const SOORTEN = ['context', 'map', 'lijst', 'item'];
const een = s => s === '1';
const tijd = s => isTijdstip(s);
const TABEL = {
  context: s => isId(s) || isVraagId(s), map: s => isId(s) || isVraagId(s), lijst: s => isId(s) || isVraagId(s),
  linkvolgorde: isLinkvolgorde,
  weg: tijd, klaar: tijd, gemaakt: tijd,
  kleur: s => KLEUREN.includes(s),
  tags: isTags,
  fav: een, herhaalNa: een, vast: een, inbox: een, volg: een, permanent: een,
  prio: s => s === 'hoog' || s === 'laag',
  aard: s => s === 'actie' || s === 'notitie',
  datum: isPeriode,
  herhaal: s => HERHAAL.includes(s), herhaalde: s => HERHAAL.includes(s),
  maanddag: s => /^([1-9]|[12][0-9]|3[01])$/.test(s) && !/\n/.test(s), // RAAD 10: zonder voorloopnul
  uitgesteld: s => s === '1' || isDag(s),
  van: s => isId(s), // RAAD: "een id, ook een afgeleid id" = geen ?-id
};
// uitkomst: 'ok' | 'veldnaam' | 'waarde' | 'nogniet' | 'soort'
function veldOordeel(naam, w) {
  if (!isVeldnaam(naam)) return 'veldnaam';
  if (naam === 'soort') return 'soort';
  // A1: tekstvelden, vinkvelden en volgorde zijn nog niet gebouwd
  if (naam === 'naam' || naam === 'notitie' || naam === 'volgorde' || naam.startsWith('link.') || naam.startsWith('vink.')) return 'nogniet';
  if (!isTekst(w) || !welgevormd(w) || bytes(w) > 100000) return 'waarde';
  if (w === '') return 'ok';
  if (Object.prototype.hasOwnProperty.call(TABEL, naam)) return TABEL[naam](w) ? 'ok' : 'waarde';
  return 'ok'; // onbekend veld: bewaard
}

// ---- lezen van één element
// uitkomst: {t:'rommel'} | {t:'onbekend'} | {t:'vervalt', cat} | {t:'geldt', a, id, hlc, p, soort?, velden:[[n,w]], veldVervallen:[[n,cat]]}
function leesElement(x, bestandsProfiel) {
  if (x === null || typeof x !== 'object' || Array.isArray(x)) return { t: 'rommel' };
  const eigen = k => Object.prototype.hasOwnProperty.call(x, k) ? x[k] : undefined;
  const a = eigen('a');
  if (!isTekst(a)) return { t: 'rommel' };
  if (!['nieuw', 'zet', 'noem', 'vink', 'volgorde'].includes(a)) return { t: 'onbekend' };
  const h = eigen('h');
  if (!hlcGeldig(h)) return { t: 'vervalt', cat: 'sleutel' };
  let p = eigen('p');
  if (p === undefined) p = bestandsProfiel;
  if (!profielGeldig(p)) return { t: 'vervalt', cat: 'sleutel' };
  // volgorde van redenen: door de specificatie niet bepaald (RAAD 32); hier gelijkgetrokken met de kern
  if (a === 'noem' || a === 'vink' || a === 'volgorde') return { t: 'vervalt', cat: 'nogniet' };
  const id = eigen('id');
  if (!isId(id)) return { t: 'vervalt', cat: 'id' };
  if (a === 'zet') {
    const v = eigen('v'), w = eigen('w');
    if (!isTekst(v)) return { t: 'vervalt', cat: 'veldnaam' };
    const o = veldOordeel(v, w);
    if (o !== 'ok') return { t: 'vervalt', cat: o };
    return { t: 'geldt', a, id, hlc: h, p, velden: [[v, w]], veldVervallen: [] };
  }
  const s = eigen('s');
  if (!isTekst(s) || !SOORTEN.includes(s)) return { t: 'vervalt', cat: 'soort' };
  const v = eigen('v');
  const velden = [], veldVervallen = [];
  if (v !== undefined) {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) return { t: 'vervalt', cat: 'vorm' };
    for (const n of Object.keys(v)) {
      const o = veldOordeel(n, v[n]);
      if (o === 'ok') velden.push([n, v[n]]); else veldVervallen.push([n, o]);
    }
  }
  return { t: 'geldt', a, id, hlc: h, p, soort: s, velden, veldVervallen };
}
function leesLog(hs, bestandsProfiel) {
  const uit = { toepasbaar: true, geldig: [], vervallen: [], rommel: 0 };
  if (!Array.isArray(hs)) return { toepasbaar: false, geldig: [], vervallen: [], rommel: 0 };
  for (let i = 0; i < hs.length; i++) {
    const r = leesElement(hs[i], bestandsProfiel); r.i = i;
    if (r.t === 'onbekend') uit.toepasbaar = false;
    else if (r.t === 'vervalt' && r.cat === 'nogniet') { uit.toepasbaar = false; uit.vervallen.push(r); }
    else if (r.t === 'geldt' && r.veldVervallen.some(x => x[1] === 'nogniet')) { uit.toepasbaar = false; uit.geldig.push(r); }
    else if (r.t === 'rommel') uit.rommel++;
    else if (r.t === 'vervalt') uit.vervallen.push(r);
    else uit.geldig.push(r);
  }
  if (!uit.toepasbaar) { uit.geldig = []; }
  return uit;
}

// ---- de stand: Map id -> Map veld -> [waarde, hlc, profiel]; puur een functie van de VERZAMELING geldige handelingen
function stand(geldigen) {
  const st = new Map();
  for (const g of geldigen) {
    if (!st.has(g.id)) st.set(g.id, new Map());
    const r = st.get(g.id);
    const zet = (n, w, laagsteWint) => {
      const o = r.get(n);
      if (!o) { r.set(n, [w, g.hlc, g.p]); return; }
      let c = sleutelCmp(g.hlc, g.p, o[1], o[2]);
      if (laagsteWint) c = -c;
      if (c > 0 || (c === 0 && cmpCodepunt(w, o[0]) > 0)) r.set(n, [w, g.hlc, g.p]);
    };
    if (g.a === 'nieuw') zet('soort', g.soort, true);
    for (const [n, w] of g.velden) zet(n, w, false);
  }
  return st;
}
function standTekst(st) { // canonieke tekst om te vergelijken
  const ids = [...st.keys()].sort();
  return JSON.stringify(ids.map(id => [id, [...st.get(id).entries()].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)]));
}

module.exports = { HLC_MAX, welgevormd, bytes, cps, cmpCodepunt, hlcGeldig, profielGeldig, sleutelUitTekst, sleutelCmp,
  isDag, isWeek, isMaand, isKwartaal, isJaar, isPeriode, isTijdstip, isId, isVraagId, isVeldnaam, isNaam, isTags, isLink,
  isLinkvolgorde, veldOordeel, leesElement, leesLog, stand, standTekst, KLEUREN, TABEL, HERHAAL, SOORTEN, weken53 };
