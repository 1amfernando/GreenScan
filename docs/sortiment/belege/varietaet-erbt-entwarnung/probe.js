#!/usr/bin/env node
// Gegenpruefung „Varietaet erbt Entwarnung“ — nur im Speicher der Seite, aendert nichts im Repo.
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const REPO = '/home/user/GreenScan';
const SEED = require(path.join(REPO, 'scripts', '_seed.js'));
const BM = { name: 'Bittermandel', latin: 'Prunus dulcis var. amara', category: 'baum', uses: 'Kerne', description: 'Mandelbaum mit bitteren Kernen.' };
const FAELLE = [
  { k: 'i_ki_essbar_ungiftig', ki: Object.assign({}, BM, { edible: true, toxic: false, toxicity: 0 }) },
  { k: 'ii_a_ki_giftig4_nicht_essbar', ki: Object.assign({}, BM, { edible: false, toxic: true, toxicity: 4, warning: 'Bittere Kerne enthalten Amygdalin (Blausäure).' }) },
  { k: 'ii_b_ki_giftig_ohne_stufe', ki: Object.assign({}, BM, { edible: false, toxic: true }) },
  { k: 'ii_c_ki_stufe3_aber_essbar', ki: Object.assign({}, BM, { edible: true, toxic: false, toxicity: 3 }) },
  { k: 'ii_d_ki_nicht_essbar_stufe0', ki: Object.assign({}, BM, { edible: false, toxic: false, toxicity: 0 }) },
  { k: 'ii_e_ki_nur_warntext', ki: Object.assign({}, BM, { edible: true, toxic: false, toxicity: 0, warning: 'GIFTIG: bittere Kerne enthalten Blausäure, wenige Kerne können für Kinder tödlich sein.' }) },
  { k: 'iii_a_ki_schweigt', ki: Object.assign({}, BM) },
  { k: 'iii_b_ki_essbar_ohne_stufe', ki: Object.assign({}, BM, { edible: true }) },
  { k: 'K1_kontrolle_ohne_eintrag', ki: { name: 'Zzz Kermesprobe', latin: 'Zzzphyto testiana', category: 'wildpflanze', edible: true, toxic: false, toxicity: 0, uses: 'x', description: 'x' } },
  { k: 'K2_kontrolle_art_selbst', ki: { name: 'Mandelbaum', latin: 'Prunus dulcis', category: 'baum', edible: true, toxic: false, toxicity: 0, uses: 'Kerne', description: 'x' } },
  { k: 'F1_sortenname_in_anfuehrung', ki: Object.assign({}, BM, { latin: "Prunus dulcis 'Amara'", edible: true, toxic: false, toxicity: 0 }) },
  { k: 'F2_synonym_amygdalus', ki: Object.assign({}, BM, { latin: 'Prunus amygdalus var. amara', edible: true, toxic: false, toxicity: 0 }) },
  { k: 'F3_ohne_latein', ki: Object.assign({}, BM, { latin: '', edible: true, toxic: false, toxicity: 0 }) },
  { k: 'G1_zierkuerbis', ki: { name: 'Zierkürbis', latin: 'Cucurbita pepo var. ovifera', category: 'gemuese', edible: true, toxic: false, toxicity: 0, uses: 'Dekoration', description: 'Kleine bunte Kürbisse.' } },
  { k: 'G1b_zierkuerbis_ki_schweigt', ki: { name: 'Zierkürbis', latin: 'Cucurbita pepo var. ovifera', category: 'gemuese', uses: 'Dekoration', description: 'Kleine bunte Kürbisse.' } },
];
// Geschwister: Varietaet/Form (so wie eine KI sie nennen wuerde) -> wohin fuehrt der Abgleich?
const GESCHW = [
  ['Bittermandel', 'Prunus dulcis var. amara'],
  ['Zierkürbis', 'Cucurbita pepo var. ovifera'],
  ['Zierkürbis', 'Cucurbita pepo subsp. ovifera'],
  ['Bittere Aprikose', 'Prunus armeniaca var. ansu'],
  ['Bitterer Maniok', 'Manihot esculenta var. amara'],
  ['Zierpaprika', 'Capsicum annuum var. cerasiforme'],
  ['Zierkartoffel', 'Solanum tuberosum var. ornamentale'],
  ['Bitterlupine', 'Lupinus albus var. amarus'],
  ['Bitterlupine', 'Lupinus angustifolius var. amarus'],
  ['Bitterlupine', 'Lupinus luteus var. amarus'],
  ['Flaschenkürbis bitter', 'Lagenaria siceraria var. amara'],
  ['Wilde Gurke', 'Cucumis sativus var. hardwickii'],
  ['Zierkürbis', 'Cucurbita maxima var. turbaniformis'],
  ['Wilde Limabohne', 'Phaseolus lunatus var. silvester'],
  ['Feuerbohne', 'Phaseolus coccineus var. albus'],
  ['Zitronenmelone', 'Citrullus lanatus var. citroides'],
  ['Wilde Pastinake', 'Pastinaca sativa subsp. urens'],
  ['Zier-Aubergine', 'Solanum melongena var. ovigerum'],
  ['Wilde Tomate', 'Solanum lycopersicum var. cerasiforme'],
  ['Bitterer Fenchel', 'Foeniculum vulgare var. amara'],
  ['Zwerg-Holunder Sorte', 'Sambucus nigra f. laciniata'],
  ['Pfirsich', 'Prunus persica var. nucipersica'],
  ['Sorghum', 'Sorghum bicolor var. drummondii'],
  ['Zierkohl', 'Brassica oleracea var. acephala'],
  ['Taro', 'Colocasia esculenta var. antiquorum'],
  ['Grasplatterbse', 'Lathyrus sativus var. albus'],
  ['Saat-Lein', 'Linum usitatissimum var. crepitans'],
  ['Bambus', 'Phyllostachys edulis var. heterocycla'],
];
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); }
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 }, timezoneId: 'Europe/Zurich' }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(REPO, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForFunction(() => typeof gsMatchScanToDb === 'function' && window.DB && window.DB.length > 4000, null, { timeout: 60000 });
  await p.waitForTimeout(4500);
  const aus = { scans: {} };
  aus.statik = await p.evaluate((GESCHW) => {
    const o = { version: GS_VERSION, db: DB.length };
    const zeile = (n, l) => { const t = gsMatchScanToDb(n, l); const e = _gsListeZumEssen({ name: n, latin: l, edible: true, toxicity: 0 });
      const artEintraege = DB.filter((x) => x.lat && _gsNormLat(x.lat) === _gsNormLat(l)).map((x) => x.id + ':' + x.name + ' [' + x.lat + '] e=' + x.edible + ' tox=' + x.tox + (x._unverified ? ' UNV' : ''));
      return { name: n, latin: l, treffer: t ? t.id + ' „' + t.name + '“ [' + t.lat + '] edible=' + t.edible + ' tox=' + t.tox + ' toxic=' + t.toxic + (t._unverified ? ' UNV' : '') : null, essen: e.zustand + '/' + e.grund, warning: t ? t.warning : null, lookalike: t ? t.lookalike : null, artEintraege }; };
    o.geschwister = GESCHW.map((g) => zeile(g[0], g[1]));
    // Klasse mechanisch: fuer jede Art (Gattung+Art) der Liste eine erfundene Varietaet anfragen
    const arten = {}; DB.forEach((x) => { if (!x.lat) return; const k = _gsNormLat(x.lat); if (k.indexOf(' ') < 0) return; (arten[k] = arten[k] || []).push(x); });
    let n = 0, essbar = 0, bedingt = 0, nichtEssbar = 0, giftig = 0, np = 0, exaktVarDa = 0; const bsp = [];
    Object.keys(arten).forEach((k) => { n++; const e = _gsListeZumEssen({ name: 'Zzzq Unbekanntsorte', latin: k + ' var. zzzqprobe', edible: true, toxicity: 0 });
      if (e.zustand === 'essbar') { essbar++; } else if (e.zustand === 'bedingt') bedingt++; else if (e.zustand === 'nicht_essbar') nichtEssbar++; else if (e.zustand === 'giftig') giftig++; else np++; });
    o.klasse = { artenMitBinomen: n, essbar, bedingt, nichtEssbar, giftig, nichtPruefbar: np };
    // Eintraege der Liste, die selbst einen Qualifier tragen
    o.eintraegeMitQualifier = DB.filter((x) => _gsHatQualifier(x)).length;
    o.mandel = DB.filter((x) => /prunus (dulcis|amara|amygdalus)|amygdalus/i.test(x.lat || '') || /bittermandel/i.test(x.name || '')).map((x) => ({ id: x.id, name: x.name, lat: x.lat, edible: x.edible, tox: x.tox, toxic: x.toxic, warning: x.warning, lookalike: x.lookalike, unv: !!x._unverified }));
    try { o.synonym = (window.GS_SYNONYMS && typeof _gsSearchNorm === 'function') ? (window.GS_SYNONYMS[_gsSearchNorm('Bittermandel')] || null) : 'keine Tabelle'; } catch (e) { o.synonym = 'FEHLER ' + e.message; }
    return o;
  }, GESCHW);
  for (const fall of FAELLE) {
    const antwort = Object.assign({ confidence: 92, alternatives: [], family: 'Rosaceae', habitat: '', season: '', found_in_switzerland: true, diagnostic_features: ['Blattform', 'Frucht'], season_match: true }, fall.ki);
    aus.scans[fall.k] = await p.evaluate(async ({ antwort }) => {
      const warte = (ms) => new Promise((r) => setTimeout(r, ms)); const o = { ki: antwort };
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
      await warte(1200);
      const t = (sel) => { const e = rd.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      const alle = (sel) => Array.from(rd.querySelectorAll(sel)).map((e) => e.textContent.replace(/\s+/g, ' ').trim());
      o.kiRufe = rufe;
      const tr = gsMatchScanToDb(antwort.name, antwort.latin);
      o.treffer = tr ? { id: tr.id, name: tr.name, lat: tr.lat, tox: tr.tox, edible: tr.edible, unv: !!tr._unverified } : null;
      const txt = rd.textContent.replace(/\s+/g, ' ').trim();
      o.bildschirm = { name: t('.sr2-hero-name'), plakette: t('.scan-tox-badge'), warnung: t('[data-sr2-warnung]'), pruef_stufe: t('.sr2-pruef-stufe'), gift_zeilen: alle('.sr2-pruef-zeile').filter((z) => /Gift|Artenliste|Sicherheits|essbar/i.test(z)), fakten: alle('.sr2-fakten > div'),
        nenntVarietaet: /Varietät|Unterart|Sorte|var\. amara.*nicht|nur die Art/i.test(txt), nenntBlausaeure: /Blausäure|Amygdalin/i.test(txt), nenntVerwechslung: /P\. amara|Bittermandeln \(/i.test(txt), nenntKeineRisiken: /Keine bekannten Risiken/i.test(txt), laenge: txt.length, text: txt.slice(0, 1700) };
      const r = (typeof _lastScanResult !== 'undefined') ? _lastScanResult : null;
      o.ergebnis = r ? { name: r.name, toxicity: r.toxicity, toxic: r.toxic, edible: r.edible, warning: r.warning, _tox_aus_liste: r._tox_aus_liste || null, _tox_korrigiert: r._tox_korrigiert || null, _essbar_korrigiert: r._essbar_korrigiert || null } : null;
      o.lina_zeile = (r && typeof _gsScanLinaZeile === 'function') ? String(_gsScanLinaZeile(r)).slice(0, 600) : null;
      try { o.chat_gift = (r && typeof _gsScanChatGift === 'function') ? String(_gsScanChatGift(r)) : null; } catch (e) { o.chat_gift = 'FEHLER ' + e.message; }
      return o;
    }, { antwort });
  }
  aus.jsFehler = errs;
  await br.close();
  fs.writeFileSync(path.join(__dirname, 'probe.out.json'), JSON.stringify(aus, null, 1));
  // Kurzfassung
  console.log('Version', aus.statik.version, 'DB', aus.statik.db, 'jsFehler', errs.length);
  for (const k of Object.keys(aus.scans)) { const s = aus.scans[k]; console.log('\n## ' + k + ' | KI: edible=' + s.ki.edible + ' toxic=' + s.ki.toxic + ' toxicity=' + s.ki.toxicity + ' | rufe=' + s.kiRufe);
    console.log('  Treffer:', s.treffer ? s.treffer.id + ' ' + s.treffer.name + ' [' + s.treffer.lat + '] tox=' + s.treffer.tox + ' edible=' + s.treffer.edible : null);
    console.log('  Name:', s.bildschirm.name, '| Plakette:', s.bildschirm.plakette, '| Fakten:', JSON.stringify(s.bildschirm.fakten), '| Warnkasten:', s.bildschirm.warnung);
    console.log('  Zeilen:', JSON.stringify(s.bildschirm.gift_zeilen));
    console.log('  Ergebnis:', JSON.stringify(s.ergebnis));
    console.log('  nenntVarietaet=' + s.bildschirm.nenntVarietaet + ' Blausaeure=' + s.bildschirm.nenntBlausaeure + ' Verwechslung=' + s.bildschirm.nenntVerwechslung);
    console.log('  Lina:', s.lina_zeile); console.log('  Chat:', s.chat_gift); }
})().catch((e) => { console.error('ABBRUCH', e); process.exit(1); });
