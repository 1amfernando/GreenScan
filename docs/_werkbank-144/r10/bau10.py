# Baut Paket 2 in index.html ein. argv: Ziel (r10/neu/index.html), Git-Stand (HEAD)
import io,subprocess,sys
R='/home/user/GreenScan/'; S='/tmp/claude-0/s/470543910103/scratchpad/r10/'
ziel=sys.argv[1] if len(sys.argv)>1 else S+'neu/index.html'; stand=sys.argv[2] if len(sys.argv)>2 else 'HEAD'
t=subprocess.run(['git','-C',R,'show',stand+':index.html'],capture_output=True).stdout.decode('utf-8')
def ersetze(alt,neu,n=1):
    global t
    assert t.count(alt)==n,(t.count(alt),alt[:100])
    t=t.replace(alt,neu)
exec(io.open(S+'teile10.py',encoding='utf-8').read())
io.open(ziel,'w',encoding='utf-8').write(t); print('geschrieben',ziel)
