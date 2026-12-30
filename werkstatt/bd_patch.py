# bd_patch.py <repo> [ohne=<id>] — v33.NEUD: Bänder, die etwas anbieten, wohnen auf der Startseite (Installations-Hinweis iPhone, „Battle fortsetzen?“, Probeabo, Standort)
import io, sys
W = sys.argv[1].rstrip('/'); OHNE = set(a[5:] for a in sys.argv[2:] if a.startswith('ohne=')); P = W + '/index.html'; t = io.open(P, encoding='utf-8').read()
def ers(k, a, b):
    global t
    if k in OHNE: return
    assert t.count(a) == 1, (k, t.count(a), a[:110]); t = t.replace(a, b)

# 1 · der Kasten und seine eine Regel
ers('stil', "#gs-task-note:active{transform:rotate(-1.5deg) scale(.94);}\n", """#gs-task-note:active{transform:rotate(-1.5deg) scale(.94);}
/* v33.NEUD: Bänder der Startseite (_gsBand) — immer nur das erste; geht es weg, kommt das nächste */
#gs-baender{position:fixed;left:12px;right:12px;bottom:calc(var(--sb) + var(--tab-h) + 14px);z-index:5;}
""" + ('' if 'einzeln' in OHNE else "#gs-baender > :not(:first-child){display:none!important;}\n"))
ers('band', "function _gsOrtHinweis(zeigen) {\n", """// v33.NEUD · Ein Band, das etwas anbietet (Ort wählen, App installieren, Battle fortsetzen, Abo verlängern), wohnt auf der Startseite. Am <body> lag es über dem Auslöser
// des Scanners und über Linas Eingabefeld, bis jemand es schloss. Wer ein weiteres baut, gibt es hier ab und setzt ihm keinen eigenen Platz.
function _gsBand(el) {
  var heim = document.getElementById('screen-home'), k = document.getElementById('gs-baender');
  if (!heim) return false;
  if (!k) { k = document.createElement('div'); k.id = 'gs-baender'; heim.appendChild(k); }
  k.appendChild(el);
  return true;
}
function _gsOrtHinweis(zeigen) {
""")

# 2 · die vier Bänder
ers('ort', "b.style.cssText = 'position:fixed;bottom:calc(var(--sb) + var(--tab-h) + 14px);left:12px;right:12px;z-index:5;background:var(--card);", "b.style.cssText = 'background:var(--card);")
ers('ort', "    heim.appendChild(b);\n", "    _gsBand(b);\n")
ers('battle', "b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 70px);z-index:var(--z-toast,9999);background:linear-gradient(135deg,#5e35b1,#7e57c2);", "b.style.cssText = 'background:linear-gradient(135deg,#5e35b1,#7e57c2);")
i = t.index("    b.id = 'gs-battle-resume-banner';"); j = t.index("    document.body.appendChild(b);\n", i)
if 'battle' not in OHNE: t = t[:j] + "    _gsBand(b);\n" + t[j + len("    document.body.appendChild(b);\n"):]
ers('ios', "b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:8500;background:linear-gradient(135deg,#1a3d1a,#2e7d32);", "b.style.cssText = 'background:linear-gradient(135deg,#1a3d1a,#2e7d32);")
i = t.index("    b.id = 'gs-ios-install-banner';"); j = t.index("    document.body.appendChild(b);\n", i)
if 'ios' not in OHNE: t = t[:j] + "    _gsBand(b);\n" + t[j + len("    document.body.appendChild(b);\n"):]
ers('abo', "banner.style.cssText = 'position:fixed;left:14px;right:14px;bottom:calc(var(--tab-h,64px) + var(--sb,0px) + 12px);background:var(--fill-warn);", "banner.style.cssText = 'background:var(--fill-warn);")
ers('abo', "box-shadow:var(--elev-3);z-index:var(--z-overlay,8000);displa", "box-shadow:var(--elev-3);displa")
i = t.index("  banner.id = 'gs-trial-banner';"); a = "  document.body.appendChild(banner);\n"; j = t.index(a, i)
if 'abo' not in OHNE: t = t[:j] + "  _gsBand(banner);\n" + t[j + len(a):]
ers('sekunden', """  // Auto-hide nach 12s falls nicht interagiert.
  setTimeout(function(){ try { banner.remove(); } catch(_){} }, 12000);
""", """  // Geht nach zwölf Sekunden von selbst — nach zwölf, in denen es wirklich zu sehen ist. Auf einem anderen Bildschirm oder unter einem Fenster läuft die Zeit nicht.
  var rest = GS_PROBEABO_BAND_S, takt = setInterval(function () {
    if (!banner.isConnected) { clearInterval(takt); return; }
    var r = banner.getBoundingClientRect(), o = r.width ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
    if (o && banner.contains(o)) rest--;
    if (rest <= 0) { clearInterval(takt); banner.remove(); }
  }, 1000);
""")
ers('sekunden', "function gsShowTrialEndingBanner(hoursLeft) {\n", "var GS_PROBEABO_BAND_S = 12;\nfunction gsShowTrialEndingBanner(hoursLeft) {\n")

# 3 · beim Abmelden gehen sie mit der Person
ers('abmelden', "  } catch(_){}\n}\n\nfunction _gsAbmeldenFelder(){", """  } catch(_){}
  // v33.NEUD: die Bänder der Startseite, und das angefangene Battle dahinter — sonst bot die App der nächsten Person an, es fortzusetzen (sessionStorage überlebt das Abmelden)
  try { var k = document.getElementById('gs-baender'); if (k) k.remove(); _gsBattleClearPersist(); } catch(_){}
}

function _gsAbmeldenFelder(){""")
io.open(P, 'w', encoding='utf-8').write(t); print('ok')
