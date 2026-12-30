# sm_patch.py <repo> [ohne=<id>] — schmale Telefone: fünf Fenster ragten seitlich hinaus, lange Titel lagen unter der Schliess-Taste
import io, sys
W = sys.argv[1].rstrip('/'); OHNE = set(a[5:] for a in sys.argv[2:] if a.startswith('ohne=')); P = W + '/index.html'; t = io.open(P, encoding='utf-8').read()
def ers(i, alt, neu, n=1):
    global t
    assert t.count(alt) == n, (i, t.count(alt), alt[:120])
    if i not in OHNE: t = t.replace(alt, neu)
# Ein Rasterfeld wird nie schmaler als sein breitester Inhalt; min-width:0 am Auswahlfeld allein hilft nicht, es muss am Label stehen
ers('eg', ".gs-eg-wahl label{display:flex;flex-direction:column;gap:3px;font-size:var(--fs-xs);", ".gs-eg-wahl label{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:var(--fs-xs);")
# Preis und Käufer: auf dem Telefon untereinander, sonst nebeneinander
ers('ernte', """'<div style="display:flex;gap:5px;">' +
              '<input id="ernte-price" type="number" step="0.10" min="0" placeholder="Preis CHF (bei Verkauf)" style="flex:1;""", """'<div style="display:flex;flex-wrap:wrap;gap:5px;">' +
              '<input id="ernte-price" type="number" step="0.10" min="0" placeholder="Preis CHF (bei Verkauf)" style="flex:1 1 190px;min-width:0;""")
ers('ernte', """placeholder="Käufer (optional)" style="flex:1;""", """placeholder="Käufer (optional)" style="flex:1 1 190px;min-width:0;""")
# „Ähnliche Arten“ im Artenblatt sind seit v33.169 (Infokarte) neu gebaut: Dort passt jeder Name.
# Meine Sammlungen: das Feld gibt nach, nicht der Knopf
ers('samml', """'<input id="gs-coll-new" placeholder="'+_gsCollT('coll_new_placeholder','Neue Sammlung…')+'" maxlength="60" style="flex:1;""", """'<input id="gs-coll-new" placeholder="'+_gsCollT('coll_new_placeholder','Neue Sammlung…')+'" maxlength="60" style="flex:1;min-width:0;""")
# Über GreenScan: lange Wörter aus alten Einträgen (Funktionsnamen) brechen um, statt aus dem Fenster zu laufen
ers('ueber', """    <!-- Scrollable Content -->
    <div style="padding:18px 20px;overflow-y:auto;color:var(--text);-webkit-overflow-scrolling:touch;">

      <!-- Aktuelle Version Highlight""", """    <!-- Scrollable Content -->
    <div style="padding:18px 20px;overflow-y:auto;overflow-wrap:anywhere;color:var(--text);-webkit-overflow-scrolling:touch;">

      <!-- Aktuelle Version Highlight""")
# Kein Titel unter der Schliess-Taste. Sie liegt fest in der Ecke, und ein langer Titel lief darunter durch: „Weisser Knollenblätterpilz" bei 360 px, „Meine Sammlungen" bei 320 px
ers('titel', """.mhdr h2{font-family:"Playfair Display",serif;font-size:var(--fs-xl);font-weight:800;color:var(--g-dark);}
""", """.mhdr h2{font-family:"Playfair Display",serif;font-size:var(--fs-xl);font-weight:800;color:var(--g-dark);}
/* v33.NEUW: Die Schliess-Taste liegt fest in der Ecke. Ein Titel lässt ihr Platz und bricht um, statt darunter durchzulaufen („Weisser Knollenblätterpilz" bei 360 px). */
.modal-close-btn ~ .mhdr h2, .modal-close-btn ~ #modal-content .mhdr h2{padding-right:44px;}
#gs-nl-body > :first-child h2, #gs-nl-body > :first-child h3, #gs-nl-body > h2:first-child, #gs-nl-body > h3:first-child, .modal-close-btn + h3{padding-right:40px;}
@media (max-width:340px){ .modal-close-btn ~ .mhdr .memoji{font-size:30px;} }   /* „Benachrichtigungen" ist ein einziges Wort und bricht nicht um */
""")
ers('titel', """h += '<div style="font-size:var(--fs-xl);font-weight:900;color:var(--text);">⚔️ ' + _t('battle_title','Quiz-Battles') + '</div>';""", """h += '<div style="font-size:var(--fs-xl);font-weight:900;color:var(--text);padding-right:40px;">⚔️ ' + _t('battle_title','Quiz-Battles') + '</div>';""")
ers('titel', """var h = '<div style="font-size:var(--fs-lg);font-weight:800;margin-bottom:12px;">⚙️ Profil & Privatsphäre</div>';""", """var h = '<div style="font-size:var(--fs-lg);font-weight:800;margin-bottom:12px;padding-right:40px;">⚙️ Profil & Privatsphäre</div>';""")
io.open(P, 'w', encoding='utf-8', newline='').write(t); print('ok')
