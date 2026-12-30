# texte_q1.py <worktree> <gegenproben> — Dokumente zum Quiz-Paket 1 (v33.NEUP). Zahlen aus $S/q1m/zahlen.json (q1_zahlen.py)
import io, re, sys, json
W=sys.argv[1].rstrip('/')+'/'; GP=sys.argv[2]; Z=json.load(io.open('@@WERKSTATT@@/q1m/zahlen.json',encoding='utf-8'))
z=lambda n: re.sub(r'(?<=\d)(?=(\d{3})+$)',"'",str(n)); R=Z['R']
def r(teil):
    k=[x for x in R if teil in x]; assert len(k)==1,(teil,k); return R[k[0]]
def pf(teil): a=r(teil); return '%s → %s'%(z(a[0]),z(a[1]))
def lies(p): return io.open(W+p,encoding='utf-8').read()
def schreib(p,t): io.open(W+p,'w',encoding='utf-8').write(t); print('ok',p)
P='docs/memory/03-daten-eigner.md'; t=lies(P); m=re.search(r'\| Welche Lernkarten\? \|[^\n]*\n',t); assert m
schreib(P,t.replace(m.group(0),m.group(0)+"| Welche Quiz-Antwort zu „essbar?“ und „giftig?“ stimmt, welche ist sicher falsch? | die Artenliste, ALLE Eintraege der Art | `_gsQuizFrage(sp, typ)` → `{a, f}` oder `null` = nicht fragen (v33.NEUP) | eigene Liste falscher Antworten; „Essbar“ ohne Zusatz bei einem Pilz; ein leiseres Wort als die Stufe; etwas fragen, das nur DIESES Geraet weiss (eigene Arten, spaet eingefuellte Vorlagen): die Frage des Tages ist ueberall dieselbe |\n"))
P='docs/memory/04-pruefstaende.md'; t=lies(P); m=re.search(r'\| `quiz_check` \| [^\n]*',t); assert m
schreib(P,t.replace(m.group(0),m.group(0).rstrip(' |')+'; seit v33.NEUP „essbar?“ und „giftig?“ ueber alle Arten: keine unsichere Antwort ist richtig, keine zutreffende gilt als falsch, auf jedem Geraet dieselbe, und die Ersatzfrage auch an den Tagen von 2028; ein ungepruefter Eintrag bekommt gar keine solche Frage, und eine alte Lernkarte dazu ruht |'))
schreib('docs/memory/05-fallen.md', lies('docs/memory/05-fallen.md').rstrip('\n')+"""
- **25.12.2026 (v33.NEUP)** Ein Quiz ist eine Auskunft: Auch die FALSCHEN Antworten lehren. „Nur gekocht" galt bei allen """+z(Z['speisepilze'])+""" Speisepilzen als falsch, „Essbar" war richtig, auch bei der roh
  giftigen Morchel und beim Baerlauch mit seiner Warnung „LEBENSGEFAHR". Zwei Faelle waren gruen: Sie massen nur, ob die richtige Antwort zur ART passt. Wer etwas wertet, misst jede
  Antwort gegen den Eintrag. Ist keine sicher, wird nicht gefragt.
- **29.12.2026 (v33.NEUP)** Die erste Fassung dieser Rechnung las EINEN Eintrag der Art. Vor grossen Mengen Ackersenf warnt aber nur einer von vieren. Regel: Eine ZUSAGE braucht jeden Eintrag, eine Warnung
  nur einen.
- **29.12.2026 (v33.NEUP)** `(seed >> 3) % 7` ist fuer eine Zahl ueber 2^31 negativ. Die Tageszahl des Quiz erreicht das an vielen Tagen ab dem 1.1.2028, und die Ersatzfrage waere leer geblieben. Regel: Was
  aus einem Datum rechnet, laeuft einmal mit einem Datum in zwei Jahren.
- **29.12.2026 (v33.NEUP)** Alle Vorraete des Quiz sperrten ungepruefte Eintraege, die Rechnung selbst nicht: Wer ihr einen gab, bekam „Nicht giftig" als richtige Antwort (1'475 von 9'863 Fragen). Regel: Die
  Sperre steht in der Rechnung, nicht nur an den Wegen, die heute zu ihr fuehren.
- **29.12.2026 (v33.NEUP)** „Ueben" legte Karten an, die es nie zeigte, und buchte sie als „heute geuebt". Regel: Ein Zaehler haengt an der Antwort der Person, nicht an der Funktion, die bucht.
""")
P='docs/CLAUDE-TAGEBUCH.md'; t=lies(P); m=re.search(r'\| Quiz-Serie und -Statistik \|[^\n]*\n',t); assert m
t=t.replace(m.group(0),"| Quiz-Antwort zu „essbar?“ und „giftig?“ (seit v33.NEUP) | `_gsQuizFrage(sp, typ)`: was bei dieser ART richtig ist (`a`) und drei Antworten, die sicher falsch sind (`f`); `null` heisst nicht fragen, bei einem ungeprüften Eintrag immer. Eine alte Lernkarte dazu ruht (`_gsTrainingRuht`): nicht gefragt, nicht gezählt, nicht gelöscht. Gelesen werden alle Einträge der Art; Doppelgänger über `_gsQuizDoppel` (ohne eigene Arten und ohne Vorlagen, die Frage des Tages ist auf jedem Gerät dieselbe) | eine eigene Liste falscher Antworten; „Essbar“ ohne Zusatz bei einem Pilz oder bei einer Art, von der EIN Eintrag warnt; ein leiseres Wort als bisher; `_gsSammelSicher` im Quiz (es kennt die eigenen Arten) |\n"+m.group(0))
a="\n**`touch_check` misst seit v32.25 ZWEI Breiten**"; assert t.count(a)==1; i=t.index(a)
schreib(P, t[:i].rstrip('\n')+"""

> **Ein Quiz ist eine Auskunft, und auch die falschen Antworten lehren** (v33.NEUP). Das Schnell-Quiz der Startseite wertete „Nur gekocht“ bei allen """+z(Z['speisepilze'])+""" Speisepilzen als falsch und „Ja, essbar“
> als richtig, auch bei der roh giftigen Morchel. Beim Bärlauch stand „Ja, essbar“, und seine Warnung „LEBENSGEFAHR: Verwechslung mit Herbstzeitlose“ kam nicht vor. Bei """+z(r('„nicht essbar“ gilt')[0])+""" giftigen Arten galt
> „Nicht essbar“ als falsch, weil „Giftig“ richtig war. Zwei Fälle waren grün: Sie prüften, ob die richtige Antwort zur Art passt, nie die falschen. Jetzt sagt `_gsQuizFrage`, was richtig und was
> sicher falsch ist, für das Schnell-Quiz und die Ersatzfrage des Tagesquiz. „Essbar“ ohne Zusatz gilt nur bei Stufe 0, ohne Warnung, ohne gefährlichen Doppelgänger und mit einer Speise im
> Eintrag ("""+z(Z['essbar'])+""" von """+z(Z['arten'])+"""). Ein Speisepilz heisst immer „Nur gut durchgegart, nach Pilzkontrolle“. Gibt der Eintrag keine sichere Antwort her, fragt das Quiz etwas anderes.
>
> **Eine Zusage braucht jeden Eintrag der Art, eine Warnung nur einen.** Die erste Fassung las den einen Eintrag, nach dem gefragt wird. Eine Gegenlese fand den Rest: Vor grossen Mengen Ackersenf warnt nur
> einer von vier Einträgen, „Nur als Tee“ galt bei Arten als falsch, deren zweiter Eintrag einen Tee nennt, und „Nur für Tiere giftig“ stand als falsche Antwort neben einem Text über Weidevieh.
>
> **Die Frage des Tages ist auf jedem Gerät dieselbe.** Die Antwort hing an `_gsSammelSicher`, und das kennt die eigenen, vom Scanner gelernten Arten und die Vorlagen, die zwei Sekunden nach dem Start dazukommen. Zwei
> Leute hätten am selben Tag Verschiedenes gelesen. Jetzt zählen nur Einträge der Liste.
>
> **Stufe 0 ist nur eine Angabe, wenn der Eintrag etwas zu Risiken sagt.** 38 Einträge trugen sie ohne ein Wort dazu, darunter „Rainweide“ (Liguster) und Geissblatt; 26 davon gelten seit v33.172 als
> ungeprüft, zwölf bleiben (Artischocke, Weissfichte). Gefunden hat es das Lesen der fertigen Antwortliste gegen bekannte Giftgattungen, kein Fall.
>
> **Die Sperre gehört in die Rechnung.** Alle Vorräte des Quiz liessen ungeprüfte Einträge weg. `dqBuildQuestion` selbst entwarnte, sobald man ihm einen gab: 1'475 von 9'863 erzwungenen Fragen hatten
> „Nicht giftig“ oder „Essbar“ als richtige Antwort (gemessen von einer anderen Sitzung). „Üben“ wäre der Weg dorthin gewesen; nachgestellt fragte es solche Karten schon bisher nicht, löschte sie aber
> still. Jetzt fragt die Rechnung zuerst `_gsQuizArt`, und die Karte wartet, bis die Art geprüft ist.
>
> **Eine Antwort, der eine Bedingung fehlt, ist eine falsche Antwort.** „Nur gut durchgegart, nach Pilzkontrolle“ stimmt beim Steinpilz. Beim Grauen Tintling fehlt „kein Alkohol“, und dagegen hilft kein Garen. Die
> Regel dafür gab es schon bei den Rezepten (`_gsPilzOhneAlkohol`); das Quiz ruft sie jetzt, statt eine eigene Liste zu führen. Und derselbe Pilz stand unter zwei lateinischen Namen einmal essbar und einmal
> giftig in der Liste: Wer eine Art fragt, sucht sie auch unter ihrem anderen Namen.
>
> **Was niemand gesehen hat, ist nicht geübt.** „Üben“ legte Karten zu Gift und Essbarkeit an, zeigte sie nie und buchte sie als richtig: Nach blossem Öffnen stand „1 heute geübt“ da (12 von 40 Versuchen). Ein Zähler
> hängt an der Antwort der Person, nicht an der Funktion, die bucht.
>
> **„Nie leiser“ gilt gegen JEDE Stelle, die etwas sagte.** Zwei Fragen nannten dieselbe Stufe verschieden: Stufe 2 hiess im Schnell-Quiz „Mässig giftig“ und in der Ersatzfrage „Leicht giftig“,
> Stufe 3 „Giftig“ und „Stark giftig“. Wer zwei Fassungen zusammenlegt, nimmt je das stärkere Wort. Gemessen wurde mit einer Matrix: jede Art, vier Fragen, vorher und nachher, mit dem Code der
> Seite.
>
> **Ein `>>` rechnet mit 32 Bit und Vorzeichen.** Die Tageszahl der Ersatzfrage wird ab dem 1. Januar 2028 an vielen Tagen grösser als 2^31, der Fragetyp wurde negativ und die Frage brach ab. Der Fall stellt jetzt auch
> 60 Tage von 2028. ("""+GP+""" Gegenproben.)
"""+t[i:])
P='docs/HAUPTFUNKTIONEN.md'; t=lies(P); a="\n## Offen — Lina"; assert t.count(a)==1; i=t.index(a); s=t.index('## Offen — Scanner')
nr=max(int(x) for x in re.findall(r'^(\d+)\. ',t[s:i],re.M))+1
schreib(P, t[:i].rstrip('\n')+"\n"+"""%d. ✅ v33.NEUP (`quiz_check`) — **Quiz: „essbar?“ und „giftig?“ aus einer Rechnung.** `_gsQuizFrage` für das Schnell-Quiz und die Ersatzfrage des Tagesquiz: Ein Speisepilz heisst „Nur gut
    durchgegart, nach Pilzkontrolle“, „Essbar“ steht nur, wo kein Eintrag der Art warnt, und kein Wort ist leiser als vorher. Folgt im Januar: Standort, Saison und Kategorie, „Üben“ und Battle.

""" % nr+t[i:].lstrip('\n'))
io.open(W+'docs/status/2026-12-25-quiz-essbar-giftig.md','w',encoding='utf-8').write("""### 2026-12-25 - v33.NEUP: Quiz – „essbar?“ und „giftig?“ aus einer Rechnung

**Anlass:** Beim Nachmessen des Quiz fiel auf, dass „Nur gekocht“ bei jedem Speisepilz als falsch gilt. Die Koordination hat diesen Teil vorgezogen; der Rest kommt im Januar.

**Gemessen über """+z(Z['arten'])+""" geprüfte Arten** (Schnell-Quiz der Startseite und Ersatzfrage des Tagesquiz, je „essbar?“ und „giftig?“), vorher → jetzt:

| | Fälle |
|---|---|
| „Essbar“ ist richtig, der Eintrag trägt eine Warnung (Bärlauch) | """+pf('der Eintrag trägt eine Warnung')+""" |
| „Essbar“ ist richtig, die Art hat Stufe 1 oder mehr | """+pf('„essbar“ ist richtig, die Art hat Stufe 1')+""" |
| „Essbar“ ist richtig bei einem Pilz, ohne ein Wort vom Garen | """+pf('bei einem Pilz, ohne ein Wort vom Garen')+""" |
| „Nicht essbar“ gilt bei einer giftigen Art als falsch | """+pf('„nicht essbar“ gilt')+""" |
| „Nicht giftig“ ist richtig bei einem Pilz oder trotz Warnung | """+pf('„nicht giftig“ ist richtig')+""" |
| Antwort leiser als vorher | 0 |

**Geändert:**
- `_gsQuizFrage(sp, typ)` sagt, was bei dieser Art richtig ist und welche drei Antworten sicher falsch sind. Ist nichts sicher, fragt das Quiz nach der Familie oder dem lateinischen Namen.
- Gelesen werden alle Einträge der Art: Warnt einer, heisst sie nicht „Essbar“. Nennt einer Tee oder Tiere, gilt das nicht als falsche Antwort.
- Speisepilze: „Nur gut durchgegart, nach Pilzkontrolle“. Stufe 5 heisst neu „Tödlich giftig“.
- Auf jedem Gerät dieselbe Frage: Eigene, vom Scanner gelernte Arten ändern keine Antwort.
- Ab 2028 wäre die Ersatzfrage an vielen Tagen leer geblieben (`>>` statt `>>>`).
- Nicht gefragt werden Pilze, die keinen Alkohol vertragen, und Namen, die auch eine giftige Art trägt.
- Battle und „Üben“ fragen wie bisher nicht nach Gift und Essbarkeit (folgt im Januar). „Üben“ zählt nur noch, was jemand beantwortet hat.

**Geprüft:** `quiz_check`, sechs neue Fälle und einer angepasst; auf dem alten Stand rot. """+GP+""" Gegenproben, jede einzeln rot. Die Gift-Kette (`_gsArtAnzeige`, `gsIstEssbar`, `gsMatchScanToDb`) ist unverändert.

**Offen:** nichts
**Nicht geprüft:** die Tagesfragen vom Server (eigene Tabelle); ob die Angaben der Artenliste stimmen; ein echtes Telefon.
"""); print('ok status')
