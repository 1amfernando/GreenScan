# texte_at.py <worktree> <gegenproben> — Dokumente zu „Von innen, in 3D“ auf der Infokarte (v33.NEUA)
import io, re, sys
W=sys.argv[1].rstrip('/')+'/'; GP=sys.argv[2]
def lies(p): return io.open(W+p,encoding='utf-8').read()
def schreib(p,t): io.open(W+p,'w',encoding='utf-8').write(t); print('ok',p)
P='docs/ATELIER.md'; t=lies(P); a="\n**Wer „weniger Bewegung\" eingestellt hat, sieht ein ruhendes Bild:**"; assert t.count(a)==1; i=t.index(a)
t=t[:i]+"""
**Zwei Wege hinein:** die Kacheln im Gartenwissen und seit v33.NEUA die Infokarte einer Art (`_gsAkAtelier`, unter den Tasten und dem Heilpflanzen-Profil: Keine Warnung rückt dadurch tiefer). Welche Ansicht passt, sagt der Bauplan der Gattung (`_gsM3dBauplan`), nie die Kategorie der Liste:

| Bauplan | Ansicht | beginnt mit |
|---|---|---|
| Hut mit Lamellen, Röhren, Leisten oder Stacheln | `pilz` | `unter`, wie bei der Gattung |
| Laub- oder Nadelbaum | `baum` | Buche, Birke, Pappel, Apfelbaum oder Fichte: die eigene Gattung, sonst Buche bzw. Fichte |
| Kraut oder Strauch mit gewöhnlichen Laubblättern | `blatt-innen` | |
| alles andere (Trüffel, Morchel, Kaktus, Gras, Farn, Moos, Flechte, Alge, Tier, unbekannte Gattung) und die Ausnahmen in `GS_AK_NICHT` (Fetthenne, Erbsenpflanze, Wasserhahnenfuss, Heidekraut, Herbsttrompete) | kein Knopf | |

Der Knopf nennt, was gezeigt wird („Gezeigt wird: Buche.“, „Ein Modell, nicht diese Art.“), und sagt nichts über Gift oder Essbarkeit. „Zurück“ führt zur Karte: Wer IM Blatt begann, geht nicht erst über das ganze Blatt und den Baum
hinaus. Dafür nimmt `gsAtelierOeffnen` der Ansicht für die Dauer des Besuchs ihre `eltern` und gibt sie beim Schliessen zurück; so folgen Pfeil, Escape und der Verlauf der App derselben Regel. Beim nächsten neuen Ordner gehört das als Angabe in den Kern. Eine neue Gattung bekommt ihren Knopf von selbst, sobald `_gsM3dBauplan` sie kennt; hat sie keine gewöhnlichen Laubblätter, gehört sie in `GS_AK_NICHT`. AT80 fragt dafür eine feste Liste ab, auch Gattungen, die der Bauplan heute noch nicht kennt.
"""+t[i:]
schreib(P,t)
P='docs/memory/04-pruefstaende.md'; t=lies(P); m=re.search(r'\| `atelier_check` \| [^\n]*',t); assert m
schreib(P,t.replace(m.group(0),m.group(0).rstrip(' |')+'; seit v33.NEUA AT80 bis AT84: der Knopf auf der Infokarte, nur wo der Bauplan passt, unter allen Warnungen, und „Zurueck“ fuehrt zur Karte |'))
schreib('docs/memory/05-fallen.md', lies('docs/memory/05-fallen.md').rstrip('\n')+"""
- **30.12.2026 (v33.NEUA)** Ein Modell neben einem Artnamen ist eine Aussage ueber die Art. Nach der Kategorie der Liste haette ein Kaktus ein Blatt von innen bekommen, ein Trueffel einen Hut und die Asiatische
  Hornisse ein Blatt; bei 1072 Eintraegen kennt die App den Bauplan nicht, und dort steht kein Knopf. Regel: Wer ein Bild oder Modell an eine Art haengt, fragt `_gsM3dBauplan`, laesst den Knopf weg, wo er nichts weiss, und schreibt daneben, was gezeigt wird.
- **30.12.2026 (v33.NEUA)** „Zurueck" fuehrt dorthin, wo man herkam, auf JEDEM Weg. „Blatt von innen" hat im Atelier zwei Ansichten ueber sich (Blatt, Baum), und von der Infokarte aus hatte die niemand gesehen. Die erste Fassung zog die
  zwei Stufen in der App ab: Die Zurueck-Taste des Telefons stimmte, der Pfeil im Atelier und Escape nicht, zweimal schnell gedrueckt auch nicht, und ohne 3D-Grafik zaehlte sie unter null. Der Fall mass nur die Taste. Regel: Eine Regel
  gehoert dorthin, wo ALLE Wege sie lesen (hier `eltern` der Ansicht), und ein Fall geht jeden Weg, den ein Finger gehen kann.
""")
P='docs/CLAUDE-TAGEBUCH.md'; t=lies(P); a="\n\nPrüfstand: `atelier_check`. 159 Gegenproben, jede einzeln rot."; assert t.count(a)==1; i=t.index(a)
t=t[:i]+"""
24. **Ein Modell neben einem Artnamen ist eine Aussage über die Art** (v33.NEUA). Von der Infokarte führt ein Knopf ins Atelier. Welche Ansicht er öffnet, sagt der Bauplan der Gattung (`_gsM3dBauplan`), nicht die Kategorie der Liste: Sonst
    hätte ein Kaktus ein Blatt von innen bekommen, ein Trüffel einen Hut und die Asiatische Hornisse ein Blatt. Wo der Bauplan fehlt, fehlt der Knopf. Und er nennt, was gezeigt wird: „Gezeigt wird: Buche.“ steht auch bei der Eiche, „Ein
    Modell, nicht diese Art.“ bei jedem Kraut. Fünf Gruppen fielen erst beim Durchlesen aller Gattungen auf: Pflanzen, deren Spaltöffnungen nachts offen sind (Fetthenne), Kugelblätter in einer Gattung voller Kräuter (Erbsenpflanze, Senecio), Blätter unter oder auf dem Wasser (Wasserhahnenfuss), Nadelblätter (Heidekraut) und ein Pilz mit glatter Unterseite in einer Gattung mit Leisten (Herbsttrompete). Die Erbsenpflanze fand erst eine Gegenlese. Und der Knopf stand zuerst am Ende des Texts: Dort hätte er die Gegenanzeigen einer Heilpflanze um gut 100 px nach unten geschoben. **Etwas Schönes kommt unter alles, was warnt, auch unter das, was nachgeladen wird.**
25. **„Zurück“ führt dorthin, wo man herkam** (v33.NEUA). „Blatt von innen“ hat im Atelier zwei Ansichten über sich, Blatt und Baum. Wer von der Karte des Löwenzahns kam, hatte beide nie gesehen und landete mit „Zurück“ trotzdem beim ganzen
    Blatt. Die erste Fassung zog die zwei Stufen in der App ab, und AT81 war grün. Eine Gegenlese ging die anderen Wege: Der Pfeil im Atelier und Escape rufen den Kern direkt und führten weiter zum Baum, ebenso zweimal schnell „Zurück“, und ohne 3D-Grafik ergab das Abziehen eine negative Zahl, sodass ein Druck die App verliess. Jetzt nimmt die App der Ansicht für die Dauer des Besuchs ihre Eltern. Alle Wege lesen dieselbe Angabe. **Eine Regel gehört dorthin, wo alle Wege sie lesen, und ein Fall geht jeden Weg, den ein Finger gehen kann** (AT84). ("""+GP+""" Gegenproben.)"""+t[i:]
schreib(P,t)
P='docs/HAUPTFUNKTIONEN.md'; t=lies(P); a="\n## Gegnerische Prüfung (16.11.2026, Pakete 7891b1d..d030e40)"; assert t.count(a)==1; i=t.index(a); s=t.index('## Offen — Home')
nr=max(int(x) for x in re.findall(r'^(\d+)\. ',t[s:i],re.M))+1
schreib(P, t[:i].rstrip('\n')+"\n"+"""%d. ✅ v33.NEUA (`atelier_check` AT80–AT84) — **Von der Infokarte ins Atelier:** Vor „Ähnliche Arten“ steht „Ein Pilz von innen, in 3D“, „Ein Baum …“ oder „Ein Blatt …“, wo der Bauplan der Gattung passt. „Zurück“ führt zur Karte.

""" % nr+t[i:].lstrip('\n'))
io.open(W+'docs/status/2026-12-30-infokarte-atelier.md','w',encoding='utf-8').write("""### 2026-12-30 - v33.NEUA: Von der Infokarte ins Atelier

**Anlass:** Fernando, 25.12.2026: „Die Kartei bzw. Infokarte soll auch verbessert und verschönert werden“, und dazu Pflanze und Pilz von innen in 3D. Beides gab es, aber von der Karte einer Art führte kein Weg dorthin.

**Geändert:**
- Infokarte: ein Knopf mit Bild unter den Tasten, vor „Ähnliche Arten“. Keine Warnung und keine Gegenanzeige rückt tiefer. Beim Steinpilz beginnt der Pilz mit Röhren, bei der Birke steht eine Birke da, beim Löwenzahn sieht man ein Blatt von innen.
- Er steht nur, wo der Bauplan der Gattung passt (`_gsM3dBauplan`), und nennt, was gezeigt wird: ein Modell oder eine andere Art. Über Gift und Essbarkeit sagt er nichts.
- „Zurück“ führt zur Karte, auch aus einer Zelle heraus Stufe um Stufe. Wer die Karte schliesst, während die Ansicht lädt, bekommt sie nicht mehr vorgesetzt.
- Ein neues Kartenbild (`karte-blatt.webp`, 22 kB), aus der eigenen Ansicht gerechnet. Keine bestehende Datei des Ateliers ist geändert.

**Geprüft:** `atelier_check` AT80 bis AT84 mit allen Einträgen der Artenliste. """+GP+""" Gegenproben, jede einzeln rot.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon.
"""); print('ok status')
