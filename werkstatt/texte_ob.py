# texte_ob.py <worktree> <gegenproben> — Dokumente zum Offline-Schild (v33.NEUO)
import io, re, sys
W=sys.argv[1].rstrip('/')+'/'; GP=sys.argv[2]
def lies(p): return io.open(W+p,encoding='utf-8').read()
def schreib(p,t): io.open(W+p,'w',encoding='utf-8').write(t); print('ok',p)
schreib('docs/memory/05-fallen.md', lies('docs/memory/05-fallen.md').rstrip('\n')+"""
- **25.12.2026 (v33.NEUO)** Ein festes Schild ueber allem liegt auch auf den Knoepfen: „Offline" stand auf der Glocke, dem Menue und in jedem Fenster auf dem Schliessen. Es erscheint nur
  ohne Netz oder mit offenen Eintraegen, darum hat es kein Pruefstand gesehen: Alle messen im Ruhezustand. Wer etwas baut, das nur in einer LAGE erscheint, misst in dieser Lage
  (`nutzersicht_check` E29 stellt Netz und Warteschlange) und fragt an neun Punkten jedes Knopfs, wer obenauf liegt.
""")
P='docs/CLAUDE-TAGEBUCH.md'; t=lies(P); a="\n**`touch_check` misst seit v32.25 ZWEI Breiten**"; assert t.count(a)==1; i=t.index(a)
schreib(P, t[:i].rstrip('\n')+"""

> **Was nur in einer Lage erscheint, misst niemand im Ruhezustand** (v33.NEUO). Das Schild „Offline · Sync · N offen“ klebte fest oben rechts auf Ebene 8000: auf der Glocke, dem Menü und in
> jedem Fenster auf dem Schliessen-Knopf, in Lina auch auf „+ Neu“. Im Wald, wo es immer da ist, waren die drei Knöpfe zur Hälfte zu. Jeder Prüfstand lief mit Netz und leerer Warteschlange.
> Es steht jetzt in der Kopfleiste. Das Fenster dahinter zeigte „Pending Sync“, „Service Worker“ und eine „Letzte Sync“, die in Wahrheit der letzte Rezepte-Abruf war (`gs_last_sync_ts`).
> Und die Statuszeile in den Einstellungen sagte ohne Empfang „Nicht eingeloggt“: `canPush` fragt seit v30.24 auch nach dem Netz, die Frage davor hiess aber „angemeldet?“. **Wer eine
> zusammengesetzte Antwort für EINE ihrer Fragen nimmt, sagt im falschen Moment das Falsche.** (`nutzersicht_check` E29, """+GP+""" Gegenproben.)
"""+t[i:])
P='docs/memory/04-pruefstaende.md'; t=lies(P); m=re.search(r'\| `nutzersicht_check` \| [^\n]*',t); assert m
schreib(P,t.replace(m.group(0),m.group(0).rstrip(' |')+'; E29: das Offline-Schild liegt auf keinem Knopf (v33.NEUO) |'))
P='docs/HAUPTFUNKTIONEN.md'; t=lies(P); a="\n## Offen — Lina"; assert t.count(a)==1; i=t.index(a); s=t.index('## Offen — Scanner')
nr=max(int(x) for x in re.findall(r'^(\d+)\. ',t[s:i],re.M))+1
schreib(P, t[:i].rstrip('\n')+"\n"+"""%d. ✅ v33.NEUO (`nutzersicht_check` E29) — **Das Offline-Schild lag auf der Glocke, dem Menü und in jedem Fenster auf dem Schliessen.** Es steht jetzt in der Kopfleiste. Sein Fenster und
    die Statuszeile in den Einstellungen sagen, was ohne Netz geht und was noch aufs Hochladen wartet.

""" % nr+t[i:].lstrip('\n'))
io.open(W+'docs/status/2026-12-25-offline-schild.md','w',encoding='utf-8').write("""### 2026-12-25 - v33.NEUO: Das Offline-Schild liegt nicht mehr auf den Knöpfen

**Anlass:** Beim Durchgehen ohne Netz gefunden. Das Schild „Offline“ lag auf der Glocke und dem Menü, in Fenstern auf dem Schliessen, in Lina auch auf „+ Neu“.

**Geändert:**
- Das Schild steht in der Kopfleiste, bei 360 und 412 px mit Wort, bei 320 px nur mit Zeichen. Weisse Schrift hat jetzt überall mindestens 5,7 zu 1 Kontrast (vorher 2,3 bis 4,5).
- Sein Fenster sagt in normalen Worten, was ohne Netz geht und wie viele Einträge aufs Hochladen warten. „Letzte Sync“ ist weg: Dahinter stand die Zeit des letzten Rezepte-Abrufs.
- Die Zeile in den Einstellungen sagt ohne Empfang „Offline“ statt „Nicht eingeloggt“.

**Geprüft:** `nutzersicht_check` E29 bei 320, 360 und 412 px, je mit „Offline“, „1 offen“ und „12 offen“: jeder Knopf der Kopfleiste ist an neun Punkten frei. """+GP+""" Gegenproben, jede einzeln rot.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon im Funkloch.
"""); print('ok status')
