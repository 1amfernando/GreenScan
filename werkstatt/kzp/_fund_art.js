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
        ['Amanita phalloides', 'Amanita cf. phalloides', 'Grüner Knollenblätterpilz', 'gleich'], ['Amanita phalloides', 'cf. Amanita phalloides', 'Grüner Knollenblätterpilz', 'gleich'], ['Amanita phalloides', 'Amanita cf. rubescens', 'Grüner Knollenblätterpilz', ''], ['Atropa belladonna', 'Atropa bella-donna L.', 'Tollkirsche', 'gleich'], ['Vaccinium vitis-idaea', 'Vaccinium vitis idaea', 'Preiselbeere', 'gleich'],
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
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: '42 Paare · ' + n + ' Einträge finden sich selbst · von ' + paare + ' Paaren gleichen Namens gelten ' + ja.size + ' Namen als umbenannt, ' + endung.size + ' als anders geschrieben' };
    },
  },
  {
    name: 'FA2 · Kartei · Jeder Fund steht unter seinem Namen und seinem Latein: Gartenrose, Nelke und Lavandin führen nicht zu einer anderen Art — Rosmarin, Fetthenne und Rhabarber schon zu ihrem Eintrag',
    lauf: async () => {
      const K = __ka, zurueck = K.merken(), f = [];
      try {
        const funde = [['Rose', 'Rosa hybrida', 'Rosa hybrida', 'nicht in der Artenliste'], ['Edelrose', 'Rosa hybrida ', 'Rosa hybrida', ''], ['Nelke', 'Dianthus caryophyllus', 'Dianthus caryophyllus', 'nicht in der Artenliste'], ['Lavendel', 'Lavandula × intermedia', 'Lavandula × intermedia', 'nicht in der Artenliste'],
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
        K.lege([K.scan('d1', 'Edelrose', 'Rosa hybrida', 5), K.scan('d2', 'Nelke', 'Dianthus caryophyllus', 6), K.scan('d3', 'Rosmarin', 'Rosmarinus officinalis', 7)], [], []); K.auf(); await K.warte(200);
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
      // Die Warnung hängt am Namen, nicht am Binomen
      const e = art({ name: 'Blauer Eisenhut', latin: 'Aconitum carmichaelii' }), l = gsMatchScanToDb('Blauer Eisenhut', 'Aconitum carmichaelii'); if (!l || e._tox_liste !== Number(l.tox) || e.warning !== (l.warning || '') || e.lookalike_warning !== (l.lookalike || '')) f.push('Eisenhut anderer Art: Stufe ' + e._tox_liste + ', Warnung „' + String(e.warning).slice(0, 40) + '“'); if (e.latin !== 'Aconitum carmichaelii') f.push('Eisenhut heisst jetzt ' + e.latin);
      return f.length ? { ok: false, warum: f.join(' · ') } : { ok: true, info: 'Rose ohne Latein, Edelrose mit eigenem, Bärlauch mit dem der Liste · Eisenhut anderer Art trägt Stufe und Warnung' };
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
        if (typeof gsAutoEnrichNewSpecies === 'function') { K.lege([], [], []); await Promise.resolve(scan('Nelke', 'Dianthus caryophyllus', 88, 'u1')); await Promise.resolve(scan('Nelke', 'Dianthus zzzensis', 88, 'u2')); await Promise.resolve(scan('Nelke', 'Dianthus caryophyllus L.', 88, 'u3')); await K.warte(120); if (eigene() !== 'Nelke / Dianthus caryophyllus | Nelke / Dianthus zzzensis') f.push('unter 95 %: ' + (eigene() || 'nichts gelernt')); }
        // Die Suche findet sie neben dem Eintrag der Liste, die Karte sagt „neu gelernt“
        K.lege([K.scan('k1', 'Rose', 'Rosa hybrida', 5), K.scan('k2', 'Rose', 'Rosa zzzensis', 6)], [], [['Rosa hybrida', 1], ['Rosa zzzensis', 2]].map(([lat]) => ({ name: 'Rose', lat, uid, tox: null })));
        const zu = ['Rosa hybrida', 'Rosa zzzensis', 'Rosa fremdis'].map((l) => (_gsEigeneArtZu('Rose', l) || {}).lat || '–').join('|'); if (zu !== 'Rosa hybrida|Rosa zzzensis|–') f.push('zugeordnet: ' + zu);
        K.auf(); await K.warte(150); const karten = K.karten().map((k) => k.lat + (/neu gelernt/.test(k.text) ? '✓' : '')).join('|'); if (karten !== 'Rosa hybrida✓|Rosa zzzensis✓') f.push('Karten: ' + karten);
        // Entfernen: nur die eine
        window.gsConfirmModal = () => Promise.resolve(true); const weg = _gsEigeneArtZu('Rose', 'Rosa hybrida'); await gsEigeneArtEntfernen(weg.id); await K.warte(80); if (eigene() !== 'Rose / Rosa zzzensis') f.push('nach dem Entfernen: ' + (eigene() || 'beide weg'));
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
        const funde = [['Rose', 'Rosa hybrida', 0], ['Edelrose', 'Rosa hybrida', 0], ['Nelke', 'Dianthus caryophyllus', 0], ['Lavendel', 'Lavandula × intermedia', 0], ['Wulstling', 'Amanita sp.', 0], ['Rosmarin', 'Rosmarinus officinalis', 1], ['Rhabarber', 'Rheum rhabarbarum', 1], ['Bärlauch', 'Allium ursinum', 1], ['Bärlauch', 'Allium ursinum', 1]];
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
          offen++; if (!m || _gsToxWort(m) !== wort) falsch.push(s.name + ': „' + (m ? _gsToxWort(m) : 'keine Marke') + '“'); const z2 = _gsListeZumEssen({ name: s.name, latin: s.lat }); if (z2 && z2.zustand !== 'nicht_pruefbar') zusage.push(s.name + ' ' + z2.zustand); }); } finally { window.getScanHistory = alt; window._gsEigeneAblagen = abl; }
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
        const klein = (x) => String(x || '').toLowerCase().trim(), namen = [], offen = ['schleierling', 'riesenschirmling']; let n = 0;
        DB.forEach((s) => { if (!s || s._unverified || s._eigen || String(s.name).indexOf('/') < 0 || /\(/.test(s.name)) return; String(s.name).split('/').forEach((x) => { x = x.trim(); if (x.length > 4 && offen.indexOf(klein(x)) < 0) namen.push([x, s.lat]); }); });
        Object.keys(GS_SYNONYMS).forEach((k) => { const z = [].concat(GS_SYNONYMS[k]).filter((x) => x.indexOf(' ') > 0); if (z.length) namen.push([k, z[0]]); });
        const falsch = namen.filter(([x, lat]) => { const t = gsMatchScanToDb(x, ''); n++; return !t || t._unverified || !_gsFundIstArt(t, '', x); }).map((x) => x[0]); if (n < 40 || falsch.length) f.push(falsch.length + ' von ' + n + ' zweiten Namen zählen nicht: ' + falsch.slice(0, 5).join(', '));
        const offene = ['Schleierling', 'Riesenschirmling', 'Zwergpfeffer', 'Korbmarante'].filter((x) => { const t = gsMatchScanToDb(x, ''); return !t || _gsFundIstArt(t, '', x); }); if (offene.length) f.push('steht für eine einzelne Art: ' + offene.join(', '));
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
        // Unter einem anderen lateinischen Namen bleibt der Name der Person stehen, ausser er gehört in der Liste einer anderen Art. Findet nur die Tabelle den Eintrag, bleibt eine höhere Stufe der KI stehen
        const eine = (name, lat, mehr) => { K.lege([K.scan('t1', name, lat, 5, mehr)], [], []); const g = _gsKarteiLesen().karten[0] || {}; return [g.name, g.lat, _gsToxWort(_gsKarteiMarke(g) || {})].join(' / '); };
        [[eine('Knoblauchsrauke', 'Alliaria officinalis', { tox: 4, toxic: true }), 'Knoblauchsrauke / Alliaria petiolata / Stark giftig laut KI'], [eine('Knoblauchsrauke', 'Alliaria officinalis', { tox: 0, toxic: true }), 'Knoblauchsrauke / Alliaria petiolata / Giftig laut KI'], [eine('Fremdling', 'Rhus cotinus', { tox: 0, toxic: true }).replace(/^.*? \/ /, ''), 'Cotinus coggygria / Giftig laut KI'], [eine('Fichte', 'Abies pectinata', { tox: 4, toxic: true }).replace(/^.*? \/ /, ''), 'Abies alba / Stark giftig laut KI'],
         [eine('Edeltanne', 'Abies pectinata'), 'Edeltanne / Abies alba / '], [eine('Fichte', 'Abies pectinata').replace('Weisrtanne', 'Weisstanne'), 'Weisstanne / Abies alba / '], [eine('Fremdling', 'Actinidia deliciosa', { tox: 4, toxic: true }).replace(/^.*? \/ /, ''), 'Actinidia chinensis / ' + _gsToxWort(toxInfo(4)) + ' laut KI'], [eine('Fremdling', 'Hibiscus esculenta').replace(/^.*? \/ /, ''), 'Abelmoschus esculentus / '], [eine('Fremdling', 'Actinidia deliciosa').replace(/^.*? \/ /, ''), 'Actinidia chinensis / ']].forEach(([ist, soll]) => { if (ist !== soll) f.push('„' + ist + '“ statt „' + soll + '“'); });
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
];
