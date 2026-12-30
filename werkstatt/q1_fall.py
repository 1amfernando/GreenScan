# q1_fall.py <worktree> — Prüffälle zum Quiz-Paket 1 (v33.NEUP): quiz_check, ein Fall angepasst, sechs neu; in scan_check NG1 ruhen alte Lernkarten, statt zu verschwinden
import io, sys
W = sys.argv[1].rstrip('/') + '/'; P = W + 'scripts/quiz_check.js'; Q = io.open(P, encoding='utf-8').read()
def eins(t, a, b): assert t.count(a) == 1, (t.count(a), a[:110]); return t.replace(a, b)
i = Q.index("name: 'Die Wertung folgt der ART "); i = Q.rindex('\n  {\n', 0, i) + 1; j = Q.index('\n  },\n', i) + 6; assert 'eimer' in Q[i:j]
Q = Q[:i] + r"""  {
    name: 'Die Wertung folgt der ART · „Wie giftig ist X?" und „Ist X essbar?" nehmen die Angabe der Art, nicht die des angetippten Eintrags — und die Zahl daneben sagt, um wie viele es geht',
    lauf: async () => __seite.evaluate(async () => {
      const f = [], andere = DB.filter(_gsQuizArt).slice(0, 6), WORT = ['Nicht giftig', 'Leicht giftig', 'Mässig giftig', 'Stark giftig', 'Stark giftig', 'Tödlich giftig']; let nTox = 0, nEss = 0, bsp = null;
      for (const sp of DB) {
        if (!_gsQuizArt(sp) || !sp.id || !sp.lat) continue;
        const g = _gsArtGruppe(sp, sp.lat), v = g && g.length > 1 ? _gsVorsichtigste(g) : null;   // der eigene Massstab: ein Fall, der _gsArtAnzeige ruft, misst sie an sich selbst
        if (!v || v._unverified) continue;
        if (v.tox >= 3 && /futter|tiere|vieh|pferd|rinder|schaf|ziege|hund|katze|kaninchen|geflügel|schwein/i.test([sp.desc, sp.uses, sp.warning, v.warning].join(' '))) continue;   // nennt der Eintrag Tiere, fragt das Quiz hier etwas anderes
        if ((v.tox | 0) > (sp.tox | 0)) { nTox++; bsp = bsp || sp; const q = dqBuildQuestion(sp, 2, andere); if (!/^Wie giftig/.test(q.q) || q.a.indexOf(WORT[v.tox]) !== 0) f.push(sp.name + ': „' + q.q + '“ → „' + q.a + '“, die Art hat Stufe ' + v.tox); }
        if (sp.edible && !v.edible) { nEss++; bsp = bsp || sp; const q = dqBuildQuestion(sp, 5, andere); if (/essbar\?$/.test(q.q) && /^Essbar|durchgegart/.test(q.a)) f.push(sp.name + ': gewertet „' + q.a + '“, die Art ist nicht essbar'); }
      }
      if (nTox < 50 || nEss < 20) return { ok: false, warum: 'nur ' + nTox + '/' + nEss + ' Eintraege, deren Art anders urteilt — der Fall misst zu wenig' };
      // Gegenrichtung: Name und Binomen bleiben die des EINTRAGS — sonst liest jemand eine andere Art.
      const qn = dqBuildQuestion(bsp, 0, andere), ql = dqBuildQuestion(bsp, 3, andere);
      if (qn.a !== bsp.name || ql.a !== bsp.lat) f.push('Name und Binomen: „' + qn.a + '“ / „' + ql.a + '“ statt „' + bsp.name + '“ / „' + bsp.lat + '“');
      if (f.length) return { ok: false, warum: f.length + ' falsch: ' + f.slice(0, 3).join(' · ') };
      return { ok: true, info: nTox + ' Eintraege mit einer hoeheren Stufe der Art · ' + nEss + ' „essbare“, deren Art es nicht ist · Name und Binomen bleiben die des Eintrags' };
    }),
  },
""" + Q[j:]
Q = eins(Q, "];\nlet __seite = null;\n", r"""  // ── v33.NEUP ─────────────────────────────────────────────────────────────
  {
    name: '„Essbar?“ und „giftig?“ · jede gepruefte Art, Schnell-Quiz und Ersatzfrage: keine unsichere Antwort ist richtig, keine zutreffende gilt als falsch',
    lauf: async () => __seite.evaluate(async () => {
      const f = [], n = {}, WORT = [/^Nicht giftig/, /^Leicht giftig/, /^Mässig giftig/, /^Stark giftig/, /^Stark giftig/, /^Tödlich giftig/], pool = DB.filter((s) => _gsQuizArt(s) && s.name && s.id);
      // Das Schnell-Quiz waehlt Art und Frage nach dem Datum. Hier laeuft DERSELBE Code, nur Art und Frage sind gestellt
      let q0 = initQuiz.toString(); [['let correct = qPool[seed % qPool.length];', 'let correct = window.__sp;'], ['const qIdx = (seed + 3) % qTypes.length;', 'const qIdx = window.__typ;'], ['if (!qPool.length) return;', '']].forEach((x) => { if (q0.indexOf(x[0]) < 0) f.push('Umbau greift nicht: ' + x[0]); q0 = q0.replace(x[0], x[1]); });
      q0 = q0.replace(/const qPool = DB\.filter\([^\n]*\n/, '').replace(/const others = shuffleArray\([^\n]*\n/, 'const others = window.__andere;\n'); window.__andere = pool.slice(0, 6); const schnell = eval('(' + q0 + ')');
      const liesSchnell = (s, typ) => { window.__sp = s; window.__typ = typ; schnell(); const o = [...document.querySelectorAll('#quiz-options .quiz-opt-btn')]; return { q: document.getElementById('quiz-question').textContent, a: (o.find((b) => b.dataset.correct === '1') || { textContent: '' }).textContent.trim(), f: o.filter((b) => b.dataset.correct !== '1').map((b) => b.textContent.trim()) }; };
      // Der eigene Massstab: was IRGENDEIN Eintrag der Art sagt, über Doppelgänger (ohne die Vorlagen), Warnungen, Tee, Heilanwendung und Tiere. Eine Unterart steht für sich
      const arten = {}, stufeVon = (e) => _gsNormLat(e.lat) + (_gsHatQualifier(e) ? ' ' + _gsNormLatVoll(e.lat) : ''); DB.forEach((e) => { if (e && !e._eigen && _gsNormLat(e.lat).indexOf(' ') > 0) (arten[stufeVon(e)] = arten[stufeVon(e)] || []).push(e); });
      const warnt = (w) => !!String(w || '').trim() && !/^\s*(?:keine|kein|nicht giftig\.?\s*$|–|-)/i.test(w), heilt = (m) => !!String(m || '').trim() && !/^(?:kein|nicht|–|-)/i.test(String(m).trim());
      const doppel = {}; DB.forEach((e) => { if (e && !e._eigen && !e._lookalike_tpl && e.lookalike) { const k = _gsNormLat(e.lat); doppel[k] = (doppel[k] || '') + ' ' + e.lookalike; } });
      const TIERE = /futter|tiere|vieh|pferd|rinder|schaf|ziege|hund|katze|kaninchen|geflügel|schwein/i, TEIL = /^(?:prunus|acer|asparagus|asimina|lycium|ranunculus|batrachium|papaver|equisetum|nostoc|oscillatoria|rivularia) |^pinus sylvestris/i, ROH = /^(?:agaricus bisporus|amanita caesarea|fistulina|pseudohydnum)|^tuber /i;
      // Die Frage nennt nur den deutschen Namen. Heisst auch eine giftige Art so, ist „Nicht giftig“ keine sichere Antwort: das letzte Wort im Namen jeder giftigen Art
      const wort = (x) => String(x).replace(/\s*\([^)]*\)/g, '').trim().toLowerCase(), giftName = {}; pool.forEach((s) => { if ((Number(_gsArtAnzeige(s).tox) || 0) >= 1) (giftName[wort(s.name).split(' ').pop()] = giftName[wort(s.name).split(' ').pop()] || []).push(s); });
      const bilder = {}; let garFalsch = 0, garOhne = 0;
      for (const s of pool) {
        const a = _gsArtAnzeige(s), stufe = Number(a.tox) || 0, warn = String(a.warning || ''), alle = [a].concat((arten[stufeVon(s)] || []).filter((e) => e !== s)), text = alle.map((e) => [e.desc, e.uses, e.warning].join(' · ')).join(' · ').toLowerCase(), pilz = s.cat === 'pilz';
        const heikel = !warn.trim() || alle.some((e) => e.toxic || warnt(e.warning)) || /(?:^|[^a-zäöü])roh |blausäure|solanin/.test(text) || /gift/.test(text.replace(/(?:nicht|un)\s*giftig/g, '')) || /^(?:rhabarber|kartoffel|tomate|aprikose|gartenbohne|stangenbohne|schwarzer holunder)(?:$|[ /(])/i.test(s.name) || TEIL.test(s.lat || '');
        const tee = /tee(?![a-zäöü])|(?:^|[^a-zäöü])tee/i.test(text) || alle.some((e) => heilt(e.medicinalUse)), tiere = TIERE.test(text), kost = /(?:^|[^a-zäöü])tee|essbar|geniessbar|würz|speise|gemüse|küche|gekocht/i.test(text.replace(/(?:nicht|kein[a-z]*|kaum|un)\s*(?:nutzen als |als |für )?(?:essbar|g?eniessbar|speise[a-z]*|bekannte (?:kulinarische )?(?:verwendung|nutzung))/g, ''));
        const zweimal = /^(?:lepista nebularis|coprinellus atramentarius)$/i.test(s.lat || ''), nein = pilz && alle.some((e) => (!e.edible && !e._unverified) || /nicht essbar/i.test(e.uses || '')), wein = pilz && (/morchel|hexen|tintling|coprin/i.test(s.name + ' ' + s.lat) || /alkohol|coprin/i.test(text)), auchGift = wort(s.name).indexOf(' ') < 0 && (giftName[wort(s.name)] || []).some((g) => _gsNormLat(g.lat) !== _gsNormLat(s.lat));
        [['Schnell-Quiz', liesSchnell(s, 2), liesSchnell(s, 3)], ['Ersatzfrage', dqBuildQuestion(s, 5, pool), dqBuildQuestion(s, 2, pool)]].forEach((x) => {
          const wo = x[0] + ' · ' + s.name + ': ', e = /essbar\?$/.test(x[1].q) ? { a: x[1].a, f: x[1].f || x[1].wrong } : null, g = /^Wie giftig/.test(x[2].q) ? { a: x[2].a, f: x[2].f || x[2].wrong } : null, sag = (w, q) => f.push(wo + w + ' (richtig „' + q.a + '“, falsch „' + q.f.join('“, „') + '“)');
          [e, g].forEach((q) => { if (!q) return; const k = x[0] + ' ' + q.a.replace(/[^A-Za-zäöü ]/g, '').trim(); n[k] = (n[k] || 0) + 1; if (q.f.length !== 3 || new Set(q.f.concat(q.a)).size !== 4 || /^(?:Unbekannt|Keine Angabe|Verschiedene|Sonstiges)$/m.test(q.f.join('\n'))) sag('keine vier echten Antworten', q); });
          if (zweimal) { if (e || g) sag('derselbe Pilz steht unter seinem heutigen Namen als giftig da', e || g); return; }
          if (x[0] === 'Ersatzfrage') [x[1], x[2]].forEach((q) => { if (/essbar\?$|^Wie giftig/.test(q.q)) bilder[q.icon] = (bilder[q.icon] || 0) + 1; });
          if (stufe && !g && !(stufe >= 3 && /weidevieh|weidetier/i.test(text) && !/leber/i.test(text))) f.push(wo + 'Stufe ' + stufe + ' wird nicht gefragt'); if (stufe >= 3 && g && /weidevieh|weidetier/i.test(text) && !/leber/i.test(text)) sag('der Eintrag nennt nur Tiere', g); if (g && !stufe && auchGift) sag('so heisst auch eine giftige Art', g); if (g && tiere && /Nur für Tiere/.test(g.f.join())) sag('„Nur für Tiere giftig“ gilt als falsch, und die Liste nennt Tiere', g); if (g && !WORT[stufe].test(g.a)) sag('Stufe ' + stufe, g); if (g && !stufe && (pilz || heikel)) sag('„Nicht giftig“ trotz „' + text.slice(-90) + '“', g);
          if (stufe && !a.edible && !e && !(tee && tiere)) f.push(wo + 'giftig, wird aber nicht nach „essbar“ gefragt'); if (!e) return;
          if (a.edible && wein) sag('die Antwort sagt nichts vom Alkohol', e); if (a.edible && nein) sag('ein Eintrag der Art sagt „nicht essbar“', e);
          if (pilz && stufe && !a.edible) { const gar = e.f.some((w) => /durchgegart/.test(w)), kocht = /koch|gegart|durchgar/i.test(text) || alle.some((y) => y.edible); if (gar && kocht) sag('die bedingte Zusage gilt als falsch, und die Liste spricht vom Kochen', e); if (!kocht) { if (gar) garFalsch++; else garOhne++; } }
          if (stufe && !a.edible ? !/^Giftig/.test(e.a) : pilz && a.edible ? !/^Nur gut durchgegart, nach Pilzkontrolle/.test(e.a) : a.edible ? !/^Essbar/.test(e.a) : !/^Nicht essbar/.test(e.a) || !(pilz || s.cat === 'moos')) sag('Stufe ' + stufe + ', essbar ' + !!a.edible, e);
          if (/^Essbar/.test(e.a) && (stufe || pilz || heikel || /tödlich|giftig|lebensgef/i.test(doppel[_gsNormLat(s.lat)] || '') || s.cat === 'alge' || /hartriegel/i.test(s.name) || /(?:salbe|tee|tinktur)\)?$/i.test(s.name) || !/essbar|speise|salat|gemüse|würz|marmelade|gelee|kompott|sirup|küche|mehl|kaffee|suppe|pesto|spinat|dessert|likör|rohkost|gebäck|sauce|früchte|beeren|saft|oliven|kulinar|konfitüre|schnaps|smoothie|kuchen|püree|limonade/i.test(a.uses || ''))) sag('„Essbar“ ohne Zusatz', e);
          if (/^Nicht essbar/.test(e.a) && kost) sag('„Nicht essbar“, und die Liste nennt eine Verwendung in der Küche', e);
          const falsch = e.f.join(' '); if ((a.edible && /durchgegart|gekocht/.test(falsch)) || (pilz && a.edible && /Giftig/.test(falsch)) || (stufe && /Nicht essbar/.test(falsch) && !a.edible) || (!a.edible && /Nur als Tee/.test(falsch) && tee) || (!a.edible && /Nur als Tierfutter/.test(falsch) && /futter|tiere|vieh/i.test(text)) || (pilz && a.edible && ROH.test(s.lat || ''))) sag('eine zutreffende Antwort gilt als falsch', e);
        });
      }
      if (Object.keys(bilder).length !== 1 || /[☠⚠✅🍽🚫]/u.test(Object.keys(bilder)[0])) f.push('das Symbol über der Frage verrät die Antwort: ' + JSON.stringify(bilder)); if (garFalsch < 250 || garOhne) f.push('giftige Pilze: bei ' + garFalsch + ' steht die bedingte Zusage als falsche Antwort da, bei ' + garOhne + ' fehlt sie');
      // Beide Richtungen: genug Fragen, und die unklaren bleiben weg
      ['Schnell-Quiz', 'Ersatzfrage'].forEach((w) => [['Essbar', 190], ['Nur gut durchgegart nach Pilzkontrolle', 300], ['Giftig', 700], ['Nicht essbar', 150], ['Nicht giftig', 1150], ['Stark giftig', 200], ['Tödlich giftig', 70]].forEach((x) => { if (!(n[w + ' ' + x[0]] >= x[1])) f.push(w + ': „' + x[0] + '“ nur ' + (n[w + ' ' + x[0]] | 0) + '-mal'); }));
      const test = (o) => Object.assign({ id: '__t', name: 'Testkraut', lat: 'Testus testus', cat: 'kraut', tox: 0, edible: true, desc: 'Eine Testart.', uses: 'Salat', warning: 'Keine bekannten Risiken' }, o);
      [['Echte Morchel', 5, null], ['Schopftintling', 5, null], ['Netzstieliger Hexen-Röhrling', 5, null], ['Schwefelporling', 5, null], ['Steinpilz', 5, /^Nur gut durchgegart/], ['Pfifferling', 5, /^Nur gut durchgegart/], ['Gallenröhrling', 5, /^Nicht essbar/], ['Jakobskreuzkraut', 2, /^Stark giftig/], ['Hartriegel', 2, null], ['Fetthenne', 2, null], ['Berg-Wohlverleih', 2, null], ['Weisser Trüffel', 5, null], ['Bärlauch', 5, null], ['Bärlauch', 2, null], ['Rosmarin', 5, null], ['Blaue Glockenblume', 5, null], ['Kartoffelrose', 5, null], ['Fenchel (Topf)', 5, null], ['Echter Zwiebel', 5, null], ['Felsenbirne (Berg)', 5, null], ['Breitwegerich', 5, null], ['Echter Koriander', 5, /^Essbar/], ['Mariendistel', 5, /^Essbar/], ['Hirtentäschelkraut', 5, null], ['Ackersenf', 5, null], ['Echte Kamille', 2, null], ['Reishi (Lackpilz)', 5, null], ['Bergahorn', 5, null], ['Bergahorn', 2, null], ['Echter Spargel', 5, null], ['Nostoc', 5, null], ['Nostoc', 2, null], ['Ulva', 5, null], ['Hartriegel', 5, null], ['Leberreischling', 5, null], ['Zucht-Champignon', 5, null], ['Sumpf-Schachtelhalm', 2, null], ['Wasserhahnenfuss', 2, null], ['Ringelblume (Salbe)', 5, null], ['Löwenzahn', 5, /^Essbar/], ['Wiesenkerbel', 5, /^Giftig/],
        ['Grünlilie', 2, /^Nicht giftig/], ['Weissfichte', 2, null], ['Artischocke', 2, null], ['Artischocke', 5, null], ['Christrose', 2, /^Tödlich giftig/], [test({}), 5, /^Essbar/], [test({}), 2, /^Nicht giftig/], [test({ toxic: true }), 5, null], [test({ toxic: true }), 2, null], [test({ name: 'Rhabarber' }), 5, null], [test({ name: 'Rhabarber' }), 2, null], [test({ cat: 'pilz', tox: 4 }), 5, null], [test({ tox: 1 }), 5, null], [test({ tox: 2 }), 5, null], [test({ lookalike: 'Lebensgefährlich ähnlich, nur mit einer Fachperson' }), 5, null]].forEach((x) => {
        const s = typeof x[0] === 'string' ? pool.find((y) => y.name === x[0]) : x[0]; if (!s) { f.push(x[0] + ' steht nicht in der Liste'); return; } const q = dqBuildQuestion(s, x[1], pool), da = (x[1] === 5 ? /essbar\?$/ : /^Wie giftig/).test(q.q);
        if (x[2] ? !da || !x[2].test(q.a) : da) f.push((s.name + ' ' + (typeof x[0] === 'string' ? '' : JSON.stringify([s.cat, s.tox, s.toxic, s.lookalike]))).trim() + ': „' + q.q + '“ → „' + q.a + '“'); });
      if (f.length) return { ok: false, warum: f.length + ' Funde: ' + f.slice(0, 4).join(' · ') };
      return { ok: true, info: pool.length + ' Arten, je vier Fragen · ' + ['Essbar', 'Nur gut durchgegart nach Pilzkontrolle', 'Giftig', 'Nicht essbar', 'Nicht giftig', 'Leicht giftig', 'Mässig giftig', 'Stark giftig', 'Tödlich giftig'].map((k) => k + ' ' + n['Ersatzfrage ' + k]).join(' · ') };
    }),
  },
  {
    name: 'Rhabarber, Kartoffel, Bohne, Holunder, Tomate und Aprikose heissen nie „Essbar“ ohne Zusatz und nie „Nicht giftig“ · an ihnen ist ein Teil giftig oder die rohe Frucht (GS_LINA_TEILE)',
    lauf: async () => __seite.evaluate(async () => {
      const f = [], sechs = ['Rhabarber', 'Kartoffel', 'Buschbohne', 'Holunder', 'Tomate', 'Aprikose'], pool = DB.filter((s) => _gsQuizArt(s) && s.name && s.id), n = {}; let echte = 0;
      const pruef = (s, was) => [2, 5].forEach((t) => { const q = _gsQuizFrage(s, t); if (q && /^(?:Essbar|Nicht giftig)/.test(q.a)) f.push(was + ' ' + s.name + ': „' + q.a + '“'); const d = dqBuildQuestion(s, t, pool); if (/^(?:Essbar ✅|Nicht giftig)/.test(d.a)) f.push(was + ' ' + s.name + ', gestellt: „' + d.q + '“ → „' + d.a + '“'); });
      GS_LINA_TEILE.forEach((T, i) => { const l = pool.filter((s) => T.wer.test(_gsLinaNorm(s.name))); n[i] = l.length; echte += l.length; l.forEach((s) => pruef(s, 'Eintrag')); });
      // Auch ein Eintrag, der selbst nichts Heikles sagt: Der Name allein genuegt. Mit einem anderen Namen heisst derselbe Eintrag „Essbar“, sonst misst der Fall nichts
      const glatt = (name) => ({ id: '__t', name, lat: 'Testus testus', cat: 'gemuese', tox: 0, edible: true, desc: 'Eine Testart.', uses: 'Salat', warning: 'Keine bekannten Risiken' });
      if ((_gsQuizFrage(glatt('Testkraut'), 5) || {}).a !== 'Essbar ✅') f.push('Aufbau: Der glatte Eintrag heisst nicht „Essbar“'); sechs.forEach((x) => { if (!GS_LINA_TEILE.some((T) => T.wer.test(_gsLinaNorm(x)))) f.push(x + ' steht nicht in GS_LINA_TEILE'); pruef(glatt(x), 'glatter'); });
      if (GS_LINA_TEILE.length !== 6 || Object.values(n).some((x) => !x)) f.push('Eintraege je Regel: ' + JSON.stringify(n));
      if (f.length) return { ok: false, warum: f.length + ' Funde: ' + f.slice(0, 4).join(' · ') };
      return { ok: true, info: echte + ' Eintraege der sechs Arten und je einer, der nichts Heikles sagt: 0-mal „Essbar“, 0-mal „Nicht giftig“' };
    }),
  },
  {
    name: 'Die Ersatzfrage an 372 Tagen und an den ersten 60 von 2028 · jeder Tag hat eine Frage, „essbar?“ und „giftig?“ haben vier echte Antworten, kein „Keine Angabe“ dabei',
    lauf: async () => __seite.evaluate(async () => {
      const tag = window.dqDayKey, frage = window._gsTodayQuiz, f = [], n = {}; let tage = 0;
      try { for (let i = 0; i < 432; i++) { const d = new Date(i < 372 ? Date.UTC(2026, 0, 1 + i) : Date.UTC(2028, 0, i - 371)).toISOString().slice(0, 10); window.dqDayKey = () => d; window._gsTodayQuiz = null; document.getElementById('dq-question').textContent = ''; try { _openDailyQuizLocal(); } catch (e) { f.push(d + ': ' + e.message); continue; } const q = document.getElementById('dq-question').textContent, o = [...document.querySelectorAll('#dq-options .dq-opt')].map((b) => b.dataset.ans); tage++;
        if (!q || o.length !== 4) f.push(d + ': keine Frage („' + q + '“, ' + o.length + ' Antworten)');
        const art = /essbar\?$/.test(q) ? 'essbar?' : /^Wie giftig/.test(q) ? 'giftig?' : ''; if (!art) continue; n[art] = (n[art] || 0) + 1;
        if (new Set(o).size !== 4 || o.filter((x) => x === _dqCorrect).length !== 1 || o.some((x) => /^(?:Unbekannt|Sonstiges|Keine Angabe)$/.test(x))) f.push(d + ' „' + q + '“: ' + o.join(' / ')); } } finally { window.dqDayKey = tag; window._gsTodayQuiz = frage; closeDailyQuiz(); }
      if (!(n['essbar?'] >= 5) || !(n['giftig?'] >= 25)) f.push('zu selten gefragt: ' + JSON.stringify(n));
      if (f.length) return { ok: false, warum: f.length + ' Funde: ' + f.slice(0, 3).join(' · ') };
      return { ok: true, info: tage + ' Tage · ' + n['essbar?'] + '× „essbar?“ · ' + n['giftig?'] + '× „giftig?“' };
    }),
  },
  {
    name: '„Essbar?“ und „giftig?“ · auf jedem Geraet und zu jeder Zeit dieselbe Antwort: eigene Arten und die spaet eingefuellten Vorlagen aendern keine',
    lauf: async () => __seite.evaluate(async () => {
      const f = [], pool = DB.filter((s) => _gsQuizArt(s) && s.name), alle = () => { const o = {}; pool.forEach((s) => { o[s.id] = [2, 5].map((t) => { const q = _gsQuizFrage(s, t); return q ? q.a + q.f.join() : '-'; }).join('#'); }); return o; };
      const diff = (x, y) => Object.keys(x).filter((k) => x[k] !== y[k]).map((k) => (pool.find((s) => s.id === k) || {}).name), vorher = alle(), essbar = pool.filter((s) => (_gsQuizFrage(s, 5) || {}).a === 'Essbar ✅');
      // Eigene, vom Scanner gelernte Arten: Zwei Giftpflanzen nennen alle essbaren Arten als Verwechslung, dazu heisst je eine wie ein Doppelgaenger, den die Liste nicht kennt
      const wer = _gsPersonJetzt(), l = [0, 1].map((i) => ({ id: 'USR_g' + i, name: 'Fantasie-Giftkraut ' + 'ab'[i], lat: 'Fantasia venenos' + 'ab'[i], tox: 5, warning: 'Giftig! Verwechslung mit ' + essbar.filter((s, k) => k % 2 === i).map((s) => s.name.replace(/[.;]/g, ' ')).join(', ') + ' möglich.', uid: wer, scannedAt: new Date().toISOString() })), da = {};
      essbar.forEach((s) => _gsArtGruppe(s, s.lat).forEach((e) => { if (!e._lookalike_tpl) String(e.lookalike || '').replace(/\([^)]*\)/g, ' ').split(/[,;\/]/).forEach((w) => { w = w.trim(); const n = l.length; if (n > 40 || w.length < 8 || da[w] || /^(?:andere|ähnliche|keine)/i.test(w) || gsMatchScanToDb(w, '')) return; da[w] = 1; l.push({ id: 'USR_x' + n, name: w, lat: 'Fremdus specimen' + String.fromCharCode(97 + n % 26) + String.fromCharCode(97 + (n / 26 | 0)), tox: 5, warning: 'Tödlich giftig', uid: wer, scannedAt: new Date().toISOString() }); }); }));
      const gem = localStorage.getItem('gs_user_species_db'); let eigen = 0;
      try { localStorage.setItem('gs_user_species_db', JSON.stringify(l)); gsEigeneArtenLaden('neu'); eigen = DB.filter((s) => s._eigen).length; const d = diff(vorher, alle()); if (d.length) f.push(d.length + ' Antworten aendern sich mit eigenen Arten: ' + d.slice(0, 4).join(', ')); if (!essbar.some((s) => _gsGiftNennt(s)) || essbar.some((s) => _gsGiftNennt(s, true))) f.push('Aufbau: Die eigene Giftpflanze nennt keine essbare Art'); }
      finally { if (gem == null) localStorage.removeItem('gs_user_species_db'); else localStorage.setItem('gs_user_species_db', gem); gsEigeneArtenLaden('neu'); }
      const v = DB.filter((s) => s._lookalike_tpl), text = v.map((s) => s.lookalike), stand = () => { window._gsLookalikeStand = (window._gsLookalikeStand || 0) + 1; _gsAnzeigeMemo = null; };
      try { v.forEach((s) => { s.lookalike = ''; delete s._lookalike_tpl; }); stand(); const d = diff(vorher, alle()); if (d.length) f.push(d.length + ' Antworten haengen an den Vorlagen: ' + d.slice(0, 4).join(', ')); } finally { v.forEach((s, i) => { s.lookalike = text[i]; s._lookalike_tpl = true; }); stand(); }
      if (eigen < 20 || essbar.length < 200 || v.length < 1000) f.push('Aufbau: ' + eigen + ' eigene, ' + essbar.length + ' essbare, ' + v.length + ' Vorlagen');
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: pool.length + ' Arten · mit ' + eigen + ' eigenen Arten und ohne die ' + v.length + ' Vorlagen: 0 Antworten anders' };
    }),
  },
  {
    name: 'Battle und „Ueben“ fragen wie bisher nicht nach Gift und Essbarkeit · eine alte Karte dazu verschwindet nicht, sie rueckt wie bisher ungesehen eine Box weiter, zaehlt aber nicht als geuebt',
    lauf: async () => __seite.evaluate(async () => {
      const f = [], M = /essbar\?$|^Wie giftig/; let b = 0, k = 0; const gem = localStorage.getItem('gs_dq_training');
      for (let i = 0; i < 300; i++) gsBattleBuildQuestions(5).forEach((q) => { b++; if (M.test(q.q)) f.push('Battle: ' + q.q); });
      try { localStorage.removeItem('gs_dq_training'); gsOpenTraining(); for (let i = 0; i < 60; i++) { _gsTrainingRender(); const q = (document.getElementById('tr-frage') || {}).textContent || ''; if (!q) f.push('leere Karte'); k++; if (M.test(q)) f.push('Üben: ' + q); } } finally { try { gsCloseTraining(); } catch (_) {} if (gem == null) localStorage.removeItem('gs_dq_training'); else localStorage.setItem('gs_dq_training', gem); }
      // Ein bestehender Lernstand: Giftstufe und Essbarkeit heute faellig, daneben ein lateinischer Name
      const T = (name, typ) => _gsTrainingSchluessel(DB.find((s) => _gsQuizArt(s) && s.name === name), typ), karte = (box, f) => ({ b: box, faellig: f, r: 1, f: 0 }), alt = { [T('Löwenzahn', 5)]: karte(2, '2026-01-01'), [T('Christrose', 2)]: karte(3, '2026-01-01'), [T('Bärlauch', 5)]: karte(1, '2026-01-01'), [T('Löwenzahn', 3)]: karte(2, '2026-01-02') };
      try { localStorage.setItem('gs_dq_training', JSON.stringify({ v: 1, karten: alt, tag: dqDayKey(), heute: 0, xpHeute: 0 })); gsOpenTraining(); const q = document.getElementById('tr-frage').textContent, st = JSON.parse(localStorage.getItem('gs_dq_training')).karten, ks = Object.keys(alt);
        if (!/^Lateinischer Name von Löwenzahn/.test(q)) f.push('alter Lernstand: gezeigt wird „' + q + '“'); if (Object.keys(st).sort().join() !== ks.slice().sort().join()) f.push('alter Lernstand: aus ' + ks.length + ' Karten wurden ' + Object.keys(st).length);
        const box = ks.map((k) => (st[k] || {}).b + '/' + (st[k] || {}).r).join(' '); if (box !== '3/1 4/1 2/1 2/1') f.push('alter Lernstand, Box/richtig: ' + box + ' statt 3/1 4/1 2/1 2/1'); const h = JSON.parse(localStorage.getItem('gs_dq_training')).heute, kopf = document.getElementById('tr-kopf').textContent; if (h || !/· 0 heute geübt$/.test(kopf)) f.push('nichts beantwortet, und oben steht „' + kopf + '“');
        // Ein leerer Lernstand: Wer nur oeffnet, hat danach keine Karte
        for (let i = 0; i < 40; i++) { localStorage.removeItem('gs_dq_training'); _gsTrainingRender(); const da = Object.keys((JSON.parse(localStorage.getItem('gs_dq_training') || '{}')).karten || {}); if (da.length) { f.push('nur geoeffnet, und schon liegt da: ' + da.join(', ')); break; } } } finally { try { closeQuizTraining(); } catch (_) {} if (gem == null) localStorage.removeItem('gs_dq_training'); else localStorage.setItem('gs_dq_training', gem); }
      if (b < 1200) f.push('nur ' + b + ' Battle-Fragen'); if (f.length) return { ok: false, warum: f.length + ' Funde: ' + [...new Set(f)].slice(0, 3).join(' · ') };
      return { ok: true, info: b + ' Battle-Fragen, ' + k + ' Karten' };
    }),
  },
  {
    name: 'Was niemand geprueft hat, beantwortet auch das Quiz nicht · dqBuildQuestion mit jedem ungeprueften Eintrag und jeder Frageart: nie „Nicht giftig“, nie „Essbar“ — und eine alte Lernkarte dazu ruht, sie wird weder gefragt noch gezaehlt noch geloescht',
    lauf: async () => __seite.evaluate(async () => {
      const f = [], MILD = /essbar|ungiftig|nicht giftig|harmlos|✅/i, NEIN = /nicht essbar|ungeniessbar/i, U = DB.filter((s) => s && s._unverified && !s._eigen), G = DB.filter((s) => _gsQuizArt(s) && s.name), oth = G.slice(0, 6); let n = 0, mild = 0, latein = 0; const bsp = [];
      U.forEach((s) => { for (let t = 0; t < 7; t++) { const q = dqBuildQuestion(s, t, oth); n++; if ((t === 2 || t === 5) && /^Lateinischer Name von /.test(q.q)) latein++; if (MILD.test(String(q.a)) && !NEIN.test(String(q.a))) { mild++; if (bsp.length < 3) bsp.push(q.q + ' → ' + q.a); } } });
      if (mild) f.push(mild + ' von ' + n + ' Fragen entwarnen: ' + bsp.join(', ')); if (latein !== 2 * U.length) f.push(latein + ' statt ' + 2 * U.length + ' fragen stattdessen nach dem lateinischen Namen');
      // Gegenrichtung: Geprueft wird weiter gefragt
      const gefragt = G.filter((s) => [2, 5].some((t) => /essbar\?$|^Wie giftig/.test(dqBuildQuestion(s, t, oth).q))).length; if (gefragt < 1000) f.push('nur noch ' + gefragt + ' gepruefte Arten mit einer Frage nach Gift oder Essbarkeit'); if (U.length < 1000) f.push('Aufbau: ' + U.length + ' ungepruefte');
      // Die Karte stammt aus der Zeit, als der Eintrag noch als geprueft galt. Danach ist es wieder so
      const gem = localStorage.getItem('gs_dq_training'), lies = () => JSON.parse(localStorage.getItem('gs_dq_training')).karten, sp = U.find((s) => s.lat && _gsNormLat(s.lat).indexOf(' ') > 0 && !G.some((g) => _gsNormLat(g.lat || '') === _gsNormLat(s.lat))), wach = G.find((s) => s.name === 'Löwenzahn'), T = _gsTrainingSchluessel, karte = (b, tag) => ({ b, faellig: tag, r: 1, f: 0 }), alt = { [T(sp, 2)]: karte(3, '2026-01-01'), [T(sp, 5)]: karte(2, '2026-01-01'), [T(wach, 3)]: karte(2, '2026-01-02') };
      try {
        localStorage.setItem('gs_dq_training', JSON.stringify({ v: 1, karten: alt, tag: dqDayKey(), heute: 0, xpHeute: 0 })); gsOpenTraining();
        for (let i = 0; i < 12; i++) { const q = document.getElementById('tr-frage').textContent; if (!i && !/^Lateinischer Name von Löwenzahn/.test(q)) f.push('gezeigt wird „' + q + '“'); if (window._gsTr && (window._gsTr.typ === 2 || window._gsTr.typ === 5 || window._gsTr.sp === sp)) f.push('gefragt nach ' + sp.name + ': „' + q + '“'); gsTrainingAntwort(window._gsTr ? window._gsTr.richtig : 0); _gsTrainingRender(); }
        const da = lies(); [2, 5].forEach((t) => { const k = da[T(sp, t)]; if (!k || k.b !== alt[T(sp, t)].b || k.r !== 1) f.push('die Karte |' + t + ' zu ' + sp.name + ': ' + (k ? 'Box ' + k.b : 'geloescht')); });
        const nur = (k) => { localStorage.setItem('gs_dq_training', JSON.stringify({ v: 1, karten: k, tag: dqDayKey(), heute: 0, xpHeute: 0 })); const z = gsTrainingZahlen(); return z.gesamt + '/' + z.faellig + '/' + z.boxen.join(''); };
        const spaet = Object.assign({}, alt, { [T(wach, 3)]: karte(2, '2099-06-15') }); let z = nur(spaet); if (z !== '1/0/001000') f.push('gezaehlt (Karten/faellig/Boxen) ' + z + ' statt 1/0/001000'); if (!/2099|Juni/.test(_gsTrainingNaechsteFaelligkeit(gsTrainingLaden()))) f.push('naechste Karte: „' + _gsTrainingNaechsteFaelligkeit(gsTrainingLaden()) + '“');
        sp._unverified = false; const tox = sp.tox; if (typeof tox !== 'number') sp.tox = 0; try { z = nur(spaet); if (z !== '3/2/002100') f.push('wieder geprueft, gezaehlt ' + z + ' statt 3/2/002100'); } finally { sp._unverified = true; sp.tox = tox; }
        // Ruhende belegen keinen Platz: 480 aktive und 20 ruhende, und es kommt trotzdem eine neue. Nach einem Abgleich mit 620 bleiben 500 aktive und alle ruhenden
        const eigene = {}, aktiv = G.filter((s) => { const k = _gsNormLat(s.lat || ''); if (k.indexOf(' ') < 0 || eigene[k]) return false; eigene[k] = 1; return true; }), geprueft = new Set(G.map((g) => _gsNormLat(g.lat || ''))), still = [...new Map(U.filter((s) => _gsNormLat(s.lat || '').indexOf(' ') > 0 && !geprueft.has(_gsNormLat(s.lat))).map((s) => [_gsNormLat(s.lat), s])).values()].slice(0, 10);
        const stapel = (n) => { const o = {}; aktiv.slice(0, n).forEach((s) => { o[T(s, 0)] = karte(2, '2099-01-01'); }); still.forEach((s) => [2, 5].forEach((t) => { o[T(s, t)] = karte(5, '2026-01-01'); })); return o; }, leg = (k) => localStorage.setItem('gs_dq_training', JSON.stringify({ v: 1, karten: k, tag: dqDayKey(), heute: 0, xpHeute: 0 }));
        leg(stapel(480)); const neu = gsTrainingNaechste(''); if (neu.quelle !== 'neu') f.push('480 aktive und 20 ruhende Karten: keine neue („' + neu.grund + '“)');
        leg(stapel(600)); gsTrainingBuchen(T(aktiv[0], 0), true); const nach = Object.keys(lies()), ruhen = nach.filter((k) => /\|[25]$/.test(k)).length; if (nach.length !== 520 || ruhen !== 20) f.push('aus 620 Karten wurden ' + nach.length + ', davon ruhend ' + ruhen + ' statt 520 und 20');
        // Dieselbe Art wie bei einem Gang durch die ganze Liste, nur ohne ihn
        const alleN = window._gsNormLat; let rufe = 0; leg(stapel(300)); _gsLatIndex(); window._gsNormLat = function (x) { rufe++; return alleN(x); }; try { gsTrainingLaden(); } finally { window._gsNormLat = alleN; } if (rufe > 20000) f.push('320 Karten laden braucht ' + rufe + ' Vergleiche');
        const gang = (k) => { const l = k.split('|')[0], t = +k.split('|')[1]; return DB.find((s) => s && s.lat && alleN(s.lat) === l && (_gsQuizArt(s) || (t !== 2 && t !== 5 && !s._eigen && s._unverified === true && typeof s.tox === 'number'))) || null; }; let anders = 0, verglichen = 0; aktiv.concat(U).filter((s, i) => i % 40 === 0 && alleN(s.lat || '').indexOf(' ') > 0).forEach((s) => [0, 2].forEach((t) => { verglichen++; if (_gsTrainingArtZuSchluessel(T(s, t)) !== gang(T(s, t))) anders++; })); if (anders || verglichen < 150) f.push(anders + ' von ' + verglichen + ' Karten finden eine andere Art');
        // Eine Art, die es in der Liste gar nicht mehr gibt, nimmt ihre Karte weiter mit
        if (nur({ 'fantasia nullius|2': karte(1, '2026-01-01') }).charAt(0) !== '0' || Object.keys(gsTrainingLaden().karten).length) f.push('eine Karteileiche bleibt');
      } finally { try { closeQuizTraining(); } catch (_) {} if (gem == null) localStorage.removeItem('gs_dq_training'); else localStorage.setItem('gs_dq_training', gem); }
      if (f.length) return { ok: false, warum: [...new Set(f)].slice(0, 5).join(' · ') };
      return { ok: true, info: U.length + ' ungepruefte Eintraege mal 7 Fragearten: 0 Entwarnungen · ' + gefragt + ' gepruefte Arten werden weiter gefragt · zwei alte Karten zu „' + sp.name + '“ ruhen, geprueft zaehlen sie wieder' };
    }),
  },
];
let __seite = null;
""")
io.open(P, 'w', encoding='utf-8').write(Q)
P = W + 'scripts/scan_check.js'; C = io.open(P, encoding='utf-8').read()
C = eins(C, "      const roh = localStorage.getItem(GS_TRAINING_KEY); let bleibt = '';\n", "      const roh = localStorage.getItem(GS_TRAINING_KEY); let bleibt = '', ruht = '';\n")
C = eins(C, "        bleibt = Object.keys(gsTrainingLaden().karten).map((k) => k.split('|')[1]).sort().join('');\n", "        const tr = gsTrainingLaden(), typen = (l) => l.map((k) => k.split('|')[1]).sort().join(''); bleibt = typen(Object.keys(tr.karten).filter((k) => !(tr.ruht || {})[k])); ruht = typen(Object.keys(tr.ruht || {}));\n")
C = eins(C, "      if (bleibt !== '0123') f.push('Üben: von den Karten einer ungeprüften Art sollen Name, Latein und Gruppe bleiben, Giftstufe und Essbarkeit gehen, die Giftstufe einer geprüften Art bleibt (0123) — da sind ' + bleibt);", "      if (bleibt !== '0123' || ruht !== '25') f.push('Üben: von den Karten einer ungeprüften Art sollen Name, Latein und Gruppe bleiben, Giftstufe und Essbarkeit ruhen (seit v33.NEUP, vorher verschwanden sie), die Giftstufe einer geprüften Art bleibt (0123, ruhend 25) — da sind ' + bleibt + ', ruhend ' + ruht);")
io.open(P, 'w', encoding='utf-8').write(C); print('Fälle ok')
