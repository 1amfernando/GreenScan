# bz_patch.py <repo> [ohne=<id>] — Suche 14 „Bekanntes zuerst“: die Reihenfolge der Artensuche nach dem, was jemand wahrscheinlich meint
import io, sys
W = sys.argv[1].rstrip('/'); OHNE = set(a[5:] for a in sys.argv[2:] if a.startswith('ohne=')); P = W + '/index.html'; t = io.open(P, encoding='utf-8').read()
def ers(alt, neu, n=1):
    global t
    assert t.count(alt) == n, (t.count(alt), alt[:120]); t = t.replace(alt, neu)
def teil(i, neu, alt=''): return alt if i in OHNE else neu

# 1 · Hilfen vor der Rangfolge selbst — die Stelle gibt es mit und ohne „Suche 13b“ (die fremdsprachigen Namen)
A = "// SUCHE-8: die Rangfolge der Artensuche als EINE Rechnung — die Suche ruft sie mit ihren Filtern,\n"
ers(A, """// ══ Suche 14: Bekanntes zuerst ══ Gemessen am 24.12.2026 an zwei Listen (115 Alltagswörter; die 250 Arten der App, die in der Schweiz am häufigsten gemeldet
// werden): Wer „enz“ tippte, sah fünfmal „Enzian“ ohne Prüfung und keinen, über den die App etwas weiss. 1'383 Einträge stammen aus einer alten Flora, und viele
// heissen dort nur wie ihre Gattung („Veilchen“ steht 17-mal da). Der kurze Name schob sie nach vorn. `kl` sagt, wie gut ein Name zum Getippten passt; der Rang daraus:
// · Ein ungeprüfter Eintrag steht hinter den geprüften. Tragen drei oder mehr denselben Namen, ist es eine Gattung, und sie stehen weiter hinten. Ganz getippt
//   bleibt ein ungeprüfter Name vor allem, was nur so anfängt („Rettich“ vor dem Rettich-Helmling). Was die Person selbst bestimmt hat, kennt sie: kein Abzug.
// · Ein Wort, das im Namen so BEGINNT („Echter Salbei“ für „sal“), zählt mehr als dieselben Buchstaben mitten in einem Wort.
// · Die ersten Listen der App zählen, als wäre ihr Name zehn Buchstaben kürzer. Sie sind von Hand ausgewählt: Unter den Kennungen P und T gehört jede zweite Art
//   zu den 350 in der Schweiz am häufigsten gemeldeten, in der alten Flora nicht eine von hundert.
var GS_SUCHE_STAMM = /^(?:[PTHXGF]|PI_K)\\d/;
function _gsSucheRangzahl(e, kl, q, gleich, genau) {   // `q`: das Getippte mit einem Leerzeichen davor
  var un = !!e.sp._unverified""" + teil('eigen', " && !e.sp._eigen") + """, viele = """ + teil('viele', "un && gleich[e.name] > 2", "false") + """;
""" + teil('mitte', """  if (kl >= 500 && kl < 740 && (e.anf || (e.anf = ' ' + e.name.replace(/[^a-z0-9]+/g, ' '))).indexOf(q) >= 0) kl = 740;
""") + teil('un', """  if (un) kl = Math.min(kl, """ + teil('voll', "kl >= 900 && !viele ? 850 : ") + """800) - (viele ? 100 : 30);
""") + """  return kl - Math.min(50, e.name.length)""" + teil('stamm', " + (GS_SUCHE_STAMM.test(String(e.sp.id)) ? 10 : 0)") + teil('lesart', " + (genau && !un ? 20 : 0)") + """;
}
// Die Grenze dazu: Bekannt sein hebt keinen essbaren Eintrag über einen giftigen, der besser zum Getippten passt — sonst stünde irgendwann der Bärlauch vor dem
// Maiglöckchen, nur weil ihn mehr Leute suchen. `liste` kommt nach der Nähe zum Getippten geordnet, `neu` nach dem Rang.
function _gsSucheGiftVorn(liste, neu) {
  var gift = liste.filter(function (x) { return gsIstGiftig(x.sp); }), aus = [], k = 0;
  neu.forEach(function (x) {
    if (x.da) return;
    if (gsIstEssbar(x.sp) && !gsIstGiftig(x.sp)) for (; k < gift.length && gift[k].p < x.p; k++) if (!gift[k].da) { gift[k].da = true; aus.push(gift[k]); }
    x.da = true; aus.push(x);
  });
  return aus;
}
""" + A)

# 2 · der Rang entsteht, wo die Klasse noch bekannt ist
ers("""    if (sc>0){ sc -= Math.min(50, e.name.length); scored.push({sp:e.sp, sc:sc}); }
""", """    if (sc>0){ var rg = _gsSucheRangzahl(e, sc, qw, idx.gleich); sc -= Math.min(50, e.name.length); scored.push({sp:e.sp, sc:sc, rg:rg}); }
""")
ers("""  var scored = [];
  for (var i=0;i<idx.length;i++){
""", """  var qw = ' ' + q.replace(/[^a-z0-9]+/g, ' ');
  if (!idx.gleich) { idx.gleich = Object.create(null); idx.forEach(function (e) { if (e.sp._unverified && !e.sp._eigen) idx.gleich[e.name] = (idx.gleich[e.name] || 0) + 1; }); }
  var scored = [];
  for (var i=0;i<idx.length;i++){
""")

# 2b · „Ringelblumen“: der Eintrag, der genau wie die Einzahl heisst, bleibt vor „Ringelblume (Wild)“ — der Bonus der ersten Listen (oben) schöbe ihn sonst nach hinten.
#      Nur im Rang: Die Ordnung nach der Nähe bleibt, wie sie war, und mit ihr die Grenze für giftige Arten.
if 'lesart' not in OHNE:
    ers("""    for (n in kl) kl[n] = kl[n] > 1 ? 800 + kl[n] * 50 : vorn ? 850 : 600;
""", """    for (n in kl) { if (l.einzahl && idx[n].name === l.q) genau[n] = 1; kl[n] = kl[n] > 1 ? 800 + kl[n] * 50 : vorn ? 850 : 600; }
""")
    ers("  var wort = {}, als = '';\n", "  var wort = {}, als = '', genau = {};   // `genau`: Suche 14, heisst wie die Einzahl des Getippten\n")
    ers("var rg = _gsSucheRangzahl(e, sc, qw, idx.gleich);", "var rg = _gsSucheRangzahl(e, sc, qw, idx.gleich, genau[i]);")

# 3 · die Ordnung am Schluss
ers("""  // Die Relevanz selbst bleibt UNANGETASTET (`b.sc - a.sc` zuerst): ein
  // exakter Treffer schlägt weiterhin alles. Es geht nur um die Reihenfolge
  // bei Gleichstand — und dort ist „geprüft vor ungeprüft" die einzige
  // Ordnung, die etwas aussagt.
  scored.sort(function(a,b){
    return (b.sc - a.sc)
        || ((a.sp._unverified ? 1 : 0) - (b.sp._unverified ? 1 : 0))
        || a.sp.name.localeCompare(b.sp.name,'de');
  });
  return scored.map(function(x){ return x.sp; });
""", """  // Suche 14: Danach ordnet der Rang (`rg`) alles, was über einen Namen kommt. Wer nur im Text oder über einen Vertipper dabei ist, bleibt
  // dahinter, wie er war — `namensTreffer` und `vorschlaege` zählen von vorn.
  var _un = function (a, b) { return (a.sp._unverified ? 1 : 0) - (b.sp._unverified ? 1 : 0); };
  scored.sort(function(a,b){
    return (b.sc - a.sc)
        || _un(a, b)
        || a.sp.name.localeCompare(b.sp.name,'de');
  });
  var vorn = """ + teil('gruppe', "scored.filter(function (x) { return x.sc >= 150; })", "scored.slice()") + """, hinten = scored.slice(vorn.length);
  vorn.forEach(function (x, n) { x.p = n; });
  var neu = vorn.slice().sort(function (a, b) { return (b.rg - a.rg) || _un(a, b) || (a.p - b.p); });
  return """ + teil('gift', "_gsSucheGiftVorn(vorn, neu)", "neu") + """.concat(hinten).map(function(x){ return x.sp; });
""")
io.open(P, 'w', encoding='utf-8').write(t); print('ok')
