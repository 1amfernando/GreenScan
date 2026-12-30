# texte_se.py <worktree> <gegenproben> — Dokumente zum Senioren-Modus (v33.NEUT)
import io, re, sys
W=sys.argv[1].rstrip('/')+'/'; GP=sys.argv[2]
def lies(p): return io.open(W+p,encoding='utf-8').read()
def schreib(p,t): io.open(W+p,'w',encoding='utf-8').write(t); print('ok',p)
schreib('docs/memory/05-fallen.md', lies('docs/memory/05-fallen.md').rstrip('\n')+"""
- **25.12.2026 (v33.NEUT)** Der Senioren-Modus versprach „Groessere Schrift" und hob EINE von 561 Textstellen: Er setzte nur die Grundschrift am `<body>`, und fast jede Stelle hat ihre eigene Groesse. Wer einen Schalter baut, misst seine
  WIRKUNG (jede Textstelle zweimal, mit und ohne), nicht dass die Klasse am `<body>` steht. Und `min-width` an einem Flex-Kind ersetzt dessen natuerliche Mindestbreite: Fuer Zeichen-Tasten
  richtig, fuer Wort-Tasten wird der Text gequetscht. Darum eine Liste von Klassen, nicht `button`.
""")
P='docs/CLAUDE-TAGEBUCH.md'; t=lies(P); a="\n**`touch_check` misst seit v32.25 ZWEI Breiten**"; assert t.count(a)==1; i=t.index(a)
schreib(P, t[:i].rstrip('\n')+"""

> **Ein Schalter wird an seiner Wirkung gemessen, nicht an seiner Klasse** (v33.NEUT). „Senioren-Modus: Grössere Schrift, grössere Tasten & mehr Kontrast“ stand in den Einstellungen. Gemessen:
> Von 561 Textstellen wurde eine grösser. Der Modus hob nur die Grundschrift am `<body>`, und fast jede Stelle setzt ihre eigene Grösse. Tasten wurden 48 px hoch, aber nicht breiter: Aus dem Kästchen zum
> Abhaken (24×24) wurde ein Schlitz (24×48), aus runden Knöpfen Eier. Die Absage im Kommentar („KEIN globaler Font-Scale“) stammte aus einer Zeit, in der jede Stelle ihre eigene Pixelzahl
> hatte. Seit die Schriften an acht Grössen hängen (`--fs-xs` bis `--fs-4xl`), genügt es, diese acht zu heben. **Ein Kommentar, der etwas ausschliesst, gilt nur so lange wie sein Grund.**
>
> **Und der Beweis, dass ohne den Schalter nichts anders ist, braucht dieselbe Seite.** Zwei geladene Seiten unterscheiden sich immer irgendwo (ein Zähler, ein Bild, das später kommt).
> Sicherer ist die Frage an die Regeln selbst: Der Browser liest beide Fassungen, und jede Regel, die dazukam, muss mit `body.senior` beginnen (30 von 30, keine fehlt).
> (`nutzersicht_check` E30, """+GP+""" Gegenproben.)
"""+t[i:])
P='docs/memory/04-pruefstaende.md'; t=lies(P); m=re.search(r'\| `nutzersicht_check` \| [^\n]*',t); assert m
t=t.replace(m.group(0),m.group(0).rstrip(' |')+'; E30: der Senioren-Modus macht wirklich jede Schrift groesser, Tasten bleiben rund, nichts wird abgeschnitten (v33.NEUT) |')
m=re.search(r'\| `atelier_check` \| [^\n]*',t); assert m
schreib(P,t.replace(m.group(0),m.group(0).rstrip(' |')+'. AT72: der Senioren-Modus im Atelier (v33.NEUT) |'))
P='docs/ATELIER.md'; t=lies(P); a="\n## 7 · Bedienung (macht der Kern)"; assert t.count(a)==1
schreib(P,t.replace(a,"""- Senioren-Modus (v33.NEUT): Die grösseren Schriften stehen in `index.html` (`body.senior #gs-atelier …`), nicht im Kern. `assets/atelier/1/` wird ein Jahr lang unverändert
  ausgeliefert; eine geänderte Datei dort bekäme niemand. Wer dem Kern eine neue Textstelle mit eigener Grösse gibt, trägt sie dort nach (`atelier_check` AT72).
"""+a))
P='docs/HAUPTFUNKTIONEN.md'; t=lies(P); a="\n## Offen — Lina"; assert t.count(a)==1; i=t.index(a); s=t.index('## Offen — Scanner')
nr=max(int(x) for x in re.findall(r'^(\d+)\. ',t[s:i],re.M))+1
schreib(P, t[:i].rstrip('\n')+"\n"+"""%d. ✅ v33.NEUT (`nutzersicht_check` E30) — **Der Senioren-Modus machte die Schrift nicht grösser** (1 von 561 Textstellen), und Tasten wurden nur höher. Jetzt wächst fast alles, in 61 Fenstern und
    13 Tabs 7807 von 7829 Textstellen, dazu die Infokarte, die Kartei und das Atelier (`atelier_check` AT72). Nichts bleibt unter 12 px. Ohne den Modus greift keine der neuen Regeln.

""" % nr+t[i:].lstrip('\n'))
io.open(W+'docs/status/2026-12-25-senioren-modus.md','w',encoding='utf-8').write("""### 2026-12-25 - v33.NEUT: Der Senioren-Modus macht die Schrift jetzt wirklich grösser

**Anlass:** Beim Prüfen der Einstellungen gemessen. Der Schalter verspricht „Grössere Schrift, grössere Tasten & mehr Kontrast“. Grösser wurde eine von 561 Textstellen.

**Geändert, nur mit eingeschaltetem Modus:**
- Die acht Schriftgrössen der App sind angehoben: kleine von 10 auf 12 px, der Fliesstext von 14 auf 16, Überschriften um zwei.
- Tasten, die nur ein Zeichen tragen, wachsen auch in die Breite. Vorher wurden sie nur höher.
- Infokarte, Kartei und 3D-Atelier rechnen in eigenen festen Grössen. Sie wachsen mit.
- Artnamen und Aufgaben brechen um, statt mit „…“ zu enden. Das Menü hat drei Spalten statt vier, die vier Zahlen auf der Startseite stehen in zwei Reihen.

**Geprüft:** `nutzersicht_check` E30 in 18 Ansichten bei 360 und 320 px, `atelier_check` AT72 im Atelier bei 320 und 360 px und quer. Alle elf Tabs bei 320, 360 und 412 px: Von 1020 Textstellen wachsen 1016, keine
Taste ragt neu hinaus. In 61 Fenstern und 13 Tabs wachsen 7807 von 7829 Textstellen oder sind schon ab 17 px gross. Ohne den Modus ist nichts anders: Alle 30 neuen Stilregeln beginnen mit `body.senior`,
keine alte fehlt, und sonst ist an der Datei nichts geändert. """+GP+""" Gegenproben, jede einzeln rot.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon; Menschen, die den Modus brauchen; 22 kleine Stellen, die gleich bleiben (Plaketten in der Pflanzenhilfe, ein paar Knöpfe).
"""); print('ok status')
