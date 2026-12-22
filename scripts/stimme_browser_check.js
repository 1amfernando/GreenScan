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

  // Fall 4b (s7/L9/K2): voller Speicher. Der Schreibversuch wird abgelehnt (setItem liefert false, wie die App
  // es bei vollem Gerät tut) — die Nachricht und die Antwort stehen trotzdem im Dialog, gespeichert ist nichts.
  // Grenze: im Fenster steht dann nur, was der letzte Schritt gerechnet hat (die Frage und ihre Antwort) —
  // Ungespeichertes aus dem Schritt davor ist nicht mehr da.
  const voll = await p.evaluate(() => {
    const pf = myPlants[myPlants.length - 1];
    const echt = localStorage.setItem; let versuche = 0;
    const vorher = localStorage.getItem('gs_pflanzen_stimme');
    if ((JSON.parse(vorher || '{}')[pf.id] || []).length) return { fehler: 'die letzte Beispiel-Pflanze hat schon einen Verlauf' };
    localStorage.setItem = function (k, v) { if (k === 'gs_pflanzen_stimme') { versuche++; return false; } return echt.call(localStorage, k, v); };
    let nachOeffnen = '', nachFrage = '', blasen = 0;
    try {
      gsPflanzenStimmeOeffnen(pf.id);
      nachOeffnen = document.getElementById('stimme-verlauf').innerText;
      const b = [...document.querySelectorAll('#plant-stimme-modal button')].find(x => /Wasser/.test(x.textContent)); if (b) b.click();
      nachFrage = document.getElementById('stimme-verlauf').innerText;
      blasen = document.querySelectorAll('#stimme-verlauf > div').length;
    } finally { localStorage.setItem = echt; }
    const d = document.getElementById('plant-stimme-modal'); if (d) d.remove();
    return { versuche, nachOeffnen, nachFrage, blasen, unveraendert: localStorage.getItem('gs_pflanzen_stimme') === vorher };
  });
  if (voll.fehler) nein('Beispiel für den vollen Speicher', voll.fehler);
  else {
    pruefe(voll.versuche >= 2 && voll.unveraendert, 'voller Speicher · der Fall stellt ihn her (Schreibversuche abgelehnt, Speicher unverändert)', 'Versuche ' + voll.versuche + ', unverändert ' + voll.unveraendert);
    pruefe(voll.nachOeffnen.length > 10 && !/Noch nichts gesagt/.test(voll.nachOeffnen), 's7 · voller Speicher: die Nachricht der Pflanze steht trotzdem da', voll.nachOeffnen.slice(0, 80));
    pruefe(voll.blasen >= 2 && /Brauchst du Wasser\?\s+\S/.test(voll.nachFrage), 's7 · voller Speicher: Frage und Antwort stehen trotzdem da', 'Blasen ' + voll.blasen + ' · ' + voll.nachFrage.slice(0, 80));
  }

  // Fall 5 (s6/L10): der Verlauf geht mit der Pflanze. Die echte deletePlant (Rückfrage bejaht) nimmt ihn sofort
  // mit; ein Verlauf ohne Pflanze (über einen anderen Weg verschwunden) geht beim nächsten Öffnen der Stimme;
  // eine Pflanze im Friedhof behält ihn (sie kommt mit derselben Id zurück).
  const weg = await p.evaluate(async (erste) => {
    const lies = () => { try { return JSON.parse(localStorage.getItem('gs_pflanzen_stimme') || '{}'); } catch (_) { return null; } };
    const andere = myPlants.filter(x => x && x.id !== erste);
    if (andere.length < 2) return { fehler: 'zu wenige Beispiel-Pflanzen (' + andere.length + ')' };
    const friedhof = andere[0].id, bleibt = andere[1].id;
    [friedhof, bleibt].forEach((id) => { gsPflanzenStimmeOeffnen(id); const m = document.getElementById('plant-stimme-modal'); if (m) m.remove(); });   // jede hat einen Verlauf
    if (!lies()[friedhof] || !lies()[bleibt]) return { fehler: 'Verlauf der Beispiel-Pflanzen fehlt' };
    const vorher = Object.keys(lies());
    // (a) Friedhof: die echte moveToCemetery (Frage nach der Ursache beantwortet)
    const promptAlt = window.gsPromptModal; window.gsPromptModal = function () { return Promise.resolve('Prüfstand'); };
    moveToCemetery(friedhof); await new Promise(r => setTimeout(r, 50)); window.gsPromptModal = promptAlt;
    const imFriedhof = deadPlants.some(x => x && x.id === friedhof) && !myPlants.some(x => x && x.id === friedhof);
    // (b) Karteileiche: ein Verlauf, zu dem es keine Pflanze gibt — das Öffnen der Stimme einer ANDEREN Pflanze räumt ihn
    const o = lies(); o['gibt-es-nicht'] = [{ ts: 'x', von: 'pflanze', z: 'gut', text: 'alt' }]; localStorage.setItem('gs_pflanzen_stimme', JSON.stringify(o));
    gsPflanzenStimmeOeffnen(bleibt); const d = document.getElementById('plant-stimme-modal'); if (d) d.remove();
    const nachOeffnen = Object.keys(lies());
    // (c) die echte deletePlant fuer die erste Pflanze (Rückfrage bejaht) nimmt deren Verlauf sofort mit
    const confAlt = window.gsConfirmModal; window.gsConfirmModal = function () { return Promise.resolve(true); };
    await deletePlant(erste); window.gsConfirmModal = confAlt;
    const nachLoeschen = Object.keys(lies());
    restoreFromCemetery(friedhof);
    return { erste, friedhof, bleibt, vorher, imFriedhof, geloescht: !myPlants.some(x => x && x.id === erste), nachLoeschen, nachOeffnen, zurueck: myPlants.some(x => x && x.id === friedhof) && !!lies()[friedhof] };
  }, ergebnis.id);
  if (weg.fehler) nein('Beispiel für das Löschen', weg.fehler);
  else {
    pruefe(weg.nachOeffnen.indexOf('gibt-es-nicht') < 0 && weg.nachOeffnen.indexOf(weg.erste) >= 0, 's6 · ein Verlauf ohne Pflanze geht beim Öffnen der Stimme mit (die anderen bleiben)', 'nach dem Öffnen ' + weg.nachOeffnen.join(','));
    pruefe(weg.geloescht && weg.vorher.indexOf(weg.erste) >= 0 && weg.nachLoeschen.indexOf(weg.erste) < 0, 's6 · Pflanze gelöscht (deletePlant) → ihr Verlauf ist sofort weg', 'vorher ' + weg.vorher.join(',') + ' · nachher ' + weg.nachLoeschen.join(','));
    pruefe(weg.imFriedhof && weg.nachOeffnen.indexOf(weg.friedhof) >= 0 && weg.nachLoeschen.indexOf(weg.friedhof) >= 0 && weg.zurueck, 's6 · Pflanze im Friedhof behält ihren Verlauf und hat ihn nach dem Zurückholen', 'im Friedhof ' + weg.imFriedhof + ' · nach Löschen ' + weg.nachLoeschen.join(',') + ' · zurück ' + weg.zurueck);
    pruefe(weg.nachLoeschen.indexOf(weg.bleibt) >= 0, 's6 · der Verlauf einer verbleibenden Pflanze bleibt', 'nachher ' + weg.nachLoeschen.join(','));
  }

  // Fall 6 (B2): ein Geraet von Hand mit einem drei Tage alten Wert. Die Pflanze sagt weiter „gut“ (es gibt keine
  // Altersgrenze), aber der Satz nennt das Alter — gelesen aus den echten Messwerten. Am selben Tag wiederholt sie
  // sich nicht; zwei Tage spaeter (die Uhr wird weitergestellt) sagt sie es neu, mit dem neuen Alter.
  const alt1 = await p.evaluate(() => {
    const pf = { id: 'mp_stimme_b2', name: 'Probe-Farn', emoji: '🌿', water: 2, sun: 2, notes: '', diary: [], added: new Date().toISOString(), tasks: {} };
    myPlants.push(pf);
    const g = gsGeraetAnlegen({ kind: 'manual', name: 'Test-Alter', plant_id: pf.id });
    gsRegelAnlegen({ geraet_id: g.id, metric: 'soil_moisture', op: 'below', threshold: 20 });
    const r = gsMesswertEintragen(g.id, 'soil_moisture', 55, new Date(Date.now() - 3 * 864e5).toISOString());
    const blasen = () => [...document.querySelectorAll('#stimme-verlauf > div')].map((d) => d.innerText);
    gsPflanzenStimmeOeffnen(pf.id);
    const erst = blasen();
    document.getElementById('plant-stimme-modal').remove();
    gsPflanzenStimmeOeffnen(pf.id);
    const zweit = blasen();
    const b = [...document.querySelectorAll('#plant-stimme-modal button')].find(x => /Wasser/.test(x.textContent)); if (b) b.click();
    const antwort = blasen().pop() || '';
    document.getElementById('plant-stimme-modal').remove();
    gsPflanzenStimmeOeffnen(pf.id);
    const nachFrage = blasen().length;
    document.getElementById('plant-stimme-modal').remove();
    return { eingetragen: !!(r && r.ok), zustand: gsPflanzenStimmeLage(pf).zustand, erst, zweit: zweit.length, antwort, nachFrage };
  });
  pruefe(alt1.eingetragen && alt1.zustand === 'gut' && alt1.erst.length === 1 && /geht es mir gut/.test(alt1.erst[0]) && /3 Tage alt/.test(alt1.erst[0]), 'B2 · Wert von Hand, 3 Tage alt: „gut“ nennt das Alter', 'eingetragen ' + alt1.eingetragen + ', Zustand ' + alt1.zustand + ', Blasen: ' + JSON.stringify(alt1.erst).slice(0, 160));
  pruefe(/feucht genug/.test(alt1.antwort) && /3 Tage alt/.test(alt1.antwort), 'B2 · „feucht genug“ nennt das Alter', alt1.antwort.slice(0, 120));
  pruefe(alt1.zweit === 1 && alt1.nachFrage === 3, 'B2 · am selben Tag wiederholt sich die Pflanze nicht (auch nach einer Schnellfrage)', 'Blasen nach dem zweiten Öffnen ' + alt1.zweit + ', nach Frage und drittem Öffnen ' + alt1.nachFrage);
  await p.clock.setFixedTime(new Date(HEUTE_MS + 2 * 864e5));
  const alt2 = await p.evaluate(() => {
    gsPflanzenStimmeOeffnen('mp_stimme_b2');
    const b = [...document.querySelectorAll('#stimme-verlauf > div')].map((d) => d.innerText);
    document.getElementById('plant-stimme-modal').remove();
    return b;
  });
  pruefe(alt2.length === 4 && /geht es mir gut/.test(alt2[3]) && /5 Tage alt/.test(alt2[3]), 'B2 · zwei Tage später: eine neue Nachricht mit dem neuen Alter (5 Tage), nicht die alte Zahl als letzter Stand', 'Blasen ' + alt2.length + ', letzte: ' + String(alt2[alt2.length - 1]).slice(0, 120));
  await p.clock.setFixedTime(new Date(HEUTE_MS));

  await br.close();
  console.log('stimme_browser_check: ' + gruen + ' gruen, ' + rot + ' rot');
  process.exit(rot ? 1 : 0);
})().catch((e) => { console.error('!! Lauf abgebrochen: ' + e.message); process.exit(1); });
