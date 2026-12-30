#!/usr/bin/env node
/**
 * sync_check.js — kommt zurück, was hochgeladen wird?
 *
 * Die App schiebt drei Blobs in die Cloud: `user_plants`, `user_gardens`,
 * `user_app_state`. Sie werden aus 47 localStorage-Schlüsseln gebaut. Der
 * Rückweg ist eine ANDERE Liste, von Hand gepflegt — und ob beide
 * deckungsgleich sind, hat nie jemand nachgezählt.
 *
 * Erster Lauf (v32.23): 46 von 47 Feldern kamen zurück. `gs_reminder_prefs`
 * nicht — es stand seit v24.26 im Blob und in keiner Zeile des Rückwegs. Der
 * Server-Cron liest `reminder_prefs.disabled[plantId]`, die Abschaltung war
 * also serverseitig wirksam und gerätelokal. Gerät B kannte sie nicht, schickte
 * sein leeres `{}` hoch — und die abgeschalteten Erinnerungen gingen dem Nutzer
 * wieder an. Er hatte sie ausgeschaltet; sie kamen zurück.
 *
 * WIE ER ARBEITET: er stellt `sbFetch`. Ein Push landet in einer Attrappe der
 * Cloud, ein Pull holt ihn von dort. Dazwischen wird der localStorage geleert.
 * Was danach fehlt, hat die Rundreise nicht überlebt.
 *
 * ZWEI DINGE, DIE MAN WISSEN MUSS:
 *
 * 1. `flushNow()` ist NICHT der Weg. Das ist der Beacon-Pfad (`sync = true`)
 *    und geht mit rohem `fetch` an `sbFetch` vorbei — die Attrappe sieht
 *    nichts, und der Prüfstand meldet fröhlich „0 Tabellen gepusht". Der
 *    echte Weg im Betrieb ist `markDirty(scope)` → `flushDebounced`.
 *
 * 2. Die Probewerte müssen ECHT aussehen. Mit `gs_streak = '{"n":7}'` meldete
 *    der erste Lauf vier Fehler, die keine waren: `_gsStreakApplyCloud` macht
 *    `parseInt` daraus, bekommt NaN und steigt aus — richtigerweise. Mit einem
 *    Tag von vorgestern setzt die Lückenprüfung den Streak zurück — ebenfalls
 *    richtig. **Falsche Beispieldaten erfinden Befunde**, genau wie sie in
 *    v31.98 welche verdeckt haben.
 *
 * GRENZE: geprüft wird der Weg localStorage → Blob → localStorage. Ob die
 * Cloud den Blob wirklich annimmt (RLS, Spaltentypen), sagt nur ein echter
 * Server. Dafür ist `save_check` mit seinen SERVER_WEGEN zuständig.
 *
 *   node scripts/sync_check.js
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');

const WURZEL = path.join(__dirname, '..');
const QUELLE = fs.readFileSync(path.join(WURZEL, 'index.html'), 'utf8');

// ── Welche Schlüssel liest jeder der drei Blob-Bauer? ────────────────────
// Aus dem QUELLTEXT gelesen, nicht hier gepflegt: wer dem Blob ein Feld
// hinzufügt, ist damit automatisch geprüft — und muss unten einen Probewert
// eintragen, sonst meldet Frage 5 ihn als ungeprüft.
function blobKeys(fn) {
  const i = QUELLE.indexOf('function ' + fn + '(');
  if (i < 0) return [];
  const j = QUELLE.indexOf('\n  }\n', i);
  const body = QUELLE.slice(i, j < 0 ? i + 4000 : j);
  return Array.from(new Set(
    [...body.matchAll(/(?:getItem|gsStore\.get)\(\s*['"]([A-Za-z0-9_.:-]+)['"]/g)].map(m => m[1])
  ));
}
const BLOB_KEYS = Array.from(new Set(
  ['_buildPlantsBlob', '_buildGardenBlob', '_buildStateBlob'].flatMap(blobKeys)
));

// Probewerte. `__HEUTE__` wird im Browser durch den Tagesschlüssel der App
// ersetzt; `__NUR_DA__` heisst: der Wert wird beim Zurückschreiben neu
// berechnet (Signaturen), geprüft wird nur, dass er wieder da ist.
const PROBEN = {
  'ps_myplants': '[{"id":"p1","name":"Tomate"}]',
  'gs_gartentagebuch': '[{"id":"d1","text":"Notiz"}]',
  'gs_kal_filter': '{"aus":["messung"],"garten":null}',
  'gs_lina_profil': '{"uid":"nutzer-A","anbau":"bio","zeit":"1_3h","erfahrung":"profi"}',   // L1 (v33.116): in der Form, die der Rueckweg schreibt
  'gs_dead_plants': '[{"id":"t1"}]',
  'gs_seed_inventory': '[{"id":"s1"}]',
  'gs_garden_plans': '[{"id":"pl1"}]',
  'gs_garden_plan_current': '{"id":"pl1"}',
  'gs_gardens': '[{"id":"g1","name":"Hof"}]',
  'gs_geloescht': '{"ps_myplants":{"mp_alt":9999999999999}}',   // v33.65: Loeschmarken reisen im state-Blob (Zeit in der Zukunft: das 90-Tage-Fenster raeumt sie nicht weg)
  // v33.59: die Pflanzung in ihrer HEUTIGEN Form — mit `tasks`. Seit der Pull
  // auch den Arbeitsspeicher auffrischt, ruestet `_gsPflanzungenNachruesten`
  // eine Pflanzung OHNE Aufgaben beim ersten Lesen nach (v32.47) und speichert
  // sie; der Probewert kaeme dann zu Recht veraendert zurueck. Dasselbe geschah
  // vorher beim naechsten Start — nur sah es dieser Pruefstand nicht.
  'gs_plantings': '[{"id":"pf1","tasks":{}}]',
  'gs_gpx_tracks': '[{"id":"tr1"}]',
  'gs_doctor_history': '[{"q":"blatt"}]',
  'gs_ki_analyses': '[{"a":1}]',
  'gs_dq_archive': '[{"d":"2026-01-01"}]',
  'gs_dq_stats': '{"n":5}',
  // v33.28: der Lernstand der Lernkarten. Eine ECHTE Karte, damit der
  // Rueckweg nicht bloss ein leeres Objekt durchreicht — genau das war der
  // Fund beim Bau: der Hinweg (_gsBuildStateBlob) kannte das Feld nicht.
  'gs_dq_training': '{"v":1,"karten":{"urtica dioica|2":{"b":3,"faellig":"2099-01-01","r":2,"f":1}},"tag":"2026-09-12","heute":1,"xpHeute":2}',
  'gs_quiz_streak': '{"n":3}',
  'gs_recipe_favs': '["r1"]',
  'gs_recent_searches': '["baerlauch"]',
  'gs_wissen_read': '{"k1":true}',
  'ps_favs': '["f1"]',
  'ps_votes': '{"v1":1}',
  'gs_confirmed_species': '["cs1"]',
  'gs_achievements': '["a1"]',
  'gs_reminder_prefs': '{"disabled":{"p1":true}}',
  'gs_sae_merkliste': '["m1"]',
  // Streak: Zahl und HEUTIGER Tag — sonst greift die Lückenprüfung, zu Recht.
  'gs_streak': '7',
  'gs_last_active_day_iso': '__HEUTE__',
  'gs_streak_sig': '__NUR_DA__',
  'gs_streak_stamp': '__NUR_DA__',
  'gs_login_streak': '9',
  'gs_last_login': '__HEUTE__',
  'gs_bl_month': '5', 'gs_bl_tab': 'bienen', 'gs_bl_bee': '1',
  'gs_tb_filter': 'alles', 'gs_tb_search': 'tomate', 'gs_tb_cat_selected': 'gemuese',
  'gs_ernte_unit': 'kg', 'gs_ernte_view': 'liste', 'gs_ernte_year': '2026',
  'gs_region': 'ZH', 'gs_push_settings': '{"tipps":true}',
  'gs_user_location': '{"lat":47.1,"lon":8.1}',
  'gs_sae_search': 'karotte', 'gs_sae_cat': 'wurzel',
  'gs_dark': '1', 'gs_theme_color': '#2e7d32', 'gs_lang': 'fr',
};

let kaputt = 0, gefragt = 0;
const melde = (frage, ok, wie) => {
  gefragt++;
  if (!ok) kaputt++;
  console.log('  ' + (ok ? 'ok  ' : '!!  ') + ' ' + frage + (ok ? '   [' + wie + ']' : ''));
  if (!ok) console.log('         → ' + wie);
};

(async () => {
  console.log('=== sync_check — kommt zurück, was hochgeladen wird?');
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage();
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message.split('\n')[0]));
  await page.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await page.addInitScript(SEED);
  await page.goto('file://' + path.join(WURZEL, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(3500);

  const r = await page.evaluate(async (arg) => {
    localStorage.setItem('gs_sb_uid', 'nutzer-A');
    window.gsRequire = () => true;
    window.sbIsLoggedIn = () => true;
    const HEUTE = (typeof _gsDayKey === 'function') ? _gsDayKey() : new Date().toISOString().slice(0, 10);
    const P = {};
    Object.keys(arg.proben).forEach(k => { P[k] = arg.proben[k] === '__HEUTE__' ? HEUTE : arg.proben[k]; });

    // ── Cloud-Attrappe ───────────────────────────────────────────────────
    const cloud = {};
    let fehlerAntwort = false;
    const TAB = /\/rest\/v1\/(user_plants|user_gardens|user_app_state)/;
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {};
      const m = (opts.method || 'GET').toUpperCase();
      const tab = (pfad.match(TAB) || [])[1];
      if (tab && (m === 'POST' || m === 'PATCH')) {
        if (fehlerAntwort) return { data: null, error: { message: 'abgelehnt', status: 401 }, status: 401 };
        try { cloud[tab] = JSON.parse(opts.body).data; } catch (_) {}
        return { data: [{}], error: null, status: 200 };
      }
      if (tab && m === 'GET') {
        return cloud[tab]
          ? { data: [{ data: cloud[tab], updated_at: new Date().toISOString() }], error: null, status: 200 }
          : { data: [], error: null, status: 200 };
      }
      return { data: [], error: null, status: 200 };
    };

    const setzen = () => Object.keys(P).forEach(k => localStorage.setItem(k, P[k]));
    const leeren = () => {
      Object.keys(P).forEach(k => localStorage.removeItem(k));
      ['gs_sync_dirty', 'gs_sync_queue'].forEach(k => localStorage.removeItem(k));
      ['plants', 'garden', 'state'].forEach(sc => {
        localStorage.removeItem('gs_sync_dirty_at_' + sc);
        localStorage.removeItem('gs_sync_synced_at_' + sc);
      });
    };
    const schieben = async () => {
      window._gsInitialSyncDone = true;      // sonst haelt der Boot-Race-Guard
      ['plants', 'garden', 'state'].forEach(sc => gsCloudSync.markDirty(sc));
      await new Promise(r2 => setTimeout(r2, 1500));   // flushDebounced: 500 ms
    };
    const holen = async () => {
      window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();
      await new Promise(r2 => setTimeout(r2, 800));
    };

    // ── 1 · Die Rundreise ────────────────────────────────────────────────
    setzen();
    await schieben();
    const tabellen = Object.keys(cloud);
    leeren();
    await holen();
    const fehlt = [], anders = [];
    Object.keys(P).forEach(k => {
      const v = localStorage.getItem(k);
      if (v == null) fehlt.push(k);
      else if (P[k] !== '__NUR_DA__' && v !== P[k]) anders.push(k + ' (=' + String(v).slice(0, 30) + ')');
    });

    // ── 2 · Gegenprobe: ein Feld, das der Rückweg nicht kennt ────────────
    // Ein Feld im Blob UMBENENNEN. Der Pull findet es nicht mehr, der
    // Schlüssel darf also nicht zurückkommen — und der Prüfstand MUSS das
    // melden. Ohne diesen Fall wäre Frage 1 auch dann grün, wenn sie
    // gar nichts mehr vergliche.
    let gegen = null;
    try {
      const st = cloud['user_app_state'];
      const merk = st.recipe_favs;
      delete st.recipe_favs; st.recipe_favs_UMBENANNT = merk;
      leeren();
      await holen();
      gegen = { weg: localStorage.getItem('gs_recipe_favs') == null };
      st.recipe_favs = merk; delete st.recipe_favs_UMBENANNT;
    } catch (e) { gegen = { weg: false, fehler: String(e) }; }

    // ── 3 · Leere Cloud überschreibt keinen gefüllten lokalen Stand ──────
    // Einmal für eine Liste, einmal für ein Objekt. Und die Gegenprobe:
    // eine GEFÜLLTE Cloud MUSS überschreiben, sonst prüfte der Fall nur,
    // dass der Pull gar nichts tut.
    leeren();
    localStorage.setItem('ps_favs', '["lokal1","lokal2"]');
    localStorage.setItem('ps_votes', '{"lokal":1}');
    const stLeer = cloud['user_app_state'];
    const merkF = stLeer.favs, merkV = stLeer.votes;
    stLeer.favs = []; stLeer.votes = {};
    await holen();
    const schutz = {
      liste: localStorage.getItem('ps_favs'),
      objekt: localStorage.getItem('ps_votes'),
    };
    stLeer.favs = ['cloud1']; stLeer.votes = { cloud: 2 };
    localStorage.removeItem('gs_sync_dirty_at_state');
    localStorage.removeItem('gs_sync_dirty');
    await holen();
    schutz.nachVoll = localStorage.getItem('ps_favs');
    stLeer.favs = merkF; stLeer.votes = merkV;

    // ── 4 · Ein Pull darf nichts als ungesendet markieren ────────────────
    // Sonst schiebt der nächste Flush die soeben geholten Daten wieder hoch —
    // ein Kreisel, der bei jedem Tick Bandbreite kostet und bei jedem Rennen
    // zwischen zwei Geräten Daten verlieren kann.
    leeren(); setzen();
    await schieben();
    leeren();
    await holen();
    const dirtyNachPull = localStorage.getItem('gs_sync_dirty') || '';

    // ── 5 · Sagt der Server NEIN, bleibt es schmutzig ────────────────────
    // Die Klasse aus v30.99: `_markSuccess()` lief bedingungslos, ein Push in
    // einen 401 galt als erledigt — und der Stand war weg.
    leeren(); setzen();
    localStorage.removeItem('gs_sync_dirty');
    fehlerAntwort = true;
    await schieben();
    const dirtyNachFehler = localStorage.getItem('gs_sync_dirty') || '';
    fehlerAntwort = false;

    return {
      tabellen, fehlt, anders, gegen, schutz,
      dirtyNachPull, dirtyNachFehler,
      keys: Object.keys(P).length,
    };
  }, { proben: PROBEN });

  // ── v33.46: Ein Sync, der KLEMMT ───────────────────────────────────────
  // Gemessen an v33.45: ein unvollstaendiger Sync landete in `console.warn`
  // und sonst nirgends. Die Statuszeile in den Einstellungen kannte keinen
  // Unterschied zwischen „seit einer Minute" und „seit drei Tagen".
  // Der Zustand wird HERGESTELLT, nicht vorgefunden: gsCloudSync.status wird
  // gestellt, damit die Rechnung gegen bekannte Zahlen laeuft.
  const k = await page.evaluate(async () => {
    const echt = window.gsCloudSync && window.gsCloudSync.status;
    const stell = (o) => { window.gsCloudSync.status = () => o; };
    const raus = {};
    try {
      if (typeof window.gsSyncStand !== 'function') return { fehlt: 'gsSyncStand' };
      // a) nichts offen → ok
      stell({ ok: true, dirty: [], pendingOps: 0, lastPush: '1', lastPushAgeSec: 60, canPush: true, online: true });
      raus.leer = gsSyncStand().zustand;
      // b) offen, aber jung → unterwegs (NICHT klemmt)
      //    v33.164: jung ist die ÄNDERUNG. Die letzte vollständige Übertragung liegt zwei Tage zurück oder war noch nie — bis dahin hiess das „klemmt".
      stell({ ok: false, dirty: ['state'], pendingOps: 1, lastPush: '1', lastPushAgeSec: 3600 * 50, offenAlterSec: [3600, 60], gescheitert: 3, canPush: true, online: true });
      raus.jung = gsSyncStand().zustand;
      stell({ ok: false, dirty: ['state'], pendingOps: 0, lastPush: null, lastPushAgeSec: null, offenAlterSec: [4], gescheitert: 1, canPush: true, online: true });
      raus.nie = gsSyncStand().zustand;
      //    alt, aber in dieser Sitzung hat der Server noch nichts abgelehnt (App gleich nach der Änderung geschlossen) → abwarten, höchstens eine Minute
      const uhr = performance.now; const altVorVersuch = { ok: false, dirty: ['state'], pendingOps: 0, lastPush: '1', lastPushAgeSec: 3600 * 50, offenAlterSec: [3600 * 50], gescheitert: 0, canPush: true, online: true };
      stell(altVorVersuch);
      try { performance.now = () => 5000; raus.start = gsSyncStand().zustand; performance.now = () => 70000; raus.startLang = gsSyncStand().zustand; } finally { performance.now = uhr; }
      // c) offen und ALT → klemmt
      stell({ ok: false, dirty: ['state', 'plants'], pendingOps: 1, lastPush: '1', lastPushAgeSec: 3600 * 50, offenAlterSec: [3600 * 50, 60, 3600 * 26], gescheitert: 1, canPush: true, online: true });
      const st = gsSyncStand();
      raus.alt = st.zustand; raus.offen = st.offen; raus.stunden = st.stunden; raus.grund = st.grund || '';
      // d) OFFLINE und alt → kein Alarm. Die Warteschlange ist genau dafuer da.
      stell({ ok: false, dirty: ['state'], pendingOps: 0, lastPush: '1', lastPushAgeSec: 3600 * 50, offenAlterSec: [3600 * 50], gescheitert: 1, canPush: false, online: false });
      const off = gsSyncStand();
      raus.offline = off.zustand; raus.offlineGrund = off.grund || '';
      // e) Auf dem BILDSCHIRM: die Zeile erscheint nur im Fall „klemmt".
      const zeile = (zustand) => {
        stell(zustand);
        try { localStorage.removeItem('gs_sync_klemmt_tag'); } catch (_) {}
        const el = document.getElementById('home-dayplan');
        if (el) el.innerHTML = '';
        try { if (typeof gsRenderDayPlan === 'function') gsRenderDayPlan(); } catch (_) {}
        const b2 = el ? el.querySelector('.gs-dp-sync') : null;
        return b2 ? (b2.textContent || '').replace(/\s+/g, ' ').trim() : '';
      };
      raus.zeileKlemmt = zeile({ ok: false, dirty: ['state', 'plants'], pendingOps: 1, lastPush: '1', lastPushAgeSec: 3600 * 50, offenAlterSec: [3600 * 50, 60, 3600 * 26], gescheitert: 1, canPush: true, online: true });
      raus.zeileJung   = zeile({ ok: false, dirty: ['state'], pendingOps: 0, lastPush: '1', lastPushAgeSec: 3600 * 50, offenAlterSec: [3600], gescheitert: 1, canPush: true, online: true });
      raus.zeileOk     = zeile({ ok: true, dirty: [], pendingOps: 0, lastPush: '1', lastPushAgeSec: 60, canPush: true, online: true });
      // f) Das Ereignis: einmal je Tag, und nur die zwei erlaubten Zahlen.
      const gesendet = [];
      window.gsTrackEvent = (ev, props) => gesendet.push({ ev, props });
      try { localStorage.removeItem('gs_sync_klemmt_tag'); } catch (_) {}
      stell({ ok: false, dirty: ['state', 'plants'], pendingOps: 1, lastPush: '1', lastPushAgeSec: 3600 * 50, offenAlterSec: [3600 * 50, 60, 3600 * 26], gescheitert: 1, canPush: true, online: true });
      const el2 = document.getElementById('home-dayplan');
      for (let i = 0; i < 3; i++) { if (el2) el2.innerHTML = ''; try { gsRenderDayPlan(); } catch (_) {} }
      raus.ereignisse = gesendet.filter(x => x.ev === 'sync_stuck').length;
      raus.felder = gesendet.length ? Object.keys(gesendet[0].props || {}).sort().join(',') : '';
      raus.imVokabular = !!(window.GS_EVENTS && GS_EVENTS.sync_stuck);
      return raus;
    } finally { if (echt) window.gsCloudSync.status = echt; }
  });

  if (k.fehlt) {
    melde('Ein Sync, der klemmt, wird als solcher erkannt', false,
      k.fehlt + ' fehlt — ein unvollständiger Sync landet dann nur in console.warn');
    melde('Die Zeile steht auf dem Bildschirm, aber nur wenn es klemmt', false, k.fehlt + ' fehlt');
    melde('Das Ereignis kommt einmal je Tag und trägt nur Zahlen', false, k.fehlt + ' fehlt');
  } else {
    const rOk = k.leer === 'ok' && k.jung === 'unterwegs' && k.nie === 'unterwegs' && k.start === 'unterwegs' && k.startLang === 'klemmt' && k.alt === 'klemmt'
      && k.offline === 'nicht_bekannt' && !!k.offlineGrund;
    melde('Ein Sync, der klemmt, wird als solcher erkannt — und Offline ist kein Alarm', rOk,
      rOk ? 'leer → ok · 1 h offen, letzte Übertragung vor 50 h → unterwegs · noch nie übertragen, 4 s offen → unterwegs · 50 h offen → klemmt (' + k.offen + ' offen, ' + k.stunden + ' h), vor dem ersten Nein höchstens eine Minute nicht · offline → nicht_bekannt mit Grund'
        : 'leer=' + k.leer + ' jung=' + k.jung + ' nie=' + k.nie + ' vorVersuch=' + k.start + '/' + k.startLang + ' alt=' + k.alt + ' offline=' + k.offline + ' (Grund: ' + (k.offlineGrund || '—') + ')');

    const zOk = /^⚠️ 2 Änderungen sind seit über 24 Stunden nicht gesichert/.test(k.zeileKlemmt) && !k.zeileJung && !k.zeileOk;   // drei offen, zwei davon so alt
    melde('Die Zeile steht auf dem Bildschirm, aber nur wenn es klemmt, und zählt nur, was so lange wartet', zOk,
      zOk ? '„' + k.zeileKlemmt.slice(0, 70) + '“ · jung und ok: keine Zeile'
        : 'klemmt=„' + (k.zeileKlemmt || '(nichts)') + '“ jung=„' + (k.zeileJung || '(nichts)') + '“ ok=„' + (k.zeileOk || '(nichts)') + '“');

    const eOk = k.ereignisse === 1 && k.felder === 'offen,stunden' && k.imVokabular;
    melde('Das Ereignis kommt einmal je Tag und trägt nur Zahlen', eOk,
      eOk ? 'dreimal gerendert → 1 Ereignis, Felder: ' + k.felder + ', im Vokabular'
        : k.ereignisse + ' Ereignis(se) bei drei Renderings, Felder: „' + k.felder + '“, im Vokabular: ' + k.imVokabular);
  }

  // ── v33.164 · Dieselbe Zeile auf dem ECHTEN Weg: vormerken → übertragen → Startseite ──
  // Oben ist status() gestellt; ob die App das Alter der Änderung überhaupt KENNT, sieht dort niemand. Gemessen auf v33.161: Bei jedem neuen Konto und bei jedem,
  // der nach mehr als einem Tag wiederkam, stand „… seit über 24 Stunden nicht gesichert", und die Zeile blieb, als längst alles oben war.
  const w = await page.evaluate(async () => {
    const raus = {}, H = 3600e3, warte = (ms) => new Promise(x => setTimeout(x, ms)), KEYS = ['gs_sync_dirty', 'gs_sync_offen_seit', 'gs_sync_queue', 'gs_sync_last_push', 'gs_sync_dirty_at_plants', 'gs_sync_dirty_at_garden'];
    const alt = { sb: window.sbFetch, pull: window._gsPullInFlight, init: window._gsInitialSyncDone, ev: window.gsTrackEvent, k: KEYS.map(x => localStorage.getItem(x)) }, ereignis = [];
    let antwort = 'ja', dauer = 120;
    try {
      window._gsInitialSyncDone = true; window._gsPullInFlight = false; window.gsTrackEvent = (n, p) => ereignis.push([n, p]);
      window.sbFetch = async (pfad, o) => { const m = ((o && o.method) || 'GET').toUpperCase(); await warte(dauer);
        if (/user_(plants|gardens|app_state)/.test(pfad) && m !== 'GET') return antwort === 'ja' ? { data: [{ updated_at: new Date().toISOString() }], error: null, status: 200 } : { data: null, error: { message: 'Nein', status: 500 }, status: 500 };
        return { data: [], error: null, status: 200 }; };
      const lage = () => { const s = gsSyncStand(), z = document.querySelector('#home-dayplan .gs-dp-sync'); return [s.zustand, s.seit, z ? z.textContent.replace(/\s+/g, ' ').trim() : ''].join('|'); };
      const neu = (h) => { KEYS.forEach(x => localStorage.removeItem(x)); if (h !== null) localStorage.setItem('gs_sync_last_push', new Date(Date.now() - h * H).toISOString()); gsRenderDayPlan(); };
      neu(48); gsCloudSync.markDirty('plants'); gsRenderDayPlan(); raus.wieder = lage(); await warte(1300); raus.wiederDanach = lage();
      neu(null); gsCloudSync.markDirty('garden'); gsRenderDayPlan(); raus.neu = lage(); await warte(1300); raus.neuDanach = lage();
      // Wirklich stecken geblieben: seit 25 h vorgemerkt, der Server sagt Nein. Eine weitere Änderung macht die alte nicht jünger; die Zeile kommt und geht von selbst.
      neu(48); antwort = 'nein'; localStorage.removeItem('gs_sync_klemmt_tag'); const t25 = Date.now() - 25 * H; localStorage.setItem('gs_sync_dirty', JSON.stringify({ plants: t25 })); localStorage.setItem('gs_sync_offen_seit', JSON.stringify({ plants: t25 }));
      gsCloudSync.markDirty('plants'); await warte(1300); raus.klemmt = lage(); raus.ereignis = JSON.stringify(ereignis.filter(x => x[0] === 'sync_stuck'));
      // … jetzt sagt er Ja, und WÄHREND übertragen wird, kommt noch eine Änderung: Die alte ist oben, die neue ist jung.
      antwort = 'ja'; dauer = 700; gsCloudSync.markDirty('plants'); await warte(800); gsCloudSync.markDirty('plants'); await warte(600); raus.waehrend = lage(); await warte(1700); raus.geht = lage();
      // Danach scheitert es wieder: Die neue Änderung beginnt bei null.
      dauer = 120; antwort = 'nein'; gsCloudSync.markDirty('plants'); await warte(1300); raus.danach = lage();
      // Eine Ernte in der Warteschlange zählt ebenso, mit ihrer eigenen Zeit
      neu(48); localStorage.setItem('gs_sync_queue', JSON.stringify([{ ts: t25, kind: 'unbekannt' }])); raus.schlange = String(gsSyncStand().seit);
      // Vorgemerkt mit einer älteren Fassung der App: ohne Marke zählt die Vormerkung selbst
      neu(48); localStorage.setItem('gs_sync_dirty', JSON.stringify({ garden: Date.now() - 30 * H, state: true })); raus.ohneMarke = String(gsSyncStand().seit);
    } catch (x) { raus.fehler = String(x && x.stack || x).slice(0, 300); }
    finally { window.sbFetch = alt.sb; window._gsPullInFlight = alt.pull; window._gsInitialSyncDone = alt.init; window.gsTrackEvent = alt.ev; KEYS.forEach((x, i) => alt.k[i] === null ? localStorage.removeItem(x) : localStorage.setItem(x, alt.k[i])); localStorage.removeItem('gs_sync_klemmt_tag'); try { gsRenderDayPlan(); } catch (_) {} }
    return raus;
  });
  {
    const SATZ = '⚠️ 1 Änderung ist seit über 24 Stunden nicht gesichertJetzt sichern';
    const soll = { wieder: 'unterwegs|0|', wiederDanach: 'ok||', neu: 'unterwegs|0|', neuDanach: 'ok||', klemmt: 'klemmt|25|' + SATZ, waehrend: 'unterwegs|0|', geht: 'ok||', danach: 'unterwegs|0|', schlange: '25', ohneMarke: '30', ereignis: '[["sync_stuck",{"stunden":25,"offen":1}]]' };
    const falsch = Object.keys(soll).filter(x => w[x] !== soll[x]).map(x => x + ': „' + w[x] + '“ statt „' + soll[x] + '“');
    melde('Klemmt · der echte Weg: Nach zwei Tagen oder beim ersten Mal ist eine neue Änderung keine 24 Stunden alt; steckt sie wirklich fest, kommt die Zeile von selbst und geht, sobald alles oben ist', !w.fehler && !falsch.length,
      w.fehler ? 'Ausnahme: ' + w.fehler : (falsch.length ? falsch.slice(0, 6).join(' · ') : 'zurück nach 48 h und neues Konto: keine Zeile · 25 h und der Server sagt Nein: Zeile da · Server sagt Ja: weg · neu Vorgemerktes beginnt bei 0'));
  }

  // ── v33.164 · … und beim echten START, mit einem Server, der antwortet ──
  // In allen anderen Prüfständen antwortet keiner; dort klemmt der Abgleich wirklich, und die Zeile fiel deshalb niemandem auf.
  for (const lage of [{ name: 'nach zwei Tagen, die App war gleich nach einer Änderung zugegangen', ja: true }, { name: 'dasselbe, aber der Server nimmt nichts an', ja: false }, { name: 'eine gelöschte Ernte steckt seit zwei Tagen in der Warteschlange, der Server nimmt sie nicht', ja: false, schlange: true }, { name: 'ein ganz neues Konto', ja: true, neu: true }]) {
    const c2 = await b.newContext({ viewport: { width: 412, height: 915 } }), p2 = await c2.newPage(); p2.on('pageerror', x => fehler.push('Start: ' + x.message.split('\n')[0]));
    await p2.route('**', async (r2) => { const u = r2.request().url(), m = r2.request().method(), kopf = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (u.startsWith('file:')) return r2.continue(); if (!/supabase\.co/.test(u)) return r2.abort(); if (m === 'OPTIONS') return r2.fulfill({ status: 204, headers: kopf }); await new Promise(x => setTimeout(x, 250));
      const nein = (lage.schlange ? /\/rest\/v1\/garden_harvests/ : /\/rest\/v1\/user_(plants|gardens|app_state)/).test(u); if (nein && m !== 'GET' && !lage.ja) return r2.fulfill({ status: 500, contentType: 'application/json', headers: kopf, body: '{"message":"Nein"}' });
      const zeilen = m === 'GET' ? '[]' : (/return=representation/.test(r2.request().headers()['prefer'] || '') ? '[{"id":"x"}]' : ''); return r2.fulfill({ status: m === 'GET' ? 200 : 201, contentType: 'application/json', headers: kopf, body: /\/rpc\//.test(u) ? 'null' : zeilen }); });
    await p2.addInitScript(SEED);
    await p2.addInitScript(([neu, schlange]) => { const H = 3600e3, set = (k2, v) => localStorage.setItem(k2, v); set('gs_last_active_uid', localStorage.getItem('gs_sb_uid')); set('gs_sb_expires', String(Date.now() + 72 * H));
      if (neu) ['ps_myplants', 'gs_gardens', 'gs_plantings', 'gs_gartentagebuch', 'gs_ernte_log', 'gs_sync_last_push', 'gs_sync_dirty'].forEach(x => localStorage.removeItem(x));
      else if (schlange) { set('gs_sync_last_push', new Date(Date.now() - 48 * H).toISOString()); set('gs_sync_queue', JSON.stringify([{ ts: Date.now() - 48 * H, kind: 'harvest_del', id: 'e1' }])); }
      else { set('gs_sync_last_push', new Date(Date.now() - 48 * H).toISOString()); set('gs_sync_dirty', JSON.stringify({ plants: Date.now() - 48 * H })); set('gs_sync_offen_seit', JSON.stringify({ plants: Date.now() - 48 * H })); }
      window.__zeile = []; const sieh = () => { const z = document.querySelector('#home-dayplan .gs-dp-sync'); const s = z ? z.textContent.replace(/\s+/g, ' ').trim() : ''; if (window.__zeile[window.__zeile.length - 1] !== s) window.__zeile.push(s); };
      document.addEventListener('DOMContentLoaded', () => { new MutationObserver(sieh).observe(document.body, { childList: true, subtree: true }); }); }, [!!lage.neu, !!lage.schlange]);
    await p2.goto('file://' + path.join(WURZEL, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 90000 });
    let s2 = null, oben = false; for (let i = 0; i < 24; i++) { await p2.waitForTimeout(500); s2 = await p2.evaluate(() => ({ z: gsSyncStand().zustand, v: gsCloudSync.status().gescheitert, gezeichnet: !!(document.getElementById('home-dayplan') || {}).children?.length, zeilen: window.__zeile.filter(Boolean), jetzt: !!document.querySelector('#home-dayplan .gs-dp-sync') })); oben = oben || (s2.z === 'ok' && s2.gezeichnet); if (i > 12 && (lage.ja ? oben : s2.jetzt)) break; }
    await c2.close();
    const gut = lage.ja ? oben && !s2.zeilen.length : s2.z === 'klemmt' && s2.jetzt && /^⚠️ 1 Änderung ist seit über 24 Stunden nicht gesichert/.test(s2.zeilen[s2.zeilen.length - 1] || '');
    melde('Klemmt · der echte Start, ' + lage.name + ': ' + (lage.ja ? 'keine Warnung auf der Startseite, auch nicht für einen Augenblick' : 'die Warnung steht da'), gut, gut ? (lage.ja ? 'übertragen, nie eine Zeile' : '„' + s2.zeilen[s2.zeilen.length - 1] + '“') : JSON.stringify(s2));
  }

  // ── v33.59 · Der Pull frischt auch den ARBEITSSPEICHER auf ──────────────
  // (Fall uebernommen vom Zweig ccr-dce5a17c-2xzhvi, Austausch-Runde parallel-b3;
  // die Reparatur dort setzte die UNGESIEBTE Liste — hier geht sie durch
  // _gsListeEinspielen: Sieb, Speicher UND Variable.)
  // Gemessen (Audit „robust", bestaetigt): der Login-Pull schrieb Gaerten und
  // Pflanzungen NUR in den Geraetespeicher. Die Variablen `gardens` und
  // `plantings` blieben, wie sie beim Parsen der Seite waren — auf einem
  // frischen Geraet leer. Am Ende des Pulls steht `renderGarden()`, dessen
  // erste Zeile `initDefaultGarden()` ist: leere Liste → „Mein Garten" anlegen
  // → `saveGardenData()` schreibt DIESE Liste ueber das gerade Geholte und
  // merkt sie zum Hochladen vor. Fuer Pflanzen frischte der Pull laengst auf
  // (`myPlants = pd.plants`), fuer Gaerten nie.
  const g = await page.evaluate(async () => {
    const raus = {};
    const HEUTE = (typeof _gsDayKey === 'function') ? _gsDayKey() : new Date().toISOString().slice(0, 10);
    const G = [{ id: 'g-a', name: 'Hochbeet Süd', kind: 'hochbeet' }, { id: 'g-b', name: 'Balkon West', kind: 'balkon' }];
    const AUFG = { water: { active: true, intervalDays: 3, lastDone: new Date().toISOString() } };   // heutige Form — sonst ruestet die App nach und speichert (v32.47)
    const PL = [{ id: 'pl-a', gardenId: 'g-a', name: 'Tomate', date: HEUTE, tasks: AUFG }, { id: 'pl-b', gardenId: 'g-b', name: 'Basilikum', date: HEUTE, tasks: AUFG }];
    const echt = window.sbFetch;
    const hoch = [];
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {}; const m = (opts.method || 'GET').toUpperCase();
      // v33.72: die Cloud-Liste traegt auch Unrat (`null`, eine Zeichenkette, eine Liste) —
      // was von dort kommt, ist fremde Eingabe und geht gesiebt in Speicher UND Variable.
      if (/\/rest\/v1\/user_gardens/.test(pfad) && m === 'GET') return { data: [{ data: { gardens: G.concat([null, 'kaputt', ['x']]), plantings: PL.concat([null, 7]) }, updated_at: new Date().toISOString() }], error: null, status: 200 };
      if (/\/rest\/v1\/user_gardens/.test(pfad)) { try { hoch.push(JSON.parse(opts.body).data); } catch (_) {} return { data: [{}], error: null, status: 200 }; }
      return { data: [], error: null, status: 200 };
    };
    const lies = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
    // Der Push direkt nach dem Pull geht ueber `flushNow()` — den Beacon-Weg mit
    // ROHEM fetch, an sbFetch vorbei (CLAUDE.md §7.1, sync_check). Also auch den abhoeren.
    const echtFetch = window.fetch, exp0 = localStorage.getItem('gs_sb_expires');
    window.fetch = async function (url, opts) {
      if (/\/rest\/v1\/user_gardens/.test(String(url)) && opts && opts.body) { try { hoch.push(JSON.parse(opts.body).data); } catch (_) {} return new Response('[{}]', { status: 200, headers: { 'Content-Type': 'application/json' } }); }
      return echtFetch.apply(this, arguments);
    };
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3));   // sonst ueberspringt der Beacon-Weg den Push (Token „abgelaufen")
    try {
      // Geraet B: frisch angemeldet. Lokal gibt es weder Gaerten noch Ungesendetes.
      ['gs_gardens', 'gs_plantings', 'gs_sync_dirty', 'gs_sync_dirty_at_garden', 'gs_sync_synced_at_garden'].forEach(k => localStorage.removeItem(k));
      gardens = []; plantings = [];
      window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();
      await new Promise(r => setTimeout(r, 1800));   // renderGarden + ein moeglicher Flush (500 ms entprellt)
      const objekt = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
      raus.speicher = lies('gs_gardens').map(x => objekt(x) ? x.name : '<' + JSON.stringify(x) + '>');
      raus.arbeit = gardens.map(x => objekt(x) ? x.name : '<' + JSON.stringify(x) + '>');
      raus.pflSpeicher = lies('gs_plantings').length;
      raus.pflArbeit = plantings.length;
      raus.unrat = lies('gs_plantings').concat(plantings).filter(x => !objekt(x)).length;
      raus.hoch = hoch.map(d => ((d && d.gardens) || []).map(x => x.name).join('+') + ' / ' + (((d && d.plantings) || []).length) + ' Pfl.');
      raus.vorgemerkt = localStorage.getItem('gs_sync_dirty_at_garden') ? 'ja' : 'nein';
      // Gegenrichtung: UNGESENDETE lokale Aenderungen gewinnen weiter (v24.23) —
      // sonst waere ein Pull, der immer ueberschreibt, ebenfalls gruen.
      hoch.length = 0;
      gardens = [{ id: 'g-lokal', name: 'Nur hier' }]; plantings = [];
      saveGardenData();                                  // merkt 'garden' als ungesendet vor
      window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();
      await new Promise(r => setTimeout(r, 300));
      raus.lokalBleibt = gardens.map(x => x.name);
    } catch (e) { raus.fehler = String(e && e.message); }
    finally { window.sbFetch = echt; window.fetch = echtFetch; if (exp0 == null) localStorage.removeItem('gs_sb_expires'); else localStorage.setItem('gs_sb_expires', exp0); }
    return raus;
  });
  {
    const soll = 'Hochbeet Süd,Balkon West';
    const ok = !g.fehler && g.speicher.join(',') === soll && g.arbeit.join(',') === soll && g.pflSpeicher === 2 && g.pflArbeit === 2 && g.unrat === 0
      && !g.hoch.some(h => /Mein Garten/.test(h)) && g.vorgemerkt === 'nein' && g.lokalBleibt.join(',') === 'Nur hier';
    melde('Der Pull frischt Gärten und Pflanzungen auch im ARBEITSSPEICHER auf — ein frisch angemeldetes Gerät überschreibt sie nicht mit „Mein Garten"', ok,
      ok ? '2 Gärten und 2 Pflanzungen im Speicher UND im Arbeitsspeicher (Unrat aus der Cloud gesiebt: 3 + 2) · nichts mit „Mein Garten" hochgeschoben · ungesendete lokale Änderung bleibt (' + g.lokalBleibt.join(',') + ')'
        : (g.fehler ? 'Ausnahme: ' + g.fehler
          : 'Cloud hatte „' + soll + '" + 2 Pflanzungen (dazu 3 + 2 Eintraege Unrat) → Speicher: „' + g.speicher.join(',') + '" (' + g.pflSpeicher + ' Pfl.) · Arbeitsspeicher: „' + g.arbeit.join(',') + '" (' + g.pflArbeit + ' Pfl.) · Unrat bei den Pflanzungen: ' + g.unrat
            + (g.hoch.length ? ' · HOCHGESCHOBEN: ' + g.hoch.join(' | ') : '') + ' · zum Hochladen vorgemerkt: ' + g.vorgemerkt + ' · lokal ungesendet danach: „' + (g.lokalBleibt || []).join(',') + '"'));
  }

  // ── v33.65 · Zwei Geräte, EIN Konto (Auftrag P-F, Hypothese H1) ──────────
  // Fernando: „Zum Teil sieht man neu eingetragene Pflanzen oder Informationen nicht.
  // Allgemein werden viele Informationen wieder gelöscht." Gemessen wird der Login-Abgleich
  // (gsSyncUserDataOnLogin) mit ZWEI Ständen im selben Konto: der Speicher wird zwischen
  // „Gerät A" und „Gerät B" umgeschaltet, der Server ist eine gestellte Cloud. Bis v33.64
  // arbeitete der Abgleich mit GANZEN Listen: ungesendet lokal → die ganze lokale Liste
  // gewinnt und überschreibt die Cloud (was ein anderes Gerät dort hinzugefügt hat, ist weg);
  // sauber → die ganze Cloud-Liste ersetzt die lokale. Jetzt: je Eintrag, mit Löschmarken.
  const z = await page.evaluate(async () => {
    const raus = {};
    const echtFetch = window.sbFetch, echtLogged = window.sbIsLoggedIn;
    const warte = (ms) => new Promise(r2 => setTimeout(r2, ms));
    const cloud = {};
    let online = true;
    const TAB = /\/rest\/v1\/(user_plants|user_gardens|user_app_state)/;
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {}; const m = (opts.method || 'GET').toUpperCase();
      const tab = (pfad.match(TAB) || [])[1];
      if (tab && (m === 'POST' || m === 'PATCH')) {
        try { cloud[tab] = { data: JSON.parse(opts.body).data, updated_at: new Date().toISOString() }; } catch (_) {}
        return { data: [{}], error: null, status: 200 };
      }
      if (tab && m === 'GET') return cloud[tab] ? { data: [cloud[tab]], error: null, status: 200 } : { data: [], error: null, status: 200 };
      return { data: [], error: null, status: 200 };
    };
    window.sbIsLoggedIn = () => online;
    // Der Push direkt nach dem Abgleich geht ueber flushNow() — den Beacon-Weg mit ROHEM fetch (sync_check, Kopf).
    const echtRaw = window.fetch, exp0 = localStorage.getItem('gs_sb_expires');
    window.fetch = async function (url, opts) {
      const tab = (String(url).match(TAB) || [])[1];
      if (tab && opts && opts.body) { try { cloud[tab] = { data: JSON.parse(opts.body).data, updated_at: new Date().toISOString() }; } catch (_) {} return new Response('[{}]', { status: 200, headers: { 'Content-Type': 'application/json' } }); }
      return echtRaw.apply(this, arguments);
    };
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3));
    const snap = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; };
    const lade = (o) => {
      window._gsSyncPullInProgress = true;
      try {
        localStorage.clear();
        Object.keys(o).forEach(k => localStorage.setItem(k, o[k]));
      } finally { window._gsSyncPullInProgress = false; }
      ['gs_sync_dirty', 'gs_sync_dirty_at_plants', 'gs_sync_dirty_at_garden', 'gs_sync_dirty_at_state', 'gs_sync_synced_at_plants', 'gs_sync_synced_at_garden'].forEach(k => { if (k in o) localStorage.setItem(k, o[k]); else localStorage.removeItem(k); });
      const rd = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
      myPlants = rd('ps_myplants'); gardens = rd('gs_gardens'); plantings = rd('gs_plantings');
    };
    const ids = (a) => (a || []).map(x => x.id).sort().join(',');
    const lies = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
    const tasks = (t) => ({ water: { active: true, intervalDays: 3, lastDone: t } });
    const T0 = '2026-11-01T08:00:00.000Z';
    const login = async () => { online = true; window._gsInitialSyncDone = false; await gsSyncUserDataOnLogin(); await warte(1500); };
    const sichern = async () => { window._gsInitialSyncDone = true; await warte(1500); };   // Flush (500 ms entprellt)
    try {
      localStorage.setItem('gs_sb_uid', 'nutzer-A'); localStorage.setItem('gs_last_active_uid', 'nutzer-A');
      window.gsRequire = () => true;
      // ══ H1a · Pflanzen: A trägt X ein, B (alter Stand, ungesendet durch Abhaken) meldet sich an ══
      lade({ gs_sb_uid: 'nutzer-A', gs_last_active_uid: 'nutzer-A', gs_sb_token: localStorage.getItem('gs_sb_token') || '' });
      window._gsInitialSyncDone = true;
      myPlants = [{ id: 'mp_P1', name: 'Tomate', tasks: tasks(T0) }, { id: 'mp_Q1', name: 'Minze', tasks: tasks(T0) }];
      savePlantsToStorage(); await sichern();
      const a1 = snap();                                         // Stand nach dem ersten Hochladen — beide Geräte kennen ihn
      const gerB = Object.assign({}, a1);
      await warte(40);
      myPlants.push({ id: 'mp_X', name: 'Neue Basilikum', tasks: tasks(T0) });   // Gerät A: NEU eingetragen
      savePlantsToStorage(); await sichern();
      const a2 = snap();
      raus.h1a_cloudNachA = ids((cloud.user_plants.data || {}).plants);
      lade(gerB);                                                // Gerät B: alter Stand
      await warte(40);
      online = false;                                            // … unterwegs ohne Netz: abhaken
      myPlants.find(p => p.id === 'mp_P1').tasks.water.lastDone = '2026-11-18T07:00:00.000Z';
      savePlantsToStorage(); await warte(800);
      raus.h1a_bDirty = !!localStorage.getItem('gs_sync_dirty_at_plants');
      await login();
      raus.h1a_bIds = ids(lies('ps_myplants'));
      raus.h1a_bVar = ids(myPlants);
      raus.h1a_bAbgehakt = (lies('ps_myplants').find(p => p.id === 'mp_P1') || { tasks: { water: {} } }).tasks.water.lastDone;
      raus.h1a_cloudIds = ids((cloud.user_plants.data || {}).plants);
      raus.h1a_cloudAbgehakt = (((cloud.user_plants.data || {}).plants || []).find(p => p.id === 'mp_P1') || { tasks: { water: {} } }).tasks.water.lastDone;

      // ══ H1b · sauberes Gerät, Cloud hat mehr: bekommt alles (Wächter gegen „lokal gewinnt immer") ══
      lade(a1);
      await login();
      raus.h1b_ids = ids(lies('ps_myplants'));
      raus.h1b_dirty = localStorage.getItem('gs_sync_dirty') || '';

      // ══ H1c · Gärten und Pflanzungen: dieselbe Rechnung ══
      for (const k of Object.keys(cloud)) delete cloud[k];
      lade({ gs_sb_uid: 'nutzer-A', gs_last_active_uid: 'nutzer-A' });
      window._gsInitialSyncDone = true;
      gardens = [{ id: 'g_1', name: 'Hochbeet' }];
      plantings = [{ id: 'pl_1', gardenId: 'g_1', name: 'Karotte', date: '2026-10-01', tasks: tasks(T0) }];
      saveGardenData(); await sichern();
      const g1 = snap();
      await warte(40);
      plantings.push({ id: 'pl_2', gardenId: 'g_1', name: 'Neue Zucchini', date: '2026-11-18', tasks: tasks(T0) });
      gardens.push({ id: 'g_2', name: 'Balkon' });
      saveGardenData(); await sichern();
      lade(g1); await warte(40);
      online = false;
      plantings.find(p => p.id === 'pl_1').tasks.water.lastDone = '2026-11-18T07:00:00.000Z';
      saveGardenData(); await warte(800);
      await login();
      raus.h1c_pfl = ids(lies('gs_plantings')); raus.h1c_gaerten = ids(lies('gs_gardens'));
      raus.h1c_cloudPfl = ids((cloud.user_gardens.data || {}).plantings); raus.h1c_cloudGaerten = ids((cloud.user_gardens.data || {}).gardens);
      raus.h1c_abgehakt = (lies('gs_plantings').find(p => p.id === 'pl_1') || { tasks: { water: {} } }).tasks.water.lastDone;

      // ══ H1d · LÖSCHEN darf nicht wiederauferstehen ══
      for (const k of Object.keys(cloud)) delete cloud[k];
      lade({ gs_sb_uid: 'nutzer-A', gs_last_active_uid: 'nutzer-A' });
      window._gsInitialSyncDone = true;
      myPlants = [{ id: 'mp_P1', name: 'Tomate', tasks: tasks(T0) }, { id: 'mp_X', name: 'Basilikum', tasks: tasks(T0) }];
      plantings = [{ id: 'pl_1', gardenId: 'g_1', name: 'Karotte', date: '2026-10-01', tasks: tasks(T0) }, { id: 'pl_2', gardenId: 'g_1', name: 'Zucchini', date: '2026-10-01', tasks: tasks(T0) }];
      gardens = [{ id: 'g_1', name: 'Hochbeet' }];
      savePlantsToStorage(); saveGardenData(); await sichern();
      const d1 = snap();
      await warte(40);
      lade(d1);                                                   // Gerät B: ändert P1 und pl_1 (ohne Netz), VOR dem Löschen auf A
      online = false;
      myPlants.find(p => p.id === 'mp_P1').tasks.water.lastDone = '2026-11-18T06:00:00.000Z';
      plantings.find(p => p.id === 'pl_1').tasks.water.lastDone = '2026-11-18T06:00:00.000Z';
      myPlants.find(p => p.id === 'mp_X').name = 'Basilikum (B)';
      savePlantsToStorage(); saveGardenData(); await warte(800);
      const dB = snap();
      await warte(60);
      lade(d1); online = true; window._gsInitialSyncDone = true;  // Gerät A: LÖSCHT P1 und pl_1 — danach
      myPlants = myPlants.filter(p => p.id !== 'mp_P1'); plantings = plantings.filter(p => p.id !== 'pl_1');
      savePlantsToStorage(); saveGardenData(); await sichern();
      raus.h1d_cloudNachA = ids((cloud.user_plants.data || {}).plants) + ' | ' + ids((cloud.user_gardens.data || {}).plantings);
      raus.h1d_marken = localStorage.getItem('gs_geloescht') ? 'ja' : 'nein';
      lade(dB); await login();
      raus.h1d_bPfl = ids(lies('ps_myplants')); raus.h1d_bPlant = ids(lies('gs_plantings'));
      raus.h1d_cloudPfl = ids((cloud.user_plants.data || {}).plants); raus.h1d_cloudPlant = ids((cloud.user_gardens.data || {}).plantings);
      raus.h1d_bName = (lies('ps_myplants').find(p => p.id === 'mp_X') || {}).name;
      // ══ H6 · eine Änderung WÄHREND eines laufenden Pushes geht nicht verloren ══
      // (Bestandsaufnahme „Sofort sichern": `_flush` schrieb am Ende `_setDirty(stillDirty)` — den Stand
      // vom BEGINN. Was in den Sekunden des Pushes vorgemerkt wurde, war danach „sauber".)
      for (const k of Object.keys(cloud)) delete cloud[k];
      lade({ gs_sb_uid: 'nutzer-A', gs_last_active_uid: 'nutzer-A' });
      online = true; window._gsInitialSyncDone = true;
      const schnell = window.sbFetch;
      window.sbFetch = async function (pfad, opts) {
        if (/user_plants/.test(pfad) && opts && (opts.method || '').toUpperCase() === 'POST') await warte(500);   // ein langsames Netz
        return schnell.apply(this, arguments);
      };
      myPlants = [{ id: 'mp_A', name: 'Erste', tasks: tasks(T0) }];
      savePlantsToStorage();
      await warte(800);                                                // Push laeuft (ab 500 ms, dauert 500 ms)
      myPlants.push({ id: 'mp_B', name: 'Zweite, waehrend des Pushes', tasks: tasks(T0) });
      savePlantsToStorage();
      await warte(4000);
      window.sbFetch = schnell;
      raus.h6_cloud = ids((cloud.user_plants.data || {}).plants);
      raus.h6_dirty = localStorage.getItem('gs_sync_dirty') || '';
      // ══ H7 · Beim Schliessen gehen ALLE Blobs hinaus, auch wenn ein Push noch laeuft ══
      for (const k of Object.keys(cloud)) delete cloud[k];
      const gestartet = [];
      const rawStub = window.fetch;
      window.fetch = async function (url, opts) {
        const tab = (String(url).match(TAB) || [])[1];
        if (tab && opts && opts.body) { gestartet.push(tab); await warte(250); cloud[tab] = { data: JSON.parse(opts.body).data, updated_at: new Date().toISOString() }; return new Response('[{}]', { status: 200 }); }
        return rawStub.apply(this, arguments);
      };
      localStorage.setItem('gs_sb_token', 'x.y.z');
      myPlants = [{ id: 'mp_A', name: 'Erste', tasks: tasks(T0) }]; gardens = [{ id: 'g_1', name: 'Beet' }];
      savePlantsToStorage(); saveGardenData();
      gsCloudSync.markDirty('state');
      gsCloudSync.flushNow();                                         // wie pagehide: nicht abwarten
      await warte(60);
      raus.h7_gestartet = gestartet.slice().sort().join(',');         // alle drei SOFORT unterwegs?
      await warte(900);
      window.fetch = rawStub;
      raus.h7_cloud = Object.keys(cloud).sort().join(',');
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally { window.sbFetch = echtFetch; window.sbIsLoggedIn = echtLogged; window.fetch = echtRaw; if (exp0 == null) localStorage.removeItem('gs_sb_expires'); else localStorage.setItem('gs_sb_expires', exp0); }
    return raus;
  });
  {
    const mk = (frage, ok, gut, schlecht) => melde(frage, ok && !z.fehler, ok && !z.fehler ? gut : (z.fehler ? 'Ausnahme: ' + z.fehler : schlecht));
    mk('H1a · Gerät A trägt eine Pflanze ein, Gerät B (alter Stand, ungesendet) meldet sich an → die neue Pflanze steht auf B UND in der Cloud, Bs Abhaken auch',
      z.h1a_bDirty && z.h1a_bIds === 'mp_P1,mp_Q1,mp_X' && z.h1a_cloudIds === 'mp_P1,mp_Q1,mp_X' && /^2026-11-18/.test(z.h1a_bAbgehakt || '') && /^2026-11-18/.test(z.h1a_cloudAbgehakt || ''),
      'B: ' + z.h1a_bIds + ' · Cloud: ' + z.h1a_cloudIds + ' · Abhaken auf beiden',
      'B ungesendet=' + z.h1a_bDirty + ' · Cloud nach A: ' + z.h1a_cloudNachA + ' · B danach: ' + z.h1a_bIds + ' (Arbeitsspeicher ' + z.h1a_bVar + ') · Cloud danach: ' + z.h1a_cloudIds + ' · Abhaken B/Cloud: ' + z.h1a_bAbgehakt + ' / ' + z.h1a_cloudAbgehakt);
    mk('H1b · ein sauberes Gerät bekommt, was die Cloud mehr hat — und markiert dabei nichts als ungesendet',
      z.h1b_ids === 'mp_P1,mp_Q1,mp_X' && !/plants/.test(z.h1b_dirty || ''),
      'B: ' + z.h1b_ids + ' · nichts ungesendet',
      'B: ' + z.h1b_ids + ' · gs_sync_dirty = ' + z.h1b_dirty);
    mk('H1c · Gärten und Pflanzungen: neue Pflanzung und neuer Garten von A überleben Bs ungesendetes Abhaken',
      z.h1c_pfl === 'pl_1,pl_2' && z.h1c_gaerten === 'g_1,g_2' && z.h1c_cloudPfl === 'pl_1,pl_2' && z.h1c_cloudGaerten === 'g_1,g_2' && /^2026-11-18/.test(z.h1c_abgehakt || ''),
      'B und Cloud: Pflanzungen ' + z.h1c_pfl + ' · Gärten ' + z.h1c_gaerten + ' · Abhaken bleibt',
      'B: Pflanzungen ' + z.h1c_pfl + ', Gärten ' + z.h1c_gaerten + ' · Cloud: ' + z.h1c_cloudPfl + ', ' + z.h1c_cloudGaerten + ' · Abhaken: ' + z.h1c_abgehakt);
    mk('H6 · eine Änderung, die während eines laufenden Pushes vorgemerkt wird, geht nicht verloren',
      z.h6_cloud === 'mp_A,mp_B',
      'beide Pflanzen in der Cloud · nichts mehr ungesendet',
      'Cloud: ' + z.h6_cloud + ' (die zweite fehlt) · ungesendet danach: „' + (z.h6_dirty || '(nichts)') + '“ — der Stand galt als gesichert');
    mk('H7 · beim Schliessen der App (Sofort-Flush) gehen alle drei Blobs GLEICHZEITIG hinaus — nicht nacheinander',
      z.h7_gestartet === 'user_app_state,user_gardens,user_plants' && z.h7_cloud === 'user_app_state,user_gardens,user_plants',
      'drei Anfragen binnen 60 ms unterwegs · alle drei angekommen',
      'nach 60 ms unterwegs: „' + z.h7_gestartet + '“ · angekommen: „' + z.h7_cloud + '“ — der zweite und dritte Blob warten auf eine Antwort, die nach dem Verbergen der App nie kommt');
    mk('H1d · auf A gelöscht → kommt auf B (das die Pflanze noch änderte) nicht wieder, weder lokal noch in der Cloud — und Bs andere Änderung bleibt',
      z.h1d_marken === 'ja' && z.h1d_bPfl === 'mp_X' && z.h1d_bPlant === 'pl_2' && z.h1d_cloudPfl === 'mp_X' && z.h1d_cloudPlant === 'pl_2' && z.h1d_bName === 'Basilikum (B)',
      'Löschmarken auf A · B: ' + z.h1d_bPfl + ' / ' + z.h1d_bPlant + ' · Cloud: ' + z.h1d_cloudPfl + ' / ' + z.h1d_cloudPlant + ' · Bs Umbenennung bleibt',
      'Löschmarken: ' + z.h1d_marken + ' · Cloud nach A: ' + z.h1d_cloudNachA + ' · B danach: ' + z.h1d_bPfl + ' / ' + z.h1d_bPlant + ' · Cloud danach: ' + z.h1d_cloudPfl + ' / ' + z.h1d_cloudPlant + ' · Name: ' + z.h1d_bName);
  }

  // ── Gegenpruefung blob (19.11.2026) · H8: Plan speichern, waehrend der Garten-Blob NICHT LESBAR ist ──
  // gsPPsavePlan schreibt seit der Reparatur nur noch ueber einen GELESENEN Blob — und merkt den Plan bei
  // einem Lesefehler vor (markDirty('garden')). Der Fall der Reparatur stellte markDirty durch einen Zaehler
  // und sah deshalb nur die Funktion, nicht den ABGLEICH dahinter: der schob 500 ms spaeter den LOKALEN
  // Garten-Blob hoch — auf einem frisch angemeldeten Geraet, dessen Start-Abgleich am selben Blob gescheitert
  // war, ein Blob ohne die Gaerten, Pflanzungen, Plaene, current und Tracks der Cloud. Und der naechste
  // erfolgreiche Abgleich behielt bei „ungesendet" die GANZE lokale Planliste (und current, Tracks), der Push
  // danach ersetzte die der Cloud. Gemessen wird hier der ganze Weg mit dem ECHTEN gsCloudSync und dem
  // ECHTEN Login-Abgleich gegen eine gestellte Cloud: was steht am Ende in der Cloud und auf dem Geraet?
  const h8 = await page.evaluate(async () => {
    const raus = {};
    const warte = (ms) => new Promise(r2 => setTimeout(r2, ms));
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch, toast: window.showProfileToast, agent: window.gsAgentScheduleNotifications };
    const exp0 = localStorage.getItem('gs_sb_expires'), tok0 = localStorage.getItem('gs_sb_token');
    const TAB = /\/rest\/v1\/(user_plants|user_gardens|user_app_state)/;
    const cloud = {};
    let gartenLesbar = false;   // das Netz wackelt: das LESEN des Garten-Blobs scheitert (503), Schreiben ginge
    const nimm = (tab, body) => { try { cloud[tab] = { data: JSON.parse(body).data, updated_at: new Date().toISOString() }; } catch (_) {} };
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {}; const m = (opts.method || 'GET').toUpperCase();
      const tab = (String(pfad).match(TAB) || [])[1];
      if (tab && (m === 'POST' || m === 'PATCH')) { nimm(tab, opts.body); return { data: [{}], error: null, status: 200 }; }
      if (tab && m === 'GET') {
        if (tab === 'user_gardens' && !gartenLesbar) return { data: null, error: { message: 'Service Unavailable', status: 503 }, status: 503 };
        return cloud[tab] ? { data: [cloud[tab]], error: null, status: 200 } : { data: [], error: null, status: 200 };
      }
      return { data: [], error: null, status: 200 };
    };
    window.fetch = async function (url, opts) {   // der Sofort-Flush nach dem Abgleich geht ueber rohes fetch (keepalive)
      const tab = (String(url).match(TAB) || [])[1];
      if (tab && opts && opts.body) { nimm(tab, opts.body); return new Response('[{}]', { status: 200, headers: { 'Content-Type': 'application/json' } }); }
      return echt.raw.apply(this, arguments);
    };
    window.sbIsLoggedIn = () => true;
    window.showProfileToast = () => {};
    window.gsAgentScheduleNotifications = async () => {};
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3));
    if (!tok0) localStorage.setItem('gs_sb_token', 'x.y.z');
    const lies = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
    const ids = (a) => (a || []).map(x => x && x.id).sort().join(',');
    // „Mein Garten" (gard_default) legt die Garten-Ansicht an, wenn die Liste leer ist — auch am Ende eines
    // GESCHEITERTEN Abgleichs. Nach dem naechsten Abgleich steht er zusaetzlich da; das ist kein Verlust und
    // wird unten nur genannt (blick → extra), gezaehlt wird ohne ihn.
    const ohneStd = (a) => (a || []).filter(x => !(x && x.id === 'gard_default'));
    const plaene = (a) => (a || []).map(p => p && (p.id === 'plan-alt' ? 'alt' : (p.plan && p.plan.summary === 'Neuer Plan H8' ? 'neu' : '?'))).sort().join(',');
    const blick = (d) => { d = d || {}; return { gaerten: ids(ohneStd(d.gardens)), pflanzungen: ids(d.plantings), plaene: plaene(d.plans), current: !!(d.current && d.current.plan), tracks: (d.gpx_tracks || []).length }; };
    try {
      // Die Cloud: ein Konto mit Garten, Pflanzung, einem Plan von einem anderen Geraet, dem offenen Plan und einem Track.
      cloud.user_gardens = { data: {
        gardens: [{ id: 'g_c', name: 'Hochbeet (Cloud)' }],
        plantings: [{ id: 'pl_c', gardenId: 'g_c', name: 'Karotte', date: '2026-10-01' }],
        plans: [{ id: 'plan-alt', created: '2026-05-01T00:00:00.000Z', title: 'Plan vom anderen Geraet', plan: { summary: 'alt', plants: [] } }],
        current: { plan: { summary: 'offen' } },
        gpx_tracks: [{ ts: 1767225600000, end: 1767229200000, points: [] }],
      }, updated_at: '2026-11-01T08:00:00.000Z' };
      raus.vorher = blick(cloud.user_gardens.data);
      // Dieses Geraet: frisch angemeldet (der Garten-Speicher ist geraeumt), der Start-Abgleich scheitert am Garten-Blob.
      ['gs_gardens', 'gs_plantings', 'gs_garden_plans', 'gs_garden_plan_current', 'gs_gpx_tracks', 'gs_sync_dirty', 'gs_sync_dirty_at_garden', 'gs_sync_synced_at_garden'].forEach(k => localStorage.removeItem(k));
      localStorage.setItem('gs_sb_uid', 'nutzer-H8'); localStorage.setItem('gs_last_active_uid', 'nutzer-H8');
      gardens = []; plantings = [];
      window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();
      raus.startOk = !!window._gsInitialSyncDone;
      // Die Person speichert einen Plan — das Lesen des Blobs scheitert wieder.
      window._gsPP = window._gsPP || {};
      _gsPP.plan = { summary: 'Neuer Plan H8', bed: { width_m: 2, length_m: 2 }, plants: [{ name: 'Pruefart', count: 1 }] }; _gsPP.data = { area: 4 };
      await gsPPsavePlan();
      await warte(1500);                     // ein entprellter Abgleich (500 ms) haette jetzt geschoben
      raus.s1 = blick(cloud.user_gardens.data);
      raus.s1_std = ((cloud.user_gardens.data || {}).gardens || []).some(x => x && x.id === 'gard_default');
      raus.s1_lokal = plaene(lies('gs_garden_plans'));
      // Das Netz ist wieder da: der naechste Abgleich (Pull, danach Push).
      gartenLesbar = true;
      window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();
      await warte(1500);
      raus.s2 = blick(cloud.user_gardens.data);
      raus.s2_std = ((cloud.user_gardens.data || {}).gardens || []).some(x => x && x.id === 'gard_default');
      raus.s2_lokal = { plaene: plaene(lies('gs_garden_plans')), gaerten: ids(ohneStd(lies('gs_gardens'))), current: !!(JSON.parse(localStorage.getItem('gs_garden_plan_current') || 'null') || {}).plan, tracks: lies('gs_gpx_tracks').length };
      raus.s2_ungesendet = localStorage.getItem('gs_sync_dirty_at_garden') ? 'ja' : 'nein';
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw; window.showProfileToast = echt.toast; window.gsAgentScheduleNotifications = echt.agent;
      if (exp0 == null) localStorage.removeItem('gs_sb_expires'); else localStorage.setItem('gs_sb_expires', exp0);
      if (tok0 == null) localStorage.removeItem('gs_sb_token');
    }
    return raus;
  });
  {
    const S = (o) => JSON.stringify(o);
    const voll = { gaerten: 'g_c', pflanzungen: 'pl_c', plaene: 'alt', current: true, tracks: 1 };
    const ende = { gaerten: 'g_c', pflanzungen: 'pl_c', plaene: 'alt,neu', current: true, tracks: 1 };
    const ok1 = !h8.fehler && h8.startOk === false && S(h8.s1) === S(voll) && !h8.s1_std && h8.s1_lokal === 'neu';
    const ok2 = ok1 && S(h8.s2) === S(ende) && h8.s2_lokal.plaene === 'alt,neu' && h8.s2_lokal.gaerten === 'g_c' && h8.s2_lokal.current && h8.s2_lokal.tracks === 1 && h8.s2_ungesendet === 'nein';
    melde('H8 · Plan gespeichert, waehrend der Garten-Blob nicht lesbar war (frisches Geraet, Start-Abgleich gescheitert) → die Cloud behaelt Gaerten, Pflanzungen, Plaene, current und Tracks — vor UND nach dem naechsten Abgleich, und der neue Plan kommt dazu',
      ok2,
      ok2 ? 'nach dem Lesefehler: Cloud unveraendert, Plan lokal · nach dem Abgleich: Cloud und Geraet ' + S(h8.s2) + (h8.s2_std ? ' (dazu „Mein Garten“ aus dem gescheiterten Start — kein Verlust)' : '')
      : h8.fehler ? 'Ausnahme: ' + h8.fehler
        : (!ok1 ? 'Start-Abgleich ok=' + h8.startOk + ' · Cloud 1,5 s nach dem Speichern: ' + S(h8.s1) + (h8.s1_std ? ' + „Mein Garten“' : '') + ' (vorher ' + S(h8.vorher) + ') · Plan lokal: „' + h8.s1_lokal + '“ — der Abgleich hat einen Blob hochgeschoben, der die Cloud nie gelesen hat'
          : 'nach dem naechsten Abgleich — Cloud: ' + S(h8.s2) + ' (erwartet ' + S(ende) + ') · Geraet: ' + S(h8.s2_lokal) + ' · ungesendet: ' + h8.s2_ungesendet));
  }

  // ── H9 · die Sperre gilt JE BLOB, in beide Richtungen ──
  // Der Pflanzen-Blob ist nicht lesbar, der Garten-Blob schon: eine neue Pflanze darf die Pflanzen der Cloud
  // nicht ersetzen (bis v33.68 ging ein GEFUELLTER Blob vor jedem Lesen hoch — nur ein leerer wartete), ein
  // neuer Garten geht trotzdem hoch (sonst waere die Sperre „nie schieben, solange irgendetwas klemmt").
  const h9 = await page.evaluate(async () => {
    const raus = {};
    const warte = (ms) => new Promise(r2 => setTimeout(r2, ms));
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch };
    const exp0 = localStorage.getItem('gs_sb_expires'), tok0 = localStorage.getItem('gs_sb_token');
    const TAB = /\/rest\/v1\/(user_plants|user_gardens|user_app_state)/;
    const cloud = {};
    let pflanzenLesbar = false;
    const nimm = (tab, body) => { try { cloud[tab] = { data: JSON.parse(body).data, updated_at: new Date().toISOString() }; } catch (_) {} };
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {}; const m = (opts.method || 'GET').toUpperCase();
      const tab = (String(pfad).match(TAB) || [])[1];
      if (tab && (m === 'POST' || m === 'PATCH')) { nimm(tab, opts.body); return { data: [{}], error: null, status: 200 }; }
      if (tab && m === 'GET') {
        if (tab === 'user_plants' && !pflanzenLesbar) return { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 };
        return cloud[tab] ? { data: [cloud[tab]], error: null, status: 200 } : { data: [], error: null, status: 200 };
      }
      return { data: [], error: null, status: 200 };
    };
    window.fetch = async function (url, opts) {
      const tab = (String(url).match(TAB) || [])[1];
      if (tab && opts && opts.body) { nimm(tab, opts.body); return new Response('[{}]', { status: 200, headers: { 'Content-Type': 'application/json' } }); }
      return echt.raw.apply(this, arguments);
    };
    window.sbIsLoggedIn = () => true;
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3));
    if (!tok0) localStorage.setItem('gs_sb_token', 'x.y.z');
    const ids = (a) => (a || []).filter(x => !(x && x.id === 'gard_default')).map(x => x && x.id).sort().join(',');
    try {
      cloud.user_plants = { data: { plants: [{ id: 'mp_c', name: 'Tomate (Cloud)' }], diary: [{ id: 'tb_c', ts: '2026-10-01T08:00:00.000Z', text: 'Cloud-Eintrag' }] }, updated_at: '2026-11-01T08:00:00.000Z' };
      cloud.user_gardens = { data: { gardens: [{ id: 'g_c', name: 'Hochbeet (Cloud)' }], plantings: [], plans: [] }, updated_at: '2026-11-01T08:00:00.000Z' };
      ['ps_myplants', 'gs_gartentagebuch', 'gs_gardens', 'gs_plantings', 'gs_garden_plans', 'gs_sync_dirty', 'gs_sync_dirty_at_plants', 'gs_sync_dirty_at_garden', 'gs_sync_synced_at_plants', 'gs_sync_synced_at_garden'].forEach(k => localStorage.removeItem(k));
      localStorage.setItem('gs_sb_uid', 'nutzer-H9'); localStorage.setItem('gs_last_active_uid', 'nutzer-H9');
      myPlants = []; gardens = []; plantings = [];
      window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();                      // Pflanzen-Blob: Netzfehler · Garten-Blob: gelesen
      raus.startOk = !!window._gsInitialSyncDone;
      myPlants.push({ id: 'mp_neu', name: 'Neue Minze' }); savePlantsToStorage();
      gardens.push({ id: 'g_neu', name: 'Balkon (neu)' }); saveGardenData();
      await warte(1500);
      raus.s1 = { pflanzen: ids(cloud.user_plants.data.plants), tagebuch: (cloud.user_plants.data.diary || []).length, gaerten: ids(cloud.user_gardens.data.gardens),
                  pflWartet: localStorage.getItem('gs_sync_dirty_at_plants') ? 'ja' : 'nein' };
      pflanzenLesbar = true;
      window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();
      await warte(1500);
      raus.s2 = { pflanzen: ids(cloud.user_plants.data.plants), lokal: ids(JSON.parse(localStorage.getItem('ps_myplants') || '[]')) };
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw;
      if (exp0 == null) localStorage.removeItem('gs_sb_expires'); else localStorage.setItem('gs_sb_expires', exp0);
      if (tok0 == null) localStorage.removeItem('gs_sb_token');
    }
    return raus;
  });
  {
    const S = (o) => JSON.stringify(o);
    const ok = !h9.fehler && h9.startOk === false
      && h9.s1 && h9.s1.pflanzen === 'mp_c' && h9.s1.tagebuch === 1 && h9.s1.pflWartet === 'ja' && h9.s1.gaerten === 'g_c,g_neu'
      && h9.s2 && h9.s2.pflanzen === 'mp_c,mp_neu' && h9.s2.lokal === 'mp_c,mp_neu';
    melde('H9 · die Sperre gilt je Blob: der nicht gelesene Pflanzen-Blob wartet (die Cloud behaelt Pflanzen und Tagebuch), der gelesene Garten-Blob geht hoch — und nach dem naechsten Abgleich kommt die neue Pflanze dazu',
      ok,
      ok ? 'vor dem Lesen: Cloud-Pflanzen ' + h9.s1.pflanzen + ', Tagebuch ' + h9.s1.tagebuch + ', Gaerten ' + h9.s1.gaerten + ' · danach: ' + h9.s2.pflanzen
        : (h9.fehler ? 'Ausnahme: ' + h9.fehler : 'Start ok=' + h9.startOk + ' · 1,5 s nach dem Eintragen: ' + S(h9.s1) + ' (erwartet Pflanzen „mp_c“, Tagebuch 1, wartet „ja“, Gaerten „g_c,g_neu“) · nach dem Abgleich: ' + S(h9.s2)));
  }

  // ── Schlusspruefung blob (24.11.2026) · H10: offline geloescht bleibt geloescht ──
  // Seit H8 fuehrt der Abgleich Plaene und Tracks bei ungesendetem Stand JE EINTRAG zusammen. Ohne
  // Loeschmarke kaeme ein offline geloeschter Plan (und Track) damit aus der Cloud zurueck und ginge wieder
  // hoch — vor H8 gewann die ganze lokale Liste, das Loeschen hielt. Gemessen wird der ganze Weg mit den
  // ECHTEN Loesch-Funktionen: Geraet war abgeglichen, loescht ohne Empfang, ein anderes Geraet legt
  // inzwischen einen Plan und einen Track an, dann kommt das Netz zurueck.
  const h10 = await page.evaluate(async () => {
    const raus = {};
    const warte = (ms) => new Promise(r2 => setTimeout(r2, ms));
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch, toast: window.showProfileToast, frage: window.gsConfirmModal, liste: window.gsTrackOpenList, plaene: window.gsPPopenSavedPlans, agent: window.gsAgentScheduleNotifications };
    const exp0 = localStorage.getItem('gs_sb_expires'), tok0 = localStorage.getItem('gs_sb_token');
    const TAB = /\/rest\/v1\/(user_plants|user_gardens|user_app_state)/;
    const cloud = {};
    let netz = false;
    const nimm = (tab, body) => { try { cloud[tab] = { data: JSON.parse(body).data, updated_at: new Date().toISOString() }; } catch (_) {} };
    const aus = { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 };
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {}; const m = (opts.method || 'GET').toUpperCase();
      if (!netz) return aus;
      const tab = (String(pfad).match(TAB) || [])[1];
      if (tab && (m === 'POST' || m === 'PATCH')) { nimm(tab, opts.body); return { data: [{}], error: null, status: 200 }; }
      if (tab && m === 'GET') return cloud[tab] ? { data: [cloud[tab]], error: null, status: 200 } : { data: [], error: null, status: 200 };
      return { data: [], error: null, status: 200 };
    };
    window.fetch = async function (url, opts) {
      const tab = (String(url).match(TAB) || [])[1];
      if (tab && opts && opts.body) { if (!netz) throw new TypeError('Failed to fetch'); nimm(tab, opts.body); return new Response('[{}]', { status: 200, headers: { 'Content-Type': 'application/json' } }); }
      return echt.raw.apply(this, arguments);
    };
    window.sbIsLoggedIn = () => true;
    window.showProfileToast = (x) => { raus.toast = (x && x.title) || String(x); };
    window.gsConfirmModal = async () => true;
    window.gsTrackOpenList = () => {};
    window.gsPPopenSavedPlans = () => {};
    window.gsAgentScheduleNotifications = async () => {};
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3));
    if (!tok0) localStorage.setItem('gs_sb_token', 'x.y.z');
    const lies = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
    const ids = (a) => (a || []).map(x => x && x.id).sort().join(',');
    const tss = (a) => (a || []).map(x => x && x.ts).sort().join(',');
    const P = (id, tag) => ({ id: id, created: '2026-0' + tag + '-01T00:00:00.000Z', title: id, plan: { summary: id, plants: [] } });
    try {
      const stand = { gardens: [{ id: 'g_c', name: 'Hochbeet' }], plantings: [], plans: [P('plan-a', 5), P('plan-b', 6)], current: null,
                      gpx_tracks: [{ ts: 1767225600000, end: 1767229200000, points: [] }, { ts: 1767312000000, end: 1767315600000, points: [] }] };
      cloud.user_gardens = { data: JSON.parse(JSON.stringify(stand)), updated_at: '2026-11-01T08:00:00.000Z' };
      // Dieses Geraet: derselbe Stand, abgeglichen (nichts ungesendet).
      ['gs_sync_dirty', 'gs_sync_dirty_at_garden', 'gs_sync_dirty_at_state', 'gs_garden_plan_current', 'gs_geloescht'].forEach(k => localStorage.removeItem(k));
      localStorage.setItem('gs_sb_uid', 'nutzer-H10'); localStorage.setItem('gs_last_active_uid', 'nutzer-H10');
      localStorage.setItem('gs_gardens', JSON.stringify(stand.gardens)); localStorage.setItem('gs_plantings', '[]');
      localStorage.setItem('gs_garden_plans', JSON.stringify(stand.plans)); localStorage.setItem('gs_gpx_tracks', JSON.stringify(stand.gpx_tracks));
      localStorage.setItem('gs_sync_synced_at_garden', '2026-11-01T08:00:00.000Z'); localStorage.setItem('gs_sync_synced_at_state', '2026-11-01T08:00:00.000Z');
      gardens = stand.gardens.slice(); plantings = [];
      window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
      // Ohne Empfang: einen Plan und einen Track loeschen — mit den Funktionen, die die Knoepfe rufen.
      netz = false;
      await gsPPdeletePlan('plan-a');
      await gsTrackDelete(0);
      await warte(900);
      raus.l1 = { plaene: ids(lies('gs_garden_plans')), tracks: lies('gs_gpx_tracks').length, wartet: localStorage.getItem('gs_sync_dirty_at_garden') ? 'ja' : 'nein' };
      raus.c1 = { plaene: ids(cloud.user_gardens.data.plans), tracks: (cloud.user_gardens.data.gpx_tracks || []).length };
      // Inzwischen legt ein ANDERES Geraet einen Plan und einen Track an.
      cloud.user_gardens.data.plans.push(P('plan-c', 7));
      cloud.user_gardens.data.gpx_tracks.push({ ts: 1767398400000, end: 1767402000000, points: [] });
      cloud.user_gardens.updated_at = '2026-11-20T08:00:00.000Z';
      // Das Netz ist wieder da.
      netz = true;
      await gsSyncUserDataOnLogin();
      await warte(1500);
      raus.l2 = { plaene: ids(lies('gs_garden_plans')), tracks: tss(lies('gs_gpx_tracks')) };
      raus.c2 = { plaene: ids(cloud.user_gardens.data.plans), tracks: tss(cloud.user_gardens.data.gpx_tracks) };
      raus.marken = Object.keys((((cloud.user_app_state || {}).data || {}).geloescht || {})).sort().join(',');
      raus.wartet2 = localStorage.getItem('gs_sync_dirty_at_garden') ? 'ja' : 'nein';
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw; window.showProfileToast = echt.toast;
      window.gsConfirmModal = echt.frage; window.gsTrackOpenList = echt.liste; window.gsPPopenSavedPlans = echt.plaene; window.gsAgentScheduleNotifications = echt.agent;
      if (exp0 == null) localStorage.removeItem('gs_sb_expires'); else localStorage.setItem('gs_sb_expires', exp0);
      if (tok0 == null) localStorage.removeItem('gs_sb_token');
    }
    return raus;
  });
  {
    const S = (o) => JSON.stringify(o);
    const T = '1767312000000,1767398400000';
    const ok1 = !h10.fehler && h10.l1 && h10.l1.plaene === 'plan-b' && h10.l1.tracks === 1 && h10.l1.wartet === 'ja' && h10.c1.plaene === 'plan-a,plan-b' && h10.c1.tracks === 2;
    const ok2 = ok1 && h10.l2.plaene === 'plan-b,plan-c' && h10.l2.tracks === T && h10.c2.plaene === 'plan-b,plan-c' && h10.c2.tracks === T
      && h10.marken.indexOf('gs_garden_plans') >= 0 && h10.marken.indexOf('gs_gpx_tracks') >= 0 && h10.wartet2 === 'nein';
    melde('H10 · offline geloescht bleibt geloescht: ein ohne Empfang geloeschter Plan und Track kommt beim naechsten Abgleich NICHT aus der Cloud zurueck, geht dort mit weg — und der Plan und der Track eines anderen Geraets kommen dazu',
      ok2,
      ok2 ? 'ohne Empfang: lokal ' + S(h10.l1) + ', Cloud noch ' + S(h10.c1) + ' · nach dem Abgleich: Geraet und Cloud ' + S(h10.c2) + ' · Loeschmarken im state-Blob: ' + h10.marken
        : h10.fehler ? 'Ausnahme: ' + h10.fehler
          : (!ok1 ? 'ohne Empfang — lokal: ' + S(h10.l1) + ' (erwartet plan-b, 1 Track, wartet ja) · Cloud: ' + S(h10.c1)
            : 'nach dem Abgleich — Geraet: ' + S(h10.l2) + ' · Cloud: ' + S(h10.c2) + ' (erwartet plan-b,plan-c und Tracks ' + T + ') · Marken: „' + h10.marken + '“ · wartet: ' + h10.wartet2));
  }

  // ── H11 · ein UNGESENDETER state auf einem Geraet, das nie abgeglichen hat, wird gemischt ──
  // Die Sperre „erst lesen" (H9) haelt den state-Blob zurueck, bis er gelesen ist. Beim Lesen wurde ein
  // ungesendeter Stand aber uebersprungen (lokal gewinnt ganz) und danach hochgeschoben: der EINE neue
  // Favorit eines frischen Geraets ersetzte die zwanzig der Cloud — nur eben nach dem Lesen. Zwei Richtungen:
  // (a) nie abgeglichen → zusammenfuehren; (b) schon abgeglichen → der lokale Stand bleibt eine Entscheidung
  // (ein entfernter Favorit kommt nicht zurueck).
  const h11 = await page.evaluate(async () => {
    const raus = {};
    const warte = (ms) => new Promise(r2 => setTimeout(r2, ms));
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch, agent: window.gsAgentScheduleNotifications };
    const exp0 = localStorage.getItem('gs_sb_expires'), tok0 = localStorage.getItem('gs_sb_token');
    const TAB = /\/rest\/v1\/(user_plants|user_gardens|user_app_state)/;
    const cloud = {};
    let stateLesbar = false;
    const nimm = (tab, body) => { try { cloud[tab] = { data: JSON.parse(body).data, updated_at: new Date().toISOString() }; } catch (_) {} };
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {}; const m = (opts.method || 'GET').toUpperCase();
      const tab = (String(pfad).match(TAB) || [])[1];
      if (tab && (m === 'POST' || m === 'PATCH')) { nimm(tab, opts.body); return { data: [{}], error: null, status: 200 }; }
      if (tab && m === 'GET') {
        if (tab === 'user_app_state' && !stateLesbar) return { data: null, error: { message: 'Service Unavailable', status: 503 }, status: 503 };
        return cloud[tab] ? { data: [cloud[tab]], error: null, status: 200 } : { data: [], error: null, status: 200 };
      }
      return { data: [], error: null, status: 200 };
    };
    window.fetch = async function (url, opts) {
      const tab = (String(url).match(TAB) || [])[1];
      if (tab && opts && opts.body) { nimm(tab, opts.body); return new Response('[{}]', { status: 200, headers: { 'Content-Type': 'application/json' } }); }
      return echt.raw.apply(this, arguments);
    };
    window.sbIsLoggedIn = () => true;
    window.gsAgentScheduleNotifications = async () => {};
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3));
    if (!tok0) localStorage.setItem('gs_sb_token', 'x.y.z');
    const zwanzig = []; for (let i = 1; i <= 20; i++) zwanzig.push('cloud-' + i);
    const lies = (k, v) => { try { return JSON.parse(localStorage.getItem(k) || v); } catch (_) { return JSON.parse(v); } };
    const STATE = ['ps_favs', 'ps_votes', 'gs_recipe_favs', 'gs_achievements', 'gs_reminder_prefs', 'gs_sync_dirty', 'gs_sync_dirty_at_state', 'gs_sync_synced_at_state'];
    const cloudStand = () => ({ data: { favs: zwanzig.slice(), votes: { 'idee-1': 1, 'idee-2': -1 }, recipe_favs: ['r1', 'r2'], reminder_prefs: { disabled: { p9: true } } }, updated_at: '2026-11-01T08:00:00.000Z' });
    try {
      // (a) frisches Geraet: der Start-Abgleich scheitert am state-Blob, dann EIN neuer Favorit und eine Stimme.
      cloud.user_app_state = cloudStand();
      STATE.forEach(k => localStorage.removeItem(k));
      localStorage.setItem('gs_sb_uid', 'nutzer-H11'); localStorage.setItem('gs_last_active_uid', 'nutzer-H11');
      favs = []; myVotes = {};
      window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();
      raus.a_start = !!window._gsInitialSyncDone;
      favs = ['lokal-neu']; localStorage.setItem('ps_favs', JSON.stringify(favs));
      localStorage.setItem('ps_votes', JSON.stringify({ 'idee-2': 1, 'idee-3': 1 }));
      gsCloudSync.markDirty('state');
      await warte(1500);
      raus.a_c1 = (cloud.user_app_state.data.favs || []).length;         // vor dem Lesen: die Cloud unveraendert
      stateLesbar = true;
      window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();
      await warte(1500);
      const cf = cloud.user_app_state.data.favs || [], lf = lies('ps_favs', '[]');
      raus.a_cloud = { zahl: cf.length, neu: cf.indexOf('lokal-neu') >= 0, alle20: zwanzig.every(x => cf.indexOf(x) >= 0) };
      raus.a_lokal = { zahl: lf.length, neu: lf.indexOf('lokal-neu') >= 0, spiegel: (typeof favs !== 'undefined' && Array.isArray(favs)) ? favs.length : -1 };
      raus.a_votes = JSON.stringify(cloud.user_app_state.data.votes || {});       // lokal gewinnt bei idee-2, idee-1 kommt dazu, idee-3 bleibt
      raus.a_rezepte = (cloud.user_app_state.data.recipe_favs || []).length;      // lokal nichts → der Cloud-Stand
      raus.a_erinnerung = JSON.stringify(cloud.user_app_state.data.reminder_prefs || {});
      raus.a_wartet = localStorage.getItem('gs_sync_dirty_at_state') ? 'ja' : 'nein';
      // (b) ein Geraet, das abgeglichen WAR: es entfernt einen Favoriten ohne Empfang — der kommt nicht zurueck.
      cloud.user_app_state = cloudStand();
      STATE.forEach(k => localStorage.removeItem(k));
      const neunzehn = zwanzig.slice(1);
      favs = neunzehn.slice(); localStorage.setItem('ps_favs', JSON.stringify(favs));
      localStorage.setItem('gs_sync_synced_at_state', '2026-11-01T08:00:00.000Z');
      gsCloudSync.markDirty('state');
      window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();
      await warte(1500);
      const cb = cloud.user_app_state.data.favs || [];
      raus.b_cloud = { zahl: cb.length, entfernt_zurueck: cb.indexOf('cloud-1') >= 0 };
      raus.b_lokal = lies('ps_favs', '[]').length;
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw; window.gsAgentScheduleNotifications = echt.agent;
      if (exp0 == null) localStorage.removeItem('gs_sb_expires'); else localStorage.setItem('gs_sb_expires', exp0);
      if (tok0 == null) localStorage.removeItem('gs_sb_token');
    }
    return raus;
  });
  {
    const S = (o) => JSON.stringify(o);
    const okA = !h11.fehler && h11.a_start === false && h11.a_c1 === 20
      && h11.a_cloud && h11.a_cloud.zahl === 21 && h11.a_cloud.neu && h11.a_cloud.alle20
      && h11.a_lokal.zahl === 21 && h11.a_lokal.neu && h11.a_lokal.spiegel === 21
      && h11.a_votes === S({ 'idee-2': 1, 'idee-3': 1, 'idee-1': 1 }) && h11.a_rezepte === 2
      && h11.a_erinnerung === S({ disabled: { p9: true } }) && h11.a_wartet === 'nein';
    const okB = okA && h11.b_cloud && h11.b_cloud.zahl === 19 && !h11.b_cloud.entfernt_zurueck && h11.b_lokal === 19;
    melde('H11 · state wird gemischt, wenn das Geraet ihn nie abgeglichen hat: der eine neue Favorit eines frischen Geraets kommt zu den zwanzig der Cloud (21, auch im Arbeitsspeicher), Stimmen und Erinnerungen bleiben — und auf einem abgeglichenen Geraet kommt ein entfernter Favorit NICHT zurueck',
      okB,
      okB ? 'frisch: Cloud ' + h11.a_cloud.zahl + ' Favoriten (vor dem Lesen 20, unberuehrt), Stimmen ' + h11.a_votes + ' · abgeglichen: Cloud ' + h11.b_cloud.zahl + ', der entfernte bleibt weg'
        : h11.fehler ? 'Ausnahme: ' + h11.fehler
          : (!okA ? 'frisches Geraet — Start ok=' + h11.a_start + ' · Cloud vor dem Lesen: ' + h11.a_c1 + ' · danach Cloud: ' + S(h11.a_cloud) + ' · Geraet: ' + S(h11.a_lokal) + ' · Stimmen: ' + h11.a_votes + ' · Rezepte: ' + h11.a_rezepte + ' · Erinnerung: ' + h11.a_erinnerung + ' · wartet: ' + h11.a_wartet + ' (erwartet 21 Favoriten mit allen zwanzig der Cloud)'
            : 'abgeglichenes Geraet — Cloud: ' + S(h11.b_cloud) + ' · lokal: ' + h11.b_lokal + ' (erwartet 19, der entfernte Favorit bleibt weg)'));
  }

  // ── SPEICHER-V2 Scheibe 4 · H16: ZWEI GERAETE, JE FELD (Brett 5d5b) ──
  // Geraet A hat eine ungesendete Aenderung im state-Blob, B hat inzwischen anderes geaendert. Bis hier ging der ganze Stand
  // von A hoch, alles von B war weg. Die gestellte Cloud verhaelt sich wie PostgREST: ein PATCH mit updated_at=eq.… trifft
  // nur die Zeile mit diesem Stempel, den neuen Stempel setzt der Trigger (live gelesen 23.12.2026), und jsonb gibt Objekte mit ANDERER Schluesselreihenfolge zurueck.
  const h16 = await page.evaluate(async () => {
    const raus = {}, warte = (ms) => new Promise(r2 => setTimeout(r2, ms)), C = (x) => JSON.parse(JSON.stringify(x));
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch, agent: window.gsAgentScheduleNotifications, set: localStorage.setItem };
    const exp0 = localStorage.getItem('gs_sb_expires'), tok0 = localStorage.getItem('gs_sb_token'), uid0 = localStorage.getItem('gs_sb_uid'), akt0 = localStorage.getItem('gs_last_active_uid');
    const TAB = /\/rest\/v1\/(user_plants|user_gardens|user_app_state)/;
    let cloud = {}, uhr = Date.parse('2026-12-01T08:00:00.000Z'), netz = true, log = [], verschlucke = false;
    const jsonb = (v) => Array.isArray(v) ? v.map(jsonb) : (v && typeof v === 'object') ? Object.keys(v).sort().reverse().reduce((o, k) => { o[k] = jsonb(v[k]); return o; }, {}) : v;
    const stempel = () => new Date(uhr += 1000).toISOString().replace('Z', '+00:00');
    const server = (pfad, m, body) => {
      const tab = (String(pfad).match(TAB) || [])[1]; if (!tab) return null;
      if (!netz) return { data: null, error: { message: 'Failed to fetch' }, status: 0 };
      if (m === 'GET') return { data: cloud[tab] ? [C(cloud[tab])] : [], error: null, status: 200 };
      const b = JSON.parse(body), f = String(pfad).match(/updated_at=eq\.([^&]+)/);
      if (tab === 'user_app_state') log.push(m);
      if (m === 'PATCH' && f && (!cloud[tab] || decodeURIComponent(f[1]) !== cloud[tab].updated_at)) return { data: [], error: null, status: 200 };
      cloud[tab] = { data: jsonb(b.data), updated_at: stempel() };
      if (verschlucke) { verschlucke = false; return { data: null, error: { message: 'Failed to fetch' }, status: 0 }; }
      return { data: [{ updated_at: cloud[tab].updated_at }], error: null, status: 200 };
    };
    window.sbFetch = async (pfad, o) => { o = o || {}; return server(pfad, (o.method || 'GET').toUpperCase(), o.body) || { data: [], error: null, status: 200 }; };
    window.fetch = async function (url, o) {
      const x = server(url, ((o && o.method) || 'GET').toUpperCase(), o && o.body);
      if (!x) return echt.raw.apply(this, arguments);
      if (x.error) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify(x.data), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    window.sbIsLoggedIn = () => true; window.gsAgentScheduleNotifications = async () => {};
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3)); if (!tok0) localStorage.setItem('gs_sb_token', 'x.y.z');
    const J = (k, v) => localStorage.setItem(k, JSON.stringify(v)), L = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return localStorage.getItem(k); } };
    const STAND = () => ({ favs: ['f1', 'f2', 'f3', 'f4'], votes: { i1: 1, i2: 1 }, recipe_favs: ['r1'], achievements: ['erster'], recent_searches: ['alt'], reminder_prefs: { disabled: { p1: true, p2: true } },
      dq_training: { v: 1, karten: { 'a|1': { box: 1, f: '2026-12-01' }, 'b|1': { box: 1, f: '2026-12-01' } }, tag: 'x' }, region: 'BE', dq_stats: { correct: 3, streak: 2 }, ui: { dark: '0' },
      confirmed_species: [{ name: 'Linde', ts: 1 }], garten_prefs: { bl_tab: 'heute' } });
    const FELDER = ['ps_favs', 'ps_votes', 'gs_recipe_favs', 'gs_achievements', 'gs_recent_searches', 'gs_reminder_prefs', 'gs_dq_training', 'gs_region', 'gs_dq_stats', 'gs_dark', 'gs_theme_color', 'gs_confirmed_species', 'gs_bl_tab'];
    const gemerkt = {}; FELDER.forEach(k => { gemerkt[k] = localStorage.getItem(k); });
    // wartet auf den ZUSTAND, nicht auf eine Zeit: der Push nach dem Abgleich darf auf einem langsamen Rechner laenger dauern
    const bis = async (ok, max) => { for (let i = 0; i < (max || 160) && !ok(); i++) await warte(50); await warte(60); };
    const sauber = () => !localStorage.getItem('gs_sync_dirty_at_state');
    const abgleich = async (max) => { window._gsInitialSyncDone = false; window._gsBlobGelesen = {}; window._gsStateKopf = null; await gsSyncUserDataOnLogin(); await bis(sauber, max); };
    const anfang = async () => {
      netz = true; cloud = { user_app_state: { data: jsonb(STAND()), updated_at: stempel() } };
      FELDER.concat(['gs_sync_dirty', 'gs_sync_dirty_at_state', 'gs_sync_synced_at_state', 'gs_sync_basis_state']).forEach(k => localStorage.removeItem(k));
      localStorage.setItem('gs_sb_uid', 'nutzer-H16'); localStorage.setItem('gs_last_active_uid', 'nutzer-H16');
      favs = []; myVotes = {}; await abgleich(); log = [];
    };
    const vonB = (f) => { const d = C(cloud.user_app_state.data); f(d); cloud.user_app_state = { data: jsonb(d), updated_at: stempel() }; };
    const aendereB = (d) => { d.achievements.push('von-B'); d.favs = d.favs.filter(x => x !== 'f2').concat('f-B'); d.votes.i3 = -1; delete d.votes.i2; delete d.reminder_prefs.disabled.p2; d.region = 'ZH';
      d.dq_training.karten['b|1'] = { box: 3, f: '2026-12-09' }; d.recent_searches.unshift('sucheB'); d.confirmed_species.push({ name: 'Eibe', ts: 2 }); d.recipe_favs.push('r-B'); d.ui.theme_color = 'blau'; };
    const aendereA = () => { favs = ['f2', 'f3', 'f4', 'f-A']; J('ps_favs', favs); J('ps_votes', { i1: -1, i2: 1 }); J('gs_reminder_prefs', { disabled: { p1: true, p2: true, p5: true } });
      const t = L('gs_dq_training'); t.karten['a|1'] = { box: 2, f: '2026-12-05' }; J('gs_dq_training', t); J('gs_recent_searches', ['sucheA', 'alt']); localStorage.setItem('gs_dark', '1'); J('gs_dq_stats', { correct: 4, streak: 3 }); gsCloudSync.markDirty('state'); };
    const bild = (d) => ({ favs: (d.favs || []).slice().sort().join(), votes: JSON.stringify(Object.keys(d.votes || {}).sort().map(k => k + d.votes[k])), erf: (d.achievements || []).join(), erin: Object.keys((d.reminder_prefs || {}).disabled || {}).sort().join(),
      karten: ['a|1', 'b|1'].map(k => (((d.dq_training || {}).karten || {})[k] || {}).box).join(), such: (d.recent_searches || []).join(), region: d.region, dark: String((d.ui || {}).dark), farbe: String((d.ui || {}).theme_color), stats: (d.dq_stats || {}).correct, arten: (d.confirmed_species || []).map(x => x.name).join(), rez: (d.recipe_favs || []).join(), tab: (d.garten_prefs || {}).bl_tab });
    const lokal = () => bild(window._gsBuildStateBlob());
    try {
      // (a) A ohne Empfang, B aendert, A kommt zurueck
      await anfang(); raus.a_basis = !!localStorage.getItem('gs_sync_basis_state');
      netz = false; aendereA(); await warte(900); netz = true; vonB(aendereB); await abgleich();
      raus.a_cloud = bild(cloud.user_app_state.data); raus.a_lokal = lokal(); raus.a_spiegel = [favs.length, _recipeFavs.join()].join('|'); raus.a_dirty = localStorage.getItem('gs_sync_dirty_at_state');
      // danach ist alles gemeinsam: ein weiterer Abgleich aendert nichts und schickt nichts
      log = []; await abgleich(); await warte(700); raus.a_ruhe = log.join() + '|' + (JSON.stringify(bild(cloud.user_app_state.data)) === JSON.stringify(raus.a_cloud));
      // (b) A ist ONLINE: B schrieb nach dem letzten Lesen von A. Der Push von A trifft die Zeile nicht und fuehrt zuerst zusammen.
      await anfang(); vonB(aendereB); aendereA(); await bis(sauber);
      raus.b_cloud = bild(cloud.user_app_state.data); raus.b_log = log.join(); raus.b_dirty = localStorage.getItem('gs_sync_dirty_at_state');
      // (c) der Geraetespeicher lehnt die zusammengefuehrten Favoriten ab: der Eintrag von B bleibt in der Cloud, und beim naechsten Mal kommt er an
      await anfang(); netz = false; aendereA(); await warte(900); netz = true; vonB(aendereB);
      localStorage.setItem = function (k, v) { return k === 'ps_favs' ? false : echt.set.call(localStorage, k, v); };
      await abgleich(24); raus.c_voll = bild(cloud.user_app_state.data).favs; localStorage.setItem = echt.set;
      await abgleich(); raus.c_danach = bild(cloud.user_app_state.data).favs + '|' + lokal().favs;
      // (d) die Antwort auf den eigenen Push ging verloren: der naechste Push trifft die Zeile nicht, fuehrt mit dem eigenen Stand zusammen, und nichts fehlt
      await anfang(); verschlucke = true; J('ps_favs', ['f1', 'f2', 'f3', 'f4', 'x1']); gsCloudSync.markDirty('state'); await bis(() => !verschlucke);
      log = []; J('ps_favs', ['f1', 'f2', 'f3', 'f4', 'x1', 'x2']); gsCloudSync.markDirty('state'); await bis(sauber);
      raus.d = log.join() + '|' + bild(cloud.user_app_state.data).favs;
      // (g) nach dem eigenen Push ist DESSEN Stand die Basis: was A hochlud und danach ohne Empfang entfernt, bleibt weg — auch
      // ein Objekt, dessen Schluessel die Datenbank umgeordnet zurueckgibt
      await anfang(); favs = ['f1', 'f2', 'f3', 'f4', 'g1']; J('ps_favs', favs); J('gs_confirmed_species', [{ name: 'Linde', ts: 1 }, { name: 'Rose', ts: 5, art: 'x' }]); gsCloudSync.markDirty('state'); await bis(sauber);
      netz = false; J('ps_favs', ['f1', 'f2', 'f3', 'f4']); J('gs_confirmed_species', [{ name: 'Linde', ts: 1 }]); gsCloudSync.markDirty('state'); await warte(700); netz = true;
      vonB(d => { d.favs.push('g-B'); d.confirmed_species.push({ name: 'Eibe', ts: 2 }); }); await abgleich();
      raus.g = bild(cloud.user_app_state.data).favs + '|' + bild(cloud.user_app_state.data).arten;
      // (e) zwei wortgleiche Scans bleiben zwei; hier entfernt und dort geaendert → bleibt; Deckel und junges Ende
      const D = window._gsDreiWege, F = window._gsStandForm, r = { regel: 'drei_wege', max: 3 }, x = { name: 'A' };
      const dw = (l, c, b, reg) => JSON.stringify(D(l, c, F(b, reg), reg));
      raus.e = [dw([x, x, { name: 'C' }], [x, x, { name: 'B' }], [x, x], { regel: 'drei_wege' }), dw([x, { name: 'C' }], [x, x], [x], { regel: 'drei_wege' }), dw([], [{ id: 1, t: 'neu' }], [{ id: 1, t: 'alt' }], r), dw([1, 2, 4], [1, 2, 3], [1, 2], r), dw([4, 1, 2], [3, 1, 2], [1, 2], { regel: 'drei_wege', neu: 'vorn', max: 3 }), dw({ a: 2 }, { a: 1, b: 1 }, { a: 1 }, { regel: 'ganz' })].join(' ');
      // (f) Abmelden nimmt die Basis mit; eine fremde Basis gilt nicht
      localStorage.setItem('gs_sb_uid', 'jemand-anders'); raus.f_fremd = window._gsStandLesen() === null;
      raus.f_liste = GS_USER_KEYS.indexOf('gs_sync_basis_state') >= 0;
      raus.groesse = (localStorage.getItem('gs_sync_basis_state') || '').length;
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      localStorage.setItem = echt.set;
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw; window.gsAgentScheduleNotifications = echt.agent;
      FELDER.forEach(k => { if (gemerkt[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, gemerkt[k]); });
      ['gs_sync_dirty', 'gs_sync_dirty_at_state', 'gs_sync_synced_at_state', 'gs_sync_basis_state'].forEach(k => localStorage.removeItem(k)); window._gsStateKopf = null; window._gsStateNichtAngekommen = null;
      const z = (k, v) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); };
      z('gs_sb_expires', exp0); z('gs_sb_token', tok0); z('gs_sb_uid', uid0); z('gs_last_active_uid', akt0);
    }
    return raus;
  });
  {
    const S = (o) => JSON.stringify(o);
    const soll = { favs: 'f-A,f-B,f3,f4', votes: S(['i1-1', 'i3-1']), erf: 'erster,von-B', erin: 'p1,p5', karten: '2,3', such: 'sucheA,sucheB,alt', region: 'ZH', dark: '1', farbe: 'blau', stats: 4, arten: 'Linde,Eibe', rez: 'r1,r-B', tab: 'heute' };
    const f = [], pr = (n, ist, s) => { if (S(ist) !== S(s)) f.push(n + ': ' + S(ist) + ' statt ' + S(s)); };
    if (h16.fehler) f.push('Ausnahme: ' + h16.fehler);
    pr('(a) Basis nach dem ersten Abgleich', h16.a_basis, true); pr('(a) Cloud', h16.a_cloud, soll); pr('(a) Geraet A', h16.a_lokal, soll); pr('(a) Spiegel im Arbeitsspeicher', h16.a_spiegel, '4|r1,r-B');
    pr('(a) noch vorgemerkt', h16.a_dirty, null); pr('(a) danach Ruhe', h16.a_ruhe, '|true');
    pr('(b) online ueberholt · Cloud', h16.b_cloud, soll); pr('(b) Pushes', h16.b_log, 'PATCH,PATCH'); pr('(b) noch vorgemerkt', h16.b_dirty, null);
    pr('(c) Speicher voll · Cloud', h16.c_voll, 'f-B,f1,f3,f4'); pr('(c) danach', h16.c_danach, 'f-A,f-B,f3,f4|f-A,f-B,f3,f4');
    pr('(d) verlorene Antwort', h16.d, 'PATCH,PATCH|f1,f2,f3,f4,x1,x2');
    pr('(g) nach dem eigenen Push entfernt', h16.g, 'f1,f2,f3,f4,g-B|Linde,Eibe');
    pr('(e) Rechnung', h16.e, '[{"name":"A"},{"name":"A"},{"name":"B"},{"name":"C"}] [{"name":"A"},{"name":"A"},{"name":"C"}] [{"id":1,"t":"neu"}] [2,3,4] [4,3,1] {"a":2}');
    pr('(f) fremde Basis', h16.f_fremd, true); pr('(f) Abmelde-Liste', h16.f_liste, true);
    melde('H16 · zwei Geraete, je Feld: was A ohne Empfang und B inzwischen aenderte, steht danach auf beiden — Neues beider Seiten, Entferntes beider Seiten bleibt weg; ein ueberholter Push fuehrt zuerst zusammen, ein voller Speicher loescht nichts vom anderen Geraet',
      !f.length, f.length ? f.join(' · ') : 'dreizehn Felder gleich auf A und in der Cloud · ueberholt: ' + h16.b_log + ' · Basis ' + h16.groesse + ' Zeichen');
  }

  // ── v33.179 · H17: EINE GELERNTE ART GEHT MIT IHREM SCAN, AUCH AUF DEM ZWEITEN GERAET ──
  // gs_confirmed_species und die Loeschmarken reisen beide im state-Blob. Wurde die Liste mit dem Loeschen LEER, hielt der Schutz „eine leere Cloud-Liste
  // ersetzt keine gefuellte" (v28.97) sie auf dem zweiten Geraet fest und schickte sie wieder hinauf: Auf dem Geraet, auf dem sie geloescht war, stand sie
  // danach wieder da, samt Karte im Verlauf. Beide Geraete sind hier dieselbe Seite mit getauschtem Speicher; geloescht wird ueber den echten Weg.
  const h17 = await page.evaluate(async () => {
    const raus = {}, warte = (ms) => new Promise(r2 => setTimeout(r2, ms)), C = (x) => JSON.parse(JSON.stringify(x)), J = (k, v) => localStorage.setItem(k, JSON.stringify(v)), L = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) || v; } catch (_) { return v; } };
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch, agent: window.gsAgentScheduleNotifications, frage: window.gsConfirmModal, toast: window.showProfileToast };
    const KONTO = ['gs_sb_expires', 'gs_sb_token', 'gs_sb_uid', 'gs_last_active_uid'], GERAET = ['gs_confirmed_species', 'gs_user_species_db', 'ps_favs', 'gs_geloescht', 'gs_scan_history', 'gs_sync_dirty', 'gs_sync_dirty_at_state', 'gs_sync_synced_at_state', 'gs_sync_basis_state'];
    const gemerkt = {}; KONTO.concat(GERAET).forEach(k => { gemerkt[k] = localStorage.getItem(k); });
    let zeile = null, uhr = Date.now(), geraet = 'A'; const lager = { A: {}, B: {} };
    window.sbFetch = async (pfad, o) => {
      o = o || {}; const m = (o.method || 'GET').toUpperCase(); if (String(pfad).indexOf('/rest/v1/user_app_state') < 0) return { data: [], error: null, status: 200 };
      if (m === 'GET') return { data: zeile ? [C(zeile)] : [], error: null, status: 200 };
      const f = String(pfad).match(/updated_at=eq\.([^&]+)/); if (m === 'PATCH' && f && (!zeile || decodeURIComponent(f[1]) !== zeile.updated_at)) return { data: [], error: null, status: 200 };
      zeile = { data: C(JSON.parse(o.body).data), updated_at: new Date(uhr += 1000).toISOString() }; return { data: [{ updated_at: zeile.updated_at }], error: null, status: 200 };
    };
    window.fetch = async function (url) { return String(url).indexOf('/rest/v1/') >= 0 || String(url).indexOf('/storage/v1/') >= 0 ? new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } }) : echt.raw.apply(this, arguments); };
    window.sbIsLoggedIn = () => true; window.gsAgentScheduleNotifications = async () => {}; window.gsConfirmModal = async () => true; window.showProfileToast = () => {};
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3)); if (!gemerkt.gs_sb_token) localStorage.setItem('gs_sb_token', 'x.y.z'); localStorage.setItem('gs_sb_uid', 'nutzer-H17'); localStorage.setItem('gs_last_active_uid', 'nutzer-H17');
    const sauber = async () => { for (let i = 0; i < 160 && localStorage.getItem('gs_sync_dirty_at_state'); i++) await warte(50); await warte(60); };
    const abgleich = async () => { window._gsInitialSyncDone = false; window._gsBlobGelesen = {}; window._gsStateKopf = null; await gsSyncUserDataOnLogin(); await sauber(); };
    const an = async (wer) => { GERAET.forEach(k => { lager[geraet][k] = localStorage.getItem(k); }); geraet = wer; GERAET.forEach(k => { const v = lager[wer][k]; if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }); favs = L('ps_favs', []); await abgleich(); };
    const T = Date.now() - 864e5, art = (n) => ({ id: 'SCAN_' + (T + n), scan_id: 'scan_' + (T + n) + '_abc', name: 'Probekraut ' + n, lat: 'Zzzus probus' + n, scannedAt: new Date(T + n).toISOString(), isUserScan: true, _unverified: true });
    const scan = (n) => ({ id: 'scan_' + (T + n) + '_abc', ts: T + n, name: 'Probekraut ' + n, latin: 'Zzzus probus' + n, conf: 97, _kennung: 1 });
    const bild = () => L('gs_confirmed_species', []).map(x => x.name.split(' ')[1]).join() + '|' + favs.length, wolke = () => (zeile.data.confirmed_species || []).map(x => x.name.split(' ')[1]).join();
    const anfang = async (n) => {
      zeile = { data: { confirmed_species: [], favs: [] }, updated_at: new Date(uhr += 1000).toISOString() }; lager.A = {}; lager.B = {}; GERAET.forEach(k => localStorage.removeItem(k)); favs = []; geraet = 'A'; await abgleich();
      J('gs_confirmed_species', Array.from({ length: n }, (_, i) => art(i + 1))); J('gs_scan_history', Array.from({ length: n }, (_, i) => scan(i + 1))); favs = [art(1).id]; J('ps_favs', favs); gsCloudSync.markDirty('state'); await sauber(); await an('B'); await an('A');
      if (lager.B.gs_confirmed_species == null || JSON.parse(lager.B.gs_confirmed_species).length !== n) throw new Error('Aufbau: Geraet B kennt die Arten nicht');
    };
    try {
      for (const [was, n, weg] of [['alle', 2, () => gsScanHistDeleteAll()], ['einzige', 1, () => gsScanHistDelete('h_0', _gsScanKennung(getScanHistory()[0]))]]) {
        await anfang(n); await weg(); await sauber(); raus[was + '_A'] = bild(); await an('B'); raus[was + '_B'] = bild(); raus[was + '_wolke'] = wolke(); await an('A'); raus[was + '_wiederA'] = bild();
        // ein Geraet mit einer aelteren Version schickt seine Liste trotzdem noch einmal
        zeile = { data: Object.assign(C(zeile.data), { confirmed_species: Array.from({ length: n }, (_, i) => art(i + 1)) }), updated_at: new Date(uhr += 1000).toISOString() }; await abgleich(); raus[was + '_alteApp'] = bild();
      }
      // was seither gelernt wurde, bleibt und kommt an — und was bleibt, reisst die Marke nicht mit
      await anfang(2); await gsScanHistDeleteAll(); await sauber(); const neu = Object.assign(art(3), { id: 'SCAN_' + (Date.now() + 50), scan_id: 'scan_' + (Date.now() + 50) + '_abc', scannedAt: new Date(Date.now() + 50).toISOString() }); J('gs_confirmed_species', [neu]); gsCloudSync.markDirty('state'); await sauber(); await an('B'); raus.neu_B = bild(); await an('A'); raus.neu_A = bild();
      // EINER von zwei Scans derselben Art geht: Die Art bleibt auf beiden
      await anfang(1); J('gs_scan_history', [Object.assign(scan(1), { id: 'scan_' + (T + 9) + '_abc', ts: T + 9 }), scan(1)]); await gsScanHistDelete('h_1', _gsScanKennung(getScanHistory()[1])); await sauber(); raus.zwei_A = bild() + '|' + getScanHistory().length; await an('B'); raus.zwei_B = bild(); await an('A'); raus.zwei_wiederA = bild();
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw; window.gsAgentScheduleNotifications = echt.agent; window.gsConfirmModal = echt.frage; window.showProfileToast = echt.toast; window._gsStateKopf = null; window._gsStateNichtAngekommen = null;
      KONTO.concat(GERAET).forEach(k => { if (gemerkt[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, gemerkt[k]); }); favs = L('ps_favs', []); try { gsEigeneArtenLaden('pruefstand'); } catch (_) {}
    }
    return raus;
  });
  {
    const f = h17.fehler ? ['Ausnahme: ' + h17.fehler] : [], pr = (n, ist, s) => { if (ist !== s) f.push(n + ': „' + ist + '“ statt „' + s + '“'); };
    for (const w of ['alle', 'einzige']) { const t = w === 'alle' ? 'alle geloescht' : 'die einzige geloescht'; pr(t + ' · A', h17[w + '_A'], '|0'); pr(t + ' · B', h17[w + '_B'], '|0'); pr(t + ' · Cloud', h17[w + '_wolke'], ''); pr(t + ' · wieder A', h17[w + '_wiederA'], '|0'); pr(t + ' · alte App schickt sie noch einmal', h17[w + '_alteApp'], '|0'); }
    pr('seither gelernt · B', h17.neu_B, '3|0'); pr('seither gelernt · A', h17.neu_A, '3|0');
    pr('einer von zwei Scans · A', h17.zwei_A, '1|1|1'); pr('einer von zwei Scans · B', h17.zwei_B, '1|1'); pr('einer von zwei Scans · wieder A', h17.zwei_wiederA, '1|1');
    melde('H17 · zwei Geraete: Eine gelernte Art geht mit ihrem Scan auf beiden, auch wenn die Liste damit leer wird, und kommt nicht zurueck — was seither gelernt wurde und was noch einen Scan hat, bleibt', !f.length,
      f.length ? f.join(' · ') : 'alle und die einzige geloescht: weg auf A, B und in der Cloud, samt Favorit, auch wenn eine alte Version die Liste noch einmal schickt');
  }

  // ── H18: WER EINE LISTE LEERT, BEKOMMT SIE NICHT ZURUECK — NICHT VOM ANDEREN GERAET UND NICHT NACH DEM NEUSTART ──
  // Der Schutz „eine leere Liste aus der Cloud ersetzt keine gefuellte" (v28.97) hielt auch das gewollte Leeren fuer ein Versehen: Das zweite Geraet behielt den
  // letzten Favoriten und schickte ihn wieder hinauf. Und zwei Loesch-Tasten (Suchverlauf, Verlauf des Pflanzendoktors) raeumten nur hier. Geleert wird deshalb
  // ueber die echten Funktionen der App. Ein FEHLENDER Schluessel ist kein Leeren. Beide Geraete sind dieselbe Seite mit getauschtem Speicher.
  // Und geleert ist nicht bloss LEER (Lese-Runde 30.12.): Eine Liste, in der hier nie etwas stand, darf kein anderes Geraet zum Loeschen bringen — auch nicht, wenn der volle Speicher das Neue nicht annahm.
  const h18 = await page.evaluate(async () => {
    const raus = {}, warte = (ms) => new Promise(r2 => setTimeout(r2, ms)), C = (x) => JSON.parse(JSON.stringify(x)), J = (k, v) => localStorage.setItem(k, JSON.stringify(v)), roh = (k) => localStorage.getItem(k);
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch, agent: window.gsAgentScheduleNotifications, doktor: window.gsOpenPlantDoctor, ideen: feedbackItems, toast: window.showProfileToast };
    const VOLL = { gs_recent_searches: ['eibe'], gs_doctor_history: [{ id: 'd1' }], ps_favs: ['p1'], gs_recipe_favs: ['r1'], gs_sae_merkliste: ['s1'], ps_votes: { p1: 'up' } };
    const NEU = { gs_recent_searches: ['farn'], gs_doctor_history: [{ id: 'd9' }], ps_favs: ['p9'], gs_recipe_favs: ['r9'], gs_sae_merkliste: ['s9'], ps_votes: { p9: 'up' } };
    // so leert die Person sie wirklich
    const TASTE = {
      gs_recent_searches: () => { gsRenderRecentSearches(); const k = [...document.querySelectorAll('#recent-searches button')].pop(); if (!k || !/Löschen/.test(k.textContent)) throw new Error('Aufbau: keine Taste „Löschen“ im Suchverlauf'); k.click(); },
      gs_doctor_history: () => gsDoctorClearHistory(), ps_favs: () => toggleFav('p1'), gs_recipe_favs: () => toggleRecipeFav('r1'), gs_sae_merkliste: () => gsSaeToggleMerk('s1', document.createElement('button')),
      ps_votes: () => { feedbackItems = [{ id: 'p1', votes: { up: 1, down: 0 } }]; vote('p1', 'up'); }
    };
    raus.listen = VOLL; const LISTEN = Object.keys(VOLL), leer = (k) => Array.isArray(VOLL[k]) ? [] : {}, leeren = () => LISTEN.forEach(k => TASTE[k]()), feld = (k) => GS_SPEICHER[k].feld;
    const KONTO = ['gs_sb_expires', 'gs_sb_token', 'gs_sb_uid', 'gs_last_active_uid'], GERAET = LISTEN.concat(['gs_geloescht', 'gs_confirmed_species', 'ps_feedback', 'gs_sync_dirty', 'gs_sync_dirty_at_state', 'gs_sync_synced_at_state', 'gs_sync_basis_state', 'gs_soil_profile', 'gs_snapshot_had', 'gs_restore_abgelehnt', 'gs_restore_geprueft']);
    const gemerkt = {}; KONTO.concat(GERAET).forEach(k => { gemerkt[k] = roh(k); });
    let zeile = null, uhr = Date.now(), geraet = 'A', netz = true, antwort = true, voll = false, sicherung = null, sendungen = 0; const lager = { A: {}, B: {} };
    window.sbFetch = async (pfad, o) => {
      o = o || {}; const m = (o.method || 'GET').toUpperCase(), weg = { data: null, error: { message: 'Keine Verbindung', status: 0 }, status: 0 }; if (!netz) return weg;
      if (sicherung && /fn_user_snapshots_list$/.test(pfad)) return { data: [{ id: 's1', taken_at: '2026-12-01T00:00:00Z' }], error: null, status: 200 }; if (sicherung && /fn_user_snapshot_latest$/.test(pfad)) return { data: C(sicherung), error: null, status: 200 };
      if (String(pfad).indexOf('/rest/v1/user_app_state') < 0) return { data: [], error: null, status: 200 };
      if (m === 'GET') return { data: zeile ? [C(zeile)] : [], error: null, status: 200 };
      const f = String(pfad).match(/updated_at=eq\.([^&]+)/); if (m === 'PATCH' && f && (!zeile || decodeURIComponent(f[1]) !== zeile.updated_at)) return { data: [], error: null, status: 200 };
      zeile = { data: C(JSON.parse(o.body).data), updated_at: new Date(uhr += 1000).toISOString() }; sendungen++; return antwort ? { data: [{ updated_at: zeile.updated_at }], error: null, status: 200 } : weg;   // `antwort` aus: angekommen, aber das Geraet erfaehrt es nicht
    };
    // flushNow() sendet mit rohem fetch — dieselbe Cloud, sonst hiesse „[]“ fuer die App: ein anderes Geraet war schneller
    window.fetch = async function (url, o) { const u = String(url), i = u.indexOf('/rest/v1/'); if (i < 0 && u.indexOf('/storage/v1/') < 0) return echt.raw.apply(this, arguments); const r = i < 0 ? { data: [] } : await window.sbFetch(u.slice(i), o); if (r.error) throw new TypeError('Failed to fetch'); return new Response(JSON.stringify(r.data), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
    window.sbIsLoggedIn = () => true; window.gsAgentScheduleNotifications = async () => {}; window.gsOpenPlantDoctor = () => {}; window.showProfileToast = () => {};
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3)); if (!gemerkt.gs_sb_token) localStorage.setItem('gs_sb_token', 'x.y.z'); localStorage.setItem('gs_sb_uid', 'nutzer-H18'); localStorage.setItem('gs_last_active_uid', 'nutzer-H18');
    const spiegel = () => { try { favs = JSON.parse(roh('ps_favs') || '[]'); myVotes = JSON.parse(roh('ps_votes') || '{}'); _recipeFavs = JSON.parse(roh('gs_recipe_favs') || '[]'); _gsRecentSearches = JSON.parse(roh('gs_recent_searches') || '[]'); } catch (_) {} };
    const sauber = async () => { for (let i = 0; i < 160 && roh('gs_sync_dirty_at_state'); i++) await warte(50); await warte(60); };
    const abgleich = async () => { window._gsInitialSyncDone = false; window._gsBlobGelesen = {}; window._gsStateKopf = null; await gsSyncUserDataOnLogin(); await sauber(); };
    const vormerken = () => { window._gsInitialSyncDone = false; window._gsBlobGelesen = {}; gsCloudSync.markDirty('state'); if (!roh('gs_sync_dirty_at_state')) throw new Error('Aufbau: Es ist nichts vorgemerkt'); };
    const tausche = (wer) => { GERAET.forEach(k => { lager[geraet][k] = roh(k); }); geraet = wer; GERAET.forEach(k => { const v = lager[wer][k]; if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }); spiegel(); };
    const an = async (wer) => { tausche(wer); await abgleich(); };
    const setzEcht = localStorage.setItem; localStorage.setItem = function (k, v) { return voll && LISTEN.indexOf(k) >= 0 && String(v).length > 2 ? false : voll === 'ganz' && LISTEN.indexOf(k) >= 0 ? false : setzEcht.call(localStorage, k, v); };   // der Speicher dieses Geraets nimmt nichts mehr an
    const setz = (k, v) => { J(k, v); spiegel(); }, genannt = () => LISTEN.filter(k => (zeile.data.geleert || []).indexOf(k) >= 0).join(), melde = async () => { gsCloudSync.markDirty('state'); await sauber(); };
    const bild = () => LISTEN.filter(k => { let v; try { v = JSON.parse(roh(k) || 'null'); } catch (_) {} return v && (Array.isArray(v) ? v.length : Object.keys(v).length); }).map(k => k + '=' + _gsKanon(JSON.parse(roh(k)))).join(' '), wolke = () => LISTEN.filter(k => { const v = zeile.data[feld(k)]; return v && (Array.isArray(v) ? v.length : Object.keys(v).length); }).map(k => k + '=' + _gsKanon(zeile.data[feld(k)])).join(' ');
    // beide Geraete kennen denselben Stand: je Liste genau einen Eintrag
    const anfang = async () => {
      zeile = null; lager.A = {}; lager.B = {}; GERAET.forEach(k => localStorage.removeItem(k)); spiegel(); geraet = 'A'; await abgleich(); LISTEN.forEach(k => setz(k, VOLL[k])); await melde(); await an('B'); await an('A');
      if (genannt()) throw new Error('Aufbau: Eine volle Liste heisst geleert: ' + genannt());
      if (LISTEN.some(k => _gsKanon(JSON.parse(lager.B[k] || 'null')) !== _gsKanon(VOLL[k]))) throw new Error('Aufbau: Geraet B kennt den Stand nicht: ' + JSON.stringify(lager.B)); raus.voll = bild();
    };
    // beide Geraete kennen denselben Stand, und jede Liste ist leer: Hier stand nie etwas
    const leerAnfang = async () => { zeile = null; lager.A = {}; lager.B = {}; GERAET.forEach(k => localStorage.removeItem(k)); spiegel(); geraet = 'A'; LISTEN.forEach(k => setz(k, leer(k))); await abgleich(); await melde(); await an('B'); LISTEN.forEach(k => setz(k, leer(k))); await melde(); await an('A'); if (bild() || wolke() || !roh('gs_sync_basis_state')) throw new Error('Aufbau: Hier steht schon etwas: ' + bild() + wolke()); raus.nie_benannt = (raus.nie_benannt || '') + genannt(); };
    const fuellen = async () => { LISTEN.forEach(k => setz(k, VOLL[k])); await melde(); };
    try {
      // A entfernt je Liste den letzten Eintrag. B ist unveraendert, oder hat anderswo etwas offen
      await anfang(); raus.taste = []; for (const k of LISTEN) { TASTE[k](); const da = () => { const v = zeile.data[feld(k)]; return Array.isArray(v) ? v.length : Object.keys(v || {}).length; }; for (let i = 0; i < 40 && da(); i++) await warte(50); if (da()) raus.taste.push(k); }
      await sauber(); await abgleich(); raus.neustart = bild(); raus.leer_wolke = wolke(); await melde(); await melde(); raus.leer_genannt = genannt(); await an('B'); raus.leer_B = bild(); await an('A'); raus.leer_A = bild(); raus.leer_danach = wolke();
      await anfang(); leeren(); await sauber(); tausche('B'); vormerken(); await abgleich(); raus.offen_B = bild(); await an('A'); raus.offen_A = bild();
      // B hat seither etwas Neues: Das bleibt und kommt auf A an, das Entfernte geht — ob B es als offen vermerkt hat oder nicht
      for (const vermerkt of [true, false]) {
        await anfang(); leeren(); await sauber(); tausche('B'); LISTEN.forEach(k => setz(k, Array.isArray(VOLL[k]) ? VOLL[k].concat(NEU[k]) : Object.assign({}, VOLL[k], NEU[k])));
        if (vermerkt) vormerken();
        await abgleich(); raus['neu_B' + vermerkt] = bild(); await an('A'); raus['neu_A' + vermerkt] = bild();
      }
      raus.neu = LISTEN.map(k => k + '=' + _gsKanon(NEU[k])).join(' ');
      // Fehlt der Schluessel auf A (beschaedigt und weggeraeumt), ist das kein Leeren: B behaelt seine, und A bekommt sie zurueck
      await anfang(); LISTEN.forEach(k => localStorage.removeItem(k)); spiegel(); await melde(); raus.fehlt_wolke = wolke(); await an('B'); raus.fehlt_B = bild(); await an('A'); raus.fehlt_A = bild();
      // … und mit nur einem Geraet: Ist beim Start etwas ungesendet, holt A sie aus der Cloud, statt sie dort auch zu verlieren
      await anfang(); LISTEN.forEach(k => localStorage.removeItem(k)); spiegel(); vormerken(); await abgleich(); raus.fehlt_allein = bild(); raus.fehlt_alleinW = wolke();
      // Der Schutz bleibt: ohne gemeinsame Basis, und wenn der leere Stand von einer App kommt, die das Leeren nicht vermerkt. Die Cloud bekommt das Volle zurueck
      await anfang(); tausche('B'); localStorage.removeItem('gs_sync_basis_state'); zeile = { data: Object.assign(C(zeile.data), Object.fromEntries(LISTEN.map(k => [feld(k), leer(k)])), { geleert: LISTEN }), updated_at: new Date(uhr += 1000).toISOString() }; await abgleich(); raus.ohneBasis_B = bild(); raus.ohneBasis_wolke = wolke();
      await anfang(); tausche('B'); const alt = Object.assign(C(zeile.data), Object.fromEntries(LISTEN.map(k => [feld(k), leer(k)]))); delete alt.geleert; zeile = { data: alt, updated_at: new Date(uhr += 1000).toISOString() }; await abgleich(); raus.alteApp_B = bild(); raus.alteApp_wolke = wolke();
      // Leer ist nicht geleert. A hatte dort nie etwas, B fuellt sie, und As voller Speicher nimmt das Neue nicht an: As naechste Aenderung traegt sein „leer“ nicht in die Cloud, und es fehlt niemandem etwas
      await leerAnfang(); tausche('B'); spiegel(); await abgleich(); await fuellen(); tausche('A'); voll = true; await abgleich(); if (bild()) throw new Error('Aufbau: Der Speicher nahm es doch an'); raus.nein_sperre = window._gsStateNichtAngekommen === 'nutzer-H18'; gsCloudSync.markDirty('state'); await warte(900); raus.nein_wolke = wolke(); voll = false; await abgleich(); raus.nein_A = bild(); raus.nein_wolke2 = wolke(); await an('B'); raus.nein_B = bild();
      // … dasselbe mit einer kuerzeren Liste statt einer leeren: As alter Stand ersetzt nicht, was B dazutat
      await anfang(); tausche('B'); spiegel(); await abgleich(); LISTEN.forEach(k => setz(k, Array.isArray(VOLL[k]) ? VOLL[k].concat(NEU[k]) : Object.assign({}, VOLL[k], NEU[k]))); await melde(); raus.mehr = wolke(); tausche('A'); voll = true; await abgleich(); gsCloudSync.markDirty('state'); await warte(900); raus.kurz_wolke = wolke(); voll = false; await abgleich(); raus.kurz_A = bild();
      // Ein drittes Geraet mit der alten App schreibt leere Listen in die Cloud. B, das dort nie etwas hatte, aendert etwas anderes: Es nennt sie nicht geleert, und A behaelt seine und stellt die Cloud wieder her
      await leerAnfang(); await fuellen(); tausche('B'); const blank = Object.assign(C(zeile.data), Object.fromEntries(LISTEN.map(k => [feld(k), leer(k)]))); delete blank.geleert; zeile = { data: blank, updated_at: new Date(uhr += 1000).toISOString() }; await abgleich(); await melde(); raus.nie_genannt = genannt(); await an('A'); raus.nie_A = bild(); raus.nie_wolke = wolke();
      // … und ein Geraet, dem die Basis fehlt, weiss es nicht
      await leerAnfang(); await fuellen(); tausche('B'); localStorage.removeItem('gs_sync_basis_state'); vormerken(); await abgleich(); raus.ohneB_genannt = genannt(); await an('A'); raus.ohneB_A = bild();
      // As Leeren kommt an, die Antwort geht verloren (App zu, Funkloch), und A setzt alles wieder: Das eigene Leeren nimmt es nicht wieder weg
      await anfang(); antwort = false; const vor = sendungen; leeren(); for (let i = 0; i < 60 && (sendungen === vor || wolke()); i++) await warte(50); if (wolke()) throw new Error('Aufbau: Das Leeren kam nicht an'); netz = false; antwort = true; await warte(700); LISTEN.forEach(k => setz(k, VOLL[k])); gsCloudSync.markDirty('state'); await warte(700); netz = true; await abgleich(); raus.verloren_A = bild(); raus.verloren_wolke = wolke();
      // B erfaehrt vom Leeren, aber sein Speicher sagt auch dazu Nein: Beim naechsten Mal versucht es das wieder, statt alles fuer neu zu halten
      await anfang(); leeren(); await sauber(); tausche('B'); voll = 'ganz'; await abgleich(); if (!bild()) throw new Error('Aufbau: Der Speicher nahm das Leeren doch an'); voll = false; await abgleich(); raus.spaeter_B = bild(); raus.spaeter_wolke = wolke();
      // Die stille Wiederherstellung holt, was B fehlt (ein Bodenprofil), und laesst leer, was A geleert hat
      await anfang(); sicherung = { taken_at: '2026-12-01T00:00:00Z', soil_profile: { ph: 6.5, type: 'lehm' }, favs: VOLL.ps_favs, doctor_history: VOLL.gs_doctor_history, sae_merkliste: VOLL.gs_sae_merkliste, state: { recipe_favs: VOLL.gs_recipe_favs, recent_searches: VOLL.gs_recent_searches, votes: VOLL.ps_votes } };
      leeren(); await sauber(); await an('B'); ['gs_soil_profile', 'gs_snapshot_had', 'gs_restore_abgelehnt', 'gs_restore_geprueft'].forEach(k => localStorage.removeItem(k)); const zustand = await gsSnapshotAutoWiederherstellen(); await sauber(); raus.still = JSON.stringify((zustand.geholt || []).map(x => x.key)) + ' ' + zustand.grund; raus.still_boden = !!roh('gs_soil_profile'); raus.still_B = bild(); raus.still_wolke = wolke(); sicherung = null;
      // Ein Auftrag, der auf den ersten Abgleich gewartet hat (GL23), geht gleich danach — einmal. Ohne `_gsCollArtenGleich` gibt es keinen, der wartet
      const echtLeeren = window.gsFlushOfflineQueue; let gerufen = 0; window.gsFlushOfflineQueue = async () => { gerufen++; }; try { window._gsAuftragNachAbgleich = true; await abgleich(); await abgleich(); } finally { window.gsFlushOfflineQueue = echtLeeren; } raus.auftrag = typeof _gsCollArtenGleich === 'function' ? gerufen + ' ' + !!window._gsAuftragNachAbgleich : 'ohne'; window._gsAuftragNachAbgleich = false;
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      localStorage.setItem = setzEcht; netz = antwort = true;
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw; window.gsAgentScheduleNotifications = echt.agent; window.gsOpenPlantDoctor = echt.doktor; feedbackItems = echt.ideen; window.showProfileToast = echt.toast; window._gsStateKopf = null; window._gsStateNichtAngekommen = null;
      KONTO.concat(GERAET).forEach(k => { if (gemerkt[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, gemerkt[k]); }); spiegel();
    }
    return raus;
  });
  {
    const f = h18.fehler ? ['Ausnahme: ' + h18.fehler] : [], pr = (n, ist, s) => { if (ist !== s) f.push(n + ': „' + ist + '“ statt „' + s + '“'); };
    if ((h18.taste || []).length) f.push('nach dem Loeschen steht es noch in der Cloud: ' + h18.taste.join(', ')); pr('A leert · nach dem Neustart', h18.neustart, ''); pr('A leert · Cloud', h18.leer_wolke, ''); pr('A leert, startet neu und sendet zweimal etwas anderes · noch als geleert genannt', h18.leer_genannt, Object.keys(h18.listen || {}).join()); pr('A leert · B', h18.leer_B, ''); pr('A leert · wieder A', h18.leer_A, ''); pr('A leert · Cloud danach', h18.leer_danach, ''); pr('A leert, B hat etwas offen · B', h18.offen_B, ''); pr('A leert, B hat etwas offen · A', h18.offen_A, '');
    for (const v of [true, false]) { pr('B hat Neues (vermerkt ' + v + ') · B', h18['neu_B' + v], h18.neu); pr('B hat Neues (vermerkt ' + v + ') · A', h18['neu_A' + v], h18.neu); }
    pr('Schluessel fehlt auf A · Cloud (Aufbau)', h18.fehlt_wolke, ''); pr('Schluessel fehlt auf A · B', h18.fehlt_B, h18.voll); pr('Schluessel fehlt auf A · wieder A', h18.fehlt_A, h18.voll); pr('Schluessel fehlt, nur ein Geraet', h18.fehlt_allein, h18.voll); pr('Schluessel fehlt, nur ein Geraet · Cloud', h18.fehlt_alleinW, h18.voll);
    pr('ohne Basis · B', h18.ohneBasis_B, h18.voll); pr('ohne Basis · Cloud', h18.ohneBasis_wolke, h18.voll); pr('alte App · B', h18.alteApp_B, h18.voll); pr('alte App · Cloud', h18.alteApp_wolke, h18.voll);
    pr('nie etwas gehabt · als geleert genannt', h18.nie_benannt, ''); pr('nie etwas gehabt, voller Speicher · die Sperre steht', String(h18.nein_sperre), 'true'); pr('nie etwas gehabt, voller Speicher · Cloud nach As Aenderung', h18.nein_wolke, h18.voll); pr('nie etwas gehabt, wieder Platz · A', h18.nein_A, h18.voll); pr('nie etwas gehabt, wieder Platz · Cloud', h18.nein_wolke2, h18.voll); pr('nie etwas gehabt · B', h18.nein_B, h18.voll);
    pr('kuerzer, voller Speicher · Cloud nach As Aenderung', h18.kurz_wolke, h18.mehr); pr('kuerzer, wieder Platz · A', h18.kurz_A, h18.mehr); pr('nie etwas gehabt, alte App · B nennt', h18.nie_genannt, ''); pr('nie etwas gehabt, alte App · A', h18.nie_A, h18.voll); pr('nie etwas gehabt, alte App · Cloud', h18.nie_wolke, h18.voll); pr('B ohne Basis · nennt', h18.ohneB_genannt, ''); pr('B ohne Basis · A', h18.ohneB_A, h18.voll);
    pr('Antwort verloren, wieder gesetzt · A', h18.verloren_A, h18.voll); pr('Antwort verloren, wieder gesetzt · Cloud', h18.verloren_wolke, h18.voll); pr('Speicher sagt Nein zum Leeren, danach · B', h18.spaeter_B, ''); pr('Speicher sagt Nein zum Leeren, danach · Cloud', h18.spaeter_wolke, '');
    pr('stille Wiederherstellung', h18.still, '["gs_soil_profile"] aus dem Backup zurückgeholt'); pr('stille Wiederherstellung · B', h18.still_B, ''); pr('stille Wiederherstellung · Cloud', h18.still_wolke, ''); pr('Auftrag nach dem ersten Abgleich', h18.auftrag === 'ohne' ? '1 false' : h18.auftrag, '1 false');
    melde('H18 · Wer eine Liste leert (letzter Favorit, Rezept, Stimme, Suchverlauf …), bekommt sie weder nach dem Neustart noch vom zweiten Geraet zurueck — was dort seither dazukam, bleibt. Geleert ist nicht bloss leer: Stand hier nie etwas, nahm der volle Speicher das Neue nicht an, fehlt der Schluessel oder die Basis, oder ist die App alt, geht nichts verloren', !f.length,
      f.length ? f.join(' · ') : 'sechs Listen ueber ihre echte Taste: weg auf A, B und in der Cloud · Neues auf B kommt auf A an · fehlender Schluessel, keine Basis, alte App, nie etwas gehabt, voller Speicher: Alles bleibt und geht wieder hinauf · Antwort verloren und wieder gesetzt: bleibt · die stille Wiederherstellung laesst Geleertes leer · ein wartender Auftrag geht nach dem ersten Abgleich');
  }


  // ── L1 (v33.116) · Linas Vorlieben im Abgleich ──
  // gs_lina_profil reist im state-Blob (GS_SPEICHER). Der Rueckweg siebt (_gsLinaProfilEingang): ein leeres Objekt aus der Cloud
  // (ein frisches Geraet, eine alte App) aendert ein gesetztes Profil nicht — der Schutz „leer ueberschreibt gefuellt nicht"
  // (v32.23); ein geloeschtes Profil (alle Felder leer) reist und loescht auch hier; ein Wert ausserhalb des Vokabulars faellt weg.
  // Und der Abgleich merkt nichts als ungesendet vor.
  const l1 = await page.evaluate(async () => {
    const raus = {};
    const alt = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); alt[k] = localStorage.getItem(k); }
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch, agent: window.gsAgentScheduleNotifications };
    const TAB = /\/rest\/v1\/(user_plants|user_gardens|user_app_state)/;
    const cloud = {};
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {}; const m = (opts.method || 'GET').toUpperCase();
      const tab = (String(pfad).match(TAB) || [])[1];
      if (tab && (m === 'POST' || m === 'PATCH')) return { data: [{}], error: null, status: 200 };
      if (tab && m === 'GET') return cloud[tab] ? { data: [cloud[tab]], error: null, status: 200 } : { data: [], error: null, status: 200 };
      return { data: [], error: null, status: 200 };
    };
    window.fetch = async function (url) { if (TAB.test(String(url))) return new Response('[{}]', { status: 200, headers: { 'Content-Type': 'application/json' } }); return echt.raw.apply(this, arguments); };
    window.sbIsLoggedIn = () => true;
    window.gsAgentScheduleNotifications = async () => {};
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3));
    if (!localStorage.getItem('gs_sb_token')) localStorage.setItem('gs_sb_token', 'x.y.z');
    const UID = 'nutzer-L1';
    const P = (o) => JSON.stringify(Object.assign({ uid: UID, anbau: null, zeit: null, erfahrung: null }, o));
    let n = 0;
    const holen = async (lokal, cloudProfil) => {
      ['gs_sync_dirty', 'gs_sync_dirty_at_state', 'gs_sync_synced_at_state'].forEach(k => localStorage.removeItem(k));
      if (lokal == null) localStorage.removeItem('gs_lina_profil'); else localStorage.setItem('gs_lina_profil', lokal);
      const data = { favs: ['f-l1'] };
      if (cloudProfil !== undefined) data.lina_profil = cloudProfil;
      cloud.user_app_state = { data: data, updated_at: new Date(Date.now() + (++n) * 1000).toISOString() };
      window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();
      await new Promise(r2 => setTimeout(r2, 300));
      return localStorage.getItem('gs_lina_profil');
    };
    try {
      localStorage.setItem('gs_sb_uid', UID); localStorage.setItem('gs_last_active_uid', UID);
      raus.a = await holen(null, { uid: UID, anbau: 'bio', zeit: 'mehr', erfahrung: 'profi', notiz: 'x' });
      raus.b = await holen(P({ anbau: 'bio' }), {});
      raus.c = await holen(P({ anbau: 'bio' }), undefined);
      raus.d = await holen(P({ anbau: 'bio', erfahrung: 'profi' }), { uid: UID, anbau: null, zeit: null, erfahrung: null });
      raus.e = await holen(null, { uid: UID, anbau: 'biologisch', zeit: '1_3h', erfahrung: '<img src=x>' });
      raus.dirty = localStorage.getItem('gs_sync_dirty') || '';
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw; window.gsAgentScheduleNotifications = echt.agent;
      try {
        const jetzt = []; for (let i = 0; i < localStorage.length; i++) jetzt.push(localStorage.key(i));
        jetzt.forEach(k => { if (!Object.prototype.hasOwnProperty.call(alt, k)) localStorage.removeItem(k); });
        Object.keys(alt).forEach(k => { if (localStorage.getItem(k) !== alt[k]) localStorage.setItem(k, alt[k]); });
        favs = safeGetItem('ps_favs', []); if (!Array.isArray(favs)) favs = [];
      } catch (_) {}
    }
    return raus;
  });
  {
    const P = (o) => JSON.stringify(Object.assign({ uid: 'nutzer-L1', anbau: null, zeit: null, erfahrung: null }, o));
    const soll = { a: P({ anbau: 'bio', zeit: 'mehr', erfahrung: 'profi' }), b: P({ anbau: 'bio' }), c: P({ anbau: 'bio' }), d: P({}), e: P({ zeit: '1_3h' }) };
    const falsch = Object.keys(soll).filter(k => l1[k] !== soll[k]);
    const ok = !l1.fehler && !falsch.length && !/state/.test(l1.dirty || '');
    melde('L1 · Linas Vorlieben im Abgleich: ein Profil aus der Cloud kommt gesiebt an, ein leeres oder fehlendes aendert ein gesetztes nicht, ein geloeschtes reist, und der Abgleich merkt nichts als ungesendet vor',
      ok,
      ok ? 'fuenf Lagen: kommt (ohne fremdes Feld) · leer bleibt · ohne Feld bleibt · geloescht reist · fremde Werte fallen weg'
        : l1.fehler ? 'Ausnahme: ' + l1.fehler
          : falsch.length ? falsch.map(k => '(' + k + ') ' + l1[k] + ' statt ' + soll[k]).join(' · ') : 'gs_sync_dirty nach dem Abgleich: ' + l1.dirty);
  }

  // ── H12 · ein UNGELESENES Profil ist kein Cloud-Stand ──
  // Start ohne Empfang: sbLoadProfile legt ein Ersatzprofil mit xp 0 an (`_ungelesen`). gsXpBootSync nahm die
  // 0 als Cloud-Stand, hielt die ganze lokale XP fuer „offline verdient" und buchte sie per fn_add_xp noch
  // einmal — die Rangliste zeigte danach das Doppelte. Und das Profil blieb die ganze Sitzung ungelesen.
  const h12Lauf = (plus) => page.evaluate(async (PLUS) => {
    const raus = { rpc: [] };
    const warte = (ms) => new Promise(r2 => setTimeout(r2, ms));
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch, agent: window.gsAgentScheduleNotifications, streak: window.checkAndUpdateStreak };
    const exp0 = localStorage.getItem('gs_sb_expires'), tok0 = localStorage.getItem('gs_sb_token');
    let netz = false;
    const profil = { id: 'nutzer-H12', display_name: 'Pruefperson', xp: 1200, level: 5, login_streak: 3 };
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {}; const m = (opts.method || 'GET').toUpperCase(); const p = String(pfad);
      if (!netz) return { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 };
      if (/\/rpc\/fn_add_xp/.test(p)) { let n = null; try { const bd = JSON.parse(opts.body || '{}'); n = bd.p_amount != null ? bd.p_amount : (bd.amount != null ? bd.amount : bd); } catch (_) {} raus.rpc.push(n); profil.xp += (Number(n) || 0); return { data: [{ xp: profil.xp, level: profil.level }], error: null, status: 200 }; }
      if (/\/rest\/v1\/profiles/.test(p) && m === 'GET') return { data: [profil], error: null, status: 200 };
      return { data: [], error: null, status: 200 };
    };
    window.fetch = async function (url, opts) {
      if (/\/rpc\/fn_add_xp/.test(String(url))) { raus.rpc.push('roh'); return new Response('1200', { status: 200 }); }
      if (/\/rest\/v1\/(user_plants|user_gardens|user_app_state)/.test(String(url)) && opts && opts.body) return new Response('[{}]', { status: 200, headers: { 'Content-Type': 'application/json' } });
      return echt.raw.apply(this, arguments);
    };
    window.sbIsLoggedIn = () => true;
    window.gsAgentScheduleNotifications = async () => {};
    window.checkAndUpdateStreak = async () => {};
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3));
    if (!tok0) localStorage.setItem('gs_sb_token', 'x.y.z');
    const xp0 = localStorage.getItem('gs_xp');
    try {
      localStorage.setItem('gs_sb_uid', 'nutzer-H12'); localStorage.setItem('gs_last_active_uid', 'nutzer-H12');
      ['gs_sync_dirty', 'gs_sync_dirty_at_state', 'gs_sync_dirty_at_garden', 'gs_sync_dirty_at_plants'].forEach(k => localStorage.removeItem(k));
      gsStore.set('gs_xp', '1200');
      window._gsXpPending = 0; _sbProfile = null;
      // Start ohne Empfang.
      netz = false;
      const p1 = await sbLoadProfile();
      raus.ungelesen = !!(p1 && p1._ungelesen);
      await gsXpBootSync();
      raus.vorgemerkt = window._gsXpPending || 0;
      // Scheibe 1: im Offline-Fenster 10 XP verdient — der Flush scheitert und legt die 10 in den Puffer
      // zurueck; die lokale XP enthaelt sie schon. Nach dem Nachlesen darf GENAU 10 gebucht werden.
      const altToast = window.showProfileToast; window.showProfileToast = () => {};
      try { gsAddXP(10, ''); await gsXpCloudFlush(); } finally { window.showProfileToast = altToast; }
      raus.puffer = window._gsXpPending || 0;
      // Inzwischen verdient ein ZWEITES Geraet PLUS XP (die Cloud steigt, dieses Geraet weiss es nicht).
      profil.xp += PLUS;
      // Der Empfang kommt zurueck: der naechste Abgleich holt das Profil nach.
      netz = true;
      window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
      await gsSyncUserDataOnLogin();
      await warte(1200);
      if (window._gsXpPending) { await gsXpCloudFlush(); await warte(100); }   // ein noch offener Rest geht mit dem naechsten Flush
      raus.gelesen = !!(_sbProfile && !_sbProfile._ungelesen);
      raus.cloudXp = profil.xp;
      raus.vorgemerkt2 = window._gsXpPending || 0;
      raus.lokal = gsGetXP();
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw; window.gsAgentScheduleNotifications = echt.agent; window.checkAndUpdateStreak = echt.streak;
      window._gsXpPending = 0; _sbProfile = null;
      if (xp0 == null) localStorage.removeItem('gs_xp'); else localStorage.setItem('gs_xp', xp0);
      if (exp0 == null) localStorage.removeItem('gs_sb_expires'); else localStorage.setItem('gs_sb_expires', exp0);
      if (tok0 == null) localStorage.removeItem('gs_sb_token');
    }
    return raus;
  }, plus);
  {
    // Drei Lagen: allein (0) · das andere Geraet verdient WENIGER als dieses offline (+5: Cloud liegt zwischen
    // altem Stand und lokal — `Puffer = lokal − Cloud` buchte hier nur 5 und verlor 5) · es verdient MEHR (+50).
    // Erwartet ist immer: alles Verdiente steht in der Cloud, genau einmal — 1200 + PLUS + 10.
    const lagen = [];
    for (const plus of [0, 5, 50]) { const r12 = await h12Lauf(plus); r12.plus = plus; lagen.push(r12); }
    const gut = (x) => !x.fehler && x.ungelesen === true && x.vorgemerkt === 0 && x.puffer === 10 && x.gelesen === true && x.vorgemerkt2 === 0
      && x.rpc.reduce((a, n) => a + (Number(n) || 0), 0) === 10 && x.cloudXp === 1210 + x.plus && x.lokal === 1210 + x.plus;
    const ok = lagen.every(gut);
    const zeile = (x) => '+' + x.plus + ': gebucht ' + JSON.stringify(x.rpc) + ', Cloud ' + x.cloudXp + ', lokal ' + x.lokal + (x.fehler ? ' AUSNAHME ' + x.fehler : '');
    melde('H12 · ein ungelesenes Profil ist kein Cloud-Stand: nach einem Start ohne Empfang wird die lokale XP NICHT noch einmal gebucht, der naechste gelungene Abgleich liest das Profil nach — und 10 XP aus dem Offline-Fenster kommen genau einmal an, auch wenn ein zweites Geraet die Cloud inzwischen um 5 oder 50 erhoeht hat',
      ok,
      ok ? lagen.map(zeile).join(' · ')
        : 'erwartet je Lage: gebucht Summe 10, Cloud = lokal = 1210 + PLUS — gemessen ' + lagen.map(x => zeile(x) + ' [ungelesen=' + x.ungelesen + ', vorgemerkt ' + x.vorgemerkt + ', Puffer ' + x.puffer + ', gelesen=' + x.gelesen + ', Rest ' + x.vorgemerkt2 + ']').join(' · '));
  }

  // ── SPEICHER-V2 Scheibe 1 · H13: ein aufgezeichneter Track bleibt ──
  // _gsTrackSaveTrack schrieb gs_gpx_tracks, ohne den Garten-Bereich vorzumerken. Der naechste Abgleich
  // hielt die Cloud deshalb fuer massgeblich und ersetzte die Track-Liste durch ihre — die eben
  // aufgezeichnete Wanderung war weg, sobald das Konto schon eine Zeile in user_gardens hatte.
  const h13 = await page.evaluate(async () => {
    const raus = {};
    const warte = (ms) => new Promise(r2 => setTimeout(r2, ms));
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch, toast: window.showProfileToast, agent: window.gsAgentScheduleNotifications };
    const exp0 = localStorage.getItem('gs_sb_expires'), tok0 = localStorage.getItem('gs_sb_token');
    const TAB = /\/rest\/v1\/(user_plants|user_gardens|user_app_state)/;
    const cloud = {};
    const nimm = (tab, body) => { try { cloud[tab] = { data: JSON.parse(body).data, updated_at: new Date().toISOString() }; } catch (_) {} };
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {}; const m = (opts.method || 'GET').toUpperCase();
      const tab = (String(pfad).match(TAB) || [])[1];
      if (tab && (m === 'POST' || m === 'PATCH')) { nimm(tab, opts.body); return { data: [{}], error: null, status: 200 }; }
      if (tab && m === 'GET') return cloud[tab] ? { data: [cloud[tab]], error: null, status: 200 } : { data: [], error: null, status: 200 };
      return { data: [], error: null, status: 200 };
    };
    window.fetch = async function (url, opts) {
      const tab = (String(url).match(TAB) || [])[1];
      if (tab && opts && opts.body) { nimm(tab, opts.body); return new Response('[{}]', { status: 200, headers: { 'Content-Type': 'application/json' } }); }
      return echt.raw.apply(this, arguments);
    };
    window.sbIsLoggedIn = () => true;
    window.showProfileToast = () => {};
    window.gsAgentScheduleNotifications = async () => {};
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3));
    if (!tok0) localStorage.setItem('gs_sb_token', 'x.y.z');
    const lies = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
    const tss = (a) => (a || []).map(x => x && x.ts).sort().join(',');
    try {
      const alt = { ts: 1767225600000, end: 1767229200000, points: [] };
      const stand = { gardens: [{ id: 'g_c', name: 'Hochbeet' }], plantings: [], plans: [], current: null, gpx_tracks: [alt] };
      cloud.user_gardens = { data: JSON.parse(JSON.stringify(stand)), updated_at: '2026-11-01T08:00:00.000Z' };
      ['gs_sync_dirty', 'gs_sync_dirty_at_garden', 'gs_sync_dirty_at_state', 'gs_garden_plan_current', 'gs_geloescht', 'gs_garden_plans'].forEach(k => localStorage.removeItem(k));
      localStorage.setItem('gs_sb_uid', 'nutzer-H13'); localStorage.setItem('gs_last_active_uid', 'nutzer-H13');
      localStorage.setItem('gs_gardens', JSON.stringify(stand.gardens)); localStorage.setItem('gs_plantings', '[]');
      localStorage.setItem('gs_gpx_tracks', JSON.stringify(stand.gpx_tracks));
      localStorage.setItem('gs_sync_synced_at_garden', '2026-11-01T08:00:00.000Z'); localStorage.setItem('gs_sync_synced_at_state', '2026-11-01T08:00:00.000Z');
      gardens = stand.gardens.slice(); plantings = [];
      window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
      // Eine Wanderung, gespeichert ueber die EINE Stelle, durch die jeder fertige Track geht.
      const T0 = 1767484800000;
      const punkte = []; for (let i = 0; i < 6; i++) punkte.push({ ll: [47.37 + i * 0.001, 8.54 + i * 0.001], alt: 400 + i, t: T0 + i * 60000 });
      raus.idx = _gsTrackSaveTrack({ ts: T0, end: T0 + 300000, points: punkte });
      raus.l1 = tss(lies('gs_gpx_tracks'));
      raus.vorgemerkt = localStorage.getItem('gs_sync_dirty_at_garden') ? 'ja' : 'nein';
      // Der naechste Abgleich (alle 2 Minuten und bei jedem Fokus).
      await gsSyncUserDataOnLogin();
      await warte(1500);
      raus.l2 = tss(lies('gs_gpx_tracks'));
      raus.c2 = tss((cloud.user_gardens.data || {}).gpx_tracks);
      raus.neu = String(T0);
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw; window.showProfileToast = echt.toast; window.gsAgentScheduleNotifications = echt.agent;
      if (exp0 == null) localStorage.removeItem('gs_sb_expires'); else localStorage.setItem('gs_sb_expires', exp0);
      if (tok0 == null) localStorage.removeItem('gs_sb_token');
    }
    return raus;
  });
  {
    const beide = '1767225600000,1767484800000';
    const ok = !h13.fehler && h13.idx >= 0 && h13.l1 === beide && h13.l2 === beide && h13.c2 === beide;
    melde('H13 · ein aufgezeichneter Track bleibt: nach dem Speichern ueber _gsTrackSaveTrack steht er nach dem naechsten Abgleich noch auf dem Geraet UND in der Cloud (vorher ersetzte die Cloud-Liste die lokale)',
      ok,
      ok ? 'gespeichert, vorgemerkt: ' + h13.vorgemerkt + ' · nach dem Abgleich: Geraet und Cloud je 2 Tracks'
        : h13.fehler ? 'Ausnahme: ' + h13.fehler
          : 'Index ' + h13.idx + ' · nach dem Speichern lokal: ' + h13.l1 + ' · vorgemerkt: ' + h13.vorgemerkt + ' · nach dem Abgleich lokal: „' + h13.l2 + '“ · Cloud: „' + h13.c2 + '“ (erwartet beide: ' + beide + ')');
  }

  // ── SPEICHER-V2 Scheibe 1 · H14: Loeschmarken, zweite Runde (Lese-Pruefung des Koordinators an v33.69) ──
  // (a) im SAUBEREN Zweig uebernahm der Abgleich die Plan- und Track-Liste der Cloud ohne Blick auf die Marken;
  // (b) eine Marke eines anderen Geraets entfernte nie einen LOKALEN Track (er ging mit dem naechsten Push zurueck);
  // (d) ein gp_-Plan bekam die Marke vor dem Server-DELETE — scheiterte es, war er 90 Tage ausgeblendet;
  // (e) Wiederherstellen nahm keine Marke zurueck · Track-Loeschen ging nach Stelle · Objekte wurden flach gemischt.
  const h14 = await page.evaluate(async () => {
    const raus = {};
    const warte = (ms) => new Promise(r2 => setTimeout(r2, ms));
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch, toast: window.showProfileToast, frage: window.gsConfirmModal, liste: window.gsTrackOpenList, plaene: window.gsPPopenSavedPlans, agent: window.gsAgentScheduleNotifications };
    const exp0 = localStorage.getItem('gs_sb_expires'), tok0 = localStorage.getItem('gs_sb_token');
    const TAB = /\/rest\/v1\/(user_plants|user_gardens|user_app_state)/;
    let cloud = {}, loeschenGeht = true;
    const nimm = (tab, body) => { try { cloud[tab] = { data: JSON.parse(body).data, updated_at: new Date().toISOString() }; } catch (_) {} };
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {}; const m = (opts.method || 'GET').toUpperCase();
      const tab = (String(pfad).match(TAB) || [])[1];
      if (m === 'DELETE') return loeschenGeht ? { data: [{}], error: null, status: 200 } : { data: null, error: { message: 'Service Unavailable', status: 503 }, status: 503 };
      if (tab && (m === 'POST' || m === 'PATCH')) { nimm(tab, opts.body); return { data: [{}], error: null, status: 200 }; }
      if (tab && m === 'GET') return cloud[tab] ? { data: [cloud[tab]], error: null, status: 200 } : { data: [], error: null, status: 200 };
      return { data: [], error: null, status: 200 };
    };
    window.fetch = async function (url, opts) {
      const tab = (String(url).match(TAB) || [])[1];
      if (tab && opts && opts.body) { nimm(tab, opts.body); return new Response('[{}]', { status: 200, headers: { 'Content-Type': 'application/json' } }); }
      return echt.raw.apply(this, arguments);
    };
    window.sbIsLoggedIn = () => true;
    window.showProfileToast = () => {};
    window.gsConfirmModal = async () => true;
    window.gsTrackOpenList = () => {};
    window.gsPPopenSavedPlans = () => {};
    window.gsAgentScheduleNotifications = async () => {};
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3));
    if (!tok0) localStorage.setItem('gs_sb_token', 'x.y.z');
    const lies = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
    const ids = (a) => (a || []).map(x => x && x.id).sort().join(',');
    const tss = (a) => (a || []).map(x => x && x.ts).sort().join(',');
    const P = (id, tag) => ({ id: id, created: '2026-0' + tag + '-01T00:00:00.000Z', title: id, plan: { summary: id, plants: [] } });
    const T1 = 1767225600000, T2 = 1767312000000, T3 = 1767398400000;
    const TR = (ts) => ({ ts: ts, end: ts + 3600000, points: [] });
    const stelle = (lokal, wolke, marken, schmutzig) => {
      ['gs_sync_dirty', 'gs_sync_dirty_at_garden', 'gs_sync_dirty_at_state', 'gs_sync_dirty_at_plants', 'gs_garden_plan_current', 'gs_geloescht'].forEach(k => localStorage.removeItem(k));
      localStorage.setItem('gs_sb_uid', 'nutzer-H14'); localStorage.setItem('gs_last_active_uid', 'nutzer-H14');
      localStorage.setItem('gs_gardens', JSON.stringify([{ id: 'g_c', name: 'Hochbeet' }])); localStorage.setItem('gs_plantings', '[]');
      localStorage.setItem('gs_garden_plans', JSON.stringify(lokal.plans)); localStorage.setItem('gs_gpx_tracks', JSON.stringify(lokal.tracks));
      localStorage.setItem('gs_sync_synced_at_garden', '2026-11-01T08:00:00.000Z'); localStorage.setItem('gs_sync_synced_at_state', '2026-11-01T08:00:00.000Z');
      if (marken.lokal) localStorage.setItem('gs_geloescht', JSON.stringify(marken.lokal));
      gardens = [{ id: 'g_c', name: 'Hochbeet' }]; plantings = [];
      cloud = { user_gardens: { data: { gardens: [{ id: 'g_c', name: 'Hochbeet' }], plantings: [], plans: wolke.plans, current: null, gpx_tracks: wolke.tracks }, updated_at: '2026-11-20T08:00:00.000Z' } };
      if (marken.wolke) cloud.user_app_state = { data: { geloescht: marken.wolke }, updated_at: '2026-11-20T08:00:00.000Z' };
      window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
      if (schmutzig) gsCloudSync.markDirty('garden');
    };
    try {
      const jetzt = Date.now();
      const M = { gs_garden_plans: { 'plan-a': jetzt }, gs_gpx_tracks: {} }; M.gs_gpx_tracks[String(T1)] = jetzt;
      // (a) SAUBER: nichts ungesendet, die Marken liegen auf diesem Geraet, die Cloud traegt Plan und Track noch.
      stelle({ plans: [P('plan-b', 6)], tracks: [TR(T2)] }, { plans: [P('plan-a', 5), P('plan-b', 6)], tracks: [TR(T1), TR(T2)] }, { lokal: M }, false);
      await gsSyncUserDataOnLogin(); await warte(1500);
      raus.a = { lokal: ids(lies('gs_garden_plans')) + ' | ' + tss(lies('gs_gpx_tracks')), cloud: ids(cloud.user_gardens.data.plans) + ' | ' + tss(cloud.user_gardens.data.gpx_tracks) };
      // (b) UNGESENDET auf einem Geraet, das Plan und Track noch HAT; die Marken kommen aus der Cloud (anderes Geraet hat geloescht).
      stelle({ plans: [P('plan-a', 5), P('plan-b', 6), P('plan-lokal', 7)], tracks: [TR(T1), TR(T2), TR(T3)] }, { plans: [P('plan-b', 6)], tracks: [TR(T2)] }, { wolke: M }, true);
      await gsSyncUserDataOnLogin(); await warte(1500);
      raus.b = { lokal: ids(lies('gs_garden_plans')) + ' | ' + tss(lies('gs_gpx_tracks')), cloud: ids(cloud.user_gardens.data.plans) + ' | ' + tss(cloud.user_gardens.data.gpx_tracks) };
      // (d) gp_-Plan: das Server-DELETE scheitert — keine Marke (er muss sichtbar bleiben, damit man es erneut versuchen kann).
      stelle({ plans: [], tracks: [] }, { plans: [], tracks: [] }, {}, false);
      loeschenGeht = false;
      await gsPPdeletePlan('gp_11111111-1111-4111-8111-111111111111');
      loeschenGeht = true;
      raus.d = Object.keys((JSON.parse(localStorage.getItem('gs_geloescht') || '{}').gs_garden_plans) || {}).join(',');
      // (e3) Wiederherstellen nimmt die Marke zurueck.
      stelle({ plans: [], tracks: [] }, { plans: [], tracks: [] }, { lokal: M }, false);
      _gsRestoreKey('gs_garden_plans', [P('plan-a', 5)]); _gsRestoreKey('gs_gpx_tracks', [TR(T1)]);
      const g3 = JSON.parse(localStorage.getItem('gs_geloescht') || '{}');
      raus.e3 = { marken: Object.keys(g3.gs_garden_plans || {}).length + Object.keys(g3.gs_gpx_tracks || {}).length, plaene: ids(lies('gs_garden_plans')), tracks: tss(lies('gs_gpx_tracks')) };
      // (e4) Track loeschen: waehrend die Rueckfrage offen ist, ersetzt ein Abgleich die Liste (ein Track kommt VORN dazu).
      stelle({ plans: [], tracks: [TR(T2), TR(T3)] }, { plans: [], tracks: [] }, {}, false);
      window.gsConfirmModal = async () => { localStorage.setItem('gs_gpx_tracks', JSON.stringify([TR(T1), TR(T2), TR(T3)])); return true; };
      await gsTrackDelete(0);   // gemeint: T2 (Stelle 0 VOR der Rueckfrage)
      window.gsConfirmModal = async () => true;
      raus.e4 = tss(lies('gs_gpx_tracks'));
      // (e2) Objekte eine Ebene tiefer mischen.
      localStorage.setItem('gs_reminder_prefs', JSON.stringify({ disabled: { p1: true }, lokal: 1 }));
      raus.e2 = JSON.stringify(_gsStateMischen('gs_reminder_prefs', { disabled: { p9: true, p1: false }, neu: 2 }));
      localStorage.removeItem('gs_reminder_prefs');
      raus.T = [T1, T2, T3];
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw; window.showProfileToast = echt.toast;
      window.gsConfirmModal = echt.frage; window.gsTrackOpenList = echt.liste; window.gsPPopenSavedPlans = echt.plaene; window.gsAgentScheduleNotifications = echt.agent;
      ['gs_geloescht', 'gs_sync_dirty', 'gs_sync_dirty_at_garden', 'gs_sync_dirty_at_state'].forEach(k => localStorage.removeItem(k));
      if (exp0 == null) localStorage.removeItem('gs_sb_expires'); else localStorage.setItem('gs_sb_expires', exp0);
      if (tok0 == null) localStorage.removeItem('gs_sb_token');
    }
    return raus;
  });
  {
    const S = (o) => JSON.stringify(o);
    const [T1, T2, T3] = h14.T || [0, 0, 0];
    const f = [];
    if (h14.fehler) f.push('Ausnahme: ' + h14.fehler);
    else {
      const a = 'plan-b | ' + T2;
      if (!h14.a || h14.a.lokal !== a || h14.a.cloud !== a) f.push('(a) sauberer Zweig: erwartet Geraet und Cloud „' + a + '“, gemessen ' + S(h14.a));
      const bSoll = 'plan-b,plan-lokal | ' + T2 + ',' + T3;
      if (!h14.b || h14.b.lokal !== bSoll || h14.b.cloud !== bSoll) f.push('(b) Marke eines anderen Geraets gegen lokale Eintraege: erwartet „' + bSoll + '“, gemessen ' + S(h14.b));
      if (h14.d !== '') f.push('(d) gp_-Plan: nach gescheitertem Server-DELETE steht eine Loeschmarke (' + h14.d + ') — der Plan waere 90 Tage ausgeblendet');
      if (!h14.e3 || h14.e3.marken !== 0 || h14.e3.plaene !== 'plan-a' || h14.e3.tracks !== String(T1)) f.push('(e3) Wiederherstellen: erwartet 0 Marken, plan-a und Track da — gemessen ' + S(h14.e3));
      if (h14.e4 !== T1 + ',' + T3) f.push('(e4) Track loeschen nach der Rueckfrage: erwartet „' + T1 + ',' + T3 + '“ (der gemeinte ' + T2 + ' ist weg), gemessen „' + h14.e4 + '“');
      if (h14.e2 !== S({ disabled: { p1: true, p9: true }, lokal: 1, neu: 2 })) f.push('(e2) verschachtelt mischen: gemessen ' + h14.e2);
    }
    melde('H14 · Loeschmarken gelten ueberall: im sauberen Zweig (Plan und Track kommen nicht aus der Cloud zurueck, die Cloud wird nachgezogen), gegen LOKALE Eintraege (was ein anderes Geraet loeschte, geht auch hier), nicht fuer gp_-Plaene, nicht nach einer Wiederherstellung — und ein Track wird nach seinem Beginn geloescht, nicht nach seiner Stelle',
      f.length === 0,
      f.length === 0 ? 'sauber: ' + S(h14.a) + ' · fremde Marke: ' + S(h14.b) + ' · gp_: keine Marke · Wiederherstellung nimmt die Marke zurueck · Track nach ts · Objekte tief gemischt'
        : f.join(' · '));
  }

  // ── SPEICHER-V2 Scheibe 5 · der ruhige Abgleich ─────────────────────────────────────────────
  // Gemessen am 24.11.2026 (v33.77): der 2-Minuten-Pull rief den GANZEN Anmelde-Abgleich — 11 bis 12
  // Anfragen je Durchgang, drei davon ganze Blobs, 36 Durchgaenge je sichtbarer Stunde. Hier antwortet die
  // Attrappe wie PostgREST: sie liefert NUR die Spalten aus `select=` (wer `data` aus einer Stempel-Antwort
  // laese, bekaeme nichts) und sie zaehlt jede Anfrage. Gefahren wird der echte Weg: gsSyncPullNow('periodic')
  // und ein echtes visibilitychange — nicht die Rechnung dahinter.
  const h15 = await page.evaluate(async () => {
    const raus = {};
    const warte = (ms) => new Promise(r2 => setTimeout(r2, ms));
    const echt = { fetch: window.sbFetch, login: window.sbIsLoggedIn, raw: window.fetch, toast: window.showProfileToast, agent: window.gsAgentScheduleNotifications, snap: window._gsSnapshotAuto };
    const exp0 = localStorage.getItem('gs_sb_expires'), tok0 = localStorage.getItem('gs_sb_token');
    const rolle0 = localStorage.getItem('gs_user_role');
    const BLOB = { user_plants: 1, user_gardens: 1, user_app_state: 1 };
    const cloud = {};
    const anfragen = [];
    let nr = 0, stoer = null, bremse = 0, serverUhr = false, haenger = null, prefsZeile = null, adminAntwort = false, profilZeile = null, ernteZeilen = null, dublette = null;
    const stempel = () => '2026-11-21T08:' + String(10 + Math.floor((++nr) / 50)) + ':' + String(10 + (nr % 50)) + '.123456+00:00';
    // Ein Push: der Server OHNE eigene Uhr speichert das updated_at aus dem Rumpf (in der Schreibweise von PostgREST,
    // sechs Nachkommastellen, +00:00 statt Z); mit `serverUhr` stempelt er selbst — beides muss die App aushalten.
    const nimm = (tab, body) => { try {
      const b = JSON.parse(body);
      const eigen = b.updated_at ? new Date(b.updated_at).toISOString().replace('Z', '000+00:00') : null;
      cloud[tab] = { data: b.data, updated_at: (serverUhr || !eigen) ? stempel() : eigen };
    } catch (_) {} };
    window.sbFetch = async function (pfad, opts) {
      opts = opts || {}; const m = (opts.method || 'GET').toUpperCase();
      const p = String(pfad);
      const tab = (p.match(/\/rest\/v1\/(?:rpc\/)?([A-Za-z_0-9]+)/) || [])[1] || p;
      const sel = decodeURIComponent((p.match(/[?&]select=([^&]*)/) || [])[1] || '');
      // Der Rumpf eines Ernte-Schreibvorgangs wird mitgeschrieben: (29) liest, WAS der zweite Ernte-Weg hinausschickt.
      anfragen.push({ tab: tab, sel: sel, m: m, rumpf: (tab === 'garden_harvests' && m !== 'GET') ? String(opts.body || '') : undefined,
        prefer: (tab === 'garden_harvests' && m !== 'GET') ? String((opts.headers || {}).Prefer || '') : undefined,
        pfad: (tab === 'garden_harvests' && m !== 'GET') ? p : undefined });
      if (bremse) await warte(bremse);
      if (haenger && haenger.passt(tab, sel, m)) { const h0 = haenger; h0.haengt = true; await h0.p; }
      if (stoer) { const r = stoer(tab, sel, m); if (r) return r; }
      if (BLOB[tab] && (m === 'POST' || m === 'PATCH')) { nimm(tab, opts.body); return { data: [{}], error: null, status: 200 }; }
      if (BLOB[tab] && m === 'GET') {
        const z = cloud[tab]; if (!z) return { data: [], error: null, status: 200 };
        const nur = {}; (sel || 'data,updated_at').split(',').forEach(c => { if (c in z) nur[c] = z[c]; });
        return { data: [JSON.parse(JSON.stringify(nur))], error: null, status: 200 };
      }
      if (tab === 'is_admin_user') return adminAntwort === 503 ? { data: null, error: { message: 'HTTP 503', status: 503 }, status: 503 } : { data: adminAntwort, error: null, status: 200 };
      if (tab === 'profiles' && m === 'GET' && profilZeile) return { data: [JSON.parse(JSON.stringify(profilZeile))], error: null, status: 200 };
      if (tab === 'user_preferences' && m === 'GET' && prefsZeile) return { data: [JSON.parse(JSON.stringify(prefsZeile))], error: null, status: 200 };
      // Ein on_conflict auf etwas anderes als den Primaerschluessel lehnt PostgREST ab (42P10) — die Attrappe auch.
      { const oc = (p.match(/[?&]on_conflict=([^&]*)/) || [])[1];
        if (tab === 'garden_harvests' && m === 'POST' && oc != null && decodeURIComponent(oc) !== 'id')
          return { data: null, error: { message: 'there is no unique or exclusion constraint matching the ON CONFLICT specification', code: '42P10', status: 400 }, status: 400 }; }
      if (tab === 'garden_harvests' && m === 'POST' && dublette && dublette(String(opts.body || ''), String((opts.headers || {}).Prefer || '')))
        return { data: null, error: { message: 'duplicate key value violates unique constraint "garden_harvests_pkey"', code: '23505', status: 409 }, status: 409 };
      if (tab === 'garden_harvests' && m === 'GET' && ernteZeilen) return { data: JSON.parse(JSON.stringify(ernteZeilen)), error: null, status: 200 };
      // Eine Tagebuch-Zeile, die NUR in der Tabelle liegt (Schaedling, Duengung) — nicht im Pflanzen-Blob.
      if (tab === 'garden_diary' && m === 'GET') return { data: [{ id: 'row-pest', ts: '2026-11-20T10:00:00Z', text: 'Blattlaus an der Tomate', tag: 'pest' }], error: null, status: 200 };
      return { data: [], error: null, status: 200 };
    };
    window.fetch = async function (url, opts) {
      const tab = (String(url).match(/\/rest\/v1\/(user_plants|user_gardens|user_app_state)/) || [])[1];
      if (tab && opts && opts.body) { anfragen.push({ tab: tab, sel: '', m: 'POST', roh: true }); nimm(tab, opts.body); return new Response('[{}]', { status: 200, headers: { 'Content-Type': 'application/json' } }); }
      return echt.raw.apply(this, arguments);
    };
    window.sbIsLoggedIn = () => true;
    window.showProfileToast = () => {};
    window.gsAgentScheduleNotifications = async () => {};
    window._gsSnapshotAuto = function () {};   // das Backup hat seinen eigenen Pruefstand; hier zaehlen die Abgleich-Anfragen
    // Das Sammlungs-Vakuum (≈9 s nach dem Laden, 1,5 s nach jedem Pflanzen-Schreiben) schreibt garden_plans, map_user_finds
    // und die Sammlungen — unter Last fiel es ins Messfenster eines Takts (KI2-D1/T-02). Es hat seinen eigenen Fall
    // (scan_check D1f); hier zaehlen nur die Abgleich-Anfragen.
    const vak0 = { v: window.gsCollectionsAutoVacuum, d: window.gsCollectionsAutoVacuumDebounced };
    try { clearTimeout(window._gsVacuumTimer); } catch (_) {}
    window.gsCollectionsAutoVacuum = async function () {}; window.gsCollectionsAutoVacuumDebounced = function () {};
    localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3));
    if (!tok0) localStorage.setItem('gs_sb_token', 'x.y.z');
    // Die zwei Takte der App duerfen nicht in die Zaehlung laufen.
    try { clearInterval(window._gsConstPullInterval); clearInterval(window._gsAutoSyncInterval); } catch (_) {}
    // Und der 30-s-Takt von gsGardenSync auch nicht (CI zu #370, 02.12.2026: „(20i) garden_harvests ×6“ in einem ruhigen
    // Takt). Er arbeitet gs_garden_sync_queue ab — NICHT gs_sync_queue, die hier schon geraeumt wurde. Vor Scheibe 5 reihte
    // ein Haken auf gs_ernte_log bei jedem Abgleich mit einer Ernte-Zeile einen Upsert ein; der Haken ist weg und hat
    // seinen eigenen Fall ((29), H15l). Hier zaehlen nur die Abgleich-Anfragen.
    try { clearInterval(window._gsGartenSyncInterval); } catch (_) {}
    try { if (typeof _gsSetupConstantSync === 'function') { _gsSetupConstantSync(); clearInterval(window._gsConstPullInterval); } } catch (_) {}
    const lies = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
    const kurz = () => anfragen.map(a => a.tab + (BLOB[a.tab] && a.m === 'GET' ? '[' + a.sel + ']' : (a.m !== 'GET' && BLOB[a.tab] ? '<' + a.m + '>' : ''))).sort().join(' ');
    const zahl = (f) => anfragen.filter(f).length;
    const mess = () => ({
      alle: anfragen.length, liste: kurz(),
      stempel: zahl(a => BLOB[a.tab] && a.m === 'GET' && a.sel === 'updated_at'),
      blobs: zahl(a => BLOB[a.tab] && a.m === 'GET' && /(^|,)data(,|$)/.test(a.sel)),
      neben: zahl(a => /^(garden_diary|garden_harvests|user_scans|profiles|sensor_devices|is_admin_user|fn_get_global_api_key)$/.test(a.tab)),
      prefs: zahl(a => a.tab === 'user_preferences'),
      glocke: zahl(a => a.tab === 'notifications'),
      hoch: zahl(a => BLOB[a.tab] && a.m !== 'GET'),
    });
    // Ein Takt „zwei Minuten spaeter“: die Sperrfrist des Pulls und das Frische-Fenster der Glocke (8 s) sind abgelaufen.
    const takt = async () => { anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifGeholt = null; await gsSyncPullNow('periodic'); await warte(120); return mess(); };
    try {
      const T0 = 1767225600000;
      cloud.user_app_state = { data: { favs: ['a1', 'b2'] }, updated_at: stempel() };
      cloud.user_gardens = { data: { gardens: [{ id: 'g_h15', name: 'Hochbeet', geaendert: T0 }], plantings: [], plans: [], current: null, gpx_tracks: [] }, updated_at: stempel() };
      cloud.user_plants = { data: { plants: [{ id: 'p_h15', name: 'Tomate', geaendert: T0 }, { id: 'p_bleibt', name: 'Basilikum', geaendert: T0 }], diary: [], dead_plants: [], seed_inventory: [] }, updated_at: stempel() };
      ['gs_sync_dirty', 'gs_sync_dirty_at_garden', 'gs_sync_dirty_at_state', 'gs_sync_dirty_at_plants', 'gs_garden_plan_current', 'gs_geloescht', 'gs_garden_plans', 'gs_gpx_tracks',
        'ps_favs', 'ps_myplants', 'gs_gardens', 'gs_plantings', 'gs_gartentagebuch', 'gs_dead_plants', 'gs_seed_inventory',
        // Ernte-Operationen frueherer Fragen warten sonst in der Warteschlange; ihr Abarbeiten fiel unter Last in das
        // Messfenster eines Takts ((20i): sechsmal garden_harvests in einem „ruhigen“ Takt — gemessen in zwei von 17
        // Gegenproben-Laeufen mit drei Laeufen gleichzeitig).
        'gs_sync_queue', 'gs_garden_sync_queue'].forEach(k => localStorage.removeItem(k));
      localStorage.setItem('gs_sb_uid', 'nutzer-H15'); localStorage.setItem('gs_last_active_uid', 'nutzer-H15');
      try { myPlants = []; gardens = []; plantings = []; favs = []; } catch (_) {}
      window._gsBlobGelesen = {}; window._gsInitialSyncDone = false; window._gsBlobStempel = null; window._gsVollPullTs = 0; window._gsAbgleichLauf = null;
      window._gsPullInFlight = false; window._gsSyncPullInProgress = false; window._gsPullTiefe = 0; window._gsNotifLastVisPull = 0;

      // (1) Der erste Abgleich der Sitzung ist voll — wie bei der Anmeldung.
      anfragen.length = 0;
      await gsSyncUserDataOnLogin(); await warte(900);
      raus.erst = mess();
      raus.erstDa = lies('ps_favs').join(',') + ' | ' + lies('ps_myplants').map(x => x.id).sort().join(',') + ' | ' + lies('gs_gardens').map(x => x.id).join(',');

      // (2) Der Takt ohne jede Aenderung: drei Stempel und die Glocke — sonst nichts.
      // (2b, beim Einreihen hinter die Nachlese v33.103) Der Lader der eigenen Arten laeuft trotzdem mit — er steht nach der
      // Personen-Pruefung und AUSSERHALB der Neben-Tabellen, stellt keine Anfrage und meldet seinen Stand selbst.
      raus.erstLader = (window._gsEigeneArtenStand || {}).anlass || '';
      window._gsEigeneArtenStand = null;
      raus.ruhig = await takt();
      raus.ruhigLader = window._gsEigeneArtenStand ? (window._gsEigeneArtenStand.anlass + (window._gsEigeneArtenStand.grund === 'fehler' ? ' (fehler)' : '')) : '';
      raus.ruhig2 = await takt();

      // (3) Ein ANDERES Geraet hat den state-Blob geschrieben: alles wird geladen, und der neue Stand ist da.
      cloud.user_app_state = { data: { favs: ['a1', 'b2', 'c3'] }, updated_at: stempel() };
      raus.fremd = await takt();
      raus.fremdDa = lies('ps_favs').join(',');
      raus.nachFremd = await takt();

      // (3b) Nur der PFLANZEN-Stempel ist anders (gleiche Daten): auch das ist ein anderes Geraet — alles laeuft mit.
      cloud.user_plants = { data: JSON.parse(JSON.stringify(cloud.user_plants.data)), updated_at: stempel() };
      raus.pflFremd = await takt();
      raus.nachPflFremd = await takt();
      // (3c) Nur der GARTEN-Stempel ist anders, mit einem neuen Garten vom anderen Geraet.
      const gB = JSON.parse(JSON.stringify(cloud.user_gardens.data));
      gB.gardens.push({ id: 'g_vonB', name: 'Balkon', geaendert: Date.now() });
      cloud.user_gardens = { data: gB, updated_at: stempel() };
      raus.gartenFremd = await takt();
      raus.gartenFremdDa = lies('gs_gardens').map(x => x.id).sort().join(',');
      await warte(900); await takt();
      raus.nachGartenFremd = await takt();

      // (4) Eine Loeschmarke im state-Blob, der Pflanzen-Blob selbst ist UNVERAENDERT: der Eintrag geht trotzdem.
      cloud.user_app_state = { data: { favs: ['a1', 'b2', 'c3'], geloescht: { ps_myplants: { p_h15: Date.now() } } }, updated_at: stempel() };
      raus.marke = await takt();
      await warte(900);
      raus.markeDa = lies('ps_myplants').map(x => x.id).sort().join(',');
      await takt(); await warte(600); await takt();   // was die Marke an Nachzug ausloest, darf sich setzen

      // (5) Die Garten-Zeile ist nicht lesbar (Stempel UND Blob), der Zustand hat sich auf dem anderen Geraet geaendert:
      // der volle Weg fuehrt zusammen, was lesbar ist — und schiebt nichts hoch, solange ein Blob fehlt.
      cloud.user_app_state = { data: { favs: ['zz9'] }, updated_at: stempel() };
      stoer = (tab, sel, m) => (tab === 'user_gardens' && m === 'GET') ? { data: null, error: { message: 'HTTP 503', status: 503 }, status: 503 } : null;
      raus.fehler503 = await takt();
      raus.fehlerDa = lies('ps_favs').join(',');
      stoer = null;
      raus.nachFehler = await takt();
      raus.nachFehlerDa = lies('ps_favs').join(',');
      await takt();
      // (5c) NUR ein Stempel-Abruf scheitert (der des Zustands), waehrend ein anderes Geraet die Pflanzen geschrieben hat:
      // der Durchgang endet nicht — die Pflanze des anderen Geraets ist danach da.
      const plC = JSON.parse(JSON.stringify(cloud.user_plants.data));
      plC.plants.push({ id: 'p_stf', name: 'Salbei', geaendert: Date.now() });
      cloud.user_plants = { data: plC, updated_at: stempel() };
      stoer = (tab, sel, m) => (tab === 'user_app_state' && m === 'GET' && sel === 'updated_at') ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : null;
      raus.stFehler = await takt();
      raus.stFehlerDa = lies('ps_myplants').map(x => x.id).sort().join(',');
      stoer = null;
      await warte(900); await takt(); await takt();

      // (5b) Im vollen Weg scheitert EIN Blob (der Zustand, er traegt die Loeschmarken): sein alter Stempel gilt danach nicht mehr —
      // der naechste Takt liest wieder alles, statt den halben Durchgang fuer vollstaendig zu halten.
      await takt();
      const plB = JSON.parse(JSON.stringify(cloud.user_plants.data));
      cloud.user_plants = { data: plB, updated_at: stempel() };
      stoer = (tab, sel, m) => (tab === 'user_app_state' && m === 'GET' && /data/.test(sel)) ? { data: null, error: { message: 'HTTP 503', status: 503 }, status: 503 } : null;
      raus.halb = await takt();
      stoer = null;
      raus.nachHalb = await takt();
      await takt();

      // (6) Eine Zeile ohne Stempel ist nie „gleich“.
      const merk = cloud.user_plants.updated_at;
      await takt();
      stoer = (tab, sel, m) => (tab === 'user_plants' && m === 'GET' && sel === 'updated_at') ? { data: [{ updated_at: null }], error: null, status: 200 } : null;
      raus.ohneStempel = await takt();
      stoer = null; cloud.user_plants.updated_at = merk;
      await takt();

      // (7) Ein EIGENER Push aendert den Stempel: die Blobs werden einmal nachgelesen, die Neben-Tabellen nicht.
      await takt();
      localStorage.setItem('ps_favs', JSON.stringify(['zz9', 'eigen']));
      try { favs = ['zz9', 'eigen']; } catch (_) {}
      gsCloudSync.markDirty('state');
      await warte(1500);
      raus.eigenCloud = ((cloud.user_app_state.data || {}).favs || []).join(',');
      // Die Zeile liegt wirklich NUR in der Tabelle: der Pflanzen-Blob der Cloud traegt sie nicht (Stempel unveraendert).
      // Sonst kaeme sie mit dem Blob zurueck, und der Fall maesse den Tagebuch-Abruf nicht (Gegenpruefung 3).
      try { cloud.user_plants.data.diary = []; } catch (_) {}
      raus.tagebuchVorEigen = lies('gs_gartentagebuch').map(x => x.id).join(',');
      raus.eigen = await takt();
      raus.eigenDa = lies('ps_favs').join(',');
      raus.tagebuchNachEigen = lies('gs_gartentagebuch').map(x => x.id).join(',');
      raus.nachEigen = await takt();

      // (7b) Derselbe Durchgang, aber der Tagebuch-Abruf SCHEITERT: die Zeile fehlt danach — und der NAECHSTE Takt holt
      // die Neben-Tabellen nach, statt bis zu einer Viertelstunde ruhig zu bleiben (Gegenpruefung 3).
      gsCloudSync.markDirty('state');
      await warte(1500);
      window._gsVollPullTs = Date.now() - 60 * 1000;
      stoer = (tab) => (tab === 'garden_diary') ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : null;
      raus.eigenTbFehler = await takt();
      stoer = null;
      raus.eigenTbNachFehler = lies('gs_gartentagebuch').map(x => x.id).join(',');
      raus.eigenTbDanach = await takt();
      raus.eigenTbDa = lies('gs_gartentagebuch').map(x => x.id).join(',');
      raus.eigenTbRuhig = await takt();

      // (8) Ungesendet bei gleichem Stempel: der ruhige Durchgang nimmt nichts zurueck und haelt den Push nicht auf.
      await takt();
      window._gsSyncPullInProgress = true;                // wie mitten in einem Pull: nur vormerken, nicht senden
      localStorage.setItem('ps_favs', JSON.stringify(['zz9', 'eigen', 'offen']));
      try { favs = ['zz9', 'eigen', 'offen']; } catch (_) {}
      try { localStorage.setItem('gs_sync_dirty_at_state', new Date().toISOString()); const dd = JSON.parse(localStorage.getItem('gs_sync_dirty') || '{}'); dd.state = true; localStorage.setItem('gs_sync_dirty', JSON.stringify(dd)); } catch (_) {}
      window._gsSyncPullInProgress = false;
      raus.offen = await takt();
      await warte(1200);
      raus.offenDa = lies('ps_favs').join(',');
      raus.offenCloud = ((cloud.user_app_state.data || {}).favs || []).join(',');
      await takt(); await takt();

      // (9) Nach laengerer Zeit ohne vollen Durchgang kommen die Neben-Tabellen wieder mit — die Blobs bleiben beim Stempel.
      window._gsVollPullTs = Date.now() - 16 * 60 * 1000;
      raus.alt = await takt();
      raus.nachAlt = await takt();

      // (10) Der Draht: ein echtes visibilitychange (zurueck im Vordergrund, der letzte volle Durchgang ist zwei Minuten her)
      // holt die Neben-Tabellen — eine Ernte oder ein Scan vom anderen Geraet verraet kein Stempel —, aber keinen Blob,
      // und die Glocke EINMAL. Eine Rueckkehr innerhalb einer Minute nach einem vollen Durchgang ist ruhig.
      // Jede Rueckkehr feuert hier BEIDE Ereignisse im selben Schritt (visibilitychange am document, focus am window),
      // wie ein Browser es tut: das zweite trifft auf den laufenden Durchgang des ersten und darf nichts doppeln.
      // Die Reihenfolge ist Absicht (Gegenpruefung 3): die ERSTE Rueckkehr kommt kurz nach einem vollen Durchgang und
      // muss ruhig sein — riefe der Zuhoerer den Abgleich direkt statt ueber gsSyncPullNow, liefen hier die
      // Neben-Tabellen mit. Die zweite kommt zwei Minuten nach dem letzten vollen Durchgang und holt sie.
      const feuern = (was) => {
        if (was === 'online' || was === 'focus') { window.dispatchEvent(new Event(was)); return; }
        document.dispatchEvent(new Event('visibilitychange'));
        window.dispatchEvent(new Event('focus'));
      };
      const zurueck = async (vollVor, rueckkehrVor, was) => {
        window._gsVollPullTs = Date.now() - vollVor; window._gsLastRueckkehrTs = rueckkehrVor ? Date.now() - rueckkehrVor : 0;
        anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifLastVisPull = 0; window._gsNotifGeholt = null;
        feuern(was);
        await warte(700);
        return mess();
      };
      raus.sicht = await zurueck(40 * 1000, 0);            // 40 s nach dem letzten vollen Durchgang: ruhig
      // Eine zweite Rueckkehr 0,7 s nach dem Ende der ersten stellt keine Anfrage — auch wenn der Durchgang davor ruhig
      // war (dann haelt nur die Sperrfrist der Rueckkehr, nicht der letzte volle Durchgang; _gsLastPullTs ist zurueckgestellt).
      anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifLastVisPull = 0; window._gsNotifGeholt = null;
      feuern();
      await warte(700);
      raus.sichtDoppel = mess();
      raus.kurzNachVoll = await zurueck(5 * 1000, 0);      // 5 s nach einem VOLLEN Durchgang, keine Rueckkehr davor: nur der letzte volle Durchgang sperrt
      raus.sicht2 = await zurueck(2 * 60 * 1000, 0);        // zwei Minuten danach: mit den Neben-Tabellen
      // Die Geraete-Uhr wurde zurueckgestellt: beide Merker liegen zehn Minuten in der ZUKUNFT. Das sperrt nicht und gilt
      // nicht als „eben erst voll“ — die Rueckkehr faehrt mit den Neben-Tabellen.
      raus.uhrZurueck = await zurueck(-10 * 60 * 1000, -10 * 60 * 1000);
      // Dasselbe, aber der Durchgang stempelt nicht neu (die Rolle ist nicht lesbar): der Merker des letzten vollen
      // Durchgangs bleibt in der Zukunft stehen. Er zaehlt fuer die Sperrfrist nicht — die haelt die Rueckkehr selbst:
      // ein zweites Mal gleich danach stellt keine Anfrage (sonst liefe JEDE Rueckkehr, bis die Uhr den Merker einholt).
      stoer = (tab) => (tab === 'profiles') ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : null;
      raus.uhrFehler = await zurueck(-10 * 60 * 1000, 0);
      raus.uhrFehlerVoll = (window._gsVollPullTs || 0) > Date.now();
      anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifLastVisPull = 0; window._gsNotifGeholt = null;
      feuern();
      await warte(700);
      raus.uhrFehlerDoppel = mess();
      stoer = null;
      // Eine RUHIGE Rueckkehr (50 s nach dem letzten vollen Durchgang) verschluckt die naechste nicht: 15 s spaeter ist
      // der volle Durchgang ueber eine Minute alt, und die Rueckkehr holt die Neben-Tabellen. Die 15 s sind gestellt
      // (beide Merker um 15 s zurueckgeschoben).
      raus.ruhigDann = await zurueck(50 * 1000, 0);
      window._gsVollPullTs -= 15 * 1000; window._gsLastRueckkehrTs -= 15 * 1000;
      anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifLastVisPull = 0; window._gsNotifGeholt = null;
      feuern();
      await warte(700);
      raus.ruhigDannVoll = mess();
      // „Wieder online“ geht denselben Weg: 40 s nach einem vollen Durchgang ruhig (drei Stempel, kein Blob, keine Neben-Tabelle).
      raus.onlineRuhig = await zurueck(40 * 1000, 0, 'online');
      // Nur focus (ein Fensterwechsel am Desktop, ohne visibilitychange): der Zuhoerer am window traegt die Rueckkehr allein.
      raus.nurFokus = await zurueck(2 * 60 * 1000, 0, 'focus');
      // Der Anker einer RUHIGEN Rueckkehr liegt nie in der Zukunft: 30 s nach dem vollen Durchgang waere „eine Minute
      // minus 25 s“ erst in fuenf Sekunden — die zweite Rueckkehr 0,7 s spaeter bleibt trotzdem gesperrt.
      raus.x30 = await zurueck(30 * 1000, 0);
      anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifLastVisPull = 0; window._gsNotifGeholt = null;
      feuern();
      await warte(700);
      raus.x30Doppel = mess();

      // (10b) Die Rueckkehr KURZ NACH einem ruhigen Takt holt die Neben-Tabellen trotzdem — die 25 s Sperrfrist des
      // Takts gelten fuer sie nicht (der Takt hat Ernte und Scans nicht geholt). Eine zweite Rueckkehr gleich danach
      // stellt keine Abgleich-Anfrage mehr.
      window._gsVollPullTs = Date.now() - 2 * 60 * 1000; window._gsLastRueckkehrTs = 0;
      raus.taktVorFokus = await takt();                      // ruhig; _gsLastPullTs steht danach auf „eben“
      anfragen.length = 0; window._gsNotifLastVisPull = 0; window._gsNotifGeholt = null;
      feuern();
      await warte(700);
      raus.fokusNachTakt = mess();
      anfragen.length = 0; window._gsNotifLastVisPull = 0; window._gsNotifGeholt = null;
      feuern();
      await warte(700);
      raus.fokusNachTakt2 = mess();

      // (10d) Das zweite Ereignis derselben Rueckkehr trifft auf den laufenden Durchgang des ersten — und der dauert
      // laenger als die Sperrfrist (hier gestellt: der Anker der Rueckkehr liegt 30 s zurueck) und stempelt nicht (er
      // ist ruhig). Das zweite Ereignis wartet NICHT mit: es bleibt bei EINEM Durchgang.
      {
        window._gsVollPullTs = Date.now() - 40 * 1000; window._gsLastRueckkehrTs = 0;
        let los4; haenger = { passt: (tab, sel, m) => tab === 'user_plants' && m === 'GET' && sel === 'updated_at', p: new Promise(r2 => { los4 = r2; }), haengt: false };
        anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifLastVisPull = 0; window._gsNotifGeholt = null;
        document.dispatchEvent(new Event('visibilitychange'));
        for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
        raus.doppelLangHing = haenger.haengt;
        window._gsLastRueckkehrTs = Date.now() - 30 * 1000;
        window.dispatchEvent(new Event('focus'));
        window.dispatchEvent(new Event('online'));
        await warte(80);
        haenger = null; los4(); await warte(1200);
        raus.doppelLang = mess();
        raus.doppelLangFlag = (window._gsPullInFlight === true || window._gsSyncPullInProgress === true) ? 'haengt' : 'frei';
        await takt();
      }

      // (10e) Eine ZWEITE Rueckkehr trifft auf eine noch laufende RUHIGE Rueckkehr (langsames Netz) — und der letzte
      // volle Durchgang ist inzwischen ueber eine Minute alt: sie wartet und holt danach die Neben-Tabellen (die
      // sieben Sekunden dazwischen sind gestellt: beide Merker um 7 s zurueckgeschoben).
      {
        window._gsVollPullTs = Date.now() - 55 * 1000; window._gsLastRueckkehrTs = 0;
        let los5; haenger = { passt: (tab, sel, m) => tab === 'user_plants' && m === 'GET' && sel === 'updated_at', p: new Promise(r2 => { los5 = r2; }), haengt: false };
        anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifLastVisPull = 0; window._gsNotifGeholt = null;
        document.dispatchEvent(new Event('visibilitychange'));
        for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
        raus.zweiteHing = haenger.haengt;
        window._gsVollPullTs -= 7 * 1000; window._gsLastRueckkehrTs -= 7 * 1000;
        window.dispatchEvent(new Event('focus'));
        await warte(80);
        haenger = null; los5(); await warte(1500);
        raus.zweite = mess();
        raus.zweiteFlag = (window._gsPullInFlight === true || window._gsSyncPullInProgress === true) ? 'haengt' : 'frei';
        await takt();
      }

      // (10c) Die Rueckkehr faellt IN einen laufenden ruhigen Takt: sie wartet und faehrt danach selbst. Gemessen ist
      // genau diese eine Aussage; „direkter Abgleich: umkehren“ und „zwei Rueckkehren warten auf denselben Takt“ sind
      // mehrfach gesichert (Sperrfrist, geteilte Umhuellung) und nicht einzeln gemessen.
      {
        window._gsVollPullTs = Date.now() - 2 * 60 * 1000; window._gsLastRueckkehrTs = 0;
        let los3; haenger = { passt: (tab, sel, m) => tab === 'user_plants' && m === 'GET' && sel === 'updated_at', p: new Promise(r2 => { los3 = r2; }), haengt: false };
        anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifGeholt = null;
        const tp = gsSyncPullNow('periodic');
        for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
        raus.fokusImTaktHing = haenger.haengt;
        window._gsNotifLastVisPull = 0;
        feuern();
        await warte(80);
        haenger = null; los3(); await tp; await warte(900);
        raus.fokusImTakt = mess();
        raus.fokusImTaktFlag = (window._gsPullInFlight === true || window._gsSyncPullInProgress === true) ? 'haengt' : 'frei';
        await takt();
      }

      // (13) Ein voller Durchgang, dessen Neben-Abrufe SCHEITERN, zaehlt nicht als „zuletzt voll“: der naechste Takt versucht sie wieder.
      raus.nebenEinzeln = {};
      for (const kaputt of ['garden_diary', 'garden_harvests', 'user_scans', 'user_preferences', 'profiles']) {
        window._gsVollPullTs = Date.now() - 16 * 60 * 1000;
        stoer = (tab) => (tab === kaputt) ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : null;
        const a1 = await takt(), a2 = await takt();
        stoer = null;
        const a3 = await takt(), a4 = await takt();
        raus.nebenEinzeln[kaputt] = { gestoert: a1.neben, danach: a2.neben, heil: a3.neben, ruhig: a4.liste };
      }

      // (14) Ein Server, der updated_at SELBST setzt: der eigene Push ist dann nicht als eigener erkennbar —
      // die Neben-Tabellen laufen mit (mehr Anfragen, aber nichts uebersehen), und der Stand bleibt richtig.
      serverUhr = true;
      localStorage.setItem('ps_favs', JSON.stringify(['zz9', 'eigen', 'offen', 'uhr']));
      try { favs = ['zz9', 'eigen', 'offen', 'uhr']; } catch (_) {}
      gsCloudSync.markDirty('state');
      await warte(1500);
      raus.uhr = await takt();
      raus.uhrDa = lies('ps_favs').join(',');
      raus.nachUhr = await takt();
      serverUhr = false;

      // (15) „Jetzt abgleichen“ trifft auf einen laufenden ruhigen Takt: es wartet — und faehrt danach selbst, mit den Neben-Tabellen.
      bremse = 15;
      anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifGeholt = null;
      await Promise.all([gsSyncPullNow('periodic'), gsSyncPullNow('manual')]); await warte(300);
      raus.hand = mess();
      raus.handFlag = (window._gsPullInFlight === true || window._gsSyncPullInProgress === true) ? 'haengt' : 'frei';
      bremse = 0;
      await takt();

      // (18) Ohne Empfang stellt der Takt keine Anfrage; „Jetzt abgleichen“ versucht es trotzdem.
      const onl = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine');
      try {
        Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
        raus.offline = await takt();
        anfragen.length = 0; await gsSyncPullNow('manual'); await warte(200);
        raus.offlineHand = anfragen.length;
      } finally { try { delete navigator.onLine; if (onl) Object.defineProperty(Navigator.prototype, 'onLine', onl); } catch (_) {} }
      await takt();

      // (11) Die Laufsperre: zwei Abgleiche, die sich ueberlappen, lassen danach keinen Takt haengen.
      bremse = 15;
      window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
      anfragen.length = 0;
      await Promise.all([gsSyncUserDataOnLogin(), gsSyncUserDataOnLogin()]); await warte(400);
      raus.doppel = mess();
      raus.doppelFlag = (window._gsPullInFlight === true || window._gsSyncPullInProgress === true) ? 'haengt' : 'frei';
      raus.nachDoppel = await takt();
      anfragen.length = 0; window._gsLastPullTs = 0;
      const gm = await Promise.all([gsSyncPullNow('periodic'), gsSyncUserDataOnLogin()]); await warte(400);
      raus.gemischt = mess(); raus.gemischtErg = gm[1];
      raus.gemischtFlag = (window._gsPullInFlight === true || window._gsSyncPullInProgress === true) ? 'haengt' : 'frei';
      raus.nachGemischt = await takt();
      bremse = 0;

      // (12) Die Rolle: ein Lesefehler macht aus „expert“ kein „user“; eine Antwort gilt.
      localStorage.setItem('gs_user_role', 'expert');
      stoer = (tab) => tab === 'profiles' ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : null;
      await gsSyncUserRole();
      raus.rolleFehler = localStorage.getItem('gs_user_role');
      stoer = (tab) => tab === 'profiles' ? { data: [{ role: 'staff', is_admin: false, is_expert: true }], error: null, status: 200 } : null;
      await gsSyncUserRole();
      raus.rolleAntwort = localStorage.getItem('gs_user_role');
      stoer = (tab) => tab === 'profiles' ? { data: [], error: null, status: 200 } : null;
      await gsSyncUserRole();
      raus.rolleLeer = localStorage.getItem('gs_user_role');
      // Der Admin-Spiegel wird auch bei einem Lesefehler der Profilzeile gefragt (er hat seine eigene Antwort).
      anfragen.length = 0;
      stoer = (tab) => tab === 'profiles' ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : null;
      await gsSyncUserRole();
      raus.rolleAdminGefragt = zahl(a => a.tab === 'is_admin_user');
      stoer = null;
      // (12b) Konto A (Admin) hat die Admin-Frage unterwegs, meldet sich ab, Konto B meldet sich an. Die spaete Antwort
      // kommt — wie vom Tor in sbFetch — als „person_gewechselt“. Die Admin-Marke von A darf nicht bei B landen
      // (weder aus der Antwort noch aus dem Rueckfall auf die PROFILZEILE VON A).
      {
        const uidA = localStorage.getItem('gs_sb_uid');
        localStorage.setItem('gs_is_admin', '0'); try { window.IS_ADMIN = false; } catch (_) {}
        let losR; haenger = { passt: (tab) => tab === 'is_admin_user', p: new Promise(r2 => { losR = r2; }), haengt: false };
        stoer = (tab) => tab === 'profiles' ? { data: [{ role: 'admin', is_admin: true, is_expert: false }], error: null, status: 200 }
          : (tab === 'is_admin_user' ? { data: null, error: { message: 'person_gewechselt', code: 'person_gewechselt', status: 0 }, status: 0 } : null);
        const pr = gsSyncUserRole();
        for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
        raus.rolleP1Hing = haenger.haengt;
        localStorage.setItem('gs_sb_uid', 'nutzer-B'); localStorage.removeItem('gs_user_role'); localStorage.setItem('gs_is_admin', '0');
        haenger = null; losR(); await pr;
        raus.rolleP1 = { marke: localStorage.getItem('gs_is_admin'), variable: (function () { try { return window.IS_ADMIN === true; } catch (_) { return null; } })() };
        localStorage.setItem('gs_sb_uid', uidA); stoer = null;
      }
      // (12c) Ein ausdrueckliches Nein des Servers gewinnt: die Profilzeile ist nicht lesbar, im Spiegel steht noch
      // 'admin', der Server sagt „kein Admin“ — danach haelt die App das Konto nicht mehr fuer einen Admin.
      // Gegenrichtung: sagt der Server Ja, bleibt die Rolle im Spiegel.
      {
        localStorage.setItem('gs_user_role', 'admin'); localStorage.setItem('gs_is_admin', '1');
        stoer = (tab) => tab === 'profiles' ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : (tab === 'is_admin_user' ? { data: false, error: null, status: 200 } : null);
        await gsSyncUserRole();
        raus.rolleP2 = { marke: localStorage.getItem('gs_is_admin'), rolle: localStorage.getItem('gs_user_role'), sagt: _gsServerSagtAdmin() };
        localStorage.setItem('gs_user_role', 'admin'); localStorage.setItem('gs_is_admin', '0');
        stoer = (tab) => tab === 'profiles' ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : (tab === 'is_admin_user' ? { data: true, error: null, status: 200 } : null);
        await gsSyncUserRole();
        raus.rolleP2Ja = { marke: localStorage.getItem('gs_is_admin'), rolle: localStorage.getItem('gs_user_role') };
        localStorage.setItem('gs_user_role', 'user'); localStorage.setItem('gs_is_admin', '0'); try { window.IS_ADMIN = false; } catch (_) {}
        stoer = null;
      }

      // (12d) Nachlese (kia) Z3: die Admin-Frage scheitert (503), die Profilzeile IST lesbar. Sagt sie „nein“ (oder gibt
      // es keine Zeile), ist das KEINE Antwort — ein Konto nur ueber admin_emails hat genau dieses Profil; die Marke bleibt.
      // Sagt sie is_admin true, ist das eine Antwort — die Marke geht an. Gegenrichtung: ohne Marke und ohne Ja entsteht keine.
      {
        const fehl503 = { data: null, error: { message: 'HTTP 503', status: 503 }, status: 503 };
        const mit = async (zeilen, marke) => {
          localStorage.setItem('gs_user_role', 'user'); localStorage.setItem('gs_is_admin', marke);
          stoer = (tab) => tab === 'profiles' ? { data: zeilen, error: null, status: 200 } : (tab === 'is_admin_user' ? fehl503 : null);
          await gsSyncUserRole();
          return { marke: localStorage.getItem('gs_is_admin'), sagt: _gsServerSagtAdmin() };
        };
        raus.rolleP3Nein = await mit([{ role: 'user', is_admin: false, is_expert: false }], '1');
        raus.rolleP3Leer = await mit([], '1');
        raus.rolleP3Ja = await mit([{ role: 'user', is_admin: true, is_expert: false }], '0');
        raus.rolleP3NeinAus = await mit([{ role: 'user', is_admin: false, is_expert: false }], '0');
        localStorage.setItem('gs_user_role', 'user'); localStorage.setItem('gs_is_admin', '0'); try { window.IS_ADMIN = false; } catch (_) {}
        stoer = null;
      }

      // (16) Der Geraetespeicher ist WIRKLICH voll, waehrend ein anderes Geraet geschrieben hat: der Stand kommt nicht an —
      // also gilt kein Stempel, und nach dem Aufraeumen holt der naechste Takt ihn nach.
      await takt(); await takt();
      const vorVoll = lies('ps_myplants').map(x => x.id).sort().join(',');
      try {
        let lo = 0, hi = 12 * 1024 * 1024;
        while (hi - lo > 256) { const mid = (lo + hi) >> 1; if (localStorage.setItem('zz_h15_fuell', 'x'.repeat(mid)) !== false) lo = mid; else hi = mid; }
        localStorage.setItem('zz_h15_fuell', 'x'.repeat(lo));
        raus.vollFuell = lo;
        const gross = 'n'.repeat(4000);
        const pl = JSON.parse(JSON.stringify(cloud.user_plants.data));
        pl.plants.push({ id: 'p_vonB', name: 'Minze', notes: gross, geaendert: Date.now() });
        cloud.user_plants = { data: pl, updated_at: stempel() };
        raus.voll = await takt();
        raus.vollDa = lies('ps_myplants').map(x => x.id).sort().join(',') === vorVoll ? 'nicht angekommen' : 'angekommen';
      } finally { localStorage.removeItem('zz_h15_fuell'); }
      raus.nachVoll = await takt();
      await warte(600);
      raus.nachVollDa = lies('ps_myplants').map(x => x.id).sort().join(',');
      await takt(); await warte(900); await takt();

      // (17) Dasselbe Konto meldet sich ab und wieder an, waehrend ein Abgleich noch auf eine Antwort wartet. Zwei Lagen:
      // die alte Antwort kommt (a) VOR dem neuen Abgleich, (b) mitten in ihm. In beiden liest der neue Abgleich selbst,
      // die Gaerten stehen wieder da, und der alte Lauf schiebt nichts hoch.
      const sitzung = async (lage) => {
        const out = {};
        window._gsBlobGelesen = {}; window._gsInitialSyncDone = false; window._gsBlobStempel = null; window._gsVollPullTs = 0;
        let los; haenger = { passt: (tab) => tab === 'garden_diary', p: new Promise(r2 => { los = r2; }), haengt: false };
        const alt = gsSyncUserDataOnLogin();
        for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
        out.hing = haenger.haengt;
        const gartenVor = JSON.stringify((cloud.user_gardens.data || {}).gardens || []);
        // Abmelden …
        const uid0 = localStorage.getItem('gs_sb_uid');
        try { gsOnLogout(); } catch (e) { out.logoutFehler = String(e); }
        try { gardens = []; plantings = []; myPlants = []; } catch (_) {}
        ['gs_gardens', 'gs_plantings', 'ps_myplants'].forEach(k => localStorage.removeItem(k));
        window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
        // … und dasselbe Konto wieder an.
        localStorage.setItem('gs_sb_uid', uid0); localStorage.setItem('gs_last_active_uid', uid0);
        localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3)); localStorage.setItem('gs_sb_token', 'x.y.z');
        anfragen.length = 0;
        const alterHaenger = haenger;
        if (lage === 'a') { haenger = null; los(); await alt; await warte(50); await gsSyncUserDataOnLogin(); }
        else {
          let los2; haenger = { passt: (tab, sel, m) => tab === 'user_plants' && m === 'GET', p: new Promise(r2 => { los2 = r2; }), haengt: false };
          const neu = gsSyncUserDataOnLogin();
          for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
          out.neuHing = haenger.haengt;
          los(); await alt; await warte(80);
          haenger = null; los2(); await neu;
        }
        void alterHaenger;
        await warte(900);
        const m = mess();
        out.blobs = m.blobs; out.hoch = m.hoch;
        out.lokal = lies('gs_gardens').map(x => x.id).join(',');
        out.cloudGleich = JSON.stringify((cloud.user_gardens.data || {}).gardens || []) === gartenVor;
        return out;
      };
      raus.sitzA = await sitzung('a');
      raus.sitzB = await sitzung('b');
      haenger = null;
      // Lage (c): der alte Lauf haengt an seiner PFLANZEN-Lesung (vor „gelesen“ fuer Garten und Zustand); nach der
      // Wiederanmeldung ist der Garten nicht lesbar. Der alte Lauf darf danach weder „gelesen“ setzen noch zeichnen noch hochschieben.
      {
        const out = {};
        await gsSyncUserDataOnLogin(); await warte(900);
        window._gsBlobGelesen = {}; window._gsInitialSyncDone = false; window._gsBlobStempel = null; window._gsVollPullTs = 0;
        let los; haenger = { passt: (tab, sel, m) => tab === 'user_plants' && m === 'GET' && /data/.test(sel), p: new Promise(r2 => { los = r2; }), haengt: false };
        const alt = gsSyncUserDataOnLogin();
        for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
        out.hing = haenger.haengt;
        const zeileVor = JSON.stringify(cloud.user_gardens.data);
        const uid0 = localStorage.getItem('gs_sb_uid');
        try { gsOnLogout(); } catch (e) { out.logoutFehler = String(e); }
        try { gardens = []; plantings = []; myPlants = []; } catch (_) {}
        ['gs_gardens', 'gs_plantings', 'ps_myplants', 'gs_sync_dirty', 'gs_sync_dirty_at_garden'].forEach(k => localStorage.removeItem(k));
        window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
        localStorage.setItem('gs_sb_uid', uid0); localStorage.setItem('gs_last_active_uid', uid0);
        localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3)); localStorage.setItem('gs_sb_token', 'x.y.z');
        haenger = null; anfragen.length = 0;
        stoer = (tab, sel, m) => (tab === 'user_gardens' && m === 'GET') ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : null;
        // Mit Deckel (Gegenpruefung 3): teilt die Umhuellung faelschlich den ALTEN, haengenden Lauf, kehrte dieser Aufruf
        // nie zurueck — der Fall hinge bis zur Zeitgrenze, statt rot zu werden.
        out.neuFertig = await Promise.race([gsSyncUserDataOnLogin().then(() => true, () => true), warte(8000).then(() => false)]);
        stoer = null;
        los(); await alt; await warte(1500);
        out.gelesenGarten = !!(window._gsBlobGelesen && window._gsBlobGelesen.garden);
        out.stempelGarten = !!(window._gsBlobStempel && window._gsBlobStempel.garden);
        out.hoch = zahl(a => a.tab === 'user_gardens' && a.m !== 'GET');
        out.zeileGleich = JSON.stringify(cloud.user_gardens.data) === zeileVor;
        raus.sitzC = out;
        await gsSyncUserDataOnLogin(); await warte(900);
      }
      // Lage (d): der TAKT laeuft (er haengt an einem Stempel), die Person meldet sich ab — und bleibt abgemeldet.
      // Der alte Takt darf danach nicht zeichnen: sonst entsteht auf dem geleerten Geraet „Mein Garten“, vorgemerkt.
      {
        const out = {};
        await takt(); await takt();
        let los; haenger = { passt: (tab, sel, m) => tab === 'user_plants' && sel === 'updated_at', p: new Promise(r2 => { los = r2; }), haengt: false };
        window._gsLastPullTs = 0; window._gsNotifGeholt = null;
        const altTakt = gsSyncPullNow('periodic');
        for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
        out.hing = haenger.haengt;
        out.gaertenVor = lies('gs_gardens').length;
        const uid0 = localStorage.getItem('gs_sb_uid');
        try { gsOnLogout(); } catch (e) { out.logoutFehler = String(e); }
        try { gardens = []; plantings = []; myPlants = []; } catch (_) {}
        ['gs_gardens', 'gs_plantings', 'ps_myplants', 'gs_sync_dirty', 'gs_sync_dirty_at_garden'].forEach(k => localStorage.removeItem(k));
        haenger = null; los(); await altTakt; await warte(700);
        out.gaertenDanach = lies('gs_gardens').map(x => x.name || x.id).join(',');
        out.vorgemerkt = localStorage.getItem('gs_sync_dirty_at_garden') ? 'ja' : 'nein';
        raus.sitzD = out;
        // wieder anmelden, damit der Rest des Laufs einen angemeldeten Stand hat
        localStorage.setItem('gs_sb_uid', uid0); localStorage.setItem('gs_last_active_uid', uid0);
        localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3)); localStorage.setItem('gs_sb_token', 'x.y.z');
        window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
        await gsSyncUserDataOnLogin(); await warte(900);
      }
      // Lage (e): ein voller Abgleich haengt an seiner ERNTE-Lesung, die Person meldet sich ab — und bleibt abgemeldet.
      // Die spaete Antwort (eine Ernte dieses Kontos) darf nicht mehr auf das geraeumte Geraet geschrieben werden.
      {
        const out = {};
        let los; haenger = { passt: (tab, sel, m) => tab === 'garden_harvests' && m === 'GET', p: new Promise(r2 => { los = r2; }), haengt: false };
        const alt = gsSyncUserDataOnLogin();
        for (let i = 0; i < 300 && !haenger.haengt; i++) await warte(10);
        out.hing = haenger.haengt;
        const uid0 = localStorage.getItem('gs_sb_uid');
        window._gsApiKeyPullPromise = Promise.resolve(null);   // wie ein Schluessel-Abruf des Kontos, das sich gleich abmeldet
        try { gsOnLogout(); } catch (e) { out.logoutFehler = String(e); }
        out.memoWeg = window._gsApiKeyPullPromise === null;
        localStorage.removeItem('gs_ernte_log');
        stoer = (tab, sel, m) => (tab === 'garden_harvests' && m === 'GET') ? { data: [{ id: 'ernte-alt', ts: '2026-11-30T10:00:00Z', species_name: 'Tomate', menge: 2, unit: 'kg' }], error: null, status: 200 } : null;
        haenger = null; los(); await alt; await warte(500);
        stoer = null;
        out.ernte = lies('gs_ernte_log').map(x => x && x.id).join(',');
        raus.sitzE = out;
        localStorage.removeItem('gs_ernte_log');
        localStorage.setItem('gs_sb_uid', uid0); localStorage.setItem('gs_last_active_uid', uid0);
        localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3)); localStorage.setItem('gs_sb_token', 'x.y.z');
        window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
        anfragen.length = 0;
        await gsSyncUserDataOnLogin(); await warte(900);
        out.neuSchluessel = zahl(a => a.tab === 'fn_get_global_api_key');   // die Neuanmeldung holt den KI-Modus selbst
      }
      // Lage (f): die Sitzung endet OHNE gsOnLogout (abgelaufenes Token, erzwungenes Abmelden: sbClearSession) und
      // dasselbe Konto meldet sich wieder an, waehrend der alte Abgleich noch haengt. Der neue teilt ihn nicht.
      {
        const out = {};
        window._gsBlobGelesen = {}; window._gsInitialSyncDone = false; window._gsBlobStempel = null; window._gsVollPullTs = 0;
        let los; haenger = { passt: (tab, sel, m) => tab === 'user_plants' && m === 'GET' && /data/.test(sel), p: new Promise(r2 => { los = r2; }), haengt: false };
        const alt = gsSyncUserDataOnLogin();
        for (let i = 0; i < 300 && !haenger.haengt; i++) await warte(10);
        out.hing = haenger.haengt;
        const uid0 = localStorage.getItem('gs_sb_uid');
        try { sbClearSession(); } catch (e) { out.fehler = String(e); }
        localStorage.setItem('gs_sb_uid', uid0); localStorage.setItem('gs_last_active_uid', uid0);
        localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3)); localStorage.setItem('gs_sb_token', 'x.y.z');
        haenger = null; anfragen.length = 0;
        out.neuFertig = await Promise.race([gsSyncUserDataOnLogin().then(() => true, () => true), warte(8000).then(() => false)]);
        out.neuBlobs = mess().blobs;
        los(); await alt; await warte(900);
        raus.sitzF = out;
        window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
        await gsSyncUserDataOnLogin(); await warte(900);
      }

      // (20) Pruefung des Koordinators zu Scheibe 5 — je ein Fall, dessen Rueckbau bis dahin gruen blieb.
      raus.k = {};
      {
        const k = raus.k;
        const ids = (key) => lies(key).map(x => x && x.id).join(',');
        // (20a) Der Stempel ist ein Hinweis, kein Beweis: ein Blob aendert sich, OHNE dass sich sein Stempel aendert.
        // Der Takt sieht es nicht — bis das letzte vollstaendige Lesen eine Viertelstunde her ist; „Jetzt abgleichen“ sofort.
        await takt();
        cloud.user_plants.data.plants = (cloud.user_plants.data.plants || []).concat([{ id: 'p_still', name: 'Stiller Zugang', geaendert: Date.now() }]);
        k.stillRuhig = await takt();
        k.stillVor = ids('ps_myplants');
        window._gsBlobLeseTs = Date.now() - (14 * 60 + 50) * 1000;
        k.still14 = await takt();
        // Das Lesen wegen Alter holt die Neben-Tabellen mit (PR-5): eine Ernte des anderen Geraets kommt dabei an.
        window._gsBlobLeseTs = Date.now() - (15 * 60 + 10) * 1000;
        stoer = (tab, sel, m) => (tab === 'garden_harvests' && m === 'GET') ? { data: [{ id: 'ernte-alt16', ts: '2026-11-30T10:00:00Z', species_name: 'Bohne', menge: 1, unit: 'kg' }], error: null, status: 200 } : null;
        k.still16 = await takt(); await warte(300);
        stoer = null;
        k.stillErnte = lies('gs_ernte_log').map(x => x && x.id).join(',');
        k.stillDa = ids('ps_myplants');
        k.stillDanach = await takt();
        cloud.user_plants.data.plants = (cloud.user_plants.data.plants || []).concat([{ id: 'p_hand', name: 'Von Hand geholt', geaendert: Date.now() }]);
        anfragen.length = 0; await gsSyncPullNow('manual'); await warte(300);
        k.hand = mess(); k.handDa = ids('ps_myplants');
        await takt();
        // (20b) Wer ALLES will, teilt keinen Lauf, der die Blobs nicht gelesen hat: eine Rueckkehr (Neben-Tabellen, Blobs
        // nach Stempel) haengt, daneben ruft jemand den Abgleich ohne Anlass.
        {
          window._gsVollPullTs = Date.now() - 2 * 60 * 1000; window._gsLastRueckkehrTs = 0;
          let losM; haenger = { passt: (tab) => tab === 'garden_diary', p: new Promise(r2 => { losM = r2; }), haengt: false };
          anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifLastVisPull = 0; window._gsNotifGeholt = null;
          window.dispatchEvent(new Event('focus'));
          for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
          k.teilenHing = haenger.haengt;
          const ph = gsSyncUserDataOnLogin();
          await warte(80); haenger = null; losM(); await ph; await warte(500);
          k.teilen = mess();
          await takt();
        }
        // (20b2) KI2-A4, positiv: die Rueckkehr haengt an ihrem Tagebuch, ihre Blobs sind FAELLIG (das letzte vollstaendige
        // Lesen ist 16 min her) — sie hat die drei Blobs schon gelesen. Ein Abgleich ohne Anlass teilt sie: drei Blob-Lesungen.
        {
          window._gsVollPullTs = Date.now() - 2 * 60 * 1000; window._gsLastRueckkehrTs = 0;
          window._gsBlobLeseTs = Date.now() - 16 * 60 * 1000;
          let losM; haenger = { passt: (tab) => tab === 'garden_diary', p: new Promise(r2 => { losM = r2; }), haengt: false };
          anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifLastVisPull = 0; window._gsNotifGeholt = null;
          window.dispatchEvent(new Event('focus'));
          for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
          k.teilenPosHing = haenger.haengt;
          k.teilenPosVor = mess().blobs;
          const ph = gsSyncUserDataOnLogin();
          await warte(80); haenger = null; losM(); await ph; await warte(500);
          k.teilenPos = mess();
          await takt();
        }
        // (20b3) Ein Blob antwortet 503 in einem Durchgang, dessen Blobs faellig sind: das letzte vollstaendige Lesen bleibt,
        // wie es war, und der naechste Takt liest wieder alle drei.
        {
          await takt();
          const vb = Date.now() - 16 * 60 * 1000; window._gsBlobLeseTs = vb;
          stoer = (tab, sel, m) => (tab === 'user_gardens' && m === 'GET' && /data/.test(sel)) ? { data: null, error: { message: 'HTTP 503', status: 503 }, status: 503 } : null;
          k.blob503 = await takt(); await warte(300);
          stoer = null;
          k.blob503Ts = window._gsBlobLeseTs === vb;
          k.blob503Danach = await takt(); await warte(300);
          await takt();
        }
        // (20c) Die Frist ist eine Viertelstunde: 14 Minuten nach dem letzten vollen Durchgang ist der Takt noch ruhig.
        window._gsVollPullTs = Date.now() - (14 * 60 + 50) * 1000;
        k.vierzehn = await takt();
        // … und 15:10 danach ist er voll (T-08: die Frist eng gemessen).
        window._gsVollPullTs = Date.now() - (15 * 60 + 10) * 1000;
        k.fuenfzehn = await takt();
        await takt();
        // (20d) Wirft zwischen Sperre und Abgleich etwas, bleibt die Sperre nicht stehen (gsSyncPullNow und der Abgleich selbst).
        {
          const sig0 = window._gsDataSig;
          window._gsDataSig = function () { throw new Error('H15-F5'); };
          anfragen.length = 0; window._gsLastPullTs = 0;
          try { await gsSyncPullNow('periodic'); } catch (e) { k.f5Wurf = String(e); }
          window._gsDataSig = sig0;
          k.f5 = { tiefe: window._gsPullTiefe || 0, sperre: window._gsPullInFlight === true, lauf: !!window._gsPullPromise };
          k.f5Danach = await takt();
          const cl0 = window.gsClearUserDataKeys, uidJ = localStorage.getItem('gs_sb_uid');
          window.gsClearUserDataKeys = function () { throw new Error('H15-F5b'); };
          localStorage.setItem('gs_last_active_uid', 'jemand-anders');
          try { await _gsOrigSyncOnLogin(); } catch (e) { k.f5bWurf = String(e); }
          window.gsClearUserDataKeys = cl0; localStorage.setItem('gs_last_active_uid', uidJ);
          k.f5b = { tiefe: window._gsPullTiefe || 0, sperre: window._gsPullInFlight === true };
          window._gsPullTiefe = 0; window._gsPullInFlight = false; window._gsSyncPullInProgress = false;   // falls sie stand: der Rest des Laufs soll messen koennen
          await gsSyncUserDataOnLogin(); await warte(900);
          await takt();
        }
        // (20e) Ungesendet in den PFLANZEN bzw. im GARTEN (wie aus einem zweiten Fenster: nur der Geraetespeicher):
        // der Takt ist nicht ruhig — er geht den vollen Weg, und der Eintrag des anderen Fensters bleibt.
        k.dirty = {};
        for (const [sc, key, neu] of [['plants', 'ps_myplants', { id: 'p_w2', name: 'Fenster zwei' }], ['garden', 'gs_gardens', { id: 'g_w2', name: 'Fenster zwei' }]]) {
          await takt();
          neu.geaendert = Date.now();
          window._gsSyncPullInProgress = true;
          localStorage.setItem(key, JSON.stringify(lies(key).concat([neu])));
          try { localStorage.setItem('gs_sync_dirty_at_' + sc, new Date().toISOString()); const dd = JSON.parse(localStorage.getItem('gs_sync_dirty') || '{}'); dd[sc] = true; localStorage.setItem('gs_sync_dirty', JSON.stringify(dd)); } catch (_) {}
          window._gsSyncPullInProgress = (window._gsPullTiefe || 0) > 0;
          const m = await takt(); await warte(1300);
          k.dirty[sc] = { m: m, lokal: ids(key) };
          await takt(); await takt();
        }
        // (20f) Zwei Schreibvorgaenge in DERSELBEN Sekunde: der Stempel unterscheidet sich nur hinter dem Komma.
        await takt();
        cloud.user_gardens.updated_at = '2026-12-02T10:00:00.100000+00:00';
        k.sekA = await takt();
        cloud.user_gardens.data.gardens = (cloud.user_gardens.data.gardens || []).concat([{ id: 'g_sek', name: 'Dieselbe Sekunde', geaendert: Date.now() }]);
        cloud.user_gardens.updated_at = '2026-12-02T10:00:00.700000+00:00';
        k.sekB = await takt(); await warte(300);
        k.sekDa = ids('gs_gardens');
        await takt(); await takt();
        // (20g) Die Glocke: in den letzten 8 Sekunden geholt → nicht noch einmal; aelter → ja.
        {
          const uidG = localStorage.getItem('gs_sb_uid');
          anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifGeholt = { uid: uidG, t: performance.now() - 1000 };
          await gsSyncPullNow('periodic'); await warte(120);
          k.glockeFrisch = mess().glocke;
          anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifGeholt = { uid: uidG, t: performance.now() - 9000 };
          await gsSyncPullNow('periodic'); await warte(120);
          k.glockeAlt = mess().glocke;
        }
        // (20h) Der Stempel-Abruf EINES Blobs scheitert — und nur dieser Blob hat sich geaendert.
        await takt();
        cloud.user_gardens.data.gardens = (cloud.user_gardens.data.gardens || []).concat([{ id: 'g_5d', name: 'Nur dieser', geaendert: Date.now() }]);
        cloud.user_gardens.updated_at = stempel();
        stoer = (tab, sel, m) => (tab === 'user_gardens' && m === 'GET' && sel === 'updated_at') ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : null;
        k.einFehler = await takt(); await warte(300);
        stoer = null;
        k.einFehlerDa = ids('gs_gardens');
        await takt(); await takt();
        // T-04: zwei bzw. drei Stempel-Abrufe scheitern GLEICHZEITIG (nichts hat sich geaendert): der volle Weg, drei Blobs.
        k.mehrFehler = {};
        for (const [nm, tabs] of [['zwei', ['user_gardens', 'user_plants']], ['drei', ['user_gardens', 'user_plants', 'user_app_state']]]) {
          await takt();
          stoer = (tab, sel, m) => (tabs.indexOf(tab) >= 0 && m === 'GET' && sel === 'updated_at') ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : null;
          k.mehrFehler[nm] = await takt(); await warte(300);
          stoer = null;
          await takt(); await takt();
        }
        // (20i) Ernte bzw. Scans scheitern in einem Durchgang, den ein ANDERES Geraet ausgeloest hat, waehrend der letzte
        // volle Durchgang noch jung ist: der naechste Takt holt die Neben-Tabellen nach (statt eine Viertelstunde zu ruhen).
        k.nebenJung = {};
        for (const kaputt of ['garden_harvests', 'user_scans']) {
          await takt();
          window._gsVollPullTs = Date.now() - 60 * 1000;
          cloud.user_app_state.data = Object.assign({}, cloud.user_app_state.data, { h15_fremd: kaputt }); cloud.user_app_state.updated_at = stempel();
          stoer = (tab) => (tab === kaputt) ? { data: null, error: { message: 'Failed to fetch', status: 0 }, status: 0 } : null;
          const a1 = await takt();
          stoer = null;
          const a2 = await takt(), a3 = await takt();
          k.nebenJung[kaputt] = { erst: a1.liste, danach: a2.liste, dann: a3.liste };
        }
        // (20j) Die Sperre ZAEHLT: endet einer von zwei Haltern, steht sie weiter.
        {
          let losZ; haenger = { passt: (tab, sel, m) => tab === 'user_plants' && m === 'GET' && sel === 'updated_at', p: new Promise(r2 => { losZ = r2; }), haengt: false };
          anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifGeholt = null;
          const tz = gsSyncPullNow('periodic');
          for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
          const o = { hing: haenger.haengt, tiefe: window._gsPullTiefe || 0 };
          _gsPullSperre(1); _gsPullSperre(-1);
          o.nachEinemEnde = window._gsPullInFlight === true && window._gsSyncPullInProgress === true;
          haenger = null; losZ(); await tz; await warte(200);
          o.amEnde = (window._gsPullInFlight === true || window._gsSyncPullInProgress === true || (window._gsPullTiefe || 0) !== 0) ? 'haengt' : 'frei';
          k.zaehlt = o;
          await takt();
        }
      }

      // (19) Ein Konto OHNE Zeilen (frisch): „keine Zeile“ ist ein Stand — der Takt ist ruhig, und die ERSTE Zeile vom anderen Geraet kommt an.
      {
        const out = {};
        ['user_plants', 'user_gardens', 'user_app_state'].forEach(t => { delete cloud[t]; });
        ['gs_sync_dirty', 'gs_sync_dirty_at_garden', 'gs_sync_dirty_at_state', 'gs_sync_dirty_at_plants', 'gs_geloescht', 'gs_garden_plans', 'gs_gpx_tracks',
          'ps_favs', 'ps_myplants', 'gs_plantings', 'gs_gartentagebuch', 'gs_dead_plants', 'gs_seed_inventory'].forEach(k => localStorage.removeItem(k));
        localStorage.setItem('gs_sb_uid', 'nutzer-H15-neu'); localStorage.setItem('gs_last_active_uid', 'nutzer-H15-neu');
        try { myPlants = []; plantings = []; favs = []; } catch (_) {}
        window._gsBlobGelesen = {}; window._gsInitialSyncDone = false; window._gsBlobStempel = null; window._gsVollPullTs = 0; window._gsEigenerPush = {};
        await gsSyncUserDataOnLogin(); await warte(1500);
        await takt(); await warte(900); await takt();
        out.stempelPflanzen = window._gsBlobStempel && window._gsBlobStempel.plants;
        out.cloudPflanzen = cloud.user_plants ? 'da' : 'keine';
        out.ruhig = await takt();
        cloud.user_plants = { data: { plants: [{ id: 'p_erste', name: 'Kresse', geaendert: Date.now() }], diary: [], dead_plants: [], seed_inventory: [] }, updated_at: stempel() };
        out.erste = await takt();
        await warte(600);
        out.ersteDa = lies('ps_myplants').map(x => x.id).join(',');
        raus.keine = out;
      }

      // (21) Ein Konto MIT Einstellungs-Zeile und gespeicherter Sprache (R2-P-1, zweite Leserunde zu (ki)): jeder Takt holt
      // die Einstellungen, gsPrefsPull ruft applyAllPrefs — und das rief gsI18n.setLang auch bei DERSELBEN Sprache: der
      // state-Blob galt als ungesendet, fn_user_prefs_save lief, und der eigene Push hob den Stempel; der naechste Takt las
      // alle drei Blobs. Gemessen wird ueber 1,5 s je Takt (der Push wartet 500 ms, die Einstellungen 800 ms).
      {
        const out = { takte: [] };
        localStorage.setItem('gs_lang', (window.gsI18n && gsI18n.getLang && gsI18n.getLang()) || 'de');
        prefsZeile = { user_id: localStorage.getItem('gs_sb_uid'), language: localStorage.getItem('gs_lang'), prefs: {} };
        await takt(); await warte(1500); await takt(); await warte(1500);   // was davor lief, darf sich setzen
        for (let i = 0; i < 3; i++) {
          anfragen.length = 0; window._gsLastPullTs = 0; window._gsNotifGeholt = null;
          await gsSyncPullNow('periodic'); await warte(1500);
          const mm = mess(); mm.prefsSave = zahl(a => a.tab === 'fn_user_prefs_save'); out.takte.push(mm);
        }
        prefsZeile = null;
        raus.sprache = out;
      }

      // (22) Ein Konto, das nur ueber app_settings.admin_emails Admin ist (Profilzeile is_admin false, is_admin_user() ja):
      // scheitert die Admin-Frage in einem vollen Durchgang EINMAL (503), bleibt der Spiegel stehen — der Rueckfall auf
      // die Profilzeile sagte „kein Admin“, und die ruhigen Takte danach liessen die Admin-Oberflaeche bis zu 16 min weg.
      // Und der Durchgang gilt nicht als vollstaendig: der naechste Takt fragt wieder (R2-P-4).
      {
        const out = {};
        const adm0 = localStorage.getItem('gs_is_admin');
        profilZeile = { role: 'user', is_admin: false, is_expert: false };
        adminAntwort = true;
        window._gsVollPullTs = Date.now() - 16 * 60 * 1000; await takt(); await warte(600);
        out.vorher = localStorage.getItem('gs_is_admin');
        adminAntwort = 503;
        const vt = Date.now() - 16 * 60 * 1000; window._gsVollPullTs = vt;
        out.fehlerTakt = await takt(); await warte(600);
        out.beiFehler = localStorage.getItem('gs_is_admin');
        out.vollGestempelt = window._gsVollPullTs !== vt;
        adminAntwort = true;
        out.danachTakt = await takt(); await warte(600);
        out.danach = localStorage.getItem('gs_is_admin');
        out.danachGestempelt = window._gsVollPullTs !== vt;
        adminAntwort = false; profilZeile = null;
        if (adm0 == null) localStorage.removeItem('gs_is_admin'); else localStorage.setItem('gs_is_admin', adm0);
        raus.admin = out;
      }

      // (29) Scheibe 5b — vier Faelle aus der Pruefung von #370 (Koordinator, drei Leser):
      //  (a) Die Plan-Karte der Einstellungen: gleiche Sprache darf das DOM nicht neu uebersetzen — applyToDOM setzt
      //      #settings-plan-title auf seinen Rueckfall „Gratis-Plan“, und niemand zeichnet die Karte danach neu.
      //  (b) Eine ANDERE Sprache wechselt genau einmal (ein setLang), der naechste Takt keinmal.
      //  (c) Admin: die Profilzeile sagt JA, die Admin-Frage scheitert → die Marke steht; zwei Takte Dauerfehler → beide voll,
      //      keiner gilt als vollstaendig.
      //  (d) Der Geraetespeicher lehnt das Schreiben der Ernte ab → der Durchgang gilt nicht als vollstaendig, der
      //      naechste Takt liest die Ernte wieder.
      {
        const out = {};
        const lang0 = (window.gsI18n && gsI18n.getLang && gsI18n.getLang()) || 'de';
        const plan0 = localStorage.getItem('gs_abo_plan');
        // (a)
        localStorage.setItem('gs_lang', lang0);
        localStorage.setItem('gs_abo_plan', 'pro');
        try { gsUpdateSettingsPlanCard(); } catch (_) {}
        const titel = () => { const e = document.getElementById('settings-plan-title'); return e ? e.textContent : null; };
        out.planVorher = titel();
        prefsZeile = { user_id: localStorage.getItem('gs_sb_uid'), language: lang0, prefs: {} };
        window._gsVollPullTs = Date.now() - 16 * 60 * 1000; await takt(); await warte(1500);
        out.planNachVoll = titel();
        await takt(); await warte(1500);
        out.planNachRuhig = titel();
        // (b)
        const setL0 = gsI18n.setLang; let setLZahl = 0;
        gsI18n.setLang = function () { setLZahl++; return setL0.apply(this, arguments); };
        try {
          const ander = lang0 === 'fr' ? 'it' : 'fr'; out.ander = ander;
          localStorage.setItem('gs_lang', ander);
          prefsZeile = { user_id: localStorage.getItem('gs_sb_uid'), language: ander, prefs: {} };
          await takt(); await warte(1500);
          out.wechselErst = setLZahl; out.langNach = gsI18n.getLang();
          setLZahl = 0; await takt(); await warte(1500);
          out.wechselZweit = setLZahl;
        } finally {
          gsI18n.setLang = setL0;
          prefsZeile = null;
          localStorage.setItem('gs_lang', lang0);
          try { setL0.call(gsI18n, lang0); } catch (_) {}
          await warte(1500);
        }
        // (c)
        const adm0 = localStorage.getItem('gs_is_admin');
        localStorage.setItem('gs_is_admin', '0'); try { window.IS_ADMIN = false; } catch (_) {}
        profilZeile = { role: 'admin', is_admin: true, is_expert: false };
        adminAntwort = 503;
        const vc = Date.now() - 16 * 60 * 1000; window._gsVollPullTs = vc;
        out.admJaTakt = await takt(); await warte(600);
        out.admJa = localStorage.getItem('gs_is_admin');
        profilZeile = { role: 'user', is_admin: false, is_expert: false };
        localStorage.setItem('gs_is_admin', '1');
        window._gsVollPullTs = vc;
        out.dauer1 = await takt(); await warte(600);
        out.dauer2 = await takt(); await warte(600);
        out.dauerGestempelt = window._gsVollPullTs !== vc;
        out.dauerMarke = localStorage.getItem('gs_is_admin');
        adminAntwort = false; profilZeile = null;
        if (adm0 == null) localStorage.removeItem('gs_is_admin'); else localStorage.setItem('gs_is_admin', adm0);
        await takt(); await warte(600);
        // (d)
        const setI0 = localStorage.setItem;
        const ernteZeile = { id: 'ernte-5b', ts: '2026-11-21T09:00:00Z', species_name: 'Zucchini', menge: 2, unit: 'kg' };
        stoer = (tab, sel, m) => (tab === 'garden_harvests' && m === 'GET') ? { data: [ernteZeile], error: null, status: 200 } : null;
        localStorage.setItem = function (k, v) {
          if (k === 'gs_ernte_log') { try { window._gsSchreibNeinNr = (window._gsSchreibNeinNr || 0) + 1; } catch (_) {} return false; }
          return setI0.call(this, k, v);
        };
        let vd;
        try {
          vd = Date.now() - 16 * 60 * 1000; window._gsVollPullTs = vd;
          out.ernteNein = await takt(); await warte(600);
          out.ernteGestempelt = window._gsVollPullTs !== vd && window._gsVollPullTs !== 0;
        } finally { localStorage.setItem = setI0; }
        out.ernteDanach = await takt(); await warte(600);
        out.ernteDa = lies('gs_ernte_log').some(e => e && e.id === 'ernte-5b');
        stoer = null;
        // dasselbe fuer das Tagebuch (die Tabelle liefert immer die Zeile „row-pest“)
        localStorage.setItem = function (k, v) {
          if (k === 'gs_gartentagebuch') { try { window._gsSchreibNeinNr = (window._gsSchreibNeinNr || 0) + 1; } catch (_) {} return false; }
          return setI0.call(this, k, v);
        };
        try {
          vd = Date.now() - 16 * 60 * 1000; window._gsVollPullTs = vd;
          out.tbNein = await takt(); await warte(600);
          out.tbGestempelt = window._gsVollPullTs !== vd && window._gsVollPullTs !== 0;
        } finally { localStorage.setItem = setI0; }
        out.tbDanach = await takt(); await warte(600);
        // Dauerhaft voller Speicher: EIN Nachlesen, dann Ruhe bis zum naechsten vollen Durchgang (nicht jeder Takt voll).
        localStorage.setItem = function (k, v) { return (k === 'gs_ernte_log' || k === 'gs_gartentagebuch') ? false : setI0.call(this, k, v); };
        try {
          window._gsVollPullTs = Date.now() - 16 * 60 * 1000; out.dauerNein = [];
          for (let i = 0; i < 4; i++) { out.dauerNein.push(await takt()); await warte(300); }
        } finally { localStorage.setItem = setI0; }
        window._gsVollPullTs = Date.now() - 16 * 60 * 1000; await takt(); await warte(300);
        if (plan0 == null) localStorage.removeItem('gs_abo_plan'); else localStorage.setItem('gs_abo_plan', plan0);
        try { gsUpdateSettingsPlanCard(); } catch (_) {}
        await takt();
        raus.fuenfb = out;
      }

      // (23) KI2-A1 · F1 mit ECHT vergehender Zeit: Date.now laeuft mit einem Versatz (drei Stunden in der Vergangenheit
      // begonnen), KEIN Merker wird von Hand gesetzt. Ein Blob aendert sich OHNE neuen Stempel; Takte alle 2 min bzw.
      // Rueckkehren alle 70 s ueber die echten Ereignisse. Er muss nach 14–18 min (Takt) bzw. 14–17,5 min (Rueckkehr)
      // ankommen — die Rueckkehren davor holen die Neben-Tabellen (und stempeln den vollen Durchgang), duerfen das
      // „zuletzt vollstaendig gelesen“ der Blobs aber nicht verschieben.
      {
        const out = {};
        const echtNow = Date.now;
        let versatz = -3 * 3600 * 1000;
        Date.now = function () { return echtNow.call(Date) + versatz; };
        try {
          for (const art of ['takt', 'rueckkehr']) {
            const o = { schritte: 0, rueckkehrNeben: 0 };
            anfragen.length = 0;
            await gsSyncUserDataOnLogin(); await warte(900);   // ein voller Durchgang: das „zuletzt vollstaendig gelesen“
            const t0 = Date.now();
            const id = 'p_zeit_' + art;
            cloud.user_plants.data.plants = (cloud.user_plants.data.plants || []).concat([{ id: id, name: 'Ohne Stempel', geaendert: t0 }]);
            const schritt = art === 'takt' ? 120 * 1000 : 70 * 1000;
            // Billig dazu: ein ruhiger Takt bzw. eine Rueckkehr mit gleichem Stempel laesst den Merker, wie er ist.
            for (let i = 0; i < 40; i++) {
              versatz += schritt;
              const lese0 = window._gsBlobLeseTs;
              anfragen.length = 0;
              if (art === 'takt') { await gsSyncPullNow('periodic'); await warte(150); }
              else { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); await warte(700); }
              const m = mess(); o.schritte++;
              const da = lies('ps_myplants').some(x => x && x.id === id);
              if (!da && m.blobs === 0 && window._gsBlobLeseTs !== lese0) o.merkerBewegt = (o.merkerBewegt || 0) + 1;
              if (art === 'rueckkehr' && !da && m.neben >= 5) o.rueckkehrNeben++;
              if (da) { o.min = (Date.now() - t0) / 60000; o.m = m; break; }
            }
            out[art] = o;
          }
        } finally { Date.now = echtNow; }
        // zurueck in der echten Zeit: alle Merker liegen Stunden zurueck — ein voller Durchgang setzt sie neu
        window._gsLastPullTs = 0; window._gsLastRueckkehrTs = 0;
        await gsSyncUserDataOnLogin(); await warte(900);
        await takt();
        raus.zeit = out;
      }

      // (24) KI2-A2/T-06 · Die Uhr sprang zurueck: das „zuletzt vollstaendig gelesen“ liegt eine Stunde in der Zukunft. Der
      // Takt liest die Blobs (sonst blieben sie bis 75 min ungelesen).
      {
        await takt();
        window._gsBlobLeseTs = Date.now() + 60 * 60 * 1000;
        raus.uhrBlob = await takt();
        await warte(300); await takt();
      }

      // (25) KI2-A3/T-03 · Die Sitzung endet OHNE gsOnLogout (sbClearSession), und ein ANDERES Konto meldet sich an: der
      // gemerkte Schluessel-Abruf des vorigen Kontos gilt nicht fuer B — B fragt selbst.
      {
        const out = {};
        const uidA = localStorage.getItem('gs_sb_uid');
        window._gsApiKeyPullPromise = Promise.resolve(null);
        try { sbClearSession(); } catch (e) { out.fehler = String(e); }
        localStorage.setItem('gs_sb_uid', 'nutzer-H15-B');   // gs_last_active_uid bleibt A: der Kontowechsel-Zweig laeuft
        localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3)); localStorage.setItem('gs_sb_token', 'x.y.z');
        anfragen.length = 0;
        await gsSyncUserDataOnLogin(); await warte(900);
        out.schluesselB = zahl(a => a.tab === 'fn_get_global_api_key');
        // zurueck zu A (wieder ein Kontowechsel)
        localStorage.setItem('gs_sb_uid', uidA);
        await gsSyncUserDataOnLogin(); await warte(900);
        await takt();
        raus.memoB = out;
      }

      // (26) PR-3 · Zwei Aufrufer ohne Anlass treffen auf einen RUHIGEN, haengenden Takt: nur einer startet danach einen
      // eigenen Lauf — drei Blob-Lesungen, nicht sechs.
      {
        await takt();
        let los; haenger = { passt: (tab, sel, m) => tab === 'user_plants' && m === 'GET' && sel === 'updated_at', p: new Promise(r2 => { los = r2; }), haengt: false };
        window._gsLastPullTs = 0; window._gsNotifGeholt = null;
        const tz = gsSyncPullNow('periodic');
        for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
        const hing = haenger.haengt;
        anfragen.length = 0;
        const a = gsSyncUserDataOnLogin(), b = gsSyncUserDataOnLogin();
        await warte(50); haenger = null; los();
        await Promise.all([tz, a, b]); await warte(600);
        raus.zweiAufrufer = Object.assign({ hing: hing }, mess());
        await takt();
      }

      // (27) PR-6 · Eine Rueckkehr wartet auf einen laufenden Takt, und die App wird verborgen, bevor er endet: danach
      // stellt sie KEINE Anfrage (sie haette die Neben-Tabellen geholt).
      {
        await takt();
        window._gsVollPullTs = Date.now() - 2 * 60 * 1000; window._gsLastRueckkehrTs = 0;
        let los; haenger = { passt: (tab, sel, m) => tab === 'user_plants' && m === 'GET' && sel === 'updated_at', p: new Promise(r2 => { los = r2; }), haengt: false };
        window._gsLastPullTs = 0; window._gsNotifGeholt = null; window._gsNotifLastVisPull = 0;
        const tz = gsSyncPullNow('periodic');
        for (let i = 0; i < 200 && !haenger.haengt; i++) await warte(10);
        const hing = haenger.haengt;
        anfragen.length = 0;
        const rk = gsSyncPullNow('focus');
        await warte(50);
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
        haenger = null; los();
        try { await Promise.all([tz, rk]); await warte(700); } finally { delete document.visibilityState; }
        raus.verborgen = Object.assign({ hing: hing, sicht: document.visibilityState }, mess());
        await takt();
      }

      // (28) P2-5 · Dasselbe Konto meldet sich binnen 8 s ab und wieder an: die Glocke wird geholt (der Merker „eben
      // geholt“ gehoert der abgemeldeten Sitzung).
      {
        const uid0 = localStorage.getItem('gs_sb_uid');
        window._gsNotifGeholt = { uid: uid0, t: performance.now() };
        try { gsOnLogout(); } catch (_) {}
        localStorage.setItem('gs_sb_uid', uid0); localStorage.setItem('gs_last_active_uid', uid0);
        localStorage.setItem('gs_sb_expires', String(Date.now() + 3600e3)); localStorage.setItem('gs_sb_token', 'x.y.z');
        window._gsBlobGelesen = {}; window._gsInitialSyncDone = false;
        anfragen.length = 0;
        await gsSyncUserDataOnLogin(); await warte(900);
        raus.glockeNeu = mess().glocke;
        await takt();
      }

      // (29) STATUS (ki) · EIN Schreiber auf garden_harvests. Bis Scheibe 5 hing gsGardenSync einen Haken auf
      // gs_ernte_log und schickte bei jedem Schreiben den obersten Eintrag als Upsert (1,5 s spaeter): nach jedem
      // Abgleich ging der oberste Eintrag zurueck, eine von Hand gespeicherte Ernte als „?“ (das Log schreibt `pflanze`, gelesen wurde `plant`), und
      // kam der Upsert vor dem INSERT des Hauptwegs an, klemmte dessen Warteschlange. Der zweite Weg ist weg; hier laeuft
      // der echte Code, gezaehlt wird, was die Attrappe an Schreibvorgaengen SIEHT — ueber das GANZE Fenster (die Liste
      // wird VOR dem Vorgang geleert, nicht danach: sonst wirft das Leeren ein Echo weg, das es zaehlen soll).
      {
        const out = {};
        const ernte0 = localStorage.getItem('gs_ernte_log'), einheit0 = localStorage.getItem('gs_ernte_unit');
        const hoch = () => anfragen.filter(a => a.tab === 'garden_harvests' && a.m !== 'GET');
        // 1,5 s war die Entprellung des zweiten Wegs, 0,5 s ist die des Hauptwegs (er laeuft in diesem Fenster von selbst);
        // danach die Warteschlange des zweiten Wegs wirklich abarbeiten (sein 30-s-Takt steht hier still).
        const ruhe = async () => { await warte(1900); try { await gsGardenSync.flushQueue(); } catch (_) {} await warte(250); };
        const zeile0 = (z) => { try { const b = JSON.parse(z.rumpf); return Array.isArray(b) ? b[0] : b; } catch (_) { return null; } };
        const wartend = () => { try { return (JSON.parse(localStorage.getItem('gs_sync_queue') || '[]') || []).filter(o => o && o.kind === 'harvest_add').length; } catch (_) { return -1; } };
        localStorage.removeItem('gs_garden_sync_queue'); localStorage.removeItem('gs_sync_queue'); localStorage.removeItem('gs_ernte_log');
        try { window._gsErnteLog = []; } catch (_) {}
        const uidE = localStorage.getItem('gs_sb_uid');
        const cE = { id: '11111111-2222-4333-8444-555555555551', user_id: uidE, ts: '2026-11-20T09:00:00Z', species_name: 'Tomate', emoji: '🍅', menge: 3, unit: 'kg', garden_id: null, planting_id: null, notes: 'vom anderen Geraet' };
        // (a) im Takt: ein anderes Geraet hat geschrieben, die Neben-Tabellen laufen mit
        await takt();
        ernteZeilen = [cE];
        cloud.user_app_state = { data: Object.assign({}, (cloud.user_app_state || {}).data, { h15_ernte: 1 }), updated_at: stempel() };
        const tA = await takt();                       // takt() leert die Liste an seinem Anfang
        out.taktFragte = /(^| )garden_harvests( |$)/.test(tA.liste);
        out.taktDa = lies('gs_ernte_log').some(e => e && e.id === cE.id);
        await ruhe();
        out.taktEcho = hoch().length;
        // (b) im Abgleich der Anmeldung
        const cE2 = Object.assign({}, cE, { id: '11111111-2222-4333-8444-555555555552', ts: '2026-11-21T09:00:00Z', species_name: 'Gurke' });
        ernteZeilen = [cE2, cE];
        anfragen.length = 0;
        await gsSyncUserDataOnLogin(); await warte(300);
        out.loginDa = lies('gs_ernte_log').some(e => e && e.id === cE2.id);
        await ruhe();
        out.loginEcho = hoch().length;
        // (c) in gsGardenSync.pullAll selbst — der laeuft nicht unter der Pull-Sperre
        const cE3 = Object.assign({}, cE, { id: '11111111-2222-4333-8444-555555555553', ts: '2026-11-22T09:00:00Z', species_name: 'Zucchini' });
        ernteZeilen = [cE3, cE2, cE];
        anfragen.length = 0;
        await gsGardenSync.pullAll();
        const e3 = lies('gs_ernte_log').find(e => e && e.id === cE3.id);
        out.pullDa = !!e3; out.pullName = e3 ? e3.pflanze : '(fehlt)'; out.pullNotiz = e3 ? e3.notes : '(fehlt)';
        await ruhe();
        out.pullEcho = hoch().length;
        // (d) von HAND, ueber das echte Formular und die echte Funktion (gsErnteAdd): genau EIN Schreibvorgang, mit dem Namen
        try {
          localStorage.setItem('gs_ernte_unit', 'Stück');   // Altbestand: die Einstellung trug frueher die Beschriftung
          openErnteTracking(); await warte(250);
          const fP = document.getElementById('ernte-pflanze'), fM = document.getElementById('ernte-menge');
          out.formular = !!(fP && fM);
          if (fP && fM) { fP.value = 'Bohne'; fM.value = '2'; }
          anfragen.length = 0;
          gsErnteAdd();
          await ruhe();
          const hz = hoch(), z = hz.length ? zeile0(hz[0]) : null;
          out.handZahl = hz.length;
          out.handName = z ? z.species_name : '(nicht gesendet)';
          out.handEinheit = z ? z.unit : '(nicht gesendet)';
          out.handLokal = (lies('gs_ernte_log')[0] || {}).pflanze || '(fehlt)';
          out.handWartet = wartend();
        } catch (e) { out.handFehler = String(e && e.message || e); }
        try { closeModal('modal-recipe-detail'); } catch (_) {}
        try { document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open')); } catch (_) {}
        // (e) die Zeile steht schon in der Cloud (der zweite Weg eines Geraets mit aelterem Stand war schneller): ein nacktes
        // INSERT scheitert an der Dublette — bei jedem Versuch. Die Attrappe antwortet wie PostgREST: 409/23505 ohne
        // merge-duplicates, 201 mit.
        {
          const idE = '11111111-2222-4333-8444-555555555555';
          ernteZeilen = [Object.assign({}, cE, { id: idE, species_name: '?' })].concat(ernteZeilen);
          const stoer0 = stoer;
          stoer = (tab, sel, m) => null;
          dublette = (rumpf, prefer) => { let b = null; try { b = JSON.parse(rumpf); } catch (_) {} const z1 = Array.isArray(b) ? b[0] : b;
            return !!(z1 && ernteZeilen.some(x => x.id === z1.id) && !/resolution=merge-duplicates/.test(prefer || '')); };
          anfragen.length = 0;
          gsCloudSync.pushHarvestAdd({ id: idE, species_name: 'Erbse', emoji: '🫛', ts: new Date().toISOString(), menge: 1, unit: 'kg', notes: null, destination: 'eaten', price_chf: null, buyer: null, quality_rating: 4, weather: null });
          await ruhe();
          const hz = hoch();
          out.dublZahl = hz.length;
          out.dublWartet = wartend();
          out.dublPrefer = hz.length ? String(hz[0].prefer || '') : '';
          out.dublSchluessel = hz.length ? decodeURIComponent(((String(hz[hz.length - 1].pfad || '').match(/[?&]on_conflict=([^&]*)/) || [])[1]) || '(keiner)') : '(nicht gesendet)';
          const z = hz.length ? zeile0(hz[hz.length - 1]) : null;
          out.dublName = z ? z.species_name : '(nicht gesendet)';
          out.dublZiel = z ? z.destination : '(nicht gesendet)';
          dublette = null; stoer = stoer0;
          localStorage.removeItem('gs_sync_queue');
        }
        // (f) ein Vorgang des abgeschalteten zweiten Wegs wartet noch von frueher: er geht nicht mehr hinaus
        localStorage.setItem('gs_garden_sync_queue', JSON.stringify([{ t: Date.now(), action: 'upsert', table: 'garden_harvests',
          row: { id: '11111111-2222-4333-8444-555555555556', user_id: uidE, ts: new Date().toISOString(), species_name: '?', emoji: null, menge: 1, unit: 'kg', garden_id: null, planting_id: null, notes: null } }]));
        anfragen.length = 0;
        try { await gsGardenSync.flushQueue(); } catch (_) {}
        await warte(200);
        out.altEcho = hoch().length;
        try { out.altWartet = (JSON.parse(localStorage.getItem('gs_garden_sync_queue') || '[]') || []).length; } catch (_) { out.altWartet = -1; }
        // (g) die Cloud nennt eine Ernte „?“, dieses Geraet kennt ihren Namen: der Abgleich der Anmeldung laesst ihn stehen
        {
          const idG = '11111111-2222-4333-8444-555555555557';
          const logG = lies('gs_ernte_log');
          logG.unshift({ id: idG, ts: '2026-11-25T09:00:00Z', pflanze: 'Kürbis', emoji: '🎃', menge: 1, unit: 'stk', notes: null });
          window._gsSyncPullInProgress = true; try { localStorage.setItem('gs_ernte_log', JSON.stringify(logG)); } finally { window._gsSyncPullInProgress = false; }
          ernteZeilen = [Object.assign({}, cE, { id: idG, ts: '2026-11-25T09:00:00Z', species_name: '?' })].concat(ernteZeilen);
          await gsSyncUserDataOnLogin(); await warte(300);
          const eG = lies('gs_ernte_log').find(e => e && e.id === idG);
          out.fragName = eG ? eG.pflanze : '(fehlt)';
          // … und eine Zeile, deren Namen das Geraet NICHT kennt, bleibt, was die Cloud sagt (kein erfundener Name)
          const eF = lies('gs_ernte_log').find(e => e && e.id === '11111111-2222-4333-8444-555555555555');
          out.fragFremd = eF ? eF.pflanze : '(fehlt)';
          // … und dasselbe fuer einen LEEREN Namen aus der Cloud (nur Leerraum): der bekannte Name bleibt
          const idL = '11111111-2222-4333-8444-555555555558';
          const logL = lies('gs_ernte_log');
          logL.unshift({ id: idL, ts: '2026-11-24T09:00:00Z', pflanze: 'Mangold', emoji: '🥬', menge: 1, unit: 'bund', notes: null });
          window._gsSyncPullInProgress = true; try { localStorage.setItem('gs_ernte_log', JSON.stringify(logL)); } finally { window._gsSyncPullInProgress = false; }
          ernteZeilen = [Object.assign({}, cE, { id: idL, ts: '2026-11-24T09:00:00Z', species_name: '  ' })].concat(ernteZeilen);
          await gsSyncUserDataOnLogin(); await warte(300);
          const eL = lies('gs_ernte_log').find(e => e && e.id === idL);
          out.leerName = eL ? eL.pflanze : '(fehlt)';
        }
        // (h) der Wettlauf im Hauptweg: ein Vorgang, der eingereiht wird, WAEHREND die Warteschlange abgearbeitet wird
        // (langsames Netz), geht nicht verloren. Bis Scheibe 5 schrieb der Lauf den Stand vom Beginn zurueck — die zweite
        // Ernte und ein Loeschen im selben Fenster wurden nie gesendet, und der Abgleich-Stand hiess „ok“.
        {
          const idA = '11111111-2222-4333-8444-55555555555a', idB = '11111111-2222-4333-8444-55555555555b', idC = '11111111-2222-4333-8444-55555555555c';
          const voll = (id, n) => ({ id: id, species_name: n, emoji: '🥕', ts: new Date().toISOString(), menge: 1, unit: 'kg', notes: null, destination: 'eaten', price_chf: null, buyer: null, quality_rating: 3, weather: null });
          const stoerH = stoer; stoer = (tab, sel, m) => null;
          localStorage.removeItem('gs_sync_queue');
          anfragen.length = 0;
          const bremse0 = bremse; bremse = 900;
          gsCloudSync.pushHarvestAdd(voll(idA, 'Karotte'));
          await warte(750);                      // Entprellung 500 ms: A ist jetzt unterwegs (antwortet nach 900 ms)
          out.rennUnterwegs = hoch().length;     // Aufbau: genau 1 — sonst lief das Fenster nicht
          gsCloudSync.pushHarvestAdd(voll(idB, 'Randen'));
          gsCloudSync.pushHarvestDel(idC);
          await warte(4500);
          bremse = bremse0;
          const hh = hoch();
          const idVon = a => { const z1 = zeile0(a); return z1 ? z1.id : null; };
          out.rennA = hh.filter(a => a.m === 'POST' && idVon(a) === idA).length;
          out.rennB = hh.filter(a => a.m === 'POST' && idVon(a) === idB).length;
          out.rennDel = hh.filter(a => a.m === 'DELETE').length;
          out.rennWartet = wartend();
          stoer = stoerH;
          localStorage.removeItem('gs_sync_queue');
        }
        ernteZeilen = null;
        localStorage.removeItem('gs_garden_sync_queue'); localStorage.removeItem('gs_sync_queue');
        if (einheit0 == null) localStorage.removeItem('gs_ernte_unit'); else localStorage.setItem('gs_ernte_unit', einheit0);
        window._gsSyncPullInProgress = true;
        try { if (ernte0 == null) localStorage.removeItem('gs_ernte_log'); else localStorage.setItem('gs_ernte_log', ernte0); } finally { window._gsSyncPullInProgress = false; }
        try { if (typeof gsErnteLoad === 'function') gsErnteLoad(); } catch (_) {}
        raus.ernte = out;
        await takt();
      }
    } catch (e) { raus.ausnahme = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    finally {
      window.sbFetch = echt.fetch; window.sbIsLoggedIn = echt.login; window.fetch = echt.raw; window.showProfileToast = echt.toast; window.gsAgentScheduleNotifications = echt.agent; window._gsSnapshotAuto = echt.snap;
      window.gsCollectionsAutoVacuum = vak0.v; window.gsCollectionsAutoVacuumDebounced = vak0.d;
      ['gs_geloescht', 'gs_sync_dirty', 'gs_sync_dirty_at_garden', 'gs_sync_dirty_at_state', 'gs_sync_dirty_at_plants'].forEach(k => localStorage.removeItem(k));
      if (exp0 == null) localStorage.removeItem('gs_sb_expires'); else localStorage.setItem('gs_sb_expires', exp0);
      if (tok0 == null) localStorage.removeItem('gs_sb_token');
      if (rolle0 == null) localStorage.removeItem('gs_user_role'); else localStorage.setItem('gs_user_role', rolle0);
      window._gsPullInFlight = false; window._gsSyncPullInProgress = false; window._gsPullTiefe = 0;
    }
    return raus;
  });
  {
    const S = (o) => JSON.stringify(o);
    const RUHIG = 'notifications user_app_state[updated_at] user_gardens[updated_at] user_plants[updated_at] user_preferences';
    const istRuhig = (m) => !!m && m.liste === RUHIG;
    const f = [];
    if (h15.ausnahme) f.push('Ausnahme: ' + h15.ausnahme);
    else {
      if (!h15.erst || h15.erst.blobs !== 3 || h15.erst.neben < 5) f.push('(1) der erste Abgleich ist nicht voll: ' + S(h15.erst));
      ['garden_diary', 'garden_harvests', 'user_scans', 'profiles', 'is_admin_user', 'sensor_devices'].forEach(function (nt) {
        if (!new RegExp('(^| )' + nt + '( |$)').test((h15.erst && h15.erst.liste) || '')) f.push('(1) im ersten, vollen Abgleich fehlt der Neben-Abruf ' + nt + ': ' + ((h15.erst && h15.erst.liste) || ''));
        if (!new RegExp('(^| )' + nt + '( |$)').test((h15.sicht2 && h15.sicht2.liste) || '')) f.push('(10) in der Rueckkehr mit den Neben-Tabellen fehlt der Abruf ' + nt + ': ' + ((h15.sicht2 && h15.sicht2.liste) || ''));
      });
      {
        const k = h15.k || {};
        if (!istRuhig(k.stillRuhig) || /p_still/.test(k.stillVor || '')) f.push('(20a) Aufbau: ein Blob aendert sich ohne neuen Stempel — der Takt sollte das (noch) nicht sehen: ' + S(k.stillRuhig) + ' · „' + k.stillVor + '“');
        if (!istRuhig(k.still14)) f.push('(20a) 14 Minuten nach dem letzten vollstaendigen Lesen der Blobs ist der Takt nicht mehr ruhig: ' + S(k.still14));
        if (!k.still16 || k.still16.blobs !== 3 || !/p_still/.test(k.stillDa || '')) f.push('(20a) 16 Minuten nach dem letzten vollstaendigen Lesen liest der Takt die Blobs nicht — ein Blob, dessen Stempel sich nie aendert, kaeme bis zum Neuladen nie an: ' + S(k.still16) + ' · „' + k.stillDa + '“');
        if (!istRuhig(k.stillDanach)) f.push('(20a) der Takt danach ist nicht wieder ruhig: ' + S(k.stillDanach));
        if (!k.still16 || !(k.still16.neben >= 5) || !/ernte-alt16/.test(k.stillErnte || '')) f.push('(20a/PR-5) das Lesen wegen Alter holte die Neben-Tabellen nicht mit — die Ernte des anderen Geraets fehlt: neben ' + (k.still16 && k.still16.neben) + ', Ernte „' + k.stillErnte + '“');
        // (kia) Z1: was die Notiz zu v33.104 ueber den ruhigen Takt ZUSAGT, haelt (20a/PR-5) dagegen — eine Ernte oder ein Scan des
        // anderen Geraets aendert keinen Stempel und kommt erst mit dem vollen Lesen. Die Notiz sagte „kommt wie bisher an“.
        // Geprueft wird der EINTRAG (je Feld, nicht die Verkettung), solange er in index.html steht; im Archiv nicht mehr.
        { const m = QUELLE.match(/\{\s*v:\s*'v33\.104'[\s\S]*?\n  \},?\n/);
          if (m) {
            const felder = Array.from(m[0].matchAll(/\b(?:text|user_summary|summary):\s*'((?:[^'\\]|\\.)*)'/g)).map(x => x[1]);
            if (felder.length < 4) f.push('(Z1) der Eintrag v33.104 liess sich nicht in Felder zerlegen (' + felder.length + ') — die Pruefung misst nichts');
            if (felder.some(t => /kommt wie bisher an/.test(t))) f.push('(Z1) die Notiz zu v33.104 sagt „kommt wie bisher an“ — eine Ernte oder ein Scan des anderen Geraets kommt im ruhigen Takt erst mit dem vollen Lesen ((20a/PR-5))');
            if (!felder.some(t => /Ernte/.test(t) && /Scan/.test(t) && /(länger|später)/.test(t))) f.push('(Z1) kein Satz der Notiz zu v33.104 sagt, dass Ernte und Scan des anderen Geraets laenger brauchen');
          }
        }
        if (!k.teilenPosHing || k.teilenPosVor !== 3) f.push('(20b2) Aufbau: die Rueckkehr hing nicht an ihrem Tagebuch bzw. hatte die faelligen Blobs nicht gelesen (' + k.teilenPosHing + ', ' + k.teilenPosVor + ' Blob-Lesungen) — der Fall misst nichts');
        if (!k.teilenPos || k.teilenPos.blobs !== 3) f.push('(20b2) ein Abgleich ohne Anlass teilte die Rueckkehr nicht, obwohl sie die drei Blobs gelesen hatte: ' + (k.teilenPos && k.teilenPos.blobs) + ' Blob-Lesungen statt 3');
        if (!k.blob503 || k.blob503.blobs !== 3) f.push('(20b3) Aufbau: der faellige Durchgang las die Blobs nicht: ' + S(k.blob503));
        if (!k.blob503Ts) f.push('(20b3) ein Blob antwortete 503 — trotzdem galt das Lesen als vollstaendig (_gsBlobLeseTs neu gesetzt)');
        if (!k.blob503Danach || k.blob503Danach.blobs !== 3) f.push('(20b3) der Takt nach dem 503 las nicht wieder alle drei Blobs: ' + S(k.blob503Danach));
        ['zwei', 'drei'].forEach(function (nm) { const m = (k.mehrFehler || {})[nm]; if (!m || m.blobs !== 3) f.push('(5c/T-04) ' + nm + ' Stempel-Abrufe scheiterten gleichzeitig — erwartet der volle Weg mit drei Blobs: ' + S(m)); });
        ['garden_diary', 'garden_harvests', 'user_scans'].forEach(function (nt) { if (!new RegExp('(^| )' + nt + '( |$)').test((k.einFehler && k.einFehler.liste) || '')) f.push('(20h/T-05) ein gescheiterter Stempel-Abruf: der volle Weg fragte ' + nt + ' nicht — ' + (k.einFehler && k.einFehler.liste)); });
        if (!k.hand || k.hand.blobs !== 3 || k.hand.neben < 5 || !/p_hand/.test(k.handDa || '')) f.push('(20a) „Jetzt abgleichen“ liest die drei Blobs nicht in jedem Fall: ' + S(k.hand) + ' · „' + k.handDa + '“');
        if (!k.teilenHing) f.push('(20b) die Rueckkehr hing nicht an ihrem Tagebuch-Abruf — der Fall misst nichts');
        if (!k.teilen || k.teilen.blobs !== 3) f.push('(20b) ein Abgleich ohne Anlass teilte einen laufenden Durchgang, der die Blobs nicht gelesen hat: ' + S(k.teilen));
        if (!k.fuenfzehn || !(k.fuenfzehn.neben >= 5)) f.push('(20c) 15:10 nach dem letzten vollen Durchgang holte der Takt die Neben-Tabellen nicht: ' + S(k.fuenfzehn));
        if (!istRuhig(k.vierzehn)) f.push('(20c) 14 Minuten nach dem letzten vollen Durchgang ist der Takt nicht mehr ruhig (die Frist ist eine Viertelstunde): ' + S(k.vierzehn));
        ['plants', 'garden'].forEach(function (sc) {
          const d = (k.dirty || {})[sc] || {};
          if (!d.m || d.m.blobs !== 3 || d.m.stempel !== 0) f.push('(20e) ungesendet (' + sc + '): der Takt war ruhig bzw. fragte nur Stempel statt den vollen Weg zu gehen — ' + S(d.m));
          if (!new RegExp(sc === 'plants' ? 'p_w2' : 'g_w2').test(d.lokal || '')) f.push('(20e) ungesendet (' + sc + '): der Eintrag des zweiten Fensters ist weg — „' + d.lokal + '“');
        });
        if (!k.sekA || k.sekA.blobs !== 3) f.push('(20f) Aufbau: der neue Garten-Stempel wurde nicht als Aenderung gelesen: ' + S(k.sekA));
        if (!k.sekB || k.sekB.blobs !== 3 || !/g_sek/.test(k.sekDa || '')) f.push('(20f) zwei Stempel derselben Sekunde (….100000 → ….700000) galten als gleich — der zweite Stand kam nicht an: ' + S(k.sekB) + ' · „' + k.sekDa + '“');
        if (k.glockeFrisch !== 0) f.push('(20g) die Glocke wurde ' + k.glockeFrisch + '-mal geholt, obwohl sie vor einer Sekunde geholt war (erwartet 0)');
        if (k.glockeAlt !== 1) f.push('(20g) die Glocke wurde ' + k.glockeAlt + '-mal geholt, obwohl der letzte Abruf neun Sekunden her ist (erwartet 1)');
        if (!k.einFehler || k.einFehler.blobs !== 3 || !/g_5d/.test(k.einFehlerDa || '')) f.push('(20h) der Stempel-Abruf des EINEN geaenderten Blobs scheiterte — erwartet der volle Weg: ' + S(k.einFehler) + ' · „' + k.einFehlerDa + '“');
        ['garden_harvests', 'user_scans'].forEach(function (nt) {
          const o = (k.nebenJung || {})[nt] || {};
          if (!new RegExp('(^| )' + nt + '( |$)').test(o.erst || '')) f.push('(20i) Aufbau: der Durchgang nach der fremden Aenderung fragte ' + nt + ' nicht — der Fall misst nichts: ' + o.erst);
          if (!new RegExp('(^| )' + nt + '( |$)').test(o.danach || '')) f.push('(20i) ' + nt + ' scheiterte, der letzte volle Durchgang war jung: der naechste Takt holt die Neben-Tabellen nicht nach — ' + o.danach);
          if (o.dann !== RUHIG) f.push('(20i) ' + nt + ': der Takt nach dem Nachholen ist nicht wieder ruhig — ' + o.dann);
        });
      }
      if (h15.erstDa !== 'a1,b2 | p_bleibt,p_h15 | g_h15') f.push('(1) nach dem ersten Abgleich fehlt etwas auf dem Geraet: „' + h15.erstDa + '“');
      if (!istRuhig(h15.ruhig) || !istRuhig(h15.ruhig2)) f.push('(2) der Takt ohne Aenderung stellt nicht GENAU drei Stempel-Anfragen und die Glocke: ' + (h15.ruhig && h15.ruhig.alle) + ' Anfragen — ' + (h15.ruhig && h15.ruhig.liste));
      if (h15.erstLader !== 'anmelden') f.push('(2b) nach dem ersten Abgleich lief der Lader der eigenen Arten nicht ueber den Abgleich (Anlass „' + h15.erstLader + '“)');
      if (h15.ruhigLader !== 'anmelden') f.push('(2b) im ruhigen Takt lief der Lader der eigenen Arten nicht (Stand „' + h15.ruhigLader + '“) — eine Art aus einem anderen Fenster kaeme erst mit dem naechsten vollen Durchgang in die Liste');
      if (!h15.fremd || h15.fremd.stempel !== 3 || h15.fremd.blobs !== 3 || h15.fremd.neben < 3) f.push('(3) fremde Aenderung: erwartet drei Stempel, drei Blobs und die Neben-Tabellen — ' + S(h15.fremd));
      if (h15.fremdDa !== 'a1,b2,c3') f.push('(3) der Stand des anderen Geraets ist nicht da: „' + h15.fremdDa + '“');
      if (!istRuhig(h15.nachFremd)) f.push('(3) nach dem Nachladen ist der Takt nicht wieder ruhig: ' + (h15.nachFremd && h15.nachFremd.liste));
      if (!h15.pflFremd || h15.pflFremd.blobs !== 3 || h15.pflFremd.neben < 5 || !istRuhig(h15.nachPflFremd)) f.push('(3b) nur der Pflanzen-Stempel anders: erwartet drei Blobs und die Neben-Tabellen, danach Ruhe — ' + S(h15.pflFremd) + ' / ' + (h15.nachPflFremd && h15.nachPflFremd.liste));
      if (!h15.gartenFremd || h15.gartenFremd.blobs !== 3 || h15.gartenFremd.neben < 5) f.push('(3c) nur der Garten-Stempel anders: erwartet drei Blobs und die Neben-Tabellen — ' + S(h15.gartenFremd));
      if (!/g_vonB/.test(h15.gartenFremdDa || '') || !istRuhig(h15.nachGartenFremd)) f.push('(3c) der Garten des anderen Geraets ist nicht da („' + h15.gartenFremdDa + '“), oder danach keine Ruhe: ' + (h15.nachGartenFremd && h15.nachGartenFremd.liste));
      if (!h15.marke || h15.marke.blobs !== 3) f.push('(4) Loeschmarke: es wurden nicht alle drei Blobs gelesen (' + S(h15.marke) + ')');
      if (h15.markeDa !== 'p_bleibt') f.push('(4) Loeschmarke im state-Blob, Pflanzen-Blob unveraendert: erwartet nur „p_bleibt“, gemessen „' + h15.markeDa + '“');
      if (!h15.fehler503 || h15.fehler503.blobs !== 3 || h15.fehler503.hoch !== 0) f.push('(5) Garten nicht lesbar: erwartet den vollen Weg (drei Blob-Anfragen) und KEINEN Push — ' + S(h15.fehler503));
      if (h15.fehlerDa !== 'zz9') f.push('(5) Garten nicht lesbar: der lesbare Zustand des anderen Geraets wurde nicht zusammengefuehrt („' + h15.fehlerDa + '“ statt „zz9“)');
      if (!h15.nachFehler || h15.nachFehler.blobs !== 3 || h15.nachFehlerDa !== 'zz9') f.push('(5) nach dem Fehler liest der naechste Takt nicht wieder alles (der Garten gilt als gelesen?): ' + S(h15.nachFehler) + ' · „' + h15.nachFehlerDa + '“');
      if (!h15.stFehler || h15.stFehler.blobs !== 3) f.push('(5c) ein gescheiterter Stempel-Abruf beendete den Durchgang — der volle Weg lief nicht: ' + S(h15.stFehler));
      if (!/p_stf/.test(h15.stFehlerDa || '')) f.push('(5c) ein gescheiterter Stempel-Abruf: die Pflanze des anderen Geraets fehlt („' + h15.stFehlerDa + '“)');
      if (!h15.halb || h15.halb.blobs !== 3) f.push('(5b) der Durchgang mit gestoertem Zustands-Blob lief nicht ueber den vollen Weg: ' + S(h15.halb));
      if (!h15.nachHalb || h15.nachHalb.neben < 5) f.push('(5b) nach einem halben Durchgang laufen die Neben-Tabellen im naechsten Takt nicht mit: ' + S(h15.nachHalb));
      if (!h15.nachHalb || h15.nachHalb.blobs !== 3) f.push('(5b) nach einem HALBEN Durchgang (Zustand nicht lesbar) ist der naechste Takt ruhig — der alte Stempel des Zustands galt weiter: ' + S(h15.nachHalb));
      if (!h15.offline || h15.offline.alle !== 0) f.push('(18) ohne Empfang stellt der Takt ' + (h15.offline && h15.offline.alle) + ' Anfragen statt 0');
      if (!(h15.offlineHand > 0)) f.push('(18) „Jetzt abgleichen“ ohne Empfang stellt keine Anfrage');
      if (!h15.ohneStempel || h15.ohneStempel.blobs !== 3) f.push('(6) eine Zeile ohne Stempel galt als „gleich“: ' + S(h15.ohneStempel));
      if (h15.eigenCloud !== 'zz9,eigen') f.push('(7) der eigene Push kam nicht an: „' + h15.eigenCloud + '“');
      if (!h15.eigen || h15.eigen.blobs !== 3 || /garden_harvests|user_scans|profiles|sensor_devices/.test(h15.eigen.liste) || !/garden_diary/.test(h15.eigen.liste)) f.push('(7) nach dem EIGENEN Push: erwartet drei Blobs und von den Neben-Tabellen NUR das Tagebuch — ' + S(h15.eigen));
      if (!/row-pest/.test(h15.tagebuchVorEigen || '') || !/row-pest/.test(h15.tagebuchNachEigen || '')) f.push('(7) die Tagebuch-Zeile, die nur in der Tabelle liegt, faellt nach einem eigenen Push aus dem Tagebuch: vorher „' + h15.tagebuchVorEigen + '“, nachher „' + h15.tagebuchNachEigen + '“');
      if (!h15.eigenTbFehler || h15.eigenTbFehler.blobs !== 3 || !/garden_diary/.test(h15.eigenTbFehler.liste) || /row-pest/.test(h15.eigenTbNachFehler || '')) f.push('(7b) Aufbau: erwartet einen Durchgang mit drei Blobs und einem GESCHEITERTEN Tagebuch-Abruf, nach dem die Zeile fehlt — der Fall misst sonst nichts: ' + S(h15.eigenTbFehler) + ' · Tagebuch „' + h15.eigenTbNachFehler + '“');
      if (!h15.eigenTbDanach || h15.eigenTbDanach.neben < 5 || !/garden_diary/.test(h15.eigenTbDanach.liste) || !/row-pest/.test(h15.eigenTbDa || '')) f.push('(7b) nach einem gescheiterten Tagebuch-Abruf holt der naechste Takt die Neben-Tabellen nicht nach — die Zeile fehlt weiter: ' + S(h15.eigenTbDanach) + ' · Tagebuch „' + h15.eigenTbDa + '“');
      if (!istRuhig(h15.eigenTbRuhig)) f.push('(7b) der Takt nach dem Nachholen ist nicht wieder ruhig: ' + S(h15.eigenTbRuhig));
      if (h15.eigenDa !== 'zz9,eigen' || !istRuhig(h15.nachEigen)) f.push('(7) nach dem eigenen Push: Stand „' + h15.eigenDa + '“, danach ' + (h15.nachEigen && h15.nachEigen.liste));
      if (h15.offenDa !== 'zz9,eigen,offen' || h15.offenCloud !== 'zz9,eigen,offen') f.push('(8) ungesendet bei gleichem Stempel: Geraet „' + h15.offenDa + '“, Cloud „' + h15.offenCloud + '“ — erwartet beide „zz9,eigen,offen“');
      if (!h15.offen || h15.offen.blobs !== 3) f.push('(8) ungesendet vorgemerkt: der Takt muss den vollen Weg gehen (er liest den Geraetespeicher — ein zweites Fenster kann gespeichert haben), gemessen ' + S(h15.offen));
      if (!h15.alt || h15.alt.stempel !== 3 || h15.alt.blobs !== 0 || h15.alt.neben < 5) f.push('(9) nach 16 Minuten ohne vollen Durchgang: erwartet drei Stempel, keinen Blob und die Neben-Tabellen — ' + S(h15.alt));
      if (!istRuhig(h15.nachAlt)) f.push('(9) danach ist der Takt nicht wieder ruhig: ' + (h15.nachAlt && h15.nachAlt.liste));
      if (!h15.sicht || h15.sicht.stempel !== 3 || h15.sicht.blobs !== 0 || h15.sicht.neben !== 0 || h15.sicht.glocke !== 1) f.push('(10) zurueck im Vordergrund, 40 s nach dem letzten vollen Durchgang: erwartet nur drei Stempel und die Glocke einmal — ' + S(h15.sicht));
      if (!h15.sichtDoppel || h15.sichtDoppel.stempel !== 0 || h15.sichtDoppel.blobs !== 0 || h15.sichtDoppel.neben !== 0) f.push('(10) zweite Rueckkehr 0,7 s nach der ersten (die erste war ruhig): erwartet keine Abgleich-Anfrage — ' + S(h15.sichtDoppel));
      if (!h15.kurzNachVoll || h15.kurzNachVoll.stempel !== 0 || h15.kurzNachVoll.blobs !== 0 || h15.kurzNachVoll.neben !== 0) f.push('(10) Rueckkehr 5 s nach einem vollen Durchgang: erwartet keine Abgleich-Anfrage — ' + S(h15.kurzNachVoll));
      if (!h15.uhrZurueck || h15.uhrZurueck.stempel !== 3 || h15.uhrZurueck.blobs !== 0 || h15.uhrZurueck.neben < 5 || h15.uhrZurueck.glocke !== 1) f.push('(10) Rueckkehr nach zurueckgestellter Geraete-Uhr (beide Merker in der Zukunft): erwartet drei Stempel, keinen Blob, die Neben-Tabellen und die Glocke einmal — ' + S(h15.uhrZurueck));
      if (!h15.uhrFehler || h15.uhrFehler.stempel !== 3 || !h15.uhrFehlerVoll) f.push('(10) Aufbau: erwartet einen Durchgang, nach dem der Merker des letzten vollen Durchgangs in der Zukunft STEHEN BLEIBT — der Fall misst sonst nichts: ' + S(h15.uhrFehler) + ' · Merker in der Zukunft: ' + h15.uhrFehlerVoll);
      if (!h15.uhrFehlerDoppel || h15.uhrFehlerDoppel.stempel !== 0 || h15.uhrFehlerDoppel.neben !== 0) f.push('(10) zurueckgestellte Uhr, zweite Rueckkehr gleich danach: erwartet keine Abgleich-Anfrage (die Sperrfrist der Rueckkehr haelt) — ' + S(h15.uhrFehlerDoppel));
      if (!h15.ruhigDann || h15.ruhigDann.stempel !== 3 || h15.ruhigDann.neben !== 0) f.push('(10) Aufbau: die Rueckkehr 50 s nach dem letzten vollen Durchgang war nicht ruhig — ' + S(h15.ruhigDann));
      if (!h15.ruhigDannVoll || h15.ruhigDannVoll.stempel !== 3 || h15.ruhigDannVoll.neben < 5) f.push('(10) Rueckkehr 15 s nach einer RUHIGEN Rueckkehr, der letzte volle Durchgang ist dann 65 s alt: erwartet drei Stempel und die Neben-Tabellen — ' + S(h15.ruhigDannVoll));
      if (!h15.onlineRuhig || h15.onlineRuhig.stempel !== 3 || h15.onlineRuhig.blobs !== 0 || h15.onlineRuhig.neben !== 0) f.push('(10) „wieder online“ 40 s nach einem vollen Durchgang: erwartet nur drei Stempel — ' + S(h15.onlineRuhig));
      if (!h15.nurFokus || h15.nurFokus.stempel !== 3 || h15.nurFokus.blobs !== 0 || h15.nurFokus.neben < 5) f.push('(10) nur focus (Fensterwechsel ohne visibilitychange), zwei Minuten nach dem letzten vollen Durchgang: erwartet drei Stempel, keinen Blob und die Neben-Tabellen — ' + S(h15.nurFokus));
      if (!h15.x30 || h15.x30.stempel !== 3 || h15.x30.neben !== 0) f.push('(10) Aufbau: die Rueckkehr 30 s nach dem letzten vollen Durchgang war nicht ruhig — ' + S(h15.x30));
      if (!h15.x30Doppel || h15.x30Doppel.stempel !== 0 || h15.x30Doppel.neben !== 0) f.push('(10) zweite Rueckkehr 0,7 s nach einer ruhigen Rueckkehr, 30 s nach dem vollen Durchgang: erwartet keine Abgleich-Anfrage (der Anker liegt nie in der Zukunft) — ' + S(h15.x30Doppel));
      if (!h15.zweiteHing) f.push('(10e) die erste, ruhige Rueckkehr hing nicht an ihrem Stempel — der Fall misst nichts');
      if (!h15.zweite || h15.zweite.stempel !== 6 || h15.zweite.blobs !== 0 || h15.zweite.neben < 5 || h15.zweiteFlag !== 'frei') f.push('(10e) zweite Rueckkehr waehrend einer laufenden RUHIGEN, der volle Durchgang ist dann ueber eine Minute alt: erwartet zweimal drei Stempel, die Neben-Tabellen und danach keine Sperre — ' + S(h15.zweite) + ' · ' + h15.zweiteFlag);
      if (!h15.doppelLangHing) f.push('(10d) die erste Rueckkehr hing nicht an ihrem Stempel — der Fall misst nichts');
      if (!h15.doppelLang || h15.doppelLang.stempel !== 3 || h15.doppelLang.blobs !== 0 || h15.doppelLangFlag !== 'frei') f.push('(10d) zweites Ereignis derselben Rueckkehr waehrend eines langen ersten Durchgangs: erwartet EINEN Durchgang (drei Stempel) und danach keine Sperre — ' + S(h15.doppelLang) + ' · ' + h15.doppelLangFlag);
      if (!h15.sicht2 || h15.sicht2.stempel !== 3 || h15.sicht2.blobs !== 0 || h15.sicht2.neben < 5 || h15.sicht2.glocke !== 1) f.push('(10) zurueck im Vordergrund, zwei Minuten nach dem letzten vollen Durchgang: erwartet drei Stempel, keinen Blob, die Neben-Tabellen und die Glocke einmal — ' + S(h15.sicht2));
      if (!istRuhig(h15.taktVorFokus)) f.push('(10b) der Takt vor der Rueckkehr war nicht ruhig — der Fall misst nichts: ' + S(h15.taktVorFokus));
      if (!h15.fokusNachTakt || h15.fokusNachTakt.stempel !== 3 || h15.fokusNachTakt.blobs !== 0 || h15.fokusNachTakt.neben < 5) f.push('(10b) Rueckkehr kurz nach einem ruhigen Takt: erwartet drei Stempel und die Neben-Tabellen — ' + S(h15.fokusNachTakt));
      if (!h15.fokusNachTakt2 || h15.fokusNachTakt2.stempel !== 0 || h15.fokusNachTakt2.blobs !== 0 || h15.fokusNachTakt2.neben !== 0) f.push('(10b) zweite Rueckkehr gleich danach: erwartet keine Abgleich-Anfrage — ' + S(h15.fokusNachTakt2));
      if (!h15.fokusImTaktHing) f.push('(10c) der Takt hing nicht an seinem Stempel — der Fall misst nichts');
      if (!h15.fokusImTakt || h15.fokusImTakt.stempel !== 6 || h15.fokusImTakt.blobs !== 0 || h15.fokusImTakt.neben < 5 || h15.fokusImTaktFlag !== 'frei') f.push('(10c) Rueckkehr in einen laufenden ruhigen Takt: erwartet zweimal drei Stempel, die Neben-Tabellen und danach keine Sperre — ' + S(h15.fokusImTakt) + ' · ' + h15.fokusImTaktFlag);
    }
    if (!h15.ausnahme) {
      Object.keys(h15.nebenEinzeln || { fehlt: 1 }).forEach(function (t) {
        const o = (h15.nebenEinzeln || {})[t] || {};
        if (!(o.gestoert >= 5) || !(o.danach >= 5)) f.push('(13) ' + t + ' nicht lesbar: der naechste Takt muss die Neben-Tabellen wieder versuchen — gestoert ' + o.gestoert + ', danach ' + o.danach);
        if (!(o.heil >= 5) || o.ruhig !== RUHIG) f.push('(13) ' + t + ' wieder lesbar: erwartet einen vollen Durchgang, danach Ruhe — heil ' + o.heil + ', danach „' + o.ruhig + '“');
      });
      if (Object.keys(h15.nebenEinzeln || {}).length !== 5) f.push('(13) es wurden nicht alle fuenf Neben-Abrufe einzeln gestoert');
      if (!h15.uhr || h15.uhr.blobs !== 3 || h15.uhr.neben < 3) f.push('(14) Server mit eigener Uhr: der eigene Push galt als eigener, obwohl es nicht nachweisbar ist — ' + S(h15.uhr));
      if (h15.uhrDa !== 'zz9,eigen,offen,uhr' || !istRuhig(h15.nachUhr)) f.push('(14) Server mit eigener Uhr: Stand „' + h15.uhrDa + '“, danach ' + (h15.nachUhr && h15.nachUhr.liste));
      if (!h15.hand || h15.hand.neben < 5 || h15.handFlag !== 'frei') f.push('(15) „Jetzt abgleichen“ waehrend eines ruhigen Takts fuhr keinen eigenen vollen Durchgang (' + S(h15.hand) + ', Sperre ' + h15.handFlag + ')');
    }
    melde('H15 · Ruhiger Abgleich: der Takt holt drei Stempel, die Glocke und die Einstellungen und laedt einen Blob nur, wenn sich einer geaendert hat — und alles, was am vollen Durchgang hing, gilt weiter (fremde Aenderung je Blob, Loeschmarke, Lesefehler an Stempel und Blob, eigener Push, ungesendeter Stand, laengere Zeit, zurueck im Vordergrund, jeder Neben-Abruf einzeln gestoert, Server mit eigener Uhr, „Jetzt abgleichen“, ohne Empfang)',
      f.length === 0,
      f.length === 0 ? 'erster Abgleich ' + h15.erst.alle + ' Anfragen · Takt ohne Aenderung ' + h15.ruhig.alle + ' · fremde Aenderung ' + h15.fremd.alle + ' · eigener Push ' + h15.eigen.alle + ' · nach 16 min ' + h15.alt.alle + ' · Vordergrund ' + h15.sicht.alle
        : f.join(' · '));
    const v = [];
    if (h15.ausnahme) v.push('Ausnahme: ' + h15.ausnahme);
    else {
      if (!(h15.vollFuell > 100000)) v.push('der Speicher liess sich nicht fuellen (' + h15.vollFuell + ') — der Fall misst nichts');
      if (h15.vollDa !== 'nicht angekommen') v.push('trotz vollem Speicher kam der Stand an — der Fall stellt die Lage nicht her');
      if (!h15.voll || h15.voll.blobs !== 3) v.push('bei vollem Speicher wurden die Blobs nicht gelesen: ' + S(h15.voll));
      if (!h15.nachVoll || h15.nachVoll.blobs !== 3) v.push('nach dem Aufraeumen stellt der Takt nur Stempel-Anfragen — der Stand des anderen Geraets kommt nicht mehr: ' + S(h15.nachVoll));
      if (!/p_vonB/.test(h15.nachVollDa || '')) v.push('nach dem Aufraeumen fehlt die Pflanze des anderen Geraets: „' + h15.nachVollDa + '“');
    }
    melde('H15d · Voller Geraetespeicher waehrend eines fremden Standes: es gilt kein Stempel — nach dem Aufraeumen holt der naechste Takt den Stand nach (der Speicher ist dabei WIRKLICH voll)',
      v.length === 0,
      v.length === 0 ? 'Speicher gefuellt (' + h15.vollFuell + ' Zeichen) · Stand kam nicht an · naechster Takt liest die Blobs wieder · ' + h15.nachVollDa : v.join(' · '));
    const z = [];
    if (h15.ausnahme) z.push('Ausnahme: ' + h15.ausnahme);
    else {
      [['a', h15.sitzA, 'alte Antwort VOR dem neuen Abgleich'], ['b', h15.sitzB, 'alte Antwort MITTEN im neuen Abgleich']].forEach(function (x) {
        const o = x[1] || {};
        if (!o.hing) z.push('(' + x[0] + ') der alte Lauf hing nicht — der Fall stellt die Lage nicht her');
        if (x[0] === 'b' && !o.neuHing) z.push('(b) der neue Lauf hing nicht an seiner Blob-Lesung');
        if (o.logoutFehler) z.push('(' + x[0] + ') gsOnLogout warf: ' + o.logoutFehler);
        if (o.blobs !== 3) z.push('(' + x[0] + ') ' + x[2] + ': der neue Abgleich las die Blobs ' + o.blobs + '-mal statt 3-mal');
        if (!/g_h15/.test(o.lokal || '')) z.push('(' + x[0] + ') ' + x[2] + ': die Gaerten stehen nicht wieder da („' + o.lokal + '“)');
        if (!o.cloudGleich) z.push('(' + x[0] + ') ' + x[2] + ': die Garten-Zeile der Cloud wurde ueberschrieben');
      });
    }
    if (!h15.ausnahme) {
      const c = h15.sitzC || {}, dd = h15.sitzD || {}, ee = h15.sitzE || {}, ff = h15.sitzF || {};
      if (ee.memoWeg !== true) z.push('(e) nach dem Abmelden steht der gemerkte Schluessel-Abruf des vorigen Kontos noch (das naechste Konto bekaeme fuenf Minuten lang keinen KI-Modus)');
      if (!(ee.neuSchluessel >= 1)) z.push('(e) die Neuanmeldung fragte den KI-Modus nicht selbst ab (' + ee.neuSchluessel + ' Anfragen an fn_get_global_api_key)');
      if (!ff.hing) z.push('(f) der alte Lauf hing nicht an seiner Pflanzen-Lesung — der Fall misst nichts');
      if (ff.neuFertig !== true || ff.neuBlobs !== 3) z.push('(f) nach einem erzwungenen Abmelden (sbClearSession ohne gsOnLogout) teilte die Neuanmeldung den alten, haengenden Lauf: fertig ' + ff.neuFertig + ', Blob-Lesungen ' + ff.neuBlobs);
      if (!ee.hing) z.push('(e) der alte Lauf hing nicht an seiner Ernte-Lesung — der Fall misst nichts');
      if (/ernte-alt/.test(ee.ernte || '')) z.push('(e) der alte Lauf schrieb nach dem Abmelden die Ernte des vorigen Kontos auf das geraeumte Geraet („' + ee.ernte + '“)');
      if (!c.hing) z.push('(c) der alte Lauf hing nicht an seiner Pflanzen-Lesung');
      if (!c.neuFertig) z.push('(c) der neue Abgleich nach der Wiederanmeldung wartete auf den alten, haengenden Lauf (nach 8 s nicht zurueck)');
      if (c.gelesenGarten || c.stempelGarten) z.push('(c) der ALTE Lauf hat den Garten als gelesen gesetzt (gelesen ' + c.gelesenGarten + ', Stempel ' + c.stempelGarten + '), obwohl der neue ihn nicht lesen konnte');
      if (c.hoch !== 0 || !c.zeileGleich) z.push('(c) die Garten-Zeile der Cloud wurde geschrieben (' + c.hoch + ' Schreibanfragen, unveraendert: ' + c.zeileGleich + ')');
      if (!dd.hing) z.push('(d) der alte Takt hing nicht an seinem Stempel');
      if (!(dd.gaertenVor > 0)) z.push('(d) vor dem Abmelden gab es keinen Garten — der Fall misst nichts');
      if (dd.gaertenDanach !== '' || dd.vorgemerkt !== 'nein') z.push('(d) nach dem Abmelden hat der alte Takt gezeichnet: Gaerten „' + dd.gaertenDanach + '“, vorgemerkt ' + dd.vorgemerkt);
    }
    melde('H15e · Dasselbe Konto meldet sich ab und wieder an, waehrend ein Abgleich noch wartet: der neue Abgleich liest selbst, und der alte zeichnet nicht, setzt nichts auf „gelesen“ und schiebt nichts hoch — auch nicht der alte TAKT nach dem Abmelden',
      z.length === 0,
      z.length === 0 ? 'sechs Lagen: 3 Blob-Lesungen nach der Anmeldung · Gaerten wieder da · Cloud unveraendert · kein „gelesen“ vom alten Lauf · kein „Mein Garten“ und keine Ernte nach dem Abmelden' : z.join(' · '));
    {
      // H15g — statisch. Der ruhige Abgleich vergleicht NUR updated_at der drei Zeilen. Ein Schreiber, der den Stempel
      // nicht selbst mitschickt, waere fuer jedes andere Geraet unsichtbar (ob live ein Trigger ihn setzt, ist nicht
      // gemessen — die App verlaesst sich nicht darauf). Gesucht wird jeder sbFetch mit festem Pfad auf eine der drei
      // Tabellen und schreibender Methode, dazu der eine Rumpf von _pushBlob (beide Wege senden denselben).
      const re = /sbFetch\(\s*'\/rest\/v1\/(user_plants|user_gardens|user_app_state)[^']*'\s*,\s*\{/g;
      const ohne = [], schreiber = [];
      let mm;
      while ((mm = re.exec(QUELLE))) {
        const stueck = QUELLE.slice(mm.index, mm.index + 900);
        const ende = stueck.indexOf('});');
        const s1 = ende > 0 ? stueck.slice(0, ende + 3) : stueck;
        if (!/method\s*:\s*'(POST|PATCH|PUT)'/.test(s1)) continue;
        const zl = QUELLE.slice(0, mm.index).split('\n').length;
        schreiber.push(mm[1] + ':' + zl);
        if (!/updated_at\s*:/.test(s1)) ohne.push(mm[1] + ' Zeile ' + zl);
      }
      const pb = QUELLE.indexOf('async function _pushBlob(table, data, sync)');
      const pbRumpf = pb > 0 ? QUELLE.slice(pb, pb + 400) : '';
      const pbOk = /var body = JSON\.stringify\(\{user_id: uid, data: data, updated_at: pushTs\}\);/.test(pbRumpf);
      const pbEinRumpf = pb > 0 && (QUELLE.slice(pb, pb + 6000).match(/JSON\.stringify\(\{user_id: uid, data: data/g) || []).length === 1;
      const gz = [];
      if (schreiber.length < 4) gz.push('nur ' + schreiber.length + ' Schreiber von Hand gefunden (erwartet mindestens 4) — die Suche misst nichts mehr');
      if (ohne.length) gz.push('ohne updated_at im Rumpf: ' + ohne.join(', '));
      if (!pbOk) gz.push('_pushBlob baut seinen Rumpf nicht mehr mit updated_at: pushTs');
      if (!pbEinRumpf) gz.push('_pushBlob hat mehr als einen Rumpf — jeder muss updated_at tragen');
      melde('H15g · Jeder Schreiber der drei Blob-Zeilen schickt updated_at selbst mit — der ruhige Abgleich vergleicht nur diesen Stempel, ohne ihn saehe das andere Geraet die Aenderung nie',
        gz.length === 0,
        gz.length === 0 ? schreiber.length + ' Schreiber von Hand (' + schreiber.join(', ') + ') + _pushBlob mit einem Rumpf fuer beide Wege' : gz.join(' · '));
    }
    const k = [];
    if (h15.ausnahme) k.push('Ausnahme: ' + h15.ausnahme);
    else {
      const o = h15.keine || {};
      if (o.stempelPflanzen !== 'keine' || o.cloudPflanzen !== 'keine') k.push('die Lage steht nicht: gemerkt „' + o.stempelPflanzen + '“, Cloud-Zeile ' + o.cloudPflanzen + ' — der Fall misst nichts');
      if (!o.ruhig || o.ruhig.blobs !== 0 || o.ruhig.stempel !== 3) k.push('ein Konto ohne Pflanzen-Zeile wird nie ruhig: ' + S(o.ruhig));
      if (!o.erste || o.erste.blobs !== 3) k.push('die ERSTE Zeile vom anderen Geraet galt als „gleich“: ' + S(o.erste));
      if (!/p_erste/.test(o.ersteDa || '')) k.push('die erste Pflanze vom anderen Geraet fehlt („' + o.ersteDa + '“)');
    }
    melde('H15f · Ein Konto ohne Zeile: „keine Zeile“ ist ein gemerkter Stand — der Takt ist ruhig, und die erste Zeile vom anderen Geraet wird gelesen',
      k.length === 0,
      k.length === 0 ? 'gemerkt „keine“ · Takt ohne Blob · erste Zeile kommt an (' + h15.keine.ersteDa + ')' : k.join(' · '));
    const sp = [];
    if (h15.ausnahme) sp.push('Ausnahme: ' + h15.ausnahme);
    else {
      const t = (h15.sprache && h15.sprache.takte) || [];
      if (t.length !== 3) sp.push('die drei Takte liefen nicht (' + t.length + ')');
      t.forEach(function (m, i) {
        if (!(m.prefs >= 1)) sp.push('Takt ' + (i + 1) + ': die Einstellungen wurden nicht geholt — der Fall misst nichts (' + S(m) + ')');
        if (m.stempel !== 3 || m.blobs !== 0 || m.hoch !== 0 || m.prefsSave !== 0 || m.liste !== RUHIG) sp.push('Takt ' + (i + 1) + ' ist nicht ruhig (erwartet 3 Stempel, 0 Blobs, 0 Schreibvorgaenge, 0 × fn_user_prefs_save): ' + S(m));
      });
    }
    {
      const z = [];
      const zt = h15.zeit || {};
      if (h15.ausnahme) z.push('Ausnahme: ' + h15.ausnahme);
      else {
        const t = zt.takt || {}, r = zt.rueckkehr || {};
        if (!(t.min >= 14 && t.min <= 18)) z.push('(23) Takt alle 2 min: der Blob ohne neuen Stempel kam nach ' + (t.min == null ? 'nie (' + t.schritte + ' Takte)' : t.min.toFixed(1) + ' min') + ' an — erwartet 14–18 min');
        if (t.merkerBewegt) z.push('(23) ' + t.merkerBewegt + ' ruhige Takte verschoben das „zuletzt vollstaendig gelesen“, ohne die Blobs zu lesen');
        if (!(r.min >= 14 && r.min <= 17.5)) z.push('(23) Rueckkehr alle 70 s: der Blob kam nach ' + (r.min == null ? 'nie (' + r.schritte + ' Rueckkehren)' : r.min.toFixed(1) + ' min') + ' an — erwartet 14–17,5 min');
        if (!(r.rueckkehrNeben >= 8)) z.push('(23) Aufbau: nur ' + r.rueckkehrNeben + ' Rueckkehren holten vorher die Neben-Tabellen (erwartet mindestens 8) — der Fall misst nichts');
        if (r.merkerBewegt) z.push('(23) ' + r.merkerBewegt + ' Rueckkehren mit gleichem Stempel verschoben das „zuletzt vollstaendig gelesen“, ohne die Blobs zu lesen');
        if (!h15.uhrBlob || h15.uhrBlob.blobs !== 3) z.push('(24) das „zuletzt vollstaendig gelesen“ liegt in der Zukunft (Uhr zurueckgestellt): der Takt las die Blobs nicht — ' + S(h15.uhrBlob));
        const mb = h15.memoB || {};
        if (!(mb.schluesselB >= 1)) z.push('(25) nach sbClearSession und Anmeldung eines ANDEREN Kontos fragte B den KI-Modus nicht selbst (' + mb.schluesselB + ' Anfragen an fn_get_global_api_key) — B erbte den gemerkten Abruf von A' + (mb.fehler ? ' · ' + mb.fehler : ''));
        const za = h15.zweiAufrufer || {};
        if (!za.hing) z.push('(26) Aufbau: der ruhige Takt hing nicht — der Fall misst nichts');
        if (za.blobs !== 3) z.push('(26/PR-3) zwei Aufrufer ohne Anlass auf einen ruhigen Takt: ' + za.blobs + ' Blob-Lesungen (erwartet 3 — EIN eigener Lauf)');
        const vb = h15.verborgen || {};
        if (!vb.hing) z.push('(27) Aufbau: der Takt hing nicht — der Fall misst nichts');
        if (vb.stempel !== 0 || vb.neben !== 0 || vb.blobs !== 0) z.push('(27/PR-6) die App wurde verborgen, waehrend die Rueckkehr auf den Takt wartete — sie fuhr trotzdem: ' + S(vb));
        if (vb.sicht !== 'visible') z.push('(27) die Sichtbarkeit wurde nicht zurueckgestellt (' + vb.sicht + ')');
        if (!(h15.glockeNeu >= 1)) z.push('(28/P2-5) dasselbe Konto meldete sich binnen 8 s ab und wieder an — die Glocke wurde nicht geholt (' + h15.glockeNeu + ')');
      }
      melde('H15j · Die Zeit laeuft wirklich: ein Blob ohne neuen Stempel kommt nach einer Viertelstunde (Takt und Rueckkehr), eine zurueckgestellte Uhr sperrt nicht, ein anderes Konto erbt keinen Schluessel-Abruf, zwei Aufrufer teilen einen Lauf, eine verborgene App fragt nicht nach, und eine Neuanmeldung holt die Glocke',
        z.length === 0,
        z.length === 0 ? 'Takt ' + zt.takt.min.toFixed(1) + ' min · Rueckkehr ' + zt.rueckkehr.min.toFixed(1) + ' min (' + zt.rueckkehr.rueckkehrNeben + ' Rueckkehren mit Neben-Tabellen davor) · Uhr zurueck liest · B fragt selbst · 3 Blob-Lesungen · verborgen 0 · Glocke ' + h15.glockeNeu : z.join(' · '));
    }
    {
      const ad = [];
      const o = h15.admin || {};
      if (h15.ausnahme) ad.push('Ausnahme: ' + h15.ausnahme);
      else {
        if (o.vorher !== '1') ad.push('die Lage steht nicht: nach dem gesunden vollen Durchgang ist gs_is_admin „' + o.vorher + '“ statt 1 — der Fall misst nichts');
        if (!o.fehlerTakt || !(o.fehlerTakt.neben >= 5)) ad.push('der Durchgang mit der gescheiterten Admin-Frage war nicht voll: ' + S(o.fehlerTakt));
        if (o.beiFehler !== '1') ad.push('eine gescheiterte Admin-Frage (503) nahm die Admin-Marke weg: gs_is_admin „' + o.beiFehler + '“ — der Rueckfall auf die Profilzeile kennt admin_emails nicht');
        if (o.vollGestempelt) ad.push('der Durchgang mit gescheiterter Admin-Frage galt als vollstaendig (_gsVollPullTs neu gesetzt) — die folgenden Takte waeren ruhig');
        if (!o.danachTakt || !(o.danachTakt.neben >= 5)) ad.push('der Takt nach der gescheiterten Admin-Frage fragte nicht wieder: ' + S(o.danachTakt));
        if (o.danach !== '1' || !o.danachGestempelt) ad.push('nach der gesunden Antwort: gs_is_admin „' + o.danach + '“, voll gestempelt ' + o.danachGestempelt);
      }
      melde('H15i · Die Admin-Frage scheitert einmal (503) bei einem Konto, das nur ueber admin_emails Admin ist: die Marke bleibt, der Durchgang gilt nicht als vollstaendig, und der naechste Takt fragt wieder',
        ad.length === 0,
        ad.length === 0 ? 'Marke 1 → bei 503 weiter 1 → naechster Takt voll und 1' : ad.join(' · '));
    }
    {
      const e = h15.ernte || {}, z = [];
      if (h15.ausnahme) z.push('Ausnahme: ' + h15.ausnahme);
      if (!e.taktFragte || !e.taktDa) z.push('(a) Aufbau: der Takt nach der fremden Aenderung holte die Ernte nicht (gefragt ' + e.taktFragte + ', im Log ' + e.taktDa + ') — der Fall misst nichts');
      if (e.taktEcho !== 0) z.push('(a) eine Ernte AUS der Cloud ging nach dem Takt wieder hinaus: ' + e.taktEcho + ' Schreibvorgaenge auf garden_harvests (erwartet 0)');
      if (!e.loginDa) z.push('(b) Aufbau: der Abgleich der Anmeldung spielte die Ernte nicht ein — der Fall misst nichts');
      if (e.loginEcho !== 0) z.push('(b) eine Ernte aus dem Abgleich der Anmeldung ging wieder hinaus: ' + e.loginEcho + ' Schreibvorgaenge (erwartet 0)');
      if (!e.pullDa) z.push('(c) Aufbau: gsGardenSync.pullAll spielte die Ernte nicht ein — der Fall misst nichts');
      if (e.pullName !== 'Zucchini') z.push('(c) eine Ernte aus gsGardenSync.pullAll traegt ihren Namen nicht im Feld `pflanze`, das das Ernte-Log liest: „' + e.pullName + '“ (erwartet Zucchini)');
      if (e.pullNotiz !== 'vom anderen Geraet') z.push('(c) eine Ernte aus gsGardenSync.pullAll verliert ihre Notiz: „' + e.pullNotiz + '“');
      if (e.pullEcho !== 0) z.push('(c) eine Ernte aus gsGardenSync.pullAll ging wieder hinaus: ' + e.pullEcho + ' Schreibvorgaenge (erwartet 0)');
      if (e.handFehler || !e.formular) z.push('(d) Aufbau: das Ernte-Formular liess sich nicht fuellen (' + (e.handFehler || 'Felder fehlen') + ') — der Fall misst nichts');
      if (e.handLokal !== 'Bohne') z.push('(d) Aufbau: gsErnteAdd legte die Ernte nicht ins Log („' + e.handLokal + '“) — der Fall misst nichts');
      if (e.handZahl !== 1) z.push('(d) eine von Hand gespeicherte Ernte loeste ' + e.handZahl + ' Schreibvorgaenge auf garden_harvests aus (erwartet genau 1 — EIN Schreiber)');
      if (e.handName !== 'Bohne') z.push('(d) eine von Hand gespeicherte Ernte ging als „' + e.handName + '“ hinaus (erwartet Bohne)');
      if (e.handEinheit !== 'stk') z.push('(d) die Einheit ging als „' + e.handEinheit + '“ hinaus (erwartet stk — „Stück“ verletzt den CHECK der Tabelle)');
      if (e.handWartet !== 0) z.push('(d) nach dem Speichern wartet noch ein Ernte-Vorgang in der Warteschlange: ' + e.handWartet);
      if (e.dublWartet !== 0) z.push('(e) die Zeile stand schon in der Cloud: der Vorgang des Hauptwegs bleibt in der Warteschlange haengen (' + e.dublWartet + ' wartend, ' + e.dublZahl + ' Versuche, Prefer „' + e.dublPrefer + '“) — ein nacktes INSERT scheitert an der Dublette, bei jedem Versuch');
      if (e.dublName !== 'Erbse' || e.dublZiel !== 'eaten') z.push('(e) der Hauptweg schrieb nicht die ganze Zeile ueber die vorhandene: Name „' + e.dublName + '“, Ziel „' + e.dublZiel + '“ (erwartet Erbse / eaten)');
      if (e.dublSchluessel !== 'id' && e.dublSchluessel !== '(keiner)') z.push('(e) der Upsert nennt einen anderen Konfliktschluessel als den Primaerschluessel: „' + e.dublSchluessel + '“');
      if (e.altEcho !== 0) z.push('(f) ein alter Vorgang des abgeschalteten zweiten Wegs ging noch hinaus: ' + e.altEcho + ' Schreibvorgaenge (er traegt „?“ als Namen)');
      if (e.altWartet !== 0) z.push('(f) der alte Vorgang liegt weiter in gs_garden_sync_queue (' + e.altWartet + ')');
      if (e.fragName !== 'Kürbis') z.push('(g) die Cloud nennt die Ernte „?“, das Geraet kannte ihren Namen — nach dem Abgleich heisst sie „' + e.fragName + '“ (erwartet Kürbis)');
      if (e.fragFremd !== '?') z.push('(g) eine Zeile, deren Namen das Geraet nicht kennt, heisst nach dem Abgleich „' + e.fragFremd + '“ (erwartet „?“ — kein erfundener Name)');
      if (e.leerName !== 'Mangold') z.push('(g) die Cloud nennt die Ernte mit einem leeren Namen, das Geraet kannte ihn — nach dem Abgleich heisst sie „' + e.leerName + '“ (erwartet Mangold)');
      if (e.rennUnterwegs !== 1) z.push('(h) Aufbau: beim Einreihen der zweiten Ernte war die erste nicht unterwegs (' + e.rennUnterwegs + ' Schreibvorgaenge, erwartet 1) — der Fall misst nichts');
      if (e.rennA !== 1) z.push('(h) die erste Ernte ging ' + e.rennA + '-mal hinaus (erwartet 1)');
      if (e.rennB !== 1) z.push('(h) eine Ernte, die WAEHREND des laufenden Uploads eingereiht wurde, ging ' + e.rennB + '-mal hinaus (erwartet 1) — der Lauf schrieb den Stand der Warteschlange vom Beginn zurueck');
      if (e.rennDel !== 1) z.push('(h) ein Loeschen, das WAEHREND des laufenden Uploads eingereiht wurde, ging ' + e.rennDel + '-mal hinaus (erwartet 1)');
      if (e.rennWartet !== 0) z.push('(h) nach dem Wettlauf wartet noch etwas in der Warteschlange: ' + e.rennWartet);
      melde('H15l · EIN Schreiber auf garden_harvests: was aus der Cloud kam, geht nicht zurueck (Takt, Anmeldung, pullAll); eine von Hand gespeicherte Ernte geht genau einmal hinaus, mit Namen und Einheit; eine Zeile, die schon dort steht, laesst den Hauptweg nicht haengen; ein alter Vorgang des zweiten Wegs wird verworfen; ein „?“ oder ein leerer Name der Cloud ersetzt keinen bekannten Namen; ein Vorgang, der waehrend eines laufenden Uploads eingereiht wird, geht nicht verloren',
        z.length === 0,
        z.length === 0 ? 'Echo nach Takt ' + e.taktEcho + ' · Anmeldung ' + e.loginEcho + ' · pullAll ' + e.pullEcho + ' · von Hand ' + e.handZahl + '× als „' + e.handName + '“ / ' + e.handEinheit + ' · Dublette: ' + e.dublWartet + ' wartend · alter Vorgang ' + e.altEcho + ' · „?“ → „' + e.fragName + '“ · leer → „' + e.leerName + '“ · Wettlauf: A ' + e.rennA + '×, B ' + e.rennB + '×, Loeschen ' + e.rennDel + '×, Schluessel ' + e.dublSchluessel
          : z.join(' · '));
    }
    {
      const fb = [];
      const o = h15.fuenfb || {};
      if (h15.ausnahme) fb.push('Ausnahme: ' + h15.ausnahme);
      else {
        if (!/Pro/.test(o.planVorher || '')) fb.push('(a) Aufbau: die Plan-Karte zeigt vor dem Takt „' + o.planVorher + '“ statt Pro — der Fall misst nichts');
        if (o.planNachVoll !== o.planVorher || o.planNachRuhig !== o.planVorher) fb.push('(a) ein Abgleich mit gleicher Sprache setzte die Plan-Karte zurueck: „' + o.planVorher + '“ → voll „' + o.planNachVoll + '“, ruhig „' + o.planNachRuhig + '“');
        if (o.wechselErst !== 1) fb.push('(b) eine andere Sprache aus den Einstellungen: ' + o.wechselErst + ' setLang im ersten Takt (erwartet 1)');
        if (o.langNach !== o.ander) fb.push('(b) nach dem Takt ist die Sprache „' + o.langNach + '“ statt „' + o.ander + '“');
        if (o.wechselZweit !== 0) fb.push('(b) der Takt danach stellte die Sprache noch einmal ein (' + o.wechselZweit + ' setLang)');
        if (!o.admJaTakt || !(o.admJaTakt.neben >= 5)) fb.push('(c) Aufbau: der Durchgang war nicht voll: ' + S(o.admJaTakt));
        if (o.admJa !== '1') fb.push('(c) Profilzeile is_admin:true, Admin-Frage 503: gs_is_admin „' + o.admJa + '“ statt 1');
        if (!o.dauer1 || !(o.dauer1.neben >= 5) || !o.dauer2 || !(o.dauer2.neben >= 5)) fb.push('(c) zwei Takte mit Dauerfehler der Admin-Frage waren nicht beide voll: ' + S(o.dauer1) + ' / ' + S(o.dauer2));
        if (o.dauerGestempelt) fb.push('(c) ein Takt mit gescheiterter Admin-Frage galt als vollstaendig (_gsVollPullTs neu gesetzt)');
        if (o.dauerMarke !== '1') fb.push('(c) zwei Takte Dauerfehler nahmen die Admin-Marke weg: „' + o.dauerMarke + '“');
        if (!o.ernteNein || !(o.ernteNein.neben >= 5)) fb.push('(d) Aufbau: der Durchgang war nicht voll: ' + S(o.ernteNein));
        if (o.ernteGestempelt) fb.push('(d) der Geraetespeicher lehnte die Ernte ab — der Durchgang galt trotzdem als vollstaendig (_gsVollPullTs gesetzt)');
        if (!o.ernteDanach || !(o.ernteDanach.neben >= 5)) fb.push('(d) der Takt nach dem abgelehnten Schreiben fragte die Ernte nicht wieder: ' + S(o.ernteDanach));
        if (!o.ernteDa) fb.push('(d) nach dem Takt mit freiem Speicher ist die Ernte nicht da');
        if (!o.tbNein || !(o.tbNein.neben >= 5)) fb.push('(d) Aufbau Tagebuch: der Durchgang war nicht voll: ' + S(o.tbNein));
        const dn = (o.dauerNein || []).map(x => x.neben >= 5 ? 'voll' : istRuhig(x) ? 'ruhig' : S(x)).join(' ');
        if (dn !== 'voll voll ruhig ruhig') fb.push('(d) dauerhaft voller Speicher, vier Takte: „' + dn + '“ (erwartet voll voll ruhig ruhig — EIN Nachlesen, dann Ruhe)');
        if (o.tbGestempelt) fb.push('(d) der Geraetespeicher lehnte das Tagebuch ab — der Durchgang galt trotzdem als vollstaendig');
        if (!o.tbDanach || !(o.tbDanach.neben >= 5)) fb.push('(d) der Takt nach dem abgelehnten Tagebuch fragte nicht wieder: ' + S(o.tbDanach));
      }
      melde('H15k · Scheibe 5b: die Plan-Karte ueberlebt den Abgleich, eine andere Sprache wechselt genau einmal, die Admin-Marke haelt Profilzeile und Dauerfehler aus, und eine abgelehnte Ernte oder ein abgelehntes Tagebuch gilt nicht als eingespielt',
        fb.length === 0,
        fb.length === 0 ? 'Plan „' + o.planVorher + '“ bleibt · setLang 1 → 0 (' + o.langNach + ') · Admin 1 bei 503 und zwei Dauerfehler-Takten, beide voll · Ernte und Tagebuch abgelehnt → nicht gestempelt → naechster Takt voll, Ernte da · dauerhaft voll: ' + (o.dauerNein || []).map(x => x.alle).join('/') + ' Anfragen je Takt, Blobs ' + (o.dauerNein || []).map(x => x.blobs).join('/') : fb.join(' · '));
    }
    melde('H15h · Ein Konto mit Einstellungs-Zeile und gespeicherter Sprache bleibt ruhig — das Holen der Einstellungen stellt dieselbe Sprache nicht neu ein (kein ungesendeter Zustand, kein fn_user_prefs_save, kein eigener Push, der den naechsten Takt alle Blobs lesen laesst)',
      sp.length === 0,
      sp.length === 0 ? '3 Takte mit Einstellungs-Zeile: je ' + h15.sprache.takte[0].alle + ' Anfragen, 3 Stempel, 0 Blobs, 0 Schreibvorgaenge' : sp.join(' · '));
    const g = [];
    if (h15.ausnahme) g.push('Ausnahme: ' + h15.ausnahme);
    else {
      if (h15.doppelFlag !== 'frei') g.push('nach zwei ueberlappenden Abgleichen bleibt die Pull-Sperre gesetzt');
      const kz = (h15.k || {}).zaehlt || {}, kk = h15.k || {};
      if (!kz.hing || !(kz.tiefe >= 1)) g.push('(20j) der Takt hing nicht bzw. hielt keine Sperre (Tiefe ' + kz.tiefe + ') — der Fall misst nichts');
      if (kz.nachEinemEnde !== true) g.push('(20j) die Sperre zaehlt nicht: nach dem Ende EINES von zwei Haltern war sie frei, waehrend der Takt noch lief');
      if (kz.amEnde !== 'frei') g.push('(20j) nach dem Ende aller Halter steht die Sperre noch');
      if (!kk.f5 || kk.f5.tiefe !== 0 || kk.f5.sperre || kk.f5.lauf) g.push('(20d) eine Ausnahme zwischen Sperre und Abgleich in gsSyncPullNow liess die Sperre stehen: ' + S(kk.f5));
      if (!kk.f5Danach || kk.f5Danach.alle === 0) g.push('(20d) der Takt danach stellt keine Anfrage mehr: ' + S(kk.f5Danach));
      if (!kk.f5b || kk.f5b.tiefe !== 0 || kk.f5b.sperre) g.push('(20d) eine Ausnahme im Kontowechsel-Block des Abgleichs liess die Sperre stehen: ' + S(kk.f5b));
      if (!h15.doppel || h15.doppel.blobs !== 3) g.push('zwei ueberlappende Abgleiche lasen die Blobs ' + (h15.doppel && h15.doppel.blobs) + '-mal statt 3-mal (ein Lauf wird geteilt)');
      if (!h15.nachDoppel || h15.nachDoppel.alle === 0) g.push('der Takt danach stellt keine Anfrage mehr (die Sperre haengt)');
      if (h15.gemischtFlag !== 'frei') g.push('Takt und direkter Abgleich zugleich: die Pull-Sperre bleibt gesetzt');
      if (h15.gemischtErg !== 'voll' || !h15.gemischt || h15.gemischt.neben < 5) g.push('ein voller Abgleich traf auf einen laufenden ruhigen Takt und fuhr danach keinen eigenen (Ergebnis „' + h15.gemischtErg + '“, ' + S(h15.gemischt) + ')');
      if (!h15.nachGemischt || h15.nachGemischt.alle === 0) g.push('nach Takt + direktem Abgleich stellt der naechste Takt keine Anfrage mehr');
    }
    melde('H15b · Zwei Abgleiche, die sich ueberlappen (Start und Rueckkehr in den Vordergrund, Takt und „Jetzt abgleichen“), teilen EINEN Lauf — und danach haengt keine Sperre: der naechste Takt fragt wieder',
      g.length === 0,
      g.length === 0 ? 'Sperre frei · Blobs einmal gelesen (' + h15.doppel.blobs + ') · Takt danach ' + h15.nachDoppel.alle + ' Anfragen' : g.join(' · '));
    const r = [];
    if (h15.ausnahme) r.push('Ausnahme: ' + h15.ausnahme);
    else {
      if (h15.rolleFehler !== 'expert') r.push('ein Lesefehler machte aus „expert“ „' + h15.rolleFehler + '“');
      if (h15.rolleAntwort !== 'staff') r.push('eine Antwort mit Rolle „staff“ ergab „' + h15.rolleAntwort + '“');
      if (h15.rolleLeer !== 'user') r.push('eine Antwort ohne Zeile ergab „' + h15.rolleLeer + '“ statt „user“');
      if (!h15.rolleP1Hing) r.push('(12b) die Admin-Frage hing nicht — der Fall misst nichts');
      if (!h15.rolleP1 || h15.rolleP1.marke !== '0' || h15.rolleP1.variable !== false) r.push('(12b) nach Abmelden von A und Anmelden von B steht die Admin-Marke von A in der Sitzung von B: ' + S(h15.rolleP1));
      if (!h15.rolleP2 || h15.rolleP2.marke !== '0' || h15.rolleP2.sagt !== false) r.push('(12c) der Server sagt „kein Admin“, die App haelt das Konto weiter fuer einen Admin (Profilzeile nicht lesbar, Spiegel „admin“): ' + S(h15.rolleP2));
      if (!h15.rolleP2Ja || h15.rolleP2Ja.marke !== '1' || h15.rolleP2Ja.rolle !== 'admin') r.push('(12c) Gegenrichtung: der Server sagt Ja, die Rolle im Spiegel blieb nicht „admin“: ' + S(h15.rolleP2Ja));
      if (!h15.rolleP3Nein || h15.rolleP3Nein.marke !== '1' || h15.rolleP3Nein.sagt !== true) r.push('(12d) Admin-Frage 503, Profilzeile lesbar „nein“: die Marke fiel: ' + S(h15.rolleP3Nein) + ' — ein Konto nur ueber admin_emails hat genau dieses Profil (R2-P-4)');
      if (!h15.rolleP3Leer || h15.rolleP3Leer.marke !== '1') r.push('(12d) Admin-Frage 503, keine Profilzeile: die Marke fiel: ' + S(h15.rolleP3Leer));
      if (!h15.rolleP3Ja || h15.rolleP3Ja.marke !== '1') r.push('(12d) Admin-Frage 503, Profilzeile sagt is_admin true: die Marke ging nicht an: ' + S(h15.rolleP3Ja));
      if (!h15.rolleP3NeinAus || h15.rolleP3NeinAus.marke !== '0' || h15.rolleP3NeinAus.sagt !== false) r.push('(12d) Gegenrichtung: ohne Marke und ohne Ja entstand eine: ' + S(h15.rolleP3NeinAus));
      if (h15.rolleAdminGefragt !== 1) r.push('bei einem Lesefehler der Profilzeile wurde der Admin-Spiegel ' + h15.rolleAdminGefragt + '-mal gefragt (erwartet 1)');
    }
    melde('H15c · Die Rolle im Spiegel: ein Lesefehler (kein Empfang) aendert sie nicht — nur eine Antwort des Servers',
      r.length === 0,
      r.length === 0 ? 'Fehler → „expert“ bleibt · Antwort → „staff“ · keine Zeile → „user“ · keine Admin-Marke fuer das naechste Konto · ein Server-Nein gewinnt · Admin-Frage 503: Profil-nein nimmt die Marke nicht, Profil-ja setzt sie' : r.join(' · '));
  }

  // ── SPEICHER-V2 Scheibe 3 · die Fakten fuer den Fall „Register“ (gelesen, solange die Seite lebt) ──
  const regFakten = await page.evaluate((proben) => {
    const raus = { fehler: null };
    try {
      raus.register = JSON.parse(JSON.stringify(GS_SPEICHER));
      raus.vormerken = JSON.parse(JSON.stringify(GS_SPEICHER_NUR_VORMERKEN));
      raus.userKeys = GS_USER_KEYS.slice(); raus.keep = GS_KEEP_ON_LOGOUT.slice();
      raus.stempel = GS_STEMPEL_LISTEN.slice(); raus.marken = GS_GELOESCHT_LISTEN.slice();
      raus.stateKeys = window._gsStateKeys ? JSON.parse(JSON.stringify(window._gsStateKeys)) : null;
      raus.ueber = {};
      Object.keys(GS_SPEICHER).forEach(k => { const f = GS_SPEICHER[k].ueber; if (f) raus.ueber[f] = (typeof window[f] === 'function') || (() => { try { return typeof eval(f) === 'function'; } catch (_) { return false; } })(); });
      // Der Backup-Rueckweg, WIRKLICH gefahren: Probewerte in den Speicher, den state-Blob mit dem ECHTEN Bauer
      // bauen, die Schluessel entfernen, _gsApplyStateBlob — was steht danach wieder da?
      const heute = (typeof _gsDayKey === 'function') ? _gsDayKey() : new Date().toISOString().slice(0, 10);
      const state = Object.keys(GS_SPEICHER).filter(k => GS_SPEICHER[k].blob === 'state' && GS_SPEICHER[k].hinweg !== false);
      const vorher = {}; state.forEach(k => { vorher[k] = localStorage.getItem(k); });
      const pull0 = window._gsSyncPullInProgress; window._gsSyncPullInProgress = true;   // nichts als „geaendert“ vormerken
      try {
        state.forEach(k => { const v = proben[k]; if (v == null) return; localStorage.setItem(k, v === '__HEUTE__' ? heute : (v === '__NUR_DA__' ? 'x' : v)); });
        const blob = JSON.parse(JSON.stringify(window._gsBuildStateBlob()));
        state.forEach(k => localStorage.removeItem(k));
        _gsApplyStateBlob(blob);
        raus.zurueck = {}; state.forEach(k => { raus.zurueck[k] = localStorage.getItem(k) != null; });
        raus.ohneProbe = state.filter(k => proben[k] == null);
      } finally {
        state.forEach(k => { if (vorher[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, vorher[k]); });
        window._gsSyncPullInProgress = pull0;
      }
    } catch (e) { raus.fehler = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    return raus;
  }, PROBEN);

  await b.close();

  // ── Bericht ────────────────────────────────────────────────────────────
  // ── SPEICHER-V2 Scheibe 1 · die Gegenrichtung: kein Rueckweg ohne Hinweg ──
  // BLOB_KEYS liest die Schluessel aus den drei Blob-BAUERN (Hinweg) — ein Schluessel, der nur im
  // RUECKWEG (stateMap) steht, fiel deshalb nie auf: gs_geraete und gs_geraete_regeln kommen seit v32.48
  // aus der Cloud zurueck, wurden aber nie hochgeladen, und zwei Dokumente behaupteten, sie reisten.
  // Gelesen wird die stateMap aus dem Quelltext; was bewusst (noch) nicht reist, steht mit Grund hier.
  {
    const OHNE_HINWEG = {
      gs_geraete: 'reist noch nicht: als ganze Liste im state-Blob wuerde ein Geraet die Geraete des anderen ersetzen (jedes legt z. B. sein eigenes Wetter-Geraet an) — braucht die Regel je Eintrag aus SPEICHER-V2 Scheibe 4',
      gs_geraete_regeln: 'wie gs_geraete — Regeln gehoeren zu Geraeten und reisen mit ihnen',
    };
    const i0 = QUELLE.indexOf('var stateMap = {');
    const i1 = i0 < 0 ? -1 : QUELLE.indexOf('// Wichtig: temporär den setItem-Patch umgehen', i0);
    const stueck = (i0 >= 0 && i1 > i0) ? QUELLE.slice(i0, i1) : '';
    // Gelesen wird OHNE Zeilenanker: die stateMap schreibt mehrere Schluessel in eine Zeile ('ps_favs': …,
    // 'ps_votes': …) — mit Anker am Zeilenanfang sah der Fall nur den ersten je Zeile (26 von 32, Gegenpruefung).
    const ohneKommentar = (x) => x.split('\n').filter(z => !/^\s*\/\//.test(z)).join('\n');
    const lies = (x) => { x = ohneKommentar(x); return Array.from(new Set(
      [...x.matchAll(/'((?:gs|ps)_[A-Za-z0-9_]+)'\s*:/g)].map(m => m[1])
        .concat([...x.matchAll(/stateMap\['([A-Za-z0-9_]+)'\]\s*=/g)].map(m => m[1])))); };
    const pruefe = (keys) => { const o = keys.filter(k => BLOB_KEYS.indexOf(k) < 0); return { ohne: o, unerklaert: o.filter(k => !Object.prototype.hasOwnProperty.call(OHNE_HINWEG, k)) }; };
    const rueck = lies(stueck);
    const { ohne, unerklaert } = pruefe(rueck);
    const ueberholt = Object.keys(OHNE_HINWEG).filter(k => ohne.indexOf(k) < 0);
    // Gegenprobe DURCH den Parser: ein erfundener Schluessel, mitten in eine bestehende Zeile der stateMap
    // gesetzt, MUSS als „kommt zurueck, wird nie hochgeladen" auffallen.
    const mitErfundenem = stueck.replace("'ps_favs': sd.favs,", "'ps_favs': sd.favs, 'gs_erfunden_nur_rueckweg': sd.x,");
    const probe = mitErfundenem !== stueck && pruefe(lies(mitErfundenem)).unerklaert.join() === 'gs_erfunden_nur_rueckweg';
    const ok = rueck.length >= 30 && unerklaert.length === 0 && ueberholt.length === 0 && probe;
    melde('Kein Rueckweg ohne Hinweg: jeder Schluessel, den der Abgleich aus dem state-Blob zurueckschreibt, wird auch hochgeladen — oder steht mit Grund als „reist noch nicht" da',
      ok,
      ok ? rueck.length + ' Schluessel im Rueckweg · ' + ohne.length + ' ohne Hinweg, beide mit Grund (' + ohne.join(', ') + ')'
        : rueck.length < 30 ? 'die stateMap wurde im Quelltext nicht (ganz) gefunden (' + rueck.length + ' Schluessel, erwartet mindestens 30) — der Fall misst nichts'
          : unerklaert.length ? 'kommt zurueck, wird aber nie hochgeladen: ' + unerklaert.join(', ')
            : ueberholt.length ? 'als „reist noch nicht" gefuehrt, hat aber inzwischen einen Hinweg — Eintrag streichen: ' + ueberholt.join(', ')
              : 'die Gegenprobe (erfundener Schluessel) fiel nicht auf');
  }

  // ── SPEICHER-V2 Scheibe 3 · das Register (GS_SPEICHER) gegen ALLES, was von Hand danebensteht ──
  // Gemessen am 24.11.2026: wer einen reisenden Schluessel anlegt, muss ihn an neun Stellen von Hand eintragen,
  // und vier Mal wurde eine vergessen (gs_reminder_prefs, gs_dq_training, gs_kal_filter, die Geraete). Das
  // Register traegt je Schluessel EINEN Eintrag; dieser Fall haelt ihn gegen Hinweg (die drei Blob-Bauer),
  // Rueckweg (der Abgleich bzw. ein benannter Uebernehmer), Backup (Snapshot-Bauer und -Rueckweg, der
  // state-Teil wirklich gefahren), die zwei Abmelde-Listen, die Stempel- und Marken-Listen und die Deckel —
  // in beide Richtungen. Die Regeln sind EINE reine Funktion; die Gegenproben fahren sie mit verbogenen Fakten.
  {
    const ohneKommentar = (x) => x.split('\n').filter(z => !/^\s*\/\//.test(z)).join('\n');
    const rumpf = (kopf) => { const i = QUELLE.indexOf(kopf); if (i < 0) return ''; let t = 0; for (let k = QUELLE.indexOf('{', i); k < QUELLE.length; k++) { if (QUELLE[k] === '{') t++; else if (QUELLE[k] === '}') { t--; if (!t) return QUELLE.slice(i, k + 1); } } return ''; };
    // Hinweg: Schluessel → {blob, feld}, aus dem Quelltext der drei Bauer gelesen
    const hinweg = {};
    [['plants', 'function _buildPlantsBlob(){'], ['garden', 'function _buildGardenBlob(){'], ['state', 'function _buildStateBlob(){']].forEach(([blob, kopf]) => {
      const t = ohneKommentar(rumpf(kopf));
      for (const m of t.matchAll(/(data|ui|gartenPrefs)\.([a-z_0-9]+)\s*=[^;]*?(?:localStorage\.getItem|gsStore\.get)\(\s*'([^']+)'/g)) {
        hinweg[m[3]] = { blob, feld: (m[1] === 'data' ? '' : (m[1] === 'ui' ? 'ui.' : 'garten_prefs.')) + m[2] };
      }
      // zweistufig gebaut: var _cs = JSON.parse(localStorage.getItem('gs_confirmed_species') …); data.confirmed_species = …
      for (const m of t.matchAll(/var\s+(\w+)\s*=[^;]*?(?:localStorage\.getItem|gsStore\.get)\(\s*'([^']+)'/g)) {
        const f = new RegExp('data\\.([a-z_0-9]+)\\s*=[^;]*\\b' + m[1] + '\\b').exec(t);
        if (f && !hinweg[m[2]]) hinweg[m[2]] = { blob, feld: f[1] };
      }
    });
    const pull = ohneKommentar(rumpf('async function gsSyncUserDataOnLogin('));
    const snapBau = ohneKommentar(rumpf('function gsSnapshotBuildState(){'));
    const snapRueck = ohneKommentar(rumpf('async function gsSnapshotRestore('));
    const snapState = ohneKommentar(rumpf('function _gsApplyStateBlob(b){'));
    const deckel = {};
    for (const m of ohneKommentar(QUELLE).matchAll(/gsCapWithArchive\(\s*'([^']+)'\s*,[^,]+,\s*(\d+)/g)) (deckel[m[1]] = deckel[m[1]] || new Set()).add(+m[2]);
    const F = Object.assign({}, regFakten, { hinweg, pull, snapBau, snapRueck, snapState, deckel });

    const REGELN = ['eintrag_stempel', 'eintrag_marke', 'ganz', 'drei_wege', 'vereinigung', 'vereinigung_uebernahme', 'verbund'];
    // Gegenpruefung (24.11.2026): „der Abgleich schreibt ihn zurueck“ war mit einer blossen NENNUNG erfuellt —
    // ps_favs steht dort auch als safeGetItem('ps_favs'), gs_gardens als Lese-Waechter. Verlangt wird eine
    // SCHREIB-Form: ein Eintrag der stateMap, _gsListeEinspielen, setItem / gsStore.set, oder das Paar der Merge-Schleife.
    const schreibt = (t, k) => new RegExp("'" + k + "'\\s*:").test(t) || t.indexOf("stateMap['" + k + "'] =") >= 0
      || t.indexOf("_gsListeEinspielen('" + k + "'") >= 0
      || new RegExp("(?:setItem|gsStore\\.set|gsStore\\.setJSON)\\(\\s*'" + k + "'").test(t)
      || new RegExp("\\[\\s*'[a-z_]+'\\s*,\\s*'" + k + "'").test(t);
    const pruefe = (F) => {
      const f = [], R = F.register || {}, K = Object.keys(R);
      const menge = (a) => a.slice().sort().join(',');
      K.forEach(k => {
        const e = R[k];
        if (['plants', 'garden', 'state'].indexOf(e.blob) < 0) f.push(k + ': unbekannter Blob „' + e.blob + '“');
        if (REGELN.indexOf(e.regel) < 0) f.push(k + ': unbekannte Regel „' + e.regel + '“');
        // 1 · Hinweg
        const h = F.hinweg[k];
        if (e.hinweg === false) { if (h) f.push(k + ': als „reist noch nicht hin“ gefuehrt, wird aber hochgeladen — `hinweg:false` streichen'); if (!e.grund) f.push(k + ': `hinweg:false` ohne Grund'); }
        else if (!h) f.push(k + ': steht im Register, aber kein Blob-Bauer liest ihn — er wird nie hochgeladen');
        else if (h.blob !== e.blob || h.feld !== e.feld) f.push(k + ': Register sagt ' + e.blob + '.' + e.feld + ', der Bauer schreibt ' + h.blob + '.' + h.feld);
        // 2 · Rueckweg
        if (e.ueber) {
          if (!F.ueber[e.ueber]) f.push(k + ': der Uebernehmer ' + e.ueber + ' ist keine Funktion');
          if (F.pull.indexOf(e.ueber + '(') < 0) f.push(k + ': der Abgleich ruft den Uebernehmer ' + e.ueber + ' nicht');
          if (e.blob === 'state' && F.snapState.indexOf(e.ueber + '(') < 0) f.push(k + ': der Backup-Rueckweg ruft den Uebernehmer ' + e.ueber + ' nicht');
        } else if (!schreibt(F.pull, k)) f.push(k + ': der Abgleich schreibt ihn nie zurueck (kein Rueckweg)');
        if (e.regel === 'verbund' && !e.ueber) f.push(k + ': Regel „verbund“ ohne Uebernehmer');
        // 3 · Backup
        if (e.hinweg !== false) {
          if (e.blob !== 'state') {
            if (F.snapBau.indexOf("'" + k + "'") < 0) f.push(k + ': fehlt im Backup (gsSnapshotBuildState)');
            if (F.snapRueck.indexOf("_gsRestoreKey('" + k + "'") < 0) f.push(k + ': das Backup bringt ihn nicht zurueck (gsSnapshotRestore)');
          } else if (!e.ueber && F.zurueck && F.zurueck[k] !== true && (F.ohneProbe || []).indexOf(k) < 0) f.push(k + ': der Backup-Rueckweg (_gsApplyStateBlob) schreibt ihn nicht zurueck');
        } else if (F.snapBau.indexOf("'" + k + "'") >= 0 && F.snapRueck.indexOf("_gsRestoreKey('" + k + "'") < 0) {
          // Gegenpruefung: wer im Abgleich (noch) nicht hochgeht, kann trotzdem im Backup liegen — dann muss es ihn auch zurueckbringen
          f.push(k + ': das Backup nimmt ihn mit (gsSnapshotBuildState) und bringt ihn nie zurueck');
        }
        // 4 · Abmelden
        const geht = F.userKeys.indexOf(k) >= 0, bleibt = F.keep.indexOf(k) >= 0;
        if (e.abmelden === 'geht') { if (!geht) f.push(k + ': „geht“ beim Abmelden, steht aber nicht in GS_USER_KEYS'); if (bleibt) f.push(k + ': „geht“, steht aber auch in GS_KEEP_ON_LOGOUT'); }
        else if (e.abmelden === 'bleibt') { if (!bleibt) f.push(k + ': „bleibt“ beim Abmelden, steht aber nicht in GS_KEEP_ON_LOGOUT'); if (geht) f.push(k + ': „bleibt“, steht aber auch in GS_USER_KEYS'); if (!e.grund) f.push(k + ': reist UND bleibt beim Abmelden — ohne Grund'); }
        else f.push(k + ': abmelden ist weder „geht“ noch „bleibt“');
        // 6 · Deckel
        const d = F.deckel[k];
        if (e.deckel != null) { if (!d || !d.has(e.deckel) || d.size !== 1) f.push(k + ': Deckel ' + e.deckel + ' im Register, im Quelltext ' + (d ? [...d].join('/') : 'keiner')); }
        else if (d) f.push(k + ': im Quelltext auf ' + [...d].join('/') + ' gedeckelt, im Register steht kein Deckel');
      });
      // 1b · die Gegenrichtung: was ein Bauer hochlaedt, steht im Register
      Object.keys(F.hinweg).forEach(k => { if (!R[k]) f.push(k + ': wird hochgeladen (' + F.hinweg[k].blob + '.' + F.hinweg[k].feld + '), steht aber nicht im Register'); });
      // 5 · Stempel- und Marken-Listen sind dieselben Schluessel wie die Regeln
      const st = K.filter(k => R[k].regel === 'eintrag_stempel'), mk = K.filter(k => R[k].regel === 'eintrag_stempel' || R[k].regel === 'eintrag_marke');
      if (menge(st) !== menge(F.stempel)) f.push('Regel „eintrag_stempel“ (' + menge(st) + ') ≠ GS_STEMPEL_LISTEN (' + menge(F.stempel) + ')');
      if (menge(mk) !== menge(F.marken)) f.push('Regeln mit Loeschmarke (' + menge(mk) + ') ≠ GS_GELOESCHT_LISTEN (' + menge(F.marken) + ')');
      // 7 · Schluessel → Bereich kommt aus dem Register
      if (!F.stateKeys) f.push('die Zuordnung Schluessel → Bereich (window._gsStateKeys) gibt es nicht — der Auto-Track ist nicht aufgebaut');
      else {
        K.forEach(k => { if (F.stateKeys[k] !== R[k].blob) f.push(k + ': Bereich ' + F.stateKeys[k] + ' statt ' + R[k].blob); });
        Object.keys(F.stateKeys).forEach(k => { if (!R[k] && !(F.vormerken || {})[k]) f.push(k + ': hat einen Bereich, steht aber weder im Register noch in GS_SPEICHER_NUR_VORMERKEN'); });
      }
      return f;
    };

    const funde = regFakten.fehler ? ['Ausnahme beim Lesen des Registers: ' + regFakten.fehler] : pruefe(F);
    // Gegenproben mit verbogenen Fakten: jede MUSS genau ihre Klage ausloesen.
    const kopie = () => JSON.parse(JSON.stringify(regFakten));
    const mit = (aendern, quelle) => { const g = kopie(); aendern(g); return pruefe(Object.assign({}, g, { hinweg, pull, snapBau, snapRueck, snapState, deckel }, quelle || {})); };
    const proben = regFakten.fehler ? [] : [
      ['erfundener Schluessel im Register', mit(g => { g.register.gs_erfunden = { blob: 'state', feld: 'erfunden', regel: 'ganz', abmelden: 'geht' }; }), /gs_erfunden: steht im Register, aber kein Blob-Bauer/],
      ['Eintrag fehlt im Register', mit(g => { delete g.register.gs_kal_filter; }), /gs_kal_filter: wird hochgeladen .* nicht im Register/],
      ['falsches Feld', mit(g => { g.register.ps_favs.feld = 'favoriten'; }), /ps_favs: Register sagt state\.favoriten/],
      ['Abmelden vertauscht', mit(g => { g.register.gs_doctor_history.abmelden = 'bleibt'; }), /gs_doctor_history: „bleibt“ beim Abmelden, steht aber nicht in GS_KEEP_ON_LOGOUT/],
      ['Regel ohne Stempel-Liste', mit(g => { g.register.gs_gartentagebuch.regel = 'eintrag_stempel'; }), /≠ GS_STEMPEL_LISTEN/],
      ['Deckel verstellt', mit(g => { g.register.gs_garden_plans.deckel = 50; }), /gs_garden_plans: Deckel 50 im Register, im Quelltext 30/],
      ['Backup-Rueckweg vergisst einen Schluessel', mit(g => { g.zurueck.gs_kal_filter = false; }), /gs_kal_filter: der Backup-Rueckweg/],
      ['Bereich weicht ab', mit(g => { g.stateKeys.ps_myplants = 'state'; }), /ps_myplants: Bereich state statt plants/],
      // …und zwei, die den QUELLTEXT verbiegen: der Schluessel bleibt genannt (als Lesestelle), nur das Schreiben fehlt
      ['Rueckweg nur noch gelesen', mit(() => {}, { pull: pull.replace("'ps_favs': sd.favs,", '') }), /ps_favs: der Abgleich schreibt ihn nie zurueck/],
      ['Backup nimmt mit, bringt nicht zurueck', mit(() => {}, { snapRueck: snapRueck.replace("_gsRestoreKey('gs_geraete',", "_gsNix('gs_geraete',") }), /gs_geraete: das Backup nimmt ihn mit/],
    ];
    const stumm = proben.filter(p => !p[1].some(z => p[2].test(z))).map(p => p[0]);
    const n = Object.keys(regFakten.register || {}).length;
    const ok = funde.length === 0 && stumm.length === 0 && n >= 51 && Object.keys(hinweg).length >= 49;
    melde('Register: jeder reisende Schluessel steht genau einmal in GS_SPEICHER — und Hinweg, Rueckweg, Backup, Abmelde-Listen, Stempel- und Marken-Listen, Deckel und Bereich sagen dasselbe (zehn Gegenproben)',
      ok,
      ok ? n + ' Schluessel im Register · ' + Object.keys(hinweg).length + ' im Hinweg gelesen · Backup-Rueckweg wirklich gefahren · ' + proben.length + ' Gegenproben, jede mit ihrer Klage'
        : funde.length ? funde.length + ' Abweichung(en): ' + funde.slice(0, 8).join(' · ')
          : stumm.length ? 'Gegenprobe blieb stumm: ' + stumm.join(', ')
            : 'zu wenig gelesen (' + n + ' im Register, ' + Object.keys(hinweg).length + ' im Hinweg) — der Fall misst nichts');
  }

  const dreiTabellen = r.tabellen.length === 3;
  melde('Alle drei Blobs gehen überhaupt hinaus', dreiTabellen,
    dreiTabellen ? r.tabellen.join(' · ')
      : 'nur ' + (r.tabellen.join(', ') || 'gar nichts') + ' — dann prüft der Rest nichts');

  const rund = dreiTabellen && r.fehlt.length === 0 && r.anders.length === 0;
  melde('Jedes Feld der drei Blobs kommt nach dem Pull zurück', rund,
    rund ? r.keys + ' Schlüssel, alle unverändert zurück'
      : (r.fehlt.length ? 'kommt NICHT zurück: ' + r.fehlt.join(', ') : '')
        + (r.anders.length ? (r.fehlt.length ? ' · ' : '') + 'verändert zurück: ' + r.anders.join(', ') : ''));

  const gOk = !!(r.gegen && r.gegen.weg);
  melde('Gegenprobe: ein Feld, das der Rückweg nicht kennt, wird gemeldet', gOk,
    gOk ? 'Feld umbenannt → gs_recipe_favs kam nicht zurück, wie es muss'
      : 'das umbenannte Feld kam trotzdem zurück — dann misst Frage 2 nicht, was sie behauptet'
        + (r.gegen && r.gegen.fehler ? ' (' + r.gegen.fehler + ')' : ''));

  const sL = r.schutz.liste === '["lokal1","lokal2"]';
  const sO = r.schutz.objekt === '{"lokal":1}';
  const sV = r.schutz.nachVoll && r.schutz.nachVoll.indexOf('cloud1') >= 0;
  const sOk = sL && sO && sV;
  melde('Ein leerer Cloud-Wert löscht keine gefüllte lokale Liste — und kein Objekt', sOk,
    sOk ? 'leere Liste und leeres Objekt abgewehrt; gefüllte Cloud überschreibt trotzdem'
      : (!sL ? 'die leere Cloud-LISTE hat den lokalen Stand gelöscht (' + r.schutz.liste + ') ' : '')
        + (!sO ? 'das leere Cloud-OBJEKT hat den lokalen Stand gelöscht (' + r.schutz.objekt + ') ' : '')
        + (!sV ? 'eine GEFÜLLTE Cloud überschreibt nicht (' + r.schutz.nachVoll + ') — dann prüft der Fall nur, dass der Pull nichts tut' : ''));

  const dOk = !/plants|garden|state/.test(r.dirtyNachPull);
  melde('Ein Pull markiert nichts als ungesendet', dOk,
    dOk ? 'gs_sync_dirty nach dem Pull leer'
      : 'gs_sync_dirty = ' + r.dirtyNachPull + ' — der nächste Flush schiebt die gerade geholten Daten wieder hoch');

  const fOk = /plants/.test(r.dirtyNachFehler) && /garden/.test(r.dirtyNachFehler) && /state/.test(r.dirtyNachFehler);
  melde('Sagt der Server NEIN, bleibt der Stand als ungesendet markiert', fOk,
    fOk ? 'nach drei abgelehnten Pushes: ' + r.dirtyNachFehler
      : 'gs_sync_dirty = ' + (r.dirtyNachFehler || '(leer)') + ' — ein abgelehnter Push gilt als erledigt, der Stand ist weg');

  const ohneProbe = BLOB_KEYS.filter(k => !(k in PROBEN));
  melde('Jeder Schlüssel der drei Blob-Bauer hat hier einen Probewert', ohneProbe.length === 0,
    ohneProbe.length === 0 ? BLOB_KEYS.length + ' Schlüssel aus dem Quelltext, alle geprüft'
      : 'ungeprüft, weil kein Probewert eingetragen: ' + ohneProbe.join(', '));

  console.log('  ---');
  console.log('  Fragen geprueft: ' + gefragt + ' · davon rot: ' + kaputt);
  console.log('  JS-Fehler waehrend der Pruefung: ' + (fehler.length ? fehler.slice(0, 3).join(' | ') : 'keine'));
  process.exitCode = (kaputt || fehler.length) ? 1 : 0;
})();
