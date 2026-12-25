// _scan_weg.js — „Gelöscht heisst gelöscht“ (v33.173). Ein `_` vorn heisst: Helfer. Die Fälle GL… laufen in scan_check.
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
      W.neu(uid); W.B = 'uid-B'; userPrefs.scanHistory = true;
      window.gsScanPersistToCloud = K.echt('async function gsScanPersistToCloud(r) {'); window.sbFetch = W.sb; window._gsFetch = W.holen; window.sbIsLoggedIn = () => !!gsStore.get('gs_sb_uid', null); window.gsConfirmModal = async (x) => { W.frage = x; return true; };
      const satz = (a) => { W.saetze.push(typeof a === 'string' ? a : [a.title, a.body].filter(Boolean).join(' — ')); }; window.showProfileToast = satz; window.gsToast = satz;
      window.gsUploadImage = async (b, bucket, ext, schluessel) => { const wer = _gsPersonJetzt(); if (W.halt) await W.halt('POST', 'foto'); if (!W.netz || _gsPersonJetzt() !== wer) return null; return W.foto(wer, (schluessel ? 'k' + schluessel.replace(/[^a-z0-9]/gi, '').toLowerCase() + '_x' : 'f' + (++W.n)) + '.jpg'); };
      try { delete window.__scanWegMerk; _gsScanWegMerk = { sid: Object.create(null), zeile: Object.create(null) }; } catch (_) {}
      const frist = [GS_SCAN_WEG_MS, GS_SCAN_LOS_MS]; return async () => { [GS_SCAN_WEG_MS, GS_SCAN_LOS_MS] = frist; delete navigator.onLine; W.halt = null; try { await W.leeren(); } catch (_) {} gsStore.set('gs_sb_uid', uid); if (marken === null) localStorage.removeItem('gs_geloescht'); else localStorage.setItem('gs_geloescht', marken); [window.gsToast, window.showProfileToast, window._gsFetch, window._gsFreshToken, window.gsUploadImage, userPrefs.scanHistory] = alt; zurueck(); };
    },
    satz: (re) => W.saetze.some((s) => re.test(s)),
    // Die App stellt nebenher eigene Anfragen und sagt eigene Sätze (Zeitgeber): gezählt wird nur, was zu Scans gehört
    gesagt: () => W.saetze.filter((s) => /elösch|Scan|Cloud/.test(s)).join(), eigene: () => W.log.filter((x) => x.tab === 'user_scans' || x.tab === 'foto'),
    db: () => new Promise((r, j) => { const q = indexedDB.open('gs_offline'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); }),
    lager: async (st) => { const db = await W.db(); return new Promise((r, j) => { const q = db.transaction(st).objectStore(st).getAll(); q.onsuccess = () => { db.close(); r(q.result); }; q.onerror = () => j(q.error); }); },
    leeren: async () => { const db = await W.db(); await new Promise((r) => { const tx = db.transaction(['pending_scans', 'pending_sync'], 'readwrite'); tx.objectStore('pending_scans').clear(); tx.objectStore('pending_sync').clear(); tx.oncomplete = r; }); db.close(); },
    flush: async () => { await window.gsFlushOfflineQueue(true); await W.wart(30); },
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
    name: 'GL2 · Der Abgleich erkennt einen Scan wieder, statt ihn an der gerundeten Minute zu raten: über die Minutengrenze, mit der alten kurzen Zeile, umbenannt, Stunden später hochgeladen — und zwei echte Scans in derselben Minute bleiben zwei',
    lauf: async () => {
      const W = __wolke, K = __ka, zurueck = W.an(), f = [];
      const lage = async (was, verlauf, zeilen, soll) => {
        W.zeilen = []; zeilen(); K.lege(typeof verlauf === 'function' ? verlauf(W.zeilen.map((z) => Date.parse(z.created_at))) : verlauf, [], []); let h;
        for (const mal of ['', ', beim zweiten Abgleich']) { await gsLoadCloudScans(); h = W.verlauf(); const ist = h.map((x) => (x.id || '-') + ':' + (x._zeilen || []).map((z) => +z.slice(-3)).sort().join('+')).sort().join(' '); if (ist !== soll) { f.push(was + mal + ': „' + ist + '“ statt „' + soll + '“'); break; } }
        return h;
      };
      try {
        const s = (id, name, vorSek, mehr) => Object.assign(K.scan(id, name, 'Zzzus x', 0), { ts: Date.now() - vorSek * 1000 }, mehr), A = W.A, n = () => { W.n = 0; };
        const bisMinute = (Date.now() / 1000) % 60 + 60;   // so viele Sekunden zurück liegt eine volle Minute
        n(); await lage('über die Minutengrenze', [s('a', 'Eibe', bisMinute + 8)], () => W.zeile(A, 'Eibe', bisMinute - 4), 'a:1');
        n(); let h = await lage('mit der alten kurzen Zeile', [s('a', 'Eibe', 100, { note: 'am Bach' })], () => { W.zeile(A, 'Eibe', 88); W.kurz(A, 'Eibe', 98); }, 'a:1+2'); if ((h[0] || {}).note !== 'am Bach') f.push('die Notiz geht beim Abgleich verloren');
        n(); h = await lage('schon doppelt: Eintrag und zwei Kopien', (t) => [s('a', 'Eibe', 100), s(undefined, 'Eibe', 0, { ts: t[0], _cloud: true, note: 'an der Kopie' }), s(undefined, 'Eibe', 0, { ts: t[1], _cloud: true })], () => { W.zeile(A, 'Eibe', 88); W.kurz(A, 'Eibe', 98); }, 'a:1+2'); if ((h[0] || {}).note !== 'an der Kopie') f.push('eine Notiz an der Kopie geht verloren');
        n(); await lage('neues Gerät', [], () => { W.zeile(A, 'Eibe', 88); W.kurz(A, 'Eibe', 98); }, '-:1+2');
        n(); await lage('zwei echte in einer Minute, neu', [s('b', 'Eibe', 90), s('a', 'Eibe', 100)], () => { W.zeile(A, 'Eibe', 95, { context: { scan_id: 'a' } }); W.zeile(A, 'Eibe', 86, { context: { scan_id: 'b' } }); }, 'a:1 b:2');
        n(); await lage('zwei echte in einer Minute, von früher', [s('b', 'Eibe', 90), s('a', 'Eibe', 100)], () => { W.zeile(A, 'Eibe', 95); W.zeile(A, 'Eibe', 86); }, 'a:1 b:2');
        n(); await lage('zwei echte von früher, dieses Gerät kennt nur einen', [s('a', 'Eibe', 100)], () => { W.zeile(A, 'Eibe', 95); W.zeile(A, 'Eibe', 86); }, '-:2 a:1');
        n(); await lage('zwei echte, einer noch nicht oben', [s('b', 'Eibe', 90), s('a', 'Eibe', 100)], () => W.zeile(A, 'Eibe', 95, { context: { scan_id: 'a' } }), 'a:1 b:');
        n(); await lage('Stunden später hochgeladen', [s('a', 'Eibe', 9000)], () => W.zeile(A, 'Eibe', 60, { context: { scan_id: 'a' } }), 'a:1');
        const uf = W.foto(A, 'spaet.jpg'); n(); await lage('Stunden später hochgeladen, von früher: nur das Foto verrät es', [s('a', 'Eibe', 9000, { photoUrl: uf })], () => W.zeile(A, 'Eibe', 60, { thumb: uf }), 'a:1');
        n(); await lage('ein Scan von einem anderen Gerät in derselben Minute', [s('a', 'Eibe', 100)], () => W.zeile(A, 'Eibe', 95, { context: { scan_id: 'dort' } }), '-:1 a:');
        n(); await lage('ein Scan von heute, der nie oben ankam, neben einer Zeile ohne Kennung', [s('a', 'Eibe', 100, { _kennung: 1 })], () => W.zeile(A, 'Eibe', 95), '-:1 a:');
        n(); h = await lage('umbenannt', [s('a', 'Weisstanne', 100, { ki_name: 'Eibe', geaendert: true })], () => W.zeile(A, 'Eibe', 92), 'a:1'); if ((h[0] || {}).name !== 'Weisstanne') f.push('umbenannt: Der Eintrag heisst wieder „' + (h[0] || {}).name + '“');
        n(); await lage('eine andere Person', [s('a', 'Eibe', 100)], () => W.zeile(W.B, 'Eibe', 95), 'a:');
        // die Kartei zählt zwei Aufnahmen, die je eine eigene Zeile haben, als zwei
        n(); await lage('Kartei', [s('b', 'Eibe', 90), s('a', 'Eibe', 100)], () => { W.zeile(A, 'Eibe', 95, { context: { scan_id: 'a' } }); W.zeile(A, 'Eibe', 86, { context: { scan_id: 'b' } }); }, 'a:1 b:2');
        const karte = (K.auf().find((k) => k.name === 'Eibe') || {}).text || ''; if (!/\b2\b/.test(karte)) f.push('die Kartei zählt zwei Scans nicht als zwei: „' + karte + '“'); closeScanHistoryFull();
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '15 Lagen, je zweimal abgeglichen: ein Scan, ein Eintrag — zwei Scans, zwei Einträge' };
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
        W.zeilen = []; const v = W.zeile(A, 'Föhre', 88), k = W.kurz(A, 'Föhre', 98), nb = W.zeile(A, 'Föhre', 60, { context: { scan_id: 'nachbar' } }); K.lege([s('alt', 'Föhre', 100, { photoUrl: ub })], [], []); W.log.length = 0; await gsScanHistDelete('h_0', 'ialt');
        if (W.zeilen.map((z) => z.id).join() !== nb.id) f.push('alter Scan: Es bleiben ' + W.zeilen.length + ' Zeilen (' + [v, k, nb].map((z) => W.zeilen.indexOf(z) >= 0) + ')'); if (W.rufe('DELETE', 'foto').length) f.push('es will ein Foto aus einem fremden Ordner löschen: ' + W.rufe('DELETE', 'foto')[0].pfade);
        // Der Nachbar von früher, und dieses Gerät kennt seine Zeile noch nicht: Der gelöschte Scan war nie oben, also geht keine. Und eine Kopie von früher geht, ohne dem echten Eintrag Zeile oder Foto zu nehmen
        window.gsConfirmModal = async (x) => { W.frage = x; return true; }; W.zeilen = []; W.zeile(A, 'Föhre', 55); K.lege([s('zwei', 'Föhre', 60), s('nie', 'Föhre', 100)], [], []); await gsScanHistDelete('h_1', 'inie'); if (W.zeilen.length !== 1 || W.namen() !== 'Föhre') f.push('der Nachbar verliert seine Zeile (' + W.zeilen.length + ' Zeilen, Verlauf „' + W.namen() + '“)');
        W.zeilen = []; const uk = W.foto(A, '7_k.jpg'), kz = W.zeile(A, 'Föhre', 55, { thumb: uk }); K.lege([s(undefined, 'Föhre', 0, { ts: Date.parse(kz.created_at), _cloud: true, photoUrl: uk }), s('echt', 'Föhre', 60)], [], []); await gsScanHistDelete('h_0', _gsScanKennung(W.verlauf()[0])); if (W.zeilen.length !== 1 || !W.fotos[A + '/7_k.jpg'] || W.verlauf().map((x) => x.id).join() !== 'echt') f.push('eine Kopie gelöscht: ' + W.zeilen.length + ' Zeilen, Foto ' + !!W.fotos[A + '/7_k.jpg'] + ', im Verlauf ' + W.verlauf().map((x) => x.id));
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
        W.zeilen = []; const uf = W.foto(A, '8_f.jpg'); W.zeile(A, 'Eibe', 5, { thumb: uf }); K.lege([], [], []); W.nein = { POST: 500 }; await W.scan('nur', 'Eibe', { _photoB64: '' }).los; W.nein = {}; await gsScanHistDelete('h_0', 'inur'); if (W.zeilen.length !== 1 || !W.fotos[A + '/8_f.jpg'] || W.namen()) f.push('nie hochgeladen, gelöscht: Die fremde Zeile ' + (W.zeilen.length ? 'bleibt' : 'geht mit') + ', Foto ' + !!W.fotos[A + '/8_f.jpg'] + ', Verlauf „' + W.namen() + '“');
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
        // „war schon weg“: 0 Zeilen, 404 beim Foto
        W.nein = {}; lege(); W.zeilen = []; delete W.fotos[A + '/1_a.jpg']; await gsScanHistDelete('h_0', 'ia'); if (W.namen() || W.gesagt() !== 'Scan gelöscht') f.push('schon weg: Verlauf „' + W.namen() + '“, gesagt „' + W.saetze.join(' / ') + '“');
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
        W.neu(A); const az = W.zeile(A, 'Buche', 55); K.lege([K.scan('buche', 'Buche', '', 1)], [], []); W.online(false); await gsScanHistDelete('h_0', 'ibuche'); W.online(true); if (W.marken()[az.id]) return { ok: false, warum: 'Aufbau: Die Zeile ist schon markiert' }; await W.flush(); if (W.zeilen.length || !W.marken()[az.id] || !W.marken().buche) f.push('alter Scan ohne Empfang: ' + W.zeilen.length + ' Zeilen, Marken ' + Object.keys(W.marken()));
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
        // 2 · zwei Scans derselben Art ohne Empfang: jeder sein Foto (bis v33.172 dieselbe Datei)
        W.neu(A); K.lege([], [], []); W.online(false); await W.scan('p1', 'Moorkraut').los; await W.scan('p2', 'Moorkraut').los; W.online(true); await W.flush(); await K.warte(60); const t = W.zeilen.map((z) => z.thumb); if (t.length !== 2 || !t[0] || t[0] === t[1] || Object.keys(W.fotos).length !== 2) f.push('zwei Scans, Fotos: ' + t.map((x) => String(x).split('/').pop()));
        await gsScanHistDelete('h_1', 'ip1'); if (Object.keys(W.fotos).length !== 1 || !W.verlauf()[0] || W.BASIS + Object.keys(W.fotos)[0] !== W.verlauf()[0].photoUrl) f.push('das Löschen des einen nimmt dem anderen das Foto');
        // … und die alten, die sich eine Datei teilen: Das Foto bleibt, solange ein anderer Scan es zeigt, hier oder nur in der Cloud
        for (const hier of [true, false]) {
          W.neu(A); const uk = W.foto(A, 'k9f3a_scanMoorkraut.jpg'), e = (id, min) => Object.assign(K.scan(id, 'Moorkraut', '', min), { photoUrl: uk }); W.zeile(A, 'Moorkraut', 60, { thumb: uk }); W.zeile(A, 'Moorkraut', 3000, { thumb: uk }); K.lege(hier ? [e('m2', 1), e('m1', 50)] : [e('m1', 50)], [], []); await gsScanHistDelete(hier ? 'h_1' : 'h_0', 'im1');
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
        // 5 · ein Nachtrag nach dem Löschen (Vorschaubild, nachgeholtes Foto) bringt nichts zurück
        gsAddScanHistory({ id: 'laengst-weg', thumb: 'data:image/gif;base64,R0lGOD' }); if (W.verlauf().length) f.push('ein Vorschaubild legt einen Eintrag ohne Namen an');
        W.neu(A); K.lege([K.scan('nf', 'Nachkraut', '', 5, { photo: K.bild(), _needsPhotoSync: true })], [], []); let hoch = null; W.halt = (m, tab) => m === 'POST' && tab === 'foto' ? new Promise((r) => { hoch = r; }) : null; const nach = gsRetryPhotoUploads(); await K.bis(() => hoch, 2000); if (!hoch) return { ok: false, warum: 'das Nachholen hängt nicht — der Fall misst nichts' }; await gsScanHistDelete('h_0', 'inf'); W.halt = null; hoch(); await nach; await K.warte(80); if (Object.keys(W.fotos).length || W.namen()) f.push('gelöscht während des Nachholens: ' + Object.keys(W.fotos).length + ' Fotos bleiben');
      } finally { await zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'wartender Scan: nie oben · zwei gleiche ohne Empfang: zwei Fotos · geteilte Datei von früher und das Foto einer Pflanze bleiben · mitten im Hochladen gelöscht, viermal: 0 Zeilen, 0 Fotos · Nachträge: nichts' };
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
];
