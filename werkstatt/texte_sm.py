# texte_sm.py <worktree> <gegenproben> — Dokumente zu „Fenster passen auf schmale Telefone" (v33.NEUW)
import io, re, sys
W=sys.argv[1].rstrip('/')+'/'; GP=sys.argv[2]
def lies(p): return io.open(W+p,encoding='utf-8').read()
def schreib(p,t): io.open(W+p,'w',encoding='utf-8').write(t); print('ok',p)
P='docs/memory/04-pruefstaende.md'; t=lies(P); a="| `touch_check` | Antippflächen unter 24×24 px (WCAG 2.5.8) |"; assert t.count(a)==1
schreib(P,t.replace(a,"| `touch_check` | Antippflächen unter 24×24 px (WCAG 2.5.8); was seitlich aus dem Bild ragt, auf elf Bildschirmen und seit v33.NEUW auch in jedem Fenster; dort dazu abgeschnittener Text und Text unter der Schliess-Taste (412 und 320 px) |"))
schreib('docs/memory/05-fallen.md', lies('docs/memory/05-fallen.md').rstrip('\n')+"""
- **25.12.2026 (v33.NEUW)** `overflow-y:auto` macht auch die Waagrechte zu `auto`: Der Browser rechnet das fehlende Gegenstueck um. `touch_check` nahm jeden Vorfahren mit
  `overflow-x:auto` als gewollte Seitwaerts-Leiste. In einem Fenster rollt immer einer senkrecht, also war dort nichts je zu breit, seit v33.09. Wer eine Ausnahme an einer berechneten
  Eigenschaft festmacht, misst sie einmal an dem Element, das NICHT gemeint ist. Und `grid-template-columns:1fr 1fr` heisst „mindestens so breit wie das laengste Wort": fuer Namen immer
  `minmax(0,1fr)`.
""")
P='docs/CLAUDE-TAGEBUCH.md'; t=lies(P); a="\n**`touch_check` misst seit v32.25 ZWEI Breiten**"; assert t.count(a)==1; i=t.index(a)
schreib(P, t[:i].rstrip('\n')+"""

> **Eine Ausnahme, die immer greift, ist ein ausgeschalteter Prüfstand** (v33.NEUW). `touch_check` misst seit v33.09 auch in Fenstern, ob etwas seitlich hinausragt. Gemeldet hat er dort
> nie etwas. Der Grund: Eine gewollte Seitwärts-Leiste erkannte er an einem Vorfahren mit `overflow-x:auto`. Ein Fenster setzt `overflow-y:auto`, und der Browser rechnet die andere Achse
> dann ebenfalls als `auto`. Damit war jedes Feld in jedem Fenster „Teil einer Leiste“. Seither muss eine Leiste auch wie eine aussehen: eine Zeile, die breiter ist als ihr Ausschnitt und
> nur waagrecht rollt.
>
> Dazu drei Lücken derselben Art: Er öffnete 42 von 59 Fenstern (die hinter `_gsNlOpen` nicht), das Artenblatt gar nicht, und er sah nur Bedienelemente, keinen Text. Erster Lauf mit allem:
> 36 Stellen. Im Ernte-Tracker ragte „Käufer“ auf jedem Telefon hinaus; bei 320 px fehlte beim Eingrenzen ohne Netz ein Teil von „Gruppe“ und „Höhe“, in „Meine Sammlungen“ der Knopf
> „Anlegen“, und lange Titel lagen unter der Schliess-Taste. „Ähnliche Arten“ im Artenblatt schnitt lange Namen sogar auf jedem Telefon ab; das hat v33.169 behoben, und der Prüfstand
> sieht es jetzt. Gefunden hat es ein Bild, kein Prüfstand. **Wer eine Fehlerklasse prüft, nennt im Bericht
> auch, WO er gesucht hat:** „0 Stellen“ und „42 Fenster“ stand da, seit v33.09, und niemand hat gefragt, welche 17 fehlen.
> ("""+GP+""" Gegenproben.)
"""+t[i:])
P='docs/HAUPTFUNKTIONEN.md'; t=lies(P); a="\n## Offen — Lina"; assert t.count(a)==1; i=t.index(a); s=t.index('## Offen — Scanner')
nr=max(int(x) for x in re.findall(r'^(\d+)\. ',t[s:i],re.M))+1
schreib(P, t[:i].rstrip('\n')+"\n"+"""%d. ✅ v33.NEUW (`touch_check`) — **Fenster waren auf Telefonen rechts abgeschnitten.** Ernte-Tracker (Käufer, auf jedem Telefon), „Ohne Netz eingrenzen“ (Gruppe und Höhe, 320 px),
    „Meine Sammlungen“, „Über GreenScan“, und lange Titel unter der Schliess-Taste. 36 Stellen, jetzt keine.

""" % nr+t[i:].lstrip('\n'))
io.open(W+'docs/status/2026-12-25-schmale-telefone.md','w',encoding='utf-8').write("""### 2026-12-25 - v33.NEUW: Fenster passen jetzt auch auf schmale Telefone

**Anlass:** Beim Durchgehen der Bildschirme gefunden. Bei „Ohne Netz eingrenzen“ waren „Gruppe“ und „Höhe“ auf einem schmalen Telefon rechts abgeschnitten.

**Geändert:**
- Eingrenzen ohne Netz: Die vier Felder teilen sich die Breite gleich.
- Ernte-Tracker: „Preis“ und „Käufer“ stehen auf dem Telefon untereinander. Vorher ragte „Käufer“ hinaus, und beim Hineintippen rutschte das ganze Fenster zur Seite.
- „Meine Sammlungen“ und „Über GreenScan“: nichts läuft mehr rechts hinaus.
- Ein langer Titel bricht um, statt unter der Schliess-Taste zu liegen, in jedem Fenster.
- `touch_check` prüft das jetzt wirklich in jedem Fenster, auch Text. Bisher hielt er jedes Fenster für eine gewollte Seitwärts-Leiste.

**Geprüft:** `touch_check` bei 412 und 320 px, 61 Fenster je Breite: vorher 36 Stellen, jetzt keine. """+GP+""" Gegenproben, jede einzeln rot. Bilder vorher und nachher angesehen.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon; Fenster, die Angaben brauchen und kein Öffner ohne Parameter erreicht (ausser dem Artenblatt).
"""); print('ok status')
