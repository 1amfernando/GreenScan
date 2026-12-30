# ob_patch.py <worktree> [ohne=ort,farbe,rest,fenster,zeile] — das Offline-Schild steht IN der Kopfleiste statt auf ihren Knöpfen; das Fenster dahinter sagt, was stimmt (v33.NEUO)
import io, sys
W=sys.argv[1].rstrip('/')+'/'; ohne=set((sys.argv[2].split('=')[1] if len(sys.argv)>2 else '').split(','))
P='index.html'; t=io.open(W+P,encoding='utf-8').read()
def eins(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
if 'ort' not in ohne:
    eins(".tb-right{display:flex;gap:5px;}\n",""".tb-right{display:flex;gap:5px;min-width:0;}
.topbar > div:first-child,.tb-right > button{flex-shrink:0;}
/* v33.NEUO: Das Verbindungs-Schild (Offline · Sync · N offen) steht IN der Leiste. Vorher klebte es fest oben rechts über allem: auf der Glocke und dem Menü, in jedem
   Fenster auf dem Schliessen-Knopf. Reicht der Platz nicht (320 px), rutscht das Wort in die zweite, verborgene Zeile und das Zeichen bleibt stehen. */
#gs-status-badge{display:none;flex:0 1 auto;min-width:26px;height:26px;align-self:center;flex-wrap:wrap;justify-content:center;overflow:hidden;gap:0 5px;padding:0 9px;margin-left:8px;border-radius:var(--r-pill);
  color:#fff;font-size:var(--fs-sm);font-weight:700;white-space:nowrap;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent;}
#gs-status-badge span{height:26px;line-height:26px;}
""")
    a=t.index("    b.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);right:8px;z-index:8000;"); b=t.index("    b.title = 'Verbindungs-Status (tap für Details)';")
    t=t[:a]+t[b:]
    eins("""    b.title = 'Verbindungs-Status (tap für Details)';
    b.onclick = function(){ window.gsShowConnDetail && window.gsShowConnDetail(); };
    document.body.appendChild(b);
    return b;""","""    b.title = 'Verbindungs-Status (antippen für Details)';
    b.onclick = function(){ window.gsShowConnDetail && window.gsShowConnDetail(); };
    var leiste = document.querySelector('.topbar .tb-right');
    if (leiste) leiste.insertBefore(b, leiste.firstChild); else document.body.appendChild(b);
    return b;""")
    eins("""    b.innerHTML = '<span style="font-size:var(--fs-md);line-height:1;">' + icon + '</span><span>' + txt + '</span>';""","""    b.innerHTML = '<span aria-hidden="true">' + icon + '</span><span>' + txt + '</span>';""")
if 'farbe' not in ohne:
    # weisse Schrift auf den drei Flächen: 4,2 · 4,1 · 2,4 zu 1 vorher, jetzt alle über 5,6
    eins("      bg = 'rgba(198,40,40,.85)';\n","      bg = '#b71c1c';\n"); eins("      bg = 'rgba(21,101,192,.85)';\n","      bg = '#1565c0';\n"); eins("      bg = 'rgba(245,127,23,.85)';\n","      bg = 'var(--fill-warn)';\n")
if 'rest' not in ohne: eins("      icon = '⏳'; txt = _pending + ' offen';\n","      icon = '⏳'; txt = _gsSatz('{1} offen', _pending);\n")
if 'fenster' not in ohne:
    eins("""    var lastSync = localStorage.getItem('gs_last_sync_ts');
    var lastSyncTxt = lastSync ? new Date(parseInt(lastSync,10)).toLocaleString(gsLocale()) : '—';
    var swStatus = ('serviceWorker' in navigator && navigator.serviceWorker.controller) ? '✅ aktiv' : '⚠️ nicht aktiv';
""","""    // v33.NEUO: Hier stand „Letzte Sync" mit der Zeit des letzten Rezepte-Abrufs (gs_last_sync_ts), auch wenn eigene Einträge seit Tagen warteten. Der Satz kommt jetzt
    // aus derselben Rechnung wie in den Einstellungen. „Pending Sync" und „Service Worker" sagten niemandem etwas.
    var abgleich = (typeof gsSyncStatusText === 'function') ? gsSyncStatusText() : '';
    var ohneNetz = gsAndroidHuelle() || ('serviceWorker' in navigator && !!navigator.serviceWorker.controller);
    var wartet = !pending ? _gsSatz('nichts') : pending === 1 ? _gsSatz('1 Eintrag') : _gsSatz('{1} Einträge', pending);
""")
    eins("    if (conn) {\n      var t = conn.effectiveType || '?';","    if (conn && navigator.onLine) {\n      var t = conn.effectiveType || '?';")
    eins("""(navigator.onLine ? 'Alle Funktionen verfügbar' : 'Eingeschränkt — Daten werden gesynct sobald online')""","""(navigator.onLine ? _gsSatz('Alle Funktionen verfügbar') : _gsSatz('Suche, Pflanzen und Tagebuch gehen weiter. Zum Bestimmen braucht es Netz.'))""")
    eins("""<span>Pending Sync</span><span><b>' + pending + '</b> Einträge</span></div>' +""","""<span>' + _gsSatz('Wartet aufs Hochladen') + '</span><b>' + wartet + '</b></div>' +""")
    eins("""<span>Letzte Sync</span><span>' + lastSyncTxt + '</span></div>' +""","""<span>' + _gsSatz('Ohne Netz nutzbar') + '</span><span>' + (ohneNetz ? '✅ ' + _gsSatz('ja') : '⚠️ ' + _gsSatz('erst nach dem nächsten Öffnen mit Netz')) + '</span></div>' +""")
    eins("""          '<div style="display:flex;justify-content:space-between;font-size:var(--fs-sm);color:var(--text2);padding:6px 0;border-top:1px solid var(--border);"><span>Service Worker</span><span>' + swStatus + '</span></div>' +
""","""          (abgleich ? '<div style="font-size:var(--fs-sm);color:var(--text2);padding:6px 0;border-top:1px solid var(--border);">☁️ ' + escHtml(abgleich) + '</div>' : '') +
""")
    eins("""font-family:inherit;">🔄 Jetzt syncen</button>' : '') +""","""font-family:inherit;">⬆️ ' + _gsSatz('Jetzt hochladen') + '</button>' : '') +""")
if 'zeile' not in ohne:
    eins("""    if (!s.canPush) return T('sync_not_logged_in','Nicht eingeloggt — kein Cloud-Sync');
    // v29.27: Live-Zustand
    if (window._gsSyncSyncing) return T('sync_syncing','Synchronisiere…');
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return T('sync_offline','Offline — Änderungen werden bei Verbindung synchronisiert');
""","""    // v33.NEUO: canPush fragt seit v30.24 auch nach dem Netz. Ohne Empfang stand hier deshalb „Nicht eingeloggt", und der Satz für „Offline" kam nie.
    var abgemeldet = typeof sbIsLoggedIn === 'function' && !sbIsLoggedIn();
    if (!abgemeldet && s.online === false) return T('sync_offline','Offline — Änderungen werden bei Verbindung synchronisiert');
    if (!s.canPush) return T('sync_not_logged_in','Nicht eingeloggt — kein Cloud-Sync');
    // v29.27: Live-Zustand
    if (window._gsSyncSyncing) return T('sync_syncing','Synchronisiere…');
""")
io.open(W+P,'w',encoding='utf-8').write(t); print('ok ohne', sorted(x for x in ohne if x) or '-')
