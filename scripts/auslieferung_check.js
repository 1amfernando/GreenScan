#!/usr/bin/env node
// auslieferung_check.js — liegt in dist/ genau das, was die App braucht? (schlanke Auslieferung, Scheibe 1)
//
//   node scripts/auslieferung_check.js
//
// Baut dist/ mit scripts/bau.py und prueft das Ergebnis. Die Sollliste kommt NICHT aus bau.py, sondern
// aus den zwei Listen des Falls „Web-Root" in robust_check.js (OEFFENTLICH, DATEI_OEFFENTLICH) — so
// halten sich beide gegenseitig. Reines Node, keine Seite, keine Pakete.
// Exit 0 = alles gut, Exit 1 = Verstoss, Exit 2 = nicht pruefbar (python3 fehlt).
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
  if (p === '') p = 'index.html';
  return [p, p + '.html'].some(k => fs.existsSync(path.join(basis, k)) && fs.statSync(path.join(basis, k)).isFile());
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
  gleich: (dist) => {
    const a = fs.readFileSync(path.join(WURZEL, 'index.html')), b = fs.readFileSync(path.join(dist, 'index.html'));
    return { f: a.equals(b) ? [] : ['dist/index.html weicht von der Quelle ab'], info: 'bytegleich, ' + a.length + ' Bytes' };
  },
};

let rot = 0;
function melde(name, f, info) {
  if (f.length) { rot++; console.log('  !! ' + name + '\n     ' + f.join(' · ')); }
  else console.log('  ok ' + name + ' — ' + info);
}

const bau = cp.spawnSync('python3', [path.join(__dirname, 'bau.py')], { encoding: 'utf8' });
if (bau.error) { console.log('nicht pruefbar: python3 laesst sich nicht starten (' + bau.error.message + ')'); process.exit(2); }
melde('Bau · scripts/bau.py baut dist/', bau.status === 0 ? [] : ['Exit ' + bau.status + ': ' + (bau.stderr || '').trim()], (bau.stdout || '').trim().split('\n').pop());
if (bau.status === 0) {
  for (const name of Object.keys(PRUEFUNGEN)) {
    try { const r = PRUEFUNGEN[name](DIST); melde(name, r.f, r.info); }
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
  } finally { fs.rmSync(probe, { recursive: true, force: true }); }
}
console.log(rot ? 'ROT: ' + rot : 'ROT: 0');
process.exit(rot ? 1 : 0);
