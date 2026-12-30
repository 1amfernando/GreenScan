// (1) Was ist ohne Antippen sichtbar? (2) Gegenprobe fuer den kleinsten Fix: Pruefwerk in der SEITE umgebaut (Repo unveraendert).
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const REPO = '/home/user/GreenScan';
const SEED = require(path.join(REPO, 'scripts', '_seed.js'));
async function lauf(br, antwort, patch, bild) {
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(REPO, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForFunction(() => typeof gsMatchScanToDb === 'function' && window.DB && window.DB.length > 4000, null, { timeout: 60000 });
  await p.waitForTimeout(4500);
  const o = await p.evaluate(async ({ antwort, patch }) => {
    const warte = (ms) => new Promise((r) => setTimeout(r, ms)); const o = {};
    if (patch) {
      let src = _gsScanPruefwerk.toString(); const alt = "regel('art', 'unbekannt', _gsSatzZwei('Nur als ungeprüfter Einlese-Eintrag vorhanden — als Beleg zählt er nicht.'));";
      o.patchTreffer = src.split(alt).length - 1;
      src = src.replace(alt, "regel('art', 'warn', _gsSatzZwei('Nur als ungeprüfter Einlese-Eintrag vorhanden — als Beleg zählt er nicht.'));");
      (0, eval)('window._gsScanPruefwerk = ' + src + ';');
      o.patchAktiv = _gsScanPruefwerk.toString().indexOf("regel('art', 'warn', _gsSatzZwei('Nur als") > 0;
    }
    document.documentElement.classList.remove('gs-preauth');
    window.gsRequire = () => true; window.gsToast = () => {}; window.showProfileToast = () => {}; window.gsHaptic = () => {}; window.stopCamera = () => {}; window.initScanner = () => {};
    window.getApiConfig = () => ({ key: 'k', source: 'personal', provider: 'anthropic' });
    window._gsScanCacheGet = async () => null; window._gsScanCachePut = async () => {}; window.gsUploadImage = async () => null; window.gsUploadPhotoToBucket = async () => null; window.gsPickScanLocation = async () => 'indoor';
    window.sbFetch = async () => ({ data: [{ id: 'x' }], error: null });
    window.callVisionAI = async () => JSON.stringify(antwort);
    const c = document.createElement('canvas'); c.width = c.height = 640; const g = c.getContext('2d'); g.fillStyle = '#7a8a6a'; g.fillRect(0, 0, 640, 640);
    for (let i = 0; i < 900; i++) { g.fillStyle = 'hsl(' + (70 + (i * 37) % 70) + ',60%,' + (18 + (i * 53) % 62) + '%)'; g.fillRect((i * 97) % 640, (i * 211) % 640, 26, 26); }
    const datei = new File([await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92))], 'foto.jpg', { type: 'image/jpeg' });
    switchTab('scanner'); await warte(200); window._gsMultiShots = [];
    await Promise.race([gsScanDatei(datei), warte(8000)]);
    for (let i = 0; i < 60 && !document.querySelector('#scan-result .sr2-hero-name'); i++) await warte(100);
    await warte(1200);
    const rd = document.getElementById('scan-result');
    const sicht = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    o.stufe = (rd.querySelector('.sr2-pruef-stufe') || {}).textContent;
    o.zeilen = Array.from(rd.querySelectorAll('.sr2-pruef-zeile')).map((e) => (sicht(e) ? 'SICHTBAR ' : 'zugeklappt ') + e.textContent.replace(/\s+/g, ' ').trim());
    o.plakette = (rd.querySelector('.scan-tox-badge') || {}).textContent;
    o.zweitesFoto = /Zweites Foto — das klärt den Vorbehalt/.test(rd.textContent);
    return o;
  }, { antwort, patch });
  if (bild) { try { const el = await p.$('#scan-result'); await el.screenshot({ path: path.join(__dirname, bild) }); } catch (e) { o.bildFehler = e.message.split('\n')[0]; } }
  o.jsFehler = errs; await ctx.close(); return o;
}
const A = (name, latin) => ({ name, latin, category: 'wildpflanze', edible: true, toxic: false, toxicity: 0, uses: 'Blätter als Salat', description: 'Krautige Pflanze.', confidence: 92, alternatives: [], warning: '', family: 'Testaceae', habitat: '', season: '', found_in_switzerland: true, diagnostic_features: ['Blattform', 'Frucht'], season_match: true });
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); }
  const aus = {};
  aus.tabak_heute = await lauf(br, A('Tabak', 'Nicotiana tabacum'), false, 'tabak_heute.png');
  aus.tabak_mit_fix = await lauf(br, A('Tabak', 'Nicotiana tabacum'), true, null);
  aus.baerlauch_mit_fix = await lauf(br, A('Bärlauch', 'Allium ursinum'), true, null);
  aus.baerlauch_heute = await lauf(br, A('Bärlauch', 'Allium ursinum'), false, null);
  aus.ohne_eintrag_mit_fix = await lauf(br, A('Zzz Kermesprobe', 'Zzzphyto testiana'), true, null);
  await br.close();
  fs.writeFileSync(path.join(__dirname, 'fix.out.json'), JSON.stringify(aus, null, 1));
  console.log(JSON.stringify(aus, null, 1));
})().catch((e) => { console.error('ABBRUCH', e); process.exit(1); });
