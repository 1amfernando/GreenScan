#!/usr/bin/env node
// datum_check.js — stimmt der TAG, wenn es in der Schweiz nach Mitternacht ist?
//
//   node scripts/datum_check.js
//
// Anlass (v33.72): alle anderen Pruefstaende laufen in der Zeitzone der
// Maschine — hier und auf dem GitHub-Runner ist das UTC. Die Nutzer sitzen in
// der Schweiz (UTC+1 / UTC+2). `new Date().toISOString().slice(0, 10)` ist der
// UTC-Tag: zwischen 00:00 und 02:00 Ortszeit ist das GESTERN. In UTC sind
// „lokaler Tag" und „UTC-Tag" dasselbe — ein Fehler dieser Klasse ist dort
// vorher wie nachher gruen. Zweimal wurde sie einzeln gefunden (Backup-Tag
// v33.26, Quiz-Countdown v33.27); gesucht hat sie nie jemand.
//
// Gemessen am 11.11.2026 (Audit „Datum", jeder Fund gegengeprueft):
//   - Das EXIF-Aufnahmedatum stand IMMER einen Tag zu frueh auf der Scan-Karte
//     und im Auftrag an die KI (lokale Mitternacht → UTC-Tag).
//   - Die Vorgabe im Pflanz- und im Ernteformular war nachts der Vortag.
//   - Die Tagebuch-Serie zaehlte UTC-Tage, der Ernte-Tracker las das Jahr aus
//     dem UTC-Stempel und den Monat aus der Ortszeit.
//   - Eine Ernte mit reinem Datum trug im Kalender eine Uhrzeit, die niemand
//     eingegeben hat (14:00 im Sommer, 13:00 im Winter).
//   - Der Giess-Banner im Garten ist NIE erschienen: ISO-Zeichenkette + Zahl.
//
// Die Uhr wird GESTELLT: 15.07.2026 23:30 UTC = 16.07.2026 01:30 in Zuerich.
// Jeder Fall nennt den Wert, der im Fehlerfall anders waere.
//
// Grenze: geprueft sind die Stellen, die hier stehen, plus ein Deckel auf die
// Zahl der UTC-Tagesschnitte im Quelltext (T0). Ein Deckel ist kein Beweis —
// er zwingt nur, bei jeder NEUEN Stelle zu entscheiden: bewusst UTC (dann die
// Zahl erhoehen und begruenden) oder lokal (`_gsDayKey()` / `_gsKalTag(d)`).
// Die Faelligkeit ueber die Zeitumstellung (29.03. / 25.10.) prueft T12 — in der
// App; die Sicht v_plant_tasks_due auf dem Server rechnet noch 24-Stunden-Bloecke.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');
const WURZEL = path.resolve(__dirname, '..');
const UHR = new Date('2026-07-15T23:30:00Z');       // 16.07.2026 01:30 Ortszeit
const HEUTE_LOKAL = '2026-07-16', HEUTE_UTC = '2026-07-15';

// ── T0 · der Deckel ─────────────────────────────────────────────────────────
// Jeder `toISOString()`-Tagesschnitt im Quelltext der App (ohne Kommentare und
// ohne GS_RELEASES — der Changelog beschreibt die Sache und enthaelt sie
// deshalb woertlich, v33.49). Gezaehlt am 11.11.2026: 40 vor den Reparaturen,
// 32 danach. Eingeordnet hat sie der Audit „Datum" (jede Stelle mit ihrer
// umschliessenden Funktion gelesen):
//   bewusst UTC (25): der Quiz-Tag und seine Nachbarn (dqDayKey, dqTagDavor,
//     dqSerie … — der Server rotiert mit current_date), Dateinamen von
//     Exporten (Backup, GPX, Plan, CSV), Tages-Riegel, die der Server gegen
//     `sent_at::date` haelt, und der Rueckfall hinter `typeof _gsDayKey`.
//   offen (damals 7): gsSnoozePlantReminder (ohne Aufrufer), zwei unklare; das
//     Wetter-Tagesprotokoll rechnet seit 23.12.2026 den Tag seiner Werte (T13).
// Die Zahl darf SINKEN. Steigt sie, ist eine neue Stelle dazugekommen.
// Lina 17 (Gegenprüfung, 25.11.2026): 31 — der Tages-Riegel von `gsNotif.showKategorie` (eine lokale Meldung je
// Kategorie und Tag) rechnet jetzt den Tag der Person (T8). Er hiess „wie der Server (alreadySentToday)", liegt aber
// nur auf dem Geraet und wird nie gegen den Server gehalten (die lokale Meldung und der Push des Servers kennen
// einander nicht, brett:2026-11-25-e9a4).
const UTC_TAG_DECKEL = 29;   // 23.12.2026: minus zwei, das Wetter-Tagesprotokoll (T13)

function ohneKommentareUndChangelog(q) {
  const a = q.indexOf('window.GS_RELEASES = [');
  if (a >= 0) { const e = q.indexOf('\n];', a); if (e > a) q = q.slice(0, a) + q.slice(e); }
  return q.replace(/^[ \t]*\/\/.*$/gm, '').replace(/^[ \t]*\*.*$/gm, '');
}
function t0() {
  const q = ohneKommentareUndChangelog(fs.readFileSync(path.join(WURZEL, 'index.html'), 'utf8'));
  const z = q.split('\n');
  const treffer = [];
  z.forEach((l, i) => { const m = l.match(/toISOString\(\)\s*\.\s*(?:slice\(\s*0\s*,\s*10\s*\)|split\(\s*['"]T['"]\s*\)\s*\[\s*0\s*\]|substr\(\s*0\s*,\s*10\s*\))/g); if (m) for (let k = 0; k < m.length; k++) treffer.push(i + 1); });
  if (treffer.length < 5) return { ok: false, warum: 'nur ' + treffer.length + ' Tagesschnitte gefunden — der Fall misst offenbar etwas anderes' };
  if (treffer.length > UTC_TAG_DECKEL) return { ok: false, warum: treffer.length + ' UTC-Tagesschnitte, Deckel ' + UTC_TAG_DECKEL + ' — eine neue Stelle rechnet den Tag in UTC. Lokal gemeint? Dann _gsDayKey() / _gsKalTag(d). Bewusst UTC? Dann den Deckel mit Begruendung erhoehen.' };
  return { ok: true, info: treffer.length + ' UTC-Tagesschnitte im Quelltext (Deckel ' + UTC_TAG_DECKEL + ') — keiner dazugekommen' };
}

const SEITE = [
  {
    name: 'T1 · Die Vorgabe in einem Datumsfeld ist HEUTE — auch um 01:30 nachts: Pflanzung und Ernte tragen den 16.07., nicht den 15.',
    lauf: async () => {
      const r = { lokal: _gsDayKey(), utc: new Date().toISOString().slice(0, 10) };
      try { openAddPlanting(); } catch (e) { r.fehlerP = e.message; }
      await new Promise(res => setTimeout(res, 250));
      const pd = document.getElementById('plant-date'); r.pflanzung = pd ? pd.value : null;
      try { document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id)); } catch (_) {}
      try { openHarvestAddModal((myPlants[0] || {}).id); } catch (e) { r.fehlerE = e.message; }
      await new Promise(res => setTimeout(res, 250));
      const hd = document.getElementById('harvest-date'); r.ernte = hd ? hd.value : null;
      try { document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id)); } catch (_) {}
      return r;
    },
    urteil: (r) => {
      if (r.lokal !== HEUTE_LOKAL || r.utc !== HEUTE_UTC) return { ok: false, warum: 'die gestellte Uhr steht nicht: lokal ' + r.lokal + ', UTC ' + r.utc + ' — der Fall misst nichts' };
      if (r.pflanzung == null || r.ernte == null) return { ok: false, warum: 'ein Feld fehlt (plant-date: ' + r.pflanzung + ', harvest-date: ' + r.ernte + (r.fehlerP ? ' · ' + r.fehlerP : '') + (r.fehlerE ? ' · ' + r.fehlerE : '') + ')' };
      if (r.pflanzung !== HEUTE_LOKAL || r.ernte !== HEUTE_LOKAL) return { ok: false, warum: 'Pflanzung: ' + r.pflanzung + ' · Ernte: ' + r.ernte + ' — es ist der ' + HEUTE_LOKAL };
      return { ok: true, info: 'um 01:30 Ortszeit: Pflanzung ' + r.pflanzung + ' · Ernte ' + r.ernte + ' (der UTC-Tag waere ' + HEUTE_UTC + ')' };
    },
  },
  {
    name: 'T2 · Das Aufnahmedatum aus dem Foto ist der Tag, der im Foto steht — EXIF 15.07. ergibt „2026-07-15", nicht den Vortag',
    lauf: async () => {
      const alt = window._gsScanExif;
      try {
        window._gsScanExif = { datum: new Date(2026, 6, 15) };          // so baut gsExifVonDatei es: lokale Mitternacht
        const c1 = gsBuildScanContext();
        window._gsScanExif = { datum: new Date(2026, 0, 1) };           // Neujahr: Monat UND Jahr daneben
        const c2 = gsBuildScanContext();
        return { a1: c1 && c1.aufnahme, a2: c2 && c2.aufnahme, ausFoto: !!(c1 && c1.ausFoto) };
      } finally { window._gsScanExif = alt; }
    },
    urteil: (r) => {
      if (!r.ausFoto) return { ok: false, warum: 'der Kontext nimmt das Foto-Datum nicht an — der Fall misst nichts' };
      if (r.a1 !== '2026-07-15' || r.a2 !== '2026-01-01') return { ok: false, warum: 'EXIF 15.07.2026 → „' + r.a1 + '" · EXIF 01.01.2026 → „' + r.a2 + '"' };
      return { ok: true, info: 'EXIF 15.07.2026 → ' + r.a1 + ' · EXIF 01.01.2026 → ' + r.a2 };
    },
  },
  {
    name: 'T3 · Die Tagebuch-Serie zaehlt Tage, wie die Person sie erlebt: gestern Abend und heute nach Mitternacht sind ZWEI Tage — zwei Eintraege am selben Abend bleiben einer',
    lauf: async () => {
      const alt = localStorage.getItem('gs_gartentagebuch'), mp0 = JSON.stringify(myPlants);
      const lies = () => { const mc = document.getElementById('modal-content'); const m = mc ? mc.textContent.match(/🔥\s*(\d+)\s*Tage/) : null; return m ? +m[1] : 0; };
      const stell = (liste) => { localStorage.setItem('gs_gartentagebuch', JSON.stringify(liste)); try { window._gsTagebuch = null; } catch (_) {} try { if (typeof gsTagebuchLoad === 'function') gsTagebuchLoad(true); } catch (_) {} };
      try {
        myPlants = myPlants.map(p => Object.assign({}, p, { diary: [] }));     // sonst zaehlen die Abhak-Eintraege der Beispielpflanzen mit
        // 15.07. 20:00 Ortszeit und 16.07. 00:10 Ortszeit — im UTC-Stempel beide „2026-07-15".
        stell([{ id: 'a', ts: '2026-07-15T18:00:00.000Z', text: 'Abend', cat: 'note' }, { id: 'b', ts: '2026-07-15T22:10:00.000Z', text: 'nach Mitternacht', cat: 'note' }]);
        openGartenTagebuch(); await new Promise(res => setTimeout(res, 300));
        const zwei = lies();
        // Gegenrichtung: 15.07. 20:00 und 15.07. 23:00 Ortszeit — EIN Tag, und heute (16.) nichts.
        stell([{ id: 'c', ts: '2026-07-15T18:00:00.000Z', text: 'Abend', cat: 'note' }, { id: 'd', ts: '2026-07-15T21:00:00.000Z', text: 'spaeter Abend', cat: 'note' }]);
        openGartenTagebuch(); await new Promise(res => setTimeout(res, 300));
        const einer = lies();
        return { zwei, einer, da: !!document.getElementById('modal-content') };
      } finally {
        try { myPlants = JSON.parse(mp0); } catch (_) {}
        if (alt == null) localStorage.removeItem('gs_gartentagebuch'); else localStorage.setItem('gs_gartentagebuch', alt);
        try { if (typeof gsTagebuchLoad === 'function') gsTagebuchLoad(true); } catch (_) {}
        try { document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id)); } catch (_) {}
      }
    },
    urteil: (r) => {
      if (!r.da) return { ok: false, warum: 'kein #modal-content' };
      if (r.zwei !== 2) return { ok: false, warum: 'Eintraege am 15.07. abends und am 16.07. nach Mitternacht → Serie ' + (r.zwei || 'keine') + ' statt 2' };
      if (r.einer > 1) return { ok: false, warum: 'zwei Eintraege am SELBEN Abend → Serie ' + r.einer + ' — das ist ein Tag' };
      return { ok: true, info: 'gestern Abend + heute 00:10 → 🔥 2 Tage · zweimal am selben Abend → keine Serie' };
    },
  },
  {
    name: 'T4 · Der Ernte-Tracker ordnet nach dem Tag der Person: eine Ernte an Silvester um 00:30 (Ortszeit 1. Januar) steht im NEUEN Jahr, mit dem Datum 01.01.',
    lauf: async () => {
      const alt = localStorage.getItem('gs_ernte_log'), j0 = localStorage.getItem('gs_ernte_year'), v0 = localStorage.getItem('gs_ernte_view');
      const text = () => { const mc = document.getElementById('modal-content'); return mc ? mc.textContent.replace(/\s+/g, ' ') : ''; };
      try {
        localStorage.setItem('gs_ernte_log', JSON.stringify([{ id: 'e-sil', pflanze: 'Federkohl Prüfstand', emoji: '🥬', menge: 0.8, unit: 'kg', ts: '2026-12-31T23:30:00.000Z' }]));
        window._gsErnteLog = null;
        localStorage.setItem('gs_ernte_view', 'all');          // die Ansicht „Alle" nennt jedes Datum
        localStorage.setItem('gs_ernte_year', '2027');
        openErnteTracking(); await new Promise(res => setTimeout(res, 300));
        const neu = text();
        localStorage.setItem('gs_ernte_year', '2026'); window._gsErnteLog = null;
        openErnteTracking(); await new Promise(res => setTimeout(res, 300));
        const altJahr = text();
        return { in2027: /Federkohl Prüfstand/.test(neu), datum2027: /2027-01-01/.test(neu), datumAlt: /2026-12-31/.test(neu) || /2026-12-31/.test(altJahr), in2026: /Federkohl Prüfstand/.test(altJahr) };
      } finally {
        if (alt == null) localStorage.removeItem('gs_ernte_log'); else localStorage.setItem('gs_ernte_log', alt);
        if (j0 == null) localStorage.removeItem('gs_ernte_year'); else localStorage.setItem('gs_ernte_year', j0);
        if (v0 == null) localStorage.removeItem('gs_ernte_view'); else localStorage.setItem('gs_ernte_view', v0);
        window._gsErnteLog = null;
        try { document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id)); } catch (_) {}
      }
    },
    urteil: (r) => {
      if (!r.in2027) return { ok: false, warum: 'die Ernte vom 01.01.2027 00:30 (Ortszeit) steht NICHT im Jahr 2027' + (r.in2026 ? ' — sie steht in 2026' : '') };
      if (r.in2026) return { ok: false, warum: 'die Ernte steht AUCH in 2026 — ein Eintrag, zwei Jahre' };
      if (r.datumAlt || !r.datum2027) return { ok: false, warum: 'die Liste nennt nicht den 01.01.2027 (sondern den UTC-Tag 31.12.2026)' };
      return { ok: true, info: 'Ernte um 00:30 am 1. Januar → Jahr 2027, Datum 2027-01-01, nicht in 2026' };
    },
  },
  {
    name: 'T5 · Eine Ernte mit reinem Datum hat im Kalender KEINE Uhrzeit — eine mit echter Zeit behaelt sie',
    lauf: async () => {
      const alt = localStorage.getItem('gs_ernte_log'), altF = localStorage.getItem('gs_kal_filter');
      try {
        localStorage.setItem('gs_ernte_log', JSON.stringify([
          { id: 'e-tag', pflanze: 'Zucchini', menge: 1, unit: 'kg', ts: '2026-07-14T12:00:00.000Z' },      // so legt gsHarvestSubmit ein reines Datum ab
          { id: 'e-zeit', pflanze: 'Tomate', menge: 2, unit: 'kg', ts: '2026-07-14T07:41:13.512Z' },     // eine echte Zeit: 09:41 Ortszeit
        ]));
        window._gsErnteLog = null;
        localStorage.setItem('gs_kal_filter', JSON.stringify({ aus: [], garten: null }));
        const ev = gsKalenderEreignisse('2026-07-10', '2026-07-16').filter(e => e.art === 'ernte' && e.quelle === 'hand');
        const z = (t) => { const e = ev.find(x => new RegExp(t).test(x.titel || '')); return e ? { zeit: e.zeit, da: true } : { da: false }; };
        return { n: ev.length, tag: z('Zucchini'), zeit: z('Tomate'), helfer: typeof _gsNurDatum === 'function' };
      } finally {
        if (alt == null) localStorage.removeItem('gs_ernte_log'); else localStorage.setItem('gs_ernte_log', alt);
        if (altF == null) localStorage.removeItem('gs_kal_filter'); else localStorage.setItem('gs_kal_filter', altF);
        window._gsErnteLog = null;
      }
    },
    urteil: (r) => {
      if (r.n !== 2 || !r.tag.da || !r.zeit.da) return { ok: false, warum: r.n + ' Ernte-Ereignisse statt 2 — der Fall stellt seinen Zustand nicht her' };
      if (r.tag.zeit) return { ok: false, warum: 'die Ernte mit reinem Datum traegt die Uhrzeit „' + r.tag.zeit + '" — die hat niemand eingegeben' };
      if (r.zeit.zeit !== '09:41') return { ok: false, warum: 'die Ernte mit echter Zeit zeigt „' + r.zeit.zeit + '" statt 09:41 — dann verschluckt die Regel jede Zeit' };
      return { ok: true, info: 'reines Datum → keine Uhrzeit · echte Zeit → 09:41' };
    },
  },
  {
    name: 'T7 · Die Kalenderwoche ist die ISO-Woche: am Mittwoch, 11.11.2026 ist KW 46 — auf der Startseite UND im Planer-Kalender, am 1. Januar 2027 noch KW 53, und Montag 00:30 schon die neue Woche',
    lauf: async () => {
      // v33.72 (Audit datum-5). Gemessen wird das VERHALTEN — gsGetKW() und die
      // im Planer hervorgehobene Woche — gegen eine eigene ISO-Rechnung (Ordinaltag
      // und Wochentag, nicht der Donnerstags-Trick der App). Die Uhr wird fuer
      // jeden Probetag in der Seite gestellt und danach zurueckgegeben.
      const Echt = Date;
      const stell = (j, m, t, h, mi) => { const ms = new Echt(j, m - 1, t, h, mi || 0, 0).getTime(); window.Date = class extends Echt { constructor(...a) { if (a.length) super(...a); else super(ms); } static now() { return ms; } }; };
      const iso = (j, m, t) => {
        const d = new Echt(Echt.UTC(j, m - 1, t)), wt = d.getUTCDay() || 7;
        const ord = Math.round((d - new Echt(Echt.UTC(j, 0, 1))) / 864e5) + 1;
        let w = Math.floor((ord - wt + 10) / 7);
        const wochen = (y) => { const p = (z) => (z + Math.floor(z / 4) - Math.floor(z / 100) + Math.floor(z / 400)) % 7; return (p(y) === 4 || p(y - 1) === 3) ? 53 : 52; };
        if (w < 1) w = wochen(j - 1); else if (w > wochen(j)) w = 1;
        return w;
      };
      // v33.72 (Gegenlesen): die nächtliche Probe lag nur auf einem MITTWOCH — dort ist
      // der UTC-Tag (Dienstag) in derselben Woche, eine Rechnung auf dem UTC-Tag fiele
      // nicht auf. Erst ein MONTAG nach Mitternacht trennt die beiden: Mo 16.11.2026
      // 00:30 in Zuerich ist KW 47, der UTC-Tag (So 15.11., 23:30) KW 46.
      const tage = [[2026, 11, 9, 8, 'Mo 09.11.2026'], [2026, 11, 11, 0, 'Mi 11.11.2026 00:30', 30], [2026, 11, 12, 8, 'Do 12.11.2026'], [2026, 3, 29, 12, 'So 29.03.2026 (Zeitumstellung)'], [2026, 12, 31, 8, 'Do 31.12.2026'], [2027, 1, 1, 8, 'Fr 01.01.2027'], [2027, 1, 4, 8, 'Mo 04.01.2027'], [2027, 1, 8, 8, 'Fr 08.01.2027'], [2026, 11, 16, 0, 'Mo 16.11.2026 00:30', 30]];
      const out = [];
      try {
        for (const [j, m, t, h, name, mi] of tage) {
          stell(j, m, t, h, mi);
          const soll = iso(j, m, t);
          const kw = gsGetKW();
          const html = gsBuildPlanCalendar({ weekly_calendar: [soll - 1, soll, soll + 1].filter(w => w >= 1).map(w => ({ week_nr: w, actions: ['Probe ' + w] })) });
          const d = document.createElement('div'); d.innerHTML = html;
          const hervor = [...d.querySelectorAll('div')].filter(x => /background:\s*#1b5e20/i.test(x.getAttribute('style') || '')).map(x => parseInt((x.textContent || '').replace(/\D+/g, ' ').trim().split(' ')[0], 10));
          out.push({ name, soll, kw, planer: hervor });
        }
        // KW 53 hat keine eigenen Fakten (die Liste kennt 1–52). Beide Anzeigen der
        // Startseite muessen dann dieselbe Nachbarwoche nehmen — die davor.
        stell(2026, 12, 31, 8);
        const liste = (typeof WEEKLY_SEASONAL_FACTS !== 'undefined') ? WEEKLY_SEASONAL_FACTS : [];
        var k53 = { hat53: liste.some(f => f.kw === 53), n52: liste.filter(f => f.kw === 52).length };
        const dt = document.getElementById('daily-title'), ft = document.getElementById('fact-text');
        const altT = dt ? dt.textContent : null;
        try { window._dynF = null; gsInitWeekFacts(); } catch (e) { k53.fehlerKarte = e.message; }
        // Titel kommen in mehreren Wochen vor (Nachbarwochen teilen Texte) — gefragt
        // wird deshalb die ZUGEHOERIGKEIT: steht die Karte unter den Eintraegen der KW 52?
        const in52 = (html) => liste.some(x => x.kw === 52 && html.indexOf(x.title) >= 0 && html.indexOf(x.text) >= 0);
        k53.karten = (window._dynF || []).length;
        k53.kartenIn52 = (window._dynF || []).filter(in52).length;
        try { if (typeof initHomeBoard === 'function') initHomeBoard(); } catch (e) { k53.fehlerTag = e.message; }
        await new Promise(res => setTimeout(res, 50));
        const titelTag = dt ? dt.textContent.trim() : '';
        k53.tagTitel = titelTag.slice(0, 60);
        k53.tagIn52 = !!titelTag && liste.some(x => x.kw === 52 && titelTag.indexOf(x.title) >= 0);
        k53.tagIn1 = !!titelTag && liste.some(x => x.kw === 1 && titelTag.indexOf(x.title) >= 0);
        k53.altTitel = altT;
      } finally { window.Date = Echt; }
      return { out, k53, uhrZurueck: new Date().getFullYear() === 2026 && new Date().getMonth() === 6 };
    },
    urteil: (r) => {
      if (!r.uhrZurueck) return { ok: false, warum: 'die gestellte Uhr wurde nicht zurueckgegeben — die Faelle danach messen einen anderen Tag' };
      if (r.out.length !== 9 || r.out[0].soll !== 46 || r.out[4].soll !== 53 || r.out[5].soll !== 53 || r.out[6].soll !== 1 || r.out[8].soll !== 47) return { ok: false, warum: 'der eigene Massstab stimmt nicht: ' + r.out.map(x => x.name + '→' + x.soll).join(', ') };
      const f = [];
      r.out.forEach((x) => {
        if (x.kw !== x.soll) f.push(x.name + ': gsGetKW() sagt KW ' + x.kw + ', es ist KW ' + x.soll);
        if (x.planer.length !== 1 || x.planer[0] !== x.soll) f.push(x.name + ': der Planer hebt KW ' + (x.planer.join('+') || 'keine') + ' hervor, es ist KW ' + x.soll);
      });
      const k = r.k53 || {};
      if (k.hat53 || !(k.n52 > 0)) return { ok: false, warum: 'die Faktenliste hat inzwischen eine KW 53 (oder keine KW 52) — der Rueckfall-Teil des Falls misst nichts mehr: ' + JSON.stringify(k).slice(0, 200) };
      if (!k.karten || k.kartenIn52 !== k.karten) f.push('31.12.2026 (KW 53): von ' + k.karten + ' Fakten-Karten stammen ' + k.kartenIn52 + ' aus der KW 52');
      if (!k.tagIn52) f.push('31.12.2026 (KW 53): die Tages-Info zeigt „' + k.tagTitel + '" — kein Text der KW 52' + (k.tagIn1 ? ' (sondern einer der KW 1: ein Januar-Text im Dezember)' : ''));
      if (f.length) return { ok: false, warum: f.slice(0, 6).join(' · ') + (f.length > 6 ? ' · … (' + f.length + ')' : '') };
      return { ok: true, info: r.out.map(x => x.name.replace(/ \(.*\)/, '') + ' → KW ' + x.kw).join(' · ') + ' · KW 53: Karte und Tages-Info nehmen beide die KW 52 („' + k.tagTitel.slice(0, 30) + '")' };
    },
  },
  {
    name: 'T6 · Der Giess-Banner im Garten beantwortet dieselbe Frage wie „Heute zu tun": er erscheint, nennt genau die heute faelligen Pflanzen — und bleibt weg, wenn nichts faellig ist',
    lauf: async () => {
      const mp0 = JSON.stringify(myPlants), pl0 = JSON.stringify(plantings);
      const banner = document.getElementById('garden-water-banner');
      if (!banner) return { fehlt: true };
      const iso = (tage) => new Date(Date.now() - tage * 864e5).toISOString();
      try {
        plantings = [];
        myPlants = [
          { id: 'w1', name: 'Durstig <b>', tasks: { water: { active: true, intervalDays: 2, lastDone: iso(5) } } },     // seit 3 Tagen faellig, ISO-Zeichenkette
          { id: 'w2', name: 'Heute dran', tasks: { water: { active: true, intervalDays: 3, lastDone: iso(3) } } },
          { id: 'w3', name: 'Versorgt', tasks: { water: { active: true, intervalDays: 7, lastDone: iso(1) } } },
        ];
        gsCheckWaterNeeded();
        const soll = gsGetDueTasks().filter(e => e.key === 'water' && e.days <= 0).length;
        const r = { soll, sichtbar: banner.style.display !== 'none', text: banner.textContent.replace(/\s+/g, ' '), fremd: banner.querySelectorAll('b').length };
        myPlants = [{ id: 'w3', name: 'Versorgt', tasks: { water: { active: true, intervalDays: 7, lastDone: iso(1) } } }];
        gsCheckWaterNeeded();
        r.leerSichtbar = banner.style.display !== 'none';
        return r;
      } finally { try { myPlants = JSON.parse(mp0); plantings = JSON.parse(pl0); } catch (_) {} banner.style.display = 'none'; }
    },
    urteil: (r) => {
      if (r.fehlt) return { ok: false, warum: '#garden-water-banner fehlt' };
      if (r.soll !== 2) return { ok: false, warum: 'gsGetDueTasks nennt ' + r.soll + ' faellige Giess-Aufgaben statt 2 — der Fall stellt seinen Zustand nicht her' };
      if (!r.sichtbar) return { ok: false, warum: 'zwei Pflanzen sind heute faellig, und der Banner erscheint NICHT' };
      if (!/^\D*2 Pflanzen/.test(r.text.trim()) && !/2 Pflanzen giessen/.test(r.text)) return { ok: false, warum: 'der Banner nennt nicht 2: „' + r.text.slice(0, 80) + '"' };
      if (/Versorgt/.test(r.text)) return { ok: false, warum: 'der Banner nennt eine Pflanze, die nicht faellig ist' };
      if (r.fremd) return { ok: false, warum: 'ein Pflanzenname wurde zu einem Element (<b>)' };
      if (r.leerSichtbar) return { ok: false, warum: 'nichts faellig, und der Banner steht trotzdem da' };
      return { ok: true, info: '2 faellig → „' + r.text.slice(0, 44).trim() + '…" · nichts faellig → kein Banner · Name als Text' };
    },
  },
  {
    // Lina 17 (Gegenprüfung): „eine Meldung je Kategorie und Tag" (gsNotif.showKategorie — Frost, Sensor-Alarm) merkte
    // sich den UTC-Tag. Um 01:30 Ortszeit ist das der Vortag: eine Meldung um 00:30 und eine um 08:30 desselben Tages
    // gingen beide hinaus. Die Stille-Zeit wird so gestellt, dass sie 01:30 nicht deckt (die Vorgabe 22–7 taete es).
    name: 'T8 · Eine Meldung je Kategorie und Tag zaehlt den Tag der Person: um 01:30 traegt die Marke den 16.07., nicht den 15. — und ein zweiter Versuch am selben Tag geht nicht hinaus',
    lauf: () => {
      const alt = { no: window.Notification, en: localStorage.getItem('gs_notif_enabled'), ps: localStorage.getItem('gs_push_settings'), kat: localStorage.getItem('gs_notif_kat'), log: localStorage.getItem('gs_notif_log') };
      const nots = [];
      try {
        window.Notification = class { constructor(t, o) { nots.push(t); } static get permission() { return 'granted'; } static requestPermission() { return Promise.resolve('granted'); } };
        localStorage.setItem('gs_notif_enabled', '1');
        localStorage.setItem('gs_push_settings', JSON.stringify({ quietStart: 22, quietEnd: 23 }));
        localStorage.removeItem('gs_notif_kat');
        const n = window.gsNotif || (typeof gsNotif !== 'undefined' ? gsNotif : null);
        if (!n || typeof n.showKategorie !== 'function') return { fehlt: true };
        const erst = n.showKategorie('pruef_tag', { title: 'Prüfung', body: 'T8' });
        const marke = (JSON.parse(localStorage.getItem('gs_notif_kat') || '{}') || {}).pruef_tag || null;
        const zweit = n.showKategorie('pruef_tag', { title: 'Prüfung', body: 'T8' });
        return { erst, zweit, grund: n.letzterGrund ? n.letzterGrund() : null, marke, nots: nots.length };
      } finally {
        window.Notification = alt.no;
        ['en', 'ps', 'kat', 'log'].forEach(k => { const key = { en: 'gs_notif_enabled', ps: 'gs_push_settings', kat: 'gs_notif_kat', log: 'gs_notif_log' }[k]; if (alt[k] == null) localStorage.removeItem(key); else localStorage.setItem(key, alt[k]); });
      }
    },
    urteil: (r) => {
      if (r.fehlt) return { ok: false, warum: 'gsNotif.showKategorie fehlt' };
      if (r.erst !== true || r.nots < 1) return { ok: false, warum: 'die erste Meldung ging nicht hinaus (' + JSON.stringify(r) + ') — der Fall stellt seinen Zustand nicht her' };
      if (r.marke !== HEUTE_LOKAL) return { ok: false, warum: 'die Tagesmarke ist „' + r.marke + '" statt „' + HEUTE_LOKAL + '" — ' + (r.marke === HEUTE_UTC ? 'der UTC-Tag' : 'ein anderer Tag') };
      if (r.zweit !== false || r.nots !== 1 || r.grund !== 'kategorie') return { ok: false, warum: 'ein zweiter Versuch am selben Tag: ' + JSON.stringify(r) };
      return { ok: true, info: 'Marke „' + r.marke + '" um 01:30 Ortszeit · zweiter Versuch: „' + r.grund + '"' };
    },
  },
  {
    name: 'T9 · Ein Muster im Pflegeverlauf (L2) zählt die Kalendertage der Person: 23:50 → 00:10 elf Tage später sind 11 Tage, 00:10 → 23:50 zehn Tage später sind 10 — auch über den Wechsel der Sommerzeit im März und im Oktober; und nach Mitternacht beginnt ein neuer Tag',
    lauf: () => {
      const alt = { mp: myPlants, pl: plantings, ga: gardens };
      try {
        if (typeof _gsPflegeMuster !== 'function') return { fehlt: true };
        const P = (id, key, iv, isos) => ({ id: id, name: id, location: 'Wohnzimmer', tasks: { [key]: { active: true, intervalDays: iv } },
          diary: isos.map(s => ({ ts: s, action: key, title: key, source: 'quick_done' })) });
        myPlants = [
          // 23:50 → 00:10 elf Kalendertage später: in Millisekunden 10 Tage und 20 Minuten
          P('m1', 'rotate', 7, ['2026-06-01T21:50:00Z', '2026-06-11T22:10:00Z', '2026-06-22T22:05:00Z', '2026-07-03T22:00:00Z']),
          // 00:10 → 23:50 zehn Kalendertage später: in Millisekunden 10 Tage und 23 h 40 min
          P('m2', 'rotate', 7, ['2026-05-31T22:10:00Z', '2026-06-11T21:50:00Z', '2026-06-21T21:55:00Z', '2026-07-01T21:59:00Z']),
          // über den 29.03. (eine Stunde fehlt): 08.03. 00:30 · 19.03. 00:20 · 30.03. 00:10 · 10.04. 00:05 Ortszeit
          P('m3', 'rotate', 7, ['2026-03-07T23:30:00Z', '2026-03-18T23:20:00Z', '2026-03-29T22:10:00Z', '2026-04-09T22:05:00Z']),
          // über den 25.10. (eine Stunde mehr): 10.10., 20.10., 30.10. und 09.11., je 12:00 Ortszeit
          P('m4', 'rotate', 7, ['2026-10-10T10:00:00Z', '2026-10-20T10:00:00Z', '2026-10-30T11:00:00Z', '2026-11-09T11:00:00Z']),
          // nach Mitternacht: 13., 14. und 15.07. je 23:30, dann heute (16.07.) 00:30 Ortszeit — vier Tage, in UTC nur drei
          P('m5', 'mist', 1, ['2026-07-13T21:30:00Z', '2026-07-14T21:30:00Z', '2026-07-15T21:30:00Z', '2026-07-15T22:30:00Z']),
        ];
        plantings = []; gardens = [];
        const m = _gsPflegeMuster(), aus = {};
        ['muster', 'ohne', 'nicht'].forEach(l => m[l].forEach(e => { aus[e.id] = l + ' [' + (e.abstaende || []).join(',') + ']' + (e.grund ? ' ' + e.grund : ''); }));
        return { aus: aus };
      } finally { myPlants = alt.mp; plantings = alt.pl; gardens = alt.ga; }
    },
    urteil: (r) => {
      if (r.fehlt) return { ok: false, warum: '_gsPflegeMuster fehlt' };
      const soll = { m1: 'muster [11,11,11]', m2: 'ohne [10,10,10]', m3: 'muster [11,11,11]', m4: 'ohne [10,10,10]', m5: 'ohne [1,1,1]' };
      const falsch = Object.keys(soll).filter(k => r.aus[k] !== soll[k]);
      if (falsch.length) return { ok: false, warum: falsch.map(k => k + ': ' + r.aus[k] + ' statt ' + soll[k]).join(' · ') };
      return { ok: true, info: 'Mitternacht 11 und 10 · Sommerzeit März 11 · Oktober 10 · nach Mitternacht ein neuer Tag (vier Tage, in UTC drei)' };
    },
  },
  {
    name: 'T10 · „Mir fällt auf" (L3) zitiert eine Notiz mit dem Tag der Person: notiert um 00:45 Ortszeit am 16.07. heisst „am 16.07." — in UTC wäre es der 15.07.',
    lauf: () => {
      const schl = ['gs_gartentagebuch', 'gs_garden_diary_cache', 'gs_weather_cache', 'gs_lina_einblick'];
      const alt = { mp: myPlants, pl: plantings, ga: gardens, ls: schl.map(k => localStorage.getItem(k)) };
      try {
        if (typeof _gsLinaAuffaellig !== 'function') return { fehlt: true };
        localStorage.setItem('gs_gartentagebuch', '[]');
        ['gs_garden_diary_cache', 'gs_weather_cache', 'gs_lina_einblick'].forEach(k => localStorage.removeItem(k));
        myPlants = [{ id: 't10r', name: 'Rose', location: 'Garten', tasks: {}, diary: [{ ts: '2026-07-15T22:45:00Z', action: 'pest', title: 'Blattläuse' }] }];
        plantings = []; gardens = [];
        return { punkte: _gsLinaAuffaellig().map(x => x.art + ': ' + x.satz) };
      } finally {
        myPlants = alt.mp; plantings = alt.pl; gardens = alt.ga;
        schl.forEach((k, i) => { if (alt.ls[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, alt.ls[i]); });
      }
    },
    urteil: (r) => {
      if (r.fehlt) return { ok: false, warum: '_gsLinaAuffaellig fehlt' };
      const soll = 'schaedling: Rose: Schädling notiert am 16.07. — „Blattläuse".';
      if (r.punkte.length !== 1 || r.punkte[0] !== soll) return { ok: false, warum: JSON.stringify(r.punkte) + ' statt [' + soll + ']' };
      return { ok: true, info: 'notiert 00:45 Ortszeit → „am 16.07." (in UTC der 15.07.)' };
    },
  },
  {
    name: 'T11 · Der Tag des Jahres ist ein KALENDERTAG: um 00:30 (Sommer wie Winter) zeigen Fakt und Tagesinfo dasselbe wie am Mittag — und die Ersatzfrage wechselt mit dem Quiz-Tag (UTC), nicht vorher',
    // Bauernregel und Pilz des Tages (gsLoadTodaysWisdom, gsLoadTodaysMushroomSeason) rechnen noch selbst — brett:2026-11-11-000a.
    // 16.07.2026 = Tag 197 · 15.01.2026 = Tag 15 · 31.12.2028 (Schaltjahr) = Tag 366
    uhren: ['2026-07-15T22:30:00Z', '2026-07-15T23:30:00Z', '2026-07-16T10:00:00Z', '2026-01-14T23:30:00Z', '2026-01-15T11:00:00Z', '2028-12-31T11:00:00Z'],
    lauf: async () => {
      const alt = { dynF: window._dynF, dynFi: window._dynFi, sf: window.sbFetch, tq: window._gsTodayQuiz, wf: window._gsWochenFakten, rq: window.renderDailyQuizTeaser };
      const r = {};
      try {
        const reihe = Array.from({ length: 400 }, (_, i) => ({ i: i, title: 'T' + i, text: 'X' + i, body: 'X' + i }));
        window._dynF = reihe.map(x => 'F' + x.i); gsShowNextDynFact(); r.fakt = window._dynFi;
        window.sbFetch = async (pfad) => /quiz/.test(pfad) ? { data: [], error: null } : { data: reihe, error: null };
        window._gsWochenFakten = () => reihe;
        initHomeBoard(); r.info = +String((document.getElementById('daily-title') || {}).textContent).replace(/\D/g, '');
        window.renderDailyQuizTeaser = () => {};
        const lies = async () => { window._gsTodayQuiz = null; await gsLoadSupabaseDailyContent(); return GS_QUIZ_FALLBACK_POOL.indexOf(window._gsTodayQuiz); };
        r.quiz = await lies();
        window.sbFetch = async (pfad) => { if (/quiz/.test(pfad)) throw new Error('kein Netz'); return { data: [], error: null }; };
        r.quizFehler = await lies();
        r.n = GS_QUIZ_FALLBACK_POOL.length; r.quizTag = dqDayKey();
      } finally {
        window._dynF = alt.dynF; window._dynFi = alt.dynFi; window.sbFetch = alt.sf; window._gsTodayQuiz = alt.tq; window._gsWochenFakten = alt.wf; window.renderDailyQuizTeaser = alt.rq;
      }
      return r;
    },
    urteil: (rs) => {
      const tag = [197, 197, 197, 15, 15, 366], quizTag = [196, 196, 197, 14, 15, 366], f = [];
      rs.forEach((r, i) => {
        const ist = [r.fakt, r.info].join('/'), soll = tag[i] + '/' + tag[i];
        if (ist !== soll) f.push('Uhr ' + (i + 1) + ': Fakt/Tagesinfo ' + ist + ' statt ' + soll);
        const q = quizTag[i] % r.n;
        if (r.quiz !== q || r.quizFehler !== q) f.push('Uhr ' + (i + 1) + ' (Quiz-Tag ' + r.quizTag + '): Ersatzfrage ' + r.quiz + '/' + r.quizFehler + ' statt ' + q);
      });
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'sechs Uhren × zwei Anzeigen + zwei Quiz-Wege' };
    },
  },
  {
    name: 'T12 · Fällig und „Verschieben" rechnen KALENDERTAGE, auch über die Zeitumstellung (29.03. hat 23 Stunden, 25.10. hat 25)',
    uhren: ['2026-03-29T10:00:00Z', '2026-10-25T11:00:00Z', '2026-04-02T10:00:00Z', '2026-03-28T22:30:00Z', '2026-10-24T22:30:00Z', '2026-07-15T23:30:00Z'],
    lauf: () => {
      const l = (j, m, t, h, mi) => new Date(j, m - 1, t, h, mi).toISOString();
      const alt = { mp: myPlants, sp: window.savePlantsToStorage, sn: window.scheduleAllNotifications };
      try {
        window.savePlantsToStorage = () => {}; window.scheduleAllNotifications = () => {};
        const r = { tag: gsHeuteTag(),
          a: getDaysUntilDue(l(2026, 3, 28, 23, 30), 1), a2: getDaysUntilDue(l(2026, 3, 28, 12, 0), 1), b: getDaysUntilDue(l(2026, 10, 25, 0, 30), 1), b2: getDaysUntilDue(l(2026, 10, 24, 23, 30), 1),
          c: getDaysUntilDue(l(2026, 3, 26, 23, 30), 7) };
        myPlants = [{ id: 'dst', name: 'Umstellung', tasks: { water: { active: true, intervalDays: 1, lastDone: l(2026, 1, 1, 12, 0) } } }];
        const n = (d) => { gsSnoozeTask('dst', 'water', d); return [_gsKalTag(myPlants[0].tasks.water.snoozedUntil), _gsTaskDays(myPlants[0].tasks.water)].join(' in '); };
        r.v1 = n(1); r.v3 = n(3);
        return r;
      } finally { myPlants = alt.mp; window.savePlantsToStorage = alt.sp; window.scheduleAllNotifications = alt.sn; }
    },
    urteil: (rs) => {
      const f = [], pr = (w, ist, soll) => { if (ist !== soll) f.push(w + ': ' + ist + ' statt ' + soll); };
      pr('29.03., erledigt 28.03. 23:30, jeden Tag', rs[0].a, 0); pr('29.03., erledigt 28.03. 12:00', rs[0].a2, 0);
      pr('25.10., erledigt 25.10. 00:30, jeden Tag', rs[1].b, 1); pr('25.10., erledigt 24.10. 23:30', rs[1].b2, 0);
      pr('02.04., erledigt 26.03. 23:30, alle 7 Tage', rs[2].c, 0);
      [['2026-03-28', '2026-03-29', '2026-03-31'], ['2026-10-25', '2026-10-26', '2026-10-28'], ['2026-07-16', '2026-07-17', '2026-07-19']].forEach((s, i) => {
        const r = rs[i + 3];
        pr('Uhr', r.tag, s[0]); pr('am ' + s[0] + ' um 1 Tag verschoben', r.v1, s[1] + ' in 1'); pr('am ' + s[0] + ' um 3 Tage verschoben', r.v3, s[2] + ' in 3');
      });
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'fünf Fälligkeiten, sechs Verschiebungen (23:30 / 00:30 an den Umstellungen, dazu ein Sommertag)' };
    },
  },
  {
    name: 'T13 · Das Wetter-Tagesprotokoll trägt den Tag, dessen Werte es speichert: um 00:30 den neuen Tag — und je Tag genau eine Zeile',
    uhren: ['2026-07-15T22:30:00Z', '2026-07-16T10:00:00Z', '2026-12-31T23:30:00Z'],
    lauf: async () => {
      const alt = { f: window._gsFetch, sb: window.sbFetch, li: window.sbIsLoggedIn, get: gsStore.get, d: _gsWeatherData, l: _gsWeatherLoaded, c: localStorage.getItem('gs_weather_cache'), fm: window.gsFrostMelden, fw: window.gsCheckFrostWarning };
      const raus = [];
      const heute = gsHeuteTag(), tage = [0, 1, 2, 3, 4, 5, 6].map(i => _gsKalTagPlus(heute, i)), n = (v) => tage.map(() => v);   // so antwortet Open-Meteo: Tage in Europe/Zurich
      try {
        window.gsFrostMelden = () => {}; window.gsCheckFrostWarning = () => {};
        window.sbIsLoggedIn = () => true; gsStore.get = (k, d) => k === 'gs_sb_uid' ? '00000000-0000-0000-0000-00000000000a' : alt.get.call(gsStore, k, d);
        window.sbFetch = async (pfad, o) => { if (/weather_log_per_garden/.test(pfad)) raus.push(JSON.parse(o.body).date); return { data: [], error: null }; };
        window._gsFetch = async () => ({ ok: true, status: 200, json: async () => ({ current_weather: { temperature: 12, weathercode: 1, windspeed: 5 }, hourly: { time: [], temperature_2m: [] },
          daily: { time: tage, weathercode: n(1), temperature_2m_max: n(15), temperature_2m_min: n(5), precipitation_sum: n(0), precipitation_probability_max: n(10), windspeed_10m_max: n(10), sunrise: n(heute + 'T07:00'), sunset: n(heute + 'T17:00'), uv_index_max: n(2) } }) });
        Object.keys(localStorage).filter(k => k.indexOf('gs_weather_logged_') === 0).forEach(k => localStorage.removeItem(k));
        await loadGardenWeather(true); await loadGardenWeather(true);
        return { heute, raus, riegel: Object.keys(localStorage).filter(k => k.indexOf('gs_weather_logged_') === 0) };
      } finally {
        window._gsFetch = alt.f; window.sbFetch = alt.sb; window.sbIsLoggedIn = alt.li; gsStore.get = alt.get; _gsWeatherData = alt.d; _gsWeatherLoaded = alt.l; window.gsFrostMelden = alt.fm; window.gsCheckFrostWarning = alt.fw;
        if (alt.c == null) localStorage.removeItem('gs_weather_cache'); else localStorage.setItem('gs_weather_cache', alt.c);
      }
    },
    urteil: (rs) => {
      const soll = ['2026-07-16', '2026-07-16', '2027-01-01'], f = [];
      rs.forEach((r, i) => { if (r.heute !== soll[i] || r.raus.join() !== soll[i] || r.riegel.join() !== 'gs_weather_logged_' + soll[i]) f.push('soll ' + soll[i] + ', ist Zeile ' + JSON.stringify(r.raus) + ', Riegel ' + JSON.stringify(r.riegel)); });
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: soll.join(' · ') + ', je zwei Läufe → eine Zeile' };
    },
  },
  {
    name: 'T14 · Das Pflanzdatum wird gelesen, wie es dasteht: „10.05.2026" ist der 10. Mai, ein Datum mit Uhrzeit bleibt sein Tag, Unlesbares ist kein Datum — für die Frost-Saison UND den Kalender',
    lauf: () => {
      const alt = plantings, t = (d, a) => _gsPflanzTag({ date: d, added: a });
      const ist = [t('2026-05-10'), t('10.05.2026'), t('1.4.2026'), t('2026-05-10T08:00', '2026-07-01T10:00:00Z'), t('2026-05-10T22:30:00Z'), t(undefined, '2026-07-15T22:30:00.000Z'), t(undefined, Date.UTC(2026, 4, 10, 10)), t(undefined, String(Date.UTC(2026, 4, 10, 10))),
        t('31.02.2026'), t('2026-13-40'), t('05/10/2026'), t('Mai 2026'), t('', '2026-05-10'), t(null, null), t(undefined, true), t(undefined, '10.05.2026')];
      const r = { ist, saison: [_gsFrostSaison({ date: '10.05.2026' }, '2026-07-16'), _gsFrostSaison({ date: '10.08.2026' }, '2026-07-16'), _gsFrostSaison({ date: '10.05.2025' }, '2026-07-16')] };
      try {
        plantings = [{ id: 't14', name: 'Tomate', date: '10.05.2026' }];
        r.kal = gsKalenderEreignisse('2026-01-01', '2026-12-31').filter(e => e.id === 'gepflanzt:t14').map(e => e.datum);
      } finally { plantings = alt; }
      return r;
    },
    urteil: (r) => {
      const soll = ['2026-05-10', '2026-05-10', '2026-04-01', '2026-05-10', '2026-05-11', '2026-07-16', '2026-05-10', '2026-05-10', null, null, null, null, '2026-05-10', null, null, '2026-05-10'], f = [];
      soll.forEach((s, i) => { if (r.ist[i] !== s) f.push('Wert ' + (i + 1) + ': ' + r.ist[i] + ' statt ' + s); });
      if (JSON.stringify(r.saison) !== '[null,"spaeter","vorjahr"]') f.push('Frost-Saison ' + JSON.stringify(r.saison));
      if (r.kal.join() !== '2026-05-10') f.push('Kalender ' + JSON.stringify(r.kal));
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: soll.length + ' Schreibweisen · Saison · Kalender' };
    },
  },
  {
    name: 'T15 · Abmelden und Anmelden am selben Tag: dieselbe Person bekommt die Frost-Meldung nicht zweimal — die nächste Person am selben Gerät bekommt ihre',
    uhren: ['2026-06-10T10:00:00Z'],
    lauf: async () => {
      const alt = { sb: window.sbFetch, f: window.fetch, no: window.Notification }, r = {};
      let n = 0;
      const an = (z) => sbSaveSession({ access_token: 'a.b.c', refresh_token: 'r', expires_in: 3600, user: { id: '00000000-0000-0000-0000-00000000000' + z, email: z + '@example.ch' } });
      const melde = () => {
        const tage = [0, 1, 2].map(i => _gsKalTagPlus(gsHeuteTag(), i));
        localStorage.setItem('gs_weather_cache', JSON.stringify({ ts: Date.now(), lat: 47, lon: 8, data: { daily: { time: tage, temperature_2m_min: [9, -2, 5], temperature_2m_max: [20, 12, 15] }, hourly: { time: [], temperature_2m: [] } } }));
        myPlants = [{ id: 't15', name: 'Tomate', location: 'Balkon', tasks: {}, diary: [] }]; plantings = [];
        const v = n, e = gsFrostMelden(); return (n - v) + ' ' + (e.grund || 'gemeldet');
      };
      try {
        window.sbFetch = async () => ({ data: [], error: null });
        window.fetch = async () => ({ ok: true, status: 200, json: async () => ({}), text: async () => '' });
        window.Notification = function () { n++; }; window.Notification.permission = 'granted';
        localStorage.removeItem('gs_notif_kat'); localStorage.setItem('gs_notif_enabled', '1');
        an('a'); r.a1 = melde(); r.a2 = melde();
        await sbLogout(); r.abgemeldet = !sbIsLoggedIn();
        an('a'); r.a3 = melde();
        await sbLogout(); an('b'); r.b1 = melde(); r.b2 = melde();
        await sbLogout();
      } finally { window.sbFetch = alt.sb; window.fetch = alt.f; window.Notification = alt.no; }
      return r;
    },
    urteil: ([r]) => {
      const ist = [r.a1, r.a2, r.a3, r.b1, r.b2].join(' · '), soll = '1 gemeldet · 0 kategorie · 0 kategorie · 1 gemeldet · 0 kategorie';
      if (!r.abgemeldet) return { ok: false, warum: 'sbLogout hat nicht abgemeldet — der Fall misst nichts' };
      return ist === soll ? { ok: true, info: ist } : { ok: false, warum: 'A, A, A nach Ab-/Anmelden, B, B: ' + ist + ' statt ' + soll };
    },
  },
];

(async () => {
  console.log('\n=== datum_check — stimmt der Tag, wenn es in der Schweiz nach Mitternacht ist?');
  let kaputt = 0;
  const melde = (name, r) => {
    if (r && r.ok) console.log('  ok   ' + name + (r.info ? '   [' + r.info + ']' : ''));
    else { kaputt++; console.log('  !!   ' + name + '\n         → ' + ((r && r.warum) || 'unbekannt')); }
  };
  let r0; try { r0 = t0(); } catch (e) { r0 = { ok: false, warum: 'Ausnahme: ' + e.message }; }
  melde('T0 · Kein neuer UTC-Tagesschnitt im Quelltext (toISOString().slice(0,10) ist in der Schweiz nachts der Vortag)', r0);

  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 }, timezoneId: 'Europe/Zurich', locale: 'de-CH' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.clock.setFixedTime(UHR);                     // VOR dem Seed: seine Daten liegen relativ zu dieser Uhr
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(WURZEL, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(4000);
  await p.evaluate(() => {
    document.documentElement.classList.remove('gs-preauth');
    window.gsRequire = () => true;
    window.gsToast = () => {}; window.showProfileToast = () => {}; window.gsHaptic = () => {};
  });
  const stand = await p.evaluate(() => ({ uhr: new Date().toISOString(), lokal: new Date().toLocaleString('de-CH'), zone: Intl.DateTimeFormat().resolvedOptions().timeZone }));
  console.log('  gestellte Uhr: ' + stand.uhr + ' = ' + stand.lokal + ' (' + stand.zone + ')');
  if (stand.zone !== 'Europe/Zurich') { kaputt++; console.log('  !!   die Zeitzone ist ' + stand.zone + ' — ohne Versatz zu UTC misst dieser Pruefstand nichts'); }
  for (const f of SEITE) {
    let r;
    const fahre = () => p.evaluate(new Function('return (' + f.lauf.toString() + ')()'));
    try {
      let roh;
      if (f.uhren) { roh = []; for (const u of f.uhren) { await p.clock.setFixedTime(new Date(u)); roh.push(await fahre()); } }   // derselbe Lauf an jeder Uhr
      else roh = await fahre();
      r = f.urteil(roh);
    } catch (e) { r = { ok: false, warum: 'Ausnahme: ' + e.message.split('\n')[0] }; }
    if (f.uhren) await p.clock.setFixedTime(UHR);
    melde(f.name, r);
  }
  await br.close();
  console.log('  ---');
  console.log('  Faelle geprueft: ' + (SEITE.length + 1) + ' · davon kaputt: ' + kaputt);
  console.log('  JS-Fehler waehrend der Pruefung: ' + (errs.length ? errs.length + ' (' + errs.slice(0, 2).join(' | ') + ')' : 'keine'));
  // v33.72 (Gegenlesen): hier stand „zwoelf Tages-Riegel in UTC" als offen — der Kopf
  // dieser Datei ordnet die Tages-Riegel als BEWUSST UTC ein, offen sind andere (Kopf dieser Datei).
  console.log('  Grenze: geprueft sind diese Faelle und der Deckel. Offen: die lokal gemeinten Tagesschnitte in UTC, die');
  console.log('  noch da sind (T0 zaehlt sie mit; die Einordnung steht im Kopf dieser Datei), und die Sicht auf dem Server.');
  process.exitCode = (kaputt || errs.length) ? 1 : 0;
})();
