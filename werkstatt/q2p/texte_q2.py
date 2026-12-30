# texte_q2.py <worktree> <gegenproben> — Dokumente zum Quiz-Paket 2 (v33.NEUQ), auf dem Stand mit Paket 1
import io, re, sys
W=sys.argv[1].rstrip('/')+'/'; GP=sys.argv[2]
def lies(p): return io.open(W+p,encoding='utf-8').read()
def schreib(p,t): io.open(W+p,'w',encoding='utf-8').write(t); print('ok',p)
P='docs/memory/03-daten-eigner.md'; t=lies(P); m=re.search(r'\| Welche Quiz-Antwort zu „essbar\?“ und „giftig\?“ stimmt, welche ist sicher falsch\? \|[^\n]*\n',t); assert m
neu=m.group(0).replace('Welche Quiz-Antwort zu „essbar?“ und „giftig?“ stimmt','Welche Quiz-Antwort stimmt').replace(' | eigene Liste falscher Antworten;',', seit v33.NEUQ fuer jeden Fragetyp | eigene Liste falscher Antworten; ein Vorgabewert fuer ein leeres Feld;'); assert neu.count('v33.NEUQ')==1 and 'Welche Quiz-Antwort stimmt' in neu
schreib(P,t.replace(m.group(0),neu))
P='docs/memory/04-pruefstaende.md'; t=lies(P); m=re.search(r'\| `quiz_check` \| [^\n]*',t); assert m
schreib(P,t.replace(m.group(0),m.group(0).rstrip(' |')+'; seit v33.NEUQ dasselbe fuer Gruppe, Saison und Standort, und die Quiz-Karte der Startseite hat EINEN Schreiber |'))
schreib('docs/memory/05-fallen.md', lies('docs/memory/05-fallen.md').rstrip('\n')+"""
- **25.12.2026 (v33.NEUQ)** „Eine richtige Antwort" ist nur die halbe Regel. Das Quiz stellte genau EINE Option als richtig hin, und E4 war gruen; bei 1'964 von 3'186 Arten stimmte aber
  auch eine der „falschen" („Gärten, Wälder, Wegränder", falsch: „Garten / Siedlung"). Wer etwas wertet, misst die FALSCHEN Antworten gegen den Eintrag, nicht nur die richtige.
- **25.12.2026 (v33.NEUQ)** Zwei Schreiber fuer eine Karte sieht nur, wer den START beobachtet. `initQuiz` und `renderDailyQuizTeaser` fuellten dieselbe Karte; mit Netz blitzte eine Frage
  bis 1,7 s auf, ohne Netz verdeckte sie „Jetzt starten", „Battle" und „Ueben". Jeder Fall rief eine der beiden direkt und war gruen. Ein Fall zeichnet den Verlauf der Karte ab dem ersten
  Bild auf, mit und ohne Netz.
- **25.12.2026 (v33.NEUQ)** Zuerst das Geraet messen, auf dem die Liste FEHLT. `_gsListeLesen` gibt `null`, wenn es den Schluessel nicht gibt. Beim Bau blieb darum das Profilfenster leer, bei
  allen ohne Jahresarchiv; der eigene Fall brachte das Archiv immer mit und war gruen, gefunden hat es `wiring_check`. Und Beiwerk (ein Zaehler) steht nach dem Speichern und in `try`.
""")
P='docs/CLAUDE-TAGEBUCH.md'; t=lies(P); a="\n**`touch_check` misst seit v32.25 ZWEI Breiten**"; assert t.count(a)==1; i=t.index(a)
schreib(P, t[:i].rstrip('\n')+"""

> **Eine falsche Antwort muss bei dieser Art auch falsch sein** (v33.NEUQ). Das Quiz baute seine Fragen an drei Stellen: Ersatzfrage, Battle und „Üben“. Gemessen über 3'186 geprüfte Arten
> galt bei 1'635 eine zutreffende Jahreszeit als falsch („Apr–Jun“: „Sommer“) und bei 1'964 ein zutreffender Standort. Bei 88 Arten stand gar nichts im Eintrag, und der Vorgabewert war „richtig“.
> Das Zeichen über der Frage verriet die Lösung (☠️ über „Wie giftig ist …?“). `_gsQuizFrage(sp, typ)` gilt jetzt für jeden Fragetyp (`_gsQuizFrageFeld` für Name, Gruppe, Saison und Standort): was
> richtig ist und was bei dieser Art sicher falsch ist. Gibt der Eintrag das nicht her, kommt `null`, und das Quiz fragt etwas anderes.
>
> **„Üben“ bucht nur, was jemand gesehen hat.** Zu Giftigkeit und Essbarkeit gab es nur zwei falsche Antworten, die Karte war damit nicht baubar und wurde still als richtig gebucht. Nach 60
> gezeigten Karten standen 80 im Lernstand, und nach Gift hat „Üben“ nie gefragt.
>
> **Die Quiz-Karte der Startseite hatte zwei Schreiber.** Das alte Schnell-Quiz (`initQuiz`) legte beim Start eine andere Frage in dieselbe Karte. Mit Netz verschwand sie nach 0,03 bis 1,7
> Sekunden unter dem Finger. Ohne Netz blieb sie und verdeckte „Jetzt starten“, „Battle“ und „Üben“; ihr Knopf „Nächste ›“ brachte immer dieselbe Frage, und jede Wiederholung zählte für die
> Serie. Das Schnell-Quiz, sein Fenster ohne Zugang und der Schlüssel `gs_quiz_streak` im Abgleich sind weg. Die richtigen Antworten der Tagesfrage zählen jetzt im Profil: „Quiz korrekt“ stand
> dort für alle auf 0. ("""+GP+""" Gegenproben.)
"""+t[i:])
P='docs/HAUPTFUNKTIONEN.md'; t=lies(P); a="\n## Offen — Lina"; assert t.count(a)==1; i=t.index(a); s=t.index('## Offen — Scanner')
nr=max(int(x) for x in re.findall(r'^(\d+)\. ',t[s:i],re.M))+1
schreib(P, t[:i].rstrip('\n')+"\n"+"""%d. ✅ v33.NEUQ (`quiz_check`, `scan_check` E4) — **Quiz: eine Frage hat eine richtige Antwort.** Eine Rechnung (`_gsQuizFrage`) für Ersatzfrage, Battle und „Üben“, beide neu mit Giftfragen; die Karte der
    Startseite hat einen Schreiber und steht vom ersten Bild an; richtige Tagesantworten zählen im Profil. Das alte Schnell-Quiz und sein Fenster ohne Zugang sind weg.

""" % nr+t[i:].lstrip('\n'))
io.open(W+'docs/status/2026-12-25-quiz-eine-antwort.md','w',encoding='utf-8').write("""### 2026-12-25 - v33.NEUQ: Quiz – eine Frage, eine richtige Antwort

**Anlass:** Beim Bau der Gemüse-Kategorie fiel auf, dass das Quiz Antworten als falsch zählt, die stimmen.

**Gemessen über 3'186 geprüfte Arten, vorher → jetzt:**
- Eine zutreffende Jahreszeit galt als falsch: 1'635 → 0. Ein zutreffender Standort galt als falsch: 1'964 → 0.
- Ein Vorgabewert für ein leeres Feld galt als richtig: 88 → 0. Die Antwort war roher Text („Gärten, wälder, wegränder“): 1'155 → 0.

**Geändert:**
- `_gsQuizFrage` (seit Paket 1 für „essbar?“ und „giftig?“) sagt für jeden Fragetyp, was richtig und was sicher falsch ist. Ohne eindeutige Antwort fragt das Quiz etwas anderes.
- „Üben“ und Battle fragen jetzt auch nach Giftigkeit und Essbarkeit. „Üben“ bucht nur Karten, die jemand gesehen hat.
- Startseite: Die Quiz-Karte steht vom ersten Bild an und wechselt nicht mehr. Das alte Schnell-Quiz ist weg (mit Netz blitzte es auf, ohne Netz verdeckte es „Üben“ und „Battle“).
- Profil: Richtige Tagesantworten zählen. „Quiz korrekt“ stand für alle auf 0, drei Meilensteine waren nicht zu erreichen.

**Geprüft:** `quiz_check` (fünf neue Fälle, vier angepasst) und `scan_check` E4; auf dem alten Stand rot. """+GP+""" Gegenproben, jede einzeln rot.

**Offen:** nichts
**Nicht geprüft:** die Tagesfragen vom Server (eigene Tabelle, `quiz_gen_check`); ob der Server den Erfolg „Quiz-Serie“ annimmt; ein echtes Telefon.
"""); print('ok status')
