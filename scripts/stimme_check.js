// scripts/stimme_check.js — sagt die Pflanze, was gemessen wurde, und nicht mehr? (Pflanzen-Stimme, reines Node)
// Liest die ECHTEN Funktionen aus index.html (kein Nachbau) und fuehrt sie aus. Fuenf Teile:
//   1 · die Befunde und Antworten mit gestellten Geraeten, Regeln, Messwerten und gestellter Uhr. Echt laufen
//       gsRegelnPruefen, _gsPflanzeGeraete, _gsSatz, _gsMwFmt, _gsKalTag, gsHeuteTag, _gsKalZeit, _gsKalDatumKurz,
//       getDaysUntilDue, _gsTaskDays, _gsNachschlag, gsLocale, _gsMetricLabel, _gsDayKey, window._gsEintragZeit, der Katalog
//       (GS_METRIC_KATALOG_START) — und JEDE Funktion der Stimme (gsStimme*, _gsStimme*, gsPflanzenStimme*; sie werden
//       aus dem Quelltext GEFUNDEN, nicht aufgezaehlt). Gestellt sind nur gsGeraete, gsRegeln, gsMesswerte,
//       gsGetDueTasks (jede aktive Aufgabenart, drei Tage weit, wie die echte), navigator.onLine und die Uhr. Kuerzel: A = Alter (T1–T4, Abruf) · B = was fehlt (ohne Regel,
//       wartet, unplausibel, unlesbar) · C = Licht und Obergrenze · D = Ton, Quelle, Rundung, Plan · S = Stand ·
//       U = Regelpruefung und Wert widersprechen sich · E = Querschnitt ueber ALLE Faelle (kein Befehl, kein „gerade“,
//       jede Messzeile mit Zeit und Quelle, nichts wirft, kein „NaN“).
//   2 · jede Vorlage der Rechnung wird in mindestens einem Fall GESAGT (ein Satz ohne Fall ist ungeprueft).
//   3 · fuenf Sprachen: jeder gesagte Satz und jede Vorlage steht im Uebersetzer-Sammler (die echte
//       gsI18nMeldungenAusQuelltext ueber index.html); _gsSatz bekommt nur Literale.
//   4 · die Ablage (Id „__proto__“, null im Verlauf, Deckel).
//   5 · GEGENPROBEN: Mutationen des echten Quelltexts — jede muss mindestens einen Fall rot machen (die mit Kuerzel
//       genau diese). Eine Mutation, die nicht mehr genau einmal trifft, ist rot: wer die Rechnung aendert, zieht ihre
//       Gegenprobe nach. Dazu die benannt GLEICHWERTIGEN (bleiben gruen, mit Grund; werden sie rot, ist die Liste
//       ueberholt). Das ist eine Liste, kein Beweis, dass JEDER Teil der Rechnung eine Gegenprobe hat: gemessen am
//       22.12.2026 mit einer zweiten, unabhaengig geschriebenen Liste von 44 Mutationen blieben zuerst 20 gruen (neun
//       mit anderem Verhalten, sieben weitere beim Nachsehen ebenso) — jetzt 4, die vier benannten.
// Die Zeitzone ist gestellt (Europe/Zurich): die Stimme rechnet Kalendertage in Ortszeit.
//   node scripts/stimme_check.js           → urteilt (Exit 1 bei Rot)
//   node scripts/stimme_check.js liste     → dazu jede Antwort im Wortlaut
//   GS_STIMME_HTML=<datei> node …          → gegen einen anderen Stand
process.env.TZ = 'Europe/Zurich';
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(process.env.GS_STIMME_HTML || path.join(__dirname, '..', 'index.html'), 'utf8');
const ZEIG = process.argv[2] === 'liste';

// Eine Funktion von „function name(“ am Zeilenanfang bis „}“ am Zeilenende — auch eine einzeilige.
function ausziehen(name) {
  const i = html.indexOf('\nfunction ' + name + '(');
  if (i < 0) throw new Error('Funktion fehlt: ' + name);
  const zeile = html.indexOf('\n', i + 1), erste = html.slice(i + 1, zeile);
  if (/\}\s*$/.test(erste) && (erste.match(/\{/g) || []).length === (erste.match(/\}/g) || []).length) return erste;
  return html.slice(i + 1, html.indexOf('\n}\n', i) + 2);
}
let rot = 0, gruen = 0;
function pruefe(name, ist, soll) {
  if (JSON.stringify(ist) === JSON.stringify(soll)) gruen++;
  else { rot++; console.log('!! ' + name + ': ist ' + JSON.stringify(ist) + ', soll ' + JSON.stringify(soll)); }
}

// ── Die Welt: echte Funktionen der App, gestellte Speicher-Leser und Uhr ─────────────────────────────────────
const ECHT_NAMEN = ['gsRegelnPruefen', '_gsPflanzeGeraete', '_gsSatz', '_gsMwFmt', '_gsKalTag', 'gsHeuteTag', '_gsKalZeit', '_gsKalDatumKurz', 'getDaysUntilDue', '_gsTaskDays', '_gsNachschlag', 'gsLocale', '_gsMetricLabel', '_gsDayKey'];
const echt = ECHT_NAMEN.map(ausziehen).join('\n');
const kStart = html.indexOf('var GS_METRIC_KATALOG_START = [');
const KATALOG = new Function(html.slice(kStart, html.indexOf('];', kStart) + 2) + '\nreturn GS_METRIC_KATALOG_START;')();
const eStart = html.indexOf('window._gsEintragZeit = function(e){');
const eintragZeit = new Function('window', html.slice(eStart, html.indexOf('};', eStart) + 2) + '\nreturn window._gsEintragZeit;')({});
const sammler = new Function(ausziehen('gsI18nMeldungenAusQuelltext') + '\nreturn gsI18nMeldungenAusQuelltext;')();
// Alle Funktionen und Konstanten der Stimme, GEFUNDEN: ein neuer Helfer laeuft mit, ein entfernter macht die Faelle rot.
const stimmeNamen = [];
html.replace(/\nfunction ((?:gsStimme|_gsStimme|gsPflanzenStimme)\w*)\(/g, (_, n) => { if (stimmeNamen.indexOf(n) < 0) stimmeNamen.push(n); return _; });
const stimmeKonst = (html.match(/\nvar GS_STIMME_[^\n]*/g) || []).join('');
const PROTO = stimmeKonst + '\n' + stimmeNamen.map(ausziehen).join('\n');
// Die Rechnung ohne den Dialog (fuer „jede Vorlage wird gesagt“): der Dialog laeuft im Browser (stimme_browser_check).
const DIALOG = ['_gsStimmeAlle', '_gsStimmeVerlauf', '_gsStimmeSchreiben', '_gsStimmeRaeumen', '_gsStimmeFrage', '_gsStimmeListe', '_gsStimmeStand', 'gsPflanzenStimmeOeffnen', '_gsStimmeAbrufFehlAm', '_gsStimmeNeuSagen', '_gsStimmeNachsehen', '_gsStimmeNachholen', 'gsPflanzenStimmeSchliessen', '_gsStimmeBlaseZeit', '_gsStimmeRender', 'gsPflanzenStimmeFragen'];
const RECHNUNG = stimmeNamen.filter((n) => DIALOG.indexOf(n) < 0).map(ausziehen).join('\n');

const MITTAG = new Date('2026-12-22T12:00:00+01:00').getTime(), NACHT = new Date('2026-12-22T22:10:00+01:00').getTime();
const Z = { JETZT: MITTAG, OFFLINE: false, KATALOG: KATALOG, GESAGT: null };
const vor = (min) => new Date(Z.JETZT - min * 60000).toISOString();
const G = (o) => Object.assign({ id: 'g1', kind: 'manual', name: 'Topf', plant_id: 'p1', status: 'active', capabilities: { metrics: [], interval_s: null } }, o || {});
const S = (o) => G(Object.assign({ kind: 'gs_sensor', name: 'Balkon Süd', capabilities: { metrics: [], interval_s: 900 }, last_seen_at: vor(5) }, o || {}));
const C = (o) => S(Object.assign({ cloud_id: 'c1', cloud: { abgeglichen_am: vor(2) } }, o || {}));   // gekoppelt, eben abgeglichen
let rNr = 0;
const R = (o) => Object.assign({ id: 'r' + (++rNr), geraet_id: 'g1', op: 'below', for_minutes: 0, enabled: true, action: 'notify' }, o);
const M = (metric, wert, minVor, gid, q) => ({ geraet_id: gid || 'g1', metric, wert, ts: vor(minVor), quality: q == null ? 2 : q });
const P = (o) => Object.assign({ id: 'p1', name: 'Monstera', diary: [], tasks: { water: { active: true, intervalDays: 7, lastDone: vor(3 * 1440) } } }, o || {});
const TAG = 1440, reihe = (n, ab, f, metric) => Array.from({ length: n }, (_, i) => M(metric, f(i), i * ab));
function welt(proto, p, geraete, regeln, werte) {
  const W = { plants: [p] }, katalog = Z.KATALOG;
  // Der Uebersetzer zeichnet auf, was die echte _gsSatz hineinbekommt (Teil 2 und 3); er uebersetzt nichts.
  const gsI18n = Z.GESAGT ? { tText: (v) => { Z.GESAGT.add(v); return v; } } : null;
  const env = {
    gsGeraete: () => geraete, gsRegeln: () => regeln,
    gsMesswerte: (gid, m) => werte.filter((w) => (!gid || w.geraet_id === gid) && (!m || w.metric === m)).sort((a, b) => String(a.ts).localeCompare(String(b.ts))),
    gsMetricKatalog: () => katalog, _gsMetric: (key) => katalog.find((k) => k.key === key) || null,
    // Wie die echte gsGetDueTasks: JEDE aktive Aufgabenart jeder Pflanze, drei Tage weit (days <= 2) — also auch ein
    // faelliges Duengen und ein Giessen, das erst morgen faellig ist. Die Tage rechnet die echte _gsTaskDays.
    gsGetDueTasks: () => [].concat(...W.plants.map((x) => Object.keys(x.tasks || {}).filter((k) => x.tasks[k] && x.tasks[k].active).map((k) => ({ plant: x, key: k, days: W.tage(x.tasks[k]) })))).filter((x) => x.days <= 2),
    window: { _gsEintragZeit: eintragZeit, gsI18n: gsI18n }, gsI18n: gsI18n, localStorage: { getItem: () => null }, navigator: { onLine: Z.OFFLINE ? false : true },
  };
  const J = Z.JETZT;
  class Uhr extends Date { constructor(...a) { if (a.length) super(...a); else super(J); } static now() { return J; } }
  new Function(...Object.keys(env), 'Date', 'W', echt + '\n' + proto + '\nW.antwort = gsPflanzenStimmeAntwort; W.befunde = gsPflanzenStimmeBefunde; W.pruefen = gsRegelnPruefen; W.tage = _gsTaskDays;')(...Object.values(env), Uhr, W);
  return W;
}
function weltFall(proto, zeit, bau) {
  Z.JETZT = zeit; const [p, ger, reg, wer] = bau();
  const W = welt(proto, p, ger, reg, wer), o = {};
  ['wie', 'wasser', 'licht'].forEach((f) => { const a = W.antwort(p, f); o[f] = { kern: a.kern, t: a.saetze.join(' | '), s: a.saetze }; });
  o.befunde = W.befunde(p).befunde; o.regeln = [].concat(...ger.map((g) => W.pruefen(g.id).filter((z) => z.op !== 'stale' && z.metric != null)));
  return o;
}

// ── Teil 1 · alle Faelle gegen EINE Fassung der Stimme (die echte, oder eine Mutation davon) ─────────────────
function lauf(proto, zeig) {
  const rotL = [], alle = []; let n = 0;
  function fall(name, zeit, bau, protoFall) {
    let o;
    try { o = weltFall(protoFall || proto, zeit, bau); } catch (e) { o = { wirft: e.message, wie: { kern: 'WIRFT', t: e.message, s: [] }, wasser: { kern: 'WIRFT', t: '', s: [] }, licht: { kern: 'WIRFT', t: '', s: [] }, befunde: [], regeln: [] }; }
    alle.push(o);
    if (zeig) { console.log('## ' + name); ['wie', 'wasser', 'licht'].forEach((f) => console.log('   ' + f + ' [' + o[f].kern + ']: ' + o[f].t)); }
    return o;
  }
  const p = (name, ok) => { n++; if (!ok) rotL.push(name); };
  const hat = (o, st) => o.t.indexOf(st) >= 0;
  let f;
  // ── (A) Alter: T1 von heute · T2 drei Meldeabstaende · T3 lost, pausiert, falsche Uhr · T4 Giessen · Abruf ──
  f = fall('A1', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 30 * TAG)]]);
  p('A1 Hand, 30 Tage alt: nie „im Rahmen“, Wasser nie „Nach deiner Regel“, das Datum steht da', f.wie.kern === 'alt' && !hat(f.wie, 'im Rahmen') && f.wasser.kern === 'alt' && !hat(f.wasser, 'Nach deiner Regel') && hat(f.wasser, '22.11.2026'));
  f = fall('A2', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 120)]]);
  p('A2 Hand, heute: „im Rahmen“ mit Uhrzeit und Quelle, Wasser „nicht“', f.wie.kern === 'gut' && hat(f.wie, 'heute 10:00') && hat(f.wie, 'von Hand, „Topf“') && f.wasser.kern === 'nein');
  f = fall('A3', new Date('2026-12-22T00:30:00+01:00').getTime(), () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 55, ts: new Date('2026-12-21T23:50:00+01:00').toISOString(), quality: 2 }]]);
  p('A3 Mitternacht (Europe/Zurich): 23:50 ist um 00:30 „gestern“, kein Urteil', f.wie.kern === 'alt' && hat(f.wie, 'gestern 23:50'));
  f = fall('A3b', new Date('2026-12-22T00:05:00+01:00').getTime(), () => [P(), [S({ last_seen_at: new Date('2026-12-21T23:55:00+01:00').toISOString() })], [R({ metric: 'soil_moisture', threshold: 20 })], [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 55, ts: new Date('2026-12-21T23:55:00+01:00').toISOString(), quality: 2 }]]);
  p('A3b Sensor (15 Min), Wert 23:55, gefragt 00:05: „Von heute habe ich keinen Messwert“ (wahr), nie ein Urteil „von heute“ aus dem Wert von gestern', f.wie.kern === 'alt' && hat(f.wie, 'Von heute habe ich keinen Messwert mit Regel') && hat(f.wie, 'gestern 23:55') && !hat(f.wie, 'Meldeabst'));
  f = fall('A3c', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 55, ts: new Date('2026-12-22T00:00:00+01:00').toISOString(), quality: 2 }]]);
  p('A3c Wert genau um Mitternacht: „heute 00:00“ (die Uhrzeit fehlt nicht)', f.wie.kern === 'gut' && hat(f.wie, '(heute 00:00, von Hand'));
  f = fall('A4', MITTAG, () => [P(), [S({ last_seen_at: vor(2) })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 50), M('battery', 90, 2)]]);
  p('A4 Sensor (15 Min): Feuchtewert 50 Min alt, Geraet meldet Batterie → DIESER Wert traegt kein Urteil', f.wie.kern === 'alt' && f.wasser.kern === 'alt' && hat(f.wasser, 'Bodenfeuchte: Dieser Wert von Gerät „Balkon Süd“ ist älter als drei seiner Meldeabstände.'));
  f = fall('A5', MITTAG, () => [P(), [S({ last_seen_at: vor(30 * TAG) })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 30 * TAG)]]);
  p('A5 Sensor 30 Tage still, OHNE Stale-Regel: nie „im Rahmen“', f.wie.kern === 'alt' && !hat(f.wie, 'im Rahmen') && hat(f.wie, 'Die letzte Meldung, die hier ankam, ist länger her als drei seiner Meldeabstände.'));
  f = fall('A5b', MITTAG, () => [P(), [S({ last_seen_at: vor(30 * TAG) })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 50, 2)]]);
  p('A5b Wert 2 Min alt, Geraete-Stempel 30 Tage alt: der WERT entscheidet → Urteil', f.wie.kern === 'gut' && !hat(f.wie, 'Meldeabst'));
  f = fall('A5c', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 50, 44)]]);
  const f45 = fall('A5d', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 50, 46)]]);
  p('A5c/d dieselbe Grenze wie die Stale-Regel: 44 Min traegt, 46 Min nicht (3 × 15 Min)', f.wie.kern === 'gut' && f45.wie.kern === 'alt');
  {
    // Die Grenze der Stimme IST die der Stale-Regel: mit einer Stale-Regel am Geraet kippen beide am selben Alter.
    const kipp = [44, 45, 46].map((min) => { const o = fall('A5e/' + min, MITTAG, () => [P(), [S({ last_seen_at: vor(min) })], [R({ op: 'stale', metric: null }), R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 50, min)]]); let st = '?'; try { Z.JETZT = MITTAG; st = welt(proto, P(), [S({ last_seen_at: vor(min) })], [R({ op: 'stale', metric: null })], []).pruefen('g1')[0].zustand; } catch (_) {} return st + '/' + o.wie.kern; });
    p('A5e gegen das Urteil der echten Stale-Regel gehalten (44 · 45 · 46 Min bei 900 s): beide kippen am selben Alter', kipp.join(' ') === 'erfuellt/gut erfuellt/gut verletzt/alt');
  }
  f = fall('A6', MITTAG, () => [P(), [S({ status: 'lost', last_seen_at: vor(30 * TAG) })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 10, 30 * TAG)]]);
  p('A6 lost + alter verletzter Wert: kein „ja“, kein Plan-Satz', f.wasser.kern === 'alt' && !hat(f.wasser, 'Nach deiner Regel ja') && hat(f.wie, 'nicht erreichbar'));
  f = fall('A6b', MITTAG, () => [P(), [S({ status: 'lost' })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 10, 5)]]);
  p('A6b lost, Wert von HEUTE (5 Min alt): trotzdem kein Urteil', f.wie.kern === 'alt' && f.wasser.kern === 'alt' && hat(f.wie, 'nicht erreichbar'));
  p('A6d verloren, Wert von HEUTE: der Kopfsatz sagt „keinen aktuellen Messwert“ — nicht „Von heute habe ich keinen“ (von heute IST einer da)', hat(f.wie, 'Ich habe keinen aktuellen Messwert mit Regel.') && !hat(f.wie, 'Von heute habe ich keinen') && hat(f.wasser, 'ich habe keinen aktuellen Feuchtewert') && !hat(f.wasser, 'von heute habe ich keinen'));
  f = fall('A6c', MITTAG, () => [P(), [C({ status: 'lost', last_seen_at: vor(120), cloud: { abgeglichen_am: vor(120) } })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 10, 120)]]);
  p('A6c gekoppelt und verloren, Abgleich 2 h her: der Satz nennt den Stand, den der Server zuletzt gab („nicht erreichbar“), nicht „noch nicht abgeholt“', f.wie.kern === 'alt' && hat(f.wie, 'nicht erreichbar') && !hat(f.wie, 'abgeholt'));
  f = fall('A7', MITTAG, () => [P(), [S({ status: 'paused' })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 30)]]);
  p('A7 pausiert, Wert von heute: kein Urteil, der Satz sagt „pausiert“', f.wie.kern === 'alt' && hat(f.wie, 'pausiert') && !hat(f.wie, 'nicht erreichbar'));
  f = fall('A8', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, -3 * TAG)]]);
  p('A8 Zeit in der Zukunft: nie ein Urteil', f.wie.kern === 'alt' && hat(f.wie, 'nicht stimmen kann'));
  f = fall('A8b', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 10, ts: 'kaputt', quality: 2 }]]);
  p('A8b Zeit unlesbar: nie ein Urteil, „Zeitpunkt unbekannt“', f.wie.kern === 'alt' && f.wasser.kern === 'alt' && hat(f.wie, 'Zeitpunkt unbekannt'));
  f = fall('A9', MITTAG, () => [P({ diary: [{ ts: vor(180), action: 'water' }] }), [G()], [R({ metric: 'soil_moisture', threshold: 12 })], [M('soil_moisture', 11, 225)]]);
  p('A9 trocken gemessen, DANACH gegossen: kein „ja“, sondern „von vor dem Giessen“', f.wasser.kern === 'gegossen' && !hat(f.wasser, 'Nach deiner Regel ja') && hat(f.wasser, 'gegossen: heute 09:00') && f.wie.kern !== 'aussen' && hat(f.wie, 'Ein Feuchtewert ist von vor dem Giessen (gegossen: heute 09:00)'));
  f = fall('A9b', MITTAG, () => [P({ diary: [], tasks: { water: { active: true, intervalDays: 7, lastDone: vor(180) } } }), [G()], [R({ metric: 'soil_moisture', threshold: 12 })], [M('soil_moisture', 11, 225)]]);
  p('A9b lastDone NACH der Messung, aber kein Giessen im Pflegeverlauf (Pflanze eben angelegt): bleibt „ja“', f.wasser.kern === 'ja' && !hat(f.wasser, 'Giessen'));
  f = fall('A9c', MITTAG, () => [P({ diary: [{ ts: vor(-600), action: 'water' }] }), [G()], [R({ metric: 'soil_moisture', threshold: 12 })], [M('soil_moisture', 11, 225)]]);
  p('A9c Giess-Eintrag mit Zeit in der ZUKUNFT zaehlt nicht', f.wasser.kern === 'ja');
  f = fall('A9f', MITTAG, () => [P({ diary: [{ ts: vor(30), action: 'water' }, { ts: vor(-20 * 60), action: 'water' }] }), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 10, 60)]]);
  p('A9f echtes Giessen 11:30 NACH der Messung + ein Eintrag von morgen (falsche Uhr): der von morgen verdeckt das echte nicht — kein „Nach deiner Regel ja“', f.wasser.kern === 'gegossen' && !hat(f.wasser, 'Nach deiner Regel ja') && hat(f.wasser, 'gegossen: heute 11:30') && f.wie.kern !== 'aussen');
  f = fall('A9d', MITTAG, () => [P({ diary: [{ ts: vor(180), action: 'fertilize' }, null, { ts: vor(100) }] }), [G()], [R({ metric: 'soil_moisture', threshold: 12 })], [M('soil_moisture', 11, 225)]]);
  p('A9d ein ANDERER Pflege-Eintrag nach der Messung (Duengen, eine Notiz) ist kein Giessen: bleibt „ja“', f.wasser.kern === 'ja' && f.wie.kern === 'aussen');
  f = fall('A9e', MITTAG, () => [P({ diary: [{ ts: vor(180), action: 'water' }] }), [G()], [R({ metric: 'air_temp', threshold: 3 })], [M('air_temp', 1, 225)]]);
  p('A9e T4 gilt nur fuer die Rolle Wasser: ein Giessen ueberholt keine Lufttemperatur', f.wie.kern === 'aussen' && !hat(f.wie, 'Giessen'));
  f = fall('A9g', MITTAG, () => [P({ diary: [{ ts: vor(30), action: 'water' }] }), [G()], [R({ metric: 'soil_moisture', threshold: 20, for_minutes: 120 })], [M('soil_moisture', 10, 60)]]);
  p('A9g die Regel WARTET noch (unter der Grenze, 120 Min verlangt), danach gegossen: nicht „Deine Regel wartet noch ab“, sondern „von vor dem Giessen“', f.wasser.kern === 'gegossen' && !hat(f.wasser, 'wartet noch ab') && hat(f.wasser, 'gegossen: heute 11:30') && f.wie.kern !== 'wartet' && !hat(f.wie, 'wartet noch ab') && hat(f.wie, 'Ein Feuchtewert ist von vor dem Giessen'));
  f = fall('A9h', MITTAG, () => [P({ diary: [{ ts: vor(30), action: 'water' }] }), [G()], [R({ metric: 'soil_moisture', op: 'above', threshold: 80 })], [M('soil_moisture', 50, 60)]]);
  p('A9h nur Obergrenze, VOR dem Giessen nicht darueber gemessen: kein „liegen im Rahmen“ und kein „nicht über deiner Obergrenze“ als Urteil — der Wert ist von vor dem Giessen', f.wie.kern !== 'gut' && !hat(f.wie, 'liegen im Rahmen') && !hat(f.wie, 'Im Rahmen deiner Regeln') && hat(f.wie, 'Ein Feuchtewert ist von vor dem Giessen (gegossen: heute 11:30)') && f.wasser.kern === 'gegossen' && !hat(f.wasser, 'Über deiner Obergrenze liegt der Feuchtewert von heute nicht'));
  f = fall('A10', MITTAG, () => [P({ diary: [{ ts: vor(10), action: 'water' }] }), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 60)]]);
  p('A10 feucht genug gemessen, danach gegossen: bleibt „nicht“ (Giessen macht nicht trockener)', f.wasser.kern === 'nein');
  f = fall('A11', MITTAG, () => [P({ tasks: { water: { active: true, intervalDays: 2, lastDone: vor(4 * TAG) } } }), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, TAG + 60)]]);
  p('A11 Wert von gestern + Giessen laut Plan faellig: der Plan-Satz steht da (Wasser UND Stand)', f.wasser.kern === 'alt' && hat(f.wasser, 'Nach deinem Giessplan ist Giessen fällig.') && hat(f.wie, 'Nach deinem Giessplan ist Giessen fällig.'));
  f = fall('A11b', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, TAG + 60)]]);
  p('A11b dieselbe Lage, Giessen NICHT faellig: kein Plan-Satz', !hat(f.wasser, 'Giessplan') && !hat(f.wie, 'Giessplan'));
  f = fall('A12', MITTAG, () => [P(), [S(), S({ id: 'g2', name: 'Fenster', last_seen_at: vor(30 * TAG) })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 50, 5)]]);
  p('A12 zweites Geraet ohne Werte und ohne Regel, seit 30 Tagen still: es kommt im Satz vor', hat(f.wie, 'Gerät „Fenster“: Die letzte Meldung, die hier ankam'));
  f = fall('A12b', MITTAG, () => [P(), [S(), S({ id: 'g2', name: 'Fenster', status: 'lost' })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 50, 5)]]);
  const f12c = fall('A12c', MITTAG, () => [P(), [S(), S({ id: 'g2', name: 'Fenster', status: 'paused' })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 50, 5)]]);
  p('A12b/c zweites Geraet ohne Werte, verloren bzw. pausiert: der Satz nennt es', hat(f.wie, 'Gerät „Fenster“ gilt als nicht erreichbar') && hat(f12c.wie, 'Gerät „Fenster“ ist pausiert'));
  f = fall('A12d', MITTAG, () => [P(), [S(), C({ id: 'g2', name: 'Fenster', last_seen_at: vor(30 * TAG), cloud: { abgeglichen_am: vor(30 * TAG) } })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 50, 5)]]);
  p('A12d zweites Geraet gekoppelt, ohne Werte, seit 30 Tagen nicht abgeglichen: „noch nicht abgeholt“, nicht „Meldeabstände“', hat(f.wie, 'Neuere Werte von Gerät „Fenster“ hat die App noch nicht abgeholt.') && !hat(f.wie, 'Meldeabst'));
  // gekoppelte Geraete: nicht abgeholt ist nicht „der Sensor schweigt“
  f = fall('A13', MITTAG, () => [P(), [C({ last_seen_at: vor(120), cloud: { abgeglichen_am: vor(120) } })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 120)]]);
  p('A13 gekoppelt, letzter Abgleich 2 h her: „noch nicht abgeholt“, nie „Meldeabstände“', f.wie.kern === 'alt' && hat(f.wie, 'Neuere Werte von Gerät „Balkon Süd“ hat die App noch nicht abgeholt.') && !hat(f.wie, 'Meldeabst') && hat(f.wasser, 'noch nicht abgeholt'));
  f = fall('A13b', MITTAG, () => [P(), [C({ last_seen_at: vor(120) })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 120)]]);
  p('A13b gekoppelt, vor 2 Min abgeglichen, Wert 2 h alt: jetzt ist es das Geraet („Meldeabstände“)', f.wie.kern === 'alt' && hat(f.wie, 'Meldeabst') && !hat(f.wie, 'abgeholt'));
  f = fall('A13c', MITTAG, () => [P(), [C({ cloud: undefined, last_seen_at: vor(120) })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 120)]]);
  p('A13c gekoppelt, NIE abgeglichen: „noch nicht abgeholt“', hat(f.wie, 'noch nicht abgeholt'));
  f = fall('A13d', MITTAG, () => [P(), [C({ capabilities: { metrics: [], interval_s: null }, cloud: { abgeglichen_am: vor(TAG + 30) } })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, TAG + 60)]]);
  const fheute = fall('A13e', MITTAG, () => [P(), [C({ capabilities: { metrics: [], interval_s: null }, cloud: { abgeglichen_am: vor(30) } })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, TAG + 60)]]);
  p('A13d/e gekoppelt OHNE Meldeintervall, Wert von gestern: Abgleich von gestern → „nicht abgeholt“, Abgleich von heute → nicht', hat(f.wie, 'noch nicht abgeholt') && !hat(fheute.wie, 'abgeholt') && fheute.wie.kern === 'alt');
  f = fall('A13f', MITTAG, () => [P(), [C({ last_seen_at: vor(120), cloud: { abgeglichen_am: vor(120) } })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 10, 5)]]);
  p('A13f gekoppelt, Abgleich alt, aber der WERT ist frisch (5 Min): Urteil, kein „nicht abgeholt“', f.wasser.kern === 'ja' && !hat(f.wie, 'abgeholt'));
  {
    // S6 · der EIGENE Abruf der Stimme ist gescheitert (der Dialog gibt mit, wann): der Abgleich stempelt das Geraet, BEVOR er
    // die Messwerte liest — ein Stempel bis zu diesem Scheitern belegt nicht, dass sie abgeholt sind.
    Z.JETZT = MITTAG; let o = {};
    try {
      const pl = P(), bau = () => [[C({ last_seen_at: vor(120) })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 120)]];   // abgeglichen vor 2 Min, Wert 2 h alt
      const sag = (opts, frage) => { const [ger, reg, wer] = bau(); return welt(proto, pl, ger, reg, wer).antwort(pl, frage || 'wie', opts).saetze.join(' | '); };
      o = { ohne: sag(undefined), fehl: sag({ abrufFehlAm: MITTAG - 60000 }), fehlWasser: sag({ abrufFehlAm: MITTAG - 60000 }, 'wasser'), gleich: sag({ abrufFehlAm: MITTAG - 120000 }), spaeter: sag({ abrufFehlAm: MITTAG - 10 * 60000 }), null0: sag({ abrufFehlAm: 0 }) };
    } catch (e) { o = { wirft: e.message }; }
    const abg = (t) => /noch nicht abgeholt/.test(t || '') && !/Meldeabst/.test(t || ''), sensor = (t) => /Meldeabst/.test(t || '') && !/abgeholt/.test(t || '');
    p('A13g gekoppelt, vor 2 Min gestempelt, Wert 2 h alt — der eigene Abruf ist DANACH gescheitert (auch im selben Augenblick): „noch nicht abgeholt“, nicht der Sensor (Stand und Wasser-Antwort)', sensor(o.ohne) && sensor(o.null0) && abg(o.fehl) && abg(o.fehlWasser) && abg(o.gleich));
    p('A13h dieselbe Lage, aber der Stempel ist JUENGER als das Scheitern (ein spaeterer Abgleich lief): wieder das Geraet („Meldeabstände“)', sensor(o.spaeter));
    // dasselbe fuer einen Wert OHNE Regel und fuer ein Geraet ganz ohne Wert (seit 30 Tagen still)
    let q = {};
    try {
      const pl = P(), f1 = { abrufFehlAm: MITTAG - 60000 };
      const ohneRegel = (opts) => welt(proto, pl, [C({ last_seen_at: vor(120) })], [], [M('soil_moisture', 55, 120)]).antwort(pl, 'wie', opts).saetze.join(' | ');
      const leer = (opts) => welt(proto, pl, [C({ last_seen_at: vor(30 * TAG) })], [], []).antwort(pl, 'wie', opts).saetze.join(' | ');
      q = { r0: ohneRegel(), r1: ohneRegel(f1), l0: leer(), l1: leer(f1) };
    } catch (e) { q = { wirft: e.message }; }
    p('A13i der gescheiterte eigene Abruf gilt auch fuer einen Wert ohne Regel und fuer ein Geraet ohne jeden Wert', sensor(q.r0) && abg(q.r1) && sensor(q.l0) && abg(q.l1));
  }
  Z.OFFLINE = true; f = fall('A14', MITTAG, () => [P(), [C({ last_seen_at: vor(300), cloud: { abgeglichen_am: vor(300) } })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 300)]]);
  const fhand = fall('A14h', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 2 * TAG)]]); Z.OFFLINE = false;
  p('A14 gekoppelt UND ohne Empfang: der Satz sagt, dass hier nichts ankommen kann — bei einem Geraet von Hand nicht', hat(f.wie, 'Ohne Empfang kommen hier keine neuen Messwerte an.') && !hat(fhand.wie, 'Ohne Empfang'));
  f = fall('A15', MITTAG, () => [P(), [C({ last_seen_at: vor(300), cloud: { abgeglichen_am: vor(300) } })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 300)]]);
  p('A15 dieselbe Lage MIT Empfang: kein Empfangs-Satz', !hat(f.wie, 'Ohne Empfang'));
  f = fall('A16', new Date('2026-12-22T23:50:00+01:00').getTime(), () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 10, ts: new Date('2026-12-22T00:05:00+01:00').toISOString(), quality: 2 }]]);
  p('A16 Hand, 00:05 gemessen, 23:50 gefragt: „von heute“ mit der Uhrzeit — kein „gerade“', f.wasser.kern === 'ja' && hat(f.wasser, 'heute 00:05') && hat(f.wie, 'Von heute liegt ein Messwert'));
  f = fall('A17', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 }), R({ metric: 'air_temp', threshold: 3 })], [M('soil_moisture', 10, TAG + 60), M('air_temp', 15, TAG + 30)]]);
  p('A17 zwei alte Werte, einer lag ausserhalb: der steht ZUERST', f.wie.kern === 'alt' && f.wie.s.findIndex((x) => x.indexOf('Bodenfeuchte: 10 %') === 0) < f.wie.s.findIndex((x) => x.indexOf('Lufttemperatur') === 0) && f.wie.s.findIndex((x) => x.indexOf('Bodenfeuchte: 10 %') === 0) > 0);
  f = fall('A18', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 }), R({ metric: 'air_temp', threshold: 3 })], [M('soil_moisture', 10, TAG + 60), M('air_temp', 15, 30)]]);
  p('A18 ein Wert von heute im Rahmen, einer von gestern (lag ausserhalb): „teilweise“ — der alte traegt kein Urteil, der von heute steht darunter', f.wie.kern === 'teilweise' && hat(f.wie, 'Ein Messwert ist nicht von heute oder nicht mehr aktuell. Für jetzt lese ich daraus nichts ab.') && hat(f.wie, 'Im Rahmen deiner Regeln liegt heute ein Messwert.') && !hat(f.wie, 'ausserhalb deiner Regeln') && !hat(f.wie, 'Alle Messwerte'));
  f = fall('A18b', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 }), R({ metric: 'air_temp', threshold: 3 }), R({ metric: 'air_humidity', threshold: 30 }), R({ metric: 'soil_temp', threshold: 5 })], [M('soil_moisture', 10, TAG + 60), M('air_humidity', 50, 2 * TAG), M('air_temp', 15, 30), M('soil_temp', 12, 20)]]);
  p('A18b zwei alte und zwei von heute: beide Zahlen stehen da', f.wie.kern === 'teilweise' && hat(f.wie, '2 Messwerte sind nicht von heute oder nicht mehr aktuell.') && hat(f.wie, 'Im Rahmen deiner Regeln liegen heute 2 Messwerte.'));
  // ── (B) was fehlt: ohne Regel, wartet, unplausibel, kein Wert, unlesbar ──
  f = fall('B1', MITTAG, () => [P(), [S()], [], [M('soil_moisture', 50, 5), M('light', 5200, 5)]]);
  p('B1 Werte ohne Regel: eigener Satz mit Wert, nie „meldet nichts“', f.wie.kern === 'ohne_regel' && hat(f.wie, '50 %') && hat(f.wasser, 'keine Regel') && hat(f.licht, '5200 lux') && !/nichts Brauchbares|keinen Sensor|nicht gemessen/.test(f.wie.t + f.wasser.t + f.licht.t));
  f = fall('B1b', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 20, enabled: false })], [M('soil_moisture', 10, 5)]]);
  p('B1b nur eine ABGESCHALTETE Regel: wie ohne Regel', f.wie.kern === 'ohne_regel' && f.wasser.kern === 'ohne_regel');
  f = fall('B1c', MITTAG, () => [P(), [S()], [R({ metric: 'air_temp', threshold: 3 })], [M('air_temp', 15, 5), M('soil_moisture', 50, 5)]]);
  p('B1c eine Regel im Rahmen UND ein Wert ohne Regel: „gut“ sagt „für die du eine Regel gesetzt hast“, der andere steht unter „Ohne Regel“', f.wie.kern === 'gut' && hat(f.wie, 'für die du eine Regel gesetzt hast') && hat(f.wie, 'Ohne Regel von dir bleiben:') && hat(f.wie, 'Bodenfeuchte: 50 % – dazu hast du keine Regel gesetzt'));
  f = fall('B1d', MITTAG, () => [P(), [S()], [], ['soil_moisture', 'air_temp', 'air_humidity', 'battery', 'soil_temp'].map((m) => M(m, 40, 5))]);
  p('B1d fuenf Werte ohne Regel: drei Zeilen, der Rest gezaehlt', f.wie.kern === 'ohne_regel' && f.wie.s.filter((x) => x.indexOf('dazu hast du keine Regel gesetzt') >= 0).length === 3 && hat(f.wie, 'Dazu kommen 2 weitere Messwerte.'));
  f = fall('B1e', MITTAG, () => [P(), [C({ last_seen_at: vor(120), cloud: { abgeglichen_am: vor(120) } })], [], [M('soil_moisture', 50, 120)]]);
  p('B1e gekoppelt, Wert ohne Regel 2 h alt, Abgleich 2 h her: auch dort „noch nicht abgeholt“', f.wie.kern === 'ohne_regel' && hat(f.wie, 'noch nicht abgeholt') && !hat(f.wie, 'Meldeabst'));
  f = fall('B2', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 20, for_minutes: 60 }), R({ metric: 'air_temp', threshold: 3 })], [M('soil_moisture', 50, 30), M('soil_moisture', 5, 10), M('soil_moisture', 5, 0), M('air_temp', 15, 5)]]);
  p('B2 Regel wartet: der Wert steht ZUERST, nie „Alle Messwerte“', f.wie.kern === 'wartet' && f.wie.s[0].indexOf('wartet noch ab') >= 0 && hat(f.wie, '5 %') && hat(f.wie, 'wenn das 60 Min anhält') && !hat(f.wie, 'Alle Messwerte') && f.wasser.kern === 'wartet');
  f = fall('B2b', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', op: 'above', threshold: 60, for_minutes: 60 }), R({ metric: 'air_temp', op: 'above', threshold: 30, for_minutes: 60 })], [M('soil_moisture', 50, 30), M('soil_moisture', 80, 10), M('soil_moisture', 80, 0), M('air_temp', 20, 30), M('air_temp', 35, 5)]]);
  p('B2b zwei OBERgrenzen warten: beide Zeilen sagen „über deiner Obergrenze“ und die Wartezeit', f.wie.kern === 'wartet' && hat(f.wie, '2 Messwerte von heute liegen ausserhalb deiner Grenzen, aber deine Regeln warten noch ab.') && hat(f.wie, 'Bodenfeuchte: 80 % – über deiner Obergrenze von 60 %; die Regel gilt erst, wenn das 60 Min anhält') && f.wasser.kern === 'wartet' && hat(f.wasser, 'Der Feuchtewert von heute liegt über deiner Obergrenze. Deine Regel wartet noch ab.'));
  f = fall('B2c', MITTAG, () => [P(), [G()], [R({ metric: 'air_temp', threshold: 5, for_minutes: 30 }), R({ metric: 'soil_moisture', threshold: 20, for_minutes: 120 })], [M('soil_moisture', 10, 60), M('air_temp', 2, 10)]]);
  p('B2c zwei wartende Regeln mit VERSCHIEDENER Wartezeit: jede Zeile nennt die Wartezeit IHRER Regel (Bodenfeuchte 120 Min, Lufttemperatur 30 Min)', f.wie.kern === 'wartet' && hat(f.wie, 'Bodenfeuchte: 10 % – unter deiner Untergrenze von 20 %; die Regel gilt erst, wenn das 120 Min anhält') && hat(f.wie, 'Lufttemperatur: 2 °C – unter deiner Untergrenze von 5 °C; die Regel gilt erst, wenn das 30 Min anhält') && hat(f.wasser, 'wenn das 120 Min anhält') && !hat(f.wasser, '30 Min'));
  f = fall('B3', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 140, 5, 'g1', 1)]]);
  p('B3 nur ein unplausibler Wert: er wird genannt, nicht verschwiegen und nicht gewertet', f.wie.kern === 'offen' && hat(f.wie, '140 %') && hat(f.wie, 'ausserhalb des Messbereichs'));
  f = fall('B3b', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 'kaputt', 5, 'g1', 1)]]);
  const f3c = fall('B3c', MITTAG, () => [P(), [S()], [], [M('soil_moisture', 140, 5, 'g1', 1)]]);
  p('B3b/c unplausibel und keine Zahl: „nicht lesbar“, nie „NaN“ · unplausibel OHNE Regel: der Wert wird genannt', hat(f.wie, 'nicht lesbar') && !/NaN/.test(f.wie.t + f.wasser.t) && f3c.wie.kern === 'leer' && hat(f3c.wie, '140 % – ausserhalb des Messbereichs'));
  f = fall('B4', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 20 })], []]);
  p('B4 Regel ohne jeden Wert: „noch kein Messwert“, Wasser „keinen brauchbaren Messwert“', f.wie.kern === 'offen' && hat(f.wie, 'Bodenfeuchte: noch kein Messwert') && f.wasser.kern === 'kein_wert');
  f = fall('B4b', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 20 }), R({ metric: 'light', threshold: 2000 })], []]);
  p('B4b zwei Regeln ohne Wert: „2 Regeln kann ich nicht prüfen“, Licht „keinen brauchbaren Messwert“', hat(f.wie, '2 Regeln kann ich nicht prüfen.') && f.licht.kern === 'kein_wert' && hat(f.licht, 'Für mein Licht gibt es noch keinen brauchbaren Messwert.'));
  f = fall('B4c', MITTAG, () => [P(), [S()], [R({ metric: null, threshold: 20 }), R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 50, 5)]]);
  p('B4c eine Regel OHNE Messgroesse (kaputte Daten): kein Satz mit „null“, die andere Regel zaehlt', f.wie.kern === 'gut' && !/\bnull\b/.test(f.wie.t + f.wasser.t + f.licht.t));
  f = fall('B5', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 'abc', 60)]]);
  const fnull = fall('B5b', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: null })], [M('soil_moisture', 50, 60)]]);
  p('B5 kaputte Daten (Wert keine Zahl / Grenze leer): nie „im Rahmen“, nie „NaN“, sondern „nicht lesbar“', f.wie.kern === 'offen' && fnull.wie.kern === 'offen' && hat(f.wie, 'nicht lesbar') && hat(fnull.wasser, 'nicht lesbar') && !/NaN|im Rahmen|Untergrenze von  /.test(f.wie.t + fnull.wie.t + f.wasser.t + fnull.wasser.t));
  {
    // S5 · was eine Grenze IST: eine endliche Zahl oder ein nicht-leerer Zahl-Text. Jede andere Form ist „nicht lesbar“.
    const mitGrenze = (name, sw, wert) => fall(name, MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: sw })], [M('soil_moisture', wert == null ? 10 : wert, 60)]]);
    const unlesbar = (o) => o.wie.kern === 'offen' && o.wasser.kern === 'unklar' && hat(o.wie, 'nicht lesbar') && hat(o.wasser, 'nicht lesbar') && !/Nach deiner Regel|im Rahmen|ausserhalb deiner Regeln|Untergrenze von/.test(o.wie.t + o.wasser.t);
    p('B5d Grenze aus LEERRAUM („ “): nicht lesbar — nie „nicht unter deiner Untergrenze von 0 %“', unlesbar(mitGrenze('B5d', ' ')));
    p('B5e Grenze als LISTE ([20]): nicht lesbar — nie ein Urteil an 20 %', unlesbar(mitGrenze('B5e', [20])));
    p('B5f Grenze als leerer Text („“): nicht lesbar', unlesbar(mitGrenze('B5f', '')));
    p('B5g Grenze true bzw. ein Objekt: nicht lesbar', unlesbar(mitGrenze('B5g', true, 0.5)) && unlesbar(mitGrenze('B5g2', {})));
    p('B5j Grenze unendlich (Zahl) bzw. „1e999“ (Text): nicht lesbar', unlesbar(mitGrenze('B5j', Infinity)) && unlesbar(mitGrenze('B5j2', '1e999')));
    const txt = mitGrenze('B5h', '20'), txtRand = mitGrenze('B5h2', ' 20 ');
    p('B5h Grenze als Zahl-TEXT („20“, auch mit Leerraum drumherum): lesbar — das Urteil steht da wie bei der Zahl', txt.wasser.kern === 'ja' && hat(txt.wie, 'Bodenfeuchte: 10 % – unter deiner Untergrenze von 20 %') && txtRand.wasser.kern === 'ja' && hat(txtRand.wie, 'unter deiner Untergrenze von 20 %'));
  }
  f = fall('B4d', MITTAG, () => [P(), [S()], [R({ op: 'stale', metric: 'soil_moisture', threshold: null })], [M('soil_moisture', 50, 5)]]);
  p('B4d eine Stale-Regel, die eine Messgroesse traegt: sie ist keine Grenze — der Wert steht als „ohne Regel“ da, nie „nicht lesbar“', f.wie.kern === 'ohne_regel' && hat(f.wie, 'Bodenfeuchte: 50 % – dazu hast du keine Regel gesetzt') && !hat(f.wie, 'nicht lesbar') && !hat(f.wie, 'kann ich nicht prüfen') && f.wasser.kern === 'ohne_regel');
  f = fall('B5k', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 'abc', TAG + 60)]]);
  p('B5k nicht lesbarer Wert von GESTERN: EINMAL „nicht lesbar“ unter „Eine Regel kann ich nicht prüfen“ — nicht zusaetzlich als alter Messwert', f.wie.kern === 'offen' && f.wie.s.filter((x) => x.indexOf('nicht lesbar') >= 0).length === 1 && !hat(f.wie, 'Von heute habe ich keinen') && !hat(f.wie, 'keinen aktuellen Messwert'));
  f = fall('B5c', MITTAG, () => [P(), [G()], [], [M('soil_moisture', 'abc', 60)]]);
  p('B5c ein Wert OHNE Regel, der keine Zahl ist: „nicht lesbar“, nie „NaN“', hat(f.wie, 'nicht lesbar') && !/NaN/.test(f.wie.t + f.wasser.t + f.licht.t));
  f = fall('B6', MITTAG, () => [P(), [G()], [], []]);
  p('B6 Geraet von Hand ohne Wert und ohne Regel: „noch nichts gemessen“', f.wie.kern === 'leer' && hat(f.wie, '„Topf“: noch nichts gemessen.'));
  f = fall('B6b', MITTAG, () => [P(), [S()], [], []]);
  p('B6b Sensor, der sich meldet, ohne Wert und ohne Regel: „noch kein Messwert“', f.wie.kern === 'leer' && hat(f.wie, 'Gerät „Balkon Süd“: noch kein Messwert.') && !hat(f.wie, 'Meldeabst'));
  f = fall('B6c', MITTAG, () => [P(), [S({ capabilities: { metrics: [], interval_s: null }, last_seen_at: vor(60) })], [], []]);
  p('B6c Sensor OHNE Meldeintervall, zuletzt vor einer Stunde gesehen, ohne Wert und Regel: „noch kein Messwert“ — nie ein Satz ueber Meldeabstaende, die es nicht gibt', f.wie.kern === 'leer' && hat(f.wie, 'Gerät „Balkon Süd“: noch kein Messwert.') && !hat(f.wie, 'Meldeabst'));
  f = fall('B1f', MITTAG, () => [P(), [S()], [], [M('soil_moisture', 0.4, 5)]]);
  p('B1f ein Wert OHNE Regel steht in der Rundung des Katalogs da (0,4 % → „0 %“): ohne Grenze gibt es nichts, wogegen genauer zu runden waere', hat(f.wie, 'Bodenfeuchte: 0 % – dazu hast du keine Regel gesetzt') && !hat(f.wie, '0,4 %'));
  // ── (C) Licht bei Nacht, Obergrenze nach dem Giessen ──
  f = fall('C1', NACHT, () => [P(), [S()], [R({ metric: 'light', threshold: 2000 })], reihe(96, 15, (i) => (i >= 40 && i <= 60) ? 5200 : 0, 'light')]);
  p('C1 Nacht, tagsueber hell genug: nie „ausserhalb deiner Regeln“, das Tageshoch steht da', f.wie.kern === 'letzter_dunkler' && f.licht.kern === 'letzter_dunkler' && hat(f.licht, 'Höchster Wert: 5200 lux') && hat(f.wie, 'Höchster Wert: 5200 lux') && !hat(f.wie, 'ausserhalb deiner Regeln'));
  f = fall('C1b', NACHT, () => [P(), [S()], [R({ metric: 'light', threshold: 2000 }), R({ metric: 'soil_moisture', threshold: 20 })], reihe(96, 15, (i) => (i >= 40 && i <= 60) ? 5200 : 0, 'light').concat([M('soil_moisture', 50, 5)])]);
  p('C1b Nacht-Licht + Feuchte im Rahmen: nie „Alle Messwerte“ neben einem Wert unter der Grenze', f.wie.kern === 'letzter_dunkler' && !hat(f.wie, 'Alle Messwerte') && hat(f.wie, 'Im Rahmen deiner Regeln liegt heute ein Messwert.'));
  f = fall('C2', NACHT, () => [P(), [S()], [R({ metric: 'light', threshold: 2000 })], reihe(96, 15, (i) => (i >= 40 && i <= 60) ? 800 : 0, 'light')]);
  p('C2 lueckenlos 24 h, kein Wert erreicht die Grenze: „jeder Lichtwert unter“ mit Hoechstwert und Zahl der Messwerte', f.licht.kern === 'tag_dunkel' && hat(f.licht, 'lag jeder Lichtwert unter deiner Untergrenze') && hat(f.licht, '800 lux') && hat(f.licht, '96 Messwerte') && f.wie.kern === 'aussen' && hat(f.wie, '96 Messwerte), deine Untergrenze: 2000 lux.'));
  f = fall('C3', NACHT, () => [P(), [G()], [R({ metric: 'light', threshold: 2000 })], [M('light', 0, 0)]]);
  p('C3 Hand, EIN Wert 0 lux um 22:10: kein Tagesurteil, sondern „sagt er nicht“', f.licht.kern === 'einzeln' && !hat(f.licht, 'jeder Lichtwert') && hat(f.wie, 'Ein einzelner Lichtwert sagt nicht'));
  f = fall('C4', NACHT, () => [P(), [S()], [R({ metric: 'light', threshold: 2000 })], reihe(5, 15, () => 0, 'light')]);
  p('C4 Sensor mit Luecke (nur der Abend): kein Tagesurteil', f.licht.kern === 'einzeln');
  f = fall('C9', NACHT, () => [P(), [S()], [R({ metric: 'light', threshold: 2000 })], reihe(96, 15, () => 0, 'light').filter((_, i) => i < 36 || i > 48)]);
  p('C9 Sensor mit Loch ueber Mittag (3 h ohne Wert): kein Tagesurteil — das Loch kann der helle Teil sein', f.licht.kern === 'einzeln');
  f = fall('C10', NACHT, () => [P(), [G()], [R({ metric: 'light', threshold: 2000 })], [M('light', 5000, 610), M('light', 0, 10)]]);
  p('C10 Hand, mittags 5000 lux, abends 0 lux: „wurde aber mehr gemessen“ — auch ohne Meldeintervall', f.licht.kern === 'letzter_dunkler' && hat(f.licht, 'Höchster Wert: 5000 lux (heute 12:00)'));
  f = fall('C10b', MITTAG, () => [P(), [G()], [R({ metric: 'light', threshold: 500 })], [M('light', 500, 300), M('light', 5, 10)]]);
  p('C10b das Tageshoch liegt GENAU auf der Grenze (500 lux bei Untergrenze 500): es lag nicht darunter — „wurde aber mehr gemessen“, kein „Ein einzelner Lichtwert“', f.licht.kern === 'letzter_dunkler' && hat(f.licht, 'Höchster Wert: 500 lux (heute 07:00)') && f.wie.kern === 'letzter_dunkler' && !hat(f.wie, 'Ein einzelner Lichtwert'));
  f = fall('C11', NACHT, () => [P(), [G()], [R({ metric: 'light', threshold: 2000 })], [M('light', 5000, 30 * 60), M('light', 0, 10)]]);
  p('C11 der helle Wert ist 30 Stunden alt: er zaehlt nicht fuer die letzten 24 Stunden', f.licht.kern === 'einzeln' && !hat(f.licht, 'mehr gemessen'));
  f = fall('C12', NACHT, () => [P(), [G()], [R({ metric: 'light', threshold: 2000 })], [M('light', 250000, 600, 'g1', 1), M('light', 0, 10)]]);
  p('C12 der helle Wert ist UNPLAUSIBEL (quality 1): er zaehlt nicht als Tageshoch', f.licht.kern === 'einzeln' && !hat(f.licht, '250000'));
  f = fall('C5', MITTAG, () => [P(), [G()], [R({ metric: 'light', op: 'above', threshold: 50000 })], [M('light', 0, 5)]]);
  p('C5 nur Licht-Obergrenze erfuellt bei 0 lux: nie „nicht unter deiner Untergrenze“', f.licht.kern === 'nur_oben' && !hat(f.licht, 'nicht unter deiner Untergrenze'));
  f = fall('C5b', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', op: 'above', threshold: 80 })], [M('soil_moisture', 5, 5)]]);
  p('C5b nur Feuchte-Obergrenze erfuellt bei 5 %: nie „Nach deiner Regel nicht“', f.wasser.kern === 'nur_oben' && !hat(f.wasser, 'Nach deiner Regel'));
  f = fall('C6', MITTAG, () => [P({ diary: [{ ts: vor(60), action: 'water' }] }), [S()], [R({ metric: 'soil_moisture', op: 'above', threshold: 60 })], [M('soil_moisture', 40, 90), M('soil_moisture', 70, 30), M('soil_moisture', 70, 5)]]);
  p('C6 Obergrenze nach dem Giessen: „Seit dem Giessen …“ mit Giesszeit', f.wasser.kern === 'nein_nass' && hat(f.wasser, 'Seit dem Giessen lag jeder Messwert darüber (gegossen: heute 11:00)') && hat(f.wie, 'Seit dem Giessen'));
  f = fall('C6b', MITTAG, () => [P({ diary: [{ ts: vor(60), action: 'water' }] }), [S()], [R({ metric: 'soil_moisture', op: 'above', threshold: 60 })], [M('soil_moisture', 40, 90), M('soil_moisture', 70, 30), M('soil_moisture', -5, 20, 'g1', 1), M('soil_moisture', 70, 5)]]);
  p('C6b seit dem Giessen ein UNPLAUSIBLER Wert dazwischen (−5 %, quality 1): er zaehlt nicht — „Seit dem Giessen lag jeder Messwert darüber“ steht da', f.wasser.kern === 'nein_nass' && hat(f.wasser, 'Seit dem Giessen lag jeder Messwert darüber (gegossen: heute 11:00)'));
  f = fall('C7', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', op: 'above', threshold: 60 })], [M('soil_moisture', 70, 5)]]);
  p('C7 Obergrenze OHNE eingetragenes Giessen: kein Giess-Satz', f.wasser.kern === 'nein_nass' && !hat(f.wasser, 'Giessen'));
  f = fall('C8', MITTAG, () => [P({ diary: [{ ts: vor(300), action: 'water' }] }), [S()], [R({ metric: 'soil_moisture', op: 'above', threshold: 60 })], [M('soil_moisture', 50, 200), M('soil_moisture', 70, 5)]]);
  p('C8 gegossen, danach zwischendurch NICHT ueber der Grenze: kein „Seit dem Giessen“', !hat(f.wasser, 'Seit dem Giessen'));
  f = fall('C13', MITTAG, () => [P(), [G()], [R({ metric: 'light', op: 'above', threshold: 50000 })], [M('light', 60000, 5)]]);
  p('C13 Licht ueber der Obergrenze: „liegt über deiner Obergrenze“ mit der Messzeile', f.licht.kern === 'zu_hell' && hat(f.licht, 'Der Lichtwert von heute liegt über deiner Obergrenze.') && hat(f.licht, 'Licht: 60000 lux – über deiner Obergrenze von 50000 lux'));
  f = fall('C14', MITTAG, () => [P(), [G()], [R({ metric: 'light', threshold: 2000 })], [M('light', 9000, 5)]]);
  p('C14 Licht nicht unter der Untergrenze: der Satz sagt genau das, kein „passt“', f.licht.kern === 'passt' && hat(f.licht, 'Der Lichtwert von heute liegt nicht unter deiner Untergrenze.') && !/passt/.test(f.licht.t));
  f = fall('C15', MITTAG, () => [P(), [G()], [R({ metric: 'light', threshold: 2000, for_minutes: 600 })], [M('light', 9000, 30), M('light', 100, 5)]]);
  p('C15 Licht-Regel wartet noch: „wartet noch ab“, kein Urteil ueber den Tag', f.licht.kern === 'wartet' && hat(f.licht, 'Der Lichtwert von heute liegt ausserhalb deiner Grenze. Deine Regel wartet noch ab.'));
  f = fall('C16', MITTAG, () => [P(), [G()], [R({ metric: 'light', threshold: 2000 })], [M('light', 9000, 3 * TAG)]]);
  const f16b = fall('C16b', MITTAG, () => [P(), [S({ last_seen_at: vor(60) })], [R({ metric: 'light', threshold: 2000 })], [M('light', 9000, 60)]]);
  p('C16 Lichtwert drei Tage alt bzw. Lichtsensor vier Meldeabstaende still: kein Urteil zum Licht', f.licht.kern === 'alt' && hat(f.licht, 'Das weiss ich nicht: von heute habe ich keinen Lichtwert.') && f16b.licht.kern === 'alt' && hat(f16b.licht, 'Das weiss ich nicht: ich habe keinen aktuellen Lichtwert.'));
  {
    // S4 · langer Meldeabstand (6 h): EIN dunkler Wert um 06:00 ist „lueckenlos“ (keine Pause > 3 Abstaende) — und trotzdem kein Tag.
    const um = (hhmm, w) => ({ geraet_id: 'g1', metric: 'light', wert: w == null ? 5 : w, ts: new Date('2026-12-' + hhmm + ':00+01:00').toISOString(), quality: 2 });
    const sechs = () => S({ capabilities: { metrics: [], interval_s: 21600 }, last_seen_at: new Date('2026-12-22T06:00:00+01:00').toISOString() });
    const lage = (werte) => () => [P(), [sechs()], [R({ metric: 'light', threshold: 500 })], werte];
    f = fall('C17', MITTAG, lage([um('22T06:00')]));
    p('C17 Meldeabstand 21600 s, EIN Wert 5 lux um 06:00: kein Tagesurteil („jeder Lichtwert“), kein „1 Messwerte“ — sondern „sagt er nicht“', f.licht.kern === 'einzeln' && !hat(f.licht, 'jeder Lichtwert') && !/\b1 Messwerte/.test(f.licht.t + f.wie.t) && !hat(f.wie, 'Höchster Wert') && hat(f.wie, 'Ein einzelner Lichtwert sagt nicht') && hat(f.licht, 'Licht: 5 lux – unter deiner Untergrenze von 500 lux (heute 06:00'));
    f = fall('C17b', MITTAG, lage([um('21T18:00'), um('22T00:00', 9), um('22T06:00')]));
    p('C17b dieselbe Lage mit DREI Werten in 24 h (18:00 · 00:00 · 06:00): das Tagesurteil steht da, mit Hoechstwert und „3 Messwerte“', f.licht.kern === 'tag_dunkel' && hat(f.licht, 'lag jeder Lichtwert unter deiner Untergrenze') && hat(f.licht, 'Höchster Wert: 9 lux (heute 00:00, 3 Messwerte), deine Untergrenze: 500 lux.') && hat(f.wie, '3 Messwerte), deine Untergrenze: 500 lux.'));
    f = fall('C17c', MITTAG, lage([um('22T00:00', 9), um('22T06:00')]));
    p('C17c mit ZWEI Werten (00:00 · 06:00): noch kein Tagesurteil', f.licht.kern === 'einzeln' && !hat(f.licht, 'jeder Lichtwert') && !hat(f.wie, 'Höchster Wert'));
    // Die Einzahl: nur erreichbar, wenn die Mindestzahl auf 1 gestellt wird — dann steht „ein Messwert“ da, nie „1 Messwerte“.
    f = fall('C17d', MITTAG, lage([um('22T06:00')]), proto.replace('var GS_STIMME_TAG_WERTE_MIN = 3;', 'var GS_STIMME_TAG_WERTE_MIN = 1;'));
    p('C17d Einzahl und Mehrzahl sind zwei Saetze: mit Mindestzahl 1 heisst es „ein Messwert“, nie „1 Messwerte“', f.licht.kern === 'tag_dunkel' && hat(f.licht, 'Höchster Wert: 5 lux (heute 06:00, ein Messwert), deine Untergrenze: 500 lux.') && hat(f.wie, '(heute 06:00, ein Messwert), deine Untergrenze: 500 lux.') && !/\b1 Messwerte/.test(f.licht.t + f.wie.t));
  }
  // ── (D) Ton, Quelle, Rundung, Plan ──
  f = fall('D1', MITTAG, () => [P({ tasks: { water: { active: true, intervalDays: 7, lastDone: vor(8 * TAG) } } }), [S()], [R({ metric: 'soil_moisture', threshold: 12, action: 'task:water' })], [M('soil_moisture', 11, 5)]]);
  p('D1 Regel „→ Giessen“ + Aufgabe heute faellig: Wert, Grenze, Zeit, Quelle und der Plan-Satz', f.wasser.kern === 'ja' && hat(f.wasser, '11 %') && hat(f.wasser, '12 %') && hat(f.wasser, 'heute 11:55') && hat(f.wasser, 'Gerät „Balkon Süd“') && hat(f.wasser, 'Giessen steht heute auf deinem Plan.') && hat(f.wie, 'Giessen steht heute auf deinem Plan.'));
  f = fall('D2', MITTAG, () => [P({ tasks: { water: { active: true, intervalDays: 7, lastDone: vor(8 * TAG) } } }), [S()], [R({ metric: 'soil_moisture', threshold: 12, action: 'notify' })], [M('soil_moisture', 11, 5)]]);
  p('D2 dieselbe Lage, Regel nur „melden“: KEIN Plan-Satz', f.wasser.kern === 'ja' && !hat(f.wasser, 'auf deinem Plan') && !hat(f.wie, 'auf deinem Plan'));
  f = fall('D3', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 12, action: 'task:water' })], [M('soil_moisture', 11, 5)]]);
  p('D3 Regel „→ Giessen“, Aufgabe NICHT faellig (eben abgehakt, verschoben): kein Plan-Satz', !hat(f.wasser, 'auf deinem Plan') && !hat(f.wie, 'auf deinem Plan'));
  f = fall('D3b', MITTAG, () => [P({ tasks: { water: { active: true, intervalDays: 7, lastDone: vor(6 * TAG) } } }), [S()], [R({ metric: 'soil_moisture', threshold: 12, action: 'task:water' })], [M('soil_moisture', 11, 5)]]);
  const f3bAlt = fall('D3b2', MITTAG, () => [P({ tasks: { water: { active: true, intervalDays: 7, lastDone: vor(6 * TAG) } } }), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, TAG + 60)]]);
  p('D3b Giessen ist erst MORGEN faellig (die Faellig-Liste reicht drei Tage weit): kein „steht heute auf deinem Plan“ und kein „ist Giessen fällig“', f.wasser.kern === 'ja' && !hat(f.wasser, 'auf deinem Plan') && !hat(f.wie, 'auf deinem Plan') && f3bAlt.wasser.kern === 'alt' && !hat(f3bAlt.wasser, 'Giessplan') && !hat(f3bAlt.wie, 'Giessplan'));
  f = fall('D3c', MITTAG, () => [P({ tasks: { water: { active: true, intervalDays: 7, lastDone: vor(3 * TAG) }, fertilize: { active: true, intervalDays: 14, lastDone: vor(20 * TAG) } } }), [S()], [R({ metric: 'soil_moisture', threshold: 12, action: 'task:water' })], [M('soil_moisture', 11, 5)]]);
  p('D3c DUENGEN ist heute faellig, Giessen nicht: kein Plan-Satz zum Giessen (eine andere Aufgabenart ist kein Giessen)', f.wasser.kern === 'ja' && !hat(f.wasser, 'auf deinem Plan') && !hat(f.wie, 'auf deinem Plan'));
  f = fall('D4', MITTAG, () => [P(), [S()], [R({ metric: 'battery', threshold: 20 })], [M('battery', 10, 5)]]);
  p('D4 Batterie: Messzeile „Batterie: 10 %“, kein Wort von Erde, Wasser, „mir“', hat(f.wie, 'Batterie: 10 % – unter deiner Untergrenze von 20 %') && !/Erde|Wasser|[Mm]ir |geht es/.test(f.wie.t) && f.wasser.kern === 'nicht_gemessen');
  f = fall('D5', MITTAG, () => [P(), [S()], [R({ metric: 'air_temp', threshold: 3 })], [M('air_temp', 1, 5)]]);
  p('D5 Frost-Regel: „Lufttemperatur: 1 °C – unter deiner Untergrenze von 3 °C“, kein „passt mir“, kein „Frost“', hat(f.wie, 'Lufttemperatur: 1 °C – unter deiner Untergrenze von 3 °C') && !/passt mir|Frost/.test(f.wie.t));
  f = fall('D6', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 19.6, 10)]]);
  p('D6 Rundung: 19,6 % unter 20 % steht nie als „20 % – unter … 20 %“', hat(f.wie, '19,6 %') && !hat(f.wie, ': 20 % –'));
  f = fall('D6b', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 20, 60)]]);
  p('D6b Wert GENAU auf der Grenze: „nicht unter“, nie „über deiner Untergrenze“ / „feuchter“', f.wie.kern === 'gut' && hat(f.wie, 'Bodenfeuchte: 20 % – nicht unter deiner Untergrenze von 20 %') && !/ – über deiner Untergrenze|feuchter/.test(f.wie.t + f.wasser.t));
  f = fall('D6c', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', op: 'above', threshold: 13.2 })], [M('soil_moisture', 13.4, 5)]]);
  const f6d = fall('D6d', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 12.5 })], [M('soil_moisture', 12.7, 5)]]);
  p('D6c/d Grenze mit Nachkommastelle: sie steht UNGERUNDET da, und der Wert steht so, dass der Satz stimmt (13,4 % über 13,2 % · 12,7 % nicht unter 12,5 %)', hat(f.wie, 'Bodenfeuchte: 13,4 % – über deiner Obergrenze von 13,2 %') && hat(f6d.wie, 'nicht unter deiner Untergrenze von 12,5 %') && !/: 13 % – (über|nicht unter)/.test(f.wie.t) && !hat(f6d.wie, 'von 13 %'));
  f = fall('D6e', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 19.999999, 10)]]);
  p('D6e 19,999999 % unter 20 %: reicht keine Rundung, steht der Rohwert da — nie „20 % – unter … 20 %“', f.wasser.kern === 'ja' && hat(f.wie, 'Bodenfeuchte: 19,999999 % – unter deiner Untergrenze von 20 %'));
  f = fall('D6f', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', op: 'above', threshold: 60 })], [M('soil_moisture', 60, 30)]]);
  p('D6f Wert GENAU auf der Obergrenze: „nicht über“', hat(f.wie, 'Bodenfeuchte: 60 % – nicht über deiner Obergrenze von 60 %'));
  f = fall('D7', MITTAG, () => [P(), [G()], [R({ metric: 'ph', op: 'above', threshold: 7 })], [M('ph', 7.4, 30)]]);
  p('D7 Groesse ohne Rolle (pH): allgemeine Zeile', hat(f.wie, 'pH-Wert: 7,4 pH – über deiner Obergrenze von 7 pH'));
  f = fall('D8', MITTAG, () => [P(), [S(), S({ id: 'g2', name: 'Fenster' })], [R({ metric: 'soil_moisture', threshold: 20 }), R({ metric: 'soil_moisture', threshold: 20, geraet_id: 'g2' })], [M('soil_moisture', 10, 5), M('soil_moisture', 50, 5, 'g2')]]);
  p('D8 zwei Geraete: das trockene entscheidet, steht zuerst — und das andere steht AUCH da (nicht gemittelt)', f.wasser.kern === 'ja' && f.wasser.s[1].indexOf('Balkon Süd') >= 0 && hat(f.wasser, 'Gerät „Fenster“') && f.wie.s[0].indexOf('ausserhalb') >= 0);
  f = fall('D8b', MITTAG, () => [P(), [1, 2, 3, 4].map((i) => G({ id: 'g' + i, name: 'T' + i })), [1, 2, 3, 4].map((i) => R({ geraet_id: 'g' + i, metric: 'soil_moisture', threshold: 20 })), [1, 2, 3, 4].map((i) => M('soil_moisture', 10, 60, 'g' + i))]);
  p('D8b vier Geraete, alle unter der Grenze: die Wasser-Antwort nennt ALLE vier (kein Deckel fuer „ausserhalb“, kein „Dazu kommt“)', f.wasser.kern === 'ja' && f.wasser.s.filter((x) => x.indexOf('unter deiner Untergrenze von 20 %') >= 0).length === 4 && !hat(f.wasser, 'Dazu kommt') && [1, 2, 3, 4].every((i) => hat(f.wasser, '„T' + i + '“')));
  f = fall('D9', MITTAG, () => [P(), [S()], ['soil_moisture', 'air_temp', 'air_humidity', 'battery', 'soil_temp'].map((m) => R({ metric: m, threshold: 60 })), ['soil_moisture', 'air_temp', 'air_humidity', 'battery', 'soil_temp'].map((m) => M(m, 40, 5))]);
  p('D9 fuenf verletzte Regeln: ALLE fuenf stehen da (Ausserhalb faellt nie unter den Deckel)', f.wie.s.filter((x) => x.indexOf('unter deiner Untergrenze') >= 0).length === 5 && hat(f.wie, 'Von heute liegen 5 Messwerte'));
  f = fall('D9b', MITTAG, () => [P(), [S()], ['soil_moisture', 'air_temp', 'air_humidity', 'battery', 'soil_temp'].map((m) => R({ metric: m, threshold: 20 })), ['soil_moisture', 'air_temp', 'air_humidity', 'battery', 'soil_temp'].map((m) => M(m, 40, 5))]);
  p('D9b fuenf Regeln im Rahmen: drei Zeilen, der Rest gezaehlt', f.wie.kern === 'gut' && f.wie.s.filter((x) => x.indexOf('nicht unter deiner Untergrenze') >= 0).length === 3 && hat(f.wie, 'Dazu kommen 2 weitere Messwerte.'));
  f = fall('D9c', MITTAG, () => [P(), [S()], ['soil_moisture', 'air_temp', 'air_humidity', 'battery'].map((m) => R({ metric: m, threshold: 20 })), ['soil_moisture', 'air_temp', 'air_humidity', 'battery'].map((m) => M(m, 40, 5))]);
  p('D9c vier Regeln im Rahmen: drei Zeilen und „ein weiterer Messwert“ (Einzahl)', hat(f.wie, 'Dazu kommt ein weiterer Messwert.') && !hat(f.wie, 'weitere Messwerte'));
  f = fall('D11', MITTAG, () => [P(), [G()], [R({ metric: 'co2', threshold: 400 })], [M('co2', 300, 5)]]);
  p('D11 Groesse, die der Katalog nicht kennt: die verletzte Regel wird trotzdem genannt', f.wie.kern === 'aussen' && hat(f.wie, 'co2: 300 – unter deiner Untergrenze von 400 (heute'));
  f = fall('D10', MITTAG, () => [P(), [], [], []]);
  p('D10 kein Geraet: sagt es, drei verschiedene Antworten', f.wie.kern === 'kein_geraet' && hat(f.wie, 'keinen Sensor und keine Messung von Hand') && hat(f.wasser, 'meine Erde wird nicht gemessen') && hat(f.licht, 'mein Licht wird nicht gemessen'));
  f = fall('D10b', MITTAG, () => [P(), [G()], [R({ metric: 'air_temp', threshold: 3 })], [M('air_temp', 15, 5)]]);
  p('D10b nur ein Thermometer: Wasser und Licht sagen „wird nicht gemessen“, nie ein Urteil aus der fremden Groesse', f.wie.kern === 'gut' && f.wasser.kern === 'nicht_gemessen' && f.licht.kern === 'nicht_gemessen' && hat(f.wasser, 'meine Erde wird nicht gemessen') && hat(f.licht, 'mein Licht wird nicht gemessen'));
  {
    // Die Rolle kommt aus der Tabelle der Stimme — oder aus einer Katalog-Spalte `rolle`, die gewinnt.
    const kat = Z.KATALOG; Z.KATALOG = kat.concat([{ key: 'substrat', label_de: 'Substratfeuchte', unit: '%', decimals: 0, rolle: 'wasser' }]);
    f = fall('D13', MITTAG, () => [P(), [G()], [R({ metric: 'substrat', threshold: 20 })], [M('substrat', 10, 5)]]);
    Z.KATALOG = kat;
    p('D13 eine Groesse, der der KATALOG die Rolle Wasser gibt: die Wasser-Frage antwortet aus ihr', f.wasser.kern === 'ja' && hat(f.wasser, 'Substratfeuchte: 10 % – unter deiner Untergrenze von 20 %'));
  }
  // Plan-Satz: dieselbe PFLANZE (Objekt), nicht nur dieselbe Id
  {
    let o; Z.JETZT = MITTAG;
    const pl = P({ tasks: { water: { active: true, intervalDays: 7, lastDone: vor(3 * TAG) } } }), zwilling = P({ tasks: { water: { active: true, intervalDays: 7, lastDone: vor(8 * TAG) } } });
    try { const W = welt(proto, pl, [S()], [R({ metric: 'soil_moisture', threshold: 12, action: 'task:water' })], [M('soil_moisture', 11, 5)]); W.plants.push(zwilling); o = W.antwort(pl, 'wasser').saetze.join(' | '); } catch (e) { o = 'WIRFT auf deinem Plan'; }
    p('D12 eine ANDERE Pflanze mit derselben Id (zweite Liste) ist faellig: kein Plan-Satz', o.indexOf('auf deinem Plan') < 0);
  }
  // ── (U) Regelpruefung und gelesener Wert widersprechen sich: nichts behaupten ──
  // Im Betrieb lesen beide denselben Wert; der Fall STELLT den Widerspruch (die echte Pruefung, ihr Urteil gekippt).
  f = fall('U1', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 30)]],
    proto + '\nvar _echtPruefen = gsRegelnPruefen; gsRegelnPruefen = function (id) { return _echtPruefen(id).map(function (z) { z.zustand = "verletzt"; return z; }); };');
  p('U1 die Regelpruefung sagt „verletzt“, der gelesene Wert liegt im Rahmen: weder „ausserhalb“ noch „im Rahmen“, sondern „lässt sich daran nicht prüfen“', f.wie.kern === 'offen' && hat(f.wie, 'Eine Regel kann ich nicht prüfen.') && hat(f.wie, 'Bodenfeuchte: 55 % – deine Regel lässt sich daran nicht prüfen') && f.wasser.kern === 'unklar' && hat(f.wasser, 'Das weiss ich nicht: deine Regel dazu lässt sich nicht prüfen.') && !/ausserhalb deiner Regeln|im Rahmen|Nach deiner Regel/.test(f.wie.t + f.wasser.t));
  alle.pop();   // der gestellte Widerspruch gehoert nicht in den Querschnitt E4 (dort gilt die ECHTE Regelpruefung)
  f = fall('U2', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, TAG + 60)]],
    proto + '\nvar _echtPruefen = gsRegelnPruefen; gsRegelnPruefen = function (id) { return _echtPruefen(id).map(function (z) { z.zustand = "verletzt"; return z; }); };');
  p('U2 derselbe Widerspruch an einem Wert von GESTERN: er steht EINMAL da, als alter Messwert — nicht zusaetzlich unter „Eine Regel kann ich nicht prüfen“', f.wie.kern === 'alt' && f.wie.s.filter((x) => x.indexOf('lässt sich daran nicht prüfen') >= 0).length === 1 && !hat(f.wie, 'Eine Regel kann ich nicht prüfen.'));
  alle.pop();
  // ── (S) der Stand beim Oeffnen (rein) ──
  {
    Z.JETZT = MITTAG; let ok = false;
    try {
      const pl = P(), W = welt(proto + '\nW.stand = _gsStimmeStandAnhaengen;', pl, [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 120)]);
      const v = [], a = W.antwort(pl, 'wie');
      const e1 = W.stand(v, a, 'x1'), e2 = W.stand(v, a, 'x2');
      // der Abgleich kommt gleich nach dem Oeffnen mit einem anderen Text: der eben geschriebene Stand wird UEBERSCHRIEBEN
      const a1 = { saetze: a.saetze.concat(['neu']), kern: a.kern }, e2b = W.stand(v, a1, 'x2b', e1), n2b = v.length;
      v.push({ von: 'nutzer', art: 'frage', text: 'Brauchst du Wasser?' }); v.push({ von: 'pflanze', art: 'antwort', text: W.antwort(pl, 'wasser').saetze.join('\n') });
      const e3 = W.stand(v, a1, 'x3');
      // nach einer Frage wird NICHT mehr ueberschrieben, sondern angehaengt
      const a2 = { saetze: a.saetze.concat(['x']), kern: a.kern }, e4 = W.stand(v, a2, 'x4', e1);
      ok = !!e1 && e2 === null && e2b === e1 && n2b === 1 && v[0].ts === 'x2b' && /neu$/.test(v[0].text) && e3 === null && !!e4 && e4 !== e1 && v.length === 4 && v[0].art === 'stand' && a.saetze.length >= 2 && v[3].text.split('\n').length === a.saetze.length + 1;
    } catch (e) { ok = false; }
    p('S1 Stand: gleiche Lage → EINE Blase, auch nach einer Schnellfrage; anderer Text → eine neue; der Abgleich gleich nach dem Oeffnen ueberschreibt statt zu verdoppeln', ok);
  }
  {
    // S2 · der zweite Tag mit GLEICHEM Messbild: derselbe Text mit „heute“ ist an einem anderen Kalendertag ein neuer Stand.
    // Jeder Tag hat seine eigene Welt (eigene Uhr); die Liste reist mit, wie im Speicher.
    const T1 = new Date('2026-12-21T12:00:00+01:00').getTime(), T1b = new Date('2026-12-21T23:50:00+01:00').getTime(), T2a = new Date('2026-12-22T00:10:00+01:00').getTime(), T2 = MITTAG, T3 = new Date('2026-12-23T12:00:00+01:00').getTime();
    const mess = (tag) => ({ geraet_id: 'g1', metric: 'soil_moisture', wert: 10, ts: new Date('2026-12-' + tag + 'T08:00:00+01:00').toISOString(), quality: 2 });
    const stand = (liste, zeit, p0, ger, reg, wer) => { Z.JETZT = zeit; const W = welt(proto + '\nW.stand = _gsStimmeStandAnhaengen;', p0, ger, reg, wer); const a = W.antwort(p0, 'wie'); return { e: W.stand(liste, a, new Date(zeit).toISOString()), a: a }; };
    let ok = false, okKein = false, okDatiert = false, okNacht = false, okRoh = false, okGiessen = false, okGestern = false;
    try {
      const pl = P(), reg = [R({ metric: 'soil_moisture', threshold: 20 })], v = [];
      const s1 = stand(v, T1, pl, [G()], reg, [mess('21')]), s1b = stand(v, T1 + 3600000, pl, [G()], reg, [mess('21')]);
      const s2 = stand(v, T2, pl, [G()], reg, [mess('21'), mess('22')]), s2b = stand(v, T2 + 3600000, pl, [G()], reg, [mess('21'), mess('22')]);
      ok = !!s1.e && s1b.e === null && !!s2.e && s2.e !== s1.e && s2b.e === null && v.length === 2 && v[0].text === v[1].text && /heute 08:00/.test(v[1].text) && s1.a.relativ === true && v[1].ts === new Date(T2).toISOString();
      // ohne Zeitangabe („kein Sensor“): auch am naechsten Tag KEINE zweite Blase
      const vk = [], k1 = stand(vk, T1, pl, [], [], []), k2 = stand(vk, T2, pl, [], [], []);
      okKein = !!k1.e && k2.e === null && vk.length === 1 && k1.a.relativ === false;
      // ein Wert mit DATUM (drei Tage alt): der Text bleibt an den Folgetagen wahr → keine neue Blase
      const vd = [], alt = [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 55, ts: new Date('2026-12-19T08:00:00+01:00').toISOString(), quality: 2 }];
      const d1 = stand(vd, T2, pl, [G()], reg, alt), d2 = stand(vd, T3, pl, [G()], reg, alt);
      okDatiert = !!d1.e && d2.e === null && vd.length === 1 && d1.a.relativ === false && /19\.12\.2026/.test(vd[0].text);
      // der Tag ist der KALENDERTAG in Ortszeit: 23:50 und 00:10 (Europe/Zurich) sind zwei Tage, in UTC derselbe (22:50 / 23:10)
      const vn = [], n1 = stand(vn, T1b, pl, [], [], []);
      Z.JETZT = T2a; const Wn = welt(proto + '\nW.stand = _gsStimmeStandAnhaengen;', pl, [], [], []);
      const gleicherText = { saetze: vn[0].text.split('\n'), kern: 'x', relativ: true }, n2 = Wn.stand(vn, gleicherText, new Date(T2a).toISOString());
      okNacht = !!n1.e && !!n2 && vn.length === 2;
      // nur ein UNPLAUSIBLER Wert, an zwei Tagen zur selben Uhrzeit: auch seine Zeile sagt „heute 08:00“
      const roh = (tag) => Object.assign(mess(tag), { wert: 140, quality: 1 }), vr = [];
      const r1 = stand(vr, T1, pl, [G()], reg, [roh('21')]), r2 = stand(vr, T2, pl, [G()], reg, [roh('21'), roh('22')]);
      okRoh = !!r1.e && !!r2.e && vr.length === 2 && vr[0].text === vr[1].text && /ausserhalb des Messbereichs.*heute 08:00/.test(vr[1].text);
      // ein alter Wert (19.12.) und an zwei Tagen um 09:00 gegossen: „gegossen: heute 09:00“ ist die relative Angabe
      const giess = (tag) => ({ action: 'water', ts: new Date('2026-12-' + tag + 'T09:00:00+01:00').toISOString() }), vg = [], w19 = [mess('19')];
      const g1 = stand(vg, T1, P({ diary: [giess('21')] }), [G()], reg, w19), g2 = stand(vg, T2, P({ diary: [giess('21'), giess('22')] }), [G()], reg, w19);
      okGiessen = !!g1.e && !!g2.e && vg.length === 2 && vg[0].text === vg[1].text && /gegossen: heute 09:00/.test(vg[1].text) && /am 19\.12\.2026 um 08:00/.test(vg[1].text);
      // „gestern 08:00“ an zwei Tagen (der Wert von Tag 1 kam erst nachtraeglich an: spaeter Abgleich, rueckdatierte Handmessung)
      const vy = [], y1 = stand(vy, T1, pl, [G()], reg, [mess('20')]), y2 = stand(vy, T2, pl, [G()], reg, [mess('20'), mess('21')]);
      okGestern = !!y1.e && !!y2.e && vy.length === 2 && vy[0].text === vy[1].text && /gestern 08:00/.test(vy[1].text);
    } catch (e) { ok = false; }
    p('S2 zweiter Tag, gleiches Messbild (Handmessung 08:00, 10 %, an zwei Tagen): der Text ist derselbe, aber an Tag 2 steht EIN NEUER Stand von heute da — am selben Tag keiner', ok);
    p('S2b ein Stand ohne Zeitangabe („kein Sensor“) wiederholt sich am naechsten Tag nicht', okKein);
    p('S2c ein Stand mit DATIERTEM Wert (drei Tage alt, „am 19.12.2026“) wiederholt sich am naechsten Tag nicht', okDatiert);
    p('S2e dasselbe fuer einen nur UNPLAUSIBLEN Wert („ausserhalb des Messbereichs … heute 08:00“ an zwei Tagen): ein neuer Stand', okRoh);
    p('S2f dasselbe fuer das GIESSEN (alter Wert, an zwei Tagen um 09:00 gegossen: „gegossen: heute 09:00“): ein neuer Stand', okGiessen);
    p('S2g dasselbe fuer „gestern 08:00“ (der Wert des Vortags kam nachtraeglich an): ein neuer Stand', okGestern);
    p('S2d der Tag ist der Kalendertag in ORTSZEIT (23:50 → 00:10 in Europe/Zurich ist ein anderer Tag, in UTC derselbe)', okNacht);
  }
  // ── (E) Querschnitt ueber ALLE Faelle ──
  const alleSaetze = [].concat(...alle.map((o) => [].concat(o.wie.s, o.wasser.s, o.licht.s)));
  p('E1 kein Befehl in irgendeinem Satz', !alleSaetze.some((s) => /\bBitte\b|giess mich|[Ss]tell mich|Lass die|abtrocknen/.test(s)));
  p('E1b kein „gerade“ / „im Moment“ / „geht es mir gut“ in irgendeinem Satz', !alleSaetze.some((s) => /\b[Gg]erade\b|[Ii]m Moment|geht es mir gut|feucht genug|Licht passt/.test(s)));
  p('E2 jeder Satz mit einem Messwert einer Regel nennt die Messzeit in der Klammer', alleSaetze.filter((s) => /deiner (Unter|Ober)grenze von /.test(s)).every((s) => /\((heute|gestern|am) [^)]*\)|Zeitpunkt unbekannt/.test(s)));
  p('E2b jede Messzeile nennt ihre Quelle', alleSaetze.filter((s) => /deiner (Unter|Ober)grenze von |keine Regel gesetzt \(/.test(s)).every((s) => /von Hand, „|Gerät „/.test(s)));
  p('E3 nichts wirft, keine Antwort ist leer', !alle.some((o) => o.wirft || !o.wie.s.length || !o.wasser.s.length || !o.licht.s.length));
  p('E4 Stimme und gsRegelnPruefen meinen dieselbe Regel gleich (aussen = verletzt · innen = erfuellt · sonst nicht_pruefbar; „unlesbar“ ist die benannte Ausnahme)', alle.every((o) => { const br = o.befunde.filter((b) => b.op); return br.length === o.regeln.length && br.every((b, i) => b.art === 'unlesbar' || ({ aussen: 'verletzt', innen: 'erfuellt' })[b.art] === (o.regeln[i].zustand === 'nicht_pruefbar' ? undefined : o.regeln[i].zustand)); }));
  const lit = []; proto.replace(/_gsSatz\(\s*'((?:[^'\\]|\\.)*)'/g, (_, t) => { lit.push(t); return _; });
  const ges = Object.values(sammler(proto));
  p('E5 jede Vorlage steht im Uebersetzer-Sammler (also < 120 Zeichen, Literal, kein „+“), und _gsSatz bekommt NUR Literale', lit.length > 40 && lit.every((t) => ges.indexOf(t) >= 0) && (proto.match(/_gsSatz\(/g) || []).length === lit.length);
  p('E6 kein Wort zur Essbarkeit in einer Vorlage', !lit.some((t) => /\bess(en|bar)|giftig|verzehr|geniess|geniessbar/i.test(t)));
  p('E7 kein fester Vergleich einer Messgroesse (metric === …) im Stimme-Code', !/\bmetric\s*[!=]==?\s*'/.test(proto) && !/\bk\.key\s*[!=]==?\s*'/.test(proto));
  p('E8 kein „undefined“, „null“, „NaN“, „[object“ in irgendeinem Satz', !alleSaetze.some((s) => /undefined|\bnull\b|NaN|\[object/.test(s)));
  return { n, rot: rotL, lit };
}

Z.GESAGT = new Set();
const basis = lauf(PROTO, ZEIG);
const gesagt = Z.GESAGT; Z.GESAGT = null;
gruen += basis.n - basis.rot.length; rot += basis.rot.length;
basis.rot.forEach((r) => console.log('!! ' + r));
console.log('Teil 1 · Faelle: ' + basis.n + ' · rot: ' + basis.rot.length + ' · Vorlagen: ' + basis.lit.length + ' (verschieden: ' + new Set(basis.lit).size + ', laengste: ' + (basis.lit.length ? Math.max(...basis.lit.map((t) => t.length)) : 0) + ' Zeichen)');
if (process.argv[2] === 'vorlagen') [...new Set(basis.lit)].forEach((t) => console.log(JSON.stringify(t)));

// ── Teil 2 · jede Vorlage der RECHNUNG wird in mindestens einem Fall gesagt ──────────────────────────────────
// Ein Satz, den kein Fall ausloest, ist ungeprueft: wer eine Vorlage hinzufuegt, braucht einen Fall, der sie sagt.
{
  const rl = []; RECHNUNG.replace(/_gsSatz\(\s*'((?:[^'\\]|\\.)*)'/g, (_, t) => { if (rl.indexOf(t) < 0) rl.push(t); return _; });
  // Die EINE benannte Ausnahme: der Rueckfall fuer eine Antwort ohne jeden Satz. Mit den heutigen Arten der Befunde
  // greift immer ein Zweig davor (jedes Geraet ergibt mindestens einen Befund, jeder Befund faellt in eine Gruppe).
  const NIE = ['Dazu kann ich nichts sagen.'];
  pruefe('jede Vorlage der Rechnung wird in einem Fall gesagt (' + rl.length + ' Vorlagen, ' + NIE.length + ' benannter Rueckfall)', rl.filter((t) => !gesagt.has(t) && NIE.indexOf(t) < 0), []);
  pruefe('der benannte Rueckfall wird wirklich nie gesagt (sonst gehoert er nicht auf die Liste)', NIE.filter((t) => gesagt.has(t)), []);
}

// ── Teil 3 · fuenf Sprachen (s8/K4): was die Stimme SAGT, steht im Uebersetzer-Sammler ───────────────────────
// Der Sammler (die echte gsI18nMeldungenAusQuelltext) liest den Quelltext der App; ein Satz, der ueber eine Variable
// in _gsSatz geht, fehlt dort und bleibt in fr/it/en/es deutsch. Gemessen wird die Ware: was in den Faellen oben
// wirklich durch die echte _gsSatz ging, dazu die drei Schnellfragen ueber die echte _gsStimmeFrage.
try {
  const gesammelt = Object.values(sammler(html));
  const fragen = [];
  new Function('_gsSatz', 'fragen', ausziehen('_gsStimmeFrage') + "\n['wie', 'wasser', 'licht'].forEach(function (k) { fragen.push(_gsStimmeFrage(k)); });")((t) => { gesagt.add(t); return t; }, fragen);
  pruefe('s8 · die drei Schnellfragen sind drei Saetze', fragen.filter((t) => /\?$/.test(t)).length, 3);
  pruefe('s8 · jeder Satz, den die Stimme in den Faellen sagt, steht im Uebersetzer-Sammler (' + gesagt.size + ' Saetze)', Array.from(gesagt).filter((t) => gesammelt.indexOf(t) < 0), []);
  // Was im Dialog und am Knopf steht, ohne durch die Rechnung zu gehen
  const fest = ['Stimme', 'Was sagt die Pflanze?', 'Schliessen', 'Noch nichts gesagt.', 'Speicher voll — die Nachricht der Pflanze wurde nicht gesichert.', 'Speicher voll — die Antwort wurde nicht gesichert.'];
  pruefe('s8 · Knopf, Titel, Leerzustand und die zwei Saetze bei vollem Speicher stehen im Uebersetzer-Sammler', fest.filter((t) => gesammelt.indexOf(t) < 0), []);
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

// ── Teil 5 · Gegenproben: je Teil der Rechnung eine Mutation, und jede macht mindestens einen Fall rot ───────
// [Name, Fundstelle im echten Quelltext (genau einmal), Ersatz, Faelle, die rot werden MUESSEN (Kuerzel; leer = irgendeiner)]
const M_ = [
  ['T1 ausgebaut (jeder Wert gilt als von heute)', "return stufe === 'heute' ? 'heute' : 'datiert';", "return 'heute';", ['A1', 'A3', 'A11', 'A13d/e', 'A17']],
  ['T2 ausgebaut (3 Intervalle am Wert)', "if (iv && alt > GS_STIMME_STILL_INTERVALLE * iv * 1000) {", "if (false) {", ['A4', 'A5c/d']],
  ['T2 misst am Geraete-Stempel statt am Wert', "var iv = _gsStimmeIntervall(g), alt = Date.now() - new Date(ts).getTime();", "var iv = _gsStimmeIntervall(g), alt = Date.now() - new Date((g && g.last_seen_at) || ts).getTime();", ['A4', 'A5b', 'A5c/d']],
  ['T2 mit anderer Grenze als die Stale-Regel (2 statt 3)', "var GS_STIMME_STILL_INTERVALLE = 3;", "var GS_STIMME_STILL_INTERVALLE = 2;", ['A5c/d', 'A5e']],
  ['stilles Geraet ohne Wert und Regel wird verschwiegen', "if (isFinite(a) && a > GS_STIMME_STILL_INTERVALLE * iv * 1000) zl = 'still';", "", ['A12']],
  ['verlorenes Geraet ohne Wert und Regel wird verschwiegen', "if (g.status === 'lost') zl = 'verloren'; else if (g.status === 'paused') zl = 'pausiert';", "if (g.status === 'paused') zl = 'pausiert';", ['A12b/c']],
  ['pausiertes Geraet ohne Wert und Regel wird verschwiegen', "if (g.status === 'lost') zl = 'verloren'; else if (g.status === 'paused') zl = 'pausiert';", "if (g.status === 'lost') zl = 'verloren';", ['A12b/c']],
  ['stilles gekoppeltes Geraet ohne Wert: der Sensor ist schuld, auch wenn nie abgeholt wurde', "abrufAlt: zl === 'still' && !_gsStimmeAbgeholt(g, fehlAm) });", "abrufAlt: false });", ['A12d']],
  ['lost zaehlt nicht mehr', "if (g && g.status === 'lost') return 'verloren';", "", ['A6', 'A6b']],
  ['paused zaehlt nicht mehr', "if (g && g.status === 'paused') return 'pausiert';", "", ['A7']],
  ['Zukunft/unlesbare Zeit traegt ein Urteil', "if (stufe === 'ohne' || stufe === 'zukunft') return 'uhr';", "", ['A8']],
  ['„gestern“ wird nicht mehr erkannt', "return tag === g ? 'gestern' : 'frueher';", "return 'frueher';", ['A3']],
  ['Mitternacht hat keine Uhrzeit', "var z = _gsKalZeit(ts) || '00:00';", "var z = _gsKalZeit(ts);", ['A3c']],
  ['T4: Giessen nach der Messung zaehlt nicht', "if (b.rolle === 'wasser' && gegossen && gegossen > tw &&", "if (false && gegossen > tw &&", ['A9']],
  ['T4: Giessen ueberholt AUCH „nicht unter der Untergrenze“', "((b.op === 'below' && (b.art === 'aussen' || b.art === 'wartet')) || (b.op === 'above' && b.art === 'innen'))) b.gegossen", "true) b.gegossen", ['A10']],
  ['T4 ueberholt eine WARTENDE Regel nicht mehr', "(b.op === 'below' && (b.art === 'aussen' || b.art === 'wartet'))", "(b.op === 'below' && (b.art === 'aussen'))", ['A9g']],
  ['T4 ueberholt „nicht ueber der Obergrenze“ nicht mehr', "|| (b.op === 'above' && b.art === 'innen'))) b.gegossen = gegossen;", "|| false)) b.gegossen = gegossen;", ['A9h']],
  ['T4 gilt fuer jede Messgroesse (nicht nur Rolle Wasser)', "if (b.rolle === 'wasser' && gegossen && gegossen > tw &&", "if (gegossen && gegossen > tw &&", ['A9e']],
  ['T4 liest lastDone statt den Pflegeverlauf', "  return t || null;\n}", "  var ld = p && p.tasks && p.tasks.water && p.tasks.water.lastDone ? new Date(p.tasks.water.lastDone).getTime() : 0; if (ld <= jetzt && ld > t) t = ld;\n  return t || null;\n}", ['A6', 'A9b', 'C7']],
  ['T4: ein Giess-Eintrag in der Zukunft zaehlt', "if (x <= jetzt && x > t) t = x;", "if (x > t) t = x;", ['A9c']],
  ['T4: ein Giess-Eintrag in der Zukunft verdeckt das echte Giessen (Stand vor S2: erst das Maximum, dann verwerfen)', "if (x <= jetzt && x > t) t = x; } });\n  return t || null;", "if (x > t) t = x; } });\n  return (t && t <= jetzt) ? t : null;", ['A9f']],
  ['T4: jeder Pflege-Eintrag gilt als Giessen', "if (e && e.action === 'water') {", "if (e) {", ['A9d']],
  ['Plan-Satz bei altem Wert ausgebaut (Wasser)', "if (frage === 'wasser' && L.giessenFaellig) s.push(_gsSatz('Nach deinem Giessplan ist Giessen fällig.'));", "", ['A11']],
  ['Plan-Satz bei altem Wert ohne Blick auf den Plan', "if (L.giessenFaellig && rest2.some(function (b) { return b.rolle === 'wasser'; }))", "if (rest2.some(function (b) { return b.rolle === 'wasser'; }))", ['A11b']],
  ['nicht abgeholt wird nicht erkannt (der Sensor ist schuld)', "if (b.abrufAlt) return _gsSatz('Neuere Werte von Gerät „{1}“ hat die App noch nicht abgeholt.', wo);", "", ['A13', 'A13c', 'A13d/e']],
  ['nicht abgeholt gilt immer bei gekoppelten Geraeten', "  if (!isFinite(t)) return false;\n  if (fehlAm && t <= fehlAm) return false;", "  return false;", ['A13b']],
  ['ein gescheiterter eigener Abruf zaehlt nicht (Stand vor S6: der Stempel allein gilt als abgeholt)', "  if (fehlAm && t <= fehlAm) return false;\n", "", ['A13g']],
  ['ein gescheiterter eigener Abruf gilt auch gegen einen JUENGEREN Stempel', "if (fehlAm && t <= fehlAm) return false;", "if (fehlAm) return false;", ['A13h']],
  ['ein Scheitern im selben Augenblick wie der Stempel zaehlt nicht (< statt <=)', "if (fehlAm && t <= fehlAm) return false;", "if (fehlAm && t < fehlAm) return false;", ['A13g']],
  ['das Scheitern des eigenen Abrufs kommt in den Befunden mit Regel nicht an', "b.abrufAlt = (b.zeit === 'datiert' || b.zeit === 'wert_still' || b.zeit === 'still') && !_gsStimmeAbgeholt(g, fehlAm);\n      // Kaputte Daten", "b.abrufAlt = (b.zeit === 'datiert' || b.zeit === 'wert_still' || b.zeit === 'still') && !_gsStimmeAbgeholt(g);\n      // Kaputte Daten", ['A13g']],
  ['das Scheitern des eigenen Abrufs kommt bei Werten ohne Regel nicht an', "b.abrufAlt = (b.zeit === 'datiert' || b.zeit === 'wert_still' || b.zeit === 'still') && !_gsStimmeAbgeholt(g, fehlAm);\n      befunde.push(b);\n    });\n    if (", "b.abrufAlt = (b.zeit === 'datiert' || b.zeit === 'wert_still' || b.zeit === 'still') && !_gsStimmeAbgeholt(g);\n      befunde.push(b);\n    });\n    if (", ['A13i']],
  ['das Scheitern des eigenen Abrufs kommt bei einem Geraet ohne Wert nicht an', "abrufAlt: zl === 'still' && !_gsStimmeAbgeholt(g, fehlAm) });", "abrufAlt: zl === 'still' && !_gsStimmeAbgeholt(g) });", ['A13i']],
  ['das Scheitern des eigenen Abrufs reist nicht von der Antwort in die Befunde', "var L = gsPflanzenStimmeBefunde(p, opts), s = [], B = L.befunde;", "var L = gsPflanzenStimmeBefunde(p), s = [], B = L.befunde;", ['A13g']],
  ['nicht abgeholt ueberdeckt „verloren“ und „pausiert“', "b.abrufAlt = (b.zeit === 'datiert' || b.zeit === 'wert_still' || b.zeit === 'still') && !_gsStimmeAbgeholt(g, fehlAm);\n      // Kaputte Daten", "b.abrufAlt = !_gsStimmeAbgeholt(g, fehlAm);\n      // Kaputte Daten", ['A6c']],
  ['nicht abgeholt wird bei Werten ohne Regel nicht erkannt', "b.abrufAlt = (b.zeit === 'datiert' || b.zeit === 'wert_still' || b.zeit === 'still') && !_gsStimmeAbgeholt(g, fehlAm);\n      befunde.push(b);\n    });\n    if (", "b.abrufAlt = false;\n      befunde.push(b);\n    });\n    if (", ['B1e']],
  ['Empfangs-Satz ohne Blick auf den Empfang', "if (fern && typeof navigator !== 'undefined' && navigator.onLine === false)", "if (fern)", ['A15']],
  ['Empfangs-Satz auch fuer Geraete von Hand', "if (b.g && b.g.cloud_id && _gsStimmeAlt(b)) fern = true;", "if (b.g && _gsStimmeAlt(b)) fern = true;", ['A14']],
  ['Kopfsatz im Stand: immer „Von heute habe ich keinen“ (auch bei verlorenem Geraet mit Wert von heute)', "if (!heute.length) s.push(rest2.every(function (b) { return b.zeit === 'datiert'; })", "if (!heute.length) s.push(true", ['A6d']],
  ['Kopfsatz der Wasser-Antwort: immer „von heute habe ich keinen“', "var nurDat = alt.every(function (b) { return b.zeit === 'datiert'; });", "var nurDat = true;", ['A6d']],
  ['alte Werte: was ausserhalb lag, steht nicht mehr zuerst', "altSaetze(rest2); zeilen(aussenZuerst(rest2), 99);", "altSaetze(rest2); zeilen(rest2.slice().reverse(), 99);", ['A17']],
  ['Werte ohne Regel werden nicht gelesen', "      if (mitRegel[mk]) return;", "      return;", ['B1']],
  ['ein Wert ohne Regel, der keine Zahl ist, wird gezeigt', "if (w.plausibel && !(typeof w.plausibel.wert === 'number' && isFinite(w.plausibel.wert))) b.art = 'unlesbar';", "", ['B5c']],
  ['eine Regel ohne Messgroesse bekommt den Namen „null“', "      if (z.metric == null) return; ", "      ", ['B4c']],
  ['Wartezeit aus der ERSTEN Regel statt aus der Regel mit dieser Id', "if (alleRegeln[i] && alleRegeln[i].id === z.regel_id) { r = alleRegeln[i]; break; }", "if (alleRegeln[i]) { r = alleRegeln[i]; break; }", ['B2c']],
  ['eine Stale-Regel mit Messgroesse wird als Grenze gelesen', "if (!z || z.op === 'stale') return;", "if (!z) return;", ['B4d']],
  ['ein nicht lesbarer alter Wert steht zusaetzlich als alter Messwert da', "var mitW = B.filter(function (b) { return b.w && b.op && b.art !== 'unlesbar'; });", "var mitW = B.filter(function (b) { return b.w && b.op; });", ['B5k']],
  ['ein Widerspruch an einem alten Wert steht zusaetzlich unter „nicht pruefbar“', "|| b.art === 'unlesbar' || (b.art === 'unklar' && !_gsStimmeAlt(b)); });\n  var leerG", "|| b.art === 'unlesbar' || (b.art === 'unklar'); });\n  var leerG", ['U2']],
  ['ein Geraet ohne Meldeintervall gilt als still, sobald es je gesehen wurde', "if (g.status === 'lost') zl = 'verloren'; else if (g.status === 'paused') zl = 'pausiert';\n      else if (iv && g.last_seen_at)", "if (g.status === 'lost') zl = 'verloren'; else if (g.status === 'paused') zl = 'pausiert';\n      else if (g.last_seen_at)", ['B6c']],
  ['ein Wert ohne Regel wird gegen eine Grenze 0 gerundet', "if (gegen == null || gegen === '' || !isFinite(g) || !isFinite(x)) return _gsStimmeFmt(v, k);", "if (false) return _gsStimmeFmt(v, k);", ['B1f']],
  ['wartende Regel gilt als unklar', "else if (z.zustand === 'nicht_pruefbar' && aussen && b.warte) b.art = 'wartet';", "", ['B2']],
  ['Widerspruch zwischen Regelpruefung und Wert: die Stimme glaubt der Regelpruefung', "else b.art = 'unklar'; ", "else b.art = z.zustand === 'verletzt' ? 'aussen' : 'innen'; ", ['U1']],
  ['unplausibler Wert wird verschwiegen', "b.art = w.letzter ? 'unplausibel' : 'kein_wert';", "b.art = 'kein_wert';", ['B3']],
  ['ein unplausibler Wert gilt als plausibel', "    if (m.quality !== 2) return;\n", "", ['B3']],
  ['unplausibel und keine Zahl: „NaN“ im Satz', "if (b.art === 'unplausibel' && rohZahl) return", "if (b.art === 'unplausibel') return", ['B3b/c']],
  ['kaputte Daten werden gewertet (keine Lesbarkeits-Pruefung)', "if (!_gsStimmeLesbar(lp.wert, z.threshold)) { b.art = 'unlesbar'; befunde.push(b); return; }", "", ['B5', 'E8']],
  ['Lesbar: jede Grenze, aus der Number() eine Zahl macht (Stand vor S5: Leerraum = 0, [20] = 20)', "  if (typeof schwelle === 'number') return isFinite(schwelle);\n  return typeof schwelle === 'string' && schwelle.trim() !== '' && isFinite(Number(schwelle));", "  return schwelle !== null && schwelle !== '' && typeof schwelle !== 'boolean' && isFinite(Number(schwelle));", ['B5d', 'B5e']],
  ['Lesbar: Leerraum gilt als Grenze 0', "schwelle.trim() !== ''", "schwelle !== ''", ['B5d']],
  ['Lesbar: ein leerer Text gilt als Grenze 0', " && schwelle.trim() !== ''", "", ['B5d', 'B5f']],
  ['Lesbar: jede Form von Grenze gilt (Liste, true, Objekt), solange Number() endlich ist', "return typeof schwelle === 'string' && schwelle.trim() !== '' && isFinite(Number(schwelle));", "return String(schwelle).trim() !== '' && isFinite(Number(schwelle));", ['B5e', 'B5g']],
  ['Lesbar: ein Zahl-Text gilt nicht mehr als Grenze', "return typeof schwelle === 'string' && schwelle.trim() !== '' && isFinite(Number(schwelle));", "return false;", ['B5h']],
  ['Lesbar: eine unendliche Grenze gilt', "if (typeof schwelle === 'number') return isFinite(schwelle);", "if (typeof schwelle === 'number') return true;", ['B5j']],
  ['Lesbar: ein unendlicher Zahl-Text gilt', "schwelle.trim() !== '' && isFinite(Number(schwelle));", "schwelle.trim() !== '' && !isNaN(Number(schwelle));", ['B5j']],
  ['„gut“ sagt wieder „Alle Messwerte von heute liegen im Rahmen“ ohne Einschraenkung', "_gsSatz('Alle Messwerte von heute, für die du eine Regel gesetzt hast, liegen im Rahmen.')", "_gsSatz('Alle Messwerte von heute liegen im Rahmen deiner Regeln.')", ['B1c']],
  ['Nacht-Licht zaehlt nicht mehr als eigener Kern („gut“ daneben)', "if (letzterDunkler.length) { if (!kernW) kernW = 'letzter_dunkler';", "if (letzterDunkler.length) {", ['C1', 'C1b']],
  ['Licht: Tagesgang ausgebaut', "if (!(b.rolle === 'licht' && b.op === 'below' && b.art === 'aussen')) return null;", "return null;", ['C1', 'C1b', 'C2', 'C3', 'C4', 'C9', 'C10']],
  ['Licht: jede Reihe gilt als lueckenlos', "o.gedeckt = !!(iv && o.n24 >= GS_STIMME_TAG_WERTE_MIN && !o.luecke && jetzt - o._vor <= GS_STIMME_STILL_INTERVALLE * iv * 1000);", "o.gedeckt = true;", ['C3', 'C4', 'C9']],
  ['Licht: ein Tagesurteil aus EINEM Wert (Stand vor S4: keine Mindestzahl)', "o.gedeckt = !!(iv && o.n24 >= GS_STIMME_TAG_WERTE_MIN && ", "o.gedeckt = !!(iv && o.n24 > 0 && ", ['C17', 'C17c']],
  ['Licht: die Mindestzahl ist 2 statt 3', "var GS_STIMME_TAG_WERTE_MIN = 3;", "var GS_STIMME_TAG_WERTE_MIN = 2;", ['C17c']],
  ['Licht: mehr als die Mindestzahl verlangt (> statt >=)', "o.n24 >= GS_STIMME_TAG_WERTE_MIN", "o.n24 > GS_STIMME_TAG_WERTE_MIN", ['C17b']],
  ['Licht: die Einzahl fehlt („1 Messwerte“)', "return b.n24 === 1 ? _gsSatz('Höchster Wert: {1} ({2}, ein Messwert), deine Untergrenze: {3}.', wert, wann, sw)", "return false ? _gsSatz('Höchster Wert: {1} ({2}, ein Messwert), deine Untergrenze: {3}.', wert, wann, sw)", ['C17d']],
  ['Licht: Luecken zwischen Werten werden nicht erkannt', "else if (!iv || t - o._vor > GS_STIMME_STILL_INTERVALLE * iv * 1000) o.luecke = true;", "", ['C9']],
  ['Licht: eine Luecke am Anfang der 24 Stunden wird nicht erkannt', "if (o._vor == null) { if (!iv || t - (jetzt - GS_STIMME_TAG_MS) > GS_STIMME_STILL_INTERVALLE * iv * 1000) o.luecke = true; }", "if (o._vor == null) { if (!iv) o.luecke = true; }", ['C4']],
  ['Licht: das Tageshoch zaehlt Werte, die aelter sind als 24 Stunden', "isFinite(t) && jetzt - t <= GS_STIMME_TAG_MS && t <= jetzt) {", "isFinite(t) && t <= jetzt) {", ['C11']],
  ['Licht: ein Tageshoch GENAU auf der Grenze gilt als darunter (> statt >=)', "if (b.hoch && b.hoch.wert >= Number(b.schwelle)) return 'tag_ok';", "if (b.hoch && b.hoch.wert > Number(b.schwelle)) return 'tag_ok';", ['C10b']],
  ['Licht: Obergrenze erfuellt heisst „nicht unter deiner Untergrenze“', "else if (iU.length) { kern = 'passt';", "else if (iU.length || iO.length) { kern = 'passt'; iU = iU.concat(iO);", ['C5']],
  ['Wasser: Obergrenze erfuellt heisst „Nach deiner Regel nicht“', "else if (iU.length) { kern = 'nein';", "else if (iU.length || iO.length) { kern = 'nein'; iU = iU.concat(iO);", ['C5b']],
  ['Obergrenze: „seit dem Giessen“ ohne Pruefung der Werte', "if (seither.length && seither.every(function (m) { return typeof m.wert === 'number' && m.wert > sw; })) b.nachGiessen = gegossen;", "b.nachGiessen = gegossen;", ['C8']],
  ['Obergrenze: „seit dem Giessen“ zaehlt auch unplausible Werte', "return m && m.quality === 2 && new Date(m.ts).getTime() >= gegossen;", "return m && new Date(m.ts).getTime() >= gegossen;", ['C6b']],
  ['Obergrenze: Giessen wird nie genannt', "b.nachGiessen = gegossen;", "b.nachGiessen = null;", ['C6']],
  ['Plan-Satz ohne Blick auf die Aktion der Regel', "if (aU.some(function (b) { return b.aktion === 'task:water'; }) && L.giessenFaellig)", "if (L.giessenFaellig)", ['D2']],
  ['Plan-Satz ohne Blick auf den Plan', "if (aU.some(function (b) { return b.aktion === 'task:water'; }) && L.giessenFaellig)", "if (aU.some(function (b) { return b.aktion === 'task:water'; }))", ['D3']],
  ['Plan-Satz im Stand ohne Blick auf den Plan', "return b.rolle === 'wasser' && b.op === 'below' && b.aktion === 'task:water'; }) && L.giessenFaellig)", "return b.rolle === 'wasser' && b.op === 'below' && b.aktion === 'task:water'; }))", ['D3']],
  ['Plan-Satz: „faellig“ reicht drei Tage weit (days <= 2 statt <= 0)', "x.key === 'water' && x.days <= 0;", "x.key === 'water' && x.days <= 2;", ['D3b']],
  ['Plan-Satz: jede faellige Aufgabenart gilt als Giessen', "x.plant === p && x.key === 'water' && x.days <= 0;", "x.plant === p && x.days <= 0;", ['D3c']],
  ['Plan-Satz vergleicht die Id statt die Pflanze', "return x && x.plant === p && x.key === 'water' && x.days <= 0;", "return x && x.plant && p && x.plant.id === p.id && x.key === 'water' && x.days <= 0;", ['D12']],
  ['Rundung: Anzeige mit der Katalog-Rundung allein', "if (seite(Math.round(x * p10) / p10) === seite(x)) return", "if (true) return", ['D6', 'D6c/d']],
  ['Rundung: reicht keine Stelle, steht wieder die Katalog-Rundung da', "  return (String(x).replace('.', ',') + (k && k.unit ? ' ' + k.unit : '')).trim();\n}", "  return _gsStimmeFmt(v, k);\n}", ['D6e']],
  ['Rundung: die Grenze der Person wird gerundet', "function _gsStimmeGrenze(sw, k) { return (String(Number(sw)).replace('.', ',') + (k && k.unit ? ' ' + k.unit : '')).trim(); }", "function _gsStimmeGrenze(sw, k) { return _gsStimmeFmt(sw, k); }", ['D6c/d']],
  ['eine Groesse ohne Einheit endet auf ein Leerzeichen', "function _gsStimmeFmt(v, k) { return String(_gsMwFmt(v, k)).trim(); }", "function _gsStimmeFmt(v, k) { return String(_gsMwFmt(v, k)); }", ['D11']],
  ['Grenzfall: „über deiner Untergrenze“ statt „nicht unter“', "_gsSatz('{1}: {2} – nicht unter deiner Untergrenze von {3} ({4}, {5}).'", "_gsSatz('{1}: {2} – über deiner Untergrenze von {3} ({4}, {5}).'", ['D6b', 'D9b']],
  ['Grenzfall: „unter deiner Obergrenze“ statt „nicht über“', "_gsSatz('{1}: {2} – nicht über deiner Obergrenze von {3} ({4}, {5}).'", "_gsSatz('{1}: {2} – unter deiner Obergrenze von {3} ({4}, {5}).'", ['D6f']],
  ['Deckel auch fuer „ausserhalb“ in der Wasser-Antwort', "zeig(aU, 99);\n", "zeig(aU, GS_STIMME_ZEILEN_MAX);\n", ['D8b']],
  ['Deckel auch fuer „ausserhalb“', "zeilen(aussen, 99);", "zeilen(aussen, GS_STIMME_ZEILEN_MAX);", ['D9']],
  ['kein Deckel fuer „im Rahmen“', "    zeilen(innen, GS_STIMME_ZEILEN_MAX);", "    zeilen(innen, 99);", ['D9b']],
  ['kein Deckel fuer „ohne Regel“', "altSaetze(ohne); zeilen(ohne, GS_STIMME_ZEILEN_MAX); }", "altSaetze(ohne); zeilen(ohne, 99); }", ['B1d']],
  ['Wasser: das zweite Geraet faellt weg', "if (rest.length) zeilen(aussenZuerst(rest), 99);", "", ['D8']],
  ['Stimme liest den ERSTEN plausiblen Wert statt des letzten', "    o.plausibel = m;", "    if (!o.plausibel) o.plausibel = m;", ['B2']],
  ['Quelle fehlt in der Zeile (Geraet von Hand ohne Namen)', "_gsSatz('von Hand, „{1}“', (g && g.name) || '?')", "_gsSatz('von Hand gemessen')", ['A2', 'E2b']],
  ['die Rolle Wasser steht nicht mehr in der Tabelle', "var GS_STIMME_GROESSEN = { soil_moisture: { rolle: 'wasser' }, light: { rolle: 'licht' } };", "var GS_STIMME_GROESSEN = { light: { rolle: 'licht' } };", ['A2', 'D1']],
  ['eine Rolle aus dem Katalog zaehlt nicht', "  if (k && typeof k.rolle === 'string') return k.rolle;\n", "", ['D13']],
  ['Stand: jede Oeffnung schreibt', "if (letzter && letzter.text === text && !(antwort.relativ && _gsDayKey(new Date(letzter.ts)) !== _gsDayKey(new Date(jetztIso)))) return null;", "", ['S1', 'S2']],
  ['Stand: derselbe Text mit „heute“ gilt auch am naechsten Tag (Stand vor S3)', " && !(antwort.relativ && _gsDayKey(new Date(letzter.ts)) !== _gsDayKey(new Date(jetztIso)))) return null;", ") return null;", ['S2']],
  ['Stand: JEDER gleiche Text wiederholt sich am naechsten Tag (auch „kein Sensor“ und ein datierter Wert)', "!(antwort.relativ && _gsDayKey(", "!(_gsDayKey(", ['S2b', 'S2c']],
  ['Stand: die Zeit eines nur unplausiblen Werts zaehlt nicht als relative Angabe', "return [b.w && b.w.ts, b.roh && b.roh.ts, b.gegossen].some(", "return [b.w && b.w.ts, b.gegossen].some(", ['S2e']],
  ['Stand: die Giesszeit zaehlt nicht als relative Angabe', "return [b.w && b.w.ts, b.roh && b.roh.ts, b.gegossen].some(", "return [b.w && b.w.ts, b.roh && b.roh.ts].some(", ['S2f']],
  ['Stand: nur „heute“ zaehlt als relative Angabe, „gestern“ nicht', "return st === 'heute' || st === 'gestern'; });\n  });", "return st === 'heute'; });\n  });", ['S2g']],
  ['Stand: relativ wird nie erkannt', "return st === 'heute' || st === 'gestern'; });\n  });", "return false; });\n  });", ['S2']],
  ['Stand: der Tag wird in UTC verglichen (toISOString) statt in Ortszeit', "_gsDayKey(new Date(letzter.ts)) !== _gsDayKey(new Date(jetztIso))", "new Date(letzter.ts).toISOString().slice(0, 10) !== new Date(jetztIso).toISOString().slice(0, 10)", ['S2d']],
  ['Stand: der Abgleich verdoppelt statt zu ueberschreiben', "if (ersetze && liste.length && liste[liste.length - 1] === ersetze && ersetze.art === 'stand') {", "if (false) {", ['S1']],
  ['Stand: ueberschrieben wird auch nach einer Frage dazwischen', "if (ersetze && liste.length && liste[liste.length - 1] === ersetze && ersetze.art === 'stand') {", "if (ersetze) {", ['S1']],
  ['Stand: verglichen wird mit der letzten Nachricht der Pflanze, nicht mit dem letzten Stand', "if (e && e.von === 'pflanze' && e.art === 'stand') letzter = e;", "if (e && e.von === 'pflanze') letzter = e;", ['S1']],
  ['ein Befehl kehrt zurueck', "_gsSatz('Nach deiner Regel ja: der Feuchtewert von heute liegt unter deiner Untergrenze.')", "_gsSatz('Nach deiner Regel ja: der Feuchtewert von heute liegt unter deiner Untergrenze. Bitte giess mich.')", ['E1']],
  ['„gerade“ kehrt zurueck', "_gsSatz('Von heute liegt ein Messwert ausserhalb deiner Regeln.')", "_gsSatz('Gerade liegt ein Messwert ausserhalb deiner Regeln.')", ['A16', 'E1b']],
  ['eine Vorlage ueber 120 Zeichen', "_gsSatz('Für mich ist noch nichts Brauchbares gemessen.')", "_gsSatz('Für mich ist noch nichts Brauchbares gemessen, und deshalb kann ich dir zu Wasser, Licht und allem anderen leider gar nichts sagen.')", ['E5']],
  ['eine Vorlage geht ueber eine Variable in _gsSatz', "_gsSatz('Dazu kann ich nichts sagen.')", "_gsSatz(GS_STIMME_KEY)", ['E5']],
  ['ein Satz zur Essbarkeit', "_gsSatz('Dazu kann ich nichts sagen.')", "_gsSatz('Ob ich essbar bin, kann ich nicht sagen.')", ['E6']],
  ['fester Messgroessen-Vergleich', "function _gsStimmeAlt(b) {", "function _gsStimmeAlt(b) { if (b.k && b.k.key === 'battery') return false;", ['E7']],
];
// [Name mit Grund, Fundstelle (genau einmal), Ersatz] — vier Bedingungen, die ein anderer Teil der Rechnung schon erzwingt.
// Gemessen am 22.12.2026 mit je 4000 Zufallswelten (echte gegen mutierte Rechnung, jede Antwort verglichen): kein Unterschied.
const GLEICHWERTIG = [
  ['Tageshoch zaehlt auch Werte mit Zeit in der Zukunft — gleichwertig, weil gsMesswerte nach Zeit sortiert: gibt es einen Zukunftswert, IST er der letzte plausible, seine Zeit-Klasse ist „uhr“, und der Tagesgang wird fuer ihn nie gefragt', "jetzt - t <= GS_STIMME_TAG_MS && t <= jetzt) {", "jetzt - t <= GS_STIMME_TAG_MS) {"],
  ['Deckung ohne „bis jetzt gemeldet“ — gleichwertig, weil der Tagesgang nur fuer einen Wert von heute gefragt wird, und der ist bei einem Geraet mit Meldeabstand hoechstens drei Abstaende alt (T2): das ist dieselbe Bedingung', "o.gedeckt = !!(iv && o.n24 >= GS_STIMME_TAG_WERTE_MIN && !o.luecke && jetzt - o._vor <= GS_STIMME_STILL_INTERVALLE * iv * 1000);", "o.gedeckt = !!(iv && o.n24 >= GS_STIMME_TAG_WERTE_MIN && !o.luecke);"],
  ['Deckung ohne „hat ein Meldeintervall“ — gleichwertig, weil ohne Meldeintervall schon der erste Wert als Luecke zaehlt', "o.gedeckt = !!(iv && o.n24 >= GS_STIMME_TAG_WERTE_MIN && ", "o.gedeckt = !!(o.n24 >= GS_STIMME_TAG_WERTE_MIN && "],
  ['„Seit dem Giessen“ ohne „gegossen vor dem letzten Wert“ — gleichwertig, weil nach einem Giessen NACH dem letzten Wert kein plausibler Wert seither da ist und der Satz an „mindestens einer“ haengt', "b.art === 'aussen' && gegossen && gegossen <= tw) {", "b.art === 'aussen' && gegossen) {"],
];
if (basis.rot.length) console.log('Teil 5 · Gegenproben: uebersprungen — die Faelle sind schon ohne Mutation rot');
else {
  let stumm = 0;
  for (const [name, a, b, muss] of M_) {
    const treffer = PROTO.split(a).length - 1;
    if (treffer !== 1) { stumm++; rot++; console.log('!! Gegenprobe trifft den Quelltext nicht genau einmal (' + treffer + '): ' + name); continue; }
    let r; try { r = lauf(PROTO.replace(a, b), false); } catch (e) { r = { rot: ['(Syntax) ' + e.message] }; }
    const kuerzel = r.rot.map((x) => x.split(' ')[0]);
    const fehlt = (muss || []).filter((k) => kuerzel.indexOf(k) < 0);
    if (!r.rot.length) { stumm++; rot++; console.log('!! Gegenprobe bleibt GRUEN (dieser Teil hat keinen Fall): ' + name); }
    else if (fehlt.length) { stumm++; rot++; console.log('!! Gegenprobe macht ' + fehlt.join(', ') + ' nicht rot (rot: ' + kuerzel.join(',') + '): ' + name); }
    else gruen++;
    if (ZEIG || process.argv[2] === 'gegen') console.log('  rot ' + String(r.rot.length).padStart(2) + ' · ' + name + ' → ' + kuerzel.join(','));
  }
  console.log('Teil 5 · Gegenproben: ' + M_.length + ' · ohne den erwarteten roten Fall: ' + stumm);
  // Die DRITTE Klasse: Mutationen, die GRUEN bleiben, weil sie am Ergebnis nichts aendern koennen — benannt mit Grund statt
  // verschwiegen. Wird eine davon rot, ist sie nicht mehr gleichwertig und gehoert mit ihrem Fall in die Liste oben; trifft
  // sie den Quelltext nicht mehr genau einmal, ist der Grund neu zu pruefen.
  let ungleich = 0;
  for (const [name, a, b] of GLEICHWERTIG) {
    const treffer = PROTO.split(a).length - 1;
    if (treffer !== 1) { ungleich++; rot++; console.log('!! gleichwertige Mutation trifft den Quelltext nicht genau einmal (' + treffer + '): ' + name); continue; }
    let r; try { r = lauf(PROTO.replace(a, b), false); } catch (e) { r = { rot: ['(Syntax) ' + e.message] }; }
    if (r.rot.length) { ungleich++; rot++; console.log('!! als gleichwertig gefuehrt, macht aber ' + r.rot.map((x) => x.split(' ')[0]).join(', ') + ' rot — gehoert in die Gegenproben: ' + name); }
    else gruen++;
  }
  console.log('Teil 5 · benannt gleichwertig (bleiben gruen, mit Grund): ' + GLEICHWERTIG.length + ' · davon nicht mehr gleichwertig: ' + ungleich);
}

console.log('stimme_check: ' + gruen + ' gruen, ' + rot + ' rot');
process.exit(rot ? 1 : 0);
