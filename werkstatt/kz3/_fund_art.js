// Prüffälle zu scan_check: „Der Fund behält seinen Namen“ (v33.NEUZ). Teilt ein Fund mit einem Eintrag der Liste nur den deutschen Namen, ist er nicht diese Art:
// eigener Name, eigenes Bild, eigener Verweis, und er wird gelernt. Für die WARNUNG zählt der Namensvetter weiter. Jeder Fall läuft in der Seite (scan_check.js, `__ka`).
exports.faelle = [
  {
    name: 'FA1 · Steht diese Art der Liste für den Fund? Dasselbe Binomen, eine belegte Umbenennung, ein Eintrag für die ganze Gattung — sonst nicht: die Gartenrose ist keine Rosa elliptica',
    lauf: async () => {
      const f = [], sp = (lat, name) => DB.find((s) => s && s.lat === lat && (!name || s.name === name)), frag = (lat, fund, name, soll) => {
        const e = sp(lat); if (!e) { f.push('kein Eintrag ' + lat); return; } const w = _gsFundIstArt(e, fund, name); if (w !== soll) f.push(name + ' / ' + (fund || 'ohne Latein') + ' ↔ ' + lat + ': „' + w + '“ statt „' + soll + '“'); };
      [['Rosa elliptica', 'Rosa hybrida', 'Rose', ''], ['Rosa elliptica', 'Rosa elliptica', 'Rose', 'gleich'], ['Rosa elliptica', '', 'Rose', ''], ['Rosa gallica', 'Rosa × hybrida', 'Edelrose', ''], ['Tunica prolifera', 'Dianthus caryophyllus', 'Nelke', ''],
        ['Salvia rosmarinus', 'Rosmarinus officinalis', 'Rosmarin', 'umbenannt'], ['Sedum spectabile', 'Hylotelephium spectabile', 'Fetthenne', 'umbenannt'], ['Fagus sylvatica', 'Fagus silvatica L.', 'Buche', 'umbenannt'], ['Saintpaulia ionantha', 'Streptocarpus ionanthus', 'Usambaraveilchen', 'umbenannt'],
        ['Rheum x hybridum', 'Rheum rhabarbarum', 'Rhabarber', 'gruppe'], ['Tulipa sp.', 'Tulipa gesneriana', 'Tulpe', 'gruppe'], ['Phalaenopsis hybrid', 'Phalaenopsis', 'Orchidee', 'gruppe'], ['Petasites hybridus', 'Petasites albus', 'Pestwurz', ''], ['Lavandula angustifolia', 'Lavandula × intermedia', 'Lavendel', ''],
        ['Taraxacum officinale', 'Taraxacum sect. Ruderalia', 'Löwenzahn', 'name'], ['Taraxacum officinale', 'Taraxacum', 'Löwenzahn', 'name'], ['Taraxacum officinale', '', 'Löwenzahn', 'name'], ['Taraxacum officinale', 'Taraxacum sp.', 'Milchkraut', ''], ['Taraxacum officinale', 'Leontodon', 'Löwenzahn', ''],
        ['Aconitum napellus', 'Aconitum carmichaelii', 'Blauer Eisenhut', ''], ['Ilex aquifolium', 'Ilex', 'Stechpalme', 'name'],
        // Ein Name ohne Latein: Zweitname und Name hinter dem Schrägstrich zählen, der Name einer ganzen Gattung nicht
        ['Saintpaulia ionantha', '', 'Usambaraveilchen', 'name'], ['Saintpaulia ionantha', 'Sinningia', 'Usambaraveilchen', ''], ['Cantharellus cibarius', '', 'Eierschwamm', 'name'], ['Sorbus aucuparia', '', 'Vogelbeere', 'name'], ['Cortinarius orellanus', '', 'Schleierling', ''], ['Macrolepiota procera', '', 'Riesenschirmling', ''],
        ['Peperomia obtusifolia', '', 'Zwergpfeffer', ''],
        // Dieselbe Art, anders geschrieben: „cf.“, Bindestrich, Hybride, „spec.“ — und die Familie widerspricht nicht, wenn sie die seine ist
        ['Amanita phalloides', 'Amanita cf. phalloides', 'Grüner Knollenblätterpilz', 'gleich'], ['Amanita phalloides', 'cf. Amanita phalloides', 'Grüner Knollenblätterpilz', 'gleich'], ['Amanita phalloides', 'Amanita cf. rubescens', 'Grüner Knollenblätterpilz', ''], ['Amanita phalloides', 'Amanita aff. phalloides', 'Grüner Knollenblätterpilz', ''], ['Atropa belladonna', 'Atropa bella-donna L.', 'Tollkirsche', 'gleich'], ['Vaccinium vitis-idaea', 'Vaccinium vitis idaea', 'Preiselbeere', 'gleich'], ['Atropa belladonna', 'Atropa bella donna L.', 'Tollkirsche', 'gleich'], ['Symphyotrichum novi-belgii', 'Aster novi belgii', 'Aster', 'umbenannt'], ['Beta vulgaris', 'Beta vulgaris cicla', 'Mangold', 'gleich'],
        ['Petunia x hybrida', 'Petunia hybrid', 'Petunie', 'gleich'], ['Petunia x hybrida', 'Petunia-Hybriden', 'Petunie', 'gleich'], ['Rosa canina', 'Rosa spec.', 'Hundsrose', 'name'], ['Taraxacum officinale', 'Asteraceae', 'Löwenzahn', 'name'], ['Taraxacum officinale', 'Rosaceae', 'Löwenzahn', ''],
        // Die Tabelle: Beide Namen meinen dieselbe Art. Und kennt sie einen Namen, gilt sie statt der Endung: Helvella esculenta ist die Frühjahrslorchel
        ['Actinidia chinensis', 'Actinidia deliciosa', 'Kiwi', 'umbenannt'], ['Hypholoma sublateritium', 'Hypholoma lateritium', 'Ziegelroter Schwefelkopf', 'umbenannt'], ['Hieracium pilosella', 'Pilosella officinarum', 'Mausohr', 'umbenannt'], ['Gyromitra esculenta', 'Helvella esculenta', 'Morchel', 'umbenannt'], ['Morchella esculenta', 'Helvella esculenta', 'Morchel', '']].forEach((x) => frag(...x));
      let n = 0; const nicht = []; DB.forEach((s) => { if (!s || s._eigen || !s.lat) return; n++; if (_gsFundIstArt(s, s.lat, s.name) !== 'gleich') nicht.push(s.name + ' / ' + s.lat); });
      if (nicht.length || n < 4000) f.push(nicht.length + ' von ' + n + ' Einträgen finden sich nicht selbst: ' + nicht.slice(0, 3).join(' · '));
      // Gleicher deutscher Name, zwei Binomen: Als dieselbe Art gelten nur die bekannten Umbenennungen. Eine zu weite Regel fiele hier auf.
      const nach = Object.create(null), ja = new Set(), endung = new Set(), uneins = []; let paare = 0; DB.forEach((s) => { const k = String((s && s.name) || '').toLowerCase().trim(); if (k && !s._eigen) (nach[k] = nach[k] || []).push(s); });
      Object.keys(nach).forEach((k) => nach[k].forEach((x) => nach[k].forEach((y) => { const a = _gsNormLat(x.lat || ''), b = _gsNormLat(y.lat || ''); if (x === y || a === b || a.indexOf(' ') < 0 || b.indexOf(' ') < 0) return; paare++; const um = !_gsZweiArten(x.lat, y.lat); if (um) (_gsLatForm(a) === _gsLatForm(b) ? endung : ja).add(k); if (!x._unverified && um !== !!_gsFundIstArt(x, y.lat, y.name)) uneins.push(k); })));
      if (paare < 30000 || [...ja].sort().join('|') !== 'besenginster|dreizahn|eberesche|klette|knoblauchsrauke|knäuelgras|kratzdistel|pechnelke|pestwurz|petersilie|robinie|wacholder') f.push(paare + ' Paare, als dieselbe Art gelten: ' + [...ja].sort().join('|')); if ([...endung].sort().join('|') !== 'binse|gaspeldorn|königskerze|levkoje|rotbuche|siebenstern') f.push('nur anders geschrieben: ' + [...endung].sort().join('|')); if (uneins.length) f.push('die zwei Fragen antworten verschieden: ' + uneins.slice(0, 3).join(', '));
      [['Butia odorata', 'Arecaceae', true], ['Rosa canina', 'Rosa cf. canina', false], ['Hippeastrum sp.', 'Amaryllis belladonna', true], ['Hippeastrum sp.', 'Hippeastrum vittatum', false], ['Rosa canina', 'Rosa sp.', false], ['Rosa canina', '', false], ['Dicentra spectabilis', 'Lamprocapnos spectabilis', false], ['Rosa canina', 'Rosa hybrida', true], ['Salix sp.', 'Salix alba', false]].forEach(([e, l, soll]) => { if (_gsZweiArten(e, l) !== soll) f.push(e + ' und ' + (l || 'ohne Latein') + (soll ? ' gelten als eine Art' : ' gelten als zwei Arten')); });
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '45 Paare · ' + n + ' Einträge finden sich selbst · von ' + paare + ' Paaren gleichen Namens gelten ' + ja.size + ' Namen als umbenannt, ' + endung.size + ' als anders geschrieben' };
    },
  },
  {
    name: 'FA2 · Kartei · Jeder Fund steht unter seinem Namen und seinem Latein: Gartenrose, Nelke und Lavandin führen nicht zu einer anderen Art — Rosmarin, Fetthenne und Rhabarber schon zu ihrem Eintrag',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [];
      try {
        const funde = [['Rose', 'Rosa hybrida', 'Rosa hybrida', 'nicht in der Artenliste'], ['Edelrose', 'Rosa hybrida ', 'Rosa hybrida', ''], ['Nelke', 'Dianthus zzzensis', 'Dianthus zzzensis', 'nicht in der Artenliste'], ['Lavendel', 'Lavandula × intermedia', 'Lavandula × intermedia', 'nicht in der Artenliste'],
          ['Wulstling', 'Amanita sp.', 'Amanita sp.', 'Art nicht bestimmt'], ['Rosmarin', 'Rosmarinus officinalis', 'Salvia rosmarinus', 'ART'], ['Fetthenne', 'Hylotelephium spectabile', 'Sedum spectabile', 'ART'], ['Rhabarber', 'Rheum rhabarbarum', 'Rheum rhabarbarum', 'ART'], ['Löwenzahn', 'Taraxacum sect. Ruderalia', 'Taraxacum officinale', 'ART'], ['Bärlauch', 'Allium ursinum', 'Allium ursinum', 'ART']];
        K.lege(funde.map(([n, l], i) => K.scan('fa' + i, n, l.trim(), 60 + i)), [], []); K.auf(); await K.warte(200);
        const ziel = (k) => (/openDetail\('([^']+)'\)/.exec(k.el.getAttribute('onclick')) || [])[1] || '';
        funde.forEach(([n, , lat, text]) => {
          if (n === 'Edelrose') return;   // dieselbe Rose, dieselbe Karte
          const k = K.karte(n); if (!k) { f.push(n + ': keine Karte (' + K.karten().map((x) => x.name).join(', ') + ')'); return; }
          if (k.lat !== lat) f.push(n + ' steht als „' + k.lat + '“ da statt „' + lat + '“');
          const z = ziel(k), art = z ? DB.find((s) => s && s.id === z) : null;
          if (text === 'ART') { if (!art) f.push(n + ': führt nicht zu ihrem Eintrag'); } else { if (art) f.push(n + ' führt zu ' + art.lat); if (k.text.indexOf(text) < 0) f.push(n + ': „' + text + '“ fehlt (' + k.text + ')'); }
        });
        const rose = K.karte('Rose'); if (rose && !/2× gescannt/.test(rose.text)) f.push('Rose und Edelrose (beide Rosa hybrida) stehen nicht auf einer Karte: ' + rose.text);
        // Die Artenseite sammelt nur ihre eigenen Funde
        const ell = DB.find((s) => s && s.lat === 'Rosa elliptica' && s.name === 'Rose'), lav = DB.find((s) => s && s.lat === 'Lavandula angustifolia' && !s._unverified), ros = DB.find((s) => s && s.lat === 'Salvia rosmarinus');
        if (_gsFundFilter(ell)('Rose', 'Rosa hybrida') || _gsFundFilter(ell)('Rose', '')) f.push('Rosa elliptica zeigt den Fund einer Gartenrose als eigenen');
        if (_gsFundFilter(lav)('Lavendel', 'Lavandula × intermedia')) f.push('Echter Lavendel zeigt den Lavandin'); if (!_gsFundFilter(ros)('Rosmarin', 'Rosmarinus officinalis')) f.push('Rosmarin findet seinen Fund unter dem alten Latein nicht');
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '10 Funde, 9 Karten: 4 unter eigenem Namen, 5 mit ihrem Eintrag · die Artenseite nimmt nur eigene Funde' };
    },
  },
  {
    name: 'FA3 · Kartei · Keine Warnung geht verloren: Jeder giftige Name der Liste warnt auch bei einem fremden Binomen, gelernt oder nicht — und nennt die KI für diese Art eine höhere Stufe, gilt die höhere',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = []; let zahl = 0;
      try {
        const seen = Object.create(null), gift = []; DB.forEach((s) => { if (!s || s._eigen || !s.name || seen[s.name]) return; const t = gsMatchScanToDb(s.name, 'Zzzus fremdus'), a = t ? _gsArtAnzeige(t) : null; if (a && (Math.round(Number(a.tox)) >= 1 || a.toxic)) { seen[s.name] = 1; gift.push([s.name, _gsToxWort(Math.round(Number(a.tox)) >= 1 ? _gsToxInfo(a) : toxInfo(3))]); } });
        const alt = window.getScanHistory, pruef = (wann) => { const karten = _gsKarteiLesen().karten, nach = Object.create(null); karten.forEach((k) => { nach[k.name] = k; });
          const stumm = gift.filter(([n, wort], i) => { const k = nach[n], m = k && _gsKarteiMarke(k); return !m || _gsToxWort(m) !== wort; }); if (stumm.length) f.push(wann + ': ' + stumm.length + ' von ' + gift.length + ' ohne die Warnung der Liste, z. B. ' + stumm.slice(0, 3).map((x) => x[0]).join(', ')); return karten.filter((k) => k.eigen).length; };
        const lat = (i) => 'Zzzus fremdus' + [i % 26, Math.floor(i / 26) % 26, Math.floor(i / 676)].map((z) => String.fromCharCode(97 + z)).join('');
        try { window.getScanHistory = () => gift.map(([n], i) => K.scan('g' + i, n, lat(i), 60 + i)); pruef('nur gescannt');
          localStorage.setItem('gs_user_species_db', JSON.stringify(gift.map(([n], i) => ({ name: n, lat: lat(i), uid: localStorage.getItem('gs_sb_uid'), tox: null })))); gsEigeneArtenLaden('neu'); const eigen = pruef('neu gelernt'); if (eigen < gift.length * 0.95) f.push('nur ' + eigen + ' von ' + gift.length + ' Karten kennen die gelernte Art'); }
        finally { window.getScanHistory = alt; }
        zahl = gift.length; if (zahl < 700) f.push('nur ' + zahl + ' giftige Namen geprüft');
        // Die höhere Stufe gilt; „nicht geprüft“ steht einmal da
        K.lege([K.scan('h1', 'Lavendel', 'Lavandula × intermedia', 5, { tox: 4 }), K.scan('h2', 'Kreuzdorn', 'Rhamnus zzzus', 6, { tox: 5 }), K.scan('h3', 'Rose', 'Rosa hybrida', 7), K.scan('h4', 'Bärlauch', 'Allium ursinum', 8, { tox: 4 }), K.scan('h5', 'Huflattich', 'Tussilago zzzensis', 9, { tox: 2 })],
          [], [{ name: 'Rose', lat: 'Rosa hybrida', uid: localStorage.getItem('gs_sb_uid'), tox: null }]); K.auf(); await K.warte(200);
        [['Lavendel', /Stark giftig laut KI/], ['Kreuzdorn', /Tödlich giftig laut KI/], ['Huflattich', /Mässig giftig laut KI/]].forEach(([n, w]) => { const k = K.karte(n); if (!k || !w.test(k.text)) f.push(n + ': ' + (k ? k.text : 'keine Karte')); });
        const r = K.karte('Rose'); if (!r || (r.text.match(/geprüft/g) || []).length !== 1) f.push('Rose: „nicht geprüft“ steht ' + (r ? (r.text.match(/geprüft/g) || []).length : 0) + '× da'); const b = K.karte('Bärlauch'); if (b && /laut KI/.test(b.text)) f.push('eine Art der Liste trägt die Stufe der KI: ' + b.text);
        // Der deutsche Name führt zu einer giftigeren Art als das Latein (gepflegte Zweitnamen, „Glücksfeder“): Die Karte warnt vor ihr, auch wenn ihr Latein einer harmlosen Art der Liste gehört
        let zweit = 0; const leise = []; K.lege([], [], []); try { Object.keys(GS_SYNONYMS).forEach((n) => ['Bellis perennis', 'Crassula rubens', 'Rosa canina', 'Daucus carota'].forEach((l) => { const t = gsMatchScanToDb(n, l), a = t && _gsNormLat(t.lat) !== _gsNormLat(l) ? _gsArtAnzeige(t) : null; if (!a || !(Math.round(Number(a.tox)) >= 1)) return; zweit++; window.getScanHistory = () => [K.scan('z', n, l, 5)]; const k = _gsKarteiLesen().karten[0], m = k && _gsKarteiMarke(k); if (!m || _gsToxWort(m) !== _gsToxWort(_gsToxInfo(a))) leise.push(n + ' / ' + l); })); } finally { window.getScanHistory = alt; }
        if (zweit < 12 || leise.length) f.push('Zweitnamen: ' + leise.length + ' von ' + zweit + ' ohne die Warnung ihrer Art' + (leise.length ? ', z. B. ' + leise[0] : ''));
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: zahl + ' giftige Namen mit fremdem Binomen, gescannt und gelernt: dieselbe Warnung · höhere Stufe der KI gilt · „nicht geprüft“ einmal' };
    },
  },
  {
    name: 'FA4 · Ergebniskarte · Eine Gartenrose bekommt keinen „Vollständigen Eintrag“ einer Wildrose, ihr Foto geht an keine andere Art, der Vergleich fragt nach ihr selbst — und der Namensvetter heisst beim Latein',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], fragen = [], lernt = window.gsAutoEnrichNewSpecies;
      try {
        window.gsAutoEnrichNewSpecies = null;   // gelernt wird in FA7: Der Zeitgeber liefe hier in den nächsten Fall hinein
        window._gsFetch = (u) => { fragen.push(decodeURIComponent(String(u))); return Promise.resolve(new Response('{}', { status: 404 })); }; window.sbFetch = (u) => { fragen.push(decodeURIComponent(String(u))); return Promise.resolve({ data: [], error: null }); }; window.sbIsLoggedIn = () => true;
        window._gsLastScanB64 = K.bild('#c47').split(',')[1]; window._gsLastScanMt = 'image/png'; switchTab('scanner'); const el = document.getElementById('scan-result');
        const zeig = (name, latin, mehr) => { showScanResult(Object.assign({ name, latin, category: 'wildpflanze', confidence: 93, toxicity: 0, edible: false, description: 'Eine Pflanze.', _scanId: 'fa4' }, mehr), { erneut: true }); el.querySelectorAll('details').forEach((d) => { d.open = true; });
          return { text: el.textContent.replace(/\s+/g, ' '), knopf: (re) => [...el.querySelectorAll('button')].find((b) => re.test(b.textContent)), ziel: (b) => { const m = b && /(?:openDetail|gsContributeScanPhoto|gsAddSpeciesToGarden)\('([^']+)'/.exec(b.getAttribute('onclick')); return m ? (DB.find((s) => s && s.id === m[1]) || {}).lat : ''; } }; };
        for (const [n, l, vetter] of [['Rose', 'Rosa hybrida', ''], ['Edelrose', 'Rosa hybrida', 'Rosa gallica'], ['Lavendel', 'Lavandula × intermedia', 'Lavandula angustifolia']]) {
          const k = zeig(n, l); if (k.knopf(/Vollständiger Eintrag/)) f.push(n + ' / ' + l + ': „Vollständiger Eintrag“ von ' + k.ziel(k.knopf(/Vollständiger Eintrag/))); if (!k.knopf(/KI-Antwort/)) f.push(n + ': der Weg zur KI-Antwort fehlt');
          if (k.knopf(/Foto zur Art beitragen/)) f.push(n + ': das Foto ginge an ' + k.ziel(k.knopf(/Foto zur Art beitragen/))); const v = k.knopf(/In der Liste unter/); if ((v ? k.ziel(v) : '') !== vetter || (v && v.textContent.indexOf(vetter) < 0)) f.push(n + ': Namensvetter „' + (v ? v.textContent : 'keiner') + '“ statt „' + (vetter || 'keiner') + '“');
          fragen.length = 0; Object.keys(_wCache).forEach((x) => { delete _wCache[x]; }); gsScanVergleichOeffnen(); await K.bis(() => fragen.some((u) => /wikipedia/.test(u)), 3000); const wiki = fragen.filter((u) => /wikipedia/.test(u)).map((u) => u.split('/').pop()); if (!wiki.length || wiki.some((w) => l.indexOf(w) !== 0)) f.push(n + ' / ' + l + ': der Vergleich fragt nach „' + wiki.join(', ') + '“');
          const g = document.getElementById('gs-vergleich'); if (g) gsDismissOverlay(g); closeModal('detail-modal'); const nl = document.getElementById('gs-nl-body'), dm = document.getElementById('detail-modal'); nl.textContent = ''; gsShowScanSteckbrief(); const wort = nl.textContent.replace(/\s+/g, ' '); if (!/KI-Einschätzung/.test(wort) || wort.indexOf(l) < 0 || dm.classList.contains('open')) f.push(n + ': die KI-Antwort zeigt „' + (wort || dm.textContent.replace(/\s+/g, ' ')).slice(0, 80) + '“'); closeModal('gs-nl-modal'); closeModal('detail-modal');
        }
        // Gegenrichtung: Wer in der Liste steht, auch unter altem Latein oder als Gruppe, behält alles
        for (const [n, l, art] of [['Bärlauch', 'Allium ursinum', 'Allium ursinum'], ['Rosmarin', 'Rosmarinus officinalis', 'Salvia rosmarinus'], ['Rhabarber', 'Rheum rhabarbarum', 'Rheum x hybridum']]) { const k = zeig(n, l), b = k.knopf(/Vollständiger Eintrag/), c = k.knopf(/Foto zur Art beitragen/); if (k.ziel(b) !== art || k.ziel(c) !== art || k.knopf(/In der Liste unter/)) f.push(n + ': Eintrag „' + k.ziel(b) + '“, Foto an „' + k.ziel(c) + '“'); }
        const g60 = zeig('Edelrose', 'Rosa hybrida', { confidence: 55 }), gb = g60.knopf(/Zu Garten/); if (!gb || /gsAddSpeciesToGarden/.test(gb.getAttribute('onclick'))) f.push('„Zu Garten/Wohnung“ übernimmt ' + (gb ? g60.ziel(gb) : 'nichts')); if (!/gsAddSpeciesToGarden/.test(zeig('Bärlauch', 'Allium ursinum', { confidence: 55 }).knopf(/Zu Garten/).getAttribute('onclick'))) f.push('Bärlauch geht nicht mehr mit seinem Eintrag in den Garten');
      } finally { window.gsAutoEnrichNewSpecies = lernt; zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '3 Funde ohne Eintrag: KI-Antwort, Bild und Garten unter eigenem Namen, Foto an niemanden · 3 mit Eintrag unverändert' };
    },
  },
  {
    name: 'FA5 · Der Scan hinter der Karte nennt die Art nicht falsch: kein „Vollständiger Eintrag“ zum Namensvetter, sondern der Satz und ein Knopf mit dessen Latein, der dorthin führt',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [];
      try {
        K.lege([K.scan('d1', 'Edelrose', 'Rosa hybrida', 5), K.scan('d2', 'Nelke', 'Dianthus zzzensis', 6), K.scan('d3', 'Rosmarin', 'Rosmarinus officinalis', 7)], [], []); K.auf(); await K.warte(200);
        const auf = async (n) => { const k = K.karte(n); if (!k) return null; if (k.el.getAttribute('onclick').indexOf('gsKarteiScan') < 0) return { direkt: true }; k.el.click(); await K.warte(80); return { el: document.getElementById('scan-detail-modal') }; };
        for (const [n, vetter] of [['Edelrose', 'Rosa gallica'], ['Nelke', '']]) { const d = await auf(n); if (!d || !d.el) { f.push(n + ': öffnet nicht den Scan'); continue; }
          if (!/steht nicht in unserer Artenliste/.test(d.el.textContent)) f.push(n + ': der Satz fehlt'); const knoepfe = [...d.el.querySelectorAll('button')], v = knoepfe.find((b) => /In der Liste unter/.test(b.textContent)), falsch = knoepfe.find((b) => /openDetail/.test(b.getAttribute('onclick') || '') && b !== v);
          if (falsch) f.push(n + ': „' + falsch.textContent.trim() + '“ führt zu einer anderen Art'); if ((v ? v.textContent.split(': ')[1] : '') !== vetter) f.push(n + ': Knopf „' + (v ? v.textContent : 'keiner') + '“');
          if (v) { v.click(); await K.bis(() => document.getElementById('detail-modal').classList.contains('open'), 2000); const dm = document.getElementById('detail-modal'); if (!dm.classList.contains('open') || dm.textContent.indexOf(vetter) < 0 || document.getElementById('scan-detail-modal')) f.push(n + ': der Knopf öffnet ' + vetter + ' nicht allein'); closeModal('detail-modal'); K.auf(); await K.warte(80); } else closeScanDetail(); }
        const r = await auf('Rosmarin'); if (!r || !r.direkt) f.push('Rosmarin öffnet nicht seinen Eintrag');
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Edelrose: Satz und Rosa gallica beim Latein · Nelke: nur der Satz · Rosmarin öffnet seinen Eintrag' };
    },
  },
  {
    name: 'FA6 · Selbst korrigiert: Wer „Rose“ eintippt, bekommt weder Rosa elliptica noch deren Beschreibung — die Warnung einer giftigen Art kommt trotzdem mit, und „Bärlauch“ bringt sein Latein',
    lauf: async () => {
      const f = [], art = (o) => _gsScanNeueArt({ name: 'Hundsrose', latin: 'Rosa canina', category: 'wildpflanze', description: 'KI', _scanId: 'x' }, o, 'korrektur');
      const r = art({ name: 'Rose' }); if (r.latin || r.description || r.habitat || r.family) f.push('„Rose“ bringt ' + JSON.stringify([r.latin, r.description, r.habitat, r.family]).slice(0, 140));
      const g = art({ name: 'Edelrose', latin: 'Rosa hybrida' }); if (g.latin !== 'Rosa hybrida' || g.description) f.push('„Edelrose (Rosa hybrida)“ beschreibt ' + g.latin + ': ' + String(g.description).slice(0, 60));
      const b = art({ name: 'Bärlauch' }), bl = DB.find((s) => s && s.lat === 'Allium ursinum' && s.name === 'Bärlauch'); if (b.latin !== 'Allium ursinum' || !b.description) f.push('„Bärlauch“: ' + b.latin + ', ohne Beschreibung');
      // „Karotten (Rüebli)“, und „Winterling“, den die Liste nur ungeprüft führt: Heisst nur eine Art so, kommt ihr Latein mit. „Linde“, „Gurke“ und „Birke“ heissen mehrere. Ein Latein aus einem Lesefehler („Galanthus vernum“) macht aus einem Namen nicht zwei Arten: gesucht wird irgendein solcher Name
      const klein = (x) => String(x || '').toLowerCase(), LL = DB.filter((s) => s && !s._eigen && s.name && s.lat), lese = LL.find((s) => s._unverified && !_gsNameUnbelegt(s) && /^[A-Z][a-z]+ [a-z]/.test(s.lat) && LL.some((x) => x.name === s.name && _gsNameUnbelegt(x)) && !LL.some((x) => x !== s && !_gsNameUnbelegt(x) && _gsNormLat(x.lat) !== _gsNormLat(s.lat) && klein(x.name).indexOf(klein(s.name)) >= 0)); if (!lese) f.push('Aufbau: kein Lesefehler');
      const anders = [['Rüebli', 'Daucus carota subsp. sativus'], ['Winterling', 'Eranthis hiemalis'], ['Sonnenblume', 'Helianthus annuus'], lese ? [lese.name, lese.lat] : ['Rüebli', 'Daucus carota subsp. sativus'], ['Linde', ''], ['Gurke', ''], ['Birke', ''], ['Kaktus', '']].map(([n, l]) => [n, l, art({ name: n }).latin]).filter((x) => x[1] !== x[2]); if (anders.length) f.push(anders.map((x) => '„' + x[0] + '“ bringt „' + x[2] + '“ statt „' + x[1] + '“').join(', '));
      // Die Warnung hängt am Namen, nicht am Binomen
      const e = art({ name: 'Blauer Eisenhut', latin: 'Aconitum carmichaelii' }), l = gsMatchScanToDb('Blauer Eisenhut', 'Aconitum carmichaelii'); if (!l || e._tox_liste !== Number(l.tox) || e.warning !== (l.warning || '') || e.lookalike_warning !== (l.lookalike || '')) f.push('Eisenhut anderer Art: Stufe ' + e._tox_liste + ', Warnung „' + String(e.warning).slice(0, 40) + '“'); if (e.latin !== 'Aconitum carmichaelii') f.push('Eisenhut heisst jetzt ' + e.latin);
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Rose ohne Latein, Edelrose mit eigenem, Bärlauch mit dem der Liste, vier Namen einer einzigen Art mit ihrem, vier Gruppen ohne · Eisenhut anderer Art trägt Stufe und Warnung' };
    },
  },
  {
    name: 'FA7 · Gelernt wird, was die Liste nicht kennt: Die Gartenrose kommt in die Artenliste und bleibt nach dem Neuladen, einmal je Art — Rosmarin, Rhabarber und Usambaraveilchen stehen schon da; Entfernen nimmt nur die eine',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], eigene = () => DB.filter((s) => s && s._eigen).map((s) => s.name + ' / ' + s.lat).sort().join(' | '), uid = localStorage.getItem('gs_sb_uid');
      try {
        window.sbFetch = () => Promise.resolve({ data: [{}], error: null }); K.lege([], [], []);
        const scan = (name, latin, conf, id) => { const r = { name, latin, confidence: conf, category: 'wildpflanze', toxicity: 0, edible: false, description: 'x', _scanId: id }; if (conf >= 95) gsSaveConfirmedScan(r); else gsAutoEnrichNewSpecies(r); return r; };
        // Schreiber 1 (ab 95 %) und Schreiber 2 (darunter): je zweimal dieselbe Rose, dazu eine zweite Art gleichen Namens
        scan('Rose', 'Rosa hybrida', 97, 's1'); scan('Rose', 'Rosa × hybrida', 98, 's2'); scan('Rose', 'Rosa zzzensis', 97, 's3'); await K.warte(60); if (eigene() !== 'Rose / Rosa hybrida | Rose / Rosa zzzensis') f.push('ab 95 %: ' + (eigene() || 'nichts gelernt'));
        [['Rosmarin', 'Rosmarinus officinalis'], ['Rhabarber', 'Rheum rhabarbarum'], ['Usambaraveilchen', 'Streptocarpus ionanthus'], ['Bärlauch', 'Allium ursinum'], ['Rose', 'Rosa sp.']].forEach(([n, l], i) => scan(n, l, 97, 'n' + i)); await K.warte(60); if (eigene() !== 'Rose / Rosa hybrida | Rose / Rosa zzzensis') f.push('doppelt gelernt: ' + eigene());
        gsEigeneArtenLaden('start'); if (eigene() !== 'Rose / Rosa hybrida | Rose / Rosa zzzensis') f.push('nach dem Neuladen: ' + (eigene() || 'weg'));
        if (typeof gsAutoEnrichNewSpecies === 'function') { K.lege([], [], []); await Promise.resolve(scan('Nelke', 'Dianthus yyyensis', 88, 'u1')); await Promise.resolve(scan('Nelke', 'Dianthus zzzensis', 88, 'u2')); await Promise.resolve(scan('Nelke', 'Dianthus yyyensis L.', 88, 'u3')); await K.warte(120); if (eigene() !== 'Nelke / Dianthus yyyensis | Nelke / Dianthus zzzensis') f.push('unter 95 %: ' + (eigene() || 'nichts gelernt')); }
        // Die Suche findet sie neben dem Eintrag der Liste, die Karte sagt „neu gelernt“
        K.lege([K.scan('k1', 'Rose', 'Rosa hybrida', 5), K.scan('k2', 'Rose', 'Rosa zzzensis', 6)], [], [['Rosa hybrida', 1], ['Rosa zzzensis', 2]].map(([lat]) => ({ name: 'Rose', lat, uid, tox: null })));
        const zu = ['Rosa hybrida', 'Rosa zzzensis', 'Rosa fremdis'].map((l) => (_gsEigeneArtZu('Rose', l) || {}).lat || '–').join('|'); if (zu !== 'Rosa hybrida|Rosa zzzensis|–') f.push('zugeordnet: ' + zu);
        K.auf(); await K.warte(150); const karten = K.karten().map((k) => k.lat + (/neu gelernt/.test(k.text) ? '✓' : '')).join('|'); if (karten !== 'Rosa hybrida✓|Rosa zzzensis✓') f.push('Karten: ' + karten);
        // Entfernen: nur die eine
        window.gsConfirmModal = () => Promise.resolve(true); const weg = _gsEigeneArtZu('Rose', 'Rosa hybrida'); if (!weg) f.push('zum Entfernen steht die Gartenrose nicht in der Liste'); else await gsEigeneArtEntfernen(weg.id); await K.warte(80); if (eigene() !== 'Rose / Rosa zzzensis') f.push('nach dem Entfernen: ' + (eigene() || 'beide weg'));
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'je Schreiber zwei Rosen bzw. Nelken, keine doppelt · fünf bekannte Funde nicht gelernt · Neuladen, Karte, Entfernen je Art' };
    },
  },
  {
    name: 'FA8 · Eine gelernte Art mit dem Namen einer giftigen macht nichts leiser: Die Erkennung nimmt weiter den Eintrag der Liste, Linas Gegenprobe warnt gleich, und die Zeile für die KI nennt dieselbe höchste Stufe',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], namen = ['Blauer Eisenhut', 'Maiglöckchen', 'Herbstzeitlose', 'Tollkirsche', 'Eibe', 'Gewöhnlicher Goldregen', 'Grüner Knollenblätterpilz', 'Fliegenpilz', 'Efeu', 'Echter Buchsbaum'];
      try {
        K.lege([], [], []); const mess = () => namen.map((n) => { const fr = 'Kann ich ' + n + ' essen?', t = _gsArtenTreffer(fr), z = _gsLinaArtenZeile(fr, fr), m = gsMatchScanToDb(n, 'Zzzus fremdus');
          return [_gsLinaSicherheit('Ja, ' + n + ' kannst du essen.', t) || '', _gsLinaSicherheit('Ja, das geht.', t) || '', (z.match(/TÖDLICH|stark giftig|mässig giftig|gering giftig|nicht giftig/g) || []).sort().join('+'), m ? m.id + (m._eigen ? ' EIGEN' : '') : 'keiner']; });
        const vor = mess(); const fremd = namen.filter((n) => !DB.some((s) => s && s.name === n)); if (fremd.length) f.push('nicht in der Liste: ' + fremd.join(', ')); if (vor.filter((x) => x[0]).length < 9) f.push('nur ' + vor.filter((x) => x[0]).length + ' von 10 Zusagen warnen schon ohne die gelernte Art');
        K.lege([], [], namen.map((n, i) => ({ name: n, lat: 'Zzzus fremdus' + 'abcdefghij'[i], uid: localStorage.getItem('gs_sb_uid'), tox: null }))); if (DB.filter((s) => s && s._eigen).length !== 10) f.push('gelernt: ' + DB.filter((s) => s && s._eigen).length + ' von 10');
        mess().forEach((x, i) => { const a = vor[i]; ['Zusage', 'kurzes Ja', 'Zeile für die KI', 'Erkennung'].forEach((w, j) => { if (x[j] !== a[j]) f.push(namen[i] + ' · ' + w + ': „' + String(a[j]).slice(0, 50) + '“ → „' + String(x[j]).slice(0, 50) + '“'); }); });
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '10 giftige Namen, je mit einer gelernten Art gleichen Namens: Erkennung, zwei Zusagen und die Zeile für die KI unverändert' };
    },
  },
  {
    name: 'FA9 · Zwei Arten mit demselben deutschen Namen bleiben zwei: Wer den Scan der einen löscht, löscht nicht die andere, und keine zeigt auf den Scan der anderen — auch wenn der volle Speicher sie nur bis zum Neuladen hält',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], eigene = () => DB.filter((s) => s && s._eigen).map((s) => s.lat).sort().join(' | ');
      try {
        const a = K.scan('w1', 'Rose', 'Rosa hybrida', 30), b = K.scan('w2', 'Rose', 'Rosa zzzensis', 20), c = K.scan('w3', 'Rose', 'Rosa × hybrida', 10), gelernt = [K.art('11', 'Rose', 'Rosa hybrida', { scan_id: 'w1' }), K.art('12', 'Rose', 'Rosa zzzensis', { scan_id: 'w2' })];
        const was = (l) => _gsScanMitArt(a, l).map((x) => x.c.lat + (x.weg ? ' geht' : x.an ? ' → ' + x.an.id : ' bleibt')).join(' | ');
        K.lege([a, b], gelernt, []); if (was([b]) !== 'Rosa hybrida geht | Rosa zzzensis bleibt') f.push('einziger Scan der Gartenrose gelöscht: ' + was([b]));
        K.lege([a, b, c], gelernt, []); if (was([b, c]) !== 'Rosa hybrida → w3 | Rosa zzzensis bleibt') f.push('es gibt einen zweiten Scan der Gartenrose: ' + was([b, c]));
        // Der Speicher war voll: Beide stehen nur in der Sitzung
        K.lege([], [], []); ['Rosa hybrida', 'Rosa zzzensis'].forEach((lat) => _gsEigeneArtMerken({ name: 'Rose', lat, tox: null, uid: localStorage.getItem('gs_sb_uid') }, 'scan')); gsEigeneArtenLaden('neu'); if (eigene() !== 'Rosa hybrida | Rosa zzzensis') f.push('in der Sitzung: ' + (eigene() || 'nichts'));
        _gsEigeneArtVergessen('scan', 'Rose', 'Rosa hybrida'); gsEigeneArtenLaden('neu'); if (eigene() !== 'Rosa zzzensis') f.push('nach dem Löschen der einen steht da: ' + (eigene() || 'keine mehr'));
        _gsEigeneArtVergessen('scan', 'Rose'); gsEigeneArtenLaden('neu'); if (eigene()) f.push('ohne Latein bleibt „' + eigene() + '“ stehen');
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Scan gelöscht: nur seine Art geht, ein zweiter Scan derselben Art übernimmt · dasselbe bei vollem Speicher' };
    },
  },
  {
    name: 'FA10 · Verlauf · „in DB“ steht nur, wo die Liste die Art kennt, nicht einen Namensvetter: Zahl oben, Abzeichen und beide Filter — und gezählt werden so viele Arten wie in der Kartei',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [];
      try {
        // Beide Orchideen gehen an den Eintrag der Gruppe: Es bleiben zwei Arten
        const funde = [['Rose', 'Rosa hybrida', 0], ['Edelrose', 'Rosa hybrida', 0], ['Nelke', 'Dianthus zzzensis', 0], ['Lavendel', 'Lavandula × intermedia', 0], ['Wulstling', 'Amanita sp.', 0], ['Rosmarin', 'Rosmarinus officinalis', 1], ['Rhabarber', 'Rheum rhabarbarum', 1], ['Bärlauch', 'Allium ursinum', 1], ['Bärlauch', 'Allium ursinum', 1]];
        const gruppe = DB.find((s) => s && !s._unverified && !s._eigen && /^[A-Z][a-z]+ (?:sp|spp)\.?$/.test(s.lat || '') && _gsFundIstArt(gsMatchScanToDb(s.name, s.lat.split(' ')[0] + ' zzzensis'), s.lat.split(' ')[0] + ' zzzensis', s.name) === 'gruppe'); if (!gruppe) f.push('Aufbau: kein Eintrag für eine ganze Gattung'); else ['zzzensis', 'yyyensis'].forEach((x) => funde.push([gruppe.name, gruppe.lat.split(' ')[0] + ' ' + x, 1]));
        K.lege(funde.map(([n, l], i) => K.scan('fv' + i, n, l, 60 + i * 5)), [], []);
        const arten = K.auf().length; closeScanHistoryFull(); openScanHistoryFull('verlauf');
        const zeilen = () => [...document.querySelectorAll('#scan-history-list [data-uid]')].map((z) => [z.querySelector('[style*="font-weight:800"]').textContent.trim(), /in DB/.test(z.textContent)]), soll = funde.filter((x) => x[2]).length, kopf = document.getElementById('scan-history-stats').textContent.replace(/\s+/g, ' ');
        if (zeilen().length !== funde.length) f.push('Aufbau: ' + zeilen().length + ' Zeilen'); const falsch = zeilen().filter(([n, db], i) => db !== !!funde[i][2]).map((x) => x[0] + (x[1] ? ' heisst „in DB“' : ' fehlt „in DB“')); if (falsch.length) f.push(falsch.join(', '));
        if (kopf.indexOf(soll + ' in DB') < 0) f.push('oben: „' + kopf.slice(0, 60) + '“ statt ' + soll + ' in DB'); if ((/(\d+) Arten/.exec(kopf) || [])[1] !== String(arten)) f.push('oben: „' + kopf.slice(0, 40) + '“, die Kartei hat ' + arten + ' Karten');
        gsScanHistSetFilter('indb'); if (zeilen().length !== soll) f.push('Filter „in DB“: ' + zeilen().length); gsScanHistSetFilter('unknown'); const un = zeilen().map((x) => x[0]).join(', '); if (un !== funde.filter((x) => !x[2]).map((x) => x[0]).join(', ')) f.push('Filter „unbekannt“: ' + un); gsScanHistSetFilter('all');
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '11 Scans: 6 in der Liste, 5 nur gleichen Namens · dieselbe Zahl von Arten wie in der Kartei' };
    },
  },
  {
    name: 'FA11 · Kartei · Eine Form, die die Liste nicht führt, hat ihre eigene Karte: Die Bittermandel steht nicht bei der Mandel, trägt die Warnung der KI und führt zu ihrem Scan, nie zur essbaren Mandel',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [];
      try {
        const wort = (n) => _gsToxWort(toxInfo(n)), offen = _gsToxWort(_gsToxInfo({}));
        // Name, Latein, Stufe der KI, Latein auf der Karte ('' = steht schon auf einer), Marke, wohin sie führt
        const funde = [['Mandel', 'Prunus dulcis', 0, 'Prunus dulcis', '', 'ART'], ['Bittermandel', 'Prunus dulcis var. amara', 4, 'Prunus dulcis var. amara', wort(4) + ' laut KI', 'SCAN'], ['Korkenzieherhasel', 'Corylus avellana f. contorta', 0, 'Corylus avellana f. contorta', offen, 'SCAN'],
          ['Pfirsich', 'Prunus persica', 0, 'Prunus persica', '', 'ART'], ['Nektarine', 'Prunus persica var. nucipersica', 0, 'Prunus persica var. nucipersica', '', 'ART'], ['Weisskohl', 'Brassica oleracea var. capitata', 0, 'Brassica oleracea var. capitata', '', 'ART'], ['Rotkohl', 'Brassica oleracea var. capitata f. rubra', 0, 'Brassica oleracea var. capitata f. rubra', '', 'ART'],
          ['Roter Fingerhut', 'Digitalis purpurea subsp. purpurea', 0, 'Digitalis purpurea', wort(4), 'ART'], ['Fingerhut', 'Digitalis purpurea L.', 0, ''], ['Weisser Fingerhut', 'Digitalis purpurea f. albiflora', 0, 'Digitalis purpurea f. albiflora', wort(4), 'SCAN'], ['Zwergwacholder', 'Juniperus communis var. saxatilis', 4, 'Juniperus communis var. saxatilis', wort(4) + ' laut KI', 'SCAN'],
          ['Pfefferminze', 'Mentha x piperita', 0, 'Mentha × piperita', '', 'ART'], ['Bärentraube', 'Arctostaphylos uva ursi', 0, 'Arctostaphylos uva-ursi', wort(1), 'ART'], ['Bärentraube', 'Arctostaphylos uva-ursi', 0, ''], ['Zierpflaume', 'Prunus cerasifera', 0, 'Prunus cerasifera', '', 'ART']];
        K.lege(funde.map(([n, l, s], i) => K.scan('ff' + i, n, l, 60 + i * 5, { tox: s })), [], []); const karten = K.auf(); await K.warte(200);
        const einzeln = funde.filter((x) => x[3]); if (karten.length !== einzeln.length) f.push(karten.length + ' Karten statt ' + einzeln.length + ': ' + karten.map((k) => k.name + ' / ' + k.lat).join(', '));
        einzeln.forEach(([n, , , lat, marke, wohin]) => { const k = karten.find((x) => x.name === n); if (!k) { f.push(n + ': keine eigene Karte'); return; }
          if (k.lat !== lat) f.push(n + ' steht als „' + k.lat + '“ da'); const m = [...k.el.querySelectorAll('.gs-kk-marke')].map((x) => x.textContent.replace(/^\S+\s/, '').trim()).join('|'); if (m !== marke) f.push(n + ': Marke „' + m + '“ statt „' + marke + '“');
          const art = /^openDetail\(/.test(k.el.getAttribute('onclick')); if (art !== (wohin === 'ART')) f.push(n + ' führt ' + (art ? 'zur Art der Liste' : 'zum Scan')); });
        ['Roter Fingerhut', 'Bärentraube'].forEach((n) => { const k = karten.find((x) => x.name === n); if (k && !/2× gescannt/.test(k.text)) f.push(n + ': die Grundform steht nicht bei ihrer Art (' + k.text + ')'); });
        // Gezählt werden Arten: Mandel und Bittermandel sind eine
        const zahl = () => document.getElementById('gs-kartei-zahl').textContent.trim(); if (!/^9 Arten/.test(zahl())) f.push('oben steht „' + zahl() + '“ statt 9 Arten'); window._gsScanHistQuery = 'prunus dulcis'; _gsKarteiSieben(); if (!/^1 von 9 Arten/.test(zahl()) || K.karten().length !== 2) f.push('Suche nach der Mandel: „' + zahl() + '“, ' + K.karten().length + ' Karten'); window._gsScanHistQuery = ''; _gsKarteiSieben();
        const bitter = K.karte('Bittermandel'); if (bitter) { bitter.el.click(); await K.bis(() => document.getElementById('scan-detail-modal')); const d = document.getElementById('scan-detail-modal'), w = d ? d.textContent : ''; if (!/Bittermandel/.test(w) || !/var\. amara/.test(w)) f.push('Ein Tipp auf die Bittermandel öffnet nicht ihren Scan'); if (/Ungiftig|Essbar/.test(w)) f.push('Ihr Scan sagt „Ungiftig“ oder „Essbar“'); closeScanDetail(); }
        if (typeof _gsFundForm !== 'function') return { ok: false, warum: f.concat('_gsFundForm fehlt').join(' · ') };
        const nicht = DB.filter((s) => s && s.lat && !s._eigen && _gsFundForm(s, s.lat) !== '').map((s) => s.name + ' / ' + s.lat); if (nicht.length) f.push(nicht.length + ' Einträge sind nach ihrem eigenen Latein eine fremde Form: ' + nicht.slice(0, 3).join(', '));
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '15 Funde, 13 Karten, 9 Arten: 4 Formen führen zum Scan, 2 mit der Warnung der KI, eine mit der der Art, eine „nicht geprüft“ · Grundform und Küchenform wie bisher' };
    },
  },
  {
    name: 'FA12 · Kartei · Ein ungeprüfter Eintrag gibt dem Fund Namen, Bild und Seite, aber keine Entwarnung: Aus seiner Stufe 0 (Platzhalter) wird nie „Ungiftig“, sondern „Noch nicht geprüft“ — an allen gemessen, am Geissblatt gelesen',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = []; let n = 0, offen = 0, warnt = 0, vor = 0;
      try {
        const wort = _gsToxWort(_gsToxInfo({})), alle = DB.filter((s) => s && s._unverified && !s._eigen && s.name && _gsNormLat(s.lat).indexOf(' ') > 0), alt = window.getScanHistory, abl = window._gsEigeneAblagen, falsch = [], fremd = [], zusage = []; let z = null;
        window.getScanHistory = () => [z]; window._gsEigeneAblagen = () => [];
        try { alle.forEach((s) => { z = K.scan('fu', s.name, s.lat, 60); const k = _gsKarteiLesen().karten[0], m = k && _gsKarteiMarke(k); n++; const e = k && k.sp, selbst = e && _gsNormLat(e.lat) === _gsNormLat(s.lat);
          // „Pirus communis“ steht ungeprüft unter „Eberesche“, geprüft als Pyrus communis beim Birnbaum: Der geprüfte Eintrag derselben Art geht vor
          if (!e || (!selbst && (e._unverified || _gsLatForm(_gsLatArt(e.lat)) !== _gsLatForm(_gsLatArt(s.lat))))) fremd.push(s.name + ' / ' + s.lat); else if (!selbst) vor++;
          const a = _gsArtAnzeige(s); if (Math.round(Number(a.tox)) >= 1 || a.toxic) { warnt++; if (!m || !/iftig/.test(_gsToxWort(m)) || /ngiftig/.test(_gsToxWort(m))) falsch.push(s.name + ': „' + (m ? _gsToxWort(m) : 'keine Marke') + '“'); return; }
          if (!_gsArtOffen(s) || (e && !e._unverified)) return;   // dieselbe Art hat auch einen geprüften Eintrag
          offen++; if (!m || (k.nur && _gsKarteiStufe(k.nur) >= 1 ? !(m.rang >= 1) : _gsToxWort(m) !== wort)) falsch.push(s.name + ': „' + (m ? _gsToxWort(m) : 'keine Marke') + '“'); const z2 = _gsListeZumEssen({ name: s.name, latin: s.lat }); if (z2 && z2.zustand !== 'nicht_pruefbar') zusage.push(s.name + ' ' + z2.zustand); }); } finally { window.getScanHistory = alt; window._gsEigeneAblagen = abl; }
        if (n < 1300 || offen < 1200) f.push('Aufbau: ' + n + ' ungeprüfte Einträge, ' + offen + ' ohne geprüften daneben'); if (fremd.length) f.push(fremd.length + ' führen nicht zu ihrer Seite: ' + fremd.slice(0, 3).join(', ')); if (falsch.length) f.push(falsch.length + ' Karten ohne „' + wort + '“: ' + falsch.slice(0, 3).join(', ')); if (zusage.length) f.push(zusage.length + ' gelten beim Essen als geprüft: ' + zusage.slice(0, 3).join(', '));
        // Und auf dem Bildschirm: einer der 26 Einträge, die bis v33.171 „Ungiftig“ hiessen
        const g = DB.find((s) => s && s._unverified && s.lat === 'Lonicera caprifolium' && Number(s.tox) === 0); if (!g) f.push('Aufbau: kein ungeprüftes Geissblatt'); else { K.lege([K.scan('fg', g.name, g.lat, 60)], [], []); K.auf(); const k = K.karte(g.name); if (!k || k.text.indexOf(wort) < 0 || /Ungiftig|Essbar/.test(k.text)) f.push('Karte ' + g.name + ': ' + (k ? k.text : 'fehlt')); else if (!/^openDetail\(/.test(k.el.getAttribute('onclick'))) f.push(g.name + ' führt nicht zu seiner Seite'); }
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' ungeprüfte Einträge, jeder führt zu seiner Seite, ' + vor + ' zum geprüften Eintrag derselben Art: ' + offen + '-mal „Noch nicht geprüft“, ' + warnt + '-mal eine Warnung, 0-mal „Ungiftig“ · Geissblatt auf dem Bildschirm' };
    },
  },
  {
    name: 'FA13 · Scan-Ansicht · Referenzbild, „In DB öffnen“ und „Zu meinen Pflanzen“ gibt es nur für die Art des Funds, nicht für einen Namensvetter — die Giftzeile steht in jedem Fall da',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], holen = window._gsCommunityBilderHolen; const geholt = [];
      try {
        window._gsCommunityBilderHolen = async (id) => { geholt.push(id); return []; };
        const gift = DB.find((s) => s && !s._unverified && s.name === 'Blauer Eisenhut'), stark = '☠️';
        // Name, Latein, Stufe der KI, die drei Stellen, Giftzeile, „Essbar“
        const funde = [['Rose', 'Rosa hybrida', 0, false, false, false], [gift ? gift.name : '?', 'Aconitum zzzensis', 0, false, true, false], ['Bärlauch', 'Allium ursinum', 0, true, false, true], ['Rosmarin', 'Rosmarinus officinalis', 0, true, false, null], ['Bittermandel', 'Prunus dulcis var. amara', 4, true, true, false]];
        K.lege(funde.map(([n, l, s], i) => K.scan('fs' + i, n, l, 60 + i * 5, { tox: s })), [], []);
        for (let i = 0; i < funde.length; i++) { const [n, l, , drei, warnt, isst] = funde[i], hist = getScanHistory(), idx = hist.findIndex((h) => h.name === n); geholt.length = 0; openScanHistoryDetail(idx); await K.warte(180); const d = document.getElementById('scan-detail-modal'), w = d.textContent, sind = [!!document.getElementById('shd-spimg'), /openDetail\(/.test(d.innerHTML), /gsAddSpeciesToGarden\(/.test(d.innerHTML)], wer = n + ' / ' + l;
          if (sind.some((x) => x !== drei)) f.push(wer + ': Bild, Eintrag, Garten = ' + sind.join(', ')); if (!drei && !/Nicht in DB/.test(w)) f.push(wer + ': „Nicht in DB“ fehlt'); if ((geholt.length > 0) !== drei) f.push(wer + ': ' + geholt.length + ' Bilder geholt'); if (w.indexOf(stark) >= 0 !== warnt) f.push(wer + ': Giftzeile ' + (warnt ? 'fehlt' : 'zu viel')); if (isst !== null && /Essbar/.test(w) !== isst) f.push(wer + ': „Essbar“ ' + (isst ? 'fehlt' : 'steht da')); closeScanDetail(); }
        const ros = DB.find((s) => s && s.lat === 'Salvia rosmarinus'); openScanHistoryDetail(getScanHistory().findIndex((h) => h.name === 'Rosmarin')); if (document.getElementById('scan-detail-modal').innerHTML.indexOf("openDetail('" + ros.id + "')") < 0) f.push('Rosmarin führt nicht zu Salvia rosmarinus'); closeScanDetail();
      } finally { window._gsCommunityBilderHolen = holen; zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '5 Scans: 2 Namensvettern ohne die drei Stellen und ohne Bildanfrage, 3 mit · Giftzeile beim Eisenhut anderer Art und bei der Bittermandel' };
    },
  },
  {
    name: 'FA14 · Ein zweiter deutscher Name ohne Latein ist dieselbe Art: Eierschwamm, Vogelbeere und Usambaraveilchen stehen „in DB“, behalten auf der Karte ihren Namen und führen zu ihrem Eintrag — Schleierling und Zwergpfeffer heissen viele Arten und bleiben offen',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [];
      try {
        // Alle: was hinter einem Schrägstrich steht, und die gepflegten Zweitnamen mit einem Binomen
        const klein = (x) => String(x || '').toLowerCase().trim(), namen = [], offen = []; let n = 0;
        const art = (s, lat) => _gsNormLat(s.lat) === _gsNormLat(lat), liste = DB.filter((s) => s && !s._eigen && s.lat), zweite = (x, lat) => !liste.some((s) => art(s, lat) && klein(s.name) === klein(x)) && liste.some((s) => s.lat.split(' ')[0] === lat.split(' ')[0] && !art(s, lat) && klein(s.name).split(/[^a-zà-ÿ-]+|-/).indexOf(klein(x)) >= 0);
        DB.forEach((s) => { if (!s || s._unverified || s._eigen || String(s.name).indexOf('/') < 0 || /\(/.test(s.name)) return; String(s.name).split('/').forEach((x) => { x = x.trim(); if (x.length > 4) (zweite(x, s.lat) ? offen : namen).push([x, s.lat]); }); });
        Object.keys(GS_SYNONYMS).forEach((k) => { const z = [].concat(GS_SYNONYMS[k]).filter((x) => x.indexOf(' ') > 0); if (z.length) namen.push([k, z[0]]); });
        const falsch = namen.filter(([x, lat]) => { const t = gsMatchScanToDb(x, ''); n++; return !t || t._unverified || !_gsFundIstArt(t, '', x); }).map((x) => x[0]); if (n < 40 || falsch.length) f.push(falsch.length + ' von ' + n + ' zweiten Namen zählen nicht: ' + falsch.slice(0, 5).join(', '));
        const offene = offen.map((x) => x[0]).filter((x) => /\//.test((gsMatchScanToDb(x, '') || {}).name)).concat('Zwergpfeffer', 'Korbmarante').filter((x) => { const t = gsMatchScanToDb(x, ''); return !t || _gsFundIstArt(t, '', x); }); if (offene.length || offen.length < 2) f.push('steht für eine einzelne Art: ' + offene.join(', ') + ' (offen: ' + offen.map((x) => x[0]).join(', ') + ')');
        // Auf dem Bildschirm
        const funde = [['Eierschwamm', 'Cantharellus cibarius'], ['Vogelbeere', 'Sorbus aucuparia'], ['Usambaraveilchen', 'Saintpaulia ionantha'], ['Zwergpfeffer', '']];
        K.lege(funde.map(([x], i) => K.scan('fz' + i, x, '', 60 + i * 5)), [], []); K.auf(); await K.warte(150);
        funde.forEach(([x, lat]) => { const k = K.karte(x); if (!k) { f.push(x + ': keine Karte unter diesem Namen (' + K.karten().map((y) => y.name).join(', ') + ')'); return; } const id = (/^openDetail\('([^']+)'/.exec(k.el.getAttribute('onclick')) || [])[1], art = id ? DB.find((s) => s && s.id === id) : null; if ((art ? art.lat : '') !== lat) f.push(x + ' führt zu ' + (art ? art.lat : 'keinem Eintrag')); if (lat ? k.lat !== lat : !/Art nicht bestimmt/.test(k.text)) f.push(x + ': ' + k.text); });
        closeScanHistoryFull(); openScanHistoryFull('verlauf'); const db = [...document.querySelectorAll('#scan-history-list [data-uid]')].map((z) => /in DB/.test(z.textContent)); if (db.join() !== 'true,true,true,false') f.push('Verlauf „in DB“: ' + db.join());
        const e = _gsScanNeueArt({ name: 'Pilz', latin: 'Zzzus zzzus', category: 'pilz', description: 'KI', _scanId: 'x' }, { name: 'Eierschwamm' }, 'korrektur'); if (e.latin !== 'Cantharellus cibarius' || !e.description || e.description === 'KI') f.push('„Eierschwamm“ eingetippt: Latein „' + (e.latin || '') + '“');
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: namenZahl() + ' zweite Namen stehen für ihre Art · 4 Namen ganzer Gattungen nicht · Karte, Verlauf und Korrektur gelesen' };
      function namenZahl() { return Object.keys(GS_SYNONYMS).filter((k) => [].concat(GS_SYNONYMS[k]).some((x) => x.indexOf(' ') > 0)).length + '+'; }
    },
  },
  {
    name: 'FA15 · Zwei Funde mit demselben fremden Latein teilen eine Karte, und sie warnt, gleich welcher der neuere ist: Eisenhut und Herbst-Eisenhut — an jedem giftigen Namen der Liste gemessen, in beiden Reihenfolgen',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], alt = window.getScanHistory, abl = window._gsEigeneAblagen; let zahl = 0;
      try {
        const seen = Object.create(null), gift = []; DB.forEach((s) => { if (!s || s._eigen || !s.name || seen[s.name]) return; const t = gsMatchScanToDb(s.name, 'Zzzus fremdus'), a = t ? _gsArtAnzeige(t) : null; if (a && (Math.round(Number(a.tox)) >= 1 || a.toxic)) { seen[s.name] = 1; gift.push([s.name, _gsToxWort(Math.round(Number(a.tox)) >= 1 ? _gsToxInfo(a) : toxInfo(3))]); } }); zahl = gift.length; if (zahl < 700) f.push('Aufbau: nur ' + zahl + ' giftige Namen');
        const lat = (i) => 'Zzzus fremdus' + [i % 26, Math.floor(i / 26) % 26, Math.floor(i / 676)].map((z) => String.fromCharCode(97 + z)).join(''); window._gsEigeneAblagen = () => [];
        [['Zzzkraut', 'ein unbekannter Name'], ['Bärlauch', 'ein harmloser Name der Liste']].forEach(([partner, was]) => [0, 1].forEach((neuer) => { window.getScanHistory = () => [].concat(...gift.map(([n], i) => [K.scan('g' + i, n, lat(i), 100 + (neuer ? 50 : 0)), K.scan('p' + i, partner, lat(i), 100 + (neuer ? 0 : 50))]));
          const karten = _gsKarteiLesen().karten, nach = Object.create(null); karten.forEach((k) => { nach[_gsNormLat(k.lat)] = k; }); if (karten.length !== zahl) f.push(karten.length + ' Karten statt ' + zahl); const stumm = gift.filter(([n, wort], i) => { const k = nach[_gsNormLat(lat(i))], m = k && _gsKarteiMarke(k); return !m || _gsToxWort(m) !== wort; }); if (stumm.length) f.push(was + (neuer ? ', älter' : ', neuer') + ': ' + stumm.length + ' von ' + zahl + ' ohne Warnung, z. B. ' + stumm.slice(0, 3).map((x) => x[0]).join(', ')); }));
      } finally { window.getScanHistory = alt; window._gsEigeneAblagen = abl; zurueck(); }
      return f.length ? { ok: false, warum: [...new Set(f)].join(' · ') } : { ok: true, info: zahl + ' giftige Namen, je mit einem zweiten Fund desselben Lateins, beide Reihenfolgen: dieselbe Warnung' };
    },
  },
  {
    name: 'FA16 · Das Fenster hinter der Karte warnt wie die Karte: Marke, Warntext des Namensvetters und bei einer Form der Satz statt „In Datenbank öffnen“ — die Bittermandel führte über ihren Scan zur essbaren Mandel',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [];
      try {
        const wort = (n) => _gsToxWort(toxInfo(n)), warn = (n) => String((_gsArtAnzeige(gsMatchScanToDb(n, '')) || {}).warning || '').slice(0, 30), marke = (el) => [...el.querySelectorAll('.gs-kk-marke:not(.gs-kk-neu)')].map((x) => x.textContent.replace(/^\S+\s/, '').trim()).join('|');
        // Name, Latein, Stufe der KI, Marke, Warntext, Knopf zu …
        const funde = [['Herbst-Eisenhut', 'Aconitum carmichaelii', 0, wort(5), '', 'Aconitum napellus'], ['Eisenhut', 'Aconitum carmichaelii', 0], ['Bärlauch', 'Allium zzzensis', 0, '', warn('Bärlauch'), 'Allium ursinum'], ['Bittermandel', 'Prunus dulcis var. amara', 4, wort(4) + ' laut KI', 'nicht geprüft', 'Prunus dulcis'],
          ['Korkenzieherhasel', 'Corylus avellana f. contorta', 0, _gsToxWort(_gsToxInfo({})), 'nicht geprüft', 'Corylus avellana'], ['Zzzkraut', 'Zzzus zzzus', 3, wort(3) + ' laut KI', '', ''], ['Zzzblume', 'Zzzia zzzia', 0, '', '', '']];
        K.lege(funde.map(([n, l, s], i) => K.scan('fw' + i, n, l, 60 + i * 5, { tox: s })), [], []); if (!warn('Bärlauch')) f.push('Aufbau: Der Bärlauch der Liste warnt nicht');
        for (const [n, , , soll, text, knopf] of funde.filter((x) => x.length > 3)) { K.auf(); await K.warte(60); const k = K.karte(n); if (!k) { f.push(n + ': keine Karte'); continue; } if (marke(k.el) !== soll) f.push(n + ': Karte „' + marke(k.el) + '“ statt „' + soll + '“'); if (/^openDetail/.test(k.el.getAttribute('onclick'))) { f.push(n + ' führt nicht zum Scan'); continue; } k.el.click(); await K.bis(() => document.getElementById('scan-detail-modal'), 2000); const d = document.getElementById('scan-detail-modal'); if (!d) { f.push(n + ': kein Fenster'); continue; }
          if (marke(d) !== soll) f.push(n + ': das Fenster sagt „' + marke(d) + '“, die Karte „' + soll + '“'); if (text && d.textContent.indexOf(text) < 0) f.push(n + ': „' + text + '“ fehlt im Fenster'); if (/In Datenbank öffnen/.test(d.textContent)) f.push(n + ': „In Datenbank öffnen“ zu einer anderen Art');
          const b = [...d.querySelectorAll('button')].filter((x) => /openDetail/.test(x.getAttribute('onclick') || '')), ziel = b.length === 1 ? (DB.find((s) => s && s.id === (/openDetail\('([^']+)'/.exec(b[0].getAttribute('onclick')) || [])[1]) || {}).lat : b.length ? b.length + ' Knöpfe' : ''; if (ziel !== knopf || (b[0] && b[0].textContent.indexOf(knopf) < 0)) f.push(n + ': Knopf „' + (b[0] ? b[0].textContent.trim() : 'keiner') + '“ → ' + ziel); closeScanDetail(); }
        // Eine Zeile im Verlauf öffnet dasselbe Fenster: auch eine Art der Liste trägt dort ihre Stufe, eine harmlose keine Entwarnung
        K.lege([K.scan('fl0', 'Fliegenpilz', 'Amanita muscaria', 60), K.scan('fl1', 'Löwenzahn', 'Taraxacum officinale', 65)], [], []); const fp = _gsKarteiMarke({ sp: gsMatchScanToDb('Fliegenpilz', 'Amanita muscaria'), stufe: 0, giftig: false });
        for (const [uid, soll] of [['h_0', fp ? _gsToxWort(fp) : '?'], ['h_1', '']]) { gsScanHistoryOpen(uid); const d = document.getElementById('scan-detail-modal'); if (!d || marke(d) !== soll || /Ungiftig/.test(d.textContent) || !/In Datenbank öffnen/.test(d.textContent)) f.push(uid + ': Marke „' + (d ? marke(d) : 'kein Fenster') + '“ statt „' + soll + '“'); closeScanDetail(); }
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '6 Karten und ihre Fenster: dieselbe Marke · Warntext des Bärlauchs · zwei Formen mit dem Satz und einem Knopf zur Art · Fliegenpilz aus dem Verlauf warnt, Löwenzahn ohne Entwarnung' };
    },
  },
  {
    name: 'FA17 · Gemerkte Arten behalten ihre Karte, auch wenn ihr Scan nicht mehr im Verlauf steht — und dieselbe Art unter einem neuen Gattungsnamen (Dicentra, Lamprocapnos) wird nicht zweimal gelernt',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], eigene = () => DB.filter((s) => s && s._eigen).map((s) => s.name + ' / ' + s.lat).sort().join(' | ');
      try {
        window.sbFetch = () => Promise.resolve({ data: [{}], error: null });
        const mark = (g) => { const m = _gsKarteiMarke(g); return m ? _gsToxWort(m) : ''; }, off = DB.find((s) => s && s._unverified && !s._eigen && s.name && s.name.length > 6 && !DB.some((x) => x !== s && x && x.name === s.name) && _gsArtOffen(s) && !(Number(s.tox) >= 1) && !s.toxic);
        const gem = [['Narzisse', 'Zzzus zzzensis'], ['Stechpalme', 'Ilex'], ['Hahnenfuß', 'Batrachium sp.'], [off ? off.name : '?', '']]; K.lege([], gem.map(([n, l], i) => K.art(String(21 + i), n, l)), []); const karten = _gsKarteiLesen().karten, stufe = (n, l) => { const t = gsMatchScanToDb(n, l), a = t && _gsArtAnzeige(t); return a ? _gsToxWort(Math.round(Number(a.tox)) >= 1 ? _gsToxInfo(a) : a.toxic ? toxInfo(3) : _gsToxInfo(a)) : ''; };
        gem.forEach(([n, l]) => { const g = karten.find((x) => x.name === n); if (!g) { f.push(n + ' / ' + (l || 'ohne Latein') + ': keine Karte'); return; } if (mark(g) !== stufe(n, l)) f.push(n + ': „' + mark(g) + '“ statt „' + stufe(n, l) + '“'); const w = _gsKarteiKarte(g), id = (/openDetail\('([^']+)'/.exec(w) || [])[1]; if (!id || !DB.some((s) => s && s.id === id)) f.push(n + ': die Karte führt nirgends hin'); });
        // Umbenannt: ein Eintrag, eine Karte
        K.lege([], [], []); [['Dicentra spectabilis', 's1'], ['Lamprocapnos spectabilis', 's2']].forEach(([latin, id]) => gsSaveConfirmedScan({ name: 'Tränendes Herz', latin, confidence: 97, category: 'zierpflanze', toxicity: 0, edible: false, _scanId: id })); await K.warte(60); if (gsMatchScanToDb('Tränendes Herz', 'Dicentra spectabilis')) f.push('Aufbau: Das Tränende Herz steht in der Liste'); if (eigene() !== 'Tränendes Herz / Dicentra spectabilis') f.push('gelernt: ' + (eigene() || 'nichts'));
        localStorage.setItem('gs_scan_history', JSON.stringify([K.scan('t1', 'Tränendes Herz', 'Dicentra spectabilis', 60), K.scan('t2', 'Tränendes Herz', 'Lamprocapnos spectabilis', 50)])); K.auf(); await K.warte(100); const h = K.karten().filter((k) => /Tränendes/.test(k.name)); if (h.length !== 1 || !/2× gescannt/.test(h[0].text) || !/neu gelernt/.test(h[0].text)) f.push('Karten: ' + h.map((k) => k.lat + ' ' + k.text).join(' ‖ '));
        // Aus einer früheren Fassung stehen beide da: Es bleibt eine, und die Kennung der anderen führt zu ihr
        const uid = localStorage.getItem('gs_sb_uid'), zwei = (a, b) => { K.lege([], [], [a, b].map((lat, i) => ({ id: 'USR_' + i, name: 'Herz ' + i, lat, uid, tox: null }))); return DB.filter((s) => s && s._eigen); };
        const eins = zwei('Dicentra spectabilis', 'Lamprocapnos spectabilis'); if (eins.length !== 1 || window._gsArtUmleitung.USR_1 !== eins[0].id) f.push('beide Namen gelernt: ' + eigene() + ', Umleitung ' + JSON.stringify(window._gsArtUmleitung));
        // Zwei Gattungen, dieselbe Endung, derselbe deutsche Name, und die Tabelle kennt sie nicht: Das genaue Binomen geht vor
        zwei('Zzzus spectabilis', 'Yyyus spectabilis').forEach((s) => { s.name = 'Tränendes Herz'; }); const zu = ['Zzzus spectabilis', 'Yyyus spectabilis'].map((l) => (_gsEigeneArtZu('Tränendes Herz', l) || {}).lat).join('|'); if (zu !== 'Zzzus spectabilis|Yyyus spectabilis') f.push('zugeordnet: ' + zu);
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '4 gemerkte Arten ohne Scan: jede mit Karte, Warnung und Ziel · das Tränende Herz unter zwei Gattungsnamen: einmal gelernt, eine Karte' };
    },
  },
  {
    name: 'FA18 · Die Seite einer gelernten Art warnt wie ihre Karte: Heisst sie wie eine giftige der Liste, steht deren Stufe da, auch wenn die KI keine nennt — mit dem Satz, woher sie kommt, und nie als Entwarnung',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'), da = (l) => DB.find((s) => s && s._eigen && s.lat === l);
      try {
        // Jeder Name ab Stufe 2, unter einem fremden Binomen gelernt
        const namen = [...new Map(DB.filter((s) => s && !s._eigen && s.name && _gsKarteiStufe(s) >= 2).map((s) => [s.name.toLowerCase(), s])).values()], leiser = [], gelernt = [], fremd = (i) => 'Zzzus z' + String(i).replace(/\d/g, (c) => 'abcdfghjkm'[c]) + 'ensis'; K.lege([], [], namen.map((s, i) => ({ id: 'USR_v' + i, name: s.name, lat: fremd(i), uid, tox: null })));
        namen.forEach((s, i) => { const e = da(fremd(i)), t = gsMatchScanToDb(s.name, fremd(i)); if (!e) return; gelernt.push(e); if (!(e.tox >= Math.round(_gsKarteiStufe(t)))) leiser.push(s.name + ' ' + e.tox); });
        if (gelernt.length < 600) f.push('Aufbau: nur ' + gelernt.length + ' gelernt'); if (leiser.length) f.push(leiser.length + ' warnen nicht: ' + leiser.slice(0, 3).join(', '));
        // Und auf dem Bildschirm. KI ohne Stufe, KI höher, KI tiefer, ein harmloser Namensvetter, keiner
        const eisen = DB.find((s) => s && s.name === 'Blauer Eisenhut' && !s._unverified), stoff = [['Blauer Eisenhut', 'Aconitum carmichaelii', null], ['Eisenhut', 'Zzzus hochensis', 5], ['Huflattich', 'Zzzus viertensis', 4], ['Holunder', 'Zzzus tiefensis', 1], ['Rosmarin', 'Zzzus harmlosis', null], ['Ganzneu', 'Zzzus neuensis', 3]];
        K.lege([], [], stoff.map(([name, lat, tox], i) => ({ id: 'USR_s' + i, name, lat, uid, tox }))); const seite = async (l) => { const e = da(l); if (!e) return null; closeModal('detail-modal'); openDetail(e.id); await K.warte(60); return document.getElementById('detail-modal').textContent.replace(/\s+/g, ' '); };
        const s0 = await seite('Aconitum carmichaelii'); if (!s0 || s0.indexOf(_gsToxWort(toxInfo(5))) < 0 || s0.indexOf('stammt aus unserer Liste, von „' + eisen.name + '“ (' + eisen.lat + ')') < 0 || !/Nicht essen/i.test(s0) || /Die KI nannte Giftstufe/.test(s0)) f.push('Blauer Eisenhut: ' + String(s0).slice(0, 200));
        const knopf = [...document.querySelectorAll('#detail-modal button')].find((b) => b.textContent.indexOf('unter „' + eisen.name + '“') > 0); if (!knopf) f.push('kein Knopf zum Namensvetter'); else { knopf.click(); await K.warte(80); if (document.getElementById('detail-modal').textContent.indexOf('Aconitum napellus') < 0) f.push('Der Knopf führt nicht zum Eintrag der Liste'); }
        const s2 = await seite('Zzzus viertensis'); if (!s2 || !/Die KI nannte Giftstufe 4/.test(s2) || /stammt aus unserer Liste/.test(s2)) f.push('KI höher als die Liste: ' + String(s2).slice(0, 160));
        const hol = da('Zzzus tiefensis'), th = Math.round(_gsKarteiStufe(gsMatchScanToDb('Holunder', 'Zzzus tiefensis'))); if (!hol || hol.tox !== th || !(th > 1)) f.push('KI tiefer: Stufe ' + (hol && hol.tox) + ' statt ' + th);
        const s4 = await seite('Zzzus harmlosis'); if (!s4 || /stammt aus unserer Liste|Ungiftig/.test(s4) || da('Zzzus harmlosis')._vetter) f.push('harmloser Namensvetter: ' + String(s4).slice(0, 160)); const s5 = await seite('Zzzus neuensis'); if (!s5 || !/Die KI nannte Giftstufe 3/.test(s5)) f.push('ohne Namensvetter: ' + String(s5).slice(0, 160));
        // Später unter einem anderen Namen gescannt: Die Karte nennt weiter die Warnung der Liste, nicht „laut KI“
        K.lege([K.scan('v1', 'Zzzkappe', 'Aconitum carmichaelii', 5)], [], [{ id: 'USR_w', name: 'Blauer Eisenhut', lat: 'Aconitum carmichaelii', uid, tox: null }]); const kw = _gsToxWort(_gsKarteiMarke(_gsKarteiLesen().karten[0]) || {}); if (kw !== _gsToxWort(_gsToxInfo(_gsArtAnzeige(eisen)))) f.push('unter anderem Namen gescannt: Marke „' + kw + '“');
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'jeder Name ab Stufe 2, fremd gelernt: dieselbe Stufe · Blauer Eisenhut mit Satz und Knopf · höhere Stufe der KI bleibt, tiefere nicht · harmloser Namensvetter schweigt' };
    },
  },
  {
    name: 'FA19 · Ein älterer Name, „cf.“ oder eine andere Schreibweise ist keine neue Art: Kiwi, Habichtskraut und Sommerflieder werden nicht gelernt und führen zu ihrem Eintrag, bei beiden Schreibern — und zählen in der Kartei wie im Verlauf',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], eigene = () => DB.filter((s) => s && s._eigen).map((s) => s.name + ' / ' + s.lat).sort().join(' | ');
      try {
        window.sbFetch = () => Promise.resolve({ data: [{}], error: null });
        const funde = [['Kiwi', 'Actinidia deliciosa', 'Actinidia chinensis'], ['Mausohr', 'Pilosella officinarum', 'Hieracium pilosella'], ['Sommerflieder', 'Buddleia davidii', 'Buddleja davidii'], ['Waldföhre', 'Pinus silvestris', 'Pinus sylvestris'], ['Tollkirsche', 'Atropa bella-donna', 'Atropa belladonna'], ['Grüner Knollenblätterpilz', 'Amanita cf. phalloides', 'Amanita phalloides'], ['Birnbaum', 'Pirus communis', 'Pyrus communis'], ['Robinie', 'Robinia pseudacacia', 'Robinia pseudoacacia'], ['Orchidee', 'Phalaenopsis sp.', 'Phalaenopsis hybrid'], ['Löwenzahn', 'Asteraceae', 'Taraxacum officinale']];
        const scan = (name, latin, conf, id) => { const r = { name, latin, confidence: conf, category: 'wildpflanze', toxicity: 0, edible: false, description: 'x', _scanId: id }; return conf >= 95 ? gsSaveConfirmedScan(r) : gsAutoEnrichNewSpecies(r); };
        for (const conf of [97, 88]) { K.lege([], [], []); for (let i = 0; i < funde.length; i++) await Promise.resolve(scan(funde[i][0], funde[i][1], conf, 'g' + i)); await K.warte(80); if (eigene()) f.push(conf + ' %, gelernt: ' + eigene()); }
        // Aus einer früheren Fassung noch in der Ablage: Der Lader nimmt sie nicht mehr auf, die Kennung führt zum Eintrag der Liste
        K.lege([], [], funde.map(([name, lat], i) => ({ id: 'USR_f' + i, name, lat, uid: localStorage.getItem('gs_sb_uid'), tox: null }))); if (eigene()) f.push('nach dem Update geladen: ' + eigene()); const um = funde.filter((x, i) => { const z = DB.find((s) => s && s.id === (window._gsArtUmleitung || {})['USR_f' + i]); return !z || z._eigen || z.lat !== x[2]; }); if (um.length) f.push('Umleitung fehlt: ' + um.map((x) => x[0] + ' → ' + ((DB.find((s) => s && s.id === window._gsArtUmleitung['USR_f' + funde.indexOf(x)]) || {}).lat || 'nichts')).join(', '));
        K.lege(funde.map(([n, l], i) => K.scan('fg' + i, n, l, 10 + i)), [], []); const karten = K.auf(); if (karten.length !== funde.length) f.push(karten.length + ' Karten');
        funde.forEach(([n, l, soll]) => { const o = _gsKarteiOrt(n, l); if (!o.sp || o.sp.lat !== soll || o.sp._unverified) f.push(n + ' / ' + l + ' → ' + (o.sp ? o.sp.lat + (o.sp._unverified ? ' (ungeprüft)' : '') : 'nichts')); });
        const kopf = () => (/(\d+) Arten/.exec(document.getElementById('scan-history-stats').textContent) || [])[1]; closeScanHistoryFull(); openScanHistoryFull('verlauf'); if (kopf() !== String(funde.length)) f.push('Verlauf zählt ' + kopf()); closeScanHistoryFull();
        // Unter einem anderen lateinischen Namen bleibt der Name der Person stehen, ausser er gehört in der Liste einer anderen Art. Nennt die KI mehr als der Eintrag, bleibt der Fund bei seinem Latein und seiner Warnung (FA21)
        const eine = (name, lat, mehr) => { K.lege([K.scan('t1', name, lat, 5, mehr)], [], []); const g = _gsKarteiLesen().karten[0] || {}; return [g.name, g.lat, _gsToxWort(_gsKarteiMarke(g) || {})].join(' / '); };
        [[eine('Knoblauchsrauke', 'Alliaria officinalis', { tox: 4, toxic: true }), 'Knoblauchsrauke / Alliaria officinalis / Stark giftig laut KI'], [eine('Knoblauchsrauke', 'Alliaria officinalis', { tox: 0, toxic: true }), 'Knoblauchsrauke / Alliaria officinalis / Giftig laut KI'], [eine('Fremdling', 'Rhus cotinus', { tox: 0, toxic: true }).replace(/^.*? \/ /, ''), 'Rhus cotinus / Giftig laut KI'], [eine('Fichte', 'Abies pectinata', { tox: 4, toxic: true }).replace(/^.*? \/ /, ''), 'Abies pectinata / Stark giftig laut KI'],
         [eine('Edeltanne', 'Abies pectinata'), 'Edeltanne / Abies alba / '], [eine('Fichte', 'Abies pectinata').replace('Weisrtanne', 'Weisstanne'), 'Weisstanne / Abies alba / '], [eine('Fremdling', 'Actinidia deliciosa', { tox: 4, toxic: true }).replace(/^.*? \/ /, ''), 'Actinidia deliciosa / ' + _gsToxWort(toxInfo(4)) + ' laut KI'], [eine('Fremdling', 'Hibiscus esculenta').replace(/^.*? \/ /, ''), 'Abelmoschus esculentus / '], [eine('Fremdling', 'Actinidia deliciosa').replace(/^.*? \/ /, ''), 'Actinidia chinensis / ']].forEach(([ist, soll]) => { if (ist !== soll) f.push('„' + ist + '“ statt „' + soll + '“'); });
        // Zwei Pilze mit „cf.“ sind zwei Arten: Vorher hiessen beide „Amanita cf“ und teilten eine Karte
        K.lege([K.scan('c1', 'Perlpilz', 'Amanita cf. rubescens', 5), K.scan('c2', 'Grüner Knollenblätterpilz', 'Amanita cf. phalloides', 6)], [], []); const zwei = _gsKarteiLesen().karten.map((g) => g.lat + ' ' + _gsToxWort(_gsKarteiMarke(g) || {})); if (zwei.length !== 2 || !/phalloides .*Tödlich/.test(zwei.join(' | '))) f.push('Pilze mit „cf.“: ' + zwei.join(' | '));
        // Gegenrichtung: eine andere Art bleibt neu
        K.lege([], [], []); [['Kiwi', 'Actinidia polygama'], ['Sommerflieder', 'Buddleja alternifolia'], ['Palme', 'Butia odorata'], ['Palme', 'Phoenix canariensis'], ['Palme', 'Arecaceae']].forEach(([n, l], i) => scan(n, l, 97, 'n' + i)); await K.warte(60); if (eigene().split(' | ').length !== 5) f.push('andere Arten: ' + eigene());
        window.gsConfirmModal = () => Promise.resolve(true); await gsEigeneArtEntfernen((_gsEigeneArtZu('Palme', 'Arecaceae') || {}).id); await K.warte(60); if (!/Butia odorata/.test(eigene()) || !/Phoenix canariensis/.test(eigene()) || /Arecaceae/.test(eigene())) f.push('Familie entfernt, übrig: ' + eigene());
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '10 Funde unter anderem Namen: nie gelernt, jeder bei seinem geprüften Eintrag, Zahl im Verlauf gleich · zwei Pilze mit „cf.“ sind zwei Karten · 5 andere Arten gelernt, „Palme (Arecaceae)“ entfernt nur sich' };
    },
  },
  {
    name: 'FA20 · Die Tabelle der Namen stimmt in sich: keine Kette, kein Name steht für zwei Arten, keiner gehört einer anderen geprüften Art der Liste — und jeder Name der Liste findet sich mit „cf.“, mit und ohne Bindestrich',
    lauf: async () => {
      const f = [], zeilen = GS_LAT_UMBENANNT.split(';').map((z) => z.split('=')), wort = (g, a) => _gsLatWort(a.indexOf(' ') < 0 ? g + ' ' + a : a), liste = new Set(DB.filter((s) => s && !s._eigen && !s._unverified && s.lat).map((s) => _gsLatWort(s.lat)).filter((w) => w.indexOf(' ') > 0));
      const links = new Set(zeilen.map((z) => _gsLatWort(z[0]))), rechts = Object.create(null), falsch = [], ohne = []; let namen = 0, inListe = 0;
      zeilen.forEach(([a, b]) => b.split(',').forEach((x) => { const w = wort(a.split(' ')[0], x), l = _gsLatWort(a); namen++; if (!/^[a-zäöüë]+ [a-zäöüë]+$/.test(w) || !/^[a-zäöüë]+ [a-zäöüë]+$/.test(l)) falsch.push('Form ' + a + '=' + x); if (rechts[w]) falsch.push('zweimal ' + w); rechts[w] = l; if (links.has(w)) falsch.push('Kette ' + w); if (liste.has(w)) falsch.push('eigene Art der Liste ' + w);
        const e = _gsFundEintrag(w, '', null); if (liste.has(l)) { inListe++; if (!e || e._unverified || _gsLatWort(e.lat) !== l) ohne.push(w + ' → ' + (e ? e.lat : 'nichts')); } }));
      if (links.size !== zeilen.length) falsch.push('eine Art in zwei Zeilen'); if (namen < 300 || inListe < 250) f.push('Aufbau: ' + namen + ' Namen, ' + inListe + ' davon in der Liste'); if (falsch.length) f.push(falsch.length + ' Fehler: ' + falsch.slice(0, 4).join(', ')); if (ohne.length) f.push(ohne.length + ' führen nicht zu ihrem Eintrag: ' + ohne.slice(0, 4).join(', '));
      let cf = 0, strich = 0; const weg = []; DB.forEach((s) => { if (!s || s._eigen || !s.lat || _gsLatWort(s.lat).indexOf(' ') < 0) return; const soll = _gsLatWort(s.lat), p = s.lat.split(' '), probe = (l, was) => { if (_gsLatWort(l) !== soll) weg.push(l + ' (' + was + ')'); };
        if (!/[×]|^x$/.test(p[1])) { cf++; probe(p[0] + ' cf. ' + p.slice(1).join(' '), 'cf.'); } const w = s.lat.replace(/[×x]\s+/g, '').split(/\s+/)[1] || ''; if (w.indexOf('-') > 0) { strich++; probe(s.lat.replace(w, w.replace('-', ' ')), 'mit Leerzeichen'); probe(s.lat.replace(w, w.replace(/-/g, '')), 'zusammen'); } });
      if (cf < 3900 || strich < 40) f.push('Aufbau: ' + cf + ' Namen mit „cf.“, ' + strich + ' mit Bindestrich'); if (weg.length) f.push(weg.length + ' Schreibweisen gehen verloren: ' + weg.slice(0, 4).join(', '));
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: namen + ' andere Namen für ' + zeilen.length + ' Arten, ' + inListe + ' führen zu ihrem geprüften Eintrag · ' + cf + ' Namen mit „cf.“ und ' + strich + ' mit Bindestrich finden sich' };
    },
  },
  {
    name: 'FA21 · Nennt die KI einen Fund giftig, den nur ein alter Name zu einem harmlosen Eintrag führt, bleibt er eine eigene Art mit ihrer Warnung, und hinter der Karte steht dieselbe — im Verlauf, nur gemerkt und nur in der Ablage der KI; schweigt sie, gilt der Eintrag',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'); let karten = 0;
      try {
        const buch = (i) => [i % 26, Math.floor(i / 26) % 26].map((n) => String.fromCharCode(97 + n)).join(''), gross = (x) => x[0].toUpperCase() + x.slice(1), paare = [];
        GS_LAT_UMBENANNT.split(';').forEach((z) => { const [a, b] = z.split('='); b.split(',').forEach((x) => paare.push([a, gross((x.indexOf(' ') < 0 ? a.split(' ')[0] + ' ' : '') + x)])); });
        const teil = paare.filter((x, i) => i % 7 === 0), lege = (wo, ki) => { const e = wo === 'Verlauf' ? [] : teil.map(([, b], i) => Object.assign({ id: 'USR_q' + i, name: 'Quarz' + buch(i) + 'blume', lat: b, uid, cat: 'wildpflanze', tox: null, sourceScan: { confidence: 97 } }, ki)); K.lege(wo === 'Verlauf' ? teil.map(([, b], i) => K.scan('q' + i, 'Quarz' + buch(i) + 'blume', b, 5 + i, ki)) : [], wo === 'gemerkt' ? e : [], wo === 'Ablage der KI' ? e : []); return _gsKarteiLesen().karten; };
        for (const [wo, ki, soll] of [['Verlauf', { tox: 4, toxic: true }, 4], ['gemerkt', { tox: 4, toxic: true }, 4], ['Ablage der KI', { tox: 4, toxic: true }, 4], ['gemerkt', { tox: null, toxic: true }, 3]]) {
          const l = lege(wo, ki), stumm = [], leise = []; karten += l.length;
          l.forEach((g) => { const h = K.hinter(g), m = K.stufe(h.karte), arm = !!g.sp && (_gsKarteiStufe(g.sp) >= soll || !!gsMatchScanToDb(g.name, g.lat));   // so giftig ist der Eintrag selbst, oder schon die Erkennung führt hierher
            if (m < soll && !arm) stumm.push(g.name + ' / ' + g.lat); else if (h.stufe < m || (m >= 1 && !arm && !/145/.test(h.text)) || (h.ungiftig && !arm)) leise.push(g.name + ' / ' + g.lat + ' → ' + h.wo + ' „' + h.titel + '“ ' + h.stufe + (h.ungiftig ? ' Ungiftig' : '')); });
          if (l.length < teil.length * 0.98) f.push(wo + ': ' + l.length + ' Karten statt ' + teil.length); if (stumm.length) f.push(wo + ', KI ' + ki.tox + ': ' + stumm.length + ' Karten ohne Warnung, z. B. ' + stumm.slice(0, 2).join(', ')); if (leise.length) f.push(wo + ', KI ' + ki.tox + ': hinter ' + leise.length + ' Karten steht weniger, z. B. ' + leise.slice(0, 2).join(' ‖ ')); }
        // Schweigt die KI, führt der alte Name zum Eintrag, ohne einen Kasten
        const still = lege('Verlauf', { tox: 0 }), falsch = still.filter((g) => (!g.sp && gsMatchScanToDb('', (GS_LAT_UMBENANNT.split(';').find((z) => z.indexOf(g.lat.toLowerCase().split(' ')[1]) > 0) || '').split('=')[0]) && _gsFundListe(g.lat, g.name, null)) || g.eigen || _gsKarteiMehr(g)); if (falsch.length) f.push('KI 0: ' + falsch.length + ' führen nicht zu ihrem Eintrag, z. B. ' + falsch.slice(0, 2).map((g) => g.name + ' / ' + g.lat).join(', '));
        if (teil.length < 120) f.push('Aufbau: nur ' + teil.length + ' Namen');
        // Das Fenster aus dem Verlauf (ohne Karte) sagt dasselbe
        K.lege([K.scan('o', 'Oregonzeder', 'Cupressus lawsoniana', 5, { tox: 3 })], [], []); gsScanHistoryOpen('h_0'); const d = document.getElementById('scan-detail-modal'), t = d ? d.textContent : ''; if (!/Giftig laut KI/.test(t) || !/145/.test(t) || /In Datenbank öffnen|steht nicht in unserer Artenliste/.test(t) || !/Chamaecyparis lawsoniana/.test(t)) f.push('Oregonzeder, Fenster aus dem Verlauf: ' + t.replace(/\s+/g, ' ').slice(0, 260)); if (d) d.remove();
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: karten + ' Karten angetippt (jeder siebte alte Name, drei Ablagen, „giftig“ mit und ohne Stufe): dahinter nie weniger · schweigt die KI, führt jeder zu seinem Eintrag' };
    },
  },
  {
    name: 'FA22 · Meinen Name und altes Latein zwei Arten, warnt die giftigere, und die Karte trägt nicht den Namen der harmlosen: „Gifthäubling (Pholiota mutabilis)“ heisst nicht Stockschwämmchen, das Fenster nennt beide bei ihrem Latein, die gelernte Seite sagt „Tödlich giftig“',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'); let n = 0;
      try {
        [['Gifthäubling', 'Pholiota mutabilis', 5, /Galerina marginata/, /Kuehneromyces mutabilis/], ['Wulstling', 'Amanita excelsa', 5, /Amanita verna/, /Amanita spissa/], ['Schwefelkopf', 'Psilocybe capnoides', 3, /Hypholoma fasciculare/, /Hypholoma capnoides/]].forEach(([name, lat, soll, gift, harmlos]) => {
          const vetter = gsMatchScanToDb(name, lat).name;   // „Wulstling“ heisst eine ganze Gattung: Gewarnt wird vor der giftigsten
          for (const ki of [{ tox: null }, { tox: soll, toxic: true }]) {
            K.lege([K.scan('w', name, lat, 5, ki)], [], []); K.auf(); const k = K.karten()[0]; if (!k || k.name !== name || k.lat !== lat) { f.push(name + ' heisst „' + (k ? k.name + ' / ' + k.lat : 'nichts') + '“'); continue; }
            const h = K.hinter(k.el); if (K.stufe(k.text) < soll || h.wo !== 'scan' || h.stufe < soll || !/145/.test(h.text) || h.text.indexOf('Unter „' + vetter + '“ warnt unsere Liste') < 0) f.push(name + ' (KI ' + ki.tox + '): „' + k.text + '“ → ' + h.wo + ' ' + h.stufe + ' ' + h.text.slice(0, 200));
            if (h.ziele.length !== 2 || !h.ziele.some((z) => gift.test(z)) || !h.ziele.some((z) => harmlos.test(z)) || /In Datenbank öffnen|steht nicht in unserer Artenliste/.test(h.text)) f.push(name + ', Knöpfe: ' + (h.ziele.join(' | ') || 'keine'));
            K.lege([], [{ id: 'SCAN_1', name, lat, uid, cat: 'pilz', tox: ki.tox, sourceScan: { confidence: 97 } }], []); const g = _gsKarteiLesen().karten[0], s = g ? K.hinter(g) : null; if (!s || s.wo !== 'seite' || s.stufe < soll || s.ungiftig || !/145/.test(s.text)) f.push(name + ', gelernt: ' + (s ? s.wo + ' ' + s.titel + ' ' + s.stufe : 'keine Karte')); } });
        // Der Name der harmlosen Art unter demselben alten Latein: ihr Eintrag
        K.lege([K.scan('s', 'Stockschwämmchen', 'Pholiota mutabilis', 5)], [], []); K.auf(); const st = K.karte('Stockschwämmchen'); if (!st || st.lat !== 'Kuehneromyces mutabilis' || K.hinter(st.el).titel.indexOf('Stockschwämmchen') < 0) f.push('Stockschwämmchen: ' + (st ? st.lat : 'keine Karte'));
        // In der Breite: giftige Namen mit dem alten Latein einer harmlosen Art. Keine Karte führt zur harmlosen, und keine Seite ist leiser als ihre Karte
        const harm = []; GS_LAT_UMBENANNT.split(';').forEach((z) => { const [a, b] = z.split('='), e = DB.find((s) => s && !s._eigen && !s._unverified && _gsLatWort(s.lat) === a), x = b.split(',')[0]; if (e && _gsKarteiStufe(e) === 0) harm.push((x.indexOf(' ') < 0 ? a.split(' ')[0] + ' ' : '') + x); });
        const gift = [...new Map(DB.filter((s) => s && !s._eigen && s.name && Math.round(_gsKarteiStufe(s)) >= 2).map((s) => [s.name.toLowerCase(), s])).values()].filter((s, i) => i % 3 === 0), paare = gift.map((s, i) => [s.name, harm[i % harm.length][0].toUpperCase() + harm[i % harm.length].slice(1)]).filter(([name, l]) => { const t = gsMatchScanToDb(name, l); return t && Math.round(_gsKarteiStufe(t)) >= 1; });   // sonst nimmt schon die Erkennung die Art des Lateins
        K.lege(paare.map(([name, l], i) => K.scan('g' + i, name, l, 5 + i)), [], []); const fremd = [], leise = [], l = _gsKarteiLesen().karten; n = l.length;
        l.forEach((g) => { const h = K.hinter(g); if (g.sp && _gsKarteiStufe(g.sp) < 1) fremd.push(g.name + ' / ' + g.lat); if (h.stufe < Math.max(1, K.stufe(h.karte)) || h.ungiftig) leise.push(g.name + ' / ' + g.lat + ' „' + h.karte + '“ → ' + h.wo + ' ' + h.titel + ' ' + h.stufe); });
        if (n < 150) f.push('Aufbau: ' + n + ' Karten'); if (fremd.length) f.push(fremd.length + ' führen zur harmlosen Art: ' + fremd.slice(0, 3).join(', ')); if (leise.length) f.push(leise.length + ' Seiten leiser: ' + leise.slice(0, 3).join(', '));
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '3 Pilze, mit und ohne „giftig“ der KI, gescannt und gelernt · ' + n + ' giftige Namen mit dem alten Latein einer harmlosen Art: keiner trägt deren Namen, keine Seite leiser' };
    },
  },
  {
    name: 'FA23 · Die Seite einer gelernten Art nennt, wovor die Liste unter ihrem Namen warnt: „Bärlauch (Allium tricoccum)“ verschwieg die Herbstzeitlose — an jedem Namen der Stufe 0 gemessen, dessen Text eine Gefahr nennt; ein harmloser Namensvetter schweigt',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'), fremd = (i) => 'Zzzus z' + String(i).replace(/\d/g, (c) => 'abcdfghjkm'[c]) + 'ensis', da = (l) => DB.find((s) => s && s._eigen && s.lat === l), seite = (l) => { const e = da(l), mc = document.getElementById('modal-content'); mc.textContent = ''; if (e) openDetail(e.id); const t = mc.textContent.replace(/\s+/g, ' '); closeModal('detail-modal'); return t; }; let zahl = 0;
      try {
        const st = [['Bärlauch', 'Allium tricoccum', /Herbstzeitlose/], ['Giersch', 'Aegopodium alpestre', /Schierling/], ['Wilde Möhre', 'Daucus pusillus', /Schierling/], ['Pfifferling', 'Cantharellus zzzensis', /Rauk(o|ö)pf|Ölbaumpilz/], ['Heidelbeere', 'Vaccinium angustifolium', /Tollkirsche/], ['Rosmarin', 'Salvia zzzensis', null]];
        K.lege([], st.map(([name, lat], i) => ({ id: 'SCAN_' + i, name, lat, uid, cat: 'wildpflanze', tox: null, sourceScan: { confidence: 97 } })), []);
        st.forEach(([name, lat, wort]) => { const t = seite(lat), k = 'Unter „' + (gsMatchScanToDb(name, lat) || {}).name + '“ warnt unsere Liste'; if (wort ? t.indexOf(k) < 0 || !wort.test(t) : t.indexOf('warnt unsere Liste') >= 0) f.push(name + ' / ' + lat + ': ' + (t.slice(0, 220) || 'keine Seite')); if (/Ungiftig/.test(t)) f.push(name + ' ist auf der Seite „Ungiftig“'); });
        // Der Knopf führt zum Eintrag, vor dessen Doppelgänger gewarnt wird
        openDetail(da('Allium tricoccum').id); const kn = [...document.querySelectorAll('#modal-content button')].find((b) => /Allium ursinum/.test(b.textContent)); if (!kn) f.push('kein Knopf zum Bärlauch der Liste'); else { kn.click(); if (document.getElementById('modal-content').textContent.indexOf('Allium ursinum') < 0) f.push('Der Knopf führt woandershin'); } closeModal('detail-modal');
        // In der Breite
        const namen = [...new Map(DB.filter((s) => s && !s._eigen && s.name && !s._unverified && _gsKarteiStufe(s) === 0.45).map((s) => [s.name.toLowerCase(), s])).values()].filter((s, i) => gsMatchScanToDb(s.name, fremd(i)) && _gsKarteiStufe(gsMatchScanToDb(s.name, fremd(i))) === 0.45); zahl = namen.length;
        K.lege([], [], namen.map((s, i) => ({ id: 'USR_' + i, name: s.name, lat: fremd(i), uid, tox: null }))); const stumm = namen.filter((s, i) => da(fremd(i)) && !_gsGefahrText(seite(fremd(i)).replace(/Bei Vergiftung[^.]*145/g, ''))); if (zahl < 100) f.push('Aufbau: nur ' + zahl + ' Namen'); if (stumm.length) f.push(stumm.length + ' Seiten nennen die Gefahr nicht: ' + stumm.slice(0, 3).map((s) => s.name).join(', '));
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Bärlauch, Giersch, Wilde Möhre, Pfifferling, Heidelbeere nennen ihren Doppelgänger · ' + zahl + ' Namen der Stufe 0 mit einer Gefahr im Text: keiner verschweigt sie · Rosmarin still' };
    },
  },
  {
    name: 'FA24 · Ein Eintrag für die Gattung gilt für beide Funde mit demselben Latein, gleich welcher der neuere ist: Narzisse und Alpenveilchen-Narzisse — ausser einer heisst wie eine giftigere Art oder die KI nennt ihn giftig, dann warnt die Karte und führt nicht zur harmlosen Gattung',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], les = (a, b) => { K.lege([K.scan('a', a[0], a[1], 5, a[2]), K.scan('b', b[0], b[1], 50, b[2])], [], []); return _gsKarteiLesen().karten; };
      try {
        const gattung = DB.filter((s) => s && !s._eigen && !s._unverified && /\ssp\.?$/.test(s.lat || '') && _gsKarteiStufe(s) >= 1); let paare = 0; const anders = [];
        gattung.forEach((s) => { const lat = s.lat.split(' ')[0] + ' zzzensis', t = gsMatchScanToDb('Quarzblume', lat); if (t) return; const q = [les([s.name, lat], ['Quarzblume', lat]), les(['Quarzblume', lat], [s.name, lat])].map((l) => { const g = l[0], h = g && K.hinter(g); return l.length + '|' + (h ? K.stufe(h.karte) + '|' + h.stufe : ''); }), soll = '1|' + K.stufe(_gsToxWort(_gsToxInfo(_gsArtAnzeige(s)))); paare++; if (q[0] !== q[1] || q[0].indexOf(soll + '|') !== 0 || Number(q[0].split('|')[2]) < Number(q[0].split('|')[1])) anders.push(s.name + ': ' + q.join(' gegen ') + ', erwartet ' + soll); });
        if (paare < 5) f.push('Aufbau: nur ' + paare + ' Gattungen'); if (anders.length) f.push(anders.length + ' hängen an der Reihenfolge oder schweigen: ' + anders.slice(0, 3).join(' · '));
        const nz = les(['Alpenveilchen-Narzisse', 'Narcissus cyclamineus'], ['Narzisse', 'Narcissus cyclamineus']); if (nz.length !== 1 || nz[0].name !== 'Alpenveilchen-Narzisse' || !/Giftig/.test(_gsToxWort(_gsKarteiMarke(nz[0]) || {}))) f.push('Narzissen: ' + nz.map((g) => g.name + ' „' + _gsToxWort(_gsKarteiMarke(g) || {}) + '“').join(' ‖ '));
        // Eine harmlose Gattung und ein Fund, der heisst wie eine Giftpflanze
        const harm = DB.find((s) => s && !s._eigen && !s._unverified && /\ssp\.?$/.test(s.lat || '') && _gsKarteiStufe(s) === 0 && !gsMatchScanToDb('Quarzblume', s.lat.split(' ')[0] + ' zzzensis')); if (!harm) f.push('Aufbau: keine harmlose Gattung'); else { const lat = harm.lat.split(' ')[0] + ' zzzensis'; [[['Blauer Eisenhut', lat], [harm.name, lat]], [[harm.name, lat], ['Blauer Eisenhut', lat]]].forEach(([a, b]) => { const g = les(a, b)[0], h = g && K.hinter(g); if (!h || K.stufe(h.karte) !== 5 || h.stufe !== 5 || h.ungiftig || h.wo !== 'scan') f.push(a[0] + ' vor ' + b[0] + ': ' + (h ? h.karte + ' → ' + h.wo + ' ' + h.titel + ' ' + h.stufe + (h.ungiftig ? ' Ungiftig' : '') : 'keine Karte')); }); }
        // … oder den die KI giftig nennt, unter einem Namen, den die Liste nicht kennt
        if (harm) { const lat = harm.lat.split(' ')[0] + ' zzzensis', G = { tox: 4, toxic: true }; [[['Quarzblume', lat, G], [harm.name, lat]], [[harm.name, lat], ['Quarzblume', lat, G]]].forEach(([a, b]) => { const l = les(a, b), h = l[0] && K.hinter(l[0]); if (l.length !== 1 || !/Stark giftig laut KI/.test(h.karte) || h.stufe !== 4 || h.ungiftig || !/145/.test(h.text)) f.push('KI 4 bei der Quarzblume, ' + a[0] + ' zuerst: ' + (h ? h.karte + ' → ' + h.wo + ' ' + h.titel + ' ' + h.stufe : 'keine Karte')); }); }
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'jede giftige Gattung der Liste mit zwei Funden, beide Reihenfolgen: dieselbe Warnung · Blauer Eisenhut neben einer harmlosen Gattung: „Tödlich giftig“, Karte und Fenster' };
    },
  },
  {
    name: 'FA25 · Zwei deutsche Namen für ein fremdes Latein, beide gelernt: Die Seite warnt wie die Karte, gleich welcher zuerst kam — und nennt erst die zweite Antwort der KI die Art giftig, geht auch das nicht verloren',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'), e = (i, name, lat, mehr) => Object.assign({ id: 'SCAN_' + i, name, lat, uid, cat: 'wildpflanze', tox: null, sourceScan: { confidence: 97 } }, mehr), fremd = (i) => 'Zzzus z' + String(i).replace(/\d/g, (c) => 'abcdfghjkm'[c]) + 'ensis'; let zahl = 0;
      try {
        const lat = 'Aconitum carmichaelii', b = 'Blauer Eisenhut', h = 'Herbst-Eisenhut';
        [[[b, h], 5], [[h, b], 5]].forEach(([namen, soll]) => { K.lege([], namen.map((n, i) => e(i, n, lat)), []); const l = _gsKarteiLesen().karten, s = l[0] && K.hinter(l[0]); if (l.length !== 1 || K.stufe(s.karte) !== soll || s.wo !== 'seite' || s.stufe !== soll || !/145/.test(s.text)) f.push(namen.join(', ') + ': ' + l.length + ' Karten, ' + (s ? s.karte + ' → ' + s.titel + ' ' + s.stufe : '')); });
        // Die zweite Antwort der KI: mit Stufe, ohne Stufe, mit Warntext
        [[{ tox: 4, toxic: true, warning: 'Giftig: Quarzin' }, 4], [{ tox: null, toxic: true, warning: 'Giftig: Quarzin' }, 3]].forEach(([ki, soll]) => { K.lege([], [e(0, 'Quarzblume', 'Zzzus quarzensis'), e(1, 'Glimmerkraut', 'Zzzus quarzensis', ki)], []); const s = K.hinter(_gsKarteiLesen().karten[0]); if (K.stufe(s.karte) !== soll || s.stufe !== soll || !/145|Quarzin/.test(s.text)) f.push('zweite Antwort KI ' + ki.tox + ': ' + s.karte + ' → ' + s.titel + ' ' + s.stufe); });
        // Die Stufe der Liste hebt eine höhere der KI nicht auf, und „laut KI“ steht nur, wo sie es war
        K.lege([], [e(0, h, lat, { tox: 2 }), e(1, b, lat)], []); const s2 = K.hinter(_gsKarteiLesen().karten[0]); if (/laut KI/.test(s2.karte) || s2.stufe !== 5) f.push('Liste 5, KI 2: ' + s2.karte + ' → ' + s2.stufe); const hu = DB.find((s) => s && s.name === 'Huflattich' && !s._unverified); K.lege([], [e(0, 'Quarzblume', 'Zzzus viertensis', { tox: 4, toxic: true }), e(1, 'Huflattich', 'Zzzus viertensis')], []); const s3 = K.hinter(_gsKarteiLesen().karten[0]); if (!hu || !/Stark giftig laut KI/.test(s3.karte) || s3.stufe !== 4) f.push('Liste 1, KI 4: ' + s3.karte + ' → ' + s3.stufe);
        // In der Breite: jeder giftige Name als zweiter
        const namen = [...new Map(DB.filter((s) => s && !s._eigen && s.name && _gsKarteiStufe(s) >= 2).map((s) => [s.name.toLowerCase(), s])).values()]; zahl = namen.length; K.lege([], namen.flatMap((s, i) => [e('q' + i, 'Quarz' + i + 'blume', fremd(i)), e('g' + i, s.name, fremd(i))]), []);
        const leiser = _gsKarteiLesen().karten.filter((g) => { const m = _gsKarteiMarke(g); return !m || !g.eigen || _gsSeitenStufe(g.eigen) < m.rang; }); if (zahl < 600) f.push('Aufbau: ' + zahl); if (leiser.length) f.push(leiser.length + ' Seiten leiser als ihre Karte, z. B. ' + leiser.slice(0, 3).map((g) => g.such.trim().slice(0, 50)).join(' ‖ '));
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Blauer und Herbst-Eisenhut in beiden Reihenfolgen: „Tödlich giftig“ auf Karte und Seite · die zweite Antwort der KI zählt, mit und ohne Stufe · ' + zahl + ' giftige Namen als zweiter: keine Seite leiser' };
    },
  },
  {
    name: 'FA26 · „aff.“ heisst ähnlich, nicht dieselbe Art: „Boletus aff. edulis“ führt nicht zum Steinpilz und wird unter seinem Namen gelernt; was die Liste von der ähnlichen Art warnt, bleibt — „cf.“ bleibt die Art selbst',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'); let zahl = 0;
      try {
        [['Brauner Röhrling', 'Boletus aff. edulis', 0, /./], ['Doldenblütler am Weg', 'Daucus aff. carota', 0, /Schierling/], ['Perlpilz am Weg', 'Amanita aff. rubescens', 0, /Pantherpilz/], ['Weisser Knollenblätterpilz', 'Amanita aff. phalloides', 5, /145/]].forEach(([name, lat, soll, wort]) => {
          K.lege([K.scan('a', name, lat, 5)], [], []); K.auf(); const k = K.karten()[0], h = k && K.hinter(k.el); if (!k || k.name !== name || k.lat !== lat || h.wo !== 'scan' || h.stufe < soll || h.ungiftig || /In Datenbank öffnen/.test(h.text) || !wort.test(h.text)) f.push(name + ' / ' + lat + ': ' + (k ? k.name + ' / ' + k.lat + ' → ' + h.wo + ' ' + h.titel + ' ' + h.stufe + ' ' + h.text.slice(0, 160) : 'keine Karte'));
          K.lege([], [{ id: 'SCAN_1', name, lat, uid, cat: 'pilz', tox: null, sourceScan: { confidence: 97 } }], []); const e = DB.find((s) => s && s._eigen), s = e && K.hinter(_gsKarteiLesen().karten[0]); if (!e || e.lat !== lat || s.wo !== 'seite' || s.stufe < Math.max(soll, 0.4) || s.ungiftig || !wort.test(s.text)) f.push(name + ', gelernt: ' + (e ? e.lat + ' → ' + s.titel + ' ' + s.stufe : 'nichts')); });
        const cf = _gsFundEintrag('Amanita cf. phalloides', 'Grüner Knollenblätterpilz', null); if (!cf || cf.lat !== 'Amanita phalloides') f.push('„cf.“ findet seine Art nicht mehr');
        // Jede Art der Liste mit „aff.“: keine steht für den Fund, und zwei Funde mit und ohne „aff.“ sind zwei Karten
        const weg = []; DB.forEach((s) => { const p = String((s && s.lat) || '').split(/\s+/); if (!s || s._eigen || s._unverified || p.length < 2 || !/^[a-zäöü-]{3,}$/.test(p[1]) || /^hybrid/.test(p[1])) return; zahl++; const l = p[0] + ' aff. ' + p.slice(1).join(' '); if (_gsFundIstArt(s, l, 'Quarzblume') || _gsFundEintrag(l, 'Quarzblume', null) || _gsLatWort(l) === _gsLatWort(s.lat)) weg.push(l); }); if (zahl < 1500) f.push('Aufbau: ' + zahl); if (weg.length) f.push(weg.length + ' „aff.“ gelten als die Art: ' + weg.slice(0, 3).join(', '));
        K.lege([K.scan('a', 'Steinpilz', 'Boletus edulis', 5), K.scan('b', 'Steinpilz', 'Boletus aff. edulis', 6)], [], []); const zwei = _gsKarteiLesen().karten.map((g) => g.lat).sort().join(' | '); if (zwei !== 'Boletus aff. edulis | Boletus edulis') f.push('Steinpilz mit und ohne „aff.“: ' + zwei);
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '4 Funde, gescannt und gelernt: eigener Name, eigenes Latein, die Warnung der ähnlichen Art bleibt · ' + zahl + ' Arten mit „aff.“: keine steht für den Fund' };
    },
  },
  {
    name: 'FA27 · Was nur gleich klingt, bleibt zweierlei: Solanum und Pandorea jasminoides heissen beide Jasmin und sind zwei gelernte Arten, „Palme“ ohne Latein gehört keiner von zwei gelernten — und der Faltentintling steht unter seinem alten Namen richtig',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'), lerne = (l) => { K.lege([], l.map(([name, lat], i) => ({ id: 'SCAN_' + i, name, lat, uid, cat: 'zierpflanze', tox: null, sourceScan: { confidence: 97 } })), []); return DB.filter((s) => s && s._eigen).map((s) => s.lat).sort().join(' | '); };
      try {
        const jas = lerne([['Jasmin', 'Solanum jasminoides'], ['Jasmin', 'Pandorea jasminoides']]); if (jas !== 'Pandorea jasminoides | Solanum jasminoides' || _gsKarteiLesen().karten.length !== 2) f.push('Jasmin gelernt: ' + jas + ', Karten ' + _gsKarteiLesen().karten.length); const orch = lerne([['Orchidee', 'Zzzleya hybrid'], ['Orchidee', 'Yyyleya hybrid']]); if (orch.split(' | ').length !== 2) f.push('zwei Hybriden: ' + orch);
        // Der Speicher (beide Schreiber) fragt dasselbe
        window.sbFetch = () => Promise.resolve({ data: [{}], error: null }); K.lege([], [], []); [['Jasmin', 'Solanum jasminoides'], ['Jasmin', 'Pandorea jasminoides']].forEach(([name, latin], i) => gsSaveConfirmedScan({ name, latin, confidence: 97, category: 'zierpflanze', toxicity: 0, edible: false, _scanId: 'j' + i })); await K.warte(60); const g2 = DB.filter((s) => s && s._eigen).map((s) => s.lat).sort().join(' | '); if (g2 !== 'Pandorea jasminoides | Solanum jasminoides') f.push('beide gescannt, gelernt: ' + g2);
        lerne([['Palme', 'Butia odorata'], ['Palme', 'Phoenix canariensis']]); if (_gsEigeneArtZu('Palme', '')) f.push('„Palme“ ohne Latein gehört zu ' + _gsEigeneArtZu('Palme', '').lat); if ((_gsEigeneArtZu('Palme', 'Phoenix canariensis') || {}).lat !== 'Phoenix canariensis') f.push('Phoenix canariensis findet sich nicht'); lerne([['Palme', 'Butia odorata']]); if ((_gsEigeneArtZu('Palme', '') || {}).lat !== 'Butia odorata') f.push('eine einzige gelernte Palme gehört nicht mehr zu „Palme“');
        // Die Tabelle: Coprinus atramentarius ist der Faltentintling, nicht der Haustintling
        K.lege([K.scan('t', 'Faltiger Tintling', 'Coprinus atramentarius', 5)], [], []); const g = _gsKarteiLesen().karten[0]; if (!g || !g.sp || g.sp.lat !== 'Coprinopsis atramentaria' || !/Giftig/.test(_gsToxWort(_gsKarteiMarke(g) || {}))) f.push('Coprinus atramentarius → ' + (g && g.sp ? g.sp.name + ' / ' + g.sp.lat : 'nichts'));
        // Rang und Hybridwort hinter einem Artnamen gehören nicht zum Artnamen
        [['Primula auricula subsp. auricula', 'Primula auricula'], ['Begonia × semperflorens-cultorum', 'Begonia semperflorens'], ['Delphinium elatum-Hybriden', 'Delphinium elatum'], ['Capsella bursa pastoris', 'Capsella bursa-pastoris']].forEach(([a, b]) => { if (_gsLatWort(a) !== _gsLatWort(b)) f.push(a + ' liest sich als „' + _gsLatWort(a) + '“, ' + b + ' als „' + _gsLatWort(b) + '“'); });
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Jasmin zweimal gelernt, zwei Hybriden ohne Artnamen bleiben zwei · „Palme“ ohne Latein nur bei einer einzigen gelernten · Coprinus atramentarius führt zum Faltentintling · vier Schreibweisen gelesen' };
    },
  },
  {
    name: 'FA28 · Zufällige Karteien: 160-mal ein bis vier Funde mit altem, fremdem oder fehlendem Latein, „cf.“, „aff.“, Formen und jeder Antwort der KI, in drei Ablagen — jede Karte führt irgendwohin, und keine Seite ist leiser als ihre Karte',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'), leise = [], nichts = []; let karten = 0, laut = 0, saat = 90210;
      try {
        const rnd = () => { saat = (Math.imul(saat, 1664525) + 1013904223) >>> 0; return saat / 4294967296; }, w = (l) => l[Math.floor(rnd() * l.length)], gross = (x) => x[0].toUpperCase() + x.slice(1), paare = [];
        GS_LAT_UMBENANNT.split(';').forEach((z) => { const [a, b] = z.split('='); b.split(',').forEach((x) => paare.push(gross((x.indexOf(' ') < 0 ? a.split(' ')[0] + ' ' : '') + x))); });
        const L = DB.filter((s) => s && !s._eigen && s.name && s.lat), gift = L.filter((s) => Number(s.tox) >= 1 || s.toxic), gatt = L.filter((s) => /\b(sp|spp|hybrid\w*)\b\.?/i.test(s.lat));
        for (let i = 0; i < 160; i++) {
          const fremd = w(['Zzzus', 'Yyyus', w(L).lat.split(' ')[0]]) + ' ' + w(['fremdensis', 'quarzensis']), alt = w(paare), sp = w(rnd() < 0.6 ? gift : L), ga = w(gatt), epi = w(['zzzensis', 'orientalis', 'vulgaris']), v = [], b = [], u = [], funde = [];
          for (let n = 1 + Math.floor(rnd() * 4); n > 0; n--) {
            const e = rnd() < 0.6 ? sp : w(L), g = e.lat.split(/\s+/)[0], art = e.lat.split(/\s+/)[1] || 'sp.', name = w([e.name, w(gift).name, 'Quarzblume', 'Glimmerkraut']);
            const [nm, lat] = w([[name, alt], [name, fremd], [name, fremd], [name, w([g, g + ' sp.', 'Rosaceae', ''])], [name, g + ' ' + w(['cf.', 'aff.']) + ' ' + art], [name, e.lat + w([' var. amara', ' convar. giromontiina', ' subsp. zzzana'])], [w([ga.name, name]), ga.lat.split(/\s+/)[0] + ' ' + epi], [e.name, e.lat]]);
            const ki = w([{}, {}, { tox: 0 }, { tox: 1 }, { tox: 2 }, { tox: 3 }, { tox: 4, toxic: true }, { tox: 5, toxic: true }, { toxic: true }, { tox: 0, toxic: true }]), wo = w(['v', 'v', 'b', 'u', 'vb', 'vbu']), id = i + '_' + n, x = Object.assign({ id: 'SCAN_' + id, name: nm, lat, uid, cat: 'wildpflanze', tox: null, sourceScan: { confidence: 97 } }, ki); funde.push(nm + ' / ' + lat + ' ' + JSON.stringify(ki) + ' ' + wo);
            if (wo.indexOf('v') >= 0) v.push(K.scan(id, nm, lat, 5 * n, Object.assign({ tox: null }, ki))); if (wo.indexOf('b') >= 0) b.push(x); if (wo.indexOf('u') >= 0) u.push(Object.assign({}, x, { id: 'USR_' + id }));
          }
          K.lege(v, b, u); _gsKarteiLesen().karten.forEach((k) => { karten++; const h = K.hinter(k), m = K.stufe(h.karte), was = k.name + ' / ' + k.lat + ' „' + h.karte + '“ → ' + h.wo + ' ' + h.titel + ' ' + h.stufe + ' (' + funde.join(' ‖ ') + ')'; if (m >= 1) laut++; if (h.wo === 'nichts') nichts.push(was); else if (m >= 1 ? h.stufe < m : m > 0 && h.ungiftig && !/nicht geprüft/.test(h.text)) leise.push(was); });
          if (i % 40 === 39) await K.warte(0);
        }
        if (karten < 250 || laut < 120) f.push('Aufbau: ' + karten + ' Karten, ' + laut + ' warnen'); if (nichts.length) f.push(nichts.length + ' führen nirgends hin: ' + nichts.slice(0, 2).join(' ‖ ')); if (leise.length) f.push(leise.length + ' Seiten leiser als ihre Karte: ' + leise.slice(0, 2).join(' ‖ '));
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: karten + ' Karten angetippt, ' + laut + ' davon warnen: dahinter steht nie weniger' };
    },
  },
  {
    name: 'FA29 · Auch am Rand sagen Karte, Fenster und Seite dasselbe: nur noch gemerkte Funde, ein Fenster aus dem Verlauf, zwei Namen für ein Latein, ein alter Name, der selbst in der Liste steht, dieselbe Art aus der Community',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'), e = (name, lat, mehr) => Object.assign({ id: 'SCAN_' + name, name, lat, uid, cat: 'wildpflanze', tox: null, sourceScan: { confidence: 97 } }, mehr), G4 = { tox: 4, toxic: true }, eine = () => _gsKarteiLesen().karten[0], fenster = (i) => { gsScanHistoryOpen('h_' + i); const d = document.getElementById('scan-detail-modal'), t = d ? d.textContent.replace(/\s+/g, ' ') : ''; if (d) d.remove(); return t; };
      try {
        // Der Scan ist aus dem Verlauf gefallen (200 hier, 50 aus der Cloud), nur die gelernte Art ist noch da: Die Warnung der KI bleibt auf Karte und Seite
        const offen = DB.find((s) => s && s._unverified && !s._eigen && _gsListenEintrag(s) && /^[A-Z][a-z]+ [a-z]{4,}$/.test(s.lat || '') && gsMatchScanToDb(s.name, s.lat) === s);
        [[offen.name, offen.lat], ['Bittermandel', 'Prunus dulcis var. amara']].forEach(([name, lat]) => { K.lege([], [e(name, lat, G4)], []); const h = K.hinter(eine()); if (!/Stark giftig laut KI/.test(h.karte) || h.stufe < 4 || !/145/.test(h.text)) f.push(name + ' / ' + lat + ', nur gemerkt: Karte „' + h.karte + '“ → ' + h.titel + ' ' + h.stufe); });
        // Die Liste führt die Art unter einem neuen Namen, die KI warnt lauter: Die Karte sagt nicht, die Art fehle in der Liste
        K.lege([K.scan('r', 'Oregonzeder', 'Cupressus lawsoniana', 5, { tox: 3 })], [], []); K.auf(); const ro = K.karten()[0]; if (!/Giftig laut KI/.test(ro.text) || /nicht in der Artenliste/.test(ro.text)) f.push('Oregonzeder, KI 3: „' + ro.text + '“');
        // Ein Eintrag heisst gleich, das Latein ist unsicher, und die KI warnt: Gelernt wird die Art trotzdem, mit ihrer Warnung und ihrem Latein
        K.lege([], [e('Herkuleskeule', 'Clavariadelphus cf. pistillaris', G4)], []); const rl = K.hinter(eine()); if (!DB.some((s) => s && s._eigen && s.lat === 'Clavariadelphus cf. pistillaris') || rl.stufe !== 4 || rl.ungiftig) f.push('Herkuleskeule, gelernt: ' + rl.wo + ' „' + rl.titel + '“ ' + rl.stufe + (rl.ungiftig ? ' Ungiftig' : ''));
        // Der alte Name steht selbst als ungeprüfter Eintrag in der Liste: Warnt die KI, führt die Karte dorthin und nimmt die Warnung mit
        K.lege([K.scan('s', 'Stachelbeere', 'Ribes grossularia', 5, { tox: 1 })], [], []); const st = eine(), sh = K.hinter(st); if (!st.sp || st.sp.lat !== 'Ribes grossularia' || sh.wo !== 'seite' || sh.stufe !== 1 || !/Leicht giftig laut KI/.test(sh.text)) f.push('Stachelbeere / Ribes grossularia, KI 1: ' + (st.sp ? st.sp.lat : 'kein Eintrag') + ' → ' + sh.wo + ' ' + sh.stufe);
        // Der Name warnt lauter als das Latein: Karte und Fenster behalten ihn, und das Fenster nennt beide Arten
        K.lege([K.scan('g', 'Gewöhnliche Eibe', 'Dactylorhiza cf. incarnata', 5)], [e('Fleischfarbenes Knabenkraut', '')], []); const gi = _gsKarteiLesen().karten.find((g) => /Dactylorhiza/.test(g.lat)); if (!gi || gi.name !== 'Gewöhnliche Eibe' || K.stufe(K.hinter(gi).karte) !== 5) f.push('Eibe / Dactylorhiza: die Karte heisst „' + (gi && gi.name) + '“');
        // Auch wenn beide Funde auf EINER Karte liegen (ihr Latein ist genau das der Liste): Sie heisst wie der Fund, der warnt. „Wiesensalbei, leicht giftig“ stünde sonst da
        K.lege([K.scan('g', 'Glücksfeder', 'Salvia pratensis', 5), K.scan('s', 'Wiesensalbei', 'Salvia pratensis', 9)], [], []); const gb = _gsKarteiLesen().karten; if (gb.length !== 1 || gb[0].name !== 'Glücksfeder' || !_gsKarteiLaut(gb[0])) f.push('Glücksfeder und Wiesensalbei auf einer Karte: ' + gb.map((g) => g.name).join(', '));
        K.lege([K.scan('g', 'Gewöhnliche Eibe', 'Dactylorhiza cf. incarnata', 5)], [e('Fleischfarbenes Knabenkraut', '')], []);
        const ft = fenster(0); if (!/Unter „Gewöhnliche Eibe“ warnt unsere Liste/.test(ft) || /In Datenbank öffnen/.test(ft) || !/Taxus baccata/.test(ft) || !/Dactylorhiza incarnata/.test(ft)) f.push('Eibe / Dactylorhiza, Fenster aus dem Verlauf: ' + ft.slice(0, 260));
        // Dasselbe mit einem gepflegten Zweitnamen: Das Latein ist genau das einer harmlosen Art, „Glücksfeder“ heisst die giftige Zamioculcas
        K.lege([K.scan('z', 'Glücksfeder', 'Salvia pratensis', 5)], [], []); const fz = fenster(0); if (!/warnt unsere Liste/.test(fz) || /In Datenbank öffnen/.test(fz) || !/Zamioculcas zamiifolia/.test(fz) || !/In der Liste unter „[^“]+“: Salvia pratensis/.test(fz)) f.push('Glücksfeder / Salvia pratensis, Fenster aus dem Verlauf: ' + fz.slice(0, 260));
        // Zwei Namen für ein fremdes Latein: Auch das Fenster des harmlosen warnt, wenn die gelernte Art so heisst wie eine giftige, und die Seite nennt die Gefahr des anderen Namens
        K.lege([K.scan('q', 'Quarzblume', 'Zzzus quarzensis', 5)], [e('Blauer Eisenhut', 'Zzzus quarzensis')], []); const fq = fenster(0); if (!/Tödlich giftig/.test(fq) || !/Eisenhut“ warnt unsere Liste/.test(fq)) f.push('Quarzblume neben gelerntem Eisenhut, Fenster: ' + fq.slice(0, 220));
        K.lege([K.scan('m', 'Spitzmorchel', 'Zzzus quarzensis', 5)], [], [e('Schieferling', 'Zzzus quarzensis', { id: 'USR_1', tox: 5, toxic: true })]); const mo = K.hinter(eine()); if (mo.stufe !== 5 || !/Unter „Spitzmorchel“ warnt unsere Liste/.test(mo.text)) f.push('Schieferling, auch „Spitzmorchel“ genannt: ' + mo.wo + ' ' + mo.stufe + ' ' + mo.text.slice(0, 200));
        // Zwei Formen einer Art, die die Liste nicht oder nur ungeprüft führt, sind zwei Karten: Warnt die KI bei einer, warnen beide und das Fenster dahinter (vor v33.NEUZ teilten sie eine Karte, und die warnte)
        [['Zzzus quarzensis var. alba', 'Zzzus quarzensis var. rubra'], ['Zzzus quarzensis', 'Zzzus quarzensis var. rubra'], ['Zzzus quarzensis var. rubra', 'Zzzus quarzensis'], [offen.lat, offen.lat + ' var. zzzensis'], [offen.lat + ' var. zzzensis', offen.lat]].forEach(([giftig, still]) => { K.lege([K.scan('k1', 'Quarzblume', giftig, 9, G4), K.scan('k2', 'Quarzblume', still, 5)], [], []); const kk = _gsKarteiLesen().karten; if (kk.length !== 2) f.push(giftig + ' und ' + still + ': ' + kk.length + ' Karten'); kk.forEach((g) => { const h = K.hinter(g); if (K.stufe(h.karte) !== 4 || h.stufe !== 4) f.push('KI 4 bei „' + giftig + '“, Karte „' + g.lat + '“: „' + h.karte + '“ → ' + h.wo + ' ' + h.stufe); }); });
        // Dieselbe Art kommt aus der Community dazu, ohne Giftstufe: Die gelernte bleibt mit IHRER Warnung stehen. Sie ist nicht ihr eigener Namensvetter („Die Warnung oben stammt aus unserer Liste“)
        for (const [mehr, was, tox] of [[G4, /Die KI nannte Giftstufe 4 von 5/, 4], [{ warning: 'Giftig für Kinder und Haustiere' }, /Giftig für Kinder und Haustiere/, null]]) {
          K.lege([K.scan('c', 'Zzz Randkraut', 'Zzzus marginalis', 5, mehr)], [e('Zzz Randkraut', 'Zzzus marginalis', mehr)], []);
          DB.push({ id: 'COM_fa29', name: 'Zzz Randkraut', lat: 'Zzzus marginalis', cat: 'wildpflanze', tox: null, edible: false, toxic: false, _community: true, _unverified: true }); _gsArtenListeNeu(); gsEigeneArtenLaden('pruef');
          const s = DB.find((x) => x && x._eigen && x.lat === 'Zzzus marginalis'), c = K.hinter(eine()); DB.splice(DB.findIndex((x) => x && x.id === 'COM_fa29'), 1); _gsArtenListeNeu();
          if (!s || s._vetter || (s.tox || null) !== tox) f.push('neben einer Community-Art: ' + (s ? 'Stufe ' + s.tox + (s._vetter ? ', Namensvetter ' + s._vetter : '') : 'nicht gelernt')); if (c.wo !== 'seite' || !was.test(c.text)) f.push('Karte neben einer Community-Art: ' + c.wo + ' „' + c.titel + '“ ' + c.text.slice(0, 160));
        }
        gsEigeneArtenLaden('abmelden', { niemand: true }); if (Object.keys(_gsTrefferMerk).length) f.push('nach dem Abmelden stehen die Namen gelernter Arten noch im Arbeitsspeicher');
      } finally { for (let i = DB.length - 1; i >= 0; i--) if (DB[i].id === 'COM_fa29') DB.splice(i, 1); _gsArtenListeNeu(); zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'zwölf Lagen: nur gemerkt, zwei Formen einer fremden Art, neben einer Community-Art, alter Name mit und ohne eigenen Eintrag, lauterer Name, zwei Namen für ein Latein · Karte, Fenster und Seite gleich laut' };
    },
  },
  {
    name: 'FA30 · Warnt die KI nur mit Worten, geht das nicht verloren: Unter einem alten lateinischen Namen bleibt der Fund eine eigene Art mit ihrem Text — auf der Seite, im Fenster, im Verlauf, auf der Ergebniskarte und hinter einem Favoriten; warnt der Eintrag selbst, gilt er, und der Text der KI steht auf seiner Seite; entwarnt sie, gilt der Eintrag',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'), e = (name, lat, mehr) => Object.assign({ id: 'USR_fa30', name, lat, uid, cat: 'wildpflanze', tox: null, sourceScan: { confidence: 97 } }, mehr), GIFT = 'Alle Pflanzenteile enthalten Alkaloide, giftig. Nicht essen.', eine = () => _gsKarteiLesen().karten[0], favorit = () => { const mc = document.getElementById('modal-content'); mc.textContent = ''; openDetail('USR_fa30'); const t = mc.textContent.replace(/\s+/g, ' '); closeModal('detail-modal'); return t; }, verlauf = () => { openScanHistoryFull('verlauf'); const t = document.getElementById('scan-history-list').textContent; closeScanHistoryFull(); return /in DB/.test(t); };
      const alt = (passt) => { for (const z of GS_LAT_UMBENANNT.split(';')) { const [a, b] = z.split('='), s = DB.find((x) => x && !x._eigen && !x._unverified && _gsLatWort(x.lat) === a), x = b.split(',')[0]; if (s && passt(_gsKarteiStufe(s))) return a[0].toUpperCase() + (x.indexOf(' ') < 0 ? a.slice(1).split(' ')[0] + ' ' + x : x.slice(1)); } return ''; }, warnt = alt((n) => n >= 1), gefahr = alt((n) => n === 0.45);
      try {
        window.gsAutoEnrichNewSpecies = null; if (!warnt || !gefahr) f.push('Aufbau: kein Name');
        for (const tox of [null, 0]) {
          const ki = { tox, warning: GIFT }; K.lege([K.scan('b', 'Gemeiner Bocksdorn', 'Lycium halimifolium', 5, ki)], [], [e('Gemeiner Bocksdorn', 'Lycium halimifolium', ki)]);
          const h = K.hinter(eine()), t = favorit(); if (h.ungiftig || h.text.indexOf('Alkaloide') < 0 || !eine().eigen) f.push('gelernt, KI ' + tox + ': ' + h.wo + ' „' + h.titel + '“ ' + h.text.slice(0, 120)); if (/Ungiftig/.test(t) || t.indexOf('Alkaloide') < 0) f.push('Favorit, KI ' + tox + ': ' + t.slice(0, 120)); if (verlauf()) f.push('Verlauf, KI ' + tox + ': „in DB“');
          K.lege([K.scan('b', 'Gemeiner Bocksdorn', 'Lycium halimifolium', 5, ki)], [], []); const s = K.hinter(eine()); if (s.wo !== 'scan' || s.text.indexOf('Alkaloide') < 0 || !/Lycium barbarum/.test(s.ziele.join())) f.push('nur gescannt, KI ' + tox + ': ' + s.wo + ' ' + s.text.slice(0, 160)); if (verlauf()) f.push('nur gescannt, Verlauf: „in DB“');
        }
        // Auch bei einer Form, die die Liste nicht führt, und bei einem ungeprüften Eintrag steht im Fenster, was die KI schrieb; bei der geprüften Art gilt der Eintrag
        const rumpf = DB.find((s) => s && s._unverified && !s._eigen && /^[A-Z][a-z]+ [a-z]{4,}$/.test(s.lat || '') && gsMatchScanToDb(s.name, s.lat) === s && _gsFundListe(s.lat, s.name, s) === s); for (const [name, lat, soll] of [['Bittermandel', 'Prunus dulcis var. amara', true], [rumpf.name, rumpf.lat, true], ['Mandelbaum', 'Prunus dulcis', false]]) { K.lege([K.scan('b', name, lat, 5, { tox: 0, warning: GIFT })], [], []); gsScanHistoryOpen('h_0'); const d = document.getElementById('scan-detail-modal'), t = d ? d.textContent : ''; if (d) d.remove(); if ((t.indexOf('Alkaloide') >= 0) !== soll) f.push('Fenster ' + name + ' / ' + lat + ': ' + (soll ? 'ohne' : 'mit') + ' Text der KI'); }
        const karte = (warning) => { showScanResult({ name: 'Gemeiner Bocksdorn', latin: 'Lycium halimifolium', category: 'wildpflanze', confidence: 93, toxicity: 0, edible: false, description: 'Ein Strauch.', warning, _scanId: 'fa30' }, { erneut: true }); return /Vollständiger Eintrag/.test(document.getElementById('scan-result').textContent); }; if (karte(GIFT)) f.push('Ergebniskarte: „Vollständiger Eintrag“ trotz der Warnung'); if (!karte('')) f.push('Ergebniskarte ohne Warnung: „Vollständiger Eintrag“ fehlt');
        // Eine Entwarnung in fünf Sprachen, ein Eintrag, der selbst warnt, und ein von der Person umbenannter Fund: Es gilt der Eintrag
        const weg = [['Keine bekannten Risiken', 'Lycium halimifolium'], ['Aucun risque connu', 'Lycium halimifolium'], ['Nessun rischio noto.', 'Lycium halimifolium'], ['Harmless', 'Lycium halimifolium'], ['Ningún riesgo conocido', 'Lycium halimifolium'], ['', 'Lycium halimifolium'], [GIFT, warnt], [GIFT, gefahr]].filter(([warning, lat]) => { K.lege([K.scan('b', 'Quarzblume', lat, 5, { warning })], [], []); return !eine().sp; }); if (weg.length) f.push('führen nicht zu ihrem Eintrag: ' + weg.map((x) => '„' + x[0] + '“ ' + x[1]).join(', '));
        // Der Eintrag warnt selbst, etwa vor einem Doppelgänger. Was die KI zu DIESEM Fund schrieb, steht trotzdem auf seiner Seite und im Fenster, gelernt und nur gescannt
        for (const lat of [warnt, gefahr]) for (const gelernt of [true, false]) for (const warning of ['Kein Verzehr! Tödlich giftig.', 'Toxique. Ne pas consommer.']) { K.lege([K.scan('b', 'Quarzblume', lat, 5, { warning })], [], gelernt ? [e('Quarzblume', lat, { warning })] : []); const g = eine(), h = K.hinter(g); gsScanHistoryOpen('h_0'); const d = document.getElementById('scan-detail-modal'), w = d ? d.textContent : ''; if (d) d.remove(); [[h.wo, h.text], ['Fenster', w]].forEach(([wo, x]) => { if (x.indexOf('Hinweis der KI · nicht geprüft: ' + warning) < 0) f.push(lat + (gelernt ? ', gelernt' : '') + ', „' + warning + '“: fehlt, ' + wo); }); if (!g.sp) f.push(lat + ': kein Eintrag'); }
        K.lege([K.scan('b', 'Quarzblume', 'Lycium halimifolium', 5, { warning: GIFT, geaendert: 1 })], [], []); if (!eine().sp) f.push('Ein umbenannter Fund trägt den Text der Liste, nicht den der KI');
        // Die Verwechslung, die nur die KI nennt, steht auf der Seite der Karte und hinter dem Favoriten, in der Sprache der Person und auch ohne ein Wort wie „giftig“ — neben der eigenen Warnung des Eintrags. Eine Entwarnung nicht
        for (const [lookalike, lat, soll] of [['Nicht mit der giftigen Tollkirsche verwechseln', 'Lycium halimifolium', true], ['Verwechslungsgefahr mit dem Gefleckten Schierling!', 'Lycium halimifolium', true], ['Gefährlicher Doppelgänger: Wasserschierling', 'Lycium halimifolium', true], ['Risque de confusion avec la ciguë, dangereuse', 'Lycium halimifolium', true], ['Easily confused with fatal hemlock', 'Lycium halimifolium', true], ['Si confonde con la cicuta maggiore (pericolosa)', 'Lycium halimifolium', true], ['Se confunde con la cicuta, muy peligrosa', 'Lycium halimifolium', true], ['Nicht mit der giftigen Tollkirsche verwechseln', gefahr, true], ['Keine giftigen Doppelgänger', 'Lycium halimifolium', false], ['Keine giftigen Doppelgänger bekannt.', 'Lycium halimifolium', false], ['No dangerous lookalikes', 'Lycium halimifolium', false], ['', 'Lycium halimifolium', false]]) {
          K.lege([K.scan('b', 'Quarzblume', lat, 5)], [], [e('Quarzblume', lat, { lookalike })]); const g = eine(), h = K.hinter(g), t = favorit(), da = (x) => /Hinweis der KI · nicht geprüft/.test(x) && x.indexOf(lookalike) >= 0; if (!g.sp || h.wo !== 'seite' || da(h.text) !== soll || da(t) !== soll) f.push('„' + lookalike + '“, ' + lat + ': Karte ' + da(h.text) + ', Favorit ' + da(t) + (g.sp ? '' : ', kein Eintrag')); }
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Warntext ohne Stufe: gelernt, nur gescannt, Favorit, Verlauf, Ergebniskarte · 7 Funde ohne eigene Warnung und ein umbenannter: der Eintrag · neben der Warnung des Eintrags 8-mal der Text der KI · ihre Verwechslung in fünf Sprachen als Kasten, eine Entwarnung nie' };
    },
  },
  {
    name: 'FA31 · Ein unsicherer Fund („cf.“, „nr.“, „Aloë“), vor dem die KI warnt, behält Karte und Warnung, auch wenn die Art selbst daneben gescannt ist — in beiden Reihenfolgen, gelernt und nur gescannt; ihre Karte bleibt ohne die Warnung der KI',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'); let n = 0;
      try {
        const sicher = [['Zackenmützen-Moos', 'Racomitrium lanuginosum'], ['Parasol', 'Macrolepiota procera'], ['Echte Aloe', 'Aloe vera'], ['Heidelbeere', 'Vaccinium myrtillus']], schreib = [(a, b) => a + ' cf. ' + b, (a, b) => a + ' nr. ' + b, (a, b) => a.replace(/e$/, 'ë') + ' ' + b];
        sicher.forEach(([name, lat]) => schreib.forEach((s) => { const [a, b] = lat.split(' '), l = s(a, b); if (l === lat || (/ë/.test(l) && a !== 'Aloe')) return;
          for (const gelernt of [true, false]) for (const [zuerst, dann] of [[5, 9], [9, 5]]) { n++;
            const ki = { tox: 4, toxic: true }, eigen = gelernt ? [{ id: 'SCAN_1', name: 'Quarzblume', lat: l, uid, cat: 'wildpflanze', tox: 4, toxic: true, sourceScan: { confidence: 97 } }] : [];
            K.lege([K.scan('c', 'Quarzblume', l, zuerst, ki)], eigen, []); const allein = _gsKarteiLesen().karten[0], ha = K.hinter(allein);
            K.lege([K.scan('c', 'Quarzblume', l, zuerst, ki), K.scan('s', name, lat, dann)], eigen, []); const kk = _gsKarteiLesen().karten, wo = kk.find((g) => g.name === 'Quarzblume'), art = kk.find((g) => g !== wo), h = wo && K.hinter(wo), was = l + (gelernt ? ', gelernt' : '') + (zuerst < dann ? ', jünger' : ', älter');
            if (K.stufe(ha.karte) !== 4) f.push(was + ' allein: „' + ha.karte + '“'); if (kk.length !== 2 || !h || h.karte !== ha.karte || h.stufe !== ha.stufe || h.wo !== ha.wo || h.stufe < 4) f.push(was + ' neben „' + name + '“: ' + kk.length + ' Karten, „' + (h ? h.karte : 'keine') + '“ → ' + (h ? h.wo + ' ' + h.stufe : '')); if (!art || !art.sp || /laut KI/.test(K.hinter(art).karte)) f.push(was + ': die Karte von ' + name + ' „' + (art ? K.hinter(art).karte : 'fehlt') + '“'); }
        }));
        if (n < 32) f.push('Aufbau: ' + n + ' Lagen');
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.length + ': ' + f.slice(0, 4).join(' · ') } : { ok: true, info: n + ' Lagen: zwei Karten, die Warnung ist dieselbe wie beim Fund allein' };
    },
  },
  {
    name: 'FA32 · Steht der alte lateinische Name selbst ungeprüft in der Liste, zählt der deutsche Name trotzdem: „Herbstzeitlose (Valeriana olitoria)“ ist kein Nüsslisalat — an jedem solchen Namen mit drei Giftpflanzen gemessen; die Stufe der KI und „Noch nicht geprüft“ gehen nicht verloren',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = []; let n = 0, m = 0;
      try {
        const rumpf = DB.filter((s) => s && !s._eigen && s._unverified && !s._community && /^[A-Za-zäöü×-]+ [a-zäöü-]{3,}/.test(s.lat || '') && gsMatchScanToDb('Quarzblume', s.lat) === s), ziel = rumpf.map((s) => [s, _gsFundListe(s.lat, 'Quarzblume', s)]).filter(([s, z]) => z && z !== s && !z._unverified);
        for (const gift of ['Herbstzeitlose', 'Roter Fingerhut', 'Fliegenpilz']) { const soll = Math.round(_gsKarteiStufe(gsMatchScanToDb(gift, ''))), schlecht = []; ziel.forEach(([s, z]) => { K.lege([K.scan('r', gift, s.lat, 5)], [], []); const g = _gsKarteiLesen().karten[0], h = K.hinter(g); n++; if (K.stufe(h.karte) < soll || h.stufe < soll || h.ungiftig || g.name !== gift || !/145/.test(h.text)) schlecht.push(s.lat + ' „' + h.karte + '“ → ' + h.titel + ' ' + h.stufe + (h.ungiftig ? ' Ungiftig' : '')); }); if (soll < 4) f.push('Aufbau: ' + gift + ' Stufe ' + soll); if (schlecht.length) f.push(gift + ': ' + schlecht.length + ' von ' + ziel.length + ', z. B. ' + schlecht.slice(0, 2).join(' ‖ ')); }
        if (ziel.length < 40) f.push('Aufbau: nur ' + ziel.length + ' Namen');
        // Derselbe Rumpf unter seinem heutigen deutschen Namen: der geprüfte Eintrag
        const harmlos = ziel.filter(([s, z]) => gsMatchScanToDb(z.name, '') && _gsNormLat(gsMatchScanToDb(z.name, '').lat) === _gsNormLat(z.lat)), weg = harmlos.filter(([s, z]) => { K.lege([K.scan('r', z.name, s.lat, 5)], [], []); m++; return (_gsKarteiLesen().karten[0].sp || {}).lat !== z.lat; }); if (weg.length) f.push(weg.length + ' von ' + harmlos.length + ' führen unter ihrem Namen nicht mehr zum Eintrag: ' + weg.slice(0, 3).map(([s, z]) => z.name + ' / ' + s.lat).join(', '));
        // Warnt der Name wenig und die KI mehr, gilt die KI. Warnt der Name nur mit Worten, bleibt „Noch nicht geprüft“. Steckt der Name im Namen des Eintrags, widerspricht er ihm nicht
        const lose = (ziel.find(([s, z]) => _gsKarteiStufe(z) === 0) || [])[0], leicht = DB.find((s) => s && !s._eigen && !s._unverified && Number(s.tox) === 2 && gsMatchScanToDb(s.name, '') === s && gsMatchScanToDb(s.name, lose.lat) === lose), wort = DB.find((s) => s && !s._eigen && !s._unverified && _gsKarteiStufe(s) === 0.45 && gsMatchScanToDb(s.name, '') === s && gsMatchScanToDb(s.name, lose.lat) === lose);
        for (const [s, mehr, soll] of [[leicht, {}, 2], [leicht, { tox: 5, toxic: true }, 5], [wort, {}, 0.4], [wort, { tox: 4, toxic: true }, 4]]) { K.lege([K.scan('r', s.name, lose.lat, 5, mehr)], [], []); const h = K.hinter(_gsKarteiLesen().karten[0]); if (K.stufe(h.karte) !== soll || h.stufe < soll || h.ungiftig || (s === wort && !_gsGefahrText(h.text))) f.push(s.name + ' / ' + lose.lat + ', KI ' + mehr.tox + ': „' + h.karte + '“ → ' + h.wo + ' ' + h.stufe); }
        const kurz = ziel.map(([s, z]) => [s, z, String(z.name).split(/[\s-]+/).pop()]).filter(([s, z, w]) => w.length > 5 && w !== z.name && _gsKarteiStufe(z) === 0 && _gsKarteiStufe(gsMatchScanToDb(w, '')) > 0.4 && _gsNormLat(gsMatchScanToDb(w, '').lat) !== _gsNormLat(z.lat)), fehl = kurz.filter(([s, z, w]) => { K.lege([K.scan('r', w[0].toUpperCase() + w.slice(1), s.lat, 5)], [], []); return (_gsKarteiLesen().karten[0].sp || {}).lat !== z.lat; }); if (!kurz.length) f.push('Aufbau: kein kurzer Name'); if (fehl.length) f.push(fehl.length + ' von ' + kurz.length + ' kurzen Namen warnen ohne Grund: ' + fehl.slice(0, 3).map(([s, z, w]) => w + ' / ' + s.lat + ' (' + z.name + ')').join(', '));
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: n + ' Karten (jeder ungeprüfte alte Name, drei Giftpflanzen): alle warnen, keine Seite „Ungiftig“ · ' + m + ' unter ihrem heutigen Namen: der geprüfte Eintrag' };
    },
  },
  {
    name: 'FA33 · Was die Community vor einer Art warnt, erreicht den Fund, der nur ihren deutschen Namen trägt: ohne Latein, mit fremdem Latein und gelernt — als ungeprüfter Eintrag, mit einem Knopf dorthin; ihre Entwarnung steht nirgends',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'), raus = () => { for (let i = DB.length - 1; i >= 0; i--) if (DB[i] && DB[i].id === 'COM_fa33') DB.splice(i, 1); _gsArtenListeNeu(); }, fenster = () => { gsScanHistoryOpen('h_0'); const d = document.getElementById('scan-detail-modal'), t = d ? d.textContent.replace(/\s+/g, ' ') : ''; if (d) d.remove(); return t; };
      try {
        for (const [mehr, soll] of [[{ warning: 'Kein Verzehr! Giftig für Kinder' }, 'Kein Verzehr! Giftig für Kinder'], [{ lookalike: 'Giftiger Doppelgänger am selben Standort' }, 'Giftiger Doppelgänger'], [{ warning: 'Keine bekannten Risiken' }, ''], [{}, '']]) {
          raus(); DB.push(Object.assign({ id: 'COM_fa33', name: 'Glimmerkraut', lat: 'Zzzus glimmeii', cat: 'wildpflanze', tox: null, edible: false, toxic: false, _community: true, _unverified: true }, mehr)); _gsArtenListeNeu();
          for (const [lat, gelernt] of [['', false], ['Yyyus fremdensis', false], ['Yyyus fremdensis', true]]) {
            K.lege([K.scan('g', 'Glimmerkraut', lat, 5)], gelernt ? [{ id: 'SCAN_1', name: 'Glimmerkraut', lat, uid, cat: 'wildpflanze', tox: null, sourceScan: { confidence: 97 } }] : [], []); const g = _gsKarteiLesen().karten[0], h = K.hinter(g), t = fenster(), was = (lat || 'ohne Latein') + (gelernt ? ', gelernt' : '') + ' neben ' + JSON.stringify(mehr);
            [h.text, t].forEach((x, i) => { const satz = x.indexOf('Unter „Glimmerkraut“ warnt ein ungeprüfter Eintrag: ' + (soll || 'x')) >= 0; if (satz !== !!soll || /warnt unsere Liste/.test(x) || (!soll && /bekannten Risiken/.test(x))) f.push(was + ', ' + (i ? 'Fenster' : h.wo) + ': ' + x.slice(0, 160)); }); if (soll && !h.ziele.some((z) => /Zzzus glimmeii/.test(z))) f.push(was + ': kein Knopf zur Art'); if (K.stufe(h.karte) > 0.4 || h.ungiftig) f.push(was + ': „' + h.karte + '“'); }
        }
      } finally { raus(); zurueck(); }
      return f.length ? { ok: false, warum: f.length + ': ' + f.slice(0, 3).join(' · ') } : { ok: true, info: '12 Lagen: Warnung und Verwechslung auf Seite und Fenster, mit Knopf; eine Entwarnung schweigt' };
    },
  },
  {
    name: 'FA34 · Der Start mit vielen gelernten Arten bleibt schnell: Bei einem Namen, den die Liste nicht kennt, fragt niemand die ganze Liste — und was sie kennt, wird weiter gefunden, unter jedem Namen, Namensteil, Zweitnamen und Binomen',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], uid = localStorage.getItem('gs_sb_uid'), echt = gsMatchScanToDb; let rufe = 0, n = 0;
      try {
        const buch = (i) => [i % 26, Math.floor(i / 26) % 26].map((x) => String.fromCharCode(97 + x)).join(''), eigene = [...Array(60)].map((_, i) => ({ id: 'USR_' + i, name: 'Quarz' + buch(i) + 'zyx', lat: 'Zzzus ' + buch(i) + 'zensis', uid, cat: 'wildpflanze', tox: null, sourceScan: { confidence: 97 } }));
        localStorage.setItem('gs_scan_history', '[]'); localStorage.setItem('gs_confirmed_species', '[]'); localStorage.setItem('gs_user_species_db', JSON.stringify(eigene)); gsEigeneArtenLaden('abmelden', { niemand: true });
        window.gsMatchScanToDb = function () { rufe++; return echt.apply(this, arguments); }; const erg = gsEigeneArtenLaden('start'); window.gsMatchScanToDb = echt; if (erg.geladen !== 60) f.push('Aufbau: ' + erg.geladen + ' geladen'); if (rufe > 0) f.push(rufe + ' Suchen durch die ganze Liste bei 60 unbekannten Arten');
        // Das Verzeichnis sagt nie „kann nicht sein“, wo die Suche etwas findet
        const fehlt = [], frag = (name, lat) => { n++; if (echt(name, lat) && !_gsTrefferMoeglich({ name, lat })) fehlt.push(name + ' / ' + lat); }, L = DB.filter((s) => s && !s._eigen && s.name && s.lat);
        L.forEach((s, i) => { if (i % 9 === 0) { frag(s.name, 'Zzzus fremdensis'); frag(s.name.toUpperCase(), ''); frag('Quarzblume', s.lat); } if (i % 60 === 0) { const t = s.name.split(/[\s\/(),-]+/).filter(Boolean); t.forEach((x) => frag(x, '')); frag(s.name + ' (Garten)', ''); frag('Quarzblume / ' + s.name, ''); frag(s.name.slice(0, -1), ''); frag('Quarzblume', s.lat.split(' ')[0]); frag('Quarzblume', s.lat + ' L.'); } }); Object.keys(window.GS_SYNONYMS || {}).forEach((x) => frag(x, '')); if (fehlt.length) f.push(fehlt.length + ' Namen gehen verloren: ' + fehlt.slice(0, 5).join(', ')); if (n < 1500) f.push('Aufbau: ' + n + ' Namen');
        // Ein Name aus fremder Hand, der aussieht wie ein Schlüssel des Merkers, nimmt keiner Karte die Marke
        const fp = L.find((s) => s.name === 'Fliegenpilz'); for (const boese of ['=0=Fliegenpilz', '0|Fliegenpilz', 'orte', '__proto__', 'constructor']) { _gsArtenListeNeu(); K.lege([K.scan('x', boese, fp.lat, 5), K.scan('y', 'Fliegenpilz', fp.lat, 9)], [], []); const kk = _gsKarteiLesen().karten; if (kk.length !== 1 || !kk[0].sp || K.stufe(K.hinter(kk[0]).karte) < 4) f.push('„' + boese + '“ neben dem Fliegenpilz: ' + kk.map((g) => g.name + ' ' + (g.sp ? 'in der Liste' : 'ohne Eintrag')).join(', ')); }
        // Ein Latein aus fremder Hand, das heisst wie ein Schlüssel eines Objekts: Verlauf, Kartei und Laden gehen weiter
        for (const lat of ['constructor sp. abc', 'toString spec. valueOf', '__proto__ sp. abc', 'constructor constructor']) { try { K.lege([K.scan('x', 'Quarzkraut', lat, 5), K.scan('y', 'Fliegenpilz', fp.lat, 9)], [{ id: 'SCAN_1', name: 'Quarzkraut', lat, uid, cat: 'wildpflanze', tox: null, sourceScan: { confidence: 97 } }], []); openScanHistoryFull(); gsScanHistAnsicht('kartei'); if (K.karten().length !== 2 || !DB.some((s) => s && s._eigen && s.name === 'Quarzkraut')) f.push('„' + lat + '“: ' + K.karten().length + ' Karten'); } catch (e) { f.push('„' + lat + '“ wirft: ' + e.message); } }
      } finally { window.gsMatchScanToDb = echt; zurueck(); }
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '60 unbekannte Arten geladen, 0 Suchen durch die Liste · ' + n + ' Namen geprüft: keiner geht verloren · fünf fremde Namen und vier fremde lateinische stören keine Karte' };
    },
  },
  {
    name: 'FA35 · Das Foto eines Fundes steht dort, wohin seine Karte führt: Was die KI „Stark giftig“ nannte, ist nie „Dein Foto“ auf der Seite der harmlosen Art, und die gelernte Giftart zeigt nicht das Foto der harmlosen — auch nicht im gespeicherten Eintrag',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], kurz = (u) => String(u || '').split('/').pop(); let n = 0;
      const seite = (sp) => { openDetail(sp.id); const mc = document.getElementById('modal-content'), t = mc.textContent.replace(/\s+/g, ' '), b = [...mc.querySelectorAll('img')].map((i) => kurz(i.getAttribute('src'))); closeModal('detail-modal'); return { eigen: /Dein Foto vom/.test(t), b }; };
      try {
        for (const [gift, gut, mehr] of [[['Gifthäubling', 'Pholiota mutabilis'], ['Stockschwämmchen', 'Kuehneromyces mutabilis'], {}], [['Bleuet', 'Cyanus segetum'], ['Kornblume', 'Centaurea cyanus'], { warning: 'Peut irriter la peau.' }], [['Zwergkiwi', 'Actinidia deliciosa'], ['Kiwi', 'Actinidia chinensis'], { tox: 4, toxic: true }]]) {
          const li = _gsVorsichtigste(_gsLatIndex()[_gsNormLat(gut[1])] || []), was = gift.join(' / '); if (!li) { f.push('Aufbau: ' + gut[1] + ' fehlt'); continue; }
          const A = (gutFoto, giftFoto, erst) => { const x = K.scan('z1', gift[0], gift[1], 5, Object.assign(giftFoto ? { photoUrl: K.url('gift') } : {}, mehr)), y = K.scan('z2', gut[0], gut[1], 9, gutFoto ? { photoUrl: K.url('gut') } : {}), b = [K.art(1, gift[0], gift[1], Object.assign({ scan_id: 'z1' }, mehr)), K.art(2, gut[0], gut[1], { scan_id: 'z2' })]; K.lege([x, y], erst ? b : b.reverse(), []); return DB.find((s) => s && s._eigen && s.name === gift[0]); };
          for (const [gF, gi] of [[true, false], [false, true], [true, true]]) for (const erst of [true, false]) {
            n++; const e = A(gF, gi, erst); if (!e) { f.push(was + ': nicht gelernt'); continue; }
            const s = seite(li), g = _gsArtEigeneFotos(e).map((x) => kurz(x.src)), l = _gsArtEigeneFotos(li).map((x) => kurz(x.src));
            if (String(g) !== (gi ? 'gift.jpg' : '')) f.push('Seite der gelernten ' + was + ': ' + (g.join(',') || 'kein Foto')); if (String(l) !== (gF ? 'gut.jpg' : '') || s.eigen !== gF || s.b.indexOf('gift.jpg') >= 0) f.push('Seite von ' + gut[0] + ': ' + (l.join(',') || 'kein Foto') + (s.eigen ? ', „Dein Foto“' : ''));
            _gsEigeneFotosNachtragen(); const st = K.les('gs_confirmed_species').map((x) => x.name + ':' + kurz(x.foto)).sort().join(' '), soll = [gift[0] + ':' + (gi ? 'gift.jpg' : ''), gut[0] + ':' + (gF ? 'gut.jpg' : '')].sort().join(' '); if (st !== soll) f.push('gespeichert: ' + st);
          }
        }
        // Zwei Scans derselben Pflanze, nur einer mit Warnung: eine Karte, eine Seite, beide Fotos. Und „cf.“ bei einer Art, die die Liste nicht kennt, bleibt dieselbe
        K.lege([K.scan('z1', 'Zwergkiwi', 'Actinidia deliciosa', 5, { photoUrl: K.url('mit'), tox: 4, toxic: true }), K.scan('z2', 'Zwergkiwi', 'Actinidia deliciosa', 9, { photoUrl: K.url('ohne') })], [K.art(1, 'Zwergkiwi', 'Actinidia deliciosa', { tox: 4, toxic: true })], []);
        const z = DB.find((s) => s && s._eigen), kw = _gsVorsichtigste(_gsLatIndex()['actinidia chinensis']); if (_gsArtEigeneFotos(z).length !== 2 || _gsArtEigeneFotos(kw).length) f.push('zwei Scans, eine Warnung: ' + _gsArtEigeneFotos(z).length + ' Fotos auf der gelernten Seite, ' + _gsArtEigeneFotos(kw).length + ' auf der von Kiwi');
        K.lege([K.scan('z1', 'Quarzkraut', 'Zzzus cf. nova', 5, { photoUrl: K.url('cf') })], [K.art(1, 'Quarzkraut', 'Zzzus nova')], []); _gsEigeneFotosNachtragen(); if (kurz(K.les('gs_confirmed_species')[0].foto) !== 'cf.jpg') f.push('„Zzzus cf. nova“ gibt der gelernten Art kein Foto');
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.length + ': ' + f.slice(0, 4).join(' · ') } : { ok: true, info: n + ' Lagen aus drei Paaren, in beiden Reihenfolgen: beide Seiten, beide gespeicherten Einträge · zwei Scans, eine Warnung · „cf.“' };
    },
  },
  {
    name: 'FA36 · „Aus meiner Artenliste entfernen“ nimmt nur diese Art: Wer den Gifthäubling entfernt, behält Karte und Foto des Stockschwämmchens — und liegt dieselbe Art zweimal da, unter altem und neuem Namen, gehen beide',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], namen = () => (K.les('gs_confirmed_species') || []).concat(K.les('gs_user_species_db') || []).map((x) => x.name + ' / ' + x.lat).sort().join(' ‖ ');
      const weg = async (name) => { const e = DB.find((s) => s && s._eigen && s.name === name); if (!e) { f.push('Aufbau: ' + name + ' nicht gelernt'); return; } await gsEigeneArtEntfernen(e.id); };
      try {
        window.gsConfirmModal = async () => true; window.gsToast = () => {}; const uid = localStorage.getItem('gs_sb_uid');
        for (const [gift, gut, mehr] of [[['Gifthäubling', 'Pholiota mutabilis'], ['Stockschwämmchen', 'Kuehneromyces mutabilis'], {}], [['Bleuet', 'Cyanus segetum'], ['Kornblume', 'Centaurea cyanus'], { warning: 'Peut irriter la peau.' }], [['Bleuet', 'Cyanus segetum'], ['Bleuet', 'Centaurea cyanus'], { warning: 'Peut irriter la peau.' }], [['Zwergkiwi', 'Actinidia deliciosa'], ['Kiwi', 'Actinidia chinensis'], { tox: 2 }]]) for (const erst of [true, false]) {
          const b = [K.art(1, gift[0], gift[1], mehr), K.art(2, gut[0], gut[1], { foto: K.url('gut') })]; K.lege([], erst ? b : b.reverse(), []); await weg(gift[0]); const k = K.auf(); closeScanHistoryFull();
          if (namen() !== gut.join(' / ') || k.length !== 1 || !/gut\.jpg$/.test(k[0].bild)) f.push(gift.join(' / ') + ' entfernt: es bleibt „' + namen() + '“, ' + k.length + ' Karten');
        }
        // Dieselbe Art zweimal: unter zwei lateinischen Namen, die beide nicht in der Liste stehen, unter demselben mit und ohne Warnung, und in beiden Ablagen
        const idx = _gsLatIndex(); if (idx['dicentra spectabilis'] || idx['lamprocapnos spectabilis'] || _gsLatArt('Dicentra spectabilis') !== _gsLatArt('Lamprocapnos spectabilis')) f.push('Aufbau: Dicentra');
        for (const [x, y, wo] of [[['Quarzherz', 'Dicentra spectabilis', { tox: 4 }], ['Quarzherz', 'Lamprocapnos spectabilis', { tox: 4 }], 'zwei Namen'], [['Bleuet', 'Cyanus segetum', { warning: 'Peut irriter la peau.' }], ['Bleuet', 'Cyanus segetum', {}], 'mit und ohne Warnung']]) {
          K.lege([], [K.art(1, x[0], x[1], x[2])], [Object.assign(K.art(2, y[0], y[1], y[2]), { uid })]); await weg(x[0]); if (namen()) f.push(wo + ': es bleibt „' + namen() + '“');
        }
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.length + ': ' + f.slice(0, 4).join(' · ') } : { ok: true, info: 'vier Paare in beiden Reihenfolgen: Der andere Fund bleibt mit Karte und Foto · dieselbe Art zweimal geht ganz' };
    },
  },
  {
    name: 'FA37 · Wer eine andere Möglichkeit antippt und zurückgeht, findet Karte und Fenster wie vorher, auch mit dem Satz, den die KI selbst schrieb — ein Satz der App oder der Liste heisst nie „Hinweis der KI“',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], fenster = () => { gsScanHistoryOpen('h_0'); const d = document.getElementById('scan-detail-modal'), t = d ? d.textContent.replace(/\s+/g, ' ').trim() : ''; if (d) d.remove(); return t; };
      const bild = () => { const k = K.auf().map((x) => x.name + ' [' + x.lat + '] ' + x.text.replace(/\d+\. \S+ ·/, '')); closeScanHistoryFull(); return { k: k.join(' ‖ '), t: fenster() }; };
      try {
        const eisen = DB.find((s) => s && !s._unverified && s.lat === 'Aconitum napellus' && s.warning);
        for (const [name, latin, warnung, umweg] of [['Bleuet', 'Cyanus segetum', '', false], [eisen.name, eisen.lat, '', false], ['Quarzkraut', 'Zzzus nova', '', false], ['Quarzkraut', 'Zzzus nova', 'Kein Verzehr! Milchsaft reizt die Haut', false], ['Quarzkraut', 'Zzzus nova', 'Kein Verzehr! Milchsaft reizt die Haut', true], ['Bleuet', 'Cyanus segetum', 'Kein Verzehr! Tödlich giftig.', true]]) {
          K.lege([K.scan('z1', name, latin, 5, { warning: warnung, confidence: 90 })], [], []); const vor = bild();
          const r0 = { _scanId: 'z1', name, latin, confidence: 90, toxicity: 0, toxic: false, edible: false, warning: warnung, alternatives: [{ name: 'Löwenzahn', latin: 'Taraxacum officinale', confidence: 20, toxicity: 0 }, { name: eisen.name, latin: eisen.lat, confidence: 9, toxicity: 5 }] };
          let r1 = _gsScanNeueArt(r0, r0.alternatives[0], 'wahl'); if (!_gsScanVerlaufAendern(r1)) f.push('Aufbau: nicht umbenannt'); if (umweg) { r1 = _gsScanNeueArt(r1, r1.alternatives.find((a) => a.name === eisen.name), 'wahl'); _gsScanVerlaufAendern(r1); } if (/Hinweis der KI/.test(fenster())) f.push(name + ': Unter der gewählten Art steht der Hinweis der KI zur ersten'); const r2 = _gsScanNeueArt(r1, r1.alternatives.find((a) => a.name === name), 'wahl'); _gsScanVerlaufAendern(r2); gsEigeneArtenLaden('neu');
          const nach = bild(), h = K.les('gs_scan_history')[0]; if (h.name !== name || h.geaendert) f.push('Aufbau: ' + name + ' heisst ' + h.name);
          if ((nach.t.match(/Hinweis der KI · nicht geprüft: (.*?)(?:Wild|$|\ud83d)/) || ['', ''])[1].indexOf(warnung) !== 0 || (!warnung && /Hinweis der KI/.test(nach.t))) f.push(name + ' / ' + latin + (umweg ? ', über zwei' : '') + ', KI „' + warnung + '“: „' + (nach.t.match(/Hinweis der KI.{0,90}/) || ['kein Hinweis'])[0] + '“'); if (nach.k !== vor.k) f.push(name + ': Karte „' + vor.k + '“ → „' + nach.k + '“'); if (nach.t !== vor.t) f.push(name + ': das Fenster ist anders: ' + nach.t.slice(0, 160));
        }
        // Danach kommt der Abgleich: Die Zeile der Cloud kennt den Text nicht, und eine Kopie von früher geht im Scan auf. Er bleibt in beiden Fällen, und kein bestehender Text ist überschrieben
        { const W = __wolke, wz = W.an(), T = 'Kein Verzehr! Milchsaft reizt die Haut', oben = (sid) => gsScanPersistToCloud({ _scanId: sid, name: 'Quarzkraut', latin: 'Zzzus nova', category: 'wildpflanze', confidence: 90, toxicity: 0, edible: false, alternatives: [] });
          const hin = (e) => { const r0 = { _scanId: e.id, name: e.name, latin: e.latin, confidence: 90, toxicity: 0, toxic: false, edible: false, warning: T, alternatives: [{ name: 'Löwenzahn', latin: 'Taraxacum officinale', confidence: 20, toxicity: 0 }] }, r1 = _gsScanNeueArt(r0, r0.alternatives[0], 'wahl'); _gsScanVerlaufAendern(r1); return () => _gsScanVerlaufAendern(_gsScanNeueArt(r1, r1.alternatives.find((a) => a.name === e.name), 'wahl')); };
          try {
            K.lege([], [], []); await oben('z9'); const e9 = K.scan('z9', 'Quarzkraut', 'Zzzus nova', 0, { warning: T, confidence: 90 }); K.lege([e9], [], []); hin(e9)(); const h0 = K.les('gs_scan_history')[0]; if (h0.warning !== GS_SCAN_UNGEPRUEFT_TEXT) f.push('ein bestehender Text ist überschrieben: „' + h0.warning + '“');
            await gsLoadCloudScans(); const da = W.verlauf(); if (da.length !== 1 || !da[0]._cloud) f.push('Aufbau: Der Abgleich hat die Zeile nicht genommen: ' + JSON.stringify(da.map((x) => [x.name, x._cloud]))); else if (fenster().indexOf(T) < 0) f.push('nach dem Abgleich ist der Satz der KI weg');
            // Eine Kopie von früher, die die Person umbenannt hat, geht in ihrem Scan auf und nimmt den Text mit
            K.lege([], [], []); W.zeilen.length = 0; await oben('z8'); const s8 = K.scan('z8', 'Quarzkraut', 'Zzzus nova', 0, { confidence: 90 }), k7 = Object.assign({}, s8, { id: 'z7', warning: T }); K.lege([k7], [], []); hin(k7); const um = K.les('gs_scan_history')[0], zeit = Date.parse(W.zeilen[0].created_at); delete um.id; K.lege([Object.assign({}, s8, { ts: zeit, _zeilen: [W.zeilen[0].id] }), Object.assign(um, { ts: zeit, _cloud: true })], [], []); await gsLoadCloudScans();
            const zwei = W.verlauf(); if (zwei.length !== 1 || !zwei[0].geaendert) f.push('Aufbau: Die Kopie geht nicht im Scan auf: ' + JSON.stringify(zwei.map((x) => [x.name, x.geaendert]))); else if (zwei[0].ki_warnung !== T) f.push('die Kopie verliert den Satz der KI');
          } finally { await wz(); } }
        // Gegenrichtung: Was die KI selbst schrieb, bleibt ihr Hinweis, auch neben einem Satz der App
        K.lege([K.scan('z1', 'Quarzkraut', 'Zzzus nova', 5, { warning: 'Milchsaft reizt die Haut' })], [], []); if (!/Hinweis der KI · nicht geprüft: Milchsaft reizt die Haut/.test(fenster())) f.push('der Satz der KI fehlt im Fenster'); if (_gsFundKi({ warning: 'Milchsaft reizt die Haut' }) !== 0.45 || _gsFundKi({ warning: eisen.warning }) !== 0) f.push('gerechnet: ' + _gsFundKi({ warning: 'Milchsaft reizt die Haut' }) + ' / ' + _gsFundKi({ warning: eisen.warning }));
      } finally { zurueck(); }
      return f.length ? { ok: false, warum: f.length + ': ' + f.slice(0, 3).join(' · ') } : { ok: true, info: 'sechs Funde hin und zurück, zwei über einen Umweg: Karte und Fenster wie vorher, der Satz der KI auch, kein Satz der App oder der Liste als ihrer · auch nach dem Abgleich und in einer Kopie von früher' };
    },
  },
  {
    name: 'FA38 · Führt nur ein alter lateinischer Name zu einem Eintrag, steht auf dessen Seite und im Fenster auch, was der deutsche Name warnt, selbst ohne das Wort „giftig“ — und hinter jedem Knopf des Fensters steht dieselbe Warnung: „Stark giftig laut KI“ führt nie auf eine Seite, die davon nichts weiss',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [], raus = () => { for (let i = DB.length - 1; i >= 0; i--) if (DB[i] && DB[i].id === 'COM_fa38') DB.splice(i, 1); _gsArtenListeNeu(); }, OKRA = 'Hibiscus esculentus'; let n = 0, k = 0;
      // Öffnet das Fenster des Scans und tippt jeden Knopf an, der auf eine Seite führt
      const fenster = () => { gsScanHistoryOpen('h_0'); const d = document.getElementById('scan-detail-modal'), t = d.textContent.replace(/\s+/g, ' '), marke = d.querySelector('.gs-kk-marke'), b = [...d.querySelectorAll('button[onclick*="openDetail("]')], st = window.setTimeout; d.remove(); window.setTimeout = (fn, ms) => (ms === 200 ? fn() : st(fn, ms)); try { return { text: t, stufe: marke ? K.stufe(marke.textContent) : 0, hinter: b.map((x) => Object.assign(K.hinter(x), { knopf: x.textContent.trim() })) }; } finally { window.setTimeout = st; } };
      try {
        const okra = gsMatchScanToDb('Okra', 'Abelmoschus esculentus'); if (!okra || gsMatchScanToDb('Quarzblume', OKRA)) f.push('Aufbau: ' + OKRA + ' führt nicht nur über die Tabelle zur Okra');
        // Der deutsche Name gehört einer anderen Art: aus der Community, und zwei der Liste, deren Warnung kein Wort wie „giftig“ trägt
        for (const [name, warning] of [['Quarzblume', 'Nicht roh essen'], ['Quarzblume', 'Kein Verzehr!'], ['Quarzblume', 'Verursacht heftiges Erbrechen'], ['Shiitake', ''], ['Krauser Ampfer', '']]) {
          raus(); if (warning) { DB.push({ id: 'COM_fa38', name, lat: 'Zzzus glimmeii', cat: 'wildpflanze', tox: null, edible: false, toxic: false, _community: true, _unverified: true, warning }); _gsArtenListeNeu(); }
          const text = warning || _gsWarnText(gsMatchScanToDb(name, '')); if (!text || /giftig|tödlich|lebensgef/i.test(text)) f.push('Aufbau: ' + name + ' warnt mit „' + text + '“'); K.lege([K.scan('q', name, OKRA, 5)], [], []); const g = _gsKarteiLesen().karten[0], h = K.hinter(g), w = fenster(); n++;
          [[h.wo, h.text], ['Fenster', w.text]].concat(w.hinter.map((x) => ['hinter „' + x.knopf + '“', x.text])).forEach(([wo, x]) => { if (x.indexOf(text) < 0) f.push(name + ' / ' + OKRA + ', „' + text.slice(0, 30) + '“: fehlt, ' + wo); }); if (!g.sp || h.wo !== 'seite' || !w.hinter.length) f.push(name + ': ' + h.wo + ', ' + w.hinter.length + ' Knöpfe');
        }
        raus();
        // Die KI warnt lauter als der Eintrag, oder der deutsche Name gehört einer Giftpflanze: Jeder Knopf des Fensters nimmt die Warnung mit
        const alt = GS_LAT_UMBENANNT.split(';').map((z) => { const [a, b] = z.split('='), s = DB.find((x) => x && !x._eigen && !x._unverified && _gsLatWort(x.lat) === a), x = b.split(',')[0]; return s && _gsKarteiStufe(s) < 1 && !/^(?:cf|aff)/.test(x) ? a[0].toUpperCase() + (x.indexOf(' ') < 0 ? a.slice(1).split(' ')[0] + ' ' + x : x.slice(1)) : ''; }).filter((x, i) => x && i % 60 === 0);
        for (const lat of [OKRA].concat(alt)) for (const [name, ki, soll] of [['Quarzblume', { tox: 4, toxic: true }, 4], ['Quarzblume', { toxic: true }, 3], ['Quarzblume', { tox: 0, warning: 'Kein Verzehr! Tödlich giftig.' }, 0], ['Herbstzeitlose', {}, 5], ['Eibe', { tox: 2 }, 5]]) {
          K.lege([K.scan('q', name, lat, 5, ki)], [], []); const w = fenster(); if (w.stufe < soll) f.push(name + ' / ' + lat + ', KI ' + JSON.stringify(ki) + ': Fenster ' + w.stufe); if (lat === OKRA && !w.hinter.length) f.push(name + ' / ' + lat + ': kein Knopf');
          w.hinter.forEach((x) => { k++; if (x.stufe < soll || (ki.warning && x.text.indexOf(ki.warning) < 0)) f.push(name + ' / ' + lat + ', KI ' + JSON.stringify(ki) + ', hinter „' + x.knopf + '“: ' + x.stufe + ' ' + x.text.slice(0, 90)); });
        }
        if (k < 30) f.push('Aufbau: nur ' + k + ' Knöpfe');
      } finally { raus(); zurueck(); }
      return f.length ? { ok: false, warum: f.length + ': ' + f.slice(0, 4).join(' · ') } : { ok: true, info: n + ' deutsche Namen mit einer Warnung im Text: auf der Seite, im Fenster und dahinter · ' + k + ' Knöpfe angetippt, keine Seite leiser als das Fenster' };
    },
  },
];
