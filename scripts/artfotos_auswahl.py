#!/usr/bin/env python3
"""artfotos_auswahl.py — wählt je Art EIN belegtes, freies Foto (docs/ARTENFOTOS-V1.md). Werkzeug, kein Prüfstand.

  python3 scripts/artfotos_auswahl.py kandidaten <arbeitsordner> [--alle|--tiefer]   # GBIF/iNaturalist: nur CC0 und CC BY 4.0 am Bild; --tiefer: 30 statt 8 je Art
  python3 scripts/artfotos_auswahl.py werten     <arbeitsordner>            # zweite Meinung (BioCLIP) und Bildinhalt (CLIP)
  python3 scripts/artfotos_auswahl.py waehlen    <arbeitsordner>            # bestes Foto, ohne Gesichter, verkleinert → aus/*.webp
  python3 scripts/artfotos_auswahl.py verzeichnis <arbeitsordner>           # → data/artfotos.v1.js (ergänzt, ändert keine vorhandene Art)
  python3 scripts/artfotos_auswahl.py bestand                              # liegt jedes Foto des Verzeichnisses im Speicher, byte-genau?

Braucht: torch, open_clip_torch, opencv, pillow (nur werten/waehlen) und Netz zu api.gbif.org, inaturalist-open-data (S3), huggingface.co.
Der Arbeitsordner gehört NICHT ins Repo. Geschickt werden nur Artnamen und Foto-Nummern. SPERRE: Fotos, die nie wieder gewählt werden.
"""
import hashlib, io, json, os, re, subprocess, sys, time, urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arten_gbif_abgleich as G
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZIEL = os.path.join(WURZEL, 'data', 'artfotos.v1.js')
TIEF = '--tiefer' in sys.argv; JE = 30 if TIEF else 8
SPEICHER = 'https://vowbiueikwrauuceilhc.supabase.co/storage/v1/object/public/art-fotos/v1/'
SPERRE = {   # iNaturalist-Foto-Nummern als Text, mit Grund (von Hand angesehen, 22.12.2026)
    '125424627',   # Hyoscyamus niger: dürr
    '622604591',   # Rhododendron tomentosum: vertrocknet
    '631425053',   # Ledum palustre: nicht erkennbar
    '205114633',   # Amanita verna: nur der verschmutzte Hut
    '662850048',   # Cicuta virosa: andere Pflanzen im Vordergrund
    '616929428',   # Tropaeolum majus: nicht erkennbar
    '625010741',   # Buxus sempervirens: nicht erkennbar
    '610630037',   # Nerium oleander: nicht erkennbar
    '705947704',   # Allium sativum: zweifelhaft
    '520817589',   # Prunus cerasus: zweifelhaft
    '621506675',   # Rhododendron tomentosum: im Schnee, nicht erkennbar
    '283168197',   # Helleborus viridis: kaum sichtbar
    '712613051',   # Euphorbia cyparissias: untypisch rot
    '570418711',   # Rhamnus cathartica: zweifelhaft
}
# 29.12.2026 angesehen: verdorrt, nicht erkennbar oder zweifelhaft. Foto-Nummer:Art.
SPERRE |= {x.split(':')[0] for x in '''
15919062:Potamogeton crispus|609292310:Pyracantha coccinea|608709128:Carica papaya|605157321:Platanus occidentalis|630373938:Prunus persica|754686540:Rosa gallica
654229433:Physalis peruviana|612311505:Ipomoea batatas|602006799:Chrysanthemum indicum|585421233:Heliotropium arborescens|605174434:Panicum virgatum|692780368:Buddleja davidii
735135299:Pennisetum alopecuroides|669861337:Schlumbergera truncata|576491859:Angelica sylvestris|491221280:Anthriscus cerefolium|359443421:Cichorium endivia|664349459:Echinacea pallida
608695997:Fucus vesiculosus|686605889:Inula helenium|607696784:Laurus nobilis|474323648:Lavandula latifolia|588808689:Lepidium sativum|557643200:Melilotus officinalis
80953716:Pimpinella major|685984963:Thymus serpyllum|348337087:Vanilla planifolia|622836100:Brachythecium rivulare|763904070:Hapalopilus nidulans|405386884:Lactarius piperatus
731389309:Lactarius torminosus|670408720:Phallus impudicus|693043065:Russula vesca|41932817:Andromeda polifolia|361057292:Ranunculus sardous|686923271:Alopecurus arundinaceus
684738004:Alopecurus geniculatus|711500590:Ammi majus|684243432:Bromus commutatus|197793968:Cardamine parviflora|659468321:Carduus crispus|80690323:Cerastium silvaticum
517651631:Crepis setosa|674536841:Deschampsia cespitosa|518228838:Deutzia crenata|711372275:Festuca pratensis|612491476:Helosciadium nodiflorum|223431106:Helosciadium repens
72142731:Hieracium murorum|297328439:Juncus atratus|648605286:Juncus maritimus|713410930:Lemna gibba|461840336:Lotus uliginosus|610440886:Luzula campestris
114007291:Matthiola pumila|484928649:Medicago aschersoniana|4806137:Phalaris arundinacea|701826083:Pilularia globulifera|589803703:Plantago argentea|219484616:Poa cenisia
632306181:Urtica pilulifera'''.replace('\n', '|').split('|')}
# Ein alter Name kann heute eine ANDERE Art meinen („Agaricus silvaticus“ ergab einen roten Täubling, „Allium porrum“ einen sibirischen Lauch).
# Regel: führt GBIF den Namen als Synonym und lassen sich seine Einträge auf mehrere Arten lesen, gibt es kein Foto — ausser die Zuordnung
# wurde von Hand geprüft (NAME_OK). NAME_NEIN: eindeutig in GBIF, aber eine andere Art, Sorte oder Farbe als in unserer Liste gemeint.
NAME_OK = set('''Leontopodium alpinum|Prunus dulcis|Rosa pimpinellifolia|Rosa rubrifolia|Ribes grossularia|Blechnum spicant|Cantharellus tubaeformis|Ledum palustre
Sorbus aria|Rhus cotinus|Pennisetum alopecuroides|Malva rosea|Lathyrus montanus|Lotus tenuifolius|Lotus uliginosus|Epipactis latifolia|Myosotis palustris|Aster tripolium
Digitalis ambigua|Boletus pinicola|Aloe variegata|Festuca arundinacea|Festuca gigantea|Festuca pratensis|Verbascum thapsiforme|Petasites niveus|Cochlearia armoracia
Fragaria elatior|Hemerocallis flava|Prunus insititia|Prunus nana|Cirsium lanceolatum|Vicia angustifolia|Aira caespitosa|Aspidium montanum|Aspidium spinulosum|Matricaria inodora
Peplis portula|Sorbus intermedia|Saxifraga nivalis|Orobanche purpurea|Orchis maculata|Orchis globosa|Muscari racemosum|Linaria elatine'''.replace('\n', '|').split('|'))
NAME_NEIN = set('''Anagallis coerulea|Gentiana aspera|Gentiana lingulata|Gentiana norica|Gentiana sturmiana|Menyanthes punctata|Nicandra physaloides|Orchis cordata|Orchis rubra
Cucurbita alba|Aira paludosa|Calamintha officinalis|Begonia elatior|Cerastium triviale|Cotoneaster tomentosa|Citrus bergamia|Citrus sinensis|Russula nigricans|Laetiporus cincinnatus
Solanum rostratum|Tilia cordifolia|Inocybe lilacina|Lonicera nitida|Tagetes patula|Triticum spelta|Viola silvatica|Festuca pseudomyurus|Prunus pissardi|Curcuma longa'''.replace('\n', '|').split('|'))

# Alle Fotos wurden am 22.12.2026 angesehen. Bei diesen Arten passte das beste nicht zuverlässig oder zeigte die Art kaum: kein Foto.
VERWORFEN = set('''Brassica napus|Calocedrus decurrens|Cornus florida|Cercidiphyllum japonicum|Mimosa pudica|Metasequoia glyptostroboides|Festuca glauca|Luzula sylvatica|Luzula silvatica
Luzula maxima|Populus alba|Populus balsamifera|Onopordum acanthium|Rhipsalis baccifera|Rhodobryum roseum|Salvia splendens|Thuja occidentalis|Rebutia minuscula|Vanda coerulea
Symphoricarpos albus|Quercus cerris|Tropaeolum majus|Allium sativum|Prunus cerasus|Ledum palustre|Rhododendron tomentosum
Potamogeton crispus|Carica papaya|Platanus occidentalis|Pimpinella major|Lactarius piperatus|Russula vesca|Ammi majus|Bromus commutatus|Plantago argentea|Poa cenisia'''.replace('\n', '|').split('|'))

def lesarten(b):   # auf wie viele heutige Arten lässt sich dieser Name im GBIF-Rückgrat lesen?
    r = [y for y in G.hol('species', name=b, datasetKey=G.RUECKGRAT, limit=50)['results'] if y.get('canonicalName') == b and y.get('kingdom') != 'Animalia']
    return sorted({y.get('species') or b for y in r if len(r) == 1 or y.get('taxonomicStatus') != 'DOUBTFUL'})

def name_sicher(x):
    b, heute = x['b'], {z['taxon'] for z in x['k']}
    if b in NAME_NEIN or b in VERWORFEN: return False
    return heute == {b} or b in NAME_OK or len(x['lesarten']) < 2

def vorhanden():
    if not os.path.exists(ZIEL): return {}
    t = open(ZIEL, encoding='utf-8').read()
    return json.loads(t[t.index('{'):t.rindex('}') + 1])

def datei(b, h): return b.lower().replace(' ', '-') + '-' + h + '.webp'

def kandidaten():
    B = G.binome(); da = {} if '--alle' in sys.argv else vorhanden()
    with ThreadPoolExecutor(8) as ex: E = list(ex.map(G.pruefe, sorted(B)))
    LIZ={'http://creativecommons.org/publicdomain/zero/1.0/':'CC0','http://creativecommons.org/licenses/by/4.0/':'CC BY 4.0'}
    def kand(e):
        b,ok,k,r=e
        if not ok: return None
        if not k:
            x=[y for y in G.hol('species',name=b,datasetKey=G.RUECKGRAT,limit=20)['results'] if y.get('canonicalName')==b]
            k=x and (x[0].get('acceptedKey') or x[0]['key'])
        out=[]   # Arten mit Foto bleiben als NAME dabei: BioCLIP vergleicht mit der ganzen Liste, nicht nur mit den neuen
        for land in () if b in da else ('CH','EU',None):
            q=dict(taxonKey=k,mediaType='StillImage',datasetKey=G.INAT,license=['CC0_1_0','CC_BY_4_0'],limit=300 if TIEF else 40)
            if land=='CH': q['country']='CH'
            elif land=='EU': q['continent']='EUROPE'
            for o in G.hol('occurrence/search',**q)['results']:
                for m in o.get('media',[])[:2]:
                    l=(m.get('license') or '').replace('https:','http:'); l=l if l.endswith('/') else l+'/'
                    f=re.search(r'inaturalist-open-data\.s3\.amazonaws\.com/photos/(\d+)/original\.(jpe?g|png)',m.get('identifier') or '',re.I)
                    if l in LIZ and f and all(f[1]!=z['pid'] for z in out):
                        out.append(dict(pid=f[1],ext=f[2],liz=LIZ[l],von=m.get('creator') or m.get('rightsHolder') or '',beleg=o.get('occurrenceID') or o.get('references') or '',taxon=o.get('species') or o.get('scientificName'),land=o.get('countryCode'),art=o.get('acceptedScientificName')))
            if len(out)>=JE: break
        # verschiedene Beobachtungen zuerst
        seen=set();a=[];c=[]
        for z in out: (c if z['beleg'] in seen else a).append(z); seen.add(z['beleg'])
        return dict(b=b,key=k,rank=r.get('rank'),reich=r.get('kingdom'),ordnung=r.get('order'),fam=r.get('family'),klasse=r.get('class'),phy=r.get('phylum'),lesarten=lesarten(b) if out else [],syn=r.get('status'),akz=r.get('species'),k=(a+c)[:JE])
    with ThreadPoolExecutor(8) as ex: K = [x for x in ex.map(kand, E) if x]
    json.dump(K, open('kand.json', 'w'))
    os.makedirs('m', exist_ok=True)
    def lade(a):
        p = 'm/%s.jpg' % a[0]
        if os.path.exists(p): return 1
        for i in range(3):
            try:
                d = urllib.request.urlopen('https://inaturalist-open-data.s3.amazonaws.com/photos/%s/medium.%s' % a, timeout=30).read()
                open(p + '.t', 'wb').write(d); os.rename(p + '.t', p); return 1
            except Exception: time.sleep(1 + i)
        return 0
    with ThreadPoolExecutor(24) as ex: r = list(ex.map(lade, sorted({(z['pid'], z['ext']) for x in K for z in x['k']})))
    print('Arten', len(K), '· mit freiem Foto', sum(1 for x in K if x['k']), '· Bilder', sum(r), 'von', len(r))

def werten():
    import torch, open_clip, numpy as np
    from PIL import Image
    torch.set_num_threads(4)
    K=json.load(open('kand.json'))
    bio,_,pb=open_clip.create_model_and_transforms('hf-hub:imageomics/bioclip'); tb=open_clip.get_tokenizer('hf-hub:imageomics/bioclip'); bio.eval()
    cl,_,pc=open_clip.create_model_and_transforms('hf-hub:laion/CLIP-ViT-B-32-laion2B-s34B-b79K'); tc=open_clip.get_tokenizer('hf-hub:laion/CLIP-ViT-B-32-laion2B-s34B-b79K'); cl.eval()
    n=lambda v:v/v.norm(dim=-1,keepdim=True)
    S=['a photo of a whole plant, flower or mushroom growing in nature','a close-up photo of leaves','a photo of a tree','a dried herbarium specimen on paper','a microscope image','a photo of a person, a face','a photo of a hand holding a plant','a screenshot, a sign or printed text','a photo of an insect or animal','a blurry dark photo','a landscape seen from far away']
    with torch.no_grad():
        T=[]
        N=[' '.join(filter(None,['a photo of',x['reich'],x['phy'],x['klasse'],x['ordnung'],x['fam'],x['b']])) for x in K]
        N2=['a photo of '+x['b'] for x in K]
        for i in range(0,len(N),128): T.append(n(n(bio.encode_text(tb(N[i:i+128])))+n(bio.encode_text(tb(N2[i:i+128])))))
        T=torch.cat(T); C=n(cl.encode_text(tc(S)))
    KEY=[x['key'] for x in K]; GL={}
    for y,k in enumerate(KEY): GL.setdefault(k,[]).append(y)
    J=[(xi,z['pid']) for xi,x in enumerate(K) for z in x['k']]
    fertig={}
    if os.path.exists('wert.jsonl'):
        for l in open('wert.jsonl'): d=json.loads(l); fertig[d['pid'],d['b']]=1
    def la(j):
        try:
            im=Image.open('m/%s.jpg'%j[1]).convert('RGB'); g=np.asarray(im.convert('L'),dtype='float32')
            lap=(g[1:-1,1:-1]*4-g[:-2,1:-1]-g[2:,1:-1]-g[1:-1,:-2]-g[1:-1,2:]).var()
            return pb(im),pc(im),im.size,float(lap),float(g.mean())
        except Exception: return None
    f=open('wert.jsonl','a'); ex=ThreadPoolExecutor(4); G=[x['b'].split()[0] for x in K]
    TR={}
    if os.path.exists('wert.jsonl'):
        for l in open('wert.jsonl'):
            d=json.loads(l)
            if d['rang']==1 and d['p']>=.35 and not TIEF: TR[d['b']]=TR.get(d['b'],0)+1
    for von,bis,ziel in (((0,10,99),(10,20,2),(20,30,1)) if TIEF else ((0,3,9),(3,5,2),(5,8,1))):
        J=[(xi,z['pid']) for xi,x in enumerate(K) for z in x['k'][von:bis] if (z['pid'],x['b']) not in fertig and TR.get(x['b'],0)<ziel]
        print('runde',von,len(J),flush=True)
        for i in range(0,len(J),64):
            js=J[i:i+64]; L=list(ex.map(la,js)); ok=[(j,l) for j,l in zip(js,L) if l]
            if not ok: continue
            with torch.no_grad():
                P=(n(bio.encode_image(torch.stack([l[0] for _,l in ok])))@T.T*100).softmax(1)
                Q=(n(cl.encode_image(torch.stack([l[1] for _,l in ok])))@C.T*100).softmax(1)
            for a,(j,l) in enumerate(ok):
                x=K[j[0]]; p=P[a]; t=p.topk(3); gat=sum(float(p[y]) for y in range(len(G)) if G[y]==G[j[0]]) 
                TR[x['b']]=TR.get(x['b'],0)+(j[0]==int(t.indices[0]) and float(p[j[0]])>=(.6 if TIEF else .35)); f.write(json.dumps(dict(pid=j[1],b=x['b'],p=sum(float(p[y]) for y in GL[KEY[j[0]]]),rang=1+sum(1 for y in (p>p[GL[KEY[j[0]]]].max()).nonzero()[:,0].tolist() if KEY[y]!=KEY[j[0]]),gat=gat,top=[(K[int(y)]['b'],round(float(v),3)) for v,y in zip(t.values,t.indices)],q=[round(float(v),3) for v in Q[a]],wh=l[2],lap=l[3],hell=l[4]))+'\n')
            f.flush()
    print('fertig')

def waehlen():
    import cv2, numpy as np
    from PIL import Image, ImageOps
    K={x['b']:x for x in json.load(open('kand.json'))}; W=defaultdict(list)
    for l in open('wert.jsonl'):
        d=json.loads(l); W[d['b']].append(d)
    meta={(b,z['pid']):z for b,x in K.items() for z in x['k']}
    if not os.path.exists('yunet.onnx'):
        open('yunet.onnx','wb').write(urllib.request.urlopen('https://huggingface.co/opencv/face_detection_yunet/resolve/main/face_detection_yunet_2023mar.onnx').read())
    def tauglich(d):
        q=d['q']; w,h=d['wh']
        # 0 ganz, 1 Blatt, 2 Baum | 3 Herbar 4 Mikroskop 5 Person 6 Hand 7 Text 8 Tier 9 unscharf 10 Landschaft
        return d['rang']==1 and d['p']>=.6 and q[3]+q[4]+q[5]+q[7]<.25 and q[8]<.5 and q[6]<.6 and q[9]<.5 and d['lap']>60 and 45<d['hell']<215 and min(w,h)>=300
    def note(d):
        q=d['q']; w,h=d['wh']; ch=meta[d['b'],d['pid']]['land']=='CH'
        return d['p']+.5*(q[0]+q[2])-.6*q[6]-.5*q[8]-.4*q[10]+(.1 if w>=h else 0)+(.05 if ch else 0)+min(d['lap'],800)/4000
    def eine(b):
        if not name_sicher(K[b]): return None
        c=sorted([d for d in W[b] if d['pid'] not in SPERRE and (b,d['pid']) in meta and tauglich(d)],key=note,reverse=True)
        fd=cv2.FaceDetectorYN.create('yunet.onnx','',(320,320),.75)
        for d in c[:4]:
            z=meta[b,d['pid']]
            if not z['von'].strip() and z['liz']!='CC0': continue
            p='g/%s.jpg'%z['pid']
            try:
                if not os.path.exists(p):
                    for i in range(3):
                        try: open(p+'.t','wb').write(urllib.request.urlopen('https://inaturalist-open-data.s3.amazonaws.com/photos/%s/large.%s'%(z['pid'],z['ext']),timeout=30).read()); os.rename(p+'.t',p); break
                        except Exception: time.sleep(1+i)
                im=ImageOps.exif_transpose(Image.open(p)).convert('RGB')
            except Exception: continue
            a=np.asarray(im)[:,:,::-1].copy(); fd.setInputSize((a.shape[1],a.shape[0])); f=fd.detect(a)[1]
            if f is not None and len(f): continue
            im.thumbnail((900,900),Image.LANCZOS); o=io.BytesIO(); im.save(o,'WEBP',quality=70,method=6); r=o.getvalue()
            h=hashlib.sha256(r).hexdigest()[:12]; n=b.lower().replace(' ','-')+'-'+h+'.webp'; open('aus/'+n,'wb').write(r)
            return dict(b=b,h=h,n=n,liz=z['liz'],von=z['von'].strip(),obs=z['beleg'].rstrip('/').split('/')[-1],pid=z['pid'],heute='' if z['taxon']==b else z['taxon'],land=z['land'],p=d['p'],kb=len(r)/1000,wh=im.size)
        return None
    os.makedirs('g',exist_ok=True); os.makedirs('aus',exist_ok=True); cv2.setNumThreads(1)
    B=sorted(K)
    with ThreadPoolExecutor(12) as ex: R=list(ex.map(eine,B))
    ok=[r for r in R if r]
    json.dump(ok,open('wahl.json','w'))
    print(len(B),len(ok),'MB',round(sum(r['kb'] for r in ok)/1000,1),'CC0',sum(r['liz']=='CC0' for r in ok),'CH',sum(r['land']=='CH' for r in ok))

def verzeichnis():
    v = vorhanden(); neu = 0
    for r in json.load(open('wahl.json')):
        if r['b'] not in v: v[r['b']] = [r['h'], r['liz'], r['von'], int(r['obs'])] + ([r['heute']] if r['heute'] else []); neu += 1
    kopf = '// Artenfotos: Binomen → [Prüfsumme im Dateinamen, Lizenz, Urheber, iNaturalist-Beobachtung, heutiger Name falls anders]. Erzeugt von scripts/artfotos_auswahl.py;\n// Regeln und Quellen: docs/ARTENFOTOS-V1.md. Wer diese Datei ändert, erhöht ?v= in GS_ARTFOTO_DATEI (index.html) und die Tafel in robust_check.\n'
    zeilen = ',\n'.join(json.dumps(b, ensure_ascii=False) + ':' + json.dumps(v[b], ensure_ascii=False, separators=(',', ':')) for b in sorted(v))
    open(ZIEL, 'w', encoding='utf-8').write(kopf + 'window.GS_ARTFOTOS = {\n' + zeilen + '\n};\n')
    print('Arten im Verzeichnis', len(v), '· neu', neu)

def bestand():
    def eins(x):
        b, e = x
        try: return b, hashlib.sha256(urllib.request.urlopen(SPEICHER + datei(b, e[0]), timeout=30).read()).hexdigest()[:12] == e[0]
        except Exception as f: return b, str(f)
    with ThreadPoolExecutor(16) as ex: r = list(ex.map(eins, vorhanden().items()))
    s = [x for x in r if x[1] is not True]
    print('Fotos', len(r), '· byte-genau im Speicher', len(r) - len(s), '· Abweichungen', s[:10])
    return len(s)

if __name__ == '__main__':
    WAS = {'kandidaten': kandidaten, 'werten': werten, 'waehlen': waehlen, 'verzeichnis': verzeichnis, 'bestand': bestand}
    if len(sys.argv) < 2 or sys.argv[1] not in WAS or (sys.argv[1] != 'bestand' and len(sys.argv) < 3): sys.exit(__doc__)
    if sys.argv[1] != 'bestand': os.makedirs(sys.argv[2], exist_ok=True); os.chdir(sys.argv[2])
    sys.exit(WAS[sys.argv[1]]() or 0)
