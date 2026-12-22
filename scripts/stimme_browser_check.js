#!/usr/bin/env node
'use strict';
// stimme_browser_check.js — sagt die Pflanze im echten Browser, was gemessen wurde, und nicht mehr?
// Lauf: node scripts/stimme_browser_check.js
// Stellt die App mit Beispieldaten her, legt Geraete und Regeln ueber die echten Funktionen an,
// oeffnet das Pflanzentagebuch, drueckt den Knopf „Stimme" und liest, was die Pflanze sagt.
// Gezaehlt werden BLASEN im Dialog und Eintraege im Speicher, nie Woerter im Fliesstext: die erste
// Fassung zaehlte „Giess“ in einem Satz mit „giess“ und verglich 0 mit 0 (Lesefund T2).
// Die Faelle D5–D15 fahren den Dialog: Zeit je Blase, feindlicher Geraetename, und ein GEKOPPELTES Geraet
// mit gestelltem Server (sbFetch: devices, device_readings, device_rules) — der echte gsGeraeteCloudAbgleich
// laeuft. Das Netz ist gekappt (alles ausser file:), wie in den anderen Prüfständen.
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
  const seitenfehler = [];
  p.on('pageerror', (e) => seitenfehler.push(String(e && e.message)));
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.clock.setFixedTime(new Date(HEUTE_MS));
  await p.addInitScript(SEED);
  await p.goto('file://' + SEITE, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const geladen = Date.now();
  await p.waitForTimeout(800);

  // Fall 1: Pflanze mit Feuchte-Messung von Hand, Wert unter der Schwelle → Messzeile mit Wert, Grenze, Zeit, Quelle
  const ergebnis = await p.evaluate(() => {
    const pf = (typeof myPlants !== 'undefined' && myPlants[0]) || null;
    if (!pf) return { fehler: 'keine Beispiel-Pflanze' };
    if (typeof gsPflanzenStimmeAntwort !== 'function') return { fehler: 'gsPflanzenStimmeAntwort fehlt (alter Stand der Stimme)' };
    const blasen = () => document.querySelectorAll('#stimme-verlauf > div').length;
    const gespeichert = () => { try { return ((JSON.parse(localStorage.getItem('gs_pflanzen_stimme') || '{}')[pf.id]) || []).filter((e) => e && e.von === 'pflanze').length; } catch (_) { return -1; } };
    const g = gsGeraetAnlegen({ kind: 'manual', name: 'Test-Feuchte', plant_id: pf.id });
    gsRegelAnlegen({ geraet_id: g.id, metric: 'soil_moisture', op: 'below', threshold: 20 });
    gsMesswertEintragen(g.id, 'soil_moisture', 12, new Date(Date.now() - 60000).toISOString());
    gsPflanzenStimmeOeffnen(pf.id);
    const erster = document.getElementById('stimme-verlauf') ? document.getElementById('stimme-verlauf').innerText : '';
    const n1 = blasen(), s1 = gespeichert();
    // D5: jede Blase traegt ihre Zeit; ein Stand mit zwei Saetzen hat zwei innere Elemente
    const b1 = document.querySelector('#stimme-verlauf > div .gs-stimme-blase');
    const d5 = { zeiten: document.querySelectorAll('#stimme-verlauf > div .gs-stimme-zeit').length, zeit: (document.querySelector('#stimme-verlauf .gs-stimme-zeit') || { innerText: '' }).innerText,
      saetze: b1 ? b1.querySelectorAll(':scope > div:not(.gs-stimme-zeit)').length : -1, gerechnet: gsPflanzenStimmeAntwort(pf, 'wie').saetze.length };
    document.getElementById('plant-stimme-modal').remove();
    // Zweite Oeffnung ohne Aenderung: keine neue Nachricht der Pflanze
    gsPflanzenStimmeOeffnen(pf.id);
    const n2 = blasen(), s2 = gespeichert();
    // Schnellfrage „Brauchst du Wasser?"
    const btn = [...document.querySelectorAll('#plant-stimme-modal button')].find(b => /Wasser/.test(b.textContent));
    if (btn) btn.click();
    const antwort = ([...document.querySelectorAll('#stimme-verlauf > div')].pop() || { innerText: '' }).innerText;
    const n3 = blasen(), z3 = document.querySelectorAll('#stimme-verlauf > div .gs-stimme-zeit').length;
    // Gegenfall: die Lage AENDERT sich (Erde wieder feucht) → beim naechsten Oeffnen eine neue Blase
    document.getElementById('plant-stimme-modal').remove();
    gsMesswertEintragen(g.id, 'soil_moisture', 50, new Date().toISOString());
    gsPflanzenStimmeOeffnen(pf.id);
    const n4 = blasen(), s4 = gespeichert();
    const letzte = [...document.querySelectorAll('#stimme-verlauf > div')].pop();
    const nachWechsel = letzte ? letzte.innerText : '';
    document.getElementById('plant-stimme-modal').remove();
    return { id: pf.id, gid: g.id, erster, antwort, nachWechsel, mitBtn: !!btn, n1, n2, n3, z3, n4, s1, s2, s4, d5 };
  });

  if (ergebnis.fehler) { nein('Beispiel-Pflanze da', ergebnis.fehler); }
  else {
    pruefe(/Von heute liegt ein Messwert ausserhalb/.test(ergebnis.erster) && /Bodenfeuchte: 12 % – unter deiner Untergrenze von 20 % \(heute \d\d:\d\d, von Hand, „Test-Feuchte“\)/.test(ergebnis.erster), 'Feuchte unter der Grenze: die Pflanze sagt Wert, Grenze, Zeit und Quelle („unter deiner Untergrenze von“)', ergebnis.erster.slice(0, 200));
    pruefe(!/Bitte|giess mich|[Gg]erade|[Ii]m Moment/.test(ergebnis.erster + ergebnis.antwort), 'kein Befehl, kein „gerade“ im Stand und in der Antwort', (ergebnis.erster + ' · ' + ergebnis.antwort).slice(0, 200));
    pruefe(ergebnis.n1 === 1 && ergebnis.s1 === 1, 'erstes Öffnen: genau eine Blase, ein Eintrag im Speicher', 'Blasen ' + ergebnis.n1 + ', gespeichert ' + ergebnis.s1);
    pruefe(ergebnis.d5.zeiten === 1 && /^\d{1,2}\.\d{1,2}\.\d{4}, \d\d:\d\d$/.test(ergebnis.d5.zeit.trim()) && ergebnis.d5.saetze === 2 && ergebnis.d5.gerechnet === 2 && ergebnis.z3 === 3, 'D5 · jede Blase trägt Datum und Uhrzeit, zu der sie gesagt wurde; ein Stand mit zwei Sätzen hat zwei Zeilen', JSON.stringify(ergebnis.d5) + ', Zeiten nach der Frage ' + ergebnis.z3);
    pruefe(ergebnis.n2 === 1 && ergebnis.s2 === 1, 'ohne neue Lage keine neue Nachricht (Blasen und Speicher gezählt)', 'nach dem zweiten Öffnen: Blasen ' + ergebnis.n2 + ', gespeichert ' + ergebnis.s2 + ' — die Pflanze wiederholt sich');
    ergebnis.mitBtn ? ok('Schnellfrage „Wasser" ist da') : nein('Schnellfrage fehlt', 'kein Knopf mit Wasser');
    pruefe(/^Nach deiner Regel ja/.test(ergebnis.antwort.trim()) && /Bodenfeuchte: 12 %/.test(ergebnis.antwort), 'die Antwort auf die Wasser-Frage beginnt mit „Nach deiner Regel ja“ und nennt den Wert', ergebnis.antwort.slice(0, 160));
    pruefe(ergebnis.n3 === 3, 'eine Schnellfrage ergibt zwei Blasen (Frage und Antwort)', 'Blasen ' + ergebnis.n3 + ' statt 3');
    pruefe(ergebnis.n4 === 4 && ergebnis.s4 === 3 && /liegen im Rahmen/.test(ergebnis.nachWechsel) && /Bodenfeuchte: 50 % – nicht unter/.test(ergebnis.nachWechsel), 'die Lage ändert sich (Erde wieder feucht) → genau eine neue Blase „… liegen im Rahmen“ mit dem neuen Wert', 'Blasen ' + ergebnis.n4 + ', gespeichert ' + ergebnis.s4 + ', letzte: ' + ergebnis.nachWechsel.slice(0, 120));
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
    pruefe(/keinen Sensor und keine Messung von Hand/.test(ohne.t), 'ohne Sensor: die Pflanze sagt, dass nichts gemessen wird', ohne.t.slice(0, 160));
    pruefe(/meine Erde wird nicht gemessen/.test(ohne.wasser) && /mein Licht wird nicht gemessen/.test(ohne.licht), 'ohne Sensor: auch die Schnellfragen sagen, dass nichts gemessen wird', 'Wasser: ' + ohne.wasser.slice(0, 70) + ' · Licht: ' + ohne.licht.slice(0, 70));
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
  // von Hand. Die echte gsRegelnPruefen rechnet: Wasser und Licht sagen „wird nicht gemessen“ (nie ein Urteil aus
  // der fremden Messgrösse), und die Stale-Regel (am Handgerät nie prüfbar) macht aus dem Wert von heute keinen alten.
  const thermo = await p.evaluate((erste) => {
    const pf = myPlants.find(x => x && x.id !== erste && !_gsPflanzeGeraete(x).length);
    if (!pf) return { fehler: 'keine dritte Pflanze ohne Gerät' };
    const g = gsGeraetAnlegen({ kind: 'manual', name: 'Test-Thermometer', plant_id: pf.id });
    gsRegelAnlegen({ geraet_id: g.id, metric: 'air_temp', op: 'below', threshold: 3 });
    gsRegelAnlegen({ geraet_id: g.id, op: 'stale' });
    gsMesswertEintragen(g.id, 'air_temp', 21, new Date().toISOString());
    gsPflanzenStimmeOeffnen(pf.id);
    const stand = document.getElementById('stimme-verlauf').innerText;
    const frag = (re) => { const b = [...document.querySelectorAll('#plant-stimme-modal button')].find(x => re.test(x.textContent)); if (b) b.click(); const l = [...document.querySelectorAll('#stimme-verlauf > div')].pop(); return l ? l.innerText : ''; };
    const wasser = frag(/Wasser/), licht = frag(/Licht/);
    document.getElementById('plant-stimme-modal').remove();
    return { stand, regeln: gsRegelnPruefen(g.id).map(z => z.op + ':' + z.zustand).join(','), wasser, licht };
  }, ergebnis.id);
  if (thermo.fehler) nein('Beispiel für das Thermometer', thermo.fehler);
  else {
    pruefe(/liegen im Rahmen/.test(thermo.stand) && /Lufttemperatur: 21 °C – nicht unter deiner Untergrenze von 3 °C/.test(thermo.stand) && !/Meldeabst/.test(thermo.stand), 'N1 · Stale-Regel am Gerät von Hand: der Wert von heute trägt sein Urteil, kein Wort von Meldeabständen', 'Stand: ' + thermo.stand.slice(0, 160) + ' · Regeln ' + thermo.regeln);
    pruefe(/wird nicht gemessen/.test(thermo.wasser) && /wird nicht gemessen/.test(thermo.licht), 'L1 · nur ein Thermometer: Wasser und Licht sagen „wird nicht gemessen“', 'Wasser: ' + thermo.wasser.slice(0, 70) + ' · Licht: ' + thermo.licht.slice(0, 70));
  }

  // Fall 4b (s7/L9/K2): voller Speicher. Der Schreibversuch wird abgelehnt (setItem liefert false, wie die App
  // es bei vollem Gerät tut) — der Stand, die Frage und die Antwort stehen trotzdem im Dialog (DREI Blasen: die
  // Liste hängt am offenen Dialog, nicht am Speicher), gespeichert ist nichts.
  const voll = await p.evaluate(() => {
    const pf = myPlants[myPlants.length - 1];
    const echt = localStorage.setItem; let versuche = 0;
    const vorher = localStorage.getItem('gs_pflanzen_stimme');
    if ((JSON.parse(vorher || '{}')[pf.id] || []).length) return { fehler: 'die letzte Beispiel-Pflanze hat schon einen Verlauf' };
    localStorage.setItem = function (k, v) { if (k === 'gs_pflanzen_stimme') { versuche++; return false; } return echt.call(localStorage, k, v); };
    let nachOeffnen = '', b = [];
    try {
      gsPflanzenStimmeOeffnen(pf.id);
      nachOeffnen = document.getElementById('stimme-verlauf').innerText;
      const k = [...document.querySelectorAll('#plant-stimme-modal button')].find(x => /Wasser/.test(x.textContent)); if (k) k.click();
      b = [...document.querySelectorAll('#stimme-verlauf > div')].map((d) => d.innerText);
    } finally { localStorage.setItem = echt; }
    const d = document.getElementById('plant-stimme-modal'); if (d) d.remove();
    return { versuche, nachOeffnen, b, unveraendert: localStorage.getItem('gs_pflanzen_stimme') === vorher };
  });
  if (voll.fehler) nein('Beispiel für den vollen Speicher', voll.fehler);
  else {
    pruefe(voll.versuche >= 2 && voll.unveraendert, 'voller Speicher · der Fall stellt ihn her (Schreibversuche abgelehnt, Speicher unverändert)', 'Versuche ' + voll.versuche + ', unverändert ' + voll.unveraendert);
    pruefe(voll.nachOeffnen.length > 10 && !/Noch nichts gesagt/.test(voll.nachOeffnen), 's7 · voller Speicher: die Nachricht der Pflanze steht trotzdem da', voll.nachOeffnen.slice(0, 80));
    pruefe(voll.b.length === 3 && voll.b[0].slice(0, 20) === voll.nachOeffnen.slice(0, 20) && /Brauchst du Wasser\?/.test(voll.b[1] || '') && String(voll.b[2] || '').length > 10, 's7 · voller Speicher: der Stand von eben, die Frage und die Antwort stehen da (drei Blasen)', 'Blasen ' + voll.b.length + ' · ' + JSON.stringify(voll.b).slice(0, 160));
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

  // Helfer fuer die folgenden Faelle (in der Seite)
  await p.evaluate(() => {
    window.__st = {
      blasen: () => [...document.querySelectorAll('#stimme-verlauf > div')].map((d) => d.innerText),
      zu: () => { const m = document.getElementById('plant-stimme-modal'); if (m) m.remove(); },
      frag: (re) => { const b = [...document.querySelectorAll('#plant-stimme-modal button')].find(x => re.test(x.textContent)); if (b) b.click(); return !!b; },
      speicher: (pid) => { try { return (JSON.parse(localStorage.getItem('gs_pflanzen_stimme') || '{}')[pid]) || []; } catch (_) { return null; } },
      pflanze: (id, name) => { const pf = { id: id, name: name, emoji: '🌿', water: 2, sun: 2, notes: '', diary: [], added: new Date().toISOString(), tasks: {} }; myPlants.push(pf); return pf; },
      vor: (min) => new Date(Date.now() - min * 60000).toISOString(),
    };
  });

  // Fall 6 (T1 im echten Dokument): ein Geraet von Hand mit einem drei Tage alten Wert. Die Pflanze urteilt nicht
  // („Von heute habe ich keinen Messwert mit Regel“) und nennt das Datum der Messung. Am selben Tag wiederholt sie
  // sich nicht, auch nicht nach einer Schnellfrage; zwei Tage spaeter (die Uhr wird weitergestellt) bleibt der Text
  // derselbe (das Datum steht absolut da) — also keine neue Blase.
  const alt1 = await p.evaluate(() => {
    const S = window.__st, pf = S.pflanze('mp_stimme_t1', 'Probe-Farn');
    const g = gsGeraetAnlegen({ kind: 'manual', name: 'Test-Alter', plant_id: pf.id });
    gsRegelAnlegen({ geraet_id: g.id, metric: 'soil_moisture', op: 'below', threshold: 20 });
    const r = gsMesswertEintragen(g.id, 'soil_moisture', 55, new Date(Date.now() - 3 * 864e5).toISOString());
    gsPflanzenStimmeOeffnen(pf.id);
    const erst = S.blasen();
    S.zu(); gsPflanzenStimmeOeffnen(pf.id);
    const zweit = S.blasen().length;
    S.frag(/Wasser/);
    const antwort = S.blasen().pop() || '';
    S.zu(); gsPflanzenStimmeOeffnen(pf.id);
    const nachFrage = S.blasen().length;
    S.zu();
    const d = new Date(Date.now() - 3 * 864e5);
    return { eingetragen: !!(r && r.ok), regel: gsRegelnPruefen(g.id).map(z => z.zustand).join(','), erst, zweit, antwort, nachFrage, datum: d.toLocaleDateString(gsLocale()) };
  });
  pruefe(alt1.eingetragen && alt1.regel === 'erfuellt' && alt1.erst.length === 1 && /Von heute habe ich keinen Messwert mit Regel/.test(alt1.erst[0]) && alt1.erst[0].indexOf('am ' + alt1.datum + ' um') >= 0 && !/im Rahmen/.test(alt1.erst[0]), 'T1 · Wert von Hand, 3 Tage alt: kein Urteil („Von heute habe ich keinen Messwert mit Regel“), das Datum der Messung steht da', 'eingetragen ' + alt1.eingetragen + ', Regel ' + alt1.regel + ', Datum ' + alt1.datum + ', Blasen: ' + JSON.stringify(alt1.erst).slice(0, 220));
  pruefe(/Das weiss ich nicht: von heute habe ich keinen Feuchtewert/.test(alt1.antwort) && !/Nach deiner Regel/.test(alt1.antwort), 'T1 · „Brauchst du Wasser?“ aus dem alten Wert: „Das weiss ich nicht“, nie „Nach deiner Regel“', alt1.antwort.slice(0, 140));
  pruefe(alt1.zweit === 1 && alt1.nachFrage === 3, 'am selben Tag wiederholt sich die Pflanze nicht (auch nach einer Schnellfrage)', 'Blasen nach dem zweiten Öffnen ' + alt1.zweit + ', nach Frage und drittem Öffnen ' + alt1.nachFrage);
  await p.clock.setFixedTime(new Date(HEUTE_MS + 2 * 864e5));
  const alt2 = await p.evaluate(() => { gsPflanzenStimmeOeffnen('mp_stimme_t1'); const b = window.__st.blasen(); window.__st.zu(); return b; });
  pruefe(alt2.length === 3, 'zwei Tage später, derselbe Text (das Datum steht absolut da): keine neue Blase', 'Blasen ' + alt2.length + ', letzte: ' + String(alt2[alt2.length - 1]).slice(0, 120));
  await p.clock.setFixedTime(new Date(HEUTE_MS));

  // Fall 6b (S3): der zweite Tag mit GLEICHEM Messbild. Handmessung vier Stunden vor dem Oeffnen, 10 %; am naechsten
  // Tag dieselbe Messung zur selben Uhrzeit. Der Text ist derselbe („heute HH:MM“) — aber er ist der Stand von HEUTE,
  // also steht eine zweite Blase mit dem Datum von heute da. Am selben Tag wiederholt sie sich nicht.
  const s3a = await p.evaluate(() => {
    const S = window.__st, pf = S.pflanze('mp_stimme_s3', 'Probe-Salbei');
    const g = gsGeraetAnlegen({ kind: 'manual', name: 'Test-Tag', plant_id: pf.id });
    gsRegelAnlegen({ geraet_id: g.id, metric: 'soil_moisture', op: 'below', threshold: 20 });
    gsMesswertEintragen(g.id, 'soil_moisture', 10, S.vor(240));
    gsPflanzenStimmeOeffnen(pf.id); const erst = S.blasen(); S.zu();
    gsPflanzenStimmeOeffnen(pf.id); const zweit = S.blasen().length; S.zu();
    return { gid: g.id, erst, zweit };
  });
  await p.clock.setFixedTime(new Date(HEUTE_MS + 864e5));
  const s3b = await p.evaluate((gid) => {
    const S = window.__st;
    gsMesswertEintragen(gid, 'soil_moisture', 10, S.vor(240));
    gsPflanzenStimmeOeffnen('mp_stimme_s3'); const b = S.blasen(), zeiten = [...document.querySelectorAll('#stimme-verlauf .gs-stimme-zeit')].map((z) => z.innerText.trim()); S.zu();
    gsPflanzenStimmeOeffnen('mp_stimme_s3'); const nochmal = S.blasen().length; S.zu();
    const ohneZeit = (t) => String(t).split('\n').slice(0, -1).join('\n');
    return { b, zeiten, nochmal, werte: gsMesswerte(gid, 'soil_moisture').length, gleicherText: b.length === 2 && ohneZeit(b[0]) === ohneZeit(b[1]), gespeichert: S.speicher('mp_stimme_s3').length };
  }, s3a.gid);
  pruefe(s3a.erst.length === 1 && s3a.zweit === 1 && /Bodenfeuchte: 10 % – unter deiner Untergrenze von 20 % \(heute \d\d:\d\d, von Hand/.test(s3a.erst[0]) && s3b.werte === 2, 'S3 · der Fall stellt die Lage her (Tag 1: eine Blase mit „heute HH:MM“, am selben Tag keine zweite; Tag 2: ein zweiter Messwert)', JSON.stringify({ erst: s3a.erst.length, zweit: s3a.zweit, werte: s3b.werte }) + ' · ' + String(s3a.erst[0]).slice(0, 120));
  pruefe(s3b.b.length === 2 && s3b.gleicherText && s3b.zeiten.length === 2 && s3b.zeiten[0] !== s3b.zeiten[1] && s3b.gespeichert === 2, 'S3 · zweiter Tag, gleiches Messbild: derselbe Text, aber eine NEUE Blase mit dem Datum von heute (der Stand von gestern ist nicht der von heute)', 'Blasen ' + s3b.b.length + ', gleicher Text ' + s3b.gleicherText + ', Zeiten ' + JSON.stringify(s3b.zeiten) + ', gespeichert ' + s3b.gespeichert);
  pruefe(s3b.nochmal === 2, 'S3 · am zweiten Tag wiederholt sie sich nicht noch einmal', 'Blasen ' + s3b.nochmal);
  await p.clock.setFixedTime(new Date(HEUTE_MS));

  // D7: ein feindlicher GERAETEname steht als Text da und fuehrt keinen Code aus
  const d7 = await p.evaluate(async () => {
    const S = window.__st, pf = S.pflanze('mp_stimme_d7', 'Probe-Efeu');
    const g = gsGeraetAnlegen({ kind: 'manual', name: '<img src=x onerror="window.__pwned=1">', plant_id: pf.id });
    gsRegelAnlegen({ geraet_id: g.id, metric: 'soil_moisture', op: 'below', threshold: 20 });
    gsMesswertEintragen(g.id, 'soil_moisture', 10, new Date().toISOString());
    gsPflanzenStimmeOeffnen(pf.id); S.frag(/Wasser/);
    await new Promise((r) => setTimeout(r, 350));   // onerror feuert erst, wenn das Bild wirklich fehlschlaegt
    const box = document.getElementById('stimme-verlauf');
    const r = { name: g.name, bilder: box.querySelectorAll('img').length, alsText: box.innerText.indexOf('<img src=x') >= 0, pwned: window.__pwned };
    S.zu(); return r;
  });
  pruefe(d7.name.indexOf('<img') === 0 && d7.bilder === 0 && d7.alsText && d7.pwned === undefined, 'D7 · feindlicher Gerätename: steht als Text in der Messzeile, kein Element entsteht, kein Code läuft', JSON.stringify(d7));

  // D15: ein alter Verlauf (Eintrag ohne `art`, ein null, eine unlesbare Zeit) wird gezeichnet; der Stand kommt dazu
  const d15 = await p.evaluate(() => {
    const S = window.__st, pf = S.pflanze('mp_stimme_d15', 'Probe-Minze');
    const o = JSON.parse(localStorage.getItem('gs_pflanzen_stimme') || '{}'); o[pf.id] = [{ ts: 'kaputt', von: 'pflanze', z: 'gut', text: 'Soweit ich messe, geht es mir gut.' }, null];
    localStorage.setItem('gs_pflanzen_stimme', JSON.stringify(o));
    gsPflanzenStimmeOeffnen(pf.id);
    const r = { blasen: S.blasen().length, zeiten: document.querySelectorAll('#stimme-verlauf .gs-stimme-zeit').length, gespeichert: S.speicher(pf.id).length };
    S.zu(); return r;
  });
  pruefe(d15.blasen === 2 && d15.zeiten === 1 && d15.gespeichert === 2, 'D15 · alter Verlauf (ohne art, null, unlesbare Zeit): wird gezeichnet, der neue Stand kommt dazu, nur er trägt eine Zeit', JSON.stringify(d15));

  // ── Gekoppeltes Geraet: der echte gsGeraeteCloudAbgleich gegen einen gestellten Server ──────────────────────
  // Der Abgleich der App laeuft 8 s nach dem Start von selbst und bremst sich danach fuenf Minuten: die Faelle
  // warten ihn ab und stellen die Uhr je Fall sechs Minuten weiter.
  await p.waitForTimeout(Math.max(0, 9500 - (Date.now() - geladen)));
  await p.evaluate(() => {
    const S = window.__st, Srv = S.server = { rufe: [], wartend: [], geraet: null, werte: [], fehler: false, echt: window.sbFetch };
    window.sbFetch = function (pfad, opts) {
      const m = (opts && opts.method) || 'GET', was = String(pfad).split('?')[0];
      Srv.rufe.push(m + ' ' + was);
      if (m === 'GET' && was === '/rest/v1/devices') return new Promise((res) => { Srv.wartend.push(() => res(Srv.fehler ? { data: null, error: { message: 'gestellt: keine Antwort', status: 0 } } : { data: Srv.geraet ? [Srv.geraet] : [], error: null })); });
      if (m === 'GET' && was === '/rest/v1/device_readings') return Promise.resolve({ data: Srv.werte.filter((w) => String(pfad).indexOf(encodeURIComponent(w.device_id)) >= 0), error: null });
      return Promise.resolve({ data: [], error: null });
    };
    Srv.antworte = async () => { const w = Srv.wartend.splice(0); w.forEach((f) => f()); await new Promise((r) => setTimeout(r, 120)); return w.length; };
    // Eine Pflanze mit einem GEKOPPELTEN Sensor (15 Min Meldeabstand): letzter Wert 55 % vor zwei Stunden, letzter
    // Abgleich ebenso. Auf dem Server liegt ein neuer Wert (12 %, vor drei Minuten).
    S.gekoppelt = (nr) => {
      const pf = S.pflanze('mp_stimme_c' + nr, 'Probe-Basilikum ' + nr), cid = '11111111-1111-4111-8111-00000000000' + nr;
      const g = gsGeraetAnlegen({ kind: 'gs_sensor', name: 'Funk ' + nr, plant_id: pf.id, capabilities: { metrics: ['soil_moisture'], interval_s: 900 } });
      gsRegelAnlegen({ geraet_id: g.id, metric: 'soil_moisture', op: 'below', threshold: 20 });
      gsMesswertEintragen(g.id, 'soil_moisture', 55, S.vor(120));
      const alle = gsGeraete(); alle.forEach((x) => { if (x && x.id === g.id) { x.cloud_id = cid; x.cloud = { abgeglichen_am: S.vor(120) }; x.last_seen_at = S.vor(120); x.status = 'active'; } });
      _gsGeraeteSchreiben(alle);
      Srv.rufe.length = 0; Srv.wartend.length = 0; Srv.fehler = false;
      Srv.geraet = { id: cid, kind: 'gs_sensor', name: 'Funk ' + nr, status: 'active', last_seen_at: S.vor(3), paired_at: S.vor(3 * 1440), capabilities: { metrics: ['soil_moisture'], interval_s: 900 }, firmware: '1.0' };
      Srv.werte = [{ device_id: cid, metric: 'soil_moisture', ts: S.vor(3), value: 12, quality: 2 }];
      return { pid: pf.id, gid: g.id };
    };
    S.abrufe = () => Srv.rufe.filter((x) => x === 'GET /rest/v1/devices').length;
  });
  let schritt = 0;
  const weiter = async () => { schritt++; await p.clock.setFixedTime(new Date(HEUTE_MS + schritt * 6 * 60000)); };

  // D9: erst „noch nicht abgeholt“, nach dem Abgleich der neue Wert — EINE Blase, ein Eintrag
  await weiter();
  const d9 = await p.evaluate(async () => {
    const S = window.__st, c = S.gekoppelt(1);
    gsPflanzenStimmeOeffnen(c.pid);
    const t1 = S.blasen(), abrufe = S.abrufe();
    const beantwortet = await S.server.antworte();
    const t2 = S.blasen(), sp = S.speicher(c.pid);
    S.zu();
    return { t1, t2, abrufe, beantwortet, gespeichert: sp.length, arten: sp.map((e) => e.art).join(','), neu: gsMesswerte(c.gid, 'soil_moisture').length };
  });
  pruefe(d9.abrufe === 1 && d9.beantwortet === 1 && d9.neu === 2, 'D9 · der Fall stellt den Abgleich her (ein Abruf beim Öffnen der Stimme, der neue Wert kommt an)', JSON.stringify({ abrufe: d9.abrufe, beantwortet: d9.beantwortet, werte: d9.neu }));
  pruefe(d9.t1.length === 1 && /Neuere Werte von Gerät „Funk 1“ hat die App noch nicht abgeholt/.test(d9.t1[0]) && !/Meldeabst/.test(d9.t1[0]), 'D9 · gekoppelter Sensor, Abgleich zwei Stunden alt: „noch nicht abgeholt“, nicht „der Sensor schweigt“', String(d9.t1[0]).slice(0, 200));
  pruefe(d9.t2.length === 1 && d9.gespeichert === 1 && d9.arten === 'stand' && /Bodenfeuchte: 12 % – unter deiner Untergrenze von 20 %/.test(d9.t2[0]) && !/abgeholt/.test(d9.t2[0]), 'D9 · nach dem Abgleich steht der neue Wert da — EINE Blase (der Stand von eben wird ersetzt), ein Eintrag im Speicher', 'Blasen ' + d9.t2.length + ', gespeichert ' + d9.gespeichert + ' · ' + String(d9.t2[d9.t2.length - 1]).slice(0, 200));

  // D10: Kontowechsel waehrend des Abgleichs — Dialog und Speicher bleiben, wie sie sind
  await weiter();
  const d10 = await p.evaluate(async () => {
    const S = window.__st, c = S.gekoppelt(2);
    gsPflanzenStimmeOeffnen(c.pid);
    const vorher = document.getElementById('stimme-verlauf').innerHTML, lager = localStorage.getItem('gs_pflanzen_stimme'), wer = _gsPersonJetzt(), uid = localStorage.getItem('gs_sb_uid');
    localStorage.setItem('gs_sb_uid', JSON.stringify('00000000-0000-4000-8000-000000000002'));
    const anders = _gsPersonJetzt();
    const beantwortet = await S.server.antworte();
    const r = { wer, anders, beantwortet, neu: gsMesswerte(c.gid, 'soil_moisture').length, dialogGleich: document.getElementById('stimme-verlauf').innerHTML === vorher, lagerGleich: localStorage.getItem('gs_pflanzen_stimme') === lager, blasen: S.blasen().length };
    if (uid === null) localStorage.removeItem('gs_sb_uid'); else localStorage.setItem('gs_sb_uid', uid);
    S.zu(); r.zurueck = _gsPersonJetzt() === wer;
    return r;
  });
  pruefe(!!d10.wer && !!d10.anders && d10.anders !== d10.wer && d10.beantwortet === 1 && d10.neu === 2 && d10.zurueck, 'D10 · der Fall stellt den Kontowechsel her (andere Person, der Abgleich antwortet, der neue Wert liegt da)', JSON.stringify(d10));
  pruefe(d10.dialogGleich && d10.lagerGleich && d10.blasen === 1, 'D10 · Kontowechsel während des Abgleichs: Dialog und Speicher unverändert', 'Dialog gleich ' + d10.dialogGleich + ', Speicher gleich ' + d10.lagerGleich + ', Blasen ' + d10.blasen);

  // D11: der Dialog ist vor der Antwort zu — nichts wird geschrieben, nichts wirft
  await weiter();
  const d11 = await p.evaluate(async () => {
    const S = window.__st, c = S.gekoppelt(3);
    gsPflanzenStimmeOeffnen(c.pid);
    const lager = localStorage.getItem('gs_pflanzen_stimme');
    gsPflanzenStimmeSchliessen();
    const beantwortet = await S.server.antworte();
    return { beantwortet, lagerGleich: localStorage.getItem('gs_pflanzen_stimme') === lager, dialog: !!document.getElementById('plant-stimme-modal'), gespeichert: S.speicher(c.pid).length };
  });
  pruefe(d11.beantwortet === 1 && d11.lagerGleich && !d11.dialog && d11.gespeichert === 1, 'D11 · Dialog vor der Antwort geschlossen: nichts geschrieben, kein Dialog kommt zurück', JSON.stringify(d11));

  // D12: der Abgleich scheitert (keine Antwort des Servers) — der Dialog bleibt, wie er ist
  await weiter();
  const d12 = await p.evaluate(async () => {
    const S = window.__st, c = S.gekoppelt(4); S.server.fehler = true;
    gsPflanzenStimmeOeffnen(c.pid);
    const vorher = document.getElementById('stimme-verlauf').innerHTML;
    const beantwortet = await S.server.antworte();
    const r = { beantwortet, gleich: document.getElementById('stimme-verlauf').innerHTML === vorher, blasen: S.blasen(), gespeichert: S.speicher(c.pid).length };
    S.zu(); return r;
  });
  pruefe(d12.beantwortet === 1 && d12.gleich && d12.blasen.length === 1 && d12.gespeichert === 1 && /noch nicht abgeholt/.test(d12.blasen[0]), 'D12 · Abgleich ohne Ergebnis: der Dialog bleibt, „noch nicht abgeholt“ steht weiter da', JSON.stringify(d12).slice(0, 260));

  // D13: Frage VOR der Antwort des Abgleichs — der Stand wird nicht mehr ersetzt, sondern angehaengt (vier Blasen)
  await weiter();
  const d13 = await p.evaluate(async () => {
    const S = window.__st, c = S.gekoppelt(5);
    gsPflanzenStimmeOeffnen(c.pid);
    S.frag(/Wasser/);
    const n1 = S.blasen().length;
    const beantwortet = await S.server.antworte();
    const b = S.blasen(), sp = S.speicher(c.pid);
    S.zu();
    return { n1, beantwortet, b, gespeichert: sp.length, arten: sp.map((e) => e.art).join(',') };
  });
  pruefe(d13.n1 === 3 && d13.beantwortet === 1 && d13.b.length === 4 && d13.gespeichert === 4 && d13.arten === 'stand,frage,antwort,stand' && /noch nicht abgeholt/.test(d13.b[0]) && /Brauchst du Wasser/.test(d13.b[1]) && /Bodenfeuchte: 12 %/.test(d13.b[3]), 'D13 · Frage gestellt, dann kommt der Abgleich: vier Blasen (Stand, Frage, Antwort, neuer Stand) — der erste Stand bleibt stehen', 'Blasen ' + d13.b.length + ', gespeichert ' + d13.gespeichert + ' (' + d13.arten + ')');

  await p.evaluate(() => { window.sbFetch = window.__st.server.echt; });
  await p.clock.setFixedTime(new Date(HEUTE_MS));
  pruefe(seitenfehler.length === 0, 'kein Seitenfehler im ganzen Lauf', seitenfehler.slice(0, 3).join(' · '));

  await br.close();
  console.log('stimme_browser_check: ' + gruen + ' gruen, ' + rot + ' rot');
  process.exit(rot ? 1 : 0);
})().catch((e) => { console.error('!! Lauf abgebrochen: ' + e.message); process.exit(1); });
