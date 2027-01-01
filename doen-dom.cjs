/* Rooktest van doen.html in jsdom, met een gesimuleerde OneDrive:
     NODE_PATH=<map met jsdom en fake-indexeddb> node doen-dom.cjs
   (npm i jsdom fake-indexeddb). Met APP=<pad> een andere versie controleren.
   Dit is géén echte browser: geen opmaak, geen service worker, geen aanmelden bij
   Microsoft. Het test de samenwerking van scherm, lokale kopie, wachtrij en de
   synchronisatie met OneDrive (lezen, If-Match, 412, dagbackup). Exitcode 1 bij een fout.
   De tests staan per onderwerp in tests/dom-*.cjs, de gedeelde hulp in tests/hulp-dom.cjs. Een deel draaien:
   DEEL=5zB3 (nummer) of DEEL=archief (woord uit de titel); meerdere met komma's.
   Per onderwerp: ONDERWERP=sync (of sync,mappen) draait alleen die onderwerpen;
   ONDERWERP=alles draait elk onderwerp in een eigen proces, twee tegelijk (TEGELIJK=1: na elkaar; op GitHub vier), met een overzicht. */
'use strict';
const path = require('path');
const ONDERWERPEN = ["sync", "gegevens", "archief", "mappen", "lijsten", "lijsten2", "bewerken", "app"]; // lijsten in twee stukken (review 15 dec): het grootste onderwerp bepaalde de duur
const GEVRAAGD = (process.env.ONDERWERP || '').split(',').map((s) => s.trim()).filter(Boolean);

function overzicht(regels) {
  console.log('\nOverzicht per onderwerp:');
  for (const [o, g, f] of regels) console.log('  ' + (f ? 'FOUT' : 'ok  ') + '  ' + o.padEnd(9) + g + ' goed, ' + f + ' fout');
}

if (GEVRAAGD.length === 1 && GEVRAAGD[0] === 'alles') {
  /* Elk onderwerp een eigen proces: vers geheugen, en een vastloper raakt maar één onderwerp. Twee tegelijk (12 dec; de
     testomgeving heeft twee kernen), TEGELIJK=1 voor na elkaar. De langste eerst, zodat de twee banen ongeveer even lang
     zijn; de uitvoer komt per onderwerp in één stuk, het overzicht in de vaste volgorde. */
  const { spawn } = require('child_process');
  const tegelijk = Math.max(1, parseInt(process.env.TEGELIJK || '2', 10) || 2);
  const rij = ['lijsten', 'lijsten2', 'bewerken', 'mappen', 'sync', 'archief', 'app', 'gegevens'].filter((o) => ONDERWERPEN.includes(o)).concat(ONDERWERPEN.filter((o) => !['lijsten', 'bewerken', 'mappen', 'sync', 'archief', 'app', 'gegevens'].includes(o)));
  const uitkomst = new Map();
  const een = (o) => new Promise((klaar) => {
    const k = spawn(process.execPath, [__filename], { env: { ...process.env, ONDERWERP: o } }); let uit = '';
    k.stdout.on('data', (d) => { uit += d; }); k.stderr.on('data', (d) => { uit += d; });
    k.on('close', (code) => {
      process.stdout.write('== ' + o + '\n' + uit.split('\n').map((r) => r.split('\r').pop()).filter((r) => r.trim()).join('\n') + '\n');
      const m = uit.match(/(\d+) goed, (\d+) fout\s+\(/);
      const g = m ? +m[1] : 0, f = m ? +m[2] : 1;
      uitkomst.set(o, [o, g, f || (code !== 0 ? 1 : 0)]); klaar();
    });
  });
  const baan = async () => { while (rij.length) await een(rij.shift()); };
  Promise.all(Array.from({ length: tegelijk }, baan)).then(() => {
    const regels = ONDERWERPEN.map((o) => uitkomst.get(o)), fout = regels.filter((r) => r[2]).length;
    overzicht(regels);
    console.log((fout ? 'FOUT' : 'OK') + ': ' + regels.reduce((s, r) => s + r[1], 0) + ' goed, ' + regels.reduce((s, r) => s + r[2], 0) + ' fout  (alle onderwerpen)');
    process.exit(fout ? 1 : 0);
  });
} else {
const onbekend = GEVRAAGD.filter((o) => !ONDERWERPEN.includes(o));
if (onbekend.length) { console.log('FOUT: onbekend onderwerp ' + onbekend.join(',') + ' (kies uit ' + ONDERWERPEN.join(', ') + ' of alles)'); process.exit(1); }
const { APP, DELEN, telling, onbekendGezien, controle } = require('./tests/hulp-dom.cjs');

/* Komt een belofte nooit terug, dan loopt node leeg zonder uitslag: dat is een fout, geen stil goed. */
let afgemaakt = false;
process.on('exit', () => { if (!afgemaakt) { console.log('FOUT  de reeks is niet afgemaakt: een belofte kwam nooit terug'); process.exitCode = 1; } });
(async () => {
  const regels = []; let vg = 0, vf = 0;
  for (const o of (GEVRAAGD.length ? GEVRAAGD : ONDERWERPEN)) {
    await require('./tests/dom-' + o + '.cjs')();
    /* Geen scherm mag iets naar de sync sturen wat de sync niet kent (het zou stil niet bewaard worden). */
    { const rij = onbekendGezien(); controle('geen scherm stuurde de sync iets wat hij niet kent (' + o + ')', !rij.length, [...new Set(rij)].join(', ')); }
    const { goed, fout } = telling();
    regels.push([o, goed - vg, fout - vf]); vg = goed; vf = fout;
  }
  const { goed, fout } = telling();
  /* Met DEEL en niets gedraaid (tikfout, onbekend nummer): niet stil "OK". */
  if (DELEN.length && goed + fout === 0) { console.log('FOUT: geen enkel deel gevonden voor DEEL=' + DELEN.join(',')); afgemaakt = true; process.exit(1); }
  if (regels.length > 1 && !DELEN.length) overzicht(regels);
  console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (' + path.basename(path.dirname(APP)) + '/' + path.basename(APP) + (GEVRAAGD.length ? ', ' + GEVRAAGD.join(',') : '') + ')');
  afgemaakt = true;
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.log('FOUT  test kon niet draaien — ' + e.message + (process.env.STACK ? e.stack : '')); afgemaakt = true; process.exit(1); });
}
