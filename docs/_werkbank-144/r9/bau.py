# Baut die Scheibe „Zeichen bei EINEM Betroffenen“ in index.html ein — frisch vom Stand HEAD (oder argv[2]) aus. Ziel: r9/neu oder der Arbeitsbaum
import io,subprocess,sys,os,shutil
R='/home/user/GreenScan/'; S='/tmp/claude-0/s/470543910103/scratchpad/r9/'
ziel=sys.argv[1] if len(sys.argv)>1 else S+'neu/index.html'; stand=sys.argv[2] if len(sys.argv)>2 else 'HEAD'
t=subprocess.run(['git','-C',R,'show',stand+':index.html'],capture_output=True).stdout.decode('utf-8')
def ersetze(alt,neu,n=1):
    global t
    assert t.count(alt)==n,(t.count(alt),alt[:90])
    t=t.replace(alt,neu)
exec(io.open(S+'teile.py',encoding='utf-8').read())
if not os.path.isdir(S+'neu'): shutil.copytree(S+'app',S+'neu')
io.open(ziel,'w',encoding='utf-8').write(t); print('geschrieben',ziel)
