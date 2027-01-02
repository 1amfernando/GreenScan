#!/usr/bin/env node
// auslieferung_check.js — liegt in dist/ genau das, was die App braucht? (schlanke Auslieferung)
//
//   node scripts/auslieferung_check.js
//
// Baut dist/ mit scripts/bau.py und prueft das Ergebnis. Die Sollliste kommt NICHT aus bau.py, sondern
// aus den zwei Listen des Falls „Web-Root" in robust_check.js (OEFFENTLICH, DATEI_OEFFENTLICH) — so
// halten sich beide gegenseitig. Reines Node, keine Seite.
// Der Fall „schlank" haelt dist/index.html gegen die Quelle: gleiche Zeilen, gleiches Programm (Baum gegen Baum,
// mit dem Parser von ESLint — gesucht, wo statik_check ESLint sucht), gleiche Stile, und wirklich kleiner.
// Exit 0 = alles gut, Exit 1 = Verstoss, Exit 2 = nicht pruefbar (python3 oder der Parser fehlt).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const WURZEL = path.resolve(__dirname, '..');
const DIST = path.join(WURZEL, 'dist');
// Intern, obwohl in einem ausgelieferten Ordner (dazu jede *.md).
const AUSGENOMMEN = ['assets/icons/preview.html'];
const VERBOTEN = /(^|\/)(docs|scripts|supabase|android|store[^/]*|\.claude|\.github)\/|\.(md|sql)$/i;

const lies = (rel, basis) => fs.readFileSync(path.join(basis || WURZEL, rel), 'utf8');

// Alle Dateien unter `basis`, als Pfade mit „/". Punkt-Dateien (.DS_Store) zaehlen nur, wenn `alle`.
function dateien(basis, alle, unter) {
  let aus = [];
  for (const e of fs.readdirSync(path.join(basis, unter || ''), { withFileTypes: true })) {
    if (!alle && unter && e.name.startsWith('.')) continue;
    const rel = unter ? unter + '/' + e.name : e.name;
    if (e.isDirectory()) aus = aus.concat(dateien(basis, alle, rel));
    else aus.push(rel);
  }
  return aus;
}

function sollListe() {
  const rc = lies('scripts/robust_check.js');
  const block = rc.match(/const OEFFENTLICH = \{([\s\S]*?)\n\s*\};/);
  const muster = rc.match(/const DATEI_OEFFENTLICH = \/(.+)\/;/);
  if (!block || !muster) throw new Error('OEFFENTLICH / DATEI_OEFFENTLICH in robust_check.js nicht lesbar');
  const ordner = [...block[1].matchAll(/^\s*'([^']+)':/gm)].map(m => m[1]);
  const re = new RegExp(muster[1]);
  let soll = fs.readdirSync(WURZEL, { withFileTypes: true }).filter(e => e.isFile() && re.test(e.name)).map(e => e.name);
  for (const o of ordner) soll = soll.concat(dateien(WURZEL, false, o));
  return soll.filter(r => !/\.md$/i.test(r) && AUSGENOMMEN.indexOf(r) < 0);
}

// Gibt es zu einer lokalen Adresse eine Datei in `basis`? Saubere Adressen (/privacy → privacy.html) wie beim Hoster.
function gibt(basis, adresse) {
  let p = adresse.split('#')[0].split('?')[0].replace(/^\.?\//, '');
  if (p === '' || p.endsWith('/')) p += 'index.html';   // Ordner-Adresse wie beim Hoster (/assets/tauhain/1/)
  return [p, p + '.html'].some(k => fs.existsSync(path.join(basis, k)) && fs.statSync(path.join(basis, k)).isFile());
}

// ── Schlanke Startseite: Quelle gegen Auslieferung ──────────────────────────
// Der Parser liegt neben ESLint (scripts/package.json); die Orte sind die aus statik_check.js.
function ladeParser() {
  for (const ort of [process.env.GS_ESLINT, path.join(__dirname, 'node_modules', 'eslint'), '/opt/node22/lib/node_modules/eslint'].filter(Boolean)) {
    for (const name of ['espree', 'acorn']) {
      try { const m = require(require.resolve(name, { paths: [ort] })); if (m && typeof m.parse === 'function') return { name, parse: m.parse }; } catch (_) {}
    }
  }
  return null;
}
const PARSER = ladeParser();

// Skripte ohne src (type leer, text/javascript, module) und Stile — bewusst nicht der Zerleger aus schlank.py. Tags werden samt
// Attributen gelesen (ein „<script>" in einem title="…" ist keins), und was der Browser als Text nimmt (textarea, xmp …), faellt weg.
function bloecke(html) {
  const aus = [], re = /<!--(?:-?>)?|<(?:[!?]|\/(?![a-z]))[^>]*>|<(\/?[a-z][^ \t\n\r\f\/>]*)([^>"']*(?:(?:"[^"]*"|'[^']*')[^>"']*)*)>/gi;
  const suche = (muster, ab) => { muster.lastIndex = ab; return muster.exec(html); };
  let m;
  while ((m = re.exec(html))) {
    if (!m[1]) { if (m[0] === '<!--') { const e = suche(/--!?>/g, re.lastIndex); re.lastIndex = e ? e.index + e[0].length : html.length; } continue; }
    const art = m[1].toLowerCase(), start = re.lastIndex;
    if (!/^(script|style|textarea|title|xmp|iframe|noembed|noframes|noscript)$/.test(art)) continue;
    const e = suche(new RegExp('</' + art + '(?=[ \\t\\n\\r\\f/>])', 'gi'), start), ende = e ? e.index : -1;
    if (ende < 0) break;
    re.lastIndex = ende;
    const attr = {};
    for (const [, name, x, y, z] of m[2].matchAll(/([^ \t\n\r\f\/>=]+)(?:[ \t\n\r\f]*=[ \t\n\r\f]*(?:"([^"]*)"|'([^']*)'|([^ \t\n\r\f>]*)))?/g)) {
      if (!(name.toLowerCase() in attr)) attr[name.toLowerCase()] = x || y || z || '';
    }
    const typ = (attr.type || '').toLowerCase();
    if (art === 'script' ? 'src' in attr || ['', 'text/javascript', 'module'].indexOf(typ) < 0 : art !== 'style' || (typ && typ !== 'text/css')) continue;
    aus.push({ art, start, ende, modul: typ === 'module', zeile: 0, text: html.slice(start, ende) });
  }
  let pos = 0, zeile = 1;
  for (const b of aus) { for (; pos < b.start; pos++) if (html.charCodeAt(pos) === 10) zeile++; b.zeile = zeile; }
  return aus;
}

// Erster Unterschied zweier Baeume, oder null. Uebergangen werden nur die Spalten und `raw` eines Literals; die Zeilen zaehlen.
function baumUnterschied(x, y) {
  const stapel = [[x, y, x]];
  while (stapel.length) {
    const [a, b, ort] = stapel.pop();
    if (a === b || (a !== a && b !== b)) continue;
    const wo = 'Zeile ' + (ort && ort.loc ? ort.loc.start.line : '?') + ', ' + ((ort && ort.type) || '');
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return wo + ': ' + String(a).slice(0, 40) + ' → ' + String(b).slice(0, 40);
    if (a instanceof RegExp || b instanceof RegExp) { if (String(a) !== String(b)) return wo + ': ' + a + ' → ' + b; continue; }
    if (a.loc && b.loc && a.type) for (const k of ['start', 'end']) if (a.loc[k].line !== b.loc[k].line) return wo + ': steht auf einer anderen Zeile (' + a.loc[k].line + ' → ' + b.loc[k].line + ')';
    const weg = k => k === 'start' || k === 'end' || k === 'range' || k === 'loc' || (k === 'raw' && a.type === 'Literal');
    const ka = Object.keys(a).filter(k => !weg(k)), kb = Object.keys(b).filter(k => !weg(k));
    if (ka.join() !== kb.join()) return wo + ': andere Teile';
    for (const k of ka) stapel.push([a[k], b[k], a.type ? a : ort]);
  }
  return null;
}
function programmUnterschied(a, b, modul) {
  const baum = (t, wer) => {
    try { return PARSER.parse(t, { ecmaVersion: 'latest', sourceType: modul ? 'module' : 'script', loc: true }); }
    catch (e) { throw new Error(wer + ' parst nicht: ' + e.message); }
  };
  try { return baumUnterschied(baum(a, 'die Quelle'), baum(b, 'die schlanke Fassung')); } catch (e) { return e.message; }
}

// Token eines Stils ohne Kommentare, dazu ihre Zeilen (ab 1, je Block). Leerraum zaehlt (im Selektor trennt er), ausser neben { } ; , und an den Enden.
function cssToken(t) {
  const aus = [], zeilen = [];
  let zeile = 1;
  const dazu = (s, z) => { aus.push(s); zeilen.push(z); };
  for (const [s] of t.matchAll(/\/\*[\s\S]*?\*\/|"[^"\\]*(?:\\[\s\S][^"\\]*)*"|'[^'\\]*(?:\\[\s\S][^'\\]*)*'|url\(\s*(?!["'\s])[^)\\]*(?:\\[\s\S][^)\\]*)*\)|(?:[\w-]|[^\x00-\x7f]|\\(?:[0-9a-f]{1,6}\s?|[^\n0-9a-f]))+|\s+|[\s\S]/gi)) {
    const hier = zeile;
    zeile += s.split('\n').length - 1;
    if (s.startsWith('/*')) continue;
    if (/^\s+$/.test(s)) { if (aus.length && aus[aus.length - 1] !== ' ' && !/^[{};,]$/.test(aus[aus.length - 1])) dazu(' ', 0); continue; }
    if (/^[{};,]$/.test(s) && aus[aus.length - 1] === ' ') { aus.pop(); zeilen.pop(); }
    dazu(s, hier);
  }
  if (aus[aus.length - 1] === ' ') { aus.pop(); zeilen.pop(); }
  return { aus, zeilen };
}
// Lizenzvermerke bleiben immer stehen. Auch in Zeichenketten bleibt alles stehen, darum genuegt es, sie zu zaehlen.
const lizenzen = t => (t.match(/\/[*\/]!|@license|@preserve|copyright/gi) || []).length;

function vergleiche(quelle, neu, gruende) {
  const f = [], za = quelle.split('\n').length, zb = neu.split('\n').length, a = bloecke(quelle), b = bloecke(neu);
  let offen = 0;
  if (za !== zb) f.push('Zeilen: ' + za + ' in der Quelle, ' + zb + ' in dist/');
  if (a.length !== b.length) f.push('Bloecke: ' + a.length + ' in der Quelle, ' + b.length + ' in dist/');
  else {
    let pa = 0, pb = 0;
    a.forEach((x, i) => {
      const y = b[i], name = x.art + ' Zeile ' + x.zeile;
      if (quelle.slice(pa, x.start) !== neu.slice(pb, y.start)) f.push('ausserhalb der Bloecke veraendert, vor ' + name);
      pa = x.ende; pb = y.ende;
      if (x.zeile !== y.zeile) f.push(name + ' beginnt in dist/ auf Zeile ' + y.zeile);
      if (x.text === y.text) { if (!gruende.has(name)) f.push(name + ' ist nicht kleiner, und der Bericht nennt keinen Grund'); return; }
      if (y.text.length >= x.text.length) f.push(name + ' ist nicht kleiner geworden');
      if (lizenzen(x.text) !== lizenzen(y.text)) f.push(name + ': Lizenzvermerk fehlt (' + lizenzen(x.text) + ' → ' + lizenzen(y.text) + ')');
      if (x.art === 'style') {
        const p = cssToken(x.text), q = cssToken(y.text), s = p.aus, t = q.aus, k = s.findIndex((w, j) => w !== t[j]);
        if (k >= 0 || s.length !== t.length) f.push(name + ': anderer Stil — ' + s.slice(Math.max(k, 0), k + 3).join('') + ' → ' + t.slice(Math.max(k, 0), k + 3).join(''));
        else {
          const j = p.zeilen.findIndex((z, i) => z !== q.zeilen[i]);
          if (j >= 0) f.push(name + ': „' + s[j] + '" steht auf einer anderen Zeile (' + (x.zeile + p.zeilen[j] - 1) + ' → ' + (y.zeile + q.zeilen[j] - 1) + ')');
        }
      } else if (!PARSER) offen++;
      else { const u = programmUnterschied(x.text, y.text, x.modul); if (u) f.push(name + ': anderes Programm — ' + u); }
    });
    if (quelle.slice(pa) !== neu.slice(pb)) f.push('ausserhalb der Bloecke veraendert, nach dem letzten');
  }
  return { f, offen, skripte: a.filter(x => x.art === 'script').length, stile: a.filter(x => x.art === 'style').length };
}

// Selbstprobe des Falls „schlank" an einer kleinen Seite: was schlank.py liefert, gilt; jeder Eingriff wird rot. Je Zeile Quelle und Soll
// (ohne Soll: bleibt, wie sie ist). Vom „<p title" an steht hier, was ein Zerleger fuer HTML verwechselt, wenn er nicht liest wie der Browser.
const PAARE = [['<title>// bleibt</title>  '], ['<style>'], ["  a::after { content: '/* bleibt */'; }  /* weg */", "a::after { content: '/* bleibt */'; }"],
  ['  b { width: 10px; }', 'b { width: 10px; }'], ['  /* weg */', ''], ['  b { --x:', 'b { --x:'], ['    1px,   /* bleibt: getPropertyValue liest roh */'], ['    2px; }'], ['</style>'],
  ['<script>'], ['  /*! bleibt */', '/*! bleibt */'], ["  var u = 'http://bleibt'; // weg", "var u = 'http://bleibt';"], ['  /* weg', ''], ['     weg */', ''],
  ['  var n = u.length / 2 + 1; // weg', 'var n = u.length / 2 + 1;'], ['</script>'], ['<script type="module">'], ['  export const m = 1; // weg', 'export const m = 1;'], ['</script>'],
  ['<p title="a > b <script>">  // bleibt</p>'], ['<!-- Ende mit Ausrufezeichen --!>'], ['<script>'], ['  var s = "-->", c = "<style>  /* bleibt */  </style>"; // weg', 'var s = "-->", c = "<style>  /* bleibt */  </style>";'], ['</SCRIPT>'],
  ['<script>'], ['  var g = 1; // </script\u00a0ist kein Ende', 'var g = 1;'], ['</script>'], ['<script data-x=" type=\'\' "type="text/template">'], ['  // bleibt  '], ['</script>'],
  ['<xmp><style>'], ['  /* bleibt */  '], ['</style></xmp><noscript><style>'], ['  /* bleibt */  '], ['</style></noscript><!x <style>'], ['  /* bleibt */  '], ['</style>'], ['']];
const MUSTER = PAARE.map(p => p[0]).join('\n'), MUSTER_SOLL = PAARE.map(p => p[p.length - 1]).join('\n');
function schlankProbe(ordner) {
  const q = path.join(ordner, 'q.html'), z = path.join(ordner, 'z.html'), f = [];
  fs.writeFileSync(q, MUSTER);
  const lauf = cp.spawnSync('python3', [path.join(__dirname, 'schlank.py'), q, z], { encoding: 'utf8' });
  if (lauf.status !== 0) return { f: ['schlank.py: Exit ' + lauf.status + ' ' + (lauf.stderr || '').trim()], offen: 0 };
  const gut = lies('z.html', ordner);
  const ist = gut.split('\n'), k = PAARE.findIndex((p, i) => p[p.length - 1] !== ist[i]);
  if (gut !== MUSTER_SOLL) f.push('schlank.py liefert fuer das Muster etwas anderes, Zeile ' + (k + 1) + ': ' + JSON.stringify(ist[k]) + ' statt ' + JSON.stringify((PAARE[k] || []).slice(-1)[0]));
  const r = vergleiche(MUSTER, MUSTER_SOLL, new Map());
  if (r.f.length) f.push('das richtige Ergebnis wird rot: ' + r.f.join(' · '));
  const eingriffe = [
    ['Token im Skript', '/ 2 + 1', '/ 2 + 2', 'anderes Programm', true],
    ['Token im Modul', 'm = 1', 'm = 2', 'anderes Programm', true],
    ['Kommentarzeichen in der Zeichenkette (JS)', "'http://bleibt';", "'http:", 'anderes Programm', true],
    ['Token im Stil', '10px', '11px', 'anderer Stil'],
    ['Kommentarzeichen in der Zeichenkette (CSS)', '/* bleibt */', '', 'anderer Stil'],
    ['geloeschte Zeile', "';\n\n\n", "';\n\n", 'Zeilen:'],
    ['verschobener Umbruch im Skript', "\n\n\nvar n = u.length / 2 + 1;", "\n\nvar n = u.length / 2 + 1;\n", 'anderen Zeile', true],
    ['verschobener Umbruch im Stil', "}\nb { width: 10px; }\n", "}b { width: 10px; }\n\n", 'anderen Zeile'],
    ['Lizenzvermerk weg', '/*! bleibt */', '', 'Lizenzvermerk'],
    ['Text ausserhalb', '// bleibt</title>', '</title>', 'ausserhalb'],
    ['Block ohne Grund unveraendert', MUSTER_SOLL, MUSTER, 'keinen Grund'],
  ];
  for (const [was, von, zu, erwartet, brauchtParser] of eingriffe) {
    if (brauchtParser && !PARSER) continue;
    const kaputt = MUSTER_SOLL.replace(von, () => zu);
    if (kaputt === MUSTER_SOLL || vergleiche(MUSTER, kaputt, new Map()).f.join(' ').indexOf(erwartet) < 0) f.push('nicht gemeldet: ' + was);
  }
  // Ein schlank.py, das ohne Meldung eine leere Datei schreibt: bau.py muss die Quelle ausliefern.
  fs.copyFileSync(path.join(__dirname, 'bau.py'), path.join(ordner, 'bau.py'));
  fs.writeFileSync(path.join(ordner, 'schlank.py'), "def datei(quelle, ziel):\n    open(ziel, 'w').close()\n    return []\n");
  const leer = cp.spawnSync('python3', ['-c', 'import sys; sys.path.insert(0, sys.argv[1]); import bau; bau.WURZEL = sys.argv[2]; print(bau.schlanke_startseite(sys.argv[3])[0])', ordner, WURZEL, z], { encoding: 'utf8' });
  if (leer.status !== 0 || !/gescheitert/.test(leer.stdout) || !fs.readFileSync(z).equals(fs.readFileSync(path.join(WURZEL, 'index.html')))) f.push('bau.py liefert eine leere Startseite aus, wenn schlank.py nichts schreibt');
  return { f, offen: r.offen, eingriffe: eingriffe.length };
}

const PRUEFUNGEN = {
  liste: (dist) => {
    const soll = new Set(sollListe()), ist = new Set(dateien(dist, true));
    const fehlt = [...soll].filter(r => !ist.has(r)), zuviel = [...ist].filter(r => !soll.has(r));
    const f = [];
    if (soll.size < 40) f.push('Sollliste hat nur ' + soll.size + ' Dateien — sie liest offenbar etwas anderes');
    if (fehlt.length) f.push('fehlt in dist/: ' + fehlt.slice(0, 6).join(', '));
    if (zuviel.length) f.push('zu viel in dist/: ' + zuviel.slice(0, 6).join(', '));
    return { f, info: ist.size + ' Dateien, genau die Positivliste' };
  },
  intern: (dist) => {
    const funde = dateien(dist, true).filter(r => VERBOTEN.test(r));
    return { f: funde.length ? ['intern in dist/: ' + funde.slice(0, 6).join(', ')] : [], info: 'keine *.md, *.sql, docs/, scripts/, supabase/, android/, store*/, .claude/, .github/' };
  },
  adressen: (dist) => {
    const shell = lies('sw.js', dist).match(/const SHELL_URLS = \[([\s\S]*?)\n\];/);
    const sw = shell ? [...shell[1].replace(/^\s*\/\/.*$/gm, '').matchAll(/'([^']+)'/g)].map(m => m[1]) : [];
    // Nur woertliche Pfade: zusammengesetzte Werte aus JS („' + url + '") und fremde Adressen fallen heraus.
    const html = [...lies('index.html', dist).matchAll(/(?<![\w-])(?:src|href)\s*=\s*\\?(["'])((?:\.?\/)?[\w.\/-]*[a-z][\w.\/-]*(?:\?[\w=.&-]*)?)\\?\1/gi)]
      .map(m => m[2]).filter(u => u !== 'datei.svg');
    const um = lies('_redirects', dist).split('\n').map(z => z.split('#')[0].trim().split(/\s+/)).filter(t => t.length >= 3).map(t => t[1]);
    const f = [];
    if (sw.length < 20 || html.length < 20 || um.length < 2) f.push('zu wenig gelesen: SHELL_URLS ' + sw.length + ', src/href ' + html.length + ', _redirects ' + um.length);
    for (const [woher, l] of [['SHELL_URLS', sw], ['index.html', html], ['_redirects', um]]) {
      const tot = [...new Set(l)].filter(u => !gibt(dist, u));
      if (tot.length) f.push(woher + ' ohne Datei in dist/: ' + tot.slice(0, 6).join(', '));
    }
    return { f, info: 'SHELL_URLS ' + sw.length + ' · src/href ' + new Set(html).size + ' · Weiterleitungsziele ' + um.length + ' — alle da' };
  },
  // Was der Server auf unsere Seite zeigen laesst. push_helfer.mjs nannte icons/icon-96.png als Abzeichen der
  // Push-Nachricht, und die Datei gab es nie: live kam dafuer die App als HTML mit 200, also fiel es niemandem auf.
  server: (dist) => {
    const l = [];
    for (const rel of dateien(path.join(WURZEL, 'supabase/functions'), false)) {
      if (!/\.(ts|mjs|js)$/.test(rel)) continue;
      for (const m of lies('supabase/functions/' + rel).matchAll(/https:\/\/green-scan\.ch\/([\w.\/-]+\.(?:png|svg|ico|jpe?g|webp|json|js|css|html))\b/g)) l.push(m[1]);
    }
    const alle = [...new Set(l)], tot = alle.filter(u => !gibt(dist, u)), f = [];
    if (alle.length < 2) f.push('zu wenig gelesen: ' + alle.length + ' Adressen in supabase/functions');
    if (tot.length) f.push('supabase/functions zeigt auf Dateien, die nicht in dist/ liegen: ' + tot.slice(0, 6).join(', '));
    return { f, info: alle.length + ' Adressen aus supabase/functions — alle da' };
  },
  // Was JS, CSS, Manifest und die Nebenseiten nachladen. Liegt die Datei in der Quelle, aber nicht in dist/, laeuft es lokal
  // und in jedem anderen Pruefstand — und fehlt erst live. Zusammengesetzte Pfade ('docs/' + name) sieht der Fall nicht.
  code: (dist) => {
    const tot = new Set();
    let n = 0;
    for (const rel of dateien(dist, true).filter(r => /\.(html|css|json|m?js)$/.test(r) && !/^(data|assets\/pdfjs)\//.test(r))) {
      const t = lies(rel, dist).replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '').replace(/[\s;{}]\/\/\s.*$/gm, '');
      for (const m of t.matchAll(/(?:["'`]|url\()\.?\/?((?:[\w.-]+\/)*[\w.-]+\.[a-z][a-z0-9]{1,4})(?=[?#"'`)])/gi)) {
        n++;
        if (fs.existsSync(path.join(WURZEL, m[1])) && !gibt(dist, m[1])) tot.add(rel + ' → ' + m[1]);
      }
    }
    const f = n < 60 ? ['zu wenig gelesen: ' + n + ' Pfade'] : [];
    if (tot.size) f.push('liegt in der Quelle, nicht in dist/: ' + [...tot].slice(0, 6).join(', '));
    return { f, info: n + ' Pfade in HTML, JS, CSS und Manifest — keiner nur in der Quelle' };
  },
  schlank: (dist) => {
    const aus = bau.stdout || '';
    const gruende = new Map([...aus.matchAll(/Block Zeile (\d+) \((\w+)\) unveraendert: (.+)/g)].map(m => [m[2] + ' Zeile ' + m[1], m[3]]));
    const r = vergleiche(lies('index.html'), lies('index.html', dist), gruende);
    if (/gescheitert/.test(aus)) r.f.unshift(aus.split('\n').find(z => /gescheitert/.test(z)));
    if (r.skripte < 5 || r.stile < 5) r.f.push('zu wenig gelesen: ' + r.skripte + ' Skripte, ' + r.stile + ' Stile');
    const pack = cp.spawnSync('python3', ['-c', 'import sys,zlib\nfor p in sys.argv[1:]: print(len(zlib.compress(open(p,"rb").read())))',
      path.join(WURZEL, 'index.html'), path.join(dist, 'index.html')], { encoding: 'utf8' });
    const [vor, nach] = (pack.stdout || '').trim().split(/\s+/).map(Number);
    if (!(nach > 0 && nach <= vor * 0.8)) r.f.push('gepackt ' + vor + ' → ' + nach + ' Bytes: weniger als 20 % gespart');
    return { f: r.f, offen: r.offen, info: r.skripte + ' Skripte und ' + r.stile + ' Stile, gleiche Zeilen, ' + (r.offen ? '' : 'gleiche Baeume (' + PARSER.name + '), ')
      + 'gepackt ' + vor + ' → ' + nach + ' Bytes (−' + Math.round(100 - nach / vor * 100) + ' %)'
      + (gruende.size ? ' · unveraendert: ' + [...gruende].map(g => g.join(' — ')).join(', ') : '') };
  },
};

let rot = 0, offen = 0;
function melde(name, f, info, ohneParser) {
  if (f.length) { rot++; console.log('  !! ' + name + '\n     ' + f.join(' · ')); }
  else if (ohneParser) { offen++; console.log('  NICHT PRUEFBAR ' + name + ' — ' + ohneParser + ' Skripte ohne Baumvergleich: espree/acorn nicht gefunden (GS_ESLINT, scripts/node_modules/eslint, /opt/node22/lib/node_modules/eslint). Sonst: ' + info); }
  else console.log('  ok ' + name + ' — ' + info);
}

const bau = cp.spawnSync('python3', [path.join(__dirname, 'bau.py')], { encoding: 'utf8', env: Object.assign({}, process.env, { GS_BAU_ROH: '' }) });
if (bau.error) { console.log('nicht pruefbar: python3 laesst sich nicht starten (' + bau.error.message + ')'); process.exit(2); }
melde('Bau · scripts/bau.py baut dist/', bau.status === 0 ? [] : ['Exit ' + bau.status + ': ' + (bau.stderr || '').trim()], (bau.stdout || '').trim().split('\n').pop());
if (bau.status === 0) {
  for (const name of Object.keys(PRUEFUNGEN)) {
    try { const r = PRUEFUNGEN[name](DIST); melde(name, r.f, r.info, r.offen); }
    catch (e) { melde(name, [e.message], ''); }
  }
  // Selbstprobe: eine X.md und eine X.js, die eine Datei der Quelle laedt, muessen in einer Kopie anschlagen — sonst misst der Fall nichts.
  const probe = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-dist-'));
  try {
    for (const rel of dateien(DIST, true)) {
      fs.mkdirSync(path.dirname(path.join(probe, rel)), { recursive: true });
      fs.copyFileSync(path.join(DIST, rel), path.join(probe, rel));
    }
    fs.writeFileSync(path.join(probe, 'X.md'), 'Probe\n');
    fs.writeFileSync(path.join(probe, 'X.js'), "fetch('README.md');\n");
    const stumm = [['intern', 'X.md'], ['liste', 'X.md'], ['code', 'X.js → README.md']].filter(p => PRUEFUNGEN[p[0]](probe).f.join(' ').indexOf(p[1]) < 0).map(p => p[0]);
    melde('Selbstprobe · X.md und X.js in einer Kopie', stumm.length ? ['nicht gemeldet von: ' + stumm.join(', ')] : [], '„intern", „liste" und „code" werden rot');
    const s = schlankProbe(probe);
    melde('Selbstprobe · eine kleine Seite, ' + s.eingriffe + ' Eingriffe, ein leeres Ergebnis', s.f, 'Token, Zeile, Zeichenkette, Lizenz, Text ausserhalb und fehlender Grund werden rot; statt einer leeren geht die Quelle hinaus', s.offen);
  } finally { fs.rmSync(probe, { recursive: true, force: true }); }
}
console.log('ROT: ' + rot + (offen ? ' · NICHT PRUEFBAR: ' + offen : ''));
process.exit(rot ? 1 : offen ? 2 : 0);
