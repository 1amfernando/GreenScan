# texte_su.py <worktree> <rueckbauten> — Dokumente zu Suche 13 (Alltagswörter, Mehrzahl, Schweizer Wörter), v33.NEUS
import io, sys
W=sys.argv[1].rstrip('/')+'/'; GP=sys.argv[2]
def ers(pfad, paare):
    t=io.open(W+pfad,encoding='utf-8').read()
    for a,b in paare:
        assert t.count(a)==1,(pfad,t.count(a),a[:90]); t=t.replace(a,b.replace('⟨GP⟩',GP))
    io.open(W+pfad,'w',encoding='utf-8').write(t); print('ok',pfad)
def nach_zeile(pfad, anfang, neu):
    t=io.open(W+pfad,encoding='utf-8').read(); z=[i for i,l in enumerate(t.split('\n')) if l.startswith(anfang)]; assert len(z)==1,(pfad,len(z),anfang)
    l=t.split('\n'); l.insert(z[0]+1,neu.replace('⟨GP⟩',GP)); io.open(W+pfad,'w',encoding='utf-8').write('\n'.join(l)); print('ok',pfad)

ers('docs/memory/05-fallen.md',[
("""  Gemessen als Tipp-Simulation ueber alle 4'307 Mehrwort-Eingaben der Liste:
  kein Eintrag verliert sich selbst (CLAUDE.md, Kasten Suche 11/12).
""","""  Gemessen als Tipp-Simulation ueber alle 4'307 Mehrwort-Eingaben der Liste:
  kein Eintrag verliert sich selbst (CLAUDE.md, Kasten Suche 11/12).
- **v33.NEUS · Suche 13** „Rosen" zeigte zuerst den Rosenkohl, „Eiche" das
  Eichenmoos, und 60 von 111 Schweizer Woertern fanden nichts — die Rangfolge
  kannte nur „faengt so an". Regel: ein Wort, das GANZ im Namen steht, kommt vor
  der Zusammensetzung (`_gsSucheWortklasse`). Was geraten ist (Klang, „-li",
  blosser Anfang), steht hinter dem Getippten, sagt nie „gesucht als", und dort
  steht die giftige Art vor der essbaren. Gemessen mit Woertern, die jemand
  anderes aufgeschrieben hat, und mit allen Giftnamen (`scan_check` SU14–SU17).
""")])

nach_zeile('docs/memory/03-daten-eigner.md','| Ist eine Art giftig / essbar? |',
"| Was meint ein Schweizer Wort in der Suche? (seit v33.NEUS) | `GS_SUCHE_SCHWEIZ` (Zucchetti → Zucchini; Schluessel gefaltet, in der Einzahl) | `_gsSucheLesarten(q)` in `_gsSucheRang`; die Statuszeile sagt „gesucht als …\" | `GS_SYNONYMS` dafuer nehmen — die Tafel liest auch der Abgleich eines Scans, und dort zaehlt das Binomen |")

ers('docs/memory/04-pruefstaende.md',[
("| `scan_check` | glaubt der Scanner der KI aufs Wort? (seit v31.99);",
 "| `scan_check` | glaubt der Scanner der KI aufs Wort? (seit v31.99); seit v33.NEUS SU14–SU17: die Suche mit fremden Wortlisten (Alltag, Mehrzahl, Schweizer Woerter), Buchstabe fuer Buchstabe getippt und an den Giftnamen: nie eine essbare Art davor;")])

P='docs/CLAUDE-TAGEBUCH.md'
nach_zeile(P,'| Arten in einem FREITEXT (Lina, Chat) |',
"| Ein Schweizer Wort in der Suche (seit v33.NEUS) | `GS_SUCHE_SCHWEIZ` (Schlüssel in `_gsSearchNorm`-Form, Einzahl → Wort oder Wörter der Artenliste); gelesen von `_gsSucheLesarten` in `_gsSucheRang`, gezeigt als „gesucht als „…““ (`window._gsSucheAls`), nur bei einem ganz getippten Wort | `GS_SYNONYMS` dafür nehmen: Die liest auch `gsMatchScanToDb`, und beim Scan zählt der lateinische Name; ein Wort eintragen, das je nach Kanton eine giftige und eine essbare Art meint, ohne BEIDE zu nennen („Geissblüemli“) |")
ers(P,[
("""> (1'585) hat weniger Treffer als vorher. **Wer eine Such-Regel ändert, misst""" if False else """> Name (1'585) hat weniger Treffer als vorher. **Wer eine Such-Regel ändert, misst
> sie so: die Artenliste selbst ist das Orakel**, „nur der alte Stand findet ihn"
> muss leer sein, und ein ganz getippter Name verliert nichts.
""","""> Name (1'585) hat weniger Treffer als vorher. **Wer eine Such-Regel ändert, misst
> sie so: die Artenliste selbst ist das Orakel**, „nur der alte Stand findet ihn"
> muss leer sein, und ein ganz getippter Name verliert nichts.
>
> **Und die Artenliste ist nur die halbe Wahrheit — die andere Hälfte sind Wörter, die jemand anderes aufschreibt** (v33.NEUS, Suche 13).
> Gemessen mit fremden Listen stand „Rosen“ beim Rosenkohl, „Bohnen“ beim Bohnenkraut, „Eiche“ beim Eichenmoos: 37 von 60 Wörtern in der
> Mehrzahl zuoberst, und 60 von 111 Schweizer Wörtern fanden nichts. Die Tipp-Simulation hatte das nie gesehen, denn sie tippt die Namen
> der Liste. Jetzt 56 von 60 und 101 von 111. Vier Lehren aus dem Bau:
> 1. **Ein Grundwort lässt sich nicht aus dem Wortende rechnen.** Die erste Fassung hielt jedes Ende für eines: „Horn“ zeigte den Rotahorn, „Kopf“ den
>    Mönchskopf, „Arn“ den Baumfarn. Eine Liste von vierzehn Wörtern (`GS_SUCHE_GRUNDWORT`) leistet dasselbe ohne den Schaden.
> 2. **Was geraten ist, steht hinter dem, was getippt wurde — und dort steht die giftige Art zuerst.** „Pfefferli“, auf dem Weg zum Pfefferling, führte
>    zum Pfeffer („-li“ abgeschnitten), „Schwefelchopf“ zum essbaren Rauchblättrigen Schwefelkopf statt zum giftigen.
> 3. **„Gesucht als …“ ist eine Aussage über die Person.** Es steht nur bei einem ganz getippten Wort der Tafel; der Anfang „Weis“ sagte sonst
>    „gesucht als „Weisskohl““.
> 4. **Ein neuer Weg schaltet keinen alten ab.** Wer den Klang fand, bekam keine Vertipper mehr: weniger Treffer als vorher.
>
> (`scan_check` SU8, SU14–SU17, ⟨GP⟩ Gegenproben; beim Tippen steht der eigene Eintrag bei 67,8 statt 67,9 % der Schritte unter den ersten acht.)
""")])

ers('docs/HAUPTFUNKTIONEN.md',[
("""(`_gsEigeneArtWarnt`). „giftig“ ohne Stufe steht oben im Detail („Giftig (Stufe unbekannt)“). „KI-Antwort“ liegt beim Sammler.
    7 Gegenproben, jede einzeln rot.
""","""(`_gsEigeneArtWarnt`). „giftig“ ohne Stufe steht oben im Detail („Giftig (Stufe unbekannt)“). „KI-Antwort“ liegt beim Sammler.
    7 Gegenproben, jede einzeln rot.
16. ✅ v33.NEUS (`scan_check` SU8, SU14–SU17) — **Alltagswörter führten zur falschen Art, Schweizer Wörter zu nichts.** Gemessen mit fremden
    Wortlisten: „Rosen“ zeigte zuerst den Rosenkohl, „Bohnen“ das Bohnenkraut, „Eiche“ das Eichenmoos (Mehrzahl 37 von 60 zuoberst, Einzahl 71 von
    80), und von 111 Schweizer Wörtern fanden 60 nichts („Zucchetti“, „Kabis“, „Baumnuss“, „Chriesi“). Jetzt zählt ein Wort, das ganz im Namen steht,
    mehr als eine Zusammensetzung (`_gsSucheWortklasse`), die Mehrzahl findet ihre Einzahl, `GS_SUCHE_SCHWEIZ` kennt 87 Schweizer Wörter, und Mundart
    findet über den Klang (`_gsSucheKlang`): 56 von 60, 77 von 80, 101 von 111. Die Statuszeile sagt „gesucht als „Weisskohl““. Vor einer giftigen Art
    steht nie neu eine essbare (2'927 Eingaben: ganz, Mehrzahl, Mundart). ⟨GP⟩ Gegenproben, jede einzeln rot.
    Offen: Namen auf Französisch, Italienisch, Englisch und Spanisch (13b).
""")])

io.open(W+'docs/status/2026-12-24-suche-alltag.md','w',encoding='utf-8').write("""### 2026-12-24 - v33.NEUS: Die Suche versteht Alltagswörter und Schweizer Namen

**Anlass:** Gemessen mit Wortlisten, die jemand anderes geschrieben hat: „Rosen“ zeigte zuerst den Rosenkohl, „Bohnen“ das Bohnenkraut, „Eiche“ das Eichenmoos. Von 111
Schweizer Wörtern fanden 60 gar nichts, darunter „Zucchetti“, „Kabis“, „Baumnuss“ und „Chriesi“.

**Geändert:**
- Steht ein Wort ganz im Namen, kommt die Art vor denen, die nur so anfangen. Die Mehrzahl findet ihre Einzahl.
- Schweizer Wörter führen zur Art (`GS_SUCHE_SCHWEIZ`), und über der Liste steht „gesucht als „Weisskohl““. Meint ein Wort je nach Kanton zwei Pflanzen, stehen beide da.
- Mundart findet über den Klang: „Sunneblueme“, „Chrützchrut“, „Fingerhuet“. Das zählt als ähnlicher Name, und eine giftige Art steht dabei vor der essbaren.
- Der Abgleich eines Scans liest nichts davon. Dort zählt der lateinische Name.

**Geprüft:** Zuoberst steht die gemeinte Art jetzt bei 56 statt 37 von 60 Wörtern in der Mehrzahl, bei 77 statt 71 von 80 in der Einzahl und bei 101 statt 34 von 111 Schweizer
Wörtern. Beim Tippen von 10'842 Wortanfängen verliert keine Suche einen Treffer. Bei 2'927 Eingaben zu giftigen Arten (ganz, Mehrzahl, Mundart) steht nirgends neu eine
essbare davor. `scan_check` SU8 und SU14 bis SU17, """+GP+""" Gegenproben rot.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon; Mundart ausserhalb der gemessenen Wörter; Namen in anderen Sprachen (nächste Scheibe).
""")
print('ok status')
