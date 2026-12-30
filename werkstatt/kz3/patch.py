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
# ── 4 · Ergebniskarte: Eintrag, Garten, Foto
ers('_',"  var _dbMatch = DB ? gsMatchScanToDb(r.name, r.latin) : null;\n","  var _dbMatch = DB ? gsMatchScanToDb(r.name, r.latin) : null, _dieArt = _gsFundEintrag(r.latin, r.name, _dbMatch, _gsFundKiErg(r));   // v33.NEUZ: Warnungen von _dbMatch, Verweise nur zum Eintrag DIESER Art\n")
ers('eintrag',"""    (_dbMatch ? '<button type="button" class="sr2-cta sr2-cta-primary" onclick="openDetail(\\'' + _gsOcStr(_dbMatch.id) +""","""    (_dieArt ? '<button type="button" class="sr2-cta sr2-cta-primary" onclick="openDetail(\\'' + _gsOcStr(_dieArt.id) +""")
ers('vetter',"""onclick="gsShowScanSteckbrief()">📋 ' + escHtml(_gsSatz('KI-Antwort')) + '</button>') + '</div>';""","""onclick="gsShowScanSteckbrief()">📋 ' + escHtml(_gsSatz('KI-Antwort')) + '</button>' + _gsNamensvetterKnopf(_dbMatch || _gsFundListe(r.latin, r.name, null), '')) + '</div>';""")
ers('garten',"    (_pflanze ? '' : dbSp ? '<button type=\"button\" class=\"sr2-zeile\" onclick=\"gsAddSpeciesToGarden(\\'' + _gsOcStr(dbSp.id) +","    (_pflanze ? '' : _dieArt ? '<button type=\"button\" class=\"sr2-zeile\" onclick=\"gsAddSpeciesToGarden(\\'' + _gsOcStr(_dieArt.id) +")
ers('foto',"    if (_dbMatch && conf >= 80 && window._gsLastScanB64","    if (_dieArt && conf >= 80 && window._gsLastScanB64")
ers('foto',"onclick=\"gsContributeScanPhoto(\\'' + _gsOcStr(_dbMatch.id) +","onclick=\"gsContributeScanPhoto(\\'' + _gsOcStr(_dieArt.id) +")
ers('steckbrief',"gsMatchScanToDb(r.name, r.latin) : null; if (real && real.id) { openDetail(real.id); return; } } catch(_){}","gsMatchScanToDb(r.name, r.latin) : null; real = _gsFundEintrag(r.latin, r.name, real, _gsFundKiErg(r)); if (real && real.id) { openDetail(real.id); return; } } catch(_){}")
ers('vergleich',"""      return { sp: sp, latin: (sp && sp.lat) || k.art.latin || '', name: k.art.name || '' };
""","""      sp = _gsFundEintrag(k.art.latin, k.art.name, sp);   // v33.NEUZ: neben der Gartenrose stand das Bild einer Wildrose
      return { sp: sp, latin: (sp && _gsFundIstArt(sp, k.art.latin, k.art.name) !== 'gruppe' && sp.lat) || k.art.latin || '', name: k.art.name || '' };
""")
# ── 5 · Die gespeicherte Scan-Ansicht: genau drei Zeilen (Ja der Koordination, 25.12.2026). Giftzeile, „Essbar“ und alles andere bleibt. Das Bild lädt der Lader am Ende zu `sp`: Der Rahmen steht nur, wenn `sp` die Art IST
FE="_gsFundEintrag(e.latin, e.name, sp, _gsFundKi(e))"
ers('ansichtbild',"""        (sp ? '<div style="padding:10px 16px 0;"><div style="font-size:var(--fs-sm);font-weight:700;color:var(--muted);margin-bottom:5px;">📷 '""","""        (sp && """+FE+""" === sp ? '<div style="padding:10px 16px 0;"><div style="font-size:var(--fs-sm);font-weight:700;color:var(--muted);margin-bottom:5px;">📷 '""")
ers('ansichtdb',"""            (sp ? '<button onclick="closeScanDetail();closeScanHistory();openDetail(\\'' + _gsOcStr(sp.id) +""","""            ("""+FE+""" ? '<button onclick="closeScanDetail();closeScanHistory();openDetail(\\'' + _gsOcStr("""+FE+""".id) +""")
ers('ansichtgarten',"""          (sp ? '<button onclick="closeScanDetail();if(typeof closeScanHistory===\\'function\\')closeScanHistory();if(typeof gsAddSpeciesToGarden===\\'function\\')gsAddSpeciesToGarden(\\'' + _gsOcStr(sp.id) +""","""          ("""+FE+""" ? '<button onclick="closeScanDetail();if(typeof closeScanHistory===\\'function\\')closeScanHistory();if(typeof gsAddSpeciesToGarden===\\'function\\')gsAddSpeciesToGarden(\\'' + _gsOcStr("""+FE+""".id) +""")
# Eine andere Möglichkeit angetippt und zurück: Der Satz der KI war weg, an seiner Stelle stand der der Liste oder der App. Er liegt jetzt daneben; kein bestehender Text ändert sich
ers('kizurueck',"  var kiName = h.ki_name || r._ki_name || h.name || '';\n","  var kiName = h.ki_name || r._ki_name || h.name || '', kiText = h.ki_warnung || (h.geaendert ? '' : h.warning || '');   // v33.NEUZ: Was die KI schrieb, bleibt daneben und zählt wieder, sobald ihre Art dasteht (_gsFundKiText)\n")
ers('kizurueck',"  else { delete h.ki_name; delete h.geaendert; }\n","  else { delete h.ki_name; delete h.geaendert; }\n  if (kiText) h.ki_warnung = kiText;\n")
ers('kirette',"      if (e.warning && !ziel.warning) ziel.warning = e.warning;\n","      if (e.warning && !ziel.warning) ziel.warning = e.warning;\n      if (e.ki_warnung && !ziel.ki_warnung) ziel.ki_warnung = e.ki_warnung;   // v33.NEUZ\n")
# ── 6 · Das Fenster eines Scans (hierhin führt eine Karte ohne Art der Liste)
ers('_',"""  var dbMatch = _gsVerlaufArt(item);
  var eigenMatch = dbMatch ? null : _gsEigeneArtZu(item.name, item.lat != null ? item.lat : item.latin);   // Nachlese N2
""","""  var latein = item.lat != null ? item.lat : item.latin, ort = _gsKarteiOrt(item.name, latein, _gsFundKiTafel(all)(item.name, latein)), woher = karte || ort;   // v33.NEUZ: derselbe deutsche Name allein ist nicht dieselbe Art
  var dbMatch = """+Z('verlauf',"ort.sp","_gsVerlaufArt(item)")+""", eigenMatch = dbMatch ? null : ort.eigen;   // Nachlese N2
  // Was auf der Karte warnt, steht auch in diesem Fenster. Vorher führte „☠️ Tödlich giftig“ (Eisenhut, eine Art ausserhalb der Liste) hierher, und hier stand kein Wort davon.
  // Gleiches gilt für den Warntext des Namensvetters und für eine Form, die unsere Liste nicht führt: Der Knopf zur essbaren Mandel stand unter der Bittermandel.
  var nurArt = """+Z('fensterform',"dbMatch && ort.form ? _gsScanNurArt({ latin: latein }, dbMatch) : ''","''")+""", laut = """+Z('fensterlaut',"_gsKarteiLaut(woher)","false")+""", zweit = !!dbMatch && _gsNormLat(latein || '') !== _gsNormLat(dbMatch.lat), schl = """+Z('fensterschluessel',"woher.key","''")+""";
  // Führt nur ein Zweitname zum Eintrag, steht auf dessen Seite nichts von dem, was die KI und der deutsche Name dazu warnen
  var vetter = laut ? woher.nur : dbMatch ? ("""+Z('fensterzweit',"zweit && _gsWarnText(ort.nur) ? ort.nur : null","null")+""") : ort.nur || (karte && karte.nur) || null;
  var marke = _gsKarteiMarke("""+Z('fensterkarte',"karte || ")+"""Object.assign({}, ort, { ki: _gsFundKi(item) })), warner = vetter || (nurArt ? dbMatch : null), warnung = """+Z('fenstertext',"_gsWarnText(warner)","''")+""";
  var notruf = """+Z('fenster145',"marke && marke.rang >= 1 && !/145/.test(warnung) ? ((window.gsI18n && gsI18n.t) ? gsI18n.t : function (k, f) { return f; })('tox_warn_default', 'Nicht essen. Bei Vergiftung: Tox Info Suisse 145') : ''","''")+""";
  var kiText = """+Z('fensterkitext',"(!dbMatch"+Z('fensterkioffen'," || nurArt || _gsArtOffen(dbMatch)")+Z('fensterkizweit'," || zweit")+") ? _gsFundKiText(item) : ''","''")+""";   // was die KI bei diesem Scan schrieb, wenn kein geprüfter Eintrag mit genau diesem Namen für ihn steht
""")
ers('_',"  if (g && g.uid) gsScanHistoryOpen(g.uid);\n","  if (g && g.uid) gsScanHistoryOpen(g.uid, g);   // v33.NEUZ: Das Fenster zeigt dieselbe Warnung wie die Karte\n")
ers('_',"function gsScanHistoryOpen(uidOrIdx) {\n","function gsScanHistoryOpen(uidOrIdx, karte) {\n")
ers('fenstermarke',"      time: _gsScanZeit(h) || '',   // v33.33: EIN Leser fuer drei Zeitfelder\n","      time: _gsScanZeit(h) || '',   // v33.33: EIN Leser fuer drei Zeitfelder\n      tox: h.tox, toxic: h.toxic"+Z('fensterwort',", warning: h.warning, ki_warnung: h.ki_warnung, geaendert: h.geaendert")+",   // v33.NEUZ: für die Warnung im Scan-Fenster\n")
ers('fenstermarke',"      time: c.ts || c.scannedAt || c.timestamp || '',\n      emoji: c.emoji || '🔬',\n      thumb:","      time: c.ts || c.scannedAt || c.timestamp || '',\n      tox: c.tox, toxic: c.toxic"+Z('fensterwort',", warning: c.warning")+",\n      emoji: c.emoji || '🔬',\n      thumb:")
ers('_',"""  var actions = '';
  if (dbMatch) {
    actions = '<button onclick="closeScanDetail();closeScanHistoryFull();setTimeout(""","""  var actions = '';
  if (nurArt) {
    actions = '<div style="flex:1;padding:13px;background:var(--surface2);border:1.5px dashed var(--border);border-radius:var(--r-md);font-size:var(--fs-sm);color:var(--text2);text-align:center;line-height:1.45;">🧬 ' +
      _gsSatzZwei('Unsere Artenliste führt die Art, aber nicht „{1}“. Ihre Angaben gelten für die Art — für „{1}“ sind sie nicht geprüft.', escHtml(nurArt)).text + '</div>';
  } else if (dbMatch && laut) actions = _gsNamensvetterKnopf(dbMatch, 'closeScanDetail();closeScanHistoryFull();', '', schl);   // zwei Arten, beide mit ihrem Latein
  else if (dbMatch) {
    actions = '<button onclick="closeScanDetail();closeScanHistoryFull();setTimeout(""")
ers('_',"""setTimeout(function(){openDetail(\\'' + _gsOcStr(dbMatch.id) + '\\');},200);""","""setTimeout(function(){openDetail(\\'' + _gsOcStr(dbMatch.id) + '\\',\\'' + _gsOcStr(schl) + '\\');},200);""")
ers('_',"""setTimeout(function(){openDetail(\\'' + _gsOcStr(eigenMatch.id) + '\\');},200);""","""setTimeout(function(){openDetail(\\'' + _gsOcStr(eigenMatch.id) + '\\',\\'' + _gsOcStr(schl) + '\\');},200);""")
ers('fensterliste',"""  } else {
    // SCANNER-6: nur, was die App weiss. „Dein Scan wurde automatisch zur Prüfung vorgeschlagen"
""","""  } else if (ort.liste) actions = _gsNamensvetterKnopf(ort.liste, 'closeScanDetail();closeScanHistoryFull();', '', schl);   // die Liste führt die Art, warnt aber leiser: kein „steht nicht in unserer Artenliste“
  else {
    // SCANNER-6: nur, was die App weiss. „Dein Scan wurde automatisch zur Prüfung vorgeschlagen"
""")
ers('fenstermarke',"""(typeof escHtml==='function'?escHtml(item.lat):item.lat) + '</div>' : '') +
          '</div>' +
          '<button onclick="closeScanDetail()" style="background:var(--surface2);border:none;width:34px;""","""(typeof escHtml==='function'?escHtml(item.lat):item.lat) + '</div>' : '') +
            (marke ? '<span class="gs-kk-marke" style="display:inline-block;background:' + marke.bg + ';color:' + marke.color + '">' + marke.sym + ' ' + escHtml(_gsToxWort(marke)) + '</span>' : '') +
          '</div>' +
          '<button onclick="closeScanDetail()" style="background:var(--surface2);border:none;width:34px;""")
ers('_',"""          '</div>' +
        '</div>' +
        (item.category ? '<div style="display:inline-block;padding:5px 11px;background:var(--bg-success-soft)""","""          '</div>' +
        '</div>' +
        (warnung || notruf || kiText ? '<div style="margin-bottom:14px;padding:10px 12px;border-radius:var(--r-md);background:var(--bg-danger-soft);color:var(--c-danger-d);font-size:var(--fs-sm);line-height:1.5;">⚠️ ' + [warnung ? escHtml(_gsWarnSatz(warner, warnung)) : '', kiText ? '<b>' + _gsSatzHtml('Hinweis der KI · nicht geprüft:') + '</b> ' + escHtml(kiText) : '', escHtml(notruf)].filter(Boolean).join('<br>') + '</div>' : '') +
        (item.category ? '<div style="display:inline-block;padding:5px 11px;background:var(--bg-success-soft)""")
ers('vetterfenster',"""        '<div style="display:flex;gap:8px;">' + actions + '</div>' +
      '</div>' +
    '</div>';

  var wrap = document.createElement('div');
  wrap.id = 'scan-detail-modal';
""","""        '<div style="display:flex;gap:8px;">' + actions + '</div>' +
        (nurArt ? _gsNamensvetterKnopf(dbMatch, 'closeScanDetail();closeScanHistoryFull();', _gsSatz('Die Art in der Liste: {1}', dbMatch.lat), schl) : _gsNamensvetterKnopf(vetter, 'closeScanDetail();closeScanHistoryFull();', '', schl)) +
      '</div>' +
    '</div>';

  var wrap = document.createElement('div');
  wrap.id = 'scan-detail-modal';
""")
# ── 7 · Wahl einer Alternative und Korrektur: Beschreibung, Standort und Latein nur von DIESER Art
NUTZ=re.search(r"\n    (if \(db\.uses[^\n]*\n)",h).group(1)   # seit v33.172 mit der Bedingung _gsScanNurArt
ers('korrektur',"""  if (db) {
    if (!neu.latin && db.lat) neu.latin = db.lat;
    neu.category = db.cat || neu.category;
    neu.family = db.fam || undefined;
    if (db.desc) neu.description = db.desc;
    if (db.habitat) neu.habitat = db.habitat;
    if (db.season) neu.season = db.season;
    """+NUTZ,"""  if (db) {
    neu.category = db.cat || neu.category;
    var _seine = _gsFundEintrag(neu.latin, neu.name, db);
    if (_seine) {   // v33.NEUZ: Wer „Rose“ eintippt, meint nicht Rosa elliptica. Die Warnungen unten gelten trotzdem.
      if (!neu.latin && _seine.lat) neu.latin = _seine.lat;
      neu.family = _seine.fam || undefined;
      if (_seine.desc) neu.description = _seine.desc;
      if (_seine.habitat) neu.habitat = _seine.habitat;
      if (_seine.season) neu.season = _seine.season;
      """+NUTZ.replace('db','_seine')+"""    }"""+Z('korrekturname',""" else if (!neu.latin) neu.latin = _gsNameEinzig(neu.name);   // „Winterling“ führt die Liste nur ungeprüft, aber nur eine Art heisst so
""","\n"))
# ── 8 · Lernen
def FN(t): return "_gsFundEintrag(a.lat, a.name, "+Z('lerntreffer',t,'null')+", ki)"   # dieselbe Antwort wie die Karte: Was in der Liste steht, wird nicht gelernt
ers('schonda',"""    if (!((binom && _gsNormLat(s.lat || '') === k) || (n && String(s.name || '').toLowerCase().trim() === n))) continue;
    if (s._community && !s._eigen && warnt) continue;
    return s;
  }
  return null;
}
window._gsArtSchonDa = _gsArtSchonDa;
""","""    if (s._community && !s._eigen && warnt) continue;
    if (s._eigen ? q.indexOf(' ') > 0 && _gsLatArt(s.lat) === q : binom && _gsNormLat(s.lat || '') === k) return s;
    if (!nachName && n && String(s.name || '').toLowerCase().trim() === n && _gsNameDeckt(s, a)"""+Z('lernlaut'," && (s._eigen || !_gsFundLauter(s, a.lat, a.name, t, ki))")+""") nachName = s;   // v33.NEUZ
  }
  return nachName;
}
window._gsArtSchonDa = _gsArtSchonDa;
""")
ers('schonda',"  var binom = !!(k && k.indexOf(' ') > 0), warnt = _gsEigeneArtWarnt(a);\n","  var binom = !!(k && k.indexOf(' ') > 0), warnt = _gsEigeneArtWarnt(a), q = _gsLatArt(a.lat), nachName = null;\n"+"  var t = gsMatchScanToDb(a.name, a.lat), ki = _gsFundKi(a);\n"+Z('schoninliste',"  var liste = "+FN('t')+";   // v33.NEUZ: dieselbe Antwort wie die Karte\n  if (liste"+Z('lerncommunity'," && !(liste._community && warnt)")+") return liste;\n"))
ers('lader',"        if (n && !nam[n]) nam[n] = sp;\n      };\n","        if (n) (nam[n] = nam[n] || []).push(sp);\n      };\n      // v33.NEUZ: Unter „Rose“ stehen Rosa elliptica und die Gartenrose. Derselbe Name zählt nur, wenn er dieselbe Art meint\n      var unter = function (nam, n, a) { return ((n && nam[n]) || []).find(function (s) { return _gsNameDeckt(s, a); }) || null; };\n")
ers('lader',"        var k = nl(a), n = nn(a), binom = !!(k && k.indexOf(' ') > 0);\n        var da = (binom && latEigen[k]) || (n && nameEigen[n]) || null;   // dieselbe Art zweimal in den eigenen Ablagen\n","        var k = nl(a), n = nn(a), binom = !!(k && k.indexOf(' ') > 0), q = _gsLatArt(a.lat);\n        var da = (q.indexOf(' ') > 0 && latEigen[q]) || unter(nameEigen, n, a);   // dieselbe Art zweimal in den eigenen Ablagen\n")
ers('lader',"          da = (binom && latDa[k]) || (n && nameDa[n]) || null;\n","          var t = _gsListenTreffer(a, nListe), ki = _gsFundKi(roh);\n          da = "+Z('schoninliste',FN('t')+" || ")+"(binom && latDa[k]) || unter(nameDa, n, a);\n"+Z('lernlaut',"          if (da && _gsFundLauter(da, a.lat, a.name, t, ki)) da = null;   // nur ein alter Name führt hierher, und die KI oder der Namensvetter warnt lauter: Sie bleibt eine eigene Art mit ihrer Warnung\n"))
ers('lader',"        neu.push(a); merke(a, latEigen, nameEigen); erg.geladen++;\n","        neu.push(a); if (q.indexOf(' ') > 0) latEigen[q] = a; if (n) (nameEigen[n] = nameEigen[n] || []).push(a); erg.geladen++;\n")
# Heisst sie wie eine giftige Art der Liste, gilt deren Warnung auch auf ihrer Seite
ers('_',"        neu.push(a); "+("merke(a, latEigen, nameEigen); erg" if 'lader' in OHNE else "if (q.indexOf"),Z('vetterstufe',"        vetterAn(a, a);\n")+"        neu.push(a); "+("merke(a, latEigen, nameEigen); erg" if 'lader' in OHNE else "if (q.indexOf"))
ers('_',"      var nimm = function (roh, quelle) {\n        var a = _gsEigeneArt(roh, quelle);\n","""      // Heisst sie wie eine andere Art der Liste (`von` ist sie selbst oder ein zweiter Name für sie), gilt deren Warnung auch auf ihrer Seite: die Stufe, oder der Text („LEBENSGEFAHR: Verwechslung mit Herbstzeitlose“)
      var vetterRang = Object.create(null), vetterAn = function (ziel, von) {
        var vet = _gsAffArt(von.name, von.lat, _gsListenTreffer(von, nListe)), r = _gsKarteiStufe(vet), s = Math.round(r);
        if (r > 0.4 && r > (vetterRang[ziel.id] || 0)) { vetterRang[ziel.id] = r; ziel._vetter = vet.id; if (s >= 1 && s >= (ziel.tox || 0)) { ziel.tox = s; ziel._vetterStufe = true; } }
      };
      var nimm = function (roh, quelle) {
        var a = _gsEigeneArt(roh, quelle);
""")
ers('zweitname',"          erg.doppelt++;\n","          if (da._eigen) {   // Der Name, der hier wegfällt, oder die zweite Antwort der KI kann das sein, was warnt\n            vetterAn(da, a);\n            if (a.tox > (da.tox || 0)) { da.tox = da.ki_tox = a.tox; delete da._vetterStufe; } if (a.toxic === true) da.toxic = true;\n            if (!da.warning && a.warning) da.warning = a.warning;\n          }\n          erg.doppelt++;\n")
ers('merkweg',"    if (opts && opts.niemand) _gsEigeneSitzung = [];\n","    if (opts && opts.niemand) { _gsEigeneSitzung = []; _gsTrefferMerk = Object.create(null); }\n")
ers('_',"function gsEigeneArtenLaden(anlass, opts) {\n","""// v33.NEUZ: Wen nimmt die Erkennung zu einer gelernten Art? Ist es die Art selbst, wird sie nicht gelernt. Heisst sie nur gleich wie eine giftige („Blauer Eisenhut“, Aconitum carmichaelii), warnt ihre Karte,
// und ihre Seite auch; eine Entwarnung kommt nie von dort. Zu suchen kostet Millisekunden: einmal je Name, solange die Liste (`n` Einträge) dieselbe ist.
var _gsTrefferMerk = Object.create(null), _gsTrefferMerkN = -1, _gsTrefferWort = null;
// Bei einem fremden Namen geht gsMatchScanToDb die ganze Liste durch (4 ms), und beim Start fragt jede gelernte Art. Ob es etwas finden kann, sagt ein Verzeichnis aller Namen und Namensteile.
function _gsTrefferMoeglich(a) {
  var klein = function (x) { return '=' + String(x || '').toLowerCase().trim(); }, teile = function (x) { return String(x || '').split(/[\\/,()]+/).map(function (y) { return _gsNorm(y); }).filter(function (y) { return y && y.length >= 5; }); };
  if (!_gsTrefferWort) { _gsTrefferWort = Object.create(null); DB.forEach(function (s) { if (_gsListenEintrag(s) && s.name) teile(s.name).concat(klein(s.name)).forEach(function (w) { _gsTrefferWort[w] = 1; }); }); }
  return !!(_gsTrefferWort[klein(a.name)] || (_gsLatIndex()[_gsNormLat(a.lat)] || []).some(_gsListenEintrag) || teile(a.name).some(function (w) { return _gsTrefferWort[w]; }) || _gsSynZiele((window.GS_SYNONYMS || {})[_gsSearchNorm(a.name)]).length);
}
function _gsListenTreffer(a, n) {
  var k = a.name + '|' + (a.lat || ''), t;
  if (_gsTrefferMerkN !== n) { _gsTrefferMerk = Object.create(null); _gsTrefferMerkN = n; _gsTrefferWort = null; }
  if (_gsTrefferMerk[k] === undefined) {
    t = ("""+Z('verzeichnis','_gsTrefferMoeglich(a) && ')+"""gsMatchScanToDb(a.name, a.lat)) || null;
"""+Z('treffereigen',"""    if (t && t._eigen) t = _gsVorsichtigste(_gsArtGruppe(t, a.lat).filter(_gsListenEintrag)) || null;   // die gelernte Art selbst, neben einer Community-Art: Sie ist nicht ihr eigener Namensvetter
""")+"""    _gsTrefferMerk[k] = t;
  }
  return _gsTrefferMerk[k];
}
function gsEigeneArtenLaden(anlass, opts) {
""")
ers('vettertext',"  if (kiStufe != null && kiStufe >= 1 && kiStufe <= 5) zeilen.push(","  var vet = sp._vetter ? DB.find(function (x) { return x && x.id === sp._vetter; }) : null;   // v33.NEUZ: Die Stufe oben kommt aus der Liste, nicht von der KI\n  if (vet && sp._vetterStufe) zeilen.push(li('⚠️', escHtml(_gsSatz('Die Warnung oben stammt aus unserer Liste, von „{1}“ ({2}). Ob deine Art genauso giftig ist, hat niemand geprüft.', vet.name, vet.lat || '–')) + _gsNamensvetterKnopf(vet, '')));\n  else if (kiStufe != null && kiStufe >= 1 && kiStufe <= 5) zeilen.push(")
ers('schreiber1',"    if (userDb.find(function(s){ return (s.name||'').toLowerCase() === (r.name||'').toLowerCase() && (!s.uid || s.uid === _wer); })) return;\n","    if (userDb.find(function(s){ return (s.name||'').toLowerCase() === (r.name||'').toLowerCase() && (!s.uid || s.uid === _wer) && !_gsZweiArten(s.lat, r.latin); })) return;\n")
ers('schreiber2',"""  var already = DB && DB.find(function(s) {
    return (s.name || '').toLowerCase() === (r.name || '').toLowerCase();
  });
""","""  var already = _gsArtSchonDa(_gsBelegAusScan(r) || { name: r.name, lat: r.latin, tox: null });   // v33.NEUZ: dieselbe Regel wie der Lader
""")
ers('schreiber2',"  if (confirmed.find(function(s){ return s.name === r.name; })) return;\n","  if (confirmed.find(function(s){ return s.name === r.name && !_gsZweiArten(s.lat, r.latin); })) return;\n")
ers('zu',"""  var k = (typeof _gsNormLat === 'function') ? _gsNormLat(lat || '') : '', n = String(name || '').toLowerCase().trim();
  for (var i = 0; i < DB.length; i++) {
    var sp = DB[i];
    if (!sp || !sp._eigen) continue;
    if ((k && k.indexOf(' ') > 0 && _gsNormLat(sp.lat || '') === k) || (n && String(sp.name || '').toLowerCase().trim() === n)) return sp;
  }
  return null;
}
""","""  var k = _gsLatArt(lat), n = String(name || '').toLowerCase().trim(), nachName = null;
  for (var i = 0; i < DB.length; i++) {
    var sp = DB[i];
    if (!sp || !sp._eigen || _gsZweiArten(sp.lat, lat)) continue;
    if (k.indexOf(' ') > 0 && _gsLatArt(sp.lat) === k) return sp;   // das genaue Binomen geht einem anderen Gattungsnamen vor
    if (n && String(sp.name || '').toLowerCase().trim() === n) { """+Z('zuzwei',"if (nachName && k.indexOf(' ') < 0) return null; ")+Z('zugenau',"nachName = nachName || sp;","return sp;")+""" }   // „Palme“ ohne Latein: Zwei gelernte Palmen, und niemand weiss, welche
  }
  return nachName;
}
""")
# ── 9 · Entfernen: nur die eine Art, nicht jede mit demselben deutschen Namen
ers('weg',"    if (!roh || typeof roh !== 'object') return false;\n    var n = _gsArtEingangName(roh.name || '').toLowerCase().trim();   // a946: gefaltet wie der Name in der Liste (sp.name)\n    var l = (typeof _gsNormLat === 'function') ? _gsNormLat(roh.lat || '') : '';\n",
  "    if (!roh || typeof roh !== 'object' || _gsZweiArten(roh.lat, sp.lat)) return false;\n    var n = _gsArtEingangName(roh.name || '').toLowerCase().trim();   // a946: gefaltet wie der Name in der Liste (sp.name)\n    var l = _gsLatArt(roh.lat);\n")
ers('entfernen',"    return !!((n && n === name) || (lk && lk.indexOf(' ') > 0 && l === lk));\n","    if (!((n && n === name) || (lk && lk.indexOf(' ') > 0 && l === lk))) return false;\n    if (_gsLatWort(roh.lat) === _gsLatWort(sp.lat)) return true;\n    // v33.NEUZ: Nur ein alter Name oder der deutsche führt hierher. Steht für diesen Fund eine Art der Liste, ist er ein anderer und bleibt: Wer den Gifthäubling (Pholiota mutabilis) entfernt, behält das Stockschwämmchen\n    var a = _gsEigeneArt(roh, 'scan'), da = a && _gsArtSchonDa(a);\n    return !da || !!da._eigen;\n")
ers('weg',"  var lk = (typeof _gsNormLat === 'function') ? _gsNormLat(sp.lat || '') : '';\n  var trifft = function (roh) {\n","  var lk = _gsLatArt(sp.lat);\n  var trifft = function (roh) {\n")
ers('vergessen',"function _gsEigeneArtVergessen(quelle, name) {\n","function _gsEigeneArtVergessen(quelle, name, lat) {\n")
ers('vergessen',"    return !!(name && _gsArtEingangName((s.roh && s.roh.name) || '') !== _gsArtEingangName(name));   // a946","    return !!(name && (_gsArtEingangName((s.roh && s.roh.name) || '') !== _gsArtEingangName(name) || _gsZweiArten(s.roh && s.roh.lat, lat)));   // a946")
ers('vergessen',"  _gsEigeneArtVergessen(null, sp.name);\n","  _gsEigeneArtVergessen(null, sp.name, sp.lat);\n")
ers('vergessen',"_gsEigeneArtVergessen('scan', e.name || e);","_gsEigeneArtVergessen('scan', e.name || e, e.lat);")
ers('vergessen',"_gsEigeneArtVergessen('scan', x.c.name);","_gsEigeneArtVergessen('scan', x.c.name, x.c.lat);")
ers('mitart',"    var a = liste.find(function (h) { return h && !_gsScanIst(h, k) && _gsScanNameGleich(c, h); });","    var a = liste.find(function (h) { return h && !_gsScanIst(h, k) && _gsScanNameGleich(c, h) && !(String(c.name || '').toLowerCase().trim() === String(h.name || '').toLowerCase().trim() && _gsZweiArten(c.lat, h.latin)); });")
# ── 10 · Die Seite hinter der Karte: Was die Karte warnt, steht auch hier
ers('_',"function openDetail(id){\n","function openDetail(id, karte){   // v33.NEUZ: `karte`: der Schlüssel der Karteikarte, die hierher führt, wenn sie mehr weiss als diese Seite\n")
ers('favoritkarte',"DB.some(s => s && s.id === _ziel)) return openDetail(_ziel); }","DB.some(s => s && s.id === _ziel)) return openDetail(_ziel, karte || _gsKarteiZu(idStr)); }   // v33.NEUZ: mit der Warnung ihrer Karte")
ers('_',"  var warnHtml = nameBox + unvBox + korrBox + giftBox + _gsPilzSatz(sp, _unv);\n","""  // Eine gelernte Art, die heisst wie eine der Liste: Was die Liste unter diesem Namen warnt, steht auch hier. „Bärlauch (Allium tricoccum)“ verschwieg die Herbstzeitlose
  var _vet = sp._eigen && sp._vetter ? DB.find(function (x) { return x && x.id === sp._vetter; }) : null, _vetText = _gsWarnText(_vet);
  var vetterBox = """+Z('vetterkasten',"_vetText ? _gsAkKasten('⚠️', '', escHtml(_gsWarnSatz(_vet, _vetText)) + (sp._vetterStufe ? '' : _gsNamensvetterKnopf(_vet, '')), 'warn-box') : ''","''")+""";
  var warnHtml = (karte ? _gsKarteiKasten(karte, sp) : '') + nameBox + unvBox + korrBox + giftBox + vetterBox + _gsPilzSatz(sp, _unv);
""")
# „giftig“ ohne Zahl zählt wie überall als 3: Auch diese Seite nennt die 145 (nur gelernte Arten, die Liste führt keine ohne Zahl)
ers('ohnestufe145',"_stark = !(sp.tox < 3), _toedlich","_stark = !(sp.tox < 3) || (sp.toxic === true && !(+sp.tox >= 1)), _toedlich")
unbekannt=OHNE-GENUTZT; assert not unbekannt, unbekannt
io.open(P,'w',encoding='utf-8').write(h); print('ok ohne',','.join(sorted(OHNE)) or '-')
if '--liste' in sys.argv: print(' '.join(sorted(GENUTZT)))
