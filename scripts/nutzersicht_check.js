#!/usr/bin/env node
// nutzersicht_check.js — sagt die App, was stimmt, in der Sprache der Person?
//
//   node scripts/nutzersicht_check.js
//
// Anlass: docs/PROFESSIONALITAET-AUDIT-2026-09-06.md §E — Dinge, die kein
// anderer Pruefstand fragt, weil sie nicht kaputt AUSSEHEN: eine Zahl im
// Menue, die um das Neunfache daneben liegt (E3); ein Dialog, der die fetten
// Labels verschluckt (E4); Entwickler-Jargon auf Nutzerseiten (E5); Lina, die
// in jeder App-Sprache Deutsch antwortet und auf Tabs zeigt, die es nicht
// gibt (E2); ein Emoji, das der Screenreader vorliest, und zwei Ansichten,
// die sich widersprechen und trotzdem beide an sind (E8).
// Jeder Fall rendert wirklich oder liest den Quelltext, und jeder hat beide
// Richtungen: die richtige Zahl UND der Rueckfall, das Label UND der Text.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');

let __seite = null;
// Ein echtes Foto im Ausgangskorb zeigt oben rechts „⏳ 1 offen“, auch in den Fällen danach: Wer eines hineinlegt, räumt ihn wieder leer.
const __korbLeeren = () => __seite.evaluate(() => gsQueueLeeren().then(gsBadgeRefresh));
// v33.165 · Eine Person öffnet die App wirklich: ausgeliefert unter https://green-scan.ch, damit Speicher, Anmeldung und Standort sind wie auf dem Telefon; der Server
// und das Wetter antworten. `geo`: 'nein' (der Browser lehnt ab) oder 'erlaubt' (die echte Erlaubnis des Browsers, Davos). `__geo.n` zählt die Fragen der App; steht in
// `__geo.offen` eine Liste, bleibt die Frage des Browsers offen.
async function __start(o) {
  const ROOT = path.resolve(__dirname, '..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
  const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64').replace(/=+$/, ''), U = '00000000-0000-4000-8000-00000000f225', DAVOS = { latitude: 46.80211, longitude: 9.83598 };
  const TOK = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: U, exp: Math.floor(Date.now() / 1000) + 3600, role: 'authenticated' }) + '.x', warte = (ms) => new Promise(r => setTimeout(r, ms));
  const echt = o.geo === 'erlaubt', ctx = await __seite.context().browser().newContext(Object.assign({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' }, echt ? { geolocation: DAVOS, permissions: ['geolocation'] } : {}));
  const p = await ctx.newPage(), wetter = [], kopf = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  await p.route('**', r => {
    const q = r.request(), u = new URL(q.url()), json = (x, s) => r.fulfill({ status: s || 200, contentType: 'application/json', headers: kopf, body: typeof x === 'string' ? x : JSON.stringify(x) });
    if (u.origin === 'https://green-scan.ch') { const d = path.join(ROOT, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)); return d.startsWith(ROOT) && fs.existsSync(d) && !fs.statSync(d).isDirectory() ? r.fulfill({ status: 200, contentType: TYP[path.extname(d)] || 'application/octet-stream', body: fs.readFileSync(d) }) : r.fulfill({ status: 404, body: '' }); }
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: kopf });
    if (/auth\/v1\/token/.test(u.href)) return json({ access_token: TOK, refresh_token: 'r', expires_in: 3600, token_type: 'bearer', user: { id: U, email: 'neu@example.test', user_metadata: {} } });
    if (/supabase\.co$/.test(u.host)) return json(/\/rpc\//.test(u.pathname) ? 'null' : '[]');
    if (/^geocoding-api/.test(u.host)) return json({ results: [{ country_code: 'CH', latitude: DAVOS.latitude, longitude: DAVOS.longitude, name: 'Davos', admin1: 'Graubünden', country: 'Schweiz' }] });
    if (/nominatim/.test(u.host)) return json({ address: { town: 'Davos', state: 'Graubünden', country_code: 'ch' } });
    if (/open-meteo/.test(u.host)) { wetter.push(u.searchParams.get('latitude')); const T = [0, 1, 2, 3].map(i => new Date(Date.now() + i * 864e5).toISOString().slice(0, 10)), v = T.map(() => 5); return json({ current: { temperature_2m: 5, weather_code: 3, wind_speed_10m: 9, relative_humidity_2m: 80, uv_index: 0 }, hourly: { time: [], weather_code: [], wind_speed_10m: [], precipitation_probability: [] }, daily: { time: T, weather_code: [3, 3, 3, 3], temperature_2m_max: v, temperature_2m_min: v } }); }
    return r.abort();
  });
  await p.addInitScript(([an, TOK, U, echt]) => {
    if (an && !localStorage.getItem('gs_sb_uid')) { const s = { gs_lang: 'de', gs_consent: '{"analytics":false}', gs_sb_token: TOK, gs_sb_uid: U, gs_last_active_uid: U, gs_sb_email: 'neu@example.test', gs_sb_expires: String(Date.now() + 3600e3) }; Object.keys(s).forEach(k => localStorage.setItem(k, s[k])); }
    const G = window.__geo = { n: 0, bild: 0, offen: null }, wirklich = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
    navigator.geolocation.getCurrentPosition = (ja, nein, w) => { G.n++; if (document.getElementById('gs-splash')) G.bild++; if (echt) return wirklich(ja, nein, w); if (G.offen) G.offen.push(ja); else setTimeout(() => nein({ code: 1, message: 'User denied Geolocation' }), 30); };
  }, [!!o.angemeldet, TOK, U, echt]);
  await p.goto('https://green-scan.ch/' + (o.pfad || ''), { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForFunction(() => typeof loadHomeWeather === 'function' && DB.length > 4000, null, { timeout: 60000 });
  const da = () => p.evaluate(() => { const g = document.getElementById('gs-loc-permission-banner'); return !!g && g.getClientRects().length > 0; }), n = () => p.evaluate(() => window.__geo.n);
  const tab = async (t) => { await p.evaluate((x) => switchTab(x), t); await warte(t === 'home' ? 1300 : 250); }, bis = (fn) => p.waitForFunction(fn, null, { timeout: 15000 }).then(() => true, () => false);
  return { ctx, p, wetter, da, n, tab, bis, warte, ort: DAVOS, hinweis: () => bis(() => { const g = document.getElementById('gs-loc-permission-banner'); return !!g && g.getClientRects().length > 0; }), ruhig: () => bis(() => { const s = document.getElementById('gs-splash'); return !s || getComputedStyle(s).display === 'none'; }) };
}
const FAELLE = [
  {
    name: 'E3 · Menue-Zahlen kommen aus der Artenliste: fuenf Kategorien, jede gleich der Zaehlung; ohne Kategorie bleibt der feste Text',
    lauf: async () => __seite.evaluate(() => {
      const mit = MENU_ITEMS.filter(i => i.cat);
      if (mit.length !== 5) return { ok: false, warum: mit.length + ' Eintraege mit cat (erwartet 5)' };
      // v33.08: dieser Fall hat bis hierher den FEHLER erzwungen. Er zaehlte
      // `DB.filter(cat === …).length` — das sind EINTRAEGE — und verlangte das
      // Wort „Arten" daneben; bei den Pilzen also 636 statt 364. E9 verlangt
      // seit v33.04 das Gegenteil. Zwei Faelle im selben Pruefstand, mit
      // gegensaetzlichen Regeln, beide gruen.
      // Gezaehlt wird hier mit dem EIGENEN Massstab (v32.86): eine eigene
      // Entdopplung ueber `lat`, nicht ein Aufruf von gsArtenZahlen — sonst
      // prueft der Fall die Funktion mit sich selbst.
      const falsch = [];
      const _artenJeKat = (cat) => {
        const set = new Set();
        for (const sp of DB) {
          if (!sp || sp.cat !== cat || !sp.lat) continue;
          const k = _gsNormLat(sp.lat);
          if (k) set.add(k);
        }
        return set.size;
      };
      mit.forEach(i => {
        const arten = _artenJeKat(i.cat);
        const eintraege = DB.filter(s => s && s.cat === i.cat).length;
        const soll = arten.toLocaleString('de-CH') + ' Arten';
        if (_gsMenuSub(i) !== soll || arten < 30) {
          falsch.push(i.cat + ': „' + _gsMenuSub(i) + '" (gezaehlt ' + arten + ' Arten in ' + eintraege + ' Eintraegen)');
        }
      });
      if (falsch.length) return { ok: false, warum: falsch.join(' · ') };
      const ohne = MENU_ITEMS.find(i => !i.cat && i.sub);
      if (_gsMenuSub(ohne) !== ohne.sub) return { ok: false, warum: 'ohne cat: ' + _gsMenuSub(ohne) + ' statt ' + ohne.sub };
      // gerendert: die Menue-Suche nach „Pilze" zeigt die gezaehlte Zahl
      const inp = document.getElementById('menu-search-input') || document.querySelector('#gs-menu-search, input[oninput*="enuSearch"]');
      let gerendert = null;
      try {
        const fn = Object.keys(window).map(k => window[k]).find(f => typeof f === 'function' && /scored = MENU_ITEMS\.map/.test(String(f)));
        if (fn) { fn('pilz'); const box = document.querySelector('.menu-search-result'); gerendert = box ? box.textContent : null; }
      } catch (_) {}
      const pilze = _artenJeKat('pilz').toLocaleString('de-CH');
      return { ok: true, info: mit.map(i => i.cat + ' ' + _gsMenuSub(i)).join(' · ') + (gerendert ? ' · gerendert: ' + (gerendert.indexOf(pilze) >= 0 ? 'Pilze ' + pilze + ' sichtbar' : 'ohne Zahl?') : '') };
    }),
  },
  {
    name: 'E4 · „Was ist neu" zeigt das fette Label UND den Text — in beiden Listen (Dialog und Ueber-Liste)',
    lauf: async () => __seite.evaluate(() => {
      const echt = window.GS_RELEASES;
      try {
        window.GS_RELEASES = [{ v: GS_VERSION, date: '07.09.2026', headline: 'Pruefstand', summary: 's', user_summary: 'u',
          user_items: [{ emoji: '🧪', bold: 'Fettes Label:', text: ' und der Text dahinter' }] }];
        const quellen = [];
        // 1) Dialog-Renderer: die Funktion, die itemsHtml aus release.user_items baut
        const fns = Object.keys(window).map(k => [k, window[k]]).filter(([, f]) => typeof f === 'function');
        const dlg = fns.find(([, f]) => /user_items/.test(String(f)) && /techToggleHtml|gs-wn-tech-toggle/.test(String(f)));
        // Erster Start stempelt nur und zeigt nichts — also eine AELTERE gesehene Version stellen, dann kommt der Dialog.
        if (dlg) { try { localStorage.setItem('gs_seen_version', 'v0.0'); dlg[1](); } catch (e) { quellen.push('Dialog wirft: ' + e.message); } }
        const el = Array.from(document.querySelectorAll('b')).find(b => b.textContent === 'Fettes Label:');
        const dialogOk = !!(el && el.parentNode && /Fettes Label:\s*und der Text dahinter/.test(el.parentNode.textContent));
        // 2) Ueber-Liste
        const ueber = fns.find(([, f]) => /rel-tech-/.test(String(f)) && /gsAutoUserItems/.test(String(f)));
        let listeOk = null;
        if (ueber) { try { ueber[1](); const b2 = Array.from(document.querySelectorAll('li b')).find(b => b.textContent === 'Fettes Label:'); listeOk = !!(b2 && /und der Text dahinter/.test(b2.parentNode.textContent)); } catch (e) { quellen.push('Liste wirft: ' + e.message); } }
        if (!dlg) return { ok: false, warum: 'Dialog-Renderer nicht gefunden' };
        if (!dialogOk) return { ok: false, warum: 'Dialog: Label nicht fett oder Text fehlt (' + (el ? el.parentNode.textContent.slice(0, 60) : 'kein <b>') + ') ' + quellen.join(' ') };
        if (listeOk === false) return { ok: false, warum: 'Ueber-Liste ohne fettes Label ' + quellen.join(' ') };
        return { ok: true, info: 'Dialog: <b>Fettes Label:</b> und der Text dahinter · Ueber-Liste: ' + (listeOk === null ? 'nicht gefunden' : 'ebenso') };
      } finally { window.GS_RELEASES = echt; try { document.querySelectorAll('#gs-whats-new-modal').forEach(e => e.remove()); localStorage.removeItem('gs_seen_version'); } catch (_) {} }
    }),
  },
  {
    // v33.00 — die Haelfte, die E4 fehlte. E4 ersetzt GS_RELEASES durch eine
    // EIGENE, korrekt geformte Attrappe und war deshalb gruen, waehrend die
    // ECHTEN Eintraege seit v32.86 kaputt waren: `user_items` als reine
    // Zeichenketten, und der Renderer liest `it.bold` — an einem String ist das
    // `String.prototype.bold`, eine Funktion und damit wahr. Auf dem Telefon
    // stand dreimal „function bold() { [native code] }".
    // Ein Fall, der nur eine Attrappe rendert, prueft die Vorlage, nicht die Ware.
    // v33.01 — der Fall las `gsAllReleases()` und sah damit nur die INLINE
    // vorhandenen Eintraege: das Archiv wird erst beim Oeffnen des Changelogs
    // nachgeladen, und im Pruefstand laedt es nie. Nach dem Umzug von 88
    // Eintraegen ins Archiv (v33.01) waeren das 13 statt 100 gewesen — die
    // Abdeckung waere still geschrumpft, ohne dass etwas rot wird. Das Archiv
    // wird deshalb von der PLATTE geholt und in die Seite gelegt; geprueft
    // werden ALLE Eintraege, nicht die ersten zwanzig.
    name: 'E4b · Die ECHTEN Release-Notizen rendern Text — kein [native code], keine leere Zeile (inline UND Archiv)',
    lauf: async () => {
      const archivQuelle = fs.readFileSync(path.resolve(__dirname, '..', 'data', 'releases.v1.js'), 'utf8');
      const r = await __seite.evaluate((quelle) => {
      const vorher = window.GS_RELEASES_ARCHIVE;
      let ausArchiv = 0;
      try { (0, eval)(quelle); ausArchiv = (window.GS_RELEASES_ARCHIVE || []).length; } catch (e) { return { ok: false, warum: 'Archiv nicht auswertbar: ' + e.message.split('\n')[0] }; }
      try {
      const alle = (typeof gsAllReleases === 'function') ? gsAllReleases() : (window.GS_RELEASES || []);
      if (!alle.length) return { ok: false, warum: 'keine Release-Eintraege — der Fall misst nichts' };
      if (!ausArchiv) return { ok: false, warum: 'das Archiv kam leer an — der Fall wuerde nur die Inline-Liste messen' };
      const pruefe = alle;
      const kaputt = [], leer = [], falschesEmoji = [];
      pruefe.forEach(rel => {
        const items = (typeof gsAutoUserItems === 'function') ? gsAutoUserItems(rel) : (rel.user_items || []);
        items.forEach((it, i) => {
          // Genau messen: der DEFEKT ist ein `bold`, das keine Zeichenkette ist
          // (dann greift der Renderer `String.prototype.bold` ab). Den Text nach
          // „[native code]" zu durchsuchen war zu grob — die Release-Notiz zu
          // v33.00 ZITIERT den Fehlertext und wurde prompt selbst gemeldet.
          const boldRoh = it && it.bold;
          const b = (typeof boldRoh === 'string') ? boldRoh : (boldRoh == null ? '' : '[' + typeof boldRoh + ']');
          const tx = (it && typeof it.text === 'string') ? it.text : '';
          if (boldRoh != null && typeof boldRoh !== 'string') kaputt.push(rel.v + '#' + (i + 1) + ' (bold ist ' + typeof boldRoh + ')');
          else if (!(b + tx).trim()) leer.push(rel.v + '#' + (i + 1));
          // v33.29: `\U0001f4da` ist KEIN JavaScript-Escape (JS kennt nur
          // \uXXXX und \u{...}) — die Zeichenkette wird zu „U0001f4da", und
          // genau das stand seit v33.27 in elf Eintraegen auf dem Bildschirm.
          // Der Fall rendert die echten Eintraege und hat es trotzdem nicht
          // gesehen, weil er nur `bold` und `text` ansah. Ein Emoji ist ein
          // Zeichen, kein Wort.
          const em = it && it.emoji;
          // Beide Formen: '\U0001f4da' wird in JS zu „U0001f4da" (JS kennt
          // kein \U), '\\U0001f4da' zu „\U0001f4da". Auf dem Bildschirm
          // steht in beiden Faellen ein Escape statt eines Bildes.
          if (typeof em === 'string' && /^\\?[Uu]\+?[0-9A-Fa-f]{4,8}/.test(em)) falschesEmoji.push(rel.v + '#' + (i + 1) + ' („' + em.slice(0, 14) + '")');
        });
      });
      if (kaputt.length) return { ok: false, warum: kaputt.length + ' Eintrag/Eintraege rendern [native code]: ' + kaputt.slice(0, 6).join(' ') };
      if (falschesEmoji.length) return { ok: false, warum: falschesEmoji.length + ' Eintrag/Eintraege zeigen einen Escape statt eines Emojis: ' + falschesEmoji.slice(0, 6).join(' ') };
      if (leer.length) return { ok: false, warum: leer.length + ' Eintrag/Eintraege ohne sichtbaren Text: ' + leer.slice(0, 6).join(' ') };
      const n = pruefe.reduce((a, r) => a + ((typeof gsAutoUserItems === 'function') ? gsAutoUserItems(r) : (r.user_items || [])).length, 0);
      return { ok: true, info: pruefe.length + ' echte Releases (' + (pruefe.length - ausArchiv) + ' inline + ' + ausArchiv + ' aus dem Archiv) · ' + n + ' Zeilen, alle mit Text' };
      } finally {
        // Die naechsten Faelle sollen denselben Zustand vorfinden wie ohne E4b.
        if (vorher === undefined) { try { delete window.GS_RELEASES_ARCHIVE; } catch (_) { window.GS_RELEASES_ARCHIVE = undefined; } }
        else window.GS_RELEASES_ARCHIVE = vorher;
      }
      }, archivQuelle);
      return r;
    },
  },
  {
    name: 'E2 · Lina: Sprache der App im Kontext (de/fr/it/en/es), keine Tabs, die es nicht gibt, die fuenf echten benannt',
    lauf: async () => __seite.evaluate(() => {
      const echt = gsI18n.getLang;
      try {
        const erw = { de: 'Deutsch', fr: 'Französisch', it: 'Italienisch', en: 'Englisch', es: 'Spanisch' };
        const falsch = [];
        Object.keys(erw).forEach(l => { gsI18n.getLang = () => l; const c = gsLinaContext(); if (c.indexOf('SPRACHE: Antworte auf ' + erw[l] + '.') < 0) falsch.push(l + ' → ' + (c.match(/SPRACHE: [^\n]*/) || ['fehlt'])[0]); });
        if (falsch.length) return { ok: false, warum: falsch.join(' · ') };
        const p = LINA_SYSTEM;
        // v33.33: „Unter-Tab „Scans"" stand seit v30.62 im Prompt — der Pflanzen-Tab
        // hat genau zwei Unter-Tabs (Wohnung, Garten). Eine feste Phantom-Liste
        // faengt nur, was sie kennt; deshalb ZUSAETZLICH die Gegenrichtung: jeder
        // im Prompt genannte Unter-Tab muss als gsFavsSwitchSub-Wert existieren.
        const phantom = ['Tab „Garten"', 'Tab „Saison"', 'Tab „Suche"', 'Tab „Karte"', 'Tab „Marktplatz"', 'Tab „Einstellungen"', 'Unter-Tab', 'Tab „Scans"', 'antwortest auf Deutsch'].filter(t => p.indexOf(t) >= 0);
        if (phantom.length) return { ok: false, warum: 'noch im Prompt: ' + phantom.join(', ') };
        if (!/Scan-Verlauf[^\n]*„Mehr"/.test(p) && !/Scan-Historie[^\n]*„Mehr"/.test(p)) return { ok: false, warum: 'der Weg zum Scan-Verlauf nennt „Mehr" nicht (dort liegt er: #screen-more)' };
        const echte = ['Scanner', 'Pflanzen', 'Home', 'Community', 'Mehr'].filter(t => p.indexOf(t) < 0);
        if (echte.length) return { ok: false, warum: 'Tab-Leiste nicht genannt: ' + echte.join(', ') };
        if (!/„Mehr" → „Garten"/.test(p)) return { ok: false, warum: 'Weg zum Garten fehlt' };
        return { ok: true, info: '5 Sprachen im Kontext · 0 Phantom-Tabs · Leiste Scanner/Pflanzen/Home/Community/Mehr genannt · „Mehr" → „Garten"' };
      } finally { gsI18n.getLang = echt; }
    }),
  },
  {
    name: 'E5 · kein Entwickler-Jargon auf Nutzerseiten (Quelltext ohne Kommentare): Cowork pg_cron, Super-Agent aktiv, 24h-Lock, Supabase nicht verfuegbar, anfaellig fuer, gequeued',
    lauf: async () => {
      const idx = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').split('\n');
      const off = fs.readFileSync(path.join(__dirname, '..', 'offline.html'), 'utf8').split('\n');
      const muster = [/Cowork pg_cron/, /Super-Agent (aktiv|mit)/, /24h-Lock/, /Supabase nicht verf[uü]gbar/, /anfaellig fuer/, /gequeued/];
      const treffer = [];
      // Kommentare zaehlen nicht (auch nicht am Zeilenende), und die Release-Notizen
      // (GS_RELEASES) sind Geschichte — dort steht der Jargon als Zitat dessen, was raus ist.
      const relStart = idx.findIndex(z => /^window\.GS_RELEASES = \[/.test(z));
      const relEnde = relStart >= 0 ? idx.findIndex((z, i) => i > relStart && /^\];/.test(z)) : -1;
      const ohneKommentar = (z) => z.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/, '').replace(/([^:'"])\/\/.*$/, '$1');
      const pruefe = (zeilen, datei) => zeilen.forEach((z, i) => {
        if (datei === 'index.html' && relStart >= 0 && i >= relStart && i <= relEnde) return;
        const t = ohneKommentar(z).trim(); if (!t || /^\*|^<!--/.test(t)) return;
        muster.forEach(m => { if (m.test(t)) treffer.push(datei + ':' + (i + 1) + ' ' + m.source); }); });
      pruefe(idx, 'index.html'); pruefe(off, 'offline.html');
      if (treffer.length) return { ok: false, warum: treffer.slice(0, 6).join(' · ') };
      return { ok: true, info: '6 Muster, 0 Treffer ausserhalb von Kommentaren' };
    },
  },
  {
    name: 'E6 · Rechtstexte sagen, was stimmt: Stand und Version aus der Release-Liste, Artenzahl aus der Artenliste, du statt Sie, Fotos gehen an Anthropic und liegen im Konto, keine Messung ohne Zustimmung, und das Impressum sagt, was noch fehlt',
    lauf: async () => __seite.evaluate(async () => {
      const f = [];
      try { openLegalModal('agb'); } catch (e) { return { ok: false, warum: 'openLegalModal wirft: ' + e.message }; }
      const lies = (tab) => { showLegalTab(tab); const el = document.getElementById('legal-content'); return el ? el.textContent : ''; };
      const agb = lies('agb'), ds = lies('datenschutz'), haft = lies('haftung'), imp = lies('impressum');
      const alle = agb + ds + haft + imp;
      const datum = (window.GS_RELEASES && GS_RELEASES[0] && GS_RELEASES[0].date) || '';
      if (/März 2026/.test(alle)) f.push('„März 2026" steht noch fest im Text');
      if (!datum || (agb.indexOf('Stand ' + datum) < 0) || (ds.indexOf('Stand ' + datum) < 0)) f.push('Stand nicht aus der Release-Liste (' + datum + ')');
      if (imp.indexOf(GS_VERSION) < 0 || imp.indexOf(datum) < 0) f.push('Impressum ohne Version/Datum');
      // v33.04: neben der Zahl steht „Schweizer Arten" — also die ARTEN-Zahl
      // (gsArtenZahlen), nicht DB.length; das sind die Eintraege.
      const _az = (typeof gsArtenZahlen === 'function') ? gsArtenZahlen() : { arten: 0 };
      const arten = _az.arten ? _az.arten.toLocaleString(gsLocale()) : '?';
      if (imp.indexOf(arten + ' Schweizer Arten') < 0) f.push('Artenzahl nicht aus der Liste (' + arten + ')');
      if (/\bSie\b|\bIhre\b|\bIhnen\b/.test(haft + ds)) f.push('Rechtstexte siezen noch: ' + ((haft + ds).match(/[^.]*\b(Sie|Ihre|Ihnen)\b[^.]*/) || [''])[0].trim().slice(0, 60));
      if (/nicht dauerhaft gespeichert/.test(ds)) f.push('Fotos-Satz behauptet noch „nicht dauerhaft gespeichert"');
      if (!/Anthropic/.test(ds) || !/in deinem Konto gespeichert/.test(ds)) f.push('Fotos-Satz nennt nicht KI-Dienst und Speicherung');
      // v33.11: bis hierher verlangte die Zeile „nichts gemessen" — die Wahrheit,
      // solange es keinen Schalter gab. Jetzt gibt es ihn; der Satz muss sagen,
      // WO er ist und dass die Vorgabe aus ist — und darf nicht mehr behaupten,
      // einen Dialog gebe es nicht. Reparatur und Pruefung brauchen dieselbe
      // Regel (v32.16, v33.08 E3).
      if (!/nur mit deiner Zustimmung/.test(ds) || !/Datenschutz/.test(ds) || !/Vorgabe aus/.test(ds)) f.push('Nutzungsdaten-Satz nennt Schalter oder Vorgabe nicht');
      if (/gibt es derzeit nicht/.test(ds)) f.push('Nutzungsdaten-Satz behauptet noch, es gebe keinen Zustimmungsdialog');
      if (/E-Mail \(verschlüsselt\)/.test(ds)) f.push('„E-Mail (verschlüsselt)" steht noch da');
      if (!/Rechtsträger, Postadresse und UID-Nummer/.test(imp)) f.push('Impressum sagt nicht, was fehlt');
      try { closeModal('modal-rechtlich'); } catch (_) {}
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'Stand ' + datum + ' (' + GS_VERSION + ') · ' + arten + ' Arten · du statt Sie · Fotos: Anthropic + Konto · Messung: nur mit Zustimmung · Impressum nennt die Lücke' };
    }),
  },
  {
    name: 'E8 · Kompakt und Senioren schliessen sich aus (in beide Richtungen, Vorgabe und Haekchen ziehen mit); Menue-Emojis sind fuer den Screenreader stumm',
    lauf: async () => __seite.evaluate(async () => {
      const echtSave = window.savePrefs, echtNach = window._gsPrefNachschieben; window.savePrefs = () => {}; window._gsPrefNachschieben = () => {};
      try {
        applyCompact(true); applySenior(true);
        const a = { compact: document.body.classList.contains('compact'), senior: document.body.classList.contains('senior'), pc: !!userPrefs.compact, ps: !!userPrefs.senior, tc: document.getElementById('toggle-compact').checked, ts: document.getElementById('toggle-senior').checked };
        applyCompact(true);
        const b = { compact: document.body.classList.contains('compact'), senior: document.body.classList.contains('senior'), pc: !!userPrefs.compact, ps: !!userPrefs.senior };
        applyCompact(false); applySenior(false);
        if (a.compact || !a.senior || a.pc || !a.ps || a.tc || !a.ts) return { ok: false, warum: 'Senioren an → Kompakt bleibt: ' + JSON.stringify(a) };
        if (!b.compact || b.senior || !b.pc || b.ps) return { ok: false, warum: 'Kompakt an → Senioren bleibt: ' + JSON.stringify(b) };
        const fn = Object.keys(window).map(k => window[k]).find(f => typeof f === 'function' && /scored = MENU_ITEMS\.map/.test(String(f)));
        let emoji = null;
        if (fn) { fn('pilz'); const spans = Array.from(document.querySelectorAll('.menu-search-result > span')); emoji = { n: spans.length, stumm: spans.filter(s => s.getAttribute('aria-hidden') === 'true').length }; }
        if (emoji && emoji.n && emoji.stumm !== emoji.n) return { ok: false, warum: 'Menue-Emojis ohne aria-hidden: ' + JSON.stringify(emoji) };
        return { ok: true, info: 'Senioren an → Kompakt aus (Klasse, Vorgabe, Haekchen) · Kompakt an → Senioren aus' + (emoji ? ' · Emojis ' + emoji.stumm + '/' + emoji.n + ' stumm' : '') };
      } finally { window.savePrefs = echtSave; window._gsPrefNachschieben = echtNach; }
    }),
  },
  {
    // v33.04 — „Art" heisst Art. Die Artenliste hat 4'337 EINTRAEGE und
    // 3'136 verschiedene Arten: jede Zeile traegt EINEN deutschen Namen, 660
    // Arten haben mehr als eine. Der Baerlauch steht viermal drin.
    //
    // Die App schrieb `DB.length` LIVE neben das Wort „Arten" — an fuenf
    // Stellen (Splash, Statistik-Kachel, Einstellungen, Ueber-Dialog,
    // Rechtstexte) — und in siebzehn festen Texten stand dazu noch die alte
    // 4342. Eine getippte Zahl hat keinen Ausloeser; dieser Fall ist er.
    //
    // Gerechnet wird hier SELBST (eigener Massstab, v32.86): der Fall ruft
    // NICHT gsArtenZahlen(), sonst waere er ein Echo der Sache, die er prueft.
    name: 'E9 · Zahl und Wort passen zusammen: wo „Arten" steht, steht die Artenzahl (3\'136) — wo die Zahl der Einträge steht (4\'337), heisst es auch so',
    lauf: async () => {
      const fs = require('fs'), path = require('path');
      const wurzel = path.resolve(__dirname, '..');
      const idx = fs.readFileSync(path.join(wurzel, 'index.html'), 'utf8');

      // _gsNormLat woertlich aus der App holen und die Liste selbst zaehlen
      const a = idx.indexOf('function _gsNormLat');
      if (a < 0) return { ok: false, warum: '_gsNormLat nicht gefunden — der Fall kann nichts rechnen' };
      const b = idx.indexOf('\n}', a);
      let normLat;
      try { normLat = eval('(' + idx.slice(a, b + 2).replace(/^function _gsNormLat/, 'function') + ')'); }
      catch (e) { return { ok: false, warum: '_gsNormLat nicht auswertbar: ' + e.message.split('\n')[0] }; }

      const sandkasten = { window: {} }; sandkasten.window.window = sandkasten.window;
      try {
        const quelle = fs.readFileSync(path.join(wurzel, 'data', 'plants.v1.js'), 'utf8');
        new Function('window', quelle)(sandkasten.window);
      } catch (e) { return { ok: false, warum: 'Artenliste nicht ladbar: ' + e.message.split('\n')[0] }; }
      const roh = sandkasten.window.DB || [];
      if (!roh.length) return { ok: false, warum: 'Artenliste leer — der Fall misst nichts' };

      // dieselbe Entdopplung wie deduplicateDB: doppelte id, dann doppelte name+lat
      const gid = new Set(), gnl = new Set(), liste = [];
      for (const s of roh) {
        if (!s || !s.name) continue;
        if (s.id != null) { if (gid.has(s.id)) continue; gid.add(s.id); }
        const nl = String(s.name).toLowerCase().trim() + '|' + String(s.lat || '').toLowerCase().trim();
        if (gnl.has(nl)) continue;
        gnl.add(nl); liste.push(s);
      }
      const artenSet = new Set();
      for (const s of liste) { const k = s.lat ? normLat(s.lat) : ''; if (k) artenSet.add(k); }
      const EINTRAEGE = liste.length, ARTEN = artenSet.size;
      if (!ARTEN || ARTEN >= EINTRAEGE) return { ok: false, warum: 'Zaehlung unplausibel: ' + ARTEN + ' Arten / ' + EINTRAEGE + ' Eintraege' };

      // ── 1 · feste Texte in den ausgelieferten Dateien ────────────────────
      // Der GS_RELEASES-Block bleibt aussen vor: dort stehen historische
      // Messungen, und die werden nicht nachtraeglich umgeschrieben.
      const relA = idx.indexOf('window.GS_RELEASES = ['), relB = relA < 0 ? -1 : idx.indexOf('\n];', relA);
      const dateien = [
        ['index.html', (relA >= 0 && relB > relA) ? idx.slice(0, relA) + idx.slice(relB) : idx],
        ['install.html', fs.readFileSync(path.join(wurzel, 'install.html'), 'utf8')],
        ['manifest.json', fs.readFileSync(path.join(wurzel, 'manifest.json'), 'utf8')],
      ];
      // Zwei Fallen, beide beim ersten Lauf zugeschlagen:
      // (1) Im QUELLTEXT stehen Escapes, keine Zeichen — `3\u2019136` und
      //     `3\'100`. Wer daraus die Ziffern zieht, liest 2019136 bzw. 100.
      // (2) „100 Arten-Details angesehen" ist eine AUSZEICHNUNG, keine Aussage
      //     ueber die Groesse der Liste. Solche Stellen bleiben aussen vor;
      //     erkannt am Bindestrich oder an einem Verb dahinter.
      // (3) Und die BEUGUNG: `Eintraege\\b` traf „Eintraegen" NICHT — die
      //     Dativform stand in der Seitenbeschreibung und wurde nie geprueft.
      //     Gefunden hat es die Gegenprobe, nicht der Lauf.
      const entEscapen = (t) => t
        .replace(/\\u2019/g, '’').replace(/\\u00a0/gi, ' ')
        .replace(/\\'/g, "'").replace(/\\"/g, '"');
      const muster = /(über|ueber)?\s*(\d[\d'’.]{2,})\s*(?:<\/span>\s*)?(?:Schweizer\s+)?(Arten|Einträgen?|Eintraegen?)\b\s*(-|angesehen|gescannt|gesammelt|bestimmt|entdeckt)?/g;
      const falsch = [];
      for (const [name, roher] of dateien) {
        const text = entEscapen(roher.split('\n').filter(z => !/^\s*(\/\/|\*|\/\*|<!--)/.test(z)).join('\n'));
        let m;
        muster.lastIndex = 0;
        while ((m = muster.exec(text)) !== null) {
          if (m[4]) continue;                     // Auszeichnung/Kompositum, keine Listen-Aussage
          const gerundet = !!m[1];
          const zahl = parseInt(String(m[2]).replace(/[^\d]/g, ''), 10);
          const wort = /Arten/.test(m[3]) ? 'Arten' : 'Einträge';
          const soll = wort === 'Arten' ? ARTEN : EINTRAEGE;
          if (gerundet) {
            // „über N" darf runden — aber nur nach UNTEN und nicht beliebig weit
            if (!(zahl <= soll && zahl >= soll * 0.9)) falsch.push(name + ': „über ' + m[2] + ' ' + wort + '" (echt ' + soll + ')');
          } else if (zahl !== soll) {
            falsch.push(name + ': „' + m[2] + ' ' + wort + '" (echt ' + soll + ')');
          }
        }
      }
      if (falsch.length) return { ok: false, warum: falsch.length + ' feste Stelle(n) mit falscher Zahl oder falschem Wort: ' + falsch.slice(0, 5).join(' · ') };

      // ── 2 · die LIVE gerechneten Anzeigen ────────────────────────────────
      const live = await __seite.evaluate(async () => {
        const holen = (id) => { const el = document.getElementById(id); return el ? el.textContent.replace(/[^\d]/g, '') : null; };
        try { if (typeof gsUpdateStats === 'function') gsUpdateStats(); } catch (_) {}
        try { if (typeof loadSettings === 'function') loadSettings(); } catch (_) {}
        // Die Startkachel zaehlt hoch (gsAnimateCounter, 1,4 s, ab dem Aufbau der Startseite) und
        // ueberschreibt dabei auch, was gsUpdateStats gerade gesetzt hat. Lief E9 allein — also
        // frueh —, las er 3'129 … 3'134 statt 3'136: eine Zwischenzahl der Animation, kein Fehler.
        // Gelesen wird, wenn die Zahl zweimal hintereinander gleich ist (hoechstens 5 s).
        for (let i = 0, vorher = null; i < 20; i++) {
          const jetzt = holen('stat-total');
          if (jetzt && jetzt === vorher) break;
          vorher = jetzt;
          await new Promise(r => setTimeout(r, 250));
        }
        return {
          splash: holen('splash-count'),
          statTotal: holen('stat-total'),
          settings: holen('settings-arten-count'),
          dbTotal: holen('settings-db-total'),
          modalAbout: holen('modal-about-arten'),
          eintraege: holen('about-eintraege-count'),
          dbLen: (window.DB && DB.length) || 0,
        };
      });
      const lebend = [];
      for (const [id, wert] of [['splash-count', live.splash], ['stat-total', live.statTotal],
                                ['settings-arten-count', live.settings], ['settings-db-total', live.dbTotal],
                                ['modal-about-arten', live.modalAbout]]) {
        if (wert == null || wert === '') continue;          // nicht gerendert — kein Befund
        if (parseInt(wert, 10) !== ARTEN) lebend.push(id + ' zeigt ' + wert + ' neben „Arten" (echt ' + ARTEN + (parseInt(wert, 10) === EINTRAEGE ? ', das sind die Einträge' : '') + ')');
      }
      if (lebend.length) return { ok: false, warum: lebend.join(' · ') };
      if (live.dbLen !== EINTRAEGE) return { ok: false, warum: 'DB.length in der Seite ist ' + live.dbLen + ', gezaehlt wurden ' + EINTRAEGE + ' — der Fall misst eine andere Liste' };

      // ── 3 · Aufschluesselung „Was in der Artendatenbank steckt" + Suchkopf ──
      // Beide standen bis v33.08 mit Eintragszahlen unter dem Wort „Arten":
      // die Total-Zeile sagte „4'337 Arten", zwei Bildschirme tiefer stand
      // „3'136 Arten" — auf DEMSELBEN Tab.
      const block = await __seite.evaluate(() => {
        const o = {};
        try { switchTab('more'); } catch (_) {}
        const box = document.getElementById('more-db-cats');
        o.text = box ? box.textContent.replace(/\s+/g, ' ').trim() : '';
        // eigene Zaehlung je Kategorie, ohne gsArtenZahlen zu fragen
        const je = {};
        for (const sp of (window.DB || [])) {
          if (!sp || !sp.cat) continue;
          const e = je[sp.cat] || (je[sp.cat] = { eintraege: 0, set: new Set() });
          e.eintraege++;
          const k = sp.lat ? _gsNormLat(sp.lat) : '';
          if (k) e.set.add(k);
        }
        o.je = Object.keys(je).map(c => [c, je[c].set.size, je[c].eintraege]);
        try { switchTab('search'); if (typeof renderList === 'function') renderList(); } catch (_) {}
        const st = document.getElementById('search-status');
        o.suchkopf = st ? st.textContent.trim() : '';
        return o;
      });
      const blockKlagen = [];
      if (!block.text) blockKlagen.push('Aufschluesselung #more-db-cats leer — der Fall misst nichts');
      else {
        // Jede Zeile muss „<Arten> Arten · <Eintraege> Einträge" tragen
        const paare = [...block.text.matchAll(/([\d'’.]+)\s*Arten\s*·\s*([\d'’.]+)\s*Einträge/g)]
          .map(m => [parseInt(m[1].replace(/[^\d]/g, ''), 10), parseInt(m[2].replace(/[^\d]/g, ''), 10)]);
        if (paare.length < 5) blockKlagen.push('nur ' + paare.length + ' Zeilen der Form „N Arten · M Einträge" — vorher stand dort die Eintragszahl unter „Arten"');
        const echt = new Set(block.je.map(([, a, e]) => a + '|' + e));
        echt.add(ARTEN + '|' + EINTRAEGE);                       // die Total-Zeile
        const fremd = paare.filter(([a, e]) => !echt.has(a + '|' + e));
        if (fremd.length) blockKlagen.push('Zeile(n) mit einer Zahl, die zu keiner Kategorie passt: ' + fremd.map(x => x.join('/')).join(' · '));
        if (!paare.some(([a, e]) => a === ARTEN && e === EINTRAEGE)) blockKlagen.push('Total-Zeile nennt nicht ' + ARTEN + ' Arten · ' + EINTRAEGE + ' Einträge');
      }
      if (/Arten/.test(block.suchkopf) && !/Einträge/.test(block.suchkopf)) {
        blockKlagen.push('Suchkopf sagt „' + block.suchkopf + '" — die Liste zeigt Einträge, jede Zeile ist einer');
      }
      if (blockKlagen.length) return { ok: false, warum: blockKlagen.join(' · ') };

      // ── 4 · Wissen-Tab: Kopf-Chip und Lexikon-Kacheln (Home 3 / Brett 4d79) ──
      // Bis zum 19.11.2026 zaehlte der Wissen-Tab mit eigenen Regeln: „4'337 Arten" (DB.length) im
      // Kopf und auf der Kachel, „Essbar" 1'130 neben 1'062 auf der Startseite und im Filter (die
      // ungeprueften Eintraege zaehlten mit), „Giftig" 598 neben 675 im Filter (die Eintraege der
      // Stufe 1 mit `toxic` fehlten). Die Zahl steht nicht als Literal im Quelltext, also sah Teil 1
      // sie nie, und Teil 2 kannte die Elemente nicht. Gemessen wird wie eine Person: das Lexikon
      // ueber seinen Knopf oeffnen, die Kachel lesen, sie ANTIPPEN und die Trefferzahl der Liste
      // lesen, die sich oeffnet — eine Zahl auf einer Kachel ist ein Versprechen ueber diese Liste.
      const wissen = await __seite.evaluate(async () => {
        const warte = (ms) => new Promise((r) => setTimeout(r, ms));
        const ziffern = (t) => { const z = String(t || '').replace(/[^\d]/g, ''); return z ? parseInt(z, 10) : null; };
        const o = { kacheln: [] };
        try { switchTab('wissen'); } catch (e) { o.fehler = 'switchTab(wissen): ' + e.message; return o; }
        await warte(300);
        const hero = document.getElementById('wissen-hero');
        o.chip = (hero ? [...hero.querySelectorAll('span')].map(s => s.textContent.trim()).find(t => /Arten/.test(t) && /\d/.test(t)) : null) || null;
        const WORT = /^(Arten|Essbar|Giftig|Heilkraft)$/i;
        const lexikon = async () => {
          try { switchTab('wissen'); } catch (_) {}
          const knopf = [...document.querySelectorAll('#wissen-nav .recipe-cat')].find(b => /Lexikon/.test(b.textContent));
          if (!knopf) return [];
          knopf.click(); await warte(300);
          const box = document.getElementById('wissen-content');
          return box ? [...box.querySelectorAll('div')].filter(d => d.children.length === 2 && WORT.test((d.lastElementChild.textContent || '').trim())) : [];
        };
        const anzahl = (await lexikon()).length;
        for (let i = 0; i < anzahl; i++) {
          const k = (await lexikon())[i];
          if (!k) break;
          const e = { wort: k.lastElementChild.textContent.trim().toLowerCase(), zahl: ziffern(k.firstElementChild.textContent) };
          k.click(); await warte(400);
          const aktiv = document.querySelector('.screen.active');
          const st = document.getElementById('search-status');
          e.bildschirm = aktiv ? aktiv.id : null;
          e.status = st ? st.textContent.trim() : '';
          o.kacheln.push(e);
        }
        try { if (typeof gsUpdateStats === 'function') gsUpdateStats(); } catch (_) {}
        o.homeEssbar = ziffern((document.getElementById('stat-edible') || {}).textContent);
        try { gsSucheMitFilter(''); } catch (_) {}            // keinen Filter fuer die naechsten Faelle stehen lassen
        return o;
      });
      const wKlagen = [];
      if (wissen.fehler) wKlagen.push(wissen.fehler);
      const chipZahl = wissen.chip ? parseInt(wissen.chip.replace(/[^\d]/g, ''), 10) : null;
      if (chipZahl == null) wKlagen.push('Kopf des Wissen-Tabs: kein Chip „N Arten" — der Fall misst dort nichts');
      else if (chipZahl !== ARTEN) wKlagen.push('Kopf des Wissen-Tabs zeigt „' + wissen.chip + '" (echt ' + ARTEN + ' Arten' + (chipZahl === EINTRAEGE ? ', das sind die Einträge' : '') + ')');
      const kachel = {};
      for (const k of wissen.kacheln) kachel[k.wort] = k;
      for (const w of ['arten', 'essbar', 'giftig', 'heilkraft']) {
        const k = kachel[w];
        if (!k) { wKlagen.push('Lexikon: keine Kachel „' + w + '" gefunden'); continue; }
        if (k.bildschirm !== 'screen-search') { wKlagen.push('Kachel „' + w + '" öffnet keine Liste (danach: ' + k.bildschirm + ')'); continue; }
        if (w === 'arten') {
          if (k.zahl !== ARTEN) wKlagen.push('Kachel „Arten" zeigt ' + k.zahl + ' (echt ' + ARTEN + (k.zahl === EINTRAEGE ? ', das sind die Einträge' : '') + ')');
          continue;
        }
        const m = /^([\d'’.]+)\s/.exec(k.status);           // „1062 Treffer · ✅ Essbar"
        const treffer = m ? parseInt(m[1].replace(/[^\d]/g, ''), 10) : null;
        if (treffer == null) wKlagen.push('Kachel „' + w + '": Statuszeile danach „' + k.status + '" ohne Trefferzahl');
        else if (treffer !== k.zahl) wKlagen.push('Kachel „' + w + '" sagt ' + k.zahl + ', die Liste, die sie öffnet, hat ' + treffer);
      }
      if (kachel.essbar && wissen.homeEssbar != null && kachel.essbar.zahl !== wissen.homeEssbar) {
        wKlagen.push('„Essbar": Lexikon ' + kachel.essbar.zahl + ', Startseite ' + wissen.homeEssbar);
      }
      if (wKlagen.length) return { ok: false, warum: wKlagen.join(' · ') };

      const gemessen = [live.splash, live.statTotal, live.settings, live.dbTotal, live.modalAbout].filter(x => x != null && x !== '').length;
      if (!gemessen) return { ok: false, warum: 'keine einzige Live-Anzeige gerendert — der Fall misst nichts' };
      return { ok: true, info: ARTEN + ' Arten / ' + EINTRAEGE + ' Einträge selbst gezählt · ' + gemessen + ' Live-Anzeigen stimmen · Aufschlüsselung und Suchkopf benannt · Wissen-Tab: Kopf und vier Kacheln = die Listen, die sie öffnen · feste Texte in index.html, install.html und manifest.json geprüft' };
    },
  },
  {
    name: 'E10 · „Hast du Pflanzen?" wird ueberall gleich beantwortet — auch bei jemandem, der nur ein Beet hat',
    lauf: async () => __seite.evaluate(() => {
      // Seit v32.47 tragen Garten-Pflanzungen dieselben Aufgaben wie
      // ps_myplants, und gsGetDueTasks rechnet ueber BEIDE Listen. Drei
      // Anzeigen benutzten myPlants.length als TOR — und sagten „Noch keine
      // Pflanze", waehrend die Zeile darueber die Aufgaben genau dieser
      // Pflanzen zeigte. Der Fall stellt beide Richtungen her: nur
      // Pflanzungen (dann darf kein Leerzustand kommen) und WIRKLICH nichts
      // (dann MUSS er kommen — sonst waere eine Anzeige, die immer
      // „du hast Pflanzen" sagt, ebenfalls gruen).
      // gsRenderGardenOverview faellt auf den localStorage zurueck, wenn die
      // Variable leer ist — der Zustand muss deshalb an BEIDEN Orten stehen.
      // Ohne das blieb die Gegenrichtung an den drei Seed-Pflanzen haengen und
      // meldete „Leerzustand fehlt", obwohl die Reparatur stimmte.
      const mp0 = window.myPlants, pl0 = window.plantings, gd0 = window.gardens;
      const sp0 = localStorage.getItem('ps_myplants'), sl0 = localStorage.getItem('gs_plantings'), sg0 = localStorage.getItem('gs_gardens');
      const setzen = (mp, pl, gd) => {
        window.myPlants = mp; window.plantings = pl; window.gardens = gd;
        try {
          localStorage.setItem('ps_myplants', JSON.stringify(mp));
          localStorage.setItem('gs_plantings', JSON.stringify(pl));
          localStorage.setItem('gs_gardens', JSON.stringify(gd));
        } catch (_) {}
      };
      const D = 864e5, jetzt = Date.now();
      const lesen = () => {
        try { switchTab('home'); } catch (_) {}
        try { gsRenderDayPlan(); } catch (_) {}
        try { gsUpdateHomeGreeting(); } catch (_) {}
        try { gsRenderGardenOverview(); } catch (_) {}
        // v33.07: die Startkachel gehoert zur selben Frage — sie ist mit
        // „Pflanzen" beschriftet und fuehrt per Tipp auf „Meine Pflanzen".
        // updatePlantStat setzt sie ohne Animation (gsAnimateCounter laeuft
        // 1400 ms; wer waehrenddessen misst, misst einen Zwischenstand).
        try { if (typeof updatePlantStat === 'function') updatePlantStat(); } catch (_) {}
        const t = (id) => { const el = document.getElementById(id); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; };
        return { plan: t('home-dayplan'), titel: t('home-hero-title'), garten: t('garden-overview'),
                 kachel: t('stat-favs'),
                 faellig: (typeof gsGetDueTasks === 'function') ? gsGetDueTasks().length : -1 };
      };
      try {
        // Richtung 1 — nur ein Beet, keine eigene Pflanze
        setzen([], [
          { id:'nx1', gardenId:'nx-g', name:'Karotte', emoji:'🥕', date:new Date(jetzt-30*D).toISOString(),
            tasks:{ water:{ active:true, intervalDays:2, lastDone:new Date(jetzt-9*D).toISOString() } } },
          { id:'nx2', gardenId:'nx-g', name:'Radieschen', emoji:'🌱', date:new Date(jetzt-20*D).toISOString(),
            tasks:{ water:{ active:true, intervalDays:3, lastDone:new Date(jetzt-3*D).toISOString() } } }
        ], [{ id: 'nx-g', name: 'Hochbeet', kind: 'hochbeet', type: 'hochbeet', size_m2: 6 }]);
        const beet = lesen();
        if (beet.faellig < 1) return { ok: false, warum: 'Fall nicht hergestellt: gsGetDueTasks liefert ' + beet.faellig + ' — ohne faellige Aufgabe misst der Rest nichts' };
        const klagen = [];
        if (/Noch keine Pflanze/.test(beet.plan)) klagen.push('Tagesplan sagt „Noch keine Pflanze", waehrend ' + beet.faellig + ' Aufgabe(n) dieser Pflanzen anstehen');
        if (!/Dein Garten/.test(beet.titel)) klagen.push('Ueberschrift: „' + beet.titel + '" statt „Dein Garten"');
        if (/Erste Pflanze anlegen/.test(beet.garten)) klagen.push('Garten-Uebersicht sagt „Erste Pflanze anlegen" — im Beet stehen zwei Pflanzungen');
        if (beet.kachel !== '2') klagen.push('Startkachel „Pflanzen" zeigt „' + beet.kachel + '" statt 2 — sie fuehrt auf „Meine Pflanzen", wo 2 stehen');
        if (klagen.length) return { ok: false, warum: klagen.join(' · ') };

        // Richtung 1b — dasselbe Beet, aber NICHTS faellig. Das Tor der
        // Garten-Uebersicht sitzt hinter „keine Schritte"; solange Aufgaben
        // anstehen, ist es unerreichbar — Richtung 1 allein wuerde eine
        // Ruecknahme genau dort nicht bemerken.
        setzen([], pl0 === undefined ? [] : [
          { id:'nx3', gardenId:'nx-g', name:'Karotte', emoji:'🥕', date:new Date(jetzt-30*D).toISOString(),
            tasks:{ water:{ active:true, intervalDays:60, lastDone:new Date(jetzt).toISOString() } } }
        ], [{ id: 'nx-g', name: 'Hochbeet', kind: 'hochbeet', type: 'hochbeet', size_m2: 6 }]);
        const ruhe = lesen();
        if (ruhe.faellig !== 0) return { ok: false, warum: 'Fall 1b nicht hergestellt: ' + ruhe.faellig + ' Aufgaben faellig, erwartet 0' };
        const klagen2 = [];
        if (/Erste Pflanze anlegen/.test(ruhe.garten)) klagen2.push('Garten-Uebersicht sagt „Erste Pflanze anlegen", obwohl eine Pflanzung im Beet steht');
        if (/Noch keine Pflanze/.test(ruhe.plan)) klagen2.push('Tagesplan sagt „Noch keine Pflanze" statt „Alles versorgt"');
        if (klagen2.length) return { ok: false, warum: 'ohne faellige Aufgabe: ' + klagen2.join(' · ') };

        // Richtung 2 — wirklich nichts: der Leerzustand MUSS kommen
        setzen([], [], []);
        const leer = lesen();
        const fehlt = [];
        if (!/Noch keine Pflanze/.test(leer.plan)) fehlt.push('Tagesplan zeigt den Leerzustand nicht mehr: „' + leer.plan.slice(0, 70) + '"');
        if (/Dein Garten/.test(leer.titel)) fehlt.push('Ueberschrift sagt „Dein Garten" ohne eine einzige Pflanze');
        if (!/Erste Pflanze anlegen/.test(leer.garten)) fehlt.push('Garten-Uebersicht zeigt den Leerzustand nicht mehr');
        if (leer.kachel !== '0') fehlt.push('Startkachel zeigt „' + leer.kachel + '" ohne eine einzige Pflanze');
        if (fehlt.length) return { ok: false, warum: 'Gegenrichtung: ' + fehlt.join(' · ') };

        const n = (typeof gsPflanzenZahl === 'function') ? 'gsPflanzenZahl vorhanden' : 'KEINE gsPflanzenZahl — jede Stelle zaehlt selbst';
        if (typeof gsPflanzenZahl !== 'function') return { ok: false, warum: n };
        return { ok: true, info: 'nur Beet: ' + beet.faellig + ' Aufgaben, Kachel ' + beet.kachel + ', Titel „' + beet.titel + '" · Beet ohne faellige Aufgabe: kein „Erste Pflanze anlegen" · wirklich leer: alle drei Leerzustaende da' };
      } finally {
        window.myPlants = mp0; window.plantings = pl0; window.gardens = gd0;
        try {
          if (sp0 == null) localStorage.removeItem('ps_myplants'); else localStorage.setItem('ps_myplants', sp0);
          if (sl0 == null) localStorage.removeItem('gs_plantings'); else localStorage.setItem('gs_plantings', sl0);
          if (sg0 == null) localStorage.removeItem('gs_gardens'); else localStorage.setItem('gs_gardens', sg0);
        } catch (_) {}
        try { gsRenderDayPlan(); gsUpdateHomeGreeting(); } catch (_) {}
      }
    }),
  },
  {
    // v33.72. „erinnere mich …" beantwortete der Sprachmodus mit „Ich habe deinen
    // Wunsch gespeichert … Schau im Tagebuch oder Mein-Garten-Tab nach für die
    // Erinnerung." Gespeichert wurde NICHTS: der einzige Schreiber war
    // `gsBrain.observe`, und gsBrain gibt es seit v28.75 nicht mehr.
    // versprechen_check sieht so etwas nicht — er sucht eine Meldung neben
    // einem sbFetch, und hier gab es gar keinen Schreibvorgang.
    name: 'E17 · Der Sprachmodus verspricht nichts, was er nicht tut: wer „Ich habe … gespeichert" sagt, hat danach etwas gespeichert',
    lauf: async () => __seite.evaluate(async () => {
      if (typeof gsVoiceProcess !== 'function') return { ok: false, warum: 'gsVoiceProcess fehlt' };
      const bild = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return JSON.stringify(o); };
      const echtAI = window.callAI; let kiRufe = 0;
      window.callAI = async function () { kiRufe++; return 'KI-Antwort'; };
      try {
        const saetze = ['Erinnere mich morgen ans Giessen', 'erinner mich bitte am Samstag an die Tomaten', 'Kannst du mich an den Rückschnitt erinnern?'];
        const klagen = []; const antworten = [];
        for (const satz of saetze) {
          const vor = bild();
          const a = String(await gsVoiceProcess(satz) || '');
          const nach = bild();
          antworten.push(a);
          const verspricht = /\b(?:habe|hab)\b[^.!?]*\b(?:gespeichert|eingetragen|notiert|angelegt|vorgemerkt|gemerkt)\b/i.test(a);
          if (verspricht && vor === nach) klagen.push('„' + satz + '" → „' + a.slice(0, 70) + '…" — und im Speicher hat sich NICHTS geändert');
          if (!a.trim()) klagen.push('„' + satz + '" → keine Antwort');
        }
        if (klagen.length) return { ok: false, warum: klagen[0] + (klagen.length > 1 ? ' (+' + (klagen.length - 1) + ' weitere)' : '') };
        // Gegenrichtung: die Antwort muss sagen, WO es geht — Schweigen waere auch „kein Versprechen".
        if (!/Lina/.test(antworten[0])) return { ok: false, warum: 'die Antwort nennt keinen Weg, auf dem es geht: „' + antworten[0].slice(0, 90) + '"' };
        if (kiRufe) return { ok: false, warum: 'für „erinnere mich" wurde die KI gerufen (' + kiRufe + '×) — das kostet Kontingent für eine Antwort, die feststeht' };
        return { ok: true, info: saetze.length + ' Sätze · keine Zusage ohne Speichern · die Antwort nennt Lina · 0 KI-Aufrufe' };
      } finally { window.callAI = echtAI; }
    }),
  },
  {
    // v33.72. Die Kalibrierung des Lichtmessers las `gsUserPosition` — einen
    // Namen, den es nie gab. Mit gespeichertem Standort stand dort „Aktiviere
    // GPS für astronomische Referenz-Kalibrierung"; die Referenz selbst ist
    // kein einziges Mal erschienen.
    name: 'E18 · Die Lichtmesser-Kalibrierung sagt, was stimmt: mit Standort steht die astronomische Referenz da, ohne Standort heisst es „ohne Standort" — nie „Aktiviere GPS", wenn es an ist',
    lauf: async () => __seite.evaluate(async () => {
      if (typeof gsLuxCalibrate !== 'function' || typeof gsSunLuxEstimate !== 'function') return { ok: false, warum: 'gsLuxCalibrate/gsSunLuxEstimate fehlt' };
      const val = document.getElementById('lux-value'), box = document.getElementById('lux-calib-sun');
      if (!val || !box) return { ok: false, warum: '#lux-value oder #lux-calib-sun fehlt' };
      const ort0 = localStorage.getItem('gs_user_location'), val0 = val.textContent, echtSonne = window.gsSunLuxEstimate;
      // Der Sonnenstand haengt an der Uhr; nachts gibt es zu Recht keine Referenz.
      // Gestellt wird der Zeitpunkt der RECHNUNG (21. Juni, 12:30 Ortszeit) — nicht die Uhr der Seite.
      window.gsSunLuxEstimate = function (lat, lng) { return echtSonne(lat, lng, new Date('2026-06-21T10:30:00Z')); };
      const zu = () => { try { closeModal('modal-lux-calib'); } catch (_) {} const m = document.getElementById('modal-lux-calib'); if (m) { m.classList.remove('open', 'active'); } };
      try {
        val.textContent = '1200';
        localStorage.setItem('gs_user_location', JSON.stringify({ lat: 47.3769, lng: 8.5417, lon: 8.5417, name: 'Zürich' }));
        gsLuxCalibrate();
        const mit = box.textContent.replace(/\s+/g, ' ').trim(), mitSichtbar = box.style.display !== 'none';
        zu();
        localStorage.removeItem('gs_user_location');
        gsLuxCalibrate();
        const ohne = box.textContent.replace(/\s+/g, ' ').trim();
        zu();
        const klagen = [];
        // Die Referenz erkennt man an ihrer ZAHL — das Wort „astronomische Referenz" steht auch im Hinweis ohne Standort.
        const hatReferenz = (t) => /Lux/.test(t) && /Sonnenhöhe/.test(t);
        if (!mitSichtbar || !hatReferenz(mit)) klagen.push('mit Standort steht keine Referenz da: „' + mit.slice(0, 80) + '"');
        const lux = parseInt((mit.match(/([\d'’.,\s]+)\s*Lux/) || ['', ''])[1].replace(/[^\d]/g, ''), 10);
        if (hatReferenz(mit) && !(lux >= 30000 && lux <= 120000)) klagen.push('Referenz für Zürich am 21. Juni mittags: ' + lux + ' Lux (erwartet 30\'000–120\'000)');
        if (/Aktiviere GPS/i.test(mit)) klagen.push('mit gespeichertem Standort steht „Aktiviere GPS" da');
        if (hatReferenz(ohne)) klagen.push('OHNE Standort steht eine Referenz da — woher?');
        if (!/Standort/i.test(ohne)) klagen.push('ohne Standort fehlt der Satz, der das sagt: „' + ohne.slice(0, 80) + '"');
        if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
        return { ok: true, info: 'mit Standort: Referenz ' + lux.toLocaleString('de-CH') + ' Lux (Zürich, 21. Juni mittags) · ohne Standort: „' + ohne.slice(0, 44) + '…"' };
      } finally {
        window.gsSunLuxEstimate = echtSonne; val.textContent = val0;
        if (ort0 == null) localStorage.removeItem('gs_user_location'); else localStorage.setItem('gs_user_location', ort0);
        zu();
      }
    }),
  },
  {
    name: 'E12 · Saatgut-Inventar: der Knopf zum Erfassen spricht Deutsch („+ Hinzufügen"), sein Text geht durch die Sprachschicht, er steht unter den Feldern statt daneben — und im Fenster steht kein englisches „Add"',
    lauf: async () => __seite.evaluate(async () => {
      // GARTEN, 11.11.2026: der Knopf hiess „+ Add" — der einzige englische in einer deutschen
      // Oberflaeche, fest verdrahtet (keine Sprache bekam je eine Uebersetzung). Zwei Richtungen:
      // Deutsch steht da, UND ein Sprachpaket kommt an (ein fest verdrahtetes „+ Hinzufügen"
      // waere sonst ebenfalls gruen). Und der Platz: mit dem deutschen Wort in der alten
      // Dreier-Zeile blieben dem Datumsfeld bei 360 px Breite 64 px.
      const alt = localStorage.getItem('gs_seed_inventory');
      const tAlt = window.gsI18n && gsI18n.t;
      const knopfVon = () => document.querySelector('#gs-nl-body button[onclick="gsSeedAdd()"]');
      try {
        localStorage.setItem('gs_seed_inventory', JSON.stringify([{ name: 'Tomate Ochsenherz', qty: '20 Stk', expires: null, ts: 1 }]));
        gsOpenSeedInventory();
        await new Promise(r => setTimeout(r, 450));
        const body = document.getElementById('gs-nl-body'), knopf = knopfVon();
        if (!body || !knopf) return { ok: false, warum: 'das Saatgut-Fenster zeigt keinen Knopf mit gsSeedAdd()' };
        const klagen = [], de = (knopf.textContent || '').trim();
        if (de !== '+ Hinzufügen') klagen.push('der Knopf sagt „' + de + '" statt „+ Hinzufügen"');
        // je Bedienelement gelesen — im Fliesstext des Fensters klebt der Knopftext ohne Abstand an der Liste
        const eng = Array.from(body.querySelectorAll('button, input')).map(x => ((x.textContent || '') + ' ' + (x.getAttribute('placeholder') || '')).trim()).filter(t => /\bAdd\b/.test(t));
        if (eng.length) klagen.push('im Fenster steht das englische „Add": „' + eng.join('", „') + '"');
        // Platz: der Knopf steht UNTER den zwei Feldern, und die teilen sich die Zeile
        const k = knopf.getBoundingClientRect(), q = document.getElementById('gs-s-qty').getBoundingClientRect(), d = document.getElementById('gs-s-exp').getBoundingClientRect();
        if (!(k.width > 0 && d.width > 0)) klagen.push('Knopf oder Datumsfeld nicht sichtbar (' + Math.round(k.width) + ' / ' + Math.round(d.width) + ' px) — der Fall misst nichts');
        if (k.top < d.bottom - 1) klagen.push('der Knopf steht NEBEN den Feldern (Knopf ' + Math.round(k.width) + ' px, Datumsfeld ' + Math.round(d.width) + ' px) — ein längeres Wort drückt das Datum zusammen');
        // die Sprachschicht: mit Paket die Uebersetzung
        let fr = '';
        if (typeof tAlt !== 'function') klagen.push('gsI18n.t ist nicht erreichbar');
        else {
          gsI18n.t = function (key, fb) { return key === 'seed_add_btn' ? 'PRUEFSTAND-FR' : tAlt.apply(gsI18n, arguments); };
          gsOpenSeedInventory();
          fr = ((knopfVon() || {}).textContent || '').trim();
          if (fr !== 'PRUEFSTAND-FR') klagen.push('mit Sprachpaket zeigt der Knopf „' + fr + '" — sein Text geht nicht durch die Sprachschicht (Schlüssel seed_add_btn)');
        }
        if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
        return { ok: true, info: 'deutsch „' + de + '" · mit Sprachpaket „' + fr + '" · Knopf ' + Math.round(k.width) + ' px unter den Feldern (Menge ' + Math.round(q.width) + ' px · Datum ' + Math.round(d.width) + ' px) · kein „Add" im Fenster' };
      } finally {
        if (typeof tAlt === 'function') gsI18n.t = tAlt;
        if (alt == null) localStorage.removeItem('gs_seed_inventory'); else localStorage.setItem('gs_seed_inventory', alt);
        try { closeModal('gs-nl-modal'); } catch (_) {}
      }
    }),
  },
  {
    // v33.72. „Zu meinen Pflanzen" las `EMOJI_BY_CAT` — eine Tabelle, die es nie
    // gab. Jede aus einem Scan uebernommene Pflanze ohne eigenes Symbol bekam
    // 🌿, auch ein Pilz. Die Scan-Karte daneben zeigte laengst 🍄 (eigene Tabelle).
    name: 'E19 · Eine aus dem Scan übernommene Pflanze trägt das Symbol ihrer Kategorie — dasselbe wie die Scan-Karte; ein eigenes Symbol bleibt, eine unbekannte Kategorie ergibt 🌿',
    lauf: async () => __seite.evaluate(async () => {
      if (typeof gsAddScanToMyPlants !== 'function') return { ok: false, warum: 'gsAddScanToMyPlants fehlt' };
      const mp0 = JSON.stringify(myPlants), roh0 = localStorage.getItem('ps_myplants');
      const r0 = (typeof _lastScanResult !== 'undefined') ? _lastScanResult : null;
      const t0 = (typeof _lastScanThumb !== 'undefined') ? _lastScanThumb : null;
      const echtTab = window.switchTab; window.switchTab = function () {};
      // Die Uebernahme fragt zuerst „Wohnung oder Garten?" und WARTET auf einen
      // Tipp — ohne diese Antwort haengt der Fall (so geschehen beim ersten Lauf).
      const echtOrt = window.gsPickScanLocation; window.gsPickScanLocation = async function () { return 'indoor'; };
      const faelle = [
        [{ name: 'Fliegenpilz Prüfstand', latin: 'Amanita muscaria pruefstand', category: 'pilz', confidence: 91 }, '🍄'],
        [{ name: 'Rotbuche Prüfstand', latin: 'Fagus sylvatica pruefstand', category: 'Baum', confidence: 88 }, '🌳'],
        [{ name: 'Eigene Prüfstand', latin: 'Rosa pruefstand', category: 'wildpflanze', emoji: '🌺', confidence: 80 }, '🌺'],
        [{ name: 'Unbekannte Prüfstand', latin: 'Ignota pruefstand', category: 'qqq', confidence: 70 }, '🌿'],
      ];
      const klagen = []; const gesehen = [];
      try {
        for (const [r, soll] of faelle) {
          _lastScanResult = r; try { _lastScanThumb = ''; } catch (_) {}
          const vorher = myPlants.length;
          await gsAddScanToMyPlants();
          const neu = myPlants.length > vorher ? myPlants[myPlants.length - 1] : null;
          if (!neu) { klagen.push('„' + r.name + '" wurde nicht übernommen — der Fall misst nichts'); continue; }
          gesehen.push(neu.emoji);
          if (neu.emoji !== soll) klagen.push(r.category + (r.emoji ? ' (eigenes ' + r.emoji + ')' : '') + ' → ' + neu.emoji + ' statt ' + soll);
        }
        await new Promise(res => setTimeout(res, 450));   // der Tab-Wechsel nach 350 ms — abgefangen, aber abwarten
        // dieselbe Tabelle wie die Scan-Karte
        if (typeof _gsScanKatEmoji !== 'function') klagen.push('_gsScanKatEmoji fehlt — Karte und Übernahme haben wieder zwei Tabellen');
        if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
        return { ok: true, info: 'pilz → 🍄 · Baum → 🌳 · eigenes Symbol bleibt · unbekannt → 🌿 (' + gesehen.join(' ') + ')' };
      } finally {
        window.switchTab = echtTab; window.gsPickScanLocation = echtOrt;
        try { myPlants = JSON.parse(mp0); } catch (_) {}
        if (roh0 == null) localStorage.removeItem('ps_myplants'); else localStorage.setItem('ps_myplants', roh0);
        try { _lastScanResult = r0; _lastScanThumb = t0; } catch (_) {}
        try { if (typeof renderMyPlants === 'function') renderMyPlants(); } catch (_) {}
      }
    }),
  },  {
    name: 'E20 · Ein Rezept zeigt seine Warnung, ein Heilmittel seine Gegenanzeigen und seine Dosierung — und die Schwierigkeit steht als Etikett da, nicht als rohes Wort',
    lauf: async () => __seite.evaluate(async () => {
      // v33.72 (Audit „Datenform"). Gemessen wird der TEXT des geoeffneten Fensters
      // gegen die Daten des Rezepts — nicht eine neue Funktion. Gegen den Stand
      // davor: die Warnung eines Rezepts fehlte (die Bedingung hiess isRemedy),
      // Gegenanzeigen und Dosierung hatte keine Anzeige, und auf den Karten stand
      // „einfach" statt „🟢 Einfach".
      const warte = (ms) => new Promise((res) => setTimeout(res, ms));
      const alle = recipesData.concat(remediesData);
      const rez = recipesData.find((r) => r.type !== 'remedies' && r.warning && /verwechs|giftig|t(ö|oe)dlich/i.test(r.warning));
      const heil = remediesData.find((r) => r.contraindications && r.dosage);
      const ohne = recipesData.find((r) => r.type !== 'remedies' && !r.warning && !r.contraindications && !r.dosage);
      if (!rez || !heil || !ohne) return { ok: false, warum: 'die Daten tragen den Fall nicht: Rezept mit Warnung ' + !!rez + ' · Heilmittel mit Gegenanzeigen und Dosierung ' + !!heil + ' · Rezept ohne Warnung ' + !!ohne };
      const kern = (t) => String(t).replace(/^[^A-Za-zÄÖÜäöü]+/, '').replace(/\s+/g, ' ').slice(0, 45);
      const lies = async (id) => {
        openRecipeDetail(id); await warte(300);
        const el = document.getElementById('recipe-detail-body');
        return { text: (el.textContent || '').replace(/\s+/g, ' '), bloecke: [...el.querySelectorAll('[style*="--bg-danger-soft"]')].length };
      };
      const f = [];
      try {
        const a = await lies(rez.id);
        if (a.text.indexOf(kern(rez.warning)) < 0) f.push('Rezept „' + rez.title + '": die Warnung „' + kern(rez.warning) + '…" steht nicht im Fenster');
        const b = await lies(heil.id);
        if (b.text.indexOf(kern(heil.contraindications)) < 0) f.push('Heilmittel „' + heil.title + '": die Gegenanzeigen „' + kern(heil.contraindications) + '…" stehen nicht im Fenster');
        if (b.text.indexOf(kern(heil.dosage)) < 0) f.push('Heilmittel „' + heil.title + '": die Dosierung „' + kern(heil.dosage) + '…" steht nicht im Fenster');
        const c = await lies(ohne.id);
        if (c.bloecke) f.push('Gegenrichtung: „' + ohne.title + '" hat keine Warnung, zeigt aber ' + c.bloecke + ' rote Kästen');
        // Schwierigkeit: jede eingebaute Angabe hat ein Etikett, und die Karte zeigt es
        const stufen = {}; alle.forEach((r) => { const d = r.diff || r.difficulty; if (d) stufen[d] = (stufen[d] || 0) + 1; });
        const mit = alle.find((r) => (r.diff || r.difficulty) === 'einfach') || alle.find((r) => r.diff || r.difficulty);
        const karte = document.createElement('div'); karte.innerHTML = buildRecipeCard(mit);
        const kt = (karte.textContent || '').replace(/\s+/g, ' ');
        const roh = Object.keys(stufen).filter((d) => new RegExp('(^|[^A-Za-zÄÖÜäöü])' + d + '([^A-Za-zäöü]|$)').test(kt));
        if (roh.length) f.push('die Karte „' + mit.title + '" zeigt die Schwierigkeit als rohes Wort „' + roh[0] + '" (in den Daten: ' + Object.keys(stufen).map((d) => d + ' ' + stufen[d]).join(', ') + ')');
        if (!/[🟢🟡🔴]/u.test(kt)) f.push('die Karte „' + mit.title + '" trägt kein Schwierigkeits-Etikett');
        if (f.length) return { ok: false, warum: f.join(' · ') };
        return { ok: true, info: '„' + rez.title + '" zeigt seine Warnung · „' + heil.title + '" Gegenanzeigen und Dosierung · „' + ohne.title + '" keinen roten Kasten · ' + Object.keys(stufen).length + ' Schwierigkeits-Werte, alle mit Etikett' };
      } finally { try { closeModal('modal-recipe-detail'); } catch (_) {} await warte(250); }
    }),
  },
  {
    name: 'E22 · Rezept und Heilmittel zeigen, was die Artenliste über ihre Pflanzen sagt — im Wortlaut der Liste, über die Zutaten der Zuordnungstabelle, ein Leser auch für die Gartenrezepte, bei 360 px',
    lauf: async () => {
      // v33.123. 274 von 524 Einträgen trugen keine eigene Warnung — Bärlauch-Butter, Holunder-Pancakes, Mistel-Tee standen ohne
      // ein Wort aus der Artenliste da, die ihre Verwechslungen und Giftstufen kennt. Gemessen wird das gerenderte Detail bei 360 px.
      await __seite.setViewportSize({ width: 360, height: 780 });
      try {
        return await __seite.evaluate(async () => {
          const warte = (ms) => new Promise((res) => setTimeout(res, ms));
          if (typeof _gsRezeptWarnung !== 'function' || typeof _gsRezeptPflanzen !== 'function') return { ok: false, warum: 'es fehlt _gsRezeptWarnung oder _gsRezeptPflanzen' };
          const alle = recipesData.concat(remediesData), hol = (id) => alle.find((r) => r.id === id), f = [];
          const binome = (id) => _gsRezeptPflanzen(hol(id)).map((e) => _gsBinom(e.lat));
          // v33.126: jedes Bärlauch-Rezept trägt jetzt selbst eine Warnung. Dieser Fall misst die Texte der LISTE bei einem Rezept ohne
          // eigene — dafür verliert die Bärlauch-Butter ihre für die Dauer des Falls.
          const bu0 = hol('r_baerlauch_butter_2'), buW = bu0 ? bu0.warning : ''; if (bu0) bu0.warning = '';
          try {
          // (a) die Pflanzen: plantIds, die gesperrten Zutaten, die Hauptpflanze über ein Binomen der Liste — nie ein Name allein
          const LEER = ['r_eingelegte_pilze', 'r_heublumen_bad', 'r_rhodiola_tee'];
          const leer = alle.filter((r) => !_gsRezeptPflanzen(r).length).map((r) => r.id).sort();
          if (leer.join() !== LEER.join()) f.push('(a) ohne Pflanze: ' + (leer.join(', ') || 'keiner') + ' — erwartet ' + LEER.join(', '));
          if (binome('r_h003').indexOf('sambucus nigra') < 0) f.push('(a) Melissen-Immuntee: die gesperrte Zutat Holunder fehlt (' + binome('r_h003').join(', ') + ')');
          if (binome('r_040').join() !== 'matricaria chamomilla') f.push('(a) Kamillen-Tee: ' + binome('r_040').join(', ') + ' — der Name „Kamille“ allein meint für die Liste eine andere Art');
          [['r_vogelbeere_gelee', 'sorbus aucuparia'], ['r_wacholder_sauerkraut', 'juniperus communis'], ['r_p004', 'boletus edulis']].forEach(([id, b]) => {
            if (binome(id).indexOf(b) < 0) f.push('(a) ' + id + ': die Hauptpflanze ' + b + ' (plantLat) fehlt — nur ' + binome(id).join(', '));
          });
          // (b) gerendert
          const lies = async (id) => {
            openRecipeDetail(id);
            for (let i = 0; i < 100 && !document.querySelector('#recipe-detail-body [data-rezept="artenliste"]'); i++) await warte(40);
            const body = document.getElementById('recipe-detail-body'), b = body.querySelector('[data-rezept="artenliste"]');
            const zeilen = b ? [...b.querySelectorAll('div')].map((d) => (d.childElementCount ? '' : (d.textContent || '').trim())).filter(Boolean) : [];
            return { b, body, text: b ? (b.textContent || '').replace(/\s+/g, ' ') : '', zeilen, eigen: body.querySelector('[data-rezept="warnung"]') };
          };
          const breit = [];
          const pruefBreite = (id, x) => { if (!x.b) return; const r = x.b.getBoundingClientRect(); if (r.right > innerWidth + 0.5 || x.body.scrollWidth > x.body.clientWidth + 1) breit.push(id + ' (rechts ' + Math.round(r.right) + ' von ' + innerWidth + ', Breite ' + x.body.scrollWidth + '/' + x.body.clientWidth + ')'); };
          try {
            const p001 = _gsDbFind('P001'), gruppe = [p001].concat((_gsArtGruppe(p001, p001.lat) || []).filter((e) => e !== p001));
            const bu = hol('r_baerlauch_butter_2');
            if (!bu || (bu.warning && !gsWarnungLeer(bu.warning))) f.push('(b) die Daten tragen den Fall nicht: Bärlauch-Butter ohne eigene Warnung');
            const x1 = await lies('r_baerlauch_butter_2'); pruefBreite('Bärlauch-Butter', x1);
            const gi = x1.b ? (x1.b.querySelector('[data-rezept-giftig]') || {}).textContent || '' : '';
            if (!/Maiglöckchen/.test(gi) || !/Herbstzeitlose/.test(gi)) f.push('(b) Bärlauch-Butter: die giftigen Verwechslungen fehlen — „' + gi.slice(0, 120) + '“');
            const vw = x1.b ? (x1.b.querySelector('[data-rezept-verwechslung]') || {}).textContent || '' : '';
            if (!gruppe.some((e) => e.lookalike && !e._lookalike_tpl && vw.indexOf(e.lookalike) >= 0)) f.push('(b) Bärlauch-Butter: der Verwechslungstext steht nicht im Wortlaut der Liste da — „' + vw.slice(0, 120) + '“');
            // dieselbe Rechnung ohne die Texte der Liste: dann nennt der Block die zwei NICHT (sie kommen aus dem Eintrag, nicht aus einem neuen Satz)
            const alt = gruppe.map((e) => [e.lookalike, e.warning]);
            gruppe.forEach((e) => { e.lookalike = ''; e.warning = ''; });
            _gsRezWarnMemo = null;
            let ohne = '';
            try { const x1b = await lies('r_baerlauch_butter_2'); ohne = x1b.text; } finally { gruppe.forEach((e, i) => { e.lookalike = alt[i][0]; e.warning = alt[i][1]; }); _gsRezWarnMemo = null; }
            if (/Maiglöckchen|Herbstzeitlose/.test(ohne)) f.push('(b) ohne die Texte des Bärlauch-Eintrags nennt der Block trotzdem Maiglöckchen/Herbstzeitlose — „' + ohne.slice(0, 160) + '“');
            const x2 = await lies('r_fenchel_tee'); pruefBreite('Fenchel-Tee', x2);
            const eig = String(hol('r_fenchel_tee').warning || '').trim();
            if (!x2.eigen) f.push('(b) Fenchel-Tee: die eigene Warnung fehlt');
            const gl = (t) => String(t || '').replace(/^⚠️\s*/, '').replace(/[\s.!]+/g, ' ').trim().toLowerCase();   // die Liste schreibt denselben Satz ohne Punkt
            if (x2.zeilen.some((z) => gl(z) === gl(eig))) f.push('(b) Fenchel-Tee: die eigene Warnung steht ein zweites Mal im Block');
            const x3 = await lies('r_mais_polenta'); pruefBreite('Polenta', x3);
            if (!x3.b || !/keine Entwarnung/.test((x3.b.querySelector('[data-rezept-keine]') || {}).textContent || '') || !x3.b.querySelector('[data-rezept-pilz]')) f.push('(b) Polenta mit Pilzen: „keine Warnung — keine Entwarnung“ für den Mais und der Pilz-Satz fehlen — „' + x3.text.slice(0, 160) + '“');
            // „keine Warnung“ nur, wo die Liste wirklich nichts führt (Koordinator, 22.12.2026): nie neben einem Gefahrwort im
            // Verwechslungstext (Karotte: „giftige Schierlingswurzel … LEBENSGEFÄHRLICH“), nie neben einer genannten Art ab Stufe 1
            // (Ringelblume → Tagetes) — und ein harmloser Verwechslungstext steht wörtlich daneben (Hängebirke → „Andere Birken-Arten“;
            // bis v33.172 Spitzwegerich → Breitwegerich, der nennt seit v33.176 den Fingerhut)
            const satzBei = async (name) => {
              const rz = alle.find((r) => _gsRezeptPflanzen(r).some((e) => e.name === name)); if (!rz) return { fehlt: true };
              const pid = _gsRezeptPflanzen(rz).find((e) => e.name === name).id;
              const x = await lies(rz.id); pruefBreite(name, x);
              const teil = x.b ? x.b.querySelector('[data-rezept-pflanze="' + pid + '"]') : null;
              const k = teil ? teil.querySelector('[data-rezept-keine]') : null, v = teil ? teil.querySelector('[data-rezept-verwechslung]') : null;
              return { id: rz.id, fehlt: !teil, satz: !!k, verw: v ? (v.textContent || '') : '', farbeGleich: !k || getComputedStyle(k).color === getComputedStyle(x.b).color, text: x.text };
            };
            const kar = await satzBei('Karotten (Rüebli)'), rin = await satzBei('Ringelblume'), bir = await satzBei('Hängebirke');
            if (kar.fehlt || rin.fehlt || bir.fehlt) f.push('(b) die Daten tragen den Fall nicht: ein Rezept mit Karotte, Ringelblume oder Hängebirke fehlt');
            else {
              if (kar.satz) f.push('(b) Karotte (' + kar.id + '): „keine Warnung“ neben einem Verwechslungstext mit Gefahrwort — „' + kar.verw.slice(0, 90) + '“');
              if (rin.satz) f.push('(b) Ringelblume (' + rin.id + '): „keine Warnung“, obwohl der Verwechslungstext eine Art ab Stufe 1 nennt');
              if (!bir.satz || !/Andere Birken-Arten/.test(bir.verw)) f.push('(b) Hängebirke (' + bir.id + '): erwartet „keine Warnung“ UND den harmlosen Verwechslungstext wörtlich — ' + JSON.stringify({ satz: bir.satz, verw: bir.verw.slice(0, 60) }));
              if (!bir.farbeGleich) f.push('(b) „keine Warnung“ steht in einer eigenen Farbe (wie ein Häkchen) statt in der des Blocks');
            }
            [x1, x2, x3, kar, rin, bir].forEach((x) => { const t = x.text || ''; if (/ungefährlich|unbedenklich|✅|✔/.test(t)) f.push('(b) der Block sagt eine Entwarnung: „' + (t.match(/ungefährlich|unbedenklich|✅|✔/) || [''])[0] + '“'); });
            const x4 = await lies('r_rhodiola_tee'); pruefBreite('Rosenwurz', x4);
            if (!x4.b || !/Rosenwurz/.test((x4.b.querySelector('[data-rezept-ungeprueft]') || {}).textContent || '')) f.push('(b) Rosenwurz-Tee: „nicht geprüft“ fehlt — „' + x4.text.slice(0, 120) + '“');
            const x5 = await lies('r_mistel_tee'); pruefBreite('Mistel', x5);
            if (!x5.b || !x5.b.querySelector('[data-rezept-stufe="4"]')) f.push('(b) Mistel-Tee (Heilmittel): die Stufe der Liste fehlt — „' + x5.text.slice(0, 120) + '“');
            const x6 = await lies('r_k015'); pruefBreite('Estragon', x6);
            if (/Ritterling/.test(x6.text)) f.push('(b) Estragon-Béarnaise: ein Pilz als Doppelgänger einer Pflanze — „' + x6.text.slice(0, 160) + '“');
            [x1, x2, x3, x4, x5, x6].forEach((x) => { if (x.zeilen.some((z) => /^⚠️\s*⚠️/.test(z))) f.push('(b) ein doppeltes Warnzeichen: „' + x.zeilen.find((z) => /^⚠️\s*⚠️/.test(z)).slice(0, 60) + '“'); });
            if (breit.length) f.push('(b) breiter als 360 px: ' + breit.join(', '));
            closeModal('modal-recipe-detail'); await warte(250);
            // (c) die späte Füllung
            _gsRezWarnMemo = null; openRecipeDetail('r_vogelbeere_gelee');
            const sofort = { platz: !!document.querySelector('#recipe-detail-body [data-rezept-platz]'), block: !!document.querySelector('#recipe-detail-body [data-rezept="artenliste"]') };
            for (let i = 0; i < 150 && !document.querySelector('#recipe-detail-body [data-rezept="artenliste"]'); i++) await warte(40);
            if (!sofort.platz || sofort.block) f.push('(c) kalt: erst ein Platzhalter, dann der Block — gesehen ' + JSON.stringify(sofort));
            if (document.querySelector('#recipe-detail-body [data-rezept-platz]') || !document.querySelector('#recipe-detail-body [data-rezept="artenliste"]')) f.push('(c) der Platzhalter wurde nicht ersetzt');
            closeModal('modal-recipe-detail'); await warte(250);
            _gsRezWarnMemo = null; openRecipeDetail('r_p004'); closeModal('modal-recipe-detail'); await warte(1500);
            const gerechnet = _gsRezWarnMemo ? Object.keys(_gsRezWarnMemo.m).length : 0;
            if (gerechnet) f.push('(c) geschlossen vor der Füllung, trotzdem ' + gerechnet + ' Pflanzen gerechnet');
            // beide kalt: zwei Platzhalter nacheinander, und jede Füllung schreibt nur in ihren
            _gsRezWarnMemo = null; openRecipeDetail('r_p004'); openRecipeDetail('r_vogelbeere_gelee'); await warte(3000);
            const bl = [...document.querySelectorAll('#recipe-detail-body [data-rezept="artenliste"]')];
            if (bl.length !== 1 || !/Vogelbeere/.test(bl[0].textContent || '') || /Steinpilz/.test(bl[0].textContent || '')) f.push('(c) ein anderes Rezept vor der Füllung: ' + bl.length + ' Block/Blöcke — „' + (bl.map((x) => x.textContent).join(' | ')).slice(0, 160) + '“');
            closeModal('modal-recipe-detail'); await warte(250);
          } finally { try { closeModal('modal-recipe-detail'); } catch (_) {} }
          // (d) die Gartenrezepte lesen denselben Leser — und rechnen erst, wenn jemand ein Feld liest
          const mp0 = myPlants, pl0 = plantings;
          try {
            myPlants = [{ id: 'e22b', name: 'Bärlauch', latin: 'Allium ursinum', tasks: {} }]; plantings = [];
            _gsRezWarnMemo = null;
            const g = gsGartenRezepte();
            const vorher = _gsRezWarnMemo ? Object.keys(_gsRezWarnMemo.m).length : 0;
            if (vorher) f.push('(d) gsGartenRezepte rechnet die Warnungen sofort (' + vorher + ' Pflanzen), nicht erst beim Lesen');
            const bx = g.rezepte.find((x) => x.id === 'r_baerlauch_butter_2'), px = g.rezepte.find((x) => x.id === 'r_baerlauch_pesto');
            const look = (_gsDbFind('P001') || {}).lookalike || '';
            if (!bx) f.push('(d) die Bärlauch-Butter fehlt unter den Gartenrezepten');
            else if (!(bx.warnung === true && bx.verwechslung === true && bx.warnText === look)) f.push('(d) Bärlauch-Butter im Garten: ' + JSON.stringify({ w: bx.warnung, v: bx.verwechslung, t: bx.warnText }) + ' — erwartet die Verwechslung der Liste „' + look + '“');
            if (px && !(px.verwechslung === true && px.warnText === String(hol('r_baerlauch_pesto').warning))) f.push('(d) Bärlauch-Pesto: die eigene Verwechslungswarnung geht nicht vor — „' + px.warnText + '“');
          } finally { myPlants = mp0; plantings = pl0; }
          if (f.length) return { ok: false, warum: f.join(' · ') };
          const n = {}; alle.forEach((r) => { const k = _gsRezeptPflanzen(r).length; n[k] = (n[k] || 0) + 1; });
          return { ok: true, info: alle.length + ' Einträge: ' + Object.keys(n).map((k) => n[k] + '× ' + k + ' Pflanze(n)').join(', ') + ' · nicht geprüft: ' + LEER.length + ' · Bärlauch-Butter nennt Maiglöckchen und Herbstzeitlose aus dem Eintrag, ohne dessen Texte nicht · „keine Warnung“ nur ohne Gefahrtext (Karotte, Ringelblume nicht; Hängebirke mit ihrem Verwechslungstext) · bei 360 px nichts breiter' };
          } finally { if (bu0) bu0.warning = buW; }
        });
      } finally { await __seite.setViewportSize({ width: 412, height: 915 }); }
    },
  },
  {
    name: 'E21 · Der Filter „Giftig" zeigt jede Art ab Giftstufe 2 — und „Ungiftig" nur Stufe 0; gefragt wird die ART, nicht der Eintrag',
    lauf: async () => __seite.evaluate(async () => {
      // v33.72 (Audit „Datenform"). `toxic` und `tox` sind zwei Felder fuer dieselbe
      // Frage; bei acht Eintraegen der Stufe 2 stand `toxic:false` — sie fehlten in
      // BEIDEN Filtern. Massstab ist hier die Stufe, nicht das Feld, das der Filter liest.
      const alt = currentFilter;
      try {
        if (!Array.isArray(DB) || DB.length < 3000) return { ok: false, warum: 'die Artenliste ist nicht geladen (' + (DB && DB.length) + ')' };
        currentFilter = 'giftig';
        const fehltGiftig = DB.filter((sp) => (sp.tox | 0) >= 2 && !_gsPassCat(sp));
        const nGiftig = DB.filter((sp) => _gsPassCat(sp)).length;
        currentFilter = 'ungiftig';
        const falschUngiftig = DB.filter((sp) => _gsPassCat(sp) && (sp.tox | 0) > 0);
        const nUngiftig = DB.filter((sp) => _gsPassCat(sp)).length;
        // Und die ART entscheidet: „Wacholder" (T018) traegt selbst Stufe 0, dieselbe Art
        // (Juniperus communis) fuehrt die Liste dreimal mit Stufe 2. Massstab hier: die
        // Eintraege mit genau demselben Binomen — nicht die Funktion, die der Filter ruft.
        const binomen = (sp) => String(sp.lat || '').toLowerCase().trim();
        const w = DB.find((sp) => sp.id === 'T018');
        const wGeschwister = w ? DB.filter((sp) => binomen(sp) === binomen(w) && (sp.tox | 0) >= 2).length : 0;
        currentFilter = 'giftig'; const wGiftig = w ? _gsPassCat(w) : null;
        currentFilter = 'ungiftig'; const wUngiftig = w ? _gsPassCat(w) : null;
        const f = [];
        if (!w || wGeschwister < 1 || (w.tox | 0) !== 0) f.push('die Probe stimmt nicht mehr: T018 ' + (w ? 'Stufe ' + w.tox + ', ' + wGeschwister + ' Geschwister ab Stufe 2' : 'fehlt') + ' — der Fall stellt seinen Zustand nicht her');
        else if (!wGiftig || wUngiftig) f.push('„Wacholder" (T018, Stufe 0; ' + wGeschwister + ' Einträge derselben Art ab Stufe 2) steht ' + (wUngiftig ? 'unter „Ungiftig"' : 'nicht unter „Giftig"') + ' — der Filter fragt den Eintrag, nicht die Art');
        if (fehltGiftig.length) f.push(fehltGiftig.length + ' Einträge der Giftstufe ≥ 2 fehlen unter „Giftig": ' + fehltGiftig.slice(0, 5).map((sp) => sp.name + ' (Stufe ' + sp.tox + ')').join(', '));
        if (falschUngiftig.length) f.push(falschUngiftig.length + ' Einträge mit Giftstufe > 0 stehen unter „Ungiftig": ' + falschUngiftig.slice(0, 3).map((sp) => sp.name).join(', '));
        if (nGiftig < 300 || nUngiftig < 1000) f.push('die Filter liefern ' + nGiftig + ' / ' + nUngiftig + ' Einträge — der Fall misst offenbar etwas anderes');
        if (f.length) return { ok: false, warum: f.join(' · ') };
        return { ok: true, info: '„Giftig" ' + nGiftig + ' Einträge, darunter jeder ab Stufe 2 · „Ungiftig" ' + nUngiftig + ', alle Stufe 0 · in keinem der beiden: ' + (DB.length - nGiftig - nUngiftig) + ' · „Wacholder" (T018, Stufe 0) nach seiner Art unter „Giftig"' };
      } finally { currentFilter = alt; }
    }),
  },
  {
    // Bildpruefung 22.12.2026 (Punkt 5): vier Paare von Zahlen, die sich auf dem Bildschirm widersprachen.
    name: 'E22 · Dieselbe Frage, dieselbe Zahl: „Mein Garten in Zahlen" zaehlt beide Pflanzenlisten; „Favoriten" unter Mehr zaehlt Arten, Rezepte und Heilmittel; jede Seite nur ihre eigenen; ein archiviertes Inserat ist kein Angebot, bleibt aber erreichbar',
    lauf: async () => __seite.evaluate(async () => {
      const f = [], ls = {}; ['ps_favs', 'gs_recipe_favs'].forEach(k => { ls[k] = localStorage.getItem(k); });
      const altR = _recipeFavs.slice(), altLoad = window.gsMarketLoad, altUid = gsStore.get;
      try {
        const d = document.createElement('div'); d.innerHTML = gsRenderGardenStats();
        const n = d.innerText.match(/(\d+)\s*Pflanzen/); if (!n || +n[1] !== gsPflanzenZahl() || !plantings.length) f.push('Garten in Zahlen: ' + (n && n[1]) + ', Pflanzen: ' + gsPflanzenZahl() + ' (davon Garten ' + plantings.length + ')');
        const rz = recipesData[0].id, hm = remediesData[0].id;
        localStorage.setItem('ps_favs', JSON.stringify([DB[0].id])); _recipeFavs = [rz, hm]; localStorage.setItem('gs_recipe_favs', JSON.stringify(_recipeFavs));
        gsUpdateMoreStats(); const mehr = document.getElementById('more-fav-count').textContent; if (mehr !== '3') f.push('Mehr › Favoriten: ' + mehr + ' statt 3 (1 Art, 1 Rezept, 1 Heilmittel)');
        [[false, 'Rezepte'], [true, 'Heilmittel']].forEach(([rem, wort]) => { const h = gsRenderRecipesStatsBar([], rem), m = h.match(/\((\d+)\)/); if (!m || m[1] !== '1') f.push(wort + ' › Favoriten: ' + (m && m[1]) + ' statt 1'); });
        const uid = 'ich'; gsStore.get = (k, v) => k === 'gs_sb_uid' ? uid : altUid.call(gsStore, k, v);
        const ins = (id, status, title) => ({ id, status, title, desc: '', cat: 'samen', region: 'BE', price: '5', sellerId: uid, createdAt: Date.now() });
        window.gsMarketLoad = () => [ins('a', 'active', 'Bohnensamen'), ins('b', 'archived', 'Altes Inserat')];
        ['gs_market_search', 'gs_market_cat', 'gs_market_region'].forEach(k => localStorage.removeItem(k));
        renderMarket(); const L = document.getElementById('market-listings'), z = document.getElementById('market-stat-count').textContent;
        if (z !== '1') f.push('Marktplatz: „' + z + ' Angebote" bei einem aktiven und einem archivierten');
        const alt = [...L.querySelectorAll('.mk-card')].find(e => /Altes Inserat/.test(e.textContent));
        if (!alt || !alt.closest('details') || alt.closest('details').open) f.push('archiviertes Inserat ' + (alt ? 'steht zwischen den Angeboten' : 'ist gar nicht mehr erreichbar'));
        if (document.getElementById('market-status').textContent) f.push('Status ohne Filter: ' + document.getElementById('market-status').textContent);
      } finally { window.gsMarketLoad = altLoad; gsStore.get = altUid; _recipeFavs = altR; Object.keys(ls).forEach(k => ls[k] === null ? localStorage.removeItem(k) : localStorage.setItem(k, ls[k])); try { renderMarket(); } catch (_) {} }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Garten ' + gsPflanzenZahl() + ' · Favoriten 3 = 1 + 1 + 1 · 1 Angebot, das archivierte eingeklappt' };
    }),
  },
  {
    // v33.60 · gemessen am 11.11.2026 (Befund IDEE-B, vom Head nachgefahren): die Menue-Suche
    // (51 Eintraege) fand zu „Notfall", „145", „Tox", „Vergiftung" NICHTS, und „gegessen" fuehrte
    // zu den Rezepten. Die Nummern standen nur dort, wo ein Scan oder ein Chat sie ausloest.
    // Zwei Richtungen: wer eines der Notfall-Woerter tippt, findet den Eintrag ZUERST — und wer
    // „Tomate" oder „essbar" tippt, bekommt ihn NICHT (ein Eintrag, der immer oben steht, ist einer,
    // den man zu ueberlesen lernt, v32.98). Dazu das Fenster: genau die vier Nummern, die die App
    // schon nennt bzw. Tox Info Suisse selbst angibt — und kein Rat, was man tun soll.
    name: 'E15 · Notfall: die Menü-Suche findet „Notfall", „145", „Tox", „Vergiftung", „gegessen" (auch fr/it/en/es) ZUERST — „Tomate" und „essbar" nicht; das Fenster ruft 145, die Auslandnummer, 144 und 112 an und gibt keinen Erste-Hilfe-Rat',
    lauf: async () => __seite.evaluate(async () => {
      const klagen = [];
      const res = () => Array.from(document.querySelectorAll('#menu-search-results .menu-search-result'));
      const erster = (q) => { searchMenu(q); const r = res(); return r.length ? (r[0].textContent || '').replace(/\s+/g, ' ').trim() : ''; };
      const alle = (q) => { searchMenu(q); return res().map(r => (r.textContent || '').replace(/\s+/g, ' ').trim()); };
      try {
        if (typeof searchMenu !== 'function') return { ok: false, warum: 'searchMenu fehlt' };
        // (a) die Notfall-Woerter, in vier Sprachen
        // …und drei SAETZE: die trifft kein Suchwort, sondern das eine Notfall-Vokabular (_gsNotfallStufe).
        // Ohne sie blieb die Gegenprobe „eigene Trefferregel ausgebaut" gruen — die gewoehnliche
        // Punktzahl stellte den Eintrag bei allen 17 Einzelwoertern zufaellig auch nach vorn.
        const ja = ['notfall', 'Notfall', '145', 'tox', 'tox info', 'vergiftung', 'vergiftet', 'gift', 'gegessen', 'verschluckt', 'giftnotruf', 'urgence', 'empoisonnement', 'emergenza', 'avvelenamento', 'emergency', 'poison',
          'mein kind hat beeren gegessen', 'hund hat pilz gefressen', 'mon enfant a mangé des baies',
          // v33.60 (brett:2026-11-11-df0b): Spanisch ist die fuenfte App-Sprache — das Menue kennt ihre Woerter
          'emergencia', 'envenenamiento', 'veneno', 'intoxicación', 'intoxicacion'];
        const fehlt = ja.filter(q => !/Notfall/.test(erster(q)));
        if (fehlt.length) klagen.push(fehlt.length + ' von ' + ja.length + ' Notfall-Wörtern führen nicht zuerst zum Notfall: ' + fehlt.slice(0, 8).map(q => '„' + q + '" → „' + (erster(q).slice(0, 28) || 'nichts') + '"').join(' · '));
        // (b) die Gegenrichtung
        // schwache Teiltreffer zaehlen dazu: „giftig" enthaelt „gift", und ein einzelner Buchstabe steckt in jedem Suchwort
        const nein = ['tomate', 'essbar', 'rezept', 'giessen', 'kalender', 'pilz', 'giftig', 'giftige pflanzen', 'a', 'ei'];
        const zuviel = nein.filter(q => alle(q).some(t => /Notfall/.test(t)));
        if (zuviel.length) klagen.push('der Notfall-Eintrag erscheint auch bei: ' + zuviel.join(', '));
        // (c) der echte Treffer wird angetippt
        searchMenu('notfall');
        const tr = res()[0];
        if (!tr) klagen.push('kein Treffer zum Antippen');
        else {
          tr.click();
          await new Promise(r => setTimeout(r, 400));
          const m = document.getElementById('gs-nl-modal'), body = document.getElementById('gs-nl-body');
          const offen = !!(m && (m.classList.contains('open') || m.classList.contains('active')) && body && (body.textContent || '').trim().length > 20);
          if (!offen) klagen.push('der Treffer wurde angetippt, und es steht kein Notfall-Fenster da');
          else {
            const tel = Array.from(body.querySelectorAll('a[href^="tel:"]')).map(a => a.getAttribute('href'));
            ['tel:145', 'tel:+41442515151', 'tel:144', 'tel:112'].forEach(t => { if (tel.indexOf(t) < 0) klagen.push('im Fenster fehlt der Anruf-Link ' + t + ' (da: ' + tel.join(', ') + ')'); });
            if (tel.length !== 4) klagen.push(tel.length + ' Anruf-Links statt 4: ' + tel.join(', '));
            const txt = (body.textContent || '').replace(/\s+/g, ' ');
            if (!/Tox Info Suisse/.test(txt)) klagen.push('das Fenster nennt Tox Info Suisse nicht');
            if (!/toxinfo\.ch/.test(txt) || !/\d{2}\.\d{2}\.\d{4}/.test(txt)) klagen.push('das Fenster nennt weder Quelle noch Prüfdatum der Nummern');
            // kein Rat, was zu tun ist — das sagt die Fachperson am Telefon
            const rat = txt.match(/erbrechen|Milch|Kohle|trinken lassen|Wasser geben|hinlegen|Seitenlage/i);
            if (rat) klagen.push('das Fenster gibt einen Erste-Hilfe-Rat („' + rat[0] + '") — dafür gibt es hier keine Quelle');
            // jeder Link ist ein Antippziel (mindestens 44 px hoch)
            const klein = Array.from(body.querySelectorAll('a[href^="tel:"]')).filter(a => { const r = a.getBoundingClientRect(); return r.height < 44 && a.getAttribute('href') !== 'tel:+41442515151'; });
            if (klein.length) klagen.push(klein.length + ' Anruf-Knöpfe sind niedriger als 44 px');
            const ausland = body.querySelector('a[href="tel:+41442515151"]');
            if (ausland) { const r = ausland.getBoundingClientRect(); if (r.height < 24 || r.width < 24) klagen.push('die Auslandnummer ist als Antippziel kleiner als 24 px (' + Math.round(r.width) + '×' + Math.round(r.height) + ')'); }
          }
        }
        if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
        return { ok: true, info: ja.length + ' Notfall-Eingaben (de/fr/it/en, drei davon ganze Sätze) → Notfall zuerst · ' + nein.length + ' Alltags-Eingaben ohne ihn · Fenster: 145 · +41 44 251 51 51 · 144 · 112, mit Quelle und Datum, ohne Rat' };
      } finally {
        try { clearMenuSearch(); } catch (_) {}
        try { closeModal('gs-nl-modal'); } catch (_) {}
        try { closeMainMenu(); } catch (_) {}
      }
    }),
  },
  {
    // v33.162: Das Fenster nannte bei JEDEM Notfall die 145 zuerst, auch bei einem Wespenstich mit geschwollenem Hals. Und wer „Tollkirsche gegessen" in die Arten-Suche tippte, las
    // „Keine Einträge gefunden". Geprüft wird das Angezeigte: der Eintrag in beiden Suchen, das Fenster nach dem Antippen (erste Zeile, Reihenfolge der Nummern) und ob beide dasselbe
    // sagen wie der Satz der Chats (_gsNotfallSatz). Gegenrichtung: kein Artname und kein Anfang eines Artnamens zeigt die Zeile.
    name: 'E24 · Notfall je Treffer: Vergiftung 145, Stich und Biss 144, ein gestochenes Tier zuerst die Tierarztpraxis — Eintrag, Fenster und Chat-Satz sagen dasselbe, die Arten-Suche zeigt ihn über der Liste und bei keinem Artnamen',
    lauf: async () => __seite.evaluate(async () => {
      const klagen = [], N = GS_NOTFALL_NUMMERN, warte = (ms) => new Promise((r) => setTimeout(r, ms)), glatt = (e) => ((e && e.textContent) || '').replace(/\s+/g, ' ').trim();
      const SAETZE = [['mein kind hat tollkirschen gegessen', ''], ['hund hat pilz gefressen', ''], ['wespenstich, der hals schwillt zu', 'mensch'], ['kreuzotter hat meinen sohn gebissen', 'mensch'],
        ['hund von wespe gestochen, schnauze schwillt an', 'tier'], ['unsere katze wurde von einer schlange gebissen', 'tier']];
      const ERST = { '': 'tel:' + N.tox, mensch: 'tel:' + N.notruf, tier: 'tel:' + N.notruf };
      const leer = document.createElement('div'), box = () => document.getElementById('search-notfall') || leer, sichtbar = (e) => !!(e && e.getClientRects().length && e.getBoundingClientRect().height >= 44);
      const zu = async () => { try { closeModal('gs-nl-modal'); } catch (_) {} await warte(60); };
      // (a) das Fenster nach dem Antippen
      const fenster = async (knopf, q, wen, wo) => {
        await zu(); knopf.click(); await warte(350);
        const f = document.getElementById('gs-notfall'), offen = f && f.getClientRects().length;
        if (!offen) { klagen.push(wo + ' „' + q + '": angetippt, kein Fenster'); return; }
        const tel = [...f.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href')), txt = glatt(f);
        if (tel[0] !== ERST[wen]) klagen.push(wo + ' „' + q + '": zuerst ' + tel[0] + ' statt ' + ERST[wen]);
        [N.tox, N.notruf, N.eu].forEach((n) => { if (tel.indexOf('tel:' + n) < 0) klagen.push(wo + ' „' + q + '": die ' + n + ' fehlt'); });
        const praxis = txt.search(/Tierarztpraxis/), ersteNr = Math.min(...[N.tox, N.notruf, N.eu].map((n) => { const k = txt.indexOf(n); return k < 0 ? 1e9 : k; }));
        if ((wen === 'tier') !== (praxis >= 0 && praxis < ersteNr)) klagen.push(wo + ' „' + q + '": Tierarztpraxis ' + (praxis < 0 ? 'fehlt' : 'steht da') + ' (' + txt.slice(0, 60) + ')');
        if (wen && /welche Pflanze oder welcher Pilz/.test(txt)) klagen.push(wo + ' „' + q + '": das Fenster fragt nach Pflanze oder Pilz');
        if (/erbrechen|Milch|Kohle|trinken lassen|hinlegen|Seitenlage|kühlen|abbinden|aussaugen/i.test(txt)) klagen.push(wo + ' „' + q + '": Erste-Hilfe-Rat im Fenster');
        // derselbe Anfang wie der Satz der Chats
        const satz = _gsNotfallSatz(q).split('\n')[0]; if ((/Tierarztpraxis/.test(satz) ? 'tier' : satz.indexOf(N.tox) >= 0 ? '' : 'mensch') !== wen) klagen.push('der Chat-Satz zu „' + q + '" sagt anderes: ' + satz);
        await zu();
      };
      const stil = document.createElement('style'); stil.textContent = '*{animation:none!important;transition:none!important}'; document.head.appendChild(stil);
      const tabVor = (typeof _gsCurrentTab !== 'undefined' && _gsCurrentTab) || 'home', sucheVor = searchText;
      try {
        for (const [q, wen] of SAETZE) {
          searchMenu(q, true);
          const r = document.querySelector('#menu-search-results .menu-search-result'), was = glatt(r);
          if (!r || !/Notfall/.test(was)) { klagen.push('Menü „' + q + '": kein Eintrag (' + was.slice(0, 30) + ')'); continue; }
          if (!(wen === 'tier' ? /Stich oder Biss.*Tierarztpraxis/ : wen ? new RegExp('Stich oder Biss.*' + N.notruf) : new RegExp('Vergiftung.*' + N.tox)).test(was)) klagen.push('Menü „' + q + '": der Eintrag sagt „' + was + '"');
          await fenster(r, q, wen, 'Menü');
        }
        clearMenuSearch();
        // (b) die Nummern kommen aus der EINEN Tabelle
        const alt = N.notruf; N.notruf = '9990'; searchMenu(SAETZE[2][0], true); const probe = glatt(document.querySelector('#menu-search-results .menu-search-result')); gsNotfallOeffnen('mensch'); const f9 = glatt(document.getElementById('gs-notfall')); N.notruf = alt; await zu(); clearMenuSearch();
        if (probe.indexOf('9990') < 0 || f9.indexOf('9990') < 0 || f9.indexOf('144') >= 0) klagen.push('eine Nummer steht als Text da statt aus GS_NOTFALL_NUMMERN (' + probe + ' · ' + f9.slice(0, 80) + ')');
        // (c) die Arten-Suche: der Eintrag steht über der Liste, auch ohne Treffer
        switchTab('search'); await warte(250);
        const zeig = async (q) => { searchText = q; renderList(); const sofort = glatt(box()); for (let i = 0; i < 40 && !glatt(box()); i++) await warte(50); return sofort; };
        for (const [q, wen] of SAETZE) {
          await zeig(q); const k = box().querySelector('button');
          if (!sichtbar(k)) { klagen.push('Arten-Suche „' + q + '": keine Zeile (' + glatt(document.getElementById('search-status')) + ')'); continue; }
          if (k.getBoundingClientRect().bottom > document.getElementById('results-list').getBoundingClientRect().top + 1) klagen.push('Arten-Suche „' + q + '": die Zeile steht nicht über der Liste');
          await fenster(k, q, wen, 'Arten-Suche');
        }
        // rot bei „dringend", ruhig bei „hinweis" — wie in den Chats
        await zeig('mein kind hat tollkirschen gegessen'); const rot = getComputedStyle(box().querySelector('button') || document.body).backgroundColor;
        await zeig('habe bärlauch gegessen'); const ruhig = getComputedStyle(box().querySelector('button') || document.body).backgroundColor;
        if (rot !== 'rgb(142, 20, 20)' || ruhig === rot) klagen.push('dringend ' + rot + ', hinweis ' + ruhig);
        // beim Tippen wartet die zweite Stufe auf die Pause; wer weitertippt, behält die Zeile; ein leeres Feld räumt sie
        searchText = ''; renderList(); if (glatt(box())) klagen.push('leeres Feld, die Zeile bleibt: ' + glatt(box()));
        const sofort = await zeig('wespenstich, der hals schwillt zu'); if (sofort) klagen.push('ein halb getippter Satz zeigt die Zeile sofort');
        const knopf = box().querySelector('button'); searchText = 'wespenstich, der hals schwillt zu und'; renderList(); if (!knopf || box().querySelector('button') !== knopf) klagen.push('beim Weitertippen wird die Zeile weggenommen oder neu gebaut');
        searchText = 'mein kind hat tollkirschen gegessen'; renderList(); const k1 = box().querySelector('button'); searchText += ' und'; renderList(); if (!k1 || box().querySelector('button') !== k1) klagen.push('dieselbe Zeile wird beim Weitertippen neu gebaut');
        searchText = 'tomate'; renderList(); if (glatt(box())) klagen.push('„tomate" zeigt die Zeile weiter');
        // (d) kein Artname, kein Anfang eines Artnamens
        const namen = [...new Set(DB.flatMap((s) => [s.name, s.lat]).filter(Boolean).map((x) => String(x).toLowerCase()))], teile = new Set(), laut = []; namen.forEach((x) => { for (let i = 3; i < x.length; i++) teile.add(x.slice(0, i)); });
        // jede Eingabe geht durch die Funktion selbst: Eine Vorauswahl mit _gsMenuNotfallTrifft sah nicht, wenn die Suchwörter des Menüs („gift") auch hier galten
        const pruef = (x, pause) => { searchText = x; _gsSucheNotfall(pause); if (box().firstChild) { laut.push(x); searchText = ''; _gsSucheNotfall(); } };
        if (typeof _gsSucheNotfall === 'function') { teile.forEach((x) => pruef(x, false)); namen.forEach((x) => pruef(x, true)); ['gift', 'giftig', 'essbar', 'essen', 'schluck', 'wespenstich', 'beeren'].forEach((x) => pruef(x, true)); searchText = ''; _gsSucheNotfall(); }
        if (namen.length < 5000 || laut.length) klagen.push(laut.length + ' Namen oder Anfänge zeigen die Zeile (von ' + namen.length + '): ' + laut.slice(0, 5).join(', '));
        return { ok: !klagen.length, warum: klagen.length + ' Klagen · ' + klagen.slice(0, 6).join(' · '), info: SAETZE.length + ' Sätze in beiden Suchen, Fenster und Chat-Satz einig; ' + namen.length + ' Namen und ' + teile.size + ' Anfänge ohne Zeile' };
      } finally { stil.remove(); await zu(); try { clearMenuSearch(); } catch (_) {} searchText = sucheVor; try { renderList(); switchTab(tabVor); } catch (_) {} }
    }),
  },
  {
    // v33.60 · der Menue-Eintrag „Premium freischalten" versprach „TWINT · Karte · IBAN". Welche
    // Zahlungsarten im Checkout erscheinen, entscheidet seit v33.60 das Stripe-Dashboard (keine feste
    // Zahlungsart im Aufruf) — die App kann es nicht wissen. Ob TWINT im Abo-Checkout erscheint, ist
    // nicht gemessen (docs/FUER-FERNANDO.md §30). Eine Zusage, die niemand pruefen kann, steht nicht da.
    name: 'E16 · „Premium freischalten" verspricht keine Zahlungsart, die die App nicht kennen kann — und wer „twint" sucht, findet den Eintrag trotzdem',
    lauf: async () => __seite.evaluate(async () => {
      try {
        searchMenu('premium');
        const tr = Array.from(document.querySelectorAll('#menu-search-results .menu-search-result')).find(r => /Premium/.test(r.textContent || ''));
        if (!tr) return { ok: false, warum: 'die Suche nach „premium" findet den Eintrag nicht' };
        const txt = (tr.textContent || '').replace(/\s+/g, ' ').trim();
        const zusage = txt.match(/TWINT|IBAN|SEPA|Karte|Kreditkarte|PayPal|Rechnung/i);
        if (zusage) return { ok: false, warum: 'der Eintrag verspricht eine Zahlungsart: „' + txt + '"' };
        searchMenu('twint');
        const tw = Array.from(document.querySelectorAll('#menu-search-results .menu-search-result')).some(r => /Premium/.test(r.textContent || ''));
        if (!tw) return { ok: false, warum: 'wer „twint" sucht, findet „Premium freischalten" nicht mehr' };
        return { ok: true, info: '„' + txt + '" · „twint" führt weiter zum Eintrag' };
      } finally { try { clearMenuSearch(); } catch (_) {} }
    }),
  },
  {
    // Brett 2026-12-22-9c55fa63: die Artenliste fuehrte die Asiatische Hornisse als Wildpflanze. Sie stand im
    // Bluehkalender, im Filter „Wildpflanzen“ und war eine Quizfrage. Der Eintrag selbst bleibt: er warnt.
    name: 'E23 · Die Asiatische Hornisse ist ein Tier: nicht im Blühkalender, nicht unter den Wildpflanzen, keine Quizfrage, kein Lichtbedarf — die Stichwarnung und die Meldepflicht bleiben',
    lauf: async () => __seite.evaluate(async () => {
      const h = DB.find(s => s.lat === 'Vespa velutina'), pfl = DB.find(s => s.cat === 'wildpflanze' && _gsQuizArt(s) && gsBlueht(s));
      if (!h || !pfl) return { ok: false, warum: 'Hornisse oder Vergleichspflanze fehlt in der Liste' };
      const f = [];
      if (gsBlueht(h)) f.push('sie „blüht" im Blühkalender');
      if (_gsQuizArt(h)) f.push('sie ist eine Quizfrage');
      if (gsGetSpeciesLight(h)) f.push('sie hat einen Lichtbedarf');
      if (gsFindSimilar(h, 4).length) f.push('als ähnliche Art steht eine Pflanze da: ' + gsFindSimilar(h, 4)[0].name);
      if (!gsFindSimilar(pfl, 4).length) f.push('die Vergleichspflanze hat keine ähnlichen Arten mehr');
      if (!gsGetSpeciesLight(pfl)) f.push('die Vergleichspflanze ' + pfl.name + ' hat keinen Lichtbedarf mehr');
      if (!gsIstGiftig(h) || gsIstEssbar(h)) f.push('sie gilt nicht mehr als gefährlich');
      openDetail(h.id); await new Promise(r => setTimeout(r, 400));
      const t = document.body.innerText.replace(/\s+/g, ' ');
      const k = (t.match(/Kategorie:? ?([^ ]+)/i) || [])[1] || '';
      if (/Wildpflanze/.test(k) || !/Tier/.test(k)) f.push('das Detail nennt die Kategorie „' + k + '"');
      if (!/STICHGEFAHR/.test(t) || !/MELDEPFLICHT/.test(t)) f.push('die Warnung fehlt im Detail');
      if (gsCatEmoji(h) === gsCatEmoji({ cat: 'wildpflanze' })) f.push('sie trägt das Blumensymbol');
      try { closeDetail(); } catch (_) {}
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Kategorie „' + k + '", Warnung vollständig' };
    }),
  },
  {
    // v33.165: Das Band hing über allem (Auslöser, Linas Eingabefeld), „Erlauben“ tat bei gesperrtem Standort nichts, nach ✕ kam es beim nächsten Tab wieder, und es blieb
    // nach dem Setzen des Orts stehen. Zwei echte Starts (__start), der Browser sagt Nein.
    name: 'E25 · Standort unbekannt, der Hinweis: er steht auf der Startseite, verdeckt weder Scanner noch Linas Eingabefeld, führt zum Ort, geht mit ihm und bleibt nach ✕ einen Monat weg',
    lauf: async () => {
      const f = [];
      const eins = async () => {
        const s = await __start({ angemeldet: true }), p = s.p; if (!(await s.hinweis())) { f.push('kein Hinweis auf der Startseite'); return s.ctx.close(); } await s.ruhig(); await s.warte(700);
        // Anteil einer Fläche, der unter dem Hinweis liegt
        const unter = (wahl) => p.evaluate((w) => [...document.querySelectorAll(w)].filter(e => e.getClientRects().length).reduce((a, e) => { const r = e.getBoundingClientRect(); for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) { const t = document.elementFromPoint(r.left + r.width * i / 12, r.top + r.height * j / 12); a.n++; if (t && t.closest('#gs-loc-permission-banner')) a.zu++; } return a; }, { n: 0, zu: 0 }), wahl);
        const heim = await unter('#gs-loc-permission-banner button'); if (!heim.n || heim.zu / heim.n < 0.95) f.push('auf der Startseite ist der Hinweis nicht antippbar: ' + JSON.stringify(heim));
        await p.evaluate(() => gsOpenLina()); await s.warte(900); const lina = await unter('#gs-lina-input,#gs-lina-input + button'); if (!lina.n || lina.zu) f.push('er liegt über Linas Eingabefeld: ' + lina.zu + ' von ' + lina.n + ' Punkten'); await p.evaluate(() => { try { closeModal('gs-nl-modal'); } catch (_) {} }); await s.warte(400);
        await s.tab('scanner'); await s.warte(500); if (await s.da()) f.push('er steht auch auf dem Scanner'); await s.tab('home'); if (!(await s.da())) f.push('er fehlt nach dem Scanner auf der Startseite');
        await p.evaluate(() => { const k = document.querySelector('#gs-loc-permission-banner button'); if (k) k.click(); }); await s.warte(500); const auf = await p.evaluate(() => { const m = document.getElementById('modal-location'); return !!m && m.classList.contains('open'); }); if (!auf) f.push('sein Knopf öffnet das Fenster „Mein Standort“ nicht');
        s.wetter.length = 0; await p.evaluate(() => { document.getElementById('loc-name-input').value = 'Davos'; saveManualLocation(); }); await s.bis(() => /Davos/.test(document.getElementById('hw-desc').textContent)); await s.warte(300);
        if (await s.da()) f.push('er bleibt stehen, obwohl der Ort gesetzt ist'); if (!s.wetter.some(x => /^46\.8/.test(x))) f.push('das Wetter wurde nicht für Davos geholt: ' + s.wetter.join()); await s.ctx.close();
      };
      const zwei = async () => {
        const s = await __start({ angemeldet: true }), p = s.p; if (!(await s.hinweis())) return s.ctx.close(); await s.ruhig();
        await p.evaluate(() => { document.querySelectorAll('#gs-loc-permission-banner button')[1].click(); }); await s.tab('garden'); await s.tab('home'); if (await s.da()) f.push('nach ✕ ist er beim nächsten Wechsel auf die Startseite wieder da');
        await p.reload({ waitUntil: 'domcontentloaded' }); await s.bis(() => typeof loadHomeWeather === 'function' && DB.length > 4000 && window.__geo.n > 0); await s.warte(1500); if (await s.da()) f.push('nach ✕ ist er beim nächsten Start wieder da');
        await p.evaluate((ms) => { const v = +localStorage.getItem('gs_ort_hinweis_zu'); if (v) localStorage.setItem('gs_ort_hinweis_zu', String(v - ms)); }, 31 * 864e5);
        // aufgestellt wird er nur, wenn die Startseite zu sehen ist: nicht unter der Tour, nicht von einem anderen Bildschirm aus
        const T = await p.evaluate(async () => { if (typeof _gsOrtHinweis !== 'function') return null; const g = () => !!document.getElementById('gs-loc-permission-banner'); gsTutorial.start(); _gsOrtHinweis(true); const tour = g(); document.getElementById('gs-tutorial').remove(); switchTab('garden'); _gsOrtHinweis(true); const andere = g(); return { tour, andere }; });
        if (T && T.tour) f.push('er wird unter der Einführungstour aufgestellt'); if (T && T.andere) f.push('er wird aufgestellt, während ein anderer Bildschirm offen ist');
        await s.tab('home'); if (!(await s.da())) f.push('nach 31 Tagen kommt er nicht wieder'); await s.ctx.close();
      };
      await Promise.all([eins(), zwei()]);
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'frei: Scanner und Linas Eingabefeld · „Ort wählen“ → Davos, Hinweis weg · ✕ hält über Tabs und Neustart, nach 31 Tagen wieder da · nicht unter der Tour' };
    },
  },
  // ── Standort: Davor steht E25 (der Hinweis), danach E25b (die Frage nach der Erlaubnis). ──
  // Beide starten die App mit __start. Die zwei Hälften sind eigene Commits, und jede lässt sich allein zurücknehmen: Diese Zeilen gehören keiner,
  // damit sich die Fälle dabei nicht berühren.
  {
    // v33.165: Gefragt wurde 1,5 Sekunden nach dem allerersten Öffnen, hinter dem Anmeldebildschirm, auch auf dem Scanner, und nach einem Nein bei jedem Wechsel auf die
    // Startseite neu. Fünf echte Starts (__start); gezählt wird jede Frage der App an den Browser.
    name: 'E25b · Standort, wann gefragt wird: erst auf der Startseite und je Start einmal, nie vor der Anmeldung, unter der Tour oder auf dem Scanner; mit Erlaubnis kommt das Wetter wie bisher',
    lauf: async () => {
      const f = [], davos = () => /Davos/.test(document.getElementById('hw-desc').textContent);
      // 1 · angemeldet, der Browser sagt Nein: einmal je Start; unter der Tour nicht, danach schon
      const eins = async () => {
        const s = await __start({ angemeldet: true }), p = s.p; if (!(await s.bis(() => window.__geo.n > 0))) f.push('angemeldet wird auf der Startseite gar nicht gefragt'); await s.ruhig(); await s.warte(900);
        const vor = await s.n(); if (vor > 1) f.push('beim Start wird ' + vor + '-mal gefragt'); const bild = await p.evaluate(() => window.__geo.bild); if (bild) f.push('hinter dem Startbild wird ' + bild + '-mal gefragt'); for (const t of ['garden', 'home', 'map', 'home']) await s.tab(t); const mehr = (await s.n()) - vor; if (mehr) f.push('zwei Wechsel auf die Startseite fragen ' + mehr + '-mal neu nach dem Standort');
        await p.evaluate(() => { gsPermState.location = 'granted'; }); await s.tab('garden'); await s.tab('home'); if ((await s.n()) <= vor + mehr) f.push('mit erlaubtem Standort wird nicht mehr gefragt'); await p.evaluate(() => { gsPermState.location = 'denied'; });
        const T = await p.evaluate(async () => { const w = (ms) => new Promise(r => setTimeout(r, ms)), a = window.__geo.n; window._gsLocFallback = null; gsTutorial.start(); loadHomeWeather(); await w(500); const unter = window.__geo.n - a; gsTutorial._close(true); await w(700); return { unter, danach: window.__geo.n - a - unter }; });
        if (T.unter) f.push('unter der Einführungstour wird nach dem Standort gefragt'); if (!T.danach) f.push('nach der Tour wird nicht gefragt'); await s.ctx.close();
      };
      // 2 · ganz neu: hinter dem Anmeldebildschirm fragt niemand; danach schon, und eine späte Antwort gilt
      const zwei = async () => {
        const s = await __start({}), p = s.p; await s.warte(6000); const vorher = await s.n(); if (vorher) f.push('auf dem Anmeldebildschirm wird schon ' + vorher + '-mal nach dem Standort gefragt');
        await p.evaluate(() => { window.__geo.offen = []; onbShowLogin(); document.getElementById('onb-login-email').value = 'neu@example.test'; document.getElementById('onb-login-pw').value = 'geheim123'; onbDoLogin(); });
        if (!(await s.bis(() => window.__geo.offen.length > 0))) f.push('nach der Anmeldung wird gar nicht nach dem Standort gefragt');
        else { await s.warte(8600); await p.evaluate((ort) => { const l = window.__geo.offen; window.__geo.offen = null; navigator.geolocation.getCurrentPosition = (ja) => ja({ coords: ort }); l.forEach(ja => ja({ coords: ort })); }, s.ort);
          if (!(await s.bis(davos))) f.push('wer erst nach acht Sekunden „Zulassen“ tippt, sieht weiter das Wetter von Zürich'); } await s.ctx.close();
      };
      // 3 · direkt im Scanner gestartet: keine Frage, bis die Startseite kommt
      const drei = async () => {
        const s = await __start({ angemeldet: true, pfad: '?screen=scanner' }), p = s.p, dort = await s.bis(() => document.getElementById('screen-scanner').classList.contains('active')); if (!dort) f.push('der Start im Scanner kommt nicht zustande — der Fall misst nichts'); await s.warte(5000);
        const auf = await p.evaluate(() => !document.querySelector('#screen-home.active')), n = await s.n(); if (!auf) f.push('der Scanner ist nicht mehr offen — der Fall misst nichts'); if (n) f.push('auf dem Scanner wird ' + n + '-mal nach dem Standort gefragt'); await s.tab('home'); if (!(await s.bis(() => window.__geo.n > 0))) f.push('nach dem Scanner fragt die Startseite nicht'); await s.ctx.close();
      };
      // 4 · die Erlaubnis ist da (keine Frage erscheint): das Wetter für den eigenen Ort kommt auch, wenn die Person im Scanner startet …
      const vier = async () => { const s = await __start({ angemeldet: true, geo: 'erlaubt', pfad: '?screen=scanner' }); if (!(await s.bis(davos))) f.push('mit Erlaubnis kommt das Wetter für den eigenen Ort nicht, wenn der Start im Scanner war'); await s.ctx.close(); };
      // 5 · … aber vor der Anmeldung holt die App auch dann keinen Standort
      const fuenf = async () => { const s = await __start({ geo: 'erlaubt' }); await s.warte(5000); const n = await s.n(); if (n) f.push('mit erteilter Erlaubnis holt die App den Standort schon vor der Anmeldung (' + n + '-mal)'); await s.ctx.close(); };
      await Promise.all([eins(), zwei(), drei()]); await Promise.all([vier(), fuenf()]);
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Anmeldebildschirm, Tour und Scanner 0 Fragen, danach eine · nach einem Nein keine zweite · spätes „Zulassen“ gilt · mit Erlaubnis Davos auch aus dem Scanner' };
    },
  },
  {
    // v33.170: Im Fenster stand „ausschliesslich lokal … Keine Weitergabe“, während der Ort im Konto-Stand reiste, an den Wetterdienst und an die KI ging. Ein echter Start
    // (__start): Ort setzen, jeden Weg gehen, die Anfragen lesen, abmelden. Der Satz muss sagen, was dabei gemessen wurde, und nichts anderes.
    name: 'E31 · Mein Standort: der Satz im Fenster stimmt — mit dem Konto gesichert, bleibt nach dem Abmelden, Wetterdienst und Ortssuche auf 1 km, die KI auf 100 m',
    lauf: async () => {
      const f = [], s = await __start({ angemeldet: true }), p = s.p, raus = [], G = String(s.ort.latitude), stellen = (x) => (String(x).split('.')[1] || '').length;
      p.on('request', r => { let k = ''; try { k = r.postData() || ''; } catch (_) {} raus.push({ url: r.url(), k }); });
      try {
        await s.hinweis(); await s.ruhig();
        const satz = async () => { await p.evaluate(() => { openLocationSettings(); const e = document.getElementById('loc-datenschutz') || [...document.querySelectorAll('#modal-location div')].find(d => !d.children.length && /🔒/.test(d.textContent)); if (e) e.scrollIntoView({ block: 'center' }); }); await s.warte(500);
          return p.evaluate(() => { const e = [...document.querySelectorAll('#modal-location div')].find(d => !d.children.length && /🔒/.test(d.textContent)); if (!e) return null; const r = e.getBoundingClientRect(), o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { text: e.textContent.replace(/\s+/g, ' ').trim(), da: r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && !!o && (o === e || e.contains(o)) }; }); };
        const S = await satz(); if (!S) return { ok: false, warum: 'im Fenster steht kein Satz zum Ort (🔒)' }; if (!S.da) f.push('der Satz ist im Fenster nicht zu sehen');
        // 1 · der Ort wird im Fenster gesetzt und reist mit dem Konto-Stand: so, wie er hinausgeht
        await p.evaluate(() => { document.getElementById('loc-name-input').value = 'Davos'; saveManualLocation(); }); await s.bis(() => /Davos/.test(document.getElementById('hw-desc').textContent)); await p.evaluate(() => gsCloudSync.markDirty('state'));
        let konto = false; for (let i = 0; i < 40 && !konto; i++) { konto = raus.some(r => /user_app_state/.test(r.url) && r.k.includes(G)); if (!konto) await s.warte(250); }
        const imStand = await p.evaluate(() => String((window._gsBuildStateBlob() || {}).user_location || '')); if (!konto) f.push('der Konto-Stand ging nicht mit dem Ort hinaus (im Stand: „' + imStand.slice(0, 40) + '“) — dann stimmt „mit deinem Konto gesichert“ nicht');
        // 2 · Wetterdienst und Ortssuche
        await p.evaluate(([a, b]) => { gsReverseGeocode(a, b, () => {}); }, [s.ort.latitude, s.ort.longitude]); await s.warte(600);
        const dritte = raus.filter(r => /open-meteo|nominatim/.test(r.url)).map(r => new URL(r.url)).map(u => ({ h: u.host, l: u.searchParams.get('latitude') || u.searchParams.get('lat') })).filter(x => x.l);
        for (const h of [/open-meteo/, /nominatim/]) { const x = dritte.filter(d => h.test(d.h)); if (!x.some(d => /^46\.8/.test(d.l))) f.push('keine Anfrage mit dem Ort an ' + h.source + ' — der Fall misst dort nichts'); const g = x.filter(d => stellen(d.l) > 2); if (g.length) f.push(h.source + ' bekommt den Ort genauer als 1 km: ' + g[0].l); }
        // 3 · die KI: die Bestimmung (Text im Auftrag) und der Garten-Scan (Anfrage)
        const ki = await p.evaluate(async ([a, b]) => { const c = gsBuildScanContext(), t = gsFormatScanContext(c); const gespeichert = { gps: { lat: a, lng: b } }; try { await gsRunGardenScan(['data:image/jpeg;base64,/9j/4AAQ'], gespeichert, { save_as_plan: false }); } catch (_) {} return { lat: String(c.lat), lng: String(c.lng), t, bleibt: gespeichert.gps.lat }; }, [s.ort.latitude, s.ort.longitude]);
        if (stellen(ki.lat) !== 3 || stellen(ki.lng) !== 3 || !ki.t.includes(ki.lat)) f.push('die Bestimmung nennt der KI den Ort als ' + ki.lat + ', ' + ki.lng + ' (erwartet: drei Stellen)');
        const gs = raus.filter(r => /garden-scan-analyze/.test(r.url)); let m = null; try { m = JSON.parse(gs[0].k).metadata.gps; } catch (_) {} if (!m) f.push('der Garten-Scan ging nicht hinaus — der Fall misst dort nichts'); else if (stellen(m.lat) > 3 || stellen(m.lng) > 3 || Math.abs(m.lat - s.ort.latitude) > 0.001) f.push('der Garten-Scan schickt der KI den Ort als ' + m.lat + ', ' + m.lng);
        if (ki.bleibt !== s.ort.latitude) f.push('das Runden ändert den gespeicherten Ort: ' + ki.bleibt);
        const genau = raus.filter(r => !/supabase\.co\/rest\//.test(r.url) && (r.url + r.k).includes(G)); if (genau.length) f.push('genau geht der Ort an ' + [...new Set(genau.map(r => new URL(r.url).host + new URL(r.url).pathname))].join(', '));
        // 4 · abmelden: der Ort bleibt auf dem Gerät
        const weg = await p.evaluate(async () => { await sbLogout(); return { an: sbIsLoggedIn(), ort: localStorage.getItem('gs_user_location') || '' }; }); if (weg.an) f.push('das Abmelden ging nicht'); const bleibt = weg.ort.includes(G); if (!bleibt) f.push('nach dem Abmelden ist der Ort weg — dann stimmt „bleibt auf diesem Gerät“ nicht');
        // 5 · und der Satz sagt genau das
        for (const [was, r] of [['mit dem Konto gesichert', /mit deinem Konto gesichert/], ['bleibt nach dem Abmelden', /bleibt auf diesem Gerät, auch wenn du dich abmeldest/], ['Wetterdienst und Ortssuche auf 1 km', /Wetterdienst und die Ortssuche geht er nur auf etwa 1 km/], ['die KI auf 100 m', /an die KI auf etwa 100 m/], ['wo mehr steht', /Datenschutzerklärung/]]) if (!r.test(S.text)) f.push('der Satz sagt nicht: ' + was);
        if (/\blokal|keine weitergabe|nur auf deinem gerät/i.test(S.text) && (konto || dritte.length)) f.push('der Satz sagt „lokal“ oder „keine Weitergabe“, der Ort geht aber ins Konto und an Dritte: „' + S.text.slice(0, 90) + '“');
        return f.length ? { ok: false, warum: f.slice(0, 8).join(' · ') } : { ok: true, info: 'Konto-Stand mit Ort · ' + [...new Set(dritte.map(d => d.h.replace(/^api\./, '').split('.')[0] + ' ' + d.l))].join(', ') + ' · KI ' + ki.lat + ' und ' + m.lat + ' · nach dem Abmelden noch da' };
      } finally { await s.ctx.close(); }
    },
  },
  {
    // Fernando, 29.12.2026 (Bildschirmfoto): Dieffenbachie und Bogenhanf standen ohne Bild da. Beide HABEN ein Foto, die Karte zeigte es nie (ein ungültiger CSS-Wert).
    // Gemessen werden Bildpunkte: Das Prüf-Foto ist eine rosa Fläche, die auf keinem Symbol vorkommt. Ein Bild, das nicht lädt, muss dazu unsichtbar sein:
    // Chromium zeichnet dafür nichts, Safari ein Fragezeichen (von hier nicht messbar).
    name: 'E32 · Meine Pflanzen: jede Karte zeigt ein Bild — das Foto, auch wenn es noch auf den Upload wartet; ohne Foto oder wenn es nicht lädt das Symbol',
    lauf: async () => {
      const f = [], info = [];
      const F = await __seite.evaluate(async () => {
        document.querySelectorAll('.modal-overlay.open,.overlay-modal.open').forEach(m => { try { closeModal(m.id); } catch (_) {} });
        const k = document.createElement('canvas'); k.width = k.height = 48; const g = k.getContext('2d'); g.fillStyle = '#ff00c8'; g.fillRect(0, 0, 48, 48); const foto = k.toDataURL('image/jpeg');
        const wartet = await gsQueuePhoto('user-plant-photos', foto.split(',')[1], { kind: 'plant', ref: 'e32-2' });
        window.__e32 = { alt: myPlants, wartet: wartet };
        const F = [['Foto', foto, 1], ['Foto lädt nicht', 'https://bild.example.invalid/weg.jpg', 0], ['Foto wartet auf den Upload', wartet, 1], ['Foto nicht mehr im Ausgangskorb', 'gsphoto://987654', 0], ['ohne Foto', null, 0], ['leeres Feld', '', 0]];
        myPlants = F.map((x, i) => ({ id: 'e32-' + i, name: x[0], emoji: '🪴', photo: x[1], tasks: {}, water: 2, sun: 2, diary: [], added: Date.now() }));
        switchTab('favs'); gsFavsSwitchSub('indoor', document.getElementById('favs-sub-indoor')); renderMyPlants();
        return F.map(x => [x[0], x[2]]);
      });
      try {
        await __seite.waitForTimeout(1200);
        for (let i = 0; i < F.length; i++) {
          const h = await __seite.$('#mpcard-e32-' + i + ' .plant-card-head > :first-child'); await h.scrollIntoViewIfNeeded(); await __seite.waitForTimeout(150);
          const r = await __seite.evaluate(async (d) => { const b = new Image(); b.src = 'data:image/png;base64,' + d; await b.decode(); const k = document.createElement('canvas'); k.width = b.width; k.height = b.height; const g = k.getContext('2d'); g.drawImage(b, 0, 0); const a = g.getImageData(0, 0, b.width, b.height).data; let rosa = 0; const s = new Set(); for (let j = 0; j < a.length; j += 4) { if (a[j] > 220 && a[j + 1] < 40 && a[j + 2] > 160) rosa++; s.add((a[j] >> 4) + '.' + (a[j + 1] >> 4) + '.' + (a[j + 2] >> 4)); } return { rosa: Math.round(100 * rosa / (a.length / 4)), farben: s.size, gross: b.width + '×' + b.height }; }, (await h.screenshot()).toString('base64'));
          const was = r.rosa > 80 ? 'Foto' : r.rosa < 1 && r.farben > 20 ? 'Symbol' : 'nichts'; info.push(F[i][0] + ': ' + was);
          if (was !== (F[i][1] ? 'Foto' : 'Symbol')) f.push(F[i][0] + ': zu sehen ist ' + was + ' (' + r.rosa + ' % Foto, ' + r.farben + ' Farben, ' + r.gross + ')');
          if (await h.evaluate(e => { const b = e.querySelector('img'); return !!b && !b.naturalWidth && getComputedStyle(b).opacity !== '0' && getComputedStyle(b).display !== 'none'; })) f.push(F[i][0] + ': das kaputte Bild liegt sichtbar über dem Symbol');
        }
      } finally { await __seite.evaluate(() => { myPlants = __e32.alt; renderMyPlants(); switchTab('home'); }); await __korbLeeren(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: info.join(' · ') };
    },
  },
  {
    // „Bearbeiten“ zeigte das vorhandene Foto nicht, und im Abschnitt „Fotos“ führte kein Knopf dorthin. Gemessen wird das Bild im Formular (rosa = gespeichert, grün = neu gewählt).
    name: 'E33 · Profilbild einer Pflanze: „Bearbeiten“ zeigt das gespeicherte Bild und behält es, das ✕ verwirft nur eine neue Wahl; „Fotos“ → „Profilbild“ führt direkt dorthin',
    lauf: async () => {
      const f = [], info = [];
      await __seite.evaluate(async () => {
        document.querySelectorAll('.modal-overlay.open,.overlay-modal.open').forEach(m => { try { closeModal(m.id); } catch (_) {} });
        const flaeche = (c) => { const k = document.createElement('canvas'); k.width = k.height = 48; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 48, 48); return k; };
        const foto = flaeche('#ff00c8').toDataURL('image/jpeg'), wartet = await gsQueuePhoto('user-plant-photos', foto.split(',')[1], { kind: 'plant', ref: 'e33-1' });
        window.__e33 = { alt: myPlants, wartet: wartet, foto: foto, up: window.gsUploadImage, toast: window.gsToast, saetze: [], datei: await new Promise(r => flaeche('#00a000').toBlob(b => r(new File([b], 'neu.jpg', { type: 'image/jpeg' })), 'image/jpeg')) };
        window.gsUploadImage = async () => null; window.gsToast = (m) => { __e33.saetze.push(String((m && m.body) || m)); };
        myPlants = [['mit Foto', foto], ['Foto wartet auf den Upload', wartet], ['Foto lädt nicht', 'https://bild.example.invalid/weg.jpg'], ['ohne Foto', null], ['Foto nicht mehr im Korb', 'gsphoto://987654']].map((x, i) => ({ id: 'e33-' + i, name: x[0], emoji: '🪴', photo: x[1], tasks: {}, water: 2, sun: 2, notes: '', diary: [], added: Date.now() }));
        switchTab('favs'); gsFavsSwitchSub('indoor', document.getElementById('favs-sub-indoor')); renderMyPlants();
      });
      const sicht = () => __seite.evaluate(() => {
        const b = document.getElementById('mp-photo-img'), x = document.querySelector('#mp-photo-preview button'); if (!b.offsetWidth || !b.naturalWidth) return b.offsetWidth ? 'leerer Rahmen' + (x.offsetWidth ? ' mit ✕' : '') : 'kein Bild';
        const k = document.createElement('canvas'); k.width = k.height = 1; const g = k.getContext('2d'); g.drawImage(b, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return (d[0] > 180 && d[1] < 80 ? 'rosa' : d[1] > 100 && d[0] < 80 ? 'grün' : 'anderes') + (x.offsetWidth ? ' mit ✕' : '');
      });
      const soll = async (was, erwartet) => { let s = await sicht(); for (let i = 0; i < 30 && s !== erwartet; i++) { await __seite.waitForTimeout(100); s = await sicht(); } info.push(was + ': ' + s); if (s !== erwartet) f.push(was + ': ' + s + ' statt ' + erwartet); };
      try {
        for (const [i, was, erwartet] of [[0, 'mit Foto', 'rosa'], [1, 'Foto wartet', 'rosa'], [2, 'Foto lädt nicht', 'kein Bild'], [3, 'ohne Foto', 'kein Bild'], [4, 'Foto nicht mehr im Korb', 'kein Bild']]) {
          await __seite.evaluate((n) => editPlant('e33-' + n), i); await __seite.waitForTimeout(250); await soll(was, erwartet); await __seite.evaluate(() => closeModal('modal-addplant')); await __seite.waitForTimeout(220);
        }
        for (const id of ['e33-0', 'e33-1']) { await __seite.evaluate((x) => { editPlant(x); openAddPlant(); }, id); await __seite.waitForTimeout(250); await soll('neue Pflanze danach', 'kein Bild'); }
        await __seite.evaluate(() => { editPlant('e33-0'); gsHandlePlantPhoto({ target: { files: [new File(['kein Bild'], 'x.heic')] } }); }); await __seite.waitForTimeout(400); await soll('unlesbare Datei gewählt (das gespeicherte Bild gilt weiter)', 'rosa');
        if (!await __seite.evaluate(() => __e33.saetze.some(t => /liess sich nicht lesen/.test(t)))) f.push('zu einer unlesbaren Datei steht kein Satz da');
        await __seite.evaluate(() => gsHandlePlantPhoto({ target: { files: [__e33.datei] } })); await __seite.waitForTimeout(400); await soll('neu gewählt', 'grün mit ✕');
        await __seite.evaluate(() => document.querySelector('#mp-photo-preview button').click()); await __seite.waitForTimeout(150); await soll('nach dem ✕', 'rosa');
        await __seite.evaluate(() => savePlant()); await __seite.waitForTimeout(250);
        if (!await __seite.evaluate(() => myPlants[0].photo === __e33.foto)) f.push('Speichern ohne neue Wahl hat das Foto verändert');
        await __seite.evaluate(() => { editPlant('e33-1'); gsHandlePlantPhoto({ target: { files: [__e33.datei] } }); }); await soll('wartendes Foto, neu gewählt', 'grün mit ✕');
        await __seite.evaluate(() => { const echt = window.gsResolvePhotosIn; window.gsResolvePhotosIn = (wo) => wo === document ? null : echt(wo); __e33.echt = echt; document.querySelector('#mp-photo-preview button').click(); }); await soll('wartendes Foto, nach dem ✕', 'rosa'); await __seite.evaluate(() => { window.gsResolvePhotosIn = __e33.echt; closeModal('modal-addplant'); }); await __seite.waitForTimeout(220);   // ohne den Beobachter der Seite: der hilft nur, wenn sich gerade etwas anderes ändert
        await __seite.evaluate(() => { editPlant('e33-3'); gsHandlePlantPhoto({ target: { files: [__e33.datei] } }); savePlant(); });
        const karte = await __seite.waitForFunction(() => { const b = document.querySelector('#mpcard-e33-3 .plant-card-head img'); return !!b && b.naturalWidth > 0; }, null, { timeout: 5000 }).then(() => true, () => false); if (!karte) f.push('gleich nach dem Speichern zeigt die Karte das neue Bild nicht (ohne Empfang)');
        // C · der Weg dorthin, auf zwei Telefongrössen
        const alt = __seite.viewportSize(), spaet = Buffer.from(await __seite.evaluate(() => { const k = document.createElement('canvas'); k.width = 300; k.height = 200; k.getContext('2d').fillRect(0, 0, 300, 200); return k.toDataURL('image/jpeg').split(',')[1]; }), 'base64');
        for (const [w, h, id] of [[390, 844, 'e33-0'], [320, 568, 'e33-0'], [320, 568, 'e33-4']]) {
          await __seite.setViewportSize({ width: w, height: h }); let los; const kommt = new Promise(r => { los = r; }); await __seite.route('**/spaet.jpg?' + w, async (r) => { await kommt; await r.fulfill({ contentType: 'image/jpeg', body: spaet }); });
          if (id === 'e33-0') await __seite.evaluate((w) => { myPlants[0].photo = 'https://bild.example.invalid/spaet.jpg?' + w; }, w);
          await __seite.evaluate((id) => { _gsProfilOffen[id] = true; _gsProfilAbschnitt[id] = 'fotos'; renderMyPlants(); }, id);
          const k = await __seite.$('#mpcard-' + id + ' .gs-prof-knopf:has-text("Profilbild")'); if (!k) { f.push(w + ' px: im Abschnitt „Fotos“ gibt es keinen Knopf zum Profilbild'); continue; }
          await k.click(); await __seite.waitForTimeout(350);
          if (id === 'e33-0') { los(); await __seite.waitForFunction(() => document.getElementById('mp-photo-img').naturalWidth > 0, null, { timeout: 5000 }).catch(() => f.push(w + ' px: das späte Bild kam nicht an')); await __seite.waitForTimeout(120); }   // das Bild kommt erst jetzt aus dem Netz
          const r = await __seite.evaluate(() => { const da = (id) => { const e = document.getElementById(id), b = e.getBoundingClientRect(), o = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!o && e.contains(o); }; return { fuer: document.getElementById('mp-name').value, kamera: da('mp-photo-btn-camera'), galerie: da('mp-photo-btn-gallery') }; });
          if (r.fuer !== (id === 'e33-0' ? 'mit Foto' : 'Foto nicht mehr im Korb') || !r.kamera || !r.galerie) f.push(w + ' px: nach dem Tipp steht nicht das Fotofeld da (' + JSON.stringify(r) + ')');
          await __seite.evaluate(() => closeModal('modal-addplant')); await __seite.waitForTimeout(220);
        }
        await __seite.setViewportSize(alt);
      } finally { await __seite.evaluate(() => { document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id)); myPlants = __e33.alt; window.gsUploadImage = __e33.up; window.gsToast = __e33.toast; savePlantsToStorage(); renderMyPlants(); switchTab('home'); }); await __korbLeeren(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: info.join(' · ') };
    },
  },
  {
    // v33.169: Auf 320×568 blieben dem Gespräch 131 px (23 % des Bildschirms), der Kopf war 143 px hoch, und ab 360 px lag das ✕ auf „＋ Neu". Die Notfallnummer geht den
    // echten Weg (gsLinaSend); die Antwort der KI ist gestellt. Dazu Französisch, ein Browser ohne :has() und das nächste Fenster im selben Rahmen.
    name: 'E26 · Lina auf jedem Bildschirm: das Gespräch bekommt den Platz, kein Knopf liegt unter einem anderen, und im Notfall steht die Nummer da; andere Fenster im selben Rahmen bleiben, wie sie sind',
    lauf: async () => {
      const f = [], info = [];
      const stellen = () => __seite.evaluate(() => {
        const M = window.__lf = { alt: { ai: window.callAI, li: window.sbIsLoggedIn, sf: window.sbFetch, t: gsI18n.t, msgs: window._gsLinaMsgs, conv: window._gsLinaConvId } }; const warte = (ms) => new Promise(r => setTimeout(r, ms));
        window.sbIsLoggedIn = () => true; window.sbFetch = async (pfad, o) => (/coach_conversations/.test(pfad) && o && o.method && o.method !== 'GET') ? { data: [{ id: 'conv-E26' }], error: null } : { data: [], error: null };
        window.callAI = () => new Promise(r => { M.antworte = r; });
        const kasten = () => document.querySelector('#gs-nl-modal .obox').getBoundingClientRect();
        // Wer liegt an 49 Punkten obenauf? Der Knopf selbst oder, an runden Ecken, sein eigener Rahmen; alles andere verdeckt ihn. Dazu muss er ganz im Bild sein.
        M.knoepfe = () => [...document.querySelectorAll('#gs-nl-modal .modal-close-btn, #gs-nl-body button, #gs-lina-input')].filter(e => !e.closest('#gs-lina-scroll') && e.getClientRects().length).map(e => {
          const r = e.getBoundingClientRect(); let n = 0, frei = 0, von = ''; for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) { n++; const o = document.elementFromPoint(r.left + r.width * i / 8, r.top + r.height * j / 8); if (o && (e.contains(o) || o.contains(e))) frei++; else von = o ? (o.textContent || o.id || o.tagName).trim().slice(0, 12) : 'nichts'; }
          const link = !!e.closest('.gs-lina-zeile, [data-lina-einblick-zeile]'), klein = r.height < (link ? 24 : 44) - 0.5 || r.width < (link ? 24 : 44) - 0.5, raus = r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5;
          return { was: (e.id || e.textContent || e.title).trim().slice(0, 16), schlecht: (frei < n ? frei + '/' + n + ' frei (darüber „' + von + '")' : '') + (klein ? ' ' + Math.round(r.width) + '×' + Math.round(r.height) + ' px' : '') + (raus ? ' ausserhalb' : '') }; });
        M.gespraech = async () => { const L = 'Tomaten mögen es sonnig und warm. Giess am Morgen direkt an die Wurzel, nicht über die Blätter. '; window._gsLinaMsgs = [{ role: 'user', content: 'Wie oft muss ich Tomaten giessen?' }, { role: 'assistant', content: L.repeat(4) }]; gsLinaRender(false); await warte(450);
          const s = document.getElementById('gs-lina-scroll').getBoundingClientRect(), k = kasten(), alle = M.knoepfe(), name = [...document.querySelectorAll('#gs-nl-body div')].find(e => e.textContent === 'Lina' && !e.children.length), z = document.querySelector('[data-lina-einblick-zeile]'), links = [...z.querySelectorAll('button')].map(e => Math.round(e.getBoundingClientRect().top)), wort = document.querySelector('[data-lina-verlauf] .gs-lina-wort');
          return { anteil: Math.round(100 * s.height / innerHeight), anzahl: alle.length, schlecht: alle.filter(x => x.schlecht).map(x => '„' + x.was + '" ' + x.schlecht), rand: Math.round(k.width - s.width), zeile: Math.round(z.getBoundingClientRect().height), links: links.length === 2 && links[0] === links[1], punkte: !!wort && wort.scrollWidth > wort.clientWidth && getComputedStyle(wort).textOverflow === 'ellipsis',
            oben: Math.round(document.querySelector('#gs-nl-modal .modal-close-btn').getBoundingClientRect().top), unten: Math.round(innerHeight - document.getElementById('gs-lina-input').getBoundingClientRect().bottom), name: !!name && name.scrollWidth <= name.clientWidth + 1 && name.clientWidth >= 30 }; };
        const nummer = () => { const sc = document.getElementById('gs-lina-scroll'), tw = document.createTreeWalker(sc, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { const i = n.nodeValue.indexOf('145'); if (i < 0) continue; const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 3); const k = g.getClientRects()[0], o = k && document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2); if (o && sc.contains(o) && k.top >= sc.getBoundingClientRect().top - 1) return true; } return false; };
        M.notfall = async () => { window._gsLinaMsgs = [{ role: 'user', content: 'Hallo', zeit: 1 }, { role: 'assistant', content: 'Hallo! Was wächst bei dir?' }]; window._gsLinaConvId = null; window._gsLinaSending = false; M.antworte = null; gsLinaRender(false);
          document.getElementById('gs-lina-input').value = 'Mein Kind hat Tollkirschen gegessen!'; const lauf = gsLinaSend(); for (let i = 0; i < 60 && !M.antworte; i++) await warte(25); if (!M.antworte) return { kaputt: 'Lina wurde nicht gefragt' };
          const vorher = nummer(); M.antworte('Bleib bei deinem Kind und halte die Pflanze bereit. '.repeat(14)); await lauf; await warte(120); return { vorher, nachher: nummer() }; };
        M.anderes = async () => { _gsNlOpen('<div id="lf-anderes" style="height:200px;">Ein anderes Fenster</div>'); await warte(350); const k = kasten(), st = getComputedStyle(document.querySelector('#gs-nl-modal .obox')); return [Math.round(k.width), Math.round(k.height), st.paddingLeft, st.maxWidth].join(' · '); };
      });
      try {
        await __seite.evaluate(() => { document.querySelectorAll('.modal-overlay.open,.overlay-modal.open').forEach(m => { try { closeModal(m.id); } catch (_) {} }); }); await stellen();
        await __seite.setViewportSize({ width: 412, height: 780 }); const vorLina = await __seite.evaluate(() => __lf.anderes());
        for (const [w, h, soll] of [[320, 568, 62], [360, 640, 65], [412, 780, 70], [412, 915, 72], [780, 360, 48], [1024, 768, 60]]) {
          await __seite.setViewportSize({ width: w, height: h }); const wo = w + '×' + h, r = await __seite.evaluate(() => __lf.gespraech());
          if (r.anteil < soll) f.push(wo + ': das Gespräch bekommt nur ' + r.anteil + ' % der Höhe'); if (r.schlecht.length) f.push(wo + ': ' + r.schlecht.join(', ')); if (r.anzahl < 8) f.push(wo + ': nur ' + r.anzahl + ' Bedienelemente gemessen'); if (r.rand > 2) f.push(wo + ': ' + r.rand + ' px Rand neben dem Gespräch'); if (!r.links || r.zeile > 46) f.push(wo + ': die Zeile „Lina sieht deine Gartendaten" ist ' + r.zeile + ' px hoch' + (r.links ? '' : ', „Profil" steht allein')); info.push(wo + ' ' + r.anteil + ' %');
          const n = await __seite.evaluate(() => __lf.notfall()); if (n.kaputt || !n.vorher || !n.nachher) f.push(wo + ': im Notfall ist die Nummer nicht zu sehen (' + (n.kaputt || 'vor der Antwort ' + n.vorher + ', danach ' + n.nachher) + ')');
        }
        // Eine Schrift, die 6 % breiter läuft (ein anderer Browser, ein anderes Gerät): Die Zeile unter dem Kopf hing an 6 px und bekam eine dritte Zeile
        await __seite.setViewportSize({ width: 320, height: 568 }); const breit = await __seite.evaluate(async () => { const s = document.createElement('style'); s.textContent = '.gs-lina-zeile{letter-spacing:.3px}'; document.head.appendChild(s); try { return await __lf.gespraech(); } finally { s.remove(); } });
        if (breit.zeile > 46 || !breit.links || breit.schlecht.length) f.push('320×568 mit breiterer Schrift: die Zeile ist ' + breit.zeile + ' px hoch' + (breit.schlecht.length ? ', ' + breit.schlecht.join(', ') : ''));
        // Kerbe und Home-Balken: Das Fenster füllt jetzt den Bildschirm, also hält es selbst Abstand
        await __seite.setViewportSize({ width: 412, height: 915 }); const kerbe = await __seite.evaluate(async () => { const s = document.documentElement.style; s.setProperty('--st', '47px'); s.setProperty('--sb', '34px'); try { return await __lf.gespraech(); } finally { s.removeProperty('--st'); s.removeProperty('--sb'); } });
        if (kerbe.oben < 47 || kerbe.unten < 34 || kerbe.schlecht.length) f.push('mit Kerbe und Home-Balken: ✕ ab ' + kerbe.oben + ' px (Kerbe 47), Eingabe ' + kerbe.unten + ' px über dem Rand (Balken 34)' + (kerbe.schlecht.length ? ', ' + kerbe.schlecht.join(', ') : ''));
        // Längere Wörter: Die Knöpfe geben nach, nicht der Name
        await __seite.setViewportSize({ width: 320, height: 568 }); const fr = await __seite.evaluate(async () => { const alt = gsI18n.t; gsI18n.t = (k, v) => ({ lina_verlauf: '🕘 Historique', lina_new: '＋ Nouvelle', lina_subtitle: 'Ta coach de jardin · toujours gratuite' })[k] || alt(k, v); try { return await __lf.gespraech(); } finally { gsI18n.t = alt; } });
        if (fr.schlecht.length || !fr.name || !fr.punkte) f.push('320×568 auf Französisch: ' + (fr.schlecht.join(', ') || (fr.name ? 'das gekürzte Wort endet ohne „…"' : 'der Name „Lina" ist abgeschnitten')));
        // Ein Browser ohne :has() behält das alte Fenster; der neue Kopf muss auch dort passen
        await __seite.setViewportSize({ width: 412, height: 780 }); const ohne = await __seite.evaluate(async () => { const weg = []; const raeume = (liste) => { for (let i = liste.cssRules.length - 1; i >= 0; i--) { const r = liste.cssRules[i]; if (r.selectorText && /:has\(\.gs-lina\)/.test(r.selectorText)) { weg.push([liste, i, r.cssText]); liste.deleteRule(i); } else if (r.cssRules && r.cssRules.length) raeume(r); } }; [...document.styleSheets].forEach(s => { try { raeume(s); } catch (_) {} });
          try { const r = await __lf.gespraech(); return Object.assign(r, { regeln: weg.length }); } finally { weg.reverse().forEach(([l, i, c]) => l.insertRule(c, i)); } });
        if (!ohne.regeln) f.push('ohne :has(): keine Regel gefunden, der Fall misst nichts'); if (ohne.schlecht.length || ohne.anteil < 40) f.push('ohne :has(): ' + (ohne.schlecht.join(', ') || 'das Gespräch bekommt nur ' + ohne.anteil + ' %'));
        const nachLina = await __seite.evaluate(() => __lf.anderes()); const ANDERES = '372 · 252 · 22px · 520px'; if (nachLina !== vorLina || vorLina !== ANDERES) f.push('die anderen Fenster im selben Rahmen haben eine andere Grösse: vor Lina ' + vorLina + ', nach Lina ' + nachLina + ' statt ' + ANDERES);
      } finally {
        await __seite.setViewportSize({ width: 412, height: 915 });
        await __seite.evaluate(() => { const a = __lf.alt; window.callAI = a.ai; window.sbIsLoggedIn = a.li; window.sbFetch = a.sf; gsI18n.t = a.t; window._gsLinaMsgs = a.msgs; window._gsLinaConvId = a.conv; window._gsLinaSending = false; try { localStorage.removeItem('gs_lina_verlauf'); } catch (_) {} try { closeModal('gs-nl-modal'); } catch (_) {} delete window.__lf; });
      }
      return f.length ? { ok: false, warum: f.slice(0, 9).join(' · ') } : { ok: true, info: 'Anteil des Gesprächs: ' + info.join(' · ') + ' · jeder Knopf frei und gross genug · 145 vor und nach der Antwort zu sehen' };
    },
  },
  {
    // Aufgabe 9: „Foto hinzufügen" antwortete bei eingebauten Rezepten (Bärlauch-Pesto) nur „Nur Cloud-Einträge können Fotos erhalten".
    name: 'E34 · Rezeptfoto: bei jedem Rezept, ohne Konto-Zwang auf dem Gerät — ohne Metadaten, nach dem Schliessen noch da, fremdes Konto sieht es nicht, ✕ entfernt es',
    lauf: async () => {
      const f = [];
      const jpeg = Buffer.from(await __seite.evaluate(() => { const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'); g.fillStyle = '#00a000'; g.fillRect(0, 0, 64, 64); return k.toDataURL('image/jpeg').split(',')[1]; }), 'base64');
      const exif = Buffer.concat([Buffer.from([0xff, 0xe1, 0x00, 0x1a]), Buffer.from('Exif\0\0GPSLat47.3769X'), Buffer.from([0, 0, 0, 0])]);
      const mitExif = Buffer.concat([jpeg.subarray(0, 2), exif, jpeg.subarray(2)]);
      const id = await __seite.evaluate(() => { window.__e34 = { admin: window.gsIsAdmin, toast: window.gsToast, saetze: [] }; __e34.person = window._gsPerson; window._gsPerson = () => null; window.gsIsAdmin = () => false; window.gsToast = (m) => { __e34.saetze.push(String((m && m.body) || m)); };
        const r = recipesData.find((x) => /b(ä|ae)rlauch/i.test(x.title) && !x._cloud_id); if (!r) return null; openRecipeDetail(r.id); return r.id; });
      if (!id) return { ok: false, warum: 'kein eingebautes Bärlauch-Rezept in den Daten' };
      const bilder = () => __seite.evaluate(() => [...document.querySelectorAll('#recipe-own-photos img')].map((i) => i.src));
      const warten = async (n) => { for (let i = 0; i < 40; i++) { const b = await bilder(); if (b.length === n) return b; await __seite.waitForTimeout(100); } return bilder(); };
      try {
        const knopf = await __seite.$('#recipe-detail-body button:has-text("Foto hinzufügen")');
        if (!knopf || !await knopf.isVisible()) return { ok: false, warum: 'ohne Admin-Rolle gibt es beim Bärlauch-Rezept keinen Knopf „Foto hinzufügen"' };
        const [wahl] = await Promise.all([__seite.waitForEvent('filechooser', { timeout: 3000 }).catch(() => null), knopf.click()]);
        if (!wahl) return { ok: false, warum: 'der Knopf öffnet keine Dateiwahl: ' + await __seite.evaluate(() => __e34.saetze.join(' | ')) };
        await wahl.setFiles({ name: 'pesto.jpg', mimeType: 'image/jpeg', buffer: mitExif });
        let b = await warten(1);
        if (b.length !== 1) return { ok: false, warum: 'nach der Wahl steht kein Foto beim Rezept: ' + await __seite.evaluate(() => __e34.saetze.join(' | ')) };
        const roh = Buffer.from(b[0].split(',')[1] || '', 'base64').toString('latin1');
        if (!/^data:image\/jpeg;base64,/.test(b[0]) || /Exif|GPSLat/.test(roh)) f.push('das gespeicherte Foto trägt noch Metadaten');
        if (!await __seite.evaluate(() => /Nur auf diesem Gerät/.test(document.getElementById('recipe-own-photos').textContent))) f.push('nirgends steht, dass das Foto nur auf dem Gerät liegt');
        await __seite.evaluate((i) => { closeModal('modal-recipe-detail'); openRecipeDetail(i); }, id); if ((await warten(1)).length !== 1) f.push('nach Schliessen und Öffnen ist das Foto weg');
        await __seite.evaluate((i) => { window._gsPerson = () => 'konto-a'; openRecipeDetail(i); }, id); await __seite.waitForTimeout(400);
        if ((await bilder()).length !== 1) f.push('ein Foto ohne Konto (ohne Anmeldung gemacht) verschwindet beim Anmelden');
        const [w2] = await Promise.all([__seite.waitForEvent('filechooser', { timeout: 3000 }), __seite.click('#recipe-detail-body button:has-text("Foto hinzufügen")')]); await w2.setFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: mitExif }); if ((await warten(2)).length !== 2) f.push('angemeldet lässt sich kein Foto dazulegen');
        await __seite.evaluate((i) => { window._gsPerson = () => 'konto-b'; openRecipeDetail(i); }, id); await __seite.waitForTimeout(400); if ((await warten(1)).length !== 1) f.push('Konto B sieht das Foto von Konto A');
        await __seite.evaluate((i) => { window._gsPerson = () => null; openRecipeDetail(i); }, id); await warten(1);
        await __seite.click('#recipe-own-photos button[aria-label="Foto entfernen"]'); await __seite.waitForTimeout(150);
        const ja = await __seite.$('#gs-confirm-ok'); if (ja) await ja.click();
        if ((await warten(0)).length !== 0) f.push('✕ entfernt das Foto nicht');
        await __seite.evaluate((i) => { closeModal('modal-recipe-detail'); openRecipeDetail(i); }, id); await __seite.waitForTimeout(400); if ((await bilder()).length) f.push('das entfernte Foto ist nach dem Öffnen wieder da');
      } finally { await __seite.evaluate(async () => { window.gsIsAdmin = __e34.admin; window.gsToast = __e34.toast; if (__e34.person) window._gsPerson = __e34.person; closeModal('modal-recipe-detail'); if (window.gsRezeptFotosLeeren) await gsRezeptFotosLeeren(); }); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true };
    },
  },
  {
    // Aufgabe 10: die Helligkeit kam allein aus den Bildpunkten einer Kamera, die selbst nachregelt; „Morgen/Abend/Nachtlicht“ waren feste Faktoren auf den Fensterpunkt.
    name: 'E35 · Lichtmessung: die Belichtung der Kamera zählt mit, sonst steht „sehr grob“ da; Kamerabild sichtbar; Skala passt zur Marke; 10 Punkte ohne erfundene Tageszeiten, Punkte überspringbar',
    lauf: async () => {
      const f = [], info = [];
      try {
        await __seite.evaluate(() => { const md = navigator.mediaDevices; window.__e35 = { gum: md.getUserMedia.bind(md), set: null, timer: [], toast: window.showProfileToast, xp: window.gsAddXP };
          window.showProfileToast = () => {}; window.gsAddXP = () => {}; localStorage.removeItem('gs_lux_calib_points'); localStorage.removeItem('gs_lux_calib');
          md.getUserMedia = async () => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); const mal = () => { g.fillStyle = 'rgb(118,118,118)'; g.fillRect(0, 0, 64, 48); }; mal(); __e35.timer.push(setInterval(mal, 50)); const st = c.captureStream(20), t = st.getVideoTracks()[0]; t.getSettings = () => Object.assign({}, __e35.set || {}); return st; };
          openLightMeter(); });
        const messen = async (set) => { await __seite.evaluate((x) => { __e35.set = x; window.__e35.lauf = startLightMeasurement(); }, set); await __seite.waitForTimeout(700);
          const sicht = await __seite.evaluate(() => [...document.querySelectorAll('#modal-light video')].some((v) => v.offsetWidth > 100 && v.offsetHeight > 60));
          await __seite.evaluate(() => __e35.lauf); return Object.assign({ sicht }, await __seite.evaluate(() => ({ lux: Number(document.getElementById('lux-value').textContent.replace(/[^\d]/g, '')), text: document.getElementById('light-result').textContent, video: document.querySelectorAll('#modal-light video').length }))); };
        const a = await messen({ exposureTime: 100, iso: 100 }), b = await messen({ exposureTime: 10, iso: 100 }), c = await messen(null);
        info.push('10 ms: ' + a.lux + ' · 1 ms: ' + b.lux + ' · ohne Daten: ' + c.lux);
        if (!a.sicht) f.push('während der Messung ist kein Kamerabild zu sehen'); if (a.video || c.video) f.push('nach der Messung steht das Kamerabild noch da');
        if (!(b.lux / a.lux > 8 && b.lux / a.lux < 12)) f.push('gleiches Grau bei zehnmal kürzerer Belichtung: ' + a.lux + ' → ' + b.lux + ' statt etwa zehnmal so viel');
        if (!/Belichtung/.test(a.text) || !/Schätzung/.test(a.text)) f.push('mit Belichtungsdaten fehlt der Satz, worauf die Zahl beruht'); if (!/[Ss]ehr grob/.test(c.text)) f.push('ohne Belichtungsdaten steht nicht da, dass die Zahl sehr grob ist');
        // Skala: die Marke für 500 Lux steht dort, wo „500“ steht
        const sk = await __seite.evaluate(() => [100, 500, 2000, 10000].map((n) => { displayLuxResult(n, ''); const t = document.querySelector('#modal-light [data-lux-strich="' + n + '"]'); return [n, document.getElementById('lux-marker').style.left, t && t.style.left]; }));
        sk.forEach(([n, m, t]) => { if (!t || Math.abs(parseFloat(m) - parseFloat(t)) > 0.6) f.push('die Marke für ' + n + ' Lux steht bei ' + m + ', der Strich bei ' + t); });
        // 10 Punkte
        const alt = await __seite.evaluate(() => { closeLightMeter(); __e35.set = { exposureTime: 100, iso: 100 }; gsLightPro10Open(); return document.getElementById('p10-step-title').textContent; });
        if (!/Schritt 1\/10/.test(alt)) f.push('die 10-Punkte-Messung beginnt nicht mit dem ersten Messpunkt: ' + alt);
        await __seite.evaluate(() => gsLightPro10Measure());
        await __seite.evaluate(async () => { gsLightPro10Next(); for (let i = 0; i < 12 && document.getElementById('p10-next-btn').textContent.indexOf('Speichern') < 0; i++) gsLightPro10Next(); });
        const e = await __seite.evaluate(() => ({ text: document.getElementById('modal-light-pro10').textContent, btn: document.getElementById('p10-next-btn').textContent }));
        if (!/Speichern/.test(e.btn)) f.push('Messpunkte lassen sich nicht überspringen');
        if (/Nacht|Morgen|Abend|interpol|Gleichmässigkeit: 100/i.test(e.text)) f.push('das Ergebnis behauptet Tageszeiten, die niemand gemessen hat');
        await __seite.evaluate(() => gsLightPro10Next());
        const g = await __seite.evaluate(() => JSON.parse(localStorage.getItem('gs_light_pro10_latest') || 'null'));
        if (!g || !(g.result.day > 0) || 'night' in g.result || 'morning' in g.result || 'confidence' in g.result) f.push('gespeichert: ' + JSON.stringify(g && g.result).slice(0, 200));
      } finally { await __seite.evaluate(() => { __e35.timer.forEach(clearInterval); navigator.mediaDevices.getUserMedia = __e35.gum; window.showProfileToast = __e35.toast; window.gsAddXP = __e35.xp; try { gsLightPro10Close(); closeLightMeter(); } catch (_) {} localStorage.removeItem('gs_light_pro10_latest'); try { displayLuxResult; } catch (_) {} }); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: info.join(' · ') };
    },
  },
];

(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 } });
  const p = await ctx.newPage(); __seite = p;
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.addInitScript(SEED);
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(4000);
  await p.evaluate(() => { document.documentElement.classList.remove('gs-preauth'); window.gsRequire = () => true; window.gsToast = () => {}; window.showProfileToast = () => {}; window.gsHaptic = () => {}; });
  console.log('\n=== nutzersicht_check — sagt die App, was stimmt, in der Sprache der Person?');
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
  console.log('  Grenze: ob ein Text VERSTAENDLICH ist, misst niemand — geprueft ist, was sich zaehlen laesst.');
  process.exitCode = kaputt ? 1 : 0;
})();
