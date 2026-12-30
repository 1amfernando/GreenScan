# se_fall.py <worktree> — nutzersicht_check E30: der Senioren-Modus (v33.NEUT)
import io, sys
P=sys.argv[1].rstrip('/')+'/scripts/nutzersicht_check.js'; t=io.open(P,encoding='utf-8').read()
a="\n];\n\n(async () => {\n  const br = await chromium.launch();"; assert t.count(a)==1
neu="""
  {
    // v33.NEUT: „Grössere Schrift, grössere Tasten & mehr Kontrast" verspricht die Einstellung. Gewachsen ist 1 von 561 Textstellen, und Tasten wurden nur höher: aus dem Kästchen zum
    // Abhaken ein Schlitz, aus runden Knöpfen Eier. Gemessen wird jede sichtbare Stelle zweimal, mit und ohne den Modus, auf dem Weg der Einstellung (applySenior).
    name: 'E30 · Senioren-Modus: Die Schrift wird überall grösser, keine bleibt unter 12 px, runde Knöpfe bleiben rund, Artnamen und das Menü sind ganz lesbar; aus heisst wieder wie vorher',
    lauf: async () => {
      const f = [], info = []; let ges = 0, mehr = 0;
      const war = await __seite.evaluate(() => document.body.classList.contains('senior'));
      try {
        await __seite.setViewportSize({ width: 360, height: 740 });
        await __seite.evaluate(() => {
          const sicht = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
          window.__zu = () => { document.querySelectorAll('.modal-overlay.open,.overlay-modal.open').forEach(m => { try { closeModal(m.id); } catch (_) {} }); for (const f of [closeMainMenu, closeScanHistoryFull]) try { f(); } catch (_) {} const e = document.getElementById('scan-result'); if (e && e.style.display !== 'none') gsResetScanner(); };
          window.__se = (wurzel) => {
            const o = document.querySelector(wurzel), vorn = !!o && o.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)); if (!vorn) return { n: 0, vorn };
            const text = [...o.querySelectorAll('*')].filter(e => sicht(e) && [...e.childNodes].some(n => n.nodeType === 3 && /[A-Za-zÄÖÜäöüß0-9]{2}/.test(n.data))), tasten = [...o.querySelectorAll('button')].filter(sicht);
            const lies = () => ({ s: text.map(e => parseFloat(getComputedStyle(e).fontSize)), m: tasten.map(e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }) });
            const wort = (e) => (e.getAttribute('aria-label') || e.textContent || e.className || '').trim().replace(/\\s+/g, ' ').slice(0, 24);
            applySenior(false, false); const v = lies(); applySenior(true, false); const n = lies();
            const klein = text.map((e, i) => [n.s[i], wort(e)]).filter(x => x[0] < 12), weniger = text.filter((e, i) => n.s[i] < v.s[i] - .1).length, mehr = text.filter((e, i) => n.s[i] > v.s[i] + .4 || v.s[i] >= 19).length;   // Überschriften ab 19 px dürfen bleiben
            // Fast quadratisch und klein: ein Zeichen, kein Wort. Das bleibt es auch in gross.
            const ei = tasten.map((e, i) => [v.m[i], n.m[i], wort(e)]).filter(([a, z, w], i) => !/[A-Za-z0-9]/.test(tasten[i].textContent) && Math.abs(a[0] - a[1]) <= 6 && a[0] < 60 && a[0] > 15 && z[1] > z[0] + 8).map(x => x[2] + ' ' + x[1].map(Math.round).join('×'));
            const ab = [...o.querySelectorAll('.sp-name,.sp-lat,.gs-eg-txt b,.menu-item-label,.scan-sidebtn-lbl,.gs-dp-title,.gs-dp-sub,.gs-dp-kal-heute-txt')].filter(e => sicht(e) && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth)).map(wort);
            const reihen = (e) => { const g = document.createRange(); g.selectNodeContents(e); return new Set([...g.getClientRects()].map(r => Math.round(r.top / 6))).size; }; [...o.querySelectorAll('.stat-card .sl')].filter(e => sicht(e) && reihen(e) > 1).forEach(e => ab.push(wort(e) + ' (zwei Zeilen)'));
            applySenior(false, false); const z = lies(), zurueck = z.s.every((x, i) => Math.abs(x - v.s[i]) < .1); return { vorn, n: text.length, mehr, weniger, klein, ei, ab, zurueck };
          };
        });
        const orte = [['Startseite', () => switchTab('home')], ['Pflanzen', () => switchTab('favs')], ['Garten', () => switchTab('garden')], ['Suche', () => { switchTab('search'); const i = document.getElementById('search-input'); i.value = 'knollenblätterpilz'; i.dispatchEvent(new Event('input', { bubbles: true })); }],
          ['Karte', () => switchTab('map')], ['Scanner', () => switchTab('scanner')], ['Artenblatt', () => openDetail(DB.find(x => x.name === 'Bärlauch').id), '#detail-modal'], ['Mehr', () => openMainMenu(), '#main-menu'], ['Eingrenzen', () => gsEingrenzenOeffnen(), '#detail-modal'],
          ['Glocke', () => gsOpenNotifCenter(), '#modal-notif-center'], ['Lina', () => gsOpenLina(), '#gs-nl-modal'], ['Kalender', () => gsKalenderOeffnen(), '#detail-modal'], ['Ernte', () => openErnteTracking(), '#detail-modal'], ['Notfall', () => gsNotfallOeffnen(), '#gs-nl-modal'],
          ['Gartenwissen', () => switchTab('wissen')], ['Kartei', () => { switchTab('scanner'); openScanHistoryFull('kartei'); }, '#modal-scan-history-full'], ['Verlauf', () => { switchTab('scanner'); openScanHistoryFull('liste'); }, '#modal-scan-history-full'],
          // Mit „erneut" und einer Kennung gezeigt, wird nichts gespeichert und nichts hochgeladen
          ['Scan-Ergebnis', () => { switchTab('scanner'); showScanResult({ _scanId: 'e30', name: 'Herbstzeitlose', latin: 'Colchicum autumnale', category: 'wildpflanze', confidence: 71, toxicity: 5, toxic: true, edible: false, description: 'Blüht im Herbst ohne Blätter.', season: 'Aug–Okt', habitat: 'Fettwiesen', warning: 'Alle Teile stark giftig.', diagnostic_features: ['Blätter aus dem Boden', 'Kein Knoblauchgeruch'], next_photo_hint: 'Blattbasis freilegen', alternatives: [{ name: 'Bärlauch', latin: 'Allium ursinum', confidence: 22, distinguishing_feature: 'Knoblauchgeruch', toxicity: 0, edible: true }], _shotCount: 1 }, { erneut: true }); document.getElementById('scan-result').style.display = 'block'; }, '#scan-result']];
        for (const [wo, auf, wurzel] of orte) {
          await __seite.evaluate(() => __zu()); await __seite.evaluate(auf); await __seite.waitForTimeout(700);
          const r = await __seite.evaluate((w) => __se(w), wurzel || '#app'); if (!r.vorn) { f.push(wo + ': das Fenster liegt nicht vorn'); continue; } ges += r.n; mehr += r.mehr;
          if (r.n < 8) f.push(wo + ': nur ' + r.n + ' Textstellen gefunden'); if (r.mehr < r.n * .85 - 1) f.push(wo + ': nur ' + r.mehr + ' von ' + r.n + ' Textstellen werden grösser'); if (r.weniger) f.push(wo + ': ' + r.weniger + ' werden kleiner');
          if (r.klein.length) f.push(wo + ': unter 12 px: ' + r.klein.slice(0, 3).map(x => '„' + x[1] + '" ' + x[0]).join(', ')); if (r.ei.length) f.push(wo + ': höher als breit: ' + [...new Set(r.ei)].slice(0, 3).join(', '));
          if (r.ab.length) f.push(wo + ': abgeschnitten: ' + r.ab.slice(0, 3).map(x => '„' + x + '"').join(', ')); if (!r.zurueck) f.push(wo + ': nach dem Ausschalten ist die Schrift nicht wie vorher');
        }
        // Das schmalste Telefon: Keine Taste ragt mit dem Modus hinaus, die es ohne ihn nicht tut.
        await __seite.setViewportSize({ width: 320, height: 640 });
        for (const [wo, auf, wurzel] of orte) {
          await __seite.evaluate(() => __zu()); await __seite.evaluate(auf); await __seite.waitForTimeout(350);
          const r = await __seite.evaluate((w) => { const l = [...document.querySelectorAll((w || '#app') + ' button')], leiste = (e) => { for (let v = e.parentElement; v && v !== document.body; v = v.parentElement) if (/auto|scroll/.test(getComputedStyle(v).overflowX) && v.scrollHeight <= v.clientHeight + 4) return true; return false; };
            const raus = () => l.map(e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.left < innerWidth && r.right > innerWidth + 1 && !leiste(e); }); applySenior(false, false); const v = raus(); applySenior(true, false); const n = raus(); applySenior(false, false); return l.filter((e, i) => n[i] && !v[i]).map(e => (e.getAttribute('aria-label') || e.textContent).trim().replace(/\\s+/g, ' ').slice(0, 20)); }, wurzel);
          if (r.length) f.push(wo + ' bei 320 px: ragt hinaus: ' + r.slice(0, 3).join(', '));
          const kurz = await __seite.evaluate((w) => { const l = [...document.querySelectorAll((w || '#app') + ' .gs-lina-wort,' + (w || '#app') + ' .sr2-leiste span,' + (w || '#app') + ' .ak-taste')], miss = () => l.map(e => e.getClientRects().length > 0 && e.scrollWidth > e.clientWidth + 1); applySenior(false, false); const v = miss(); applySenior(true, false); const n = miss(); applySenior(false, false); return l.filter((e, i) => n[i] && !v[i]).map(e => e.textContent.trim().slice(0, 20)); }, wurzel);
          if (kurz.length) f.push(wo + ' bei 320 px: gekürzt: ' + kurz.slice(0, 3).join(', '));
        }
        info.push(mehr + ' von ' + ges + ' Textstellen in ' + orte.length + ' Ansichten werden grösser, bei 360 px nichts abgeschnitten, bei 320 px ragt keine Taste neu hinaus und kein Wort ist neu gekürzt');
      } finally {
        await __seite.evaluate((w) => { applySenior(w, false); try { __zu(); } catch (_) {} const i = document.getElementById('search-input'); if (i) i.value = ''; try { switchTab('home'); } catch (_) {} delete window.__se; delete window.__zu; }, war);
        await __seite.setViewportSize({ width: 412, height: 915 });
      }
      return f.length ? { ok: false, warum: f.slice(0, 9).join(' · ') } : { ok: true, info: info.join(' · ') };
    },
  },"""
t=t.replace(a,neu+a); io.open(P,'w',encoding='utf-8').write(t); print('ok')

# atelier_check AT72: dieselbe Einstellung im 3D-Atelier, in der echten App (die Regeln stehen in index.html, nicht in assets/atelier)
P=sys.argv[1].rstrip('/')+'/scripts/atelier/app_faelle.js'; t=io.open(P,encoding='utf-8').read()
a="    await f1('AT55 · "; assert t.count(a)==1
t=t.replace(a,"""    await f1('AT72 · Mit dem Senioren-Modus wächst auch hier die Schrift, keine bleibt unter 12 px; auf 320 und 360 px und quer ist nichts gekürzt, runde Tasten bleiben rund, der Hinweis bei Pilzen steht ganz da; aus heisst wieder wie vorher', async (f) => {
      const { p, c } = await auf(null, { width: 360, height: 740 }); let ges = 0, mehr = 0, lagen = 0;
      for (const szene of ['baum', 'pilz']) {
        await p.evaluate(() => switchTab('wissen')); await warte(p, 500); await p.evaluate((x) => gsAtelierOeffnen(x), szene); await drin(p); await warte(p, 700);
        for (const [b, h] of [[320, 568], [360, 740], [740, 360]]) {
          await p.setViewportSize({ width: b, height: h }); await warte(p, 300);
          const r = await p.evaluate(async (pilz) => {
            const A = GSAtelier, q = (x) => document.querySelector('#gs-atelier ' + x), aus = new Set(), sicht = (e) => { const r = e.getBoundingClientRect(), g = getComputedStyle(e); return r.width > 1 && r.height > 1 && g.visibility !== 'hidden'; }; let ges = 0, mehr = 0, lagen = 0;
            const alle = () => [...document.querySelectorAll('#gs-atelier *')].filter(e => sicht(e) && [...e.childNodes].some(n => n.nodeType === 3 && /[A-Za-zÄÖÜäöüß0-9]{2}/.test(n.data))), gross = (l) => l.map(e => parseFloat(getComputedStyle(e).fontSize)), setze = async (an) => { applySenior(an, false); window.dispatchEvent(new Event('resize')); A._still(1.1); };
            const lage = async (wo, menue) => {
              lagen++; await setze(false); const l = alle(), v = gross(l); await setze(true); const n = gross(l); ges += l.length; mehr += l.filter((e, i) => n[i] > v[i] + .4 || v[i] >= 19).length;
              l.forEach((e, i) => { if (n[i] < 12) aus.add(wo + ': „' + e.textContent.trim().slice(0, 16) + '“ hat ' + n[i] + ' px'); if (n[i] < v[i] - .1) aus.add(wo + ': „' + e.textContent.trim().slice(0, 16) + '“ wird kleiner'); });
              const ru = [...document.querySelectorAll('#gs-atelier .ga-rund')].filter(sicht).find(e => Math.abs(e.offsetWidth - e.offsetHeight) > 1); if (ru) aus.add(wo + ': runde Taste ' + ru.offsetWidth + '×' + ru.offsetHeight);
              if (menue) { for (const e of document.querySelectorAll('.ga-menue .ga-mpunkt')) if (sicht(e) && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1)) aus.add('Menü: „' + e.textContent.trim().slice(0, 20) + '“ gekürzt'); }
              else {
                const bl = q('.ga-blatt').getBoundingClientRect(), k = q('.ga-karte'), kr = k.getBoundingClientRect(), tx = q('.ga-text'), ti = q('.ga-ktitel'), hi = q('.ga-hinweis'); if (bl.top < q('.ga-kopf button').getBoundingClientRect().bottom - 1) aus.add(wo + ': die Karte liegt über dem Kopf');
                if (tx.scrollHeight - tx.clientHeight > 1 && getComputedStyle(tx).overflowY !== 'visible' && !tx.classList.contains('ga-weiter')) aus.add(wo + ': der Text geht weiter, und keine Kante zeigt es'); if (ti.scrollWidth > ti.clientWidth) aus.add(wo + ': Titel „' + ti.textContent + '“ gekürzt');
                for (const e of document.querySelectorAll('#gs-atelier .ga-fuss button')) if (sicht(e) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) aus.add(wo + ': Knopf „' + e.textContent.trim() + '“ gekürzt');
                if (pilz && wo === 'Überblick') { const r = hi && hi.getBoundingClientRect(), o = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!r || !r.height || r.top < kr.top - 1 || r.bottom > kr.bottom + 1 || !(o === hi || hi.contains(o))) aus.add('der Hinweis zur Pilzkontrolle steht nicht ganz da'); }
              }
              await setze(false); if (gross(l).some((x, i) => Math.abs(x - v[i]) > .1)) aus.add(wo + ': nach dem Ausschalten ist die Schrift nicht wie vorher');
            };
            await lage('Überblick'); for (const t of A._pruef().teile.slice(0, 5)) { A._tu('teil', t.id); await lage(t.id); } A._tu('teil', null); A._tu('menue', 'haupt'); await new Promise(r => setTimeout(r, 380)); await lage('Menü', true); q('.ga-kopf button[aria-expanded]').click(); await new Promise(r => setTimeout(r, 380)); return { aus: [...aus], ges, mehr, lagen };
          }, szene === 'pilz');
          ges += r.ges; mehr += r.mehr; lagen += r.lagen; r.aus.slice(0, 3).forEach(x => f.push(szene + ' ' + b + '×' + h + ' ' + x));
        }
        await p.evaluate(() => GSAtelier.schliessen()); await p.setViewportSize({ width: 360, height: 740 }); await warte(p, 400);
      }
      if (ges < 800) f.push('nur ' + ges + ' Textstellen gemessen'); if (mehr < ges * .85) f.push('nur ' + mehr + ' von ' + ges + ' Textstellen wachsen'); await c.close(); return mehr + ' von ' + ges + ' Textstellen in ' + lagen + ' Lagen wachsen';
    });
"""+a); io.open(P,'w',encoding='utf-8').write(t); print('ok atelier')
