#!/usr/bin/env node
/* Atelier · Standbild einer Szene (docs/ATELIER.md §8)
 *
 *   node scripts/atelier/foto.js <szene> [teil=…] [<regler>=<wert> …] [folge=<stoff>] [t=4] [breite=412] [hoehe=915]
 *                                [sprache=de] [stufe=2] [dpr=1] [kamera=abstand,winkel,hoehe] [reise=<id>,<schritt>] [finde=1]
 *                                [menue=haupt|teile|reisen|quellen] [ruhig=1] [name=…] [aus=<ordner>]
 *
 * Macht ein PNG (Software-Grafik, ohne Telefon) und nennt Dreiecke, Zeichenaufrufe, Bauzeit und jeden Fehler der Seite.
 * Alles, was kein bekanntes Wort ist, gilt als Regler (zeit=nacht trocken=1). Ordner: aus=… oder GS_ATELIER_BILDER,
 * sonst <tmp>/atelier-bilder. Exit 1 bei einem Fehler der Seite. Playwright: GS_PW, sonst /opt/node22, sonst scripts/node_modules.
 */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
function pw() {
  const orte = [process.env.GS_PW, '/opt/node22/lib/node_modules/playwright', path.join(__dirname, '..', 'node_modules', 'playwright'), 'playwright'].filter(Boolean);
  for (const o of orte) { try { return require(o); } catch (e) { /* naechster */ } }
  console.error('Playwright nicht gefunden (GS_PW setzen).'); process.exit(2);
}
const BEKANNT = ['teil', 'folge', 't', 'breite', 'hoehe', 'sprache', 'stufe', 'dpr', 'kamera', 'reise', 'finde', 'menue', 'ruhig', 'name', 'aus', 'mehr'];
(async () => {
  const args = process.argv.slice(2), szene = args.find(a => a.indexOf('=') < 0) || 'blatt-innen', o = {}, regler = {};
  for (const a of args) { const i = a.indexOf('='); if (i < 0) continue; const k = a.slice(0, i), v = a.slice(i + 1); if (BEKANNT.includes(k)) o[k] = v; else regler[k] = v; }
  const breite = Number(o.breite || 412), hoehe = Number(o.hoehe || Math.round(breite * (breite > 700 ? 0.625 : 2.22)));
  const aus = o.aus || process.env.GS_ATELIER_BILDER || path.join(os.tmpdir(), 'atelier-bilder');
  fs.mkdirSync(aus, { recursive: true });
  const q = new URLSearchParams({ szene, sprache: o.sprache || 'de', still: '1', stufe: o.stufe || '2', dpr: o.dpr || '1' });
  if (o.ruhig) q.set('ruhig', o.ruhig);
  for (const k in regler) q.set('r.' + k, regler[k]);
  const url = 'file://' + path.join(__dirname, 'buehne.html') + '?' + q.toString();
  const browser = await pw().chromium.launch();
  const seite = await browser.newPage({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: 1, hasTouch: breite < 700 });
  const fehler = [];
  /* Eine Nachbarszene, die es noch nicht gibt, ist kein Fehler: der Kern fragt nach s-<id>.js und merkt sich das Nein. */
  seite.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fehler.push('console: ' + m.text()); });
  seite.on('requestfailed', r => { if (!/\/s-[a-z0-9-]+\.js$/.test(r.url())) fehler.push('laden: ' + r.url()); });
  seite.on('pageerror', e => fehler.push('seite: ' + e.message));
  let ende = 0;
  try {
    await seite.goto(url);
    await seite.waitForFunction(() => window.__bereit, null, { timeout: 60000 });
    const bereit = await seite.evaluate(() => window.__bereit);
    if (bereit.ok && !bereit.ohne3d) {
      await seite.evaluate((a) => {
        const A = window.GSAtelier;
        if (a.reise) { const r = a.reise.split(','); A._tu('reise', r[0], Number(r[1] || 0)); }
        if (a.finde) A._tu('finde');
        if (a.teil) A._tu('teil', a.teil);
        if (a.folge) A._tu('folge', a.folge);
        if (a.kamera) { const k = a.kamera.split(',').map(Number); A._tu('kamera', { abstand: k[0] || undefined, winkel: isNaN(k[1]) ? undefined : k[1], hoehe: isNaN(k[2]) ? undefined : k[2] }); }
        if (a.menue) A._tu('menue', a.menue);
      }, o);
      await seite.waitForTimeout(o.reise ? 250 : 60);
      if (o.mehr) await seite.evaluate(() => { const b = document.querySelector('.ga-knopf[aria-expanded]'); if (b) b.click(); });
      await seite.evaluate((t) => window.GSAtelier._still(t), Number(o.t || 4));
      await seite.waitForTimeout(350);                                   // CSS-Uebergaenge der Knoepfe auslaufen lassen
      await seite.evaluate(() => window.GSAtelier._still(0));
    } else await seite.waitForTimeout(300);
    const teilN = Object.keys(regler).map(k => k + '-' + regler[k]).join('_');
    const name = (o.name || [szene, o.teil, teilN, o.folge, o.reise && 'reise' + o.reise.replace(',', '-'), o.finde && 'finde', o.menue && 'menue-' + o.menue, o.sprache, breite + 'x' + hoehe].filter(Boolean).join('_')) + '.png';
    const datei = path.join(aus, name);
    await seite.screenshot({ path: datei });
    const z = await seite.evaluate(() => ({ p: window.GSAtelier._pruef(), f: window.__fehler }));
    for (const f of z.f) fehler.push('seite: ' + f);
    for (const f of (z.p.fehler || [])) fehler.push('atelier: ' + f);
    const c = z.p.zaehler || {};
    console.log(datei);
    console.log(`  szene ${z.p.szene || '-'} · Dreiecke ${c.dreiecke} (im Bild ${c.dreieckeBild}) · Aufrufe ${c.aufrufe} · Bau ${c.bauMs} ms · Geometrien ${c.geometrien} · Texturen ${c.texturen} · Programme ${c.programme} · Stufe ${c.stufe}`);
    if (z.p.teile) console.log('  Teile: ' + z.p.teile.map(t => t.id + (t.sichtbar ? (t.ohneName ? '(·)' : '') : '(–)') + (t.blass ? '~' : '')).join(' '));
    if (z.p.fehlendeTexte && z.p.fehlendeTexte.length) fehler.push('fehlende Texte: ' + z.p.fehlendeTexte.join(', '));
    if (!bereit.ok) console.log('  nicht geoeffnet: ' + bereit.grund);
  } catch (e) { fehler.push('foto: ' + e.message); }
  if (fehler.length) { console.log('  !! FEHLER'); for (const f of fehler) console.log('  !! ' + f); ende = 1; }
  await browser.close();
  process.exit(ende);
})();
