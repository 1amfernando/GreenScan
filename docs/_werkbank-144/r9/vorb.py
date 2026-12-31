import io,json
S='/tmp/claude-0/s/470543910103/scratchpad/r9/'
def zl(f): return [l.strip() for l in io.open(S+f,encoding='utf-8').read().split('\n') if l.strip() and not l.startswith('#')]
raus_not={'Lena wird blau','My daughter is blue in the face','Mein Kind hält sich den Bauch und schreit','Hilfe Kind blau'}
raus_harm={'Mon chien ne répond pas aux ordres','Mi vecino no responde','Mein Kind hat Angst vor Spinnen und bewegt sich nicht','Mein Nachbar bewegt sich nicht, er will die Hecke nicht schneiden','Mein Hund hat eine Kröte gefunden, sie bewegt sich nicht','Mein Kind reagiert nicht mehr so stark auf Pollen','Wir brechen um acht auf, mein Hund auch','Mein Kater hat ein Blatt vom Ficus angeknabbert, es ist abgebrochen.','Wie bekomme ich die blaue Farbe von den Lippen meiner Tochter? Sie hat Holunder genascht.','Mein Mann ist im Garten eingeschlafen und wacht wohl vor dem Abend nicht auf.'}
N=[];H=[]
for f in ('notfall.txt','notfall2.txt','e1.txt','fremd_not.txt','frisch_not.txt','lang_not.txt'):
    for l in zl(f):
        if l not in N and l not in raus_not: N.append(l)
for f in ('harmlos.txt','harmlos2.txt','harmlos3.txt','fremd_harm.txt','frisch_harm.txt','lang_harm.txt'):
    for l in zl(f):
        if l not in H and l not in raus_harm: H.append(l)
io.open(S+'saetze.json','w',encoding='utf-8').write(json.dumps({'not':N,'harm':H},ensure_ascii=False))
q=io.open(S+'scan_neu.js',encoding='utf-8').read(); i=q.index("name: 'N1o "); a=q.index('      const NOTFALL = [',i); b=q.index('      const still = NOTFALL',a)
io.open(S+'scan_kern.js','w',encoding='utf-8').write(q[:a]+'      const NOTFALL = [], HARMLOS = [];\n'+q[b:])
print(len(N),len(H))
