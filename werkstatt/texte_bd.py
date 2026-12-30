# texte_bd.py <worktree> <gegenproben> — Dokumente zu den Bändern der Startseite (v33.NEUD); setzt den Standort-Hinweis voraus
import io, re, sys
W=sys.argv[1].rstrip('/')+'/'; GP=sys.argv[2]
def lies(p): return io.open(W+p,encoding='utf-8').read()
def nr(datei): return re.search(r'v33\.\d+', lies('docs/status/'+datei).split('\n')[0]).group(0)   # Nummern rutschen: aus der Status-Notiz lesen
ORT, FENSTER = nr('2026-12-24-standort-hinweis.md'), nr('2026-12-25-fernando-1.md')
def schreib(p,t): io.open(W+p,'w',encoding='utf-8').write(t); print('ok',p)
def zeile_nach(pfad, anfang, neu):
    t=lies(pfad); assert t.count('\n'+anfang)==1,(pfad,t.count('\n'+anfang),anfang); i=t.index('\n'+anfang)+1; j=t.index('\n',i); schreib(pfad,t[:j+1]+neu+'\n'+t[j+1:])
def an_zeile(pfad, anfang, mehr):
    t=lies(pfad); assert t.count('\n'+anfang)==1,(pfad,t.count('\n'+anfang),anfang); i=t.index('\n'+anfang)+1; j=t.index('\n',i); z=t[i:j]; assert z.endswith(' |')
    schreib(pfad,t[:i]+z[:-2].rstrip()+mehr+' |'+t[j:])

zeile_nach('docs/memory/03-daten-eigner.md','| Wann fragt die App nach dem Standort, und was steht da ohne Ort? |',
"| Wo steht ein Band, das etwas anbietet (Ort waehlen, App installieren, Battle fortsetzen, Probeabo)? | seit v33.NEUD `_gsBand(el)`: im Kasten `#gs-baender` auf der Startseite, immer nur das erste, beim Abmelden geleert | der Kasten bestimmt Platz und Ebene, das Band nur Farbe und Inhalt; eine Frist laeuft nur, solange man es sieht (`GS_PROBEABO_BAND_S`) | ein Band mit eigenem `position:fixed` an `<body>` haengen (es liegt dann auf dem Ausloeser und auf Linas neuester Antwort); eine Frist, die auf einem anderen Bildschirm ablaeuft |")
an_zeile('docs/memory/04-pruefstaende.md','| `nutzersicht_check` |',"; seit v33.NEUD die Baender der Startseite (E27): nie ueber dem Scanner oder Lina, eines nach dem anderen, beim Abmelden weg")
schreib('docs/memory/05-fallen.md', lies('docs/memory/05-fallen.md').rstrip('\n')+"""
- **24.12.2026 (v33.NEUD)** Der Standort-Hinweis war das vierte Band an `<body>`, nicht das einzige: „App auf Home-Bildschirm“ (iPhone), „Battle fortsetzen?“ und das Band zum Probeabo
  lagen ebenso auf dem Ausloeser und auf Linas neuester Antwort, und beim Abmelden blieben zwei davon fuer die naechste Person stehen, samt angefangenem Battle in `sessionStorage`.
  Regel: Nach einer Reparatur die Geschwister SUCHEN (alles Feste am unteren Rand auflisten); ein gemeinsamer Kasten mit EINER Regel statt vier Plaetzen; und `sessionStorage`
  ueberlebt das Abmelden genauso wie `localStorage`.
""")
P='docs/CLAUDE-TAGEBUCH.md'; t=lies(P); a="\n## 4d · Die Android-Huelle — "; assert t.count(a)==1; i=t.index(a)
schreib(P, t[:i].rstrip('\n')+"""

> **Wer ein Band repariert, sucht seine Geschwister** (v33.NEUD). Der Standort-Hinweis lag über Scanner und Lina (⟨ORT⟩). Danach alles aufgelistet, was fest am unteren Rand hängt: drei weitere
> Bänder, jedes mit eigenem Platz und eigener Ebene. „App auf Home-Bildschirm“ kam auf dem iPhone nach einer halben Minute und blieb bis zum ✕, auf dem Auslöser (29 %) und auf dem Ende von
> Linas Antwort, also genau dort, wo eine Warnung oder die Notfallnummer steht. „Battle fortsetzen?“ und das Band zum Probeabo ebenso (43 %). Vier Lehren:
> 1. **Ein Platz für alle statt vier Plätze.** `_gsBand(el)` legt jedes Band in denselben Kasten auf der Startseite; der Kasten bestimmt Ort und Ebene, das Band nur Farbe und Inhalt.
>    Zwei zugleich lagen vorher übereinander, jetzt kommt das nächste, wenn das erste weg ist.
> 2. **Eine Frist zählt nur, was jemand gesehen hat.** Das Band zum Probeabo geht nach zwölf Sekunden von selbst, und es kommt je Sitzung nur einmal. Auf der Startseite wohnend wäre es
>    für jeden abgelaufen, der gerade scannt.
> 3. **Beim Abmelden geht mit, was der Person gehört, auch aus `sessionStorage`.** Das angefangene Battle blieb liegen, und die App bot der nächsten Person am selben Gerät an, es
>    fortzusetzen. Die Aufräum-Regel fragt nach grossen Flächen (ab einem Drittel des Bildschirms); ein schmales Band sah sie nie.
> 4. **Ein Fall misst das Fenster, nicht das eine Feld darin.** Die erste Fassung fragte nach Linas Eingabefeld; mit dem neuen Fenster (⟨FENSTER⟩) liegt es tiefer, und der alte Stand wäre
>    grün gewesen, während das Band auf der Antwort lag.
>
> Prüfstand: `nutzersicht_check` E27, ⟨GP⟩ Gegenproben.
""".replace('⟨GP⟩',GP).replace('⟨ORT⟩',ORT).replace('⟨FENSTER⟩',FENSTER)+t[i:])
P='docs/HAUPTFUNKTIONEN.md'; t=lies(P); a="\n## Gegnerische Prüfung (16.11.2026, Pakete 7891b1d..d030e40)\n"; assert t.count(a)==1; i=t.index(a); s=t.index('## Offen — Home')
nr=max(int(x) for x in re.findall(r'^(\d+)\. ',t[s:i],re.M))+1
schreib(P, t[:i].rstrip('\n')+"\n"+"""%d. ✅ v33.NEUD (`nutzersicht_check` E27) — **Bänder auf der Startseite:** „App auf Home-Bildschirm“ (iPhone), „Battle fortsetzen?“ und das Band zum Probeabo hingen über der ganzen App, auf dem
    Auslöser und auf Linas Antwort. Jetzt stehen sie mit dem Standort-Hinweis an einem Platz auf der Startseite (`_gsBand`), eines nach dem anderen, und gehen beim Abmelden mit.
""" % nr+t[i:])
io.open(W+'docs/status/2026-12-24-baender.md','w',encoding='utf-8').write("""### 2026-12-24 - v33.NEUD: Bänder liegen nicht mehr über Scanner und Lina

**Anlass:** Nach dem Standort-Hinweis ("""+ORT+""") alles aufgelistet, was fest am unteren Rand hängt. Drei weitere Bänder lagen über der ganzen App: „App auf Home-Bildschirm“ (iPhone, nach einer
halben Minute, bis zum ✕), „Battle fortsetzen?“ (bis zum ✕) und das Band zum Probeabo (zwölf Sekunden). Im Scanner verdeckten sie den Auslöser zu 29 bis 43 %, bei Lina das Ende der Antwort.

**Geändert:**
- Alle drei stehen auf der Startseite, am selben Platz wie der Standort-Hinweis. Kommen mehrere, steht eines da; ist es weg, kommt das nächste.
- Das Band zum Probeabo geht nach zwölf Sekunden, in denen man es sieht. Auf einem anderen Bildschirm oder unter einem Fenster läuft die Zeit nicht.
- Beim Abmelden gehen die Bänder mit, und mit ihnen das angefangene Battle. Bis jetzt bot die App es der nächsten Person am selben Gerät an.
- Texte, Knöpfe, Farben und der Zeitpunkt, zu dem sie kommen, sind gleich.

**Geprüft:** `nutzersicht_check` E27: jedes Band auf der Startseite frei, auf dem Scanner weg, nie über Linas Fenster, die Reihenfolge, die Frist, das Abmelden. """+GP+""" Gegenproben, jede einzeln rot.

**Offen:** nichts
**Nicht geprüft:** ein echtes iPhone.
"""); print('ok status')
