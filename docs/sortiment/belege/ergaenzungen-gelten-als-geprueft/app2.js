// Zweiter Lauf: Filter „Ungiftig“/„Essbar“ mit dem echten Praedikat, Quiz-Pool der Tagesfrage, Trefferliste-Symbol — und die Gegenprobe:
// dieselben Fragen, nachdem die 233 im ARBEITSSPEICHER der Seite _unverified tragen (nichts im Repo geaendert).
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const REPO = '/home/user/GreenScan';
const SEED = require(path.join(REPO, 'scripts', '_seed.js'));
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(REPO, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForFunction(() => typeof gsMatchScanToDb === 'function' && window.DB && window.DB.length > 4000, null, { timeout: 60000 });
  await p.waitForTimeout(4500);
  const aus = await p.evaluate(async () => {
    const warte = (ms) => new Promise((r) => setTimeout(r, ms));
    const erg = DB.filter((s) => s && s.src === 'ergaenzung-2026-12');
    const mess = async () => {
      const o = {};
      o.quizTagesPool = erg.filter((sp) => _gsQuizArt(sp) && sp.name && sp.id && sp.lat && sp.lat.length > 3).length;
      o.quizNichtGiftigRichtig = erg.filter((sp) => _gsQuizArt(sp) && sp.tox === 0).length;   // Zeile 14649: tox === 0 → „Nicht giftig ✅“ ist die richtige Antwort
      o.symbol = {}; erg.forEach((s) => { const k = _gsToxInfo(s).sym + ' ' + _gsToxInfo(s).label; o.symbol[k] = (o.symbol[k] || 0) + 1; });
      // echter Filterzustand
      const btnU = document.querySelector('button[onclick*="gsFilter(\'ungiftig\'"]'), btnE = document.querySelector('button[onclick*="gsFilter(\'essbar\'"]');
      try { gsFilter('ungiftig', btnU); } catch (e) { o.filterFehler = String(e); } await warte(200);
      o.aktiveFilterU = JSON.stringify(_gsAktiveFilter()); o.filterUngiftig = erg.filter((s) => _gsPassCat(s)).length; o.filterUngiftigGesamt = DB.filter((s) => s && _gsPassCat(s)).length;
      try { gsFilter('ungiftig', btnU); } catch (_) {} await warte(100);
      try { gsFilter('essbar', btnE); } catch (e) { o.filterFehlerE = String(e); } await warte(200);
      o.aktiveFilterE = JSON.stringify(_gsAktiveFilter()); o.filterEssbar = erg.filter((s) => _gsPassCat(s)).length;
      try { gsFilter('essbar', btnE); } catch (_) {} await warte(100);
      o.aktiveFilterDanach = JSON.stringify(_gsAktiveFilter());
      o.essbar = erg.filter((s) => gsIstEssbar(s)).length;
      const z = {}; erg.forEach((s) => { const r = _gsScanPruefwerk({ name: s.name, latin: s.lat, category: s.cat, toxicity: s.tox || 0, edible: !!s.edible, confidence: 88 }, null); const x = r.regeln.find((y) => y.id === 'art'); const k = x.zustand + ' | ' + String(x.text).replace(/<[^>]+>/g, '').replace(/\(Buch.*\)/, '(Buch …)'); z[k] = (z[k] || 0) + 1; }); o.regelArt = z;
      const le = {}; erg.forEach((s) => { const e = _gsListeZumEssen({ name: s.name, latin: s.lat, edible: true, toxicity: 0 }); const k = e.zustand + '/' + e.grund; le[k] = (le[k] || 0) + 1; }); o.listeZumEssen = le;
      return o;
    };
    const o = { vorher: await mess() };
    erg.forEach((s) => { s._unverified = true; });   // Gegenprobe im Arbeitsspeicher
    try { if (typeof _gsArtIndexLeeren === 'function') _gsArtIndexLeeren(); } catch (_) {}
    o.mitFlag = await mess();
    erg.forEach((s) => { delete s._unverified; });
    return o;
  });
  fs.writeFileSync(path.join(__dirname, 'app2.out.json'), JSON.stringify(aus, null, 1)); await br.close(); console.log(JSON.stringify(aus, null, 1));
})().catch((e) => { console.error('ABBRUCH', e); process.exit(1); });
