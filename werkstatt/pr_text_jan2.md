v33.@@SE@@: Der Senioren-Modus macht die Schrift jetzt wirklich grösser

Nur Stilregeln unter `body.senior`, kein Tor. Ohne eingeschalteten Modus ändert sich nichts (Beweis unten).

@@COMMITS@@

## Was sich für dich ändert

Nur wenn du unter Einstellungen den Senioren-Modus einschaltest:

- **Grössere Schrift in der ganzen App.** Der Schalter verspricht sie seit jeher. Grösser wurde bisher eine von 561 Textstellen. Kleiner Text wächst am meisten (10 auf 12 px, 14 auf 16 px), Überschriften um zwei Punkte.
- **Auch auf der Karte einer Art, in der Kartei und im 3D-Atelier.** Die drei haben eigene feste Grössen und wären sonst klein geblieben.
- **Tasten wachsen in beide Richtungen.** Bisher wurden sie nur höher. Aus dem Kästchen zum Abhaken (24×24) wurde ein Schlitz (24×48), runde Knöpfe wurden zu Eiern.
- **Artnamen und Aufgaben brechen um,** statt mit „…“ zu enden.
- **Mehr Platz:** Das Menü hat drei Spalten statt vier, die vier Zahlen auf der Startseite stehen in zwei Reihen. Bei 320 px stehen in Linas Kopf „Verlauf“ und „Neu“ ganz da, dafür entfällt dort das Bild.

## Mit dem Modus gemessen

Alle elf Tabs:

| Breite | Textstellen | grösser | unter 12 px | brechen neu um | Text ragt neu hinaus | Tasten | ragen neu hinaus |
|---|---|---|---|---|---|---|---|
@@BREITEN@@

- In 61 Fenstern und 13 Tabs wachsen 7807 von 7829 Textstellen oder sind schon ab 17 px gross. Die übrigen 22 sind Plaketten in der Pflanzenhilfe und ein paar Knöpfe.
- Im Atelier wachsen 1491 von 1546 Textstellen in 42 Lagen (Baum und Pilz, 320 und 360 px, quer). Der Rest sind Titel ab 19 px und Zeichen.
- Einzeilige Vorschauen (Zutaten bei Rezepten und Heilmitteln) kürzen weiter mit „…“, mit grösserer Schrift etwas früher.
- Kontrast mit dem Modus: @@KONTRAST@@

## Ohne den Modus ändert sich nichts

Der Browser liest beide Fassungen und vergleicht die Stilregeln: 2499 vorher, 2529 jetzt. Jede der 30 neuen beginnt mit `body.senior`, keine alte fehlt oder ist geändert. Sonst ist an `index.html` nichts geändert ausser zwei Kommentarzeilen, der Nummer und dem Release-Eintrag.

## Im Code

- `index.html`: Stil unter `body.senior`, kein JavaScript geändert. Der Kommentar „KEIN globaler Font-Scale“ stammte aus einer Zeit, in der jede Stelle ihre eigene Pixelzahl hatte. Seit die Schriften an acht Grössen hängen, genügt es, diese acht zu heben.
- Die Regeln für das Atelier stehen auch in `index.html`. Die Dateien in `assets/atelier/1/` sind unverändert, sie werden ein Jahr lang zwischengespeichert.
- `scripts/nutzersicht_check.js`, neuer Fall E30: 18 Ansichten bei 360 px und dieselben bei 320 px. Er misst jede Textstelle mit und ohne den Modus: grösser, mindestens 12 px, nichts abgeschnitten, runde Tasten rund, keine Taste neu ausserhalb. Danach ist der Modus wieder aus und alles wie vorher.
- `scripts/atelier/app_faelle.js`, neuer Fall AT72: dasselbe im Atelier, dazu bleibt der Punkt genau auf dem Teil.
- @@GP@@ Gegenproben, jede einzeln rot.

**Geprüft:** Auf diesem Stand grün: @@SUITEN@@

**Nicht geprüft:** ein echtes Telefon; Menschen, die den Modus brauchen.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_011L7GJBfn6Zd7a7tFKNZK6c
