#!/usr/bin/env node
'use strict';
// stimme_browser_check.js — spricht die Pflanze im echten Browser, was ihre Messwerte hergeben? (v33.98)
// Lauf: node scripts/stimme_browser_check.js
// Stellt die App mit Beispieldaten her, legt Geraete und Regeln ueber die echten Funktionen an,
// oeffnet das Pflanzentagebuch, drueckt den Knopf „Stimme" und liest, was die Pflanze sagt.
const path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');

const HEUTE_MS = 1756684800000 + 12 * 3600 * 1000;
let rot = 0, gruen = 0;
const ok = (n, info) => { gruen++; console.log('  ok   ' + n + (info ? '   [' + info + ']' : '')); };
const nein = (n, warum) => { rot++; console.log('  !!   ' + n + '   [' + warum + ']'); };

(async () => {
  const br = await chromium.launch();
  const p = await br.newPage({ viewport: { width: 412, height: 800 } });
  await p.clock.setFixedTime(new Date(HEUTE_MS));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(800);

  // Fall 1: Pflanze mit Feuchte-Sensor, Wert unter Schwelle → „zu wenig Wasser"
  const ergebnis = await p.evaluate(() => {
    const pf = (typeof myPlants !== 'undefined' && myPlants[0]) || null;
    if (!pf) return { fehler: 'keine Beispiel-Pflanze' };
    const g = gsGeraetAnlegen({ kind: 'manual', name: 'Test-Feuchte', plant_id: pf.id });
    gsRegelAnlegen({ geraet_id: g.id, metric: 'soil_moisture', op: 'below', threshold: 20 });
    const jetzt = new Date().toISOString();
    gsMesswertEintragen(g.id, 'soil_moisture', 12, jetzt);
    gsPflanzenStimmeOeffnen(pf.id);
    const erster = document.getElementById('stimme-verlauf') ? document.getElementById('stimme-verlauf').innerText : '';
    document.getElementById('plant-stimme-modal').remove();
    // Zweite Oeffnung ohne Aenderung: keine neue Nachricht der Pflanze
    gsPflanzenStimmeOeffnen(pf.id);
    const zweiter = document.getElementById('stimme-verlauf').innerText;
    // Schnellfrage „Brauchst du Wasser?"
    const btn = [...document.querySelectorAll('#plant-stimme-modal button')].find(b => /Wasser/.test(b.textContent));
    if (btn) btn.click();
    const nachFrage = document.getElementById('stimme-verlauf').innerText;
    return { id: pf.id, erster, zweiter, nachFrage, mitBtn: !!btn };
  });

  if (ergebnis.fehler) { nein('Beispiel-Pflanze da', ergebnis.fehler); }
  else {
    ergebnis.erster.indexOf('zu wenig Wasser') >= 0 ? ok('Pflanze sagt bei zu wenig Feuchte „zu wenig Wasser"') : nein('Wasser-Satz fehlt', ergebnis.erster.slice(0, 160));
    const anzahl = (t, s) => t.split(s).length - 1;
    anzahl(ergebnis.zweiter, 'Giess') === anzahl(ergebnis.erster, 'Giess') ? ok('ohne Zustandswechsel keine neue Nachricht') : nein('Pflanze wiederholt sich', 'zweiter Oeffnen hat neue Nachricht');
    ergebnis.mitBtn ? ok('Schnellfrage „Wasser" ist da') : nein('Schnellfrage fehlt', 'kein Knopf mit Wasser');
    ergebnis.nachFrage.indexOf('Ja, jetzt wäre Giessen gut') >= 0 ? ok('Antwort auf Wasser-Frage passt zum Zustand') : nein('Wasser-Antwort falsch', ergebnis.nachFrage.slice(-160));
  }

  // Fall 2: zweite Pflanze ohne Sensor → ehrlich „keinen Sensor"
  const ohne = await p.evaluate(() => {
    const pf = myPlants[1] || myPlants[0];
    const zweite = myPlants.find(x => x && x.id !== (myPlants[0] && myPlants[0].id) && !_gsPflanzeGeraete(x).length);
    const ziel = zweite || pf;
    gsPflanzenStimmeOeffnen(ziel.id);
    const t = document.getElementById('stimme-verlauf').innerText;
    document.getElementById('plant-stimme-modal').remove();
    return { t, geraete: _gsPflanzeGeraete(ziel).length };
  });
  if (ohne.geraete === 0) {
    ohne.t.indexOf('keinen Sensor') >= 0 ? ok('ohne Sensor: die Pflanze sagt, dass sie nichts messen kann') : nein('ohne Sensor behauptet sie etwas', ohne.t.slice(0, 160));
  } else nein('Beispiel ohne Sensor', 'alle Beispiel-Pflanzen haben einen Sensor');

  // Fall 3: Knopf im Pflanzentagebuch ist da
  const knopf = await p.evaluate(() => {
    openPlantDiary(myPlants[0].id);
    const b = [...document.querySelectorAll('#plant-diary-modal button')].find(x => /Stimme/.test(x.textContent));
    const da = !!b; const d = document.getElementById('plant-diary-modal'); if (d) d.remove();
    return da;
  });
  knopf ? ok('Knopf „Stimme" im Pflanzentagebuch') : nein('Knopf fehlt', 'nicht im Tagebuch');

  await br.close();
  console.log('stimme_browser_check: ' + gruen + ' gruen, ' + rot + ' rot');
  process.exit(rot ? 1 : 0);
})().catch((e) => { console.error('!! Lauf abgebrochen: ' + e.message); process.exit(2); });
