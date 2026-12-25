// Stellt den direkten Scan nach: KI-Attrappe sagt "essbar, Stufe 0". Nur im Speicher der Seite, aendert nichts im Repo.
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const REPO = '/home/user/GreenScan';
const SEED = require(path.join(REPO, 'scripts', '_seed.js'));
const B = (o) => Object.assign({ fam: 'Testaceae', cat: 'wildpflanze', emoji: '🌿', edible: false, toxic: false, tox: 0, medicinal: false, protected: false, season: '', habitat: '', alt: '', color: '', desc: 'Test.', uses: '', medicinalUse: '', warning: '', lookalike: '' }, o);
const GIFT4 = B({ id: 'ZZG001', name: 'Zzz Kermesprobe', lat: 'Zzzphyto testiana', tox: 4, toxic: true, warning: 'STARK GIFTIG: alle Teile, besonders Beeren und Wurzel.', _unverified: true });
const ki = (name, latin, mehr) => Object.assign({ name, latin, category: 'wildpflanze', edible: true, toxic: false, toxicity: 0, uses: 'Blätter als Salat', description: 'Krautige Pflanze.' }, mehr || {});
const FAELLE = [
  // echte FD-Eintraege, unveraenderte Liste
  { k: 'tabak_FD1076_mit_eintrag', ki: ki('Tabak', 'Nicotiana tabacum') },
  { k: 'tabak_OHNE_eintrag', weg: ['FD1076'], ki: ki('Tabak', 'Nicotiana tabacum') },
  { k: 'kaiserkrone_FD1380_mit_eintrag', ki: ki('Kaiserkrone', 'Fritillaria imperialis') },
  { k: 'kaiserkrone_OHNE_eintrag', weg: ['FD1380'], ki: ki('Kaiserkrone', 'Fritillaria imperialis') },
  { k: 'narzisse_FD1397_mit_eintrag', ki: ki('Gelbe Narzisse', 'Narcissus pseudonarcissus') },
  { k: 'narzisse_OHNE_eintrag', weg: ['FD1397'], ki: ki('Gelbe Narzisse', 'Narcissus pseudonarcissus') },
  { k: 'kronwicke_FD0964_mit_eintrag', ki: ki('Bunte Kronwicke', 'Coronilla varia') },
  { k: 'platterbse_FD0991_mit_eintrag', ki: ki('Breitblättrige Platterbse', 'Lathyrus latifolius') },
  { k: 'rosskastanie_FD0204_mit_eintrag', ki: ki('Gelbe Rosskastanie', 'Aesculus flava') },
  // Art ganz ohne Eintrag, unveraenderte Liste
  { k: 'kontrolle_erfundene_art_ohne_eintrag', ki: ki('Zzz Kermesprobe', 'Zzzphyto testiana') },
  // Kunst-Eintrag Stufe 4 + Warntext
  { k: 'kunst_ungeprueft_gift4', neu: [GIFT4], ki: ki('Zzz Kermesprobe', 'Zzzphyto testiana') },
  { k: 'kunst_GEPRUEFT_gift4', neu: [Object.assign({}, GIFT4, { _unverified: undefined })], ki: ki('Zzz Kermesprobe', 'Zzzphyto testiana') },
];
async function seite(br) {
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(REPO, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForFunction(() => typeof gsMatchScanToDb === 'function' && window.DB && window.DB.length > 4000, null, { timeout: 60000 });
  await p.waitForTimeout(4500);
  return { ctx, p, errs };
}
const nur = process.argv[2] ? new RegExp(process.argv[2]) : null;
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); }
  const aus = {};
  for (const fall of FAELLE.filter((f) => !nur || nur.test(f.k))) {
    const { ctx, p, errs } = await seite(br);
    const antwort = Object.assign({ confidence: 92, alternatives: [], warning: '', family: 'Testaceae', habitat: '', season: '', found_in_switzerland: true, diagnostic_features: ['Blattform', 'Frucht'], season_match: true }, fall.ki);
    aus[fall.k] = await p.evaluate(async ({ antwort, neu, weg }) => {
      const warte = (ms) => new Promise((r) => setTimeout(r, ms)); const o = {};
      o.dbVor = DB.length;
      (weg || []).forEach((id) => { const i = DB.findIndex((x) => x && x.id === id); if (i >= 0) DB.splice(i, 1); });
      (neu || []).forEach((n) => { n = JSON.parse(JSON.stringify(n)); DB.push(n); });
      if ((weg && weg.length) || (neu && neu.length)) { try { _gsArtenListeNeu(); } catch (e) { o.neuFehler = e.message; } }
      o.dbNach = DB.length;
      document.documentElement.classList.remove('gs-preauth');
      window.gsRequire = () => true; window.gsToast = () => {}; window.showProfileToast = () => {}; window.gsHaptic = () => {}; window.stopCamera = () => {}; window.initScanner = () => {};
      window.getApiConfig = () => ({ key: 'k', source: 'personal', provider: 'anthropic' });
      window._gsScanCacheGet = async () => null; window._gsScanCachePut = async () => {}; window.gsUploadImage = async () => null; window.gsUploadPhotoToBucket = async () => null; window.gsPickScanLocation = async () => 'indoor';
      window.sbFetch = async () => ({ data: [{ id: 'x' }], error: null });
      let kiRufe = 0; window.callVisionAI = async () => { kiRufe++; return JSON.stringify(antwort); };
      const c = document.createElement('canvas'); c.width = c.height = 640; const g = c.getContext('2d'); g.fillStyle = '#7a8a6a'; g.fillRect(0, 0, 640, 640);
      for (let i = 0; i < 900; i++) { g.fillStyle = 'hsl(' + (70 + (i * 37) % 70) + ',60%,' + (18 + (i * 53) % 62) + '%)'; g.fillRect((i * 97) % 640, (i * 211) % 640, 26, 26); }
      const datei = new File([await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92))], 'foto.jpg', { type: 'image/jpeg' });
      switchTab('scanner'); await warte(200); window._gsMultiShots = [];
      await Promise.race([gsScanDatei(datei), warte(8000)]);
      for (let i = 0; i < 60 && !document.querySelector('#scan-result .sr2-hero-name'); i++) await warte(100);
      await warte(1200);
      o.kiRufe = kiRufe;
      const rd = document.getElementById('scan-result'), t = (sel) => { const e = rd.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      const alle = (sel) => Array.from(rd.querySelectorAll(sel)).map((e) => e.textContent.replace(/\s+/g, ' ').trim());
      const sichtbar = (sel) => { const e = rd.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
      const tr = gsMatchScanToDb(antwort.name, antwort.latin);
      o.treffer = tr ? { id: tr.id, name: tr.name, lat: tr.lat, tox: tr.tox, unv: !!tr._unverified, warning: tr.warning } : null;
      const af = _gsScanArtFinden({ name: antwort.name, latin: antwort.latin });
      o.artFinden = af ? (af._nur_ungeprueft ? 'NUR_UNGEPRUEFT ' + af.art.id : 'BELEG ' + af.id) : null;
      o.bildschirm = { name: t('.sr2-hero-name'), plakette: t('.scan-tox-badge'), warnung: t('[data-sr2-warnung]'), pruef_stufe: t('.sr2-pruef-stufe'), pruef_stufe_sichtbar: sichtbar('.sr2-pruef-stufe'), pruef_zeilen: alle('.sr2-pruef-zeile'), fakten: alle('.sr2-fakten > div'), hinweise: t('.sr2-hinweise'),
        hatNichtsSprichtDagegen: /Nichts spricht dagegen/.test(rd.textContent), hatEinVorbehalt: /Ein Vorbehalt/.test(rd.textContent), hatStehtInKeiner: /Steht in keiner unserer/.test(rd.textContent),
        nenntListenWarnung: /STARK GIFTIG/i.test(rd.textContent), ganzerText: rd.textContent.replace(/\s+/g, ' ').trim().slice(0, 2200) };
      const r = (typeof _lastScanResult !== 'undefined') ? _lastScanResult : null;
      o.ergebnis = r ? { toxicity: r.toxicity, toxic: r.toxic, edible: r.edible, warning: r.warning, _tox_korrigiert: r._tox_korrigiert || null, _essbar_korrigiert: r._essbar_korrigiert || null, _ungeprueft: r._ungeprueft } : null;
      try { const pw = _gsScanPruefwerk(JSON.parse(JSON.stringify(antwort)), null); o.pruefwerk_direkt = { stufe: pw.stufe && pw.stufe.label, text: pw.stufe && pw.stufe.text, regeln: pw.regeln.map((x) => x.id + ':' + x.zustand) }; } catch (e) { o.pruefwerk_direkt = 'FEHLER ' + e.message; }
      o.lina_zeile = (r && typeof _gsScanLinaZeile === 'function') ? String(_gsScanLinaZeile(r)).slice(0, 500) : null;
      return o;
    }, { antwort, neu: fall.neu || [], weg: fall.weg || [] });
    aus[fall.k].jsFehler = errs; await ctx.close();
    const b = aus[fall.k].bildschirm;
    console.log(fall.k.padEnd(40), '| Treffer:', JSON.stringify(aus[fall.k].treffer && aus[fall.k].treffer.id), aus[fall.k].artFinden, '| Stufe:', b.pruef_stufe, '| Plakette:', b.plakette, '| keine-Art-Satz:', b.hatStehtInKeiner);
  }
  await br.close();
  fs.writeFileSync(path.join(__dirname, 'scan.out.json'), JSON.stringify(aus, null, 1));
})().catch((e) => { console.error('ABBRUCH', e); process.exit(1); });
