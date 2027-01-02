#!/usr/bin/env node
// robust_check.js — vier kleine Versprechen, die niemand geprueft hatte.
//
//   node scripts/robust_check.js
//
// Anlass: docs/PROFESSIONALITAET-AUDIT-2026-09-06.md §B1, B3, B5, B6 —
// vier Stellen, die klein aussehen und jede fuer sich ein Nutzer-Erlebnis
// sind: ein Panel, das immer „Konnte nicht laden" sagt (B1); eine Meldung,
// die immer 3,5 s bleibt, egal was der Aufrufer wollte (B5); ein Escape,
// das den ganzen Fensterstapel wegwischt (B6); ein Service Worker, der sich
// selbst aktiviert und danach um Erlaubnis fragt (B3). Jeder Fall stellt den
// Zustand HER und misst — mit gestelltem Netz (B1), mit echter Uhr (B5), mit
// zwei wirklich geoeffneten Fenstern (B6) und am Quelltext des Workers (B3).
//
// Grenze: B3 ist eine Quelltext-Frage (kein zweiter Worker in dieser Umgebung);
// dass der erste Install weiter funktioniert, misst offline_check.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');

// v33.72: Zahl der Freemail-Adressen im CODE eines Textes (ganze Kommentarzeilen und
// Kommentare am Zeilenende heraus — dort steht die Adresse des GreenScan-Kontos als
// Notiz). Eine private Adresse gehoert nicht in eine Datei, die der Web-Root ausliefert,
// und die Pruefung nennt keine: sie zaehlt.
function robustFreemail(text) {
  const code = String(text).replace(/^[ \t]*\/\/.*$/gm, '').replace(/[ \t]\/\/[ \t].*$/gm, '');
  return (code.match(/[A-Za-z0-9._%+-]+@(?:gmail|googlemail|hotmail|outlook|live|yahoo|gmx|bluewin|icloud|proton(?:mail)?)\.[A-Za-z]{2,}/g) || []).length;
}

let __seite = null;
let __browser = null;   // v33.72: fuer Faelle, die eine EIGENE Sitzung brauchen (Zweite Sitzung)
const __anfragen = [];
const FAELLE = [
  {
    name: 'B1 · sbFetch ohne zweites Argument stuerzt nicht mehr ab — Verkaeufer-Status und Wetterwarnungen kommen an',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const echtFetch = window._gsFetch, echtCfg = window.sbGetConfig, echtLogin = window.sbIsLoggedIn;
        const iso = new Date().toISOString(); const rufe = [];
        window.sbGetConfig = () => true; window.sbIsLoggedIn = () => true;
        window._gsFetch = async (url) => { rufe.push(String(url)); return { ok: true, status: 200, json: async () =>
          /v_my_marketplace_seller/.test(url) ? [{ stripe_account_id: 'acct_1', charges_enabled: true, payouts_enabled: true }]
          : /weather_alerts/.test(url) ? [{ id: 'w1', title: 'Sturmwarnung Test', body: 'Boeen bis 90 km/h', severity: 'warn', created_at: iso, dismissed: false, alert_type: 'storm' }]
          : [] }; };
        try {
          const roh = await sbFetch('/rest/v1/x');
          const status = await gsMarketplaceLoadStatus();
          await gsOpenWeatherAlerts(); await new Promise(res => setTimeout(res, 400));
          const panel = document.getElementById('gs-wx-panel');
          const txt = panel ? panel.textContent : '';
          try { gsCloseWeatherAlerts(); } catch (_) {}
          return { roh: roh && !roh.error && Array.isArray(roh.data), status: status && status.stripe_account_id, sturm: /Sturmwarnung Test/.test(txt), fehl: /nicht laden/.test(txt), rufe: rufe.length };
        } finally { window._gsFetch = echtFetch; window.sbGetConfig = echtCfg; window.sbIsLoggedIn = echtLogin; }
      });
      if (!r.roh) return { ok: false, warum: 'sbFetch(path) ohne opts liefert keine Daten (wirft vermutlich vor dem try)' };
      if (r.status !== 'acct_1') return { ok: false, warum: 'Verkaeufer-Status: ' + JSON.stringify(r.status) };
      if (!r.sturm || r.fehl) return { ok: false, warum: 'Wetterwarnungen: sturm=' + r.sturm + ' fehl=' + r.fehl };
      return { ok: true, info: 'sbFetch(path) → data · Verkaeufer acct_1 · Panel zeigt „Sturmwarnung Test" · ' + r.rufe + ' Netzaufrufe' };
    },
  },
  {
    name: 'B5 · gsToast(msg, type, dauer): 600 ms sind nach 1,4 s weg, die Vorgabe (3,5 s) steht noch, die Objekt-Form behaelt ihre Dauer',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const w = (ms) => new Promise(res => setTimeout(res, ms));
        const zeig = () => !!(window._gsToastEl && _gsToastEl.classList.contains('show'));
        try { if (window._gsToastTimer) clearTimeout(_gsToastTimer); if (window._gsToastEl) _gsToastEl.classList.remove('show'); window._gsToastActive = false; window._gsToastQueue.length = 0; } catch (_) {}
        gsToast('Kurz sichtbar', 'info', 600); await w(200); const k1 = zeig(); await w(1200); const k2 = zeig();
        await w(600);
        gsToast('Vorgabe sichtbar', 'info'); await w(200); const v1 = zeig(); await w(1200); const v2 = zeig();
        try { clearTimeout(_gsToastTimer); _gsToastEl.classList.remove('show'); window._gsToastActive = false; } catch (_) {}
        await w(400);
        gsToast({ title: 'Objekt', body: 'kurz', duration: 500 }); await w(200); const o1 = zeig(); await w(1000); const o2 = zeig();
        try { clearTimeout(_gsToastTimer); _gsToastEl.classList.remove('show'); window._gsToastActive = false; } catch (_) {}
        return { k1, k2, v1, v2, o1, o2 };
      });
      if (!r.k1 || r.k2) return { ok: false, warum: '600 ms: nach 0,2 s ' + r.k1 + ', nach 1,4 s ' + r.k2 + ' (erwartet true, false — die Dauer wird verworfen)' };
      if (!r.v1 || !r.v2) return { ok: false, warum: 'Vorgabe: nach 0,2 s ' + r.v1 + ', nach 1,4 s ' + r.v2 + ' (erwartet true, true)' };
      if (!r.o1 || r.o2) return { ok: false, warum: 'Objekt-Form 500 ms: ' + r.o1 + '/' + r.o2 };
      return { ok: true, info: '600 ms → nach 1,4 s weg · Vorgabe → nach 1,4 s noch da · Objekt 500 ms → weg' };
    },
  },
  {
    name: 'B5b · Ein Warn-Toast SIEHT aus wie eine Warnung: gsToast(text, \'warn\') und \'warning\' geben dasselbe Symbol und dieselbe Flaeche',
    lauf: async () => {
      // v33.46. Gemessen an v33.45: von 380 Toast-Aufrufen geben 77 den Typ
      // `'warn'` — eine Schreibweise, die WEDER die Icon-Tabelle in
      // _gsToastShowNow kennt (success · error · warning · info) NOCH das CSS
      // (.gs-toast.warning ist orange, .gs-toast.warn gibt es nicht). Diese
      // Warnungen trugen damit das Rueckfall-Symbol 🌿 auf der neutralen
      // Flaeche — sie sahen aus wie eine gewoehnliche Meldung. Die Reparatur
      // normiert an der EINEN Stelle, durch die alle muessen; der Fall misst
      // das GERENDERTE Ergebnis, nicht die Tabelle (planer_check seit v31.90).
      const r = await __seite.evaluate(async () => {
        const w = (ms) => new Promise(res => setTimeout(res, ms));
        const frei = () => { try { if (window._gsToastTimer) clearTimeout(_gsToastTimer); if (window._gsToastEl) _gsToastEl.classList.remove('show'); window._gsToastActive = false; window._gsToastQueue.length = 0; window._gsToastCurKey = ''; } catch (_) {} };
        const zeig = async (typ) => {
          frei(); await w(120);
          // Text OHNE fuehrendes Emoji: sonst gewinnt die Emoji-Erkennung und
          // der Fall misst den Text statt den Typ.
          gsToast('Etwas ist schiefgelaufen', typ);
          await w(200);
          const el = window._gsToastEl;
          const ico = el ? el.querySelector('.gs-toast-ico') : null;
          const o = {
            ico: ico ? (ico.textContent || '').trim() : '',
            bg: el ? getComputedStyle(el).backgroundColor : '',
            klasse: el ? el.className : ''
          };
          frei();
          return o;
        };
        return { warn: await zeig('warn'), warning: await zeig('warning'), info: await zeig('info') };
      });
      if (!r.warning.ico || !r.warning.bg) return { ok: false, warum: 'nichts messbar (Aufbau) — warning: ' + JSON.stringify(r.warning) };
      if (r.warn.ico !== r.warning.ico)
        return { ok: false, warum: "Symbol: 'warn' zeigt " + JSON.stringify(r.warn.ico) + ", 'warning' zeigt " + JSON.stringify(r.warning.ico) };
      if (r.warn.bg !== r.warning.bg)
        return { ok: false, warum: "Flaeche: 'warn' ist " + r.warn.bg + ", 'warning' ist " + r.warning.bg + " (die Warnfarbe fehlt)" };
      // Gegenrichtung: ohne sie waere ein Toast, der ALLE Typen gleich
      // darstellt, ebenfalls gruen.
      if (r.info.bg === r.warning.bg || r.info.ico === r.warning.ico)
        return { ok: false, warum: 'info und warning sehen gleich aus (' + r.info.ico + ' / ' + r.info.bg + ') — der Fall unterscheidet nichts' };
      return { ok: true, info: "'warn' = 'warning' → " + r.warning.ico + ' auf ' + r.warning.bg + " · info bleibt " + r.info.ico + ' auf ' + r.info.bg };
    },
  },
  {
    name: 'B6 · Escape schliesst NUR das oberste Fenster: zwei offen → eins offen → keins, Body-Scroll wieder frei',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const w = (ms) => new Promise(res => setTimeout(res, ms));
        const A = 'modal-post-picker', B = 'modal-post-comments';
        const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        const offen = (id) => document.getElementById(id).classList.contains('open');
        // v33.43: den Zustand HERSTELLEN, nicht vorfinden. Seit gsZurueck die
        // oberste Schicht ueber ALLE Familien nimmt, wuerde ein Vollbild-Fenster
        // aus einem frueheren Fall (B1 laesst die Wetterwarnung offen) diesen
        // Escape schlucken — und der Fall haette einen Fehler gemeldet, der
        // keiner ist (dieselbe Falle wie v32.40).
        try {
          if (typeof gsDismissOrphanOverlays === 'function') gsDismissOrphanOverlays();
          (window.GS_VOLLBILD_OVERLAYS || []).forEach(function (v) {
            var e = document.getElementById(v.id); if (e) e.style.display = 'none';
          });
          document.querySelectorAll('.modal-overlay.open,.overlay-modal.open').forEach(function (m) {
            m.classList.remove('open'); m.style.display = 'none';
          });
        } catch (_) {}
        await w(60);
        openModal(A); await w(50); openModal(B); await w(50);
        const s0 = [offen(A), offen(B)];
        esc(); await w(300); const s1 = [offen(A), offen(B)];
        esc(); await w(300); const s2 = [offen(A), offen(B)];
        const scroll = document.body.style.overflow;
        try { closeModal(A); closeModal(B); } catch (_) {}
        return { s0, s1, s2, scroll };
      });
      if (r.s0.join() !== 'true,true') return { ok: false, warum: 'Aufbau: beide offen erwartet, ' + r.s0.join() };
      if (r.s1.join() !== 'true,false') return { ok: false, warum: 'nach 1× Escape: ' + r.s1.join() + ' (erwartet true,false — nur das oberste zu)' };
      if (r.s2.join() !== 'false,false') return { ok: false, warum: 'nach 2× Escape: ' + r.s2.join() };
      if (r.scroll !== '') return { ok: false, warum: 'Body-Scroll nicht frei: ' + JSON.stringify(r.scroll) };
      return { ok: true, info: 'true,true → true,false → false,false · overflow frei' };
    },
  },
  {
    name: 'A8 · CSP (_headers): kein unsafe-eval — und kein eval/new Function im App-Code; pdf.js aus dem eigenen Ursprung, kein cdnjs (v33.59); frame-ancestors none; ipapi.co nirgends mehr',
    lauf: async () => {
      const h = fs.readFileSync(path.join(__dirname, '..', '_headers'), 'utf8');
      const csp = (h.match(/Content-Security-Policy: (.*)/) || ['', ''])[1];
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      // ohne Kommentare und ohne die Release-Notizen (dort steht „ipapi.co" als Zitat dessen, was raus ist)
      const zeilen = idx.replace(/\/\*[\s\S]*?\*\//g, '').split('\n');
      const relStart = zeilen.findIndex(z => /^window\.GS_RELEASES = \[/.test(z)), relEnde = relStart >= 0 ? zeilen.findIndex((z, i) => i > relStart && /^\];/.test(z)) : -1;
      const code = zeilen.filter((z, i) => !/^\s*\/\//.test(z) && !(relStart >= 0 && i >= relStart && i <= relEnde)).join('\n');
      const evalTreffer = (code.match(/[^A-Za-z_.$]eval\s*\(|new Function\s*\(/g) || []).length;
      const falsch = [];
      if (/unsafe-eval/.test(csp)) falsch.push("'unsafe-eval' steht noch in der CSP");
      if (evalTreffer) falsch.push(evalTreffer + '× eval/new Function im App-Code — dann braucht die CSP unsafe-eval wieder');
      const worker = (csp.match(/worker-src ([^;]*)/) || ['', ''])[1];
      // v33.59: pdf.js liegt selbst gehostet (assets/pdfjs/<version>/) — kein cdnjs mehr in der
      // CSP (ganz cdnjs waere die naechste Luecke, sobald 'unsafe-inline' faellt: AngularJS & Co.
      // liegen dort), der Worker kommt aus 'self'.
      const pdfUrl = (idx.match(/window\._gsPdfjsUrl = '([^']+)'/) || [])[1] || '';
      if (!/^assets\/pdfjs\/\d+\.\d+\.\d+\//.test(pdfUrl)) falsch.push('_gsPdfjsUrl nicht selbst gehostet mit Version im Pfad: ' + pdfUrl);
      if (worker.split(/\s+/).indexOf("'self'") < 0) falsch.push("worker-src ohne 'self': " + worker);
      if (/cdnjs/.test(csp)) falsch.push('cdnjs steht noch in der CSP');
      if (!/object-src 'none'/.test(csp)) falsch.push("object-src nicht 'none'");
      if (!/frame-ancestors 'none'/.test(csp)) falsch.push('frame-ancestors nicht none');
      if (/ipapi\.co/.test(csp) || /ipapi\.co/.test(code)) falsch.push('ipapi.co noch da');
      if (!/X-Frame-Options: DENY/.test(h)) falsch.push('X-Frame-Options nicht DENY');
      if (falsch.length) return { ok: false, warum: falsch.join(' · ') };
      return { ok: true, info: "kein unsafe-eval · 0 eval/new Function · pdf.js selbst gehostet, kein cdnjs · object-src 'none' · frame-ancestors none · DENY · ipapi.co 0×" };
    },
  },
  {
    name: 'A9 · Fehlerbericht mit Konto-Bezug geht nur mit Zustimmung; Nutzungsmessung ist Opt-in (gs_consent ODER gs_prefs.privacy.analytics === true)',
    lauf: async () => __seite.evaluate(async () => {
      const echtFetch = window.sbFetch, echtLogin = window.sbIsLoggedIn, echtGet = gsStore.get;
      const rufe = [];
      window.sbFetch = async (path, opts) => { rufe.push(path); return { data: [], error: null }; };
      window.sbIsLoggedIn = () => true;
      gsStore.get = (k, d) => (k === 'gs_sb_uid' ? '00000000-0000-0000-0000-000000000001' : echtGet.call(gsStore, k, d));
      const w = (ms) => new Promise(r => setTimeout(r, ms));
      const fehler = (t) => { try { window.dispatchEvent(new ErrorEvent('error', { message: 'Pruefstand-Fehler ' + t, filename: 'x.js', lineno: 1, error: new Error('Pruefstand ' + t) })); } catch (_) {} };
      try {
        localStorage.removeItem('gs_consent'); localStorage.setItem('gs_prefs', JSON.stringify({ privacy: {} }));
        // v33.11: ein Ereignis muss im Vokabular (GS_EVENTS) stehen, sonst wird
        // es verworfen — auch mit Zustimmung. Der Fall nimmt deshalb ein
        // erklaertes Ereignis; „pruefstand_ohne" waere seither IMMER 0 gewesen
        // und haette die Zustimmungs-Frage gar nicht mehr gemessen.
        fehler('ohne'); gsTrackEvent('scan_done', { cat: 'pruefstand' }); await w(300);
        const ohne = { fehler: rufe.filter(p => /client_errors/.test(p)).length, mess: rufe.filter(p => /analytics_events/.test(p)).length, erlaubt: _gsAnalyticsErlaubt() };
        rufe.length = 0; localStorage.setItem('gs_consent', JSON.stringify({ analytics: true }));
        fehler('mit'); gsTrackEvent('scan_done', { cat: 'pruefstand' }); await w(300);
        const mit = { fehler: rufe.filter(p => /client_errors/.test(p)).length, mess: rufe.filter(p => /analytics_events/.test(p)).length, erlaubt: _gsAnalyticsErlaubt() };
        rufe.length = 0; localStorage.removeItem('gs_consent'); localStorage.setItem('gs_prefs', JSON.stringify({ privacy: { analytics: true } }));
        const prefsWeg = _gsAnalyticsErlaubt();
        localStorage.setItem('gs_prefs', JSON.stringify({ privacy: { analytics: false } }));
        const nein = _gsAnalyticsErlaubt();
        if (ohne.erlaubt || ohne.fehler || ohne.mess) return { ok: false, warum: 'ohne Zustimmung: ' + JSON.stringify(ohne) };
        if (!mit.erlaubt || mit.fehler !== 1 || mit.mess !== 1) return { ok: false, warum: 'mit Zustimmung: ' + JSON.stringify(mit) };
        if (!prefsWeg || nein) return { ok: false, warum: 'prefs.privacy.analytics: true→' + prefsWeg + ' false→' + nein };
        return { ok: true, info: 'ohne: 0 Fehlerbericht, 0 Messung · mit gs_consent: 1 + 1 · prefs.privacy.analytics true → erlaubt, false → nicht' };
      } finally { localStorage.removeItem('gs_consent'); localStorage.removeItem('gs_prefs'); window.sbFetch = echtFetch; window.sbIsLoggedIn = echtLogin; gsStore.get = echtGet; }
    }),
  },
  {
    name: 'B7 · der Toast ist eine Live-Region (role=status, aria-live=polite) — Screenreader lesen ihn vor',
    lauf: async () => __seite.evaluate(async () => {
      gsToast('Live-Region-Probe', 'info', 500);
      await new Promise(r => setTimeout(r, 200));
      const el = window._gsToastEl;
      const r = { role: el && el.getAttribute('role'), live: el && el.getAttribute('aria-live'), text: el && /Live-Region-Probe/.test(el.textContent) };
      try { clearTimeout(_gsToastTimer); el.classList.remove('show'); window._gsToastActive = false; } catch (_) {}
      if (r.role !== 'status' || r.live !== 'polite' || !r.text) return { ok: false, warum: JSON.stringify(r) };
      return { ok: true, info: 'role=status · aria-live=polite · Text steht drin' };
    }),
  },
  {
    name: 'C1/B9 · _gsNorm und gsIsAdmin genau einmal definiert; gsRequireOnline (0 Aufrufer) und die 4342er-Startschleife sind weg',
    lauf: async () => {
      // ohne Kommentarzeilen — die Erklaerung, warum etwas weg ist, nennt es beim Namen
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').split('\n').filter(z => !/^\s*\/\//.test(z)).join('\n');
      const norm = (idx.match(/^function _gsNorm\s*\(/gm) || []).length;
      const admin = (idx.match(/^function gsIsAdmin\s*\(/gm) || []).length;
      const req = (idx.match(/gsRequireOnline/g) || []).length;
      const dupes = (idx.match(/hasDupes/g) || []).length;
      const falsch = [];
      if (norm !== 1) falsch.push('_gsNorm ' + norm + '×');
      if (admin !== 1) falsch.push('gsIsAdmin ' + admin + '×');
      if (req) falsch.push('gsRequireOnline ' + req + '×');
      if (dupes) falsch.push('hasDupes ' + dupes + '×');
      if (falsch.length) return { ok: false, warum: falsch.join(' · ') };
      return { ok: true, info: '_gsNorm 1× · gsIsAdmin 1× · gsRequireOnline 0× · hasDupes 0×' };
    },
  },
  {
    name: 'C3 · sw.js ohne Changelog-Ballast: unter 60 KB, keine vXX.YY-Eintraege im Kopf, das Archiv existiert und traegt sie',
    lauf: async () => {
      const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
      const kb = Math.round(sw.length / 1024);
      const kopf = sw.slice(0, sw.indexOf('*/'));
      const eintraege = (kopf.match(/^\s+v\d+\.\d+ — /gm) || []).length;
      let archiv = 0; try { archiv = (fs.readFileSync(path.join(__dirname, '..', 'docs', '_archiv', 'SW-CHANGELOG.md'), 'utf8').match(/^- v\d+\.\d+ — /gm) || []).length; } catch (_) {}
      if (kb > 60) return { ok: false, warum: 'sw.js ist ' + kb + ' KB' };
      if (eintraege) return { ok: false, warum: eintraege + ' Changelog-Zeilen im Kopf' };
      if (archiv < 300) return { ok: false, warum: 'Archiv hat ' + archiv + ' Eintraege (erwartet > 300)' };
      return { ok: true, info: 'sw.js ' + kb + ' KB · 0 Eintraege im Kopf · Archiv ' + archiv + ' Eintraege' };
    },
  },
  {
    name: 'A10 (Server) · Geheimnisse konstantzeitig ueber EIN Modul: Rechnung geprueft, fuenf Cron-Empfaenger benutzen es und kein includes() mehr; feedback-triage nur is_admin + UUID; ai-proxy nur eigene Previews',
    lauf: async () => {
      const M = await import(path.join(__dirname, '..', 'supabase', 'functions', '_shared', 'auth_vergleich.mjs'));
      const f = [];
      if (M.constantTimeEquals('abc', 'abc') !== true) f.push('gleich → false');
      if (M.constantTimeEquals('abc', 'abd') !== false) f.push('ungleich → true');
      if (M.constantTimeEquals('abc', 'ab') !== false) f.push('Laenge → true');
      if (M.constantTimeEquals('', '') !== false) f.push('leer/leer → true (ein fehlender Key bestaetigt einen fehlenden Header)');
      if (M.constantTimeEquals(null, undefined) !== false) f.push('null/undefined → true');
      if (M.hatServiceRole('Bearer sk-1', 'sk-1') !== true) f.push('Bearer sk-1 → false');
      if (M.hatServiceRole('Bearer sk-1x', 'sk-1') !== false) f.push('Praefix-Treffer → true');
      if (M.hatServiceRole('Bearer other sk-1', 'sk-1') !== false) f.push('Teilstring → true (das war der includes-Fehler)');
      if (M.hatServiceRole('Bearer sk-1', '') !== false) f.push('ohne Key → true');
      const req = (h) => ({ headers: { get: (k) => h[k.toLowerCase()] || null } });
      if (M.cronOderService(req({ 'x-cron-secret': 'geheim' }), 'geheim', 'sk') !== true) f.push('Cron richtig → false');
      if (M.cronOderService(req({ 'x-cron-secret': 'falsch' }), 'geheim', 'sk') !== false) f.push('Cron falsch → true');
      if (M.cronOderService(req({ 'x-cron-secret': '' }), '', 'sk') !== false) f.push('Cron leer/leer → true');
      if (M.cronOderService(req({ 'authorization': 'Bearer sk' }), 'geheim', 'sk') !== true) f.push('Service-Role → false');
      const fn = ['daily-push-checker', 'engagement-push-checker', 'key-health-check', 'sensor-push', 'weather-alert-checker'];
      fn.forEach(n => { const t = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', n, 'index.ts'), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\/\/ v32\.72.*$/gm, '');
        if (!/auth_vergleich\.mjs/.test(t)) f.push(n + ' importiert das Modul nicht');
        if (/\.includes\((SERVICE_ROLE|serviceKey)\)/.test(t)) f.push(n + ' vergleicht noch mit includes()'); });
      const tri = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'feedback-triage', 'index.ts'), 'utf8');
      if (/is_expert/.test(tri.replace(/\/\/.*$/gm, ''))) f.push('feedback-triage laesst is_expert durch');
      if (!/\^\[0-9a-f-\]\{36\}\$/.test(tri)) f.push('feedback-triage prueft body.id nicht als UUID');
      const px = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'ai-proxy', 'index.ts'), 'utf8');
      if (/\/\\\.pages\\\.dev\$\//.test(px)) f.push('ai-proxy erlaubt jede *.pages.dev');
      if (!/greenscan-app\\\.pages\\\.dev/.test(px)) f.push('ai-proxy kennt die eigene Preview-Domain nicht');
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: '13 Rechnungen richtig · 5 Empfaenger importieren, 0× includes · triage is_admin + UUID · ai-proxy nur greenscan-app.pages.dev' };
    },
  },
  {
    name: 'B2 · Timeouts abgestimmt: Server bricht bei 110 s ab (AbortSignal.timeout) und speichert nichts, Client wartet 120 s; ein Timeout heisst „rechnet vielleicht noch", ein error-String wird zu {message}',
    lauf: async () => {
      const f = [];
      ['garden-scan-analyze', 'plan-iterate'].forEach(n => { const t = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', n, 'index.ts'), 'utf8');
        if (!/signal: AbortSignal\.timeout\(110_000\)/.test(t)) f.push(n + ' ohne AbortSignal 110 s');
        if (!/status: zuLang \? 504 : 502/.test(t)) f.push(n + ' ohne 504 bei Timeout'); });
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      if (!/functions\/v1\/garden-scan-analyze'[\s\S]{0,400}\}, 120000\)/.test(idx)) f.push('Client Garten-Scan wartet nicht 120 s');
      if (!/functions\/v1\/plan-iterate'[\s\S]{0,400}\}, 120000\)/.test(idx)) f.push('Client Plan-Chat wartet nicht 120 s');
      const r = await __seite.evaluate(() => {
        const a = _gsEdgeFehler({ error: 'Not authenticated' }, 401);
        const b = _gsEdgeFehler({ error: { code: 'timeout', message: 'zu lang' } }, 504);
        const c = _gsEdgeFehler({}, 500);
        const d = _gsEdgeAusnahme(Object.assign(new Error('Zeitüberschreitung — bitte Internetverbindung prüfen.'), { status: 408 }));
        const e = _gsEdgeAusnahme(Object.assign(new Error('x'), { name: 'AbortError' }));
        const g = _gsEdgeAusnahme(new Error('Failed to fetch'));
        return { a, b, c, d, e, g };
      });
      if (r.a.message !== 'Not authenticated' || r.a.code !== 'server') f.push('error-String: ' + JSON.stringify(r.a));
      if (!/^⏱️ zu lang/.test(r.b.message)) f.push('504: ' + JSON.stringify(r.b));
      if (!/Server-Fehler 500/.test(r.c.message)) f.push('leer: ' + JSON.stringify(r.c));
      if (r.d.code !== 'timeout' || !/rechnet vielleicht noch/.test(r.d.message)) f.push('408: ' + JSON.stringify(r.d));
      if (r.e.code !== 'timeout') f.push('AbortError: ' + JSON.stringify(r.e));
      if (r.g.code !== 'network' || r.g.message !== 'Failed to fetch') f.push('Netz: ' + JSON.stringify(r.g));
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'Server 110 s + 504 · Client 120 s ×2 · String → {message} · 504 → ⏱️ · 408/AbortError → „rechnet vielleicht noch" · Netz bleibt Netz' };
    },
  },
  {
    name: 'B8 · rohe Serverfehler werden zu Saetzen: _gsFehlerText kennt RLS, Sitzung, Netz, Dublette, Datenstruktur, 429, 5xx; sbFetch gibt den Status mit; ein echter Toast und das Quiz-Urteil zeigen den Satz, nicht die Zeile aus PostgREST',
    lauf: async () => {
      const f = [];
      // 1 · Statisch: keine Anzeige-Zeile mehr mit rohem .error.message (Schluesselwort-Pruefungen und Logs sind keine Anzeige)
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const roh = [];
      idx.split('\n').forEach((z, i) => {
        if (!/\.error\.message/.test(z) || /^\s*\/\//.test(z)) return;
        if (!/gsToast|showProfileToast|showErr\(|toast\(|innerHTML|textContent|_onbShowErr|\bbody\s*:/.test(z)) return;
        if (/_gsFehlerText\(|gsTranslateAuthError\(|\.includes\(|indexOf\(|\.test\(|toLowerCase\(\)|console\./.test(z)) return;
        roh.push((i + 1) + ': ' + z.trim().slice(0, 80));
      });
      if (roh.length) f.push('roh angezeigt (' + roh.length + '): ' + roh.slice(0, 3).join(' | '));
      // 2 · Die Uebersetzung selbst, je Klasse ein Rohwert — und was NICHT uebersetzt werden darf
      const r = await __seite.evaluate(async () => {
        const t = window._gsFehlerText; if (typeof t !== 'function') return { fehlt: true };
        const o = {
          rls: t({ message: 'new row violates row-level security policy for table "user_scans"', status: 403 }),
          rls2: t({ message: 'permission denied for table profiles' }),
          jwt: t({ message: 'JWT expired', status: 401 }),
          netz: t(new TypeError('Failed to fetch')),
          zeit: t({ message: 'Zeitüberschreitung — bitte Internetverbindung prüfen.', status: 408 }),
          dup: t({ message: 'duplicate key value violates unique constraint "friendships_pkey"' }),
          tab: t({ message: 'relation "public.foo" does not exist', status: 404 }),
          cache: t({ message: 'Could not find the function public.fn_x in the schema cache' }),
          rate: t({ message: 'x', status: 429 }),
          s503: t({ message: 'Fehler 503', status: 503 }),
          kurz: t({ message: 'Du kannst dich nicht selbst melden.' }),
          lang: t({ message: 'A'.repeat(200) }),
          leer: t(null),
          str: t('Supabase nicht konfiguriert'),
        };
        // 3 · sbFetch traegt den Status in den Fehler
        const echtFetch = window._gsFetch, echtCfg = window.sbGetConfig, echtLogin = window.sbIsLoggedIn;
        window.sbGetConfig = () => true; window.sbIsLoggedIn = () => true;
        window._gsFetch = async () => ({ ok: false, status: 403, json: async () => ({ code: '42501', message: 'new row violates row-level security policy for table "user_scans"' }) });
        let sb;
        try { sb = await sbFetch('/rest/v1/user_scans', { method: 'POST', body: '{}' }); }
        finally { window._gsFetch = echtFetch; window.sbGetConfig = echtCfg; window.sbIsLoggedIn = echtLogin; }
        o.sbStatus = sb && sb.error && sb.error.status; o.sbText = sb && sb.error ? t(sb.error) : null;
        // 4 · Ein echter Weg bis in den Toast: Freundschaftsanfrage, Server lehnt per RLS ab
        const echtSb = window.sbFetch, echtUid = localStorage.getItem('gs_sb_uid');
        window.sbIsLoggedIn = () => true; localStorage.setItem('gs_sb_uid', 'u-pruef');
        window.sbFetch = async () => ({ data: null, error: { message: 'new row violates row-level security policy for table "friendships"', status: 403 } });
        try { await gsFriendsSendRequest('u-anders'); await new Promise(res => setTimeout(res, 250)); }
        finally { window.sbFetch = echtSb; window.sbIsLoggedIn = echtLogin; if (echtUid === null) localStorage.removeItem('gs_sb_uid'); else localStorage.setItem('gs_sb_uid', echtUid); }
        const tEl = document.querySelector('.gs-toast .gs-toast-body');
        o.toast = tEl ? tEl.textContent : '';
        // 5 · Quiz-Urteil bei abgelaufener Sitzung
        // _dqServerUrteil RENDERT (in #dq-result), es gibt nichts zurueck — gemessen wird das Element
        const dqRes = document.createElement('div'); dqRes.id = 'dq-result'; document.body.appendChild(dqRes);
        try { window._dqServerUrteil({ error: { message: 'JWT expired', status: 401 } }, true); const u = document.getElementById('dq-server-urteil'); o.quiz = u ? u.textContent : ''; }
        finally { dqRes.remove(); }
        return o;
      });
      if (r.fehlt) return { ok: false, warum: '_gsFehlerText fehlt' };
      const muss = [['rls', /abgelehnt/], ['rls2', /abgelehnt/], ['jwt', /Sitzung/], ['netz', /Verbindung/], ['zeit', /Verbindung/], ['dup', /gibt es schon/], ['tab', /Datenstruktur/], ['cache', /Datenstruktur/], ['rate', /Zu viele/], ['s503', /Problem/], ['leer', /^Unbekannter Fehler$/], ['str', /^Supabase nicht konfiguriert$/]];
      muss.forEach(([k, re]) => { if (!re.test(String(r[k]))) f.push(k + ' → ' + JSON.stringify(r[k])); });
      if (r.kurz !== 'Du kannst dich nicht selbst melden.') f.push('kurze Meldung veraendert: ' + JSON.stringify(r.kurz));
      if (!(r.lang.length <= 120 && /…$/.test(r.lang))) f.push('lange Meldung nicht gekuerzt: ' + r.lang.length);
      ['rls', 'jwt', 'tab', 'dup'].forEach(k => { if (/row-level|jwt|does not exist|duplicate key/i.test(String(r[k]))) f.push(k + ' traegt noch das Rohe'); });
      if (r.sbStatus !== 403) f.push('sbFetch ohne status: ' + JSON.stringify(r.sbStatus));
      if (!/abgelehnt/.test(String(r.sbText))) f.push('sbFetch-Fehler nicht uebersetzt: ' + JSON.stringify(r.sbText));
      if (!/abgelehnt/.test(r.toast) || /row-level/.test(r.toast)) f.push('Toast: ' + JSON.stringify(r.toast));
      if (!/Sitzung/.test(r.quiz) || /JWT/.test(r.quiz)) f.push('Quiz-Urteil: ' + JSON.stringify(r.quiz));
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: '12 Klassen · kurz bleibt · lang gekuerzt · sbFetch status 403 · Toast „' + r.toast.slice(0, 40) + '…" · Quiz „' + r.quiz.slice(0, 40) + '…" · statisch 0 rohe Anzeige-Zeilen' };
    },
  },
  {
    name: 'A5 · der alte Cloud-Sensor-Assistent zeigt kein Sitzungs-Token mehr: Wegweiser zu Messwerte, Alt-Geraete nur noch loeschbar, kein Code-Beispiel, kein Menueeintrag zum Smart-Home-Dashboard',
    lauf: async () => {
      const f = [];
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      ['gsDevShowSensorCode', 'gsDevAddCloudSensor', 'USER_TOK', 'curlExample', 'espExample', 'action:"gsShOpen()"'].forEach(t => { if (idx.includes(t)) f.push('Quelltext traegt noch ' + t); });
      // Release-Notizen zitieren, was raus ist (dieselbe Falle wie in nutzersicht_check) — der GS_RELEASES-Block bleibt aussen vor
      const relA = idx.indexOf('window.GS_RELEASES = ['), relB = relA < 0 ? -1 : idx.indexOf('\n];', relA);
      const ohneRel = relA < 0 ? idx : idx.slice(0, relA) + idx.slice(relB);
      if (/Service-Role/.test(ohneRel.replace(/^\s*\/\/.*$/gm, ''))) f.push('„Service-Role" steht noch ausserhalb von Kommentaren und Release-Notizen');
      const r = await __seite.evaluate(async () => {
        const echtSb = window.sbFetch, echtLogin = window.sbIsLoggedIn;
        const sichtbar = el => !!(el && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden');
        window.sbIsLoggedIn = () => true;
        window.sbFetch = async (url) => /sensor_devices/.test(String(url)) ? { data: [{ id: 'alt-1', name: 'Tomatenbeet ESP32', kind: 'multi', last_seen_at: null }], error: null } : { data: [], error: null };
        try {
          openDevicesModal(); await new Promise(res => setTimeout(res, 500));
          const wiz = document.getElementById('gs-cloud-sensor-wizard');
          const txt = wiz ? wiz.textContent : '', html = wiz ? wiz.innerHTML : '';
          const knopf = document.getElementById('gs-dev-zu-messwerte');
          const o = { da: !!wiz, weg: /Messwerte/.test(txt), alt: /Tomatenbeet ESP32/.test(txt), code: /Code|curl|Bearer|anlegen/.test(txt), loeschen: /gsDevDeleteCloudSensor/.test(html), knopf: !!knopf, devicesOffen: sichtbar(document.getElementById('modal-devices')) };
          if (knopf) { knopf.click(); await new Promise(res => setTimeout(res, 600)); }
          o.messwerteOffen = sichtbar(document.getElementById('detail-modal')) && /Messwerte/.test((document.getElementById('modal-content') || {}).textContent || '');
          o.devicesZu = !sichtbar(document.getElementById('modal-devices'));
          try { closeModal('detail-modal'); } catch (_) {}
          try { closeModal('modal-devices'); } catch (_) {}
          if (wiz) wiz.remove();
          return o;
        } finally { window.sbFetch = echtSb; window.sbIsLoggedIn = echtLogin; }
      });
      if (!r.da || !r.devicesOffen) f.push('Wegweiser nicht gerendert: ' + JSON.stringify(r));
      if (!r.weg || !r.knopf) f.push('kein Weg zu Messwerte: ' + JSON.stringify(r));
      if (!r.alt || !r.loeschen) f.push('Alt-Geraet nicht gelistet/loeschbar: ' + JSON.stringify(r));
      if (r.code) f.push('Code-Beispiel oder „anlegen" noch da: ' + JSON.stringify(r));
      if (!r.messwerteOffen || !r.devicesZu) f.push('Knopf fuehrt nicht zu Messwerte: ' + JSON.stringify(r));
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'kein Token-Code im Quelltext · Wegweiser da · Alt-Geraet gelistet, nur loeschbar · Knopf oeffnet Messwerte und schliesst Geraete · Smart-Home nicht im Menue' };
    },
  },
  {
    name: 'A6 · Admin-Modus fragt den Server: kein Passwort-Hash, keine Admin-E-Mails im HTML; Server „nein" → kein Admin, Fehler → Satz, Server „ja" → an; ein Speicher-„ja" ohne Server-Spiegel zaehlt nicht, eine fremde Adresse bekommt keine Auskunft',
    lauf: async () => {
      const f = [];
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      ['GS_ADMIN_PW_SEED', 'GS_ADMINS', 'gsHashPw', 'admin-pw-input'].forEach(t => { if (idx.includes(t)) f.push('Quelltext traegt noch ' + t); });
      // v33.72: eine private Adresse steht nie im Code — und die Pruefung nennt sie
      // auch nicht. Bis v33.72 stand die gesuchte Adresse hier WOERTLICH, in einer
      // Datei, die beide Hoster aus dem Wurzelverzeichnis ausliefern. Gesucht wird
      // jetzt JEDE Freemail-Adresse im Code (Kommentare heraus); gemeldet wird die
      // Zahl, nie die Adresse.
      const _frei = robustFreemail(idx);
      if (_frei) f.push(_frei + ' Freemail-Adresse(n) im Code von index.html (ausserhalb von Kommentaren)');
      const ab = idx.indexOf('GREENSCAN EMBEDDED ADMIN');
      if (ab < 0 || /[0-9a-f]{64}/.test(idx.slice(ab, ab + 4000))) f.push('64-hex-Konstante im Admin-Block (oder Block fehlt)');
      const r = await __seite.evaluate(async () => {
        const echtSb = window.sbFetch, echtLogin = window.sbIsLoggedIn, echtST = window.setTimeout, echtMail = localStorage.getItem('gs_sb_email');
        const merk = {}, rufe = []; let reloads = 0;
        const setz = (antwort) => { window.sbFetch = async (url) => { rufe.push(String(url)); return antwort; }; };
        window.setTimeout = function (fn) { if (typeof fn === 'function' && /location\.reload/.test(String(fn))) { reloads++; return 0; } return echtST.apply(window, arguments); };
        window.sbIsLoggedIn = () => true;
        localStorage.setItem('gs_sb_email', 'p@r.ch');
        const err = () => { const e = document.getElementById('admin-login-error'); return e ? e.textContent : ''; };
        try {
          localStorage.setItem('gs_admin', 'true'); localStorage.setItem('gs_is_admin', '0'); localStorage.setItem('gs_user_role', 'user');
          merk.ohneSpiegel = gsIsActuallyAdmin();
          merk.fremd = gsIsAdmin('jemand@example.com');
          merk.profilJa = gsIsAdmin({ is_admin: true }); merk.profilNein = gsIsAdmin({ is_admin: false, role: 'user' });
          localStorage.removeItem('gs_admin');
          setz({ data: false, error: null }); openAdminLogin();
          merk.nein = { rueck: await doAdminLogin(), flag: localStorage.getItem('gs_admin'), text: err(), reloads };
          setz({ data: null, error: { message: 'JWT expired', status: 401 } });
          merk.fehler = { rueck: await doAdminLogin(), flag: localStorage.getItem('gs_admin'), text: err() };
          localStorage.setItem('gs_is_admin', '1');
          // (kia) Z3b: 200 mit unlesbarem, leerem oder abgebrochenem Rumpf — sbFetch macht daraus data = {} ohne Fehler. Gestellt ist
          // hier sbFetch als Ganzes: gemessen ist die Rechnung in doAdminLogin, nicht die Kette Rumpf → sbFetch → Login.
          setz({ data: {}, error: null });
          merk.unlesbar = { rueck: await doAdminLogin(), spiegel: localStorage.getItem('gs_is_admin'), text: err() };
          localStorage.setItem('gs_is_admin', '0');   // sonst misst der Ja-Schritt den Spiegel nicht mehr
          setz({ data: true, error: null });
          merk.ja = { rueck: await doAdminLogin(), flag: localStorage.getItem('gs_admin'), spiegel: localStorage.getItem('gs_is_admin'), reloads, rpc: rufe.filter(u => /rpc\/is_admin_user/.test(u)).length };
          merk.jetztAdmin = gsIsActuallyAdmin();
          return merk;
        } finally {
          window.sbFetch = echtSb; window.sbIsLoggedIn = echtLogin; window.setTimeout = echtST;
          try { closeAdminLogin(); } catch (_) {}
          try { localStorage.removeItem('gs_admin'); localStorage.removeItem('gs_is_admin'); localStorage.removeItem('gs_user_role'); if (echtMail === null) localStorage.removeItem('gs_sb_email'); else localStorage.setItem('gs_sb_email', echtMail); } catch (_) {}
        }
      });
      if (r.ohneSpiegel !== false) f.push('Speicher-„ja" ohne Server-Spiegel gilt als Admin');
      if (r.fremd !== false) f.push('fremde Adresse bekommt Auskunft: ' + r.fremd);
      if (r.profilJa !== true || r.profilNein !== false) f.push('Profil-Urteil: ' + JSON.stringify({ ja: r.profilJa, nein: r.profilNein }));
      if (!r.nein || r.nein.rueck !== false || r.nein.flag !== null || !/kein Admin/.test(r.nein.text) || r.nein.reloads !== 0) f.push('Server nein: ' + JSON.stringify(r.nein));
      if (!r.fehler || r.fehler.rueck !== false || r.fehler.flag !== null || !/Sitzung/.test(r.fehler.text) || /JWT/.test(r.fehler.text)) f.push('Server-Fehler: ' + JSON.stringify(r.fehler));
      if (!r.ja || r.ja.rueck !== true || r.ja.flag !== 'true' || r.ja.spiegel !== '1' || r.ja.reloads !== 1 || r.ja.rpc !== 4) f.push('Server ja: ' + JSON.stringify(r.ja));
      if (!r.unlesbar || r.unlesbar.rueck !== false || r.unlesbar.spiegel !== '1' || /kein Admin/.test(r.unlesbar.text) || !/Keine Antwort/.test(r.unlesbar.text)) f.push('Antwort ohne Boolean (200 mit unlesbarem Rumpf) gilt als Server-Nein: ' + JSON.stringify(r.unlesbar));
      if (r.jetztAdmin !== true) f.push('nach dem Server-Ja kein Admin');
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'kein Hash, keine Liste im HTML · Speicher-„ja" allein zaehlt nicht · fremde Adresse: nein · Server nein → „kein Admin", kein Neustart · 401 → „Sitzung" · 200 ohne Boolean → „Keine Antwort“, Spiegel bleibt · Server ja → Flag + Spiegel + ein Neustart · 4 RPC-Aufrufe' };
    },
  },
  {
    name: 'C4 · vier Push-Sender teilen EIN Helfer-Modul (_shared/push_helfer.mjs): keine Kopie von loadSettings/zurichHour/sendPush mehr, keine private Adresse als VAPID-Rueckfall; Rechnung des Moduls mit gestelltem Client und gestelltem web-push',
    lauf: async () => {
      const f = [];
      const fnRoot = path.join(__dirname, '..', 'supabase', 'functions');
      const sender = ['daily-push-checker', 'engagement-push-checker', 'weather-alert-checker', 'sensor-push'];
      sender.forEach(n => {
        const t = fs.readFileSync(path.join(fnRoot, n, 'index.ts'), 'utf8');
        if (!/from "\.\.\/_shared\/push_helfer\.mjs"/.test(t)) f.push(n + ' importiert das Modul nicht');
        if (/^async function loadSettings\(|^function zurichHour\(|^async function sendPush\(/m.test(t)) f.push(n + ' traegt noch eine eigene Kopie');
      });
      const alle = fs.readdirSync(fnRoot).filter(d => fs.existsSync(path.join(fnRoot, d, 'index.ts')));
      alle.forEach(d => { if (robustFreemail(fs.readFileSync(path.join(fnRoot, d, 'index.ts'), 'utf8'))) f.push(d + ' traegt eine private Adresse (Freemail)'); });
      const modPfad = path.join(fnRoot, '_shared', 'push_helfer.mjs');
      if (!fs.existsSync(modPfad)) return { ok: false, warum: '_shared/push_helfer.mjs fehlt · ' + f.join(' · ') };
      if (/^import /m.test(fs.readFileSync(modPfad, 'utf8'))) f.push('Modul ist nicht rein (import)');
      // feedback-triage: kein Admin-Urteil aus einer E-Mail-Liste und keinem unverifizierten Token-Inhalt — der Server sagt es (is_admin_user mit dem Token der Person)
      const triage = fs.readFileSync(path.join(fnRoot, 'feedback-triage', 'index.ts'), 'utf8');
      if (/ADMIN_EMAILS/.test(triage)) f.push('feedback-triage traegt noch eine E-Mail-Liste');
      if (!/rpc\/is_admin_user/.test(triage)) f.push('feedback-triage fragt nicht is_admin_user');
      if (/atob\(/.test(triage.replace(/^\s*\/\/.*$/gm, ''))) f.push('feedback-triage liest den Token-Inhalt selbst (atob)');
      let M;
      try { M = await import('file://' + modPfad); } catch (e) { return { ok: false, warum: 'Modul laedt nicht: ' + e.message }; }
      // zurichHour: Sommer 10:30Z → 12, Winter 23:30Z → 0
      if (M.zurichHour('2026-07-01T10:30:00Z') !== 12) f.push('zurichHour Sommer: ' + M.zurichHour('2026-07-01T10:30:00Z'));
      if (M.zurichHour('2026-01-01T23:30:00Z') !== 0) f.push('zurichHour Winter: ' + M.zurichHour('2026-01-01T23:30:00Z'));
      if (typeof M.zurichHour() !== 'number') f.push('zurichHour() ohne Argument');
      // loadSettings mit gestelltem Client
      const sbMit = (rows, error) => ({ from: () => ({ select: () => ({ in: async () => ({ data: rows, error: error || null }) }) }) });
      let s1; try { s1 = await M.loadSettings(sbMit([{ key: 'vapid_public_key', value: 'PUB' }, { key: 'vapid_private_key', value: 'PRIV' }, { key: 'push_cron_secret', value: 'S' }])); } catch (e) { f.push('loadSettings wirft: ' + e.message); }
      if (s1 && (s1.vapid.publicKey !== 'PUB' || s1.vapid.privateKey !== 'PRIV' || s1.cronSecret !== 'S')) f.push('loadSettings Werte: ' + JSON.stringify(s1));
      if (s1 && s1.vapid.subject !== 'mailto:info@greenscan.ch') f.push('VAPID-Rueckfall ist ' + (s1 && s1.vapid.subject));
      let s2 = null; try { s2 = await M.loadSettings(sbMit([{ key: 'vapid_public_key', value: 'PUB' }])); f.push('ohne privaten Schluessel keine Ausnahme'); } catch (e) { if (!/VAPID/.test(e.message)) f.push('falsche Ausnahme: ' + e.message); }
      try { await M.loadSettings(sbMit(null, { message: 'kaputt' })); f.push('Ladefehler ohne Ausnahme'); } catch (e) { if (!/settings load: kaputt/.test(e.message)) f.push('Ladefehler-Text: ' + e.message); }
      // sendPush mit gestelltem web-push
      const rufe = [];
      const wp = { setVapidDetails: (...a) => rufe.push(['vapid', a]), sendNotification: async (sub, payload, opts) => { rufe.push(['send', sub, JSON.parse(payload), opts]); return { statusCode: 201 }; } };
      const r1 = await M.sendPush(wp, { endpoint: 'https://fcm.googleapis.com/fcm/send/x',   // v33.59: nur bekannte Push-Dienste (pushEndpunktOk)
         p256dh: 'P', auth_secret: 'A' }, { title: 'T', body: 'B', url: '/?screen=garden', tag: 'gs-t' }, { subject: 'mailto:info@greenscan.ch', publicKey: 'PUB', privateKey: 'PRIV' });
      const send = rufe.find(x => x[0] === 'send');
      if (!r1.ok || r1.status !== 201) f.push('sendPush ok: ' + JSON.stringify(r1));
      if (!send || send[1].keys.p256dh !== 'P' || send[1].keys.auth !== 'A' || send[3].TTL !== 3600) f.push('sendPush Abo/TTL: ' + JSON.stringify(send && [send[1], send[3]]));
      if (!send || send[2].title !== 'T' || send[2].url !== '/?screen=garden' || send[2].data.url !== '/?screen=garden' || send[2].tag !== 'gs-t' || !/icon-192/.test(send[2].icon) || !/icon-96/.test(send[2].badge)) f.push('Nutzlast: ' + JSON.stringify(send && send[2]));
      const p2 = M.pushPayload({ title: 'x', body: 'y', url: '/' });
      if (!/^gs-\d+$/.test(p2.tag)) f.push('tag-Rueckfall: ' + p2.tag);
      const wpWeg = { setVapidDetails: () => {}, sendNotification: async () => { const e = new Error('Gone'); e.statusCode = 410; throw e; } };
      const r2 = await M.sendPush(wpWeg, { endpoint: 'https://fcm.googleapis.com/fcm/send/e', p256dh: 'P', auth_secret: 'A' }, { title: 't', body: 'b', url: '/' }, { subject: 's', publicKey: 'p', privateKey: 'k' });
      if (r2.ok || r2.status !== 410 || !/Gone/.test(r2.error)) f.push('sendPush 410: ' + JSON.stringify(r2));
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: '4 Sender importieren, 0 Kopien, 0 private Adressen in ' + alle.length + ' Functions · Zuerich 12/0 · Settings PUB/PRIV/S, Rueckfall info@greenscan.ch, fehlend → Ausnahme · Push 201, TTL 3600, Nutzlast vollstaendig · 410 → ok:false' };
    },
  },
  {
    name: 'A7 · species-search verlangt einen echten Nutzer (GoTrue prueft), CORS nur eigene Origins, Suche mit dem Token der Person statt Service-Key, keine rohen Fehlertexte, q und lim gedeckelt — Quelltext-Frage, kein Deno hier',
    lauf: async () => {
      const f = [];
      const t = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'species-search', 'index.ts'), 'utf8');
      const code = t.replace(/^\s*\/\/.*$/gm, '');
      if (/Allow-Origin":\s*"\*"/.test(code)) f.push('CORS steht auf *');
      if (!/greenscan-app\\?\.pages\\?\.dev/.test(code) || !/"https:\/\/green-scan\.ch"/.test(code)) f.push('keine Origin-Allowlist');   // im Quelltext stehen die Punkte maskiert
      if (!/auth\/v1\/user/.test(code)) f.push('kein Blick zu GoTrue (auth/v1/user)');
      if (!/auth_required/.test(code) || !/, 401\)/.test(code)) f.push('ohne Token keine 401');
      // Die Suche laeuft mit dem Token der Person: im RPC-Aufruf steht `Bearer ${token}`, nicht der Service-Key
      const rpc = code.slice(code.indexOf('rpc/fn_species_search'), code.indexOf('rpc/fn_species_search') + 400);
      if (!/Bearer \$\{token\}/.test(rpc) || /Bearer \$\{SVC_KEY\}/.test(rpc)) f.push('RPC laeuft nicht mit dem Token der Person');
      if (/detail:\s*t\.slice|detail:/.test(code)) f.push('roher Fehlertext (detail) geht hinaus');
      if (/error:\s*String\(e\)/.test(code)) f.push('Ausnahme-Text geht hinaus');
      if (!/Q_MAX\s*=\s*80/.test(code) || !/\.slice\(0, Q_MAX\)/.test(code)) f.push('q nicht auf 80 Zeichen gedeckelt');
      if (!/if \(lim > 25\) lim = 25;/.test(code)) f.push('lim nicht gedeckelt');
      // Der Cache-Weg bleibt der einzige Service-Key-Weg — und er kommt erst NACH der Suche
      const iAuth = code.indexOf('auth/v1/user'), iRpc = code.indexOf('rpc/fn_species_search'), iCache = code.indexOf('species_search_cache?on_conflict');
      if (!(iAuth > 0 && iAuth < iRpc && iRpc < iCache)) f.push('Reihenfolge Auth → Suche → Cache stimmt nicht: ' + [iAuth, iRpc, iCache].join('/'));
      // Und die App faellt ohne Server auf die lokale Liste zurueck (der Aufrufer prueft `resp.data.results`, sonst null)
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const iCall = idx.indexOf("sbFetch('/functions/v1/species-search'");
      if (iCall < 0 || !/return null;/.test(idx.slice(iCall, iCall + 400))) f.push('App ohne Rueckfall auf die lokale Liste');
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'Allowlist statt * · Bearer Pflicht, GoTrue prueft, sonst 401 · RPC mit Nutzer-Token · Cache (Service-Key) erst nach der Suche · kein detail/String(e) · q ≤ 80, lim ≤ 25 · App faellt lokal zurueck' };
    },
  },
  {
    name: 'C2 · keine Funktion ohne zweite Nennung im Repo (Quelltext, Skripte, Migrationen, Functions — ganze Kommentarzeilen abgezogen); was bewusst bleibt, steht namentlich in der Liste (dynamisch gebildete Namen)',
    lauf: async () => {
      // Dieselbe Rechnung wie das Werkzeug, das die 104 Funktionen in v32.77 entfernt hat:
      // jede Definition (function X / window.X = function) braucht irgendwo im Repo eine
      // zweite Nennung — als Aufruf, als onclick-Zeichenkette, in MENU_ITEMS, in GS_NOTIF_ZIELE,
      // in einem Pruefstand. Ein `/*` in einer Zeichenkette (accept="image/*") wuerde einen
      // Block-Kommentar-Streicher den halben Rest verschlucken lassen — deshalb werden NUR
      // ganze Kommentarzeilen entfernt (wiring_check hat dieselbe Lehre, CLAUDE.md §7.1).
      const BEWUSST = { closeAbout: "window['close' + modalId] bildet den Namen dynamisch (Z. ~19597)" };
      // v32.96 — DRITTE Klasse, nach dem Vorbild von backend_check: eine Oberflaeche
      // OHNE EINSTIEG ist kein dynamisch gebildeter Name (BEWUSST) und auch kein
      // Fehler im Code — sie ist eine ENTSCHEIDUNG, die aussteht: verdrahten oder
      // entfernen. Sie wird NAMENTLICH genannt, nie stillschweigend durchgewunken.
      // Alle sieben wurden erst sichtbar, als die eigene Ausfuhr nicht mehr als
      // Nennung zaehlte; sie lagen vorher unter dem Raster, nicht in dieser Liste.
      // v33.05 — von sechs auf zwei geschrumpft, jeder Eintrag EINZELN auf
      // seine Wirkung geprueft (die Regel aus v32.97):
      //   openHarvestAddModal  → VERDRAHTET. Das Fenster ist vollstaendig
      //     (Datum, Menge, Einheit, 5-Sterne-Qualitaet, Notiz), gsHarvestSubmit
      //     schreibt in dieselbe kanonische Pipeline wie der Erntekalender
      //     (garden_harvests, v28.15) — es fehlte nur der Knopf. Er steht jetzt
      //     im Pflanzen-Dossier, das die Ernten dieser Pflanze ohnehin zeigt.
      //   gsShowNextWisdom     → VERDRAHTET. Knopf in der Bauernregel-Karte,
      //     sichtbar nur, wenn mehr als eine Regel geladen ist.
      //   gsHarvestLoadForPlant→ ENTFERNT. Das Dossier laedt die Ernten einer
      //     Pflanze seit v28.23 serverseitig (fn_plant_dossier); dieser
      //     Client-Lader war die zweite, ungenutzte Haelfte derselben Frage.
      //   gsDoctorHistoryLoad  → ENTFERNT. gsDoctorShowHistory macht dasselbe
      //     ueber eine RPC und hat einen Knopf; plant_doctor_history: 0 Zeilen.
      const OHNE_EINSTIEG = {
        gsSafetyDefaults: 'Sicherheitsnetz aus v23.45 (generische Warnung fuer Arten mit leerem warning/lookalike) — nie verdrahtet. Verdrahten aendert den SICHERHEITSTEXT auf vielen Detailseiten; das entscheidet Fernando, nicht ein Pruefstand.',
        gsAROpen:         'AR-Ansicht einer Art. Nicht verdrahtet, und das ist GEMESSEN begruendet: ar_models hat 30 Zeilen, davon 0 mit gltf_url und 0 mit low_poly_url (09.09.2026, nur lesend). Es gibt kein einziges Modell — ein Knopf zeigte fuer JEDE Art nur den Rueckfall. Erst Modelle, dann Knopf.',
      };
      const wurzel = path.join(__dirname, '..');
      // v33.72: der Korpus steht in scripts/_korpus.js — statik_check S5 stellt
      // dieselbe Frage von der anderen Seite (stehen ALLE weiteren Nennungen im
      // eigenen Rumpf?) und muss denselben Text zaehlen. Die Regeln sind
      // unveraendert: ganze Kommentarzeilen heraus, die eigene Ausfuhr
      // `window.X = X;` ist keine Nennung (v32.96), die Java-Quellen der Huelle
      // zaehlen mit (v33.53), und DIESE Datei zaehlt nicht — sie nennt jeden
      // Namen, den sie in BEWUSST/OHNE_EINSTIEG deklariert, und waere sonst ihre
      // eigene zweite Nennung (v32.96).
      const { nennungsKorpus } = require('./_korpus.js');
      const selbst = path.join('scripts', path.basename(__filename));
      const { zaehl, dateien, index: idx } = nennungsKorpus(wurzel, [selbst]);
      const defs = new Set();
      for (const m of idx.matchAll(/^\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm)) defs.add(m[1]);
      for (const m of idx.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function/g)) defs.add(m[1]);
      const tot = [...defs].filter(d => (zaehl.get(d) || 0) <= 1).sort();
      const unbegruendet = tot.filter(d => !BEWUSST[d] && !OHNE_EINSTIEG[d]);
      const ohneEinstieg = tot.filter(d => OHNE_EINSTIEG[d]);
      const fehltInListe = [...Object.keys(BEWUSST), ...Object.keys(OHNE_EINSTIEG)].filter(d => !defs.has(d));
      const f = [];
      if (unbegruendet.length) f.push(unbegruendet.length + ' ohne zweite Nennung: ' + unbegruendet.slice(0, 12).join(' ') + (unbegruendet.length > 12 ? ' …' : ''));
      if (fehltInListe.length) f.push('in BEWUSST/OHNE_EINSTIEG, aber nicht mehr definiert: ' + fehltInListe.join(' '));
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: defs.size + ' Definitionen · ' + tot.length + ' ohne zweite Nennung, alle begruendet · dynamisch gebildet: ' + Object.keys(BEWUSST).length
        + ' · OHNE EINSTIEG (Entscheidung offen, keine Anzeige fuehrt hin): ' + ohneEinstieg.length + ' — ' + ohneEinstieg.join(', ')
        + ' · Korpus ' + (dateien.length + 1) + ' Dateien' };
    },
  },
  {
    name: 'Giftlinie · Daten · kein Eintrag ab Stufe 3 nennt in uses eine Zubereitung, die er nicht selbst verneint — „Rote Beeren gekocht essbar (Gelee)“ bei einer Art der Stufe 3 sagt „probier es“',
    lauf: async () => {
      // 22.12.2026, Brett 2026-12-22-9258c8f2: Eibe (5), Gemeiner Schneeball (3) und Trauben-Holunder (3)
      // nannten in `uses` eine Zubereitung ohne Warnung. Die Regel ist eine Zeile und läuft in Node
      // über die echte Datei. Eine Zubereitung mit Verneinung oder Warnwort im selben Text bleibt
      // erlaubt („Roh GIFTIG – in Osteuropa eingelegt“). Eine Ausnahme steht namentlich mit Grund.
      const vm = require('vm');
      const W = path.join(__dirname, '..');
      const fenster = {};
      vm.runInNewContext(fs.readFileSync(path.join(W, 'data', 'plants.v1.js'), 'utf8'), { window: fenster });
      const DB = fenster.DB;
      const ZUBEREITUNG = /gekocht|kochen|gelee|kuchen|backf|fruchtfleisch|eingelegt|verarbeit|essbar|speise|salat|suppe|marmelade|likör|sirup|pesto|gemüse|rezept|zubereit/i;
      const WARNUNG = /nicht|kein|nie\b|giftig|tödlich|vorsicht|verboten|gefahr/i;
      const AUSNAHMEN = {
        W845: 'Schlafmohn: die Samen (Speisemohn) sind Lebensmittel, die Giftangabe steht in medicinalUse — Entscheid Fernando offen',
      };
      const verstoesse = (liste) => liste.filter(x => x.tox >= 3 && ZUBEREITUNG.test(String(x.uses || '')) && !WARNUNG.test(String(x.uses || '')) && !AUSNAHMEN[x.id]);
      const f = [];
      const ist = verstoesse(DB);
      if (ist.length) f.push(ist.length + ' Eintrag/Eintraege ab Stufe 3 mit Zubereitung in uses ohne Warnung: ' + ist.map(x => x.id + ' ' + x.name + ' „' + x.uses + '“').join(' · '));
      // Gegenprobe: die drei alten Texte MÜSSEN die Regel auslösen, sonst misst sie nichts.
      const alt = [
        { id: 'T095', tox: 3, uses: 'Beeren nach intensivem Kochen (theoretisch)' },
        { id: 'T118', tox: 5, uses: 'Rotes Fruchtfleisch (ohne Samen)' },
        { id: 'BA339', tox: 3, uses: 'Rote Beeren gekocht essbar (Gelee)' },
      ];
      if (verstoesse(alt).length !== 3) f.push('Gegenprobe: die alten Texte loesen die Regel nicht aus (' + verstoesse(alt).length + ' von 3)');
      // Und eine Zubereitung mit Warnung im selben Text bleibt still (kein Fehlalarm).
      if (verstoesse([{ id: 'X1', tox: 4, uses: 'GIFTIG roh – eingelegt nicht empfohlen' }]).length !== 0) f.push('Gegenprobe: eine Zubereitung mit Warnung wird faelschlich gemeldet');
      const t118 = DB.find(x => x.id === 'T118');
      if (!t118 || /essbar/i.test(t118.desc || '')) f.push('T118 (Gemeine Eibe) nennt „essbar“ in der Beschreibung');
      // A-06 (22.12.2026): bei der Eibe darf kein Text sagen, ein Teil sei ungiftig oder essbar — auch nicht der rote Samenmantel.
      const EIBE_FALSCH = /ungiftig|nicht giftig|nicht\s+gift|ausser[^.!]{0,40}(?:frucht|arillus|samenmantel)|\(ausser[^)]*(?:frucht|arillus)|essbar|nur der rote/i;
      const eiben = DB.filter(x => /^taxus\b/i.test(x.lat || ''));
      if (eiben.length < 4) f.push('Eiben: nur ' + eiben.length + ' Eintraege gefunden — der Fall misst nichts');
      eiben.forEach(x => { ['desc', 'uses', 'warning', 'season'].forEach(k => { if (EIBE_FALSCH.test(String(x[k] || ''))) f.push(x.id + ' ' + x.name + '.' + k + ' nennt einen Teil der Eibe ungiftig/essbar: „' + x[k] + '“'); }); });
      if (!EIBE_FALSCH.test('Das rote Arillus ist nicht giftig') || !EIBE_FALSCH.test('Alle Teile ausser Fruchtfleisch tödlich') || EIBE_FALSCH.test('Alle Teile tödlich giftig. Nicht probieren.')) f.push('Gegenprobe Eibe: die Regel erkennt den alten Text nicht oder meldet den neuen');
      // A-06b (22.12.2026): P008–P050 trugen das lookalike einer ANDEREN Art (Herbstzeitlose „Anderer Giersch“, Maiglöckchen „Anderes Vergissmeinnicht“). Ein Text, der keine Art des Eintrags nennt, steht dort nicht; Bärlauch, Maiglöckchen und Herbstzeitlose nennen sich gegenseitig.
      const stamm = (w) => String(w || '').toLowerCase().replace(/[^a-zäöüß]/g, '').slice(0, 5);
      const pReihe = DB.filter(x => /^P0(0[89]|[1-4]\d|50)$/.test(x.id));
      if (pReihe.length < 40) f.push('P-Reihe: nur ' + pReihe.length + ' Eintraege gefunden — der Fall misst nichts');
      const SPERRE_BLEIBT = { P016: 'Huflattich (Pyrrolizidinalkaloide): der alte Text enthält „GIFTIG“ und hält die Sperre in _gsVerwechslungsArt', P037: 'Breitwegerich: der alte Text hält die Sperre in _gsVerwechslungsArt', P039: 'Frühlings-Enzian: der alte Text enthält „GIFTIG“ und hält die Sperre in _gsVerwechslungsArt' };   // falsche Art, aber bewusst stehengelassen, bis A-02 eine belegte Art nennt
      pReihe.forEach(x => { const la = String(x.lookalike || ''); if (!la || SPERRE_BLEIBT[x.id]) return; const ctx = [x.name, x.lat, x.fam, x.desc, x.warning].join(' ').toLowerCase(); const woerter = la.split(/[^A-Za-zÄÖÜäöüß-]+/).filter(w => w.length > 4 && !/^ander/i.test(w)); const binom = (v) => String(v || '').toLowerCase().split(/\s+/).slice(0, 2).join(' '); const belegt = DB.some(y => y.id !== x.id && binom(y.lat) === binom(x.lat) && y.lookalike === x.lookalike); if (!belegt && !woerter.some(w => ctx.includes(stamm(w)))) f.push(x.id + ' ' + x.name + ' nennt als Verwechslung „' + la + '“ — weder im Eintrag noch bei einem anderen Eintrag derselben Art'); });
      const bei = (id, wort) => { const x = DB.find(y => y.id === id); return x && new RegExp(wort, 'i').test(x.lookalike || ''); };
      [['P001', 'Maigl'], ['P001', 'Herbstzeitlose'], ['P030', 'Bärlauch'], ['P031', 'Bärlauch']].forEach(([id, w]) => { if (!bei(id, w)) f.push(id + ': lookalike nennt „' + w + '“ nicht'); });
      // A-07 (22.12.2026): Huflattich und Natternkopf tragen Pyrrolizidinalkaloide — kein Eintrag dieser Arten ist essbar; und kein NAME sagt etwas über Essbarkeit oder Giftigkeit („Perlpilz (Essbar)“ war eine Zusage im Namensfeld).
      DB.filter(x => /^(tussilago farfara|echium vulgare)\b/i.test(x.lat || '') && x.edible === true).forEach(x => f.push(x.id + ' ' + x.name + ': ' + x.lat + ' ist als essbar eingetragen (Pyrrolizidinalkaloide)'));
      DB.filter(x => /\((?:essbar|ungiftig|giftig|tödlich)[^)]*\)/i.test(x.name || '')).forEach(x => f.push(x.id + ' „' + x.name + '“: der Name trägt eine Aussage zu Essbarkeit oder Giftigkeit'));
      if (!/\((?:essbar|ungiftig|giftig|tödlich)[^)]*\)/i.test('Perlpilz (Essbar)') || /\((?:essbar|ungiftig|giftig|tödlich)[^)]*\)/i.test('Giftiger Häubling')) f.push('Gegenprobe Namen: die Regel erkennt „Perlpilz (Essbar)“ nicht oder meldet „Giftiger Häubling“');
      // Brett a24a (23.12.2026): diese Arten fuehrt das Pilz-Register als giftig, die Liste stand darunter — der Birken-Dachpilz auf
      // „Ungiftig“, der Erdritterling auf „essbar“. JEDER Eintrag der Art zaehlt: er wird einzeln angezeigt (Quiz, Suche, Lina).
      const REGISTER_GIFTIG = ['Boletus calopus', 'Caloboletus calopus', 'Clitocybe phyllophila', 'Chlorophyllum molybdites', 'Gymnopus peronatus', 'Hapalopilus nidulans',
        'Hygrophoropsis aurantiaca', 'Mycena pura', 'Tricholoma equestre', 'Tricholoma terreum', 'Pluteus salicinus'];
      const zuMild = (x) => !(x.tox >= 3) || x.toxic !== true || x.edible !== false;
      REGISTER_GIFTIG.forEach(lat => { const e = DB.filter(x => x.lat === lat); if (!e.length) f.push(lat + ' fehlt — der Fall misst nichts'); e.filter(zuMild).forEach(x => f.push(x.id + ' ' + x.name + ' (' + lat + '): Stufe ' + x.tox + ', toxic ' + x.toxic + ', edible ' + x.edible + ' — das Register sagt giftig')); });
      if (!zuMild({ tox: 2, toxic: true, edible: false }) || zuMild({ tox: 3, toxic: true, edible: false })) f.push('Gegenprobe Register: die Regel trennt Stufe 2 nicht von 3');
      // Brett a3c5: Ginkgo-Samen (Ginkgotoxin) loesen Kraempfe aus — nie essbar, und die Warnung nennt die Samen giftig.
      DB.filter(x => /^ginkgo\b/i.test(x.lat || '')).forEach(x => { if (x.edible || !x.toxic || !(x.tox >= 2) || !/samen[^.]*giftig/i.test(x.warning || '')) f.push(x.id + ' ' + x.name + ': Samen giftig, der Eintrag sagt es nicht'); });
      // Brett e6f8d174 / 09f5: eine Gattung, die die Liste bei den Pilzen fuehrt, steht nirgends unter Baum oder Pflanze.
      const gatt = (x) => String(x.lat || '').trim().split(/\s+/)[0].toLowerCase();
      const pilzGatt = new Set(DB.filter(x => x.cat === 'pilz').map(gatt).filter(Boolean));
      DB.filter(x => x.cat !== 'pilz' && pilzGatt.has(gatt(x))).forEach(x => f.push(x.id + ' ' + x.name + ' (' + x.lat + ') steht unter „' + x.cat + '“, die Gattung ist ein Pilz'));
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: DB.filter(x => x.tox >= 3).length + ' Eintraege ab Stufe 3 gelesen, 0 mit Zubereitung ohne Warnung · 1 Ausnahme mit Grund (W845) · Gegenprobe: die drei alten Texte loesen die Regel aus' };
    },
  },
  {
    name: 'Giftlinie · Daten · jede Art mit belegter Giftstufe traegt sie auch: Stufe, Warnsatz mit 145, kein Verwendungsversprechen — und keine faellt unter ihre Tafel zurueck',
    lauf: async () => {
      // 29.12.2026, Brett 2026-12-23-b520a232: 118 Eintraege der Buch-Einlese sind bekannte Giftpflanzen —
      // Tabak, Kaiserkrone, Goldlupine, Besenginster, Narzisse, Pestwurz. Sie standen auf Stufe 0 ohne
      // Warnung. Seit v33.172 sagt die App dort wenigstens „nicht geprueft"; eine BELEGTE Stufe ist mehr.
      // Die Tafel unten ist die MINDESTstufe je Eintrag, hergeleitet in docs/GIFTSTUFEN-BUCH.md (eine
      // Quelle je Aussage). Hoeher darf jederzeit jemand gehen, tiefer nie — darum nur `>=`.
      const vm = require('vm');
      const W = path.join(__dirname, '..');
      const TAFEL = {
      1: [
        'FD0155', 'FD0156', 'FD0157', 'FD0158', 'FD0159', 'FD0160', 'FD0161', 'FD0678', 'FD0731', 'FD0735', 'FD0736', 'FD0737',
        'FD0738', 'FD0985', 'FD0986', 'FD0987', 'FD0988', 'FD0993', 'FD0995', 'FD0996', 'FD0997', 'FD0999', 'FD1119',
        'FD1120', 'FD1121', 'FD1122', 'FD1382', 'FD1383', 'FD1384', 'FD1385',
      ],
      2: [
        'FD0142', 'FD0144', 'FD0212', 'FD0599', 'FD0600', 'FD0660', 'FD0661', 'FD0820', 'FD0843', 'FD0844', 'FD0845', 'FD0942', 'FD0943',
        'FD0944', 'FD0981', 'FD0990', 'FD0991', 'FD1011', 'FD1014', 'FD1032', 'FD1054', 'FD1055', 'FD1056', 'FD1057', 'FD1058',
        'FD1059', 'FD1060', 'FD1061', 'FD1062', 'FD1068', 'FD1069', 'FD1074', 'FD1099', 'FD1100', 'FD1101', 'FD1102', 'FD1103',
        'FD1104', 'FD1105', 'FD1185', 'FD1187', 'FD1189', 'FD1232', 'FD1233', 'FD1234', 'FD1367', 'FD1381', 'FD1386', 'FD1398',
        'FD1400', 'FD1401', 'FD1402', 'FD1403', 'FD1404', 'FD1405', 'FD1406', 'FD1407', 'FD1369', 'FD1370',
      ],
      3: [
        'FD0143', 'FD0204', 'FD0210', 'FD0211', 'FD0362', 'FD0391', 'FD0603', 'FD0673', 'FD0732', 'FD0733', 'FD0817', 'FD0945',
        'FD0957', 'FD0958', 'FD0964', 'FD0989', 'FD1231', 'FD1379', 'FD1380', 'FD1397', 'FD1428', 'FD1429', 'FD1430',
      ],
      4: [
        'FD0748', 'FD0946', 'FD1116', 'FD1202', 'FD1203', 'FD1204', 'FD1266',
      ],
      5: [
        'FD0947', 'FD1075', 'FD1076', 'FD1077',
      ],
      };
      const SOLL = {};
      Object.keys(TAFEL).forEach(s => TAFEL[s].forEach(id => { SOLL[id] = Number(s); }));
      // Die Liste wie ausgeliefert lesen, dann den Lader der App WOERTLICH darauf anwenden:
      // `uses` wird erst dort ersetzt, und genau das soll geprueft sein.
      const fenster = {};
      vm.runInNewContext(fs.readFileSync(path.join(W, 'data', 'plants.v1.js'), 'utf8'), { window: fenster });
      const DB = fenster.DB || [];
      if (!DB.length) return { ok: false, warum: 'Artenliste leer — der Fall misst nichts' };
      const idx = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
      // Ab der Konstanten, nicht erst ab der Funktion: `GS_USES_UNGEPRUEFT` steht eine Zeile darueber und
      // waere sonst undefined — der Lader schriebe `uses: undefined` statt des Satzes.
      const a = idx.indexOf('window.GS_USES_UNGEPRUEFT =');
      const b = a < 0 ? -1 : idx.indexOf('\n};', idx.indexOf('window.gsArtenKorrigieren = function ()', a));
      if (a < 0 || b < 0) return { ok: false, warum: 'gsArtenKorrigieren nicht gefunden — der Fall kann nichts rechnen' };
      const lader = { DB: DB, console: { warn: () => {} } };
      try { vm.runInNewContext(idx.slice(a, b + 3) + '\nwindow.gsArtenKorrigieren();', { window: lader, console: lader.console }); }
      catch (e) { return { ok: false, warum: 'gsArtenKorrigieren nicht ausfuehrbar: ' + String(e.message || e).split('\n')[0] }; }

      const SATZ = 'Junge Blätter, Blüten oder Samen je nach Art verwendbar';
      const SATZ_BAUM = 'Früchte, Rinde oder Blüten je nach Art nutz- und essbar';
      const SCHUTZWORT = /pflück|pfluec|sammeln|geschützt|geschuetzt|schütz|schuetz|\bschutz\b|schonen/i;
      const nach = {}; DB.forEach(x => { if (x && SOLL[x.id] != null) nach[x.id] = x; });
      const pruefe = (x, soll) => {
        const p = [];
        const w = String(x.warning || '');
        if (!(Number(x.tox) >= soll)) p.push('Stufe ' + x.tox + ' statt mindestens ' + soll);
        if (soll >= 2 && x.toxic !== true) p.push('toxic nicht true');
        if (x.edible !== false) p.push('edible ' + x.edible);
        if (!w.trim()) p.push('ohne Warnsatz');
        else {
          if (!/icht essen/.test(w)) p.push('Warnsatz ohne „nicht essen"');
          if (w.indexOf('145') < 0) p.push('Warnsatz ohne 145');
          if (SCHUTZWORT.test(w)) p.push('Warnsatz mit Schutzwort (GS_SAISON_SCHUTZ)');
          if (/^Kein/.test(w.trim())) p.push('Warnsatz beginnt mit „Kein"');
          if (w.length > 150) p.push('Warnsatz ' + w.length + ' Zeichen');
        }
        const u = String(x.uses || '');
        if (u.indexOf(SATZ) >= 0 || u.indexOf(SATZ_BAUM) >= 0) p.push('verspricht nach dem Laden weiter eine Verwendung: „' + u.slice(0, 60) + '…"');
        if (x._unverified) p.push('gilt nach dem Laden weiter als ungeprueft');
        return p;
      };
      const f = [], fehlt = [];
      Object.keys(SOLL).sort().forEach(id => {
        const x = nach[id];
        if (!x) { fehlt.push(id); return; }
        const p = pruefe(x, SOLL[id]);
        if (p.length) f.push(id + ' ' + x.name + ' (' + x.lat + '): ' + p.join(', '));
      });
      if (fehlt.length) f.push(fehlt.length + ' Eintrag/Eintraege der Tafel fehlen in der Liste: ' + fehlt.join(' '));
      // Die Tafel und das Dokument muessen dieselben Eintraege nennen, sonst zeigt der PR etwas anderes als der Code.
      let doku = '';
      try { doku = fs.readFileSync(path.join(W, 'docs', 'GIFTSTUFEN-BUCH.md'), 'utf8'); }
      catch (e) { f.push('docs/GIFTSTUFEN-BUCH.md fehlt — ohne die Herleitung je Zeile ist keine Stufe belegt'); }
      const imDoku = new Set((doku.match(/\bFD\d{4}\b/g) || []));
      const ohneDoku = Object.keys(SOLL).filter(id => !imDoku.has(id));
      if (ohneDoku.length) f.push(ohneDoku.length + ' Eintrag/Eintraege ohne Zeile in docs/GIFTSTUFEN-BUCH.md: ' + ohneDoku.slice(0, 8).join(' '));
      // Gegenlese 29.12.2026: Das Buch nennt alte Namen. Unter dem HEUTIGEN Namen stand dieselbe Pflanze tiefer — Pestwurz 3 und 1, Robinie 3
      // und 2, Perueckenstrauch 2 und „Keine bekannten Risiken". Die dritte Spalte des Dokuments nennt den heutigen Namen.
      const binom = (s) => String(s || '').toLowerCase().replace(/(^|\s)[×x]\s/g, '$1').trim().split(/\s+/).slice(0, 2).join(' ');
      const hoechste = {}; DB.forEach(x => { if (x && x.lat) { const k = binom(x.lat); hoechste[k] = Math.max(hoechste[k] || 0, Number(x.tox) || 0); } });
      let heute = 0;
      doku.split('\n').forEach(l => {
        const m = /^\| `(FD\d+)` \| [^|]* \| ([^|]*) \| \*\*(\d)/.exec(l); if (!m) return;
        const teil = /FD\d{4}/.test(m[2]) ? (m[2].split(';').filter(t => t.indexOf(m[1]) >= 0).join(' ') || m[2]) : m[2];
        (teil.match(/[A-Z][a-zë]+ (?:[×x] )?[a-zë-]{4,}/g) || []).forEach(n => {
          const k = binom(n); if (hoechste[k] == null) return; heute++;
          if (m[1] === 'FD0660') return;   // Zwerg-Wacholder ist eine Unterart; der Wacholder selbst ist ein Gewuerz
          if (hoechste[k] < Number(m[3])) f.push(m[1] + ': ' + n + ' steht unter dem heutigen Namen auf Stufe ' + hoechste[k] + ' statt ' + m[3]);
        });
      });
      if (heute < 20) f.push('nur ' + heute + ' heutige Namen im Dokument gefunden — die Spalte hat sich geaendert, der Vergleich misst nichts');
      // Und der Lader selbst: er nimmt das Verwendungsversprechen ab Stufe 1 und bei BEIDEN Vorlagensaetzen weg.
      // Die Daten sagen es inzwischen schon selbst — diese Probe haelt den Schutz fuer den naechsten Eintrag wach.
      const probe = [
        { id: 'P1', name: 'Kraut Stufe 1', lat: 'Probe eins', tox: 1, toxic: false, warning: 'x', uses: 'Wildpflanze. ' + SATZ + '. Vor Verzehr sicher bestimmen.' },
        { id: 'P2', name: 'Baum Stufe 2', lat: 'Probe zwei', tox: 2, toxic: true, warning: 'x', uses: 'Heimischer Baum. ' + SATZ_BAUM + '. Regional wichtige Baumart.' },
        { id: 'P3', name: 'ohne Stufe', lat: 'Probe drei', tox: 0, toxic: false, warning: '', lookalike: '', uses: 'Wildpflanze. ' + SATZ + '. Vor Verzehr sicher bestimmen.' },
      ];
      const lader2 = { DB: probe, console: { warn: () => {} } };
      try { vm.runInNewContext(idx.slice(a, b + 3) + '\nwindow.gsArtenKorrigieren();', { window: lader2, console: lader2.console }); } catch (e) { f.push('Laderprobe nicht ausfuehrbar: ' + String(e.message || e).split('\n')[0]); }
      probe.slice(0, 2).forEach(x => { if (String(x.uses).indexOf(SATZ) >= 0 || String(x.uses).indexOf(SATZ_BAUM) >= 0) f.push('Laderprobe ' + x.id + ': das Verwendungsversprechen bleibt stehen („' + String(x.uses).slice(0, 50) + '…")'); });
      if (!probe[2]._unverified || String(probe[2].uses).indexOf('keine geprüfte Angabe') < 0) f.push('Laderprobe P3: ein Eintrag ohne Stufe und ohne Warnung gilt nicht mehr als ungeprueft');
      // Gegenprobe: der alte Zustand MUSS die Regel ausloesen, sonst misst sie nichts.
      const alt = { id: 'XX1', name: 'Probe', lat: 'Probe probe', tox: 0, toxic: false, edible: false, warning: '', uses: 'Wildpflanze der Schweizer Flora. ' + SATZ + '. Vor Verzehr sicher bestimmen.', _unverified: true };
      const altP = pruefe(alt, 2);
      if (altP.length < 4) f.push('Gegenprobe: der alte Zustand loest die Regel kaum aus (' + altP.join(', ') + ')');
      const mildP = pruefe({ id: 'XX2', name: 'Probe', lat: 'P p', tox: 5, toxic: true, edible: false, warning: 'Giftig: alles. Nicht sammeln. 145' }, 2);
      if (!mildP.length) f.push('Gegenprobe: ein Warnsatz mit Schutzwort und ohne „nicht essen" wird durchgelassen');
      if (f.length) return { ok: false, warum: f.length + ' Verstoss/Verstoesse: ' + f.slice(0, 6).join(' · ') + (f.length > 6 ? ' · …' : '') };
      const n3 = Object.keys(SOLL).filter(id => SOLL[id] >= 3).length;
      return { ok: true, info: Object.keys(SOLL).length + ' belegte Stufen gelesen (' + n3 + ' ab Stufe 3), jede mit Warnsatz und 145, keine mit Verwendungsversprechen · Gegenprobe: der alte Zustand loest ' + altP.length + ' Verstoesse aus' };
    },
  },
  {
    name: 'Adressen ziehen mit · jede Datei unter /data und /assets (ein Jahr immutable) hat die Pruefsumme, mit der ihre Adresse gilt — geaendert heisst: neue Adresse (?v= oder Name), dann hier nachtragen',
    lauf: async () => {
      // v33.59: `_headers` liefert /data/* und /assets/* ein Jahr `immutable`. Eine Datei, die
      // sich unter DERSELBEN Adresse aendert, erreicht wiederkehrende Nutzer nie — auch der
      // Install eines neuen Workers liest sie aus dem HTTP-Cache. Das Changelog-Archiv traegt
      // deshalb ?v=<GS_VERSION>; fuer alles andere ist diese Tabelle der Ausloeser.
      const crypto = require('crypto');
      const W = path.join(__dirname, '..');
      const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(W, f))).digest('hex').slice(0, 16);
      const familie = (d) => {
        const h = crypto.createHash('sha256');
        fs.readdirSync(path.join(W, d)).filter(n => !/^LICENSE/.test(n) && fs.statSync(path.join(W, d, n)).isFile()).sort()
          .forEach(n => h.update(n + ':' + sha(d + '/' + n) + '\n'));
        return h.digest('hex').slice(0, 16);
      };
      const TAFEL = [
        ['data/plants.v1.js', '070afb0ba66261a0', 'data/plants.v1.js?v=25'],
        ['data/artfotos.v1.js', 'c8499b7b4172308d', 'data/artfotos.v1.js?v=2'],   // docs/ARTENFOTOS-V1.md
        ['assets/leaflet.js', 'db49d009c841f5ca', '/assets/leaflet.js'],
        ['assets/leaflet.css', 'a783710282418482', '/assets/leaflet.css'],
        ['assets/three.min.js', '9274bbcec8d96168', '/assets/three.min.js'],
        ['assets/fonts/', 'ed100ee5cbb55bdb', 'assets/fonts/'],
        ['assets/icons/', '9c766ffbe7e9d2a8', 'assets/icons/'],
        ['assets/leaflet-images/', '75565fe18566449e', 'assets/leaflet-images/'],
        ['assets/atelier/1/', 'ddc530562e69d9d1', 'assets/atelier/1/'],   // docs/ATELIER.md: jede Aenderung bekommt einen neuen Ordner
        ['assets/tauhain/1/', 'c1099a4ddb1bd170', '/assets/tauhain/1/'],   // docs/tauhain/: jede Aenderung bekommt einen neuen Ordner
        ['assets/pdfjs/4.0.379/', '4f120dde84ade124', 'assets/pdfjs/4.0.379/'],   // npm pdfjs-dist@4.0.379 (Apache-2.0)
      ];
      const code = fs.readFileSync(path.join(W, 'index.html'), 'utf8') + fs.readFileSync(path.join(W, 'sw.js'), 'utf8');
      const f = [];
      TAFEL.forEach(([d, soll, adr]) => {
        const ist = d.endsWith('/') ? familie(d.slice(0, -1)) : sha(d);
        if (ist !== soll) f.push(d + ' geaendert (' + ist + ' statt ' + soll + ') unter derselben Adresse ' + adr + ' — ?v= erhoehen bzw. neuen Namen vergeben (index.html UND sw.js), dann die Pruefsumme hier nachtragen');
        if (code.indexOf(adr) < 0) f.push('Adresse ' + adr + ' steht nicht mehr im Code — Tafel nachziehen');
      });
      // Und nichts unter /data oder /assets ohne Eintrag (ausser dem Archiv, das mit der Version laeuft).
      const bekannt = TAFEL.map(t => t[0]);
      ['data', 'assets'].forEach(d => fs.readdirSync(path.join(W, d)).forEach(n => {
        const rel = d + '/' + n + (fs.statSync(path.join(W, d, n)).isDirectory() ? '/' : '');
        if (rel === 'data/releases.v1.js') return;
        // Lizenztexte laedt die App nicht (wie in `familie` oben): sie brauchen keine Adresse im Code.
        // Dass sie im APK liegen, haelt apk_check B6 — byte-gleich mit dem Repo.
        if (/^LICENSE/.test(n)) return;
        if (!bekannt.some(b => b === rel || (rel.endsWith('/') && b.indexOf(rel) === 0))) f.push(rel + ' ohne Eintrag in der Tafel');
      }));
      const idx = fs.readFileSync(path.join(W, 'index.html'), 'utf8');
      if (!/sc\.src = 'data\/releases\.v1\.js\?v=' \+ encodeURIComponent\(/.test(idx)) f.push('das Changelog-Archiv wird nicht mit der laufenden Version geladen');
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: TAFEL.length + ' Eintraege, jede Pruefsumme gilt · Archiv laeuft mit ?v=<GS_VERSION>' };
    },
  },
  {
    name: 'pdf.js nur bei Bedarf · selbst gehostet (v33.59), beim Start keine Anfrage, kein statisches <script> und kein Precache im Service Worker; _gsPdfjsLaden holt es beim ersten PDF genau einmal und sagt ehrlich, wenn es nicht kommt',
    lauf: async () => {
      const f = [];
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
      if (/<script[^>]+src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js/.test(idx)) f.push('statisches <script src=…pdf.min.mjs> beim Start');
      if (/<script type="module">[\s\S]{0,400}pdf\.min\.mjs/.test(idx)) f.push('Modul-Block importiert pdf.js beim Start');
      if (!/window\._gsPdfjsLaden = async function/.test(idx)) f.push('_gsPdfjsLaden fehlt');
      const ext = idx.slice(idx.indexOf('async function extractPdfText('), idx.indexOf('async function extractPdfText(') + 400);
      if (!/await window\._gsPdfjsLaden\(\)/.test(ext)) f.push('extractPdfText wartet nicht auf _gsPdfjsLaden');
      const shell = sw.slice(sw.indexOf('SHELL_URLS'), sw.indexOf('];', sw.indexOf('SHELL_URLS')));
      if (/pdf\.min\.mjs/.test(shell)) f.push('sw.js laedt pdf.js beim Install vor');
      // v33.59: umgekehrt — der Worker reicht cdnjs NICHT mehr durch (sein fetch() lief gegen
      // connect-src und scheiterte); pdf.js holt der Browser unter script-src der Seite.
      const kachel = (sw.match(/const KACHEL_HOSTS = \[([\s\S]*?)\];/) || ['', ''])[1];
      if (!kachel) f.push('sw.js ohne KACHEL_HOSTS — wer entscheidet, was der Worker fremd abfaengt?');
      if (/cdnjs/.test(kachel)) f.push('sw.js faengt cdnjs ab — sein fetch() scheitert an connect-src');
      // Gemessen: die App ist gebootet (der Pruefstand hat sie geladen) — wie viele Anfragen gingen an cdnjs?
      // v33.59: pdf.js liegt unter assets/pdfjs/ — gezaehlt wird die Anfrage dorthin, und an cdnjs geht nie eine.
      const istPdf = (u) => /assets\/pdfjs\/[\d.]+\/pdf\.min\.mjs/.test(u);
      const vorher = __anfragen.filter(istPdf).length;
      const r = await __seite.evaluate(async () => {
        const o = { vorLib: !!window._pdfjsLib };
        try { await window._gsPdfjsLaden(); o.fehler = null; } catch (e) { o.fehler = String(e && e.message); }
        try { await window._gsPdfjsLaden(); } catch (_) {}
        o.nachLib = !!window._pdfjsLib;
        // v33.59: die Datei liegt jetzt im Repo — ob file:// ein Modul laedt, ist Sache des
        // Browsers. Die EHRLICHKEIT wird deshalb an einer Adresse gemessen, die es nicht gibt.
        const echt = { url: window._gsPdfjsUrl, lib: window._pdfjsLib };
        window._pdfjsLib = null; window._gsPdfjsLadenLauf = null; window._gsPdfjsUrl = 'assets/pdfjs/0.0.0/fehlt.min.mjs';
        try { await window._gsPdfjsLaden(); o.fehlerOhne = null; } catch (e) { o.fehlerOhne = String(e && e.message); }
        window._gsPdfjsUrl = echt.url; window._pdfjsLib = echt.lib; window._gsPdfjsLadenLauf = null;
        return o;
      });
      const nachher = __anfragen.filter(istPdf).length;
      if (vorher !== 0) f.push('beim Start ' + vorher + ' Anfrage(n) an pdf.js');
      if (__anfragen.some(u => /cdnjs\.cloudflare\.com/.test(u))) f.push('eine Anfrage ging an cdnjs');
      if (r.vorLib) f.push('_pdfjsLib schon beim Start da');
      // Der Pruefstand blockt jedes Netz: der Import scheitert — und die Meldung muss das sagen, nicht „nicht geladen" nach 500 ms Warten
      if (!r.nachLib && !/pdf\.js konnte nicht geladen werden/.test(String(r.fehler))) f.push('weder geladen noch ehrlich: ' + JSON.stringify(r.fehler));
      if (!r.fehlerOhne || !/pdf\.js konnte nicht geladen werden/.test(r.fehlerOhne)) f.push('Fehlertext ohne Datei: ' + JSON.stringify(r.fehlerOhne));
      if (nachher - vorher < 1) f.push('bei Bedarf keine Anfrage an assets/pdfjs (' + (nachher - vorher) + ')');
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'Start: 0 Anfragen an pdf.js, 0 an cdnjs · kein <script>, kein Precache · bei Bedarf ' + (nachher - vorher) + ' Anfrage(n), ' + (r.nachLib ? 'geladen' : 'unter file:// nicht ladbar') + ' · ohne Datei ehrlich: „' + r.fehlerOhne.slice(0, 40) + '…"' };
    },
  },
  {
    name: 'C5 · console.gsRestore() gibt es wirklich: in Produktion sind log/debug/info/warn still, der Aufruf holt sie zurück (error war nie still) — und kein Kommentar verspricht einen Helfer, den es nicht gibt',
    lauf: async () => {
      const f = [];
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      if (!/console\.gsRestore = function/.test(idx)) f.push('console.gsRestore wird nicht definiert');
      const r = await __seite.evaluate(() => {
        // Der Pruefstand laeuft im Produktionsmodus (kein gs_debug) — dort sind die vier still.
        // Gemessen wird die IDENTITAET gegen die aufgehobenen Originale, nicht der Quelltext
        // der Funktion: ein `toString()`-Vergleich haelt jede fremde Huelle fuer „still".
        const o = window._gsConsoleOrig || {};
        const hatOriginale = ['log', 'debug', 'info', 'warn'].every(k => typeof o[k] === 'function');
        const nichtStill = ['log', 'debug', 'info', 'warn'].filter(k => console[k] === o[k]);
        const stillVorher = 4 - nichtStill.length;
        const errorStill = console.error !== o.error && typeof o.error === 'function';
        const rueck = (typeof console.gsRestore === 'function') ? console.gsRestore() : null;
        const wiederDa = ['log', 'debug', 'info', 'warn'].filter(k => console[k] === o[k]);
        // aufräumen: wieder stilllegen, damit die folgenden Fälle dieselbe Lage sehen
        if (!window._gsDevMode) ['log', 'debug', 'info', 'warn'].forEach(k => { console[k] = function () {}; });
        return { stillVorher, nichtStill, hatOriginale, errorStill, rueck, wiederDa: wiederDa.length, dev: !!window._gsDevMode };
      });
      if (r.dev) return { ok: true, info: 'Dev-Modus — in Produktion greift die Stilllegung; hier nichts zu messen' };
      if (r.stillVorher !== 4) f.push('nicht alle vier still: ' + r.stillVorher + '/4 (noch original: ' + (r.nichtStill || []).join(',') + ')');
      if (!r.hatOriginale) f.push('_gsConsoleOrig unvollständig');
      if (r.errorStill) f.push('console.error ist still — Fehler sähe niemand');
      if (r.rueck !== true) f.push('gsRestore() liefert ' + JSON.stringify(r.rueck));
      if (r.wiederDa !== 4) f.push('nach dem Aufruf nur ' + r.wiederDa + '/4 zurück');
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'vier still, error nicht · _gsConsoleOrig vollständig · gsRestore() → alle vier wieder original' };
    },
  },
  {
    name: 'Optimistische Anzeige · das Herz nimmt zurück, was der Server ablehnt — und übernimmt SEINE Zahl, wenn er zustimmt (auch wenn sie von der Schätzung abweicht); dasselbe für die Achievement-Vitrine',
    lauf: async () => {
      const f = [];
      const r = await __seite.evaluate(async () => {
        const o = {};
        const echtSb = window.sbFetch, echtReq = window.gsRequire, echtToast = window.gsToast;
        const toasts = [];
        window.gsRequire = () => true;
        window.gsToast = (m) => { toasts.push(typeof m === 'string' ? m : (m && (m.body || m.title)) || ''); };
        // Ein Beitrag im Feed — socialPosts ist ein Skript-Bereichs-Name, NICHT auf window (v32.24)
        socialPosts = [{ id: 'p-opt-1', author_name: 'Anna', content: 'Test', likes: 7, liked: false, created_at: new Date().toISOString(), type: 'post' }];
        try { renderSocialFeed(); } catch (_) {}
        const holen = () => { const p = socialPosts[0]; return { liked: !!p.liked, likes: p.likes }; };

        // (a) Server sagt JA — und nennt eine ANDERE Zahl als die Schätzung (zwei Liker gleichzeitig)
        window.sbFetch = async () => ({ data: { liked: true, likes: 12 }, error: null });
        await toggleLike('p-opt-1');
        o.ja = holen();

        // (b) Server LEHNT AB — der Zustand muss zurück und es muss gesagt werden
        const vorAblehnung = holen();
        window.sbFetch = async () => ({ data: null, error: { message: 'new row violates row-level security policy for table "post_likes"', status: 403 } });
        toasts.length = 0;
        await toggleLike('p-opt-1');
        o.nein = holen(); o.neinVorher = vorAblehnung; o.neinToast = toasts.join(' | ');

        // (c) Netzfehler — dasselbe
        window.sbFetch = async () => ({ data: null, error: { message: 'Failed to fetch', status: 0 } });
        toasts.length = 0;
        await toggleLike('p-opt-1');
        o.netz = holen(); o.netzToast = toasts.join(' | ');

        // (d) Die Achievement-Vitrine: Ablehnung nimmt die Auswahl zurück
        window._gsAchOverview = [{ slug: 'erste-pflanze', unlocked: true }];
        window._gsAchShowcase = [];
        let gezeichnet = 0;
        window._gsAchRenderMine = function () { gezeichnet++; };
        window.sbFetch = async () => ({ data: null, error: { message: 'permission denied', status: 403 } });
        toasts.length = 0;
        try { window.gsAchToggleShowcase ? window.gsAchToggleShowcase(0) : (window._gsAchShowcaseToggle && window._gsAchShowcaseToggle(0)); } catch (e) { o.vitrineFehler = e.message; }
        await new Promise(res => setTimeout(res, 150));
        o.vitrine = { auswahl: (window._gsAchShowcase || []).slice(), toast: toasts.join(' | '), gezeichnet };

        // (e) Die Vitrine sagt Nein OHNE Fehler. `fn_achievements_showcase_set`
        //     gibt `boolean` zurueck und antwortet bei fehlender Anmeldung mit
        //     `false` (live nachgelesen, 08.09.2026) — wer nur `error` prueft,
        //     haelt genau diese Ablehnung fuer einen Erfolg.
        window._gsAchShowcase = [];
        window.sbFetch = async () => ({ data: false, error: null });
        toasts.length = 0;
        try { window.gsAchToggleShowcase(0); } catch (e) { o.stillFehler = e.message; }
        await new Promise(res => setTimeout(res, 150));
        o.vitrineStill = { auswahl: (window._gsAchShowcase || []).slice(), toast: toasts.join(' | ') };

        // (f) Und die Gegenrichtung: ein echtes Ja darf NICHT zurueckgenommen werden.
        window._gsAchShowcase = [];
        window.sbFetch = async () => ({ data: true, error: null });
        toasts.length = 0;
        try { window.gsAchToggleShowcase(0); } catch (_) {}
        await new Promise(res => setTimeout(res, 150));
        o.vitrineJa = { auswahl: (window._gsAchShowcase || []).slice(), toast: toasts.join(' | ') };

        window.sbFetch = echtSb; window.gsRequire = echtReq; window.gsToast = echtToast;
        return o;
      });
      if (!r.ja || r.ja.liked !== true || r.ja.likes !== 12) f.push('Server-Ja: Zahl nicht übernommen — ' + JSON.stringify(r.ja) + ' (erwartet liked=true, likes=12)');
      if (!r.nein || r.nein.liked !== r.neinVorher.liked || r.nein.likes !== r.neinVorher.likes) f.push('Ablehnung nicht zurückgenommen: ' + JSON.stringify(r.nein) + ' statt ' + JSON.stringify(r.neinVorher));
      if (!/Nicht gespeichert/.test(r.neinToast || '') || /row-level/.test(r.neinToast || '')) f.push('Ablehnung ohne verständliche Meldung: ' + JSON.stringify(r.neinToast));
      if (!r.netz || r.netz.liked !== r.neinVorher.liked) f.push('Netzfehler nicht zurückgenommen: ' + JSON.stringify(r.netz));
      if (!/Verbindung/.test(r.netzToast || '')) f.push('Netzfehler ohne Meldung: ' + JSON.stringify(r.netzToast));
      if (r.vitrine && (r.vitrine.auswahl.length !== 0 || !/nicht gespeichert/i.test(r.vitrine.toast || ''))) f.push('Vitrine: ' + JSON.stringify(r.vitrine));
      if (!r.vitrineStill || r.vitrineStill.auswahl.length !== 0 || !/nicht gespeichert/i.test(r.vitrineStill.toast || ''))
        f.push('Vitrine · Nein ohne Fehler (data:false) durchgewinkt: ' + JSON.stringify(r.vitrineStill));
      if (!r.vitrineJa || r.vitrineJa.auswahl.length !== 1 || r.vitrineJa.toast)
        f.push('Vitrine · echtes Ja zurückgenommen oder kommentiert: ' + JSON.stringify(r.vitrineJa));
      // Und der Deckel dazu, statisch: `sbFetch` hat KEIN `throw` — jede Zeile
      // `sbFetch(…).catch(…)` ist damit von Bauart tot. Sie liest sich wie ein
      // Rettungsweg und ist keiner; zwei der neun trugen sogar ein
      // `console.warn`, das nie erschien.
      const quelle = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const zu = (t, i) => { let d = 0, j = i, q = null;
        for (; j < t.length; j++) { const c = t[j];
          if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; }
          else if (c === '"' || c === "'" || c === '`') q = c;
          else if (c === '(') d++;
          else if (c === ')') { d--; if (!d) return j; } }
        return -1; };
      const tote = [];
      for (const m of quelle.matchAll(/sbFetch\s*\(/g)) {
        const e = zu(quelle, m.index + m[0].length - 1);
        if (e > 0 && /^\s*\.\s*catch\s*\(/.test(quelle.slice(e + 1, e + 40)))
          tote.push(quelle.slice(0, m.index).split('\n').length);
      }
      const sbStart = quelle.indexOf('async function sbFetch(path, opts) {');
      const sbEnde = quelle.indexOf('\nasync function', sbStart + 10);
      const wuerfe = (quelle.slice(sbStart, sbEnde > 0 ? sbEnde : sbStart + 4000).match(/\bthrow\b/g) || []).length;
      if (tote.length) f.push('tote .catch() auf sbFetch (es wirft nicht): Zeile ' + tote.join(', '));
      if (wuerfe) f.push('sbFetch wirft doch (' + wuerfe + '× throw) — dann ist die Regel falsch, nicht der Code');
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'Ja → Server-Zahl 12 statt geschätzter 8 · Nein → zurück auf ' + JSON.stringify(r.neinVorher) + ' + „' + String(r.neinToast).slice(0, 40) + '…" · Netz → zurück + Verbindungs-Satz · Vitrine → zurück bei Fehler UND bei data:false, still bei data:true · 0 tote .catch() auf sbFetch (0× throw darin)' };
    },
  },
  {
    // v32.89 — die Luecke, die die STATISCHE Suche von B8 nicht sehen kann:
    // eine rohe Meldung, die ueber ein FELD (`grund`) zwei Spruenge weit bis
    // in einen Toast reist. Gefunden, indem der Fall hergestellt wurde.
    name: 'B8b · ein Programmierfehler reist nicht ueber ein Feld auf den Bildschirm: `grund` ist ein Satz, und _gsFehlerText laesst keinen TypeError durch',
    lauf: async () => {
      const f = [];
      // 1 · Statisch: kein `grund` baut mehr eine Rohmeldung zusammen.
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const roh = [];
      idx.split('\n').forEach((z, i) => {
        if (z.trim().startsWith('//')) return;
        if (/grund:\s*'Fehler:\s*'\s*\+/.test(z)) roh.push((i + 1) + ': ' + z.trim().slice(0, 70));
      });
      if (roh.length) f.push(roh.length + '× `grund: \'Fehler: \' + …`: ' + roh.slice(0, 2).join(' | '));

      const r = await __seite.evaluate(async () => {
        const t = window._gsFehlerText;
        if (typeof t !== 'function') return { fehlt: true };
        const o = {};
        // 2 · Die Uebersetzung: ein Programmierfehler wird ein Satz, aber ein
        //     Netzfehler bleibt ein Netzfehler (er ist AUCH ein TypeError —
        //     die Reihenfolge der Zweige entscheidet, und das misst dieser Fall).
        o.typeError = t(new TypeError("Cannot read properties of null (reading 'find')"));
        o.refError  = t(new ReferenceError('foo is not defined'));
        o.netz      = t(new TypeError('Failed to fetch'));
        o.eigen     = t({ message: 'Kein Gerät gewählt.' });   // eigener Satz darf durch
        // 3 · Der ECHTE Weg bis in den Toast. Gebrochen wird eine
        //     ABHAENGIGKEIT, nicht die zu pruefende Funktion — ein Stub, der
        //     `gsWetterGeraetAbgleich` ersetzt, misst den Stub.
        const toasts = [];
        const echtToast = window.gsToast, echtGer = window.gsGeraete, echtRender = window._gsMwRender;
        window.gsToast = (txt) => { toasts.push(String(txt)); };
        try {
          localStorage.setItem('gs_weather_cache', JSON.stringify({ data: { hourly: { time: ['2026-09-08T10:00'], temperature_2m: [17] } } }));
          localStorage.removeItem('gs_wetter_geraet_aus');
          window.gsGeraete = () => null;        // .find() darauf wirft
          window._gsMwRender = () => {};        // haengt an derselben Quelle
          _gsMwWetterEin();
        } finally {
          window.gsToast = echtToast; window.gsGeraete = echtGer; window._gsMwRender = echtRender;
        }
        o.toast = toasts.join(' | ');
        return o;
      });
      if (r.fehlt) return { ok: false, warum: '_gsFehlerText fehlt' };
      if (!/schiefgelaufen/.test(r.typeError)) f.push('TypeError bleibt roh: „' + r.typeError + '"');
      if (!/schiefgelaufen/.test(r.refError))  f.push('ReferenceError bleibt roh: „' + r.refError + '"');
      if (!/Verbindung/.test(r.netz))          f.push('ein Netzfehler wurde zum Programmfehler: „' + r.netz + '"');
      if (r.eigen !== 'Kein Gerät gewählt.')   f.push('ein eigener Satz kommt nicht mehr durch: „' + r.eigen + '"');
      if (!r.toast)                            f.push('der Weg bis in den Toast wurde nicht ausgeloest — der Fall misst nichts');
      else {
        if (/Cannot read|is not defined|undefined \(reading/.test(r.toast)) f.push('roh im Toast: „' + r.toast + '"');
        if (!/schiefgelaufen/.test(r.toast))                                f.push('der Toast sagt nichts Verstaendliches: „' + r.toast + '"');
      }
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: '0× rohes `grund` · TypeError/ReferenceError → Satz · Netz bleibt Netz · eigener Satz durch · Toast: „' + r.toast.slice(0, 60) + '…"' };
    },
  },
  {
    // v32.97 — der erste Fall aus der Klasse OHNE_EINSTIEG (v32.96), der sich
    // als echter Defekt herausgestellt hat. `gsBattleClose` gab es seit jeher,
    // gerufen hat es niemand. Gemessen wird die WIRKUNG, nicht der Aufruf:
    // laeuft der Zaehler nach dem Schliessen weiter, dann antwortet er fuer
    // den Spieler (Zeitablauf = falsch), reisst das Fenster wieder auf und
    // schickt die Runde am Ende als verloren an den Server.
    name: 'B10 · Ein geschlossenes Battle antwortet nicht mehr für den Spieler — und reisst das Fenster nicht wieder auf',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        if (typeof gsBattleStartPlay !== 'function') return { fehlt: 'gsBattleStartPlay' };
        const gesendet = [];
        const eSb = window.sbFetch;
        // setInterval abfangen: der Rueckruf wird von Hand gefeuert, damit der
        // Fall nicht an der Uhr haengt (v32.61: eine Frist, die die Uhr fragt,
        // ist eine Annahme darueber, dass die Uhr laeuft).
        const eInt = window.setInterval, eClear = window.clearInterval;
        let cb = null, id = 0, lebt = {};
        window.setInterval = function (fn) { cb = fn; id++; lebt[id] = true; return id; };
        window.clearInterval = function (i) { if (lebt[i]) delete lebt[i]; if (!Object.keys(lebt).length) cb = null; };
        try {
          window.sbFetch = async function (pfad, opts) { gesendet.push(String(pfad)); return { data: [{}] }; };
          const fragen = [1, 2, 3].map(n => ({ q: 'Frage ' + n, options: ['a', 'b', 'c', 'd'], correct_idx: 0 }));
          gsBattleStartPlay('b-test', 'challenger', fragen);
          // gsBattleStartPlay zeigt nur das Intro; den Zaehler startet erst der
          // Knopf „▶ Los geht's" (onclick=gsBattleRenderRound). Ohne diesen
          // Schritt misst der Fall eine Runde, die nie begonnen hat.
          gsBattleRenderRound();
          const m = document.getElementById('gs-nl-modal');
          const aufNachStart = !!(m && m.classList.contains('open'));
          const zaehlerLaeuft = typeof cb === 'function';

          // Der Spieler schliesst das Fenster.
          closeModal('gs-nl-modal');
          const zuNachSchliessen = !(m && m.classList.contains('open'));

          // 31 Sekunden vergehen lassen — mehr als die 30-s-Frist einer Runde,
          // und das dreimal, damit auch die Folgefragen durchlaufen wuerden.
          const vorher = gesendet.length;
          for (let i = 0; i < 100 && cb; i++) { try { cb(); } catch (_) {} }

          const wiederAuf = !!(m && m.classList.contains('open'));
          const abgeschickt = gesendet.slice(vorher).filter(x => /quiz_battle_submit/.test(x));
          const antworten = (window._gsBattle && window._gsBattle.answers) ? window._gsBattle.answers.length : 0;
          return { aufNachStart, zaehlerLaeuft, zuNachSchliessen, wiederAuf,
                   abgeschickt: abgeschickt.length, antworten, zustandWeg: !window._gsBattle };
        } finally {
          window.sbFetch = eSb; window.setInterval = eInt; window.clearInterval = eClear;
          window._gsBattle = null;
          try { closeModal('gs-nl-modal'); } catch (_) {}
        }
      });
      if (r.fehlt) return { ok: false, warum: r.fehlt + ' fehlt' };
      // Zuerst: hat der Fall ueberhaupt etwas hergestellt?
      if (!r.aufNachStart) return { ok: false, warum: 'das Battle-Fenster ging gar nicht auf — der Fall misst nichts' };
      if (!r.zaehlerLaeuft) return { ok: false, warum: 'kein Zaehler gestartet — der Fall misst nichts' };
      if (!r.zuNachSchliessen) return { ok: false, warum: 'closeModal hat das Fenster nicht geschlossen — der Fall misst nichts' };
      const f = [];
      if (r.wiederAuf) f.push('das geschlossene Fenster ging von selbst wieder auf');
      if (r.antworten) f.push(r.antworten + ' Antwort(en) fuer den Spieler eingetragen, nachdem er zu hatte');
      if (r.abgeschickt) f.push(r.abgeschickt + '× an fn_quiz_battle_submit geschickt');
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'Fenster bleibt zu · 0 Antworten fuer den Spieler · 0 Uebertragungen · Zustand ' + (r.zustandWeg ? 'geraeumt' : 'steht noch') };
    },
  },
  {
    // v32.98 — Nachtrag zu B10. Nachdem der Battle-Zaehler weiterlief, weil ihn
    // niemand anhielt: gilt das noch irgendwo? Alle 34 setInterval-Stellen
    // durchgezaehlt — fuenf haben KEIN clearInterval, aber alle fuenf sind
    // Einmal-Waechter fuer die ganze Laufzeit (`if (X) return`, `if (!X)`),
    // also richtig gebaut. Der Fall haelt genau das fest: ein Intervall muss
    // ENTWEDER abgeraeumt werden koennen ODER gegen Doppelstart gesichert sein.
    // Sonst stapeln sich Kopien bei jedem Oeffnen — die stille Variante des
    // Battle-Fehlers.
    name: 'B11 · Jedes Intervall wird entweder abgeräumt oder ist gegen Doppelstart gesichert',
    lauf: async () => {
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const zeilen = idx.split('\n');
      const ohneBeides = [];
      const gezaehlt = new Set();
      zeilen.forEach((z, i) => {
        if (z.trim().startsWith('//')) return;
        const m = z.match(/([A-Za-z_$][\w$.]*)\s*=\s*setInterval\s*\(/);
        if (!m) return;
        const h = m[1];
        if (gezaehlt.has(h)) return;
        gezaehlt.add(h);
        const esc = h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // (a) wird es irgendwo abgeraeumt?
        const raeumt = new RegExp('clearInterval\\s*\\(\\s*' + esc).test(idx);
        // (b) steht ueber der Zuweisung ein Einmal-Waechter? (bis 25 Zeilen hoch,
        //     denn der Waechter sitzt oft am Kopf der umschliessenden Funktion)
        const oben = zeilen.slice(Math.max(0, i - 25), i).join('\n');
        const kurz = h.replace(/^window\./, '');
        const kEsc = kurz.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Ein Waechter ist eine BEDINGUNG, die den Namen prueft — er muss nicht
        // direkt hinter der Klammer stehen: `if (!window._gsWStackReduce &&
        // !window._gsWStackTimer)` testet erst etwas anderes. Gesucht wird
        // deshalb eine `if`-Zeile oberhalb, die den Namen (oder einen
        // `…Setup`-Merker) nennt.
        const waechter = oben.split('\n').some(zz => /\bif\s*\(/.test(zz) &&
          (new RegExp('(window\\.)?' + kEsc + '\\b').test(zz) || /[A-Za-z_$][\w$.]*Setup\b/.test(zz)));
        if (!raeumt && !waechter) ohneBeides.push((i + 1) + ': ' + h);
      });
      if (ohneBeides.length) {
        return { ok: false, warum: ohneBeides.length + ' Intervall(e) ohne clearInterval UND ohne Doppelstart-Sperre: ' + ohneBeides.slice(0, 5).join(' | ') };
      }
      return { ok: true, info: gezaehlt.size + ' benannte Intervalle · jedes abgeräumt oder einmal-gesichert' };
    },
  },
  {
    // v33.59 (Austausch-Runde, klassen-i2): TABELLE[x.feld] schlaegt in der Prototypkette nach —
    // fuer 'constructor' / 'toString' liefert eine feste Tabelle eine FUNKTION (truthy), und auf
    // dem Bildschirm steht Funktions-Quelltext (v33.00 it.bold, v33.59 EMOJI[kategorie], danach
    // gsHomeRenderTopPicks mit CAT_EMOJIS[l.category]). Gesucht wird die BAUFORM: eine Tabelle
    // in Grossbuchstaben oder ein Objekt-Literal, nachgeschlagen mit einem FELD. Wer ein Feld aus
    // Server-, KI- oder Fremddaten nachschlaegt, nimmt _gsNachschlag(tab, k, rueckfall); was hier
    // bleibt, steht namentlich mit Grund in der Liste. Grenze: ein Schluessel in einer einfachen
    // Variablen (TAB[k]) und eine kleingeschriebene Tabelle (m[x.y]) sieht die Suche nicht.
    name: 'Prototypkette · keine Tabelle wird mit einem Feld aus fremder Hand nachgeschlagen — jede verbliebene Stelle steht mit Grund in der Liste',
    lauf: async () => {
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      // Schluessel: der Treffer, wie er im Quelltext steht → Grund.
      const BEWUSST = {
        'WMO_ICONS[cw.weathercode]': 'Wettercode-ZAHL von Open-Meteo; Rueckfall 🌡️',
        'GS_TRAINING_INTERVALLE[k.b]': 'eigene Leitner-Box (Zahl 1–5), von gsTrainingBuchen gesetzt',
        // v33.72: die vier *_TEMPLATES[sp.cat]-Nachschlaege gibt es nicht mehr — die
        // Fuellfunktionen hatten keinen Aufrufer und sind entfernt (statik_check S5).
        'GS_WETTER_GRENZEN[a.k]': 'a aus einer festen Liste daneben',
        'GS_FARBE_HEX[f.name]': 'f aus der eigenen Farbmessung (gsBildFarben), Namen aus derselben Tabelle',
        'PFLANZ_BODEN_INFO[plant.name]': 'Offline-Chat, plant aus PLANT_DB im Code',
        'BODENTYPEN[info.idealBoden]': 'info aus PFLANZ_BODEN_INFO im Code',
        'MOON_TYPES[moon.type]': 'moon aus der eigenen Mondrechnung',
        'MOON_TYPES[m.type]': 'm aus der eigenen Mondrechnung',
        'FARM_CROPS[plot.crop]': 'eigener Hof (gs_farm), crop nur ueber FARM_CROPS gepflanzt; Rueckfall ?.growMinutes || 5',
        'GS_ADM_AKTIONEN[r.key]': 'r.key ist der Schluessel, mit dem _gsAdmTun gerufen wurde',
        '}[p.mondtyp]': 'p aus PLANT_DB im Code',
      };
      // ohne ganze Kommentarzeilen und ohne den Changelog (er beschreibt die Sache und enthaelt sie)
      const a = idx.indexOf('window.GS_RELEASES = ['), b = a >= 0 ? idx.indexOf('\n];', a) : -1;
      const text = (a >= 0 && b > a) ? idx.slice(0, a) + '\n'.repeat(idx.slice(a, b).split('\n').length - 1) + idx.slice(b) : idx;
      const funde = [], gesehen = new Set();
      // (kl, 24.11.2026): auch Tabellen mit Unterstrich vorn (`_GS_TB_EMOJI[e.cat]`, `_GS_LINA_LICHT[g.light]`) — das
      // alte Muster begann mit \b[A-Z] und sah keine davon: zwölf Nachschläge, vier mit einem Schlüssel aus Cloud oder Backup.
      const muster = [/(?<![\w$])_?[A-Z][A-Z0-9_]{2,}\[[\w$]+(?:\.[\w$]+)+\]/g, /\}\)?\[[\w$]+(?:\.[\w$]+)+\]/g];
      text.split('\n').forEach((z, i) => {
        const t = z.trim(); if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
        muster.forEach(re => { (z.match(re) || []).forEach(m => {
          const k = m.replace(/^\}\)?/, '}'); gesehen.add(k);
          if (!Object.prototype.hasOwnProperty.call(BEWUSST, k)) funde.push((i + 1) + ': ' + m);
        }); });
      });
      // Die Grenze der Suche (TAB[k] mit einfacher Variable) an der groessten Tabelle dieser Art
      // geschlossen: TASK_DEFS[k] mit k aus p.tasks steht an rund zwanzig Stellen. In der laufenden
      // App eine Pflanze mit der Aufgabe 'constructor' — sie darf in „faellig" nicht erscheinen.
      const lebend = await __seite.evaluate(() => {
        const pl = { id: 'proto-probe', name: 'Probe', tasks: { constructor: { active: true, intervalDays: 1, lastDone: null } } };
        myPlants.push(pl);
        try { return gsGetDueTasks().filter(x => x && x.plant === pl).map(x => String(x.key) + ':' + String(x.def && x.def.name)); }
        finally { myPlants.splice(myPlants.indexOf(pl), 1); }
      });
      if (lebend.length) return { ok: false, warum: 'Aufgabe „constructor" aus p.tasks erscheint als fällig: ' + lebend.join(', ') + ' — TASK_DEFS[k] trifft die Prototypkette' };
      // (kl): dieselbe Probe an Linas Garten-Zeile — Licht und Boden eines Gartens kommen aus Cloud oder Backup
      const garten = await __seite.evaluate(() => {
        if (typeof _gsLinaGaertenZeile !== 'function' || !Array.isArray(gardens)) return { fehlt: true };
        const g = { id: 'proto-garten', name: 'Probe', light: 'constructor', soil: '__proto__' }, h = { id: 'proto-garten-2', name: 'Probe 2', light: 'full_sun', soil: 'loam' };
        gardens.unshift(g, h);
        try { return { text: String(_gsLinaGaertenZeile() || '') }; }
        finally { gardens.splice(gardens.indexOf(g), 1); gardens.splice(gardens.indexOf(h), 1); }
      });
      if (garten.fehlt) return { ok: false, warum: '_gsLinaGaertenZeile oder gardens fehlt — die Probe misst nichts' };
      if (/native code|function |\[object/.test(garten.text)) return { ok: false, warum: 'Linas Garten-Zeile zeigt für Licht „constructor"/Boden „__proto__": „' + garten.text.slice(0, 160) + '"' };
      if (!/Probe 2 \[[^\]]*volle Sonne, lehmig\]/.test(garten.text)) return { ok: false, warum: 'die Gegenrichtung fehlt: der Garten mit „full_sun"/„loam" steht nicht als „volle Sonne, lehmig" in der Zeile („' + garten.text.slice(0, 200) + '") — die Probe misst nichts' };
      const ueberholt = Object.keys(BEWUSST).filter(k => !gesehen.has(k));
      if (funde.length) return { ok: false, warum: funde.length + ' Nachschlag(e) an _gsNachschlag vorbei, ohne Grund in der Liste: ' + funde.slice(0, 8).join(' | ') };
      if (ueberholt.length) return { ok: false, warum: 'Eintraege ohne Treffer (ueberholt, aus der Liste nehmen): ' + ueberholt.join(', ') };
      const n = (idx.match(/_gsNachschlag\(/g) || []).length - 1;
      return { ok: true, info: gesehen.size + ' Bauformen gesehen · alle mit Grund in der Liste · _gsNachschlag ' + n + '× gerufen' };
    },
  },
  {
    // Gesamtpruefung g1 (#3): v33.59 hob die Fuellungen „Gepflanzt" (#558b2f → #33691e) und
    // „Geerntet" (#ef6c00 → #bf360c) im Gartentagebuch an — in der Tabelle, aus der gerendert
    // wird. gsTbSelectCat, das beim ANTIPPEN eines Kategorie-Knopfs die Fuellung setzt, hatte eine
    // eigene Tabelle mit den alten Werten: nach dem Antippen stand weisse Schrift wieder auf 4,10:1
    // bzw. 3,08:1. contrast_check misst nur das erste Rendern und tippt nicht an. Der Fall tippt
    // jeden Knopf WIRKLICH an (onclick), liest die berechnete Farbe und misst: Weiss darauf ≥ 4,5:1
    // (fs-sm, fett — keine grosse Schrift), und dieselbe Fuellung wie beim Rendern als gewaehlt.
    name: 'Tagebuch-Kategorie · ein angetippter Knopf traegt dieselbe Fuellung wie ein gerenderter, und Weiss darauf hat ≥ 4,5:1 — für alle sechs Kategorien',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const vorher = localStorage.getItem('gs_tb_cat_selected');
        const knoepfe = () => Array.from(document.querySelectorAll('button[data-cat][onclick^="gsTbSelectCat("]')).filter(b => b.offsetParent !== null);
        const out = [];
        try {
          openGartenTagebuch();
          await new Promise(res => setTimeout(res, 300));
          const ids = knoepfe().map(b => b.getAttribute('data-cat'));
          for (const id of ids) {
            // angetippt
            const b = knoepfe().find(x => x.getAttribute('data-cat') === id);
            b.click();
            // nach dem Uebergang lesen (Knoepfe gleiten in die neue Farbe — vorher steht die alte da),
            // und als Text festhalten: getComputedStyle ist lebendig, nach dem Neuaufbau ist der Knopf abgehaengt
            await new Promise(res => setTimeout(res, 600));
            const cs = { backgroundColor: getComputedStyle(b).backgroundColor, color: getComputedStyle(b).color };
            // gerendert als gewaehlt
            localStorage.setItem('gs_tb_cat_selected', id);
            try { closeModal(); } catch (_) {}
            openGartenTagebuch();
            await new Promise(res => setTimeout(res, 200));
            const g = knoepfe().find(x => x.getAttribute('data-cat') === id);
            out.push({ id, tippBg: cs.backgroundColor, tippFg: cs.color, renderBg: g ? getComputedStyle(g).backgroundColor : null });
          }
        } finally {
          try { closeModal(); } catch (_) {}
          if (vorher == null) localStorage.removeItem('gs_tb_cat_selected'); else localStorage.setItem('gs_tb_cat_selected', vorher);
        }
        return out;
      });
      if (r.length < 6) return { ok: false, warum: 'nur ' + r.length + ' Kategorie-Knoepfe im Tagebuch gefunden — der Fall misst nichts' };
      const rgb = (s) => (String(s).match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
      const lum = (c) => { const l = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
      const kontrast = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const f = [];
      const werte = r.map(k => {
        const kt = kontrast(k.tippBg, k.tippFg);
        if (!(kt >= 4.5)) f.push(k.id + ': ' + kt.toFixed(2) + ':1 nach dem Antippen (' + k.tippBg + ' / ' + k.tippFg + ')');
        if (k.renderBg !== k.tippBg) f.push(k.id + ': angetippt ' + k.tippBg + ', gerendert ' + k.renderBg);
        return k.id + ' ' + kt.toFixed(2);
      });
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: werte.join(' · ') + ' — angetippt = gerendert' };
    },
  },
  {
    // v33.34 — gemessen beim Bau des Kalender-Pruefwerks. `gs_weather_cache`
    // hatte ZWEI Schreiber mit ZWEI Formen: der Wetter-Lader legt dort ein
    // einzelnes `{ts, data, lat, lon}` ab (Frost, Regen, R1 und R2 lesen genau
    // dieses `data`), der Planer eine KARTE `{"lat,lon": {ts, data}}` — und er
    // liest seine Variable EINMAL beim Start und schreibt sie spaeter ganz
    // zurueck. Wer den Planer benutzte, warf damit den frischen Wetterstand
    // weg; die Frost- und Regenzeilen im Kalender verschwanden, ohne dass
    // etwas meldet.
    //
    // Die Regel, die der Fall festhaelt und die ueber das Wetter hinausgeht:
    // ein Schluessel, dessen Inhalt eine FORM hat, hat GENAU EINEN Schreiber.
    // Wer eine zweite Form braucht, braucht einen zweiten Schluessel — und der
    // muss in einer der Speicherlisten stehen (storage_check).
    name: 'Wetter-Zwischenspeicher · ein Schlüssel, ein Schreiber — der Planer hat seinen eigenen, und der steht in der Speicherliste',
    lauf: async () => {
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const ohneKommentar = idx.split('\n').filter(z => !z.trim().startsWith('//')).join('\n');
      const zaehl = (re) => (ohneKommentar.match(re) || []).length;
      const klagen = [];
      const nSchreiber = zaehl(/setItem\(\s*'gs_weather_cache'/g);
      if (nSchreiber !== 1) klagen.push(nSchreiber + ' Schreiber auf gs_weather_cache (erwartet: 1 — der Wetter-Lader)');
      if (!/safeGetItem\(\s*'gs_weather_cache_planer'/.test(ohneKommentar)) klagen.push('der Planer liest gs_weather_cache_planer nicht');
      if (!zaehl(/setItem\(\s*'gs_weather_cache_planer'/g)) klagen.push('der Planer schreibt gs_weather_cache_planer nicht');
      // Ein neuer Schluessel, der das Abmelden ueberlebt, waere ein Fund fuer
      // storage_check — hier gehoert er zu den Nutzerdaten.
      if (!/'gs_weather_cache_planer'/.test((idx.match(/var GS_USER_KEYS = \[[\s\S]*?\n\];/) || [''])[0])) klagen.push('gs_weather_cache_planer steht nicht in GS_USER_KEYS');
      if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
      return { ok: true, info: 'gs_weather_cache: 1 Schreiber · Planer auf gs_weather_cache_planer (gelesen, geschrieben, in GS_USER_KEYS)' };
    },
  },
  {
    // (kia) Brett 2026-12-08-3b9c. Das Pflanzen-Ernteformular bot „Tasse" an; gsErnteUnitDb kennt g · kg · stk · bund ·
    // ml · l und fiel fuer alles andere auf kg zurueck: 2 Tassen standen als 2 kg in der Liste, zaehlten 2 kg in der
    // Jahresauswertung und gingen als unit „kg" in die Cloud. Die Regel: eine Einheit, die man WAEHLEN kann, ist eine,
    // die die Abbildung auf sich selbst abbildet — und eine, die die Liste nicht kennt (Altbestand), steht nie als kg da.
    // Die Waehler werden GEFUNDEN, nicht aufgezaehlt: jeder <select> mit einer Ernte-Einheit als value (auch einer, der
    // erst in einer Zeichenkette entsteht) und die Liste UNITS des Ernte-Trackers; dazu, was die zwei Fenster wirklich
    // rendern. Nicht gemessen: was der Server annimmt (der CHECK auf garden_harvests.unit steht in keiner Migration).
    // Grenze der Suche: gefunden werden nur <select> mit woertlichem value="…" und eine Liste mit genau dem Namen
    // `var UNITS = [`. Einen dritten Waehler aus Knoepfen oder aus '<option value="' + u + '">' in einem neuen Fenster
    // sieht sie nicht; nur die zwei geoeffneten Fenster werden gerendert gegengehalten. Und der Bestand „tasse“ haelt nur,
    // bis der Abgleich die Cloud-Zeile derselben id liest (dort steht seit jeher „kg“) — repariert wird der Altbestand nicht.
    name: 'Ernte-Einheit · jede Option jedes Einheiten-Wählers bildet gsErnteUnitDb auf SICH SELBST ab (Quelltext, gerendert und durch gsHarvestSubmit) — und eine unbekannte Einheit im Bestand steht nie als kg in Liste und Jahressumme',
    lauf: async () => {
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const KANON = ['g', 'kg', 'stk', 'bund', 'ml', 'l'];
      const istWaehler = (werte) => werte.indexOf('kg') >= 0 || werte.filter(v => KANON.indexOf(v) >= 0).length >= 2;
      // (1) Quelltext
      const waehler = []; let m;
      const reSel = /<select\b[^>]*>([\s\S]*?)<\/select>/g;
      while ((m = reSel.exec(idx))) {
        const werte = Array.from(m[1].matchAll(/<option\b[^>]*\bvalue="([^"]*)"/g)).map(x => x[1]);
        if (istWaehler(werte)) waehler.push({ wo: '<select id="' + ((m[0].match(/\bid="([^"]+)"/) || [0, '?'])[1]) + '"> (Zeile ' + idx.slice(0, m.index).split('\n').length + ')', werte: werte });
      }
      const reListe = /var UNITS = \[([^\]]*)\];/g;
      while ((m = reListe.exec(idx))) {
        const werte = Array.from(m[1].matchAll(/\bv:\s*'([^']*)'/g)).map(x => x[1]);
        if (istWaehler(werte)) waehler.push({ wo: 'UNITS (Zeile ' + idx.slice(0, m.index).split('\n').length + ')', werte: werte });
      }
      if (waehler.length < 2) return { ok: false, warum: 'nur ' + waehler.length + ' Einheiten-Wähler im Quelltext gefunden (erwartet mindestens 2: das Pflanzen-Ernteformular und der Ernte-Tracker) — die Suche misst nichts' };
      if (!/case 'harvest_add':[\s\S]{0,600}?_hrow\.unit = gsErnteUnitDb\(_hrow\.unit\)/.test(idx)) return { ok: false, warum: 'der Engpass vor garden_harvests ruft gsErnteUnitDb nicht mehr auf die gereichte Einheit' };
      // (2)–(4) in der Seite
      const r = await __seite.evaluate(async (waehler) => {
        const out = { quell: [], gerendert: [], durch: [], fehler: [] };
        out.uid = (window.gsStore && typeof gsStore.get === 'function') ? gsStore.get('gs_sb_uid', null) : null;   // gsHarvestSubmit kehrt ohne Sitzung um
        const warte = (ms) => new Promise(res => setTimeout(res, ms));
        const zu = () => { try { document.querySelectorAll('.modal-overlay.open').forEach(x => closeModal(x.id)); } catch (_) {} };
        const log0 = localStorage.getItem('gs_ernte_log'), v0 = localStorage.getItem('gs_ernte_view'), j0 = localStorage.getItem('gs_ernte_year'), u0 = localStorage.getItem('gs_ernte_unit');
        const push0 = window.gsCloudSync && gsCloudSync.pushHarvestAdd;
        try {
          // (2) jede Option aus dem Quelltext
          waehler.forEach(w => w.werte.forEach(v => out.quell.push({ wo: w.wo, v: v, db: gsErnteUnitDb(v), label: gsErnteUnitLabel(v) })));
          // (3) was die zwei Fenster wirklich rendern
          openHarvestAddModal((typeof myPlants !== 'undefined' && myPlants[0] || {}).id); await warte(250);
          const sel = document.getElementById('harvest-unit');
          out.formular = !!sel;
          const optF = sel ? Array.from(sel.options).map(o => o.value) : [];
          optF.forEach(v => out.gerendert.push({ wo: '#harvest-unit', v: v, db: gsErnteUnitDb(v) }));
          // (4) jede Option durch die ECHTE Speicherfunktion: was im Geraet liegt und was an die Cloud gereicht wird
          const reihen = [];
          if (window.gsCloudSync) gsCloudSync.pushHarvestAdd = (row) => { reihen.push(row); };
          for (const v of optF) {
            localStorage.setItem('gs_ernte_log', '[]'); window._gsErnteLog = null; reihen.length = 0;
            openHarvestAddModal((typeof myPlants !== 'undefined' && myPlants[0] || {}).id); await warte(60);
            document.getElementById('harvest-amount').value = '2'; document.getElementById('harvest-unit').value = v;
            await gsHarvestSubmit();
            let lokal = null; try { lokal = (JSON.parse(localStorage.getItem('gs_ernte_log') || '[]')[0] || null); } catch (_) {}
            // _runOp (der eine Engpass vor der Tabelle) ruft gsErnteUnitDb auf die gereichte Einheit — dieselbe Funktion, hier gerufen
            out.durch.push({ v: v, lokal: lokal ? lokal.unit : '(kein Eintrag)', menge: lokal ? lokal.menge : null, gereicht: reihen.length ? reihen[0].unit : '(nicht gereicht)', cloud: reihen.length ? gsErnteUnitDb(reihen[0].unit) : '(nicht gereicht)' });
          }
          zu();
          // (5) der Ernte-Tracker: seine Knoepfe — und ein Eintrag mit unbekannter Einheit aus dem Bestand
          const jetzt = new Date().toISOString();
          localStorage.setItem('gs_ernte_log', JSON.stringify([
            { id: 'kia-tasse', ts: jetzt, pflanze: 'Minze Prüfstand', emoji: '🌿', menge: 2, unit: 'tasse' },
            { id: 'kia-gramm', ts: jetzt, pflanze: 'Tomate Prüfstand', emoji: '🍅', menge: 500, unit: 'g' }]));
          window._gsErnteLog = null;
          localStorage.setItem('gs_ernte_view', 'all'); localStorage.removeItem('gs_ernte_year');
          openErnteTracking(); await warte(300);
          const mc = document.getElementById('modal-content');
          Array.from(mc ? mc.querySelectorAll('[data-unit]') : []).forEach(b => { const v = b.getAttribute('data-unit'); out.gerendert.push({ wo: 'Ernte-Tracker', v: v, db: gsErnteUnitDb(v) }); });
          const zeile = (id) => { const b = mc && mc.querySelector('button[onclick*="' + id + '"]'); return b && b.previousElementSibling ? b.previousElementSibling.textContent.replace(/\s+/g, ' ').trim() : null; };
          out.tasseZeile = zeile('kia-tasse'); out.grammZeile = zeile('kia-gramm');
          const kopf = mc ? (mc.textContent.match(/🧺 Ernte\s*([\d.]+) kg/) || [])[1] : null;
          out.kopfKg = kopf != null ? Number(kopf) : null;
        } catch (e) { out.fehler.push(String(e && e.message || e)); }
        finally {
          if (window.gsCloudSync && push0) gsCloudSync.pushHarvestAdd = push0;
          const z = (k, w) => { if (w == null) localStorage.removeItem(k); else localStorage.setItem(k, w); };
          z('gs_ernte_log', log0); z('gs_ernte_view', v0); z('gs_ernte_year', j0); z('gs_ernte_unit', u0);
          window._gsErnteLog = null; zu();
        }
        return out;
      }, waehler);
      const klagen = [];
      if (r.fehler.length) klagen.push('Ausnahme in der Seite: ' + r.fehler.join(' | '));
      if (!r.uid) klagen.push('keine Sitzung (gs_sb_uid) — gsHarvestSubmit kehrt um, der Fall misst nichts');
      if (!r.formular) klagen.push('#harvest-unit fehlt im Dokument — der Fall misst nichts');
      if (r.gerendert.filter(x => x.wo === 'Ernte-Tracker').length < 2) klagen.push('der Ernte-Tracker zeigt keine Einheiten-Knöpfe ([data-unit]) — der Fall misst nichts');
      r.quell.concat(r.gerendert).filter(x => x.db !== x.v).forEach(x => klagen.push(x.wo + ': die Option „' + x.v + '“ wird zu „' + x.db + '“' + (x.label ? ' (die Liste zeigt „' + x.label + '“)' : '')));
      const imQuelltext = {}; r.quell.forEach(x => { imQuelltext[x.v] = true; });
      r.gerendert.filter(x => !imQuelltext[x.v]).forEach(x => klagen.push(x.wo + ' rendert die Option „' + x.v + '“, die die Suche im Quelltext nicht fand — die Suche nachziehen'));
      if (!r.durch.length) klagen.push('keine Option ging durch gsHarvestSubmit — der Fall misst nichts');
      r.durch.filter(d => d.lokal !== d.v || d.cloud !== d.v || d.menge !== 2).forEach(d => klagen.push('gsHarvestSubmit mit „' + d.v + '“: im Gerät ' + d.menge + ' „' + d.lokal + '“, gereicht „' + d.gereicht + '“, in die Tabelle ginge „' + d.cloud + '“'));
      // Altbestand: beide Richtungen — die bekannte Einheit steht da wie immer, die unbekannte nie als kg
      if (r.grammZeile !== '500 g') klagen.push('die Gegenrichtung fehlt: der 500-g-Eintrag steht als „' + r.grammZeile + '“ (erwartet „500 g“) — der Fall misst nichts');
      if (r.tasseZeile == null) klagen.push('der Eintrag mit unit „tasse“ steht nicht in der Liste „Alle“');
      else if (/^2 kg$/.test(r.tasseZeile) || !/tasse/i.test(r.tasseZeile)) klagen.push('ein Eintrag mit unit „tasse“ steht in der Liste als „' + r.tasseZeile + '“');
      if (r.kopfKg !== 0.5) klagen.push('die Jahressumme zeigt ' + r.kopfKg + ' kg (erwartet 0,5: nur die 500 g — die 2 Tassen sind keine 2 kg)');
      if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
      return { ok: true, info: waehler.length + ' Wähler im Quelltext (' + waehler.map(w => w.wo).join(', ') + '), ' + r.quell.length + ' Optionen + ' + r.gerendert.length + ' gerenderte → alle auf sich selbst · ' + r.durch.length + ' durch gsHarvestSubmit (Gerät = gereicht; der Engpass ruft gsErnteUnitDb, am Quelltext) · Bestand „2 tasse“ steht als „' + r.tasseZeile + '“, Jahressumme ' + r.kopfKg + ' kg' };
    },
  },
  {
    // 22.12.2026 (Brett c2ad588b): die CI faehrt drei Teile gleichzeitig. Ein Pruefstand, der in keinem Teil liegt,
    // fehlt still — das Tor waere gruen, ohne dass er lief. Gefahren wird das ECHTE Skript mit GS_NUR_LISTE.
    name: 'CI-Teile · jeder Pruefstand laeuft in genau einem Teil, die Action faehrt alle Teile, und „Alle Prüfstände“ ist nur gruen, wenn jeder Teil gruen ist',
    lauf: async () => {
      const cp = require('child_process'), wurzel = path.join(__dirname, '..');
      const liste = (teil) => { const r = cp.spawnSync('bash', ['scripts/pruefstaende.sh'], { cwd: wurzel, encoding: 'utf8', env: Object.assign({}, process.env, { GS_NUR_LISTE: '1', GS_TEIL: teil }) }); return { rc: r.status, namen: r.stdout.split('\n').filter(Boolean) }; };
      const yml = fs.readFileSync(path.join(wurzel, '.github/workflows/pruefstaende.yml'), 'utf8').replace(/^\s*#.*$/gm, '');
      const teile = ((/\n {8}teil: \[([^\]]*)\]/.exec(yml) || [])[1] || '').split(',').map(t => t.trim().replace(/'/g, '')).filter(Boolean);
      const f = [], alle = liste(''), je = teile.map(t => liste(t));
      if (alle.namen.length < 30) f.push('ohne Teil nur ' + alle.namen.length + ' Pruefstaende gelistet');
      if (teile.length < 2) f.push('die Action nennt keine Teile');
      const oft = {}; je.forEach((l, i) => { if (l.rc !== 0 || !l.namen.length) f.push('Teil ' + teile[i] + ' ist leer oder Exit ' + l.rc); l.namen.forEach(n => { oft[n] = (oft[n] || 0) + 1; }); });
      alle.namen.filter(n => oft[n] !== 1).forEach(n => f.push(n + ' laeuft in ' + (oft[n] || 0) + ' Teilen'));
      if (liste('4/3').rc === 0) f.push('ein Teil, den es nicht gibt, endet mit Exit 0');
      if (!/\n {10}GS_TEIL: \$\{\{ matrix\.teil \}\}\n/.test(yml)) f.push('die Action reicht GS_TEIL nicht an das Skript');
      if (/continue-on-error/.test(yml)) f.push('continue-on-error macht einen roten Teil gruen');
      const tor = yml.split(/\n(?= {2}\w+:\n)/).find(b => /\n {4}name: Alle Prüfstände\n/.test(b)) || '';
      if (!/\n {4}needs: teile\n/.test(tor) || !/\n {4}if: always\(\)\n/.test(tor) || !/ERGEBNIS: \$\{\{ needs\.teile\.result \}\}/.test(tor) || !/\[ "\$ERGEBNIS" = success \]/.test(tor)) f.push('das Tor „Alle Prüfstände“ haengt nicht am Ergebnis der Teile (needs · always() · = success)');
      if (f.length) return { ok: false, warum: f.slice(0, 8).join(' · ') };
      return { ok: true, info: alle.namen.length + ' Pruefstaende = ' + je.map(l => l.namen.length).join(' + ') };
    },
  },
  {
    // v33.34: docs/memory/ ist das Gedaechtnis fuer JEDE KI (auch fremde). Eine
    // Gedaechtnisdatei, die einen Funktionsnamen nennt, den es nicht mehr gibt,
    // ist schlimmer als keine — sie klingt sicher. Der Fall liest jede Datei,
    // zieht jeden in Backticks genannten Namen mit App-Praefix (gs*, _gs*,
    // dq*, sb*, GS_*) und verlangt eine Definition oder Nennung im Quelltext.
    // Was bewusst als ENTFERNT genannt wird, steht namentlich in BEWUSST.
    name: 'Memory · jeder in docs/memory/*.md genannte Funktions- oder Konstantenname existiert im Quelltext — und alle neun Dateien sind da',
    lauf: async () => {
      const fs = require('fs'), path = require('path');
      const dir = path.join(__dirname, '..', 'docs', 'memory');
      const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const ERWARTET = ['README.md', '01-projekt.md', '02-regeln.md', '03-daten-eigner.md', '04-pruefstaende.md', '05-fallen.md', '06-kalender.md', '07-lina.md', '08-arbeitsweise.md'];
      const BEWUSST = { gsBrain: 'seit v28.75 entfernt — die Datei sagt genau das' };
      if (!fs.existsSync(dir)) return { ok: false, warum: 'docs/memory/ fehlt' };
      const fehlend = ERWARTET.filter(f => !fs.existsSync(path.join(dir, f)));
      if (fehlend.length) return { ok: false, warum: 'Dateien fehlen: ' + fehlend.join(', ') };
      const MUSTER = /^(_?gs[A-Z]|dq[A-Z]|sb[A-Z]|GS_[A-Z]|_gs[a-z])/;
      let n = 0; const fehlt = [];
      for (const f of ERWARTET) {
        const t = fs.readFileSync(path.join(dir, f), 'utf8');
        const namen = new Set((t.match(/`([_A-Za-z][\w]*)(?:\([^)]*\))?`/g) || []).map(x => x.replace(/`/g, '').replace(/\(.*$/, '')).filter(x => MUSTER.test(x)));
        for (const id of namen) {
          n++;
          if (BEWUSST[id]) continue;
          const re = new RegExp('(function\\s+' + id + '\\b|\\b' + id + '\\s*=|\\bvar\\s+' + id + '\\b|\\bconst\\s+' + id + '\\b|\\blet\\s+' + id + '\\b|window\\.' + id + '\\b|\\b' + id + '\\s*[:(])');
          if (!re.test(src)) fehlt.push(f + ': ' + id);
        }
      }
      // Gegenrichtung: der Fall muss etwas SEHEN — ein Gedaechtnis ohne Namen waere auch gruen.
      if (n < 60) return { ok: false, warum: 'nur ' + n + ' Namen gefunden — die Dateien nennen kaum Code, oder das Muster greift nicht' };
      if (fehlt.length) return { ok: false, warum: fehlt.length + ' Namen ohne Definition: ' + fehlt.slice(0, 8).join(' · ') + (fehlt.length > 8 ? ' · +' + (fehlt.length - 8) : '') };
      // v33.60 — die ZAHL der Pruefstaende hat einen Schreiber: scripts/pruefstaende.sh.
      // Gemessen am 11.11.2026: das Gedaechtnis nannte sie viermal verschieden (35 · 38 · 39 · 41),
      // drei Pruefstaende (a11y, i18n, apk) standen in keiner Zeile der Tabelle, und nichts wurde
      // rot. Eine Zahl, die an sieben Stellen von Hand steht, stimmt an hoechstens einer.
      const sh = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'pruefstaende.sh'), 'utf8');
      const laeufe = (sh.match(/^\s*(?:TAILN=\d+\s+)?run\s+\S+\s+(?:node|python3)\s+scripts\/([a-z0-9_]+)\.(?:js|py)/gm) || []).map(z => /scripts\/([a-z0-9_]+)\./.exec(z)[1]);
      const N = laeufe.length;
      if (N < 30 || new Set(laeufe).size !== N) return { ok: false, warum: 'pruefstaende.sh: ' + N + ' Laeufe gelesen, ' + new Set(laeufe).size + ' verschiedene — die Suche sieht etwas nicht, oder ein Pruefstand laeuft doppelt' };
      const nieGefahren = fs.readdirSync(path.join(__dirname)).filter(f => /_check\.(js|py)$/.test(f)).map(f => f.replace(/\.(js|py)$/, '')).filter(s => laeufe.indexOf(s) < 0);
      if (nieGefahren.length) return { ok: false, warum: 'liegt in scripts/, wird von pruefstaende.sh aber nie gefahren: ' + nieGefahren.join(', ') + ' — ein Pruefstand, den niemand faehrt, misst nichts' };
      const tabelle = fs.readFileSync(path.join(dir, '04-pruefstaende.md'), 'utf8');
      const ohneZeile = laeufe.filter(s => tabelle.indexOf('| `' + s + '`') < 0);
      if (ohneZeile.length) return { ok: false, warum: 'ohne Zeile in docs/memory/04-pruefstaende.md: ' + ohneZeile.join(', ') };
      // CLAUDE.md liest jede Sitzung bei jedem Schritt mit (22.12.2026: 463'773 Zeichen, 245'000 Token; seit dem 01.10. fast verdoppelt). Das
      // Ausfuehrliche steht im Tagebuch — ohne Deckel waechst es wieder dorthin zurueck, wo es alle bezahlen.
      const claudeMd = fs.readFileSync(path.join(__dirname, '..', 'CLAUDE.md'), 'utf8'), CLAUDE_MD_MAX = 100000;
      if (claudeMd.length > CLAUDE_MD_MAX) return { ok: false, warum: 'CLAUDE.md hat ' + claudeMd.length + ' Zeichen (Deckel ' + CLAUDE_MD_MAX + ') — neue Lehren und Messungen gehoeren nach docs/CLAUDE-TAGEBUCH.md, in den Abschnitt derselben Nummer' };
      const handbuch = claudeMd + '\n' + fs.readFileSync(path.join(__dirname, '..', 'docs', 'CLAUDE-TAGEBUCH.md'), 'utf8');
      const ohneHandbuch = laeufe.filter(s => handbuch.indexOf('scripts/' + s + '.') < 0);
      if (ohneHandbuch.length) return { ok: false, warum: 'ohne Zeile in CLAUDE.md §7.1: ' + ohneHandbuch.join(', ') };
      const zahlFalsch = [];
      const ZAHL = /(\d+)\s+(?:Pruefstaende|Prüfstände)\b|\b(?:alle|ALLE|aller|der)\s+(\d+)\s+(?:Pruefstaende|Prüfstände|nacheinander|teilen|mit\b)|fährt alle (\d+)|faehrt alle (\d+)/g;
      const lies = (name, text) => { text.split('\n').forEach((zeile, i) => { let m; ZAHL.lastIndex = 0; while ((m = ZAHL.exec(zeile))) { const z = Number(m[1] || m[2] || m[3] || m[4]); if (z >= 20 && z <= 99 && z !== N) zahlFalsch.push(name + ':' + (i + 1) + ' sagt ' + z); } }); };
      for (const f of ERWARTET) lies('docs/memory/' + f, fs.readFileSync(path.join(dir, f), 'utf8'));
      // In CLAUDE.md nur die zwei Gegenwarts-Zeilen (Repo-Struktur und der Aufruf) — der Rest ist Protokoll und bleibt, wie er gemessen wurde.
      handbuch.split('\n').forEach((zeile, i) => { if (/^├── scripts\/|^bash scripts\/pruefstaende\.sh\s+#/.test(zeile)) lies('CLAUDE.md', '\n'.repeat(i) + zeile); });
      if (zahlFalsch.length) return { ok: false, warum: 'pruefstaende.sh faehrt ' + N + ' — ' + zahlFalsch.slice(0, 8).join(' · ') + (zahlFalsch.length > 8 ? ' · +' + (zahlFalsch.length - 8) : '') };
      return { ok: true, info: n + ' Namen in ' + ERWARTET.length + ' Dateien, alle im Quelltext · bewusst entfernt: ' + Object.keys(BEWUSST).join(', ') + ' · ' + N + ' Pruefstaende: jeder gefahren, jeder mit Zeile im Gedaechtnis und im Handbuch, die Zahl stimmt ueberall' };
    },
  },
  {
    name: 'Adressen · keine Weiterleitung fuehrt im Kreis, eine falsche Adresse ist 404, die Sitemap nennt nur eigene Seiten',
    lauf: async () => {
      // v33.126. Live gemessen am 22.12.2026: /privacy, /install und /datenschutz liefen im Kreis.
      // Cloudflare leitet /x.html auf /x um; eine Regel „/x → /x.html" schickt es zurueck.
      const wurzel = path.resolve(__dirname, '..');
      const lies = d => fs.readFileSync(path.join(wurzel, d), 'utf8');
      const regeln = lies('_redirects').split('\n').map(z => z.replace(/#.*/, '').trim()).filter(Boolean).map(z => z.split(/\s+/));
      const f = [];
      if (!regeln.some(r => r[0] === '/teilen')) f.push('die Regel /teilen fehlt — der Fall liest offenbar die falsche Datei');
      regeln.forEach(([von, nach]) => {
        if (/\.html$/.test(nach)) f.push(von + ' → ' + nach + ': Ziel mit .html — Cloudflare leitet es um, im schlimmsten Fall zurueck');
        if (von === '/*') f.push('/* → ' + nach + ': jede falsche Adresse bekaeme wieder Status 200');
        if (von !== '/' && fs.existsSync(path.join(wurzel, von.slice(1) + '.html'))) f.push(von + ': dazu gibt es ' + von.slice(1) + '.html, der Hoster liefert sie ohne Regel aus');
        if (nach !== '/' && /^\/[a-z]+$/.test(nach) && !fs.existsSync(path.join(wurzel, nach.slice(1) + '.html'))) f.push(von + ' → ' + nach + ': dort liegt keine Seite');
      });
      if (!fs.existsSync(path.join(wurzel, '404.html'))) f.push('404.html fehlt — ohne sie liefert Cloudflare fuer jede falsche Adresse die App');
      const orte = [...lies('sitemap.xml').matchAll(/<loc>https:\/\/green-scan\.ch(\/[^<]*)<\/loc>/g)].map(m => m[1]);
      if (orte.length < 2) f.push('Sitemap: nur ' + orte.length + ' Adressen gelesen');
      orte.forEach(o => { if (o !== '/' && !(/^\/[a-z]+$/.test(o) && fs.existsSync(path.join(wurzel, o.slice(1) + '.html')))) f.push('Sitemap nennt ' + o + ' — keine eigene Seite'); });
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: regeln.length + ' Regeln ohne Kreis · 404.html da · Sitemap: ' + orte.join(' ') };
    },
  },
  {
    name: 'Werbetexte · keine unbelegten Versprechen, keine alten Preise, ueberall dieselbe Artenzahl wie in den Daten',
    lauf: async () => {
      // v33.126 (R-01/A9). Gemessen: „#1“, „98%“, „100% offline“, „500 Rezepte“ (es sind 442 + 82 Heilmittel),
      // „über 3'100“ / „4330+“ neben 3351, „6 Jahre Pro gratis“ fuer CHF 45.60, „Plus CHF 3.90“ (abgeschaltet),
      // „unbegrenzt“, obwohl der Server Pro bei 2000 Aufrufen je Tag deckelt. Das Changelog bleibt draussen (Protokoll).
      const vm = require('vm');
      const W = path.join(__dirname, '..');
      const lies = d => fs.readFileSync(path.join(W, d), 'utf8');
      const roh = lies('index.html');
      const von = roh.indexOf('window.GS_RELEASES'), bis = von < 0 ? -1 : roh.indexOf('\n];', von);
      const idx = (bis > von ? roh.slice(0, von) + roh.slice(bis) : roh).split('\n').filter(z => !/^\s*(\/\/|\/?\*)/.test(z)).join('\n');
      const seiten = { 'index.html': idx, 'install.html': lies('install.html'), 'offline.html': lies('offline.html'), 'manifest.json': lies('manifest.json') };
      const VERBOTEN = [/#1 Natur/, /98 ?% ?Präzision/, /100% offline/, /500 Rezepte/, /Plus \(CHF 3\.90|Plus 3\.90/, /6 Jahre Pro/, /In 30 Sekunden/, /Unbegrenzte KI-Nutzung/, /unbegrenzte KI/,
        /wissenschaftlichen Quellen/, /auch offline!/, /viele Funktionen sind weiterhin/, /alle wichtigen Inhalte gecached/,
        /unbegrenzt (&|&amp;) (gratis|kostenlos)/, /Pro für unbegrenzte/, /Anthropic-Key unbegrenzt/, /kein Einzellimit/,
        // v33.126 (Gegenpruefung vor dem Hochladen)
        /Mit Pro: unbegrenzt/, /keine Limits/, /eigene[nmrs]? Anthropic-Key/, /% Präzision<|\+ '% Präzision/, /\d+x (mehr|stärker)(?!\/)/,
        /(?:fact|text):'(?:[^'\\]|\\.)*(klinisch|Studien|wissenschaftlich belegt|genauso effektiv|antibiotisch|nachweislich|erkrankungsrisiko|entgiftung|entzündungshemmend|hustenlindernd|mehr (?:Antioxidantien|Kalzium|Eisen|Vitamine?|Omega-3-Fettsäuren)(?: [A-Z])? als)/i, /stärkt das Immunsystem\.',fact/, /Experten\/App/];
      const f = [];
      Object.keys(seiten).forEach(n => VERBOTEN.forEach(r => { const m = seiten[n].match(r); if (m) f.push(n + ': „' + m[0] + '“'); }));
      const fenster = {};
      vm.runInNewContext(lies('data/plants.v1.js'), { window: fenster });
      const norm = vm.runInNewContext('(' + roh.match(/function _gsNormLat\(s\)\{[\s\S]*?\n\}/)[0] + ')');
      const arten = new Set(fenster.DB.map(x => x.lat ? norm(x.lat) : '').filter(Boolean)).size;
      let gelesen = 0;
      Object.keys(seiten).forEach(n => {
        for (const m of seiten[n].replace(/\\u2019/g, '’').matchAll(/(\d(?:\\?['’]?\d){3})\+? (?:Schweizer )?Arten(?! in 4)/g)) {
          gelesen++;
          const z = Number(m[1].replace(/\D/g, ''));
          if (z !== arten) f.push(n + ': „' + m[0] + '“ statt ' + arten);
        }
      });
      if (gelesen < 8) f.push('nur ' + gelesen + ' Artenzahlen gelesen — das Muster greift nicht mehr');
      if (f.length) return { ok: false, warum: f.length + ' Befunde: ' + f.slice(0, 20).join(' · ') };
      return { ok: true, info: gelesen + ' Angaben, alle ' + arten + ' Arten · ' + VERBOTEN.length + ' Muster ohne Treffer' };
    },
  },
  {
    name: 'Rezepte · kein Vitamin-C-Vergleich ohne Beleg (r_hagebutte_tee_2, r_sanddorn_marmelade)',
    lauf: async () => {
      // v33.126 (A-07): „20x mehr Vitamin C als Zitronen“ stand ohne Quelle in Tipp und Notiz.
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const zeilen = idx.split('\n').filter(z => /\b(tip|notes): ?'/.test(z));
      if (zeilen.length < 100) return { ok: false, warum: 'nur ' + zeilen.length + ' Zeilen mit tip/notes gelesen' };
      const t = zeilen.filter(z => /mehr Vitamin C als|mehr als Zitrone/.test(z));
      if (t.length) return { ok: false, warum: t.length + ' Vergleiche: ' + t.map(z => (z.match(/(tip|notes): ?'[^']*'/) || [''])[0]).join(' · ') };
      return { ok: true, info: zeilen.length + ' Tipps und Notizen ohne den Vergleich' };
    },
  },
  {
    name: 'Gefahrentexte · kein Geruch, Ring oder Haustest trennt essbar von tödlich; jedes Bärlauch-Rezept warnt gleich; rohes Kraut in Öl nie auf Vorrat; jedes Pilz-Rezept gart mindestens 15 Minuten, Parasol, Morcheln und Mischpilze 20, keins rät zu rohen Pilzen; wer einen giftigen Doppelgänger hat, sagt es in der Warnung',
    lauf: async () => {
      // v33.126. Gemessen auf main: „Knoblauchgeruch = Bärlauch“ (der Geruch haftet nach dem ersten Blatt an den Fingern), „Der Geruch ist
      // der beste Test“ beim Knollenblätterpilz, „kein Ring am Stiel = Gifthäubling“ (er trägt einen), „Daumentest“ bei Täublingen.
      // v33.137: 38 von 46 Pilz-Rezepten garten die Pilze zu kurz oder nannten keine Zeit, fünf davon gar nicht (BfR, BLV: „Keine rohen Pilze essen“);
      // eins wollte giftige Pilze am Blauen beim Schnitt erkennen. Viele essbare Pilze nannten den giftigen Doppelgänger nicht in der Warnung.
      // Von 26 Bärlauch-Rezepten nannten 21 die Herbstzeitlose nicht; „2 Wochen bei Zimmertemperatur“ für Knoblauch in Öl (Botulismus).
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const f = [];
      [/Dann ist es Bärlauch/, /Knoblauch(?:geruch|duft) ?= ?Bärlauch/, /bestätigt Bärlauch/, /ist sicherstes Merkmal/, /mit dem Daumentest/, /kein Ring am Stiel = /, /Geruch ist der beste Test/,
        /riechen immer (?:leicht nach Mehl|mehlartig)/, /Erkennbar am süssen Mandelgeruch/, /ein zuverlässiges Erkennungsmerkmal/, /beim Schnitt \(dann giftig/, /Winterwanderwege sind blau-weiss/]
        .forEach(r => { const m = idx.match(r); if (m) f.push('„' + m[0] + '“'); });
      const r = await __seite.evaluate(() => {
        const baer = recipesData.filter(x => (x.plantIds || []).indexOf('P001') >= 0);
        // Öl-Rezept ist auch, was ein Glas mit Öl auffüllt, ohne „Öl“ im Titel („Eingelegte Pilze“)
        const oel = recipesData.filter(x => x.type === 'recipes' && (x.cat === 'oel' || /öl(?![a-zäöü])|in Öl/i.test(x.title) || (/gl[aä]s/i.test(JSON.stringify(x.steps)) && /öl[^.\n"]{0,30}(?:auffüllen|bedecken|übergiessen)/i.test(JSON.stringify(x.steps)))) && /öl/i.test(JSON.stringify([x.ingredients, x.steps])));
        const pesto = recipesData.filter(x => /pesto/i.test(x.title));
        const wochen = x => /Wochen?|Monate?|Zimmertemperatur|Raumtemperatur/.test(JSON.stringify([x.time, x.steps, x.tip]).replace(/Eingefroren mehrere Monate haltbar/, ''));
        const art = id => DB.find(x => x.id === id) || {};
        // Pilz-Rezept: ein Pilzwort in Titel, Pflanze oder Zutat, oder eine Pilz-Kennung. Nur am `plantIds` hingen 15 von 46 nicht.
        const pilz = recipesData.filter(x => x.type === 'recipes' && (GS_REZ_PILZ_WORT.test([x.title, x.plant, JSON.stringify(x.ingredients)].join(' ')) || (x.plantIds || []).concat(x.plantIdsBlocked || []).some(i => /^(?:F\d|PI)/.test(i))));
        // Garzeit: ab dem ersten Schritt mit dem Pilz die Minuten aller Schritte mit Hitze; „10–12 Min.“ zählt 10, „je Seite“ doppelt, „Nach 18 Min.“ nicht.
        const schritte = x => (Array.isArray(x.steps) ? x.steps : String(x.steps || '').split(/\n/)).map(String);
        const garzeit = x => { const s = schritte(x); const ab = s.findIndex(t => GS_REZ_PILZ_WORT.test(t) || /H[uü]te?(?![a-zäöü])/.test(t)); let m = 0;
          const guss = /Eimasse|Rahmguss|verquirl/i.test(s.join(' '));   // Pilze in kalter Eimasse: der Ofen macht sie erst am Schluss heiss, das zählt nicht
          s.slice(Math.max(0, ab)).filter(t => !(guss && /°C/.test(t))).forEach(t => t.split(/\. (?=[A-ZÄÖÜ])/).forEach(u => { if (!/brat|koch|köchel|dünst|schmor|back|°C|garen|gegart|grill/i.test(u) || /auskühlen|einweichen/i.test(u) && !/brat|koch|dünst/i.test(u)) return;
            const z = u.replace(/nach (?:etwa |ca\. ?)?\d+ Min\.?/gi, '').match(/(\d+)(?:\s*(?:–|-|bis)\s*\d+)?\s*(Min|Std|Stunde|h\b)/i);
            if (z) m += (+z[1]) * (/min/i.test(z[2]) ? 1 : 60) * (/je Seite|pro Seite/i.test(u) ? 2 : 1); })); return m; };
        // 20 Minuten: Morcheln (Tox Info Suisse) und die Pilze aus VLpH Anhang 4; in „gemischten Pilzen“ kann jeder davon stecken
        const soll = x => /morchel|parasol|perlpilz|hexenr|safranschirm|ledert[äa]ub/i.test([x.title, x.plant, JSON.stringify(x.ingredients)].join(' ')) || /mischpilz|waldpilze|frische pilze|gemischte[nr]? (?:\w+ )?pilz/i.test(JSON.stringify(x.ingredients)) ? 20 : 15;
        const raet = t => /(?:^|[^a-zäöüß])(?:roh(?:e[rnsm]?|kost|verzehr)?|ungekocht(?:e[rnsm]?)?|ungegart(?:e[rnsm]?)?|frischverzehr)(?![a-zäöüß])(?! ?(?:und halbgar )?(?:giftig|unverträglich))/i.test(String(t || '').replace(/(?:nie|nicht) roh/gi, ''));
        return {
          pilz: pilz.length, kurz: pilz.filter(x => !/getrocknet|trocknen/i.test(x.title) && garzeit(x) < soll(x)).map(x => x.id + ' ' + garzeit(x)),
          pilzOhne: pilz.filter(x => !/nie roh/i.test(x.warning || '') || !new RegExp('mindestens ' + (soll(x) > 15 ? 20 : '(?:15|20)') + ' Minuten').test(x.warning || '')).map(x => x.id + ' ' + soll(x)),
          rohRez: pilz.filter(x => raet(JSON.stringify([x.title, x.ingredients, x.steps, x.tip, x.notes]))).map(x => x.id),
          rohArt: DB.filter(x => x.cat === 'pilz' && x.edible && (raet(x.uses) || raet(x.desc) || raet(x.medicinalUse))).map(x => x.id),
          zwilling: (() => { const g = {}, aus = [], w = x => /tödlich|lebensgef/i.test(x.warning || '') && /verwechs/i.test(x.warning || ''); DB.forEach(x => { const b = _gsBinom(x.lat); if (b) (g[b] = g[b] || []).push(x); });
            Object.keys(g).forEach(b => { if (g[b].some(w)) g[b].forEach(x => { if ((x.edible || x.medicinal) && !/^(?:gemuese|hauspflanze)$/.test(x.cat) && !w(x)) aus.push(x.id); }); }); return aus; })(),
          geruch: baer.filter(x => /geruch und|geruch.{0,3}UND /i.test(JSON.stringify([x.warning, x.steps, x.ingredients, x.tip, x.notes]))).map(x => x.id).concat(DB.filter(x => /allium ursinum/i.test(x.lat || '') && /geruch und/i.test(x.desc || '')).map(x => x.id)),
          // … und bei Pilzen auch vor dem nur giftigen: „Echter Steinpilz“ sagte „Keine bekannten Risiken“, „Steinpilz“ nannte den Satanspilz
          zwillingPilz: (() => { const g = {}, aus = [], w = x => /verwechs/i.test(x.warning || '') && /gift|tödlich|lebensgef/i.test(x.warning || ''); DB.filter(x => x.cat === 'pilz' && x.edible).forEach(x => { const b = _gsBinom(x.lat); if (b) (g[b] = g[b] || []).push(x); });
            Object.keys(g).forEach(b => { if (g[b].some(w)) g[b].forEach(x => { if (!w(x)) aus.push(x.id); }); }); return aus; })(),
          // eine Seite, die „nicht essbar“ zeigt (vorsichtigste Angabe der Art), rät nicht zum Essen; eine essbare sagt nicht „kein Speisepilz“
          streit: DB.filter(x => { const a = _gsArtAnzeige(x) || x, u = [x.uses, x.desc, x.medicinalUse].join(' '); if (x.cat === 'pilz' && x.edible && /kein speisepilz/i.test(u)) return true;
            return !(a.edible) && (a.tox | 0) >= 2 && (x.edible || x.cat === 'pilz' || x.cat === 'heilpflanze') && /^(?:salat|suppe|speisepilz|bratpilz|gemüse|kräuterbutter|essbar|gut essbar)/i.test(String(x.uses || '').trim()); }).map(x => x.id),
          // Nennt die Warnung einen tödlichen Doppelgänger, muss die App ihn auch erkennen (Linas Hinweis nach dem Scan, die Achtung-Zeile im Rezept).
          // Das gelingt mit dem Namen der Liste oder dem lateinischen, nicht mit „junge Rauköpfe“.
          unerkannt: DB.filter(x => x.cat === 'pilz' && x.edible && /tödliche verwechs|verwechslung mit [^.]*tödlich/i.test(x.warning || '')).filter(x => { const b = _gsBinom(x.lat), t = _gsArtenTreffer([x.lookalike, x.warning].join(' ')); return !((t && t.arten) || []).some(y => (y.tox | 0) >= 4 && _gsBinom(y.lat) !== b); }).map(x => x.id),
          // Ein Satz, der mitten drin aufhört, lässt die Warnung offen (Heidelbeere X316, Wiesen-Champignon X309). Die Einlese-Rümpfe FD… sind bekannt unvollständig.
          offen: DB.filter(x => !/^FD/.test(x.id) && ['warning', 'lookalike', 'desc', 'uses', 'medicinalUse'].some(k => { const t = String(x[k] || '').trim(); return /[,(:]$/.test(t) || t.split('(').length !== t.split(')').length; })).map(x => x.id),
          stumm: DB.filter(x => x.cat === 'pilz' && x.edible && /gift|satan|krempling/i.test(x.lookalike || '') && !/tödlich|lebensgef|gift/i.test(x.warning || '')).map(x => x.id),
          baer: baer.length, ohne: baer.filter(x => !/Herbstzeitlose \(tödlich\)/.test(x.warning || '') || !/Maiglöckchen/.test(x.warning) || !/Stiel pro Blatt/.test(x.warning)).map(x => x.id),
          oel: oel.length, lang: oel.filter(x => wochen(x) || !/Botulismus/.test(x.warning || '')).map(x => x.id), pesto: pesto.filter(wochen).map(x => x.id),
          ring: ['F061', 'PI010', 'PI_K003', 'PI_K005'].filter(id => !/Gifthäubling/.test(art(id).lookalike || '') || /ohne (?:Stiel)?ring/i.test(art(id).lookalike)),
          // „tödlich“ im Verwechslungs-Text ODER ein tödlicher Name ohne das Wort (Zucht-Champignon: „Knollenblätterpilz“, Warnung: „Keine bekannten Risiken“)
          still: DB.filter(x => x.edible && /tödlich|lebensgef|knollenbl|häubling|risspilz|rissling|gift(?:ige )?(?:schirm|trichter)|rauk[oö]pf(?!röhr)|pantherp|lorchel|schierling|hundspeters|herbstzeit|maiglöck|germer|sadebaum|tollkirsch|eisenhut/i.test(x.lookalike || '') &&
            !/tödlich|lebensgef|gift|verwechs/i.test(x.warning || '')).map(x => x.id),
          riecht: DB.filter(x => /riechen!|geruch (?:und stängel )?prüfen|riecht NICHT nach/i.test([x.warning, x.lookalike, x.desc].join(' '))).map(x => x.id),
          quiz: GS_QUIZ_FALLBACK_POOL.length < 40 ? ['nur ' + GS_QUIZ_FALLBACK_POOL.length + ' Fragen'] : GS_QUIZ_FALLBACK_POOL.filter(q => q.options.some(o => o.correct && /geruch|riech|duft/i.test(o.text))).map(q => q.id),
          nase: baer.filter(x => /Geruchsprobe|\(Geruch(?: prüfen)?!\)/.test(JSON.stringify(x.steps))).map(x => x.id),
        };
      });
      const seite = await __seite.evaluate(async () => {
        const aus = {};
        const tot = (DB.find(x => /^Amanita phalloides/.test(x.lat || '')) || {}).id;
        for (const [k, id] of [['stein', 'F001'], ['morchel', 'F003'], ['parasol', 'F013'], ['perl', 'F015'], ['baum', 'T039'], ['tot', tot], ['kraut', 'P001']]) { openDetail(id); await new Promise(w => setTimeout(w, 250)); const p = document.querySelector('#detail-modal .gs-pilz-satz'); aus[k] = p ? p.textContent : ''; }
        // die Notrufnummer: auf jeder giftigen Seite (Stichprobe jede zwölfte), und dort, wo eine eigene Warnung den Satz „Nicht essen … 145“ ersetzt hat
        aus.ohne145 = DB.filter(x => (+x.tox) >= 3).filter((x, i) => i % 12 === 0).map(x => x.id).concat(['F016', 'F043', 'F044', 'F125', 'F139', 'PI012', 'PI075', 'P025', 'T017']).filter(id => { openDetail(id); return !/\D145/.test(document.getElementById('modal-content').textContent); });
        openDetail('F125'); aus.erdritter = /Nicht essen/.test(document.getElementById('modal-content').textContent);
        closeModal('detail-modal'); return aus;
      });
      if (r.baer < 20 || r.oel < 10 || r.pilz < 40) return { ok: false, warum: 'nur ' + r.baer + ' Bärlauch-, ' + r.oel + ' Öl- und ' + r.pilz + ' Pilz-Rezepte gelesen — das Muster greift nicht mehr' };
      if (r.kurz.length) f.push('Pilz-Rezept unter der Garzeit (15 Minuten, Morcheln, Parasol und Mischpilze 20): ' + r.kurz.join(', '));
      if (r.pilzOhne.length) f.push('Pilz-Rezept ohne „nie roh“ oder ohne die richtige Zeit in der Warnung: ' + r.pilzOhne.join(', '));
      if (r.rohRez.length) f.push('Pilz-Rezept mit rohen Pilzen: ' + r.rohRez.join(', '));
      if (r.rohArt.length) f.push('Pilz roh empfohlen: ' + r.rohArt.join(', '));
      if (r.zwilling.length) f.push('dieselbe Art warnt an anderer Stelle vor dem tödlichen Doppelgänger, hier nicht: ' + r.zwilling.join(', '));
      if (!/15 Minuten/.test(seite.baum) || !/Pilzkontroll/.test(seite.baum)) f.push('Lärchen-Röhrling (steht bei den Bäumen) ohne Garzeit oder Pilzkontrolle');
      if (r.zwillingPilz.length) f.push('ein anderer Eintrag derselben Pilz-Art warnt vor dem giftigen Doppelgänger, dieser nicht: ' + r.zwillingPilz.join(', '));
      if (r.geruch.length) f.push('Bärlauch: der Geruch gilt als Merkmal (er haftet an den Fingern): ' + r.geruch.join(', '));
      if (r.streit.length) f.push('die Seite widerspricht sich (essbar und doch kein Speisepilz, oder umgekehrt): ' + r.streit.join(', '));
      if (r.offen.length) f.push('ein Satz bricht mitten drin ab: ' + r.offen.join(', '));
      if (r.unerkannt.length) f.push('tödlicher Doppelgänger, den die App nicht erkennt (lateinischen Namen dazuschreiben): ' + r.unerkannt.join(', '));
      const lina = await __seite.evaluate(() => String(_gsLinaScanZusatzWarnung('Kann ich das essen?', 'Ja, das kannst du essen.', { name: 'Echter Pfifferling', latin: 'Cantharellus cibarius', category: 'pilz', edible: true, toxicity: 0, alternatives: [] })));
      if (!/verwechselt werden/.test(lina)) f.push('Lina nennt beim Pfifferling keinen giftigen Doppelgänger: „' + lina.slice(0, 80) + '“');
      if (r.stumm.length) f.push('giftiger Doppelgänger, die Warnung nennt ihn nicht: ' + r.stumm.join(', '));
      if (!/15 Minuten/.test(seite.stein) || !/Pilzkontroll/.test(seite.stein)) f.push('Artenseite Steinpilz ohne Garzeit oder Pilzkontrolle');
      if (/15 Minuten/.test(seite.morchel) || !/Pilzkontroll/.test(seite.morchel)) f.push('Artenseite Morchel: ihre eigene Zeit (20 Minuten) muss gelten');
      if (!/mindestens 20 Minuten/.test(seite.parasol) || !/Nur den Hut/.test(seite.parasol)) f.push('Artenseite Parasol ohne „20 Minuten“ oder „nur den Hut“ (VLpH, Anhang 4)');
      if (!/mindestens 20 Minuten/.test(seite.perl) || /Nur den Hut/.test(seite.perl)) f.push('Artenseite Perlpilz ohne „20 Minuten“ (VLpH, Anhang 4)');
      if (seite.tot || seite.kraut) f.push('Garsatz bei Giftpilz oder Pflanze');
      if (seite.ohne145.length) f.push('giftige Art ohne Notrufnummer: ' + seite.ohne145.join(', '));
      if (!seite.erdritter) f.push('Artenseite Erdritterling ohne „Nicht essen“');
      if (r.ohne.length) f.push('Bärlauch ohne volle Warnung: ' + r.ohne.join(', '));
      if (r.lang.length) f.push('Öl auf Vorrat oder ohne Botulismus-Warnung: ' + r.lang.join(', '));
      if (r.pesto.length) f.push('Pesto wochenlang: ' + r.pesto.join(', '));
      if (r.ring.length) f.push('Gifthäubling fehlt oder „ohne Ring“: ' + r.ring.join(', '));
      if (r.still.length) f.push('tödlicher Doppelgänger, die Warnung nennt keine Gefahr: ' + r.still.join(', '));
      if (r.nase.length) f.push('Bärlauch nur mit der Nase geprüft: ' + r.nase.join(', '));
      if (r.riecht.length) f.push('Art nur mit der Nase geprüft: ' + r.riecht.join(', '));
      if (r.quiz.length) f.push('Quiz lehrt den Geruch als Merkmal: ' + r.quiz.join(', '));
      if (f.length) return { ok: false, warum: f.length + ' Befunde: ' + f.join(' · ') };
      return { ok: true, info: r.baer + ' Bärlauch-Rezepte, ' + r.oel + ' Öl-, ' + r.pilz + ' Pilz-Rezepte, keine essbare Art mit giftigem Doppelgänger ohne Warnung' };
    },
  },
  {
    name: 'Gefährliche Doppelgänger · jede geniessbare oder heilkundliche Art nennt ihren giftigen Doppelgänger in der Warnung, die App erkennt ihn, keine davon gilt als sicher zu sammeln, und kein Merkmal („innen weiss = essbar“) gibt eine Art frei; die Nebelkappe ist nirgends essbar',
    lauf: async () => {
      // v33.176 (brett:2026-12-22-6f1a0b07). Gemessen auf v33.137: bei 146 von 224 Paaren (115 Einträge) fehlte der giftige Doppelgänger, Beinwell nannte den Fingerhut nicht, Rucola das
      // Greiskraut nicht, Lauch die Herbstzeitlose nicht; 68 dieser Einträge galten als „sicher zu sammeln“, 47 zeigten gar keine Warnung. Die Tabelle ist die Regel für jeden künftigen Eintrag: Wer hier nach Art oder
      // Gattung passt und den Doppelgänger nicht nennt, macht den Fall rot. Belege je Paar: PR „Doppelgänger“. Gemüse aus dem Garten und Zimmerpflanzen zählen nicht (niemand sammelt sie wild).
      const r = await __seite.evaluate(() => {
        const PAARE = [
          // giftige Art (Binomen, wie in der Liste)  ·  geniessbare oder heilkundliche Arten, die mit ihr verwechselt werden  ·  Wort in der Warnung
          ['digitalis purpurea', /^(symphytum |borago |verbascum )/, /Fingerhut/],
          ['digitalis lanata', /^(symphytum |plantago lanceolata)/, /Fingerhut/],
          ['senecio vulgaris', /^(eruca |diplotaxis |valerianella )/, /Greiskraut|Kreuzkraut/],
          ['petasites hybridus', /^tussilago /, /Pestwurz/],
          ['adenostyles alliariae', /^tussilago /, /Alpendost/],
          ['arum maculatum', /^(rumex acetosa$|allium ursinum|(chenopodium|blitum) bonus-henricus)/, /Aronstab/],
          ['colchicum autumnale', /^allium (ursinum|ampeloprasum|triquetrum|tuberosum|cepa|sativum)/, /Herbstzeitlose/],
          ['narcissus pseudonarcissus', /^allium (cepa|ampeloprasum|triquetrum|tuberosum)/, /Narzisse/],
          ['mercurialis annua', /^valerianella /, /Bingelkraut/],
          ['conium maculatum', /^(angelica |chaerophyllum |heracleum |achillea nobilis)/, /Schierling/],
          ['cicuta virosa', /^(angelica |typha )/, /Wasserschierling/],
          ['iris pseudacorus', /^typha /, /Schwertlilie/],
          ['heracleum mantegazzianum', /^heracleum sphondylium/, /Riesen-?[Bb]ärenklau/],
          ['aconitum napellus', /^armoracia /, /Eisenhut/],
          ['helleborus viridis', /^asparagus /, /Nieswurz/],
          ['pteridium aquilinum', /^matteuccia /, /Adlerfarn/],
          ['sambucus ebulus', /^sambucus nigra/, /Zwerg-?[Hh]olunder|Attich/],
          ['atropa belladonna', /^(prunus avium|vaccinium myrtillus)/, /Tollkirsche/],
          ['paris quadrifolia', /^vaccinium myrtillus/, /Einbeere/],
          ['andromeda polifolia', /^vaccinium (uliginosum|vitis-idaea)/, /Rosmarinheide/],
          ['frangula alnus', /^prunus padus/, /Faulbaum/],
          ['aesculus hippocastanum', /^castanea /, /Rosskastanie/],
          ['lonicera xylosteum', /^ribes rubrum/, /Heckenkirsche/],
          ['daphne mezereum', /^ribes rubrum/, /Seidelbast/],
          ['amanita phalloides', /^(russula (parazurea|grisea)|amanita (caesarea|fulva|vaginata|crocea|strobiliformis)|lycoperdon |calvatia |bovista |phallus impudicus)/, /Knollenblätterpilz/],
          ['amanita pantherina', /^amanita (rubescens|spissa|excelsa)/, /Pantherpilz/],
          ['scleroderma citrinum', /^(lycoperdon |calvatia |bovista )/, /Kartoffelbovist/],
          ['galerina marginata', /^(flammulina velutipes|(cyclocybe|agrocybe) (aegerita|cylindracea)|kuehneromyces mutabilis|pholiota mutabilis)/, /Gifthäubling/],
          ['cortinarius rubellus', /^(cantharellus |craterellus tubaeformis)/, /Raukopf|Rauk[oö]pfe/],
          ['lepiota brunneoincarnata', /^macrolepiota /, /[Ss]chirmling/],
          ['tapinella panuoides', /^pleurotus ostreatus/, /Muschelkrempling/],
        ];
        // Doppelgänger ohne eigenen Eintrag in der Liste: der lateinische Name muss im Text stehen
        const OHNE = [['ornithogalum umbellatum', /^allium (ampeloprasum|triquetrum|tuberosum)/], ['lysimachia arvensis', /^stellaria media/], ['euphorbia maculata', /^portulaca oleracea/], ['pleurocybella porrigens', /^pleurotus (ostreatus|pulmonarius)/]];
        const zaehlt = x => (x.edible || x.medicinal) && !x._unverified && !/^(?:gemuese|hauspflanze)$/.test(x.cat), text = x => [x.lookalike, x.warning].join(' ');
        const merk = {}, kennt = x => merk[x.id] || (merk[x.id] = ((_gsArtenTreffer(text(x)) || {}).arten || []).map(y => _gsBinom(y.lat)));
        const aus = { n: 0, f: [], betroffen: {} }, nenne = (l) => l.slice(0, 4).map(x => x.id + ' ' + x.name).join(', ') + (l.length > 4 ? ' …' : '');
        PAARE.forEach(([gift, wer, wort]) => {
          const l = DB.filter(x => zaehlt(x) && wer.test(_gsBinom(x.lat))); aus.n += l.length; l.forEach(x => { aus.betroffen[x.id] = x; });
          if (!DB.some(x => (_gsBinom(x.lat) === gift || String(x.lat).toLowerCase() === gift.split(' ')[0] + ' sp.') && (x.tox | 0) >= 1)) aus.f.push('Aufbau: ' + gift + ' steht nicht als giftig in der Liste');
          if (!l.length) aus.f.push('Aufbau: zu ' + gift + ' passt keine Art mehr');
          const still = l.filter(x => !wort.test(x.warning || '')), blind = l.filter(x => wort.test(x.warning || '') && kennt(x).indexOf(gift) < 0 && text(x).toLowerCase().indexOf(gift) < 0);
          if (still.length) aus.f.push(still.length + '× ohne ' + gift + ' in der Warnung (' + nenne(still) + ')');
          if (blind.length) aus.f.push(blind.length + '× erkennt die App ' + gift + ' nicht (' + nenne(blind) + ')');
        });
        OHNE.forEach(([gift, wer]) => { const l = DB.filter(x => zaehlt(x) && wer.test(_gsBinom(x.lat))), k = l.filter(x => text(x).toLowerCase().indexOf(gift) < 0); aus.n += l.length; l.forEach(x => { aus.betroffen[x.id] = x; });
          if (!l.length || k.length) aus.f.push(l.length ? k.length + '× ohne ' + gift + ' (' + nenne(k) + ')' : 'Aufbau: zu ' + gift + ' passt keine Art mehr'); });
        const B = Object.keys(aus.betroffen).map(k => aus.betroffen[k]); aus.arten = B.length; delete aus.betroffen;
        // eine Warnung, die mit „Kein…“ beginnt, zählt in der App als Entwarnung; „nicht sammeln“ macht aus der Art eine geschützte
        const leer = B.filter(x => !_gsWarnungEcht(x.warning)), schutz = B.filter(x => !x.protected && GS_SAISON_SCHUTZ.test(x.warning || '')), sicher = B.filter(_gsSammelSicher);
        if (leer.length) aus.f.push(leer.length + '× keine echte Warnung (' + nenne(leer) + ')'); if (schutz.length) aus.f.push(schutz.length + '× gilt wegen eines Wortes als geschützt (' + nenne(schutz) + ')');
        if (sicher.length) aus.f.push(sicher.length + '× „sicher zu sammeln“ trotz Doppelgänger (' + nenne(sicher) + ')');
        // ein Merkmal ist keine Freigabe: „innen weiss = essbar“ stand bei den Bovisten, und auch der junge Kartoffelbovist ist innen weiss
        const frei = DB.filter(x => /=\s*(?:ess|geniess)bar/i.test([x.desc, x.uses, x.warning, x.lookalike].join(' '))); if (frei.length) aus.f.push(frei.length + '× ein Merkmal gilt als Freigabe (' + nenne(frei) + ')');
        const nebel = DB.filter(x => /^(clitocybe|lepista) nebularis/.test(_gsBinom(x.lat)) && (x.edible || !x.toxic)); if (nebel.length) aus.f.push('Nebelkappe gilt als essbar (' + nenne(nebel) + ')');
        // „Nicht essbar oder nur mit Fachkenntnis“ stand beim Knollenblätterpilz unter „Verwendung (Küche & Alltag)“, „nach langer Behandlung essbar“ bei einem giftigen Milchling
        const tipp = DB.filter(x => !x.edible && (x.toxic || x.tox > 1) && /fachkenntnis|kennern|nach (?:mehrfachem|langer) /i.test(x.uses || '') || (!x.edible && x.toxic && /nach langer behandlung|in rohem zustand/i.test(x.warning || ''))); if (tipp.length) aus.f.push(tipp.length + '× Giftiges klingt mit Übung essbar (' + nenne(tipp) + ')');
        // Gegenrichtung: „Jetzt sammeln“ hat in jedem Monat noch etwas vorzuschlagen
        aus.monate = Array.from({ length: 12 }, (_, m) => DB.filter(x => _gsInSaison(x, m) && gsIstEssbar(x) && !_gsArtGeschuetzt(x)).filter(x => { const a = _gsFundArt({ name: x.name }); return a && a.binom && a.kandidat && _gsSaisonMarke(_gsSaisonEintrag(a, m), false).k === 'sammelbar'; }).length);
        return aus;
      });
      if (r.n < 190) return { ok: false, warum: 'nur ' + r.n + ' Paare gefunden — die Tabelle greift nicht mehr' };
      if (r.monate.some(z => z < 3)) r.f.push('„Jetzt sammeln“ hat zu wenig Arten: ' + r.monate.join('/'));
      if (r.f.length) return { ok: false, warum: r.n + ' Paare, ' + r.f.length + ' Befunde: ' + r.f.join(' · ') };
      return { ok: true, info: r.n + ' Paare an ' + r.arten + ' Einträgen nennen ihren Doppelgänger · „Jetzt sammeln“ je Monat: ' + r.monate.join('/') };
    },
  },
  {
    name: 'Mein Plan · ohne Antwort vom Server steht dort nicht „0 von 0 übrig“, und jeder Plan nennt SEIN Tageslimit',
    lauf: async () => {
      // v33.126. Gemessen: sbFetch wirft ohne Netz nicht, es gibt { error } zurück; ein Gast bekommt { allowed:false, reason:'auth' }.
      // Beides ohne `limit` — das Fenster rechnete „0 von 0 übrig“. Und ein altes Plus-Abo las „bis 2000“, der Server gibt ihm 200.
      const r = await __seite.evaluate(async () => {
        const echt = window.sbFetch, alt = localStorage.getItem('gs_abo_plan'), aus = {};
        const lies = async (plan, antwort) => {
          localStorage.setItem('gs_abo_plan', plan); window.sbFetch = async () => antwort;
          await gsOpenMyPlan();
          return document.getElementById('gs-nl-modal').innerText;
        };
        try {
          aus.fehler = await lies('free', { error: { message: 'Failed to fetch', status: 0 } });
          aus.gast = await lies('free', { data: { allowed: false, reason: 'auth' }, error: null });
          aus.zahl = await lies('free', { data: { allowed: true, used: 3, limit: 15, remaining: 12, unlimited: false }, error: null });
          aus.plus = await lies('plus', {});
          aus.pro = await lies('pro', {});
        } finally {
          window.sbFetch = echt; closeModal('gs-nl-modal');
          if (alt === null) localStorage.removeItem('gs_abo_plan'); else localStorage.setItem('gs_abo_plan', alt);
        }
        return aus;
      });
      const f = [];
      ['fehler', 'gast'].forEach(k => { if (/0 von 0/.test(r[k])) f.push(k + ': „0 von 0 übrig“'); });
      if (!/nicht abrufbar/.test(r.fehler)) f.push('fehler: kein Hinweis');
      if (!/12 von 15/.test(r.zahl)) f.push('ein echtes Kontingent fehlt');
      if (!/Bis 200 KI/.test(r.plus)) f.push('Plus nennt nicht 200');
      if (!/Bis 2000 KI/.test(r.pro)) f.push('Pro nennt nicht 2000');
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Fehler, Gast, Zahl, Plus 200, Pro 2000' };
    },
  },
  {
    name: 'Navigation · jeder Zurueck-Druck wirkt, die Kamera bleibt aus, kein Uebergang bleibt haengen, kein Bildschirm ragt hinaus, der Scrollstand bleibt, ein Tipp daneben schliesst den Aufgaben-Zettel',
    lauf: async () => {
      // v33.126. Fuenf Funde an der sichtbaren App: Karte → Garten → Zurueck → Karte → Zurueck → KARTE; die Kamera
      // startete auf der Startseite, wenn man den Scanner in 200 ms wieder verliess; `both` liess auf bis zu 17 Elementen
      // einen transform stehen; „Mehr" war 101 px zu breit; „Wissen" sprang beim Zurueckkommen nach oben.
      const r = await __seite.evaluate(async () => {
        const W = ms => new Promise(z => setTimeout(z, ms));
        const f = []; const anfrage = window.gsRequestCamera, frei = cameraPermGranted; const stroeme = []; cameraPermGranted = true;
        // Seit #380 startet die Kamera im Takt des Tipps und wird beim Verlassen angehalten. Gemessen wird darum nicht der Start,
        // sondern was uebrig bleibt: ein echter Strom (Canvas), der erst nach dem Verlassen ankommt, muss zu sein.
        window.gsRequestCamera = async function () { await new Promise(x => setTimeout(x, 150)); const c = document.createElement('canvas'); c.width = c.height = 8; c.getContext('2d').fillRect(0, 0, 8, 8); const m = c.captureStream(); stroeme.push(m); return m; };
        const lebend = () => stroeme.filter(m => m.getTracks().some(t => t.readyState === 'live')).length;
        try {
          switchTab('home'); await W(60); _gsNavStack.length = 0; _gsNavStack.push('home');
          switchTab('map'); await W(40); switchTab('garden'); await W(40);
          const weg = []; for (let i = 0; i < 2; i++) { gsGoBack(); await W(40); weg.push(_gsCurrentTab); }
          if (weg.join() !== 'map,home') f.push('Karte → Garten → 2× Zurueck ergibt ' + weg.join(' → ') + ' (erwartet map → home)');
          switchTab('scanner'); await W(40); switchTab('home'); await W(500);
          if (!stroeme.length) f.push('Fall nicht hergestellt: die Kamera wurde nie angefragt');
          if (lebend()) f.push('die Kamera laeuft weiter, obwohl der Scanner schon verlassen ist');
          switchTab('scanner'); await W(500);
          if (lebend() !== 1) f.push('Gegenrichtung: wer beim Scanner bleibt, hat ' + lebend() + ' laufende Kameras (erwartet 1)');
          const ids = Array.from(document.querySelectorAll('.screen')).map(x => x.id.slice(7)); let gesehen = 0;
          for (const t of ids) {
            switchTab(t === 'home' ? 'favs' : 'home'); await W(20); switchTab(t);
            const s = document.getElementById('screen-' + t); const n = [s].concat(Array.from(s.children)).filter(e => e.getAnimations().some(a => a.playState === 'running')).length;
            if (n > 2) f.push(t + ': ' + n + ' Uebergaenge zugleich');
            // nicht fest warten: auf einem langsamen Rechner laeuft der Uebergang nach 260 ms noch
            let rest = 1; for (let i = 0; i < 40 && rest; i++) { await W(50); rest = [s].concat(Array.from(s.children)).filter(e => getComputedStyle(e).transform !== 'none').length; }
            gesehen++;
            if (rest) f.push(t + ': ' + rest + ' Element(e) behalten einen transform');
            // Zierde (position:absolute) darf ueberstehen, Inhalt nicht. Waagrecht rollende Leisten sind gewollt.
            const R = s.getBoundingClientRect();
            const breit = Array.from(s.querySelectorAll('div,section,button,ul,table')).find(e => { const b = e.getBoundingClientRect(); if (!b.width || b.right <= R.right + 2) return false;
              for (let p = e; p && p !== s; p = p.parentElement) { const c = getComputedStyle(p); if (c.position === 'absolute' || c.position === 'fixed' || (p !== e && c.overflowX !== 'visible')) return false; } return true; });
            if (breit) f.push(t + ': ragt ' + Math.round(breit.getBoundingClientRect().right - R.right) + ' px hinaus (' + (breit.id || breit.textContent.trim().slice(0, 24)) + ')');
          }
          if (gesehen < 12) f.push('nur ' + gesehen + ' Bildschirme gesehen');
          switchTab('wissen'); const w = document.getElementById('screen-wissen');
          for (let i = 0; i < 60 && w.scrollHeight < w.clientHeight + 250; i++) await W(50);
          w.scrollTop = 200; const vor = w.scrollTop;
          switchTab('garden'); await W(60); gsGoBack(); await W(120);
          if (vor < 100) f.push('„Wissen" liess sich nicht scrollen (' + vor + ') — Fall nicht hergestellt');
          else if (Math.abs(w.scrollTop - vor) > 20) f.push('„Wissen" steht nach dem Zurueck bei ' + w.scrollTop + ' statt ' + vor);
          // Zettel: die Faelligkeit stellt der Fall selbst her (fruehere Faelle haken ab).
          const p = myPlants.find(x => x && x.tasks && x.tasks.water && x.tasks.water.active); const pop = document.getElementById('gs-task-note-pop');
          if (!p) f.push('keine Pflanze mit Giess-Aufgabe — Zettel nicht pruefbar');
          else {
            const alt = p.tasks.water.lastDone, ver = p.tasks.water.snoozedUntil;
            try {
              p.tasks.water.lastDone = new Date(Date.now() - 60 * 864e5).toISOString(); delete p.tasks.water.snoozedUntil;
              switchTab('favs'); await W(60); gsRenderTaskNote(); gsToggleTaskNote(true); gsToggleTaskNote();
              const auf = () => pop.style.display !== 'none' && !!pop.innerHTML;
              if (!auf()) f.push('der Aufgaben-Zettel geht nicht auf — Fall nicht hergestellt');
              else {
                pop.firstElementChild.click(); if (!auf()) f.push('ein Tipp IN den Aufgaben-Zettel schliesst ihn');
                document.getElementById('screen-favs').click(); if (auf()) f.push('der Aufgaben-Zettel bleibt nach einem Tipp daneben offen');
              }
            } finally { p.tasks.water.lastDone = alt; if (ver !== undefined) p.tasks.water.snoozedUntil = ver; gsToggleTaskNote(true); }
          }
          return { f, gesehen };
        } finally { window.gsRequestCamera = anfrage; cameraPermGranted = frei; try { switchTab('home'); } catch (_) {} }
      });
      if (r.f.length) return { ok: false, warum: r.f.slice(0, 6).join(' · ') };
      return { ok: true, info: r.gesehen + ' Bildschirme · Zurueck zaehlt jeden Druck · Kamera nur beim Scanner · nichts bleibt haengen, nichts ragt hinaus · Zettel schliesst' };
    },
  },
  {
    name: 'Zweite Sitzung · die Artenliste sieht beim zweiten Start aus wie beim ersten — keine Aufbereitung im Arbeitsspeicher haengt an einem Schalter im Geraetespeicher',
    lauf: async () => {
      // v33.72. Gemessen: `gsNormalizeCatEmojis` und `gsAutoFillLookalikes` bereiten
      // die Artenliste IM ARBEITSSPEICHER auf — und stiegen aus, sobald ein
      // Schalter im Geraetespeicher stand (`gs_emoji_normalized_v2`,
      // `gs_lookalike_filled`), den sie beim ersten Lauf selbst setzten. Die
      // Liste wird aber bei jedem Start frisch aus data/plants.v1.js gebaut.
      // Folge: erste Sitzung 160 Arten mit generischem Symbol und 0 ohne
      // Verwechslungshinweis — ab der zweiten 1'971 und 1'435. Und JEDER
      // Pruefstand beginnt mit leerem Speicher, misst also immer die erste.
      // Dieser Fall laedt die App zweimal im SELBEN Speicher und haelt beide
      // Listen Eintrag fuer Eintrag gegeneinander.
      const ctx = await __browser.newContext({ viewport: { width: 412, height: 915 } });
      try {
        const p = await ctx.newPage();
        await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
        await p.addInitScript(SEED);
        const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
        const bild = async () => {
          // Die Aufbereitung laeuft zeitversetzt (2 s und 4 s nach dem Start).
          // Gewartet wird auf die LISTE, dann eine feste Spanne dahinter.
          for (let i = 0; i < 80; i++) {
            const da = await p.evaluate(() => typeof DB !== 'undefined' && DB.length > 100);
            if (da) break;
            await p.waitForTimeout(250);
          }
          await p.waitForTimeout(6500);
          return p.evaluate(() => {
            const gen = ['🌿', '⬜', '', '🔬'];
            const zeile = (s) => [s.id, s.emoji, s.lookalike || '', s.warning || '', s.uses || '', s.tox, s.edible ? 1 : 0].join('|');
            const schalter = [];
            for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/_filled|_normalized/.test(k)) schalter.push(k); }
            return {
              n: DB.length,
              generisch: DB.filter(s => gen.includes(s.emoji)).length,
              ohneHinweis: DB.filter(s => !s.lookalike || s.lookalike === '–').length,
              zeilen: DB.map(zeile),
              schalter,
            };
          });
        };
        await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
        const eins = await bild();
        await p.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
        const zwei = await bild();
        if (eins.n < 4000 || zwei.n < 4000) return { ok: false, warum: 'Artenliste nicht geladen (' + eins.n + ' / ' + zwei.n + ') — der Fall hat nichts gemessen' };
        const anders = [];
        for (let i = 0; i < eins.zeilen.length; i++) if (eins.zeilen[i] !== zwei.zeilen[i]) anders.push(i);
        if (eins.n !== zwei.n || anders.length) {
          return { ok: false, warum: 'zweite Sitzung weicht ab: ' + anders.length + ' von ' + eins.n + ' Eintraegen anders · generisches Symbol ' + eins.generisch + ' → ' + zwei.generisch +
            ' · ohne Verwechslungshinweis ' + eins.ohneHinweis + ' → ' + zwei.ohneHinweis + ' · z.B. „' + String(eins.zeilen[anders[0]]).slice(0, 60) + '" → „' + String(zwei.zeilen[anders[0]]).slice(0, 60) + '"' };
        }
        // Gegenrichtung: die Aufbereitung muss ueberhaupt etwas getan haben, sonst
        // waeren zwei unaufbereitete Listen ebenfalls gleich.
        if (eins.generisch > 500 || eins.ohneHinweis > 0) return { ok: false, warum: 'die Aufbereitung ist in KEINER Sitzung gelaufen (generisch ' + eins.generisch + ', ohne Hinweis ' + eins.ohneHinweis + ') — zwei gleiche, unaufbereitete Listen' };
        if (zwei.schalter.length) return { ok: false, warum: 'im Geraetespeicher steht wieder ein Schalter fuer eine Aufbereitung im Arbeitsspeicher: ' + zwei.schalter.join(', ') };
        return { ok: true, info: eins.n + ' Eintraege, zweimal im selben Speicher geladen — alle gleich · generisches Symbol ' + zwei.generisch + ' · ohne Verwechslungshinweis ' + zwei.ohneHinweis + ' · kein Aufbereitungs-Schalter im Speicher' };
      } finally { await ctx.close(); }
    },
  },
  {
    name: 'Kaputter Speicher · kein einzelner Wert im Geraetespeicher verhindert den Start — abgeschnittenes JSON, null, {} und [null] in JEDEM gelesenen Schluessel: die App startet und laeuft fehlerfrei durch alle Tabs',
    lauf: async () => {
      // v33.72 (Audit „robust", nachgestellt). Das Hauptskript las gs_market,
      // gs_recipes und gs_remedies beim PARSEN mit `JSON.parse(stored)` ohne Halt
      // und `arr.map(…)` ohne Formpruefung. EIN kaputter Wert (voller Speicher
      // mitten im Schreiben, ein Backup in alter Form) liess das ganze Skript
      // sterben: GS_VERSION undefiniert, der Ladebildschirm blieb stehen —
      // gemessen mit sieben Formen, in jeder. Die Integritaetspruefung, die
      // genau das reparieren soll, lief erst 1,5 s NACH dem Lesen und kannte die
      // Schluessel nicht. Der Fall setzt JEDEN Schluessel, den der Quelltext
      // liest, auf den kaputten Wert (nur die Sitzung bleibt, sonst prueft man den
      // Anmeldebildschirm) und geht durch die App.
      const quelle = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
      const keys = new Set();
      for (const m of quelle.matchAll(/(?:getItem|safeGetItem|gsStore\.get|gsStore\.getJSON|_gsListeLesen|_gsObjektLesen)\(\s*'((?:gs_|ps_|greenscan_)[A-Za-z0-9_]+)'/g)) keys.add(m[1]);
      const liste = [...keys].filter(k => !/^gs_sb_|^gs_supabase|^gs_consent$/.test(k));
      if (liste.length < 120) return { ok: false, warum: 'nur ' + liste.length + ' Schluessel im Quelltext gefunden — der Fall misst offenbar etwas anderes' };
      const PROBEN = ['{"a":', 'null', '{}', '[null]'];
      const klagen = [];
      for (const probe of PROBEN) {
        const ctx = await __browser.newContext({ viewport: { width: 412, height: 915 } });
        try {
          const p = await ctx.newPage();
          const errs = [];
          p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
          await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
          await p.addInitScript(SEED);
          await p.addInitScript(([ks, v]) => { ks.forEach(k => { try { localStorage.setItem(k, v); } catch (_) {} }); }, [liste, probe]);
          await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
          await p.waitForTimeout(4500);
          const start = await p.evaluate(() => {
            const sp = document.getElementById('gs-splash');
            return { version: typeof GS_VERSION === 'string', splash: !!(sp && getComputedStyle(sp).display !== 'none' && sp.getClientRects().length), db: typeof DB !== 'undefined' ? DB.length : -1 };
          });
          if (!start.version || start.splash) { klagen.push(JSON.stringify(probe) + ': die App startet NICHT (GS_VERSION ' + (start.version ? 'da' : 'undefiniert') + ', Ladebildschirm ' + (start.splash ? 'steht noch' : 'weg') + (errs.length ? ' — ' + errs[0] : '') + ')'); continue; }
          const sync = await p.evaluate(async () => {
            document.documentElement.classList.remove('gs-preauth'); window.gsRequire = () => true;
            const w = (ms) => new Promise(r => setTimeout(r, ms)); const f = [];
            for (const t of ['home', 'garden', 'wissen', 'favs', 'search', 'social', 'market', 'recipes', 'remedies', 'map', 'scanner', 'settings', 'home']) { try { switchTab(t); } catch (e) { f.push(t + ': ' + e.message); } await w(300); }
            // v33.72 (Gegenlesen): drei der sieben Namen gab es nicht (openSettings,
            // gsOpenKalender, gsOpenMesswerte) — `typeof … === 'function'` liess sie STILL
            // aus, und ausgerechnet Kalender und Messwerte lesen viele der verdorbenen
            // Schluessel. Ein Name, den es nicht gibt, ist jetzt ein Fehler des Falls;
            // die Einstellungen sind ein Tab (oben).
            for (const n of ['gsOpenLina', 'gsKalenderOeffnen', 'openErnteTracking', 'gsMesswerteOeffnen', 'openDailyQuiz', 'gsOpenNaturjahr']) {
              if (typeof window[n] !== 'function') { f.push(n + ': gibt es nicht — der Fall oeffnet ein Fenster, das es nicht gibt'); continue; }
              try { await window[n](); } catch (e) { f.push(n + ': ' + e.message); }
              await w(300); try { document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id)); } catch (_) {}
            }
            return f;
          });
          const alle = [...new Set(errs.concat(sync))];
          if (alle.length) klagen.push(JSON.stringify(probe) + ': ' + alle.length + ' Fehler beim Durchgehen — ' + alle.slice(0, 3).join(' | '));
        } finally { await ctx.close(); }
      }
      if (klagen.length) return { ok: false, warum: klagen.slice(0, 3).join(' · ') + (klagen.length > 3 ? ' · … (' + klagen.length + ')' : '') };
      return { ok: true, info: liste.length + ' gelesene Schluessel × ' + PROBEN.length + ' kaputte Formen (' + PROBEN.join(' · ') + ') — jedes Mal gestartet, 12 Tabs (mit den Einstellungen) und 6 Fenster ohne Fehler' };
    },
  },
  {
    name: 'Drei kleine Zusagen · die Community-Suche unterscheidet „nicht geladen" von „keine Treffer", der Backup-Import nimmt keine falsche Form an, und der Baum-Planer sagt „Gespeichert" erst nach dem Blick auf die Antwort',
    lauf: async () => {
      // v33.72 (Audit „robust", alle drei bestaetigt).
      const r = await __seite.evaluate(async () => {
        const o = {};
        // ── Community-Suche: Fehler · leer · ein Treffer ──
        let body = document.getElementById('gs-community-body'); let neu = false;
        if (!body) { body = document.createElement('div'); body.id = 'gs-community-body'; document.body.appendChild(body); neu = true; }
        const echt = window.sbFetch;
        const lauf = async (antwort) => { window.sbFetch = async () => antwort; body.innerHTML = ''; await gsCommunitySearch('anna'); return body.textContent.replace(/\s+/g, ' ').trim(); };
        try {
          o.fehler = await lauf({ data: null, error: { message: 'JWT expired', status: 401 }, status: 401 });
          o.leer = await lauf({ data: [], error: null, status: 200 });
          o.treffer = await lauf({ data: [{ id: 'u1', display_name: 'Anna Prüfstand', username: 'anna' }], error: null, status: 200 });
        } finally { window.sbFetch = echt; if (neu) body.remove(); }
        // ── Backup-Import: falsche Form wird abgelehnt, nichts wird angefasst ──
        const mp0 = JSON.stringify(myPlants), g0 = JSON.stringify(gardens);
        const erg = _gsBackupEinspielen({ version: 16, exportDate: new Date().toISOString(), myPlants: { a: 1 }, gardens: 'x' });
        o.form = erg; o.unberuehrt = JSON.stringify(myPlants) === mp0 && JSON.stringify(gardens) === g0;
        return o;
      });
      const f = [];
      if (/Keine Treffer/.test(r.fehler)) f.push('Serverfehler 401 → „' + r.fehler.slice(0, 60) + '" — das sieht aus wie „nichts gefunden"');
      if (!/nicht geladen/.test(r.fehler)) f.push('der Fehlerfall sagt nicht, dass nicht geladen wurde: „' + r.fehler.slice(0, 80) + '"');
      if (!/Keine Treffer/.test(r.leer)) f.push('eine leere Antwort sagt nicht „Keine Treffer": „' + r.leer.slice(0, 60) + '"');
      if (/Keine Treffer|nicht geladen/.test(r.treffer) || !r.treffer) f.push('ein Treffer wird nicht gezeigt: „' + r.treffer.slice(0, 60) + '"');
      if (!r.form || r.form.ok !== false || r.form.grund !== 'form') f.push('Backup mit myPlants als Objekt wird angenommen: ' + JSON.stringify(r.form));
      else if ((r.form.felder || []).join(',') !== 'gardens,myPlants') f.push('die Ablehnung nennt nicht die falschen Felder: ' + JSON.stringify(r.form.felder));
      if (!r.unberuehrt) f.push('ein abgelehntes Backup hat trotzdem etwas veraendert');
      // ── Baum-Planer: Quelltext — der gruene Knopf steht NACH dem Blick auf die Rueckgabe ──
      const idx = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
      const a = idx.indexOf('window._gsTPsave = async function(btn){'), e = idx.indexOf('window._gsTPloadSaved', a);
      const rumpf = a > 0 && e > a ? idx.slice(a, e) : '';
      if (!rumpf) f.push('_gsTPsave nicht gefunden');
      else {
        // Gesucht wird HINTER dem Aufruf — der Kommentar davor nennt `local_failed` auch
        // (eine Suche im eigenen Text findet zuerst den Text UEBER die Sache, v33.41).
        const iSave = rumpf.indexOf('gsPlans.save('), iBlick = rumpf.indexOf('local_failed', iSave), iGruen = rumpf.indexOf("L('tp_saved'", iSave);
        if (!(iSave > 0 && iBlick > iSave && iGruen > iBlick)) f.push('_gsTPsave: „Gespeichert" steht nicht hinter dem Blick auf die Rueckgabe (save ' + iSave + ', local_failed ' + iBlick + ', Meldung ' + iGruen + ')');
        if (!/e\s*=\s*await gsPlans\.save\(/.test(rumpf)) f.push('_gsTPsave verwirft die Rueckgabe von gsPlans.save');
      }
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'Suche: 401 → „' + r.fehler.slice(0, 38) + '…" · leer → Keine Treffer · Treffer → Karte · Backup falscher Form: abgelehnt (' + r.form.felder.join(', ') + '), nichts veraendert · Baum-Planer liest die Rueckgabe' };
    },
  },
  {
    name: 'Rechtstexte vor der Anmeldung · die zwei Links im Registrierformular zeigen ein Fenster, das man SIEHT — über dem Anmeldebildschirm, mit Text, und Escape schliesst es',
    lauf: async () => {
      // v33.72 (Audit „CSS/HTML", gefahren mit dem gespeicherten Workflow).
      // „Ich akzeptiere die Datenschutzerklaerung & Nutzungsbedingungen" — beide
      // Links oeffnen #modal-rechtlich, einen Nachfahren von #app. Ohne Anmeldung
      // ist #app `display:none!important` (html.gs-preauth), und #gs-onboarding
      // liegt auf z-index 9999999. Gemessen gegen den Stand davor: `.open` gesetzt,
      // Scrollen gesperrt, 0 Rechtecke — ein Fenster, das niemand sieht.
      // Dieser Fall laedt die App OHNE Anmeldung (kein Seed) und klickt die
      // echten Links; die Gegenrichtung laeuft auf der angemeldeten Seite.
      const ctx = await __browser.newContext({ viewport: { width: 412, height: 800 } });
      let r;
      try {
        const p = await ctx.newPage();
        await p.route('**', q => q.request().url().startsWith('file:') ? q.continue() : q.abort());
        await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
        await p.waitForTimeout(2500);
        r = await p.evaluate(async () => {
          const warte = (ms) => new Promise((res) => setTimeout(res, ms));
          const o = { steht: document.documentElement.classList.contains('gs-preauth'), app: getComputedStyle(document.getElementById('app')).display };
          onbShowRegister(); await warte(500);
          const m = document.getElementById('modal-rechtlich');
          const mess = () => {
            const box = m.querySelector('.modal, .obox, .mpanel') || m;
            const q = box.getBoundingClientRect();
            const oben = document.elementFromPoint(q.left + q.width / 2, q.top + 30);
            const txt = (document.getElementById('legal-content') || {}).innerText || '';
            return { open: m.classList.contains('open'), rechtecke: m.getClientRects().length, hoehe: Math.round(q.height), oben: !!(oben && m.contains(oben)), text: txt.trim().replace(/\s+/g, ' ').slice(0, 40) };
          };
          const l1 = document.querySelector('#gs-onboarding [onclick*="onbOpenPrivacy"]');
          const l2 = document.querySelector('#gs-onboarding [onclick*="onbOpenTerms"]');
          o.links = [l1, l2].map((l) => !!l && l.getClientRects().length > 0);
          if (!l1 || !l2) return o;
          l1.click(); await warte(700);
          o.datenschutz = mess();
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await warte(500);
          o.nachEscape = { open: m.classList.contains('open'), overflow: document.body.style.overflow, anmeldung: getComputedStyle(document.getElementById('gs-onboarding')).display };
          l2.click(); await warte(700);
          o.agb = mess();
          closeModal('modal-rechtlich'); await warte(400);
          return o;
        });
      } finally { await ctx.close(); }
      const f = [];
      if (!r.steht || r.app !== 'none') return { ok: false, warum: 'der Anmeldebildschirm steht in diesem Aufbau nicht (gs-preauth: ' + r.steht + ', #app: ' + r.app + ') — der Fall misst etwas anderes' };
      if (!r.links || !r.links[0] || !r.links[1]) return { ok: false, warum: 'die zwei Links im Registrierformular sind nicht sichtbar (' + JSON.stringify(r.links) + ')' };
      const pruef = (was, x, wort) => {
        if (!x.open) f.push(was + ': Fenster nicht offen');
        else if (!x.rechtecke || x.hoehe < 200) f.push(was + ': Fenster ist „offen", aber nicht zu sehen (' + x.rechtecke + ' Rechtecke, ' + x.hoehe + ' px hoch)');
        else if (!x.oben) f.push(was + ': Fenster liegt UNTER dem Anmeldebildschirm');
        if (x.text.indexOf(wort) < 0) f.push(was + ': Text beginnt mit „' + x.text + '" statt mit „' + wort + '"');
      };
      pruef('Datenschutzerklärung', r.datenschutz, 'Datenschutz');
      pruef('Nutzungsbedingungen', r.agb, 'Geschäftsbedingungen');
      if (r.nachEscape.open) f.push('Escape schliesst das Fenster nicht');
      if (r.nachEscape.overflow === 'hidden') f.push('nach dem Schliessen bleibt das Scrollen gesperrt');
      if (r.nachEscape.anmeldung === 'none') f.push('Escape hat den Anmeldebildschirm mit geschlossen');
      // Gegenrichtung: angemeldet geht dasselbe Fenster auf seiner ALTEN Ebene auf.
      const g = await __seite.evaluate(async () => {
        const warte = (ms) => new Promise((res) => setTimeout(res, ms));
        const m = document.getElementById('modal-rechtlich');
        // Der Pseudo-Token der Beispieldaten ist keine echte Sitzung: nach dem
        // Start legt die App den Anmeldebildschirm ueber alles (gemessen:
        // display:flex). „Angemeldet" wird deshalb HERGESTELLT, wie es
        // render_check und contrast_check tun — und danach zurueckgestellt.
        const ob = document.getElementById('gs-onboarding');
        const alt = ob ? ob.style.cssText : '';
        if (ob) ob.style.setProperty('display', 'none', 'important');
        try {
          openLegalModal('impressum'); await warte(600);
          const o = { open: m.classList.contains('open'), rechtecke: m.getClientRects().length, z: getComputedStyle(m).zIndex, text: (document.getElementById('legal-content').innerText || '').trim().slice(0, 20) };
          closeModal('modal-rechtlich'); await warte(400);
          return o;
        } finally { if (ob) ob.style.cssText = alt; }
      });
      if (!g.open || !g.rechtecke) f.push('Gegenrichtung: angemeldet geht das Fenster nicht auf');
      if (parseInt(g.z, 10) > 100000) f.push('Gegenrichtung: angemeldet liegt das Fenster auf z-index ' + g.z + ' — die Ebene über der Anmeldung gilt nur dort');
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'ohne Anmeldung: beide Fenster sichtbar (' + r.datenschutz.hoehe + ' px), über dem Anmeldebildschirm, Escape schliesst nur das Fenster · angemeldet: z-index ' + g.z };
    },
  },
  {
    name: 'Web-Root · jedes Verzeichnis und jede Datei im Wurzelverzeichnis ist entweder Auslieferung (mit Grund) oder traegt noindex in _headers UND Disallow in robots.txt',
    lauf: async () => {
      // Seit dem Merge mit main (v33.59) EIN Fall: main hatte fuer dieselbe Regel (Brett e383) einen
      // zweiten mit eigener OEFFENTLICH-Liste — zwei Listen fuer eine Regel. Dieser prueft dieselben
      // Verzeichnisse und dazu die Dateien im Wurzelverzeichnis.
      // v33.72 (brett:2026-11-11-e383). Der Web-Root IST das Repo (kein Build).
      // Seit v32.69 tragen docs/, supabase/, scripts/ und store/ `noindex` — eine
      // Liste, die niemand nachzog: android/ (v33.49), store-assets/, .claude/
      // und .github/ kamen ohne Block dazu, und im Wurzelverzeichnis lag eine
      // interne Audit-Datei als JSON, die `/*.md` nicht erfasst. Dieser Fall
      // haelt das Wurzelverzeichnis gegen zwei Listen: was die App braucht
      // (mit Grund), und was `_headers` UND `robots.txt` fernhalten.
      const wurzel = path.resolve(__dirname, '..');
      const OEFFENTLICH = {
        'assets': 'Leaflet, Three.js und Schriften — index.html laedt sie',
        'data': 'Artenliste und Changelog-Archiv',
        'icons': 'PWA-Icons aus manifest.json',
        '.well-known': 'assetlinks.json — die Android-App weist sich damit aus',
      };
      const DATEI_OEFFENTLICH = /^(index\.html|install\.html|offline\.html|privacy\.html|404\.html|manifest\.json|sw\.js|robots\.txt|sitemap\.xml|_headers|_redirects|favicon\.ico|favicon-\d+\.png|apple-touch-icon\.png)$/;
      const OHNE_BELANG = { '.gitignore': 'eine Liste von Dateinamen, kein Inhalt', 'netlify.toml': 'Bau-Anweisung fuer Netlify, kein Inhalt' };
      let eintraege;
      try {
        const aus = require('child_process').execFileSync('git', ['ls-files'], { cwd: wurzel, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
        eintraege = [...new Set(aus.split('\n').filter(Boolean).map(z => z.split('/')[0] + (z.includes('/') ? '/' : '')))];
      } catch (_) {
        eintraege = fs.readdirSync(wurzel, { withFileTypes: true }).filter(d => d.name !== '.git' && d.name !== 'node_modules').map(d => d.name + (d.isDirectory() ? '/' : ''));
      }
      if (eintraege.length < 20) return { ok: false, warum: 'nur ' + eintraege.length + ' Eintraege im Wurzelverzeichnis gefunden — der Fall misst offenbar etwas anderes' };
      const kopf = fs.readFileSync(path.join(wurzel, '_headers'), 'utf8').split('\n');
      const noindex = new Set();
      for (let i = 0; i < kopf.length; i++) {
        if (!/^\//.test(kopf[i])) continue;
        for (let j = i + 1; j < kopf.length && /^\s+\S/.test(kopf[j]); j++) if (/X-Robots-Tag:\s*noindex/i.test(kopf[j])) noindex.add(kopf[i].trim());
      }
      const robots = fs.readFileSync(path.join(wurzel, 'robots.txt'), 'utf8');
      const ab = robots.lastIndexOf('User-agent: *');
      const sperren = new Set([...robots.slice(ab).matchAll(/^Disallow:\s*(\S+)/gm)].map(m => m[1]));
      const f = []; let dirs = 0, intern = 0;
      eintraege.forEach((e) => {
        if (e.endsWith('/')) {
          dirs++;
          const d = e.slice(0, -1);
          if (OEFFENTLICH[d]) return;
          intern++;
          if (!noindex.has('/' + d + '/*')) f.push(d + '/ hat keinen noindex-Block in _headers (und steht nicht mit Grund in OEFFENTLICH)');
          if (!sperren.has('/' + d + '/')) f.push(d + '/ fehlt als Disallow in robots.txt');
        } else {
          if (DATEI_OEFFENTLICH.test(e) || OHNE_BELANG[e]) return;
          const end = (e.match(/\.[A-Za-z0-9]+$/) || [''])[0];
          if (!end || !noindex.has('/*' + end) || !sperren.has('/*' + end + '$')) f.push('Datei ' + e + ' im Wurzelverzeichnis: weder Auslieferung noch von einem Muster in _headers UND robots.txt erfasst — interne Dateien gehoeren nach docs/');
        }
      });
      Object.keys(OEFFENTLICH).forEach((d) => { if (eintraege.indexOf(d + '/') < 0) f.push('OEFFENTLICH nennt ' + d + '/, das es nicht gibt'); if (noindex.has('/' + d + '/*')) f.push(d + '/ steht in OEFFENTLICH und traegt zugleich noindex'); });
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: dirs + ' Verzeichnisse: ' + Object.keys(OEFFENTLICH).length + ' Auslieferung (mit Grund), ' + intern + ' intern mit noindex + Disallow · keine interne Datei ausserhalb der Muster' };
    },
  },
  {
    name: 'Deep-Link · ein ?screen=-Wert ohne Bildschirm fuehrt auf die Startseite statt ins Leere — und Sitemap wie Manifest nennen nur Werte, die es gibt',
    lauf: async () => {
      // v33.72 (Audit „Auslieferung"). `?screen=light` stand in sitemap.xml;
      // gsHandleShortcutUrl reichte den Wert roh an switchTab, das ALLE Bildschirme
      // ausblendet und keinen zeigt, wenn es `screen-<wert>` nicht gibt.
      const wurzel = path.resolve(__dirname, '..');
      const idx = fs.readFileSync(path.join(wurzel, 'index.html'), 'utf8');
      const ids = new Set([...idx.matchAll(/id="screen-([a-z0-9_-]+)"/g)].map(m => m[1]));
      const a = idx.indexOf('var SCREEN_MAP = {'), e = idx.indexOf('};', a);
      const karte = {}; for (const m of idx.slice(a, e).matchAll(/'([a-z0-9_-]+)'\s*:\s*'([a-z0-9_-]+)'/g)) karte[m[1]] = m[2];
      if (ids.size < 10 || Object.keys(karte).length < 8) return { ok: false, warum: 'nur ' + ids.size + ' Bildschirme / ' + Object.keys(karte).length + ' Zuordnungen gefunden — der Fall misst offenbar etwas anderes' };
      const f = [];
      const werte = [];
      for (const d of ['sitemap.xml', 'manifest.json']) {
        const t = fs.readFileSync(path.join(wurzel, d), 'utf8');
        for (const m of t.matchAll(/[?&]screen=([A-Za-z0-9_-]+)/g)) werte.push([d, m[1]]);
      }
      if (werte.length < 4) return { ok: false, warum: 'nur ' + werte.length + ' ?screen=-Werte in Sitemap und Manifest gefunden' };
      werte.forEach(([d, w]) => { const ziel = karte[w] || w; if (!ids.has(ziel)) f.push(d + ' nennt ?screen=' + w + ' — einen Bildschirm „' + ziel + '" gibt es nicht'); });
      const r = await __seite.evaluate(async () => {
        const adr = location.href;
        const lies = () => Array.from(document.querySelectorAll('.screen.active')).map(x => x.id);
        try {
          history.replaceState(null, '', location.pathname + '?screen=gibtsnicht');
          gsHandleShortcutUrl();
          await new Promise(res => setTimeout(res, 1200));
          const unbekannt = lies();
          history.replaceState(null, '', location.pathname + '?screen=garten');
          gsHandleShortcutUrl();
          await new Promise(res => setTimeout(res, 1200));
          const bekannt = lies();
          return { unbekannt, bekannt };
        } finally { try { history.replaceState(null, '', adr); switchTab('home'); } catch (_) {} }
      });
      if (r.unbekannt.length !== 1 || r.unbekannt[0] !== 'screen-home') f.push('?screen=gibtsnicht → aktive Bildschirme: ' + (r.unbekannt.join(',') || 'KEINER') + ' (erwartet genau screen-home)');
      if (r.bekannt.length !== 1 || r.bekannt[0] !== 'screen-garden') f.push('Gegenrichtung: ?screen=garten → ' + (r.bekannt.join(',') || 'keiner') + ' (erwartet screen-garden)');
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: werte.length + ' Werte aus Sitemap und Manifest, alle mit Ziel · ?screen=gibtsnicht → Startseite · ?screen=garten → Garten' };
    },
  },
  {
    name: 'B3 · Service Worker: kein skipWaiting beim Install; SKIP_WAITING nur auf Befehl der App; der Banner schickt ihn',
    lauf: async () => {
      const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const iStart = sw.indexOf("addEventListener('install'"), iEnd = sw.indexOf("addEventListener('activate'");
      if (iStart < 0 || iEnd < 0) return { ok: false, warum: 'install/activate-Handler nicht gefunden' };
      const install = sw.slice(iStart, iEnd).replace(/\/\/.*$/gm, '');
      if (/skipWaiting/.test(install)) return { ok: false, warum: 'install ruft skipWaiting — der Worker aktiviert sich selbst' };
      const mStart = sw.indexOf("addEventListener('message'");
      const msg = sw.slice(mStart, mStart + 600);
      if (!/SKIP_WAITING/.test(msg) || !/self\.skipWaiting\(\)/.test(msg)) return { ok: false, warum: 'message-Handler ohne SKIP_WAITING → skipWaiting' };
      if (!/postMessage\(\{ type: 'SKIP_WAITING' \}\)/.test(idx)) return { ok: false, warum: 'index.html schickt kein SKIP_WAITING' };
      const claim = /clients\.claim\(\)/.test(sw.slice(iEnd, iEnd + 800));
      return { ok: true, info: 'install ohne skipWaiting · message SKIP_WAITING → skipWaiting · Banner schickt SKIP_WAITING · activate ' + (claim ? 'mit' : 'ohne') + ' claim' };
    },
  },
  {
    // v33.01 — die Regel aus v31.36 hatte keinen Ausloeser. GS_RELEASES wurde
    // damals geteilt (12 inline, der Rest in data/releases.v1.js, erst beim
    // Oeffnen des Changelogs nachgeladen), weil 383 Eintraege 787 KB gross
    // waren und bei JEDEM Kaltstart geparst wurden. Aus den 12 waren am
    // 08.09.2026 wieder 100 geworden — 138,2 KB. Niemand hat etwas falsch
    // gemacht: jede Sitzung hat brav oben einen Eintrag angehaengt, und
    // „wenn die Liste zu lang wird" stand nur in einem Kommentar.
    // Dazu die zweite Pflicht aus CLAUDE.md §3.1, die ebenfalls niemand mass:
    // GS_RELEASES[0].v MUSS der laufenden GS_VERSION entsprechen — sonst
    // bleibt „Was ist neu" bei jedem Nutzer aus, still (v31.13).
    name: 'Changelog · die Inline-Liste bleibt klein (Deckel 20), GS_RELEASES[0] gehoert zur laufenden Version, sw.js VERSION und meta app-version passen dazu, und kein Eintrag steht doppelt oder ist beim Umzug ins Archiv verlorengegangen',
    lauf: async () => {
      const DECKEL = 20;
      const idx = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
      const arc = fs.readFileSync(path.resolve(__dirname, '..', 'data', 'releases.v1.js'), 'utf8');
      const holen = (text, marke) => {
        const i = text.indexOf(marke); if (i < 0) return null;
        const s = text.indexOf('[', i), rest = text.slice(s), m = rest.match(/\n\];/);
        return m ? rest.slice(0, m.index + 2) : null;
      };
      const roh = holen(idx, 'window.GS_RELEASES = ['), rohA = holen(arc, 'window.GS_RELEASES_ARCHIVE = [');
      if (!roh) return { ok: false, warum: 'GS_RELEASES-Block in index.html nicht gefunden' };
      if (!rohA) return { ok: false, warum: 'GS_RELEASES_ARCHIVE-Block in data/releases.v1.js nicht gefunden' };
      let inline, archiv;
      try { inline = eval(roh); archiv = eval(rohA); }
      catch (e) { return { ok: false, warum: 'Liste nicht auswertbar: ' + e.message.split('\n')[0] }; }
      const kb = (roh.length / 1024).toFixed(1);

      // 1 · Deckel. Der Gewinn der Auslagerung ist der NICHT geparste Teil.
      if (inline.length > DECKEL) return { ok: false, warum: 'Inline-Liste hat ' + inline.length + ' Eintraege (' + kb + ' KB) — Deckel ist ' + DECKEL + '. Die aeltesten wandern an den ANFANG von data/releases.v1.js (CLAUDE.md §3.1); der Dialog braucht nur GS_RELEASES[0], den Changelog laedt gsLoadReleaseArchive() nach.' };

      // 2 · Der oberste Eintrag gehoert zur laufenden Version.
      const mv = idx.match(/GS_VERSION\s*=\s*'(v[\d.]+)'/);
      if (!mv) return { ok: false, warum: 'GS_VERSION nicht gefunden' };
      if (!inline.length) return { ok: false, warum: 'Inline-Liste ist leer — „Was ist neu" kann nie erscheinen' };
      if (inline[0].v !== mv[1]) return { ok: false, warum: 'GS_RELEASES[0] ist ' + inline[0].v + ', die App laeuft auf ' + mv[1] + ' — showWhatsNew bricht ab und stempelt gs_seen_version NICHT; kein Nutzer sieht Release-Notizen (v31.13)' };

      // 2b · v33.25: sw.js VERSION und meta app-version gehoeren zur selben Version.
      // Ein Deploy ohne sw.js-Bump erzeugt nie ein updatefound — kein Banner,
      // kein Update ohne Klick, und niemand merkt es, bis ein Telefon alt bleibt.
      const sw = fs.readFileSync(path.resolve(__dirname, '..', 'sw.js'), 'utf8');
      const msw = sw.match(/const VERSION = '([^']+)'/);
      if (!msw) return { ok: false, warum: 'sw.js: const VERSION nicht gefunden' };
      if (msw[1] !== 'gs-' + mv[1]) return { ok: false, warum: 'sw.js VERSION ist ' + msw[1] + ', die App laeuft auf ' + mv[1] + ' — ohne neuen Worker gibt es kein updatefound: kein Update ohne Klick (v33.25), kein Banner, alte Caches bleiben' };
      const mmeta = idx.match(/<meta name="app-version" content="([^"]+)">/);
      if (!mmeta) return { ok: false, warum: 'meta app-version nicht gefunden' };
      if (mmeta[1].indexOf(mv[1].replace(/^v/, '') + '.') !== 0) return { ok: false, warum: 'meta app-version ist ' + mmeta[1] + ', GS_VERSION ist ' + mv[1] + ' — CLAUDE.md §3.1: bei Bumps immer alle drei syncen' };

      // 3 · Nichts doppelt, nichts verloren: die Reihenfolge ist ueberall neu → alt.
      const alle = inline.concat(archiv), gesehen = new Set(), dub = [];
      for (const r of alle) { if (gesehen.has(r.v)) dub.push(r.v); gesehen.add(r.v); }
      if (dub.length) return { ok: false, warum: dub.length + ' Version(en) stehen doppelt (inline UND im Archiv): ' + dub.slice(0, 5).join(', ') };
      const zahl = v => { const m = String(v || '').match(/^v(\d+)\.(\d+)$/); return m ? (+m[1]) * 1000 + (+m[2]) : NaN; };
      const letztInline = zahl(inline[inline.length - 1].v), ersteArchiv = zahl(archiv[0] && archiv[0].v);
      if (!(ersteArchiv < letztInline)) return { ok: false, warum: 'Archiv beginnt bei ' + (archiv[0] && archiv[0].v) + ', inline endet bei ' + inline[inline.length - 1].v + ' — beim Umzug ist die Naht verrutscht (ueberall neu → alt)' };

      // 4 · Die Form, die den Dialog in v33.00 unlesbar gemacht hat — mit der
      // Korrektur aus derselben Sitzung: ein reiner String ist seit v33.00
      // (user_items) bzw. v33.01 (items) KEIN Fehler mehr, `_gsRelItem`
      // normalisiert ihn zu {text}. Gemessen wird deshalb, was nach der
      // Normalisierung uebrig bleibt: jede Zeile muss sichtbaren Text ergeben,
      // und ein Feld, das der Renderer als Zeichenkette einsetzt, muss eine
      // sein. `bold: 42` wuerde „42" zeigen, `bold: {}` „[object Object]".
      const relItem = it => (typeof it === 'string') ? { text: it }
        : (it && typeof it === 'object' && !Array.isArray(it)) ? it
        : { text: String(it == null ? '' : it) };
      const formFehler = [];
      for (const r of alle) for (const feld of ['user_items', 'items']) {
        if (r[feld] == null) continue;
        if (!Array.isArray(r[feld])) { formFehler.push(r.v + '.' + feld + ' ist ' + typeof r[feld] + ' statt Array'); continue; }
        r[feld].forEach((roh, n) => {
          const wo = r.v + ' ' + feld + '#' + (n + 1);
          if (roh != null && typeof roh !== 'string' && (typeof roh !== 'object' || Array.isArray(roh))) { formFehler.push(wo + ' ist ' + typeof roh); return; }
          const it = relItem(roh);
          for (const k of ['bold', 'text', 'emoji']) if (it[k] != null && typeof it[k] !== 'string') formFehler.push(wo + '.' + k + ' ist ' + typeof it[k]);
          if (!String(it.bold == null ? '' : it.bold).trim() && !String(it.text == null ? '' : it.text).trim()) formFehler.push(wo + ' ergibt keine sichtbare Zeile');
        });
      }
      if (formFehler.length) return { ok: false, warum: formFehler.length + ' Zeile(n) rendern nicht als Text (der Renderer setzt it.emoji/it.bold/it.text direkt ein): ' + formFehler.slice(0, 4).join(' · ') };

      // 5 · …und die Normalisierung muss an ALLEN vier Render-Stellen stehen.
      // v33.00 hat sie fuer user_items eingebaut, v33.01 fuer items — bis dahin
      // war „Technische Details" dieselbe Falle, ein Feld weiter.
      const rohStellen = (idx.match(/Array\.isArray\((?:rel|release)\.(?:user_)?items\)\s*\?\s*(?:rel|release)\.(?:user_)?items\s*:\s*\[\](?!\s*\)?\.map\(_gsRelItem\))/g) || []);
      if (rohStellen.length) return { ok: false, warum: rohStellen.length + ' Render-Stelle(n) lesen items/user_items ohne _gsRelItem — dort wird ein String wieder zu String.prototype.bold' };

      return { ok: true, info: inline.length + ' inline (' + kb + ' KB, Deckel ' + DECKEL + ') · ' + archiv.length + ' im Archiv · ' + alle.length + ' zusammen, keine Dublette · GS_RELEASES[0] = ' + inline[0].v + ' = GS_VERSION = sw.js ' + msw[1] + ' = meta ' + mmeta[1] + ' · Naht ' + inline[inline.length - 1].v + ' → ' + archiv[0].v };
    },
  },
  {
    // v33.02 — die Falle, die DREIMAL zugeschlagen hat und die nie jemand
    // bewacht hat: v31.46 (Beispieldaten unter 'myPlants', die App liest
    // 'ps_myplants' — 15 Versionen lang mass JEDER Pruefstand eine leere
    // Pflanzenliste), v32.46 (richtiger Schluessel, FALSCHE Felder:
    // lastWatered/waterEvery liest die App nirgends, sie rechnet aus
    // p.tasks — „Heute zu tun", Faellig-Liste, Notizzettel und Glocke waren
    // 66 Versionen lang leer) und v32.52 (kein Geraet im Seed — jeder
    // Pruefstand ausser sensor_check vermass ein leeres Dashboard).
    //
    // Alle drei wurden durch ZUFALL gefunden, keiner durch eine Meldung.
    // Gemessen wird deshalb nicht die FORM der Beispieldaten (ein Feldname
    // laesst sich auch danebenschreiben), sondern ihre WIRKUNG: kommt in
    // der laufenden App an, was _seed.js hineinlegt?
    name: 'Beispieldaten · was _seed.js hineinlegt, kommt in der App an — Pflanzen, faellige Aufgaben, Gaerten, Geraet mit Messwerten, Tagebuch, Scans, Ernte',
    lauf: async () => {
      const r = await __seite.evaluate(() => {
        const z = (x) => Array.isArray(x) ? x.length : 0;
        const les = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return Array.isArray(v) ? v.length : (v ? 1 : 0); } catch (_) { return 0; } };
        const faellig = (typeof gsGetDueTasks === 'function') ? gsGetDueTasks() : null;
        const geraete = (typeof gsGeraete === 'function') ? gsGeraete() : null;
        const tagebuch = (typeof gsTagebuchAlle === 'function') ? gsTagebuchAlle() : null;
        return {
          // links: was im Speicher liegt · rechts: was die App daraus macht
          pflanzen:  [les('ps_myplants'), z(window.myPlants)],
          gaerten:   [les('gs_gardens'),  z(window.gardens)],
          faellig:   [les('ps_myplants'), faellig === null ? -1 : z(faellig)],
          geraete:   [les('gs_geraete'),  geraete === null ? -1 : z(geraete)],
          messwerte: [les('gs_messwerte'), les('gs_messwerte')],
          regeln:    [les('gs_geraete_regeln'), les('gs_geraete_regeln')],
          tagebuch:  [les('gs_gartentagebuch'), tagebuch === null ? -1 : z(tagebuch)],
          scans:     [les('gs_scan_history'), les('gs_scan_history')],
          ernte:     [les('gs_ernte_log'), les('gs_ernte_log')],
        };
      });
      const leer = [], nichtAngekommen = [];
      for (const [name, [imSpeicher, inDerApp]] of Object.entries(r)) {
        if (!imSpeicher) leer.push(name);
        else if (inDerApp <= 0) nichtAngekommen.push(name + ' (' + imSpeicher + ' im Speicher, ' + (inDerApp < 0 ? 'Funktion fehlt' : '0 in der App') + ')');
      }
      // Erst die Grundlage: ein Fall, dessen Beispieldaten fehlen, misst nichts.
      if (leer.length) return { ok: false, warum: 'im Seed fehlt/leer: ' + leer.join(', ') + ' — jeder Pruefstand vermisst dort einen Leerzustand und meldet gruen' };
      if (nichtAngekommen.length) return { ok: false, warum: nichtAngekommen.length + ' Liste(n) kommen nicht an: ' + nichtAngekommen.join(' · ') + ' (richtiger Schluessel, falsche Felder? v32.46)' };
      // Und die Aufgaben-Zustaende, wegen derer v32.46 gebaut wurde: es muss
      // mindestens eine ueberfaellige UND eine heute faellige geben, sonst
      // misst „Heute zu tun" wieder nur die eine Haelfte.
      const t = await __seite.evaluate(() => {
        const d = gsGetDueTasks() || [];
        return { ueberfaellig: d.filter(x => (x.days | 0) < 0).length, heute: d.filter(x => (x.days | 0) === 0).length, gesamt: d.length };
      });
      if (!t.ueberfaellig || !t.heute) return { ok: false, warum: 'Aufgaben-Zustaende unvollstaendig: ' + t.ueberfaellig + ' ueberfaellig, ' + t.heute + ' heute faellig (beide muessen vorkommen — sonst misst „Heute zu tun" nur die halbe Wahrheit)' };
      return { ok: true, info: Object.entries(r).map(([k, v]) => k + ' ' + v[1]).join(' · ') + ' · davon ' + t.ueberfaellig + ' ueberfaellig, ' + t.heute + ' heute' };
    },
  },
  {
    name: 'Verlassener Bildschirm · „Marktplatz konnte nicht geladen werden" kommt nicht mehr auf der Startseite — auf dem Marktplatz selbst schon',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const W = ms => new Promise(x => setTimeout(x, ms));
        const altF = window.sbFetch, altT = window.gsToast; const meld = [];
        window.sbFetch = () => W(150).then(() => ({ data: null, error: { message: 'Netz' } }));
        window.gsToast = m => meld.push(String(m));
        try {
          switchTab('market'); await W(20); switchTab('home'); await W(300);
          const weg = meld.filter(m => m.includes('Marktplatz')).length;
          meld.length = 0; switchTab('market'); for (let i = 0; i < 60 && !meld.length; i++) await W(50); await W(100);
          const da = meld.filter(m => m.includes('Marktplatz')).length;
          return { weg, da };
        } finally { window.sbFetch = altF; window.gsToast = altT; switchTab('home'); }
      });
      return (r.weg === 0 && r.da === 1) ? { ok: true, info: 'verlassen 0 · dort 1' } : { ok: false, warum: 'Meldungen verlassen/dort: ' + r.weg + '/' + r.da };
    },
  },
  {
    name: 'Saisonkalender · das Zierbild im Kopf ragt nicht ueber den Rand (v33.126: 10 px)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        switchTab('season'); await new Promise(x => setTimeout(x, 700));
        const s = document.getElementById('screen-season'); const w = { breit: s.scrollWidth, platz: s.clientWidth };
        switchTab('home'); return w;
      });
      return (r.platz > 0 && r.breit <= r.platz) ? { ok: true, info: r.breit + ' von ' + r.platz + ' px' } : { ok: false, warum: 'scrollWidth ' + r.breit + ' bei ' + r.platz + ' px' };
    },
  },
  {
    name: 'Kopfzeilen · Titel und Untertitel stehen untereinander, nicht nebeneinander (v33.126: Saison, Community, Rezepte, Heilmittel)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const schief = [];
        for (const [t, key] of [['season', 'season_subtitle'], ['social', 'social_sub'], ['recipes', 'recipes_sub'], ['remedies', 'remedies_sub']]) {
          switchTab(t); await new Promise(x => setTimeout(x, 700));
          const sub = document.querySelector('#screen-' + t + ' [data-i18n="' + key + '"]');
          const titel = sub.previousElementSibling.getBoundingClientRect(), u = sub.getBoundingClientRect();
          if (!(u.width > 0 && u.top >= titel.bottom - 1)) schief.push(t);
        }
        switchTab('home'); return schief;
      });
      return r.length ? { ok: false, warum: 'daneben statt darunter: ' + r.join(', ') } : { ok: true, info: '4 Koepfe' };
    },
  },
  {
    // Die Karte ist durch eine CSS-Klasse zu, gefragt wurde `style.display`: der erste Tipp tat nichts, erst der zweite klappte sie auf.
    name: 'Meine Pflanzen · der erste Tipp klappt die Karte auf, und „Heute fällig“ führt auch von „Garten“ zu den Aufgaben (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const W = ms => new Promise(x => setTimeout(x, ms));
        switchTab('favs'); await W(500);
        const k = document.querySelector('#screen-favs .plant-card-head[data-action="toggle"]'); if (!k) { switchTab('home'); return null; }
        const zu = () => getComputedStyle(k.parentElement.querySelector('.plant-card-expand')).display === 'none', vor = zu();
        k.click(); const eins = zu(); k.click(); const zwei = zu();
        const faellig = (gsGetDueTasks() || []).some(x => x.days <= 0);
        // Seit „Heute“ (#383) öffnet die Kachel das eigene Fenster — auch vom Reiter „Garten“ aus, mit Aufgaben darin und obenauf.
        gsFavsSwitchSub('outdoor'); document.getElementById('plants-stat-due').click(); await W(400);
        const f = document.querySelector('.gs-heute-fenster'), kn = f && f.querySelector('button'), b = kn && kn.getBoundingClientRect();
        const da = !!(b && b.width && f.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)));
        gsZurueck(); gsFavsSwitchSub('indoor'); switchTab('home'); return { vor, eins, zwei, faellig, da };
      });
      if (!r) return { ok: false, warum: 'keine Pflanzenkarte da — der Fall misst nichts' };
      if (!r.faellig) return { ok: false, warum: 'keine fällige Aufgabe da — der Fall misst nichts' };
      if (!r.da) return { ok: false, warum: '„Heute fällig“ bei „Garten“: die Aufgaben bleiben verborgen' };
      return (r.vor && !r.eins && r.zwei) ? { ok: true, info: 'zu → auf → zu' } : { ok: false, warum: 'zu vorher/nach 1/nach 2: ' + [r.vor, r.eins, r.zwei].join('/') };
    },
  },
  {
    // Im April steht Salat unter Aussaat, Pflanzen und Ernte. Alle drei trugen dieselbe Kennung: der Tipp auf die zweite öffnete die erste.
    name: 'Tote Tipps · in der Saison klappt die getippte Karte auf, der Karten-Filter zeigt die Auswahl, 145 und 144 sind anrufbar (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const W = ms => new Promise(x => setTimeout(x, ms)), monat = currentSeasonMonth;
        const waehle = i => selectSeasonMonth(i, document.querySelectorAll('#month-tabs button')[i]);
        switchTab('season'); await W(400); waehle(3); await W(60);
        const je = {}; document.querySelectorAll('#screen-season [onclick^="toggleSeasonDetail"]').forEach(k => { const n = k.children[0].children[1].children[0].textContent.trim(); (je[n] = je[n] || []).push(k); });
        const name = Object.keys(je).find(n => je[n].length > 1), auf = k => k.lastElementChild.style.display === 'block', w = { name, mehrfach: Object.keys(je).filter(n => je[n].length > 1).length };
        if (name) { je[name][1].click(); w.zweite = auf(je[name][1]); w.erste = auf(je[name][0]); }
        waehle(monat);
        const chips = document.querySelectorAll('.gs-cat-chip'), aussehen = e => { const c = getComputedStyle(e); return [c.backgroundColor, c.boxShadow, c.borderTopColor, c.color].join('|'); };
        const v = aussehen(chips[1]); gsFilterMarkers('pilz', chips[1]); w.filter = aussehen(chips[1]) !== v; gsFilterMarkers('all', chips[0]);
        const kasten = [...document.querySelectorAll('#app div')].filter(e => /^\s*Vergiftungsverdacht\?/.test(e.textContent)).pop();
        w.anruf = kasten ? [...kasten.querySelectorAll('a')].map(a => a.getAttribute('href')).join() : 'kein Kasten'; switchTab('home'); return w;
      });
      if (!r.name) return { ok: false, warum: 'nichts zu messen: ' + JSON.stringify(r) };
      const f = []; if (!r.zweite || r.erste) f.push(r.name + ': zweite Karte ' + (r.zweite ? 'auf' : 'zu') + ', erste ' + (r.erste ? 'auf' : 'zu'));
      if (!r.filter) f.push('der gewählte Karten-Filter sieht aus wie die anderen');
      if (r.anruf !== 'tel:145,tel:144') f.push('Notfall-Kasten: ' + (r.anruf || 'keine Telefon-Links'));
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: r.mehrfach + ' Pflanzen stehen mehrfach' };
    },
  },
  {
    name: 'Saison-Pilze · „Zurück" schliesst das Vollbild, statt darunter den Tab zu wechseln (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const W = ms => new Promise(x => setTimeout(x, ms));
        switchTab('home'); switchTab('season'); await W(300); gsOpenSaisonPilze(); await W(300);
        const art = gsZurueck(); await W(100);
        const w = { art, offen: !!document.getElementById('saison-pilze-screen'), tab: _gsCurrentTab }; switchTab('home'); return w;
      });
      return (r.art === 'overlay' && !r.offen && r.tab === 'season') ? { ok: true, info: 'geschlossen, Tab bleibt' } : { ok: false, warum: JSON.stringify(r) };
    },
  },
  {
    // Vor initWissen() zeichnete renderWissen() eine kurze Liste: die Seite schrumpfte, der Browser schob sie nach oben.
    name: 'Wissen · wer zurückkommt, landet an derselben Stelle, auch ganz unten (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const W = ms => new Promise(x => setTimeout(x, ms)), s = document.getElementById('screen-wissen');
        switchTab('home'); switchTab('wissen'); await W(700); s.scrollTop = s.scrollHeight; await W(80);
        const vor = s.scrollTop; switchTab('home'); await W(400); switchTab('wissen'); await W(700);
        const nach = s.scrollTop; switchTab('home'); return { vor: Math.round(vor), nach: Math.round(nach) };
      });
      if (r.vor < 600) return { ok: false, warum: 'die Seite ist nur ' + r.vor + ' px lang — der Fall misst nichts' };
      return Math.abs(r.vor - r.nach) <= 4 ? { ok: true, info: r.vor + ' → ' + r.nach + ' px' } : { ok: false, warum: 'vorher ' + r.vor + ' px, nachher ' + r.nach + ' px' };
    },
  },
  {
    // Sechs Reiter (Pilze, Wassergarten, Vögel, Alpen, Zimmer, Besucher) zeigten nur den Titelkasten: showWissen kannte sie nicht.
    name: 'Wissen · jeder Reiter hat einen eigenen Titel und zeigt oder lädt Inhalt (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const W = ms => new Promise(x => setTimeout(x, ms)), leer = [], ohne = [];
        switchTab('home'); switchTab('wissen'); await W(500);
        const el = document.getElementById('wissen-content'), K = [...document.querySelectorAll('#wissen-nav .recipe-cat')];
        for (const k of K) {
          k.click(); await W(15);
          if (el.children.length < 2) leer.push(k.textContent.trim());
          if (/Gartenwissen/.test((el.firstElementChild || el).textContent)) ohne.push(k.textContent.trim());
        }
        K[0].click(); await W(120); switchTab('home'); return { n: K.length, leer, ohne };
      });
      if (r.n < 12) return { ok: false, warum: 'nur ' + r.n + ' Reiter gefunden — der Fall misst nichts' };
      return r.leer.length || r.ohne.length ? { ok: false, warum: 'leer: ' + (r.leer.join(', ') || '—') + ' · ohne eigenen Titel: ' + (r.ohne.join(', ') || '—') } : { ok: true, info: r.n + ' Reiter' };
    },
  },
  {
    // Das Pilz-Register nennt die Speise-Morchel „Speisepilz“ und sagt nur „gekocht oder gebraten“; die Artenliste der App warnt.
    name: 'Pilz-Steckbrief · die Warnung der Artenliste steht auch dort (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        for (let i = 0; i < 40 && !(typeof DB !== 'undefined' && DB.length > 1000); i++) await new Promise(x => setTimeout(x, 100));
        const echt = window.sbFetch, bild = (lat, essbar) => {
          const d = document.createElement('div');
          d.innerHTML = _gsWave9RenderMushroom({ slug: 'pruef', scientific_name: lat, common_name_de: 'Prüfpilz', edibility: essbar, cooking_preparation: 'gebraten' }, gsHTMLEscape);
          return (d.querySelector('.danger-box') || { textContent: '' }).textContent.trim();
        };
        window.sbFetch = async () => ({ data: [] });
        try { const aus = { n: DB.length, morchel: bild('Morchella esculenta', 'speisepilz'), steinpilz: bild('Boletus edulis', 'speisepilz') }; await new Promise(x => setTimeout(x, 90)); return aus; }
        finally { window.sbFetch = echt; }
      });
      if (r.n < 1000) return { ok: false, warum: 'die Artenliste ist nicht da (' + r.n + ') — der Fall misst nichts' };
      if (!/roh giftig/i.test(r.morchel)) return { ok: false, warum: 'Speise-Morchel ohne Warnung: „' + r.morchel + '“' };
      return r.steinpilz ? { ok: false, warum: 'Steinpilz mit Warnung: „' + r.steinpilz + '“' } : { ok: true, info: r.morchel.slice(0, 70) };
    },
  },
  {
    // v33.176: Rezepte, Heilmittel, Fakten und Quiz aus der Datenbank haben ihren Wächter seit v33.137. Bräuche und Garten-Techniken standen ohne da:
    // „Fingerhut im Bauerngarten“ ohne ein Wort zur Giftigkeit (8 von 224 Bräuchen, 8 von 207 Techniken, gemessen am 29.12.2026).
    name: 'Gartenwissen · Folklore und Techniken: nennt ein Text eine Giftpflanze, steht das darunter, und nur dann (v33.176)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        for (let i = 0; i < 60 && !(typeof DB !== 'undefined' && DB.length > 1000); i++) await new Promise((x) => setTimeout(x, 100));
        const echt = window.sbFetch, alt = document.getElementById('wissen-content'), d = document.createElement('div'); if (alt) alt.id = 'wissen-content-alt'; d.id = 'wissen-content'; document.body.appendChild(d);
        const leer = Array.from({ length: 60 }, (_, i) => ({ id: 'l' + i, title: 'Brauch ' + i, body: 'Am Abend wird im Dorf gesungen.' }));
        const zeilen = { folk_lore: [{ id: 'a', title: 'Fingerhut im Bauerngarten', body: 'Der Fingerhut stand früher in jedem Garten.' }, { id: 'b', title: 'Rosmarin', body: 'Rosmarin gehörte zur Hochzeit.' },
          { id: 'c', title: 'Maiglöckchen am 1. Mai', body: 'Man schenkte Maiglöckchen. ⚠️ Maiglöckchen sind in allen Teilen giftig.' }].concat(leer, [{ id: 'z', title: 'Ganz unten', body: 'Oleander, Fingerhut, Efeu und Maiglöckchen im Kübel.' }]),
          garden_techniques: [{ id: 't', title: 'Oleander überwintern', short_desc: 'Kühl und hell', body: 'Im Oktober einräumen.', steps: ['Rückschnitt'] }, { id: 'u', title: 'Mulchen', body: 'Mit Stroh.', tools: ['Gabel'] },
            { id: 'v', title: 'Oleander schneiden', body: 'Im März.', warning: 'Oleander ist sehr giftig, Handschuhe tragen.' },
            { id: 'w', title: 'Falter anlocken', body: 'Am Sitzplatz.', benefits: ['Oleander lockt Falter an'] }, { id: 'x', title: 'Neben Lavendel', body: 'Im Topf.', warning: 'Oleander nur mit Handschuhen schneiden. Lavendel daneben ist ungiftig.' },
            { id: 'y', title: 'Abendstimmung', body: 'Die Sonnenbank steht am Teich.' },
            // ein Satz, der verneint oder vergleicht, ist keine Warnung vor der Art; eine Verwechslungswarnung ist eine
            { id: 'k', title: 'Oleander im Tee', body: 'Ein alter Brauch.', warning: 'Oleander ist kaum giftig.' }, { id: 'g', title: 'Am Zaun', body: 'Fingerhut am Zaun. ⚠️ Im Gegensatz zum Fingerhut ist der Eisenhut sehr giftig.' },
            { id: 's', title: 'Wacholder erkennen', body: 'Der Sadebaum steht im Park. ⚠️ Wacholder nicht mit dem sehr giftigen Sadebaum verwechseln.' }] };
        const garten = typeof myPlants !== 'undefined' ? myPlants : null; if (garten) garten.push({ id: 'pruef-gift', name: 'Oleander', latin: 'Nerium oleander', nickname: 'Sonnenbank' });   // eigene Pflanze: ihr Spitzname ist kein Wort des Textes
        window.sbFetch = async (u) => ({ data: zeilen[(String(u).match(/v1\/(\w+)\?/) || [])[1]] || [] });
        const lies = async (bereich) => { await gsRenderKnowledge(bereich); await new Promise((x) => setTimeout(x, 700));
          return Array.from(d.children).filter((e) => e.querySelector('strong')).map((e) => [e.querySelector('strong').textContent, ((e.querySelector('[data-wissen-gift]') || {}).textContent || '')]); };
        try { return { folk: await lies('folklore'), tech: await lies('techniken') }; } finally { window.sbFetch = echt; d.remove(); if (alt) alt.id = 'wissen-content'; if (garten) garten.splice(garten.findIndex((p) => p && p.id === 'pruef-gift'), 1); }
      });
      if (r.folk.length !== 64 || r.tech.length !== 9) return { ok: false, warum: r.folk.length + ' und ' + r.tech.length + ' Karten statt 64 und 9 — der Fall misst nichts' };
      const f = [], z = (l, t) => (l.find((x) => x[0] === t) || ['', '??'])[1];
      if (!/Fingerhut.* als giftig/.test(z(r.folk, 'Fingerhut im Bauerngarten'))) f.push('Fingerhut ohne Warnung');
      ['Oleander überwintern', 'Falter anlocken', 'Neben Lavendel', 'Oleander im Tee', 'Am Zaun'].forEach((n) => { if (!/als giftig/.test(z(r.tech, n))) f.push(n + ' ohne Warnung'); });
      if (!/als giftig/.test(z(r.folk, 'Ganz unten')) || !/\+\d+ /.test(z(r.folk, 'Ganz unten'))) f.push('die letzte Karte: „' + z(r.folk, 'Ganz unten') + '“');
      [[r.folk, 'Rosmarin'], [r.folk, 'Maiglöckchen am 1. Mai'], [r.folk, 'Brauch 7'], [r.tech, 'Mulchen'], [r.tech, 'Oleander schneiden'], [r.tech, 'Abendstimmung'], [r.tech, 'Wacholder erkennen']].forEach((x) => { if (z(x[0], x[1])) f.push(x[1] + ' mit Zeile: „' + z(x[0], x[1]) + '“'); });
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: z(r.folk, 'Ganz unten').slice(0, 110) };
    },
  },
  {
    // Die Tabelle onboarding_highlights hält den Stand von Juni 2026 und überschrieb damit den Text der App.
    name: 'Startbildschirm · die Karten behalten den Text der App, auch wenn die Tabelle einen anderen liefert (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const echt = window.sbFetch, stand = _gsOnbHlState, host = document.getElementById('onb-highlights');
        if (!host) return { fehlt: true };
        window.sbFetch = async () => ({ data: [{ key: 'onb_hl_mushroom', emoji: '🍄', title: 'Pilze sicher bestimmen', subtitle: 'x' }, { key: 'onb_hl_neu', emoji: '🆕', title: 'Neue Karte', subtitle: 'y' }] });
        try { _gsOnbHlState = null; gsOnbRenderHighlights(); await new Promise(x => setTimeout(x, 60)); const it = _gsOnbHlState.items; clearInterval(_gsOnbHlState.timer); return { titel: it.map(i => i.title) }; }
        finally { window.sbFetch = echt; if (stand) _gsOnbHlState = stand; }
      });
      if (r.fehlt) return { ok: false, warum: '#onb-highlights fehlt — der Fall misst nichts' };
      return r.titel.join('|') === 'Pilze kennenlernen|Neue Karte' ? { ok: true, info: r.titel.join(' · ') } : { ok: false, warum: r.titel.join(' · ') };
    },
  },
  {
    name: 'Feld-Namen · ein Feld, das nur seinen Platzhalter hat, heisst danach und merkt sich das deutsche Original für den Sprachwechsel (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const f = document.createElement('input'); f.placeholder = 'Pflanzen suchen'; document.body.appendChild(f);
        for (let i = 0; i < 30 && !f.getAttribute('aria-label'); i++) await new Promise(x => setTimeout(x, 100));
        const w = { name: f.getAttribute('aria-label'), merk: f.getAttribute('data-i18n-orig-aria-label') }; f.remove();
        // Start auf Französisch: der Platzhalter ist schon übersetzt, gemerkt gehört trotzdem das Original.
        // Und die Überschrift über einem Foto-Feld benennt es, ohne beim Antippen die Kamera zu öffnen.
        const k = document.createElement('div');
        k.innerHTML = '<input data-i18n-orig-placeholder="Pflanzen suchen" placeholder="Rechercher une plante"><div><label>Foto wählen</label><input type="file" id="gs-pruef-foto"></div>';
        document.body.appendChild(k); const [g, h] = k.querySelectorAll('input');
        for (let i = 0; i < 30 && !(g.getAttribute('aria-label') && h.getAttribute('aria-labelledby')); i++) await new Promise(x => setTimeout(x, 100));
        w.fr = g.getAttribute('data-i18n-orig-aria-label'); w.foto = !!h.getAttribute('aria-labelledby') && !k.querySelector('label').htmlFor; k.remove(); return w;
      });
      return r.name && r.merk === 'Pflanzen suchen' && r.fr === 'Pflanzen suchen' && r.foto ? { ok: true, info: r.name } : { ok: false, warum: JSON.stringify(r) };
    },
  },
  {
    // Marktplatz, Beitraege und Rueckmeldungen gehoeren anderen; das Einspielen liest sie nicht einmal.
    name: 'Meine Daten als Datei · nur eigene Daten, und davon alles (v33.126)',
    lauf: async () => {
      const k = await __seite.evaluate(() => Object.keys(_gsBackupDaten()));
      const fremd = k.filter(x => /market|listing|social|post|feedback|communit/i.test(x));
      const fehlt = ['gardens', 'plantings', 'myPlants', 'deadPlants', 'prefs', 'geraete', 'messwerte'].filter(x => k.indexOf(x) < 0);
      if (fremd.length || fehlt.length) return { ok: false, warum: 'fremd: ' + (fremd.join(', ') || '—') + ' · fehlt: ' + (fehlt.join(', ') || '—') };
      // Die mitgelieferten Rezepte hat jede App — in die Datei gehören die eigenen.
      const z = await __seite.evaluate(() => { const e = { id: 'r_1234567890123', title: 'Eigenes' }; recipesData.push(e); try { const d = _gsBackupDaten(); return { da: d.recipesData.includes(e), n: d.recipesData.length + d.remediesData.length, alle: recipesData.length + remediesData.length }; } finally { recipesData.pop(); } });
      if (!z.da || z.n > 5) return { ok: false, warum: z.n + ' Rezepte in der Datei, das eigene ' + (z.da ? 'dabei' : 'FEHLT') };
      return { ok: true, info: k.length + ' Felder, ' + z.n + ' von ' + z.alle + ' Rezepten' };
    },
  },
  {
    // „Zurück“ und Escape schliessen ein Fenster über closeModal, das Kreuz über seine eigene Funktion. Nur die machte die
    // Kamera aus. Und eine Kamera, die erst nach dem Verlassen antwortet, lief auf dem nächsten Bildschirm weiter.
    name: 'Kamera · sie geht mit ihrem Fenster aus, und nach dem Verlassen fängt keine mehr an (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const W = ms => new Promise(x => setTimeout(x, ms)), md = navigator.mediaDevices, echt = md && md.getUserMedia, f = [], alt = { frei: cameraPermGranted, stand: window.gsPermState.camera, linse: window._gsCamFacing, geteilt: window._gsSharedCameraStream };
        if (!echt) return { f: ['navigator.mediaDevices fehlt — der Fall misst nichts'], n: 0 };
        const spuren = [], takte = []; let nach = 0, fragen = 0;
        // es wird laufend gezeichnet: video.play() wartet sonst auf ein Bild, das nie kommt
        const strom = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); let n = 0; c.width = c.height = 8; takte.push(setInterval(() => { g.fillStyle = ++n % 2 ? '#000' : '#fff'; g.fillRect(0, 0, 8, 8); }, 40)); const s = c.captureStream(10); spuren.push(...s.getTracks()); return s; };
        const bald = p => Promise.race([p, W(2500)]);
        md.getUserMedia = () => { fragen++; return W(nach).then(strom); };
        const an = () => spuren.filter(t => t.readyState === 'live').length, frisch = () => { spuren.forEach(t => t.stop()); spuren.length = 0; fragen = 0; window._gsSharedCameraStream = null; };
        try {
          switchTab('home'); await W(350); window.gsPermState.camera = 'prompt'; cameraPermGranted = true;
          // Diagnose: offen, dann „Zurück“ — und: zu, bevor die Kamera antwortet
          openDiagnosisCamera(); await W(60); await bald(openDiagCamera()); if (an() !== 1) f.push('Diagnose: ' + an() + ' Kameras an — nicht hergestellt');
          gsZurueck(); await W(400); if (an()) f.push('Diagnose: nach „Zurück“ läuft die Kamera weiter');
          frisch(); nach = 250; openDiagnosisCamera(); await W(60); const d = openDiagCamera(); closeModal('modal-diagnosis'); await bald(d); await W(60); if (an()) f.push('Diagnose: zu, bevor die Kamera da war — sie läuft trotzdem an');
          // Scanner beim allerersten Mal: in der Wartezeit vor der Browser-Frage weitergetippt
          frisch(); nach = 0; cameraPermGranted = false; switchTab('scanner'); await W(450); switchTab('home'); await W(1300);
          if (fragen || an()) f.push('Scanner verlassen: ' + fragen + ' Kamera-Fragen auf der Startseite, ' + an() + ' Kameras an');
          // Front/Rück umschalten und gleich weg
          frisch(); nach = 250; cameraPermGranted = true; switchTab('scanner'); await W(700); const g = gsToggleCamera(); switchTab('home'); await bald(g); await W(60); if (an()) f.push('Kamera gewechselt und verlassen: ' + an() + ' laufen weiter');
          // Lichtmesser: zu, bevor die Kamera antwortet
          frisch(); nach = 250; openLightMeter(); await W(60); const l = startLightMeasurement(); closeLightMeter(); await bald(l); await W(60); if (an()) f.push('Lichtmesser: im geschlossenen Fenster läuft die Kamera an');
        } catch (e) { f.push('Ausnahme: ' + e.message); }
        finally { frisch(); takte.forEach(clearInterval); md.getUserMedia = echt; cameraPermGranted = alt.frei; window.gsPermState.camera = alt.stand; window._gsCamFacing = alt.linse; window._gsSharedCameraStream = alt.geteilt; try { closeModal('modal-diagnosis'); closeLightMeter(); } catch (_) {} switchTab('home'); }
        return { f, n: 5 };
      });
      return r.f.length ? { ok: false, warum: r.f.join(' · ') } : { ok: true, info: r.n + ' Wege' };
    },
  },
  {
    // Der Rand eines Fensters trägt ein onclick. Die Nachrüstung für die Tastatur hielt das Fenster deshalb für eine
    // Karte und machte seinen Titel zum Knopf: „GreenScan, Schaltfläche“, und Enter tat nichts.
    name: 'Fenster · der Titel meldet sich nicht als Knopf, und beim Öffnen springt kein Textfeld an (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const warte = ms => new Promise(x => setTimeout(x, ms));
        gsTastaturNachruesten();
        const rand = [...document.querySelectorAll('[onclick*="event.target===this"]')];
        const falsch = rand.filter(e => [...e.querySelectorAll('[role="button"][data-tast="auf"]')].some(t => t.closest('[onclick]') === e)).map(e => e.id || e.className);
        switchTab('home'); await warte(200); openMainMenu(); await warte(500);
        const a = document.activeElement, fokus = a ? a.tagName + (a.id ? '#' + a.id : '') : '—'; closeMainMenu(); await warte(400);
        return { n: rand.length, falsch, fokus };
      });
      if (r.n < 20) return { ok: false, warum: 'nur ' + r.n + ' Fenster mit Rand gefunden — der Fall misst nichts' };
      if (r.falsch.length || /^(INPUT|TEXTAREA)/.test(r.fokus)) return { ok: false, warum: r.falsch.length + ' Titel als Knopf (' + r.falsch.slice(0, 4).join(', ') + ') · Fokus beim Öffnen: ' + r.fokus };
      return { ok: true, info: r.n + ' Fenster, Fokus im Menü: ' + r.fokus };
    },
  },
  {
    name: 'Quiz „Üben“ · das Fenster ist zu sehen, und keines, das openModal öffnet, ist von Haus aus durchsichtig (v33.126)',
    lauf: async () => {
      // Seit v33.28 trug das Fenster `opacity:0`, openModal setzt die Deckkraft nie: offen, unsichtbar, und es fing jeden Tipp ab.
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
      const ids = Array.from(new Set(Array.from(idx.matchAll(/openModal\('([\w-]+)'/g), m => m[1])));
      const r = await __seite.evaluate(async ids => {
        const warte = ms => new Promise(w => setTimeout(w, ms));
        const zu = ids.filter(id => { const el = document.getElementById(id); return el && el.style.opacity === '0'; });
        gsOpenTraining(''); await warte(500);
        const el = document.getElementById('modal-quiz-training'), s = getComputedStyle(el), aus = { zu, da: ids.filter(id => document.getElementById(id)).length, anzeige: s.display, deckkraft: s.opacity, wahl: getComputedStyle(document.getElementById('tr-kat')).color,
          liste: (o => o ? getComputedStyle(o).color + ' auf ' + getComputedStyle(o).backgroundColor : 'leer')(document.querySelector('#tr-kat option')) };
        closeQuizTraining(); await warte(400);
        return aus;
      }, ids);
      if (r.da < 30) return { ok: false, warum: 'nur ' + r.da + ' Fenster gelesen — das Muster greift nicht mehr' };
      if (r.zu.length || r.anzeige === 'none' || r.deckkraft !== '1') return { ok: false, warum: '„Üben“: ' + r.anzeige + ', Deckkraft ' + r.deckkraft + ' · durchsichtig: ' + (r.zu.join(', ') || 'keines') };
      if (r.wahl !== 'rgb(255, 255, 255)') return { ok: false, warum: 'die Auswahl „Gruppe“ steht in ' + r.wahl + ' auf dunklem Grund' };
      if (r.liste !== 'rgb(17, 17, 17) auf rgb(255, 255, 255)') return { ok: false, warum: 'die aufgeklappte Liste „Gruppe“ steht in ' + r.liste };
      return { ok: true, info: r.da + ' Fenster, „Üben“ sichtbar' };
    },
  },
  {
    name: 'Galerie · nach dem Löschen eines Scans öffnet jede Kachel ihren eigenen (v33.126)',
    lauf: async () => {
      // Die Kacheln tragen die Nummer im Verlauf. Gelöscht wurde nur dort: Danach öffnete „Maiglöckchen“ den Scan „Tanne“.
      const r = await __seite.evaluate(async () => {
        const warte = ms => new Promise(w => setTimeout(w, ms)), alt = localStorage.getItem(SCAN_HISTORY_KEY), frage = window.gsConfirmModal;
        const bild = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=', aus = {};
        // angetippt, nicht aus dem Text der Taste gelesen: Welchen Scan öffnet das Foto?
        const tippe = b => { const echt = window.openScanHistoryDetail; let i = -1; window.openScanHistoryDetail = x => { i = x; }; try { b.click(); } finally { window.openScanHistoryDetail = echt; } const h = getScanHistory()[i]; return (h && h.name) || 'nichts'; };
        const fotos = wo => Array.from(document.querySelectorAll(wo + ' button')).filter(b => b.querySelector('img')), paare = wo => fotos(wo).map(b => (b.querySelector('img').alt || '?') + '→' + tippe(b));
        try {
          window.gsConfirmModal = async () => true;
          const satz = () => localStorage.setItem(SCAN_HISTORY_KEY, JSON.stringify(['Bärlauch', 'Maiglöckchen', 'Tanne', 'Tanne'].map((n, i) => ({ name: n, latin: '', thumb: bild, ts: 1000 - i }))));
          satz(); window._gsGalFilter = 'all'; window._gsGalView = 'grid'; gsOpenPhotoGallery(); await warte(300);
          aus.vorher = paare('#gs-gallery-grid');
          await gsScanHistoryDelete(0); await warte(300);
          aus.nachher = paare('#gs-gallery-grid');
          gsGalOpenSpecies('Tanne'); await warte(150);
          await gsScanHistoryDelete(0); await warte(300);                 // „Maiglöckchen“ weg: die zwei Tannen rücken auf 0 und 1
          aus.art = fotos('#gs-gal-species-ov').map(tippe);
        } finally {
          window.gsConfirmModal = frage;
          if (alt === null) localStorage.removeItem(SCAN_HISTORY_KEY); else localStorage.setItem(SCAN_HISTORY_KEY, alt);
          try { gsGalCloseSpecies(); } catch (_) {}
          gsClosePhotoGallery(); closeScanHistoryFull(); await warte(300);
        }
        return aus;
      });
      const falsch = r.vorher.concat(r.nachher).filter(x => x.split('→')[0] !== x.split('→')[1]).concat(r.art.filter(x => x !== 'Tanne').map(x => 'Arten-Ansicht→' + x));
      if (r.vorher.length !== 4 || r.nachher.length !== 3 || r.art.length !== 2 || falsch.length) return { ok: false, warum: 'Kacheln ' + r.vorher.length + '/' + r.nachher.length + '/' + r.art.length + ' (soll 4/3/2) · falsch: ' + (falsch.join(', ') || 'keine') };
      return { ok: true, info: r.nachher.join(', ') + ' · Arten-Ansicht 2' };
    },
  },
  {
    // Nach einem Update stellt die App den alten Tab wieder her. Das schloss „Was ist neu“ und merkte es als gelesen.
    name: '„Was ist neu“ · schliesst es ein Tab-Wechsel, kommt es wieder; „Verstanden“ und Zurück gelten als gelesen (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const warte = ms => new Promise(x => setTimeout(x, ms)), alt = localStorage.getItem('gs_seen_version'), w = {};
        const auf = () => { localStorage.setItem('gs_seen_version', 'v0'); gsShowWhatsNew(); return !!document.getElementById('gs-whats-new-modal'); };
        const da = () => !!document.getElementById('gs-whats-new-modal'), stand = () => localStorage.getItem('gs_seen_version');
        try {
          w.auf = auf(); switchTab(_gsCurrentTab === 'home' ? 'plants' : 'home'); await warte(500); w.tab = da() + '|' + stand();
          auf(); gsZurueck(); await warte(500); w.zurueck = da() + '|' + stand();
          auf(); document.getElementById('gs-wn-close').click(); await warte(100); w.knopf = da() + '|' + stand();
        } finally { const m = document.getElementById('gs-whats-new-modal'); if (m) m.remove(); if (alt === null) localStorage.removeItem('gs_seen_version'); else localStorage.setItem('gs_seen_version', alt); switchTab('home'); }
        w.jetzt = window.GS_VERSION; return w;
      });
      if (!r.auf) return { ok: false, warum: 'das Fenster ging nicht auf — der Fall misst nichts' };
      const soll = 'false|' + r.jetzt;
      return r.tab === 'false|v0' && r.zurueck === soll && r.knopf === soll ? { ok: true, info: 'Tab-Wechsel merkt nichts, Verstanden und Zurück merken ' + r.jetzt } : { ok: false, warum: JSON.stringify(r) };
    },
  },
  {
    name: 'BlattFänger · die Überschriften sind lesbar (v33.126: dunkelgrün auf dunkelgrün)',
    lauf: async () => {
      const r = await __seite.evaluate(() => {
        const s = document.getElementById('screen-farm');
        return { grund: getComputedStyle(s).backgroundColor, text: getComputedStyle(s.querySelector('[data-i18n="farm_my_fields"]')).color };
      });
      return r.grund !== r.text ? { ok: true, info: r.text + ' auf ' + r.grund } : { ok: false, warum: 'Text und Grund gleich: ' + r.grund };
    },
  },
  {
    name: 'BlattFänger · beim Betreten ist der Bildschirm gezeichnet, der Takt ruht anderswo (v33.126)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const n = () => document.getElementById('farm-quests').children.length;
        document.getElementById('farm-quests').innerHTML = ''; switchTab('farm'); await new Promise(x => setTimeout(x, 300));
        const da = n(); switchTab('home'); document.getElementById('farm-grid').innerHTML = ''; refreshFarmTick();
        return { da, ruht: document.getElementById('farm-grid').children.length === 0 };
      });
      return (r.da > 0 && r.ruht) ? { ok: true, info: r.da + ' Aufgaben gezeichnet, Takt ruht' } : { ok: false, warum: JSON.stringify(r) };
    },
  },
  {
    // v33.59 (Austausch-Runde, bestand-b1). Die Reparatur von _seed.js (eine Sitzung,
    // die BLEIBT) kam bei drei Pruefstaenden mit EIGENEM Seed nie an: contrast_check,
    // touch_check und perf_check setzten einen Token ohne drei Teile, gsSecurityInit
    // raeumte ihn nach 500 ms ab, und alle drei vermassen eine ABGEMELDETE App.
    // Der Fall „Beispieldaten" oben misst nur _seed.js. Dieser liest jede Stelle in
    // scripts/, die gs_sb_token SETZT, und haelt jede Zeichenkette darin gegen DIESELBE
    // Regel, die die App anwendet (aus index.html gelesen, nicht nachgebaut). Dazu der
    // Schluessel 'myPlants' (v31.46: die App liest ps_myplants).
    name: 'Pruefstands-Sitzung · jeder gs_sb_token in scripts/ hat die Form, die gsSecurityInit stehen laesst — sonst misst der Pruefstand eine abgemeldete App',
    lauf: async () => {
      const idx = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
      // Die Regel der App. Aendert sie sich, muss der Fall nachgezogen werden — laut, nicht still.
      if (!/var token = gsStore\.get\('gs_sb_token', null\);\s*if \(token && token\.split\('\.'\)\.length !== 3\)/.test(idx))
        return { ok: false, warum: 'die Token-Pruefung in gsSecurityInit hat eine andere Form — Fall an die neue Regel anpassen' };
      const regelHaelt = (t) => t.split('.').length === 3;
      // Bewusst abgemeldete Stellen: Datei → Grund. Heute keine.
      const AUSNAHMEN = {};
      // Enger als eine ganze Datei: Datei → { Wert: Grund }. Ein Fall, der die Lage „Token im Speicher, aber keine
      // Sitzung" HERSTELLT, braucht genau so einen Wert — erlaubt ist nur dieser Wert in dieser Datei, jeder andere
      // Token ohne drei Teile dort bleibt rot.
      const BEWUSST_OHNE_FORM = {
        'scripts/wiring_check.js': {
          'pruefstandtokenohnepunkte': 'L4b (K1): Kaltstart mit einem Token, das keine Sitzung ist — der Eingang zu „Heute" muss warten',
          'ohnepunkte': 'L4b (K1): die ersten 500 ms, in denen sbIsLoggedIn() mit so einem Token noch „ja" sagt; wird im selben Fall zurueckgestellt',
        },
      };
      const bewusst = (rel, t) => { const d = BEWUSST_OHNE_FORM[rel]; return !!(d && Object.prototype.hasOwnProperty.call(d, t)); };
      // Setzen ohne Literal: Datei → Grund (der Wert wird gelesen und zurueckgestellt).
      const OHNE_LITERAL = {
        'scripts/sicherheit/98_schluss_d.js': 'stellt den vorher GELESENEN Token zurueck (alt.tok) — keine eigene Sitzung',
      };
      const dateien = [];
      const sammle = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
        const f = path.join(dir, e.name);
        if (e.isDirectory()) { if (e.name !== 'node_modules') sammle(f); }
        else if (/\.(c|m)?js$/.test(e.name)) dateien.push(f);
      });
      sammle(__dirname);
      const SCHL = 'gs_sb' + '_token';   // zusammengesetzt: dieser Fall soll sich nicht selbst finden
      const reSetzen = new RegExp('(?:setItem|\\bset)\\(\\s*([\'"])' + SCHL + '\\1\\s*,', 'g');
      const reMyPlants = new RegExp('(?:setItem|\\bset)\\(\\s*([\'"])my' + 'Plants\\1', 'g');
      const funde = [], stellen = [], plantsFunde = [];
      for (const f of dateien) {
        const rel = path.relative(path.resolve(__dirname, '..'), f);
        const txt = fs.readFileSync(f, 'utf8');
        let m;
        reSetzen.lastIndex = 0;
        while ((m = reSetzen.exec(txt))) {
          // das Argument bis zur schliessenden Klammer auf Tiefe 0
          let i = reSetzen.lastIndex, tiefe = 0, arg = '';
          for (; i < txt.length && i < reSetzen.lastIndex + 300; i++) {
            const c = txt[i];
            if (c === '(') tiefe++;
            else if (c === ')') { if (tiefe === 0) break; tiefe--; }
            arg += c;
          }
          const zeile = txt.slice(0, m.index).split('\n').length;
          const lits = (arg.match(/'[^'\n]*'|"[^"\n]*"/g) || []).map(s => s.slice(1, -1));
          stellen.push(rel + ':' + zeile);
          lits.filter(t => !regelHaelt(t)).forEach(t => {
            if (!AUSNAHMEN[rel] && !bewusst(rel, t)) funde.push(rel + ':' + zeile + " '" + t + "'");
          });
          // Gegenpruefung s3: ein Wert OHNE Literal (Variable, Konstante) entzieht sich der
          // Regel — eine Konstante als Wert (statt des Literals) waere sonst gruen.
          // Erlaubt nur namentlich mit Grund.
          if (!lits.length && !OHNE_LITERAL[rel]) funde.push(rel + ':' + zeile + ' (Wert ohne Literal: ' + arg.trim().slice(0, 40) + ')');
        }
        // Gegenpruefung s3: die Zuweisungsform am Speicher-Objekt geht an setItem vorbei.
        const reZuw = new RegExp('(?:localStorage|sessionStorage)\\s*(?:\\.\\s*' + SCHL + '|\\[\\s*([\'"])' + SCHL + '\\1\\s*\\])\\s*=(?!=)', 'g');
        while ((m = reZuw.exec(txt))) funde.push(rel + ':' + txt.slice(0, m.index).split('\n').length + ' (Zuweisung am Speicher statt setItem — von diesem Fall nicht pruefbar)');
        reMyPlants.lastIndex = 0;
        while ((m = reMyPlants.exec(txt))) plantsFunde.push(rel + ':' + txt.slice(0, m.index).split('\n').length);
      }
      if (!stellen.length) return { ok: false, warum: 'keine einzige Stelle gefunden, die gs_sb_token setzt — die Suche misst nichts (mindestens _seed.js muss dastehen)' };
      if (!stellen.some(s => s.startsWith('scripts/_seed.js:'))) return { ok: false, warum: '_seed.js nicht unter den Fundstellen — die Suche misst nicht, was sie behauptet' };
      if (funde.length) return { ok: false, warum: funde.length + ' Token ohne drei Teile (gsSecurityInit raeumt sie nach 500 ms samt uid ab, der Pruefstand misst danach abgemeldet): ' + funde.join(' · ') };
      if (plantsFunde.length) return { ok: false, warum: "Beispieldaten unter 'myPlants' — die App liest 'ps_myplants' (v31.46): " + plantsFunde.join(' · ') };
      // Und die Wirkung an DIESER Seite: die Sitzung aus _seed.js steht nach dem Start noch.
      const s = await __seite.evaluate(() => ({ tok: localStorage.getItem('gs_sb_token'), uid: localStorage.getItem('gs_sb_uid'), drin: typeof sbIsLoggedIn === 'function' ? !!sbIsLoggedIn() : null }));
      if (!s.tok || !s.uid || s.drin !== true) return { ok: false, warum: 'die Sitzung aus _seed.js ist nach dem Start weg: ' + JSON.stringify(s) };
      return { ok: true, info: stellen.length + ' Stellen in ' + new Set(stellen.map(x => x.split(':')[0])).size + ' Dateien setzen den Token, alle in JWT-Form · Sitzung aus _seed.js steht nach 4 s, sbIsLoggedIn = true' };
    },
  },
  {
    name: 'Rezepte · ein eingebautes Rezept kommt immer aus der App, auch wenn das Gerät eine alte Fassung gespeichert hat; was jemand selbst geändert hat, bleibt (v33.137)',
    lauf: async () => {
      const r = await __seite.evaluate(async () => {
        const f = [], id = 'r_parasol_schnitzel', d = _gsRecipeDefaultsById[id], alt = localStorage.getItem('gs_recipes'), fremd = _gsRezepteFremd.gs_recipes;
        if (!d) return ['nicht gemessen: ' + id + ' fehlt'];
        const laden = x => { localStorage.setItem('gs_recipes', JSON.stringify([].concat(x))); return _gsLoadRecipeStore('gs_recipes', false); }, eins = x => laden(x).find(y => y.id === id) || {}, alte = { steps: '4: In heissem Öl je 3 Min goldgelb braten.', warning: 'Nur Kappen verwenden.', time: '20 Min' };
        try {
          // so schrieb jede Fassung bis v33.128 den ganzen Bestand
          let x = eins(Object.assign({}, d, alte)); if (x.steps !== d.steps || x.warning !== d.warning || x.time !== d.time) f.push('die alte Fassung auf dem Gerät gewinnt: „' + String(x.steps).slice(0, 60) + '“');
          x = eins(Object.assign({}, d, alte, { title: 'Mein Parasol', geaendert: ['title'] })); if (x.title !== 'Mein Parasol' || x.steps !== d.steps) f.push('eigener Titel oder neue Schritte fehlen: ' + x.title + ' · ' + String(x.steps).slice(0, 40));
          x = eins(Object.assign({}, d, { title: 'Vor der Marke', warning: 'alt', likes: 0 })); if (x.title !== 'Vor der Marke') f.push('eine Änderung von früher geht verloren'); if (x.warning !== d.warning) f.push('die Warnung kommt nicht aus der App');
          x = laden({ id: 'r_1700000000009', type: 'recipes', title: 'Omas Suppe', steps: 'roh', likes: 0 }).find(y => y.id === 'r_1700000000009'); if (!x || x.title !== 'Omas Suppe' || x.steps !== 'roh') f.push('ein eigenes Rezept wird verändert');
        } catch (e) { f.push('Ausnahme: ' + (e && e.message)); }
        finally {
          _gsRezepteFremd.gs_recipes = fremd; if (alt === null) localStorage.removeItem('gs_recipes'); else localStorage.setItem('gs_recipes', alt);
        }
        return f;
      });
      return r.length ? { ok: false, warum: r.join(' · ') } : { ok: true, info: 'die alte Kopie zählt nicht · eigener Titel, frühere Änderung und eigenes Rezept bleiben · die Warnung kommt aus der App' };
    },
  },
  {
    name: 'Rezepte aus der Datenbank · eine giftige Pflanze wird nicht angezeigt, Bärlauch, Giersch und Pilze bekommen ihre Warnung, ein Pilz-Rezept ohne Hitze steht nicht in der Liste, kein Tagesfakt und keine Quizfrage nennt den Geruch als Beweis (v33.137)',
    lauf: async () => {
      // Gemessen am 23.12.2026: 432 veröffentlichte Rezepte und Heilmittel und 103 Pilz-Rezepte ohne Gegenlesen. Darunter: Saft der
      // Alpenveilchen-Knolle ins Nasenloch, Arnika-Tee (2–3 Tassen), acht Bärlauch-Rezepte ohne ein Wort zur Herbstzeitlose, „Morchel-Butter“ ohne Hitze.
      const r = await __seite.evaluate(async () => {
        const echt = window.sbFetch, rez0 = recipesData.slice(), heil0 = remediesData.slice(), f = [];
        const z = (slug, title, zutat, schritte, mehr) => Object.assign({ id: slug, slug, title, ingredients: [{ name: zutat, qty: '20 g' }], steps: schritte, is_published: true }, mehr || {});
        const daten = {
          recipes: [z('t-baer', 'Bärlauch-Butter', 'Bärlauch', ['Hacken', 'Mit Butter mischen']), z('t-pesto', 'Giersch-Pesto', 'Giersch-Blätter', ['Mixen', 'In ein Glas füllen']),
            z('t-pilz', 'Blätterpilz-Risotto', 'Blätterpilze', ['Anbraten', 'Reis dazu']), z('t-arnika', 'Arnika-Tee', 'Arnika-Blüten', ['Übergiessen', 'Mit Honig servieren']), z('t-suppe', 'Kürbis-Suppe', 'Kürbis', ['Kochen']), z('t-kamille', 'Kamillen-Tee', 'Kamillenblüten', ['Übergiessen']),
            z('t-fichte', 'Fichtenspitzen-Sirup', 'junge Fichtenspitzen', ['Kochen']), z('t-pest', 'Knoblauchsrauke-Pest', 'Knoblauchsrauke', ['Mixen']),
            z('t-kerbel', 'Wiesenkerbel-Butter', 'Wiesenkerbel', ['Hacken', 'Mit Brot servieren']), z('t-schaf', 'Schafgarben-Salat', 'Junge Schafgarben-Blätter', ['Waschen', 'Mischen']),
            z('t-fenchel', 'Fenchel-Tee', 'Fenchelsamen', ['Übergiessen']), z('t-heidel', 'Heidelbeer-Kompott', 'Heidelbeeren', ['Sammeln und waschen', 'Kochen']), z('t-pfann', 'Wildkräuter-Pfannkuchen', 'Wildkräuter, gemischt', ['Hacken', 'Backen'], { species_refs: ['Allium ursinum', 'Urtica dioica', 7, 'Gibt es-nicht'] }), z('t-fuchsie', 'Fuchsientrauben-Marmelade', 'Fuchsientrauben', ['Kochen'])],
          remedies: [z('h-veilchen', 'Alpenveilchen-Tropfen', 'Alpenveilchenknolle', null, { preparation: 'Saft auspressen', dosage: '1 Tropfen in jedes Nasenloch' }),
            z('h-kraeuter', 'Alpenkräuter-Tee', 'Arnika', null, { preparation: 'Übergiessen', dosage: '2–3 Tassen täglich' }),
            z('h-salbe', 'Arnika-Salbe', 'Arnika', null, { preparation: 'Mit Fett mischen', dosage: 'dünn auftragen', warning: 'Innerlich giftig, nur äusserlich verwenden' }),
            z('h-huf', 'Huflattich-Tee', 'Huflattichblätter', null, { preparation: 'Übergiessen', dosage: '1 Tasse' }), z('h-salbei', 'Salbei-Gurgellösung', 'Salbeiblätter', null, { preparation: 'Übergiessen', dosage: 'gurgeln' }), z('h-hopfen', 'Hopfen-Tee', 'Hopfenzapfen', null, { preparation: 'Übergiessen', dosage: '1 Tasse' }),
            z('h-fichte', 'Fichtennadel-Tee', 'Fichtennadeln', null, { preparation: 'Übergiessen', dosage: '1 Tasse' }),
            z('h-oregano', 'Oregano-Öl', 'Oregano', null, { preparation: 'Kraut in Olivenöl ansetzen, 2 Wochen ziehen lassen', dosage: '3 Tropfen in Wasser oder auf Brot' })],
          mushroom_recipes: [z('p-roh', 'Morchel-Butter', 'Morcheln', ['Morcheln hacken', 'Mit Butter mischen'], { primary_mushroom_slugs: ['t-art'] }),
            z('p-kurz', 'Steinpilz-Pfanne', 'Steinpilze', ['4 Minuten braten'], { primary_mushroom_slugs: ['t-art'] }),
            z('p-dorr', 'Steinpilze trocknen', 'Steinpilze', ['In Scheiben schneiden', '6 Stunden trocknen'], { primary_mushroom_slugs: ['t-art'] }),
            z('p-oel', 'Pilze eingelegt', 'Pilze', ['5 Min köcheln', 'In Gläser füllen, mit Olivenöl bedecken'], { primary_mushroom_slugs: ['t-art'] }),
            z('p-gold', 'Parasol paniert', 'Parasol', ['In Butterschmalz goldgelb ausbacken'], { primary_mushroom_slugs: ['t-art'], warning: 'Stiel nicht verwenden (zäh)' }),
            z('p-risotto', 'Steinpilz-Risotto', 'Steinpilze', ['Zwiebel in Olivenöl glasig dünsten', 'Reis 18 Minuten kochen'], { primary_mushroom_slugs: ['t-art'] }),
            z('p-ross', 'Waldpilzsuppe mit Kastanien', 'Rosskastanien', ['20 Minuten kochen'], { primary_mushroom_slugs: ['t-art'] }),
            z('p-morchel', 'Morchel-Pasta', 'Morcheln', ['Mit Weisswein ablöschen', '10 Minuten kochen'], { primary_mushroom_slugs: ['t-art'], description: 'Feiner Salat mit rohen und gegrillten Morcheln.', alcohol_pairing: 'Pinot Grigio', swiss_tradition: true, region: 'Jura' }),
            z('p-kaiser', 'Kaiserlinge Gratin', 'Kaiserlinge', ['20 Minuten backen'], { primary_mushroom_slugs: ['t-art'] }),
            z('p-halli', 'Pilze im Sud', 'Hallimasch', ['15 Minuten kochen, Wasser weggiessen', '10 Minuten im Sud garen'], { primary_mushroom_slugs: ['t-art'] })],
          mushroom_register_i18n: [{ slug: 'x-de', cooking_preparation: 'Young raw as carpaccio. Remove the volva first.' }]
        };
        const text = x => { const d = document.createElement('div'); d.innerHTML = _gsRezeptWarnungHtml(x); return String(x.warning || '') + ' ' + d.textContent; };
        try {
          window.sbFetch = async u => { const t = (String(u).match(/rest\/v1\/([a-z0-9_]+)/) || [])[1], m = String(u).match(/slug=eq\.([^&]+)/); const d = daten[t] || []; return { data: m ? d.filter(x => x.slug === decodeURIComponent(m[1])) : d }; };
          await gsLoadCloudRecipes(); await gsLoadCloudRemedies();
          const da = recipesData.concat(remediesData).filter(x => x._cloud), hat = s => da.find(x => x._slug === s);
          ['t-arnika', 'h-veilchen', 'h-kraeuter', 't-kerbel', 't-fuchsie', 'h-oregano'].forEach(s => { if (hat(s)) f.push(s + ' wird angezeigt'); });
          ['t-baer', 't-pesto', 't-pilz', 't-suppe', 't-fichte', 't-pest', 't-schaf', 't-fenchel', 't-heidel', 't-pfann', 't-kamille', 'h-salbe', 'h-huf', 'h-fichte', 'h-salbei', 'h-hopfen'].forEach(s => { if (!hat(s)) f.push(s + ' fehlt'); });
          const soll = [['t-baer', /Herbstzeitlose/], ['t-pesto', /Schierling/], ['t-pesto', /Botulismus/], ['t-pilz', /mindestens 15 Minuten/], ['t-pilz', /Pilzkontroll/], ['h-salbe', /äusserlich/], ['h-huf', /Pyrrolizidin/], ['t-fichte', /Eibe/], ['h-fichte', /Eibe/], ['t-pest', /Botulismus/], ['t-schaf', /Schierling/], ['t-fenchel', /Schierling/], ['t-heidel', /Tollkirsche/], ['t-pfann', /Herbstzeitlose/], ['t-kamille', /Hundskamille/], ['h-hopfen', /Zaunrübe/], ['h-salbei', /Schwangerschaft/]];
          soll.forEach(([s, re]) => { if (hat(s) && !re.test(text(hat(s)))) f.push(s + ' ohne ' + re.source); });
          if (hat('t-suppe') && text(hat('t-suppe')).trim()) f.push('Kürbis-Suppe trägt eine Warnung: ' + text(hat('t-suppe')).slice(0, 80));
          const spitzen = recipesData.find(x => x.id === 'r_fichtenspros_sirup');
          if (!spitzen || !/Eibe/.test(text(spitzen))) f.push('eingebauter Fichtenspitzen-Sirup nennt die Eibe nicht');
          // ein Datenbank-Eintrag, den das Gerät früher gespeichert hat, kommt nicht ungeprüft zurück
          const alt = localStorage.getItem('gs_recipes'), fremd = _gsRezepteFremd.gs_recipes;
          try {
            localStorage.setItem('gs_recipes', JSON.stringify([{ id: 'cloud_recipe_t-arnika', type: 'recipes', title: 'Arnika-Tee', _cloud: true }]));
            if (_gsLoadRecipeStore('gs_recipes', false).some(x => x._cloud)) f.push('gespeicherter Arnika-Tee kommt ungeprüft vom Gerät zurück');
          } finally { if (alt === null) localStorage.removeItem('gs_recipes'); else localStorage.setItem('gs_recipes', alt); _gsRezepteFremd.gs_recipes = fremd; }
          // Wissenssuche, „Neu“ und „Gespeichert“: was gesperrt ist, steht auch dort nicht, mit und ohne Netz. Der Treffer trägt nur Titel und Textanfang;
          // beim Wiesenkerbel sagt der nichts Gefährliches, den kennt nur die volle Zeile im Wissens-Speicher.
          const speicher = window.gsKnowledgeGetAll, wo = document.getElementById('wissen-global-results'), feld = document.getElementById('wissen-global-search');
          try {
            window.gsKnowledgeGetAll = async n => daten[n] || [];
            const treffer = (id, title, body) => ({ source_type: /^h/.test(id) ? 'remedies' : 'recipes', source_id: id, title, body, similarity: 0.9 });
            daten.rpc = [treffer('x1', 'Arnika-Tee', 'Beruhigender Tee.'), treffer('x2', 'Herbst-Marmelade', 'Aus den Früchten der Maiglöckchen-Trauben.'), treffer('t-kerbel', 'Kräuter-Butter', 'Mild-würzig.'), treffer('h-oregano', 'Oregano-Auszug', 'Altbewährt.'), treffer('t-suppe', 'Kürbis-Suppe', 'Cremig.'), { source_type: 'species', source_id: 's1', title: 'Arnika', body: 'Eine Bergpflanze.' }];
            const wege = [['Suche', () => gsKnowledgeGlobalSearch('arnika')], ['Neu', () => gsKnRenderDiscover()], ['Gespeichert', () => gsKnShowBookmarks()]];
            for (const [n, ruf] of (wo && feld ? wege : [])) {
              await ruf(); const x = wo.textContent;
              if (/Arnika-Tee|Herbst-Marmelade|Kräuter-Butter|Oregano-Auszug/.test(x)) f.push('Wissen „' + n + '“ zeigt gesperrte Einträge: ' + x.trim().slice(0, 120));
              if (!/Kürbis-Suppe/.test(x) || !/Arnika/.test(x.replace(/Arnika-Tee/g, ''))) f.push('Wissen „' + n + '“ versteckt harmlose Treffer: ' + x.trim().slice(0, 120));
            }
            if (!wo || !feld) f.push('nicht gemessen: Wissenssuche fehlt');
            const lokal = async q => (await gsKnowledgeSearch(q, 20)).map(h => h.item.title);
            if ((await lokal('arnika-tee')).length || (await lokal('wiesenkerbel')).length || !(await lokal('kürbis')).length) f.push('Suche ohne Netz: ' + JSON.stringify([await lokal('arnika-tee'), await lokal('wiesenkerbel'), await lokal('kürbis')]));
            // beim ersten Start ist der Speicher noch leer: die vierzehn sind an ihrer Kennung bekannt
            window.gsKnowledgeGetAll = async () => []; daten.rpc = [treffer('8468b445-dc91-4a61-ac22-8292f7add7eb', 'Wiesenkerbel-Butter', 'Mild-würzig.'), treffer('t-suppe', 'Kürbis-Suppe', 'Cremig.')];
            if (wo && feld) { await gsKnowledgeGlobalSearch('butter'); if (/Wiesenkerbel/.test(wo.textContent)) f.push('Wissenssuche beim ersten Start: Wiesenkerbel-Butter erscheint'); if (!/Kürbis/.test(wo.textContent)) f.push('Wissenssuche beim ersten Start: der harmlose Treffer fehlt'); }
          } finally { window.gsKnowledgeGetAll = speicher; delete daten.rpc; if (wo) { wo.innerHTML = ''; wo.style.display = 'none'; } }
          // Tagesfakten und Quiz: das Gefährliche erscheint nicht, das Übrige schon
          const kiste = document.getElementById('fact-text'), alles = window._dynF, tagF = window._gsFaktenTag, quizV = window._gsTodayQuiz;
          daten.did_you_know_facts = [{ title: 'Bärlauch erkennt man am Geruch', body: 'Die einzige zuverlässige Methode.', icon: 'x', kw: null }, { title: 'Föhren trotzen dem Frost', body: 'Ein Satz.', icon: 'y', kw: null }];
          daten.v_today_quiz = [{ id: 'q1', question: 'Welche Pflanze wird mit Bärlauch verwechselt?', options: [{ label: 'Maiglöckchen', is_correct: true, explanation: 'Bärlauch duftet nach Knoblauch.' }, { label: 'Giersch', is_correct: false }] }];
          try {
            window._gsFaktenTag = null; await gsLoadSupabaseDailyContent();
            const fakten = (window._dynF || []).join(' ');
            if (kiste && /am Geruch/.test(fakten)) f.push('Tagesfakt: Bärlauch am Geruch erkennen');
            if (kiste && !/Föhren/.test(fakten)) f.push('Tagesfakt: der harmlose fehlt');
            if (window._gsTodayQuiz && window._gsTodayQuiz.id === 'q1') f.push('Startseite zeigt die Geruchs-Frage');
          } finally { window._dynF = alles; window._gsFaktenTag = tagF; window._gsTodayQuiz = quizV; }
          const fr = (q, a, e) => _gsQuizToSupaShape({ id: 'x', question: q, options: { answers: a, correct: 0, explanation: e } });
          [['Welche Pflanze riecht nach Knoblauch?', ['Bärlauch', 'Aronstab'], 'Der einzige sichere Test.'], ['Wie erkennt man einen essbaren Fliegenpilz?', ['Weisse Punkte', 'Knolle'], ''],
           ['Welcher Pilz ist jung essbar?', ['Perlpilz', 'Tintling'], 'Als Speisepilz geeignet.'], ['Welches Wildkraut ist roh essbar?', ['Wiesenkerbel', 'Giersch'], 'Mild-würzig.']]
            .forEach(x => { if (fr(x[0], x[1], x[2])) f.push('Quizfrage erscheint: ' + x[0]); });
          if (!fr('Wann blüht der Bärlauch?', ['April', 'August'], 'April bis Mai.') || !fr('Wer gleicht dem Pantherpilz?', ['Perlpilz', 'Tintling'], 'Der Pantherpilz ist giftig.')) f.push('harmlose Quizfrage fehlt');
          // die Stufe im Code folgt der Liste: „nie“ heisst dort giftig (ab 3), „nur äusserlich“ ab 3, oder die Liste sagt es selbst
          GS_WOLKE_ARTEN.filter(a => a[2]).forEach(a => {
            const e = gsMatchScanToDb('', a[0]), g = e ? [e].concat(_gsArtGruppe(e, e.lat) || []) : [];
            const stufe = Math.max(0, ...g.map(x => x.tox | 0)), sagt = g.some(x => /äusserlich|nicht essen|giftig|nur pa-freie/i.test(x.warning || ''));
            if (!e || !(a[2] === 2 ? stufe >= 3 : (stufe >= 3 || sagt))) f.push(a[0] + ': Stufe ' + a[2] + ' im Code, ' + stufe + ' in der Liste');
          });
          GS_WOLKE_ARTEN.forEach(a => { if (!gsMatchScanToDb('', a[0])) f.push(a[0] + ' kennt die Liste nicht'); });
          // Pilz-Rezepte: Liste auf der Artenseite und das Rezept selbst
          const box = document.createElement('div'); box.innerHTML = '<div id="gs-mushroom-recipes-t-art"></div><div id="gs-mushroom-lookalikes-t-art"></div>'; document.body.appendChild(box);
          await _gsMushroomLoadDetailExtras('t-art', true);
          const liste = document.getElementById('gs-mushroom-recipes-t-art').textContent; box.remove();
          if (/Morchel-Butter/.test(liste)) f.push('Liste zeigt ein Rezept ohne Hitze');
          if (!/Steinpilze trocknen/.test(liste)) f.push('Liste zeigt das Trocknen nicht');
          if (!/Parasol paniert/.test(liste)) f.push('Liste versteckt ein gebackenes Gericht (goldgelb)');
          if (/mit Kastanien/.test(liste)) f.push('Liste zeigt ein Pilz-Rezept mit giftigen Rosskastanien');
          const kultur = _gsWave9RenderMushroom({ slug: 'fistulina_hepatica', edibility: 'bedingt_essbar', common_name_de: 'Leberreischling', cultural_notes: 'Der Name spielt auf das Aussehen an. Er wird meist jung und oft roh in Salaten verwendet. Roh giftig ist die Lorchel.' }, s => gsHTMLEscape(_gsKbText(s)));
          if (/in Salaten/.test(kultur) || !/Aussehen an/.test(kultur) || !/Lorchel/.test(kultur)) f.push('Kultur-Text rät zu rohem Pilz oder verliert harmlose Sätze');
          // eigene Rezepte nennen keine Art: die Garzeit kommt aus den Wörtern
          [['Morcheln in Rahm', /20 Minuten/], ['Hallimasch-Pfanne', /vorkochen/], ['Parasol-Schnitzel', /20 Minuten.*Nur den Hut.*Pilzkontroll/], ['Perlpilz gebraten', /diesen hier immer mindestens 20/], ['Mischpilz-Pfanne', /Mischpilze nie roh/], ['Gulasch mit gemischten Waldpilzen', /Mischpilze nie roh/], ['Champignon-Rahm', /mindestens 15 Minuten/]].forEach(([t, re]) => {
            const x = text({ id: 'r_1700000000008', type: 'recipes', title: t, ingredients: 'Butter, Salz', steps: 'Braten' }); if (!re.test(x)) f.push('eigenes Rezept „' + t + '“: ' + (x.trim().slice(0, 90) || 'keine Garzeit')); });
          const steck = _gsWave9RenderMushroom({ slug: 'amanita_caesarea', edibility: 'speisepilz', common_name_de: 'Kaiserling', cooking_preparation: 'jung roh als Carpaccio oder Salat' }, s => gsHTMLEscape(_gsKbText(s)));
          if (/Carpaccio/.test(steck) || !/mindestens 15 Minuten/.test(steck)) f.push('Pilz-Steckbrief rät zu rohem Pilz oder nennt keine Garzeit');
          // Zubereitung im Register: eigene Regel für Morcheln und Hallimasch, nur der Satz mit dem Roh-Rat fällt weg, auch in der Übersetzung
          const zub = (t, lat, de) => _gsPilzZubereitung(t, { scientific_name: lat, _cooking_de: de });
          const mor = zub('Mindestens 15 Min kochen ODER mehrere Monate trocknen', 'Morchella elata'), hal = zub('15+ min niemals roh', 'Armillaria mellea');
          if (!/20 Minuten/.test(mor) || /15|trocknen/.test(mor)) f.push('Morchel im Register: „' + mor.slice(0, 80) + '“');
          if (!/vorkochen/.test(hal) || !/20 Minuten/.test(hal)) f.push('Hallimasch im Register: „' + hal.slice(0, 80) + '“');
          const hex = zub('Weissen Kern roh oder gebraten verzehren. Vor dem Verzehr das Ei längs durchschneiden (giftiges Wulstlings-Ei).', 'Phallus impudicus');
          if (/roh oder/.test(hex) || !/längs durchschneiden/.test(hex) || !/15 Minuten/.test(hex)) f.push('Hexenei im Register: „' + hex.slice(0, 80) + '“');
          const kais = zub('Hochgeschätzter Speisepilz; jung roh als Carpaccio oder Salat, sonst gebraten. Vorsicht: Volva und Eihülle vor Zubereitung entfernen. Selten.', 'Amanita caesarea');
          if (/Eihülle|Carpaccio/.test(kais) || !/Nie als geschlossenes Ei/.test(kais) || !/Selten/.test(kais)) f.push('Kaiserling im Register: „' + kais + '“');
          const warnt = 'Wie alle Rötelritterlinge sollte er nur gut durchgegart verzehrt werden, da er roh unverträglich ist.';
          if (_gsPilzOhneRohRat('Der Name ist alt. ' + warnt + ' Oft roh in Salaten.') !== 'Der Name ist alt. ' + warnt) f.push('der Roh-Filter streicht eine Warnung oder lässt den Rat stehen');
          if (/8 Min/.test(zub('Immer gut durchgaren (mindestens ca. 8 Minuten, besser länger).', 'Chroogomphus rutilus'))) f.push('Register nennt 8 Minuten');
          // 20 Minuten nach VLpH, Anhang 4: Parasol (nur der Hut), Hexenröhrling, Perlpilz
          const par = zub('wie Schnitzel paniert braten', 'Macrolepiota procera'), hexe = zub('MUSS gekocht werden 15+ min roh leichte Vergiftung', 'Neoboletus erythropus'), netz = zub('NUR durcherhitzt geniessbar: mind. 15-20 Min gut durchgaren (kein Rohverzehr).', 'Suillellus luridus'), perl = zub('Niemals roh; gründlich durchgaren.', 'Amanita rubescens');
          if (!/20 Minuten/.test(par) || !/Nur den Hut/.test(par)) f.push('Parasol im Register: „' + par + '“');
          if (!/20 Minuten/.test(hexe) || /15/.test(hexe)) f.push('Hexenröhrling im Register: „' + hexe + '“');
          if (!/20 Min/.test(netz) || /15/.test(netz)) f.push('Netzstieliger Hexenröhrling im Register: „' + netz + '“');
          if (!/20 Minuten/.test(perl)) f.push('Perlpilz im Register: „' + perl + '“');
          const spr = gsI18n.getLang; let en;
          try { gsI18n.getLang = () => 'en'; en = await _gsMergeMushI18n({ slug: 'x-de', cooking_preparation: 'jung roh als Carpaccio' }); } finally { gsI18n.getLang = spr; }
          const enT = _gsPilzZubereitung(en.cooking_preparation, en);
          if (/\braw\b/.test(enT) || !/volva/.test(enT)) f.push('Übersetzung rät zu rohem Pilz: „' + enT.slice(0, 80) + '“');
          if (!/Steinpilz-Pfanne/.test(liste)) f.push('Liste zeigt das gegarte Rezept nicht: „' + liste.slice(0, 60) + '“');
          const kasten = async s => { await gsMushroomRecipeOpen(s); const k = document.querySelector('#detail-modal [data-pilzrezept="warnung"]'); return k ? k.textContent : ''; };
          const kurz = await kasten('p-kurz'), roh = await kasten('p-roh'), oel = await kasten('p-oel');
          const gold = await kasten('p-gold'), ris = await kasten('p-risotto'), halli = await kasten('p-halli');
          const mor2 = await kasten('p-morchel'), ganz = document.getElementById('modal-content').textContent;
          if (!/Keinen Alkohol dazu trinken/.test(mor2) || /Pinot/.test(ganz)) f.push('Morchel-Rezept: Wein empfohlen oder kein Wort zum Alkohol: „' + mor2.slice(0, 120) + '“');
          if (/mit rohen/.test(ganz)) f.push('Kopf des Rezepts nennt rohe Pilze');
          if (!/20 g Morcheln/.test(ganz)) f.push('Pilz-Rezept ohne Mengen: „' + ganz.replace(/\s+/g, ' ').slice(ganz.indexOf('Zutaten'), ganz.indexOf('Zutaten') + 60) + '“');
          if (/: true/.test(ganz) || !/Region: Jura/.test(ganz)) f.push('„Tradition: true“ steht im Rezept, oder die Region fehlt');
          if (!/Nie als geschlossenes Ei/.test(await kasten('p-kaiser'))) f.push('Kaiserling-Rezept ohne den Satz zum Ei');
          if (!/mindestens 15 Minuten/.test(kurz) || !/Pilzkontroll/.test(kurz)) f.push('Pilz-Rezept ohne Garzeit oder Pilzkontrolle: „' + kurz.slice(0, 80) + '“');
          if (!/nicht gegart/.test(roh) || !/20 Minuten/.test(roh)) f.push('Rezept ohne Hitze ohne Verbot: „' + roh.slice(0, 80) + '“');
          if (!/Botulismus/.test(oel)) f.push('Pilze in Öl ohne Botulismus');
          if (/Botulismus/.test(ris)) f.push('„glasig dünsten“ löst die Botulismus-Warnung aus');
          if (!/mindestens 20 Minuten/.test(gold)) f.push('Parasol-Rezept ohne „20 Minuten“: „' + gold.slice(0, 90) + '“');
          if (!/\(zäh\)\. Pilze nie roh/.test(gold)) f.push('Warnung und Hinweis laufen ineinander: „' + gold.slice(0, 80) + '“');
          if (!/vorkochen/.test(halli) || /mindestens 15 Minuten/.test(halli)) f.push('Hallimasch-Rezept nennt die falsche Zeit: „' + halli.slice(0, 90) + '“');
        } catch (e) { f.push('Ausnahme: ' + (e && e.message)); }
        finally {
          window.sbFetch = echt; recipesData.length = 0; rez0.forEach(x => recipesData.push(x)); remediesData.length = 0; heil0.forEach(x => remediesData.push(x));
          try { closeModal('detail-modal'); } catch (_) {}
        }
        return f;
      });
      return r.length ? { ok: false, warum: r.join(' · ') } : { ok: true, info: '6 gefährliche Einträge weg (auch aus der Wissenssuche), 13 bleiben, Warnungen da (auch Eibe, Schierling, Tollkirsche), Register ohne Roh-Rat in jeder Sprache, kein Wein zu Morcheln, Tagesfakten und Quiz ohne Geruchs-Test' };
    },
  },
  {
    name: 'Aufzeichnung · gemessen wird, was gegangen wurde (Gehen, Stehen, Rast, Wald, grobe Punkte), die Pause zählt nicht, das Feld über der Karte sagt es, swisstopo-Höhen landen an der richtigen Stelle (v33.171)',
    lauf: async () => {
      // Der Stand davor zählte je Punktepaar: 5,0 km Gehen ergaben 3,1 km, eine Stunde Stehen 1,3 km, ein ebener Weg 326 Höhenmeter.
      if (await __seite.evaluate(() => typeof L === 'undefined')) await __seite.addScriptTag({ path: path.resolve(__dirname, '..', 'assets', 'leaflet.js') });
      const f = await __seite.evaluate(async () => {
        const f = [], T0 = 1.79e12, warte = ms => new Promise(r => setTimeout(r, ms));
        // GPS-Fehler am Telefon sind träge: sie treiben über rund 25 s, sie springen nicht. Fester Zufall, damit der Fall jedes Mal dasselbe misst.
        const weg = (teile, o) => {
          o = Object.assign({ sig: 4, hoehe: 6, takt: 1, grob: 0 }, o); let z = 7; const rnd = () => (z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
          const g = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd()); let x = 0, y = 0, h = 600, t = 0, ri = 0, ex = g() * o.sig, ey = g() * o.sig, ea = 0, soll = 0; const p = [];
          teile.forEach(([sek, v, steig]) => { for (let k = 0; k < sek / o.takt; k++) {
            if (v) { ri += g() * 0.03 * Math.sqrt(o.takt); x += Math.cos(ri) * v * o.takt; y += Math.sin(ri) * v * o.takt; soll += v * o.takt; h += v * o.takt * steig; } t += o.takt;
            const r = Math.exp(-o.takt / 25), ra = Math.exp(-o.takt / 60); ex = ex * r + g() * o.sig * Math.sqrt(1 - r * r); ey = ey * r + g() * o.sig * Math.sqrt(1 - r * r); ea = ea * ra + g() * o.hoehe * Math.sqrt(1 - ra * ra);
            let X = x + ex, Y = y + ey, acc = Math.round(o.sig * 1.6); if (rnd() < o.grob) { X += g() * 250; Y += g() * 250; acc = 180; }
            p.push({ ll: [47 + Y / 111195, 8 + X / (111195 * Math.cos(47 * Math.PI / 180))], alt: h + ea, t: T0 + t * 1000, acc });
          } });
          return { t: { ts: p[0].t, end: p[p.length - 1].t, points: p }, soll, sek: t };
        };
        const pruef = (name, w, dProzent, minuten, auf) => {
          const s = gsTrackComputeStats(w.t), d = s.distM - w.soll;
          if (Math.abs(d) > Math.max(40, w.soll * dProzent / 100)) f.push(name + ': ' + Math.round(w.soll) + ' m gegangen, ' + Math.round(s.distM) + ' m gemessen');
          if (Math.abs(s.movingMin - minuten) > 2) f.push(name + ': ' + minuten + ' min in Bewegung, ' + s.movingMin.toFixed(1) + ' gemessen');
          if (auf && (s.gainM < auf[0] || s.gainM > auf[1])) f.push(name + ': Anstieg ' + Math.round(s.gainM) + ' m statt ' + auf.join('–'));
          return s;
        };
        const gehen = weg([[3600, 1.39, 0]]);
        const s1 = pruef('Gehen', gehen, 3, 60, [0, 80]);
        if (s1.maxKmh > 9) f.push('Gehen: Schnellstes ' + s1.maxKmh + ' km/h');
        if (s1.splits.filter(x => !x.partial).length !== 5 || s1.splits.slice(0, 5).some(x => x.paceMinKm < 10.5 || x.paceMinKm > 13.5)) f.push('Kilometerzeiten: ' + s1.splits.map(x => x.paceMinKm.toFixed(1)).join(' '));
        pruef('Stehen', weg([[3600, 0, 0]]), 0, 0, [0, 0]);
        pruef('Rast', weg([[1200, 1.39, 0], [1200, 0, 0], [1200, 1.39, 0]]), 3, 40);
        pruef('Auf und ab', weg([[1500, 1, 0.15], [1500, 1, -0.15], [1500, 1, 0.15], [1500, 1, -0.15]]), 3, 100, [410, 490]);
        pruef('Wald', weg([[3600, 1.2, 0.03]], { sig: 9, hoehe: 10 }), 10, 60);
        pruef('Grobe Punkte', weg([[3600, 1.39, 0]], { grob: 0.03 }), 3, 60);
        // Drinnen beim Rasten ortet das Telefon nur über Funkzellen: ±120 m, langsam wandernd
        const huette = weg([[1200, 1.39, 0], [1800, 0, 0]]), zelle = weg([[1800, 0, 0]], { sig: 60 }).t.points, wo = huette.t.points[1300].ll;
        zelle.slice(0, 1500).forEach((q, i) => { const z = huette.t.points[1300 + i]; z.ll = [wo[0] + q.ll[0] - 47, wo[1] + q.ll[1] - 8]; z.acc = 120; });
        pruef('Hütte', huette, 3, 20);
        pruef('Velo', weg([[2400, 6.1, 0]]), 3, 40);
        if (f.length) return f;   // stimmt die Messung nicht, braucht es den Rest nicht
        // Pause von Hand: dazwischen 2 km Seilbahn, die zählen nicht, und das Ausdünnen verliert die Marke nicht
        const a = weg([[1200, 1.39, 0]]).t.points, b = weg([[1200, 1.39, 0]]).t.points.map(q => ({ ll: [q.ll[0] + 0.02, q.ll[1]], alt: q.alt, acc: q.acc, t: q.t + 3000e3 })); b[0].neu = 1;
        const alle = a.concat(b), zwei = { ts: a[0].t, end: b[b.length - 1].t, pausMs: 1800e3, points: _gsTrackThin(alle, 290) }, s2 = gsTrackComputeStats(zwei);
        if (Math.abs(s2.distM - 3336) > 130) f.push('Pause: ' + Math.round(s2.distM) + ' m statt 3336');
        if (Math.abs(s2.durMin - 40) > 1) f.push('Pause: Dauer ' + s2.durMin.toFixed(1) + ' statt 40 min');
        if (_gsTrackStuecke(s2.weg).length !== 2) f.push('Pause: die Linie wird verbunden');

        // Live: gestelltes GPS und die Uhr zum Vorspulen
        const echt = { geo: Object.getOwnPropertyDescriptor(navigator, 'geolocation'), now: Date.now, fetch: window._gsFetch, map: gsMap, toast: window.showProfileToast, auf: window.gsTrackOpenDetail };
        const alt = localStorage.getItem('gs_gpx_tracks'), sum = [localStorage.getItem('gs_track_total_n'), localStorage.getItem('gs_track_total_m')]; let cb = null, plus = 0, anfragen = [];
        const text = id => (document.getElementById(id) || {}).textContent, fix = (q, acc) => cb && cb({ timestamp: Date.now(), coords: { latitude: q.ll[0], longitude: q.ll[1], altitude: q.alt, accuracy: acc } });
        try {
          Date.now = () => echt.now.call(Date) + plus; window.showProfileToast = () => {}; window.gsTrackOpenDetail = () => {};
          Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition: ok => { cb = ok; return 1; }, clearWatch: () => { cb = null; }, getCurrentPosition: () => {} } });
          localStorage.removeItem('gs_gpx_tracks'); localStorage.removeItem('gs_track_live');
          const box = document.createElement('div'); box.style.cssText = 'width:300px;height:300px;position:fixed;left:-999px'; document.body.appendChild(box); gsMap = L.map(box).setView([47, 8], 12);
          gsTrackToggle();
          if (document.getElementById('gs-tour-live').hidden) f.push('Feld über der Karte fehlt');
          gehen.t.points.slice(0, 900).forEach(q => { plus += 1000; fix(q, 6); });
          _gsTrack.lastUpd = 0; plus += 1000; fix(gehen.t.points[900], 6);
          if (!/^1\.2\d km$/.test(text('gs-live-strecke'))) f.push('Live-Strecke nach 1,25 km: ' + text('gs-live-strecke'));
          if (!/^[45]\.\d km\/h$/.test(text('gs-live-tempo'))) f.push('Live-Tempo: ' + text('gs-live-tempo'));
          if (text('gs-live-gps') !== 'GPS ±6 m') f.push('Genauigkeit: ' + text('gs-live-gps'));
          _gsTrack.lastUpd = 0; plus += 1000; fix(gehen.t.points[901], 180);
          if (!/±180 m.*zählt nicht/.test(text('gs-live-gps'))) f.push('grober Punkt ohne Hinweis: ' + text('gs-live-gps'));
          gsTrackPause(); const uhr = text('gs-live-zeit');
          if (cb) f.push('GPS läuft in der Pause weiter');
          plus += 1200e3; _gsTrackUhr();
          if (text('gs-live-zeit') !== uhr || !/^15:0/.test(uhr)) f.push('Uhr in der Pause: ' + uhr + ' → ' + text('gs-live-zeit'));
          const mitten = JSON.parse(localStorage.getItem('gs_track_live')); if (!mitten || !mitten.pause) f.push('Pause fehlt in der Sicherung');
          gsTrackPause(); gehen.t.points.slice(902, 1802).forEach(q => { plus += 1000; fix(q, 6); });
          gsTrackStop();
          const t = JSON.parse(localStorage.getItem('gs_gpx_tracks') || '[]')[0], s = t && gsTrackComputeStats(t);
          if (!t) f.push('nicht gespeichert');
          else {
            if (Math.abs(s.distM - 2505) > 90 || Math.abs(s.durMin - 30) > 0.5) f.push('gespeichert: ' + Math.round(s.distM) + ' m in ' + s.durMin.toFixed(1) + ' min statt 2505 m in 30');
            if (JSON.stringify(t).length > 40000) f.push('30 min belegen ' + Math.round(JSON.stringify(t).length / 1024) + ' KB');
            // swisstopo: das Gelände steigt mit 10 % von Süden nach Osten an, die Attrappe rechnet die Höhe aus dem gesendeten ORT
            const lvh = c => 500 + Math.hypot(c[0] - nullp[0], c[1] - nullp[1]) / 10; const nullp = _gsLV95(...s.weg[0].ll); let linie = null;
            window._gsFetch = async (u, o) => { if (!/geo\.admin/.test(u)) throw new Error('offline'); anfragen.push(u); const l = linie = JSON.parse(o.body.get('geom')).coordinates, n = Number(o.body.get('nb_points')), k = [0]; for (let i = 1; i < l.length; i++) k.push(k[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
              const L0 = k[k.length - 1]; let q = 0; return { ok: true, json: async () => Array.from({ length: n }, (_, i) => { const x = L0 * i / (n - 1); while (q < l.length - 2 && k[q + 1] < x) q++; const f = (x - k[q]) / (k[q + 1] - k[q]); return { dist: x, alts: { COMB: lvh([l[q][0] + (l[q + 1][0] - l[q][0]) * f, l[q][1] + (l[q + 1][1] - l[q][1]) * f]) } }; }) }; };
            echt.auf(0); await warte(100);
            if (!document.querySelector('[onclick^="gsTrackHoeheHolen"]') || !/ohne Anfang und Ende/.test(document.getElementById('modal-track-detail').textContent)) f.push('Knopf oder Hinweis zu swisstopo fehlt');
            gsTrackCloseDetail(); if (anfragen.length) f.push('Anfrage ohne Knopfdruck');
            // Die Haustür liegt 40 m unter dem Weg; am Ziel wackelt das GPS um 6 m
            const L = JSON.parse(localStorage.getItem('gs_gpx_tracks')), P0 = L[0].points; const t0 = P0[0].t; P0.forEach(p => { p.alt = 600 - 40 * Math.max(0, 1 - Math.max(0, (p.t - t0) / 1000 - 40) / 70) + (p.t > P0[P0.length - 1].t - 60000 ? 6 : 0); }); localStorage.setItem('gs_gpx_tracks', JSON.stringify(L));
            // Der ECHTE Knopf: er übergibt die Kennung als Text. Danach steht das Ergebnis da, ohne Schliessen und Öffnen
            window.gsTrackOpenDetail = echt.auf; echt.auf(0); await warte(100);
            const knopf = document.querySelector('[onclick^="gsTrackHoeheHolen"]'); if (knopf) knopf.click(); await warte(400);
            const nachher = document.getElementById('modal-track-detail');
            if (!nachher || document.querySelector('[onclick^="gsTrackHoeheHolen"]') || !/Geländemodell/.test(nachher.textContent) || /werden geholt/.test(nachher.textContent)) f.push('nach dem Knopfdruck zeigt die Ansicht die Höhen nicht: ' + (nachher ? (nachher.querySelector('.gs-tour-knopf[disabled]') ? 'Knopf gesperrt · ' : '') + (/Geländemodell/.test(nachher.textContent) ? '' : 'Quellenzeile fehlt') : 'Ansicht weg'));
            gsTrackCloseDetail(); window.gsTrackOpenDetail = () => {};
            const h = gsTrackComputeStats(JSON.parse(localStorage.getItem('gs_gpx_tracks'))[0]), W = h.weg, E = W[W.length - 1];
            if (anfragen.length !== 1 || !/^https:\/\/api3\.geo\.admin\.ch\//.test(anfragen[0])) f.push('Anfragen: ' + anfragen.join(' '));
            const nah = linie ? Math.min(...linie.map(c => Math.min(...[W[0], E].map(p => { const q = _gsLV95(...p.ll); return Math.hypot(c[0] - q[0], c[1] - q[1]); })))) : 0;
            if (nah < 195) f.push('an swisstopo geht ein Punkt ' + Math.round(nah) + ' m von Start oder Ziel');
            if (h.hoeheQuelle !== 'swisstopo') f.push('Quelle: ' + h.hoeheQuelle);
            const T = _gsTrackSchutz(W); let falsch = 0; for (let i = T[0] + 2; i < T[1] - 2; i++) falsch = Math.max(falsch, Math.abs(h.hoehen[i] - lvh(_gsLV95(...W[i].ll))));
            if (falsch > 3) f.push('Höhe bis ' + falsch.toFixed(1) + ' m neben dem Gelände');
            if (Math.abs(h.hoehen[T[0]] - h.hoehen[0] - 40) > 8) f.push('Anfang: ' + (h.hoehen[T[0]] - h.hoehen[0]).toFixed(0) + ' m Anstieg statt 40 vom GPS');
            if (Math.abs(h.hoehen[W.length - 1] - h.hoehen[T[1]]) > 1) f.push('Ende: Rauschen zählt als Höhe');
            const sprung = Math.max(...h.hoehen.slice(1).map((x, i) => Math.abs(x - h.hoehen[i]))); if (sprung > 6) f.push('Sprung im Profil: ' + sprung.toFixed(1) + ' m');
            // Speicher voll: ein eigener Satz, und der zweite Druck sendet nichts mehr
            { const L2 = JSON.parse(localStorage.getItem('gs_gpx_tracks')); delete L2[0].hoehe; localStorage.setItem('gs_gpx_tracks', JSON.stringify(L2));
              const set = localStorage.setItem, saetze = []; window.showProfileToast = m => saetze.push(String(m));
              try { localStorage.setItem = function (k, v) { return k === 'gs_gpx_tracks' ? false : set.call(localStorage, k, v); };
                await gsTrackHoeheHolen(String(t.ts)); const n1 = anfragen.length; await gsTrackHoeheHolen(String(t.ts));
                if (n1 !== 2 || anfragen.length !== 2) f.push('Speicher voll: ' + (anfragen.length - 1) + ' Anfragen statt einer');
                if (!saetze.some(x => /nicht gespeichert/.test(x))) f.push('Speicher voll: kein eigener Satz (' + saetze.join(' | ') + ')');
              } finally { localStorage.setItem = set; window.showProfileToast = () => {}; }
              await gsTrackHoeheHolen(String(t.ts));
              if (anfragen.length !== 2 || gsTrackComputeStats(JSON.parse(localStorage.getItem('gs_gpx_tracks'))[0]).hoeheQuelle !== 'swisstopo') f.push('nach dem Platzmachen: ' + anfragen.length + ' Anfragen, Höhen ' + (JSON.parse(localStorage.getItem('gs_gpx_tracks'))[0].hoehe ? 'da' : 'fehlen')); }
            // Beschädigte Daten aus fremder Hand: Höhen ohne Zahlen sind keine swisstopo-Höhen, ein Punkt ohne Ort zählt nicht
            { const T2 = JSON.parse(localStorage.getItem('gs_gpx_tracks'))[0], gut = gsTrackComputeStats(T2).distM;
              if (gsTrackComputeStats(Object.assign({}, T2, { hoehe: { q: 'swisstopo', h: [null, null] } })).hoeheQuelle === 'swisstopo') f.push('Höhen [null, null] gelten als swisstopo');
              const kaputt = gsTrackComputeStats(Object.assign({}, T2, { points: [{ ll: [null, null], t: null }].concat(T2.points) })).distM;
              if (Math.abs(kaputt - gut) > 1) f.push('ein Punkt ohne Ort: ' + Math.round(kaputt) + ' m statt ' + Math.round(gut)); }
            // Eine Runde: Start und Ziel liegen beisammen. Eine kurze Tour: kein Weg hinaus
            const kreis = Array.from({ length: 200 }, (_, i) => ({ ll: [47 + 0.005 * Math.sin(i / 199 * 6.283), 8 + 0.0073 * (1 - Math.cos(i / 199 * 6.283))], d: i * 17.5 })), K = _gsTrackSchutz(kreis);
            if (!K || kreis.slice(K[0], K[1] + 1).some(p => _gsHaversine(p.ll, kreis[0].ll) <= 200)) f.push('Runde: die Haustür geht mit');
            if (_gsTrackSchutz(kreis.slice(0, 40))) f.push('kurze Tour: trotzdem ein Weg hinaus');
            // Unterwegs noch einmal an Start oder Ziel vorbei (zweite Runde, Acht, Pause zu Hause): nichts geht hinaus
            const zwei = kreis.concat(kreis.map(p => ({ ll: p.ll, d: p.d + 3500 }))), acht = kreis.concat(kreis.map(p => ({ ll: [p.ll[0], 16 - p.ll[1]], d: p.d + 3500 })));
            const heim = kreis.slice(0, 100).concat(kreis.slice(0, 100).reverse().map((p, i) => ({ ll: p.ll, d: 1750 + i * 17.5 })), kreis.slice(0, 100).map((p, i) => ({ ll: [p.ll[0] + 0.01 * i / 99, 8 - 0.0001 * i], d: 3500 + i * 12 })));
            [['zweite Runde', zwei], ['Acht', acht], ['Pause zu Hause', heim]].forEach(([n, w]) => { if (_gsTrackSchutz(w)) f.push(n + ': die Stelle bei Start oder Ziel geht mit'); });
            // Ausserhalb der Schweiz liefert swisstopo nichts: kein Weg hinaus
            [['Berlin', 52.52, 13.405], ['Wien', 48.2, 16.37], ['Lyon', 45.76, 4.83]].forEach(([n, la, lo]) => { if (_gsTrackSchutz(kreis.map(p => ({ ll: [p.ll[0] - 47 + la, p.ll[1] - 8 + lo], d: p.d })))) f.push(n + ': die Strecke ginge an swisstopo'); });
            if (!_gsTrackSchutz(kreis.map(p => ({ ll: [p.ll[0] - 47 + 46.2, p.ll[1] - 8 + 6.14], d: p.d }))) || !_gsTrackSchutz(kreis.map(p => ({ ll: [p.ll[0] - 47 + 47.14, p.ll[1] - 8 + 9.52], d: p.d })))) f.push('Genf oder Vaduz: kein Knopf');
            // Eine unbrauchbare Antwort ändert nichts
            const vor = localStorage.getItem('gs_gpx_tracks'); window._gsFetch = async () => ({ ok: true, json: async () => [{ dist: 0, alts: { COMB: 500 } }, { dist: 9, alts: {} }] }); await gsTrackHoeheHolen(t.ts);
            if (localStorage.getItem('gs_gpx_tracks') !== vor) f.push('halbe Antwort gespeichert');
          }
          // Abmelden während der Aufzeichnung: nichts davon gehört dem nächsten Konto
          gsTrackToggle(); gehen.t.points.slice(0, 60).forEach(q => { plus += 1000; fix(q, 6); }); localStorage.setItem('gs_gpx_tracks', '[]'); _gsTrackAbmelden();
          if (!GS_ABMELDEN_ENTWUERFE.includes('_gsTrackAbmelden')) f.push('Abmelden ruft _gsTrackAbmelden nicht');
          if (_gsTrack.active || cb || _gsTrack.points.length || localStorage.getItem('gs_track_live') || localStorage.getItem('gs_gpx_tracks') !== '[]') f.push('nach dem Abmelden läuft oder liegt noch eine Tour');
          box.remove();
        } catch (e) { f.push('Ausnahme: ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
        finally {
          try { clearInterval(_gsTrack.watchdog); clearInterval(_gsTrack.uhr); } catch (_) {}
          Date.now = echt.now; window._gsFetch = echt.fetch; window.showProfileToast = echt.toast; window.gsTrackOpenDetail = echt.auf; gsMap = echt.map; if (echt.geo) Object.defineProperty(navigator, 'geolocation', echt.geo); else delete navigator.geolocation;
          [['gs_gpx_tracks', alt], ['gs_track_total_n', sum[0]], ['gs_track_total_m', sum[1]]].forEach(([k, v]) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v)); localStorage.removeItem('gs_track_live');
        }
        return f;
      });
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Gehen, Stehen, Rast, Berg, Wald, grobe Punkte, Velo · Pause · Live-Feld · gespeichert · swisstopo · Abmelden' };
    },
  },
];

(async () => {
  const br = await chromium.launch(); __browser = br;
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 } });
  const p = await ctx.newPage(); __seite = p;
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  // v32.79: mitschreiben, WAS die Seite anfordert — der pdf.js-Fall zaehlt die
  // Anfragen an cdnjs beim Start (0) und bei Bedarf (1). Abgebrochen wird wie bisher.
  await p.route('**', r => { __anfragen.push(r.request().url()); return r.request().url().startsWith('file:') ? r.continue() : r.abort(); });
  await p.addInitScript(SEED);
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(4000);
  // Die Feier „Level Up!“ liegt bis zu 7 s über allem, und „Zurück“ schliesst dann richtigerweise zuerst sie. Ob sie in einen Fall fällt, hängt an
  // den Punkten der Fälle davor: In der CI zu #495 traf sie den Kamera-Fall („nach Zurück läuft die Kamera weiter“). Hier gibt es darum keine.
  await p.evaluate(() => { document.documentElement.classList.remove('gs-preauth'); window.gsRequire = () => true; window.gsHaptic = () => {}; window.gsShowLevelUpOverlay = () => {}; });
  console.log('\n=== robust_check — vier kleine Versprechen, die niemand geprueft hatte');
  let kaputt = 0;
  for (const f of FAELLE) {
    let r;
    try { r = await f.lauf(); } catch (e) { r = { ok: false, warum: 'Ausnahme: ' + e.message.split('\n')[0] }; }
    if (r && r.ok) console.log('  ok   ' + f.name + (r.info ? '   [' + r.info + ']' : ''));
    else { kaputt++; console.log('  !!   ' + f.name + '\n         → ' + ((r && r.warum) || 'unbekannt')); }
  }
  await br.close();
  console.log('  ---');
  console.log('  Faelle geprueft: ' + FAELLE.length + ' · davon kaputt: ' + kaputt);
  console.log('  JS-Fehler waehrend der Pruefung: ' + (errs.length ? errs.length + ' (' + errs.slice(0, 2).join(' | ') + ')' : 'keine'));
  console.log('  Grenze: B3 ist eine Quelltext-Frage — den ersten Install misst offline_check. B8 statisch: eine Zeile, die den Fehler erst spaeter anzeigt, sieht die Suche nicht — der gerenderte Toast und das Quiz-Urteil sind die Messung.');
  process.exitCode = kaputt ? 1 : 0;
})();
