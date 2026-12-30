# kz_patch.py <worktree> [ohne=a,b] [--liste] — „Der Fund behält seinen Namen“ (v33.NEUZ), auf dem Stand mit Quiz-Paket 1. Jede Regel hat einen Schalter für die Gegenprobe.
import io, sys, re
W=sys.argv[1].rstrip('/')+'/'; OHNE=set(); [OHNE.update(x[5:].split(',')) for x in sys.argv[2:] if x.startswith('ohne=')]; GENUTZT=set()
P=W+'index.html'; h=io.open(P,encoding='utf-8').read(); T='@@WERKSTATT@@/kz3/tafel2.txt'
def Z(s,an,aus=''):
    GENUTZT.add(s); return aus if s in OHNE else an
def ers(name,a,b,n=1):
    global h
    assert h.count(a)==n,(name,h.count(a),a[:140]); GENUTZT.add(name) if name!='_' else None
    if name not in OHNE: h=h.replace(a,b)
# ── 1 · Die Regel
tafel=io.open(T,encoding='utf-8').read().strip().split(';'); zeilen=['']
for x in tafel:
    if len(zeilen[-1])+len(x)>190: zeilen.append('')
    zeilen[-1]+=(';' if zeilen[-1] else '')+x
tab="var GS_LAT_UMBENANNT = '"+Z('tabelle',";' +\n  '".join(zeilen),'aaa bbb=ccc')+"';\n"
a="function gsLinkScanToDb(name, latin) { return gsMatchScanToDb(name, latin); }\n"
ers('_',a,a+"""// ══ v33.NEUZ · STEHT DIESE ART DER LISTE FÜR DEN FUND? ════════════════════════════════════════════════════════════
// Kennt die Liste das Binomen eines Funds nicht, nimmt gsMatchScanToDb den deutschen Namen. Für die WARNUNG ist das richtig: lieber die einer verwandten Art als keine.
// Für Name, Bild, Verweis und Lernen ist es falsch: Die Gartenrose („Rose“, Rosa hybrida) stand als Rosa elliptica in der Kartei, ein ungeprüfter Einlese-Eintrag, und
// wurde nie als neue Art gelernt. Die Antwort (_gsFundIstArt) ist ein Wort oder '' (eine andere Art):
//   gleich     dasselbe Binomen
//   umbenannt  ein Paar der Tabelle, oder derselbe Artname unter einer anderen Gattung, wenn auch der deutsche Name hierher führt
//   gruppe     der Eintrag steht für seine Gattung („Tulipa sp.“, „Phalaenopsis hybrid“)
//   name       der Fund nennt keine Art („Taraxacum sp.“), der Eintrag dieser Gattung heisst gleich und ist geprüft
// Ein ungeprüfter Eintrag steht nur für sein eigenes Binomen.
//
// Arten, die heute anders heissen als in der Liste, oder früher so hiessen: „Name der Liste=andere Namen“, ohne Gattung dieselbe. Führt die Liste beide Namen, steht das Paar nicht hier.
// Belegt über die GBIF Backbone Taxonomy (GBIF Secretariat 2023, https://doi.org/10.48580/d477p, CC BY 4.0: https://creativecommons.org/licenses/by/4.0/), ausgewählt und abgefragt am 29.12.2026: Dort sind beide Namen dieselbe Art. Rund 20 Namen, die dort noch getrennt stehen (Curio rowleyanus), sind von Hand ergänzt.
"""+tab+"""// „Neottia nidus avis“, „Atropa bella donna“: Zwei Wörter sind EIN Artname, wenn die Liste oder die Tabelle ihn zusammen oder mit Bindestrich kennt. „Beta vulgaris cicla“ bleibt Beta vulgaris.
function _gsLatBinde(m, ab, c) {
  var w = _gsNormLat(ab + c), idx = _gsLatIndex();
  return """+Z('bindewort',"idx[w] || ")+Z('bindetafel',"_gsLatZeile(w) || ")+Z('bindestrich',"(idx[_gsNormLat(ab)] || []).some(function (x) { return _gsNormLat(x.lat.replace(/-/g, '')) === w; })","false")+""" ? ab + c : m;
}
// Gattung und Art in EINER Schreibweise, nur zum Vergleichen: „Amanita cf. phalloides“ meint Amanita phalloides, „bella-donna“ ist belladonna, „Rosa hybrid“ ist Rosa hybrida, „Rosa spec.“ nennt keine Art.
var GS_AFF = /(^|[\\s(])aff\\.?(?=\\s)/i;   // „aff.“ heisst ähnlich, aber nicht diese Art: Boletus aff. edulis ist kein Steinpilz
function _gsLatWort(x) {
"""+Z('aff',"  if (GS_AFF.test(String(x || ''))) return _gsLatWort(String(x).replace(GS_AFF, '$1 ')).replace(/ (\\S+)$/, ' aff$1');\n")+"""  return _gsNormLat(String(x || '').replace(/ë/g, 'e')"""+Z('cf',".replace(/(^|[\\s(])(?:cf|"+Z('aff','','aff|')+"nr)\\.?(?=\\s)/gi, '$1 ')")+"""
      """+Z('binde',".replace(/^\\s*(\\S+\\s+\\S+)\\s+([a-z]{3,})/i, _gsLatBinde)")+Z('strich',".replace(/(\\s[^\\s-]+)-"+Z('strichwort',"(?!hybrid|cultivar|cultorum|gruppe|group|sorte)")+"(?=[a-zäöü])/gi, '$1')")+"""
      """+Z('hybrid',".replace(/[\\s-](?:hybrids?|hybriden?|cultivars?)(?=$|[\\s.,])/gi, ' hybrida')")+""")
    .replace(/ (?:spec|species|sect)$/, '')"""+Z('gattx',".replace(/^(\\S+)x(?= |$)/, '$1')")+""";   // _gsNormLat macht aus „Ilex aquifolium“ ile, aus „Ilex“ allein ilex
}
var _gsLatTafel = null;
function _gsLatZeile(w) {   // w aus _gsLatWort → {w: der Name in der Liste, k: sein Schlüssel in _gsLatIndex}, wenn die Tabelle ihn kennt
  if (!_gsLatTafel) {
    var w0; _gsLatTafel = Object.create(null);
    GS_LAT_UMBENANNT.split(';').forEach(function (z) {
      var p = z.split('='), neu = { w: _gsLatWort(p[0]), k: _gsNormLat(p[0]) };
      p[1].split(',').forEach(function (a) { w0 = _gsLatWort(a.indexOf(' ') < 0 ? p[0].split(' ')[0] + ' ' + a : a); _gsLatTafel[w0] = _gsLatTafel['~' + _gsLatForm(w0)] = neu; });
    });
  }
  return _gsLatTafel[w]"""+Z('tafelform'," || _gsLatTafel['~' + _gsLatForm(w)]")+""";
}
var _gsLatArtMerk = null, _gsLatArtVon = null;
function _gsLatArt(x) {   // gemerkt je Schreibweise, solange die Liste dieselbe ist: Fotos, Verlauf und Kartei fragen dieselben Namen hundertfach
  var idx = _gsLatIndex(), k = '=' + (x || '');
  if (_gsLatArtVon !== idx) { _gsLatArtMerk = Object.create(null); _gsLatArtVon = idx; }
  if (_gsLatArtMerk[k] === undefined) { var w = _gsLatWort(x), z = _gsLatZeile(w); _gsLatArtMerk[k] = z ? z.w : w; }
  return _gsLatArtMerk[k];
}
function _gsArtnameStamm(x) {   // Endungen und alte Schreibweisen gelten gleich: ionantha/ionanthus, silvatica/sylvatica
  var s = String(x).replace(/y/g, 'i').replace(/ii\\b/g, 'i').replace(/[ao]e/g, 'e'), k = s.replace(/(?:us|um|is|a|e)$/, '');
  return k.length > 2 ? k : s;
}
// Dieselbe Gattung und Art, anders geschrieben: „Pinus silvestris“, „Buddleia davidii“, „Eleagnus angustifolia“
function _gsLatForm(w) {
  var t = String(w).replace(/-/g, '').replace(/ë/g, 'e').split(' ');
  return t[1] ? t[0].replace(/[jy]/g, 'i').replace(/[ao]e/g, 'e') + ' ' + _gsArtnameStamm(t[1]) : '';
}
var _gsFormen = null, _gsFormenVon = null;
function _gsFormKeys(w) {   // die Schlüssel in _gsLatIndex, unter denen diese Art anders geschrieben steht
  var idx = _gsLatIndex();
  if (_gsFormenVon !== idx) {
    _gsFormen = Object.create(null); _gsFormenVon = idx;
    Object.keys(idx).forEach(function (k) { var f = _gsLatForm(k); if (f) (_gsFormen[f] = _gsFormen[f] || []).push(k); });
  }
  return _gsFormen[_gsLatForm(w)] || [];
}
// Dieselbe Art unter einem anderen Gattungsnamen (Dicentra → Lamprocapnos spectabilis)? Kennt die Tabelle einen der beiden Namen, gilt sie: Helvella esculenta ist die Frühjahrslorchel, nicht die Speisemorchel.
function _gsUmbenannt(l, q, zurListe) {
  var a = _gsLatArt(l), b = _gsLatArt(q);
  if (a === b) return true;
"""+Z('zurliste',"  if (!zurListe || (/ hybrida$/.test(a) && / hybrida$/.test(b))) return false;   // zwei Funde ohne Eintrag: „Jasmin“ heissen Solanum und Pandorea jasminoides. „Cattleya hybrid“ und „Phalaenopsis hybrid“ nennen keine Art\n")+"""  return """+Z('stamm',Z('stammtafel',"!_gsLatZeile(_gsLatWort(l)) && !_gsLatZeile(_gsLatWort(q)) && ")+"_gsArtnameStamm(a.split(' ')[1]) === _gsArtnameStamm(b.split(' ')[1])","false")+""";
}
// Heisst diese Art auch so? Es zählen der Name eines ihrer Einträge, einer hinter dem Schrägstrich („Pfifferling / Eierschwamm“) und ein gepflegter Zweitname
// (GS_SYNONYMS: Usambaraveilchen). „Schleierling“ steht auch hinter einem Schrägstrich, heisst aber eine ganze Gattung: Trägt eine zweite Art der Gattung das Wort, zählt er nicht.
// Was vor und in einer Klammer steht („Karotten (Rüebli)“), zählt nur, wenn kein anderer Name der ganzen Liste darauf endet: „Linde (Sommer)“ macht aus „Linde“ keine Sommerlinde.
function _gsHeisstSo(sp, name) {
  var klein = function (x) { return String(x || '').toLowerCase().trim(); }, n = klein(name), lat = _gsNormLat(sp.lat || ''), gruppe = _gsArtGruppe(sp, sp.lat);
  if (!n) return false;
  if (gruppe.some(function (x) { return klein(x.name) === n; }) || """+Z('heisstsyn',"_gsSynZiele((window.GS_SYNONYMS || {})[_gsSearchNorm(name)]).some(function (z) { return z.indexOf(' ') > 0 && _gsSearchNorm(sp.lat).indexOf(z) === 0; })","false")+""") return true;
"""+Z('schraeg',"  return gruppe.some(function (x) { return String(x.name || '').split('/').some(function (y) { return klein(y) === n; }); }) && "+Z('schraeggattung',"""!DB.some(function (x) {
    var l = _gsNormLat((x && x.lat) || ''), w = ' ' + klein(x && x.name).replace(/[()\\/,-]/g, ' ') + ' ';
    return l !== lat && l.split(' ')[0] === lat.split(' ')[0] && w.indexOf(' ' + n + ' ') >= 0;
  })""","true")+Z('klammer'," ||\n    gruppe.some(function (x) { return String(x.name || '').split(/[()\\/]/).some(function (y) { return klein(y) === n; }); }) && "+Z('klammergeteilt',"!_gsNameGeteilt(n, sp.lat)","true"))+";\n","  return false;\n")+"""}
// Heisst noch eine andere Art der Liste so, oder endet ihr Name darauf? „Gurke“ steckt in „Salatgurke“. Ein Latein aus einem Lesefehler ist keine andere Art: „Galanthus vernum“ kennt GBIF nicht,
// „Helianthus Dahlia variabilis“ sind zwei Gattungen.
function _gsLatGilt(x) { return """+Z('unbelegt',"!_gsNameUnbelegt(x) && !(_gsLatTeile(x.lat) || {}).artGross","true")+"""; }
function _gsNameGeteilt(name, lat) {
  var glatt = function (x) { return ' ' + String(x || '').toLowerCase().replace(/[()\\/,-]/g, ' ').trim() + ' '; }, n = glatt(name).slice(1), a = _gsLatArt(lat);
  return DB.some(function (x) { return _gsListenEintrag(x) && x.name && glatt(x.name).indexOf(n) >= 0 && _gsLatArt(x.lat) !== a && _gsLatGilt(x); });
}
// Das Latein der einzigen Art, die in der Liste so heisst, sonst ''
function _gsNameEinzig(name) {
  var n = String(name || '').toLowerCase().trim(), x = DB.find(function (s) { return _gsListenEintrag(s) && s.lat && String(s.name || '').toLowerCase().trim() === n && _gsLatGilt(s); });
  return x && !_gsNameGeteilt(n, x.lat) ? x.lat : '';
}
function _gsFundIstArt(sp, lat, name) {
  if (!sp) return '';
  var w = _gsLatWort(lat), v = _gsLatWort(sp.lat), a = w.split(' '), b = v.split(' ');
  if (w && w === v) return 'gleich';
"""+Z('ungeprueft',"  if (sp._unverified) return '';\n")+"""  if (a[1] && _gsLatArt(w) === _gsLatArt(v)) return 'umbenannt';
"""+Z('gruppe',"  if (a[0] && a[0] === b[0] && (!b[1] || b[1] === 'hybrida' || /[×x]\\s*hybrid/i.test(sp.lat))) return 'gruppe';\n")+"""  // „Löwenzahn (Asteraceae)“: Die Familie widerspricht dem Eintrag nicht, wenn sie seine ist oder er keine nennt
  if (!a[1]) return (!w || a[0] === b[0]"""+Z('familie'," || (/aceae$/.test(w) && (!sp.fam || String(sp.fam).toLowerCase().indexOf(w) >= 0))")+""") && """+Z('namensgleich',"_gsHeisstSo(sp, name)","true")+""" ? 'name' : '';
  return b[1] && _gsUmbenannt(w, v, true) ? 'umbenannt' : '';
}
window._gsFundIstArt = _gsFundIstArt;
// Zu welchem Eintrag der Liste führt dieser Fund? `t` ist der Treffer, von dem die Warnungen kommen (gsMatchScanToDb). Ist er es nicht, kann die Liste die Art trotzdem führen: „Korbmarante (Calathea zebrina)“
// landet über den Zweitnamen bei einer anderen Calathea, „Mausohr (Pilosella officinarum)“ nirgends. Ein geprüfter Eintrag geht einem ungeprüften derselben Art vor: „Pirus communis“ steht unter „Eberesche“, Pyrus communis ist der Birnbaum.
function _gsFundListe(lat, name, t) {
  var da = _gsFundIstArt(t, lat, name), w = _gsLatWort(lat), z = _gsLatZeile(w);
  if ((da"""+Z('geprueftvor'," && (!t._unverified"+Z('listeeigen'," || t._eigen")+")")+""") || w.indexOf(' ') < 0) return da ? t : null;   // neben einer Community-Art führt die Erkennung zur gelernten, wenn diese warnt
  var idx = _gsLatIndex(), passt = function (x) { return _gsListenEintrag(x) && !!_gsFundIstArt(x, lat, name); };
  var alle = [z && z.k, w, _gsNormLat(lat)]"""+Z('schreibweise',".concat(_gsFormKeys(z ? z.w : w))")+""".reduce(function (g, k) { return g.concat(idx[k] || []); }, []).filter(passt);
  var g = """+Z('eigener','alle',"[]")+""".filter(function (x) { return !x._unverified; });
  if (!g.length) g = """+Z('eigener','alle',"[]")+""";
  return g.length ? _gsVorsichtigste(_gsArtGruppe(g[0], lat).filter(passt)) || g[0] : da ? t : null;
}
// Was ein Eintrag der Liste an Text warnt: seine Warnung, dazu die gepflegte Verwechslung, wenn sie eine Gefahr nennt. '' bei einer Entwarnung („Keine bekannten Risiken“).
function _gsGefahrText(x) { return /giftig|tödlich|lebensgef/i.test(String(x || '').replace(/(?:un|nicht |schwach |kaum )giftig/gi, '')); }
function _gsWarnText(sp) {
  var fremd = """+Z('fremdtext',"!!(sp && (sp._community || sp._eigen))","false")+""", a = sp && (fremd || !sp._unverified) ? _gsArtAnzeige(sp) || sp : {};   // was die Community oder die KI zu einer Art schrieb, hat niemand geprüft, eine Warnung ist es trotzdem
  return [a.warning, !a._lookalike_tpl && _gsGefahrText(a.lookalike) ? a.lookalike : ''].filter(function (x) { return x && ("""+Z('fremdentwarnung',"fremd ? !_gsScanKiEntwarnung(x) : ")+"""_gsWarnungEcht(x)); }).join(' · ').trim();
}
function _gsWarnSatz(sp, text) { return """+Z('fremdsatz',"sp._unverified ? _gsSatz('Unter „{1}“ warnt ein ungeprüfter Eintrag: {2}', sp.name, text) : ")+"""_gsSatz('Unter „{1}“ warnt unsere Liste: {2}', sp.name, text); }
// Wie laut warnt ein Eintrag? Seine Stufe, sonst 3 für „giftig“ ohne Zahl. Darunter zwei Vorbehalte, die einem harmlosen Eintrag vorgehen: 0.45, wenn sein Text eine Gefahr nennt („LEBENSGEFAHR: Verwechslung mit Herbstzeitlose“), und 0.4 für „Noch nicht geprüft“.
function _gsKarteiStufe(sp) {
  var a = sp ? _gsArtAnzeige(sp) || sp : {}, n = Number(a.tox) || 0;
  return n >= 0.5 ? n : a.toxic ? 3 : """+Z('textstufe',"_gsGefahrText(_gsWarnText(sp)) ? 0.45 : ")+"""sp && _gsArtOffen(sp) ? 0.4 : 0;
}
// Was die KI zu diesem Fund als Warnung schrieb. Hat die Person eine andere Möglichkeit angetippt, steht dort der Text der Liste oder der App, und er bleibt auch, wenn sie zur ersten Antwort zurückgeht: Was die KI schrieb, liegt dann in `ki_warnung`.
var _gsListenTexte = null;
function _gsFundKiText(x, feld) {
  var w = String((x && ("""+Z('kizurueck',"(!feld && x.ki_warnung) || ")+"""x[feld || 'warning'])) || '');
  if (!w"""+Z('kigeaendert'," || x.geaendert || x._geaendert")+""" || _gsScanKiEntwarnung(w)"""+Z('bekanntweg'," || _gsScanKiEntwarnung(w.replace(/ bekannt[.!\\s]*$/i, ''))")+""") return '';   // auch „Keine giftigen Doppelgänger bekannt“
"""+Z('eigenersatz',"""  if (w === GS_SCAN_UNGEPRUEFT_TEXT) return '';
  if (!_gsListenTexte) { _gsListenTexte = Object.create(null); DB.forEach(function (s) { if (_gsListenEintrag(s) && !s._community) [s.warning, s.lookalike].forEach(function (y) { if (y) _gsListenTexte[y] = 1; }); }); }
  if (_gsListenTexte[w]) return '';
""")+"""  return w;
}
// Wie stark warnt die KI bei diesem Fund (`tox`, `toxic` und `warning`, wie im Verlauf und in den gelernten Arten)? „giftig“ ohne Zahl zählt wie überall als 3, eine Warnung nur als Text
// wie bei einem Eintrag der Liste (0.45).
function _gsFundKi(x) {
  var s = _gsScanKiStufe(x && x.tox);
  return s.n || (s.giftig || (x && x.toxic === true) ? 3 : 0)"""+Z('kitext'," || (_gsFundKiText(x) ? 0.45 : 0)")+""";
}
// Dasselbe für ein Scan-Ergebnis, das andere Feldnamen trägt
function _gsFundKiErg(r) { return _gsFundKi({ tox: r.toxicity, toxic: r.toxic, warning: """+Z('kitextergebnis',"r.warning","''")+""", geaendert: r._geaendert }); }
// Wer heisst wie der Fund? Meist der Treffer der Erkennung (`t`). Steht der alte Name aber selbst als ungeprüfter Eintrag da („Valeriana olitoria“), fragt sie den deutschen Namen nie, und „Herbstzeitlose“ daneben
// zählt erst hier — ausser er steckt im Namen des Eintrags, für den der Fund gelten soll (`z`): „Storchschnabel“ widerspricht dem Wald-Storchschnabel nicht.
function _gsFundVetter(name, lat, t, z) {
  if ("""+Z('vettername',"!z || z === t || !t || !t._unverified || _gsNormLat(t.lat) !== _gsNormLat(lat)","true")+""") return t;
  var n = _gsKarteiArt({ name: name, lat: '' }), w = _gsNorm(name);
  if (!n || !_gsListenEintrag(n) || _gsNormLat(n.lat) === _gsNormLat(z.lat) || _gsKarteiStufe(n) <= _gsKarteiStufe(t)) return t;
  return """+Z('vetterkurz',"_gsArtGruppe(z, z.lat).some(function (x) { return String(x.name || '').split(/[()\\/]/).some(function (y) { return (' ' + _gsNorm(y)).slice(-w.length) === w; }); }) ? t : ")+"""n;
}
// Führt nur die Tabelle oder ein Zweitname hierher, steht der Eintrag für den Fund, solange nichts lauter warnt als er: weder eine Art, die heisst wie der Fund („Gifthäubling“, Pholiota mutabilis: das
// Stockschwämmchen), noch die KI (`ki`). Sonst bleibt der Fund, was er ohne die Tabelle wäre: eine eigene Art mit ihrer Warnung. Hinter einer Karte, die warnt, stand sonst eine Seite mit „Ungiftig“.
function _gsFundLauter(z, lat, name, t, ki) {
  var w = _gsLatWort(lat), klein = function (x) { return String(x || '').toLowerCase().trim(); }, seine = function (x) { return !!x && _gsNormLat(x.lat) === _gsNormLat(z.lat); };
  if (lat && _gsNormLat(lat) === _gsNormLat(z.lat)) return false;   // genau dieses Binomen, ohne „cf.“ und ohne Tabelle
  if (seine(t) && (w.indexOf(' ') > 0 || _gsArtGruppe(z, z.lat).some(function (x) { return klein(x.name) === klein(name); }))) return false;   // die Erkennung führt selbst hierher
  var v = _gsFundVetter(name, lat, t, z), laut = Math.max("""+Z('lautname',"v && !seine(v) ? _gsKarteiStufe(v) : 0","0")+""", """+Z('lautki',"ki || 0","0")+""");
  return laut > 0.4 && laut > _gsKarteiStufe(z);
}
function _gsFundEintrag(lat, name, t, ki, z) {
  z = z || _gsFundListe(lat, name, t);
  return !z || !_gsFundLauter(z, lat, name, t, ki) ? z : """+Z('ohnetafel',"t && lat && _gsNormLat(t.lat) === _gsNormLat(lat) ? t : null","null")+""";   // ohne die Tabelle: ein Eintrag mit genau diesem Binomen, auch ein ungeprüfter
}
window._gsFundEintrag = _gsFundEintrag;
// Die Art hinter „aff.“ darf warnen (Amanita aff. phalloides), nennen darf sie den Fund nicht.
function _gsAffArt(name, lat, t) { return """+Z('affwarnt',"t || (GS_AFF.test(String(lat || '')) ? _gsFundListe(String(lat).replace(GS_AFF, '$1 '), name, null) : null)","t")+"""; }
// Zwei Angaben, die einander widersprechen, sind zwei Arten, auch unter demselben deutschen Namen („Palme“: Phoenix canariensis und Butia odorata). Nennt eine nur die Gattung, widerspricht sie deren Arten nicht,
// wohl aber einer anderen Gattung und ihrer Familie.
function _gsZweiArten(x, y) {
  var a = _gsLatArt(x), b = _gsLatArt(y);
  if (!a || !b || a === b) return false;
  if (a.indexOf(' ') < 0 || b.indexOf(' ') < 0) return """+Z('zweigattung',"a.split(' ')[0] !== b.split(' ')[0]","false")+""";
  return """+Z('umbenannteigen',"!_gsUmbenannt(x, y, [x, y].some(function (l) { return (_gsLatIndex()[_gsNormLat(l)] || []).some(_gsListenEintrag); }))","true")+""";
}
// Derselbe deutsche Name: Ist `s` schon die Art, die hier gelernt würde?
function _gsNameDeckt(s, a) { return !_gsZweiArten(s.lat, a.lat) || !!_gsFundIstArt(s, a.lat, a.name); }
// Der geprüfte Eintrag, der nur den deutschen Namen teilt: Er heisst hier bei seinem Latein, nie „Vollständiger Eintrag“ zum Fund. Mit `satz` heisst der Knopf anders (die Art zu einer Form), mit `karte` nimmt die Seite die Warnung dieser Karte mit.
function _gsNamensvetterKnopf(sp, vorher, satz, karte) {
  return !sp || (sp._unverified && !satz"""+Z('fremdknopf'," && !_gsWarnText(sp)")+""") ? '' : '<button type="button" class="sr2-cta sr2-cta-secondary" style="width:100%;min-height:46px;margin-top:8px" onclick="' + vorher + 'openDetail(\\'' + _gsOcStr(sp.id) + '\\'' + (karte ? ',\\'' + _gsOcStr(karte) + '\\'' : '') + ')">📖 ' +
    escHtml(satz || _gsSatz('In der Liste unter „{1}“: {2}', sp.name, sp.lat || '–')) + '</button>';
}
""")
# ── eine Regel für „derselbe Artname“, bisher stand sie nur in der Bildprüfung
ers('_',"""  var stamm = function (x) {
    var s = x.replace(/y/g, 'i').replace(/ii\\b/g, 'i').replace(/[ao]e/g, 'e'), k = s.replace(/(?:us|um|is|a|e)$/, '');
    return k.length > 2 ? k : s;
  };
  if (w.length === 2) {
    if (stamm(w[1]) === stamm(b[1])) return true;""","""  if (w.length === 2) {
    if (_gsArtnameStamm(w[1]) === _gsArtnameStamm(b[1])) return true;""")
ers('idxproto',"  if (_gsLatIdx && _gsLatIdxN === DB.length) return _gsLatIdx;\n  var m = {};\n","  if (_gsLatIdx && _gsLatIdxN === DB.length) return _gsLatIdx;\n  var m = Object.create(null);   // v33.NEUZ: „constructor sp.“ ist ein Name aus fremder Hand wie jeder andere\n")
ers('eigenersatz',"  try { _gsLatIdx = null; _gsLatIdxN = -1; } catch (_) {}\n","  try { _gsLatIdx = null; _gsLatIdxN = -1; } catch (_) {}\n  try { _gsListenTexte = null; } catch (_) {}\n")
