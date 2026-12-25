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
// Gegenproben: eine veränderte Kopie der App im Repo-Verzeichnis vermessen (GS_KC_INDEX=_kc_mut.html) und nur
// einen Teil fahren (GS_KC_NUR=teil1,objektive,erstesmal,teil2,wirkung). Ein Teil-Lauf sagt am Ende, dass er einer ist.
const INDEX_NAME = process.env.GS_KC_INDEX || 'index.html';
const INDEX = path.join(__dirname, '..', INDEX_NAME);
const NUR = (process.env.GS_KC_NUR || '').split(',').map(x => x.trim()).filter(Boolean);
const lauf = (teil) => !NUR.length || NUR.includes(teil);
const OHNE_ZOOM_STELLEN = process.env.GS_KC_OHNE_ZOOM === '1';   // Gegenprobe zu Teil 2: der Zoom wird NICHT gestellt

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
// v33.133 · Die Kamera-Attrappe des Browsers meldet keinen Zoom. Seit die Pille erst erscheint, wenn die Kamera
// einen MELDET, stand sie in Teil 2 nie da — alle Lagen massen einen Bildschirm ohne sie, und grün hiess „nichts
// liegt über nichts“. Darum wird der Zoom an der ECHTEN Spur gestellt (vor den Skripten der App), mit einem
// Schalter für die Lage ohne Zoom. Gestellt ist nur die Meldung des Geräts; Pille, Leiste und Knopf baut die App.
function KC_ZOOM_STELLEN() {
  window.__kcZoom = true;
  if (window.__kcOhneZoom) return;
  try {
    const P = MediaStreamTrack.prototype, gc = P.getCapabilities, gs = P.getSettings, ac = P.applyConstraints;
    P.getCapabilities = function () { const c = gc.call(this); if (window.__kcZoom && this.kind === 'video') c.zoom = { min: 1, max: 8, step: 0.1 }; return c; };
    P.getSettings = function () { const s = gs.call(this); if (window.__kcZoom && this.kind === 'video') s.zoom = (typeof this.__kcZ === 'number') ? this.__kcZ : 1; return s; };
    P.applyConstraints = function (c) {
      const z = c && c.advanced && c.advanced[0] && c.advanced[0].zoom;
      if (window.__kcZoom && typeof z === 'number') { this.__kcZ = z; return Promise.resolve(); }
      return ac.call(this, c);
    };
  } catch (_) {}
}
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

// Die Lagen, jede mit ihrem SOLL: wie viele Zoom-Knöpfe und wie viele Objektiv-Knöpfe gemessen sein müssen
// (exakt, in beide Richtungen — ein Teil, das fehlt, wäre sonst still „frei“, und eines, das nicht dastehen
// dürfte, fiele nicht auf). Zoom und Objektive stellt jede Lage selbst her; die gesammelten Fotos der vorletzten
// bleiben für die letzte stehen (sie setzt nur den Rand dazu).
const VIER = [1, 2, 3, 4].map(n => ({ deviceId: 'k' + n, label: 'camera2 ' + n + ', facing back', kurz: 'Linse ' + n, nr: n }));
const DREI = [{ deviceId: 'a', label: 'Ultraweitwinkel', kurz: 'Weit', nr: 1 }, { deviceId: 'b', label: 'Rück', kurz: 'Haupt', nr: 2 }, { deviceId: 'c', label: 'Tele', kurz: 'Tele', nr: 3 }];
const STATUS_KURZ = '<div class="scan-status-inner"><span>🌿</span><span>Art zentrieren — dann den <b style="color:#69f0ae;">grünen Kreis ↓</b> tippen</span></div>';
const STATUS_LANG = '<div class="scan-status-inner"><span>🌿</span><span>Centre l’espèce dans le cadre, puis touche le <b style="color:#69f0ae;">cercle vert ↓</b> pour lancer l’identification</span></div>';
const LAGEN = [
  ['Grundzustand', (p) => p.evaluate((s) => { window.__kcZoom = true; gsKam._setLinsen([], 0); gsKam.anzeigen(); gsScanStatusShow(s, 0); }, STATUS_KURZ),
    { zoom: 2, objektiv: 0 }],
  ['langer Statustext', (p) => p.evaluate((s) => { window.__kcZoom = true; gsKam._setLinsen([], 0); gsKam.anzeigen(); gsScanStatusShow(s, 0); }, STATUS_LANG),
    { zoom: 2, objektiv: 0 }],
  // Fernandos Telefon, falls es einen Zoom meldet: vier gelistete Rückkameras — EIN Knopf neben der Pille
  ['Zoom + vier Objektive, zugeklappt', (p) => p.evaluate((l) => { window.__kcZoom = true; gsKam._setLinsen(l, 0); gsKam.anzeigen(); }, VIER),
    { zoom: 2, objektiv: 1 }],
  ['Zoom + vier Objektive, aufgeklappt', (p) => p.evaluate((l) => { window.__kcZoom = true; gsKam._setLinsen(l, 0); gsKam.aufklappen(); }, VIER),
    { zoom: 2, objektiv: 4 }],
  ['drei Objektive ohne Zoom (iPhone)', (p) => p.evaluate((l) => { window.__kcZoom = false; gsKam._setLinsen(l, 1); gsKam.anzeigen(); }, DREI),
    { zoom: 0, objektiv: 3 }],
  ['zwei gesammelte Fotos', (p) => p.evaluate((px) => { window.__kcZoom = true; gsKam._setLinsen([], 0); gsKam.anzeigen(); window._gsMultiShots = [{ b64: px, mt: 'image/jpeg', label: 'Blatt' }, { b64: px, mt: 'image/jpeg', label: 'Blüte' }]; gsRenderMultiShotBar(); }, EIN_FOTO),
    { zoom: 2, objektiv: 0 }],
  // Rand der Home-Leiste, mit Reserve: unten 62 px statt 28 (hochkant), 35 px quer
  ['Fotos + Rand der Home-Leiste', (p) => p.evaluate(() => { const st = document.createElement('style'); st.id = '__kc_rand'; st.textContent = '.scan-ctrls{padding-bottom:' + (innerWidth > innerHeight ? 35 : 62) + 'px!important}'; document.head.appendChild(st); }),
    { zoom: 2, objektiv: 0 }],
];
const lagenAufraeumen = (p) => p.evaluate(() => { const st = document.getElementById('__kc_rand'); if (st) st.remove(); window.__kcZoom = true; gsKam._setLinsen([], 0); gsKam.anzeigen(); window._gsMultiShots = []; gsRenderMultiShotBar(); });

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
  if (OHNE_ZOOM_STELLEN) await p.addInitScript(() => { window.__kcOhneZoom = true; });
  await p.addInitScript(KC_ZOOM_STELLEN);
  await p.goto('file://' + INDEX, { waitUntil: 'domcontentloaded', timeout: 120000 });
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
  // v33.133: erst messen, wenn die App die Fähigkeiten der Kamera festgestellt hat (vorher steht nichts da)
  await p.waitForFunction(() => typeof gsKam !== 'undefined' && gsKam.teile && !gsKam.teile().warten, null, { timeout: 15000 }).catch(() => {});
  R.strom = await bereich();
  R.zoomGemeldet = await p.evaluate(() => ({ teile: gsKam.teile(), art: gsKam.art(), spanne: gsKam.spanne() }));

  // ── B · Wer liegt über wem — fünf Bildschirme, fünf Lagen ──
  for (const [w, h, wie] of SCHIRME) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(450);
    const display = await p.evaluate(() => getComputedStyle(document.getElementById('cam-section')).display);
    for (const [lage, her, soll] of LAGEN) {
      await her(p);
      await p.waitForTimeout(160);
      R.lagen.push({ schirm: w + '×' + h + ' (' + wie + ')', quer: w > h && h <= 560, lage, soll, display, teile: await p.evaluate(werLiegtOben, false) });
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
  // die Karte „KI gerade nicht erreichbar“ mit ihrem Weg zurück zur Kamera
  await zu('ohne KI · Neues Foto', () => klick(() => {
    const k = [...document.querySelectorAll('#scan-result button')].find(x => /Neues Foto/.test(x.textContent));
    if (!k) throw new Error('auf der Karte ohne KI führt kein Knopf zurück zur Kamera');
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

  // Fernando 25.12. (Lina → Scanner): Wer den Scanner öffnet, sieht die Kamera und nicht das Ergebnis von vorhin. Wer mit „Zurück“ kommt,
  // sieht es wieder; die Kamera dahinter bleibt inert, bis die Karte zugeht.
  await oeffne();
  await p.evaluate(() => switchTab('home'));
  await p.waitForTimeout(500);
  await p.evaluate(() => switchTab('scanner'));
  await p.waitForTimeout(800);
  R.tabneu = await p.evaluate(karteZustand);
  await oeffne();
  await p.evaluate(() => switchTab('home'));
  await p.waitForTimeout(500);
  await p.evaluate(() => { window._gsWegZurueck = true; try { switchTab('scanner'); } finally { window._gsWegZurueck = false; } });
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

// ═════════════════════════════════════════════════════════════════════════
// Teil 1b · Objektive und Kamera-Sitzung (v33.133)
// ═════════════════════════════════════════════════════════════════════════
//
// Teil 1 stellt EINE Spur hin und fragt die Rechnung. Hier läuft der ganze
// Weg der App — tryStartCamera, gsKam.linse, gsToggleCamera, das Tor an
// getUserMedia, _gsKamFragen, das Fehlerbild — gegen eine gestellte
// Kamera-WELT: eine Geräteliste, Anfragen, die der Fall einzeln beantwortet
// (oder scheitern lässt), und Spuren, die von aussen enden können. Gestellt
// ist nur, was ein Gerät liefert; alles darüber ist die Ware.
//
// Die Welt hängt UNTER dem Tor der App (`KC_UNTERBAU` läuft vor den Skripten
// der Seite): das Tor und seine einmalige Freigabe sind damit mitgemessen.
// Jeder Fall beginnt mit `kcWelt(...)`: die App wird angehalten und auf
// Anfang gestellt, kein Fall erbt etwas vom vorigen. Jede Abfrage hat eine
// Frist in Node — ein Hänger ist ein roter Fall mit Namen, und die Seite
// wird danach neu geladen.
function KC_UNTERBAU() {
  try { localStorage.setItem('gs_cam_perm', 'granted'); } catch (_) {}
  window.__kc = { gum: null, geraete: null };
  try {
    const md = navigator.mediaDevices;
    md.getUserMedia = function (c) {
      return window.__kc.gum ? window.__kc.gum(c)
        : Promise.reject(Object.assign(new Error('keine Kamera gestellt'), { name: 'NotFoundError' }));
    };
    md.enumerateDevices = function () { return Promise.resolve(window.__kc.geraete ? window.__kc.geraete() : []); };
  } catch (_) {}
}

// Im Browser, nach dem Laden: die Welt und ihre Helfer.
function KC_WELT() {
  const $ = (id) => document.getElementById(id);
  const echt = { ladeFehler: window._gsSrLoadingError, laden: window._gsSrLoadingShow, ladenWeg: window._gsSrLoadingHide,
    status: window.gsScanStatusShow, statusWeg: window.gsScanStatusHide };
  let W = null;      // die laufende Welt — die Hüllen schreiben in IHR Protokoll
  const txt = (m) => typeof m === 'string' ? m : ((m && (m.title || m.body)) || 'Meldung');
  window.showProfileToast = (m) => { if (W) W.log.push('TOAST ' + txt(m)); };
  window._gsSrLoadingError = function (m) { if (W) W.log.push('FEHLERKARTE ' + m); return echt.ladeFehler.apply(this, arguments); };
  window._gsSrLoadingShow = function () { if (W) W.log.push('LADEN'); return echt.laden.apply(this, arguments); };
  window._gsSrLoadingHide = function () { if (W) W.log.push('LADEN-WEG'); return echt.ladenWeg.apply(this, arguments); };
  window.gsScanStatusShow = function (h) { if (W) W.log.push('STATUS ' + String(h).replace(/<[^>]+>/g, '')); return echt.status.apply(this, arguments); };
  window.gsScanStatusHide = function () { if (W) W.log.push('STATUS-WEG'); return echt.statusWeg.apply(this, arguments); };
  // „Kamera immer neu abfragen": der Schalter und die Antwort der Person sind gestellt,
  // _gsKamFragen und das Tor an getUserMedia sind die der App.
  window.gsCamAlwaysAsk = () => !!(W && W.st.immerFragen);
  window.gsConfirmModal = async () => { if (!W) return true; W.st.fragen++; W.log.push('FRAGE'); return W.st.antwort; };
  // Eine Attrappe ist kein MediaStream — `video.srcObject = …` würde werfen.
  const v = $('video');
  let quelle = null;
  Object.defineProperty(v, 'srcObject', { configurable: true, get() { return quelle; }, set(x) { quelle = x; } });
  document.documentElement.classList.remove('gs-preauth');

  window.kcWelt = function (opt) {
    opt = opt || {};
    // ── die App auf Anfang ──
    W = null;
    try { stopCamera(); } catch (_) {}
    _gsKamWechsel = null; _gsKamStartLaeuft = null; _gsKamFehler = null;
    GS_KAM_PAUSE_MS = 20;            // die Pause zwischen zwei Öffnungsversuchen — kurz, damit die Fälle nicht warten
    GS_KAM_NACHLAUF_MS = 2000;
    GS_KAM_WECHSEL_FRIST_MS = 8000;  // die Frist einer Kamera-Anfrage im Wechsel (K4) — die Fälle dazu stellen sie kurz
    GS_KAM_AUSLOESER_SATZ_MS = 3000; // wie lange der Satz des Riegels am Auslöser steht — F26d stellt sie kurz
    window._gsCamFacing = 'environment'; window._gsKamTorFrei = false; window._gsSharedCameraStream = null;
    _gsCurrentTab = 'scanner'; cameraPermGranted = true;
    window.gsPermState = window.gsPermState || {}; window.gsPermState.camera = 'granted';
    try { delete document.hidden; } catch (_) {}
    v.play = () => Promise.resolve(); quelle = null;
    const upl = $('upload-section'), uz = upl.querySelector('.uz-sub');
    $('cam-section').style.display = ''; upl.style.display = 'none';
    if ($('sr-retry-cam')) $('sr-retry-cam').style.display = '';
    if (uz) uz.innerHTML = '';
    if (typeof gsKam._zurueck === 'function') gsKam._zurueck();   // (ein Stand ohne diesen Haken: GS_KC_FRISCH=1 lädt je Fall neu)
    gsKam.anzeigen();

    // ── die Welt ──
    const st = { fragen: 0, antwort: true, immerFragen: !!opt.immerFragen, standard: opt.standard || 'haupt', frontGibt: opt.frontGibt || 'front' };
    const w = { log: [], wartend: [], streams: [], st, flug: 0, fMax: 0, video: v,
      geraete: opt.geraete || [{ kind: 'videoinput', deviceId: 'haupt', label: 'camera2 0, facing back' }], gelesen: 0 };
    const capsVon = opt.capsVon || (() => ({}));
    let nr = 0;
    const machTrack = (devId, caps) => {
      const t = { id: ++nr, readyState: 'live', _dev: devId, stop() { this.readyState = 'ended'; },
        getCapabilities: () => JSON.parse(JSON.stringify(caps || {})),
        getSettings: () => Object.assign(opt.ohneKennung ? {} : { deviceId: devId }, t._set || {}),
        applyConstraints: async (c) => { const z = c && c.advanced && c.advanced[0] && c.advanced[0].zoom; if (typeof z === 'number') t._set = Object.assign(t._set || {}, { zoom: z }); },
        _h: [], addEventListener(ev, f) { if (ev === 'ended') t._h.push(f); },
        _ende() { t.readyState = 'ended'; t._h.forEach(f => f()); } };       // die Kamera endet von AUSSEN
      if (opt.seiteVon) { const f = opt.seiteVon(devId); if (f) t._set = { facingMode: f }; }
      if (caps && caps.zoom) t._set = Object.assign(t._set || {}, { zoom: caps.zoom.min });
      return t;
    };
    const machStream = (devId, caps) => { const tr = machTrack(devId, caps); const s = { _dev: devId, n: w.streams.length + 1, getTracks: () => [tr], getVideoTracks: () => [tr] }; w.streams.push(s); return s; };
    window.__kc.gum = (c) => new Promise((ok, nein) => {
      const id = c && c.video && c.video.deviceId && c.video.deviceId.exact;
      const fm = c && c.video && c.video.facingMode; const facing = fm && (fm.ideal || fm);
      const dev = id || (facing === 'user' ? st.frontGibt : (c && c.video === true && opt.videoTrueGibt ? opt.videoTrueGibt : st.standard));
      w.flug++; w.fMax = Math.max(w.fMax, w.flug);
      w.log.push('gUM(' + dev + ') live=' + w.streams.filter(s => s.getTracks()[0].readyState === 'live').length);
      w.wartend.push({ dev, ok: () => { w.flug--; const f = opt.scheitert && opt.scheitert(dev, c); if (f) { const e = new Error(f); e.name = f; nein(e); } else ok(machStream(dev, capsVon(dev))); } });
    });
    window.__kc.geraete = () => { w.gelesen++; return w.geraete; };
    w.live = () => w.streams.filter(s => s.getTracks()[0].readyState === 'live').map(s => s._dev + '#' + s.n);
    w.takt = (ms) => new Promise(r => setTimeout(r, ms || 5));
    w.gums = () => w.log.filter(x => /^gUM/.test(x)).map(x => x.replace(/^gUM\(([^)]*)\).*$/, '$1'));
    w.toasts = () => w.log.filter(x => /^TOAST/.test(x)).map(x => x.slice(6));
    w.karten = () => w.log.filter(x => /^FEHLERKARTE/.test(x)).map(x => x.slice(12));
    w.kartenText = () => { const b = uz && uz.querySelector('b'); return b ? b.textContent : ''; };   // was im Fehlerbild STEHT
    w.loese = async (i) => { const x = w.wartend.splice(i || 0, 1)[0]; x.ok(); await w.takt(); };
    w.shared = () => { const s = window._gsSharedCameraStream; return s ? s._dev + '#' + s.n : null; };
    w.stream = () => (stream ? stream._dev + '#' + stream.n : null);
    w.flugMax = () => w.fMax;
    w.el = $;
    w.bild = () => {
      const reihe = $('gs-linsen'), pille = document.querySelector('#cam-section .scan-zoom');
      const h = reihe.innerHTML, sichtbar = reihe.style.display !== 'none';
      return { pille: pille.style.display !== 'none', knoepfe: sichtbar ? (h.match(/<button/g) || []).length : 0,
        kopf: sichtbar && /scan-linse-kopf/.test(h), an: sichtbar ? ((h.match(/scan-linse an"[^>]*>([^<]*)</) || [])[1] || null) : null,
        busy: /aria-busy/.test(h), text: sichtbar ? h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|') : '' };
    };
    // beantwortet offene Kamera-Anfragen, bis p fertig ist (in Versuchen, nicht nach der Uhr)
    w.bis = async (p, o) => {
      let fertig = false, erg; const q = Promise.resolve(p).then(x => { fertig = true; erg = x; }, e => { fertig = true; erg = { ausnahme: String(e) }; });
      for (let i = 0; i < 600 && !fertig; i++) { await w.takt(); if (w.wartend.length && !(o && o.halt)) await w.loese(0); }
      if (!fertig) throw new Error('haengt: der Vorgang wurde nicht fertig');
      await q; return erg;
    };
    w.start = async () => { await w.bis(tryStartCamera()); await gsKam.bereit(0); };
    w.tipp = async (i) => { const r = await w.bis(gsKam.linse(i)); await gsKam.bereit(0); return r; };
    W = w;
    return w;
  };
}

// Die Fälle — im Browser. Jeder gibt [ok, was] zurück.
function KC_FAELLE() {
  const welt = (o) => window.kcWelt(o);
  const android = [
    { kind: 'videoinput', deviceId: 'haupt', label: 'camera2 0, facing back' },
    { kind: 'videoinput', deviceId: 'front', label: 'camera2 1, facing front' },
    { kind: 'videoinput', deviceId: 'weit',  label: 'camera2 2, facing back' },
    { kind: 'videoinput', deviceId: 'tele',  label: 'camera2 3, facing back' },
  ];
  const android4 = android.concat([{ kind: 'videoinput', deviceId: 'makro', label: 'camera2 4, facing back' }]);
  const iphone = [
    { kind: 'videoinput', deviceId: 'front', label: 'Front Camera' },
    { kind: 'videoinput', deviceId: 'weit',  label: 'Back Ultra Wide Camera' },
    { kind: 'videoinput', deviceId: 'haupt', label: 'Back Camera' },
    { kind: 'videoinput', deviceId: 'tele',  label: 'Back Telephoto Camera' },
  ];
  const eine = [{ kind: 'videoinput', deviceId: 'haupt', label: 'camera2 0, facing back' }, { kind: 'videoinput', deviceId: 'front', label: 'camera2 1, facing front' }];
  const zoomNurHaupt = (d) => d === 'haupt' ? { zoom: { min: 1, max: 8, step: 0.1 } } : {};
  const ZOOM_ALLES = () => ({ zoom: { min: 0.5, max: 8, step: 0.1 } });
  const seite = (d) => /front/.test(d) ? 'user' : 'environment';
  // K2 · Der Auslöser: das <video> der Welt liefert keine Bilder — „bereit" (readyState, Masse) ist gestellt,
  // analyzeImage wird gezählt statt gerufen (kein KI-Weg im Prüfstand). Alles dazwischen ist die Ware:
  // shutterAndScan, gsCaptureMultiShot, _gsGrabFrame.
  const ausloeser = (w) => {
    const v = w.video, echt = window.analyzeImage; let scans = 0;
    window.analyzeImage = async () => { scans++; };
    Object.defineProperty(v, 'readyState', { configurable: true, get: () => 4 });
    Object.defineProperty(v, 'videoWidth', { configurable: true, get: () => 640 });
    Object.defineProperty(v, 'videoHeight', { configurable: true, get: () => 480 });
    window._gsMultiShots = [];
    return { scans: () => scans, shots: () => (window._gsMultiShots || []).length,
      ende() { window.analyzeImage = echt; delete v.readyState; delete v.videoWidth; delete v.videoHeight; window._gsMultiShots = []; try { gsRenderMultiShotBar(); } catch (_) {} } };
  };
  window.__kcFaelle = {
    async 'F1 Zoom gemeldet, EINE Rückkamera gelistet: nur die Pille; am Anschlag ein Satz ohne „Objektive“, keine Kamera-Anfrage'() {
      const w = welt({ geraete: eine, capsVon: ZOOM_ALLES }); await w.start();
      const b = w.bild(), n0 = w.gums().length;
      const r = await gsKam.schritt(-1);
      return [b.pille && b.knoepfe === 0 && gsKam.art() === 'zoom' && r === false && w.gums().length === n0 && w.toasts().length === 1 && !/Objektiv/.test(w.toasts()[0]), { b, r, t: w.toasts() }];
    },
    async 'F2a Zoom gemeldet + drei Rückkameras: Pille und EIN Knopf „Linse 1 · 3 Objektive“ (Fernandos Bildschirm: nie Leiste UND Pille nebeneinander)'() {
      const w = welt({ geraete: android, capsVon: zoomNurHaupt }); await w.start();
      const b = w.bild();
      return [b.pille && b.knoepfe === 1 && b.kopf && /Linse 1 · 3 Objektive/.test(b.text) && gsKam.art() === 'beides', b];
    },
    async 'F2a4 … vier Rückkameras: weiter EIN Knopf „Linse 1 · 4 Objektive“; aufgeklappt vier Objektive mit ihrer Nummer'() {
      const w = welt({ geraete: android4, capsVon: zoomNurHaupt }); await w.start();
      const b = w.bild(); gsKam.aufklappen(); const o = w.bild();
      return [b.pille && b.knoepfe === 1 && b.kopf && /Linse 1 · 4 Objektive/.test(b.text) && o.pille && o.knoepfe === 4 && o.text === '|Linse 1|Linse 2|Linse 3|Linse 4|' && o.an === 'Linse 1', { b, o }];
    },
    async 'F2b … am Anschlag in BEIDE Richtungen: kein Sprung, keine Anfrage, die Leiste klappt auf, der Satz nennt weitere Objektive'() {
      const w = welt({ geraete: android, capsVon: () => ({ zoom: { min: 1, max: 8, step: 0.1 } }), standard: 'weit' }); await w.start();   // die laufende Linse steht in der MITTE
      const n0 = w.gums().length;
      const r = await gsKam.schritt(-1); const b = w.bild();
      await gsKam.setzen(8); const r2 = await gsKam.schritt(+1);
      const ok = gsKam._idx() === 1 && r === false && r2 === false && w.gums().length === n0 && b.knoepfe === 3 && !b.kopf && b.pille
        && w.toasts().length === 2 && w.toasts().every(x => /weitere Objektive/.test(x)) && /^weit#1$/.test(w.stream());
      return [ok, { r, r2, b, t: w.toasts(), g: w.gums() }];
    },
    async 'F2c … Knopf antippen, dann Objektiv 2: DIESE Kamera läuft, beim Öffnen lief keine, die Pille folgt der Meldung, die Leiste bleibt offen'() {
      const w = welt({ geraete: android, capsVon: zoomNurHaupt }); await w.start();
      document.querySelector('#gs-linsen .scan-linse-kopf').click();      // über den KNOPF — der Draht gehört dazu
      const b0 = w.bild();
      const r = await w.tipp(1); const b1 = w.bild(), s1 = w.stream(), l1 = w.live();
      const r2 = await w.tipp(0); const b2 = w.bild();
      const ok = b0.knoepfe === 3 && !b0.kopf && b0.pille && r === true && /^weit#/.test(s1) && l1.length === 1 && !b1.pille && b1.knoepfe === 3 && b1.an === 'Linse 2'
        && r2 === true && /^haupt#/.test(w.stream()) && w.live().length === 1 && b2.pille && b2.knoepfe === 3 && !b2.kopf && b2.an === 'Linse 1' && w.flugMax() === 1
        && w.log.filter(x => /^gUM/.test(x)).slice(1).every(x => /live=0/.test(x));
      return [ok, { b0, r, s1, l1, b1, r2, b2, log: w.log }];
    },
    async 'F2d Mit gemeldetem Zoom ist JEDES gelistete Rückobjektiv über die Leiste erreichbar'() {
      const w = welt({ geraete: android, capsVon: ZOOM_ALLES }); await w.start();
      const gesehen = {}; gesehen[w.stream().split('#')[0]] = 1;
      gsKam.aufklappen();
      for (let i = 0; i < gsKam._linsen().length; i++) { await w.tipp(i); gesehen[w.stream().split('#')[0]] = 1; }
      const g = Object.keys(gesehen);
      return [g.length === 3 && ['haupt', 'weit', 'tele'].every(x => gesehen[x]) && w.live().length === 1, g];
    },
    async 'F3 kein Zoom, drei Rückkameras (iOS): nur die Leiste, offen, Namen aus der Beschriftung; ein Zoom-Schritt öffnet keine Kamera und sagt nichts'() {
      const w = welt({ geraete: iphone, capsVon: () => ({}) }); await w.start();
      const b = w.bild(), n0 = w.gums().length; const r = await gsKam.schritt(+1);
      return [!b.pille && b.knoepfe === 3 && !b.kopf && /Weit\|Haupt\|Tele/.test(b.text) && b.an === 'Haupt' && gsKam.art() === 'linsen' && r === false && w.gums().length === n0 && !w.toasts().length, { b, r }];
    },
    async 'F4 eine einzige Kamera ohne Zoom: kein Bedienelement'() {
      const w = welt({ geraete: eine, capsVon: () => ({}) }); await w.start();
      const b = w.bild();
      return [!b.pille && b.knoepfe === 0 && gsKam.art() === 'keins', b];
    },
    async 'F5 Objektiv lässt sich nicht öffnen: zwei Versuche, dann das vorige; ein Satz mit beiden Namen; nie zwei Anfragen zugleich; der Knopf bleibt'() {
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: (d) => d === 'tele' ? 'NotReadableError' : null }); await w.start();
      const r = await w.tipp(2); const b = w.bild();
      const ok = r === false && /^haupt#/.test(w.stream()) && w.live().length === 1 && gsKam._idx() === 0 && w.toasts().length === 1
        && w.toasts()[0] === 'Linse 3 liess sich nicht öffnen. Linse 1 läuft wieder.' && w.flugMax() === 1 && b.an === 'Linse 1' && b.knoepfe === 3
        && w.gums().join(',') === 'haupt,tele,tele,haupt' && !w.karten().length;
      return [ok, { r, s: w.stream(), g: w.gums(), t: w.toasts(), b }];
    },
    async 'F5b … geht es beim zweiten Versuch auf, gelingt der Wechsel ohne Satz'() {
      let nr = 0;
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: (d) => (d === 'tele' && ++nr === 1) ? 'NotReadableError' : null }); await w.start();
      const r = await w.tipp(2);
      return [r === true && /^tele#/.test(w.stream()) && !w.toasts().length && w.bild().an === 'Linse 3', { r, s: w.stream(), g: w.gums(), t: w.toasts() }];
    },
    async 'F6 Erlaubnis entzogen, dann Tipp auf ein Objektiv: EIN Versuch, Fehlerbild „Kamera-Zugriff verweigert“ mit Hochladen, keine Bedienelemente, kein Objektiv-Satz'() {
      let zu = false;
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: () => zu ? 'NotAllowedError' : null }); await w.start();
      zu = true;
      const r = await w.bis(gsKam.linse(1)); await w.takt(); const b = w.bild();
      const ok = r === false && w.stream() === null && w.live().length === 0 && w.karten().join() === 'Kamera-Zugriff verweigert' && w.kartenText() === 'Kamera-Zugriff verweigert'
        && w.el('upload-section').style.display === 'block' && w.el('cam-section').style.display === 'none' && !b.pille && b.knoepfe === 0
        && !w.toasts().length && w.gums().join(',') === 'haupt,weit';
      return [ok, { r, s: w.stream(), g: w.gums(), k: w.karten(), kt: w.kartenText(), b, t: w.toasts() }];
    },
    async 'F6b Liste veraltet (OverconstrainedError für Ziel und voriges): die Rückkamera des Geräts läuft wieder, die Liste wird neu gelesen, ein Satz'() {
      let alt = false;
      const w = welt({ geraete: android.slice(), capsVon: () => ({}), scheitert: (d, c) => (alt && c.video.deviceId) ? 'OverconstrainedError' : null }); await w.start();
      w.geraete = [{ kind: 'videoinput', deviceId: 'haupt2', label: 'camera2 0, facing back' }, { kind: 'videoinput', deviceId: 'weit2', label: 'camera2 2, facing back' }];
      const g0 = w.gelesen;
      alt = true; w.st.standard = 'haupt2';
      const r = await w.tipp(1); const b = w.bild();
      const ok = r === false && w.gelesen > g0 && gsKam._linsen().length === 2 && /^haupt2#/.test(w.stream()) && w.live().length === 1 && b.an === 'Linse 1'
        && w.toasts().join() === 'Linse 2 liess sich nicht öffnen. Die Kamera läuft wieder.' && !w.karten().length;
      return [ok, { r, gelesen: w.gelesen - g0, s: w.stream(), g: w.gums(), t: w.toasts(), b }];
    },
    async 'F6c Weder das neue noch das vorige Objektiv noch die Rückkamera geht auf: Fehlerbild mit Grund und „erneut öffnen“, kein schwarzes Bild'() {
      let zu = false;
      const w = welt({ geraete: android, capsVon: zoomNurHaupt, scheitert: () => zu ? 'NotReadableError' : null }); await w.start();
      gsKam.aufklappen(); zu = true;
      const r = await w.bis(gsKam.linse(1)); await w.takt(); const b = w.bild();
      const ok = r === false && w.stream() === null && w.karten().join() === 'Kamera wird bereits verwendet' && w.el('upload-section').style.display === 'block'
        && w.el('sr-retry-cam').style.display === 'block' && !b.pille && b.knoepfe === 0 && w.live().length === 0;
      return [ok, { r, g: w.gums(), k: w.karten(), b }];
    },
    async 'F27 Die Geräteliste verschiebt sich zwischen Zeichnen und Tipp: der Knopf „Linse 3“ öffnet NICHT, was jetzt an dritter Stelle steht — keine Kamera-Anfrage, neu gezeichnet, ein Satz; danach öffnet ein Tipp, was dasteht (K3)'() {
      let weg = false;
      const w = welt({ geraete: android.slice(), capsVon: () => ({}), scheitert: (d) => (weg && d === 'weit') ? 'OverconstrainedError' : null }); await w.start();
      const idsVor = gsKam._linsen().map(l => l.deviceId).join();      // haupt,weit,tele — so steht die Leiste da
      // Das Gerät ändert seine Liste: „weit“ gibt es nicht mehr, „tele“ rückt auf, zwei neue kommen dazu.
      w.geraete = [android[0], android[1], android[3], { kind: 'videoinput', deviceId: 'makro', label: 'camera2 4, facing back' }, { kind: 'videoinput', deviceId: 'tiefe', label: 'camera2 5, facing back' }];
      weg = true;
      const r1 = await w.bis(gsKam.linse(1));     // Tipp auf „Linse 2“ (weit): die Kennung gibt es nicht mehr → das vorige läuft wieder
      // KEIN bereit(0): die App liest die Liste erst neu, wenn die Fähigkeiten feststehen. Bis dahin steht die ALTE Leiste.
      const kn = [...document.querySelectorAll('#gs-linsen .scan-linse')];
      const steht = kn.map(k => k.textContent).join('|'), n0 = w.gums().length, t0 = w.toasts().length;
      let pr = null; const echt = gsKam.linse;
      gsKam.linse = function (i) { pr = echt(i); return pr; };
      try { kn[2].click(); } finally { gsKam.linse = echt; }           // der KNOPF „Linse 3“ — gezeichnet für tele
      const r2 = await w.bis(pr); await w.takt();
      const b = w.bild();
      const mitten = { r2, anfragen: w.gums().length - n0, s: w.stream(), live: w.live().length, saetze: w.toasts().slice(t0), ids: gsKam._linsen().map(l => l.deviceId).join(), b };
      const r3 = await w.tipp(2);                 // jetzt steht an dritter Stelle „makro“ — und DAS öffnet der Tipp
      const ok = idsVor === 'haupt,weit,tele' && r1 === false && steht === 'Linse 1|Linse 2|Linse 3' && !!pr
        && mitten.r2 === false && mitten.anfragen === 0 && /^haupt#/.test(mitten.s) && mitten.live === 1
        && mitten.saetze.join() === 'Die Objektive deines Geräts haben sich geändert. Bitte wähle noch einmal.'
        && mitten.ids === 'haupt,tele,makro,tiefe' && b.knoepfe === 4 && b.an === 'Linse 1'
        && r3 === true && /^makro#/.test(w.stream()) && w.live().length === 1 && w.bild().an === 'Linse 3' && w.flugMax() === 1;
      return [ok, { idsVor, r1, steht, mitten, r3, s: w.stream() }];
    },
    async 'F27b … verschwindet das getippte Objektiv ganz (die Liste ist kürzer): ebenfalls keine Anfrage, neu gezeichnet, der Satz (K3)'() {
      let weg = false;
      const w = welt({ geraete: android.slice(), capsVon: () => ({}), scheitert: (d) => (weg && d === 'weit') ? 'OverconstrainedError' : null }); await w.start();
      w.geraete = [android[0], android[1], android[3]];                 // nur noch haupt und tele hinten
      weg = true;
      await w.bis(gsKam.linse(1));
      const n0 = w.gums().length, t0 = w.toasts().length;
      const r2 = await w.bis(gsKam.linse(2)); await w.takt();           // „Linse 3“ stand für tele — an dritter Stelle steht nichts mehr
      const b = w.bild();
      const ok = r2 === false && w.gums().length === n0 && /^haupt#/.test(w.stream()) && b.knoepfe === 2 && b.text === '|Linse 1|Linse 2|'
        && w.toasts().slice(t0).join() === 'Die Objektive deines Geräts haben sich geändert. Bitte wähle noch einmal.';
      return [ok, { r2, anfragen: w.gums().length - n0, s: w.stream(), b, t: w.toasts().slice(t0) }];
    },
    async 'F7 initScanner (Wartebild), während ein Objektivwechsel läuft: EINE Anfrage, am Ende genau eine Kamera, das Wartebild ist weg; nach dem Verlassen keine'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      const p = gsKam.linse(1); await w.takt();
      initScanner(); const q = tryStartCamera(); await w.takt();
      const offen = w.wartend.length, wartebild = !w.el('sr-loading').classList.contains('hidden');
      await w.bis(Promise.all([p, q])); await w.takt();
      const live = w.live(), s = w.stream(), weg = w.el('sr-loading').classList.contains('hidden');
      stopCamera();
      return [offen === 1 && wartebild && w.flugMax() === 1 && live.length === 1 && live[0] === s && /^weit#/.test(s) && weg && w.live().length === 0, { offen, wartebild, flug: w.flugMax(), live, s, weg, nachStop: w.live() }];
    },
    async 'F8 Tipp auf ein Objektiv und „Wechseln“, während ein Start läuft: beide tun nichts, EINE Anfrage, danach genau eine Kamera'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      stopCamera(); const q = tryStartCamera(); await w.takt();
      const r1 = await gsKam.linse(1); const r2 = await gsToggleCamera(); await w.takt();
      const offen = w.wartend.length;
      await w.bis(q);
      return [r1 === false && r2 === false && offen === 1 && w.live().length === 1 && /^haupt#/.test(w.stream()) && w.flugMax() === 1, { r1, r2, offen, live: w.live() }];
    },
    async 'F8b Zwei Tipps + „Wechseln“ während eines Objektivwechsels: EIN Öffnen, das Ziel ist markiert und beschäftigt, die Statuszeile sagt es, danach das gewählte Objektiv'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      const p1 = gsKam.linse(1); await w.takt(); const b = w.bild();
      const p2 = gsKam.linse(2); const r3 = await gsToggleCamera(); await w.takt();
      const offen = w.wartend.length, status = w.log.some(x => /^STATUS Objektiv wird gewechselt/.test(x));
      const [r1, r2] = await w.bis(Promise.all([p1, p2])); await gsKam.bereit(0);
      const nach = w.bild();
      return [offen === 1 && b.knoepfe === 3 && b.an === 'Linse 2' && b.busy && status && r1 === true && r2 === true && r3 === false && w.live().length === 1 && /^weit#/.test(w.stream()) && nach.an === 'Linse 2' && !nach.busy, { offen, b, r1, r2, r3, nach, live: w.live() }];
    },
    async 'F9 Scanner verlassen und zurück, während der erste Start noch wartet: am Ende genau eine Kamera in `stream`, der geteilte Zeiger ist derselbe, nach dem Verlassen keine'() {
      const w = welt({ geraete: android, capsVon: () => ({}) });
      tryStartCamera(); await w.takt();
      stopCamera(); const q = tryStartCamera(); await w.takt();
      const offen = w.wartend.length;
      await w.bis(q); while (w.wartend.length) await w.loese(0);
      const live = w.live(), s = w.stream(), sh = w.shared();
      stopCamera();
      return [offen === 2 && live.length === 1 && live[0] === s && sh === s && w.live().length === 0, { offen, live, s, sh, nachStop: w.live() }];
    },
    async 'F9b Der überholte Start antwortet NACH dem neueren: der neuere bleibt in `stream` UND im geteilten Zeiger, stopCamera findet ihn (Rest-Lücke 1)'() {
      const w = welt({ geraete: android, capsVon: () => ({}) });
      tryStartCamera(); await w.takt();                 // A wartet
      stopCamera(); tryStartCamera(); await w.takt();   // B fragt
      const offen = w.wartend.length;
      await w.loese(1); await w.takt(20);               // B antwortet zuerst
      const nachB = w.stream();
      await w.loese(0); await w.takt(20);               // A danach
      const nachA = { s: w.stream(), live: w.live(), shared: w.shared() };
      stopCamera();
      const ok = offen === 2 && !!nachB && nachA.s === nachB && nachA.live.length === 1 && nachA.live[0] === nachB && nachA.shared === nachB && w.live().length === 0;
      return [ok, { offen, nachB, nachA, nachStop: w.live() }];
    },
    async 'F9c Überholter Start SCHEITERT, während der neuere noch öffnet: kein zweiter Versuch des alten, kein Fehlerbild, der neuere kommt an'() {
      let nr = 0;
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: () => (++nr === 1) ? 'NotReadableError' : null });
      tryStartCamera(); await w.takt();
      stopCamera(); const q = tryStartCamera(); await w.takt();
      await w.loese(0); await w.takt(); await w.takt();      // A scheitert
      const anfragen = w.gums().length;
      await w.bis(q);
      return [anfragen === 2 && w.gums().length === 2 && w.live().length === 1 && w.stream() === w.live()[0] && !w.karten().length && w.el('upload-section').style.display !== 'block', { anfragen, g: w.gums(), live: w.live(), k: w.karten() }];
    },
    async 'F9d Überholter Start scheitert endgültig NACH dem neueren: kein Fehlerbild über der laufenden Kamera'() {
      let nr = 0;
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: () => (++nr === 2) ? 'NotReadableError' : null });
      tryStartCamera(); await w.takt();
      stopCamera(); tryStartCamera(); await w.takt();
      await w.loese(1); await w.takt(20); await w.loese(0); await w.takt(); await w.takt();
      while (w.wartend.length) await w.loese(0);
      await w.takt(20);
      return [w.live().length === 1 && w.stream() === w.live()[0] && !w.karten().length && w.el('upload-section').style.display !== 'block', { live: w.live(), s: w.stream(), k: w.karten(), g: w.gums() }];
    },
    async 'F9e Start wartet, Scanner verlassen, die Anfrage scheitert: keine zweite Anfrage, kein Fehlerbild'() {
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: () => 'NotAllowedError' });
      tryStartCamera(); await w.takt();
      stopCamera(); _gsCurrentTab = 'home';
      await w.loese(0); await w.takt(); await w.takt();
      return [w.wartend.length === 0 && w.gums().length === 1 && !w.karten().length && w.el('upload-section').style.display !== 'block', { g: w.gums(), k: w.karten() }];
    },
    async 'F9f … verlassen erst WÄHREND des zweiten Versuchs: auch dann kein Fehlerbild'() {
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: () => 'NotReadableError' });
      tryStartCamera(); await w.takt();
      await w.loese(0); await w.takt();            // erster Versuch scheitert, der zweite wartet
      const zweiter = w.wartend.length;
      stopCamera(); _gsCurrentTab = 'home';
      while (w.wartend.length) { await w.loese(0); await w.takt(); }
      await w.takt(20);
      return [zweiter === 1 && !w.karten().length && w.el('upload-section').style.display !== 'block', { zweiter, k: w.karten(), g: w.gums() }];
    },
    async 'F9g Scanner verlassen, während das Bild anläuft (play): der Start zeigt danach nichts mehr'() {
      const w = welt({ geraete: android, capsVon: () => ({}) });
      w.video.play = async () => { stopCamera(); _gsCurrentTab = 'home'; };
      w.el('cam-section').style.display = 'none';      // der Start setzt sonst 'flex'
      await w.bis(tryStartCamera()); await w.takt(30);
      return [w.live().length === 0 && w.stream() === null && w.el('cam-section').style.display === 'none' && !w.log.some(x => /^STATUS/.test(x)), { live: w.live(), d: w.el('cam-section').style.display, log: w.log }];
    },
    async 'F9h Scanner kurz nach dem Start verlassen: der verspätete Hinweis „Bereit“ kommt nicht mehr, das Wartebild eines neuen Starts bleibt'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.bis(tryStartCamera());
      stopCamera();
      initScanner(); await w.takt();                    // neuer Start, die Anfrage bleibt offen
      const n0 = w.log.length;
      await w.takt(1600);                               // der Zeitgeber des ERSTEN Starts (1400 ms) ist durch
      const spaet = w.log.slice(n0);
      const ok = !spaet.some(x => /^STATUS/.test(x) || x === 'LADEN-WEG') && !w.el('sr-loading').classList.contains('hidden') && w.wartend.length === 1;
      stopCamera();
      return [ok, { spaet, wartend: w.wartend.length }];
    },
    async 'F10 Scanner verlassen, während ein Objektiv öffnet und scheitert: kein zweiter Versuch, das vorige wird NICHT angefragt, keine Kamera, kein Satz'() {
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: (d) => d === 'weit' ? 'NotReadableError' : null }); await w.start();
      const p = gsKam.linse(1); await w.takt();
      stopCamera(); _gsCurrentTab = 'home';
      const n0 = w.gums().length;
      await w.loese(0); const r = await w.bis(p); await w.takt(200);
      return [r === false && w.gums().length === n0 && w.live().length === 0 && w.stream() === null && !w.toasts().length && !w.karten().length, { r, g: w.gums(), live: w.live(), t: w.toasts() }];
    },
    async 'F10b Verlassen während eines Objektivwechsels und SOFORT zurück: der neue Start wartet auf den alten Wechsel — nie zwei Anfragen zugleich, danach genau die Rückkamera'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      const p = gsKam.linse(2); await w.takt();
      stopCamera(); const q = tryStartCamera(); await w.takt(); await w.takt();
      const offen = w.wartend.length, wer = w.wartend.map(x => x.dev).join();
      await w.bis(Promise.all([p, q])); await gsKam.bereit(0);
      return [offen === 1 && wer === 'tele' && w.flugMax() === 1 && w.live().length === 1 && /^haupt#/.test(w.stream()) && w.bild().an === 'Linse 1', { offen, wer, flug: w.flugMax(), live: w.live(), s: w.stream() }];
    },
    async 'F10c … antwortet der alte Wechsel NIE, startet die Kamera trotzdem (nach der Frist), und der späte Stream wird geschlossen'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      GS_KAM_NACHLAUF_MS = 60;
      const p = gsKam.linse(2); await w.takt();
      stopCamera(); const q = tryStartCamera(); await w.takt(150);
      const offen = w.wartend.map(x => x.dev).join();
      await w.loese(1); await q; const mitten = { s: w.stream(), live: w.live().length };
      await w.loese(0); await p; await w.takt();
      return [offen === 'tele,haupt' && /^haupt#/.test(mitten.s) && mitten.live === 1 && w.live().length === 1 && w.stream() === w.live()[0] && w.shared() === w.stream(), { offen, mitten, live: w.live(), s: w.stream(), sh: w.shared() }];
    },
    async 'F10e … und der ZWEITE Wiedereintritt wartet nicht noch einmal: er fragt im selben Aufrufstapel an; der späte Stream des alten Wechsels wird weiter geschlossen (K1)'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      GS_KAM_NACHLAUF_MS = 60;
      const p = gsKam.linse(2); await w.takt();
      stopCamera(); tryStartCamera(); await w.takt(150);          // erster Wiedereintritt: der Nachlauf läuft ab, dann fragt er an
      const erster = w.wartend.map(x => x.dev).join();
      stopCamera();                                                // wieder hinaus …
      GS_KAM_NACHLAUF_MS = 2000;                                   // die echte Frist: ein zweites Warten fiele auf
      const n0 = w.gums().length;
      const q = tryStartCamera();                                  // … und zurück
      const sofort = w.gums().length - n0;                         // synchron, bevor irgendein await läuft
      const offen = w.wartend.map(x => x.dev).join();
      await w.loese(2); await q; const mitten = { s: w.stream(), live: w.live().length };
      await w.loese(0); await p; await w.takt();                   // der alte Wechsel antwortet doch noch
      while (w.wartend.length) await w.loese(0);                   // und der überholte erste Wiedereintritt
      await w.takt(20);
      const ok = erster === 'tele,haupt' && sofort === 1 && offen === 'tele,haupt,haupt' && /^haupt#/.test(mitten.s) && mitten.live === 1
        && w.live().length === 1 && w.stream() === w.live()[0] && w.stream() === mitten.s && w.shared() === w.stream();
      return [ok, { erster, sofort, offen, mitten, live: w.live(), s: w.stream(), sh: w.shared() }];
    },
    async 'F10f Wiedereintritt WÄHREND des Nachlaufs: EINE Frist je altem Wechsel — der zweite Start wartet den Rest ab, nicht noch einmal die ganze (K1)'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      GS_KAM_NACHLAUF_MS = 600;
      const p = gsKam.linse(2); await w.takt();
      stopCamera(); tryStartCamera(); await w.takt(200);           // der Nachlauf (600 ms) läuft seit 200 ms
      const vorher = w.wartend.map(x => x.dev).join();
      stopCamera(); const n0 = w.gums().length;
      const q = tryStartCamera();
      const sofort = w.gums().length - n0;                         // noch im Nachlauf: nicht sofort
      await w.takt(500);                                           // 700 ms nach dem Beginn: die EINE Frist (600) ist um — eine zweite liefe bis 800
      const nach = w.gums().length - n0;
      await w.bis(Promise.all([p, q])); await w.takt();
      const ok = vorher === 'tele' && sofort === 0 && nach === 1 && w.live().length === 1 && /^haupt#/.test(w.stream()) && w.shared() === w.stream();
      return [ok, { vorher, sofort, nach, live: w.live(), s: w.stream() }];
    },
    async 'F10d Der GEWÖHNLICHE Start fragt die Kamera im selben Aufrufstapel an — kein Warten davor (v32.34)'() {
      const w = welt({ geraete: android, capsVon: () => ({}) });
      const vorher = w.gums().length;
      const p = tryStartCamera();
      const sofort = w.gums().length - vorher;          // synchron, bevor irgendein await läuft
      await w.bis(p);
      return [sofort === 1 && w.live().length === 1, { sofort, g: w.gums() }];
    },
    async 'F26 Auslöser WÄHREND eines Objektivwechsels (das letzte Bild der alten Kamera steht noch im <video>): kein Scan, kein Foto in der Sammlung, ein Satz in der Statuszeile; NACH dem Wechsel löst er aus (K2)'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      const a = ausloeser(w);
      try {
        const p = gsKam.linse(1); await w.takt();                // die alte Kamera ist zu, die Anfrage für die neue ist offen
        const offen = w.wartend.length, standbild = !!w.video.srcObject, n0 = w.log.length;
        await shutterAndScan(); await gsCaptureMultiShot(); await w.takt();
        const mitten = { scans: a.scans(), shots: a.shots(), status: w.log.slice(n0).filter(x => /^STATUS/.test(x)), live: w.live().length };
        const r = await w.bis(p); await gsKam.bereit(0);
        await shutterAndScan();
        const ok = offen === 1 && standbild && mitten.scans === 0 && mitten.shots === 0 && mitten.live === 0
          && mitten.status.length === 2 && mitten.status.every(x => x === 'STATUS Objektiv wird gewechselt … gleich noch einmal tippen.')
          && r === true && /^weit#/.test(w.stream()) && a.scans() === 1;
        return [ok, { offen, standbild, mitten, r, s: w.stream(), danach: a.scans() }];
      } finally { a.ende(); }
    },
    async 'F26b … ebenso während „Wechseln“ (Front/Rück) und während eines Starts: kein Scan, ein Satz; danach löst er aus (K2)'() {
      const w = welt({ geraete: android, capsVon: () => ({}), seiteVon: seite }); await w.start();
      const a = ausloeser(w);
      try {
        const p = gsToggleCamera(); await w.takt();
        const n0 = w.log.length;
        await shutterAndScan(); await w.takt();
        const seiteMitten = { scans: a.scans(), status: w.log.slice(n0).filter(x => /^STATUS/.test(x)), anfragen: w.wartend.length };
        const t = await w.bis(p); await gsKam.bereit(0);
        await shutterAndScan(); const nachSeite = a.scans();
        stopCamera(); const q = tryStartCamera(); await w.takt();   // ein Start, dessen Anfrage offen ist
        const n1 = w.log.length, g1 = w.gums().length;
        await shutterAndScan(); await w.takt();
        const startMitten = { scans: a.scans(), status: w.log.slice(n1).filter(x => /^STATUS/.test(x)), neueAnfragen: w.gums().length - g1 };
        await w.bis(q);
        await shutterAndScan();
        const satz = 'STATUS Die Kamera wird gerade geöffnet … gleich noch einmal tippen.';
        const ok = seiteMitten.scans === 0 && seiteMitten.anfragen === 1 && seiteMitten.status.join() === satz && t === true && nachSeite === 1
          && startMitten.scans === 1 && startMitten.neueAnfragen === 0 && startMitten.status.join() === satz && a.scans() === 2 && w.live().length === 1;
        return [ok, { seiteMitten, t, nachSeite, startMitten, danach: a.scans(), live: w.live() }];
      } finally { a.ende(); }
    },
    async 'F26c Der Wechsel beginnt, WÄHREND der Auslöser schon auf das erste Bild wartet: auch dann kein Scan (die Sperre an der Aufnahme selbst) (K2)'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      const a = ausloeser(w);
      try {
        Object.defineProperty(w.video, 'readyState', { configurable: true, get: () => 0 });   // noch kein Bild: der Auslöser wartet
        const s = shutterAndScan(); await w.takt(30);
        const p = gsKam.linse(1); await w.takt();                // jetzt beginnt der Wechsel
        Object.defineProperty(w.video, 'readyState', { configurable: true, get: () => 4 });   // „Bild da“ — aber es ist das der alten Kamera
        await s;
        const mitten = { scans: a.scans(), offen: w.wartend.length };
        await w.bis(p);
        return [mitten.scans === 0 && mitten.offen === 1 && a.scans() === 0, { mitten, danach: a.scans() }];
      } finally { a.ende(); }
    },
    async 'F26d Auslöser, während linse() noch VOR dem Schliessen steht und dann OHNE Wechsel zurückkehrt (Geräteliste wird neu gelesen, getippt ist die laufende Linse · „Kamera immer neu abfragen“, Antwort „Nicht jetzt“): kein Scan, die Kamera läuft, der Satz VERSCHWINDET nach seiner Dauer; danach löst der Auslöser aus'() {
      const fade = async (w) => { for (let i = 0; i < 20; i++) { if (w.el('scan-status').classList.contains('fade-out')) return true; await w.takt(100); } return false; };
      const zeile = (w) => w.el('scan-status').textContent.trim();
      const SATZ = 'Objektiv wird gewechselt … gleich noch einmal tippen.';
      // Lage A: nach einem gescheiterten Wechsel (die Kennung gibt es nicht) liest die App die Geräteliste neu — und die Liste kommt spät
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: (d) => d === 'tele' ? 'OverconstrainedError' : null }); await w.start();
      gsKam.aufklappen();
      GS_KAM_AUSLOESER_SATZ_MS = 200;
      const a = ausloeser(w);
      const frage = window.gsConfirmModal;
      try {
        const listen = [];
        window.__kc.geraete = () => { w.gelesen++; return new Promise(r => listen.push(() => r(w.geraete))); };   // enumerateDevices antwortet erst, wenn der Fall es sagt
        const r0 = await w.bis(gsKam.linse(2)); await w.takt();   // tele scheitert, haupt läuft wieder; bereit() liest die Liste neu (offen)
        const p = gsKam.linse(0); await w.takt();                 // die LAUFENDE Linse — linse() wartet auf die Liste, die Kamera läuft
        const A = { r0, offeneListen: listen.length, belegt: _gsKamBelegt(), live: w.live().length };
        await shutterAndScan(); await w.takt();
        A.scans = a.scans(); A.satz = zeile(w); A.zeitgeber = !!window._gsScanStatusFadeTimer;
        listen.splice(0).forEach(f => f());
        A.r = await p; await w.takt();
        A.nach = { belegt: _gsKamBelegt(), live: w.live().length, satz: zeile(w), s: w.stream() };
        A.weg = await fade(w);
        await shutterAndScan(); A.danach = a.scans();
        // Lage B: „Kamera immer neu abfragen“ — die Frage steht, der Auslöser wird getippt, die Antwort ist „Nicht jetzt“
        const w2 = welt({ geraete: android, capsVon: () => ({}), immerFragen: true }); await w2.start();
        gsKam.aufklappen();
        GS_KAM_AUSLOESER_SATZ_MS = 200;
        let antworte = null;
        window.gsConfirmModal = () => new Promise(r => { antworte = r; });
        const n0 = a.scans();
        const p2 = gsKam.linse(1); for (let i = 0; i < 50 && !antworte; i++) await w2.takt();
        const B = { frageSteht: !!antworte, belegt: _gsKamBelegt(), live: w2.live().length };
        await shutterAndScan(); await w2.takt();
        B.scans = a.scans() - n0; B.satz = zeile(w2); B.zeitgeber = !!window._gsScanStatusFadeTimer;
        if (antworte) antworte(false);
        B.r = await p2; await w2.takt();
        B.nach = { belegt: _gsKamBelegt(), live: w2.live().length, s: w2.stream(), anfragen: w2.gums().length };
        B.weg = await fade(w2);
        window.gsConfirmModal = frage;
        // Gegenrichtung: hat der Wechsel die Kamera WIRKLICH geschlossen, bleibt der Satz stehen, bis der Wechsel endet
        const w3 = welt({ geraete: android, capsVon: () => ({}) }); await w3.start();
        GS_KAM_AUSLOESER_SATZ_MS = 200;
        const p3 = gsKam.linse(1); await w3.takt();
        const C = { offen: w3.wartend.length, live: w3.live().length };
        await shutterAndScan(); await w3.takt();
        C.satz = zeile(w3); C.zeitgeber = !!window._gsScanStatusFadeTimer;
        await w3.takt(600);                                       // dreimal die Dauer: er steht noch
        C.steht = !w3.el('scan-status').classList.contains('fade-out') && zeile(w3) === SATZ;
        C.r = await w3.bis(p3); C.danach = zeile(w3);
        const ok = A.r0 === false && A.offeneListen >= 1 && A.belegt && A.live === 1 && A.scans === 0 && A.satz === SATZ && A.zeitgeber
          && A.r === false && !A.nach.belegt && A.nach.live === 1 && /^haupt#/.test(A.nach.s) && A.nach.satz === SATZ && A.weg && A.danach === 1
          && B.frageSteht && B.belegt && B.live === 1 && B.scans === 0 && B.satz === SATZ && B.zeitgeber
          && B.r === false && !B.nach.belegt && B.nach.live === 1 && /^haupt#/.test(B.nach.s) && B.nach.anfragen === 1 && B.weg
          && C.offen === 1 && C.live === 0 && C.satz === SATZ && !C.zeitgeber && C.steht && C.r === true && /Linse 2/.test(C.danach);
        return [ok, { A, B, C }];
      } finally { a.ende(); window.gsConfirmModal = frage; window.__kc.geraete = null; }
    },
    async 'F28 Ein Objektivwechsel DIESER Sitzung antwortet nie: nach der Frist das Fehlerbild „Die Kamera antwortet nicht“ mit „Kamera erneut öffnen“ — keine Bedienelemente, Statuszeile leer, der Riegel frei; „erneut öffnen“ fragt sofort an; antwortet der alte danach doch, bleibt es EINE Kamera (K4)'() {
      const w = welt({ geraete: android, capsVon: zoomNurHaupt }); await w.start();
      gsKam.aufklappen();
      GS_KAM_WECHSEL_FRIST_MS = 300;
      const zeile = () => w.el('scan-status').textContent.trim();
      const p = gsKam.linse(1); await w.takt();
      const vor = { belegt: _gsKamBelegt(), status: zeile(), offen: w.wartend.length, karten: w.karten().length };
      await w.takt(500);                                         // die Frist ist um — die Anfrage ist weiter offen
      const b = w.bild();
      const nach = { belegt: _gsKamBelegt(), status: zeile(), karten: w.karten().join(), kt: w.kartenText(), upload: w.el('upload-section').style.display,
        cam: w.el('cam-section').style.display, retry: w.el('sr-retry-cam').style.display, live: w.live().length, s: w.stream(), ohneBild: w.video.srcObject === null, offen: w.wartend.length };
      const n0 = w.gums().length;
      w.el('sr-retry-cam').click();                              // der echte Knopf → initScanner → tryStartCamera
      const sofort = w.gums().length - n0;                       // synchron: kein Nachlauf auf den hängenden Wechsel
      await w.loese(1); await w.takt(20);                        // die NEUE Anfrage antwortet
      const neu = { s: w.stream(), live: w.live().length };
      await w.loese(0); const r = await p; await w.takt(20);     // … und der alte Wechsel antwortet doch noch
      const ende = { r, s: w.stream(), live: w.live(), sh: w.shared(), karten: w.karten().length, cam: w.el('cam-section').style.display };
      stopCamera();
      const ok = vor.belegt && vor.status === 'Objektiv wird gewechselt …' && vor.offen === 1 && vor.karten === 0
        && !nach.belegt && nach.status === '' && nach.karten === 'Die Kamera antwortet nicht' && nach.kt === 'Die Kamera antwortet nicht' && nach.upload === 'block' && nach.cam === 'none'
        && nach.retry === 'block' && nach.live === 0 && nach.s === null && nach.ohneBild && nach.offen === 1 && !b.pille && b.knoepfe === 0
        && sofort === 1 && /^haupt#/.test(neu.s) && neu.live === 1
        && ende.r === false && ende.s === neu.s && ende.live.length === 1 && ende.live[0] === neu.s && ende.sh === neu.s && ende.karten === 1 && ende.cam !== 'none';
      return [ok, { vor, nach, b, sofort, neu, ende }];
    },
    async 'F28b … antwortet die Kamera NACH der Frist mit Ja, und seither ist NICHTS geschehen (das Fehlerbild steht, der Scanner ist der Bildschirm): sie wird übernommen — DIESES Objektiv läuft, das Fehlerbild ist weg, genau EIN laufender Track, keine weitere Anfrage, „✓“ in der Statuszeile; stopCamera findet sie (spätes Ja)'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      gsKam.aufklappen();
      GS_KAM_WECHSEL_FRIST_MS = 300;
      const p = gsKam.linse(1); await w.takt(500);
      const vor = { karte: w.karten().join(), cam: w.el('cam-section').style.display, upload: w.el('upload-section').style.display, live: w.live().length, belegt: _gsKamBelegt(), marke: !!_gsKamSpaet, offen: w.wartend.length };
      const g0 = w.gums().length;
      await w.loese(0); const r = await p; await gsKam.bereit(0); await w.takt(20);   // jetzt: Erlauben
      const b = w.bild();
      const nach = { r, s: w.stream(), sh: w.shared(), live: w.live(), cam: w.el('cam-section').style.display, upload: w.el('upload-section').style.display,
        status: w.el('scan-status').textContent.trim(), belegt: _gsKamBelegt(), marke: !!_gsKamSpaet, anfragen: w.gums().length - g0, quelle: w.video.srcObject === stream,
        karten: w.karten().length, idx: gsKam._idx(), streams: w.streams.length };
      stopCamera();
      const zu = w.live().length;
      const ok = vor.karte === 'Die Kamera antwortet nicht' && vor.cam === 'none' && vor.upload === 'block' && vor.live === 0 && !vor.belegt && vor.marke && vor.offen === 1
        && nach.r === true && /^weit#2$/.test(nach.s) && nach.sh === nach.s && nach.live.length === 1 && nach.live[0] === nach.s && nach.cam !== 'none' && nach.upload === 'none'
        && nach.status === '✓ Linse 2' && !nach.belegt && !nach.marke && nach.anfragen === 0 && nach.quelle && nach.karten === 1 && nach.idx === 1 && nach.streams === 2
        && b.knoepfe === 3 && b.an === 'Linse 2' && zu === 0;
      return [ok, { vor, nach, b, zu }];
    },
    async 'F28f Spätes Ja, aber seither ist ETWAS geschehen — dann bleibt es beim Schliessen: Scanner verlassen (angehalten) · der Scanner ist nicht mehr der Bildschirm · die App ist im Hintergrund · ein Scan wurde begonnen · das Fehlerbild steht nicht mehr: je 0 laufende Tracks, kein „✓“, kein Satz, keine Anfrage (nie eine Kamera ohne Scanner)'() {
      const lage = async (stoer) => {
        const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
        GS_KAM_WECHSEL_FRIST_MS = 300;
        const p = gsKam.linse(1); await w.takt(500);
        const hergestellt = w.karten().join() === 'Die Kamera antwortet nicht' && !!_gsKamSpaet && w.wartend.length === 1 && w.live().length === 0;
        const auf = stoer(w);
        const n0 = w.log.length, g0 = w.gums().length;
        await w.loese(0); const r = await p; await w.takt(20);
        const e = { hergestellt, r, live: w.live().length, s: w.stream(), sh: w.shared(), streams: w.streams.length, anfragen: w.gums().length - g0,
          laut: w.log.slice(n0).filter(x => /^(STATUS|TOAST|FEHLERKARTE|LADEN)/.test(x)) };
        if (typeof auf === 'function') auf();
        return e;
      };
      const L = {
        verlassen: await lage(() => { stopCamera(); }),
        andererTab: await lage(() => { _gsCurrentTab = 'home'; return () => { _gsCurrentTab = 'scanner'; }; }),
        hintergrund: await lage(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); return () => { delete document.hidden; }; }),
        scanBegonnen: await lage(() => { _gsScanNr++; }),                                  // gestellt: so zählt analyzeImage als Erstes (ein hochgeladenes Foto)
        fehlerbildWeg: await lage((w) => { w.el('upload-section').style.display = 'none'; }),   // gestellt: etwas anderes hat das Fehlerbild weggenommen
      };
      const gut = (x) => x.hergestellt && x.r === false && x.live === 0 && x.s === null && x.sh === null && x.streams === 2 && x.anfragen === 0 && !x.laut.length;
      return [Object.keys(L).every(k => gut(L[k])), L];
    },
    async 'F28g Spätes Ja, aber „Kamera erneut öffnen“ ist schon getippt: (1) der alte Wechsel antwortet, WÄHREND der neue Start noch anfragt → sein Stream wird geschlossen; danach läuft genau EIN Track, der des neuen Starts; (2) der neue Start SCHEITERT, dann antwortet der alte → geschlossen, das Fehlerbild des Starts bleibt'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      GS_KAM_WECHSEL_FRIST_MS = 300;
      const p = gsKam.linse(1); await w.takt(500);
      const marke0 = !!_gsKamSpaet;
      w.el('sr-retry-cam').click();                              // der echte Knopf → initScanner → tryStartCamera
      await w.takt();
      const offen = w.wartend.map(x => x.dev).join();
      await w.loese(0); const r = await p; await w.takt(20);     // der ALTE Wechsel antwortet zuerst — der neue Start fragt noch an
      const mitten = { r, live: w.live().length, s: w.stream(), offen: w.wartend.length };
      await w.loese(0); await w.takt(50);                        // jetzt antwortet der neue Start
      const e1 = { marke0, offen, mitten, s: w.stream(), live: w.live(), sh: w.shared(), cam: w.el('cam-section').style.display, streams: w.streams.length };
      let kaputt = false;
      const w2 = welt({ geraete: android, capsVon: () => ({}), scheitert: (d) => (kaputt && d === 'haupt') ? 'NotReadableError' : null }); await w2.start();
      GS_KAM_WECHSEL_FRIST_MS = 300;
      const p2 = gsKam.linse(1); await w2.takt(500);
      kaputt = true;
      w2.el('sr-retry-cam').click();
      for (let i = 0; i < 60 && w2.karten().length < 2; i++) { await w2.takt(); const j = w2.wartend.findIndex(x => x.dev === 'haupt'); if (j >= 0) await w2.loese(j); }
      const startKarte = w2.karten().slice(-1)[0], k0 = w2.karten().length;
      await w2.loese(0); const r2 = await p2; await w2.takt(20);
      const e2 = { startKarte, k0, r2, live: w2.live().length, s: w2.stream(), kt: w2.kartenText(), karten: w2.karten().length, cam: w2.el('cam-section').style.display };
      const ok = e1.marke0 && e1.offen === 'weit,haupt' && mitten.r === false && mitten.live === 0 && mitten.s === null && mitten.offen === 1
        && /^haupt#3$/.test(e1.s) && e1.live.length === 1 && e1.live[0] === e1.s && e1.sh === e1.s && e1.cam !== 'none' && e1.streams === 3
        && e2.startKarte === 'Kamera wird bereits verwendet' && e2.k0 === 2 && e2.r2 === false && e2.live === 0 && e2.s === null && e2.kt === 'Kamera wird bereits verwendet' && e2.karten === 2 && e2.cam === 'none';
      return [ok, { e1, e2 }];
    },
    async 'F28h Das späte Ja gehört EINEM Wechsel und weicht jedem neueren Vorgang: (1) ein Wechsel einer FRÜHEREN Sitzung antwortet, während das Fehlerbild eines späteren steht → geschlossen, der spätere wird danach übernommen; (2) inzwischen öffnet ein neuer Wechsel (direkt gerufen) → das alte Ja wird geschlossen; (3) inzwischen läuft eine Kamera → sie bleibt (nie zwei laufende Tracks)'() {
      // (1) W0 hängt, Scanner verlassen und zurück, W1 hängt bis zur Frist — dann antwortet erst W0, dann W1
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      GS_KAM_NACHLAUF_MS = 50;
      const p0 = gsKam.linse(1); await w.takt();                 // W0 (weit): Anfrage offen, Frist 8 s
      stopCamera();
      const q = tryStartCamera(); await w.takt(150);             // wiederkommen: der Start wartet höchstens 50 ms auf W0
      const j = w.wartend.findIndex(x => x.dev === 'haupt'); if (j >= 0) await w.loese(j);
      await q; await gsKam.bereit(0);
      const lief = w.stream();
      GS_KAM_WECHSEL_FRIST_MS = 300;
      const p1 = gsKam.linse(2); await w.takt(500);              // W1 (tele): Frist um → Fehlerbild, Marke für W1
      const stand = { karte: w.karten().join(), offen: w.wartend.map(x => x.dev).join(), marke: !!_gsKamSpaet };
      await w.loese(0); const r0 = await p0; await w.takt(20);   // W0 antwortet (ein sehr spätes Ja einer früheren Sitzung)
      const nachW0 = { r0, live: w.live().length, s: w.stream(), karten: w.karten().length, cam: w.el('cam-section').style.display };
      await w.loese(0); const r1 = await p1; await gsKam.bereit(0); await w.takt(20);
      const nachW1 = { r1, s: w.stream(), live: w.live(), an: w.bild().an };
      // (2) nach der Frist öffnet schon ein neuer Wechsel dieser Sitzung (gsToggleCamera direkt gerufen — im Fehlerbild gibt es dafür keinen Knopf)
      const w2 = welt({ geraete: android, capsVon: () => ({}), seiteVon: seite }); await w2.start();
      GS_KAM_WECHSEL_FRIST_MS = 300;
      const a = gsKam.linse(1); await w2.takt(500);
      GS_KAM_WECHSEL_FRIST_MS = 8000;
      const t = gsToggleCamera(); await w2.takt();
      const offen2 = w2.wartend.map(x => x.dev).join();
      await w2.loese(0); const ra = await a; await w2.takt(20);  // das alte Ja
      const mitten2 = { ra, live: w2.live().length, s: w2.stream() };
      await w2.loese(0); const rt = await t; await w2.takt(20);
      const ende2 = { rt, s: w2.stream(), live: w2.live() };
      // (3) … und der neue Wechsel ist schon FERTIG: seine Kamera läuft, wenn das alte Ja kommt
      const w3 = welt({ geraete: android, capsVon: () => ({}), seiteVon: seite }); await w3.start();
      GS_KAM_WECHSEL_FRIST_MS = 300;
      const a3 = gsKam.linse(1); await w3.takt(500);
      GS_KAM_WECHSEL_FRIST_MS = 8000;
      const t3 = gsToggleCamera(); await w3.takt();
      await w3.loese(1); const rt3 = await t3; await w3.takt(20);   // der neue antwortet zuerst
      const laeuft3 = w3.stream();
      await w3.loese(0); const ra3 = await a3; await w3.takt(20);   // dann das alte Ja
      const ende3 = { rt3, laeuft3, ra3, s: w3.stream(), live: w3.live(), sh: w3.shared() };
      stopCamera();
      const ok = /^haupt#/.test(lief) && stand.karte === 'Die Kamera antwortet nicht' && stand.offen === 'weit,tele' && stand.marke
        && nachW0.r0 === false && nachW0.live === 0 && nachW0.s === null && nachW0.karten === 1 && nachW0.cam === 'none'
        && nachW1.r1 === true && /^tele#/.test(nachW1.s) && nachW1.live.length === 1 && nachW1.live[0] === nachW1.s && nachW1.an === 'Linse 3'
        && offen2 === 'weit,front' && mitten2.ra === false && mitten2.live === 0 && mitten2.s === null && ende2.rt === true && /^front#/.test(ende2.s) && ende2.live.length === 1 && ende2.live[0] === ende2.s
        && ende3.rt3 === true && /^front#/.test(ende3.laeuft3) && ende3.ra3 === false && ende3.s === ende3.laeuft3 && ende3.live.length === 1 && ende3.live[0] === ende3.laeuft3 && ende3.sh === ende3.laeuft3;
      return [ok, { lief, stand, nachW0, nachW1, offen2, mitten2, ende2, ende3 }];
    },
    async 'F28c … SCHEITERT die Anfrage nach der Frist: kein zweiter Versuch, das vorige Objektiv wird nicht angefragt, das Fehlerbild bleibt, wie es ist (K4)'() {
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: (d) => d === 'weit' ? 'NotReadableError' : null }); await w.start();
      GS_KAM_WECHSEL_FRIST_MS = 300;
      const p = gsKam.linse(1); await w.takt(500);
      const g0 = w.gums().length;
      await w.loese(0); const r = await p; await w.takt(100);
      const ok = r === false && w.gums().length === g0 && w.wartend.length === 0 && w.karten().join() === 'Die Kamera antwortet nicht' && w.kartenText() === 'Die Kamera antwortet nicht'
        && w.live().length === 0 && !w.toasts().length;
      return [ok, { r, g: w.gums(), k: w.karten(), kt: w.kartenText(), t: w.toasts() }];
    },
    async 'F28d „Wechseln“ (Front/Rück) antwortet nicht: dieselbe Frist, dasselbe Fehlerbild — und ein spätes Ja danach öffnet die Frontkamera (das Fehlerbild weg, EIN Track); nach einem Anhalten zeigt die Frist NICHTS, und ausserhalb des Scanners hält sie nur an, ein spätes Ja wird dort geschlossen (K4, spätes Ja)'() {
      const w = welt({ geraete: android, capsVon: () => ({}), seiteVon: seite }); await w.start();
      GS_KAM_WECHSEL_FRIST_MS = 300;
      const p = gsToggleCamera(); await w.takt();
      const vor = _gsKamBelegt();
      await w.takt(500);
      const a = { belegt: _gsKamBelegt(), k: w.karten().join(), retry: w.el('sr-retry-cam').style.display, live: w.live().length };
      await w.loese(0); const r = await p; await w.takt(20);
      const spaet = { r, live: w.live().length, f: window._gsCamFacing, t: w.toasts().join(), s: w.stream(), cam: w.el('cam-section').style.display, upload: w.el('upload-section').style.display, belegt: _gsKamBelegt() };
      // zweite Lage: die Kamera-Sitzung wurde ANGEHALTEN, während die Anfrage hängt — die Frist gehört dann niemandem mehr
      const w2 = welt({ geraete: android, capsVon: () => ({}) }); await w2.start();
      GS_KAM_WECHSEL_FRIST_MS = 300;
      gsKam.linse(1); await w2.takt();
      stopCamera();
      await w2.takt(500);
      const weg = { k: w2.karten().length, upload: w2.el('upload-section').style.display, live: w2.live().length };
      // dritte Lage: der Scanner ist nicht mehr der Bildschirm, ohne dass jemand angehalten hat — die Frist hält an und zeigt nichts
      const w3 = welt({ geraete: android, capsVon: () => ({}) }); await w3.start();
      GS_KAM_WECHSEL_FRIST_MS = 300;
      const p3 = gsKam.linse(1); await w3.takt();
      _gsCurrentTab = 'home';
      await w3.takt(500);
      const fort = { k: w3.karten().length, upload: w3.el('upload-section').style.display, belegt: _gsKamBelegt() };
      await w3.loese(0); await p3; await w3.takt(20);
      fort.live = w3.live().length; fort.s = w3.stream();
      const ok = vor && !a.belegt && a.k === 'Die Kamera antwortet nicht' && a.retry === 'block' && a.live === 0
        && spaet.r === true && spaet.live === 1 && /^front#2$/.test(spaet.s) && spaet.f === 'user' && spaet.t === '🤳 Front-Kamera aktiv' && spaet.cam !== 'none' && spaet.upload === 'none' && !spaet.belegt
        && weg.k === 0 && weg.upload !== 'block' && weg.live === 0
        && fort.k === 0 && fort.upload !== 'block' && !fort.belegt && fort.live === 0 && fort.s === null;
      return [ok, { vor, a, spaet, weg, fort }];
    },
    async 'F28e Gegenrichtung: JEDE Anfrage hat ihre eigene Frist — ein Wechsel aus drei langsamen Anfragen (länger als die Frist) kommt an, und eine laufende Kamera hält die Frist danach nicht an (K4)'() {
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: (d) => d === 'tele' ? 'NotReadableError' : null }); await w.start();
      GS_KAM_WECHSEL_FRIST_MS = 600;
      const p = gsKam.linse(2);
      for (let i = 0; i < 3; i++) { await w.takt(350); await w.loese(0); }   // tele, tele, haupt — je 350 ms, zusammen über 1 s
      const r = await p; await gsKam.bereit(0);
      const gleich = { r, s: w.stream(), live: w.live().length, t: w.toasts().join(), k: w.karten().length, g: w.gums().join() };
      await w.takt(800);                                         // weit über die Frist hinaus
      const ok = gleich.r === false && /^haupt#/.test(gleich.s) && gleich.live === 1 && gleich.t === 'Linse 3 liess sich nicht öffnen. Linse 1 läuft wieder.' && gleich.k === 0
        && gleich.g === 'haupt,tele,tele,haupt' && w.live().length === 1 && w.stream() === gleich.s && !w.karten().length && w.bild().knoepfe === 3;
      return [ok, { gleich, live: w.live(), s: w.stream(), k: w.karten() }];
    },
    async 'F11 Kamera endet von aussen (Erlaubnis entzogen, andere App): kein Standbild — Bedienelemente weg, Fehlerbild „unterbrochen“, KEINE Kamera-Anfrage von selbst'() {
      const w = welt({ geraete: android, capsVon: zoomNurHaupt }); await w.start();
      const n0 = w.gums().length;
      w.streams[0].getTracks()[0]._ende(); await w.takt(); await w.takt();
      const b = w.bild();
      const ok = w.stream() === null && w.video.srcObject === null && !b.pille && b.knoepfe === 0 && w.karten().join() === 'Die Kamera wurde unterbrochen'
        && w.kartenText() === 'Die Kamera wurde unterbrochen' && w.el('upload-section').style.display === 'block' && w.el('sr-retry-cam').style.display === 'block' && w.gums().length === n0;
      return [ok, { s: w.stream(), b, k: w.karten(), g: w.gums() }];
    },
    async 'F11b … ein alter, ersetzter Stream löst nichts aus; im Hintergrund wird still angehalten (kein Fehlerbild)'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      const alt = w.streams[0].getTracks()[0];
      await w.tipp(1);
      alt._h.forEach(f => f()); await w.takt();
      const still = /^weit#/.test(w.stream()) && !w.karten().length;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      w.streams[1].getTracks()[0]._ende(); await w.takt();
      delete document.hidden;
      return [still && w.stream() === null && !w.karten().length && w.live().length === 0, { still, s: w.stream(), k: w.karten() }];
    },
    async 'F12 Front und zurück: vor der Frontkamera keine Leiste; zurück ist markiert, was LÄUFT, und ein Tipp auf Tele öffnet Tele'() {
      const w = welt({ geraete: android, capsVon: () => ({}), seiteVon: seite }); await w.start();
      await w.tipp(2);
      const t1 = await w.bis(gsToggleCamera()); await gsKam.bereit(0);
      const vorn = { facing: window._gsCamFacing, b: w.bild(), live: w.live().length };
      const t2 = await w.bis(gsToggleCamera()); await gsKam.bereit(0);
      const zurueck = { idx: gsKam._idx(), s: w.stream(), an: w.bild().an, facing: window._gsCamFacing };
      const r = await w.tipp(2);
      const ok = t1 === true && t2 === true && vorn.facing === 'user' && vorn.b.knoepfe === 0 && vorn.live === 1 && zurueck.idx === 0 && zurueck.an === 'Linse 1' && zurueck.facing === 'environment'
        && r === true && /^tele#/.test(w.stream()) && w.live().length === 1 && w.flugMax() === 1;
      return [ok, { t1, t2, vorn, zurueck, r, s: w.stream() }];
    },
    async 'F12b Gerät ohne Frontkamera („ideal“ liefert wieder die Rückkamera): die Leiste bleibt, kein „Front-Kamera aktiv“, ein ehrlicher Satz'() {
      const w = welt({ geraete: android, capsVon: () => ({}), seiteVon: seite, frontGibt: 'haupt' }); await w.start();
      const t1 = await w.bis(gsToggleCamera()); await gsKam.bereit(0); const b = w.bild();
      return [t1 === false && window._gsCamFacing === 'environment' && b.knoepfe === 3 && w.toasts().join() === 'Dein Gerät hat keine andere Kamera geöffnet. Die bisherige läuft weiter.' && w.live().length === 1, { t1, b, t: w.toasts(), f: window._gsCamFacing }];
    },
    async 'F12c Frontkamera geht nicht auf: die Rückkamera läuft wieder, mit Satz; geht gar keine mehr auf: Fehlerbild'() {
      let alles = false;
      const w = welt({ geraete: android, capsVon: () => ({}), seiteVon: seite, scheitert: (d) => (alles || d === 'front') ? 'NotReadableError' : null }); await w.start();
      const t1 = await w.bis(gsToggleCamera()); await gsKam.bereit(0);
      const a = { t1, s: w.stream(), f: window._gsCamFacing, t: w.toasts().slice(), k: w.karten().length, b: w.bild() };
      alles = true;
      const t2 = await w.bis(gsToggleCamera()); await w.takt();
      const ok = a.t1 === false && /^haupt#/.test(a.s) && a.f === 'environment' && a.t.join() === 'Die andere Kamera liess sich nicht öffnen. Die bisherige läuft wieder.' && a.k === 0 && a.b.knoepfe === 3
        && t2 === false && w.stream() === null && w.karten().join() === 'Kamera wird bereits verwendet' && w.el('upload-section').style.display === 'block';
      return [ok, { a, t2, k: w.karten(), s: w.stream() }];
    },
    async 'F13 Frontkamera mit fremder Beschriftung: „Caméra avant“ steht nicht in der Leiste; eine unerkannte verrät sich nach dem Öffnen, fällt hinaus, das vorige Objektiv läuft wieder, die Nummern bleiben'() {
      const fr = [
        { kind: 'videoinput', deviceId: 'front',  label: 'Caméra avant' },
        { kind: 'videoinput', deviceId: 'haupt',  label: 'Caméra arrière' },
        { kind: 'videoinput', deviceId: 'front2', label: 'カメラ 2' },
        { kind: 'videoinput', deviceId: 'weit',   label: 'Caméra arrière 3' },
      ];
      const w = welt({ geraete: fr, capsVon: () => ({}), seiteVon: seite }); await w.start();
      const ids = gsKam._linsen().map(l => l.deviceId).join(','), vor = w.bild().text;
      const r = await w.tipp(1); const b = w.bild();
      const ok = ids === 'haupt,front2,weit' && r === false && gsKam._linsen().map(l => l.deviceId).join(',') === 'haupt,weit' && window._gsCamFacing === 'environment'
        && /^haupt#/.test(w.stream()) && w.live().length === 1 && b.text === '|Linse 1|Linse 3|' && b.an === 'Linse 1'
        && w.toasts().join() === 'Linse 2 ist die Frontkamera und steht nicht mehr bei den Objektiven. Linse 1 läuft wieder.';
      return [ok, { ids, vor, r, b, t: w.toasts(), s: w.stream(), f: window._gsCamFacing }];
    },
    async 'F14 „Kamera immer neu abfragen“, Nein: EINE Frage je Tipp, kein Schliessen, kein Öffnen, die Kamera läuft weiter'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      w.st.immerFragen = true; w.st.antwort = false; const n0 = w.gums().length, s0 = w.stream();
      const r = await w.bis(gsKam.linse(1));
      const t = await w.bis(gsToggleCamera());
      return [r === false && t === false && w.st.fragen === 2 && w.gums().length === n0 && w.stream() === s0 && w.live().length === 1 && !w.toasts().length, { r, t, fragen: w.st.fragen, g: w.gums(), s: w.stream() }];
    },
    async 'F14b … Ja: EINE Frage, dann der Wechsel; scheitert er, fragt das Wiederöffnen nicht noch einmal (das Tor der App ist dabei das echte)'() {
      const w = welt({ geraete: android, capsVon: () => ({}), scheitert: (d) => d === 'tele' ? 'NotReadableError' : null }); await w.start();
      w.st.immerFragen = true; w.st.antwort = true;
      const r = await w.tipp(1); const f1 = w.st.fragen;
      const r2 = await w.tipp(2);
      return [r === true && f1 === 1 && r2 === false && w.st.fragen === 2 && /^weit#/.test(w.stream()) && window._gsKamTorFrei === false && w.live().length === 1, { r, f1, r2, fragen: w.st.fragen, s: w.stream(), frei: window._gsKamTorFrei }];
    },
    async 'F15 Die Kamera meldet ihren Zoom erst SPÄT (nach der Feststellung): die Leiste stand offen und bleibt offen, die Pille kommt von selbst dazu'() {
      const w = welt({ geraete: android, capsVon: () => ({}) });
      await w.bis(tryStartCamera()); await gsKam.bereit(2);
      const frueh = w.bild();
      // jetzt der echte Weg mit Nachfragen (ohne Versuchszahl): 12 × 120 ms, danach 250-ms-Schritte
      await gsKam.bereit(); const vor = w.bild();
      w.streams[0].getTracks()[0].getCapabilities = () => ({ zoom: { min: 1, max: 8, step: 0.1 } });
      await w.takt(700); const nach = w.bild();
      stopCamera();
      return [!frueh.pille && frueh.knoepfe === 3 && !vor.pille && vor.knoepfe === 3 && nach.pille && nach.knoepfe === 3 && !nach.kopf, { frueh, vor, nach }];
    },
    async 'F16 Frischer Start im Warten: kein Bedienelement, bis die Fähigkeiten feststehen'() {
      const caps = { an: false };
      const w = welt({ geraete: android, capsVon: (d) => caps.an ? zoomNurHaupt(d) : {} });
      await w.bis(tryStartCamera()); await w.takt(30);
      const warte = { b: w.bild(), art: gsKam.art() };
      caps.an = true; w.streams[0].getTracks()[0].getCapabilities = () => ({ zoom: { min: 1, max: 8, step: 0.1 } });
      await w.takt(400); const da = w.bild();
      stopCamera();
      return [!warte.b.pille && warte.b.knoepfe === 0 && warte.art === 'warten' && da.pille && da.knoepfe === 1 && da.kopf, { warte, da }];
    },
    async 'F17 Scanner verlassen: beide Bedienelemente sind weg (kein Knopf einer Kamera, die nicht läuft)'() {
      const w = welt({ geraete: android, capsVon: zoomNurHaupt }); await w.start();
      gsKam.aufklappen(); const vor = w.bild();
      stopCamera(); const nach = w.bild(); gsKam.anzeigen(); const nach2 = w.bild();
      return [vor.pille && vor.knoepfe === 3 && !nach.pille && nach.knoepfe === 0 && !nach2.pille && nach2.knoepfe === 0 && gsKam.art() !== 'beides', { vor, nach, nach2 }];
    },
    async 'F17b Eine Spur, die nicht mehr lebt, trägt kein Bedienelement — auch wenn niemand „Ruhe“ gesagt hat'() {
      const w = welt({ geraete: android, capsVon: ZOOM_ALLES }); await w.start();
      gsKam.aufklappen(); const vor = w.bild();
      w.streams[0].getTracks()[0].readyState = 'ended';      // ohne Ereignis, ohne Anhalten
      gsKam._setLinsen(gsKam._linsen(), 0); gsKam.anzeigen(); const nach = w.bild();
      return [vor.pille && vor.knoepfe === 3 && !nach.pille && nach.knoepfe === 0, { vor, nach }];
    },
    async 'F18 Wiedereintritt: Objektiv 3 wählen, Scanner verlassen, wiederkommen → markiert ist, was LÄUFT; der Knopf ist wieder zugeklappt; Tipp auf Objektiv 3 öffnet es'() {
      const w = welt({ geraete: android, capsVon: zoomNurHaupt }); await w.start();
      gsKam.aufklappen(); await w.tipp(2);
      stopCamera(); await w.start(); const b = w.bild();
      gsKam.aufklappen(); const r = await w.tipp(2);
      return [gsKam._linsen().length === 3 && b.kopf && /Linse 1 · 3 Objektive/.test(b.text) && b.pille && r === true && /^tele#/.test(w.stream()) && w.bild().an === 'Linse 3', { b, r, s: w.stream() }];
    },
    async 'F19 Der Stream nennt keine Kennung: nichts ist markiert („3 Objektive“), jedes Objektiv wählbar, danach ist das gewählte markiert'() {
      const w = welt({ geraete: android, capsVon: zoomNurHaupt, ohneKennung: true }); await w.start();
      const b = w.bild(); gsKam.aufklappen(); const offen = w.bild();
      const r = await w.tipp(0); const r1 = await w.tipp(1);
      return [b.kopf && b.text === '|3 Objektive ›|' && offen.an === null && r === true && r1 === true && w.bild().an === 'Linse 2' && gsKam._idx() === 1, { b, offen, r, r1, n: w.bild() }];
    },
    async 'F20 Nach dem Wechsel ist SOFORT das laufende Objektiv markiert (nicht erst, wenn die Fähigkeiten da sind)'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      const r = await w.bis(gsKam.linse(2));       // kein bereit(0) danach: bereit() wartet noch auf die Fähigkeiten
      const b = w.bild();
      stopCamera();
      return [r === true && b.knoepfe === 3 && b.an === 'Linse 3' && !b.busy, { r, b }];
    },
    async 'F21 Tastatur: wer in der Leiste steht, steht nach einem Zoom-Schritt noch darin; der Knopf nennt sich („Objektiv wählen: …“), ein Objektiv „Objektiv: Linse 2“'() {
      const w = welt({ geraete: android, capsVon: ZOOM_ALLES }); await w.start();
      const kopf = document.querySelector('#gs-linsen .scan-linse-kopf');
      const kopfName = kopf.getAttribute('aria-label'), kopfZu = kopf.getAttribute('aria-expanded');
      gsKam.aufklappen();
      const kn = document.querySelectorAll('#gs-linsen .scan-linse'); kn[1].focus();
      const vorher = document.activeElement === kn[1];
      await gsKam.schritt(+1);                          // setzen() → anzeigen(): die Leiste darf nicht neu geschrieben werden
      const derselbe = document.activeElement === kn[1] && document.body.contains(kn[1]);
      const name = kn[1].getAttribute('aria-label'), gedrueckt = [...kn].map(k => k.getAttribute('aria-pressed')).join();
      stopCamera();
      return [kopfName === 'Objektiv wählen: Linse 1 · 3 Objektive' && kopfZu === 'false' && vorher && derselbe && name === 'Objektiv: Linse 2' && gedrueckt === 'true,false,false', { kopfName, kopfZu, vorher, derselbe, name, gedrueckt }];
    },
    async 'F22 Erlaubnis im Browser entzogen (gemerkte Ablehnung): Fehlerbild „Kamera-Zugriff verweigert“, keine Kamera-Anfrage'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); window.gsPermState.camera = 'denied';
      await w.bis(tryStartCamera());
      const ok = w.karten().join() === 'Kamera-Zugriff verweigert' && w.kartenText() === 'Kamera-Zugriff verweigert' && w.gums().length === 0 && w.el('upload-section').style.display === 'block' && w.el('sr-retry-cam').style.display === 'block';
      window.gsPermState.camera = 'granted';
      return [ok, { k: w.karten(), kt: w.kartenText(), g: w.gums() }];
    },
    async 'F23 Der Start bekommt nur die Frontkamera (Rückfall {video:true}): die Seite kommt vom Gerät, keine Rückkamera-Leiste'() {
      const w = welt({ geraete: android, capsVon: () => ({}), seiteVon: seite, videoTrueGibt: 'front', scheitert: (d, c) => (c.video !== true) ? 'OverconstrainedError' : null });
      await w.start(); const b = w.bild();
      return [window._gsCamFacing === 'user' && b.knoepfe === 0 && /^front#/.test(w.stream()), { f: window._gsCamFacing, b, s: w.stream() }];
    },
    async 'F24 Schon laufende Kamera, zweiter Start: keine neue Anfrage'() {
      const w = welt({ geraete: android, capsVon: () => ({}) }); await w.start();
      const n0 = w.gums().length; await w.bis(tryStartCamera());
      return [w.video.srcObject === stream && w.gums().length === n0 && w.live().length === 1, { g: w.gums() }];
    },
    async 'F25 Fremdtext in einer Geräte-Beschriftung bleibt Text; im onclick steht nur der Zahlenindex'() {
      const boese = [{ kind: 'videoinput', deviceId: 'a', label: 'main <img src=x onerror="window.__pwned=1">' }, { kind: 'videoinput', deviceId: 'b"onclick="window.__pwned=2', label: 'tele' }];
      const w = welt({ geraete: boese, capsVon: () => ({}) }); await w.start();
      await w.takt(350);
      const reihe = w.el('gs-linsen'), kn = [...reihe.querySelectorAll('button')];
      const ok = !window.__pwned && kn.length === 2 && !reihe.querySelector('img') && kn.every((k, i) => k.getAttribute('onclick') === 'gsKam.linse(' + i + ')');
      return [ok, { pwned: window.__pwned || 0, n: kn.length, oc: kn.map(k => k.getAttribute('onclick')) }];
    },
  };
  return Object.keys(window.__kcFaelle);
}

// Node: Teil 1b fahren
async function objektive(melde, fehler) {
  const fs = require('fs');
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage();
  page.on('pageerror', e => fehler.push('Teil 1b: ' + e.message.split('\n')[0]));
  await page.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await page.addInitScript(SEED);
  await page.addInitScript(KC_UNTERBAU);
  let namen = [];
  const laden = async () => {
    await page.goto('file://' + INDEX, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForFunction(() => typeof gsKam !== 'undefined' && typeof tryStartCamera === 'function' && typeof switchTab === 'function', null, { timeout: 60000 });
    await page.waitForTimeout(2500);
    await page.evaluate(() => { document.documentElement.classList.remove('gs-preauth'); try { switchTab('scanner'); } catch (_) {} });
    await page.waitForTimeout(700);
    await page.evaluate(KC_WELT);
    namen = await page.evaluate(KC_FAELLE);
  };
  await laden();
  const frist = (p, ms, was) => Promise.race([p, new Promise((_, nein) => setTimeout(() => nein(new Error('HAENGT: ' + was + ' wurde in ' + (ms / 1000) + ' s nicht fertig')), ms))]);
  const FRISCH = process.env.GS_KC_FRISCH === '1';   // Gegenprobe gegen einen alten Stand: jede Lage auf einer frisch geladenen Seite
  for (const name of namen) {
    let ok = false, was = null, neu = false;
    if (FRISCH) { try { await frist(laden(), 120000, 'das Neuladen'); } catch (e) { melde(name, false, String(e.message)); continue; } }
    try { [ok, was] = await frist(page.evaluate((n) => window.__kcFaelle[n](), name), 20000, 'der Fall'); }
    catch (e) { was = { ausnahme: String(e && e.message || e).split('\n')[0] }; neu = true; }
    melde(name, !!ok, ok ? 'gestellte Kamera-Welt unter dem Tor der App' : JSON.stringify(was).slice(0, 900));
    if (neu) { try { await frist(laden(), 120000, 'das Neuladen'); } catch (e) { melde('Teil 1b lädt nach einem Hänger wieder', false, String(e.message)); break; } }
  }

  // ── Quelltext: EIN Schreiber von `stream` ──
  // In den Rümpfen von _gsKamStarten, gsToggleCamera und im gsKam-Block steht (Kommentare heraus) keine
  // Zuweisung an `stream` oder an den geteilten Zeiger — das tut nur _gsKamUebernehmen (und das Stoppen).
  const quelle = fs.readFileSync(INDEX, 'utf8');
  const ohneKomm = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  const schnitt = (von, bis) => { const a = quelle.indexOf(von); const e = a < 0 ? -1 : quelle.indexOf(bis, a + von.length); return (a < 0 || e < 0) ? null : ohneKomm(quelle.slice(a, e)); };
  const ruempfe = { _gsKamStarten: schnitt('\nasync function _gsKamStarten(gen){', '\nfunction _gsKamFehlerZeigen('),
    gsToggleCamera: schnitt('\nfunction gsToggleCamera(){', '\n// Multi-Shot Queue'), gsKam: schnitt('\nwindow.gsKam = (function(){', '\n// Die oeffentlichen Namen bleiben') };
  const schreiber = [], fehlt = [];
  Object.keys(ruempfe).forEach(k => {
    if (!ruempfe[k]) { fehlt.push(k); return; }
    const m = ruempfe[k].match(/(^|[^.\w$])stream\s*=[^=]|_gsSharedCameraStream\s*=[^=]/g);
    if (m) schreiber.push(k + ': ' + m.map(x => x.trim()).join(' · '));
  });
  const uebern = schnitt('\nfunction _gsKamUebernehmen(s, gen, platz){', '\nfunction _gsKamStreamStoppen(){');
  const einSchreiber = !fehlt.length && !schreiber.length && !!uebern && /(^|[^.\w$])stream\s*=\s*s;/.test(uebern);
  melde('Quelltext: `stream` schreibt nur der Übernehmer — nicht der Start, nicht Front/Rück, nicht der Objektivwechsel', einSchreiber,
    einSchreiber ? '0 Zuweisungen in _gsKamStarten, gsToggleCamera und gsKam; _gsKamUebernehmen setzt `stream = s`'
      : (fehlt.length ? 'Rumpf nicht gefunden: ' + fehlt.join(', ') + ' · ' : '') + (schreiber.join(' | ') || 'der Übernehmer setzt stream nicht'));

  // ── Fünf Sprachen: jeder neue Satz ist ein Literal, das der Sammler der App nimmt ──
  const SAETZE = ['{1} Objektive', 'Weit', 'Haupt', 'Tele', 'Linse {1}', 'Objektiv: {1}', 'Objektiv wählen',
    'Näher zoomt dieses Objektiv nicht. Dein Gerät meldet weitere Objektive – wähle eines aus.',
    'Weiter geht der Bildwinkel mit diesem Objektiv nicht auf. Dein Gerät meldet weitere Objektive – wähle eines aus.',
    'Näher zoomt diese Kamera nicht.', 'Weiter geht der Bildwinkel nicht auf.', 'Objektiv wird gewechselt …',
    'Objektiv wird gewechselt … gleich noch einmal tippen.', 'Die Kamera wird gerade geöffnet … gleich noch einmal tippen.',
    'Die Objektive deines Geräts haben sich geändert. Bitte wähle noch einmal.',
    '{1} liess sich nicht öffnen. {2} läuft wieder.', '{1} liess sich nicht öffnen. Die Kamera läuft wieder.',
    '{1} ist die Frontkamera und steht nicht mehr bei den Objektiven. {2} läuft wieder.',
    '{1} ist die Frontkamera und steht nicht mehr bei den Objektiven. Die Kamera läuft wieder.',
    'Die andere Kamera liess sich nicht öffnen. Die bisherige läuft wieder.',
    'Dein Gerät hat keine andere Kamera geöffnet. Die bisherige läuft weiter.',
    'Die Kamera wurde unterbrochen', 'Die Kamera antwortet nicht', 'Öffne sie erneut oder lade ein Foto hoch.',
    'Kamera nicht verfügbar', 'Du kannst stattdessen ein Foto hochladen.', 'Kamera-Zugriff verweigert',
    'Browser-Einstellungen öffnen und Kamera für diese Seite erlauben.', 'Keine Kamera gefunden',
    'Dein Gerät hat keine zugängliche Kamera — bitte Foto hochladen.', 'Kamera wird bereits verwendet',
    'Andere App nutzt die Kamera — bitte dort schliessen.', 'Kamera-Einstellungen nicht unterstützt', 'Bitte Foto hochladen.',
    'HTTPS erforderlich', 'Kamera funktioniert nur über HTTPS oder localhost.', 'Dieser Browser gibt die Kamera nicht frei',
    'Öffne GreenScan in Chrome oder Safari, oder lade ein Foto hoch.', 'Öffne die Telefon-Einstellungen: Apps › GreenScan › Berechtigungen › Kamera erlauben.', '🤳 Front-Kamera aktiv', '📷 Rück-Kamera aktiv'];
  let ohne = null;
  try { ohne = await frist(page.evaluate(([q, s]) => { const g = Object.values(gsI18nMeldungenAusQuelltext(q)); return s.filter(x => g.indexOf(x) < 0); }, [quelle, SAETZE]), 60000, 'der Sammler'); }
  catch (e) { ohne = ['Ausnahme: ' + String(e.message).split('\n')[0]]; }
  const laengster = SAETZE.reduce((a, x) => Math.max(a, x.length), 0);
  melde('Fünf Sprachen: jeder Satz der Kamera ist ein Literal, das der Übersetzungs-Sammler der App nimmt', !ohne.length,
    !ohne.length ? SAETZE.length + ' von ' + SAETZE.length + ' Sätzen gefunden (gsI18nMeldungenAusQuelltext über index.html), der längste ' + laengster + ' Zeichen'
      : 'nicht gefunden: ' + ohne.map(x => '„' + x + '“').join(' · ') + ' — ein Satz, der mit + gebaut wird oder 120 Zeichen erreicht, bleibt in fr/it/en/es deutsch');
  await b.close();
}

(async () => {
  console.log('=== kamera_check — stimmt, was der Scanner über seine Kamera behauptet?');
  const fehler = [];
  if (lauf('teil1')) await (async () => {
  // Ein Prüfstand, der abstürzt, hat nichts gemessen: eine Ausnahme in Teil 1 ist ein roter Fall, die Teile danach laufen.
  let bT1 = null;
  try {
  const b = await chromium.launch(); bT1 = b;
  const page = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage();
  page.on('pageerror', e => fehler.push(e.message.split('\n')[0]));
  await page.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await page.addInitScript(SEED);
  await page.goto('file://' + INDEX, { waitUntil: 'domcontentloaded', timeout: 90000 });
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
    // v33.163: Hier fragt der Browser noch. Ohne Gerät sagt er sofort Nein, und darauf zeigt der Scanner jetzt auch beim ersten Mal das Fehlerbild.
    // Vorher blieb „Kamera wird gestartet…“ stehen, und dieser Teil mass seine Geometrie auf genau diesem Fehler.
    navigator.mediaDevices.getUserMedia = () => new Promise(() => {});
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

    // ── 4/5 · Am Anschlag bleibt die Kamera (v33.133) ─────────────────────
    //
    // Bis v33.99 sprang die App am Ende der Zoom-Spanne auf das nächste
    // Objektiv. Auf Android sind die weiteren Kennungen oft Hilfskameras ohne
    // Zoom — danach stand „Linse 4" in der Pille und daneben die Leiste.
    // Jetzt: mit steuerbarem Zoom KEIN Sprung. Listet das Gerät weitere
    // Rückkameras, klappt die Objektivwahl auf, und der Satz nennt sie — die
    // Person wählt (ob der Zoom sie abdeckt, weiss die App nicht).
    const leisteJetzt = () => { const rh = document.getElementById('gs-linsen'); const da = !!rh && rh.style.display !== 'none';
      return { n: da ? rh.querySelectorAll('button').length : 0, kopf: da && !!rh.querySelector('.scan-linse-kopf') }; };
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
    const vorOben = leisteJetzt();
    const retOben = await gsKam.schritt(+1);
    aus.nachOben = { idx: gsKam._idx(), wechsel: gewechselt.length, zoom: gsKam.wert(), gesagt: gesagtA.slice(), ret: retOben, vor: vorOben, leiste: leisteJetzt() };
    // Und am unteren Ende.
    gsKam._setLinsen(linsen, 1);
    await gsKam.setzen(gsKam.spanne().min);
    gesagtA = [];
    const vorUnten = leisteJetzt();
    const retUnten = await gsKam.schritt(-1);
    aus.nachUnten = { idx: gsKam._idx(), wechsel: gewechselt.length, gesagt: gesagtA.slice(), ret: retUnten, vor: vorUnten, leiste: leisteJetzt() };

    // ── 6 · Ohne Zoom-Fähigkeit gibt es keinen Zoom-Schritt (iOS) ─────────
    // Bis v33.99 hiess es hier „die Linsen sind die Stufen": + sprang auf die
    // nächste Linse. Die App weiss aber nicht, welches Objektiv näher ist —
    // ohne Zoom steht die Leiste offen da, und ein Zoom-Schritt öffnet nichts.
    const ohne = machTrack({ _id: 'haupt' }, 1);   // keine zoom-Fähigkeit
    setzeStream(ohne);
    gsKam._setLinsen(linsen, 1);
    gsKam.anzeigen();
    aus.ohneZoomSpanne = gsKam.spanne();
    const vorher = gewechselt.length;
    gesagtA = [];
    const retOhne = await gsKam.schritt(+1);
    aus.ohneZoomWechsel = { neu: gewechselt.length > vorher, idx: gsKam._idx(), ret: retOhne, gesagt: gesagtA.slice(), leiste: leisteJetzt(),
      pille: (document.querySelector('#cam-section .scan-zoom') || { style: {} }).style.display !== 'none' };
    window.showProfileToast = echtA;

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

    // ── 8 · Am Anschlag OHNE weitere Rückkamera → sagt es, ohne Objektive zu versprechen
    // (bis v33.99: „Keine stärkere Linse vorhanden." nach dem letzten Sprung)
    let gesagt = null;
    const echt = window.showProfileToast;
    window.showProfileToast = (mm) => { gesagt = typeof mm === 'string' ? mm : ((mm && (mm.title || mm.body)) || 'Meldung'); };
    gsKam._setLinsen([linsen[2]], 0);
    const t3 = machTrack({ zoom: { min: 1, max: 4, step: 0.1 }, _id: 'tele' }, 4);
    setzeStream(t3);
    gsKam.anzeigen();
    const retEnde = await gsKam.schritt(+1);
    window.showProfileToast = echt;
    aus.amEnde = gesagt;
    aus.amEndeLeiste = leisteJetzt();
    aus.amEndeRet = retEnde;

    // ── K1 · EIN Bedienelement (v33.133) ─────────────────────────────────
    // Fernandos Bildschirm: Leiste „Linse 1 · 2 · 3 · 4" UND Pille „Linse 4".
    // Gemessen wird, was SICHTBAR ist, in vier Lagen.
    const sichtbar = (el) => !!el && getComputedStyle(el).display !== 'none';
    const pilleEl = document.querySelector('#cam-section .scan-zoom');
    const leisteEl = document.getElementById('gs-linsen');
    const lage = () => ({ pille: sichtbar(pilleEl), leiste: sichtbar(leisteEl) && leisteEl.children.length > 0,
      n: sichtbar(leisteEl) ? leisteEl.children.length : 0, kopf: sichtbar(leisteEl) && !!leisteEl.querySelector('.scan-linse-kopf'),
      text: sichtbar(leisteEl) ? leisteEl.textContent.trim() : '', art: (typeof gsKam.art === 'function') ? gsKam.art() : '(keine Regel)' });
    aus.eins = {};
    setzeStream(machTrack({ zoom: { min: 1, max: 5, step: 0.1 }, _id: 'haupt' }, 1));
    gsKam._setLinsen(linsen, 1); window._gsCamFacing = 'environment'; gsKam.anzeigen();
    aus.eins.zoom = lage();
    // aufklappen: dieselben drei Objektive als Leiste, die Pille bleibt
    if (typeof gsKam.aufklappen === 'function') gsKam.aufklappen();   // ein Stand ohne die Objektivwahl: dann misst die Lage, dass nichts aufgeht
    aus.eins.zoomOffen = lage();
    // Zoom, aber nur EINE Rückkamera gelistet: nur die Pille
    gsKam._setLinsen([linsen[1]], 0); gsKam.anzeigen();
    aus.eins.zoomEine = lage();
    gsKam._setLinsen(linsen, 1);
    setzeStream(machTrack({ _id: 'haupt' }, 1));
    gsKam.anzeigen();
    aus.eins.ohneZoom = lage();
    window._gsCamFacing = 'user'; gsKam.anzeigen();
    aus.eins.front = lage();
    window._gsCamFacing = 'environment';
    // eine einzige Kamera ohne Zoom: kein Bedienelement
    gsKam._setLinsen([linsen[1]], 0); gsKam.anzeigen();
    aus.eins.nichts = lage();
    gsKam._setLinsen(linsen, 1);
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

    // ── K2 · Linsenwechsel: erst die alte zu, dann die neue auf (v33.133) ──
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

  // Umgestellt in v33.133 (alt → neu): am Anschlag blieb die Kamera und sagte „Weiter zoomt diese Kamera nicht."
  // Jetzt bleibt sie weiter, aber listet das Gerät weitere Rückkameras, klappt die Objektivwahl auf und der Satz
  // nennt sie — sonst gäbe es mit gemeldetem Zoom keinen Weg zu einem anderen Objektiv.
  const O = r.nachOben;
  const oben = O.idx === 0 && O.wechsel === 0 && O.zoom === 8 && O.ret === false
    && O.vor.n === 1 && O.vor.kopf && O.leiste.n === 3 && !O.leiste.kopf
    && O.gesagt.length === 1 && /nicht/.test(O.gesagt[0]) && /weitere Objektive/.test(O.gesagt[0]);
  melde('Am oberen Anschlag bleibt die Kamera (kein Sprung auf ein Hilfsobjektiv): die Objektivwahl klappt auf, der Satz nennt weitere Objektive', oben,
    oben ? 'Zoom bleibt 8×, kein neuer Stream, vorher 1 Knopf, danach 3 Objektive, „' + O.gesagt[0] + '"'
      : 'nach dem Schritt: ' + JSON.stringify(O) + ' — ein Sprung auf ein anderes Objektiv '
        + 'war auf Android der Weg zu „Linse 4" ohne Zoom; ohne Aufklappen gibt es mit Zoom keinen Weg zu einem anderen Objektiv');

  const U = r.nachUnten;
  const unten = U.idx === 1 && U.wechsel === 0 && U.ret === false && U.vor.n === 1 && U.vor.kopf && U.leiste.n === 3 && !U.leiste.kopf
    && U.gesagt.length === 1 && /nicht/.test(U.gesagt[0]) && /weitere Objektive/.test(U.gesagt[0]);
  melde('Am unteren Anschlag bleibt die Kamera, die Objektivwahl klappt auf, der Satz nennt weitere Objektive', unten,
    unten ? 'kein neuer Stream, danach 3 Objektive, „' + U.gesagt[0] + '"' : JSON.stringify(U));

  // Umgestellt in v33.133 (alt → neu): „Zoom hat EIN Bedienelement … nie beides". Das stimmte für Fernandos
  // Bildschirm (zwei Bedienungen für dieselbe Aufgabe), nahm aber mit gemeldetem Zoom jedes andere Objektiv weg.
  // Jetzt: zwei Fragen, je aus der Meldung des Geräts — neben dem Zoom steht die Objektivwahl als EIN Knopf.
  const E = r.eins;
  const einsOk = E.zoom.pille && E.zoom.n === 1 && E.zoom.kopf && /Haupt · 3 Objektive/.test(E.zoom.text) && E.zoom.art === 'beides'
    && E.zoomOffen.pille && E.zoomOffen.n === 3 && !E.zoomOffen.kopf
    && E.zoomEine.pille && E.zoomEine.n === 0 && E.zoomEine.art === 'zoom'
    && !E.ohneZoom.pille && E.ohneZoom.n === 3 && !E.ohneZoom.kopf && E.ohneZoom.art === 'linsen'
    && !E.front.pille && !E.front.leiste
    && !E.nichts.pille && !E.nichts.leiste && E.nichts.art === 'keins'
    && !E.waehrend.pille && !E.waehrend.leiste && E.waehrend.art === 'warten'
    && E.spaet.pille && E.spaet.n === 1 && E.spaet.kopf && E.spaetArt === 'beides';
  melde('Zwei Fragen, je aus der Meldung des Geräts: Zoom → Pille; mehrere Rückkameras → Objektivwahl, neben dem Zoom zuerst als EIN Knopf', einsOk,
    einsOk ? 'Zoom + 3 → Pille und „' + E.zoom.text + '“ · aufgeklappt 3 Objektive · Zoom + 1 → nur Pille · ohne Zoom → Leiste offen · Frontkamera keins · eine Kamera ohne Zoom keins · im Warten keins · spät gemeldeter Zoom → Pille und Knopf'
      : JSON.stringify(E));

  const R = r.reihenfolge;
  const rfOk = R.altZuVorNeu === true && R.ok === true && R.idx === 2;
  melde('Linsenwechsel: die alte Kamera ist zu, BEVOR die neue geöffnet wird', rfOk,
    rfOk ? 'beim Aufruf von getUserMedia war der alte Track schon gestoppt'
      : JSON.stringify(R) + ' — Telefone, die nur eine Rückkamera zugleich öffnen, lehnen sonst ab, und es passiert nichts');

  const S = r.scheitern;
  // Umgestellt in v33.133 (alt → neu): ein Versuch und „Dieses Objektiv lässt sich auf diesem Gerät nicht öffnen."
  // Jetzt zwei Versuche (eine eben geschlossene Kamera ist nicht überall sofort frei), und der Satz nennt beide Namen.
  const sOk = S.ok === false && S.versucht.join(',') === 'weit,weit,tele' && S.laeuft === 'tele' && S.idx === 2
    && S.gesagt === 'Weit liess sich nicht öffnen. Tele läuft wieder.';
  melde('Lässt sich ein Objektiv nicht öffnen (zwei Versuche), läuft das vorige wieder und die App nennt beide', sOk,
    sOk ? 'versucht weit, weit → abgelehnt → tele wieder offen, „' + S.gesagt + '"' : JSON.stringify(S));

  // Umgestellt in v33.133 (alt → neu): „Ohne Zoom-Fähigkeit sind die Linsen die Stufen": + sprang auf Linse 3.
  // Die App weiss nicht, welches Objektiv näher ist — jetzt öffnet ein Zoom-Schritt ohne Zoom nichts, die Leiste steht offen.
  const Z = r.ohneZoomWechsel;
  const ios = r.ohneZoomSpanne === null && !Z.neu && Z.idx === 1 && Z.ret === false && !Z.gesagt.length && Z.leiste.n === 3 && !Z.leiste.kopf && !Z.pille;
  melde('Ohne Zoom-Fähigkeit (iOS): keine Pille, die Objektiv-Leiste steht offen, ein Zoom-Schritt öffnet keine Kamera', ios,
    ios ? 'keine Spanne gemeldet → 3 Objektive in der Leiste, + tut nichts und öffnet nichts'
      : 'Spanne: ' + JSON.stringify(r.ohneZoomSpanne) + ', Schritt: ' + JSON.stringify(Z));

  const ehrlich = r.abgelehnt.gemeldet === false && r.abgelehnt.anzeigeGleich;
  melde('Lehnt die Kamera ab, ändert sich die Anzeige nicht', ehrlich,
    ehrlich ? 'Anzeige bleibt bei „' + r.abgelehnt.anzeige + '"'
      : 'gemeldet ok=' + r.abgelehnt.gemeldet + ', Anzeige unverändert=' + r.abgelehnt.anzeigeGleich);

  // Umgestellt in v33.133 (alt → neu): „Ist keine Linse mehr da, sagt die App das" (nach dem letzten Sprung).
  // Es gibt keinen Sprung mehr: am Anschlag OHNE weitere Rückkamera sagt die App es, ohne Objektive zu versprechen.
  const sagt = r.amEnde === 'Näher zoomt diese Kamera nicht.' && r.amEndeRet === false && r.amEndeLeiste.n === 0;
  melde('Am Anschlag ohne weitere Rückkamera sagt die App es — ohne Objektive zu versprechen', sagt,
    sagt ? '„' + r.amEnde + '"' : 'gesagt: ' + r.amEnde + ' · Leiste: ' + JSON.stringify(r.amEndeLeiste));

  const n = r.namen;
  const namenOk = n.weit === 'Weit' && n.tele === 'Tele' && n.leer === 'Linse 2' && n.einzeln === 'Kamera';
  melde('Die Objektiv-Namen kommen aus der Beschriftung, sonst eine Nummer', namenOk,
    namenOk ? 'Weit · Tele · ohne Beschriftung „Linse 2" · einzelne „Kamera"' : JSON.stringify(n));
  } catch (e) { melde('Teil 1 läuft durch', false, 'Ausnahme: ' + String(e && e.message || e).split('\n')[0]); try { if (bT1) await bT1.close(); } catch (_) {} }
  })();

  // ═══ Teil 1b · Objektive und Kamera-Sitzung (v33.133) ═══
  if (lauf('objektive')) {
    console.log('  --- Teil 1b · Objektive und Kamera-Sitzung (gestellte Kamera-Welt UNTER dem Tor der App, der echte Weg der App)');
    try { await objektive(melde, fehler); }
    catch (e) { melde('Teil 1b läuft durch', false, 'Ausnahme: ' + e.message.split('\n')[0]); }
  }

  // ═══ Teil 1c · Das erste Mal (v33.163) ═══
  if (lauf('erstesmal')) {
    console.log('  --- Teil 1c · Das erste Mal: noch nie erlaubt (ohne gs_cam_perm, der echte Tipp auf den Scanner)');
    try { await erstesMal(fehler); }
    catch (e) { melde('Teil 1c läuft durch', false, 'Ausnahme: ' + String(e && e.message || e).split('\n')[0]); }
  }

  // ═══ Teil 2 · die Oberfläche um das Bild (v33.113) ═══
  console.log('  --- Teil 2 · die Oberfläche um das Bild (Kamera-Attrappe des Browsers, nichts selbst gesetzt)');
  let R2 = null;
  if (lauf('teil2')) {
    try { R2 = await oberflaeche(); }
    catch (e) { melde('Teil 2 läuft durch', false, 'Ausnahme: ' + e.message.split('\n')[0]); }
  }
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
      // v33.133: das Soll je Lage, exakt (vorher: ein Muster auf dem Namen der Lage, nur nach unten)
      if ((arten.Zoom || 0) !== l.soll.zoom) fehlt.push(l.schirm + ' · ' + l.lage + ': Zoom ' + (arten.Zoom || 0) + ' statt ' + l.soll.zoom);
      if ((arten.Objektiv || 0) !== l.soll.objektiv) fehlt.push(l.schirm + ' · ' + l.lage + ': Objektiv ' + (arten.Objektiv || 0) + ' statt ' + l.soll.objektiv);
      if (/Fotos/.test(l.lage) && (arten.gesammelt || 0) < 2) fehlt.push(l.schirm + ' · ' + l.lage + ': gesammelte Fotos fehlen');
    });
    melde('Kein Knopf und kein Hinweis liegt unter einem anderen (' + SCHIRME.length + ' Bildschirme × ' + LAGEN.length + ' Lagen)', !verdeckt.length && !fehlt.length,
      !verdeckt.length && !fehlt.length ? R2.lagen.length + ' Lagen, ' + teile + ' Teile, an jedem Punkt obenauf'
        : (verdeckt.length ? verdeckt.length + ' verdeckt: ' + verdeckt.slice(0, 4).join(' | ') : '')
          + (fehlt.length ? ' · Soll verfehlt oder nicht gemessen (' + fehlt.length + '): ' + fehlt.slice(0, 6).join(' | ') + ' · gestellter Zoom: ' + JSON.stringify(R2.zoomGemeldet) : ''));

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
    const fokusZurueck = ['✕', 'Nächste Aufnahme', 'ohne KI · Neues Foto', 'Abbrechen (Wartefläche)'];
    Object.keys(R2.zu).forEach(k => {
      const z = R2.zu[k];
      if (!z.vorher.offen || !z.vorher.camInert) zuFehler.push(k + ': vorher nicht offen und inert (' + JSON.stringify(z.vorher) + ')');
      else if (z.nachher.offen || z.nachher.camInert || z.nachher.uplInert) zuFehler.push(k + ': danach ' + JSON.stringify(z.nachher));
      else if (fokusZurueck.includes(k) && z.nachher.fokus !== 'Kamera:shutter-btn') zuFehler.push(k + ': Fokus danach ' + z.nachher.fokus);
    });
    if (R2.tabneu.offen || R2.tabneu.camInert) zuFehler.push('Scanner neu geöffnet: das alte Ergebnis steht vor der Kamera ' + JSON.stringify(R2.tabneu));
    if (!(R2.tabwechsel.offen && R2.tabwechsel.camInert && !R2.tabwechselZu.offen && !R2.tabwechselZu.camInert)) zuFehler.push('Tabwechsel: ' + JSON.stringify([R2.tabwechsel, R2.tabwechselZu]));
    if (!(R2.schnell.aufZu === false && R2.schnell.aufZuAuf === true && R2.schnell.zu === false)) zuFehler.push('schnell auf und zu: ' + JSON.stringify(R2.schnell));
    if (R2.abmelden.offen || R2.abmelden.camInert || R2.abmelden.uplInert) zuFehler.push('Abmelden: ' + JSON.stringify(R2.abmelden));
    melde('Jeder Weg zu gibt die Kamera wieder frei, der Fokus geht zurück zum Auslöser', !zuFehler.length,
      !zuFehler.length ? Object.keys(R2.zu).length + ' Schliesser, Scanner neu geöffnet, mit „Zurück“ zur Karte, schnelles Auf und Zu, Abmelden — danach nichts inert'
        : zuFehler.slice(0, 3).join(' | '));
  }

  // ── WIRKUNG: echtes getUserMedia in Chromium (v33.133) ───────────────────
  // Alles oben stellt die Kamera. Hier läuft die ECHTE Kette — Chromium mit
  // drei gefälschten Kameras (`--use-fake-device-for-media-stream`), echte
  // Tracks, echtes <video>. Gemessen wird, was ankommt: welche Kamera läuft,
  // wie viele zugleich, ob Bilder kommen, wann die Kamera nach dem Tipp
  // angefragt wird.
  if (lauf('wirkung')) {
    try { await wirkung(); }
    catch (e) { melde('WIRKUNG läuft durch', false, 'Ausnahme: ' + String(e && e.message || e).split('\n')[0]); }
  }


  console.log('  ---');
  console.log('  Fragen geprueft: ' + fragen + ' · davon rot: ' + kaputt
    + (NUR.length ? '   (TEIL-LAUF: nur ' + NUR.join(', ') + ')' : '') + (INDEX_NAME !== 'index.html' ? '   (vermessen: ' + INDEX_NAME + ')' : '')
    + (OHNE_ZOOM_STELLEN ? '   (GEGENPROBE: Zoom nicht gestellt)' : ''));
  console.log('  JS-Fehler: ' + (fehler.length ? fehler.slice(0, 3).join(' | ') : 'keine'));
  console.log('  Nicht prüfbar von hier: wie breit der Bildwinkel einer ECHTEN');
  console.log('  Kamera ausfällt. Geprüft ist, dass die App ihn nirgends WEGNIMMT');
  console.log('  — weder durch eine Anforderung noch durch die Anzeige.');
  process.exitCode = (kaputt || fehler.length) ? 1 : 0;
})();

// ════════════════════════════════════════════════════════════════════════════
// WIRKUNG (v33.133) — die echte Kette, nicht die Rechnung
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
// und ein Telefon, das nur EINE Rückkamera zugleich öffnet. Die ersten Fälle
// laufen deshalb „ohne Zoom" (Leiste); für die Fälle mit Zoom wird die
// MELDUNG an der echten Spur gestellt (derselbe Schalter wie in Teil 2 —
// Stream, Spur und Bilder bleiben echt). Die Reihenfolge „alt zu, dann neu"
// wird am echten Track gemessen (readyState beim Aufruf), und die Hülle um
// getUserMedia zählt, wie viele Anfragen zugleich offen sind.
// ════════════════════════════════════════════════════════════════════════════
// ════════════════════════════════════════════════════════════════════════════
// Teil 1c · DAS ERSTE MAL (v33.163)
//
// Jeder Teil daneben stellt `gs_cam_perm = granted` hin. Diesen Schlüssel hat nur, wer die Kamera schon einmal erlaubt hat. Jede neue Person, und jede, die
// „Blockieren“ getippt hat, geht über initScanner → showCameraPermDialog. Dort endete ein Nein bis v33.163 in einem Toast mit dem Text des Browsers
// („Kamera-Zugriff: Requested device not found“), und im Scanner stand weiter „Kamera wird gestartet…“ — für immer. Das gute Fehlerbild gab es längst.
// Wer eine Sperre im Prüfstand stellt, braucht EINEN Fall, der sie nicht stellt.
// Ausgeliefert wird das Repo unter https://green-scan.ch: Unter file: und http: heisst jeder unbekannte Fehler „HTTPS erforderlich“.
// ════════════════════════════════════════════════════════════════════════════
async function erstesMal(sammel) {
  const fs = require('fs'), ROOT = path.join(__dirname, '..');
  const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' }), page = await ctx.newPage();
  page.on('pageerror', e => sammel.push('Teil 1c: ' + e.message.split('\n')[0]));
  await page.route('**', r => {
    const u = new URL(r.request().url()); if (u.origin !== 'https://green-scan.ch') return r.abort();
    const f = u.pathname === '/' ? INDEX : path.join(ROOT, decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: TYP[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.addInitScript(SEED);
  await page.addInitScript(() => {
    const K = window.__km = { nein: null, warte: 0, fragen: 0, toasts: [] }, md = navigator.mediaDevices;
    md.getUserMedia = async () => {
      K.fragen++; if (K.warte) await new Promise(r => setTimeout(r, K.warte));
      if (K.nein) throw Object.assign(new Error(K.nein[1]), { name: K.nein[0] });
      const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); setInterval(() => { g.fillStyle = '#' + (Math.random() * 4095 | 0).toString(16).padStart(3, '0'); g.fillRect(0, 0, 64, 48); }, 100); return c.captureStream(10);
    };
  });
  await page.goto('https://green-scan.ch/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => typeof initScanner === 'function' && typeof openDiagCamera === 'function', null, { timeout: 60000 }); await page.waitForTimeout(2500);

  const r = await page.evaluate(async () => {
    const K = window.__km, aus = { nein: [], wege: [] }, warte = (ms) => new Promise(x => setTimeout(x, ms)), el = (id) => document.getElementById(id);
    const da = (x) => !!x && x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden';
    new MutationObserver(() => { document.querySelectorAll('.gs-toast,#gs-toast').forEach(t => { const s = t.textContent.trim(); if (s && K.toasts[K.toasts.length - 1] !== s) K.toasts.push(s); }); }).observe(document.body, { childList: true, subtree: true, characterData: true });
    document.documentElement.classList.remove('gs-preauth');
    // Meldungen stehen in einer Schlange: vor jeder Lage leeren, sonst zeigt sie die der vorigen
    const still = () => { clearTimeout(_gsToastTimer); _gsToastQueue.length = 0; _gsToastActive = false; _gsToastCurKey = ''; if (_gsToastEl) { _gsToastEl.classList.remove('show'); _gsToastEl.innerHTML = ''; } K.toasts.length = 0; };
    const meldungen = () => K.toasts.concat(_gsToastQueue.map(x => x[0] && x[0].title ? x[0].title + ' ' + x[0].body : String(x[0])));
    // Der Stand einer Person, die noch nie erlaubt hat
    const neu = async (nein, frist) => { switchTab('home'); await warte(300); ['gs_cam_perm', 'gs_perm_camera'].forEach(k => localStorage.removeItem(k)); cameraPermGranted = false; try { gsPermState.camera = 'prompt'; } catch (_) {} K.nein = nein; K.warte = frist || 0; K.fragen = 0; still(); };
    const bild = () => { const lade = el('sr-loading'), up = el('upload-section'), uz = up.querySelector('.uz-sub'); return {
      startet: !lade.classList.contains('hidden') && da(lade) && /gestartet|vorbereitet/.test(lade.textContent), hochladen: da(up), titel: da(up) && uz && uz.querySelector('b') ? uz.querySelector('b').textContent : '',
      text: da(up) && uz ? uz.textContent : '', erneut: da(el('sr-retry-cam')), kamera: da(el('cam-section')), toasts: meldungen(), fragen: K.fragen }; };
    for (const n of [['NotAllowedError', 'Permission denied'], ['NotFoundError', 'Requested device not found'], ['NotReadableError', 'Could not start video source'], ['AbortError', 'Starting videoinput failed']]) {
      await neu(n); switchTab('scanner'); await warte(1700); const x = bild();
      // Die Tab-Leiste ist auf dem Scanner ausgeblendet: Ein sichtbarer Knopf muss hinausführen, und er muss wirken
      const zu = [...document.querySelectorAll('#upload-section button')].find(k => da(k) && /schliessen/i.test(k.getAttribute('aria-label') || '')), q = zu && zu.getBoundingClientRect(), oben = zu && document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      if (zu && zu.contains(oben)) { zu.click(); await warte(150); } aus.nein.push(Object.assign({ fehler: n[0], roh: n[1], zurueck: _gsCurrentTab }, x));
    }
    // … danach erlaubt die Person die Kamera und tippt „erneut öffnen“
    await neu(['NotAllowedError', 'Permission denied']); switchTab('scanner'); await warte(1700); const vorher = bild(); K.nein = null; if (vorher.erneut) el('sr-retry-cam').click(); await warte(3200);
    aus.erneut = { vorher: vorher.titel, live: !!stream && stream.getTracks().some(x => x.readyState === 'live'), kamera: da(el('cam-section')), hochladen: da(el('upload-section')), startet: bild().startet };
    // Scanner verlassen, bevor der Browser antwortet
    await neu(['NotAllowedError', 'Permission denied'], 1500); switchTab('scanner'); await warte(1300); const offen = K.fragen; switchTab('home'); still(); await warte(1900);
    aus.verlassen = { offen, toasts: meldungen(), tab: _gsCurrentTab, hochladen: el('upload-section').style.display };
    // In der Android-App steht der Weg in die Telefon-Einstellungen, nicht „Browser“
    const ua = navigator.userAgent; await neu(['NotAllowedError', 'Permission denied']); Object.defineProperty(navigator, 'userAgent', { value: ua + ' GreenScanApp/33.160', configurable: true }); switchTab('scanner'); await warte(1700); aus.app = bild().text; Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true });
    // Die übrigen fünf Wege zur Kamera: Was steht da, wenn eine andere App sie belegt? Erstes Mal und schon erlaubt
    const N = ['NotReadableError', 'Could not start video source'], feld = (id) => (el(id) || {}).textContent || '';
    for (const erlaubt of [false, true]) for (const w of ['openDiagCamera', 'openGardenScanCamera']) {
      await neu(N); cameraPermGranted = erlaubt; if (w === 'openDiagCamera') openModal('modal-diagnosis'); window[w]();
      for (let i = 0; i < 30 && !meldungen().some(s => !/benötigt|benutzt|braucht/.test(s)); i++) await warte(100);
      aus.wege.push([w + (erlaubt ? ' (erlaubt)' : ''), meldungen().filter(s => !/benötigt|benutzt|braucht/.test(s)).join(' | ')]); closeModal('modal-diagnosis');
    }
    await neu(N); openLightMeter(); await warte(300); await startLightMeasurement(); aus.wege.push(['startLightMeasurement', feld('lux-cat')]); try { closeLightMeter(); } catch (_) {}
    const p = document.createElement('div'); p.innerHTML = '<div id="p10-measure-status"></div>'; if (!el('p10-measure-status')) document.body.appendChild(p); await gsLightPro10Measure(); aus.wege.push(['gsLightPro10Measure', feld('p10-measure-status')]); p.remove();
    still(); await gsPPmeasureLuxInline(); await warte(200); aus.wege.push(['gsPPmeasureLuxInline', feld('pp-lux-text') + ' | ' + meldungen().join(' | ')]);
    // Zuletzt ein Browser ohne Kamera-Schnittstelle (eingebaut in eine andere App)
    await neu(null); Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true }); switchTab('scanner'); await warte(1700); aus.ohne = bild();
    return aus;
  });
  await b.close();

  const TITEL = { NotAllowedError: 'Kamera-Zugriff verweigert', NotFoundError: 'Keine Kamera gefunden', NotReadableError: 'Kamera wird bereits verwendet', AbortError: 'Kamera nicht verfügbar' };
  const haengt = r.nein.filter(x => x.startet || !x.hochladen || x.kamera || x.titel !== TITEL[x.fehler] || x.erneut !== (x.fehler !== 'NotFoundError'));
  melde('Das erste Mal · Sagt die Kamera Nein, steht der Grund da, mit „Foto hochladen“ und „erneut öffnen“ — nicht weiter „Kamera wird gestartet…“', !haengt.length && r.nein.length === 4,
    !haengt.length ? r.nein.map(x => x.fehler + ' → „' + x.titel + '“').join(' · ') : haengt.map(x => x.fehler + ': ' + (x.startet ? '„Kamera wird gestartet…“ steht immer noch da' : JSON.stringify(x))).join(' | '));
  const fest = r.nein.filter(x => x.zurueck !== 'home').map(x => x.fehler);
  melde('Das erste Mal · Vom Fehlerbild führt ein sichtbarer Knopf hinaus (die Leiste unten ist auf dem Scanner ausgeblendet)', !fest.length, !fest.length ? r.nein.length + ' von ' + r.nein.length + ' Lagen: ✕ angetippt → Startseite' : 'kein Weg zurück bei ' + fest.join(' · '));
  const roh = r.nein.filter(x => x.toasts.concat(x.text).some(s => s.indexOf(x.roh) >= 0)).map(x => x.roh).concat(r.wege.filter(x => /Could not start|Kein Stream/.test(x[1])).map(x => x[0] + ': ' + x[1]));
  const stumm = r.wege.filter(x => !/Kamera wird bereits verwendet/.test(x[1])).map(x => x[0] + ': ' + (x[1] || 'nichts'));
  melde('Kein Text des Browsers auf dem Bildschirm: Scanner, Pflanzendoktor, Garten-Scan und die drei Lichtmessungen nennen denselben Grund', !roh.length && !stumm.length && r.wege.length === 7,
    !roh.length && !stumm.length ? r.wege.length + ' Wege sagen „Kamera wird bereits verwendet“' : 'roh: ' + (roh.join(' · ') || '–') + ' · ohne Grund: ' + (stumm.join(' · ') || '–'));
  const E = r.erneut, eOk = E.vorher === TITEL.NotAllowedError && E.live && E.kamera && !E.hochladen && !E.startet;
  melde('Das erste Mal · Erst Nein, dann erlaubt und „Kamera erneut öffnen“: Die Kamera läuft, das Fehlerbild ist weg', eOk, eOk ? '„' + E.vorher + '“ → laufende Kamera' : JSON.stringify(E));
  const V = r.verlassen, vOk = V.offen === 1 && !V.toasts.length && V.tab === 'home' && V.hochladen !== 'block';
  melde('Das erste Mal · Scanner verlassen, bevor der Browser antwortet: Danach erscheint nichts mehr', vOk, vOk ? 'die Frage war offen · 0 Meldungen auf der Startseite' : JSON.stringify(V));
  const O = r.ohne, oOk = O.hochladen && !O.startet && !O.erneut && O.titel === 'Dieser Browser gibt die Kamera nicht frei' && /Telefon-Einstellungen/.test(r.app) && !/Browser/.test(r.app);
  melde('Das erste Mal · Der Rat passt zum Ort: Ein Browser ohne Kamera nennt Chrome und Safari, die Android-App die Telefon-Einstellungen', oOk, oOk ? '„' + O.text + '“ · „' + r.app + '“' : JSON.stringify([O, r.app]));
}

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
  // Das Repo wird hier unter http://localhost ausgeliefert, alles andere abgebrochen — ein Ursprung wie im
  // Betrieb. (Nötig ist das für die Kamera nicht: Teil 2 fährt dieselbe Attrappe unter file://.)
  await page.route('**', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'localhost') return r.abort();
    let f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (u.pathname === '/' ) f = INDEX;
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: TYP[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.addInitScript(SEED);
  await page.addInitScript(KC_ZOOM_STELLEN);
  await page.addInitScript(() => {
    try { localStorage.setItem('gs_cam_perm', 'granted'); } catch (_) {}
    window.__kcZoom = false;      // die ersten Fälle: Kameras OHNE Zoom, wie die Attrappe sie liefert
    // Jeder Stream, den die Seite bekommt, wird gemerkt — gezählt wird an den
    // ECHTEN Tracks. Dazu: wann wurde angefragt, lief da noch ein Track, und
    // wie viele Anfragen waren zugleich offen?
    window.__gum = { streams: [], aufrufe: [], verzoegern: 0, offen: 0, offenMax: 0 };
    const md = navigator.mediaDevices;
    const echt = md.getUserMedia.bind(md);
    md.getUserMedia = async function (c) {
      const live = window.__gum.streams.reduce((n, s) => n + s.getTracks().filter(t => t.readyState === 'live').length, 0);
      window.__gum.aufrufe.push({ t: performance.now(), liveBeimAufruf: live, id: c && c.video && c.video.deviceId && c.video.deviceId.exact });
      window.__gum.offen++; window.__gum.offenMax = Math.max(window.__gum.offenMax, window.__gum.offen);
      try {
        if (window.__gum.verzoegern) await new Promise(r => setTimeout(r, window.__gum.verzoegern));
        const s = await echt(c);
        window.__gum.streams.push(s);
        return s;
      } finally { window.__gum.offen--; }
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
    // Fernando 25.12.: die Abdeckung „Kamera wird gestartet…“ geht mit dem ersten Bild weg, nicht erst mit der Frist von 1,4 s
    { const v = document.getElementById('video'), lade = document.getElementById('sr-loading'); let bild = 0, weg = 0;
      for (let i = 0; i < 400 && !(bild && weg); i++) { const j = performance.now(); if (!bild && stream && v.readyState >= 2 && v.videoWidth) bild = j; if (!weg && lade.classList.contains('hidden')) weg = j; await warte(15); }
      aus.abdeckung = { bild: Math.round(bild - t0), weg: Math.round(weg - t0), da: !!(bild && weg) }; }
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
    const festgestellt = async () => { for (let i = 0; i < 60 && !(stream && !gsKam.teile().warten); i++) await warte(100); await warte(200); };
    const tFront = await gsToggleCamera(); await festgestellt();     // erst messen, wenn die Fähigkeiten feststehen — im Warten steht ohnehin nichts da
    aus.front = { ok: tFront, live: live(), leiste: sichtbar(document.getElementById('gs-linsen')), seite: window._gsCamFacing, wartet: gsKam.teile().warten };
    await gsToggleCamera(); await festgestellt();
    aus.rueck = { seite: window._gsCamFacing, leiste: sichtbar(document.getElementById('gs-linsen')) ? document.getElementById('gs-linsen').children.length : 0 };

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

    // ── W8 · Zoom gemeldet + drei Kameras: Pille und EIN Knopf — und über ihn ist JEDE Kamera erreichbar ──
    // (Bis hierher fehlte das: mit gemeldetem Zoom verschwand die Leiste, und es gab keinen Weg zu einem
    // anderen Objektiv.) Gestellt ist nur die Zoom-Meldung der Spur; Kameras, Streams und Bilder sind echt.
    const pilleEl = document.querySelector('#cam-section .scan-zoom'), reiheEl = document.getElementById('gs-linsen');
    window.__kcZoom = true;
    switchTab('scanner'); await festgestellt();
    const kopf = reiheEl.querySelector('.scan-linse-kopf');
    aus.zoom = { art: gsKam.art(), pille: sichtbar(pilleEl), knoepfe: sichtbar(reiheEl) ? reiheEl.children.length : 0, kopf: !!kopf, kopfText: kopf ? kopf.textContent : '', linsen: gsKam._linsen().length };
    if (kopf) kopf.click();
    await warte(100);
    aus.zoom.offen = reiheEl.querySelectorAll('.scan-linse').length;
    const gelaufen = {}, beim = [];
    if (laeuftId()) gelaufen[laeuftId()] = 1;
    for (let i = 0; i < gsKam._linsen().length; i++) {
      const soll = gsKam._linsen()[i].deviceId, nA = window.__gum.aufrufe.length;
      if (laeuftId() !== soll) {
        const k = reiheEl.querySelectorAll('.scan-linse')[i];      // die Leiste kann neu geschrieben sein — frisch holen
        if (k) k.click();
        for (let j = 0; j < 60 && (laeuftId() !== soll || gsKam.wechselt()); j++) await warte(100);
        await festgestellt();
      }
      window.__gum.aufrufe.slice(nA).forEach(a => beim.push(a.liveBeimAufruf));
      if (laeuftId()) gelaufen[laeuftId()] = 1;
    }
    aus.zoom.gelaufen = Object.keys(gelaufen).length; aus.zoom.beim = beim; aus.zoom.live = live(); aus.zoom.bilder = await bilderKommen();
    aus.zoom.danach = { pille: sichtbar(pilleEl), knoepfe: sichtbar(reiheEl) ? reiheEl.children.length : 0 };

    // ── W9 · Der überholte Start antwortet NACH dem neueren (Rest-Lücke 1) ──
    // A wartet 900 ms auf seine Kamera, der Scanner wird verlassen und sofort wieder geöffnet (B). B ist zuerst da.
    // Wenn A danach ankommt, darf er nur das EIGENE schliessen — `stream` und der geteilte Zeiger gehören B.
    switchTab('home'); await warte(300);
    window.__gum.verzoegern = 900;
    switchTab('scanner'); await warte(80);
    switchTab('home'); await warte(50);
    window.__gum.verzoegern = 0;
    switchTab('scanner');
    await warte(1800);
    const lebend = window.__gum.streams.filter(s => s.getTracks().some(t => t.readyState === 'live'));
    aus.ueberholt = { live: live(), istStream: lebend.length === 1 && lebend[0] === stream, geteilt: !!stream && window._gsSharedCameraStream === stream,
      video: !!stream && document.getElementById('video').srcObject === stream };
    switchTab('home'); await warte(300);
    aus.ueberholt.danach = live();

    // ── W10 · Die Kamera endet von AUSSEN: Fehlerbild, keine Bedienelemente, keine Anfrage von selbst ──
    switchTab('scanner'); await festgestellt();
    const nB = window.__gum.aufrufe.length, upl = document.getElementById('upload-section');
    const vorEnde = { live: live(), pille: sichtbar(pilleEl) };
    try { stream.getVideoTracks()[0].dispatchEvent(new Event('ended')); } catch (_) {}
    await warte(700);
    const uzB = upl.querySelector('.uz-sub b');
    aus.ende = { vor: vorEnde, anfragen: window.__gum.aufrufe.length - nB, upload: sichtbar(upl), cam: sichtbar(document.getElementById('cam-section')),
      text: uzB ? uzB.textContent : '', retry: sichtbar(document.getElementById('sr-retry-cam')), pille: sichtbar(pilleEl),
      leiste: sichtbar(reiheEl) ? reiheEl.children.length : 0, stream: !!stream, live: live() };

    // ── W11 · „Kamera erneut öffnen", dann Objektiv-Tipp, initScanner und „Wechseln" direkt hintereinander ──
    document.getElementById('sr-retry-cam').click(); await festgestellt();
    aus.erneut = { live: live(), cam: sichtbar(document.getElementById('cam-section')), upload: sichtbar(upl) };
    const kopf2 = reiheEl.querySelector('.scan-linse-kopf'); if (kopf2) kopf2.click();
    await warte(100);
    window.__gum.offenMax = 0;
    const zielG = (gsKam._idx() + 1) % Math.max(1, gsKam._linsen().length), sollG = gsKam._linsen()[zielG] && gsKam._linsen()[zielG].deviceId;
    const kG = reiheEl.querySelectorAll('.scan-linse')[zielG]; if (kG) kG.click();
    initScanner();
    const rT = gsToggleCamera();
    for (let j = 0; j < 80 && (gsKam.wechselt() || !stream); j++) await warte(100);
    await festgestellt();
    aus.gleichzeitig = { knopf: !!kG, offenMax: window.__gum.offenMax, live: live(), laeuft: laeuftId() === sollG, wechseln: await rT,
      wartebild: !document.getElementById('sr-loading').classList.contains('hidden') };
    switchTab('home'); await warte(300);
    aus.gleichzeitig.danach = live();
    return aus;
  });
  await b.close();

  const S = w.start;
  const sOk = S.ms !== null && S.ms < 100 && S.live === 1 && S.bilder;
  melde('WIRKUNG · Die Abdeckung „Kamera wird gestartet…“ geht mit dem ersten Bild weg, nie davor', w.abdeckung.da && w.abdeckung.weg >= w.abdeckung.bild - 40 && w.abdeckung.weg - w.abdeckung.bild <= 400,
    'erstes Bild nach ' + w.abdeckung.bild + ' ms, Abdeckung weg nach ' + w.abdeckung.weg + ' ms');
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

  const fOk = w.front.ok === true && w.front.live === 1 && w.front.leiste === false && w.front.seite === 'user' && w.front.wartet === false
    && w.rueck.seite === 'environment' && w.rueck.leiste >= 2;
  melde('WIRKUNG · Front/Rück wechseln: genau eine Kamera, keine Rückkamera-Leiste vor der Frontkamera; zurück steht sie wieder', fOk,
    fOk ? '1 laufender Track, Leiste verborgen (gemessen nach der Feststellung, nicht im Warten) · zurück ' + w.rueck.leiste + ' Objektive' : JSON.stringify([w.front, w.rueck]));

  melde('WIRKUNG · Scanner verlassen: keine Kamera läuft mehr', w.verlassen.live === 0,
    w.verlassen.live === 0 ? '0 laufende Tracks' : w.verlassen.live + ' Tracks laufen weiter');

  const vOk = w.waehrend.live === 0 && !w.waehrend.stream;
  melde('WIRKUNG · Scanner verlassen, während die Kamera noch öffnet: sie geht danach nicht an', vOk,
    vOk ? 'die verspätete Kamera wurde sofort geschlossen'
      : JSON.stringify(w.waehrend) + ' — die Kamera lief ohne Scanner weiter (Aufnahme-Symbol, Akku)');

  const Zm = w.zoom;
  const zOk = Zm.art === 'beides' && Zm.pille && Zm.knoepfe === 1 && Zm.kopf && Zm.linsen >= 3 && Zm.offen === Zm.linsen
    && Zm.gelaufen === Zm.linsen && Zm.beim.length >= Zm.linsen - 1 && Zm.beim.every(x => x === 0) && Zm.live === 1 && Zm.bilder
    && Zm.danach.pille && Zm.danach.knoepfe === Zm.linsen;
  melde('WIRKUNG · Zoom gemeldet + drei Kameras: Pille und EIN Knopf; aufgeklappt läuft nacheinander JEDE Kamera, die alte war je vorher zu', zOk,
    zOk ? '„' + Zm.kopfText.trim() + '“ · ' + Zm.gelaufen + ' von ' + Zm.linsen + ' Kameras gelaufen · beim Öffnen lief je 0 · danach 1 · Bilder kommen · Pille und Leiste stehen'
      : JSON.stringify(Zm) + ' — mit gemeldetem Zoom muss jedes gelistete Objektiv erreichbar bleiben');

  const Ue = w.ueberholt;
  const uOk = Ue.live === 1 && Ue.istStream && Ue.geteilt && Ue.video && Ue.danach === 0;
  melde('WIRKUNG · der überholte Start antwortet nach dem neueren: genau eine Kamera, sie IST `stream` und der geteilte Zeiger; verlassen → keine', uOk,
    uOk ? '1 laufender Track = stream = _gsSharedCameraStream = video.srcObject · nach dem Verlassen 0'
      : JSON.stringify(Ue) + ' — der überholte Start hat dem laufenden die Kamera aus der Hand genommen (sie läuft weiter, stopCamera findet sie nicht)');

  const En = w.ende;
  const eOk = En.vor.live === 1 && En.vor.pille && En.anfragen === 0 && En.upload && !En.cam && En.text === 'Die Kamera wurde unterbrochen' && En.retry
    && !En.pille && En.leiste === 0 && !En.stream && En.live === 0;
  melde('WIRKUNG · die Kamera endet von aussen: Fehlerbild „Die Kamera wurde unterbrochen“ mit „erneut öffnen“, keine Bedienelemente, keine Anfrage von selbst', eOk,
    eOk ? '0 neue Kamera-Anfragen · Pille und Leiste weg · „' + En.text + '“' : JSON.stringify(En));

  const Gl = w.gleichzeitig;
  const gOk = w.erneut.live === 1 && w.erneut.cam && !w.erneut.upload && Gl.knopf && Gl.offenMax === 1 && Gl.live === 1 && Gl.laeuft && Gl.wechseln === false && !Gl.wartebild && Gl.danach === 0;
  melde('WIRKUNG · „Kamera erneut öffnen“, dann Objektiv-Tipp, initScanner und „Wechseln“ direkt hintereinander: nie zwei Anfragen zugleich, das gewählte Objektiv läuft', gOk,
    gOk ? 'höchstens 1 Anfrage zugleich offen · 1 laufender Track · „Wechseln“ tat nichts · das Wartebild ist weg · nach dem Verlassen 0'
      : JSON.stringify([w.erneut, Gl]));

  if (fehler.length) melde('WIRKUNG · keine JS-Fehler', false, fehler.slice(0, 3).join(' | '));
}
