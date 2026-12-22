#!/usr/bin/env node
'use strict';
// stimme_dialog_check.js — der Dialog der Pflanzen-Stimme im echten Browser (erste Scheibe, Dialog-Fall)
// Lauf: node scripts/stimme_dialog_check.js
// Misst: Oeffnen ueber den Knopf im Tagebuch · Lesbarkeit hell und dunkel (WCAG-Kontrast der Verlaufsblasen) ·
// Antippflaechen bei 412 und 320 px (24 px) · Escape schliesst · Zurueck schliesst (gsZurueck UND der echte
// Weg history.back() → popstate, mit Verlaufs-Eintrag und genau einer Schicht) ·
// ein feindlicher Pflanzenname wird als TEXT gezeigt und fuehrt keinen Code aus (window.__pwned bleibt leer).
// Die Pflanze und ihr Geraet entstehen ueber die echten Funktionen (gsGeraetAnlegen, gsRegelAnlegen, gsMesswertEintragen).
// Das Netz ist gekappt (alles ausser file:). Gegenprobe gegen einen anderen Stand: GS_STIMME_HTML=<datei im Repo-Wurzelverzeichnis>
const path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');

const HEUTE_MS = 1756684800000 + 12 * 3600 * 1000;
const BOESE = '<img src=x onerror="window.__pwned=1">"><b>X</b>';
let rot = 0, gruen = 0;
const ok = (n, info) => { gruen++; console.log('  ok   ' + n + (info ? '   [' + info + ']' : '')); };
const nein = (n, warum) => { rot++; console.log('  !!   ' + n + '   [' + warum + ']'); };

// Kontrast nach WCAG 2.x, Farben als rgb()-Zeichenketten aus getComputedStyle
const KONTRAST_JS = `(() => {
  const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); const [r,g,b] = m; const f = v => { v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }; return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b); };
  const hintergrund = (el) => { let e = el; while (e) { const bg = getComputedStyle(e).backgroundColor; const a = bg.match(/[\\d.]+/g); if (a && (a.length < 4 || Number(a[3]) > 0.5)) return bg; e = e.parentElement; } return 'rgb(255,255,255)'; };
  const out = [];
  document.querySelectorAll('#stimme-verlauf > div > div').forEach(el => {
    const cs = getComputedStyle(el);
    const l1 = lum(cs.color), l2 = lum(hintergrund(el));
    const k = (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
    out.push({ text: el.innerText.slice(0,30), k: Math.round(k*100)/100 });
  });
  return out;
})()`;

(async () => {
  const br = await chromium.launch();
  const p = await br.newPage({ viewport: { width: 412, height: 800 } });
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.clock.setFixedTime(new Date(HEUTE_MS));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.resolve(__dirname, '..', path.basename(process.env.GS_STIMME_HTML || 'index.html')), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(800);

  // Vorbereitung: Pflanze mit Sensor und Unterschreitung, Name feindlich
  const pid = await p.evaluate((boese) => {
    const pf = myPlants[0];
    pf.name = boese;
    const g = gsGeraetAnlegen({ kind: 'manual', name: 'Dialog-Test', plant_id: pf.id });
    gsRegelAnlegen({ geraet_id: g.id, metric: 'soil_moisture', op: 'below', threshold: 20 });
    gsMesswertEintragen(g.id, 'soil_moisture', 12, new Date().toISOString());
    return pf.id;
  }, BOESE);

  // Oeffnen ueber den Knopf im Tagebuch
  const geoeffnet = await p.evaluate((id) => {
    openPlantDiary(id);
    const b = [...document.querySelectorAll('#plant-diary-modal button')].find(x => /Stimme/.test(x.textContent));
    if (!b) return false; b.focus(); b.click(); return !!document.getElementById('plant-stimme-modal');
  }, pid);
  geoeffnet ? ok('Knopf Stimme öffnet den Dialog') : nein('Dialog öffnet nicht', 'kein plant-stimme-modal nach dem Klick');

  // Ein Dialog, der auch einer ist (Lesefund s3, Rest): Rolle, Name, und der Fokus liegt im Dialog
  await p.waitForTimeout(120);
  const a11y = await p.evaluate(() => {
    const m = document.getElementById('plant-stimme-modal');
    return { rolle: m.getAttribute('role'), modal: m.getAttribute('aria-modal'), name: m.getAttribute('aria-label') || '', fokusDrin: m.contains(document.activeElement),
      ohneNamen: [...m.querySelectorAll('button')].filter(b => !(b.textContent.trim().replace(/[✕×]/g, '') || b.getAttribute('aria-label'))).length };
  });
  a11y.rolle === 'dialog' && a11y.modal === 'true' && a11y.name.length > 3 ? ok('Dialog trägt role="dialog", aria-modal und einen Namen', a11y.name) : nein('Dialog ohne Rolle oder Namen', JSON.stringify(a11y));
  a11y.fokusDrin ? ok('der Fokus liegt nach dem Öffnen im Dialog') : nein('Fokus bleibt hinter dem Dialog', 'activeElement ausserhalb');
  a11y.ohneNamen === 0 ? ok('jeder Knopf im Dialog hat einen Namen') : nein('Knopf ohne Namen', a11y.ohneNamen + ' Knöpfe');

  // Feindlicher Name: Text, kein Code
  const sicher = await p.evaluate(() => ({
    pwned: window.__pwned === undefined,
    zeigt: (document.getElementById('plant-stimme-modal')||{innerText:''}).innerText.indexOf('<img src=x') >= 0 || document.getElementById('plant-stimme-modal').innerHTML.indexOf('&lt;img') >= 0,
  }));
  sicher.pwned ? ok('feindlicher Pflanzenname führt keinen Code aus') : nein('Code ausgeführt', 'window.__pwned gesetzt');
  sicher.zeigt ? ok('feindlicher Name wird als Text gezeigt') : nein('Name fehlt oder ist verfälscht', 'kein escapeter Text im Dialog');

  // Kontrast: hell und dunkel — mit einer gestellten Frage, damit auch die Blase der PERSON (weiss auf der
  // Markenfläche) vermessen wird; ohne sie stand nur die eine Blase der Pflanze da.
  await p.evaluate(() => { const b = [...document.querySelectorAll('#plant-stimme-modal button')].find(x => /Wasser/.test(x.textContent)); if (b) b.click(); });
  for (const modus of ['hell', 'dunkel']) {
    await p.evaluate((m) => { document.body.classList.toggle('dark', m === 'dunkel'); }, modus);
    await p.waitForTimeout(200);
    const k = await p.evaluate(KONTRAST_JS);
    const schlecht = k.filter(x => x.k < 4.5);
    k.length >= 3 && !schlecht.length ? ok('Kontrast ' + modus + ' ≥ 4,5:1 (' + k.length + ' Blasen)', 'kleinster ' + Math.min(...k.map(x => x.k))) : nein('Kontrast ' + modus, schlecht.length ? schlecht.map(x => x.k + ' bei „' + x.text + '"').join(' · ') : 'nur ' + k.length + ' Blasen gemessen (erwartet: Pflanze, Frage, Antwort)');
  }
  await p.evaluate(() => document.body.classList.remove('dark'));

  // Antippflaechen bei 412 und 320 px
  for (const breite of [412, 320]) {
    await p.setViewportSize({ width: breite, height: 800 });
    await p.waitForTimeout(200);
    const zu = await p.evaluate(() => [...document.querySelectorAll('#plant-stimme-modal button')].map(b => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) }; }).filter(x => x.w < 24 || x.h < 24));
    zu.length ? nein('Antippfläche bei ' + breite + ' px', JSON.stringify(zu)) : ok('Antippflächen bei ' + breite + ' px ≥ 24 px');
  }
  await p.setViewportSize({ width: 412, height: 800 });

  // Escape schliesst
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  const nachEsc = await p.evaluate(() => { const d = document.getElementById('plant-stimme-modal'); return !d || getComputedStyle(d).display === 'none'; });
  nachEsc ? ok('Escape schliesst den Dialog') : nein('Escape schliesst nicht', 'Dialog noch offen');
  const fokusZurueck = await p.evaluate(() => { const t = document.getElementById('plant-diary-modal'), a = document.activeElement; return { tagebuch: !!t, beiStimme: !!(a && t && t.contains(a) && /Stimme/.test(a.textContent)) }; });
  fokusZurueck.tagebuch && fokusZurueck.beiStimme ? ok('nach Escape bleibt das Tagebuch offen, der Fokus ist zurück am Knopf Stimme') : nein('Fokus nach dem Schliessen', JSON.stringify(fokusZurueck));

  // Zurueck-Knopf (gsZurueck) schliesst, wenn er offen ist
  await p.evaluate((id) => { openPlantDiary(id); const b = [...document.querySelectorAll('#plant-diary-modal button')].find(x => /Stimme/.test(x.textContent)); b.click(); }, pid);
  await p.waitForTimeout(150);
  await p.evaluate(() => { if (typeof gsZurueck === 'function') gsZurueck(); });
  await p.waitForTimeout(200);
  const nachZurueck = await p.evaluate(() => { const d = document.getElementById('plant-stimme-modal'); return !d || getComputedStyle(d).display === 'none'; });
  nachZurueck ? ok('Zurück schliesst den Dialog') : nein('Zurück schliesst nicht', 'Dialog noch offen');

  // Der ECHTE Weg (B6): der Zurück-Knopf des Telefons ruft nicht gsZurueck(), er geht im Verlauf zurück —
  // history.back() → popstate → die App. Der Fall oben misst die Rechnung, dieser den Draht (CLAUDE.md §7.1,
  // android_check): solange der Dialog offen ist, steht ein Verlaufs-Eintrag da; ein Zurück nimmt GENAU eine
  // Schicht ab (die Stimme, nicht das Tagebuch darunter) und lädt die Seite nicht neu.
  await p.evaluate(() => { document.querySelectorAll('#plant-stimme-modal, #plant-diary-modal').forEach((e) => e.remove()); });
  await p.waitForTimeout(400);   // der Verlauf kommt zur Ruhe (kein offenes Fenster, kein Eintrag)
  let geladen = 0; p.on('domcontentloaded', () => { geladen++; });
  const vorher = await p.evaluate((id) => {
    const grund = JSON.stringify(history.state);
    openPlantDiary(id); const b = [...document.querySelectorAll('#plant-diary-modal button')].find(x => /Stimme/.test(x.textContent)); b.click();
    return { grund, offen: !!document.getElementById('plant-stimme-modal') };
  }, pid);
  await p.waitForTimeout(400);   // _gsHistSyncBald (120 ms) setzt den Eintrag
  const eintrag = await p.evaluate(() => JSON.stringify(history.state));
  vorher.offen && eintrag !== vorher.grund && /gsBack/.test(eintrag) ? ok('solange der Dialog offen ist, steht ein Verlaufs-Eintrag da', eintrag) : nein('kein Verlaufs-Eintrag für den offenen Dialog', 'Grund ' + vorher.grund + ', offen ' + eintrag + ' — ein Zurück schlösse die App');
  await p.evaluate(() => { history.back(); });
  await p.waitForTimeout(500);
  const echt = await p.evaluate(() => { const d = document.getElementById('plant-stimme-modal'); return { stimmeZu: !d || getComputedStyle(d).display === 'none', tagebuchOffen: !!document.getElementById('plant-diary-modal') }; });
  echt.stimmeZu && echt.tagebuchOffen && geladen === 0 ? ok('history.back() (der echte Zurück-Weg) schliesst genau die Stimme, das Tagebuch bleibt, kein Neuladen') : nein('history.back() schliesst die Stimme nicht richtig', JSON.stringify(echt) + ', Seite neu geladen: ' + geladen);

  await br.close();
  console.log('stimme_dialog_check: ' + gruen + ' gruen, ' + rot + ' rot');
  process.exit(rot ? 1 : 0);
})().catch((e) => { console.error('!! Lauf abgebrochen: ' + e.message); process.exit(1); });
