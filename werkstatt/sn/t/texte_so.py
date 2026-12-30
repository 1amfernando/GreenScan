# texte_so.py <worktree> <gegenproben> — Dokumente zu „Sorte 1“ (v33.NEUO)
import io, re, sys
W=sys.argv[1].rstrip('/')+'/'; GP=sys.argv[2]
def lies(p): return io.open(W+p,encoding='utf-8').read()
def schreib(p,t): io.open(W+p,'w',encoding='utf-8').write(t); print('ok',p)
P='docs/memory/03-daten-eigner.md'; t=lies(P); m=re.search(r'\| Je Art eine Karte \(Kartei, seit v33\.169\) \|[^\n]*\n',t); assert m
schreib(P,t.replace(m.group(0),m.group(0)+"| Welche SORTE ist es? (seit v33.NEUO) | im FUND der lateinische Name: hinter der Art, in Anfuehrung oder nach „cv.“, eine Angabe der KI. An einer eigenen Pflanze (`myPlants`, `plantings`) das Feld `variety`; Name und Latein bleiben die der Art | `_gsSorteAus(latin)`; steht ueberhaupt eine da, auch eine unlesbare: `_gsSorteDa(latin)` | sie in den NAMEN einer Pflanze schreiben (Gift-Gegenprobe, Rezepte, Ernte und Aussaat suchen am Namen); sie aus dem deutschen Namen lesen; „Essbar · Ja“ oder eine andere Entwarnung fuer eine Sorte: Die Liste kennt nur Arten |\n"))
P='docs/memory/04-pruefstaende.md'; t=lies(P); m=re.search(r'\| `scan_check` \| [^\n]*',t); assert m
schreib(P,t.replace(m.group(0),m.group(0).rstrip(' |')+'; seit v33.NEUO SO1 bis SO11 (`_scan_sorte.js`): die Sorte hinter dem Artnamen, je Sorte eine Karte, nie eine eigene Entwarnung, gelernt wird die Art, und eine Pflanze mit Sorte bleibt fuer Lina, Rezepte, Ernte und Aussaat dieselbe Pflanze (1515 Paare) |'))
schreib('docs/memory/05-fallen.md', lies('docs/memory/05-fallen.md').rstrip('\n')+"""
- **29.12.2026 (v33.NEUO)** Eine Angabe zur ART ist keine zur SORTE. „Essbar · Ja" stand auch ueber „Cucurbita moschata 'Zierkuerbis'": Die Liste kennt nur den Kuerbis. Wer zu einem Fund mit
  Sorte eine Entwarnung der Liste zeigt, sagt daneben, dass sie fuer die Art gilt, und laesst eine Warnung der KI zur Sorte stehen. Unter einer WARNUNG steht der Satz nie: Dort laese er sich
  als „deine Sorte ist nicht gemeint".
- **29.12.2026 (v33.NEUO)** „Unter einer Entwarnung" hiess im Code „ungiftig ODER essbar". Holunder, Petersilie und 39 weitere sind essbar UND leicht giftig: Unter „Maessig giftig" stand der Vorbehalt,
  der die Warnung schwaecht. Regel: Ein Vorbehalt haengt an dem WORT, das er einschraenkt („nicht giftig", „essbar"), nie am ganzen Fund. Wer eine Karte mit zwei Aussagen hat, fragt jede einzeln.
- **29.12.2026 (v33.NEUO)** Der erste Entwurf schrieb die Sorte in den Namen der eigenen Pflanze („Saeuleneibe 'Fastigiata'"). Sechs Stellen suchten sie am ganzen Namen und fanden sie nicht mehr, darunter
  Linas Gift-Gegenprobe. Jede einzeln zu flicken haette die siebte uebersehen. Regel: Wer etwas Neues speichert, sucht zuerst das Feld, das es dafuer schon gibt (`variety`, im Garten seit jeher), und
  laesst den Namen, wie er ist.
- **29.12.2026 (v33.NEUO)** Eine Moeglichkeit „Convallaria majalis 'Alba'“ trug keine Giftmarke: `_gsAltTox` verglich den ganzen lateinischen Text mit der Liste. Regel: Eine Warnung haengt an Gattung und
  Art; was dahinter steht (Sorte, Autor, Rang), nimmt ihr nichts.
""")
P='docs/CLAUDE-TAGEBUCH.md'; t=lies(P); m=re.search(r'\| Referenzbild einer ART \(seit v33\.74, Scanner 12\) \|[^\n]*\n',t); assert m
t=t.replace(m.group(0),"| Die Sorte eines Fundes (seit v33.NEUO) | der lateinische Name, hinter der Art in Anführung oder nach „cv.“, gelesen von `_gsSorteAus(latin)`; eine Angabe der KI. `_gsSorteDa(latin)` sagt, ob überhaupt eine dasteht, auch eine unlesbare oder verworfene. Eine eigene Pflanze trägt sie im Feld `variety` („Sorte“ im Formular), Name und Latein bleiben die der Art | sie in den Namen einer Pflanze schreiben; sie aus dem deutschen Namen lesen; eine Entwarnung für die Sorte (die Liste kennt nur Arten); der Satz „Angaben gelten für die Art“ unter einer Warnung, auch nicht unter „Leicht giftig“ einer essbaren Art (Holunder): Der Vorbehalt steht hinter dem Wort, das entwarnt („nicht giftig (nur die Art geprüft)“) |\n"+m.group(0))
a="\n> **Die Infokarte einer Art** (`openDetail`) hat eine Reihenfolge mit einem Grund:"; assert t.count(a)==1; i=t.index(a)
schreib(P, t[:i]+"""
> **Eine Sorte bekommt eine eigene Karte, aber keine eigene Entwarnung** (v33.NEUO). „Thai Constellation“ und die gewöhnliche Monstera teilten sich eine Karteikarte, und der Name sprang mit dem
> letzten Scan. Sechs Lehren:
> 1. **Kein neues Feld für etwas, das schon eines hat.** Der lateinische Name eines Fundes geht seit jeher durch Verlauf, Cloud-Zeile und Backup. Dahinter steht jetzt die Sorte, und `_gsSorteAus` ist der
>    eine Leser. Eine eigene Pflanze trägt sie im Feld `variety`, das es für Pflanzungen im Garten längst gab. Es brauchte keine Migration.
> 2. **Die Liste kennt Arten, keine Sorten.** Ein Zierkürbis ist auch ein Kürbis, eine Bittermandel auch eine Mandel. Unter „Ungiftig“ steht darum „Angaben gelten für die Art, nicht für die
>    Sorte.“, statt „Essbar · Ja“ heisst es „nur die Art geprüft“, und Lina liest denselben Zusatz hinter jedem Wort, das entwarnt. Unter einer Warnung steht er nie, auch nicht beim Holunder, der essbar und
>    mässig giftig ist: Der Vorbehalt gehört zu dem Wort, das er einschränkt. Warnt die KI bei der Sorte, bleibt die Warnung stehen, auch auf der Karteikarte.
> 3. **Was über Gift oder Essen redet, ist keine Sorte** („ungiftige Zuchtform“, „pet friendly“), auch kein Platzhalter („unbekannt“) und keine Beschreibung mit kleinem Anfang. Es verschwindet aber
>    nicht spurlos: `_gsSorteDa` weiss, dass hinter der Art etwas steht, und „essbar“ gilt dann nur für die Art. Gelesen wird nur der lateinische Name: „Ail de l'ours (l'herbe d'or)“ ergäbe sonst „ours (l“.
> 4. **Gelernt wird die Art.** Nennt der Fund nur Gattung und Sorte, ist die Sorte das, was gelernt wird, und jede ist ein eigener Eintrag. `_gsNormLat` nimmt zwei Wörter: „Hosta 'Blue Angel'“ wäre
>    damit „Hosta 'Blue Mouse Ears'“. `_gsLatWort` vergleicht die ganze Sorte, und weil jeder Vergleich durch diese eine Funktion geht, genügt die eine Stelle.
> 5. **Der Name einer Pflanze ist ein Schlüssel.** Der erste Entwurf nannte sie „Säuleneibe 'Fastigiata'“. Linas Gift-Gegenprobe suchte „Säuleneibe“ und fand sie nicht mehr: Auf „Kann ich meine
>    Säuleneibe essen?“ fehlte die Warnung. Ebenso Linas Aktionen, die Rezepte, die Ernteschätzung, das Licht und die Aussaatdaten. Gefunden haben es zwei Gegenlesen, kein Fall. Jede Stelle einzeln zu
>    flicken hätte die nächste übersehen; das vorhandene Feld machte alle Flicken unnötig. SO10 stellt 1'515 Pflanzen mit und ohne Sorte nebeneinander.
> 6. **Eine Warnung hängt an Gattung und Art.** Unter „Andere Möglichkeiten“ verglich `_gsAltTox` den ganzen Text: „Convallaria majalis 'Alba'“ stand ohne Giftmarke da, ebenso mit einem Autor dahinter. Bei einer Kreuzung („Aesculus x carnea“) ist das „x“ kein Artname; der erste Fall nahm nur zweiwortige Namen und sah das nicht. **Ein Fall, der seine Beispiele mit derselben Form auswählt wie die Regel, misst nur, was die Regel schon kann.** ("""+GP+""" Gegenproben.)
>"""+t[i:])
P='docs/HAUPTFUNKTIONEN.md'; t=lies(P); a="\n## Offen — Lina"; assert t.count(a)==1; i=t.index(a); s=t.index('## Offen — Scanner')
nr=max(int(x) for x in re.findall(r'^(\d+)\. ',t[s:i],re.M))+1
schreib(P, t[:i].rstrip('\n')+"\n"+"""%d. ✅ v33.NEUO (`scan_check` SO1–SO11) — **Die Sorte steht dabei:** auf der Ergebniskarte, in der Kartei (je Sorte eine Karte) und im Feld „Sorte“ der eigenen Pflanze. Im Fund steht sie hinter dem
    Artnamen im lateinischen Namen. Eine Entwarnung gilt für die Art, eine Warnung bleibt. Offen: Darf eine Sorte einer essbaren Art „Essbar · Ja“ heissen? Das entscheidet Fernando.

""" % nr+t[i:].lstrip('\n'))
io.open(W+'docs/status/2026-12-29-sorte-1.md','w',encoding='utf-8').write("""### 2026-12-29 - v33.NEUO: Die Sorte steht dabei

**Anlass:** Fernando, 25.12.2026: „Neue Sorten sollen gespeichert werden und als Karteikarte samt infos“. Arten sind es seit v33.169, Sorten seit heute.

**Gemessen:** Steht die Sorte im lateinischen Namen, reiste sie schon überall mit (Verlauf, Cloud, eigene Pflanze, Backup). Verloren ging sie in der Kartei: Art und Sorte teilten sich eine Karte.

**Geändert:**
- `_gsSorteAus(latin)` liest die Sorte hinter dem Artnamen. Kein neuer Speicher, keine Migration.
- Ergebniskarte: „Sorte laut KI: …“. Unter „Ungiftig“ steht „Angaben gelten für die Art, nicht für die Sorte.“, statt „Essbar · Ja“ „nur die Art geprüft“. Unter einer Warnung steht der Satz nie.
- Kartei: je Sorte eine Karte mit ihrem Foto, gezählt als eine Art. Warnt die KI bei der Sorte, warnt die Karte.
- Neu gelernt wird die Art. Nennt der Fund nur Gattung und Sorte („Hosta 'Blue Angel'“), ist jede Sorte ein eigener Eintrag.
- „Meine Pflanzen“: Das Formular hat das Feld „Sorte“ (`variety`), wie im Garten schon. Nach einem Scan ist es ausgefüllt und lässt sich ändern oder löschen. Name und Latein bleiben die der Art,
  darum finden Gegenprobe, Rezepte, Ernte, Aussaat und Lina die Pflanze wie jede andere. Karte, Suche, CSV-Export und Linas Rückfrage nennen die Sorte.
- „Andere Möglichkeiten“: Die Giftmarke hängt an Gattung und Art, gleich was dahinter steht. Eine Sorte heisst dort nie „essbar“, und die Gegenprobe stimmt ihr nicht zu.
- Lina und der Scan-Chat lesen hinter „nicht giftig“ und „essbar“ den Zusatz „(nur die Art geprüft)“. Der gespeicherte Scan in der Galerie sagt bei einer Sorte nicht mehr „Essbar“.
- Hat die Person die Art schon und nennt nur eine der beiden Pflanzen eine Sorte, fragt die App: „Eine weitere Pflanze?“
- Anweisung an die KI: eine Zeile. Die Sorte nur, wenn sie sicher erkennbar ist.

**Geprüft:** `scan_check` SO1 bis SO11, auf dem alten Stand rot. """+GP+""" Gegenproben, jede einzeln rot. Jede giftige Art der Liste bleibt mit einer Sorte dahinter erkannt.

**Offen:** nichts
**Nicht geprüft:** wie oft die KI eine Sorte richtig nennt (von hier antwortet kein Modell); ein echtes Telefon.
"""); print('ok status')
