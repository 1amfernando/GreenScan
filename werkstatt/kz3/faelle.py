# faelle.py — setzt scripts/_fund_art.js zusammen: FA1–FA20 (angepasst) und FA21–FA29
import io
S='@@WERKSTATT@@/'
t=io.open(S+'kzp/_fund_art.js',encoding='utf-8').read()
def e(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:200]); t=t.replace(a,b)
# FA1: „aff.“, Rang und Hybridwort
e("['Amanita phalloides', 'Amanita cf. rubescens', 'Grüner Knollenblätterpilz', ''],","['Amanita phalloides', 'Amanita cf. rubescens', 'Grüner Knollenblätterpilz', ''], ['Amanita phalloides', 'Amanita aff. phalloides', 'Grüner Knollenblätterpilz', ''],")
# FA19: nennt die KI mehr als der Eintrag, bleibt der Fund bei seinem Latein
e("Unter einem anderen lateinischen Namen bleibt der Name der Person stehen, ausser er gehört in der Liste einer anderen Art. Findet nur die Tabelle den Eintrag, bleibt eine höhere Stufe der KI stehen","Unter einem anderen lateinischen Namen bleibt der Name der Person stehen, ausser er gehört in der Liste einer anderen Art. Nennt die KI mehr als der Eintrag, bleibt der Fund bei seinem Latein und seiner Warnung (FA21)")
e("""'Knoblauchsrauke / Alliaria petiolata / Stark giftig laut KI'""","""'Knoblauchsrauke / Alliaria officinalis / Stark giftig laut KI'""")
e("""'Knoblauchsrauke / Alliaria petiolata / Giftig laut KI'""","""'Knoblauchsrauke / Alliaria officinalis / Giftig laut KI'""")
e("""'Cotinus coggygria / Giftig laut KI'""","""'Rhus cotinus / Giftig laut KI'""")
e("""'Abies alba / Stark giftig laut KI'""","""'Abies pectinata / Stark giftig laut KI'""")
e("""'Actinidia chinensis / ' + _gsToxWort(toxInfo(4)) + ' laut KI'""","""'Actinidia deliciosa / ' + _gsToxWort(toxInfo(4)) + ' laut KI'""")
# Namen, die heute in der Artenliste fehlen, können morgen dazukommen (PR #488 bringt die Garten-Nelke): Was „nicht in der Liste“ heissen soll, ist erfunden
e("['Nelke', 'Dianthus caryophyllus', 'Dianthus caryophyllus', 'nicht in der Artenliste']","['Nelke', 'Dianthus zzzensis', 'Dianthus zzzensis', 'nicht in der Artenliste']")
e("K.scan('d2', 'Nelke', 'Dianthus caryophyllus', 6)","K.scan('d2', 'Nelke', 'Dianthus zzzensis', 6)")
e("scan('Nelke', 'Dianthus caryophyllus', 88, 'u1')","scan('Nelke', 'Dianthus yyyensis', 88, 'u1')")
e("scan('Nelke', 'Dianthus caryophyllus L.', 88, 'u3')","scan('Nelke', 'Dianthus yyyensis L.', 88, 'u3')")
e("'Nelke / Dianthus caryophyllus | Nelke / Dianthus zzzensis'","'Nelke / Dianthus yyyensis | Nelke / Dianthus zzzensis'")
e("['Nelke', 'Dianthus caryophyllus', 0]","['Nelke', 'Dianthus zzzensis', 0]")
# FA1: ohne Bindestrich, auseinander geschrieben und als alter Name — eine Unterart ohne „subsp.“ bleibt ihre Art
e("['Vaccinium vitis-idaea', 'Vaccinium vitis idaea', 'Preiselbeere', 'gleich'],","['Vaccinium vitis-idaea', 'Vaccinium vitis idaea', 'Preiselbeere', 'gleich'], ['Atropa belladonna', 'Atropa bella donna L.', 'Tollkirsche', 'gleich'], ['Symphyotrichum novi-belgii', 'Aster novi belgii', 'Aster', 'umbenannt'], ['Beta vulgaris', 'Beta vulgaris cicla', 'Mangold', 'gleich'],")
e("info: '42 Paare · '","info: '45 Paare · '")
# FA14: Trägt eine zweite Art derselben Gattung den zweiten Namen, bleibt er offen. Welche das sind, sagt die Liste, nicht der Fall
e("const klein = (x) => String(x || '').toLowerCase().trim(), namen = [], offen = ['schleierling', 'riesenschirmling']; let n = 0;","""const klein = (x) => String(x || '').toLowerCase().trim(), namen = [], offen = []; let n = 0;
        const art = (s, lat) => _gsNormLat(s.lat) === _gsNormLat(lat), liste = DB.filter((s) => s && !s._eigen && s.lat), zweite = (x, lat) => !liste.some((s) => art(s, lat) && klein(s.name) === klein(x)) && liste.some((s) => s.lat.split(' ')[0] === lat.split(' ')[0] && !art(s, lat) && klein(s.name).split(/[^a-zà-ÿ-]+|-/).indexOf(klein(x)) >= 0);""")
e("if (x.length > 4 && offen.indexOf(klein(x)) < 0) namen.push([x, s.lat]);","if (x.length > 4) (zweite(x, s.lat) ? offen : namen).push([x, s.lat]);")
e("const offene = ['Schleierling', 'Riesenschirmling', 'Zwergpfeffer', 'Korbmarante'].filter((x) => {","const offene = offen.map((x) => x[0]).filter((x) => /\\//.test((gsMatchScanToDb(x, '') || {}).name)).concat('Zwergpfeffer', 'Korbmarante').filter((x) => {")
e("if (offene.length) f.push('steht für eine einzelne Art: ' + offene.join(', '));","if (offene.length || offen.length < 2) f.push('steht für eine einzelne Art: ' + offene.join(', ') + ' (offen: ' + offen.map((x) => x[0]).join(', ') + ')');")
# FA12: „Eberesche (Pirus communis)“ heisst wie eine giftige Art und meint den Birnbaum: Die Karte warnt wie die Eberesche, sie entwarnt nicht
e("offen++; if (!m || _gsToxWort(m) !== wort) falsch.push(","offen++; if (!m || (k.nur && _gsKarteiStufe(k.nur) >= 1 ? !(m.rang >= 1) : _gsToxWort(m) !== wort)) falsch.push(")
# FA6: ein Name in der Klammer, und einer, den nur ungeprüfte Einträge tragen
e("if (b.latin !== 'Allium ursinum' || !b.description) f.push('„Bärlauch“: ' + b.latin + ', ohne Beschreibung');","if (b.latin !== 'Allium ursinum' || !b.description) f.push('„Bärlauch“: ' + b.latin + ', ohne Beschreibung');\n      // „Karotten (Rüebli)“, und „Winterling“, den die Liste nur ungeprüft führt: Heisst nur eine Art so, kommt ihr Latein mit. „Linde“, „Gurke“ und „Birke“ heissen mehrere. Ein Latein aus einem Lesefehler („Galanthus vernum“) macht aus einem Namen nicht zwei Arten: gesucht wird irgendein solcher Name\n      const klein = (x) => String(x || '').toLowerCase(), LL = DB.filter((s) => s && !s._eigen && s.name && s.lat), lese = LL.find((s) => s._unverified && !_gsNameUnbelegt(s) && /^[A-Z][a-z]+ [a-z]/.test(s.lat) && LL.some((x) => x.name === s.name && _gsNameUnbelegt(x)) && !LL.some((x) => x !== s && !_gsNameUnbelegt(x) && _gsNormLat(x.lat) !== _gsNormLat(s.lat) && klein(x.name).indexOf(klein(s.name)) >= 0)); if (!lese) f.push('Aufbau: kein Lesefehler');\n      const anders = [['Rüebli', 'Daucus carota subsp. sativus'], ['Winterling', 'Eranthis hiemalis'], ['Sonnenblume', 'Helianthus annuus'], lese ? [lese.name, lese.lat] : ['Rüebli', 'Daucus carota subsp. sativus'], ['Linde', ''], ['Gurke', ''], ['Birke', ''], ['Kaktus', '']].map(([n, l]) => [n, l, art({ name: n }).latin]).filter((x) => x[1] !== x[2]); if (anders.length) f.push(anders.map((x) => '„' + x[0] + '“ bringt „' + x[2] + '“ statt „' + x[1] + '“').join(', '));")
e("info: 'Rose ohne Latein, Edelrose mit eigenem, Bärlauch mit dem der Liste · ","info: 'Rose ohne Latein, Edelrose mit eigenem, Bärlauch mit dem der Liste, vier Namen einer einzigen Art mit ihrem, vier Gruppen ohne · ")
e("const weg = _gsEigeneArtZu('Rose', 'Rosa hybrida'); await gsEigeneArtEntfernen(weg.id);","const weg = _gsEigeneArtZu('Rose', 'Rosa hybrida'); if (!weg) f.push('zum Entfernen steht die Gartenrose nicht in der Liste'); else await gsEigeneArtEntfernen(weg.id);")
i=t.rindex("];"); t=t[:i].rstrip()+"\n"+io.open(S+'kz3/neu_faelle.js',encoding='utf-8').read()
io.open(S+'kz3/_fund_art.js','w',encoding='utf-8').write(t); print('ok',t.count("name: 'FA"))
