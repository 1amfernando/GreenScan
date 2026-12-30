# ── 2 · Wohin gehört ein Fund? Karte, Verlauf, Fenster und die Zahlen darüber fragen dasselbe
ers('_',"""  return _gsVerlaufArt(x, _gsKarteiMerk);
}
function _gsKarteiLesen() {
""","""  return _gsVerlaufArt(x, _gsKarteiMerk);
}
// „Zucchini (Cucurbita pepo … convar. giromontiina)“ und der Zierkürbis teilen einen Eintrag der Liste, aber keine Karte. Gibt den Zusatz zurück, den der
// Eintrag nicht trägt, oder '' — die Grundform („subsp. purpurea“) ist die Art selbst.
function _gsFundForm(sp, lat) {
  var da = """+Z('formliste',"_gsRangZusaetze(sp && sp.lat).map(function (x) { return x.e; })","[]")+""";
  """+Z('formgrund',"[sp && sp.lat, lat]","[]")+""".forEach(function (l) { var w = String(l || '').toLowerCase().split(/\\s+/)[1] || ''; da = da.concat(_gsNormLat(l).split(' ')[1], w, w.split('-')); });
  return _gsRangZusaetze(lat).filter(function (x) { return da.indexOf(x.e) < 0; }).map(function (x) { return x.s; }).join(' ');
}
// Was die KI zu einem lateinischen Namen höchstens sagte, über alle Scans und gelernten Arten: Zwei Scans derselben Pflanze gehören auf eine Karte, auch wenn die KI nur bei einem warnte.
function _gsFundKiTafel(liste) {
  var da = Object.create(null), k = function (x) { var w = _gsLatWort(x.latin != null ? x.latin : x.lat); return w.indexOf(' ') > 0 ? w : 'n:' + String(x.name || '').toLowerCase().trim() + '|' + w; };
  liste.concat.apply(liste, _gsEigeneAblagen().map(function (a) { return a.mein; })).forEach(function (x) { if (!x || typeof x !== 'object') return; var n = _gsFundKi(x), s = k(x); if (n > (da[s] || 0)) da[s] = n; });
  return function (name, lat) { return da[k({ name: name, lat: lat || '' })] || 0; };
}
// Wohin gehört ein Fund? Karte, Verlauf, das Fenster dahinter und die Zahlen darüber fragen dasselbe. `sp`: der Eintrag der Liste, der für ihn steht · `eigen`: die gelernte Art · `nur`: ein Eintrag, der bloss gleich heisst
// (seine Warnung gilt weiter) · `liste`: der Eintrag, zu dem der Name führt, der aber leiser warnt als der Namensvetter oder die KI (`ki`) · `art` zählt die Arten, `key` die Karten.
function _gsKarteiOrt(name, lat, ki) {
  var t = _gsAffArt(name, lat, _gsKarteiArt({ name: name, lat: lat || '' })), merk = (ki || 0) + '|' + name + '|' + (lat || ''), orte = """+Z('ortmerk',"_gsKarteiMerk.orte || (_gsKarteiMerk.orte = Object.create(null))","_gsKarteiMerk")+""";   // ein eigenes Fach: Die Schlüssel daneben sind Namen aus fremder Hand
  if (orte[merk]) return orte[merk];
  // „Rose (Rosa hybrida)“ und Rosa elliptica teilen nur den deutschen Namen, und für „Wulstling (Amanita sp.)“ nimmt die Zuordnung zur Vorsicht die giftigste Art der Gattung, bestimmt hat sie niemand.
  // Die Karte behält den Namen des Fundes und die Warnung, führt aber zum Scan und nicht zu dieser Art.
  var liste = """+Z('kartei',"_gsFundListe(lat, name, t)","t")+""", sp = liste && _gsFundEintrag(lat, name, t, ki, liste), leiser = !!liste && sp !== liste, vetter = _gsFundVetter(name, lat, t, liste), nur = vetter && (!sp || _gsNormLat(vetter.lat) !== _gsNormLat(sp.lat)) ? vetter : null;
  var eigen = sp ? null : _gsEigeneArtZu(name, lat), w = leiser ? _gsLatWort(lat) : _gsLatArt(lat);
  if (eigen && !_gsFundFilter(eigen)(name, lat, ki)) eigen = null;   // gleicher Name, anderes Binomen: zwei Arten, zwei Karten
"""+Z('vettereigen',"  var v = eigen && eigen._vetter ? DB.find(function (x) { return x && x.id === eigen._vetter; }) : null;   // was die Seite der gelernten Art warnt, warnt auch ihre Karte\n  if (v && _gsKarteiStufe(v) > _gsKarteiStufe(nur)) nur = v;\n")+"""  var gruppe = """+Z('kgruppe',"_gsFundIstArt(sp, lat, name) === 'gruppe' && w.indexOf(' ') > 0","false")+""";   // „Orchidee (Phalaenopsis)“ steht für viele Arten: Jede behält ihren Namen
  var q = sp || eigen, l = q && !gruppe && !leiser ? _gsLatArt(q.lat) : w, form = """+Z('form',"_gsFundForm(q && !gruppe ? q : null, lat)","''")+""";
  // Was die KI „Racomitrium cf. lanuginosum“ nannte und wovor sie warnt, teilt keine Karte mit dem Moos der Liste: Dessen Eintrag nähme die Warnung mit.
  var art = ("""+Z('lauterkarte',"leiser","false")+""" ? 'k:' : '') + (q && _gsHatQualifier(q) ? 'v:' + _gsNormLatVoll(q.lat) : l.indexOf(' ') > 0 ? 'l:' + l : q ? 's:' + q.id : 'n:' + String(name || '').toLowerCase().trim());
  // „Bittermandel (var. amara)“ und die Mandel sind zwei Karten einer Art
  return (orte[merk] = { key: art + (form ? '|' + form : ''), art: art, form: form, nurArt: !!(form && sp && _gsScanNurArt({ latin: lat }, sp)), sp: sp, eigen: eigen, nur: nur, gruppe: gruppe, liste: leiser ? liste : null });
}
// Warnt der deutsche Name lauter als der Eintrag, der zum Latein gehört? Dann behält die Karte den Namen des Fundes: „Bärenklau (Heracleum sphondylium)“ warnt wie der Riesen-Bärenklau.
function _gsKarteiLaut(g) { return !!(g && g.sp && g.nur) && _gsKarteiStufe(g.nur) > 0.4 && _gsKarteiStufe(g.nur) > _gsKarteiStufe(g.sp); }
function _gsKarteiLesen() {
""")
i=h.index("    var sp = _gsKarteiArt({ name: name, lat: lat || '' }), nur = null;\n"); j=h.index("    g.such += ' ' + klein(name) + ' ' + klein(lat);\n    return g;\n",i)
h=h[:i]+"""    var o = _gsKarteiOrt(name, lat, ki(name, lat)), g = nach[o.key];
    if (!g) { g = nach[o.key] = Object.assign({}, o, { name: name, lat: lat || '', n: 0, ts: null, uid: '', foto: null, fehlt: false, ki: """+Z('kiart',"o.sp"+Z('kioffen'," && !_gsArtOffen(o.sp)")+" ? 0 : ki(name, lat)","0")+""", sicher: 0, such: '', urls: Object.create(null), vor: null, fremd: 0 }); alle.push(g); }   // zwei Formen einer Art, die die Liste nicht oder nur ungeprüft führt, sind zwei Karten: Warnt die KI bei einer, warnen beide
"""+h[j:]
ers('_',"    g.such += ' ' + klein(name) + ' ' + klein(lat);\n    return g;\n","    g.such += ' ' + klein(name) + ' ' + klein(lat);\n"+Z('vettern',"    // Zwei Funde mit demselben fremden Latein teilen eine Karte. Warnt der Namensvetter des einen, warnt die Karte, gleich welcher Fund der neuere ist\n    if (o.nur && _gsKarteiStufe(o.nur) > _gsKarteiStufe(g.nur)) g.nur = o.nur;\n")+Z('gattungseintrag',"    if (o.eigen && !g.eigen) g.eigen = o.eigen;\n    if (o.sp && !g.sp) { g.sp = o.sp; g.gruppe = o.gruppe; g.liste = null; }   // „Alpenveilchen-Narzisse“ und „Narzisse“ (beide Narcissus cyclamineus): Der Eintrag für die Gattung gilt für beide\n")+Z('gruppeki',"    if (!o.sp) g.fremd = Math.max(g.fremd, ki(name, lat));   // was die KI bei einem Fund sagte, der selbst zu keinem Eintrag führt\n")+"    // Führt nur ein Zweitname zum Eintrag, nimmt die Karte mit, was die KI dazu schrieb: Auf dessen Seite stünde es sonst nirgends\n    if (x && !(o.sp && _gsNormLat(lat || '') === _gsNormLat(o.sp.lat))) {"+Z('zweitvetter'," g.zweit = true;")+Z('kihinweis'," g.hinweis = g.hinweis || _gsFundKiText(x);")+Z('kiverwechslung'," g.verw = g.verw || _gsFundKiText(x, 'lookalike');")+" }\n    return g;\n")
ers('_',"  var karte = function (name, lat) {\n","  var karte = function (name, lat, x) {\n")
ers('_',"g = karte(h.name, h.latin);\n","g = karte(h.name, h.latin, h);\n")
ers('_',"      var g = karte(x.name, x.lat), ts =","      var g = karte(x.name, x.lat, x), ts =")
ers('_',"  var verlauf = getScanHistory();\n  if (!Array.isArray(verlauf)) verlauf = [];\n  var wort = _gsFotoWort(verlauf);\n","  var verlauf = getScanHistory();\n  if (!Array.isArray(verlauf)) verlauf = [];\n  var wort = _gsFotoWort(verlauf), ki = _gsFundKiTafel(verlauf);\n")
ers('_',"      var st = _gsScanKiStufe(h.tox);\n      g.stufe = Math.max(g.stufe, st.n || 0); g.giftig = g.giftig || h.toxic === true || st.giftig;\n","      g.ki = Math.max(g.ki, _gsFundKi(h));\n")
ers('ablageki',"      if (ts && (!g.ts || ts > g.ts)) g.ts = ts;\n      g.sicher = Math.max(g.sicher, _gsScanKonfidenz(x.sourceScan) || 0);\n","      if (ts && (!g.ts || ts > g.ts)) g.ts = ts;\n"+"      g.ki = Math.max(g.ki, _gsFundKi(x));   // steht der Scan nicht mehr im Verlauf (200 hier, 50 aus der Cloud), warnt die gelernte Art weiter\n      g.sicher = Math.max(g.sicher, _gsScanKonfidenz(x.sourceScan) || 0);\n")
# Name und Latein auf der Karte
ers('_',"    if (g.sp) {\n      // Der Name, unter dem die Person den Fund kennt","    if (g.sp && !g.gruppe"+Z('lautname2'," && !_gsKarteiLaut(g)")+") {\n      // Der Name, unter dem die Person den Fund kennt")
ers('_',"      if (!kennt && (_gsNormLat(g.lat) !== lat ||","      if (!kennt"+Z('zweitkarte'," && !_gsHeisstSo(g.sp, g.name)")+" && ("+Z('kartenname',"_gsLatArt(g.lat) !== _gsLatArt(g.sp.lat)","_gsNormLat(g.lat) !== lat")+" ||")
ers('_',"      g.lat = g.sp.lat || rein(g.lat);\n",Z('formlat',"      g.lat = ("+Z('formrueck',"(g.form || _gsFundForm({ lat: g.lat }, g.sp.lat))","g.form")+" && rein(g.lat)) || g.sp.lat || rein(g.lat);   // weder verliert der Fund einen Zusatz, noch bekommt er den des Eintrags\n","      g.lat = g.sp.lat || rein(g.lat);\n"))
ers('_',"  alle = alle.filter(function (g) { return g.sp || g.eigen || g.uid; });   // eine Karte, die nirgends hinführt, ist keine\n",Z('gattungsvetter',"  alle.forEach(function (g) {   // … ausser der andere Name warnt lauter als die Gattung, oder die KI bei ihm: Dann steht ihr Eintrag nicht für den Fund\n    if (g.sp && g.gruppe && (_gsKarteiLaut(g) || g.fremd > _gsKarteiStufe(g.sp))) { g.liste = g.sp; g.sp = null; g.gruppe = false; } else if (g.sp) g.eigen = null;\n  });\n","  alle.forEach(function (g) { if (g.sp) g.eigen = null; });\n")+"  alle = alle.filter(function (g) { return g.sp || g.eigen || g.uid; });   // eine Karte, die nirgends hinführt, ist keine\n")
ers('ohnescan',"  alle = alle.filter(function (g) { return g.sp || g.eigen || g.uid; });   // eine Karte, die nirgends hinführt, ist keine\n","  alle = alle.filter(function (g) { return g.sp || g.eigen || g.uid || g.nur || g.liste; });   // eine Karte, die nirgends hinführt, ist keine\n")
# Verlauf: Kopf, Filter, Zeilen
ers('_',"  var _art = _gsKarteiArt;\n","  var _ki = _gsFundKiTafel(all), _art = "+Z('liste',"function (x) { return _gsKarteiOrt(x.name, x.lat, _ki(x.name, x.lat)).sp; }","_gsKarteiArt")+";   // v33.NEUZ: „in DB“ heisst, die ART steht in der Liste, nicht ein Namensvetter\n")
ers('listezahl',"""    var a = _art(x), lat = (a && a.lat) || x.lat || '';
    var nl = lat ? _gsNormLat(lat) : '';
    s[nl ? 'l:' + nl : 'n:' + String(x.name || '').toLowerCase().trim()] = 1;
""","""    s[_gsKarteiOrt(x.name, x.lat, _ki(x.name, x.lat)).art] = 1;   // v33.NEUZ: gezählt wie in der Kartei
""")
# Die Marke
ers('lauter',"  var sp = g.sp || g.nur, a = sp ? _gsArtAnzeige(sp) : null,","  // Führt der deutsche Name zu einer giftigeren Art als das Latein, warnt die Karte vor ihr: nie leiser als die Zuordnung im Scan\n  var sp = _gsKarteiLaut(g) ? g.nur : g.sp || g.nur, a = sp ? _gsArtAnzeige(sp) : null,")
i=h.index("  if (a) {\n    if (Math.round(Number(a.tox)) >= 1) return _gsToxInfo(a);\n"); j=h.index("\n}\n",i)
h=h[:i]+"""  var ki = _gsKarteiKi(g), mit = function (t, rang, wort) { return Object.assign({}, t, { rang: rang, label: wort || _gsToxWort(t) }); };   // `rang`: wie laut die Karte warnt, für Fenster und Seite
  // Die Liste kennt nur den Namensvetter: Seine Warnung bleibt (Eisenhut ist Eisenhut). Nennt die KI für DIESE Art eine höhere Stufe, gilt die höhere.
  var genau = g.sp"""+Z('formmarke'," && !g.nurArt")+Z('rumpfoffen'," && !_gsArtOffen(g.sp)")+""";   // über eine Form, die sie nicht führt, sagt die Liste nichts, und ein Eintrag, den niemand geprüft hat, auch nicht
  if (a"""+Z('marke'," && (genau || !(ki > "+Z('markestufe',"_gsKarteiStufe(sp)","Math.max(Number(a.tox) || 0, a.toxic ? 3 : 0)")+"))")+""") {   // Huflattich trägt „Leicht giftig“ UND „toxic“: Die Karte zeigt Stufe 1, also zählt auch eine Stufe 2 der KI
    if (Math.round(Number(a.tox)) >= 1) return mit(_gsToxInfo(a), Math.round(Number(a.tox)));
    if (a.toxic) return mit(toxInfo(3), 3, _t('badge_giftig', 'Giftig'));   // „giftig“ ohne Stufe, etwa eine Community-Art
    if (genau && !offen) return null;
  }
  // Niemand hat die Art geprüft oder bestimmt: Dann zählt die Warnung der KI. Schwiege die Karte ohne sie, sähe eine ungeprüfte Art aus wie eine geprüfte.
  if (!ki) return """+Z('formoffen',"g.nurArt ? mit(_gsToxInfo({}), 0.4) : ")+"""offen"""+Z('marke2'," && !g.eigen")+""" ? mit(_gsToxInfo(a), 0.4) : """+Z('rumpfmarke',"g.sp && _gsArtOffen(g.sp) ? mit(_gsToxInfo({}), 0.4) : ")+"""null;   // „neu gelernt · nicht geprüft“ steht schon da
  return mit(toxInfo(ki), ki, _gsSatz('{1} laut KI', _gsToxWort(toxInfo(ki))));"""+h[j:]
ers('_',"function _gsKarteiMarke(g) {\n","""// Die höchste Stufe, die die KI für diese Karte nannte: aus ihren Scans und der gelernten Art, ohne die Stufe, die diese von der Liste hat.
function _gsKarteiKi(g) { var e = g.eigen || {}; return Math.max(g.ki >= 1 ? g.ki : 0, _gsFundKi({ tox: e._vetterStufe ? e.ki_tox : e.tox, toxic: e.toxic })); }
function _gsKarteiMarke(g) {
""")
# Weiss die Karte mehr als die Seite dahinter?
ers('_',"function _gsKarteiKarte(g) {\n","""// Weiss die Karte mehr als die Seite dahinter: ein Name, der lauter warnt, eine Warnung der KI aus einem anderen Scan, oder dass die Liste diese Form nicht führt? Dann nimmt sie es mit (_gsKarteiKasten).
function _gsSeitenStufe(q) { return Math.max(_gsKarteiStufe(q), q._vetter ? _gsKarteiStufe(DB.find(function (x) { return x && x.id === q._vetter; })) : 0); }
// Wohin führt die Karte? Zum Eintrag der Liste, zur gelernten Art, sonst zum Scan (null) — und ist der nicht mehr im Verlauf, zum Namensvetter wie bisher.
function _gsKarteiZiel(g) { return """+Z('formweg',"g.nurArt && g.uid ? null : ","")+"""g.sp || g.eigen || """+Z('ohnescan',"(g.uid ? null : g.nur || g.liste)","null")+"""; }
// Der Namensvetter, dessen Warnung auf der Seite `q` fehlt: Er warnt lauter als sie, oder es führt nur ein Zweitname zu ihr. Dann zählt
// jede Warnung („Verwechslung mit der Frühjahrslorchel – TÖDLICH“, „Nicht roh essen“): Ohne ihn stünde hier die Seite des Namensvetters.
function _gsKarteiVetter(g, q) {
  var v = g.nur;
  return v && v.id !== q.id && v.id !== q._vetter && (_gsKarteiStufe(v) > Math.max(_gsSeitenStufe(q), 0.4)"""+Z('zweitvetter'," || (g.zweit && _gsWarnText(v))")+""") ? v : null;
}
// Was nur die KI schrieb, ihre Warnung und die Verwechslung: Der Fund ist unter einem anderen Namen in diesem Eintrag aufgegangen.
function _gsKarteiHinweis(g, q) { return _gsListenEintrag(q) ? [g.hinweis, g.verw].filter(function (x, i, l) { return x && l.indexOf(x) === i; }).join(' · ') : ''; }
function _gsKarteiMehr(g, seite) {
  var q = seite || _gsKarteiZiel(g), m = _gsKarteiMarke(g);
  return !!q && (g.nurArt || (m ? m.rang : 0) > Math.max(_gsSeitenStufe(q), 0.4) || !!_gsKarteiVetter(g, q) || !!_gsKarteiHinweis(g, q));
}
// Ein Favorit auf eine gelernte Art, die in einem Eintrag der Liste aufgegangen ist, öffnet dieselbe Seite wie ihre Karte: der Schlüssel dieser Karte
function _gsKarteiZu(id) {
  var x = null, verlauf = getScanHistory();
  _gsEigeneAblagen().forEach(function (a) { a.mein.forEach(function (y) { if (y && y.id === id) x = y; }); });
  return x ? _gsKarteiOrt(x.name, x.lat, _gsFundKiTafel(Array.isArray(verlauf) ? verlauf : [])(x.name, x.lat)).key : '';
}
// Die Warnung der Karte auf der Seite dahinter: dieselbe Marke, und woher sie kommt. Aus dem Scan-Fenster führt ein Knopf auch zum Eintrag, der leiser warnt als der Fund, und zum Namensvetter.
function _gsKarteiKasten(key, sp) {
  var g = _gsKarteiLesen().karten.find(function (x) { return x.key === key; }), q = g && """+Z('kastenziel',"[_gsKarteiZiel(g), g.liste, g.nur, g.sp].find(function (x) { return x && x.id === sp.id; })","_gsKarteiZiel(g)")+""";
  if (!q || q.id !== sp.id || !_gsKarteiMehr(g, q)) return '';
  var _t = (window.gsI18n && gsI18n.t) ? gsI18n.t : function (k, f) { return f; }, m = _gsKarteiMarke(g), nur = _gsKarteiVetter(g, q), text = _gsWarnText(nur);
  var form = g.nurArt ? _gsScanNurArt({ latin: g.lat }, q) : '', saetze = [];
  if (text) saetze.push(escHtml(_gsWarnSatz(nur, text)));
  if (_gsKarteiHinweis(g, q)) saetze.push('<b>' + _gsSatzHtml('Hinweis der KI · nicht geprüft:') + '</b> ' + escHtml(_gsKarteiHinweis(g, q)));
  if (form) saetze.push(_gsSatzZwei('Unsere Artenliste führt die Art, aber nicht „{1}“. Ihre Angaben gelten für die Art — für „{1}“ sind sie nicht geprüft.', escHtml(form)).text);
  if (m && m.rang >= 1 && !/145/.test(text)) saetze.push(escHtml(_t('tox_warn_default', 'Nicht essen. Bei Vergiftung: Tox Info Suisse 145')));
  return _gsAkKasten(m ? m.sym : '⚠️', m ? escHtml(_gsToxWort(m)) : '', saetze.join('<br>') + (nur ? _gsNamensvetterKnopf(nur, '') : ''), m && m.rang >= 4 ? 'danger-box' : 'warn-box');
}
function _gsKarteiKarte(g) {
""")
# Die Karte
ers('_',"""      (q ? 'openDetail(\\'' + _gsOcStr(q.id) + '\\')' : 'gsKarteiScan(\\'' + _gsOcStr(g.key) + '\\')') + '">' +
""","""      (ziel ? 'openDetail(\\'' + _gsOcStr(ziel.id) + '\\'' + ("""+Z('kasten',"_gsKarteiMehr(g)","false")+""" ? ',\\'' + _gsOcStr(g.key) + '\\'' : '') + ')' : 'gsKarteiScan(\\'' + _gsOcStr(g.key) + '\\')') + '">' +
""")
ers('_',"  var m = _gsKarteiMarke(g), ok = gsArtenStand().zustand === 'ok', q = g.sp || g.eigen, tag = '';\n","  var m = _gsKarteiMarke(g), ok = gsArtenStand().zustand === 'ok', q = g.sp || g.eigen, ziel = _gsKarteiZiel(g), tag = '';\n")
ers('ktext',": g.nur ? '<span class=\"gs-kk-fremd\">' + escHtml(_gsSatz('Art nicht bestimmt'))",": g.nur && _gsLatArt(g.lat).indexOf(' ') < 0 ? '<span class=\"gs-kk-fremd\">' + escHtml(_gsSatz('Art nicht bestimmt'))")
ers('ktextliste',": !q && ok ? '<span class=\"gs-kk-fremd\">' + escHtml(_gsSatz('nicht in der Artenliste'))",": !q && !g.liste && ok ? '<span class=\"gs-kk-fremd\">' + escHtml(_gsSatz('nicht in der Artenliste'))")
# Die Zahl oben zählt Arten, nicht Karten
ers('formzahl', """class="gs-kk" data-such="' + escHtml(g.such) + '" style=""", """class="gs-kk" data-art="' + escHtml(g.art) + '" data-such="' + escHtml(g.such) + '" style=""")
ers('formzahl', """  var q = window._gsScanHistQuery || '', n = 0, nichts = document.getElementById('gs-kartei-nichts'), zahl = document.getElementById('gs-kartei-zahl');
  var alle = document.querySelectorAll('#scan-history-list .gs-kk');
  alle.forEach(function (k) {
    k.hidden = !!q && (k.getAttribute('data-such') || '').indexOf(q) < 0;
    if (!k.hidden) n++;
  });
  if (nichts) nichts.hidden = n > 0;
  if (zahl) zahl.textContent = q ? _gsSatz('{1} von {2} Arten', n, alle.length) :""", """  var q = window._gsScanHistQuery || '', da = Object.create(null), arten = Object.create(null), n, nichts = document.getElementById('gs-kartei-nichts'), zahl = document.getElementById('gs-kartei-zahl');
  var alle = document.querySelectorAll('#scan-history-list .gs-kk');
  alle.forEach(function (k) {
    var a = k.getAttribute('data-art');   // zwei Formen sind zwei Karten, aber eine Art
    k.hidden = !!q && (k.getAttribute('data-such') || '').indexOf(q) < 0;
    arten[a] = 1; if (!k.hidden) da[a] = 1;
  });
  n = Object.keys(da).length;
  if (nichts) nichts.hidden = n > 0;
  if (zahl) zahl.textContent = q ? _gsSatz('{1} von {2} Arten', n, Object.keys(arten).length) :""")
# ── 3 · Das eigene Foto zur Art: dieselbe Antwort wie die Karte
i=h.index("  var lat = _gsNormLat(sp.lat || ''), namen = Object.create(null);\n"); j=h.index("  };\n}\n",i)
ALT=h[i:j]
NEU="""  var lat = _gsLatWort(sp.lat), namen = Object.create(null), form = '';
  [sp].concat(_gsArtGruppe(sp, sp.lat)).forEach(function (x) { var n = klein(x && x.name); if (n) namen[n] = 1; });
  return function (name, fundLat, ki) {
    var l = _gsLatWort(fundLat), gleich = namen[klein(name)] === 1;
    if (lat.indexOf(' ') < 0 || l.indexOf(' ') < 0) return gleich && (sp._eigen ? l === lat || !_gsZweiArten(sp.lat, fundLat) : !!_gsFundIstArt(sp, fundLat, name));
    if (l === lat && _gsHatQualifier(sp) && _gsHatQualifier({ lat: fundLat }) && _gsNormLatVoll(fundLat) !== _gsNormLatVoll(sp.lat)) return false;   // zwei verschiedene Unterarten
    if (l === lat && (sp._eigen || _gsNormLat(fundLat) === _gsNormLat(sp.lat))) return true;
    if (l !== lat && !gleich && _gsLatForm(_gsLatArt(fundLat)) !== (form = form || _gsLatForm(_gsLatArt(sp.lat)))) return false;
    // v33.NEUZ: Das Foto steht dort, wohin die Karte des Fundes führt. Warnt die KI lauter als die Art (`ki`), hat er eine eigene Karte, und was zu einer Art der Liste führt, gehört keiner gelernten
    var t = _gsVerlaufArt({ name: name, lat: fundLat }), liste = _gsFundListe(fundLat, name, t), z = _gsFundEintrag(fundLat, name, t, """+Z('fotoki',"typeof ki === 'function' ? ki(name, fundLat) : ki","0")+""", liste);
    if (l === lat) return !!z || !liste;   // „cf.“ bei einer Art, die die Liste nicht kennt: derselbe Artname genügt
    return sp._eigen ? """+Z('fotoeigen',"!(z && !z._eigen) && ")+"""!_gsZweiArten(sp.lat, fundLat) : !!z && _gsNormLat(z.lat) === _gsNormLat(sp.lat);   // Dicentra und Lamprocapnos spectabilis sind dasselbe Tränende Herz
"""
assert "[sp].concat(_gsArtGruppe(sp, sp.lat))" in ALT and "return !!z && _gsNormLat(z.lat) === lat;" in ALT, ALT
h=h[:i]+Z('filter',NEU,ALT)+h[j:]
ers('fotoki',"    var wort = _gsFotoWort(verlauf);\n    ablagen.forEach(function (a) {\n","    var wort = _gsFotoWort(verlauf), ki = _gsFundKiTafel(verlauf);\n    ablagen.forEach(function (a) {\n")
ers('fotoki',"return passt(h.name, h.latin); };\n","return passt(h.name, h.latin, ki); };\n")
ers('fotoki',"    var wort = _gsFotoWort(verlauf), fremd = function (u) { return !!u && !!wort[u] && !passt(wort[u].name, wort[u].latin); };","    var tafel = null, ki = function (n, l) { return (tafel = tafel || _gsFundKiTafel(verlauf))(n, l); };   // erst, wenn ein Fund danach fragt\n    var wort = _gsFotoWort(verlauf), fremd = function (u) { return !!u && !!wort[u] && !passt(wort[u].name, wort[u].latin, ki); };")
ers('fotoki',"      if (!fremd(url) && passt(h.name, h.latin)) nimm(","      if (!fremd(url) && passt(h.name, h.latin, ki)) nimm(")
ers('fotoki',"if (url && !fremd(url) && passt(x.name, x.lat)) nimm(","if (url && !fremd(url) && passt(x.name, x.lat, ki)) nimm(")
ers('fotoki',"_gsFundFilter(sp)(lr.name, lr.latin)) foto = ","_gsFundFilter(sp)(lr.name, lr.latin, _gsFundKiErg(lr))) foto = ")
