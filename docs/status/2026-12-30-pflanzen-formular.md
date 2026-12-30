### 2026-12-30 - v33.174: Eine neue Art überschreibt keine bearbeitete Pflanze mehr, gespeichert wird sofort, und „Meine Pflanzen“ zeigt die Fotos wieder

**Auftrag:** drei Punkte aus Fernandos Handy-Bildern, von der Koordination verteilt: Quiz-Erklärung nur einmal, leerer Bildplatz unter „Meine Pflanzen“, Profilbild auch für gespeicherte Pflanzen
(A: ein Foto aus einem abgebrochenen Formular darf nicht auf die nächste, B: „Bearbeiten“ zeigt das bisherige Bild, C: Knopf „Profilbild“). Beim Messen kam ein Datenverlust zum Vorschein; die Sitzung
Hauptfunktionen hat ihn am selben Tag unabhängig gefunden (ihr Fall ist auf `main` rot und auf diesem Stand grün). Auf Entscheid der Koordination EINE Fassung, zusammen mit „Kübel“ und „Dübel“ in #489.

**Ursachen**
- **Überschriebene Pflanze:** Vier Wege öffnen das Pflanzen-Formular, aufgeräumt hat es nur `openAddPlant`. Über Scan und Artenseite stand nach „Bearbeiten“ noch die alte Pflanze darin, und Speichern schrieb
  die neue Art über sie. Jetzt räumt `_gsPflanzenFormular(p)` bei jedem Eingang auf: Pflanze, Standort, Felder, Foto. Dieselbe Funktion leert das Formular beim Abmelden.
- **Speichern wartete auf den Upload:** Was in dieser Zeit getippt, geöffnet oder abgeglichen wurde, ging verloren, und ein zweiter Tipp legte eine zweite Pflanze an. Jetzt steht der Text sofort, das Foto kommt danach
  (`_gsPflanzeFotoNachtragen`): verkleinern, in den Ausgangskorb, Platzhalter an die Pflanze, hochladen. Welche Wahl gilt, sagt `p.fotoAm`; ein älteres Foto, das später ankommt, ersetzt das neuere nicht.
  Ohne IndexedDB lädt es wie bisher gleich hoch, und ohne Empfang bleibt das Bild an der Pflanze.
- **Ein wartendes Pflanzenfoto kam live nie an** (Brett e247): Der Korb lud mit Überschreiben, und das lehnt der Speicher ohne Leseregel ab. Jetzt ohne Überschreiben und mit einem Schlüssel je Foto. Das eben
  gespeicherte Foto geht auch neben einem laufenden Durchgang hinaus, und was vor dem ersten Abgleich gewartet hat, gleich danach.
- **Kontowechsel während des Uploads:** Pflanze, gescannte Pflanze, Fundort mit Koordinaten und Garten-Tagebuch von A kamen zu B. Jeder dieser Wege merkt sich die Person und endet still; das Foto von A wartet auf A.
- **Leerer Bildplatz:** `background:var(--surface2)f0 …` ist kein gültiger CSS-Wert, also zeigte jede Pflanze MIT Foto nichts. Jetzt liegt das Foto über dem Symbol und erscheint, sobald es geladen ist.
- **Backup aus einer Datei:** Ein Platzhalter `gsphoto://<n>` gilt nur in seinem eigenen Korb; auf einem anderen Gerät zeigte er das Foto einer anderen Pflanze. Er fällt beim Einspielen weg.
- **Quiz:** Die Erklärung stand im Ergebnis und in ihrer eigenen Box, darunter ein Knopf, der nichts tat. Eine Box bleibt; „KI erklärt“ gibt es nur ohne Erklärung.

**Gemessen:** jeder Fall zuerst rot gegen `main`, dann grün; 61 Gegenproben, jeder Teil einzeln entfernt, alle rot. 36 Wege durch alle Eingänge des Formulars gegen `main` gehalten: 20 anders, alle gewollt.
Eine gegnerische Lesung des ersten Umbaus fand acht Verluste; jeder hat einen Fall. Der erste Umbau hatte das Warten bewacht und riss selbst drei davon auf; geholfen hat erst, nicht mehr zu warten.

**Benannte Grenzen:** (1) Zwei Geräte zugleich: Holt das zweite den Stand zwischen Text und Foto-Adresse UND hat selbst ungesendete Änderungen, kann das Foto aus dem Eintrag fallen. (2) Schliesst jemand die App in der
Sekunde nach „Speichern“, steht der Text, das Foto fehlt (vorher fehlte beides). (3) Läuft gerade ein anderer Upload, wenn der erste Abgleich endet, geht ein wartendes Foto erst beim nächsten Start hinaus.

**Geprüft:** auf dem Endstand (`main` v33.173 eingezogen) `save_check` 31/0, `offline_check` 51/0, `nutzersicht_check` 27/0, `quiz_check` 21/0 (die SQL-Hälfte braucht Postgres, die fährt die CI),
`sicherheit_check` 50 und 71, `scan_check` 325/0, `robust_check` 69/0, `statik_check` 10/0, `austausch_check` 59/0. Davor am Stand v33.172 ausserdem `sicherheit_check` 10, 90, 91, 92 und 98,
`sensor_check`, `planer_check`, `kalender_check`, `speicher_check`, `sync_check` und andere, alle ohne Befund. Den Rest fährt die CI.
Der erste CI-Lauf war in `contrast_check` rot, ohne Farbfehler: Der Prüfstand las je Funktion nur 40'000 Zeichen, und `_gsOfflineEngineInit` ist von 39'288 auf 40'150 gewachsen. Er hielt sie für entfernt.
Jetzt liest er 200'000 Zeichen und findet dieselben 21 Dialoge wie auf `main`. Die zwei Zeilen sind wörtlich aus #487 übernommen.

**Offen:** nichts
**Nicht geprüft:** Safari und iOS, Fotos von einem echten Telefon mit langsamem Netz, der echte Speicher von Supabase, zwei echte Geräte
