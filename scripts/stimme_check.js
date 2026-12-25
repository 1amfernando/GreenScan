// scripts/stimme_check.js — sagt die Pflanze, was gemessen wurde, und nicht mehr? (Pflanzen-Stimme, reines Node)
// Liest die ECHTEN Funktionen aus index.html (kein Nachbau) und fuehrt sie aus. Fuenf Teile:
//   1 · die Befunde und Antworten mit gestellten Geraeten, Regeln, Messwerten und gestellter Uhr. Echt laufen
//       gsRegelnPruefen, _gsPflanzeGeraete, _gsSatz, _gsMwFmt, _gsKalTag, gsHeuteTag, _gsKalZeit, _gsKalDatumKurz,
//       getDaysUntilDue, _gsTaskDays, _gsNachschlag, gsLocale, _gsMetricLabel, _gsDayKey, window._gsEintragZeit, der Katalog
//       (GS_METRIC_KATALOG_START) — und JEDE Funktion der Stimme (gsStimme*, _gsStimme*, gsPflanzenStimme*; sie werden
//       aus dem Quelltext GEFUNDEN, nicht aufgezaehlt). Gestellt sind nur gsGeraete, gsRegeln, gsMesswerte,
//       gsGetDueTasks (jede aktive Aufgabenart, drei Tage weit, wie die echte), navigator.onLine und die Uhr. Kuerzel: A = Alter (T1–T4, Abruf) · B = was fehlt (ohne Regel,
//       wartet, unplausibel, unlesbar) · C = Licht und Obergrenze · D = Ton, Quelle, Rundung, Plan · S = Stand ·
//       U = Regelpruefung und Wert widersprechen sich · W = „keinen …“ / „mein letzter …“ ueber zwei Geraete · V = „keinen
//       aktuellen …“, wenn ein Geraet, das meldet, heute gemessen hat · K = brauchbare Werte, die keine Zahl sind ·
//       N = keine Entwarnung („Nach deiner Regel nicht“) neben einer Untergrenze von heute, die sich nicht pruefen laesst ·
//       Y = Zeit spaeter am selben Tag am Tagesgang · E = Querschnitt ueber ALLE Faelle (kein Befehl, kein „gerade“,
//       jede Messzeile mit Zeit und Quelle, nichts wirft, kein „NaN“).
//   2 · jede Vorlage der Rechnung wird in mindestens einem Fall GESAGT (ein Satz ohne Fall ist ungeprueft).
//   3 · fuenf Sprachen: jeder gesagte Satz und jede Vorlage steht im Uebersetzer-Sammler (die echte
//       gsI18nMeldungenAusQuelltext ueber index.html); _gsSatz bekommt nur Literale.
//   4 · die Ablage (Id „__proto__“, null im Verlauf, Deckel).
//   5 · GEGENPROBEN: Mutationen des echten Quelltexts — jede muss mindestens einen Fall rot machen (die mit Kuerzel
//       genau diese). Eine Mutation, die nicht mehr genau einmal trifft, ist rot: wer die Rechnung aendert, zieht ihre
//       Gegenprobe nach. Dazu die benannt GLEICHWERTIGEN (bleiben gruen, mit Grund; werden sie rot, ist die Liste
//       ueberholt — und jede laeuft zusaetzlich durch einen DIFFERENZLAUF ueber Zufallswelten: aendert sie dort eine
//       Antwort, ist sie rot). Das ist eine Liste, kein Beweis, dass JEDER Teil der Rechnung eine Gegenprobe hat: gemessen
//       am 22.12.2026 mit einer zweiten, unabhaengig geschriebenen Liste von 44 Mutationen blieben zuerst 20 gruen. Nach
//       der zweiten Runde (Fundstellen nachgezogen, erneut gefahren): 41 rot, 3 gruen — die drei ersten benannten, im
//       Differenzlauf ohne Unterschied. Zwoelf eigene dazu: sieben rot, zwei gruen MIT Unterschied im Differenzlauf
//       (jetzt mit Fall: Y4, Y5), drei ohne (zwei benannt; die dritte verschiebt eine Grenze um eine Millisekunde).
//       Dritte Runde (22.12.2026), eine dritte Liste mit 73 Mutationen: zuerst 17 gruen — zwoelf davon nicht gleichwertig
//       (jetzt mit Fall: W7e, C21i, C21j, C21k, C21m, C21d2, E9c, A8h, A9j, W1s, W1d, W7f, W9b). Erneut gefahren: 68 rot, 5 gruen — zwei
//       benannte und drei, die im Differenzlauf der Pruefung (15'000 Welten) keine Antwort aenderten und damals NICHT benannt waren:
//       _gsStimmeMs ohne Leertext-Pruefung, eine Zahl ohne isFinite, das Alter ueber new Date.
//       Vierte Runde (22.12.2026): zwei der drei sind NICHT gleichwertig — eine Zeit als Zahl unterhalb des Datumsbereichs hat ueber
//       new Date kein Alter (Fall A5f), und −Infinity als Zahl laege „vor dem Giessen“ (Fall W7g); beide stehen jetzt in den
//       Gegenproben. Die dritte (Leertext) ist benannt gleichwertig. Die Klausel „datiert“ in _gsStimmeHeuteGemessen liess sich ohne
//       roten Fall ausbauen, weil sie aus der Zeit-Ordnung der Reihe folgt: sie ist gestrichen (Differenzlauf ueber 288'000 Antworten
//       des Orakels: 0 Unterschiede), und die Bedingung „ein Wert von heute“ hat fuer den verbleibenden Zweig den Fall V7.
//       Dazu Block N (keine Entwarnung neben einer Untergrenze von heute, die sich nicht pruefen laesst) und C22 (Gegenzeilen unter „einzeln“).
//   Z · Zufallswelten mit FESTEM Startwert (4711): die Schutzziele als Invarianten — kein Urteil ohne einen Wert, der
//       eines tragen darf (unabhaengig gerechnet), „jeder“ / „keinen“ / „keinen aktuellen“ ueber alle Geraete nachgezaehlt,
//       kein Befehl, keine Uhrzeit von heute nach jetzt.
//   node scripts/stimme_check.js gleich 20000 → der Differenzlauf der benannt Gleichwertigen mit mehr Welten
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
const ECHT_NAMEN = ['gsRegelnPruefen', '_gsPflanzeGeraete', '_gsSatz', '_gsMwFmt', '_gsKalTag', 'gsHeuteTag', '_gsKalZeit', '_gsNurDatum', '_gsKalDatumKurz', 'getDaysUntilDue', '_gsTaskDays', '_gsNachschlag', 'gsLocale', '_gsMetricLabel', '_gsDayKey'];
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
const WELT_BAU = new Map();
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
  // Uebersetzt wird je Fassung EINMAL (die Zufallswelten rufen das tausendfach); die Funktionen entstehen je Welt neu.
  let bau = WELT_BAU.get(proto);
  if (!bau) { bau = new Function(...Object.keys(env), 'Date', 'W', echt + '\n' + proto + '\nW.antwort = gsPflanzenStimmeAntwort; W.befunde = gsPflanzenStimmeBefunde; W.pruefen = gsRegelnPruefen; W.tage = _gsTaskDays;'); WELT_BAU.set(proto, bau); }
  bau(...Object.values(env), Uhr, W);
  return W;
}
function weltFall(proto, zeit, bau) {
  Z.JETZT = zeit; const [p, ger, reg, wer] = bau();
  const W = welt(proto, p, ger, reg, wer), o = {};
  ['wie', 'wasser', 'licht'].forEach((f) => { const a = W.antwort(p, f); o[f] = { kern: a.kern, t: a.saetze.join(' | '), s: a.saetze, rel: a.relativ }; });
  o.befunde = W.befunde(p).befunde; o.regeln = [].concat(...ger.map((g) => W.pruefen(g.id).filter((z) => z.op !== 'stale' && z.metric != null)));
  return o;
}

// ── Zufallswelten mit FESTEM Startwert (kein Math.random): dieselbe Folge in jedem Lauf und fuer jede Mutation ──
// Eine Welt: ein bis drei Geraete (Hand, Sensor, gekoppelt; aktiv, verloren, pausiert; Meldeabstand 15 Min bis 24 h oder
// keiner), je Geraet ein bis zwei Messgroessen mit null bis zwei Regeln (auch kaputte Grenzen) und null bis sieben Werten —
// Zeiten von fuenf Tagen zurueck bis zwei Tage voraus, auch „spaeter am selben Tag“, auch unlesbar, auch in
// Offset-Schreibweise („…+02:00“ neben „…Z“) —, dazu ab und zu eine lueckenlose Tagesreihe, Pflege-Eintraege und sieben
// Uhrzeiten (kurz nach Mitternacht, Mittag, kurz vor Mitternacht, beide Zeitumstellungen).
function zufall(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const Z_JETZTE = ['2026-12-22T00:03:00+01:00', '2026-12-22T12:00:00+01:00', '2026-12-22T23:58:00+01:00', '2026-03-29T03:30:00+02:00', '2026-10-25T02:30:00+01:00', '2026-06-21T01:10:00+02:00', '2026-12-22T06:30:00+01:00'].map((s) => new Date(s).getTime());
const Z_MIN = [0, 1, 4, 20, 44, 46, 90, 200, 359, 361, 600, 1000, 1439, 1441, 2000, 5000, -1, -4, -6, -30, -360, -600, -3000];
const Z_GRENZE = [20, 500, 60, 13.2, '20', ' ', '', [20], true, null, undefined, NaN, Infinity, '1e3', ' 20 ', {}, '0', 0];
const Z_WERT = [0, 5, 10, 19.96, 20, 20.04, 55, 90, 400, 500, 600, 13.2, 13.4, NaN, '10', null, 9000];
const mitOffset = (ms, offMin) => { const a = Math.abs(offMin); return new Date(ms + offMin * 60000).toISOString().slice(0, 19) + (offMin < 0 ? '-' : '+') + String(Math.floor(a / 60)).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0'); };
function zufallsWelt(rnd, J) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const zeit = (ms) => { const r = rnd(); return r < 0.03 ? pick(['kaputt', null, '']) : r < 0.15 ? mitOffset(ms, pick([120, 60, -300, 330])) : new Date(ms).toISOString(); };
  const ng = rnd() < 0.1 ? 3 : 1 + Math.floor(rnd() * 2), ger = [], reg = [], wer = [];
  for (let j = 0; j < ng; j++) {
    const sensor = rnd() < 0.65, g = { id: 'g' + j, kind: sensor ? 'gs_sensor' : 'manual', name: 'G' + j, plant_id: 'p1', status: pick(['active', 'active', 'active', 'active', 'lost', 'paused']), capabilities: { metrics: [], interval_s: sensor ? pick([900, 900, null, 3600, 21600, 28800, 86400]) : null } };
    if (rnd() < 0.8) g.last_seen_at = new Date(J - pick(Z_MIN) * 60000).toISOString();
    if (sensor && rnd() < 0.5) { g.cloud_id = 'c' + j; if (rnd() < 0.9) g.cloud = { abgeglichen_am: new Date(J - pick(Z_MIN) * 60000).toISOString() }; }
    ger.push(g);
    pick([['soil_moisture'], ['light'], ['soil_moisture', 'light'], ['air_temp', 'soil_moisture'], ['light', 'battery'], ['light'], ['soil_moisture']]).forEach((m) => {
      if (rnd() < 0.85) reg.push({ id: 'r' + reg.length, geraet_id: g.id, metric: m, op: pick(['below', 'below', 'above']), threshold: rnd() < 0.8 ? pick([20, 500, 60, 13.2]) : pick(Z_GRENZE), for_minutes: pick([0, 0, 0, 60]), enabled: true, action: pick(['notify', 'task:water']) });
      if (rnd() < 0.3) reg.push({ id: 'r' + reg.length, geraet_id: g.id, metric: m, op: 'above', threshold: pick([80, 5000]), for_minutes: 0, enabled: true, action: 'notify' });
      const iv = g.capabilities.interval_s;
      if (iv && iv <= 3600 && rnd() < 0.2) {   // eine lueckenlose Tagesreihe: dunkel, oder mit einem hellen Stueck
        const hell = rnd() < 0.4, n = Math.floor(24 * 3600 / iv);
        for (let x = 0; x <= n; x++) wer.push({ geraet_id: g.id, metric: m, wert: (hell && x > n / 3 && x < n / 2) ? 9000 : 5, ts: new Date(J - x * iv * 1000).toISOString(), quality: 2 });
      }
      const nw = Math.floor(rnd() * 7);
      for (let x = 0; x < nw; x++) wer.push({ geraet_id: g.id, metric: m, wert: rnd() < 0.9 ? pick([0, 5, 10, 19.96, 20, 20.04, 55, 90, 400, 600]) : pick(Z_WERT), ts: zeit(J - pick(Z_MIN) * 60000 - Math.floor(rnd() * 3) * 60000), quality: pick([2, 2, 2, 2, 2, 1]) });
    });
  }
  const diary = [], nd = Math.floor(rnd() * 3);
  for (let x = 0; x < nd; x++) { const ms = J - pick(Z_MIN) * 60000; diary.push({ action: pick(['water', 'water', 'fertilize']), ts: pick([ms, new Date(ms).toISOString()]) }); }
  const p = { id: 'p1', name: 'X', diary, tasks: { water: { active: true, intervalDays: 7, lastDone: new Date(J - pick([1, 6, 7, 8]) * 86400000).toISOString() }, fertilize: { active: rnd() < 0.5, intervalDays: 14, lastDone: new Date(J - pick([1, 13, 14, 20]) * 86400000).toISOString() } } };
  return [p, ger, reg, wer];
}
// Der Differenzlauf: dieselben Zufallswelten (fester Startwert) durch ZWEI Fassungen der Rechnung, jede der drei Antworten
// verglichen (Kern, Saetze, „relativ“). So wird „gleichwertig“ gemessen statt behauptet: eine Mutation, die in keinem Fall
// rot wird UND hier keinen Unterschied macht, aendert an keiner Antwort dieser Welten etwas. Rueckgabe: Zahl der Welten mit
// Unterschied und die ersten drei als Text.
function unterschied(protoA, protoB, n, seed) {
  const gemerkt = Z.GESAGT; Z.GESAGT = null;
  const rnd = zufall(seed), aus = { n: 0, bsp: [] };
  for (let i = 0; i < n; i++) {
    const J = Z_JETZTE[Math.floor(rnd() * Z_JETZTE.length)], w = zufallsWelt(rnd, J);
    let a, b; try { a = weltFall(protoA, J, () => w); } catch (e) { a = { wirft: e.message }; } try { b = weltFall(protoB, J, () => w); } catch (e) { b = { wirft: e.message }; }
    const fr = (a.wirft || b.wirft) ? (a.wirft === b.wirft ? null : 'wirft') : ['wie', 'wasser', 'licht'].find((f) => a[f].kern !== b[f].kern || a[f].t !== b[f].t || a[f].rel !== b[f].rel);
    if (fr) { aus.n++; if (aus.bsp.length < 3) aus.bsp.push('Welt ' + i + ' · ' + fr + (fr === 'wirft' ? ' ' + a.wirft + ' / ' + b.wirft : ' :: ECHT [' + a[fr].kern + '] ' + a[fr].t.slice(0, 260) + ' :: MUTIERT [' + b[fr].kern + '] ' + b[fr].t.slice(0, 260) + ' :: ' + JSON.stringify({ jetzt: new Date(J).toISOString(), ger: w[1], reg: w[2], wer: w[3].slice(0, 10), diary: w[0].diary }).slice(0, 900))); }
  }
  Z.GESAGT = gemerkt;
  return aus;
}
// UNABHAENGIG von der Stimme gerechnet (eigene Zeilen, keine Funktion der App): welche Messreihen (Geraet, Messgroesse)
// haben einen Wert, der ein Urteil tragen DARF? Der zeitlich letzte plausible Wert ist von heute, seine Zeit liegt nicht
// nach jetzt (Toleranz 5 Minuten), er ist eine Zahl, das Geraet ist weder verloren noch pausiert noch laenger als drei
// Meldeabstaende still, und an der Reihe haengt eine Regel mit lesbarer Grenze. Eine unlesbare Zeit koennte die neueste sein.
const Z_TOLERANZ = 5 * 60 * 1000;
const zMs = (ts) => (typeof ts === 'number' ? (isFinite(ts) ? ts : NaN) : (typeof ts === 'string' && ts.trim() !== '') ? new Date(ts).getTime() : NaN);
const zTag = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
const zGrenzeOk = (s) => (typeof s === 'number' ? isFinite(s) : (typeof s === 'string' && s.trim() !== '' && isFinite(Number(s))));
function zFaehig(J, ger, reg, wer) {
  const out = [];
  ger.forEach((g) => {
    const je = {}; wer.forEach((x) => { if (x && x.geraet_id === g.id && x.quality === 2 && x.metric != null) (je[x.metric] = je[x.metric] || []).push(x); });
    Object.keys(je).forEach((m) => {
      const l = je[m]; if (l.some((x) => !isFinite(zMs(x.ts)))) return;
      const t = Math.max(...l.map((x) => zMs(x.ts))), iv = g.capabilities && g.capabilities.interval_s;
      if (zTag(t) !== zTag(J) || t > J + Z_TOLERANZ) return;
      if (!l.some((x) => zMs(x.ts) === t && typeof x.wert === 'number' && isFinite(x.wert))) return;
      if (g.status === 'lost' || g.status === 'paused' || (iv > 0 && J - t > 3 * iv * 1000)) return;
      if (reg.some((r) => r.geraet_id === g.id && r.metric === m && r.enabled !== false && (r.op === 'below' || r.op === 'above') && zGrenzeOk(r.threshold))) out.push({ g: g.id, m: m, t: t });
    });
  });
  return out;
}
// Was ein URTEIL ist (Schutzziel 1): jeder Satz, der sagt, wo ein Wert VON HEUTE zur Regel steht.
const Z_URTEIL = /Nach deiner Regel|lieg(t|en) im Rahmen|Im Rahmen deiner Regeln lieg|Von heute lieg|von heute lieg|In den letzten 24 Stunden lag jeder|Giessen steht heute|Der letzte Lichtwert liegt unter|Über deiner Obergrenze liegt der/;
const Z_ROLLE = { wasser: 'soil_moisture', licht: 'light' };
// Schutzziel 2, ebenfalls UNABHAENGIG gerechnet — ueber ALLE Geraete der Pflanze:
// zLichtGegen: spricht ein brauchbarer Lichtwert gegen „In den letzten 24 Stunden lag jeder Lichtwert unter deiner Untergrenze“?
// (ein Wert der letzten 24 Stunden, der nicht unter JEDER lesbaren Untergrenze seines Geraets liegt, oder an dessen Geraet gar
// keine lesbare Untergrenze haengt; und jeder Wert, dessen Zeit nach jetzt liegt oder nicht lesbar ist — er koennte von heute sein)
function zLichtGegen(J, reg, wer) {
  return wer.some((m) => {
    if (m.metric !== 'light' || m.quality !== 2 || typeof m.wert !== 'number' || !isFinite(m.wert)) return false;
    const t = zMs(m.ts);
    if (!isFinite(t) || t > J + Z_TOLERANZ) return true;
    if (J - t > 24 * 3600000) return false;
    const unten = reg.filter((r) => r.geraet_id === m.geraet_id && r.metric === 'light' && r.enabled !== false && r.op === 'below' && zGrenzeOk(r.threshold));
    return !unten.length || unten.some((r) => m.wert >= Number(r.threshold));
  });
}
// zHeuteDa: hat IRGENDEIN Geraet einen Wert dieser Messgroesse von heute (Kalendertag, nicht nach jetzt) — auch einen unbrauchbaren?
const zHeuteDa = (J, wer, metric) => wer.some((m) => { if (m.metric !== metric) return false; const t = zMs(m.ts); return isFinite(t) && t <= J + Z_TOLERANZ && zTag(t) === zTag(J); });
// zAktuellDa (Q1): hat ein Geraet, das WEDER verloren NOCH pausiert ist, einen Wert von heute (Kalendertag, nicht nach jetzt), der
// nicht aelter ist als drei seiner Meldeabstaende — auch einen unbrauchbaren? Mit metric: ein Wert dieser Messgroesse (gegen
// „ich habe keinen aktuellen Feuchtewert/Lichtwert.“). Ohne: ein Wert an einer Messgroesse, an der an DIESEM Geraet eine Regel
// haengt (gegen „Ich habe keinen aktuellen Messwert mit Regel.“).
const zAktuellDa = (J, ger, reg, wer, metric) => ger.some((g) => {
  if (g.status === 'lost' || g.status === 'paused') return false;
  const iv = g.capabilities && g.capabilities.interval_s;
  return wer.some((m) => {
    if (!m || m.geraet_id !== g.id || m.metric == null) return false;
    if (metric ? m.metric !== metric : !reg.some((r) => r && r.geraet_id === g.id && r.metric === m.metric && r.enabled !== false && r.op !== 'stale')) return false;
    const t = zMs(m.ts);
    return isFinite(t) && t <= J + Z_TOLERANZ && zTag(t) === zTag(J) && !(typeof iv === 'number' && iv > 0 && J - t > 3 * iv * 1000);
  });
});

// ── Teil 1 · alle Faelle gegen EINE Fassung der Stimme (die echte, oder eine Mutation davon) ─────────────────
function lauf(proto, zeig, nz) {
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
  // R1 · „Alle Messwerte von heute“ gilt nur, wenn heute an keiner Reihe mit Regel ein brauchbarer Wert ausserhalb lag
  f = fall('A20', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 10, 240), M('soil_moisture', 55, 30)]]);
  p('A20 morgens 10 % (unter der Grenze), mittags 55 %: nicht „Alle Messwerte von heute … liegen im Rahmen“ (einer lag ausserhalb), sondern „Der letzte brauchbare Messwert von heute …“', f.wie.kern === 'gut' && !hat(f.wie, 'Alle Messwerte') && hat(f.wie, 'Der letzte brauchbare Messwert von heute, für den du eine Regel gesetzt hast, liegt im Rahmen.') && hat(f.wie, 'Bodenfeuchte: 55 %'));
  f = fall('A20b', MITTAG, () => [P(), [G(), G({ id: 'g2', name: 'Kübel' })], [R({ metric: 'soil_moisture', threshold: 20 }), R({ geraet_id: 'g2', metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 10, 240), M('soil_moisture', 55, 30), M('soil_moisture', 60, 20, 'g2')]]);
  p('A20b dieselbe Lage mit ZWEI Geraeten (nur an einem lag morgens ein Wert ausserhalb): Mehrzahl „Die letzten brauchbaren Messwerte von heute …“, nicht „Alle Messwerte“', f.wie.kern === 'gut' && !hat(f.wie, 'Alle Messwerte') && hat(f.wie, 'Die letzten brauchbaren Messwerte von heute, für die du eine Regel gesetzt hast, liegen im Rahmen.'));
  f = fall('A20c', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', op: 'above', threshold: 80 })], [M('soil_moisture', 90, 240), M('soil_moisture', 55, 30)]]);
  p('A20c dasselbe an einer OBERGRENZE (morgens 90 % darueber, mittags 55 %): „Der letzte brauchbare Messwert …“', f.wie.kern === 'gut' && !hat(f.wie, 'Alle Messwerte') && hat(f.wie, 'Der letzte brauchbare Messwert von heute'));
  f = fall('A20d', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 10, TAG + 60), M('soil_moisture', -5, 240, 'g1', 1), M('soil_moisture', 55, 30)]]);
  p('A20d Gegenrichtung: GESTERN lag ein Wert ausserhalb, und heute steht ein UNBRAUCHBARER dazwischen (−5 %, quality 1) — „Alle Messwerte von heute … liegen im Rahmen“ bleibt (gezaehlt werden die brauchbaren von heute)', f.wie.kern === 'gut' && hat(f.wie, 'Alle Messwerte von heute, für die du eine Regel gesetzt hast, liegen im Rahmen.'));
  f = fall('A20f', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', op: 'above', threshold: 80 })], [M('soil_moisture', 50, 240), M('soil_moisture', 55, 30)]]);
  p('A20f Gegenrichtung an der OBERGRENZE: beide Werte von heute liegen nicht darueber — „Alle Messwerte von heute … liegen im Rahmen“ bleibt', f.wie.kern === 'gut' && hat(f.wie, 'Alle Messwerte von heute, für die du eine Regel gesetzt hast, liegen im Rahmen.'));
  {
    const zweiRegeln = fall('A20e', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 }), R({ metric: 'soil_moisture', op: 'above', threshold: 80 })], [M('soil_moisture', 10, 240), M('soil_moisture', 55, 30)]]);
    p('A20e ZWEI Regeln an EINEM Wert (Unter- und Obergrenze), morgens lag einer darunter: Einzahl — es ist EIN Messwert, auch wenn zwei Regeln an ihm haengen', zweiRegeln.wie.kern === 'gut' && hat(zweiRegeln.wie, 'Der letzte brauchbare Messwert von heute') && !hat(zweiRegeln.wie, 'Die letzten brauchbaren'));
  }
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
  f = fall('A5f', MITTAG, () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 20 })], [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 50, ts: -9e15, quality: 2 }]]);
  p('A5f Sensor (15 Min), die Zeit des Werts ist eine ZAHL unterhalb des Datumsbereichs (−9e15 ms, nur ueber Fremddaten): das Alter rechnet der EINE Leser der Zeit (_gsStimmeMs) — der Wert ist aelter als drei Meldeabstaende, also „ich habe keinen aktuellen Feuchtewert.“ mit dem Satz dazu; new Date(ts) gaebe dort kein Alter, und der Wert gaelte als bloss „nicht von heute“ (das Datum selbst ist die benannte offene Grenze „am Invalid Date“)', f.wasser.kern === 'alt' && f.wasser.s[0] === 'Das weiss ich nicht: ich habe keinen aktuellen Feuchtewert.' && hat(f.wasser, 'Bodenfeuchte: Dieser Wert von Gerät „Balkon Süd“ ist älter als drei seiner Meldeabstände.') && hat(f.wie, 'älter als drei seiner Meldeabstände') && !Z_URTEIL.test(f.wasser.t + f.wie.t));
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
  // R2 · „spaeter am selben Tag“ ist dieselbe falsche Uhr wie ein spaeterer Kalendertag: EINE Grenze (_gsStimmeBisJetzt)
  f = fall('A8c', MITTAG, () => [P(), [S({ last_seen_at: vor(600) })], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 10, -360)]]);
  p('A8c Zeit SPAETER AM SELBEN TAG (der Wert traegt heute 18:00, gefragt um 12:00 — Backup, zurueckgestellte Uhr): kein Urteil; die Zeile ist datiert, und der Satz sagt, dass die Zeit nicht stimmen kann', f.wie.kern === 'alt' && f.wasser.kern === 'alt' && !Z_URTEIL.test(f.wie.t + f.wasser.t) && hat(f.wie, 'nicht stimmen kann (am 22.12.2026 um 18:00)') && !hat(f.wie, 'heute 18:00') && hat(f.wasser, 'ich habe keinen aktuellen Feuchtewert') && hat(f.wasser, 'Bodenfeuchte: 10 %'));
  f = fall('A8d', new Date('2026-12-22T00:03:00+01:00').getTime(), () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 55, ts: new Date('2026-12-22T23:59:00+01:00').toISOString(), quality: 2 }]]);
  p('A8d gefragt um 00:03, der Wert traegt 23:59 DESSELBEN Kalendertags: kein „liegen im Rahmen“, kein „Nach deiner Regel“', f.wie.kern === 'alt' && f.wasser.kern === 'alt' && !Z_URTEIL.test(f.wie.t + f.wasser.t) && hat(f.wie, 'nicht stimmen kann'));
  {
    const voraus = (ms) => () => [P(), [S()], [R({ metric: 'soil_moisture', threshold: 20 })], [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 55, ts: new Date(MITTAG + ms).toISOString(), quality: 2 }]];
    const f3 = fall('A8e/3', MITTAG, voraus(3 * 60000)), f5 = fall('A8e/5', MITTAG, voraus(5 * 60000)), f5b = fall('A8e/5+', MITTAG, voraus(5 * 60000 + 1)), f6h = fall('A8e/6h', MITTAG, voraus(6 * 3600000));
    p('A8e die Uhr des Sensors geht 3 Min vor (die Toleranz von device-ingest): der Wert traegt sein Urteil — genau 5 Min voraus ebenso, 5 Min und 1 ms nicht mehr, sechs Stunden nicht', f3.wie.kern === 'gut' && f5.wie.kern === 'gut' && f5b.wie.kern === 'alt' && f6h.wie.kern === 'alt');
  }
  f = fall('A8f', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 10, ts: null, quality: 2 }]]);
  p('A8f Zeit null (kaputte Daten): „Zeitpunkt unbekannt“ und kein Urteil — nie „1.1.1970“', f.wie.kern === 'alt' && f.wasser.kern === 'alt' && hat(f.wie, 'Zeitpunkt unbekannt') && !/1970/.test(f.wie.t + f.wasser.t));
  f = fall('A8g', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 30), { geraet_id: 'g1', metric: 'soil_moisture', wert: 10, ts: '', quality: 2 }]]);
  p('A8g ein Wert OHNE lesbare Zeit (leerer Text) neben einem Wert von heute: er koennte der neueste sein — kein Urteil aus dem anderen („Zeitpunkt unbekannt“)', f.wie.kern === 'alt' && f.wasser.kern === 'alt' && !Z_URTEIL.test(f.wie.t + f.wasser.t) && hat(f.wie, 'Zeitpunkt unbekannt'));
  alle.pop();   // die Regelpruefung (fremde Zone) ordnet nach Text und liest hier den ANDEREN Wert — das gehoert nicht in den Querschnitt E4
  f = fall('A8h', new Date('2026-12-22T23:58:00+01:00').getTime(), () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 10, ts: new Date('2026-12-23T00:01:00+01:00').toISOString(), quality: 2 }]]);
  p('A8h gefragt um 23:58, der Wert traegt 00:01 von MORGEN (drei Minuten voraus, innerhalb der Toleranz): ein anderer Kalendertag ist trotzdem die Zukunft — kein Urteil, und nicht eine datierte Zeile wie von frueher, sondern der Satz zur Zeit, die nicht stimmen kann', f.wasser.kern === 'alt' && !Z_URTEIL.test(f.wasser.t + f.wie.t) && hat(f.wasser, 'nicht stimmen kann (am 23.12.2026 um 00:01)') && hat(f.wie, 'nicht stimmen kann (am 23.12.2026 um 00:01)'));
  {
    // R4 · gemischte Zeit-Schreibweise (nur ueber Backup oder Fremddaten): „…+02:00“ steht als TEXT nach „…Z“ und ist doch die FRUEHERE Zeit.
    const z = (ts, wert) => ({ geraet_id: 'g1', metric: 'soil_moisture', wert, ts, quality: 2 });
    f = fall('A19', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [z('2026-12-22T10:00:00.000Z', 55), z('2026-12-22T11:30:00+02:00', 10)]]);
    p('A19 zwei Schreibweisen der Zeit („…10:00:00.000Z“ = 11:00 hier, „…11:30:00+02:00“ = 10:30 hier): die Stimme liest den ZEITLICH letzten Wert (55 %, heute 11:00), nicht den nach Text letzten (10 %) — kein „Nach deiner Regel ja“ aus dem aelteren Wert; weil die Regelpruefung den anderen las, heisst es „lässt sich daran nicht prüfen“', f.wasser.kern === 'unklar' && !Z_URTEIL.test(f.wasser.t + f.wie.t) && hat(f.wasser, 'Bodenfeuchte: 55 %') && hat(f.wasser, 'heute 11:00') && !hat(f.wasser, '10 %'));
    alle.pop();   // wie A8g: die Regelpruefung las den nach Text letzten Wert
    f = fall('A19b', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [z('2026-12-22T10:00:00.000Z', 15), z('2026-12-22T11:30:00+02:00', 10)]]);
    p('A19b dieselbe Lage, beide Werte unter der Grenze: das Urteil steht am ZEITLICH letzten Wert (15 %, heute 11:00)', f.wasser.kern === 'ja' && hat(f.wasser, 'Bodenfeuchte: 15 %') && hat(f.wasser, 'heute 11:00') && !hat(f.wasser, '10 %'));
    f = fall('C6c', MITTAG, () => [P({ diary: [{ action: 'water', ts: '2026-12-22T09:45:00.000Z' }] }), [G()], [R({ metric: 'soil_moisture', op: 'above', threshold: 80 })], [z('2026-12-22T10:00:00.000Z', 90), z('2026-12-22T11:30:00+02:00', 95)]]);
    p('C6c dieselben zwei Schreibweisen an der Obergrenze, gegossen um 10:45 (hier) ZWISCHEN den beiden Werten: der Wert NACH dem Giessen (90 %, heute 11:00) ist der letzte, und „Seit dem Giessen lag jeder Messwert darüber“ steht da', f.wasser.kern === 'nein_nass' && hat(f.wasser, 'Bodenfeuchte: 90 %') && hat(f.wasser, 'Seit dem Giessen lag jeder Messwert darüber (gegossen: heute 10:45)'));
  }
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
  f = fall('A9i', MITTAG, () => [P({ diary: [{ ts: vor(-3), action: 'water' }] }), [G()], [R({ metric: 'soil_moisture', threshold: 12 })], [M('soil_moisture', 11, 30)]]);
  p('A9i Giess-Eintrag 3 Min voraus (dieselbe Toleranz wie bei einem Messwert, EINE Grenze): er zaehlt — „von vor dem Giessen“, kein „Nach deiner Regel ja“', f.wasser.kern === 'gegossen' && !hat(f.wasser, 'Nach deiner Regel ja'));
  f = fall('A9j', MITTAG, () => [P({ diary: [{ ts: vor(60), action: 'water' }] }), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [{ geraet_id: 'g1', metric: 'soil_moisture', wert: 10, ts: null, quality: 2 }]]);
  p('A9j vor einer Stunde gegossen, der einzige Feuchtewert hat KEINE lesbare Zeit (null): er ist nicht „von vor dem Giessen“ (new Date(null) waere der 1.1.1970) — kein Satz zum Giessen ueber einem Wert mit „Zeitpunkt unbekannt“', f.wasser.kern === 'alt' && !hat(f.wasser, 'vor dem Giessen') && !hat(f.wie, 'vor dem Giessen') && hat(f.wasser, 'Zeitpunkt unbekannt') && hat(f.wie, 'Zeitpunkt unbekannt'));
  // v33.168: ein nachgetragenes „gestern gegossen“ trägt 12:00 UTC, die Form für „nur der Tag ist bekannt“ — eine Uhrzeit daneben wäre erfunden
  f = fall('A9k', MITTAG, () => [P({ diary: [{ ts: '2026-12-21T12:00:00.000Z', action: 'water' }] }), [G()], [R({ metric: 'soil_moisture', threshold: 12 })], [M('soil_moisture', 11, 2 * 1440)]]);
  p('A9k für gestern nachgetragen, gemessen davor: „gegossen: gestern, 21.12.2026“ ohne Uhrzeit', f.wasser.kern === 'gegossen' && hat(f.wasser, '(gegossen: gestern, 21.12.2026)') && !/gegossen: gestern \d/.test(f.wasser.t + f.wie.t));
  f = fall('A9l', MITTAG, () => [P({ diary: [{ ts: '2026-12-19T11:59:59.999Z', action: 'water' }] }), [G()], [R({ metric: 'soil_moisture', threshold: 12 })], [M('soil_moisture', 11, 5 * 1440)]]);
  p('A9l für den 19.12. nachgetragen (der zweite Eintrag des Tages, eine Millisekunde davor): „gegossen: am 19.12.2026“ ohne Uhrzeit', f.wasser.kern === 'gegossen' && hat(f.wasser, '(gegossen: am 19.12.2026)'));
  f = fall('A9m', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 12 })], [M('soil_moisture', 11, 23 * 60)]]);
  p('A9m ein MESSWERT von gestern, genau 12:00 UTC (Wetterwerte kommen zur vollen Stunde), behält seine Uhrzeit: „gestern 13:00“', hat(f.wasser, 'gestern 13:00'));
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
  // ── (W) R3 · Schnellfragen und Stand: kein „keinen …“, kein „mein letzter …“, wenn die Pflanze doch einen hat (zwei Geraete) ──
  {
    const A = (o) => G(Object.assign({ id: 'g1', name: 'A' }, o || {})), Bg = (o) => G(Object.assign({ id: 'g2', name: 'B' }, o || {}));
    const rB = (m) => R({ geraet_id: 'g2', metric: m || 'soil_moisture', threshold: 20 }), altB = (m) => M(m || 'soil_moisture', 55, 4 * TAG, 'g2');
    f = fall('W1', MITTAG, () => [P(), [A(), Bg()], [rB()], [M('soil_moisture', 8, 30, 'g1'), altB()]]);
    p('W1 Geraet A: Feuchtewert von heute OHNE Regel · Geraet B: alter Wert MIT Regel — nicht „von heute habe ich keinen Feuchtewert.“ (einer ist da), sondern „… keinen Feuchtewert, den ich an einer Regel messen kann.“, und der Wert von heute steht darunter', f.wasser.kern === 'alt' && !hat(f.wasser, 'keinen Feuchtewert.') && hat(f.wasser, 'Das weiss ich nicht: von heute habe ich keinen Feuchtewert, den ich an einer Regel messen kann.') && hat(f.wasser, 'Bodenfeuchte: 8 % – dazu hast du keine Regel gesetzt (heute 11:30, von Hand, „A“).') && hat(f.wasser, 'von Hand, „B“'));
    p('W1s dieselbe Welt im Stand: „Von heute habe ich keinen Messwert mit Regel.“ BLEIBT (der Wert von heute hat keine Regel — „mit Regel“ zaehlt nur Reihen, an denen eine haengt), und der Wert von heute steht unter „Ohne Regel von dir bleiben:“', f.wie.kern === 'alt' && f.wie.s[0] === 'Von heute habe ich keinen Messwert mit Regel. Wie es mir jetzt geht, weiss ich nicht.' && hat(f.wie, 'Ohne Regel von dir bleiben:') && hat(f.wie, 'Bodenfeuchte: 8 % – dazu hast du keine Regel gesetzt (heute 11:30, von Hand, „A“).'));
    f = fall('W1d', MITTAG, () => [P(), [S({ id: 'g1', name: 'A', status: 'paused' }), Bg()], [rB()], [M('soil_moisture', 8, 30, 'g1'), altB()]]);
    p('W1d Geraet A ist PAUSIERT (Wert von heute, ohne Regel) · Geraet B: alter Wert mit Regel — unter dem Kopfsatz steht auch, WARUM der Wert von A nichts ueber jetzt sagt („… ist pausiert“), nicht nur seine Zeile', f.wasser.kern === 'alt' && hat(f.wasser, 'keinen Feuchtewert, den ich an einer Regel messen kann.') && hat(f.wasser, 'Gerät „A“ ist pausiert. Was es zuletzt gemessen hat, sagt nichts über jetzt.') && hat(f.wasser, 'Bodenfeuchte: 8 % – dazu hast du keine Regel gesetzt'));
    f = fall('W1b', MITTAG, () => [P(), [A(), Bg()], [rB()], [M('soil_moisture', 8, 3 * TAG, 'g1'), altB()]]);
    p('W1b Gegenrichtung: auch der Wert ohne Regel ist drei Tage alt — „von heute habe ich keinen Feuchtewert.“ bleibt (es ist keiner von heute da)', f.wasser.kern === 'alt' && hat(f.wasser, 'Das weiss ich nicht: von heute habe ich keinen Feuchtewert.'));
    f = fall('W1c', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 55, 4 * TAG), M('soil_moisture', 140, 30, 'g1', 1)]]);
    p('W1c EIN Geraet: der brauchbare Wert ist vier Tage alt, von heute gibt es nur einen UNBRAUCHBAREN (140 %): nicht „von heute habe ich keinen Feuchtewert.“ — im Stand nicht „Von heute habe ich keinen Messwert mit Regel“', f.wasser.kern === 'alt' && !hat(f.wasser, 'keinen Feuchtewert.') && hat(f.wasser, 'von heute habe ich keinen Feuchtewert, den ich an einer Regel messen kann.') && !hat(f.wie, 'Von heute habe ich keinen Messwert mit Regel') && hat(f.wie, 'Ich habe keinen aktuellen Messwert, den ich an einer Regel messen kann. Wie es mir jetzt geht, weiss ich nicht.'));
    f = fall('W2', MITTAG, () => [P(), [A(), Bg()], [R({ geraet_id: 'g1', metric: 'soil_moisture', threshold: ' ' }), rB()], [M('soil_moisture', 8, 30, 'g1'), altB()]]);
    p('W2 Geraet A: Wert von heute, Grenze nicht lesbar · Geraet B: alter Wert mit Regel — derselbe ehrliche Kopfsatz, und die Zeile „nicht lesbar“ von heute steht darunter; im Stand nicht „Von heute habe ich keinen Messwert mit Regel“', f.wasser.kern === 'alt' && !hat(f.wasser, 'keinen Feuchtewert.') && hat(f.wasser, 'keinen Feuchtewert, den ich an einer Regel messen kann.') && hat(f.wasser, 'nicht lesbar (heute 11:30, von Hand, „A“)') && !hat(f.wie, 'Von heute habe ich keinen Messwert mit Regel') && hat(f.wie, 'Ich habe keinen aktuellen Messwert, den ich an einer Regel messen kann.'));
    f = fall('W3', MITTAG, () => [P(), [A(), S({ id: 'g2', name: 'B' })], [rB()], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 55, 60, 'g2')]]);
    p('W3 Geraet A: Wert von heute ohne Regel · Geraet B (Sensor, 15 Min): Wert 60 Min alt mit Regel — nicht „ich habe keinen aktuellen Feuchtewert.“ (der von A ist aktuell), sondern „… keinen aktuellen Feuchtewert, den ich an einer Regel messen kann.“', f.wasser.kern === 'alt' && !hat(f.wasser, 'aktuellen Feuchtewert.') && hat(f.wasser, 'Das weiss ich nicht: ich habe keinen aktuellen Feuchtewert, den ich an einer Regel messen kann.') && hat(f.wasser, 'Bodenfeuchte: 8 % – dazu hast du keine Regel gesetzt'));
    f = fall('W5', MITTAG, () => [P(), [A(), Bg()], [rB('light')], [M('light', 300, 30, 'g1'), altB('light')]]);
    p('W5 dasselbe fuer das LICHT (datiert): „von heute habe ich keinen Lichtwert, den ich an einer Regel messen kann.“ mit dem Wert von heute darunter', f.licht.kern === 'alt' && !hat(f.licht, 'keinen Lichtwert.') && hat(f.licht, 'Das weiss ich nicht: von heute habe ich keinen Lichtwert, den ich an einer Regel messen kann.') && hat(f.licht, 'Licht: 300 lux – dazu hast du keine Regel gesetzt'));
    f = fall('W5b', MITTAG, () => [P(), [A(), S({ id: 'g2', name: 'B' })], [rB('light')], [M('light', 300, 30, 'g1'), M('light', 55, 60, 'g2')]]);
    p('W5b dasselbe fuer das LICHT (Sensor still): „ich habe keinen aktuellen Lichtwert, den ich an einer Regel messen kann.“', f.licht.kern === 'alt' && !hat(f.licht, 'aktuellen Lichtwert.') && hat(f.licht, 'Das weiss ich nicht: ich habe keinen aktuellen Lichtwert, den ich an einer Regel messen kann.'));
    f = fall('W6', MITTAG, () => [P(), [A(), Bg()], [rB()], [M('soil_moisture', 8, 30, 'g1')]]);
    p('W6 Geraet A misst ohne Regel · an Geraet B haengt eine Regel, aber noch kein Wert: nicht „du hast keine Regel dazu gesetzt“ (du hast eine), sondern „ich habe keinen Feuchtewert, den ich an einer Regel messen kann.“ — beide Zeilen stehen da', f.wasser.kern === 'ohne_regel' && !hat(f.wasser, 'du hast keine Regel dazu gesetzt') && hat(f.wasser, 'Das weiss ich nicht: ich habe keinen Feuchtewert, den ich an einer Regel messen kann.') && hat(f.wasser, 'Bodenfeuchte: 8 % – dazu hast du keine Regel gesetzt') && hat(f.wasser, 'Bodenfeuchte: noch kein Messwert (von Hand, „B“).'));
    f = fall('W6b', MITTAG, () => [P(), [A(), Bg()], [rB('light')], [M('light', 300, 30, 'g1')]]);
    p('W6b dasselbe fuer das LICHT', f.licht.kern === 'ohne_regel' && !hat(f.licht, 'du hast keine Regel dazu gesetzt') && hat(f.licht, 'Das weiss ich nicht: ich habe keinen Lichtwert, den ich an einer Regel messen kann.') && hat(f.licht, 'Licht: noch kein Messwert (von Hand, „B“).'));
    f = fall('W6c', MITTAG, () => [P(), [A(), Bg()], [], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 140, 20, 'g2', 1)]]);
    p('W6c Gegenrichtung: an KEINEM Geraet haengt eine Regel — „du hast keine Regel dazu gesetzt“ bleibt; der unbrauchbare Wert von heute am zweiten Geraet steht darunter', f.wasser.kern === 'ohne_regel' && hat(f.wasser, 'Meine Erde wird gemessen, aber du hast keine Regel dazu gesetzt.') && hat(f.wasser, 'ausserhalb des Messbereichs') && hat(f.wasser, '„B“'));
    const giess = () => P({ diary: [{ ts: vor(60), action: 'water' }] }), rA = () => R({ geraet_id: 'g1', metric: 'soil_moisture', threshold: 12 });
    f = fall('W7', MITTAG, () => [giess(), [A(), Bg()], [rA()], [M('soil_moisture', 11, 90, 'g1'), M('soil_moisture', 40, 30, 'g2')]]);
    p('W7 Geraet A: trocken gemessen, DANACH gegossen · Geraet B (ohne Regel) mass NACH dem Giessen: nicht „mein letzter Feuchtewert ist von vor dem Giessen“ und nicht „Einen neueren habe ich nicht“ — der neuere steht da', f.wasser.kern === 'gegossen' && !hat(f.wasser, 'mein letzter Feuchtewert') && hat(f.wasser, 'Das weiss ich nicht: der Feuchtewert, den ich an einer Regel messen kann, ist von vor dem Giessen (gegossen: heute 11:00).') && hat(f.wasser, 'Bodenfeuchte: 40 % – dazu hast du keine Regel gesetzt (heute 11:30, von Hand, „B“).') && hat(f.wie, 'Ein Feuchtewert ist von vor dem Giessen (gegossen: heute 11:00).') && !hat(f.wie, 'Einen neueren habe ich nicht'));
    f = fall('W7b', MITTAG, () => [giess(), [A(), Bg()], [rA()], [M('soil_moisture', 11, 90, 'g1'), M('soil_moisture', 40, 120, 'g2')]]);
    p('W7b Gegenrichtung: auch Geraet B mass VOR dem Giessen — „mein letzter Feuchtewert ist von vor dem Giessen“ und „Einen neueren habe ich nicht“ bleiben; der Wert von B (von heute) steht trotzdem darunter', f.wasser.kern === 'gegossen' && hat(f.wasser, 'Das weiss ich nicht: mein letzter Feuchtewert ist von vor dem Giessen (gegossen: heute 11:00).') && hat(f.wasser, 'Bodenfeuchte: 40 %') && hat(f.wie, 'Einen neueren habe ich nicht.'));
    f = fall('W7c', MITTAG, () => [giess(), [A(), Bg()], [rA()], [M('soil_moisture', 11, 90, 'g1'), { geraet_id: 'g2', metric: 'soil_moisture', wert: 40, ts: 'kaputt', quality: 2 }]]);
    p('W7c Geraet B hat einen Feuchtewert OHNE lesbare Zeit: er koennte von nach dem Giessen sein — kein „mein letzter“, kein „Einen neueren habe ich nicht“', f.wasser.kern === 'gegossen' && !hat(f.wasser, 'mein letzter Feuchtewert') && !hat(f.wie, 'Einen neueren habe ich nicht'));
    f = fall('W7g', MITTAG, () => [giess(), [A(), Bg()], [rA()], [M('soil_moisture', 11, 90, 'g1'), { geraet_id: 'g2', metric: 'soil_moisture', wert: 40, ts: -Infinity, quality: 2 }]]);
    p('W7g dasselbe mit der Zeit −Infinity als ZAHL (nur im Arbeitsspeicher moeglich, JSON legt sie nicht ab): auch das ist keine Zeit und damit nicht „vor dem Giessen“ — kein „mein letzter“, kein „Einen neueren habe ich nicht“, und im Stand sagt seine Zeile „Zeitpunkt unbekannt“', f.wasser.kern === 'gegossen' && !hat(f.wasser, 'mein letzter Feuchtewert') && !hat(f.wie, 'Einen neueren habe ich nicht') && hat(f.wie, 'dazu hast du keine Regel gesetzt (Zeitpunkt unbekannt, von Hand, „B“)'));
    f = fall('W7d', MITTAG, () => [giess(), [A(), Bg()], [rA()], [M('soil_moisture', 11, 90, 'g1'), M('air_temp', 21, 30, 'g2')]]);
    p('W7d Gegenrichtung: Geraet B mass nach dem Giessen nur die LUFTTEMPERATUR — das ist kein neuerer Feuchtewert: „Einen neueren habe ich nicht“ bleibt', hat(f.wasser, 'mein letzter Feuchtewert ist von vor dem Giessen') && hat(f.wie, 'Einen neueren habe ich nicht.'));
    f = fall('W7e', MITTAG, () => [giess(), [A()], [rA()], [M('soil_moisture', 11, 120, 'g1'), M('soil_moisture', 9000, 10, 'g1', 1)]]);
    p('W7e EIN Geraet: trocken gemessen (10:00), gegossen (11:00), danach ein UNBRAUCHBARER Wert (11:50, ausserhalb des Messbereichs) — auch der ist ein neuerer Feuchtewert: nicht „mein letzter Feuchtewert ist von vor dem Giessen“ und nicht „Einen neueren habe ich nicht“', f.wasser.kern === 'gegossen' && !hat(f.wasser, 'mein letzter Feuchtewert') && hat(f.wasser, 'Das weiss ich nicht: der Feuchtewert, den ich an einer Regel messen kann, ist von vor dem Giessen (gegossen: heute 11:00).') && hat(f.wie, 'Ein Feuchtewert ist von vor dem Giessen (gegossen: heute 11:00).') && !hat(f.wie, 'Einen neueren habe ich nicht'));
    f = fall('W7f', MITTAG, () => [giess(), [A(), S({ id: 'g2', name: 'B', status: 'paused' })], [rA()], [M('soil_moisture', 11, 90, 'g1'), M('soil_moisture', 40, 30, 'g2')]]);
    p('W7f Geraet A: trocken gemessen, danach gegossen · Geraet B ist PAUSIERT und hat nach dem Giessen einen Wert: unter „… von vor dem Giessen“ steht auch der Satz, dass B pausiert ist', f.wasser.kern === 'gegossen' && hat(f.wasser, 'Gerät „B“ ist pausiert. Was es zuletzt gemessen hat, sagt nichts über jetzt.') && hat(f.wasser, 'Bodenfeuchte: 40 %'));
    f = fall('W8', MITTAG, () => [giess(), [A(), Bg()], [rA(), rB()], [M('soil_moisture', 11, 90, 'g1'), altB()]]);
    p('W8 Stand: Geraet A von heute, aber von VOR dem Giessen · Geraet B alt — nicht „Von heute habe ich keinen Messwert mit Regel“ (die Zeile darunter sagt „heute 10:30“), sondern „Ich habe keinen aktuellen Messwert, den ich an einer Regel messen kann.“', f.wie.kern === 'alt' && !hat(f.wie, 'Von heute habe ich keinen Messwert mit Regel') && hat(f.wie, 'Ich habe keinen aktuellen Messwert, den ich an einer Regel messen kann. Wie es mir jetzt geht, weiss ich nicht.') && hat(f.wie, 'heute 10:30'));
    f = fall('W9', MITTAG, () => [P(), [A(), Bg()], [R({ geraet_id: 'g1', metric: 'soil_moisture', threshold: ' ' })], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 40, 20, 'g2')]]);
    p('W9 Geraet A: Grenze nicht lesbar · Geraet B: Wert von heute ohne Regel — die Antwort „deine Regel dazu lässt sich nicht prüfen“ nennt auch den Wert von B', f.wasser.kern === 'unklar' && hat(f.wasser, 'nicht lesbar (heute 11:30, von Hand, „A“)') && hat(f.wasser, 'Bodenfeuchte: 40 % – dazu hast du keine Regel gesetzt (heute 11:40, von Hand, „B“).'));
    f = fall('W9b', MITTAG, () => [P(), [A(), S({ id: 'g2', name: 'B', status: 'paused' })], [R({ geraet_id: 'g1', metric: 'soil_moisture', threshold: ' ' })], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 40, 20, 'g2')]]);
    p('W9b dasselbe, Geraet B PAUSIERT: unter „deine Regel dazu lässt sich nicht prüfen“ steht auch der Satz, dass B pausiert ist', f.wasser.kern === 'unklar' && hat(f.wasser, 'Gerät „B“ ist pausiert. Was es zuletzt gemessen hat, sagt nichts über jetzt.') && hat(f.wasser, 'Bodenfeuchte: 40 %'));
  }
  // ── (V) Q1 · „ich habe keinen aktuellen …“ / „Ich habe keinen aktuellen Messwert mit Regel.“ nur, wenn KEIN Geraet der Pflanze, das
  // weder verloren noch pausiert ist, heute etwas gemessen hat, das der Satz verschweigt (die drei Handwelten der dritten Gegenpruefung) ──
  {
    const rF = (o) => R(Object.assign({ metric: 'soil_moisture', threshold: 20 }, o || {}));
    const GEDECKT_W = 'Das weiss ich nicht: ich habe keinen aktuellen Feuchtewert, den ich an einer Regel messen kann.', NACKT_W = 'Das weiss ich nicht: ich habe keinen aktuellen Feuchtewert.';
    const GEDECKT_S = 'Ich habe keinen aktuellen Messwert, den ich an einer Regel messen kann. Wie es mir jetzt geht, weiss ich nicht.', NACKT_S = 'Ich habe keinen aktuellen Messwert mit Regel. Wie es mir jetzt geht, weiss ich nicht.';
    f = fall('V1', MITTAG, () => [P(), [G()], [rF()], [M('soil_moisture', 10, 10), M('soil_moisture', 55, -30)]]);
    p('V1 EIN Handgeraet: 10 % um 11:50 (brauchbar), dazu 55 % mit Zeit 12:30 (die Uhr geht vor) — die Reihe traegt kein Urteil, aber NICHT „ich habe keinen aktuellen Feuchtewert.“ (der von 11:50 ist da), sondern „…, den ich an einer Regel messen kann.“; der Satz zur falschen Zeit steht darunter', f.wasser.kern === 'alt' && f.wasser.s[0] === GEDECKT_W && !hat(f.wasser, 'aktuellen Feuchtewert.') && !Z_URTEIL.test(f.wasser.t) && hat(f.wasser, 'nicht stimmen kann (am 22.12.2026 um 12:30)'));
    p('V1s dieselbe Welt im Stand: nicht „Ich habe keinen aktuellen Messwert mit Regel.“, sondern „…, den ich an einer Regel messen kann.“ — und kein Urteil aus der Reihe mit der unmoeglichen Zeit', f.wie.kern === 'alt' && f.wie.s[0] === GEDECKT_S && !hat(f.wie, 'Messwert mit Regel') && !Z_URTEIL.test(f.wie.t));
    f = fall('V1b', MITTAG, () => [P(), [G()], [rF()], [M('soil_moisture', 10, 10), { geraet_id: 'g1', metric: 'soil_moisture', wert: 55, ts: 'kaputt', quality: 2 }]]);
    p('V1b dasselbe mit einer UNLESBAREN Zeit neben dem Wert von 11:50: „…, den ich an einer Regel messen kann.“ in Schnellfrage und Stand, kein Urteil', f.wasser.s[0] === GEDECKT_W && !hat(f.wasser, 'aktuellen Feuchtewert.') && f.wie.s[0] === GEDECKT_S && !Z_URTEIL.test(f.wasser.t + f.wie.t) && hat(f.wasser, 'Zeitpunkt unbekannt'));
    f = fall('V1L', MITTAG, () => [P(), [G()], [R({ metric: 'light', threshold: 500 })], [M('light', 5, 10), M('light', 9000, -30)]]);
    p('V1L dasselbe fuer das LICHT: nicht „ich habe keinen aktuellen Lichtwert.“, sondern „…, den ich an einer Regel messen kann.“', f.licht.kern === 'alt' && f.licht.s[0] === 'Das weiss ich nicht: ich habe keinen aktuellen Lichtwert, den ich an einer Regel messen kann.' && !hat(f.licht, 'aktuellen Lichtwert.') && !Z_URTEIL.test(f.licht.t));
    f = fall('V2', MITTAG, () => [P(), [S({ id: 'gA', name: 'Sensor', status: 'lost' }), G({ id: 'gB' })], [rF({ geraet_id: 'gA' }), rF({ geraet_id: 'gB' })], [M('soil_moisture', 30, 300, 'gA'), M('soil_moisture', 30, 1500, 'gB'), M('soil_moisture', 9000, 10, 'gB', 1)]]);
    p('V2 Sensor A verloren (Wert von 07:00) · Handgeraet B: gestern 30 %, heute 11:50 ein UNBRAUCHBARER Wert — B ist nicht verloren und hat heute gemessen: nicht „ich habe keinen aktuellen Feuchtewert.“ (bis Q1 zaehlte die Reihe selbst nur, wenn ALLE alten Befunde datiert waren)', f.wasser.kern === 'alt' && f.wasser.s[0] === GEDECKT_W && !hat(f.wasser, 'aktuellen Feuchtewert.') && hat(f.wasser, 'nicht erreichbar') && f.wie.s[0] === GEDECKT_S);
    f = fall('V3', MITTAG, () => [P(), [S({ name: 'Sensor' })], [rF()], [M('soil_moisture', 30, 240), M('soil_moisture', 9000, 5, 'g1', 1)]]);
    p('V3 Sensor (15 Min): 08:00 brauchbar, 11:55 ein UNBRAUCHBARER Wert — der letzte brauchbare ist aelter als drei Meldeabstaende, aber der Sensor hat eben gemessen: nicht „ich habe keinen aktuellen Feuchtewert.“', f.wasser.kern === 'alt' && f.wasser.s[0] === GEDECKT_W && !hat(f.wasser, 'aktuellen Feuchtewert.') && hat(f.wasser, 'älter als drei seiner Meldeabstände'));
    p('V3s dieselbe Welt im Stand: nicht „Ich habe keinen aktuellen Messwert mit Regel.“', f.wie.kern === 'alt' && f.wie.s[0] === GEDECKT_S && !hat(f.wie, 'Messwert mit Regel'));
    f = fall('V4', MITTAG, () => [P(), [S({ name: 'Sensor', status: 'lost' })], [rF()], [M('soil_moisture', 30, 240), M('soil_moisture', 9000, 5, 'g1', 1)]]);
    p('V4 Gegenrichtung: dieselbe Reihe an einem VERLORENEN Geraet — bei ihm ist nichts „aktuell“: „ich habe keinen aktuellen Feuchtewert.“ und im Stand „Ich habe keinen aktuellen Messwert mit Regel.“ bleiben (wie A6d)', f.wasser.s[0] === NACKT_W && f.wie.s[0] === NACKT_S);
    f = fall('V4b', MITTAG, () => [P(), [S({ name: 'Sensor', status: 'paused' })], [rF()], [M('soil_moisture', 30, 240), M('soil_moisture', 9000, 5, 'g1', 1)]]);
    p('V4b Gegenrichtung: dasselbe an einem PAUSIERTEN Geraet', f.wasser.s[0] === NACKT_W && f.wie.s[0] === NACKT_S);
    f = fall('V5', MITTAG, () => [P(), [G()], [rF()], [M('soil_moisture', 10, -60)]]);
    p('V5 Gegenrichtung: der EINZIGE Wert traegt eine Zeit spaeter heute — von heute bis jetzt ist keiner da: „ich habe keinen aktuellen Feuchtewert.“ bleibt (Stand: Fall Y5b)', f.wasser.kern === 'alt' && f.wasser.s[0] === NACKT_W && f.wie.s[0] === NACKT_S);
    f = fall('V6', MITTAG, () => [P(), [S({ name: 'Sensor', last_seen_at: vor(60) })], [rF()], [M('soil_moisture', 30, 60)]]);
    p('V6 Gegenrichtung: Sensor (15 Min), dessen LETZTER Wert der brauchbare von 11:00 ist (vier Meldeabstaende alt), danach kam nichts: „ich habe keinen aktuellen Feuchtewert.“ und „Ich habe keinen aktuellen Messwert mit Regel.“ bleiben', f.wasser.kern === 'alt' && f.wasser.s[0] === NACKT_W && f.wie.s[0] === NACKT_S);
    f = fall('V7', MITTAG, () => [P(), [G()], [rF()], [M('soil_moisture', 30, TAG + 240), M('soil_moisture', 9000, TAG + 60, 'g1', 1)]]);
    p('V7 Gegenrichtung: GESTERN 08:00 brauchbar, gestern 11:00 ein unbrauchbarer Wert, heute nichts — der letzte Wert ist ein anderer als der letzte brauchbare, aber von heute ist keiner da: „von heute habe ich keinen Feuchtewert.“ und „Von heute habe ich keinen Messwert mit Regel.“ bleiben', f.wasser.kern === 'alt' && f.wasser.s[0] === 'Das weiss ich nicht: von heute habe ich keinen Feuchtewert.' && f.wie.s[0] === 'Von heute habe ich keinen Messwert mit Regel. Wie es mir jetzt geht, weiss ich nicht.');
  }
  // ── (K) Q5 · ein BRAUCHBARER Wert (quality 2), der keine endliche Zahl ist (Zeichenkette, NaN, null, Infinity — nur ueber Backup oder
  // Fremddaten), nimmt seiner Reihe die All-Saetze: was er gemessen hat, weiss die Stimme nicht ──
  {
    const KAPUTT = ['600', NaN, null, Infinity], rF = () => R({ metric: 'soil_moisture', threshold: 20 });
    const ALLE = 'Alle Messwerte von heute, für die du eine Regel gesetzt hast, liegen im Rahmen.', LETZTER = 'Der letzte brauchbare Messwert von heute, für den du eine Regel gesetzt hast, liegt im Rahmen.';
    const k1 = KAPUTT.map((kw, i) => fall('K1/' + i, MITTAG, () => [P(), [G()], [rF()], [M('soil_moisture', 55, 240), M('soil_moisture', kw, 120), M('soil_moisture', 55, 30)]]));
    p('K1 von heute: 55 % · ein brauchbarer Wert OHNE Zahl („600“ als Text, NaN, null, Infinity) · 55 %: nicht „Alle Messwerte von heute … liegen im Rahmen“ (wo der mittlere lag, ist offen), sondern „Der letzte brauchbare Messwert von heute …“ — das Urteil aus dem letzten bleibt', k1.every((o) => o.wie.kern === 'gut' && o.wie.s[0] === LETZTER && !hat(o.wie, 'Alle Messwerte') && o.wasser.kern === 'nein'));
    const k1b = KAPUTT.map((kw, i) => fall('K1b/' + i, MITTAG, () => [P(), [G()], [rF()], [M('soil_moisture', kw, TAG + 120), M('soil_moisture', 55, 240), M('soil_moisture', 55, 30)]]));
    p('K1b Gegenrichtung: der Wert ohne Zahl ist von GESTERN — „Alle Messwerte von heute … liegen im Rahmen“ bleibt', k1b.every((o) => o.wie.kern === 'gut' && o.wie.s[0] === ALLE));
    const dunkel = (kw, wo) => Array.from({ length: 97 }, (_, i) => M('light', i === wo ? kw : 5, i * 15, 'g1')), r1 = () => R({ geraet_id: 'g1', metric: 'light', threshold: 500 });
    const k2 = KAPUTT.map((kw, i) => fall('K2/' + i, MITTAG, () => [P(), [S({ id: 'g1' })], [r1()], dunkel(kw, 40)]));
    p('K2 Sensor (15 Min), 97 Lichtwerte ueber 24 Stunden, alle dunkel — bis auf EINEN ohne Zahl (vor zehn Stunden): kein „jeder Lichtwert unter deiner Untergrenze“ und kein Tagesgang („Höchster Wert … Messwerte“) — die Reihe hat dort ein Loch; es bleibt „Der letzte Lichtwert … Ob mir über den Tag Licht fehlt, sagt er nicht.“', k2.every((o) => o.licht.kern === 'einzeln' && !hat(o.licht, 'jeder Lichtwert') && !hat(o.licht, 'Höchster Wert') && !hat(o.wie, 'Höchster Wert') && hat(o.wie, 'Ein einzelner Lichtwert sagt nicht')));
    const k2b = KAPUTT.map((kw, i) => fall('K2b/' + i, MITTAG, () => [P(), [S({ id: 'g1' })], [r1()], dunkel(5, -1).concat([M('light', kw, 30 * 60, 'g1')])]));
    p('K2b Gegenrichtung: der Wert ohne Zahl ist 30 STUNDEN alt — die letzten 24 Stunden sind lueckenlos dunkel: „jeder Lichtwert unter deiner Untergrenze“ bleibt', k2b.every((o) => o.licht.kern === 'tag_dunkel' && hat(o.licht, 'In den letzten 24 Stunden lag jeder Lichtwert unter deiner Untergrenze.') && hat(o.licht, '97 Messwerte')));
    const F = () => G({ id: 'g2', name: 'Fenster' });
    const k3 = KAPUTT.map((kw, i) => fall('K3/' + i, MITTAG, () => [P(), [S({ id: 'g1' }), F()], [r1(), R({ geraet_id: 'g2', metric: 'light', threshold: 500 })], dunkel(5, -1).concat([M('light', kw, 120, 'g2')])]));
    p('K3 ZWEI Geraete: der Sensor lueckenlos dunkel · am Fenster heute 10:00 ein brauchbarer Lichtwert OHNE Zahl: nicht „jeder Lichtwert unter deiner Untergrenze“ (was am Fenster gemessen wurde, ist offen) — und die Zeile „nicht lesbar“ vom Fenster steht darunter', k3.every((o) => o.licht.kern === 'tag_gemischt' && !hat(o.licht, 'jeder Lichtwert') && hat(o.licht, 'nicht lesbar (heute 10:00, von Hand, „Fenster“)')));
    const k3b = KAPUTT.map((kw, i) => fall('K3b/' + i, MITTAG, () => [P(), [S({ id: 'g1' }), F()], [r1()], dunkel(5, -1).concat([M('light', kw, 120, 'g2')])]));
    p('K3b dasselbe, das Fenster OHNE Regel: auch dann kein „jeder Lichtwert“', k3b.every((o) => o.licht.kern === 'tag_gemischt' && !hat(o.licht, 'jeder Lichtwert') && hat(o.licht, '„Fenster“')));
    const giess = () => P({ diary: [{ ts: vor(60), action: 'water' }] }), oben = () => R({ metric: 'soil_moisture', op: 'above', threshold: 60 });
    const k4 = KAPUTT.map((kw, i) => fall('K4/' + i, MITTAG, () => [giess(), [S()], [oben()], [M('soil_moisture', 40, 90), M('soil_moisture', kw, 30), M('soil_moisture', 70, 5)]]));
    p('K4 Obergrenze nach dem Giessen: seither ein brauchbarer Wert OHNE Zahl (auch Infinity) und 70 %: kein „Seit dem Giessen lag jeder Messwert darüber“ — das Urteil aus dem letzten Wert bleibt', k4.every((o) => o.wasser.kern === 'nein_nass' && !hat(o.wasser, 'Seit dem Giessen') && !hat(o.wie, 'Seit dem Giessen')));
  }
  // ── (N) P1 · keine ENTWARNUNG („Nach deiner Regel nicht: … nicht unter deiner Untergrenze.“, beim Licht „Der Lichtwert von heute liegt
  // nicht unter deiner Untergrenze.“) neben einem Wert von heute an einer UNTERGRENZE, die sich nicht pruefen laesst (vierte Gegenpruefung) ──
  {
    const UNKLAR = 'Das weiss ich nicht: deine Regel dazu lässt sich nicht prüfen.', NEIN = 'Nach deiner Regel nicht: der Feuchtewert von heute liegt nicht unter deiner Untergrenze.';
    // Die Welt der vierten Gegenpruefung (ihr Startwert 1001, 29.3.2026 03:30 — die Nacht der Zeitumstellung), auf die Bodenfeuchte gekuerzt:
    // G0 misst zuletzt 5 % (03:30), daneben traegt die Reihe einen Wert in der Schreibweise „+05:30“ (20 %, 03:26), den gsMesswerte und
    // gsRegelnPruefen als TEXT fuer den letzten halten. Die Regelpruefung sagt zur Untergrenze 20 % „erfuellt“, die Stimme liest 5 %: unklar.
    const J = new Date('2026-03-29T03:30:00+02:00').getTime();
    const zf = (gid, wert, ts, q) => ({ geraet_id: gid, metric: 'soil_moisture', wert, ts, quality: q == null ? 2 : q });
    const g0 = () => ({ id: 'g0', kind: 'gs_sensor', name: 'G0', plant_id: 'p1', status: 'active', capabilities: { metrics: [], interval_s: 21600 }, last_seen_at: '2026-03-31T03:30:00.000Z', cloud_id: 'c0', cloud: { abgeglichen_am: '2026-03-25T14:10:00.000Z' } });
    const g1 = () => ({ id: 'g1', kind: 'gs_sensor', name: 'G1', plant_id: 'p1', status: 'active', capabilities: { metrics: [], interval_s: 900 }, last_seen_at: '2026-03-29T07:30:00.000Z', cloud_id: 'c1', cloud: { abgeglichen_am: '2026-03-28T19:31:00.000Z' } });
    const pflanze = () => ({ id: 'p1', name: 'X', diary: [{ action: 'water', ts: '2026-03-28T08:50:00.000Z' }], tasks: { water: { active: true, intervalDays: 7, lastDone: '2026-03-23T01:30:00.000Z' } } });
    const r3 = () => R({ geraet_id: 'g0', metric: 'soil_moisture', op: 'below', threshold: 20, action: 'task:water' }), r4 = () => R({ geraet_id: 'g0', metric: 'soil_moisture', op: 'above', threshold: 50 }), r7 = () => R({ geraet_id: 'g1', metric: 'soil_moisture', op: 'below', threshold: 60, action: 'task:water' });
    const reiheG0 = (letzter, gemischt) => [zf('g0', letzter, '2026-03-29T01:30:00.000Z'), zf('g0', 5, '2026-03-28T19:30:00.000Z'), zf('g0', 5, '2026-03-28T15:30:00+02:00'), zf('g0', 5, '2026-03-28T07:30:00.000Z'), zf('g0', 5, '2026-03-28T01:30:00.000Z')].concat(gemischt ? [zf('g0', 20, '2026-03-29T06:56:00+05:30')] : [], [zf('g0', 19.96, '2026-03-28T23:58:00.000Z', 1)]);
    const reiheG1 = () => [zf('g1', 90, '2026-03-29T01:29:00.000Z'), zf('g1', 90, '2026-03-28T19:29:00.000Z')];
    f = fall('N1', J, () => [pflanze(), [g0(), g1()], [r3(), r4(), r7()], reiheG0(5, true).concat(reiheG1())]);
    p('N1 die Welt der vierten Gegenpruefung: Geraet G1 misst 90 % (nicht unter 60 %), Geraet G0 misst zuletzt 5 % bei Untergrenze 20 % — aber die Regelpruefung las dort einen anderen Wert (gemischte Zeit-Schreibweisen), der Befund ist „unklar“: NICHT „Nach deiner Regel nicht“, sondern „deine Regel dazu lässt sich nicht prüfen“, und darunter steht alles von heute (die 5 % an beiden Grenzen von G0, die 90 % von G1)',
      f.befunde.some((b) => b.g.id === 'g0' && b.op === 'below' && b.art === 'unklar' && b.zeit === 'heute' && b.w.wert === 5) && f.wasser.kern === 'unklar' && f.wasser.s[0] === UNKLAR && !hat(f.wasser, 'Nach deiner Regel') && !Z_URTEIL.test(f.wasser.t)
      && hat(f.wasser, 'Bodenfeuchte: 5 % – deine Regel lässt sich daran nicht prüfen (heute 03:30, Gerät „G0“).') && hat(f.wasser, 'Bodenfeuchte: 5 % – nicht über deiner Obergrenze von 50 % (heute 03:30, Gerät „G0“).') && hat(f.wasser, 'Bodenfeuchte: 90 % – nicht unter deiner Untergrenze von 60 % (heute 03:29, Gerät „G1“).')
      && hat(f.wie, 'Bodenfeuchte: 5 % – deine Regel lässt sich daran nicht prüfen (heute 03:30, Gerät „G0“).'));
    alle.pop();   // wie A19: die Regelpruefung las den nach Text letzten Wert — das gehoert nicht in den Querschnitt E4
    f = fall('N1b', J, () => [pflanze(), [g0(), g1()], [r4(), r7()], reiheG0(5, true).concat(reiheG1())]);
    p('N1b Gegenrichtung: dieselbe Welt OHNE den unklaren Befund (an G0 haengt keine Untergrenze, nur die Obergrenze): „Nach deiner Regel nicht“ bleibt, mit der Zeile von G1 und der von G0', f.wasser.kern === 'nein' && f.wasser.s[0] === NEIN && hat(f.wasser, 'Bodenfeuchte: 90 % – nicht unter deiner Untergrenze von 60 % (heute 03:29, Gerät „G1“).') && hat(f.wasser, 'nicht über deiner Obergrenze von 50 % (heute 03:30, Gerät „G0“)'));
    f = fall('N1c', J, () => [pflanze(), [g0(), g1()], [r3(), r4(), r7()], reiheG0(25, true).concat(reiheG1())]);
    p('N1c Gegenrichtung: dieselben gemischten Schreibweisen, aber G0 misst zuletzt 25 % — Regelpruefung (liest 20 %) und Stimme (liest 25 %) stehen beide NICHT unter der Untergrenze, kein Widerspruch: „Nach deiner Regel nicht“ bleibt', !f.befunde.some((b) => b.art === 'unklar') && f.wasser.kern === 'nein' && f.wasser.s[0] === NEIN);
    f = fall('N1d', J, () => [pflanze(), [g0()], [r3(), R({ geraet_id: 'g0', metric: 'soil_moisture', op: 'below', threshold: 3 })], reiheG0(5, true)]);
    p('N1d EIN Geraet, zwei Untergrenzen (20 % und 3 %) an derselben Reihe: an der einen ist der Befund „unklar“ (5 % gegen 20 %), an der anderen „nicht unter 3 %“ — auch dann NICHT „Nach deiner Regel nicht“ (gesperrt wird ueber jeden Befund der Rolle, nicht nur ueber ein anderes Geraet)', f.wasser.kern === 'unklar' && f.wasser.s[0] === UNKLAR && !hat(f.wasser, 'Nach deiner Regel') && hat(f.wasser, 'nicht unter deiner Untergrenze von 3 %'));
    alle.pop();
    // … und dieselbe Sperre fuer eine Grenze oder einen Wert, der nicht LESBAR ist
    const A = () => G({ id: 'g1', name: 'A' }), Bg = () => G({ id: 'g2', name: 'B' }), rB = () => R({ geraet_id: 'g2', metric: 'soil_moisture', threshold: 20 }), rKaputt = (o) => R(Object.assign({ geraet_id: 'g1', metric: 'soil_moisture', threshold: ' ' }, o || {}));
    f = fall('N2', MITTAG, () => [P(), [A(), Bg()], [rKaputt(), rB()], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 55, 20, 'g2')]]);
    p('N2 Geraet A: 8 % von heute an einer Untergrenze, die nicht lesbar ist · Geraet B: 55 % (nicht unter 20 %): NICHT „Nach deiner Regel nicht“, sondern „deine Regel dazu lässt sich nicht prüfen“ — mit beiden Zeilen', f.wasser.kern === 'unklar' && f.wasser.s[0] === UNKLAR && !hat(f.wasser, 'Nach deiner Regel') && hat(f.wasser, 'nicht lesbar (heute 11:30, von Hand, „A“)') && hat(f.wasser, 'Bodenfeuchte: 55 % – nicht unter deiner Untergrenze von 20 % (heute 11:40, von Hand, „B“).'));
    f = fall('N2b', MITTAG, () => [P(), [A(), Bg()], [rKaputt({ threshold: 20 }), rB()], [M('soil_moisture', '600', 30, 'g1'), M('soil_moisture', 55, 20, 'g2')]]);
    p('N2b dasselbe, an A ist die Grenze lesbar (20 %), aber der WERT von heute keine Zahl: NICHT „Nach deiner Regel nicht“', f.wasser.kern === 'unklar' && f.wasser.s[0] === UNKLAR && !hat(f.wasser, 'Nach deiner Regel') && hat(f.wasser, 'Bodenfeuchte: 55 %'));
    f = fall('N3', MITTAG, () => [P(), [A(), Bg()], [rKaputt(), rB()], [M('soil_moisture', 8, TAG + 30, 'g1'), M('soil_moisture', 55, 20, 'g2')]]);
    p('N3 Gegenrichtung „von heute“: der Wert an der unlesbaren Untergrenze von A ist von GESTERN — er sperrt nicht: „Nach deiner Regel nicht“ bleibt', f.wasser.kern === 'nein' && f.wasser.s[0] === NEIN);
    f = fall('N3b', MITTAG, () => [P(), [S({ id: 'g1', name: 'A', status: 'lost' }), Bg()], [rKaputt(), rB()], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 55, 20, 'g2')]]);
    p('N3b Gegenrichtung: A ist VERLOREN (sein Wert von heute traegt ohnehin kein Urteil) — er sperrt nicht: „Nach deiner Regel nicht“ bleibt', f.wasser.kern === 'nein' && f.wasser.s[0] === NEIN);
    f = fall('N4', MITTAG, () => [P(), [A(), Bg()], [rKaputt({ op: 'above' }), rB()], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 55, 20, 'g2')]]);
    p('N4 Gegenrichtung „Untergrenze“: an A ist eine OBERGRENZE nicht lesbar — ueber „trocken“ sagt sie nichts: „Nach deiner Regel nicht“ bleibt', f.wasser.kern === 'nein' && f.wasser.s[0] === NEIN);
    f = fall('N4b', MITTAG, () => [P(), [A(), Bg()], [rKaputt({ op: 'above', threshold: 80 }), rB()], [zf('g1', 60, '2026-12-22T10:00:00.000Z'), zf('g1', 90, '2026-12-22T11:30:00+02:00'), M('soil_moisture', 55, 20, 'g2')]]);
    p('N4b Gegenrichtung: an A ist der Befund zur OBERGRENZE „unklar“ (gemischte Schreibweisen: die Regelpruefung las 90 %, die Stimme 60 %) — auch er sperrt nicht: „Nach deiner Regel nicht“ bleibt', f.befunde.some((b) => b.g.id === 'g1' && b.op === 'above' && b.art === 'unklar') && f.wasser.kern === 'nein' && f.wasser.s[0] === NEIN);
    alle.pop();
    // … gesperrt heisst: der Kopfsatz zur Regel — nicht der zu einem ALTEN Wert und nicht der zum Giessen
    const Cg = () => G({ id: 'g3', name: 'C' }), rC = () => R({ geraet_id: 'g3', metric: 'soil_moisture', threshold: 20 });
    f = fall('N5', MITTAG, () => [P(), [A(), Bg(), Cg()], [rKaputt(), rB(), rC()], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 55, 20, 'g2'), M('soil_moisture', 30, TAG + 60, 'g3')]]);
    p('N5 gesperrt, und ein drittes Geraet C hat nur einen Wert von GESTERN: nicht „von heute habe ich keinen Feuchtewert, den ich an einer Regel messen kann“ (B hat einen) — der Kopfsatz ist „deine Regel dazu lässt sich nicht prüfen“', f.wasser.kern === 'unklar' && f.wasser.s[0] === UNKLAR && !hat(f.wasser, 'keinen Feuchtewert') && hat(f.wasser, 'Bodenfeuchte: 55 %'));
    const giess = () => P({ diary: [{ ts: vor(60), action: 'water' }] });
    f = fall('N6', MITTAG, () => [giess(), [A(), Bg(), Cg()], [rKaputt(), rB(), rC()], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 55, 20, 'g2'), M('soil_moisture', 11, 120, 'g3')]]);
    p('N6 gesperrt, und Geraet C mass um 10:00 trocken, danach wurde gegossen (11:00): nicht „der Feuchtewert, den ich an einer Regel messen kann, ist von vor dem Giessen“ (der von B ist von 11:40) — Kopfsatz zur Regel, die Zeile von C steht darunter, und ein Satz sagt, dass sie von vor dem Giessen ist', f.wasser.kern === 'unklar' && f.wasser.s[0] === UNKLAR && !hat(f.wasser, 'den ich an einer Regel messen kann') && !hat(f.wasser, 'Nach deiner Regel') && hat(f.wasser, 'Bodenfeuchte: 11 % – unter deiner Untergrenze von 20 % (heute 10:00, von Hand, „C“).') && f.wasser.s[f.wasser.s.length - 1] === 'Ein Feuchtewert ist von vor dem Giessen (gegossen: heute 11:00).');
    f = fall('N6b', MITTAG, () => [giess(), [A(), Bg()], [rKaputt(), rB()], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 55, 20, 'g2')]]);
    p('N6b Gegenrichtung: gegossen, aber KEIN Wert darunter ist vom Giessen ueberholt — der Satz „… ist von vor dem Giessen“ steht nicht da', f.wasser.kern === 'unklar' && !hat(f.wasser, 'von vor dem Giessen'));
    f = fall('N6c', MITTAG, () => [giess(), [A(), Bg(), Cg()], [rKaputt(), rB(), rC()], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 55, 20, 'g2'), M('soil_moisture', 11, TAG + 120, 'g3')]]);
    p('N6c Gegenrichtung: C mass GESTERN trocken (vom Giessen ueberholt, aber seine Zeile steht nicht darunter — sie ist nicht von heute): kein Satz „… ist von vor dem Giessen“ ohne die Zeile dazu', f.wasser.kern === 'unklar' && !hat(f.wasser, 'von vor dem Giessen') && !hat(f.wasser, '„C“'));
    f = fall('N8', MITTAG, () => [P(), [A(), Cg()], [rKaputt(), rC()], [M('soil_moisture', 8, 30, 'g1'), M('soil_moisture', 30, TAG + 60, 'g3')]]);
    p('N8 Gegenrichtung: OHNE Entwarnung aendert die Sperre nichts — A von heute an einer unlesbaren Untergrenze, C nur von gestern, kein Wert traegt ein „nicht unter“: der Kopfsatz bleibt der zum alten Wert („von heute habe ich keinen Feuchtewert, den ich an einer Regel messen kann.“)', f.wasser.kern === 'alt' && f.wasser.s[0] === 'Das weiss ich nicht: von heute habe ich keinen Feuchtewert, den ich an einer Regel messen kann.');
    // … und beim Licht
    const rL = (o) => R(Object.assign({ geraet_id: 'g1', metric: 'light', threshold: ' ' }, o || {})), PASST = 'Der Lichtwert von heute liegt nicht unter deiner Untergrenze.';
    f = fall('N7', MITTAG, () => [P(), [A(), Bg()], [rL(), rL({ geraet_id: 'g2', threshold: 500 })], [M('light', 5, 30, 'g1'), M('light', 900, 20, 'g2')]]);
    p('N7 Licht: A misst heute 5 lux an einer Untergrenze, die nicht lesbar ist · B misst 900 lux (nicht unter 500): NICHT „Der Lichtwert von heute liegt nicht unter deiner Untergrenze.“, sondern „deine Regel dazu lässt sich nicht prüfen“ — mit beiden Zeilen', f.licht.kern === 'unklar' && f.licht.s[0] === UNKLAR && !hat(f.licht, PASST) && hat(f.licht, 'nicht lesbar (heute 11:30, von Hand, „A“)') && hat(f.licht, 'Licht: 900 lux – nicht unter deiner Untergrenze von 500 lux (heute 11:40, von Hand, „B“).'));
    f = fall('N7b', MITTAG, () => [P(), [A(), Bg()], [rL({ geraet_id: 'g2', threshold: 500 })], [M('light', 5, 30, 'g1'), M('light', 900, 20, 'g2')]]);
    p('N7b Gegenrichtung: an A haengt KEINE Regel — „Der Lichtwert von heute liegt nicht unter deiner Untergrenze.“ bleibt', f.licht.kern === 'passt' && f.licht.s[0] === PASST);
  }
  // ── (Y) R4 · „Zeit spaeter am selben Tag“ am Tagesgang (Hoechstwert, Deckung) und was die Rechnung bei gleicher Zeit liest ──
  f = fall('Y1', MITTAG, () => [P(), [G()], [R({ metric: 'light', threshold: 500 })], [M('light', 5, 10), M('light', 9000, -60), M('light', 5, -120)]]);
  p('Y1 Handmessung, zwei Lichtwerte mit Zeit SPAETER HEUTE (13:00 hell, 14:00 dunkel): kein Urteil, kein Hoechstwert, kein „Der letzte Lichtwert liegt unter“ — die Zeile nennt das Datum und sagt, dass die Zeit nicht stimmen kann', f.licht.kern === 'alt' && !Z_URTEIL.test(f.licht.t) && !Z_URTEIL.test(f.wie.t) && !hat(f.licht, 'Höchster Wert') && !hat(f.wie, 'Höchster Wert') && hat(f.licht, 'Zeit, die nicht stimmen kann (am 22.12.2026 um 14:00)') && !hat(f.licht, 'heute 1'));
  f = fall('Y1b', MITTAG, () => [P(), [S()], [R({ metric: 'light', threshold: 500 })], [M('light', 5, 40), M('light', 5, 25), M('light', 5, -5), M('light', 5, -20)]]);
  p('Y1b Sensor (15 Min), dessen Uhr 20 Minuten vorgeht: kein Urteil und kein Tagesgang aus den Werten mit Zeit nach jetzt', f.licht.kern === 'alt' && !Z_URTEIL.test(f.licht.t) && !Z_URTEIL.test(f.wie.t) && !hat(f.wie, 'Höchster Wert') && hat(f.licht, 'am 22.12.2026 um 12:20'));
  f = fall('Y2', MITTAG, () => [P(), [S({ capabilities: { metrics: [], interval_s: 3600 } })], [R({ metric: 'light', threshold: 500 })], Array.from({ length: 8 }, (_, i) => M('light', 5, 23 * 60 - i * 150)).concat([M('light', 5, -30)])]);
  p('Y2 Sensor (1 h): acht dunkle Werte bis vor fuenfeinhalb Stunden, dann einer mit Zeit in 30 Minuten: kein „In den letzten 24 Stunden lag jeder Lichtwert …“, kein Hoechstwert, kein Urteil', f.licht.kern === 'alt' && !Z_URTEIL.test(f.licht.t) && !Z_URTEIL.test(f.wie.t) && !hat(f.licht, 'Höchster Wert') && !hat(f.wie, 'Höchster Wert'));
  f = fall('Y3', MITTAG, () => [P(), [G()], [R({ metric: 'light', threshold: 500 })], [1, 2, 3, 4, 5, 6, 7].map((i) => M('light', 5, i * 60))]);
  p('Y3 Geraet OHNE Meldeabstand, sieben dunkle Werte ueber sieben Stunden: kein Tagesurteil (ohne Meldeabstand weiss niemand, was dazwischen fehlt)', f.licht.kern === 'einzeln' && !hat(f.licht, 'jeder Lichtwert') && !hat(f.wie, 'Höchster Wert'));
  f = fall('Y3b', MITTAG, () => [P(), [S({ capabilities: { metrics: [], interval_s: '900' } })], [R({ metric: 'light', threshold: 500 })], Array.from({ length: 97 }, (_, i) => M('light', 5, i * 15))]);
  p('Y3b Meldeabstand als TEXT („900“) ist keiner: 97 dunkle Werte tragen kein Tagesurteil', f.licht.kern === 'einzeln' && !hat(f.licht, 'jeder Lichtwert') && !hat(f.wie, 'Höchster Wert'));
  f = fall('Y4', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 10, 30), M('soil_moisture', 55, 30)]]);
  p('Y4 zwei Werte mit DERSELBEN Zeit (10 %, dann 55 % eingetragen): es gilt der zuletzt eingetragene, wie in der Regelpruefung — „Nach deiner Regel nicht“, 55 %', f.wasser.kern === 'nein' && hat(f.wasser, 'Bodenfeuchte: 55 %') && !hat(f.wasser, '10 %'));
  f = fall('Y5', MITTAG, () => [P(), [G({ id: 'g1', name: 'A' }), G({ id: 'g2', name: 'B' })], [R({ geraet_id: 'g2', metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 8, -60, 'g1'), M('soil_moisture', 55, 4 * TAG, 'g2')]]);
  p('Y5 Geraet A (ohne Regel) hat nur einen Wert mit Zeit SPAETER HEUTE · Geraet B einen alten mit Regel: ein Wert nach jetzt ist kein Wert „von heute“ — es bleibt bei „von heute habe ich keinen Feuchtewert.“', f.wasser.kern === 'alt' && hat(f.wasser, 'Das weiss ich nicht: von heute habe ich keinen Feuchtewert.') && !Z_URTEIL.test(f.wasser.t));
  f = fall('Y5b', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', threshold: 20 })], [M('soil_moisture', 10, -60)]]);
  p('Y5b EIN Geraet mit Regel, der einzige Wert traegt eine Zeit spaeter heute: im Stand „Ich habe keinen aktuellen Messwert mit Regel.“ — nicht „…, den ich an einer Regel messen kann“ (von heute bis jetzt ist keiner da)', f.wie.kern === 'alt' && hat(f.wie, 'Ich habe keinen aktuellen Messwert mit Regel. Wie es mir jetzt geht, weiss ich nicht.') && hat(f.wie, 'am 22.12.2026 um 13:00'));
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
  f = fall('C4b', NACHT, () => [P(), [S()], [R({ metric: 'light', threshold: 2000 })], reihe(33, 15, () => 0, 'light')]);
  p('C4b Sensor meldet erst seit ACHT Stunden (33 Werte, lueckenlos, alle dunkel — die Spanne waere lang genug): kein Tagesurteil, die 16 Stunden davor koennen der helle Teil sein', f.licht.kern === 'einzeln' && !hat(f.licht, 'jeder Lichtwert'));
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
  f = fall('C19', MITTAG, () => [P(), [G()], [R({ metric: 'light', threshold: 500 })], [M('light', 5, 10), M('light', 9000, -60), M('light', 5, -120)]]);
  p('C19 zwei Lichtwerte mit Zeit SPAETER AM SELBEN TAG (13:00: 9000 lux · 14:00: 5 lux, gefragt 12:00): kein Urteil zum Licht und kein „Höchster Wert: 9000 lux“ aus einer Zeit, die noch nicht war', f.licht.kern === 'alt' && !hat(f.licht, 'Höchster Wert') && !Z_URTEIL.test(f.licht.t + f.wie.t) && hat(f.wie, 'nicht stimmen kann'));
  f = fall('C20', MITTAG, () => [P(), [S({ capabilities: { metrics: [], interval_s: 3600 } })], [R({ metric: 'light', threshold: 500 })], Array.from({ length: 8 }, (_, i) => M('light', 5, 23 * 60 - i * 150)).concat([M('light', 5, -30)])]);
  p('C20 Sensor (1 h): acht dunkle Werte bis vor 5,5 Stunden, der letzte traegt eine Zeit 30 Min in der ZUKUNFT: kein Tagesurteil („jeder Lichtwert“) und kein Urteil aus dem Zukunftswert', f.licht.kern === 'alt' && !hat(f.licht, 'jeder Lichtwert') && !Z_URTEIL.test(f.licht.t));
  {
    // R1 · ZWEI Lichtgeraete an einer Pflanze: „In den letzten 24 Stunden lag JEDER Lichtwert …“ spricht fuer alle — gezaehlt wird ueber alle.
    // g1 = Sensor (15 Min), lueckenlos dunkel (97 Werte, 5 lux, Untergrenze 500); g2 = „Fenster“, von Hand.
    const dunkelReihe = () => Array.from({ length: 97 }, (_, i) => M('light', 5, i * 15, 'g1'));
    const F = (o) => G(Object.assign({ id: 'g2', name: 'Fenster' }, o || {})), r1 = () => R({ geraet_id: 'g1', metric: 'light', threshold: 500 }), r2 = () => R({ geraet_id: 'g2', metric: 'light', threshold: 500 });
    const zwei = (regeln2, werte2) => () => [P(), [S({ id: 'g1' }), F()], [r1()].concat(regeln2), dunkelReihe().concat(werte2)];
    f = fall('C21', MITTAG, zwei([r2()], [M('light', 9000, 120, 'g2'), M('light', 5, 10, 'g2')]));
    p('C21 das zweite Geraet mass heute 9000 lux (10:00) und zuletzt 5 lux: NICHT „jeder Lichtwert unter deiner Untergrenze“, sondern kein Urteil ueber den Tag — je Befund seine Zeile und direkt darunter SEIN Tagesgang (97 Messwerte bzw. „Höchster Wert: 9000 lux“)', f.licht.kern === 'tag_gemischt' && !hat(f.licht, 'jeder Lichtwert') && hat(f.licht, '2 Lichtwerte von heute liegen unter deiner Untergrenze. Ein Urteil über den ganzen Tag lese ich daraus nicht ab.') && f.licht.s.findIndex((x) => x.indexOf('97 Messwerte), deine Untergrenze: 500 lux.') >= 0) === f.licht.s.findIndex((x) => x.indexOf('Gerät „Balkon Süd“') >= 0) + 1 && f.licht.s.indexOf('Höchster Wert: 9000 lux (heute 10:00).') === f.licht.s.findIndex((x) => x.indexOf('„Fenster“') >= 0) + 1);
    f = fall('C21b', MITTAG, zwei([], [M('light', 3, 30, 'g2')]));
    p('C21b das zweite Geraet hat KEINE Regel (3 lux heute): an keiner Untergrenze messbar, also kein „jeder Lichtwert unter deiner Untergrenze“ — Einzahl „Ein Lichtwert von heute …“, und sein Wert steht darunter', f.licht.kern === 'tag_gemischt' && !hat(f.licht, 'jeder Lichtwert') && hat(f.licht, 'Ein Lichtwert von heute liegt unter deiner Untergrenze. Ein Urteil über den ganzen Tag lese ich daraus nicht ab.') && hat(f.licht, 'Licht: 3 lux – dazu hast du keine Regel gesetzt (heute 11:30, von Hand, „Fenster“).'));
    f = fall('C21c', MITTAG, zwei([r2()], [M('light', 5, -360, 'g2')]));
    p('C21c das zweite Geraet traegt eine Zeit, die nicht stimmen kann (heute 18:00): wann es gemessen hat, ist offen — kein „jeder Lichtwert“, der Satz zur Zeit und seine Zeile stehen darunter', f.licht.kern === 'tag_gemischt' && !hat(f.licht, 'jeder Lichtwert') && hat(f.licht, 'nicht stimmen kann (am 22.12.2026 um 18:00)') && hat(f.licht, 'von Hand, „Fenster“'));
    f = fall('C21d', MITTAG, zwei([r2()], [M('light', 500, 180, 'g2')]));
    p('C21d das zweite Geraet mass GENAU die Untergrenze (500 lux): das lag nicht darunter — kein „jeder Lichtwert“', f.licht.kern === 'tag_gemischt' && !hat(f.licht, 'jeder Lichtwert') && hat(f.licht, 'Licht: 500 lux – nicht unter deiner Untergrenze von 500 lux (heute 09:00, von Hand, „Fenster“).'));
    p('C21d2 … und seine Zeile steht genau EINMAL da (sie gehoert zu dem, was die Rolle heute sonst gemessen hat — nicht noch einmal zu dem, was dem Tagesurteil entgegensteht)', f.licht.s.filter((x) => x.indexOf('„Fenster“') >= 0).length === 1);
    f = fall('C21e', MITTAG, zwei([r2()], [M('light', 5, 30, 'g2')]));
    p('C21e Gegenrichtung: auch das zweite Geraet mass nur darunter (5 lux): das Tagesurteil BLEIBT („jeder Lichtwert unter deiner Untergrenze“), und sein Wert steht darunter', f.licht.kern === 'tag_dunkel' && hat(f.licht, 'In den letzten 24 Stunden lag jeder Lichtwert unter deiner Untergrenze.') && hat(f.licht, 'von Hand, „Fenster“'));
    f = fall('C21f', MITTAG, () => [P(), [S({ id: 'g1' }), F(), G({ id: 'g3', name: 'Regal' })], [r1(), r2(), R({ geraet_id: 'g3', metric: 'light', threshold: 500 })], dunkelReihe().concat([M('light', 5, 30, 'g2'), M('light', 9000, 120, 'g3'), M('light', 5, 10, 'g3')])]);
    p('C21f DREI Geraete (lueckenlos dunkel · ein einzelner dunkler Wert · tagsueber hell): „3 Lichtwerte von heute …“, und der Satz zum einzelnen Lichtwert steht da', f.licht.kern === 'tag_gemischt' && hat(f.licht, '3 Lichtwerte von heute liegen unter deiner Untergrenze.') && hat(f.licht, 'Ein einzelner Lichtwert sagt nicht, ob mir über den Tag Licht fehlt.') && hat(f.licht, 'Höchster Wert: 9000 lux'));
    f = fall('C21g', MITTAG, () => [P(), [S({ id: 'g1' })], [r1(), R({ geraet_id: 'g1', metric: 'light', threshold: 2000 })], Array.from({ length: 97 }, (_, i) => M('light', (i >= 40 && i <= 60) ? 1000 : 5, i * 15, 'g1'))]);
    p('C21g EIN Geraet, ZWEI Untergrenzen (500 und 2000), Tageshoch 1000 lux: unter der einen lag nicht jeder Wert — kein „jeder Lichtwert unter deiner Untergrenze“; und es ist EIN Lichtwert, nicht zwei', f.licht.kern === 'tag_gemischt' && !hat(f.licht, 'jeder Lichtwert') && hat(f.licht, 'Ein Lichtwert von heute liegt unter deiner Untergrenze.') && hat(f.licht, 'Höchster Wert: 1000 lux'));
    f = fall('C21h', MITTAG, zwei([r2()], [M('light', 9000, 22 * 60, 'g2')]));
    p('C21h das zweite Geraet mass GESTERN um 14:00 (vor 22 Stunden) 9000 lux und seither nichts: das liegt in den letzten 24 Stunden — kein „jeder Lichtwert“, die datierte Zeile steht darunter', f.licht.kern === 'tag_gemischt' && !hat(f.licht, 'jeder Lichtwert') && hat(f.licht, 'Licht: 9000 lux – nicht unter deiner Untergrenze von 500 lux (gestern 14:00, von Hand, „Fenster“).'));
    f = fall('C21i', MITTAG, zwei([R({ geraet_id: 'g2', metric: 'light', threshold: 'viel' })], [M('light', 9000, 30, 'g2')]));
    p('C21i am zweiten Geraet haengt eine Untergrenze, die NICHT LESBAR ist („viel“), und es mass heute 9000 lux: an keiner lesbaren Untergrenze messbar — kein „jeder Lichtwert unter deiner Untergrenze“, und seine Zeile „nicht lesbar“ steht darunter', f.licht.kern === 'tag_gemischt' && !hat(f.licht, 'jeder Lichtwert') && hat(f.licht, 'nicht lesbar (heute 11:30, von Hand, „Fenster“)'));
    f = fall('C21j', MITTAG, zwei([R({ geraet_id: 'g2', metric: 'light', threshold: [2000] })], [M('light', 5, 30, 'g2')]));
    p('C21j dasselbe mit einer Grenze als LISTE ([2000]) und einem dunklen Wert (5 lux): Number() laese daraus 2000 und „darunter“ — die Grenze ist keine, also kein „jeder Lichtwert unter deiner Untergrenze“', f.licht.kern === 'tag_gemischt' && !hat(f.licht, 'jeder Lichtwert') && hat(f.licht, '„Fenster“'));
    f = fall('C21k', MITTAG, zwei([R({ geraet_id: 'g2', metric: 'light', op: 'above', threshold: 50000 })], [M('light', 5, 30, 'g2')]));
    p('C21k am zweiten Geraet haengt NUR eine Obergrenze (50000 lux), es mass heute 5 lux: eine Obergrenze ist keine Untergrenze — kein „jeder Lichtwert unter deiner Untergrenze“', f.licht.kern === 'tag_gemischt' && !hat(f.licht, 'jeder Lichtwert') && hat(f.licht, 'nicht über deiner Obergrenze von 50000 lux (heute 11:30, von Hand, „Fenster“)'));
    f = fall('C21m', MITTAG, () => [P(), [S({ id: 'g1' }), F(), G({ id: 'g3', name: 'Regal' })], [r1(), r2(), R({ geraet_id: 'g3', metric: 'light', threshold: 500 })], dunkelReihe().concat([M('light', 9000, 120, 'g2'), M('light', 5, 10, 'g2'), M('light', 5, 3 * TAG, 'g3')])]);
    p('C21m ein DRITTES Geraet hat nur einen drei Tage alten Lichtwert: er steht dem Urteil ueber die letzten 24 Stunden nicht entgegen und steht in dieser Antwort nicht da (benannte Grenze: einen alten Wert nennt der Stand, nicht die Schnellfrage) — im Stand steht er', f.licht.kern === 'tag_gemischt' && !hat(f.licht, '„Regal“') && hat(f.wie, '„Regal“'));
    // P2 (vierte Gegenpruefung) · dieselben Gegenzeilen unter „einzeln“: seit Q5 kippt eine Reihe mit einem brauchbaren Wert OHNE Zahl
    // von tag_gemischt auf einzeln — die Zeilen der anderen Geraete (verloren, von Hand mit falscher Zeit, ohne Regel) fielen dabei weg.
    const EINZELN = 'Der letzte Lichtwert liegt unter deiner Untergrenze. Ob mir über den Tag Licht fehlt, sagt er nicht.';
    const dunkelMit = (kw) => Array.from({ length: 97 }, (_, i) => M('light', i === 40 ? kw : 5, i * 15, 'g1'));
    const Flur = () => S({ id: 'g3', name: 'Flur', status: 'lost' }), RegalH = () => G({ id: 'g4', name: 'Regal' });
    const c22 = ['600', NaN, null, Infinity].map((kw, i) => fall('C22/' + i, MITTAG, () => [P(), [S({ id: 'g1' }), F(), Flur(), RegalH()], [r1(), R({ geraet_id: 'g3', metric: 'light', threshold: 500 })], dunkelMit(kw).concat([M('light', 9000, 21 * 60, 'g2'), M('light', 5, 60, 'g3'), M('light', 5, -118, 'g4')])]));
    p('C22 der Sensor lueckenlos dunkel bis auf EINEN brauchbaren Wert ohne Zahl (Kopfsatz „Der letzte Lichtwert … sagt er nicht“) · „Fenster“ ohne Regel mass gestern 15:00 hell · „Flur“ ist verloren und mass heute 11:00 · „Regal“ traegt die Zeit 13:58 (gefragt 12:00): unter dem Kopfsatz stehen die Zeilen der drei anderen Geraete, mit dem Satz zum verlorenen Geraet und dem zur Zeit, die nicht stimmen kann — und weiter kein „jeder Lichtwert“, kein Tagesgang',
      c22.every((o) => o.licht.kern === 'einzeln' && o.licht.s[0] === EINZELN && !hat(o.licht, 'jeder Lichtwert') && !hat(o.licht, 'Höchster Wert') && !hat(o.licht, 'Ein Urteil über den ganzen Tag')
        && hat(o.licht, 'Licht: 9000 lux – dazu hast du keine Regel gesetzt (gestern 15:00, von Hand, „Fenster“).') && hat(o.licht, 'Gerät „Flur“ gilt als nicht erreichbar. Was es zuletzt gemessen hat, sagt nichts über jetzt.') && hat(o.licht, 'Licht: 5 lux – unter deiner Untergrenze von 500 lux (heute 11:00, Gerät „Flur“).')
        && hat(o.licht, 'Ein Messwert trägt eine Zeit, die nicht stimmen kann (am 22.12.2026 um 13:58). Für jetzt lese ich daraus nichts ab.') && hat(o.licht, 'Licht: 5 lux – dazu hast du keine Regel gesetzt (am 22.12.2026 um 13:58, von Hand, „Regal“).')));
    const Topf = () => G({ id: 'g1', name: 'Topf' });
    f = fall('C22b', MITTAG, () => [P(), [Topf(), F()], [r1()], [M('light', 5, 10, 'g1'), M('light', 9000, 21 * 60, 'g2')]]);
    p('C22b auch ohne kaputten Wert: EIN dunkler Handwert von heute (Kopfsatz „… sagt er nicht“), „Fenster“ mass gestern 15:00 hell — seine datierte Zeile steht darunter', f.licht.kern === 'einzeln' && f.licht.s[0] === EINZELN && hat(f.licht, 'Licht: 9000 lux – dazu hast du keine Regel gesetzt (gestern 15:00, von Hand, „Fenster“).'));
    f = fall('C22c', MITTAG, () => [P(), [Topf(), F()], [r1()], [M('light', 5, 10, 'g1'), M('light', 9000, 30 * 60, 'g2')]]);
    p('C22c Gegenrichtung: der helle Wert am Fenster ist 30 STUNDEN alt — er sagt nichts ueber die letzten 24 Stunden und steht in dieser Antwort nicht da (wie unter dem gemischten Kopfsatz, Fall C21m); im Stand steht er', f.licht.kern === 'einzeln' && f.licht.s.length === 2 && !hat(f.licht, '„Fenster“') && hat(f.wie, '„Fenster“'));
    f = fall('C22d', MITTAG, () => [P(), [Topf(), F()], [r1()], [M('light', 900, 10, 'g1'), M('light', 9000, 21 * 60, 'g2')]]);
    p('C22d Gegenrichtung: unter einem Kopfsatz MIT Urteil („Der Lichtwert von heute liegt nicht unter deiner Untergrenze.“) steht der alte Wert des zweiten Geraets weiter NICHT (benannte Grenze: ihn nennt der Stand)', f.licht.kern === 'passt' && !hat(f.licht, '„Fenster“') && hat(f.wie, '„Fenster“'));
    f = fall('C22e', MITTAG, () => [P(), [Topf(), F()], [r1()], [M('light', 5000, 300, 'g1'), M('light', 5, 10, 'g1'), M('light', 9000, 21 * 60, 'g2')]]);
    p('C22e Gegenrichtung: ebenso unter „Der letzte Lichtwert … wurde aber mehr gemessen.“', f.licht.kern === 'letzter_dunkler' && !hat(f.licht, '„Fenster“') && hat(f.wie, '„Fenster“'));
  }
  f = fall('C5', MITTAG, () => [P(), [G()], [R({ metric: 'light', op: 'above', threshold: 50000 })], [M('light', 0, 5)]]);
  p('C5 nur Licht-Obergrenze erfuellt bei 0 lux: nie „nicht unter deiner Untergrenze“', f.licht.kern === 'nur_oben' && !hat(f.licht, 'nicht unter deiner Untergrenze'));
  f = fall('C5b', MITTAG, () => [P(), [G()], [R({ metric: 'soil_moisture', op: 'above', threshold: 80 })], [M('soil_moisture', 5, 5)]]);
  p('C5b nur Feuchte-Obergrenze erfuellt bei 5 %: nie „Nach deiner Regel nicht“', f.wasser.kern === 'nur_oben' && !hat(f.wasser, 'Nach deiner Regel'));
  f = fall('C6', MITTAG, () => [P({ diary: [{ ts: vor(60), action: 'water' }] }), [S()], [R({ metric: 'soil_moisture', op: 'above', threshold: 60 })], [M('soil_moisture', 40, 90), M('soil_moisture', 70, 30), M('soil_moisture', 70, 5)]]);
  p('C6 Obergrenze nach dem Giessen: „Seit dem Giessen …“ mit Giesszeit', f.wasser.kern === 'nein_nass' && hat(f.wasser, 'Seit dem Giessen lag jeder Messwert darüber (gegossen: heute 11:00)') && hat(f.wie, 'Seit dem Giessen'));
  f = fall('C6b', MITTAG, () => [P({ diary: [{ ts: vor(60), action: 'water' }] }), [S()], [R({ metric: 'soil_moisture', op: 'above', threshold: 60 })], [M('soil_moisture', 40, 90), M('soil_moisture', 70, 30), M('soil_moisture', -5, 20, 'g1', 1), M('soil_moisture', 70, 5)]]);
  p('C6b seit dem Giessen ein UNPLAUSIBLER Wert dazwischen (−5 %, quality 1): er zaehlt nicht — „Seit dem Giessen lag jeder Messwert darüber“ steht da', f.wasser.kern === 'nein_nass' && hat(f.wasser, 'Seit dem Giessen lag jeder Messwert darüber (gegossen: heute 11:00)'));
  {
    // R1 · „Seit dem Giessen lag JEDER Messwert darüber“ zaehlt jedes Geraet der Pflanze mit dieser Messgroesse
    const K = (o) => G(Object.assign({ id: 'g2', name: 'Kübel' }, o || {})), oben = (gid) => R({ geraet_id: gid, metric: 'soil_moisture', op: 'above', threshold: 60 }), giess = () => P({ diary: [{ ts: vor(60), action: 'water' }] });
    const seit = (o) => o.wasser.s.filter((x) => x.indexOf('Seit dem Giessen') >= 0).length;
    f = fall('C6d', MITTAG, () => [giess(), [G(), K()], [oben('g1'), oben('g2')], [M('soil_moisture', 70, 90), M('soil_moisture', 75, 30, 'g2')]]);
    p('C6d zwei Geraete ueber der Obergrenze, eines VOR dem Giessen gemessen, eines danach: der Satz „Seit dem Giessen …“ steht EINMAL da (am Wert danach), nicht auch am Wert von davor', f.wasser.kern === 'nein_nass' && seit(f) === 1);
    f = fall('C6e', MITTAG, () => [giess(), [G(), K()], [oben('g1'), oben('g2')], [M('soil_moisture', 70, 30), M('soil_moisture', 50, 20, 'g2')]]);
    p('C6e seit dem Giessen mass das ZWEITE Geraet 50 % (nicht ueber der Grenze): kein „Seit dem Giessen lag jeder Messwert darüber“', f.wasser.kern === 'nein_nass' && seit(f) === 0 && hat(f.wasser, 'Bodenfeuchte: 50 %'));
    f = fall('C6f', MITTAG, () => [giess(), [G(), K()], [oben('g1')], [M('soil_moisture', 70, 30), { geraet_id: 'g2', metric: 'soil_moisture', wert: 50, ts: 'kaputt', quality: 2 }]]);
    p('C6f das zweite Geraet hat einen Wert OHNE lesbare Zeit (50 %): er koennte von nach dem Giessen sein — kein „jeder Messwert“', f.wasser.kern === 'nein_nass' && seit(f) === 0);
  }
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
    // R5 · die Mindestzahl misst die ZAHL der Werte, die Spanne ihre VERTEILUNG
    f = fall('C18', MITTAG, lage([um('22T06:00'), um('22T06:01'), um('22T06:02')]));
    p('C18 drei Werte in zwei Minuten (06:00 · 06:01 · 06:02) bei 6 h Meldeabstand: kein Tagesurteil („jeder Lichtwert“, „3 Messwerte“) — sondern „sagt er nicht“', f.licht.kern === 'einzeln' && !hat(f.licht, 'jeder Lichtwert') && !hat(f.licht, 'Messwerte)') && hat(f.wie, 'Ein einzelner Lichtwert sagt nicht') && !hat(f.wie, 'Höchster Wert'));
    f = fall('C18b', MITTAG, lage([um('22T00:00'), um('22T03:00', 9), um('22T06:00')]));
    p('C18b drei Werte ueber GENAU sechs Stunden (00:00 · 03:00 · 06:00): das Tagesurteil steht da, mit Hoechstwert und „3 Messwerte“', f.licht.kern === 'tag_dunkel' && hat(f.licht, 'Höchster Wert: 9 lux (heute 03:00, 3 Messwerte), deine Untergrenze: 500 lux.'));
    f = fall('C18c', MITTAG, lage([um('21T14:00'), um('21T22:00', 9), um('22T06:00')]));
    p('C18c Gegenrichtung: drei Werte ueber den Tag verteilt (14:00 · 22:00 · 06:00) tragen das Urteil weiter', f.licht.kern === 'tag_dunkel' && hat(f.licht, 'In den letzten 24 Stunden lag jeder Lichtwert unter deiner Untergrenze.') && hat(f.licht, '3 Messwerte'));
    f = fall('C18d', MITTAG, lage([um('22T00:01'), um('22T03:00', 9), um('22T06:00')]));
    p('C18d eine Minute weniger als sechs Stunden (00:01 · 03:00 · 06:00): noch kein Tagesurteil', f.licht.kern === 'einzeln' && !hat(f.licht, 'jeder Lichtwert'));
    // Die Einzahl: nur erreichbar, wenn die Mindestzahl auf 1 gestellt wird (und seit R5 die Spanne auf 0: ein einzelner Wert
    // hat keine) — dann steht „ein Messwert“ da, nie „1 Messwerte“.
    f = fall('C17d', MITTAG, lage([um('22T06:00')]), proto.replace('var GS_STIMME_TAG_WERTE_MIN = 3;', 'var GS_STIMME_TAG_WERTE_MIN = 1;').replace('var GS_STIMME_TAG_SPANNE_MS = 6 * 3600 * 1000;', 'var GS_STIMME_TAG_SPANNE_MS = 0;'));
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
    let ok = false, okKein = false, okDatiert = false, okNacht = false, okRoh = false, okGiessen = false, okGestern = false, okNichtGezeigt = false;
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
      // R6 (s3.js K1): ein DATIERTER brauchbarer Wert (15.12., steht im Text) und jeden Tag ein unbrauchbarer, dessen Zeile NICHT
      // dasteht: der Text nennt keine relative Zeit, also bleibt es ueber drei Tage bei EINER Blase.
      const vh = [], alt15 = mess('15'), roh7 = (tag) => ({ geraet_id: 'g1', metric: 'soil_moisture', wert: 140, ts: new Date('2026-12-' + tag + 'T07:00:00+01:00').toISOString(), quality: 1 });
      const h1 = stand(vh, T1, pl, [G()], reg, [alt15, roh7('21')]), h2 = stand(vh, T2, pl, [G()], reg, [alt15, roh7('21'), roh7('22')]), h3 = stand(vh, T3, pl, [G()], reg, [alt15, roh7('21'), roh7('22'), roh7('23')]);
      okNichtGezeigt = !!h1.e && h2.e === null && h3.e === null && vh.length === 1 && h1.a.relativ === false && h2.a.relativ === false && /am 15\.12\.2026 um 08:00/.test(vh[0].text) && !/heute|gestern/.test(vh[0].text);
    } catch (e) { ok = false; }
    p('S2h ein datierter Wert im Text, dazu taeglich ein unbrauchbarer Wert, dessen Zeile NICHT dasteht: an drei Tagen EINE Blase (relativ ist, was die Antwort ausgibt — nicht, was in den Befunden liegt)', okNichtGezeigt);
    p('S2 zweiter Tag, gleiches Messbild (Handmessung 08:00, 10 %, an zwei Tagen): der Text ist derselbe, aber an Tag 2 steht EIN NEUER Stand von heute da — am selben Tag keiner', ok);
    p('S2b ein Stand ohne Zeitangabe („kein Sensor“) wiederholt sich am naechsten Tag nicht', okKein);
    p('S2c ein Stand mit DATIERTEM Wert (drei Tage alt, „am 19.12.2026“) wiederholt sich am naechsten Tag nicht', okDatiert);
    p('S2e dasselbe fuer einen nur UNPLAUSIBLEN Wert („ausserhalb des Messbereichs … heute 08:00“ an zwei Tagen): ein neuer Stand', okRoh);
    p('S2f dasselbe fuer das GIESSEN (alter Wert, an zwei Tagen um 09:00 gegossen: „gegossen: heute 09:00“): ein neuer Stand', okGiessen);
    p('S2g dasselbe fuer „gestern 08:00“ (der Wert des Vortags kam nachtraeglich an): ein neuer Stand', okGestern);
    p('S2d der Tag ist der Kalendertag in ORTSZEIT (23:50 → 00:10 in Europe/Zurich ist ein anderer Tag, in UTC derselbe)', okNacht);
  }
  // Q3 · „relativ“ und der Zeilen-Deckel: vier Messwerte OHNE Regel an einem Handgeraet, drei vom 19.12. und ein Lichtwert von heute.
  // Der Stand zeigt drei Zeilen (GS_STIMME_ZEILEN_MAX) und zaehlt den vierten nur — die Zeit von heute steht NICHT im Text.
  f = fall('E9c', MITTAG, () => [P(), [G()], [], [M('air_temp', 20, 4400), M('air_humidity', 50, 4390), M('soil_temp', 15, 4380), M('light', 300, 60)]]);
  p('E9c der Wert von heute faellt unter den Zeilen-Deckel („Dazu kommt ein weiterer Messwert.“): der Text nennt kein „heute“, also ist die Antwort NICHT relativ — sonst kaeme sie am naechsten Tag wortgleich noch einmal', f.wie.kern === 'ohne_regel' && hat(f.wie, 'Dazu kommt ein weiterer Messwert.') && !/heute|gestern/.test(f.wie.t) && f.wie.rel === false && hat(f.wie, 'am 19.12.2026'));
  // ── (Z) Zufallswelten mit festem Startwert: die Schutzziele als Invarianten (im Kleinen) ──
  // Z1 = Schutzziel 1: kein Urteil ohne einen Wert, der eines tragen darf (zFaehig, unabhaengig gerechnet).
  // Z2 = Schutzziel 2: „jeder Lichtwert“ und „von heute habe ich keinen Feuchtewert/Lichtwert.“ nur, wenn es ueber ALLE Geraete stimmt —
  //      und (Q1) „ich habe keinen aktuellen Feuchtewert/Lichtwert.“ / „Ich habe keinen aktuellen Messwert mit Regel.“ nur, wenn kein
  //      Geraet, das weder verloren noch pausiert ist, heute einen Wert hat, der juenger ist als drei seiner Meldeabstaende.
  // Z3 = Schutzziel 3: kein Befehl, kein „gerade“, kein „im Moment“ — und nichts Kaputtes im Satz.
  // Z4: keine Antwort nennt „heute HH:MM“ fuer eine Zeit, die mehr als die Toleranz nach jetzt liegt.
  {
    const gemerkt = Z.GESAGT; Z.GESAGT = null;   // was nur eine Zufallswelt sagt, zaehlt in Teil 2 NICHT als „in einem Fall gesagt“
    const rnd = zufall(4711), bruch = { z0: [], z1: [], z2: [], z3: [], z4: [] }, merk = (k, i, fr, o, w) => { if (bruch[k].length < 3) bruch[k].push('Welt ' + i + ' · ' + fr + (o ? ' [' + o.kern + '] ' + o.t.slice(0, 300) + ' :: ' + JSON.stringify({ ger: w[1], reg: w[2], wer: w[3].slice(0, 12), diary: w[0].diary }).slice(0, 900) : '')); else bruch[k].push(''); };
    for (let i = 0; i < (nz || 300); i++) {
      const J = Z_JETZTE[Math.floor(rnd() * Z_JETZTE.length)], w = zufallsWelt(rnd, J);
      let o; try { o = weltFall(proto, J, () => w); } catch (e) { merk('z0', i, 'WIRFT ' + e.message, null, w); continue; }
      const fa = zFaehig(J, w[1], w[2], w[3]), d = new Date(J + Z_TOLERANZ), spaetest = d.getHours() * 60 + d.getMinutes();
      const umstellung = new Date(J - 4 * 3600000).getTimezoneOffset() !== new Date(J).getTimezoneOffset();
      ['wie', 'wasser', 'licht'].forEach((fr) => {
        const t = o[fr].t;
        if (Z_URTEIL.test(t) && !fa.some((x) => !Z_ROLLE[fr] || x.m === Z_ROLLE[fr])) merk('z1', i, fr, o[fr], w);
        if (/lag jeder Lichtwert unter deiner Untergrenze/.test(t) && zLichtGegen(J, w[2], w[3])) merk('z2', i, fr + ' (jeder Lichtwert)', o[fr], w);
        if (/von heute habe ich keinen Feuchtewert\./.test(t) && zHeuteDa(J, w[3], 'soil_moisture')) merk('z2', i, fr + ' (keinen Feuchtewert)', o[fr], w);
        if (/von heute habe ich keinen Lichtwert\./.test(t) && zHeuteDa(J, w[3], 'light')) merk('z2', i, fr + ' (keinen Lichtwert)', o[fr], w);
        if (/ich habe keinen aktuellen Feuchtewert\./.test(t) && zAktuellDa(J, w[1], w[2], w[3], 'soil_moisture')) merk('z2', i, fr + ' (keinen aktuellen Feuchtewert)', o[fr], w);
        if (/ich habe keinen aktuellen Lichtwert\./.test(t) && zAktuellDa(J, w[1], w[2], w[3], 'light')) merk('z2', i, fr + ' (keinen aktuellen Lichtwert)', o[fr], w);
        if (/Ich habe keinen aktuellen Messwert mit Regel\./.test(t) && zAktuellDa(J, w[1], w[2], w[3], null)) merk('z2', i, fr + ' (keinen aktuellen Messwert mit Regel)', o[fr], w);
        if (/\bBitte\b|giess mich|[Ss]tell mich|\b[Gg]erade\b|[Ii]m Moment|undefined|NaN|\[object|\bnull\b/.test(t)) merk('z3', i, fr, o[fr], w);
        const re = /\(heute (\d\d):(\d\d)/g; let m;
        // (nicht in der Nacht einer Zeitumstellung: dort kommt dieselbe Uhrzeit zweimal vor bzw. gar nicht, und eine Uhrzeit sagt nicht, was frueher war)
        while ((m = re.exec(t))) if (!umstellung && zTag(J + Z_TOLERANZ) === zTag(J) && Number(m[1]) * 60 + Number(m[2]) > spaetest) { merk('z4', i, fr, o[fr], w); break; }
      });
    }
    Z.GESAGT = gemerkt;
    if (zeig || process.argv[2] === 'zufall') Object.keys(bruch).forEach((k) => bruch[k].filter(Boolean).forEach((x) => console.log('   ' + k + ' · ' + x)));
    p('Z0 Zufallswelten (fester Startwert): keine Antwort wirft', !bruch.z0.length);
    p('Z1 Zufallswelten: KEIN Urteil („Nach deiner Regel …“, „… im Rahmen“, „von heute liegt …“, „jeder Lichtwert …“) ohne einen Wert von heute, dessen Zeit nicht nach jetzt liegt, an einem Geraet, das meldet (Schutzziel 1)', !bruch.z1.length);
    p('Z2 Zufallswelten: „jeder Lichtwert“, „von heute habe ich keinen Feuchtewert/Lichtwert.“, „ich habe keinen aktuellen Feuchtewert/Lichtwert.“ und „Ich habe keinen aktuellen Messwert mit Regel.“ stehen nur da, wenn es ueber ALLE Geraete der Pflanze stimmt — unabhaengig nachgezaehlt (Schutzziel 2)', !bruch.z2.length);
    p('Z3 Zufallswelten: kein Befehl, kein „gerade“, kein „im Moment“, kein „NaN“ / „undefined“ / „null“ (Schutzziel 3)', !bruch.z3.length);
    p('Z4 Zufallswelten: keine Messzeile sagt „heute HH:MM“ fuer eine Zeit, die noch nicht war', !bruch.z4.length);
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
  {
    const antw = [].concat(...alle.filter((o) => !o.wirft).map((o) => [o.wie, o.wasser, o.licht]));
    p('E9 „relativ“ sagt jede Antwort genau dann, wenn ihr Text eine Zeit mit „heute“ oder „gestern“ nennt (' + antw.filter((a) => a.rel).length + ' von ' + antw.length + ' Antworten) — in JEDEM Fall, auch wenn die Frage davor eine nannte', antw.length > 300 && antw.every((a) => a.rel === /(heute|gestern)(?: \d\d:\d\d|, \d)/.test(a.t)));
    // Zwei benannte Ausnahmen: der Pflegeplan („Giessen steht heute …“ — er hat keinen Messzeitpunkt) und die VERNEINUNG
    // („von heute habe ich keinen …“ — sie bleibt wahr, bis ein neuer Wert kommt, und der aendert den Text: S2c).
    p('E9b ein Urteil ueber „heute“ („Von heute liegt …“, „Der Feuchtewert von heute …“) steht in keiner Antwort, die nicht auch eine Zeit von heute oder gestern nennt', antw.every((a) => a.rel || !/heute|gestern/i.test(a.t.replace(/Giessen steht heute [^|]*/g, '').replace(/[Vv]on heute habe ich keinen [^|]*/g, ''))));
  }
  p('E8 kein „undefined“, „null“, „NaN“, „[object“ in irgendeinem Satz', !alleSaetze.some((s) => /undefined|\bnull\b|NaN|\[object/.test(s)));
  return { n, rot: rotL, lit };
}

Z.GESAGT = new Set();
const Z_WELTEN = 4000;   // die Basis faehrt alle; jede Mutation die ersten 300 derselben Folge
const basis = lauf(PROTO, ZEIG, Z_WELTEN);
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
  ['T2 misst am Geraete-Stempel statt am Wert', "var iv = _gsStimmeIntervall(g), alt = Date.now() - _gsStimmeMs(ts);", "var iv = _gsStimmeIntervall(g), alt = Date.now() - _gsStimmeMs((g && g.last_seen_at) || ts);", ['A4', 'A5b', 'A5c/d']],
  ['T2 mit anderer Grenze als die Stale-Regel (2 statt 3)', "var GS_STIMME_STILL_INTERVALLE = 3;", "var GS_STIMME_STILL_INTERVALLE = 2;", ['A5c/d', 'A5e']],
  ['stilles Geraet ohne Wert und Regel wird verschwiegen', "if (isFinite(a) && a > GS_STIMME_STILL_INTERVALLE * iv * 1000) zl = 'still';", "", ['A12']],
  ['verlorenes Geraet ohne Wert und Regel wird verschwiegen', "if (g.status === 'lost') zl = 'verloren'; else if (g.status === 'paused') zl = 'pausiert';", "if (g.status === 'paused') zl = 'pausiert';", ['A12b/c']],
  ['pausiertes Geraet ohne Wert und Regel wird verschwiegen', "if (g.status === 'lost') zl = 'verloren'; else if (g.status === 'paused') zl = 'pausiert';", "if (g.status === 'lost') zl = 'verloren';", ['A12b/c']],
  ['stilles gekoppeltes Geraet ohne Wert: der Sensor ist schuld, auch wenn nie abgeholt wurde', "abrufAlt: zl === 'still' && !_gsStimmeAbgeholt(g, fehlAm) });", "abrufAlt: false });", ['A12d']],
  ['lost zaehlt nicht mehr', "if (g && g.status === 'lost') return 'verloren';", "", ['A6', 'A6b']],
  ['paused zaehlt nicht mehr', "if (g && g.status === 'paused') return 'pausiert';", "", ['A7']],
  ['Zukunft/unlesbare Zeit traegt ein Urteil', "if (stufe === 'ohne' || stufe === 'zukunft') return 'uhr';", "", ['A8']],
  ['„gestern“ wird nicht mehr erkannt', "return tag === g ? 'gestern' : 'frueher';", "return 'frueher';", ['A3']],
  ['nur der Tag bekannt: eine erfundene Uhrzeit', "if (giessen && _gsNurDatum(ts) && st !== 'heute')", "if (false)", ['A9k', 'A9l']],
  ['ein Messwert um 12:00 UTC verliert seine Uhrzeit', "if (giessen && _gsNurDatum(ts) && st !== 'heute')", "if (_gsNurDatum(ts) && st !== 'heute')", ['A9m']],
  ['Mitternacht hat keine Uhrzeit', "var z = _gsKalZeit(ts) || '00:00';", "var z = _gsKalZeit(ts);", ['A3c']],
  ['T4: Giessen nach der Messung zaehlt nicht', "if (b.rolle === 'wasser' && gegossen && gegossen > tw &&", "if (false && gegossen > tw &&", ['A9']],
  ['T4: Giessen ueberholt AUCH „nicht unter der Untergrenze“', "((b.op === 'below' && (b.art === 'aussen' || b.art === 'wartet')) || (b.op === 'above' && b.art === 'innen'))) b.gegossen", "true) b.gegossen", ['A10']],
  ['T4 ueberholt eine WARTENDE Regel nicht mehr', "(b.op === 'below' && (b.art === 'aussen' || b.art === 'wartet'))", "(b.op === 'below' && (b.art === 'aussen'))", ['A9g']],
  ['T4 ueberholt „nicht ueber der Obergrenze“ nicht mehr', "|| (b.op === 'above' && b.art === 'innen'))) b.gegossen = gegossen;", "|| false)) b.gegossen = gegossen;", ['A9h']],
  ['T4 gilt fuer jede Messgroesse (nicht nur Rolle Wasser)', "if (b.rolle === 'wasser' && gegossen && gegossen > tw &&", "if (gegossen && gegossen > tw &&", ['A9e']],
  ['T4 liest lastDone statt den Pflegeverlauf', "  return t || null;\n}", "  var ld = p && p.tasks && p.tasks.water && p.tasks.water.lastDone ? new Date(p.tasks.water.lastDone).getTime() : 0; if (ld <= jetzt && ld > t) t = ld;\n  return t || null;\n}", ['A6', 'A9b', 'C7']],
  ['T4: ein Giess-Eintrag in der Zukunft zaehlt', "if (_gsStimmeBisJetzt(x, jetzt) && x > t) t = x;", "if (x > t) t = x;", ['A9c']],
  ['T4: ein Giess-Eintrag in der Zukunft verdeckt das echte Giessen (Stand vor S2: erst das Maximum, dann verwerfen)', "if (_gsStimmeBisJetzt(x, jetzt) && x > t) t = x; } });\n  return t || null;", "if (x > t) t = x; } });\n  return (t && t <= jetzt) ? t : null;", ['A9f']],
  ['T4: das Giessen hat eine EIGENE Grenze fuer „bis jetzt“ (ohne die Toleranz der einen Funktion)', "if (_gsStimmeBisJetzt(x, jetzt) && x > t) t = x;", "if (x <= jetzt && x > t) t = x;", ['A9i']],
  ['R2: „spaeter am selben Tag“ gilt wieder als heute (Stand vor R2: nur ein spaeterer KALENDERTAG war Zukunft)', "  if (!_gsStimmeBisJetzt(ms)) return 'zukunft';\n", "", ['A8c', 'A8d', 'A8e', 'C19', 'C20', 'Z1', 'Z4']],
  ['R2: keine Toleranz (0 statt 5 Minuten)', "var GS_STIMME_ZUKUNFT_MS = 5 * 60 * 1000;", "var GS_STIMME_ZUKUNFT_MS = 0;", ['A8e', 'A9i']],
  ['R2: eine andere Toleranz als device-ingest (6 statt 5 Minuten)', "var GS_STIMME_ZUKUNFT_MS = 5 * 60 * 1000;", "var GS_STIMME_ZUKUNFT_MS = 6 * 60 * 1000;", ['A8e']],
  ['R2: genau auf der Toleranz gilt nicht mehr als „bis jetzt“ (< statt <=)', "return isFinite(t) && t <= (jetzt == null ? Date.now() : jetzt) + GS_STIMME_ZUKUNFT_MS;", "return isFinite(t) && t < (jetzt == null ? Date.now() : jetzt) + GS_STIMME_ZUKUNFT_MS;", ['A8e']],
  ['Zeit: null gilt als der 1.1.1970 (new Date(null))', "  if (typeof ts !== 'string' || ts.trim() === '') return NaN;\n", "  if (ts === undefined || ts === '') return NaN;\n", ['A8f']],
  ['Zeit: die Stimme ordnet nach dem TEXT (wie gsMesswerte) statt nach der Zeit', "  reihe.sort(function (a, b) { var x = isFinite(a.t) ? a.t : Infinity, y = isFinite(b.t) ? b.t : Infinity; return x < y ? -1 : x > y ? 1 : a.i - b.i; });\n", "", ['A19', 'A19b', 'C6c']],
  ['Zeit: ein Wert ohne lesbare Zeit steht VORN (ein anderer Wert traegt das Urteil)', "var x = isFinite(a.t) ? a.t : Infinity, y = isFinite(b.t) ? b.t : Infinity;", "var x = isFinite(a.t) ? a.t : -Infinity, y = isFinite(b.t) ? b.t : -Infinity;", ['A8g']],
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
  ['Kopfsatz im Stand: immer „Von heute habe ich keinen“ (auch bei verlorenem Geraet mit Wert von heute)', "        : rest2.every(function (b) { return b.zeit === 'datiert'; })\n        ? _gsSatz('Von heute habe ich keinen Messwert mit Regel.", "        : true\n        ? _gsSatz('Von heute habe ich keinen Messwert mit Regel.", ['A6d']],
  ['R3 Stand: „Von heute habe ich keinen Messwert mit Regel“, obwohl an einer Regel heute gemessen wurde (Stand vor R3)', "if (!heute.length) s.push(mitHeute ?", "if (!heute.length) s.push(false ?", ['W1c', 'W2', 'W8']],
  ['R3 Stand: der ehrliche Kopfsatz auch fuer ein verlorenes Geraet mit Wert von heute (dort stimmt „keinen aktuellen … mit Regel“)', "return b.op && b.nHeute > 0 && (rest2.indexOf(b) < 0 || _gsStimmeHeuteGemessen(b)); });", "return b.op && b.nHeute > 0; });", ['A6d', 'V4', 'V4b', 'V6']],
  ['R3 Stand: ein unbrauchbarer Wert von heute an der Reihe selbst zaehlt nicht', "return b.op && b.nHeute > 0 && (rest2.indexOf(b) < 0 || _gsStimmeHeuteGemessen(b)); });", "return b.op && b.nHeute > 0 && rest2.indexOf(b) < 0; });", ['W1c', 'V1s', 'V3s']],
  ['Q1 Stand: die Reihe selbst zaehlt nur, wenn ihr letzter brauchbarer Wert datiert ist (Stand vor Q1)', "(rest2.indexOf(b) < 0 || _gsStimmeHeuteGemessen(b)); });", "(rest2.indexOf(b) < 0 || b.zeit === 'datiert'); });", ['V1s', 'V1b', 'V3s', 'Z2']],
  ['Q1 Schnellfrage: die Reihe selbst zaehlt nur, wenn ALLE alten Befunde datiert sind (Stand vor Q1)', "var mehr = so.length > 0 || alt.some(_gsStimmeHeuteGemessen);", "var mehr = so.length > 0 || (nurDat && alt.some(function (b) { return b.nHeute > 0; }));", ['V1', 'V1b', 'V1L', 'V2', 'V3', 'Z2']],
  ['Q1: ein Wert von heute, den eine unmoegliche Zeit in derselben Reihe verdeckt, zaehlt nicht', "(b.zeit === 'uhr' || (b.roh !== b.w", "((b.roh !== b.w", ['V1', 'V1s', 'V1b', 'V1L', 'Z2']],
  ['Q1: ein unbrauchbarer Wert NACH dem letzten brauchbaren zaehlt nicht (Z2 sieht es erst in den 4000 Welten der Basis, nicht in den ersten 300)', " || (b.roh !== b.w && b.zeit !== 'verloren' && b.zeit !== 'pausiert'));", ");", ['V3', 'V3s']],
  ['Q1: der gedeckte Kopfsatz auch an einem VERLORENEN Geraet', "(b.roh !== b.w && b.zeit !== 'verloren' && b.zeit !== 'pausiert')", "(b.roh !== b.w && b.zeit !== 'pausiert')", ['V4']],
  ['Q1: der gedeckte Kopfsatz auch an einem PAUSIERTEN Geraet', "(b.roh !== b.w && b.zeit !== 'verloren' && b.zeit !== 'pausiert')", "(b.roh !== b.w && b.zeit !== 'verloren')", ['V4b']],
  ['Q1: der gedeckte Kopfsatz auch, wenn der letzte Wert der Reihe selbst der brauchbare ist (stiller Sensor)', "(b.roh !== b.w && b.zeit !== 'verloren' && b.zeit !== 'pausiert')", "(b.zeit !== 'verloren' && b.zeit !== 'pausiert')", ['V6', 'C16']],
  ['Q1: der gedeckte Kopfsatz auch ohne einen Wert von heute (bis jetzt)', "  return b.nHeute > 0 && (b.zeit === 'uhr'", "  return (b.zeit === 'uhr'", ['V5', 'V7']],
  ['R3 Stand: „Einen neueren habe ich nicht“ trotz eines neueren Werts an einem anderen Geraet (Stand vor R3)', "s.push(_gsStimmeNachGiessenDa(B, gg[0].gegossen) ?", "s.push(false ?", ['W7', 'W7c']],
  ['R3: „mein letzter Feuchtewert ist von vor dem Giessen“ trotz eines neueren an einem anderen Geraet (Stand vor R3)', "s.push(_gsStimmeNachGiessenDa(R, geg[0].gegossen) ?", "s.push(false ?", ['W7', 'W7c']],
  ['R3: „nach dem Giessen“ uebergeht einen Wert ohne lesbare Zeit', "b.roh && !(_gsStimmeMs(b.roh.ts) < gegossen); });", "b.roh && _gsStimmeMs(b.roh.ts) >= gegossen; });", ['W7c']],
  ['R3: „nach dem Giessen“ zaehlt nur BRAUCHBARE Werte (b.w statt b.roh): ein unbrauchbarer Wert nach dem Giessen ist kein neuerer', "return b.rolle === 'wasser' && b.roh && !(_gsStimmeMs(b.roh.ts) < gegossen); });", "return b.rolle === 'wasser' && b.w && !(_gsStimmeMs(b.w.ts) < gegossen); });", ['W7e']],
  ['R3: gegossen — der Satz, WARUM der Wert des anderen Geraets nichts ueber jetzt sagt, faellt weg', "zeilen(geg, 99); altSaetze(so); zeilen(so, 99); }", "zeilen(geg, 99); zeilen(so, 99); }", ['W7f']],
  ['R3: nicht pruefbar — der Satz, warum der Wert des anderen Geraets nichts ueber jetzt sagt, faellt weg', "zeilen(unkl, 99); altSaetze(so); zeilen(so, 99);", "zeilen(unkl, 99); zeilen(so, 99);", ['W9b']],
  ['R3: alt — der Satz, warum der Wert des anderen Geraets nichts ueber jetzt sagt, faellt weg', "altSaetze(alt.concat(so)); zeilen(aussenZuerst(alt), 99);", "altSaetze(alt); zeilen(aussenZuerst(alt), 99);", ['W1d']],
  ['R3 Stand: „mit Regel“ zaehlt auch einen Wert von heute OHNE Regel (der gedeckte Kopfsatz, wo „Von heute habe ich keinen Messwert mit Regel“ stimmt)', "var mitHeute = B.some(function (b) { return b.op && b.nHeute > 0 && (", "var mitHeute = B.some(function (b) { return b.nHeute > 0 && (", ['W1s']],
  ['R2: eine Zeit von MORGEN innerhalb der Toleranz gilt nicht als Zukunft (datierte Zeile wie von frueher)', "  if (tag > heute) return 'zukunft';\n", "", ['A8h']],
  ['R2: die Zeit des Werts fuer „vor dem Giessen“ ueber new Date statt ueber den einen Zeit-Leser (null waere der 1.1.1970)', "var tw = _gsStimmeMs(lp.ts);", "var tw = new Date(lp.ts).getTime();", ['A9j']],
  ['R3: jede Messgroesse gilt als Feuchtewert nach dem Giessen', "return b.rolle === 'wasser' && b.roh && !(", "return b.roh && !(", ['W7d']],
  ['R3: gegossen — was heute sonst gemessen wurde, faellt weg', "zeilen(geg, 99); altSaetze(so); zeilen(so, 99); }", "zeilen(geg, 99); }", ['W7', 'W7b']],
  ['R3: der Kopfsatz sagt „keinen Feuchtewert“ / „keinen Lichtwert“, obwohl heute einer da ist (Stand vor R3)', "var mehr = so.length > 0 || alt.some(_gsStimmeHeuteGemessen);", "var mehr = false;", ['W1', 'W1c', 'W2', 'W3', 'W5', 'W5b', 'V1', 'V2', 'V3', 'Z2']],
  ['R3: der ehrliche Kopfsatz nur bei datierten Werten (nicht bei „keinen aktuellen“)', "var mehr = so.length > 0 || alt.some(_gsStimmeHeuteGemessen);", "var mehr = nurDat && (so.length > 0 || alt.some(_gsStimmeHeuteGemessen));", ['W3', 'W5b', 'V1', 'V2', 'V3']],
  ['R3: ein unbrauchbarer Wert von heute an der Reihe selbst zaehlt nicht', " || alt.some(_gsStimmeHeuteGemessen);", ";", ['W1c', 'V1', 'V3']],
  ['R3: der ehrliche Kopfsatz immer (auch wenn heute nichts gemessen wurde)', "var mehr = so.length > 0 || alt.some(_gsStimmeHeuteGemessen);", "var mehr = true;", ['W1b', 'C16', 'V4', 'V5', 'V6']],
  ['R3: alt — was heute sonst gemessen wurde, faellt weg (Stand vor R3)', "zeilen(aussenZuerst(alt), 99); zeilen(so, 99);", "zeilen(aussenZuerst(alt), 99);", ['W1', 'W2', 'W3', 'W5']],
  ['R3: „heute gemessen“ zaehlt auch die Werte von gestern und davor', "    if (_gsStimmeBisJetzt(t, jetzt) && _gsKalTag(new Date(t)) === heute) o.nHeute++;", "    if (_gsStimmeBisJetzt(t, jetzt)) o.nHeute++;", ['W1b']],
  ['R4: „heute gemessen“ zaehlt auch einen Wert mit Zeit spaeter am selben Tag', "    if (_gsStimmeBisJetzt(t, jetzt) && _gsKalTag(new Date(t)) === heute) o.nHeute++;", "    if (_gsKalTag(new Date(t)) === heute) o.nHeute++;", ['Y5']],
  ['R4: bei gleicher Zeit gilt der ZUERST eingetragene Wert (die Regelpruefung liest den zuletzt eingetragenen)', "return x < y ? -1 : x > y ? 1 : a.i - b.i; });", "return x < y ? -1 : x > y ? 1 : b.i - a.i; });", ['Y4']],
  ['R3: „heute gemessen“ zaehlt nur brauchbare Werte', "    if (_gsStimmeBisJetzt(t, jetzt) && _gsKalTag(new Date(t)) === heute) o.nHeute++;", "    if (m.quality === 2 && _gsStimmeBisJetzt(t, jetzt) && _gsKalTag(new Date(t)) === heute) o.nHeute++;", ['W1c']],
  ['R3: nicht pruefbar — was heute sonst gemessen wurde, faellt weg', "zeilen(unkl, 99); altSaetze(so); zeilen(so, 99);", "zeilen(unkl, 99);", ['W9']],
  ['R3: „du hast keine Regel dazu gesetzt“, obwohl an einem anderen Geraet eine haengt (Stand vor R3)', "s.push(regelDa ? (frage === 'wasser' ?", "s.push(false ? (frage === 'wasser' ?", ['W6', 'W6b']],
  ['R3: ohne Regel — die Regel ohne Wert und der unbrauchbare Wert von heute fallen weg', "altSaetze(ohneR); zeilen(ohneR, 99); zeilen(so, 99); }", "altSaetze(ohneR); zeilen(ohneR, 99); }", ['W6', 'W6b', 'W6c']],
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
  ['R5: die Deckung misst die Spanne nicht (Stand vor R5: drei Werte in zwei Minuten tragen ein Tagesurteil)', " && o._vor - o._erst >= GS_STIMME_TAG_SPANNE_MS);", ");", ['C18', 'C18d']],
  ['R5: die Spanne muss GROESSER sein als sechs Stunden (> statt >=)', "o._vor - o._erst >= GS_STIMME_TAG_SPANNE_MS", "o._vor - o._erst > GS_STIMME_TAG_SPANNE_MS", ['C18b']],
  ['R5: eine kuerzere Spanne genuegt (5 statt 6 Stunden)', "var GS_STIMME_TAG_SPANNE_MS = 6 * 3600 * 1000;", "var GS_STIMME_TAG_SPANNE_MS = 5 * 3600 * 1000;", ['C18d']],
  ['R5: die Spanne wird am letzten Wert statt am ersten gemessen (immer 0)', "      if (o._erst == null) o._erst = t;\n", "      o._erst = t;\n", ['C2', 'C17b', 'C18b', 'C18c']],
  ['Licht: jede Reihe gilt als lueckenlos', "o.gedeckt = !!(iv && o.n24 >= GS_STIMME_TAG_WERTE_MIN && !o.luecke && jetzt - o._vor <= GS_STIMME_STILL_INTERVALLE * iv * 1000 && o._vor - o._erst >= GS_STIMME_TAG_SPANNE_MS);", "o.gedeckt = true;", ['C3', 'C4', 'C9']],
  ['Licht: ein Tagesurteil aus ZWEI Werten (Stand vor S4: keine Mindestzahl; EINEN Wert haelt seit R5 auch die Spanne auf — C17 bleibt als Fall)', "o.gedeckt = !!(iv && o.n24 >= GS_STIMME_TAG_WERTE_MIN && ", "o.gedeckt = !!(iv && o.n24 > 0 && ", ['C17c']],
  ['Licht: weder Mindestzahl noch Spanne (Stand vor S4): ein Tagesurteil aus EINEM Wert', "o.gedeckt = !!(iv && o.n24 >= GS_STIMME_TAG_WERTE_MIN && !o.luecke && jetzt - o._vor <= GS_STIMME_STILL_INTERVALLE * iv * 1000 && o._vor - o._erst >= GS_STIMME_TAG_SPANNE_MS);", "o.gedeckt = !!(iv && o.n24 > 0 && !o.luecke && jetzt - o._vor <= GS_STIMME_STILL_INTERVALLE * iv * 1000);", ['C17', 'C17c', 'C18']],
  ['Licht: die Mindestzahl ist 2 statt 3', "var GS_STIMME_TAG_WERTE_MIN = 3;", "var GS_STIMME_TAG_WERTE_MIN = 2;", ['C17c']],
  ['Licht: mehr als die Mindestzahl verlangt (> statt >=)', "o.n24 >= GS_STIMME_TAG_WERTE_MIN", "o.n24 > GS_STIMME_TAG_WERTE_MIN", ['C17b']],
  ['Licht: die Einzahl fehlt („1 Messwerte“)', "return b.n24 === 1 ? _gsSatz('Höchster Wert: {1} ({2}, ein Messwert), deine Untergrenze: {3}.', wert, wann, sw)", "return false ? _gsSatz('Höchster Wert: {1} ({2}, ein Messwert), deine Untergrenze: {3}.', wert, wann, sw)", ['C17d']],
  ['Licht: Luecken zwischen Werten werden nicht erkannt', "else if (!iv || t - o._vor > GS_STIMME_STILL_INTERVALLE * iv * 1000) o.luecke = true;", "", ['C9']],
  ['Licht: eine Luecke am Anfang der 24 Stunden wird nicht erkannt', "if (o._vor == null) { if (!iv || t - (jetzt - GS_STIMME_TAG_MS) > GS_STIMME_STILL_INTERVALLE * iv * 1000) o.luecke = true; }", "if (o._vor == null) { if (!iv) o.luecke = true; }", ['C4b']],
  ['Licht: das Tageshoch zaehlt Werte, die aelter sind als 24 Stunden', "isFinite(m.wert) && jetzt - t <= GS_STIMME_TAG_MS && _gsStimmeBisJetzt(t, jetzt)) {", "isFinite(m.wert) && _gsStimmeBisJetzt(t, jetzt)) {", ['C11']],
  ['Licht: ein Tageshoch GENAU auf der Grenze gilt als darunter (> statt >=)', "if (b.hoch && b.hoch.wert >= Number(b.schwelle)) return 'tag_ok';", "if (b.hoch && b.hoch.wert > Number(b.schwelle)) return 'tag_ok';", ['C10b']],
  ['Licht: Obergrenze erfuellt heisst „nicht unter deiner Untergrenze“', "else if (iU.length) { kern = 'passt';", "else if (iU.length || iO.length) { kern = 'passt'; iU = iU.concat(iO);", ['C5']],
  ['Wasser: Obergrenze erfuellt heisst „Nach deiner Regel nicht“', "else if (iU.length) { kern = 'nein';", "else if (iU.length || iO.length) { kern = 'nein'; iU = iU.concat(iO);", ['C5b']],
  ['Obergrenze: „seit dem Giessen“ ohne Pruefung der Werte', "if (seither.length && seither.every(function (m) { return typeof m.wert === 'number' && isFinite(m.wert) && m.wert > sw; })) b.nachGiessen = gegossen;", "b.nachGiessen = gegossen;", ['C8', 'K4']],
  ['Obergrenze: „seit dem Giessen“ zaehlt auch unplausible Werte', "if (m && m.quality === 2 && !(_gsStimmeMs(m.ts) < gegossen)) seither.push(m);", "if (m && !(_gsStimmeMs(m.ts) < gegossen)) seither.push(m);", ['C6b']],
  ['R1: „seit dem Giessen“ zaehlt nur das EIGENE Geraet (Stand vor R1)', "ger.forEach(function (g2) { gsMesswerte(g2.id, z.metric).forEach(", "[g].forEach(function (g2) { gsMesswerte(g2.id, z.metric).forEach(", ['C6e', 'C6f']],
  ['R1: „seit dem Giessen“ uebergeht einen Wert ohne lesbare Zeit', "if (m && m.quality === 2 && !(_gsStimmeMs(m.ts) < gegossen)) seither.push(m);", "if (m && m.quality === 2 && _gsStimmeMs(m.ts) >= gegossen) seither.push(m);", ['C6f']],
  ['R1: „seit dem Giessen“ auch an einem Wert von VOR dem Giessen (bis R1 als gleichwertig gefuehrt — mit zwei Geraeten ist es das nicht)', "b.art === 'aussen' && gegossen && gegossen <= tw) {", "b.art === 'aussen' && gegossen) {", ['C6d']],
  ['R1: der Kopfsatz „jeder Lichtwert“ ohne Blick auf die anderen Lichtwerte der Pflanze (Stand vor R1)', "else if (dunkel.length && !_gsStimmeTagGegen(R)) {", "else if (dunkel.length) {", ['C21', 'C21b', 'C21c', 'C21d', 'C21g', 'C21h', 'Z2']],
  ['R1: ein Geraet OHNE Untergrenze spricht nicht gegen „jeder Lichtwert unter deiner Untergrenze“', "return !unten.length || unten.some(", "return unten.some(", ['C21b']],
  ['R1: die Untergrenze eines ANDEREN Geraets gilt fuer jede Reihe', "return c.g === b.g && c.k.key === b.k.key && c.op === 'below'", "return c.k.key === b.k.key && c.op === 'below'", ['C21b']],
  ['R1: eine Untergrenze, die nicht lesbar ist, zaehlt als Untergrenze (ohne _gsStimmeLesbar)', "c.op === 'below' && _gsStimmeLesbar(b.hoch.wert, c.schwelle); });", "c.op === 'below'; });", ['C21i', 'C21j']],
  ['R1: eine OBERGRENZE zaehlt als Untergrenze (ohne den Blick auf die Richtung der Regel)', "c.k.key === b.k.key && c.op === 'below' && _gsStimmeLesbar(", "c.k.key === b.k.key && _gsStimmeLesbar(", ['C21k']],
  ['R1: gemischt: JEDER uebrige Lichtbefund steht darunter, auch einer, der dem Tagesurteil nicht entgegensteht (drei Tage alt)', "rest.indexOf(b) < 0 && (b.hoch || (b.w && b.zeit === 'uhr') || b.ohneZahlTag > 0); });", "rest.indexOf(b) < 0; });", ['C21m']],
  ['R1: gemischt: was schon unter „heute sonst gemessen“ steht, steht ein zweites Mal da', "return gezeigt.indexOf(b) < 0 && rest.indexOf(b) < 0 && (b.hoch", "return gezeigt.indexOf(b) < 0 && (b.hoch", ['C21d2']],
  ['R1: eine Zeit, die nicht stimmen kann, spricht nicht dagegen', "    if (b.w && b.zeit === 'uhr') return true;\n", "", ['C21c']],
  ['R1: ein Tageshoch GENAU auf der Untergrenze gilt als darunter (> statt >=)', "return b.hoch.wert >= Number(c.schwelle); });\n  });", "return b.hoch.wert > Number(c.schwelle); });\n  });", ['C21d']],
  ['R1: gemischt ohne den Tagesgang des lueckenlos dunklen Geraets', "          if (x.t === 'tag_dunkel') s.push(_gsStimmeHochSatz(x.b));\n", "", ['C21']],
  ['R1: gemischt ohne das Tageshoch des Geraets, das mehr gemessen hat', "else if (x.t === 'tag_ok') s.push(_gsSatz('Höchster Wert: {1} ({2}).', _gsStimmeZahl(x.b.hoch.wert, x.b.k, x.b.schwelle), _gsStimmeWann(x.b.hoch.ts))); });\n        if (einzeln.length)", "});\n        if (einzeln.length)", ['C21', 'C21f']],
  ['R1: gemischt ohne den Satz zum einzelnen Lichtwert', "        if (einzeln.length) s.push(_gsSatz('Ein einzelner Lichtwert sagt nicht, ob mir über den Tag Licht fehlt.')); }", "        }", ['C21f']],
  ['R1: gemischt zaehlt Befunde statt Messwerte („2 Lichtwerte“ fuer einen Wert an zwei Regeln)', "var nL = _gsStimmeWerteZahl(aU);", "var nL = aU.length;", ['C21g']],
  ['R1: gemischt ohne Einzahl', "s.push(nL === 1 ? _gsSatz('Ein Lichtwert von heute liegt unter deiner Untergrenze.", "s.push(false ? _gsSatz('Ein Lichtwert von heute liegt unter deiner Untergrenze.", ['C21b', 'C21g']],
  ['R1: gemischt: was dem Tagesurteil entgegensteht, faellt weg', "altSaetze(gegenL); zeilen(aussenZuerst(gegenL), 99); }", "}", ['C21b', 'C21c', 'C21h']],
  ['R1: gemischt: die falsche Zeit des anderen Geraets steht ohne ihren Satz da', "altSaetze(gegenL); zeilen(aussenZuerst(gegenL), 99); }", "zeilen(aussenZuerst(gegenL), 99); }", ['C21c']],
  ['R1: „gut“ sagt „Alle Messwerte von heute“, auch wenn heute frueher einer ausserhalb lag (Stand vor R1)', "s.push(!innen.some(function (b) { return b.heuteAussen > 0 || b.ohneZahlHeute > 0; }) ?", "s.push(true ?", ['A20', 'A20b', 'A20c', 'A20e', 'K1']],
  ['Q5: „Alle Messwerte von heute“ trotz eines brauchbaren Werts von heute, der keine Zahl ist (Stand vor Q5)', "return b.heuteAussen > 0 || b.ohneZahlHeute > 0; }) ?", "return b.heuteAussen > 0; }) ?", ['K1']],
  ['Q5: ein Wert ohne Zahl von GESTERN nimmt „Alle Messwerte von heute“', "      if (_gsKalTag(new Date(t)) === heute) o.ohneZahlHeute++;", "      o.ohneZahlHeute++;", ['K1b']],
  ['Q5: eine Reihe mit einem Wert ohne Zahl gilt als lueckenlos (Tagesgang aus einer Reihe mit Loch)', "{ o.ohneZahlTag++; o.luecke = true; }", "{ o.ohneZahlTag++; }", ['K2']],
  ['Q5: ein Wert ohne Zahl, der aelter ist als 24 Stunden, nimmt den Tagesgang', "      if (jetzt - t <= GS_STIMME_TAG_MS) { o.ohneZahlTag++; o.luecke = true; }", "      { o.ohneZahlTag++; o.luecke = true; }", ['K2b']],
  ['Q5: „jeder Lichtwert“ trotz eines Werts ohne Zahl an einem ANDEREN Geraet (Stand vor Q5)', "    if (b.ohneZahlTag > 0) return true;\n", "", ['K3', 'K3b']],
  ['Q5: gemischt: die Zeile des Werts ohne Zahl faellt weg', " || (b.w && b.zeit === 'uhr') || b.ohneZahlTag > 0); });", " || (b.w && b.zeit === 'uhr')); });", ['K3']],
  ['Q5: „seit dem Giessen“ nimmt Infinity als „darueber“ (Stand vor Q5)', "return typeof m.wert === 'number' && isFinite(m.wert) && m.wert > sw; })) b.nachGiessen = gegossen;", "return typeof m.wert === 'number' && m.wert > sw; })) b.nachGiessen = gegossen;", ['K4']],
  ['Q5: nur ein Wert, der KEINE Zahl ist, zaehlt als „ohne Zahl“ (Infinity gilt als Zahl)', "    if (!(typeof m.wert === 'number' && isFinite(m.wert))) {\n      if (_gsKalTag(new Date(t)) === heute) o.ohneZahlHeute++;", "    if (!(typeof m.wert === 'number')) {\n      if (_gsKalTag(new Date(t)) === heute) o.ohneZahlHeute++;", ['K1', 'K2', 'K3']],
  ['R1: „gut“ ohne Einzahl', ": _gsStimmeWerteZahl(innen) === 1 ? _gsSatz('Der letzte brauchbare Messwert", ": false ? _gsSatz('Der letzte brauchbare Messwert", ['A20', 'A20c', 'A20e']],
  ['R1: „gut“ zaehlt Befunde statt Messwerte', ": _gsStimmeWerteZahl(innen) === 1 ? _gsSatz('Der letzte brauchbare Messwert", ": innen.length === 1 ? _gsSatz('Der letzte brauchbare Messwert", ['A20e']],
  ['R1: „gut“ ohne Mehrzahl', ": _gsStimmeWerteZahl(innen) === 1 ? _gsSatz('Der letzte brauchbare Messwert", ": true ? _gsSatz('Der letzte brauchbare Messwert", ['A20b']],
  ['R1: „heute ausserhalb“ wird nur an der Untergrenze gezaehlt', "return b.op === 'below' ? v < sw : v > sw; }).length;", "return v < sw; }).length;", ['A20f']],
  ['R1: „heute ausserhalb“ zaehlt auch die Werte von gestern', "isFinite(m.wert) && _gsStimmeBisJetzt(t, jetzt) && _gsKalTag(new Date(t)) === heute) o.heute.push(m.wert);", "isFinite(m.wert) && _gsStimmeBisJetzt(t, jetzt)) o.heute.push(m.wert);", ['A20d']],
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
  ['R6 Stand: relativ wieder ueber die BEFUNDE statt ueber die ausgegebenen Zeiten (Stand vor R6)', "relativ: _gsStimmeRelativ(_gsStimmeWann.merk) }; };", "relativ: B.some(function (b) { return [b.w && b.w.ts, b.roh && b.roh.ts, b.gegossen].some(function (t) { if (t == null) return false; var st = _gsStimmeZeitstufe(t); return st === 'heute' || st === 'gestern'; }); }) }; };", ['S2h', 'E9']],
  ['R6 Stand: die ausgegebenen Zeiten werden nicht gemerkt', "  if (_gsStimmeWann.merk) _gsStimmeWann.merk.push(st);\n", "", ['S2', 'S2e', 'S2f', 'S2g', 'E9']],
  ['R6 Stand: die gemerkten Zeiten der Antwort DAVOR zaehlen mit (kein Neubeginn je Antwort)', "  _gsStimmeWann.merk = [];   //", "  _gsStimmeWann.merk = _gsStimmeWann.merk || [];   //", ['E9']],
  ['R6 Stand: nur eine Zeit von heute wird gemerkt („gegossen: heute“ und „gestern“ nicht)', "  if (_gsStimmeWann.merk) _gsStimmeWann.merk.push(st);\n", "  if (_gsStimmeWann.merk && st === 'heute' && !_gsStimmeWann.merk.length) _gsStimmeWann.merk.push(st);\n", ['S2g']],
  ['R6: der Satz, warum ein Wert alt ist, rechnet seine Zeit vorab statt erst beim Nennen (bis Q3 als gleichwertig gefuehrt — unter dem Zeilen-Deckel steht die Zeit eines gefragten Befunds NICHT da)', "  var wo = (b.g && b.g.name) || '?';\n  if (b.abrufAlt)", "  var wo = (b.g && b.g.name) || '?', wannVorab = b.w ? _gsStimmeWann(b.w.ts) : '';\n  if (b.abrufAlt)", ['E9c', 'E9']],
  ['Stand: nur „heute“ zaehlt als relative Angabe, „gestern“ nicht', "return (stufen || []).some(function (st) { return st === 'heute' || st === 'gestern'; });", "return (stufen || []).some(function (st) { return st === 'heute'; });", ['S2g', 'E9']],
  ['Stand: relativ wird nie erkannt', "return (stufen || []).some(function (st) { return st === 'heute' || st === 'gestern'; });", "return false;", ['S2', 'E9']],
  ['Stand: relativ gilt immer (auch ein datierter Stand wiederholt sich taeglich)', "return (stufen || []).some(function (st) { return st === 'heute' || st === 'gestern'; });", "return true;", ['S2b', 'S2c', 'S2h', 'E9']],
  ['Stand: der Tag wird in UTC verglichen (toISOString) statt in Ortszeit', "_gsDayKey(new Date(letzter.ts)) !== _gsDayKey(new Date(jetztIso))", "new Date(letzter.ts).toISOString().slice(0, 10) !== new Date(jetztIso).toISOString().slice(0, 10)", ['S2d']],
  ['Stand: der Abgleich verdoppelt statt zu ueberschreiben', "if (ersetze && liste.length && liste[liste.length - 1] === ersetze && ersetze.art === 'stand') {", "if (false) {", ['S1']],
  ['Stand: ueberschrieben wird auch nach einer Frage dazwischen', "if (ersetze && liste.length && liste[liste.length - 1] === ersetze && ersetze.art === 'stand') {", "if (ersetze) {", ['S1']],
  ['Stand: verglichen wird mit der letzten Nachricht der Pflanze, nicht mit dem letzten Stand', "if (e && e.von === 'pflanze' && e.art === 'stand') letzter = e;", "if (e && e.von === 'pflanze') letzter = e;", ['S1']],
  ['P1: die Sperre der Wasser-Antwort ausgebaut — „Nach deiner Regel nicht“ neben einer Untergrenze von heute, die sich nicht pruefen laesst (Stand vor der vierten Gegenpruefung)', "      else if (iU.length && offenU) sperre = true;\n      else if (iU.length) { kern = 'nein';", "      else if (iU.length) { kern = 'nein';", ['N1', 'N1d', 'N2', 'N2b', 'N5', 'N6']],
  ['P1: die Sperre der Licht-Antwort ausgebaut', "      else if (iU.length && offenU) sperre = true;\n      else if (iU.length) { kern = 'passt';", "      else if (iU.length) { kern = 'passt';", ['N7']],
  ['P1: nur eine unlesbare Untergrenze sperrt, ein Widerspruch („unklar“) nicht', "(b.art === 'unklar' || b.art === 'unlesbar'); }), sperre = false;", "(b.art === 'unlesbar'); }), sperre = false;", ['N1', 'N1d']],
  ['P1: nur ein Widerspruch („unklar“) sperrt, eine unlesbare Untergrenze nicht', "(b.art === 'unklar' || b.art === 'unlesbar'); }), sperre = false;", "(b.art === 'unklar'); }), sperre = false;", ['N2', 'N2b']],
  ['P1: auch ein ALTER Wert an einer Untergrenze, die sich nicht pruefen laesst, sperrt (gestern, verlorenes Geraet)', "return b.op === 'below' && !_gsStimmeAlt(b) && (b.art === 'unklar'", "return b.op === 'below' && (b.art === 'unklar'", ['N3', 'N3b']],
  ['P1: auch eine OBERGRENZE, die sich nicht pruefen laesst, sperrt', "return b.op === 'below' && !_gsStimmeAlt(b) && (b.art === 'unklar'", "return !_gsStimmeAlt(b) && (b.art === 'unklar'", ['N4', 'N4b']],
  ['P1: gesperrt wird nur ueber ein ANDERES Geraet, nicht ueber eine zweite Untergrenze an derselben Reihe', "var offenU = R.some(function (b) { return b.op === 'below'", "var offenU = R.some(function (b) { return iU.some(function (c) { return c.g !== b.g; }) && b.op === 'below'", ['N1d']],
  ['P1: gesperrt, aber der Kopfsatz ist der zum alten Wert eines dritten Geraets', "else if (alt.length && !sperre) {", "else if (alt.length) {", ['N5']],
  ['P1: gesperrt, aber der Kopfsatz ist der zum Giessen', "if (geg.length && !sperre) {", "if (geg.length) {", ['N6']],
  ['P1: die Sperre greift auch OHNE Entwarnung (jede Untergrenze von heute, die sich nicht pruefen laesst, verdraengt den Kopfsatz zum alten Wert)', "}), sperre = false;", "}), sperre = offenU;", ['N8']],
  ['P1: unter dem Kopfsatz zur Regel fehlt der Satz, dass ein Wert vom Giessen ueberholt ist', "        if (so.some(function (b) { return b.gegossen; })) s.push(", "        if (false) s.push(", ['N6']],
  ['P1: der Satz „… ist von vor dem Giessen“ steht nach JEDEM Giessen da, auch wenn kein Wert ueberholt ist', "        if (so.some(function (b) { return b.gegossen; })) s.push(", "        if (L.gegossen) s.push(", ['N6b']],
  ['P1: der Satz „… ist von vor dem Giessen“ steht auch da, wenn die ueberholte Zeile gar nicht darunter steht (Wert von gestern)', "        if (so.some(function (b) { return b.gegossen; })) s.push(", "        if (geg.length) s.push(", ['N6c']],
  ['P2: unter „einzeln“ fehlen die Zeilen der anderen Lichtreihen wieder (Stand nach Q5)', "if (kern === 'tag_gemischt' || kern === 'einzeln') {", "if (kern === 'tag_gemischt') {", ['C22', 'C22b']],
  ['P2: die Gegenzeilen stehen NUR noch unter „einzeln“, nicht mehr unter dem gemischten Kopfsatz', "if (kern === 'tag_gemischt' || kern === 'einzeln') {", "if (kern === 'einzeln') {", ['C21b', 'C21c', 'C21h', 'K3']],
  ['P2: die Gegenzeilen stehen unter JEDEM Kopfsatz (auch unter einem mit Urteil)', "if (kern === 'tag_gemischt' || kern === 'einzeln') {", "if (kern) {", ['C22d', 'C22e']],
  ['R2: das Alter eines Werts ueber new Date(ts) statt ueber den EINEN Leser der Zeit (bis zur vierten Gegenpruefung ohne Fall: eine Zahl unterhalb des Datumsbereichs hat dort kein Alter)', "alt = Date.now() - _gsStimmeMs(ts);", "alt = Date.now() - new Date(ts).getTime();", ['A5f']],
  ['R2: _gsStimmeMs gibt eine Zahl ungeprueft zurueck (bis zur vierten Gegenpruefung ohne Fall: −Infinity laege dann „vor dem Giessen“)', "if (typeof ts === 'number') return isFinite(ts) ? ts : NaN;", "if (typeof ts === 'number') return ts;", ['W7g']],
  ['ein Befehl kehrt zurueck', "_gsSatz('Nach deiner Regel ja: der Feuchtewert von heute liegt unter deiner Untergrenze.')", "_gsSatz('Nach deiner Regel ja: der Feuchtewert von heute liegt unter deiner Untergrenze. Bitte giess mich.')", ['E1']],
  ['„gerade“ kehrt zurueck', "_gsSatz('Von heute liegt ein Messwert ausserhalb deiner Regeln.')", "_gsSatz('Gerade liegt ein Messwert ausserhalb deiner Regeln.')", ['A16', 'E1b']],
  ['eine Vorlage ueber 120 Zeichen', "_gsSatz('Für mich ist noch nichts Brauchbares gemessen.')", "_gsSatz('Für mich ist noch nichts Brauchbares gemessen, und deshalb kann ich dir zu Wasser, Licht und allem anderen leider gar nichts sagen.')", ['E5']],
  ['eine Vorlage geht ueber eine Variable in _gsSatz', "_gsSatz('Dazu kann ich nichts sagen.')", "_gsSatz(GS_STIMME_KEY)", ['E5']],
  ['ein Satz zur Essbarkeit', "_gsSatz('Dazu kann ich nichts sagen.')", "_gsSatz('Ob ich essbar bin, kann ich nicht sagen.')", ['E6']],
  ['fester Messgroessen-Vergleich', "function _gsStimmeAlt(b) {", "function _gsStimmeAlt(b) { if (b.k && b.k.key === 'battery') return false;", ['E7']],
];
// [Name mit Grund, Fundstelle (genau einmal), Ersatz] — Bedingungen, die ein anderer Teil der Rechnung schon erzwingt.
// „Gleichwertig“ ist hier dreifach belegt, und zwei davon misst JEDER Lauf: (1) kein Fall wird rot — auch nicht die Faelle
// Y1–Y3b, die es fuer genau diese Bedingungen gibt (Zeit spaeter am selben Tag, kein Meldeabstand); (2) der Differenzlauf
// (unterschied): in Z_GLEICH Zufallswelten mit festem Startwert — Zeiten nach jetzt, zwei und drei Geraete, gemischte
// Schreibweisen der Zeit — aendert die Mutation keine einzige Antwort; (3) der Grund, der im Namen steht.
// Gemessen am 22.12.2026 mit je 20'000 Welten (node scripts/stimme_check.js gleich 20000): 0 Unterschiede je Eintrag — zuletzt mit
// allen fuenf Eintraegen (vierte Runde: „_gsStimmeMs ohne Leertext-Pruefung“ kam dazu).
// Die zweite Runde der Gegenpruefung hatte drei der vier Eintraege von damals widerlegt (Zeit spaeter am selben Tag,
// gemischte Zeitformate). Der Grund steht seither im Bau: eine Zeit nach jetzt macht die ganze Reihe zu „uhr“ (R2), und
// „seit dem Giessen“ ist mit einem Fall (C6d) in die Gegenproben gewandert. Ein Zufallslauf ist ein Beleg, kein Beweis:
// die dritte Runde widerlegte einen fuenften Eintrag („der Alt-Satz rechnet seine Zeit vorab“) mit EINER Handwelt, die weder
// die 1500 Welten hier noch 24'000 der Pruefung bauten (ein Wert von heute unter dem Zeilen-Deckel) — er steht seither mit
// dem Fall E9c in den Gegenproben.
const Z_GLEICH = 1500, GLEICH_N = process.argv[2] === 'gleich' ? Number(process.argv[3]) || 20000 : Z_GLEICH;
const GLEICHWERTIG = [
  ['Tageshoch zaehlt auch Werte mit Zeit nach jetzt — gleichwertig, weil die Reihe nach der ZEIT geordnet ist: hat sie einen brauchbaren Wert nach jetzt, ist ihr letzter brauchbarer ebenfalls nach jetzt (oder ohne lesbare Zeit), ihre Zeit-Klasse ist „uhr“ (vor jedem Geraetestatus), und Hoechstwert, Zahl und Deckung werden nur fuer eine Reihe von „heute“ gelesen; fuer „jeder Lichtwert“ spricht eine „uhr“-Reihe schon als solche dagegen (Faelle Y1, Y1b, C21c)', "jetzt - t <= GS_STIMME_TAG_MS && _gsStimmeBisJetzt(t, jetzt)) {", "jetzt - t <= GS_STIMME_TAG_MS) {"],
  ['Deckung ohne „bis jetzt gemeldet“ — gleichwertig, weil die Deckung nur fuer eine Reihe gelesen wird, deren letzter brauchbarer Wert eine Zahl von heute ist: er ist dann der letzte gezaehlte, und bei einem Geraet mit Meldeabstand ist er hoechstens drei Abstaende alt (T2, sonst waere die Reihe „still“) — dieselbe Bedingung (Fall Y2: mit einem Wert nach jetzt ist die Reihe „uhr“)', " && jetzt - o._vor <= GS_STIMME_STILL_INTERVALLE * iv * 1000 && o._vor - o._erst >= GS_STIMME_TAG_SPANNE_MS);", " && o._vor - o._erst >= GS_STIMME_TAG_SPANNE_MS);"],
  ['Deckung ohne „hat ein Meldeintervall“ — gleichwertig, weil ohne Meldeintervall schon der erste gezaehlte Wert als Luecke zaehlt (!iv setzt luecke), und ohne gezaehlten Wert die Mindestzahl fehlt (Faelle Y3, Y3b)', "o.gedeckt = !!(iv && o.n24 >= GS_STIMME_TAG_WERTE_MIN && ", "o.gedeckt = !!(o.n24 >= GS_STIMME_TAG_WERTE_MIN && "],
  ['Die Werte von heute fuer „Alle Messwerte von heute“ zaehlen auch einen Wert nach jetzt — gleichwertig aus demselben Grund wie beim Tageshoch: die Zahl wird nur fuer eine Reihe von „heute“ gelesen, und eine Reihe mit einem brauchbaren Wert nach jetzt ist „uhr“', "isFinite(m.wert) && _gsStimmeBisJetzt(t, jetzt) && _gsKalTag(new Date(t)) === heute) o.heute.push(m.wert);", "isFinite(m.wert) && _gsKalTag(new Date(t)) === heute) o.heute.push(m.wert);"],
  ['_gsStimmeMs ohne die Pruefung auf LEEREN Text — gleichwertig, weil der Leser dahinter dasselbe liefert: new Date(\'\') und new Date(\'   \') sind kein Datum, getTime() ist NaN, und die naechste Zeile macht daraus „nicht lesbar“; die Klausel schreibt nur aus, was nicht am Motor haengen soll (Date.parse ist fuer Unbekanntes nicht festgelegt). Die Faelle A8g und V1b fahren den leeren und den kaputten Text', "if (typeof ts !== 'string' || ts.trim() === '') return NaN;", "if (typeof ts !== 'string') return NaN;"],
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
    if (r.rot.length) { ungleich++; rot++; console.log('!! als gleichwertig gefuehrt, macht aber ' + r.rot.map((x) => x.split(' ')[0]).join(', ') + ' rot — gehoert in die Gegenproben: ' + name); continue; }
    // … und der Differenzlauf: in Z_GLEICH Zufallswelten (anderer Startwert als die Invarianten) keine einzige andere Antwort.
    const d = unterschied(PROTO, PROTO.replace(a, b), GLEICH_N, 20261222);
    if (d.n) { ungleich++; rot++; console.log('!! als gleichwertig gefuehrt, aendert aber in ' + d.n + ' von ' + GLEICH_N + ' Zufallswelten eine Antwort — gehoert mit einem Fall in die Gegenproben: ' + name); d.bsp.forEach((x) => console.log('   ' + x)); }
    else gruen++;
  }
  console.log('Teil 5 · benannt gleichwertig (bleiben gruen, mit Grund): ' + GLEICHWERTIG.length + ' · davon nicht mehr gleichwertig: ' + ungleich);
}

console.log('stimme_check: ' + gruen + ' gruen, ' + rot + ' rot');
process.exit(rot ? 1 : 0);
