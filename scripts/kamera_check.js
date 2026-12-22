#!/usr/bin/env node
/**
 * kamera_check.js — stimmt, was der Scanner über seine Kamera behauptet?
 *
 * Anlass ist Fernandos Satz: „immer wenn ich ein Scan machen möchte ist die
 * Kamera in einem Zoom." Sie war es nie. Zwei Ursachen, beide im Code:
 *
 *  1. Die App forderte **1920×1080** an — Querformat — und zeigte es mit
 *     `object-fit: cover` in einem hochkanten Streifen. Nachgerechnet für ein
 *     typisches Telefon: **69 % des Bildwinkels lagen ausserhalb.** Das sieht
 *     aus wie ein Zoom, ist aber ein Zuschnitt.
 *
 *     v32.29 hat daraufhin ein hochkantes Seitenverhältnis ANGEFORDERT — und
 *     damit dasselbe noch einmal getan, nur früher: eine Kamera kann ihren
 *     Bildwinkel nicht vergrössern, ein schmales Format schneidet den SENSOR
 *     zu. Es wurde schlimmer, weil nun auch das Foto beschnitten war.
 *     **Ein Zuschnitt in der Anzeige ist umkehrbar, einer in der Quelle nicht.**
 *     Seit v32.30: kein Seitenverhältnis anfordern, und `object-fit: contain`.
 *  2. `gsSetZoom` klemmte auf eine **geratene** Spanne 1,0–5,0. Auf Telefonen,
 *     deren Weitwinkel bei `zoom.min = 0.5` beginnt, war der weiteste
 *     Bildwinkel damit unerreichbar — die Klemme schob jeden Versuch zurück.
 *
 * v32.32 kamen drei Fragen dazu bzw. wurden geschärft — alle drei Fehler waren
 * auf EINER Aufnahme von Fernandos Telefon zu sehen: eine tote schwarze Fläche
 * unter den Bedienelementen, eine Objektiv-Leiste „Linse 1–4" neben einem
 * Zoom-Regler, der dasselbe schon konnte, und „1.0×" am weitesten Punkt einer
 * Kamera, die dort 0,5× steht.
 *
 * v33.113 kam Teil 2 dazu: die Oberfläche UM das Bild. Teil 1 stellt seinen
 * Zustand selbst her (`display:flex` am Kamerabereich) und hat deshalb nie
 * gesehen, dass der Bildrahmen nach einem ✕ auf 309 px schrumpfte. Teil 2 setzt
 * nichts davon: eine Kamera-Attrappe des Browsers, der echte Weg der App, und
 * gemessen wird, was obenauf liegt — fünf Bildschirme, fünf Lagen, dazu die
 * Statuszeile, die Wartefläche und die Ergebniskarte (inert, Fokus).
 *
 * ECHTE HARDWARE lässt sich von hier aus nicht fahren. Die LEITER-LOGIK
 * dagegen vollständig: gestellte `getCapabilities`, gestellte Geräteliste,
 * gestelltes `applyConstraints`. Genau die Rechnung, die entscheidet, was der
 * Nutzer sieht — und die vorher niemand geprüft hat.
 *
 * GRENZE, ehrlich benannt: ob eine bestimmte Kamera das angeforderte
 * Seitenverhältnis wirklich liefert, sagt nur ein Gerät. Geprüft ist, dass
 * die App das RICHTIGE anfordert und die Antwort des Geräts respektiert.
 *
 *   node scripts/kamera_check.js
 */
const path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');

let kaputt = 0, fragen = 0;
const melde = (frage, ok, wie) => {
  fragen++;
  if (!ok) kaputt++;
  console.log('  ' + (ok ? 'ok  ' : '!!  ') + ' ' + frage + (ok ? '   [' + wie + ']' : ''));
  if (!ok) console.log('         → ' + wie);
};

// ═══════════════════════════════════════════════════════════════════════════
// Teil 2 · Die Oberfläche um das Bild (v33.113, Scheibe B)
// ═══════════════════════════════════════════════════════════════════════════
//
// Teil 1 stellt seinen Zustand selbst her (`camSec.style.display = 'flex'`)
// und hat deshalb nie gesehen, dass der Kamerabereich nach einem ✕ auf `block`
// fiel: der Bildrahmen schrumpfte von 859 auf 309 px, darunter blieb Schwarz.
// Eine Vorlage statt der Ware (v33.00). Teil 2 setzt nichts davon. Der Browser
// bekommt eine Kamera-Attrappe (`--use-fake-device-for-media-stream`), und die
// App geht ihren echten Weg: getUserMedia samt Tor, tryStartCamera und die
// echten Schliesser. Gemessen wird, was danach dasteht.
//
// Ein render_check-Vergleich wäre hier nicht das Mass (§7.1): die Teile wandern
// in eine neue Spalte, und ein Vergleich über den DOM-Pfad paart dann falsch.
// Gefragt wird stattdessen, ob an jedem Punkt eines Knopfes oder einer
// Textzeile wirklich DIESES Element obenauf liegt. Das geschieht in fünf Lagen
// auf fünf Bildschirmen, im Hoch- und im Querformat, mit offener Tastatur und
// mit einem Rand für die Home-Leiste.

const KAMERA_ATTRAPPE = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];
const SCHIRME = [[412, 915, 'hochkant'], [320, 640, 'klein'], [412, 560, 'Tastatur offen'], [915, 412, 'quer'], [780, 360, 'quer, niedrig']];
const EIN_FOTO = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';
const KARTE = { name: 'Herbstzeitlose', latin: 'Colchicum autumnale', category: 'wildpflanze', confidence: 78, toxicity: 5, edible: false,
  warning: 'Tödlich giftig.', alternatives: [{ name: 'Bärlauch', latin: 'Allium ursinum', confidence: 12 }] };

// Im Browser: liegt an jedem Punkt DIESES Element obenauf? Die Hinweise tragen
// `pointer-events:none`. Für die Messung bekommen sie es zurück, sonst sähe
// elementFromPoint durch sie hindurch, und ein verdeckter Hinweis wäre „frei“.
// Den Tipp hält die Messung sichtbar, denn er blendet sich nach fünf Sekunden aus.
// `nurKarte`: auf der Wartefläche zählen nur deren Teile, denn die Kamera
// dahinter IST verdeckt, und zwar mit Absicht.
function werLiegtOben(nurKarte) {
  var st = document.createElement('style');
  st.textContent = '#scan-tip,#scan-tip *,#scan-status,#scan-status *,#gs-linsen,#gs-linsen *,.scan-zoom,.scan-zoom *,'
    + '#gs-multishot-bar,#gs-multishot-bar *{pointer-events:auto!important}'
    + '#scan-tip{animation:none!important;opacity:1!important}#scan-status{opacity:1!important}';
  document.head.appendChild(st);
  var name = function (o) { return !o ? 'nichts' : o.id ? '#' + o.id : (typeof o.className === 'string' && o.className ? '.' + o.className.split(' ')[0] : o.tagName.toLowerCase()); };
  var sicht = function (el) { if (!el) return false; var r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  var teile = [];
  var pruefe = function (el, art, pts) {
    var frei = 0, von = {};
    pts.forEach(function (q) {
      var aussen = q[0] < 0 || q[1] < 0 || q[0] >= innerWidth || q[1] >= innerHeight;
      var o = aussen ? null : document.elementFromPoint(q[0], q[1]);
      if (o && (o === el || el.contains(o))) frei++;
      else { var k = aussen ? 'ausserhalb des Bildschirms' : name(o); von[k] = (von[k] || 0) + 1; }
    });
    teile.push({ art: art, was: (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28), n: pts.length, frei: frei, von: von });
  };
  var flaeche = function (el) { var r = el.getBoundingClientRect(), pts = []; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) pts.push([r.left + r.width * (0.2 + 0.3 * i), r.top + r.height * (0.2 + 0.3 * j)]); return pts; };
  var zeilen = function (el) {
    var rng = document.createRange(), pts = [], tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t;
    while ((t = tw.nextNode())) {
      if (!t.textContent.trim()) continue;
      rng.selectNodeContents(t);
      var rs = rng.getClientRects();
      for (var k = 0; k < rs.length; k++) { var q = rs[k]; for (var i = 1; i <= 7; i++) pts.push([q.left + q.width * i / 8, q.top + q.height / 2]); }
    }
    return pts;
  };
  var knoepfe = nurKarte ? [['#scan-result .gs-scan-abbruch', 'Abbrechen']]
    : [['.sr-topbar > button', 'oben'], ['.scan-zoom-btn', 'Zoom'], ['#gs-linsen button', 'Objektiv'],
       ['#gs-multishot-bar button, #gs-multishot-bar [data-msi]', 'gesammelt'], ['.scan-ctrls > button', 'Leiste']];
  var texte = nurKarte ? [['#schritt-ki .gs-s-erg', 'Sekunden']] : [['#scan-tip', 'Tipp'], ['#scan-status', 'Statuszeile']];
  knoepfe.forEach(function (z) { [].forEach.call(document.querySelectorAll(z[0]), function (el) { if (sicht(el)) pruefe(el, z[1], flaeche(el)); }); });
  texte.forEach(function (z) { var el = document.querySelector(z[0]); if (!sicht(el)) return; var pts = zeilen(el); if (pts.length) pruefe(el, z[1], pts); });
  st.remove();
  return teile;
}

// Die fünf Lagen. Jede stellt ihren Zustand selbst her, keine erbt ihn von der vorigen.
const LAGEN = [
  ['Grundzustand', (p) => p.evaluate(() => { gsScanStatusShow('<div class="scan-status-inner"><span>🌿</span><span>Art zentrieren — dann den <b style="color:#69f0ae;">grünen Kreis ↓</b> tippen</span></div>', 0); }),
  ],
  ['langer Statustext', (p) => p.evaluate(() => { gsScanStatusShow('<div class="scan-status-inner"><span>🌿</span><span>Centre l’espèce dans le cadre, puis touche le <b style="color:#69f0ae;">cercle vert ↓</b> pour lancer l’identification</span></div>', 0); }),
  ],
  ['drei Objektive (iPhone)', (p) => p.evaluate(() => { gsKam._setLinsen([{ deviceId: 'a', label: 'Ultraweitwinkel', kurz: 'Weit' }, { deviceId: 'b', label: 'Rück', kurz: 'Haupt' }, { deviceId: 'c', label: 'Tele', kurz: 'Tele' }], 1); gsKam.anzeigen(); }),
  ],
  ['zwei gesammelte Fotos', (p) => p.evaluate((px) => { gsKam._setLinsen([], 0); gsKam.anzeigen(); window._gsMultiShots = [{ b64: px, mt: 'image/jpeg', label: 'Blatt' }, { b64: px, mt: 'image/jpeg', label: 'Blüte' }]; gsRenderMultiShotBar(); }, EIN_FOTO),
  ],
  // Rand der Home-Leiste, mit Reserve: unten 62 px statt 28 (hochkant), 35 px quer
  ['Fotos + Rand der Home-Leiste', (p) => p.evaluate(() => { const st = document.createElement('style'); st.id = '__kc_rand'; st.textContent = '.scan-ctrls{padding-bottom:' + (innerWidth > innerHeight ? 35 : 62) + 'px!important}'; document.head.appendChild(st); }),
  ],
];
const lagenAufraeumen = (p) => p.evaluate(() => { const st = document.getElementById('__kc_rand'); if (st) st.remove(); gsKam._setLinsen([], 0); gsKam.anzeigen(); window._gsMultiShots = []; gsRenderMultiShotBar(); });

// Kontrast der Statuszeile mit nacktem Text, wie ihn acht Stellen direkt
// schreiben. Die Fläche ist halbdurchsichtig und liegt über dem Kamerabild,
// darum wird sie auf Weiss UND auf Schwarz nachgerechnet. Leer und reiner
// Leerraum müssen unsichtbar sein; ein Beobachter setzt die Klasse, darum
// wird erst nach einem Takt gemessen.
function statuszeileMessen() {
  return (async () => {
    var el = document.getElementById('scan-status');
    var rgb = function (s) { var m = String(s).match(/[\d.]+/g) || [0, 0, 0, 1]; return { r: +m[0], g: +m[1], b: +m[2], a: m[3] === undefined ? 1 : +m[3] }; };
    var lum = function (c) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    var misch = function (fg, bg) { return { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) }; };
    var kontrast = function (a, b) { var la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
    var aus = {};
    var proben = [['klartext', 'Keine Verbindung'], ['leer', ''], ['leerraum', '   ']];
    for (var i = 0; i < proben.length; i++) {
      el.classList.remove('fade-out'); el.style.opacity = '1';
      el.textContent = proben[i][1];
      await new Promise(function (r) { setTimeout(r, 60); });
      var cs = getComputedStyle(el), box = el.getBoundingClientRect();
      var schrift = rgb(cs.color), grund = rgb(cs.backgroundColor);
      aus[proben[i][0]] = {
        sichtbar: cs.visibility !== 'hidden' && cs.display !== 'none' && box.width > 0 && box.height > 0,
        aufWeiss: +kontrast(schrift, misch(grund, { r: 255, g: 255, b: 255 })).toFixed(2),
        aufSchwarz: +kontrast(schrift, misch(grund, { r: 0, g: 0, b: 0 })).toFixed(2),
      };
    }
    el.style.opacity = '';
    return aus;
  })();
}

// Zustand der Karte und dessen, was hinter ihr liegt
function karteZustand() {
  var a = document.activeElement, sr = document.getElementById('scan-result');
  var cam = document.getElementById('cam-section'), upl = document.getElementById('upload-section');
  var fokus = !a || a === document.body || a === document.documentElement ? 'nichts'
    : sr.contains(a) ? (a === sr ? 'Karte' : (a.getAttribute('role') === 'heading' ? 'Artname:' + a.textContent.trim() : 'Karte:' + a.tagName.toLowerCase()))
    : cam.contains(a) ? 'Kamera:' + (a.id || a.className || a.tagName) : upl.contains(a) ? 'Upload:' + (a.id || a.tagName) : 'anderswo:' + (a.id || a.tagName);
  return { offen: getComputedStyle(sr).display !== 'none', camInert: cam.hasAttribute('inert'), uplInert: upl.hasAttribute('inert'), fokus: fokus };
}

async function oberflaeche() {
  const b = await chromium.launch({ args: KAMERA_ATTRAPPE });
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, permissions: ['camera'] });
  const p = await ctx.newPage();
  const fehler = [];
  p.on('pageerror', e => fehler.push(e.message.split('\n')[0]));
  await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForFunction(() => typeof DB !== 'undefined' && Array.isArray(DB) && DB.length > 4000, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500);
  // Toasts verdecken die oberen Knöpfe, solange sie stehen. Sie kommen nach der
  // Uhr und gehören nicht zu dem, was hier gemessen wird (wie in contrast_check).
  await p.evaluate(() => {
    document.documentElement.classList.remove('gs-preauth');
    const st = document.createElement('style'); st.textContent = '.gs-toast,#gs-toast-host{display:none!important}'; document.head.appendChild(st);
  });
  const R = { lagen: [], fehler };
  const bereich = () => p.evaluate(() => {
    const c = document.getElementById('cam-section'), w = document.querySelector('.scan-wrap');
    return { display: getComputedStyle(c).display, inline: c.style.display, hoehe: Math.round(w.getBoundingClientRect().height),
      strom: !!(typeof stream !== 'undefined' && stream && stream.getTracks && stream.getTracks().some(t => t.readyState === 'live')),
      camInert: c.hasAttribute('inert'), uplInert: document.getElementById('upload-section').hasAttribute('inert') };
  });
  const oeffne = async (erg) => { await p.evaluate((e) => { const sr = document.getElementById('scan-result'); sr.style.display = 'block'; showScanResult(e); }, erg || KARTE); await p.waitForTimeout(500); };
  const klick = (fn) => p.evaluate(fn);

  // ── A · Der Kamerabereich in jedem Zustand (Start · Strom · ✕ · Nächste) ──
  R.start = await bereich();
  await p.evaluate(() => switchTab('scanner'));
  await p.waitForFunction(() => typeof stream !== 'undefined' && stream && stream.getTracks().some(t => t.readyState === 'live'), null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(1200);   // Eintritts-Animation (.42 s) und das erste Bild
  R.strom = await bereich();

  // ── B · Wer liegt über wem — fünf Bildschirme, fünf Lagen ──
  for (const [w, h, wie] of SCHIRME) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(450);
    const display = await p.evaluate(() => getComputedStyle(document.getElementById('cam-section')).display);
    for (const [lage, her] of LAGEN) {
      await her(p);
      await p.waitForTimeout(160);
      R.lagen.push({ schirm: w + '×' + h + ' (' + wie + ')', quer: w > h && h <= 560, lage, display, teile: await p.evaluate(werLiegtOben, false) });
    }
    // ── D · Das ✕ eines gesammelten Fotos: wie gross ist es SICHTBAR? ──
    if (w === 412 && h === 915) {
      R.kreuz = await p.evaluate(() => {
        const btn = document.querySelector('#gs-multishot-bar [data-msi] button');
        if (!btn) return null;
        const vb = btn.closest('[data-msi]'), r = btn.getBoundingClientRect(), v = vb.getBoundingClientRect(), rand = parseFloat(getComputedStyle(vb).borderTopWidth) || 0;
        // sichtbar ist nur, was im Vorschaubild liegt (overflow:hidden schneidet am Innenrand)
        const bx = Math.min(r.right, v.right - rand) - Math.max(r.left, v.left + rand);
        const by = Math.min(r.bottom, v.bottom - rand) - Math.max(r.top, v.top + rand);
        return { breite: Math.round(Math.max(0, bx) * 10) / 10, hoehe: Math.round(Math.max(0, by) * 10) / 10 };
      });
    }
    await lagenAufraeumen(p);
  }
  await p.setViewportSize({ width: 412, height: 915 });
  await p.waitForTimeout(450);

  // ── C · Die Statuszeile, hell und dunkel ──
  R.status = { hell: await p.evaluate(statuszeileMessen) };
  await p.evaluate(() => document.body.classList.add('dark'));
  R.status.dunkel = await p.evaluate(statuszeileMessen);
  await p.evaluate(() => document.body.classList.remove('dark'));

  // ── A (weiter) · der Zweig bei laufendem Strom, der früher 'block' setzte ──
  await p.evaluate(() => initScanner());
  await p.waitForTimeout(700);
  R.zweiterAufruf = await bereich();

  // ── F · Die Karte geht auf: wohin der Fokus, was dahinter erreichbar ──
  await p.evaluate(() => document.getElementById('shutter-btn').focus());
  await oeffne();
  R.offen = await p.evaluate(karteZustand);
  R.bereichOffen = await bereich();
  const gang = {};
  for (let i = 0; i < 40; i++) {
    await p.keyboard.press('Tab');
    const f = (await p.evaluate(karteZustand)).fokus.split(':')[0];
    gang[f] = (gang[f] || 0) + 1;
  }
  R.tabGang = gang;

  // ── G · Jeder Weg zu: die Kamera ist wieder bedienbar ──
  // Vor jedem Schliessen steht der Fokus in der Karte, auf dem Artnamen oder der
  // Karte selbst (Warten, ohne KI). Geht sie zu, soll er nicht im Nichts stehen.
  R.zu = {};
  const zu = async (name, schliessen, aufmachen) => {
    if (aufmachen) await aufmachen(); else await oeffne();
    await p.evaluate(() => { const h = document.querySelector('#scan-result [role="heading"]') || document.getElementById('scan-result'); try { h.focus(); } catch (_) {} });
    const vorher = await p.evaluate(karteZustand);
    await schliessen();
    await p.waitForTimeout(450);
    R.zu[name] = { vorher, nachher: await p.evaluate(karteZustand) };
  };
  await zu('✕', () => klick(() => document.querySelector('#scan-result .sr2-zurueck-x').click()));
  R.nachX = await bereich();
  await zu('Nächste Aufnahme', () => klick(() => [...document.querySelectorAll('#scan-result button')].find(x => /Nächste Aufnahme/.test(x.textContent)).click()));
  R.naechste = await bereich();
  await zu('Hauptmenü', async () => { await klick(() => document.querySelector('#scan-result .sr2-zurueck-btn').click()); await p.waitForTimeout(200); await klick(() => { try { closeMainMenu(); } catch (_) {} }); });
  await zu('Zweites Foto', () => klick(() => { window._gsLastScanB64 = window._gsLastScanB64 || '/9j/'; gsAddPhotoForRescan(); window._gsRescanMode = false; }));
  await zu('Schlüssel nachgeladen', () => klick(async () => {
    const a = window._gsRetryLastScan, g = window.gsPullGlobalApiKey;
    window._gsRetryLastScan = undefined; window.gsPullGlobalApiKey = async () => {};
    try { await _gsRetryAfterKeyPull(); } finally { window._gsRetryLastScan = a; window.gsPullGlobalApiKey = g; }
  }));
  // die Karte „KI gerade nicht erreichbar“ mit ihrem eigenen Schliessen-Knopf
  await zu('ohne KI · Schliessen', () => klick(() => {
    const k = [...document.querySelectorAll('#scan-result button')].find(x => /style\.display='none'/.test(x.getAttribute('onclick') || ''));
    if (!k) throw new Error('kein Schliessen-Knopf auf der Karte ohne KI');
    k.click();
  }), async () => {
    await klick(async () => {
      const ki = window.gsKiVerfuegbar, pull = window.gsPullGlobalApiKey;
      window.gsKiVerfuegbar = () => false; window.gsPullGlobalApiKey = async () => {};
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; c.getContext('2d').fillRect(0, 0, 64, 64);
      try { await analyzeImage(c.toDataURL('image/jpeg', 0.9).split(',')[1], 'image/jpeg', '', null, { trotzdem: true }); }
      finally { window.gsKiVerfuegbar = ki; window.gsPullGlobalApiKey = pull; }
    });
    await p.waitForTimeout(300);
  });

  // ── E · Die Wartefläche bei 320×640 und 320×568: Abbrechen und Sekunden frei und bedienbar ──
  // Der Abbrechen-Knopf klebt unten (sticky). Ist die Wartefläche höher als die Karte, deckt er
  // die letzten Schritte ab — auf v33.112 bei 320×640 den Sekundenzähler der KI.
  // Gestellt wie in scan_check AB1: die KI antwortet nie.
  await p.setViewportSize({ width: 320, height: 640 });
  await p.waitForTimeout(400);
  await zu('Abbrechen (Wartefläche)', () => klick(() => gsScanAbbrechen()), async () => {
    await klick(() => {
      window.getApiConfig = () => ({ key: 'k' }); window.stopCamera = () => {}; window.initScanner = () => {};
      window.gsAddToScanHistory = () => {}; window.gsScanPersistToCloud = () => Promise.resolve(true); window.gsQueueOffline = async () => {};
      window.callVisionAI = () => new Promise(() => {});
      const c = document.createElement('canvas'); c.width = 160; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#4a3b2a'; g.fillRect(0, 0, 160, 160);
      window.__kcLauf = analyzeImage(c.toDataURL('image/jpeg', 0.9).split(',')[1], 'image/jpeg', '', null, { trotzdem: true });
    });
    await p.waitForFunction(() => { const s = document.getElementById('schritt-ki'); return s && s.className === 'laeuft'; }, null, { timeout: 10000 }).catch(() => {});
    await p.waitForTimeout(1200);   // der Zähler steht auf mindestens 1 s
    R.warte = {
      teile: await p.evaluate(werLiegtOben, true),
      knopf: await p.evaluate(() => {
        const k = document.querySelector('#scan-result .gs-scan-abbruch'), z = document.querySelector('#schritt-ki .gs-s-erg');
        if (!k) return null;
        k.focus();
        return { traege: !!k.closest('[inert]'), fokus: document.activeElement === k, zaehler: z ? z.textContent.trim() : null,
          camInert: document.getElementById('cam-section').hasAttribute('inert') };
      }),
    };
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(400);
    R.warte.teile568 = await p.evaluate(werLiegtOben, true);
  });
  await p.setViewportSize({ width: 412, height: 915 });
  await p.waitForTimeout(400);

  // Tabwechsel hin und zurück: die Karte bleibt offen (wie bisher), also bleibt
  // die Kamera dahinter inert, bis die Karte zugeht.
  await oeffne();
  await p.evaluate(() => switchTab('home'));
  await p.waitForTimeout(500);
  await p.evaluate(() => switchTab('scanner'));
  await p.waitForTimeout(800);
  R.tabwechsel = await p.evaluate(karteZustand);
  await klick(() => document.querySelector('#scan-result .sr2-zurueck-x').click());
  await p.waitForTimeout(450);
  R.tabwechselZu = await p.evaluate(karteZustand);
  // schnelles Auf und Zu in EINEM Takt
  R.schnell = await p.evaluate(async () => {
    const sr = document.getElementById('scan-result'), cam = document.getElementById('cam-section'), aus = {};
    const takt = () => new Promise(r => setTimeout(r, 30));
    sr.style.display = 'block'; sr.style.display = 'none'; await takt(); aus.aufZu = cam.hasAttribute('inert');
    sr.style.display = 'block'; sr.style.display = 'none'; sr.style.display = 'block'; await takt(); aus.aufZuAuf = cam.hasAttribute('inert');
    sr.style.display = 'none'; await takt(); aus.zu = cam.hasAttribute('inert');
    return aus;
  });
  // Abmelden zuletzt — es räumt vieles ab
  await oeffne();
  await p.evaluate(() => { try { gsOnLogout(); } catch (_) {} });
  await p.waitForTimeout(500);
  R.abmelden = await p.evaluate(karteZustand);
  await b.close();
  return R;
}

(async () => {
  console.log('=== kamera_check — stimmt, was der Scanner über seine Kamera behauptet?');
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage();
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message.split('\n')[0]));
  await page.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await page.addInitScript(SEED);
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(3500);

  const r = await page.evaluate(async () => {
    const aus = {};
    // Den Zustand WIRKLICH herstellen — sonst prüft der Lauf etwas anderes,
    // als er behauptet (die Lehre aus v32.13 und v32.22, hier zum dritten Mal):
    //  · Ohne offenen Scanner-Tab hat `.scan-wrap` keine Grösse; `_gsKamMasse`
    //    fällt dann korrekt auf das Fenster zurück — und beide Messungen
    //    liefern denselben Wert, der Fall wäre grün ohne etwas zu zeigen.
    //  · `video.srcObject = …` WIRFT bei einer Attrappe, weil sie kein echter
    //    MediaStream ist. Der Linsenwechsel schlug daran fehl, nicht am Code.
    document.documentElement.classList.remove('gs-preauth');
    try { if (typeof switchTab === 'function') switchTab('scanner'); } catch (_) {}
    const camSec = document.getElementById('cam-section');
    if (camSec) camSec.style.display = 'flex';
    await new Promise(r2 => setTimeout(r2, 300));
    const vEl = document.getElementById('video');
    if (vEl) {
      try {
        Object.defineProperty(vEl, 'srcObject', { configurable: true, get(){ return null; }, set(){} });
        vEl.play = () => Promise.resolve();
      } catch (_) {}
    }

    // ── Eine Kamera-Attrappe, die sich wie eine echte verhält ────────────
    function machTrack(caps, start) {
      let jetzt = start;
      let abgelehnt = false;
      return {
        readyState: 'live',
        _abweisen(v) { abgelehnt = v; },
        getCapabilities: () => JSON.parse(JSON.stringify(caps)),
        getSettings: () => ({ zoom: jetzt, deviceId: caps._id || 'd0' }),
        applyConstraints: async (c) => {
          if (abgelehnt) throw new Error('OverconstrainedError');
          const z = c && c.advanced && c.advanced[0] && c.advanced[0].zoom;
          if (typeof z === 'number') jetzt = z;
        },
        stop() {},
      };
    }
    function machStream(track) {
      return { getVideoTracks: () => [track], getTracks: () => [track] };
    }
    // `stream` ist ein `var` im Skript-Bereich — ohne `window.` zuweisen,
    // sonst legt man eine zweite, unbenutzte Eigenschaft an (Lehre aus v32.24).
    const setzeStream = (t) => { stream = machStream(t); };

    // ── 1 · Verlangt die App der Kamera etwas Schmales ab? ───────────────
    //
    // v32.29 tat genau das — und schnitt damit den SENSOR zu (31 % Restwinkel
    // bei 16:9). Eine Kamera kann ihren Bildwinkel nicht vergrössern; jedes
    // vorgegebene Seitenverhältnis ist ein Zuschnitt-Auftrag. Diese Frage
    // hält das fest, damit es niemand zurückbaut.
    const m = _gsKamMasse();
    aus.masse = {
      hatAspect: Object.prototype.hasOwnProperty.call(m, 'aspectRatio'),
      w: m.width && m.width.ideal, h: m.height && m.height.ideal,
      exact: JSON.stringify(m).indexOf('exact') >= 0,
    };

    // ── 1b · Beschneidet die Vorschau? ──────────────────────────────────
    const vid = document.getElementById('video');
    aus.anzeige = vid ? getComputedStyle(vid).objectFit : '(kein Video-Element)';

    // ── 1c · Ist das Bild so gross wie möglich UND nie beschnitten? ─────
    //
    // Die Frage hiess bis v32.33 „nimmt der Rahmen das Format des Bildes an?"
    // und mass eine CSS-Variable, die die App aus `videoWidth/videoHeight`
    // schrieb. Die Variable gibt es nicht mehr: `object-fit: contain` in einem
    // bildschirmfüllenden Kasten leistet dasselbe ohne bewegliche Teile.
    //
    // Gemessen wird deshalb, was WIRKLICH zählt — und zwar gerechnet, nicht
    // aus einer Eigenschaft abgelesen: für drei Seitenverhältnisse (quer,
    // hochkant, sehr breit) muss das dargestellte Bild
    //   a) VOLLSTÄNDIG in den Kasten passen  (sonst ist es beschnitten)
    //   b) mindestens eine Kante BERÜHREN    (sonst ist es kleiner als nötig)
    // Beides zusammen ist genau „ganz und so gross wie möglich".
    //
    // Warum drei und nicht eines: mit einem einzigen Verhältnis wäre ein fest
    // verdrahteter Wert nicht von einem rechnenden zu unterscheiden.
    const camSec2 = document.getElementById('cam-section');
    if (camSec2) camSec2.style.setProperty('display', 'flex', 'important');
    const wrap2 = document.querySelector('.scan-wrap');
    const vid2 = document.getElementById('video');
    const fit = getComputedStyle(vid2).objectFit;
    const rw2 = wrap2.getBoundingClientRect();
    const rv2 = vid2.getBoundingClientRect();
    const rechne = (w, h) => {
      // Was der Browser bei diesem `object-fit` mit einem w×h-Bild macht.
      const sx = rv2.width / w, sy = rv2.height / h;
      const sk = (fit === 'cover') ? Math.max(sx, sy)
               : (fit === 'contain') ? Math.min(sx, sy) : null;
      if (sk === null) return { fit, ganz: false, gross: false };
      const bw = w * sk, bh = h * sk;
      return {
        bild: [Math.round(bw), Math.round(bh)],
        ganz:  bw <= rv2.width + 1 && bh <= rv2.height + 1,
        gross: Math.abs(bw - rv2.width) < 1 || Math.abs(bh - rv2.height) < 1,
      };
    };
    aus.bild = {
      kasten: [Math.round(rv2.width), Math.round(rv2.height)],
      rahmen: [Math.round(rw2.width), Math.round(rw2.height)],
      fuellt: Math.abs(rv2.width - rw2.width) < 1 && Math.abs(rv2.height - rw2.height) < 1,
      quer:     rechne(4, 3),
      hochkant: rechne(3, 4),
      breit:    rechne(16, 9),
    };

    // ── 1d · Bleibt unten eine tote Fläche? ─────────────────────────────
    //
    // v32.31 hat den RAHMEN aufs Bildformat geschrumpft. Die Bedienelemente
    // hängen aber mit `position:absolute; bottom:0` an ihm — sie rutschten
    // also mit nach oben, und darunter blieb ein Viertel des Bildschirms
    // schwarz und leer. Auf einer Aufnahme von Fernandos Telefon sofort zu
    // sehen, in keinem Prüfstand.
    //
    // **Ein Rahmen, an dem etwas anderes hängt, darf sich nicht nach seinem
    // Inhalt richten.**
    //
    // Der BEZUG ist die Stelle, an der ich mich dreimal vertan habe:
    //  · Rahmen gegen Abschnitt — beide schrumpfen gemeinsam, immer erfüllt.
    //  · Knöpfe gegen die Tab-Leiste — die ist auf dem Scanner ausgeblendet
    //    (`body.gs-scanner-active .tabs{display:none}`), ihr Rechteck ist
    //    0×0, und die Frage rechnete mit lauter Nullen: grün ohne Aussage.
    //  · Knöpfe gegen den Bildschirm, SOLANGE der Ausweich-Block
    //    „Foto hochladen" sichtbar ist — der erscheint nur, wenn die Kamera
    //    NICHT läuft, und verschiebt alles darunter.
    //  · Knöpfe gegen `#screen-scanner` — der Kasten ist genau dann richtig,
    //    wenn der Fehler NICHT da ist: mit dem v32.31-Zustand schrumpft er
    //    selbst auf 389 px mit, und die gemeldete Lücke wäre 80 statt 470 px.
    //    Ein Bezug, der mit dem Fehler mitwandert, verharmlost ihn.
    // Richtig ist der einzige Kasten, der nie mitwandert: `#app` ist
    // `position:fixed` über den ganzen Bildschirm. Seine Unterkante IST die
    // Unterkante des Geräts.
    const upl = document.getElementById('upload-section');
    if (upl) upl.style.display = 'none';
    // Die Eintritts-Animation (`.screen.active > *`, .42s, `both`) startet in
    // dem Moment, in dem der Abschnitt sichtbar wird, und beginnt bei
    // `translateY(12px)`. Wer sofort misst, misst einen KEYFRAME und liest
    // 16 px Versatz, die es eine halbe Sekunde später nicht mehr gibt.
    await new Promise(r3 => setTimeout(r3, 700));
    const app = document.getElementById('app');
    const rcS = app ? app.getBoundingClientRect()
                    : { bottom: window.innerHeight, height: window.innerHeight, top: 0 };
    const rcC = document.getElementById('cam-section').getBoundingClientRect();
    const rcB = document.querySelector('.scan-ctrls').getBoundingClientRect();
    aus.flaeche = {
      luecke: Math.round(rcS.bottom - rcB.bottom),
      schirm: Math.round(rcS.height),
      belegt: Math.round(rcB.bottom - rcC.top),
    };

    // ── 2/3 · Spanne vom Gerät, weitester Punkt erreichbar ───────────────
    const t1 = machTrack({ zoom: { min: 0.5, max: 8, step: 0.1 }, _id: 'weit' }, 1);
    setzeStream(t1);
    aus.spanne = gsKam.spanne();
    await gsResetZoom();
    aus.nachReset = t1.getSettings().zoom;

    // ── 4/5 · Am Anschlag bleibt die Kamera (v33.125) ─────────────────────
    //
    // Bis v33.99 sprang die App am Ende der Zoom-Spanne auf das nächste
    // Objektiv. Auf Android sind die weiteren Kennungen oft Hilfskameras ohne
    // Zoom — danach stand „Linse 4" in der Pille und daneben die Leiste.
    // Jetzt: mit steuerbarem Zoom KEIN Sprung, dafür ein Satz.
    const linsen = [
      { deviceId: 'weit',  label: 'Ultraweitwinkel-Kamera', kurz: 'Weit' },
      { deviceId: 'haupt', label: 'Rückkamera',             kurz: 'Haupt' },
      { deviceId: 'tele',  label: 'Teleobjektiv-Kamera',    kurz: 'Tele' },
    ];
    const gewechselt = [];
    gsKam._setLinsen(linsen, 0);
    // Den Linsenwechsel abfangen: echtes getUserMedia gibt es hier nicht.
    navigator.mediaDevices.getUserMedia = async (c) => {
      const id = c && c.video && c.video.deviceId && c.video.deviceId.exact;
      gewechselt.push(id);
      const neu = machTrack({ zoom: { min: 1, max: 4, step: 0.1 }, _id: id }, 1);
      const st = machStream(neu);
      // Die App setzt `stream` selbst — hier nur zurückgeben.
      return st;
    };
    let gesagtA = [];
    const echtA = window.showProfileToast;
    window.showProfileToast = (mm) => { gesagtA.push(typeof mm === 'string' ? mm : ((mm && (mm.title || mm.body)) || 'Meldung')); };
    // Auf das obere Ende stellen, dann einen Schritt weiter.
    await gsKam.setzen(8);
    await gsKam.schritt(+1);
    aus.nachOben = { idx: gsKam._idx(), wechsel: gewechselt.length, zoom: gsKam.wert(), gesagt: gesagtA.slice() };
    // Und am unteren Ende.
    gsKam._setLinsen(linsen, 1);
    await gsKam.setzen(gsKam.spanne().min);
    gesagtA = [];
    await gsKam.schritt(-1);
    aus.nachUnten = { idx: gsKam._idx(), wechsel: gewechselt.length, gesagt: gesagtA.slice() };
    window.showProfileToast = echtA;

    // ── 6 · Ohne Zoom-Fähigkeit sind die Linsen die Stufen (iOS) ─────────
    const ohne = machTrack({ _id: 'haupt' }, 1);   // keine zoom-Fähigkeit
    setzeStream(ohne);
    gsKam._setLinsen(linsen, 1);
    aus.ohneZoomSpanne = gsKam.spanne();
    const vorher = gewechselt.length;
    await gsKam.schritt(+1);
    aus.ohneZoomWechsel = { neu: gewechselt.length > vorher, idx: gsKam._idx() };

    // ── 7 · Die Anzeige nennt nur Bestätigtes ────────────────────────────
    const t2 = machTrack({ zoom: { min: 1, max: 5, step: 0.1 }, _id: 'haupt' }, 2);
    setzeStream(t2);
    gsKam._setLinsen(linsen, 1);
    gsKam.anzeigen();
    const vorAnzeige = (document.getElementById('gs-zoom-label') || {}).textContent;
    t2._abweisen(true);
    const abgelehnt = await gsKam.setzen(4.5);
    aus.abgelehnt = {
      gemeldet: abgelehnt && abgelehnt.ok,
      anzeigeGleich: ((document.getElementById('gs-zoom-label') || {}).textContent === vorAnzeige),
      anzeige: vorAnzeige,
    };
    t2._abweisen(false);

    // ── 8 · Keine Linse mehr da → sagt es, statt still zu bleiben ────────
    let gesagt = null;
    const echt = window.showProfileToast;
    window.showProfileToast = (mm) => { gesagt = typeof mm === 'string' ? mm : ((mm && (mm.title || mm.body)) || 'Meldung'); };
    gsKam._setLinsen(linsen, 2);
    const t3 = machTrack({ zoom: { min: 1, max: 4, step: 0.1 }, _id: 'tele' }, 4);
    setzeStream(t3);
    await gsKam.schritt(+1);
    window.showProfileToast = echt;
    aus.amEnde = gesagt;

    // ── K1 · EIN Bedienelement (v33.125) ─────────────────────────────────
    // Fernandos Bildschirm: Leiste „Linse 1 · 2 · 3 · 4" UND Pille „Linse 4".
    // Gemessen wird, was SICHTBAR ist, in vier Lagen.
    const sichtbar = (el) => !!el && getComputedStyle(el).display !== 'none';
    const pilleEl = document.querySelector('#cam-section .scan-zoom');
    const leisteEl = document.getElementById('gs-linsen');
    const lage = () => ({ pille: sichtbar(pilleEl), leiste: sichtbar(leisteEl) && leisteEl.children.length > 0 });
    aus.eins = {};
    setzeStream(machTrack({ zoom: { min: 1, max: 5, step: 0.1 }, _id: 'haupt' }, 1));
    gsKam._setLinsen(linsen, 1); window._gsCamFacing = 'environment'; gsKam.anzeigen();
    aus.eins.zoom = lage();
    setzeStream(machTrack({ _id: 'haupt' }, 1));
    gsKam.anzeigen();
    aus.eins.ohneZoom = lage();
    window._gsCamFacing = 'user'; gsKam.anzeigen();
    aus.eins.front = lage();
    window._gsCamFacing = 'environment';
    // Fähigkeiten kommen SPÄT (Chrome fragt die Kamera erst nach): die ersten
    // fünf Abfragen ohne zoom, danach mit. Am Ende muss die Pille stehen —
    // und in der Wartezeit darf die Leiste nicht aufblitzen.
    let abfragen = 0;
    const spaet = machTrack({ zoom: { min: 1, max: 6, step: 0.1 }, _id: 'haupt' }, 1);
    const capsEcht = spaet.getCapabilities;
    spaet.getCapabilities = () => (++abfragen <= 5 ? {} : capsEcht());
    setzeStream(spaet);
    // Gegenprobe gegen v33.99: dort gab es kein bereit() — die Anzeige lief EINMAL.
    const pr = (typeof gsKam.bereit === 'function') ? gsKam.bereit() : (gsKam.anzeigen(), Promise.resolve());
    aus.eins.waehrend = lage();
    await pr;
    aus.eins.spaet = lage();
    aus.eins.spaetArt = (typeof gsKam.art === 'function') ? gsKam.art() : '(keine Regel)';

    // ── K2 · Linsenwechsel: erst die alte zu, dann die neue auf (v33.125) ──
    // Viele Android-Telefone öffnen nur EINE Rückkamera zur selben Zeit. Der
    // alte Ablauf öffnete die neue, während die alte lief.
    const altT = machTrack({ _id: 'haupt' }, 1);
    let altGestoppt = false;
    altT.stop = () => { altGestoppt = true; altT.readyState = 'ended'; };
    setzeStream(altT);
    gsKam._setLinsen(linsen, 1);
    let beimAufruf = null;
    navigator.mediaDevices.getUserMedia = async (c) => {
      beimAufruf = altGestoppt;
      const id = c && c.video && c.video.deviceId && c.video.deviceId.exact;
      return machStream(machTrack({ _id: id }, 1));
    };
    const okW = await gsKam.linse(2);
    aus.reihenfolge = { altZuVorNeu: beimAufruf, ok: okW, idx: gsKam._idx() };

    // ── K3 · Scheitert das Öffnen, kommt die vorige zurück und es wird gesagt
    const nochT = machTrack({ _id: 'tele' }, 1);
    setzeStream(nochT);
    gsKam._setLinsen(linsen, 2);
    const versucht = [];
    navigator.mediaDevices.getUserMedia = async (c) => {
      const id = c && c.video && c.video.deviceId && c.video.deviceId.exact;
      versucht.push(id);
      if (id === 'weit') { const e = new Error('Could not start video source'); e.name = 'NotReadableError'; throw e; }
      return machStream(machTrack({ _id: id }, 1));
    };
    let gesagtB = null;
    const echtB = window.showProfileToast;
    window.showProfileToast = (mm) => { gesagtB = typeof mm === 'string' ? mm : ((mm && (mm.title || mm.body)) || 'Meldung'); };
    const okF = await gsKam.linse(0);
    window.showProfileToast = echtB;
    let laeuft = null; try { laeuft = stream.getVideoTracks()[0].getSettings().deviceId; } catch (_) {}
    aus.scheitern = { ok: okF, versucht, laeuft, idx: gsKam._idx(), gesagt: gesagtB };

    // ── 9 · Die Namen kommen aus der Beschriftung, nicht aus Erfindung ───
    aus.namen = {
      weit:  gsKam.kurz('Ultraweitwinkel-Kamera', 0, 3),
      tele:  gsKam.kurz('Teleobjektiv-Kamera', 2, 3),
      leer:  gsKam.kurz('', 1, 3),
      einzeln: gsKam.kurz('', 0, 1),
    };
    return aus;
  });

  await b.close();

  const M = r.masse;
  const frei = M && !M.hatAspect && !M.exact;
  melde('Die App verlangt der Kamera KEIN Seitenverhältnis ab', frei,
    frei ? 'nur ein Auflösungswunsch ' + M.w + '×' + M.h + ' (4:3, nativ), kein aspectRatio, kein exact'
      : 'angefordert wird ' + JSON.stringify(M) + ' — ein vorgegebenes Seitenverhältnis ist ein '
        + 'Zuschnitt-Auftrag an den Sensor und nimmt Bildwinkel WEG (v32.29-Fehler)');

  const B = r.bild;
  const ganzUndGross = B && B.fuellt
    && B.quer.ganz && B.quer.gross
    && B.hochkant.ganz && B.hochkant.gross
    && B.breit.ganz && B.breit.gross;
  melde('Das Bild ist ganz zu sehen und so gross wie der Bildschirm es zulässt', ganzUndGross,
    ganzUndGross ? 'Rahmen ' + B.rahmen.join('×') + ' voll genutzt · quer ' + B.quer.bild.join('×')
      + ' · hochkant ' + B.hochkant.bild.join('×') + ' · breit ' + B.breit.bild.join('×')
      + ' — jedes passt ganz hinein und berührt eine Kante'
      : JSON.stringify(B) + ' — „ganz" heisst: nichts ragt über den Kasten hinaus (sonst beschnitten). '
        + '„So gross wie möglich" heisst: mindestens eine Kante wird berührt (sonst kleiner als nötig)');

  const F = r.flaeche;
  const kein_loch = F && Math.abs(F.luecke) <= 4;
  melde('Unter den Bedienelementen bleibt keine tote Fläche', kein_loch,
    kein_loch ? 'Kamerabereich ' + F.belegt + ' px hoch, Knöpfe an der Unterkante des '
      + F.schirm + '-px-Bildschirms'
      : F.luecke + ' px leer unter den Knöpfen (belegt ' + F.belegt + ' von '
        + F.schirm + ' px) — ein Rahmen, an dem etwas hängt, darf sich nicht '
        + 'nach seinem Inhalt richten (v32.31-Fehler)');

  const ganz = r.anzeige === 'contain';
  melde('Die Vorschau zeigt das ganze Bild, statt es zu beschneiden', ganz,
    ganz ? 'object-fit: contain — dunkle Ränder statt fehlendem Bildwinkel'
      : 'object-fit: ' + r.anzeige + ' — „cover" füllt den Rahmen, indem es beschneidet (auf einem '
        + 'hochkanten Telefon 69 % des Bildwinkels)');

  const sp = r.spanne;
  const spOk = sp && sp.min === 0.5 && sp.max === 8;
  melde('Die Zoom-Spanne kommt vom Gerät, nicht aus einer Annahme', spOk,
    spOk ? 'min 0.5 · max 8 · step ' + sp.step : 'gemeldet: ' + JSON.stringify(sp) + ' (erwartet min 0.5 / max 8)');

  const weit = r.nachReset === 0.5;
  melde('Der weiteste Punkt der Linse ist erreichbar', weit,
    weit ? 'gsResetZoom() stellt 0.5×, nicht 1.0×'
      : 'gsResetZoom() landet bei ' + r.nachReset + ' — genau die alte Klemme, die den Weitwinkel unerreichbar machte');

  const oben = r.nachOben.idx === 0 && r.nachOben.wechsel === 0 && r.nachOben.zoom === 8
    && r.nachOben.gesagt.some(x => /nicht/.test(x));
  melde('Am oberen Anschlag bleibt die Kamera und sagt es (kein Sprung auf ein Hilfsobjektiv)', oben,
    oben ? 'Zoom bleibt 8×, kein neuer Stream, „' + r.nachOben.gesagt[0] + '"'
      : 'nach dem Schritt: ' + JSON.stringify(r.nachOben) + ' — ein Sprung auf ein anderes Objektiv '
        + 'war auf Android der Weg zu „Linse 4" ohne Zoom (v33.125)');

  const unten = r.nachUnten.idx === 1 && r.nachUnten.wechsel === 0 && r.nachUnten.gesagt.some(x => /nicht/.test(x));
  melde('Am unteren Anschlag bleibt die Kamera und sagt es', unten,
    unten ? 'kein neuer Stream, „' + r.nachUnten.gesagt[0] + '"' : JSON.stringify(r.nachUnten));

  const E = r.eins;
  const einsOk = E.zoom.pille && !E.zoom.leiste
    && !E.ohneZoom.pille && E.ohneZoom.leiste
    && !E.front.pille && !E.front.leiste
    && !E.waehrend.pille && !E.waehrend.leiste
    && E.spaet.pille && !E.spaet.leiste && E.spaetArt === 'zoom';
  melde('Zoom hat EIN Bedienelement: Pille mit Zoom, Leiste nur ohne — nie beides, auch wenn die Fähigkeiten spät kommen', einsOk,
    einsOk ? 'mit Zoom Pille · ohne Zoom Leiste · Frontkamera keins · während des Wartens keins · spät gemeldeter Zoom → Pille'
      : JSON.stringify(E));

  const R = r.reihenfolge;
  const rfOk = R.altZuVorNeu === true && R.ok === true && R.idx === 2;
  melde('Linsenwechsel: die alte Kamera ist zu, BEVOR die neue geöffnet wird', rfOk,
    rfOk ? 'beim Aufruf von getUserMedia war der alte Track schon gestoppt'
      : JSON.stringify(R) + ' — Telefone, die nur eine Rückkamera zugleich öffnen, lehnen sonst ab, und es passiert nichts');

  const S = r.scheitern;
  const sOk = S.ok === false && S.versucht.join(',') === 'weit,tele' && S.laeuft === 'tele' && S.idx === 2
    && !!(S.gesagt && /nicht/.test(S.gesagt));
  melde('Lässt sich ein Objektiv nicht öffnen, läuft das vorige wieder und die App sagt es', sOk,
    sOk ? 'versucht weit → abgelehnt → tele wieder offen, „' + S.gesagt + '"' : JSON.stringify(S));

  const ios = r.ohneZoomSpanne === null && r.ohneZoomWechsel.neu && r.ohneZoomWechsel.idx === 2;
  melde('Ohne Zoom-Fähigkeit sind die Linsen die Stufen (iOS)', ios,
    ios ? 'keine Spanne gemeldet → + wechselt auf Linse 3'
      : 'Spanne: ' + JSON.stringify(r.ohneZoomSpanne) + ', Wechsel: ' + JSON.stringify(r.ohneZoomWechsel));

  const ehrlich = r.abgelehnt.gemeldet === false && r.abgelehnt.anzeigeGleich;
  melde('Lehnt die Kamera ab, ändert sich die Anzeige nicht', ehrlich,
    ehrlich ? 'Anzeige bleibt bei „' + r.abgelehnt.anzeige + '"'
      : 'gemeldet ok=' + r.abgelehnt.gemeldet + ', Anzeige unverändert=' + r.abgelehnt.anzeigeGleich);

  const sagt = !!(r.amEnde && /nicht|keine|weiter/i.test(r.amEnde));
  melde('Ist keine Linse mehr da, sagt die App das', sagt,
    sagt ? '„' + r.amEnde + '"' : 'es passiert nichts und niemand erfährt warum (' + r.amEnde + ')');

  const n = r.namen;
  const namenOk = n.weit === 'Weit' && n.tele === 'Tele' && n.leer === 'Linse 2' && n.einzeln === 'Kamera';
  melde('Die Objektiv-Namen kommen aus der Beschriftung, sonst eine Nummer', namenOk,
    namenOk ? 'Weit · Tele · ohne Beschriftung „Linse 2" · einzelne „Kamera"' : JSON.stringify(n));


  // ═══ Teil 2 · die Oberfläche um das Bild (v33.113) ═══
  console.log('  --- Teil 2 · die Oberfläche um das Bild (Kamera-Attrappe des Browsers, nichts selbst gesetzt)');
  let R2 = null;
  try { R2 = await oberflaeche(); }
  catch (e) { melde('Teil 2 läuft durch', false, 'Ausnahme: ' + e.message.split('\n')[0]); }
  if (R2) {
    R2.fehler.forEach(f => fehler.push('Teil 2: ' + f));

    // A · Kamerabereich: flex in jedem Zustand, der Bildrahmen behält seine Höhe
    const gleichHoch = (x) => x && Math.abs(x.hoehe - R2.strom.hoehe) <= 2;
    const zustaende = { Start: R2.start, Strom: R2.strom, 'zweiter Aufruf': R2.zweiterAufruf, 'Karte offen': R2.bereichOffen, 'nach ✕': R2.nachX, 'nach „Nächste Aufnahme“': R2.naechste };
    const nichtFlex = Object.keys(zustaende).filter(k => !zustaende[k] || zustaende[k].display !== 'flex')
      .concat(R2.lagen.filter(l => l.display !== 'flex').map(l => l.schirm));
    const bereichOk = R2.strom.strom && R2.strom.hoehe > 600 && !nichtFlex.length && R2.zweiterAufruf.inline === ''
      && gleichHoch(R2.zweiterAufruf) && gleichHoch(R2.nachX) && gleichHoch(R2.naechste);
    melde('Der Kamerabereich bleibt ein Flex-Kasten und behält seine Höhe (Start, Strom, zweiter Aufruf, Karte, ✕, Nächste Aufnahme)', bereichOk,
      bereichOk ? 'flex in allen sechs Zuständen und auf allen Bildschirmen · Bildrahmen ' + R2.strom.hoehe + ' px, nach dem zweiten Aufruf '
          + R2.zweiterAufruf.hoehe + ', nach ✕ ' + R2.nachX.hoehe + ', nach „Nächste Aufnahme“ ' + R2.naechste.hoehe
        : !R2.strom.strom ? 'die Kamera-Attrappe lief nicht an — dann misst Teil 2 nicht, was er behauptet'
        : 'nicht flex: ' + (nichtFlex.join(', ') || '–') + ' · Bildrahmen Strom ' + R2.strom.hoehe + ' px, zweiter Aufruf ' + R2.zweiterAufruf.hoehe
          + ' (inline „' + R2.zweiterAufruf.inline + '“), nach ✕ ' + R2.nachX.hoehe + ' (' + R2.nachX.display + '), Nächste ' + R2.naechste.hoehe);

    // B · wer liegt über wem
    const verdeckt = [], fehlt = [];
    let teile = 0;
    R2.lagen.forEach(l => {
      const arten = {};
      l.teile.forEach(t => {
        teile++;
        arten[t.art] = (arten[t.art] || 0) + 1;
        if (t.frei < t.n) verdeckt.push(l.schirm + ' · ' + l.lage + ': ' + t.art + ' „' + t.was + '“ ' + t.frei + '/' + t.n + ' frei, darüber ' + Object.keys(t.von).join(', '));
      });
      // Ein Teil, das gar nicht gemessen wurde, wäre sonst still „frei“. Ausnahme mit Absicht:
      // quer und niedrig macht der Tipp gesammelten Fotos Platz (eine Zeile mehr in der Spalte).
      (l.quer && /Fotos/.test(l.lage) ? ['oben', 'Leiste', 'Statuszeile'] : ['oben', 'Leiste', 'Tipp', 'Statuszeile']).forEach(a => { if (!arten[a]) fehlt.push(l.schirm + ' · ' + l.lage + ': ' + a); });
      if (/Objektive/.test(l.lage) && (arten.Objektiv || 0) < 3) fehlt.push(l.schirm + ' · ' + l.lage + ': nur ' + (arten.Objektiv || 0) + ' Objektive');
      if (/Fotos/.test(l.lage) && (arten.gesammelt || 0) < 2) fehlt.push(l.schirm + ' · ' + l.lage + ': gesammelte Fotos fehlen');
    });
    melde('Kein Knopf und kein Hinweis liegt unter einem anderen (' + SCHIRME.length + ' Bildschirme × ' + LAGEN.length + ' Lagen)', !verdeckt.length && !fehlt.length,
      !verdeckt.length && !fehlt.length ? R2.lagen.length + ' Lagen, ' + teile + ' Teile, an jedem Punkt obenauf'
        : (verdeckt.length ? verdeckt.length + ' verdeckt: ' + verdeckt.slice(0, 4).join(' | ') : '') + (fehlt.length ? ' · nicht gemessen: ' + fehlt.slice(0, 3).join(' | ') : ''));

    // C · die Statuszeile
    const sz = R2.status;
    const szOk = ['hell', 'dunkel'].every(m => sz[m].klartext.sichtbar && sz[m].klartext.aufWeiss >= 4.5 && sz[m].klartext.aufSchwarz >= 4.5
      && !sz[m].leer.sichtbar && !sz[m].leerraum.sichtbar);
    melde('Die Statuszeile ist für jeden Inhalt eine lesbare Pille, leer und reiner Leerraum unsichtbar', szOk,
      'nackter Text hell ' + sz.hell.klartext.aufSchwarz + ':1 über Schwarz / ' + sz.hell.klartext.aufWeiss + ':1 über Weiss, dunkel '
        + sz.dunkel.klartext.aufSchwarz + ' / ' + sz.dunkel.klartext.aufWeiss + ' · leer ' + (sz.hell.leer.sichtbar || sz.dunkel.leer.sichtbar ? 'SICHTBAR' : 'unsichtbar')
        + ' · nur Leerraum ' + (sz.hell.leerraum.sichtbar || sz.dunkel.leerraum.sichtbar ? 'SICHTBAR' : 'unsichtbar'));

    // D · das ✕ eines gesammelten Fotos
    const kz = R2.kreuz;
    const kzOk = !!kz && kz.breite >= 23.5 && kz.hoehe >= 23.5;
    melde('Das ✕ eines gesammelten Fotos ist sichtbar mindestens 24 × 24 px', kzOk, kz ? 'sichtbar ' + kz.breite + ' × ' + kz.hoehe + ' px' : 'kein ✕ gefunden');

    // E · die Wartefläche bei 320 × 640
    const wt = R2.warte, wk = wt && wt.knopf;
    const wVerdeckt = wt ? wt.teile.map(t => Object.assign({ wo: '320×640' }, t)).concat((wt.teile568 || []).map(t => Object.assign({ wo: '320×568' }, t))).filter(t => t.frei < t.n) : [];
    const beide = (art) => wt.teile.some(t => t.art === art) && (wt.teile568 || []).some(t => t.art === art);
    const wOk = !!wk && beide('Abbrechen') && beide('Sekunden') && !wVerdeckt.length
      && !wk.traege && wk.fokus && /^\d+\s*s$/.test(wk.zaehler || '');
    melde('Die Wartefläche bei 320 × 640 und 320 × 568: Abbrechen und Sekundenzähler frei und bedienbar', wOk,
      wOk ? 'Abbrechen obenauf und fokussierbar, Zähler „' + wk.zaehler + '“ obenauf, auf beiden Bildschirmen'
        : JSON.stringify({ verdeckt: wVerdeckt.map(t => t.wo + ' ' + t.art + ' ' + t.frei + '/' + t.n + ' unter ' + Object.keys(t.von).join(',')), knopf: wk || null, gemessen: wt ? wt.teile.map(t => t.art) : null }));

    // F · die Ergebniskarte geht auf
    const o = R2.offen, gang = R2.tabGang;
    const hinten = (gang.Kamera || 0) + (gang.Upload || 0);
    const fOk = R2.strom.camInert === false && R2.strom.uplInert === false && o.offen && o.fokus === 'Artname:' + KARTE.name
      && o.camInert && o.uplInert && hinten === 0 && (gang.Karte || 0) > 0 && !!(wk && wk.camInert);
    melde('Die Ergebniskarte: der Fokus steht auf dem Artnamen, dahinter ist nichts erreichbar', fOk,
      'vor der Karte inert: ' + R2.strom.camInert + ' · Fokus nach dem Öffnen: ' + o.fokus + ' · Kamera/Upload inert: ' + o.camInert + '/' + o.uplInert
        + ' · 40× Tab: ' + Object.keys(gang).map(k => k + ' ' + gang[k]).join(', ') + ' · Wartefläche: Kamera inert ' + (wk ? wk.camInert : '?'));

    // G · jeder Weg zu
    const zuFehler = [];
    const fokusZurueck = ['✕', 'Nächste Aufnahme', 'ohne KI · Schliessen', 'Abbrechen (Wartefläche)'];
    Object.keys(R2.zu).forEach(k => {
      const z = R2.zu[k];
      if (!z.vorher.offen || !z.vorher.camInert) zuFehler.push(k + ': vorher nicht offen und inert (' + JSON.stringify(z.vorher) + ')');
      else if (z.nachher.offen || z.nachher.camInert || z.nachher.uplInert) zuFehler.push(k + ': danach ' + JSON.stringify(z.nachher));
      else if (fokusZurueck.includes(k) && z.nachher.fokus !== 'Kamera:shutter-btn') zuFehler.push(k + ': Fokus danach ' + z.nachher.fokus);
    });
    if (!(R2.tabwechsel.offen && R2.tabwechsel.camInert && !R2.tabwechselZu.offen && !R2.tabwechselZu.camInert)) zuFehler.push('Tabwechsel: ' + JSON.stringify([R2.tabwechsel, R2.tabwechselZu]));
    if (!(R2.schnell.aufZu === false && R2.schnell.aufZuAuf === true && R2.schnell.zu === false)) zuFehler.push('schnell auf und zu: ' + JSON.stringify(R2.schnell));
    if (R2.abmelden.offen || R2.abmelden.camInert || R2.abmelden.uplInert) zuFehler.push('Abmelden: ' + JSON.stringify(R2.abmelden));
    melde('Jeder Weg zu gibt die Kamera wieder frei, der Fokus geht zurück zum Auslöser', !zuFehler.length,
      !zuFehler.length ? Object.keys(R2.zu).length + ' Schliesser, Tabwechsel hin und zurück, schnelles Auf und Zu, Abmelden — danach nichts inert'
        : zuFehler.slice(0, 3).join(' | '));
  }

  // ── WIRKUNG: echtes getUserMedia in Chromium (v33.125) ───────────────────
  // Alles oben stellt die Kamera. Hier läuft die ECHTE Kette — Chromium mit
  // drei gefälschten Kameras (`--use-fake-device-for-media-stream`), echte
  // Tracks, echtes <video>. Gemessen wird, was ankommt: welche Kamera läuft,
  // wie viele zugleich, ob Bilder kommen, wann die Kamera nach dem Tipp
  // angefragt wird.
  await wirkung();


  console.log('  ---');
  console.log('  Fragen geprueft: ' + fragen + ' · davon rot: ' + kaputt);
  console.log('  JS-Fehler: ' + (fehler.length ? fehler.slice(0, 3).join(' | ') : 'keine'));
  console.log('  Nicht prüfbar von hier: wie breit der Bildwinkel einer ECHTEN');
  console.log('  Kamera ausfällt. Geprüft ist, dass die App ihn nirgends WEGNIMMT');
  console.log('  — weder durch eine Anforderung noch durch die Anzeige.');
  process.exitCode = (kaputt || fehler.length) ? 1 : 0;
})();

// ════════════════════════════════════════════════════════════════════════════
// WIRKUNG (v33.125) — die echte Kette, nicht die Rechnung
//
// Anlass: Fernandos Bildschirm vom 08.12.2026 — „Linse 4" wirkte nicht wie
// eine andere Brennweite, und die Oberfläche fühlte sich zäh an. Die Fälle
// oben stellen eine Kamera-Attrappe hin und prüfen, was die App RECHNET. Ob
// danach wirklich ein anderer Stream läuft, ob der alte zu ist und ob nach dem
// Verlassen des Scanners nichts mehr läuft, sagt nur ein echtes getUserMedia.
//
// Chromium liefert mit `--use-fake-device-for-media-stream=device-count=3`
// drei Kameras mit echten Tracks und echten Bildern. Was es NICHT liefert:
// eine Zoom-Fähigkeit (die gefälschte Kamera meldet ohne PTZ-Freigabe keine)
// und ein Telefon, das nur EINE Rückkamera zugleich öffnet. Die erste Lage
// ist deshalb hier „ohne Zoom" (Leiste), und die Reihenfolge „alt zu, dann
// neu" wird am echten Track gemessen (readyState beim Aufruf).
// ════════════════════════════════════════════════════════════════════════════
async function wirkung() {
  const fs = require('fs');
  const ROOT = path.join(__dirname, '..');
  const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
    '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream=device-count=3'] });
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, permissions: ['camera'], serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message.split('\n')[0]));
  // getUserMedia braucht einen sicheren Kontext — file:// ist keiner. Das Repo
  // wird unter http://localhost ausgeliefert, alles andere abgebrochen.
  await page.route('**', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'localhost') return r.abort();
    let f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (u.pathname === '/' ) f = path.join(ROOT, 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: TYP[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.addInitScript(SEED);
  await page.addInitScript(() => {
    try { localStorage.setItem('gs_cam_perm', 'granted'); } catch (_) {}
    // Jeder Stream, den die Seite bekommt, wird gemerkt — gezählt wird an den
    // ECHTEN Tracks. Dazu: wann wurde angefragt, und lief da noch ein Track?
    window.__gum = { streams: [], aufrufe: [], verzoegern: 0 };
    const md = navigator.mediaDevices;
    const echt = md.getUserMedia.bind(md);
    md.getUserMedia = async function (c) {
      const live = window.__gum.streams.reduce((n, s) => n + s.getTracks().filter(t => t.readyState === 'live').length, 0);
      window.__gum.aufrufe.push({ t: performance.now(), liveBeimAufruf: live, id: c && c.video && c.video.deviceId && c.video.deviceId.exact });
      if (window.__gum.verzoegern) await new Promise(r => setTimeout(r, window.__gum.verzoegern));
      const s = await echt(c);
      window.__gum.streams.push(s);
      return s;
    };
  });
  await page.goto('http://localhost:9/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(3500);

  const w = await page.evaluate(async () => {
    const aus = {};
    const live = () => window.__gum.streams.reduce((n, s) => n + s.getTracks().filter(t => t.readyState === 'live').length, 0);
    const warte = (ms) => new Promise(r => setTimeout(r, ms));
    const laeuftId = () => { try { return stream.getVideoTracks()[0].getSettings().deviceId; } catch (_) { return null; } };
    const sichtbar = (el) => !!el && getComputedStyle(el).display !== 'none';
    document.documentElement.classList.remove('gs-preauth');
    // Bilder kommen an, wenn die Wiedergabezeit des <video> wächst.
    const bilderKommen = async () => {
      const v = document.getElementById('video');
      if (!v || !v.srcObject) return false;
      const a = v.currentTime; await warte(500);
      return v.videoWidth > 0 && v.currentTime > a;
    };

    // ── W1 · Tipp → Kamera: sofort, genau eine, Bilder kommen ────────────
    const t0 = performance.now();
    switchTab('scanner');
    const nachTipp = window.__gum.aufrufe.length ? Math.round(window.__gum.aufrufe[0].t - t0) : null;
    for (let i = 0; i < 40 && !(stream && document.getElementById('video').srcObject); i++) await warte(100);
    await warte(300);
    aus.start = { ms: nachTipp, live: live(), bilder: await bilderKommen() };

    // ── W2 · Ein Bedienelement (gefälschte Kameras melden keinen Zoom) ───
    const art = () => (typeof gsKam.art === 'function') ? gsKam.art() : (gsKam.spanne() ? 'zoom' : 'linsen');
    for (let i = 0; i < 40 && art() === 'warten'; i++) await warte(100);
    await warte(700);
    aus.bedien = {
      art: art(),
      pille: sichtbar(document.querySelector('#cam-section .scan-zoom')),
      leiste: sichtbar(document.getElementById('gs-linsen')) ? document.getElementById('gs-linsen').children.length : 0,
      linsen: gsKam._linsen().length,
    };

    // ── W3 · Linsenwechsel: andere Kamera läuft, alte war vorher zu ──────
    const linsen = gsKam._linsen();
    const ziel = (gsKam._idx() + 1) % Math.max(1, linsen.length);
    const vorId = laeuftId();
    const nAuf = window.__gum.aufrufe.length;
    // Über den KNOPF, nicht über die Funktion — der Draht gehört dazu.
    const knopf = document.querySelectorAll('#gs-linsen .scan-linse')[ziel];
    if (knopf) knopf.click();
    for (let i = 0; i < 40 && laeuftId() === vorId; i++) await warte(100);
    await warte(300);
    const auf = window.__gum.aufrufe[nAuf] || {};
    aus.wechsel = {
      knopf: !!knopf,
      vorher: vorId, jetzt: laeuftId(), soll: linsen[ziel] && linsen[ziel].deviceId,
      liveBeimAufruf: auf.liveBeimAufruf, live: live(), bilder: await bilderKommen(),
      markiert: (document.querySelectorAll('#gs-linsen .scan-linse')[ziel] || {}).className || '',
    };

    // ── W4 · Zwei schnelle Tipps: weiter genau eine Kamera ───────────────
    const p1 = gsKam.linse(0); const p2 = gsKam.linse(1);
    await Promise.all([p1, p2]); await warte(300);
    aus.doppel = { live: live() };

    // ── W5 · Front/Rück wechseln: genau eine ─────────────────────────────
    await gsToggleCamera(); await warte(300);
    aus.front = { live: live(), leiste: sichtbar(document.getElementById('gs-linsen')) };
    await gsToggleCamera(); await warte(300);

    // ── W6 · Scanner verlassen: nichts läuft mehr ────────────────────────
    switchTab('home'); await warte(300);
    aus.verlassen = { live: live() };

    // ── W7 · Verlassen, WÄHREND die Kamera noch öffnet ───────────────────
    window.__gum.verzoegern = 600;
    switchTab('scanner'); await warte(80);
    switchTab('home');
    await warte(1400);
    window.__gum.verzoegern = 0;
    aus.waehrend = { live: live(), stream: !!stream };
    return aus;
  });
  await b.close();

  const S = w.start;
  const sOk = S.ms !== null && S.ms < 100 && S.live === 1 && S.bilder;
  melde('WIRKUNG · Tipp auf den Scanner: Kamera sofort angefragt, genau eine läuft, Bilder kommen', sOk,
    sOk ? 'angefragt nach ' + S.ms + ' ms · 1 laufender Track · Wiedergabe läuft'
      : JSON.stringify(S) + ' — bis v33.99 kam die Anfrage erst 200 ms nach dem Tipp');

  const B = w.bedien;
  const bOk = B.art === 'linsen' && !B.pille && B.leiste === B.linsen && B.linsen >= 2;
  melde('WIRKUNG · echte Kameras ohne Zoom: nur die Objektiv-Leiste, keine Pille daneben', bOk,
    bOk ? B.linsen + ' Objektive in der Leiste, Zoom-Pille verborgen' : JSON.stringify(B));

  const W = w.wechsel;
  const wOk = W.knopf && W.jetzt === W.soll && W.jetzt !== W.vorher && W.liveBeimAufruf === 0
    && W.live === 1 && W.bilder && /\ban\b/.test(W.markiert);
  melde('WIRKUNG · Tipp auf ein Objektiv: diese Kamera läuft danach, die alte war vorher zu, Bilder kommen', wOk,
    wOk ? 'deviceId des laufenden Tracks = gewähltes Objektiv · beim Öffnen lief 0 · danach 1 · Knopf markiert'
      : JSON.stringify(W));

  melde('WIRKUNG · zwei schnelle Tipps auf Objektive: weiter genau eine Kamera', w.doppel.live === 1,
    w.doppel.live === 1 ? '1 laufender Track' : w.doppel.live + ' laufende Tracks');

  const fOk = w.front.live === 1 && w.front.leiste === false;
  melde('WIRKUNG · Front/Rück wechseln: genau eine Kamera, keine Rückkamera-Leiste vor der Frontkamera', fOk,
    fOk ? '1 laufender Track, Leiste verborgen' : JSON.stringify(w.front));

  melde('WIRKUNG · Scanner verlassen: keine Kamera läuft mehr', w.verlassen.live === 0,
    w.verlassen.live === 0 ? '0 laufende Tracks' : w.verlassen.live + ' Tracks laufen weiter');

  const vOk = w.waehrend.live === 0 && !w.waehrend.stream;
  melde('WIRKUNG · Scanner verlassen, während die Kamera noch öffnet: sie geht danach nicht an', vOk,
    vOk ? 'die verspätete Kamera wurde sofort geschlossen'
      : JSON.stringify(w.waehrend) + ' — die Kamera lief ohne Scanner weiter (Aufnahme-Symbol, Akku)');

  if (fehler.length) melde('WIRKUNG · keine JS-Fehler', false, fehler.slice(0, 3).join(' | '));
}
