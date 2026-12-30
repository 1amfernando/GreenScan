# q1_zahlen.py — setzt die gemessenen Zahlen ($S/q1m) in den PR-Text und in die Doku-Vorlage des Quiz-Pakets 1 ein
import io, json, re, subprocess, collections
S='@@WERKSTATT@@/'; M=S+'q1m/'
alt=json.load(io.open(M+'m_alt.json',encoding='utf-8')); neu=json.load(io.open(M+'m_neu.json',encoding='utf-8')); A={z['id']:z for z in alt}
z=lambda n: re.sub(r'(?<=\d)(?=(\d{3})+$)',"'",str(n)); ohne=lambda s: re.sub(r'[^\wäöüÄÖÜ ,–]','',s).strip()
c=collections.Counter(); g=collections.Counter()
for n in neu:
    v=A[n['id']]; c[(ohne(v['se']['a']),ohne(n['se']['a']) if n['se'] else None)]+=1
    g[(n['tox'],bool(n['sg']),ohne(v['sg']['a']),ohne(v['eg']['a']),ohne(n['sg']['a']) if n['sg'] else None)]+=1
    assert (n['se'] is None)==(n['ee'] is None) and (n['sg'] is None)==(n['eg'] is None) and (not n['se'] or n['se']['a']==n['ee']['a']) and (not n['sg'] or n['sg']['a']==n['eg']['a']), n['name']
ord_=lambda k: (0 if k[0].startswith('Ja') else 1, 0 if k[1] else 1, k[1] or '')
SE='\n'.join('| „%s“ → %s | %s |'%(a,'„%s“%s'%(b,' (Pilze, Moose)' if b=='Nicht essbar' else '') if b else 'nicht gefragt',z(n)) for (a,b),n in sorted(c.items(),key=lambda x:ord_(x[0])))
zeilen=[]; st=collections.OrderedDict()
for (tox,da,sv,ev,j),n in sorted(g.items(),key=lambda x:(x[0][0],not x[0][1])): st[(tox,da)]=(re.sub(r'^Stufe \d – ','',sv),ev,j,n)
for (tox,da),(sv,ev,j,n) in st.items():
    wo='Stufe %d'%tox if da else ('Stufe 0, aber ein Pilz, mit Warnung oder ohne Angabe' if tox==0 else 'Stufe %d, %s'%(tox,'der Pilz steht doppelt da' if tox<3 else 'der Eintrag nennt nur Weidevieh'))
    zeilen.append('| %s | %s | %s | %s | %s |'%(wo,sv,ev,j or 'nicht gefragt',z(n)))
SG='\n'.join(zeilen); m=io.open(M+'matrix.txt',encoding='utf-8').read(); leiser=int(re.search(r'leiser als vorher: (\d+)',m).group(1))
R={}
for l in m.split('Regel (eigener Massstab)')[1].split('\n')[1:]:
    x=re.match(r'\s*(\d+) → +(\d+)  (.*?)   (?:z\. B\.|!!)',l)
    if x: R[x.group(3)]=(int(x.group(1)),int(x.group(2)))
T=[('„essbar“ ist richtig, der Eintrag trägt eine Warnung','„Essbar“ ist richtig, der Eintrag trägt eine Warnung (Bärlauch: „LEBENSGEFAHR“)'),('„essbar“ ist richtig, die Art hat Stufe 1 oder mehr','„Essbar“ ist richtig, die Art hat Stufe 1 oder mehr'),
('„essbar“ ist richtig bei einem Pilz, ohne ein Wort vom Garen','„Essbar“ ist richtig bei einem Pilz, ohne ein Wort vom Garen'),('„nur gekocht“ gilt bei einer essbaren Art als falsch','„Nur gekocht“ gilt bei einer essbaren Art als falsch'),
('„nicht essbar“ gilt bei einer giftigen Art als falsch','„Nicht essbar“ gilt bei einer giftigen Art als falsch'),('„nicht giftig“ ist richtig bei einem Pilz oder trotz Warnung','„Nicht giftig“ ist richtig bei einem Pilz oder trotz Warnung'),('weniger als drei echte falsche Antworten','Füllwort („Keine Angabe“) als Antwort')]
REG='\n'.join('| %s | %s | %s |'%(b,z(R[a][0]),z(R[a][1])) for a,b in T); print({k:v for k,v in R.items() if v[1]})
tg=lambda n: json.loads(io.open(M+'tage_%s.txt'%n,encoding='utf-8').read().strip().strip('"').replace('\\"','"')) ; ta,tn=tg('b'),tg('n'); assert tn['frage']=={'Was ist das für eine Art?':1}, tn
gift=[n for n in neu if n['tox']>=1]; giftG=[n for n in gift if n['sg']]; ge=[n for n in gift if not n['edible']]; geG=[n for n in ge if n['se']]
satz='Von %s Arten ab Stufe 1 werden %s weiter nach „giftig?“ gefragt.'%(z(len(gift)),z(len(giftG)))
fehlt=[n['name']+' ('+str(n['tox'])+')' for n in gift if not n['sg']]; fe=[n['name'] for n in ge if not n['se']]
vieh=[f for f in fehlt if 'achtelhalm' in f]; doppelt=[f for f in fehlt if f not in vieh]; assert len(vieh)==2 and len(doppelt)==2 and all('Tintling' in f or 'Graukappe' in f for f in doppelt), fehlt
satz+=' Die übrigen vier: Den Sumpf-Schachtelhalm (zwei Einträge) nennt die Liste nur für Weidevieh giftig, Graukappe und Grauer Tintling stehen doppelt da (siehe unten).'
satz+=' Von den %s giftigen und nicht essbaren werden %s nach „essbar?“ gefragt; bei %d nennt die Liste Tee und Tierfutter, dann gibt es keine drei sicher falschen Antworten.'%(z(len(ge)),z(len(geG)),len(fe)) if fe else ' Alle %s giftigen und nicht essbaren werden weiter nach „essbar?“ gefragt.'%z(len(ge))
gn=json.loads(io.open(M+'gn_n.txt',encoding='utf-8').read().strip().strip('"').replace('\\"','"'))
W={'ARTEN':z(len(neu)),'SE':SE,'SG':SG,'LEISER':str(leiser),'GIFTIG_SATZ':satz,'REGELN':REG,'TAGE_ALT':str(ta['fuell']),'TAGE_NEU':str(tn['fuell']),'TAGE_SATZ':'Der eine Tag fragt „Was ist das für eine Art?“. Diese Frage ändert das Paket nicht.','GN':'%s bzw. %s'%(z(gn['ohne']),z(gn['mit']))}
t=io.open(S+'pr_text_q1_roh.md',encoding='utf-8').read()
for k,v in W.items(): assert t.count('{'+k+'}')==1,k; t=t.replace('{'+k+'}',v)
io.open(S+'pr_text_q1.md','w',encoding='utf-8').write(t)
json.dump({'essbar':sum(n for (a,b),n in c.items() if b=='Essbar'),'pilz':sum(n for (a,b),n in c.items() if b and b.startswith('Nur gut')),'giftig':sum(n for (a,b),n in c.items() if b=='Giftig'),'arten':len(neu),'R':R,'tage':[ta,tn],'fehlt':fehlt,'fe':fe,'speisepilze':sum(1 for x in neu if x['cat']=='pilz' and x['edible'])},io.open(M+'zahlen.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(SE); print(SG); print(REG); print(W['GIFTIG_SATZ']); print(W['TAGE_ALT'],W['TAGE_NEU'],W['TAGE_SATZ'],W['GN'])
