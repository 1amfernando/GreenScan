#!/usr/bin/env python3
"""arten_gbif_abgleich.py — gibt es die Artnamen der Liste, und hätte jede Art ein freies Foto? (nur Messung, kein Prüfstand)

  python3 scripts/arten_gbif_abgleich.py            # Namen  -> docs/arten-namen-gbif.csv
  python3 scripts/arten_gbif_abgleich.py --fotos    # dazu: Arten mit freiem Foto zählen (nur Zahl, keine Datei)

Braucht Netz zu api.gbif.org; darum nicht in pruefstaende.sh. Geschickt werden nur Artnamen. Ein Name gilt als bekannt, wenn das
GBIF-Rückgrat ihn EXAKT führt (auch als Synonym). Ein ähnlicher Name zählt nicht: „Crocus variegata“ wurde GBIF zu „Crocus
variegatus“, gemeint ist Iris variegata. Nur reine Schreibweisen (silvatica/sylvatica) gelten als derselbe Name.
Das Ergebnis steht in der App als GS_NAMEN_UNBELEGT (index.html); wer die Artenliste ändert, misst neu und zieht sie nach.
"""
import csv, json, os, re, subprocess, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUECKGRAT, INAT = 'd7dddbf4-2cf0-4f39-9b2a-bb099caae36c', '50c9509d-22c7-4a22-a47d-8c48425ef4a7'

def hol(pfad, **q):
    u = 'https://api.gbif.org/v1/' + pfad + '?' + urllib.parse.urlencode(q, doseq=True)
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'species-list-check/1.0'}), timeout=40) as r:
                return json.load(r)
        except Exception:
            if i == 4: raise
            time.sleep(2 * (i + 1))

def schreibweise(s):
    s = re.sub(r'(.)\1', r'\1', s.lower().replace('-', ''))
    return s.replace('y', 'i').replace('ae', 'e').replace('oe', 'e')

def binome():
    js = "const fs=require('fs'),vm=require('vm');const c={window:{}};vm.createContext(c);vm.runInContext(fs.readFileSync(process.argv[1],'utf8'),c);console.log(JSON.stringify(c.window.DB.map(e=>[e.id,e.name,e.lat,e.cat,e.bookRef||''])))"
    b = {}
    for i, n, l, c, r in json.loads(subprocess.check_output(['node', '-e', js, os.path.join(W, 'data', 'plants.v1.js')])):
        w = l.split()
        if len(w) > 1 and '×' not in l and re.fullmatch(r'[A-Z][a-z-]+', w[0]) and re.fullmatch(r'[a-z][a-z-]+', w[1]) and w[1] not in ('x', 'sp', 'spp'):
            b.setdefault(w[0] + ' ' + w[1], []).append((i, n, c, r))
    return b

def pruefe(b):
    r = hol('species/match', name=b)
    if r.get('matchType') == 'EXACT': return b, True, r.get('acceptedUsageKey') or r.get('usageKey'), r
    if any(x.get('canonicalName') == b for x in hol('species', name=b, datasetKey=RUECKGRAT, limit=20)['results']): return b, True, None, r
    if r.get('matchType') == 'FUZZY' and schreibweise(r.get('canonicalName', '')) == schreibweise(b): return b, True, r.get('acceptedUsageKey') or r.get('usageKey'), r
    return b, False, None, r

def main():
    B = binome()
    with ThreadPoolExecutor(8) as ex: E = list(ex.map(pruefe, sorted(B)))
    nein = [(b, r) for b, ok, _, r in E if not ok]
    with open(os.path.join(W, 'docs', 'arten-namen-gbif.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f); w.writerow(['id', 'name', 'lat', 'kategorie', 'quelle', 'aehnlichster_name_gbif'])
        for b, r in nein:
            for i, n, c, q in B[b]: w.writerow([i, n, b, c, q, r.get('canonicalName', '') if r.get('matchType') == 'FUZZY' else ''])
    print('Artnamen', len(B), '· bestätigt', len(B) - len(nein), '· nicht bestätigt', len(nein), '· Einträge', sum(len(B[b]) for b, _ in nein))
    print('Kein Pflanzen- oder Pilzreich:', [b for b, ok, _, r in E if r.get('kingdom') == 'Animalia' and r.get('matchType') == 'EXACT'])
    if '--fotos' in sys.argv:
        def foto(k): return hol('occurrence/search', taxonKey=k, mediaType='StillImage', datasetKey=INAT, license=['CC0_1_0', 'CC_BY_4_0'], limit=0)['count']
        ks = sorted({k for _, ok, k, _ in E if ok and k})
        with ThreadPoolExecutor(8) as ex: z = list(ex.map(foto, ks))
        print('Arten geprüft', len(ks), '· mit freiem Foto (CC0/CC BY)', sum(1 for x in z if x), '· mit mindestens 5', sum(1 for x in z if x >= 5))
if __name__ == '__main__': main()
