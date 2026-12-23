#!/usr/bin/env node
/**
 * save_check.js — kommt an, was gespeichert wird?
 *
 * Fernando: „Prüfe das Speichern und alles andere im Hintergrund."
 *
 * Die vier bestehenden Pruefstaende messen, wie die App AUSSIEHT, ob ein
 * Tipp ankommt, ob jemand ein Eingabefeld liest und ob die gelesenen Daten
 * existieren. Keiner von ihnen faehrt einen Speicherweg zu Ende. Genau dort
 * lagen aber die teuersten Fehler dieses Meilensteins:
 *
 *   v31.72  Gartenmasse wurden nie geschrieben (Leser da, Schreiber fehlte)
 *   v31.65  gsTwinSave meldete Erfolg, obwohl nichts geschrieben wurde
 *   v31.76  gsPPsavePlan ebenso — der Rettungsweg lag in totem Code
 *
 * Dieser Pruefstand faehrt jeden eingetragenen Weg WIRKLICH: Formular
 * fuellen → Speicherfunktion aufrufen → aus dem localStorage zurueklesen →
 * vergleichen. Was zurueckkommt, muss das sein, was hineingegangen ist.
 *
 * ZWEI DINGE, DIE MAN WISSEN MUSS:
 *
 * 1. `gsRequire('…')` sperrt mehrere Speicherwege ohne echte Anmeldung ab.
 *    Der Pseudo-Token aus _seed.js reicht nicht. Der Pruefstand ueberbrueckt
 *    die Sperre bewusst — sonst misst er eine Funktion, die gar nicht lief.
 *    (Genau das ist mir in v31.82 eine halbe Stunde lang passiert.)
 *
 * 2. Gemeldet wird nur, was hier EINGETRAGEN ist. Ein Speicherweg, der in
 *    der Liste fehlt, faellt nicht auf. Die Liste ist die Pruefung.
 *
 *   node scripts/save_check.js
 */
const path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');

// Jeder Eintrag: Name · was vorher gilt · was gespeichert wird · was danach
// im Speicher stehen MUSS. Die Funktionen laufen IM Browser.
const WEGE = [
  {
    name: 'Garten (Name, Masse, Art, Licht, Boden)',
    lauf: () => {
      const setz = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
      window.editingGardenId = null;
      setz('gard-name', 'Prüfgarten'); setz('gard-loc', 'Testort');
      setz('gard-width', '4'); setz('gard-length', '7');
      setz('gard-kind', 'gewaechshaus'); setz('gard-light', 'full_sun'); setz('gard-soil', 'sand');
      saveGarden();
      const g = (JSON.parse(localStorage.getItem('gs_gardens') || '[]') || []).filter(x => x.name === 'Prüfgarten').pop();
      if (!g) return { ok: false, warum: 'kein Garten mit diesem Namen im Speicher' };
      const soll = { width: 4, length: 7, kind: 'gewaechshaus', light: 'full_sun', soil: 'sand', location: 'Testort' };
      const fehlt = Object.keys(soll).filter(k => String(g[k]) !== String(soll[k]));
      return fehlt.length ? { ok: false, warum: 'nicht gespeichert: ' + fehlt.map(k => k + ' (=' + g[k] + ', erwartet ' + soll[k] + ')').join(', ') } : { ok: true };
    },
  },
  {
    name: 'Pflanzung (Garten, Name, Sorte, Datum, Anzahl, Notiz)',
    lauf: () => {
      const g = (JSON.parse(localStorage.getItem('gs_gardens') || '[]') || [])[0];
      if (!g) return { ok: false, warum: 'kein Garten vorhanden' };
      const setz = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
      const sel = document.getElementById('plant-garden-sel');
      if (sel) { sel.innerHTML = '<option value="' + g.id + '">x</option>'; sel.value = g.id; }
      setz('plant-name', 'Prüf-Tomate'); setz('plant-variety', 'Ochsenherz');
      setz('plant-date', '2026-05-20'); setz('plant-count', '7'); setz('plant-notes', 'Notiz-Text');
      savePlanting();
      const p = (JSON.parse(localStorage.getItem('gs_plantings') || '[]') || []).filter(x => x.name === 'Prüf-Tomate').pop();
      if (!p) return { ok: false, warum: 'keine Pflanzung mit diesem Namen im Speicher' };
      const soll = { variety: 'Ochsenherz', date: '2026-05-20', count: 7, notes: 'Notiz-Text', gardenId: g.id };
      const fehlt = Object.keys(soll).filter(k => String(p[k]) !== String(soll[k]));
      return fehlt.length ? { ok: false, warum: 'nicht gespeichert: ' + fehlt.join(', ') } : { ok: true };
    },
  },
  {
    // v33.65 (Auftrag P-F, H3): „neu eingetragen und nicht sichtbar". savePlanting redete nur mit dem Gartenbildschirm; was
    // an anderer Stelle von denselben Daten lebt (Pflanzen-Kopfzahlen, Startseiten-Tagesplan, Zaehler in der Leiste), blieb
    // bis zum naechsten Oeffnen stehen. Gemessen wird am RENDERN: Zustand nach savePlanting gegen den Zustand nach einem
    // vollstaendigen Neuzeichnen — jede Abweichung ist eine Anzeige, die nicht mitgezogen hat.
    name: 'Pflanzung → alle Anzeigen ziehen sofort mit (Kopfzahlen, Tagesplan, Zaehler) — ohne dass man den Bildschirm wechseln muss',
    lauf: () => {
      const g = (JSON.parse(localStorage.getItem('gs_gardens') || '[]') || [])[0];
      if (!g) return { ok: false, warum: 'kein Garten vorhanden' };
      const setz = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
      const sel = document.getElementById('plant-garden-sel');
      if (sel) { sel.innerHTML = '<option value="' + g.id + '">x</option>'; sel.value = g.id; }
      const alt = new Date(Date.now() - 40 * 864e5).toISOString().slice(0, 10);
      setz('plant-name', 'Anzeige-Probe-Bohne'); setz('plant-variety', ''); setz('plant-date', alt); setz('plant-count', '3'); setz('plant-notes', '');
      const lies = () => {
        const t = (id) => { const e = document.getElementById(id); return e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : '(fehlt)'; };
        return {
          'Kopfzahl „Meine Pflanzen"': t('plants-stat-total'),
          'Zaehler überfällig': t('plants-due-count'),
          'Zaehler in Ordnung': t('plants-ok-count'),
          'Kachel Pflanzen (Startseite/Profil)': t('stat-favs'),
          'Reiter Garten': (document.querySelector('.gs-bereich-n[data-n="garten"]') || {}).textContent || '(fehlt)',
          'Tagesplan Startseite': t('home-dayplan'),
        };
      };
      const neuZeichnen = () => {
        try { if (typeof _gsPflanzungenNachruesten === 'function') _gsPflanzungenNachruesten(); } catch (_) {}
        try { renderMyPlants(); } catch (_) {}
        try { gsFavsUpdateSubCounts(); } catch (_) {}
        try { updatePlantStat(); } catch (_) {}
        try { gsRenderDayPlan(); } catch (_) {}
      };
      neuZeichnen();                       // Ausgangslage: alles frisch gezeichnet
      const vorher = lies();
      savePlanting();
      const direkt = lies();               // so steht es sofort nach dem Speichern da
      neuZeichnen();
      const frisch = lies();               // so MUSS es dastehen
      const alle = (JSON.parse(localStorage.getItem('gs_plantings') || '[]') || []);
      localStorage.setItem('gs_plantings', JSON.stringify(alle.filter(x => x.name !== 'Anzeige-Probe-Bohne')));
      const abw = Object.keys(frisch).filter(k => direkt[k] !== frisch[k]);
      const bewegt = Object.keys(frisch).filter(k => vorher[k] !== frisch[k]);
      if (!bewegt.length) return { ok: false, warum: 'Fall nicht hergestellt: die neue Pflanzung aendert keine Anzeige (' + JSON.stringify(vorher) + ')' };
      if (abw.length) return { ok: false, warum: abw.length + ' Anzeige(n) stehen nach dem Speichern noch auf dem alten Stand: ' + abw.map(k => k + ': „' + String(direkt[k]).slice(0, 40) + '" statt „' + String(frisch[k]).slice(0, 40) + '"').join(' · ') };
      return { ok: true, info: bewegt.length + ' Anzeigen aendern sich durch die Pflanzung, alle stehen sofort richtig' };
    },
  },
  {
    name: 'Saatgut (Name, Menge, Ablaufdatum)',
    lauf: () => {
      const setz = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
      if (typeof gsOpenSeedInventory === 'function') gsOpenSeedInventory();
      setz('gs-s-name', 'Prüf-Radieschen'); setz('gs-s-qty', '5 g'); setz('gs-s-exp', '2027-04-01');
      if (typeof gsSeedAdd !== 'function') return { ok: false, warum: 'gsSeedAdd fehlt' };
      gsSeedAdd();
      const s = (JSON.parse(localStorage.getItem('gs_seed_inventory') || '[]') || []).filter(x => x.name === 'Prüf-Radieschen').pop();
      if (!s) return { ok: false, warum: 'nicht im Speicher' };
      const fehlt = ['qty', 'expires'].filter(k => String(s[k]) !== String({ qty: '5 g', expires: '2027-04-01' }[k]));
      return fehlt.length ? { ok: false, warum: 'nicht gespeichert: ' + fehlt.join(', ') } : { ok: true };
    },
  },
  {
    name: 'Einstellung (savePref → gs_prefs)',
    lauf: () => {
      if (typeof savePref !== 'function') return { ok: false, warum: 'savePref fehlt' };
      savePref('pruefstandWert', 'abc123');
      const p = JSON.parse(localStorage.getItem('gs_prefs') || '{}') || {};
      return (p.pruefstandWert === 'abc123') ? { ok: true } : { ok: false, warum: 'gs_prefs enthaelt den Wert nicht' };
    },
  },
  {
    name: 'Garten-Zwilling (gsTwinSave → gs_garden_twin)',
    lauf: () => {
      if (typeof gsTwinSave !== 'function') return { ok: false, warum: 'gsTwinSave fehlt' };
      const t = { ts: Date.now(), bed: { width_m: 3, length_m: 4 },
                  plants: [{ name: 'Prüfpflanze', x_m: 1, y_m: 1, w_m: .5, h_m: .5 }], beds: [], zones: [] };
      const r = gsTwinSave(t);
      if (r === false) return { ok: false, warum: 'gsTwinSave meldet false' };
      const g = JSON.parse(localStorage.getItem('gs_garden_twin') || 'null');
      if (!g || !g.plants || !g.plants.length) return { ok: false, warum: 'nichts im Speicher' };
      return (g.plants[0].name === 'Prüfpflanze') ? { ok: true } : { ok: false, warum: 'Pflanzenname weg' };
    },
  },
  {
    name: 'Plan (gsPPsavePlan → gs_garden_plans)',
    lauf: async () => {
      if (typeof gsPPsavePlan !== 'function') return { ok: false, warum: 'gsPPsavePlan fehlt' };
      window.sbIsLoggedIn = function () { return false; };
      window._gsPP = window._gsPP || {};
      _gsPP.plan = { summary: 'Prüfplan-Zusammenfassung', bed: { width_m: 2, length_m: 2 }, plants: [{ name: 'Prüfart', count: 1 }] };
      _gsPP.data = { area: 4 };
      await gsPPsavePlan();
      const l = JSON.parse(localStorage.getItem('gs_garden_plans') || '[]') || [];
      const p = l.filter(x => x.plan && x.plan.summary === 'Prüfplan-Zusammenfassung').pop();
      return p ? { ok: true } : { ok: false, warum: 'Plan nicht im Speicher' };
    },
  },
  {
    name: 'Aufgaben-Fortschritt (_gsPPumgesetztSetz → gs_plan_umgesetzt)',
    lauf: () => {
      if (typeof _gsPPumgesetztSetz !== 'function') return { ok: false, warum: '_gsPPumgesetztSetz fehlt' };
      const r = _gsPPumgesetztSetz('plan_pruef', 2, true);
      if (r === false) return { ok: false, warum: 'meldet false' };
      const a = JSON.parse(localStorage.getItem('gs_plan_umgesetzt') || '{}') || {};
      return (a.plan_pruef && a.plan_pruef['2']) ? { ok: true } : { ok: false, warum: 'nicht im Speicher' };
    },
  },
];

// ── v31.95: Wege, die auf den SERVER schreiben ───────────────────────────
//
// Die Liste oben prueft den localStorage. Sie haette drei Funktionen nie
// gefunden, die genau deshalb kaputt waren: `gsSubmitExpertApplication`,
// `gsAdminSetExpertLevel` und `gsAdminBanUser` schrieben ordentlich — nur
// eben lokal — und meldeten dann „✅ eingereicht" / „✅ vergeben".
//
// Geprueft wird deshalb hier nicht der Speicher, sondern die AUSSAGE: was
// ruft die Funktion auf, und was meldet sie, wenn der Server NEIN sagt.
// `sbFetch` wird dafuer gestellt; ein Netz gibt es im Pruefstand nicht.
//
// Der wichtigste Fall ist der dritte je Weg: eine LEERE Antwort. PostgREST
// liefert bei einer von RLS abgewiesenen Zeile 0 Datensaetze und KEINEN
// Fehler — wer nur auf `error` prueft, meldet dann Erfolg fuer nichts.
const SERVER_WEGE = [
  {
    // v32.69 (Audit B4): „Inserat gelöscht" stand VOR einem nicht abgewarteten DELETE.
    // Jetzt: Ablehnung → bleibt lokal, gesagt · 0 Zeilen → nichts auf dem Server, lokal weg · bestätigt → weg.
    name: 'Inserat löschen (mktDelete → marketplace_listings DELETE)',
    lauf: async () => {
      const erg = { meldungen: [] };
      const echtToast = window.showProfileToast, echtConfirm = window.gsConfirmModal, echtLogin = window.sbIsLoggedIn, echtFetch = window.sbFetch, echtRender = window.renderMarket, echtClose = window.closeModal;
      window.showProfileToast = m => erg.meldungen.push(typeof m === 'string' ? m : ((m && m.title) + ' ' + (m && m.body)));
      window.gsConfirmModal = async () => true; window.sbIsLoggedIn = () => true; window.renderMarket = () => {}; window.closeModal = () => {};
      if (typeof mktDelete !== 'function') return { ok: false, warum: 'mktDelete fehlt' };
      const setz = () => gsStore.set('gs_market_listings', JSON.stringify([{ id: 'L1', title: 'Prüfstand' }]));
      const da = () => { try { return JSON.parse(gsStore.get('gs_market_listings', null) || '[]').some(x => x.id === 'L1'); } catch (_) { return false; } };
      try {
        setz(); window.sbFetch = async () => ({ data: null, error: { message: 'permission denied' } });
        await mktDelete('L1');
        if (!da() || !erg.meldungen.some(m => /NICHT gelöscht/.test(m))) return { ok: false, warum: 'Ablehnung: ' + JSON.stringify({ da: da(), meldungen: erg.meldungen }) };
        erg.meldungen.length = 0; setz(); window.sbFetch = async () => ({ data: [], error: null });
        await mktDelete('L1');
        if (da() || !erg.meldungen.some(m => /^Inserat gelöscht/.test(m))) return { ok: false, warum: '0 Zeilen: ' + JSON.stringify({ da: da(), meldungen: erg.meldungen }) };
        erg.meldungen.length = 0; setz(); window.sbFetch = async () => ({ data: [{ id: 'L1' }], error: null });
        await mktDelete('L1');
        if (da() || !erg.meldungen.some(m => /^Inserat gelöscht/.test(m))) return { ok: false, warum: 'Bestätigung: ' + JSON.stringify({ da: da(), meldungen: erg.meldungen }) };
        return { ok: true, info: 'Ablehnung → bleibt, „NICHT gelöscht" · 0 Zeilen → lokal weg · Bestätigung → weg' };
      } finally { try { gsStore.remove('gs_market_listings'); } catch (_) {} window.showProfileToast = echtToast; window.gsConfirmModal = echtConfirm; window.sbIsLoggedIn = echtLogin; window.sbFetch = echtFetch; window.renderMarket = echtRender; window.closeModal = echtClose; }
    },
  },
  {
    // v32.69 (Audit B4): der Dialog verspricht „auf allen deinen Geräten entfernt" — drei ungeprüfte Aufrufe, dann „Plan gelöscht".
    // Jetzt: jede Antwort gesehen; Ablehnung, 0 Zeilen oder leerer Blob → „nur lokal gelöscht"; beides bestätigt → „Plan gelöscht".
    name: 'Plan löschen (gsPPdeletePlan → garden_plans DELETE + user_gardens POST)',
    lauf: async () => {
      const erg = { meldungen: [], rufe: [] };
      const echtToast = window.showProfileToast, echtConfirm = window.gsConfirmModal, echtLogin = window.sbIsLoggedIn, echtFetch = window.sbFetch, echtGet = gsStore.get, echtOpen = window.gsPPopenSavedPlans, echtVac = window.gsCollectionsAutoVacuumDebounced;
      window.showProfileToast = m => erg.meldungen.push(typeof m === 'string' ? m : ((m && m.title) + ' ' + (m && m.body)));
      window.gsConfirmModal = async () => true; window.sbIsLoggedIn = () => true; window.gsPPopenSavedPlans = () => {}; window.gsCollectionsAutoVacuumDebounced = () => {};
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? '00000000-0000-0000-0000-000000000001' : echtGet.call(gsStore, k, d));
      if (typeof gsPPdeletePlan !== 'function') return { ok: false, warum: 'gsPPdeletePlan fehlt' };
      const setz = () => localStorage.setItem('gs_garden_plans', JSON.stringify([{ id: 'gp_abc', title: 'Prüfstand' }]));
      const server = (del, post) => async (path, opts) => { erg.rufe.push(((opts && opts.method) || 'GET') + ' ' + path);
        if (/garden_plans\?/.test(path)) return del;
        if (/user_gardens\?user_id/.test(path)) return { data: [{ data: { plans: [{ id: 'gp_abc' }] } }], error: null };
        if (/user_gardens\?on_conflict/.test(path)) return post;
        return { data: [], error: null }; };
      try {
        setz(); window.sbFetch = server({ data: null, error: { message: 'permission denied' } }, { data: [{ user_id: 'x' }], error: null });
        await gsPPdeletePlan('gp_abc');
        if (!erg.meldungen.some(m => /nur lokal gelöscht/.test(m))) return { ok: false, warum: 'Ablehnung: ' + JSON.stringify(erg.meldungen) };
        erg.meldungen.length = 0; setz(); window.sbFetch = server({ data: [], error: null }, { data: [{ user_id: 'x' }], error: null });
        await gsPPdeletePlan('gp_abc');
        if (!erg.meldungen.some(m => /nur lokal gelöscht/.test(m))) return { ok: false, warum: '0 Zeilen gelten als gelöscht: ' + JSON.stringify(erg.meldungen) };
        erg.meldungen.length = 0; setz(); window.sbFetch = server({ data: [{ id: 'abc' }], error: null }, { data: [], error: null });
        await gsPPdeletePlan('gp_abc');
        if (!erg.meldungen.some(m => /nur lokal gelöscht/.test(m))) return { ok: false, warum: 'leerer Blob-POST gilt als gelöscht: ' + JSON.stringify(erg.meldungen) };
        erg.meldungen.length = 0; setz(); window.sbFetch = server({ data: [{ id: 'abc' }], error: null }, { data: [{ user_id: 'x' }], error: null });
        await gsPPdeletePlan('gp_abc');
        if (!erg.meldungen.some(m => /^🗑 Plan gelöscht$/.test(m))) return { ok: false, warum: 'Bestätigung: ' + JSON.stringify(erg.meldungen) };
        if (!erg.rufe.some(r => /^DELETE .*garden_plans/.test(r)) || !erg.rufe.some(r => /^POST .*on_conflict/.test(r))) return { ok: false, warum: 'Aufrufe: ' + erg.rufe.join(' | ') };
        return { ok: true, info: 'Ablehnung → „nur lokal" · 0 Zeilen → „nur lokal" · Blob-POST leer → „nur lokal" · beides bestätigt → „Plan gelöscht"' };
      } finally { localStorage.removeItem('gs_garden_plans'); window.showProfileToast = echtToast; window.gsConfirmModal = echtConfirm; window.sbIsLoggedIn = echtLogin; window.sbFetch = echtFetch; gsStore.get = echtGet; window.gsPPopenSavedPlans = echtOpen; window.gsCollectionsAutoVacuumDebounced = echtVac; }
    },
  },
  {
    // Gegenpruefung blob (19.11.2026), Geschwister in `garden_plans.what_if_runs` (jsonb-Liste): der
    // Was-Wenn-Lauf las die Liste, nahm bei einem Lesefehler [] an und schrieb [neuer Lauf] als GANZE
    // Spalte zurueck — die bis zu 20 frueheren Laeufe waren weg. Nur ueber eine gelesene Liste schreiben.
    name: 'Was-Wenn-Lauf merken, Liste nicht lesbar (gsGardenScanWhatIfRun → garden_plans.what_if_runs PATCH)',
    lauf: async () => {
      const echt = { fetch: window.sbFetch, scan: window.gsRunGardenScan, render: window._gsRenderYearsTab, gs: window._gsGardenScan, toast: window.gsToast };
      const patches = [];
      let antwortGet = null;
      window.gsRunGardenScan = async () => ({ ok: true, analysis: { yield_kg: 3 } });
      window._gsRenderYearsTab = () => {}; window.gsToast = () => {};
      window.sbFetch = async (path, opts) => {
        const m = (opts && opts.method) || 'GET';
        if (/garden_plans\?id=eq\./.test(path)) {
          if (m === 'GET') return antwortGet;
          if (m === 'PATCH') { let b = {}; try { b = JSON.parse(opts.body); } catch (_) {} patches.push(b); return { data: null, error: null }; }
        }
        return { data: [], error: null };
      };
      const ALT = [{ ts: 1, climate_scenario: 'baseline' }, { ts: 2, climate_scenario: 'hot' }, { ts: 3, climate_scenario: 'dry' }];
      const lauf = async (a) => {
        patches.length = 0; antwortGet = a;
        window._gsGardenScan = { photos: [{ b64: 'AAAA' }], plan_id: 'plan-wi-1', metadata: {}, constraints: {} };
        await gsGardenScanWhatIfRun();
        return patches.slice();
      };
      try {
        for (const [n, a] of [['Netz', { data: null, error: { message: 'Failed to fetch', status: 0 } }], ['503', { data: null, error: { message: 'Service Unavailable', status: 503 } }], ['keine Liste', { data: null, error: null }], ['Kontowechsel', { data: null, error: { message: 'person_gewechselt', code: 'person_gewechselt', status: 0 } }], ['Plan weg (0 Zeilen)', { data: [], error: null }]]) {
          const p = await lauf(a);
          if (p.length) return { ok: false, warum: n + ': what_if_runs ueber eine UNGELESENE Liste geschrieben — ' + JSON.stringify(p[0]).slice(0, 160) + ' (vorher 3 Laeufe)' };
        }
        let p = await lauf({ data: [{ what_if_runs: JSON.parse(JSON.stringify(ALT)) }], error: null });
        if (p.length !== 1 || !Array.isArray(p[0].what_if_runs) || p[0].what_if_runs.length !== 4 || p[0].what_if_runs[0].ts !== 1) return { ok: false, warum: 'gelesene Liste (3): ' + JSON.stringify(p).slice(0, 200) };
        p = await lauf({ data: [{ what_if_runs: null }], error: null });
        if (p.length !== 1 || (p[0].what_if_runs || []).length !== 1) return { ok: false, warum: 'Plan ohne Laeufe (null): ' + JSON.stringify(p).slice(0, 200) };
        return { ok: true, info: 'Netz · 503 · keine Liste · Kontowechsel · Plan weg → kein PATCH · gelesene Liste → angehaengt (4) · null → erster Lauf' };
      } finally { window.sbFetch = echt.fetch; window.gsRunGardenScan = echt.scan; window._gsRenderYearsTab = echt.render; window._gsGardenScan = echt.gs; window.gsToast = echt.toast; }
    },
  },
  {
    // Gegenpruefung blob (19.11.2026), Geschwister in `profiles`: sbLoadProfile nahm bei JEDEM Lesefehler
    // (Netz, 5xx, keine Liste) das Ersatzprofil eines NEUEN Kontos an (login_streak 0, keine stats, keine
    // milestones). Danach schrieben checkAndUpdateStreak (login_streak 1, longest_streak 1, total_logins 1),
    // profileTrackScan/-Fav (stats = {scans:1}) und checkMilestones (milestones = [...neu]) diese Werte als
    // GANZE Spalten zurueck — Streak, Bestwert, Statistik und Meilensteine der Cloud waren weg. 0 Zeilen
    // (wirklich neues Konto) duerfen anlegen; eine echte Zeile wird weitergezaehlt.
    name: 'Profil nicht lesbar (sbLoadProfile → profiles): Streak, Statistik und Meilensteine nur über einen GELESENEN Stand',
    lauf: async () => {
      const UID = '00000000-0000-0000-0000-000000000001';
      const echt = { fetch: window.sbFetch, get: gsStore.get, login: window.sbIsLoggedIn, toast: window.showProfileToast, xp: window.gsAddXP, prof: window._sbProfile };
      const posts = [];
      let antwortGet = null, server = {};
      window.sbIsLoggedIn = () => true; window.showProfileToast = () => {}; window.gsAddXP = () => {};
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? UID : echt.get.call(gsStore, k, d));
      window.sbFetch = async (path, opts) => {
        const m = (opts && opts.method) || 'GET';
        if (/\/rest\/v1\/profiles/.test(path)) {
          if (m === 'GET') return antwortGet;
          let b = {}; try { b = JSON.parse(opts.body); } catch (_) {}
          posts.push(b); Object.assign(server, b);   // ein Upsert setzt nur die gesendeten Spalten — und gibt die ganze Zeile zurueck
          return { data: [JSON.parse(JSON.stringify(server))], error: null };
        }
        return { data: [], error: null };
      };
      const ECHT = { id: UID, login_streak: 12, longest_streak: 40, total_logins: 300, last_login_date: '2020-01-01',
                     stats: { scans: 120, pilz_scans: 10, favs: 50, quiz_correct: 7 }, milestones: ['scan10', 'scan50', 'fav25', 'streak7'] };
      const lauf = async (a, zeile) => {
        posts.length = 0; antwortGet = a; server = JSON.parse(JSON.stringify(zeile || { id: UID })); window._sbProfile = null;
        await sbLoadProfile();
        profileTrackScan('pilz');            // zuerst die Statistik: sonst frischt die Antwort auf den Streak-Upsert _sbProfile auf
        profileTrackFav(3);
        await new Promise(r => setTimeout(r, 30));
        await checkAndUpdateStreak();
        await new Promise(r => setTimeout(r, 30));
        return posts.slice();
      };
      try {
        for (const [n, a] of [['Netz', { data: null, error: { message: 'Failed to fetch', status: 0 } }], ['503', { data: null, error: { message: 'Service Unavailable', status: 503 } }], ['keine Liste', { data: null, error: null }]]) {
          const p = await lauf(a, ECHT);
          const schlimm = p.filter(b => b && ('login_streak' in b || 'longest_streak' in b || 'total_logins' in b || 'stats' in b || 'milestones' in b));
          if (schlimm.length) return { ok: false, warum: n + ': ' + schlimm.length + '× ueber ein UNGELESENES Profil geschrieben — die Cloud hat danach ' + JSON.stringify({ longest_streak: server.longest_streak, total_logins: server.total_logins, stats: server.stats, milestones: server.milestones }).slice(0, 200) + ' (vorher longest 40, logins 300, scans 120, 4 Meilensteine)' };
        }
        let p = await lauf({ data: [], error: null });
        if (!p.some(b => b.login_streak === 1) || !p.some(b => b.stats && b.stats.scans === 1)) return { ok: false, warum: '0 Zeilen (neues Konto): erwartet Streak 1 und scans 1 — ' + JSON.stringify(p).slice(0, 200) };
        p = await lauf({ data: [JSON.parse(JSON.stringify(ECHT))], error: null }, ECHT);
        const st = server.stats || {};
        if (st.scans !== 121 || st.pilz_scans !== 11 || st.quiz_correct !== 7 || st.favs !== 3 || server.longest_streak !== 40 || server.total_logins !== 301 || (server.milestones || []).length !== 4) return { ok: false, warum: 'echte Zeile: ' + JSON.stringify(server).slice(0, 240) };
        return { ok: true, info: 'Netz · 503 · keine Liste → kein Schreiben von Streak/Statistik/Meilensteinen · 0 Zeilen → neues Profil ab 1 · echte Zeile → weitergezaehlt (scans 121, longest 40, logins 301)' };
      } finally { window.sbFetch = echt.fetch; gsStore.get = echt.get; window.sbIsLoggedIn = echt.login; window.showProfileToast = echt.toast; window.gsAddXP = echt.xp; window._sbProfile = echt.prof; }
    },
  },
  {
    // Gegenpruefung der Gruppe tor (19.11.2026): gsPPsavePlan las user_gardens.data und nahm bei
    // JEDEM Fehler des Lesens (Netz, 5xx, 401, person_gewechselt) einen LEEREN Blob an — der POST
    // mit merge-duplicates ersetzte danach den ganzen Blob durch {plans:[…]}: Gaerten, Pflanzungen
    // und current der Cloud waren weg. Ein gescheitertes Lesen schreibt jetzt NICHTS; der Plan bleibt
    // lokal und vorgemerkt (markDirty — sonst ersetzt der naechste Pull die lokale Planliste durch die
    // der Cloud), die Meldung sagt es. Nach einem Kontowechsel: still. 0 Zeilen = noch kein Blob.
    name: 'Plan speichern, Cloud-Blob nicht lesbar (gsPPsavePlan → user_gardens: POST nur über einen GELESENEN Blob)',
    lauf: async () => {
      const UID = '00000000-0000-0000-0000-000000000001';
      const erg = { meldungen: [], rufe: [], dirty: [], texte: [] };
      const echt = { toast: window.showProfileToast, login: window.sbIsLoggedIn, fetch: window.sbFetch, get: gsStore.get, agent: window.gsAgentScheduleNotifications, md: gsCloudSync.markDirty };
      window.showProfileToast = m => { erg.meldungen.push(typeof m === 'string' ? m : ((m && m.title) + ' ' + (m && m.body))); if (m && typeof m === 'object') erg.texte.push(m.title, m.body); };
      window.sbIsLoggedIn = () => true; window.gsAgentScheduleNotifications = async () => {};
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? UID : echt.get.call(gsStore, k, d));
      gsCloudSync.markDirty = s => { erg.dirty.push(s); };
      const G = [{ id: 'g-cloud', name: 'Cloud-Garten' }], P = [{ id: 'pl-cloud', gardenId: 'g-cloud', name: 'Cloud-Tomate' }];
      const C = { plan: { summary: 'aktuell' } }, ALT = { id: 'plan-alt', title: 'Alter Plan' };
      const lauf = async (antwortGet, antwortPost) => {
        erg.meldungen.length = 0; erg.rufe.length = 0; erg.dirty.length = 0;
        localStorage.removeItem('gs_garden_plans');
        window.sbFetch = async (path, opts) => {
          const m = (opts && opts.method) || 'GET'; erg.rufe.push({ m, path, body: opts && opts.body });
          if (m === 'GET' && /user_gardens\?user_id/.test(path)) return antwortGet;
          if (m === 'POST' && /user_gardens\?on_conflict/.test(path)) return antwortPost || { data: null, error: null };
          return { data: [], error: null };
        };
        window._gsPP = window._gsPP || {};
        _gsPP.plan = { summary: 'Blob-Prüfplan', bed: { width_m: 2, length_m: 2 }, plants: [{ name: 'Prüfart', count: 1 }] }; _gsPP.data = { area: 4 };
        await gsPPsavePlan();
        const posts = erg.rufe.filter(r => r.m === 'POST' && /user_gardens/.test(r.path)).map(r => { try { return JSON.parse(r.body).data; } catch (_) { return r.body; } });
        const lokal = (JSON.parse(localStorage.getItem('gs_garden_plans') || '[]') || []).some(x => x && x.plan && x.plan.summary === 'Blob-Prüfplan');
        return { posts, lokal, meldungen: erg.meldungen.slice(), dirty: erg.dirty.slice() };
      };
      try {
        const fehler = [
          ['Netz', { data: null, error: { message: 'Failed to fetch', status: 0 } }],
          ['503', { data: null, error: { message: 'Service Unavailable', status: 503 } }],
          ['401', { data: null, error: { message: 'JWT expired', status: 401 } }],
          ['keine Liste', { data: null, error: null }],
        ];
        for (const [n, a] of fehler) {
          const r = await lauf(a);
          if (r.posts.length) return { ok: false, warum: n + ': POST an user_gardens trotz Lesefehler — ersetzt den Cloud-Blob durch ' + JSON.stringify(r.posts[0]).slice(0, 120) };
          if (!r.lokal) return { ok: false, warum: n + ': Plan nicht lokal gesichert' };
          if (r.meldungen.some(m => /✅/.test(m)) || !r.meldungen.some(m => /noch nicht in der Cloud/.test(m))) return { ok: false, warum: n + ': Meldung ' + JSON.stringify(r.meldungen) };
          if (r.dirty.indexOf('garden') < 0) return { ok: false, warum: n + ': nicht vorgemerkt — der naechste Pull ersetzt die lokale Planliste durch die der Cloud' };
        }
        let r = await lauf({ data: null, error: { message: 'person_gewechselt', code: 'person_gewechselt', status: 0 } });
        if (r.posts.length || r.meldungen.length || r.dirty.length) return { ok: false, warum: 'Kontowechsel (gehoert dem vorigen Konto, still): ' + JSON.stringify({ posts: r.posts.length, meldungen: r.meldungen, dirty: r.dirty }) };
        r = await lauf({ data: [], error: null });
        if (r.posts.length !== 1 || JSON.stringify(Object.keys(r.posts[0] || {})) !== '["plans"]' || r.posts[0].plans.length !== 1 || r.posts[0].plans[0].plan.summary !== 'Blob-Prüfplan') return { ok: false, warum: '0 Zeilen (noch kein Blob) → {plans:[eintrag]} erwartet: ' + JSON.stringify(r.posts).slice(0, 200) };
        if (!r.meldungen.some(m => /✅ Plan gespeichert/.test(m) && /Cloud/.test(m))) return { ok: false, warum: '0 Zeilen, Meldung: ' + JSON.stringify(r.meldungen) };
        r = await lauf({ data: [{ data: { gardens: G, plantings: P, current: C, gpx_tracks: [{ id: 't1' }], plans: [ALT] } }], error: null });
        const d = r.posts[0] || {};
        if (r.posts.length !== 1 || JSON.stringify(d.gardens) !== JSON.stringify(G) || JSON.stringify(d.plantings) !== JSON.stringify(P) || JSON.stringify(d.current) !== JSON.stringify(C)
            || !Array.isArray(d.gpx_tracks) || d.gpx_tracks.length !== 1 || !Array.isArray(d.plans) || d.plans.length !== 2 || d.plans[0].plan.summary !== 'Blob-Prüfplan' || d.plans[1].id !== 'plan-alt') return { ok: false, warum: 'Blob mit Gaerten: ' + JSON.stringify(d).slice(0, 240) };
        r = await lauf({ data: [], error: null }, { data: null, error: { message: 'permission denied', status: 403 } });
        if (r.meldungen.some(m => /✅/.test(m)) || !r.meldungen.some(m => /noch nicht in der Cloud/.test(m)) || r.dirty.indexOf('garden') < 0) return { ok: false, warum: 'POST abgelehnt: ' + JSON.stringify({ meldungen: r.meldungen, dirty: r.dirty }) };
        // Der Satz muss beim Uebersetzer ankommen — gsI18nMeldungenAusQuelltext nimmt nur Literale unter 120 Zeichen.
        const gesammelt = Object.values(gsI18nMeldungenAusQuelltext(Array.from(document.scripts).map(x => x.textContent).join('\n')));
        const fremd = erg.texte.filter(t => t && gesammelt.indexOf(t) < 0);
        if (fremd.length) return { ok: false, warum: 'kommt beim Uebersetzer nicht an (fr/it/en/es deutsch): ' + fremd.map(t => '„' + t.slice(0, 50) + '…" (' + t.length + ' Zeichen)').join(' · ') };
        return { ok: true, info: 'Netz · 503 · 401 · keine Liste → kein POST, lokal, vorgemerkt, gesagt · Kontowechsel → still · 0 Zeilen → {plans:[1]} · Blob → Gaerten/Pflanzungen/current/Tracks unveraendert · POST abgelehnt → vorgemerkt, gesagt' };
      } finally { localStorage.removeItem('gs_garden_plans'); window.showProfileToast = echt.toast; window.sbIsLoggedIn = echt.login; window.sbFetch = echt.fetch; gsStore.get = echt.get; window.gsAgentScheduleNotifications = echt.agent; gsCloudSync.markDirty = echt.md; }
    },
  },
  {
    // Geschwister (19.11.2026): gsPPduplicatePlan, Zweig (b) — dieselbe Bauform wie gsPPsavePlan
    // (Lesefehler → leerer Blob → POST {plans:[…]}), dazu ein POST ohne Blick auf die Antwort und
    // „🔁 Plan dupliziert" in jedem Fall. Nach einem Kontowechsel legte er die Kopie eines Plans von
    // A in den Speicher, der jetzt B gehoert.
    name: 'Plan duplizieren, Cloud-Blob nicht lesbar (gsPPduplicatePlan Zweig b → user_gardens: POST nur über einen GELESENEN Blob)',
    lauf: async () => {
      const UID = '00000000-0000-0000-0000-000000000001';
      const erg = { meldungen: [], rufe: [], dirty: [], offen: 0, texte: [] };
      const echt = { toast: window.showProfileToast, login: window.sbIsLoggedIn, fetch: window.sbFetch, get: gsStore.get, open: window.gsPPopenSavedPlans, vac: window.gsCollectionsAutoVacuumDebounced, md: gsCloudSync.markDirty };
      window.showProfileToast = m => { erg.meldungen.push(typeof m === 'string' ? m : ((m && m.title) + ' ' + (m && m.body))); if (m && typeof m === 'object') erg.texte.push(m.title, m.body); };
      window.sbIsLoggedIn = () => true; window.gsPPopenSavedPlans = () => { erg.offen++; }; window.gsCollectionsAutoVacuumDebounced = () => {};
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? UID : echt.get.call(gsStore, k, d));
      gsCloudSync.markDirty = s => { erg.dirty.push(s); };
      const QUELLE = { id: 'plan_quelle', title: 'Prüfplan', created: '2026-05-01T00:00:00.000Z', plan: { summary: 'Quelle', plants: [] }, source: 'local' };
      const G = [{ id: 'g-cloud', name: 'Cloud-Garten' }], P = [{ id: 'pl-cloud', gardenId: 'g-cloud', name: 'Cloud-Tomate' }], C = { plan: { summary: 'aktuell' } };
      const lauf = async (antwortGet, antwortPost) => {
        erg.meldungen.length = 0; erg.rufe.length = 0; erg.dirty.length = 0; erg.offen = 0;
        localStorage.setItem('gs_garden_plans', JSON.stringify([QUELLE]));
        window.sbFetch = async (path, opts) => {
          const m = (opts && opts.method) || 'GET'; erg.rufe.push({ m, path, body: opts && opts.body });
          if (m === 'GET' && /user_gardens\?user_id/.test(path)) return antwortGet;
          if (m === 'POST' && /user_gardens\?on_conflict/.test(path)) return antwortPost || { data: [{ user_id: UID }], error: null };
          return { data: [], error: null };
        };
        await gsPPduplicatePlan('plan_quelle');
        const posts = erg.rufe.filter(r => r.m === 'POST' && /user_gardens/.test(r.path)).map(r => { try { return JSON.parse(r.body).data; } catch (_) { return r.body; } });
        const L = JSON.parse(localStorage.getItem('gs_garden_plans') || '[]') || [];
        return { posts, n: L.length, kopie: L.some(x => x && x.title === 'Prüfplan (Kopie)'), meldungen: erg.meldungen.slice(), dirty: erg.dirty.slice(), offen: erg.offen };
      };
      try {
        const fehler = [
          ['Netz', { data: null, error: { message: 'Failed to fetch', status: 0 } }],
          ['503', { data: null, error: { message: 'Service Unavailable', status: 503 } }],
          ['401', { data: null, error: { message: 'JWT expired', status: 401 } }],
          ['keine Liste', { data: null, error: null }],
        ];
        for (const [n, a] of fehler) {
          const r = await lauf(a);
          if (r.posts.length) return { ok: false, warum: n + ': POST an user_gardens trotz Lesefehler — ersetzt den Cloud-Blob durch ' + JSON.stringify(r.posts[0]).slice(0, 120) };
          if (!r.kopie) return { ok: false, warum: n + ': Kopie nicht lokal gesichert' };
          if (!r.meldungen.some(m => /noch nicht in der Cloud/.test(m)) || r.meldungen.some(m => /^🔁 Plan dupliziert$/.test(m))) return { ok: false, warum: n + ': Meldung ' + JSON.stringify(r.meldungen) };
          if (r.dirty.indexOf('garden') < 0) return { ok: false, warum: n + ': nicht vorgemerkt — der naechste Pull ersetzt die lokale Planliste durch die der Cloud' };
        }
        let r = await lauf({ data: null, error: { message: 'person_gewechselt', code: 'person_gewechselt', status: 0 } });
        if (r.posts.length || r.n !== 1 || r.meldungen.length || r.dirty.length || r.offen) return { ok: false, warum: 'Kontowechsel (die Kopie gehoert dem vorigen Konto): ' + JSON.stringify({ posts: r.posts.length, imSpeicher: r.n, meldungen: r.meldungen, dirty: r.dirty, fenster: r.offen }) };
        r = await lauf({ data: [], error: null });
        if (r.posts.length !== 1 || JSON.stringify(Object.keys(r.posts[0] || {})) !== '["plans"]' || r.posts[0].plans.length !== 1 || r.posts[0].plans[0].title !== 'Prüfplan (Kopie)') return { ok: false, warum: '0 Zeilen (noch kein Blob) → {plans:[kopie]} erwartet: ' + JSON.stringify(r.posts).slice(0, 200) };
        if (!r.kopie || !r.meldungen.some(m => /^🔁 Plan dupliziert$/.test(m))) return { ok: false, warum: '0 Zeilen: ' + JSON.stringify({ kopie: r.kopie, meldungen: r.meldungen }) };
        r = await lauf({ data: [{ data: { gardens: G, plantings: P, current: C, plans: [QUELLE] } }], error: null });
        const d = r.posts[0] || {};
        if (r.posts.length !== 1 || JSON.stringify(d.gardens) !== JSON.stringify(G) || JSON.stringify(d.plantings) !== JSON.stringify(P) || JSON.stringify(d.current) !== JSON.stringify(C)
            || !Array.isArray(d.plans) || d.plans.length !== 2 || d.plans[0].title !== 'Prüfplan (Kopie)' || d.plans[1].id !== 'plan_quelle') return { ok: false, warum: 'Blob mit Gaerten: ' + JSON.stringify(d).slice(0, 240) };
        r = await lauf({ data: [], error: null }, { data: null, error: { message: 'permission denied', status: 403 } });
        if (!r.kopie || !r.meldungen.some(m => /noch nicht in der Cloud/.test(m)) || r.dirty.indexOf('garden') < 0) return { ok: false, warum: 'POST abgelehnt: ' + JSON.stringify({ kopie: r.kopie, meldungen: r.meldungen, dirty: r.dirty }) };
        const gesammelt = Object.values(gsI18nMeldungenAusQuelltext(Array.from(document.scripts).map(x => x.textContent).join('\n')));
        const fremd = erg.texte.filter(t => t && gesammelt.indexOf(t) < 0);
        if (fremd.length) return { ok: false, warum: 'kommt beim Uebersetzer nicht an (fr/it/en/es deutsch): ' + fremd.map(t => '„' + t.slice(0, 50) + '…" (' + t.length + ' Zeichen)').join(' · ') };
        return { ok: true, info: 'Netz · 503 · 401 · keine Liste → kein POST, Kopie lokal, vorgemerkt, gesagt · Kontowechsel → keine Kopie im Speicher von B, still · 0 Zeilen → {plans:[1]} · Blob → Gaerten/Pflanzungen/current unveraendert · POST abgelehnt → gesagt' };
      } finally { localStorage.removeItem('gs_garden_plans'); window.showProfileToast = echt.toast; window.sbIsLoggedIn = echt.login; window.sbFetch = echt.fetch; gsStore.get = echt.get; window.gsPPopenSavedPlans = echt.open; window.gsCollectionsAutoVacuumDebounced = echt.vac; gsCloudSync.markDirty = echt.md; }
    },
  },
  {
    // Geschwister (19.11.2026): gsPPopenSavedPlans liest die lokale Liste VOR dem ersten await und
    // schrieb das Gemisch danach zurueck — auch wenn das Konto inzwischen gewechselt hat. Die Plaene
    // von A landeten so im Speicher von B, und das Fenster zeigte sie. Gegenrichtung: ein Netzfehler
    // ohne Wechsel zeigt die lokale Liste weiter. Dazu Loeschen und Umbenennen: nach einem Wechsel
    // keine Meldung und kein Fenster fuer die naechste Person, kein POST.
    name: 'Meine Pläne nach einem Kontowechsel (gsPPopenSavedPlans, gsPPdeletePlan, gsPPrenamePlan) — nichts von A bei B',
    lauf: async () => {
      const UID = '00000000-0000-0000-0000-000000000001';
      const erg = { meldungen: [], rufe: [], offen: 0 };
      const echt = { toast: window.showProfileToast, login: window.sbIsLoggedIn, fetch: window.sbFetch, get: gsStore.get, confirm: window.gsConfirmModal, prompt: window.gsPromptModal, vac: window.gsCollectionsAutoVacuumDebounced };
      window.showProfileToast = m => erg.meldungen.push(typeof m === 'string' ? m : ((m && m.title) + ' ' + (m && m.body)));
      window.sbIsLoggedIn = () => true; window.gsConfirmModal = async () => true; window.gsPromptModal = async () => 'Neuer Name'; window.gsCollectionsAutoVacuumDebounced = () => {};
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? UID : echt.get.call(gsStore, k, d));
      const PA = { id: 'plan_a', title: 'Plan von A', created: '2026-05-01T00:00:00.000Z', plan: { summary: 'A', plants: [], bed: { width_m: 1, length_m: 1 } } };
      const GEWECHSELT = { data: null, error: { message: 'person_gewechselt', code: 'person_gewechselt', status: 0 } };
      const stellen = (wechsel) => {
        erg.meldungen.length = 0; erg.rufe.length = 0;
        window.sbFetch = async (path, opts) => {
          const m = (opts && opts.method) || 'GET'; erg.rufe.push(m + ' ' + path);
          if (m === 'GET' && /user_gardens\?user_id/.test(path)) {
            if (wechsel) { localStorage.removeItem('gs_garden_plans'); return GEWECHSELT; }   // das Abmelden raeumt den Speicher von A
            return { data: null, error: { message: 'Failed to fetch', status: 0 } };
          }
          return { data: [], error: null };
        };
      };
      const fenster = () => { const m = document.getElementById('modal-saved-plans'); return m ? (m.textContent || '') : null; };
      const weg = () => { const m = document.getElementById('modal-saved-plans'); if (m) m.remove(); };
      try {
        weg(); localStorage.setItem('gs_garden_plans', JSON.stringify([PA])); stellen(true);
        await gsPPopenSavedPlans();
        const L = JSON.parse(localStorage.getItem('gs_garden_plans') || '[]') || [];
        const f = fenster(); weg();
        if (L.some(x => x && x.id === 'plan_a')) return { ok: false, warum: 'Oeffnen: der Plan von A steht nach dem Wechsel im Speicher (von B)' };
        if (f !== null && /Plan von A/.test(f)) return { ok: false, warum: 'Oeffnen: das Fenster zeigt der naechsten Person den Plan von A' };
        // Gegenrichtung: Netzfehler ohne Wechsel → die lokale Liste bleibt und wird gezeigt
        localStorage.setItem('gs_garden_plans', JSON.stringify([PA])); stellen(false);
        await gsPPopenSavedPlans();
        const L2 = JSON.parse(localStorage.getItem('gs_garden_plans') || '[]') || [];
        const f2 = fenster(); weg();
        if (!L2.some(x => x && x.id === 'plan_a') || f2 === null || !/Plan von A/.test(f2)) return { ok: false, warum: 'Gegenrichtung (Netzfehler, kein Wechsel): ' + JSON.stringify({ lokal: L2.length, fenster: f2 === null ? null : f2.slice(0, 60) }) };
        // Loeschen und Umbenennen nach einem Wechsel
        for (const [n, tun] of [['Loeschen', () => gsPPdeletePlan('plan_a')], ['Umbenennen', () => gsPPrenamePlan('plan_a')]]) {
          weg(); localStorage.setItem('gs_garden_plans', JSON.stringify([PA])); stellen(true);
          await tun();
          const f3 = fenster(); weg();
          const posts = erg.rufe.filter(x => /^POST .*user_gardens/.test(x));
          if (posts.length || erg.meldungen.length || f3 !== null) return { ok: false, warum: n + ' nach dem Wechsel: ' + JSON.stringify({ posts: posts.length, meldungen: erg.meldungen, fenster: f3 === null ? null : f3.slice(0, 60) }) };
        }
        return { ok: true, info: 'Oeffnen nach Wechsel → nichts von A im Speicher, kein Fenster · Netzfehler ohne Wechsel → lokale Liste gezeigt · Loeschen/Umbenennen nach Wechsel → kein POST, keine Meldung, kein Fenster' };
      } finally { weg(); localStorage.removeItem('gs_garden_plans'); window.showProfileToast = echt.toast; window.sbIsLoggedIn = echt.login; window.sbFetch = echt.fetch; gsStore.get = echt.get; window.gsConfirmModal = echt.confirm; window.gsPromptModal = echt.prompt; window.gsCollectionsAutoVacuumDebounced = echt.vac; }
    },
  },
  {
    // v32.64: Pausieren — der Zustand liegt beim Server; 0 Zeilen sind kein Pausieren.
    name: 'Gerät pausieren (gsGeraetPausieren → devices PATCH)',
    lauf: async () => {
      const erg = { rufe: [], meldungen: [] };
      const echtToast = window.gsToast, echtGet = window.gsStore && gsStore.get, echtLogin = window.sbIsLoggedIn, echtFetch = window.sbFetch;
      window.gsToast = m => erg.meldungen.push(String(m));
      window.gsStore = window.gsStore || {}; gsStore.get = (k, d) => (k === 'gs_sb_uid' ? '00000000-0000-0000-0000-000000000001' : (echtGet ? echtGet(k, d) : d));
      window.sbIsLoggedIn = () => true;
      if (typeof gsGeraetPausieren !== 'function') return { ok: false, warum: 'gsGeraetPausieren fehlt' };
      const g = gsGeraetAnlegen({ kind: 'gs_sensor', name: 'Prüfstand Pause' });
      if (!g) return { ok: false, warum: 'Gerät nicht angelegt' };
      try {
        window.sbFetch = async (path, opts) => ({ data: [{ id: opts && opts.body ? JSON.parse(opts.body).id : 'x' }], error: null });
        const k = await gsGeraetKoppeln(g.id); if (!k.ok) return { ok: false, warum: 'Koppeln: ' + JSON.stringify(k) };
        _gsMwTokenFertig(g.id);
        // Fall 1: Ablehnung → nicht pausiert, gesagt
        window.sbFetch = async (path) => { erg.rufe.push(path); return { data: null, error: { message: 'permission denied' } }; };
        let a = await gsGeraetPausieren(g.id, true);
        if (!erg.rufe.some(p => /\/devices\?id=eq\./.test(p))) return { ok: false, warum: 'ruft devices gar nicht auf' };
        if (a.ok || gsGeraete().find(x => x.id === g.id).status === 'paused' || !erg.meldungen.some(m => /Nicht pausiert/.test(m))) return { ok: false, warum: 'Ablehnung: ' + JSON.stringify({ a, meldungen: erg.meldungen }) };
        // Fall 2: leer (RLS still) → ebenso
        erg.meldungen.length = 0; window.sbFetch = async () => ({ data: [], error: null });
        a = await gsGeraetPausieren(g.id, true);
        if (a.ok || gsGeraete().find(x => x.id === g.id).status === 'paused' || !erg.meldungen.some(m => /Nicht pausiert/.test(m))) return { ok: false, warum: '0 Zeilen gelten als pausiert: ' + JSON.stringify(a) };
        // Fall 3: bestaetigt → paused, still
        erg.meldungen.length = 0; window.sbFetch = async (path, opts) => ({ data: [{ id: 'x', status: JSON.parse(opts.body).status }], error: null });
        a = await gsGeraetPausieren(g.id, true);
        if (!a.ok || gsGeraete().find(x => x.id === g.id).status !== 'paused' || erg.meldungen.length) return { ok: false, warum: 'Bestätigung: ' + JSON.stringify({ a, meldungen: erg.meldungen }) };
        return { ok: true, info: 'Ablehnung → nicht pausiert, gesagt · 0 Zeilen → ebenso · Bestätigung → paused, still' };
      } finally { gsGeraetLoeschen(g.id); window.gsToast = echtToast; if (echtGet) gsStore.get = echtGet; window.sbIsLoggedIn = echtLogin; window.sbFetch = echtFetch; }
    },
  },
  {
    // v32.63: Regel eines gekoppelten Geraets auf den Server — 0 Zeilen sind keine Regel dort,
    // und die App sagt es (und meldet solange selbst).
    name: 'Regel hochladen (_gsRegelHochladen → device_rules)',
    lauf: async () => {
      const erg = { rufe: [], meldungen: [] };
      const echtToast = window.gsToast, echtGet = window.gsStore && gsStore.get, echtLogin = window.sbIsLoggedIn, echtFetch = window.sbFetch;
      window.gsToast = m => erg.meldungen.push(String(m));
      window.gsStore = window.gsStore || {}; gsStore.get = (k, d) => (k === 'gs_sb_uid' ? '00000000-0000-0000-0000-000000000001' : (echtGet ? echtGet(k, d) : d));
      window.sbIsLoggedIn = () => true;
      if (typeof _gsRegelHochladen !== 'function') return { ok: false, warum: '_gsRegelHochladen fehlt' };
      const g = gsGeraetAnlegen({ kind: 'gs_sensor', name: 'Prüfstand Regel' });
      if (!g) return { ok: false, warum: 'Gerät nicht angelegt' };
      try {
        window.sbFetch = async (path, opts) => ({ data: [{ id: JSON.parse(opts.body).id }], error: null });
        const k = await gsGeraetKoppeln(g.id); if (!k.ok) return { ok: false, warum: 'Koppeln: ' + JSON.stringify(k) };
        _gsMwTokenFertig(g.id);
        window.sbFetch = async () => ({ data: [], error: null });
        const r = gsRegelAnlegen({ geraet_id: g.id, metric: 'soil_moisture', op: 'below', threshold: 30 });
        await new Promise(res => setTimeout(res, 40));
        // Fall 1: Server lehnt ab → nur in der App, gesagt
        erg.meldungen.length = 0;
        window.sbFetch = async (path) => { erg.rufe.push(path); return { data: null, error: { message: 'permission denied' } }; };
        let a = await _gsRegelHochladen(r);
        if (!erg.rufe.some(p => /device_rules$/.test(p))) return { ok: false, warum: 'ruft device_rules gar nicht auf' };
        if (a.ok || gsRegeln().find(x => x.id === r.id).cloud_ok !== false || !erg.meldungen.some(m => /nur in der App/.test(m))) return { ok: false, warum: 'Ablehnung: ' + JSON.stringify({ a, meldungen: erg.meldungen }) };
        // Fall 2: Server antwortet LEER (RLS still) → ebenso
        erg.meldungen.length = 0;
        window.sbFetch = async () => ({ data: [], error: null });
        a = await _gsRegelHochladen(r);
        if (a.ok || gsRegeln().find(x => x.id === r.id).cloud_ok !== false || !erg.meldungen.some(m => /nur in der App/.test(m))) return { ok: false, warum: '0 Zeilen gelten als Regel auf dem Server: ' + JSON.stringify(a) };
        // Fall 3: Server bestaetigt → cloud_ok, still
        erg.meldungen.length = 0;
        window.sbFetch = async (path, opts) => ({ data: [{ id: JSON.parse(opts.body).id }], error: null });
        a = await _gsRegelHochladen(r);
        if (!a.ok || gsRegeln().find(x => x.id === r.id).cloud_ok !== true || erg.meldungen.length) return { ok: false, warum: 'Bestätigung: ' + JSON.stringify({ a, meldungen: erg.meldungen }) };
        return { ok: true, info: 'Ablehnung → nur in der App, gesagt · 0 Zeilen → ebenso · Bestätigung → cloud_ok, still' };
      } finally { gsGeraetLoeschen(g.id); window.gsToast = echtToast; if (echtGet) gsStore.get = echtGet; window.sbIsLoggedIn = echtLogin; window.sbFetch = echtFetch; }
    },
  },
  {
    // v32.62: Koppeln — der Server legt die Geraetezeile an (upsert). 0 Zeilen
    // (RLS still) sind keine Kopplung; das Token darf nie in den Speicher.
    name: 'Gerät koppeln (gsGeraetKoppeln → devices)',
    lauf: async () => {
      const erg = { rufe: [], meldungen: [] };
      const echtToast = window.gsToast, echtGet = window.gsStore && gsStore.get, echtLogin = window.sbIsLoggedIn, echtFetch = window.sbFetch;
      window.gsToast = m => erg.meldungen.push(String(m));
      window.gsStore = window.gsStore || {}; gsStore.get = (k, d) => (k === 'gs_sb_uid' ? '00000000-0000-0000-0000-000000000001' : (echtGet ? echtGet(k, d) : d));
      window.sbIsLoggedIn = () => true;
      if (typeof gsGeraetKoppeln !== 'function') return { ok: false, warum: 'gsGeraetKoppeln fehlt' };
      const g = gsGeraetAnlegen({ kind: 'gs_sensor', name: 'Prüfstand Sensor' });
      if (!g) return { ok: false, warum: 'Gerät nicht angelegt' };
      try {
        // Fall 1: Server lehnt ab → nicht gekoppelt, gesagt
        window.sbFetch = async (path) => { erg.rufe.push(path); return { data: null, error: { message: 'permission denied' } }; };
        let r = await gsGeraetKoppeln(g.id);
        if (!erg.rufe.some(p => /\/devices$/.test(p))) return { ok: false, warum: 'ruft devices gar nicht auf' };
        if (r.ok || gsGeraete().find(x => x.id === g.id).cloud_id) return { ok: false, warum: 'Ablehnung gilt als Kopplung' };
        if (!erg.meldungen.some(m => /Nicht gekoppelt/.test(m))) return { ok: false, warum: 'Ablehnung ohne Wort: ' + JSON.stringify(erg.meldungen) };
        // Fall 2: Server antwortet LEER (RLS still) → ebenso
        erg.meldungen.length = 0;
        window.sbFetch = async () => ({ data: [], error: null });
        r = await gsGeraetKoppeln(g.id);
        if (r.ok || gsGeraete().find(x => x.id === g.id).cloud_id || !erg.meldungen.some(m => /Nicht gekoppelt/.test(m))) return { ok: false, warum: '0 Zeilen gelten als Kopplung: ' + JSON.stringify(r) };
        // Fall 3: Server bestaetigt → gekoppelt, Token in der Antwort, nicht im Speicher
        erg.meldungen.length = 0;
        window.sbFetch = async (path, opts) => ({ data: [{ id: JSON.parse(opts.body).id }], error: null });
        r = await gsGeraetKoppeln(g.id);
        const gl = gsGeraete().find(x => x.id === g.id);
        if (!r.ok || !r.token || !gl.cloud_id) return { ok: false, warum: 'Bestätigung: ' + JSON.stringify(r) };
        if (erg.meldungen.some(m => /Nicht gekoppelt/.test(m))) return { ok: false, warum: 'Absage trotz Bestätigung' };
        if (JSON.stringify(localStorage).indexOf(r.token) >= 0) return { ok: false, warum: 'das Token liegt im Speicher' };
        return { ok: true, info: 'Ablehnung → nicht gekoppelt, gesagt · 0 Zeilen → nicht gekoppelt · Bestätigung → gekoppelt, Token nur in der Antwort' };
      } finally { gsGeraetLoeschen(g.id); window.gsToast = echtToast; if (echtGet) gsStore.get = echtGet; window.sbIsLoggedIn = echtLogin; window.sbFetch = echtFetch; }
    },
  },
  {
    // v32.27: Der teuerste Fund dieser Ecke. Die Korrektur ging fire-and-forget
    // hinaus, danach kam BEDINGUNGSLOS „🙏 Danke für die Korrektur!". Wurde sie
    // abgewiesen, lag sie in einer Liste, die niemand sendet — und die
    // Offline-Warteschlange versprach „wird beim nächsten Login synchronisiert",
    // obwohl es keinen Flush gab und ihre Sätze eine Spalte trugen, die es in
    // `scan_corrections` nicht gibt.
    name: 'Arten-Korrektur (gsSubmitScanMistake → scan_corrections)',
    lauf: async () => {
      const erg = { rufe: [], meldungen: [] };
      window.showProfileToast = m => erg.meldungen.push(typeof m === 'string' ? m : (m && ((m.title || '') + ' ' + (m.body || ''))));
      window.closeModal = () => {};
      window.gsStore = window.gsStore || {};
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? '00000000-0000-0000-0000-000000000001' : d);
      window.sbIsLoggedIn = () => true;
      if (typeof gsSubmitScanMistake !== 'function') return { ok: false, warum: 'gsSubmitScanMistake fehlt' };

      // Das Formular stellen, das die Funktion liest.
      window._lastScanResult = { name: 'Bärlauch', latin: 'Allium ursinum', confidence: 71, _ctx: { q: 1 } };
      const feld = (id, v) => {
        let e = document.getElementById(id);
        if (!e) { e = document.createElement('input'); e.id = id; document.body.appendChild(e); }
        e.value = v;
      };
      const fuellen = () => { feld('scan-fix-name', 'Maiglöckchen'); feld('scan-fix-latin', 'Convallaria majalis'); feld('scan-fix-note', 'Blatt riecht nicht nach Lauch'); };

      // Fall 1: Server lehnt ab → KEIN Dank, und der Satz wartet.
      localStorage.removeItem('gs_scan_corrections_queue');
      erg.meldungen.length = 0;
      window.sbFetch = async (path) => { erg.rufe.push(path); return { data: null, error: { message: 'permission denied' } }; };
      fuellen(); await gsSubmitScanMistake();
      if (!erg.rufe.some(p => /scan_corrections/.test(p))) return { ok: false, warum: 'ruft scan_corrections gar nicht auf' };
      if (erg.meldungen.some(m => /Danke für die Korrektur/i.test(m || ''))) return { ok: false, warum: 'dankt, obwohl der Server ablehnt' };
      let q = JSON.parse(localStorage.getItem('gs_scan_corrections_queue') || '[]');
      if (q.length !== 1) return { ok: false, warum: 'die abgelehnte Korrektur wartet nirgends (' + q.length + ')' };
      if (!('user_name' in q[0]) || 'correct_name' in q[0]) return { ok: false, warum: 'die Warteschlange trägt Spalten, die es in scan_corrections nicht gibt' };

      // Fall 2: LEERE Antwort ohne Fehler (der RLS-Fall) → ebenfalls kein Dank.
      erg.meldungen.length = 0;
      window.sbFetch = async () => ({ data: [], error: null });
      fuellen(); await gsSubmitScanMistake();
      if (erg.meldungen.some(m => /Danke für die Korrektur/i.test(m || ''))) return { ok: false, warum: 'wertet eine LEERE Antwort als Erfolg' };

      // Fall 3: echte Antwort → Dank, und nichts Neues in der Warteschlange.
      erg.meldungen.length = 0;
      const vorher = JSON.parse(localStorage.getItem('gs_scan_corrections_queue') || '[]').length;
      window.sbFetch = async () => ({ data: [{ id: 'sc-1' }], error: null });
      fuellen(); await gsSubmitScanMistake();
      if (!erg.meldungen.some(m => /Danke für die Korrektur/i.test(m || ''))) return { ok: false, warum: 'meldet den Erfolg nicht' };
      if (JSON.parse(localStorage.getItem('gs_scan_corrections_queue') || '[]').length !== vorher) return { ok: false, warum: 'reiht auch bei Erfolg ein' };

      // Fall 4: der Flush, den es nie gab. Was ankommt, verschwindet; was
      // abgelehnt wird, BLEIBT — sonst wäre die Korrektur endgültig weg.
      if (typeof gsFlushKorrekturen !== 'function') return { ok: false, warum: 'gsFlushKorrekturen fehlt — die Warteschlange wird nie gesendet' };
      window.sbFetch = async () => ({ data: null, error: { message: 'nein' } });
      const offen = JSON.parse(localStorage.getItem('gs_scan_corrections_queue') || '[]').length;
      await gsFlushKorrekturen();
      if (JSON.parse(localStorage.getItem('gs_scan_corrections_queue') || '[]').length !== offen) return { ok: false, warum: 'der Flush verwirft, was der Server ablehnt' };
      window.sbFetch = async () => ({ data: [{ id: 'sc-2' }], error: null });
      const raus = await gsFlushKorrekturen();
      if (raus !== offen) return { ok: false, warum: 'der Flush übermittelt nicht alles (' + raus + ' von ' + offen + ')' };
      if (JSON.parse(localStorage.getItem('gs_scan_corrections_queue') || '[]').length !== 0) return { ok: false, warum: 'der Flush räumt das Übermittelte nicht weg' };
      return { ok: true, info: 'Ablehnung, leere Antwort, Erfolg und Flush jeweils richtig' };
    },
  },
  {
    name: 'Experten-Antrag (gsSubmitExpertApplication → feedback_items)',
    lauf: async () => {
      const setz = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
      const erg = { rufe: [], meldungen: [] };
      window.showProfileToast = m => erg.meldungen.push(typeof m === 'string' ? m : (m && (m.title + ' ' + (m.body || ''))));
      window.closeModal = () => {};
      window.gsStore = window.gsStore || {};
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? '00000000-0000-0000-0000-000000000001' : d);
      if (typeof gsOpenExpertApplication !== 'function') return { ok: false, warum: 'Formular-Funktion fehlt' };
      window._sbProfile = { id: 'x' };
      gsOpenExpertApplication();
      setz('exp-bio', 'Botaniker seit fünfzehn Jahren, Schwerpunkt Alpenflora und Pilzkunde.');
      setz('exp-dips', 'Dipl. Biologe Uni Zürich 2010');

      // Fall 1: der Server lehnt ab → KEIN Erfolg, KEIN lokaler Beleg.
      localStorage.removeItem('gs_expert_application');
      window.sbFetch = async (path, opts) => { erg.rufe.push(path); return { data: null, error: { message: 'permission denied' } }; };
      await gsSubmitExpertApplication();
      if (!erg.rufe.some(p => /feedback_items/.test(p))) return { ok: false, warum: 'ruft feedback_items gar nicht auf' };
      if (erg.meldungen.some(m => /übermittelt$|✅ Antrag übermittelt/.test(m || ''))) return { ok: false, warum: 'meldet Erfolg, obwohl der Server ablehnt' };
      if (localStorage.getItem('gs_expert_application')) return { ok: false, warum: 'legt einen Beleg an, obwohl nichts übermittelt wurde' };

      // Fall 2: leere Antwort ohne Fehler → ebenfalls KEIN Erfolg.
      erg.meldungen.length = 0;
      window.sbFetch = async () => ({ data: [], error: null });
      await gsSubmitExpertApplication();
      if (localStorage.getItem('gs_expert_application')) return { ok: false, warum: 'wertet eine LEERE Antwort als Erfolg' };

      // Fall 3: echte Antwort → Beleg und Erfolgsmeldung.
      erg.meldungen.length = 0;
      window.sbFetch = async () => ({ data: [{ id: 'fb-1' }], error: null });
      await gsSubmitExpertApplication();
      const beleg = JSON.parse(localStorage.getItem('gs_expert_application') || 'null');
      if (!beleg || beleg.status !== 'submitted') return { ok: false, warum: 'kein Beleg nach erfolgreicher Übermittlung' };
      if (!erg.meldungen.some(m => /übermittelt/i.test(m || ''))) return { ok: false, warum: 'meldet den Erfolg nicht' };
      return { ok: true, info: 'Ablehnung, leere Antwort und Erfolg jeweils richtig' };
    },
  },
  {
    name: 'Rolle vergeben — durch das ECHTE Nutzer-Detail (gsAdminOpenUserDetail → gsAdminRolleSetzen → RPC fn_assign_role)',
    lauf: async () => {
      // v32.84: Dieser Fall hat sich sein `<select id="admin-expert-select">`
      // frueher SELBST in die Seite gelegt und dann `gsAdminSetExpertLevel`
      // gerufen — und war gruen, waehrend die App dieses Element NIRGENDS
      // rendert und die Funktion keinen einzigen Aufrufer hatte. Ein
      // Pruefstand, der den Zustand herstellt, den die App schuldig bleibt,
      // misst sich selbst. Jetzt wird das Fenster wirklich geoeffnet und der
      // Knopf wirklich gedrueckt.
      const erg = { rufe: [], meldungen: [] };
      window.showProfileToast = m => erg.meldungen.push(typeof m === 'string' ? m : (m && (m.title + ' ' + (m.body || ''))));
      window.gsToast = m => erg.meldungen.push(typeof m === 'string' ? m : '');
      window.closeModal = () => {};
      window.openAdminPanel = () => {};
      window.gsConfirmModal = async () => true;
      window.gsIsAdmin = () => true;
      window.gsStore = window.gsStore || {};
      gsStore.get = (k, d) => (k === 'gs_sb_token' ? 'tok' : (k === 'gs_sb_uid' ? 'admin-uid' : d));
      gsStore.set = () => {};
      const detail = { profile: { id: 'u1', email: 'a@b.ch', role: 'user', tier: 'free' }, subscription: null, counts: {} };

      // Fall 1: die RPC lehnt ab (so meldet sie „Only admins can assign roles").
      window.sbFetch = async (path, opts) => {
        erg.rufe.push((opts && opts.method || 'GET') + ' ' + path);
        if (/rpc\/fn_assign_role/.test(path)) return { data: null, error: { message: 'Only admins can assign roles' } };
        return { data: detail, error: null };
      };
      await gsAdminOpenUserDetail('u1');
      const sel = document.getElementById('admin-role-select');
      if (!sel) return { ok: false, warum: 'das Nutzer-Detail rendert keine Rollen-Auswahl — Experte/Mitarbeiter/Admin waeren nicht vergebbar' };
      const opts = Array.from(sel.options).map(o => o.value);
      if (!['user', 'expert', 'staff', 'admin'].every(r => opts.includes(r)))
        return { ok: false, warum: 'Rollen fehlen in der Auswahl: ' + JSON.stringify(opts) };
      if (opts.includes('banned'))
        return { ok: false, warum: 'Sperren gehoert zum eigenen Knopf, nicht zusaetzlich in die Auswahl (zwei Wege zum selben Zustand)' };
      if (sel.value !== 'user') return { ok: false, warum: 'die aktuelle Rolle ist nicht vorausgewaehlt: ' + sel.value };
      sel.value = 'expert';
      const notiz = document.getElementById('admin-role-note');
      if (!notiz) return { ok: false, warum: 'kein Begruendungs-Feld' };
      notiz.value = 'Dipl. Botanikerin';
      await gsAdminRolleSetzen('u1');
      if (!erg.rufe.some(r => /rpc\/fn_assign_role/.test(r)))
        return { ok: false, warum: 'geht nicht ueber fn_assign_role — ein direkter PATCH umgeht Audit-Log, Benachrichtigung und die Letzter-Admin-Sperre' };
      if (erg.meldungen.some(m => /^✅/.test(m || ''))) return { ok: false, warum: 'meldet Erfolg, obwohl die RPC ablehnt' };

      // Fall 2: die RPC bestaetigt — id, Rolle UND Begruendung muessen ankommen.
      erg.meldungen.length = 0; erg.rufe.length = 0;
      let gesendet = null;
      window.sbFetch = async (path, opts) => {
        erg.rufe.push((opts && opts.method || 'GET') + ' ' + path);
        if (/rpc\/fn_assign_role/.test(path)) {
          gesendet = JSON.parse(opts.body || '{}');
          if (gesendet._user_id !== 'u1') return { data: null, error: { message: 'falsche id: ' + gesendet._user_id } };
          if (gesendet._role !== 'expert') return { data: null, error: { message: 'falsche Rolle: ' + gesendet._role } };
          return { data: { ok: true, old_role: 'user', new_role: 'expert' }, error: null };
        }
        return { data: detail, error: null };
      };
      await gsAdminOpenUserDetail('u1');
      const sel2 = document.getElementById('admin-role-select');
      sel2.value = 'expert';
      document.getElementById('admin-role-note').value = 'Dipl. Botanikerin';
      await gsAdminRolleSetzen('u1');
      if (!erg.meldungen.some(m => /^✅/.test(m || ''))) return { ok: false, warum: 'meldet keinen Erfolg: ' + erg.meldungen.join(' | ') };
      if (!gesendet || gesendet._note !== 'Dipl. Botanikerin')
        return { ok: false, warum: 'die Begruendung kommt nicht am Server an: ' + JSON.stringify(gesendet && gesendet._note) };

      // Fall 3: ein gesperrter Nutzer bekommt KEINE Rollen-Auswahl (Entsperren zuerst).
      detail.profile.role = 'banned';
      await gsAdminOpenUserDetail('u1');
      if (document.getElementById('admin-role-select'))
        return { ok: false, warum: 'gesperrter Nutzer zeigt trotzdem eine Rollen-Auswahl' };
      detail.profile.role = 'user';
      return { ok: true, info: 'Auswahl im echten Fenster (user/expert/staff/admin, ohne banned) · Ablehnung gemeldet · Erfolg mit Begruendung ueber die RPC · gesperrt → keine Auswahl' };
    },
  },
  {
    name: 'Arten-Korrektur (gsKorrekturSenden → feedback_items)',
    lauf: async () => {
      const erg = { rufe: [], meldungen: [] };
      window.showProfileToast = m => erg.meldungen.push(typeof m === 'string' ? m : (m && (m.title + ' ' + (m.body || ''))));
      window.closeModal = () => {};
      window.gsStore = window.gsStore || {};
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? '00000000-0000-0000-0000-000000000001' : d);
      const art = (window.DB || []).filter(x => x && x.lat === 'Allium ursinum')[0];
      if (!art) return { ok: false, warum: 'Testart nicht in der Artenliste' };

      if (typeof gsKorrekturOeffnen !== 'function') return { ok: false, warum: 'gsKorrekturOeffnen fehlt' };
      gsKorrekturOeffnen(art.id);
      const feld = document.getElementById('korr-feld');
      const txt = document.getElementById('korr-text');
      const q = document.getElementById('korr-quelle');
      if (!feld || !txt || !q) return { ok: false, warum: 'das Formular hat sich nicht aufgebaut' };

      // Zu kurzer Text → gar kein Serveraufruf.
      txt.value = 'zu kurz';
      window.sbFetch = async p => { erg.rufe.push(p); return { data: [{ id: 'x' }], error: null }; };
      await gsKorrekturSenden(art.id);
      if (erg.rufe.length) return { ok: false, warum: 'schickt einen 7-Zeichen-Text an den Server' };

      txt.value = 'Die Blütezeit ist Mai bis Juli, nicht April bis Juni.';
      feld.value = 'saison';
      q.value = 'nicht-mal-eine-adresse';
      await gsKorrekturSenden(art.id);
      if (erg.rufe.length) return { ok: false, warum: 'nimmt eine Quelle an, die keine Adresse ist' };

      q.value = 'https://www.infoflora.ch/de/flora/allium-ursinum.html';
      // Fall 1: leere Antwort ohne Fehler → KEIN Erfolg.
      erg.meldungen.length = 0;
      window.sbFetch = async p => { erg.rufe.push(p); return { data: [], error: null }; };
      await gsKorrekturSenden(art.id);
      if (!erg.rufe.some(p => /feedback_items/.test(p))) return { ok: false, warum: 'ruft feedback_items nicht auf' };
      if (erg.meldungen.some(m => /^✅|Danke/.test(m || ''))) return { ok: false, warum: 'wertet eine LEERE Antwort als Erfolg' };

      // Fall 2: echte Antwort → Erfolg, und der context trägt Art + Beleg.
      erg.meldungen.length = 0;
      let gesendet = null;
      window.sbFetch = async (p, o) => { gesendet = JSON.parse(o.body || '{}'); return { data: [{ id: 'fb-9' }], error: null }; };
      await gsKorrekturSenden(art.id);
      if (!erg.meldungen.some(m => /Danke/.test(m || ''))) return { ok: false, warum: 'meldet keinen Erfolg: ' + erg.meldungen.join(' | ') };
      if (!gesendet || gesendet.kind !== 'species_correction') return { ok: false, warum: 'falsche Art: ' + (gesendet && gesendet.kind) };
      const c = gesendet.context || {};
      if (c.species_id !== art.id) return { ok: false, warum: 'die Art fehlt im context' };
      if (c.feld !== 'saison') return { ok: false, warum: 'der Bereich fehlt: ' + c.feld };
      if (!/infoflora/.test(c.quelle || '')) return { ok: false, warum: 'der Beleg fehlt' };
      return { ok: true, info: 'kurz→still, krumme Quelle→still, leer→kein Erfolg, echt→' + c.species_name + '/' + c.feld };
    },
  },
  {
    name: 'Arten-Korrektur ist in der Feedback-Liste erkennbar',
    lauf: () => {
      const fb = {
        id: 'f1', type: 'species_correction', title: 'x', body: 'Blütezeit stimmt nicht',
        context: { species_name: 'Bärlauch', species_lat: 'Allium ursinum', feld: 'saison',
                   quelle: 'https://www.infoflora.ch/x', ungeprueft: true },
        votes: { up: 0, down: 0 }, date: '2026-09-02', ts: Date.now(), ki_status: 'pending',
      };
      // `feedbackItems` ist mit `let` deklariert und liegt damit NICHT auf
      // `window` — ein `window.feedbackItems = …` erreicht die Funktion nicht.
      // Blosse Zuweisung greift auf die äussere Bindung durch.
      feedbackItems = [fb];
      const el = document.getElementById('feedback-list');
      if (!el) return { ok: false, warum: 'keine Feedback-Liste im Dokument' };
      window._gsFbFilterType = 'all';
      renderFeedback();
      const t = el.textContent || '';
      if (!/Arten-Korrektur/.test(t)) return { ok: false, warum: 'wird nicht als Arten-Korrektur bezeichnet' };
      if (!/Bärlauch/.test(t)) return { ok: false, warum: 'die Art steht nicht da — die Meldung wäre wertlos' };
      if (!/infoflora/.test(t)) return { ok: false, warum: 'der Beleg steht nicht da' };
      if (!/ungeprüft/.test(t)) return { ok: false, warum: 'dass der Eintrag ungeprüft ist, steht nicht da' };
      return { ok: true, info: 'Art, Bereich, Beleg und Ungeprüft-Hinweis sichtbar' };
    },
  },
  {
    name: 'Keine KI-Bewertung für Korrekturen und Bewerbungen',
    lauf: async () => {
      if (typeof _gsFeedbackTriageOne !== 'function') return { ok: false, warum: 'Triage-Funktion fehlt' };
      let gefragt = 0;
      window.callAI = async () => { gefragt++; return '{"status":"rejected","priority":1,"effort":"low","category":"andere","rationale":"x","action":""}'; };
      const mach = t => _gsFeedbackTriageOne({ type: t, title: 'x', body: 'Die Blütezeit ist Mai bis Juli, nicht April bis Juni.' });

      const korr = await mach('species_correction');
      if (korr) return { ok: false, warum: 'bewertet eine Arten-Korrektur wie einen Produkt-Vorschlag' };
      const bew = await mach('expert_application');
      if (bew) return { ok: false, warum: 'bewertet eine Bewerbung wie einen Produkt-Vorschlag' };
      if (gefragt) return { ok: false, warum: 'fragt die KI trotzdem (' + gefragt + '×) — kostet Kontingent für nichts' };

      // Gegenprobe: eine echte Idee wird weiterhin bewertet.
      const idee = await mach('idea');
      if (!idee) return { ok: false, warum: 'bewertet auch eine normale Idee nicht mehr' };
      if (gefragt !== 1) return { ok: false, warum: 'die KI wurde ' + gefragt + '× gefragt statt einmal' };
      return { ok: true, info: 'Korrektur und Bewerbung übersprungen, Idee bewertet' };
    },
  },
  {
    name: 'Experten-Haken liest die Rolle, nicht die tote Spalte',
    lauf: async () => {
      if (typeof gsIsVerifiedExpert !== 'function') return { ok: false, warum: 'Funktion fehlt' };
      window.gsIsAdmin = () => false;
      if (gsIsVerifiedExpert({ role: 'user' })) return { ok: false, warum: 'gibt jedem Nutzer den grünen Haken' };
      if (!gsIsVerifiedExpert({ role: 'expert' })) return { ok: false, warum: 'ein Experte bekommt keinen Haken — genau der Fehler bis v31.94' };
      if (!gsIsVerifiedExpert({ role: 'admin' })) return { ok: false, warum: 'ein Admin bekommt keinen Haken' };
      const info = gsGetExpertInfo({ role: 'expert' });
      if (!info || !/Experte/.test(info.label || '')) return { ok: false, warum: 'falsche Bezeichnung: ' + (info && info.label) };
      return { ok: true, info: 'user=nein, expert=ja (' + info.label + '), admin=ja' };
    },
  },
  {
    // v33.03: `await sbSaveProfile(...)` ohne Blick auf die Antwort, danach
    // „✅ Name aktualisiert!" — bei einer von RLS abgewiesenen Zeile (0 Daten,
    // KEIN Fehler) hiess das: Erfolg fuer nichts.
    name: 'Name aendern (profEditName → profiles POST)',
    lauf: async () => {
      const erg = { meldungen: [] };
      const echtToast = window.showProfileToast, echtPrompt = window.gsPromptModal, echtFetch = window.sbFetch,
            echtRender = window.renderProfileLoggedIn, echtBar = window.updateMenuProfileBar, echtGet = gsStore.get;
      window.showProfileToast = m => erg.meldungen.push(typeof m === 'string' ? m : ((m && m.title) + ' ' + (m && m.body)));
      window.gsPromptModal = async () => 'Neuer Prüfname';
      window.renderProfileLoggedIn = () => {}; window.updateMenuProfileBar = () => {};
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? '00000000-0000-0000-0000-000000000001' : echtGet.call(gsStore, k, d));
      if (typeof profEditName !== 'function') return { ok: false, warum: 'profEditName fehlt' };
      const lokal = () => localStorage.getItem('gs_sb_display_name');
      try {
        localStorage.removeItem('gs_sb_display_name');
        window.sbFetch = async () => ({ data: null, error: { message: 'permission denied for table profiles' } });
        await profEditName();
        if (lokal() || !erg.meldungen.some(m => /Name nicht gespeichert/.test(m))) return { ok: false, warum: 'Ablehnung: ' + JSON.stringify({ lokal: lokal(), meldungen: erg.meldungen }) };

        erg.meldungen.length = 0; localStorage.removeItem('gs_sb_display_name');
        window.sbFetch = async () => ({ data: [], error: null });   // RLS: 0 Zeilen, kein Fehler
        await profEditName();
        if (lokal() || !erg.meldungen.some(m => /Name nicht gespeichert/.test(m))) return { ok: false, warum: '0 Zeilen: ' + JSON.stringify({ lokal: lokal(), meldungen: erg.meldungen }) };

        erg.meldungen.length = 0; localStorage.removeItem('gs_sb_display_name');
        window.sbFetch = async () => ({ data: [{ id: 'u1', display_name: 'Neuer Prüfname' }], error: null });
        await profEditName();
        if (lokal() !== 'Neuer Prüfname' || !erg.meldungen.some(m => /Name aktualisiert/.test(m))) return { ok: false, warum: 'Bestaetigung: ' + JSON.stringify({ lokal: lokal(), meldungen: erg.meldungen }) };
        return { ok: true, info: 'Ablehnung → nichts lokal, „Name nicht gespeichert" · 0 Zeilen → ebenso · Bestaetigung → lokal + „aktualisiert"' };
      } finally {
        try { localStorage.removeItem('gs_sb_display_name'); } catch (_) {}
        gsStore.get = echtGet; window.showProfileToast = echtToast; window.gsPromptModal = echtPrompt;
        window.sbFetch = echtFetch; window.renderProfileLoggedIn = echtRender; window.updateMenuProfileBar = echtBar;
      }
    },
  },
  {
    // v33.03: „✅ Avatar gespeichert!" stand VOR dem Serveraufruf; das .catch()
    // daran war tot (sbFetch wirft nie). Optimistisch anzeigen bleibt richtig —
    // aber der Zustand DAVOR muss zurueckkommen, wenn der Server Nein sagt (v32.82).
    name: 'Avatar wechseln (profSetAvatar → profiles POST, optimistisch mit Ruecknahme)',
    lauf: async () => {
      const erg = { meldungen: [] };
      const echtToast = window.showProfileToast, echtFetch = window.sbFetch, echtRender = window.renderProfileLoggedIn,
            echtLogin = window.sbIsLoggedIn, echtGet = gsStore.get;
      window.showProfileToast = m => erg.meldungen.push(typeof m === 'string' ? m : ((m && m.title) + ' ' + (m && m.body)));
      window.renderProfileLoggedIn = () => {}; window.sbIsLoggedIn = () => true;
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? '00000000-0000-0000-0000-000000000001' : echtGet.call(gsStore, k, d));
      if (typeof profSetAvatar !== 'function') return { ok: false, warum: 'profSetAvatar fehlt' };
      // Die Anzeige, die zurueckgenommen werden muss, muss es auch geben.
      let el = document.getElementById('menu-avatar-display');
      const selbstGebaut = !el;
      if (selbstGebaut) { el = document.createElement('div'); el.id = 'menu-avatar-display'; document.body.appendChild(el); }
      const vorher = '🌱';
      try {
        window._sbProfile = window._sbProfile || {};
        const setz = () => { el.textContent = vorher; try { _sbProfile.avatar_emoji = vorher; } catch (_) {} };

        setz(); window.sbFetch = async () => ({ data: null, error: { message: 'permission denied for table profiles' } });
        await profSetAvatar('🍄');
        if (el.textContent !== vorher || !erg.meldungen.some(m => /Avatar nicht gespeichert/.test(m))) return { ok: false, warum: 'Ablehnung: ' + JSON.stringify({ zeigt: el.textContent, meldungen: erg.meldungen }) };

        erg.meldungen.length = 0; setz(); window.sbFetch = async () => ({ data: [], error: null });
        await profSetAvatar('🍄');
        if (el.textContent !== vorher || !erg.meldungen.some(m => /Avatar nicht gespeichert/.test(m))) return { ok: false, warum: '0 Zeilen: ' + JSON.stringify({ zeigt: el.textContent, meldungen: erg.meldungen }) };

        erg.meldungen.length = 0; setz(); window.sbFetch = async () => ({ data: [{ id: 'u1', avatar_emoji: '🍄' }], error: null });
        await profSetAvatar('🍄');
        if (el.textContent !== '🍄' || !erg.meldungen.some(m => /Avatar gespeichert/.test(m))) return { ok: false, warum: 'Bestaetigung: ' + JSON.stringify({ zeigt: el.textContent, meldungen: erg.meldungen }) };
        return { ok: true, info: 'Ablehnung → zurueck auf ' + vorher + ' + Satz · 0 Zeilen → ebenso · Bestaetigung → 🍄 bleibt' };
      } finally {
        if (selbstGebaut && el && el.parentNode) el.parentNode.removeChild(el);
        gsStore.get = echtGet; window.showProfileToast = echtToast; window.sbFetch = echtFetch;
        window.renderProfileLoggedIn = echtRender; window.sbIsLoggedIn = echtLogin;
      }
    },
  },
  {
    // v33.52: ein PATCH, den RLS abweist, kommt als 0 Zeilen OHNE Fehler zurueck.
    // gsSaveProfileField schickte return=minimal und pruefte nur .error — ohne
    // gueltige Sitzung (Anfrage als anon) stand „✓ Gespeichert" fuer nichts da.
    name: 'Profilfeld speichern (gsSaveProfileField → profiles PATCH)',
    lauf: async () => {
      const erg = { meldungen: [], prefer: [] };
      const echtToast = window.gsToast, echtFetch = window.sbFetch, echtGet = gsStore.get;
      window.gsToast = (m) => erg.meldungen.push(typeof m === 'string' ? m : ((m && m.title) + ' ' + (m && m.body)));
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? '00000000-0000-0000-0000-000000000001' : echtGet.call(gsStore, k, d));
      if (typeof gsSaveProfileField !== 'function') return { ok: false, warum: 'gsSaveProfileField fehlt' };
      const stell = (antwort) => { window.sbFetch = async (pf, o) => { erg.prefer.push(String(((o && o.headers) || {}).Prefer || '')); return antwort; }; };
      try {
        stell({ data: null, error: { message: 'permission denied for table profiles', status: 403 } });
        await gsSaveProfileField('bio', 'Pilzfreund');
        if (erg.meldungen.some(m => /Gespeichert/.test(m))) return { ok: false, warum: 'Ablehnung → ' + JSON.stringify(erg.meldungen) };
        erg.meldungen.length = 0; stell({ data: [], error: null });
        await gsSaveProfileField('bio', 'Pilzfreund');
        if (erg.meldungen.some(m => /✓ Gespeichert/.test(m)) || !erg.meldungen.some(m => /Nicht gespeichert/.test(m))) return { ok: false, warum: '0 Zeilen → ' + JSON.stringify(erg.meldungen) + ' — eine Zusage fuer nichts' };
        erg.meldungen.length = 0; stell({ data: [{ id: '00000000-0000-0000-0000-000000000001', bio: 'Pilzfreund' }], error: null });
        await gsSaveProfileField('bio', 'Pilzfreund');
        if (!erg.meldungen.some(m => /✓ Gespeichert/.test(m))) return { ok: false, warum: 'Bestaetigung → ' + JSON.stringify(erg.meldungen) };
        if (erg.prefer.some(x => !/return=representation/.test(x))) return { ok: false, warum: 'Prefer: ' + JSON.stringify(erg.prefer) + ' — ohne representation kommen die 0 Zeilen nie an' };
        return { ok: true, info: 'Ablehnung → kein „Gespeichert" · 0 Zeilen → „Nicht gespeichert" · 1 Zeile → „✓ Gespeichert" · immer return=representation' };
      } finally { window.gsToast = echtToast; window.sbFetch = echtFetch; gsStore.get = echtGet; }
    },
  },
  {
    // v33.52: dieselbe Klasse an der Freundschaft. 0 Zeilen heisst hier meist
    // „die Anfrage wurde zurueckgezogen" — und die Meldung sagt genau das.
    name: 'Freundschaft annehmen (gsFriendsAccept → friendships PATCH)',
    lauf: async () => {
      const erg = { meldungen: [], prefer: [], pfad: [] };
      const echtToast = window.showProfileToast, echtFetch = window.sbFetch;
      window.showProfileToast = (m) => erg.meldungen.push(typeof m === 'string' ? m : ((m && m.title) + ' ' + (m && m.body)));
      if (typeof gsFriendsAccept !== 'function') return { ok: false, warum: 'gsFriendsAccept fehlt' };
      const stell = (antwort) => { window.sbFetch = async (pf, o) => { erg.pfad.push(pf); erg.prefer.push(String(((o && o.headers) || {}).Prefer || '')); return antwort; }; };
      try {
        stell({ data: null, error: { message: 'new row violates row-level security policy', status: 403 } });
        let r = await gsFriendsAccept('f-1');
        if (r !== false || erg.meldungen.some(m => /Verbunden/.test(m))) return { ok: false, warum: 'Ablehnung → ' + JSON.stringify({ r, m: erg.meldungen }) };
        erg.meldungen.length = 0; stell({ data: [], error: null });
        r = await gsFriendsAccept('f-1');
        if (r !== false || erg.meldungen.some(m => /Verbunden/.test(m)) || !erg.meldungen.some(m => /gibt es nicht mehr/.test(m))) return { ok: false, warum: '0 Zeilen → ' + JSON.stringify({ r, m: erg.meldungen }) + ' — eine Zusage fuer nichts' };
        erg.meldungen.length = 0; stell({ data: [{ id: 'f-1', status: 'accepted' }], error: null });
        r = await gsFriendsAccept('f-1');
        if (r !== true || !erg.meldungen.some(m => /✅ Verbunden/.test(m))) return { ok: false, warum: 'Bestaetigung → ' + JSON.stringify({ r, m: erg.meldungen }) };
        if (erg.prefer.some(x => !/return=representation/.test(x))) return { ok: false, warum: 'Prefer: ' + JSON.stringify(erg.prefer) };
        if (!erg.pfad.every(x => /^\/rest\/v1\/friendships\?id=eq\.f-1$/.test(x))) return { ok: false, warum: 'Pfad: ' + JSON.stringify(erg.pfad) };
        return { ok: true, info: 'Ablehnung → false · 0 Zeilen → false + „gibt es nicht mehr" · 1 Zeile → true + „✅ Verbunden!" · return=representation' };
      } finally { window.showProfileToast = echtToast; window.sbFetch = echtFetch; }
    },
  },
];

(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.addInitScript(SEED);
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(4000);
  await p.evaluate(() => {
    document.documentElement.classList.remove('gs-preauth');
    const o = document.getElementById('gs-onboarding');
    if (o) o.style.setProperty('display', 'none', 'important');
    // Die Anmelde-Sperre bewusst ueberbruecken — siehe Kopfkommentar.
    window.gsRequire = function () { return true; };
    // Toasts still stellen, sie stoeren die Messung nicht, aber die Ausgabe.
    window.gsToast = function () {}; window.showProfileToast = function () {};
  });

  console.log('\n=== save_check — kommt an, was gespeichert wird?');
  let kaputt = 0;
  for (const w of WEGE) {
    let r;
    try {
      r = await p.evaluate(new Function('return (' + w.lauf.toString() + ')()'));
    } catch (e) { r = { ok: false, warum: 'Ausnahme: ' + e.message.split('\n')[0] }; }
    if (r && r.ok) console.log('  ok   ' + w.name);
    else { kaputt++; console.log('  !!   ' + w.name + '  →  ' + ((r && r.warum) || 'unbekannt')); }
  }
  console.log('  --- Server-Wege (gestelltes sbFetch, geprueft wird die AUSSAGE)');
  for (const w of SERVER_WEGE) {
    let r;
    try {
      r = await p.evaluate(new Function('return (' + w.lauf.toString() + ')()'));
    } catch (e) { r = { ok: false, warum: 'Ausnahme: ' + e.message.split('\n')[0] }; }
    if (r && r.ok) console.log('  ok   ' + w.name + (r.info ? '   [' + r.info + ']' : ''));
    else { kaputt++; console.log('  !!   ' + w.name + '\n         → ' + ((r && r.warum) || 'unbekannt')); }
  }

  console.log('  ---');
  console.log('  Speicherwege geprueft: ' + (WEGE.length + SERVER_WEGE.length) + ' · davon kaputt: ' + kaputt);
  console.log('  JS-Fehler waehrend der Pruefung: ' + (errs.length ? errs.length + ' (' + errs.slice(0, 2).join(' | ') + ')' : 'keine'));
  await br.close();
  process.exitCode = kaputt ? 1 : 0;
})();
