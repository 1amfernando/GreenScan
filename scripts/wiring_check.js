#!/usr/bin/env node
/**
 * wiring_check.js — prueft die Verdrahtung: fuehrt jeder Knopf irgendwohin?
 *
 * Warum das existiert: alle bisherigen Pruefstaende messen, wie die App
 * AUSSIEHT. Keiner prueft, ob das Angetippte auch ankommt. Ein
 *   <button onclick="gsMachWas()">
 * ohne dazugehoerige Funktion sieht vollkommen normal aus, misst sich
 * vollkommen normal — und tut beim Antippen nichts. In der Browser-Konsole
 * steht dann "gsMachWas is not defined", aber nur, wenn jemand tippt.
 *
 * Dieser Pruefstand loest die Namen VOR dem Antippen auf:
 *   1. jedes on*-Attribut im Dokument einsammeln,
 *   2. daraus die aufgerufenen Namen ziehen,
 *   3. gegen den tatsaechlichen Bindungsbereich pruefen (window + lokal).
 *
 * Was er NICHT kann: Namen finden, die erst zur Laufzeit entstehen
 * (window[name]()), und Knoepfe, die es im Ausgangszustand nicht gibt.
 * Deshalb baut er vorher jeden der elf Tabs auf und oeffnet danach jedes
 * Modal, das sich ohne Netz oeffnen laesst.
 *
 * Seit v33.133 Richtung 7: fuehrt eine Aufgaben-Erinnerung (Server-Push, lokale
 * Meldung, Glocke) zum Fenster „Heute" — und ein Test-Push oder Lesezeichen mit
 * derselben Adresse NICHT? (N1–N3 rechnen sw.js in Node, L1–L10 laden die Seite.)
 *
 *   node scripts/wiring_check.js
 */
const path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');

const TABS = ['home','garden','wissen','favs','search','social','market','recipes','remedies','map','scanner'];

const SEED = require('./_seed.js');

// Aus einem Attributwert die aufgerufenen Namen ziehen. Bewusst grob: lieber
// ein Name zuviel (der sich dann als vorhanden erweist) als einer zuwenig.
// Erfasst  foo(...)  und  foo.bar(...)  — beim zweiten wird foo geprueft.
// Zwei Sorten Falschmeldung mussten raus, bevor die Zahl etwas wert war:
//   1. Verkettungen — bei  foo(x).then(...)  oder  el.classList.add(...)
//      begann der Ausdruck mitten drin und „then"/„classList" wurden als
//      eigene Aufrufe gelesen. Der Rueckblick auf das Zeichen davor
//      (kein . ) ] Wortzeichen Anfuehrungszeichen) schliesst das aus.
//   2. Oertliche Namen — „var e=document.getElementById(…);if(e)e.focus()"
//      steht vollstaendig IM Attribut. Solche Namen erst gar nicht melden.
const NAMEN = `(wert) => {
  const oertlich = new Set();
  const dekl = /\\b(?:var|let|const)\\s+([A-Za-z_$][\\w$]*)/g;
  let d; while ((d = dekl.exec(wert))) oertlich.add(d[1]);
  // Auch Parameter eines Pfeilausdrucks im Attribut:  (e)=>…  bzw.  e=>…
  const pf = /(?:\\(([^)]*)\\)|([A-Za-z_$][\\w$]*))\\s*=>/g;
  let f; while ((f = pf.exec(wert))) (f[1] || f[2] || '').split(',')
    .forEach(t => { const n = t.trim().split(/[\\s=]/)[0]; if (n) oertlich.add(n); });

  const raus = new Set();
  const re = /(^|[^.\\w$)\\]'\"\`])([A-Za-z_$][\\w$]*)\\s*(?:\\.\\s*[\\w$]+\\s*)*\\(/g;
  let m;
  while ((m = re.exec(wert))) { if (!oertlich.has(m[2])) raus.add(m[2]); re.lastIndex--; }
  return [...raus];
}`;

// Schluesselwoerter und eingebaute Namen, die wie Aufrufe aussehen.
const IGNORIEREN = new Set([
  'if','for','while','switch','catch','return','typeof','function','new','delete',
  'void','in','of','do','else','try','throw','case','with','yield','await','this',
  'Array','Object','String','Number','Boolean','Math','JSON','Date','RegExp','Error',
  'Promise','Map','Set','parseInt','parseFloat','isNaN','encodeURIComponent',
  'decodeURIComponent','setTimeout','setInterval','clearTimeout','alert','confirm',
  'prompt','console','document','window','localStorage','sessionStorage','navigator',
  'event','fetch','requestAnimationFrame','queueMicrotask','structuredClone',
  // CSS-Funktionen: stehen in style-Zuweisungen innerhalb der Attribute und
  // sehen von aussen wie Aufrufe aus.
  'rgb','rgba','hsl','hsla','var','calc','url','translate','translateX','translateY',
  'scale','rotate','blur','clamp','min','max','cubic',
]);

(async () => {
  const datei = process.argv[2] || path.join(__dirname, '..', 'index.html');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport:{ width:412, height:915 } });
  const page = await ctx.newPage();
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message.split('\n')[0]));
  await page.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await page.addInitScript(SEED);
  await page.goto('file://' + path.resolve(datei), { waitUntil:'domcontentloaded', timeout:90000 });
  await page.waitForTimeout(3500);
  await page.evaluate(() => {
    try { document.documentElement.classList.remove('gs-preauth'); } catch (e) {}
    const o = document.getElementById('gs-onboarding');
    if (o) o.style.setProperty('display','none','important');
  });

  // Jeden Tab aufbauen, damit auch nachtraeglich erzeugte Knoepfe im Dokument
  // stehen. Eingesammelt wird nach JEDEM Tab, weil manche Ansichten sich
  // gegenseitig ersetzen.
  const gefunden = new Map();   // name -> {attr, wo, beispiel}
  const einsammeln = async (phase) => {
    const treffer = await page.evaluate(({ namenSrc, phase }) => {
      const zieh = eval('(' + namenSrc + ')');
      const raus = [];
      document.querySelectorAll('*').forEach(el => {
        for (const a of el.attributes) {
          if (!/^on[a-z]+$/.test(a.name)) continue;
          zieh(a.value).forEach(n => raus.push({
            name: n, attr: a.name, phase,
            wo: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
                (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : ''),
            txt: (el.textContent || '').trim().slice(0, 40),
          }));
        }
      });
      return raus;
    }, { namenSrc: NAMEN, phase });
    treffer.forEach(t => { if (!gefunden.has(t.name)) gefunden.set(t.name, t); });
  };

  await einsammeln('start');
  for (const t of TABS) {
    try { await page.evaluate(t => { if (typeof switchTab === 'function') switchTab(t); }, t); } catch (_) {}
    await page.waitForTimeout(500);
    await einsammeln(t);
  }

  // Jetzt aufloesen — im Seitenkontext, damit auch Funktionen zaehlen, die
  // nicht an window haengen, aber im Bindungsbereich des Inline-Skripts
  // stehen. Genau so loest der Browser einen on*-Aufruf auf.
  const namen = [...gefunden.keys()].filter(n => !IGNORIEREN.has(n));
  const stand = await page.evaluate(namen => namen.map(n => {
    let art = 'FEHLT';
    try {
      // Wie ein on*-Attribut: erst der Bindungsbereich, dann window.
      const w = eval('typeof ' + n);
      art = (w === 'undefined') ? 'FEHLT' : w;
    } catch (e) { art = 'FEHLT'; }
    return { n, art };
  }), namen);

  const kaputt = stand.filter(s => s.art === 'FEHLT');
  const keineFunktion = stand.filter(s => s.art !== 'FEHLT' && s.art !== 'function');

  console.log('=== ' + path.basename(datei));
  console.log('  on*-Aufrufe gepruefte Namen:', namen.length);
  console.log('  JS-Fehler beim Aufbau:', fehler.length ? [...new Set(fehler)].slice(0,4).join(' | ') : 'keine');
  console.log('  NICHT AUFLOESBAR:', kaputt.length);
  kaputt.forEach(k => {
    const g = gefunden.get(k.n);
    console.log('    ' + k.n + '()  ← ' + g.attr + ' an ' + g.wo + (g.txt ? '  „' + g.txt + '"' : '') + '  [' + g.phase + ']');
  });
  if (keineFunktion.length) {
    console.log('  vorhanden, aber keine Funktion:', keineFunktion.map(k => k.n + ':' + k.art).join(' '));
  }

  // ── Das Hauptmenue: Aktionen, die in keinem on*-Attribut stehen ──────
  //
  // MENU_ITEMS ist eine Liste von 40 Eintraegen mit je einem action-Text.
  // Der laeuft wie ein onclick, steht aber in einem Array — Richtung 1 sieht
  // ihn also nicht. Beim ersten Lauf waren drei davon kaputt: sie sprangen auf
  // einen Bildschirm und tippten dann auf ein Element, das es nicht gibt.
  // Der Nutzer sucht im Menue, tippt den Treffer an und landet irgendwo, wo
  // nichts passiert — ohne Fehlermeldung.
  const menue = await page.evaluate(({ namenSrc, egalListe }) => {
    if (typeof MENU_ITEMS === 'undefined') return null;
    const zieh = eval('(' + namenSrc + ')');
    const egal = new Set(egalListe);
    const raus = [];
    MENU_ITEMS.forEach(it => {
      const a = it.action || '';
      const fehltFn = [];
      zieh(a).forEach(n => {
        if (egal.has(n)) return;
        let t = 'undefined';
        try { t = eval('typeof ' + n); } catch (e) {}
        if (t !== 'function') fehltFn.push(n);
      });
      const fehltId = [];
      const rid = /getElementById\(\s*['"]([A-Za-z0-9_\-:.]+)['"]/g;
      let g; while ((g = rid.exec(a))) if (!document.getElementById(g[1])) fehltId.push(g[1]);
      if (fehltFn.length || fehltId.length) raus.push({ label: it.label, fehltFn, fehltId });
    });
    return { gesamt: MENU_ITEMS.length, kaputt: raus };
  }, { namenSrc: NAMEN, egalListe: [...IGNORIEREN] });

  if (menue) {
    console.log('  ---');
    console.log('  Hauptmenue-Eintraege:', menue.gesamt, '· davon kaputt:', menue.kaputt.length);
    menue.kaputt.forEach(x => console.log('    ' + x.label +
      (x.fehltFn.length ? '   Funktion fehlt: ' + x.fehltFn.join(', ') : '') +
      (x.fehltId.length ? '   Element fehlt: #' + x.fehltId.join(' #') : '')));
  }

  // ── Dritte Liste: wohin fuehren Benachrichtigungen? ───────────────────
  //
  // Wie MENU_ITEMS eine Datenstruktur, die kein Blick aufs Dokument findet:
  // GS_NOTIF_ZIELE bildet die Art einer Mitteilung auf eine Zielfunktion
  // oder einen Tab ab. Bis v31.81 deckte der Router sieben Arten ab; alles
  // andere ohne Link landete bei `closeMainMenu();` — ein Tipp, der nur das
  // Fenster schloss. Genau das hat Fernando gemeldet.
  //
  // Hier wird jede eingetragene Art durchgefahren: loest die Zielfunktion
  // auf? Gibt es den Tab? Eine Zeile, die ins Leere zeigt, ist ein Fund.
  // Brett 7af3d84d: und jede Art, die der SERVER schreibt, hat hier eine Zeile. Die Brücke push_send_log →
  // notifications übernimmt die Kategorie des Pushs als Art, mit leerem Link — ohne Zeile sagt die Glocke „kein Ziel".
  // Gelesen wird aus den Edge-Functions selbst: eine neue Kategorie ohne Ziel ist rot, ohne dass jemand sie hier nachträgt.
  const fsN = require('fs'), FN = path.join(__dirname, '..', 'supabase', 'functions'), serverArten = new Set(['push']);   // 'push': Rückfall der Brücke
  for (const d of fsN.readdirSync(FN)) {
    const f = path.join(FN, d, 'index.ts'); if (!fsN.existsSync(f)) continue;
    const q = fsN.readFileSync(f, 'utf8'); if (!/push_send_log|from\("notifications"\)/.test(q)) continue;
    for (const m of q.matchAll(/logSend\([\w.]+,\s*"(\w+)"|notifyTrialEnd_stage\([^")]*"(\w+)"|\b(?:category|kind):\s*"(\w+)"|\? "(broadcast)" : "test"/g)) serverArten.add(m[1] || m[2] || m[3] || m[4]);
    if (/: "test"\)/.test(q)) serverArten.add('test');
  }
  serverArten.add(fsN.readFileSync(path.join(FN, '_shared', 'sensor_push_regeln.mjs'), 'utf8').match(/KATEGORIE = '(\w+)'/)[1]);
  const notif = await page.evaluate((arten) => {
    if (typeof GS_NOTIF_ZIELE !== 'object' || !GS_NOTIF_ZIELE) return null;
    const tabs = ['home','garden','wissen','favs','search','social','market','recipes','remedies','map','scanner'];
    const kaputt = [];
    Object.keys(GS_NOTIF_ZIELE).forEach(k => {
      const z = GS_NOTIF_ZIELE[k];
      const a = (typeof _gsNotifZiel === 'function') ? _gsNotifZiel(k) : null;
      if (!a) { kaputt.push({ kind: k, grund: 'kein Ziel' }); return; }
      if (z.fn && typeof window[z.fn] !== 'function') kaputt.push({ kind: k, grund: 'Funktion fehlt: ' + z.fn });
      if (z.tab && tabs.indexOf(z.tab) < 0)          kaputt.push({ kind: k, grund: 'Tab gibt es nicht: ' + z.tab });
    });
    arten.forEach(k => { if (!_gsNotifZiel(k)) kaputt.push({ kind: k, grund: 'schreibt der Server, hat aber kein Ziel' }); });
    // die Sammelarten kennen keine Seite: nennt die Zeile einen Link, gewinnt er
    try {
      const alt = window._gsServerNotifs, jetzt = new Date().toISOString();
      window._gsServerNotifs = [{ id: 'w1', kind: 'push', title: 'x', link: '/?screen=map', created_at: jetzt }, { id: 'w2', kind: 'push', title: 'x', link: null, created_at: jetzt }, { id: 'w3', kind: 'seasonal', title: 'x', link: null, created_at: jetzt }];
      const n = {}; gsCollectNotifs().forEach(x => { n[x.serverId] = x.action; }); window._gsServerNotifs = alt;
      if (!/switchTab\('map'\)/.test(n.w1)) kaputt.push({ kind: 'push mit Link', grund: 'der Link gewinnt nicht: ' + n.w1 });
      if (!/gsOpenNotifCenter/.test(n.w2)) kaputt.push({ kind: 'push ohne Link', grund: String(n.w2) });
      if (!/switchTab\('garden'\)/.test(n.w3)) kaputt.push({ kind: 'seasonal (Glocke)', grund: String(n.w3) });
    } catch (e) { kaputt.push({ kind: 'Glocke', grund: e.message }); }
    return { gesamt: Object.keys(GS_NOTIF_ZIELE).length, kaputt };
  }, [...serverArten]);

  if (notif) {
    console.log('  ---');
    console.log('  Benachrichtigungs-Ziele:', notif.gesamt, '· vom Server geschrieben:', serverArten.size, '(' + [...serverArten].sort().join(' ') + ') · davon kaputt:', notif.kaputt.length);
    notif.kaputt.forEach(x => console.log('    ' + x.kind + '   ' + x.grund));
  } else {
    console.log('  ---');
    console.log('  Benachrichtigungs-Ziele: GS_NOTIF_ZIELE nicht gefunden (Pruefung uebersprungen)');
  }

  // ── Zweite Richtung: Nachschlagungen ins Leere ────────────────────────
  //
  // Der teurere Fehler geht andersherum. Ein Knopf, dessen Funktion fehlt,
  // meldet sich wenigstens in der Konsole. Eine Funktion, die ein Element
  // sucht, das es nicht mehr gibt, ist still — und wenn der Zugriff
  // UNGESICHERT ist, bricht ab dieser Zeile alles Weitere ab.
  //
  // Genau so lag v31.40 im Argen: showLuxResult griff auf lux-val zu, die id
  // hiess laengst lux-value. Erste Zeile TypeError, danach lief nichts mehr —
  // der Lichtmesser zeigte nie ein Ergebnis und der Knopf blieb haengen.
  // Gefunden wurde das beim Durchsehen. Hier ist es messbar.
  //
  // Geprueft wird am Quelltext, nicht am Dokument: die meisten ids entstehen
  // erst beim Rendern, ein laufender Abgleich haette lauter Falschmeldungen.
  const quelle = require('fs').readFileSync(path.resolve(datei), 'utf8');

  // Kommentare zaehlen nicht — und das ist genau die Stelle, an der ein
  // Pruefstand still falsch wird.
  //
  // Erster Anlauf: „steht ein /* naeher als das letzte */?" Damit meldete er
  // Zeile 30038 nicht mehr (richtig — dort steht getElementById('lux-val') im
  // Kommentar, der beschreibt, warum die Zeile in v31.40 entfernt wurde),
  // aber auch die elf echten Funde des Raumscans nicht mehr (falsch).
  // Ursache: Zeile 29648 enthaelt  accept="image/*"  — das /* steht IN einer
  // Zeichenkette und schliesst nie. Ab dort galt der Rest der Datei als
  // Kommentar. Eine Pruefung, die zu wenig meldet, ist schlimmer als eine,
  // die zu viel meldet: das Zuviel faellt auf.
  //
  // Also einmal durchgehen und dabei Zeichenketten mitfuehren.
  const maske = (() => {
    const m = new Uint8Array(quelle.length);
    let z = 0;   // 0 Code · 1 ' · 2 " · 3 ` · 4 // · 5 /*
    for (let i = 0; i < quelle.length; i++) {
      const c = quelle[i], n = quelle[i+1];
      if (z === 0) {
        if (c === '/' && n === '/') { z = 4; m[i] = m[i+1] = 1; i++; }
        else if (c === '/' && n === '*') { z = 5; m[i] = m[i+1] = 1; i++; }
        else if (c === "'") z = 1; else if (c === '"') z = 2; else if (c === '`') z = 3;
      } else if (z === 4) { m[i] = 1; if (c === '\n') z = 0; }
      else if (z === 5) { m[i] = 1; if (c === '*' && n === '/') { m[i+1] = 1; i++; z = 0; } }
      else {
        if (c === '\\') { i++; continue; }
        if ((z === 1 && c === "'") || (z === 2 && c === '"') || (z === 3 && c === '`')) z = 0;
        // Eine nicht abgeschlossene Zeichenkette am Zeilenende ist in dieser
        // Datei immer ein Regexp-Zeichen oder ein Apostroph im Text („Bloom's").
        // Dann lieber zurueck auf Code als den Rest der Datei verschlucken.
        else if (c === '\n' && z !== 3) z = 0;
      }
    }
    return m;
  })();
  const imKommentar = (i) => maske[i] === 1;

  const erzeugt = new Set();
  [/\bid\s*=\s*(?:\\?["'])([A-Za-z0-9_\-:.]+)(?:\\?["'])/g,
   /\.id\s*=\s*['"]([A-Za-z0-9_\-:.]+)['"]/g,
   /setAttribute\(\s*['"]id['"]\s*,\s*['"]([A-Za-z0-9_\-:.]+)['"]/g,
   // Ueber den Umweg einer Variablen:  var bodyId = 'gs-community-body';
   //   … '<div id="' + bodyId + '"></div>' …
   // Der erste Lauf meldete gs-community-body dreimal als „nie erzeugt" —
   // es steht aber sehr wohl im Dokument, nur nicht als Literal am id=.
   // Auf Namen beschraenkt, die auf „id" enden: sonst gilt jede
   // Zeichenkette im Programm als moegliche id und die Pruefung meldet nichts mehr.
   /(?:var|let|const)\s+\w*[iI]d\s*=\s*['"]([A-Za-z0-9_\-:.]+)['"]/g,
  ].forEach(re => { let m; while ((m = re.exec(quelle))) erzeugt.add(m[1]); });

  // Eine Nachschlagung, auf die unmittelbar ein  ||  folgt, ist KEIN Fund: sie
  // ist das erste Glied einer Rueckfallkette, und der Autor hat den Fall, dass
  // sie leer ausgeht, bereits bedacht. Zwei Beispiele aus dieser Datei:
  //   getElementById('camera-wrapper') || video.parentElement || document.body
  //   getElementById('kb-loading-biblio') || getElementById('kb-loading')
  //     || getElementById('bibliothek-loading') || querySelector('.kb-loading')
  // Der Pruefstand meldete davon drei Stueck. Das ist Falschalarm an
  // vorbildlichem Code — und Falschalarme sind das Einzige, was einen
  // Pruefstand zuverlaessig unbrauchbar macht. Das LETZTE Glied einer Kette
  // wird weiterhin geprueft: wenn auch das ins Leere geht, faellt die Kette
  // als Ganzes um.
  const folgtRueckfall = (endeIndex) => {
    const rest = quelle.slice(endeIndex, endeIndex + 40);
    return /^\s*\|\|/.test(rest);
  };

  const nachschlag = new Map();
  [/getElementById\(\s*['"]([A-Za-z0-9_\-:.]+)['"]\s*\)/g,
   /querySelector(?:All)?\(\s*['"]#([A-Za-z0-9_\-:.]+)['"]/g,
  ].forEach(re => { let m; while ((m = re.exec(quelle))) {
    if (imKommentar(m.index)) continue;
    if (folgtRueckfall(m.index + m[0].length)) continue;
    if (!nachschlag.has(m[1])) nachschlag.set(m[1], []);
    nachschlag.get(m[1]).push(m.index);
  }});

  const nirgends = [...nachschlag.entries()].filter(([id]) => !erzeugt.has(id));

  // Ungesichert heisst: das Ergebnis wird sofort entwertet — .textContent,
  // .style, .value — ohne if davor und ohne ?. dazwischen. Nur diese Sorte
  // reisst den Rest der Funktion mit.
  const ungesichert = [];
  const reU = /document\.getElementById\(\s*['"]([A-Za-z0-9_\-:.]+)['"]\s*\)\s*(\.[\w$]+)/g;
  let u;
  while ((u = reU.exec(quelle))) {
    if (erzeugt.has(u[1]) || imKommentar(u.index)) continue;
    ungesichert.push({ id: u[1], nach: u[2], zeile: quelle.slice(0, u.index).split('\n').length });
  }

  // ── Richtung 6 (v33.60): ein Funktionsname als Zeichenkette in einem Feld ──
  //
  // Dieselbe Klasse wie MENU_ITEMS und GS_NOTIF_ZIELE, nur verstreut: ein Ziel
  // steht als NAME in einem Feld (`verweis: { fn: 'openPlantDiary' }`,
  // `{ id: 'gs-dq-overlay', zu: 'closeDailyQuiz' }`, `tap: 'gsOpenSeedInventory'`)
  // und wird spaeter ueber `window[name]` gerufen. Jeder dieser Leser prueft
  // `typeof … === 'function'` und tut sonst NICHTS — kein Fehler, kein Fenster.
  //
  // Gemessen am 11.11.2026: der Kalender haengte an JEDE Scan-Zeile einen Knopf
  // „›" mit `fn: 'gsSearchSpecies'` — eine Funktion, die es nie gab. Richtung 1
  // sah es nicht (im onclick steht `gsKalHin`, und das gibt es), kalender_check
  // N1 auch nicht (er fragte, ob `verweis.fn` GESETZT ist). Fuenf Felder tragen
  // heute solche Namen (fn · hol · html · tap · zu), 59 Namen, einer ins Leere.
  //
  // Die Felder werden nicht aufgezaehlt, sondern GEFUNDEN: ein Feld gilt als
  // Verweis-Feld, sobald mindestens einer seiner Werte eine Funktion der Seite
  // ist — dann muss es jeder sein, der wie ein Funktionsname aussieht. Eine
  // Liste, die man pflegen muesste, veraltet (v32.23). Wer damit einen
  // Falschalarm bekommt (ein Feld, das Namen nur zufaellig traegt), traegt es
  // mit Grund in KEIN_VERWEIS_FELD ein.
  // Grenze: ein Name, der erst zur Laufzeit gebildet wird, entzieht sich dem —
  // den Kalender-Knopf faehrt deshalb kalender_check N5 wirklich.
  const KEIN_VERWEIS_FELD = {};
  const namensFelder = new Map();        // feld → Map(name → erste Zeile)
  {
    const reN = /\b([A-Za-z_]\w*)\s*:\s*'([A-Za-z_$][\w$]*)'/g; let g;
    while ((g = reN.exec(quelle))) {
      if (imKommentar(g.index)) continue;
      if (!/^_?(?:gs|open|close|show|toggle|render|sb|dq|switch|load|start|do)[A-Z_]/.test(g[2])) continue;
      if (!namensFelder.has(g[1])) namensFelder.set(g[1], new Map());
      const mm = namensFelder.get(g[1]);
      if (!mm.has(g[2])) mm.set(g[2], quelle.slice(0, g.index).split('\n').length);
    }
  }
  const namensTyp = await page.evaluate((ns) => {
    const o = {};
    ns.forEach(n => { let t = 'undefined'; try { t = typeof window[n]; if (t === 'undefined') t = eval('typeof ' + n); } catch (e) {} o[n] = t; });
    return o;
  }, [...new Set([...namensFelder.values()].flatMap(mm => [...mm.keys()]))]);
  const verweisFelder = [];
  for (const [feld, mm] of namensFelder) {
    if (KEIN_VERWEIS_FELD[feld]) continue;
    const alle = [...mm.keys()];
    if (!alle.some(n => namensTyp[n] === 'function')) continue;   // traegt nie einen Funktionsnamen
    verweisFelder.push({ feld, n: alle.length, leer: alle.filter(n => namensTyp[n] !== 'function').map(n => ({ n, zeile: mm.get(n) })) });
  }
  verweisFelder.sort((a, b) => a.feld < b.feld ? -1 : 1);
  const verweisNamen = verweisFelder.reduce((a, f) => a + f.n, 0);
  let verweisLeer = verweisFelder.reduce((a, f) => a + f.leer.length, 0);
  console.log('  ---');
  if (!verweisFelder.length) {
    // Ein Pruefstand, der nichts sieht, sieht auch keinen Fehler (v32.23).
    console.log('  Funktionsnamen in Feldern: KEIN Feld gefunden — die Suche sieht nichts (der Kalender allein traegt ueber ein Dutzend `verweis: { fn: … }`)');
    verweisLeer = 1;
  } else {
    console.log('  Funktionsnamen in Feldern (' + verweisFelder.map(f => f.feld).join(' · ') + '): ' + verweisNamen + ' Namen · davon ins Leere: ' + verweisLeer);
    verweisFelder.forEach(f => f.leer.forEach(x => console.log('    ' + f.feld + ": '" + x.n + "'   Zeile " + x.zeile + ' — diese Funktion gibt es nicht; der Leser prueft typeof und tut dann nichts')));
  }

  // ── v31.98, Richtung 3: geht das Fenster ueberhaupt auf? ──────────────
  //
  // Der teuerste Fund dieser Woche (v31.95): VIER Bildschirme liessen sich
  // gar nicht oeffnen — „Bestaetigte Scans", der Supabase-Schluessel, das
  // Admin-Panel und der Experten-Antrag. Alle vier warfen an derselben
  // Zeile, und zwar VOR `openModal`. Keine Fehlermeldung, kein leeres
  // Fenster: es passierte nichts.
  //
  // Und genau deshalb meldet das niemand. Ein Fenster, das nicht aufgeht,
  // sieht aus wie ein Fingerfehler — man tippt nochmal, wieder nichts, man
  // macht etwas anderes. Hinter dem Experten-Antrag lag dadurch ein zweiter
  // Fehler jahrelang unbemerkt.
  //
  // Also: jeden Oeffner ohne Parameter WIRKLICH aufrufen und nachsehen, ob
  // danach ein Fenster sichtbar ist. Aufgerufen wird nur, was der Konvention
  // nach oeffnet (`open…` / `gsOpen…` / `show…`) und keine Argumente
  // braucht — geraten wird nichts.
  const oeffnerNamen = await page.evaluate((quelleTxt) => {
    const out = [];
    // v32.20: `…Oeffnen` gehoert dazu. Dieses Repo benennt auf Deutsch
    // (`gsKorrekturOeffnen` seit v32.05, `gsEingrenzenOeffnen` seit v32.20) —
    // und beide fielen durch dieses Muster, weil es nur die englischen
    // Praefixe kannte. Zwei Fenster, die niemand geprueft hat, ohne dass
    // irgendetwas rot war. Ein Pruefstand, der nach NAMEN sucht, uebersieht
    // genau das, was anders heisst.
    const re = /(?:async\s+)?function\s+((?:gsOpen|open|show|gsShow)[A-Za-z0-9_]*|gs[A-Za-z0-9_]*Oeffnen)\s*\(\s*\)\s*\{/g;
    let m;
    while ((m = re.exec(quelleTxt))) {
      let d = 0, i = re.lastIndex - 1, ende = -1;
      while (i < quelleTxt.length && i < re.lastIndex + 40000) {
        const c = quelleTxt[i];
        if (c === '{') d++;
        else if (c === '}') { d--; if (d === 0) { ende = i; break; } }
        i++;
      }
      // v33.60: … oder `_gsNlOpen(` — der eine Helfer, der `openModal('gs-nl-modal')` ruft.
      // Fuenfzehn Oeffner erreichten openModal NUR ueber ihn und wurden hier nie aufgerufen
      // (gsOpenLina, gsOpenPlantDoctor, gsOpenSeedInventory, gsOpenFAQ …). Erster Lauf mit
      // ihnen: 58 statt 43 Oeffner, einer davon tat ohne Konto-Id nichts und sagte nichts
      // (gsOpenProfileSettings). Dieselbe Erweiterung steht in contrast_check.
      if (ende > 0 && /openModal\(|_gsNlOpen\(/.test(quelleTxt.slice(re.lastIndex, ende))) out.push(m[1]);
    }
    return [...new Set(out)].sort();
  }, quelle);

  const oeffner = [];
  for (const name of oeffnerNamen) {
    const r = await page.evaluate(async (fn) => {
      // Vorher alles schliessen, damit ein offenes Fenster nicht als Erfolg
      // des naechsten durchgeht.
      document.querySelectorAll('.modal-overlay, .overlay-modal').forEach(el => {
        el.classList.remove('open'); el.style.display = 'none';
      });
      const f = window[fn];
      if (typeof f !== 'function') return { name: fn, warum: 'Funktion fehlt' };
      // Sperren ERFUELLEN, nicht umgehen: ein Oeffner, der ohne Anmeldung
      // absichtlich abbricht („Bitte zuerst anmelden"), ist richtig — und
      // waere ohne das hier als Fehler gemeldet worden. Geprueft wird, ob
      // das Fenster aufgeht, wenn es DARF.
      window.sbIsLoggedIn = () => true;
      window.gsIsAdmin = () => true;
      window.gsIsStaff = () => true;
      window.gsRequire = () => true;
      window._sbProfile = window._sbProfile || { id: 'u1', email: 'p@r.ch', role: 'admin' };
      // Ein Oeffner darf auch mit erfuellten Sperren bewusst ablehnen —
      // `gsOpenExpertApplication` etwa sagt Admins „bist du schon". Solche
      // Faelle sagen es dem Nutzer mit einer Meldung. Wer NICHTS sagt und
      // NICHTS oeffnet, ist kaputt; das ist die Unterscheidung, die zaehlt.
      let gesagt = null;
      const echt = { toast: window.showProfileToast, gs: window.gsToast };
      window.showProfileToast = m => { gesagt = typeof m === 'string' ? m : ((m && (m.title || m.body)) || 'Meldung'); };
      window.gsToast = m => { gesagt = String(m || 'Meldung'); };
      let fehler = null;
      try { const p = f(); if (p && typeof p.then === 'function') await p; }
      catch (e) { fehler = (e && e.message) || String(e); }
      // Kurz warten: manche Oeffner rendern im naechsten Frame.
      await new Promise(r => setTimeout(r, 60));
      window.showProfileToast = echt.toast; window.gsToast = echt.gs;
      const offen = [...document.querySelectorAll('.modal-overlay, .overlay-modal')]
        .filter(el => el.classList.contains('open') || el.style.display === 'flex');
      const mitInhalt = offen.filter(el => (el.textContent || '').trim().length > 12);
      if (fehler) return { name: fn, warum: 'wirft: ' + fehler };
      if (!offen.length && gesagt) return { name: fn, ok: true, abgelehnt: gesagt };
      if (!offen.length) return { name: fn, warum: 'kein Fenster, keine Meldung — es passiert nichts' };
      if (!mitInhalt.length) return { name: fn, warum: 'Fenster ist offen, aber leer' };
      return { name: fn, ok: true, id: mitInhalt[0].id || '(ohne id)' };
    }, name);
    oeffner.push(r);
  }
  const oeffnerKaputt = oeffner.filter(o => !o.ok);

  // ── v31.95, Richtung 2b: Klassen-Ketten, die sofort entwertet werden ──
  //
  // `getElementById` oben deckt ids ab. Nicht abgedeckt war die Form
  //   document.getElementById('x').querySelector('.y').textContent = …
  // und genau daran hingen VIER Bildschirme: `.modal-title` gibt es in
  // `#modal-recipe-detail` nicht, also warf die Zeile jedes Mal — und zwar
  // VOR `openModal`. „Bestaetigte Scans", „Supabase API-Key", das
  // ADMIN-PANEL und der Experten-Antrag liessen sich dadurch gar nicht
  // oeffnen. Keine Fehlermeldung, kein leeres Fenster: es passierte nichts.
  //
  // Gemeldet wird nur, was WIRKLICH wirft: eine Klasse, die in keinem
  // `class="…"` und in keinem `classList.add` / `className` vorkommt, und
  // deren Ergebnis sofort dereferenziert wird.
  const klassenDa = new Set();
  [/class\s*=\s*["']([^"']+)["']/g,
   /classList\.(?:add|toggle|remove)\(\s*['"]([A-Za-z0-9_\- ]+)['"]/g,
   /className\s*=\s*['"]([A-Za-z0-9_\- ]+)['"]/g,
  ].forEach(re => { let m; while ((m = re.exec(quelle))) m[1].split(/\s+/).forEach(c => c && klassenDa.add(c)); });

  const klassenKette = [];
  const reK = /\.querySelector\(\s*['"]\.([A-Za-z0-9_\-]+)['"]\s*\)\s*(\.[\w$]+)\s*[=.(]/g;
  let k;
  while ((k = reK.exec(quelle))) {
    if (imKommentar(k.index)) continue;
    if (klassenDa.has(k[1])) continue;
    klassenKette.push({ cls: k[1], nach: k[2], zeile: quelle.slice(0, k.index).split('\n').length });
  }

  console.log('  ---');
  const abgelehnt = oeffner.filter(o => o.ok && o.abgelehnt);
  console.log('  Fenster-Oeffner aufgerufen:', oeffner.length,
              '· gehen auf:', oeffner.filter(o => o.ok && !o.abgelehnt).length,
              '· lehnen mit Meldung ab:', abgelehnt.length,
              '· KAPUTT:', oeffnerKaputt.length);
  oeffnerKaputt.forEach(o => console.log('    !! ' + o.name + '()  →  ' + o.warum));
  abgelehnt.forEach(o => console.log('    –  ' + o.name + '()  sagt: ' + o.abgelehnt));

  console.log('  ---');
  console.log('  Element-Nachschlagungen:', nachschlag.size, '· davon nie erzeugt:', nirgends.length);
  console.log('  Klassen-Ketten ohne Element (werfen sofort):', klassenKette.length);
  klassenKette.forEach(x => console.log('    Zeile ' + x.zeile + ':  querySelector(\'.' + x.cls + '\')' + x.nach + '  → wirft'));
  console.log('  davon UNGESICHERT entwertet:', ungesichert.length);
  ungesichert.forEach(x => console.log('    Zeile ' + x.zeile + ':  getElementById(\'' + x.id + '\')' + x.nach + '  → wirft'));
  if (nirgends.length) {
    console.log('  abgesichert (still, aber folgenlos): ' +
      nirgends.filter(([id]) => !ungesichert.some(x => x.id === id))
              .map(([id, v]) => id + (v.length > 1 ? '×' + v.length : '')).join(' '));
  }

  // ── Richtung 5 (v32.24): Deep-Links — fuehrt der Anker irgendwohin? ──────
  //
  // Drei Erzeuger schicken Links mit einem Anker: der Teilen-Knopf im Client
  // und zwei Trigger in der Datenbank. Bis v32.23 las ihn NIEMAND — der
  // Benachrichtigungs-Router schnitt ihn mit `.split('#')[0]` sogar
  // ausdruecklich ab, und ein Element mit dieser id gab es ohnehin nicht.
  // Ein Deep-Link, der oben auf der Seite endet, sieht aus wie ein Link, der
  // funktioniert hat. Genau deshalb faellt er niemandem auf.
  //
  // Geprueft wird BEIDES: welche Anker-Arten erzeugt werden (Quelltext +
  // Migrationen + Edge-Functions) und ob der Leser sie wirklich anspringt
  // (lebend, im Browser).
  let ankerUngelesen = 0;
  const ankerArten = new Map();      // art -> [Fundstellen]
  const fs = require('fs');
  const wurzel = path.join(__dirname, '..');
  function ankerSammeln(text, wo) {
    const re = /#(post|task|kommentar|comment|plant|garden|geraet)-['"]?\s*(?:\+|\|\|)/g;   // v32.61: geraet (device-alerts)
    let m;
    while ((m = re.exec(text))) {
      if (!ankerArten.has(m[1])) ankerArten.set(m[1], []);
      if (!ankerArten.get(m[1]).includes(wo)) ankerArten.get(m[1]).push(wo);
    }
  }
  ankerSammeln(quelle, 'index.html');
  for (const ordner of ['supabase/migrations', 'supabase/functions']) {
    const voll = path.join(wurzel, ordner);
    if (!fs.existsSync(voll)) continue;
    const stapel = [voll];
    while (stapel.length) {
      const d = stapel.pop();
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const f = path.join(d, e.name);
        if (e.isDirectory()) { stapel.push(f); continue; }
        if (!/\.(sql|ts|js)$/.test(e.name)) continue;
        ankerSammeln(fs.readFileSync(f, 'utf8'), path.relative(wurzel, f));
      }
    }
  }

  const anker = await page.evaluate(async () => {
    const erg = { leser: typeof window.gsAnkerAnspringen === 'function', treffer: null, daneben: null, kennt: [] };
    if (!erg.leser) return erg;
    try {
      // Einen Beitrag echt in den Feed legen und wirklich anspringen.
      // OHNE `window.`: `socialPosts` ist ein `let` im Skript-Bereich und
      // steht NICHT auf `window` — eine Zuweisung an `window.socialPosts`
      // legt eine zweite, unbenutzte Eigenschaft an, und renderSocialFeed
      // meldet danach „Noch keine Posts". (Genau daran hat der erste Bau
      // dieses Falls eine halbe Stunde gehangen.)
      document.documentElement.classList.remove('gs-preauth');
      if (typeof switchTab === 'function') switchTab('social');
      await new Promise(r => setTimeout(r, 400));
      socialPosts = [{
        id: 'pruef-anker-1', user_id: 'u1', content: 'Prüfbeitrag',
        category: 'fund', type: 'fund', created_at: new Date().toISOString(),
        author_name: 'Prüfstand', comments: [], liked: false,
      }];
      currentSocialFilter = 'all';
      if (typeof renderSocialFeed === 'function') renderSocialFeed();
      const ok = await window.gsAnkerAnspringen('#post-pruef-anker-1');
      const el = document.getElementById('post-pruef-anker-1');
      erg.treffer = { gemeldet: ok === true, da: !!el, markiert: !!(el && el.classList.contains('gs-anker-treffer')) };

      // Gegenprobe: ein Anker auf einen Beitrag, den es nicht gibt. sbFetch
      // liefert nichts — der Leser MUSS false melden statt Erfolg zu behaupten.
      const echt = window.sbFetch;
      window.sbFetch = async () => ({ data: [], error: null });
      const ok2 = await window.gsAnkerAnspringen('#post-gibtesnicht');
      window.sbFetch = echt;
      erg.daneben = { gemeldet: ok2 === true };

      // Welche Arten kennt der Leser? Als DATEN gelesen, nicht an seiner
      // Laufzeit gemessen: der erste Bau prüfte „hat er länger als 300 ms
      // gewartet?" — das ist eine Zeitmessung und damit ein Zufall. `comment`
      // fiel prompt durch, weil sein Datenbank-Blick ohne Netz sofort
      // zurückkam.
      erg.kennt = Array.isArray(window.GS_ANKER_ARTEN) ? window.GS_ANKER_ARTEN.slice() : [];
      erg.ohneZiel = (window.GS_ANKER_OHNE_ZIEL && typeof window.GS_ANKER_OHNE_ZIEL === 'object')
        ? Object.keys(window.GS_ANKER_OHNE_ZIEL).reduce(function(o,k){ o[k] = window.GS_ANKER_OHNE_ZIEL[k]; return o; }, {})
        : {};
    } catch (e) { erg.fehler = String(e).slice(0, 120); }
    return erg;
  });

  console.log('  ---');
  if (!anker.leser) {
    console.log('  Deep-Link-Anker: gsAnkerAnspringen fehlt — jeder Anker endet oben auf der Seite');
  } else {
    const t = anker.treffer || {};
    const lebend = t.gemeldet && t.da && t.markiert;
    console.log('  Deep-Link-Anker: springt an: ' + (lebend ? 'ja' : 'NEIN') +
                ' · meldet Fehlschlag ehrlich: ' + (anker.daneben && anker.daneben.gemeldet === false ? 'ja' : 'NEIN'));
    if (!lebend) {
      console.log('    !! #post-<id> wurde nicht angesprungen (gemeldet=' + t.gemeldet +
                  ', Element=' + t.da + ', markiert=' + t.markiert + ')');
    }
    // Drei Klassen, nicht zwei — sonst steht eine getroffene Entscheidung
    // dauerhaft als Fehler im Bericht (dieselbe Regel wie in backend_check).
    const ohneZiel = anker.ohneZiel || {};
    const alle = [...ankerArten.keys()];
    const ungelesen = alle.filter(a => !anker.kennt.includes(a) && !(a in ohneZiel));
    const begruendet = alle.filter(a => !anker.kennt.includes(a) && (a in ohneZiel));
    console.log('  erzeugte Anker-Arten: ' + (alle.join(', ') || 'keine') +
                ' · gelesen: ' + (anker.kennt.join(', ') || 'keine') +
                ' · bewusst ohne Ziel: ' + (begruendet.join(', ') || 'keine'));
    begruendet.forEach(a => console.log('    –  #' + a + '-…  kein Ziel, mit Grund: ' +
                String(ohneZiel[a]).slice(0, 150)));
    ungelesen.forEach(a => console.log('    !! #' + a + '-…  wird erzeugt in ' +
                ankerArten.get(a).join(', ') + ', aber von keinem Leser angesprungen und nirgends begründet'));
    ankerUngelesen = ungelesen.length;
    if (anker.fehler) console.log('    (Fehler beim Pruefen: ' + anker.fehler + ')');
  }
  const ankerKaputt = ankerUngelesen + (anker.leser
    ? ((anker.treffer && anker.treffer.gemeldet && anker.treffer.da && anker.treffer.markiert) &&
       (anker.daneben && anker.daneben.gemeldet === false) ? 0 : 1)
    : 1);

  // ── Richtung 7 (v33.133): Erinnerung → Heute ─────────────────────────────
  //
  // Die Aufgabenliste steht seit v33.133 im Fenster „Heute". Eine Aufgaben-Erinnerung
  // (Server-Push, lokale Meldung, Mitteilung in der Glocke) muss dorthin fuehren — und
  // NUR sie: dieselbe Adresse „/?screen=favs" tragen auch der Test-Push und ein
  // Lesezeichen. Erkannt wird die Erinnerung am TAG der Meldung, und den sieht nur der
  // Service Worker (sw.js PUSH_TAG_ANKER); die Seite hat EINEN Eingang
  // (gsErinnerungZuHeute). N1–N3 rechnen den Worker in Node, L1–L10 laden die Seite
  // wirklich mit der Adresse, die der Worker liefert (der Draht, nicht die Rechnung —
  // v33.43). Je Fall ein eigener Kontext: ein Fall meldet ab, einer leert die Listen.
  let erinnerungRot = 0, erinnerungN = 0;
  {
    const efs = require('fs');
    const wurz = path.join(__dirname, '..');
    const rot = (name, warum) => { erinnerungRot++; console.log('    !! ' + name + ' — ' + warum); };
    const fall = async (name, fn) => {
      erinnerungN++;
      try { const w = await fn(); if (w) rot(name, w); }
      catch (e) { rot(name, 'Fall abgebrochen: ' + String(e && e.message || e).split('\n')[0].slice(0, 200)); }
    };
    const OFFEN = '#gs-nl-modal.open #gs-heute .gs-heute-zahl';
    const neueSeite = async (adresse, opts) => {
      const k = await browser.newContext({ viewport: { width: 412, height: 915 } });
      const s = await k.newPage();
      await s.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
      await s.addInitScript(SEED);
      if (opts && opts.abgemeldet) {
        await s.addInitScript(() => { try { ['gs_sb_token', 'gs_sb_uid', 'gs_sb_email', 'gs_sb_expires', 'gs_sb_refresh'].forEach(x => localStorage.removeItem(x)); } catch (e) {} });
      }
      if (opts && opts.init) await s.addInitScript(opts.init);   // laeuft NACH dem Seed: stellt eine Lage, die der Seed nicht kennt
      await s.goto('file://' + path.resolve(datei) + (adresse || ''), { waitUntil: 'domcontentloaded', timeout: 90000 });
      s.__zu = () => k.close();
      return s;
    };
    // Eine angemeldete Seite ohne Adresse: warten, bis der Start durch ist (Splash weg, Anmeldebild weggeblendet).
    const bereit = async () => { const s = await neueSeite(''); await SEED.anmeldebildWeg(s, 20000); await s.waitForFunction(() => typeof gsErinnerungZuHeute === 'function' && typeof gsHeuteOeffnen === 'function' && !document.getElementById('gs-splash'), null, { timeout: 20000 }); return s; };
    const lage = s => s.evaluate(() => ({
      aktiv: [...document.querySelectorAll('.screen.active')].map(x => x.id),
      offen: !!document.querySelector('#gs-nl-modal.open'), heute: !!document.querySelector('#gs-nl-modal.open #gs-heute'),
      search: location.search, hash: location.hash,
    }));
    // „Anmelden" im Pruefstand heisst seit K1 BEIDES: die Sitzung steht im Speicher (dieselben Werte wie im Seed —
    // drei Teile, eine uid), und der Anmeldebildschirm ist weg. Nur das Bild wegzublenden ist keine Anmeldung:
    // genau diese Lage (Bild weg, niemand angemeldet) muss der Eingang als „warten" lesen.
    const anmelden = async (s) => {
      await s.evaluate(() => {
        localStorage.setItem('gs_sb_token', 'pruef.stand.token');
        localStorage.setItem('gs_sb_uid', '00000000-0000-4000-8000-000000000001');
        localStorage.setItem('gs_sb_email', 'pruefstand@example.invalid');
        localStorage.setItem('gs_sb_expires', String(Date.now() + 30 * 86400000));
      });
      await SEED.anmeldebildWeg(s, 20000);
    };
    const heuteObenauf = s => s.evaluate(() => { const h = document.getElementById('gs-heute'), r = h.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height, innerHeight - r.top) / 2); return !!(e && e.closest('#gs-nl-modal')); });

    // N1 · die Rechnung des Workers, aus sw.js geschnitten und ausgefuehrt
    const swText = efs.readFileSync(path.join(wurz, 'sw.js'), 'utf8');
    const mSafe = swText.match(/function swSafeUrl\(u\) \{[\s\S]*?\n\}/);
    const mTab = swText.match(/const PUSH_TAG_ANKER = \{[^}]*\};/);
    const mAnk = swText.match(/function swKlickAnker\(ziel, tag\) \{[\s\S]*?\n\}/);
    let swTabelle = null;
    await fall('N1 · der Worker haengt #heute nur an eine Aufgaben-Erinnerung', async () => {
      if (!mSafe || !mTab || !mAnk) return 'sw.js: swSafeUrl, PUSH_TAG_ANKER oder swKlickAnker nicht gefunden';
      const bau = new Function('self', mSafe[0] + '\n' + mTab[0] + '\n' + mAnk[0] + '\nreturn { z: function (u, t) { return swKlickAnker(swSafeUrl(u), t); }, tab: PUSH_TAG_ANKER };');
      const w = bau({ location: { origin: 'https://green-scan.ch' } });
      swTabelle = w.tab;
      const F = '/?screen=favs', f = [];
      const soll = (u, t, erw, wie) => { let ist; try { ist = w.z(u, t); } catch (e) { ist = 'wirft: ' + e.message; } if (ist !== erw) f.push((wie || JSON.stringify(t)) + ' mit ' + JSON.stringify(u) + ': erwartet ' + JSON.stringify(erw) + ', gemessen ' + JSON.stringify(String(ist).slice(0, 90))); };
      soll(F, 'gs-plant_tasks', F + '#heute'); soll(F, 'gs-weekly_summary', F + '#heute');
      ['gs-test', 'greenscan', undefined, null, '', 'constructor', '__proto__', 'toString', 'GS-PLANT_TASKS', 'gs-plant_tasks '].forEach(t => soll(F, t, F));
      soll(F, { toString: () => 'gs-plant_tasks' }, F, 'ein Objekt mit toString');
      soll('/?screen=garden#geraet-abc', 'gs-plant_tasks', '/?screen=garden#geraet-abc');
      ['https://fremd.example/?screen=favs', 'javascript:alert(1)', '//fremd.example/x', undefined].forEach(u => soll(u, 'gs-plant_tasks', '/#heute'));
      soll('/?screen=favs&source=pwa-shortcut', undefined, '/?screen=favs&source=pwa-shortcut');
      return f.length ? f.join(' · ') : null;
    });
    // N2 · der Klick-Handler benutzt das Ziel — und die Zeile, die escape_check A4 liest, steht noch
    await fall('N2 · der Klick-Handler navigiert zum Ziel mit Anker', async () => {
      const i = swText.indexOf("self.addEventListener('notificationclick'");
      if (i < 0) return 'sw.js: kein notificationclick-Handler';
      const j = swText.indexOf('\n});', i); const rumpf = swText.slice(i, j < 0 ? i + 1500 : j);
      const f = [];
      ['const url = swSafeUrl(', 'const ziel = swKlickAnker(url, event.notification.tag)', 'client.navigate(ziel)', 'openWindow(ziel)'].forEach(x => { if (rumpf.indexOf(x) < 0) f.push('fehlt: ' + x); });
      ['navigate(url)', 'openWindow(url)'].forEach(x => { if (rumpf.indexOf(x) >= 0) f.push('steht noch da: ' + x); });
      return f.length ? f.join(' · ') : null;
    });
    // N3 · die Tabelle des Workers, der Sender und der Leser der Seite meinen dasselbe
    await fall('N3 · Tabelle des Workers ↔ daily-push-checker ↔ GS_ANKER_ARTEN', async () => {
      if (!swTabelle) return 'PUSH_TAG_ANKER nicht lesbar (siehe N1)';
      const dpc = efs.readFileSync(path.join(wurz, 'supabase', 'functions', 'daily-push-checker', 'index.ts'), 'utf8');
      const f = [], schl = Object.keys(swTabelle);
      if (!schl.length) f.push('PUSH_TAG_ANKER ist leer');
      schl.forEach(k => { if (dpc.indexOf('"' + k + '"') < 0 && dpc.indexOf("'" + k + "'") < 0) f.push('der Tag ' + k + ' steht nicht in daily-push-checker'); });
      const sender = (dpc.match(/sendPush\([^;]*\);/g) || []).filter(x => x.indexOf('/?screen=favs') >= 0);
      if (!sender.length) f.push('kein sendPush mit /?screen=favs gefunden — der Fall misst nichts');
      sender.forEach(x => { const t = (x.match(/["'](gs-[a-z0-9_-]+)["']/i) || [])[1]; if (!t || !Object.prototype.hasOwnProperty.call(swTabelle, t)) f.push('ein Push mit /?screen=favs traegt den Tag ' + (t || '(keinen)') + ', den PUSH_TAG_ANKER nicht kennt'); });
      const arten = (quelle.match(/window\.GS_ANKER_ARTEN = \[([^\]]*)\]/) || [])[1] || '';
      schl.forEach(k => { if (arten.indexOf("'" + swTabelle[k] + "'") < 0) f.push('der Anker #' + swTabelle[k] + ' steht nicht in GS_ANKER_ARTEN (' + arten + ')'); });
      return f.length ? f.join(' · ') : null;
    });

    // L1 · Kaltstart mit der Adresse, die der Worker liefert
    await fall('L1 · /?screen=favs#heute oeffnet „Heute" ueber „Meine Pflanzen"', async () => {
      const s = await neueSeite('?screen=favs#heute');
      try {
        try { await s.waitForSelector(OFFEN, { timeout: 8000 }); } catch (e) { const l = await lage(s); return '„Heute" ging in 8 s nicht auf (aktiv ' + l.aktiv.join(',') + ', Rahmen offen ' + l.offen + ', Adresse ' + l.search + l.hash + ')'; }
        await s.waitForFunction(() => location.search === '' && location.hash === '', null, { timeout: 3000 }).catch(() => {});
        const l = await lage(s);
        if (l.aktiv.length !== 1 || l.aktiv[0] !== 'screen-favs') return 'erwartet genau screen-favs aktiv, gemessen ' + JSON.stringify(l.aktiv);
        if (l.search !== '' || l.hash !== '') return 'die Adresse ist nicht aufgeraeumt: ' + JSON.stringify(l.search + l.hash) + ' — ein Neuladen oeffnete das Fenster erneut';
        return null;
      } finally { await s.__zu(); }
    });
    // L2 · dieselbe Adresse OHNE Anker (Test-Push, Lesezeichen, Kurzbefehl): kein Fenster
    await fall('L2 · /?screen=favs ohne Anker oeffnet kein Fenster', async () => {
      for (const adr of ['?screen=favs', '?screen=favs&source=pwa-shortcut']) {
        const s = await neueSeite(adr);
        try {
          await s.waitForFunction(() => { const a = document.querySelectorAll('.screen.active'); return a.length === 1 && a[0].id === 'screen-favs' && location.search === ''; }, null, { timeout: 8000 });
          await s.waitForTimeout(700);
          const l = await lage(s);
          if (l.offen) return adr + ': der Rahmen ist offen (Heute: ' + l.heute + ') — erwartet war nur „Meine Pflanzen"';
        } finally { await s.__zu(); }
      }
      return null;
    });
    // L3 · nur der Anker (die Adresse im Push fehlte oder war fremd)
    await fall('L3 · /#heute oeffnet „Heute" ueber der Startseite', async () => {
      const s = await neueSeite('#heute');
      try {
        try { await s.waitForSelector(OFFEN, { timeout: 8000 }); } catch (e) { const l = await lage(s); return '„Heute" ging in 8 s nicht auf (aktiv ' + l.aktiv.join(',') + ', Adresse ' + l.search + l.hash + ')'; }
        await s.waitForFunction(() => location.hash === '', null, { timeout: 3000 }).catch(() => {});
        const l = await lage(s);
        if (l.aktiv.length !== 1 || l.aktiv[0] !== 'screen-home') return 'erwartet screen-home aktiv, gemessen ' + JSON.stringify(l.aktiv);
        if (l.hash !== '') return 'der Anker steht noch in der Adresse: ' + l.hash;
        return null;
      } finally { await s.__zu(); }
    });
    // L4 · WIRKLICH abgemeldet: nichts geht unter dem Anmeldebildschirm auf, nach der Anmeldung kommt die Liste
    await fall('L4 · der Anmeldebildschirm steht: der Eingang wartet', async () => {
      const s = await neueSeite('?screen=favs#heute', { abgemeldet: true });
      try {
        // Warten auf ZUSTAENDE, nicht auf die Uhr: (1) der Start-Handler hat den Anker gelesen (der Waechter steht, die
        // Adresse ist aufgeraeumt), (2) die App hat ihren Anmeldebildschirm selbst gezeigt (gsCheckOnboarding setzt
        // display:flex rund 3,2 s nach dem Laden — wer vorher wegblendet, bekommt ihn danach wieder, _seed.js).
        try { await s.waitForFunction(() => !!window._gsErinnerung && location.search === '' && location.hash === '', null, { timeout: 10000 }); }
        catch (e) { const l = await s.evaluate(() => ({ w: !!window._gsErinnerung, o: !!document.querySelector('#gs-nl-modal.open'), a: location.search + location.hash })); return 'der Eingang wartet nicht: window._gsErinnerung ' + (l.w ? 'gesetzt' : 'NICHT gesetzt') + ', Rahmen offen: ' + l.o + ', Adresse ' + JSON.stringify(l.a) + ' (erwartet: Waechter gesetzt, Adresse aufgeraeumt)'; }
        try { await s.waitForFunction(() => { const o = document.getElementById('gs-onboarding'); return !!(o && o.style.display === 'flex'); }, null, { timeout: 20000 }); }
        catch (e) { return 'Fall nicht hergestellt: der Anmeldebildschirm erschien in 20 s nicht'; }
        const a = await s.evaluate(() => ({
          preauth: document.documentElement.classList.contains('gs-preauth'), offen: !!document.querySelector('#gs-nl-modal.open'),
          overflow: document.body.style.overflow, wartet: !!window._gsErinnerung, search: location.search, hash: location.hash,
        }));
        if (!a.preauth) return 'Fall nicht hergestellt: html traegt kein gs-preauth (die Seite ist nicht abgemeldet)';
        if (a.offen) return 'der Rahmen ist UNTER dem Anmeldebildschirm offen (unsichtbar, sperrt das Scrollen)';
        if (a.overflow === 'hidden') return 'body.style.overflow ist hidden, obwohl kein Fenster zu sehen ist';
        if (!a.wartet) return 'window._gsErinnerung ist nicht gesetzt — der Tipp ist vergessen statt vorgemerkt';
        if (a.search !== '' || a.hash !== '') return 'die Adresse ist nicht aufgeraeumt: ' + JSON.stringify(a.search + a.hash);
        // K1: das Bild ist weg, aber NIEMAND ist angemeldet (keine Sitzung im Speicher) — auch mit gelesenem Abgleich
        // darf nichts aufgehen. Drei Takte des Waechters (500 ms) abwarten.
        await SEED.anmeldebildWeg(s, 20000);
        const syncVor = await s.evaluate(() => { const v = window._gsInitialSyncDone; window._gsInitialSyncDone = true; return v === true; });
        await s.waitForTimeout(1700);
        const b = await s.evaluate(() => ({ offen: !!document.querySelector('#gs-nl-modal.open'), wartet: !!window._gsErinnerung, li: typeof sbIsLoggedIn === 'function' && !!sbIsLoggedIn() }));
        if (b.li) return 'Fall nicht hergestellt: nach dem Wegblenden gilt die Seite als angemeldet';
        if (b.offen) return 'der Anmeldebildschirm ist weg, aber niemand ist angemeldet — und der Rahmen ging auf';
        if (!b.wartet) return 'ohne Sitzung hat der Waechter aufgegeben, statt auf die Anmeldung zu warten';
        await s.evaluate((v) => { window._gsInitialSyncDone = v; }, syncVor);
        await anmelden(s);
        await s.waitForTimeout(1200);
        if (await s.evaluate(() => !!document.querySelector('#gs-nl-modal.open'))) return 'offen, bevor der erste Abgleich gelesen hat — „Noch keine Pflanze" stuende vor den eigenen Pflanzen';
        await s.evaluate(() => { window._gsInitialSyncDone = true; });
        try { await s.waitForSelector('#gs-nl-modal.open #gs-heute', { timeout: 3000 }); } catch (e) { return 'nach Anmeldung und Abgleich ging „Heute" in 3 s nicht auf'; }
        if (!(await heuteObenauf(s))) return '„Heute" ist offen, aber an seiner Stelle liegt etwas anderes obenauf';
        return null;
      } finally { await s.__zu(); }
    });
    // L4b · K1: ein Token liegt im Speicher, aber es ist keine Sitzung. Der Flash-Guard setzt dann KEIN gs-preauth,
    // und der Anmeldebildschirm kommt erst rund 3 s nach dem Laden — der Eingang laeuft nach rund 0,9 s. Gemessen am
    // 22.12.2026 vor der Reparatur: „Heute" offen bei 1,5 s, das Anmeldebild bei 3,7 s darueber.
    await fall('L4b · ein Token ohne Sitzung: der Eingang wartet bis zur Anmeldung', async () => {
      const s = await neueSeite('?screen=favs#heute', { init: () => { try { localStorage.setItem('gs_sb_token', 'pruefstandtokenohnepunkte'); } catch (e) {} } });
      try {
        // Entweder der Waechter steht (richtig) oder der Rahmen ging auf (der Fehler) — beides ist ein Zustand, keine Uhr.
        try { await s.waitForFunction(() => !!window._gsErinnerung || !!document.querySelector('#gs-nl-modal.open'), null, { timeout: 10000 }); }
        catch (e) { return 'weder Waechter noch Rahmen in 10 s — der Start-Handler hat den Anker nicht gelesen'; }
        const a0 = await s.evaluate(() => ({ offen: !!document.querySelector('#gs-nl-modal.open'), wartet: !!window._gsErinnerung, preauth: document.documentElement.classList.contains('gs-preauth') }));
        if (a0.preauth) return 'Fall nicht hergestellt: html traegt gs-preauth — das ist die Lage von L4, nicht „Token ohne Sitzung"';
        if (a0.offen) return 'mit einem Token ohne drei Teile ging „Heute" auf, BEVOR der Anmeldebildschirm steht — es liegt danach unsichtbar darunter';
        try { await s.waitForFunction(() => { const o = document.getElementById('gs-onboarding'); return !!(o && o.style.display === 'flex'); }, null, { timeout: 20000 }); }
        catch (e) { return 'Fall nicht hergestellt: der Anmeldebildschirm erschien in 20 s nicht'; }
        const a = await s.evaluate(() => ({
          offen: !!document.querySelector('#gs-nl-modal.open'), overflow: document.body.style.overflow, wartet: !!window._gsErinnerung,
          tok: localStorage.getItem('gs_sb_token'), search: location.search, hash: location.hash,
        }));
        if (a.tok) return 'Fall nicht hergestellt: gsSecurityInit hat das Token ohne drei Teile nicht geraeumt (' + a.tok + ')';
        if (a.offen) return 'der Rahmen ist UNTER dem Anmeldebildschirm offen (unsichtbar, haelt den Fokus)';
        if (a.overflow === 'hidden') return 'body.style.overflow ist hidden, obwohl kein Fenster zu sehen ist';
        if (!a.wartet) return 'window._gsErinnerung ist nicht gesetzt — der Tipp ist vergessen statt vorgemerkt';
        if (a.search !== '' || a.hash !== '') return 'die Adresse ist nicht aufgeraeumt: ' + JSON.stringify(a.search + a.hash);
        await anmelden(s);
        await s.evaluate(() => { window._gsInitialSyncDone = true; });
        try { await s.waitForSelector('#gs-nl-modal.open #gs-heute', { timeout: 3000 }); } catch (e) { return 'nach der Anmeldung ging „Heute" in 3 s nicht auf'; }
        if (!(await heuteObenauf(s))) return '„Heute" ist offen, aber an seiner Stelle liegt etwas anderes obenauf';
        // Die zwei Lagen einzeln am Eingang, ohne Uhr: (1) gs_sb_uid fehlt; (2) Token ohne drei Teile, WAEHREND
        // sbIsLoggedIn() noch „ja" sagt — das sind die ersten 500 ms nach dem Laden, bevor gsSecurityInit raeumt.
        return await s.evaluate(async () => {
          const offen = () => !!document.querySelector('#gs-nl-modal.open');
          const warteAuf = async (fn) => { for (let i = 0; i < 40; i++) { if (fn()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
          const uid = localStorage.getItem('gs_sb_uid');
          try {
            closeModal('gs-nl-modal');
            if (gsErinnerungZuHeute() !== 'offen') return 'Gegenrichtung: mit gueltiger Sitzung oeffnet der Eingang nicht sofort';
            closeModal('gs-nl-modal');
            localStorage.removeItem('gs_sb_uid');
            const r1 = gsErinnerungZuHeute();
            if (r1 !== 'wartet' || offen()) return 'gs_sb_uid fehlt: erwartet „wartet" und kein Rahmen, gemessen ' + r1 + ' / offen ' + offen();
            localStorage.setItem('gs_sb_uid', uid);
            if (!(await warteAuf(() => !!document.querySelector('#gs-nl-modal.open #gs-heute')))) return 'gs_sb_uid wieder da: der Waechter hat in 4 s nicht geoeffnet';
            closeModal('gs-nl-modal');
            localStorage.setItem('gs_sb_token', 'ohnepunkte');
            if (!sbIsLoggedIn()) return 'Fall nicht hergestellt: sbIsLoggedIn() sagt mit Token ohne Punkte und uid schon „nein"';
            const r2 = gsErinnerungZuHeute();
            if (r2 !== 'wartet' || offen()) return 'Token ohne drei Teile, sbIsLoggedIn() sagt noch „ja" (die ersten 500 ms): erwartet „wartet", gemessen ' + r2 + ' / offen ' + offen();
            localStorage.setItem('gs_sb_token', 'pruef.stand.token');
            if (!(await warteAuf(() => !!document.querySelector('#gs-nl-modal.open #gs-heute')))) return 'Token wieder gueltig: der Waechter hat in 4 s nicht geoeffnet';
            return null;
          } finally { localStorage.setItem('gs_sb_uid', uid); localStorage.setItem('gs_sb_token', 'pruef.stand.token'); try { closeModal('gs-nl-modal'); } catch (e) {} }
        });
      } finally { await s.__zu(); }
    });
    // L5 · gezaehlt, nicht an der Uhr: setInterval wird gemerkt und von Hand getaktet
    await fall('L5 · der Eingang wartet 600 Blicke auf die Anmeldung und 20 auf den Abgleich', async () => {
      const s = await bereit();
      try {
        return await s.evaluate(() => {
          const echt = window.setInterval, gemerkt = []; let fang = false;
          window.setInterval = function (fn) { if (fang) { gemerkt.push(fn); return 987654; } return echt.apply(window, arguments); };
          const H = document.documentElement, offen = () => !!document.querySelector('#gs-nl-modal.open');
          const ruf = () => { fang = true; try { return gsErinnerungZuHeute(); } finally { fang = false; } };
          try {
            H.classList.add('gs-preauth');
            const r1 = ruf(), r2 = ruf();
            if (r1 !== 'wartet' || r2 !== 'wartet') return 'am Anmeldebildschirm erwartet „wartet", gemessen ' + r1 + ' / ' + r2;
            if (gemerkt.length !== 1) return 'zwei Tipps ergeben ' + gemerkt.length + ' Waechter, erwartet 1';
            const takt = gemerkt[0];
            for (let i = 0; i < 599; i++) takt();
            if (!window._gsErinnerung) return 'nach 599 Blicken ist der Waechter schon weg (erwartet: der 600. beendet ihn)';
            takt();
            if (window._gsErinnerung) return 'nach 600 Blicken wartet der Waechter weiter — er endet nie';
            if (offen()) return 'nach 600 Blicken ist der Rahmen offen, obwohl der Anmeldebildschirm steht';
            H.classList.remove('gs-preauth');
            for (let i = 0; i < 5; i++) takt();
            if (offen()) return 'ein beendeter Waechter hat nach der Anmeldung doch noch geoeffnet';
            // zweiter Durchgang: angemeldet, der Abgleich bleibt aus
            gemerkt.length = 0;
            H.classList.add('gs-preauth');
            if (ruf() !== 'wartet' || gemerkt.length !== 1) return 'zweiter Durchgang: kein neuer Waechter';
            H.classList.remove('gs-preauth');
            window._gsInitialSyncDone = false;
            const t2 = gemerkt[0];
            for (let i = 0; i < 19; i++) t2();
            if (offen()) return 'ohne Abgleich schon vor dem 20. Blick offen';
            t2();
            if (!document.querySelector('#gs-nl-modal.open #gs-heute')) return 'nach 20 Blicken ohne Abgleich ging „Heute" nicht auf — der Tipp wartet ewig';
            return null;
          } finally { window.setInterval = echt; H.classList.remove('gs-preauth'); try { closeModal('gs-nl-modal'); } catch (e) {} }
        });
      } finally { await s.__zu(); }
    });
    // L6 · nichts faellig bzw. keine Pflanze: das Fenster geht trotzdem auf und sagt den Zustand
    await fall('L6 · nichts faellig / keine Pflanze: „Heute" sagt es', async () => {
      const s = await bereit();
      try {
        return await s.evaluate(() => {
          const jetzt = new Date().toISOString();
          // OHNE window.: myPlants und plantings sind Skript-Bereichs-Namen
          myPlants.concat(plantings).forEach(p => { if (p && p.tasks) Object.keys(p.tasks).forEach(k => { if (p.tasks[k]) { p.tasks[k].lastDone = jetzt; delete p.tasks[k].snoozedUntil; } }); });
          const r1 = gsErinnerungZuHeute();
          const a = { leer: !!document.querySelector('#gs-heute .gs-heute-leer'), karten: document.querySelectorAll('#gs-heute .due-card').length, faellig: (document.querySelector('#gs-heute .gs-heute-zahl') || {}).dataset };
          if (r1 !== 'offen') return 'nichts faellig: erwartet „offen", gemessen ' + r1;
          if (a.faellig && a.faellig.faellig !== '0') return 'Fall nicht hergestellt: nach dem Abhaken aller Aufgaben sind noch ' + a.faellig.faellig + ' faellig';
          if (!a.leer) return 'nichts faellig: das Fenster sagt es nicht (.gs-heute-leer fehlt)';
          myPlants.length = 0; plantings.length = 0;
          const r2 = gsErinnerungZuHeute();
          const t = (document.querySelector('#gs-heute .gs-heute-leer') || {}).textContent || '';
          if (r2 !== 'offen') return 'keine Pflanze: erwartet „offen", gemessen ' + r2;
          if (!t) return 'keine Pflanze: .gs-heute-leer fehlt';
          if (document.querySelectorAll('#gs-heute .due-card').length) return 'keine Pflanze, aber Aufgabenkarten im Fenster';
          return null;
        });
      } finally { await s.__zu(); }
    });
    // L7 · besetzt: ein fremdes Fenster im Rahmen oder ein Vollbild-Fenster wird nicht ueberschrieben
    await fall('L7 · ein besetzter Rahmen bleibt stehen, ein Satz sagt, wo die Liste ist', async () => {
      const s = await bereit();
      try {
        return await s.evaluate(() => {
          const echt = window.gsToast, toasts = [];
          window.gsToast = function (t) { toasts.push(String(t)); };
          const q = document.getElementById('modal-daily-quiz'); const qAlt = q ? q.style.display : '';
          try {
            _gsNlOpen('<div id="pruef-fremd">x</div>');
            const r1 = gsErinnerungZuHeute();
            if (r1 !== 'besetzt') return 'fremdes Fenster im Rahmen: erwartet „besetzt", gemessen ' + r1;
            if (!document.getElementById('pruef-fremd')) return 'das fremde Fenster im Rahmen wurde ersetzt';
            const meine = toasts.filter(t => t.indexOf('Deine Aufgaben stehen unter') === 0);
            if (meine.length !== 1) return 'erwartet genau ein Satz „Deine Aufgaben stehen unter …", gemessen ' + meine.length + ' (' + toasts.length + ' Toasts)';
            closeModal('gs-nl-modal');
            if (!q) return 'Fall nicht hergestellt: #modal-daily-quiz fehlt';
            q.style.display = 'flex';
            if (!q.getClientRects().length) return 'Fall nicht hergestellt: das Tagesquiz ist nicht sichtbar';
            const r2 = gsErinnerungZuHeute();
            if (r2 !== 'besetzt') return 'sichtbares Tagesquiz: erwartet „besetzt", gemessen ' + r2;
            if (document.querySelector('#gs-nl-modal.open')) return 'der Rahmen ging ueber dem Tagesquiz auf';
            q.style.display = qAlt;
            // Am <body> liegt vor dem Rahmen: besetzt. Menue und Aufgaben-Zettel dagegen nicht — „Heute" geht darueber auf.
            const d = document.createElement('div'); d.className = 'gs-dyn-overlay';
            d.style.cssText = 'position:fixed;inset:0;z-index:9000'; document.body.appendChild(d);
            const rD = gsErinnerungZuHeute(); d.remove();
            if (rD !== 'besetzt') return 'Dialog am <body>: erwartet „besetzt", gemessen ' + rD;
            for (const [n, auf, zu] of [['Menue', openMainMenu, closeMainMenu], ['Zettel', () => { switchTab('favs'); gsRenderTaskNote(); gsToggleTaskNote(true); gsToggleTaskNote(); }, () => { gsToggleTaskNote(true); switchTab('home'); }]]) {
              auf();
              const el = document.getElementById(n === 'Menue' ? 'main-menu' : 'gs-task-note-pop');
              if (!_gsSichtbar(el)) return 'Fall nicht hergestellt: ' + n + ' nicht sichtbar';
              const r = gsErinnerungZuHeute(), h = document.getElementById('gs-heute');
              if (r !== 'offen' || !h || h.closest('.open') === null) return 'offen(' + n + '): erwartet „offen", gemessen ' + r;
              const b = h.getBoundingClientRect(), o = document.elementFromPoint(b.left + b.width / 2, b.top + 20);
              if (!o || !o.closest('#gs-nl-modal')) return '„Heute" liegt unter: ' + n + ' (' + (o && (o.id || o.className)) + ')';
              closeModal('gs-nl-modal'); document.getElementById('gs-heute').remove(); zu();
            }
            // Gegenrichtung: ein offenes „Heute" ist NICHT besetzt (es wird neu gezeichnet)
            gsHeuteOeffnen();
            const r3 = gsErinnerungZuHeute();
            if (r3 !== 'offen') return 'offenes „Heute": erwartet „offen", gemessen ' + r3;
            return null;
          } finally { window.gsToast = echt; if (q) q.style.display = qAlt; try { closeModal('gs-nl-modal'); } catch (e) {} }
        });
      } finally { await s.__zu(); }
    });
    // L8 · die Glocke: die Mitteilung desselben Pushs hat ein Ziel
    await fall('L8 · Glocke: plant_tasks und weekly_summary fuehren zu „Heute"', async () => {
      const s = await bereit();
      try {
        await s.evaluate(() => {
          window.__toasts = []; const echt = window.gsToast; window.gsToast = function (t) { window.__toasts.push(String(t)); return echt.apply(this, arguments); };
          window.gsNotifPull = async () => {};
          window.gsNotifArchiveOne = function () {};   // sonst verschwindet die zweite Zeile nicht — aber der Server ist hier nicht das Thema
        });
        for (const art of ['plant_tasks', 'weekly_summary']) {
          const titel = 'Pruef-' + art;
          await s.evaluate(({ art, titel }) => {
            window._gsServerNotifs = [{ id: 'n-' + art, kind: art, title: titel, body: 'x', link: null, is_read: false, created_at: new Date().toISOString() }];
            gsOpenNotifCenter();
          }, { art, titel });
          const zeile = s.locator('#modal-notif-center .gs-nc-row-body', { hasText: titel });
          if (!(await zeile.count())) return art + ': die Mitteilung steht nicht in der Glocke (Fall nicht hergestellt)';
          await zeile.first().click();
          try { await s.waitForSelector('#gs-nl-modal.open #gs-heute', { timeout: 3000 }); } catch (e) { return art + ': nach dem Tipp ging „Heute" in 3 s nicht auf (Toasts: ' + JSON.stringify(await s.evaluate(() => window.__toasts)).slice(0, 160) + ')'; }
          const z = await s.evaluate(() => ({ glocke: !!document.querySelector('#modal-notif-center.open'), keinZiel: window.__toasts.filter(t => t.indexOf('kein Ziel hinterlegt') >= 0).length }));
          if (z.glocke) return art + ': die Glocke steht noch offen';
          if (z.keinZiel) return art + ': „kein Ziel hinterlegt" wurde gemeldet';
          await s.evaluate(() => { closeModal('gs-nl-modal'); });
          await s.waitForFunction(() => !document.querySelector('#gs-nl-modal.open'), null, { timeout: 3000 });
        }
        const proto = await s.evaluate(() => [_gsNotifZiel('constructor'), _gsNotifZiel('__proto__'), _gsNotifZiel('toString')]);
        if (proto.some(x => x !== null)) return 'eine Art aus der Prototypkette bekommt ein Ziel: ' + JSON.stringify(proto).slice(0, 160);
        return null;
      } finally { await s.__zu(); }
    });
    // L9 · die lokale Meldung: ein Tipp fuehrt zu „Heute" — und nur die Aufgaben-Erinnerung traegt ein Ziel
    await fall('L9 · lokale Meldung: der Tipp oeffnet „Heute"', async () => {
      const s = await bereit();
      try {
        await s.evaluate(() => {
          window.__meld = [];
          window.Notification = class { constructor(t, o) { this.t = t; this.o = o || {}; this.onclick = null; window.__meld.push(this); } static get permission() { return 'granted'; } static requestPermission() { return Promise.resolve('granted'); } close() {} };
          localStorage.setItem('gs_notif_enabled', '1');
          localStorage.setItem('gs_push_settings', '{"quietStart":0,"quietEnd":0}');
          localStorage.removeItem('gs_notif_kat');
          scheduleAllNotifications();
        });
        try { await s.waitForFunction(() => window.__meld.some(m => m.o.tag === 'gs-tasks-heute'), null, { timeout: 3000 }); } catch (e) { return 'Fall nicht hergestellt: keine Meldung mit dem Tag gs-tasks-heute (' + (await s.evaluate(() => window.__meld.map(m => m.o.tag).join(',') + ' · Grund ' + (gsNotif.letzterGrund ? gsNotif.letzterGrund() : '?'))) + ')'; }
        return await s.evaluate(() => {
          const m = window.__meld.filter(x => x.o.tag === 'gs-tasks-heute')[0];
          if (typeof m.onclick !== 'function') return 'die Aufgaben-Meldung hat keinen Klick-Weg (onclick ist ' + typeof m.onclick + ')';
          m.onclick();
          if (!document.querySelector('#gs-nl-modal.open #gs-heute')) return 'nach dem Tipp auf die Meldung ist „Heute" nicht offen';
          closeModal('gs-nl-modal');
          const vor = window.__meld.length;
          const ok = gsNotif.show({ title: 'x', dringend: true });
          const n = window.__meld[window.__meld.length - 1];
          if (!ok || window.__meld.length !== vor + 1) return 'Fall nicht hergestellt: gsNotif.show hat keine zweite Meldung erzeugt';
          if (n.onclick) return 'eine Meldung ohne Ziel traegt einen Klick-Weg';
          return null;
        });
      } finally { await s.__zu(); }
    });
    // L10 · die Doktor-Nachfrage ersetzt kein offenes Fenster — und kommt, wenn der Rahmen frei ist
    await fall('L10 · die Doktor-Nachfrage laesst ein offenes Fenster stehen', async () => {
      const s = await bereit();
      try {
        const a = await s.evaluate(async () => {
          window.__sbEcht = window.sbFetch;
          window.sbFetch = async function (p) { if (String(p).indexOf('fn_followup_due') >= 0) return { data: [{ id: 'd1', plant_name: 'Basilikum' }], error: null }; return { data: [], error: null }; };
          const merker = () => Object.keys(sessionStorage).filter(k => k.indexOf('gs_followup_shown_') === 0);
          merker().forEach(k => sessionStorage.removeItem(k));
          if (typeof sbIsLoggedIn !== 'function' || !sbIsLoggedIn()) return 'Fall nicht hergestellt: die Seite ist nicht angemeldet';
          gsHeuteOeffnen();
          await gsDoctorCheckFollowups();
          if (!document.querySelector('#gs-nl-modal.open #gs-heute')) return 'die Nachfrage hat „Heute" ersetzt (im Rahmen steht: ' + ((document.querySelector('#gs-nl-modal h3') || {}).textContent || '?').slice(0, 60) + ')';
          if (merker().length) return 'der Tages-Merker ist gesetzt, obwohl die Nachfrage nicht gezeigt wurde — sie kaeme heute nie mehr';
          closeModal('gs-nl-modal');
          return null;
        });
        if (a) return a;
        await s.waitForTimeout(300);
        return await s.evaluate(async () => {
          try {
            await gsDoctorCheckFollowups();
            const h = [...document.querySelectorAll('#gs-nl-modal.open h3')].map(x => x.textContent).join(' | ');
            if (h.indexOf('Wie geht es') < 0) return 'bei freiem Rahmen kam die Nachfrage nicht (h3: ' + h.slice(0, 80) + ') — der Riegel haelt sie immer zurueck';
            if (!Object.keys(sessionStorage).some(k => k.indexOf('gs_followup_shown_') === 0)) return 'die Nachfrage wurde gezeigt, der Tages-Merker fehlt';
            return null;
          } finally { window.sbFetch = window.__sbEcht; try { closeModal('gs-nl-modal'); } catch (e) {} }
        });
      } finally { await s.__zu(); }
    });
    // L11 · K2: die App ist schon offen, der Worker navigiert im selben Dokument auf „/#heute" (kein Neuladen).
    // Gemessen vor der Reparatur: nichts ging auf, der Anker blieb stehen, und der popstate-Zuhoerer nahm die
    // Navigation als Zurueck-Druck (der Tab sprang von „Meine Pflanzen" auf die Startseite).
    await fall('L11 · App offen, die Adresse bekommt #heute: „Heute" geht auf — und nur bei diesem Anker', async () => {
      const s = await bereit();
      try {
        await s.evaluate(() => { window.__selbesDokument = 1; switchTab('favs'); });
        try { await s.waitForFunction(() => { const a = document.querySelectorAll('.screen.active'); return a.length === 1 && a[0].id === 'screen-favs' && !!(history.state && history.state.gsBack); }, null, { timeout: 5000 }); }
        catch (e) { return 'Fall nicht hergestellt: „Meine Pflanzen" ist nicht aktiv oder der Verlaufs-Eintrag steht nicht'; }
        await s.evaluate(() => { location.hash = '#heute'; });
        try { await s.waitForSelector(OFFEN, { timeout: 3000 }); } catch (e) { const l = await lage(s); return '„Heute" ging in 3 s nicht auf (aktiv ' + l.aktiv.join(',') + ', Rahmen offen ' + l.offen + ', Adresse ' + JSON.stringify(l.search + l.hash) + ')'; }
        await s.waitForFunction(() => location.hash === '', null, { timeout: 2000 }).catch(() => {});
        const l = await lage(s);
        if (!(await s.evaluate(() => window.__selbesDokument === 1))) return 'Fall nicht hergestellt: die Seite hat neu geladen (gemeint ist die Navigation im selben Dokument)';
        if (l.hash !== '' || l.search !== '') return 'die Adresse ist nicht aufgeraeumt: ' + JSON.stringify(l.search + l.hash) + ' — ein Neuladen oeffnete das Fenster erneut';
        if (l.aktiv.length !== 1 || l.aktiv[0] !== 'screen-favs') return 'die Navigation auf #heute wurde als Zurueck-Druck genommen: aktiv ist ' + JSON.stringify(l.aktiv) + ', erwartet screen-favs';
        if (!(await heuteObenauf(s))) return '„Heute" ist offen, aber an seiner Stelle liegt etwas anderes obenauf';
        // Gegenrichtung: jeder andere Anker oeffnet „Heute" nicht und bleibt in der Adresse stehen
        await s.evaluate(() => { closeModal('gs-nl-modal'); });
        for (const anker of ['#geraet-pruef', '#post-pruef', '#heute2', '#Heute']) {
          await s.evaluate((a) => { location.hash = a; }, anker);
          await s.waitForTimeout(350);
          const g = await lage(s);
          if (g.heute) return anker + ' hat „Heute" geoeffnet — der Zuhoerer gilt nur fuer #heute';
          if (g.hash !== anker) return anker + ' steht nicht mehr in der Adresse (' + JSON.stringify(g.hash) + ') — fremde Anker bleiben unberuehrt';
        }
        // Besetzt: ein fremdes Fenster im Rahmen bleibt stehen (wie L7), die Navigation schliesst es nicht
        const b = await s.evaluate(async () => {
          const echt = window.gsToast, toasts = [];
          window.gsToast = function (t) { toasts.push(String(t)); };
          try {
            history.replaceState(history.state, '', location.pathname);
            _gsNlOpen('<div id="pruef-fremd">x</div>');
            await new Promise(r => setTimeout(r, 300));   // _gsHistSyncBald (120 ms) hat den Verlaufs-Eintrag gesetzt
            location.hash = '#heute';
            for (let i = 0; i < 30 && location.hash !== ''; i++) await new Promise(r => setTimeout(r, 100));
            if (location.hash !== '') return 'besetzt: der Anker steht nach 3 s noch in der Adresse';
            if (!document.querySelector('#gs-nl-modal.open #pruef-fremd')) return 'besetzt: das fremde Fenster im Rahmen ist weg (geschlossen oder durch „Heute" ersetzt: ' + !!document.getElementById('gs-heute') + ')';
            const meine = toasts.filter(t => t.indexOf('Deine Aufgaben stehen unter') === 0);
            if (meine.length !== 1) return 'besetzt: erwartet genau ein Satz „Deine Aufgaben stehen unter …", gemessen ' + meine.length;
            return null;
          } finally { window.gsToast = echt; try { closeModal('gs-nl-modal'); } catch (e) {} }
        });
        return b;
      } finally { await s.__zu(); }
    });
    // L12 · K3: ?screen=<Name aus der Prototypkette>. Gemessen vor der Reparatur: SCREEN_MAP['constructor'] ist eine
    // Funktion, switchTab bekam sie, und KEIN Bildschirm war mehr aktiv — die App stand leer.
    await fall('L12 · ?screen=constructor / __proto__ / toString lassen den Bildschirm stehen', async () => {
      // Die Gegenrichtung steht in L1/L2: ?screen=favs oeffnet weiter „Meine Pflanzen" (sonst waere „nie umschalten" gruen).
      for (const name of ['constructor', '__proto__', 'toString']) {
        const s = await neueSeite('?screen=' + name);
        try {
          // der Parameter verschwindet fuer einen unbekannten Bildschirm sofort (im Handler, nicht erst im Zeitgeber)
          try { await s.waitForFunction(() => location.search === '', null, { timeout: 8000 }); } catch (e) { return name + ': der Parameter steht nach 8 s noch in der Adresse (' + (await lage(s)).search + ')'; }
          await s.waitForTimeout(1300);   // laenger als der Zeitgeber des Handlers (800 ms), der frueher switchTab rief
          const l = await lage(s);
          if (l.aktiv.length !== 1 || l.aktiv[0] !== 'screen-home') return '?screen=' + name + ': erwartet genau screen-home aktiv, gemessen ' + JSON.stringify(l.aktiv) + ' — die App steht leer';
          if (l.search !== '') return '?screen=' + name + ': der Parameter ist wieder in der Adresse: ' + l.search;
          if (l.offen) return '?screen=' + name + ': ein Fenster ging auf';
        } finally { await s.__zu(); }
      }
      return null;
    });
    // L13 · Nachzug zu #383 (Lage G): Kaltstart mit „/#heute", und in den 800 ms zwischen Handler und Zeitgeber legt
    // etwas den Zurueck-Eintrag an (hier ein Tab-Wechsel; _gsHistSync ruft pushState OHNE Adresse — der Eintrag erbt,
    // was gerade in der Adresse steht). Gemessen vor der Reparatur: der Anker stand bis zum Zeitgeber in der Adresse,
    // im Verlauf blieb ein Eintrag „/#heute" liegen, der erste Zurueck-Druck landete dort (popstate nimmt ihn nicht
    // an, hashchange oeffnet „Heute" neu), und der zweite verliess die App bei offenem Fenster.
    // Der Verlauf selbst ist nicht lesbar; gemessen wird (a) die Adresse VOR dem fruehen Eintrag und IM pushState,
    // (b) was zwei Zurueck-Drucke wirklich tun. „Frueh" ist belegt, nicht angenommen: beim pushState ist „Heute"
    // noch nicht offen (der Zeitgeber oeffnet es) — sonst ist der Fall nicht hergestellt und rot.
    await fall('L13 · /#heute und ein frueher Verlaufs-Eintrag: kein Eintrag erbt den Anker, Zurueck schliesst Schicht fuer Schicht', async () => {
      const s = await neueSeite('#heute', { init: () => {
        window.__push = [];
        try {
          const echt = history.pushState;
          history.pushState = function () {
            try { window.__push.push({ hash: location.hash, heute: !!document.getElementById('gs-heute') }); } catch (e) {}
            return echt.apply(this, arguments);
          };
        } catch (e) {}
        document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
          window.__frueh = { hash: location.hash, heute: !!document.getElementById('gs-heute') };
          try { switchTab('favs'); } catch (e) { window.__frueh.fehler = String(e && e.message || e); }
        }, 300));
      } });
      try {
        try { await s.waitForSelector(OFFEN, { timeout: 8000 }); } catch (e) { const l = await lage(s); return '„Heute" ging in 8 s nicht auf (aktiv ' + l.aktiv.join(',') + ', Adresse ' + JSON.stringify(l.search + l.hash) + ')'; }
        await s.evaluate(() => { window.__selbesDokument = 1; });
        const m = await s.evaluate(() => ({ frueh: window.__frueh || null, push: window.__push || [] }));
        if (!m.frueh || m.frueh.fehler) return 'Fall nicht hergestellt: der fruehe Tab-Wechsel lief nicht (' + JSON.stringify(m.frueh) + ')';
        if (!m.push.length) return 'Fall nicht hergestellt: kein pushState — der fruehe Tab-Wechsel hat keinen Verlaufs-Eintrag angelegt';
        if (m.frueh.heute || m.push[0].heute) return 'Fall nicht hergestellt: beim fruehen Eintrag war „Heute" schon offen — er kam NACH dem Zeitgeber (' + JSON.stringify(m) + ')';
        if (m.frueh.hash !== '') return 'der Anker steht nach dem Handler noch in der Adresse (' + JSON.stringify(m.frueh.hash) + ') — er wird erst im Zeitgeber entfernt';
        if (m.push[0].hash !== '') return 'der fruehe Verlaufs-Eintrag hat den Anker geerbt (' + JSON.stringify(m.push[0].hash) + ') — im Verlauf liegt ein Eintrag „/#heute"';
        // Seit #420 liegt je offener Schicht EIN Eintrag im Verlauf: der Tab und „Heute" darueber. Keiner erbt den Anker.
        await s.waitForFunction(() => window.__push.length >= 2, null, { timeout: 5000 }).catch(() => {});
        const pu = await s.evaluate(() => window.__push);
        if (pu.length !== 2 || pu.some(x => x.hash !== '')) return 'erwartet je Schicht einen Verlaufs-Eintrag ohne Anker (Tab und „Heute"), gemessen ' + JSON.stringify(pu);
        let l = await lage(s);
        if (l.aktiv.length !== 1 || l.aktiv[0] !== 'screen-favs') return 'erwartet screen-favs unter „Heute", gemessen ' + JSON.stringify(l.aktiv);
        if (l.hash !== '') return 'der Anker steht noch in der Adresse: ' + l.hash;
        // der Startbildschirm liegt in der ersten Sekunde noch ueber allem — erst danach ist „obenauf" eine Aussage
        try { await s.waitForFunction(() => !document.getElementById('gs-splash'), null, { timeout: 20000 }); } catch (e) { return 'der Startbildschirm (#gs-splash) steht nach 20 s noch'; }
        if (!(await heuteObenauf(s))) return '„Heute" ist offen, aber an seiner Stelle liegt etwas anderes obenauf';
        // Zurueck 1: schliesst „Heute" — landet nicht auf „/#heute", oeffnet nichts neu, verlaesst die App nicht
        const z1 = await s.evaluate(async () => {
          history.back();
          for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 100)); if (!document.querySelector('#gs-nl-modal.open') && history.state && history.state.gsBack) break; }
          return { dok: window.__selbesDokument === 1, hash: location.hash, offen: !!document.querySelector('#gs-nl-modal.open'), aktiv: [...document.querySelectorAll('.screen.active')].map(x => x.id), arm: !!(history.state && history.state.gsBack) };
        });
        if (!z1.dok) return 'Zurueck 1 hat die App verlassen (die Seite ist eine andere)';
        if (z1.hash !== '') return 'Zurueck 1 landete auf einem Eintrag mit Anker: ' + JSON.stringify(z1.hash);
        if (z1.offen) return 'Zurueck 1 hat „Heute" nicht geschlossen (bzw. neu geoeffnet) — Adresse ' + JSON.stringify(z1.hash);
        if (z1.aktiv.length !== 1 || z1.aktiv[0] !== 'screen-favs') return 'Zurueck 1 hat mehr als eine Schicht genommen: aktiv ' + JSON.stringify(z1.aktiv) + ', erwartet screen-favs';
        if (!z1.arm) return 'nach Zurueck 1 steht kein Verlaufs-Eintrag fuer den Tab — der naechste Druck verliesse die App';
        // Zurueck 2: der Tab geht auf die Startseite, die App bleibt
        const z2 = await s.evaluate(async () => {
          history.back();
          for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 100)); const a = document.querySelectorAll('.screen.active'); if (a.length === 1 && a[0].id === 'screen-home') break; }
          await new Promise(r => setTimeout(r, 300));
          return { dok: window.__selbesDokument === 1, hash: location.hash, offen: !!document.querySelector('#gs-nl-modal.open'), aktiv: [...document.querySelectorAll('.screen.active')].map(x => x.id) };
        });
        if (!z2.dok) return 'Zurueck 2 hat die App verlassen — erwartet war die Startseite';
        if (z2.aktiv.length !== 1 || z2.aktiv[0] !== 'screen-home') return 'Zurueck 2: erwartet screen-home, gemessen ' + JSON.stringify(z2.aktiv);
        if (z2.offen || z2.hash !== '') return 'Zurueck 2: ein Fenster ist offen (' + z2.offen + ') oder der Anker ist zurueck (' + JSON.stringify(z2.hash) + ')';
        return null;
      } finally { await s.__zu(); }
    });
    console.log('  ---');
    console.log('  Erinnerung → Heute: ' + erinnerungN + ' Fälle · davon rot: ' + erinnerungRot);
  }

  await browser.close();
  // v33.60: die Benachrichtigungs-Ziele und die Funktionsnamen in Feldern zaehlen mit.
  // Bis hierher stand „davon kaputt: N" bei den Benachrichtigungs-Zielen nur im Bericht —
  // der Exit-Code kannte die Zahl nicht (ein Bericht ist kein Tor, v33.60).
  process.exit((kaputt.length + ungesichert.length + klassenKette.length + oeffnerKaputt.length + ankerKaputt + verweisLeer + erinnerungRot +
    (menue ? menue.kaputt.length : 0) + (notif ? notif.kaputt.length : 0)) ? 1 : 0);
})();
