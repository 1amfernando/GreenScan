# at_patch.py <worktree> [ohne=a,b] [--liste] — „Von innen gesehen“: von der Infokarte ins Atelier (v33.NEUA)
import io, sys
GENUTZT = set()
W = sys.argv[1].rstrip('/') + '/'; OHNE = set(x for a in sys.argv[2:] if a.startswith('ohne=') for x in a[5:].split(',')); P = W + 'index.html'; t = io.open(P, encoding='utf-8').read()
def Z(s, an, aus=''):
    GENUTZT.add(s); return aus if s in OHNE else an
def ers(i, alt, neu, n=1):
    global t; GENUTZT.add(i)
    assert t.count(alt) == n, (i, t.count(alt), alt[:140])
    if i not in OHNE: t = t.replace(alt, neu)
# 1 · Welche Ansicht passt zu dieser Art?
ers('_', """window.gsAtelierOeffnen = gsAtelierOeffnen;
""", """window.gsAtelierOeffnen = gsAtelierOeffnen;

// v33.NEUA · Von der Infokarte ins Atelier: ein Knopf unter allen Warnungen, auch unter den Gegenanzeigen einer Heilpflanze (sie kommen nach). Er steht nur, wo der Bauplan der GATTUNG zur Ansicht passt (_gsM3dBauplan):
// Einem Trüffel fehlen Hut und Lamellen, einem Kaktus die Blätter; Moose, Flechten, Algen und Tiere haben dort keine Ansicht. Gezeigt wird ein Modell
// oder eine andere Art, und das sagt der Knopf. Über Gift und Essbarkeit sagt er nichts.
var GS_AK_BLATT = /^(strauch|dolde|koerbchen|koerbchen_zunge|koerbchen_roehre|kreuz|lippe|schmetterling|fuenf|fuenf_verwachsen|kolben|allgemein)$/;   // Pflanzen mit gewöhnlichen Laubblättern
var GS_AK_NICHT = /^(sedum|hylotelephium|portulaca|zamioculcas|amaranthus|amarantus|calluna|erica|batrachium|atriplex (arenari|laciniat|tataric|rose|halimus|sibiric)\w*|senecio (rowleyanus|radicans|herreianus|citriformis)|alisma (natans|elisma|parnassifolium|arcuatum)|helosciadium inundatum|menyanthes nymphaeoides|(persicaria|polygonum) amphibi(a|um)|ranunculus (aquatilis|fluitans|trichophyllus|circinatus|peltatus|penicillatus|hederaceus|baudotii)|craterellus (cornucopioides|lutescens))( |$)/;   // hier passte das Modell nicht: Spaltöffnungen nachts offen, ein anderer Aufbau, Nadelblätter, Kugelblätter, Blätter unter oder auf dem Wasser, eine glatte Unterseite
var GS_AK_BAUM = { fagus: 'buche', betula: 'birke', populus: 'pappel', malus: 'apfel', picea: 'fichte' };   // die fünf Bäume des Ateliers
function _gsAkAtelier(sp) {
  var b = """ + Z('bauplan', "_gsM3dBauplan(sp) || ''", "_gsM3dBauplan(sp) || (sp.cat === 'pilz' ? 'lamellen' : sp.cat === 'baum' ? 'laubbaum' : 'allgemein')") + """, bin = _gsM3dBinom(sp && sp.lat), g = bin.split(' ')[0], baum = b === 'laubbaum' || b === 'nadelbaum', unter = (/^(lamellen|roehren|leisten|stacheln)(_|$)/.exec(b) || [])[1], szene, feld = '', wert = '', name, satz;
  """ + Z('nicht', "if (GS_AK_NICHT.test(bin)) return '';\n  ") + """if (unter) {
    szene = 'pilz'; feld = 'unter'; wert = unter; name = _gsSatzHtml('Ein Pilz von innen, in 3D');
    satz = (unter === 'roehren' ? _gsSatzHtml('Hut, Röhren, Sporen und Myzel.') : unter === 'leisten' ? _gsSatzHtml('Hut, Leisten, Sporen und Myzel.') : unter === 'stacheln' ? _gsSatzHtml('Hut, Stacheln, Sporen und Myzel.') : _gsSatzHtml('Hut, Lamellen, Sporen und Myzel.')) +
      ' ' + _gsSatzHtml('Ein Modell zum Anschauen, nicht zum Bestimmen.');
  } else if (baum) {
    var art = _gsNachschlag(GS_AK_BAUM, g, b === 'nadelbaum' ? 'fichte' : 'buche');
    szene = 'baum'; feld = 'baum'; wert = art; name = _gsSatzHtml('Ein Baum von innen, in 3D');
    satz = _gsSatzHtml('Krone, Rinde, Holz und Wurzel. Gezeigt wird: {1}.', escHtml(art === 'fichte' ? _gsSatz('Fichte') : art === 'birke' ? _gsSatz('Birke') : art === 'pappel' ? _gsSatz('Pappel') : art === 'apfel' ? _gsSatz('Apfelbaum') : _gsSatz('Buche')));
  } else if (GS_AK_BLATT.test(b)""" + Z('wasser', " && sp.cat !== 'alge'") + """) {   // unter „alge“ führt die Liste auch Blütenpflanzen im Wasser
    szene = 'blatt-innen'; name = _gsSatzHtml('Ein Blatt von innen, in 3D');
    satz = _gsSatzHtml('Licht, Wasser, Sauerstoff: So arbeitet ein Blatt.') + ' ' + _gsSatzHtml('Ein Modell, nicht diese Art.');
  } else return '';
  return '<button type="button" class="ak-atelier" onclick="gsAtelierOeffnen(\\'' + _gsOcStr(szene) + '\\',this""" + Z('regler', "' + (wert ? ',{' + feld + ':\\'' + _gsOcStr(wert) + '\\'}' : '') + '") + """)"><span class="ak-atk-bild"><img src="' + GS_ATELIER_ORT + (unter ? 'karte-pilz.webp' : baum ? 'karte-pflanze.webp' : """ + Z('blattbild', "'karte-blatt.webp'", "'karte-pflanze.webp'") + """) +
    '" alt="" """ + Z('bildweg', 'onerror="this.remove()" ') + """loading="lazy" decoding="async" width="480" height="360"></span><span><b>' + name + '</b><i>' + satz + '</i></span></button>';
}
""")
# 2 · Die Startwerte gehen mit, und „Zurück“ führt dorthin, wo man herkam
ers('_', "async function gsAtelierOeffnen(szene, knopf) {", "async function gsAtelierOeffnen(szene, knopf, regler) {   // v33.NEUA: `regler`: womit die Ansicht beginnt (Röhren statt Lamellen, Fichte statt Buche)")
ers('_', "      szene: szene, sprache: (window.gsI18n && gsI18n.getLang) ? gsI18n.getLang() : 'de', basis: GS_ATELIER_ORT,\n", "      szene: szene, regler: regler || {}, sprache: (window.gsI18n && gsI18n.getLang) ? gsI18n.getLang() : 'de', basis: GS_ATELIER_ORT,\n")
ers('_', "    var auf = GSAtelier.oeffnen({\n", """    // v33.NEUA: Von der Karte einer Pflanze aus beginnt man IM Blatt, und dann ist dort der Anfang: Pfeil, Escape und „Zurück“ führen zur Karte, nicht erst zum ganzen Blatt und zum Baum
    var ueber = function (x) { var d = szene === 'blatt-innen' && GSAtelier._szenen[szene]; if (d) d.eltern = x; };
    var auf = GSAtelier.oeffnen({
""")
ers('_', "      ereignis: function () { _gsHistSyncBald(); },\n      amEnde: function () {\n", "      ereignis: function (was) { " + Z('zurueck', "if (was === 'szene') ueber(null); ") + "_gsHistSyncBald(); },\n      amEnde: function () {\n" + Z('kehrt', "        ueber('blatt');\n") + Z('frei', "        if (knopf) knopf.removeAttribute('aria-busy');   // geschlossen, solange es noch lädt: der Knopf gilt sofort wieder\n"))
ers('gewollt', "    if (_gsPerson() !== wer) return false;\n    if (nr !== _gsAtelierNr", "    if (_gsPerson() !== wer) return false;\n    if (knopf && !_gsSichtbar(knopf)) return false;      // v33.NEUA: die Karte ist zu oder zeigt inzwischen eine andere Art\n    if (nr !== _gsAtelierNr")
# 3 · Auf der Karte: unter den Tasten und dem Heilpflanzen-Profil, vor „Ähnliche Arten“ — keine Warnung rückt tiefer
for _b in ('pflanze', 'pilz'):
    ers('kachelbild', '<img src="assets/atelier/1/karte-' + _b + '.webp" alt="" loading="lazy" decoding="async" width="480" height="360"><span data-i18n="atelier_', '<img src="assets/atelier/1/karte-' + _b + '.webp" alt="" onerror="this.remove()" loading="lazy" decoding="async" width="480" height="360"><span data-i18n="atelier_')
ers('_', """data-medicinal-lat="' + escHtml(sp.lat || '') + '"></div>' + aehnlich + '</div>';""", """data-medicinal-lat="' + escHtml(sp.lat || '') + '"></div>' + """ + ('' if OHNE & {'unten', 'heil'} else '_gsAkAtelier(sp) + ') + """aehnlich + '</div>';   // v33.NEUA: der Weg ins Atelier""")
GENUTZT.update(('unten', 'heil'))
if 'heil' in OHNE:   # der erste Platz: am Ende des Texts, über den Tasten und den Gegenanzeigen
    a = """      (_wenig ? '<p class="ak-wenig">' + _gsSatzHtml('Zu dieser Art steht bei uns noch wenig.') + '</p>' : '') +\n"""; assert t.count(a) == 1; t = t.replace(a, a + "      _gsAkAtelier(sp) +\n")
if 'unten' in OHNE:
    a = """  var html = '<div class="ak">' + kopfHtml + (warnHtml ?"""; assert t.count(a) == 1; t = t.replace(a, """  var html = '<div class="ak">' + kopfHtml + _gsAkAtelier(sp) + (warnHtml ?""")
# 4 · Aussehen: dieselbe dunkle Bildfläche wie im Gartenwissen, daneben Text auf der Karte
ers('_', """.ak-tun{padding:22px 18px 0;}
""", """/* v33.NEUA · „Von innen, in 3D“: der Weg ins Atelier */
.ak-atelier{display:flex;align-items:stretch;gap:14px;width:calc(100% - 36px);margin:22px 18px 0;padding:0;border:1px solid var(--border);border-radius:var(--r-lg);overflow:hidden;background:var(--card);color:var(--text);font-family:inherit;text-align:left;cursor:pointer;}
.ak-atelier:active{transform:scale(.985);}
.ak-atk-bild{position:relative;flex:0 0 104px;min-height:88px;background:#0b1a15;}
.ak-atk-bild img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
.ak-atelier b,.ak-atelier i{display:block;overflow-wrap:break-word;}
.ak-atelier b{padding:12px 14px 0 0;font-size:var(--fs-md);font-weight:700;line-height:1.3;}
.ak-atelier i{padding:3px 14px 12px 0;font-style:normal;font-size:var(--fs-sm);line-height:1.45;color:var(--muted);}
.ak-atelier[aria-busy="true"]{pointer-events:none;}
.ak-tun{padding:22px 18px 0;}
""")
ers('_', """.gs-atk-kachel[aria-busy="true"]::after{content:"";""", """.gs-atk-kachel[aria-busy="true"]::after,.ak-atelier[aria-busy="true"] .ak-atk-bild::after{content:"";""")
ers('_', """@media (prefers-reduced-motion:reduce){.gs-atk-kachel,.gs-atk-kachel::after{transition:none;animation-duration:2.4s;}}""", """@media (prefers-reduced-motion:reduce){.gs-atk-kachel,.gs-atk-kachel::after,.ak-atelier[aria-busy="true"] .ak-atk-bild::after{transition:none;animation-duration:2.4s;}}""")
io.open(P, 'w', encoding='utf-8').write(t); print('ok ohne', ','.join(sorted(OHNE)) or '-')
if '--liste' in sys.argv: print(' '.join(sorted(x for x in GENUTZT if x != '_')))
assert not (OHNE - GENUTZT), 'unbekannt: ' + ','.join(OHNE - GENUTZT)
