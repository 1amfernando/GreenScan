#!/usr/bin/env node
/**
 * contrast_check.js — misst den WCAG-Kontrast jeder sichtbaren Textstelle in
 * beiden Modi.
 *
 * v31.37: misst jetzt PIXELGENAU. Die erste Fassung las die Hintergrundfarbe
 * aus getComputedStyle und stieg dabei die Elternkette hoch — und uebersprang
 * alles mit background-image, also jeden Farbverlauf. Genau dort lag der
 * schlimmste Fall der ganzen App: „Natur entdecken" im Hero der Startseite mit
 * 1,31:1. Das Werkzeug meldete „0 Stellen unter AA", waehrend die Ueberschrift
 * praktisch unsichtbar war.
 *
 * Jetzt: die Seite wird zweimal aufgenommen — einmal normal, einmal mit
 *   *{color:transparent}
 * Das laesst das Layout unveraendert (Text ENTFERNEN liess es umfliessen und
 * lieferte falsche Koordinaten) und zeigt den reinen Hintergrund. Aus dem
 * zweiten Bild wird unter jeder Textstelle der Median eines kleinen Feldes
 * gelesen. Damit sind Verlaeufe, Bilder und halbtransparente Schichten
 * automatisch richtig beruecksichtigt.
 *
 * Bewusst NICHT gemeldet: reine Emoji — deren color-Eigenschaft sagt nichts
 * ueber die Darstellung.
 *
 *   node scripts/contrast_check.js [datei.html]
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const FILE = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..', 'index.html');
// v33.60: ALLE elf Tabs. Bis hierher standen hier neun — `map` und `scanner` fehlten, ohne
// Grund im Text; render_check, touch_check und a11y_check fuhren seit jeher elf. Erster Lauf
// ueber die Karte: 3 Stellen hell, 1 dunkel („Bitte kurz warten“ 2,61:1).
const TABS = ['home','garden','wissen','favs','search','social','market','recipes','remedies','map','scanner'];
// v31.77: Fenster mitmessen. Die Grenze aus CLAUDE.md §7.1 („was in einem
// geschlossenen Fenster steckt, sehen sie nicht") hat mich in v31.76 eine
// Aenderung kosten lassen, die eine Falschmeldung war — und den einen echten
// Fund (der Knopf „Plan speichern", weiss auf #f57c00, 2,70:1) monatelang
// verdeckt. Der KI-Planer ist das groesste dieser Fenster; er wird jetzt
// gerendert und in Bildschirmhoehen durchgescrollt.
const SEED_MOD = require('./_seed.js');
const W = 412, H = 915;
// v33.60: ein TEIL-Lauf zum Entwickeln eines Falls. Der ganze Pruefstand
// braucht rund vier Minuten; wer ein Fenster dazubaut, faehrt Rot, Gruen und
// jede Gegenprobe sonst je einmal ganz. `GS_KONTRAST_NUR=<regex>` misst nur
// die Fenster, deren Name passt (keine Tabs) — und der Bericht SAGT es, damit
// niemand einen Teil-Lauf fuer das Ganze haelt.
const NUR = process.env.GS_KONTRAST_NUR ? new RegExp(process.env.GS_KONTRAST_NUR) : null;
// v33.60: ein Tab wird in hoechstens so vielen Bildschirmhoehen durchfahren.
const TAB_ABSCHNITTE_MAX = 12;
// `GS_KONTRAST_TABS=home,map` misst nur diese Tabs und KEIN Fenster — fuer Gegenproben an
// einer Stelle in einem Tab (der ganze Lauf dauert fuenf Minuten). Ein Teil-Lauf, kein Urteil.
const NUR_TABS = process.env.GS_KONTRAST_TABS ? process.env.GS_KONTRAST_TABS.split(',').map(x => x.trim()).filter(Boolean) : null;

// Stellen unter AA, die bekannt und NICHT behoben sind — namentlich, mit Grund. Sie zaehlen nicht als Rot, stehen aber in jedem
// Bericht. Kein Muster ueber Fenster hinweg: jede Zeile nennt ihr Fenster und ihren Text. Geht eine nicht mehr auf, sagt es der Lauf.
const FREMD_23 = 'liegt fertig geaendert in einer anderen Sitzung (23.12.2026), danach nachziehen: ';
const OFFEN = [
  { fenster: /^krankheiten$/, text: /^⚗️ Mangel$/, grund: FREMD_23 + 'gsBuildDiseaseModal' },
  { fenster: /^gsInsightsOpen$/, text: /Knowledge-DB|im Garten$|Pflanzenarten ·|Die Liste wird täglich|Bestäuber-Score ·/, grund: FREMD_23 + 'gsInsightsOpen, gsBuildInsightsModal' },
  { fenster: /^dossier-voll-pilze-/, text: /^(⚠️ VERWECHSLUNGS-RISIKO|Pruef |Prüf-(Unterschied|Geruch|Ort|Sporen)|👁 Visuell|👃 Geruch|🌲 Habitat|🔬 Sporen|MITTEL)/, grund: FREMD_23 + '_gsMushroomLoadDetailExtras' },
  { fenster: /^ergebnis-pilz-sicher$/, text: /^🟠 MITTEL$/, grund: FREMD_23 + '_gsPilzRisiko' },
];
const offenGesehen = new Set();
const istOffen = o => { const e = OFFEN.find(x => x.fenster.test(o.tab) && x.text.test(o.t)); if (e) offenGesehen.add(e); return e; };

const lum = c => { const s = c.map(v => { v /= 255; return v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); });
                   return .2126*s[0] + .7152*s[1] + .0722*s[2]; };
const cr = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1,l2)+.05) / (Math.min(l1,l2)+.05); };

// v33.59: die gemeinsamen Beispieldaten aus _seed.js, mit ihrer Sitzung. Bis hierher
// stand ein eigener kleiner Seed da („nur Anmeldung und Sprache") mit einem Token ohne
// drei Teile — gsSecurityInit raeumte ihn nach 500 ms ab, und jeder Tab wurde ABGEMELDET
// vermessen (Anmeldebildschirm von Hand verborgen). Der volle Seed statt nur der Sitzung:
// gemessen soll die App sein, wie eine Person mit Pflanzen, Aufgaben und Geraet sie sieht
// — mit dem Leerzustand allein fehlten genau die Karten mit den meisten Farben.
const SEED = SEED_MOD;

// Alle Textstellen im sichtbaren Bereich mit Kasten, Farbe und Deckkraft
const STELLEN = () => {
  const out = [];
  // v31.77: alles, was FEST oder KLEBEND ueber dem Inhalt liegt, einmal
  // einsammeln. Hit-Testing allein reicht nicht: eine Kopfleiste mit
  // pointer-events:none faengt keinen Treffer ab, verdeckt den Text aber
  // trotzdem — und dann wird ein Hintergrund gemessen, den es an dieser
  // Stelle gar nicht gibt. Genau so kamen im Planer-Fenster 1,93:1 fuer eine
  // Marke heraus, die in Wahrheit 7:1 hat.
  const deckel = [];
  document.querySelectorAll('*').forEach(el => {
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'sticky') return;
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return;
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return;
    // Nur was wirklich deckt: eine durchsichtige Huelle verdeckt nichts.
    const bg = (cs.backgroundColor.match(/[\d.]+/g) || []);
    const deckend = (bg.length < 4 || +bg[3] > 0.05) || (cs.backgroundImage && cs.backgroundImage !== 'none') || cs.backdropFilter !== 'none';
    if (!deckend) return;
    deckel.push({ el: el, r: r });
  });
  // v33.55: ein Deckel verdeckt nur, was UNTER ihm liegt. `#app` ist selbst
  // ein fester, deckender Kasten ueber dem ganzen Bildschirm — ohne diese
  // Frage galt JEDER Text in einem Dialog, der direkt am <body> haengt
  // (Rueckfragen, Teilen-Vorschau, …), als verdeckt, und keiner davon wurde
  // je vermessen. Zwei feste Schichten auf oberster Ebene ordnet der z-index,
  // bei Gleichstand die Reihenfolge im Dokument. Innerhalb von #app aendert
  // sich nichts: dort liegen Text und Deckel in derselben Schicht.
  const zahl = (e) => { const z = parseInt(getComputedStyle(e).zIndex, 10); return isNaN(z) ? 0 : z; };
  const schicht = (e) => {
    let w = null;
    for (let q = e; q && q !== document.documentElement; q = q.parentElement) if (getComputedStyle(q).position === 'fixed') w = q;
    return w;
  };
  const verdeckt = (el, r) => {
    const sEl = schicht(el);
    return deckel.some(d => {
      if (d.el === el || d.el.contains(el) || el.contains(d.el)) return false;
      if (!(r.left < d.r.right - 1 && r.right > d.r.left + 1 && r.top < d.r.bottom - 1 && r.bottom > d.r.top + 1)) return false;
      if (sEl && !sEl.contains(d.el)) {
        const sD = schicht(d.el) || d.el;
        if (sD !== sEl) {
          const zE = zahl(sEl), zD = zahl(sD);
          if (zE > zD) return false;
          if (zE === zD && (sD.compareDocumentPosition(sEl) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
        }
      }
      return true;
    });
  };

  document.querySelectorAll('*').forEach(el => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    // v31.37: inaktive Bedienelemente nimmt WCAG 1.4.3 ausdruecklich aus —
    // ein ausgegrauter Knopf SOLL gedaempft aussehen. Ohne diese Ausnahme
    // meldete der Pruefstand den deaktivierten „Teilen"-Knopf als Fehler.
    if (el.disabled || el.closest('[disabled],[aria-disabled="true"]')) return;
    // Brett f21c: Eingabefelder. Wert und Platzhalter sind keine Textknoten — bis hierher standen sie nur im
    // Anmeldebildschirm in einer Messung. Gemessen werden BEIDE Zustaende (getippt und, wo es einen gibt, der
    // Platzhalter), gleich welcher gerade zu sehen ist: das Feld bleibt dasselbe, sobald jemand tippt.
    const feld = el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && !/^(checkbox|radio|range|file|hidden|color|button|submit|reset|image)$/.test(el.type));
    const t = feld ? 'Feld ' + (el.id || el.name || el.placeholder || '') : [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').trim();
    if (t.length < 2) return;
    // Reine Emoji: die color-Eigenschaft sagt nichts ueber die Darstellung.
    if (!/[a-zA-Z0-9À-ɏ]/.test(t)) return;
    const r = el.getBoundingClientRect();
    if (r.width < 6 || r.height < 6 || r.bottom < 0 || r.top > innerHeight) return;
    // v31.37: nur messen, was an seiner eigenen Stelle auch OBENAUF liegt.
    // Ohne diese Pruefung meldete das Werkzeug Text, der hinter der fixierten
    // Navigationsleiste liegt (z.B. „Mein Garten" bei y=906 von 915) — dort
    // wird ein Hintergrund gemessen, den niemand sieht.
    const mx = Math.round(r.left + r.width/2), my = Math.round(r.top + r.height/2);
    if (mx < 0 || my < 0 || mx >= innerWidth || my >= innerHeight) return;
    // v31.77: nicht nur die MITTE pruefen, sondern auch die Ecken. Im
    // Planer-Fenster liegt eine klebende, halbdurchsichtige Kopfleiste ueber
    // dem Inhalt; ein Text, dessen Mitte noch frei ist, dessen Rand aber
    // schon darunter steckt, wurde gegen einen Hintergrund gemessen, den es
    // an dieser Stelle gar nicht gibt — gemeldet wurden 1,93:1 fuer eine
    // Marke, die in Wahrheit 7:1 hat. Wer nicht ganz frei liegt, wird nicht
    // vermessen.
    const meins = (x, y) => {
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
      const o = document.elementFromPoint(x, y);
      return !!o && (o === el || el.contains(o) || o.contains(el));
    };
    if (!meins(mx, my)) return;
    if (!meins(Math.round(r.left) + 3, Math.round(r.top) + 2)) return;
    if (!meins(Math.round(r.right) - 3, Math.round(r.bottom) - 2)) return;
    if (verdeckt(el, r)) return;
    // v31.78: und was von einem scrollenden Vorfahren ABGESCHNITTEN wird,
    // ebenfalls nicht. `elementFromPoint` hilft hier nicht: es liefert an
    // dieser Stelle den Vorfahren selbst, und der ENTHAELT das Element —
    // die Pruefung oben winkt es also durch. Gemessen wird dann der
    // Modal-Schleier statt der weissen Karte: vier Zeilen des
    // Bluehkalenders kamen so auf 1,2:1, obwohl sie in Wahrheit 18:1 haben.
    for (let q = el.parentElement; q && q !== document.documentElement; q = q.parentElement) {
      const qs = getComputedStyle(q);
      if (qs.overflow === 'visible' && qs.overflowY === 'visible' && qs.overflowX === 'visible') continue;
      const qr = q.getBoundingClientRect();
      if (qr.width < 2 || qr.height < 2) continue;
      if (r.top < qr.top - 1 || r.bottom > qr.bottom + 1 || r.left < qr.left - 1 || r.right > qr.right + 1) return;
    }
    // v31.57: Die Pruefung oben nimmt die MITTE, die Messung weiter unten
    // nimmt die GANZE Box. Solange beide nicht dasselbe pruefen, entsteht
    // genau ein Falschalarm: ein Text, dessen Mitte noch frei liegt, dessen
    // untere Kante aber schon unter der fixierten Leiste steckt. Der
    // Median-Hintergrund ueber die Box ist dann halb Leiste — gemessen 1,27:1
    // an einer Stelle, die in Wahrheit unveraendert und lesbar ist (im selben
    // Lauf gegen origin/main nachgewiesen: identische Farben, identische
    // Kachel, nur 158px tiefer). Wer scrollt, sieht sie ganz.
    // Also: was die Leiste ANSCHNEIDET, wird gar nicht erst vermessen.
    const _leiste = document.querySelector('.tabs');
    if (_leiste) {
      const lr = _leiste.getBoundingClientRect();
      if (lr.height > 0 && r.bottom > lr.top + 1) return;
    }
    let op = 1;
    for (let q = el; q && q !== document.documentElement; q = q.parentElement) op *= parseFloat(getComputedStyle(q).opacity || 1);
    // SVG-Text malt mit `fill`, nicht mit `color` — bis hierher stand die geerbte Schriftfarbe im Bericht (Waldgarten: 17,17,17 statt weiss).
    const m = ((el instanceof SVGElement ? cs.fill : cs.color).match(/[\d.]+/g) || [0,0,0]).map(Number);
    if (feld) {
      const zeig = (was, farbe, deck) => { const f = (farbe.match(/[\d.]+/g) || [0,0,0]).map(Number); out.push({
        t: (was + ' ' + (el.id || el.name || el.placeholder || el.tagName)).slice(0, 34), feld: true,
        x: Math.round(r.left + 3), y: Math.round(r.top + r.height / 2 - 4), w: 8, h: 8,   // linker Innenabstand: dort steht keine Glyphe
        fg: f.slice(0, 3), alpha: (f.length > 3 ? f[3] : 1) * op * deck, fs: parseFloat(cs.fontSize), fw: parseInt(cs.fontWeight) || 400,
        sel: el.tagName + (el.id ? '#' + el.id : '') + (was === 'getippt' ? '' : '::placeholder') }); };
      zeig('getippt', cs.color, 1);
      if (el.placeholder) { const ps = getComputedStyle(el, '::placeholder'); zeig('Platzhalter', ps.color, parseFloat(ps.opacity || 1)); }
      return;
    }
    out.push({
      t: t.slice(0, 34),
      x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
      fg: m.slice(0, 3), alpha: (m.length > 3 ? m[3] : 1) * op,
      fs: parseFloat(cs.fontSize), fw: parseInt(cs.fontWeight) || 400,
      sel: el.tagName + (el.id ? '#'+el.id : '') +
           (typeof el.className === 'string' && el.className ? '.'+el.className.trim().split(/\s+/)[0] : ''),
    });
  });
  return out;
};

// Laeuft in der Seite: ein Dossier, dessen Zeile JEDES Feld traegt, das der Renderer liest.
const DOSSIER_VOLL = async (sektion, fn, fest) => {
  const f = window[fn];
  if (typeof f !== 'function' || typeof gsWave9OpenDetail !== 'function' || !window._gsWave9Cache) return 0;
  const q = f.toString(), zeile = { slug: 'pruef-voll' };
  const felder = [...new Set([...q.matchAll(/\br\.([a-z]\w*)/g)].map(m => m[1]))].filter(k => k !== 'slug');
  felder.forEach(k => {
    if (new RegExp('Array\\.isArray\\(r\\.' + k + '\\)|_gsWave9ListSection\\([^;]*?r\\.' + k + '\\b|r\\.' + k + '\\.(map|forEach|join)').test(q)) zeile[k] = ['Prüfwert eins', 'Prüfwert zwei'];
    else if (new RegExp('r\\.' + k + '\\s*===\\s*true').test(q)) zeile[k] = true;
    else if (/(_cm|_g|_m|_years?|_days|_chf|_kg|_min|_max|_count|_pct|_percent)$/.test(k)) zeile[k] = 12;
    else zeile[k] = 'Prüfwert ' + k.replace(/_/g, ' ');
  });
  Object.assign(zeile, fest);
  if (felder.length < 8) throw new Error(fn + ': nur ' + felder.length + ' Felder gelesen — die Suche sieht den Renderer nicht');
  // Der Bildvergleich im Pilz-Dossier fragt den Server: eine gestellte Zeile je Risiko-Stufe. Zurueck beim Aufraeumen (messeFenster).
  if (sektion === 'pilze') {
    window.__gsSbEcht = window.sbFetch;
    window.sbFetch = async (u) => /mushroom_lookalikes/.test(u) ? { data: ['hoch', 'mittel', 'gering'].map(s => ({ edible_slug: 'pruef-voll', lookalike_slug: 'pruef_' + s, confusion_risk: s,
      visual_differences: 'Prüf-Unterschied', smell_differences: 'Prüf-Geruch', habitat_differences: 'Prüf-Ort', spore_print_differences: 'Prüf-Sporen', pro_tip: 'Prüf-Tipp' })), error: null } : { data: [], error: null };
  }
  const alt = window._gsWave9Cache[sektion];
  window._gsWave9Cache[sektion] = { rows: [zeile], fetchedAt: Date.now() };
  try { gsWave9OpenDetail(sektion, 'pruef-voll'); } finally { if (alt === undefined) delete window._gsWave9Cache[sektion]; else window._gsWave9Cache[sektion] = alt; }
  await new Promise(ok => setTimeout(ok, 700));
  const mc = document.getElementById('modal-content'), txt = (mc && mc.textContent) || '';
  if (!/Prüfwert/.test(txt)) throw new Error('dossier-voll-' + sektion + ': keine Prüfwerte im Fenster');
  if (sektion === 'pilze' && !/MITTEL/.test(txt)) throw new Error('dossier-voll-pilze: das Risiko-Abzeichen „MITTEL“ steht nicht da');
  const dm = document.getElementById('detail-modal');
  if (dm) { dm.style.display = 'flex'; dm.classList.add('open'); }
  return mc;
};

async function medianFarben(leser, pngBuffer, punkte) {
  // Screenshot in ein Canvas legen und dort auslesen — kein PNG-Dekoder noetig.
  return leser.evaluate(async ({ dataUrl, punkte, W, H }) => {
    const img = new Image();
    await new Promise(res => { img.onload = res; img.src = dataUrl; });
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const at = (x, y) => { x = Math.min(c.width-1, Math.max(0, x)); y = Math.min(c.height-1, Math.max(0, y));
                           const i = (y*c.width + x) * 4; return [d[i], d[i+1], d[i+2]]; };
    return punkte.map(p => {
      const px = [];
      // Ein Feld statt eines Pixels: Emoji bleiben bei color:transparent
      // sichtbar und wuerden einen Einzelpixel verfaelschen.
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -Math.floor(p.w/2)+2; dx <= Math.floor(p.w/2)-2; dx += Math.max(2, Math.floor(p.w/14)))
          px.push(at(Math.round(p.x + p.w/2 + dx), Math.round(p.y + p.h/2 + dy)));
      if (!px.length) px.push(at(Math.round(p.x + p.w/2), Math.round(p.y + p.h/2)));
      px.sort((a, b) => (0.2126*a[0]+0.7152*a[1]+0.0722*a[2]) - (0.2126*b[0]+0.7152*b[1]+0.0722*b[2]));
      return px[Math.floor(px.length/2)];
    });
  }, { dataUrl: 'data:image/png;base64,' + pngBuffer.toString('base64'), punkte, W, H });
}

(async () => {
  const br = await chromium.launch();
  const leser = await (await br.newContext()).newPage();   // nur zum Pixel-Lesen
  await leser.goto('data:text/html,<title>px</title>');

  // v33.60: ein TOR — unterAA zaehlt ueber beide Modi und die gerechneten Paare.
  // v33.72: dazu dynFehler — Durchgang 3 (Dialoge, die sich selbst an den <body>
  // haengen): einer, der nicht aufgeht, oder ein DYN_AUS-Name, den es nicht mehr gibt.
  let unterAA = 0, dynFehler = 0, toastFehler = 0, bannerFehler = 0, anmeldeFehler = 0;   // toastFehler (Scheibe 5): ein Toast-Typ, der sich nicht vermessen liess
  for (const dark of [false, true]) {
    const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
    await p.addInitScript(SEED);
    // Brett f21c: der Startbildschirm ist nach Sekunden weg. Festgehalten wird sein Markup, gezeigt und gemessen als Fenster „startbild“.
    await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.getElementById('gs-splash'); window.__gsStartbild = s ? s.outerHTML : ''; }));
    await p.goto('file://' + FILE, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForTimeout(3500);
    // v33.60: erst wegblenden, wenn der Anmeldebildschirm DA ist (scripts/_seed.js
    // anmeldebildWeg). Kam er danach, lag er auf z-index 9999999 ueber allem:
    // jedes Fenster meldete dann seine eigenen „12 Textstellen" (69 von 102
    // Zeilen), und der eine echte Fund des Dunkelmodus verschwand.
    await SEED_MOD.anmeldebildWeg(p);
    // Scheibe 5 (CI-Nachlauf zu #370, 02.12.2026): der EINE Toast der App (.gs-toast) wird nicht mehr entfernt.
    // Bis hierher stand hier `[class*="toast"] … e.remove()`. Die App haelt ihren Toast in einer Variablen
    // (_gsToastEl) und legt ihn nur einmal an: stand beim Start einer da („Sprache: Deutsch“), hing er danach
    // ausserhalb des Dokuments, und JEDER spaetere Toast des Laufs blieb unsichtbar — also auch unvermessen.
    // Die Warn-Flaeche trug weisse Schrift mit 4,07:1 und stand in keinem Bericht. Seit Scheibe 5 gibt es den
    // Start-Toast nicht mehr; der Toast des Markt-Tabs („konnte nicht geladen werden“) erschien mitten in der
    // Messung, halb eingeblendet, und der Lauf wurde rot — je nach Last.
    // Jetzt: waehrend der Tabs und Fenster sind Toasts ausgeblendet (ein Stil, kein Entfernen — sie kommen und
    // gehen nach der Uhr und ueberdecken, was gemessen werden soll), und am Ende jedes Modus wird JEDER Typ
    // gezielt gezeigt, nach dem Uebergang vermessen und auf Weiss nachgerechnet („Toasts“ weiter unten).
    await p.evaluate(d => {
      document.querySelectorAll('[class*="toast"],[id*="toast"]').forEach(e => { if (e.closest && e.closest('.gs-toast')) return; e.remove(); });
      const st = document.createElement('style');
      st.id = 'gs-pruef-toast-aus';
      st.textContent = '.gs-toast{display:none!important}';
      document.head.appendChild(st);
      document.body.classList.toggle('dark', d);
    }, dark);

    const gefunden = new Map();
    const tabZeilen = [];
    const gestelltZu = [];
    for (const t of (NUR ? [] : (NUR_TABS || TABS))) {
      try { await p.evaluate(t => switchTab(t), t); } catch (e) {}
      await p.waitForTimeout(700);
      // v33.60: der GANZE Tab, nicht nur sein erster Bildschirm. Bis hierher stand
      // hier `window.scrollTo(0, 0)` und EIN Bild von 412×915 — alles unterhalb der
      // ersten Bildschirmhoehe war nie vermessen (die Startseite ist 1'530 px hoch,
      // Rezepte ueber 10'000). Erster Lauf ueber die ganzen Tabs: 2 Stellen hell,
      // 3 dunkel — der Tagesquiz-Knopf der Startseite mit 2,19:1 im Dunkelmodus.
      // Gerollt wird der Kasten, der wirklich rollt (der aktive Bildschirm oder
      // einer seiner Nachfahren), in Bildschirmhoehen mit 200 px Ueberlappung;
      // der Deckel (12 Abschnitte) haelt die Laufzeit, und die Zeile je Tab nennt,
      // wie viel vermessen wurde — ohne sie saehe ein Tab, der nicht rollt, aus
      // wie einer ohne Fehler.
      const hochT = await p.evaluate(() => {
        const sc = document.querySelector('.screen.active');
        window.__gsTabScroll = null;
        const kand = [sc].concat(sc ? Array.from(sc.querySelectorAll('*')) : [])
          .filter(e => e && e.scrollHeight > e.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.clientHeight > 300);
        if (kand.length) window.__gsTabScroll = kand[0];
        return { h: window.__gsTabScroll ? window.__gsTabScroll.scrollHeight : document.documentElement.scrollHeight,
                 wer: window.__gsTabScroll ? ('#' + window.__gsTabScroll.id || window.__gsTabScroll.tagName) : 'Fenster' };
      });
      const schritteT = Math.max(1, Math.min(TAB_ABSCHNITTE_MAX, Math.ceil(hochT.h / (H - 200))));
      let nT = 0;
      for (let si = 0; si < schritteT; si++) {
        await p.evaluate(y => { if (window.__gsTabScroll) window.__gsTabScroll.scrollTop = y; else window.scrollTo(0, y); }, si * (H - 200));
        await p.waitForTimeout(si ? 220 : 150);
        const stellen = await p.evaluate(STELLEN);
        if (!stellen.length) continue;
        nT += stellen.length;
        await p.evaluate(() => {
          const s = document.createElement('style');
          s.id = 'gs-nur-hintergrund';
          s.textContent = '*{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;}svg text,svg tspan{fill:transparent!important;}';
          document.head.appendChild(s); return true;
        });
        await p.waitForTimeout(120);
        const shot = await p.screenshot({ clip: { x: 0, y: 0, width: W, height: H } });
        await p.evaluate(() => { const s = document.getElementById('gs-nur-hintergrund'); if (s) s.remove(); });

        const bgs = await medianFarben(leser, shot, stellen);
        stellen.forEach((s, i) => {
          const bg = bgs[i];
          const eff = s.fg.map((v, k) => Math.round(s.alpha*v + (1-s.alpha)*bg[k]));
          const r = cr(eff, bg);
          const gross = s.fs >= 24 || (s.fs >= 18.66 && s.fw >= 700);
          const min = gross ? 3 : 4.5;
          if (r >= min) return;
          const k = s.sel + '|' + s.t;
          if (!gefunden.has(k)) gefunden.set(k, { ...s, r: Math.round(r*100)/100, min, bg, tab: t + (si ? ' ↓' + (si + 1) : '') });
        });
      }
      await p.evaluate(() => { if (window.__gsTabScroll) window.__gsTabScroll.scrollTop = 0; else window.scrollTo(0, 0); });
      tabZeilen.push(t + ' ' + nT + '/' + schritteT + (hochT.h > schritteT * (H - 200) + 200 ? '+' : ''));
    }
    if (tabZeilen.length) console.log('  Tabs (Textstellen/Abschnitte; „+“ = hoeher als der Deckel von ' + TAB_ABSCHNITTE_MAX + '): ' + tabZeilen.join(' · '));

    // ── Fenster ──────────────────────────────────────────────────────────
    // Was in einem geschlossenen Fenster steckt, sah der Pruefstand bis
    // v31.76 nie. Jedes Fenster hier oeffnet sich selbst, wird ungefaltet
    // gerendert (verborgene Reiter werden nicht gemessen) und in
    // Bildschirmhoehen durchgescrollt.
    const FENSTER = [
      ['planer', ({ plan, agro }) => {
        window._gsPPagroCache = { ts: Date.now(), rows: agro };
        window._gsPP = window._gsPP || {};
        _gsPP.plan = plan; _gsPP.data = { area: 12, width: 4, length: 3 };
        _gsPP.weather = { location: 'Zürich', totalPrecip14: 18, avgTemp14: 17, avgSunshine14: 6 };
        plan._gespeichert = new Date(Date.now() - 21*86400000).toISOString();
        if (typeof _gsPlanPruefwerk === 'function') _gsPlanPruefwerk(plan, _gsPP.data);
        if (typeof openModal === 'function') openModal('modal-planner-pro');
        if (typeof gsPPgoStep === 'function') gsPPgoStep(5);
        const ld = document.getElementById('pp-plan-loader'); if (ld) ld.style.display = 'none';
        const ac = document.getElementById('pp-plan-actions'); if (ac) ac.classList.remove('hidden');
        const res = document.getElementById('pp-plan-result');
        if (!res) return 0;
        res.style.display = 'block';
        res.innerHTML = gsPPrenderPlan(plan, _gsPP.data);
        return res;
      }],
      // v31.99: das Scan-Ergebnis. Es ist der Bildschirm, auf dem jemand
      // ueber Giftigkeit liest — dort ist schlechter Kontrast am teuersten,
      // und gemessen wurde er bis hierher nie (er gehoert zu keinem der elf
      // Tabs). Der Fall ist bewusst der gefaehrliche: eine Art, die unsere
      // Liste giftiger fuehrt als die Bestimmung.
      ['scan-ergebnis', () => {
        // Der Scanner-Tab MUSS aktiv sein: `#scan-result` liegt darin, und ein
        // ausgeblendeter Tab hat Hoehe 0 — die Karte war beim ersten Anlauf
        // vollstaendig da (71 Textknoten) und trotzdem unmessbar. Genau
        // deshalb nennt der Bericht je Fenster die Zahl der Stellen.
        try { if (typeof switchTab === 'function') switchTab('scanner'); } catch (_) {}
        window.gsScanStatusShow = () => {}; window.gsStopScanStatus = () => {};
        window.gsScanPersistToCloud = () => Promise.resolve(true);
        window.gsAddToScanHistory = () => {}; window.gsHaptic = () => {};
        // v32.01: so tun, als laege ein erstes Foto vor — sonst rendert der
        // Knopf „Zweites Foto" nicht, und ein neues Bedienelement auf einem
        // Sicherheits-Bildschirm bliebe ungemessen.
        window._gsLastScanB64 = 'AAAA';
        if (typeof showScanResult !== 'function') return 0;
        showScanResult({
          name: 'Herbstzeitlose', latin: 'Colchicum autumnale', family: 'Colchicaceae',
          category: 'wildpflanze', confidence: 71, edible: true, toxic: false, toxicity: 0,
          description: 'Schmale Blätter, im Frühjahr ohne Blüte.',
          habitat: 'Fettwiesen, Auen', season: 'Aug–Okt', uses: '',
          warning: 'Alle Pflanzenteile stark giftig.',
          diagnostic_features: ['Blätter aus dem Boden', 'Kein Knoblauchgeruch', 'Fleischige Blattbasis'],
          next_photo_hint: 'Blattbasis und Zwiebel freilegen',
          alternatives: [
            { name: 'Bärlauch', latin: 'Allium ursinum', confidence: 62, distinguishing_feature: 'Knoblauchgeruch', toxicity: 0, edible: true },
            { name: 'Maiglöckchen', latin: 'Convallaria majalis', confidence: 24, distinguishing_feature: 'Zwei Blätter an einem Stiel', toxicity: 5, edible: false },
          ],
          lookalike_warning: 'Verwechslung mit Bärlauch ist tödlich.',
          _shotCount: 1, _qual: { messbar: true, quality: 44, blur: 38, light: 52, warnings: ['etwas unscharf'] },
        });
        const res = document.getElementById('scan-result');
        if (!res) return 0;
        res.style.display = 'block';
        return res;
      }],
      // v32.08: die Analyse-Ansicht. Man sieht sie mehrere Sekunden lang,
      // waehrend die KI antwortet — und sie war nie vermessen. Der Zustand
      // wird hier von Hand hergestellt (ein abgehakter, ein laufender, ein
      // offener Schritt), damit alle drei Farben vorkommen.
      ['scan-analyse', () => {
        try { if (typeof switchTab === 'function') switchTab('scanner'); } catch (_) {}
        const res = document.getElementById('scan-result');
        if (!res || typeof _gsSchritteHtml !== 'function') return 0;
        res.style.display = 'block';
        res.innerHTML = '<div class="analyzing gs-scanview">' +
          '<div class="gs-scanfoto" id="gs-scanfoto"><canvas class="gs-scangitter"></canvas>' +
          '<span class="gs-scanecke gs-se-lo"></span><span class="gs-scanecke gs-se-ro"></span>' +
          '<span class="gs-scanzahl">2 Fotos</span></div>' +
          _gsSchritteHtml() +
          '<p style="font-size:var(--fs-sm);color:var(--muted);margin-top:2px;">Multi-Shot: 2 Fotos werden kombiniert → höhere Genauigkeit</p>' +
          '</div>';
        gsSchritt('bild', 'fertig', 'Schärfe 72 · Licht 80');
        gsSchritt('ort', 'fertig', 'Juli · Sommer · aus dem Foto');
        gsSchritt('cache', 'fertig', 'kein Treffer');
        gsSchritt('ki', 'laeuft', '6 s');
        return res;
      }],
      // v32.20: „Ohne Netz eingrenzen". Sechs Sicherheitsstufen als farbige
      // Plaketten in einer Liste — genau die Stelle, an der in v31.99 schon
      // einmal 3,27:1 stand, und diesmal in einer anderen Umgebung.
      ['eingrenzen', () => {
        if (typeof gsEingrenzenOeffnen !== 'function') return 0;
        // Ohne Filter bleibt die Liste lang genug, dass alle sechs Stufen
        // vorkommen — mit Filter waere die Messung vom Zufall abhaengig.
        try { localStorage.setItem('gs_eingrenzen', JSON.stringify({ monat: 6, farbe: '', gruppe: '', hoehe: null })); } catch (_) {}
        gsEingrenzenOeffnen();
        const el = document.getElementById('detail-modal');
        if (!el) return 0;
        el.style.display = 'flex';
        return el;
      }],
      // v32.10: die Gegenprobe. Rot auf rot getoent — genau die Kombination,
      // die im Scan-Ergebnis schon einmal 3,27:1 ergab. Gemessen werden BEIDE
      // Zustaende: das Angebot und ein fertiges (widersprechendes) Urteil.
      ['scan-gegenprobe', () => {
        try { if (typeof switchTab === 'function') switchTab('scanner'); } catch (_) {}
        window.gsScanStatusShow = () => {}; window.gsStopScanStatus = () => {};
        window.gsScanPersistToCloud = () => Promise.resolve(true);
        window.gsAddToScanHistory = () => {}; window.gsHaptic = () => {};
        window._gsLastScanB64 = 'AAAA';
        if (typeof showScanResult !== 'function') return 0;
        showScanResult({
          name: 'Bärlauch', latin: 'Allium ursinum', family: 'Amaryllidaceae', category: 'wildpflanze',
          confidence: 84, edible: true, toxic: false, toxicity: 0,
          description: 'Breite Blätter mit Knoblauchgeruch.', habitat: 'Laubwälder', season: 'Apr–Jun',
          diagnostic_features: ['Breite Einzelblätter', 'Knoblauchgeruch'],
          alternatives: [
            { name: 'Herbstzeitlose', latin: 'Colchicum autumnale', confidence: 34, distinguishing_feature: 'Fleischige Blattbasis', toxicity: 5, edible: false },
            { name: 'Maiglöckchen', latin: 'Convallaria majalis', confidence: 21, distinguishing_feature: 'Zwei Blätter an einem Stiel', toxicity: 5, edible: false },
          ],
          _shotCount: 1, _qual: { messbar: true, quality: 70, blur: 66, light: 74, warnings: [] },
        });
        // Und darunter ein fertiges Urteil, damit auch dessen Farben messbar sind.
        const h = document.getElementById('gs-gegenprobe');
        if (h && typeof gsGegenprobeRender === 'function') {
          const zweit = document.createElement('div');
          zweit.className = 'sr2-card gs-gp'; zweit.id = 'gs-gegenprobe-2';
          h.parentNode.insertBefore(zweit, h.nextSibling);
          const echt = h.id; h.id = '_weg'; zweit.id = 'gs-gegenprobe';
          gsGegenprobeRender({ urteil: 'widerlegt', vertrauen: 25,
            dagegen: ['Kein Knoblauchgeruch beschrieben', 'Blattbasis wirkt fleischig'],
            dafuer: ['Blattbreite passt'], fehlend: 'Blattunterseite aus der Nähe',
            bessere_erklaerung: { name: 'Herbstzeitlose', latin: 'Colchicum autumnale', warum: 'Blattform und Standort passen besser' },
            verzehr: 'nein' }, { name: 'Bärlauch' });
          h.id = echt;
        }
        const res = document.getElementById('scan-result');
        if (!res) return 0;
        res.style.display = 'block';
        return res;
      }],
      ['blühkalender', () => {
        localStorage.setItem('gs_bl_month', '5');
        localStorage.setItem('gs_bl_tab', 'all');
        if (typeof openBluehkalender !== 'function') return 0;
        openBluehkalender();
        const dm = document.getElementById('detail-modal');
        if (dm) { dm.style.display = ''; dm.classList.add('active'); }
        return document.getElementById('modal-content');
      }],
      // v33.34: der Kalender MIT einem verletzten Hinweis (KALENDER-V2 §3).
      // Die Beispieldaten tragen keinen Regen — ohne gestellte Daten stuende
      // die neue Hinweiszeile (.gs-kal-hinweis, --c-warn-d als TEXT) in keinem
      // gemessenen Fenster. Ein Pruefstand misst, was er erreicht (v32.12).
      // REGEN und nicht Frost: Aussaatfenster haengen am Monat, der Regen
      // nicht — ein Fall, der nur im Herbst etwas zu messen hat, misst im
      // Sommer nichts und sieht dabei aus wie „keine Funde". Und die 8 mm
      // stehen in Stunde 0, weil gsRegenGefallen nur bis zur AKTUELLEN Stunde
      // zaehlt: ein Lauf um 03:00 nachts haette sonst 0 mm gemessen.
      ['kalender-hinweis', () => {
        if (typeof gsKalenderOeffnenAm !== 'function' || typeof gsHeuteTag !== 'function') return 0;
        const heute = gsHeuteTag();
        // Der Zustand wird HERGESTELLT, und zwar GANZ: dieser Pruefstand hat
        // seinen EIGENEN, winzigen Seed (nur Anmeldung und Sprache) — die
        // Beispieldaten aus scripts/_seed.js liegen hier NICHT. Ein Fall, der
        // `plant_seed_1` sucht, findet nichts und misst nichts (erster Lauf:
        // „Fenster uebersprungen"). Also Garten und Pflanzung selbst anlegen.
        // Winterhart: eine Zucchini im Freien hat ausserhalb ihrer Saison keine Aufgabe mehr — der Fall stellte im Dezember nichts her.
        try {
          if (typeof gardens !== 'undefined' && Array.isArray(gardens) && !gardens.some(g => g && g.id === 'g-kontrast'))
            gardens.push({ id: 'g-kontrast', name: 'Balkon', kind: 'balkon' });
          if (typeof plantings !== 'undefined' && Array.isArray(plantings) && !plantings.some(x => x && x.id === 'p-kontrast'))
            plantings.push({ id: 'p-kontrast', gardenId: 'g-kontrast', name: 'Lavendel', date: new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), added: new Date(Date.now() - 30 * 864e5).toISOString(),
              tasks: { water: { active: true, intervalDays: 2, lastDone: new Date(Date.now() - 3 * 864e5).toISOString() } } });
        } catch (_) {}
        const zeiten = [], regen = [];
        for (let h = 0; h < 24; h++) { zeiten.push(heute + 'T' + String(h).padStart(2, '0') + ':00'); regen.push(h === 0 ? 8 : 0); }
        localStorage.setItem('gs_weather_cache', JSON.stringify({ ts: Date.now(), data: { hourly: { time: zeiten, precipitation: regen } } }));
        gsKalenderOeffnenAm(heute);
        const mc = document.getElementById('modal-content');
        // Grund-Zeilen sind versteckt (hidden) — die Hinweiszeile nicht. Fehlt
        // sie, hat der Fall seinen Zustand nicht hergestellt: dann LAUT sein,
        // nicht still 0 zurueckgeben (ein Fenster ohne Messung sieht sonst aus
        // wie ein Fenster ohne Funde — v32.35).
        if (!mc) throw new Error('kalender-hinweis: kein #modal-content');
        if (!mc.querySelector('.gs-kal-hinweis')) throw new Error('kalender-hinweis: keine .gs-kal-hinweis-Zeile — der Fall stellt seinen Zustand nicht her');
        const dm = document.getElementById('detail-modal');
        if (dm) { dm.style.display = ''; dm.classList.add('active'); }
        return mc;
      }],
      // v33.60: das ARTENDETAIL. `openDetail(id)` nimmt einen Parameter — der
      // automatische Durchgang (Oeffner OHNE Parameter) hat es deshalb nie
      // geoeffnet, und das Fenster, in dem jemand nachliest, ob eine Art giftig
      // ist, war in keinem Modus vermessen. Gefunden beim ANSEHEN (Agent SICHT,
      // 11.11.2026): „Tödlich giftig" stand hell WEISS auf fast weisser Karte —
      // TOX[5] ist seit v31.99 {color:'#ffffff', bg:'#8e1414'}, und openDetail
      // nahm `color` allein. Dunkel stand der Warntext des Giftkastens hell auf
      // fest hellem Grund, und „Ungiftig" dunkelgruen auf dunkler Karte.
      // Zwei Arten, damit beide Enden der Skala in beiden Modi dastehen: F024
      // (Stufe 5, mit Giftkasten) und P001 (Stufe 0). Der Fall wirft, wenn die
      // Einstufung nicht gerendert ist — ein Fenster ohne Messung saehe sonst
      // aus wie eines ohne Funde (v32.35).
      ['artendetail-toedlich', () => {
        if (typeof openDetail !== 'function') return 0;
        openDetail('F024');
        const mc = document.getElementById('modal-content');
        if (!mc) throw new Error('artendetail-toedlich: kein #modal-content');
        if (!/Tödlich giftig/.test(mc.textContent)) throw new Error('artendetail-toedlich: die Einstufung „Tödlich giftig" steht nicht im Fenster — der Fall stellt seinen Zustand nicht her');
        if (!/STARK GIFTIG/.test(mc.textContent)) throw new Error('artendetail-toedlich: der Giftkasten fehlt');
        const dm = document.getElementById('detail-modal');
        if (dm) { dm.style.display = 'flex'; dm.classList.add('open'); }
        return mc;
      }],
      ['artendetail-ungiftig', () => {
        if (typeof openDetail !== 'function') return 0;
        openDetail('P001');
        const mc = document.getElementById('modal-content');
        if (!mc) throw new Error('artendetail-ungiftig: kein #modal-content');
        if (!/Ungiftig/.test(mc.textContent) || !/Bärlauch/.test(mc.textContent)) throw new Error('artendetail-ungiftig: Bärlauch mit „Ungiftig" steht nicht im Fenster');
        const dm = document.getElementById('detail-modal');
        if (dm) { dm.style.display = 'flex'; dm.classList.add('open'); }
        return mc;
      }],
      // S1 (08.12.2026): das Detail einer EIGENEN Art. Die Beispieldaten haben keine — der Fall legt eine an (Ablage der
      // bestaetigten Scans, mit der Person der Sitzung), stellt die Auskunft von Wikipedia in den Zwischenspeicher (der
      // Pruefstand bricht jede Anfrage ab; sonst stuende nur „nicht erreichbar“ da), oeffnet das Detail, wartet auf den
      // Kurztext und klappt die aelteren KI-Angaben auf. Gemessen wird, was S1 dort zeichnet: „📒 Belege“ (Scan, Gattung,
      // Wikipedia-Text mit Nachweis), „Hinweis der KI · nicht geprüft:“, die KI-Angaben und „Aus meiner Artenliste entfernen“.
      // Danach geht die Art aus Speicher und Liste; das Fenster bleibt stehen, wie es gezeichnet wurde.
      ['artendetail-eigen', async () => {
        if (typeof openDetail !== 'function' || typeof gsEigeneArtenLaden !== 'function' || typeof gsBelegWikiZeigen !== 'function') return 0;
        const wer = (typeof _gsPersonJetzt === 'function') ? _gsPersonJetzt() : null;
        if (!wer) throw new Error('artendetail-eigen: niemand angemeldet — der Fall stellt seinen Zustand nicht her');
        const lat = 'Allium kontrastum', id = 'SCAN_kontrast-eigen', seite = 'https://en.wikipedia.org/wiki/Allium_kontrastum';
        const vorher = localStorage.getItem('gs_confirmed_species');
        localStorage.setItem('gs_confirmed_species', JSON.stringify([{ id, uid: wer, name: 'Kontrast-Lauch', lat, fam: 'Amaryllidaceae', cat: 'kraut',
          tox: 2, warning: 'Reizt die Haut.', lookalike: 'Maiglöckchen', desc: 'Ein älterer Text einer KI.', uses: 'Würze', season: 'Mai',
          scannedAt: '2026-12-01T10:00:00Z', sourceScan: { confidence: 97, original_name: 'Kontrast-Lauch' } }]));
        gsEigeneArtenLaden('kontrast');
        _wCache[lat] = 'none';
        _wMeta[lat] = { seite, datei: null, info: { zustand: 'text', bin: lat, bild: null, titel: lat, seite,
          text: 'Allium kontrastum is a perennial herb of the onion genus.' } };
        openDetail(id);
        await gsBelegWikiZeigen(id, lat);
        const mc = document.getElementById('modal-content');
        if (!mc) throw new Error('artendetail-eigen: kein #modal-content');
        const d = mc.querySelector('details.gs-ki-alt');
        if (d) d.open = true;
        const tx = mc.textContent;
        if (!d || !/Belege/.test(tx) || !/onion genus/.test(tx) || !/CC BY-SA/.test(tx) || !/Gattung Allium/.test(tx) || !/nicht geprüft:/.test(tx) || !/Aus meiner Artenliste entfernen/.test(tx))
          throw new Error('artendetail-eigen: Belege, Gattung, Wikipedia-Text, Nachweis, Hinweis der KI, KI-Angaben oder „Entfernen“ fehlen — der Fall stellt seinen Zustand nicht her');
        if (vorher === null) localStorage.removeItem('gs_confirmed_species'); else localStorage.setItem('gs_confirmed_species', vorher);
        gsEigeneArtenLaden('kontrast');
        const dm = document.getElementById('detail-modal');
        if (dm) { dm.style.display = 'flex'; dm.classList.add('open'); }
        return mc;
      }],
      // v33.123: das Rezept-Detail mit dem Block „Aus unserer Artenliste“ (Rezept-/Heilmittel-Warnung). Es braucht eine Rezept-Id,
      // der automatische Durchgang ruft nur Oeffner ohne Parameter — und der Block fuellt sich beim ersten Oeffnen erst nach dem
      // Zeichnen, darum wartet der Fall auf ihn. Zwei Faelle: die Bärlauch-Butter (Warntext, Verwechslung, die Zeile der
      // Gift-Gegenprobe) und die Polenta mit Pilzen (der Satz „keine Warnung — keine Entwarnung“ und der Satz der Pilzkontrolle).
      // (Jedes Fenster wird als Text in die Seite gegeben — keine Variable von aussen, darum zwei ausgeschriebene Fenster.)
      ['rezept-artenliste', async () => {
        if (typeof openRecipeDetail !== 'function') return 0;
        openRecipeDetail('r_baerlauch_butter_2');
        for (let i = 0; i < 150 && !document.querySelector('#recipe-detail-body [data-rezept="artenliste"]'); i++) await new Promise((r) => setTimeout(r, 40));
        const b = document.querySelector('#recipe-detail-body [data-rezept="artenliste"]');
        if (!b || !/Maiglöckchen/.test(b.textContent || '')) throw new Error('rezept-artenliste: der Block „Aus unserer Artenliste“ steht nicht da — der Fall stellt seinen Zustand nicht her');
        return document.querySelector('#modal-recipe-detail .modal') || document.getElementById('recipe-detail-body');
      }],
      ['rezept-keine-warnung', async () => {
        if (typeof openRecipeDetail !== 'function') return 0;
        openRecipeDetail('r_mais_polenta');
        for (let i = 0; i < 150 && !document.querySelector('#recipe-detail-body [data-rezept="artenliste"]'); i++) await new Promise((r) => setTimeout(r, 40));
        const b = document.querySelector('#recipe-detail-body [data-rezept="artenliste"]');
        if (!b || !/keine Entwarnung/.test(b.textContent || '')) throw new Error('rezept-keine-warnung: der Satz „keine Warnung — keine Entwarnung“ steht nicht da — der Fall stellt seinen Zustand nicht her');
        return document.querySelector('#modal-recipe-detail .modal') || document.getElementById('recipe-detail-body');
      }],
      // v33.55: die Vorschau eines geteilten Fotos. Sie ist ein dynamischer
      // Dialog (kein Oeffner mit openModal), der automatische Durchgang sieht
      // sie also nie. Zwei Fotos, damit auch die Hinweiszeile dasteht.
      ['teilen-vorschau', () => {
        const b = atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
        const u8 = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
        _gsTeilenVorschau(new File([u8], 'geteilt', { type: 'image/png' }), 2);
        const ov = document.getElementById('gs-teilen-vorschau');
        if (!ov) throw new Error('teilen-vorschau: kein #gs-teilen-vorschau');
        if (!/2 Fotos/.test(ov.textContent)) throw new Error('teilen-vorschau: Hinweiszeile fehlt — der Fall stellt seinen Zustand nicht her');
        return ov.firstElementChild;
      }],
      // v33.72: die Rueckfrage. `gsConfirmModal` hat 49 Aufrufstellen und war nie
      // vermessen — sie braucht Parameter, der automatische Durchgang ruft nur
      // Oeffner ohne. Gemessen im Dunkelmodus: Titel, Text und „Abbrechen" mit
      // 1,06:1 (`color:var(--fg,#1a1a1a)`, und `--fg` gab es nie). Jede
      // „Wirklich loeschen?"-Frage der App war schwarz auf schwarz.
      ['rueckfrage', () => {
        gsConfirmModal({ title: 'Pflanze löschen?', message: 'Die Pflanze und ihr Tagebuch werden entfernt. Das lässt sich nicht rückgängig machen.', ok: 'Endgültig löschen', cancel: 'Abbrechen', kind: 'danger' });
        const w = document.getElementById('gs-confirm-modal');
        if (!w || !w.firstElementChild) throw new Error('rueckfrage: kein #gs-confirm-modal');
        if (!/Tagebuch/.test(w.textContent)) throw new Error('rueckfrage: der Text steht nicht da — der Fall stellt seinen Zustand nicht her');
        return w.firstElementChild;
      }],
      ['eingabe', () => {
        gsPromptModal({ title: 'Name der Pflanze', message: 'Wie soll sie heissen?', value: 'Monstera', ok: 'Speichern', cancel: 'Abbrechen' });
        const w = document.getElementById('gs-prompt-modal');
        if (!w || !w.firstElementChild) throw new Error('eingabe: kein #gs-prompt-modal');
        return w.firstElementChild;
      }],
      // Eine Battle-Runde: vier Antwortknoepfe auf `var(--card-bg,#fff)` — auch
      // diesen Namen gab es nie, im Dunkelmodus stand helle Schrift auf Weiss.
      ['battle-runde', () => {
        // Gestellt nur fuer DIESES Fenster — das Aufraeumen nach der Messung gibt den
        // echten sbFetch zurueck (v33.72, Gegenlesen: stehen gelassen, sahen alle
        // folgenden Fenster eine erfundene Server-Zeile statt ihrer Fehler- und
        // Leerzustaende, und die wurden nicht mehr vermessen).
        if (!window.__gsSbEcht) window.__gsSbEcht = window.sbFetch;
        window.sbFetch = async () => ({ data: [{}] });
        gsBattleStartPlay('b-kontrast', 'challenger', [
          { q: 'Welche dieser Arten ist tödlich giftig?', options: ['Bärlauch', 'Herbstzeitlose', 'Löwenzahn', 'Brennnessel'], correct_idx: 1 },
          { q: 'Zweite Frage', options: ['a', 'b', 'c', 'd'], correct_idx: 0 }]);
        gsBattleRenderRound();
        const m = document.getElementById('gs-nl-modal');
        const b = document.getElementById('gs-nl-body');
        if (!m || !b || !/Herbstzeitlose/.test(b.textContent)) throw new Error('battle-runde: die Runde steht nicht da');
        return b;
      }],
      ['track-wiederherstellen', () => {
        _gsTrackRecoveryChoice(42, 17);
        const w = document.getElementById('gs-track-recover');
        if (!w || !w.firstElementChild) throw new Error('track-wiederherstellen: kein #gs-track-recover');
        return w.firstElementChild;
      }],
      // (kia, Brett 2026-12-08-12b8) Fuenf Fenster, deren Inhalt sonst vom SERVER kommt und die deshalb nie vermessen
      // waren: drei Wissens-Dossiers mit Schutz- bzw. Rote-Liste-Streifen (weiss 12 px auf #e65100 = 3,79:1), der
      // Bestaeuber-Garten („⭐ HOCH“, weiss 10 px auf #f57c00 = 2,70:1; Kopf weiss auf Gelb 1,40–2,70) und das
      // Krankheits-Lexikon („MITTEL“, 2,70:1). Gestellt wird nur der ZWISCHENSPEICHER, aus dem die echte Funktion
      // liest (_gsWave9Cache[section].rows, _gsPollinatorsCache, _gsDiseasesCache) — geoeffnet und gezeichnet wird
      // ueber die echte Funktion; der Zwischenspeicher geht sofort zurueck. Jeder Fall wirft, wenn sein Streifen
      // bzw. Abzeichen nicht dasteht (ein Fenster ohne Messung saehe sonst aus wie eines ohne Funde).
      ['dossier-vogel-gefaehrdet', () => {
        if (typeof gsWave9OpenDetail !== 'function' || !window._gsWave9Cache) return 0;
        const alt = window._gsWave9Cache.voegel;
        window._gsWave9Cache.voegel = { rows: [{ slug: 'kia-vogel', common_name_de: 'Prüfvogel', scientific_name: 'Avis probata', family: 'Probidae', red_list_status: 'gefährdet (VU)' }], fetchedAt: Date.now() };
        try { gsWave9OpenDetail('voegel', 'kia-vogel'); } finally { if (alt === undefined) delete window._gsWave9Cache.voegel; else window._gsWave9Cache.voegel = alt; }
        const mc = document.getElementById('modal-content');
        if (!mc || !/⚠ gefährdet \(VU\)/.test(mc.textContent) || !/Avis probata/.test(mc.textContent)) throw new Error('dossier-vogel-gefaehrdet: der Rote-Liste-Streifen steht nicht da — der Fall stellt seinen Zustand nicht her');
        const dm = document.getElementById('detail-modal');
        if (dm) { dm.style.display = 'flex'; dm.classList.add('open'); }
        return mc;
      }],
      ['dossier-alpen-geschuetzt', () => {
        if (typeof gsWave9OpenDetail !== 'function' || !window._gsWave9Cache) return 0;
        const alt = window._gsWave9Cache.alpen;
        window._gsWave9Cache.alpen = { rows: [{ slug: 'kia-alpen', common_name_de: 'Prüf-Enzian', scientific_name: 'Gentiana probata', family: 'Gentianaceae', protected_species: true }], fetchedAt: Date.now() };
        try { gsWave9OpenDetail('alpen', 'kia-alpen'); } finally { if (alt === undefined) delete window._gsWave9Cache.alpen; else window._gsWave9Cache.alpen = alt; }
        const mc = document.getElementById('modal-content');
        if (!mc || !/GESCHÜTZT/.test(mc.textContent) || !/Gentiana probata/.test(mc.textContent)) throw new Error('dossier-alpen-geschuetzt: der Schutz-Streifen steht nicht da — der Fall stellt seinen Zustand nicht her');
        const dm = document.getElementById('detail-modal');
        if (dm) { dm.style.display = 'flex'; dm.classList.add('open'); }
        return mc;
      }],
      ['dossier-besucher-gefaehrdet', () => {
        if (typeof gsWave9OpenDetail !== 'function' || !window._gsWave9Cache) return 0;
        const alt = window._gsWave9Cache.besucher;
        window._gsWave9Cache.besucher = { rows: [{ slug: 'kia-besucher', common_name_de: 'Prüf-Igel', scientific_name: 'Erinaceus probatus', category: 'saeugetier', damage_severity: 'mittel', red_list_status: 'gefährdet' }], fetchedAt: Date.now() };
        try { gsWave9OpenDetail('besucher', 'kia-besucher'); } finally { if (alt === undefined) delete window._gsWave9Cache.besucher; else window._gsWave9Cache.besucher = alt; }
        const mc = document.getElementById('modal-content');
        if (!mc || !/⚠ gefährdet/.test(mc.textContent) || !/Erinaceus probatus/.test(mc.textContent)) throw new Error('dossier-besucher-gefaehrdet: der Rote-Liste-Streifen steht nicht da — der Fall stellt seinen Zustand nicht her');
        const dm = document.getElementById('detail-modal');
        if (dm) { dm.style.display = 'flex'; dm.classList.add('open'); }
        return mc;
      }],
      // Brett ed9a/d233/b77b: jedes Dossier mit JEDEM Feld. Die Felder kommen aus dem Quelltext des Renderers (r.<feld>),
      // nicht aus einer Liste hier: ein neues Feld ist ab dem Tag seiner Entstehung vermessen. Bis hierher hatte jede
      // Probezeile fuenf Felder — Listen, Abzeichen und Notizkaesten standen in keiner Messung.
      ...[['kompost', '_gsWave9RenderCompost'], ['vermehrung', '_gsWave9RenderPropagation'], ['bodenpflege', '_gsWave9RenderSoilAmend'],
          ['heilpflanzen', '_gsWave9RenderMedicinal'], ['samen', '_gsWave9RenderSeedSaving'], ['wasser', '_gsWave9RenderWater'],
          ['voegel', '_gsWave9RenderBird'], ['alpen', '_gsWave9RenderAlpine'], ['indoor', '_gsWave9RenderIndoor'], ['besucher', '_gsWave9RenderVisitor'],
          ['pilze', '_gsWave9RenderMushroom', { edibility: 'giftig' }, 'giftig'], ['pilze', '_gsWave9RenderMushroom', { edibility: 'bedingt_essbar' }, 'bedingt'],
          ['pilze', '_gsWave9RenderMushroom', { edibility: 'speisepilz' }, 'speise'], ['pilze', '_gsWave9RenderMushroom', { edibility: 'toedlich' }, 'toedlich'],
          ['samen', '_gsWave9RenderSeedSaving', { warnings: '' }, 'ohne-warnung'], ['indoor', '_gsWave9RenderIndoor', { difficulty: 'einfach', toxicity_pets: '', toxicity_humans: '' }, 'einfach'],
          ['voegel', '_gsWave9RenderBird', { red_list_status: '' }, 'ohne-status'], ['besucher', '_gsWave9RenderVisitor', { red_list_status: '', category: 'nuetzling' }, 'ohne-status'],
         ].map(([sektion, fn, fest, zusatz]) => ['dossier-voll-' + sektion + (zusatz ? '-' + zusatz : ''),
        `(async () => (${DOSSIER_VOLL.toString()})(${JSON.stringify(sektion)}, ${JSON.stringify(fn)}, ${JSON.stringify(fest || {})}))`]),
      ...[['startbild', ''], ['startbild-fertig', ' ok']].map(([name, zusatz]) => [name, `(() => {
        const h = document.createElement('div'); h.innerHTML = window.__gsStartbild || '';
        const s = h.firstElementChild;
        if (!s || s.id !== 'gs-splash') throw new Error('startbild: #gs-splash stand beim Laden nicht im Dokument');
        document.body.appendChild(s);
        const c = s.querySelector('#splash-check'); if (!c) throw new Error('startbild: #splash-check fehlt');
        c.className += '${zusatz}'; c.textContent = 'Standort ermitteln';
        // Ruhe: Eintritts-Bewegungen ans Ende, die wandernden Flecken auf den Umkehrpunkt (dort am hellsten hinter dem Text).
        s.getAnimations({ subtree: true }).forEach(a => { const t = a.effect.getComputedTiming(); if (t.iterations === Infinity) { a.pause(); a.currentTime = Number(t.duration) / 2; } else a.finish(); });
        // Der Name ist ein Verlauf IN den Buchstaben (background-clip:text) — gemessen wird sein dunkleres Ende als Schrift.
        const ti = s.querySelector('.splash-title'), st = (getComputedStyle(ti).backgroundImage.match(/rgb\\([^)]*\\)/g) || []);
        if (st.length < 2) throw new Error('startbild: der Verlauf im Namen nennt keine zwei Farben');
        ti.style.cssText += ';background:none;color:' + st[st.length - 1];
        return s;
      })`]),
      ['bestaeuber', async () => {
        if (typeof gsBeeFriendlyOpen !== 'function') return 0;
        const alt = [window._gsPollinatorsCache, window._gsPollinatorsCacheTs];
        window._gsPollinatorsCache = [
          { name: 'Prüfbiene', type: 'Wildbiene', lat_name: 'Apis probata', ecological_value: 'hoch', preferred_flowers: ['Salbei', 'Thymian'], note: 'Fliegt ab März.' },
          { name: 'Prüfhummel', type: 'Hummel', ecological_value: 'kritisch', preferred_flowers: ['Salbei'] }];
        window._gsPollinatorsCacheTs = Date.now();
        try { await gsBeeFriendlyOpen(); } finally { window._gsPollinatorsCache = alt[0]; window._gsPollinatorsCacheTs = alt[1]; }
        const mc = document.getElementById('modal-content');
        if (!mc || !/HOCH/.test(mc.textContent) || !/KRITISCH/.test(mc.textContent) || !/2 Bestäuber dokumentiert/.test(mc.textContent)) throw new Error('bestaeuber: die Abzeichen „HOCH“/„KRITISCH“ stehen nicht da — der Fall stellt seinen Zustand nicht her');
        const dm = document.getElementById('detail-modal');
        if (dm) { dm.style.display = 'flex'; dm.classList.add('open'); }
        return mc;
      }],
      ['krankheiten', async () => {
        if (typeof gsDiseaseOpen !== 'function') return 0;
        const alt = [window._gsDiseasesCache, window._gsDiseasesCacheTs];
        window._gsDiseasesCache = [
          { name: 'Prüf-Mehltau', lat_name: 'Erysiphe probata', cause_type: 'fungal', severity: 'mittel', symptoms: 'Weisser, mehliger Belag auf den Blättern.', treatment_bio: 'Befallene Blätter entfernen.', prevention: 'Luftig pflanzen.' },
          { name: 'Prüf-Fäule', cause_type: 'bacterial', severity: 'hoch', symptoms: 'Braune, weiche Stellen am Stängel.' },
          { name: 'Prüf-Chlorose', cause_type: 'nutrient', symptoms: 'Gelbe Blätter, grüne Adern.' },
          { name: 'Prüf-Mosaik', cause_type: 'viral' }, { name: 'Prüf-Laus', cause_type: 'pest' }];
        window._gsDiseasesCacheTs = Date.now();
        try { await gsDiseaseOpen(); } finally { window._gsDiseasesCache = alt[0]; window._gsDiseasesCacheTs = alt[1]; }
        const mc = document.getElementById('modal-content');
        if (!mc || !/MITTEL/.test(mc.textContent) || !/HOCH/.test(mc.textContent) || !/Prüf-Mehltau/.test(mc.textContent) || !/Mangel/.test(mc.textContent)) throw new Error('krankheiten: die Abzeichen „MITTEL“/„HOCH“/„Mangel“ stehen nicht da — der Fall stellt seinen Zustand nicht her');
        const dm = document.getElementById('detail-modal');
        if (dm) { dm.style.display = 'flex'; dm.classList.add('open'); }
        return mc;
      }],
      // v33.59: das Standort-Fenster OHNE Standort. Mit dem kleinen Seed (ohne Ort) mass
      // der automatische Durchgang diesen Zustand zufaellig — und fand 1,51:1 im
      // Dunkelmodus (var(--g-dark) auf fest hellem #f0f7ee). Der volle Seed hat einen Ort;
      // ohne diesen Eintrag waere der Zustand nie mehr vermessen. Der Ort kommt sofort
      // zurueck, der Text ist dann schon gerendert.
      // Brett d233/b77b/50bd: Ergebnisse, die erst eine Antwort des Servers bzw. der KI zeichnet. Gezeichnet wird ueber die
      // echte Funktion in ihren echten Kasten; [Fenster, Kasten, Pflichttext, Weg].
      ...[
        ['arzt', 'modal-doctor', 'doctor-result', /Prüf-Rost/, () => gsRenderDoctorResult({ history_id: 'h1', diagnosis: { urgency: 'medium', hypotheses: [{ name: 'Prüf-Rost', confidence: .7, reason: 'Prüf-Grund' }, { name: 'Prüf-Pilz', confidence: .3, reason: 'Zweiter Grund' }] }, treatment_plan: { steps: ['Prüf-Schritt'], natural_remedies: ['Prüf-Mittel'], when_call_pro: 'Prüf-Fachperson' } }, null)],
        ...['gering', 'mittel', 'hoch'].map(sev => ['schaedling-' + sev, 'modal-pest', 'pest-result', /Prüf-Laus/, `() => gsPestRenderResult({ matched_slug: 'pruef', confidence: 88, severity: '${sev}', reasoning: 'Prüf-Begründung', advice: 'Prüf-Rat', alternatives: [{ name: 'Prüf-Wanze', confidence: 20 }], pest_detail: { slug: 'pruef', common_name_de: 'Prüf-Laus', scientific_name: 'Aphis probata', symptoms: 'Prüf-Symptom', prevention: 'Prüf-Vorbeugung', natural_enemies: ['Marienkäfer'], treatment_organic: 'Prüf-Behandlung' } })`]),
        ['pilz-sicher', 'modal-mushroom', 'mushroom-result', /VERWECHSLUNGS-RISIKO/, () => gsMushroomRenderResult({ matched_slug: 'pruef', confidence: 90, reasoning: 'Prüf-Begründung', safety_color: 'orange', safety_advice: 'Prüf-Rat', observed_features: ['Prüf-Merkmal'], vapko_required: true, vapko_kontrollstelle: 'Prüf-Stelle', vapko_phone: '081 000 00 00', vapko_link: 'https://vapko.ch/', mushroom: { edibility: 'bedingt_essbar', common_name_de: 'Prüf-Pilz', name_de: 'Prüf-Pilz', scientific_name: 'Boletus probatus', family: 'Boletaceae', cooking_preparation: 'Gut durchgaren', conservation_methods: ['Trocknen'], source: 'Prüf' },
          lookalikes: ['sehr_hoch_lebensgefahr', 'hoch', 'mittel', 'gering'].map(x => ({ edible_slug: 'pruef', lookalike_slug: 'pruef_' + x, confusion_risk: x, visual_differences: 'Prüf-Unterschied ' + x, smell_differences: 'Prüf-Geruch', spore_print_differences: 'Prüf-Sporen', pro_tip: 'Prüf-Tipp' })) })],
        ['pilz-unsicher', 'modal-mushroom', 'mushroom-result', /Identifikation/, () => gsMushroomRenderResult({ confidence: 20, reasoning: 'Prüf-Begründung' })],
        ['waldgarten', 'modal-forest-garden', 'forest-detail', /Prüf-Wald/, () => { const a = window._gsForestCache; window._gsForestCache = { rows: [{ slug: 'pruef', name_de: 'Prüf-Wald', design_type: 'pruef', yield_estimate_kg_year: 12, initial_cost_chf: 12, maintenance_hours_year: 12, full_maturity_years: 12, description: 'Prüf-Text', layer_canopy: ['Nuss'], beneficial_animals: ['Igel'], common_pitfalls: ['Prüf-Fehler'], pro_tips: ['Prüf-Tipp'], water_management: 'Prüf-Wasser', best_for_slope: 'Süd', source: 'Prüf' }], ts: Date.now() }; try { gsForestOpenDetail('pruef'); } finally { window._gsForestCache = a; } }],
        ['region', 'modal-region-cal', 'region-cal-content', /Prüf-Aufgabe/, async () => { const a = window._gsRegionCache, z = { slug: 'pruef', region_name: 'Prüf-Region', altitude_m_min: 400, altitude_m_max: 800, last_frost_avg: '15. Mai', first_frost_avg: '1. Okt', growing_season_days: 180, best_vegetables: ['Kohl'], challenging_plants: ['Melone'], notes: 'Prüf-Notiz', source: 'Prüf' }; ['january','february','march','april','may','june','july','august','september','october','november','december'].forEach(m => { z[m + '_tasks'] = ['Prüf-Aufgabe']; }); window._gsRegionCache = { rows: [z], ts: Date.now() }; try { await gsRenderRegionalContent('pruef'); } finally { window._gsRegionCache = a; } }],
        ['balkon', 'detail-modal', 'modal-content', /Prüf-Balkon/, () => { const a = window._gsBalconyRowsCache; window._gsBalconyRowsCache = [{ slug: 'pruef', name_de: 'Prüf-Balkon', balcony_size_m2_min: 2, balcony_size_m2_max: 6, orientation: 'Süd', difficulty: 'einfach', total_cost_chf: 12, container_count: 3, setup_time_hours: 2, maintenance_min_week: 30, pet_friendly: true, yield_estimate: 'Prüf-Ertrag', recommended_plants: ['Basilikum'], pro_tips: ['Prüf-Tipp'], common_pitfalls: ['Prüf-Fehler'], source: 'Prüf' }]; try { gsBalconyTemplateOpen('pruef'); } finally { window._gsBalconyRowsCache = a; } }],
        ['heilprofil', 'detail-modal', 'modal-content', /WECHSELWIRKUNGEN|Wechselwirkungen/i, async () => { document.getElementById('modal-content').innerHTML = '<div id="medicinal-profile-host-pruef"></div>'; window.__gsSbEcht = window.sbFetch; window.sbFetch = async () => ({ data: [{ evidence_level: 'clinical', swiss_native: true, protected_species: true, contraindications: ['Prüf-Gegenanzeige'], drug_interactions: ['Prüf-Wechsel'], toxicity_notes: 'Prüf-Gift', used_parts: ['Blatt'], primary_compounds: ['Stoff'], traditional_uses: ['Tee'], evidence_based_uses: ['Tee'], preparation_methods: ['Aufguss'], dosage_general: 'Prüf-Dosis', best_harvest_month: ['Juni'], swiss_legal_status: 'frei', cultivation_notes: 'Prüf-Anbau', source: 'Prüf' }], error: null }); await gsLoadMedicinalProfile('pruef', 'Salvia probata'); }],
        ['pilz-doppelgaenger', 'modal-mushroom-lookalikes', 'modal-mushroom-lookalikes', /Lebensgefahr/, () => gsOpenMushroomLookalikesModal(JSON.stringify(['sehr_hoch_lebensgefahr', 'hoch', 'mittel'].map(x => ({ edible_slug: 'pruef', lookalike_slug: 'pruef_' + x, confusion_risk: x, visual_differences: 'Prüf-Unterschied', key_differences: ['Prüf-Merkmal'], pro_tip: 'Prüf-Tipp' }))))],
      ].map(([name, modal, kasten, muss, weg]) => ['ergebnis-' + name, `(async () => {
        document.querySelectorAll('.modal-overlay').forEach(e => { e.classList.remove('open'); e.style.display = 'none'; });
        await (${weg.toString()})();
        const k = document.getElementById('${kasten}'), m = document.getElementById('${modal}');
        if (!k || !m || !${muss}.test(k.textContent)) throw new Error('ergebnis-${name}: der Pflichttext steht nicht im Kasten #${kasten}');
        if (m.classList.contains('modal-overlay')) { m.style.display = 'flex'; m.classList.add('open'); }
        k.style.display = m === k ? k.style.display : 'block';
        return k;
      })`]),
      // Brett 50bd: Zustaende, die erst eine Aktion herstellt. Banner ueber das echte Ereignis. Der Heatmap-Knopf
      // der Karte gehoert nicht dazu: er traegt nur ein Emoji, keinen Text.
      ...['offline', 'online'].map(ev => ['zustand-banner-' + ev, `(() => {
        window.dispatchEvent(new Event('${ev}'));
        const b = document.getElementById('gs-conn-banner');
        if (!b || !/${ev === 'offline' ? 'Offline' : 'Synchronisiere'}/.test(b.textContent)) throw new Error('kein Verbindungs-Banner nach „${ev}“');
        const k = b.cloneNode(true); b.remove(); k.id = 'gs-banner-pruef'; document.body.appendChild(k);   // die Fassung „synchronisiere“ geht nach 4 s von selbst
        return k;
      })`]),
      ['standort-ohne-ort', () => {
        if (typeof openLocationSettings !== 'function') return 0;
        let alt = null;
        try { alt = userLocation; userLocation = null; } catch (_) {}
        try { openLocationSettings(); } finally { try { userLocation = alt; } catch (_) {} }
        const st = document.getElementById('loc-status');
        if (!st || !/Noch kein Standort/.test(st.textContent)) throw new Error('standort-ohne-ort: Zustand nicht hergestellt');
        const m = document.getElementById('modal-location');
        return m ? (m.querySelector('.obox, .modal, .mpanel') || m) : 0;
      }],
    ];

    // v32.25: der Messvorgang als FUNKTION — er wird jetzt von zwei Seiten
    // gebraucht: von der Liste oben (Fenster, die gestellte Daten brauchen)
    // und vom automatischen Durchgang darunter (jeder Oeffner ohne
    // Parameter). Vorher stand er in der Schleife, und ein zweiter Durchgang
    // haette ihn kopiert — zwei Fassungen derselben Messung sind der
    // sicherste Weg zu zwei verschiedenen Ergebnissen.
    async function messeFenster(fname, oeffnenQuelle, arg, deckel) {
      deckel = deckel || 8;
      try {
        const hoch = await p.evaluate(async ([fn, arg]) => {
          // Jedes Fenster beginnt mit leerer Flaeche. Ein stehen gebliebenes (rezept-keine-warnung) deckte im ganzen Lauf
          // alle folgenden zu: battle-runde, die drei Dossiers, bestaeuber, krankheiten, standort-ohne-ort — „0 Textstellen
          // vermessen“, gruen; im Teil-Lauf fielen sie nicht auf (gemessen 23.12.2026).
          document.querySelectorAll('.modal-overlay, .overlay-modal').forEach(el => { el.classList.remove('open'); el.style.display = 'none'; });
          window.__gsBodyVor = [].slice.call(document.body.children);   // v33.72: fuers Aufraeumen danach
          // v33.72: ein Oeffner darf async sein (Durchgang 3) — gemessen wird, was er AM ENDE zeigt.
          let res = (new Function('return (' + fn + ')'))()(arg);
          if (res && typeof res.then === 'function') res = await res;
          if (!res || !res.getBoundingClientRect) return -1;      // nichts ging auf (0 heisst: offen, rollt nicht)
          let sc = res;
          while (sc && sc !== document.body && sc.scrollHeight <= sc.clientHeight + 4) sc = sc.parentElement;
          window.__gsScroll = (sc && sc !== document.body) ? sc : null;
          return (window.__gsScroll ? window.__gsScroll.scrollHeight : document.body.scrollHeight) || 0;
        }, [oeffnenQuelle, arg]);
        // v33.60: ging nichts auf (der Oeffner lehnt ab oder gibt kein Element zurueck), wird
        // NICHTS vermessen. Bis hierher lief die Messung trotzdem — ueber die Seite dahinter —
        // und die Zeile sagte „29 Textstellen vermessen“ fuer ein Fenster, das es nicht gab.
        // (Erster Anlauf: `if (!hoch)` — ein Fenster, das NICHT rollt, hat die Hoehe 0, und
        // 21 offene Fenster galten als nicht aufgegangen. Der Oeffner sagt es jetzt selbst: -1.)
        if (hoch < 0) { console.log('  Fenster ' + fname + ': ging nicht auf — nichts vermessen'); return false; }

        // Ein Fenster faehrt mit einer Animation ein. Wer sofort misst,
        // liest Koordinaten aus dem Dokument und Pixel aus einem Bild, das
        // 120 ms spaeter entstanden ist — und bekommt vier Textstellen
        // gemeldet, die in Wahrheit 18:1 haben. Also erst zur Ruhe kommen
        // lassen.
        await p.waitForTimeout(600);
        const schritte = Math.max(1, Math.min(deckel, Math.ceil(hoch / (H - 120))));
        // Wie viele Stellen dieses Fenster wirklich beigetragen hat. Ohne
        // diese Zahl sieht ein Fenster, das gar nicht aufging, genauso aus
        // wie eines ohne Fehler — naemlich nach „0".
        let _gemessen = 0;
        for (let i = 0; i < schritte; i++) {
          await p.evaluate(y => {
            if (window.__gsScroll) window.__gsScroll.scrollTop = y; else window.scrollTo(0, y);
          }, i * (H - 120));
          await p.waitForTimeout(200);
          const stellen = await p.evaluate(STELLEN);
          if (!stellen.length) continue;
          _gemessen += stellen.length;
          await p.evaluate(() => {
            const st = document.createElement('style');
            st.id = 'gs-nur-hintergrund';
            st.textContent = '*{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;}svg text,svg tspan{fill:transparent!important;}';
            document.head.appendChild(st);
          });
          await p.waitForTimeout(120);
          const shot = await p.screenshot({ clip: { x: 0, y: 0, width: W, height: H } });
          await p.evaluate(() => { const st = document.getElementById('gs-nur-hintergrund'); if (st) st.remove(); });
          const bgs = await medianFarben(leser, shot, stellen);
          stellen.forEach((sx, ix) => {
            const bg = bgs[ix];
            const eff = sx.fg.map((v, k) => Math.round(sx.alpha*v + (1-sx.alpha)*bg[k]));
            const r = cr(eff, bg);
            const gross = sx.fs >= 24 || (sx.fs >= 18.66 && sx.fw >= 700);
            const min = gross ? 3 : 4.5;
            if (r >= min) return;
            const k = sx.sel + '|' + sx.t;
            if (!gefunden.has(k)) gefunden.set(k, { ...sx, r: Math.round(r*100)/100, min, bg, tab: fname });
          });
        }
        console.log('  Fenster ' + fname + ': ' + _gemessen + ' Textstellen in ' + schritte + ' Abschnitten vermessen');
        if (!_gemessen) { console.log('  !! Fenster ' + fname + ': offen, aber KEINE Textstelle vermessen — etwas verdeckt es'); dynFehler++; }
        // Aufraeumen, aber gezielt. Der erste Anlauf blendete alles mit
        // `[id^="modal-"]` aus — darunter `#modal-content`, den Behaelter,
        // in den der Bluehkalender rendert. Das naechste Fenster mass
        // daraufhin 0 Stellen und sah aus wie „keine Fehler".
        await p.evaluate(() => {
          document.querySelectorAll('.modal.active').forEach(m => { try { m.classList.remove('active'); } catch(_){} });
          ['modal-planner-pro','detail-modal'].forEach(id => {
            const m = document.getElementById(id);
            if (m) { try { m.classList.remove('active'); m.style.display = 'none'; } catch(_){} }
          });
          // v33.55: die Teilen-Vorschau liegt auf z-index 99990 ueber allem —
          // stehen gelassen, verdeckte sie jedes weitere Fenster.
          const tv = document.getElementById('gs-teilen-vorschau');
          if (tv && typeof gsDismissOverlay === 'function') { try { gsDismissOverlay(tv); } catch(_){} }
          // v33.72: Rueckfrage und Eingabe geben ein Promise zurueck — „Abbrechen"
          // loest es sauber auf. Die Battle-Runde schliesst ueber closeModal (das
          // haelt auch ihren Zaehler an, v32.97).
          ['gs-confirm-cancel', 'gs-prompt-cancel'].forEach(id => { const b = document.getElementById(id); if (b) { try { b.click(); } catch(_){} } });
          try { if (typeof closeModal === 'function') closeModal('gs-nl-modal'); } catch(_){}
          if (window.__gsSbEcht) { window.sbFetch = window.__gsSbEcht; window.__gsSbEcht = null; }
          // Und alles, was der Oeffner an den <body> gehaengt hat und den
          // Bildschirm ueberdeckt: stehen gelassen, verdeckte es jedes weitere Fenster.
          const vor = window.__gsBodyVor;
          if (vor) {
            [].slice.call(document.body.children).forEach(el => {
              if (vor.indexOf(el) >= 0) return;
              let cs; try { cs = getComputedStyle(el); } catch(_) { return; }
              if (cs.position !== 'fixed') return;
              const r = el.getBoundingClientRect();
              if (r.width * r.height < innerWidth * innerHeight * 0.5) return;
              try { if (typeof gsDismissOverlay === 'function') gsDismissOverlay(el); } catch(_){}
              try { if (el.parentNode) el.parentNode.removeChild(el); } catch(_){}
            });
            window.__gsBodyVor = null;
          }
        });
        return true;
      } catch (e) { console.log('  (Fenster ' + fname + ' uebersprungen: ' + e.message.split('\n')[0] + ')'); return false; }
    }

    // ── Durchgang 1: die Fenster, die gestellte Daten brauchen ────────────
    for (const [fname, oeffnen] of FENSTER) {
      if (NUR_TABS) continue;
      if (NUR && !NUR.test(fname)) continue;
      const aufH = await messeFenster(fname, oeffnen.toString(), fname === 'planer'
        ? { plan: JSON.parse(JSON.stringify(SEED_MOD.MUSTERPLAN)), agro: SEED_MOD.AGRONOMIE }
        : null);
      // v33.60: ein GESTELLTES Fenster, das nicht aufgeht, ist ein Fehler des Pruefstands —
      // dann ist dieser Lauf keine Aussage ueber dieses Fenster (Exit 2, nie gruen).
      if (!aufH) gestelltZu.push(fname);
    }

    // ── Durchgang 2 (v32.25): JEDES Fenster, das sich von allein oeffnet ──
    //
    // Bis v32.24 mass dieser Pruefstand SECHS Fenster. Die App hat rund
    // vierzig. Alles andere stand unter der Ansage aus CLAUDE.md §7.1:
    // „wer Farbe in einem Modal setzt, das der Pruefstand nicht oeffnet,
    // rechnet selbst nach" — und niemand rechnet selbst nach.
    //
    // Die Liste von Hand zu verlaengern waere der falsche Weg: sie veraltet,
    // wie jede gepflegte Liste. Stattdessen dieselbe Entdeckung wie in
    // `wiring_check` Richtung 3 — jeder Oeffner ohne Parameter, dessen Rumpf
    // `openModal(` enthaelt, wird WIRKLICH aufgerufen. Neue Fenster sind
    // damit ab dem Tag ihrer Entstehung vermessen.
    const autoNamen = await p.evaluate((quelleTxt) => {
      const out = [];
      // Brett ed9a: der RUMPF entscheidet, nicht der Name. Bis hierher stand ein Namensmuster da
      // (gsOpen… | open… | show… | …Oeffnen) — neunzehn Funktionen mit einem Fenster im Rumpf passten nicht darauf
      // (gsSeasonalOpen, gsOrgCreate, gsTwinOpenListe …). Was kein Fenster oeffnet, steht mit Grund in AUTO_AUS.
      const re = /(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(\s*\)\s*\{/g;
      let m;
      while ((m = re.exec(quelleTxt))) {
        let d = 0, i = re.lastIndex - 1, ende = -1;
        while (i < quelleTxt.length && i < re.lastIndex + 40000) {
          const c = quelleTxt[i];
          if (c === '{') d++;
          else if (c === '}') { d--; if (d === 0) { ende = i; break; } }
          i++;
        }
        // v33.60: … oder `_gsNlOpen(` — der eine Helfer, der `openModal('gs-nl-modal')` ruft.
        // Fuenfzehn Fenster erreichten openModal NUR ueber ihn und wurden deshalb nie geoeffnet
        // (gemessen am 11.11.2026: 5 Stellen hell, 9 dunkel in fuenf dieser Fenster). Ein Muster,
        // das eine Bauform kennt, uebersieht dieselbe Sache in einer anderen (v32.20, v33.03).
        if (ende > 0 && /openModal\(|_gsNlOpen\(/.test(quelleTxt.slice(re.lastIndex, ende))) out.push(m[1]);
      }
      return [...new Set(out)].sort();
    }, require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8'));

    // Der Oeffner als Quelltext — `messeFenster` fuehrt ihn im Seitenkontext
    // aus und erwartet das Element, in dem gemessen werden soll.
    const AUTO_AUS = {
      gsFavsRenderOutdoor: 'zeichnet eine Liste im Favoriten-Tab; openModal( steht nur im onclick eines Knopfs',
      savePlant: 'speichert das Formular „Pflanze hinzufuegen“ — oeffnet nur bei fehlender Anmeldung etwas',
      gsBattleSubmit: 'wertet eine laufende Runde; die Runde selbst wird oben gestellt („battle-runde“)',
      gsBattleRenderRound: 'braucht eine laufende Runde — oben gestellt („battle-runde“)',
    };
    const autoUeberholt = (NUR || NUR_TABS) ? [] : Object.keys(AUTO_AUS).filter(n => autoNamen.indexOf(n) < 0);
    if (autoUeberholt.length) { console.log('  !! AUTO_AUS nennt Namen, die es so nicht mehr gibt: ' + autoUeberholt.join(', ')); dynFehler++; }
    const AUTO_OEFFNER = `(async function(name){
      document.querySelectorAll('.modal-overlay, .overlay-modal').forEach(function(el){
        el.classList.remove('open'); el.style.display = 'none';
      });
      // Sperren ERFUELLEN, nicht umgehen — dieselbe Regel wie in wiring_check.
      window.sbIsLoggedIn = function(){ return true; };
      window.gsIsAdmin = function(){ return true; };
      window.gsIsStaff = function(){ return true; };
      window.gsRequire = function(){ return true; };
      window._sbProfile = window._sbProfile || { id:'u1', email:'p@r.ch', role:'admin' };
      var f = window[name];
      if (typeof f !== 'function') return 0;
      // Ein Oeffner, der erst laedt, zeichnet sein Fenster zweimal (Ladezeile, dann Inhalt) — gemessen wird der Inhalt.
      try { var _r = f(); if (_r && typeof _r.then === 'function') await Promise.race([_r, new Promise(function(ok){ setTimeout(ok, 4000); })]); } catch(_) { return 0; }
      var offen = [].slice.call(document.querySelectorAll('.modal-overlay, .overlay-modal'))
        .filter(function(el){ return el.classList.contains('open') || el.style.display === 'flex'; })
        .filter(function(el){ return (el.textContent||'').trim().length > 12; });
      return offen.length ? offen[0] : 0;
    })`;

    let autoGemessen = 0, autoLeer = 0;
    const autoZu = [];
    const autoLauf = NUR_TABS ? [] : (NUR ? autoNamen.filter(n => NUR.test(n)) : autoNamen).filter(n => !AUTO_AUS[n]);
    for (const name of autoLauf) {
      const vorher = gefunden.size;
      const aufA = await messeFenster(name, AUTO_OEFFNER, name, 3);
      if (!aufA) { autoZu.push(name); continue; }
      if (gefunden.size > vorher) autoGemessen++;
      else autoLeer++;
    }
    // Ein Oeffner darf ablehnen (ohne Scan kein Steckbrief) — ob er dabei etwas SAGT, prueft
    // wiring_check Richtung 3. Hier zaehlt nur: er wurde nicht vermessen, und das steht da.
    console.log('  automatisch aufgerufen: ' + autoLauf.length + ' Oeffner · aufgegangen und vermessen: ' + (autoLauf.length - autoZu.length) +
                (autoGemessen ? ' · davon mit Befund: ' + autoGemessen : ' · ohne Befund') +
                (autoZu.length ? ' · nicht aufgegangen: ' + autoZu.length + ' (' + autoZu.join(', ') + ')' : ''));
    if (gestelltZu.length) { console.log('  !! NICHT PRUEFBAR: gestellte Fenster gingen nicht auf: ' + gestelltZu.join(', ')); process.exitCode = 2; }

    // ── Durchgang 3 (v33.72): Dialoge, die sich SELBST an den <body> haengen ──
    //
    // Durchgang 2 findet nur Oeffner, deren Rumpf `openModal(` enthaelt. Rund
    // ein Dutzend Dialoge bauen ihr Fenster aber selbst (`document.body
    // .appendChild` mit `position:fixed`) — Scan-Tipps, Sprachmodus,
    // Passwort aendern, Konto loeschen, Avatar-Wahl, Wetterwarnungen. Sie
    // waren nie vermessen; der Knopf „Alles klar" der Scan-Tipps stand mit
    // 2,36:1 da. Dieselbe Entdeckung, andere Bauform: jede Funktion OHNE
    // Parameter, deren Rumpf ein festes Fenster an den <body> haengt.
    // Was kein Dialog ist (Start-Routinen, Banner, Abzeichen), steht mit
    // Grund in DYN_AUS — die Liste ist die Pruefung: ein Name darin, den es
    // nicht mehr gibt, wird gemeldet.
    const DYN_AUS = {
      gsCheckPastDueBanner: 'Banner bei ueberfaelliger Zahlung — erscheint nur mit einem Abo-Zustand vom Server; wird unten mit gestellter Abo-Zeile gezeigt und vermessen („Banner“, Brett 12b8)',
      loadHomeWeather: 'laedt das Wetter der Startseite; das Fenster darin ist ein Fehlerfall ohne Netz',
      _gsBattleMaybeOfferResume: 'bietet nur an, wenn eine unterbrochene Runde im Speicher liegt',
      _gsInstallInit: 'Start-Routine (Install-Banner)',
      _gsAuthPrompt: 'Anmelde-Aufforderung — erscheint nur ohne Sitzung, der Pruefstand ist angemeldet',
      _gsOfflineEngineInit: 'Start-Routine (Offline-Anzeige)',
      _gsStatusBadgeInit: 'Start-Routine (Status-Abzeichen)',
      ensureBadge: 'Hilfsfunktion des Status-Abzeichens, kein Dialog',
      _gsStorageMgmtInit: 'Start-Routine (Speicherverwaltung)',
      _gsUniversalSearchInit: 'Start-Routine (Suche)',
      _gsWhatsNewInit: 'Start-Routine — den Dialog selbst misst nutzersicht_check E4',
      showWhatsNew: 'innere Funktion von _gsWhatsNewInit, von aussen nicht erreichbar',
      _gsMaintenanceBannerBoot: 'Start-Routine (Wartungs-Banner)',
      gsPPshow3DCad: 'braucht einen offenen Plan und laedt Three.js — der Planer wird oben von Hand gestellt',
    };
    const dynNamen = await p.evaluate((quelleTxt) => {
      const out = [];
      const re = /(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(\s*\)\s*\{/g;
      let m;
      while ((m = re.exec(quelleTxt))) {
        let d = 0, i = re.lastIndex - 1, ende = -1;
        while (i < quelleTxt.length && i < re.lastIndex + 40000) {
          const c = quelleTxt[i];
          if (c === '{') d++;
          else if (c === '}') { d--; if (d === 0) { ende = i; break; } }
          i++;
        }
        if (ende < 0) continue;
        const rumpf = quelleTxt.slice(re.lastIndex, ende);
        if (/document\.body\.appendChild\(/.test(rumpf) && /position:\s*fixed/.test(rumpf) && rumpf.indexOf('openModal(') < 0) out.push(m[1]);
      }
      return [...new Set(out)].sort();
    }, require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8'));
    const DYN_OEFFNER = `(async function(name){
      window.sbIsLoggedIn = function(){ return true; };
      window.gsIsAdmin = function(){ return true; };
      window.gsIsStaff = function(){ return true; };
      window.gsRequire = function(){ return true; };
      window._sbProfile = window._sbProfile || { id:'u1', email:'p@r.ch', role:'admin' };
      var vor = [].slice.call(document.body.children);
      var f = window[name];
      if (typeof f !== 'function') return 0;
      // Ein Oeffner, der erst den Server fragt (gsPPopenSavedPlans: mit angemeldeter Sitzung
      // zuerst sbFetch, dann das Fenster), haengt sein Fenster NACH dem await an — also warten,
      // hoechstens vier Sekunden. Ohne das galt er als „nicht aufgegangen".
      try { var _r = f(); if (_r && typeof _r.then === 'function') await Promise.race([_r, new Promise(function(ok){ setTimeout(ok, 4000); })]); } catch(_) { return 0; }
      var neu = [].slice.call(document.body.children).filter(function(el){
        if (vor.indexOf(el) >= 0) return false;
        var cs = getComputedStyle(el);
        return cs.position === 'fixed' && cs.display !== 'none' && (el.textContent||'').trim().length > 12;
      });
      window.__gsDynOffen = neu.length;
      return neu.length ? neu[neu.length - 1] : 0;
    })`;
    // Ein Teil-Lauf (GS_KONTRAST_TABS bzw. ein Fenster-Muster) urteilt nicht ueber das Ganze.
    const dynLauf = NUR_TABS ? [] : (NUR ? dynNamen.filter(n => NUR.test(n)) : dynNamen);
    const dynUeberholt = (NUR || NUR_TABS) ? [] : Object.keys(DYN_AUS).filter(n => dynNamen.indexOf(n) < 0);
    if (dynUeberholt.length) { console.log('  !! DYN_AUS nennt Namen, die es so nicht mehr gibt: ' + dynUeberholt.join(', ')); dynFehler++; }
    let dynOffen = 0; const dynZu = [];
    for (const name of dynLauf) {
      if (DYN_AUS[name]) continue;
      await messeFenster(name, DYN_OEFFNER, name, 3);
      const n = await p.evaluate(() => { const v = window.__gsDynOffen | 0; window.__gsDynOffen = 0; return v; });
      if (n) dynOffen++; else dynZu.push(name);
    }
    console.log('  dynamische Dialoge: ' + dynNamen.length + ' gefunden · ' + Object.keys(DYN_AUS).length + ' ausgenommen (mit Grund) · ' + dynOffen + ' geoeffnet und vermessen' +
                (dynZu.length ? ' · NICHT aufgegangen: ' + dynZu.join(', ') : ''));
    // Ein Dialog, der nicht aufgeht, ist nicht vermessen — und das ist kein Gruen.
    if (dynZu.length) dynFehler++;

    // ── Banner (kia, Brett 2026-12-08-12b8): zwei Streifen, die nur ein Abo-Zustand vom Server zeigt ──────────
    // Der Zahlungs-Banner steht in DYN_AUS (er erscheint nur mit status past_due), der Trial-Banner hat einen
    // Parameter — beide waren nie vermessen: weiss auf linear-gradient(90deg,#e65100,#bf360c) (links 3,79:1,
    // Unterzeile 3,42) bzw. auf linear-gradient(135deg,#f57f17,#ff9800) (2,16–2,65 ueber die ganze Flaeche).
    // Gezeigt wird ueber die ECHTE Funktion (gsCheckPastDueBanner mit gestellter Abo-Zeile; gsShowTrialEndingBanner(20)),
    // vermessen wie ein Toast (nur die Textstellen IM Banner) — und dazu GERECHNET gegen jede Farbe, die die
    // Fuellung nennt: bei einem Verlauf haengt es von Sprache und Breite ab, wo der Text steht; die hellste Stelle
    // ist der unguenstigste Fall. Gerechnet wird nur Schrift in der Farbe des Banners (der weisse Knopf darin hat
    // seine eigene Flaeche und wird gemessen). Ein Banner, der nicht erscheint oder zu wenige Textstellen hat,
    // ist NICHT gruen (bannerFehler). Laeuft VOR den Toasts: solange sind diese noch ausgeblendet.
    {
      const BANNER = [
        ['zahlungs-banner', 'gs-past-due-banner', 3, async () => {
          // Die Attrappe bleibt bis NACH der Messung stehen (zurueck beim Abraeumen unten): gsLoadEntitlements ruft
          // gsCheckPastDueBanner nach jedem Abruf — ein spaeter Abruf mit dem echten gsLoadSubInfo naehme den Banner weg.
          window.__kiaSubEcht = window.gsLoadSubInfo;
          window.gsLoadSubInfo = async function () { return { status: 'past_due' }; };
          await gsCheckPastDueBanner();
        }],
        ['trial-banner', 'gs-trial-banner', 3, async () => { gsShowTrialEndingBanner(20); }],
      ];
      const bLauf = NUR_TABS ? [] : (NUR ? BANNER.filter(b => NUR.test(b[0])) : BANNER);
      if (bLauf.length) {
        await p.evaluate(() => { try { switchTab('home'); } catch (_) {} try { window.scrollTo(0, 0); } catch (_) {} });
        await p.waitForTimeout(700);   // die Eintritts-Animation des Tabs abwarten (v32.32)
      }
      const bZeile = [];
      for (const [bname, bid, bmin, zeigen] of bLauf) {
        let grund = '', kleinst = null, kleinstFl = null;
        const stand = await p.evaluate(async ([quelleTxt, id]) => {
          const warte = ms => new Promise(r => setTimeout(r, ms));
          try { await (new Function('return (' + quelleTxt + ')'))()(); } catch (e) { return { fehler: 'Ausnahme: ' + String(e && e.message || e) }; }
          const el = document.getElementById(id);
          if (!el || !el.isConnected) return { fehler: 'der Banner erschien nicht (#' + id + ')' };
          await warte(300);
          const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
          if (cs.display === 'none' || r.width < 100 || r.height < 20) return { fehler: 'der Banner hat keine Flaeche (' + Math.round(r.width) + '×' + Math.round(r.height) + ')' };
          return { x: r.left, y: r.top, w: r.width, h: r.height, bild: cs.backgroundImage, farbe: cs.backgroundColor, schrift: cs.color };
        }, [zeigen.toString(), bid]);
        if (stand.fehler) grund = stand.fehler;
        else {
          const stellen = (await p.evaluate(STELLEN)).filter(s2 => s2.x >= stand.x - 1 && s2.y >= stand.y - 1 && s2.x + s2.w <= stand.x + stand.w + 1 && s2.y + s2.h <= stand.y + stand.h + 1);
          const zahlen = (s) => ((s || '').match(/[\d.]+/g) || []).map(Number);
          const flQuelle = (stand.bild && stand.bild !== 'none') ? stand.bild : stand.farbe;
          const stopps = (flQuelle.match(/rgba?\([^)]*\)/g) || []).map(zahlen).filter(c => c.length >= 3 && (c.length < 4 || c[3] > 0.95)).map(c => c.slice(0, 3));
          const eigen = zahlen(stand.schrift).slice(0, 3).join(',');
          if (stellen.length < bmin) grund = 'nur ' + stellen.length + ' Textstelle(n) im Banner vermessen (erwartet mindestens ' + bmin + ')';
          else if (!stopps.length) grund = 'die Fuellung nennt keine deckende Farbe („' + flQuelle.slice(0, 60) + '“)';
          else if (!stellen.some(s2 => s2.fg.join(',') === eigen)) grund = 'keine Textstelle in der Schriftfarbe des Banners (' + stand.schrift + ') — die Rechnung ueber die Fuellung haette nichts gerechnet';
          else {
            await p.evaluate(() => {
              const s3 = document.createElement('style');
              s3.id = 'gs-nur-hintergrund';
              s3.textContent = '*{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;}svg text,svg tspan{fill:transparent!important;}';
              document.head.appendChild(s3); return true;
            });
            await p.waitForTimeout(120);
            const shot = await p.screenshot({ clip: { x: 0, y: 0, width: W, height: H } });
            await p.evaluate(() => { const s3 = document.getElementById('gs-nur-hintergrund'); if (s3) s3.remove(); });
            const bgs = await medianFarben(leser, shot, stellen);
            stellen.forEach((s2, i) => {
              const gross = s2.fs >= 24 || (s2.fs >= 18.66 && s2.fw >= 700);
              const min = gross ? 3 : 4.5;
              const paar = (bg) => { const eff = s2.fg.map((v, k) => s2.alpha * v + (1 - s2.alpha) * bg[k]); return cr(eff, bg); };
              const rG = paar(bgs[i]);
              if (kleinst === null || rG < kleinst) kleinst = rG;
              if (rG < min) { const k = 'banner|' + bname + '|g|' + s2.t; if (!gefunden.has(k)) gefunden.set(k, { ...s2, r: Math.round(rG * 100) / 100, min, bg: bgs[i], tab: bname }); }
              if (s2.fg.join(',') !== eigen) return;
              stopps.forEach(st => {
                const rF = paar(st);
                if (kleinstFl === null || rF < kleinstFl) kleinstFl = rF;
                const k = 'banner|' + bname + '|f|' + s2.t;
                if (rF < min && (!gefunden.has(k) || gefunden.get(k).r > rF)) gefunden.set(k, { ...s2, r: Math.round(rF * 100) / 100, min, bg: st, tab: bname + ' · hellste Stelle der Fuellung' });
              });
            });
          }
        }
        // Weg damit: stehen gelassen, laege der Banner ueber den Toasts. Die App selbst entfernt ihn ueber die id.
        await p.evaluate(id => { const e = document.getElementById(id); if (e) e.remove(); if (window.__kiaSubEcht) { window.gsLoadSubInfo = window.__kiaSubEcht; delete window.__kiaSubEcht; } }, bid);
        if (grund) { bannerFehler++; console.log('  !! Banner „' + bname + '“ nicht vermessen: ' + grund); bZeile.push(bname + ' —'); }
        else bZeile.push(bname + ' ' + kleinst.toFixed(2) + '/' + kleinstFl.toFixed(2));
      }
      if (bLauf.length) console.log('  Banner (kleinster Wert, gemessen / ueber die ganze Fuellung gerechnet): ' + bZeile.join(' · '));
    }

    // ── Toasts (Scheibe 5): jeder Typ gezielt, nach dem Uebergang ──────────────────────────
    // Ein Toast ist ueber _gsToastShowNow der echte Baustein der App (dieselbe Funktion, durch die jeder
    // Toast geht), in zwei Formen: einzeilig und mit Titel und Unterzeile (die Unterzeile traegt opacity .88).
    // Gemessen wird wie ueberall (Schrift gegen die Pixel darunter) UND gerechnet gegen WEISS: die Flaeche ist
    // halbdurchsichtig, und was unter ihr liegt, haengt vom Bildschirm ab — Weiss ist der unguenstigste Fall.
    // Ein Typ, der sich nicht zeigen oder nicht vermessen laesst, ist NICHT gruen (toastFehler).
    {
      const TOAST_TYPEN = ['', 'success', 'error', 'warning', 'info', 'warn'];
      await p.evaluate(() => {
        const st = document.getElementById('gs-pruef-toast-aus'); if (st) st.remove();
        try { switchTab('home'); } catch (_) {}
        try { window.scrollTo(0, 0); } catch (_) {}
        // Waehrend des Durchgangs zeigt nur der Pruefstand einen Toast: was die App selbst melden will, wartet nicht in
        // der Schlange und kommt nicht dazwischen (sonst wuerde ein Toast der App unter dem Namen des Pruef-Typs
        // vermessen). Gezeigt wird ueber _gsToastShowNow, den Baustein, durch den jeder Toast geht.
        window.__gsToastMelder = window.showProfileToast;
        window.showProfileToast = function () {};
        try { _gsToastQueue.length = 0; } catch (_) {}
      });
      await p.waitForTimeout(500);
      const zeile = [];
      for (const typ of TOAST_TYPEN) {
        let kleinst = null, kleinstWeiss = null, grund = '';
        for (const zwei of [false, true]) {
          const stand = await p.evaluate(async ([typ, zwei]) => {
            const warte = ms => new Promise(r => setTimeout(r, ms));
            if (typeof _gsToastShowNow !== 'function') return { fehler: '_gsToastShowNow gibt es nicht' };
            // Der Text traegt kein Wort, aus dem die App selbst einen Typ ableitet (erfolg, fehl, info …).
            try { _gsToastShowNow(zwei ? 'Pruefmeldung mit Titel · und einer Unterzeile darunter' : 'Pruefmeldung ohne Titel', typ || undefined, 600000); }
            catch (e) { return { fehler: 'Ausnahme: ' + String(e && e.message || e) }; }
            const el = document.querySelector('.gs-toast');
            if (!el || !el.isConnected) return { fehler: 'der Toast der App haengt nicht im Dokument' };
            if (el.style.opacity || el.style.transition) return { fehler: 'der Toast traegt Inline-Werte (opacity/transition) aus einem frueheren Schritt' };
            let vor = null, ruhig = false;
            for (let i = 0; i < 100 && !ruhig; i++) {
              await warte(50);
              const r = el.getBoundingClientRect(), k = [r.left, r.top, r.width, r.height].map(Math.round).join(',');
              if (getComputedStyle(el).opacity === '1' && k === vor) ruhig = true;
              vor = k;
            }
            if (!ruhig) return { fehler: 'der Uebergang endete nicht (opacity ' + getComputedStyle(el).opacity + ')' };
            // Steht wirklich DIESER Toast da? Die App normiert `warn` auf `warning`; ohne Typ bleibt die neutrale Flaeche.
            const soll = 'gs-toast' + (typ ? ' ' + (typ === 'warn' ? 'warning' : typ) : '') + ' show';
            if (el.className !== soll) return { fehler: 'es steht ein anderer Toast da (Klasse „' + el.className + '“, erwartet „' + soll + '“)' };
            if ((el.textContent || '').indexOf('Pruefmeldung') < 0) return { fehler: 'es steht ein anderer Toast da („' + (el.textContent || '').slice(0, 40) + '“)' };
            const r = el.getBoundingClientRect();
            return { x: r.left, y: r.top, w: r.width, h: r.height, bg: getComputedStyle(el).backgroundColor };
          }, [typ, zwei]);
          if (stand.fehler) { grund = stand.fehler; break; }
          const stellen = (await p.evaluate(STELLEN)).filter(s2 => s2.x >= stand.x - 1 && s2.y >= stand.y - 1 && s2.x + s2.w <= stand.x + stand.w + 1 && s2.y + s2.h <= stand.y + stand.h + 1);
          if (stellen.length < (zwei ? 2 : 1)) { grund = 'nur ' + stellen.length + ' Textstelle(n) im Toast vermessen (erwartet ' + (zwei ? 2 : 1) + ')'; break; }
          await p.evaluate(() => {
            const s3 = document.createElement('style');
            s3.id = 'gs-nur-hintergrund';
            s3.textContent = '*{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;}svg text,svg tspan{fill:transparent!important;}';
            document.head.appendChild(s3); return true;
          });
          await p.waitForTimeout(120);
          const shot = await p.screenshot({ clip: { x: 0, y: 0, width: W, height: H } });
          await p.evaluate(() => { const s3 = document.getElementById('gs-nur-hintergrund'); if (s3) s3.remove(); });
          const bgs = await medianFarben(leser, shot, stellen);
          const fl = (stand.bg.match(/[\d.]+/g) || []).map(Number);
          const flA = fl.length > 3 ? fl[3] : 1;
          const aufWeiss = fl.slice(0, 3).map(v => flA * v + (1 - flA) * 255);   // ungerundet: eine Rundung hoebe den gerechneten Wert ueber den gezeichneten
          stellen.forEach((s2, i) => {
            const gross = s2.fs >= 24 || (s2.fs >= 18.66 && s2.fw >= 700);
            const min = gross ? 3 : 4.5;
            const paar = (bg) => { const eff = s2.fg.map((v, k) => s2.alpha * v + (1 - s2.alpha) * bg[k]); return cr(eff, bg); };
            const rG = paar(bgs[i]), rW = paar(aufWeiss);
            if (kleinst === null || rG < kleinst) kleinst = rG;
            if (kleinstWeiss === null || rW < kleinstWeiss) kleinstWeiss = rW;
            const name = 'Toast ' + (typ || 'ohne Typ') + (zwei ? ' (Unterzeile)' : '');
            if (rG < min) { const k = 'toast|' + typ + '|' + zwei + '|g|' + s2.t; if (!gefunden.has(k)) gefunden.set(k, { ...s2, r: Math.round(rG * 100) / 100, min, bg: bgs[i], tab: name }); }
            if (rW < min) { const k = 'toast|' + typ + '|' + zwei + '|w|' + s2.t; if (!gefunden.has(k)) gefunden.set(k, { ...s2, r: Math.round(rW * 100) / 100, min, bg: aufWeiss.map(Math.round), tab: name + ' auf Weiss' }); }
          });
        }
        if (grund) { toastFehler++; console.log('  !! Toast „' + (typ || 'ohne Typ') + '“ nicht vermessen: ' + grund); zeile.push((typ || 'ohne Typ') + ' —'); }
        else zeile.push((typ || 'ohne Typ') + ' ' + kleinst.toFixed(2) + '/' + kleinstWeiss.toFixed(2));
      }
      await p.evaluate(() => {
        const el = document.querySelector('.gs-toast'); if (el) el.classList.remove('show');
        if (window.__gsToastMelder) { window.showProfileToast = window.__gsToastMelder; window.__gsToastMelder = null; }
      });
      console.log('  Toasts (kleinster Wert je Typ, gemessen / auf Weiss gerechnet): ' + zeile.join(' · '));
    }

    // v33.60: stand der Anmeldebildschirm am Ende (wieder)? Dann ist dieser
    // Modus nicht gemessen — drei Zustaende, nicht zwei.
    const anmeldebildStand = await p.evaluate(SEED_MOD.ANMELDEBILD_STEHT);

    await ctx.close();

    const alleFunde = [...gefunden.values()].sort((a, b) => a.r - b.r);
    const liste = alleFunde.filter(o => !istOffen(o)), bekannt = alleFunde.filter(istOffen);
    bekannt.forEach(o => console.log('  offen (bekannt): ' + o.r + ':1  ' + o.tab + '  „' + o.t + '“ — ' + istOffen(o).grund));
    if (NUR) console.log('  (TEIL-LAUF: nur Fenster /' + NUR.source + '/ — keine Tabs, kein Urteil ueber das Ganze)');
    if (NUR_TABS) console.log('  (TEIL-LAUF: nur die Tabs ' + NUR_TABS.join(', ') + ' — keine Fenster, kein Urteil ueber das Ganze)');
    if (anmeldebildStand) { console.log('  !! ' + SEED_MOD.ANMELDEBILD_SATZ); process.exitCode = 2; }
    console.log('\n=== ' + (dark ? 'DUNKELMODUS' : 'HELLMODUS') + ' — ' + liste.length + ' Textstellen unter AA');
    // „!!“ vorn: pruefstaende.sh zeigt in der CI nur das Ende des Berichts und bei Rot die Zeilen mit
    // „!!“ — ohne die Marke stand dort „ROT: 3 Stelle(n) unter AA — siehe oben“, und „oben“ war nicht
    // im Log (24.11.2026). Gilt fuer jede Zeile, die einen Befund NENNT.
    liste.slice(0, 70).forEach(o => console.log(
      `  !! ${String(o.r).padStart(5)}:1 (soll ${o.min})  ${o.tab.padEnd(9)} ${o.sel.slice(0,32).padEnd(33)} ` +
      `rgb(${o.fg})@${o.alpha.toFixed(2)} auf rgb(${o.bg})  „${o.t}"`));
    if (liste.length > 70) console.log(`  … und ${liste.length-70} weitere`);
    unterAA += liste.length;
  }
  // ── Durchgang 4 ((kia), Brett 2026-12-08-7411): der ANMELDEBILDSCHIRM — OHNE Sitzung ──────────
  //
  // Alles oben misst die App ANGEMELDET und blendet #gs-onboarding weg (anmeldebildWeg). Der Bildschirm, den
  // jede neue Person als ERSTEN sieht, stand deshalb in keinem Bericht. Hier ist er der Bildschirm: ein eigener
  // Kontext ohne gs_sb_token (SEED_MOD.OHNE_SITZUNG — nur was ein Geraet nach dem Abmelden behaelt), der
  // Flash-Guard setzt html.gs-preauth, #app ist display:none. Die Zustaende entstehen auf dem ECHTEN Weg:
  // onbShowRegister/onbShowLogin, Eintippen (fill → oninput → gsUpdatePwStrength), der Klick auf den Knopf
  // (→ _onbShowErr), ein Tastendruck mit Caps-Lock, _gsAuthSatz(…, 'success').
  // Drei Dinge, die nur hier gelten:
  //  · EINGABEFELDER. STELLEN liest Textknoten — der getippte Text und der Platzhalter eines <input> sind keine.
  //    FELDER liest ihre Farbe aus dem berechneten Stil (dort gewinnt `input{color:var(--text)!important}` gegen
  //    das Inline-Weiss) und den Grund aus dem linken Innenabstand des Feldes.
  //  · DIE FLECKEN. Zwei Unschaerfe-Flecken wandern ueber den Verlauf (18 s / 22 s). Sie werden angehalten und
  //    in ZWEI Lagen vermessen (Ruhe, Umkehrpunkt); die Blaetter (Emoji, Deckkraft ≤ .16) sind ausgeblendet.
  //  · HELL UND DUNKEL. Der Bildschirm selbst ist fest dunkel, aber die globalen Regeln fuer <input> kippen:
  //    hell ist der getippte Text #111111, dunkel der Platzhalter var(--muted) mit Deckkraft .8.
  // Je Zustand steht die Zahl der vermessenen Stellen da, und ein Zustand, dessen Pflichttext nicht unter den
  // VERMESSENEN Stellen ist, ist rot (anmeldeFehler) — ein Bildschirm ohne Messung saehe sonst aus wie einer
  // ohne Fund (CLAUDE.md §7.1).
  if ((!NUR && !NUR_TABS) || (NUR && NUR.test('anmeldebildschirm'))) {
    const FELDER = () => [].slice.call(document.querySelectorAll('#gs-onboarding input[type=text],#gs-onboarding input[type=email],#gs-onboarding input[type=password]')).map(el => {
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (cs.display === 'none' || cs.visibility === 'hidden' || r.width < 40 || r.height < 20 || r.top < 0 || r.bottom > innerHeight) return null;
      const zahl = c => (String(c).match(/[\d.]+/g) || [0, 0, 0]).map(Number);
      const leer = !el.value;
      const ps = getComputedStyle(el, '::placeholder');
      const f = zahl(leer ? ps.color : cs.color);
      let op = 1;
      for (let q = el; q && q !== document.documentElement; q = q.parentElement) op *= parseFloat(getComputedStyle(q).opacity || 1);
      if (leer) op *= parseFloat(ps.opacity || 1);
      return { t: (leer ? 'Platzhalter „' + el.placeholder : 'getippt in ' + el.id).slice(0, 34), sel: 'INPUT#' + el.id + (leer ? '::placeholder' : ''), leer,
               x: Math.round(r.left + 4), y: Math.round(r.top + r.height / 2 - 4), w: 8, h: 8,   // linker Innenabstand: dort steht nie eine Glyphe
               fg: f.slice(0, 3), alpha: (f.length > 3 ? f[3] : 1) * op, fs: parseFloat(cs.fontSize), fw: parseInt(cs.fontWeight) || 400,
               feld: cs.color, platz: ps.color };
    }).filter(Boolean);
    // [Name, Textstellen mindestens, Felder genau, Pflichttexte unter den VERMESSENEN Stellen, Weg dorthin]
    const ZUSTAENDE = [
      ['start', 5, 0, [/kostenlos registrieren/, /bereits ein Konto/, /^GreenScan$/], async () => {}],
      ['registrieren-leer', 7, 3, [/^Konto erstellen$/, /Zurück/, /^Datenschutzerklärung$/, /Schon registriert/], async p => { await p.evaluate(() => onbShowRegister()); }],
      ['staerke-1', 8, 3, [/^Sehr schwach$/], async p => { await p.fill('#onb-reg-name', 'Pruef Person'); await p.fill('#onb-reg-email', 'pruef@example.invalid'); await p.fill('#onb-reg-pw', 'abcdefgh'); }],
      ['staerke-2', 8, 3, [/^Schwach$/], async p => { await p.fill('#onb-reg-pw', 'abcdefg1'); }],
      ['staerke-3', 8, 3, [/^Mittel$/], async p => { await p.fill('#onb-reg-pw', 'Abcdefg1'); }],
      ['staerke-4', 8, 3, [/^Stark$/], async p => { await p.fill('#onb-reg-pw', 'Abcdefg1!'); }],
      ['registrieren-meldung', 9, 3, [/Bitte gib deinen Namen ein/, /Caps-Lock ist aktiv/], async p => {
        await p.fill('#onb-reg-name', '');
        await p.evaluate(() => document.getElementById('onb-reg-pw').dispatchEvent(new KeyboardEvent('keydown', { key: 'A', modifierCapsLock: true, bubbles: true })));
        await p.click('#onb-reg-btn');   // ohne Namen: onbDoRegister kehrt VOR jeder Anfrage um
      }],
      ['anmelden-leer', 6, 2, [/^Willkommen zurück$/, /Passwort vergessen/, /Angemeldet bleiben/, /Zurück/, /Noch kein Konto/], async p => { await p.evaluate(() => onbShowLogin()); }],
      ['anmelden-fehler', 7, 2, [/E-Mail und Passwort erforderlich/], async p => { await p.click('#onb-login-btn'); }],
      ['anmelden-caps', 7, 2, [/Caps-Lock ist aktiv/], async p => {
        await p.evaluate(() => document.getElementById('onb-login-pw').dispatchEvent(new KeyboardEvent('keydown', { key: 'A', modifierCapsLock: true, bubbles: true })));
      }],
      ['anmelden-getippt-erfolg', 7, 2, [/Passwort geändert/], async p => {
        await p.fill('#onb-login-email', 'pruef@example.invalid'); await p.fill('#onb-login-pw', 'Abcdefg1!');
        await p.evaluate(() => _gsAuthSatz('Passwort geändert. Jetzt anmelden.', 'success'));
      }],
    ];
    for (const dark of [false, true]) for (const [vw, vh] of [[W, H], [360, 640]]) {
      const kopf = 'Anmeldebildschirm ' + (dark ? 'dunkel' : 'hell') + ' ' + vw + '×' + vh;
      const ctxA = await br.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, locale: 'de-CH' });
      const pa = await ctxA.newPage();
      await pa.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
      await pa.addInitScript(SEED_MOD.OHNE_SITZUNG, dark);
      await pa.goto('file://' + FILE, { waitUntil: 'domcontentloaded', timeout: 120000 });
      // Warten, bis der Bildschirm STEHT (gsCheckOnboarding hat display:flex gesetzt, der Splash ist weg) —
      // in Versuchen gezaehlt, nicht mit der Uhr (v32.61).
      let st = null;
      for (let i = 0; i < 200; i++) {
        st = await pa.evaluate(() => { const o = document.getElementById('gs-onboarding'), a = document.getElementById('app'); return {
          pre: document.documentElement.classList.contains('gs-preauth'), tok: localStorage.getItem('gs_sb_token'),
          drin: typeof sbIsLoggedIn === 'function' ? !!sbIsLoggedIn() : null,
          flex: !!(o && o.style.display === 'flex'), splash: !!document.getElementById('gs-splash'),
          app: a ? getComputedStyle(a).display : '?', dunkel: document.body.classList.contains('dark'),
          fn: typeof onbShowRegister === 'function' && typeof onbShowLogin === 'function' && typeof _gsAuthSatz === 'function' }; });
        if (st.flex && !st.splash) break;
        await pa.waitForTimeout(100);
      }
      if (!(st && st.flex && !st.splash && st.pre && st.tok === null && st.drin === false && st.app === 'none' && st.dunkel === dark && st.fn)) {
        // Lese-Pruefung zu (kia), Fund 6: ROT, nicht „nicht pruefbar“ — Exit 2 ginge vor den Funden aus Durchgang 1–3,
        // und pruefstaende.sh druckt bei Exit 2 keine !!-Zeile: ein langsamer Runner machte echte Funde unsichtbar.
        console.log('  !! (' + kopf + '): der abgemeldete Zustand steht nicht — ' + JSON.stringify(st));
        anmeldeFehler++; await ctxA.close(); continue;
      }
      const fleckenZahl = await pa.evaluate(() => {
        const s = document.createElement('style');
        s.textContent = '#gs-onboarding .onb-leaf{animation:none!important}.gs-toast{display:none!important}';
        document.head.appendChild(s);
        try { if (window._gsOnbHlState && _gsOnbHlState.timer) clearInterval(_gsOnbHlState.timer); } catch (_) {}   // das Karussell blendet alle 3,8 s um
        return document.querySelectorAll('#gs-onboarding .onb-blob').length;
      });
      const flecken = (lage) => pa.evaluate(lg => {
        let n = 0;
        document.querySelectorAll('#gs-onboarding .onb-blob').forEach(b => (b.getAnimations ? b.getAnimations() : []).forEach(a => {
          const d = a.effect && a.effect.getComputedTiming ? Number(a.effect.getComputedTiming().duration) : 0;
          if (!d) return;
          a.pause(); a.currentTime = lg * d; n++;
        }));
        return n;
      }, lage);
      const gefA = new Map(), zeilen = [];
      let nText = 0, nFeld = 0, nUnsichtbar = 0;
      for (const [zname, minText, sollFeld, muss, tun] of ZUSTAENDE) {
        try { await tun(pa); } catch (e) { anmeldeFehler++; console.log('  !! ' + kopf + ' · ' + zname + ': der Weg dorthin wirft — ' + String(e && e.message || e).split('\n')[0]); continue; }
        await pa.waitForTimeout(750);   // onbViewIn .42 s, onbMsgIn .35 s, .onb-caps var(--dur-slow)
        const hoch = await pa.evaluate(() => { const o = document.getElementById('gs-onboarding'); return o ? o.scrollHeight : 0; });
        const schritte = Math.max(1, Math.min(4, Math.ceil(hoch / (vh - 120))));
        const gesehen = new Set(), felderGesehen = new Set();
        for (let si = 0; si < schritte; si++) {
          await pa.evaluate(y => { const o = document.getElementById('gs-onboarding'); if (o) o.scrollTop = y; }, si * (vh - 120));
          await pa.waitForTimeout(150);
          // Nur in diesem Durchgang: eine Stelle mit Deckkraft ~0 (die verborgene Caps-Lock-Warnung, .onb-caps ohne .show) ist
          // nicht zu sehen und wird ausgelassen und GEZAEHLT. Im Hauptlauf faellt Text mit Deckkraft 0 weiter als 1:1 auf (v32.11).
          const roh = await pa.evaluate(STELLEN);
          const stellen = roh.filter(s => !s.feld && s.alpha >= 0.05); nUnsichtbar += roh.filter(s => !s.feld).length - stellen.length;   // Felder misst hier FELDER (Zahl je Zustand)
          const felder = await pa.evaluate(FELDER);
          stellen.forEach(s => gesehen.add(s.t)); felder.forEach(f => felderGesehen.add(f.sel.replace('::placeholder', '')));
          // Ein Platzhalter, dessen Farbe der Browser nicht hergibt (dieselbe wie die des Feldes), ist NICHT vermessen.
          felder.filter(f => f.leer && f.platz === f.feld).forEach(f => { anmeldeFehler++; console.log('  !! ' + kopf + ' · ' + zname + ': ' + f.sel + ' — die Platzhalter-Farbe ist die des Feldes (' + f.platz + '); so nicht pruefbar'); });
          const alle = stellen.concat(felder);
          if (!alle.length) continue;
          for (const lage of [0, 0.5]) {
            const nF = await flecken(lage);
            if (nF !== fleckenZahl || nF < 2) { anmeldeFehler++; console.log('  !! ' + kopf + ' · ' + zname + ': ' + nF + ' von ' + fleckenZahl + ' Flecken angehalten (erwartet 2) — der Grund ist nicht der gemeinte'); break; }
            await pa.evaluate(() => { const s = document.createElement('style'); s.id = 'gs-nur-hintergrund';
              s.textContent = '*{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;}svg text,svg tspan{fill:transparent!important;}'; document.head.appendChild(s); return true; });
            await pa.waitForTimeout(120);
            const shot = await pa.screenshot({ clip: { x: 0, y: 0, width: vw, height: vh } });
            await pa.evaluate(() => { const s = document.getElementById('gs-nur-hintergrund'); if (s) s.remove(); });
            const bgs = await medianFarben(leser, shot, alle);
            alle.forEach((s, i) => {
              const bg = bgs[i];
              const eff = s.fg.map((v, k) => Math.round(s.alpha * v + (1 - s.alpha) * bg[k]));
              const r = cr(eff, bg);
              const min = (s.fs >= 24 || (s.fs >= 18.66 && s.fw >= 700)) ? 3 : 4.5;
              if (r >= min) return;
              const k = s.sel + '|' + s.t, alt = gefA.get(k);
              if (!alt || r < alt.r) gefA.set(k, { ...s, r: Math.round(r * 100) / 100, min, bg, tab: zname + (lage ? ' ◐' : '') });
            });
          }
        }
        nText += gesehen.size; nFeld += felderGesehen.size;
        const fehlt = muss.filter(re => ![...gesehen].some(t => re.test(t))).map(String);
        if (fehlt.length || gesehen.size < minText || felderGesehen.size !== sollFeld) {
          anmeldeFehler++;
          console.log('  !! ' + kopf + ' · ' + zname + ': Zustand nicht hergestellt oder nicht vermessen — ' + gesehen.size + ' Textstellen (mind. ' + minText + '), ' + felderGesehen.size + ' Felder (soll ' + sollFeld + ')' + (fehlt.length ? ', nicht unter den vermessenen: ' + fehlt.join(' ') : ''));
        }
        zeilen.push(zname + ' ' + gesehen.size + '+' + felderGesehen.size);
      }
      // Die Gegenrichtung zu oben: HIER muss der Anmeldebildschirm am Ende noch stehen.
      const stehtNoch = await pa.evaluate(SEED_MOD.ANMELDEBILD_STEHT);
      await ctxA.close();
      if (!stehtNoch) { console.log('  !! (' + kopf + '): der Anmeldebildschirm stand am Ende nicht mehr'); anmeldeFehler++; }
      console.log('  ' + kopf + ' (Textstellen+Felder je Zustand, je zwei Flecken-Lagen): ' + zeilen.join(' · '));
      const listeA = [...gefA.values()].sort((a, b) => a.r - b.r);
      console.log('\n=== ' + kopf.toUpperCase() + ' (ohne Sitzung) — ' + nText + ' Textstellen und ' + nFeld + ' Felder in ' + zeilen.length + ' von ' + ZUSTAENDE.length + ' Zustaenden vermessen (' + nUnsichtbar + ' unsichtbare Stellen ausgelassen), ' + listeA.length + ' unter AA');
      listeA.forEach(o => console.log(
        `  !! ${String(o.r).padStart(5)}:1 (soll ${o.min})  ${o.tab.padEnd(24)} ${o.sel.slice(0,32).padEnd(33)} ` +
        `rgb(${o.fg})@${o.alpha.toFixed(2)} auf rgb(${o.bg})  „${o.t}"`));
      unterAA += listeA.length;
    }
  }
  await br.close();
  if (!NUR && !NUR_TABS) OFFEN.filter(e => !offenGesehen.has(e)).forEach(e => console.log('  (OFFEN ' + e.fenster + ' ' + e.text + ': nicht mehr unter AA — Eintrag streichen)'));

  // ── v33.60: Zustaende, die kein Fenster herstellt — gerechnet statt gerendert ──
  // Die Statusbox im Standort-Fenster (#loc-status) bekommt ihre Farben je Zustand
  // als festes PAAR aus dem Code (Suche laeuft, GPS wird ermittelt, Fehler,
  // gespeichert). Vermessen wird beim Oeffnen nur EINER davon; „🔍 Suche …" stand
  // mit 3,46:1 in beiden Modi da und in keinem Bericht. Ein festes Paar laesst sich
  // rechnen — ohne Browser, fuer jeden Zustand.
  const quelle = fs.readFileSync(FILE, 'utf8');
  const paare = [];
  for (const m of quelle.matchAll(/stEl\.style\.background\s*=\s*'(#[0-9a-fA-F]{6})'\s*;\s*stEl\.style\.color\s*=\s*'([^']+)'/g)) paare.push([m[1], m[2]]);
  for (const m of quelle.matchAll(/\bsetStatus\(\s*'(#[0-9a-fA-F]{6})'\s*,\s*'([^']+)'/g)) paare.push([m[1], m[2]]);
  const lum = (h) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const schlecht = [];
  for (const [bg, fg] of paare) {
    // Eine Schrift, die mit dem Modus kippt (var(--…)), auf einer FEST gefaerbten Flaeche: das Paar haelt hoechstens in einem Modus.
    if (!/^#[0-9a-fA-F]{6}$/.test(fg)) { schlecht.push(fg + ' auf ' + bg + ' — keine feste Schrift auf fester Flaeche'); continue; }
    const a = lum(fg), b = lum(bg), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (k < 4.5) schlecht.push(fg + ' auf ' + bg + ' — ' + k.toFixed(2) + ':1');
  }
  console.log('\n=== STATUSBOX #loc-status — ' + paare.length + ' Farbpaare aus dem Code gerechnet, ' + schlecht.length + ' unter AA');
  schlecht.forEach(x => console.log('  !! ' + x));
  if (paare.length < 5) { console.log('  !! nur ' + paare.length + ' Paare gefunden — die Suche sieht etwas nicht (stEl.style.… / setStatus)'); unterAA++; }
  unterAA += schlecht.length;

  // ── (kia) Klassenwaechter, gerechnet: weisse Schrift im SELBEN Stil wie eine helle Orange-Fuellung ──────────
  // Brett 2026-12-08-12b8 nannte vier Stellen; gezaehlt waren es 21 (Stand ec6821c). Weiss auf diesen sechs
  // Toenen traegt hoechstens 3,79:1 (#e65100) — fuer Text unter 18,66 px fett immer unter AA. Was der Pruefstand
  // nicht oeffnet (Admin-Panel, Lichtmesser, Server-Zustaende), sieht nur diese Zaehlung. Der Deckel darf FALLEN,
  // nie steigen; wer eine Stelle repariert, senkt ihn.
  const ORANGE_HELL = ['#f57c00', '#ff9800', '#f57f17', '#e65100', '#fb8c00', '#ef6c00', '#ff6f00'];   // #ff6f00 seit der Lese-Pruefung (2,79:1)
  const ORANGE_WEISS_MAX = 1;   // offen: die Serie in openGartenTagebuch (liegt fertig geaendert in einer anderen Sitzung, 23.12.2026)
  const orangeWeiss = [];
  // Gezaehlt wird OHNE Kommentarzeilen und OHNE den Changelog (GS_RELEASES beschreibt die Sache und enthaelt sie woertlich,
  // CLAUDE.md §4d) — die Zeilen bleiben als Leerzeilen stehen, damit die Zeilennummer aus demselben Text kommt wie der Treffer.
  const ohneChangelog = (() => {
    const zz = quelle.split('\n'); let drin = false;
    return zz.map(z => { if (/^window\.GS_RELEASES = \[/.test(z)) drin = true; const raus = drin || /^\s*\/\//.test(z); if (drin && /^\];/.test(z)) drin = false; return raus ? '' : z; });
  })();
  ohneChangelog.forEach((z, i) => {
    const re = /style=\\?"([^"]*)"|cssText\s*\+?=\s*'([^']*)'|\{([^{}]*)\}/g;
    let m;
    while ((m = re.exec(z))) {
      const seg = (m[1] || m[2] || m[3] || '').toLowerCase();
      const fl = (seg.match(/background(?:-color|-image)?\s*:\s*[^;]*/g) || []).join(' ');
      if (!ORANGE_HELL.some(c => fl.indexOf(c) >= 0)) continue;
      if (!/(?:^|;|\s)color\s*:\s*(#fff(?:fff)?\b|white\b)/.test(seg)) continue;
      orangeWeiss.push('Zeile ' + (i + 1) + ': ' + fl.slice(0, 80));
    }
  });
  console.log('\n=== WEISS AUF HELLEM ORANGE — ' + orangeWeiss.length + ' Stil-Segmente im Code (Deckel ' + ORANGE_WEISS_MAX + ')');
  if (orangeWeiss.length > ORANGE_WEISS_MAX) { orangeWeiss.forEach(x => console.log('  !! ' + x)); unterAA += orangeWeiss.length - ORANGE_WEISS_MAX; }
  if (orangeWeiss.length < ORANGE_WEISS_MAX) console.log('  (weniger als der Deckel — ORANGE_WEISS_MAX auf ' + orangeWeiss.length + ' senken)');

  // ── Brett b77b + d233, gerechnet: Farbpaare, die der Zaehler oben nicht sieht ──────────────────────────────
  // (1) Risiko-Fuellungen aus einer VARIABLEN (`riskBg`, `bg:` in _gsPilzRisiko): weisse Schrift auf jedem Wert.
  // (2) Feste Schriftfarbe im SELBEN Stil wie eine Themenflaeche --bg-*-soft: im Dunkelmodus kippt nur die Flaeche. Sie
  //     gehoert auf ein Merkmal, das mitkippt (--c-warn-d, --c-brown, --c-info-d …).
  // (3) Die Gegenrichtung: eine Schrift, die mitkippt (var(--…)), auf einer FEST hellen Flaeche im selben Stil.
  // Was in einer Funktion liegt, die gerade eine andere Sitzung fertig geaendert hat, steht hier namentlich mit seiner Zahl —
  // sie darf fallen, nie steigen.
  {
    const FREMD_GRUND = 'Funktion liegt fertig geaendert in einer anderen Sitzung (23.12.2026) — danach nachziehen';
    const FEST_OFFEN = { gsOpenSaisonPilze: 1, gsRenderFertilizerPlan: 1, gsDiaryRenderConditional: 1, gsMushroomRecipeOpen: 1, gsBalconyWizardSearch: 1, tpRenderPlan: 1 };
    const RISIKO_OFFEN = { _gsPilzRisiko: 1, _gsMushroomLoadDetailExtras: 1 };
    const HELL_OFFEN = { gsLoadCompanionsForPlanPlant: 1, gsBuildInsightsModal: 1 };
    let fn = '';
    const fest = {}, risiko = {}, hell = {}, merke = (o, z) => { (o[fn] = o[fn] || []).push(z); };
    ohneChangelog.forEach((z, i) => {
      const f = z.match(/^(?:async )?function (\w+)|^window\.(\w+)\s*=\s*(?:async )?function/);
      if (f) fn = f[1] || f[2];
      for (const m of z.matchAll(/style=\\?"([^"]*)"/g)) {
        if (/background(?:-color)?:\s*var\(--bg-\w+-soft\)/.test(m[1]) && /(?:^|;)\s*color:\s*#[0-9a-fA-F]{3,6}\b/.test(m[1])) merke(fest, 'Zeile ' + (i + 1) + ': ' + m[1].slice(0, 90));
        if (/background(?:-color)?:\s*(?:#[ef][0-9a-f]{5}|#fff\b|linear-gradient\([^)]*#[ef][0-9a-f]{5}[^)]*#[ef][0-9a-f]{5}\))/i.test(m[1]) && /(?:^|;)\s*color:\s*var\(--/.test(m[1])) merke(hell, 'Zeile ' + (i + 1) + ': ' + m[1].slice(0, 90));
      }
      if (/\briskBg\s*=/.test(z) || (fn === '_gsPilzRisiko' && /\bbg:/.test(z))) for (const h of z.match(/#[0-9a-fA-F]{6}/g) || []) {
        const k = 1.05 / (lum(h) + 0.05);
        if (k < 4.5) merke(risiko, 'Zeile ' + (i + 1) + ': weiss auf ' + h + ' — ' + k.toFixed(2) + ':1');
      }
    });
    [['FESTE SCHRIFT AUF --bg-*-soft', fest, FEST_OFFEN], ['WEISS AUF RISIKO-FUELLUNG', risiko, RISIKO_OFFEN], ['KIPPENDE SCHRIFT AUF FEST HELLER FLAECHE', hell, HELL_OFFEN]].forEach(([titel, ist, offen]) => {
      const zuViel = Object.keys(ist).filter(n => ist[n].length > (offen[n] || 0)), alle = Object.values(ist).reduce((a, x) => a + x.length, 0);
      console.log('\n=== ' + titel + ' — ' + alle + ' Stellen, davon ' + Object.values(offen).reduce((a, x) => a + x, 0) + ' bekannt offen' + (Object.keys(offen).length ? ' (' + Object.keys(offen).join(', ') + ': ' + FREMD_GRUND + ')' : ''));
      zuViel.forEach(n => { ist[n].forEach(x => console.log('  !! ' + n + ' ' + x)); unterAA += ist[n].length - (offen[n] || 0); });
      Object.keys(offen).filter(n => (ist[n] || []).length < offen[n]).forEach(n => console.log('  (' + n + ': nur noch ' + (ist[n] || []).length + ' — Zahl senken)'));
    });
  }

  // ── (kia): die Passwort-Staerke — gerechnet, auch fuer die Stufe, die sich nicht eintippen laesst ──
  // Durchgang 4 tippt vier Stufen ein; `colors` in gsPwStrength hat sechs Eintraege, und der letzte
  // („Sehr stark") ist heute unerreichbar (score wird bei 4 gedeckelt). Gerechnet wird jede beschriftete
  // Stufe gegen die drei Farben des Verlaufs von #gs-onboarding — ohne Browser, ohne die Flecken (die hellen
  // den Grund auf; ein Wert, der hier knapp haelt, faellt in Durchgang 4).
  {
    const mG = quelle.match(/<div id="gs-onboarding" style="[^"]*background:linear-gradient\(([^)]*)\)/);
    const verlauf = mG ? (mG[1].match(/#[0-9a-fA-F]{6}/g) || []) : [];
    const mF = quelle.match(/function gsPwStrength\(pw\) \{[\s\S]{0,900}?var labels = \[([^\]]*)\];\s*var colors = \[([^\]]*)\];/);
    const teile = (s) => (s.match(/'[^']*'/g) || []).map(x => x.slice(1, -1));
    const namen = mF ? teile(mF[1]) : [], farben = mF ? teile(mF[2]) : [];
    const schlechtS = [];
    let nStufen = 0;
    namen.forEach((n, i) => {
      if (!n) return;   // die leere Stufe traegt keinen Text
      nStufen++;
      const fg = farben[i];
      if (!/^#[0-9a-fA-F]{6}$/.test(fg || '')) { schlechtS.push('„' + n + '“ ' + fg + ' — keine feste Farbe'); return; }
      verlauf.forEach(bg => { const a = lum(fg), b = lum(bg), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (k < 4.5) schlechtS.push('„' + n + '“ ' + fg + ' auf ' + bg + ' — ' + (Math.floor(k * 100) / 100).toFixed(2) + ':1'); });
    });
    console.log('\n=== PASSWORT-STAERKE #onb-pw-label — ' + nStufen + ' Stufen × ' + verlauf.length + ' Verlaufsfarben aus dem Code gerechnet, ' + schlechtS.length + ' unter AA');
    schlechtS.forEach(x => console.log('  !! ' + x));
    if (nStufen < 5 || verlauf.length !== 3 || namen.length !== farben.length) { console.log('  !! ' + nStufen + ' Stufen, ' + verlauf.length + ' Verlaufsfarben, ' + namen.length + '/' + farben.length + ' Namen/Farben — die Suche sieht etwas nicht (gsPwStrength / #gs-onboarding)'); unterAA++; }
    unterAA += schlechtS.length;
  }

  // ── v33.60: ein TOR, kein Bericht ──────────────────────────────────────────
  // Bis v33.59 endete dieser Pruefstand IMMER mit 0. Im CI-Lauf von v33.59 stand
  // „DUNKELMODUS — 1 Textstellen unter AA · 1.51:1 · #loc-status" — und darunter
  // „EXIT=0", in jedem Lauf, gruen. Eine Zahl, die niemand lesen MUSS, liest
  // niemand (CLAUDE.md: „Eine Regel ohne Auslöser ist eine Bitte"). Nicht pruefbar
  // (Exit 2: der Anmeldebildschirm stand) geht vor.
  if ((unterAA || dynFehler || toastFehler || bannerFehler || anmeldeFehler) && process.exitCode !== 2) {
    console.log('\n  ROT: ' + unterAA + ' Stelle(n) unter AA' + (dynFehler ? ' · dynamische Dialoge nicht vermessen: ' + dynFehler : '') + (toastFehler ? ' · Toast-Typen nicht vermessen: ' + toastFehler : '') + (bannerFehler ? ' · Banner nicht vermessen: ' + bannerFehler : '') + (anmeldeFehler ? ' · Anmeldebildschirm: Zustaende nicht vermessen: ' + anmeldeFehler : '') + ' — siehe oben.');
    process.exitCode = 1;
  }
})();
