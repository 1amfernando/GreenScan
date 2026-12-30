// Zufallsläufe der Kartei: gleiche Funde auf zwei Ständen, jede Karte wirklich angetippt. Massstab ist der TEXT, keine Funktion der App.
const SAAT = __SAAT__, ANZ = __ANZ__, ALT = __ALT__;
const WORT = [[/Tödlich/i, 5], [/Stark giftig/i, 4], [/Mässig giftig/i, 2], [/Leicht giftig/i, 1], [/Giftig/i, 3], [/Noch nicht geprüft|Einstufung offen/i, 0.4]];
const stufe = (t) => { if (/Ungiftig/i.test(t)) return 0; for (const [re, n] of WORT) if (re.test(t)) return n; return 0; };
const UID = localStorage.getItem('gs_sb_uid'), warte = (ms) => new Promise((r) => setTimeout(r, ms)), rein = (x) => String(x || '').replace(/\s+/g, ' ').trim(), klein = (x) => rein(x).toLowerCase();
let z = (SAAT * 7919 + 17) >>> 0; const rnd = () => { z = (Math.imul(z, 1664525) + 1013904223) >>> 0; return z / 4294967296; }, w = (l) => l[Math.floor(rnd() * l.length)];
const L = DB.filter((s) => s && !s._eigen && s.name && s.lat), gep = L.filter((s) => !s._unverified), gift = L.filter((s) => Number(s.tox) >= 1 || s.toxic), harm = gep.filter((s) => !(Number(s.tox) >= 1) && !s.toxic), unge = L.filter((s) => s._unverified), gatt = L.filter((s) => /\b(sp|spp|hybrid\w*)\b\.?/i.test(s.lat));
const altN = []; Object.keys(ALT).forEach((a) => ALT[a].forEach((b) => altN.push([a, b]))); const nachLat = Object.create(null); L.forEach((s) => { const k = klein(s.lat).split(/\s+/).slice(0, 2).join(' '); (nachLat[k] = nachLat[k] || []).push(s); });
const gross = (x) => x.charAt(0).toUpperCase() + x.slice(1), fremd = (g) => (g || w(['Zzzus', 'Yyyus'])) + ' ' + w(['fremdensis', 'quarzensis', 'mirabundus']), unbekannt = () => w(['Quarzblume', 'Glimmerkraut', 'Schieferling']);
const kiW = () => w([{}, {}, {}, { tox: 0 }, { tox: 0 }, { tox: 1 }, { tox: 2 }, { tox: 3 }, { tox: 4, toxic: true }, { tox: 5, toxic: true }, { toxic: true }, { tox: 0, toxic: true }]);
function fund(thema) {
  const e = rnd() < 0.7 ? thema.sp : w(rnd() < 0.5 ? gift : harm), [a, b] = rnd() < 0.7 && thema.alt ? thema.alt : w(altN), teile = e.lat.split(/\s+/), g = teile[0], art = teile[1] || 'sp.';
  const er = nachLat[a] || [], eigenName = er.length ? w(er).name : unbekannt();
  switch (Math.floor(rnd() * 16)) {
    case 0: return [e.name, e.lat];
    case 1: return [eigenName, gross(b)];
    case 2: return [w(gift).name, gross(b)];
    case 3: return [e.name, thema.fremd];
    case 4: return [w(gift).name, thema.fremd];
    case 5: return [e.name, w([g, g + ' sp.', g + ' spec.', 'Rosaceae', 'Asteraceae'])];
    case 6: return [e.name, g + ' ' + w(['cf.', 'aff.']) + ' ' + art];
    case 7: return [w(gift).name, g + ' ' + w(['cf.', 'aff.']) + ' ' + art];
    case 8: return [rnd() < 0.5 ? e.name : unbekannt(), e.lat + w([' var. amara', ' subsp. zzzana', ' convar. giromontiina', ' var. alba'])];
    case 9: return [e.name, ''];
    case 10: return [unbekannt(), gross(b)];
    case 11: return [unbekannt(), thema.fremd];
    case 12: return [thema.gatt.name, thema.gatt.lat.split(/\s+/)[0] + ' ' + thema.epi];
    case 13: return [w([unbekannt(), e.name]), thema.gatt.lat.split(/\s+/)[0] + ' ' + thema.epi];
    case 14: return [e.name, fremd(g)];
    default: return [w(unge).name, w([thema.fremd, gross(b), e.lat])];
  }
}
const aus = [], T0 = performance.now(), lies = (el) => { const m = [...el.querySelectorAll('.gs-kk-marke:not(.gs-kk-neu)')].map((x) => rein(x.textContent)).join(' '), n = el.querySelector('.gs-kk-name'), l = el.querySelector('.gs-kk-lat'); return { name: rein(n && n.textContent), lat: rein(l && l.textContent), marke: m, s: stufe(m), neu: !!el.querySelector('.gs-kk-neu') }; };
window.gsConfirmModal = () => Promise.resolve(false); const sf = window.sbFetch; window.sbFetch = () => Promise.resolve({ data: [], error: null });
const plat = document.createElement('div'), TOD = /tödlich|lebensgef/i, todWo = (wurzel) => { const x = [], tw = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT); while (tw.nextNode()) { const v = tw.currentNode.nodeValue.replace(/nicht tödlich/gi, ''); if (!TOD.test(v)) continue; const p = tw.currentNode.parentElement; if (p.closest('.ak-aehnlich, .ak-reihe, [onclick*="openDetail"], .ak-stufe-w')) continue; let q = p, k = ''; while (q && q !== wurzel && !k) { k = q.className || ''; q = q.parentElement; } x.push('<' + k + '> ' + rein(v).slice(0, 160)); } return x.join(' ¦ '); };
for (let i = 0; i < ANZ; i++) {
  const thema = { sp: w(rnd() < 0.6 ? gift : L), alt: w(altN), gatt: w(gatt), fremd: fremd(), epi: w(['zzzensis', 'orientalis', 'vulgaris', 'cyclamineus']) }, n = __EIN__ ? 1 : 1 + Math.floor(rnd() * 4), funde = [];
  if (rnd() < 0.4) thema.fremd = fremd(thema.sp.lat.split(/\s+/)[0]);
  for (let k = 0; k < n; k++) { const [name, lat] = fund(thema), ki = kiW(), wo = w(['v', 'v', 'v', 'b', 'k', 'vb', 'vbk']); funde.push({ name, lat, ki, wo }); }
  const v = [], b = [], kd = []; funde.forEach((f, k) => { const mehr = Object.assign({ tox: null, toxic: false }, f.ki), warn = f.ki.tox >= 3 || f.ki.toxic ? 'Giftig: Quarzin' : '';
    if (f.wo.indexOf('v') >= 0) v.push(Object.assign({ id: 's' + i + '_' + k, ts: Date.now() - (k + 1) * 3600000, name: f.name, latin: f.lat, conf: 97, category: 'wildpflanze', emoji: '🌿', edible: false, thumb: '', context: {} }, mehr));
    const e = Object.assign({ name: f.name, lat: f.lat, uid: UID, cat: 'wildpflanze', warning: warn, scannedAt: new Date(Date.now() - 9e8 - k * 1e6).toISOString(), sourceScan: { confidence: 97, original_name: f.name } }, mehr);
    if (f.wo.indexOf('b') >= 0) b.push(Object.assign({ id: 'SCAN_' + i + '_' + k }, e)); if (f.wo.indexOf('k') >= 0) kd.push(Object.assign({ id: 'USR_' + i + '_' + k }, e)); });
  localStorage.setItem('gs_scan_history', JSON.stringify(v)); localStorage.setItem('gs_confirmed_species', JSON.stringify(b)); localStorage.setItem('gs_user_species_db', JSON.stringify(kd));
  let fehler = '', karten = [];
  try { gsEigeneArtenLaden('neu'); karten = _gsKarteiLesen().karten.map((g) => { plat.innerHTML = _gsKarteiKarte(g); const el = plat.firstElementChild, r = lies(el); r.such = g.such; r.oc = el.getAttribute('onclick') || ''; return r; }); } catch (e) { fehler = 'Karten: ' + e.message; }
  for (const r of karten) {
    const mc = document.getElementById('modal-content'); mc.textContent = ''; const d0 = document.getElementById('scan-detail-modal'); if (d0) d0.remove();
    try { new Function(r.oc)(); } catch (e) { fehler = fehler || 'Antippen ' + r.name + ': ' + e.message; }
    const d = document.getElementById('scan-detail-modal'); let o = '', s = 0, text = '';
    if (d) { r.todwo = todWo(d); o = 'SCAN'; text = rein(d.textContent); const m = d.querySelector('.gs-kk-marke'); s = m ? stufe(m.textContent) : 0; d.querySelectorAll('.ak-kt').forEach((x) => { s = Math.max(s, stufe(x.textContent)); }); try { closeScanDetail(); } catch (_) {} const dd = document.getElementById('scan-detail-modal'); if (dd) dd.remove(); }
    else if (mc.textContent) { const t = mc.querySelector('.ak-stufe-w'); o = (mc.querySelector('.ak-belege, [data-eigen]') ? 'E ' : '') + rein((mc.querySelector('h2') || {}).textContent); text = rein(mc.textContent); r.todwo = todWo(mc); s = t ? stufe(t.textContent) : 0; r.sw = t ? rein(t.textContent) : ''; mc.querySelectorAll('.ak-kt').forEach((x) => { s = Math.max(s, stufe(x.textContent)); }); try { closeModal('detail-modal'); } catch (_) {} }
    else o = 'NICHTS';
    r.ziel = o; r.ss = s; r.tod = !!r.todwo; r.g145 = /145/.test(text); r.offen = /nicht geprüft|Einstufung offen/i.test(text); r.unw = /Ungiftig/.test(r.sw || '') || (o === 'SCAN' && /In Datenbank öffnen/.test(text)); r.txt = text.slice(0, 260); r.wo = r.todwo || '';
  }
  aus.push({ i, funde: funde.map((f) => [f.name, f.lat, f.ki.tox == null ? null : f.ki.tox, !!f.ki.toxic, f.wo]), karten, fehler });
  if (i % 40 === 39) await warte(0);
}
window.sbFetch = sf; return JSON.stringify({ ms: Math.round(performance.now() - T0), aus });
