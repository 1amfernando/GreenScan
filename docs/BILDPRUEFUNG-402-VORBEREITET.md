# #402 für v33.138: was nach „push frei v33.138“ zu tun ist

Reihe: Planer (#406) → Gefahrentexte (#440) → dieser PR. Nach dem Einziehen prüfen: die Quiz-Änderungen und `_gsTagesGefahr` aus #440 bestehen nebeneinander; eine Tagesfrage, die `_gsTagesGefahr` wegfiltert, fällt auf die eigene Frage zurück.

1. `main` in `claude/quiz-ein-urteil` einziehen. 2. Den Fristen-Text unten einsetzen. 3. Release-Eintrag und Status-Datei einsetzen (`@@DATUM@@`, `@@TAG@@`, `@@K@@` ersetzen; Kürzel aus `naechste`). 4. `node scripts/_bump.js`, STATUS §1, betroffene Prüfstände, ein Push.

## Fristen-Text (`GS_FRISTEN`, `quiz_jahrespro`)

```diff
diff --git a/index.html b/index.html
index f3879cb7..a043f379 100644
--- a/index.html
+++ b/index.html
@@ -106334,17 +106334,17 @@ var GS_FRISTEN = [
   },
   {
     // v33.59: am 31.12. um 23:00 UTC vergibt der Cron quiz-top3-yearend ein Jahr Pro an die
-    // drei Ersten der Rangliste. Bis zur Migration 20261110_sicherheit_quiz_punkte.sql zaehlt
-    // der Server dafuer jede richtige Antwort auf jede Frage — die Rangliste ist faelschbar.
+    // drei Ersten. Seit dem 23.12.2026 sind 20260907_quiz_antwort_formate.sql und
+    // 20261110_sicherheit_quiz_punkte.sql live: gezaehlt wird nur die Frage des Tages, nach ihrer Loesung.
     // Das Datum gehoert in eine Liste, die jemand liest (v33.58, ki_modelle).
     id: 'quiz_jahrespro',
     titel: 'Jahres-Pro für die Quiz-Top-3',
     art: 'datum',
     datum: '2026-12-31',
-    gemessen: '10.11.2026',
-    quelle: 'Live-Datenbank, nur lesend: Cron quiz-top3-yearend (31.12., 23:00 UTC) ruft fn_grant_quiz_top3_pro',
-    was: 'Die drei Ersten der Quiz-Rangliste bekommen ein Jahr Pro. Solange die Migration fehlt, zählt dafür jede richtige Antwort auf jede Frage — nicht nur die Frage des Tages.',
-    tun: 'Vorher die Migration 20261110_sicherheit_quiz_punkte.sql anwenden (docs/FUER-FERNANDO.md §30). Danach das Datum hier und in docs/RISIKEN.md auf das nächste Jahr ziehen.'
+    gemessen: '23.12.2026',
+    quelle: 'Live-Datenbank, nur lesend: Cron quiz-top3-yearend (31.12., 23:00 UTC) ruft fn_grant_quiz_top3_pro; Kontrollabfrage aus docs/QUIZ-EINSPIELEN.md: 0 falsch gewertet',
+    was: 'Die drei Ersten der Quiz-Rangliste bekommen am 31.12. um 23:00 UTC von selbst ein Jahr Pro. Die Quiz-Migrationen sind seit dem 23.12.2026 eingespielt: Es zählen nur richtige Antworten auf die Frage des Tages.',
+    tun: 'Kurz vor der Vergabe die Kontrollabfrage aus docs/QUIZ-EINSPIELEN.md laufen lassen: „falsch_gewertet“ muss überall 0 sein. Nach der Vergabe das Datum hier und in docs/RISIKEN.md auf das nächste Jahr ziehen.'
   },
   {
     id: 'quiz_vorrat',
```

## Release-Eintrag

```js
  {
    v: 'v33.138', date: '@@DATUM@@',
      headline: 'Tagesfrage: ein Urteil statt zwei, eine Quote überall — und die Rangliste zählt richtig',
      summary: 'Bildprüfung vom 22.12.2026, Punkt 1a. Über „Richtig! +149 Punkte“ stand bisher, der Server werte die Antwort als falsch. Die Antwort geht jetzt sofort hinaus, und das Ergebnis wartet höchstens 2,5 Sekunden auf das Urteil des Servers. Widerspricht er, steht „Nicht gezählt“ mit einem Satz da. „Mehr“ zeigt angemeldet dieselbe Quote wie die Rangliste, und die Rangliste erneuert sich nach der Antwort. Die Datenbank wertet seit dem 23.12.2026 jede Antwort nach der richtigen Lösung, auch die früheren.',
      user_summary: 'Deine richtigen Antworten zählen jetzt auch in der Rangliste, die früheren sind nachgetragen. Nach der Tagesfrage steht nur noch ein Ergebnis da.',
      user_items: [
        {emoji:'🏆', bold:'Rangliste stimmt:', text:' frühere richtige Antworten, die als falsch gezählt wurden, sind nachgetragen.'},
        {emoji:'✅', bold:'Ein Ergebnis:', text:' nach der Tagesfrage steht ein Urteil da, und die Erklärung nur noch einmal.'},
        {emoji:'📊', bold:'Eine Quote:', text:' unter „Mehr“ steht dieselbe Zahl wie in der Rangliste. Ohne Anmeldung ist es die Zahl dieses Geräts, und das steht dabei.'}
      ]
  },
```

## Status-Datei

```
### @@TAG@@ (@@K@@) - v33.138: Tagesfrage — ein Urteil, eine Quote; die Rangliste erneuert sich

**Auftrag:** Bildprüfung mit Fernando vom 22.12.2026, Scheibe A (Punkt 1a), App-Seite, PR #402. Die SQL-Seite (#411) ist seit dem 23.12.2026 live.

**Gebaut:**
- `_dqUrteil(correct, server)` ist die eine Lesart für Ergebnis, Wiederöffnen und Startkarte. Die Antwort geht sofort hinaus; die Anzeige wartet höchstens `GS_DQ_URTEIL_WARTEN_MS` (2,5 s) auf den Server. Widerspricht er, steht „Nicht gezählt“ mit einem Satz da.
- Die Erklärung steht einmal statt zweimal.
- `dqQuote()`: „Mehr“ zeigt angemeldet die Zahl der Rangliste, sonst die des Geräts mit dem Wort dazu. Abmelden räumt den Stand.
- `_gsQuizLbFuellen`: die Quiz-Rangliste erneuert sich nach dem Senden.

**Gemessen:** Kontrollabfrage aus `docs/QUIZ-EINSPIELEN.md` am 23.12.2026, 12:06 UTC, nur gelesen: falsch gewertet 27 · 19 · 3 → 0 · 0 · 0, Rangliste 4 · 6 · 6 → 30 · 25 · 9, gleich dem Soll. `quiz_check` mit Postgres grün; gegen den alten Stand vier Fälle rot.

**Gift- und Warnlinie:** nicht berührt. Giftstufe und Essbarkeit einer Frage kommen weiter aus `_gsArtAnzeige` (`dqBuildQuestion`).

**Offen:** nichts — Scheiben D bis I stehen in `docs/BILDPRUEFUNG-STAND.md` auf `claude/bildpruefung-stand`
**Nicht geprüft:** eine echte Antwort eines angemeldeten Kontos nach dem Einspielen.
```
