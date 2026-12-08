// scripts/stimme_check.js — spricht die Pflanze, was ihre Messwerte hergeben? (v33.98, erste Scheibe)
// Liest die ECHTEN Funktionen aus index.html (kein Nachbau) und fuehrt die reine Rechnung aus:
// gsStimmeUrteil (Zustand aus verletzten Regeln) und _gsStimmeSatz (Satz je Zustand).
// Gegenproben: ohne Sensor nie „gut"; eine unbekannte Messgroesse nie „gut"; Wasser vor Licht.
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function ausziehen(name) {
  const i = html.indexOf('\nfunction ' + name + '(');
  if (i < 0) throw new Error('Funktion fehlt: ' + name);
  const e = html.indexOf('\n}\n', i);
  return html.slice(i + 1, e + 2);
}
const src = ['gsStimmeUrteil', '_gsStimmeSatz'].map(ausziehen).join('\n');
// _gsSatz ist in der App ein Durchreicher der Uebersetzung; hier gibt er die deutsche Vorlage zurueck.
const sb = {};
new Function('_gsSatz', 'sb', src + '\nsb.urteil = gsStimmeUrteil; sb.satz = _gsStimmeSatz;')((s) => s, sb);
const urteil = sb.urteil, satz = sb.satz;

let rot = 0, gruen = 0;
function pruefe(name, ist, soll) {
  if (JSON.stringify(ist) === JSON.stringify(soll)) gruen++;
  else { rot++; console.log('!! ' + name + ': ist ' + JSON.stringify(ist) + ', soll ' + JSON.stringify(soll)); }
}

// Urteil
pruefe('ohne Sensor ist nie gut', urteil([], 0, 0, 0), 'nicht_geprueft');
pruefe('Sensor ohne plausiblen Wert ist nicht gut', urteil([], 1, 0, 2), 'nicht_geprueft');
pruefe('alles erfuellt ist gut', urteil([], 1, 2, 0), 'gut');
pruefe('erfuellt + unklar ist teilweise', urteil([], 1, 1, 1), 'teilweise');
pruefe('zu wenig Feuchte', urteil([{ metric: 'soil_moisture', op: 'below' }], 1, 0, 0), 'zu_wenig_wasser');
pruefe('zu viel Feuchte', urteil([{ metric: 'soil_moisture', op: 'above' }], 1, 0, 0), 'zu_viel_wasser');
pruefe('zu viel Licht', urteil([{ metric: 'light', op: 'above' }], 1, 0, 0), 'zu_viel_licht');
pruefe('zu wenig Licht', urteil([{ metric: 'light', op: 'below' }], 1, 0, 0), 'zu_wenig_licht');
pruefe('Luft', urteil([{ metric: 'air_humidity', op: 'below' }], 1, 0, 0), 'schlechte_luft');
pruefe('Wasser geht vor Licht', urteil([{ metric: 'light', op: 'above' }, { metric: 'soil_moisture', op: 'below' }], 2, 0, 0), 'zu_wenig_wasser');
pruefe('unbekannte Messgroesse ist nicht gut', urteil([{ metric: 'ph', op: 'above' }], 1, 1, 0), 'unbekannt');

// Saetze: jeder Zustand hat einen eigenen Satz, und „gut" behauptet nichts Falsches
const alle = ['gut', 'teilweise', 'zu_wenig_wasser', 'zu_viel_wasser', 'zu_viel_licht', 'zu_wenig_licht', 'schlechte_luft', 'unbekannt', 'nicht_geprueft'];
const saetze = alle.map((z) => satz(z, 1));
pruefe('je Zustand ein eigener Satz', new Set(saetze).size, alle.length);
pruefe('ohne Sensor sagt sie es', satz('nicht_geprueft', 0).indexOf('keinen Sensor') >= 0, true);

console.log('stimme_check: ' + gruen + ' gruen, ' + rot + ' rot');
process.exit(rot ? 1 : 0);
