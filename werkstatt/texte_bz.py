# texte_bz.py <worktree> <gegenproben> — Dokumente zu Suche 14 (Bekanntes zuerst), v33.NEUB; geht mit und ohne „Suche 13b“ davor
import io, re, sys
W = sys.argv[1].rstrip('/') + '/'; GP = sys.argv[2]
def lies(p): return io.open(W + p, encoding='utf-8').read()
def schreib(p, t): io.open(W + p, 'w', encoding='utf-8').write(t); print('ok', p)
def nach_letzter(p, marken, neu):
    l = lies(p).split('\n'); k = [i for i, z in enumerate(l) if any(re.match(m, z) for m in marken)]; assert k, (p, marken)
    l.insert(k[-1] + 1, neu.rstrip('\n').replace('⟨GP⟩', GP)); schreib(p, '\n'.join(l))
def ers(p, a, b):
    t = lies(p); assert t.count(a) == 1, (p, t.count(a), a[:90]); schreib(p, t.replace(a, b))

nach_letzter('docs/memory/05-fallen.md', [r"  anderes aufgeschrieben hat, und mit allen Giftnamen", r"  \(`artnamen_check` A3\)\. Lieber kein Name"], """- **v33.NEUB · Suche 14** Wer „enz" tippte, sah fuenfmal „Enzian" ohne Pruefung:
  Kurze Gattungsnamen einer alten Flora gewannen den Gleichstand nach Laenge.
  Regel: Was die App kennt, steht vor dem, was sie nur auffuehrt — und das hebt
  nie eine essbare Art ueber eine giftige, die besser passt (`_gsSucheGiftVorn`,
  gemessen gegen die Ordnung davor). Eine Such-Ordnung wird an Listen
  gewaehlt, die vorher feststehen, eine davon aus fremder Hand (die in der
  Schweiz oft gemeldeten Arten). `scan_check` SU18.""")

nach_letzter('docs/memory/03-daten-eigner.md', [r"\| Was meint ein Schweizer Wort in der Suche\?"], "| In welcher Reihenfolge stehen die Treffer der Artensuche? (seit v33.NEUB) | `_gsSucheRang`: Naehe zum Getippten, dann `_gsSucheRangzahl` | Suche, „Pflanze hinzufuegen\" und Menue-Suche lesen dieselbe Liste | eine Sortierung daneben; einen Vorzug einbauen, der nicht durch `_gsSucheGiftVorn` geht |")
ers('docs/memory/04-pruefstaende.md', "an den Giftnamen: nie eine essbare Art davor;", "an den Giftnamen: nie eine essbare Art davor; seit v33.NEUB SU18: Bekanntes zuerst, und dabei rueckt nie eine essbare Art vor eine giftige, die besser passt;")

P = 'docs/CLAUDE-TAGEBUCH.md'
nach_letzter(P, [r"\| Ein Schweizer Wort in der Suche \(seit v33\."], "| Reihenfolge der Treffer in der Artensuche (seit v33.NEUB) | `_gsSucheRang`: zuerst die Nähe zum Getippten (`sc`), dann für alles, was über einen Namen kommt, der Rang (`_gsSucheRangzahl`: geprüft vor ungeprüft, Gattungsnamen der alten Flora hinten, ein Wortanfang im Namen vor denselben Buchstaben mitten im Wort, die von Hand gewählten Listen `GS_SUCHE_STAMM`), zuletzt `_gsSucheGiftVorn` | eine eigene Sortierung in einer Anzeige; einen Vorzug für „bekannt“, „beliebt“ oder „oft gesucht“, der eine essbare Art vor eine giftige schiebt, die besser zum Getippten passt |")
nach_letzter(P, [r"> \(`scan_check` SU8, SU14–SU17, ", r">    das Werkzeug auch die früheren Namen derselben Pflanze fragt"], """>
> **Der kürzeste Name ist nicht der gemeinte** (v33.NEUB, Suche 14). „enz“ zeigte fünfmal „Enzian“ und keinen, über den die App etwas weiss, „kami“ und „veil“ ebenso. 1'383 Einträge stammen
> aus einer alten Flora, viele heissen dort nur wie ihre Gattung („Veilchen“ steht 17-mal da), und bei gleicher Nähe gewann der kürzere Name. Gewählt ist die neue Ordnung an zwei Listen, die
> vorher feststanden: 115 Alltagswörter und die 250 Arten der App, die in der Schweiz am häufigsten gemeldet werden (GBIF, abgefragt am 24.12.2026; nur zum Messen, nichts davon wird
> ausgeliefert). Die gemeinte Art steht unter den ersten drei bei 418 statt 392 von 457 bzw. 723 statt 637 von 994 Eingaben. Fünf Lehren:
> 1. **Ein Vorzug braucht eine Grenze, und die gilt durch den Bau.** `_gsSucheGiftVorn` schiebt jede giftige Art, die nach der Nähe vor einer essbaren stand, wieder vor sie. Gemessen über 9'590
>    Eingaben gegen den Stand davor: null Paare.
> 2. **Klassen sind Bereiche, keine Zahlen.** Die Regel fragte nach 500, 600 und 700. Trifft ein Wort auch einen fremdsprachigen Namen, heisst die Klasse 683, und „aster“ zeigte weiter
>    siebenmal „Aster“ ohne Prüfung. Gefunden hat es der Fall, weil er das Verzeichnis geladen hatte.
> 3. **Ein Merker an einem geteilten Eintrag braucht einen freien Namen.** `e.w` trug schon die Wörter aus Suche 13. Nichts stürzte ab, 461 von 1'116 Reihenfolgen waren anders. Wer nur
>    beschleunigt, vergleicht das Ergebnis vorher und nachher.
> 4. **Wer genau so heisst wie das Wort, bleibt vorn.** Der Vorzug der gewählten Listen schob „Ringelblume (Wild)“ vor die Ringelblume.
> 5. **Was jemand selbst bestimmt hat, kennt er.** Eine eigene Art ist ungeprüft und bekommt trotzdem keinen Abzug.
>
> (`scan_check` SU8, SU16, SU18, ⟨GP⟩ Gegenproben.)""")

P = 'docs/HAUPTFUNKTIONEN.md'; t = lies(P); n = 18 if '\n17. ✅ ' in t[t.index('16. ✅ v33.'):] and '`artnamen_check`' in t[t.index('16. ✅ v33.'):] else 17
nach_letzter(P, [r"    steht nie neu eine essbare \(2'927 Eingaben", r"    Offen: Namen auf Französisch, Italienisch, Englisch und Spanisch \(13b\)", r"    Deutsch bleibt die Suche gleich \(10'842 getippte Wortanfänge"], str(n) + """. ✅ v33.NEUB (`scan_check` SU8, SU16, SU18) — **Kurze Namen ohne Prüfung schoben sich vor das Bekannte.** „enz“ zeigte fünfmal „Enzian“ aus einer alten Flora und keinen, über den die
    App etwas weiss. Jetzt stehen geprüfte Arten vor ungeprüften, Gattungsnamen dahinter, und ein Wortanfang im Namen zählt mehr als dieselben Buchstaben mitten im Wort. Unter den ersten
    drei steht die gemeinte Art bei 418 statt 392 von 457 Eingaben (Alltagswörter) und bei 723 statt 637 von 994 (häufig gemeldete Arten der Schweiz). Jede Suche findet dasselbe wie
    vorher, nur anders geordnet, und keine essbare Art rückt vor eine giftige, die besser passt (9'590 Eingaben). ⟨GP⟩ Gegenproben, jede einzeln rot.""")

io.open(W + 'docs/status/2026-12-24-suche-bekanntes.md', 'w', encoding='utf-8').write("""### 2026-12-24 - v33.NEUB: Die Suche zeigt zuerst, was die App kennt

**Anlass:** Wer „enz“ tippte, sah fünfmal „Enzian“ mit „nicht geprüft“ und keinen, über den die App etwas weiss. Bei „kami“, „veil“ und „nelk“ war es ebenso. Es sind Gattungsnamen aus einer
alten Flora, und bei gleicher Nähe gewann der kürzere Name.

**Geändert:**
- Geprüfte Arten stehen vor ungeprüften. Tragen drei oder mehr Einträge denselben Namen, ist es eine Gattung, und sie stehen dahinter.
- Ein Wort, das im Namen so beginnt („Echter Salbei“ für „sal“), kommt vor denselben Buchstaben mitten in einem Wort.
- Dasselbe gilt in „Pflanze hinzufügen“ und in der Menü-Suche.
- Eine giftige Art, die besser zum Getippten passt, bleibt vor jeder essbaren.

**Geprüft:** Jede Suche findet dasselbe wie vorher, nur anders geordnet. Unter den ersten drei steht die gemeinte Art bei 418 statt 392 von 457 Eingaben (115 Alltagswörter) und bei 723 statt 637
von 994 (die Arten der App, die in der Schweiz am häufigsten gemeldet werden). Über 9'590 Eingaben überholt keine essbare Art eine giftige. `scan_check` SU18 ist neu, SU8 und SU16 kennen die neue
Ordnung, """ + GP + """ Gegenproben rot.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon.
"""); print('ok status')
