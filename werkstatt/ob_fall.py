# ob_fall.py <worktree> — nutzersicht_check E29: das Offline-Schild (v33.NEUO)
import io, sys
P=sys.argv[1].rstrip('/')+'/scripts/nutzersicht_check.js'; t=io.open(P,encoding='utf-8').read()
a="\n];\n\n(async () => {\n  const br = await chromium.launch();"; assert t.count(a)==1
neu="""
  {
    // v33.NEUO: Das Schild „Offline" / „N offen" klebte fest oben rechts über allem: auf der Glocke und dem Menü, in Lina auf „+ Neu" und dem ✕. Dahinter stand ein Fenster mit
    // „Pending Sync", „Service Worker" und einer „Letzten Sync", die in Wahrheit der letzte Rezepte-Abruf war. Die Lage (Netz, Warteschlange) ist gestellt, der Weg ist der echte.
    name: 'E29 · Ohne Netz oder mit offenen Einträgen: Das Schild steht in der Kopfleiste, kein Knopf liegt darunter, auch in Lina nicht; sein Fenster und die Einstellungen sagen, was stimmt',
    lauf: async () => {
      const f = [], info = [];
      // Ein Fenster, das ein früherer Fall offen liess, braucht 200 ms, bis es weg ist (closeModal blendet aus) — sofort gemessen, „verdeckt" es jeden Knopf.
      await __seite.evaluate(() => { document.querySelectorAll('.modal-overlay.open,.overlay-modal.open').forEach(m => { try { closeModal(m.id); } catch (_) {} }); try { switchTab('home'); } catch (_) {} });
      await __seite.waitForFunction(() => ![...document.querySelectorAll('.modal-overlay,.overlay-modal')].some(m => m.getClientRects().length), null, { timeout: 8000 });
      await __seite.evaluate(() => {
        let an = true, offen = 0; const M = window.__ob = { zaehl: window.gsCountOfflineQueue, li: window.sbIsLoggedIn, ts: localStorage.getItem('gs_last_sync_ts') }, warte = (ms) => new Promise(r => setTimeout(r, ms));
        Object.defineProperty(navigator, 'onLine', { get: () => an, configurable: true }); window.gsCountOfflineQueue = async () => offen;
        M.lage = async (a, n) => { an = a; offen = n; await gsBadgeRefresh(); };
        // An neun Punkten jedes Knopfs: wer liegt obenauf?
        M.frei = (sel) => [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); let von = ''; for (let i = 1; i < 4; i++) for (let j = 1; j < 4; j++) { const o = document.elementFromPoint(r.left + r.width * i / 4, r.top + r.height * j / 4); if (!o || !(e.contains(o) || o.contains(e))) von = (o && (o.id || o.className || o.tagName)) || '?'; } return { was: e.getAttribute('aria-label') || e.textContent.trim(), von: String(von).slice(0, 30) }; });
        const zahl = (s) => (s.match(/[\\d.]+/g) || []).map(Number), hell = (c) => { const [r, g, b] = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
        M.schild = () => { const b = document.getElementById('gs-status-badge'); if (!b || !b.getClientRects().length) return null; const q = b.getBoundingClientRect(), h = document.querySelector('.topbar h1').getBoundingClientRect(), w = b.lastElementChild.getBoundingClientRect(), s = getComputedStyle(b), g = zahl(s.backgroundColor);
          return { text: b.textContent.trim(), ganz: w.top >= q.top - 1 && w.bottom <= q.bottom + 1 && w.right <= q.right + 1, b: q.width, h: q.height, imBild: q.left >= 0 && q.right <= innerWidth && q.top >= 0, name: q.left < h.right + 2, leiste: document.querySelector('.topbar').scrollWidth <= innerWidth, deck: g.length < 4 || g[3] === 1, kontrast: 1.05 / (hell(g.slice(0, 3)) + .05) }; };
        M.fenster = async () => { document.getElementById('gs-status-badge').click(); await warte(120); const m = document.getElementById('gs-conn-detail'), t = m ? m.innerText.replace(/\\s+/g, ' ') : ''; if (m) m.remove(); return t; };
      });
      try {
        for (const w of [320, 360, 412]) {
          await __seite.setViewportSize({ width: w, height: 740 });
          for (const [wort, an, n] of [['Offline', false, 0], ['1 offen', true, 1], ['12 offen', true, 12]]) {
            const r = await __seite.evaluate(async ([a, n]) => { await __ob.lage(a, n); return { s: __ob.schild(), k: __ob.frei('.topbar button') }; }, [an, n]), wo = w + ' px, „' + wort + '": ';
            if (!r.s) { f.push(wo + 'kein Schild'); continue; }
            if (r.s.text.indexOf(wort) < 0) f.push(wo + 'auf dem Schild steht „' + r.s.text + '"'); if (w > 320 && !r.s.ganz) f.push(wo + 'das Wort ist nicht zu sehen');
            if (r.s.b < 26 || r.s.h < 24 || !r.s.imBild) f.push(wo + Math.round(r.s.b) + '×' + Math.round(r.s.h) + ' px, im Bild: ' + r.s.imBild); if (r.s.name) f.push(wo + 'liegt auf dem Namen der App'); if (!r.s.leiste) f.push(wo + 'die Kopfleiste ist breiter als der Bildschirm');
            if (!r.s.deck || r.s.kontrast < 4.5) f.push(wo + 'Kontrast ' + r.s.kontrast.toFixed(2) + (r.s.deck ? '' : ', Fläche durchsichtig'));
            const zu = r.k.filter(x => x.von); if (zu.length || r.k.length < 3) f.push(wo + (zu.map(x => '„' + x.was + '" verdeckt von ' + x.von).join(', ') || 'nur ' + r.k.length + ' Knöpfe in der Kopfleiste')); }
          const ruhig = await __seite.evaluate(async () => { await __ob.lage(true, 0); return __ob.schild(); }); if (ruhig) f.push(w + ' px: mit Netz und ohne offene Einträge steht trotzdem ein Schild da');
        }
        await __seite.setViewportSize({ width: 360, height: 740 });
        const lina = await __seite.evaluate(async () => { await __ob.lage(false, 3); gsOpenLina(); await new Promise(r => setTimeout(r, 700)); const k = __ob.frei('#gs-nl-modal .modal-close-btn, #gs-nl-body button').filter(x => /neu|schliess|verlauf|×|✕/i.test(x.was)); try { closeModal('gs-nl-modal'); } catch (_) {} return k; });
        if (lina.length < 2) f.push('Lina: nur ' + lina.length + ' Knöpfe im Kopf gefunden'); lina.filter(x => x.von).forEach(x => f.push('in Lina: „' + x.was + '" verdeckt von ' + x.von));
        // Das Fenster dahinter: angemeldet ohne Netz, dann mit Netz, dann abgemeldet
        const t = await __seite.evaluate(async () => { const jetzt = Date.now(); localStorage.setItem('gs_last_sync_ts', String(jetzt)); window.sbIsLoggedIn = () => true; await __ob.lage(false, 3); const ohne = await __ob.fenster(), zeile = gsSyncStatusText(); await __ob.lage(true, 1); const mit = await __ob.fenster(); window.sbIsLoggedIn = () => false; await __ob.lage(false, 3); const ab = gsSyncStatusText(); return { ohne, mit, zeile, ab, abruf: new Date(jetzt).toLocaleString(gsLocale()) }; });
        if (!/3 Einträge/.test(t.ohne) || !/1 Eintrag(?!e)/.test(t.mit)) f.push('im Fenster fehlt die Zahl der wartenden Einträge: „' + t.ohne.slice(0, 160) + '"');
        [t.ohne, t.mit].forEach(x => { const j = x.match(/Pending|Service Worker|sync(en|t)\\b/i); if (j) f.push('im Fenster steht „' + j[0] + '"'); if (x.indexOf(t.abruf) >= 0) f.push('das Fenster nennt den letzten Rezepte-Abruf als Abgleich'); });
        if (/Nicht eingeloggt/.test(t.ohne) || !/Offline/.test(t.zeile)) f.push('angemeldet, ohne Netz: „' + t.zeile + '"'); if (!/Nicht eingeloggt/.test(t.ab)) f.push('abgemeldet: „' + t.ab + '"');
        const fr = await __seite.evaluate(async () => { const alt = window._gsSatz; window._gsSatz = (v, ...w) => 'FR:' + alt(v, ...w); try { await __ob.lage(true, 4); return __ob.schild().text; } finally { window._gsSatz = alt; } }); if (!/FR:4 offen/.test(fr)) f.push('das Schild geht nicht durch die Übersetzung: „' + fr + '"');
        info.push('drei Breiten, drei Lagen, jeder Knopf frei · ' + t.zeile);
      } finally {
        await __seite.setViewportSize({ width: 412, height: 915 });
        await __seite.evaluate(async () => { const M = __ob; window.gsCountOfflineQueue = M.zaehl; window.sbIsLoggedIn = M.li; delete navigator.onLine; if (M.ts === null) localStorage.removeItem('gs_last_sync_ts'); else localStorage.setItem('gs_last_sync_ts', M.ts); const m = document.getElementById('gs-conn-detail'); if (m) m.remove(); await gsBadgeRefresh(); delete window.__ob; });
      }
      return f.length ? { ok: false, warum: f.slice(0, 9).join(' · ') } : { ok: true, info: info.join(' · ') };
    },
  },"""
t=t.replace(a,neu+a); io.open(P,'w',encoding='utf-8').write(t); print('ok')
# contrast_check: das Fenster hinter dem Schild wird vermessen, und ensureBadge hängt nichts mehr an den <body>
P=sys.argv[1].rstrip('/')+'/scripts/contrast_check.js'; t=io.open(P,encoding='utf-8').read()
a="      ensureBadge: 'Hilfsfunktion des Status-Abzeichens, kein Dialog',\n"; assert t.count(a)==1; t=t.replace(a,'')
a="      ['eingabe', () => {\n        gsPromptModal("; assert t.count(a)==1
t=t.replace(a,"""      // v33.NEUO: das Fenster hinter dem Offline-Schild — es haengt am <body> und war nie vermessen.
      ['verbindung', async () => {
        await gsShowConnDetail();
        const w = document.getElementById('gs-conn-detail');
        if (!w || !w.firstElementChild || !/Wartet aufs Hochladen/.test(w.textContent)) throw new Error('verbindung: das Fenster steht nicht da');
        return w.firstElementChild;
      }],
"""+a)
io.open(P,'w',encoding='utf-8').write(t); print('ok contrast')
