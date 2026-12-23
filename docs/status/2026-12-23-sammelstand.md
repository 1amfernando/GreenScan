### 2026-12-23 v33.133 — Sammelstand: alles Fertige aus sieben PRs auf einem Stand

Auftrag Fernando, 22.12.2026: alle Sitzungen schliessen ihre offenen Aufträge ab, das Fertige wird gesammelt, geprüft und
freigegeben. Basis: main `daf21a8` (v33.129, mit #424). Die Nummer v33.133 lässt v33.130–v33.132 den Sitzungen, denen sie versprochen sind.

| PR | Kopf | Inhalt | Eigene Notiz steht unter |
|---|---|---|---|
| #405 | `b565e7b` | „Mehr“ und Seitenköpfe | PR-Text |
| #404 | `af7f751` | Aufgaben mit Saison, eine Mondrechnung, Region | PR-Text |
| #398 | `b5f700a` | Abgleich Scheibe 5b | STATUS §0 (ki5b) |
| #383 · #380 · #376 | `b73b00c` (Kette) | „Heute“, Pflanzenprofil · Scanner · Pflanzen-Stimme | STATUS §0: „Heute“, „Pflanzenprofil A“, „Scanner“ · Pflanzen-Stimme: `docs/status/2026-12-23-ly.md` |
| #410 | `86d95ec` | Arten als 3D-Modell, 554 unbestätigte Namen | STATUS §0: v33.123 (vorläufig) |

Die vorläufigen Nummern dieser Einträge gehören auf main anderen Scheiben; ausgeliefert wird das alles als v33.133.

**Vier Fehler gefunden und behoben; die ersten drei hatte kein Branch allein:**
- `history.replaceState({}, …)` löschte 800 ms nach dem Start die Tiefe des Verlaufs-Eintrags (#420 zählt sie, #383 startet über
  „/#heute“): der nächste Zurück-Druck verliess die App. Zehn Stellen nehmen jetzt `history.state` (`wiring_check` L13).
- Das Pflanzenprofil (#383) rief `_gsTaskDays(t)` ohne Pflanze und Schlüssel und kannte die Winterpause aus #404 nicht
  (`kalender_check`, neuer Fall).
- Eine Kamera-Prüfung aus #420 schrieb `stream` am einzigen Übernehmer aus #380 vorbei. Sie ist weg, das Verlassen deckt `_gsKamGen`.
- „Notruf 144“ war auf 320 px nur 16 px hoch (Rot in der CI von #420): beide Notruf-Links haben jetzt Rand zum Tippen.

**Aus der Prüfung (Gift, Daten, Sicherheit), behoben:** die 3D-Karten zeigten an giftigen Arten fünf Sätze wie „in normalen Mengen
unbedenklich“, und eine eigene, ungeprüfte Art zeigte weder ihre Warnung noch, dass sie ungeprüft ist (`modell3d_check` M4, M11).
**Aus der Prüfung (Nahtstellen), behoben:** ein offenes „Mehr“-Menü oder der Aufgaben-Zettel blockierte „Heute“ aus einem Push (#383 × #420),
und unter der 3D-Ansicht, der Pflanzen-Stimme oder der Teilen-Vorschau ging „Heute“ unsichtbar auf (`wiring_check` L7). „Zurück“ liess
die Kamera des Garten-Scanners laufen; `closeModal` hält sie jetzt an (am Code, ohne eigenen Fall).

**Nicht dabei:** #402 (erst nach dem Einspielen der Quiz-Migration #411), #406 (Planer-Sitzung arbeitet noch), #401 (Inhalt steht auf main).

**Offen:** brett:2026-12-23-d051ed6f (drei Nebenhinweise der Artenliste), brett:2026-12-23-f2011f1b (Aufgaben-Push ohne Winterpause) — die offenen Punkte der Teile stehen in ihren Einträgen und auf dem Brett.
**Nicht geprüft:** ein echtes Telefon (Kamera, Zurück-Taste, WebGL), ein echter Server, die Baupläne der 3D-Modelle durch eine Fachperson.
