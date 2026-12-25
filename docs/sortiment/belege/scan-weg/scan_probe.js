#!/usr/bin/env node
/**
 * scan_probe.js — stellt den Scan-Weg nach (Muster: scripts/scan_check.js) und liest, wo eine SORTE
 * und wo eine Art AUSSERHALB der Liste verloren geht. Aendert nichts im Repo.
 *   node scan_probe.js [konfidenz ...]      (Vorgabe: 92 97)
 * Die KI ist eine Attrappe (window.callVisionAI). Was die ECHTE KI antwortet, misst das hier nicht.
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const REPO = process.env.GS_REPO || '/home/user/GreenScan';
const SEED = require(path.join(REPO, 'scripts', '_seed.js'));
const AUS = path.join(__dirname, 'scan_probe.ergebnis.json');

const FAELLE = [
  { k: 'a', danach: { name: 'Monstera', latin: 'Monstera deliciosa' }, ki: { name: 'Monstera Thai Constellation', latin: "Monstera deliciosa 'Thai Constellation'", family: 'Araceae', category: 'hauspflanze', edible: false, toxic: true, toxicity: 2,
      description: 'Fensterblatt mit cremeweiss gesprenkelten Blättern.', habitat: 'Zimmer, hell ohne direkte Sonne', season: 'Ganzjährig', uses: 'Zierpflanze' } },
  { k: 'b', ki: { name: 'Monstera Thai Constellation', latin: 'Monstera deliciosa', family: 'Araceae', category: 'hauspflanze', edible: false, toxic: true, toxicity: 2,
      description: 'Fensterblatt mit cremeweiss gesprenkelten Blättern.', habitat: 'Zimmer, hell ohne direkte Sonne', season: 'Ganzjährig', uses: 'Zierpflanze' } },
  { k: 'c', ki: { name: 'Philodendron Pink Princess', latin: "Philodendron erubescens 'Pink Princess'", family: 'Araceae', category: 'hauspflanze', edible: false, toxic: true, toxicity: 2,
      description: 'Dunkle Blätter mit rosa Flecken.', habitat: 'Zimmer, hell', season: 'Ganzjährig', uses: 'Zierpflanze' } },
  { k: 'd', ki: { name: 'Tomate San Marzano', latin: "Solanum lycopersicum 'San Marzano'", family: 'Solanaceae', category: 'gemuese', edible: true, toxic: false, toxicity: 0,
      description: 'Längliche Flaschentomate, klassische Saucentomate.', habitat: 'Vollsonnig, geschützt', season: 'Jul-Okt', uses: 'Sauce, Einmachen' } },
  { k: 'e', ki: { name: 'Kiwano', latin: 'Cucumis metuliferus', family: 'Cucurbitaceae', category: 'gemuese', edible: true, toxic: false, toxicity: 0,
      description: 'Horngurke: orange, stachelige Frucht mit grünem Fruchtfleisch.', habitat: 'Warm, sonnig, Gewächshaus', season: 'Aug-Okt', uses: 'Frucht roh' } },
];
const KONF = process.argv.slice(2).map(Number).filter((n) => n > 0); if (!KONF.length) KONF.push(92, 97);

async function einLauf(br, fall, konf) {
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.split('\n')[0]));
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(REPO, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(4000);
  const antwort = Object.assign({ __danach: fall.danach || null, confidence: konf, alternatives: [], warning: '', found_in_switzerland: true, diagnostic_features: ['Blattform', 'Zeichnung'], season_match: true }, fall.ki);
  const erg = await p.evaluate(async (antwort) => {
    const warte = (ms) => new Promise((r) => setTimeout(r, ms));
    const aus = { version: (typeof GS_VERSION !== 'undefined') ? GS_VERSION : null, dbZahl: (typeof DB !== 'undefined' && DB) ? DB.length : null };
    document.documentElement.classList.remove('gs-preauth');
    const toasts = [], netz = [], prompts = [];
    window.gsRequire = () => true;
    const tx = (t) => typeof t === 'string' ? t : ((t && ((t.title || '') + ' | ' + (t.body || ''))) || String(t));
    window.gsToast = (t) => { toasts.push(tx(t)); };
    window.showProfileToast = (t) => { toasts.push(tx(t)); };
    window.gsHaptic = () => {}; window.stopCamera = () => {}; window.initScanner = () => {};
    window.getApiConfig = () => ({ key: 'k', source: 'personal', provider: 'anthropic' });
    window._gsScanCacheGet = async () => null; window._gsScanCachePut = async () => {};
    window.gsUploadImage = async () => null; window.gsUploadPhotoToBucket = async () => null;
    window.gsPickScanLocation = async () => 'indoor';
    // jede Anfrage an Supabase wird notiert und freundlich beantwortet (kein Netz im Pruefstand)
    const sbAlt = window.sbFetch;
    window.sbFetch = async (pfad, o) => { let b = null; try { b = o && o.body ? JSON.parse(o.body) : null; } catch (_) {} netz.push({ pfad: String(pfad).slice(0, 90), methode: (o && o.method) || 'GET', body: b }); return { data: [{ id: 'x' }], error: null }; };
    window.callVisionAI = async (b, m, prompt, ex, o) => { prompts.push({ prompt: String(prompt), system: String((o && o.systemPrompt) || '') }); return JSON.stringify(antwort); };

    // Stand der Liste VOR dem Scan
    const zeile = (s) => s ? { id: s.id, name: s.name, lat: s.lat, cat: s.cat, tox: s.tox, edible: s.edible, eigen: s._eigen || null, unverified: !!s._unverified } : null;
    const gruppe = (lat) => DB.filter((s) => s && s.lat && _gsNormLat(s.lat) === _gsNormLat(lat)).map(zeile);
    aus.liste_vorher = { gleichesBinomen: gruppe(antwort.latin), gleicherName: DB.filter((s) => s && String(s.name || '').toLowerCase() === antwort.name.toLowerCase()).map(zeile),
      normLat: _gsNormLat(antwort.latin), normLatVoll: (typeof _gsNormLatVoll === 'function') ? _gsNormLatVoll(antwort.latin) : null,
      synonym: (window.GS_SYNONYMS && typeof _gsSearchNorm === 'function') ? (window.GS_SYNONYMS[_gsSearchNorm(antwort.name)] || null) : null };
    aus.treffer_gsMatchScanToDb = zeile(gsMatchScanToDb(antwort.name, antwort.latin));
    const af = _gsScanArtFinden({ name: antwort.name, latin: antwort.latin });
    aus.treffer_gsScanArtFinden = af ? (af._nur_ungeprueft ? { nur_ungeprueft: true, art: zeile(af.art) } : zeile(af)) : null;

    const ls0 = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls0[k] = localStorage.getItem(k); }
    const eigen0 = DB.filter((s) => s && s._eigen).length;

    // ein Foto, das die Qualitaetsmessung besteht (wie scan_check „leinwand(true)“), ueber den echten Weg: Galerie → gsScanDatei → analyzeImage
    const c = document.createElement('canvas'); c.width = c.height = 640; const g = c.getContext('2d'); g.fillStyle = '#7a8a6a'; g.fillRect(0, 0, 640, 640);
    for (let i = 0; i < 900; i++) { g.fillStyle = 'hsl(' + (70 + (i * 37) % 70) + ',60%,' + (18 + (i * 53) % 62) + '%)'; g.fillRect((i * 97) % 640, (i * 211) % 640, 26, 26); }
    const datei = new File([await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92))], 'foto.jpg', { type: 'image/jpeg' });
    switchTab('scanner'); await warte(200); window._gsMultiShots = [];
    await Promise.race([gsScanDatei(datei), warte(8000)]);
    for (let i = 0; i < 60 && !document.querySelector('#scan-result .sr2-hero-name'); i++) await warte(100);
    await warte(1500);   // gsAutoEnrichNewSpecies laeuft 300 ms spaeter, das Verlaufsbild danach
    aus.ki_gefragt = prompts.length;
    aus.prompt_nutzer = prompts[0] ? prompts[0].prompt : null;
    aus.prompt_system_laenge = prompts[0] ? prompts[0].system.length : null;
    aus.prompt_system_sorte = prompts[0] ? { sorte: /sorte/i.test(prompts[0].system), cultivar: /cultivar|kultivar/i.test(prompts[0].system), zuchtform: /zuchtform|varietät|variety/i.test(prompts[0].system),
      zuchtrassen_zeile: (prompts[0].system.match(/NICHT relevant:[^\n]*/) || [''])[0], felder: (prompts[0].system.match(/"([a-z_]+)":/g) || []).map((x) => x.replace(/[":]/g, '')).filter((x, i, a) => a.indexOf(x) === i) } : null;

    // WAS AUF DEM BILDSCHIRM STEHT
    const rd = document.getElementById('scan-result'), t = (sel, w) => { const e = (w || rd).querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
    const alle = (sel, w) => Array.from((w || rd).querySelectorAll(sel)).map((e) => e.textContent.replace(/\s+/g, ' ').trim());
    aus.bildschirm = {
      leiste_oben: t('.sr2-zurueck-txt'), kategorie: t('.sr2-hero-cat'), name: t('.sr2-hero-name'), latein_zeile: t('.sr2-hero-lat'),
      sicherheit: t('.sr2-conf-val'), ring: t('.ring-lbl'), plakette: t('.scan-tox-badge'),
      warnung: t('[data-sr2-warnung]'), geaendert: t('.sr2-geaendert'),
      pruef_kopf: t('.sr2-pruef .sr2-card-lbl'), pruef_stufe: t('.sr2-pruef-stufe'), pruef_text: t('.sr2-pruef .sr2-card-body'), pruef_zeilen: alle('.sr2-pruef-zeile'),
      fakten: alle('.sr2-fakten > div'), ueber_die_art: t('.sr2-art'), hinweise: t('.sr2-hinweise'),
      eigen_kasten: (rd.querySelector('[data-sr2-eigen]') || {}).hidden === false ? t('[data-sr2-eigen]') : null, eigen_hinweis: t('.gs-eigene-art-hinweis'),
      mehr: alle('.sr2-mehr .sr2-zeile, .sr2-mehr .sr2-row'),
      knoepfe: Array.from(rd.querySelectorAll('button')).map((b) => ({ text: b.textContent.replace(/\s+/g, ' ').trim().slice(0, 70), onclick: (b.getAttribute('onclick') || '').slice(0, 90) })),
      platzhalter: /undefined|NaN|\[object Object\]/.test(rd.textContent),
    };
    const r = (typeof _lastScanResult !== 'undefined') ? _lastScanResult : null;
    aus.ergebnis_objekt = r ? { name: r.name, latin: r.latin, category: r.category, toxicity: r.toxicity, toxic: r.toxic, edible: r.edible, _tox_korrigiert: r._tox_korrigiert || null,
      _essbar_korrigiert: r._essbar_korrigiert || null, _ungeprueft: r._ungeprueft || null, felder: Object.keys(r).filter((k) => /sort|cultiv|variet/i.test(k)) } : null;
    aus.lina_zeile = (r && typeof _gsScanLinaZeile === 'function') ? String(_gsScanLinaZeile(r)).slice(0, 600) : null;

    // WAS GESCHRIEBEN WURDE
    const diff = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k); if (ls0[k] !== v) diff[k] = v; }
    const kurz = (k) => { let v; try { v = JSON.parse(diff[k]); } catch (_) { return String(diff[k]).slice(0, 160); }
      const e = Array.isArray(v) ? v[0] : v; if (!e || typeof e !== 'object') return v;
      const o = {}; ['id', 'name', 'latin', 'lat', 'cat', 'category', 'confidence', 'tox', 'toxic', 'edible', 'warning', 'ki_name', 'scan_id', 'sourceScan', '_unverified', 'isUserAdded', 'isUserScan', 'inMainDB', 'uid'].forEach((f) => { if (e[f] !== undefined) o[f] = e[f]; });
      return { zahl: Array.isArray(v) ? v.length : 1, erster: o, felder: Object.keys(e) }; };
    aus.speicher_geaendert = {}; Object.keys(diff).forEach((k) => { if (/scan|species|plants|confirmed|kartei|fund|art/i.test(k)) aus.speicher_geaendert[k] = kurz(k); });
    aus.speicher_andere_schluessel = Object.keys(diff).filter((k) => !/scan|species|plants|confirmed|kartei|fund|art/i.test(k));
    aus.netz = netz.map((n) => ({ pfad: n.pfad, methode: n.methode, body: n.body && { species_name: n.body.species_name, species_latin: n.body.species_latin, name: n.body.name, latin: n.body.latin, category: n.body.category, confidence: n.body.confidence, data_lat: n.body.data && n.body.data.lat, felder: Object.keys(n.body) } }));
    aus.eigene_arten = { vorher: eigen0, nachher: DB.filter((s) => s && s._eigen).length, neu: DB.filter((s) => s && s._eigen).map(zeile) };
    aus.treffer_nachher = zeile(gsMatchScanToDb(antwort.name, antwort.latin));
    try { const k = _gsKarteiLesen(); aus.kartei = k.karten.map((x) => ({ key: x.key, name: x.name, lat: x.lat, eigen: !!x.eigen, nur: !!x.nur, n: x.n, such: x.such })); } catch (e) { aus.kartei = 'Ausnahme: ' + e.message; }
    aus.toasts_scan = toasts.slice();

    // „Vollständiger Eintrag“ bzw. „KI-Antwort“: welche Informationen bekommt die Person?
    const infoKnopf = rd.querySelector('.sr2-art .sr2-cta-primary');
    if (infoKnopf) {
      aus.info_knopf = { text: infoKnopf.textContent.trim(), onclick: infoKnopf.getAttribute('onclick') };
      try { infoKnopf.click(); await warte(900);
        const offen = Array.from(document.querySelectorAll('.modal-overlay')).filter((m) => { const s = getComputedStyle(m); return s.display !== 'none' && s.visibility !== 'hidden' && m.offsetHeight > 0; });
        aus.info_fenster = offen.map((m) => ({ id: m.id, text: m.textContent.replace(/\s+/g, ' ').trim().slice(0, 900), nenntSorte: /Thai Constellation|Pink Princess|San Marzano|Kiwano/i.test(m.textContent) }));
        const nl = document.getElementById('gs-nl-modal'), nb = document.getElementById('gs-nl-body');
        if (nl && nb && (nl.classList.contains('active') || getComputedStyle(nl).display !== 'none') && !offen.some((m) => m.id === 'gs-nl-modal')) aus.info_fenster.push({ id: 'gs-nl-modal', text: nb.textContent.replace(/\s+/g, ' ').trim().slice(0, 900) });
        offen.forEach((m) => { try { closeModal(m.id); } catch (_) {} }); try { closeModal('gs-nl-modal'); } catch (_) {}
      } catch (e) { aus.info_fenster = 'Ausnahme: ' + e.message; }
    }
    // die Karteikarte einer neu gelernten Art: „Steckbrief öffnen“
    const kk = rd.querySelector('.gs-eigene-art-oeffnen');
    if (kk) { try { kk.click(); await warte(900); const dm = document.getElementById('detail-modal');
        aus.kartei_steckbrief = { onclick: kk.getAttribute('onclick'), text: dm ? dm.textContent.replace(/\s+/g, ' ').trim().slice(0, 1100) : null }; try { closeModal('detail-modal'); } catch (_) {} } catch (e) { aus.kartei_steckbrief = 'Ausnahme: ' + e.message; } }
    // „Zu meinen Pflanzen“
    toasts.length = 0;
    const mp0 = (typeof myPlants !== 'undefined' && Array.isArray(myPlants)) ? myPlants.length : null;
    const haupt = rd.querySelector('.sr2-leiste .sr2-l-haupt') || document.querySelector('.sr2-leiste .sr2-l-haupt');
    aus.speichern = { knopf: haupt ? haupt.textContent.replace(/\s+/g, ' ').trim() : null, pflanzen_vorher: mp0 };
    if (haupt) { try { await Promise.race([window.gsAddScanToMyPlants(), warte(5000)]); await warte(400); } catch (e) { aus.speichern.ausnahme = e.message; }
      const neu = myPlants[myPlants.length - 1];
      aus.speichern.pflanzen_nachher = myPlants.length;
      aus.speichern.neu = (myPlants.length > mp0 && neu) ? { id: neu.id, name: neu.name, lat: neu.lat, cat: neu.cat, notes: neu.notes, felder: Object.keys(neu) } : null;
      aus.speichern.toasts = toasts.slice();
      // findet die App fuer die gespeicherte Pflanze danach einen Eintrag der Liste (Pflegewissen)?
      if (aus.speichern.neu) aus.speichern.liste_zur_pflanze = zeile(gsMatchScanToDb(neu.name, neu.lat));
    }
    // ein ZWEITER Scan derselben Art ohne Sorte: teilen sich Sorte und Art eine Karteikarte? welcher Name steht darauf?
    if (antwort.__danach) {
      const d = antwort.__danach; prompts.length = 0;
      window.callVisionAI = async () => JSON.stringify(Object.assign({}, antwort, d, { __danach: undefined }));
      try { gsResetScanner(); } catch (_) {} await warte(200); window._gsMultiShots = [];
      await Promise.race([gsScanDatei(datei), warte(8000)]); await warte(1500);
      try { const k = _gsKarteiLesen(); aus.kartei_nach_zweitem_scan = { zweiter: d, name_auf_karte: t('.sr2-hero-name'), karten: k.karten.map((x) => ({ key: x.key, name: x.name, lat: x.lat, n: x.n })) }; } catch (e) { aus.kartei_nach_zweitem_scan = 'Ausnahme: ' + e.message; }
      try { aus.verlauf_nach_zweitem_scan = JSON.parse(localStorage.getItem('gs_scan_history') || '[]').slice(0, 3).map((h) => h.name + ' / ' + h.latin); } catch (_) {}
    }
    window.sbFetch = sbAlt;
    return aus;
  }, antwort);
  erg.js_fehler = errs;
  await ctx.close();
  return erg;
}

(async () => {
  const br = await chromium.launch();
  const alles = {};
  for (const konf of KONF) for (const fall of FAELLE) {
    const schl = fall.k + '@' + konf;
    try { alles[schl] = Object.assign({ antwort: Object.assign({ confidence: konf }, fall.ki) }, await einLauf(br, fall, konf)); }
    catch (e) { alles[schl] = { ausnahme: e.message.split('\n')[0] }; }
    const x = alles[schl], b = x.bildschirm || {};
    console.log('\n══ ' + schl + ' · KI: „' + fall.ki.name + '“ / ' + fall.ki.latin);
    if (x.ausnahme) { console.log('  AUSNAHME: ' + x.ausnahme); continue; }
    console.log('  App ' + x.version + ' · Liste ' + x.dbZahl + ' · KI gefragt: ' + x.ki_gefragt + ' · JS-Fehler: ' + (x.js_fehler.length ? x.js_fehler.join(' | ') : 'keine'));
    console.log('  Treffer gsMatchScanToDb: ' + JSON.stringify(x.treffer_gsMatchScanToDb) + '\n  Treffer _gsScanArtFinden: ' + JSON.stringify(x.treffer_gsScanArtFinden));
    console.log('  Liste, gleiches Binomen (' + x.liste_vorher.normLat + '): ' + x.liste_vorher.gleichesBinomen.map((z) => z.id + ' „' + z.name + '“ tox' + z.tox + ' edible:' + z.edible).join(' · '));
    console.log('  BILDSCHIRM  Name: „' + b.name + '“ · Zeile darunter: „' + b.latein_zeile + '“ · ' + b.kategorie + ' · ' + b.sicherheit + ' · Plakette: ' + b.plakette);
    console.log('    Warnung: ' + b.warnung + '\n    Prüfung: ' + b.pruef_kopf + ' · ' + b.pruef_stufe + ' · ' + b.pruef_text);
    (b.pruef_zeilen || []).forEach((z) => console.log('      · ' + z));
    console.log('    Fakten: ' + JSON.stringify(b.fakten) + '\n    Über die Art: ' + b.ueber_die_art + '\n    Kartei-Kasten: ' + (b.eigen_hinweis || b.eigen_kasten));
    console.log('    Knöpfe: ' + (b.knoepfe || []).map((k) => '[' + k.text + ']').join(' '));
    console.log('  Ergebnis-Objekt: ' + JSON.stringify(x.ergebnis_objekt));
    console.log('  Lina-Zeile: ' + x.lina_zeile);
    console.log('  Speicher geändert: ' + JSON.stringify(x.speicher_geaendert));
    console.log('  Netz: ' + JSON.stringify(x.netz));
    console.log('  Eigene Arten: ' + JSON.stringify(x.eigene_arten) + '\n  Kartei: ' + JSON.stringify(x.kartei) + '\n  Toasts: ' + JSON.stringify(x.toasts_scan));
    console.log('  Info-Knopf: ' + JSON.stringify(x.info_knopf) + '\n  Info-Fenster: ' + JSON.stringify(x.info_fenster));
    console.log('  Speichern: ' + JSON.stringify(x.speichern));
    if (x.kartei_steckbrief) console.log('  Kartei-Steckbrief: ' + JSON.stringify(x.kartei_steckbrief));
    if (x.kartei_nach_zweitem_scan) console.log('  Zweiter Scan (Art ohne Sorte): ' + JSON.stringify(x.kartei_nach_zweitem_scan) + '\n  Verlauf danach: ' + JSON.stringify(x.verlauf_nach_zweitem_scan));
  }
  const e0 = alles[Object.keys(alles)[0]] || {};
  console.log('\n══ PROMPT (aus dem ersten Lauf)\n  Nutzer-Prompt: ' + JSON.stringify(e0.prompt_nutzer) + '\n  System-Prompt: ' + e0.prompt_system_laenge + ' Zeichen · ' + JSON.stringify(e0.prompt_system_sorte));
  fs.writeFileSync(AUS, JSON.stringify(alles, null, 1));
  console.log('\nRohdaten: ' + AUS);
  await br.close();
})();
