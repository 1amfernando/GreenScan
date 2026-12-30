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
