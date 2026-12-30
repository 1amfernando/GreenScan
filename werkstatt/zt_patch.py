# zt_patch.py <worktree> [ohne=banner,tagebuch,herz,titel,senden,loeschen] — Zeichen-Tasten: sichtbar, und sie heissen, was sie tun (v33.NEUZ)
import io, sys
W=sys.argv[1].rstrip('/')+'/'; ohne=set((sys.argv[2].split('=')[1] if len(sys.argv)>2 else '').split(','))
P='index.html'; t=io.open(W+P,encoding='utf-8').read()
def ers(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:110]); t=t.replace(a,b)
if 'banner' not in ohne: ers("""style.display=\\'none\\'" style="background:none;border:none;color:#fff;font-size:var(--fs-xl);cursor:pointer;">✕</button>';""","""style.display=\\'none\\'" style="background:none;border:none;color:var(--text2);font-size:var(--fs-xl);cursor:pointer;">✕</button>';   // v33.NEUZ: war weiss auf fast weiss""")
a="""          '<button onclick="gsTbDelete(' + (Number(e.id) || 0) + ')" style="background:none;border:none;color:var(--muted);font-size:var(--fs-md);cursor:pointer;padding:2px 4px;opacity:.4;-webkit-tap-highlight-color:transparent;">✕</button>' +"""
b=a
if 'tagebuch' not in ohne: b=b.replace('opacity:.4;','')
if 'loeschen' not in ohne: b=b.replace('<button onclick="gsTbDelete(','<button aria-label="\' + escHtml(_gsSatz(\'Eintrag löschen\')) + \'" onclick="gsTbDelete(')
if b!=a: ers(a,b)
if 'herz' not in ohne:
    ers("color:' + (isFav ? '#e53935' : '#9e9e9e') + ';z-index:2;\"","color:' + (isFav ? '#e53935' : '#616161') + ';z-index:2;\"")
    ers("      b.style.color = fav ? '#e53935' : '#9e9e9e';\n","      b.style.color = fav ? '#e53935' : '#616161';\n")
if 'titel' not in ohne: ers("""        // Direct-Lookup
        var lbl = EMOJI_LABELS[txt];
""","""        // v33.NEUZ: Ein Titel, den jemand geschrieben hat, schlaegt den geratenen Namen („⏰ 1 Tag verschieben" hiess „Erinnerung")
        var lbl = (btn.getAttribute('title') || '').trim();
        // Direct-Lookup
        if (!lbl) lbl = EMOJI_LABELS[txt];
""")
if 'titel' not in ohne: ers("""        if (!lbl) {
          // Title-Attribut als Fallback
          var title = btn.getAttribute('title');
          if (title) lbl = title;
        }
""","")
if 'senden' not in ohne: ers("    '➤':'Weiter', '→':'Weiter', '⏭':'Weiter',\n","    '➤':'Senden', '→':'Weiter', '⏭':'Weiter',   // alle vier ➤ schicken etwas ab (Lina, Scan-Chat, Kommentar, Nachricht)\n")
io.open(W+P,'w',encoding='utf-8').write(t); print('ok ohne', sorted(x for x in ohne if x) or '-')
