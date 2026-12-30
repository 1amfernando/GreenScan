# texte_zt.py <worktree> <gegenproben> — Dokumente zu „Tasten heissen, was sie tun" (v33.NEUZ)
import io, re, sys
W=sys.argv[1].rstrip('/')+'/'; GP=sys.argv[2]
def lies(p): return io.open(W+p,encoding='utf-8').read()
def schreib(p,t): io.open(W+p,'w',encoding='utf-8').write(t); print('ok',p)
P='docs/memory/04-pruefstaende.md'; t=lies(P)
for n,z in (('a11y_check','; passt der Name zur Handlung? Loeschen heisst nicht „Schliessen“, Abschicken nicht „Weiter“ (v33.NEUZ)'),('contrast_check','. **Seit v33.NEUZ auch die Zeichen auf Tasten** (✕ › ♡ ➤): 3 zu 1')):
    m=re.search(r'\| `%s` \| [^\n]*' % n,t); assert m; t=t.replace(m.group(0),m.group(0).rstrip(' |')+z+' |')
schreib(P,t)
schreib('docs/memory/05-fallen.md', lies('docs/memory/05-fallen.md').rstrip('\n')+"""
- **25.12.2026 (v33.NEUZ)** Ein geratener Name ist schlimmer als keiner: Der Auto-Labeler benennt Tasten nach ihrem Zeichen. Das ✕ im Gartentagebuch LOESCHT einen Eintrag und hiess
  „Schliessen“, das ➤ „Weiter“. Wer eine Taste mit einem Zeichen baut, gibt ihr selbst ein `aria-label`; ein vorhandener `title` gewinnt gegen das Raten. Und `contrast_check` uebersprang
  jeden Text unter zwei Zeichen, also jedes ✕: Eines war weiss auf fast weiss.
""")
P='docs/CLAUDE-TAGEBUCH.md'; t=lies(P); a="\n**`touch_check` misst seit v32.25 ZWEI Breiten**"; assert t.count(a)==1; i=t.index(a)
schreib(P, t[:i].rstrip('\n')+"""

> **Ein Name, den der Code rät, muss zur Handlung passen** (v33.NEUZ). Tasten ohne Namen bekommen seit langem einen aus ihrem Zeichen: ✕ heisst „Schliessen“, ➤ „Weiter“. Im
> Gartentagebuch löscht das ✕ aber den Eintrag. Wer sich den Bildschirm vorlesen lässt, hörte „Schliessen“ und löschte. `a11y_check` war grün, denn jede Taste HATTE einen Namen. Er fragt
> jetzt, ob der Name zu dem passt, was die Taste aufruft, und ob er zum Titel passt.
>
> Dazu eine Lücke im Kontrast: `contrast_check` übersprang jeden Text unter zwei Zeichen, weil Emoji keine Schriftfarbe haben. Ein ✕, › oder ♡ hat eine. Das ✕ am Giess-Hinweis im Garten war
> weiss auf fast weiss (1,09 zu 1), das Herz auf den Rezeptkarten hellgrau auf weiss. **Wer eine Ausnahme nach der Länge macht, prüft, was sonst noch so kurz ist.** ("""+GP+""" Gegenproben.)
"""+t[i:])
P='docs/HAUPTFUNKTIONEN.md'; t=lies(P); a="\n## Offen — Lina"; assert t.count(a)==1; i=t.index(a); s=t.index('## Offen — Scanner')
nr=max(int(x) for x in re.findall(r'^(\d+)\. ',t[s:i],re.M))+1
schreib(P, t[:i].rstrip('\n')+"\n"+"""%d. ✅ v33.NEUZ (`a11y_check`, `contrast_check`) — **Tasten hiessen anders, als sie wirken, und zwei Zeichen waren kaum zu sehen.** „Eintrag löschen“ statt „Schliessen“, „Senden“
    statt „Weiter“; das ✕ am Giess-Hinweis und das Herz auf Rezeptkarten haben jetzt Kontrast.

""" % nr+t[i:].lstrip('\n'))
io.open(W+'docs/status/2026-12-25-tasten-namen.md','w',encoding='utf-8').write("""### 2026-12-25 - v33.NEUZ: Tasten heissen, was sie tun

**Anlass:** Beim Durchgehen der Namen, die ein Bildschirmleser vorliest. Das ✕, das im Gartentagebuch einen Eintrag löscht, hiess „Schliessen“.

**Geändert:**
- Gartentagebuch: Das ✕ heisst „Eintrag löschen“ und ist nicht mehr fast durchsichtig.
- Lina, Scan-Chat, Kommentar und Nachricht: Der Pfeil heisst „Senden“ statt „Weiter“.
- Hat eine Taste einen Titel, gilt der, nicht der geratene Name. „1 Tag verschieben“ hiess „Erinnerung“.
- Garten: Das ✕ am Giess-Hinweis war weiss auf fast weissem Grund. Jetzt ist es zu sehen, ebenso das Herz auf Rezept- und Heilmittelkarten.
- `a11y_check` fragt, ob der Name zur Handlung passt. `contrast_check` misst auch Tasten, die nur ein Zeichen tragen (3 zu 1).

**Geprüft:** `a11y_check` und `contrast_check`, hell und dunkel; auf dem alten Stand sind beide rot. """+GP+""" Gegenproben, jede einzeln rot.

**Offen:** nichts
**Nicht geprüft:** ein echter Bildschirmleser; Tasten in Fenstern, die der Prüfstand nicht öffnet.
"""); print('ok status')
