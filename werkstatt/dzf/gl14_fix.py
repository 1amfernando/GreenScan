# gl14_fix.py <worktree> [--bremse] — GL14 stellt die Frist (120 ms) nach ihrer Lage wieder zurück; unter Last lief sie in den Lagen danach ab. --bremse macht die Last nach (150 ms), für den Beweis
import io, sys
P=sys.argv[1].rstrip('/')+'/scripts/_scan_weg.js'; t=io.open(P,encoding='utf-8').read()
if '--nurbremse' not in sys.argv:
    a="GS_SCAN_WEG_MS = 120; const h = halt("; assert t.count(a)==1
    t=t.replace(a,"const frist = GS_SCAN_WEG_MS; GS_SCAN_WEG_MS = 120; const h = halt(")
    a="await weg; h.los(); await K.warte(60); await W.flush(); await gsLoadCloudScans(); n++;\n"; assert t.count(a)==1,t.count(a)
    t=t.replace(a,"await weg; GS_SCAN_WEG_MS = frist; h.los(); await K.warte(60); await W.flush(); await gsLoadCloudScans(); n++;\n")
if '--bremse' in sys.argv or '--nurbremse' in sys.argv:
    a="weg2 = gsScanHistDeleteAll(); await h2.da(); await K.warte(60);"; assert t.count(a)==1
    t=t.replace(a,"weg2 = gsScanHistDeleteAll(); await h2.da(); await K.warte(200);")
io.open(P,'w',encoding='utf-8').write(t); print('ok')
