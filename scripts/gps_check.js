#!/usr/bin/env node
/**
 * gps_check.js — stimmt eine aufgezeichnete Tour, Meter fuer Meter?
 *
 * Gespielt wird die ECHTE Aufzeichnung: gsTrackToggle(), gestelltes
 * watchPosition, vorgespulte Uhr, gsTrackStop() — gemessen wird die
 * GESPEICHERTE Tour. Anlass (30.12.2026): im Auto 0 m, eine gerade Linie,
 * leere 3D-Ansicht. Ursache: alles ueber 70 km/h galt als „Sprung“.
 */
const path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');
const root = path.resolve(__dirname, '..');

// Laeuft in der Seite. Erzeugt Fahrten mit bekannter Sollstrecke und spielt sie ab.
const HELFER = () => {
  const T0 = 1.79e12, LAT = 47, LON = 8, M = 111195, K = M * Math.cos(LAT * Math.PI / 180);
  let uhr = 0, cb = null;
  const echtNow = Date.now.bind(Date);
  Date.now = () => (uhr ? uhr : echtNow());
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
    watchPosition: ok => { cb = ok; return 1; }, clearWatch: () => { cb = null; }, getCurrentPosition: () => {} } });
  window.showProfileToast = () => {}; window.__detail = window.gsTrackOpenDetail; window.gsTrackOpenDetail = () => {};   // sonst oeffnet der Stopp die Ansicht 800 ms spaeter ueber den Fall
  const G = window.__gps = {};
  // abschnitte: {s: Sekunden, v: m/s, kurve: rad/s, weg: true = kein Signal, dt: Takt}
  G.fahrt = (abschnitte, o) => {
    o = Object.assign({ sig: 3, acc: 5, alt: 460, takt: 1, spitze: 0 }, o);
    let z = 7; const rnd = () => (z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const g = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
    let x = 0, y = 0, ri = 0, t = 0, ex = g() * o.sig, ey = g() * o.sig, soll = 0, luecke = 0, war = false, nr = 0;
    const p = [], wahr = [[0, 0]];
    abschnitte.forEach(a => {
      for (let k = 0; k < Math.round(a.s / o.takt); k++) {
        ri += (a.kurve || 0) * o.takt;
        const d = (a.v || 0) * o.takt; x += Math.cos(ri) * d; y += Math.sin(ri) * d; t += o.takt;
        wahr.push([x, y]);
        const r = Math.exp(-o.takt / 25); ex = ex * r + g() * o.sig * Math.sqrt(1 - r * r); ey = ey * r + g() * o.sig * Math.sqrt(1 - r * r);
        if (a.weg) { luecke += d; war = true; continue; }
        soll += d; if (war) { war = false; luecke += d; soll -= d; }
        let X = x + ex, Y = y + ey; nr++;
        if (o.spitze && nr % o.spitze === 0) { X += 400; Y -= 300; }
        p.push({ lat: LAT + Y / M, lon: LON + X / K, t: T0 + t * 1000, acc: o.acc, alt: o.alt });
      }
    });
    return { p, soll, luecke, wahr, sek: t };
  };
  // Abstand Punkt → Linienzug (Meter)
  const zug = (pt, linie) => { let best = 1e9; for (let i = 1; i < linie.length; i++) { const a = linie[i - 1], b = linie[i];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, u = l ? Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / l)) : 0;
    best = Math.min(best, Math.hypot(pt[0] - a[0] - u * dx, pt[1] - a[1] - u * dy)); } return best; };
  const xy = ll => [(ll[1] - LON) * K, (ll[0] - LAT) * M];
  G.spiele = async (f, o) => {
    localStorage.removeItem('gs_gpx_tracks'); localStorage.removeItem('gs_track_live');
    if (!window.__karte) { const box = document.createElement('div'); box.style.cssText = 'width:320px;height:320px;position:fixed;left:-999px'; document.body.appendChild(box); window.__karte = gsMap = L.map(box).setView([47, 8], 14); }
    uhr = T0; gsTrackToggle();
    for (const q of f.p) { uhr = q.t; if (cb) cb({ timestamp: q.t, coords: { latitude: q.lat, longitude: q.lon, altitude: q.alt, accuracy: q.acc } }); }
    if (o && o.live) o.live();
    uhr += 500; gsTrackStop(); uhr = 0;
    const liste = JSON.parse(localStorage.getItem('gs_gpx_tracks') || '[]'), tr = liste[liste.length - 1];
    if (!tr) return { fehlt: true };
    const s = gsTrackComputeStats(tr), stuecke = _gsTrackStuecke(s.weg).map(st => st.map(xy));
    // Wie weit liegt die gezeichnete Linie neben der Wahrheit, und wie viel der Wahrheit fehlt ihr?
    let daneben = 0; stuecke.forEach(st => st.forEach(pt => { daneben = Math.max(daneben, zug(pt, f.wahr)); }));
    let fehlt = 0; const gemessen = f.p.map(q => xy([q.lat, q.lon]));
    f.wahr.slice(1).forEach(w => { if (!gemessen.some(m => Math.hypot(m[0] - w[0], m[1] - w[1]) < 40)) return; const d = Math.min.apply(null, stuecke.map(st => st.length > 1 ? zug(w, st) : 1e9)); fehlt = Math.max(fehlt, d); });
    return { d: s.distM, soll: f.soll, lueckeM: s.lueckeM, luecke: f.luecke, stuecke: stuecke.length, daneben, ausgelassen: fehlt, maxKmh: s.maxKmh, avg: s.avgKmh, moving: s.movingMin, pause: s.pauseMin, sek: f.sek, n: tr.points.length };
  };
};

const FAELLE = [];
const fall = (name, lauf) => FAELLE.push({ name, lauf });
const kurven = v => [{ s: 40, v }, { s: 20, v, kurve: 0.07 }, { s: 30, v }, { s: 20, v, kurve: -0.09 }, { s: 40, v }, { s: 12, v, kurve: 0.13 }, { s: 30, v }, { s: 24, v, kurve: -0.05 }, { s: 60, v }];
const prozent = (r, tol) => Math.abs(r.d - r.soll) / r.soll * 100 <= tol;
const txt = r => Math.round(r.d) + ' m statt ' + Math.round(r.soll) + ' m · daneben ' + Math.round(r.daneben) + ' m · ausgelassen ' + Math.round(r.ausgelassen) + ' m · ' + r.stuecke + ' Stueck(e) · max ' + r.maxKmh + ' km/h';

async function fahrt(p, teile, o) { return p.evaluate(async ([t, o]) => __gps.spiele(__gps.fahrt(t, o)), [teile, o || {}]); }

[['30 km/h', 30, 1], ['80 km/h', 80, 1], ['120 km/h', 120, 1], ['100 km/h, ein Punkt alle 2 s', 100, 2]].forEach(([n, kmh, takt]) =>
  fall('Auto ' + n + ' mit Kurven: Strecke ±2 %, Linie folgt den Kurven (≤ 15 m), ein Stueck, Tempo stimmt', async p => {
    const r = await fahrt(p, kurven(kmh / 3.6), { takt });
    const ok = !r.fehlt && prozent(r, 2) && r.daneben <= 15 && r.ausgelassen <= 15 && r.stuecke === 1 && Math.abs(r.maxKmh - kmh) <= kmh * 0.08 && Math.abs(r.avg - kmh) <= kmh * 0.08;
    return { ok, info: r.fehlt ? 'nichts gespeichert' : txt(r) };
  }));

fall('Fussweg mit Kurven (5 km/h): ±3 %, Linie ≤ 15 m daneben', async p => {
  const r = await fahrt(p, [{ s: 600, v: 1.4 }, { s: 60, v: 1.4, kurve: 0.026 }, { s: 600, v: 1.4 }, { s: 60, v: 1.4, kurve: -0.05 }, { s: 600, v: 1.4 }]);
  return { ok: !r.fehlt && prozent(r, 3) && r.daneben <= 15 && r.ausgelassen <= 15 && r.stuecke === 1, info: txt(r) };
});
fall('Stillstand mit Rauschen (20 min): 0 m', async p => { const r = await fahrt(p, [{ s: 1200, v: 0 }], { sig: 5, acc: 8 }); return { ok: !r.fehlt && r.d < 15, info: Math.round(r.d) + ' m' }; });
fall('Schlechte Genauigkeit (±150 m): zaehlt nicht, nichts wird behauptet', async p => {
  const r = await fahrt(p, [{ s: 300, v: 20 }], { acc: 150 });
  return { ok: !r.fehlt && r.d === 0 && r.stuecke <= 1, info: Math.round(r.d) + ' m · ' + r.stuecke + ' Stueck(e)' };
});
fall('Einzelne Ausreisser (500 m daneben, jeder 30. Punkt) im Gehen und bei 80 km/h: weg', async p => {
  const a = await fahrt(p, [{ s: 900, v: 1.4 }], { spitze: 30 }), b = await fahrt(p, kurven(80 / 3.6), { spitze: 30 });
  return { ok: prozent(a, 3) && prozent(b, 2) && a.daneben <= 20 && b.daneben <= 20 && a.stuecke === 1 && b.stuecke === 1, info: 'Gehen: ' + txt(a) + ' | 80: ' + txt(b) };
});
fall('Tunnel (45 s ohne Signal bei 100 km/h): nicht verbunden, nicht mitgezaehlt, als Luecke genannt; die Zeit ist keine Stehzeit', async p => {
  const v = 100 / 3.6, r = await fahrt(p, [{ s: 120, v }, { s: 45, v, weg: true }, { s: 120, v }]);
  return { ok: !r.fehlt && prozent(r, 2) && r.stuecke === 2 && Math.abs(r.lueckeM - r.luecke) <= 60 && r.pause < 0.2, info: txt(r) + ' · Luecke ' + Math.round(r.lueckeM) + ' statt ' + Math.round(r.luecke) + ' m · Stehzeit ' + r.pause.toFixed(1) + ' min' };
});
fall('Loch von 13 s bei 80 km/h: auch in der gespeicherten, ausgeduennten Tour getrennt', async p => {
  const v = 80 / 3.6, r = await fahrt(p, [{ s: 120, v }, { s: 13, v, weg: true }, { s: 120, v }]);
  return { ok: r.stuecke === 2 && prozent(r, 2) && Math.abs(r.lueckeM - r.luecke) <= 60, info: txt(r) + ' · Luecke ' + Math.round(r.lueckeM) + ' statt ' + Math.round(r.luecke) + ' m' };
});
fall('Kurzer Aussetzer (6 s im Gehen) trennt nichts', async p => {
  const r = await fahrt(p, [{ s: 300, v: 1.4 }, { s: 6, v: 1.4, weg: true }, { s: 300, v: 1.4 }]);
  return { ok: r.stuecke === 1 && r.lueckeM === 0, info: r.stuecke + ' Stueck(e), Luecke ' + Math.round(r.lueckeM) + ' m' };
});
fall('Lange Autofahrt (100 min, 90 km/h): gespeichert bleibt es genau, hoechstens 2500 Punkte', async p => {
  const t = []; for (let i = 0; i < 20; i++) t.push({ s: 240, v: 25 }, { s: 60, v: 25, kurve: i % 2 ? 0.03 : -0.03 });
  const r = await fahrt(p, t);
  return { ok: prozent(r, 2) && r.stuecke === 1 && r.daneben <= 20 && r.ausgelassen <= 30 && r.n <= 2500, info: txt(r) + ' · ' + r.n + ' Punkte' };
});

fall('Live-Feld im Auto (120 km/h): Strecke und Tempo laufen mit, der Kopf der Spur folgt', async p => {
  const r = await p.evaluate(async () => {
    let l = null; const f = __gps.fahrt([{ s: 90, v: 120 / 3.6 }], {});
    await __gps.spiele(f, { live: () => { _gsTrack.lastUpd = 0; gsTrackUpdateStats(); const k = _gsTrack.head.getLatLng(), z = f.p[f.p.length - 1];
      l = { s: document.getElementById('gs-live-strecke').textContent, t: document.getElementById('gs-live-tempo').textContent, kopf: _gsHaversine([k.lat, k.lng], [z.lat, z.lon]) }; } });
    return l;
  });
  return { ok: /^(2\.9|3\.0)\d km$/.test(r.s) && /^1[12]\d\.\d km\/h$/.test(r.t) && r.kopf < 5, info: r.s + ' · ' + r.t + ' · Kopf ' + Math.round(r.kopf) + ' m' };
});

async function detail(p, opt) {
  return p.evaluate(async o => {
    const f = __gps.fahrt(o.teile, o.opt || {}); await __gps.spiele(f);
    const n = JSON.parse(localStorage.getItem('gs_gpx_tracks')).length - 1;
    window.__detail(n);
    const m = document.getElementById('modal-track-detail'), text = m.innerText, profil = !!m.querySelector('#gs-tour-profil');
    let drei = null;
    if (o.drei) {
      await _gsLoadThree(); gsTrack3DUmschalten(n); await new Promise(r => setTimeout(r, 1200));
      const c = document.querySelector('#track-3d-canvas canvas'); let hell = 0;
      if (c) { const st = window._gsTrack3DState; st.renderer.render(st.scene, st.camera); const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const x = k.getContext('2d'); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, k.width, k.height).data;
        for (let i = 0; i < d.length; i += 4) if (d[i] > 90 && d[i + 1] > 140 && d[i + 2] < 160) hell++; }
      const cv = document.getElementById('track-3d-canvas'); drei = { canvas: !!c, spur: hell, text: cv.innerText };
    }
    let gpx = null;
    if (o.gpx) { let blob = null; const alt = window.gsDateiSpeichern; window.gsDateiSpeichern = b => { blob = b; return Promise.resolve({ state: 'geladen' }); }; await gsTrackExportGPX(n); window.gsDateiSpeichern = alt; gpx = await blob.text(); }
    gsTrackCloseDetail();
    return { text, profil, drei, gpx };
  }, opt);
}

fall('Tour ohne Strecke mit Hoehen: behauptet nicht „keine Hoehen“, 3D sagt warum es nichts zeigt', async p => {
  const r = await detail(p, { teile: [{ s: 120, v: 0 }], drei: true });
  return { ok: !/keine Höhen/.test(r.text) && /zu wenig Strecke/i.test(r.text) && !!r.drei.text && /zu wenig Strecke/i.test(r.drei.text), info: 'Ansicht: ' + (r.text.match(/Höhenprofil\n?[^\n]*\n?[^\n]*/) || [''])[0].replace(/\n/g, ' ') + ' | 3D: ' + r.drei.text };
});
fall('Tour ohne jede Hoehe: kein Anstieg, keine Hoehenzahl', async p => {
  const r = await detail(p, { teile: [{ s: 120, v: 20 }], opt: { alt: null } });
  return { ok: /keine Höhen/.test(r.text) && !r.profil && !/Höchster Punkt/i.test(r.text), info: r.profil ? 'Profil gezeichnet' : 'kein Profil' };
});
fall('3D zeigt die Spur (Autofahrt)', async p => {
  const r = await detail(p, { teile: kurven(20), drei: true });
  return { ok: r.drei.canvas && r.drei.spur > 300, info: (r.drei.canvas ? r.drei.spur + ' Spurpixel' : 'kein Bild: ' + r.drei.text) };
});
fall('GPX nach Tunnel und Ausreissern: zwei Segmente, kein Ausreisser; die Ansicht nennt die Luecke', async p => {
  const v = 25, r = await detail(p, { teile: [{ s: 100, v }, { s: 40, v, weg: true }, { s: 100, v }], opt: { spitze: 30 }, gpx: true });
  const seg = (r.gpx.match(/<trkseg>/g) || []).length, lon = [...r.gpx.matchAll(/lat="([\d.]+)"/g)].map(m => +m[1]), weit = lon.filter(x => Math.abs(x - 47) > 0.001).length;
  return { ok: seg === 2 && weit === 0 && /GPS-Signal:/.test(r.text) && /nicht mitgezählt/i.test(r.text), info: seg + ' Segmente · ' + weit + ' Ausreisser · ' + ((r.text.match(/[^\n]*GPS-Signal:[^\n]*/) || ['kein Satz'])[0]) };
});
fall('Die App sagt, dass nur bei eingeschaltetem Bildschirm gemessen wird', async p => {
  const t = await p.evaluate(async () => { let t = ''; await __gps.spiele(__gps.fahrt([{ s: 10, v: 1 }], {}), { live: () => { t = document.getElementById('gs-tour-live').innerText; } }); return t; });
  return { ok: /Bildschirm/.test(t) && /nicht/.test(t), info: t.replace(/\n/g, ' · ').slice(-120) };
});

(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 412, height: 915 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(root, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(3000);
  await p.addScriptTag({ path: path.join(root, 'assets', 'leaflet.js') });
  await p.addScriptTag({ path: path.join(root, 'assets', 'three.min.js') });
  await p.evaluate(() => { document.documentElement.classList.remove('gs-preauth'); window.gsRequire = () => true; window.gsHaptic = () => {}; });
  await p.evaluate(HELFER);
  console.log('\n=== gps_check — stimmt die aufgezeichnete Tour?');
  let kaputt = 0;
  for (const f of FAELLE) {
    let r; try { r = await f.lauf(p); } catch (e) { r = { ok: false, info: 'Ausnahme: ' + e.message.split('\n')[0] }; }
    if (!r.ok) kaputt++;
    console.log('  ' + (r.ok ? 'ok ' : '!! ') + ' ' + f.name + '\n        ' + r.info);
  }
  await br.close();
  console.log('  ---\n  Faelle geprueft: ' + FAELLE.length + ' · davon kaputt: ' + kaputt);
  console.log('  JS-Fehler waehrend der Pruefung: ' + (errs.length ? errs.length + ' (' + errs.slice(0, 2).join(' | ') + ')' : 'keine'));
  console.log('  Grenze: GPS ist gestellt (Rauschen mit festem Zufall). Was iOS bei gesperrtem Bildschirm wirklich liefert, misst nur ein Telefon.');
  process.exitCode = kaputt ? 1 : 0;
})();
