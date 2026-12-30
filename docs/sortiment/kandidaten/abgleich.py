#!/usr/bin/env python3
"""Abgleich Kandidaten ↔ data/plants.v1.js. EINE Rechnung fuer alle Gruppen.
Aufruf: python3 abgleich.py <kandidaten.json|.jsonl> [--schreibe]
Kandidat: {"name": "...", "lat": "Gattung art", "sorte": "" | "Thai Constellation", "gruppe": "..."}
Status:  da · nur_art (Art steht, Sorte nicht) · gattung_da (nur ein Gattungs-Eintrag / andere Art der Gattung) · fehlt
"""
import json, re, sys, unicodedata
import os
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'data', 'plants.v1.js')
def norm(s):
    s = unicodedata.normalize('NFKC', str(s or '')).lower()
    s = re.sub(r"[’‘'\"`´]", '', s); s = s.replace('×', 'x')
    return re.sub(r'\s+', ' ', s).strip()
def art(lat):
    w = [x for x in norm(lat).split(' ') if x not in ('x',)]
    w = [x for x in w if not x.startswith('(')]
    if len(w) >= 2 and w[1] not in ('spp.', 'sp.', 'spp', 'sp', 'hybr.', 'hybride', 'hybriden', 'cv.'):
        return w[0] + ' ' + w[1]
    return w[0] if w else ''
db = []
for z in open(REPO, encoding='utf-8'):
    m = re.match(r"\{id:'([^']+)',name:'((?:[^'\\]|\\.)*)',lat:'((?:[^'\\]|\\.)*)'.*?cat:'([^']*)'", z)
    if m: db.append({'id': m.group(1), 'name': m.group(2), 'lat': m.group(3), 'cat': m.group(4)})
nach_art, nach_gattung, nach_name = {}, {}, {}
for e in db:
    a = art(e['lat'])
    if ' ' in a: nach_art.setdefault(a, []).append(e)
    if a: nach_gattung.setdefault(a.split(' ')[0], []).append(e)
    nach_name.setdefault(norm(e['name']), []).append(e)
JSONL = sys.argv[1].endswith('.jsonl')
kand = [json.loads(z) for z in open(sys.argv[1], encoding='utf-8') if z.strip()] if JSONL else json.load(open(sys.argv[1], encoding='utf-8'))
zaehl = {}
for k in kand:
    a, sorte = art(k.get('lat')), norm(k.get('sorte'))
    selbe_art = nach_art.get(a, []) if ' ' in a else []
    name_treffer = nach_name.get(norm(k.get('name')), [])
    if sorte:
        mit_sorte = [e for e in selbe_art if sorte in norm(e['name']) or sorte in norm(e['lat'])]
        mit_sorte += [e for e in name_treffer if e not in mit_sorte]
        if mit_sorte: st, ids = 'da', [e['id'] for e in mit_sorte]
        elif selbe_art: st, ids = 'nur_art', [e['id'] for e in selbe_art]
        elif nach_gattung.get(a.split(' ')[0] if a else ''): st, ids = 'gattung_da', [e['id'] for e in nach_gattung[a.split(' ')[0]]][:5]
        else: st, ids = 'fehlt', []
    else:
        if selbe_art or name_treffer: st, ids = 'da', [e['id'] for e in (selbe_art or name_treffer)]
        elif a and nach_gattung.get(a.split(' ')[0]): st, ids = 'gattung_da', [e['id'] for e in nach_gattung[a.split(' ')[0]]][:5]
        else: st, ids = 'fehlt', []
    k['status'], k['ids'] = st, ids
    zaehl[st] = zaehl.get(st, 0) + 1
print(json.dumps({'liste_eintraege': len(db), 'kandidaten': len(kand), 'status': zaehl}, ensure_ascii=False))
if '--schreibe' in sys.argv:
    if JSONL:
        with open(sys.argv[1], 'w', encoding='utf-8') as f:
            for k in kand: f.write(json.dumps(k, ensure_ascii=False, separators=(',', ':')) + '\n')
    else:
        json.dump(kand, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
