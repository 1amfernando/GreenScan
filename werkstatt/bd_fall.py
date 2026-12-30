# bd_fall.py <repo> — nutzersicht_check E27: die Bänder der Startseite
import io, sys
P = sys.argv[1].rstrip('/') + '/scripts/nutzersicht_check.js'; t = io.open(P, encoding='utf-8').read()
a = "\n];\n\n(async () => {\n  const br = await chromium.launch();"; assert t.count(a) == 1
t = t.replace(a, r"""
  {
    // v33.NEUD: Auf dem iPhone kam nach einer halben Minute „App auf Home-Bildschirm“, am <body> und über allem: über dem Auslöser und über Linas Gespräch, bis jemand es schloss.
    // „Battle fortsetzen?“ und das Band zum Probeabo ebenso. Der Browser sagt hier Nein zum Standort, also steht dessen Hinweis zuerst da.
    name: 'E27 · Bänder: App installieren (iPhone), Battle fortsetzen, Probeabo und Standort stehen auf der Startseite, eines nach dem anderen — nie über dem Scanner oder Linas Fenster',
    lauf: async () => {
      const f = [], s = await __start({ angemeldet: true }), p = s.p; if (!(await s.hinweis())) f.push('kein Standort-Hinweis auf der Startseite'); await s.ruhig(); await s.warte(600);
      const B = { ort: 'gs-loc-permission-banner', ios: 'gs-ios-install-banner', battle: 'gs-battle-resume-banner', abo: 'gs-trial-banner' };
      const auf = (k) => p.evaluate((k) => { if (k === 'ios') { Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }); gsShowIOSInstallBanner(); }
        if (k === 'battle') { sessionStorage.setItem('gs_battle_ip', JSON.stringify({ id: 'x', role: 'challenger', questions: [{}, {}, {}], answers: [], idx: 1, ts: Date.now() })); _gsBattleMaybeOfferResume(); } if (k === 'abo') gsShowTrialEndingBanner(20); }, k);
      // Anteil der Punkte einer Fläche, an denen dieses Band liegt; -1 heisst: die Fläche ist nicht zu sehen
      const liegt = (id, wahl) => p.evaluate(([id, w]) => { const g = document.getElementById(id), e = w ? document.querySelector(w) : g; if (!g || !e || !e.getClientRects().length) return -1; const r = e.getBoundingClientRect(); let n = 0, z = 0; for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) { const t = document.elementFromPoint(r.left + r.width * i / 10, r.top + r.height * j / 10); n++; if (t && g.contains(t)) z++; } return z / n; }, [id, wahl]);
      const weg = () => p.evaluate((ids) => ids.forEach(i => { const e = document.getElementById(i); if (e) e.remove(); }), Object.values(B)), NAME = { ios: 'der iPhone-Hinweis', battle: '„Battle fortsetzen?“', abo: 'das Band zum Probeabo' };
      for (const k of ['ios', 'battle', 'abo']) {
        await weg(); await auf(k); await s.warte(650); const da = await liegt(B[k]); if (da < 0.95) f.push(NAME[k] + ' steht auf der Startseite nicht frei da (' + da.toFixed(2) + ')');
        await s.tab('scanner'); await s.warte(300); if (await p.evaluate((i) => { const e = document.getElementById(i); return !!e && e.getClientRects().length > 0; }, B[k])) f.push(NAME[k] + ' steht auch auf dem Scanner');
        await s.tab('home'); await p.evaluate(() => gsOpenLina()); await s.warte(900); const fenster = await liegt(B[k], '#gs-nl-modal .modal, #gs-nl-modal > *'); if (fenster !== 0) f.push(fenster < 0 ? 'Linas Fenster ist nicht zu sehen — der Fall misst nichts' : NAME[k] + ' liegt über Linas Fenster (' + Math.round(100 * fenster) + ' %)'); await p.evaluate(() => { try { closeModal('gs-nl-modal'); } catch (_) {} }); await s.warte(400);
        if ((await liegt(B[k])) < 0.95) f.push(NAME[k] + ' ist nach Scanner und Lina nicht wieder da');
      }
      // eines nach dem anderen: wer zuerst kam, bleibt, bis es geschlossen ist
      await weg(); await p.evaluate(() => _gsOrtHinweis(true)); for (const k of ['ios', 'battle', 'abo']) await auf(k); await s.warte(650);
      const zeigt = () => p.evaluate((ids) => Object.keys(ids).filter(k => { const e = document.getElementById(ids[k]); return !!e && e.getClientRects().length > 0; }).join(), B), folge = [await zeigt()];
      for (const wahl of ['#' + B.ort + ' button:nth-of-type(2)', '#gs-ios-banner-close', '#' + B.battle + ' button:nth-of-type(2)']) { await p.evaluate((w) => { const e = document.querySelector(w); if (e) e.click(); }, wahl); await s.warte(150); folge.push(await zeigt()); }
      if (folge.join(' → ') !== 'ort → ios → battle → abo') f.push('nicht eines nach dem anderen: ' + folge.join(' → '));
      // das Probeabo-Band geht nach zwölf Sekunden, in denen es zu sehen ist (hier zwei)
      await weg(); await p.evaluate(() => { window.GS_PROBEABO_BAND_S = 2; }); await auf('abo'); await s.tab('scanner'); await s.warte(3300); const noch = await p.evaluate((i) => !!document.getElementById(i), B.abo); await s.tab('home'); await s.warte(3300); const dann = await p.evaluate((i) => !!document.getElementById(i), B.abo);
      if (!noch) f.push('das Band zum Probeabo läuft ab, ohne dass es jemand sieht'); if (dann) f.push('das Band zum Probeabo geht nicht von selbst');
      // beim Abmelden gehen sie mit: das angefangene Battle gehört der Person
      await auf('battle'); await auf('abo'); const danach = await p.evaluate((ids) => { gsClearUserDataKeys(); return { steht: Object.keys(ids).filter(k => document.getElementById(ids[k])).join(), battle: sessionStorage.getItem('gs_battle_ip') }; }, B); if (danach.steht || danach.battle) f.push('nach dem Abmelden bleibt: ' + (danach.steht || '—') + (danach.battle ? ' · das angefangene Battle' : ''));
      await s.ctx.close();
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'drei Bänder auf der Startseite frei, auf dem Scanner weg, Linas Fenster frei · ' + folge.join(' → ') + ' · die Zeit des Probeabo-Bands läuft nur, wenn man es sieht · beim Abmelden weg' };
    },
  },""" + a)
io.open(P, 'w', encoding='utf-8').write(t); print('ok')

# contrast_check: zwei der vier Bänder hingen am <body> und standen als Ausnahme in DYN_AUS. Sie wohnen jetzt auf der Startseite und werden dort vermessen wie das zum Probeabo
P = sys.argv[1].rstrip('/') + '/scripts/contrast_check.js'; t = io.open(P, encoding='utf-8').read()
def ers(a, b):
    global t
    assert t.count(a) == 1, (t.count(a), a[:110]); t = t.replace(a, b)
ers("      _gsBattleMaybeOfferResume: 'bietet nur an, wenn eine unterbrochene Runde im Speicher liegt',\n      _gsInstallInit: 'Start-Routine (Install-Banner)',\n", "")
ers("        ['trial-banner', 'gs-trial-banner', 3, async () => { gsShowTrialEndingBanner(20); }],\n", """        ['trial-banner', 'gs-trial-banner', 3, async () => { gsShowTrialEndingBanner(20); }],
        // v33.NEUD: Beide wohnen seither auf der Startseite (_gsBand); vorher standen sie als Ausnahme in DYN_AUS und waren nie vermessen
        ['battle-band', 'gs-battle-resume-banner', 2, async () => { sessionStorage.setItem('gs_battle_ip', JSON.stringify({ id: 'x', role: 'challenger', questions: [{}, {}, {}], answers: [], idx: 1, ts: Date.now() })); _gsBattleMaybeOfferResume(); sessionStorage.removeItem('gs_battle_ip'); }],
        ['iphone-band', 'gs-ios-install-banner', 2, async () => { Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }); gsShowIOSInstallBanner(); delete navigator.userAgent; }],
""")
ers("        await p.evaluate(() => { try { switchTab('home'); } catch (_) {} try { window.scrollTo(0, 0); } catch (_) {} });\n        await p.waitForTimeout(700);   // die Eintritts-Animation des Tabs abwarten (v32.32)\n", """        // Ein Band der Startseite liegt unter jedem Fenster: Was der Durchgang davor offen liess (das Profil), muss zu sein, und es steht allein da
        await p.evaluate(() => { document.querySelectorAll('.modal-overlay.open').forEach(m => { try { closeModal(m.id); } catch (_) {} }); try { switchTab('home'); } catch (_) {} try { window.scrollTo(0, 0); } catch (_) {} const k = document.getElementById('gs-baender'); if (k) k.replaceChildren(); });
        await p.waitForTimeout(700);   // die Eintritts-Animation des Tabs abwarten (v32.32)
""")
ers("          await warte(300);\n          const r = el.getBoundingClientRect(), cs = getComputedStyle(el);", "          await warte(700);   // das Band fürs iPhone schiebt sich 0,4 s lang herein\n          const r = el.getBoundingClientRect(), cs = getComputedStyle(el);")
io.open(P, 'w', encoding='utf-8').write(t); print('ok contrast')
