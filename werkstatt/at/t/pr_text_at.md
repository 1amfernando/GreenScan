v33.@@AT@@: Von der Karte ins Innere

Auftrag Fernando, 25.12.2026: „Die Kartei bzw. Infokarte soll auch verbessert und verschönert werden“, dazu Pflanze und Pilz von innen in 3D. Beides ist live, aber von der Karte einer Art führte kein Weg in die 3D-Ansicht. Kein Server-Teil, keine Migration, kein neuer Speicher, kein neuer Host. An den Warnungen der Karte ändert sich nichts: in `openDetail` ändert sich genau eine Zeile, die letzte des Aufbaus. Der Knopf steht unter den Tasten und unter den Gegenanzeigen einer Heilpflanze, vor „Ähnliche Arten“: Nichts, was warnt, rückt tiefer. Die Gegenanzeigen kommen vom Server nach und schieben den Knopf dann nach unten, wie bisher schon „Ähnliche Arten“.

@@COMMITS@@

## Was sich für dich ändert

- **Infokarte:** Vor „Ähnliche Arten“ steht ein Knopf mit Bild: „Ein Pilz von innen, in 3D“, „Ein Baum von innen, in 3D“ oder „Ein Blatt von innen, in 3D“.
- **Passend zur Art:** Beim Steinpilz beginnt der Pilz mit Röhren, beim Pfifferling mit Leisten. Bei der Birke steht eine Birke da, beim Löwenzahn siehst du, wie ein Blatt aus Licht und Wasser Zucker macht.
- **Zurück** führt zur selben Karte.

## Wo der Knopf steht und wo nicht

Welche Ansicht passt, sagt der Bauplan der Gattung (`_gsM3dBauplan`), nie die Kategorie der Liste. Sonst hätte ein Kaktus ein Blatt von innen bekommen, ein Trüffel einen Hut und die Asiatische Hornisse ein Blatt.

| Ansicht | Einträge | beginnt mit |
|---|---|---|
| Pilz | 449 | Lamellen, Röhren, Leisten oder Stacheln, wie bei der Gattung |
| Baum | 257 | Buche, Birke, Pappel, Apfelbaum oder Fichte: die eigene Gattung, sonst Buche bzw. Fichte |
| Blatt | 1'865 | |
| kein Knopf | 1'999 | Trüffel, Morchel, Kaktus, Gras, Farn, Moos, Flechte, Alge, Tier, unbekannte Gattung |

Alle Gattungen mit Knopf sind einzeln durchgelesen. Ausgenommen sind Arten, bei denen das Modell etwas Falsches zeigte (`GS_AK_NICHT`): Fetthenne (Spaltöffnungen nachts offen), Amarant und vier Melden (anderer Aufbau), Erbsenpflanze (Kugelblätter), Heidekraut (Nadelblätter), Wasserhahnenfuss und andere mit Blättern unter oder auf dem Wasser, die Herbsttrompete (glatte Unterseite).

**Wer nach #492 dazukommt:** Der Entwurf dort kennt mehr Gattungen, und fünf davon passen nicht zum Blattmodell (Tamariske, Salzkraut, Wasserstern, Tännel, Zwergpfeffer). AT80 fragt eine feste Liste solcher Gattungen ab und wird dann rot, bis sie in `GS_AK_NICHT` stehen.

Der Knopf nennt, was gezeigt wird: „Gezeigt wird: Buche.“ steht auch bei der Eiche, „Ein Modell, nicht diese Art.“ bei jedem Kraut, „Ein Modell zum Anschauen, nicht zum Bestimmen.“ bei jedem Pilz. Über Gift und Essbarkeit sagt er nichts, auch nicht verneint.

## „Zurück“ führt dorthin, wo man herkam

„Blatt von innen“ hat im Atelier zwei Ansichten über sich, das ganze Blatt und den Baum. Wer von der Karte des Löwenzahns kam, hatte beide nie gesehen und landete mit „Zurück“ trotzdem dort. `gsAtelierOeffnen` nimmt der Ansicht für die Dauer des Besuchs ihre übergeordnete Ansicht und gibt sie beim Schliessen zurück. So führen die Zurück-Taste, der Pfeil im Atelier, Escape und zweimal schnell „Zurück“ zur selben Karte, auch ohne 3D-Grafik. Aus dem Gartenwissen heraus bleibt alles, wie es war. Und wer die Karte schliesst oder eine andere Art öffnet, während die Ansicht noch lädt, bekommt sie nicht mehr vorgesetzt. Schliesst man das Atelier, solange es lädt, war der Knopf bis zu 30 Sekunden gesperrt, bei den Kacheln im Gartenwissen auch schon vorher; jetzt gilt er sofort wieder.

## Ein neues Bild

`assets/atelier/1/karte-blatt.webp` (22 kB) ist aus der eigenen Ansicht gerechnet, kein fremdes Bild. Keine bestehende Datei des Ateliers ist geändert, darum bleibt der Ordner. Die Prüfsumme in `robust_check` und die Liste in `atelier_check` sind nachgezogen. Ohne Empfang bleibt der Kasten dunkel, ohne das Zeichen für ein kaputtes Bild. Die zwei Kacheln im Gartenwissen zeigten es bisher; sie bekommen dasselbe Attribut.

## Geprüft

- `atelier_check` AT80–AT84, auf dem alten Stand rot. AT80 geht jeden Eintrag der Artenliste durch, AT81 tippt die Knöpfe an und geht zurück, AT82 misst auf 320 px im Dunkelmodus, AT83 schliesst die Karte, während die 3D-Ansicht lädt, AT84 geht jeden Weg zurück.
- @@GP_AT@@ Gegenproben, jede einzeln rot.
- Eine Gegenlese mit drei Lesern und einem Widerleger. Sie fand elf Stellen, darunter der Pfeil im Atelier, der nicht zur Karte führte, und die Erbsenpflanze, die keine flachen Blätter hat. Zehn sind behoben. Eine bleibt: Der alte Einlese-Eintrag „Eberesche / Pirus malus“ zeigt eine Buche statt des Apfelbaums; dort stimmt der deutsche Name in der Liste nicht.
- Prüfstände: @@SUITEN@@

## Nicht geprüft

- Ein echtes Telefon.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_011L7GJBfn6Zd7a7tFKNZK6c
