// ══ Name, Gruppe, Saison und Standort im Quiz ══ (v33.NEUQ, gemessen am 25.12.2026 über 3'186 geprüfte Einträge)
// Ersatzfrage, Battle und „Üben“ zählten Antworten als falsch, die stimmten: Bei 1'190 Arten hiess der Standort „Gärten, wälder, wegränder“, und „Garten / Siedlung“ daneben war
// falsch. Eine Art mit Saison „Mär–Nov“ galt nur im Frühling als richtig. Hier gilt dieselbe Regel wie bei „essbar?“: `a` ist richtig, jede Antwort in `f` ist bei dieser Art sicher
// falsch, und ohne eindeutige Antwort kommt `null`.
var GS_QUIZ_KAT = { pilz: 'Pilz', moos: 'Moos', flechte: 'Flechte', alge: 'Alge' };
// Standort: Wort, das ihn nennt · Wort, bei dem er auch stimmen kann (dann ist er weder die richtige noch eine falsche Antwort)
var GS_QUIZ_ORTE = [
  ['Laub-/Mischwald', /laub|buche|mischw|kalkw[aä]ld|schlucht|(?:^|[^a-zäöü])(?:eiche|birke|ulme|pappel|erle|esche|kastanie|auw|auen)|(?:^|[^a-zäöü-])w[aä]ld/, /wald|wäld|eichen|lichtung|gehölz|holz|rinde|schatt|humus/],
  ['Nadelwald', /nadel|kiefer|fichte|tanne|lärche|föhre|arve/, /wald|wäld|lichtung|holz|rinde|schatt/],
  ['Wiese / Weide', /wiese|rasen|matten/, /weide|heide|hang|hänge|böschung|dünen|grasig/],
  ['Alpin / Gebirge', /alpin|alpen|gebirg|schneet|hochstauden|bergwiese|bergw[aä]ld|montan/, /(?:^|[^n])berg|geröll|höhe/],
  ['Feuchtgebiet', /moor|sumpf|sümpf|ufer|bach|bäch|quell|gewässer|teich|(?:^|[^a-zäöü])seen?(?![a-zäöü])|fluss|flüsse|gr[aä]ben|röhricht|tümpel|plankton/, /feucht|nass|wasser|torf|auen|auw|ried|regen/],
  ['Fels / Geröll', /fels|geröll|schotter|mauer|kalkschutt|gestein/, /stein|kalk|silikat|schutt|dächer|alpin|gebirg/],
  ['Acker / Weinberg', /acker|äcker|felder|brach|weinberg|(?:^|[^a-zäöü])reben|obstplantage/, /plantage|kultur|kultiviert|schutt|ruderal|wegr|garten|gärten|wild(?:ert|ernd)/],
  ['Garten / Siedlung', /g[aä]rten|park|siedl|ruderal|wegr[aä]nd|(?:^|[^a-zäöü])wege|strasse|dorf|dörfer|schuttpl|balkon|terrasse|beet|bahnlinie/, /kultiviert|kübel|topf|wild(?:ert|ernd)|rasen|mauer|hecke|überall|dächer|schutt|zimmer|zier|innen|baum|kraut|gemuese/],
  ['Tropisch / Innenraum', /tropisch|innenraum|zimmer|wintergarten|gewächshaus|fensterbank/, /amerik|afrik|asia|asien|mexik|brasil|japan|china|mediterran|kübel|topf|balkon|warm|garten|gärten|kultiviert/],
  ['Strauch / Hecke', /hecke|gebüsch|strauch|sträuch/, /waldr|gehölz|lichtung|böschung|garten|gärten|park|baum/]
];
var GS_QUIZ_ZEITEN = [['Frühling (Mär–Mai)', [2, 3, 4]], ['Sommer (Jun–Aug)', [5, 6, 7]], ['Herbst (Sep–Nov)', [8, 9, 10]], ['Winter (Dez–Feb)', [11, 0, 1]]];
function _gsQuizFrageFeld(sp, typ) {   // 0 Name · 1 Gruppe · 3 lateinischer Name · 4 Saison · 6 Standort. Bei 0 und 3 sind andere Arten die falschen Antworten (dqBuildQuestion)
  var dreh = 0; String(sp.id || sp.name).split('').forEach(function (c) { dreh += c.charCodeAt(0); });
  var aus = function (a, f) { var k = f.length ? dreh % f.length : 0; return f.length >= 3 ? { a: a, f: f.slice(k).concat(f.slice(0, k)) } : null; };   // je Art gedreht: sonst stünden immer dieselben drei da
  if (typ === 0) return { a: sp.name, f: [] };
  if (typ === 3) return sp.lat && String(sp.lat).trim() !== '–' ? { a: sp.lat, f: [] } : null;
  if (typ === 1) {   // Nur wo die Frage eine ist: „Isländisch Moos“ ist eine Flechte. Beim Löwenzahn oder beim Fliegenpilz stünde die Antwort schon da
    var kat = _gsNachschlag(GS_QUIZ_KAT, sp.cat, null);
    return !kat || sp.name.toLowerCase().indexOf(sp.cat) >= 0 ? null : aus(kat, ['Pilz', 'Moos', 'Flechte', 'Alge', 'Blütenpflanze'].filter(function (x) { return x !== kat; }));
  }
  if (typ === 4) {
    var m = gsSaisonMonate(sp.season); if (!m || !m.length) return null;
    var z = GS_QUIZ_ZEITEN.map(function (x) { return { n: x[0], w: x[1].filter(function (y) { return m.indexOf(y) >= 0; }).length }; });
    if (m.length === 12) return aus('Ganzjährig', z.map(function (x) { return x.n; }));
    var best = z.reduce(function (b, x) { return x.w > b.w ? x : b; });
    return aus(best.n, z.filter(function (x) { return !x.w; }).map(function (x) { return x.n; }).concat('Ganzjährig'));   // eine Jahreszeit, in der die Art auch Saison hat, ist nie falsch
  }
  if (typ !== 6) return null;
  var h = String(sp.habitat || '').toLowerCase(), alles = h + ' ' + [sp.cat, sp.name, sp.desc, sp.uses].join(' ').toLowerCase(), erst = null;
  GS_QUIZ_ORTE.forEach(function (o) { var p = h.search(o[1]); if (p >= 0 && (!erst || p < erst.p)) erst = { n: o[0], p: p }; });
  return erst ? aus(erst.n, GS_QUIZ_ORTE.filter(function (o) { return !o[1].test(alles) && !o[2].test(alles); }).map(function (o) { return o[0]; })) : null;
}
