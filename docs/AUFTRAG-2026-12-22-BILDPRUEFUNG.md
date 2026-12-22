# Auftrag vom 22.12.2026: Bildprüfung mit Fernando, zehn Punkte

Auftraggeber ist Fernando (Chat vom 22.12.2026, 15 Bildschirmfotos der App v33.117 auf Android).
Sein Satz dazu: „Gebe es Code weiter. Der soll alles fixen." Gesammelt und gemessen hat eine
Chat-Sitzung, die selbst nichts an der App geändert hat.

„Gemessen" heisst: am Code auf `main` `5c79efd` oder nur lesend an der Live-Datenbank geprüft.
„Vom Bild" heisst: auf dem Foto zu sehen, die Ursache ist noch zu suchen.
Zeilennummern gelten für `5c79efd`; gesucht wird am Text, nicht an der Nummer.

## Spielregeln für die Umsetzung

- Es gelten `CLAUDE.md`, `docs/memory/` und `docs/WARTESCHLANGE.md` (Branch `claude/quirky-ritchie-7fkc3f`).
  Mehrere Sitzungen arbeiten parallel: erst `node scripts/austausch.mjs holen`, dann `nehme`/`lage`.
- Je Scheibe ein Branch und ein PR. Kein Push auf `main`, kein eigener Merge.
- Keine Migration auf der Produktivdatenbank. SQL liegt als Datei im Repo, Fernando spielt ein.
- Eine Scheibe ist fertig, wenn ein Prüfstand-Fall den Fehler vorher rot und nachher grün zeigt und
  helle wie dunkle Ansicht bei 360 und 412 px Breite angesehen wurden.
- Der Offline-Banner ist **nicht** Teil des Auftrags (Fernando: „ist nicht das Problem").

## Reihenfolge

| Scheibe | Inhalt | Warum hier |
|---|---|---|
| A | Quiz-Rangliste (1a) | Frist 31.12.2026, 23:00 UTC |
| B | Falsche Gartenratschläge (3) und Aufgaben am falschen Ort (2) | die App rät Falsches |
| C | Layout „Mehr" und Seitenköpfe (4), Zahlen (5) | sichtbar auf vielen Seiten |
| D | Lina übernimmt den Pflanzendoktor (7) | |
| E | Quiz: Fragen und Bilder (1b) | |
| F | Rezepte und Heilmittel: Bilder, Bewertungen (6) | |
| G | Kalender (8) | zuerst Entwurf zeigen |
| H | Community (9) | zuerst Entwurf zeigen |
| I | Gartenwissen (10) | in Teilen, je Fach |

## 1a · Die Quiz-Rangliste bleibt stehen

**Gemessen, Ursache bekannt.** `fn_quiz_answers_verify` liest live nur
`options -> <index> ->> 'is_correct'`. Dieses Format haben 5 von 238 Fragen. Die anderen 233 sind
`{answers, correct}` bzw. `{choices, correct}`: dort gilt jede Antwort als falsch.

Nachgerechnet über alle prüfbaren Antworten:

| Person | Antworten | Server sagt richtig | wirklich richtig |
|---|---|---|---|
| A | 61 | 3 | 28 |
| B | 44 | 6 | 21 |
| C | 16 | 6 | 6 |

(Antworten ohne gespeicherten Index sind nicht prüfbar: 3, 13 und 5.)

Die Reparatur liegt seit September im Repo und ist **nicht angewandt**:
`supabase/migrations/20260907_quiz_antwort_formate.sql`, danach
`supabase/migrations/20261110_sicherheit_quiz_punkte.sql` (FUER-FERNANDO §7 und §30, Schritt 8).
`fn_grant_quiz_top3_pro` rechnet mit derselben falschen Regel und vergibt am 31.12. um 23:00 UTC
drei Jahresabos.

Zu tun:

1. Beide Dateien gegen den heutigen Live-Stand gegenlesen (Funktionen, Policies, neue Fragen seit
   September) und Fernando eine Einspiel-Anleitung mit Vorher-/Nachher-Abfrage geben.
2. Damit es nicht wiederkommt: eine Frage in einem Format, das der Server nicht lesen kann, wird beim
   Einfügen abgelehnt (CHECK oder Trigger mit `fn_quiz_option_correct`).
3. In der App: zeigt der Server ein anderes Urteil, steht nicht mehr „Richtig! +149 Punkte" über
   „wertet als falsch" (`_dqServerUrteil`). Ein Urteil, eine Anzeige. Die Erklärung steht nur einmal da.
4. Nach dem Senden lädt die Rangliste neu. `GREATEST(...)` in den Ranglisten-Funktionen prüfen: damit
   kann ein zu hoher alter Wert nie sinken.
5. Quoten vereinheitlichen: „Mehr" zeigt 17/23, die Rangliste 6 von 44 für dieselbe Person.

## 1b · Kreativere Fragen mit Bildern

Gemessen: 238 aktive Fragen, keine mit Bild. Gewünscht: abwechslungsreichere Fragen und selbst
erstellte Bilder.

- Fragetypen: Bild erkennen, Ausschnitt (Blatt, Blüte, Rinde), Verwechslungspaar, Reihenfolge,
  Was stimmt hier nicht, Schätzfrage, Jahreszeit, Schweizer Brauch.
- Bilder als eigene Illustrationen (SVG/WebP im Repo, einheitlicher Stil, Alt-Text ohne Lösung).
- Eine Illustration ist kein Bestimmungsbeleg. Bei Giftpflanzen und Pilzen entscheidet nie eine
  gezeichnete Abbildung über „essbar".
- Jede Frage mit Quelle, genau einer richtigen Antwort und plausiblen falschen.

## 2 · Aufgaben am falschen Ort, Seite „Meine Pflanzen" schöner

**Vom Bild:** der Reiter „Wohnung" (5 Pflanzen) ist gewählt, darunter stehen 65 Aufgaben, zuerst
Tomaten, Gurken und Schwarzwurzel aus dem Garten.

- „Wohnung" zeigt nur Aufgaben der Wohnungspflanzen, „Garten" nur die des Gartens. Zähler, „Alle
  erledigt" und Badge gelten für den gewählten Reiter. Mit „Alle erledigt" darf nie etwas Unsichtbares
  abgehakt werden.
- Verwandte Brett-Idee: `2026-12-08-edb5` (Notizzettel im Reiter Wohnung). #383 („Pflanzenprofil und
  Heute") arbeitet an derselben Stelle: zuerst dort nachsehen.
- Aussehen: Fernando nennt es unprofessionell und wüst. Weniger rote Rahmen, gleiche Aufgaben bündeln
  („8 Pflanzen düngen"), klare Rangfolge, ruhige Flächen.

## 3 · Ratschläge, die nicht stimmen

1. **Düngen im Winter (vom Bild).** Tomaten, Gurken und Schwarzwurzel „seit 3 Tagen fällig" am
   22. Dezember, bei gemeldetem Frost. Aufgaben brauchen eine Saison: Winterpause fürs Düngen im
   Freien, einjährige Kulturen enden nach Ernte oder Frost. Gewächshaus und Wohnung getrennt
   betrachten. Eine pausierte Aufgabe zählt nirgends als überfällig und sagt den Grund.
2. **Falsche Region (vom Bild und am Code).** Der Saisonkalender zeigt eine Region im Wallis, obwohl der
   Garten in einem anderen Kanton liegt. Er liest `gs_region`, eine einmal gespeicherte Handwahl.
   Vorschlag: die Region folgt dem Garten (Kanton und Höhe). Passt eine Handwahl nicht dazu, fragt
   die App nach.
3. **Mond (gemessen).** `getMoonPhase` nennt den ganzen Abschnitt nach dem ersten Viertel bis Vollmond
   „Zunehm. Halbmond", auch bei 96 % Beleuchtung. „Blatttag" leitet die App aus der Phase ab statt aus
   dem Tierkreis bzw. Sternbild; am 22.12.2026 passt es zu keinem der beiden Systeme. Es gibt
   mindestens zwei Phasentabellen (`getMoonPhase` und die Liste mit „zunehmend voll"). Eine Rechnung
   für alle. Siehe Brett `2026-12-22-aa722c92`.
4. **Lauch (vom Bild).** „Letzte Ernte, bald vorbei" im Dezember: Winterlauch steht bis ins Frühjahr.
   Ein Zeitraum, der über den Jahreswechsel läuft, endet nicht im Dezember.
5. Damit so etwas nicht wiederkommt: ein Prüfstand „Plausibel übers Jahr", der den 15. jedes Monats
   durchspielt und Widersprüche meldet (Düngen bei Frost, Ernte ohne Saison, zwei Mondphasen).

## 4 · Layout

- **„Mehr" ist zerschossen (am Code).** In `#screen-more` öffnet
  `<div style="padding:16px 16px 0;display:flex;…space-between;">` mit der Überschrift „Mehr" und
  schliesst erst rund 9'800 Zeichen später, vor „Feedback". Statistik, Artendatenbank, XP und Tracker liegen dadurch als Spalten
  in dieser Flex-Zeile. Darüber steckt „Scan-History" im grünen Kopf. Die zweite Überschrift „Mehr" ist
  doppelt.
- **Leerraum unter „Support & Hilfe"** auf derselben Seite: Inhalt fehlt oder ist verschoben.
- **Seitenköpfe:** auf Community, Heilmittel, Rezepte und Saisonkalender steht der Untertitel als eigene
  Spalte neben dem Titel; im Saisonkalender bricht er nach jedem Wort um und die Monate sind
  abgeschnitten. Titel und Untertitel gehören in einen gemeinsamen Block. Ein Kopf-Baustein für
  alle Seiten.
- Kategorie-Leisten enden hart am Rand: Verlauf oder Teilkarte zeigen, dass man wischen kann.
- Prüfstand: kein Element breiter als das Fenster, auf jedem `.screen`.

## 5 · Zahlen, die sich widersprechen

| Wo | Zeigt | Dazu im Widerspruch |
|---|---|---|
| „Mein Garten in Zahlen" | 5 Pflanzen | „Meine Pflanzen" 28 (Wohnung 5, Garten 23) |
| Badge „Pflanzen" in der Leiste | 1 | 37 heute fällig, 65 Aufgaben |
| Glocke | 69 | erklären oder zusammenfassen |
| „Mehr" › Favoriten | 0 | Rezepte 1, Heilmittel 1 |

Für die Pflanzenzahl gibt es `gsPflanzenZahl()`. Wo zwei Zahlen Verschiedenes meinen, sagt das Wort
daneben, was gezählt wird.

Kleineres aus denselben Bildern: „Gemuese" und „zaehlt" (Umlaute), Zwiebel-Symbol beim Lauch, zwei
Suchfelder auf „Gartenwissen", ein archiviertes Inserat in der Marktplatz-Liste samt Zähler, Testeinträge
in Marktplatz und Community (löschen nur mit Fernandos Ja).

## 6 · Rezepte und Heilmittel: Bilder und Bewertungen

Gemessen: 232 Rezepte und 203 Heilmittel in der Datenbank, keines mit Bild. Die App zeigt 642 und 280
(mit den fest eingebauten). Eine Tabelle für Bewertungen gibt es nicht.

- Ein Bild je Eintrag statt eines grossen Emojis. Eigene Illustrationen sind ohne Kosten möglich.
  Fotoähnliche Bilder brauchen einen Bilddienst: Anbieter, Kosten und Lizenz zuerst Fernando vorlegen.
  Zuerst zehn Muster zeigen, dann alle.
- Bilder komprimiert, erst beim Scrollen geladen, nicht im Shell-Cache.
- Sterne 1–5 und kurzer Kommentar, eine Bewertung je Person und Eintrag, änderbar und löschbar, Melden
  möglich, RLS von Anfang an. Bei null Bewertungen steht „Noch keine Bewertung", nie ein erfundener Wert.
- Heilmittel: bewertet werden Geschmack und Zubereitung, nicht die Heilwirkung. Warnungen und
  Gegenanzeigen stehen immer über den Bewertungen.

## 7 · Lina übernimmt den Pflanzendoktor

- Ein Einstieg: „Pflanzendoktor" öffnet Lina mit Foto. Das eigene Fenster und die Diagnose als zweiter Weg
  entfallen; die Prüfungen dahinter (Tor, Kontingent, Fachkontext) bleiben erhalten.
- Lina weiss, um welche Pflanze es geht (gescannt oder ausgewählt), und nennt Diagnose, Sicherheit in
  Worten, Alternativen und nächsten Schritt.
- Danach kann sie einen Eintrag ins Tagebuch **dieser** Pflanze machen: Diagnose, Foto, Massnahme,
  Kontrolltermin. Vorschau und Bestätigung wie bei ihren anderen Aktionen, über die vorhandenen
  Schreibwege (`gsAddDiaryEntry`), kein zweiter Schreiber.
- Keine Pflanze zugeordnet: Lina fragt, statt zu raten. Die Giftlinie bleibt unangetastet.

## 8 · Kalender

Fernando: „Sei kreativ und nutze volles Potenzial aus." Grundlage sind `docs/KALENDER-V1.md`,
`docs/KALENDER-V2.md` und die eine Rechnung `gsKalenderEreignisse`. Zuerst zwei bis drei Entwürfe als
Bild zeigen. Ideen zur Auswahl:

- „Heute"-Ansicht mit höchstens drei wichtigen Dingen, der Rest gebündelt.
- Wochenansicht als Vorgabe, Monat als Übersicht mit Belegung statt Punkten und Zahlen.
- Wetter und Frost direkt am Tag; bei Regen verschiebt sich das Giessen sichtbar.
- Jahresband je Pflanze: säen, pflanzen, pflegen, ernten.
- Ziehen zum Verschieben, Bündel mit einem Tipp erledigen, Rückblick mit Fotos vom Vorjahr.

## 9 · Community

Fernando: „1000 Mal besser und fehlerlos, komplett durchdacht." Vom Bild: Beiträge namens „Test!",
„Verifiziert" an einem anonymen Testbeitrag, „199 d" statt eines Datums, ein Pokal ohne Erklärung,
Sprach-Meldung über dem Banner. Zuerst ein Entwurf mit den Abläufen Fragen, Zeigen, Antworten, Folgen,
Melden; dann bauen. Dazu gehören: klar getrennte Rollen, was „Verifiziert" bedeutet, gelöste Fragen,
leere Zustände, Blockieren und Melden, Barrierefreiheit.

## 10 · Gartenwissen als Nachschlagewerk

Fernando: „Quasi eine Wikipedia, alle Fächer vollständig." Gemessen in der Wissenssuche: 2838 Arten,
232 Rezepte, 224 Brauchtum, 207 Gartentechniken, 198 Heilmittel; dazu acht Kapitel in der App.

- Zuerst ein Inhaltsverzeichnis: welche Fächer, welche Artikel fehlen. „Vollständig" heisst dann: jeder
  Punkt dieses Verzeichnisses ist da.
- Artikelform: Kurzfassung, Inhalt, Schweizer Bezug, Querverweise, Quellen, Stand.
- Eigene Texte mit Quellen, keine Kopien. Was eine KI entworfen hat, bleibt als ungeprüft
  gekennzeichnet, bis ein Mensch es freigibt.
- Je Fach ein PR. Eine Suche statt zwei. Artikel werden bei Bedarf geladen, nicht in `index.html`.

## Was nur Fernando entscheiden kann

1. Die zwei Quiz-Migrationen einspielen (vor dem 31.12.2026, 23:00 UTC).
2. Bilddienst mit Kosten oder eigene Illustrationen (6).
3. Entwürfe für Kalender und Community freigeben (8, 9).
4. Testbeiträge und Testinserate löschen (5, 9).
