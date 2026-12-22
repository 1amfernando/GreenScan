#!/usr/bin/env node
'use strict';
// stimme_browser_check.js — spricht die Pflanze im echten Browser, was ihre Messwerte hergeben?
// Lauf: node scripts/stimme_browser_check.js
// Stellt die App mit Beispieldaten her, legt Geraete und Regeln ueber die echten Funktionen an,
// oeffnet das Pflanzentagebuch, drueckt den Knopf „Stimme" und liest, was die Pflanze sagt.
// Gezaehlt werden BLASEN im Dialog und Eintraege im Speicher, nie Woerter im Fliesstext: die erste
// Fassung zaehlte „Giess“ in einem Satz mit „giess“ und verglich 0 mit 0 (Lesefund T2).
// Das Netz ist gekappt (alles ausser file:), wie in den anderen Prüfständen.
// Gegenprobe gegen einen anderen Stand (Datei im Repo-Wurzelverzeichnis): GS_STIMME_HTML=<datei>
const path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');

const HEUTE_MS = 1756684800000 + 12 * 3600 * 1000;
const SEITE = path.resolve(__dirname, '..', path.basename(process.env.GS_STIMME_HTML || 'index.html'));
let rot = 0, gruen = 0;
const ok = (n, info) => { gruen++; console.log('  ok   ' + n + (info ? '   [' + info + ']' : '')); };
const nein = (n, warum) => { rot++; console.log('  !!   ' + n + '   [' + warum + ']'); };
const pruefe = (bedingung, name, warum) => (bedingung ? ok(name) : nein(name, warum));

(async () => {
  const br = await chromium.launch();
  const p = await br.newPage({ viewport: { width: 412, height: 800 } });
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.clock.setFixedTime(new Date(HEUTE_MS));
  await p.addInitScript(SEED);
  await p.goto('file://' + SEITE, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(800);

  // Fall 1: Pflanze mit Feuchte-Sensor, Wert unter Schwelle → „zu wenig Wasser"
  const ergebnis = await p.evaluate(() => {
    const pf = (typeof myPlants !== 'undefined' && myPlants[0]) || null;
    if (!pf) return { fehler: 'keine Beispiel-Pflanze' };
    const blasen = () => document.querySelectorAll('#stimme-verlauf > div').length;
    const gespeichert = () => { try { return ((JSON.parse(localStorage.getItem('gs_pflanzen_stimme') || '{}')[pf.id]) || []).filter((e) => e && e.von === 'pflanze').length; } catch (_) { return -1; } };
    const g = gsGeraetAnlegen({ kind: 'manual', name: 'Test-Feuchte', plant_id: pf.id });
    gsRegelAnlegen({ geraet_id: g.id, metric: 'soil_moisture', op: 'below', threshold: 20 });
    gsMesswertEintragen(g.id, 'soil_moisture', 12, new Date(Date.now() - 60000).toISOString());
    gsPflanzenStimmeOeffnen(pf.id);
    const erster = document.getElementById('stimme-verlauf') ? document.getElementById('stimme-verlauf').innerText : '';
    const n1 = blasen(), s1 = gespeichert();
    document.getElementById('plant-stimme-modal').remove();
    // Zweite Oeffnung ohne Aenderung: keine neue Nachricht der Pflanze
    gsPflanzenStimmeOeffnen(pf.id);
    const n2 = blasen(), s2 = gespeichert();
    // Schnellfrage „Brauchst du Wasser?"
    const btn = [...document.querySelectorAll('#plant-stimme-modal button')].find(b => /Wasser/.test(b.textContent));
    if (btn) btn.click();
    const nachFrage = document.getElementById('stimme-verlauf').innerText;
    const n3 = blasen();
    // Gegenfall: der Zustand AENDERT sich (Erde wieder feucht) → beim naechsten Oeffnen eine neue Blase
    document.getElementById('plant-stimme-modal').remove();
    gsMesswertEintragen(g.id, 'soil_moisture', 50, new Date().toISOString());
    gsPflanzenStimmeOeffnen(pf.id);
    const n4 = blasen(), s4 = gespeichert();
    const letzte = [...document.querySelectorAll('#stimme-verlauf > div')].pop();
    const nachWechsel = letzte ? letzte.innerText : '';
    document.getElementById('plant-stimme-modal').remove();
    return { id: pf.id, gid: g.id, erster, nachFrage, nachWechsel, mitBtn: !!btn, n1, n2, n3, n4, s1, s2, s4 };
  });

  if (ergebnis.fehler) { nein('Beispiel-Pflanze da', ergebnis.fehler); }
  else {
    ergebnis.erster.indexOf('zu wenig Wasser') >= 0 ? ok('Pflanze sagt bei zu wenig Feuchte „zu wenig Wasser"') : nein('Wasser-Satz fehlt', ergebnis.erster.slice(0, 160));
    pruefe(ergebnis.n1 === 1 && ergebnis.s1 === 1, 'erstes Öffnen: genau eine Blase, ein Eintrag im Speicher', 'Blasen ' + ergebnis.n1 + ', gespeichert ' + ergebnis.s1);
    pruefe(ergebnis.n2 === 1 && ergebnis.s2 === 1, 'ohne Zustandswechsel keine neue Nachricht (Blasen und Speicher gezählt)', 'nach dem zweiten Öffnen: Blasen ' + ergebnis.n2 + ', gespeichert ' + ergebnis.s2 + ' — die Pflanze wiederholt sich');
    ergebnis.mitBtn ? ok('Schnellfrage „Wasser" ist da') : nein('Schnellfrage fehlt', 'kein Knopf mit Wasser');
    ergebnis.nachFrage.indexOf('Ja, jetzt wäre Giessen gut') >= 0 ? ok('Antwort auf Wasser-Frage passt zum Zustand') : nein('Wasser-Antwort falsch', ergebnis.nachFrage.slice(-160));
    pruefe(ergebnis.n3 === 3, 'eine Schnellfrage ergibt zwei Blasen (Frage und Antwort)', 'Blasen ' + ergebnis.n3 + ' statt 3');
    pruefe(ergebnis.n4 === 4 && ergebnis.s4 === 3 && /geht es mir gut/.test(ergebnis.nachWechsel), 'Zustand ändert sich (Erde wieder feucht) → genau eine neue Blase „… geht es mir gut“', 'Blasen ' + ergebnis.n4 + ', gespeichert ' + ergebnis.s4 + ', letzte: ' + ergebnis.nachWechsel.slice(0, 80));
  }

  // Fall 2: zweite Pflanze ohne Sensor → ehrlich „keinen Sensor"
  const ohne = await p.evaluate(() => {
    const pf = myPlants[1] || myPlants[0];
    const zweite = myPlants.find(x => x && x.id !== (myPlants[0] && myPlants[0].id) && !_gsPflanzeGeraete(x).length);
    const ziel = zweite || pf;
    gsPflanzenStimmeOeffnen(ziel.id);
    const t = document.getElementById('stimme-verlauf').innerText;
    const frag = (re) => { const b = [...document.querySelectorAll('#plant-stimme-modal button')].find(x => re.test(x.textContent)); if (b) b.click(); const l = [...document.querySelectorAll('#stimme-verlauf > div')].pop(); return l ? l.innerText : ''; };
    const wasser = frag(/Wasser/), licht = frag(/Licht/);
    document.getElementById('plant-stimme-modal').remove();
    return { t, wasser, licht, geraete: _gsPflanzeGeraete(ziel).length };
  });
  if (ohne.geraete === 0) {
    ohne.t.indexOf('keinen Sensor') >= 0 ? ok('ohne Sensor: die Pflanze sagt, dass sie nichts messen kann') : nein('ohne Sensor behauptet sie etwas', ohne.t.slice(0, 160));
    pruefe(/keinen Feuchte-Sensor/.test(ohne.wasser) && /messe mein Licht nicht/.test(ohne.licht), 'ohne Sensor: auch die Schnellfragen sagen, dass nichts gemessen wird', 'Wasser: ' + ohne.wasser.slice(0, 70) + ' · Licht: ' + ohne.licht.slice(0, 70));
  } else nein('Beispiel ohne Sensor', 'alle Beispiel-Pflanzen haben einen Sensor');

  // Fall 3: Knopf im Pflanzentagebuch ist da
  const knopf = await p.evaluate(() => {
    openPlantDiary(myPlants[0].id);
    const b = [...document.querySelectorAll('#plant-diary-modal button')].find(x => /Stimme/.test(x.textContent));
    const da = !!b; const d = document.getElementById('plant-diary-modal'); if (d) d.remove();
    return da;
  });
  knopf ? ok('Knopf „Stimme" im Pflanzentagebuch') : nein('Knopf fehlt', 'nicht im Tagebuch');

  // Fall 4 (L1 und N1 im echten Dokument): dritte Pflanze mit einem Thermometer und einer Stale-Regel am Gerät
  // von Hand. Die echte gsRegelnPruefen rechnet: Wasser sagt nie „feucht genug“, Licht nie „passt“, und die
  // Stale-Regel (am Handgerät nie prüfbar) macht die Pflanze nicht „stumm“.
  const thermo = await p.evaluate((erste) => {
    const pf = myPlants.find(x => x && x.id !== erste && !_gsPflanzeGeraete(x).length);
    if (!pf) return { fehler: 'keine dritte Pflanze ohne Gerät' };
    const g = gsGeraetAnlegen({ kind: 'manual', name: 'Test-Thermometer', plant_id: pf.id });
    gsRegelAnlegen({ geraet_id: g.id, metric: 'air_temp', op: 'below', threshold: 3 });
    gsRegelAnlegen({ geraet_id: g.id, op: 'stale' });
    gsMesswertEintragen(g.id, 'air_temp', 21, new Date().toISOString());
    const lage = gsPflanzenStimmeLage(pf);
    gsPflanzenStimmeOeffnen(pf.id);
    const frag = (re) => { const b = [...document.querySelectorAll('#plant-stimme-modal button')].find(x => re.test(x.textContent)); if (b) b.click(); const l = [...document.querySelectorAll('#stimme-verlauf > div')].pop(); return l ? l.innerText : ''; };
    const wasser = frag(/Wasser/), licht = frag(/Licht/);
    document.getElementById('plant-stimme-modal').remove();
    return { zustand: lage.zustand, regeln: gsRegelnPruefen(g.id).map(z => z.op + ':' + z.zustand).join(','), wasser, licht };
  }, ergebnis.id);
  if (thermo.fehler) nein('Beispiel für das Thermometer', thermo.fehler);
  else {
    pruefe(thermo.zustand === 'gut', 'N1 · Stale-Regel am Gerät von Hand macht die Pflanze nicht „stumm“', 'Zustand ' + thermo.zustand + ' bei Regeln ' + thermo.regeln);
    pruefe(thermo.wasser && !/feucht genug/.test(thermo.wasser) && thermo.licht && !/passt/.test(thermo.licht), 'L1 · nur ein Thermometer: Wasser sagt nicht „feucht genug“, Licht nicht „passt“', 'Wasser: ' + thermo.wasser.slice(0, 70) + ' · Licht: ' + thermo.licht.slice(0, 70));
  }

  await br.close();
  console.log('stimme_browser_check: ' + gruen + ' gruen, ' + rot + ' rot');
  process.exit(rot ? 1 : 0);
})().catch((e) => { console.error('!! Lauf abgebrochen: ' + e.message); process.exit(1); });
