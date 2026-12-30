# q2_fall.py <worktree mit Quiz-Paket 1> — Prüffälle zum Quiz-Paket 2 (v33.NEUQ): quiz_check, scan_check (E4 und D1d messen die Ersatzfrage), sync_check
import io, sys
W = sys.argv[1].rstrip('/') + '/'
def lies(p): return io.open(W + p, encoding='utf-8').read()
def schreib(p, t): io.open(W + p, 'w', encoding='utf-8').write(t)
def eins(t, a, b): assert t.count(a) == 1, (t.count(a), a[:110]); return t.replace(a, b)
def fall_weg(t, name, davor=''):   # ein ganzes Fall-Objekt „  {\n … \n  },\n“ mit diesem Namen
    i = t.index(name); i = t.rindex('\n  {\n', 0, i) + 1; j = t.index('\n  },\n', i) + 6; return t[:i] + davor + t[j:], t[i:j]
Q = lies('scripts/quiz_check.js')
Q = eins(Q, "Eine Karte wird NIE auf einem fehlenden Feld gebaut · dqBuildQuestion faellt bei Saison und Standort auf einen Vorgabewert zurueck — geuebt wuerde dann, dass das Feld leer ist", "Eine Karte wird NIE auf einem fehlenden Feld gebaut · ohne Saison oder Standort fragt das Quiz etwas anderes, statt einen Vorgabewert als richtige Antwort zu nehmen")
Q = Q.replace("const k = _gsTrainingSchluessel(s, 2);\n        if (gesehen[k]) continue;", "const k = _gsTrainingSchluessel(s, 3);   // v33.NEUQ: nach dem Binomen fragt „Ueben“ jede Art; nach der Giftstufe nur, wenn sie eindeutig ist\n        if (gesehen[k] || !_gsQuizArt(s)) continue;")
for x in ("t.karten[_gsTrainingSchluessel(s, 2)] = (i < 20)", "const hoch = _gsTrainingSchluessel(arten[0], 2), tief = _gsTrainingSchluessel(arten[100], 2);"): Q = eins(Q, x, x.replace(', 2)', ', 3)'))
Q = eins(Q, """      // Die Vorgabewerte, gegen die geprueft wird: sie stehen wirklich in dqBuildQuestion.
      const leer = { id: '__t', name: 'Testart', lat: 'Testus testus', cat: 'kraut', emoji: '🌿', tox: 0, edible: false };
      const q4 = dqBuildQuestion(leer, 4, DB.slice(0, 6)), q6 = dqBuildQuestion(leer, 6, DB.slice(0, 6));
      if (!/Ganzj/.test(q4.a) || !/Verschiedene|Garten|Wald/.test(q6.a)) return { ok: false, warum: 'der Rueckfall sieht anders aus als angenommen: ' + q4.a + ' / ' + q6.a };
""", """      // v33.NEUQ: der Vorgabewert („Ganzjährig“, „Verschiedene Standorte“) war die richtige Antwort. Jetzt kommt ein Fragetyp, zu dem der Eintrag etwas sagt.
      const leer = { id: '__t', name: 'Testart', lat: 'Testus testus', cat: 'kraut', emoji: '🌿', tox: 0, edible: false };
      const q4 = dqBuildQuestion(leer, 4, DB.slice(0, 6)), q6 = dqBuildQuestion(leer, 6, DB.slice(0, 6));
      if (!q4 || !q6 || /Hauptsaison|Wo wächst/.test(q4.q + q6.q)) return { ok: false, warum: 'ohne Saison und Standort fragt das Quiz trotzdem danach: ' + (q4 && q4.q) + ' → ' + (q4 && q4.a) + ' / ' + (q6 && q6.q) + ' → ' + (q6 && q6.a) };
""")
# Paket 1: das Schnell-Quiz gibt es nicht mehr; gemessen wird die Ersatzfrage, denselben Weg gehen Battle und „Ueben“
Q = eins(Q, "name: '„Essbar?“ und „giftig?“ · jede gepruefte Art, Schnell-Quiz und Ersatzfrage: keine unsichere", "name: '„Essbar?“ und „giftig?“ · jede gepruefte Art: keine unsichere")
i = Q.index("      // Das Schnell-Quiz waehlt Art und Frage nach dem Datum."); j = Q.index("      // Der eigene Massstab: ", i); Q = Q[:i] + Q[j:]
Q = eins(Q, "[['Schnell-Quiz', liesSchnell(s, 2), liesSchnell(s, 3)], ['Ersatzfrage', dqBuildQuestion(s, 5, pool), dqBuildQuestion(s, 2, pool)]].forEach((x) => {", "[['Ersatzfrage', dqBuildQuestion(s, 5, pool), dqBuildQuestion(s, 2, pool)]].forEach((x) => {")
Q = eins(Q, "      ['Schnell-Quiz', 'Ersatzfrage'].forEach((w) => ", "      ['Ersatzfrage'].forEach((w) => "); Q = eins(Q, "pool.length + ' Arten, je vier Fragen · '", "pool.length + ' Arten, je zwei Fragen · '")
# Je Fragetyp ein festes Zeichen (🍽️ und 🧪) statt eines für beide; und nur noch EIN Weg wird gemessen, also halb so viele giftige Pilze
Q = eins(Q, "bilder[q.icon] = (bilder[q.icon] || 0) + 1; });", "{ const typ = /^Wie/.test(q.q) ? 'giftig' : 'essbar'; (bilder[typ] = bilder[typ] || {})[q.icon] = 1; } });")
Q = eins(Q, "if (Object.keys(bilder).length !== 1 || /[☠⚠✅🍽🚫]/u.test(Object.keys(bilder)[0])) f.push(", "if (['essbar', 'giftig'].some((k) => !bilder[k] || Object.keys(bilder[k]).length !== 1)) f.push(")
Q = eins(Q, "if (garFalsch < 250 || garOhne) f.push(", "if (garFalsch < 125 || garOhne) f.push(")
# Eine Karte ohne eindeutige Antwort ruht in Paket 2 auch bei geprueften Arten. „Wieder geprueft“ heisst im Fall darum: mit einer Stufe, nach der man fragen kann
Q = eins(Q, "const tox = sp.tox; if (typeof tox !== 'number') sp.tox = 0; try {", "const tox = sp.tox; sp.tox = 3; try {")
# „Was niemand geprueft hat“ (Paket 1): Was das Quiz stattdessen fragt, ist hier eine der anderen Fragen, nicht immer die nach dem lateinischen Namen; und „Ueben“ fragt gepruefte Arten jetzt auch nach Gift und Essbarkeit
Q = eins(Q, "if ((t === 2 || t === 5) && /^Lateinischer Name von /.test(q.q)) latein++;", "if ((t === 2 || t === 5) && !/^Wie giftig|essbar\\?$/.test(q.q)) latein++;"); Q = eins(Q, "' fragen stattdessen nach dem lateinischen Namen'", "' fragen stattdessen etwas anderes'")
Q = eins(Q, "if (window._gsTr && (window._gsTr.typ === 2 || window._gsTr.typ === 5 || window._gsTr.sp === sp)) f.push(", "if (window._gsTr && (window._gsTr.sp === sp || window._gsTr.sp._unverified)) f.push(")
Q, alt = fall_weg(Q, "name: 'Battle und „Ueben“ fragen wie bisher nicht nach Gift und Essbarkeit · ")
neu = r"""  // ── v33.NEUQ ─────────────────────────────────────────────────────────────
  {
    name: 'Eine Frage, eine richtige Antwort · Gruppe, Saison und Standort ueber alle geprueften Arten: Was als falsch gilt, ist bei dieser Art auch falsch',
    lauf: async () => __seite.evaluate(async () => {
      const f = [], n = {}, nein = {}, gezeigt = {}, sag = (sp, t, w) => { f.push(sp.name + ' (Typ ' + t + '): ' + w); };
      const ORT = { 'Laub-/Mischwald': /wald|wäld|laub|buche|schlucht|(?:^|[^a-zäöü])(?:eiche|birke|ulme|pappel|erle|esche|kastanie|auw|auen)/, 'Nadelwald': /wald|wäld|nadel|fichte|tanne|kiefer/, 'Wiese / Weide': /wiese|weide|rasen/, 'Alpin / Gebirge': /alpi|alpen|gebirg|montan|schneet|hochstauden|(?:^|[^n])berg/, 'Feuchtgebiet': /moor|sumpf|sümpf|ufer|bach|bäch|teich|tümpel|(?:^|[^a-zäöü])seen|flüsse|plankton|gewässer|quell|graben|gräben|feucht|nass/,
        'Fels / Geröll': /fels|geröll|schotter|mauer|stein/, 'Acker / Weinberg': /acker|äcker|weinberg|felder|brach|reben|plantage/, 'Garten / Siedlung': /garten|gärten|park|siedl|wegr|(?:^|[^d])wege|balkon|strasse|dorf|dörf|schutt|terrasse|beet|bahn|ruderal/, 'Tropisch / Innenraum': /tropisch|innenraum|zimmer|gewächshaus|fensterbank|wintergarten/, 'Strauch / Hecke': /hecke|gebüsch|strauch|sträuch/ };
      const ZEIT = { 'Frühling (Mär–Mai)': [2, 3, 4], 'Sommer (Jun–Aug)': [5, 6, 7], 'Herbst (Sep–Nov)': [8, 9, 10], 'Winter (Dez–Feb)': [11, 0, 1] };
      for (const sp of DB) {
        if (!_gsQuizArt(sp) || !sp.name || !sp.id) continue;
        for (const t of [1, 4, 6]) {
          const q = _gsQuizFrage(sp, t);
          if (!q) { nein[t] = (nein[t] || 0) + 1; continue; }
          n[t] = (n[t] || 0) + 1; q.f.slice(0, 3).forEach((x) => { gezeigt[t + x] = (gezeigt[t + x] || 0) + 1; });
          if (!q.a || q.f.length < 3 || new Set([q.a].concat(q.f)).size !== q.f.length + 1 || /undefined|null|NaN/.test(q.a + q.f.join())) sag(sp, t, JSON.stringify(q));
          if (t === 1 && (q.a.toLowerCase() !== sp.cat || sp.name.toLowerCase().indexOf(sp.cat) >= 0)) sag(sp, t, 'Kategorie ' + sp.cat + ' → ' + q.a);
          if (t === 4) {
            const m = gsSaisonMonate(sp.season), trifft = (z) => z === 'Ganzjährig' ? m.length === 12 : ZEIT[z].some((x) => m.indexOf(x) >= 0);
            if (!trifft(q.a)) sag(sp, t, sp.season + ' → ' + q.a); q.f.forEach((z) => { if (m.length < 12 && trifft(z)) sag(sp, t, sp.season + ': „' + z + '“ gilt als falsch'); });
          }
          if (t === 6) {
            const h = String(sp.habitat).toLowerCase(); if (q.f.indexOf('Garten / Siedlung') >= 0 && /garten|gärten|zierbaum|zierpflanze|balkon/.test([sp.desc, sp.uses].join(' ').toLowerCase())) sag(sp, t, '„Garten“ gilt als falsch, im Eintrag steht: ' + [sp.uses, sp.desc].join(' ').slice(0, 90));
            if (!ORT[q.a].test(h)) sag(sp, t, '„' + sp.habitat + '“ → ' + q.a); q.f.forEach((o) => { if (ORT[o].test(h)) sag(sp, t, '„' + sp.habitat + '“: „' + o + '“ gilt als falsch'); });
          }
        }
      }
      // Gezeigt werden drei: Jede Antwort kommt einmal an die Reihe, sonst ist „Blütenpflanze“ beim Pilz nie dabei
      ['Pilz', 'Moos', 'Flechte', 'Alge', 'Blütenpflanze'].forEach((x) => { if (!(gezeigt['1' + x] > 20)) f.push('„' + x + '“ steht nie als Antwort da'); }); Object.keys(ORT).forEach((x) => { if (!(gezeigt['6' + x] > 150)) f.push('„' + x + '“ steht nur ' + (gezeigt['6' + x] | 0) + '-mal da'); });
      // Beide Richtungen: genug Fragen, und die unsicheren bleiben weg
      const mind = { 1: 400, 4: 2500, 6: 2500 }; Object.keys(mind).forEach((t) => { if (!(n[t] >= mind[t])) f.push('Typ ' + t + ': nur ' + (n[t] | 0) + ' Arten gefragt'); });
      const such = (name, lat) => DB.find((s) => _gsQuizArt(s) && s.name === name && (!lat || String(s.lat).indexOf(lat) === 0));
      [['Isländisch Moos', 1, 'Flechte'], ['Löwenzahn', 1, null], ['Fliegenpilz', 1, null], ['Steinpilz', 1, null], ['Schmetterlingstramete', 1, 'Pilz']].forEach((x) => {
        const sp = such(x[0]), q = sp && _gsQuizFrage(sp, x[1]); if (!sp) f.push(x[0] + ' steht nicht in der Liste'); else if ((q ? q.a : null) !== x[2]) f.push(x[0] + ' (Typ ' + x[1] + '): „' + (q && q.a) + '“ statt „' + x[2] + '“');
      });
      if (f.length) return { ok: false, warum: f.length + ' Widersprueche: ' + f.slice(0, 4).join(' · ') };
      return { ok: true, info: 'gefragt je Typ ' + JSON.stringify(n) + ' · ohne eindeutige Antwort, also nicht gefragt ' + JSON.stringify(nein) };
    }),
  },
  {
    name: 'Battle · vier verschiedene Antworten, keine Fuellwoerter, kein Zeichen, das die Antwort verraet, und dieselbe Art unter anderem Namen ist nie falsch',
    lauf: async () => __seite.evaluate(async () => {
      const f = [], zeichen = {}, fragen = [], echt = Math.random; let n = 0, gift = 0, ess = 0, z = 60;
      // Dieselben 300 Fragen bei jedem Lauf: Mit echtem Zufall kaeme „essbar?“ 12- bis 32-mal, und eine Schranke dazwischen waere einmal in tausend Laeufen grundlos rot
      Math.random = () => { z = (z + 0x6D2B79F5) | 0; let u = Math.imul(z ^ (z >>> 15), 1 | z); u = (u + Math.imul(u ^ (u >>> 7), 61 | u)) ^ u; return ((u ^ (u >>> 14)) >>> 0) / 4294967296; };
      try { for (let i = 0; i < 60; i++) fragen.push(...gsBattleBuildQuestions(5)); } finally { Math.random = echt; }
      for (const q of fragen) {
        n++; if (/^Wie giftig/.test(q.q)) gift++; if (/essbar\?$/.test(q.q)) ess++; const art = q.q.replace(/ (?:von|ist|gehört|hat|wächst) .*|\?$/g, '');
        if (new Set(q.options).size !== 4 || q.options.some((o) => /^(?:Unbekannt|Sonstiges|Keine Angabe|Verschiedene.*)$|undefined/.test(o))) f.push(q.q + ' → ' + q.options.join(' / '));
        if (!/^Was ist das/.test(q.q)) (zeichen[art] = zeichen[art] || new Set()).add(q.icon);
      }
      const bunt = Object.keys(zeichen).filter((k) => zeichen[k].size > 1); if (bunt.length) f.push('Zeichen wechselt mit der Antwort: ' + bunt.map((k) => k + ' ' + [...zeichen[k]].join('')).join(', '));
      if (n < 280) f.push('nur ' + n + ' von 300 Fragen'); if (gift < 40 || ess < 10) f.push('nur ' + gift + ' Fragen nach Gift und ' + ess + ' nach Essbarkeit');
      // Zwillinge: zwei Eintraege derselben Art mit verschiedenen Namen
      let zw = 0; const pool = DB.filter((s) => _gsQuizArt(s) && s.lat && s.name), nach = {};
      pool.forEach((s) => { const k = _gsNormLat(s.lat); (nach[k] = nach[k] || []).push(s); });
      Object.keys(nach).filter((k) => k && nach[k].length > 1 && new Set(nach[k].map((s) => s.name)).size > 1).slice(0, 120).forEach((k) => {
        const a = nach[k][0], b = nach[k].find((s) => s.name !== a.name); zw++;
        const andere = [b].concat(pool.slice(0, 5)), q0 = dqBuildQuestion(a, 0, andere), q3 = dqBuildQuestion(a, 3, andere);
        if (q0.wrong.indexOf(b.name) >= 0) f.push('„' + b.name + '“ gilt neben „' + a.name + '“ als falsch — beide ' + a.lat);
        if (q3.wrong.indexOf(b.lat) >= 0) f.push('„' + b.lat + '“ gilt neben „' + a.lat + '“ als falsch');
      });
      if (zw < 60) f.push('nur ' + zw + ' Zwillinge gefunden');
      if (f.length) return { ok: false, warum: f.length + ': ' + f.slice(0, 3).join(' · ') };
      return { ok: true, info: n + ' Battle-Fragen, davon ' + gift + '× „giftig?“ und ' + ess + '× „essbar?“ · ein Zeichen je Fragetyp · ' + zw + ' Arten mit zwei Namen, keiner davon als falsche Antwort' };
    }),
  },
  {
    name: '„Ueben" bucht nur, was jemand gesehen hat · auch Giftigkeit und Essbarkeit werden gefragt, und eine Karte ohne eindeutige Antwort zaehlt nicht als faellig',
    lauf: async () => __seite.evaluate(async () => {
      const f = [], echt = window.gsTrainingNaechste, buche = window.gsTrainingBuchen; let gebucht = 0; const hol = (n) => DB.find((s) => _gsQuizArt(s) && s.name === n);
      localStorage.removeItem('gs_dq_training'); gsOpenTraining();
      window.gsTrainingBuchen = function (k, r) { gebucht++; return buche(k, r); };
      try {
        [['Christrose', 2], ['Löwenzahn', 5], ['Echte Morchel', 5]].forEach((x) => {
          const sp = hol(x[0]); gebucht = 0; if (!sp) { f.push(x[0] + ' steht nicht in der Liste'); return; }
          window.gsTrainingNaechste = () => ({ karte: _gsNormLat(sp.lat) + '|' + x[1], sp: sp, typ: x[1], quelle: 'neu', box: 0, grund: 'Neue Karte' });
          _gsTrainingRender(); const t = window._gsTr;
          if (!t || t.typ !== x[1] || t.optionen.length !== 4) f.push(sp.name + ' (Typ ' + x[1] + ') wird nicht gezeigt');
          if (gebucht) f.push(sp.name + ' (Typ ' + x[1] + '): ' + gebucht + ' Karten gebucht, ohne dass jemand geantwortet hat');
        });
        // eine Karte, die sich nicht bauen laesst: neu ziehen, dann ein Satz — nie buchen
        gebucht = 0; const bau = window.dqBuildQuestion; window.dqBuildQuestion = () => ({ q: 'x', a: 'a', wrong: ['b'], icon: '' });
        try { _gsTrainingRender(); } finally { window.dqBuildQuestion = bau; }
        if (gebucht || window._gsTr || !/lässt sich gerade nicht bauen/.test(document.getElementById('tr-frage').textContent)) f.push('eine nicht baubare Karte: gebucht ' + gebucht + ', Satz „' + document.getElementById('tr-frage').textContent + '“');
      } finally { window.gsTrainingNaechste = echt; window.gsTrainingBuchen = buche; }
      // Altbestand: „Ist die Kartoffelrose essbar?“ hat keine eindeutige Antwort mehr
      const alt = _gsNormLat(hol('Kartoffelrose').lat) + '|5', gut = _gsNormLat(hol('Löwenzahn').lat) + '|5', k = { b: 2, faellig: '2026-01-01', r: 1, f: 0 };
      localStorage.setItem('gs_dq_training', JSON.stringify({ v: 1, karten: { [alt]: k, [gut]: k }, tag: dqDayKey(), heute: 0, xpHeute: 0 }));
      const z = gsTrainingZahlen(), nx = gsTrainingNaechste('');
      if (z.faellig !== 1 || z.gesamt !== 1) f.push('faellig ' + z.faellig + ' von ' + z.gesamt + ' Karten statt 1 von 1 — die andere kann niemand mehr ueben'); if (nx.karte !== gut) f.push('als naechste kommt ' + nx.karte); if (!gsTrainingLaden().karten[alt]) f.push('die Altkarte ist geloescht statt zu ruhen');
      localStorage.removeItem('gs_dq_training'); let kat = 0; for (let i = 0; i < 150; i++) { const x = gsTrainingNaechste('pilz'); if (x.typ === 1) kat++; } if (kat) f.push('wer „Pilze“ uebt, wird ' + kat + '× gefragt, ob es ein Pilz ist');
      // Aendert sich die Artenliste, gilt die gemerkte Antwort nicht mehr
      { const lz = hol('Löwenzahn'), vorher = _gsTrainingTypOk(lz, 5), tx = lz.toxic; lz.toxic = true; _gsArtenListeNeu(); const danach = _gsTrainingTypOk(lz, 5); lz.toxic = tx; _gsArtenListeNeu(); if (!vorher || danach || !_gsTrainingTypOk(lz, 5)) f.push('nach einer neuen Artenliste: ' + [vorher, danach, _gsTrainingTypOk(lz, 5)].join('/') + ' statt true/false/true'); }
      closeQuizTraining();
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'Gift- und Essbarkeits-Karten stehen mit vier Antworten da, 0 still gebucht · Altkarte ohne eindeutige Antwort ruht · Gruppe „Pilze“: 0 von 150 fragen nach der Kategorie' };
    }),
  },
  {
    name: 'Die Quiz-Karte der Startseite hat EINEN Schreiber · beim Start steht sofort die Tagesfrage da und bleibt; bis v33.ALTQ blitzte eine zweite, andere Frage auf',
    lauf: async () => {
      const f = [], zeilen = [];
      for (const netz of [400, 0]) {
        const c = await __seite.context().browser().newContext({ viewport: { width: 412, height: 915 }, timezoneId: 'Europe/Zurich' }), p = await c.newPage(); let battle = 0;
        const kopf = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' };
        await p.route('**', async (r) => { const u = r.request().url(); if (u.startsWith('file:')) return r.continue(); if (!netz || !/supabase/.test(u)) return r.abort(); if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: kopf, body: '' });
          if (/fn_quiz_battle_list/.test(u)) battle++; await new Promise((x) => setTimeout(x, netz)); return r.fulfill({ status: 200, headers: kopf, body: '[]' }).catch(() => {}); });
        await p.addInitScript(SEED);
        await p.addInitScript(() => { window.__karte = []; window.__wann = {}; let zuletzt = null; setInterval(() => { const datum = document.getElementById('daily-datum'); if (datum && datum.textContent.trim() && !window.__wann.seite) window.__wann.seite = performance.now(); const q = document.getElementById('quiz-question'), o = document.getElementById('quiz-options'); if (!q) return; const s = q.textContent.trim() + ' | ' + [...o.querySelectorAll('button')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()).join(' · '); if (s !== zuletzt) { zuletzt = s; window.__karte.push(s); if (/\w/.test(s) && !window.__wann.karte) window.__wann.karte = performance.now(); } }, 30); });
        await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
        await p.waitForFunction(() => window.__karte.some((s) => s.length > 5), null, { timeout: 60000 }); await p.waitForTimeout(3000);
        const spur = (await p.evaluate(() => window.__karte)).filter((s) => /\w/.test(s)), was = netz ? 'mit Netz' : 'ohne Netz';
        if (spur.length !== 1 || !/^🎯 Tägliche Frage bereit \| ▶ Jetzt starten.*Battle.*Üben/.test(spur[0])) f.push(was + ': ' + spur.length + ' Zustaende — ' + spur.map((s) => '„' + s.slice(0, 60) + '“').join(' → '));
        const w = await p.evaluate(() => window.__wann); if (!(w.karte - w.seite < 250)) f.push(was + ': die Karte ist ' + Math.round(w.karte - w.seite) + ' ms nach der uebrigen Startseite leer');
        if (netz && battle > 1) f.push('die Battle-Zahl wird beim Start ' + battle + '× geholt');
        if (!netz) {   // die Zahl am Battle-Knopf bleibt stehen, wenn die Startseite die Karte neu zeichnet
          const z = await p.evaluate(() => { const e = () => document.getElementById('quiz-battle-badge'); if (!e()) return 'keine Zahl, der Knopf ist verdeckt'; e().textContent = '2'; initHomeBoard(); return e() ? e().textContent : 'weg'; }); if (z !== '2') f.push('nach initHomeBoard steht am Battle-Knopf „' + z + '“ statt 2');
        }
        zeilen.push(was + ' „' + (spur[0] || '').slice(0, 26) + '…“'); await c.close();
      }
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: zeilen.join(' · ') + ' · je ein Zustand vom ersten Bild an' };
    },
  },
  {
    name: 'Eine richtige Tagesantwort zaehlt im Profil · „Quiz korrekt", Serie und Meilenstein; bis v33.ALTQ zaehlte sie nur ein Fenster, das niemand oeffnen konnte',
    lauf: async () => __seite.evaluate(async () => {
      const f = [], A = window.__qc, gem = { p: _sbProfile, s: window.sbSaveProfile, b: window.gsAchBump, x: window.gsAddXP, t: window.profileAddXp }, heute = dqDayKey(), jahr = parseInt(heute.slice(0, 4), 10); let gespeichert = [], bump = [], xp = [];
      window.sbSaveProfile = (o) => { gespeichert.push(JSON.parse(JSON.stringify(o))); return Promise.resolve({ data: [{}] }); }; window.gsAchBump = (...a) => { bump.push(a.join(',')); }; window.gsAddXP = (n, g) => { xp.push(n + ' ' + g); }; window.profileAddXp = (n, g) => { xp.push(n + ' ' + g); };
      const frage = { id: '11111111-1111-1111-1111-111111111111', question: 'Welcher Baum trägt Bucheckern?', options: [{ label: 'Buche', is_correct: true }, { label: 'Eiche' }, { label: 'Ahorn' }, { label: 'Linde' }], category: 'bestimmung' };
      const spiel = async (richtig) => { await A.reset(); gespeichert = []; bump = []; xp = []; A.oeffnen(frage); const k = A.knoepfe().find((x) => (x.correct === '1') === richtig); document.querySelectorAll('.dq-opt')[k.pos].click(); await new Promise((r) => setTimeout(r, 1300)); };
      const gestern = (() => { const d = new Date(heute + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); })();
      const stelle = (o) => { localStorage.setItem('gs_dq_stats', JSON.stringify(Object.assign({ points: 900, correct: 24, total: 40, streak: 3, bestStreak: 6, year: jahr, lastDay: gestern }, o))); localStorage.setItem('gs_dq_archive', JSON.stringify([{ year: jahr - 1, correct: 5 }])); };
      const seite = async () => { const d = document.createElement('div'); try { await renderProfileLoggedIn(d); } catch (e) { return 'leer, ' + e.message; } return (d.textContent.replace(/\s+/g, ' ').match(/.{0,3}Quiz korrekt/) || ['fehlt'])[0]; };
      try {
        stelle(); _sbProfile = { id: 'p', stats: { scans: 3 }, milestones: ['scan10'] }; await spiel(true);
        const st = (gespeichert.find((o) => o.stats) || {}).stats || {}, ms = (gespeichert.find((o) => o.milestones) || {}).milestones || [];
        if (st.quiz_correct !== 30 || st.quiz_streak !== 4 || st.scans !== 3) f.push('gespeichert ' + JSON.stringify(st) + ' statt 30 richtige (24 + diese + 5 vom Vorjahr), Serie 4, 3 Scans');
        if (ms.indexOf('quiz30') < 0 || ms.indexOf('scan10') < 0) f.push('Meilensteine: ' + ms.join(','));
        if (bump.indexOf('quiz_streak,4,true') < 0) f.push('Erfolge: ' + (bump.join(' | ') || 'nichts gemeldet'));
        if (xp.filter((x) => / (?:quiz|Quiz korrekt)$/.test(x)).length !== 1) f.push('Punkte doppelt: ' + xp.join(' | '));
        let z = await seite(); if (!/30 ?Quiz korrekt/.test(z)) f.push('auf der Profilseite: ' + z);
        // Der haeufigste Zustand: das erste Jahr, noch kein Archiv — und ganz am Anfang noch gar keine Zahl
        stelle({ correct: 1, total: 1 }); localStorage.removeItem('gs_dq_archive'); _sbProfile = { stats: {}, milestones: [] }; await spiel(true); z = await seite();
        if (!gespeichert.some((o) => o.stats && o.stats.quiz_correct === 2) || !/(?:^|\D)2 ?Quiz korrekt/.test(z)) f.push('erstes Jahr ohne Archiv: gespeichert ' + JSON.stringify(gespeichert) + ', Profilseite „' + z + '“');
        localStorage.removeItem('gs_dq_stats'); _sbProfile = { stats: {}, milestones: [] }; z = await seite(); if (!/(?:^|\D)0 ?Quiz korrekt/.test(z)) f.push('noch nie gespielt: Profilseite „' + z + '“');
        // Faellt der Zaehler aus, ist die Antwort trotzdem gebucht, und das Ergebnis steht da
        const cm = window.checkMilestones; window.checkMilestones = () => { throw new Error('gestellt'); }; stelle(); _sbProfile = { stats: {}, milestones: [] }; try { await spiel(true); } catch (_) {} finally { window.checkMilestones = cm; }
        if (!(dqGetToday() || {}).answered || !document.getElementById('dq-result').textContent.trim()) f.push('der Zaehler faellt aus, und die Antwort geht verloren: heute ' + JSON.stringify(dqGetToday()));
        _sbProfile = { id: 'p', stats: { scans: 3 }, milestones: [] };
        stelle(); await spiel(false); if (gespeichert.some((o) => o.stats) || bump.length) f.push('eine falsche Antwort zaehlt: ' + JSON.stringify(gespeichert) + ' ' + bump.join());
        stelle(); _sbProfile = { stats: { scans: 3 }, milestones: [], _ungelesen: true }; await spiel(true); if (gespeichert.length) f.push('ueber ein ungelesenes Profil geschrieben: ' + JSON.stringify(gespeichert));
      } finally { _sbProfile = gem.p; window.sbSaveProfile = gem.s; window.gsAchBump = gem.b; window.gsAddXP = gem.x; window.profileAddXp = gem.t; await A.reset(); localStorage.removeItem('gs_dq_archive'); localStorage.removeItem('gs_dq_stats'); }
      if (f.length) return { ok: false, warum: f.join(' · ') };
      return { ok: true, info: 'richtig: 30 im Profil (mit dem Vorjahr), Serie 4, Meilenstein, einmal Punkte · erstes Jahr: 2 · nie gespielt: 0 · Zaehler gestoert: Antwort steht · falsch: nichts · ungelesenes Profil: nichts geschrieben' };
    }),
  },
];
let __seite = null;
"""
Q = eins(Q, "];\nlet __seite = null;\n", neu); schreib('scripts/quiz_check.js', Q)
C = lies('scripts/scan_check.js')
# D1d: Der Name bleibt, das Brett führt ihn als Wächter der Klasse „Eintrag statt Art“ (2026-11-11-36ad). Gemessen wird jetzt der Weg, den Ersatzfrage, Battle und „Üben“ gehen
d1d = r"""  {
    name: 'D1d · Das Quiz wertet nach der ART: jede Giftfrage geht durch die Vorsichtsregel',
    lauf: () => {
      // v32.93: Das Quiz WERTET. Bis v33.174 mass dieser Fall das zweite Quiz-Fenster (initQuizModal); das gibt es nicht mehr. Ersatzfrage, Battle und „Üben“ fragen alle dqBuildQuestion.
      var wort = ['Nicht giftig ✅', 'Leicht giftig ⚠️', 'Mässig giftig ⚠️', 'Stark giftig ☠️', 'Stark giftig ☠️', 'Tödlich giftig ☠️'], pool = DB.filter(function (s) { return s && s.name && s.lat && s.cat && !s._unverified; }), andere = pool.slice(0, 12), betroffen = 0, ruht = 0, falsch = [];
      pool.forEach(function (sp) {
        var g = _gsArtGruppe(sp, sp.lat), v = g && g.length > 1 ? _gsVorsichtigste(g) : null; if (!v || v._unverified || (Number(v.tox) || 0) <= (Number(sp.tox) || 0)) return; betroffen++;   // der Eintrag nennt weniger als seine Art
        var q = dqBuildQuestion(sp, 2, andere), gift = !!q && q.q === 'Wie giftig ist ' + sp.name + '?';
        // Nennt die Liste nur Weidetiere (Sumpfschachtelhalm), sagt die Stufe nichts über Menschen: Danach fragt das Quiz seit Paket 1 nicht
        if (!gift && /weidevieh|weidetier/i.test(g.map(function (e) { return [e.desc, e.uses, e.warning].join(' '); }).join(' '))) { ruht++; return; }
        if (!gift || q.a !== wort[Number(v.tox)]) falsch.push(sp.name + ' (' + sp.id + ', Stufe ' + (sp.tox || 0) + ', die Art ' + v.tox + '): ' + (q ? q.q + ' → ' + q.a : 'keine Frage'));
      });
      if (betroffen < 40) return { ok: false, warum: 'nur ' + betroffen + ' Einträge nennen eine tiefere Stufe als ihre Art — der Fall misst nichts' };
      if (ruht > 3) return { ok: false, warum: ruht + ' Arten fragt das Quiz nicht nach ihrer Giftigkeit, erwartet sind höchstens drei' };
      if (falsch.length) return { ok: false, warum: falsch.length + ' von ' + betroffen + ' falsch gewertet: ' + falsch.slice(0, 2).join(' | ') };
      return { ok: true, info: betroffen + ' Einträge nennen eine tiefere Stufe als ihre Art — gewertet wird überall die der Art' + (ruht ? ' · ' + ruht + ' ohne Giftfrage (nur für Weidetiere belegt)' : '') };
    },
  },
"""
C, alt = fall_weg(C, "name: 'D1d · Das Quiz wertet nach der ART", d1d); assert 'initQuizModal' in alt
e4 = r"""  {
    name: 'E4 · Die Ersatzfrage des Tagesquiz ist an JEDEM Tag beantwortbar',
    lauf: () => {
      // Das Quiz WERTET (v32.93) — eine kaputte Frage ist eine falsche Note. Bis v33.173 mass dieser Fall das Schnell-Quiz der Startseite (initQuiz); das gibt es nicht mehr.
      // Ohne Frage vom Server fragt _openDailyQuizLocal, und dort haengen Art und Fragetyp am Datum.
      var echtTag = window.dqDayKey, echtFrage = window._gsTodayQuiz, f = [], gemessen = 0, arten = {};
      try {
        for (var i = 0; i < 372; i++) {
          var tag = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10); window.dqDayKey = function () { return tag; }; window._gsTodayQuiz = null; _openDailyQuizLocal();
          var q = (document.getElementById('dq-question') || {}).textContent || '', o = [].map.call(document.querySelectorAll('#dq-options .dq-opt'), function (b) { return b.dataset.ans; });
          if (!q || o.length !== 4) { f.push(tag + ': ' + o.length + ' Antworten zu „' + q + '“'); continue; } gemessen++; arten[(q.match(/^(?:Was ist das|Zu welcher|Wie giftig|Lateinischer|Wann hat|Ist|Wo wächst)/) || [q])[0]] = 1;
          if (new Set(o).size !== 4 || o.filter(function (x) { return x === _dqCorrect; }).length !== 1) f.push(tag + ': „' + _dqCorrect + '“ steht nicht genau einmal in ' + o.join(' / '));
          if (/undefined|null|NaN|\[object Object\]/.test(q + o.join())) f.push(tag + ': ' + q + ' ' + o.join(' / ')); if (o.some(function (x) { return /^(?:Unbekannt|Sonstiges|Keine Angabe)$/.test(x); })) f.push(tag + ': Fuellwort in ' + o.join(' / '));
        }
      } finally { window.dqDayKey = echtTag; window._gsTodayQuiz = echtFrage; closeDailyQuiz(); }
      if (gemessen < 372) f.push('nur ' + gemessen + ' von 372 Tagen gebaut'); if (Object.keys(arten).length < 6) f.push('nur ' + Object.keys(arten).length + ' Fragetypen in einem Jahr');
      if (f.length) return { ok: false, warum: f.length + ': ' + f.slice(0, 3).join(' · ') };
      return { ok: true, info: gemessen + ' Tage · jede Frage mit genau einer richtigen Antwort unter vier verschiedenen, kein Fuellwort · ' + Object.keys(arten).length + ' Fragetypen' };
    },
  },
"""
C, alt = fall_weg(C, "name: 'E4 · Das Tagesquiz stellt an JEDEM Tag eine beantwortbare Frage'", e4); assert 'initQuiz()' in alt
C = eins(C, "'_gsTrainingArtZuSchluessel', 'initQuiz', 'initQuizModal', 'gsBattleBuildQuestions'", "'_gsTrainingArtZuSchluessel', 'gsBattleBuildQuestions'")
# NG1: die Gruppe fragt „Üben“ bei Blütenpflanzen nicht mehr, und eine Giftstufe nur, wenn sie eindeutig ist
C = eins(C, "karten[_gsTrainingSchluessel(gut || G[0], 2)] = ", "karten[_gsTrainingSchluessel(G.find((s) => _gsQuizFrage(s, 2)), 2)] = ")
C = eins(C, "if (bleibt !== '0123' || ruht !== '25') f.push('Üben: von den Karten einer ungeprüften Art sollen Name, Latein und Gruppe bleiben,", "if (bleibt !== '023' || ruht !== '125') f.push('Üben: von den Karten einer ungeprüften Art sollen Name und Latein bleiben (die Gruppe fragt „Üben“ bei Pflanzen nicht mehr),")
C = eins(C, "die Giftstufe einer geprüften Art bleibt (0123, ruhend 25) — da sind ' + bleibt", "die Giftstufe einer geprüften Art bleibt (023, ruhend 125) — da sind ' + bleibt")
C = eins(C, "      if (ziehungen < 9) f.push(", "      if (ziehungen < 7) f.push("); schreib('scripts/scan_check.js', C)
Y = lies('scripts/sync_check.js'); a = "  'gs_quiz_streak': '{\"n\":3}',\n"
if a in Y: schreib('scripts/sync_check.js', eins(Y, a, ''))
print('Fälle ok')
