# texte_kz.py <worktree> <gegenproben> — Dokumente zur Kartei-Zuordnung (v33.NEUZ)
import io, re, sys
W=sys.argv[1].rstrip('/')+'/'; GP=sys.argv[2]
def lies(p): return io.open(W+p,encoding='utf-8').read()
def schreib(p,t): io.open(W+p,'w',encoding='utf-8').write(t); print('ok',p)
P='docs/memory/03-daten-eigner.md'; t=lies(P); m=re.search(r'\| Welche Lernkarten\? \|[^\n]*\n',t); assert m
schreib(P,t.replace(m.group(0),"""| Welcher Eintrag der Liste steht fuer diesen Fund? | Fund (Name, Latein, Stufe der KI) | `_gsFundEintrag(lat, name, treffer, ki)`, ob einer es ist `_gsFundIstArt(sp, lat, name)` → `gleich` · `umbenannt` · `gruppe` · `name` · `''` = eine andere Art; Karte, Verlauf, Fenster und Zaehler: `_gsKarteiOrt(name, lat, ki)` (v33.NEUZ) | den Treffer von `gsMatchScanToDb` als „die Art“ zeigen (er nimmt zur Vorsicht auch den deutschen Namen: fuer eine WARNUNG richtig, fuer Name, Bild, Verweis und Lernen falsch); eine eigene Lernregel neben der Kartenregel; einen Eintrag nehmen, zu dem nur ein alter Name fuehrt, wenn die KI oder der Namensvetter lauter warnt |
| Ist das dieselbe Art unter anderem Namen? | Tabelle `GS_LAT_UMBENANNT` (GBIF) und Schreibweise | `_gsLatArt(x)` (EIN Name je Art), `_gsZweiArten(a, b)` (widersprechen sie sich?) | zwei lateinische Namen als Zeichenkette vergleichen; ein Paar ohne Beleg eintragen; eine Kette (a=b, b=c): `scan_check` FA20 |
| Wie laut warnt eine Karteikarte, und die Seite dahinter? | `_gsKarteiMarke(g).rang` (Karte), `_gsKarteiStufe(sp)` (Eintrag), `_gsFundKi(x)` (KI) | Weiss die Karte mehr als die Seite, nimmt sie es mit: `_gsKarteiMehr(g)`, `_gsKarteiKasten(key, sp)`; Ziel: `_gsKarteiZiel(g)` (v33.NEUZ) | eine zweite Rechnung in Fenster oder Seite; hinter einer Karte, die warnt, eine Seite ohne diese Warnung |
"""+m.group(0)))
P='docs/memory/04-pruefstaende.md'; t=lies(P); m=re.search(r'\| `scan_check` \| [^\n]*',t); assert m
schreib(P,t.replace(m.group(0),m.group(0).rstrip(' |')+'; seit v33.NEUZ FA1–FA38 (`scripts/_fund_art.js`): ein Fund, der mit einem Eintrag nur den deutschen Namen teilt, behaelt Name, Bild und Verweis und wird gelernt; keine Warnung geht verloren, und Karte, Fenster und Seite warnen gleich laut (angetippt, gelesen vom Bildschirm); ein aelterer Name, „cf." oder eine andere Schreibweise ist keine neue Art (FA19), die Tabelle der Namen stimmt in sich (FA20); eine Form, die die Liste nicht fuehrt („var. amara"), hat ihre eigene Karte; ein ungepruefter Eintrag entwarnt nie |'))
schreib('docs/memory/05-fallen.md', lies('docs/memory/05-fallen.md').rstrip('\n')+"""
- **29.12.2026 (v33.NEUZ)** Eine Zuordnung, die fuer die WARNUNG grosszuegig ist (kennt die Liste das Binomen nicht, gilt der deutsche Name), entschied auch ueber Name, Bild, Verweis, Lernen und das
  gespendete Foto. 17 von 216 Alltagspflanzen fuehrten zu einer anderen Art: Die Gartenrose war „Rosa elliptica". Regel: warnen darf der Name, benennen nur das Binomen. Wer eine Zuordnung fuer
  eine zweite Frage benutzt, fragt, was ein FALSCHER Treffer dort kostet.
- **29.12.2026 (v33.NEUZ)** Karte und Lernen hatten je ihre eigene Regel: „Orchidee (Phalaenopsis sp.)" stand auf der Karte der Liste und wurde daneben als neue Art gelernt; Kiwi und Habichtskraut kamen
  unter ihrem aelteren Namen als „neu gelernt" dazu. Regel: „steht das in der Liste?" hat EINE Antwort, auch fuer den, der speichert.
- **29.12.2026 (v33.NEUZ)** Neun Umbenennungen aus dem Kopf waren eine Stichprobe, keine Tabelle. Jetzt fragt die Tabelle, welche Namen echte Fundmeldungen tragen (GBIF, eine Abfrage je Art): 895 Namen.
  Regel: Wie oft etwas vorkommt, sagen die Daten, nicht das Gedaechtnis. Und zusammengelegt wird nur, was dieselbe Art IST: Die Spitzmorchel steht bei GBIF unter der Speisemorchel, hier nicht.
- **29.12.2026 (v33.NEUZ)** Die Karte warnte „Toedlich giftig", ein Tipp fuehrte auf eine Seite mit „Ungiftig". Eine Warnung ist erst fertig, wenn sie auf JEDER Seite steht, zu der sie fuehrt. Gemessen
  wird das mit echtem Antippen und dem Text auf dem Bildschirm: Ein Fall, der die Rechnung mit sich selbst vergleicht, war gruen.
- **29.12.2026 (v33.NEUZ)** Wer die Liste nach einer gelernten Art fragt, fragt OHNE die gelernten Arten. `gsMatchScanToDb` gibt ueber die Artengruppe auch eine eigene Art zurueck, sobald dieselbe Art aus
  der Community dazukommt: Die gelernte Art war ihr eigener Namensvetter, und ihre Seite sagte „Die Warnung stammt aus unserer Liste".
- **29.12.2026 (v33.NEUZ)** Ein Teil-Lauf ist kein Lauf. `scan_check` hat nach der Liste FAELLE weitere Bloecke (S1, S2, NL, A0) mit eigenen Seiten; ein Filter auf die Fallnamen erreicht sie nicht. Vier
  rote Faelle standen dort, waehrend alle gefilterten gruen waren. Regel: vor dem Abschluss die ganze Datei fahren.
- **25.12.2026 (v33.NEUZ)** v33.172 legte fest, dass eine Varietaet die Entwarnung ihrer Art nicht erbt — auf der Ergebniskarte, im Scan-Chat und bei Lina. Die Kartei liest dieselbe Zuordnung und
  blieb stehen: Die Bittermandel stand auf der Karte der Mandel, ohne die Warnung der KI, und ein Tipp fuehrte zur essbaren Art. Regel: Wer eine Antwort strenger macht, sucht jede Anzeige, die sie
  liest, auch die in einer anderen Zone.
- **25.12.2026 (v33.NEUZ)** Ein Fall stellte `gsAutoEnrichNewSpecies` still und am Ende zurueck; die App ruft es 300 ms spaeter, also im naechsten Fall. Regel: einen Zeitgeber stellt man ab, bevor er
  gesetzt wird (hier: die Funktion auf `null`), oder man wartet ihn ab.
- **29.12.2026 (v33.NEUZ)** Ein Eintrag der Liste, den niemand geprueft hat, sagt nichts: weder „ungiftig" noch, dass die KI unrecht hat. Er stand trotzdem ueber der Stufe der KI, und eine Karte mit
  „Stark giftig laut KI" fiel auf „Noch nicht geprueft" zurueck. Regel: Wer zwei Quellen gegeneinander haelt, fragt zuerst, ob beide ueberhaupt etwas wissen (`_gsArtOffen`).
- **29.12.2026 (v33.NEUZ)** Die KI warnt auf drei Arten: mit einer Stufe, mit „giftig" ohne Zahl und nur im Text („Nicht essen, Verwechslung mit Schierling"). Gezaehlt wurden die ersten zwei. Regel: Wer
  „warnt jemand?" fragt, zaehlt jede Form, in der gewarnt wird (`_gsFundKi`), und ein Hinweis auf eine Verwechslung reist mit der Art mit.
- **29.12.2026 (v33.NEUZ)** Welcher Text der KI ist gefaehrlich? Eine Wortliste entschied es und liess acht von neun gefaehrlichen Saetzen liegen („Verwechslungsgefahr mit dem Gefleckten Schierling!"). Regel: Gezeigt wird
  jeder Text, der keine klare Entwarnung ist (`_gsFundKiText`). Eine Liste der Gefahren ist nie fertig, eine Liste von fuenf Entwarnungen schon.
- **29.12.2026 (v33.NEUZ)** Wer eine andere Moeglichkeit antippte und zurueckging, verlor den Warntext der KI: Das Umbenennen ueberschrieb ihn mit dem Satz der App. Regel: Was ueberschrieben wird, weil die
  Person etwas AUSPROBIERT, wird vorher beiseitegelegt (`ki_warnung`, wie der Name in `ki_name`).
- **29.12.2026 (v33.NEUZ)** Karte und Seite stimmten, und die fuenf Knoepfe des Scan-Fensters fuehrten trotzdem auf die Seite OHNE den Kasten: Sie gaben nicht weiter, von welcher Karte man kommt. Regel: Wer
  eine Warnung an einen Weg haengt, zaehlt alle Wege dorthin (FA38 tippt jeden Knopf an).
- **29.12.2026 (v33.NEUZ)** Eine Ausnahme fuer Gattungseintraege blieb in der Gegenprobe gruen. In 4'640 gebauten Lagen aenderte sie genau eine Karte. Sie ist wieder draussen. Regel: Eine Regel ohne
  messbare Wirkung wird entfernt oder bekommt die Lage, fuer die sie da ist.
- **29.12.2026 (v33.NEUZ)** Ein Fall, der eine Art braucht, die NICHT in der Liste steht, nimmt einen erfundenen Namen oder sucht zur Laufzeit einen: Eine groessere Liste (#488) kennt morgen, was heute fehlt.
""")
P='docs/CLAUDE-TAGEBUCH.md'; t=lies(P); m=re.search(r'\| Eigene Arten in der Artenliste — was der Scanner neu kennenlernt[^\n]*\n',t); assert m
t=t.replace(m.group(0),"| Steht eine Art der Liste für einen Fund? (seit v33.NEUZ) | `_gsFundIstArt(sp, lat, name)` — `gleich` (dasselbe Binomen; „cf.“, Bindestrich, „hybrid“ und „spec.“ ändern nichts, `_gsLatWort`; „aff.“ ist eine andere Art) · `umbenannt` (ein Paar in `GS_LAT_UMBENANNT`, eine andere Schreibweise, oder derselbe Artname unter anderer Gattung, wenn der deutsche Name hierher führt) · `gruppe` (der Eintrag steht für seine Gattung: „Tulipa sp.“) · `name` (der Fund nennt keine Art, Name und Gattung oder Familie stimmen) · `''` = eine andere Art. `_gsFundEintrag(lat, name, treffer, ki)`: welcher Eintrag es ist, auch wenn die Erkennung einen anderen nahm; ein geprüfter geht einem ungeprüften derselben Art vor, und ein ungeprüfter sagt nichts über Gift. Führt nur ein anderer Name hierher und warnt die KI oder der Namensvetter lauter, bleibt der Fund für sich (`_gsFundLauter`). Gefragt von Ergebniskarte, Scan-Detail, Vergleich, Korrektur und beim Lernen (`_gsArtSchonDa`, `gsEigeneArtenLaden`). `_gsKarteiOrt(name, lat, ki)`: wohin ein Fund gehört — Karte, Verlauf, das Fenster dahinter und beide Zahlen fragen dasselbe. `_gsZweiArten(a, b)`: zwei Angaben, die sich widersprechen, sind zwei Arten. `_gsFundForm(sp, lat)`: der Zusatz hinter dem Artnamen, den der Eintrag nicht trägt („var. amara“) — in der Kartei eine eigene Karte; führt die Liste die Form nicht (`_gsScanNurArt`, v33.172), trägt die Karte die Warnung der KI oder „noch nicht geprüft“ und führt zum Scan. Wie laut die Karte warnt, sagt `_gsKarteiMarke(g).rang`; weiss sie mehr als die Seite dahinter, steht ihre Warnung dort in einem Kasten (`_gsKarteiMehr`, `_gsKarteiKasten`). Eine gelernte Art, die wie eine giftige der Liste heisst, trägt deren Stufe (`_vetter`), auf der Karte und auf ihrer Seite. Die Warnung der KI zählt mit Stufe, als „giftig“ ohne Zahl (3) und nur als Text (0.45): `_gsFundKi`. Prüfstand: `scan_check` FA1–FA38 | den Treffer von `gsMatchScanToDb` als „die Art“ zeigen, ohne zu fragen: er nimmt zur Vorsicht auch den deutschen Namen; ein ungeprüfter Eintrag für ein anderes Binomen als sein eigenes; ein Paar in der Tabelle ohne Beleg, oder eines, das zwei Arten zusammenlegt (Spitzmorchel); `s.name === r.name` als „schon gelernt“; eine Lernregel neben der Kartenregel; aus dem Namensvetter eine Entwarnung; eine zweite Rechnung der Lautstärke in Fenster oder Seite |\n"+m.group(0))
a="\n**`touch_check` misst seit v32.25 ZWEI Breiten**"; assert t.count(a)==1; i=t.index(a)
schreib(P, t[:i].rstrip('\n')+"""

> **Ein deutscher Name ist keine Art** (v33.NEUZ). `gsMatchScanToDb` sucht zuerst das Binomen; kennt die Liste es nicht, nimmt es den deutschen Namen. Für die Warnung ist das richtig: Ein
> Eisenhut anderer Art soll warnen wie der Eisenhut der Liste. Dieselbe Antwort entschied aber auch, wie der Fund heisst, welches Bild daneben steht, wohin der Knopf führt, ob die Art neu gelernt
> wird und welcher Art das gespendete Foto gehört. „Rose“ heisst in der Liste nur ein ungeprüfter Einlese-Eintrag, Rosa elliptica. Jede Gartenrose stand so in der Kartei, und gelernt wurde sie
> nie. Gemessen an 216 Alltagspflanzen: 17 führten zu einer anderen Art. Jetzt fragt `_gsFundIstArt`, ob der Eintrag für diesen Fund steht. **Warnen darf der Name, benennen nur das Binomen.**
>
> **Der Eintrag steht für den Fund, solange nichts lauter warnt.** Führt nur ein alter Name oder ein Zweitname zu einem harmlosen Eintrag, und die KI nennt den Fund giftig, stand hinter der warnenden
> Karte eine Seite mit „Ungiftig“. `_gsFundLauter` entscheidet das: Dann bleibt der Fund, was er ohne die Tabelle wäre, eine eigene Art mit ihrer Warnung. Ausnahme ist die Erkennung selbst: Führt sie
> genau hierher, gilt die Liste, wie bisher.
>
> **Eine Warnung ist fertig, wenn sie auf jeder Seite steht, zu der sie führt.** Karte, Scan-Fenster und Artenseite hatten je ihre eigene Rechnung. Jetzt gibt es eine (`_gsKarteiMarke` mit `rang`), und
> was die Karte mehr weiss als die Seite dahinter (ein Name, der lauter warnt, eine Warnung der KI aus einem anderen Scan, eine Form, die die Liste nicht führt), steht dort in einem Kasten darüber.
> Gefunden haben es zwei Gegenlesen, nicht die Fälle: Die verglichen die Rechnung mit sich selbst. Seither tippen FA21 bis FA38 die Karte an und lesen den Text auf dem Bildschirm. Dazu 6'600
> zufällige Zustände aus Scans, gelernten Arten und Namen, alter und neuer Stand nebeneinander: keine Seite leiser als ihre Karte.
>
> **Was der Name zur Warnung beiträgt, bleibt, überall.** Die Karte merkt sich den Namensvetter (`g.nur`) und trägt seine Giftmarke, auch wenn die Art gelernt ist; nennt die KI für diese Art eine höhere
> Stufe, gilt die höhere. Auch die gelernte Art selbst trägt die Stufe der Liste, mit dem Satz, woher sie kommt. Aus einem harmlosen Namensvetter wird nie eine Entwarnung. Und niemand ist sein
> eigener Namensvetter: Kommt dieselbe Art aus der Community dazu, gibt `gsMatchScanToDb` über die Artengruppe die gelernte Art zurück. Wer die Liste nach ihr fragt, lässt sie weg (`_gsListenTreffer`).
>
> **Wer nichts weiss, übertönt niemanden.** Über einem ungeprüften Eintrag der Liste gilt die Stufe der KI, sonst „Noch nicht geprüft“. Vorher fiel eine Karte mit „Stark giftig laut KI“ darauf zurück, sobald ein
> Einlese-Eintrag dasselbe Latein trug. Auch eine Warnung der KI nur als Text zählt, und ihr Hinweis auf eine gefährliche Verwechslung steht auf der Seite hinter der Karte, als Hinweis der KI. Texte aus
> der Community warnen ebenso, heissen dort aber „ein ungeprüfter Eintrag“, nicht „unsere Liste“. Das haben frische Leser gefunden, jeder mit einem Widerleger.
>
> **Was die KI schrieb, geht nicht verloren.** Führt nur ein anderer Name zum Eintrag, steht ihr Text auf dessen Seite und im Scan-Fenster, auch hinter jedem Knopf dort. Eine Wortliste „klingt gefährlich“
> übersah acht von neun gefährlichen Sätzen („Verwechslungsgefahr mit dem Gefleckten Schierling!“); jetzt fehlt nur, was eine klare Entwarnung ist. Und wer eine andere Möglichkeit antippt und zurückgeht, findet den Text der KI wieder (`ki_warnung`).
>
> **Karte und Lernen fragen dasselbe.** Der Lader hatte eine eigene Regel (Binomen oder Name) und lernte, was die Karte schon in der Liste fand: Kiwi (Actinidia deliciosa), Habichtskraut (Pilosella
> officinarum), „Grüner Knollenblätterpilz (Amanita cf. phalloides)“. Wegen „cf.“ hiessen zwei Pilze gleich („Amanita cf“) und teilten eine Karte. **Wer speichert, fragt dieselbe Funktion wie der, der zeigt.**
>
> **Welche Namen vorkommen, sagen die Daten.** Neun Umbenennungen aus dem Kopf deckten einen kleinen Teil. Jetzt stehen 895 Namen für 652 Arten in `GS_LAT_UMBENANNT`. Gefragt wurde GBIF je Art, unter welchen
> Namen Fundmeldungen eingehen, und jeder Name einzeln bestätigt (29.12.2026). Wo GBIF Arten zusammenlegt, die hierzulande getrennt sind, gilt das nicht: Die Spitzmorchel bleibt die Spitzmorchel. Rund 20
> Gattungswechsel, die GBIF noch unter beiden Namen führt (Curio rowleyanus), sind von Hand ergänzt.
>
> **Eine Form ist nicht ihre Art.** Seit v33.172 erbt eine Varietät, die die Liste nicht führt, keine Entwarnung: auf der Ergebniskarte, im Scan-Chat, bei Lina. Die Kartei blieb dabei zurück. Ein Fund
> „Bittermandel (Prunus dulcis var. amara)“ mit Giftstufe 4 der KI stand auf der Karte der Mandel, ohne Warnung, und ein Tipp führte zur essbaren Mandel. Zucchini, Zier- und Ölkürbis teilten sich
> eine Karte. Jetzt ist jede Form eine Karte, gezählt werden weiter Arten. **Wer eine Antwort strenger macht, sucht jede Anzeige, die sie liest.** ("""+GP+""" Gegenproben.)
"""+t[i:])
P='docs/HAUPTFUNKTIONEN.md'; t=lies(P); s=t.index('## Offen — Scanner'); i=t.index('\n## Offen — Lina')
nr=max(int(x) for x in re.findall(r'^(\d+)\. ',t[s:i],re.M))+1
schreib(P, t[:i].rstrip('\n')+"\n"+"""%d. ✅ v33.NEUZ (`scan_check` FA1–FA38) — **Jeder Fund behält seinen Namen:** Teilt er mit einem Eintrag der Liste nur den deutschen Namen, steht er in der Kartei unter seinem eigenen Latein, führt
    zu keiner anderen Art und wird gelernt (`_gsFundIstArt`, `_gsFundEintrag`). Ein älterer lateinischer Name führt zum Eintrag (`GS_LAT_UMBENANNT`). Eine Form hinter dem Artnamen („var. amara“) hat ihre
    eigene Karte (`_gsFundForm`). Karte, Scan-Fenster und Artenseite warnen gleich laut (`_gsKarteiMarke`, `_gsKarteiKasten`). Unverändert, mit Grund: die Zuordnung für Warnungen (`gsMatchScanToDb`,
    Prüfwerk, Lina), Sammlungen (ein Eisenhut anderer Art fiele sonst aus „Giftige“), Artvorschläge an den Server, die Detailansicht der Galerie.

""" % nr+t[i:].lstrip('\n'))
io.open(W+'docs/status/2026-12-29-fund-behaelt-seinen-namen.md','w',encoding='utf-8').write("""### 2026-12-29 - v33.NEUZ: Jeder Fund behält seinen Namen

**Anlass:** Fernando, 25.12.2026: „Neue Sorten sollen gespeichert werden und als Karteikarte samt infos und einem korrektem bzw dazu gehörige Bild“. Beim Bau der Sorten fiel auf, dass eine
Gartenrose in der Kartei als Rosa elliptica steht.

**Ursache:** Kennt die Liste das Binomen eines Funds nicht, nimmt die App den Eintrag mit demselben deutschen Namen. Für die Warnung ist das richtig, für Name, Bild, Verweis und Lernen nicht.

| 216 Alltagspflanzen, einmal gescannt | vorher | jetzt |
|---|---|---|
| Die Karte führt zu einer anderen Art | 17 | 0 |
| Eine Art, die die Liste nicht kennt, wird gelernt | 13 | 24 |
| Giftmarke der Karte leiser | – | 0 |

**Geändert:**
- `_gsFundIstArt(sp, lat, name)` sagt, ob ein Eintrag für den Fund steht: dasselbe Binomen, ein belegter anderer Name, ein Eintrag für die ganze Gattung. Derselbe deutsche Name allein genügt nicht.
- **Ältere und andere lateinische Namen** führen zum Eintrag der Liste: 895 Namen für 652 Arten, aus den Namen echter Fundmeldungen (GBIF, 29.12.2026). „cf.“, Bindestrich und Schreibweise ändern nichts.
- Kartei, Ergebniskarte, Scan-Detail, gespeicherte Scan-Ansicht, Bildvergleich, „Zu Garten/Wohnung“ und „Dein Foto zur Art beitragen“ fragen danach. Der Namensvetter heisst beim Latein: „In der Liste unter „Rose“: Rosa gallica“.
- **Karte, Scan-Fenster und Artenseite warnen gleich laut.** Eine Rechnung für alle drei (`_gsKarteiMarke`). Weiss die Karte mehr als die Seite dahinter, steht ihre Warnung dort in einem Kasten.
- Formen: „Bittermandel (Prunus dulcis var. amara)“ hat eine eigene Karte. Bisher stand sie auf der Karte der Mandel, ohne die Warnung der KI, und ein Tipp führte zur essbaren Mandel. Führt die Liste
  die Form nicht (Regel aus v33.172), trägt die Karte die Warnung der KI oder „Noch nicht geprüft“ und führt zum Scan. Auch Zucchini, Zier- und Ölkürbis sind jetzt drei Karten. Gezählt werden Arten.
- Verlauf: „in DB“ steht nur noch, wo die Liste die Art kennt. Zahl oben und beide Filter folgen, und gezählt werden so viele Arten wie in der Kartei.
- Gelernt wird jede Art, die die Liste nicht kennt, auch neben einem Namensvetter. Frühere Scans ab 95 % kommen beim nächsten Start dazu. Entfernen und Löschen treffen nur die eine Art.
- **Die Seite einer gelernten Art warnt wie ihre Karte:** Heisst sie wie eine giftige der Liste, trägt sie deren Stufe, mit dem Satz, woher sie kommt.
- **Der Warntext der KI reist mit** auf die Seite eines Eintrags, zu dem nur ein anderer Name führt. Er kommt auch zurück, wenn die Person eine andere Möglichkeit antippt und zurückgeht (auf main ging er verloren).

**Geprüft:** `scan_check` FA1–FA38, auf dem alten Stand rot; """+GP+""" Gegenproben, jede einzeln rot. 3'161 geprüfte Einträge und 871 andere Namen, alter und neuer Stand nebeneinander: keine Giftmarke leiser. Dazu 6'600 zufällige Karteien, angetippt und gelesen: keine Seite leiser als ihre Karte (vorher 735).

**Offen:** nichts
**Nicht geprüft:** ob die KI das richtige Binomen nennt; ein echtes Telefon.
"""); print('ok status')
