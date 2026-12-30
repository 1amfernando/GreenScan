# su_patch.py <repo> — Suche 13: ganze Wörter und Grundwörter zuerst, Mehrzahl, Schweizer Wörter, Mundart nach dem Klang
import io, sys
P = sys.argv[1].rstrip('/') + '/index.html'; t = io.open(P, encoding='utf-8').read()
def e(a, b, n=1):
    global t
    assert t.count(a) == n, (t.count(a), a[:110]); t = t.replace(a, b)
e("""var GS_SUCHE_STUECK_MIN = 4;
""", """var GS_SUCHE_STUECK_MIN = 4;
// ══ Suche 13: Alltagswörter ══ Gemessen am 24.12.2026 an fremden Listen: Von 60 Wörtern in der Mehrzahl stand 37-mal die gemeinte Pflanze oben („Rosen“
// führte zum Rosenkohl, „Bohnen“ zum Bohnenkraut), von 80 Schweizer Wörtern 20-mal.
//
// Schweizer Wort → Wort der Artenliste (oder mehrere). Das ist Sprache, keine Angabe zur Pflanze. Schlüssel in _gsSearchNorm-Form, Einzahl. Nur die Suche
// liest die Tafel: GS_SYNONYMS gilt auch für den Abgleich eines Scans, und dort zählt der lateinische Name.
var GS_SUCHE_SCHWEIZ = {
  'zucchetti': 'Zucchini', 'peperoni': 'Paprika', 'peperoncini': 'Chili', 'peperoncino': 'Chili', 'krautstiel': 'Mangold', 'kabis': 'Weisskohl', 'chabis': 'Weisskohl',
  'weisskabis': 'Weisskohl', 'weisschabis': 'Weisskohl', 'spitzkabis': 'Weisskohl', 'rotkabis': 'Kohl', 'blaukabis': 'Kohl', 'federkohl': 'Kohl', 'kefe': 'Zuckererbsen', 'chefe': 'Zuckererbsen',
  'baumnuss': 'Walnuss', 'marroni': 'Edelkastanie', 'maroni': 'Edelkastanie', 'nussler': 'Feldsalat', 'nussli': 'Feldsalat', 'cicorino': 'Wegwarte', 'zuckerhut': 'Wegwarte',
  'sussmais': 'Mais', 'rabe': 'Weisse Rübe', 'bodenkohlrabi': 'Brassica napus', 'trubeli': 'Johannisbeere', 'meertrubeli': 'Johannisbeere', 'chruselbeeri': 'Stachelbeere',
  'heubeeri': 'Heidelbeere', 'heiti': 'Heidelbeere', 'heitibeeri': 'Heidelbeere', 'chriesi': 'Kirsche', 'chirsi': 'Kirsche', 'chirschbaum': 'Kirschenbaum', 'chriesibaum': 'Kirschenbaum',
  'weichsel': 'Sauerkirsche', 'pflumli': 'Pflaume', 'opfel': 'Apfel', 'bire': 'Birne', 'hardopfel': 'Kartoffel', 'herdopfel': 'Kartoffel', 'erdapfel': 'Kartoffel', 'bolle': 'Zwiebel',
  'zibele': 'Zwiebel', 'zwible': 'Zwiebel', 'chnobli': 'Knoblauch', 'knobli': 'Knoblauch', 'tomatli': 'Tomate', 'haber': 'Hafer', 'fohre': 'Waldkiefer', 'dahle': 'Waldkiefer',
  'rottanne': 'Fichte', 'tannli': 'Tanne', 'hagebuche': 'Hainbuche', 'holder': 'Holunder', 'niele': 'Waldrebe', 'soiblueme': 'Löwenzahn', 'saublume': 'Löwenzahn',
  'schwiiblueme': 'Löwenzahn', 'chrotteposche': 'Löwenzahn', 'margritli': ['Gänseblümchen', 'Margerite'], 'geissbluemli': ['Gänseblümchen', 'Buschwindröschen'], 'geissebluemli': ['Gänseblümchen', 'Buschwindröschen'],
  'blacke': 'Stumpfblättriger Ampfer', 'baumtropfe': 'Giersch', 'zytroseli': 'Huflattich', 'zitroseli': 'Huflattich', 'chatzeschwanz': 'Schachtelhalm', 'chaslichrut': 'Malve',
  'chlabere': 'Kletten-Labkraut', 'nageli': 'Nelke', 'maierisli': 'Maiglöckchen', 'maieriesli': 'Maiglöckchen', 'meierisli': 'Maiglöckchen', 'kapuzinerli': 'Kapuzinerkresse',
  'dankeli': 'Stiefmütterchen', 'eierschwammli': 'Eierschwamm', 'eierschwumm': 'Eierschwamm', 'chlee': 'Klee', 'osterglogge': 'Narzisse', 'osterglocke': 'Narzisse', 'haselnuss': 'Hasel',
  'mohnblume': 'Mohn', 'ybe': 'Eibe', 'iibe': 'Eibe', 'zytlose': 'Herbstzeitlose', 'zytlosi': 'Herbstzeitlose'
};
// Mehrzahl → mögliche Einzahl, in _gsSearchNorm-Form: „bohnen“ → „bohne“, „kurbisse“ → „kurbis“, „krauter“ → „kraut“, „haselnussli“ → „haselnuss“
function _gsSucheEinzahl(q) {
  var r = [];
  if (q.length < 4) return r;
  if (/sse$/.test(q)) r.push(q.slice(0, -2));
  if (/[nse]$/.test(q)) r.push(q.slice(0, -1));
  if (/(?:e[rn]|li)$/.test(q) && q.length > 5) r.push(q.slice(0, -2));
  return r.filter(function (x) { return x.length >= 3; });
}
// Wie es klingt, für Mundart: „Sunneblueme“ und „Sonnenblume“, „Chrützchrut“ und „Kreuzkraut“ geben denselben Klang. `i`: ü klingt wie i („Flügepilz“)
function _gsSucheKlang(s, i) {
  s = String(s || '').toLowerCase().replace(/(?:chen|lein|li)$/, '').replace(/ß/g, 'ss').replace(/äu|eu/g, 'ü').replace(/au/g, 'u').replace(/[äö]/g, 'e').replace(/ü/g, i ? 'i' : 'u').normalize('NFD').replace(/[^a-z]/g, '');
  s = s.replace(/sch/g, 's').replace(/tz/g, 'z').replace(/ph|pf|v/g, 'f').replace(/ck|ch|[gcq]/g, 'k').replace(/ei|ai|ey|ie|y/g, 'i').replace(/ue|uo|ua/g, 'u').replace(/o/g, 'u').replace(/(.)\\1+/g, '$1');
  s = s.replace(/([aeiu])n(?=[^aeiu]|$)/g, '$1').replace(/(.)\\1+/g, '$1');
  return s.replace(/(?:le|el|[ie])$/, '');
}
// Die Lesarten eines Suchworts: es selbst, seine Einzahl und für ein Schweizer Wort das der Artenliste. `ab` ist der Abzug. Was nur geraten ist, kostet
// mehr und steht hinter den Namen, die wirklich so anfangen: der blosse Anfang eines Schweizer Worts („maron“), „-li“ (Pfefferli|ng) und „-s“ (Lorbeers|umach).
function _gsSucheLesarten(q) {
  var hat = function (k) { return Object.prototype.hasOwnProperty.call(GS_SUCHE_SCHWEIZ, k) ? GS_SUCHE_SCHWEIZ[k] : null; };
  var ez = _gsSucheEinzahl(q), ch = hat(q), r = [{ q: q, ab: 0 }], ab = 5;
  for (var i = 0; i < ez.length && !ch; i++) ch = hat(ez[i]);
  if (!ch && q.length >= 4) {
    var ziele = {}; ab = 260;
    Object.keys(GS_SUCHE_SCHWEIZ).forEach(function (k) { if (k.indexOf(q) === 0) ziele[String(GS_SUCHE_SCHWEIZ[k])] = GS_SUCHE_SCHWEIZ[k]; });
    var z = Object.keys(ziele); if (z.length === 1) ch = ziele[z[0]];
  }
  ez.forEach(function (x) { r.push({ q: x, ab: /(?:li|s)$/.test(q) ? 200 : 10, einzahl: true }); });
  [].concat(ch || []).forEach(function (x) { r.push({ q: _gsSearchNorm(x), ab: ab, wort: x }); });
  return r;
}
// Pflanzenwörter, die in der Artenliste nie allein stehen: Wer „Salat“ tippt, meint den Kopfsalat, nicht die Salatgurke. Bewusst eine kurze Liste —
// aus jedem Wortende gerechnet, führte „Horn“ zum Rotahorn und „Kopf“ zum Mönchskopf (gemessen).
var GS_SUCHE_GRUNDWORT = ['bohne', 'salat', 'tanne', 'kiefer', 'kastanie', 'klee', 'nessel', 'lilie', 'nuss', 'farn', 'distel', 'melone', 'palme', 'zypresse'];
// Die Wörter eines Namens ohne das, was in Klammern steht; ein Bindestrich bleibt im Wort
function _gsSucheWoerter(e) {
  if (!e.w) e.w = e.name.replace(/\\([^)]*\\)?/g, ' ').split('/').map(function (x) { return x.split(/[^a-z0-9-]+/).filter(Boolean); });
  return e.w;
}
// Wie ein Name zum Wort passt. Im Deutschen steht das Grundwort hinten: „Buschbohne“ ist eine Bohne, „Bohnenkraut“ nicht.
// 3: das Wort steht am Anfang („Eiche (Trauben)“) · 2: es ist das Hauptwort („Echte Kamille“, „Gurkenbaum“) · 1: es ist das Grundwort oder ein Zusatz
// hinter dem Hauptwort („Echter Oleander weiss“) · 0: nichts davon („Grüne Nieswurz“ für „Grün“). Ein Name, der nur die Mehrzahl ist, zählt wie das Wort
// („Erdbeeren“). `nomen`: Wörter, mit denen in der Liste ein Name endet — daran sieht man, dass „Oleander“ das Hauptwort ist und „Echter“ nicht.
function _gsSucheWortklasse(e, q, nomen) {
  if (e.name.indexOf(q) < 0) return 0;
  var k = 0, bau = /^n?-?(?:baum|strauch|pflanze|staude|stock|busch)$/;
  _gsSucheWoerter(e).forEach(function (seg) { seg.forEach(function (x, j) {
    var p = x.lastIndexOf(q); if (p < 0) return;
    var rest = x.slice(p + q.length), vor = seg[j - 1];
    if (p === 0 && (rest === '' || (rest === 'n' && seg.length === 1))) k = Math.max(k, j === 0 ? 3 : vor.length > 3 && !nomen[vor] ? 2 : 1);
    else if (p === 0 && nomen[q] && bau.test(rest)) k = Math.max(k, 2);
    else if (rest === '') k = Math.max(k, 1);
  }); });
  return k;
}
""")
e("""  var scored = [];
  for (var i=0;i<idx.length;i++){
    var e=idx[i]; if(!pass(e.sp)) continue;
    var sc=0;
""", """  // Suche 13: Steht das Wort ganz im Namen, kommt er vor den Zusammensetzungen, die nur so anfangen. Führt kein Name ein Pflanzenwort allein („Salat“),
  // kommen die mit diesem Grundwort zuerst. Ein Wort der Schweizer Tafel zählt auch am Anfang und mitten im Namen, wie ein getipptes.
  var wort = {}, als = '';
  if (!idx.nomen) { idx.nomen = Object.create(null); idx.forEach(function (e) { _gsSucheWoerter(e).forEach(function (s) { if (s.length) idx.nomen[s[s.length - 1]] = 1; }); }); }
  (teile.length === 1 && q.length >= 3 && q === teile[0] ? _gsSucheLesarten(q) : []).forEach(function (l) {
    var kl = {}, ganz = false, n, x;
    for (n = 0; n < idx.length; n++) {
      x = l.wort && l.q.indexOf(' ') > 0 ? (idx[n].name.indexOf(l.q) === 0 || idx[n].lat.indexOf(l.q) === 0 ? 3 : 0) : _gsSucheWortklasse(idx[n], l.q, idx.nomen);
      if (x) kl[n] = x;
      if (x > 1 && (!l.einzahl || _gsSucheWoerter(idx[n]).some(function (s) { return s.indexOf(l.q) >= 0; }))) ganz = true;
    }
    var vorn = GS_SUCHE_GRUNDWORT.indexOf(l.q) >= 0;
    if (l.einzahl && !ganz && !vorn) return;   // die Einzahl muss es als Wort geben: „eiche“ ohne e steckt sonst in „Teich“
    for (n in kl) kl[n] = kl[n] > 1 ? 800 + kl[n] * 50 : vorn ? 850 : 600;
    if (l.wort) for (n = 0; n < idx.length; n++) if (!kl[n]) { x = idx[n].name.indexOf(l.q); if (x >= 0) kl[n] = x === 0 ? 800 : 500; }
    for (n in kl) { if (kl[n] - l.ab > (wort[n] || 0)) wort[n] = kl[n] - l.ab; if (l.wort && l.ab < 100 && als.indexOf(l.wort) < 0) als += (als ? ', ' : '') + l.wort; }
  });
  if (info) info.als = als;
  var scored = [];
  for (var i=0;i<idx.length;i++){
    var e=idx[i]; if(!pass(e.sp)) continue;
    var sc=0;
""")
e("""    if (sc>0){ sc -= Math.min(50, e.name.length); scored.push({sp:e.sp, sc:sc}); }
""", """    if (wort[i] > sc) sc = wort[i];
    if (sc>0){ sc -= Math.min(50, e.name.length); scored.push({sp:e.sp, sc:sc}); }
""")
# Klang: vor dem Vertipper, nur ohne Treffer im Namen
e("""  var _namensTreffer = scored.some(function (x) { return x.sc >= 150; });
""", """  var _namensTreffer = scored.some(function (x) { return x.sc >= 150; });
  // Suche 13, Mundart nach dem Klang: „Sunneblueme“ ist zu weit weg für einen Vertipper. Das ist geraten — darum läuft die Suche nach Vertippern trotzdem,
  // ein Name aus genau diesem Wort steht vorn, und bei gleichem Rang der giftige: Den essbaren Schwefelkopf und den giftigen trennt kein Klang.
  if (!_namensTreffer && q.length >= 5 && teile.length === 1) {
    var _k = [_gsSucheKlang(text, false), _gsSucheKlang(text, true)], _alt = {};
    if (_k[0].length >= 4) {
      scored.forEach(function (x, n) { _alt[x.sp.id] = n; });
      idx.forEach(function (x) {
        if (!x.k) x.k = String(x.sp.name || '').replace(/\\([^)]*\\)?/g, ' ').split(/[^a-zA-ZÀ-ÿ-]+/).filter(function (w) { return w.length > 3; }).map(function (w) { return [_gsSucheKlang(w, false), _gsSucheKlang(w, true)]; });
        if (!pass(x.sp) || !x.k.some(function (w) { return w[0] === _k[0] || w[1] === _k[1]; })) return;
        var _sk = 140 + (x.k.length === 1 ? 4 : 0) + (gsIstGiftig(x.sp) ? 2 : 0), _da = scored[_alt[x.sp.id]];
        if (_da) { _da.sc = _sk; _da.tipp = true; } else scored.push({ sp: x.sp, sc: _sk, tipp: true });
      });
    }
  }
""")
# die Statuszeile sagt, wonach gesucht wurde
e("""  window._gsSucheTippfehler = !!_info.tippfehler;
  return _liste;
""", """  window._gsSucheTippfehler = !!_info.tippfehler;
  window._gsSucheAls = _info.als || '';
  return _liste;
""")
e("""        + (window._gsSucheTippfehler ? ' · ' + _gsSatz('ähnliche Namen') : '');
""", """        + (searchText && window._gsSucheAls ? ' · ' + _gsSatz('gesucht als „{1}“', window._gsSucheAls) : '')
        + (window._gsSucheTippfehler ? ' · ' + _gsSatz('ähnliche Namen') : '');
""")
io.open(P, 'w', encoding='utf-8').write(t); print('ok')
