# q1_patch.py <worktree> [ohne=…] — Quiz-Paket 1 (v33.NEUP): „essbar?“ und „giftig?“ kommen im Schnell-Quiz und in der Ersatzfrage des Tagesquiz aus EINER Rechnung
import io, sys
W = sys.argv[1].rstrip('/') + '/'; P = W + 'index.html'; ohne = set(x for x in (sys.argv[2].split('=')[1] if len(sys.argv) > 2 else '').split(',') if x)
S = '@@WERKSTATT@@/'; t = io.open(P, encoding='utf-8').read(); regeln = io.open(S + 'q1p/regeln1.js', encoding='utf-8').read(); benutzt = set()
def eins(a, b, n=1):
    global t; assert t.count(a) == n, (t.count(a), a[:120]); t = t.replace(a, b)
def reg(name, a, b):   # Rückbau in der Rechnung selbst (Gegenprobe)
    global regeln; benutzt.add(name)
    if name in ohne: assert regeln.count(a) == 1, (name, regeln.count(a), a[:120]); regeln = regeln.replace(a, b)
def aus(name): benutzt.add(name); return name in ohne
reg('ungeprueft', "  if (!_gsQuizArt(sp) || !sp.name) return null;\n", "  if (!sp || !sp.name) return null;\n")
reg('art', "var art = _gsArtAnzeige(sp) || sp, ", "var art = sp, ")
reg('alle', "alle = [art].concat(_gsArtGruppe(sp, sp.lat).filter(function (e) { return e !== sp; })), ", "alle = [art], ")
reg('klar', "return String(s || '').replace(/(?:nicht|kein\\S*|kaum|un)\\s*-?\\s*(?:für\\s+)?(?:essbar|g?eniessbar|giftig|speise\\S*|bekannte\\s+(?:kulinarische\\s+)?(?:verwendung|nutzung))/gi, ' ').trim();", "return String(s || '').trim();")
reg('toxic', "!!e.toxic || ", "")
reg('stumm', "!String(art.warning || '').trim() || ", "")
reg('warnung', "!!e.toxic || _gsWarnungEcht(klar(e.warning)); }) || ", "!!e.toxic; }) || ")
reg('wort', "GS_QUIZ_VORBEHALT.test(text) || ", "")
reg('teile', " || GS_LINA_TEILE.some(function (T) { return T.wer.test(name); })", "")
reg('teillat', "GS_QUIZ_TEIL_LAT.test(sp.lat || '') || ", "")
reg('pilz0', "return vorbehalt || pilz || ", "return vorbehalt || ")
reg('zweinamen', " || GS_QUIZ_ZWEI_NAMEN.test(sp.name) ? null : { a: 'Nicht giftig ✅'", " ? null : { a: 'Nicht giftig ✅'")
reg('zweimal', "  if (/^(?:lepista nebularis|coprinellus atramentarius)\\b/i.test(sp.lat || '')) return null;\n", "")
reg('stark', "stufe === 5 ? 'Tödlich giftig ☠️' : 'Stark giftig ☠️'", "['', '', '', 'Giftig ⚠️', 'Stark giftig ☠️', 'Tödlich giftig ☠️'][stufe]")
reg('toedlich', "stufe === 5 ? 'Tödlich giftig ☠️' : 'Stark giftig ☠️', f: ['Nicht giftig ✅', 'Leicht giftig ⚠️', tiere ? 'Mässig giftig ⚠️' : 'Nur für Tiere giftig 🐄']", "'Stark giftig ☠️', f: ['Nicht giftig ✅', 'Leicht giftig ⚠️', 'Tödlich giftig ☠️']")
if 'toedlich' not in ohne: reg('tierwort', "tiere ? 'Mässig giftig ⚠️' : 'Nur für Tiere giftig 🐄'", "'Nur für Tiere giftig 🐄'")
if 'weidevieh' not in ohne: reg('leber', " && !/leber/i.test(text)) return null;", ") return null;")
reg('weidevieh', "    if (/weidevieh|weidetier/i.test(text) && !/leber/i.test(text)) return null;", "    if (0) return null;") if 'leber' not in ohne else None
reg('wider', "    if (stufe >= 3) return null;", "    if (stufe >= 9) return null;")
reg('garen', "{ a: 'Nur gut durchgegart, nach Pilzkontrolle ⚠️', f: ['Auch roh essbar ✅', 'Nur als Tee 🍵', 'Nicht essbar ❌'] }", "{ a: 'Essbar ✅', f: ['Nur gut durchgegart, nach Pilzkontrolle ⚠️', 'Nur als Tee 🍵', 'Nicht essbar ❌'] }")
reg('alkohol', "_gsPilzOhneAlkohol({ plant: sp.name, plantLat: sp.lat }) || ", "")
reg('widerpilz', "(!e.edible && !e._unverified) || ", "")
reg('widerwort', " || /nicht essbar/i.test(e.uses || ''); }))) return null;", "; }))) return null;")
reg('trueffel', "!/trüffel/i.test(sp.name) && ", "")
reg('rohpilz', " && !/^(?:agaricus bisporus|amanita caesarea|fistulina|pseudohydnum)\\b/i.test(sp.lat || '')", "")
reg('stufe1', "return stufe || vorbehalt || sp.cat", "return vorbehalt || sp.cat")
reg('alge', "sp.cat === 'alge' || ", "")
reg('hartriegel', "GS_QUIZ_ZWEI_NAMEN.test(sp.name) || ", "")
reg('produkt', "GS_SAISON_PRODUKT.test(sp.name) || ", "")
reg('speise', "!GS_QUIZ_SPEISE.test(klar(art.uses)) || ", "")
reg('doppel', " || _gsQuizDoppel(sp) ? null", " ? null")
reg('nennt', "return _gsGiftNennt(sp, true) || ", "return ")
reg('gruppe', "_gsArtGruppe(sp, sp.lat).some(function (e) {\n    if (e._eigen", "[sp].some(function (e) {\n    if (e._eigen")
reg('gefahr', "return GS_SAMMEL_GEFAHR.test(e.lookalike) || ", "return ")
reg('namen', "return !!x && !_gsIstPilz(x) && (", "return false && (")
reg('vorlage', "e._lookalike_tpl || ", "")
reg('geraet', "_gsGiftNennt(sp, true)", "_gsGiftNennt(sp)")
reg('kost', " && !GS_QUIZ_KOST.test(text) && f ? {", " && f ? {")
reg('tee', "tee ? '' : ", "")
reg('heil', " || alle.some(function (e) { var h = String(e.medicinalUse || '').trim(); return !!h && !/^(?:kein|nicht|–|-)/i.test(h); })", "")
reg('futter', "tiere ? '' : ", "")
reg('maessig', "stufe === 2 ? 'Mässig giftig ⚠️' : 'Leicht giftig ⚠️'", "'Leicht giftig ⚠️'")
reg('auch', "falsch(['Essbar ✅', pilz && stufe", "falsch(['Essbar ✅', 'Nicht essbar ❌', pilz && stufe")
if 'garfalsch' not in ohne:
    reg('gartext', "!/koch|gegart|durchgar/i.test(text) && ", "")
    reg('garwer', " && !alle.some(function (e) { return e.edible; }) ? 'Nur gut durchgegart", " ? 'Nur gut durchgegart")
if 'gartext' not in ohne and 'garwer' not in ohne: reg('garfalsch', "pilz && stufe && !/koch|gegart|durchgar/i.test(text) && !alle.some(function (e) { return e.edible; }) ? 'Nur gut durchgegart, nach Pilzkontrolle ⚠️' : ''", "''")
if 'klar' not in ohne: reg('eniessbar', "|g?eniessbar|giftig|", "|geniessbar|giftig|")
reg('leise', "  if (stufe) return f &&", "  if (stufe >= 2) return f &&")
reg('hagebutte', "return (pilz || sp.cat === 'moos') &&", "return true &&")
# 1 · die Rechnung
eins("function dqBuildQuestion(sp, typeIdx, others) {\n", regeln + "function dqBuildQuestion(sp, typeIdx, others) {\n")
# 1b · „Welche Giftpflanze nennt diese Art als Doppelgänger?“ (_gsGiftNennt, v33.167) kann jetzt auch ohne die eigenen Arten dieses Geräts antworten. Der Saison-Tipp fragt weiter mit ihnen
eins("function _gsGiftNennt(sp) {\n", "function _gsGiftNennt(sp, liste) {   // liste (v33.NEUP): ohne die eigenen Arten dieses Geräts, die Frage des Tages ist überall dieselbe\n")
eins("m = _gsGiftNenntMerker = { stand: stand, da: Object.create(null) };", "m = _gsGiftNenntMerker = { stand: stand, da: Object.create(null), eigen: Object.create(null) };")
eins("      if (!(stand.binom[_gsBinom(e.lat || '')] || [e]).some(function (x) { return (Number(x.tox) || 0) >= 3; })) return;\n",
     "      var stark = (stand.binom[_gsBinom(e.lat || '')] || [e]).filter(function (x) { return (Number(x.tox) || 0) >= 3; }), da = !e._eigen && stark.some(function (x) { return !x._eigen; }) ? m.da : m.eigen;\n      if (!stark.length) return;\n")
eins("_gsRezWoerterF(x).forEach(function (w, i, l) { m.da[stamm(w)] = true; if (i) m.da[l[i - 1] + ' ' + w] = true; });", "_gsRezWoerterF(x).forEach(function (w, i, l) { da[stamm(w)] = true; if (i) da[l[i - 1] + ' ' + w] = true; });")
eins("  var b = _gsBinom((sp && sp.lat) || '');\n  return !!m.da[_gsRezFalten(b)] || (stand.binom[b] || [sp]).some(function (e) {\n",
     "  var b = _gsBinom((sp && sp.lat) || ''), nennt = function (w) { return !!m.da[w] || (!liste && !!m.eigen[w]); };\n  return nennt(_gsRezFalten(b)) || (stand.binom[b] || [sp]).some(function (e) {\n    if (liste && e && e._eigen) return false;\n")
eins("return !!w.length && !!m.da[stamm(w[w.length - 1])]; });", "return !!w.length && nennt(stamm(w[w.length - 1])); });")
# 2 · dqBuildQuestion: Typ 2 und 5 daraus
if not aus('ersatz'):
    eins("  if (typeof _gsArtAnzeige === 'function') sp = _gsArtAnzeige(sp);\n  var types = [\n", """  // v33.NEUP: „giftig?“ (2) und „essbar?“ (5) kommen aus _gsQuizFrage. Ohne eindeutige Antwort fragt das Quiz nach dem lateinischen Namen.
  var fr = typeIdx === 2 || typeIdx === 5 ? _gsQuizFrage(sp, typeIdx) : null;
  if (!fr && (typeIdx === 2 || typeIdx === 5)) typeIdx = 3;
  if (typeof _gsArtAnzeige === 'function') sp = _gsArtAnzeige(sp);
  var types = [
""")
    eins("""      var tox = sp.tox || 0;
      var ans = tox === 0 ? 'Nicht giftig ✅' : tox <= 2 ? 'Leicht giftig ⚠️' : 'Stark giftig ☠️';
      return {
        icon: tox >= 3 ? '☠️' : tox >= 1 ? '⚠️' : '✅',
""", """      return {
        icon: """ + ("(sp.tox || 0) >= 3 ? '☠️' : (sp.tox || 0) >= 1 ? '⚠️' : '✅'," if aus('symbol') else "'❓',   // v33.NEUP: Totenkopf, Teller oder Haken über der Frage verrieten die Antwort") + "\n")
    eins("""        q: 'Wie giftig ist ' + sp.name + '?',
        hint: '',
        a: ans,
        wrong: ['Nicht giftig ✅','Leicht giftig ⚠️','Stark giftig ☠️'].filter(function(x){ return x !== ans; })
""", """        q: 'Wie giftig ist ' + sp.name + '?',
        hint: '',
        a: fr.a,
        wrong: fr.f
""")
    eins("""      var ans = sp.edible ? 'Essbar ✅' : (sp.tox > 0 ? 'Giftig ☠️' : 'Nicht essbar ❌');
      return {
        icon: sp.edible ? '🍽️' : '🚫',
""", """      return {
        icon: """ + ("sp.edible ? '🍽️' : '🚫'," if aus('symbol5') else "'❓',") + "\n")
    eins("""        a: ans,
        wrong: ['Essbar ✅','Giftig ☠️','Nicht essbar ❌'].filter(function(x){ return x !== ans; })
""", """        a: fr.a,
        wrong: fr.f
""")
# 3 · das Schnell-Quiz der Startseite
if not aus('schnell'):
    eins("""  if (typeof _gsArtAnzeige === 'function') correct = _gsArtAnzeige(correct);   // v32.93: das Quiz wertet — die ART entscheidet

  // 6 question types – pick by seed
""", """  const essbar = _gsQuizFrage(correct, 5), giftig = _gsQuizFrage(correct, 2);   // v33.NEUP: dieselbe Rechnung wie die Ersatzfrage des Tagesquiz
  if (typeof _gsArtAnzeige === 'function') correct = _gsArtAnzeige(correct);   // v32.93: das Quiz wertet — die ART entscheidet

  // 6 question types – pick by seed
""")
    eins("""    { q: 'Ist ' + correct.name + ' essbar?',
      answer: correct.edible ? '✅ Ja, essbar' : '❌ Nicht essbar',
      wrong: () => correct.edible
        ? ['❌ Nicht essbar', '⚠️ Nur gekocht', '☠️ Giftig']
        : ['✅ Ja, essbar', '⚠️ Nur gekocht', '🍵 Als Tee']
    },
    { q: 'Wie giftig ist ' + correct.name + '?',
      answer: 'Stufe ' + (correct.tox||0) + ' – ' + toxInfo(correct.tox||0).label,
      wrong: () => [0,1,2,3,4,5].filter(n=>n!==(correct.tox||0)).slice(0,3).map(n=>'Stufe '+n+' – '+toxInfo(n).label)
    },
""", """    essbar && { q: 'Ist ' + correct.name + ' essbar?', answer: essbar.a, wrong: () => essbar.f },
    giftig && { q: 'Wie giftig ist ' + correct.name + '?', answer: giftig.a, wrong: () => giftig.f },
""")
    eins("  const qData = qTypes[qIdx];\n  const others = shuffleArray(DB.filter(s => _gsQuizArt(s)", "  const qData = qTypes[qIdx] || qTypes[0];   // keine eindeutige Antwort: dann die Familie\n  const others = shuffleArray(DB.filter(s => _gsQuizArt(s)")
# 3b · Ab dem 1. Januar 2028 wird die Tageszahl an vielen Tagen grösser als 2^31. „>>“ machte daraus eine negative Fragenummer, die Ersatzfrage brach ab
if not aus('uint'): eins("  var typeIdx = (seed >> 3) % 7; // Fragetyp rotiert separat\n", "  var typeIdx = (seed >>> 3) % 7; // Fragetyp rotiert separat. „>>>“ (v33.NEUP): Ab 2028 ist die Zahl an vielen Tagen grösser als 2^31, mit „>>“ wurde sie negativ und die Frage brach ab\n")
# 4 · Battle und „Üben“ fragen weiter nicht nach Gift und Essbarkeit (Paket 2). Bisher fielen sie weg, weil es nur zwei falsche Antworten gab
if not aus('battle'): eins("      if (o && o.id !== sp.id) others.push(o);\n    }\n    var qd;\n    try { qd = dqBuildQuestion(sp, typeIdx, others); }", "      if (o && o.id !== sp.id) others.push(o);\n    }\n    if (typeIdx === 2 || typeIdx === 5) continue;   // wie bisher: Battle fragt nicht nach Gift und Essbarkeit\n    var qd;\n    try { qd = dqBuildQuestion(sp, typeIdx, others); }")
if not aus('ueben'): eins("  if (falsch.length < 3) {   // eine Frage ohne drei echte Ablenker ist keine Frage\n", "  if (falsch.length < 3 || n.typ === 2 || n.typ === 5) {   // eine Frage ohne drei echte Ablenker ist keine Frage; nach Gift und Essbarkeit fragt „Üben“ wie bisher nicht\n")
# 4b · Was niemand gesehen hat, ist nicht geübt: keine neue Karte zu diesen zwei Fragen, und das stille Wegsortieren zählt weder als „heute geübt“ noch als richtig
if not aus('neukarte'): eins("    if (!_gsTrainingTypOk(sp, typ)) continue;\n", "    if (typ === 2 || typ === 5 || !_gsTrainingTypOk(sp, typ)) continue;   // v33.NEUP: nach Gift und Essbarkeit fragt „Üben“ nicht, also auch keine neue Karte dazu\n")
eins("function gsTrainingBuchen(schluessel, richtig) {\n", "function gsTrainingBuchen(schluessel, richtig, still) {   // still (v33.NEUP): weggelegt, ohne dass sie jemand gesehen hat\n")
eins("k.b = Math.min(GS_TRAINING_INTERVALLE.length - 1, (k.b | 0) + 1); k.r = (k.r | 0) + 1; }", "k.b = Math.min(GS_TRAINING_INTERVALLE.length - 1, (k.b | 0) + 1); " + ("" if aus('stillrichtig') else "if (!still) ") + "k.r = (k.r | 0) + 1; }")
eins("  t.heute = (t.heute | 0) + 1;\n  _gsTrainingDeckeln(t);", "  " + ("" if aus('stillheute') else "if (!still) ") + "t.heute = (t.heute | 0) + 1;\n  _gsTrainingDeckeln(t);")
eins("    gsTrainingBuchen(n.karte, true);   // still wegsortieren", "    gsTrainingBuchen(n.karte, true, true);   // still wegsortieren")
# 5 · Eine Lernkarte, deren Art inzwischen ungeprüft ist, ruht (v33.172 stellte 26 Einträge auf „nicht geprüft“)
eins("function _gsTrainingLeer() {\n", """// Eine Karte, die nach Gift oder Essbarkeit einer Art fragt, die gerade niemand geprüft hat, ruht (v33.NEUP): Sie wird nicht gefragt und nicht gezählt, aber auch nicht gelöscht. Ist die Art geprüft, zählt sie wieder.
function _gsTrainingRuht(k) {   // nur für eine Karte, zu der _gsTrainingArtZuSchluessel nichts findet
  var teil = String(k).split('|'), typ = parseInt(teil[1], 10) || 0;
  return (typ === 2 || typ === 5) && !!_gsTrainingArtZuSchluessel(teil[0] + '|0');
}
function _gsTrainingLeer() {
""")
eins("  if (typeof DB !== 'undefined' && DB && DB.length) {\n    Object.keys(t.karten).forEach(function (k) {\n      if (!_gsTrainingArtZuSchluessel(k)) delete t.karten[k];\n",
     "  var ruht = Object.create(null);\n  Object.defineProperty(t, 'ruht', { value: ruht });   // v33.NEUP: nicht aufzählbar, geht also nicht in den Speicher\n  if (typeof DB !== 'undefined' && DB && DB.length) {\n    Object.keys(t.karten).forEach(function (k) {\n      if (_gsTrainingArtZuSchluessel(k)) return;\n      "+("" if aus('ruht') else "if (_gsTrainingRuht(k)) ruht[k] = 1; else ")+"delete t.karten[k];\n")
if not aus('ruhtzahl'):
    eins("  var boxen = [0, 0, 0, 0, 0, 0], faellig = 0, r = 0, f = 0;\n  Object.keys(t.karten).forEach(function (k) {\n", "  var boxen = [0, 0, 0, 0, 0, 0], faellig = 0, r = 0, f = 0, zaehlt = Object.keys(t.karten).filter(function (k) { return !t.ruht[k]; });\n  zaehlt.forEach(function (k) {\n")
    eins("  return { gesamt: Object.keys(t.karten).length, faellig: faellig,", "  return { gesamt: zaehlt.length, faellig: faellig,")
if not aus('ruhttag'): eins("  var tage = Object.keys(t.karten).map(function (k) {", "  var tage = Object.keys(t.karten).filter(function (k) { return !t.ruht[k]; }).map(function (k) {")
# 5b · Ruhende Karten belegen keinen Platz: weder beim Anlegen einer neuen noch, wenn nach einem Abgleich aufgeräumt wird
if not aus('ruhtplatz'): eins("  var vorhanden = Object.keys(t.karten).length;\n", "  var vorhanden = Object.keys(t.karten).filter(function (k) { return !t.ruht[k]; }).length;\n")
if not aus('ruhtdeckel'): eins("function _gsTrainingDeckeln(t) {\n  var k = Object.keys(t.karten);\n", "function _gsTrainingDeckeln(t) {\n  var k = Object.keys(t.karten).filter(function (x) { return !(t.ruht && t.ruht[x]); });   // ruhende zählen nicht mit und bleiben (v33.NEUP)\n")
# 5c · Eine Karte findet ihre Art im Verzeichnis der lateinischen Namen statt mit einem Gang durch die ganze Liste
if not aus('verzeichnis'): eins("  return DB.find(function (s) { return s && (_gsQuizArt(s) || geuebt(s)) && s.lat && norm(s.lat) === lat; }) || null;\n", "  if (lat.indexOf(' ') > 0) return (_gsLatIndex()[lat] || []).find(function (s) { return _gsQuizArt(s) || geuebt(s); }) || null;   // v33.NEUP: 500 Karten sind sonst zwei Millionen Vergleiche je Schritt\n  return DB.find(function (s) { return s && (_gsQuizArt(s) || geuebt(s)) && s.lat && norm(s.lat) === lat; }) || null;\n")
assert not ohne - benutzt, ohne - benutzt
io.open(P, 'w', encoding='utf-8').write(t); print('ok ohne', ','.join(sorted(ohne)) or '-')
