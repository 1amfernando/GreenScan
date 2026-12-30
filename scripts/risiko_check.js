#!/usr/bin/env node
// risiko_check.js — was geht SPAETER schief?
//
//   node scripts/risiko_check.js
//
// Anlass: Fernandos „Detektiere probleme die später auftauchen könnte und
// bringe da 1a Lösungen." Die anderen Pruefstaende fragen, ob die App HEUTE
// stimmt. Dieser fragt, was an einem Datum oder an einer Groesse aufhoert zu
// stimmen — und niemandem auffaellt, weil es heute noch geht.
//
// Befund, der ihn ausgeloest hat (16.09.2026): `WEEKLY_SEASONAL_FACTS` hat 521
// Eintraege und wird NUR nach Kalenderwoche ausgewaehlt (`gsGetKW`) — die Liste
// wiederholt sich also jedes Jahr. Elf Zeilen darin nannten ein Jahr im Sinn
// von „dieses Jahr": „Pilzsaison 2026: Ausblick", „Jahresrueckblick Natur
// 2026", „Planung fuer 2027". **Ab dem 1. Januar 2027 haette die App in Woche
// 13 von einer Saison erzaehlt, die vorbei ist** — jedes Jahr wieder.
//
// Er liest nur den Quelltext und braucht keinen Browser.
//
// Grenze: er findet, was sich AUSZAEHLEN laesst. Ein Dienst, der abgeschaltet
// wird, eine Richtlinie, die sich aendert, ein Schluessel, der ablaeuft —
// davon steht hier nichts. Die stehen in docs/RISIKEN.md, mit Datum und ohne
// Pruefstand, und das sagt der Bericht auch.
'use strict';
const fs = require('fs');
const path = require('path');
const WURZEL = path.resolve(__dirname, '..');
const QUELLE = fs.readFileSync(path.join(WURZEL, 'index.html'), 'utf8');

// ── R1 ────────────────────────────────────────────────────────────────────
// Eine Jahreszahl in einem jaehrlich wiederkehrenden Text ist nur dann
// richtig, wenn sie einen FESTEN Punkt nennt — ein Zieljahr, einen datierten
// Bericht, ein Ereignis. Was „dieses Jahr" oder „naechstes Jahr" meint, ist ab
// dem 1. Januar falsch. Das laesst sich nicht rechnen, also wird es ERKLAERT:
// die Liste ist die Pruefung.
const GS_JAHR_FEST = [
  { text: 'bis 2030 Rückgang der Artenvielfalt stoppen',
    grund: 'Zieljahr der nationalen Biodiversitätsstrategie — in jedem Jahr dieselbe Aussage.' },
  { text: "Umwelt Schweiz 2023",
    grund: 'Zitierter Bericht mit seinem Titel. Erscheint alle 4 Jahre; der Titel gehört dazu.' },
];

// ── R1b ─ Brett bf2f und 6f1a0b06: Text und Woche passen zusammen, und jeder Text steht EINMAL.
// Bis v33.146 waren 180 von 521 Zeilen Kopien der Vorwoche, und die Bloecke von Mai bis September standen in den
// Wochen 11 bis 17. Welche Woche ohne eigene Eintraege was zeigt, entscheidet allein _gsWochenFakten.
const GS_MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
// Texte, die einen fernen Monat nennen und trotzdem stimmen: erklaert, nicht gerechnet.
const GS_MONAT_FERN = [
  { titel: 'Wildtierschutz Frühling', grund: 'Im Februar um Ruhe bitten, weil die Setzzeit im Mai beginnt — ein Ausblick.' },
  { titel: 'Reptilien in der Sonne', grund: '„ab April" — gilt den ganzen Sommer.' },
  { titel: 'Winterakonit: Fast-Frühblüher', grund: 'Keimt im Herbst, blüht im Februar — der Satz nennt beides.' },
];
function wochenfakten(quelle) {
  const a = quelle.indexOf('const WEEKLY_SEASONAL_FACTS = '), e = quelle.indexOf('\n];', a);
  return new Function('return ' + quelle.slice(a + 'const WEEKLY_SEASONAL_FACTS = '.length, e + 2))();
}
function r1b() {
  const F = wochenfakten(QUELLE), klagen = [], gesehen = new Map();
  F.forEach(f => {
    const k = f.title + '|' + f.text;
    if (gesehen.has(k)) klagen.push('KW ' + f.kw + ' „' + f.title + '" steht schon in KW ' + gesehen.get(k));
    gesehen.set(k, f.kw);
  });
  const a = QUELLE.indexOf('function _gsWochenFakten('), e = QUELLE.indexOf('\n}', a) + 2;
  const zeige = new Function('WEEKLY_SEASONAL_FACTS', 'window', QUELLE.slice(a, e) + '; return _gsWochenFakten;')(F, {});
  const erreicht = new Set();
  for (let kw = 1; kw <= 53; kw++) {
    const w = zeige(kw), monat = (Math.min(kw, 52) - 1) * 7 / 30.44;      // 0 = Anfang Januar
    if (w.length < 10) klagen.push('KW ' + kw + ' zeigt nur ' + w.length + ' Fakten');
    w.forEach(f => {
      erreicht.add(f);
      const nennt = GS_MONATE.map((m, i) => new RegExp('(^|[^A-Za-zäöüÄÖÜ])' + m + '(?![a-zäöü])').test(f.title + ' ' + f.text) ? i : -1).filter(i => i >= 0);
      if (!nennt.length || GS_MONAT_FERN.some(x => x.titel === f.title)) return;
      const ab = Math.min(...nennt.map(i => { const d = Math.abs(i + 0.5 - monat); return Math.min(d, 12 - d); }));
      if (ab > 2.5) klagen.push('KW ' + kw + ' „' + f.title + '" spricht von ' + nennt.map(i => GS_MONATE[i]).join('/'));
    });
  }
  if (erreicht.size !== F.length) klagen.push((F.length - erreicht.size) + ' Einträge werden in keiner Woche gezeigt');
  if (klagen.length) return { ok: false, warum: klagen.length + ' Fehler: ' + klagen.slice(0, 6).join(' · ') };
  return { ok: true, info: F.length + ' Einträge, jeder einmal · 53 Wochen mit je mindestens 10 Fakten · kein genannter Monat weit neben der Woche' };
}

function r1() {
  const z = QUELLE.split('\n');
  const start = z.findIndex(l => /const WEEKLY_SEASONAL_FACTS = \[/.test(l));
  if (start < 0) return { ok: false, warum: 'WEEKLY_SEASONAL_FACTS nicht gefunden — heisst die Liste noch so?' };
  let ende = start;
  for (let i = start + 1; i < z.length; i++) { if (/^\];/.test(z[i])) { ende = i; break; } }
  const eintraege = ende - start - 1;
  if (eintraege < 100) return { ok: false, warum: 'nur ' + eintraege + ' Zeilen in der Liste — der Fall misst offenbar etwas anderes' };
  const klagen = [];
  let erlaubt = 0;
  for (let i = start + 1; i < ende; i++) {
    const zeile = z[i];
    const jahre = zeile.match(/\b20[2-9]\d\b/g);
    if (!jahre) continue;
    const ok = GS_JAHR_FEST.some(e => zeile.indexOf(e.text) >= 0);
    if (ok) { erlaubt += jahre.length; continue; }
    klagen.push('Z' + (i + 1) + ' (' + jahre.join(', ') + '): ' + zeile.trim().slice(0, 90));
  }
  if (klagen.length)
    return { ok: false, warum: klagen.length + ' Zeile(n) nennen ein Jahr, das nicht als fester Punkt erklärt ist — die Liste wiederholt sich jährlich: ' + klagen.slice(0, 3).join(' · ') };
  return { ok: true, info: eintraege + ' Wochen-Einträge · ' + erlaubt + ' Jahresnennungen, alle mit Grund erklärt' };
}

// ── R2 ────────────────────────────────────────────────────────────────────
// Jede Listen-Abfrage ohne `limit=` ist eingeordnet: Katalog (waechst mit dem
// Inhalt, nicht mit der Nutzung) · Einzelzeile · waechst-mit-der-Person (dann
// mit einer Entscheidung daneben). Was in keiner Klasse steht, wird gemeldet.
//
// ACHTUNG, das war mein eigener Messfehler beim Bauen: ein Pfad wird aus
// MEHREREN Literalen zusammengesetzt. Wer nur das erste liest, meldet
// `device_readings` als „ohne limit", obwohl das `limit=` im zweiten steht.
// Gelesen wird der GANZE erste Parameter von sbFetch(.
const KATALOG = [
  'stripe_prices', 'v_today_tip', 'v_today_quiz', 'metric_catalog', 'symptom_library',
  'garden_crop_agronomy', 'onboarding_highlights', 'app_settings', 'recipes', 'remedies',
  'folk_lore', 'garden_techniques', 'ch_planting_distance_rules', 'planting_materials',
  'tree_planting_specs_i18n', 'mushroom_lookalikes', 'mushroom_lookalikes_i18n',
  'mushroom_register', 'mushroom_growth_conditions', 'v_mushroom_lookalike_summary',
  'plant_companion_matrix', 'ar_models', 'v_species_stats',
];
const EINZELN = ['quiz_answers', 'push_subscriptions', 'user_collection_items', 'devices', 'device_rules', 'comment_reactions'];
const WAECHST = {
  'user_collections':    'Die System-Sammlungen einer Person (`system_key`) — eine Handvoll, von der App angelegt.',
  'v_user_collections':  'Anzahl Sammlungen je Person — von Hand angelegt, in der Praxis zweistellig. Ein Deckel wäre eine Obergrenze für etwas, das die Person selbst steuert.',
  'v_my_friends':        'Freundesliste. Wächst langsam und ist die vollständige Antwort auf die Frage.',
  'v_my_marketplace_seller': 'Eigene Inserate. Dieselbe Überlegung.',
  'v_marketplace_conversations': 'Nur `unread_count` — eine Spalte je Gespräch.',
  'sensor_devices':      'Alt-Schicht (OEKOSYSTEM-V1 §11 Idee 1, live 1 Zeile). Kein Wachstum ohne Entscheid.',
  'book_species_candidates': 'Admin, je Einlese-Auftrag. Ein Buch erzeugt hunderte Zeilen — gedeckelt, sobald das Werkzeug regelmässig läuft.',
  'ai_daily_usage':      'Admin, mit Datums-Filter (`date=gte.`). Das Fenster ist der Deckel.',
  'v_ai_usage_summary':  'Dasselbe Fenster.',
  'map_user_finds':      'Mit Zeitfilter (`found_at=gte.`).',
};

function ersterParam(txt, i) {
  let d = 0, q = null, esc = false, out = '';
  for (let j = i; j < txt.length; j++) {
    const c = txt[j];
    if (q) { out += c; if (esc) esc = false; else if (c === '\\') esc = true; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; out += c; continue; }
    if (c === '(' || c === '[' || c === '{') { d++; out += c; continue; }
    if (c === ')' || c === ']' || c === '}') { if (d === 0) return out; d--; out += c; continue; }
    if (c === ',' && d === 0) return out;
    out += c;
  }
  return out;
}

function r2() {
  const re = /sbFetch\(\s*/g; let m;
  const unklar = [], gesehen = new Set();
  let gedeckelt = 0, katalog = 0, einzeln = 0, waechst = 0;
  while ((m = re.exec(QUELLE))) {
    const p = ersterParam(QUELLE, m.index + m[0].length);
    if (!/\/rest\/v1\//.test(p) || /\/rest\/v1\/rpc\//.test(p)) continue;
    if (!/select=/.test(p)) continue;
    const tab = (p.match(/\/rest\/v1\/([a-z0-9_]+)/) || [])[1];
    if (!tab) continue;
    if (/limit=/.test(p)) { gedeckelt++; continue; }
    if (/\bid=eq\./.test(p)) { einzeln++; continue; }
    if (KATALOG.indexOf(tab) >= 0) { katalog++; continue; }
    if (EINZELN.indexOf(tab) >= 0) { einzeln++; continue; }
    if (WAECHST[tab]) { waechst++; continue; }
    if (gesehen.has(tab)) continue;
    gesehen.add(tab);
    const zeile = QUELLE.slice(0, m.index).split('\n').length;
    unklar.push('Z' + zeile + ' ' + tab);
  }
  if (unklar.length)
    return { ok: false, warum: unklar.length + ' Listen-Abfrage(n) ohne limit= und ohne Einordnung: ' + unklar.slice(0, 5).join(' · ') + ' — jede gehört in KATALOG, EINZELN oder WAECHST (mit Grund)' };
  return { ok: true, info: gedeckelt + ' gedeckelt · ' + katalog + ' Katalog · ' + einzeln + ' Einzelzeile · ' + waechst + ' wächst-mit-der-Person (je mit Grund)' };
}

// ── R3 ────────────────────────────────────────────────────────────────────
// Jede Frist, die in docs/RISIKEN.md steht, muss im Quelltext eine Entsprechung
// haben — sonst ist die Doku eine Behauptung. Und umgekehrt: eine Zahl im Code,
// die eine Frist ist, gehoert ins Dokument.
function r3() {
  const p = path.join(WURZEL, 'docs', 'RISIKEN.md');
  if (!fs.existsSync(p)) return { ok: false, warum: 'docs/RISIKEN.md fehlt — ein Prüfstand ohne Dokument sagt nur, was er messen KANN' };
  const doc = fs.readFileSync(p, 'utf8');
  const klagen = [];
  // Die Konstanten, die im Dokument mit einer Zahl genannt sind, muessen im
  // Quelltext MIT DERSELBEN Zahl stehen.
  const paare = [...doc.matchAll(/`(GS_[A-Z_]+)`\s*=\s*\*\*(\d+)\*\*/g)];
  if (!paare.length) klagen.push('das Dokument nennt keine einzige Konstante mit Zahl (`GS_X` = **n**) — dann kann niemand prüfen, ob es stimmt');
  paare.forEach(([, name, wert]) => {
    const re = new RegExp('(?:var|const|let)\\s+' + name + '\\s*=\\s*(\\d+)');
    const m = re.exec(QUELLE);
    if (!m) klagen.push(name + ' steht im Dokument, aber nicht als Zahl im Quelltext');
    else if (m[1] !== wert) klagen.push(name + ': Dokument sagt ' + wert + ', Quelltext sagt ' + m[1]);
  });
  if (klagen.length) return { ok: false, warum: klagen.slice(0, 4).join(' · ') };
  return { ok: true, info: paare.length + ' Konstante(n) im Dokument, jede stimmt mit dem Quelltext überein' };
}

// ── R4 ────────────────────────────────────────────────────────────────────
// Eine Liste, die niemand liest, ist Speicherplatz (v33.18). GS_FRISTEN steht
// seit v33.45 im Admin-Panel — gemessen wird die GERENDERTE Karte, nicht das
// Objekt (dieselbe Regel wie in planer_check seit v31.90).
async function r4() {
  const path2 = require('path');
  let chromium;
  try { ({ chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright')); }
  catch (e) { return { ok: false, warum: 'Playwright fehlt: ' + e.message }; }
  const SEED = require('./_seed.js');
  const br = await chromium.launch();
  try {
    const ctx = await br.newContext({ viewport: { width: 412, height: 915 } });
    const p = await ctx.newPage();
    await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
    await p.addInitScript(SEED);
    await p.goto('file://' + path2.join(WURZEL, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForTimeout(4000);
    const doc = fs.readFileSync(path2.join(WURZEL, 'docs', 'RISIKEN.md'), 'utf8');
    const r = await p.evaluate(async () => {
      document.documentElement.classList.remove('gs-preauth');
      window.gsRequire = () => true; window.gsToast = () => {}; window.showProfileToast = () => {};
      window._gsFreshToken = async () => 'tok';
      localStorage.setItem('gs_is_admin', '1');
      window.sbFetch = async () => ({ data: [], error: null });
      const liste = (window.GS_FRISTEN || []).map(f => ({ id: f.id, art: f.art, datum: f.datum || null }));
      let stand = [];
      try { stand = gsFristenStand(); } catch (e) { return { fehler: 'gsFristenStand wirft: ' + e.message }; }
      try { await openAdminPanel(); } catch (e) { return { fehler: 'das Panel wirft: ' + e.message }; }
      const m = document.getElementById('modal-admin-panel');
      if (!m) return { fehler: 'das Panel geht nicht auf' };
      const karte = m.querySelector('#gs-admin-fristen-sec');
      const zeilen = karte ? [...karte.querySelectorAll('[data-frist]')].map(e => ({
        id: e.getAttribute('data-frist'), zustand: e.getAttribute('data-zustand'),
        text: (e.textContent || '').replace(/\s+/g, ' ').trim(),
      })) : [];
      // Und der dritte Zustand, HERGESTELLT: eine Messung, die nichts liefert.
      let unbekannt = null;
      const f0 = (window.GS_FRISTEN || []).filter(f => f.art === 'schwelle')[0];
      if (f0) {
        const echt = f0.mess;
        f0.mess = function () { return null; };
        try { unbekannt = (gsFristenStand().filter(e => e.id === f0.id)[0]) || null; } finally { f0.mess = echt; }
      }
      try { m.remove(); } catch (_) {}
      return { liste, stand: stand.map(e => ({ id: e.id, zustand: e.zustand, wert: e.wert || '', grund: e.grund || '' })), karte: !!karte, zeilen, unbekannt };
    });
    if (r.fehler) return { ok: false, warum: r.fehler };
    // Tage in Worten, zu festen Uhrzeiten — gelesen wird die gerenderte Karte.
    const karteBei = async (zeit, erledigt) => {
      await p.clock.setFixedTime(new Date(zeit));
      return p.evaluate((erledigt) => {
        const f = window.GS_FRISTEN.find(x => x.id === 'quiz_vorrat');
        if (erledigt) f.erledigt = { am: '2027-01-02', beleg: 'Probe' };
        const d = document.createElement('div');
        try { d.innerHTML = _gsAdminFristenHtml(); } finally { delete f.erledigt; }
        const z = {};
        d.querySelectorAll('[data-frist]').forEach(e => { z[e.getAttribute('data-frist')] = { zustand: e.getAttribute('data-zustand'), text: e.textContent.replace(/\s+/g, ' ') }; });
        z.alles = d.textContent.replace(/\s+/g, ' ');
        return z;
      }, !!erledigt);
    };
    const uhr = [];
    const soll = [
      ['2026-12-30T08:00:00', 'quiz_jahrespro', /morgen/, /31\.12\.2026/],
      ['2026-12-30T18:00:00', 'quiz_jahrespro', /morgen/, /31\.12\.2026/],
      ['2026-12-31T09:00:00', 'quiz_jahrespro', /heute/, /31\.12\.2026/],
      ['2027-01-01T09:00:00', 'quiz_jahrespro', /in 364 Tagen/, /31\.12\.2027/],
      ['2027-06-17T09:00:00', 'quiz_vorrat', /seit gestern/, /16\.06\.2027/],
      ['2027-06-19T09:00:00', 'quiz_vorrat', /seit 3 Tagen überfällig/, /16\.06\.2027/],
    ];
    for (const [zeit, id, wort, datum] of soll) {
      const k = await karteBei(zeit);
      const t = (k[id] && k[id].text) || '';
      if (!wort.test(t) || !datum.test(t)) uhr.push(zeit + ' ' + id + ': erwartet ' + wort + ' und ' + datum + ', steht „' + t.slice(0, 90) + '“');
      const schief = /\bin [01] Tagen|in -\d|seit -\d/.exec(k.alles);
      if (schief) uhr.push(zeit + ': „' + schief[0] + '“ steht auf der Karte');
      if (/Vorher die Migration/.test(k.alles)) uhr.push(zeit + ': die Karte verlangt die Migration noch');
    }
    const erl = await karteBei('2027-06-19T09:00:00', true);
    if (!erl.quiz_vorrat || erl.quiz_vorrat.zustand !== 'ok' || !/Erledigt am 02\.01\.2027: Probe/.test(erl.quiz_vorrat.text) || /→/.test(erl.quiz_vorrat.text.split("▸")[0]))
      uhr.push('ein erledigter Eintrag zeigt nicht „Erledigt am …“ ohne Auftrag: „' + ((erl.quiz_vorrat || {}).text || '').slice(0, 90) + '“');
    const klagen = uhr.slice(0, 3);
    if (!r.liste.length) return { ok: false, warum: 'GS_FRISTEN fehlt oder ist leer — dann gibt es nichts zu zeigen' };
    if (!r.karte) klagen.push('die Karte #gs-admin-fristen-sec steht nicht im Admin-Panel — die Liste läge da und niemand sähe sie');
    const gezeigt = new Set(r.zeilen.map(z => z.id));
    const fehlend = r.liste.filter(f => !gezeigt.has(f.id)).map(f => f.id);
    if (fehlend.length) klagen.push(fehlend.length + ' Frist(en) stehen in der Liste, aber nicht auf dem Bildschirm: ' + fehlend.join(', '));
    const ZUSTAENDE = ['ok', 'bald', 'faellig', 'nicht_bekannt'];
    r.stand.forEach(e => { if (ZUSTAENDE.indexOf(e.zustand) < 0) klagen.push(e.id + ': Zustand „' + e.zustand + '" gibt es nicht'); });
    // Jedes Datum muss auch im Inventar stehen — sonst driften Liste und Dokument.
    r.liste.filter(f => f.art === 'datum').forEach(f => {
      const [j, mo, t] = [f.datum.slice(0, 4), f.datum.slice(5, 7), f.datum.slice(8, 10)];
      if (doc.indexOf(t + '.' + mo + '.' + j) < 0) klagen.push(f.id + ': das Datum ' + t + '.' + mo + '.' + j + ' steht in keiner Zeile von docs/RISIKEN.md');
    });
    // UND die Gegenrichtung: jedes Datum, das im Inventar steht, braucht einen
    // Eintrag. Ohne sie fällt es niemandem auf, wenn eine Frist aus der Liste
    // verschwindet — die Anzeige verschwände mit ihr (die Gegenprobe blieb
    // grün, weil beide Seiten dieselbe Liste lasen).
    const inLista = new Set(r.liste.filter(f => f.art === 'datum').map(f => {
      return f.datum.slice(8, 10) + '.' + f.datum.slice(5, 7) + '.' + f.datum.slice(0, 4);
    }));
    const eins = doc.indexOf('## 1 \u00b7 Was an einem DATUM aufh\u00f6rt');
    const zwei = doc.indexOf('## 2 \u00b7');
    const abschnitt = (eins >= 0 && zwei > eins) ? doc.slice(eins, zwei) : '';
    if (!abschnitt) klagen.push('docs/RISIKEN.md §1 („Was an einem DATUM aufhört") nicht gefunden — dann kann niemand die Gegenrichtung prüfen');
    else {
      const imDoc = [...abschnitt.matchAll(/\*\*(\d{2}\.\d{2}\.\d{4})\*\*/g)].map(m => m[1]);
      const ohne = imDoc.filter(d => !inLista.has(d));
      if (ohne.length) klagen.push(ohne.length + ' Datum/Daten stehen im Inventar §1, aber in keinem GS_FRISTEN-Eintrag: ' + ohne.join(', '));
    }
    // Der dritte Zustand muss einen GRUND haben — Stille ist keine Messung.
    if (!r.unbekannt) klagen.push('der Zustand „nicht bekannt" liess sich nicht herstellen — dann prüft dieser Fall ihn nicht');
    else if (r.unbekannt.zustand !== 'nicht_bekannt') klagen.push('eine Messung, die nichts liefert, ergibt „' + r.unbekannt.zustand + '" statt „nicht_bekannt"');
    else if (!r.unbekannt.grund) klagen.push('„nicht bekannt" ohne Grund — das ist Stille');
    if (klagen.length) return { ok: false, warum: klagen.slice(0, 3).join(' · ') };
    const n = { ok: 0, bald: 0, faellig: 0, nicht_bekannt: 0 };
    r.stand.forEach(e => n[e.zustand]++);
    return { ok: true, info: r.liste.length + ' Fristen · gezeigt ' + r.zeilen.length + ' · ' + n.ok + ' ok, ' + n.bald + ' bald, ' + n.faellig + ' fällig, ' + n.nicht_bekannt + ' nicht bekannt' };
  } finally { await br.close(); }
}

// ── R4b ───────────────────────────────────────────────────────────────────
// Der Besitzer liest die Karte, kein Entwickler: sichtbar (Details zu) kein Dateiname, keine Funktion, kein „Secret“,
// keine „Migration“. Und jeder Text der Karte ist lesbar (4,5:1), hell und dunkel.
const TECHNIK = [/[\w-]+\.(js|mjs|py|sql|md|json|toml|yml|html)\b/i, /docs\//i, /\b(gs[A-Z]\w+|_gs\w+|fn_\w+)/, /\bGS_[A-Z_]+/, /secret/i, /migration/i,
  /\bclaude-/i, /\bcron\b/i, /\bedge\b/i, /\b[a-z]+_[a-z_]+\b/, /\bbrett:/i];
const technikIn = t => TECHNIK.map(re => (re.exec(t) || [])[0]).filter(Boolean);
async function r4b() {
  if (technikIn('Du musst nichts tun.').length || technikIn('Die App warnt ab 80 %.').length ||
      !['Siehe docs/RISIKEN.md', 'ruft fn_grant_quiz', 'Edge-Secret setzen', 'die Migration anwenden', 'gsFristenStand'].every(t => technikIn(t).length)) {
    return { ok: false, warum: 'die Muster selbst taugen nicht' };
  }
  const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
  const br = await chromium.launch();
  try {
    const p = await br.newPage({ viewport: { width: 412, height: 915 } });
    await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
    await p.addInitScript(require('./_seed.js'));
    await p.goto('file://' + path.join(WURZEL, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForTimeout(3000);
    const r = await p.evaluate(() => {
      document.documentElement.classList.remove('gs-preauth');
      const rgb = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
      const lum = c => [c.r, c.g, c.b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      const mix = (o, u) => ({ r: o.r * o.a + u.r * (1 - o.a), g: o.g * o.a + u.g * (1 - o.a), b: o.b * o.a + u.b * (1 - o.a), a: 1 });
      const grund = el => { const l = []; for (let e = el; e; e = e.parentElement) l.push(rgb(getComputedStyle(e).backgroundColor));
        return l.reverse().reduce((u, o) => mix(o, u), { r: 255, g: 255, b: 255, a: 1 }); };
      const echt = window.GS_FRISTEN.map(f => ({ f, datum: f.datum, mess: f.mess, jaehrlich: f.jaehrlich }));
      const lagen = {
        wie_heute: () => {},
        alles_faellig: () => echt.forEach(x => { if (x.f.art === 'datum') { x.f.datum = '2020-01-01'; x.f.jaehrlich = false; } else x.f.mess = () => ({ ist: 9, von: 1 }); }),
        nicht_messbar: () => echt.forEach(x => { if (x.f.art === 'schwelle') x.f.mess = () => null; }),
      };
      const out = { sichtbar: [], schwach: [], ohneKlartext: [], texte: 0 };
      for (const [lage, stellen] of Object.entries(lagen)) {
        stellen();
        for (const dunkel of [false, true]) {
          document.body.classList.toggle('dark', dunkel);
          const d = document.createElement('div');
          d.style.cssText = 'position:fixed;left:0;top:0;width:380px;z-index:99999;background:var(--card);';
          d.innerHTML = _gsAdminFristenHtml();
          document.body.appendChild(d);
          const zu = d.cloneNode(true);
          zu.querySelectorAll('details > :not(summary)').forEach(e => e.remove());
          out.sichtbar.push({ lage, text: zu.textContent });
          // Sichtbar steht der Klartext (und, wenn etwas zu tun ist, der Schritt) — nicht die Entwickler-Saetze.
          zu.querySelectorAll('[data-frist]').forEach(z => {
            const f = window.GS_FRISTEN.find(x => x.id === z.getAttribute('data-frist')), s = z.getAttribute('data-zustand');
            if (s !== 'nicht_bekannt' && !(f.klartext && z.textContent.includes(f.klartext))) out.ohneKlartext.push(lage + ' ' + f.id);
            if ((s === 'bald' || s === 'faellig') && !(f.schritt && z.textContent.includes(f.schritt))) out.ohneKlartext.push(lage + ' ' + f.id + ' (Schritt)');
          });
          d.querySelectorAll('details').forEach(x => { x.open = true; });
          d.querySelectorAll('*').forEach(el => {
            const t = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
            if (!/[A-Za-zÄÖÜäöü0-9]/.test(t)) return;
            out.texte++;
            const g = grund(el), v = mix(rgb(getComputedStyle(el).color), g);
            const a = lum(v), b = lum(g), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            if (k < 4.5) out.schwach.push((dunkel ? 'dunkel' : 'hell') + ' ' + k.toFixed(2) + ' „' + t.slice(0, 30) + '“');
          });
          d.remove();
        }
        echt.forEach(x => { x.f.datum = x.datum; x.f.mess = x.mess; x.f.jaehrlich = x.jaehrlich; });
      }
      document.body.classList.remove('dark');
      return out;
    });
    const klagen = [];
    r.sichtbar.forEach(s => { const t = technikIn(s.text); if (t.length) klagen.push(s.lage + ': sichtbar „' + t.slice(0, 3).join('“, „') + '“'); });
    if (r.ohneKlartext.length) klagen.push('ohne Klartext/Schritt: ' + [...new Set(r.ohneKlartext)].slice(0, 3).join(', '));
    if (r.texte < 100) klagen.push('nur ' + r.texte + ' Texte gemessen — die Karte fehlt');
    if (r.schwach.length) klagen.push(r.schwach.length + '× unter 4,5:1: ' + [...new Set(r.schwach)].slice(0, 3).join(' · '));
    if (klagen.length) return { ok: false, warum: [...new Set(klagen)].slice(0, 4).join(' · ') };
    return { ok: true, info: 'drei Lagen × hell/dunkel · ' + r.texte + ' Texte ≥ 4,5:1 · sichtbar kein Technik-Wort' };
  } finally { await br.close(); }
}

// ── R5 ────────────────────────────────────────────────────────────────────
// Die Karte darf nichts verlangen, was das Dokument als erledigt fuehrt: steht in einer Zeile „Angewandt am“, sagt `tun`
// des Eintrags mit demselben Datum nichts mehr von „anwenden“.
function altAuftraege(doc, fristen) {
  const klagen = [];
  doc.split('\n').filter(z => z.startsWith('|') && /Angewandt am/.test(z)).forEach(z => {
    const m = /\*\*(\d{2})\.(\d{2})\.(\d{4})\*\*/.exec(z);
    if (!m) return;
    fristen.filter(f => f.datum === m[3] + '-' + m[2] + '-' + m[1] && /anwend/i.test(f.tun || ''))
      .forEach(f => klagen.push(f.id + ': docs/RISIKEN.md sagt „Angewandt am“, die Karte verlangt noch „' + f.tun.slice(0, 80) + '…“'));
  });
  return klagen;
}
function r5() {
  const a = QUELLE.indexOf('var GS_FRISTEN = ['), e = QUELLE.indexOf('\n];', a);
  const fristen = new Function('return ' + QUELLE.slice(a + 'var GS_FRISTEN = '.length, e + 2))();
  const doc = fs.readFileSync(path.join(WURZEL, 'docs', 'RISIKEN.md'), 'utf8');
  const zeile = '| X | **31.12.2026** | g | w | **Angewandt am 23.12.2026:** x |';
  if (!altAuftraege(zeile, [{ id: 'probe', datum: '2026-12-31', tun: 'Vorher die Migration anwenden.' }]).length ||
      altAuftraege(zeile, [{ id: 'probe', datum: '2026-12-31', tun: 'Angewandt am 23.12.2026.' }]).length) {
    return { ok: false, warum: 'die Regel selbst taugt nicht (schlechter Fall nicht erkannt oder guter gemeldet)' };
  }
  const klagen = altAuftraege(doc, fristen);
  if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
  return { ok: true, info: 'kein Eintrag verlangt ein „anwenden“, das das Inventar als erledigt führt' };
}

const FAELLE = [
  { name: 'R1 · Kein „dieses Jahr" in einem Text, der jedes Jahr wiederkehrt', lauf: r1 },
  { name: 'R1b · Wochenfakten: jeder Text einmal, und Woche und genannter Monat passen zusammen', lauf: r1b },
  { name: 'R2 · Jede Listen-Abfrage ohne limit= ist eingeordnet — Katalog, Einzelzeile oder wächst-mit-der-Person', lauf: r2 },
  { name: 'R3 · Was docs/RISIKEN.md als Zahl nennt, steht so auch im Quelltext', lauf: r3 },
  { name: 'R4 · Jede Frist steht nicht nur in der Liste, sondern auf dem Bildschirm — mit Zustand und Grund', lauf: r4 },
  { name: 'R4b · Die Karte spricht Klartext (Technik nur eingeklappt) und ist hell wie dunkel lesbar', lauf: r4b },
  { name: 'R5 · Die Karte verlangt nichts, was docs/RISIKEN.md als angewandt führt', lauf: r5 },
];

(async () => {
console.log('\n=== risiko_check — was geht SPAETER schief?');
let kaputt = 0;
for (const f of FAELLE) {
  let r;
  try { r = await f.lauf(); } catch (e) { r = { ok: false, warum: 'Ausnahme: ' + e.message }; }
  if (r && r.ok) console.log('  ok   ' + f.name + (r.info ? '   [' + r.info + ']' : ''));
  else { kaputt++; console.log('  !!   ' + f.name + '\n         → ' + ((r && r.warum) || 'unbekannt')); }
}
console.log('  ---');
console.log('  Faelle geprueft: ' + FAELLE.length + ' · davon kaputt: ' + kaputt);
console.log('  Grenze: hier wird AUSGEZAEHLT. Ein Dienst, der abgeschaltet wird, eine Richtlinie,');
console.log('  die sich aendert, ein Schluessel, der ablaeuft — das steht in docs/RISIKEN.md mit');
console.log('  Datum und OHNE Pruefstand. Was man nicht messen kann, sagt man gesondert.');
process.exitCode = kaputt ? 1 : 0;
})();
