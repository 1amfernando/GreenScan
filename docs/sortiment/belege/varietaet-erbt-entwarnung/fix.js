#!/usr/bin/env node
// Zwei Reparatur-Skizzen NUR im Speicher der Seite: (A) eigener Listeneintrag fuer die Varietaet, (B) Art-Rueckfall gibt keine Entwarnung.
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const REPO = '/home/user/GreenScan'; const SEED = require(path.join(REPO, 'scripts', '_seed.js'));
const BM = { name: 'Bittermandel', latin: 'Prunus dulcis var. amara', category: 'baum', uses: 'Kerne', description: 'Mandelbaum mit bitteren Kernen.' };
const H = { edible: true, toxic: false, toxicity: 0 };
const FAELLE = [
  ['i_bittermandel_ki_harmlos', Object.assign({}, BM, H)],
  ['iii_bittermandel_ki_schweigt', Object.assign({}, BM)],
  ['ii_bittermandel_ki_giftig4', Object.assign({}, BM, { edible: false, toxic: true, toxicity: 4 })],
  ['K2_mandelbaum_art', Object.assign({ name: 'Mandelbaum', latin: 'Prunus dulcis', category: 'baum', uses: 'Kerne', description: 'x' }, H)],
  ['KOST_cherrytomate_var', Object.assign({ name: 'Cherrytomate', latin: 'Solanum lycopersicum var. cerasiforme', category: 'gemuese', uses: 'Frucht', description: 'x' }, H)],
  ['WARN_herbstzeitlose_var', Object.assign({ name: 'Weisse Herbstzeitlose', latin: 'Colchicum autumnale var. album', category: 'wildpflanze', uses: '', description: 'x' }, H)],
];
async function lauf(br, modus) {
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 }, timezoneId: 'Europe/Zurich' }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(REPO, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForFunction(() => typeof gsMatchScanToDb === 'function' && window.DB && window.DB.length > 4000, null, { timeout: 60000 });
  await p.waitForTimeout(4500);
  const vor = await p.evaluate((modus) => {
    const o = {};
    if (modus === 'A') {
      DB.push({ id: 'ZZBM01', name: 'Bittermandel', lat: 'Prunus dulcis var. amara', fam: 'Rosaceae', cat: 'baum', emoji: '🌸', edible: false, toxic: true, tox: 4, medicinal: false, protected: false, season: 'Feb–Mär', habitat: '', alt: '', color: '', desc: 'Probe.', uses: '', medicinalUse: '', warning: 'GIFTIG: rohe bittere Kerne enthalten Amygdalin (Blausäure).', lookalike: 'Süssmandel', bookRef: '' });
      try { gsArtenKorrigieren(); } catch (e) { o.korr = e.message; } try { _gsArtenListeNeu(); } catch (_) {}
      const s = DB.find((x) => x.id === 'BA083'); const a = _gsArtAnzeige(s);
      o.ba083_anzeige = { tox: a.tox, edible: a.edible, korr: a._korrigiert || null, essbar: gsIstEssbar(s), giftig: gsIstGiftig(s) };
    }
    if (modus === 'B') {
      const alt = window._gsScanArtFinden;
      window._gsScanArtFinden = function (res) {
        const t = alt(res); if (!t || t._nur_ungeprueft) return t;
        const lat = String((res && res.latin) || '');
        const unter = /\b(ssp|subsp|var|f|cv|convar)\.?\s/i.test(lat + ' ') || /['‘’"]/.test(lat);
        if (!unter) return t;
        if (_gsNormLatVoll(t.lat) === _gsNormLatVoll(lat)) return t;                 // die Varietaet steht selbst in der Liste
        const a = _gsArtAnzeige(t) || t;
        if ((a.tox || 0) >= 1 || a.toxic || !a.edible) return t;                      // eine Warnung der Art gilt weiter
        return { _nur_ungeprueft: true, art: t, _nur_art: true };                      // eine Entwarnung der Art nicht
      };
      o.ueberschrieben = window._gsScanArtFinden !== alt;
    }
    o.abgleich = ['Prunus dulcis var. amara', 'Prunus dulcis'].map((l) => { const t = gsMatchScanToDb('x', l); const e = _gsListeZumEssen({ name: 'x', latin: l, edible: true, toxicity: 0 }); return l + ' → ' + (t ? t.id + ' tox ' + t.tox + ' edible ' + t.edible : null) + ' | ' + e.zustand + '/' + e.grund; });
    return o;
  }, modus);
  const scans = {};
  for (const [k, ki] of FAELLE) {
    const antwort = Object.assign({ confidence: 92, alternatives: [], family: 'x', habitat: '', season: '', found_in_switzerland: true, diagnostic_features: ['Blattform'], season_match: true }, ki);
    scans[k] = await p.evaluate(async ({ antwort }) => {
      const warte = (ms) => new Promise((r) => setTimeout(r, ms));
      document.documentElement.classList.remove('gs-preauth');
      window.gsRequire = () => true; window.gsToast = () => {}; window.showProfileToast = () => {}; window.gsHaptic = () => {}; window.stopCamera = () => {}; window.initScanner = () => {};
      window.getApiConfig = () => ({ key: 'k', source: 'personal', provider: 'anthropic' });
      window.gsUploadImage = async () => null; window.gsUploadPhotoToBucket = async () => null; window.gsPickScanLocation = async () => 'indoor';
      window.gsScanPersistToCloud = () => Promise.resolve(true); window.gsAddToScanHistory = () => {};
      window.sbFetch = async () => ({ data: [{ id: 'x' }], error: null });
      let rufe = 0; window.callVisionAI = async () => { rufe++; return JSON.stringify(antwort); };
      const rd = document.getElementById('scan-result'); rd.innerHTML = '';
      const c = document.createElement('canvas'); c.width = c.height = 640; const g = c.getContext('2d'); g.fillStyle = '#7a8a6a'; g.fillRect(0, 0, 640, 640);
      for (let i = 0; i < 900; i++) { g.fillStyle = 'hsl(' + (70 + (i * 37) % 70) + ',60%,' + (18 + (i * 53) % 62) + '%)'; g.fillRect((i * 97) % 640, (i * 211) % 640, 26, 26); }
      const datei = new File([await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92))], 'foto.jpg', { type: 'image/jpeg' });
      switchTab('scanner'); await warte(200); window._gsMultiShots = [];
      await Promise.race([gsScanDatei(datei), warte(8000)]);
      for (let i = 0; i < 60 && !rd.querySelector('.sr2-hero-name'); i++) await warte(100);
      await warte(1000);
      const t = (sel) => { const e = rd.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      const alle = (sel) => Array.from(rd.querySelectorAll(sel)).map((e) => e.textContent.replace(/\s+/g, ' ').trim());
      return { rufe, name: t('.sr2-hero-name'), plakette: t('.scan-tox-badge'), fakten: alle('.sr2-fakten > div'), warnung: t('[data-sr2-warnung]'), zeilen: alle('.sr2-pruef-zeile').filter((z) => /Gift|Artenliste|Sicherheits|essbar/i.test(z)).slice(0, 3) };
    }, { antwort });
  }
  await ctx.close(); return { vor, scans, errs };
}
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); }
  const aus = {}; for (const m of ['A', 'B']) aus[m] = await lauf(br, m);
  await br.close(); fs.writeFileSync(path.join(__dirname, 'fix.out.json'), JSON.stringify(aus, null, 1));
  for (const m of ['A', 'B']) { console.log('\n===== Skizze ' + m, JSON.stringify(aus[m].vor), 'jsFehler', aus[m].errs.length);
    for (const k of Object.keys(aus[m].scans)) { const s = aus[m].scans[k]; console.log(' ' + k + ' (rufe ' + s.rufe + '): ' + s.name + ' | ' + s.plakette + ' | ' + JSON.stringify(s.fakten) + ' | Warn: ' + (s.warnung || '').slice(0, 110) + '\n     ' + JSON.stringify(s.zeilen)); } }
})().catch((e) => { console.error('ABBRUCH', e); process.exit(1); });
