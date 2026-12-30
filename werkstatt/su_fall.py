# su_fall.py <repo> — Fälle zu Suche 13 in scan_check: SU8 kennt die neuen Klassen, neu sind SU14 (Alltagswörter), SU15 (Schweizer Wörter), SU16 (wer noch tippt)
import io, sys, json
P = sys.argv[1].rstrip('/') + '/scripts/scan_check.js'; t = io.open(P, encoding='utf-8').read(); S = '@@WERKSTATT@@/namen/'
def e(a, b, n=1):
    global t
    assert t.count(a) == n, (t.count(a), a[:110]); t = t.replace(a, b)
D = json.load(io.open(S + 'blind_de.json', encoding='utf-8')); C = json.load(io.open(S + 'blind.json', encoding='utf-8'))['ch']
def liste(d): return ' '.join('%s=%s' % (k, v.replace(' ', '_')) for k, v in d.items())
CH = dict(C); CH.update(D['schweiz']); CH['Meertrübeli'] = 'Ribes'   # zwei von drei Listen: Johannisbeere
# SU8: ganze Wörter, Grundwörter
e("""name: 'SU8 · Rangfolge der Artensuche: Name genau, dann Namensanfang, im Namen, im Binomen, in der Familie, im Text — die Klassen fallen nie wieder an',""",
  """name: 'SU8 · Rangfolge der Artensuche: Name genau, dann das Wort ganz im Namen, Namensanfang, im Namen, im Binomen, in der Familie, im Text — die Klassen fallen nie wieder an',""")
e("""const NAMEN = ['Name genau', 'Namensanfang', 'im Namen', 'im Binomen', 'in der Familie', 'im Text', 'sonst'];""",
  """const NAMEN = ['Name genau', 'Wort ganz im Namen', 'Namensanfang', 'im Namen', 'im Binomen', 'in der Familie', 'im Text', 'sonst'];""")
e("""            const e = idx.get(sp); if (!e) return 6;
            if (e.name === q) return 0;
            if (e.name.indexOf(q) === 0 || e.segs.some((x) => x.indexOf(q) === 0)) return 1;
            if (e.name.indexOf(q) >= 0) return 2;
            if (e.lat.indexOf(q) >= 0) return 3;
            if (e.fam.indexOf(q) >= 0) return 4;
            if (e.blob.indexOf(q) >= 0) return 5;
            return 6;
""", """            const e = idx.get(sp); if (!e) return 7;
            if (e.name === q) return 0;
            // Suche 13: das Wort steht ganz da, am Anfang oder nach einem Eigenschaftswort („Echte Kamille“); „Kamillenbaum“ meint dieselbe Pflanze
            if (new RegExp('(?:^|/ *)(?:[a-z]{2,}e[rsnm]? )?' + q + '(?:(?:e?n|e|s|er)?|n?-?(?:baum|strauch|pflanze|staude|stock|busch))(?= *(?:$|[/(]))|(?:^|/ *)' + q + ' ').test(e.name)) return 1;
            if (e.name.indexOf(q) === 0 || e.segs.some((x) => x.indexOf(q) === 0)) return 2;
            if (e.name.indexOf(q) >= 0) return 3;
            if (e.lat.indexOf(q) >= 0) return 4;
            if (e.fam.indexOf(q) >= 0) return 5;
            if (e.blob.indexOf(q) >= 0) return 6;
            return 7;
""")
FALL = r"""  {
    // Suche 13 (24.12.2026). Zwei Wortlisten, die niemand kannte, der an der Suche gebaut hat. Vorher standen 71 von 80 (Einzahl) und 37 von 60 (Mehrzahl)
    // zuoberst: „Rosen“ führte zum Rosenkohl, „Bohnen“ zum Bohnenkraut, „Tulpen“ zum Tulpenbaum, „Eiche“ zum Eichenmoos. Verlangt wird ein Anteil, nicht
    // jedes Wort: Die Artenliste lebt, und manche Pflanze führt sie nicht (Linse, Zeder).
    name: 'SU14 · Suche, Alltagswörter: „Rosen“ zeigt Rosen und nicht den Rosenkohl, „Eiche“ den Baum und nicht das Eichenmoos — Einzahl und Mehrzahl, ganze Wörter und Grundwörter („Buschbohne“ ist eine Bohne, „Bohnenkraut“ nicht)',
    lauf: () => {
      const f = [], WORT = {
        einzahl: '⟨EINZAHL⟩',
        mehrzahl: '⟨MEHRZAHL⟩' };
      const oben = (w) => (_gsSucheRang(w, null, {}) || [])[0] || {}, zahl = {};
      const teste = (s) => s.split(' ').map((x) => { const p = x.split('='); return [p[0], new RegExp('^(?:' + p[1].replace(/_/g, ' ') + ')')]; });
      for (const [k, soll] of [['einzahl', 75], ['mehrzahl', 55]]) {
        const l = teste(WORT[k]), nein = l.filter(([w, rx]) => !rx.test(oben(w).lat || '')); zahl[k] = (l.length - nein.length) + '/' + l.length;
        if (l.length - nein.length < soll) f.push(k + ': nur ' + zahl[k] + ' zuoberst, verlangt ' + soll + ' — ' + nein.slice(0, 6).map(([w]) => w + ' → ' + oben(w).name).join(', '));
      }
      // was die Regel im Einzelnen leistet: [getippt, so heisst der erste Treffer, so darf er nicht heissen]
      [['Rosen', /rose/i, /kohl/i], ['Bohnen', /bohne/i, /kraut/i], ['Tulpen', /^Tulpe/, /baum/i], ['Eiche', /^Eiche\b/, /moos|flechte/i], ['Salat', /salat$/i, /gurke/i], ['Tannen', /tanne/i, /wedel|reizker/i],
        ['Weiden', /weide/i, /porling|röschen/i], ['Nieswurz', /Nieswurz$/, /Schafgarbe/], ['Kartoffel', /^Kartoffeln$/, null], ['Kürbisse', /kürbis/i, null], ['Quitte', /^Quittenbaum$/, null], ['Zwiebel', /^Zwiebeln$/, null], ['Haselnüssli', /^Hasel$/, null], ['Krieche', /^Kriech/, null], ['Klee', /klee$/i, /farn/i]].forEach(([w, ja, nein]) => {
        const o = oben(w).name || 'nichts'; if (!ja.test(o) || (nein && nein.test(o))) f.push('„' + w + '“ → ' + o); });
      if (!_gsSucheRang('Erdbeere', null, {}).slice(0, 8).some((s) => s.name === 'Erdbeeren')) f.push('„Erdbeere“: die Gartenerdbeere („Erdbeeren“) fehlt unter den ersten acht');
      // ein Eigenschaftswort und ein Zusatz am Schluss sind nicht das gesuchte Wort
      [['Grün', /^Grüne /], ['Gross', /Elefantenfuss/], ['Riesen', /Philodendron/], ['Weiss', /Oleander/], ['Alpen', /^Flechte der/], ['Kopf', /Mönchskopf/], ['Horn', /ahorn/i], ['Arn', /farn/i]].forEach(([w, nein]) => { const o = oben(w).name || 'nichts'; if (nein.test(o)) f.push('„' + w + '“ führt zu „' + o + '“'); });
      // ein Filter gilt weiter, und ein Treffer mehr im Namen heisst nicht weniger im Text
      const nur = _gsSucheRang('Kirsche', (s) => s.cat === 'pilz', {}); if (nur.some((s) => s.cat !== 'pilz')) f.push('„Kirsche“ mit Filter zeigt „' + nur.find((s) => s.cat !== 'pilz').name + '“');
      const klang = _gsSucheRang('Sunneblueme', (s) => s.cat === 'pilz', {}); if (klang.some((s) => s.cat !== 'pilz')) f.push('„Sunneblueme“ mit Filter zeigt „' + klang[0].name + '“');
      return f.length ? { ok: false, warum: f.slice(0, 8).join(' · ') } : { ok: true, info: 'zuoberst: Einzahl ' + zahl.einzahl + ', Mehrzahl ' + zahl.mehrzahl + ' · „Grün“, „Gross“, „Kopf“, „Horn“ führen nicht zu Zusätzen' };
    },
  },
  {
    // Suche 13. Auch diese Wörter schrieb jemand, der die Tafel nicht kannte. Vorher fanden 57 von 80 gar nichts. Der Abgleich eines Scans liest die Tafel nicht:
    // Dort zählt der lateinische Name, und „Föhre“ kann auch die Bergföhre sein.
    name: 'SU15 · Suche, Schweizer Wörter: Zucchetti, Kabis, Baumnuss, Rottanne, Chriesi und „Sunneblueme“ finden ihre Pflanze, die Statuszeile sagt „gesucht als …“ — der Anfang eines Schweizer Worts verdrängt keinen Namen, und der Scan-Abgleich bleibt unberührt',
    lauf: () => {
      const f = [], WORT = '⟨SCHWEIZ⟩';
      const suche = (w) => { const i = {}; return { l: _gsSucheRang(w, null, i) || [], i: i }; };
      const l = WORT.split(' ').map((x) => { const p = x.split('='); return [p[0], new RegExp('^(?:' + p[1].replace(/_/g, ' ') + ')')]; });
      const drin = (w, rx, n) => suche(w).l.slice(0, n).some((s) => rx.test(s.lat || ''));
      const oben = l.filter(([w, rx]) => drin(w, rx, 1)).length, drei = l.filter(([w, rx]) => drin(w, rx, 3)), nein = l.filter((x) => drei.indexOf(x) < 0);
      if (oben < ⟨CHOBEN⟩ || drei.length < ⟨CHDREI⟩) f.push('zuoberst ' + oben + ', unter den ersten drei ' + drei.length + ' von ' + l.length + ' — nicht: ' + nein.map((x) => x[0]).slice(0, 12).join(', '));
      // jedes Ziel der Tafel gibt es in der Artenliste, jeder Schlüssel ist gefaltet und in der Einzahl
      const T = GS_SUCHE_SCHWEIZ, k = Object.keys(T); if (k.length < 70) f.push('die Tafel hat nur ' + k.length + ' Wörter');
      k.forEach((w) => { if (w !== _gsSearchNorm(w) || /\s/.test(w)) f.push('Schlüssel „' + w + '“ ist nicht gefaltet'); [].concat(T[w]).forEach((z) => { const i = {}; if (!(_gsSucheRang(z, null, i) || []).length || i.tippfehler) f.push('Ziel „' + z + '“ (' + w + ') gibt es in der Liste nicht'); });
        const i = {}; _gsSucheRang(w, null, i); if (!i.als) f.push('„' + w + '“ sagt nicht, wonach gesucht wurde'); });
      // Mundart nach dem Klang, beide Lesarten des ü; Unsinn klingt nach nichts
      ['Geiss', 'Weis', 'Blau', 'Spitz', 'Zitro'].forEach((w) => { if (suche(w).i.als) f.push('der blosse Anfang „' + w + '“ sagt „gesucht als ' + suche(w).i.als + '“'); });
      [['Sunneblueme', /^Helianthus/], ['Chrützchrut', /^Senecio/], ['Flügepilz', /^Amanita/], ['Chürbis', /^Cucurbita/], ['Schneeglöggli', /^Galanthus/], ['Schlüsselblüemli', /^Primula/], ['Pfaffehüetli', /^Euonymus/]].forEach(([w, rx]) => { const s = suche(w); if (!s.l[0] || !rx.test(s.l[0].lat || '')) f.push('Klang „' + w + '“ → ' + (s.l[0] ? s.l[0].name : 'nichts')); else if (!s.i.tippfehler) f.push('„' + w + '“ gilt als genauer Treffer'); });
      ['Xyzzykraut', 'Blorfende', 'Computer'].forEach((w) => { const s = suche(w); if (s.i.namensTreffer) f.push('Unsinn „' + w + '“ → ' + s.l[0].name); });
      if (suche('Kueche').l.some((s) => /Quecke/.test(s.name))) f.push('„Kueche“ klingt nach „Quecke“ — ein so kurzer Klang ist kein Treffer');
      { const l2 = new Set(suche('Holder').l), fehlt = DB.filter((s) => /holunder/i.test(s.name) && !l2.has(s)); if (fehlt.length) f.push('„Holder“ zeigt nicht alles, was „Holunder“ zeigt: ' + fehlt.map((s) => s.name).slice(0, 4).join(', ')); }
      // der blosse Anfang: „maron“ ist zuerst der Maronenröhrling, „zucke“ der Zucker-Ahorn
      [['Maron', /^Maronen/], ['Zucke', /^Zucker/], ['Weich', /^Weich/]].forEach(([w, rx]) => { const s = suche(w).l[0]; if (s && !rx.test(s.name)) f.push('„' + w + '“ → ' + s.name); });
      ['constructor', '__proto__', 'toString', 'hasOwnProperty'].forEach((w) => { try { const s = suche(w); if (s.i.als || _gsSucheLesarten(w).some((x) => /function|object|\[/.test(x.q))) f.push('„' + w + '“ gilt als Schweizer Wort'); } catch (e) { f.push('„' + w + '“ wirft: ' + e.message); } });
      // der Scan-Abgleich kennt die Tafel nicht
      const berg = gsMatchScanToDb('Föhre', 'Pinus mugo'); if (!berg || !/^Pinus mugo/.test(berg.lat || '')) f.push('Scan „Föhre / Pinus mugo“ → ' + (berg ? berg.lat : 'nichts')); if (gsMatchScanToDb('Zucchetti', '')) f.push('der Scan-Abgleich liest die Schweizer Tafel');
      // die Statuszeile, auf dem echten Weg
      const vor = [searchText, currentFilter, typeof currentProp !== 'undefined' ? currentProp : ''];
      try { currentFilter = ''; if (typeof currentProp !== 'undefined') currentProp = ''; const zeile = (w) => { searchText = w; renderList(); return (document.getElementById('search-status') || {}).textContent || ''; };
        if (!/gesucht als „Weisskohl“/.test(zeile('Kabis'))) f.push('Statuszeile zu „Kabis“: ' + zeile('Kabis')); if (/gesucht als/.test(zeile('Löwenzahn')) || /gesucht als/.test(zeile(''))) f.push('„gesucht als“ steht auch ohne Schweizer Wort da');
      } finally { searchText = vor[0]; currentFilter = vor[1]; if (typeof currentProp !== 'undefined') currentProp = vor[2]; renderList(); }
      return f.length ? { ok: false, warum: f.length + ' Klagen · ' + f.slice(0, 8).join(' · ') } : { ok: true, info: 'zuoberst ' + oben + ', unter den ersten drei ' + drei.length + ' von ' + l.length + ' · ' + k.length + ' Wörter in der Tafel, jedes Ziel in der Liste · Klang in beiden Lesarten · Scan-Abgleich unberührt' };
    },
  },
  {
    // Suche 13, was nie schlechter werden darf. „Pfefferli“ stand in einer Fassung beim Pfeffer statt beim Pfefferling, „Schwefelchopf“ beim essbaren Schwefelkopf.
    name: 'SU17 · Suche, Giftpflanzen: ganz getippt, in der Mehrzahl und auf Mundart steht nie eine essbare Art vor der giftigen — und „gesucht als …“ nennt dabei keinen anderen Namen',
    lauf: () => {
      const f = [], kern = (n) => String(n || '').split('/')[0].replace(/\s*\(.*$/, '').trim(), gift = (s) => gsIstGiftig(s), ess = (s) => gsIstEssbar(s) && !gsIstGiftig(s); let n = 0;
      const uml = (w) => w.replace(/(.*)(au|a|o|u)([^aeiouäöü]+)$/i, (m, a, v, k) => a + ({ au: 'äu', a: 'ä', o: 'ö', u: 'ü' })[v] + k);
      const mund = (w) => [w.replace(/^K/, 'Ch').replace(/k(?=[aeiouäöü])/g, 'ch').replace(/en$/, 'e'), w.replace(/chen$/, 'li').replace(/ck/g, 'gg'), w.replace(/ei/g, 'ii').replace(/au/g, 'uu').replace(/eu/g, 'üü'), w.replace(/hut$/, 'huet').replace(/blume/, 'blueme'), w.replace(/n$/, '').replace(/el$/, 'le')];
      const namen = new Set(['Maiglöckchen', 'Eisenhut', 'Tollkirsche', 'Knollenblätterpilz', 'Herbstzeitlose', 'Fingerhut']); DB.filter(gift).forEach((s, i) => { if (i % 3 === 0) namen.add(kern(s.name)); });
      const teste = (q, w) => { n++; const i = {}, l = _gsSucheRang(q, null, i) || [], g = l.findIndex((s) => gift(s) && kern(s.name) === w), e = l.findIndex((s) => ess(s) && kern(s.name) !== w);
        if (g >= 0 && e >= 0 && e < g) f.push('„' + q + '“: „' + l[e].name + '“ (essbar) vor „' + l[g].name + '“'); if (i.als && kern(i.als) !== w) f.push('„' + q + '“ gesucht als „' + i.als + '“'); };
      namen.forEach((w) => { if (!w) return; [w].concat(/\s/.test(w) ? [] : [w + 'n', w + 'en', w + 'e', uml(w) + 'e'], /\s/.test(w) ? [] : mund(w)).forEach((q) => teste(q, w)); });
      // beim Tippen: was so anfängt, steht vor dem, was nur geraten ist
      [['Pfefferli', /^Pfefferling/], ['Lorbeers', /^Lorbeersumach/], ['Friedens', /^Friedenslilie/], ['Schwefelchopf', /^Schwefelkopf$/], ['Iibe', /^Eibe/], ['Zytlose', /^Herbst-?[Zz]eitlose/]].forEach(([q, rx]) => { const s = (_gsSucheRang(q, null, {}) || [])[0]; if (!s || !rx.test(s.name) || !gift(s)) f.push('„' + q + '“ → ' + (s ? s.name : 'nichts')); });
      // gleicher Klang: ein Name aus genau diesem Wort zuerst, sonst der giftige — und Vertipper kommen weiter dazu
      { const l = _gsSucheRang('Schwefelchopf', null, {}).filter((s) => kern(s.name) !== 'Schwefelkopf' && /schwefelkopf$/i.test(kern(s.name))); if (l.length < 2 || !gift(l[0])) f.push('Klang: „' + (l[0] || {}).name + '“ steht vor dem giftigen'); }
      ['Goldräge', 'Fliegepilz', 'Agelei'].forEach((q) => { const q1 = _gsSearchNorm(q), da = new Set(_gsSucheRang(q, null, {})), max = q1.length >= 8 ? 2 : 1; const fehlt = window._gsSearchIdx.filter((e) => e.segs.some((x) => x.length > 3 && _gsLeven(q1, x, max) <= max) && !da.has(e.sp)).map((e) => e.sp); if (fehlt.length) f.push('„' + q + '“ verliert Vertipper: ' + fehlt.map((s) => s.name).slice(0, 3).join(', ')); });
      return f.length ? { ok: false, warum: f.length + ' Klagen · ' + f.slice(0, 8).join(' · ') } : { ok: true, info: n + ' Eingaben zu ' + namen.size + ' giftigen Namen, keine essbare Art davor · „Pfefferli“, „Lorbeers“, „Friedens“ und „Schwefelchopf“ zuerst giftig' };
    },
  },
  {
    // Suche 13, Gegenrichtung. Eine erste Fassung rechnete jedes Wortende als Grundwort: „Arn“ zeigte Baumfarn statt Arnika, „Horn“ Rotahorn. Der Fall tippt Namen
    // der Artenliste Buchstabe für Buchstabe. Vorher stand der eigene Eintrag bei 67,9 % der Schritte unter den ersten acht Vorschlägen, jetzt bei 67,8 %.
    name: 'SU16 · Suche, wer noch tippt: der eigene Eintrag steht so oft unter den ersten acht Vorschlägen wie vorher, der ganz getippte Name führt zu sich selbst, und keine Suche verliert einen Treffer im Namen',
    lauf: () => {
      const f = [], m = {}; let da = 0, n = 0, voll = 0;
      DB.forEach((s, i) => { if (i % 5) return; const w = String(s.name || '').split('/')[0].replace(/\s*\(.*$/, '').trim(); [3, 4, 5, 6, 8, 11].forEach((L) => { if (w.length > L) (m[w.slice(0, L).trim()] = m[w.slice(0, L).trim()] || []).push(s); }); });
      Object.keys(m).forEach((q) => { const i = {}, l = _gsSucheRang(q, null, i) || [], acht = l.slice(0, Math.min(8, typeof i.vorschlaege === 'number' ? i.vorschlaege : l.length)); m[q].forEach((s) => { n++; if (acht.indexOf(s) >= 0) da++; }); });
      const anteil = 100 * da / n; if (n < 4000) f.push('nur ' + n + ' Schritte — der Fall misst wenig'); if (anteil < ⟨ANTEIL⟩) f.push('beim Tippen steht der eigene Eintrag nur bei ' + anteil.toFixed(1) + ' % unter den ersten acht');
      DB.forEach((s, i) => { if (i % 11 || !s.name) return; voll++; const l = _gsSucheRang(s.name, null, {}) || []; if (!l[0] || _gsSearchNorm(l[0].name) !== _gsSearchNorm(s.name)) f.push('„' + s.name + '“ ganz getippt → ' + (l[0] ? l[0].name : 'nichts')); });
      // jeder Name, in dem das Getippte steht, ist weiter dabei
      ['rose', 'bohnen', 'salat', 'tanne', 'kabis', 'horn', 'kirsche', 'wurz'].forEach((q) => { const da2 = new Set(_gsSucheRang(q, null, {})); const fehlt = DB.filter((s) => _gsSearchNorm(s.name).indexOf(q) >= 0 && !da2.has(s)); if (fehlt.length) f.push('„' + q + '“ verliert ' + fehlt.length + ' Namen, z. B. ' + fehlt[0].name); });
      return f.length ? { ok: false, warum: f.length + ' Klagen · ' + f.slice(0, 6).join(' · ') } : { ok: true, info: n + ' Tipp-Schritte, ' + anteil.toFixed(1) + ' % unter den ersten acht · ' + voll + ' ganze Namen führen zu sich selbst' };
    },
  },
"""
FALL = FALL.replace('⟨EINZAHL⟩', liste(D['einzahl'])).replace('⟨MEHRZAHL⟩', liste(D['mehrzahl'])).replace('⟨SCHWEIZ⟩', liste(CH))
for a, b in (('⟨CHOBEN⟩', sys.argv[2] if len(sys.argv) > 2 else '1'), ('⟨CHDREI⟩', sys.argv[3] if len(sys.argv) > 3 else '1'), ('⟨ANTEIL⟩', sys.argv[4] if len(sys.argv) > 4 else '1')): FALL = FALL.replace(a, b)
e("""  {
    name: 'SC1 · Der Scan-Chat hat Linas Schutz: Notfallnummer sofort, Warnzeile ueber einer Essbar-Zusage zu einer Giftart',
""", FALL + """  {
    name: 'SC1 · Der Scan-Chat hat Linas Schutz: Notfallnummer sofort, Warnzeile ueber einer Essbar-Zusage zu einer Giftart',
""")
io.open(P, 'w', encoding='utf-8').write(t); print('ok', len(CH))
