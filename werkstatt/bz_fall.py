# bz_fall.py <repo> — scan_check: SU8 und SU16 lesen die neue Ordnung, SU18 misst „Bekanntes zuerst“
import io, sys
P = sys.argv[1].rstrip('/') + '/scripts/scan_check.js'; t = io.open(P, encoding='utf-8').read()
def ers(a, b, n=1):
    global t
    assert t.count(a) == n, (t.count(a), a[:120]); t = t.replace(a, b)

# SU8 · die Klassen fallen nie wieder an — jetzt je für sich bei geprüften, ungeprüften und Gattungsnamen; giftige dürfen weiter vorn stehen
ers("""    name: 'SU8 · Rangfolge der Artensuche: Name genau, dann das Wort ganz im Namen, Namensanfang, im Namen, im Binomen, in der Familie, im Text — die Klassen fallen nie wieder an',""",
"""    // Suche 14: Geprüfte Einträge stehen vor ungeprüften, und ein giftiger darf weiter vorn stehen, als sein Name passt. Die Ordnung der Klassen gilt deshalb je für sich:
    // bei den geprüften, bei den ungeprüften und bei den Gattungsnamen der alten Flora (drei und mehr gleichnamige); die giftigen zählt SU18.
    name: 'SU8 · Rangfolge der Artensuche: Name genau, dann das Wort ganz im Namen, Namensanfang, ein Wort im Namen fängt so an, mitten im Namen, im Binomen, in der Familie, im Text — die Klassen fallen nie wieder an',""")
ers("""      const NAMEN = ['Name genau', 'Wort ganz im Namen', 'Namensanfang', 'im Namen', 'im Binomen', 'in der Familie', 'im Text', 'sonst'];""",
"""      const NAMEN = ['Name genau', 'Wort ganz im Namen', 'Namensanfang', 'Wortanfang im Namen', 'im Namen', 'im Binomen', 'in der Familie', 'im Text', 'sonst'], gleich = {};
      DB.forEach((s) => { if (s._unverified) { const k = _gsSearchNorm(s.name); gleich[k] = (gleich[k] || 0) + 1; } });""")
ers("""            const e = idx.get(sp); if (!e) return 7;
""", """            const e = idx.get(sp); if (!e) return 8;
""")
ers("""            if (e.name.indexOf(q) === 0 || e.segs.some((x) => x.indexOf(q) === 0)) return 2;
            if (e.name.indexOf(q) >= 0) return 3;
            if (e.lat.indexOf(q) >= 0) return 4;
            if (e.fam.indexOf(q) >= 0) return 5;
            if (e.blob.indexOf(q) >= 0) return 6;
            return 7;
          };
          let vor = -1;
          for (let i = 0; i < liste.length; i++) {
            const k = klasse(liste[i]); gesehen.add(k);
            if (k < vor) { f.push('„' + wort + '": Platz ' + (i + 1) + ' „' + liste[i].name + '" (' + NAMEN[k] + ') steht hinter einem Treffer „' + NAMEN[vor] + '"'); break; }
            vor = k;
          }
""", """            if (e.name.indexOf(q) === 0) return 2;
            if ((' ' + e.name.replace(/[^a-z0-9]+/g, ' ')).indexOf(' ' + q) >= 0) return 3;
            if (e.name.indexOf(q) >= 0) return 4;
            if (e.lat.indexOf(q) >= 0) return 5;
            if (e.fam.indexOf(q) >= 0) return 6;
            if (e.blob.indexOf(q) >= 0) return 7;
            return 8;
          };
          const vor = { g: -1, u: -1, v: -1 };
          for (let i = 0; i < liste.length; i++) {
            const s = liste[i], k = klasse(s), art = !s._unverified ? 'g' : gleich[_gsSearchNorm(s.name)] > 2 ? 'v' : 'u'; gesehen.add(k); if (gsIstGiftig(s)) continue;
            if (k < vor[art]) { f.push('„' + wort + '": Platz ' + (i + 1) + ' „' + s.name + '" (' + NAMEN[k] + ') steht hinter einem Treffer „' + NAMEN[vor[art]] + '"'); break; }
            vor[art] = k;
          }
""")

# SU16 · wer noch tippt
ers("""    // der Artenliste Buchstabe für Buchstabe. Vorher stand der eigene Eintrag bei 67,9 % der Schritte unter den ersten acht Vorschlägen, jetzt bei 67,8 %.
    name: 'SU16 · Suche, wer noch tippt: der eigene Eintrag steht so oft unter den ersten acht Vorschlägen wie vorher, der ganz getippte Name führt zu sich selbst, und keine Suche verliert einen Treffer im Namen',""",
"""    // der Artenliste Buchstabe für Buchstabe. Seit Suche 14 zählen die geprüften Einträge: 69,7 % der Schritte unter den ersten acht Vorschlägen, davor 66,4 %. Von 17 Einträgen
    // „Veilchen“ der alten Flora können ohnehin nicht alle unter acht Plätzen stehen; ganz getippt führt ein solcher Name zu einer geprüften Art mit diesem Wort.
    name: 'SU16 · Suche, wer noch tippt: der eigene geprüfte Eintrag steht öfter unter den ersten acht Vorschlägen als vorher, der ganz getippte Name führt zu sich selbst, und keine Suche verliert einen Treffer im Namen',""")
ers("""DB.forEach((s, i) => { if (i % 5) return; const w = String(s.name || '').split('/')[0]""", """DB.forEach((s, i) => { if (i % 5 || s._unverified) return; const w = String(s.name || '').split('/')[0]""")
ers("""if (n < 4000) f.push('nur ' + n + ' Schritte — der Fall misst wenig'); if (anteil < 63.2) f.push(""", """if (n < 3000) f.push('nur ' + n + ' Schritte — der Fall misst wenig'); if (anteil < 68.5) f.push(""")
ers("""const l = _gsSucheRang(s.name, null, {}) || []; if (!l[0] || _gsSearchNorm(l[0].name) !== _gsSearchNorm(s.name)) f.push('„' + s.name + '“ ganz getippt → ' + (l[0] ? l[0].name : 'nichts')); });""",
"""const l = _gsSucheRang(s.name, null, {}) || [], a = l[0], q = _gsSearchNorm(s.name); if (a && _gsSearchNorm(a.name) === q) return; if (a && s._unverified && !a._unverified && (' ' + _gsSearchNorm(a.name).replace(/[^a-z0-9]+/g, ' ')).indexOf(' ' + q.replace(/[^a-z0-9]+/g, ' ').trim()) >= 0) return; f.push('„' + s.name + '“ ganz getippt → ' + (a ? a.name : 'nichts')); });""")

# SU18 · neu, hinter SU16
i = t.index("    name: 'SU16 · "); j = t.index("\n  },\n", i) + len("\n  },\n")
t = t[:j] + r"""  {
    // Suche 14. „enz“ zeigte fünfmal „Enzian“ ohne Prüfung und keinen Enzian, über den die App etwas weiss: kurze Gattungsnamen aus einer alten Flora schoben sich vor. Die Wörter
    // standen fest, bevor die Regel gewählt war. Und die Grenze: Bekannt sein hebt keine essbare Art über eine giftige, die besser zum Getippten passt.
    name: 'SU18 · Suche, Bekanntes zuerst: wer „enz“, „kami“ oder „veil“ tippt, sieht zuerst Arten, über die die App etwas weiss — und nie rückt eine essbare Art vor eine giftige, die besser passt',
    lauf: async () => {
      if (typeof _gsArtnamenLaden === 'function') { try { await _gsArtnamenLaden(); } catch (_) {} }   // die Suche holt das Verzeichnis sonst erst nach dem ersten Wort
      const f = [], W = { 'Löwenzahn': 'Taraxacum', 'Brennnessel': 'Urtica dioica', 'Gänseblümchen': 'Bellis perennis', 'Kamille': 'Matricaria chamomilla|Matricaria recutita', 'Schafgarbe': 'Achillea millefolium', 'Johanniskraut': 'Hypericum perforatum', 'Holunder': 'Sambucus nigra', 'Buche': 'Fagus sylvatica', 'Ahorn': 'Acer', 'Eiche': 'Quercus', 'Birke': 'Betula', 'Linde': 'Tilia', 'Kirsche': 'Prunus avium|Prunus cerasus', 'Efeu': 'Hedera helix', 'Eibe': 'Taxus baccata', 'Enzian': 'Gentiana', 'Alpenrose': 'Rhododendron', 'Minze': 'Mentha', 'Salbei': 'Salvia officinalis', 'Thymian': 'Thymus', 'Tomate': 'Solanum lycopersicum|Lycopersicon', 'Kürbis': 'Cucurbita', 'Erdbeere': 'Fragaria', 'Himbeere': 'Rubus idaeus', 'Heidelbeere': 'Vaccinium myrtillus', 'Rose': 'Rosa', 'Lavendel': 'Lavandula', 'Veilchen': 'Viola', 'Krokus': 'Crocus', 'Tulpe': 'Tulipa', 'Mohn': 'Papaver', 'Steinpilz': 'Boletus edulis', 'Pfifferling': 'Cantharellus cibarius', 'Fliegenpilz': 'Amanita muscaria', 'Morchel': 'Morchella', 'Farn': 'Dryopteris|Athyrium|Pteridium', 'Distel': 'Carduus|Cirsium', 'Nelke': 'Dianthus', 'Ampfer': 'Rumex', 'Storchschnabel': 'Geranium' };
      let drei = 0, n = 0; const lat = (s) => String(s.lat || ''), un = (s) => s._unverified && !s._eigen;
      Object.keys(W).forEach((w) => { const rx = new RegExp('^(?:' + W[w] + ')'); [3, 4, 5].forEach((L) => { if (w.length <= L) return; n++; if (_gsSucheRang(w.slice(0, L), null, {}).slice(0, 3).some((s) => rx.test(lat(s)) && !un(s))) drei++; }); });
      if (100 * drei / n < 92) f.push('nur bei ' + drei + ' von ' + n + ' Anfängen steht die gemeinte, geprüfte Art unter den ersten drei');
      // Gattungsnamen der alten Flora: führt die App eine geprüfte Art mit diesem Wort, steht sie zuerst
      const idx = window._gsSearchIdx, wort = (e, q) => (' ' + e.name.replace(/[^a-z0-9]+/g, ' ') + ' ').indexOf(' ' + q + ' ') >= 0, viele = {}; idx.forEach((e) => { if (un(e.sp)) viele[e.name] = (viele[e.name] || 0) + 1; }); let gatt = 0;
      Object.keys(viele).filter((q) => viele[q] > 2 && !/[^a-z]/.test(q) && idx.some((e) => !un(e.sp) && wort(e, q))).forEach((q) => { gatt++; const s = _gsSucheRang(q, null, {})[0]; if (un(s)) f.push('„' + q + '“ → „' + s.name + '“ ohne Prüfung zuerst, obwohl es geprüfte gibt'); });
      if (gatt < 30) f.push('nur ' + gatt + ' Gattungsnamen — der Fall misst wenig');
      // ein ungeprüfter Name, den es nur einmal gibt, steht ganz getippt vor allem, was nur so anfängt; und die Einzahl vor ihren Zusätzen („Ringelblume (Wild)“)
      [['Rettich', /^Rettich$/], ['Knäuel', /^Knäuel$/], ['Ringelblumen', /^Ringelblume$/]].forEach(([q, rx]) => { const s = _gsSucheRang(q, null, {})[0]; if (!s || !rx.test(s.name)) f.push('„' + q + '“ ganz getippt → ' + (s ? s.name : 'nichts')); });
      // ein Wortanfang zählt mehr als dieselben Buchstaben mitten im Wort
      { const l = _gsSucheRang('storch', null, {}), a = l.findIndex((s) => /^Wald-Storchschnabel/.test(s.name)), b = _gsSucheRang('täubl', null, {}).slice(0, 8).filter((s) => /täubling/i.test(s.name)).length; if (a < 0 || a > 12) f.push('„storch“: der Wald-Storchschnabel steht auf Platz ' + (a + 1)); if (b < 7) f.push('„täubl“: nur ' + b + ' Täublinge unter den ersten acht'); }
      // die Grenze, an der echten Funktion belauscht: `liste` ist die Ordnung nach der Nähe zum Getippten
      const echt = window._gsSucheGiftVorn; let ref = null, paare = 0, ohne = 0; const q3 = new Set();
      ['Maiglöckchen', 'Bärlauch', 'Herbstzeitlose', 'Knollenblätterpilz', 'Champignon', 'Eisenhut', 'Tollkirsche', 'Fingerhut', 'Aronstab', 'Einbeere', 'Schierling', 'Kerbel', 'Petersilie', 'Goldregen', 'Oleander'].concat(Object.keys(W)).forEach((w) => { for (let L = 2; L <= w.length; L++) q3.add(w.slice(0, L)); });
      try {
        if (echt) window._gsSucheGiftVorn = function (liste, neu) { ref = liste.map((x) => x.sp); return echt(liste, neu); };
        q3.forEach((q) => { ref = null; const l = _gsSucheRang(q, null, {}); if (!ref) { if (l.length) ohne++; return; }
          const platz = new Map(ref.map((s, k) => [s, k])); let weit = -1, wer = null; for (const s of l) { const r = platz.get(s); if (r === undefined) continue; if (gsIstGiftig(s)) { if (r < weit) { f.push('„' + q + '“: „' + wer.name + '“ (essbar) steht vor „' + s.name + '“, die besser passt'); break; } paare++; } else if (gsIstEssbar(s) && r > weit) { weit = r; wer = s; } } });
      } finally { if (echt) window._gsSucheGiftVorn = echt; }
      if (ohne) f.push('die Grenze für giftige Arten wird bei ' + ohne + ' Eingaben nicht gefragt');
      if (paare < 500) f.push('nur ' + paare + ' giftige Treffer geprüft');
      // was die Paare der Verwechslung angeht, fest: der Name der giftigen steht vor der essbaren, sobald drei Buchstaben dastehen
      [['Maiglöckchen', /^Maiglöckchen/, /Bärlauch/], ['Herbstzeitlose', /^Herbst-?[Zz]eitlose/, /Bärlauch/], ['Knollenblätterpilz', /Knollenblätterpilz/, /Champignon/], ['Eisenhut', /Eisenhut/, /Petersilie|Engelwurz/], ['Tollkirsche', /Tollkirsche/, /Heidelbeere|^Kirsch/], ['Fingerhut', /Fingerhut/, /Beinwell|Borretsch/]].forEach(([w, g, e]) => { for (let L = 3; L <= w.length; L++) { const l = _gsSucheRang(w.slice(0, L), null, {}), a = l.findIndex((s) => g.test(s.name)), b = l.findIndex((s) => e.test(s.name) && gsIstEssbar(s) && !gsIstGiftig(s)); if (a < 0) f.push('„' + w.slice(0, L) + '“ findet ' + w + ' nicht'); else if (b >= 0 && b < a) f.push('„' + w.slice(0, L) + '“: „' + l[b].name + '“ steht vor ' + w); } });
      // was nur im Text steht, bleibt hinter jedem Namen (namensTreffer zählt von vorn), und was die Person selbst bestimmt hat, bekommt keinen Abzug
      ['rose', 'ampfer', 'lauch', 'klee', 'amaryl', 'alli', 'ranu'].forEach((q) => { const i = {}, l = _gsSucheRang(q, null, i), nam = new Map(window._gsSearchIdx.map((e) => [e.sp, e])); const k = l.slice(0, i.namensTreffer).findIndex((s) => { const e = nam.get(s); return e.name.indexOf(q) < 0 && e.lat.indexOf(q) < 0 && e.fam.indexOf(q) < 0 && !(i.fremd || {})[s.id] && !Object.keys(window.GS_SYNONYMS || {}).some((y) => y.indexOf(q) === 0); }); if (k >= 0) f.push('„' + q + '“: „' + l[k].name + '“ steht unter den Namen, nennt das Wort aber nur im Text'); });
      const probe = [{ id: 'zz_alt', name: 'Zzprobekraut', lat: 'Zzus alius', cat: 'wildpflanze', tox: null, _unverified: true }, { id: 'zz_eigen', name: 'Zzprobekraut eigen', lat: 'Zzus meus', cat: 'wildpflanze', tox: null, _unverified: true, _eigen: true }];
      try { probe.forEach((s) => DB.push(s)); window._gsSearchIdx = null; const l = _gsSucheRang('zzprobe', null, {}); if (!l[0] || l[0].id !== 'zz_eigen') f.push('die selbst bestimmte Art steht hinter einer ungeprüften aus der alten Flora'); }
      finally { probe.forEach((s) => { const k = DB.indexOf(s); if (k >= 0) DB.splice(k, 1); }); window._gsSearchIdx = null; }
      return f.length ? { ok: false, warum: f.length + ' Klagen · ' + f.slice(0, 7).join(' · ') } : { ok: true, info: drei + ' von ' + n + ' Anfängen: die gemeinte Art unter den ersten drei · ' + gatt + ' Gattungsnamen führen zu einer geprüften Art · ' + paare + ' giftige Treffer über ' + q3.size + ' Eingaben, keiner von einer essbaren Art überholt' };
    },
  },
""" + t[j:]
io.open(P, 'w', encoding='utf-8').write(t); print('ok')
