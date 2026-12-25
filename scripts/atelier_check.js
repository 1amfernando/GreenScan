#!/usr/bin/env node
// atelier_check.js — Pflanze und Pilz von innen: stimmt jede Ansicht, jedes Teil, jeder Regler und jeder Satz? (docs/ATELIER.md)
//
//   node scripts/atelier_check.js                        # alles, in zwei Reihen nebeneinander (rund acht Minuten: WebGL rechnet Chromium in Software)
//   node scripts/atelier_check.js ware texte             # nur diese Gruppen: ware · texte · szenen · reisen · kern · app
//   node scripts/atelier_check.js szenen=pilz,lamelle    # nur diese Szenen
//
// ware    Dateien vollständig, lesbar, ein einziger globaler Name, kein Netz, kein HTML aus Text, nicht im Vorrat des Service Workers
// texte   jeder Satz in fünf Sprachen, Längen, kein Wort über Essbarkeit oder Heilwirkung, bei Pilzen der Satz zur Pilzkontrolle, Quellen; der Baum der
//         Ansichten geht auf (jedes Ziel gibt es, hinein wird das Bild kleiner)
// szenen  je Ansicht: Budget auf drei Stufen, Rechenzeit, nichts Neues je Bild, zweimal gebaut gleich, jedes Teil gross und frei zu sehen,
//         jeder Regler und jeder Stoff verändert das Bild, nach dem Schliessen ist die Grafik leer; kein Schatter liest nach einem `discard` noch eine Textur
// reisen  jeder Schritt meint eine Ansicht, ein Teil, einen Reglerwert, einen Stoff, die es gibt — und kommt dort an
// kern    Finger, Tasten, Zurück-Kette, ohne WebGL, Grafik weggenommen und zurückgegeben, Tab im Hintergrund, wenig Bewegung, schmale Bildschirme
// app     in der echten App mit den Kopfzeilen der Auslieferung: erst beim Antippen geladen, ohne Empfang ein Satz, Zurück Stufe um Stufe, Abmelden
//
// Grenzen: ob ein Satz BIOLOGISCH stimmt, sagt kein Prüfstand — die Belege je Aussage stehen im Pull Request. Ob es auf einem echten Telefon flüssig
// läuft, misst er nicht: Software-Grafik ist zehn- bis hundertmal langsamer. Gemessen wird das Budget, das dafür steht.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const { nachDiscard, MITHOEREN } = require('./atelier/schatter.js');
const W = path.resolve(__dirname, '..'), ORT = path.join(W, 'assets', 'atelier', '1');
const SPRACHEN = ['de', 'fr', 'it', 'en', 'es'];
const PLAN = ['baum', 'stamm', 'leitung', 'blatt', 'blatt-innen', 'zelle', 'chloroplast', 'thylakoid', 'wurzel', 'wurzelspitze', 'mykorrhiza', 'bluete', 'pilz', 'lamelle', 'myzel'];
const BUDGET = [45000, 90000, 180000], AUFRUFE = 80;
const ARG = process.argv.slice(2), NUR = (ARG.find(a => a.startsWith('szenen=')) || '').slice(7).split(',').filter(Boolean);
const GRUPPEN = ARG.map(a => a.split('=')[0]).filter(Boolean), will = (g) => !GRUPPEN.length || GRUPPEN.includes(g);

let rot = 0, n = 0; const seit = Date.now(), dauer = [];
const fall = (name, ok, mehr) => { n++; if (!ok) rot++; console.log((ok ? '  ok  ' : '  !!  ') + name + (mehr !== undefined && mehr !== '' ? '\n        ' + (typeof mehr === 'string' ? mehr : JSON.stringify(mehr)).slice(0, 900) : '')); };
const ohneKommentar = (t) => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');

/* ------------------------------------------------------------------ Ware */
function ware() {
  const soll = ['kern.js', 'helfer.js', 'reisen.js', ...PLAN.map(s => 's-' + s + '.js'), 'karte-pflanze.webp', 'karte-pilz.webp'].sort();
  const ist = fs.existsSync(ORT) ? fs.readdirSync(ORT).sort() : [];
  fall('AT1 · Alle Dateien sind da, und keine zu viel', JSON.stringify(soll) === JSON.stringify(ist),
    'fehlt: ' + (soll.filter(x => !ist.includes(x)).join(' ') || '—') + ' · zu viel: ' + (ist.filter(x => !soll.includes(x)).join(' ') || '—'));
  const f = []; let roh = 0, gepackt = 0;
  for (const d of ist.filter(x => x.endsWith('.js'))) {
    const t = fs.readFileSync(path.join(ORT, d), 'utf8'); roh += Buffer.byteLength(t); gepackt += zlib.gzipSync(t).length;
    try { new vm.Script(t, { filename: d }); } catch (e) { f.push(d + ': ' + e.message); continue; }
    const k = ohneKommentar(t);
    if (!/['"]use strict['"]/.test(k)) f.push(d + ': ohne „use strict“');
    for (const m of k.matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) if (m[1] !== 'GSAtelier') f.push(d + ': setzt window.' + m[1]);
    for (const [w, re] of [['Netz', /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|\bimport\s*\(|importScripts/], ['fremde Adresse', /https?:\/\/(?!www\.w3\.org)/], ['HTML aus Text', /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function/],
      ['Gerätespeicher', /localStorage|sessionStorage|indexedDB|document\.cookie/], ['ungleicher Zufall', d === 'kern.js' ? /$^/ : /Math\.random/]]) { const m = k.match(re); if (m) f.push(d + ': ' + w + ' (' + m[0] + ')'); }
  }
  fall('AT2 · Jede Datei ist lesbar, hat einen einzigen globalen Namen, kein Netz, kein HTML aus Text, keinen eigenen Speicher', !f.length, f.length ? f.join(' · ') : Math.round(roh / 1024) + ' kB, gepackt ' + Math.round(gepackt / 1024) + ' kB');
  const sw = fs.readFileSync(path.join(W, 'sw.js'), 'utf8'), h = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  fall('AT3 · Nichts davon lädt beim Start: nicht im Vorrat des Service Workers, kein <script> in der Startseite; der Weg trägt seine Nummer', !/atelier/.test(ohneKommentar(sw)) && !/<script[^>]+atelier/.test(h) && /GS_ATELIER_ORT\s*=\s*'assets\/atelier\/1\/'/.test(h),
    { imVorrat: /atelier/.test(ohneKommentar(sw)), imStart: /<script[^>]+atelier/.test(h) });
}

/* Die Android-App liefert sich aus dem Paket aus: Was android/build.sh nicht mitnimmt, gibt es dort nicht. Gefahren werden die echten Zeilen, ohne Android-Werkzeuge */
function paket() {
  const bau = fs.readFileSync(path.join(W, 'android', 'build.sh'), 'utf8'), m = bau.match(/^for f in "\$REPO"\/assets\/atelier[\s\S]*?^done$/m), ziel = fs.mkdtempSync(path.join(require('os').tmpdir(), 'at-paket-')), f = []; let n = 0;
  if (!m) f.push('android/build.sh nennt das Atelier nicht');
  else {
    try { require('child_process').execFileSync('bash', ['--norc', '-ec', m[0]], { stdio: 'pipe', env: { PATH: process.env.PATH, REPO: W, BAU: ziel } }); } catch (e) { f.push('die Zeilen scheitern: ' + e.message.split('\n')[0]); }
    for (const d of fs.readdirSync(ORT)) { const z = path.join(ziel, 'assets', 'www', 'assets', 'atelier', '1', d); if (!fs.existsSync(z)) f.push(d + ' fehlt im Paket'); else if (!fs.readFileSync(z).equals(fs.readFileSync(path.join(ORT, d)))) f.push(d + ' ist im Paket eine andere'); else n++; }
  }
  fs.rmSync(ziel, { recursive: true, force: true }); fall('AT12 · Die Android-App nimmt jede Datei des Ateliers mit, am selben Weg und byte-gleich', !f.length, f.length ? f.join(' · ') : n + ' Dateien');
}

/* ------------------------------------------------------------------ Browser */
const BUEHNE = 'file://' + path.join(__dirname, 'atelier', 'buehne.html');
let br, konsole = [];
/* Warten, wie es auf jedem Rechner gilt: so lange, wie die Uhr der ANSICHT dafür braucht. Feste Zeiten massen den Rechner und nicht das Atelier: In der CI zeigt die Software-Grafik in einer halben Sekunde
   manchmal kein einziges Bild, und acht Fälle waren rot, ohne dass etwas kaputt war. Steht die Uhr (angehaltenes Bild, Grafik weg, nichts offen), zählt die Zeit allein */
const WARTE = () => {
  // leer=1 (oder später window.__leer): Es wird gebaut, gerechnet und bedient wie sonst, nur nichts gemalt. Für Fälle, die Knöpfe, Texte und Wege messen: In der Software-Grafik kostet das Malen mehr als alles andere zusammen
  window.__leer = /[?&]leer=1/.test(location.search);
  for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext].filter(Boolean).map(x => x.prototype)) for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const malt = P[n]; if (malt) P[n] = function () { if (!window.__leer) malt.apply(this, arguments); }; }
  const lage = () => { const A = window.GSAtelier, p = A && A.offen && A._pruef ? A._pruef() : null; return p && p.zaehler && p.zaehler.laeuft ? p : null; };
  window.__warte = (ms) => new Promise((gut) => { const vor = lage(), t0 = Date.now(), nach = () => { const p = lage(), t = Date.now() - t0;
    if (t >= ms && (!p || !vor || p.zaehler.uhr < vor.zaehler.uhr || p.zaehler.uhr - vor.zaehler.uhr >= ms / 1100) || t > ms + 90000) gut(1); else setTimeout(nach, Math.max(4, Math.min(50, ms - t))); }; setTimeout(nach, ms); });
  // Bis die Kamera steht: drei Bilder hintereinander, zwischen denen sich nichts mehr bewegt, was ein Fall messen könnte
  window.__ruhe = () => new Promise((gut) => { let vor = null, gleich = 0, bild = -1; const t0 = Date.now(), nach = () => { const p = lage(); if (!p || Date.now() - t0 > 90000) return gut(!p);
    if (p.zaehler.bilder !== bild) { const k = p.kamera; bild = p.zaehler.bilder; gleich = vor && !p.flug && Math.abs(k.winkel - vor.winkel) < 0.004 && Math.abs(k.hoehe - vor.hoehe) < 0.004 && Math.abs(Math.log(k.abstand / vor.abstand)) < 2e-5 && Math.hypot(...k.auf.map((v, i) => v - vor.auf[i])) < 2e-5 * k.abstand ? gleich + 1 : 0; vor = k; }
    if (gleich >= 3) gut(true); else setTimeout(nach, 8); }; nach(); });
};
const warte = (s, ms) => s.evaluate((ms) => window.__warte(ms), ms);
async function seite(frage, sicht, mehr) {
  const c = await br.newContext(Object.assign({ viewport: sicht || { width: 412, height: 915 }, hasTouch: true, isMobile: true, locale: 'de-CH' }, mehr || {})), s = await c.newPage();
  s.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) konsole.push(m.text().slice(0, 300)); });
  s.on('pageerror', e => konsole.push('Seite: ' + e.message)); s.on('requestfailed', r => { if (!/\/s-[a-z0-9-]+\.js$/.test(r.url())) konsole.push('laden: ' + r.url()); });
  s.setDefaultTimeout(120000); await s.addInitScript(WARTE); await s.addInitScript(MITHOEREN); await s.goto(BUEHNE + '?' + frage); return s;
}
const offen = (s) => s.waitForFunction(() => window.__bereit);
const pruef = (s) => s.evaluate(() => window.GSAtelier._pruef());
const schliess = async (s) => { try { await s.context().close(); } catch (e) { /* schon zu */ } };

/* Hilfen in der Seite: ein kleines Abbild der Bühne lesen (im selben Schritt wie das Zeichnen), zwei Abbilder vergleichen */
const HILFEN = () => {
  window.__bild = function (zeit, breit) {
    window.GSAtelier._still(zeit); const c = document.querySelector('#gs-atelier canvas'), k = document.createElement('canvas'); k.width = breit || 96; k.height = Math.round(k.width * c.height / c.width);
    const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, k.width, k.height); return { b: k.width, h: k.height, d: x.getImageData(0, 0, k.width, k.height).data };
  };
  window.__anders = function (a, b) { let n = 0; for (let i = 0; i < a.d.length; i += 4) if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > 18) n++; return Math.round(n / (a.d.length / 4) * 10000) / 100; };
  // Bildpunkte, die nur diesem Stoff gehören (in jedem Bild eines anderen Stoffs sehen sie anders aus) UND die Farbe seines Knopfs tragen. Licht und Elektronen
  // zeichnen additiv, vor Hellem werden sie weiss: Für sie zählt nur das Erste
  const hsv = (r, g, b) => { const M = Math.max(r, g, b), d = M - Math.min(r, g, b); let h = 0; if (d) h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, M ? d / M : 0, M / 255]; };
  window.__eigen = function (a, andere, farbe, jede) {
    const q = hsv(...[1, 3, 5].map(i => parseInt(farbe.slice(i, i + 2), 16))), d = a.d; let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (!andere.every(o => Math.abs(d[i] - o.d[i]) + Math.abs(d[i + 1] - o.d[i + 1]) + Math.abs(d[i + 2] - o.d[i + 2]) > 45)) continue;
      if (jede) { n++; continue; } const h = hsv(d[i], d[i + 1], d[i + 2]); if (q[1] < 0.2 ? h[1] < 0.25 && h[2] > 0.4 : Math.abs(((h[0] - q[0] + 540) % 360) - 180) < 20 && h[1] > 0.25 && h[2] > 0.45) n++;
    }
    return n;
  };
  // Wie viel ist zu sehen? Anteil der Bildpunkte, die sich vom Grund (Median der Ränder) abheben, und wie viele Helligkeiten vorkommen
  window.__inhalt = function (a) {
    const hell = []; for (let i = 0; i < a.d.length; i += 4) hell.push(a.d[i] * .3 + a.d[i + 1] * .59 + a.d[i + 2] * .11);
    const sort = hell.slice().sort((x, y) => x - y), g = sort[sort.length >> 3], s = new Set(hell.map(x => x >> 3)); return { anteil: Math.round(hell.filter(x => Math.abs(x - g) > 10).length / hell.length * 100), toene: s.size };
  };
};

async function alleTexte() {
  const s = await seite('auto=0'); await s.waitForFunction(() => window.GSAtelier && window.GSAtelier.oeffnen);
  for (const d of ['helfer.js', 'reisen.js', ...PLAN.map(x => 's-' + x + '.js')]) if (fs.existsSync(path.join(ORT, d))) await s.addScriptTag({ path: path.join(ORT, d) });
  const r = await s.evaluate(() => { const A = window.GSAtelier; return { T: A._texte, S: Object.keys(A._szenen).map(k => { const d = A._szenen[k]; return { id: k, reihe: d.reihe, breite: d.breite, eltern: d.eltern || null, titel: d.titel, satz: d.satz, mehr: d.mehr || null, quellen: d.quellen || [] }; }), R: A._reisen }; });
  await schliess(s); return r;
}

async function texte(bau) {
  const { T, S, R } = await alleTexte(), f = [], de = (k) => (T[k] || {}).de || '';
  for (const k in T) for (const l of SPRACHEN) {
    const t = T[k][l]; if (typeof t !== 'string' || !t.trim()) { f.push(k + ' ohne ' + l); continue; }
    if (t !== t.trim() || / {2}/.test(t)) f.push(k + '/' + l + ': Leerzeichen'); if (/\u00c3[\u0080-\u00bf]|\u00c2[\u0080-\u00bf]|\u00e2\u20ac|\ufffd|undefined|\[object/.test(t)) f.push(k + '/' + l + ': „' + t.slice(0, 40) + '“');
    if (l === 'de' && /ß/.test(t)) f.push(k + ': ß');
  }
  fall('AT4 · Jeder Text steht in fünf Sprachen da, sauber geschrieben, Deutsch ohne ß', !f.length && Object.keys(T).length > 200, f.length ? f.slice(0, 14).join(' · ') + ' (' + f.length + ')' : Object.keys(T).length + ' Texte');
  const lang = []; const kurz = (k, max, was) => { for (const l of SPRACHEN) { const t = (T[k] || {})[l] || ''; if (t.length > max) lang.push(k + '/' + l + ' ' + was + ' ' + t.length + '>' + max); } };
  const nenn = new Set();
  for (const x of S) { kurz(x.titel, 28, 'Titel'); kurz(x.satz, 170, 'Satz'); [x.titel, x.satz, x.mehr, ...x.quellen].filter(Boolean).forEach(k => nenn.add(k)); }
  for (const b of bau) { for (const t of b.teile) { kurz(t.titel, 32, 'Teil'); kurz(t.satz, 170, 'Satz'); [t.titel, t.satz, t.mehr].filter(Boolean).forEach(k => nenn.add(k)); } for (const r of b.regler) { [r.titel, ...r.werte].filter(Boolean).forEach(k => { nenn.add(k); kurz(k, 26, 'Regler'); }); } }
  for (const r of R) { [r.titel, r.satz].forEach(k => nenn.add(k)); kurz(r.titel, 32, 'Reise'); r.schritte.forEach(x => { nenn.add(x.satz); kurz(x.satz, 190, 'Schritt'); }); }
  const fehlt = [...nenn].filter(k => !T[k]);
  fall('AT5 · Jeder Schlüssel hat seinen Text, und kein Text ist zu lang für den schmalsten Bildschirm', !lang.length && !fehlt.length, lang.concat(fehlt.map(k => 'ohne Text: ' + k)).slice(0, 16).join(' · ') || nenn.size + ' Schlüssel benutzt');
  // Kein Modell sagt etwas über Essen, Gift oder Heilung — in keiner Sprache. Die Pilzszenen sagen, wer entscheidet.
  const TABU = { de: /(^|[^a-zäöüß])(un)?essbar|giftig|geniessbar|speisepilz|heilpflanze|heilend|heilt\b|heilkraft|schmackhaft|lecker|tödlich/i, fr: /comestible|v[ée]n[ée]neu|toxique|mortel|m[ée]dicinal/i, it: /commestibil|velenos|tossic|mortal|medicinal/i, en: /edible|poison|toxic|deadly|medicinal/i, es: /comestible|venenos|t[óo]xic|mortal|medicinal/i };
  const tabu = []; for (const k in T) for (const l of SPRACHEN) { const m = String(T[k][l] || '').match(TABU[l]); if (m) tabu.push(k + '/' + l + ' „' + m[0] + '“'); }
  fall('AT6 · Kein Wort über Essbarkeit, Gift oder Heilwirkung, in keiner Sprache', !tabu.length, tabu.slice(0, 12).join(' · '));
  const KONTROLLE = { de: /Pilzkontrolle/, fr: /contrôler/, it: /controllare/, en: /inspected/, es: /punto de control/ }, wort = T.k_pilz_hinweis || {};
  const ohne = SPRACHEN.filter(l => !KONTROLLE[l].test(wort[l] || '')); const doppelt = S.filter(x => x.reihe === 'pilz' && /Pilzkontrolle/.test(de(x.satz) + de(x.mehr))).map(x => x.id);
  fall('AT7 · Der Satz „Ein Modell ersetzt keine Bestimmung“ nennt in jeder Sprache die Kontrolle, und keine Pilz-Ansicht wiederholt ihn (dass er ganz dasteht, misst AT68)', !ohne.length && !doppelt.length, [ohne.join(' '), doppelt.join(' ')].filter(Boolean).join(' · doppelt: '));
  const w = [], von = Object.fromEntries(S.map(x => [x.id, x]));
  for (const id of PLAN) if (!von[id]) w.push('fehlt: ' + id);
  for (const x of S) { if (!x.quellen.length) w.push(x.id + ' ohne Quelle'); if (x.eltern && !von[x.eltern]) w.push(x.id + ': Eltern ' + x.eltern + ' gibt es nicht'); if (x.eltern && von[x.eltern] && von[x.eltern].breite <= x.breite) w.push(x.id + ' ist nicht kleiner als ' + x.eltern); if (!['pflanze', 'pilz'].includes(x.reihe)) w.push(x.id + ': Reihe ' + x.reihe); }
  for (const b of bau) for (const t of b.teile) if (t.tiefer) { if (!von[t.tiefer]) w.push(b.id + '/' + t.id + ' → ' + t.tiefer + ' gibt es nicht'); else if (von[t.tiefer].breite > von[b.id].breite) w.push(b.id + '/' + t.id + ' → ' + t.tiefer + ' ist grösser statt kleiner'); }
  const erreicht = new Set(['baum', 'pilz']); for (let i = 0; i < 9; i++) for (const b of bau) if (erreicht.has(b.id)) b.teile.forEach(t => t.tiefer && erreicht.add(t.tiefer));
  for (const id of PLAN) if (!erreicht.has(id)) w.push(id + ' ist von Baum oder Pilz aus nicht zu erreichen');
  fall('AT8 · Der Weg hinein geht auf: jede Ansicht ist zu erreichen, jedes Ziel gibt es, hinein wird das Bild nie grösser; jede nennt Quellen', !w.length, w.slice(0, 14).join(' · ') || S.length + ' Ansichten');
  fall('AT9 · Es gibt die sechs Reisen: Licht, Sauerstoff, Wasser, Blüte, Spore, Pilznetz', ['licht', 'sauerstoff', 'wasser', 'bluete', 'spore', 'netz'].every(id => R.some(r => r.id === id)), R.map(r => r.id + ' (' + r.schritte.length + ')').join(' · '));
}

/* ------------------------------------------------------------------ Szenen */
async function eineSzene(id) {
  const f = [], aus = { id, teile: [], regler: [], zeile: '' };
  const s = await seite('auto=0&still=1&dpr=0.5&szene=' + id, { width: 412, height: 780 });
  try {
    await s.evaluate(HILFEN);
    // Budget auf drei Stufen; auf der höchsten auch Rechenzeit und Speicher je Bild
    const mass = [];
    for (const stufe of [0, 1, 2]) {
      const r = await s.evaluate(async ([st, sz]) => { const H0 = window.GSAtelier.H; if (H0) { H0._tex = {}; H0._halb = {}; } const o = await window.__oeffne({ _fest: { stufe: st, dpr: 0.5 } }); if (!o.ok || o.ohne3d) return { nein: o }; const b = window.__bild(3), p = window.GSAtelier._pruef(), z = p.zaehler;
        let rz = 0, neu = 0; if (st === 2) { rz = window.GSAtelier._rechenzeit(200); const m = performance.memory; if (m && window.gc) { const je = []; for (let k = 0; k < 3; k++) { window.gc(); const v = m.usedJSHeapSize; window.GSAtelier._rechenzeit(120); je.push((m.usedJSHeapSize - v) / 120); } neu = Math.min(...je); } }
        const da = Object.keys(window.GSAtelier.H._tex).filter(k => /^[a-z]+_\d+$/.test(k)).map(k => k.split('_')[0]).sort().join(' '), soll = (window.GSAtelier._szenen[sz].flaechen || []).slice().sort().join(' '); window.GSAtelier.schliessen(); const q = window.GSAtelier._pruef();
        return { dreiecke: z.dreiecke, aufrufe: z.aufrufe, bau: z.bauMs, inhalt: window.__inhalt(b), rz: Math.round(rz * 100) / 100, neu: Math.round(neu), fehler: p.fehler, texte: p.fehlendeTexte, rest: q.rest, flaechen: da === soll ? '' : 'braucht die Oberflächen „' + da + '“, angemeldet sind „' + soll + '“' }; }, [stufe, id]);
      if (r.nein) { f.push('öffnet nicht: ' + JSON.stringify(r.nein)); return { f, aus }; }
      mass.push(r); if (r.flaechen) f.push('Stufe ' + stufe + ': ' + r.flaechen); if (r.dreiecke > BUDGET[stufe]) f.push('Stufe ' + stufe + ': ' + r.dreiecke + ' Dreiecke > ' + BUDGET[stufe]); if (r.aufrufe > AUFRUFE) f.push('Stufe ' + stufe + ': ' + r.aufrufe + ' Zeichenaufrufe > ' + AUFRUFE);
      if (r.fehler.length) f.push('Stufe ' + stufe + ': ' + r.fehler.join(' | ')); if (r.texte.length) f.push('ohne Text: ' + r.texte.join(' ')); if (r.inhalt.anteil < 6 || r.inhalt.toene < 6) f.push('Stufe ' + stufe + ': fast leeres Bild ' + JSON.stringify(r.inhalt));
      if (!r.rest || r.rest.geometrien || r.rest.texturen) f.push('Stufe ' + stufe + ': nach dem Schliessen bleibt ' + JSON.stringify(r.rest));
    }
    // Jeder Schatter der drei Stufen, so wie ihn die Grafik bekommt: AT71 liest die Regel daran ab
    const quellen = await s.evaluate(() => [...new Set(window.__schatter)]); aus.schatter = [quellen.length, quellen.map(q => [(q.match(/#define SHADER_NAME (\w+)/) || [])[1] || 'eigener', nachDiscard(q)]).filter(x => x[1].length).map(([wer, was]) => id + ' ' + wer + ': ' + [...new Set(was)].map(w => was.filter(y => y === w).length + '× ' + w).join(' '))];
    if (mass[2].rz > 6) f.push('Rechenzeit je Bild ' + mass[2].rz + ' ms'); if (mass[2].neu > 4096) f.push('legt je Bild ' + mass[2].neu + ' Bytes neu an');
    // Zweimal gebaut ist zweimal dasselbe Bild; jeder Reglerwert und jeder Stoff verändert es
    const r = await s.evaluate(async () => {
      const A = window.GSAtelier, auf = (regler) => window.__oeffne({ _fest: { stufe: 0, dpr: 0.5 }, regler: regler || {} }), aus = { regler: [], stoffe: [], fehler: [] };
      const lies = () => { const p = A._pruef(); p.fehler.forEach(x => aus.fehler.push(x)); return p; };
      await auf(); const a = window.__bild(5), p0 = lies(); A.schliessen(); await auf(); const b = window.__bild(5); aus.gleich = window.__anders(a, b);
      aus.liste = p0.reglerListe; aus.stoffeListe = p0.stoffe;
      // Folgen misst man an einer gleich alten Ansicht: Die Teilchen wandern von Bild zu Bild, und ohne den Vergleich gälte jede Bewegung als Wirkung
      A.schliessen(); const nach = async (st) => { await auf(); window.__bild(5); if (st) A._tu('folge', st); window.__bild(5.6); const x = []; for (let z = 5.8; z < 12; z += 0.9) x.push(window.__bild(z, 206)); lies(); A.schliessen(); return x; };
      // Das Licht der Bühne sinkt bei jedem Stoff: Ob die Szene DIESEN Stoff hervorhebt, zeigt erst der Vergleich mit den anderen
      if (p0.stoffe.length) { const ohne = await nach(null), b1 = []; for (const st of p0.stoffe) b1.push(await nach(st)); p0.stoffe.forEach((st, i) => {
        const je = b1.length > 1 ? b1[i].map((x, k) => window.__eigen(x, b1.filter((_, j) => j !== i).map(y => y[k]), A.H.farbe[st], st === 'licht' || st === 'elektron')) : null;
        aus.stoffe.push([st, window.__anders(ohne[0], b1[i][0]), je && je.filter(n => n >= 6).length, je && je.length, je && Math.max(...je)]); }); }
      for (const g of p0.reglerListe) {
        const start = p0.regler[g.id], werte = g.art === 'wahl' ? g.werte : g.art === 'schalter' ? [true, false] : [g.min, (g.min + g.max) / 2, g.max];
        for (const w of werte) { if (w === start || (typeof w === 'number' && Math.abs(w - start) < (g.max - g.min) * 0.12)) continue; await auf({ [g.id]: w }); const x = window.__bild(5), q = lies(); aus.regler.push([g.id, String(w), window.__anders(a, x), window.__inhalt(x).anteil, q.regler[g.id] === w || Math.abs(q.regler[g.id] - w) <= (g.schritt || 0.01)]); A.schliessen(); }
      }
      return aus;
    });
    if (r.gleich > 0.4) f.push('zweimal gebaut, zweimal verschieden (' + r.gleich + ' %)'); r.fehler.forEach(x => f.push('Fehler: ' + x));
    if (!r.liste.length) f.push('kein Regler');
    for (const [g, w, d, i, an] of r.regler) { if (!an) f.push('Regler ' + g + '=' + w + ' kommt nicht an'); if (d < 0.25) f.push('Regler ' + g + '=' + w + ' ohne sichtbare Wirkung (' + d + ' %)'); if (i < 3) f.push('Regler ' + g + '=' + w + ': fast leeres Bild (' + i + ' %)'); }      // eine leere Bühne hat höchstens 1 %, der dünnste Inhalt (ein Stamm von fünf Jahren) 4 %
    for (const [st, d, da, von, best] of r.stoffe) {
      if (d < 1) f.push('Stoff ' + st + ': das Bild bleibt, wie es war (' + d + ' %)');
      if (von && (da < von * 0.6 || best < 10)) f.push('Wer dem Stoff ' + st + ' folgt, sieht ihn in der Farbe seines Knopfs in ' + da + ' von ' + von + ' Bildern (höchstens ' + best + ' Punkte)');
    }
    aus.regler = r.liste;
    // Jedes Teil: angewählt steht es frei über dem Blatt, das Bild zeigt etwas, und die Kamera steckt nicht in einer Wand
    const t = await s.evaluate(async () => {
      const A = window.GSAtelier, aus = []; await window.__oeffne({ _fest: { stufe: 0, dpr: 0.5 } }); window.__bild(3); const p0 = A._pruef();
      for (const x of p0.teile) {
        A._tu('teil', x.id); const b = window.__bild(3.2), p = A._pruef(), y = p.teile.find(z => z.id === x.id), bl = document.querySelector('.ga-blatt').getBoundingClientRect(), ko = document.querySelector('.ga-kopf').getBoundingClientRect(), na = document.querySelector('.ga-teil.ga-gewaehlt .ga-name'), nr = na ? na.getBoundingClientRect() : null;
        aus.push({ id: x.id, name: x.name, x: y.x, y: y.y, sicht: y.sichtbar, blass: y.blass, frei: y.y > ko.bottom - 6 && y.y < bl.top + 6 && y.x > 4 && y.x < innerWidth - 4, nameDrin: !!nr && nr.left >= -0.5 && nr.right <= innerWidth + 0.5, inhalt: window.__inhalt(b), blattHoch: Math.round(bl.height / innerHeight * 100), fehler: p.fehler.length });
      }
      A.schliessen(); return aus;
    });
    for (const x of t) { if (!x.sicht || x.blass) f.push('Teil ' + x.id + ' ist angewählt nicht zu sehen'); if (!x.frei) f.push('Teil ' + x.id + ' liegt nicht frei (' + x.x + '|' + x.y + ')'); if (!x.nameDrin) f.push('Teil ' + x.id + ': Name ragt hinaus'); if (x.inhalt.anteil < 6 || x.inhalt.toene < 5) f.push('Teil ' + x.id + ': fast leeres Bild ' + JSON.stringify(x.inhalt)); if (x.blattHoch > 52) f.push('Teil ' + x.id + ': Blatt ' + x.blattHoch + ' % hoch'); if (x.fehler) f.push('Teil ' + x.id + ': Fehler'); }
    if (t.length < 4) f.push('nur ' + t.length + ' Teile');
    // Auf dem kleinsten Bildschirm bleibt das Blatt klein genug. Dass kein Satz gekürzt ist und der Hinweis bei einem Pilz ganz dasteht, misst AT68 auf elf Bildschirmen
    await s.setViewportSize({ width: 320, height: 568 });
    const k = await s.evaluate(async () => { window.__leer = true;      // ab hier zählen nur noch Blatt und Knöpfe
      const aus = []; for (const sp of ['de', 'fr', 'es']) { await window.__oeffne({ _fest: { stufe: 0, dpr: 0.3 }, sprache: sp }); window.GSAtelier._still(1); await new Promise(r => setTimeout(r, 60)); const b = document.querySelector('.ga-blatt').getBoundingClientRect(); aus.push([sp, Math.round(b.height / innerHeight * 100)]); window.GSAtelier.schliessen(); } return aus; });
    // Jeder Regler und jeder Stoff ist zu erreichen: ganz im Bild oder durch Schieben SEINER Zeile, gross genug, keiner über einem anderen; höchstens zwei Zeilen
    for (const [w, h] of [[412, 780], [360, 640], [320, 568]]) {
      await s.setViewportSize({ width: w, height: h });
      const g = await s.evaluate(async () => {
        const aus = []; for (const sp of ['de', 'fr', 'it']) { await window.__oeffne({ _fest: { stufe: 0, dpr: 0.2 }, sprache: sp }); window.GSAtelier._still(1); await new Promise(r => setTimeout(r, 50));
          for (const z of document.querySelectorAll('.ga-reihe')) { if (z.hidden) continue; const k = [...z.querySelectorAll('.ga-chip,input,legend,label')], q = k.map(x => x.getBoundingClientRect());
            for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) if (Math.min(q[i].right, q[j].right) - Math.max(q[i].left, q[j].left) > 3 && Math.min(q[i].bottom, q[j].bottom) - Math.max(q[i].top, q[j].top) > 3) aus.push(sp + ' „' + (k[i].textContent || 'Schieber') + '“ liegt über „' + (k[j].textContent || 'Schieber') + '“');
            if (z.classList.contains('ga-regler') && new Set(q.filter(x => x.height > 30).map(x => Math.round(x.top / 12))).size > 2) aus.push(sp + ' mehr als zwei Zeilen Regler');
            k.forEach((x) => { if (!x.matches('.ga-chip,input')) return; x.scrollIntoView({ inline: 'nearest', block: 'nearest' }); let v = z.parentNode, fremd = false; while (v && v.nodeType === 1) { if (v.scrollLeft) { fremd = true; v.scrollLeft = 0; } v = v.parentNode; }
              const r = x.getBoundingClientRect(), n = (x.textContent || x.getAttribute('aria-label')); if (fremd || r.left < -1 || r.right > innerWidth + 1) aus.push(sp + ' „' + n + '“ ist nicht zu erreichen'); if (r.height < 39 || r.width < 44) aus.push(sp + ' „' + n + '“ ist ' + Math.round(r.width) + '×' + Math.round(r.height)); }); z.scrollLeft = 0; }
          window.GSAtelier.schliessen(); }
        return aus; });
      g.slice(0, 4).forEach(x => f.push(w + ' px ' + x));
    }
    for (const [sp, hoch] of k) if (hoch > 52) f.push(sp + ' 320 px: Blatt ' + hoch + ' %');
    aus.zeile = mass.map((m, i) => 'Stufe ' + i + ' ' + m.dreiecke + '/' + m.aufrufe).join(' · ') + ' · Rechnen ' + mass[2].rz + ' ms · neu je Bild ' + mass[2].neu + ' B · Bau ' + mass[2].bau + ' ms · ' + t.length + ' Teile · Regler ' + r.regler.map(x => x[0] + '=' + x[1] + ' ' + x[2] + '%').join(' ') + ' · Stoffe ' + r.stoffe.map(x => x[0] + (x[3] ? ' ' + x[2] + '/' + x[3] + ' ' + x[4] : '')).join(' ');
  } catch (e) { f.push('Prüfung abgebrochen: ' + e.message.split('\n')[0]); }
  await schliess(s); return { f, aus };
}

/* Teile und Regler aller Szenen mit ihren Schlüsseln lesen (für die Texte): gebaut wird auf der kleinsten Stufe, gezeichnet nichts */
async function bauplaene() {
  const s = await seite('auto=0&still=1&stufe=0&dpr=0.3&leer=1', { width: 320, height: 480 });
  const r = await s.evaluate(async (plan) => {
    const A = window.GSAtelier, aus = [];
    for (const id of plan) {
      const o = await window.__oeffne({ szene: id }); if (!o.ok) { aus.push({ id, teile: [], regler: [], nein: o.grund || true }); try { A.schliessen(); } catch (e) { /* war nie offen */ } continue; }
      const d = A._bauplan ? A._bauplan() : { teile: [], regler: [] }; aus.push({ id, teile: d.teile, regler: d.regler, stoffe: d.stoffe }); A.schliessen();
    }
    return aus;
  }, PLAN); await schliess(s); return r;
}

async function reisen(bau) {
  const { R } = await alleTexte(), f = [], von = Object.fromEntries(bau.map(b => [b.id, b]));
  for (const r of R) r.schritte.forEach((x, i) => {
    const wo = r.id + ' ' + (i + 1), b = von[x.szene]; if (!b) return f.push(wo + ': Ansicht ' + x.szene); if (x.teil && !b.teile.some(t => t.id === x.teil)) f.push(wo + ': Teil ' + x.szene + '/' + x.teil);
    if (x.folge && !(b.stoffe || []).includes(x.folge)) f.push(wo + ': Stoff ' + x.folge + ' in ' + x.szene);
    for (const g in x.regler || {}) { const d = b.regler.find(z => z.id === g), w = x.regler[g]; if (!d) f.push(wo + ': Regler ' + x.szene + '/' + g); else if (d.art === 'wahl' ? !d.ids.includes(w) : d.art === 'schalter' ? typeof w !== 'boolean' : !(w >= d.min && w <= d.max)) f.push(wo + ': Reglerwert ' + g + '=' + w); }
  });
  fall('AT10 · Jeder Reiseschritt meint eine Ansicht, ein Teil, einen Regler und einen Stoff, die es gibt', !f.length, f.slice(0, 14).join(' · ') || R.map(r => r.id + ' ' + r.schritte.length).join(' · '));
  const nicht = [];
  const offene = R.slice(), geh = async () => { while (offene.length) await eine(offene.shift()); }, eine = async (r) => {
    const s = await seite('szene=' + r.schritte[0].szene + '&stufe=0&dpr=0.3&ruhig=1&sprache=fr&leer=1', { width: 360, height: 640 });
    try {
      await offen(s); await s.evaluate((id) => window.GSAtelier._tu('reise', id), r.id);
      for (let i = 0; i < r.schritte.length; i++) {
        const x = r.schritte[i];
        const da = await s.waitForFunction(([sz, te]) => { const p = window.GSAtelier._pruef(); return p.szene === sz && !p.flug && (!te || p.teil === te); }, [x.szene, x.teil || null]).then(() => true, () => false);
        const p = await pruef(s); if (!da || p.modus !== 'reise') { nicht.push(r.id + ' ' + (i + 1) + ': ' + JSON.stringify([p.szene, p.teil, p.modus])); break; }
        for (const g in x.regler || {}) if (p.regler[g] !== x.regler[g]) nicht.push(r.id + ' ' + (i + 1) + ': ' + g + ' steht auf ' + p.regler[g]);
        if (p.fehler.length) nicht.push(r.id + ' ' + (i + 1) + ': ' + p.fehler[0]);
        await s.evaluate(() => { const b = document.querySelector('.ga-fuss .ga-haupt'); if (b) b.click(); });
      }
      await warte(s, 150); const p = await pruef(s); if (p.modus === 'reise') nicht.push(r.id + ' endet nicht');
    } catch (e) { nicht.push(r.id + ': ' + e.message.split('\n')[0]); }
    await schliess(s);
  };
  await Promise.all([geh(), geh()]);
  fall('AT11 · Jede Reise lässt sich bis zum Ende gehen und kommt bei jedem Schritt an', !nicht.length, nicht.slice(0, 8).join(' · '));
}

module.exports = { fall, seite, offen, pruef, schliess, warte, HILFEN, WARTE, W, ORT, PLAN };

/* Alles auf einmal läuft in zwei Reihen nebeneinander, jede mit eigenem Browser: Die Software-Grafik rechnet je Browser auf einem Faden, und so kostet der ganze Prüfstand halb so viel Zeit */
async function inZweiReihen() {
  const halb = PLAN.length >> 1, S1 = ['szenen=' + PLAN.slice(0, halb)], S2 = ['szenen=' + PLAN.slice(halb)], K = ['ware', 'texte', 'kern'], A = ['reisen', 'app'], aus = new Map(), zeiten = [];
  const kind = (a) => new Promise((gut) => {
    const k = require('child_process').spawn(process.execPath, [__filename, ...a], { stdio: ['ignore', 'pipe', 'pipe'] }); let t = '';
    k.stdout.on('data', (d) => { t += d; }); k.stderr.on('data', (d) => { t += d; }); k.on('error', (e) => { t += e.message; gut(); }); k.on('close', () => { aus.set(a, t); gut(); });
  });
  await Promise.all([[S1, K], [S2, A]].map(async (reihe) => { for (const a of reihe) await kind(a); }));
  for (const a of [K, S1, S2, A]) {
    const t = aus.get(a) || '', ende = t.match(/Fälle gesamt: (\d+) · kaputt: (\d+)/);
    const lang = t.match(/\n {2}Dauer: (\[.*\])\n/); if (lang) { const [was, s, je] = JSON.parse(lang[1]); zeiten.push(was.replace(/^szenen=.*/, 'Ansichten') + ' ' + s + ' s'); dauer.push(...je); }
    console.log(t.replace(/\n {2}Dauer: .*/, '').replace(/\n\s*Fälle gesamt: .*\s*$/, '').trimEnd());
    if (!ende) { fall('Gruppe „' + a.join(' ') + '“ kam nicht bis zum Ende', false, t.slice(-300)); continue; }
    n += Number(ende[1]); rot += Number(ende[2]);
  }
  console.log('\n  Dauer: ' + Math.round((Date.now() - seit) / 1000) + ' s (' + zeiten.join(' · ') + ') · am längsten: ' + dauer.sort((x, y) => y[1] - x[1]).slice(0, 8).map(x => x.join(' ') + ' s').join(' · '));
}

(async () => {
  if (require.main !== module) return;
  if (!ARG.length) { await inZweiReihen(); console.log('  Fälle gesamt: ' + n + ' · kaputt: ' + rot); process.exit(rot ? 1 : 0); }
  if (will('ware')) { ware(); paket(); }
  if (['texte', 'szenen', 'reisen', 'kern', 'app'].some(will)) {
    br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
    try {
      const bau = will('texte') || will('reisen') ? await bauplaene() : null;
      if (will('texte')) await texte(bau);
      if (will('szenen')) {
        const liste = PLAN.filter(id => !NUR.length || NUR.includes(id)), warte = liste.slice(), erg = {};
        const lauf = async () => { while (warte.length) { const id = warte.shift(); const t0 = Date.now(); erg[id] = await eineSzene(id); dauer.push([id, Math.round((Date.now() - t0) / 1000)]); } };
        await Promise.all(Array.from({ length: Number(process.env.GS_GLEICH || 2) }, lauf));
        for (const id of liste) { const { f, aus } = erg[id]; fall('AT20 · Ansicht ' + id + ' · Budget, gleiches Bild, jedes Teil frei, jeder Regler und Stoff wirkt, nichts bleibt zurück', !f.length, f.length ? f.slice(0, 14).join(' · ') : aus.zeile); }
        const sch = liste.map(id => erg[id].aus.schatter || [0, [id + ': nicht gelesen']]), zahl = sch.reduce((x, y) => x + y[0], 0), flackert = sch.flatMap(x => x[1]);
        fall('AT71 · Kein Schatter liest nach dem Wegwerfen eines Bildpunkts noch eine Textur oder eine Ableitung: Der Wert wäre undefiniert, und die Schnittkante flackerte auf manchen Geräten, auch wenn alles stillsteht', !flackert.length && zahl >= liste.length * 8, flackert.length ? flackert.slice(0, 8).join(' · ') : zahl + ' Schatter in ' + liste.length + ' Ansichten auf drei Stufen');
      }
      if (will('reisen')) await reisen(bau);
      if (will('kern')) await require('./atelier/kern_faelle.js')({ fall, seite, offen, pruef, schliess, warte, HILFEN, PLAN, konsole, dauer });
      if (will('app')) await require('./atelier/app_faelle.js')({ fall, br, W, konsole, dauer, warte, WARTE });
      fall('AT90 · Kein Fehler in der Konsole, in keiner Gruppe', !konsole.length, [...new Set(konsole)].slice(0, 6).join(' · '));
    } catch (e) { fall('Prüfstand abgebrochen', false, e.stack.split('\n').slice(0, 3).join(' ')); }
    await br.close();
  }
  console.log('\n  Dauer: ' + JSON.stringify([ARG.join(' '), Math.round((Date.now() - seit) / 1000), dauer])); console.log('  Fälle gesamt: ' + n + ' · kaputt: ' + rot); process.exit(rot ? 1 : 0);
})();
