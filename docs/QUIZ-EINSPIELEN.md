# Quiz-Rangliste reparieren: Anleitung zum Einspielen

> **ERLEDIGT: am 23.12.2026 live eingespielt, mit Fernandos Ja.** Beide Dateien ohne Fehler, in der
> Reihenfolge unten. Kontrollabfrage nachher: `falsch_gewertet` überall 0, `server_sagt_richtig` = `soll` =
> `rangliste` = 30 · 25 · 9 · 0 · 0 · 1. Für das Jahr Pro zählen 28 · 21 · 6. Die 16 Funktionen stimmen Rumpf
> für Rumpf (md5) mit den Dateien überein. Probe als angemeldete Person, zurückgerollt: die Antwort auf die
> heutige Frage zählt (Rangliste +1), eine andere Frage wird abgelehnt (`quiz_nicht_heute`), direktes
> Schreiben in die Rangliste ebenso. **Nichts mehr zu tun;** der Rest ist die Anleitung von damals.

**Für Fernando · vor dem 31.12.2026, 23:00 UTC (1. Januar, 00:00 Uhr Schweizer Zeit) · rund 5 Minuten**

Um diese Zeit vergibt die Datenbank von selbst je ein Jahr Pro an die drei Besten im Quiz. Heute rechnet
sie dabei falsch. Gemessen am 22.12.2026, nur lesend:

| Person | Antworten | richtig laut Vergabe heute | wirklich richtig |
|---|---|---|---|
| A | 61 | 1 | 28 |
| B | 44 | **0** | 21 |
| C | 16 | 1 | 6 |

**Ohne Reparatur bekommen nur A und C das Jahr Pro. B geht mit 21 richtigen Antworten leer aus.**

## Schritt für Schritt

1. Supabase öffnen → **SQL Editor** → **New query**.
2. Die **Kontrollabfrage** unten einfügen, **Run**, Ergebnis stehen lassen (Bildschirmfoto genügt).
3. Neue Abfrage: den ganzen Inhalt von `supabase/migrations/20260907_quiz_antwort_formate.sql` einfügen, **Run**.
4. Neue Abfrage: den ganzen Inhalt von `supabase/migrations/20261110_sicherheit_quiz_punkte.sql` einfügen, **Run**.
5. Die Kontrollabfrage noch einmal, **Run**, und vergleichen.

Die Reihenfolge 3 → 4 einhalten. Beide Dateien dürfen mehrmals laufen. Kommt bei 3 oder 4 eine rote
Meldung: nichts weiter tun, die Meldung kopieren und an die nächste Sitzung geben. Bis dahin ist nichts
kaputt, was es nicht schon war.

## Kontrollabfrage (vorher und nachher dieselbe, ändert nichts)

```sql
with a as (
  select qa.user_id, qa.is_correct,
         case when qa.selected_option is null or qa.selected_option < 0 then null
              when jsonb_typeof(q.options) = 'array' then (q.options -> qa.selected_option ->> 'is_correct') = 'true'
              else qa.selected_option = (q.options ->> 'correct')::int end as stimmt
    from quiz_answers qa join daily_quizzes q on q.id = qa.quiz_id)
select row_number() over (order by count(*) filter (where stimmt) desc, count(*) desc) as person,
       count(*)                                                  as antworten,
       count(*) filter (where is_correct)                        as server_sagt_richtig,
       count(*) filter (where coalesce(stimmt, is_correct))      as soll,
       max(l.total_correct)                                      as rangliste,
       count(*) filter (where stimmt is distinct from is_correct and stimmt is not null) as falsch_gewertet,
       to_regprocedure('public.fn_quiz_frage_lesbar(jsonb)') is not null as datei_1_da,
       to_regclass('public.punkte_tageszuwachs') is not null             as datei_2_da
  from a left join quiz_leaderboard l using (user_id)
 group by a.user_id order by 1;
```

| | vorher (22.12.2026) | nachher |
|---|---|---|
| `falsch_gewertet` | 27 · 19 · 3 · 0 · 0 · 0 | überall **0** |
| `server_sagt_richtig` | 3 · 6 · 6 · … | gleich `soll`: **30 · 25 · 9** · … |
| `rangliste` | 4 · 6 · 6 · … | gleich `soll` |
| `datei_1_da`, `datei_2_da` | false | **true** |

Wer seither gespielt hat, hat ein paar mehr; entscheidend sind die Nullen und dass `soll` und
`rangliste` übereinstimmen. `soll` liegt etwas über „wirklich richtig" oben: 25 Antworten tragen
nicht, welche Option gewählt wurde (Altbestand, abgelaufene Zeit). Sie behalten ihr altes Urteil in der Rangliste, zählen aber nicht für das Jahr Pro.

## Was danach gilt

- Jede Antwort wird richtig gewertet; die Rangliste zieht sofort nach.
- Eine Frage, die der Server nicht werten kann (unbekanntes Format, keine oder zwei richtige Antworten),
  wird beim Einfügen abgelehnt. Alle 238 heutigen Fragen erfüllen die Regel.
- Es zählen nur Antworten auf die Frage des Tages, die App kann sich keine Punkte mehr selbst gutschreiben:
  höchstens 1'000 XP je Tag, Erfolge höchstens +50 je Art und Tag.

## Für die nächste KI: was am 22.12.2026 gegengelesen wurde

- Zwölf Funktionen, die die zwei Dateien ersetzen oder sperren, sind live Rumpf für Rumpf (md5) gleich dem
  Stand vom 10.11.2026, gegen den `rls_check` 20 prüft. Policies, Trigger und Cron ebenso; keine neue Funktion daneben.
- 35 Fragen kamen seit dem 07.09. dazu, alle im Format `{answers, correct}`, alle lesbar.
- `GREATEST(…)` in `fn_quiz_leaderboard_upsert` und `fn_quiz_answers_sync_leaderboard`: Datei 2 kappt den
  Bestand einmal und nimmt dem Client die Schreibrechte. Danach kommt jeder Wert aus der Zählung des Servers,
  ein zu hoher kann nicht mehr entstehen. Heute ist auch keiner zu hoch (4 · 6 · 6 gegen 30 · 25 · 9). Ausnahme: jemand löscht
  Antworten von Hand; dann muss die Zeile in `quiz_leaderboard` mit.
- Das Einspielen selbst: siehe oben, 23.12.2026.
