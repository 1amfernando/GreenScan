// _scan_weg.js — „Gelöscht heisst gelöscht“ (v33.179). Ein `_` vorn heisst: Helfer. Die Fälle GL… laufen in scan_check.
// Die nachgebaute Cloud MERKT sich, was man ihr gibt, und verhält sich wie das Original: `user_scans` versteht die Bedingungen so, wie PostgREST sie liest (or/and,
// Anführungszeichen, context->>scan_id; was es nicht lesen kann, ist ein Fehler — die Formen sind am 25.12.2026 gegen den echten Server geprüft, nur lesend), jede
// Person sieht und löscht nur ihre Zeilen (RLS), eine abgewiesene Zeile ist „0 Zeilen, kein Fehler“, und der Speicher gibt nur den eigenen Ordner frei (live gelesen am 25.12.2026:
// `user_scans_delete_own` und „scan-images delete own“ gibt es, ein UPDATE auf `user_scans` nicht).
exports.helfer = function () {
  const nr = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), BASIS = SB_URL_DEFAULT.replace(/\/+$/, '') + '/storage/v1/object/public/scan-images/';
  const lies = (s) => {   // or=(…) → Funktion über eine Zeile
    let i = 0; const nein = (w) => { throw new Error('PGRST100: ' + w + ' an Stelle ' + i + ' von ' + s); };
    const roh = () => { let w = ''; if (s[i] === '"') { i++; while (s[i] !== '"') { if (i >= s.length) nein('" fehlt'); if (s[i] === '\\') i++; w += s[i++]; } i++; return w; } while (i < s.length && s[i] !== ',' && s[i] !== ')') { if (s[i] === '(' || s[i] === '"') nein('unzitiertes Zeichen'); w += s[i++]; } return w; };
    const liste = (lesen) => { if (s[i++] !== '(') nein('( erwartet'); const l = []; for (;;) { l.push(lesen()); const c = s[i++]; if (c === ')') return l; if (c !== ',') nein(', oder ) erwartet'); } };
    const eins = () => {
      for (const g of ['and', 'or']) if (s.startsWith(g + '(', i)) { i += g.length; const l = liste(eins); return g === 'and' ? (z) => l.every((f) => f(z)) : (z) => l.some((f) => f(z)); }
      const m = /^([a-z_]+(?:->>[a-z_]+)?)\.(not\.)?(?:(eq|gte|lte|in)\.|is\.null)/.exec(s.slice(i)); if (!m) nein('Feld oder Vergleich'); i += m[0].length; const op = m[3] || 'null', f = vergleich(m[1], op, op === 'in' ? liste(roh) : op === 'null' ? '' : roh());
      return !m[2] ? f : op === 'null' ? (z) => !f(z) : (z) => wert(z, m[1]) !== null && wert(z, m[1]) !== undefined && !f(z);   // wie in SQL: NOT über NULL ist nicht wahr
    };
    const l = liste(eins); if (i !== s.length) nein('Rest'); return l;
  };
  const SPALTEN = ['id', 'user_id', 'created_at', 'species_name', 'species_latin', 'category', 'confidence', 'toxicity', 'edible', 'thumb', 'context'];
  const wert = (z, sp) => { const [a, b] = sp.split('->>'); if (SPALTEN.indexOf(a) < 0) throw new Error('42703: column user_scans.' + a + ' does not exist'); return b ? (z[a] || {})[b] : z[a]; };
  const vergleich = (sp, op, w) => { wert({}, sp); return (z) => { const x = wert(z, sp), leer = x === null || x === undefined; if (op === 'null') return leer; if (leer) return false; return op === 'eq' ? String(x) === w : op === 'in' ? w.indexOf(String(x)) >= 0 : op === 'gte' ? Date.parse(x) >= Date.parse(w) : Date.parse(x) <= Date.parse(w); }; };
  const W = window.__wolke = {
    BASIS, nr, wart: (ms) => new Promise((r) => setTimeout(r, ms)),
    neu: (uid) => { Object.assign(W, { zeilen: [], fotos: {}, log: [], saetze: [], nein: {}, fotoNein: 0, halt: null, verlust: '', uhr: 0, netz: true, n: 0, A: uid, tab: {}, nachher: null }); localStorage.removeItem('gs_geloescht'); W.online(true); },
    online: (an) => { W.netz = an; Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => W.netz }); },
    zeile: (uid, name, vorSek, mehr) => { const z = Object.assign({ id: nr(++W.n), user_id: uid, created_at: new Date(Date.now() - vorSek * 1000).toISOString(), species_name: name, species_latin: null, category: 'wildpflanze', confidence: 90, toxicity: 0, edible: false, thumb: null, context: {} }, mehr); W.zeilen.push(z); return z; },
    kurz: (uid, name, vorSek) => W.zeile(uid, name, vorSek, { category: null, toxicity: null, edible: null, context: { description: 'x' } }),
    foto: (uid, datei) => { const p = uid + '/' + datei; W.fotos[p] = 1; return BASIS + p; },
    rufe: (m, tab) => W.log.filter((x) => x.m === m && x.tab === (tab || 'user_scans')),
    sb: async (pfad, o) => {
      const uid = _gsPersonJetzt(), m = String((o && o.method) || 'GET').toUpperCase(), [weg, frage] = String(pfad).split('?'), tab = weg.replace(/^\/rest\/v1\//, ''), e = { m, tab, pfad, uid }; W.log.push(e);
      if (W.halt) await W.halt(m, tab, pfad); if (_gsPersonJetzt() !== uid) return { data: null, error: { message: 'person_gewechselt', code: 'person_gewechselt', status: 0 } };
      if (!W.netz) return { data: null, error: { message: 'Keine Verbindung', status: 0 } }; if (tab !== 'user_scans') return { data: (m === 'GET' && W.tab[tab]) || [], error: null };
      if (W.nein[m]) return { data: null, error: { message: 'new row violates row-level security policy', status: W.nein[m] } };
      const zurueck = /return=representation/.test(((o && o.headers) || {}).Prefer || '');
      try {
        const p = new URLSearchParams(frage || ''), teile = [], sel = (p.get('select') || '*').split(',');
        p.forEach((v, k) => { if (k === 'or' || k === 'and') { const l = lies(v); teile.push(k === 'or' ? (z) => l.some((f) => f(z)) : (z) => l.every((f) => f(z))); } else if (['select', 'order', 'limit'].indexOf(k) < 0) { if (v === 'not.is.null') { wert({}, k); teile.push((z) => z[k] !== null && z[k] !== undefined); return; } const x = /^(eq|gte|lte|in)\.([\s\S]*)$/.exec(v); if (!x) throw new Error('PGRST100: ' + k + '=' + v); teile.push(vergleich(k, x[1], x[1] === 'in' ? (x[2].slice(1, -1).match(/"(?:[^"\\]|\\.)*"|[^,]+/g) || []).map((w) => w.replace(/^"|"$/g, '')) : x[2])); } });
        const zeig = (z) => { const r = {}; (sel[0] === '*' ? SPALTEN : sel).forEach((s) => { wert(z, s); r[s] = z[s]; }); return JSON.parse(JSON.stringify(r)); };
        if (m === 'POST') { const z = JSON.parse(o.body); if (!uid || z.user_id !== uid) return { data: null, error: { message: 'new row violates row-level security policy', status: 403 } }; const n = Object.assign({ created_at: new Date(Date.now() + W.uhr).toISOString() }, z, { id: nr(++W.n) }); W.zeilen.push(n); return { data: zurueck ? [zeig(n)] : null, error: null }; }
        let l = W.zeilen.filter((z) => z.user_id === uid && teile.every((f) => f(z)));   // RLS: nur die eigenen
        if (m === 'DELETE') { if (!teile.length) return { data: null, error: { message: 'DELETE requires a WHERE clause', status: 400 } }; W.zeilen = W.zeilen.filter((z) => l.indexOf(z) < 0); e.zeilen = l.map((z) => z.id); if (W.verlust === m) return { data: null, error: { message: 'Failed to fetch', status: 0 } }; if (W.nachher) { await W.nachher(m); if (_gsPersonJetzt() !== uid) return { data: null, error: { message: 'person_gewechselt', code: 'person_gewechselt', status: 0 } }; } return { data: zurueck ? l.map(zeig) : null, error: null }; }
        l = l.slice().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)); return { data: l.slice(0, Number(p.get('limit')) || 1000).map(zeig), error: null };
      } catch (x) { e.fehler = x.message; return { data: null, error: { message: x.message, status: 400 } }; }
    },
    // der Speicher: ein Objekt am Pfad, mehrere über `prefixes`. Was es nicht gibt, ist 400 mit „404“ im Rumpf (so antwortet er), was einem anderen gehört ebenso
    holen: async (url, o) => {
      const m = String((o && o.method) || 'GET').toUpperCase(), rest = String(url).split('/storage/v1/object/scan-images')[1], uid = _gsPersonJetzt(); if (rest === undefined || m !== 'DELETE') return new Response('{}', { status: 200 });
      const pfade = rest ? [rest.slice(1)] : JSON.parse(o.body).prefixes, e = { m, tab: 'foto', pfade, uid, auth: (o.headers || {}).Authorization || '' }; W.log.push(e);
      if (W.halt) await W.halt(m, 'foto'); if (!W.netz) throw new TypeError('Failed to fetch'); if (W.fotoNein) return new Response('{"message":"x"}', { status: W.fotoNein });
      const da = pfade.filter((p) => W.fotos[p] && p.indexOf(uid + '/') === 0); da.forEach((p) => { delete W.fotos[p]; }); e.weg = da;
      return !rest ? new Response(JSON.stringify(da.map((name) => ({ name }))), { status: 200 }) : da.length ? new Response('{"message":"Successfully deleted"}', { status: 200 }) : new Response('{"statusCode":"404","error":"not_found","message":"Object not found"}', { status: 400 });
    },
    // die App auf diese Cloud stellen; zurück kommt der Rückweg
    an: () => {
      const K = __ka, zurueck = K.merken(), alt = [window.gsToast, window.showProfileToast, window._gsFetch, window._gsFreshToken, window.gsUploadImage, userPrefs.scanHistory], uid = gsStore.get('gs_sb_uid', null), marken = localStorage.getItem('gs_geloescht');
      // Die App gleicht alle zwei Minuten von selbst ab und arbeitet alle fünf die Warteschlange ab. Fällt das in eine Lage, misst der Fall etwas anderes: Was er braucht, ruft er selbst
      window._gsConstantSyncSetup = window._gsAutoSyncSetup = true; [window._gsConstPullInterval, window._gsAutoSyncInterval].forEach(clearInterval);
      W.neu(uid); W.B = 'uid-B'; userPrefs.scanHistory = true;
      window.gsScanPersistToCloud = K.echt('async function gsScanPersistToCloud(r) {'); window.sbFetch = W.sb; window._gsFetch = W.holen; window.sbIsLoggedIn = () => !!gsStore.get('gs_sb_uid', null); window.gsConfirmModal = async (x) => { W.frage = x; return true; };
      const satz = (a) => { W.saetze.push(typeof a === 'string' ? a : [a.title, a.body].filter(Boolean).join(' — ')); }; window.showProfileToast = satz; window.gsToast = satz;
      window.gsUploadImage = async (b, bucket, ext, schluessel) => { const wer = _gsPersonJetzt(); if (W.halt) await W.halt('POST', 'foto'); if (!W.netz || _gsPersonJetzt() !== wer) return null; return W.foto(wer, (schluessel ? W.dateiname(schluessel) : 'f' + (++W.n)) + '.jpg'); };
      W.hochEcht = alt[4]; try { delete window.__scanWegMerk; _gsScanWegMerk = { sid: Object.create(null), zeile: Object.create(null) }; } catch (_) {}
      const frist = [GS_SCAN_WEG_MS, GS_SCAN_LOS_MS]; return async () => { [GS_SCAN_WEG_MS, GS_SCAN_LOS_MS] = frist; delete navigator.onLine; W.halt = null; try { await W.leeren(); } catch (_) {} gsStore.set('gs_sb_uid', uid); if (marken === null) localStorage.removeItem('gs_geloescht'); else localStorage.setItem('gs_geloescht', marken); [window.gsToast, window.showProfileToast, window._gsFetch, window._gsFreshToken, window.gsUploadImage, userPrefs.scanHistory] = alt; zurueck(); };
    },
    satz: (re) => W.saetze.some((s) => re.test(s)),
    neustart: () => { _gsScanWegMerk = { sid: Object.create(null), zeile: Object.create(null) }; if (typeof _gsScanOben === 'object') for (const k in _gsScanOben) delete _gsScanOben[k]; },
    frisch: async () => { W.neu(W.A); await W.leeren(); W.neustart(); __ka.lege([], [], []); },
    kopie: (z, mehr) => Object.assign({ ts: Date.parse(z.created_at), name: z.species_name, latin: z.species_latin || '', emoji: '🌿', conf: z.confidence, category: z.category || '', tox: z.toxicity, edible: !!z.edible, warning: '', photoUrl: z.thumb || '', context: z.context || {}, _cloud: true }, mehr),   // so legte die App bis v33.178 eine Zeile aus der Cloud ab
    stand: (h) => (h || W.verlauf()).map((x) => (x.id || '-') + ':' + (x._zeilen || []).map((z) => +z.slice(-3)).sort((a, b) => a - b).join('+')).join(' '),
    // den Eintrag löschen, auf den `wahl` zeigt, und zurückgeben, was gefragt und gesagt wurde
    loesch: async (wahl) => { const v = W.verlauf(), i = v.findIndex(wahl); if (i < 0) return { frage: 'NICHT DA', satz: 'NICHT DA' }; W.saetze.length = 0; W.frage = null; await gsScanHistDelete('h_' + i, _gsScanKennung(v[i])); await W.wart(50); return { frage: (W.frage || {}).message || '', satz: W.gesagt() }; },
    dateiname: (k) => { let h = 2166136261; for (const c of String(k)) { h ^= c.charCodeAt(0); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; } return 'k' + h.toString(36) + '_' + String(k).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16); },   // wie gsUploadImage; GL13 hält beide gegeneinander
    // Die App stellt nebenher eigene Anfragen und sagt eigene Sätze (Zeitgeber): gezählt wird nur, was zu Scans gehört
    gesagt: () => W.saetze.filter((s) => /elösch|Scan|Cloud/.test(s)).join(), eigene: () => W.log.filter((x) => x.tab === 'user_scans' || x.tab === 'foto'),
    db: () => new Promise((r, j) => { const q = indexedDB.open('gs_offline'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); }),
    lager: async (st) => { const db = await W.db(); return new Promise((r, j) => { const q = db.transaction(st).objectStore(st).getAll(); q.onsuccess = () => { db.close(); r(q.result); }; q.onerror = () => j(q.error); }); },
    leeren: async () => { const db = await W.db(); await new Promise((r) => { const tx = db.transaction(['pending_scans', 'pending_sync'], 'readwrite'); tx.objectStore('pending_scans').clear(); tx.objectStore('pending_sync').clear(); tx.oncomplete = r; }); db.close(); },
    flush: async () => { for (let n = 0; window._gsFlushing && n < 1000; n++) await W.wart(10); await window.gsFlushOfflineQueue(true); await W.wart(30); },   // läuft schon eine, kehrte diese sofort um
    // eine andere Person meldet sich an diesem Gerät an — über das echte Abmelden
    wechsel: (uid) => { gsOnLogout(); try { localStorage.removeItem('gs_sb_uid'); } catch (_) {} if (uid) gsStore.set('gs_sb_uid', uid); },
    // ein Scan wie aus dem Scanner: Eintrag im Verlauf und Hochladen, beides mit derselben Kennung
    scan: (id, name, mehr) => { const r = Object.assign({ _scanId: id, name, latin: 'Zzzus ' + name.toLowerCase().replace(/[^a-z]/g, ''), category: 'wildpflanze', confidence: 90, toxicity: 0, edible: false, alternatives: [], description: 'x', _photoB64: 'QUJD' }, mehr); gsAddScanHistory({ id, name: r.name, latin: r.latin, conf: r.confidence, category: r.category, emoji: '🌿', tox: 0, ts: Date.now() }); return { r, los: gsScanPersistToCloud(r) }; },
    marken: () => (__ka.les('gs_geloescht') || {}).gs_scan_history || {},
    verlauf: () => (__ka.les('gs_scan_history') || []), namen: () => W.verlauf().map((h) => h.name).join('|'),
    knopf: (name) => { renderScanHistFull(); const i = [...document.querySelectorAll('#scan-history-list [onclick*="gsScanHistDelete("]')].find((b) => (b.closest('[class]') || b).parentElement.textContent.indexOf(name) >= 0 || (b.parentElement.parentElement || b).textContent.indexOf(name) >= 0); return i || null; },
  };
};

exports.faelle = [
  {
    name: 'GL1 · Ein Scan ist EINE Zeile in der Cloud und EIN Eintrag im Verlauf: ab 95 % keine zweite, kurze Zeile mehr — und „gespeichert!“ steht erst nach der Antwort da',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [];
      try {
        K.lege([], [], []); switchTab('scanner'); let los = null; W.halt = (m, tab) => m === 'POST' && tab === 'user_scans' ? new Promise((r) => { los = r; }) : null;
        const zeig = (name, konf) => { window._gsCurrentScanId = ''; showScanResult({ name, latin: 'Zzzus ' + name.slice(4).toLowerCase(), category: 'wildpflanze', confidence: konf, toxicity: 0, edible: false, alternatives: [], description: 'x' }); };
        zeig('Zzz Sicherkraut', 97); await K.bis(() => los, 4000); await K.warte(400);
        if (!los) return { ok: false, warum: 'es geht gar keine Zeile hinaus — der Fall misst nichts' };
        const frueh = W.saetze.filter((x) => /Sicherkraut.*gespeichert/.test(x)); if (frueh.length) f.push('„' + frueh[0] + '“ steht da, bevor die Cloud geantwortet hat'); W.halt = null; los(); await K.bis(() => W.satz(/gespeichert!/), 2000); await K.warte(100);
        if (!W.satz(/Zzz Sicherkraut \(97%\) gespeichert!/)) f.push('nach der Antwort fehlt der Satz: ' + W.saetze.join(' / '));
        const z = W.zeilen.filter((x) => x.species_name === 'Zzz Sicherkraut'), h = W.verlauf().find((x) => x.name === 'Zzz Sicherkraut') || {};
        if (z.length !== 1) f.push(z.length + ' Zeilen für einen Scan'); if (!(z[0] || {}).context || z[0].context.scan_id !== h.id) f.push('die Zeile trägt nicht die Kennung des Eintrags'); if ((h._zeilen || []).join() !== (z[0] || {}).id) f.push('der Eintrag kennt seine Zeile nicht: ' + h._zeilen);
        if (!h._kennung) f.push('der Eintrag sagt nicht, dass seine Zeile die Kennung trägt');
        const liste = () => _gsBuildScanHistList().filter((x) => x.name === 'Zzz Sicherkraut').length; if (liste() !== 1) f.push('vor dem Abgleich steht er ' + liste() + '-mal im Verlauf');
        const zahl = (id) => document.getElementById(id).textContent, zeilen = String(_gsBuildScanHistList().length); gsUpdateHomeScanStat(); const kachel = zahl('stat-scans'); gsUpdateMoreStats(); if (kachel !== zeilen || zahl('stat-scans') !== zeilen || zahl('more-scan-count') !== zeilen) f.push('die Liste zeigt ' + zeilen + ', die Startseite sagt ' + kachel + ', „Mehr“ sagt ' + zahl('more-scan-count'));
        await gsLoadCloudScans(); if (liste() !== 1 || W.verlauf().length !== 1) f.push('nach dem Abgleich ' + liste() + '-mal (' + W.verlauf().length + ' Einträge)'); const h2 = W.verlauf()[0]; if (h2.id !== h.id) f.push('nach dem Abgleich ist die Kennung weg');
        // Die Cloud sagt Nein: kein „gespeichert!“, sondern der ehrliche Satz
        W.saetze.length = 0; W.nein.POST = 500; zeig('Zzz Ablehnkraut', 98); await K.bis(() => W.saetze.length, 3000); await K.warte(150);
        if (!W.satz(/Lokal gespeichert — nicht in der Cloud/) || W.satz(/gespeichert!/)) f.push('abgelehnt: „' + W.saetze.join(' / ') + '“');
        // ohne Empfang: ein Satz, nicht zwei, die sich widersprechen
        W.saetze.length = 0; W.nein = {}; W.online(false); zeig('Zzz Waldkraut', 99); await K.bis(() => W.saetze.length, 3000); await K.warte(400);
        const sa = W.saetze.filter((x) => !/^\+\d+ XP/.test(x)); if (sa.length !== 1 || !/^Offline gespeichert/.test(sa[0])) f.push('ohne Empfang: „' + sa.join(' / ') + '“');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '1 Zeile, 1 Eintrag, dieselbe Kennung · „gespeichert!“ erst nach dem Ja · abgelehnt und ohne Empfang: je ein ehrlicher Satz' };
    },
  },
  {
    name: 'GL2 · Der Abgleich erkennt einen Scan an dem, was eindeutig ist: Kennung, Nummer der Zeile, Foto, genauer Zeitpunkt. Gleicher Name in derselben Minute belegt nichts — so eine Zeile bekommt keine zweite Karte, aber sie gehört niemandem',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [];
      let zahl = 0; const lage = async (was, verlauf, zeilen, soll) => {
        zahl++; W.zeilen = []; zeilen(); K.lege(typeof verlauf === 'function' ? verlauf(W.zeilen.map((z) => Date.parse(z.created_at))) : verlauf, [], []); let h;
        for (const mal of ['', ', beim zweiten Abgleich']) { await gsLoadCloudScans(); h = W.verlauf(); const ist = h.map((x) => (x.id || '-') + ':' + (x._zeilen || []).map((z) => +z.slice(-3)).sort().join('+')).sort().join(' '); if (ist !== soll) { f.push(was + mal + ': „' + ist + '“ statt „' + soll + '“'); break; } }
        return h;
      };
      try {
        const s = (id, name, vorSek, mehr) => Object.assign(K.scan(id, name, 'Zzzus x', 0), { ts: Date.now() - vorSek * 1000 }, mehr), A = W.A, n = () => { W.n = 0; };
        const bisMinute = (Date.now() / 1000) % 60 + 60;   // so viele Sekunden zurück liegt eine volle Minute
        const uf0 = W.foto(A, 'min.jpg'); n(); await lage('über die Minutengrenze', [s('a', 'Eibe', bisMinute + 8, { photoUrl: uf0 })], () => W.zeile(A, 'Eibe', bisMinute - 4, { thumb: uf0 }), 'a:1');
        n(); await lage('über die Minutengrenze, ohne Foto: nur eine Vermutung', [s('a', 'Eibe', bisMinute + 8)], () => W.zeile(A, 'Eibe', bisMinute - 4), 'a:');
        n(); let h = await lage('mit der alten kurzen Zeile', [s('a', 'Eibe', 100, { note: 'am Bach', photoUrl: uf0 })], () => { W.zeile(A, 'Eibe', 88, { thumb: uf0 }); W.kurz(A, 'Eibe', 98); }, 'a:1+2'); if ((h[0] || {}).note !== 'am Bach') f.push('die Notiz geht beim Abgleich verloren');
        n(); h = await lage('schon doppelt: Eintrag und zwei Kopien', (t) => [s('a', 'Eibe', 100, { photoUrl: uf0 }), s(undefined, 'Eibe', 0, { ts: t[0], _cloud: true, note: 'an der Kopie' }), s(undefined, 'Eibe', 0, { ts: t[1], _cloud: true })], () => { W.zeile(A, 'Eibe', 88, { thumb: uf0 }); W.kurz(A, 'Eibe', 98); }, 'a:1+2'); if ((h[0] || {}).note !== 'an der Kopie') f.push('eine Notiz an der Kopie geht verloren');
        n(); await lage('neues Gerät', [], () => { W.zeile(A, 'Eibe', 88); W.kurz(A, 'Eibe', 98); }, '-:1+2');
        n(); await lage('zwei echte in einer Minute, neu', [s('b', 'Eibe', 90), s('a', 'Eibe', 100)], () => { W.zeile(A, 'Eibe', 95, { context: { scan_id: 'a' } }); W.zeile(A, 'Eibe', 86, { context: { scan_id: 'b' } }); }, 'a:1 b:2');
        n(); await lage('zwei echte in einer Minute, von früher', [s('b', 'Eibe', 90), s('a', 'Eibe', 100)], () => { W.zeile(A, 'Eibe', 95); W.zeile(A, 'Eibe', 86); }, 'a: b:');
        n(); await lage('zwei echte von früher, dieses Gerät kennt nur einen', [s('a', 'Eibe', 100)], () => { W.zeile(A, 'Eibe', 95); W.zeile(A, 'Eibe', 86); }, '-:2 a:');
        n(); await lage('gleiche Minute, aber die Zeile zeigt ein Foto, das der Eintrag nicht kennt', [s('a', 'Eibe', 100)], () => W.zeile(A, 'Eibe', 95, { thumb: uf0 }), '-:1 a:');
        n(); await lage('gleiche Minute, andere Sicherheit', [s('a', 'Eibe', 100, { conf: 71 })], () => W.zeile(A, 'Eibe', 95), '-:1 a:');
        n(); await lage('gleiche Minute, anderes Latein', [s('a', 'Eibe', 100)], () => W.zeile(A, 'Eibe', 95, { species_latin: 'Taxus baccata' }), '-:1 a:');
        n(); await lage('eine kurze Zeile mit anderer Sicherheit gehört zu einem anderen Scan', [], () => { W.zeile(A, 'Eibe', 88); Object.assign(W.kurz(A, 'Eibe', 98), { confidence: 97 }); }, '-:1 -:2');
        n(); await lage('eine kurze Zeile neben einer mit Kennung: seit v33.179 schreibt ein Scan nur noch eine', [], () => { W.zeile(A, 'Eibe', 88, { context: { scan_id: 'dort' } }); W.kurz(A, 'Eibe', 98); }, '-:1 -:2');
        n(); await lage('dasselbe Foto, aber eine andere Kennung', [s('a', 'Eibe', 100, { photoUrl: uf0 })], () => W.zeile(A, 'Eibe', 95, { thumb: uf0, context: { scan_id: 'dort' } }), '-:1 a:');
        n(); await lage('dasselbe Foto, aber seine Zeile trägt seine Kennung, und diese hat keine', [s('a', 'Eibe', 100, { photoUrl: uf0, _kennung: 1 })], () => W.zeile(A, 'Eibe', 95, { thumb: uf0 }), '-:1 a:');
        n(); await lage('schon abgeglichen: Seine Kennung steht im Kontext', [s('a', 'Eibe', 100, { _cloud: true, context: { scan_id: 'a' } })], () => W.zeile(A, 'Eibe', 95), '-:1 a:');
        const uf2 = W.foto(A, 'neu.jpg'); n(); await lage('das Foto am Eintrag hat eine neue Adresse: Die Nummer hält die beiden zusammen', [s('a', 'Eibe', 9000, { photoUrl: uf2, _zeilen: [W.nr(1)] })], () => W.zeile(A, 'Eibe', 60, { thumb: uf0 }), 'a:1');
        n(); await lage('seine Zeile ist älter, als der Abgleich zurückreicht: Die Nummer bleibt', [s('a', 'Eibe', 9000, { _zeilen: [W.nr(77)] })], () => W.zeile(A, 'Ahorn', 60), '-:1 a:77');
        n(); await lage('er kennt bisher nur seine kurze Zeile', [s('a', 'Eibe', 100, { _zeilen: [W.nr(2)] })], () => { W.zeile(A, 'Eibe', 88); W.kurz(A, 'Eibe', 98); }, 'a:1+2');
        for (const vorn of [true, false]) { n(); const ea = s('a', 'Eibe', 100, { _zeilen: [W.nr(1), W.nr(4)] }), eb = s('b', 'Eibe', 90, { _zeilen: [W.nr(3), W.nr(2)] }); await lage('zwei Scans derselben Art in einer Minute, jeder kennt die kurze Zeile des anderen, und die Zeilen des ersten gibt es nicht mehr' + (vorn ? '' : ' (umgekehrt)'), vorn ? [ea, eb] : [eb, ea], () => { W.zeile(A, 'Eibe', 96); W.kurz(A, 'Eibe', 98); W.zeile(A, 'Eibe', 86); W.kurz(A, 'Eibe', 88); W.zeilen.splice(0, 2); }, 'a:1 b:2+3+4'); }
        n(); await lage('ein Scan bekam einmal die kurze Zeile eines anderen, und seine eigene volle holt der Abgleich nicht mehr: Die volle des anderen bekommt er deshalb nicht', [s('b', 'Eibe', 9000, { _zeilen: [W.nr(77), W.nr(2)] })], () => { W.zeile(A, 'Eibe', 88); W.kurz(A, 'Eibe', 98); }, '-:1+2 b:77');
        n(); await lage('eine Nummer, deren Zeile einem anderen gehört', [s('a', 'Eibe', 100, { _zeilen: [W.nr(1)] })], () => W.zeile(A, 'Eibe', 95, { context: { scan_id: 'dort' } }), '-:1 a:');
        n(); await lage('eine Kopie, deren Zeile weg ist, neben der Zeile eines anderen Scans, dreissig Sekunden daneben: Nur der genaue Zeitpunkt zählt', (t) => [s(undefined, 'Eibe', 0, { ts: t[0] - 30000, _cloud: true })], () => W.zeile(A, 'Eibe', 60, { thumb: uf0 }), '-: -:1');
        n(); await lage('zwei Zeilen zeigen sein Foto, weil beim Hochladen die Antwort verloren ging: Beide sind seine', [s('a', 'Eibe', 100, { photoUrl: uf0 })], () => { W.zeile(A, 'Eibe', 60, { thumb: uf0 }); W.zeile(A, 'Eibe', 95, { thumb: uf0 }); }, 'a:1+2');
        n(); await lage('zwei Zeilen zeigen dasselbe Foto wie der Eintrag, Stunden später: Das Foto gehört nur ihm, also beide', [s('a', 'Eibe', 9000, { photoUrl: uf0 })], () => { W.zeile(A, 'Eibe', 95, { thumb: uf0 }); W.zeile(A, 'Eibe', 60, { thumb: uf0 }); }, 'a:1+2');
        n(); await lage('zwei Zeilen zeigen dasselbe Foto, tragen aber zwei Namen: Welche seine ist, sagt nur die Zeit', [s('a', 'Eibe', 100, { photoUrl: uf0 })], () => { W.zeile(A, 'Eibe', 95, { thumb: uf0 }); W.zeile(A, 'Weisstanne', 60, { thumb: uf0 }); }, '-:2 a:1');
        n(); await lage('er hat seine Zeile (am Foto erkannt), und eine zweite aus derselben Minute ist ein anderer Scan', [s('a', 'Eibe', 100, { photoUrl: uf0 })], () => { W.zeile(A, 'Eibe', 95, { thumb: uf0 }); W.zeile(A, 'Eibe', 90); }, '-:2 a:1');
        n(); await lage('er kennt seine Zeile (älter als der Abgleich), und eine aus derselben Minute ist ein anderer Scan', [s('a', 'Eibe', 100, { _zeilen: [W.nr(77)] })], () => W.zeile(A, 'Eibe', 95), '-:1 a:77');
        n(); await lage('schon einmal abgeglichen, ohne Foto: der genaue Zeitpunkt', (t) => [s('a', 'Eibe', 0, { ts: t[0], _cloud: true })], () => { W.zeile(A, 'Eibe', 88); W.kurz(A, 'Eibe', 98); }, 'a:1+2');
        n(); await lage('zwei echte, einer noch nicht oben', [s('b', 'Eibe', 90), s('a', 'Eibe', 100)], () => W.zeile(A, 'Eibe', 95, { context: { scan_id: 'a' } }), 'a:1 b:');
        n(); await lage('Stunden später hochgeladen', [s('a', 'Eibe', 9000)], () => W.zeile(A, 'Eibe', 60, { context: { scan_id: 'a' } }), 'a:1');
        const uf = W.foto(A, 'spaet.jpg'); n(); await lage('Stunden später hochgeladen, von früher: nur das Foto verrät es', [s('a', 'Eibe', 9000, { photoUrl: uf })], () => W.zeile(A, 'Eibe', 60, { thumb: uf }), 'a:1');
        n(); await lage('ein Scan von einem anderen Gerät in derselben Minute', [s('a', 'Eibe', 100)], () => W.zeile(A, 'Eibe', 95, { context: { scan_id: 'dort' } }), '-:1 a:');
        n(); await lage('ein Scan von heute, der nie oben ankam, neben einer Zeile ohne Kennung', [s('a', 'Eibe', 100, { _kennung: 1 })], () => W.zeile(A, 'Eibe', 95), '-:1 a:');
        n(); h = await lage('umbenannt', [s('a', 'Weisstanne', 100, { ki_name: 'Eibe', geaendert: true, latin: 'Abies alba' })], () => W.zeile(A, 'Eibe', 92, { species_latin: 'Taxus baccata' }), 'a:'); if ((h[0] || {}).name !== 'Weisstanne') f.push('umbenannt: Der Eintrag heisst wieder „' + (h[0] || {}).name + '“');
        n(); await lage('eine andere Person', [s('a', 'Eibe', 100)], () => W.zeile(W.B, 'Eibe', 95), 'a:');
        // die Kartei zählt zwei Aufnahmen, die je eine eigene Zeile haben, als zwei
        n(); await lage('Kartei', [s('b', 'Eibe', 90), s('a', 'Eibe', 100)], () => { W.zeile(A, 'Eibe', 95, { context: { scan_id: 'a' } }); W.zeile(A, 'Eibe', 86, { context: { scan_id: 'b' } }); }, 'a:1 b:2');
        const karte = (K.auf().find((k) => k.name === 'Eibe') || {}).text || ''; if (!/\b2\b/.test(karte)) f.push('die Kartei zählt zwei Scans nicht als zwei: „' + karte + '“'); closeScanHistoryFull();
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: zahl + ' Lagen, je zweimal abgeglichen: ein Scan, ein Eintrag — zwei Scans, zwei Einträge — was nur vermutet ist, trägt keine Nummer' };
    },
  },
  {
    name: 'GL3 · Löschen räumt die Zeile und das Foto in der Cloud, genau diese: Jede Anfrage nennt die Person UND die Zeile; ein zweiter eigener Scan, die Zeilen und die Fotos einer anderen Person bleiben',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [];
      try {
        const A = W.A, B = W.B, s = (id, name, vorSek, mehr) => Object.assign(K.scan(id, name, 'Zzzus x', 0), { ts: Date.now() - vorSek * 1000 }, mehr);
        const u1 = W.foto(A, '1_a.jpg'), u2 = W.foto(A, '2_b.jpg'), ub = W.foto(B, '1_a.jpg'); W.foto(A, 'wuchsform_x.jpg');
        W.zeile(A, 'Eibe', 90, { thumb: u1, context: { scan_id: 'a' } }); W.zeile(A, 'Eibe', 80, { thumb: u2, context: { scan_id: 'b' } }); W.zeile(B, 'Eibe', 90, { thumb: ub, context: { scan_id: 'a' } });
        K.lege([s('b', 'Eibe', 85, { photoUrl: u2 }), s('a', 'Eibe', 95, { photoUrl: u1 })], [K.art('31', 'Eibe', 'Zzzus x', { scan_id: 'a', foto: u1 })], []); await gsLoadCloudScans(); W.log.length = 0;
        const zeile = _gsBuildScanHistList().find((x) => x.name === 'Eibe' && x.kennung === 'ia'); if (!zeile) return { ok: false, warum: 'die Zeile von Scan a steht nicht in der Liste' };
        // Zwischen dem Zeichnen der Liste und dem Tippen kommt ein Scan dazu, und noch einer, während die Rückfrage offen ist: Die Stellen stimmen nicht mehr
        gsAddScanHistory(K.scan('neu1', 'Linde', 'Tilia', 0)); window.gsConfirmModal = async (x) => { W.frage = x; gsAddScanHistory(K.scan('neu2', 'Linde', 'Tilia', 0)); return true; }; await gsScanHistDelete(zeile.uid, zeile.kennung);
        if (W.namen() !== 'Linde|Linde|Eibe' || W.verlauf()[2].id !== 'b') f.push('im Verlauf bleibt „' + W.namen() + '“ (' + W.verlauf().map((h) => h.id) + ')');
        if (W.zeilen.map((z) => z.user_id === B ? 'B' : +z.id.slice(-3)).join() !== '2,B') f.push('in der Cloud bleiben die Zeilen ' + W.zeilen.map((z) => (z.user_id === B ? 'B' : 'A') + +z.id.slice(-3)));
        if (Object.keys(W.fotos).sort().join() !== [A + '/2_b.jpg', A + '/wuchsform_x.jpg', B + '/1_a.jpg'].sort().join()) f.push('im Speicher bleiben ' + Object.keys(W.fotos).join(', '));
        const d = W.rufe('DELETE'), p = W.rufe('DELETE', 'foto'); if (d.length !== 1) f.push(d.length + ' DELETE für einen Scan'); if (p.length !== 1 || p[0].pfade.join() !== A + '/1_a.jpg') f.push('Foto-DELETE: ' + JSON.stringify(p.map((x) => x.pfade)));
        W.log.filter((x) => x.tab === 'user_scans').forEach((x) => { if (x.pfad.indexOf('user_id=eq.' + A) < 0) f.push(x.m + ' ohne die Person: ' + x.pfad.slice(0, 90)); }); if (d[0] && !/[?&]id=in\.\([0-9a-f-]{36}\)/.test(d[0].pfad)) f.push('das DELETE nennt keine Zeile: ' + d[0].pfad);
        if (document.getElementById('stat-scans').textContent !== '3') f.push('hinter dem Fenster zählt die Startseite ' + document.getElementById('stat-scans').textContent + ' Scans statt 3');
        if (W.gesagt() !== 'Scan gelöscht') f.push('gesagt: „' + W.saetze.join(' / ') + '“'); if (!/hier und in der Cloud, samt Foto/.test(W.frage.message) || W.frage.kind !== 'danger') f.push('gefragt: „' + W.frage.message + '“');
        const an = (K.les('gs_confirmed_species') || [])[0] || {}; if (an.scan_id !== 'b' || an.foto !== u2) f.push('die Art zeigt auf „' + an.scan_id + '“ mit dem Foto ' + String(an.foto).split('/').pop() + ' statt auf den Scan, der bleibt');
        await gsLoadCloudScans(); if (W.verlauf().some((h) => h.id === 'a') || W.verlauf().length !== 3) f.push('nach dem nächsten Abgleich: ' + W.verlauf().map((h) => h.name + '/' + h.id));
        // ein Scan von früher (ohne Kennung in der Cloud), mit seiner kurzen Zeile: beide gehen, der Nachbar bleibt
        W.zeilen = []; const ua = W.foto(A, '3_alt.jpg'), v = W.zeile(A, 'Föhre', 88, { thumb: ua }), k = W.kurz(A, 'Föhre', 98), nb = W.zeile(A, 'Föhre', 60, { context: { scan_id: 'nachbar' } }); K.lege([s('alt', 'Föhre', 100, { photoUrl: ua })], [], []); W.log.length = 0; await gsScanHistDelete('h_0', 'ialt');
        if (W.zeilen.map((z) => z.id).join() !== nb.id || W.fotos[A + '/3_alt.jpg']) f.push('alter Scan: Es bleiben ' + W.zeilen.length + ' Zeilen (' + [v, k, nb].map((z) => W.zeilen.indexOf(z) >= 0) + '), Foto ' + !!W.fotos[A + '/3_alt.jpg']);
        W.zeilen = []; K.lege([s('fr', 'Föhre', 100, { photoUrl: ub })], [], []); W.log.length = 0; await gsScanHistDelete('h_0', 'ifr'); if (W.rufe('DELETE', 'foto').length) f.push('es will ein Foto aus einem fremden Ordner löschen: ' + W.rufe('DELETE', 'foto')[0].pfade);
        // Der Nachbar von früher, und dieses Gerät kennt seine Zeile noch nicht: Der gelöschte Scan war nie oben, also geht keine. Eine Kopie von früher IST ihre Zeile: Sie geht mit Zeile und Foto, der Eintrag daneben bleibt. Kennt der Eintrag aber das Foto, gehört die Zeile ihm, und die Kopie geht allein
        window.gsConfirmModal = async (x) => { W.frage = x; return true; }; W.zeilen = []; W.zeile(A, 'Föhre', 55); K.lege([s('zwei', 'Föhre', 60), s('nie', 'Föhre', 100)], [], []); await gsScanHistDelete('h_1', 'inie'); if (W.zeilen.length !== 1 || W.namen() !== 'Föhre') f.push('der Nachbar verliert seine Zeile (' + W.zeilen.length + ' Zeilen, Verlauf „' + W.namen() + '“)');
        W.zeilen = []; const uk = W.foto(A, '7_k.jpg'), kz = W.zeile(A, 'Föhre', 55, { thumb: uk }); K.lege([s(undefined, 'Föhre', 0, { ts: Date.parse(kz.created_at), _cloud: true, photoUrl: uk }), s('echt', 'Föhre', 60, { conf: 71 })], [], []); await gsScanHistDelete('h_0', _gsScanKennung(W.verlauf()[0])); if (W.zeilen.length || W.fotos[A + '/7_k.jpg'] || W.verlauf().map((x) => x.id).join() !== 'echt') f.push('eine Kopie gelöscht: ' + W.zeilen.length + ' Zeilen, Foto ' + !!W.fotos[A + '/7_k.jpg'] + ', im Verlauf ' + W.verlauf().map((x) => x.id));
        const uk2 = W.foto(A, '7_k.jpg'), kz2 = W.zeile(A, 'Föhre', 55, { thumb: uk2 }); K.lege([s(undefined, 'Föhre', 0, { ts: Date.parse(kz2.created_at), _cloud: true, photoUrl: uk2 }), s('echt', 'Föhre', 60, { photoUrl: uk2 })], [], []); await gsScanHistDelete('h_0', _gsScanKennung(W.verlauf()[0])); if (W.zeilen.length !== 1 || !W.fotos[A + '/7_k.jpg'] || W.verlauf().map((x) => x.id).join() !== 'echt') f.push('eine Kopie neben ihrem Eintrag gelöscht: ' + W.zeilen.length + ' Zeilen, Foto ' + !!W.fotos[A + '/7_k.jpg'] + ', im Verlauf ' + W.verlauf().map((x) => x.id));
        // eine Art, die die App aus diesem Scan gelernt hat: Ihre Karte geht mit, und die Frage sagt es — sonst stünde der Scan gleich wieder in der Liste
        K.lege([s('einz', 'Zzz Einzelkraut', 50)], [K.art('51', 'Zzz Einzelkraut', 'Zzzus x', { scan_id: 'einz' })], []); await gsScanHistDelete('h_0', 'ieinz'); if (_gsBuildScanHistList().length || (K.les('gs_confirmed_species') || []).length || _gsEigeneArtZu('Zzz Einzelkraut', 'Zzzus x')) f.push('die gelernte Art bleibt stehen'); if (!/Auch ihre Karte geht/.test(W.frage.message)) f.push('die Frage verschweigt, dass die Karte geht: „' + W.frage.message + '“');
        // … ausser es gibt einen zweiten Scan dieser Art, von einem anderen Gerät (hier ohne `id`) oder von früher (ganz ohne Kennung): Dann bleibt sie und gehört zu ihm
        for (const [was, mehr, soll] of [['von einem anderen Gerät', { context: { scan_id: 'dort' } }, 'dort'], ['von früher', {}, undefined]]) {
          W.zeilen = []; K.lege([s('hier', 'Zzz Doppelkraut', 50), s(undefined, 'Zzz Doppelkraut', 4000, Object.assign({ _cloud: true }, mehr))], [K.art('63', 'Zzz Doppelkraut', 'Zzzus x', { scan_id: 'hier' })], []); await gsScanHistDelete('h_0', 'ihier'); const c = (K.les('gs_confirmed_species') || [])[0];
          if (!c || c.scan_id !== soll || _gsBuildScanHistList().length !== 1 || /Auch ihre Karte geht/.test(W.frage.message)) f.push('ein zweiter Scan ' + was + ': ' + (c ? 'Die Art zeigt auf „' + c.scan_id + '“, ' + _gsBuildScanHistList().length + ' Zeilen im Verlauf' : 'Die Art ist weg') + ', gefragt „' + W.frage.message + '“');
        }
        // In der Liste der bestätigten Arten stehen von früher auch blosse Namen: Sie bleiben, wenn ein Scan geht — und ihre eigene Zeile lässt sich löschen
        const fr = ['Urtica dioica', K.art('61', 'Zzz Einzelkraut', 'Zzzus x', { scan_id: 'einz' }), 'Bellis perennis', K.art('62', 'Linde', 'Tilia')]; W.zeilen = []; K.lege([s('einz', 'Zzz Einzelkraut', 50)], fr, []); await gsScanHistDelete('h_0', 'ieinz'); const da = () => (K.les('gs_confirmed_species') || []).map((x) => x.name || x).join('|'); if (da() !== 'Urtica dioica|Bellis perennis|Linde') f.push('ein Scan gelöscht, bestätigte Arten danach: „' + da() + '“');
        const bp = _gsBuildScanHistList().find((x) => x.name === 'Bellis perennis') || {}; await gsScanHistDelete(bp.uid || 'c_9', bp.kennung); if (da() !== 'Urtica dioica|Linde') f.push('ein blosser Name von früher lässt sich nicht löschen: „' + da() + '“');
        // Ein Scan von heute, der nie oben ankam, neben einer Zeile ohne Kennung (ein zweites Gerät mit älterer Fassung): gleicher Name, Sekunden daneben. Sie ist nicht seine
        W.zeilen = []; const uf = W.foto(A, '8_f.jpg'); W.zeile(A, 'Eibe', 5, { thumb: uf }); K.lege([], [], []); W.nein = { POST: 500 }; await W.scan('nur', 'Eibe', { _photoB64: '' }).los; W.nein = {}; await gsScanHistDelete('h_0', 'inur'); if (W.zeilen.length !== 1 || !W.fotos[A + '/8_f.jpg'] || W.namen()) f.push('nie hochgeladen, gelöscht: Die fremde Zeile ' + (W.zeilen.length ? 'bleibt' : 'geht mit') + ', Foto ' + !!W.fotos[A + '/8_f.jpg'] + ', Verlauf „' + W.namen() + '“'); if (!/^Scan gelöscht/.test(W.saetze[W.saetze.length - 1])) f.push('nie hochgeladen: gesagt „' + W.saetze[W.saetze.length - 1] + '“');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '1 DELETE mit Person und Zeile, 1 Foto mit genauem Pfad · Nachbar, Wuchsform-Foto und alles von B bleiben · alter Scan: volle und kurze Zeile' };
    },
  },
  {
    name: 'GL4 · Sagt der Server Nein, ist der Scan nicht gelöscht: Er bleibt stehen, das Foto bleibt, und der Satz sagt es — „war schon weg“ ist kein Nein, und ein Foto, das nicht geht, wird nachgeholt',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [];
      try {
        const A = W.A, u = W.foto(A, '1_a.jpg'), lege = () => { W.zeilen = []; W.saetze.length = 0; W.log.length = 0; W.zeile(A, 'Eibe', 90, { thumb: u, context: { scan_id: 'a' } }); K.lege([Object.assign(K.scan('a', 'Eibe', 'Taxus', 1.6), { photoUrl: u })], [], []); };
        for (const [m, st] of [['DELETE', 403], ['DELETE', 500], ['GET', 401]]) {
          lege(); W.nein = { [m]: st }; await gsScanHistDelete('h_0', 'ia');
          if (W.namen() !== 'Eibe' || W.zeilen.length !== 1 || !W.fotos[A + '/1_a.jpg']) f.push(m + ' ' + st + ': Verlauf „' + W.namen() + '“, ' + W.zeilen.length + ' Zeilen, Foto ' + !!W.fotos[A + '/1_a.jpg']);
          if (W.saetze.length !== 1 || !/^Nicht gelöscht — .+ Der Scan bleibt stehen\.$/.test(W.saetze[0]) || W.satz(/Scan gelöscht/)) f.push(m + ' ' + st + ' sagt „' + W.saetze.join(' / ') + '“'); if ((await W.lager('pending_sync')).length) f.push(m + ' ' + st + ' legt einen Auftrag an');
        }
        // im Scan selbst gelöscht: Auch dort bleibt die Ansicht stehen
        lege(); W.nein = { DELETE: 403 }; openScanHistoryDetail(0); await K.warte(60); await gsScanHistoryDelete(0, 'ia'); if (!document.getElementById('scan-detail-modal')) f.push('nicht gelöscht, aber die Ansicht des Scans ist zu'); closeScanDetail(); await K.warte(60);
        // „war schon weg“: 0 Zeilen, 404 beim Foto — bei einem Scan, dessen Zeile seine Kennung trüge
        W.nein = {}; lege(); K.lege([Object.assign(W.verlauf()[0], { _kennung: 1 })], [], []); W.zeilen = []; delete W.fotos[A + '/1_a.jpg']; await gsScanHistDelete('h_0', 'ia'); if (W.namen() || W.gesagt() !== 'Scan gelöscht') f.push('schon weg: Verlauf „' + W.namen() + '“, gesagt „' + W.saetze.join(' / ') + '“');
        // die Zeile geht, das Foto nicht: gesagt, gemerkt, nachgeholt
        W.foto(A, '1_a.jpg'); lege(); W.fotoNein = 503; await gsScanHistDelete('h_0', 'ia'); if (W.zeilen.length || W.namen()) f.push('die Zeile blieb stehen'); if (!W.satz(/Das Foto liegt noch in der Cloud\. Ich entferne es, sobald es geht/)) f.push('Foto bleibt: „' + W.saetze.join(' / ') + '“');
        await W.flush(); if ((await W.lager('pending_sync')).length !== 1) f.push('ein Nachholen, das wieder scheitert, wirft den Auftrag weg'); W.fotoNein = 0; W.log.length = 0; await W.flush();
        if (W.fotos[A + '/1_a.jpg'] || (await W.lager('pending_sync')).length || W.rufe('DELETE').length) f.push('Nachholen: Foto ' + !!W.fotos[A + '/1_a.jpg'] + ', Aufträge ' + (await W.lager('pending_sync')).length + ', Zeilen-DELETE ' + W.rufe('DELETE').length);
        // Der Gerätespeicher ist voll: Der Eintrag steht noch, das wird gesagt — und das Foto, das nur die Zeile kannte, bleibt nicht vergessen liegen
        W.foto(A, '1_a.jpg'); lege(); K.lege([K.scan('a', 'Eibe', 'Taxus', 1.6)], [], []); const echt = localStorage.setItem; localStorage.setItem = function (k, v) { return k === 'gs_scan_history' ? false : echt.call(localStorage, k, v); }; try { await gsScanHistDelete('h_0', 'ia'); } finally { localStorage.setItem = echt; }
        if (W.namen() !== 'Eibe' || !W.satz(/^Auf diesem Gerät nicht gelöscht — Der Gerätespeicher ist voll\.$/)) f.push('voller Speicher: Verlauf „' + W.namen() + '“, gesagt „' + W.saetze.join(' / ') + '“'); await W.flush(); if (W.fotos[A + '/1_a.jpg'] || (await W.lager('pending_sync')).length) f.push('voller Speicher: Das Foto bleibt liegen');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '403 · 500 · 401: nichts gelöscht und gesagt · schon weg: gelöscht · Foto scheitert: gesagt und nachgeholt' };
    },
  },
  {
    name: 'GL5 · Ohne Empfang gelöscht: hier sofort weg, und das bleibt so — auch nach einem Abgleich; die Cloud folgt mit genau EINEM DELETE, und nur unter dem Konto, das gelöscht hat',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [];
      try {
        const A = W.A, B = W.B, u = W.foto(A, '1_a.jpg'), ub = W.foto(B, '9_b.jpg'); W.zeile(A, 'Eibe', 90, { thumb: u, context: { scan_id: 'a' } }); W.zeile(A, 'Linde', 70, { context: { scan_id: 'l' } }); W.zeile(B, 'Eibe', 90, { thumb: ub, context: { scan_id: 'a' } });
        K.lege([Object.assign(K.scan('a', 'Eibe', 'Taxus', 1.6), { photoUrl: u })], [], []); await gsLoadCloudScans(); W.log.length = 0; W.online(false); await gsScanHistDelete('h_1', 'ia');
        if (W.namen() !== 'Linde') f.push('ohne Empfang bleibt „' + W.namen() + '“'); if (!/sofort, in der Cloud samt Foto, sobald du wieder Empfang hast/.test(W.frage.message)) f.push('gefragt: „' + W.frage.message + '“'); if (W.gesagt() !== 'Hier gelöscht — In der Cloud lösche ich ihn, sobald du wieder Empfang hast.') f.push('gesagt: „' + W.saetze.join(' / ') + '“'); if (W.eigene().length) f.push('ohne Empfang gingen ' + W.eigene().length + ' Anfragen hinaus');
        // die App wurde neu geladen (nichts mehr im Arbeitsspeicher), Empfang ist da, der Abgleich ist schneller als das Nachholen
        _gsScanWegMerk = { sid: Object.create(null), zeile: Object.create(null) }; W.online(true); await gsLoadCloudScans(); if (W.namen() !== 'Linde') f.push('der Abgleich bringt ihn zurück: „' + W.namen() + '“');
        // B an demselben Gerät: Der Auftrag von A wartet, B sieht nichts davon und verliert nichts
        W.wechsel(B); await W.flush(); await gsLoadCloudScans(); if (W.rufe('DELETE').length || W.rufe('DELETE', 'foto').length) f.push('B führt den Auftrag von A aus'); if (W.namen() !== 'Eibe') f.push('B sieht „' + W.namen() + '“ statt der eigenen Eibe'); if ((await W.lager('pending_sync')).length !== 1) f.push('nach dem Wechsel sind ' + (await W.lager('pending_sync')).length + ' Aufträge da statt 1');
        // A kommt zurück
        W.wechsel(A); W.log.length = 0; W.saetze.length = 0; await W.flush(); await W.flush(); const d = W.rufe('DELETE'); if (d.length !== 1 || d[0].uid !== A || d[0].pfad.indexOf('user_id=eq.' + A) < 0) f.push(d.length + ' DELETE nach der Rückkehr von A');
        if (W.zeilen.map((z) => (z.user_id === A ? 'A' : 'B') + z.species_name).sort().join() !== 'ALinde,BEibe') f.push('in der Cloud: ' + W.zeilen.map((z) => (z.user_id === A ? 'A' : 'B') + z.species_name)); if (W.fotos[A + '/1_a.jpg'] || !W.fotos[B + '/9_b.jpg']) f.push('Fotos: ' + Object.keys(W.fotos)); if ((await W.lager('pending_sync')).length) f.push('der Auftrag bleibt liegen'); await gsLoadCloudScans(); if (W.namen() !== 'Linde') f.push('danach steht da: „' + W.namen() + '“');
        // Der Auftrag lässt sich nicht merken (IndexedDB bricht beim Festschreiben ab, weil das Gerät voll ist: kein `error`, nur `abort`): nichts gelöscht, und gesagt
        W.online(false); W.saetze.length = 0; const add = IDBObjectStore.prototype.add; IDBObjectStore.prototype.add = function () { const q = add.apply(this, arguments), tx = this.transaction; q.addEventListener('success', () => tx.abort()); return q; };
        try { await Promise.race([gsScanHistDelete('h_0', _gsScanKennung(W.verlauf()[0])), K.warte(3000)]); } finally { IDBObjectStore.prototype.add = add; } if (W.namen() !== 'Linde' || !W.satz(/^Nicht gelöscht — Kein Empfang, und dieses Gerät konnte sich den Auftrag/)) f.push('Auftrag nicht gemerkt: Verlauf „' + W.namen() + '“, gesagt „' + W.saetze.join(' / ') + '“'); W.online(true);
        // Der Server lehnt den Auftrag endgültig ab: gesagt, und der Scan steht wieder da; ist er nur überlastet, wartet der Auftrag
        const la = K.art('64', 'Linde', 'Zzzus linde', { scan_id: 'l' }); localStorage.setItem('gs_confirmed_species', JSON.stringify([la])); W.online(false); await gsScanHistDelete('h_0', _gsScanKennung(W.verlauf()[0])); W.online(true); if (!W.marken().l || !W.marken()[la.id]) return { ok: false, warum: 'Aufbau: Marken ' + Object.keys(W.marken()) }; W.nein = { DELETE: 503 }; await W.flush(); if ((await W.lager('pending_sync')).length !== 1) f.push('ein überlasteter Server wirft den Auftrag weg'); W.saetze.length = 0; W.nein = { DELETE: 403 }; await W.flush();
        if (!W.satz(/^In der Cloud nicht gelöscht — .+ Mit dem nächsten Abgleich steht der Scan wieder im Verlauf\.$/) || (await W.lager('pending_sync')).length) f.push('endgültig abgelehnt: „' + W.saetze.join(' / ') + '“'); W.nein = {}; await gsLoadCloudScans(); if (W.namen() !== 'Linde' || W.marken().l || W.marken()[la.id]) f.push('abgelehnt, aber nach dem Abgleich steht da „' + W.namen() + '“, Marken ' + !!W.marken().l + '/' + !!W.marken()[la.id]);
        // Abgemeldet, während das Löschen unterwegs ist: Die Zeile ist weg, und das Foto, das nur sie kannte, wartet auf A
        for (const wo of ['Zeile', 'Foto']) {
          W.neu(A); W.zeile(A, 'Eibe', 90, { thumb: W.foto(A, '4_z.jpg'), context: { scan_id: 'z' } }); K.lege([K.scan('z', 'Eibe', 'Taxus', 1.6)], [], []); if (wo === 'Zeile') W.nachher = () => { W.nachher = null; W.wechsel(B); }; else W.halt = (m, tab, pfad) => { if (/thumb=in/.test(pfad || '')) { W.halt = null; W.wechsel(B); } };
          await gsScanHistDelete('h_0', 'iz'); await W.flush(); if (_gsPersonJetzt() !== B || W.zeilen.length || W.rufe('DELETE', 'foto').length) return { ok: false, warum: 'Aufbau (' + wo + '): ' + W.zeilen.length + ' Zeilen, ' + W.rufe('DELETE', 'foto').length + ' Foto-DELETE unter B' };
          W.wechsel(A); await W.flush(); if (Object.keys(W.fotos).length || (await W.lager('pending_sync')).length) f.push('abgemeldet beim Löschen (' + wo + '): ' + Object.keys(W.fotos).length + ' Foto bleibt liegen, ' + (await W.lager('pending_sync')).length + ' Aufträge');
        }
        // Ein alter Scan, dessen Zeile dieses Gerät nicht kennt, ohne Empfang gelöscht: Sobald der Auftrag sie findet, trägt sie die Marke für die anderen Geräte
        W.neu(A); const ub5 = W.foto(A, '5_buche.jpg'), az = W.zeile(A, 'Buche', 55, { thumb: ub5 }); K.lege([K.scan('buche', 'Buche', '', 1, { photoUrl: ub5 })], [], []); W.online(false); await gsScanHistDelete('h_0', 'ibuche'); W.online(true); if (W.marken()[az.id]) return { ok: false, warum: 'Aufbau: Die Zeile ist schon markiert' }; await W.flush(); if (W.zeilen.length || !W.marken()[az.id] || !W.marken().buche) f.push('alter Scan ohne Empfang: ' + W.zeilen.length + ' Zeilen, Marken ' + Object.keys(W.marken()));
        // Das automatische Cloud-Backup (beim Start, auf einem neuen Gerät) ist älter als das Löschen: Es bringt nichts zurück, was eine Marke trägt — auch keinen Scan, der nie in der Cloud war, und nicht die Art dazu („Ahorn“ ist von früher: seine Karte nennt keinen Scan). Alles andere schon
        W.neu(A); W.zeile(A, 'Eibe', 90, { context: { scan_id: 'weg' } }); const st = { scan_history: [K.scan('nie', 'Ahorn', 'Acer', 1), Object.assign(K.scan('weg', 'Eibe', 'Taxus', 1.5), { _zeilen: [W.nr(1)] }), Object.assign(K.scan(undefined, 'Linde', 'Tilia', 80), { _cloud: true, _zeilen: [W.nr(7)] }), K.scan('hier', 'Föhre', 'Pinus', 90)], confirmed_species: [K.art('71', 'Eibe', 'Taxus', { scan_id: 'weg' }), K.art('72', 'Föhre', 'Pinus', { scan_id: 'hier' }), K.art('73', 'Ahorn', 'Acer', { scannedAt: new Date(Date.now() - 60000).toISOString() })] }; st.state = { confirmed_species: st.confirmed_species };
        const kopie = () => JSON.parse(JSON.stringify(st)), arten = () => (K.les('gs_confirmed_species') || []).map((x) => x.name).join('|'); K.lege(kopie().scan_history, kopie().confirmed_species, []); await gsScanHistDelete('h_1', 'iweg'); await gsScanHistDelete('h_0', 'inie'); if (W.namen() !== 'Linde|Föhre' || arten() !== 'Föhre') return { ok: false, warum: 'Aufbau: „' + W.namen() + '“, Arten „' + arten() + '“' };
        K.lege([], [], []); await gsSnapshotRestore({ still: true, st: kopie() }); if (W.namen() !== 'Linde|Föhre' || arten() !== 'Föhre') f.push('das automatische Backup bringt „' + W.namen() + '“ zurück, Arten „' + arten() + '“');
        // Von Hand wiederhergestellt, kommt alles, und es bleibt — auch wenn die Marken von einem Gerät stammen, dessen Uhr fünf Minuten vorgeht
        const mk = K.les('gs_geloescht'); Object.keys(mk.gs_scan_history).forEach((k) => { mk.gs_scan_history[k] = Date.now() + 300000; }); localStorage.setItem('gs_geloescht', JSON.stringify(mk));
        K.lege([], [], []); await K.warte(5); await gsSnapshotRestore({ st: kopie() }); await gsLoadCloudScans(); if (W.verlauf().length !== 4 || arten() !== 'Eibe|Föhre|Ahorn') f.push('von Hand wiederhergestellt, nach dem Abgleich: „' + W.namen() + '“, Arten „' + arten() + '“');
        // Und es bleibt auch, wenn man sich ab- und wieder anmeldet: Das nächste automatische Backup trägt, was von Hand zurückkam; die Marken von vorher gelten dafür nicht mehr
        const neu = JSON.stringify({ scan_history: W.verlauf(), confirmed_species: K.les('gs_confirmed_species'), state: { confirmed_species: K.les('gs_confirmed_species') } }); K.lege([], [], []); await gsSnapshotRestore({ still: true, st: JSON.parse(neu) }); if (W.verlauf().length !== 4 || arten() !== 'Eibe|Föhre|Ahorn') f.push('von Hand wiederhergestellt, dann neu angemeldet: „' + W.namen() + '“, Arten „' + arten() + '“');
        // Mehr Marken, als die Liste trägt, alle im selben Augenblick gesetzt: Zwei Geräte behalten dieselben, sonst schickten sie sie einander endlos, gleich in welcher Reihenfolge sie kamen
        const viele = Array.from({ length: GS_GELOESCHT_MAX + 20 }, (_, i) => ['m' + i, Date.now()]), rest = (l) => Object.keys(_gsGeloeschtBereinigen({ gs_scan_history: Object.fromEntries(l) }).gs_scan_history || {}).sort().join(); if (rest(viele) !== rest(viele.slice().reverse())) f.push('an der Grenze der Liste behalten zwei Geräte verschiedene Marken');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'kein Zurück durch den Abgleich · B: 0 Löschungen, eigener Scan da · A: genau 1 DELETE und 1 Foto · 503 wartet, 403 wird gesagt · das automatische Backup bringt ihn nicht zurück' };
    },
  },
  {
    name: 'GL6 · Gelöscht, bevor er oben ist: Ein wartender Scan geht nie hinaus, und was während des Hochladens gelöscht wird, hinterlässt weder Zeile noch Foto',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [];
      try {
        const A = W.A; K.lege([], [], []);
        // 1 · ohne Empfang gemacht, ohne Empfang gelöscht: Der zweite derselben Art bleibt
        W.online(false); await W.scan('w1', 'Waldkraut').los; await W.scan('w2', 'Waldkraut').los; if ((await W.lager('pending_scans')).length !== 2) return { ok: false, warum: 'die Scans warten nicht in der Warteschlange' }; W.saetze.length = 0;
        await gsScanHistDelete('h_1', 'iw1'); if (W.gesagt() !== 'Scan gelöscht') f.push('gesagt: „' + W.saetze.join(' / ') + '“'); _gsScanWegMerk = { sid: Object.create(null), zeile: Object.create(null) }; /* die App wurde neu geladen */ W.online(true); W.log.length = 0; await W.flush(); await K.warte(60);
        if (W.zeilen.map((z) => z.context.scan_id).join() !== 'w2' || W.rufe('POST').length !== 1) f.push('hinaus gingen ' + W.rufe('POST').length + ' Scans, oben steht: ' + W.zeilen.map((z) => z.context.scan_id)); if (Object.keys(W.fotos).length !== 1) f.push(Object.keys(W.fotos).length + ' Fotos oben');
        // 2 · zwei Scans derselben Art ohne Empfang: jeder sein Foto (bis v33.178 dieselbe Datei)
        W.neu(A); K.lege([], [], []); W.online(false); await W.scan('p1', 'Moorkraut').los; await W.scan('p2', 'Moorkraut').los; W.online(true); await W.flush(); await K.warte(60); const t = W.zeilen.map((z) => z.thumb); if (t.length !== 2 || !t[0] || t[0] === t[1] || Object.keys(W.fotos).length !== 2) f.push('zwei Scans, Fotos: ' + t.map((x) => String(x).split('/').pop()));
        await gsScanHistDelete('h_1', 'ip1'); if (Object.keys(W.fotos).length !== 1 || !W.verlauf()[0] || W.BASIS + Object.keys(W.fotos)[0] !== W.verlauf()[0].photoUrl) f.push('das Löschen des einen nimmt dem anderen das Foto');
        // … und die alten, die sich eine Datei teilen: Das Foto bleibt, solange ein anderer Scan es zeigt, hier oder nur in der Cloud
        for (const hier of [true, false]) {
          W.neu(A); const uk = W.foto(A, 'k9f3a_scanMoorkraut.jpg'), z2 = W.zeile(A, 'Moorkraut', 60, { thumb: uk }), z1 = W.zeile(A, 'Moorkraut', 3000, { thumb: uk }); K.lege(hier ? [W.kopie(z2), W.kopie(z1)] : [W.kopie(z1)], [], []); await W.loesch((x) => x.ts === Date.parse(z1.created_at));
          if (!Object.keys(W.fotos).length || W.zeilen.length !== 1 || !W.satz(/^Scan gelöscht — Das Foto bleibt: /)) f.push('geteilte Datei (' + (hier ? 'hier' : 'nur in der Cloud') + '): ' + Object.keys(W.fotos).length + ' Fotos, ' + W.zeilen.length + ' Zeilen, gesagt „' + W.saetze.join(' / ') + '“');
        }
        // … und eine eigene Pflanze, die das Foto des Scans trägt, behält es
        W.neu(A); const up = W.foto(A, '5_p.jpg'), pf = localStorage.getItem('ps_myplants'); W.zeile(A, 'Topfkraut', 60, { thumb: up, context: { scan_id: 'tp' } }); K.lege([Object.assign(K.scan('tp', 'Topfkraut', '', 1), { photoUrl: up })], [], []); localStorage.setItem('ps_myplants', JSON.stringify([{ id: 'pz', name: 'Topfkraut', photo: up }]));
        try { await gsScanHistDelete('h_0', 'itp'); } finally { if (pf === null) localStorage.removeItem('ps_myplants'); else localStorage.setItem('ps_myplants', pf); } if (!W.fotos[A + '/5_p.jpg'] || W.zeilen.length || !W.satz(/^Scan gelöscht — Das Foto bleibt: /)) f.push('Foto einer eigenen Pflanze: ' + !!W.fotos[A + '/5_p.jpg'] + ', ' + W.zeilen.length + ' Zeilen, gesagt „' + W.saetze.join(' / ') + '“');
        // 3 · während sein Foto hochlädt; 4 · während seine Zeile entsteht — einmal rechtzeitig fertig, einmal erst nach der Geduld des Löschens
        for (const [wo, geduld] of [['foto', 15000], ['user_scans', 15000], ['foto', 60], ['user_scans', 60]]) {
          W.neu(A); GS_SCAN_LOS_MS = geduld; K.lege([], [], []); let los = null; W.halt = (m, tab) => m === 'POST' && tab === wo ? new Promise((r) => { los = r; }) : null; const id = 'h-' + wo + geduld, x = W.scan(id, 'Eilkraut'); await K.bis(() => los, 2000); if (!los) return { ok: false, warum: 'das Hochladen hängt nicht (' + wo + ') — der Fall misst nichts' };
          const weg = gsScanHistDelete('h_0', 'i' + id); await K.warte(geduld < 100 ? 250 : 60); W.halt = null; los(); await weg; await x.los; await K.warte(60);
          if (W.zeilen.length || Object.keys(W.fotos).length || W.namen()) f.push('gelöscht während ' + wo + ' (Geduld ' + geduld + '): ' + W.zeilen.length + ' Zeilen, ' + Object.keys(W.fotos).length + ' Fotos, Verlauf „' + W.namen() + '“'); if (!W.satz(/^Scan gelöscht$/)) f.push(wo + ': gesagt „' + W.saetze.join(' / ') + '“');
        }
        // … und der Empfang kommt eben zurück: Die Frage nach der Zeile ist unterwegs, da lädt das Nachholen den Scan hoch, und erst danach kommt die Antwort „keine Zeile“
        for (const alle of [false, true]) {
          W.neu(A); await W.leeren(); _gsScanWegMerk = { sid: Object.create(null), zeile: Object.create(null) }; K.lege([], [], []); W.online(false); const sp = 'spaet' + alle; await W.scan(sp, 'Eilkraut').los; W.online(true); let los = null; const sb = window.sbFetch;
          window.sbFetch = async (p, o) => { const a = await sb(p, o); if (!los && /user_scans\?.*(?:scan_id|limit=1000)/.test(decodeURIComponent(p)) && (!o || o.method === 'GET')) await new Promise((r) => { los = r; }); return a; };   // die Antwort ist gerechnet, aber noch unterwegs
          const weg = alle ? gsScanHistDeleteAll() : gsScanHistDelete('h_0', 'i' + sp); await K.bis(() => los, 2000); if (!los) { window.sbFetch = sb; return { ok: false, warum: 'die Frage nach der Zeile hängt nicht — der Fall misst nichts' }; } await W.flush(); await K.warte(40); const oben = W.zeilen.length + '/' + Object.keys(W.fotos).length; if (oben !== '1/1') { window.sbFetch = sb; return { ok: false, warum: 'Aufbau: Während der Frage kommen ' + oben + ' Zeilen/Fotos hinauf' }; }
          los(); await weg; await K.warte(60); window.sbFetch = sb; if (W.zeilen.length || Object.keys(W.fotos).length || W.namen()) f.push('oben angekommen, während ' + (alle ? '„Alle löschen“' : 'das Löschen') + ' fragte: ' + W.zeilen.length + ' Zeilen, ' + Object.keys(W.fotos).length + ' Fotos, Verlauf „' + W.namen() + '“'); if ((await W.lager('pending_sync')).length) f.push('… und ein Auftrag bleibt liegen');
        }
        // … aber nur für den, der gerade geht: X ging in dieser Sitzung hinauf und wurde ohne Empfang gelöscht, sein Auftrag wartet. Wer Y löscht, fragt nicht nach X und hört nichts von ihm
        W.neu(A); await W.leeren(); _gsScanWegMerk = { sid: Object.create(null), zeile: Object.create(null) }; K.lege([], [], []); await W.scan('xa', 'Xkraut').los; await W.scan('ya', 'Ykraut').los; const zx = W.zeilen.find((z) => z.context.scan_id === 'xa'); if (!zx || W.zeilen.length !== 2) return { ok: false, warum: 'Aufbau: X und Y sind nicht oben' };
        W.online(false); await gsScanHistDelete('h_1', 'ixa'); W.online(true); W.log.length = 0; W.saetze.length = 0; await gsScanHistDelete('h_0', 'iya'); await K.warte(40); if (W.zeilen.map((z) => z.id).join() !== zx.id || W.rufe('DELETE').some((d) => (d.pfad.split('&id=in.')[1] || '').indexOf(zx.id) >= 0) || W.gesagt() !== 'Scan gelöscht') f.push('beim Löschen von Y geht es auch um X: ' + W.zeilen.length + ' Zeilen, gesagt „' + W.saetze.join(' / ') + '“'); await W.flush(); if (W.zeilen.length) f.push('der wartende Auftrag für X räumt nicht');
        // 5 · ein Nachtrag nach dem Löschen (Vorschaubild, nachgeholtes Foto) bringt nichts zurück
        gsAddScanHistory({ id: 'laengst-weg', thumb: 'data:image/gif;base64,R0lGOD' }); if (W.verlauf().length) f.push('ein Vorschaubild legt einen Eintrag ohne Namen an');
        W.neu(A); K.lege([K.scan('nf', 'Nachkraut', '', 5, { photo: K.bild(), _needsPhotoSync: true })], [], []); let hoch = null; W.halt = (m, tab) => m === 'POST' && tab === 'foto' ? new Promise((r) => { hoch = r; }) : null; const nach = gsRetryPhotoUploads(); await K.bis(() => hoch, 2000); if (!hoch) return { ok: false, warum: 'das Nachholen hängt nicht — der Fall misst nichts' }; await gsScanHistDelete('h_0', 'inf'); W.halt = null; hoch(); await nach; await K.warte(80); if (Object.keys(W.fotos).length || W.namen()) f.push('gelöscht während des Nachholens: ' + Object.keys(W.fotos).length + ' Fotos bleiben');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'wartender Scan: nie oben · zwei gleiche ohne Empfang: zwei Fotos · geteilte Datei von früher und das Foto einer Pflanze bleiben · mitten im Hochladen gelöscht, viermal, und zweimal knapp danach: 0 Zeilen, 0 Fotos · Nachträge: nichts' };
    },
  },
  {
    name: 'GL7 · „Alle löschen“ heisst alle der eigenen, auch die, die dieses Gerät nicht kennt — ohne Empfang bis zu diesem Augenblick: Was danach gescannt wird, bleibt',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [];
      try {
        const A = W.A, B = W.B, fuelle = () => { W.zeilen = []; W.fotos = {}; W.log.length = 0; W.saetze.length = 0; for (let i = 0; i < 4; i++) W.zeile(A, 'Kraut ' + i, 5000 + i, { thumb: W.foto(A, i + '_x.jpg'), context: { scan_id: 's' + i } }); W.zeile(B, 'Eibe', 90, { thumb: W.foto(B, '0_x.jpg') }); W.foto(A, 'wuchsform_x.jpg'); K.lege([K.scan('s0', 'Kraut 0', '', 84)], [K.art('41', 'Kraut 0', '')], []); };
        const wartet = () => window.gsQueueOffline('scan', { name: 'Wartekraut', _scanId: 'wart', _fotoUrl: W.foto(A, '9_x.jpg') });   // sein Foto ist schon oben, nur die Zeile fehlt noch
        let t = 0; W.halt = (m) => { if (m !== 'DELETE' || t) return null; t = Date.now(); return K.warte(25); }; fuelle(); await wartet(); await gsScanHistDeleteAll(); W.halt = null; if (!t || !(W.marken().alle <= t)) f.push('die Marke trägt nicht die Zeit des Tippens, sondern ' + (W.marken().alle - t) + ' ms nach der Anfrage');
        const d = W.rufe('DELETE'); if ((await W.lager('pending_scans')).length) f.push('ein wartender Scan überlebt „Alle löschen“'); if (W.namen() || (K.les('gs_confirmed_species') || []).length || W.zeilen.length !== 1 || W.zeilen[0].user_id !== B) f.push('es bleiben ' + W.zeilen.length + ' Zeilen, Verlauf „' + W.namen() + '“');
        if (d.length !== 1 || d[0].pfad.indexOf('user_id=eq.' + A) < 0) f.push(d.length + ' DELETE'); if (Object.keys(W.fotos).sort().join() !== [A + '/wuchsform_x.jpg', B + '/0_x.jpg'].sort().join()) f.push('Fotos: ' + Object.keys(W.fotos)); const p = W.rufe('DELETE', 'foto'); if (p.length !== 1 || p[0].pfade.length !== 5) f.push('Foto-DELETE: ' + JSON.stringify(p.map((x) => x.pfade.length)));
        if (W.gesagt() !== 'Alle Scans gelöscht' || !/^Sie verschwinden hier und in der Cloud, samt Fotos\. Das gilt auch für ältere, die dieses Gerät nicht mehr zeigt\. /.test(W.frage.message) || W.frage.title !== 'ALLE Scans löschen?') f.push('gefragt „' + W.frage.message + '“, gesagt „' + W.saetze.join(' / ') + '“');
        // abgelehnt: nichts gelöscht
        fuelle(); W.nein = { DELETE: 403 }; await gsScanHistDeleteAll(); if (W.namen() !== 'Kraut 0' || !W.satz(/^Nicht gelöscht — .+ Die Scans bleiben stehen\.$/)) f.push('abgelehnt: Verlauf „' + W.namen() + '“, gesagt „' + W.saetze.join(' / ') + '“'); W.nein = {};
        // ohne Empfang, dann ein neuer Scan, dann Empfang
        fuelle(); await wartet(); W.online(false); await gsScanHistDeleteAll(); await K.warte(30); await W.scan('neu', 'Neukraut').los; W.online(true); const a = (await W.lager('pending_sync'))[0].data; if (Math.abs(Date.parse(a.bis) - Date.now()) > 5000) f.push('der Auftrag gilt bis ' + a.bis); W.uhr = -600000;   // die Uhr dieses Geräts geht zehn Minuten vor
        _gsScanWegMerk = { sid: Object.create(null), zeile: Object.create(null) }; await gsLoadCloudScans(); if (W.namen() !== 'Neukraut') f.push('der Abgleich zeigt „' + W.namen() + '“'); await window.gsFlushOfflineQueue(true); await W.flush(); await gsLoadCloudScans();
        if (W.zeilen.map((z) => z.species_name).sort().join() !== 'Eibe,Neukraut' || W.namen() !== 'Neukraut') f.push('nach dem Nachholen: Cloud ' + W.zeilen.map((z) => z.species_name) + ', Verlauf „' + W.namen() + '“'); if (W.rufe('DELETE').length !== 1) f.push(W.rufe('DELETE').length + ' DELETE beim Nachholen'); if (Object.keys(W.fotos).some((x) => /\/\d_x/.test(x) && x.indexOf(A) === 0)) f.push('Fotos bleiben: ' + Object.keys(W.fotos));
        // Zweihundert Scans auf dem Gerät: Auch dann bleibt die Adresse der Anfrage so kurz, dass jeder Server sie nimmt. Und ein Backup von vorher bringt nichts zurück, was danach kam schon — auch einen Scan, dem die Cloud eine Zeit von davor gab, weil die Uhr dieses Geräts vorgeht: Seine Kennung weiss es besser
        W.neu(A); const viele = []; for (let i = 0; i < 200; i++) viele.push(K.scan('v' + i, 'Kraut ' + i, '', i + 1, { _zeilen: [W.nr(500 + i)] })); K.lege(viele, [], []); W.online(false); await gsScanHistDeleteAll(); await W.scan('frueh', 'Frühkraut').los; for (let i = 0; i < 190; i++) gsAddScanHistory(K.scan('scan_1760000000000_' + i, 'Spätkraut', '', 0)); W.online(true); W.uhr = -600000; await window.gsFlushOfflineQueue(true); await W.flush();
        const lang = Math.max(0, ...W.eigene().map((x) => x.pfad ? x.pfad.length : 0)); if (!lang || lang > 6500) f.push('eine Anfrage hat ' + lang + ' Zeichen'); if (W.zeilen.map((z) => z.species_name).join() !== 'Frühkraut') f.push('der erste Scan danach geht mit (die Uhr geht zehn Minuten vor): ' + W.zeilen.length + ' Zeilen');
        K.lege([], [], []); await gsSnapshotRestore({ still: true, st: { scan_history: [K.scan('danach', 'Neukraut', '', -1), K.scan('scan_' + (Date.now() + 5) + '_uhr1', 'Uhrkraut', '', 8), viele[0], viele[150]], confirmed_species: [K.art('81', 'Kraut 0', '')] } }); if (W.namen() !== 'Neukraut|Uhrkraut' || (K.les('gs_confirmed_species') || []).length) f.push('nach „Alle löschen“ bringt das automatische Backup „' + W.namen() + '“ zurück, ' + (K.les('gs_confirmed_species') || []).length + ' Arten');
        // das alte Fenster fragt auch
        fuelle(); let gefragt = 0; window.gsConfirmModal = async () => { gefragt++; return false; }; await clearScanHistory(); if (gefragt !== 1 || W.namen() !== 'Kraut 0') f.push('das alte Fenster löscht ohne Rückfrage'); const m = document.getElementById('modal-scan-history'); if (m) closeModal('modal-scan-history');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '4 eigene Zeilen mit EINEM DELETE, 5 Fotos mit genauem Pfad · B und das Wuchsform-Foto bleiben · ein Scan nach dem Löschen bleibt' };
    },
  },
  {
    name: 'GL8 · Schwaches Netz: Wer löscht, wartet nicht eine Minute auf eine Antwort — nach der Frist gilt es als Funkloch; geht nur die Antwort verloren, bleibt trotzdem kein Foto liegen; und zwei Löschungen stören einander nicht',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [];
      try {
        const A = W.A, lege = (n) => { W.neu(A); const h = []; for (let i = 0; i < n; i++) { const u = W.foto(A, i + '_x.jpg'); W.zeile(A, 'Kraut ' + i, 90 + i, { thumb: u, context: { scan_id: 's' + i } }); h.push(Object.assign(K.scan('s' + i, 'Kraut ' + i, '', 2), { photoUrl: u })); } K.lege(h, [], []); };
        // 1 · Die Cloud antwortet nicht: nach der Frist hier weg, Auftrag gemerkt. Dann kommt die Antwort doch noch: Zeile und Foto gehen, der Auftrag findet nichts mehr
        lege(1); GS_SCAN_WEG_MS = 150; let los = null; W.halt = (m) => m === 'DELETE' ? new Promise((r) => { los = r; }) : null; const t0 = performance.now(); await gsScanHistDelete('h_0', 'is0'); const ms = performance.now() - t0;
        if (ms > 1500 || W.namen() || !W.satz(/^Hier gelöscht — /)) f.push('nach der Frist: ' + Math.round(ms) + ' ms, Verlauf „' + W.namen() + '“, gesagt „' + W.saetze.join(' / ') + '“'); W.halt = null; los(); await K.bis(() => !Object.keys(W.fotos).length, 2000); if (W.zeilen.length || Object.keys(W.fotos).length) f.push('die späte Antwort lässt ' + W.zeilen.length + ' Zeilen und ' + Object.keys(W.fotos).length + ' Fotos zurück');
        await W.flush(); if ((await W.lager('pending_sync')).length) f.push('der Auftrag bleibt liegen, obwohl nichts mehr da ist');
        // 2 · „Alle löschen“, und die Antwort geht verloren: Dieses Gerät kannte nur einen der drei Scans, die Fotos der anderen gehen trotzdem
        lege(3); K.lege([K.scan('s0', 'Kraut 0', '', 2)], [], []); W.verlust = 'DELETE'; await gsScanHistDeleteAll(); if (W.zeilen.length || Object.keys(W.fotos).length !== 3) return { ok: false, warum: 'Aufbau: ' + W.zeilen.length + ' Zeilen, ' + Object.keys(W.fotos).length + ' Fotos' }; W.verlust = ''; await W.flush(); await W.flush(); if (Object.keys(W.fotos).length || (await W.lager('pending_sync')).length) f.push('Antwort verloren: ' + Object.keys(W.fotos).length + ' Fotos bleiben liegen, ' + (await W.lager('pending_sync')).length + ' Aufträge');
        // 3 · zwei hintereinander angetippt, und einer davon doppelt
        lege(3); W.halt = () => W.wart(40); await Promise.all([gsScanHistDelete('h_0', 'is0'), gsScanHistDelete('h_1', 'is1'), gsScanHistDelete('h_0', 'is0')]); W.halt = null;
        if (W.namen() !== 'Kraut 2' || W.zeilen.map((z) => z.species_name).join() !== 'Kraut 2' || W.rufe('DELETE').length !== 2) f.push('zwei zugleich: Verlauf „' + W.namen() + '“, Cloud ' + W.zeilen.map((z) => z.species_name) + ', ' + W.rufe('DELETE').length + ' DELETE'); if (!_gsAppRuhig || JSON.stringify(_gsAppRuhig()).indexOf('loeschen') >= 0) f.push('danach gilt die App weiter als beschäftigt');
        // 4 · Der Scan verschwindet, sobald seine Zeile weg ist, nicht erst nach dem Foto
        lege(2); W.halt = (m, tab) => tab === 'foto' ? new Promise((r) => { los = r; }) : null; renderScanHistFull(); const weg = gsScanHistDelete('h_0', 'is0'); await K.bis(() => W.namen() === 'Kraut 1', 1500); await K.warte(30); const li = document.getElementById('scan-history-list'); if (/Kraut 0/.test(li.textContent) || !/Kraut 1/.test(li.textContent)) f.push('solange das Foto unterwegs ist, steht der Scan noch in der Liste'); if (JSON.stringify(_gsAppRuhig()).indexOf('loeschen') < 0) f.push('mitten im Löschen dürfte die App neu laden'); W.halt = null; los(); await weg;
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Frist statt Warten · späte Antwort räumt auf · verlorene Antwort: 0 Fotos übrig · zwei zugleich: 2 DELETE · Liste sofort' };
    },
  },
  {
    name: 'GL9 · „Scan-Verlauf speichern“ aus heisst aus: kein Foto, keine Zeile, kein Art-Vorschlag und keine gelernte Art, weder hier noch in der Cloud, auch ohne Empfang — an ändert sich nichts',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [], zahl = {};
      try {
        switchTab('scanner'); const les = (k) => (K.les(k) || []).map((x) => x.name || x).join('|');
        const lage = async (an, netz) => {
          W.neu(W.A); await W.leeren(); K.lege([], [], []); userPrefs.scanHistory = an; W.online(netz !== false); W.log.length = 0;
          for (const [name, konf] of [['Zzz Sicherkraut', 97], ['Zzz Mittelkraut', 80]]) { window._gsCurrentScanId = ''; window._gsLastScanB64 = 'QUJD'; window._gsLastScanMt = 'image/jpeg'; showScanResult({ name, latin: 'Zzzus ' + name.slice(4).toLowerCase(), category: 'wildpflanze', confidence: konf, toxicity: 0, edible: false, alternatives: [], description: 'x' }); await K.warte(500); }
          await K.warte(150); const post = (t) => W.rufe('POST', t).length, z = { scans: W.zeilen.length, fotos: Object.keys(W.fotos).length, vorschlag: post('species_proposals'), arten: post('user_species'), wartet: (await W.lager('pending_scans')).length, bestaetigt: les('gs_confirmed_species'), gelernt: les('gs_user_species_db'), verlauf: W.namen() };
          await gsLoadCloudScans(); z.danach = W.namen(); return z;
        };
        const an = zahl.an = await lage(true); if (an.scans !== 2 || an.fotos !== 2 || an.vorschlag !== 2 || an.arten !== 1 || an.wartet || an.bestaetigt !== 'Zzz Sicherkraut' || an.gelernt !== 'Zzz Mittelkraut' || an.verlauf !== 'Zzz Mittelkraut|Zzz Sicherkraut' || an.danach !== an.verlauf) f.push('Schalter an: ' + JSON.stringify(an));
        const leer = { scans: 0, fotos: 0, vorschlag: 0, arten: 0, wartet: 0, bestaetigt: '', gelernt: '', verlauf: '', danach: '' };
        for (const [was, netz] of [['aus', true], ['aus, ohne Empfang', false]]) { W.saetze.length = 0; const z = zahl[was] = await lage(false, netz), mehr = Object.keys(leer).filter((k) => z[k] !== leer[k]); if (mehr.length) f.push('Schalter ' + was + ': ' + mehr.map((k) => k + ' ' + z[k]).join(', ')); const s = W.saetze.filter((x) => /gespeichert|Artenliste|synchronisiert/i.test(x)); if (s.length) f.push('Schalter ' + was + ', und gesagt wird „' + s.join(' / ') + '“'); }
        // Gescannt, als er an war (ohne Empfang), dann ausgestellt: Der Scan steht im Verlauf, sein Satz hiess „wird synchronisiert“, und das gilt
        W.neu(W.A); await W.leeren(); K.lege([], [], []); userPrefs.scanHistory = true; W.online(false); await W.scan('w', 'Zzz Wartekraut').los; userPrefs.scanHistory = false; W.online(true); await W.flush(); if (W.zeilen.length !== 1 || (await W.lager('pending_scans')).length) f.push('vorher gescannt, dann ausgestellt: ' + W.zeilen.length + ' Zeilen, ' + (await W.lager('pending_scans')).length + ' warten noch');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'an: 2 Zeilen, 2 Fotos, 2 Vorschläge, 1 gelernte Art · aus: überall 0, auch nach dem Abgleich, mit und ohne Empfang' };
    },
  },
  {
    name: 'GL10 · Ein Löschen trifft nie den Scan eines anderen Geräts: Gleiche Art, dieselbe Minute, aber nur Name und Zeit verbinden die beiden — die fremde Zeile und ihr Foto bleiben, und danach steht sie für sich im Verlauf',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = []; let n = 0;
      try {
        const A = W.A, frisch = async () => { W.neu(A); await W.leeren(); _gsScanWegMerk = { sid: Object.create(null), zeile: Object.create(null) }; }, s = (id, vorSek, mehr) => Object.assign(K.scan(id, 'Eibe', 'Zzzus eibe', 0), { ts: Date.now() - vorSek * 1000 }, mehr), wartend = (id) => window.gsQueueOffline('scan', { _scanId: id, name: 'Eibe', latin: 'Zzzus eibe', category: 'wildpflanze', confidence: 90, toxicity: 0, edible: false, alternatives: [], _photoB64: 'QUJD' });
        // ein altes zweites Gerät hat dieselbe Art fünf Sekunden später gescannt: seine Zeile trägt keine Kennung
        const fremd = (mitFoto, mehr) => W.zeile(A, 'Eibe', 95, Object.assign({ species_latin: 'Zzzus eibe', thumb: mitFoto ? W.foto(A, 'fremd.jpg') : null }, mehr));
        const stand = (h) => h.map((x) => (x.id || '-') + ':' + (x._zeilen || []).map((z) => +z.slice(-3)).sort().join('+')).sort().join(' ');
        const pruef = async (was, z, mitFoto, id, weitere) => {
          const da = W.verlauf().find((x) => x.id === id); if (!da) { f.push(was + ': Aufbau, der eigene Scan steht nicht im Verlauf (' + stand(W.verlauf()) + ')'); return; } n++; W.log.length = 0; W.saetze.length = 0;
          const stelle = W.verlauf().findIndex((x) => x.id === id); await gsScanHistDelete('h_' + stelle, 'i' + id); await W.flush(); await K.warte(60);
          if (W.zeilen.map((x) => x.id).join() !== z.id) f.push(was + ': in der Cloud ' + (W.zeilen.indexOf(z) < 0 ? 'fehlt die fremde Zeile' : 'bleiben ' + W.zeilen.length + ' Zeilen')); if (mitFoto && !W.fotos[A + '/fremd.jpg']) f.push(was + ': das fremde Foto ist weg'); if (Object.keys(W.fotos).filter((x) => !/fremd/.test(x)).length) f.push(was + ': das eigene Foto bleibt liegen');
          if (W.rufe('DELETE').some((x) => (x.pfad.split('&id=in.')[1] || '').indexOf(z.id) >= 0) || W.rufe('DELETE', 'foto').some((x) => x.pfade.join().indexOf('fremd') >= 0)) f.push(was + ': eine Anfrage nennt die fremde Zeile oder ihr Foto');
          await gsLoadCloudScans(); const h = W.verlauf(); if (h.length !== 1 || (h[0]._zeilen || []).join() !== z.id || h[0].id === id) f.push(was + ': danach im Verlauf „' + stand(h) + '“ statt die fremde Zeile für sich');
          // und diese eine lässt sich löschen, mit ihrem Foto
          await gsScanHistDelete('h_0', _gsScanKennung(h[0])); await K.warte(40); if (W.zeilen.length || Object.keys(W.fotos).length || W.namen()) f.push(was + ': die fremde Karte lässt sich nicht löschen (' + W.zeilen.length + ' Zeilen, ' + Object.keys(W.fotos).length + ' Fotos)');
        };
        for (const mitFoto of [true, false]) { const mit = mitFoto ? ', die fremde Zeile mit Foto' : ', die fremde ohne Foto'; let z;
          // 1 · der eigene wartet noch auf Empfang, der Abgleich ist schneller, dann lädt er hoch
          await frisch(); z = fremd(mitFoto); K.lege([s('a', 100)], [], []); await wartend('a'); await gsLoadCloudScans(); if (W.verlauf().length !== 2) f.push('wartend' + mit + ': Solange er wartet, fehlt die Karte des fremden Scans (' + stand(W.verlauf()) + ')'); await W.flush(); if (W.zeilen.length !== 2) return { ok: false, warum: 'Aufbau: Der eigene Scan kam nicht hinauf' }; await gsLoadCloudScans(); if (W.verlauf().length !== 2) f.push('wartend' + mit + ': zwei Scans, ' + W.verlauf().length + ' Karten (' + stand(W.verlauf()) + ')'); await pruef('wartend' + mit, z, mitFoto, 'a');
          // 2 · dasselbe, gelöscht zwischen Hochladen und nächstem Abgleich
          await frisch(); z = fremd(mitFoto); K.lege([s('a', 100)], [], []); await wartend('a'); await gsLoadCloudScans(); await W.flush(); await pruef('wartend, vor dem nächsten Abgleich gelöscht' + mit, z, mitFoto, 'a');
          // 2b · eine Fassung davor hatte ihm die Nummer der fremden Zeile gegeben: Sein Hochladen nimmt sie ihm wieder
          await frisch(); z = fremd(mitFoto); K.lege([s('a', 100, { _zeilen: [z.id] })], [], []); await wartend('a'); await W.flush(); if (W.zeilen.length !== 2) return { ok: false, warum: 'Aufbau: fremde Nummer' }; await pruef('fremde Nummer am Eintrag, dann hochgeladen' + mit, z, mitFoto, 'a');
          // 3 · niemand weiss, dass er noch hochlädt: Er steht nicht in der Warteschlange
          await frisch(); z = fremd(mitFoto); K.lege([s('a', 100)], [], []); await gsLoadCloudScans(); await gsScanPersistToCloud({ _scanId: 'a', name: 'Eibe', latin: 'Zzzus eibe', category: 'wildpflanze', confidence: 90, toxicity: 0, edible: false, alternatives: [], _photoB64: 'QUJD' }); if (W.zeilen.length !== 2) return { ok: false, warum: 'Aufbau: Hochladen ohne Warteschlange' }; await gsLoadCloudScans(); await pruef('später hochgeladen' + mit, z, mitFoto, 'a');
          // 4 · die Fassung davor hatte die beiden schon verschmolzen: Der Eintrag trägt Zeitpunkt und Foto der fremden Zeile, und der eigene wartet noch
          for (const [was, abgleich] of [['schon verschmolzen, der eigene wartet', true], ['schon verschmolzen, vor dem Abgleich hochgeladen', false]]) { await frisch(); z = fremd(mitFoto); K.lege([s('a', 0, { ts: Date.parse(z.created_at), _cloud: true, photoUrl: z.thumb || '' })], [], []); await wartend('a'); if (abgleich) await gsLoadCloudScans(); await W.flush(); if (W.zeilen.length !== 2) return { ok: false, warum: 'Aufbau: ' + was }; await pruef(was + mit, z, mitFoto, 'a'); }
          // 5 · der eigene kam nie hinauf, und nie heisst nie
          await frisch(); z = fremd(mitFoto); K.lege([s('a', 100)], [], []); await gsLoadCloudScans(); if (W.verlauf().length !== (mitFoto ? 2 : 1)) f.push('nie hochgeladen' + mit + ': ' + W.verlauf().length + ' Karten'); await pruef('nie hochgeladen' + mit, z, mitFoto, 'a');
          // 6 · dasselbe, bevor je ein Abgleich lief, und einmal ohne Empfang
          await frisch(); z = fremd(mitFoto); K.lege([s('a', 100)], [], []); await pruef('ohne Abgleich gelöscht' + mit, z, mitFoto, 'a');
          await frisch(); z = fremd(mitFoto); K.lege([s('a', 100)], [], []); W.online(false); await gsScanHistDelete('h_0', 'ia'); W.online(true); await gsLoadCloudScans(); if (stand(W.verlauf()) !== '-:' + +z.id.slice(-3)) f.push('ohne Empfang gelöscht' + mit + ': Bis der Auftrag erledigt ist, zeigt der Verlauf „' + stand(W.verlauf()) + '“'); await W.flush(); if (W.zeilen.length !== 1 || (mitFoto && !W.fotos[A + '/fremd.jpg']) || (await W.lager('pending_sync')).length) f.push('ohne Empfang gelöscht' + mit + ': ' + W.zeilen.length + ' Zeilen, ' + (await W.lager('pending_sync')).length + ' Aufträge'); n++;
          // … auch wenn die Zeiten auf die Millisekunde gleich sind: Der Eintrag kam nicht aus dieser Zeile
          await frisch(); z = fremd(mitFoto); K.lege([s('a', 0, { ts: Date.parse(z.created_at) })], [], []); W.online(false); await gsScanHistDelete('h_0', 'ia'); W.online(true); await gsLoadCloudScans(); if (stand(W.verlauf()) !== '-:' + +z.id.slice(-3)) f.push('dieselbe Millisekunde' + mit + ': Der Verlauf zeigt „' + stand(W.verlauf()) + '“'); await W.flush(); if (W.zeilen.length !== 1 || (mitFoto && !W.fotos[A + '/fremd.jpg'])) f.push('dieselbe Millisekunde' + mit + ': ' + W.zeilen.length + ' Zeilen'); n++;
        }
        // 8 · eine Kopie, deren eigene Zeile schon weg ist, dreissig Sekunden neben der fremden: Sie geht allein
        await frisch(); const z8 = fremd(true); K.lege([s(undefined, 0, { ts: Date.parse(z8.created_at) - 30000, _cloud: true })], [], []); await gsScanHistDelete('h_0', _gsScanKennung(W.verlauf()[0])); await K.warte(40); if (W.zeilen.length !== 1 || !W.fotos[A + '/fremd.jpg']) f.push('eine Kopie ohne Zeile: ' + W.zeilen.length + ' Zeilen, ' + Object.keys(W.fotos).length + ' Fotos'); n++;
        // 7 · umbenannt: Die Zeile heisst noch, wie die KI es nannte. Sie bekommt keine Karte mit dem verworfenen Namen, und sie bleibt, wenn der Eintrag geht
        await frisch(); const z7 = fremd(false); K.lege([s('a', 100, { name: 'Weisstanne', ki_name: 'Eibe', geaendert: true, latin: 'Abies alba' })], [], []); await gsLoadCloudScans(); if (W.namen() !== 'Weisstanne') f.push('umbenannt: im Verlauf „' + W.namen() + '“'); await pruef('umbenannt', z7, false, 'a');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' Lagen: wartend, später hochgeladen, von der Fassung davor verschmolzen, nie oben, ohne Abgleich, ohne Empfang, dieselbe Millisekunde, eine Kopie, umbenannt, je mit und ohne Foto — 0-mal die fremde Zeile, und danach lässt sie sich für sich löschen' };
    },
  },
  {
    name: 'GL11 · Der Satz sagt, was in der Cloud geschah: „keinen passenden Scan gefunden“ bei einem alten Scan ohne Kennung, „Scan gelöscht“, wenn er nachweislich weg ist — die Rückfrage verspricht nicht mehr, und eine unmögliche Zeitangabe hält kein Löschen auf',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [];
      try {
        const A = W.A, frisch = async () => { W.neu(A); await W.leeren(); _gsScanWegMerk = { sid: Object.create(null), zeile: Object.create(null) }; }, s = (id, vorSek, mehr) => Object.assign(K.scan(id, 'Eibe', 'Zzzus eibe', 0), { ts: Date.now() - vorSek * 1000 }, mehr), letzte = () => W.saetze.filter((x) => /elösch|Cloud/.test(x) && !/^Wird gelöscht/.test(x)).join(' / ');
        const lage = async (was, eintrag, zeilen, satz, frage, rest, mehr) => {
          await frisch(); if (zeilen) zeilen(); K.lege([eintrag], [], []); if (mehr) await mehr(); W.frage = null; W.saetze.length = 0; let wurf = ''; try { await gsScanHistDelete('h_0', _gsScanKennung(W.verlauf()[0])); await K.warte(40); } catch (x) { wurf = x.message; }
          if (wurf) f.push(was + ' wirft „' + wurf + '“'); if (letzte() !== satz) f.push(was + ': gesagt „' + letzte() + '“ statt „' + satz + '“'); if (!W.frage || !frage.test(W.frage.message)) f.push(was + ': gefragt „' + ((W.frage || {}).message || 'nichts') + '“'); if (W.zeilen.length !== rest) f.push(was + ': ' + W.zeilen.length + ' Zeilen statt ' + rest); if (W.verlauf().some((x) => x.id === eintrag.id && eintrag.id)) f.push(was + ': er steht noch da');
        };
        const KEIN = 'Hier gelöscht — In der Cloud habe ich keinen passenden Scan gefunden.', NAH = 'Hier gelöscht — In der Cloud liegt noch ein Scan mit demselben Namen aus derselben Zeit. Ob es dieser war, weiss ich nicht, darum bleibt er. Taucht er im Verlauf auf, kannst du ihn dort löschen.', WEG = 'Scan gelöscht';
        const beide = /^Er verschwindet hier und in der Cloud, samt Foto\. /, eng = /^Er verschwindet hier\. In der Cloud lösche ich ihn nur, wenn ich ihn dort eindeutig wiedererkenne\. Das lässt sich nicht rückgängig machen\.$/;
        // F1 · seine Zeile entstand zehn Minuten später: Niemand kann sie ihm zuordnen
        await lage('Zeile zehn Minuten später', s('a', 700), () => W.zeile(A, 'Eibe', 100, { species_latin: 'Zzzus eibe' }), KEIN, eng, 1);
        await lage('gar keine Zeile', s('a', 700), null, KEIN, eng, 0);
        const laden = window.gsLoadCloudScans; let geladen = 0; window.gsLoadCloudScans = function () { geladen++; return laden.apply(this, arguments); };
        try { await lage('eine Zeile aus derselben Minute', s('a', 100), () => W.zeile(A, 'Eibe', 95, { species_latin: 'Zzzus eibe' }), NAH, eng, 1, () => { geladen = 0; }); } finally { window.gsLoadCloudScans = laden; }
        if (!geladen) f.push('eine Zeile aus derselben Minute: Das Löschen lädt den Verlauf danach nicht neu');   // gezählt, nicht nur abgewartet: Ein Abgleich im Hintergrund brächte die Karte auch irgendwann
        for (let i = 0; i < 60 && !W.verlauf().length; i++) await K.warte(20); if (W.verlauf().length !== 1 || W.verlauf()[0].id || (W.verlauf()[0]._zeilen || []).join() !== W.zeilen[0].id) f.push('eine Zeile aus derselben Minute: Der Satz verweist auf den Verlauf, und dort steht sie nicht (' + W.namen() + ')');
        // Gegenrichtung: Hier steht fest, was geschah
        await lage('Kennung in der Zeile, und die ist schon weg', s('a', 100, { _kennung: 1 }), null, WEG, beide, 0);
        await lage('Nummer bekannt, und die Zeile ist schon weg', s('a', 100, { _zeilen: [W.nr(77)] }), null, WEG, beide, 0);
        await lage('eine Kopie der Zeile, und die ist schon weg', s(undefined, 100, { _cloud: true }), null, WEG, beide, 0);
        await lage('er wartete noch auf Empfang', s('a', 100), null, WEG, eng, 0, () => window.gsQueueOffline('scan', { _scanId: 'a', name: 'Eibe' }));
        const uf = W.foto(A, 'eig.jpg'); await lage('am Foto erkannt', s('a', 700, { photoUrl: uf }), () => { W.foto(A, 'eig.jpg'); W.zeile(A, 'Eibe', 100, { thumb: uf }); }, WEG, beide, 0);
        // ohne Empfang
        await lage('ohne Empfang, alter Scan', s('a', 100), null, 'Hier gelöscht — In der Cloud lösche ich ihn, sobald du wieder Empfang hast und ich ihn dort eindeutig wiedererkenne.', eng, 0, () => W.online(false));
        await lage('ohne Empfang, mit Kennung', s('a', 100, { _kennung: 1 }), null, 'Hier gelöscht — In der Cloud lösche ich ihn, sobald du wieder Empfang hast.', /^Hier verschwindet er sofort, in der Cloud samt Foto, sobald du wieder Empfang hast\. /, 0, () => W.online(false));
        // A3 · eine Zeit ausserhalb des Kalenders (aus einem alten Backup): Das Löschen warf beim Rechnen, und der Scan blieb stehen, ohne ein Wort
        for (const ts of [1e20, -1e20, 8.64e15, NaN, 'gestern', { x: 1 }]) await lage('Zeit ' + (typeof ts === 'object' ? '{…}' : ts), s('a', 0, { ts }), null, KEIN, eng, 0);
        await lage('Zeit 1e20 an einer Kopie', s(undefined, 0, { ts: 1e20, _cloud: true }), null, WEG, beide, 0);
        for (const id of ['neu', undefined]) { W.neu(A); K.lege([s(id, 0, { ts: 1e20 }), s('alt', 90)], [K.art('91', 'Eibe', 'Zzzus eibe', { scan_id: 'alt' })], []); let wurf = ''; try { await gsScanHistDelete('h_1', 'ialt'); } catch (x) { wurf = x.message; } const c = (K.les('gs_confirmed_species') || [])[0] || {}; if (wurf || W.verlauf().length !== 1 || c.scan_id !== id) f.push('die Art geht an einen Scan mit unmöglicher Zeit' + (id ? '' : ', ohne Kennung') + ': ' + (wurf || 'zeigt auf ' + c.scan_id)); }
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '3 Lagen ohne Eindeutiges, 5 mit, 2 ohne Empfang, 8 unmögliche Zeiten: je der Satz, der stimmt, und die Frage dazu' };
    },
  },
  {
    name: 'GL12 · Geht mit dem Scan die gelernte Art, geht auch ihr Favorit: Die Zahl stimmt danach — bleibt die Art, bleibt er, und ein Favorit auf eine Art der Liste geht nie verloren',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [], vor = localStorage.getItem('ps_favs'), alt = favs;
      try {
        const zahl = () => String(Math.max(0, (JSON.parse(localStorage.getItem('ps_favs') || '[]') || []).length)), bl = DB.find((x) => x && x.lat === 'Allium ursinum' && !x._eigen), setz = (l) => { favs = l.slice(); localStorage.setItem('ps_favs', JSON.stringify(l)); }, s = (id, name, min) => K.scan(id, name, 'Zzzus ' + name.slice(4).toLowerCase(), min, { _kennung: 1 });
        const art = (nr, name, mehr) => K.art(nr, name, 'Zzzus ' + name.slice(4).toLowerCase(), mehr), eigen = (n) => (_gsEigeneArtZu(n, '') || {}).id;
        // ein Scan
        K.lege([s('x', 'Zzz Einzelkraut', 5), s('y', 'Zzz Bleibkraut', 6)], [art('11', 'Zzz Einzelkraut', { scan_id: 'x' }), art('12', 'Zzz Bleibkraut', { scan_id: 'y' })], []); const e = eigen('Zzz Einzelkraut'), b = eigen('Zzz Bleibkraut'); if (!e || !b) return { ok: false, warum: 'Aufbau: Die gelernten Arten stehen nicht in der Liste' };
        setz([bl.id, e, b]); await gsScanHistDelete('h_0', 'ix'); if (favs.join() !== [bl.id, b].join() || zahl() !== '2') f.push('ein Scan gelöscht: Favoriten ' + favs.map((x) => (DB.find((d) => d && d.id === x) || { name: 'NICHTS (' + x + ')' }).name));
        // der Eintrag seiner Art, allein gelöscht
        setz([bl.id, b]); K.lege([], [art('12', 'Zzz Bleibkraut')], []); const c = _gsBuildScanHistList()[0]; await gsScanHistDelete(c.uid, c.kennung); if (favs.join() !== bl.id) f.push('der Eintrag der Art gelöscht: ' + favs.length + ' Favoriten');
        // ein zweiter Scan derselben Art: Sie bleibt, und ihr Favorit auch
        K.lege([s('x', 'Zzz Einzelkraut', 5), s('x2', 'Zzz Einzelkraut', 50)], [art('11', 'Zzz Einzelkraut', { scan_id: 'x' })], []); setz([eigen('Zzz Einzelkraut')]); await gsScanHistDelete('h_0', 'ix'); if (favs.join() !== e) f.push('ein zweiter Scan ist da, und der Favorit geht trotzdem');
        // alle; eine Art, die ein Eintrag der Liste abgelöst hat, führt zu ihm: Der Favorit meint ihn und bleibt
        K.lege([s('x', 'Zzz Einzelkraut', 5)], [art('11', 'Zzz Einzelkraut', { scan_id: 'x' }), K.art('13', 'Bärlauch', 'Allium ursinum')], []); const um = _gsArtUmleitungZiel('SCAN_1760000000013'); if (um !== bl.id && !um) return { ok: false, warum: 'Aufbau: Der gemerkte Bärlauch führt nicht zur Liste' };
        setz([eigen('Zzz Einzelkraut'), 'SCAN_1760000000013']); await gsScanHistDeleteAll(); if (favs.join() !== um || zahl() !== '1') f.push('alle gelöscht: Favoriten „' + favs.join() + '“ statt „' + um + '“');
        // dieselbe Art steht noch als KI-Steckbrief da: Sie bleibt in der Liste, unter einer anderen Kennung, und mit ihr der Favorit — ein Scan, dann alle
        for (const alle of [false, true]) {
          K.lege([s('x', 'Zzz Einzelkraut', 5)], [art('11', 'Zzz Einzelkraut', { scan_id: 'x' })], [Object.assign(K.art('21', 'Zzz Einzelkraut', 'Zzzus einzelkraut'), { id: 'USR_zzzus-einzel', uid: W.A })]); const da = eigen('Zzz Einzelkraut'); setz([bl.id, da]);
          if (alle) await gsScanHistDeleteAll(); else await gsScanHistDelete('h_0', 'ix'); const neu = eigen('Zzz Einzelkraut'); if (!neu || neu === da) return { ok: false, warum: 'Aufbau: Der Steckbrief steht nicht unter eigener Kennung da (' + da + ' → ' + neu + ')' };
          if (favs.join() !== [bl.id, neu].join() || !_gsFavHat(neu)) f.push('die Art bleibt als Steckbrief (' + (alle ? 'alle' : 'ein Scan') + '), und der Favorit ist „' + favs.join() + '“ statt „' + neu + '“');
        }
        // ohne Favoriten schreibt niemand
        K.lege([s('x', 'Zzz Einzelkraut', 5)], [art('11', 'Zzz Einzelkraut', { scan_id: 'x' })], []); setz([bl.id]); let schrieb = 0; const echt = localStorage.setItem; localStorage.setItem = function (k, v) { if (k === 'ps_favs') schrieb++; return echt.call(localStorage, k, v); }; try { await gsScanHistDelete('h_0', 'ix'); } finally { localStorage.setItem = echt; } if (schrieb || favs.join() !== bl.id) f.push('ohne Grund ' + schrieb + '-mal Favoriten geschrieben');
      } finally { favs = alt; if (vor === null) localStorage.removeItem('ps_favs'); else localStorage.setItem('ps_favs', vor); await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'ein Scan, der Eintrag der Art, alle: der Favorit geht mit · zweiter Scan oder Steckbrief: er bleibt · abgelöste Art: er zeigt auf die Liste' };
    },
  },
  {
    name: 'GL13 · Eine Fotodatei, die sich mehrere alte Scans teilen, belegt nichts: Kein Scan bekommt darüber die Zeile eines anderen, und sein Löschen trifft sie nicht — jede bleibt für sich löschbar, und mit der letzten geht die Datei',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = []; let n = 0;
      try {
        const A = W.A, H = 3600, s = (id, vorSek, mehr) => Object.assign(K.scan(id, 'Eibe', 'Zzzus eibe', 0), { ts: Date.now() - vorSek * 1000 }, mehr), z = (vorSek, mehr) => W.zeile(A, 'Eibe', vorSek, Object.assign({ species_latin: 'Zzzus eibe' }, mehr)), ids = () => W.zeilen.map((x) => +x.id.slice(-3)).join(), datei = () => W.foto(A, 'k1abc_scanEibe.jpg');
        const soll = (was, ist, muss) => { n++; if (ist !== muss) f.push(was + ': „' + ist + '“ statt „' + muss + '“'); };
        const eng = 'Er verschwindet hier. In der Cloud lösche ich ihn nur, wenn ich ihn dort eindeutig wiedererkenne. Das lässt sich nicht rückgängig machen.', KEIN = 'Hier gelöscht — In der Cloud habe ich keinen passenden Scan gefunden.';
        // Woran die App so eine Datei erkennt, stimmt mit den Namen überein, die das Hochladen vergibt
        for (const [key, geteilt] of [['scan--Eibe', true], ['scan--Österreichische Schwarzwurzel', true], ['scan--24er Kraut', true], ['scan-scan_1798544412651_ab12-Eibe', false], ['scan-1798544412651-Eibe', false], [undefined, false]]) { const u = await W.hochEcht(K.bild(), 'scan-images', 'jpg', key); if (!u) return { ok: false, warum: 'Aufbau: Das echte Hochladen gibt keine Adresse zurück' }; soll('Schlüssel „' + key + '“ (' + u.split('/').pop() + ')', String(_gsFotoGeteilt(u)), String(geteilt)); if (key && u.split('/').pop() !== W.dateiname(key) + '.jpg') return { ok: false, warum: 'Die gestellte Cloud nennt die Datei „' + W.dateiname(key) + '“, das echte Hochladen „' + u.split('/').pop() + '“' }; }
        // 1 · zwei Geräte, je ein Scan ohne Empfang. Auf dem ersten wurde b gelöscht, die Zeile von a bleibt. Das zweite, wo b entstand, löscht b auch
        await W.frisch(); let u = datei(), a = z(30 * H, { thumb: u }), b = z(5 * H, { thumb: u }); K.lege([s('b', 6 * H, { photoUrl: u }), W.kopie(b), W.kopie(a, { note: 'am Bach' })], [], []); W.zeilen = [a]; await gsLoadCloudScans();
        soll('die Zeile eines anderen Geräts', W.stand(), '-: b: -:1'); if ((W.verlauf().find((x) => (x._zeilen || []).length) || {}).note !== 'am Bach') f.push('die Notiz wandert an einen anderen Scan'); let e = await W.loesch((x) => x.id === 'b'); await W.flush(); soll('b gelöscht, in der Cloud', ids() + '/' + Object.keys(W.fotos).length, '1/1'); soll('b gelöscht, gefragt', e.frage, eng); soll('b gelöscht, gesagt', e.satz, KEIN);
        // 2 · er kennt seine eigene Zeile (älter, als der Abgleich zurückreicht), und eine neuere zeigt dieselbe Datei
        await W.frisch(); u = datei(); b = z(2 * H, { thumb: u }); K.lege([s('a', 900 * H, { photoUrl: u, _zeilen: [W.nr(77)] })], [], []); await gsLoadCloudScans(); soll('er kennt seine Zeile', W.stand(), '-:1 a:77'); await W.loesch((x) => x.id === 'a'); soll('… gelöscht, in der Cloud', ids() + '/' + Object.keys(W.fotos).length, '1/1'); if (W.rufe('DELETE').some((x) => (x.pfad.split('&id=in.')[1] || '').indexOf(b.id) >= 0)) f.push('die Anfrage nennt die fremde Zeile');
        // 3 · ein Gerät, zwei Scans ohne Empfang, beide Stunden später hinauf: Niemand weiss, welche Zeile zu welchem gehört. Alle vier stehen da, wie auf jedem anderen Gerät, und jede lässt sich löschen
        await W.frisch(); u = datei(); z(20 * H, { thumb: u }); z(20 * H - 3, { thumb: u }); K.lege([s('b', 25 * H, { photoUrl: u }), s('a', 26 * H, { photoUrl: u })], [], []); await gsLoadCloudScans(); soll('zwei auf einem Gerät', W.stand(), '-:2 -:1 b: a:');
        e = await W.loesch((x) => x.id === 'a'); soll('a gelöscht', e.frage + ids() + e.satz, eng + '1,2' + KEIN); e = await W.loesch((x) => (x._zeilen || [])[0] === W.nr(1)); soll('Karte der Zeile 1 gelöscht: b steht noch da und hat sonst nichts in der Cloud', ids() + e.satz + W.stand(), '1,2Hier gelöscht — In der Cloud bleibt er, denn im Verlauf steht noch ein Scan, der derselbe sein kann. Löschst du auch den, geht beides.-:2 b:1'); e = await W.loesch((x) => !x.id && (x._zeilen || [])[0] === W.nr(2)); soll('Karte der Zeile 2 gelöscht', ids() + '/' + Object.keys(W.fotos).length + e.satz, '1/1Scan gelöscht — Das Foto bleibt: Es wird noch an anderer Stelle gezeigt.'); e = await W.loesch((x) => x.id === 'b'); soll('… und der letzte nimmt Zeile und Datei mit', W.stand() + ids() + Object.keys(W.fotos).length + e.satz, '0Scan gelöscht');
        // 4 · ohne Empfang gelöscht: Der Satz verspricht nur, was geht, und bis der Auftrag erledigt ist, fehlt keine fremde Karte
        await W.frisch(); u = datei(); z(5 * H, { thumb: u }); K.lege([s('a', 6 * H, { photoUrl: u })], [], []); W.online(false); e = await W.loesch((x) => x.id === 'a'); soll('ohne Empfang', e.frage + e.satz, eng + 'Hier gelöscht — In der Cloud lösche ich ihn, sobald du wieder Empfang hast und ich ihn dort eindeutig wiedererkenne.'); W.online(true); await gsLoadCloudScans(); soll('ohne Empfang, vor dem Nachholen', W.stand(), '-:1'); await W.flush(); soll('ohne Empfang, danach', ids() + '/' + Object.keys(W.fotos).length + '/' + (await W.lager('pending_sync')).length, '1/1/0');
        // 5 · in derselben Minute: eine Vermutung, also keine zweite Karte — ausser der Eintrag zeigt ein eigenes Foto
        await W.frisch(); u = datei(); z(95, { thumb: u }); K.lege([s('a', 100, { photoUrl: u })], [], []); await gsLoadCloudScans(); soll('dieselbe Minute', W.stand(), 'a:'); await W.frisch(); u = datei(); const eig = W.foto(A, 'eigen.jpg'); z(95, { thumb: u }); K.lege([s('a', 100, { photoUrl: eig })], [], []); await gsLoadCloudScans(); soll('dieselbe Minute, eigenes Foto', W.stand(), '-:1 a:');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' Aussagen: sechs Dateinamen aus dem echten Hochladen, zwei Geräte, eigene Zeile bekannt, zwei auf einem Gerät, ohne Empfang, dieselbe Minute' };
    },
  },
  {
    name: 'GL14 · „Alle löschen“ meint, was beim Tippen da war: Ein Scan, der währenddessen entsteht, bleibt hier und in der Cloud, mit Foto, gelernter Art und Favorit — auch wenn die Uhr des Geräts falsch geht',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [], vor = localStorage.getItem('ps_favs'), alt = favs; let n = 0;
      try {
        const A = W.A, halt = (wann) => { let los = null; W.halt = (m, tab, p) => !los && wann(m, tab, String(p || '')) ? new Promise((r) => { los = r; }) : null; return { da: () => K.bis(() => los, 2000), los: () => { W.halt = null; los(); } }; };
        const wege = { 'die Frage nach den Zeilen läuft': (m, tab, p) => m === 'GET' && tab === 'user_scans' && /limit=1000/.test(p), 'das Löschen der Zeilen läuft': (m, tab) => m === 'DELETE' && tab === 'user_scans', 'ein älterer lädt noch hoch': (m, tab) => m === 'POST' && tab === 'user_scans' };
        for (const uhr of [0, 3600000, -3600000]) for (const [was, wann] of Object.entries(wege)) for (const oben of [true, false]) {
          if (uhr && !oben) continue; await W.frisch(); W.uhr = uhr; const name = was + (uhr ? ', Uhr der Cloud ' + uhr / 60000 + ' min daneben' : '') + (oben ? '' : ', der neue wartet auf Empfang');
          await W.scan('scan_' + (Date.now() - 90000) + '_alt1', 'Altkraut').los; W.zeile(A, 'Nur in der Cloud', 7200, { thumb: W.foto(A, 'dort.jpg') }); await window.gsQueueOffline('scan', { _scanId: 'scan_' + (Date.now() - 80000) + '_alt2', name: 'Wartkraut' }); let frueher = null;
          const h = halt(wann); if (/älterer/.test(was)) { frueher = W.scan('scan_' + (Date.now() - 5000) + '_alt3', 'Eilkraut'); if (!(await h.da())) return { ok: false, warum: 'Aufbau: Das Hochladen hängt nicht' }; }
          const weg = gsScanHistDeleteAll(); if (!(await h.da())) return { ok: false, warum: 'Aufbau: „' + name + '“ hängt nicht' }; await K.warte(20);
          const neu = 'scan_' + Date.now() + '_neu'; if (oben) { const g = W.halt; W.halt = null; await W.scan(neu, 'Neukraut').los; W.halt = g; } else { const o = { _scanId: neu, name: 'Neukraut', latin: 'Zzzus neukraut', category: 'wildpflanze', confidence: 90, alternatives: [], _photoB64: 'QUJD' }; gsAddScanHistory({ id: neu, name: 'Neukraut', latin: 'Zzzus neukraut', conf: 90, ts: Date.now() }); await window.gsQueueOffline('scan', o); }
          h.los(); await weg; if (frueher) await frueher.los; await K.warte(60); n++; const satz = W.gesagt().split(',').pop(), wartet = (await W.lager('pending_scans')).map((x) => x.data.name).join(); W.uhr = 0; await W.flush(); await gsLoadCloudScans();
          const ist = W.namen() + '/' + W.zeilen.map((z) => z.species_name).join() + '/' + Object.keys(W.fotos).length + '/' + (await W.lager('pending_sync')).length; if (ist !== 'Neukraut/Neukraut/1/0') f.push(name + ': Verlauf/Cloud/Fotos/Aufträge „' + ist + '“'); if (wartet !== (oben ? '' : 'Neukraut')) f.push(name + ': in der Warteschlange „' + wartet + '“'); if (satz !== 'Alle Scans gelöscht') f.push(name + ': gesagt „' + satz + '“'); if (!W.verlauf()[0] || !W.fotos[String(W.verlauf()[0].photoUrl).slice(W.BASIS.length)]) f.push(name + ': das Foto des neuen fehlt');
        }
        // die Antwort dauert zu lange: Der Auftrag für später gilt bis zum Tippen
        await W.frisch(); await W.scan('scan_' + (Date.now() - 90000) + '_alt1', 'Altkraut').los; W.zeilen[0].created_at = new Date(Date.now() - 90000).toISOString(); const frist = GS_SCAN_WEG_MS; GS_SCAN_WEG_MS = 120; const h = halt(wege['die Frage nach den Zeilen läuft']), weg = gsScanHistDeleteAll(); if (!(await h.da())) return { ok: false, warum: 'Aufbau: die Frage hängt nicht' }; await K.warte(20); { const g = W.halt; W.halt = null; await W.scan('scan_' + Date.now() + '_neu', 'Neukraut').los; W.halt = g; } await weg; GS_SCAN_WEG_MS = frist; h.los(); await K.warte(60); await W.flush(); await gsLoadCloudScans(); n++;
        if (W.namen() + '/' + W.zeilen.map((z) => z.species_name).join() !== 'Neukraut/Neukraut') f.push('nach der Frist: „' + W.namen() + '/' + W.zeilen.map((z) => z.species_name) + '“'); if (!W.satz(/^Alle Scans hier gelöscht/)) f.push('nach der Frist gesagt: „' + W.gesagt() + '“');
        // … und dieser Auftrag nennt den neuen auch dann nicht, wenn das Gerät ihn nicht mehr kennt: Der neue ist schon oben, da reisst das Netz ab, danach meldet sich A ab und wieder an
        await W.frisch(); const h3 = halt(wege['ein älterer lädt noch hoch']), fr = W.scan('scan_' + (Date.now() - 5000) + '_alt3', 'Eilkraut'); if (!(await h3.da())) return { ok: false, warum: 'Aufbau: Das Hochladen hängt nicht' }; const weg3 = gsScanHistDeleteAll(); await K.warte(20); { const g = W.halt; W.halt = null; await W.scan('scan_' + Date.now() + '_neu', 'Neukraut').los; W.halt = g; }
        h3.los(); W.halt = (m, tab) => { if (m === 'GET' && tab === 'user_scans') W.online(false); return null; }; await weg3; await fr.los; W.halt = null; if ((await W.lager('pending_sync')).length !== 1) return { ok: false, warum: 'Aufbau: Es wartet kein Auftrag' }; W.wechsel(W.B); W.wechsel(A); W.online(true); await W.flush(); await K.warte(40); n++;
        if (W.zeilen.map((z) => z.species_name).join() + '/' + Object.keys(W.fotos).length !== 'Neukraut/1') f.push('Auftrag nach dem Abmelden: in der Cloud „' + W.zeilen.map((z) => z.species_name) + '“, ' + Object.keys(W.fotos).length + ' Fotos');
        // die gelernte Art des neuen bleibt, die der alten geht — und mit ihr nur ihr Favorit
        await W.frisch(); const t0 = Date.now(), neuId = 'scan_' + (t0 + 40) + '_neu'; K.lege([Object.assign(K.scan('scan_' + (t0 - 90000) + '_alt', 'Zzz Altkraut', 'Zzzus altkraut', 1), { _kennung: 1 })], [K.art('31', 'Zzz Altkraut', 'Zzzus altkraut', { scan_id: 'scan_' + (t0 - 90000) + '_alt' }), K.art('32', 'Zzz Neukraut', 'Zzzus neukraut', { scan_id: neuId })], []); const da = (n) => (_gsEigeneArtZu(n, '') || {}).id; favs = [da('Zzz Altkraut'), da('Zzz Neukraut')]; localStorage.setItem('ps_favs', JSON.stringify(favs)); const fneu = favs[1]; if (!favs[0] || !fneu) return { ok: false, warum: 'Aufbau: Die gelernten Arten stehen nicht in der Liste' };
        const h2 = halt(wege['die Frage nach den Zeilen läuft']), weg2 = gsScanHistDeleteAll(); await h2.da(); await K.warte(60); gsAddScanHistory({ id: neuId, name: 'Zzz Neukraut', latin: 'Zzzus neukraut', conf: 97, ts: Date.now() }); h2.los(); await weg2; n++; if ((K.les('gs_confirmed_species') || []).map((c) => c.name).join() !== 'Zzz Neukraut' || !da('Zzz Neukraut') || da('Zzz Altkraut') || favs.join() !== fneu) f.push('gelernte Arten: ' + (K.les('gs_confirmed_species') || []).map((c) => c.name) + ', ' + favs.length + ' Favoriten');
        // Person A tippt „Alle löschen“ ohne Antwort vom Server, und während sich das Gerät den Auftrag merkt, meldet sich B an: Der Scan von B, der auf Empfang wartet, bleibt
        await W.frisch(); K.lege([K.scan('scan_' + (Date.now() - 90000) + '_a', 'Altkraut', '', 1)], [], []); W.online(false); const q = window.gsQueueOffline; window.gsQueueOffline = async function (art) { const r = await q.apply(this, arguments); if (art === 'scan_weg') { window.gsQueueOffline = q; W.wechsel(W.B); await q('scan', { _scanId: 'scan_' + (Date.now() - 1000) + '_b', name: 'Bkraut' }); } return r; };
        try { await gsScanHistDeleteAll(); } finally { window.gsQueueOffline = q; } n++; if ((await W.lager('pending_scans')).map((x) => x.data.name).join() !== 'Bkraut') f.push('B verliert den Scan, der auf Empfang wartet'); W.wechsel(A);
        // … auch wenn der Wechsel genau dann geschieht, wenn die Warteschlange aufgeht
        await W.frisch(); K.lege([K.scan('scan_' + (Date.now() - 90000) + '_a', 'Altkraut', '', 1)], [], []); await window.gsQueueOffline('scan', { _scanId: 'scan_' + (Date.now() - 1000) + '_b', name: 'Bkraut' }, W.B); W.online(false); const ws = window.gsScanAusWarteschlange; window.gsScanAusWarteschlange = function () { const p = ws.apply(this, arguments); W.wechsel(W.B); return p; };
        try { await gsScanHistDeleteAll(); } finally { window.gsScanAusWarteschlange = ws; } n++; if ((await W.lager('pending_scans')).map((x) => x.data.name).join() !== 'Bkraut') f.push('Wechsel beim Öffnen der Warteschlange: B verliert den Scan'); W.wechsel(A);
      } finally { favs = alt; if (vor === null) localStorage.removeItem('ps_favs'); else localStorage.setItem('ps_favs', vor); await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' Lagen: während der Frage, während des Löschens, während ein älterer hochlädt, je oben oder wartend, Uhr eine Stunde vor und nach, nach der Frist, nach Abmelden und Anmelden, mit gelernter Art, mit Kontowechsel' };
    },
  },
  {
    name: 'GL15 · Der Abgleich legt Karte und Kopie desselben Scans zusammen, und dabei geht nichts verloren, was die Person getan hat: Berichtigung, beide Notizen, die Zeit des Scannens und die gelernte Art',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = []; let n = 0;
      try {
        const A = W.A, H = 3600, zeile = (mehr) => W.zeile(A, 'Bärlauch', 5 * H, Object.assign({ species_latin: 'Allium ursinum', category: 'wildpflanze', edible: true, thumb: W.foto(A, 'einzeln.jpg') }, mehr)), s = (z, mehr) => Object.assign(K.scan('a', z.species_name, z.species_latin, 0), { ts: Date.now() - 9 * H * 1000, edible: true, photoUrl: z.thumb, conf: 90 }, mehr);
        const wie = () => W.verlauf().map((x) => [x.id || '-', x.name, x.ki_name || '', x.tox, x.edible, String(x.note || '').replace(/\n/g, '+')].join('/')).join(' | '), ab = async (l) => { K.lege(l, [], []); await gsLoadCloudScans(); await gsLoadCloudScans(); n++; return wie(); };
        const korrekt = { name: 'Maiglöckchen', latin: 'Convallaria majalis', tox: 5, toxic: true, edible: false, warning: 'Tödlich giftig', ki_name: 'Bärlauch', geaendert: 'korrektur', confidence: null, conf: null };
        // die obere Karte ist die Kopie: Dort wird berichtigt, mit der echten Funktion
        await W.frisch(); let z = zeile(); K.lege([W.kopie(z), s(z)], [], []); const pm = window.gsPromptModal; window.gsPromptModal = async () => 'Maiglöckchen'; try { await gsScanHistoryReportWrong(0); } finally { window.gsPromptModal = pm; } try { closeScanDetail(); } catch (_) {}
        const vorher = W.verlauf(); if (vorher[0].ki_name !== 'Bärlauch' || vorher[1].ki_name) return { ok: false, warum: 'Aufbau: Die Kopie ist nicht berichtigt (' + wie() + ')' }; let ist = await ab(vorher); if (!/^a\/Maiglöckchen\/Bärlauch\/5\/false\/$/.test(ist)) f.push('an der Kopie berichtigt: „' + ist + '“'); if (!W.verlauf()[0].toxic || !/giftig/i.test(W.verlauf()[0].warning || '')) f.push('… die Warnung fehlt');
        // nur am Eintrag berichtigt; an beiden: die spätere gilt, in beiden Reihenfolgen
        await W.frisch(); z = zeile(); ist = await ab([W.kopie(z), s(z, Object.assign({ updatedAt: 5 }, korrekt))]); if (!/^a\/Maiglöckchen\/Bärlauch\/5\/false\/$/.test(ist)) f.push('am Eintrag berichtigt: „' + ist + '“');
        for (const [k, e, muss] of [[9, 5, 'Aronstab'], [5, 9, 'Maiglöckchen']]) { await W.frisch(); z = zeile(); ist = await ab([W.kopie(z, Object.assign({}, korrekt, { name: 'Aronstab', latin: 'Arum maculatum', updatedAt: k })), s(z, Object.assign({}, korrekt, { updatedAt: e }))]); if (ist.split('/')[1] !== muss || ist.indexOf('|') > 0) f.push('an beiden berichtigt (' + k + '/' + e + '): „' + ist + '“'); }
        // Notizen: zwei verschiedene bleiben beide, dieselbe steht einmal da, eine einzelne kommt mit
        for (const [k, e, muss] of [['Fichte', 'Papa', 'Papa+Fichte'], ['Papa', 'Papa', 'Papa'], ['Fichte', '', 'Fichte'], ['', 'Papa', 'Papa']]) { await W.frisch(); z = zeile(); ist = await ab([W.kopie(z, { note: k }), s(z, { note: e })]); if (ist !== 'a/Bärlauch//0/true/' + muss) f.push('Notizen „' + k + '“ und „' + e + '“: „' + ist + '“'); }
        // ohne Empfang gemacht, vier Stunden später oben: Der Verlauf zeigt weiter, wann gescannt wurde, und die gelernte Art (von vor v33.169, ohne Kennung) gehört weiter dazu
        await W.frisch(); z = zeile({ species_name: 'Zzzpflanze', species_latin: 'Zzzus unbek', confidence: 97 }); const t = Date.now() - 9 * H * 1000; K.lege([Object.assign(K.scan('a', 'Zzzpflanze', 'Zzzus unbek', 0), { ts: t, conf: 97, photoUrl: z.thumb })], [K.art('99', 'Zzzpflanze', 'Zzzus unbek', { scannedAt: new Date(t).toISOString() })], []); const karten = () => _gsBuildScanHistList().map((x) => x.uid + ' ' + x.name).join(); if (karten() !== 'h_0 Zzzpflanze') return { ok: false, warum: 'Aufbau: ' + karten() };
        await gsLoadCloudScans(); n++; if (karten() !== 'h_0 Zzzpflanze' || W.verlauf()[0].ts !== t || W.stand() !== 'a:1') f.push('Stunden später hochgeladen: Karten „' + karten() + '“, ' + Math.round((Date.now() - W.verlauf()[0].ts) / 3600000) + ' h alt'); await W.loesch((x) => x.id === 'a'); if (karten() || W.zeilen.length || Object.keys(W.fotos).length || (K.les('gs_confirmed_species') || []).length) f.push('… gelöscht: Karten „' + karten() + '“, ' + W.zeilen.length + ' Zeilen, ' + (K.les('gs_confirmed_species') || []).length + ' gelernte Arten');
        // Die Uhr des Geräts geht einen Tag vor: Dann gilt die der Cloud, sonst läge der Scan in der Zukunft
        await W.frisch(); z = zeile(); K.lege([s(z, { ts: Date.now() + 86400000 })], [], []); await gsLoadCloudScans(); n++; if (W.verlauf()[0].ts !== Date.parse(z.created_at) || W.stand() !== 'a:1') f.push('Uhr einen Tag vor: ' + Math.round((W.verlauf()[0].ts - Date.now()) / 3600000) + ' h');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' Lagen, je zweimal abgeglichen: berichtigt an der Kopie, am Eintrag, an beiden · vier Paare von Notizen · Stunden später hochgeladen · Uhr des Geräts voraus' };
    },
  },
  {
    name: 'GL16 · Ein alter Scan mit zwei Zeilen ist erst weg, wenn beide weg sind: ohne Empfang gelöscht und der Abgleich ist schneller, am Rand der geholten Zeilen, und aus einem Backup von vor v33.179',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = []; let n = 0;
      try {
        const A = W.A, H = 3600, paar = (vor) => { const u = W.foto(A, 'einzeln.jpg'), k = Object.assign(W.kurz(A, 'Steinpilz', vor), { confidence: 97, species_latin: 'Boletus zzz' }), v = W.zeile(A, 'Steinpilz', vor - 4, { species_latin: 'Boletus zzz', category: 'pilz', confidence: 97, thumb: u }); return { u, k, v }; }, s = (vor, mehr) => Object.assign(K.scan('a', 'Steinpilz', 'Boletus zzz', 0), { ts: Date.now() - vor * 1000, conf: 97, category: 'pilz' }, mehr);
        const leer = async (was) => { n++; const ist = W.stand() + '/' + W.zeilen.length + '/' + Object.keys(W.fotos).length + '/' + (await W.lager('pending_sync')).length; if (ist !== '/0/0/0') f.push(was + ': Verlauf/Zeilen/Fotos/Aufträge „' + ist + '“'); };
        // ohne Empfang gelöscht, bevor hier je ein Abgleich lief; mit dem Empfang kommt zuerst der Abgleich: als eigener Eintrag und als Kopie von einem anderen Gerät
        for (const eigen of [true, false]) { await W.frisch(); const p = paar(5 * H); K.lege([eigen ? s(5 * H + 1, { photoUrl: p.u }) : W.kopie(p.v)], [], []); W.online(false); await W.loesch(() => true); W.online(true); await gsLoadCloudScans(); if (W.stand()) f.push((eigen ? 'eigener' : 'Kopie') + ': Bis der Auftrag erledigt ist, steht er wieder da („' + W.stand() + '“)'); await W.flush(); await K.warte(40); await gsLoadCloudScans(); await leer((eigen ? 'eigener' : 'Kopie') + ', ohne Empfang gelöscht'); }
        // … und nur die eigene kurze: Die eines anderen Scans gleicher Art, drei Minuten daneben, bleibt sichtbar
        await W.frisch(); const p2 = paar(5 * H), fremd = Object.assign(W.kurz(A, 'Steinpilz', 5 * H - 200), { confidence: 96 }); K.lege([s(5 * H + 1, { photoUrl: p2.u })], [], []); W.online(false); await W.loesch(() => true); W.online(true); await gsLoadCloudScans(); n++; if (W.stand() !== '-:3') f.push('eine fremde kurze Zeile: „' + W.stand() + '“'); await W.flush(); if (W.zeilen.map((z) => z.id).join() !== fremd.id) f.push('eine fremde kurze Zeile: in der Cloud ' + W.zeilen.length);
        // ohne Foto ist nichts eindeutig: Der Auftrag löscht nichts, also fehlt auch keine der beiden Zeilen an der Karte, die danach dasteht — und wer sie löscht, löscht beide
        await W.frisch(); const p6 = paar(5 * H); p6.v.thumb = null; W.fotos = {}; K.lege([s(5 * H + 1)], [], []); W.online(false); await W.loesch(() => true); W.online(true); await gsLoadCloudScans(); if (W.stand() !== '-:1+2') f.push('ohne Foto, vor dem Nachholen: „' + W.stand() + '“'); W.online(false); await W.loesch(() => true); W.online(true); await W.flush(); await gsLoadCloudScans(); await leer('ohne Foto, die Karte danach gelöscht');
        // langsames Netz: Die volle Zeile kam erst neunzig Sekunden nach der kurzen. Gelöscht wird die Kopie der vollen, bevor nach dem Update ein Abgleich lief: allein, oder neben der Karte, die danach auch geht
        for (const mit of [false, true]) for (const netz of [true, false]) {
          await W.frisch(); const p9 = paar(5 * H); p9.v.created_at = new Date(Date.parse(p9.k.created_at) + 90000).toISOString(); K.lege([W.kopie(p9.v)].concat(mit ? [s(5 * H + 1)] : []), [], []); W.online(netz); await W.loesch((x) => !x.id); if (!netz) { W.online(true); await W.flush(); }
          if (mit) { n++; if (W.zeilen.length !== 2 || W.stand() !== 'a:1+2') f.push('langsames Netz, die Karte bleibt: „' + W.stand() + '“, in der Cloud ' + W.zeilen.length); W.online(netz); await W.loesch((x) => x.id === 'a'); if (!netz) { W.online(true); await W.flush(); } }
          await K.warte(25); await leer('langsames Netz, ' + (mit ? 'Kopie und Karte' : 'nur die Kopie') + (netz ? '' : ', ohne Empfang'));
        }
        // die volle Zeile ist die letzte, die der Abgleich holt, die kurze liegt gleich dahinter
        await W.frisch(); const p3 = paar(960 * H); for (let i = 0; i < MAX_SCAN_HISTORY - 1; i++) W.zeile(A, 'Linde ' + i, 900 * H - i * H, { species_latin: 'Tilia' }); K.lege([s(960 * H, { photoUrl: p3.u })], [], []); await gsLoadCloudScans(); const a = W.verlauf().find((x) => x.id === 'a') || {}; n++; if ((a._zeilen || []).slice().sort().join() !== [p3.k.id, p3.v.id].sort().join() || W.verlauf().length !== MAX_SCAN_HISTORY) f.push('am Rand: ' + (a._zeilen || []).length + ' Zeilen bekannt, ' + W.verlauf().length + ' Karten'); await W.loesch((x) => x.id === 'a'); await gsLoadCloudScans(); if (W.zeilen.some((z) => z.species_name === 'Steinpilz') || /Steinpilz/.test(W.namen())) f.push('am Rand gelöscht, und er steht wieder da');
        // … oder beide liegen dahinter: Dann kennt der Abgleich keine von beiden, und das Löschen findet sie über das Foto
        await W.frisch(); const p5 = paar(960 * H); for (let i = 0; i < MAX_SCAN_HISTORY; i++) W.zeile(A, 'Linde ' + i, 900 * H - i * H, { species_latin: 'Tilia' }); K.lege([s(960 * H, { photoUrl: p5.u })], [], []); await gsLoadCloudScans(); n++; const a5 = W.verlauf().find((x) => x.id === 'a') || {}; if ((a5._zeilen || []).length) f.push('beide hinter dem Rand: Er merkt sich ' + a5._zeilen.length + ' von zwei Zeilen'); await W.loesch((x) => x.id === 'a'); if (W.zeilen.some((z) => z.species_name === 'Steinpilz')) f.push('beide hinter dem Rand gelöscht, in der Cloud bleiben ' + W.zeilen.filter((z) => z.species_name === 'Steinpilz').length);
        // … oder ein Scan ohne Foto: Seine zwei Zeilen entstanden im selben Augenblick, die kurze ist die letzte geholte, die volle liegt dahinter
        await W.frisch(); const p10 = paar(960 * H); p10.v.thumb = null; W.fotos = {}; p10.v.created_at = new Date(Date.parse(p10.k.created_at) - 1).toISOString(); for (let i = 0; i < MAX_SCAN_HISTORY; i++) W.zeile(A, 'Linde ' + i, 900 * H - i * H, { species_latin: 'Tilia' }); K.lege([s(960 * H, { _cloud: true, ts: Date.parse(p10.k.created_at) })], [], []); await gsLoadCloudScans(); n++; const a10 = W.verlauf().find((x) => x.id === 'a') || {}; if ((a10._zeilen || []).length) f.push('nur die kurze geholt: Er merkt sich ' + a10._zeilen.length + ' von zwei Zeilen'); await W.loesch((x) => x.id === 'a'); if (W.zeilen.some((z) => z.species_name === 'Steinpilz')) f.push('nur die kurze geholt, gelöscht, in der Cloud bleiben ' + W.zeilen.filter((z) => z.species_name === 'Steinpilz').length);
        // allein hinter dem Rand ist eine kurze Zeile keine Karte
        await W.frisch(); W.kurz(A, 'Steinpilz', 960 * H); for (let i = 0; i < MAX_SCAN_HISTORY; i++) W.zeile(A, 'Linde ' + i, 900 * H - i * H, { species_latin: 'Tilia' }); await gsLoadCloudScans(); n++; if (/Steinpilz/.test(W.namen()) || W.verlauf().length !== MAX_SCAN_HISTORY) f.push('hinter dem Rand: ' + W.verlauf().length + ' Karten');
        // eine gelöschte Kopie bringt auch ein Backup nicht zurück, das von selbst eingespielt wird: Es kennt ihre Zeile noch nicht
        await W.frisch(); const p4 = paar(5 * H), sicherung = [W.kopie(p4.v), Object.assign(K.scan('b', 'Ahorn', 'Acer zzz', 0), { ts: Date.now() - 7 * H * 1000 })]; K.lege(JSON.parse(JSON.stringify(sicherung)), [], []); await W.loesch((x) => !x.id); const spiel = (still, was) => { localStorage.removeItem('gs_scan_history'); window._gsRestoreStats = { written: 0, failed: 0 }; window._gsRestoreOhne = []; window._gsRestoreStill = still; try { _gsRestoreKey('gs_scan_history', JSON.parse(JSON.stringify(was || sicherung))); } finally { window._gsRestoreStill = false; } return W.namen(); };
        n += 2; let ist = spiel(true); if (ist !== 'Ahorn') f.push('von selbst zurückgespielt: „' + ist + '“'); ist = spiel(false); if (ist !== 'Steinpilz|Ahorn') f.push('von Hand zurückgeholt: „' + ist + '“');
        // … auch bevor der Auftrag erledigt ist: ohne Empfang gelöscht, neu gestartet, und das Backup ist schneller als das Nachholen
        await W.frisch(); const p8 = paar(5 * H), davor = [W.kopie(p8.v), sicherung[1]]; K.lege(JSON.parse(JSON.stringify(davor)), [], []); W.online(false); await W.loesch((x) => !x.id); W.online(true); n++; ist = spiel(true, davor); if (ist !== 'Ahorn') f.push('ohne Empfang gelöscht, vor dem Nachholen zurückgespielt: „' + ist + '“'); await W.flush();
        // … und nicht die Kopie, die vor dem Update neben ihrer Karte stand: Danach war es EINE Karte, das Backup kennt noch beide. Gelöscht mit und ohne Empfang
        for (const netz of [true, false]) { await W.frisch(); const p7 = paar(5 * H), beide = [Object.assign(s(5 * H + 31, { photoUrl: p7.u }), { name: 'Föhre', ki_name: 'Steinpilz' }), W.kopie(p7.v), sicherung[1]]; K.lege(JSON.parse(JSON.stringify(beide)), [], []); await gsLoadCloudScans(); n++; if (W.verlauf().filter((x) => x.name !== 'Ahorn').length !== 1) f.push('Karte und Kopie, nach dem Abgleich: „' + W.stand() + '“'); W.online(netz); await W.loesch((x) => x.id === 'a'); if (!netz) { W.online(true); await W.flush(); } ist = spiel(true, beide); if (ist !== 'Ahorn') f.push('Karte und Kopie, ' + (netz ? 'mit' : 'ohne') + ' Empfang gelöscht, von selbst zurückgespielt: „' + ist + '“'); }
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' Lagen: eigener und Kopie, eine fremde kurze Zeile, ohne Foto, am Rand, einmal und zweimal dahinter, Backup von selbst (auch vor dem Nachholen) und von Hand, Karte und Kopie im selben Backup' };
    },
  },
  {
    name: 'GL17 · Zwei Karten desselben Scans, wie bis v33.178 oft: Wer eine löscht, behält die andere, hier und in der Cloud, samt Foto und Notiz. Wer auch sie löscht, löscht alles',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = []; let n = 0;
      try {
        const A = W.A, H = 3600, paar = () => { const u = W.foto(A, 'einzeln.jpg'), k = Object.assign(W.kurz(A, 'Steinpilz', 5 * H), { confidence: 97, species_latin: 'Boletus zzz' }), v = W.zeile(A, 'Steinpilz', 5 * H - 4, { species_latin: 'Boletus zzz', category: 'pilz', confidence: 97, thumb: u }); return { u, k, v }; }, eintrag = (mehr) => Object.assign(K.scan('a', 'Steinpilz', 'Boletus zzz', 0), { ts: Date.now() - (5 * H + 1) * 1000, conf: 97, category: 'pilz' }, mehr);
        const lagen = { 'zwei Kopien, die kurze gelöscht': (p) => [[W.kopie(p.v), W.kopie(p.k)], p.k], 'zwei Kopien, die volle gelöscht': (p) => [[W.kopie(p.v), W.kopie(p.k)], p.v], 'Eintrag und Kopie, der Eintrag gelöscht': (p) => [[W.kopie(p.v), eintrag({ photoUrl: p.u })], 'a'], 'Eintrag und Kopie, die Kopie gelöscht': (p) => [[W.kopie(p.v), eintrag({ photoUrl: p.u })], p.v] };
        for (const lage in lagen) for (const weg of ['mit Empfang', 'ohne, dann zuerst der Abgleich', 'ohne, dann zuerst der Auftrag']) {
          await W.frisch(); const p = paar(), was = lage + ' (' + weg + '): ', [liste, ziel] = lagen[lage](p), t = ziel === 'a' ? 0 : Date.parse(ziel.created_at); K.lege(liste, [], []); W.online(weg === 'mit Empfang');
          const r = await W.loesch((x) => t ? !x.id && x.ts === t : x.id === ziel); if (weg !== 'mit Empfang') { W.online(true); if (/Abgleich/.test(weg)) await gsLoadCloudScans(); await W.flush(); await K.warte(40); } n++;
          if (W.verlauf().length !== 1 || W.zeilen.length !== 2 || Object.keys(W.fotos).length !== 1) f.push(was + W.verlauf().length + ' Karten, in der Cloud ' + W.zeilen.length + ' Zeilen und ' + Object.keys(W.fotos).length + ' Fotos');
          if (weg === 'mit Empfang' && r.satz !== 'Hier gelöscht — Er steht noch einmal im Verlauf, darum bleibt er in der Cloud.') f.push(was + '„' + r.satz + '“'); if (ziel === 'a' && !/^Er verschwindet hier\. In der Cloud lösche ich ihn nur, wenn/.test(r.frage)) f.push(was + 'gefragt „' + r.frage.slice(0, 70) + '“');
          // die andere bekommt mit dem nächsten Start eine Notiz; ein Backup, das von selbst kommt, darf sie nicht für gelöscht halten
          if (weg !== 'ohne, dann zuerst der Abgleich') { await gsLoadCloudScans(); const v = W.verlauf(); v.forEach((x) => { x.note = 'am Bach'; }); localStorage.removeItem('gs_scan_history'); window._gsRestoreStats = { written: 0, failed: 0 }; window._gsRestoreOhne = []; window._gsRestoreStill = true; try { _gsRestoreKey('gs_scan_history', v); } finally { window._gsRestoreStill = false; } if ((W.verlauf()[0] || {}).note !== 'am Bach' || W.verlauf().length !== 1) f.push(was + 'nach dem Backup ' + W.verlauf().length + ' Karten, Notiz „' + ((W.verlauf()[0] || {}).note || '') + '“'); }
          await W.loesch(() => true); await gsLoadCloudScans(); const rest = W.verlauf().length + '/' + W.zeilen.length + '/' + Object.keys(W.fotos).length + '/' + (await W.lager('pending_sync')).length; if (rest !== '0/0/0/0') f.push(was + 'dann die andere gelöscht, Verlauf/Zeilen/Fotos/Aufträge „' + rest + '“');
        }
        // Zwei wirkliche Scans aus einer Minute, und die alte App gab dem zweiten das Foto des ersten: Der zweite ist keine zweite Karte des ersten
        for (const kennt of [false, true]) {
          await W.frisch(); const pa = W.foto(A, 'a.jpg'), pb = W.foto(A, 'b.jpg'), ra = W.zeile(A, 'Eibe', 95, { thumb: pa }), rb = W.zeile(A, 'Eibe', 60, { thumb: pb }), s = (id, sek, mehr) => Object.assign(K.scan(id, 'Eibe', 'Zzzus x', 0), { ts: Date.now() - sek * 1000, photoUrl: pa }, mehr);
          K.lege([s('b', 65), kennt ? s('a', 0, { ts: Date.parse(ra.created_at), _cloud: true }) : s('a', 100)], [], []); const r = await W.loesch((x) => x.id === 'a'); n++;
          if (W.zeilen.map((z) => z.id).join() !== rb.id || W.stand() !== 'b:' || Object.keys(W.fotos).length !== 2 || r.satz !== 'Scan gelöscht — Das Foto bleibt: Es wird noch an anderer Stelle gezeigt.') f.push('das Foto des ersten am zweiten, der erste gelöscht' + (kennt ? ' (kennt seinen Zeitpunkt)' : '') + ': in der Cloud ' + W.zeilen.length + ', Verlauf „' + W.stand() + '“, „' + r.satz + '“');
        }
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' Lagen: zwei Kopien und Eintrag mit Kopie, je beide Karten, mit Empfang, zuerst der Abgleich, zuerst der Auftrag; danach je Notiz, Backup und die andere gelöscht; dazu das Foto des Nachbarn' };
    },
  },
  {
    name: 'GL18 · Ein alter Scan, der erst Stunden später hinaufkam, steht zweimal da: Wer die Kopie löscht und die Karte behält, behält ihn auch in der Cloud — wer danach auch die Karte löscht, löscht beide, und ein anderer Scan derselben Art zählt nicht',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = []; let n = 0;
      try {
        const A = W.A, H = 3600, u = () => W.foto(A, 'k1abc_scanEibe.jpg'), s = (vorSek, mehr) => Object.assign(K.scan('a', 'Eibe', 'Zzzus eibe', 0), { ts: Date.now() - vorSek * 1000 }, mehr), z = (vorSek, mehr) => W.zeile(A, 'Eibe', vorSek, Object.assign({ species_latin: 'Zzzus eibe' }, mehr)), menge = () => W.zeilen.length + '/' + Object.keys(W.fotos).length, auftraege = async () => (await W.lager('pending_sync')).length;
        const soll = (was, ist, muss) => { n++; if (ist !== muss) f.push(was + ': „' + ist + '“ statt „' + muss + '“'); };
        const BLEIBT = 'Er verschwindet hier. In der Cloud bleibt er, denn im Verlauf steht noch ein Scan, der derselbe sein kann. Das lässt sich nicht rückgängig machen.|Hier gelöscht — In der Cloud bleibt er, denn im Verlauf steht noch ein Scan, der derselbe sein kann. Löschst du auch den, geht beides.|', GEHT = 'Er verschwindet hier und in der Cloud, samt Foto. Das lässt sich nicht rückgängig machen.|Scan gelöscht';
        // 1 · die Kopie geht, die Karte bekommt die Zeile: mit und ohne Empfang, mit der gemeinsamen Datei und ganz ohne Foto
        for (const netz of [true, false]) for (const bild of [true, false]) {
          const was = (bild ? 'gemeinsame Datei' : 'ohne Foto') + (netz ? '' : ', ohne Empfang'); await W.frisch(); const th = bild ? u() : null; z(5 * H, { thumb: th }); K.lege([s(10 * H, { photoUrl: th || '', note: 'am Bach' })], [], []); await gsLoadCloudScans(); if (W.stand() !== '-:1 a:') return { ok: false, warum: 'Aufbau: Karte und Kopie stehen nicht nebeneinander (' + W.stand() + ')' };
          W.online(netz); let e = await W.loesch((x) => !x.id); soll(was, e.frage + '|' + e.satz + '|' + W.stand() + '|' + menge() + '|' + await auftraege() + '|' + Object.keys(W.marken()).length, BLEIBT + 'a:1|' + (bild ? '1/1' : '1/0') + '|0|0');
          W.online(true); await W.flush(); await gsLoadCloudScans(); soll(was + ', nach dem Abgleich', W.stand() + '|' + (W.verlauf()[0] || {}).note, 'a:1|am Bach');
          const hier = localStorage.getItem('gs_scan_history'); K.lege([], [], []); await gsLoadCloudScans(); soll(was + ', auf einem neuen Gerät', W.stand(), '-:1'); localStorage.setItem('gs_scan_history', hier);
          e = await W.loesch((x) => x.id === 'a'); soll(was + ', danach die Karte', e.frage + '|' + e.satz + '|' + W.stand() + '|' + menge(), GEHT + '||0/0');
        }
        // 2 · die Karte ist nicht dieser Scan: Dann geht die Kopie mit Zeile und Foto, und die Karte bleibt, wie sie ist
        const eigen = () => W.foto(A, 'f9.jpg');
        for (const [was, karte, zeile] of [['andere Sicherheit', () => s(10 * H, { conf: 71 })], ['anderes Latein', () => s(10 * H, { latin: 'Taxus baccata' })], ['sie kennt ihre Zeile', () => s(10 * H, { _zeilen: [W.nr(77)] })], ['ihre Zeile trägt ihre Kennung', () => s(10 * H, { _kennung: 1 })], ['sie zeigt ihr eigenes Foto', () => s(10 * H, { photoUrl: W.BASIS + A + '/f8.jpg' })],
          ['nach der Zeile gescannt', () => s(4 * H)], ['hundert Tage vorher', () => s(105 * 24 * H)], ['die Kopie zeigt ein eigenes Foto, fünf Stunden später', () => s(10 * H), () => z(5 * H, { thumb: eigen() })]]) {
          await W.frisch(); if (zeile) zeile(); else z(5 * H, { thumb: u() }); const k = karte(); K.lege([k], [], []); await gsLoadCloudScans(); const da = W.stand().split(' ').find((x) => /^a:/.test(x)); if (W.verlauf().length !== 2) { f.push(was + ': Aufbau, ' + W.stand()); continue; }
          const e = await W.loesch((x) => !x.id); soll(was, e.frage + '|' + e.satz + '|' + W.stand() + '|' + menge(), GEHT + '|' + da + '|0/0');
        }
        // 3 · sie ist es: umbenannt, und bei langsamem Netz (die Zeile zeigt ein eigenes Foto, eine halbe Minute nach dem Scan)
        for (const [was, karte, zeile] of [['umbenannt', () => s(10 * H, { name: 'Weisstanne', ki_name: 'Eibe', latin: 'Abies alba', conf: 100 })], ['eigenes Foto, eine halbe Minute später', () => s(100), () => z(70, { thumb: eigen() })], ['die Uhr des Geräts ging eine halbe Minute vor', () => s(5 * H - 30)],
          ['ihr Foto wurde später nachgeholt', () => s(10 * H, { photoUrl: W.foto(A, W.dateiname('scan-1798544412651-Eibe') + '.jpg') })], ['… von dieser Version', () => s(10 * H, { photo: 'data:image/jpeg;base64,QUJD', _needsPhotoSync: true })]]) {
          await W.frisch(); if (zeile) zeile(); else z(5 * H, { thumb: was[0] === 'd' ? eigen() : u() }); K.lege([karte()], [], []); const foto = W.verlauf()[0]; if (foto.photo && await gsRetryPhotoUploads() !== 1) return { ok: false, warum: 'Aufbau: Das Foto wird nicht nachgeholt' }; await gsLoadCloudScans(); if (W.verlauf().length !== 2) { f.push(was + ': Aufbau, ' + W.stand()); continue; } const e = await W.loesch((x) => !x.id); soll(was, e.frage + '|' + e.satz + '|' + W.stand() + '|' + menge(), BLEIBT + 'a:1|1/' + (foto.photo || foto.photoUrl ? 2 : 1));
        }
        // 4 · zwei Kopien, eine Karte: Die erste bleibt für sie stehen, die zweite geht
        await W.frisch(); z(5 * H, { thumb: u() }); z(4 * H, { thumb: u() }); K.lege([s(10 * H)], [], []); await gsLoadCloudScans(); await W.loesch((x) => !x.id && x._zeilen[0] === W.nr(1)); soll('zwei Kopien, die erste gelöscht', W.stand(), '-:2 a:1'); let e = await W.loesch((x) => !x.id); soll('… die zweite', e.satz + '|' + W.stand() + '|' + menge(), 'Scan gelöscht — Das Foto bleibt: Es wird noch an anderer Stelle gezeigt.|a:1|1/1');
        // 5 · vor dem ersten Abgleich kennt die Kopie ihre Nummer noch nicht: mit Empfang, ohne, und ohne Empfang beide gelöscht
        for (const [was, netz, beide] of [['ohne Nummer', true, false], ['ohne Nummer, ohne Empfang', false, false], ['ohne Nummer, ohne Empfang, beide gelöscht', false, true]]) {
          await W.frisch(); const zz = z(5 * H, { thumb: u() }); K.lege([W.kopie(zz), s(10 * H)], [], []); W.online(netz); e = await W.loesch((x) => !x.id); soll(was + ', gefragt und gesagt', e.frage + '|' + e.satz + '|', BLEIBT); if (beide) await W.loesch((x) => x.id === 'a'); W.online(true); await W.flush(); soll(was + ', danach', W.stand() + '|' + menge() + '|' + await auftraege(), beide ? '|0/0|0' : 'a:1|1/1|0');
          await gsLoadCloudScans(); soll(was + ', nach dem Abgleich', W.stand(), beide ? '' : 'a:1');
        }
        // 6 · die gelernte Art hing an der Kopie: Sie bleibt und zeigt auf die Karte
        await W.frisch(); const zl = z(5 * H, { thumb: eigen() }), art = { id: 'SCAN_1', name: 'Eibe', lat: 'Zzzus eibe', scannedAt: zl.created_at, isUserScan: true, _unverified: true }; K.lege([s(5 * H - 30)], [art], []); await gsLoadCloudScans(); if (W.verlauf().length !== 2) return { ok: false, warum: 'Aufbau: gelernte Art, ' + W.stand() }; await W.loesch((x) => !x.id); soll('die gelernte Art', (K.les('gs_confirmed_species') || []).map((c) => c.id + ':' + c.scan_id).join() + '|' + W.stand(), 'SCAN_1:a|a:1');
        await W.frisch(); z(5 * H, { thumb: u() }); K.lege([s(10 * H)], [], []); await gsLoadCloudScans(); W.online(false); await W.loesch((x) => !x.id); await W.loesch((x) => x.id === 'a'); W.online(true); await W.flush(); soll('beide ohne Empfang gelöscht', W.stand() + '|' + menge() + '|' + await auftraege(), '|0/0|0');
        // 7 · die Karte hat in der Cloud schon eine Zeile aus ihrer Zeit: Dann braucht sie die der Kopie nicht, und die Kopie geht wirklich. Ohne Empfang auch, wenn die App vorher neu startet
        for (const netz of [true, false]) {
          await W.frisch(); z(10 * H - 5); z(5 * H, { thumb: u() }); K.lege([s(10 * H)], [], []); await gsLoadCloudScans(); if (W.stand() !== '-:2 a:') return { ok: false, warum: 'Aufbau: Zeile aus ihrer Zeit, ' + W.stand() };
          W.online(netz); e = await W.loesch((x) => !x.id); if (!netz) _gsScanNahe = Object.create(null); W.online(true); await W.flush();
          soll('sie hat schon eine Zeile' + (netz ? '' : ', ohne Empfang'), e.frage + '|' + e.satz + '|' + W.stand() + '|' + menge() + '|' + +W.zeilen[0].id.slice(-3) + '|' + await auftraege(), (netz ? GEHT : 'Hier verschwindet er sofort, in der Cloud samt Foto, sobald du wieder Empfang hast. Das lässt sich nicht rückgängig machen.|Hier gelöscht — In der Cloud lösche ich ihn, sobald du wieder Empfang hast.') + '|a:|1/0|1|0');
        }
        // 8 · zwei Karten kommen in Frage, und die umbenannte steht vorn: Die Zeile bekommt die, die genau passt. Steht nur die umbenannte da, bekommt sie sie (oben)
        for (const netz of [true, false]) { await W.frisch(); z(5 * H, { thumb: u() }); K.lege([s(8 * H, { id: 'b', name: 'Weisstanne', ki_name: 'Eibe', latin: 'Abies alba', conf: 71 }), s(10 * H)], [], []); await gsLoadCloudScans(); if (W.stand() !== '-:1 b: a:') return { ok: false, warum: 'Aufbau: zwei Karten, ' + W.stand() }; W.online(netz); e = await W.loesch((x) => !x.id); W.online(true); await W.flush(); soll('zwei Karten' + (netz ? '' : ', ohne Empfang'), W.stand() + '|' + menge(), 'b: a:1|1/1'); }
        // 9 · mehr Scans in der Cloud, als der Abgleich holt: Die ältere Karte hat dort längst ihre eigene Zeile. Die App fragt nach, und die Kopie geht wirklich. Ohne Antwort oder ohne Karte, die in Frage kommt, bleibt alles, wie es war
        for (const [was, stumm] of [['mehr als eine Seite in der Cloud', ''], ['… und die Karte stammt aus ihrer Zeile, die ein eigenes Foto hat', 'genau'], ['… und der Server schweigt', 'schweigt'], ['… und der Server sagt Nein', 'nein']]) {
          await W.frisch(); const ez = z(40 * 24 * H - 4, stumm === 'genau' ? { thumb: W.foto(A, 'anders.jpg') } : {}), eig = W.nr(1); z(5 * H, { thumb: u() }); const nr2 = W.nr(2); for (let i = 0; i < 55; i++) W.zeile(A, 'Linde', 6 * H + i * 60, { species_latin: 'Zzztilia', confidence: 50 + i % 40 }); K.lege([Object.assign(s(40 * 24 * H), stumm === 'genau' ? { _cloud: true, ts: Date.parse(ez.created_at) } : {})], [], []); await gsLoadCloudScans();
          const da = W.stand().split(' ').filter((x) => /^(-:2|a:.*)$/.test(x)).join(' '); if (da !== '-:2 a:') return { ok: false, warum: 'Aufbau: viele Zeilen, ' + W.stand().slice(0, 200) };
          const echt = window.sbFetch, still = /schweigt|nein/.test(stumm); if (still) window.sbFetch = (p, o) => (/&species_name=eq\./.test(p) ? (stumm === 'nein' ? Promise.resolve({ data: null, error: { message: 'x', status: 500 } }) : new Promise(() => {})) : echt(p, o));
          const t0 = performance.now(); try { e = await W.loesch((x) => !x.id && (x._zeilen || [])[0] === nr2); } finally { window.sbFetch = echt; } if (performance.now() - t0 > 9000) f.push(was + ': Die Rückfrage kommt erst nach ' + Math.round((performance.now() - t0) / 1000) + ' Sekunden');
          soll(was, e.frage + '|' + e.satz + '|' + W.zeilen.some((x) => x.id === eig) + '/' + W.zeilen.some((x) => x.id === nr2) + '|' + W.verlauf().filter((x) => x.id === 'a').map((x) => (x._zeilen || []).join()).join(), still ? BLEIBT + 'true/true|' + nr2 : GEHT + '|true/false|');
        }
        // … die Zeile, die mit der Kopie geht, ist keine eigene der Karte: ein Scan ohne Foto, eine Minute auseinander, und nach dem Update lief noch kein Abgleich
        await W.frisch(); { const zz = z(5 * H - 60); K.lege([W.kopie(zz), s(5 * H)], [], []); } e = await W.loesch((x) => !x.id); soll('dieselbe Minute, ohne Foto', e.frage + '|' + e.satz + '|' + W.stand() + '|' + menge(), BLEIBT + 'a:1|1/0');
        // … und sagte die Rückfrage „bleibt“, weil noch kein Abgleich lief, dann bleibt sie auch, wenn der Abgleich danach mehr weiss
        await W.frisch(); z(10 * H - 5); { const zz = z(5 * H, { thumb: u() }); K.lege([W.kopie(zz), s(10 * H)], [], []); } W.online(false); e = await W.loesch((x) => !x.id); W.online(true); await gsLoadCloudScans(); await W.flush(); soll('gesagt ist gesagt', e.frage + '|' + e.satz + '|' + W.stand() + '|' + menge(), BLEIBT + 'a:2|2/1');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' Prüfungen: mit und ohne Empfang, mit und ohne Foto, neues Gerät, danach die Karte · acht Karten, die ein anderer Scan sind · umbenannt, langsames Netz, falsche Uhr, Foto nachgeholt · zwei Kopien · vor dem ersten Abgleich · sie hat schon eine eigene Zeile: Dann geht die Kopie' };
    },
  },
  {
    name: 'GL19 · „Alle löschen“ meint alle: auch einen Scan aus einer Zeit, in der die Uhr vorging, und einen, dessen Zeile erst nach dem Tippen ankommt — die Rückfrage nennt die gelernten Arten, und das Foto eines neueren Scans bleibt',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = []; let n = 0;
      try {
        const A = W.A, H = 3600, menge = () => W.zeilen.length + '/' + Object.keys(W.fotos).length, auftraege = async () => (await W.lager('pending_sync')).length, soll = (was, ist, muss) => { n++; if (ist !== muss) f.push(was + ': „' + ist + '“ statt „' + muss + '“'); };
        const alle = async () => { W.saetze.length = 0; W.frage = null; await gsScanHistDeleteAll(); await W.wart(50); return { frage: (W.frage || {}).message || '', satz: W.gesagt() }; }, mit = (id, name, vorSek, mehr) => W.zeile(A, name, vorSek, Object.assign({ context: { scan_id: id }, thumb: W.foto(A, id.replace(/\W/g, '') + '.jpg') }, mehr));
        const still = (liste, key) => { window._gsRestoreStill = true; K.legeRoh ? 0 : 0; _gsRestoreKey(key || 'gs_scan_history', JSON.parse(JSON.stringify(liste))); window._gsRestoreStill = false; };
        // 1 · die Uhr ging beim Scannen eine Stunde vor; jetzt geht sie richtig. Auch das Backup, das von selbst kommt, bringt ihn nicht zurück
        await W.frisch(); const spaeter = Date.now() + H * 1000, id = 'scan_' + spaeter + '_vor1'; mit(id, 'Eibe', 50); mit('b', 'Buche', 40); const art = { id: 'SCAN_' + spaeter, name: 'Zzz Lernkraut', lat: 'Zzzus lernkrautus', scan_id: id, scannedAt: new Date(spaeter).toISOString(), isUserScan: true, _unverified: true };
        const verlauf = [Object.assign(K.scan(id, 'Eibe', '', 0), { ts: spaeter, photoUrl: W.BASIS + A + '/' + id.replace(/\W/g, '') + '.jpg', _kennung: 1 }), Object.assign(K.scan('b', 'Buche', '', 1), { photoUrl: W.BASIS + A + '/b.jpg', _kennung: 1 })]; K.lege(verlauf, [art], []);
        let e = await alle(); soll('die Uhr ging vor', e.satz + '|' + W.namen() + '|' + menge(), 'Alle Scans gelöscht||0/0'); localStorage.removeItem('gs_scan_history'); localStorage.removeItem('gs_confirmed_species'); still(verlauf); still([art], 'gs_confirmed_species'); soll('… und das Backup von selbst', W.namen() + '|' + (K.les('gs_confirmed_species') || []).length, '|0');
        // … ohne falsche Uhr genügt EINE Marke
        await W.frisch(); mit('b', 'Buche', 40); K.lege([Object.assign(K.scan('b', 'Buche', '', 1), { _zeilen: [W.nr(1)] })], [], []); await alle(); soll('Marken', Object.keys(W.marken()).join(), 'alle');
        // 2 · ohne Empfang: Die Zeile eines Scans von vorher entsteht erst nach dem Tippen. Ein Scan, der danach entstand, bleibt
        await W.frisch(); K.lege([K.scan('l1', 'Lindenkraut', '', 1), Object.assign(K.scan('b', 'Buche', '', 1), { _zeilen: [W.nr(1)] })], [], []); mit('b', 'Buche', 40); W.online(false); e = await alle(); soll('ohne Empfang, gesagt', e.satz, 'Alle Scans hier gelöscht — In der Cloud lösche ich sie, sobald du wieder Empfang hast.');
        mit('l1', 'Lindenkraut', -2); mit('n1', 'Neukraut', -3); K.lege([K.scan('n1', 'Neukraut', '', 0)], [], []); W.neustart(); W.online(true); await gsLoadCloudScans(); soll('ohne Empfang, vor dem Nachholen', W.namen(), 'Neukraut'); await W.flush(); soll('ohne Empfang, danach', W.zeilen.map((x) => x.context.scan_id).join() + '|' + Object.keys(W.fotos).length + '|' + await auftraege(), 'n1|1|0'); await gsLoadCloudScans(); soll('… und im Verlauf', W.namen(), 'Neukraut');
        // 3 · er lädt noch hoch, als die Geduld endet, und die App geht zu, bevor die Antwort kommt: einzeln und „alle“
        for (const viele of [false, true]) {
          await W.frisch(); [GS_SCAN_WEG_MS, GS_SCAN_LOS_MS] = [400, 40]; let los = null; W.halt = (m, tab) => m === 'POST' && tab === 'user_scans' ? new Promise((r) => { los = r; }) : null; const h = W.scan('h1', 'Hochkraut'); await K.bis(() => los, 2000); if (!los) return { ok: false, warum: 'Aufbau: Das Hochladen hängt nicht' };
          e = viele ? await alle() : await W.loesch((x) => x.id === 'h1'); const was = (viele ? 'alle' : 'einer') + ', während er hochlädt'; soll(was, e.satz + '|' + W.namen() + '|' + await auftraege(), (viele ? 'Alle Scans gelöscht' : 'Scan gelöscht') + '||1'); await W.flush(); soll(was + ': Solange er hochlädt, wartet der Auftrag', String(await auftraege()), '1');
          W.netz = false; W.halt = null; los(); await h.los; W.neustart(); mit('h1', 'Hochkraut', -1); W.online(true); await gsLoadCloudScans(); soll(was + ', nach dem Neustart', W.namen(), ''); await W.flush(); soll(was + ', nach dem Nachholen', W.zeilen.length + '|' + await auftraege(), '0|0');
        }
        // 4 · die Rückfrage nennt die gelernten Arten, wenn es welche gibt
        for (const [arten, muss] of [[[Object.assign({}, art, { scannedAt: new Date(Date.now() - 9e5).toISOString() })], true], [[], false]]) { await W.frisch(); K.lege([K.scan('b', 'Buche', '', 1)], arten, []); gsEigeneArtenLaden('test'); e = await alle(); soll('Rückfrage ' + (muss ? 'mit' : 'ohne') + ' gelernter Art', String(/Auch die Karten der Arten, die die App daraus gelernt hat, gehen\./.test(e.frage)), String(muss)); }
        // 5 · ohne Empfang alle gelöscht. Danach lädt ein Gerät mit der alten App denselben Dateinamen noch einmal hinauf
        await W.frisch(); const geteilt = W.foto(A, 'k1abc_scanEibe.jpg'); W.foto(A, 'f7.jpg'); K.lege([K.scan('g', 'Eibe', '', 60, { photoUrl: geteilt }), K.scan('h', 'Eibe', '', 60, { photoUrl: W.BASIS + A + '/f7.jpg' })], [], []); W.online(false); await alle(); W.zeile(A, 'Eibe', -5, { thumb: geteilt }); W.online(true); W.log.length = 0; await W.flush(); soll('das Foto eines neueren Scans', W.zeilen.length + '|' + Object.keys(W.fotos).map((x) => x.split('/')[1]).join(), '1|k1abc_scanEibe.jpg');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' Prüfungen: Uhr ging vor (auch das Backup) · eine Marke · Zeile erst nach dem Tippen · App zu, während er hochlädt, einzeln und alle · die Rückfrage · das Foto eines neueren' };
    },
  },
  {
    name: 'GL20 · Was die App sagt, stimmt auch in den seltenen Lagen: Foto später nachgeholt, zwei Zeilen für einen Scan, Kopie gleich daneben, volle Liste — und wer einen Scan zurückholt, während sein Auftrag wartet, behält ihn',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = []; let n = 0;
      try {
        const A = W.A, H = 3600, menge = () => W.zeilen.length + '/' + Object.keys(W.fotos).length, auftraege = async () => (await W.lager('pending_sync')).length, soll = (was, ist, muss) => { n++; if (ist !== muss) f.push(was + ': „' + ist + '“ statt „' + muss + '“'); };
        const s = (id, vorSek, mehr) => Object.assign(K.scan(id, 'Eibe', 'Zzzus eibe', 0), { ts: Date.now() - vorSek * 1000 }, mehr), z = (vorSek, mehr) => W.zeile(A, 'Eibe', vorSek, Object.assign({ species_latin: 'Zzzus eibe' }, mehr)), eng = 'Er verschwindet hier. In der Cloud lösche ich ihn nur, wenn ich ihn dort eindeutig wiedererkenne. Das lässt sich nicht rückgängig machen.', NAH = 'In der Cloud liegt noch ein Scan mit demselben Namen aus derselben Zeit. Ob es dieser war, weiss ich nicht, darum bleibt er. Taucht er im Verlauf auf, kannst du ihn dort löschen.';
        // 1 · sein Foto kam erst später hinauf (Name mit der Zeit des Scannens): Seine Zeile zeigt es nicht, also erkennt die App sie daran nicht
        const spaet = () => W.foto(A, W.dateiname('scan-1798544412651-Eibe') + '.jpg');
        await W.frisch(); z(95); K.lege([s('a', 100, { photoUrl: spaet() })], [], []); await gsLoadCloudScans(); let e = await W.loesch((x) => x.id === 'a'); soll('Foto später nachgeholt', e.frage + '|' + e.satz + '|' + menge(), eng + '|Hier gelöscht — ' + NAH + '|1/0');
        await W.frisch(); z(95); K.lege([s('a', 100, { photoUrl: spaet() })], [], []); await gsLoadCloudScans(); W.online(false); e = await W.loesch((x) => x.id === 'a'); soll('… ohne Empfang', e.frage + '|' + e.satz, eng + '|Hier gelöscht — In der Cloud lösche ich ihn, sobald du wieder Empfang hast und ich ihn dort eindeutig wiedererkenne.');
        W.saetze.length = 0; W.online(true); await W.flush(); soll('… und der Auftrag sagt, was er nicht konnte', W.gesagt() + '|' + menge() + '|' + await auftraege(), '„Eibe“ bleibt in der Cloud — ' + NAH + '|1/0|0');
        // … auch wenn diese Version es nachholt: Dann trägt es denselben Namen wie ein gewöhnlich hochgeladenes
        const roh = { photo: 'data:image/jpeg;base64,QUJD', _needsPhotoSync: true };
        await W.frisch(); z(95); K.lege([s('scan_1798544412651_ab12cd', 100, roh)], [], []); if (await gsRetryPhotoUploads() !== 1) return { ok: false, warum: 'Aufbau: Das Foto wird nicht nachgeholt' }; await gsLoadCloudScans(); e = await W.loesch(() => true); soll('Foto von dieser Version nachgeholt', e.frage + '|' + e.satz + '|' + menge(), eng + '|Hier gelöscht — ' + NAH + '|1/0');
        // 2 · beim Hochladen ging die Antwort verloren, und der zweite Versuch schrieb noch eine Zeile
        await W.frisch(); const u2 = W.foto(A, 'f2.jpg'); z(5 * H, { thumb: u2 }); z(4 * H, { thumb: u2 }); K.lege([s('a', 9 * H, { photoUrl: u2 })], [], []); e = await W.loesch((x) => x.id === 'a'); soll('zwei Zeilen für einen Scan', e.satz + '|' + menge(), 'Scan gelöscht|0/0');
        // 3 · die Zeile hat schon ihre eigene Karte: Die App weiss, dass dort einer liegt
        await W.frisch(); const z3 = z(75); K.lege([W.kopie(z3), s('a', 100)], [], []); await gsLoadCloudScans(); if (W.verlauf().length !== 2) return { ok: false, warum: 'Aufbau: Karte und Kopie, ' + W.stand() }; e = await W.loesch((x) => x.id === 'a'); soll('die Kopie steht gleich daneben', e.satz + '|' + W.stand() + '|' + menge(), 'Hier gelöscht — ' + NAH + '|-:1|1/0');
        // 4 · volle Liste: Was die Obergrenze gleich wieder abschneidet, ist nicht „neu“
        await W.frisch(); for (let i = 0; i < 5; i++) W.zeile(A, 'Altkraut' + i, 900 * H + i); K.lege(Array.from({ length: SCAN_HISTORY_LOCAL_CAP }, (_, i) => s('v' + i, 10 + i, { _kennung: 1 })), [], []); soll('volle Liste, zweimal abgeglichen', (await gsLoadCloudScans()) + '|' + (await gsLoadCloudScans()), '0|0'); K.lege([s('v0', 10, { _kennung: 1 })], [], []); soll('… mit Platz', String(await gsLoadCloudScans()), '5');
        // 5 · ohne Empfang gelöscht und von Hand aus einem Backup zurückgeholt, bevor der Auftrag lief: Der gilt nicht mehr — für die, die zurückkamen
        const hand = (liste) => { window._gsRestoreStill = false; _gsRestoreKey('gs_scan_history', JSON.parse(JSON.stringify(liste))); };
        for (const viele of [false, true]) {
          await W.frisch(); const mit = (id, sek) => { const uu = W.foto(A, id + '.jpg'), zz = z(sek, { context: { scan_id: id }, thumb: uu }); return s(id, sek, { photoUrl: uu, _kennung: 1, _zeilen: [zz.id] }); }, a = mit('a', 90), b = mit('b', 80); K.lege([b, a], [], []); W.online(false);
          if (viele) await gsScanHistDeleteAll(); else { await W.loesch((x) => x.id === 'a'); await W.loesch((x) => x.id === 'b'); } await W.wart(5); hand([a]); W.online(true); await W.flush(); soll((viele ? 'alle' : 'zwei') + ' gelöscht, einen zurückgeholt', W.zeilen.map((x) => x.context.scan_id).join() + '|' + Object.keys(W.fotos).length + '|' + await auftraege() + '|' + W.verlauf().map((x) => x.id).join(), (viele ? 'a,b|2' : 'a|1') + '|0|a');
        }
        await W.frisch(); const z5 = z(5 * H, { thumb: W.foto(A, 'f5.jpg') }), k5 = W.kopie(z5); K.lege([k5], [], []); W.online(false); await W.loesch((x) => !x.id); await W.wart(5); hand([k5]); W.online(true); await W.flush(); soll('eine Kopie ohne Nummer zurückgeholt', menge() + '|' + await auftraege(), '1/1|0');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' Prüfungen: Foto nachgeholt, mit und ohne Empfang, von der alten und der neuen Version · zwei Zeilen · Kopie daneben · volle Liste · zurückgeholt: einzeln, alle, eine Kopie' };
    },
  },
  {
    name: 'GL22 · Notiz, „Falsch erkannt“, Galerie und Liste meinen den Scan, der dasteht: Legt ein Abgleich inzwischen einen neueren davor, trifft es nie den Nachbarn — gibt es ihn nicht mehr oder ist der Speicher voll, sagt es die App; auch nach einer Berichtigung oder wenn der Abgleich zwei Karten desselben Scans zusammenlegt, meint eine offene Ansicht weiter ihren Scan',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [], sb = window.sbFetch, korr = [];
      const klick = (wo, passt) => { const k = [...document.querySelectorAll(wo)].find((x) => !passt || passt(x)); if (!k) throw new Error('Aufbau: kein Knopf ' + wo); k.click(); }, kachel = (bild) => (b) => { const i = b.querySelector('img'); return !!i && i.getAttribute('src') === bild; };
      const notizen = () => W.verlauf().map((h) => h.name + '=' + (h.note || '')).join(), offen = () => { const m = document.getElementById('scan-detail-modal'); return m && m.style.display !== 'none' ? m.textContent.replace(/\s+/g, ' ') : ''; };
      const spaeter = async (name, foto) => { const z = W.zeile(W.A, name, 5 - W.n / 100, foto ? { thumb: W.foto(W.A, foto) } : null); await gsLoadCloudScans(); if ((W.verlauf()[0] || {}).name !== name) throw new Error('Aufbau: Der neuere Scan liegt nicht vorn: ' + W.namen()); return z; };
      // ein Scan von vorhin, so wie ihn die App kennt: mit Kennung, als Kopie seiner Zeile mit Nummer, oder als Kopie von früher ohne Nummer
      const alt = async (art) => {
        await W.frisch(); W.saetze.length = 0; korr.length = 0; closeScanDetail(); const z = W.zeile(W.A, 'Eibe', 600, { species_latin: 'Taxus baccata', thumb: W.foto(W.A, 'eibe.jpg'), context: art === 'Kennung' ? { scan_id: 'e1' } : {} });
        K.lege([art === 'Kennung' ? K.scan('e1', 'Eibe', 'Taxus baccata', 10, { photoUrl: z.thumb, _zeilen: [z.id], _kennung: 1 }) : W.kopie(z, art === 'Nummer' ? { _zeilen: [z.id] } : null)], [], []); return z;
      };
      window.sbFetch = async (p, o) => { if (/scan_corrections/.test(p) && o && o.method === 'POST') { korr.push([].concat(JSON.parse(o.body))[0]); return { data: [{ id: 'k1' }], error: null }; } return sb(p, o); };
      try {
        for (const art of ['Kennung', 'Nummer', 'früher']) {
          await alt(art); openScanHistoryDetail(0); await spaeter('Bärlauch'); document.getElementById('sh-note').value = 'am Bach'; klick('#scan-detail-modal [onclick*="gsScanHistorySaveNote("]');
          if (notizen() !== 'Bärlauch=,Eibe=am Bach') f.push(art + ', Notiz: ' + notizen()); if (!W.satz(/^Notiz gespeichert/)) f.push(art + ', Notiz: Es steht „' + W.saetze.join(' / ') + '“ da');
          // „Falsch erkannt“: einer kommt vor dem Antippen dazu, einer, während die Frage offen ist
          await alt(art); openScanHistoryDetail(0); await spaeter('Bärlauch'); let frage = ''; window.gsPromptModal = async (x) => { frage = x.message; await spaeter('Giersch'); return 'Weisstanne'; };
          klick('#scan-detail-modal [onclick*="gsScanHistoryReportWrong("]'); await K.bis(() => W.satz(/Korrektur/), 3000); await K.warte(30);
          if (W.namen() !== 'Giersch|Bärlauch|Weisstanne') f.push(art + ', falsch erkannt: ' + W.namen()); if ((korr[0] || {}).ai_name !== 'Eibe' || !/Eibe$/.test(frage)) f.push(art + ', falsch erkannt: gefragt „' + frage.slice(-20) + '“, gemeldet „' + (korr[0] || {}).ai_name + '“'); if (!/Weisstanne/.test(offen())) f.push(art + ', falsch erkannt: Danach steht ein anderer Scan da');
          // Galerie, als Raster und je Art, und die Liste
          for (const [wo, auf, sel] of [['Galerie', () => gsOpenPhotoGallery(), '#gs-gallery-grid button'], ['Galerie je Art', () => gsGalOpenSpecies('Eibe'), '#gs-gal-species-ov button'], ['Liste', () => openScanHistoryFull('verlauf'), '#scan-history-list [onclick*="gsScanHistoryOpen("]']]) {
            const z = await alt(art); auf(); await spaeter('Bärlauch', 'b.jpg'); klick(sel, wo === 'Liste' ? (x) => /Eibe/.test(x.textContent) : kachel(z.thumb)); await K.warte(30); if (!/Eibe/.test(offen()) || /Bärlauch/.test(offen())) f.push(art + ', ' + wo + ': Es öffnet sich „' + offen().slice(0, 40) + '“');
            // … und gibt es ihn nicht mehr, öffnet sich nichts, und er steht auch dort nicht mehr
            closeScanDetail(); W.saetze.length = 0; localStorage.setItem('gs_scan_history', JSON.stringify(W.verlauf().filter((h) => h.name !== 'Eibe'))); klick(sel, wo === 'Liste' ? (x) => /Eibe/.test(x.textContent) : kachel(z.thumb)); await K.warte(30); if (offen()) f.push(art + ', ' + wo + ', gelöscht: Es öffnet sich „' + offen().slice(0, 40) + '“'); if (!W.satz(/Diesen Scan gibt es nicht mehr/)) f.push(art + ', ' + wo + ', gelöscht: kein Satz');
            const da = document.querySelector(wo === 'Liste' ? '#scan-history-list' : wo === 'Galerie' ? '#gs-gallery-grid' : '#gs-gal-species-ov'); if (da && da.style.display !== 'none' && (wo === 'Liste' ? /Eibe/.test(da.textContent) : [...da.querySelectorAll('img')].some((i) => i.getAttribute('src') === z.thumb))) f.push(art + ', ' + wo + ', gelöscht: Er steht noch da');
            gsGalCloseSpecies(); gsClosePhotoGallery(); closeScanHistoryFull(); closeScanDetail();
          }
        }
        // Berichtigt aus der Galerie heraus: Dahinter steht er danach unter dem neuen Namen, und was noch die alte Kennung trägt (bei einer Kopie von früher steckt der Name darin), meint weiter ihn
        for (const art of ['Kennung', 'früher']) {
          const z = await alt(art); gsOpenPhotoGallery(); gsGalOpenSpecies('Eibe'); const k = [...document.querySelectorAll('#gs-gal-species-ov button')].find(kachel(z.thumb)), vorher = k.getAttribute('onclick'); k.click(); await K.warte(30); window.gsPromptModal = async () => 'Weisstanne'; klick('#scan-detail-modal [onclick*="gsScanHistoryReportWrong("]'); await K.bis(() => W.satz(/Korrektur/), 3000); await K.warte(30); closeScanDetail();
          const ov = document.getElementById('gs-gal-species-ov'), nach = [...document.querySelectorAll('#gs-gallery-grid img')].map((i) => i.alt).join(); if ((ov && ov.style.display !== 'none' && /Eibe/.test(ov.textContent)) || nach !== 'Weisstanne') f.push(art + ', in der Galerie berichtigt: Dahinter steht „' + nach + '“'); new Function(vorher)(); await K.warte(30); if (!/Weisstanne/.test(offen())) f.push(art + ', in der Galerie berichtigt: Die Kachel von vorher öffnet „' + offen().slice(0, 40) + '“');
          gsClosePhotoGallery(); closeScanDetail(); openScanHistoryFull('verlauf'); const z2 = await alt(art); renderScanHistFull(); openScanHistoryDetail(0); klick('#scan-detail-modal [onclick*="gsScanHistoryReportWrong("]'); await K.bis(() => W.satz(/Korrektur/), 3000); await K.warte(30); const l = document.getElementById('scan-history-list').textContent; if (/Eibe/.test(l) || !/Weisstanne/.test(l)) f.push(art + ', aus der Liste berichtigt: In der Liste dahinter steht noch der alte Name'); closeScanDetail(); closeScanHistoryFull();
        }
        // Der Abgleich legt zwei Karten desselben Scans zusammen, während eine von ihnen offen ist: Es bleibt derselbe Scan
        const zwilling = async () => { await W.frisch(); W.saetze.length = 0; korr.length = 0; W.frage = null; closeScanDetail(); const z = W.zeile(W.A, 'Eibe', 600, { species_latin: 'Taxus baccata', thumb: W.foto(W.A, 'eibe.jpg'), context: { scan_id: 'e1' } }); K.lege([W.kopie(z, { context: {} }), K.scan('e1', 'Eibe', 'Taxus baccata', 10.1, { _kennung: 1 })], [], []); return z; };
        const legt = async () => { await gsLoadCloudScans(); if (W.namen() !== 'Eibe' || W.verlauf()[0].id !== 'e1') throw new Error('Aufbau: Die zwei Karten sind nicht zusammengelegt: ' + W.stand()); };
        await zwilling(); openScanHistoryDetail(0); await legt(); document.getElementById('sh-note').value = 'am Bach'; klick('#scan-detail-modal [onclick*="gsScanHistorySaveNote("]'); if (notizen() !== 'Eibe=am Bach') f.push('zusammengelegt, Notiz: ' + notizen() + ' „' + W.saetze.join(' / ') + '“');
        await zwilling(); openScanHistoryDetail(0); await legt(); window.gsPromptModal = async () => 'Weisstanne'; klick('#scan-detail-modal [onclick*="gsScanHistoryReportWrong("]'); await K.bis(() => W.satz(/Korrektur|nicht mehr/), 3000); await K.warte(30); if (W.namen() !== 'Weisstanne' || korr.length !== 1) f.push('zusammengelegt, falsch erkannt: ' + W.namen() + ', ' + korr.length + ' Meldungen');
        let zz = await zwilling(); gsOpenPhotoGallery(); await legt(); klick('#gs-gallery-grid button', kachel(zz.thumb)); await K.warte(30); if (!/Eibe/.test(offen())) f.push('zusammengelegt, Galerie: Es öffnet sich nichts'); closeScanDetail(); gsClosePhotoGallery();
        await zwilling(); openScanHistoryFull('verlauf'); await legt(); klick('#scan-history-list [onclick*="gsScanHistoryOpen("]'); await K.warte(30); if (!/Eibe/.test(offen())) f.push('zusammengelegt, Liste: Es öffnet sich nichts'); closeScanDetail(); closeScanHistoryFull();
        // … aber gelöscht wird er so nicht: Wer die doppelte Karte meinte, verlöre den einzigen Scan. Die Liste zeichnet sich neu, und wer dort noch einmal tippt, wird gefragt
        for (const wo of ['Liste', 'Ansicht']) {
          await zwilling(); openScanHistoryFull('verlauf'); if (document.querySelectorAll('#scan-history-list [onclick*="gsScanHistDelete("]').length !== 2) throw new Error('Aufbau: Es stehen nicht zwei Karten da'); if (wo === 'Ansicht') openScanHistoryDetail(0); await legt(); klick(wo === 'Liste' ? '#scan-history-list [onclick*="gsScanHistDelete("]' : '#scan-detail-modal [onclick*="gsScanHistoryDelete("]'); await K.warte(80);
          if (W.frage || W.namen() !== 'Eibe' || !W.zeilen.length || offen() || !W.satz(/Der Verlauf hat sich eben geändert — Gelöscht ist nichts/)) f.push('zusammengelegt, löschen (' + wo + '): ' + (W.frage ? 'Es wird gefragt, ' : '') + 'im Verlauf „' + W.namen() + '“, ' + W.zeilen.length + ' Zeilen, „' + W.saetze.join(' / ') + '“');
          const jetzt = document.querySelectorAll('#scan-history-list [onclick*="gsScanHistDelete("]'); if (jetzt.length !== 1) f.push('zusammengelegt, löschen (' + wo + '): In der Liste stehen ' + jetzt.length + ' Karten'); jetzt[0].click(); await K.bis(() => !W.verlauf().length, 3000); if (!W.frage || W.verlauf().length || W.zeilen.length) f.push('zusammengelegt, löschen (' + wo + '), zweiter Tipp: im Verlauf „' + W.namen() + '“, ' + W.zeilen.length + ' Zeilen'); closeScanHistoryFull();
        }
        // Eine bestätigte Art steht für ihren Scan, bis er aus der Cloud da ist. Kommt er, während die Liste offen ist, öffnet ihre Zeile ihn. Gelöscht wird er nur, wenn feststeht, dass er es ist: Name und Zeit reichen nicht
        for (const fest of [true, false]) {
          await W.frisch(); W.saetze.length = 0; W.frage = null; const wann = new Date(Date.now() - 6e5); K.lege([], [K.art(12, 'Eibe', 'Taxus baccata', Object.assign({ scannedAt: wann.toISOString() }, fest ? { scan_id: 'c9' } : null))], []); openScanHistoryFull('verlauf'); if (!document.querySelector('#scan-history-list [onclick*="gsScanHistoryOpen(\'c_0"]')) throw new Error('Aufbau: Die bestätigte Art steht nicht in der Liste');
          W.zeile(W.A, 'Eibe', 600, { species_latin: 'Taxus baccata', confidence: 97, context: fest ? { scan_id: 'c9' } : {} }); await gsLoadCloudScans(); if (W.namen() !== 'Eibe') throw new Error('Aufbau: Der Scan ist nicht da: ' + W.namen()); const papier = document.querySelector('#scan-history-list [onclick*="gsScanHistDelete(\'c_0"]').getAttribute('onclick');
          klick('#scan-history-list [onclick*="gsScanHistoryOpen(\'c_0"]'); await K.warte(30); if (!/Eibe/.test(offen())) f.push((fest ? 'bestätigte Art' : 'bestätigte Art von früher') + ', antippen: Es öffnet sich nichts'); closeScanDetail(); new Function('event', papier)({ stopPropagation: () => {} }); await K.bis(() => !W.verlauf().length, fest ? 3000 : 300);
          if (fest ? W.verlauf().length || W.zeilen.length || !W.satz(/Scan gelöscht/) : W.namen() !== 'Eibe' || !W.zeilen.length || W.frage || !W.satz(/Der Verlauf hat sich eben geändert — Gelöscht ist nichts/) || !document.querySelector('#scan-history-list [onclick*="gsScanHistDelete(\'h_0"]')) f.push((fest ? 'bestätigte Art' : 'bestätigte Art von früher') + ', Papierkorb: im Verlauf „' + W.namen() + '“, ' + W.zeilen.length + ' Zeilen, „' + W.saetze.join(' / ') + '“'); closeScanHistoryFull();
        }
        // zwei Scans derselben Art: Der Name allein schützt den neueren nicht
        await alt('Kennung'); openScanHistoryDetail(0); await spaeter('Eibe'); window.gsPromptModal = async () => 'Weisstanne'; klick('#scan-detail-modal [onclick*="gsScanHistoryReportWrong("]'); await K.bis(() => W.satz(/Korrektur/), 3000); await K.warte(30); if (W.namen() !== 'Eibe|Weisstanne') f.push('zwei gleiche: ' + W.namen());
        // gelöscht, während seine Ansicht offen steht: ein Satz, und es wird nichts geschrieben oder gemeldet
        await alt('Kennung'); openScanHistoryDetail(0); await spaeter('Bärlauch'); localStorage.setItem('gs_scan_history', JSON.stringify(W.verlauf().filter((h) => h.name !== 'Eibe'))); document.getElementById('sh-note').value = 'zu spät'; klick('#scan-detail-modal [onclick*="gsScanHistorySaveNote("]');
        if (notizen() !== 'Bärlauch=' || !W.satz(/Notiz nicht gespeichert — Diesen Scan gibt es nicht mehr/) || W.satz(/^Notiz gespeichert/)) f.push('gelöscht, Notiz: ' + notizen() + ' „' + W.saetze.join(' / ') + '“');
        W.saetze.length = 0; let gefragt = 0; window.gsPromptModal = async () => { gefragt++; return 'Weisstanne'; }; klick('#scan-detail-modal [onclick*="gsScanHistoryReportWrong("]'); await K.warte(60); if (gefragt || korr.length || !W.satz(/Diesen Scan gibt es nicht mehr/)) f.push('gelöscht, falsch erkannt: ' + gefragt + ' Fragen, ' + korr.length + ' Meldungen, „' + W.saetze.join(' / ') + '“');
        W.saetze.length = 0; W.frage = null; klick('#scan-detail-modal [onclick*="gsScanHistoryDelete("]'); await K.warte(60); if (W.frage || offen() || !W.satz(/Diesen Scan gibt es nicht mehr/)) f.push('gelöscht, „Aus History löschen“: ' + (W.frage ? 'Es wird gefragt' : offen() ? 'Die Ansicht bleibt stehen' : 'Kein Satz') + ' „' + W.saetze.join(' / ') + '“');
        await alt('Kennung'); openScanHistoryFull('verlauf'); localStorage.setItem('gs_scan_history', '[]'); klick('#scan-history-list [onclick*="gsScanHistDelete("]'); await K.warte(60); if (W.frage || !W.satz(/Diesen Scan gibt es nicht mehr/) || /Eibe/.test(document.getElementById('scan-history-list').textContent)) f.push('gelöscht, Papierkorb: „' + W.saetze.join(' / ') + '“'); closeScanHistoryFull();
        // der Speicher ist voll: nicht „gespeichert“
        await alt('Kennung'); openScanHistoryDetail(0); W.saetze.length = 0; document.getElementById('sh-note').value = 'voll'; const setz = localStorage.setItem; localStorage.setItem = (k, v) => (k === 'gs_scan_history' ? false : setz.call(localStorage, k, v));
        try { klick('#scan-detail-modal [onclick*="gsScanHistorySaveNote("]'); } finally { localStorage.setItem = setz; } if (!W.satz(/Notiz nicht gespeichert — Der Gerätespeicher ist voll/) || W.satz(/^Notiz gespeichert/)) f.push('Speicher voll: „' + W.saetze.join(' / ') + '“'); if (document.getElementById('sh-note').value !== 'voll') f.push('Speicher voll: Der Text ist weg');
        W.saetze.length = 0; korr.length = 0; window.gsPromptModal = async () => 'Weisstanne'; localStorage.setItem = (k, v) => (k === 'gs_scan_history' ? false : setz.call(localStorage, k, v)); try { klick('#scan-detail-modal [onclick*="gsScanHistoryReportWrong("]'); await K.bis(() => W.satz(/Korrektur/), 3000); await K.warte(30); } finally { localStorage.setItem = setz; } if (W.namen() !== 'Eibe' || korr.length !== 1 || !W.satz(/steht weiter der alte Name: Der Gerätespeicher ist voll/)) f.push('Speicher voll, falsch erkannt: ' + W.namen() + ', „' + W.saetze.join(' / ') + '“');
        // was der Abgleich über die Scans der einen Person wusste, bleibt nicht bei der nächsten
        await zwilling(); await legt(); if (!Object.keys(typeof _gsScanGing === 'object' ? _gsScanGing : {}).length) f.push('zusammengelegt: Die Kennung von vorher ist nicht gemerkt'); W.wechsel(W.B); if (typeof _gsScanGing === 'object' && Object.keys(_gsScanGing).length) f.push('abgemeldet: Die Kennungen der vorigen Person sind noch da'); gsStore.set('gs_sb_uid', W.A);
      } catch (e) { f.push(String((e && e.message) || e)); }
      finally { window.sbFetch = sb; try { gsGalCloseSpecies(); gsClosePhotoGallery(); closeScanDetail(); closeScanHistoryFull(); } catch (_) {} await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'mit Kennung, mit Nummer und als Kopie von früher: Notiz, Berichtigung, zwei Galerien und die Liste treffen den Scan, der dastand · berichtigt oder zusammengelegt, während etwas offen ist: derselbe Scan · bestätigte Art, deren Scan eben kam: öffnen ja, löschen nur mit seiner Kennung · gelöscht oder Speicher voll: ein ehrlicher Satz, der Text bleibt' };
    },
  },
  {
    name: 'GL21 · Ein Scan legt EINE Fotodatei ab, auch wenn „Fotos sichern“ schneller ist als die Warteschlange — liegen von früher zwei oben, gehen beide, und sein Art-Vorschlag, den die Person nicht löschen kann, trägt keinen Standort',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [], ort = localStorage.getItem('userLocation');
      try {
        for (const umbenannt of [false, true]) {
          await W.frisch(); W.online(false); await W.scan('w1', 'Waldkraut').los; const h = W.verlauf(); h[0].photo = 'data:image/jpeg;base64,QUJD'; h[0]._needsPhotoSync = true; if (umbenannt) Object.assign(h[0], { ki_name: 'Waldkraut', name: 'Wiesenkraut' }); localStorage.setItem('gs_scan_history', JSON.stringify(h)); W.online(true);
          const n = await gsRetryPhotoUploads(); if (n !== 1 || Object.keys(W.fotos).length !== 1) return { ok: false, warum: 'Aufbau: „Fotos sichern“ lädt ' + n + ' Fotos hoch, oben liegen ' + Object.keys(W.fotos).length }; await W.flush(); if (W.zeilen.length !== 1) return { ok: false, warum: 'Aufbau: Die Warteschlange lädt nicht hoch' };
          if (Object.keys(W.fotos).length !== 1) f.push((umbenannt ? 'umbenannt: ' : '') + Object.keys(W.fotos).length + ' Dateien für einen Scan: ' + Object.keys(W.fotos).map((x) => x.split('/')[1]).join(' und ')); await W.loesch((x) => x.id === 'w1'); if (Object.keys(W.fotos).length || W.zeilen.length) f.push((umbenannt ? 'umbenannt: ' : '') + 'gelöscht, und es bleiben ' + W.zeilen.length + ' Zeilen, ' + Object.keys(W.fotos).length + ' Fotos');
        }
        // … und liegen von früher schon zwei oben (die Zeile zeigt die eine, der Eintrag kennt die andere), gehen beide — auch wenn dazwischen zweimal abgeglichen wurde
        await W.frisch(); const zwei = [W.foto(W.A, 'f1.jpg'), W.foto(W.A, W.dateiname('scan-1798544412651-Eibe') + '.jpg')], zz = W.zeile(W.A, 'Eibe', 60, { thumb: zwei[0] }); K.lege([K.scan('e1', 'Eibe', '', 1, { photoUrl: zwei[1], _zeilen: [zz.id] })], [], []); await gsLoadCloudScans(); await gsLoadCloudScans(); if ((W.verlauf()[0] || {}).photoUrl !== zwei[0]) return { ok: false, warum: 'Aufbau: Der Abgleich nimmt nicht das Foto der Zeile' };
        await W.loesch((x) => x.id === 'e1'); if (Object.keys(W.fotos).length || W.zeilen.length) f.push('zwei Dateien von früher: Es bleiben ' + Object.keys(W.fotos).map((x) => x.split('/')[1]).join(' und '));
        await W.frisch(); localStorage.setItem('userLocation', JSON.stringify({ lat: 46.94809, lng: 7.44744 })); let v = null; const sb = window.sbFetch; window.sbFetch = async (p, o) => { if (/species_proposals/.test(p) && o && o.method === 'POST') v = JSON.parse(o.body); return sb(p, o); };
        try { await W.scan('o1', 'Zzz Ortkraut').los; } finally { window.sbFetch = sb; } if (!v) return { ok: false, warum: 'Aufbau: Es geht kein Art-Vorschlag hinaus' }; if (/46\.9|7\.44|scan_id/.test(JSON.stringify(v))) f.push('der Art-Vorschlag trägt den Standort oder die Kennung des Scans: ' + JSON.stringify(v.data.scanner_context)); if (!v.data.photo_url || v.name !== 'Zzz Ortkraut') f.push('der Art-Vorschlag trägt Foto oder Namen nicht mehr'); if ((W.zeilen[0].context || {}).lat !== 46.94809) f.push('die eigene Zeile hat ihren Standort verloren');
      } finally { if (ort === null) localStorage.removeItem('userLocation'); else localStorage.setItem('userLocation', ort); await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'zuerst „Fotos sichern“, dann die Warteschlange: 1 Datei, auch umbenannt, und nach dem Löschen keine · zwei Dateien von früher: beide weg · Vorschlag mit Namen und Foto, ohne Standort und Kennung' };
    },
  },
];
