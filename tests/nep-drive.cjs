'use strict';
/* De nagebootste OneDrive uit verkeer-tests.cjs, voor tests buiten dat bestand: nepDrive(nu, map) geeft er een met de klok op nu en de map van de nieuwe sync. */
const fs = require('fs'), path = require('path');
const bron = fs.readFileSync(path.join(__dirname, '..', 'verkeer-tests.cjs'), 'utf8');
const stuk = (begin, eind) => { const a = bron.indexOf(begin), b = bron.indexOf(eind, a); if (a < 0 || b < 0) throw new Error('niet gevonden: ' + begin); return bron.slice(a, b); };
const CODE = "'use strict'; let OP_NAAM = 0; const even = () => new Promise((r) => setImmediate(r)); " + stuk('const NUMMER = ', 'const even = ') + stuk('const tekstBytes', '/* Eén toestel: een eigen opslag') + '; return drive;';
module.exports = (nu, map) => new Function('KT', CODE.replace('/gegevens/1/', '/gegevens/' + map + '/'))(nu)();
