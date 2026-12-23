# Bildprüfung vom 22.12.2026: Stand je Scheibe

Zum Auftrag `docs/AUFTRAG-2026-12-22-BILDPRUEFUNG.md`. Wer weitermacht, beginnt hier und führt diese Datei nach.
Stand 23.12.2026: #404 und #405 sind mit dem Sammelstand v33.133 auf `main`. #411 ist gemergt, aber nicht eingespielt. Offen ist #402, ohne Bump und ohne STATUS-Eintrag.
A, B und C liessen sich probeweise ohne Konflikt zusammenführen; auf dem vereinten Stand sind statik, nutzersicht, kalender, touch, quiz und wiring grün.
Die volle Suite fährt die CI an jedem PR; beim Schreiben lief sie noch.

| Scheibe | Stand | PR | Branch |
|---|---|---|---|
| A Quiz-Rangliste (1a), App | gebaut | #402 | `claude/quiz-ein-urteil` |
| A Quiz-Rangliste (1a), SQL und Anleitung | Datei auf main, **nicht eingespielt** (gemessen 23.12.2026, 10:30 UTC), wartet auf Fernando | #411 | `claude/quiz-einspielen-sql` |
| B Falsche Ratschläge (3) | **auf main** (v33.133, #423) | #404 | `claude/aufgaben-saison-mond` |
| B Aufgaben am falschen Ort, „Meine Pflanzen“ (2) | **auf main** (v33.133), gebaut in #383 | #383 | fremd |
| C Layout und Zahlen (4, 5) | **auf main** (v33.133, #423) | #405 | `claude/mehr-layout-koepfe` |
| D Lina übernimmt den Pflanzendoktor (7) | nicht begonnen, **die nächste** | – | – |
| E Quiz: Fragen und Bilder (1b) | nicht begonnen | – | – |
| F Rezepte und Heilmittel (6) | nicht begonnen, wartet auf Entscheid 2 | – | – |
| G Kalender (8) | nicht begonnen, zuerst Entwurf als Bild | – | – |
| H Community (9) | nicht begonnen, zuerst Entwurf als Bild | – | – |
| I Gartenwissen (10) | nicht begonnen | – | – |

Reihenfolge: #411 einspielen, dann #402 mergen. Versionsnummern vergibt der Koordinator beim Einreihen.

**#402 erst mergen, wenn die Migrationen aus #411 eingespielt sind.** Ohne sie wertet der Server Antworten im Format `{answers, correct}` und `{choices, correct}` als falsch; die App zeigt dann nach jeder richtigen Antwort auf so eine Frage „Nicht gezählt“ statt „Richtig!“. Das ist wahr, aber für die Person schlechter als heute.

## Fernando

1. **Vor dem 31.12.2026, 23:00 UTC:** die Quiz-Migrationen einspielen. Anleitung mit Kontrollabfragen: `docs/QUIZ-EINSPIELEN.md` (auf main). Der Merge allein ändert die Jahreswertung nicht.
2. Bilddienst mit Kosten oder eigene Illustrationen (F).
3. Testbeiträge und Testinserate löschen: ja oder nein. Gelöscht wurde nichts.
4. Mondkalender: Der Tagestyp folgt dem Tierkreiszeichen. Kalender nach Sternbildern kommen oft auf andere Tage.

## Reste aus A bis C

- **#383 und #404 berühren dieselben Zeilen-Arten:** jede Fälligkeit braucht `_gsTaskDays(t, p, key)` mit Pflanze und Schlüssel. Wer als Zweiter einreiht, prüft das.
- Der Server kennt die Winterpause nicht (Brett-Befund auf diesem Branch): Dünge-Pushes im Winter bleiben möglich.
- Brett `2026-12-22-aa722c92`: Vorschläge 1 bis 3 stecken in #404; der Eintrag wird mit #404 geschlossen. Vorschlag 4 (Prompt in `garden-scan-analyze`) ist ein eigener Befund, und braucht eine Auslieferung.
- „Nach der Ernte ist die Aufgabe weg“ ist nicht rechenbar: nichts markiert eine Pflanzung als abgeerntet. Es gilt nur das Saisonende.
- Der Pilz-Scanner schickt weiter die gespeicherte Handwahl der Region mit.
- Die Zahl an der Glocke zählt weiter Aufgaben plus Mitteilungen.
- Zwei Suchfelder in „Gartenwissen“ gehören zu I.

## Für D schon nachgesehen

- Der Doktor ist ein eigenes Fenster (`gsOpenPlantDoctor`, Edge-Function `plant-doctor-diagnose`, Verlauf in `plant_doctor_history`, Nachfrage nach sieben Tagen); `gsDoctorToLina` führt vom Ergebnis zu Lina.
- Auf `claude/lina-fotos-011L7` liegt ein Foto-Anhang für Lina vom 24.11.2026 (v33.70, nicht gemergt). Zuerst dort lesen, nicht neu bauen.

## Beim Prüfen

`sensor_check` ist lokal in der Zeitzone Europe/Zurich an zwei Fällen rot („Wetter als Gerät“, „Lina · jede Zahl im Kontext“), auf `main` genauso. Mit `TZ=UTC` sind beide grün.
