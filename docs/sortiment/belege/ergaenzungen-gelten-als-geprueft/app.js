// App laden, die 233 Ergaenzungen durch die echten Funktionen schicken, drei Artseiten und drei Ergebniskarten LESEN. Nur lesend.
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const REPO = '/home/user/GreenScan';
const SEED = require(path.join(REPO, 'scripts', '_seed.js'));
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const fehler = []; p.on('pageerror', (e) => fehler.push(String(e).slice(0, 200)));
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(REPO, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForFunction(() => typeof gsMatchScanToDb === 'function' && window.DB && window.DB.length > 4000, null, { timeout: 60000 });
  await p.waitForTimeout(4500);
  const aus = await p.evaluate(async () => {
    const o = { version: window.GS_VERSION, db: DB.length };
    const erg = DB.filter((s) => s && s.src === 'ergaenzung-2026-12');
    o.erg = erg.length;
    o.unverified = erg.filter((s) => s._unverified).length;
    o.unverifiedGesamt = DB.filter((s) => s && s._unverified).length;
    o.quiz = erg.filter((s) => _gsQuizArt(s)).length;
    o.quizPoolGesamt = DB.filter((s) => _gsQuizArt(s)).length;
    o.toxOffen = erg.filter((s) => _gsToxOffen(s)).length;
    o.toxRoh0 = erg.filter((s) => s.tox === 0).length;
    // Plakette: was _gsToxInfo am Eintrag sagt, und was es an der ART sagt (_gsArtAnzeige)
    const lab = (s) => _gsToxInfo(s).label, a = (s) => _gsArtAnzeige(s) || s;
    o.plaketteEintrag = {}; erg.forEach((s) => { const k = lab(s); o.plaketteEintrag[k] = (o.plaketteEintrag[k] || 0) + 1; });
    o.plaketteArt = {}; erg.forEach((s) => { const k = lab(a(s)); o.plaketteArt[k] = (o.plaketteArt[k] || 0) + 1; });
    const ungiftigArt = erg.filter((s) => lab(a(s)) === 'Ungiftig');
    o.ungiftigArt = ungiftigArt.length;
    o.ungiftigArt_nichtEssbar = ungiftigArt.filter((s) => !gsIstEssbar(s)).length;
    o.ungiftigArt_essbar = ungiftigArt.filter((s) => gsIstEssbar(s)).length;
    o.roh0_aber_ArtHoeher = erg.filter((s) => s.tox === 0 && (a(s).tox > 0 || a(s).toxic)).map((s) => s.id + ' ' + s.name + ' → ' + a(s).id + ' tox ' + a(s).tox);
    o.essbar = erg.filter((s) => gsIstEssbar(s)).length; o.essbarIds = erg.filter((s) => gsIstEssbar(s)).map((s) => s.id);
    o.edibleRoh = erg.filter((s) => s.edible).length;
    o.giftig = erg.filter((s) => gsIstGiftig(s)).length;
    // Filter „Ungiftig“ und „Essbar“ der Artenliste (_gsPassCat liest einen Zustand: Quelltext lesen statt raten)
    o.passCatQuelle = String(_gsPassCat).slice(0, 900);
    // Prüfwerk: Regel „art“
    const pw = (s) => { const r = _gsScanPruefwerk({ name: s.name, latin: s.lat, category: s.cat, toxicity: s.tox || 0, edible: !!s.edible, confidence: 88 }, null); return r; };
    const eins = pw(erg[0]); o.pruefwerkForm = Object.keys(eins); 
    const regelArt = (r) => { const l = r.regeln || r.liste || r.checks || []; return (Array.isArray(l) ? l : []).find((x) => x && (x.id === 'art' || x.k === 'art' || x.regel === 'art' || x.key === 'art')); };
    o.regelBeispiel = JSON.stringify(regelArt(eins) || eins).slice(0, 600);
    const z = {}; const artText = {};
    erg.forEach((s) => { const r = pw(s), x = regelArt(r); const k = x ? (x.zustand || x.status || x.z) : 'keine'; z[k] = (z[k] || 0) + 1; const t = x ? String(x.text || x.t || '').replace(/<[^>]+>/g, '') : ''; artText[t] = (artText[t] || 0) + 1; });
    o.regelArtZustand = z; o.regelArtText = artText;
    // Beleg: _gsScanArtFinden / _gsListeZumEssen
    const sf = {}; erg.forEach((s) => { const x = _gsScanArtFinden({ name: s.name, latin: s.lat }); const k = !x ? 'null' : x._nur_ungeprueft ? 'nur_ungeprueft' : (x.id === s.id ? 'selbst' : 'anderer:' + x.id); sf[k.split(':')[0]] = (sf[k.split(':')[0]] || 0) + 1; }); o.scanArtFinden = sf;
    const le = {}; erg.forEach((s) => { const e = _gsListeZumEssen({ name: s.name, latin: s.lat, edible: true, toxicity: 0 }); const k = e.zustand + '/' + e.grund; le[k] = (le[k] || 0) + 1; }); o.listeZumEssen = le;
    // Lina: ARTEN-Zeile für drei Beispiele
    const ids = ['HP432', 'HP437', 'HP543'];
    o.lina = {}; ids.forEach((id) => { const s = DB.find((x) => x.id === id); try { o.lina[id] = String(_gsLinaArtenZeile('Ist ' + s.name + ' giftig für Katzen?', 'Ist ' + s.name + ' giftig für Katzen?')).slice(0, 700); } catch (e) { o.lina[id] = 'FEHLER ' + e; } });
    return o;
  });
  // Artenliste-Filter am Bildschirm: nicht nötig zu klicken — _gsPassCat-Quelle liegt vor. Jetzt drei Artseiten LESEN.
  aus.artseiten = {};
  for (const id of ['HP432', 'HP437', 'HP543', 'HP430', 'BA455']) {
    const t = await p.evaluate(async (id) => {
      try { openDetail(id); } catch (e) { return { fehler: String(e) }; }
      await new Promise((r) => setTimeout(r, 700));
      const sichtbar = (el) => { for (let x = el; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || (x.tagName === 'DETAILS' && !x.open)) return false; } return el.getClientRects().length > 0; };
      const kand = [...document.querySelectorAll('.modal, .screen, [id*="detail"]')].filter((e) => sichtbar(e) && /Ungiftig|giftig|geprüft/i.test(e.innerText || ''));
      kand.sort((x, y) => (x.innerText || '').length - (y.innerText || '').length);
      const el = kand[0]; if (!el) return { fehler: 'keine sichtbare Artseite gefunden' };
      const txt = el.innerText.replace(/\n{2,}/g, '\n');
      const s = DB.find((x) => x.id === id);
      const treffer = (re) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const l = []; let n; while ((n = w.nextNode())) if (re.test(n.nodeValue) && sichtbar(n.parentElement)) l.push(n.nodeValue.trim().slice(0, 160)); return l; };
      return { id: el.id || el.className, name: s.name, lat: s.lat, toxRoh: s.tox, edibleRoh: s.edible, warning: s.warning, bookRef: s.bookRef || '', ungiftig: treffer(/Ungiftig/), geprueft: treffer(/geprüft|ungeprüft|Quelle|Beleg|eigenes Wissen|Ergänzung/i), anfang: txt.slice(0, 900) };
    }, id);
    aus.artseiten[id] = t;
    await p.screenshot({ path: path.join(__dirname, 'artseite-' + id + '.png') });
    await p.evaluate(() => { try { closeDetail && closeDetail(); } catch (_) {} try { document.querySelectorAll('.modal.open,.modal.show').forEach((m) => m.classList.remove('open', 'show')); } catch (_) {} });
  }
  // Ergebniskarte des Scanners für drei Beispiele: Zeile „In unserer Artenliste vorhanden“ — Wortlaut, offen oder zugeklappt, und die Giftplakette
  aus.scankarten = await p.evaluate(async () => {
    const rd = document.getElementById('scan-result'); const warte = (ms) => new Promise((r) => setTimeout(r, ms)); const o = {};
    const offen = (el) => { for (let x = el; x && x !== rd; x = x.parentElement) { const c = getComputedStyle(x); if ((x.tagName === 'DETAILS' && !x.open) || c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 1) return false; } return el.getClientRects().length > 0; };
    const such = (re) => { const w = document.createTreeWalker(rd, NodeFilter.SHOW_TEXT); const l = []; let n; while ((n = w.nextNode())) if (re.test(n.nodeValue)) l.push({ text: n.nodeValue.trim().slice(0, 200), offen: offen(n.parentElement) }); return l; };
    try { switchTab('scanner'); } catch (_) {} await warte(300);
    for (const id of ['HP432', 'HP437', 'HP543', 'BA455', 'G042']) {
      const s = DB.find((x) => x.id === id); if (!s) { o[id] = 'fehlt'; continue; }
      rd.style.display = 'block';
      showScanResult(JSON.parse(JSON.stringify({ confidence: 88, alternatives: [], diagnostic_features: ['Merkmal eins'], season_match: true, found_in_switzerland: true, _ctx: { monthNum: 5 }, _shotCount: 1, name: s.name, latin: s.lat, category: s.cat, toxicity: s.tox || 0, edible: !!s.edible })));
      await warte(150);
      o[id] = { name: s.name, bookRef: s.bookRef || '', artenliste: such(/In unserer Artenliste vorhanden/), ungiftig: such(/Ungiftig/), nichtGeprueft: such(/nicht geprüft|ungeprüft/i), essbar: such(/Essbar/) };
    }
    return o;
  });
  aus.seitenfehler = fehler;
  fs.writeFileSync(path.join(__dirname, 'app.out.json'), JSON.stringify(aus, null, 1)); await br.close(); console.log(JSON.stringify(aus, null, 1));
})().catch((e) => { console.error('ABBRUCH', e); process.exit(1); });
