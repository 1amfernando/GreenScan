#!/usr/bin/env node
// artfotos_check.js — ist jedes Artenfoto belegt, und zeigt die App genau das Belegte? (docs/ARTENFOTOS-V1.md)
//
//   node scripts/artfotos_check.js
//
// Zwei Hälften: das VERZEICHNIS (data/artfotos.v1.js gegen die Artenliste: Form, Lizenz, Urheber, Name) in Node, und die
// ANZEIGE in der App mit gestelltem Server und gestelltem Bildspeicher. Grenze: ob eine Datei wirklich im Bucket liegt und
// ob sie die Art zeigt, misst hier niemand — kein Netz. Das Erste zählt `scripts/artfotos_auswahl.py --bestand`.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const W = path.join(__dirname, '..');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');
let rot = 0;
const sag = (ok, name, info) => { if (!ok) rot++; console.log((ok ? '  ok  ' : '  !!  ') + name + (info ? ' — ' + info : '')); };
const lies = (f) => { const c = { window: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(W, f), 'utf8'), c); return c.window; };

(async () => {
  // ── Verzeichnis ──
  const V = lies('data/artfotos.v1.js').GS_ARTFOTOS, DB = lies('data/plants.v1.js').DB;
  const arten = Object.keys(V);
  const inListe = new Set(DB.map(e => String(e.lat || '').trim().split(/\s+/).slice(0, 2).join(' ')));
  const schlecht = arten.filter(b => { const e = V[b]; return !/^[A-Z][a-z-]+ [a-z-]+$/.test(b) || !Array.isArray(e) || (e.length !== 4 && !(e.length === 5 && /^[A-Z][a-z-]+ [a-z-]+$/.test(e[4]) && e[4] !== b)) || !/^[0-9a-f]{12}$/.test(e[0]) || !/^\d+$/.test(String(e[3])); });
  sag(arten.length > 0 && !schlecht.length, 'A1 Form: jede Zeile hat Prüfsumme, Lizenz, Urheber, Beobachtung', arten.length + ' Arten' + (schlecht.length ? ' · schlecht: ' + schlecht.slice(0, 5) : ''));
  const liz = arten.filter(b => !(V[b][1] === 'CC0' || (V[b][1] === 'CC BY 4.0' && String(V[b][2]).trim())));
  sag(!liz.length, 'A2 Lizenz: nur CC0 und CC BY 4.0, CC BY nie ohne Urheber', liz.slice(0, 5).join(', '));
  const fremd = arten.filter(b => !inListe.has(b));
  sag(!fremd.length, 'A3 jede Art steht in der Artenliste', fremd.slice(0, 5).join(', '));
  const je = {}; arten.forEach(b => { (je[V[b][3]] = je[V[b][3]] || []).push(b); });
  const doppelt = Object.values(je).filter(x => x.length > 4);
  sag(!doppelt.length, 'A4 eine Beobachtung steht höchstens bei vier Namen (Synonyme derselben Art)', doppelt.slice(0, 3).join(' | '));
  const js = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
  const m = /var GS_NAMEN_UNBELEGT = '([^']+)'/.exec(js) || /GS_NAMEN_UNBELEGT = ["']([^"']+)["']/.exec(js);
  const un = new Set(); if (m) m[1].split(';').forEach(z => { const [g, e] = z.split(':'); (e || '').split(',').forEach(x => un.add((g + ' ' + x).toLowerCase())); });
  const unb = arten.filter(b => un.has(b.toLowerCase()));
  sag(un.size > 100 && !unb.length, 'A5 kein Foto für einen Namen, den GBIF nicht kennt', un.size + ' unbestätigte Namen · ' + unb.slice(0, 5).join(', '));

  // ── Anzeige ──
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 412, height: 860 } });
  const p = await ctx.newPage();
  const netz = []; let bildDa = true;
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
    netz.push(u);
    if (/\/art-fotos\/v1\//.test(u) && bildDa) return r.fulfill({ status: 200, contentType: 'image/png', body: PNG });
    return r.abort();
  });
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(W, 'index.html'), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.DB && DB.length > 4000 && typeof _gsArtfoto === 'function', null, { timeout: 60000 });
  sag(await p.evaluate(() => !window.GS_ARTFOTOS && !document.querySelector('script[src*="artfotos"]')), 'B1 das Verzeichnis lädt nicht beim Start');

  const zeige = (lat, rows) => p.evaluate(async ([lat, rows]) => {
    window.sbFetch = async (u) => /fn_species_images/.test(u) ? { data: rows, error: null } : { data: null, error: { message: 'x' } };
    _spImgCache = {}; _wCache = Object.create(null); _wMeta = Object.create(null);
    const k = document.createElement('div'); k.id = 'af-' + Math.random().toString(36).slice(2); document.body.appendChild(k);
    await gsLoadSpeciesImage('PRUEF', lat, k.id);
    await new Promise(r => setTimeout(r, 400));
    const a = { src: [...k.querySelectorAll('img')].map(i => i.src), text: k.innerText, links: [...k.querySelectorAll('a')].map(x => x.href), pwned: window.__pwned || 0, weg: k.style.display === 'none' };
    k.remove(); return a;
  }, [lat, rows]);
  const by = arten.find(x => V[x][1] === 'CC BY 4.0'), cc0 = arten.find(x => V[x][1] === 'CC0') || by;
  netz.length = 0;
  let r = await zeige(by, []);
  sag(r.src.length === 1 && r.src[0].endsWith('/art-fotos/v1/' + by.toLowerCase().replace(' ', '-') + '-' + V[by][0] + '.webp'), 'B2 das Foto der Art aus dem eigenen Speicher', r.src[0]);
  sag(r.text.includes(V[by][2]) && r.text.includes('CC BY 4.0') && /verkleinert/.test(r.text) && r.links.some(l => /creativecommons\.org\/licenses\/by\/4\.0/.test(l)) && r.links.some(l => l.endsWith('/observations/' + V[by][3])), 'B3 Urheber, Lizenz mit Link, „verkleinert“ und Beobachtung stehen darunter');
  sag(/nicht amtlich/.test(r.text) && !/sicher bestimmt|geprüft/i.test(r.text), 'B4 sagt, wer bestimmt hat, und behauptet nicht mehr');
  sag(!netz.some(u => /wikipedia|wikimedia|inaturalist|gbif/.test(u)), 'B5 mit Artenfoto keine Anfrage an Dritte', netz.filter(u => !/art-fotos/.test(u)).slice(0, 3).join(' '));
  r = await zeige(by + " 'Rubra'", []);
  sag(r.src.length === 1 && /zeigt die Art/.test(r.text), 'B6 Sorte: Foto der Art, mit Satz');
  r = await zeige(by.replace(' ', ' × '), []);
  sag(!r.src.some(s => /art-fotos/.test(s)), 'B7 Hybride: kein Foto der Art');
  const frei = await p.evaluate(() => SB_URL_DEFAULT + '/storage/v1/object/public/species-images/u/x.jpg');
  r = await zeige(by, [{ url: frei, is_primary: true, attribution: 'Anna' }]);
  sag(r.src.length === 1 && r.src[0] === frei && !/CC BY/.test(r.text), 'B8 ein freigegebenes Community-Foto geht vor');
  const alt = arten.find(x => V[x][4]);
  if (alt) { r = await zeige(alt, []); sag(r.text.includes('Dort heisst die Art ' + V[alt][4]), 'B12 ein heute anders benannter Fund sagt es', alt + ' → ' + V[alt][4]); }
  bildDa = false; netz.length = 0;
  await zeige(arten.filter(x => V[x][0] !== V[by][0]).pop(), []); bildDa = true;   // ein anderes: das erste liegt im Zwischenspeicher
  sag(netz.some(u => /wikipedia/.test(u)), 'B9 lädt das Foto nicht, fragt das Detail Wikipedia wie bisher');
  const s = await p.evaluate(async (by) => {
    const alt = GS_ARTFOTOS[by], z = (e) => { GS_ARTFOTOS[by] = e; return _gsArtfoto(by); }, x = alt.slice();
    const o = { ohneUrheber: z([x[0], 'CC BY 4.0', '', x[3]]), nc: z([x[0], 'CC BY-NC 4.0', 'A', x[3]]), form: z(['../../x', 'CC0', '', x[3]]), proto: _gsArtfoto('Constructor prototype') };
    z([x[0], 'CC BY 4.0', '<img src=x onerror="window.__pwned=1">', x[3]]);
    const d = document.createElement('div'); d.innerHTML = _gsArtfotoNachweis(_gsArtfoto(by)); document.body.appendChild(d);
    await new Promise(r => setTimeout(r, 350)); o.pwned = window.__pwned || 0; o.sicht = /onerror/.test(d.innerText); d.remove();
    GS_ARTFOTOS[by] = alt; return o;
  }, by);
  sag(!s.ohneUrheber && !s.nc && !s.form && !s.proto, 'B10 ohne Urheber, mit NC-Lizenz oder falscher Form: kein Foto');
  sag(!s.pwned && s.sicht, 'B11 der Urhebername ist Text');
  void cc0;
  await b.close();
  console.log(rot ? '\nrot: ' + rot : '\nalles grün'); process.exit(rot ? 1 : 0);
})().catch(e => { console.log('  !!  ' + e.stack); process.exit(1); });
