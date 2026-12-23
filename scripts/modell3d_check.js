#!/usr/bin/env node
// modell3d_check.js — zeigt das 3D-Modell einer Art nur, was belegt ist, und kommt an, was man antippt? (seit 22.12.2026)
//
//   node scripts/modell3d_check.js                 # alle Fälle
//   node scripts/modell3d_check.js --bilder <dir>  # dazu ein Bild je Bauplan (zum Ansehen, kein Urteil)
//
// Fälle (App über HTTP, weil Three.js unter /assets/ liegt; WebGL rechnet Chromium in Software):
//   M1  Zuordnung: keine Gattung in zwei Bauplänen; Einlese-Reste, die Hornisse und Mikro-Algen bekommen KEIN Modell
//   M2  jeder Bauplan lässt sich bauen, und jeder Teil hat eine Karte (Name, Botanik, Merkmal) — gerendert gelesen
//   M3  Antippen im Bild (echter Zeiger auf dem Canvas) öffnet die Karte, und die Kamera ist danach näher
//   M4  Giftiges: die Karte JEDES Teils nennt die Giftstufe; kein Satz der Liste mit einer Zusage steht da
//   M5  Sätze der Liste sind wörtlich; Einlese-Text (Schmeil/Fitschen) wird nie zitiert; Fremdtext bleibt Text
//   M6  ohne WebGL: Satz und bedienbare Teile-Knöpfe; Schliessen räumt Szene und Zustand
//   M8  der Doppelgänger aus der Liste steht auf jeder Teil-Karte (Bärlauch → Herbstzeitlose), eine Vorlage nie
//   M9  ein Artname, den GBIF nicht kennt (docs/arten-namen-gbif.csv), bekommt einen Hinweis und kein Modell
//   M11 eigene Art: „nicht geprüft“ und ihre Warnung stehen auf jeder Karte, auch ohne Giftstufe
//   M10 Three.js wird beim Start nicht ausgeführt
//   M7  jeder Satz ist unter 120 Zeichen — länger sammelt ihn die Übersetzung nicht ein
// Grenze: ob ein Bauplan BOTANISCH stimmt, sagt kein Prüfstand — das entscheidet die Liste GS_M3D_BAUPLAN, und die
// gehört einer Fachperson gezeigt.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const W = path.resolve(__dirname, '..'), bi = process.argv.indexOf('--bilder'), BILDER = bi > 0 ? process.argv[bi + 1] : null;
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
let rot = 0;
const fall = (n, ok, d) => { if (!ok) rot++; console.log((ok ? '  ok  ' : '  !!  ') + n + (d ? ' — ' + d : '')); };

(async () => {
  const srv = http.createServer((q, a) => {
    const p = path.join(W, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!p.startsWith(W + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'Content-Type': TYP[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(a);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const basis = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const seite = async (vor) => {
    const c = await br.newContext({ viewport: { width: 412, height: 860 }, serviceWorkers: 'block' }), p = await c.newPage(), fehler = [];
    p.on('pageerror', e => fehler.push(String(e.message)));
    await p.route('**/*', r => r.request().url().startsWith(basis) ? r.continue() : r.abort());
    await p.addInitScript(require('./_seed.js')); if (vor) await p.addInitScript(vor);
    await p.goto(basis + '/', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof gsArt3dOeffnen === 'function' && DB.length > 4000, null, { timeout: 30000 });
    await p.waitForTimeout(1500);
    return { p, c, fehler };
  };
  try {
    const { p, c, fehler } = await seite();
    const m1 = await p.evaluate(() => {
      const z = {}, dopp = []; Object.keys(GS_M3D_BAUPLAN).forEach(b => GS_M3D_BAUPLAN[b].split(' ').forEach(g => { if (z[g]) dopp.push(g); z[g] = b; }));
      const ohne = ['Vespa velutina', 'Vestiti x', 'Radulae x', 'Microcystis aeruginosa', 'constructor x', '__proto__', '', 'Cornus canadensis'].filter(l => _gsM3dBauplan({ lat: l }) !== null);
      const soll = { 'Mentha × piperita': 'lippe', 'Amanita phalloides': 'lamellen_volva', 'Conium maculatum': 'dolde', 'Taxus baccata': 'eibe', 'Potentilla erecta': 'allgemein' };
      return { dopp, ohne, falsch: Object.keys(soll).filter(l => _gsM3dBauplan({ lat: l }) !== soll[l]), mit: DB.filter(s => _gsM3dBauplan(s)).length, n: DB.length };
    });
    fall('M1 Zuordnung nur über die Gattung', !m1.dopp.length && !m1.ohne.length && !m1.falsch.length, `${m1.mit} von ${m1.n} Einträgen mit Modell · doppelt ${JSON.stringify(m1.dopp)} · dürften keins haben ${JSON.stringify(m1.ohne)} · falsch ${JSON.stringify(m1.falsch)}`);

    const m10 = await p.evaluate(() => ({ lib: typeof window.THREE, tag: document.querySelectorAll('script[src*="three"]').length, geladen: performance.getEntriesByType('resource').filter(e => /three\.min/.test(e.name) && e.initiatorType === 'script').length }));
    fall('M10 Three.js wird beim Start nicht ausgeführt (das Vorausladen im Leerlauf gab es schon), erst beim Öffnen eines Modells', m10.lib === 'undefined' && !m10.tag && !m10.geladen, JSON.stringify(m10));
    await p.evaluate(() => _gsLoadThree());
    const m2 = await p.evaluate(() => {
      const aus = {}, lang = [];
      Object.keys(GS_M3D_BAUPLAN).forEach(b => {
        try {
          const g = GS_M3D_BAUPLAN[b].split(' ')[0], sp = DB.find(s => _gsM3dBauplan(s) === b) || { lat: g + ' x', tox: 0 };
          const B = _gsM3dBauen(THREE, b, sp, null), schlecht = [];
          B.teile.forEach(t => { const k = _gsM3dTeil(t, b), h = k && _gsM3dKarte(sp, b, t); if (!k || !k.n || !k.s.length || !k.p.length || h.indexOf(k.n) < 0) schlecht.push(t); else [k.n].concat(k.s, k.p).forEach(x => { if (x.length >= 120) lang.push(t + ': ' + x); }); });
          let nan = 0; B.g.updateMatrixWorld(true); B.g.traverse(o => { if (o.geometry) { const a = o.geometry.attributes.position.array; for (let i = 0; i < a.length; i++) if (!isFinite(a[i])) { nan++; break; } } });
          if (schlecht.length || nan || B.teile.length < 2 || !_gsM3dName(b)) aus[b] = { schlecht, nan, teile: B.teile.length };
        } catch (e) { aus[b] = String(e.message); }
      });
      return { aus, lang, n: Object.keys(GS_M3D_BAUPLAN).length };
    });
    fall('M2 jeder Bauplan baut, jeder Teil hat eine Karte', !Object.keys(m2.aus).length, `${m2.n} Baupläne · ${JSON.stringify(m2.aus)}`);
    fall('M7 jeder Satz ist übersetzbar (unter 120 Zeichen)', !m2.lang.length, m2.lang.join(' | '));

    // M3 — echter Weg: Artendetail → Knopf → Tipp ins Bild
    const id = await p.evaluate(() => { const s = DB.find(x => x.lat === 'Amanita phalloides'); openDetail(s.id); return s.id; });
    const knopf = await p.locator('button[onclick*="gsArt3dOeffnen"]').count();
    if (knopf) await p.locator('button[onclick*="gsArt3dOeffnen"]').first().click();
    await p.waitForFunction(() => window._gsM3dState && _gsM3dState.B, null, { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(400);
    const vorher = await p.evaluate(() => { const s = window._gsM3dState; return s && s.B ? s.kamera.d : null; });
    const r = await p.locator('#gs-m3d-canvas').boundingBox();
    let getroffen = null;
    if (r) for (const [fx, fy] of [[0.5, 0.3], [0.5, 0.4], [0.5, 0.5]]) { await p.mouse.click(r.x + r.width * fx, r.y + r.height * fy); getroffen = await p.evaluate(() => _gsM3dState.teil || null); if (getroffen) break; }
    await p.waitForTimeout(1300);
    const m3 = await p.evaluate(() => ({ d: _gsM3dState && _gsM3dState.kamera.d, text: (document.getElementById('gs-m3d-karte') || {}).innerText || '', an: document.querySelectorAll('[data-teil][aria-pressed="true"]').length }));
    fall('M3 Tipp ins Bild öffnet die Karte und fährt heran', knopf === 1 && !!getroffen && m3.an === 1 && m3.d < vorher * 0.8, `Teil ${getroffen} · Abstand ${vorher && vorher.toFixed(2)} → ${m3.d && m3.d.toFixed(2)} · Karte ${m3.text.length} Zeichen`);

    const m4 = await p.evaluate(() => {
      const schlecht = [], zusage = []; let karten = 0;
      const giftig = DB.filter(s => (_gsArtAnzeige(s).tox >= 3) && _gsM3dBauplan(s));
      const teileVon = {}; Object.keys(GS_M3D_BAUPLAN).forEach(b => { const sp = DB.find(s => _gsM3dBauplan(s) === b); if (sp) teileVon[b] = _gsM3dBauen(THREE, b, sp, null).teile; });
      giftig.forEach(s => { const a = _gsArtAnzeige(s), b = _gsM3dBauplan(a); teileVon[b].forEach(t => { karten++; const d = document.createElement('div'); d.innerHTML = _gsM3dKarte(a, b, t); const g = d.querySelector('.gs-m3d-gift'); if (!g || g.innerText.indexOf(_gsToxInfo(a).label) < 0 && g.textContent.indexOf(_gsToxInfo(a).label) < 0) schlecht.push(s.id + '/' + t); }); });
      // eigener Massstab, nicht der der App
      DB.forEach(s => { const b = _gsM3dBauplan(s); if (!b) return; teileVon[b].forEach(t => _gsM3dListe(s, _gsM3dTeil(t, b)).forEach(x => { if (/essbar|geniessbar|roh |schmackhaft|speisepilz|verwendbar|unbedenklich|harmlos|delikat|gemüse|gewürz|nahrhaft|kochen|schmack|lecker|ungefährlich|vitamin|\bverträglich|gegessen|schnaps|marmelade|zutat|kaffee|für bier/i.test(x)) zusage.push(s.name + ': ' + x); })); });
      return { karten, arten: giftig.length, schlecht: schlecht.slice(0, 5), zusage: zusage.slice(0, 5) };
    });
    fall('M4 giftige Art: jede Teil-Karte warnt, keine Zusage', m4.arten > 100 && !m4.schlecht.length && !m4.zusage.length, `${m4.arten} Arten, ${m4.karten} Karten · ohne Warnung ${JSON.stringify(m4.schlecht)} · Zusagen ${JSON.stringify(m4.zusage)}`);

    const m11 = await p.evaluate(() => {
      const karte = z => { const d = document.createElement('div'); d.innerHTML = _gsM3dKarte(Object.assign({ id: 'cs_x', name: 'Eigene Probe', lat: 'Rosa probata', tox: null, toxic: false, _unverified: true, _eigen: true }, z), 'strauch', 'blatt'); return d.textContent; };
      const wort = karte({ warning: 'Tödlich giftig, alle Teile.' }), tox = karte({ toxic: true }), leer = karte({ warning: 'Keine' });
      return { wort: /nicht geprüft/.test(wort) && /Tödlich giftig, alle Teile/.test(wort), tox: /nicht geprüft/.test(tox) && /giftig\. Das gilt/.test(tox) && !/in der Liste/.test(tox), leer: /nicht geprüft/.test(leer) && !/Warnung zu dieser Art/.test(leer) };
    });
    fall('M11 eigene Art: jede Karte sagt „nicht geprüft“ und zeigt eine Warnung auch ohne Stufe — nie „in der Liste“', m11.wort && m11.tox && m11.leer, JSON.stringify(m11));

    const m5 = await p.evaluate(() => {
      const erf = [], einlese = []; let zitate = 0;
      DB.forEach(s => { const b = _gsM3dBauplan(s); if (!b) return; ['blatt', 'bluete', 'hut', 'lamellen', 'stiel'].forEach(t => _gsM3dListe(s, _gsM3dTeil(t, b)).forEach(x => { zitate++; if (((s.desc || '') + '\n' + (s.warning || '')).indexOf(x) < 0) erf.push(x); if (/Schmeil/.test(s.bookRef || '')) einlese.push(s.id); })); });
      window.__pwned = 0; const d = document.createElement('div'); d.innerHTML = _gsM3dKarte({ id: 'x', name: 'x', lat: 'Rosa x', tox: 0, color: '<img src=x onerror="window.__pwned=1">', desc: 'Das Blatt ist <img src=x onerror="window.__pwned=1"> rund und klein.' }, 'strauch', 'blatt'); document.body.appendChild(d);
      return new Promise(f => setTimeout(() => { const t = d.textContent; d.remove(); f({ zitate, erf: erf.slice(0, 3), einlese: einlese.slice(0, 3), pwned: window.__pwned, text: t.indexOf('<img') >= 0 }); }, 350));
    });
    fall('M5 Zitate wörtlich, kein Einlese-Text, Fremdtext bleibt Text', m5.zitate > 200 && !m5.erf.length && !m5.einlese.length && !m5.pwned && m5.text, JSON.stringify(m5));

    const soll9 = require('fs').readFileSync(path.join(W, 'docs', 'arten-namen-gbif.csv'), 'utf8').split('\n').slice(1).filter(Boolean).map(z => z.split(',')[0]);
    const m9 = await p.evaluate(soll => { const da = new Set(DB.filter(s => _gsNameUnbelegt(s)).map(s => s.id)), fehlt = soll.filter(i => DB.some(s => s.id === i) && !da.has(i)), modell = DB.filter(s => _gsNameUnbelegt(s) && _gsM3dBauplan(s)).length;
      const eins = DB.find(s => s.lat === 'Crocus pseudacorus'), gut = DB.find(s => s.id === 'P001'), hin = s => { openDetail(s.id); const d = document.getElementById('modal-content') || document.body; return { satz: !!d.querySelector('.gs-name-unbelegt'), knopf: !!d.querySelector('button[onclick*="gsArt3dOeffnen"]') }; };
      return { n: da.size, fehlt: fehlt.slice(0, 5), modell, schlecht: eins && hin(eins), gut: hin(gut) }; }, soll9);
    fall('M9 unbestätigter Artname: Hinweis statt Modell — ein bestätigter bleibt wie er ist', m9.n > 500 && !m9.fehlt.length && !m9.modell && m9.schlecht && m9.schlecht.satz && !m9.schlecht.knopf && !m9.gut.satz && m9.gut.knopf, JSON.stringify(m9));

    const m8 = await p.evaluate(() => { const s = _gsArtAnzeige(DB.find(x => x.id === 'P001')), h = t => { const d = document.createElement('div'); d.innerHTML = _gsM3dKarte(s, 'zwiebel', t); return d.textContent; };
      return { ohne: ['zwiebel', 'langblatt', 'sechsbluete', 'staengel'].filter(t => !/Herbstzeitlose/.test(h(t)) || !/Maiglöckchen/.test(h(t))), vorlage: _gsM3dKarte({ lat: 'Rosa x', tox: 0, lookalike: 'Vorlage XY', _lookalike_tpl: true }, 'strauch', 'blatt').indexOf('Vorlage XY') >= 0 }; });
    fall('M8 der Doppelgänger steht auf jeder Teil-Karte (Bärlauch), eine Vorlage nie', !m8.ohne.length && !m8.vorlage, JSON.stringify(m8));

    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const zu = await p.evaluate(() => ({ weg: !document.getElementById('gs-art3d'), st: window._gsM3dState === null, detail: !!document.querySelector('.modal-overlay.open') }));
    fall('M6a Zurück schliesst nur das Modell und räumt auf', zu.weg && zu.st && zu.detail, JSON.stringify(zu));
    if (BILDER) {
      fs.mkdirSync(BILDER, { recursive: true });
      const plaene = await p.evaluate(() => Object.keys(GS_M3D_BAUPLAN).map(b => { const s = DB.find(x => _gsM3dBauplan(x) === b && x.color) || DB.find(x => _gsM3dBauplan(x) === b); return s && [b, s.id]; }).filter(Boolean));
      for (const [b, i] of plaene) { await p.evaluate(x => gsArt3dOeffnen(x), i); await p.waitForTimeout(350); await p.locator('#gs-m3d-canvas').screenshot({ path: path.join(BILDER, b + '.png') }); }
      await p.evaluate(x => gsArt3dOeffnen(x), id); await p.waitForTimeout(400); await p.screenshot({ path: path.join(BILDER, '_start.png') });
      await p.locator('[data-teil="lamellen"]').click(); await p.waitForTimeout(1300); await p.screenshot({ path: path.join(BILDER, '_lamellen.png') });
      await p.evaluate(() => gsArt3dOeffnen(DB.find(x => x.lat === 'Allium ursinum').id)); await p.waitForTimeout(400); await p.locator('[data-teil="langblatt"]').click(); await p.waitForTimeout(1300); await p.screenshot({ path: path.join(BILDER, '_blatt.png') });
    }
    fall('keine Fehler auf der Seite', !fehler.length, fehler.slice(0, 3).join(' | '));
    await c.close();

    const o = await seite(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { return /webgl/.test(t) ? null : g.apply(this, arguments); }; });
    const m6 = await o.p.evaluate(async () => { await gsArt3dOeffnen(DB.find(x => x.lat === 'Amanita phalloides').id); const b = document.querySelector('[data-teil="volva"]'); if (b) b.click(); return { status: document.getElementById('gs-m3d-status').innerText, knoepfe: document.querySelectorAll('[data-teil]').length, karte: document.getElementById('gs-m3d-karte').innerText.slice(0, 40) }; });
    fall('M6b ohne WebGL: ein Satz, und die Teile bleiben bedienbar', /nicht zeichnen/.test(m6.status) && m6.knoepfe >= 5 && /Stielgrund/.test(m6.karte), JSON.stringify(m6));
    await o.c.close();
  } catch (e) { fall('Ablauf', false, String(e && e.stack || e).slice(0, 600)); }
  await br.close(); srv.close();
  console.log(rot ? `\n  kaputt: ${rot}` : '\n  alles gruen');
  process.exit(rot ? 1 : 0);
})();
