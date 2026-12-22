#!/usr/bin/env node
'use strict';
// stimme_dialog_check.js — der Dialog der Pflanzen-Stimme im echten Browser (erste Scheibe, Dialog-Fall)
// Lauf: node scripts/stimme_dialog_check.js
// Misst: Oeffnen ueber den Knopf im Tagebuch · Lesbarkeit hell und dunkel (WCAG-Kontrast der Verlaufsblasen UND der
// Zeit-Zeile unter jeder Blase, Deckkraft eingerechnet) · Antippflaechen bei 412 und 320 px (24 px) ·
// eine LANGE Antwort auf einem kleinen Telefon (320 × 568: nichts laeuft seitlich hinaus, die Knoepfe bleiben im Bild,
// der Anfang der Antwort steht im Bild, Kontrast) · Escape schliesst · Zurueck schliesst (gsZurueck UND der echte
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

// Kontrast nach WCAG 2.x, Farben als rgb()-Zeichenketten aus getComputedStyle. Vermessen werden die Blasen, jede
// Satz-Zeile darin und die Zeit-Zeile darunter (Klasse gs-stimme-zeit). Die DECKKRAFT zaehlt mit: `opacity` auf Text
// senkt den Kontrast, ohne dass sich `color` aendert — gerechnet wird die Farbe, die wirklich auf der Flaeche steht.
const KONTRAST_JS = `(() => {
  const zahlen = (c) => c.match(/[\\d.]+/g).map(Number);
  const lum = (m) => { const [r,g,b] = m; const f = v => { v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }; return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b); };
  const hintergrund = (el) => { let e = el; while (e) { const bg = getComputedStyle(e).backgroundColor; const a = bg.match(/[\\d.]+/g); if (a && (a.length < 4 || Number(a[3]) > 0.5)) return bg; e = e.parentElement; } return 'rgb(255,255,255)'; };
  const box = document.getElementById('stimme-verlauf');
  const deckkraft = (el) => { let o = 1, e = el; while (e && e !== box) { o *= Number(getComputedStyle(e).opacity); e = e.parentElement; } return o; };
  const out = [];
  document.querySelectorAll('#stimme-verlauf > div > div, #stimme-verlauf > div > div > div').forEach(el => {
    const cs = getComputedStyle(el), o = deckkraft(el);
    const f = zahlen(cs.color), h = zahlen(hintergrund(el));
    const a = (f.length > 3 ? f[3] : 1) * o, wirklich = [0, 1, 2].map((i) => f[i] * a + h[i] * (1 - a));
    const l1 = lum(wirklich), l2 = lum(h);
    const k = (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
    out.push({ art: el.classList.contains('gs-stimme-zeit') ? 'zeit' : el.classList.contains('gs-stimme-blase') ? 'blase' : 'satz', text: el.innerText.slice(0,30), k: Math.round(k*100)/100, px: parseFloat(cs.fontSize) });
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
    const blasen = k.filter(x => x.art === 'blase'), zeiten = k.filter(x => x.art === 'zeit'), schlecht = k.filter(x => x.k < 4.5);
    blasen.length >= 3 && !blasen.some(x => x.k < 4.5) ? ok('Kontrast ' + modus + ' ≥ 4,5:1 (' + blasen.length + ' Blasen)', 'kleinster ' + Math.min(...blasen.map(x => x.k))) : nein('Kontrast ' + modus, blasen.some(x => x.k < 4.5) ? schlecht.map(x => x.k + ' bei „' + x.text + '"').join(' · ') : 'nur ' + blasen.length + ' Blasen gemessen (erwartet: Pflanze, Frage, Antwort)');
    // Die Zeit-Zeile unter JEDER Blase: dieselbe Farbe wie die Blase, ohne Deckkraft — und sie muss da sein, sonst misst der Fall nichts
    zeiten.length === blasen.length && zeiten.length >= 3 && !zeiten.some(x => x.k < 4.5) ? ok('Zeit-Zeile ' + modus + ' ≥ 4,5:1 (' + zeiten.length + ' Zeilen, ' + zeiten[0].px + ' px)', 'kleinster ' + Math.min(...zeiten.map(x => x.k))) : nein('Zeit-Zeile ' + modus, zeiten.some(x => x.k < 4.5) ? zeiten.filter(x => x.k < 4.5).map(x => x.k + ' bei „' + x.text + '"').join(' · ') : zeiten.length + ' Zeit-Zeilen bei ' + blasen.length + ' Blasen');
    !schlecht.length ? ok('jede Zeile im Verlauf ' + modus + ' ≥ 4,5:1 (' + k.length + ' Textstellen)') : nein('Textstelle ' + modus + ' unter 4,5:1', schlecht.map(x => x.k + ' bei „' + x.text + '"').join(' · '));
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

  // Eine LANGE Antwort auf einem kleinen Telefon (320 × 568): fuenf Regeln von heute ausserhalb (keine faellt unter
  // einen Deckel), der Geraetename lang und ohne Trennstelle (kein Leerzeichen, kein Bindestrich). Vermessen wird, was eine kurze Antwort nie zeigt:
  // laeuft etwas seitlich hinaus, bleiben die Knoepfe im Bild, steht der ANFANG der Antwort im Bild (dort steht, was
  // ausserhalb liegt), und haelt jede Zeile den Kontrast — hell und dunkel.
  await p.evaluate(() => { const m = document.getElementById('plant-stimme-modal'); if (m) m.remove(); const d = document.getElementById('plant-diary-modal'); if (d) d.remove(); });
  await p.setViewportSize({ width: 320, height: 568 });
  await p.waitForTimeout(200);
  const lang = await p.evaluate(() => {
    const pf = myPlants.find((x) => x && !_gsPflanzeGeraete(x).length);
    if (!pf) return { fehler: 'keine Beispiel-Pflanze ohne Gerät' };
    const g = gsGeraetAnlegen({ kind: 'manual', name: 'BalkonkastenSüdseiteLinksObenFunkfühlerNummer1234567890', plant_id: pf.id });
    ['soil_moisture', 'air_temp', 'air_humidity', 'battery', 'soil_temp'].forEach((m) => { gsRegelAnlegen({ geraet_id: g.id, metric: m, op: 'below', threshold: 60 }); gsMesswertEintragen(g.id, m, 40, new Date().toISOString()); });
    gsPflanzenStimmeOeffnen(pf.id);
    const mess = () => {
      const box = document.getElementById('stimme-verlauf'), br = box.getBoundingClientRect(), m = document.getElementById('plant-stimme-modal'), blatt = m.firstElementChild.getBoundingClientRect();
      const blasen = [...box.querySelectorAll('.gs-stimme-blase')], letzte = [...box.children].pop().getBoundingClientRect();
      return {
        saetze: blasen.length ? blasen[blasen.length - 1].querySelectorAll(':scope > div:not(.gs-stimme-zeit)').length : 0,
        seitlich: box.scrollWidth - box.clientWidth,
        hinaus: blasen.filter((b) => { const r = b.getBoundingClientRect(); return r.left < br.left - 0.5 || r.right > br.right + 0.5 || b.scrollWidth > b.clientWidth + 1; }).length,
        blatt: { rechts: Math.round(blatt.right), unten: Math.round(blatt.bottom), oben: Math.round(blatt.top) }, fenster: { w: innerWidth, h: innerHeight },
        knoepfe: [...m.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0, 14), imBild: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5, w: Math.round(r.width), h: Math.round(r.height) }; }),
        hoehe: { letzte: Math.round(letzte.height), kasten: Math.round(br.height) }, anfangImBild: letzte.top >= br.top - 1 && letzte.top < br.bottom,
      };
    };
    const stand = mess();
    const k = [...document.querySelectorAll('#plant-stimme-modal button')].find((x) => /Wie geht/.test(x.textContent)); if (k) k.click();
    const nachFrage = mess();
    // nach der Frage: die FRAGE (vorletzte Blase) steht im Bild, die lange Antwort beginnt darunter
    const kinder = [...document.getElementById('stimme-verlauf').children], br = document.getElementById('stimme-verlauf').getBoundingClientRect();
    const frage = kinder[kinder.length - 2].getBoundingClientRect();
    return { stand, nachFrage, frageImBild: frage.top >= br.top - 1 && frage.bottom <= br.bottom + 1, antwort: gsPflanzenStimmeAntwort(pf, 'wie').saetze.length };
  });
  if (lang.fehler) nein('Beispiel für die lange Antwort', lang.fehler);
  else {
    lang.stand.saetze >= 6 && lang.stand.saetze === lang.antwort ? ok('lange Antwort hergestellt (320 × 568)', lang.stand.saetze + ' Sätze in einer Blase, ' + lang.stand.hoehe.letzte + ' px hoch im Kasten von ' + lang.stand.hoehe.kasten + ' px') : nein('lange Antwort nicht hergestellt', lang.stand.saetze + ' Zeilen, gerechnet ' + lang.antwort);
    for (const [was, x] of [['Stand', lang.stand], ['nach einer Frage', lang.nachFrage]]) {
      x.seitlich <= 1 && x.hinaus === 0 && x.blatt.rechts <= x.fenster.w && x.blatt.unten <= x.fenster.h && x.blatt.oben >= 0 ? ok('lange Antwort (' + was + '): nichts läuft seitlich hinaus, das Blatt bleibt im Bild') : nein('lange Antwort (' + was + '): Überlauf', JSON.stringify({ seitlich: x.seitlich, hinaus: x.hinaus, blatt: x.blatt, fenster: x.fenster }));
      x.knoepfe.length === 4 && x.knoepfe.every((b) => b.imBild && b.w >= 24 && b.h >= 24) ? ok('lange Antwort (' + was + '): Schliessen und die drei Fragen bleiben im Bild und antippbar') : nein('lange Antwort (' + was + '): Knopf nicht im Bild', JSON.stringify(x.knoepfe));
    }
    lang.stand.anfangImBild ? ok('lange Antwort: ihr ANFANG steht im Bild (dort steht, was ausserhalb liegt)', 'Blase ' + lang.stand.hoehe.letzte + ' px, Kasten ' + lang.stand.hoehe.kasten + ' px') : nein('lange Antwort: der Anfang ist aus dem Bild gescrollt', 'Blase ' + lang.stand.hoehe.letzte + ' px im Kasten von ' + lang.stand.hoehe.kasten + ' px — zu sehen ist nur ihr Ende');
    lang.frageImBild ? ok('lange Antwort nach einer Frage: die Frage steht im Bild, die Antwort beginnt darunter') : nein('nach einer Frage ist die Frage aus dem Bild gescrollt', 'Blase der Antwort ' + lang.nachFrage.hoehe.letzte + ' px, Kasten ' + lang.nachFrage.hoehe.kasten + ' px');
    for (const modus of ['hell', 'dunkel']) {
      await p.evaluate((m) => { document.body.classList.toggle('dark', m === 'dunkel'); }, modus);
      await p.waitForTimeout(200);
      const k = await p.evaluate(KONTRAST_JS), schlecht = k.filter(x => x.k < 4.5);
      k.length >= 15 && !schlecht.length ? ok('lange Antwort: Kontrast ' + modus + ' ≥ 4,5:1 (' + k.length + ' Textstellen)', 'kleinster ' + Math.min(...k.map(x => x.k))) : nein('lange Antwort: Kontrast ' + modus, schlecht.length ? schlecht.map(x => x.k + ' bei „' + x.text + '"').join(' · ') : 'nur ' + k.length + ' Textstellen');
    }
    await p.evaluate(() => document.body.classList.remove('dark'));
  }
  // zurueck zum ersten Dialog (Pflanze mit dem feindlichen Namen), wie vor diesem Fall
  await p.evaluate(() => { const m = document.getElementById('plant-stimme-modal'); if (m) m.remove(); });
  await p.setViewportSize({ width: 412, height: 800 });
  await p.evaluate((id) => { openPlantDiary(id); const b = [...document.querySelectorAll('#plant-diary-modal button')].find(x => /Stimme/.test(x.textContent)); b.focus(); b.click(); }, pid);
  await p.waitForTimeout(200);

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
