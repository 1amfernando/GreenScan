# so_patch.py <worktree> [ohne=a,b] [--liste] — sitzt auf der Kartei-Zuordnung (v33.NEUZ) — „Sorte 1“ (v33.NEUO): die Sorte steht an EINER Stelle, hinter dem Artnamen im lateinischen Namen
import io, sys
GENUTZT = set()
W = sys.argv[1].rstrip('/') + '/'; OHNE = set(x for a in sys.argv[2:] if a.startswith('ohne=') for x in a[5:].split(',')); P = W + 'index.html'; t = io.open(P, encoding='utf-8').read()
import re; KZ = (re.search(r'// (v33\.\w+): gezählt wie in der Kartei', t) or [None, None])[1]
def Z(s, an, aus=''):
    GENUTZT.add(s); return aus if s in OHNE else an
def ers(i, alt, neu, n=1):
    global t; GENUTZT.add(i)
    if KZ and 'v33.NEUZ' in alt: alt = alt.replace('v33.NEUZ', KZ); neu = neu.replace('v33.NEUZ', KZ)   # im Stapel trägt der Kommentar der Kartei schon ihre Nummer
    assert t.count(alt) == n, (i, t.count(alt), alt[:140])
    if i not in OHNE: t = t.replace(alt, neu)
# 1 · Der eine Leser
ers('leser', """function gsLinkScanToDb(name, latin) { return gsMatchScanToDb(name, latin); }
""", """function gsLinkScanToDb(name, latin) { return gsMatchScanToDb(name, latin); }

// ══ v33.NEUO · DIE SORTE ═══════════════════════════════════════════════════════════════════════════════════════════
// Eine Sorte („Thai Constellation“) steht an EINER Stelle: im lateinischen Namen, hinter der Art, in Anführung oder nach „cv.“. Dort reist sie von selbst
// überall mit (Verlauf, Zeile in der Cloud, Backup) und braucht dort kein eigenes Feld. Eine eigene Pflanze trägt sie im Feld „Sorte“ (`variety`), wie eine Pflanzung im Garten. Gelesen wird sie nur im lateinischen Namen, nie im deutschen:
// „Ail de l'ours (l'herbe d'or)“ ergäbe „ours (l“. Sie ist eine Angabe der KI. Über Gift und Essbarkeit sagt sie nichts, darum fällt ein Wert weg, der so etwas
// behauptet („ungiftige Zuchtform“). Zwei Sorten in einem Namen (eine Kreuzung) ergeben keine: lieber keine Angabe als eine erfundene.
var GS_SORTE_ZITAT = { '\\'': '\\'’', '’': '’\\'', '‘': '’‘\\'', '‚': '‘’\\'', '"': '"”', '“': '”“"', '”': '”"', '„': '“”"', '`': '´`\\'', '´': '´\\'', '«': '»', '»': '«', '‹': '›', '›': '‹' };
// Verglichen wird ohne Akzente und Umlaute. Wörter aus der Küche bleiben: „Delikatess“ ist eine Gurke, „Golden Delicious“ ein Apfel, „Gift of Life“ und „Comtesse de Ségur“ sind Rosen.
var GS_SORTE_NEIN = /""" + Z('zusage', "(?:^|[^a-z])(?:un)?es{1,2}[ -]?bar|verzehr|speise|(?:ess|koch|tafel)[ -]?sorte|(?:^|[^a-z])(?:zum?|man|roh|gut) essen|^essen$|lecker|bedenkenlos|risi[ck]o|(?:ohne|keine?) (?:gefahr|gift)|gefahrlos|unscha?e?dlich|schadstoff|entgift|giftstoff|gift[ -]?(?:arm|frei)|(?:alkaloid|solanin|bitter(?:stoff)?)[ -]?(?:frei|arm)|beko?e?mm|vertra?e?glich|freundlich|friendly|kindgerecht|entwarn|(?:kinder|tier|katzen|hunde)sicher|gepru?e?ft|arznei|medi[cz]in|sue?ss(?:lupin|mandel)|poison|eatable|approved|(?:child|kids?|pet|cat|dog)[ -]?(?:proof|safe)|(?:^|[^a-z])(?:to eat|food|manger|mangiare|comer)(?:$|[^a-z])|mangeab|mangiab|consommab|inn?ocu|venen|velen|danger|sans risque|senza (?:pericol|risch)|sin (?:peligr|riesg)|sicur[aoie]|segur[ao]|atox|untox|", "es{1,2}bar|") + """geniess|gift(?:ig|frei|los)|unbedenklich|harmlos|haustier|heil(?:wirk|pflanz|kraut|mittel)|ungefa?e?hrlich|edible|toxi[ckqs]|tossic|harmless|comestib|commestib|inoffensi|inofensiv|(?:^|[^a-z])(?:tee|tisane|safe|sicher)(?:$|[^a-z])/;
// Auch das ist keine Sorte: ein Platzhalter der KI („unbekannt“, „n/a“), ein Rang („var. poetica“). Und mehrere Wörter mit kleinem Anfang sind eine Beschreibung („für Kinder geeignet“): Ein Sortenname beginnt gross.
var GS_SORTE_KEINE = /^(?:sorte |cultivar )?(?:unbekannt\\w*|unsicher|unknown|unnamed|none|null|undefined|nan|n\\/?a|keine?|inconnue?|sconosciut[ao]|desconocid[ao]|cv|cf|spp?|hybride?n?|wildform|jungpflanze|ok|okay|ja|nein|yes|oui|s[iìí])\\.?$|^(?:var|subsp|ssp|f)\\.\\s/i;
function _gsSorteLesen(lat) {
  var s = _gsScanKiText(lat).slice(0, 160).normalize('NFC'), z = Object.keys(GS_SORTE_ZITAT).join(''), i, enden = [], rest, w, vorn;
  var form = function (x) {
    x = x.trim();   // Nur lateinische Buchstaben: Ein kyrillisches „а“ sieht aus wie unseres, und „Ｅｓｓｂａｒ“ liest niemand als Sorte
    return x.length > 1 && """ + Z('lateinisch', "/^[A-Za-zÀ-ÖØ-öø-ɏ0-9](?:[A-Za-zÀ-ÖØ-öø-ɏ0-9 .'’&\\/!-]{0,38}[A-Za-zÀ-ÖØ-öø-ɏ0-9.!])$/", "/^[\\p{L}\\p{N}](?:[\\p{L}\\p{N} .'’&\\/!-]{0,38}[\\p{L}\\p{N}.!])$/u") + """.test(x) && !/\\S['’]""" + Z('zweisorten', "(?:[\\s\\/&,][^'’]*)?", ' x ') + """['’]\\S/i.test(x)""" + Z('platzhalter', " && !GS_SORTE_KEINE.test(x)") + Z('beschreibung', " && !/^\\p{Ll}[\\p{Ll}-]+\\.?\\s/u.test(x)") + """ && !GS_SORTE_NEIN.test(x.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss')) ? x : '';
  };
  var m = new RegExp('^([^\\\\s' + z + ']+\\\\s(?:[^' + z + ']*\\\\s)?)([' + z + '])(?=\\\\S)').exec(s);   // nach der Gattung, am Anfang eines Wortes
  // „Taxus 'Baccata'“: Ergibt die Gattung mit dem Wort in Anführung eine Art der Liste, ist es ihr Artname. Als Sorte gelesen bliebe von der Eibe nur „Taxus“, und Linas Warnung fände sie
  // nicht mehr. Eine gelernte Sorte („Hosta 'Blue Angel'“) ist auch ein Eintrag, aber keine Art.
  var fertig = function (sorte, ohne) { return { sorte: sorte""" + Z('artzitat', " && (ohne.indexOf(' ') > 0 || !(_gsLatIndex()[_gsNormLat(ohne + ' ' + sorte)] || []).some(function (x) { return " + Z('gelernte', '!_gsSorteDa(x.lat)', 'true') + "; })) ? sorte : ''") + """, ohne: ohne }; };
  if (!m) { m = /^(\\S+\\s(?:\\S+\\s)*?)cv\\.?\\s+([^,;()\\[\\]]+)$/i.exec(s); return m ? fertig(form(m[2]), m[1].trim()) : { sorte: '', ohne: s }; }
  vorn = m[1].trim(); rest = s.slice(m[0].length);
  for (i = 1; i < rest.length; i++) if (GS_SORTE_ZITAT[m[2]].indexOf(rest[i]) >= 0 && /\\S/.test(rest[i - 1]) && /^(?:$|[\\s,;)·])/.test(rest.slice(i + 1, i + 2))) enden.push(i);
  if (!enden.length) return { sorte: '', ohne: vorn };
  w = form(rest.slice(0, enden[enden.length - 1]));   // „Emerald 'n' Gold“: Es gilt das letzte Zeichen, das passt
  return fertig(w || (new RegExp('(^|\\\\s)[' + z + ']\\\\S').test(rest.slice(enden[0] + 1)) ? '' : form(rest.slice(0, enden[0]))), vorn);
}
function _gsSorteAus(lat) { return _gsSorteLesen(lat).sorte; }
window._gsSorteAus = _gsSorteAus;
// Steht hinter der Art eine Sorte, auch eine verworfene („giftige Bittermandel“), unlesbare ('Bittermandel®') oder eine ohne Anführung („Prunus dulcis Bittermandel“)? Dann gilt „essbar“ der Art nicht für sie.
// Gelesen wird derselbe bereinigte Text wie oben: Sonst stünde „Sorte laut KI: Zierkürbis“ neben „Essbar · Ja“.
function _gsSorteDa(lat) {
  var s = """ + Z('sortebereinigt', "_gsScanKiText(lat)", "String(lat || '')") + """;
  return """ + Z('sorteda', "/[^\\p{L}\\p{N}]['’‘‚\"“”„`´«»‹›′″‛‟＇]\\S" + Z('sortedaweit', "|[\\s(]cv(?:\\.\\s*|\\s+)\\S/iu.test(s) || /^\\S+\\s+(?:[×x]\\s*)?[a-zë-]+\\s+\\(?(?!\\S*aceae|Linn|Mill|Borkh|Duchesne)\\p{Lu}[\\p{L}\\p{N}\\s'’-]{3,}\\)?$/u.test(s)", "|\\scv\\.?\\s/iu.test(s)"), "!!_gsSorteAus(lat)") + """;
}
""")
# 1b · Jeder Vergleich zweier lateinischer Namen geht durch _gsLatWort (v33.NEUZ). Nennt ein Fund nur die Gattung und eine Sorte, zählt die ganze Sorte
ers('vergleich', """function _gsLatWort(x) {
  if (GS_AFF.test(String(x || ''))) return _gsLatWort(""", """// v33.NEUO: Nennt der Name nur die Gattung und eine Sorte, zählt die ganze Sorte. `_gsNormLat` nimmt zwei Wörter, und „Hosta 'Blue Angel'“ wäre „Hosta 'Blue Mouse Ears'“.
function _gsLatWort(x) {
  var s = /['’‘‚"”“„`´«»‹›]|\\bcv\\b/i.test(x || '') ? _gsSorteLesen(x) : null, w = _gsLatWortArt(s && s.sorte ? s.ohne : x);
  return s && s.sorte && w && w.indexOf(' ') < 0 ? w + " '" + s.sorte.toLowerCase().replace(/[^a-zà-ÿ0-9]+/g, '_') : w;   // ohne Leerzeichen darin: Verglichen werden überall zwei Wörter
}
function _gsLatWortArt(x) {
  if (GS_AFF.test(String(x || ''))) return _gsLatWortArt(""")
# 2 · Ergebniskarte: eine Zeile unter dem Namen
ers('karte', """esc(r.name || _gsSatz('Unbekannt')) + '</div>' +
    (r.latin ? '<div class="sr2-hero-lat">'""", """esc(r.name || _gsSatz('Unbekannt')) + '</div>' +
    (_gsSorteAus(r.latin) ? '<div class="sr2-hero-sorte">' + _gsSatzHtml('Sorte laut KI: {1}', '<b>' + esc(_gsSorteAus(r.latin)) + '</b>') + '</div>' : '') +
    (r.latin ? '<div class="sr2-hero-lat">'""")
# Was die Liste sagt, gilt für die Art. Das steht direkt unter der Plakette, und „Essbar · Ja“ gibt es für eine Sorte nicht: Ein Zierkürbis ist auch ein Kürbis
ers('plakette', """t.sym + ' ' + esc(_gsToxWort(t)) + '</span></div>' +
      '</div>' +
    '</div>' +
  '</div>';
""", """t.sym + ' ' + esc(_gsToxWort(t)) + '</span></div>' +
      '</div>' +
    '</div>' +
    (_gsSorteDa(r.latin) && _dbMatch && !_ungeprueft""" + Z('nurentwarnung', " && t === toxInfo(0)") + """ ? '<div class="sr2-nur-art">' + esc(_gsSatz('Angaben gelten für die Art, nicht für die Sorte.')) + '</div>' : '') +   // direkt unter der Plakette, und nur unter „Ungiftig“: Unter einer Warnung läse sich der Satz als „deine Sorte ist nicht gemeint“. Ob sie essbar ist, sagt der Chip
  '</div>';
""")
NA = ' && !_essen.nurArt' if '_essen.nurArt' in t else ''   # seit v33.172: eine Varietät, die kein Eintrag trägt, bekommt schon keine Zusage
ers('chip', """  if (r.edible === true && _listeEssbar""" + NA + """) facts.push({ico:'✅',""", """  if (r.edible === true && _listeEssbar""" + NA + """ && _gsSorteDa(r.latin)) facts.push({ico:'❔', lbl:esc(_gsSatz('Essbar')), val:esc(_gsSatz('nur die Art geprüft')), bg:'#eceff1', fg:'#455a64', ganz:true});
  else if (r.edible === true && _listeEssbar""" + NA + """) facts.push({ico:'✅',""")
ers('karte', """.sr2-hero-lat {
  font-size:var(--fs-md);
""", """.sr2-hero-sorte{ margin:2px 0 4px; font-size:var(--fs-md); line-height:1.4; color:var(--text); overflow-wrap:anywhere; }
.sr2-nur-art{ margin-top:9px; padding:8px 11px; border-radius:var(--r-md); background:var(--surface2); font-size:var(--fs-sm); line-height:1.4; color:var(--text); overflow-wrap:anywhere; }
.sr2-hero-lat {
  font-size:var(--fs-md);
""")
# 3 · Kartei: je Sorte eine Karte
ers('kartei', """  var q = sp || eigen, l = q && !gruppe && !leiser ? _gsLatArt(q.lat) : w, form = _gsFundForm(q && !gruppe ? q : null, lat);
""", """  var q = sp || eigen, sorte = so.sorte, l = (q && !gruppe && !leiser ? _gsLatArt(q.lat) : w).replace(/ '.*$/, ''), form = _gsFundForm(q && !gruppe ? q : null, sorte ? """ + Z('formhinter', "String(lat).replace(sorte, ' ')", "_gsSorteLesen(lat).ohne") + """ : lat);
""")
ers('kartei', """l.indexOf(' ') > 0 ? 'l:' + l : q ? 's:' + q.id : 'n:' + String(name || '').toLowerCase().trim());
""", """l.indexOf(' ') > 0 ? 'l:' + l : sp ? 's:' + sp.id : sorte && l ? 'g:' + l : q ? 's:' + q.id : 'n:' + String(name || '').toLowerCase().trim());   // „Rosa 'Schneewittchen'“ nennt keine Art: Alle Rosensorten zählen als eine
""")
ers('kartei', """  if (v && _gsKarteiStufe(v) > _gsKarteiStufe(nur)) nur = v;
""", """  if (v && _gsKarteiStufe(v) > _gsKarteiStufe(nur)) nur = v;
  var so = _gsSorteLesen(lat);
""" + Z('gattungsorte', """  // „Prunus 'Nana'“ kann eine Sorte sein oder Prunus nana, und die führt die Liste nur ungeprüft. Der Fund warnt in jedem Fall wie der Kirschlorbeer ohne Zusatz
  var g0 = /^\\S+\\s+(?:['’‘‚"“”„`´«‹]|cv\\b)/i.test(lat || '') ? _gsKarteiArt({ name: name, lat: String(lat).split(/\\s/)[0] }) : null; if (g0 && _gsKarteiStufe(g0) >= 1 && _gsKarteiStufe(g0) > Math.max(_gsKarteiStufe(nur), _gsKarteiStufe(sp))) nur = g0;
"""))
ers('kartei', """  // „Bittermandel (var. amara)“ und die Mandel sind zwei Karten einer Art
  return (orte[merk] = { key: art + (form ? '|' + form : ''), art: art, form: form,""", """  // „Bittermandel (var. amara)“ und die Mandel sind zwei Karten einer Art, seit v33.NEUO auch jede Sorte. „Narzisse“ und „Mini-Narzisse“, beide Narcissus 'Tête-à-Tête', sind eine Karte, auch wenn die Liste nur den ersten Namen kennt
  return (orte[merk] = { key: (""" + Z('gattungskarte', "sorte && l && l.indexOf(' ') < 0 ? 'g:' + l : ") + """art) + (form ? '|' + form : '') + (sorte ? "|'" + sorte.toLowerCase() : ''), art: art, form: form, sorte: sorte,""")
ers('gattungszahl', """    if (o.sp && !g.sp) { g.sp = o.sp; g.gruppe = o.gruppe; g.liste = null; }""", """    if (o.sp && !g.sp) { g.sp = o.sp; g.gruppe = o.gruppe; g.liste = null; g.art = o.art; }""")
ers('gattungszahl', """    s[_gsKarteiOrt(x.name, x.lat, _ki(x.name, x.lat)).art] = 1;   // v33.NEUZ: gezählt wie in der Kartei
  }); return Object.keys(s).length; })();""", """    var o = _gsKarteiOrt(x.name, x.lat, _ki(x.name, x.lat)), v = s[o.key]; if (!v || (o.sp && !v.sp)) s[o.key] = o;   // v33.NEUZ: gezählt wie in der Kartei, seit v33.NEUO über ihre Karten
  }); var a = {}; Object.keys(s).forEach(function (k) { a[s[k].art] = 1; }); return Object.keys(a).length; })();""")
ers('kartei', """'<span class="gs-kk-text"><span class="gs-kk-name">' + escHtml(g.name) + '</span>' + (g.lat ?""", """'<span class="gs-kk-text"><span class="gs-kk-name">' + escHtml(g.name) + '</span>' + (g.sorte ? '<span class="gs-kk-sorte">' + escHtml(_gsSatz('Sorte laut KI: {1}', g.sorte)) + '</span>' : '') + (g.lat ?""")
ers('kartei', """.gs-kk-lat{margin-top:2px;""", """.gs-kk-sorte{margin-top:2px;font-size:var(--fs-sm);font-weight:700;line-height:1.35;color:var(--text);overflow-wrap:anywhere;}
.gs-kk-lat{margin-top:2px;""")
ers('kartei', """ : g.nur && _gsLatArt(g.lat).indexOf(' ') < 0 ? '<span class="gs-kk-fremd">'""", """ : (g.nur && _gsLatArt(g.lat).indexOf(' ') < 0) || /^(?:k:)?g:/.test(g.art) ? '<span class="gs-kk-fremd">'""")
# Die Stufe der Liste ist die der Art. Warnt die KI bei der Sorte, sagt die Karte der Sorte das auch
ers('karteiki', """  var genau = g.sp && !g.nurArt && !_gsArtOffen(g.sp);   // über eine Form,""", """  var genau = g.sp && !g.nurArt && !g.sorte && !_gsArtOffen(g.sp);   // über eine Form oder Sorte,""")
# 3b · Neu gelernt wird die Art. Nennt der Fund keine („Rosa 'Peace'“), ist die Sorte das, was gelernt wird, und jede ist eine eigene
ers('beleg', """  var a = _gsArtEingang({ name: r.name, lat: r.latin, fam: r.family,""", """  var so = _gsSorteLesen(r.latin), lat = !so.sorte ? r.latin : _gsNormLat(so.ohne).indexOf(' ') > 0 ? so.ohne : so.ohne + " '" + so.sorte + "'";   // v33.NEUO
  var a = _gsArtEingang({ name: r.name, lat: lat, fam: r.family,""")
# 5 · Eigene Pflanze: Name und Latein sind die der Art, die Sorte steht im Feld, das die App dafür schon hat (`variety`, im Garten „Sorte, z. B. San Marzano“).
#     So finden Ernte, Aussaat, Rezepte, Licht, Mischkultur und Lina die Pflanze wie jede andere
ers('pflanze', """    // Duplikat-Check: gleiche Latein-Name oder gleiche Name+Date innerhalb 24h
""", """    var so = _gsSorteLesen(r.latin), neue = so.sorte.toLowerCase(), unklar = null;
    // Duplikat-Check: gleiche Latein-Name oder gleiche Name+Date innerhalb 24h
""")
ers('dieselbesorte', """        var sameLat = r.latin && p.lat && (String(p.lat).toLowerCase() === String(r.latin).toLowerCase());
""", """        var ps = _gsSorteLesen(p.lat), seine = String(p.variety || ps.sorte).toLowerCase();
        if (neue && seine && neue !== seine) return false;   // v33.NEUO: Zwei verschiedene Sorten sind zwei Pflanzen
        var sameLat = r.latin && p.lat && (String(p.lat).toLowerCase() === String(r.latin).toLowerCase() || (!!(neue || seine) && """ + Z('ganzesbinom', "_gsNormLatVoll(ps.sorte ? ps.ohne : p.lat) === _gsNormLatVoll(so.sorte ? so.ohne : r.latin)", "_gsNormLat(p.lat) === _gsNormLat(r.latin)") + """));
""")
ers('nachfragen', """        return sameLat || (sameName && recent);
      });
      if (dup) {
        if (typeof gsToast === 'function') gsToast('„' + r.name + '" ist schon bei deinen Pflanzen 🌱', 'info');
""", """        if (neue !== seine) { if (sameLat || (sameName && recent)) unklar = unklar || p; return false; }
        return sameLat || (sameName && recent);
      });
      // Nennt nur eine Seite eine Sorte, weiss nur die Person, ob es dieselbe Pflanze ist. „Dieselbe“, Escape und ein Tipp daneben legen nichts an
      if (!dup && unklar) {
        var wer = _gsPersonJetzt(), weitere = await gsConfirmModal({ title: _gsSatz('Eine weitere Pflanze?'),
          message: neue ? _gsSatz('„{1}“ steht schon ohne Sorte bei deinen Pflanzen. Ist „{2}“ eine weitere?', unklar.name, so.sorte) : _gsSatz('„{1}“ (Sorte „{2}“) ist schon bei deinen Pflanzen. Ist das hier eine weitere?', unklar.name, unklar.variety || _gsSorteAus(unklar.lat)),
          ok: _gsSatz('Eine weitere'), cancel: _gsSatz('Dieselbe') });
        if (""" + Z('personfrage', "_gsPersonAnders(wer)", "false") + """) return;   // während der Frage abgemeldet
        if (!weitere) dup = unklar;
      }
      if (dup) {
        if (typeof gsToast === 'function') gsToast('„' + r.name + '" ist schon bei deinen Pflanzen 🌱', 'info');
""")
ers('pflanze', """      lat: r.latin || '',
      cat: r.category || '',
      water: 2,""", """      lat: so.sorte ? so.ohne : r.latin || '',
      cat: r.category || '',
      water: 2,""")
ers('pflanze', """      diary: []
    };
    if (typeof myPlants === 'undefined' || !Array.isArray(myPlants)) {
      window.myPlants = [];""", """      diary: []
    };
    if (so.sorte) newPlant.variety = so.sorte;   // v33.NEUO: dasselbe Feld wie bei einer Pflanzung im Garten. Name und Latein bleiben die der Art, darunter suchen Ernte, Rezepte, Licht und Lina
    if (typeof myPlants === 'undefined' || !Array.isArray(myPlants)) {
      window.myPlants = [];""")
# Das Feld „Sorte (optional)“ gibt es im Garten-Formular. Das Formular der eigenen Pflanzen bekommt dasselbe: Eine Sorte der KI lässt sich so ändern und löschen, und von Hand eintragen
ers('formfeld', """      <div>
        <label style="display:block;font-size:var(--fs-sm);font-weight:700;color:var(--text2);margin-bottom:4px;">Spitzname (optional)</label>
""", """      <div>
        <label for="mp-variety" style="display:block;font-size:var(--fs-sm);font-weight:700;color:var(--text2);margin-bottom:4px;">Sorte (optional)</label>
        <input id="mp-variety" type="text" maxlength="60" placeholder="z.B. San Marzano" style="width:100%;padding:11px 13px;border:1.5px solid var(--border);border-radius:var(--r-md);font-size:var(--fs-md);font-family:inherit;background:var(--input-bg);color:var(--text);box-sizing:border-box;">
      </div>
      <div>
        <label style="display:block;font-size:var(--fs-sm);font-weight:700;color:var(--text2);margin-bottom:4px;">Spitzname (optional)</label>
""")
ers('formleer', """  document.getElementById('mp-nick').value = '';
  document.getElementById('mp-emoji').value = '🌿';
""", """  document.getElementById('mp-nick').value = '';
  document.getElementById('mp-variety').value = '';
  document.getElementById('mp-emoji').value = '🌿';
""")
ers('formlesen', """  document.getElementById('mp-nick').value = p.nick || '';
""", """  document.getElementById('mp-nick').value = p.nick || '';
  document.getElementById('mp-variety').value = p.variety || '';
""")
ers('formaendern', """      name:  name,
      nick:  document.getElementById('mp-nick').value.trim(),
""", """      name:  name,
      nick:  document.getElementById('mp-nick').value.trim(),
      variety: document.getElementById('mp-variety').value.trim(),   // v33.NEUO
""")
ers('formneu', """      name,
      nick:  document.getElementById('mp-nick').value.trim(),
""", """      name,
      nick:  document.getElementById('mp-nick').value.trim(),
      variety: document.getElementById('mp-variety').value.trim(),   // v33.NEUO
""")
# In den Garten: Art und Sorte getrennt, jede in ihrem Feld
ers('gartensorte', """  try { var notesEl = document.getElementById('mp-notes'); if (notesEl) notesEl.value = d.latin || ''; } catch(_){}
""", """  var so = _gsSorteLesen(d.latin);   // v33.NEUO: Latein und Sorte, jedes in seinem Feld
  try { var notesEl = document.getElementById('mp-notes'); if (notesEl) notesEl.value = so.sorte ? so.ohne : d.latin || ''; document.getElementById('mp-variety').value = so.sorte; } catch(_){}
""")
ers('gartensorte', """notes: document.getElementById('mp-notes').value.trim() };
      closeModal('modal-addplant');""", """notes: document.getElementById('mp-notes').value.trim(), sorte: document.getElementById('mp-variety').value.trim() };
      closeModal('modal-addplant');""")
ers('gartensorte', """            if (fNotes && pf && pf.notes) { fNotes.value = pf.notes; }
""", """            if (fNotes && pf && pf.notes) { fNotes.value = pf.notes; }
            if (pf && pf.sorte) document.getElementById('plant-variety').value = pf.sorte;
""")
ers('pflanzenkarte', """        '<div class="plant-card-name">' + escHtml(p.name) + '</div>' +
""", """        '<div class="plant-card-name">' + escHtml(p.name) + '</div>' +
        (p.variety ? '<div class="plant-card-loc">' + escHtml(_gsSatz('Sorte {1}', p.variety)) + '</div>' : '') +   // v33.NEUO: Zwei „Fensterblatt“ sind zwei Sorten
""")
ers('pflanzensuche', """    if ((p.lat||'').toLowerCase().includes(ql)) return true;       // Latin-Name
""", """    if ((p.lat||'').toLowerCase().includes(ql)) return true;       // Latin-Name
    if (String(p.variety||'').toLowerCase().includes(ql)) return true;   // v33.NEUO: Sorte
""")
ers('suchtext', """      var hay = (p.name || '') + ' ' + (p.lat || '') + ' ' + (p.fam || '');
""", """      var hay = (p.name || '') + ' ' + (p.lat || '') + ' ' + (p.variety ? p.variety + ' ' : '') + (p.fam || '');
""")
ers('grossesuche', """      var s = fuzzyScore(q, hay);
      if (s > 30) hits.push({
        type:'plant', label:_gsEmoji(p.emoji, '🌿') + ' ' + (p.name || 'Pflanze'),
        sub:(p.nick ? p.nick : '') + (p.lat ? (p.nick ? ' · ' : '') + p.lat : ''),
""", """      var s = Math.max(fuzzyScore(q, hay), fuzzyScore(q, p.variety));   // v33.NEUO: Je weiter hinten ein Wort steht, desto weniger zählt es. Die Sorte steht ganz hinten
      if (s > 30) hits.push({
        type:'plant', label:_gsEmoji(p.emoji, '🌿') + ' ' + (p.name || 'Pflanze'),
        sub:[p.nick, p.lat, p.variety].filter(Boolean).join(' · '),
""")
# Der Export: Bisher stand eine Sorte der KI mit im Latein, jetzt hat sie ihre Spalte
ers('export', """'Name,Lateinisch,Familie,Kategorie,Hinzugefügt,""", """'Name,Lateinisch,Familie,Kategorie,Sorte,Hinzugefügt,""")
ers('export', """        esc(p.cat || ''),
        esc(added),""", """        esc(p.cat || ''),
        esc(p.variety || ''),   // v33.NEUO
        esc(added),""")
ers('linawahl', """      var dazu = datum(p.added);
      teile = [dazu ?""", """      var dazu = datum(p.added), art = _gsLinaKartenText(p.variety, 30);
      teile = [art ? _gsSatz('Sorte „{1}"', art) : '', dazu ?""")
# 5b · Lina und der Scan-Chat: „essbar“ aus der Liste ist eine Angabe zur Art
# 5b · Der gespeicherte Scan (Bilder-Galerie, `openScanHistoryDetail`): „Essbar“ der Art steht nicht bei einer Sorte. Eine Zeile in einer geschützten Funktion, nur vorsichtiger
ers('verlauf', "var _essbar = (sp && !_kiWarntV && !_gsScanNurArt(e, sp)) ?", "var _essbar = (sp && !_kiWarntV && !_gsScanNurArt(e, sp) && !_gsSorteDa(e.latin)) ?")
ers('lina', """      return l ? 'Liste: ' + _gsLinaGiftWort(l.tox) + ', ' + (l.essbar ? 'essbar' : 'nicht als essbar geführt') : 'nicht in der Liste, Giftigkeit nicht geprüft';
    };""", """      var so = _gsSorteDa(lat) ? ' (nur die Art geprüft)' : '';   // v33.NEUO: Ein Zierkürbis ist auch ein Kürbis. Der Zusatz steht hinter jeder Zusage und nur dort: Was die Liste vor der Art warnt, gilt auch für die Sorte
      return l ? 'Liste: ' + _gsLinaGiftWort(l.tox) + """ + Z('linaentwarnung', "(l.tox === 0 ? so : '')", "so") + """ + ', ' + (l.essbar ? 'essbar' + so : 'nicht als essbar geführt') : 'nicht in der Liste, Giftigkeit nicht geprüft';
    };""")
ers('lina', """    var liste = function (l) {
      if (tier) {""", """    var liste = function (l, lat) {
      if (tier) {""")
ers('lina', """mit(liste(haupt)) + '.');""", """mit(liste(haupt, r.latin)) + '.');""")
ers('linaalt', """nm(a) + mit(liste(_gsScanLinaListe(a))) +""", """nm(a) + mit(liste(_gsScanLinaListe(a), a.latin)) +""")
ers('chat', """  var txt;
  // S0b: die Stufe 0 der Art""", """  var txt, so = geprueft && _gsSorteDa(r && r.latin) ? ' (nur die Art geprüft)' : '';   // v33.NEUO: hinter jeder Zusage, nie hinter einer Warnung
  // S0b: die Stufe 0 der Art""")
ers('chat', """  else if (geprueft && n != null) txt = 'Toxizität: ' + n + '/5';
""", """  else if (geprueft && n != null) txt = 'Toxizität: ' + n + '/5' + """ + Z('chatentwarnung', "(n < 1 ? so : '')", "so") + """;
""")
ers('chat', """(ze.zustand === 'essbar' ? 'ja' : (ze.zustand === 'bedingt' ? (ze.nurArt ?""", """(ze.zustand === 'essbar' ? 'ja' + so : (ze.zustand === 'bedingt' ? (""" + Z('chatbedingt', "so ? 'nicht zusagen (die Liste führt nur die Art: leicht giftig, nur bedingt essbar; die Sorte ist nicht geprüft)' : ") + """ze.nurArt ?""")
# 5d · „Andere Möglichkeiten“ und Gegenprobe
ers('alttox', """      var lat = String(a.latin).toLowerCase().trim();
      for (var i = 0; i < DB.length; i++) {
        if (String(DB[i].lat || '').toLowerCase().trim() !== lat) continue;""", """      // v33.NEUO: Gattung und Art entscheiden, bei einer Kreuzung mit oder ohne ihr „x“. Eine Sorte, ein Autor oder ein Rang dahinter nimmt einer Warnung nichts
      var roh = String(a.latin).toLowerCase().trim(), w = roh.replace(/×/g, ' x ').split(/\\s+/).filter(function (x) { return x && x !== 'x'; }), lat = w.slice(0, 2).join(' '), l;
      var arten = """ + Z('altkreuzung', "[roh, lat, w[0] + ' x ' + w[1], w[0] + ' × ' + w[1], 'x ' + lat]", "[roh, roh.split(/\\s+/).slice(0, 2).join(' ')]") + """;
      for (var i = 0; i < DB.length; i++) {
        l = String(DB[i].lat || '').toLowerCase().trim(); if (!l || arten.indexOf(l) < 0) continue;""")
ers('altnurwarnung', """        if (typeof tx === 'number') ausDB = Math.max(ausDB == null ? -1 : ausDB, tx);
        if (DB[i].toxic === true)""", """        if (typeof tx === 'number' && (l === roh || tx >= 1)) ausDB = Math.max(ausDB == null ? -1 : ausDB, tx);   // … und die Stufe 0 der Art gilt für „Prunus dulcis (Bittermandel)“ nicht
        if (DB[i].toxic === true)""")
ers('altmarke', """  if (atox === 0 && a.edible === true && _gsListeZumEssen(""", """  if (atox === 0 && a.edible === true && !_gsSorteDa(a.latin) && _gsListeZumEssen(""")
ers('gegenprobe', """  if (L.zustand === 'essbar') return aus('zustimmung', 'einig', '🍽️',""", """  if (L.zustand === 'essbar' && _gsSorteDa(r && r.latin)) return aus('nicht_pruefbar', 'sorte', '⚠️',   // v33.NEUO
    _gsSatz('Nicht gegengeprüft: Unsere Artenliste führt die Art, aber nicht „{1}“ — das ist keine Zustimmung.', _gsSorteAus(r.latin) || String(r.latin)) + ' ' + vorsicht);
  if (L.zustand === 'essbar') return aus('zustimmung', 'einig', '🍽️',""")
# 6 · Die Anweisung an die KI: eine Zeile, kein neues Feld
ers('prompt', """    '- edible/toxic = true|false · toxicity = Zahl 0..5 (0=ungiftig, 5=tödlich).\\n' +
""", """    '- name = deutscher Name der ART, ohne Sorte. latin = Gattung und Art. Erkennst du die SORTE sicher (Etikett oder unverwechselbare Zeichnung), hänge sie in einfachen Anführungszeichen an: Monstera deliciosa \\'Thai Constellation\\'. Sonst weglassen, nie raten.\\n' +
    '- edible/toxic = true|false · toxicity = Zahl 0..5 (0=ungiftig, 5=tödlich).\\n' +
""")
assert not OHNE - GENUTZT, OHNE - GENUTZT
io.open(P, 'w', encoding='utf-8').write(t); print('ok ohne', ','.join(sorted(OHNE)) or '-')
if '--liste' in sys.argv: print(' '.join(sorted(GENUTZT)))
