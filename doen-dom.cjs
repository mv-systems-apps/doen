/* Rooktest van doen.html in jsdom, met een gesimuleerde OneDrive:
     NODE_PATH=<map met jsdom en fake-indexeddb> node doen-dom.cjs
   (npm i jsdom fake-indexeddb). Met APP=<pad> een andere versie controleren.
   Dit is géén echte browser: geen opmaak, geen service worker, geen aanmelden bij
   Microsoft. Het test de samenwerking van scherm, lokale kopie, wachtrij en de
   synchronisatie met OneDrive (lezen, If-Match, 412, dagbackup). Exitcode 1 bij een fout.
   De tests staan per onderwerp in tests/dom-*.cjs, de gedeelde hulp in tests/hulp-dom.cjs. Een deel draaien:
   DEEL=5zB3 (nummer) of DEEL=archief (woord uit de titel); meerdere met komma's. */
'use strict';
const path = require('path');
const { APP, DELEN, telling } = require('./tests/hulp-dom.cjs');
const ONDERWERPEN = ["sync", "gegevens", "archief", "mappen", "lijsten", "bewerken", "app"];

(async () => {
  for (const o of ONDERWERPEN) await require('./tests/dom-' + o + '.cjs')();
  const { goed, fout } = telling();
  /* Met DEEL en niets gedraaid (tikfout, onbekend nummer): niet stil "OK". */
  if (DELEN.length && goed + fout === 0) { console.log('FOUT: geen enkel deel gevonden voor DEEL=' + DELEN.join(',')); process.exit(1); }
  console.log((fout ? 'FOUT' : 'OK') + ': ' + goed + ' goed, ' + fout + ' fout  (' + path.basename(path.dirname(APP)) + '/' + path.basename(APP) + ')');
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.log('FOUT  test kon niet draaien — ' + e.message + (process.env.STACK ? e.stack : '')); process.exit(1); });
