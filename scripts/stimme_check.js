// scripts/stimme_check.js — spricht die Pflanze, was ihre Messwerte hergeben? (erste Scheibe)
// Liest die ECHTEN Funktionen aus index.html (kein Nachbau) und fuehrt sie aus. Zwei Teile:
//   1 · die reine Rechnung: gsStimmeUrteil (Zustand aus verletzten Regeln), _gsStimmeSatz (Satz je Zustand)
//   2 · die LAGE mit gestellten Geraeten, Regeln und Messwerten: die echte gsRegelnPruefen, _gsPflanzeGeraete,
//       gsPflanzenStimmeLage und _gsStimmeAntwort laufen durch — gestellt sind nur die Speicher-Leser
//       (gsGeraete, gsRegeln, gsMesswerte), der Katalog und die Uhr. Jeder Fall traegt das Kuerzel seines
//       Lesefunds (L1, L2, L3, N1 …): Teil 1 allein mass die Vorlage, nicht die Ware (Fund T1).
// Gegenprobe gegen einen anderen Stand: GS_STIMME_HTML=<datei> node scripts/stimme_check.js
// Die Zeitzone ist gestellt: Teil 2 rechnet Kalendertage (B2), und ein Fall dort stellt bewusst Europe/Zurich.
process.env.TZ = 'UTC';
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(process.env.GS_STIMME_HTML || path.join(__dirname, '..', 'index.html'), 'utf8');

function ausziehen(name) {
  const i = html.indexOf('\nfunction ' + name + '(');
  if (i < 0) throw new Error('Funktion fehlt: ' + name);
  const e = html.indexOf('\n}\n', i);
  return html.slice(i + 1, e + 2);
}
// _gsStimmeAlterSatz (B2) gehoert zum Satz; gegen einen Stand ohne sie laeuft Teil 1 trotzdem (Gegenprobe).
const src = ['gsStimmeUrteil', '_gsStimmeSatz'].concat(html.indexOf('\nfunction _gsStimmeAlterSatz(') >= 0 ? ['_gsStimmeAlterSatz'] : []).map(ausziehen).join('\n');
// _gsSatz ist in der App ein Durchreicher der Uebersetzung; hier gibt er die deutsche Vorlage zurueck.
const sb = {};
new Function('_gsSatz', 'sb', src + '\nsb.urteil = gsStimmeUrteil; sb.satz = _gsStimmeSatz;')((s) => s, sb);
const urteil = sb.urteil, satz = sb.satz;

let rot = 0, gruen = 0;
function pruefe(name, ist, soll) {
  if (JSON.stringify(ist) === JSON.stringify(soll)) gruen++;
  else { rot++; console.log('!! ' + name + ': ist ' + JSON.stringify(ist) + ', soll ' + JSON.stringify(soll)); }
}

// ── Teil 1 · Urteil ──────────────────────────────────────────────────────────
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

// Saetze: jeder Zustand hat einen eigenen Satz
const alle = ['gut', 'stumm', 'teilweise', 'zu_wenig_wasser', 'zu_viel_wasser', 'zu_viel_licht', 'zu_wenig_licht', 'schlechte_luft', 'unbekannt', 'nicht_geprueft'];
const saetze = alle.map((z) => satz(z, 1));
pruefe('je Zustand ein eigener Satz', new Set(saetze).size, alle.length);
pruefe('ohne Sensor sagt sie es', satz('nicht_geprueft', 0).indexOf('keinen Sensor') >= 0, true);

// ── Teil 2 · die Lage mit gestellten Geraeten, Regeln und Werten (T1) ───────────────
// Alle Funktionen der Stimme (gsStimme*, _gsStimme*) werden aus dem Quelltext GEFUNDEN, nicht aufgezaehlt:
// ein neuer Helfer laeuft mit, ein entfernter macht den Fall rot (die Lage wirft).
const JETZT = Date.parse('2026-12-22T12:00:00Z');
const stimmeNamen = [];
html.replace(/\nfunction ((?:gsStimme|_gsStimme)\w*)\(/g, (_, n) => { if (stimmeNamen.indexOf(n) < 0) stimmeNamen.push(n); return _; });
// Die Konstanten der Stimme (var GS_STIMME_…) reisen mit: die Stille-Grenze steht in einer (Fund B1).
const stimmeKonst = (html.match(/\nvar GS_STIMME_[^\n]*/g) || []).join('');
const lageSrc = stimmeKonst + '\n' + ['gsRegelnPruefen', '_gsPflanzeGeraete', 'gsPflanzenStimmeLage'].concat(stimmeNamen).map(ausziehen).join('\n');
const echtSatz = new Function(ausziehen('_gsSatz') + '\nreturn _gsSatz;')();
function welt(geraete, regeln, werte) {
  const W = {};
  const env = {
    gsGeraete: () => geraete,
    gsRegeln: () => regeln,
    gsMesswerte: (gid, m) => werte.filter((w) => w.geraet_id === gid && w.metric === m).sort((a, b) => String(a.ts).localeCompare(String(b.ts))),
    _gsMetric: (m) => ({ key: m, unit: '' }), _gsMetricLabel: (k) => k.key,
    _gsKalZeit: (t) => String(t).slice(11, 16), _gsKalDatumKurz: (t) => String(t).slice(0, 10),
    _gsSatz: echtSatz,   // die echte _gsSatz: sie setzt {1} ein (B2) — ohne Uebersetzer bleibt die deutsche Vorlage
  };
  class Uhr extends Date { constructor(...a) { if (a.length) super(...a); else super(JETZT); } static now() { return JETZT; } }
  new Function(...Object.keys(env), 'Date', 'W', lageSrc + '\nW.lage = gsPflanzenStimmeLage; W.antwort = _gsStimmeAntwort; W.pruefen = gsRegelnPruefen;')(...Object.values(env), Uhr, W);
  return W;
}
const vor = (min) => new Date(JETZT - min * 60000).toISOString();
const G = (o) => Object.assign({ id: 'g1', kind: 'manual', plant_id: 'p1' }, o || {});
let rNr = 0;
const R = (o) => Object.assign({ id: 'r' + (++rNr), geraet_id: 'g1', op: 'below', for_minutes: 0, enabled: true }, o);
const M = (metric, wert, minVor, gid) => ({ geraet_id: gid || 'g1', metric, wert, ts: vor(minVor), quality: 2 });
// Faehrt einen Fall: die Lage und die drei Antworten. Wirft die Rechnung, ist der Fall rot (nicht der Lauf).
function fall(geraete, regeln, werte) {
  try {
    const W = welt(geraete, regeln, werte), l = W.lage({ id: 'p1' });
    const a = (f) => W.antwort(f, l.zustand, l.geraete, l.rollen, l.alter);
    return { z: l.zustand, alter: l.alter || null, wie: a('wie'), wasser: a('wasser'), licht: a('licht'), regeln: geraete.map((g) => W.pruefen(g.id).map((z) => z.zustand)) };
  } catch (e) { return { z: 'WIRFT: ' + e.message, wie: '', wasser: '', licht: '', regeln: [] }; }
}
const sagt = (text, stueck) => String(text).indexOf(stueck) >= 0;
const TAG = 1440;
let f;

// Selbstprobe: der Fall misst die ECHTE Regelpruefung (ein gestellter Wert unter der Schwelle ist „verletzt“)
f = fall([G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 12, 5)]);
pruefe('Selbstprobe · die echte gsRegelnPruefen rechnet (12 unter 20 ist verletzt)', f.regeln, [['verletzt']]);
pruefe('Feuchte unter der Schwelle → zu wenig Wasser, Antwort „Giessen“', [f.z, sagt(f.wasser, 'Giessen')], ['zu_wenig_wasser', true]);

// L1/s1/W1 · eine Schnellfrage antwortet nur aus den Regeln IHRER Messgroesse
f = fall([G()], [R({ metric: 'air_temp', threshold: 3 })], [M('air_temp', 15, 5)]);
pruefe('L1 · nur ein Thermometer: Wasser sagt nie „feucht genug“, Licht nie „passt“', [f.z, sagt(f.wasser, 'feucht genug'), sagt(f.licht, 'passt')], ['gut', false, false]);
f = fall([G()], [R({ metric: 'battery', threshold: 20 })], [M('battery', 90, 5)]);
pruefe('W1 · nur eine Batterie-Regel: Wasser sagt nie „feucht genug“', sagt(f.wasser, 'feucht genug'), false);
f = fall([G()], [R({ metric: 'soil_moisture', threshold: 20 }), R({ metric: 'air_temp', threshold: 3 })], [M('air_temp', 15, 5)]);
pruefe('L1 (Fall K) · Feuchte-Regel ohne Wert + Thermometer: teilweise, Wasser sagt nie „feucht genug“', [f.z, sagt(f.wasser, 'feucht genug')], ['teilweise', false]);
f = fall([G()], [R({ metric: 'soil_moisture', threshold: 20, for_minutes: 60 }), R({ metric: 'air_temp', threshold: 3 })], [M('soil_moisture', 50, 30), M('soil_moisture', 5, 10), M('soil_moisture', 5, 0), M('air_temp', 15, 5)]);
pruefe('s1 (c) · Feuchte unter der Schwelle, Regel wartet noch: Wasser sagt nie „feucht genug“', sagt(f.wasser, 'feucht genug'), false);
f = fall([G()], [R({ metric: 'soil_moisture', op: 'above', threshold: 80 })], [M('soil_moisture', 5, 5)]);
pruefe('L1 · nur eine Obergrenze erfuellt (Erde bei 5): Wasser sagt nie „feucht genug“', sagt(f.wasser, 'feucht genug'), false);

// L3 · ein Zustand verdeckt die andere Messgroesse nicht
f = fall([G()], [R({ metric: 'light', threshold: 2000 }), R({ metric: 'soil_moisture', threshold: 20 })], [M('light', 0, 5), M('soil_moisture', 50, 5)]);
pruefe('L3 · Licht verletzt, Feuchte erfuellt: Wasser leugnet den Sensor nicht', [f.z, sagt(f.wasser, 'feucht genug'), sagt(f.wasser, 'keinen Feuchte-Sensor')], ['zu_wenig_licht', true, false]);
f = fall([G()], [R({ metric: 'light', threshold: 2000 }), R({ metric: 'soil_moisture', threshold: 20 })], [M('light', 9000, 5), M('soil_moisture', 10, 5)]);
pruefe('L3 · Feuchte verletzt, Licht erfuellt: Licht leugnet die Messung nicht', [f.z, sagt(f.licht, 'passt'), sagt(f.licht, 'messe mein Licht nicht')], ['zu_wenig_wasser', true, false]);

// N1 · eine Stale-Regel zu HABEN heisst nicht stumm: erfuellt = das Geraet meldet sich
const sensor = (o) => G(Object.assign({ kind: 'sensor', capabilities: { interval_s: 900 } }, o));
f = fall([sensor({ last_seen_at: vor(5) })], [R({ op: 'stale', metric: null }), R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 5)]);
pruefe('N1 · Stale-Regel ERFUELLT (meldet sich vor 5 Min): die Pflanze sagt nicht „laenger nicht gemeldet“', [f.regeln, f.z, sagt(f.wie, 'nicht gemeldet')], [[['erfuellt', 'erfuellt']], 'gut', false]);
f = fall([G()], [R({ op: 'stale', metric: null }), R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 5)]);
pruefe('N1 · Stale-Regel nicht pruefbar (Geraet von Hand, Wert vor 5 Min): nicht „stumm“', [f.z, sagt(f.wie, 'nicht gemeldet')], ['gut', false]);

// L2/s2/W2 · ein stummer Sensor ergibt nie „gut“ und nie „feucht genug“ aus seinem alten Wert
f = fall([sensor({ last_seen_at: vor(5 * TAG) })], [R({ op: 'stale', metric: null }), R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 5 * TAG)]);
pruefe('L2 · Stale-Regel VERLETZT (5 Tage still): Zustand stumm, Wasser sagt nie „feucht genug“', [f.z, sagt(f.wasser, 'feucht genug'), sagt(f.wasser, 'nicht gemeldet')], ['stumm', false, true]);
f = fall([sensor({ status: 'lost', last_seen_at: vor(30 * TAG) })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 30 * TAG)]);
pruefe('L2 (Fall B) · Geraet „lost“, Wert 30 Tage alt, keine Stale-Regel: stumm statt gut', [f.z, sagt(f.wasser, 'feucht genug')], ['stumm', false]);
f = fall([sensor({ last_seen_at: vor(5 * TAG) }), G({ id: 'g2' })],
  [R({ op: 'stale', metric: null }), R({ metric: 'soil_moisture', threshold: 20 }), R({ geraet_id: 'g2', metric: 'air_temp', threshold: 3 })],
  [M('soil_moisture', 55, 5 * TAG), M('air_temp', 15, 5, 'g2')]);
pruefe('L2 · eines von zwei Geraeten stumm: nicht „gut“, sondern teilweise; Wasser nennt den stummen Sensor', [f.z, sagt(f.wasser, 'feucht genug'), sagt(f.wasser, 'nicht gemeldet')], ['teilweise', false, true]);
f = fall([sensor({ last_seen_at: vor(5 * TAG) })], [R({ op: 'stale', metric: null }), R({ metric: 'light', threshold: 2000 })], [M('light', 9000, 5 * TAG)]);
pruefe('L2 · stummer Lichtsensor: Licht sagt nie „passt“', [sagt(f.licht, 'passt'), sagt(f.licht, 'nicht gemeldet')], [false, true]);

// B1 · ein Sensor MIT Meldeintervall, der laenger als drei Intervalle schweigt, ist stumm — auch OHNE Stale-Regel
// (das Regel-Formular kennt nur „unter“ und „über“: die Faelle L2 oben stellen eine Regel, die im Betrieb niemand hat)
// und ohne dass der Server ihn als „lost“ fuehrt. Intervall 900 s: die Grenze liegt bei 45 Minuten.
const feuchte = () => [R({ metric: 'soil_moisture', threshold: 20 })];
f = fall([sensor({ last_seen_at: vor(5) })], feuchte(), [M('soil_moisture', 55, 5)]);
pruefe('B1 · Sensor ohne Stale-Regel, vor 5 Min gemeldet: nicht stumm, „feucht genug“', [f.z, sagt(f.wasser, 'feucht genug')], ['gut', true]);
f = fall([sensor({ last_seen_at: vor(60) })], feuchte(), [M('soil_moisture', 55, 60)]);
pruefe('B1 · Sensor ohne Stale-Regel, 4 × Intervall still: stumm, nie „feucht genug“', [f.z, sagt(f.wie, 'nicht gemeldet'), sagt(f.wasser, 'feucht genug'), sagt(f.wasser, 'nicht gemeldet')], ['stumm', true, false, true]);
f = fall([sensor({ status: 'active', last_seen_at: vor(30 * TAG) })], feuchte(), [M('soil_moisture', 55, 30 * TAG)]);
pruefe('B1 · Sensor „active“, 30 Tage still, keine Stale-Regel: stumm statt gut', [f.z, sagt(f.wasser, 'feucht genug')], ['stumm', false]);
f = fall([sensor({ status: 'paused', last_seen_at: vor(60 * TAG) })], feuchte(), [M('soil_moisture', 55, 60 * TAG)]);
pruefe('B1 · Sensor „paused“, 60 Tage still: stumm statt gut', [f.z, sagt(f.wasser, 'feucht genug')], ['stumm', false]);
f = fall([sensor({ last_seen_at: vor(60) })], [R({ metric: 'light', threshold: 2000 })], [M('light', 9000, 60)]);
pruefe('B1 · stiller Lichtsensor ohne Stale-Regel: Licht sagt nie „passt“', [sagt(f.licht, 'passt'), sagt(f.licht, 'nicht gemeldet')], [false, true]);
// DIESELBE Grenze wie die Stale-Regel in gsRegelnPruefen: mit Stale-Regel (deren Urteil) und ohne (die Rechnung der
// Stimme) kippt der Zustand am selben Alter — 44 und 45 Min nicht, 46 Min schon.
pruefe('B1 · die Grenze ist die der Stale-Regel (44 · 45 · 46 Min bei 900 s)', [44, 45, 46].map((min) => {
  const mit = fall([sensor({ last_seen_at: vor(min) })], [R({ op: 'stale', metric: null })].concat(feuchte()), [M('soil_moisture', 55, min)]);
  const ohne = fall([sensor({ last_seen_at: vor(min) })], feuchte(), [M('soil_moisture', 55, min)]);
  return [mit.regeln[0][0], mit.z, ohne.z];
}), [['erfuellt', 'gut', 'gut'], ['erfuellt', 'gut', 'gut'], ['verletzt', 'stumm', 'stumm']]);
// Nicht entscheidbar ist kein „stumm“: ohne Meldeintervall (Geraet von Hand) oder ohne last_seen_at gibt es keine Grenze.
f = fall([G({ last_seen_at: vor(30 * TAG) })], feuchte(), [M('soil_moisture', 55, 30 * TAG)]);
pruefe('B1 · Geraet von Hand (kein Meldeintervall), 30 Tage alt: nicht „stumm“ (keine erfundene Grenze)', [f.z, sagt(f.wie, 'nicht gemeldet')], ['gut', false]);
f = fall([sensor({})], feuchte(), [M('soil_moisture', 55, 5)]);
pruefe('B1 · Sensor mit Intervall, aber ohne last_seen_at: nicht „stumm“', [f.z, sagt(f.wie, 'nicht gemeldet')], ['gut', false]);
f = fall([sensor({ last_seen_at: 'kein Datum' })], feuchte(), [M('soil_moisture', 55, 5)]);
pruefe('B1 · unlesbares last_seen_at: nicht „stumm“', f.z, 'gut');

// B2 · der Satz sagt nicht mehr, als gemessen ist: stuetzt sich „gut“ / „feucht genug“ / „Licht passt“ auf einen Wert,
// der nicht von heute ist, nennt er dessen Alter in Kalendertagen. KEINE Altersgrenze — das Urteil bleibt, wie es war.
// JETZT ist 12:00 UTC; die Zeit des Werts kommt aus den gestellten Messwerten (gsMesswerte), nicht aus dem Text „grund“.
const GUT = 'Soweit ich messe, geht es mir gut.', FEUCHT = 'Im Moment nicht, meine Erde ist feucht genug.';
f = fall([G({ last_seen_at: vor(30 * TAG) })], feuchte(), [M('soil_moisture', 55, 30 * TAG)]);
pruefe('B2 · Geraet von Hand, Wert 30 Tage alt: „gut“ und „feucht genug“ nennen das Alter', [f.z, sagt(f.wie, GUT), sagt(f.wie, '30 Tage alt'), sagt(f.wasser, FEUCHT), sagt(f.wasser, '30 Tage alt')], ['gut', true, true, true, true]);
f = fall([G()], feuchte(), [M('soil_moisture', 55, 11 * 60)]);
pruefe('B2 · Wert von heute (vor 11 Stunden): der Satz bleibt, wie er war', [f.wie, f.wasser], [GUT, FEUCHT]);
f = fall([G()], feuchte(), [M('soil_moisture', 55, 13 * 60)]);
pruefe('B2 · Wert von gestern (23:00, 13 Stunden alt): „von gestern“ — ein ganzer Satz, keine „1 Tage“', [sagt(f.wie, 'von gestern'), sagt(f.wasser, 'von gestern'), /\b1 Tage/.test(f.wie + f.wasser)], [true, true, false]);
f = fall([G()], feuchte(), [M('soil_moisture', 55, 30 * TAG), M('soil_moisture', 60, 5)]);
pruefe('B2 · es zaehlt der JUENGSTE Wert der Messgroesse (alt 30 Tage, neu 5 Min): kein Zusatz', [f.wie, f.wasser], [GUT, FEUCHT]);
f = fall([G()], [R({ metric: 'light', threshold: 2000 })], [M('light', 9000, 3 * TAG)]);
pruefe('B2 · „Mein Licht passt.“ nennt das Alter (3 Tage)', [sagt(f.licht, 'Mein Licht passt.'), sagt(f.licht, '3 Tage alt')], [true, true]);
f = fall([G()], feuchte().concat([R({ metric: 'light', threshold: 2000 })]), [M('soil_moisture', 55, 5), M('light', 9000, 10 * TAG)]);
pruefe('B2 · „gut“ stuetzt sich auf ALLE Regeln: es nennt den aeltesten Wert (Licht, 10 Tage), „feucht genug“ (heute) nicht', [sagt(f.wie, '10 Tage alt'), f.wasser, sagt(f.licht, '10 Tage alt')], [true, FEUCHT, true]);
f = fall([G(), G({ id: 'g2' })], feuchte().concat([R({ geraet_id: 'g2', metric: 'soil_moisture', threshold: 20 })]), [M('soil_moisture', 55, 10 * TAG), M('soil_moisture', 55, 5, 'g2')]);
pruefe('B2 · zwei Feuchte-Geraete, eines heute: „feucht genug“ stuetzt sich auf den juengsten Wert, „gut“ nennt den aeltesten', [f.wasser, sagt(f.wie, '10 Tage alt')], [FEUCHT, true]);
f = fall([G()], feuchte().concat([R({ metric: 'air_temp', threshold: 3 })]), [M('soil_moisture', 55, 4 * TAG)]);
pruefe('B2 · „teilweise“ (eine Regel ohne Wert) nennt das Alter des Werts, auf den „alles in Ordnung“ sich stuetzt', [f.z, sagt(f.wie, '4 Tage alt')], ['teilweise', true]);
f = fall([G()], feuchte(), [M('soil_moisture', 10, 30 * TAG)]);
pruefe('B2 · ein VERLETZTER alter Wert bekommt keinen Alters-Zusatz (kein „gut“, nichts zu stuetzen)', [f.z, /Tage alt|gestern/.test(f.wie + f.wasser), f.alter && f.alter.genannt], ['zu_wenig_wasser', false, 0]);
f = fall([G()], feuchte(), [Object.assign(M('soil_moisture', 55, 5), { ts: 'kein Datum' })]);
pruefe('B2 · unlesbare Zeit am Wert: kein erfundenes Alter', [f.z, f.wie], ['gut', GUT]);
// Kalendertage in ORTSZEIT: 23:30 UTC gestern ist in Zuerich 00:30 heute — dort kein Zusatz, in UTC „von gestern“.
process.env.TZ = 'Europe/Zurich';
f = fall([G()], feuchte(), [M('soil_moisture', 55, 12 * 60 + 30)]);
const zuerich = f.wie;
process.env.TZ = 'UTC';
f = fall([G()], feuchte(), [M('soil_moisture', 55, 12 * 60 + 30)]);
pruefe('B2 · der Kalendertag ist der lokale (23:30 UTC: in Zuerich heute, in UTC gestern)', [zuerich, sagt(f.wie, 'von gestern')], [GUT, true]);

// B3 · Rangfolge: an einem STUMMEN Geraet ist ein alter verletzter Wert kein Befehl. Die Pflanze sagt, dass der Sensor
// sich nicht meldet — nicht „Bitte giess mich“ aus einem Wert, nach dem er verstummt ist.
f = fall([sensor({ status: 'lost', last_seen_at: vor(30 * TAG) })], feuchte(), [M('soil_moisture', 10, 30 * TAG)]);
pruefe('B3 (Fall P) · Geraet „lost“, letzter Wert 10 % vor 30 Tagen: stumm, kein „giess“', [f.regeln, f.z, sagt(f.wie, 'nicht gemeldet'), /[Gg]iess/.test(f.wie + f.wasser), sagt(f.wasser, 'nicht gemeldet')], [[['verletzt']], 'stumm', true, false, true]);
f = fall([sensor({ last_seen_at: vor(60) })], feuchte(), [M('soil_moisture', 10, 60)]);
pruefe('B3 · Sensor 4 × Intervall still (B1), letzter Wert unter der Schwelle: stumm, kein „giess“', [f.z, /[Gg]iess/.test(f.wie + f.wasser)], ['stumm', false]);
f = fall([sensor({ status: 'lost', last_seen_at: vor(30 * TAG) })], [R({ metric: 'light', op: 'above', threshold: 5000 })], [M('light', 9000, 30 * TAG)]);
pruefe('B3 · stummer Lichtsensor mit altem Wert ueber der Schwelle: kein „zu viel Licht“', [f.z, sagt(f.licht, 'zu viel Licht'), sagt(f.licht, 'nicht gemeldet')], ['stumm', false, true]);
f = fall([sensor({ status: 'lost', last_seen_at: vor(30 * TAG) }), G({ id: 'g2' })], feuchte().concat([R({ geraet_id: 'g2', metric: 'air_temp', threshold: 3 })]), [M('soil_moisture', 10, 30 * TAG), M('air_temp', 15, 5, 'g2')]);
pruefe('B3 · stummes Geraet mit altem verletztem Wert neben einem gesunden: teilweise, kein „giess“', [f.z, /[Gg]iess/.test(f.wie + f.wasser), sagt(f.wasser, 'nicht gemeldet')], ['teilweise', false, true]);
// Gegenrichtung: ein Geraet, das sich MELDET, behaelt seinen Befehl — auch neben einem stummen.
f = fall([sensor({ last_seen_at: vor(5) })], feuchte(), [M('soil_moisture', 10, 5)]);
pruefe('B3 · Sensor meldet sich (vor 5 Min), Wert unter der Schwelle: weiter „zu wenig Wasser“', [f.z, sagt(f.wasser, 'Giessen')], ['zu_wenig_wasser', true]);
f = fall([sensor({ status: 'lost', last_seen_at: vor(30 * TAG) }), G({ id: 'g2' })], feuchte().concat([R({ geraet_id: 'g2', metric: 'soil_moisture', threshold: 20 })]), [M('soil_moisture', 55, 30 * TAG), M('soil_moisture', 10, 5, 'g2')]);
pruefe('B3 · ein stummes und ein frisches Feuchte-Geraet (frisch: 10 %): der frische Wert zaehlt', [f.z, sagt(f.wasser, 'Giessen')], ['zu_wenig_wasser', true]);

// B4 · ein stummes Geraet OHNE eigene Regel neben einem gesunden kommt im Satz vor: nicht „gut“, sondern
// „nicht alles kann ich messen“.
f = fall([G(), sensor({ id: 'g2', status: 'lost', last_seen_at: vor(30 * TAG) })], feuchte(), [M('soil_moisture', 55, 5)]);
pruefe('B4 · zwei Geraete, eines „lost“ ohne eigene Regel: teilweise statt gut', [f.z, sagt(f.wie, 'nicht alles kann ich messen'), f.wasser], ['teilweise', true, FEUCHT]);
f = fall([G(), sensor({ id: 'g2', last_seen_at: vor(60) })], feuchte(), []);
pruefe('B4 · ein Geraet ohne Wert, eines still (B1) ohne Regel: nicht „gut“', f.z === 'gut', false);
f = fall([G(), sensor({ id: 'g2', last_seen_at: vor(5) })], feuchte(), [M('soil_moisture', 55, 5)]);
pruefe('B4 · Gegenrichtung: ein zweites Geraet ohne Regel, das sich MELDET, aendert nichts (gut)', f.z, 'gut');
f = fall([sensor({ status: 'lost', last_seen_at: vor(30 * TAG) })], [], []);
pruefe('B4 · das einzige Geraet „lost“ ohne Regel: stumm', [f.z, sagt(f.wie, 'nicht gemeldet')], ['stumm', true]);

// B5 · Licht: nur eine erfuellte UNTERgrenze heisst „passt“ — eine erfuellte Obergrenze gilt auch im Dunkeln.
f = fall([G()], [R({ metric: 'light', op: 'above', threshold: 20000 })], [M('light', 0, 5)]);
pruefe('B5 · nur eine Licht-Obergrenze erfuellt, 0 lux: Licht sagt nie „passt“', [f.regeln, sagt(f.licht, 'passt'), sagt(f.licht, 'messe mein Licht nicht')], [[['erfuellt']], false, false]);
f = fall([G()], [R({ metric: 'light', op: 'above', threshold: 20000 }), R({ metric: 'light', threshold: 2000 })], [M('light', 9000, 5)]);
pruefe('B5 · Gegenrichtung: Unter- UND Obergrenze erfuellt: „Mein Licht passt.“', f.licht, 'Mein Licht passt.');
f = fall([G()], [R({ metric: 'light', op: 'above', threshold: 20000 })], [M('light', 30000, 5)]);
pruefe('B5 · Gegenrichtung: Obergrenze VERLETZT: weiter „zu viel Licht“', [f.z, sagt(f.licht, 'zu viel Licht')], ['zu_viel_licht', true]);

// L3/L4 (Rest) · „ich messe mein Licht nicht“ / „keinen Feuchte-Sensor“ nur OHNE jedes Geraet
f = fall([G()], [R({ metric: 'light', threshold: 2000, for_minutes: 600 }), R({ metric: 'soil_moisture', threshold: 20 })], [M('light', 9000, 30), M('light', 100, 5), M('soil_moisture', 50, 5)]);
pruefe('L3 · Licht wird gemessen, die Regel wartet noch: Licht sagt nie „ich messe mein Licht nicht“', [f.regeln, sagt(f.licht, 'messe mein Licht nicht'), sagt(f.licht, 'passt')], [[['nicht_pruefbar', 'erfuellt']], false, false]);
f = fall([G()], [R({ metric: 'air_temp', threshold: 3 })], [M('air_temp', 15, 5), M('light', 9000, 5)]);
pruefe('L4 · Lichtwert da, keine Licht-Regel: Licht sagt nie „ich messe mein Licht nicht“', sagt(f.licht, 'messe mein Licht nicht'), false);
f = fall([G()], [R({ metric: 'light', threshold: 2000 })], [M('light', 9000, 5), M('soil_moisture', 50, 5)]);
pruefe('L4 · Feuchtewert da, keine Feuchte-Regel: Wasser sagt nie „keinen Feuchte-Sensor“ und nie „feucht genug“', [sagt(f.wasser, 'keinen Feuchte-Sensor'), sagt(f.wasser, 'feucht genug')], [false, false]);
f = fall([], [], []);
pruefe('ohne jedes Geraet: alle drei Antworten sagen, dass nichts gemessen wird', [f.z, sagt(f.wie, 'keinen Sensor'), sagt(f.wasser, 'keinen Feuchte-Sensor'), sagt(f.licht, 'messe mein Licht nicht')], ['nicht_geprueft', true, true, true]);

// ── Teil 3 · fuenf Sprachen (s8/K4): jeder Satz, den die Stimme SAGT, steht im Uebersetzer-Sammler ──────────
// Der Sammler (gsI18nMeldungenAusQuelltext, die echte Funktion) liest den Quelltext; ein Satz, der ueber eine
// Variable in _gsSatz geht, fehlt dort und bleibt in fr/it/en/es deutsch. Gemessen wird die Ware: _gsSatz
// zeichnet auf, was die echten Funktionen wirklich hineingeben.
const gesagt = [];
try {
  const sam = {};
  new Function('sam', ausziehen('gsI18nMeldungenAusQuelltext') + '\nsam.f = gsI18nMeldungenAusQuelltext;')(sam);
  const gesammelt = Object.values(sam.f(html));
  const auf = {};
  new Function('_gsSatz', 'auf', stimmeNamen.map(ausziehen).join('\n') + '\nauf.satz = _gsStimmeSatz; auf.antwort = _gsStimmeAntwort; auf.frage = (typeof _gsStimmeFrage === "function") ? _gsStimmeFrage : null; auf.fragen = (typeof _GS_STIMME_FRAGEN !== "undefined") ? _GS_STIMME_FRAGEN : null;')((t) => { gesagt.push(t); return t; }, auf);
  alle.forEach((z) => { auf.satz(z, 1); auf.satz(z, 0); auf.satz(z, 1, 1); auf.satz(z, 1, 5); });   // mit Alter: gestern · 5 Tage (B2)
  const teil = ['keine_regel', 'verletzt_unten', 'verletzt_oben', 'erfuellt_untergrenze', 'erfuellt_obergrenze', 'stumm', 'nicht_pruefbar'];
  ['wasser', 'licht'].forEach((fr) => [0, 1].forEach((g) => teil.forEach((t) => [0, 1, 5].forEach((tage) => auf.antwort(fr, 'gut', g, { wasser: t, licht: t }, { gesamt: tage, wasser: tage, licht: tage })))));
  const fragen = ['wie', 'wasser', 'licht'].map((k) => (auf.frage ? auf.frage(k) : ''));
  pruefe('B2 · die zwei Alters-Saetze (gestern · {1} Tage) werden gesagt und sind ganze Saetze mit Platzhalter', [gesagt.some((t) => /von gestern\.$/.test(t)), gesagt.some((t) => /\{1\} Tage alt\.$/.test(t))], [true, true]);
  pruefe('s8 · die drei Schnellfragen sind drei Saetze', fragen.filter((t) => /\?$/.test(t)).length, 3);
  const ohne = Array.from(new Set(gesagt)).filter((t) => gesammelt.indexOf(t) < 0);
  pruefe('s8 · jeder Satz der Stimme steht im Uebersetzer-Sammler (' + new Set(gesagt).size + ' Saetze)', ohne, []);
  // Was im Dialog und am Knopf steht, ohne durch die drei Funktionen zu gehen
  const fest = ['Stimme', 'Was sagt die Pflanze?', 'Schliessen', 'Noch nichts gesagt.'];
  pruefe('s8 · Knopf, Titel und Leerzustand stehen im Uebersetzer-Sammler', fest.filter((t) => gesammelt.indexOf(t) < 0), []);
} catch (e) { pruefe('s8 · Uebersetzer-Sammler laeuft', 'WIRFT: ' + e.message, 'laeuft'); }

// ── Teil 4 · die Ablage (L7, s11): echte _gsStimmeAlle / _gsStimmeVerlauf / _gsStimmeSchreiben, gestellter Speicher ──
try {
  const konst = (html.match(/\nvar GS_STIMME_KEY = [^\n]*\n/) || [''])[0];
  const lager = {};
  const A = {};
  new Function('safeGetItem', 'localStorage', 'A', konst + ['_gsStimmeAlle', '_gsStimmeVerlauf', '_gsStimmeSchreiben'].map(ausziehen).join('\n') + '\nA.verlauf = _gsStimmeVerlauf; A.schreiben = _gsStimmeSchreiben; A.key = GS_STIMME_KEY; A.max = GS_STIMME_MAX;')(
    (k, vorgabe) => { try { const v = JSON.parse(lager[k]); return v == null ? vorgabe : v; } catch (_) { return vorgabe; } },
    { setItem: (k, v) => { lager[k] = String(v); return true; } }, A);
  const eintrag = (t) => ({ ts: 't', von: 'pflanze', z: 'gut', text: t });
  pruefe('Ablage · schreiben und lesen', [A.schreiben('p1', [eintrag('a')]), A.verlauf('p1').length], [true, 1]);
  pruefe('L7 · eine Pflanzen-Id „__proto__“ verliert ihren Verlauf nicht (und der von p1 bleibt)', [A.schreiben('__proto__', [eintrag('b'), eintrag('c')]), A.verlauf('__proto__').length, A.verlauf('p1').length, /"__proto__"/.test(lager[A.key])], [true, 2, 1, true]);
  pruefe('L7 · „constructor“ und „toString“ sind leere Verlaeufe, keine Funktionen', [A.verlauf('constructor'), A.verlauf('toString')], [[], []]);
  lager[A.key] = JSON.stringify({ p1: [null, eintrag('a'), 7, 'x'] });
  pruefe('s11 · ein null im gespeicherten Verlauf faellt beim Lesen heraus', A.verlauf('p1').map((e) => e.text), ['a']);
  const viele = []; for (let i = 0; i < A.max + 5; i++) viele.push(eintrag('n' + i));
  A.schreiben('p1', viele);
  pruefe('Ablage · der Deckel haelt die juengsten Eintraege', [A.verlauf('p1').length, A.verlauf('p1').pop().text], [A.max, 'n' + (A.max + 4)]);
} catch (e) { pruefe('Ablage · laeuft', 'WIRFT: ' + e.message, 'laeuft'); }

console.log('stimme_check: ' + gruen + ' gruen, ' + rot + ' rot');
process.exit(rot ? 1 : 0);
